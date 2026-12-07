#!/usr/bin/env python3
"""
Converts the ElevenLabs voiceover for ep03-bunker-falle to 48 kHz mono 24-bit WAV
and emits millisecond-accurate words.json + timeline.json for Remotion & audio SFX sync.
"""
import json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

SRC_MP3 = "/Users/vanluv/.gemini/antigravity/brain/8adbcdc5-64ff-4b55-b168-dfe5b1143ade/.user_uploaded/uploaded_media_1796575244008.mp3"

# Exact measured spans (start_s, end_s, clean subtitle text, beat_tag_at_start)
SEGMENTS = [
    (0.03, 2.94, "Drei Jahre lang baust du einen Bunker unter deinem Haus.", "hook_bunker"),
    (3.24, 5.31, "Die Nachbarn lachen und nennen dich verrückt.", "neighbors_laugh"),
    (5.81, 7.37, "Doch heute meldet das Fernsehen:", "tv_news"),
    (7.76, 9.09, "Ausbruch einer Seuche.", "tv_outbreak"),
    (9.48, 10.74, "Jetzt lacht niemand mehr.", "nobody_laughs"),
    (11.40, 12.59, "Du schlägst die Luke zu.", "hatch_slam"),
    (12.98, 14.46, "3 Schlösser rasten ein.", "three_locks"),
    (14.83, 15.27, "Drinnen:", "supplies_intro"),
    (15.65, 18.67, "Vorräte für 60 Tage und 400 Liter Wasser.", "supplies_food_water"),
    (19.17, 20.61, "Der Generator bleibt aus –", "generator_off"),
    (20.72, 21.54, "viel zu laut.", "too_loud"),
    (21.96, 23.40, "Luft kommt durch den Filter,", "air_filter"),
    (23.46, 25.35, "den Ventilator kurbelst du von Hand.", "hand_crank"),
    (25.75, 28.47, "Oben überwacht eine Kamera den ganzen Hof.", "camera_yard"),
    (28.64, 32.20, "Die Infizierten ahnen nicht, dass direkt unter ihnen jemand lebt.", "infected_unaware"),
    (32.70, 34.70, "Eine Woche lang streifen sie ums Haus.", "week_one_roam"),
    (35.07, 37.55, "Du sitzt in völliger Stille vor dem Bildschirm.", "silent_vigil"),
    (38.08, 40.46, "2 Wochen später ist der Hof plötzlich leer.", "two_weeks_empty"),
    (40.77, 42.34, "Kein einziger Infizierter.", "no_infected"),
    (42.83, 44.24, "Du glaubst, es ist vorbei…", "relief_smile"),
    (44.79, 45.87, "doch dann siehst du es.", "notice_detail"),
    (46.27, 48.07, "Auf dem Zaun sitzt eine Krähe.", "crow_fence"),
    (48.29, 50.52, "Exakt dieselbe Pose wie gestern.", "crow_yesterday"),
    (50.93, 51.77, "Und vorgestern.", "crow_two_days"),
    (51.96, 53.48, "Und vor 7 Tagen.", "crow_seven_days"),
    (53.96, 55.56, "Du öffnest das Kameraarchiv –", "open_archive"),
    (55.81, 57.13, "und dir gefriert das Blut.", "blood_freezes"),
    (57.51, 59.81, "Das Bild ist vor einer Woche eingefroren.", "frozen_feed"),
    (60.11, 62.20, "Du hast keine Ahnung, was oben passiert.", "no_idea"),
    (62.70, 65.23, "Da dringt ein leises Kratzen aus dem Lüftungsrohr.", "pipe_scratch"),
    (65.71, 66.34, "Du lauschst.", "listen_profile"),
    (66.82, 67.71, "Dort ist jemand.", "someone_there"),
    (68.01, 69.08, "Und nicht nur einer.", "not_just_one"),
    (69.46, 70.68, "Sie sind nie gegangen.", "never_left"),
    (70.91, 72.85, "Sie stehen direkt am Lüftungsrohr –", "huddled_pipe"),
    (72.91, 76.90, "und lauschen seit einer ganzen Woche, wie du den Ventilator kurbelst.", "listening_week"),
    (77.39, 78.61, "Du erstarrst sofort.", "freeze_still"),
    (79.05, 80.30, "Totenstille im Bunker.", "dead_silence"),
    (80.75, 82.98, "Doch ohne Kurbeln gibt es keine frische Luft.", "no_fresh_air"),
    (83.24, 86.14, "Drehst du weiter, hören sie dich und finden die Luke.", "keep_cranking"),
    (86.53, 87.19, "Stoppst du,", "stop_cranking"),
    (87.41, 88.11, "erstickst du.", "suffocate"),
    (88.55, 89.35, "Und das Schlimmste:", "worst_part"),
    (89.70, 91.40, "Sie wissen längst, dass du hier bist.", "they_know"),
    (91.86, 93.04, "Was würdest du tun?", "final_question"),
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

raw = subprocess.check_output(
    ["ffmpeg", "-i", SRC_MP3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-", "-loglevel", "error"]
)
src = np.frombuffer(raw, dtype=np.float32)
# Add 0.95s lingering tail (0.60s visual hold + 0.35s hard cut to black)
tail = np.zeros(int(0.95 * SR), dtype=np.float32)
out_audio = np.concatenate([src, tail])
total_dur = len(out_audio) / SR

words_out = []
beats = {}
for s, e, text, tag in SEGMENTS:
    if tag:
        beats[tag] = round(s, 3)
    tokens = text.split()
    ws = [weight(tok) for tok in tokens]
    total_w = sum(ws)
    cur = s
    dur = e - s
    for tok, w in zip(tokens, ws):
        wdur = dur * (w / total_w)
        item = {"w": tok, "s": round(cur, 3), "e": round(cur + wdur, 3)}
        if tok in ACCENT_WORDS:
            item["accent"] = True
        words_out.append(item)
        cur += wdur

beats["total_dur"] = round(total_dur, 3)
beats["total_frames"] = int(round(total_dur * 30))

write_wav(os.path.join(HERE, "voice.wav"), out_audio[np.newaxis, :])
with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
    json.dump(words_out, f, ensure_ascii=False, indent=2)
with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
    json.dump(beats, f, ensure_ascii=False, indent=2)

print(f"Wrote voice.wav: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps), {len(words_out)} words, {len(beats)-2} beats")
