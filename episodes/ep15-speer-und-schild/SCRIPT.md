# Episode 15 — „Der Speer und der Schild“ (`ep15-speer-und-schild`)

## Story Bible & Retention Architecture (`wBjro0wrHpI` 1:1 Frame-by-Frame Adaption)

- **Prämisse:** *Ein gerissener Schmied verkauft zwei verfeindeten Königen nach 100 Jahren Krieg zwei angeblich unbesiegbare Waffen: dem einen einen Speer, der alles durchbohrt — dem anderen einen Schild, den nichts durchdringen kann. Als 10.000 Soldaten aufeinandertreffen, wagt keiner der beiden Herrscher den ersten Schlag. Nach sieben Tagen schicken beide heimlich Boten zum Schmied — und bekommen dieselbe eiskalte Antwort. Der Twist: Beide Waffen bestehen aus ganz gewöhnlichem Eisen. Keine Magie. Nur die Angst vor der Waffe des Gegners.*
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`88.63 s`** (`2659` Frames, exakte Referenz-Kadenz, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Chekhov-Fährte:** In Szene `#01–#06` verkauft derselbe Schmied seelenruhig **beiden** Erzfeinden nacheinander in derselben Schmiede das „unbesiegbare“ Gegenstück — erst in Szene `#41–#47` enthüllt sich sein genialer psychologischer Trick.
- **Ending-Engine:** **Engine A (Paradigm-Shift Reveal)** — Der Schmied blickt wissend lächelnd im warmen Schmiedefeuer direkt in die Kamera: *„Er hat einfach jeden König glauben lassen, dass sein Gegner eine Waffe besitzt, die ihn vernichten kann.“*
- **Charaktere:**
  - **Der Schmied (Meister Heinrich):** Braunes kurzes Haar (`messy_crop`), leichter Bartstoppel, graue Tunika & dunkle Lederschürze.
  - **Roter König (König Konrad):** Dunkelbraunes Haar & Vollbart, purpurrotes Königsgewand mit goldenem Kreuzriemen, spitze goldene Juwelenkrone, eiserner Speer.
  - **Blauer König (König Albrecht):** Graues Haar & leichter Stoppelbart, kobaltblaues Königsgewand mit Silber-Gold-Saum, hohe goldene Zinnenkrone, runder Blau-Silber-Schild.
  - **Soldaten & Boten:** Rote und blaue Truppen in Kesselhelmen mit Speeren sowie zwei heimliche Nachtboten mit versiegelten Briefen.

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep15-speer-und-schild/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[curious] Ein Schmied verkaufte einem König einen Speer, der absolut alles durchbohrt. Und seinem Erzfeind — einen Schild, den nichts durchdringen kann.

[serious] Zwei Königreiche führten schon seit hundert Jahren Krieg. Und jetzt war jeder Herrscher überzeugt, dass genau ER diesen Krieg beendet.

[intense] Bei Sonnenaufgang trafen zehntausend Soldaten auf einem Feld aufeinander. Der erste König hob den Speer und befahl den Angriff. Der zweite stellte den Schild vor sich und trat ihm entgegen.

[tense] Es schien, als wäre in einer Sekunde alles entschieden. [uneasy] Doch plötzlich stoppte der erste König den Angriff. Was, wenn man den Schild wirklich nicht durchbohren kann?

Auch der zweite erstarrte. Was, wenn der Speer selbst das härteste Metall durchbohrt?

[matter-of-fact] Ein Tag verging. Dann drei. Und am siebten Tag begannen die Soldaten laut zu murren. [urgent] Kämpft endlich — oder lasst uns nach Hause!

[serious] Die Könige wussten: So kann es nicht weitergehen. Doch jeder hatte Angst, seine Waffe als Erster zu testen.

[quietly] Also schickten beide heimlich Boten zu einem einzigen Mann: zum Schmied. Jeder stellte exakt dieselbe Frage: Was ist stärker — der Speer oder der Schild?

[calm] Der Schmied überlegte keine Sekunde. Und gab beiden genau dieselbe Antwort: [cold, matter-of-fact] Greift an — und findet es heraus.

[intense] Am nächsten Morgen standen sich die Könige wieder vor ihren Armeen gegenüber. Der eine hob den Speer, der andere deckte sich mit dem Schild. Ein Schritt. Ein zweiter. Zwischen ihnen blieb kaum noch Platz. [tense] Doch keiner von beiden wagte es, zuzuschlagen.

[long pause] [quietly, knowing] Und das alles nur, weil der Schmied etwas wusste, was die Könige nicht wussten. Sowohl den Speer als auch den Schild hatte er aus ganz gewöhnlichem Eisen geschmiedet. Keine Magie. Keine unbesiegbare Waffe.

[chilling, quietly] Er hat einfach jeden König glauben lassen, dass sein Gegner eine Waffe besitzt, die ihn vernichten kann.
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 (`0.00–17.77 s`):**
  - `Ein Schmied verkaufte einem König einen Speer,`
  - `der absolut alles durchbohrt.`
  - `Und seinem Erzfeind –`
  - `einen Schild, den nichts durchdringen kann.`
  - `Zwei Königreiche führten schon seit 100 Jahren Krieg.`
  - `Und jetzt war jeder Herrscher überzeugt,`
  - `dass genau ER diesen Krieg beendet.`
  - `Bei Sonnenaufgang trafen 10.000 Soldaten auf einem Feld aufeinander.`
  - `Der erste König hob den Speer und befahl den Angriff.`
- **Act 2 (`17.77–33.23 s`):**
  - `Der zweite stellte den Schild vor sich und trat ihm entgegen.`
  - `Noch eine Sekunde –`
  - `und alles wäre entschieden.`
  - `Doch plötzlich stoppte der erste König den Angriff.`
  - `Was, wenn man den Schild`
  - `wirklich nicht durchbohren kann?`
  - `Auch der zweite erstarrte.`
  - `Was, wenn der Speer`
  - `selbst das härteste Metall durchbohrt?`
- **Act 3 (`33.23–46.40 s`):**
  - `Ein Tag verging. Dann drei.`
  - `Und am siebten Tag begannen die Soldaten zu murren.`
  - `„Kämpft endlich – oder lasst uns nach Hause!“`
  - `Die Könige wussten:`
  - `So kann es nicht weitergehen.`
  - `Doch jeder hatte Angst,`
  - `seine Waffe als Erster zu testen.`
- **Act 4 (`46.40–63.87 s`):**
  - `Also schickten beide heimlich Boten zu einem einzigen Mann: zum Schmied.`
  - `Jeder stellte dieselbe Frage: Was ist stärker – Speer oder Schild?`
  - `Der Schmied überlegte keine Sekunde.`
  - `Und gab beiden genau dieselbe Antwort:`
  - `„Greift an – und findet es heraus.“`
  - `Am nächsten Morgen trafen die Könige wieder vor ihren Armeen aufeinander.`
- **Act 5 (`63.87–88.63 s`):**
  - `Der eine hob den Speer,`
  - `der andere deckte sich mit dem Schild.`
  - `Ein Schritt. Ein zweiter.`
  - `Zwischen ihnen blieb kaum noch Platz…`
  - `doch keiner von beiden wagte es, zuzuschlagen!`
  - `Und das alles nur, weil der Schmied etwas wusste, was die Könige nicht wussten:`
  - `Sowohl den Speer als auch den Schild schmiedete er aus ganz gewöhnlichem Eisen!`
  - `Keine Magie.`
  - `Keine unbesiegbare Waffe.`
  - `Er hat einfach jeden König glauben lassen,`
  - `dass sein Gegner eine Waffe besitzt,`
  - `die ihn vernichten kann.`
