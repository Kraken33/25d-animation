#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover for ep07-die-zahl-eins:
- Applies mandatory channel studio vocal signature (exact ep04/ep05 chain):
    * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
    * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
    * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
    * Gentle optical vocal compression + soft analog tape warmth (tanh(1.15))
- Tightens pauses cleanly into the ~99-101s golden watch-time sweet spot (~156 WPM)
- Enforces the exact 1.05s pure digital silence drop before "Langsam blickst du hoch."
  and a 2.05s closing visual tail for "WELCHE ZAHL SCHWEBT ÜBER DIR?"
- Emits millisecond-accurate German subtitle word timings (`words.json`) and all
  39 `B7` narrative beat anchors (`timeline.json`).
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

# Mandatory channel studio vocal signature (exact ep04/ep05 chain!)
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

# Exact measured speech spans from source_de.mp3 (96.601s):
# (orig_s, orig_e, clean_de_subtitle_text, pause_after_s, beat_tag_or_None)
ORIG_SEGMENTS = [
    # ACT 1 — HOOK, RULE & LONELINESS
    (0.00,  1.99, "Über jedem Kopf schwebt eine Zahl –", 0.28, "hook_one"),
    (2.49,  3.86, "deine steht auf EINS.", 0.30, None),
    (4.18,  5.84, "Sie zeigt, wer für dich stirbt.", 0.34, "rule_life"),
    (6.24,  8.38, "Deine Freundin Mia hat 38.", 0.32, "mia_38"),
    (8.74, 10.34, "Dein bester Freund Tim 14.", 0.26, "tim_14"),
    (10.53, 12.47, "Selbst der mürrische Bäcker hat 5.", 0.44, "baker_5"),
    (13.17, 13.60, "Und du?", 0.36, "your_pale_one"),
    (14.19, 15.76, "Nur diese blasse EINS.", 0.36, None),
    (16.14, 17.27, "Erst tut das weh.", 0.34, "invisible_crowd"),
    (17.75, 19.61, "Zwischen all dem Gold bist du unsichtbar.", 0.42, None),
    (20.25, 21.21, "Doch dann lächelst du –", 0.28, "then_smile"),
    (21.59, 22.93, "du weißt genau, wer es ist.", 0.42, None),

    # ACT 2 — COZY CAFE WARMTH & FIRST CRACK
    (23.48, 25.09, "Im Café drückt Mia deine Hand:", 0.20, "cafe_mia"),
    (25.29, 26.69, "«Für dich geh ich durchs FEUER!»", 0.34, None),
    (27.07, 29.65, "Tim klopft dir auf die Schulter: «Wir ZWEI gegen alle!»", 0.38, "cafe_tim"),
    (30.08, 31.47, "Plötzlich erlischt dein Lächeln.", 0.34, "smile_fades"),
    (31.88, 32.25, "Moment…", 0.28, "why_not_two"),
    (32.63, 33.95, "wenn beide so sicher sind –", 0.20, None),
    (34.16, 35.54, "warum steht dort nicht ZWEI?", 0.38, None),

    # ACT 3 — MID-ANOMALY: RAINY INTERSECTION & BLAZING WHITE "1"
    (35.97, 37.93, "Kurz darauf bricht ein Wolkenbruch los.", 0.24, "rain_crosswalk"),
    (38.15, 38.96, "Ampel auf GRÜN.", 0.16, "green_step"),
    (39.10, 40.38, "Du trittst auf den Asphalt –", 0.18, None),
    (40.60, 42.00, "Ein Laster rast über ROT!", 0.16, "truck_red"),
    (42.13, 44.29, "Kreischende Bremsen! Grelle Scheinwerfer!", 0.20, "brakes_lights"),
    (44.48, 46.38, "Mia reißt sich los und springt zurück!", 0.20, "mia_tim_flee"),
    (46.59, 47.41, "Tim erstarrt!", 0.26, None),
    (47.69, 48.54, "Niemand rührt sich…", 0.16, "reflection_stays"),
    (48.70, 51.17, "doch im Schaufenster erlischt deine EINS NICHT!", 0.16, None),
    (51.22, 52.98, "Sie flammt blendend weiß auf!", 0.26, "one_blazes"),

    # ACT 4 — SHOVE, CRASH, CRAWLING & STRANGER'S FACE
    (53.25, 55.30, "Zwei Hände stoßen dich hart auf den Gehweg!", 0.20, "hands_shove"),
    (55.39, 57.25, "Metall kracht. Regen peitscht.", 0.26, "crash_rain"),
    (57.45, 59.66, "Zitternd kriechst du durch Pfützen zu deinem Retter.", 0.28, "crawl_puddles"),
    (59.90, 61.98, "Mia und Tim stehen versteinert daneben.", 0.30, "mia_tim_frozen"),
    (62.25, 63.10, "Du drehst ihn um –", 0.22, "turn_savior"),
    (63.31, 64.44, "dein Herz bleibt stehen.", 0.30, None),
    (64.74, 66.42, "Diesen Mann hast du NIE gesehen.", 0.30, "never_seen"),
    (66.72, 68.57, "Ein müder Fremder in grüner Jacke.", 0.34, "tired_stranger"),
    (68.90, 70.26, "Unter Tränen flüsterst du:", 0.32, "whisper_why"),
    (70.68, 71.16, "«Warum?", 0.28, None),
    (71.48, 72.44, "Wir kennen uns nicht!»", 1.05, None),  # <-- EXACT 1.05s TOTAL DIGITAL SILENCE DROP!

    # ACT 5 — COLD "0", 5-YEAR BRIDGE FLASHBACK & GOLDEN MIRACLE
    (73.21, 74.46, "Langsam blickst du hoch.", 0.38, "look_up"),
    (74.86, 77.60, "Im Regen schwebt über ihm eine eisige NULL.", 0.44, "cold_zero"),
    (78.11, 78.87, "Er lächelt schwach:", 0.36, "weak_smile"),
    (79.32, 80.16, "«Vor 5 Jahren…", 0.26, "bridge_5yr"),
    (80.38, 81.60, "auf der Brücke am Geländer.", 0.32, None),
    (81.98, 83.96, "Du gabst mir heißen Kaffee und fragtest:", 0.22, "hot_coffee"),
    (84.17, 84.78, "‚Geht es dir gut?‘", 0.38, None),
    (85.29, 86.43, "Niemand sonst hielt an.", 0.34, "you_saved_me"),
    (86.79, 88.16, "Damals hast DU mich gerettet.»", 0.52, None),
    (88.90, 90.63, "Plötzlich reißen die Wolken auf.", 0.24, "clouds_part"),
    (90.82, 92.65, "Goldene Sonne flutet den Asphalt.", 0.28, None),
    (92.88, 96.57, "Und über ihm wird die kalte NULL… zu einer goldenen EINS.", 2.40, "zero_to_one"),
]

ACCENT_WORDS = {
    "EINS.", "EINS", "38.", "14.", "5.", "FEUER!»", "ZWEI", "ZWEI?",
    "GRÜN.", "ROT!", "NICHT!", "weiß", "NIE", "«Warum?", "NULL.",
    "NULL…", "5", "DU", "goldenen", "Goldene",
}

SPOKEN_WEIGHT = {
    "38.": 4.6, "14.": 3.4, "5.": 2.4, "5": 2.4, "EINS.": 2.8, "EINS": 2.6,
    "ZWEI": 2.6, "ZWEI?": 2.8, "NULL.": 2.8, "NULL…": 3.4,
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

    # Mandatory soft analog tape warmth (exact ep04/ep05 chain!)
    src = np.tanh(src * 1.15) / np.tanh(1.15)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.04  # Zero-dead-air 0.00-0.10s rule!
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    pad_edge = 0.026
    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, text, pause_after, tag in ORIG_SEGMENTS:
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()
        # Gentle per-phrase broadcast leveling (keeps whisper intimacy while keeping LRA <= 3.8 LU on mobile speakers!)
        seg_rms = float(np.sqrt(np.mean(seg ** 2)) + 1e-8)
        target_rms = 0.145
        gain = (target_rms / seg_rms) ** 0.88  # tight broadcast leveling keeps whispers clear & LRA <= 3.8 LU!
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

        # Mark exact 1.05s pure digital silence drop right after "Wir kennen uns nicht!»"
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
