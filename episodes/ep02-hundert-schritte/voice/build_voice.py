#!/usr/bin/env python3
"""
Converts the untouched ElevenLabs v4 voiceover for ep02-hundert-schritte to 48 kHz mono 24-bit WAV
and emits millisecond-accurate words.json + timeline.json for Remotion & audio SFX sync.
"""
import json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

SRC_MP3 = "/Users/vanluv/.gemini/antigravity/brain/6af24293-e219-4f5e-94da-61846652572c/.user_uploaded/uploaded_media_1796554532818.mp3"

# Exact measured spans (start_s, end_s, clean subtitle text, beat_tag_at_start)
SEGMENTS = [
    (0.05, 3.33, "In unserer Stadt hat jeder nur 100 Schritte am Tag.", "hook_street"),
    (3.52, 7.54, "Fällt der Zähler auf den Schuhen auf 0, frieren deine Beine bis Mitternacht ein.", "freeze_rule"),
    (8.23, 10.31, "Bis zur Schule sind es 94 Schritte.", "school_walk"),
    (10.69, 12.42, "Also zähle ich jeden einzelnen…", "count_steps"),
    (12.84, 13.78, "93…", "count_93"),
    (13.98, 14.95, "92.", "count_92"),
    (15.38, 17.34, "Die Schulbänke stehen direkt am Eingang.", "classroom"),
    (17.64, 19.85, "Alte Leute werden in Bollerwagen geschoben.", "wagon"),
    (19.95, 23.29, "Ab 23 Uhr sind die Straßen voller erstarrter Menschen.", "night_street"),
    (23.66, 27.26, "Ein Nachbar fror mitten im Niesen ein – für 2 Stunden!", "sneeze_freeze"),
    (27.69, 29.17, "Schuhe ausziehen bringt nichts.", "shoes_off"),
    (29.37, 30.24, "Wir haben es probiert.", None),
    (30.65, 34.03, "Opa erzählte mal, bei der Flut lief er 10.000 Schritte.", "opa_story"),
    (34.48, 35.42, "Ich glaubte ihm nicht…", "didnt_believe"),
    (35.71, 36.90, "bis mir etwas auffällt.", None),
    (37.07, 42.11, "Der Postbote läuft von früh bis spät – doch auf seinen Schuhen leuchtet immer 100.", "postman"),
    (42.57, 44.23, "Mama meint, er hat Spezialschuhe.", "mom_special"),
    (44.57, 47.77, "Doch dann verbrauche ich meine letzten Schritte im Süßigkeitenladen.", "candy_shop"),
    (48.03, 50.81, "Mama rennt los und trägt mich 300 Schritte heim.", "mom_carries"),
    (51.22, 53.13, "Auf ihren Schuhen steht immer noch 100.", "mom_counter"),
    (53.42, 54.67, "Sie hat es nicht mal gemerkt.", None),
    (54.92, 55.33, "Wie?", "how_shock"),
    (55.82, 60.87, "Am Freitag jagt meine Schwester Mia ihrem Drachen nach – über die Brücke bis zum alten Wasserturm.", "mia_bridge"),
    (61.21, 63.32, "Ein Gewitter zieht auf. Blitze zucken.", "storm_tower"),
    (63.63, 65.15, "Mias Zähler fällt auf 0.", "mia_zero"),
    (65.30, 66.85, "Sie erstarrt unter dem Turm.", "mia_frozen"),
    (67.18, 68.92, "300 Schritte bis zu ihr. Ich habe nur 12.", "twelve_left"),
    (68.98, 72.84, "Niemand wagt sich hin – alle haben Angst einzufrieren.", "nobody_dares"),
    (73.17, 76.45, "Da denke ich an den Postboten. An Mama. An Opas 10.000.", "flashback"),
    (76.50, 77.75, "Ich renne los!", "run_start"),
    (77.80, 79.40, "Auf den Schuhen: 12.", "shoe_12"),
    (79.45, 81.10, "10 Schritte – noch 12.", "run_10"),
    (81.15, 82.71, "Noch 100 – 12!", "run_100"),
    (83.08, 84.01, "Ich begreife es:", "epiphany"),
    (84.38, 86.90, "Schritte zählen nicht, wenn man für jemand anderen geht.", None),
    (87.25, 90.17, "Ich schnappe Mia, nehme sie auf den Rücken und renne heim.", "carry_mia"),
    (90.53, 91.76, "An der Tür wartet Opa.", "opa_door"),
    (92.05, 93.75, "Er schaut auf meinen Zähler und lächelt:", "opa_looks_12"),
    (94.05, 94.89, "10.000 –", "opa_10000"),
    (95.15, 95.99, "hab ich doch gesagt.", None),
    (96.42, 97.74, "Doch plötzlich sehe ich es.", "notice_opa"),
    (98.10, 100.07, "Auf seinen Schuhen ist gar kein Zähler.", "opa_shoes"),
    (100.42, 101.63, "Keine einzige Zahl.", "no_number"),
    (102.06, 103.12, "Und er hatte nie einen.", None),
    (103.69, 105.60, "Opa beugt sich herunter und flüstert:", "opa_leans"),
    (106.28, 108.79, "Willst du wissen, wer diese Schuhe wirklich macht?", "final_whisper"),
]

ACCENT_WORDS = {
    "100", "100.", "0,", "0.", "94", "93…", "92.", "2", "10.000", "10.000.", "300",
    "12.", "12!", "10", "Wie?", "ZWÖLF!", "nichts.", "Zähler.", "Zahl.", "wirklich",
}
SPOKEN_WEIGHT = {
    "100": 3.0, "100.": 3.2, "0,": 2.0, "0.": 2.0, "94": 5.2, "93…": 5.2, "92.": 5.2,
    "23": 3.4, "2": 2.0, "10.000": 4.8, "10.000.": 4.8, "300": 3.6, "12.": 2.4, "12!": 2.8, "10": 2.0,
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
# Add 0.75s clean breathing tail at the very end for the chilling final whisper to linger
tail = np.zeros(int(0.75 * SR), dtype=np.float32)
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
