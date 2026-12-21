#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`, 96.444s) for ep22-ein-dollar-zu-viel
("Ein Dollar zu viel"):
  - Preserves the entire ElevenLabs performance 100% continuous (zero mid-phrase splices)
    with a crisp 0.74s cliffhanger hold after the final question (total 97.00s / 2910 frames @ 30fps).
  - Applies the MANDATORY channel studio vocal signature (exact ep04/ep18/ep21 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> exact 1:1 duration)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Emits exact millisecond-locked German subtitles (`words.json`) and all 50 hard-cut
    shot anchors (`s01`..`s50` + `total_dur` + `total_frames`) in `timeline.json`.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, read_wav, write_wav

SRC_MP3 = os.path.join(HERE, "source_de.mp3")

# Mandatory channel studio vocal signature (exact ep04/ep18/ep21 chain: -0.8 semitones, 1:1 duration)
PITCH_FACTOR = 0.955
TEMPO_RESTORE = 1.0 / PITCH_FACTOR
FFMPEG_VOCAL_CHAIN = (
    f"aresample={SR},"
    f"asetrate={int(round(SR * PITCH_FACTOR))},"
    f"aresample={SR},"
    f"atempo={TEMPO_RESTORE:.6f},"
    "highpass=f=85,"
    "equalizer=f=155:width_type=q:width=1.1:g=2.2,"
    "equalizer=f=420:width_type=q:width=1.4:g=-1.8,"
    "equalizer=f=3200:width_type=q:width=1.2:g=2.0,"
    "lowpass=f=14500,"
    "aecho=0.92:0.90:16|29:0.05|0.025,"
    "acompressor=threshold=-18dB:ratio=2.6:attack=12:release=110:makeup=2.2"
)

TOTAL_DUR = 97.000
TOTAL_FRAMES = int(round(TOTAL_DUR * 30.0))  # 2910 frames @ 30fps

# All 50 hard-cut shots mapped directly to measured millisecond speech boundaries in source_de.mp3
SHOT_TIMES = {
    # === ACT 1: Die Million-Regel & der faire Vorschlag (0.00–17.20s, 7 shots) ===
    "s01": 0.000,   # Ein einziger Dollar zu viel – und ihr verliert 1 Million! (0.04–3.24)
    "s02": 3.500,   # Ihr seid 10 Fremde. 3 Minuten Zeit. Jeder tippt ein, wie viel er will. (3.76–8.10)
    "s03": 8.350,   # Kommt ihr zusammen über 1 Million, (8.50–10.35)
    "s04": 10.350,  # bekommt niemand auch nur einen Cent. (10.38–12.20)
    "s05": 12.450,  # Du schlägst vor: (12.64–13.54)
    "s06": 13.700,  # Jeder nimmt genau 100.000 Dollar. (13.80–15.74)
    "s07": 16.000,  # Alle stimmen zu – (16.16–16.98)

    # === ACT 2: Gier, Operation & Gruppendruck (17.20–45.90s, 16 shots) ===
    "s08": 17.200,  # doch ein Mann... (17.34–18.30)
    "s09": 18.300,  # ...tippt 500.000 ein. (Macro Terminal 02)
    "s10": 19.150,  # Scoreboard $1.400.000 RED
    "s11": 19.900,  # Er grinst eiskalt: „Ich gehe keinen einzigen Dollar runter.“ (20.00–23.72)
    "s12": 23.950,  # Eine Frau gibt nach – (24.14–25.24)
    "s13": 25.550,  # sie will nur 10.000. (25.64–26.76, Macro Terminal 03)
    "s14": 27.050,  # Genau so viel braucht sie für ihre Operation. (27.28–29.54)
    "s15": 29.700,  # Doch sofort knallt der Mann... (29.82–31.05)
    "s16": 31.050,  # ...90.000 drauf! (Macro Terminal 02 -> $590.000)
    "s17": 32.450,  # Der Bildschirm bleibt tiefrot. (32.68–34.14, Scoreboard $1.400.000 RED)
    "s18": 34.300,  # Er weiß: Die anderen haben Angst, leer auszugehen – (34.42–37.24)
    "s19": 37.350,  # und werden immer weiter nachgeben. (37.44–39.24)
    "s20": 39.450,  # Plötzlich greifen die anderen nicht mehr ihn an – (39.56–41.52)
    "s21": 41.550,  # sie gehen aufeinander los! (41.58–43.02)
    "s22": 43.150,  # Sie fordern sogar, dass DU komplett verzichtest. (43.26–45.20)
    "s23": 45.200,  # Lukas cold decision CU beat (45.20–45.90)

    # === ACT 3: Der Gegenangriff: Eine Million! (45.90–64.25s, 11 shots) ===
    "s24": 45.900,  # Also tippst du eine volle MILLION ein! (45.94–47.45, Macro Terminal 01)
    "s25": 47.450,  # Scoreboard $2.300.000 CRIMSON!
    "s26": 48.200,  # Der Mann rastet völlig aus – (48.28–49.70)
    "s27": 49.750,  # er brüllt, du sollst sofort runtergehen! (49.80–51.84)
    "s28": 52.000,  # Doch du bleibst eiskalt: (52.12–53.58)
    "s29": 53.850,  # „Entweder jeder kriegt 100.000 – (54.00–55.94)
    "s30": 56.050,  # oder NIEMAND bekommt etwas!“ (56.14–57.64)
    "s31": 57.800,  # Jetzt wenden sich ALLE gegen ihn. (57.94–59.15)
    "s32": 59.150,  # Viktor cornered sweating beat
    "s33": 59.900,  # Endlich gibt er nach. (59.98–60.98)
    "s34": 61.200,  # Auf dem Bildschirm: exakt 1.000.000 Dollar! (61.32–64.02, RED -> EMERALD GREEN!)

    # === ACT 4: Sperre & Der Eine-Dollar-Verrat (64.25–80.40s, 8 shots) ===
    "s35": 64.250,  # Sofort sperren die anderen 8 erleichtert ihre Terminals – nur ihr 2 bleibt noch offen. (64.42–69.10)
    "s36": 69.300,  # Doch 9 Sekunden vor Schluss (69.40–70.85, Macro 00:09)
    "s37": 70.900,  # tippt er heimlich (70.90–71.85, Viktor smirk)
    "s38": 71.850,  # genau EINEN Dollar drauf! (71.85–73.26, Macro Terminal 02 +1)
    "s39": 73.450,  # Der Bildschirm springt auf Rot. (73.54–74.45, $1.000.001 BLOOD RED)
    "s40": 74.450,  # Clara horrified recoil beat
    "s41": 75.100,  # Er sieht dich an und lächelt: (75.20–76.50)
    "s42": 76.850,  # „Du lässt doch nicht alle leer ausgehen – wegen EINEM Dollar?“ (77.04–80.22)

    # === ACT 5: Drei Sekunden: Das Ultimative Dilemma (80.40–97.00s, 8 shots) ===
    "s43": 80.400,  # Die Frau mit der Operation fleht dich unter Tränen an. (80.50–83.14)
    "s44": 83.250,  # Noch 3 Sekunden! (83.36–84.44, Macro 00:03)
    "s45": 84.600,  # Du gehst 1 Dollar runter – und rettest alle. (84.72–86.60, Macro $99.999)
    "s46": 86.600,  # Lukas tight sweat CU beat
    "s47": 87.350,  # Oder du ziehst durch – und dieser Mistkerl geht mit null nach Hause. (87.48–90.98)
    "s48": 91.200,  # Doch mit ihm verlieren auch alle anderen! (91.32–92.55, Clara tearful CU)
    "s49": 92.550,  # Wide frozen 10-player arena under blood-red $1.000.001
    "s50": 93.600,  # Würdest DU ihm diesen einen Dollar schenken? (93.72–96.26 + 0.74s hold)
    "total_dur": TOTAL_DUR,
    "total_frames": TOTAL_FRAMES,
}

# Exact measured speech spans from source_de.mp3 -> crisp German subtitles
PHRASES = [
    (0.04,  3.24,  "Ein einziger Dollar zu viel – und ihr verliert 1 Million!"),
    (3.76,  4.94,  "Ihr seid 10 Fremde."),
    (5.34,  6.32,  "3 Minuten Zeit."),
    (6.70,  8.10,  "Jeder tippt ein, wie viel er will."),
    (8.50,  10.34, "Kommt ihr zusammen über 1 Million,"),
    (10.38, 12.20, "bekommt niemand auch nur einen Cent."),
    (12.64, 13.54, "Du schlägst vor:"),
    (13.80, 15.74, "Jeder nimmt genau 100.000 Dollar."),
    (16.16, 16.98, "Alle stimmen zu –"),
    (17.34, 19.64, "doch ein Mann tippt 500.000 ein."),
    (20.00, 21.22, "Er grinst eiskalt:"),
    (21.62, 23.72, "„Ich gehe keinen einzigen Dollar runter.“"),
    (24.14, 25.24, "Eine Frau gibt nach –"),
    (25.64, 26.76, "sie will nur 10.000."),
    (27.28, 29.54, "Genau so viel braucht sie für ihre Operation."),
    (29.82, 32.24, "Doch sofort knallt der Mann 90.000 drauf!"),
    (32.68, 34.14, "Der Bildschirm bleibt tiefrot."),
    (34.42, 34.92, "Er weiß:"),
    (35.24, 37.24, "Die anderen haben Angst, leer auszugehen –"),
    (37.44, 39.24, "und werden immer weiter nachgeben."),
    (39.56, 41.52, "Plötzlich greifen die anderen nicht mehr ihn an –"),
    (41.58, 43.02, "sie gehen aufeinander los!"),
    (43.26, 45.72, "Sie fordern sogar, dass DU komplett verzichtest."),
    (45.94, 48.00, "Also tippst du eine volle MILLION ein!"),
    (48.28, 49.70, "Der Mann rastet völlig aus –"),
    (49.80, 51.84, "er brüllt, du sollst sofort runtergehen!"),
    (52.12, 53.58, "Doch du bleibst eiskalt:"),
    (54.00, 55.94, "„Entweder jeder kriegt 100.000 –"),
    (56.14, 57.64, "oder NIEMAND bekommt etwas!“"),
    (57.94, 59.60, "Jetzt wenden sich ALLE gegen ihn."),
    (59.98, 60.98, "Endlich gibt er nach."),
    (61.32, 62.12, "Auf dem Bildschirm:"),
    (62.32, 64.02, "exakt 1.000.000 Dollar!"),
    (64.42, 67.24, "Sofort sperren die anderen 8 erleichtert ihre Terminals –"),
    (67.56, 69.10, "nur ihr 2 bleibt noch offen."),
    (69.40, 70.85, "Doch 9 Sekunden vor Schluss"),
    (70.90, 73.26, "tippt er heimlich genau EINEN Dollar drauf!"),
    (73.54, 74.94, "Der Bildschirm springt auf Rot."),
    (75.20, 76.50, "Er sieht dich an und lächelt:"),
    (77.04, 78.66, "„Du lässt doch nicht alle leer ausgehen –"),
    (78.92, 80.22, "wegen EINEM Dollar?“"),
    (80.50, 83.14, "Die Frau mit der Operation fleht dich unter Tränen an."),
    (83.36, 84.44, "Noch 3 Sekunden!"),
    (84.72, 87.16, "Du gehst 1 Dollar runter – und rettest alle."),
    (87.48, 90.98, "Oder du ziehst durch – und dieser Mistkerl geht mit null nach Hause."),
    (91.32, 93.30, "Doch mit ihm verlieren auch alle anderen!"),
    (93.72, 96.26, "Würdest DU ihm diesen einen Dollar schenken?"),
]

ACCENT_WORDS = {
    "Million!", "Million,", "100.000", "500.000", "10.000.", "90.000", "tiefrot.",
    "DU", "MILLION", "NIEMAND", "ALLE", "1.000.000", "EINEN", "Rot.", "EINEM",
    "Dollar?“", "3", "Sekunden!", "null", "anderen!", "schenken?",
}


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean)
    w = max(1.0, float(len(vowels)) * 1.15 + len(clean) * 0.14)
    if word.endswith((".", "!", "?", ":")):
        w += 0.65
    elif word.endswith((",", "–", "—", "…")):
        w += 0.35
    return w


def process_source_vocal() -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp_wav = tf.name
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", SRC_MP3,
                "-af", FFMPEG_VOCAL_CHAIN,
                "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le",
                tmp_wav, "-loglevel", "error",
            ],
            check=True,
        )
        y, _ = read_wav(tmp_wav)
        if y.ndim == 2:
            y = y.mean(axis=0)
        # Mandatory soft analog tape warmth (exact ep04/ep18/ep21 channel signature)
        y = (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)
        return y
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def main():
    if not os.path.exists(SRC_MP3):
        raise FileNotFoundError(f"Missing {SRC_MP3}")

    styled = process_source_vocal()
    total_n = int(round(TOTAL_DUR * SR))
    buf = np.zeros(total_n, dtype=np.float32)
    n = min(len(styled), total_n)
    buf[:n] = styled[:n]

    # Clean fade-in (10ms) and fade-out (40ms) around active vocal tail
    fi = min(int(0.010 * SR), n)
    fo = min(int(0.040 * SR), n)
    buf[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    buf[n - fo : n] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    # Consistent speech RMS target matching build_audio.py voice bus
    speech_mask = np.abs(buf) > 0.008
    rms = float(np.sqrt(np.mean(buf[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    buf = np.clip(buf * (0.145 / rms), -0.95, 0.95).astype(np.float32)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([buf, buf]))

    words_out = []
    for s0, s1, text in PHRASES:
        dur = max(0.15, s1 - s0)
        toks = text.split()
        ws = [syllable_weight(tok) for tok in toks]
        tw = sum(ws)
        wt = s0
        for tok, wgt in zip(toks, ws):
            wd = dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wd, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wd

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(SHOT_TIMES, f, ensure_ascii=False, indent=2)

    print(
        f"Processed German ElevenLabs source_de.mp3 -> {out_wav} "
        f"({TOTAL_DUR:.2f}s / {TOTAL_FRAMES} frames @ 30fps, {len(words_out)} words, 50 shots)"
    )


if __name__ == "__main__":
    main()
