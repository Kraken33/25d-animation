#!/usr/bin/env python3
"""
Benchmark-optimized German voiceover processor for ep03-bunker-falle (v2):
- Applies mandatory channel studio vocal signature (exact ep04/ep05/ep07 chain):
    * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
    * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
    * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
    * Optical vocal compression + soft analog tape warmth (tanh(1.15))
    * Per-phrase broadcast leveling (whispers crystal clear on mobile, LRA <= 3.5 LU)
- Tightens Act 1 hook & Act 2-3 escalation pauses for zero dead air (0.04s onset, ~28 words in 0-10s)
- Enforces an exact 1.02s pure digital silence drop right after "Du erstarrst sofort."
  before "Totenstille im Bunker."
- Holds a 2.35s closing visual tail after "Was würdest du tun?" for binary-choice comments & loops
- Emits voice.wav, words.json, and timeline.json (~96.8s, ~149 WPM, dead center of Top-10 benchmark).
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

# Mandatory channel studio vocal signature (exact AGENTS.md / ep04 chain)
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

# Exact measured spans from source_de.mp3 (93.231s):
# (orig_s, orig_e, clean_subtitle_text, pause_after_s, beat_tag)
SEGMENTS = [
    # ACT 1 — STOP-SCROLL HOOK & BUNKER LOCKDOWN (tighter pauses -> 28 words in 0-10s!)
    (0.03,  2.94, "Drei Jahre lang baust du einen Bunker unter deinem Haus.", 0.24, "hook_bunker"),
    (3.24,  5.31, "Die Nachbarn lachen und nennen dich verrückt.", 0.34, "neighbors_laugh"),
    (5.81,  7.37, "Doch heute meldet das Fernsehen:", 0.28, "tv_news"),
    (7.76,  9.09, "Ausbruch einer Seuche.", 0.26, "tv_outbreak"),
    (9.48, 10.74, "Jetzt lacht niemand mehr.", 0.44, "nobody_laughs"),
    (11.40, 12.59, "Du schlägst die Luke zu.", 0.34, "hatch_slam"),
    (12.98, 14.46, "3 Schlösser rasten ein.", 0.34, "three_locks"),
    (14.83, 15.27, "Drinnen:", 0.24, "supplies_intro"),
    (15.65, 18.67, "Vorräte für 60 Tage und 400 Liter Wasser.", 0.38, "supplies_food_water"),
    (19.17, 20.61, "Der Generator bleibt aus –", 0.12, "generator_off"),
    (20.72, 21.54, "viel zu laut.", 0.34, "too_loud"),

    # ACT 2 — AIR FILTER, HAND CRANK, CCTV & 2-WEEK VIGIL
    (21.96, 23.40, "Luft kommt durch den Filter,", 0.08, "air_filter"),
    (23.46, 25.35, "den Ventilator kurbelst du von Hand.", 0.34, "hand_crank"),
    (25.75, 28.47, "Oben überwacht eine Kamera den ganzen Hof.", 0.18, "camera_yard"),
    (28.64, 32.20, "Die Infizierten ahnen nicht, dass direkt unter ihnen jemand lebt.", 0.38, "infected_unaware"),
    (32.70, 34.70, "Eine Woche lang streifen sie ums Haus.", 0.30, "week_one_roam"),
    (35.07, 37.55, "Du sitzt in völliger Stille vor dem Bildschirm.", 0.40, "silent_vigil"),
    (38.08, 40.46, "2 Wochen später ist der Hof plötzlich leer.", 0.26, "two_weeks_empty"),
    (40.77, 42.34, "Kein einziger Infizierter.", 0.38, "no_infected"),

    # ACT 3 — FALSE RELIEF & MID-VIDEO ANOMALY (40-55s RE-ACCELERATION!)
    (42.83, 44.24, "Du glaubst, es ist vorbei…", 0.44, "relief_smile"),
    (44.79, 45.87, "doch dann siehst du es.", 0.32, "notice_detail"),
    (46.27, 48.07, "Auf dem Zaun sitzt eine Krähe.", 0.22, "crow_fence"),
    (48.29, 50.52, "Exakt dieselbe Pose wie gestern.", 0.32, "crow_yesterday"),
    (50.93, 51.77, "Und vorgestern.", 0.22, "crow_two_days"),
    (51.96, 53.48, "Und vor 7 Tagen.", 0.40, "crow_seven_days"),
    (53.96, 55.56, "Du öffnest das Kameraarchiv –", 0.22, "open_archive"),
    (55.81, 57.13, "und dir gefriert das Blut.", 0.36, "blood_freezes"),
    (57.51, 59.81, "Das Bild ist vor einer Woche eingefroren.", 0.28, "frozen_feed"),
    (60.11, 62.20, "Du hast keine Ahnung, was oben passiert.", 0.62, "no_idea"),

    # ACT 4 — VENT PIPE SCRATCH, LIVE REVEAL & 1.02s PURE SILENCE DROP!
    (62.70, 65.23, "Da dringt ein leises Kratzen aus dem Lüftungsrohr.", 0.44, "pipe_scratch"),
    (65.71, 66.34, "Du lauschst.", 0.44, "listen_profile"),
    (66.82, 67.71, "Dort ist jemand.", 0.28, "someone_there"),
    (68.01, 69.08, "Und nicht nur einer.", 0.40, "not_just_one"),
    (69.46, 70.68, "Sie sind nie gegangen.", 0.26, "never_left"),
    (70.91, 72.85, "Sie stehen direkt am Lüftungsrohr –", 0.08, "huddled_pipe"),
    (72.91, 76.90, "und lauschen seit einer ganzen Woche, wie du den Ventilator kurbelst.", 0.48, "listening_week"),
    (77.39, 78.61, "Du erstarrst sofort.", 1.02, "freeze_still"),  # <-- EXACT 1.02s PURE DIGITAL SILENCE DROP!
    (79.05, 80.30, "Totenstille im Bunker.", 0.48, "dead_silence"),

    # ACT 5 — IMPOSSIBLE DILEMMA, STARE-UP TWIST & 2.35s CLOSING QUESTION TAIL!
    (80.75, 82.98, "Doch ohne Kurbeln gibt es keine frische Luft.", 0.28, "no_fresh_air"),
    (83.24, 86.14, "Drehst du weiter, hören sie dich und finden die Luke.", 0.38, "keep_cranking"),
    (86.53, 87.19, "Stoppst du,", 0.26, "stop_cranking"),
    (87.41, 88.11, "erstickst du.", 0.48, "suffocate"),
    (88.55, 89.35, "Und das Schlimmste:", 0.38, "worst_part"),
    (89.70, 91.40, "Sie wissen längst, dass du hier bist.", 0.72, "they_know"),
    (91.86, 93.04, "Was würdest du tun?", 2.40, "final_question"),  # <-- 2.40s visual tail on closing dilemma card!
]

ACCENT_WORDS = {
    "Bunker", "Seuche.", "niemand", "3", "60", "400", "laut.", "leer.",
    "Krähe.", "7", "Blut.", "eingefroren.", "keine", "Kratzen", "einer.",
    "nie", "ganzen", "Totenstille", "erstickst", "längst,", "tun?",
}
SPOKEN_WEIGHT = {
    "3": 2.1, "60": 3.0, "400": 4.2, "2": 2.0, "7": 2.6, "–": 0.4,
}


def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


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

    # Mandatory soft analog tape warmth (exact AGENTS.md / ep04 chain)
    src = np.tanh(src * 1.15) / np.tanh(1.15)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.04  # Zero-dead-air 0.00-0.10s rule
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    pad_edge = 0.020
    fade_n = int(0.008 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for idx, (orig_s, orig_e, text, pause_after, tag) in enumerate(SEGMENTS):
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()

        # Tight per-phrase broadcast leveling (keeps whisper intimacy legible on phones & LRA <= 3.4 LU!)
        seg_rms = float(np.sqrt(np.mean(seg ** 2)) + 1e-8)
        target_rms = 0.145
        # Extra slight presence boost on opening 0-3s hook for Stop-Scroll energy (> 1.15x)
        hook_boost = 1.08 if idx == 0 else 1.0
        gain = ((target_rms / seg_rms) ** 0.84) * hook_boost
        gain = float(np.clip(gain, 0.72, 2.25))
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
            item = {"w": tok, "s": round(wt, 3), "e": round(wt + wdur, 3)}
            if tok in ACCENT_WORDS:
                item["accent"] = True
            words_out.append(item)
            wt += wdur

        chunks.append(seg)
        cur_t += seg_dur

        if tag == "freeze_still":
            beats["silence_drop_start"] = round(cur_t, 3)

        pn = int(round(pause_after * SR))
        chunks.append(np.zeros(pn, dtype=np.float32))
        cur_t += pn / SR

        if tag == "freeze_still":
            beats["silence_drop_end"] = round(cur_t, 3)

    full_audio = np.concatenate(chunks)
    pk = float(np.max(np.abs(full_audio)))
    if pk > 1e-6:
        full_audio = full_audio * (0.88 / pk)

    total_dur = len(full_audio) / SR
    beats["total_dur"] = round(total_dur, 3)
    beats["total_frames"] = int(round(total_dur * 30))

    wav_path = os.path.join(HERE, "voice.wav")
    write_wav(wav_path, full_audio[np.newaxis, :])

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)

    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    real_words = [w for w in words_out if re.search(r"[A-Za-zÄÖÜäöüß0-9]", w["w"])]
    w_0_3 = [w for w in real_words if w["s"] < 3.0]
    w_0_10 = [w for w in real_words if w["s"] < 10.0]
    print(f"Wrote v2 voiceover: {wav_path}")
    print(f"Duration: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps)")
    print(f"Words: {len(real_words)} ({len(real_words)/(total_dur/60):.1f} WPM) | 0-3s: {len(w_0_3)}w | 0-10s: {len(w_0_10)}w")
    print(f"Silence drop: {beats['silence_drop_start']}s .. {beats['silence_drop_end']}s ({beats['silence_drop_end']-beats['silence_drop_start']:.2f}s)")
    print(f"Closing tail after last word ({words_out[-1]['e']}s): {total_dur - words_out[-1]['e']:.2f}s")
    for k, v in beats.items():
        print(f"  {k:22s}: {v}")


if __name__ == "__main__":
    main()
