#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`, 114.13s) for ep18-aufzug-07
("Aufzug 07: Übergewicht"):
  - Preserves the entire ElevenLabs performance 100% continuous (zero mid-phrase splices)
    with a crisp 1.65s chilling tail on the final ETAGE -1 CCTV monitor (total 115.60s / 3468 frames).
  - Applies the MANDATORY channel studio vocal signature (exact ep04 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> exact 1:1 duration)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Emits exact millisecond-locked German subtitles (`words.json`) and all 52 hard-cut
    shot anchors (`s01`..`s52` + `total_dur` + `total_frames`) in `timeline.json`.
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

# Mandatory channel studio vocal signature (exact ep04 chain: -0.8 semitones, 1:1 duration)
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

TOTAL_DUR = 115.600
TOTAL_FRAMES = int(round(TOTAL_DUR * 30.0))  # 3468 frames @ 30fps

# All 52 hard-cut shots mapped directly to the measured millisecond speech boundaries in source_de.mp3
SHOT_TIMES = {
    # === ACT 1: Hook & Übergewicht (0.00–20.42s) ===
    "s01": 0.000,   # Du springst im 40. Stock in den letzten Aufzug –
    "s02": 2.750,   # 1 Sekunde bevor die Türen zugehen. (doorway leap + slam!)
    "s03": 5.050,   # Drinnen stehen 9 Fremde. (full 9-stranger left->right sweep!)
    "s04": 6.860,   # Über der Tür steht: AUFZUG 07 – MAX. 600 KG.
    "s05": 11.050,  # Plötzlich flackert das Licht. Die Kabine stoppt.
    "s06": 13.850,  # Der Bildschirm wird blutrot.
    "s07": 15.650,  # „Übergewicht: 680 kg.“
    "s08": 18.180,  # In 10 Minuten... (Lukas tight shock CU)
    "s09": 19.350,  # ...lösen sich die Bremsen. (OTS past Clara & Weber up at timer)

    # === ACT 2: Logical Plan Fails (20.42–36.12s) ===
    "s10": 20.420,  # Sofort drehen sich alle 9 Köpfe zu dir. (full 9-head sweep!)
    "s11": 22.780,  # Du warst der Letzte.
    "s12": 24.080,  # Du wirfst deinen Rucksack... (Lukas drops bag + Ep 3 keycard peeks!)
    "s13": 25.350,  # ...durch die Notklappe. (bag tumbles down dark shaft)
    "s14": 26.120,  # Die anderen werfen Mäntel, Taschen...
    "s15": 28.050,  # ...und einen schweren Werkzeugkoffer hinterher.
    "s16": 29.950,  # Alle starren hoch.
    "s17": 31.220,  # 680 kg. (frozen crimson LED)
    "s18": 32.920,  # Kein EINZIGES Gramm weniger. (Lukas, Clara & Weber shocked)
    "s19": 34.800,  # Noch 5 Minuten. (crimson 05:00 timer macro)

    # === ACT 3: Mid-Video Anomaly (36.12–50.96s) ===
    "s20": 36.120,  # Du rufst, jeder soll sein Gewicht nennen –
    "s21": 38.350,  # und rechnest zusammen. (9-stranger weight sweep!)
    "s22": 39.650,  # Doch du erstarrst. (razor-tight Lukas freeze)
    "s23": 40.780,  # Alle 10 wiegen nur 580 kg. (10 PERSONEN = 580 KG HUD)
    "s24": 43.550,  # Ihr seid UNTER dem Limit! (Lukas shouting upward)
    "s25": 44.580,  # (whip-snap onto stubborn crimson 680 KG LED)
    "s26": 45.350,  # Ein alter Mann drückt den Notruf. Rot blinkt es auf:
    "s27": 48.320,  # VERBINDUNG BLOCKIERT.
    "s28": 49.640,  # Noch 2 Minuten.

    # === ACT 4: Crisis, Betrayal & Drop (50.96–77.45s) ===
    "s29": 50.960,  # Ein Mann im Anzug brüllt: „Wer zuletzt kam, geht zuerst!“
    "s30": 54.320,  # Du schreist, die Waage lügt –
    "s31": 56.220,  # doch zwei Männer packen dich, reißen die Bodenluke auf...
    "s32": 58.950,  # ...und stoßen dich auf einen Träger im Schacht.
    "s33": 61.100,  # 9 Gesichter starren herab.
    "s34": 62.920,  # Nur eine Frau und der alte Mann zögern – doch niemand hilft dir.
    "s35": 66.880,  # „10 Sekunden.“
    "s36": 68.000,  # Die Luke knallt zu. Deine Finger rutschen ab.
    "s37": 70.780,  # Fünf. Vier. Drei. (3-beat rhythmic hard cuts synced to exact words!)
    "s38": 73.250,  # Du stürzt ins Dunkle – schließt die Augen –
    "s39": 75.900,  # doch es passiert NICHTS. (sensory vacuum + white flash!)

    # === ACT 5: Color-Shock Paradigm Shift & Etage -1 Lore Door (77.45–115.60s) ===
    "s40": 77.450,  # Du landest auf einer blauen Matte, 2 Meter tiefer.
    "s41": 80.480,  # Scheinwerfer flammen auf. (COLOR SHOCK!)
    "s42": 82.200,  # Kein Wolkenkratzer – eine riesige Halle im Erdgeschoss.
    "s43": 85.520,  # Hinter getöntem Glas sitzen zwei Wissenschaftler.
    "s44": 88.200,  # Einer notiert:
    "s45": 89.380,  # „TEST 07 – Erstes Opfer nach 8 Minuten ausgestoßen.“
    "s46": 92.980,  # Du schlägst ans Glas – und erstarrst.
    "s47": 95.420,  # Auf dem Monitor springt der Aufzug auf Grün: 599 KG – DANKE.
    "s48": 100.700, # Die Türen bleiben zu – die Zahl fällt unter null: ETAGE -1.
    "s49": 105.420, # Der Wissenschaftler drückt einen roten Knopf.
    "s50": 107.650, # „Phase 1 war nur der Filter.“
    "s51": 109.450, # „Unten auf Etage -1 warten 9 Gäste –
    "s52": 112.640, # aber nur 8 Stühle.“ + 1.65s chilling CCTV hold!
    "total_dur": TOTAL_DUR,
    "total_frames": TOTAL_FRAMES,
}

# Exact measured speech spans -> clean German subtitles
PHRASES = [
    # Act 1
    (0.06,  2.76,  "Du springst im 40. Stock in den letzten Aufzug –"),
    (2.84,  4.91,  "1 Sekunde bevor die Türen zugehen."),
    (5.16,  6.78,  "Drinnen stehen 9 Fremde."),
    (6.95,  7.97,  "Über der Tür steht:"),
    (8.25,  9.13,  "AUFZUG 07 –"),
    (9.34,  10.90, "MAX. 600 KG."),
    (11.19, 12.60, "Plötzlich flackert das Licht."),
    (12.68, 13.72, "Die Kabine stoppt."),
    (13.97, 15.44, "Der Bildschirm wird blutrot."),
    (15.83, 18.09, "„Übergewicht: 680 kg."),
    (18.27, 20.25, "In 10 Minuten lösen sich die Bremsen.“"),

    # Act 2
    (20.55, 22.82, "Sofort drehen sich alle 9 Köpfe zu dir."),
    (22.91, 23.96, "Du warst der Letzte."),
    (24.18, 26.05, "Du wirfst deinen Rucksack durch die Notklappe."),
    (26.15, 29.80, "Die anderen werfen Mäntel, Taschen und einen schweren Werkzeugkoffer hinterher."),
    (30.13, 31.14, "Alle starren hoch."),
    (31.29, 32.92, "680 kg."),
    (33.01, 34.73, "Kein EINZIGES Gramm weniger."),
    (34.89, 36.03, "Noch 5 Minuten."),

    # Act 3
    (36.20, 38.26, "Du rufst, jeder soll sein Gewicht nennen –"),
    (38.49, 39.44, "und rechnest zusammen."),
    (39.84, 40.69, "Doch du erstarrst."),
    (40.85, 43.56, "Alle 10 wiegen nur 580 kg."),
    (43.65, 45.12, "Ihr seid UNTER dem Limit!"),
    (45.53, 47.18, "Ein alter Mann drückt den Notruf."),
    (47.22, 48.18, "Rot blinkt es auf:"),
    (48.47, 49.54, "VERBINDUNG BLOCKIERT."),
    (49.72, 50.87, "Noch 2 Minuten."),

    # Act 4
    (51.04, 54.17, "Ein Mann im Anzug brüllt: „Wer zuletzt kam, geht zuerst!“"),
    (54.49, 56.14, "Du schreist, die Waage lügt –"),
    (56.31, 60.92, "doch zwei Männer packen dich, reißen die Bodenluke auf und stoßen dich auf einen Träger im Schacht."),
    (61.28, 62.84, "9 Gesichter starren herab."),
    (62.99, 65.24, "Nur eine Frau und der alte Mann zögern –"),
    (65.55, 66.69, "doch niemand hilft dir."),
    (67.08, 67.89, "„10 Sekunden.“"),
    (68.08, 69.31, "Die Luke knallt zu."),
    (69.40, 70.62, "Deine Finger rutschen ab."),
    (70.94, 71.41, "Fünf."),
    (71.71, 72.20, "Vier."),
    (72.52, 73.00, "Drei."),
    (73.55, 74.63, "Du stürzt ins Dunkle –"),
    (74.91, 75.72, "schließt die Augen –"),
    (76.07, 77.24, "doch es passiert NICHTS."),

    # Act 5
    (77.60, 80.34, "Du landest auf einer blauen Matte, 2 Meter tiefer."),
    (80.59, 82.16, "Scheinwerfer flammen auf."),
    (82.27, 85.33, "Kein Wolkenkratzer – eine riesige Halle im Erdgeschoss."),
    (85.73, 88.03, "Hinter getöntem Glas sitzen zwei Wissenschaftler."),
    (88.37, 89.19, "Einer notiert:"),
    (89.51, 90.20, "„TEST 07 –"),
    (90.49, 92.81, "Erstes Opfer nach 8 Minuten ausgestoßen.“"),
    (93.12, 94.25, "Du schlägst ans Glas –"),
    (94.53, 95.27, "und erstarrst."),
    (95.56, 97.66, "Auf dem Monitor springt der Aufzug auf Grün:"),
    (98.01, 99.75, "599 KG –"),
    (100.13, 100.49, "DANKE."),
    (100.90, 101.93, "Die Türen bleiben zu –"),
    (102.15, 103.49, "die Zahl fällt unter null:"),
    (103.81, 105.19, "ETAGE -1."),
    (105.65, 107.45, "Der Wissenschaftler drückt einen roten Knopf."),
    (107.85, 109.30, "„Phase 1 war nur der Filter.“"),
    (109.58, 112.46, "„Unten auf Etage -1 warten 9 Gäste –"),
    (112.82, 113.95, "aber nur 8 Stühle.“"),
]

ACCENT_WORDS = {
    "40.", "1", "9", "AUFZUG", "07", "600", "KG.", "blutrot.",
    "680", "kg.", "10", "Letzte.", "EINZIGES", "5", "580",
    "UNTER", "Limit!", "VERBINDUNG", "BLOCKIERT.", "2", "zuerst!“",
    "lügt", "„10", "Sekunden.“", "Fünf.", "Vier.", "Drei.", "NICHTS.",
    "Erdgeschoss.", "„TEST", "8", "599", "DANKE.", "ETAGE", "-1.",
    "Filter.“", "Gäste", "Stühle.“",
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
        # Mandatory soft analog tape warmth (exact ep04 channel signature)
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
        f"({TOTAL_DUR:.2f}s / {TOTAL_FRAMES} frames @ 30fps, {len(words_out)} words, 52 shots)"
    )


if __name__ == "__main__":
    main()
