# Episode 19 — „AUFZUG 07 · Etage -1: 9 Gäste, 8 Stühle“ (`ep19-etage-minus-eins`)

## 1. Story Bible & 3-Part Trilogy Architecture (`AUFZUG 07` · Episode 2/3 — 100 % Standalone)

- **Serien-Position:** **Episode 2 (SEQUEL — 10 Minuten später / Perspektive der 9 im Aufzug)** der verbundenen, 100 % eigenständigen Trilogie **`AUFZUG 07`** (*Ep 1 Main „Übergewicht“ → Ep 2 Sequel „Etage -1: 9 Gäste, 8 Stühle“ → Ep 3 Prequel „10 Millionen für eine Falle“*).
- **Kein „Teil 2“-Gift im Titel oder Cover:** Kalt-Zuschauer verstehen in den ersten `2 Sekunden` das komplette tödliche Spiel (`9 Gäste · 8 Stühle · 5 Minuten`), erleben eine schockierende Mittel-Anomalie (`38 s`: Stahlklammern & Decken-Glaskäfige), eine komplette Welt-Umkehr (`76 s`: Stühle waren die Falle!) und am Ende eine unwiderstehliche Lore-Bombe (`96–106 s`), die sie sowohl zu **Episode 1** (*Wer wurde oben rausgeworfen?*) als auch zum Abo für **Episode 3** (*Wie konnte das Opfer die Falle selbst bauen?*) zieht.
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~102–108 s`** (~260 gesprochene Wörter, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Perspektive:** Genderneutrale `Du`-Form (visuell aus Sicht von **Clara** im Petrol-Pullover, die in Ep 1 beim Blick durchs Bodengitter zögerte — zusammen mit **Herr Weber**).
- **Stil & Figuren:** Exakt derselbe **2D-Bezier-Cast** aus `src/episodes/ep18-aufzug-07/cast.ts` (`modernChar.ts`) + dicht detaillierte 2.5D-Architektur ohne leere graue Wände.

### 3-Part Continuity & Chekhov-Fährten (Frame-genau mit Ep 1 & Ep 3 synchronisiert)
1. **Eröffnung (`0–2 s`):** Exakt dieselbe `AUFZUG 07`-Kabine aus Ep 1 (geschlossene Bodengitter-Luke, Messingschild `AUFZUG 07`, LED fällt blutrot auf `ETAGE -1`), bevor die `0 | 7`-Stahltüren in unter `1,2 Sekunden` explosiv aufreißen.
2. **Die 9 Überlebenden aus Ep 1:** `Clara` (Protagonistin / Du), `Herr Weber` (älterer Mann mit Gehstock), `Herr Brandt` (Anzug-Antagonist → krallt sich sofort Platz 1), `Markus`, `Hannah`, `Jonas`, `Sophie`, `Tim`, `Laura` — exakt identische Outfits & Frisuren wie in Ep 1.
3. **Ep-3-Prequel-Bombe (`96–106 s`):** Auf dem leeren Wissenschaftler-Pult im Ausgangs-Kontrollgang liegt die dicke rote Akte **`PROJEKT AUFZUG 07 — ERBAUER`** mit dem Porträtfoto unseres gelben Hoodie-Helden **Lukas** (Ep 1) und dem handschriftlichen roten Stempel/Notizzettel: **`ER WEISS ES SELBST NICHT MEHR.`**

---

## 2. Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep19-etage-minus-eins/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## 3. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Die Türen von Aufzug sieben fliegen auf — auf Etage minus eins.

Neun Fremde stolpern in eine weiße Halle. In der Mitte: genau acht nummerierte Stühle.

[tense] Die Decke blitzt blutrot auf: [cold, mechanical] Neun Gäste. Acht Plätze. Wer in fünf Minuten keinen Stuhl hat, bleibt für immer hier.

[urgent] Sofort bricht Chaos aus! Der Mann im Anzug stößt alle weg und krallt sich Platz eins.

In Sekunden sind die Stühle zwei bis sieben besetzt. Nur Platz acht bleibt frei — zwischen dir und dem alten Mann mit Gehstock.

Du sprintest los und bist zuerst da. [anxious] Noch zwei Minuten dreißig. Alle brüllen: Setz dich — sonst sterben wir!

[puzzled] Deine Hand streift die Armlehne — und du erstarrst. Unter dem Polster stecken Stahlklammern!

Du schaust unter den Sitz: Fixierung aktiv. [dread] Ein Kabel führt hoch zur Decke — über jedem Stuhl hängen riesige Glaszylinder.

Das sind keine Stühle. Das sind KÄFIGE! Noch eine Minute.

[panicked] Du schreist: Steht auf! Es ist eine Falle!

Der Mann im Anzug lacht: Billiger Trick! Du willst nur meinen Platz!

[somber] Niemand rührt sich. Da humpelt der alte Mann zu dir: Nimm ihn — ich bin alt.

[urgent] Zehn Sekunden. Du packst seinen Arm — und ziehst ihn WEG vom Stuhl!

[breathless] Sieben Gesichter starren euch entsetzt an. Fünf. Vier. Drei.

[long pause] [quietly, stunned] Mit einem Knall stürzen sieben Glaszylinder herab — über Platz eins bis sieben.

Stahlklammern rasten ein. Sieben Menschen hämmern gegen das Glas. Platz acht schließt sich — leer.

[calm] Goldenes Licht flutet die Halle. Ein Tor gleitet auf: Ausgang — Frei.

[cold, mechanical] Glückwunsch. Wer wieder nur an sich denkt, bleibt im Experiment. Ihr seid frei.

[tense] Im leeren Kontrollgang erstarrst du vor dem Pult. Dort liegt eine rote Akte: Aufzug sieben — Erbauer.

[chilling, quietly] Drinnen ein Foto — der Mann im gelben Hoodie, den ihr oben rausgeworfen habt. Darüber steht: Er weiß es selbst nicht mehr.
```

---

## 4. Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 · Explosiver Tür-Hook & Regel (`0–14 s`):**
  - `Die Türen von AUFZUG 07 fliegen auf – auf ETAGE -1.` `[SUB: TOP]`
  - `9 Fremde stolpern in eine weiße Halle.`
  - `In der Mitte: genau 8 nummerierte Stühle.`
  - `Die Decke blitzt blutrot auf:`
  - `„9 Gäste. 8 Plätze. Wer in 5 Minuten keinen Stuhl hat, bleibt für immer hier.“` `[SUB: TOP]`
- **Act 2 · Kampf um die 8 Plätze (`14–32 s`):**
  - `Sofort bricht Chaos aus!`
  - `Der Mann im Anzug stößt alle weg und krallt sich Platz 1.`
  - `In Sekunden sind die Stühle 2 bis 7 besetzt.`
  - `Nur Platz 8 bleibt frei – zwischen dir und dem alten Mann mit Gehstock.`
  - `Du sprintest los und bist zuerst da.`
  - `Noch 02:30.` `[SUB: TOP]`
  - `Alle brüllen: „Setz dich – sonst sterben wir!“`
- **Act 3 · Die Mittel-Anomalie (`32–49 s`):**
  - `Deine Hand streift die Armlehne – und du erstarrst.`
  - `Unter dem Polster stecken Stahlklammern!` `[SUB: TOP]`
  - `Du schaust unter den Sitz: FIXIERUNG AKTIV.` `[SUB: TOP]`
  - `Ein Kabel führt hoch zur Decke –`
  - `über jedem Stuhl hängen riesige Glaszylinder.`
  - `Das sind keine Stühle. Das sind KÄFIGE!`
  - `Noch 1 Minute.` `[SUB: TOP]`
- **Act 4 · Krise & Opfer-Umkehr (`49–68 s`):**
  - `Du schreist: „Steht auf! Es ist eine Falle!“`
  - `Der Mann im Anzug lacht: „Billiger Trick! Du willst nur meinen Platz!“`
  - `Niemand rührt sich.`
  - `Da humpelt der alte Mann zu dir: „Nimm ihn – ich bin alt.“`
  - `10 Sekunden.` `[SUB: TOP]`
  - `Du packst seinen Arm – und ziehst ihn WEG vom Stuhl!`
  - `7 Gesichter starren euch entsetzt an.`
  - `5. 4. 3.` `[SUB: TOP]`
- **Act 5 · Käfig-Twist & Ep-3-Lore-Bombe (`68–102 s`):**
  - `Mit einem Knall stürzen 7 Glaszylinder herab –`
  - `über Platz 1 bis 7.`
  - `Stahlklammern rasten ein.` `[SUB: TOP]`
  - `7 Menschen hämmern gegen das Glas.`
  - `Platz 8 schließt sich – leer.`
  - `Goldenes Licht flutet die Halle.`
  - `Ein Tor gleitet auf: AUSGANG – FREI.` `[SUB: TOP]`
  - `„Glückwunsch. Wer wieder nur an sich denkt, bleibt im Experiment. Ihr seid frei.“`
  - `Im leeren Kontrollgang erstarrst du vor dem Pult.`
  - `Dort liegt eine rote Akte: AUFZUG 07 – ERBAUER.` `[SUB: TOP]`
  - `Drinnen ein Foto – der Mann im gelben Hoodie, den ihr oben rausgeworfen habt.` `[SUB: TOP]`
  - `Darüber steht: ER WEISS ES SELBST NICHT MEHR.` `[SUB: TOP]`

---

## 5. 5-Akt-Shotlist & Architektur-Plan (~48–52 Shots, dichte Set-Details ohne graue Leere)

- **Set 1 · `AUFZUG 07` Kabine (Ep-1-Kontinuität):** Geschlossene Bodengitter-Luke, Messingschild `AUFZUG 07 · MAX. 600 KG`, Etagen-LED fällt blutrot `0 → -1`, genietete `0 | 7`-Stahltüren mit gelb-schwarzem Warnstreifen.
- **Set 2 · `ETAGE -1` Test-Arena (Zirkuläre Hochsicherheits-Halle):** Keine leeren grauen Wände! 8 massive weiße/anthrazitfarbene Beton-Stahlrippen mit Sektor-Stencils (`SEKTOR B-01` bis `B-08`), radiale Bodenkanäle mit leuchtenden Cyan/Rot-Kabeltrassen zu jedem der **8 nummerierten Stühle (`1`–`8`)**, ringsum laufender riesiger 360°-LED-Anzeigering (`9 GÄSTE · 8 STÜHLE · 05:00`), hoch hängende einziehbare Panzerglas-Zylinder an Hydraulik-Kolben über jedem Stuhl, obere getönte Beobachtungsgalerie mit Kameras & Scheinwerfern, und ein massives Stahltor `AUSGANG` mit grüner/goldener Statusleiste.
- **Set 3 · `AUSGANG` Kontrollgang (Gold→Klinisch-Twist):** Warmes goldenes Lichttor öffnet in einen reich detaillierten Beobachtungs-Korridor (Stahlträger, Server-Racks mit blinkenden LEDs, 4 glühende Überwachungsmonitore von `PHASE 1` & `PHASE 2`, Aktenregale, Glas-Schreibtisch mit der aufgeschlagenen roten Akte **`PROJEKT AUFZUG 07 — ERBAUER`**, Lukas-Porträtfoto im gelben Hoodie + rote Handschrift **`ER WEISS ES SELBST NICHT MEHR.`**).

---

## 6. Multi-Section Music Prompt (für ElevenLabs Music / Suno, `~108 s`)

> *Dark cinematic psychological thriller instrumental soundtrack, 108 seconds, zero vocals, 120 BPM. 0:00–0:16 explosive metallic bass impact into icy high-tension pulsing synth and sterile ticking clock percussion. 0:16–0:36 urgent driving staccato strings and frantic rhythmic percussion as people scramble for seats. 0:36–0:54 eerie unsettling metallic drones, cold glassy harmonics, and creeping sub-bass dread during the hidden-clamp discovery. 0:54–1:15 pounding relentless industrial heartbeat drums accelerating rapidly to a razor-sharp dead silence cutoff at 1:15. 1:16–1:35 massive shattering impact bloom opening into luminous warm golden orchestral strings and gentle hopeful piano chords for the freedom reveal. 1:35–1:48 sudden drop into chilling minimalist dark ambient cello drone and icy high piano motif ending on an unforgettable haunting unresolved chord.*
