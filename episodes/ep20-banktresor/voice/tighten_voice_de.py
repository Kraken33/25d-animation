#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`, 113.40s) for ep20-banktresor
("DER BANKTRESOR: 10 Millionen — 1 Million fehlt"):
  - Preserves the entire ElevenLabs performance 100% continuous (zero mid-phrase splices)
    with a crisp 1.47s golden CTA hold at the end (total 114.60s / 3438 frames @ 30fps).
  - Applies the MANDATORY channel studio vocal signature (exact ep04/ep18 chain):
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

# Mandatory channel studio vocal signature (exact ep04/ep18 chain: -0.8 semitones, 1:1 duration)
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

TOTAL_DUR = 114.600
TOTAL_FRAMES = int(round(TOTAL_DUR * 30.0))  # 3438 frames @ 30fps

# All 50 hard-cut shots mapped directly to measured millisecond speech boundaries in source_de.mp3
SHOT_TIMES = {
    # === ACT 1: 1-Second Vault-Door Hook & 10M Paradox (0.00–22.25s, 9 shots) ===
    "s01": 0.000,   # Du hechtest in den Banktresor – 1 Sekunde, bevor die 40-Tonnen-Stahltür zuknallt.
    "s02": 5.200,   # Auf dem Tisch liegen 10 Koffer. (Oblique wide sweep across vault & table)
    "s03": 7.050,   # 10 Millionen Euro. (High 3/4 dolly over 10 aluminum suitcases)
    "s04": 8.680,   # 4 Komplizen starren auf den Geldscanner. Der Boss grinst kalt: „Geteilt wird durch 5. Oder durch 4.“
    "s05": 15.450,  # COLOR SHOCK: Plötzlich blitzt der Bildschirm blutrot auf:
    "s06": 17.850,  # Macro blood-red LED: „9 Millionen gezählt.“
    "s07": 19.300,  # Tight shocked CU Nina at scanner tablet: „Eine Million fehlt.“
    "s08": 20.500,  # Predatory low-angle CU Viktor snapping glare: „Polizei in 10 Minuten.“
    "s09": 21.550,  # Tight shocked reaction CU Lukas bathed in red alarm strobes

    # === ACT 2: Suspicion & Empty Suitcase #10 (22.25–39.88s, 10 shots) ===
    "s10": 22.250,  # Sofort richten alle 4 ihre Blicke auf dich.
    "s11": 24.680,  # Du hast die letzten Taschen getragen.
    "s12": 26.500,  # Du schüttest deinen Rucksack auf den Tisch
    "s13": 28.250,  # und drehst jede Tasche um – (Chekhov clue: key fob glint at hoodie cuff!)
    "s14": 29.750,  # NICHTS. Kein einziger Schein.
    "s15": 32.050,  # Sie reißen alle 10 Koffer auf. Koffer 1 bis 9...
    "s16": 35.100,  # ...sind randvoll. Koffer 10... (Tobias rips open #10!)
    "s17": 36.550,  # ...ist komplett leer. (Top-down contrast macro #10 LEER!)
    "s18": 37.750,  # Furious CU Viktor & Marco glaring daggers at Lukas
    "s19": 38.550,  # Noch 5 Minuten. (Blazing crimson wall LED 04:50)

    # === ACT 3: Mid-Video Anomaly — Blue UV Fake Money & Radio Rig (39.88–56.78s, 9 shots) ===
    "s20": 39.880,  # Du greifst einen 500er und hältst ihn...
    "s21": 42.100,  # ...unter die blaue UV-Lampe. (Razor-tight UV macro: SPIELGELD!)
    "s22": 43.550,  # Er bleibt tot. (Frozen CU Lukas in electric-blue UV bounce)
    "s23": 44.600,  # Keine leuchtenden Fasern, kein Sicherheitsstreifen.
    "s24": 47.500,  # Alle 9 Millionen sind billiges SPIELGELD!
    "s25": 50.250,  # Der Scanner zählt nur Bündel –
    "s26": 51.980,  # und der Polizeizähler an der Wand hängt nur...
    "s27": 53.700,  # ...an einem kleinen Funksender. (Macro blinking FUNK-RX 433 MHz)
    "s28": 55.480,  # Noch 2 Minuten. (Giant crimson wall LED 01:50)

    # === ACT 4: Betrayal & Money-Chute Drop (56.78–78.18s, 10 shots) ===
    "s29": 56.780,  # Du schreist es heraus: „Das ganze Geld ist falsch! Wir sitzen in einer Falle!“
    "s30": 61.050,  # Der Boss lacht eiskalt: „Netter Versuch. Wo ist unsere Million?“
    "s31": 65.380,  # Zwei Männer packen dich,
    "s32": 66.850,  # reißen die dunkle Geldluke im Boden auf
    "s33": 68.700,  # und werfen dich in den Schacht.
    "s34": 70.300,  # Die Klappe knallt über dir zu.
    "s35": 72.180,  # Weißer Rauch zischt aus den Rohren.
    "s36": 74.180,  # Zehn Sekunden. (Macro red chute timer 00:10)
    "s37": 75.300,  # Fünf. Vier. Drei. (Locked 1:1 to 00:05 / 00:04 / 00:03!)
    "s38": 77.420,  # Dead-silence vacuum (0.76s) + blinding white flash!

    # === ACT 5: Sunlit Garage Color-Shock & 10M Mastermind Twist (78.18–114.60s, 12 shots) ===
    "s39": 78.180,  # Die untere Klappe springt auf – blendendes Sonnenlicht trifft dein Gesicht.
    "s40": 82.050,  # Du stehst in einer stillen Garage, direkt neben eurem Fluchtwagen.
    "s41": 85.900,  # Langsam ziehst du einen kleinen schwarzen... (Lukas smirk CU)
    "s42": 88.250,  # ...Funkschlüssel aus deinem Ärmel – und lächelst. (Key fob macro!)
    "s43": 90.650,  # Der Kofferraum springt auf: (Rear sports coupe trunk opening)
    "s44": 92.550,  # Alle 10 Millionen Euro – echt. (High 60-deg trunk macro €10M)
    "s45": 94.500,  # Ein zweiter Klick verriegelt die Tresortür von außen. (CCTV smartphone macro)
    "s46": 97.350,  # Alle 4 sitzen im Tresor fest, während draußen echte Polizeisirenen anrücken.
    "s47": 102.000, # Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten. (Flashback 1)
    "s48": 105.350, # Also war Koffer 10 dein Köder – (Flashback 2)
    "s49": 107.420, # und der alte Geldschacht dein vorbereiteter Fluchtweg. (Closing €10M trunk)
    "s50": 110.200, # Verrat oder Notwehr? Schreib's in die Kommentare. (+ 1.47s golden CTA hold)
    "total_dur": TOTAL_DUR,
    "total_frames": TOTAL_FRAMES,
}

# Exact measured speech spans from source_de.mp3 -> clean German subtitles
PHRASES = [
    # === ACT 1 (0.06–22.01s) ===
    (0.06,  1.56,  "Du hechtest in den Banktresor –"),
    (1.72,  4.98,  "1 Sekunde, bevor die 40-Tonnen-Stahltür zuknallt."),
    (5.43,  6.92,  "Auf dem Tisch liegen 10 Koffer."),
    (7.19,  8.53,  "10.000.000 €."),
    (8.80,  11.00, "4 Komplizen starren auf den Geldscanner."),
    (11.37, 12.49, "Der Boss grinst kalt:"),
    (12.95, 14.05, "„Geteilt wird durch 5."),
    (14.51, 15.24, "Oder durch 4.“"),
    (15.63, 17.71, "Plötzlich blitzt der Bildschirm blutrot auf:"),
    (17.99, 19.22, "„9.000.000 € gezählt."),
    (19.44, 20.40, "1 MILLION FEHLT."),
    (20.67, 22.01, "Polizei in 10 Minuten.“"),

    # === ACT 2 (22.35–39.70s) ===
    (22.35, 24.53, "Sofort richten alle 4 ihre Blicke auf dich."),
    (24.83, 26.37, "Du hast die letzten Taschen getragen."),
    (26.63, 28.20, "Du schüttest deinen Rucksack auf den Tisch"),
    (28.22, 29.59, "und drehst jede Tasche um –"),
    (29.90, 30.42, "NICHTS."),
    (30.73, 31.91, "Kein einziger Schein."),
    (32.19, 33.94, "Sie reißen alle 10 Koffer auf."),
    (34.25, 36.12, "Koffer 1 bis 9 sind randvoll –"),
    (36.47, 38.25, "Koffer 10 ist komplett leer."),
    (38.62, 39.70, "Noch 5 Minuten."),

    # === ACT 3 (40.02–56.64s) ===
    (40.02, 43.35, "Du greifst einen 500er und hältst ihn unter die blaue UV-Lampe."),
    (43.69, 44.35, "Er bleibt tot –"),
    (44.71, 46.02, "keine leuchtenden Fasern,"),
    (46.08, 47.33, "kein Sicherheitsstreifen."),
    (47.63, 50.05, "Alle 9 Millionen sind billiges SPIELGELD!"),
    (50.43, 51.82, "Der Scanner zählt nur Bündel –"),
    (52.09, 55.28, "und der Polizeizähler an der Wand hängt nur an einem kleinen Funksender."),
    (55.61, 56.64, "Noch 2 Minuten."),

    # === ACT 4 (56.91–77.36s) ===
    (56.91, 58.03, "Du schreist es heraus:"),
    (58.27, 60.87, "„Das ganze Geld ist falsch! Wir sitzen in einer Falle!“"),
    (61.21, 62.59, "Der Boss lacht eiskalt:"),
    (62.96, 63.78, "„Netter Versuch."),
    (64.17, 65.20, "Wo ist unsere Million?“"),
    (65.54, 66.85, "2 Männer packen dich,"),
    (66.88, 68.70, "reißen die dunkle Geldluke im Boden auf"),
    (68.73, 70.14, "und werfen dich in den Schacht."),
    (70.44, 71.96, "Die Klappe knallt über dir zu."),
    (72.35, 73.97, "Weißer Rauch zischt aus den Rohren."),
    (74.33, 75.08, "10 Sekunden."),
    (75.45, 75.83, "5."),
    (76.21, 76.57, "4."),
    (76.98, 77.36, "3."),

    # === ACT 5 (78.20–113.13s) ===
    (78.20, 79.69, "Die untere Klappe springt auf –"),
    (79.96, 81.84, "blendendes Sonnenlicht trifft dein Gesicht."),
    (82.25, 84.08, "Du stehst in einer stillen Garage,"),
    (84.15, 85.69, "direkt neben eurem Fluchtwagen."),
    (86.06, 89.44, "Langsam ziehst du einen kleinen schwarzen Funkschlüssel aus deinem Ärmel –"),
    (89.75, 90.43, "und lächelst."),
    (90.81, 92.07, "Der Kofferraum springt auf:"),
    (92.29, 93.75, "ALLE 10.000.000 € –"),
    (93.96, 94.33, "echt."),
    (94.65, 97.17, "Ein zweiter Klick verriegelt die Tresortür von außen."),
    (97.49, 99.60, "Alle 4 sitzen im Tresor fest,"),
    (99.65, 101.83, "während draußen echte Polizeisirenen anrücken."),
    (102.19, 105.16, "Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten."),
    (105.51, 107.29, "Also war Koffer 10 dein Köder –"),
    (107.53, 109.94, "und der alte Geldschacht dein vorbereiteter Fluchtweg."),
    (110.38, 110.90, "Verrat"),
    (111.09, 111.77, "oder Notwehr?"),
    (112.05, 113.13, "Schreib's in die Kommentare."),
]

ACCENT_WORDS = {
    "Banktresor", "40-Tonnen-Stahltür", "zuknallt.", "10", "10.000.000", "€.", "€",
    "5.", "4.“", "blutrot", "„9.000.000", "1", "MILLION", "FEHLT.", "NICHTS.",
    "leer.", "5", "500er", "UV-Lampe.", "tot", "Fasern,", "Sicherheitsstreifen.",
    "SPIELGELD!", "Bündel", "Funksender.", "2", "falsch!", "Falle!“", "Million?“",
    "Schacht.", "Klappe", "4.", "3.", "Sonnenlicht", "Funkschlüssel", "Ärmel",
    "lächelst.", "ALLE", "echt.", "verriegelt", "Polizeisirenen", "Köder",
    "Fluchtweg.", "Verrat", "Notwehr?",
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
        # Mandatory soft analog tape warmth (exact ep04/ep18 channel signature)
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
