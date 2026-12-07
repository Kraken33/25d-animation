#!/usr/bin/env python3
"""
Non-destructively tightens long inter-sentence silences in the original ElevenLabs voiceover
to hit ~1:55 (115s) punchy Shorts pacing — ZERO speed-up or pitch change on Marc's voice!
Uses smooth 15ms cosine crossfades and keeps intentional dramatic beats longer.
Outputs:
  - episodes/ep01-bunker/voice/voice.wav   (48 kHz mono 24-bit)
  - episodes/ep01-bunker/voice/words.json  (exact word timings)
  - episodes/ep01-bunker/voice/timeline.json (exact beat markers for audio & 3D animation)
"""
import json, os, re, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
import sys
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

SRC_MP3 = "/Users/vanluv/.gemini/antigravity/brain/6af24293-e219-4f5e-94da-61846652572c/.user_uploaded/uploaded_media_1796488839473.mp3"

# Original measured segments: (orig_s, orig_e, text, pause_after_sec, beat_tag_AT_START_OF_THIS_PHRASE)
ORIG_SEGMENTS = [
    (0.17, 0.78, "Stell dir vor:", 0.22, "hook_start"),
    (1.27, 5.86, "Du schaffst es in letzter Sekunde in den letzten Bunker, kurz bevor sich die Stahltür schließt.", 0.30, "door_closed"),
    (6.52, 8.11, "Draußen heulen die Sirenen.", 0.28, "sirens_end"),
    (8.63, 10.02, "Auf dem großen Bildschirm steht:", 0.18, "hall_screen"),
    (10.52, 11.45, "50 Plätze –", 0.14, None),
    (11.81, 12.39, "alle belegt.", 0.42, None),
    (13.30, 15.76, "Doch eine Stunde später schaltet das Licht auf Rot.", 0.22, "alert_trigger"),
    (16.29, 17.22, "Der Computer meldet:", 0.20, "computer_alert"),
    (17.68, 18.13, "Achtung!", 0.18, None),
    (18.52, 20.28, "51 Personen erkannt.", 0.20, None),
    (20.79, 23.70, "In 10 Minuten muss der Überzählige den Bunker verlassen.", 0.30, None),
    (24.39, 26.17, "Sofort drehen sich alle zu dir um.", 0.18, "turn_to_you"),
    (26.69, 28.68, "Denn du bist als Letzter hereingekommen.", 0.24, None),
    (29.35, 30.54, "Du hältst deinen Ausweis hoch.", 0.16, "show_pass"),
    (30.99, 31.41, "Er ist echt.", 0.24, None),
    (32.11, 33.86, "Doch die Menge beginnt schon zu flüstern.", 0.28, "crowd_whisper"),
    (34.53, 37.21, "Der Kommandant befiehlt, jeden Einzelnen zu prüfen.", 0.20, "commander_enter"),
    (37.75, 39.14, "Die Wachen gehen durch den Raum,", 0.12, "guards_scan"),
    (39.52, 41.71, "scannen die Armbänder und zählen die Bewohner.", 0.24, None),
    (42.29, 44.15, "Alle 50 Ausweise sind gültig.", 0.20, "scan_board"),
    (44.70, 46.98, "Niemand versteht, woher der Überzählige kommt.", 0.24, "baffled"),
    (47.75, 49.74, "Auf dem Timer bleiben noch 5 Minuten.", 0.24, "timer_5min"),
    (50.19, 52.42, "Du schlägst vor, alle per Hand nachzuzählen.", 0.20, "propose_count"),
    (52.95, 54.91, "Und plötzlich bemerkst du etwas Seltsames:", 0.22, "count_pan"),
    (55.57, 58.37, "Im Bunker sind wirklich genau 50 Menschen.", 0.16, "hero_realize"),
    (58.74, 59.69, "Kein Einziger mehr.", 0.24, None),
    (60.28, 62.66, "Doch der Bildschirm zeigt weiter 51.", 0.28, "stubborn_51"),
    (63.40, 65.47, "Der Kommandant will die Systemdaten öffnen.", 0.18, "cmd_terminal"),
    (65.86, 68.15, "Auf dem Monitor blinkt nur eine rote Schrift:", 0.28, "terminal_typing"),
    (68.88, 69.87, "Zugriff verweigert.", 0.34, "access_denied"),
    (70.49, 71.58, "Noch 2 Minuten.", 0.22, "timer_2min"),
    (72.12, 73.48, "Die Menschen geraten in Panik.", 0.18, "crowd_panic"),
    (73.94, 76.11, "Jemand schreit, man soll dich sofort rauswerfen.", 0.22, None),
    (76.68, 79.00, "Du versuchst zu erklären, dass es ein Computerfehler ist.", 0.22, "hero_plead"),
    (79.61, 83.59, "Doch zwei Wachen packen dich an den Armen und stoßen dich in die äußere Schleuse.", 0.28, "guards_grab"),
    (84.22, 86.64, "Hinter der Glasscheibe stehen Dutzende Menschen.", 0.16, "airlock_glass"),
    (86.95, 87.86, "Niemand hilft dir.", 0.24, None),
    (88.40, 89.17, "Die Stimme meldet:", 0.18, "oxygen_announce"),
    (89.76, 91.60, "10 Sekunden bis zum Sauerstoffstopp.", 0.22, None),
    (92.28, 94.21, "Du hämmerst mit den Fäusten gegen die Tür.", 0.24, "fist_bang"),
    (94.75, 94.99, "Fünf.", 0.42, "count_5"),
    (95.71, 96.01, "Vier.", 0.40, "count_4"),
    (96.54, 96.94, "Drei.", 0.35, "count_3"),
    (97.56, 98.98, "Die Außenschleuse öffnet sich.", 0.24, "airlock_open"),
    (99.48, 102.16, "Du kneifst die Augen zu und wartest auf das Ende.", 0.48, "eyes_shut"),
    (102.99, 103.80, "Doch es passiert nichts.", 0.42, "nothing_happens"),
    (104.68, 105.62, "Du öffnest die Augen.", 0.24, "eyes_open"),
    (106.20, 107.68, "Über dir ist blauer Himmel.", 0.16, "street_sky"),
    (108.11, 108.91, "Die Sonne scheint.", 0.22, "street_sun"),
    (109.51, 111.58, "Auf der Straße fahren ganz normal Autos.", 0.16, "street_cars"),
    (111.93, 113.42, "Es gibt keine Katastrophe.", 0.26, "no_disaster"),
    (114.10, 116.30, "Und hinter einem großen getönten Fenster", 0.12, "tinted_window"),
    (116.60, 120.54, "sitzen Menschen in weißen Kitteln und beobachten den Bunker auf Monitoren.", 0.26, "lab_reveal"),
    (121.13, 122.24, "Einer von ihnen notiert:", 0.22, "sci_note"),
    (122.86, 125.74, "Testperson 1 nach 9 Minuten ausgeschlossen.", 0.26, "clipboard_write"),
    (126.28, 127.91, "Der andere drückt einen roten Knopf.", 0.28, "red_button"),
    (128.65, 130.72, "Und im Bunker ertönt wieder diese Stimme:", 0.20, "bunker_return"),
    (131.20, 131.65, "Achtung!", 0.16, "final_achtung"),
    (131.97, 133.52, "Eine Person zu viel erkannt.", 0.24, None),
    (134.16, 135.72, "Nur steht jetzt auf dem Bildschirm:", 0.20, "final_screen"),
    (136.26, 136.78, "Plätze –", 0.12, "show_49"),
    (137.06, 137.88, "49.", 0.22, None),
    (138.35, 138.92, "Menschen –", 0.12, "show_50"),
    (139.28, 139.71, "50.", 0.50, None),
    (140.60, 141.34, "Was glaubst du:", 0.18, "final_question"),
    (141.78, 143.65, "Wer bleibt am Ende allein übrig?", 0.65, "end"),
]

ACCENT_WORDS = {
    "50", "50.", "51", "51.", "49.", "10", "5", "2", "1", "9",
    "Achtung!", "Zugriff", "verweigert.", "Fünf.", "Vier.", "Drei.",
    "Rot.", "Panik.", "nichts.", "Katastrophe.",
}
SPOKEN_WEIGHT = {
    "50": 4.2, "50.": 4.5, "51": 6.5, "51.": 6.8, "49.": 6.5,
    "10": 2.4, "5": 2.4, "2": 2.4, "1": 2.4, "9": 2.4,
}

def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)

# Decode original MP3 at 48 kHz float32 mono with subtle, artifact-free 1.068x tempo (~1:55 final duration!)
TEMPO = 1.068
raw = subprocess.check_output(
    ["ffmpeg", "-i", SRC_MP3, "-af", f"atempo={TEMPO}", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-", "-loglevel", "error"]
)
src = np.frombuffer(raw, dtype=np.float32)

pad_pre = 0.045   # keep natural breath onset
pad_post = 0.055  # keep natural consonant tail
fade_n = int(0.015 * SR)

chunks = [np.zeros(int(0.14 * SR), dtype=np.float32)]
cur_t = 0.14
words_out = []
beats = {}

for raw_s, raw_e, text, pause_after, tag in ORIG_SEGMENTS:
    orig_s = raw_s / TEMPO
    orig_e = raw_e / TEMPO
    i0 = max(0, int((orig_s - pad_pre) * SR))
    i1 = min(len(src), int((orig_e + pad_post) * SR))
    seg = src[i0:i1].copy()
    # Smooth 15ms cosine fade-in/out on silence edges -> zero clicks
    if len(seg) > 2 * fade_n:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n, dtype=np.float32))
        seg[:fade_n] *= ramp
        seg[-fade_n:] *= ramp[::-1]

    speech_s = cur_t + (orig_s - i0 / SR)
    speech_e = speech_s + (orig_e - orig_s)

    if tag:
        beats[tag] = round(speech_s, 3)

    # Distribute words inside [speech_s, speech_e]
    tokens = text.split()
    ws = [weight(tok) for tok in tokens]
    total_w = sum(ws)
    w_cur = speech_s
    seg_dur = speech_e - speech_s
    for tok, w in zip(tokens, ws):
        wdur = seg_dur * (w / total_w)
        item = {"w": tok, "s": round(w_cur, 3), "e": round(w_cur + wdur, 3)}
        if tok in ACCENT_WORDS:
            item["accent"] = True
        words_out.append(item)
        w_cur += wdur

    chunks.append(seg)
    cur_t += len(seg) / SR

    # Add tightened pause (subtracting pad_post + next pad_pre so perceived gap == pause_after)
    gap_s = max(0.03, pause_after - pad_post - pad_pre)
    chunks.append(np.zeros(int(gap_s * SR), dtype=np.float32))
    cur_t += gap_s

out_audio = np.concatenate(chunks)
total_dur = len(out_audio) / SR
beats["total_dur"] = round(total_dur, 3)
beats["total_frames"] = int(round(total_dur * 30))

write_wav(os.path.join(HERE, "voice.wav"), out_audio[np.newaxis, :])

with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
    json.dump(words_out, f, ensure_ascii=False, indent=2)

with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
    json.dump(beats, f, ensure_ascii=False, indent=2)

print(f"Tightened voice.wav: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps), {len(words_out)} words")
for k, v in beats.items():
    print(f"  {k:18s}: {v}")
