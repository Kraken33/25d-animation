# Episode 20 — „DER BANKTRESOR: 10 Millionen — 1 Million fehlt“ (`ep20-banktresor`)

## 1. Story Bible & Viral Formula (`100 % Standalone · Crime & Money Thriller`)

- **Genre & Zielgruppe:** Hochspannungs-Heist-Thriller (**Bankraub · 10.000.000 € Bargeld · Crew-Verrat · wasserdichter Mastermind-Twist**) — kombiniert die Top-Performer-DNA unseres Kanals (`ep05-eine-milliarde`: `458k` Views, `79,7 %` Watchtime) mit unserer 5-Akt-Retention-Maschine.
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~95–104 s`** (~255 gesprochene Wörter, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Perspektive:** `Du`-Form (2. Person POV) mit unserem wiederkehrenden kanonischen Helden **Lukas** (Ocker-Zip-Hoodie `#d89226`, spiky dunkelbraunes Haar, dezente Stoppeln) als **2D-Bezier-Figur (`modernChar.ts`)**.
- **Wasserdichte Twist-Logik (Null Plot-Holes):**
  1. **Akt 1 · 1-Sekunden-Tresor-Hook & Verrats-Vorzeichen (`0–15 s`):** Du hechtest 1 Sekunde vor dem Zuknallen der 40-Tonnen-Stahltür in den Banktresor — 10 Metallkoffer (`10.000.000 €`), 4 Komplizen. Boss Viktor grinst kalt: *„Geteilt wird durch fünf. Oder durch vier.“* → sofortiger Farbwechsel in Alarmrot: **`9.000.000 € · 1 MILLION FEHLT · POLIZEI IN 10:00`**.
  2. **Akt 2 · Verdacht & Koffer-10-Köder (`15–35 s`):** Alle 4 starren auf **DICH** (du hast die letzten Taschen getragen). Du kippst Rucksack und Hosentaschen komplett aus — NICHTS *(Chekhov-Clue: der winzige schwarze Funkschlüssel blitzt kurz am **Hoodie-Ärmelbündchen**, nicht in der Tasche!)*. Sie reißen alle 10 Koffer auf: Koffer 1–9 randvoll, **Koffer 10 ist komplett leer.** Timer: **`04:50`**.
  3. **Akt 3 · Physikalische UV-Anomalie (`35–53 s`):** Reine Handlungs-Narration ohne „Schock-Cheating“: Du hältst einen 500-€-Schein unter die blaue UV-Prüflampe — er bleibt tot: **keine leuchtenden UV-Fasern, kein Sicherheitsstreifen!** Alle 9 Millionen sind billiges **SPIELGELD** — denn der Scanner zählt nur Bündel! Und der Polizeizähler an der Wand hängt nur an einem billigen Funksender. Timer: **`01:50`**.
  4. **Akt 4 · Verrat & Geldschacht-Abwurf (`53–74 s`):** Du schreist es heraus (*„Das Geld ist falsch! Wir sitzen in einer Falle!“*) — Viktor lacht eiskalt (*„Netter Versuch. Wo ist unsere Million?“*). Viktor & Marco packen dich, reißen die **alte Geldabwurf-Luke** im Boden auf (für die Bande ein toter Sperr-Schacht) und werfen dich hinein. Die **Klappe** knallt über dir zu. Weißer Rauch zischt aus den Rohren. **`10 Sekunden. 5. 4. 3.`** → **1,4 Sekunden Totenstille + gold-weißer Blitz!**
  5. **Akt 5 · Sonnenlicht-Farb-Schock & Mastermind-Payoff (`74–103,5 s`):** Die untere Klappe springt auf — **blendendes Sonnenlicht** in einer stillen Tiefgarage direkt neben dem Fluchtwagen! Du ziehst den schwarzen Funkschlüssel **aus deinem Ärmel** und lächelst kalt. Klick #1: Der Kofferraum springt auf — **alle 10.000.000 € in echten Scheinen!** Klick #2: Die 40-Tonnen-Tresortür verriegelt von außen — **alle vier Komplizen sitzen fest**, während draußen echte deutsche Polizeisirenen anrücken. **Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten — also war Koffer 10 dein Köder, der Alarm dein Auslöser und der alte Geldschacht dein vorbereiteter Fluchtweg!**
  6. **Polarisierender Kommentar-Trigger:** *„Verrat oder Notwehr? Schreib's in die Kommentare.“*

---

## 2. 2D-Bezier-Cast (`src/episodes/ep20-banktresor/cast.ts` · `modernChar.ts`)

| Figur | Rolle | 2D-Bezier-Design (`ModernCharConfig`) |
|---|---|---|
| **Du (Lukas)** | Kanonischer Kanal-Held / Mastermind | Spiky dunkelbraunes Haar (`#3a2419`, `spiky_crown`), dezente Stoppeln (`light`), **Ocker-Zip-Hoodie (`#d89226`)** + dunkle Cargohose + schwarzer Rucksack (Akt 1–2) |
| **Viktor (Der Boss)** | Skrupelloser Anführer der Bande | Dunkles zurückgekämmtes Haar (`#252932`, `side_part`), Vollstoppeln, dunkler Mantel/Anzug (`#1d2432`), karmesinroter Kragen-Akzent |
| **Marco (Der Muskel)** | Kräftiger Komplize (packt dich mit Viktor) | Dunkle Beanie (`beanie`), olivgrüne Tactical-Jacke (`#3f5236`), Vollstoppeln (`full`) |
| **Nina (Die Hackerin)** | Bedient den Geldscanner (der nur Bündel zählt) | Kastanienbrauner Bob (`#4b2419`, `bob`), bordeauxfarbener Hoodie (`#7e243a`), leuchtende Scanner-Konsole |
| **Tobias (Der Sprengmeister)** | Reißt Koffer 1–10 am Tisch auf | Kurzes dunkelblondes Haar (`#8c6b3a`, `messy_crop`), schieferblaue Jacke (`#3b4e6b`), nervöser Blick |

---

## 3. Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep20-banktresor/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an. Musik-Timestamps erst nach finaler `words.json` generieren!

---

## 4. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3` · ~255 Wörter, saubere Einzel-Tags)

```text
[urgent] Du hechtest in den Banktresor — eine Sekunde, bevor die vierzig Tonnen schwere Stahltür zuknallt.

Auf dem Tisch liegen zehn Koffer. Zehn Millionen Euro. Vier Komplizen starren auf den Geldscanner.

Der Boss grinst kalt: „Geteilt wird durch fünf. Oder durch vier.“

[tense] Plötzlich blitzt der Bildschirm blutrot auf: „Neun Millionen gezählt. Eine Million fehlt. Polizei in zehn Minuten.“

[urgent] Sofort richten alle vier ihre Blicke auf dich. Du hast die letzten Taschen getragen.

Du schüttest deinen Rucksack auf den Tisch und drehst jede Tasche um — NICHTS. Kein einziger Schein.

Sie reißen alle zehn Koffer auf. Koffer eins bis neun sind randvoll — Koffer zehn ist komplett leer. [anxious] Noch fünf Minuten.

[puzzled] Du greifst einen Fünfhunderter und hältst ihn unter die blaue UV-Lampe. Er bleibt tot — keine leuchtenden Fasern, kein Sicherheitsstreifen.

[dread] Alle neun Millionen sind billiges SPIELGELD! Der Scanner zählt nur Bündel — und der Polizeizähler an der Wand hängt nur an einem kleinen Funksender. Noch zwei Minuten.

[panicked] Du schreist es heraus: „Das ganze Geld ist falsch! Wir sitzen in einer Falle!“

Der Boss lacht eiskalt: „Netter Versuch. Wo ist unsere Million?“

Zwei Männer packen dich, reißen die dunkle Geldluke im Boden auf und werfen dich in den Schacht. [somber] Die Klappe knallt über dir zu.

[breathless] Weißer Rauch zischt aus den Rohren. Zehn Sekunden. Fünf. Vier. Drei.

[long pause] [calm] Die untere Klappe springt auf — blendendes Sonnenlicht trifft dein Gesicht.

Du stehst in einer stillen Garage, direkt neben eurem Fluchtwagen. [quietly] Langsam ziehst du einen kleinen schwarzen Funkschlüssel aus deinem Ärmel — und lächelst.

Der Kofferraum springt auf: ALLE zehn Millionen Euro — echt.

Ein zweiter Klick verriegelt die Tresortür von außen. Alle vier sitzen im Tresor fest, während draußen echte Polizeisirenen anrücken.

[chilling] Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten. Also war Koffer zehn dein Köder — und der alte Geldschacht dein vorbereiteter Fluchtweg.

Verrat oder Notwehr? Schreib's in die Kommentare.
```

---

## 5. Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 · 1-Sekunden-Tresor-Hook & Verrats-Vorzeichen (`0–15 s`):**
  - `Du hechtest in den Banktresor –` `[SUB: TOP]`
  - `1 Sekunde, bevor die 40-Tonnen-Stahltür zuknallt.` `[SUB: TOP]`
  - `10 Koffer. 10.000.000 €. 4 Komplizen am Geldscanner.`
  - `Der Boss grinst: „Geteilt wird durch 5. Oder durch 4.“`
  - `Plötzlich blitzt der Bildschirm blutrot auf:`
  - `„9.000.000 € gezählt. 1 MILLION FEHLT. Polizei in 10 Minuten.“` `[SUB: TOP]`
- **Act 2 · Verdacht & Koffer-10-Köder (`15–35 s`):**
  - `Sofort richten alle 4 ihre Blicke auf dich.`
  - `Du hast die letzten Taschen getragen.`
  - `Du schüttest deinen Rucksack auf den Tisch` `[SUB: TOP]`
  - `und drehst jede Tasche um – NICHTS. Kein einziger Schein.` `[SUB: TOP]`
  - `Sie reißen alle 10 Koffer auf.`
  - `Koffer 1 bis 9 randvoll – Koffer 10 ist komplett leer.` `[SUB: TOP]`
  - `Noch 5 Minuten.` `[SUB: TOP]`
- **Act 3 · Die UV-Licht-Anomalie (`35–53 s`):**
  - `Du hältst einen 500-€-Schein unter die blaue UV-Lampe.` `[SUB: TOP]`
  - `Er bleibt tot –` `[SUB: TOP]`
  - `keine leuchtenden Fasern, kein Sicherheitsstreifen.` `[SUB: TOP]`
  - `Alle 9 Millionen sind billiges SPIELGELD!`
  - `Der Scanner zählt nur Bündel –`
  - `und der Polizeizähler hängt nur an einem kleinen Funksender.` `[SUB: TOP]`
  - `Noch 2 Minuten.` `[SUB: TOP]`
- **Act 4 · Verrat & Geldschacht (`53–74 s`):**
  - `Du schreist: „Das ganze Geld ist falsch! Wir sitzen in einer Falle!“` `[SUB: TOP]`
  - `Der Boss lacht eiskalt: „Netter Versuch. Wo ist unsere Million?“` `[SUB: TOP]`
  - `2 Männer packen dich, reißen die dunkle Geldluke im Boden auf`
  - `und werfen dich in den Schacht.` `[SUB: TOP]`
  - `Die Klappe knallt über dir zu.`
  - `Weißer Rauch zischt aus den Rohren.` `[SUB: TOP]`
  - `10 Sekunden. 5. 4. 3.` `[SUB: TOP]`
- **Act 5 · Sonnenlicht-Twist & Mastermind-Payoff (`74–103.5 s`):**
  - `Die untere Klappe springt auf – blendendes Sonnenlicht trifft dein Gesicht.`
  - `Du stehst in einer stillen Garage, direkt neben eurem Fluchtwagen.`
  - `Langsam ziehst du einen schwarzen Funkschlüssel aus dem Ärmel – und lächelst.` `[SUB: TOP]`
  - `Der Kofferraum springt auf: ALLE 10.000.000 € – echt.` `[SUB: TOP]`
  - `Ein zweiter Klick verriegelt die Tresortür von außen.` `[SUB: TOP]`
  - `Alle 4 sitzen fest, während draußen echte Polizeisirenen anrücken.` `[SUB: TOP]`
  - `Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten.`
  - `Also war Koffer 10 dein Köder –`
  - `und der alte Geldschacht dein vorbereiteter Fluchtweg.`
  - `Verrat oder Notwehr? Schreib's in die Kommentare.` `[SUB: TOP]`
