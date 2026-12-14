# Episode 11 — „Die tödlichste Auktion der Welt: 1 Milliarde ab 1 Dollar“ (`ep11-toedliche-auktion` · 1-Milliarde-Serie #03)

## Story Bible & Retention Architecture (`1-Milliarde-Serie` · Gold-Mahagoni Auktionssaal)

- **Serien-DNA + Visueller Bruch gegen Profil-Müdigkeit:** Gleicher starker `$1.000.000.000`-Money-Hook in `0–3 s`, aber komplett **neue Welt** (dunkler **Gold- & Mahagoni-VIP-Auktionssaal**, Bieterschilder, goldener Tresor-Glaskasten, Auktionshammer statt blauer TV-Arena & Flammenwerfer).
- **Arbeitstitel:** `Vor dir liegt 1 MILLIARDE Dollar — Startgebot: 1 DOLLAR! 😱💰`
- **Double-Twist-Architektur (exaktes `ep05`-Erfolgsskelett):**
  - **Hook (`0:00–0:18`):** `$1.000.000.000` auf der Auktion ab **`$1`** — aber **Platz 2 muss sein Gebot AUCH zahlen und kriegt NICHTS**. Absprachen streng verboten.
  - **Eskalation (`0:18–0:40`):** 50 Superreiche bieten sich hoch (`$1 → $10 Mio → $200 Mio → $500 Mio`). Alle steigen aus Angst vor Platz 2 aus — nur zwei Erzfeinde bleiben: **Markus (`$15 Mrd`)** und **Heinrich (`$12 Mrd`)**. Bei `$900 Mio` gegen `$999 Mio` erstarrt der Saal.
  - **Twist 1 / Mid-Re-Hook (`0:40–0:58`):** Bei `3… 2…` brüllt Heinrich **`$1.000.000.001`**! Saubere 5-Sekunden-Mathegrafik: Aufhören = **`-$900 Mio`**, gewinnen = **`-$1`**! Sofort sitzt Markus in derselben Falle (`-$999 Mio` vs. `-$100 Mio`).
  - **Sпиrale (`0:58–1:16`):** Panik-Eskalation bis **`$5,0 Milliarden`** gegen **`$4,9 Milliarden`** — Heinrichs Kreditlimit blinkt rot (`LIMIT ERREICHT`) → Hammerschlag **`VERKAUFT!`**. Markus verliert netto `$4,0 Mrd`, Heinrich `$4,9 Mrd`.
  - **Twist 2 / Finaler Knockout (`1:16–1:38`):** Der ruhige 20-jährige Veranstalter (Lukas) öffnet den Glaskasten, dreht einen `$100`-Schein in die Kamera — roter Stempel **`SPIELGELD`**! *„Heute Morgen hatte ich NULL Dollar. Eure echte Milliarde zieh ich einfach von den fünf Milliarden ab.“* Bilanz: **`+$8.900.000.000`** Reingewinn aus `$0`!
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~97–102 s`** (strikt `> 60 s` für TikTok Creator Rewards DE).
- **Comment-Magnet CTA:** *„Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!“*

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(Steuerung über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Der Hook beginnt sofort mit `[urgent]` ab `0.00 s`. Nach der Generierung als `episodes/ep11-toedliche-auktion/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Vor dir liegt eine MILLIARDE Dollar — und du kannst sie für EINEN Dollar holen, verlierst aber fast sicher ALLES. [tense] Fünfzig der gierigsten Milliardäre eingesperrt. Die einzige Regel: Auch der Zweite zahlt sein Gebot.

[intense] Fünfzig Superreiche lachen — jeder will die anderen mit Geld erschrecken. Die Gebote explodieren: zehn Millionen… zweihundert… fünfhundert! Aus Angst vor Platz zwei steigen alle aus.

[tense] Nur zwei Erzfeinde bleiben: Milliardär Markus gegen Ölmagnat Heinrich. [arrogant] Markus grinst: Achthundert Millionen. Heinrich kontert: Neunhundert! [urgent] Markus zischt: Neunhundertneunundneunzig Millionen! Der Saal erstarrt. Mehr als eine Milliarde zu bieten wäre Wahnsinn.

[tense] Der Hammer hebt sich: Drei… zwei… [urgent] Da brüllt Heinrich: EINE MILLIARDE — UND EIN DOLLAR!

[puzzled] Alle starren ihn geschockt an. [calm, sharp] Doch schau auf die Mathe! Steigt Heinrich bei neunhundert Millionen aus, verliert er neunhundert Millionen für NICHTS. Gewinnt er für eine Milliarde und einen Dollar, kriegt er die Milliarde zurück — und verliert nur EINEN Dollar!

[tense] Sofort schnappt die Falle für Markus zu. Aufhören kostet ihn neunhundertneunundneunzig Millionen. Bietet er eins Komma eins Milliarden, verliert er nur hundert Millionen.

[panicked] Die Todesspirale beginnt! Keiner kämpft mehr um Gewinn — nur noch um weniger Verlust. Eins Komma fünf Milliarden! Drei! Vier Komma neun! Markus brüllt heiser: FÜNF MILLIARDEN!

[intense] Heinrich greift zum Schild — sein Display blinkt rot: Kreditlimit erreicht! [pause] VERKAUFT!

[somber] Totenstille. Markus zahlt fünf Milliarden für eine — vier Milliarden Verlust. Heinrich zahlt vier Komma neun Milliarden — für NICHTS.

[curious] Beide starren auf den zwanzigjährigen Veranstalter. Ruhig öffnet er den Glaskasten, zieht einen Schein heraus und dreht ihn um. [calm, sharp] Roter Stempel: SPIELGELD!

[amused] Er lächelt: Heute Morgen hatte ich NULL Dollar. Ihre echte Milliarde ziehe ich einfach von den fünf Milliarden ab, die Sie mir schulden.

[excited] Acht Komma neun Milliarden Reingewinn in zehn Minuten — ohne einen Cent Einsatz! [curious, intense] Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Vor dir liegt eine MILLIARDE Dollar – und du kannst sie für 1 DOLLAR holen, verlierst aber fast sicher ALLES. 50 der gierigsten Milliardäre eingesperrt. Die einzige Regel: Auch der ZWEITE zahlt sein Gebot.

50 Superreiche lachen – jeder will die anderen mit Geld erschrecken. Die Gebote explodieren: 10 Millionen… 200… 500! Aus Angst vor Platz 2 steigen alle aus.

Nur 2 Erzfeinde bleiben: Milliardär Markus gegen Ölmagnat Heinrich. Markus grinst: „800 Millionen.“ Heinrich kontert: „900!“ Markus zischt: „999 Millionen!“ Der Saal erstarrt. Mehr als 1 Milliarde zu bieten wäre Wahnsinn.

Der Hammer hebt sich: 3… 2… Da brüllt Heinrich: „1 MILLIARDE – UND 1 DOLLAR!“

Alle starren ihn geschockt an. Doch schau auf die Mathe! Steigt Heinrich bei 900 Millionen aus, verliert er 900 Millionen für NICHTS. Gewinnt er für 1 Milliarde und 1 Dollar, kriegt er die Milliarde zurück – und verliert nur 1 DOLLAR!

Sofort schnappt die Falle für Markus zu. Aufhören kostet ihn 999 Millionen. Bietet er 1,1 Milliarden, verliert er nur 100 Millionen.

Die Todesspirale beginnt! Keiner kämpft mehr um Gewinn – nur noch um weniger Verlust. 1,5 Milliarden! 3! 4,9! Markus brüllt heiser: „5 MILLIARDEN!“

Heinrich greift zum Schild – sein Display blinkt rot: KREDITLIMIT ERREICHT! VERKAUFT!

Totenstille. Markus zahlt 5 Milliarden für 1 – 4 Milliarden Verlust. Heinrich zahlt 4,9 Milliarden – für NICHTS.

Beide starren auf den 20-jährigen Veranstalter. Ruhig öffnet er den Glaskasten, zieht einen Schein heraus und dreht ihn um. Roter Stempel: SPIELGELD!

Er lächelt: „Heute Morgen hatte ich 0 DOLLAR. Ihre echte Milliarde ziehe ich einfach von den 5 Milliarden ab, die Sie mir schulden.“

8,9 MILLIARDEN Reingewinn in 10 Minuten – ohne einen Cent Einsatz! Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!
```

---

## 3D-Displays & Visuelle Infografik-Anker im Bild (Deutsch)

- **Act 1 (`0–18 s`):** Goldener Glaskasten `$1.000.000.000` + Badge `AUKTION #03 · STARTGEBOT: $1` → Regel-Tafel `1. PLATZ: +$1 MRD ✅` · `2. PLATZ: ZAHLT GEBOT & KRIEGT $0 ❌` · `ABSPRACHEN VERBOTEN`
- **Act 2 (`18–40 s`):** Live-Biet-Ticker `$1 → $10 MIO → $200 MIO → $500 MIO` → Duell-Tafel `MARKUS ($15 MRD) vs. HEINRICH ($12 MRD)` → `$800 MIO → $900 MIO → $999 MIO`
- **Act 3 (`40–58 s`):** Hammer-Countdown `3… 2…` → Gold-Schock `$1.000.000.001!` → 2-Spalten-Mathe-Board (`HEINRICH: AUFHÖREN = -$900 MIO ❌ vs. BIETEN = -$1 ✅` → `MARKUS: AUFHÖREN = -$999 MIO ❌ vs. $1,1 MRD = -$100 MIO ✅`)
- **Act 4 (`58–76 s`):** Roter Alarm-Ticker `$1,5 MRD → $2,5 MRD → $4,0 MRD → $4,9 MRD → $5,0 MRD` → Heinrich-Tablet rot `KREDITLIMIT ERREICHT ❌` → Hammer-Slam `VERKAUFT!` → Verlust-Bilanz `MARKUS: -$4,0 MRD | HEINRICH: -$4,9 MRD`
- **Act 5 (`76–101 s`):** Makro-`$100`-Schein dreht um → roter Stempel `SPIELGELD` → Veranstalter-Konto `$0 → +$8.900.000.000` (Gold-Explosion) → Comment-CTA Banner `💰 WAS KAUFST DU ALS ERSTES? / 👇 SCHREIB ES IN DIE KOMMENTARE`
