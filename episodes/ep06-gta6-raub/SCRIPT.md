# Episode 06 — „Der GTA-6-Überfall“ (`ep06-gta6-raub`)

- **Inspiration & Originalitäts-Garantie:** Adaptiert alle bewiesenen Retention-Muster aus unserer `@Кадры404` Top-10-Analyse (inkl. `#06` GTA-6-Prämisse), aber mit **100 % eigenständigen Szenen, Kamera-Winkeln, Charakteren, deutschen Großstadt-Settings und geschärftem Twist + Kommentar-Engine** (keine 1:1-Kopie einzelner Einstellungen → monetarisierungssicher).
- **Hero:** **Ben** — neuer Bézier-Charakter im petrolfarbenen Bomberjacket, dunklem gelbem Beanie und Rucksack (später schwarze Sturmhaube + Brecheisen — maximaler Kontrast zur Vice-City-Neon-Palette).
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer **`~95–105 s`** (im goldenen `95–111 s` Watch-Time-Fenster, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Retention-Architektur (alle 8 Top-10-Muster umgesetzt):**
  - **Initial-Hook (`0–3 s`):** Start bei `0.00 s`, 2 harte Zahlen (`NULL Uhr`, `drei Minuten`) + `GTA 6` + 2.-Person-Sog (`deiner Stadt`), heller Vice-City-Neon-Countdown (`00:00:00`) + isometrisch verlassene `POLIZEI`-Streifenwagen.
  - **Mid-Anomaly (`42–58 s`):** `ALARM AUS – NICHT STÖREN`-Zettel am Alarmfeld + leere Vitrinen + leeres Hochregallager + plötzliche Schüsse & Neonlicht unter der `PERSONAL`-Stahltür (`42+ скл/мин`).
  - **Dramatic Silence Drop (`~72 s`):** `0.9 s` harter Musik-Drop unmittelbar vor dem trockenen Polizisten-Spruch (`„Bruder… komm morgen wieder.“`).
  - **Payoff + Comment-Engine (`88–100 s`):** Controller-Wurf (`TEAM 3/4 → 4/4`), GTA-Raub im Raum, ironischer Außenschnitt auf die offene Hintertür + offene Entscheidungsfrage (`KLAUEN oder MITZOCKEN?`) mit `1.8 s` visuellem Ausklang.

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Kein `[low voice]` am Anfang! Der Hook startet mit `[urgent]`, damit `Punkt NULL Uhr erscheint GTA sechs` ab Millisekunde 0 maximal präsent durch den Feed schneidet. Nach dem Generieren als `episodes/ep06-gta6-raub/voice/source_de.mp3` ablegen — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Punkt NULL Uhr erscheint GTA sechs — und in drei Minuten verschwindet die gesamte Polizei aus deiner Stadt. Zuerst denkst du an eine Katastrophe.

[curious] Doch dann fallen dir Details auf. Der Späti zieht das Rollo runter — Schild im Fenster: Sorry, GTA sechs. Alle Liefer-Apps stornieren: kein Fahrer im Umkreis von zwölf Kilometern. Selbst die Straßenbahn hält an — auf der Anzeige leuchtet: Bin zocken!

[ironic] Plötzlich macht alles Sinn. Jedes Fenster flackert in Neonpink. Alle spielen GTA sechs. [somber] Alle — außer dir. Deine Konsole ist seit drei Wochen kaputt. [curious] Doch dann kommt die geniale Idee: Keine Polizei. Leere Straßen. Zweihundert Meter bis zur Tech-Arena.

[tense] Schwarze Maske, Brecheisen — du läufst durch eine Geisterstadt. Kein Auto. Kein Mensch. Auf der Kreuzung blinkt ein leerer Streifenwagen — der Kaffee auf dem Dach dampft noch.

[urgent] Hinten an der Tech-Arena hebelst du die Stahltür auf und wartest auf die Sirene. [puzzled] NICHTS. Am Alarmfeld klebt ein Zettel: Alarm aus, nicht stören. Du schleichst zu den Konsolen — komplett leer. Du rennst ins Lager — auch leer! [tense] Plötzlich krachen Schüsse… direkt hinter der Tür zum Personalraum.

[breathless] Langsam drückst du die Klinke runter — und erstarrst. Auf dem Sofa sitzen der Chef, zwei Verkäufer, der Wachmann… und drei Polizisten! Vor ihnen: eine riesige Leinwand mit GTA sechs. [long pause] [deadpan] Ein Polizist schaut auf deine Maske, aufs Brecheisen — und sagt trocken: Bruder… komm morgen wieder. Wir machen gerade den Banküberfall.

[calm] Du willst schon gehen — da wirft dir der Wachmann einen Controller zu: Setz dich! Unser vierter Mann fehlt — du fährst den Fluchtwagen! [ironic] Fünf Minuten später raubst du einen Technikladen aus — nur eben in GTA. Und draußen schwingt die aufgebrochene Hintertür im Wind — der Chef merkt es nicht mal. [pause] [curious, quietly] Hättest DU die Konsole geklaut — oder wärst du geblieben? Schreib es in die Kommentare!
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Punkt 00:00 Uhr erscheint GTA 6 – und in 3 Minuten verschwindet die gesamte Polizei aus deiner Stadt. Zuerst denkst du an eine Katastrophe.

Doch dann fallen dir Details auf. Der Späti zieht das Rollo runter – Schild im Fenster: „Sorry, GTA 6“. Alle Liefer-Apps stornieren: kein Fahrer im Umkreis von 12 km. Selbst die Straßenbahn hält an – auf der Anzeige leuchtet: „BIN ZOCKEN!“

Plötzlich macht alles Sinn. Jedes Fenster flackert in Neonpink. Alle spielen GTA 6. Alle – außer dir. Deine Konsole ist seit 3 Wochen kaputt. Doch dann kommt die geniale Idee: Keine Polizei. Leere Straßen. 200 Meter bis zur Tech-Arena.

Schwarze Maske, Brecheisen – du läufst durch eine Geisterstadt. Kein Auto. Kein Mensch. Auf der Kreuzung blinkt ein leerer Streifenwagen – der Kaffee auf dem Dach dampft noch.

Hinten an der Tech-Arena hebelst du die Stahltür auf und wartest auf die Sirene. NICHTS. Am Alarmfeld klebt ein Zettel: „ALARM AUS – NICHT STÖREN“. Du schleichst zu den Konsolen – komplett leer. Du rennst ins Lager – auch leer! Plötzlich krachen Schüsse… direkt hinter der Tür zum Personalraum.

Langsam drückst du die Klinke runter – und erstarrst. Auf dem Sofa sitzen der Chef, 2 Verkäufer, der Wachmann… und 3 Polizisten! Vor ihnen: eine riesige Leinwand mit GTA 6. Ein Polizist schaut auf deine Maske, aufs Brecheisen – und sagt trocken: „Bruder… komm morgen wieder. Wir machen gerade den Banküberfall.“

Du willst schon gehen – da wirft dir der Wachmann einen Controller zu: „Setz dich! Unser 4. Mann fehlt – du fährst den Fluchtwagen!“ 5 Minuten später raubst du einen Technikladen aus – nur eben in GTA. Und draußen schwingt die aufgebrochene Hintertür im Wind – der Chef merkt es nicht mal. Hättest DU die Konsole geklaut – oder wärst du geblieben? Schreib es in die Kommentare!
```
