#!/usr/bin/env python3
"""
Applies a subtle, natural studio vocal signature to the German ElevenLabs voiceover
(-0.8 semitone pitch/timbre shift + warm broadcast EQ + analog harmonic warmth +
subtle dry-room studio ambience) AND tightens long inter-sentence silences (Ep01 formula!)
for punchy Shorts pacing without sounding robotic or stock-TTS.

Outputs:
  - episodes/ep04-letzter-zug/voice/voice.wav     (48 kHz mono 24-bit, processed DE)
  - episodes/ep04-letzter-zug/voice/words.json    (exact German word timings + accents)
  - episodes/ep04-letzter-zug/voice/timeline.json (exact beat markers)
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

SRC_MP3 = "/Users/vanluv/.gemini/antigravity/brain/686476ec-98b5-4d96-b510-329d38fc808b/.user_uploaded/uploaded_media_1796737721732.mp3"

# Subtle unique studio vocal chain:
#  - Pitch/timbre down -0.8 semitones (factor 0.955) with tempo restored (1/0.955 = 1.04712)
#  - Broadcast EQ (warm chest +2.2dB @ 155Hz, clear mid -1.8dB @ 420Hz, presence +2.0dB @ 3.2kHz)
#  - Subtle studio booth early reflection (16ms/29ms @ 5%/2.5% — natural room life, zero echo)
#  - Gentle optical vocal compression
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

# Exact 48 measured speech spans from uploaded_media_1796737721732.mp3:
# (orig_s, orig_e, clean_subtitle_text, tight_pause_after_s, beat_tag_or_None)
ORIG_SEGMENTS = [
    (0.06, 0.76, "Stell dir vor:", 0.16, "hook_train"),
    (1.14, 2.76, "Du sitzt in der letzten U-Bahn –", 0.14, None),
    (3.14, 5.40, "doch sie rast einfach an deiner Station vorbei.", 0.18, None),
    (5.80, 6.60, "Immer schneller.", 0.22, "faster"),
    (7.04, 8.20, "Die Türen sind verriegelt.", 0.18, "doors_locked"),
    (8.58, 10.02, "Über dir blinkt die Anzeige:", 0.14, None),
    (10.28, 11.00, "Kein Halt.", 0.22, None),
    (11.32, 12.82, "Du rennst zur Fahrerkabine –", 0.14, "empty_cab"),
    (13.22, 13.82, "sie ist leer.", 0.16, None),
    (14.24, 15.00, "Kein Fahrer.", 0.18, None),
    (15.26, 18.16, "Du reißt an der Notbremse, aber der Hebel blockiert.", 0.24, "brake_jammed"),
    (18.62, 19.38, "Du drehst dich um.", 0.18, "passengers_turn"),
    (19.80, 22.02, "Im Wagen sitzen 6 andere Passagiere.", 0.18, None),
    (22.44, 24.82, "Doch niemand schreit. Niemand schaut auf.", 0.20, None),
    (25.34, 28.50, "Alle starren ruhig auf ihre Handys, als wäre nichts passiert.", 0.20, None),
    (28.94, 31.14, "Du winkst einer Frau direkt vor dem Gesicht –", 0.16, "wave_woman"),
    (31.56, 32.88, "sie blinzelt nicht einmal.", 0.28, None),
    (33.60, 35.00, "Und plötzlich erstarrst du.", 0.18, "window_freeze"),
    (35.40, 37.40, "Du schaust in die dunkle Fensterscheibe.", 0.20, None),
    (37.78, 41.24, "Im Spiegelbild sitzen alle 6 Passagiere auf ihren Plätzen.", 0.20, "no_reflection"),
    (41.66, 42.88, "Nur du bist nicht da.", 0.22, None),
    (43.42, 44.20, "Du hebst die Hand –", 0.18, None),
    (44.68, 45.98, "im Glas ist NICHTS.", 0.28, None),
    (46.36, 48.32, "Dein Blick fällt auf das Handy neben dir.", 0.16, "phone_news"),
    (48.74, 49.54, "Eine Eilmeldung:", 0.14, None),
    (49.96, 54.40, "23:14 – schweres U-Bahn-Unglück im Tunnel. 7 Tote.", 0.24, None),
    (54.94, 57.00, "Du reißt den Kopf hoch zur Uhr über der Tür.", 0.18, "clock_2312"),
    (57.44, 60.54, "23:12. Noch genau 2 Minuten.", 0.22, None),
    (61.00, 64.02, "Jetzt begreifst du: Du bist ihre einzige Chance!", 0.18, "epiphany_smash"),
    (64.36, 69.04, "Du schlägst die Scheibe der Notentriegelung ein und stemmst dich mit aller Kraft gegen den Hebel.", 0.16, None),
    (69.36, 71.62, "Funken sprühen. Die Bremsen kreischen.", 0.18, "sparks_scream"),
    (72.04, 73.42, "23:13…", 0.20, None),
    (73.78, 74.26, "5.", 0.30, "count_5"),
    (74.66, 75.12, "4.", 0.30, "count_4"),
    (75.58, 76.00, "3.", 0.42, "count_3"),
    (76.50, 77.24, "Der Zug steht –", 0.16, "train_stops"),
    (77.60, 79.72, "2 Meter vor dem eingestürzten Tunnel.", 0.22, None),
    (80.04, 81.36, "Die Türen zischen auf.", 0.14, "doors_escape"),
    (81.62, 85.26, "Die 6 Passagiere schrecken hoch und rennen lebend auf den Bahnsteig.", 0.16, None),
    (85.52, 86.56, "Du willst hinterher –", 0.16, "doors_shut"),
    (86.90, 89.08, "doch die Türen schließen sich direkt vor dir.", 0.42, None),
    (89.62, 93.46, "Draußen auf dem großen Bahnsteig-Monitor ändert sich plötzlich die Eilmeldung.", 0.18, "platform_monitor"),
    (93.80, 96.34, "Aus 7 Toten werden 6 Überlebende.", 0.20, None),
    (96.76, 98.26, "Nur 1 einziges Opfer –", 0.18, "one_victim"),
    (98.64, 100.00, "der Mann an der Notbremse.", 0.30, None),
    (100.52, 101.96, "Du schaust zurück ins Fenster.", 0.18, "final_window"),
    (102.30, 105.50, "Und verstehst endlich, warum du kein Spiegelbild hattest.", 0.34, None),
    (106.10, 107.98, "Hättest du die Bremse trotzdem gezogen?", 0.78, "final_question"),
]

ACCENT_WORDS = {
    "U-Bahn", "schneller.", "verriegelt.", "Kein", "Halt.", "leer.", "Fahrer.",
    "blockiert.", "6", "blinzelt", "NICHTS.", "23:14", "7", "Tote.", "23:12.",
    "2", "Minuten.", "Chance!", "Funken", "23:13…", "5.", "4.", "3.",
    "lebend", "schließen", "Überlebende.", "1", "Opfer", "Notbremse.",
    "Spiegelbild", "gezogen?",
}

SPOKEN_WEIGHT = {
    "23:14": 6.8, "23:12.": 6.8, "23:13…": 6.8,
    "6": 2.4, "7": 2.4, "2": 2.4, "5.": 2.4, "4.": 2.4, "3.": 2.4, "1": 2.4,
}


def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


def main():
    # Decode + apply subtle studio vocal signature cleanly via ffmpeg
    raw = subprocess.check_output(
        ["ffmpeg", "-i", SRC_MP3, "-af", FFMPEG_VOCAL_CHAIN, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-", "-loglevel", "error"]
    )
    src = np.frombuffer(raw, dtype=np.float32)

    # Gentle analog tape harmonic warmth (very subtle!)
    src = np.tanh(src * 1.15) / np.tanh(1.15)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.06
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    pad_edge = 0.035
    fade_n = int(0.014 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, text, pause_after, tag in ORIG_SEGMENTS:
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()
        if len(seg) > fade_n * 2:
            seg[:fade_n] *= ramp
            seg[-fade_n:] *= ramp[::-1]

        seg_dur = len(seg) / SR
        if tag:
            beats[tag] = round(cur_t, 3)

        tokens = text.split()
        ws = [weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = cur_t + pad_edge * 0.4
        speech_dur = max(0.15, seg_dur - pad_edge * 0.8)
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

        pn = int(round(pause_after * SR))
        chunks.append(np.zeros(pn, dtype=np.float32))
        cur_t += pn / SR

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

    print(f"Wrote processed German voiceover: {wav_path}")
    print(f"Duration: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps) | Words: {len(words_out)} ({len(words_out)/total_dur:.2f} w/s)")
    for k, v in beats.items():
        print(f"  {k:20s}: {v}")


if __name__ == "__main__":
    main()
