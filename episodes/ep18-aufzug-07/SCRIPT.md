# Episode 18 — „Aufzug 07: Übergewicht“ (`ep18-aufzug-07`)

## 1. Story Bible & 3-Part Trilogy Architecture (`AUFZUG 07` · Teil 1/3 — 100 % Standalone)

- **Serien-Position:** **Episode 1 (MAIN — Gegenwart / Opfer-POV)** der verbundenen, 100 % eigenständigen Trilogie **`AUFZUG 07`** (*Ep 1 Main → Ep 2 Sequel „Etage -1: 9 Menschen, 8 Stühle“ → Ep 3 Prequel „10 Millionen für eine Falle“*).
- **Kein „Teil 1 / Teil 2“-Gift im Titel:** 100 % kalt-zuschauer-tauglicher Standalone-Thriller nach der exakten 8,05-Mio.-Formel von `@Кадры404` (`Oh-ChyvMdpI`): sofortiges Zahlen-Paradoxon (`0–3 s`), scheiternder logischer Plan (`15–38 s`), mathematische Mittel-Anomalie (`38–55 s`), Verrat + Sturz (`55–76 s`), sensorischer Farb-Schock + Welt-Umkehr (`76–96 s`) und 7-sekündige Lore-Tür (`96–104 s`) zur Abo-Konversion.
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~100–106 s`** (~256 gesprochene Wörter, strikt `> 60 s` für TikTok Creator Rewards DE + im `100–111 s` Watch-Time-Sweetspot).
- **Perspektive:** `Du`-Form (2. Person POV, wie `#01 Oh-ChyvMdpI`).
- **Stil & Figuren:** **2D Bezier-Charaktere (`modernChar.ts`)** mit klaren asymmetrischen Konturen und warmem 2.5D-Klaus-Lighting (bewusste Rückkehr zum charmanten 2D-Kanal-Rig!).

### 3-Part Continuity & Chekhov-Fährten (Frame-genau für Ep 2 & Ep 3 gesperrt)
1. **Messingschild `AUFZUG 07 · MAX. 600 KG`** über der Kabinentür — wiederkehrendes Serien-Erkennungszeichen in allen 3 Episoden.
2. **Unmarkierte schwarze Schlüsselkarte** (Ep 3 Prequel-Seed): In Akt 2 (`s10`, beim Abwerfen des Rucksacks) blitzt eine halbe Ecke einer mattschwarzen Magnetkarte aus der rechten Hoodie-Tasche unseres Helden — im ersten Durchlauf unauffällig, in Ep 3 der große Aha-Moment (*er selbst hat den Aufzug gebaut!*).
3. **Clara (junge Frau im Petrol-Pullover) & Herr Weber (älterer Mann mit Gehstock):** Die einzigen beiden Passagiere, die in Akt 4 (`s34`) beim Blick durch das Bodengitter erschrocken innehalten — genau sie sind das Protagonisten-Duo von **Episode 2 (Sequel: `ETAGE -1`)**!
4. **Beobachtungsmappe `TEST 07 · PHASE 1` & grüne Anzeige `599 KG — DANKE` → `ETAGE -1`:** Direkter visueller Übergang in **Episode 2** (und perfekter Aufhänger für den YouTube-Shorts-*Related-Video*-Link + angepinnten Kommentar).

---

## 2. 2D-Bezier-Cast (`src/episodes/ep18-aufzug-07/cast.ts` · `modernChar.ts`)

| Figur | Rolle | 2D-Bezier-Design (`ModernCharConfig`) | Kontinuität |
|---|---|---|---|
| **Du (Lukas)** | Wiederkehrender Kanal-Protagonist | Spiky dunkelbraunes Haar (`#3a2419`, `spiky_crown`), dezente Kinnstoppeln (`light`), **Ocker-Zip-Hoodie (`#d89226`)** + Crossbody-Rucksack, schwarze Schlüsselkarte in Tasche | Kanal-Avatar & Held in Ep 1 & Ep 3 |
| **Clara** | Junge Frau im Aufzug (hält inne) | Kastanienbrauner Bob (`#5b2c1d`, `bob`), Petrol-Pullover (`#1d7c86`), warmer Blick | **Hauptfigur von Ep 2** |
| **Herr Weber** | Älterer Mann (drückt Notruf) | Silbergraues Haar (`#c8ccd4`, `side_part`), runde Brille, warmbrauner Cardigan (`#6b4e3d`), Holz-Gehstock | **Überlebender Partner in Ep 2** |
| **Herr Brandt** | Lauter Mann im Anzug (treibt Menge an) | Dunkelgraues gekämmtes Haar (`#2f343d`, `side_part`), dunkelblauer Business-Anzug (`#24304a`) + rote Krawatte | Antagonist in der Kabine (Ep 1 & Ep 2) |
| **Markus** | Kräftiger Mann (packt dich mit Brandt) | Kurzes dunkelblondes Haar (`#8a6838`, `messy_crop`), olivgrüne Arbeitsjacke (`#4a5c3a`), Werkzeugkoffer | Kabinen-Passagier (Ep 1 & Ep 2) |
| **5 weitere Fahrgäste** | Hannah, Jonas, Sophie, Tim, Laura | Verschiedene 2D-Bezier-Frisuren (`long_hair`, `bun`, `bob`, `messy_crop`) & kontrastierende Pullover/Mäntel (Bordeaux, Senfgelb, Schieferblau, Flieder, Waldgrün) | Ensemble für Kabine (`10` gesamt) & Ep 2 (`9`) |
| **Dr. Kästner** | Wissenschaftler mit Klemmbrett | Graubraunes Haar (`#524b46`, `side_part`), Brille, weißer Laborkittel (`#e8edf2`) über dunklem Rollkragen | Beobachter hinter Glas (Ep 1–3) |
| **Assistent (Dr. Voigt)** | Wissenschaftler am roten Knopf | Dunkles Haar (`#242228`, `messy_crop`), weißer Laborkittel (`#e4e9ef`) | Drückt Startknopf für `ETAGE -1` |

---

## 3. Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep18-aufzug-07/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## 4. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Du springst im vierzigsten Stock in den letzten Aufzug — eine Sekunde bevor die Türen zugehen.

Drinnen stehen neun Fremde. Über der Tür steht: Aufzug sieben — maximal sechshundert Kilo.

[tense] Plötzlich flackert das Licht. Die Kabine stoppt. Der Bildschirm wird blutrot. [cold, mechanical] Übergewicht: sechshundertachtzig Kilo. In zehn Minuten lösen sich die Bremsen.

[tense] Sofort drehen sich alle neun Köpfe zu dir. Du warst der Letzte.

Du wirfst deinen Rucksack durch die Notklappe. Die anderen werfen Mäntel, Taschen und einen schweren Werkzeugkoffer hinterher.

[puzzled] Alle starren hoch. Sechshundertachtzig Kilo. Kein EINZIGES Gramm weniger. Noch fünf Minuten.

[urgent] Du rufst, jeder soll sein Gewicht nennen — und rechnest zusammen. [puzzled] Doch du erstarrst. Alle zehn wiegen nur fünfhundertachtzig Kilo. Ihr seid UNTER dem Limit!

Ein alter Mann drückt den Notruf. Rot blinkt es auf: [cold, mechanical] Verbindung blockiert. [anxious] Noch zwei Minuten.

[panicked] Ein Mann im Anzug brüllt: Wer zuletzt kam, geht zuerst!

Du schreist, die Waage lügt — doch zwei Männer packen dich, reißen die Bodenluke auf und stoßen dich auf einen Träger im Schacht.

[somber] Neun Gesichter starren herab. Nur eine Frau und der alte Mann zögern — doch niemand hilft dir.

[cold, mechanical] Zehn Sekunden. [breathless] Die Luke knallt zu. Deine Finger rutschen ab. Fünf. Vier. Drei.

[long pause] [quietly, stunned] Du stürzt ins Dunkle — schließt die Augen — doch es passiert NICHTS.

[calm] Du landest auf einer blauen Matte, zwei Meter tiefer. Scheinwerfer flammen auf. Kein Wolkenkratzer — eine riesige Halle im Erdgeschoss.

Hinter getöntem Glas sitzen zwei Wissenschaftler. [matter-of-fact] Einer notiert: Test sieben — erstes Opfer nach acht Minuten ausgestoßen.

[tense] Du schlägst ans Glas — und erstarrst. Auf dem Monitor springt der Aufzug auf Grün: fünfhundertneunundneunzig Kilo. Danke.

Die Türen bleiben zu — die Zahl fällt unter null: Etage minus eins.

[chilling, quietly] Der Wissenschaftler drückt einen roten Knopf. Phase eins war nur der Filter. Unten auf Etage minus eins warten neun Gäste — aber nur acht Stühle.
```

---

## 5. Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 · Hook & Übergewicht (`0–15 s`):**
  - `Du springst im 40. Stock in den letzten Aufzug –`
  - `1 Sekunde bevor die Türen zugehen.`
  - `Drinnen stehen 9 Fremde.`
  - `Über der Tür steht: AUFZUG 07 – MAX. 600 KG.` `[SUB: TOP]`
  - `Plötzlich flackert das Licht. Die Kabine stoppt.`
  - `Der Bildschirm wird blutrot:`
  - `„Übergewicht: 680 kg. In 10 Minuten lösen sich die Bremsen.“` `[SUB: TOP]`
- **Act 2 · Der logische Plan scheitert (`15–36 s`):**
  - `Sofort drehen sich alle 9 Köpfe zu dir. Du warst der Letzte.`
  - `Du wirfst deinen Rucksack durch die Notklappe.` `[SUB: TOP]`
  - `Die anderen werfen Mäntel, Taschen und einen schweren Werkzeugkoffer hinterher.`
  - `Alle starren hoch: 680 kg.` `[SUB: TOP]`
  - `Kein EINZIGES Gramm weniger. Noch 5 Minuten.`
- **Act 3 · Die Mittel-Anomalie (`36–52 s`):**
  - `Du rufst, jeder soll sein Gewicht nennen – und rechnest zusammen.`
  - `Doch du erstarrst: Alle 10 wiegen nur 580 kg.`
  - `Ihr seid UNTER dem Limit!`
  - `Ein alter Mann drückt den Notruf.`
  - `Rot blinkt es auf: VERBINDUNG BLOCKIERT.` `[SUB: TOP]`
  - `Noch 2 Minuten.`
- **Act 4 · Verrat & Sturz (`52–74 s`):**
  - `Ein Mann im Anzug brüllt: „Wer zuletzt kam, geht zuerst!“`
  - `Du schreist, die Waage lügt –`
  - `doch zwei Männer packen dich, reißen die Bodenluke auf`
  - `und stoßen dich auf einen Träger im Schacht.`
  - `9 Gesichter starren herab.`
  - `Nur eine Frau und der alte Mann zögern – doch niemand hilft dir.`
  - `„10 Sekunden.“` `[SUB: TOP]`
  - `Die Luke knallt zu. Deine Finger rutschen ab.`
  - `Fünf. Vier. Drei.`
  - `Du stürzt ins Dunkle – schließt die Augen –`
  - `doch es passiert NICHTS.`
- **Act 5 · Welt-Umkehr & Etage -1 (`74–100 s`):**
  - `Du landest auf einer blauen Matte, 2 Meter tiefer.` `[SUB: TOP]`
  - `Scheinwerfer flammen auf. Kein Wolkenkratzer –`
  - `eine riesige Halle im Erdgeschoss.`
  - `Hinter getöntem Glas sitzen zwei Wissenschaftler.`
  - `Einer notiert: „TEST 07 – Erstes Opfer nach 8 Minuten ausgestoßen.“` `[SUB: TOP]`
  - `Du schlägst ans Glas – und erstarrst.`
  - `Auf dem Monitor springt der Aufzug auf Grün: 599 KG – DANKE.` `[SUB: TOP]`
  - `Die Türen bleiben zu – die Zahl fällt unter null: ETAGE -1.` `[SUB: TOP]`
  - `Der Wissenschaftler drückt einen roten Knopf.`
  - `„Phase 1 war nur der Filter.“`
  - `„Unten auf Etage -1 warten 9 Gäste – aber nur 8 Stühle.“` `[SUB: TOP]`

---

## 6. 5-Akt-Shotlist & Licht-Dramaturgie (`52` Shots, `#01 Oh-ChyvMdpI`-Kadenz)

- **Act 1 (`s01–s10`, `0–16 s`, ~37 Cuts/Min):** Warm-amber Büroflur `ETAGE 40` → Held sprintet in schließende Metalltür (`AUFZUG 07 · MAX. 600 KG`) → Enge Kabine mit 9 Fremden → Lichtflackern & harter Farbwechsel in **alarmrotes Notlicht** → riesiges LED-Display **`ÜBERGEWICHT: 680 KG · 10:00`**.
- **Act 2 (`s11–s21`, `16–38 s`, ~30 Cuts/Min):** Alle 9 Köpfe drehen sich zu Lukas → Makro: Rucksack + Mäntel + Werkzeugkoffer fallen durch schmale Notklappe (*unmarkierte schwarze Schlüsselkarte blitzt 0,8 s aus Hoodie-Tasche*) → Blick hoch zur Anzeige: **`680 KG`** unverändert → Timer **`04:50`**.
- **Act 3 (`s22–s31`, `38–55 s`, ~36 Cuts/Min — Re-Acceleration!):** Lukas zählt hastig durch die Kabine (schwebende Dezimal-Zähler / HUD-Addition **`= 580 KG < 600 KG`**) → geschocktes Close-up → Display starr bei **`680 KG`** → Herr Weber drückt Notruf → rotes Display **`VERBINDUNG BLOCKIERT`** → Timer **`01:55`**.
- **Act 4 (`s32–s41`, `55–77 s`, ~25 Cuts/Min — Tension Slowdown):** Herr Brandt brüllt → Brandt & Markus packen Lukas → Bodenluke reißt auf → Lukas auf dunklem Stahlträger im Schacht → Aufsicht durch Gitter: 9 Gesichter (Clara & Herr Weber erschrocken) → **`00:10`** → Luke knallt zu → **`5 · 4 · 3`** → Sturz in Dunkelheit → **1 s Stille + weißer Blitz**.
- **Act 5 (`s42–s52`, `77–105 s`, ~28 → 22 Cuts/Min — Color-Shock Flip):** Landung auf blauer Sicherheitsmatte → **blinding sterile Cyan/Daylight-Hallenscheinwerfer** fluten die riesige Soundstage (`ETAGE 0`) → Blick hoch zur getönten Beobachtungskabine → Dr. Kästner hakt **`TEST 07 · PHASE 1 — 08:00`** ab → Lukas hämmert gegen das Glas → Monitor 2 zeigt Kabinen-Display grün **`599 KG · DANKE`** → Etagen-LED fällt blutrot auf **`-1`** → Dr. Voigt drückt roten Knopf → 2-Sekunden-Hold auf **`ETAGE -1`**.

---

## 7. Multi-Section Music Prompt (Optional — für Suno / ElevenLabs Music, `~108 s`)

> *Dark cinematic psychological thriller instrumental soundtrack, 108 seconds, zero vocals, 118 BPM. 0:00–0:16 brisk tense ticking strings and metallic elevator hum building urgency into a sudden deep sub-bass drop at 0:16. 0:16–0:38 claustrophobic pulsing synth bass and dry muted clock percussion creating paranoid suspense. 0:38–0:55 faster staccato cello ostinato and rising dissonant riser as the math anomaly hits. 0:55–1:16 heavy pounding industrial heartbeat drums accelerating to a sharp cutoff and dead silence at 1:16. 1:17–1:36 sudden airy cold clinical ambient synth pad with sparse high piano notes for a shocking laboratory reveal. 1:36–1:48 ominous low brass swell and eerie minimalist ticking pulse ending on a chilling unresolved minor chord.*
