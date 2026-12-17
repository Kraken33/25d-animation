# Episode 17 — „Das russische Schlafexperiment“ (`ep17-schlafexperiment`)

## Story Bible & Retention Architecture (`@lightsoutroulette` 102-Shot Full 2.5D Adaptation)

- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~215–222 s`** (~3:35–3:42, alle 102 Referenz-Shots, 9 Akte à 15–31 s).
- **Serien-Framing (Rebranded):** **`LICHT AUS ROULETTE`** — *Akte 015 // Tag 15: Das russische Schlafexperiment*. Die Eindämmungs-Kapseln im Intro zeigen 100 % eigene Kanal-Akten (Bunker-69, Der Schatten, Akte 042, Akte 015).
- **Prämisse:** *Ende der 1940er Jahre testet eine geheime sowjetische Basis ein Wachhalte-Gas an fünf politischen Gefangenen. Wer 30 Tage wach bleibt, kommt frei. Gefangener 04 ist dein kleiner Bruder Jonas — und du hast Nachtschicht an den Kammer-Mikrofonen. Du versprichst ihm: „30 Tage, dann nach Hause.“ Doch nach Tag 9 kleben sie die Fenster zu, verstummen fünf Tage lang, flehen bei der Gas-Abschaltung um mehr Gas — und am Ende offenbart Jonas unter Tränen, wer sie wirklich geworden sind, bevor er an Tag 15 auf die einzige Art entkommt, die ihm bleibt.*
- **100 % Deutsche Lokalisierung:**
  - **Du (Erzähler / Mikrofon-Wache):** Wiederkehrender Kanal-Protagonist (kurzes dunkelbraunes Haar, leichter Bartstoppel, graublauer Wollmantel & Strickpullover, große Studio-Kopfhörer, goldene Armbanduhr des Vaters).
  - **Gefangener 04 — Jonas (dein kleiner Bruder):** Kurzes braunes Haar, graue Gefangenenuniform `04`; an Tag 0 hoffnungsvoll lächelnd, an Tag 15 ausgezehrt mit tiefen dunklen Augenringen und EEG-Elektroden.
  - **Gefangener 01 (Älterer Mann):** Weißgrauer Vollbart, Halbglatze, Nummer `01` — kämpft nach dem Öffnen gegen die Soldaten und überlebt zehnmal die tödliche Morphium-Dosis, bis er stirbt.
  - **Gefangener 02 (Der Schreier):** Kurzes schwarzes Haar, Stoppelbart, Nummer `02` — rennt an Tag 9 drei Stunden schreiend von Wand zu Wand und wird im Finale vom Wissenschaftler erschossen.
  - **Gefangener 03 (Der Brillenträger):** Graues Haar, runde Brille, Schal, Nummer `03` — stirbt in der Kammer.
  - **Gefangener 05 (Der junge Blonde):** Blondes Haar, Sommersprossen, Nummer `05` — stirbt im OP, sobald sich seine Augen schließen.
  - **Der Kommandant:** Strenger Offizier in olivgrüner Uniform mit Schirmmütze und Messingschnalle.
  - **Soldaten & Wachen:** Olivgrüne Mäntel, Stahlhelme, Gasmasken, Gewehre.
  - **Ärztin & panischer Wissenschaftler:** Weiße Kittel; der Wissenschaftler zieht im Finale eine Pistole.
  - **Alle In-World-Texte auf Deutsch:** `LICHT AUS ROULETTE`, `AKTE 015 // TAG 15`, `KEIN KONTAKT MIT DEN PROBANDEN`, `SPRECHEN`, `KAMMER-MIKROFONE`, `TAG 30 / 2 / 8 / 9 / 10–14`, `O₂`, `HF`, `EEG · HIRNSTRÖME`.

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Wenn später eine ElevenLabs-Aufnahme als `episodes/ep17-schlafexperiment/voice/source_de.mp3` hinterlegt wird, wendet `tighten_voice_de.py` automatisch die Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an. Bis dahin erzeugt `build_voice.py` eine mehrstimmige deutsche Studio-Synchronisation mit exakt derselben Stimmkette.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[tense] Licht aus. Einer von ihnen ist ausgebrochen. Schauen wir mal, wer. [pause] Das russische Schlafexperiment.

[serious] Ende der neunzehnhundertvierziger Jahre testet eine geheime sowjetische Basis ein Gas, das Menschen wach hält. Fünf politischen Gefangenen wird ihre Freiheit versprochen — wenn sie dreißig Tage lang wach bleiben.

Gefangener vier ist dein kleiner Bruder Jonas. Und du arbeitest nachts an den Mikrofonen. [quietly] An der Kammertür versprichst du ihm: Dreißig Tage — dann nach Hause.

[matter-of-fact] Sie bekommen Bücher, Pritschen ohne Decken, fließendes Wasser, eine Toilette und einen Monat Trockennahrung. Die Fenster sind dreizehn Zentimeter dick und von ihrer Seite verspiegelt. Es gibt keine Kameras — nur deine Mikrofone. Die Tür verriegelt sich. Und das Gas zischt hinein.

Vier Tage lang erzählen sie sich die schlimmsten Geschichten ihres Lebens. [uneasy] Und dann werden die Geschichten dunkler. An Tag fünf werden sie paranoid — und hören auf, miteinander zu reden.

[whispers] Stattdessen flüstern sie in die Mikrofone. Jeder verrät die anderen, um dein Vertrauen zu gewinnen. [quietly] Jonas macht es auch.

[intense] An Tag neun rennt einer von ihnen drei Stunden lang schreiend von Wand zu Wand — bis nur noch ein Quietschen herauskommt. Als ein zweiter anfängt, reißen Jonas und ein anderer Mann Seiten aus den Büchern und kleben sie mit ihrem eigenen Unrat über die Fenster.

[quietly] Danach hört das Schreien auf. Und das Flüstern auch. Jede Stunde nach der Uhr deines Vaters prüfst du die Mikrofone — und hörst nichts. Also redest du dir ein, sie wären kaputt.

[tense] Doch der Sauerstoffmesser sagt: Alle fünf leben — und atmen wie Männer bei schwerer Arbeit. Fünf Tage lang.

An Tag vierzehn hältst du es nicht länger aus. Du drückst die Gegensprechanlage. [urgent] Du befiehlst ihnen, sich flach auf den Boden zu legen, sonst wird geschossen — und dass einer von ihnen frei kommt, wenn sie gehorchen.

[whispers] Behaltet eure Freiheit. Wir wollen sie nicht mehr. [quietly, stunned] Es ist Jonas' Stimme. Und er klingt vollkommen ruhig.

[tense] Um Mitternacht an Tag fünfzehn spülen sie das Gas heraus — und drei Stimmen fangen an zu betteln. [panicked] NEIN! Macht es wieder an! Bitte, macht das Gas wieder an!

[intense] Soldaten gehen hinein. Durch deine Kopfhörer hörst du sie schreien. Du gehst hinterher.

[uneasy] Zehn Zentimeter Wasser stehen auf dem Boden — und niemand findet je heraus, was sonst noch darin schwimmt. Nichts vom Essen seit Tag fünf wurde angerührt. Ein Gefangener ist tot — und du zwingst dich, nicht hinzusehen.

Die anderen vier leben. Jonas ist unter ihnen. [quietly] Du umarmst ihn. Und er umarmt dich nicht zurück.

[intense] Sie kämpfen darum, drinnen zu bleiben — und ein Soldat kommt nie wieder heraus. Ein Gefangener bekommt zehnmal die Morphium-Dosis, die einen Mann umhaut — und kämpft weiter, bis er stirbt. Ein anderer kommt in den Operationssaal — und in dem Moment, in dem sich seine Augen schließen, bleibt sein Herz stehen.

[serious] Eine Ärztin fragt die letzten beiden, warum sie das Gas wollen. Beide geben dieselbe Antwort: [whispers] Ich muss wach bleiben.

Der Kommandant sollte es hier beenden. Doch er sieht vor sich eine Armee, die niemals schläft. [cold, matter-of-fact] Schließt sie wieder ans Gas an.

[tense] Sie schnallen Jonas fest und verkabeln seinen Kopf, um sein Gehirn zu messen. Er summt — laut und ohne Pause — um wach zu bleiben. Meistens sieht sein Gehirn normal aus. Doch alle paar Minuten wird die Linie flach — als wäre niemand da.

Dann befiehlt der Kommandant, die Kammer zu versiegeln — mit ihnen darin. Zusammen mit drei Mitarbeitern. Und du bist einer von ihnen.

[panicked] Ein Wissenschaftler zieht eine Pistole und schießt zweimal! Der Kommandant fällt — und dann der Mann, der geschrien hat. Er richtet die Waffe auf Jonas und brüllt: WAS bist du?!

[urgent] Du trittst vor den Lauf.

[chilling, quietly] Erinnerst du dich nicht? Wir sind ihr. Der Wahnsinn, vor dem ihr euch jede Nacht in euren Betten versteckt.

[long pause] [quietly] Zum ersten Mal seit fünfzehn Tagen hört Jonas auf zu kämpfen. Sein Kopf sinkt ins Kissen. Und seine Augen schließen sich.

Für eine Sekunde zeigt der Monitor Tiefschlaf. Dann wird die Linie flach — und sein Herz bleibt stehen.

[whispers] So — beinahe — frei.

[quietly] Du hast Jonas versprochen, nach dreißig Tagen kommt er nach Hause. An Tag fünfzehn kam er raus — auf die einzige Art, die ihm blieb.
```

---

## Clean Subtitle Reference (9 Akte · 102 Shots)

### Act 1 (`#01–#14` · Roulette-Intro, Basis & Versprechen)
- `#01–#05`: `Licht aus. Einer von ihnen ist ausgebrochen.` / `Schauen wir mal, wer…` / `Das russische Schlafexperiment.`
- `#06–#07`: `Ende der 1940er Jahre testet eine geheime sowjetische Basis` / `ein Gas, das Menschen wach hält.`
- `#08–#09`: `Fünf politischen Gefangenen wird ihre Freiheit versprochen –` / `wenn sie 30 Tage lang wach bleiben.`
- `#10–#11`: `Gefangener 4 ist dein kleiner Bruder Jonas.` / `Und du arbeitest nachts an den Mikrofonen.`
- `#12–#14`: `An der Kammertür versprichst du ihm:` / `30 Tage –` / `dann nach Hause.`

### Act 2 (`#15–#25` · Kammer, Gas & Paranoia)
- `#15`: `Sie bekommen Bücher, Pritschen ohne Decken, fließendes Wasser, eine Toilette und einen Monat Trockennahrung.` / `Die Fenster sind 13 Zentimeter dick und von ihrer Seite verspiegelt. Es gibt keine Kameras –`
- `#16`: `nur deine Mikrofone.`
- `#17`: `Die Tür verriegelt sich. Und das Gas zischt hinein.`
- `#18–#20`: `Vier Tage lang erzählen sie sich die schlimmsten Geschichten ihres Lebens.`
- `#21`: `Und dann werden die Geschichten dunkler. An Tag 5 werden sie paranoid – und hören auf, miteinander zu reden.`
- `#22–#25`: `Stattdessen flüstern sie in die Mikrofone.` / `Jeder verrät die anderen,` / `um dein Vertrauen zu gewinnen.` / `Jonas macht es auch.`

### Act 3 (`#26–#37` · Tag 9 Wahnsinn, Stille & Sauerstoffmesser)
- `#26–#29`: `An Tag 9` / `rennt einer von ihnen drei Stunden lang schreiend von Wand zu Wand –` / `bis nur noch ein Quietschen herauskommt.` / `Als ein zweiter anfängt,`
- `#30`: `reißen Jonas und ein anderer Mann Seiten aus den Büchern und kleben sie mit ihrem eigenen Unrat über die Fenster.`
- `#31–#32`: `Danach hört das Schreien auf.` / `Und das Flüstern auch.`
- `#33–#35`: `Jede Stunde nach der Uhr deines Vaters` / `prüfst du die Mikrofone und hörst nichts.` / `Also redest du dir ein, sie wären kaputt.`
- `#36–#37`: `Doch der Sauerstoffmesser sagt: Alle fünf leben –` / `und atmen wie Männer bei schwerer Arbeit.`

### Act 4 (`#38–#49` · Tag 14 Gegensprechanlage & Gas-Spülung)
- `#38`: `Fünf Tage lang.`
- `#39–#41`: `An Tag 14` / `hältst du es nicht länger aus.` / `Du drückst die Gegensprechanlage.`
- `#42–#43`: `Du befiehlst ihnen, sich flach auf den Boden zu legen, sonst wird geschossen –` / `und dass einer von ihnen frei kommt, wenn sie gehorchen.`
- `#44–#45`: `„Behaltet eure Freiheit.` / `Wir wollen sie nicht mehr.“`
- `#46–#47`: `Es ist Jonas’ Stimme.` / `Und er klingt vollkommen ruhig.`
- `#48–#49`: `Um Mitternacht an Tag 15` / `spülen sie das Gas heraus –`

### Act 5 (`#50–#62` · Öffnung der Kammer)
- `#50–#53`: `und drei Stimmen fangen an zu betteln.` / `„NEIN!` / `Macht es wieder an!` / `Bitte, macht das Gas wieder an!“`
- `#54–#56`: `Soldaten gehen hinein.` / `Durch deine Kopfhörer hörst du sie schreien.` / `Du gehst hinterher.`
- `#57`: `Zehn Zentimeter Wasser stehen auf dem Boden – und niemand findet je heraus, was sonst noch darin schwimmt. Nichts vom Essen seit Tag 5 wurde angerührt. Ein Gefangener ist tot – und du zwingst dich, nicht hinzusehen.`
- `#58–#60`: `Die anderen vier leben.` / `Jonas ist unter ihnen.` / `Du umarmst ihn – und er umarmt dich nicht zurück.`
- `#61–#62`: `Sie kämpfen darum, drinnen zu bleiben –` / `und ein Soldat kommt nie wieder heraus.`

### Act 6 (`#63–#74` · Krankenstation & Wahnsinn des Kommandanten)
- `#63–#64`: `Ein Gefangener bekommt zehnmal die Morphium-Dosis, die einen Mann umhaut –` / `und kämpft weiter, bis er stirbt.`
- `#65–#68`: `Ein anderer kommt` / `in den Operationssaal –` / `und in dem Moment, in dem sich seine Augen schließen,` / `bleibt sein Herz stehen.`
- `#69–#71`: `Eine Ärztin fragt die letzten beiden, warum sie das Gas wollen.` / `Beide geben dieselbe Antwort:` / `„Ich muss wach bleiben.“`
- `#72–#74`: `Der Kommandant sollte es hier beenden.` / `Doch er sieht vor sich eine Armee, die niemals schläft.` / `„Schließt sie wieder ans Gas an.“`

### Act 7 (`#75–#82` · EEG & Versiegelung)
- `#75–#76`: `Sie schnallen Jonas fest` / `und verkabeln seinen Kopf, um sein Gehirn zu messen.`
- `#77`: `Er summt – laut und ohne Pause – um wach zu bleiben.`
- `#78–#79`: `Meistens sieht sein Gehirn normal aus. Doch alle paar Minuten wird die Linie flach –` / `als wäre niemand da.`
- `#80–#82`: `Dann befiehlt der Kommandant, die Kammer zu versiegeln – mit ihnen darin.` / `Zusammen mit drei Mitarbeitern.` / `Und du bist einer von ihnen.`

### Act 8 (`#83–#93` · Schüsse & „Was bist du?“)
- `#83–#84`: `Ein Wissenschaftler zieht eine Pistole` / `und schießt zweimal!`
- `#85–#86`: `Der Kommandant fällt –` / `und dann der Mann, der geschrien hat.`
- `#87–#88`: `Er richtet die Waffe auf Jonas und brüllt:` / `„WAS bist du?!“`
- `#89–#90`: `Du trittst vor` / `den Lauf.`
- `#91–#93`: `„Erinnerst du dich nicht?` / `Wir sind ihr. Der Wahnsinn, vor dem ihr euch` / `jede Nacht in euren Betten versteckt.“`

### Act 9 (`#94–#102` · Tiefschlaf & Ausbruch)
- `#94–#96`: `Zum ersten Mal seit 15 Tagen hört Jonas auf zu kämpfen.` / `Sein Kopf sinkt ins Kissen.` / `Und seine Augen schließen sich.`
- `#97–#98`: `Für eine Sekunde zeigt der Monitor Tiefschlaf. Dann wird die Linie flach –` / `und sein Herz bleibt stehen.`
- `#99`: `„So… beinahe… frei.“`
- `#100–#102`: `Du hast Jonas versprochen, nach 30 Tagen kommt er nach Hause.` / `An Tag 15` / `kam er raus – auf die einzige Art, die ihm blieb.`
