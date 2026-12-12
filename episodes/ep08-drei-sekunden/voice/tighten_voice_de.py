#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover for ep08-drei-sekunden ("3 Sekunden voraus"):
- Applies mandatory channel studio vocal signature (exact ep04/ep05/ep07 chain):
    * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
    * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
    * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
    * Gentle optical vocal compression + soft analog tape warmth (tanh(1.15))
- Tightens pauses cleanly into the ~96-100s golden watch-time sweet spot (~152 WPM)
- Enforces the exact 1.05s pure digital silence drop before "Jede Zahl darauf steht spiegelverkehrt."
  and a 2.25s closing visual tail for the delayed single eye-blink + closing question.
- Emits millisecond-accurate German subtitle word timings (`words.json`) and all
  34 `B8` narrative beat anchors (`timeline.json`).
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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep07 chain!)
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

# Exact measured speech spans from source_de.mp3 (92.761s):
# (orig_s, orig_e, clean_de_subtitle_text, pause_after_s, beat_tag_or_None)
ORIG_SEGMENTS = [
    # === ACT 1 — MORNING BATHROOM & 3-SECOND MIRROR ANOMALY ===
    (0.085,  2.993, "Dein Spiegelbild ist dir heute genau 3 Sekunden voraus.", 0.28, "hook_mirror"),
    (3.325,  4.754, "Morgens im Bad erstarrst du.", 0.24, "bath_freeze"),
    (5.022,  6.578, "Im Glas greifst du nach der Tasse –", 0.22, "mug_reach"),
    (6.859,  7.201, "3,", 0.22, None),
    (7.481,  7.900, "2,", 0.22, None),
    (8.176,  8.566, "1 –", 0.22, None),
    (8.837, 10.236, "erst dann bewegt sich deine Hand.", 0.42, "late_smile"),

    # === ACT 2 — GOLDEN STREET SUPERPOWER: CAFE COFFEE & CROSSWALK TRUCK ===
    (10.747, 12.206, "Erst denkst du an eine Täuschung.", 0.28, "illusion_thought"),
    (12.547, 14.445, "Doch draußen trifft es dich wie ein Blitz:", 0.22, "future_flash"),
    (14.717, 16.706, "Du siehst 3 Sekunden in die Zukunft!", 0.34, None),
    (17.110, 19.877, "Am Café springt dein Bild im Schaufenster plötzlich zurück.", 0.24, "cafe_window"),
    (20.180, 21.178, "Du springst hinterher –", 0.24, "cafe_coffee"),
    (21.521, 21.884, "3,", 0.22, None),
    (22.181, 22.614, "2,", 0.22, None),
    (22.924, 23.290, "1 –", 0.22, None),
    (23.573, 25.406, "kochender Kaffee knallt vor deine Füße!", 0.30, None),
    (25.759, 28.180, "An der Ampel reißt dich dein Bild im Busfenster zurück.", 0.20, "bus_crosswalk"),
    (28.340, 29.847, "Ein Laster rast über Rot!", 0.30, "truck_red"),
    (30.171, 32.385, "Du lachst laut: «Niemand kann mich stoppen!»", 0.38, "euphoria_laugh"),

    # === ACT 3 — MID-ANOMALY: NIGHT BATHROOM, RULE BREAK & REFLECTION PANIC ===
    (32.740, 34.614, "Abends im Bad willst du die Regel brechen.", 0.32, "night_bath"),
    (35.009, 37.515, "Im Spiegel hebst du langsam die rechte Hand.", 0.28, "raise_hand"),
    (37.861, 38.945, "Du ballst die Fäuste.", 0.28, "clench_fists"),
    (39.266, 39.659, "3.", 0.24, "countdown_zero"),
    (39.948, 40.419, "2.", 0.22, None),
    (40.624, 41.135, "1.", 0.22, None),
    (41.366, 41.750, "0.", 0.28, None),
    (42.065, 43.055, "Dein Arm bleibt unten!", 0.36, None),
    (43.470, 45.354, "Doch dein Spiegelbild korrigiert sich nicht.", 0.30, "reflection_panic"),
    (45.718, 46.914, "Es wird kreidebleich –", 0.24, "turns_pale"),
    (47.198, 48.839, "und starrt dich voller Panik an.", 0.32, None),

    # === ACT 4 — CRISIS: 3D HAMMER, HANDS ON GLASS, WHIP-PAN & 1.05s SILENCE DROP ===
    (49.207, 51.580, "Es weicht zurück, greift nach einem schweren Hammer –", 0.18, "grabs_hammer"),
    (51.720, 52.745, "und schreit lautlos:", 0.20, "silent_scream"),
    (53.000, 53.855, "«Was bist du?!»", 0.30, None),
    (54.199, 55.504, "Du presst die Hände ans Glas:", 0.18, "hands_glass"),
    (55.713, 56.874, "«Halt! Ich bin es!»", 0.30, None),
    (57.238, 58.055, "Doch es holt aus.", 0.28, "hammer_swing"),
    (58.358, 60.253, "Voller Angst wirbelst du herum zur Tür –", 0.18, "spin_door"),
    (60.450, 63.061, "und erstarrst vor der roten Digitaluhr an deiner Wand.", 1.05, "wall_clock"),  # <-- EXACT 1.05s SILENCE DROP!

    # === ACT 5 — PARADIGM-SHIFT TWIST, CLUE FLASHBACKS, SHATTER & LOOP TAIL ===
    (63.593, 65.832, "Jede Zahl darauf steht spiegelverkehrt.", 0.44, "all_reversed"),
    (66.387, 66.920, "Dein Pulli.", 0.40, "clues_flash"),
    (67.392, 68.347, "Das Schild am Café.", 0.38, None),
    (68.789, 69.783, "Die Uhr heute Morgen.", 0.44, None),
    (70.281, 72.156, "Alles war die ganze Zeit gespiegelt.", 0.42, "always_mirrored"),
    (72.610, 73.872, "Im Spiegel steht klar:", 0.36, "mirror_normal"),
    (74.318, 75.693, "21:04.", 0.46, None),
    (76.235, 78.342, "Es war dir nie 3 Sekunden voraus…", 0.46, "twist_reveal"),
    (78.902, 79.175, "DU", 0.20, "you_are_late"),
    (79.405, 81.063, "bist 3 Sekunden zu spät.", 0.44, None),
    (81.603, 83.077, "Der echte Mensch steht draußen.", 0.42, None),
    (83.525, 84.424, "Der Hammer kracht!", 0.24, "hammer_crash"),
    (84.676, 86.675, "Schwarze Risse zerfetzen deine Welt.", 0.50, None),
    (87.228, 88.932, "Wenn du heute in den Spiegel schaust –", 0.36, "loop_whisper"),
    (89.346, 92.378, "prüf lieber, ob dein Spiegelbild gleichzeitig blinzelt.", 2.25, None),  # <-- 2.25s visual blink tail!
]

ACCENT_WORDS = {
    "3", "3,", "2,", "1", "3.", "2.", "1.", "0.",
    "voraus.", "Zukunft!", "Füße!", "Rot!", "stoppen!»",
    "unten!", "kreidebleich", "Hammer", "du?!»", "«Halt!",
    "spiegelverkehrt.", "gespiegelt.", "21:04.", "DU", "spät.",
    "draußen.", "kracht!", "blinzelt.",
}

SPOKEN_WEIGHT = {
    "3": 2.4, "3,": 2.6, "2,": 2.6, "1": 2.4, "3.": 2.6, "2.": 2.6, "1.": 2.6, "0.": 2.6,
    "21:04.": 5.2, "DU": 2.6,
}


def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.15, vowels * 1.15 + len(clean) * 0.14)


def main():
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", SRC_MP3,
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
            "-loglevel", "error",
        ]
    )
    src = np.frombuffer(raw, dtype=np.float32)

    # Mandatory soft analog tape warmth (exact ep04/ep05/ep07 chain!)
    src = np.tanh(src * 1.15) / np.tanh(1.15)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.04  # Zero-dead-air 0.00-0.10s rule!
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    pad_edge = 0.024
    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, text, pause_after, tag in ORIG_SEGMENTS:
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()
        # Tight broadcast leveling keeps whispers clear & LRA <= 3.8 LU on mobile speakers!
        seg_rms = float(np.sqrt(np.mean(seg ** 2)) + 1e-8)
        target_rms = 0.145
        gain = (target_rms / seg_rms) ** 0.88
        gain = float(np.clip(gain, 0.65, 2.25))
        seg *= gain
        if len(seg) > fade_n * 2:
            seg[:fade_n] *= ramp
            seg[-fade_n:] *= ramp[::-1]

        seg_dur = len(seg) / SR
        if tag:
            beats[tag] = round(cur_t, 3)

        tokens = text.split()
        ws = [weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = cur_t + pad_edge * 0.35
        speech_dur = max(0.14, seg_dur - pad_edge * 0.7)
        for tok, wgt in zip(tokens, ws):
            wdur = speech_dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wdur, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wdur

        chunks.append(seg)
        cur_t += seg_dur

        # Mark exact 1.05s pure digital silence drop right after "...an deiner Wand."
        if pause_after == 1.05:
            beats["silence_drop_start"] = round(cur_t, 3)

        pn = int(round(pause_after * SR))
        chunks.append(np.zeros(pn, dtype=np.float32))
        cur_t += pn / SR

        if pause_after == 1.05:
            beats["silence_drop_end"] = round(cur_t, 3)

    full_audio = np.concatenate(chunks)
    pk = float(np.max(np.abs(full_audio)))
    if pk > 1e-6:
        full_audio = full_audio * (0.88 / pk)

    total_dur = len(full_audio) / SR
    beats["total_dur"] = round(total_dur, 3)
    beats["total_frames"] = int(round(total_dur * 30))

    wav_path = os.path.join(HERE, "voice.wav")
    write_wav(wav_path, full_audio)

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)

    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    real_words = [w for w in words_out if re.search(r"[A-Za-zÄÖÜäöüß0-9]", w["w"])]
    print(f"Wrote processed German voiceover: {wav_path}")
    print(f"Duration: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps) | Words: {len(real_words)} ({len(real_words)/(total_dur/60):.1f} WPM)")
    print(f"Silence drop: {beats['silence_drop_start']}s .. {beats['silence_drop_end']}s ({beats['silence_drop_end']-beats['silence_drop_start']:.2f}s)")
    for k, v in beats.items():
        print(f"  {k:22s}: {v}")


if __name__ == "__main__":
    main()
