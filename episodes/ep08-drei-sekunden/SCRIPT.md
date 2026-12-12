# Episode 08 — „3 Sekunden voraus“ (`ep08-drei-sekunden`)

## Story Bible & Retention Architecture

- **Prämisse (Egri):** *Dein Spiegelbild ist dir genau 3 Sekunden voraus → du nutzt es als Superkraft und brichst abends die Regel → in Todesangst erkennst du, dass DU mit 3 Sekunden Verzögerung auf der falschen Seite des Glases lebst.*
- **Originalitäts-Garantie:** 100 % eigenständige Story, Charaktere, Schauplätze und 3D-Kamera-Choreografie (Null Szenen-Übernahme aus Referenzkanälen).
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~96–105 s`** (im goldenen `95–110 s` Watch-Time-Fenster, strikt `> 60 s`).
- **Ending-Engine (Rotation):** **Engine A — World-Flip / Loop Reveal** *(nach Engine B in `ep05`/`ep06` und Engine C in `ep07`)* — maximiert Rewatch-Rate und Watch-Time.
- **Chekhov Rewatch Clues (sichtbar in `0–30 s`):**
  1. **Akt 1 (`0:06`, Bad):** Rote Digitaluhr an der Wand hinter dem Helden leuchtet spiegelverkehrt (`80:Γ0`), während sie **im Spiegel** sauber `07:08` zeigt.
  2. **Akt 2 (`0:18` & `0:28`, Straße):** Schriftzug auf dem Pulli des Helden (`NOVA`), Café-Schild (`ÉFAC`) und Verkehrsschild (`POTS`) sind in seiner Welt gespiegelt — im Glas/Schaufenster jedoch korrekt lesbar.
- **Hero:** **Jonas** — neuer Bézier-Charakter im petrolblauen Strickpulli mit weißem Brustdruck (`NOVA` — in seiner Welt gespiegelt!), anthrazitfarbener Hose und weißen Sneakers (maximaler Kontrast gegen kalte Bad-Fliesen & warmes goldenes Straßenlicht).
- **Klaus HD-2D Licht-Dramaturgie:**
  - Akt 1 (`0–10 s`): Kühle Morgen-Kacheln + warme Spiegellampen (`morning_bath`).
  - Akt 2 (`10–38 s`): Warmes goldenes Sonnenlicht auf Straße & Café (`golden_street`).
  - Akt 3 (`38–55 s`): Kaltes Nachtblau + flackernde Bad-Leuchtstoffröhre (`cold_night_bath`, Schnitt-Beschleunigung `38–44 cuts/min`).
  - Akt 4 (`55–75 s`): Tiefes Indigo + aggressives rotes Leuchten der Wanduhr (`crimson_dread`) → **`[1.0 s HARD TOTAL SILENCE DROP]`**.
  - Akt 5 (`75–105 s`): Blendend weißer Hammer-Impact-Blitz → schwarze zersplitterte Glaswelt mit kaltem Silber-Spot (`shattered_void`, Entschleunigung `24–28 cuts/min` + `2.0 s` stummer Nachhall).

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Kein `[low voice]` am Anfang! Der Hook startet mit `[urgent]`, damit `Dein Spiegelbild ist dir heute genau DREI Sekunden voraus.` ab `0.00 s` maximal präsent durch den Feed schneidet. Nach dem Generieren als `episodes/ep08-drei-sekunden/voice/source_de.mp3` ablegen — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Dein Spiegelbild ist dir heute genau DREI Sekunden voraus. Morgens im Bad erstarrst du. Im Glas greifst du nach der Tasse — drei, zwei, eins — erst dann bewegt sich deine Hand.

[uneasy] Erst denkst du an eine Täuschung. [curious] Doch draußen trifft es dich wie ein Blitz: Du siehst drei Sekunden in die Zukunft!

[calm] Am Café springt dein Bild im Schaufenster plötzlich zurück. Du springst hinterher — drei, zwei, eins — kochender Kaffee knallt vor deine Füße!

[urgent] An der Ampel reißt dich dein Bild im Busfenster zurück. Ein Laster rast über Rot! Du lachst laut: Niemand kann mich stoppen!

[tense] Abends im Bad willst du die Regel brechen. Im Spiegel hebst du langsam die rechte Hand.

[urgent] Du ballst die Fäuste. Drei. Zwei. Eins. NULL. Dein Arm bleibt unten! [puzzled] Doch dein Spiegelbild korrigiert sich nicht. Es wird kreidebleich — und starrt dich voller Panik an.

[panicked] Es weicht zurück, greift zitternd nach einem schweren Hammer — und schreit lautlos: Was bist du?!

[breathless] Du presst die Hände ans Glas: Halt! Ich bin es! Doch es holt aus.

[tense] Voller Angst wirbelst du herum zur Tür — und erstarrst vor der roten Digitaluhr an deiner Wand.

[long pause] [quietly, stunned] Jede Zahl darauf steht spiegelverkehrt. Dein Pulli. Das Schild am Café. Die Uhr heute Morgen. Alles war die ganze Zeit gespiegelt.

[dread] Im Spiegel steht klar: einundzwanzig Uhr vier. [slowly] Es war dir nie drei Sekunden voraus… DU bist drei Sekunden zu spät. Der echte Mensch steht draußen.

[urgent] Der Hammer kracht! Schwarze Risse zerfetzen deine Welt. [pause] [chilling, quietly] Wenn du heute in den Spiegel schaust — prüf lieber, ob dein Spiegelbild gleichzeitig blinzelt.
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Dein Spiegelbild ist dir heute genau 3 Sekunden voraus. Morgens im Bad erstarrst du. Im Glas greifst du nach der Tasse – 3, 2, 1 – erst dann bewegt sich deine Hand.

Erst denkst du an eine Täuschung. Doch draußen trifft es dich wie ein Blitz: Du siehst 3 Sekunden in die Zukunft!

Am Café springt dein Bild im Schaufenster plötzlich zurück. Du springst hinterher – 3, 2, 1 – kochender Kaffee knallt vor deine Füße!

An der Ampel reißt dich dein Bild im Busfenster zurück. Ein Laster rast über Rot! Du lachst laut: „Niemand kann mich stoppen!“

Abends im Bad willst du die Regel brechen. Im Spiegel hebst du langsam die rechte Hand.

Du ballst die Fäuste. 3. 2. 1. 0. Dein Arm bleibt unten! Doch dein Spiegelbild korrigiert sich nicht. Es wird kreidebleich – und starrt dich voller Panik an.

Es weicht zurück, greift zitternd nach einem schweren Hammer – und schreit lautlos: „Was bist du?!“

Du presst die Hände ans Glas: „Halt! Ich bin es!“ Doch es holt aus.

Voller Angst wirbelst du herum zur Tür – und erstarrst vor der roten Digitaluhr an deiner Wand.

Jede Zahl darauf steht spiegelverkehrt. Dein Pulli. Das Schild am Café. Die Uhr heute Morgen. Alles war die ganze Zeit gespiegelt.

Im Spiegel steht klar: 21:04. Es war dir nie 3 Sekunden voraus… DU bist 3 Sekunden zu spät. Der echte Mensch steht draußen.

Der Hammer kracht! Schwarze Risse zerfetzen deine Welt. Wenn du heute in den Spiegel schaust – prüf lieber, ob dein Spiegelbild gleichzeitig blinzelt.
```

---

## Русский синхронный перевод (для ревью и опциональной RU-озвучки)

### Акт 1 · Стоп-скролл хук (`0–10 с` · `0 → −`)
- Твоё отражение сегодня опережает тебя ровно на **3 секунды**.
- Утром в ванной ты замираешь. В стекле ты тянешься за кружкой — `3, 2, 1` — и только потом двигается твоя рука.

### Акт 2 · Суперсила (`10–38 с` · `− → + → ++`)
- Сначала ты думаешь, что тебе показалось. Но на улице тебя бьёт как током: ты видишь на 3 секунды в будущее!
- У кафе твоё отражение в витрине резко отпрыгивает назад. Ты прыгаешь следом — `3, 2, 1` — и кипящий кофе с грохотом падает прямо к твоим ногам!
- У светофора твоё отражение в стекле автобуса дёргает тебя назад. На красный проносится грузовик! Ты громко смеёшься: «Меня никто не остановит!»

### Акт 3 · Аномалия середины (`38–55 с` · `++ → ?!`)
- Вечером в ванной ты хочешь сломать правило. В зеркале ты медленно поднимаешь правую руку.
- Ты сжимаешь кулаки. `3. 2. 1. 0.` Твоя рука остаётся внизу! Но отражение не подстраивается под тебя. Оно становится белым как мел — и в панике смотрит прямо на тебя.

### Акт 4 · Кризис и тишина (`55–75 с` · `?! → −−−`)
- Оно отступает, дрожащей рукой хватает тяжёлый молоток — и беззвучно кричит: «Что ты такое?!»
- Ты прижимаешь ладони к стеклу: «Стой! Это же я!» Но оно замахивается.
- В ужасе ты резко оборачиваешься к двери — и каменеешь перед красной цифровой панелью часов у себя на стене.
- *`[1.0 с ПОЛНОЙ ТИШИНЫ]`*

### Акт 5 · Переворот парадигмы и петля (`75–104 с` · `−−− → ⚡`)
- Каждая цифра на ней перевёрнута задом наперёд. Твой свитер. Вывеска у кафе. Утренние часы. Всё это время мир был отзеркален.
- В самом зеркале чётко горит: `21:04`. Оно никогда не опережало тебя на 3 секунды… **Это ТЫ отстаёшь на 3 секунды.** Настоящий человек стоит снаружи.
- Удар молотка! Чёрные трещины разрывают весь твой мир.
- Когда сегодня посмотришь в зеркало — лучше проверь, точно ли твоё отражение моргает одновременно с тобой.
- *`[2.0 с визуальный хвост: один глаз в тёмном осколке моргает с задержкой]`*

---

## 5-Act Production Hooks (3D-Displays, Kamera, Acting & SFX)

| Akt / Zeit | Polarität | `[SCREEN]` / Diegetische Beweise | `[CAM]` (`camCraft.ts`) | `[ACTING]` (`charMotion.ts`) & `[SFX]` (`plinkfx`) |
|---|---|---|---|---|
| **Akt 1** (`0–10 s`) | `0 → −` | Bad-Spiegel mit `−3.0 s`-Timer (`3… 2… 1…`), Uhr im Spiegel `07:08` vs. Wanduhr dahinter `80:Γ0` *(Chekhov Clue #1)* | `JumpCutPunchIn` auf Spiegelbild-Hand → Reverse-Cut auf Jonas' echte Hand | `beatDoubleTake` auf Jonas; trockenes Uhr-Ticken (`clock-tick`), leiser Sub-Bass-Sting |
| **Akt 2** (`10–38 s`) | `− → + → ++` | Café-Schaufenster (`CAFÉ` im Glas vs. `ÉFAC` draußen, `3… 2… 1…`), Busfenster am Zebrastreifen (`STOP` im Glas vs. `POTS` draußen) | Dynamische Seiten-Verfolgung → tiefer Dutch-Angle-Makro am Kaffee-Aufprall → Crash-Dolly vor dem Laster | `beatSmileBloom`, schneller Rückwärtssprung; Porzellan-Klirren, LKW-Hupe + Doppler-Whoosh |
| **Akt 3** (`38–55 s`) | `++ → ?!` | Kaltes Bad, rotes HUD-Overlay `3 · 2 · 1 · 0 ❌`, Spiegelbild-Hand oben vs. Jonas' geballte Fäuste unten | Schnelle Schnittfolge (`40 cuts/min`), enge 60-%-Close-ups im Schuss-Gegenschuss | Spiegelbild: `beatDoubleTake` + zurückweichen in Panik; Leuchtstoffröhren-Brummen bricht ab |
| **Akt 4** (`55–75 s`) | `?! → −−−` | Hammer in zitternder Hand des Spiegelbilds; Jonas' Handflächen am Glas; rote Wanduhr `40:12` *(spiegelverkehrt!)* | Handheld-Drift → schneller 180°-Peitschenschwenk zur Wanduhr → **`[SILENCE: 1.0s]`** | Hektisches Atmen, dumpfes Glas-Klopfen → **harter Total-Cutoff aller SFX/Musik auf 0** |
| **Akt 5** (`75–104 s`) | `−−− → ⚡` | Split-Vergleich `40:12` vs. `21:04` + 3-Frame-Flashback auf `ÉFAC` / `POTS` / `80:Γ0`; blendender Hammer-Impact; zersplitterter 3D-Raum | Entschleunigte Schnitte (`26 cuts/min`) + `CrashZoom` beim Hammer-Schlag → ruhiger Schluss-Still (`2.0 s` Tail) | `plinkfx` Glass-Shatter + tiefer Bass-Boom; im 2.0-s-Endbild blinzelt das Auge im Splitter **1 Sekunde verzögert** |
