#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`) for ep12-experiment-stille
("Experiment Stille: Sag kein einziges Wort!"):
  - Applies mandatory channel studio vocal signature (exact ep04/ep05/ep09/ep11 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> 1:1 speed)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Tightens inter-phrase dead air into crisp ~93–96 s Shorts cadence (0.04s zero-dead-air hook)
  - Preserves continuous un-sliced multi-clause phrases with exact sub-beat anchors
  - Preserves dramatic 0.42s pre-shout freeze (`tension_drop_start..tension_drop_end`)
    and 1.30s lingering red "?" riddle tail
  - Emits millisecond-accurate German subtitle word timings (`words.json`) and all
    45 `B12` shot/SFX beat anchors (`timeline.json`).
"""
import json
import os
import re
import subprocess
import sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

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

# Measured speech spans from source_de.mp3 (104.908s).
# Each item: (orig_s, orig_e, sub_clauses, pause_after_s)
# where sub_clauses is a list of (clause_orig_s, clause_orig_e, subtitle_de, beat_tag_or_None).
# Keeping multi-clause spans inside one audio slice avoids any mid-sentence splice artifact
# while giving millisecond-exact beat anchors and subtitle timing!
SPANS = [
    # === ACT 1 — DIE HALLE & DIE TÖDLICHE REGEL (Shots #01–#05) ===
    (0.055, 3.330, [
        (0.055, 2.150, "Du wirst in einer riesigen Halle eingesperrt –", "s01_lock_in"),
        (2.150, 3.330, "mit 100 Fremden.", None),
    ], 0.14),
    (3.620, 4.140, [
        (3.620, 4.140, "Der Preis:", "s02_prize"),
    ], 0.10),
    (4.395, 5.705, [
        (4.395, 5.705, "500.000 Dollar.", None),
    ], 0.16),
    (5.995, 7.145, [
        (5.995, 7.145, "Doch es gibt eine Regel:", "s02_rule"),
    ], 0.12),
    (7.405, 8.725, [
        (7.405, 8.725, "Sagst du auch nur ein Wort –", None),
    ], 0.08),
    (8.830, 10.135, [
        (8.830, 10.135, "fliegst du sofort RAUS.", "s03_out"),
    ], 0.18),
    (10.475, 12.075, [
        (10.475, 12.075, "Die Mikrofone hören ALLES –", "s04_mics"),
    ], 0.10),
    (12.265, 13.865, [
        (12.265, 13.865, "selbst das leiseste Flüstern.", None),
    ], 0.18),
    (14.285, 15.545, [
        (14.285, 15.545, "Das Geld kriegt nur EINER.", "s04_one_winner"),
    ], 0.16),
    (15.845, 20.565, [
        (15.845, 18.870, "Und wenn nach 24 Stunden noch mindestens zwei schweigen –", "s04_24h"),
        (18.870, 20.565, "verbrennt die halbe Million einfach.", "s05_burn"),
    ], 0.28),

    # === ACT 2 — DER PSYCHOKRIEG (Shots #06–#12) ===
    (20.915, 22.795, [
        (20.915, 22.795, "Ein echter Psychokrieg beginnt.", "s06_war"),
    ], 0.14),
    (23.145, 26.305, [
        (23.145, 26.305, "In der ersten Stunde will ein riesiger Kämpfer alle einschüchtern.", "s06_fighter"),
    ], 0.16),
    (26.695, 28.245, [
        (26.695, 28.245, "Niemand zuckt auch nur zusammen.", "s07_no_flinch"),
    ], 0.18),
    (28.705, 31.185, [
        (28.705, 31.185, "Eine Frau fängt an zu weinen, um Mitleid zu wecken.", "s08_cry"),
    ], 0.14),
    (31.515, 32.725, [
        (31.515, 32.725, "Alle drehen sich einfach weg.", "s09_turn_away"),
    ], 0.16),
    (33.075, 35.775, [
        (33.075, 35.775, "Ein Geschäftsmann holt sein Handy raus und zeigt eine Nachricht:", "s10_phone"),
    ], 0.14),
    (36.105, 38.685, [
        (36.105, 37.270, "„Sag nur ein Wort –", "s11_bribe"),
        (37.270, 38.685, "ich geb dir EINE MILLION!“", None),
    ], 0.16),
    (39.085, 40.405, [
        (39.085, 40.405, "Doch niemand fällt drauf rein.", "s12_no_bite"),
    ], 0.22),

    # === ACT 3 — 18 STUNDEN SPÄTER & LUKAS FINDET DIE LÜCKE (Shots #13–#21) ===
    (40.825, 42.075, [
        (40.825, 42.075, "18 Stunden vergehen.", "s13_18h"),
    ], 0.14),
    (42.405, 45.715, [
        (42.405, 45.715, "Von 101 Teilnehmern sind nur noch 31 übrig.", "s14_31_left"),
    ], 0.16),
    (46.085, 48.545, [
        (46.085, 48.545, "Jeder wartet darauf, dass ein anderer aufgibt.", "s15_waiting"),
    ], 0.18),
    (48.855, 51.925, [
        (48.855, 51.925, "Doch ganz in der Ecke sitzt der 23-jährige Lukas.", "s16_lukas_intro"),
    ], 0.12),
    (52.185, 53.855, [
        (52.185, 53.855, "Er versucht niemanden einzuschüchtern.", None),
    ], 0.14),
    (54.105, 56.015, [
        (54.105, 56.015, "Stattdessen liest er noch einmal die Regeln.", "s17_reread"),
    ], 0.14),
    (56.365, 58.315, [
        (56.365, 58.315, "Und plötzlich fällt ihm ein Detail auf.", "s18_detail"),
    ], 0.16),
    (58.675, 59.185, [
        (58.675, 59.185, "Da steht:", "s19_written"),
    ], 0.10),
    (59.365, 61.495, [
        (59.365, 61.495, "„Raus fliegt, wer ein Wort AUSSPRICHT.“", "s20_rule_quote"),
    ], 0.14),
    (61.825, 63.415, [
        (61.825, 63.415, "Nicht wer sich entscheidet zu reden.", "s21_distinction"),
    ], 0.12),
    (63.705, 66.115, [
        (63.705, 65.200, "Sondern wer einfach ein Wort", None),
        (65.200, 66.115, "AUSSPRICHT!", None),
    ], 0.20),

    # === ACT 4 — DIE ERKENNTNIS & DER GANG INS ZENTRUM (Shots #22–#30) ===
    (66.435, 67.445, [
        (66.435, 67.445, "Und Lukas begreift:", "s22_realize_head"),
    ], 0.10),
    (67.705, 69.785, [
        (67.705, 69.785, "Man muss niemanden überzeugen zu reden.", "s23_not_convince"),
    ], 0.12),
    (69.925, 72.105, [
        (69.925, 72.105, "Man muss dafür sorgen, dass sie nicht schweigen können.", "s24_cant_stay_silent"),
    ], 0.22),
    (72.445, 74.105, [
        (72.445, 74.105, "Noch 10 Minuten bis zum Ende.", "s25_10min"),
    ], 0.22),
    (74.445, 77.005, [
        (74.445, 75.880, "Lukas steht auf und geht langsam", "s25_stand_up"),
        (75.880, 77.005, "in die Mitte der Halle.", "s26_walk_center"),
    ], 0.20),
    (77.435, 78.135, [
        (77.435, 78.135, "3 Minuten.", "s27_3min"),
    ], 0.26),
    (78.655, 82.155, [
        (78.655, 80.190, "Er holt ein Blatt Papier heraus,", "s28_paper"),
        (80.190, 82.155, "schreibt nur eine einzige Zeile –", "s29_write"),
    ], 0.14),
    (82.355, 83.995, [
        (82.355, 83.995, "und hält es hoch über seinen Kopf.", "s30_raise"),
    ], 0.24),

    # === ACT 5 — DIE 12-MANN-FALLE & DAS RÄTSEL-ENDE (Shots #31–#37) ===
    (84.335, 86.565, [
        (84.335, 86.565, "12 Menschen lesen, was darauf steht.", "s31_read"),
    ], 0.18),
    (86.985, 89.385, [
        (86.985, 89.385, "Für eine Sekunde erstarrt die ganze Halle.", "s32_freeze"),
    ], 0.42),  # Crisp 0.42s pre-outburst tension drop!
    (89.715, 93.195, [
        (89.715, 92.220, "Und dann schreien alle 12 gleichzeitig", "s33_shout"),
        (92.220, 93.195, "ein einziges WORT!", None),
    ], 0.46),
    (93.515, 95.345, [
        (93.515, 95.345, "Die Mikrofone leuchten ROT auf.", "s35_mics_red"),
    ], 0.16),
    (95.505, 97.425, [
        (95.505, 97.425, "12 Teilnehmer fliegen RAUS.", "s35_12_out"),
    ], 0.24),
    (97.725, 98.755, [
        (97.725, 98.755, "Doch das Verrückteste:", "s36_no_sound"),
    ], 0.16),
    (99.095, 101.875, [
        (99.095, 99.770, "Lukas", None),
        (99.770, 101.875, "hat keinen einzigen Laut von sich gegeben.", None),
    ], 0.34),
    (102.315, 104.700, [
        (102.315, 102.800, "Aber", "s37_riddle"),
        (102.800, 104.700, "was stand eigentlich auf diesem BLATT?", None),
    ], 1.30),  # Dramatic lingering red "?" riddle tail
]

ACCENT_WORDS = {
    "100", "500.000", "RAUS.", "ALLES", "EINER.", "24", "Psychokrieg",
    "EINE", "MILLION!“", "18", "101", "31", "23-jährige", "Lukas.",
    "AUSSPRICHT.“", "AUSSPRICHT!", "10", "3", "12", "WORT!", "ROT", "BLATT?",
}

SPOKEN_WEIGHT = {
    "100": 2.4, "500.000": 4.6, "24": 4.0, "18": 2.4, "101": 4.0,
    "31": 3.6, "23-jährige": 4.6, "10": 1.6, "3": 1.5, "12": 1.7,
}


def syllable_weight(w: str) -> float:
    if w in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[w]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


def decode_with_studio_chain(mp3_path: str) -> np.ndarray:
    """Decodes MP3 at 48 kHz mono and applies mandatory -0.8st studio vocal signature + tape warmth."""
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", mp3_path,
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
            "-loglevel", "error",
        ]
    )
    y = np.frombuffer(raw, dtype=np.float32).copy()
    # Mandatory soft analog tape warmth (exact ep04 chain)
    return (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)


def main():
    src = decode_with_studio_chain(SRC_MP3)
    src_dur = len(src) / SR
    print(f"Decoded & styled source_de.mp3: {src_dur:.3f}s ({len(src)} samples @ {SR} Hz)")

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.04  # Zero-dead-air hook start
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, clauses, pause_after in SPANS:
        i0 = max(0, int(round(orig_s * SR)))
        i1 = min(len(src), int(round(orig_e * SR)))
        seg = src[i0:i1].copy()
        fn = min(fade_n, len(seg) // 4)
        if fn > 1:
            seg[:fn] *= ramp[:fn]
            seg[-fn:] *= ramp[:fn][::-1]

        seg_start_t = cur_t
        seg_dur = len(seg) / SR
        span_len = max(1e-6, orig_e - orig_s)

        has_s32 = False
        for c_s, c_e, sub_text, tag in clauses:
            rel_s = (c_s - orig_s) / span_len
            rel_e = (c_e - orig_s) / span_len
            ct0 = seg_start_t + rel_s * seg_dur
            ct1 = seg_start_t + rel_e * seg_dur
            cdur = max(0.05, ct1 - ct0)

            if tag is not None:
                beats[tag] = round(ct0, 3)
                if tag == "s32_freeze":
                    has_s32 = True

            tokens = sub_text.split()
            ws = [syllable_weight(tok) for tok in tokens]
            tw = sum(ws)
            wt = ct0
            for tok, wgt in zip(tokens, ws):
                wdur = cdur * (wgt / tw)
                words_out.append({
                    "w": tok,
                    "s": round(wt, 3),
                    "e": round(wt + wdur, 3),
                    "accent": tok in ACCENT_WORDS,
                })
                wt += wdur

        chunks.append(seg)
        cur_t += seg_dur

        if has_s32:
            beats["tension_drop_start"] = round(cur_t, 3)

        pause_n = int(round(pause_after * SR))
        chunks.append(np.zeros(pause_n, dtype=np.float32))
        cur_t += pause_n / SR

        if has_s32:
            beats["tension_drop_end"] = round(cur_t, 3)

    full = np.concatenate(chunks)
    # Clean RMS normalize (matching ep12 build_audio.py expectations)
    active = full[np.abs(full) > 0.015]
    rms = float(np.sqrt(np.mean(active ** 2)) + 1e-9)
    full = np.clip(full * (0.16 / rms), -0.95, 0.95)

    total_dur = len(full) / SR
    beats["total_dur"] = round(total_dur, 3)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([full, full]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    total_frames = int(np.ceil(total_dur * 30.0))
    print(f"Wrote {out_wav} ({total_dur:.3f}s / {total_frames}f, {len(words_out)} words, {len(beats)} beats)")
    for k, v in beats.items():
        if k != "total_dur":
            print(f"  {k:22s}: {v:6.2f}s (@{int(round(v*30)):4d})")


if __name__ == "__main__":
    main()
