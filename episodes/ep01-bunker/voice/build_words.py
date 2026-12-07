#!/usr/bin/env python3
"""
Builds millisecond-accurate words.json from the exact measured speech spans of voice.wav.
Uses German syllable weighting within each measured phrase burst so every subtitle chunk
and active-word highlight lands tightly on speech.
"""
import json, re, os

SEGMENTS = [
    (0.17, 0.78, "Stell dir vor:"),
    (1.27, 5.86, "Du schaffst es in letzter Sekunde in den letzten Bunker, kurz bevor sich die Stahltür schließt."),
    (6.52, 8.11, "Draußen heulen die Sirenen."),
    (8.63, 10.02, "Auf dem großen Bildschirm steht:"),
    (10.52, 11.45, "50 Plätze –"),
    (11.81, 12.39, "alle belegt."),
    (13.30, 15.76, "Doch eine Stunde später schaltet das Licht auf Rot."),
    (16.29, 17.22, "Der Computer meldet:"),
    (17.68, 18.13, "Achtung!"),
    (18.52, 20.28, "51 Personen erkannt."),
    (20.79, 23.70, "In 10 Minuten muss der Überzählige den Bunker verlassen."),
    (24.39, 26.17, "Sofort drehen sich alle zu dir um."),
    (26.69, 28.68, "Denn du bist als Letzter hereingekommen."),
    (29.35, 30.54, "Du hältst deinen Ausweis hoch."),
    (30.99, 31.41, "Er ist echt."),
    (32.11, 33.86, "Doch die Menge beginnt schon zu flüstern."),
    (34.53, 37.21, "Der Kommandant befiehlt, jeden Einzelnen zu prüfen."),
    (37.75, 39.14, "Die Wachen gehen durch den Raum,"),
    (39.52, 41.71, "scannen die Armbänder und zählen die Bewohner."),
    (42.29, 44.15, "Alle 50 Ausweise sind gültig."),
    (44.70, 46.98, "Niemand versteht, woher der Überzählige kommt."),
    (47.75, 49.74, "Auf dem Timer bleiben noch 5 Minuten."),
    (50.19, 52.42, "Du schlägst vor, alle per Hand nachzuzählen."),
    (52.95, 54.91, "Und plötzlich bemerkst du etwas Seltsames:"),
    (55.57, 58.37, "Im Bunker sind wirklich genau 50 Menschen."),
    (58.74, 59.69, "Kein Einziger mehr."),
    (60.28, 62.66, "Doch der Bildschirm zeigt weiter 51."),
    (63.40, 65.47, "Der Kommandant will die Systemdaten öffnen."),
    (65.86, 68.15, "Auf dem Monitor blinkt nur eine rote Schrift:"),
    (68.88, 69.87, "Zugriff verweigert."),
    (70.49, 71.58, "Noch 2 Minuten."),
    (72.12, 73.48, "Die Menschen geraten in Panik."),
    (73.94, 76.11, "Jemand schreit, man soll dich sofort rauswerfen."),
    (76.68, 79.00, "Du versuchst zu erklären, dass es ein Computerfehler ist."),
    (79.61, 83.59, "Doch zwei Wachen packen dich an den Armen und stoßen dich in die äußere Schleuse."),
    (84.22, 86.64, "Hinter der Glasscheibe stehen Dutzende Menschen."),
    (86.95, 87.86, "Niemand hilft dir."),
    (88.40, 89.17, "Die Stimme meldet:"),
    (89.76, 91.60, "10 Sekunden bis zum Sauerstoffstopp."),
    (92.28, 94.21, "Du hämmerst mit den Fäusten gegen die Tür."),
    (94.75, 94.99, "Fünf."),
    (95.71, 96.01, "Vier."),
    (96.54, 96.94, "Drei."),
    (97.56, 98.98, "Die Außenschleuse öffnet sich."),
    (99.48, 102.16, "Du kneifst die Augen zu und wartest auf das Ende."),
    (102.99, 103.80, "Doch es passiert nichts."),
    (104.68, 105.62, "Du öffnest die Augen."),
    (106.20, 107.68, "Über dir ist blauer Himmel."),
    (108.11, 108.91, "Die Sonne scheint."),
    (109.51, 111.58, "Auf der Straße fahren ganz normal Autos."),
    (111.93, 113.42, "Es gibt keine Katastrophe."),
    (114.10, 116.30, "Und hinter einem großen getönten Fenster"),
    (116.60, 120.54, "sitzen Menschen in weißen Kitteln und beobachten den Bunker auf Monitoren."),
    (121.13, 122.24, "Einer von ihnen notiert:"),
    (122.86, 125.74, "Testperson 1 nach 9 Minuten ausgeschlossen."),
    (126.28, 127.91, "Der andere drückt einen roten Knopf."),
    (128.65, 130.72, "Und im Bunker ertönt wieder diese Stimme:"),
    (131.20, 131.65, "Achtung!"),
    (131.97, 133.52, "Eine Person zu viel erkannt."),
    (134.16, 135.72, "Nur steht jetzt auf dem Bildschirm:"),
    (136.26, 136.78, "Plätze –"),
    (137.06, 137.88, "49."),
    (138.35, 138.92, "Menschen –"),
    (139.28, 139.71, "50."),
    (140.60, 141.34, "Was glaubst du:"),
    (141.78, 143.65, "Wer bleibt am Ende allein übrig?"),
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

out = []
for s, e, text in SEGMENTS:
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
        out.append(item)
        cur += wdur

here = os.path.dirname(os.path.abspath(__file__))
out_path = os.path.join(here, "words.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
print(f"Wrote {len(out)} words to {out_path}")
