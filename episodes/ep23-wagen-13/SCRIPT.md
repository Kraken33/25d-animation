# Episode 23 — „Steig NIE in den leeren ICE-Wagen 13!“ (`ep23-wagen-13`)

- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer `~97.5 s` *(strikt `> 60 s` für TikTok Creator Rewards DE)*
- **Narrative Mechanism:** `pov-survival-rule-thriller` + `false-savior-clue` + `binary-choice-ending` *(Winner of 3-agent writers' room & blind critic evaluation: 70/80)*
- **POV:** `2nd-person Du` (Jonas, Platz 42)
- **Ending Engine:** `moral-dilemma` (`A: Mit Weber raus` vs. `B: Bei Clara bleiben`)

---

## 1. Story Blueprint

- **Bookend Pair (`Opening ↔ Closing`):**
  - *Opening:* `Die Glastür knallt zu. Rot blinkt auf: GESPERRT. Zuguhr: 02:14.`
  - *Closing:* `Ihr Tablet zeigt: 02:14. Die Zuguhr: 02:19. Was tust du?`
- **Antagonist / Rival Rationality Check:**
  - Entities outside `Wagen 13` cannot override the cabin's magnetic bolt from the vestibule without a valid `Dienstkarte`, and rely on spoken audio to clone human voices. They lure passengers into speaking, opening the bolt, or stepping through on a decoupling scare.
- **Foreshadowing–Payoff Contract (`CFPG`):**
  | Clue ID | Planted Beat | Surface Reading | True Meaning | Payoff Beat |
  |---|---|---|---|---|
  | `C1` | `s02 (2.4 s)` | Cabin clock reads `02:14` when door locks | Reference timestamp of tunnel entry | `s16 (02:15)`, `s20 (02:16)`, `s37 (02:19)` |
  | `C2` | `s12–s14 (28–36 s)` | Herr Brandt knocks `Klopf. Klopf. Rumms.` + phone `02:14` | Mimics freeze devices at `02:14` & repeat signature knock | `s35–s36` — Weber knocks same rhythm + tablet `02:14` |
  | `C3` | `s08–s10 (17–25 s)` | Felix yells aloud, own voice echoes outside | Spoken voice feeds mimic cloning | `s22` — Felix vanishes leaving only red backpack |
  | `C4` | `s25 (60 s)` | Lock guarantees closure without real `Dienstkarte` | Gives green card genuine credibility | `s31–s33` — Weber unlocks door with real green card + sparks = true 50/50 |

---

## 2. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

> Recommended settings: `eleven_v4` (`stability: 0.38`, `similarity_boost: 0.75`). Applies the 3 blind-critic polish fixes (`Nacht-I-C-E` phonetic pronunciation, updated Rule 3, updated Rule 5).

```text
[urgent] Die Glastür knallt zu. Rot blinkt auf: GESPERRT. Zuguhr: zwei Uhr vierzehn.

[tense] Dein letzter Nacht-I-C-E rast ins Dunkel. Dein Handy brummt: Nachtzug-Chat von Platz einundvierzig.

[whispers] Regel eins: Sprich kein Wort laut. Gegenüber sitzt Clara. Stumm zeigt sie die Türkamera auf ihrem Tablet. [panicked] Hinter dir ruft Felix: Hallo? Hört uns jemand? [tense] Das Licht zuckt rot. Drei Sekunden später antwortet Felix’ eigene Stimme von draußen: [cold, eerie] Hallo? Hört uns jemand?

[urgent] Regel zwei: Schau draußen nie ins Gesicht, nur auf die Uhr. Stroboskoplicht. Herr Brandt hämmert ans Glas. Klopf. Klopf. Rumms. [panicked] Hilfe! Es brennt! [tense] Du starrst stur auf sein Display: zwei Uhr vierzehn. Über ihm springt die Zuguhr auf zwei Uhr fünfzehn.

[serious] Regel drei: Zähl die Menschen. Fehlt einer, bleib weg vom Fenster — halt den Riegel fest! Du, Clara, Felix — drei. [pause] Eine Sekunde stockdunkel. [sharp] Licht an. Zuguhr: zwei Uhr sechzehn. Nur noch zwei. [quietly, stunned] Auf Felix’ Sitz liegt bloß noch sein roter Rucksack. Clara presst die Lippen zusammen.

[urgent] Regel vier: Verlier den roten Türriegel nie aus den Augen. Ohne echte Dienstkarte bleibt er zu. Die Klinke ruckelt wild. Das Schloss flackert gelb. Clara stürzt vor und reißt den Bolzen hoch. Klick. Wieder rot.

[tense] Regel fünf: Zählt jemand bis null, prüf die Uhr, bevor du gehst! [relieved] Piep! Eine grüne Karte entriegelt die Glastür. Eine echte Karte! [urgent] Weber ruft: Raus! Abkopplung in zehn Sekunden! Funken sprühen. [chilling, quietly] Klopf. Klopf. Rumms. Derselbe Takt. Ihr Tablet zeigt: zwei Uhr vierzehn. [tense] Die Zuguhr: zwei Uhr neunzehn.

[urgent] Was tust du? A: Mit Weber raus, bevor Wagen dreizehn abkoppelt. Oder B: Bei Clara bleiben, weil Webers Uhr steht.
```

---

## 3. Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 · Die Falle & Regel 1 (`0.00–25.20 s`):**
  - `Die Glastür knallt zu. Rot blinkt auf: GESPERRT.`
  - `Zuguhr: 02:14.` `[SUB: TOP]`
  - `Dein letzter Nacht-ICE rast ins Dunkel.`
  - `Dein Handy brummt: Nachtzug-Chat von Platz 41.` `[SUB: TOP]`
  - `Regel 1: Sprich kein Wort laut.` `[SUB: TOP]`
  - `Gegenüber sitzt Clara.`
  - `Stumm zeigt sie die Türkamera auf ihrem Tablet.` `[SUB: TOP]`
  - `Hinter dir ruft Felix panisch: „Hallo? Hört uns jemand?“`
  - `Das Licht zuckt rot.`
  - `3 Sekunden später antwortet Felix’ eigene Stimme von draußen: „Hallo? Hört uns jemand?“`
- **Act 2 · Regel 2: Die Uhr & Der Takt (`25.20–42.00 s`):**
  - `Regel 2: Schau draußen nie ins Gesicht, nur auf die Uhr.` `[SUB: TOP]`
  - `Stroboskoplicht. Herr Brandt hämmert ans Glas. Klopf. Klopf. Rumms.`
  - `„Hilfe! Es brennt!“`
  - `Du starrst stur auf sein Display: 02:14.` `[SUB: TOP]`
  - `Über ihm springt die Zuguhr`
  - `auf 02:15.` `[SUB: TOP]`
- **Act 3 · Regel 3: Einer fehlt! (`42.00–57.20 s`):**
  - `Regel 3: Zähl die Menschen. Fehlt einer, bleib weg vom Fenster – halt den Riegel fest!` `[SUB: TOP]`
  - `Du, Clara, Felix – 3.`
  - `Eine Sekunde stockdunkel.`
  - `Licht an. Zuguhr: 02:16.` `[SUB: TOP]`
  - `Nur noch 2.`
  - `Auf Felix’ Sitz liegt bloß noch sein roter Rucksack.`
  - `Clara presst die Lippen zusammen.`
- **Act 4 · Regel 4: Der rote Riegel (`57.20–71.20 s`):**
  - `Regel 4: Verlier den roten Türriegel nie aus den Augen.` `[SUB: TOP]`
  - `Ohne echte Dienstkarte bleibt er zu.`
  - `Die Klinke ruckelt wild.`
  - `Das Schloss flackert gelb.`
  - `Clara stürzt vor und reißt den Bolzen hoch.`
  - `Klick. Wieder rot.`
- **Act 5 · Regel 5: Der falsche Retter & Das Dilemma (`71.20–97.50 s`):**
  - `Regel 5: Zählt jemand bis null, prüf die Uhr, bevor du gehst!` `[SUB: TOP]`
  - `Piep! Eine grüne Karte entriegelt die Glastür.`
  - `Eine echte Karte!`
  - `Weber ruft: „Raus! Abkopplung in 10 Sekunden!“`
  - `Funken sprühen.`
  - `Klopf. Klopf. Rumms. Derselbe Takt.`
  - `Ihr Tablet zeigt: 02:14.` `[SUB: TOP]`
  - `Die Zuguhr: 02:19.` `[SUB: TOP]`
  - `Was tust du?`
  - `A: Mit Weber raus, bevor Wagen 13 abkoppelt.`
  - `Oder B: Bei Clara bleiben, weil Webers Uhr steht.`
