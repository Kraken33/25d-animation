# Episode 14 — „Bunker 69: 99 Frauen, 1 Mann – Paradies oder Hölle?“ (`ep14-bunker-69`)

## Story Bible & Retention Architecture (`dScLKybLUtA` 1:1 Frame-by-Frame Adaption)

- **Prämisse:** *Du bist der einzige Mann in Bunker 69 — zusammen mit 99 Frauen und Vorräten für 100 Jahre. Was wie das Paradies beginnt, wird in wenigen Wochen zum gnadenlosen Termin-Albtraum. Erst als die Ärztin ein genetisches Problem enthüllt und in der Küche rätselhafte 200 Portionen für 100 Bewohner gekocht werden, entdeckst du hinter dem Förderband die gewaltige Tür 68 — und die perfekte Pointe.*
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`81.92 s`** (`2458` Frames, exakte Referenz-Kadenz, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Chekhov-Fährte:** In Szene `#13–#14` (bei `23–27 s`) kochen die Köche **200 Portionen** für nur **100 Bewohner** — beiläufig abgetan, bis das Förderband bei `50 s` das Rätsel zu **Bunker 68** auflöst!
- **Ending-Engine:** **Engine B (Viraler Kommentar-Hook)** — *„Du legst ihm die Hand auf die Schulter und flüsterst ihm etwas ins Ohr… Schreib in die Kommentare, was du ihm zugeflüstert hast!“* (Komplett abgeschlossen, maximaler Kommentar- & Rewatch-Trigger für TikTok & YouTube Shorts).
- **Helden-Kontinuität:** **Lukas** (`spiky_crown` braunes Haar) im Bunker-69-Teal-Overall (`#14858b` mit dunklem Kragen & rotem Verschluss-Punkt), klar abgesetzt von den farbenfrohen Outfits der 99 Frauen und den kobaltblauen Bunker-68-Overalls (`#1d3e8c`).

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep14-bunker-69/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[curious] Du bist der einzige Mann in einem Bunker, in dem neunundneunzig Frauen leben. Essen und Wasser reichen für hundert Jahre. [amused] Es fühlt sich an, als wärst du im Paradies gelandet.

[playful] Am ersten Tag lernst du die Frauen kennen und planst schon Dates für die ganze nächste Woche. [uneasy] Am dritten Tag finden zwei Frauen heraus, dass du beide zur exakt selben Uhrzeit eingeladen hast.

[amused] Nach einer Woche sagst du zum ersten Mal in deinem Leben Nein zu Sex — weil du angeblich Kopfschmerzen hast. Noch eine Woche später versteckst du dich im Lager, um einfach mal in Ruhe am Computer zu spielen.

[curious] Übrigens: In der Küche kochen sie jeden Tag zweihundert Portionen Essen — obwohl ihr nur hundert Leute seid. Aber gerade hast du ganz andere Sorgen.

[tense] Ein paar Frauen haben beschlossen, für dich einen festen Date-Plan aufzustellen. Andere regen sich sofort auf: Ist er für euch ein Mensch oder ein Zuchtbulle? Ein riesiger Skandal bricht los.

[tired] Du träumst inzwischen nur noch von einem einzigen freien Tag. [serious] Doch dann bringt die Ärztin eine schlechte Nachricht. Selbst wenn jede Frau ein Kind bekommt, wären alle Kinder Halbgeschwister durch denselben Vater. Und die nächste Generation hätte massive Probleme, überhaupt zu überleben.

[curious] Abends in der Küche fällt dir auf, wie die Hälfte des gekochten Essens auf einem Förderband hinter die Wand gefahren wird. [tense] Du willst herausfinden, wen sie dort füttern.

Am Ende des Technik-Korridors steht eine riesige Tür — mit der Nummer achtundsechzig. Du drückst die Gegensprechanlage und hörst eine Frauenstimme.

[urgent] Hier sind neunundneunzig Männer — und ich bin die einzige Frau! Habt ihr noch andere Frauen bei euch?

[intense] Ihr öffnet die Schleuse von beiden Seiten. Einer der Männer erfährt, wie du den ganzen letzten Monat gelebt hast. [excited] Bruder, du hast doch im Paradies gelebt!

[pause] [amused, dry] Du legst ihm ruhig die Hand auf die Schulter und flüsterst ihm etwas ins Ohr. [curious] Schreib in die Kommentare, was du ihm zugeflüstert hast!
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 (`0.00–19.17 s`):**
  - `Du bist der einzige Mann in einem Bunker, in dem 99 Frauen leben.`
  - `Essen und Wasser reichen für 100 Jahre.`
  - `Es fühlt sich an wie das Paradies.`
  - `Am ersten Tag lernst du sie kennen und planst Dates für die ganze Woche.`
  - `Am dritten Tag merken zwei Frauen, dass du beide zur selben Zeit eingeladen hast.`
  - `Nach einer Woche sagst du zum ersten Mal Nein zu Sex – wegen „Kopfschmerzen“.`
- **Act 2 (`19.17–34.47 s`):**
  - `Noch eine Woche später versteckst du dich im Lager, um einfach mal in Ruhe zu zocken.`
  - `Übrigens: In der Küche kochen sie jeden Tag 200 Portionen – obwohl ihr nur 100 Leute seid.`
  - `Aber gerade hast du ganz andere Sorgen.`
  - `Ein paar Frauen erstellen für dich einen festen Date-Plan.`
  - `Die anderen regen sich sofort auf:`
- **Act 3 (`34.47–50.67 s`):**
  - `„Ist er für euch ein Mensch oder ein Zuchtbulle?!“`
  - `Ein handfester Skandal bricht los.`
  - `Du träumst nur noch von einem einzigen freien Tag.`
  - `Doch dann bringt die Ärztin eine schlechte Nachricht.`
  - `Selbst wenn jede Frau ein Kind bekommt – alle wären Geschwister durch denselben Vater.`
  - `Und die nächste Generation hätte massive genetische Probleme.`
- **Act 4 (`50.67–66.13 s`):**
  - `Abends in der Küche merkst du, wie die Hälfte des Essens auf einem Förderband hinter die Wand fährt.`
  - `Du willst herausfinden, wen sie dort füttern.`
  - `Am Ende des Technik-Korridors steht eine riesige Tür – Nummer 68.`
  - `Du drückst die Gegensprechanlage – und hörst eine Frauenstimme:`
  - `„Hier sind 99 Männer…`
- **Act 5 (`66.13–81.92 s`):**
  - `…und ich bin die einzige Frau! Habt ihr noch andere Frauen?“`
  - `Ihr öffnet die Schleuse von beiden Seiten.`
  - `Einer der Männer erfährt, wie du den ganzen Monat gelebt hast.`
  - `„Bruder, du hast doch im Paradies gelebt!“`
  - `Du legst ihm die Hand auf die Schulter und flüsterst ihm etwas ins Ohr…`
  - `Schreib in die Kommentare, was du ihm zugeflüstert hast!`
