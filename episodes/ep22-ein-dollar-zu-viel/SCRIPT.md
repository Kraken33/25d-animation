# Episode 22 — „Ein Dollar zu viel“ (`ep22-ein-dollar-zu-viel`)

- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer `~76–82 s` *(strikt `> 60 s` für TikTok Creator Rewards DE)*
- **Narrative Mechanism:** `game-theory-escalation` + `chicken-game-ultimatum` *(Adaptiert von `@Кадр 404` `ijPp5gPBS2M` — 10 Fremde, 3 Minuten, `$1.000.000`-Limit, Terminal-Lock + `$1`-Erpressungstwist)*
- **POV:** `2nd-person Du` *(vollständig ehrlich — null versteckte Gedanken, jede Entscheidung passiert live vor dem Zuschauer)*
- **Ending Engine:** `moral-dilemma-cliffhanger` *(Comment-Magnet: „Würdest DU ihm diesen einen Dollar schenken?“)*

---

## 1. Story Blueprint (Lock Before Writing Prose)

- **Bookend Pair (`Opening ↔ Closing`):**
  - *Opening image/line:* `Ein einziger Dollar zu viel – und ihr verliert eine Million!` (Terminal `01` springt auf `$1.000.001` ROT)
  - *Closing reinterpretation/line:* `Noch drei Sekunden! Du gehst einen Dollar runter – und rettest alle. Oder du ziehst durch – und dieser Mistkerl geht mit null nach Hause. Doch mit ihm verlieren auch alle anderen! Würdest DU ihm diesen einen Dollar schenken?`
- **Antagonist / Rival Rationality Check:**
  - *Why every side's actions make 100 % sense from what THEY know:*
    - **Spieler 02 (Viktor, der Gierige):** Nutzt klassische Spieltheorie (Chicken Game). Erst erzwingt er `$500.000` und schöpft sofort Claras frei gewordene `$90.000` (`→ $590.000`) ab. Als Spieler 01 mit `$1.000.000` das ganze Spiel sprengt, knickt er scheinbar ein (`→ $100.000`), wartet aber bewusst, bis die anderen acht erleichtert ihre Terminals fest **einloggen (`🔒`)** — und setzt neun Sekunden vor Schluss den perfekten asymmetrischen Nadelstich (`+$1 → $100.001`).
    - **Spielerin 03 (Clara):** Braucht dringend genau `$10.000` für ihre Operation; sobald der Screen auf Grün `$1.000.000` springt, sperrt sie ihren Einsatz sofort erleichtert fest — weshalb sie in den letzten 3 Sekunden selbst nichts mehr ändern kann und verzweifelt nur noch dich anflehen kann!
    - **Die 7 anderen Teilnehmer:** Greifen zunächst die Nachgiebigeren an; erst dein glaubwürdiges `$1.000.000`-Veto dreht den Gruppendruck geschlossen gegen Spieler 02. Sobald Grün leuchtet, sperren sie alle ihre `$100.000` fest.
- **Foreshadowing–Payoff Contract (CFPG):**
  | Clue ID | Planted Beat | Surface Reading | True Meaning | Payoff Beat |
  |---|---|---|---|---|
  | `C1` | `Beat 1 (0.0 s)` | Hook zeigt `$1.000.001` (`+1`-Taste) als abstrakte Spielregel. | Exakt dieser eine `+1`-Tastendruck wird am Ende zur tödlichen Erpressungswaffe. | `Beat 4 (55.0 s)` |
  | `C2` | `Beat 2 (18.4 s)` | Spielerin `03` (Clara) verzichtet auf `$90.000`, weil sie genau `$10.000` für eine Operation braucht. | Zeigt erst die menschliche Not — und wird in den letzten 3 Sekunden zum schwersten moralischen Druckmittel gegen dich. | `Beat 5 (62.6 s)` |
  | `C3` | `Beat 3 (50.6 s)` | Bei Grün `$1.000.000` sperren die anderen acht erleichtert sofort ihre Terminals — nur ihr zwei bleibt noch offen. | Wirkt wie Erleichterung — macht aber den `$1`-Trick in den letzten 9 Sekunden zur ausweglosen 1-gegen-1-Falle! | `Beat 4–5 (55–76 s)` |
- **Epistemic & World-State Ledger (FACTTRACK):**
  | Beat | Physical Reality (Exact Math) | What POV Knows | What Rival (`02`) Believes | Viable Options Left |
  |---|---|---|---|---|
  | `1` | `10 × $100.000 = $1.000.000` (Limit `≤ $1.000.000`, `03:00` Timer). | Alle 10 könnten fair mit `$100.000` rausgehen. | Die anderen sind schwach und lassen sich erpressen. | Fair teilen. |
  | `2` | `#02` tippt `$500.000` (`Gesamt $1.400.000` ROT). `#03` geht auf `$10.000`, `#02` sofort auf `$590.000` (`Gesamt $1.400.000` ROT). Gruppe drängt `#01` zum Verzicht. | Gier eskaliert; Nachgeben füttert nur `#02`. | Wenn ich stur bleibe, knicken alle anderen ein. | Aufgeben (`$0`) oder totale Gegen-Eskalation. |
  | `3` | `#01` tippt `$1.000.000` (`Gesamt $2.300.000` ROT). Gruppe wendet sich gegen `#02`. `#02` geht auf `$100.000` (`$1.810.000`), dann alle auf `$100.000` (`$1.000.000` GRÜN). `#03..#10` sperren sofort fest (`🔒`). | Das Ultimatum hat funktioniert — alle gewinnen `$100.000`. | Sobald die anderen gesperrt haben, gehört das letzte Wort mir. | Uhr ablaufen lassen. |
  | `4` | `00:09`: `#02` tippt `+1` (`$100.001`). Gesamt: **`$1.000.001` ROT**. `#03..#10` sind gesperrt (`🔒`). | Nur noch DU kannst die Summe senken — keine Zeit für Druck. | Niemand opfert `$99.999` und eine OP wegen einem einzigen Dollar. | Nachgeben (`$99.999`) oder alles sprengen (`$0`). |
  | `5` | `00:03`: `#03` fleht dich an; Terminal `01` zeigt `WENN DU NACHGIBST: $99.999`. | Stolz & Gerechtigkeit gegen `$99.999` und das Schicksal von neun Menschen. | Ich habe gewonnen. | Offenes Dilemma an den Zuschauer. |

---

## 2. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

> Empfohlene Einstellungen: `eleven_v4` (`stability: 0.38`, `similarity_boost: 0.75`). Ziel: `~218` gesprochene Wörter (~76–82 s), 13 englische Audio-Tags, alle Zahlen ausgeschrieben.

```text
[urgent] Ein einziger Dollar zu viel — und ihr verliert eine Million!

[tense] Ihr seid zehn Fremde. Drei Minuten Zeit. Jeder tippt ein, wie viel er will. Kommt ihr zusammen über eine Million, bekommt niemand auch nur einen Cent.

[calm] Du schlägst vor: Jeder nimmt genau hunderttausend Dollar. Alle stimmen zu — doch ein Mann tippt fünfhunderttausend ein. [arrogant] Er grinst eiskalt: Ich gehe keinen einzigen Dollar runter.

[sad] Eine Frau gibt nach — sie will nur zehntausend. Genau so viel braucht sie für ihre Operation. [intense] Doch sofort knallt der Mann neunzigtausend drauf! Der Bildschirm bleibt tiefrot. Er weiß: Die anderen haben Angst, leer auszugehen — und werden immer weiter nachgeben.

[urgent] Plötzlich greifen die anderen nicht mehr ihn an — sie gehen aufeinander los! Sie fordern sogar, dass DU komplett verzichtest.

[intense] Also tippst du eine volle MILLION ein! [panicked] Der Mann rastet völlig aus — er brüllt, du sollst sofort runtergehen! [calm, sharp] Doch du bleibst eiskalt: Entweder jeder kriegt hunderttausend — oder NIEMAND bekommt etwas!

[urgent] Jetzt wenden sich ALLE gegen ihn. Endlich gibt er nach. [relieved] Auf dem Bildschirm: exakt eine Million Dollar! Sofort sperren die anderen acht erleichtert ihre Terminals — nur ihr zwei bleibt noch offen.

[tense] Doch neun Sekunden vor Schluss tippt er heimlich genau EINEN Dollar drauf! Der Bildschirm springt auf Rot. [cold, arrogant] Er sieht dich an und lächelt: Du lässt doch nicht alle leer ausgehen — wegen EINEM Dollar?

[panicked] Die Frau mit der Operation fleht dich unter Tränen an. [urgent] Noch drei Sekunden! Du gehst einen Dollar runter — und rettest alle. Oder du ziehst durch — und dieser Mistkerl geht mit null nach Hause. Doch mit ihm verlieren auch alle anderen! [curious, intense] Würdest DU ihm diesen einen Dollar schenken?
```

---

## 3. Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 · Die Million-Regel & der faire Vorschlag (`0–13.0 s`):**
  - `Ein einziger Dollar zu viel – und ihr verliert 1 Million!` `[SUB: TOP]`
  - `Ihr seid 10 Fremde. 3 Minuten Zeit. Jeder tippt ein, wie viel er will.`
  - `Kommt ihr zusammen über 1 Million,` `[SUB: TOP]`
  - `bekommt niemand auch nur einen Cent.`
  - `Du schlägst vor:`
  - `Jeder nimmt genau 100.000 Dollar.` `[SUB: TOP]`
  - `Alle stimmen zu –`
- **Act 2 · Gier, Operation & Gruppendruck (`13.0–34.9 s`):**
  - `doch ein Mann tippt 500.000 ein.` `[SUB: TOP]`
  - `Er grinst eiskalt: „Ich gehe keinen einzigen Dollar runter.“`
  - `Eine Frau gibt nach – sie will nur 10.000.` `[SUB: TOP]`
  - `Genau so viel braucht sie für ihre Operation.`
  - `Doch sofort knallt der Mann 90.000 drauf!` `[SUB: TOP]`
  - `Der Bildschirm bleibt tiefrot.` `[SUB: TOP]`
  - `Er weiß: Die anderen haben Angst, leer auszugehen –`
  - `und werden immer weiter nachgeben.`
  - `Plötzlich greifen die anderen nicht mehr ihn an –`
  - `sie gehen aufeinander los!`
  - `Sie fordern sogar, dass DU komplett verzichtest.`
- **Act 3 · Der Gegenangriff: Eine Million! (`34.9–51.2 s`):**
  - `Also tippst du eine volle MILLION ein!` `[SUB: TOP]`
  - `Der Mann rastet völlig aus –`
  - `er brüllt, du sollst sofort runtergehen!`
  - `Doch du bleibst eiskalt:`
  - `„Entweder jeder kriegt 100.000 –` `[SUB: TOP]`
  - `oder NIEMAND bekommt etwas!“`
  - `Jetzt wenden sich ALLE gegen ihn.`
  - `Endlich gibt er nach.`
  - `Auf dem Bildschirm: exakt 1.000.000 Dollar!` `[SUB: TOP]`
- **Act 4 · Sperre & Der Eine-Dollar-Verrat (`51.2–64.6 s`):**
  - `Sofort sperren die anderen 8 ihre Terminals – nur ihr 2 bleibt offen.`
  - `Doch 9 Sekunden vor Schluss` `[SUB: TOP]`
  - `tippt er heimlich genau EINEN Dollar drauf!` `[SUB: TOP]`
  - `Der Bildschirm springt auf Rot.` `[SUB: TOP]`
  - `Er sieht dich an und lächelt:`
  - `„Du lässt doch nicht alle leer ausgehen – wegen EINEM Dollar?“`
- **Act 5 · Drei Sekunden: Das Ultimative Dilemma (`64.6–78.0 s`):**
  - `Die Frau mit der Operation fleht dich unter Tränen an.`
  - `Noch 3 Sekunden!` `[SUB: TOP]`
  - `Du gehst 1 Dollar runter – und rettest alle.` `[SUB: TOP]`
  - `Oder du ziehst durch – und dieser Mistkerl geht mit null nach Hause.`
  - `Doch mit ihm verlieren auch alle anderen!`
  - `Würdest DU ihm diesen einen Dollar schenken?`
