# Episode 12 — „Experiment Stille: Sag kein einziges Wort!“ (`ep12-experiment-stille`)

## Story Bible & Retention Architecture (`P_fRjfJi3aY` 1:1 Frame-by-Frame Adaption)

- **Prämisse:** *101 Teilnehmer werden für 24 Stunden in einer riesigen Halle eingesperrt. Preis: `$500.000`. Eine Regel: Wer ein Wort ausspricht, fliegt sofort raus — und schweigen am Ende noch zwei, verbrennt das Geld. Nach 18 Stunden leben noch 31. Während alle versuchen, sich gegenseitig einzuschüchtern oder zu bestechen, entdeckt der 23-jährige Lukas (`#101`) eine geniale Wortlaut-Lücke in den Regeln — und bringt 12 Gegner gleichzeitig zum Schreien, ohne selbst einen Ton zu sagen.*
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~91–94 s`** (exakte Referenz-Kadenz, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Ending-Engine:** **Engine B (Offenes Rätsel / Comment-Magnet)** — *„Aber was stand eigentlich auf diesem Blatt?“* mit ikonischem roten **`?`** auf weißem Papier vor Lukas' ruhigem Blick → maximale Kommentar-Explosion & Rewatches!
- **Helden-Kontinuität:** **Lukas (`#101`, 23 Jahre)** in unserem ikonischen warmen Ocker-Gold-Zip-Hoodie (`#d89226`, `ep09`/`ep11` Kanal-DNA) mit Brustnummer `101`, kontrastiert gegen die tiefblaue runde Experiment-Halle (`A/B/C/D`), grüne/rote Hängemikrofone und grellweiße Regelwand.

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(Steuerung über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Der Hook startet sofort mit `[urgent]` ab `0.00 s`. Nach der Generierung als `episodes/ep12-experiment-stille/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Du wirst in einer riesigen Halle eingesperrt — mit hundert Fremden. Der Preis: fünfhunderttausend Dollar. Doch es gibt eine Regel: Sagst du auch nur ein Wort, fliegst du sofort raus.

[tense] Die Mikrofone hören alles — selbst das leiseste Flüstern. Das Geld kriegt nur einer. Und wenn nach vierundzwanzig Stunden noch mindestens zwei schweigen, verbrennt die halbe Million einfach.

[intense] Ein echter Psychokrieg beginnt. In der ersten Stunde will ein riesiger Kämpfer die anderen einschüchtern. [flatly] Niemand zuckt auch nur zusammen.

[uneasy] Eine Frau fängt an zu weinen, um Mitleid zu wecken. Alle drehen sich einfach weg. Ein Geschäftsmann holt sein Handy raus und zeigt eine Nachricht: Sag nur ein Wort — ich geb dir eine Million! Doch niemand fällt drauf rein.

[tense] Achtzehn Stunden vergehen. Von hundertundeins Teilnehmern sind nur noch einunddreißig übrig. Jeder wartet darauf, dass ein anderer aufgibt.

[curious] Doch ganz in der Ecke sitzt der dreiundzwanzigjährige Lukas. Er versucht niemanden einzuschüchtern. Stattdessen liest er noch einmal die Regeln. [puzzled] Und plötzlich fällt ihm ein Detail auf.

[calm, sharp] Da steht: Raus fliegt, wer ein Wort ausspricht. Nicht wer sich entscheidet zu reden. [intense] Sondern wer einfach ein Wort AUSSPRICHT!

[amused] Und Lukas begreift: Man muss niemanden überzeugen zu reden. Man muss dafür sorgen, dass sie nicht schweigen können.

[tense] Noch zehn Minuten bis zum Ende. Lukas steht auf und geht langsam in die Mitte der Halle. Drei Minuten. Er holt ein Blatt Papier heraus, schreibt nur eine einzige Zeile — und hält es hoch über seinen Kopf.

[quietly, tense] Zwölf Menschen lesen, was darauf steht. Für eine Sekunde erstarrt die ganze Halle. [urgent] Und dann schreien alle zwölf gleichzeitig ein einziges Wort!

[intense] Die Mikrofone leuchten rot auf. Zwölf Teilnehmer fliegen raus. [calm, sharp] Doch das Verrückteste: Lukas hat keinen einzigen Laut von sich gegeben. [pause] [chilling, quietly] Aber was stand eigentlich auf diesem Blatt?
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Du wirst in einer riesigen Halle eingesperrt – mit 100 Fremden. Der Preis: 500.000 Dollar. Doch es gibt eine Regel: Sagst du auch nur ein Wort, fliegst du sofort raus.

Die Mikrofone hören alles – selbst das leiseste Flüstern. Das Geld kriegt nur EINER. Und wenn nach 24 Stunden noch mindestens zwei schweigen, verbrennt die halbe Million einfach.

Ein echter Psychokrieg beginnt. In der ersten Stunde will ein riesiger Kämpfer die anderen einschüchtern. Niemand zuckt auch nur zusammen.

Eine Frau fängt an zu weinen, um Mitleid zu wecken. Alle drehen sich einfach weg. Ein Geschäftsmann holt sein Handy raus und zeigt eine Nachricht: „Sag nur ein Wort – ich geb dir eine Million!“ Doch niemand fällt drauf rein.

18 Stunden vergehen. Von 101 Teilnehmern sind nur noch 31 übrig. Jeder wartet darauf, dass ein anderer aufgibt.

Doch ganz in der Ecke sitzt der 23-jährige Lukas. Er versucht niemanden einzuschüchtern. Stattdessen liest er noch einmal die Regeln. Und plötzlich fällt ihm ein Detail auf.

Da steht: „Raus fliegt, wer ein Wort ausspricht.“ Nicht wer sich entscheidet zu reden. Sondern wer einfach ein Wort AUSSPRICHT!

Und Lukas begreift: Man muss niemanden überzeugen zu reden. Man muss dafür sorgen, dass sie nicht schweigen können.

Noch 10 Minuten bis zum Ende. Lukas steht auf und geht langsam in die Mitte der Halle. 3 Minuten. Er holt ein Blatt Papier heraus, schreibt nur eine einzige Zeile – und hält es hoch über seinen Kopf.

12 Menschen lesen, was darauf steht. Für eine Sekunde erstarrt die ganze Halle. Und dann schreien alle 12 gleichzeitig ein einziges Wort!

Die Mikrofone leuchten rot auf. 12 Teilnehmer fliegen raus. Doch das Verrückteste: Lukas hat keinen einzigen Laut von sich gegeben. Aber was stand eigentlich auf diesem Blatt?
```

---

## 3D-Displays & Visuelle Text-Anker im Bild (Deutsch)

- **Act 1 (`0–17 s`):**
  - Hallen-Header: `EXPERIMENT „STILLE“` · `TEILNEHMER: 101`
  - Mega-LED: `PREIS` · `$0 → $500 000` → `EINE REGEL` · `RAUS FLIEGT, WER EIN WORT SAGT` → Silhouette + `EIN WORT` → rotes `X` + Stempel **`RAUS`**
  - Timer-Wall: `24:00:00` · `SCHWEIGEN ZWEI ODER MEHR —` / `PREIS VERBRENNT` → Flammen verbrennen `$500 000` zu **`$0`**
- **Act 2 (`17–34 s`):**
  - Smartphone-Screen (`NOTIZEN`): `SAG NUR EIN WORT —` / `ICH GEB DIR EINE MILLION!`
- **Act 3 (`34–56 s`):**
  - Scoreboard: `VON 101 TEILNEHMERN ÜBRIG:` **`48 → 31`**
  - Lukas-Badge: `LUKAS` · `23 JAHRE · NR. 101`
  - Regelwand: `REGELN — EXPERIMENT „STILLE“` (`1. RAUS FLIEGT, WER EIN WORT AUSSPRICHT.` / `2. DEN PREIS KRIEGT NUR EINER.` / `3. SCHWEIGEN NACH 24 STUNDEN ZWEI ODER MEHR — VERBRENNT DER PREIS.`) + gelber Textmarker → roter Fokus + Callout `AUSSPRICHT`
- **Act 4 (`56–73 s`):**
  - Countdown-Wall: `BIS ZUM ENDE` · `00:10:00 → 00:09:59` · `TEILNEHMER: 31`
  - Makro-Blatt: Filzstift schreibt eine mysteriöse Zeile
- **Act 5 (`73–92 s`):**
  - Alarm-Wall: `RAUS` **`0 → 12`** · `ÜBRIG:` **`31 → 19`** · `00:02:44 → 00:02:42`
  - Schlussblatt: Riesiges rotes **`?`** auf weißem Papier
