# Episode 04 — „Der letzte Zug (23:14)“ (`ep04-letzter-zug`)

- **Hero:** Variante C (`Ocker-Zip-Hoodie + Crossbody`, konsistent mit dem Kanal-Look)
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer `~82–90 s` (YouTube Shorts, TikTok Creator Rewards DE, Reels)
- **Perspektive:** `Du`-Form (POV-Sci-Fi-Thriller wie Ep01)
- **Wichtig für Post-Production:** Unbedingt nach der Generierung durch `tighten_voice.py` laufen lassen (Pausen zwischen Sätzen auf `0.16–0.26 s` straffen, Zieltempo `~2.9–3.0 Wörter/s`, nur 2 bewusste dramatische Pausen vor Twist 1 & Twist 2 behalten!).

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags + `tighten_voice.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Kein `[low voice]` am Anfang! Der Hook startet mit `[urgent]`, damit die ersten 3 Sekunden laut, präsent und kontrastreich durch den Feed schneiden.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Stell dir vor: Du sitzt in der letzten U-Bahn — doch sie rast einfach an deiner Station vorbei. Immer schneller.

[tense] Die Türen sind verriegelt. Über dir blinkt die Anzeige: [cold, mechanical] Kein Halt. [tense] Du rennst zur Fahrerkabine — sie ist leer. Kein Fahrer. Du reißt an der Notbremse, aber der Hebel blockiert.

[puzzled] Du drehst dich um. Im Wagen sitzen sechs andere Passagiere. Doch niemand schreit. Niemand schaut auf. Alle starren ruhig auf ihre Handys, als wäre nichts passiert. Du winkst einer Frau direkt vor dem Gesicht — sie blinzelt nicht einmal.

[uneasy] Und plötzlich erstarrst du. Du schaust in die dunkle Fensterscheibe. Im Spiegelbild sitzen alle sechs Passagiere auf ihren Plätzen. [quietly, stunned] Nur du bist nicht da. Du hebst die Hand — im Glas ist NICHTS.

[tense] Dein Blick fällt auf das Handy neben dir. Eine Eilmeldung: Dreiundzwanzig Uhr vierzehn — schweres U-Bahn-Unglück im Tunnel. Sieben Tote. [urgent] Du reißt den Kopf hoch zur Uhr über der Tür. Dreiundzwanzig Uhr zwölf. Noch genau zwei Minuten.

[breathless, urgent] Jetzt begreifst du: Du bist ihre einzige Chance! Du schlägst die Scheibe der Notentriegelung ein und stemmst dich mit aller Kraft gegen den Hebel. Funken sprühen. Die Bremsen kreischen. Dreiundzwanzig Uhr dreizehn… fünf… vier… drei…

[pause] [relieved] Der Zug steht — zwei Meter vor dem eingestürzten Tunnel. Die Türen zischen auf. Die sechs Passagiere schrecken hoch und rennen lebend auf den Bahnsteig. Du willst hinterher — [tense] doch die Türen schließen sich direkt vor dir.

[long pause] [quietly, stunned] Draußen auf dem großen Bahnsteig-Monitor ändert sich plötzlich die Eilmeldung. Aus sieben Toten werden sechs Überlebende. Nur ein einziges Opfer — der Mann an der Notbremse.

[chilling, quietly] Du schaust zurück ins Fenster. Und verstehst endlich, warum du kein Spiegelbild hattest. Hättest du die Bremse trotzdem gezogen?
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Stell dir vor: Du sitzt in der letzten U-Bahn – doch sie rast einfach an deiner Station vorbei. Immer schneller.

Die Türen sind verriegelt. Über dir blinkt die Anzeige: Kein Halt. Du rennst zur Fahrerkabine – sie ist leer. Kein Fahrer. Du reißt an der Notbremse, aber der Hebel blockiert.

Du drehst dich um. Im Wagen sitzen 6 andere Passagiere. Doch niemand schreit. Niemand schaut auf. Alle starren ruhig auf ihre Handys, als wäre nichts passiert. Du winkst einer Frau direkt vor dem Gesicht – sie blinzelt nicht einmal.

Und plötzlich erstarrst du. Du schaust in die dunkle Fensterscheibe. Im Spiegelbild sitzen alle 6 Passagiere auf ihren Plätzen. Nur du bist nicht da. Du hebst die Hand – im Glas ist nichts.

Dein Blick fällt auf das Handy neben dir. Eine Eilmeldung: 23:14 – schweres U-Bahn-Unglück im Tunnel. 7 Tote. Du reißt den Kopf hoch zur Uhr über der Tür. 23:12. Noch genau 2 Minuten.

Jetzt begreifst du: Du bist ihre einzige Chance! Du schlägst die Scheibe der Notentriegelung ein und stemmst dich mit aller Kraft gegen den Hebel. Funken sprühen. Die Bremsen kreischen. 23:13… 5… 4… 3…

Der Zug steht – 2 Meter vor dem eingestürzten Tunnel. Die Türen zischen auf. Die 6 Passagiere schrecken hoch und rennen lebend auf den Bahnsteig. Du willst hinterher – doch die Türen schließen sich direkt vor dir.

Draußen auf dem großen Bahnsteig-Monitor ändert sich plötzlich die Eilmeldung. Aus 7 Toten werden 6 Überlebende. Nur 1 einziges Opfer – der Mann an der Notbremse.

Du schaust zurück ins Fenster. Und verstehst endlich, warum du kein Spiegelbild hattest. Hättest du die Bremse trotzdem gezogen?
```

---

## 3D-Displays & Visuelle Anker im Bild (Deutsch)

- **LED-Anzeige über der Waggontür (0–45s):** `LINIE U7 · 140 KM/H` → `ACHTUNG: KEIN HALT` → `23:11` → `23:12:00`
- **Notbremse-Plakette:** `NOTBREMSE · GESPERRT` (rot blinkend)
- **Handy-Eilmeldung (Macro-Shot, `subTop`):** `EILMELDUNG · 23:14` / `U-BAHN-UNGLÜCK IM TUNNEL` / `7 TOTE`
- **Uhr-Countdown (Climax):** `23:12:48` → `23:13:55` → `23:13:59`
- **Manuelle Notentriegelung:** `NOTENTRIEGELUNG · SCHEIBE EINSCHLAGEN`
- **Bahnsteig-Monitor (Final Twist, `subTop`):** `EILMELDUNG: 7 TOTE` *(Glitch-Übergang)* → `6 ÜBERLEBENDE · 1 OPFER` / `UNBEKANNTER ZOG NOTBREMSE`

---

## Anti-Swipe-Plan für die ersten 12 Sekunden

- **0.0–1.5s:** Helle, kontrastreiche gelb-rote U-Bahn-Kabine (`luma ≥ 85`), Kamera rast dynamisch durch den schwankenden Waggon, außen blitzen Stationslichter vorbei + **sofortiger SFX bei 0.25s** (metallisches Gleisrattern + schrilles Bremsenquietschen).
- **1.5–3.2s:** Harter Schnitt auf das große leuchtende LED-Schild `140 KM/H · KEIN HALT` + schockierter Hero im Vordergrund (Gesicht 55% Bildbreite).
- **3.2–6.0s:** Schnitt zur verriegelten Schiebetür (rotes Schloss-Icon blinkt) + schnelles Sprinten Richtung Fahrerkabine.
- **6.0–12.0s:** Blick durch das Kabinenfenster — **leerer Fahrersitz + rotes Warnpult** → direkter Schnitt auf den blockierten roten Notbremsen-Hebel (`GESPERRT`). Innerhalb von 12 Sekunden sind **4 visuell klare Schocks + 3 starke SFX** passiert.
