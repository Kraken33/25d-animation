#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`, 117.63s) for ep21-aufzug-raub
("Aufzug 07: Der Milliarden-Koffer"):
  - Preserves the entire ElevenLabs performance 100% continuous (zero mid-phrase splices)
    with a crisp 0.94s arrest hold after the final handcuff click (total 118.40s / 3552 frames @ 30fps).
  - Applies the MANDATORY channel studio vocal signature (exact ep04/ep18/ep20 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> exact 1:1 duration)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Emits exact millisecond-locked German subtitles (`words.json`) and all 43 hard-cut
    shot anchors (`s01`..`s43` + `total_dur` + `total_frames`) in `timeline.json`.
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

# Mandatory channel studio vocal signature (exact ep04/ep18/ep20 chain: -0.8 semitones, 1:1 duration)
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

TOTAL_DUR = 118.400
TOTAL_FRAMES = int(round(TOTAL_DUR * 30.0))  # 3552 frames @ 30fps

# All 43 hard-cut shots mapped directly to measured millisecond speech boundaries in source_de.mp3
SHOT_TIMES = {
    # === ACT 1: Feuer & Übergewicht (0.00–22.78s, 9 shots) ===
    "s01": 0.000,   # Feuer im 40. Stock – doch der letzte Aufzug ist 60 Kilo zu schwer!
    "s02": 4.520,   # Dichter Rauch drückt durch den engen Türspalt.
    "s03": 6.990,   # 7 Menschen stecken fest –
    "s04": 8.740,   # unter ihnen der reichste Mann der Welt mit einem schweren Silberkoffer.
    "s05": 12.400,  # Direkt neben ihm steht sein Sicherheitschef.
    "s06": 14.840,  # Das Display blitzt rot auf.
    "s07": 16.860,  # „LIMIT 600 KG. AKTUELL: 660.
    "s08": 20.560,  # FAHRT GESPERRT.“
    "s09": 21.680,  # Alle husten. (Crimson panic recoil inside smoky cabin)

    # === ACT 2: Asthma-Spray & 20 Kilo zu viel (22.78–43.82s, 8 shots) ===
    "s10": 22.780,  # Mäntel, Taschen und Schuhe... (passengers ripping off & hurling items inside cabin)
    "s11": 24.300,  # ...fliegen raus in den Flur. (low corridor shot: items flying out & landing)
    "s12": 25.620,  # CLUE C1: Der Milliardär zieht hektisch ein Asthma-Spray aus der Hosentasche und ringt nach Luft.
    "s13": 29.740,  # Die Anzeige fällt – und bleibt bei 620 KG stehen.
    "s14": 33.560,  # Alles ist draußen, nur der versiegelte Silberkoffer ist noch drin.
    "s15": 37.040,  # CLUE C2: Er presst ihn an sich: „Da ist mein Milliarden-Chip drin!“
    "s16": 40.200,  # Eine Frau keucht: „Was bringt uns dein Chip, wenn wir hier ersticken?!“
    "s17": 43.100,  # Crowd pressing inward through crimson smoke (0.72s beat)

    # === ACT 3: Koffer-Abwurf & Lastenaufzug (43.82–62.38s, 8 shots) ===
    "s18": 43.820,  # CLUE C3: Sein Sicherheitschef stemmt sich gegen die schmale Öffnung, will selbst raus –
    "s19": 47.460,  # doch die Lücke ist viel zu eng.
    "s20": 49.040,  # Hustend schiebt der Milliardär den Koffer durch die Tür.
    "s21": 51.620,  # 605 KG – immer noch gesperrt.
    "s22": 54.250,  # Shocked faces peering out through smoky door crack (0.42s anticipation beat)
    "s23": 54.670,  # MID-TWIST: Eine Gestalt mit Gasmaske tritt aus dem Qualm,
    "s24": 57.300,  # lässt jede Tasche liegen, greift NUR den Koffer –
    "s25": 60.050,  # und verschwindet im Lastenaufzug nebenan.

    # === ACT 4: 40 Sekunden & Fehlalarm (62.38–76.22s, 6 shots) ===
    "s26": 62.380,  # 40 endlose Sekunden bleibt die Kabine tot.
    "s27": 65.600,  # Dann knallen die Türen zu.
    "s28": 67.360,  # COLOR FLIP: Grün: 550 KG!
    "s29": 69.640,  # Der Aufzug schießt nach unten.
    "s30": 71.370,  # Sofort knackt der Funk:
    "s31": 72.840,  # „Fehlalarm im 40. – kein Feuer, nur Rauchpatronen!“

    # === ACT 5: Asthma-Spray-Twist & Schachmatt (76.22–118.40s, 12 shots) ===
    "s32": 76.220,  # COLOR SHOCK: In der Lobby dreht sich der Sicherheitschef hastig weg:
    "s33": 78.700,  # „Boss, ich sperre die Ausgänge!“
    "s34": 80.580,  # Doch der Milliardär lächelt eiskalt: „Bleib stehen.“
    "s35": 84.050,  # PAYOFF MACRO 1: Ruhig schraubt er die Kappe seines Asthma-Sprays auf –
    "s36": 86.900,  # PAYOFF MACRO 2: und kippt einen winzigen Chip in seine Hand.
    "s37": 89.360,  # „Der echte Prototyp wiegt 3 Gramm. Wozu braucht der einen 15-Kilo-Koffer?“
    "s38": 94.450,  # Vor der Glasfront blitzt Blaulicht auf – Beamte drücken den Maskierten zu Boden.
    "s39": 98.760,  # „Seit einer Woche weiß ich von einem Maulwurf.
    "s40": 101.450, # PAYOFF MACRO 3: Heute Morgen wurde die Aufzugswaage manipuliert – also hab ich den Koffer mit Blei und einem Peilsender gefüllt.“
    "s41": 107.440, # „Stark geschauspielert an der Tür.
    "s42": 109.300, # Aber ich hab nur EINEM vorher erzählt, dass der Chip im Silberkoffer liegt – dir.“
    "s43": 113.800, # 2 Beamte treten hinter den Sicherheitschef. Die Handschellen klicken. (+ 0.94s hold)
    "total_dur": TOTAL_DUR,
    "total_frames": TOTAL_FRAMES,
}

# Exact measured speech spans from source_de.mp3 -> clean German subtitles
PHRASES = [
    # === ACT 1 (0.04–22.73s) ===
    (0.04,  1.52,  "Feuer im 40. Stock –"),
    (1.85,  4.41,  "doch der letzte Aufzug ist 60 Kilo zu schwer!"),
    (4.64,  6.94,  "Dichter Rauch drückt durch den engen Türspalt."),
    (7.04,  8.65,  "7 Menschen stecken fest –"),
    (8.84,  12.28, "unter ihnen der reichste Mann der Welt mit einem schweren Silberkoffer."),
    (12.53, 14.66, "Direkt neben ihm steht sein Sicherheitschef."),
    (15.02, 16.66, "Das Display blitzt rot auf."),
    (17.04, 18.42, "„LIMIT 600 KG."),
    (18.69, 20.42, "AKTUELL: 660."),
    (20.70, 21.52, "FAHRT GESPERRT.“"),
    (21.87, 22.73, "Alle husten."),

    # === ACT 2 (22.83–43.51s) ===
    (22.83, 25.53, "Mäntel, Taschen und Schuhe fliegen raus in den Flur."),
    (25.70, 29.63, "Der Milliardär zieht hektisch ein Asthma-Spray aus der Hosentasche und ringt nach Luft."),
    (29.85, 30.96, "Die Anzeige fällt –"),
    (31.10, 33.45, "und bleibt bei 620 KG stehen."),
    (33.67, 34.71, "Alles ist draußen,"),
    (34.81, 36.95, "nur der versiegelte Silberkoffer ist noch drin."),
    (37.13, 40.00, "Er presst ihn an sich: „Da ist mein Milliarden-Chip drin!“"),
    (40.40, 43.51, "Eine Frau keucht: „Was bringt uns dein Chip, wenn wir hier ersticken?!“"),

    # === ACT 3 (44.01–62.22s) ===
    (44.01, 47.30, "Sein Sicherheitschef stemmt sich gegen die schmale Öffnung, will selbst raus –"),
    (47.61, 48.93, "doch die Lücke ist viel zu eng."),
    (49.16, 51.56, "Hustend schiebt der Milliardär den Koffer durch die Tür."),
    (51.68, 53.26, "605 KG –"),
    (53.35, 54.23, "immer noch gesperrt."),
    (54.72, 59.88, "Eine Gestalt mit Gasmaske tritt aus dem Qualm, lässt jede Tasche liegen, greift NUR den Koffer –"),
    (60.22, 62.22, "und verschwindet im Lastenaufzug nebenan."),

    # === ACT 4 (62.54–76.00s) ===
    (62.54, 65.46, "40 endlose Sekunden bleibt die Kabine tot."),
    (65.70, 67.18, "Dann knallen die Türen zu."),
    (67.52, 67.88, "Grün:"),
    (68.16, 69.47, "550 KG!"),
    (69.82, 71.28, "Der Aufzug schießt nach unten."),
    (71.46, 72.70, "Sofort knackt der Funk:"),
    (72.98, 74.19, "„Fehlalarm im 40. –"),
    (74.39, 76.00, "kein Feuer, nur Rauchpatronen!“"),

    # === ACT 5 (76.43–117.46s) ===
    (76.43, 78.62, "In der Lobby dreht sich der Sicherheitschef hastig weg:"),
    (78.77, 80.39, "„Boss, ich sperre die Ausgänge!“"),
    (80.78, 82.74, "Doch der Milliardär lächelt eiskalt."),
    (83.13, 83.77, "„Bleib stehen.“"),
    (84.30, 86.74, "Ruhig schraubt er die Kappe seines Asthma-Sprays auf –"),
    (87.08, 89.12, "und kippt einen winzigen Chip in seine Hand."),
    (89.59, 91.67, "„Der echte Prototyp wiegt 3 Gramm."),
    (92.10, 94.17, "Wozu braucht der einen 15-Kilo-Koffer?“"),
    (94.73, 96.54, "Vor der Glasfront blitzt Blaulicht auf –"),
    (96.66, 98.55, "Beamte drücken den Maskierten zu Boden."),
    (98.98, 101.24, "„Seit einer Woche weiß ich von einem Maulwurf."),
    (101.66, 103.99, "Heute Morgen wurde die Aufzugswaage manipuliert –"),
    (104.29, 107.24, "also hab ich den Koffer mit Blei und einem Peilsender gefüllt.“"),
    (107.63, 109.16, "„Stark geschauspielert an der Tür."),
    (109.44, 112.87, "Aber ich hab nur EINEM vorher erzählt, dass der Chip im Silberkoffer liegt –"),
    (113.21, 113.51, "dir.“"),
    (114.09, 116.10, "2 Beamte treten hinter den Sicherheitschef."),
    (116.44, 117.46, "Die Handschellen klicken."),
]

ACCENT_WORDS = {
    "Feuer", "40.", "60", "schwer!", "7", "Silberkoffer.", "Sicherheitschef.",
    "„LIMIT", "600", "660.", "KG.", "FAHRT", "GESPERRT.“",
    "Asthma-Spray", "620", "KG", "Milliarden-Chip", "drin!“", "ersticken?!“",
    "eng.", "605", "Gasmaske", "NUR", "Lastenaufzug",
    "40", "Grün:", "550", "KG!", "„Fehlalarm", "Rauchpatronen!“",
    "eiskalt.", "„Bleib", "stehen.“", "Asthma-Sprays", "Chip", "3", "Gramm.",
    "15-Kilo-Koffer?“", "Blaulicht", "Maulwurf.", "Blei", "Peilsender",
    "EINEM", "dir.“", "Handschellen", "klicken.",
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
        # Mandatory soft analog tape warmth (exact ep04/ep18/ep20 channel signature)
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
        f"({TOTAL_DUR:.2f}s / {TOTAL_FRAMES} frames @ 30fps, {len(words_out)} words, 43 shots)"
    )


if __name__ == "__main__":
    main()
