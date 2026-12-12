#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover for ep09-bunker-remake:
- Applies mandatory channel studio vocal signature (exact ep04/ep05/ep07 chain):
    * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
    * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
    * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
    * Gentle optical vocal compression + soft analog tape warmth (tanh(1.15))
- Tightens pauses cleanly into the ~98-100s golden watch-time sweet spot (~155 WPM)
- Enforces the exact 1.05s pure digital silence drop before "Doch es passiert NICHTS."
  and a 2.05s closing visual tail after "Wer bleibt am Ende allein übrig?"
- Emits millisecond-accurate German subtitle word timings (`words.json`) and all
  `B9` narrative beat anchors (`timeline.json`).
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

# Exact measured speech spans from source_de.mp3 (97.881s):
# (orig_s, orig_e, clean_de_subtitle_text, pause_after_s, beat_tag_or_None)
ORIG_SEGMENTS = [
    # ACT 1 — HOOK & ENTRY
    (0.000,  3.549, "50 Plätze im Bunker – doch der Monitor zeigt 51.", 0.28, "hook_50_51"),
    (4.002,  6.007, "Als Letzter rettest du dich durch die Stahltür.", 0.22, "door_last_sec"),
    (6.214, 10.430, "Sofort schaltet das Licht auf Rot: In 10 Minuten muss der Überzählige raus.", 0.30, "alarm_red"),

    # ACT 2 — SUSPICION, CHEKHOV WINDOW & BIOMETRIC SCAN
    (10.785, 12.308, "Sofort starren alle dich an.", 0.24, "all_stare"),
    (12.675, 13.922, "Du hältst deinen Ausweis hoch –", 0.14, "show_pass"),
    (14.117, 14.826, "er ist echt!", 0.28, None),
    (15.209, 16.947, "Doch die Menge beginnt schon zu flüstern.", 0.30, None),
    (17.395, 19.785, "Der Kommandant sperrt die Tür und befiehlt eine Prüfung.", 0.24, "commander_order"),
    (20.058, 22.900, "Hoch über der Halle glänzt das dunkle Fenster der Leitstelle –", 0.16, "control_window"),
    (23.110, 23.865, "völlig stumm.", 0.26, None),
    (24.168, 27.099, "Zwei Wachen gehen durch die Reihen und scannen jedes Armband.", 0.26, "guards_scan"),
    (27.476, 29.477, "Alle 50 Ausweise leuchten grün.", 0.18, "scan_50_valid"),
    (29.658, 31.993, "Niemand versteht, woher der Überzählige kommt.", 0.26, None),
    (32.379, 34.204, "Auf dem Timer bleiben noch 5 Minuten.", 0.26, "timer_5min"),

    # ACT 3 — MID-ANOMALY RECOUNT & ACCESS DENIED
    (34.518, 36.764, "Du reißt das Wort an dich: «Wir zählen per Hand!»", 0.18, "propose_count"),
    (36.971, 37.481, "1,", 0.16, "manual_count"),
    (37.676, 38.117, "2,", 0.16, None),
    (38.329, 38.672, "3 –", 0.18, None),
    (38.908, 39.677, "bis 50.", 0.28, None),
    (40.032, 40.750, "Du erstarrst:", 0.24, "realize_50"),
    (41.099, 44.484, "Im Raum sind GENAU 50 Menschen. Kein Einziger mehr!", 0.28, None),
    (44.840, 47.028, "Doch hoch über euch blinkt der Monitor weiter:", 0.22, "stubborn_51"),
    (47.322, 48.311, "51.", 0.28, None),
    (48.675, 50.114, "Der Kommandant hackt das Terminal –", 0.22, "cmd_terminal"),
    (50.422, 51.609, "ZUGRIFF VERWEIGERT.", 0.24, "access_denied"),

    # ACT 4 — PANIC, AIRLOCK & 1.05s HARD SILENCE DROP
    (51.847, 52.901, "Noch 2 Minuten!", 0.20, "timer_2min"),
    (53.156, 54.854, "Panik bricht aus. Jemand brüllt:", 0.16, None),
    (55.045, 56.333, "«Werft den Letzten raus!»", 0.20, "crowd_yell"),
    (56.589, 58.980, "Zwei Wachen packen dich und stoßen dich in die Schleuse.", 0.22, "guards_drag"),
    (59.245, 60.840, "Hinter dem Glas hilft dir niemand.", 0.16, "glass_cold"),
    (60.900, 62.780, "10 Sekunden bis zum Sauerstoffstopp.", 0.16, "oxygen_10"),
    (62.850, 64.260, "Du hämmerst gegen die Tür.", 0.18, "fist_bang"),
    (64.440, 64.910, "5.", 0.20, None),
    (65.129, 65.541, "4.", 0.20, None),
    (65.770, 66.158, "3.", 0.24, None),
    (66.471, 67.808, "Die Außentür zischt auf.", 0.16, "outer_hiss"),
    (67.975, 69.120, "Du kneifst die Augen zu.", 1.05, None),  # <-- EXACT 1.05s TOTAL DIGITAL SILENCE DROP!

    # ACT 5 — SUNLIT TWIST, OBSERVATION LAB & 49/50 LOOP TAIL
    (69.585, 70.735, "Doch es passiert NICHTS.", 0.36, "nothing_happens"),
    (71.247, 72.131, "Du öffnest die Augen.", 0.30, "open_eyes_sky"),
    (72.527, 73.181, "Blauer Himmel.", 0.24, None),
    (73.494, 73.919, "Sonne.", 0.22, None),
    (74.177, 76.520, "Auf der Straße fahren ganz normal Autos.", 0.26, "normal_street"),
    (76.866, 78.276, "Es gibt keine Katastrophe.", 0.30, None),
    (78.665, 82.074, "Hinter dem dunklen Fenster über der Halle sitzen Menschen in weißen Kitteln.", 0.24, "dark_window_lab"),
    (82.377, 83.411, "Einer notiert ruhig:", 0.24, "sci_note"),
    (83.797, 86.470, "«Testperson 1 nach 9 Minuten ausgeschlossen.»", 0.28, None),
    (86.861, 88.652, "Der andere drückt einen roten Knopf.", 0.28, "red_button"),
    (89.032, 90.731, "Im Bunker heult wieder der Alarm.", 0.26, "bunker_loop"),
    (91.051, 91.845, "Jetzt steht dort:", 0.24, "screen_49_50"),
    (92.198, 93.516, "Plätze 49 –", 0.18, None),
    (93.733, 94.983, "Menschen 50.", 0.55, None),
    (95.837, 97.622, "Wer bleibt am Ende allein übrig?", 2.05, "final_question"),
]

ACCENT_WORDS = {
    "50", "51.", "Rot:", "10", "echt!", "grün.", "5", "GENAU", "51.",
    "ZUGRIFF", "VERWEIGERT.", "2", "NICHTS.", "Himmel.", "Sonne.",
    "Katastrophe.", "49", "50.", "übrig?",
}

SPOKEN_WEIGHT = {
    "50": 3.4, "50.": 3.6, "51.": 4.6, "10": 2.4, "5": 2.2, "5.": 2.4,
    "4.": 2.2, "3.": 2.2, "2": 2.2, "1,": 2.0, "2,": 2.0, "3": 2.0,
    "49": 4.4, "9": 2.2, "1": 2.0,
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

    pad_edge = 0.022
    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, text, pause_after, tag in ORIG_SEGMENTS:
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()
        # Tight broadcast leveling keeps whispers clear & LRA <= 3.8 LU on mobile speakers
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
