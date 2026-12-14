# Episode 10 — „Eine Milliarde Dollar: Teilen oder Stehlen“ (`ep10-teilen-oder-stehlen` · 1-Milliarde-Serie #02)

## Story Bible & Retention Architecture (`1-Milliarde-Serie` · Double-Twist Upgrade)

- **Serien-DNA (`ep05`-Erfolgsuniversum):** Gleiche ikonische **Royal-Blue Game-Show-Arena**, gleicher gigantischer **`$1.000.000.000`-Glaswürfel** voller `$100`-Scheine + **Flammenwerfer** + **wortidentischer Serien-Hook** (*„Vor dir liegt eine MILLIARDE Dollar — doch sie gehört dir nur… Das Geld: in einem Glaswürfel.“*) + sofortiger **`SPIEL #02 · TEILEN ODER STEHLEN`**-Badge ab `0.15 s` (verhindert Repost-Swipes bei wiederkehrenden `ep05`-Zuschauern!).
- **Arbeitstitel:** `Vor dir liegt 1 MILLIARDE Dollar — teilen oder stehlen? 😨💰`
- **Double-Twist-Struktur (löst den Early-Solve-Drop bei `1:15` vollständig!):**
  - **Twist 1 (`0:54`):** Student Jonas (`$0`) zertrümmert seinen eigenen GRÜN-Knopf und loggt `ROT 🔒` ein — der `$20 Mrd`-Milliardär Viktor scheint schachmatt.
  - **Twist 2 / UNO-Reverse (`1:14`):** Viktor lacht eiskalt — *„Mein Vermögen läuft auf meine FRAU. Auf MEINEM Namen stehen null Dollar!“* Plötzlich haben **beide** `$0` Risiko!
  - **Counter-Checkmate (`1:22`):** Jonas zeigt ruhig in die Kamera: *„Diese Show läuft LIVE — und das Finanzamt schaut zu!“* Viktors Lächeln gefriert → `3… 2… 1…` → `0.45 s` Herzschlag-Drop → Viktor hämmert in Panik auf **GRÜN** → Gold-Explosion **`$1.000.000.000 → JONAS`**!
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~100–106 s`** (goldener `95–115 s` Watch-Time-Korridor, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Ending-Engine (Comment-Magnet CTA):** *„Von null auf eine Milliarde Dollar. Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!“* + enger **`0.65 s` Seamless Loop Tail**.

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(Steuerung über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Der Hook beginnt sofort mit `[urgent]` ab `0.00 s` (nie `[low voice]`). Nach der Generierung als `episodes/ep10-teilen-oder-stehlen/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme, `LRA ≤ 2.8 LU`) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Vor dir liegt eine MILLIARDE Dollar — doch sie gehört dir nur beim brutalsten Spiel der Welt: TEILEN oder STEHLEN. Zwei Fremde, drei Minuten Zeit. Das Geld: in einem Glaswürfel.

[tense] Die Regeln sind brutal. Beide drücken GRÜN — jeder kriegt fünfhundert Millionen. Nur einer drückt ROT — er stiehlt ALLES. Drücken BEIDE ROT, verbrennt ein Flammenwerfer das Geld… und beide verlieren ihr KOMPLETTES eigenes Vermögen. Teilen danach ist streng verboten.

[intense] Die Gier siegt jedes Mal. Paar eins weint — Doppel-Rot, alles brennt. Paar zwei schüttelt Hände — einer verrät und stiehlt die Milliarde. Ein Schläger droht — wieder Asche. [cold, flatly] Bilanz: null Prozent haben geteilt.

[tense] Jetzt das Finale: Viktor — ein eiskalter Milliardär mit zwanzig Milliarden Vermögen. Gegen den zwanzigjährigen Studenten Jonas. Kontostand: null Dollar. [arrogant] Viktor grinst: Ich brauch die Milliarde nicht. Ich drücke ROT — nur um dich brechen zu sehen.

[urgent] Noch eine Minute. Jonas sagt kein Wort. Er packt seinen Metallstuhl — und ZERTRÜMMERT seinen eigenen grünen Teilen-Knopf!

[intense] Funken sprühen. Jonas drückt ROT — sofort eingeloggt! [panicked] Viktor brüllt: Bist du wahnsinnig?! [calm, sharp] Jonas zeigt auf die Regel-Wand: Er besitzt null Dollar — sein Risiko ist NULL. Drückt Viktor ROT, verliert er zwanzig Milliarden!

[cold, arrogant] Doch plötzlich lacht Viktor eiskalt: Netter Trick, Kleiner — aber mein Vermögen läuft auf meine FRAU. Auf MEINEM Namen stehen null Dollar! [tense] Das Publikum erstarrt. Beide riskieren nichts — die Milliarde wird verbrennen!

[calm, sharp] Noch zehn Sekunden. Rotes Alarmlicht. Jonas lächelt und zeigt in die Kamera: Diese Show läuft LIVE — und das Finanzamt schaut zu! [panicked] Viktors Gesicht wird kreidebleich. Drei… zwei… eins… [pause] [excited] In Panik hämmert der Milliardär auf GRÜN! Die Arena explodiert in goldenem Licht: Jonas holt eine MILLIARDE Dollar! [curious, intense] Von null auf eine Milliarde Dollar. Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Vor dir liegt eine MILLIARDE Dollar – doch sie gehört dir nur beim brutalsten Spiel der Welt: TEILEN oder STEHLEN. Zwei Fremde, 3 Minuten Zeit. Das Geld: in einem Glaswürfel.

Die Regeln sind brutal. Beide drücken GRÜN – jeder kriegt 500 Millionen. Nur einer drückt ROT – er stiehlt ALLES. Drücken BEIDE ROT, verbrennt ein Flammenwerfer das Geld… und beide verlieren ihr KOMPLETTES eigenes Vermögen. Teilen danach ist streng verboten.

Die Gier siegt jedes Mal. Paar 1 weint – Doppel-Rot, alles brennt. Paar 2 schüttelt Hände – einer verrät und stiehlt die Milliarde. Ein Schläger droht – wieder Asche. Bilanz: 0 % haben geteilt.

Jetzt das Finale: Viktor – ein eiskalter Milliardär mit 20 Milliarden Vermögen. Gegen den 20-jährigen Studenten Jonas. Kontostand: 0 Dollar. Viktor grinst: „Ich brauch die Milliarde nicht. Ich drücke ROT – nur um dich brechen zu sehen.“

Noch 1 Minute. Jonas sagt kein Wort. Er packt seinen Metallstuhl – und ZERTRÜMMERT seinen eigenen grünen Teilen-Knopf!

Funken sprühen. Jonas drückt ROT – sofort eingeloggt! Viktor brüllt: „Bist du wahnsinnig?!“ Jonas zeigt auf die Regel-Wand: Er besitzt 0 Dollar – sein Risiko ist NULL. Drückt Viktor ROT, verliert er 20 Milliarden!

Doch plötzlich lacht Viktor eiskalt: „Netter Trick, Kleiner – aber mein Vermögen läuft auf meine FRAU. Auf MEINEM Namen stehen 0 Dollar!“ Das Publikum erstarrt. Beide riskieren nichts – die Milliarde wird verbrennen!

Noch 10 Sekunden. Rotes Alarmlicht. Jonas lächelt und zeigt in die Kamera: „Diese Show läuft LIVE – und das Finanzamt schaut zu!“ Viktors Gesicht wird kreidebleich. 3… 2… 1… In Panik hämmert der Milliardär auf GRÜN! Die Arena explodiert in goldenem Licht: Jonas holt 1 MILLIARDE Dollar! Von 0 auf 1 MILLIARDE Dollar. Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!
```
