# Episode 09 — „50 Plätze, 51 Menschen“ (`ep09-bunker-remake` · Remake von Ep01 „Studie 51“)

## Story Bible & Retention Architecture

- **Prämisse (Egri):** *50 Bunker-Plätze, 51 erkannte Menschen, 10 Minuten bis zum Rauswurf → du beweist per Handzählung, dass nur 50 Menschen im Raum sind, wirst aber von der panischen Menge trotzdem in die Schleuse geworfen → draußen scheint die Sonne auf einer normalen Straße, während Forscher hinter dem dunklen Hallenfenster „Testperson 1“ abhaken und den Bunker-Monitor auf 49 Plätze / 50 Menschen umschalten.*
- **Originalitäts- & Remake-Konzept:** Kompletter technischer & dramaturgischer Neuaufbau unseres YouTube-Hits `ep01-bunker` für TikTok DE & YouTube Shorts — mit `flat2D` 3×-supersampled Bézier-Charakteren (`modernChar.ts`), `charMotion.ts` Disney-Acting, `camCraft.ts` Kamera-Choreografie, `klausShade.ts` HD-2D-Beleuchtung, `plinkfx` CC0-SFX und allen `ANALYTICS_BENCHMARKS.md`-Regeln.
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~101–106 s`** (goldener `95–110 s` Watch-Time-Korridor, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Ending-Engine:** **Engine A (World-Flip / Endlosschleife `49 PLÄTZE · 50 MENSCHEN`) + Engine B (Offene Kommentar-Frage `Wer bleibt am Ende allein übrig?`)** — maximale Watch-Time + 3–6× höhere Kommentarquote.
- **Chekhov Rewatch Clue (sichtbar ab `0:06`, Payoff bei `1:24`):**
  1. Hoch oben in der Beton-Rückwand der Bunkerhalle sitzt ein **dunkles, getöntes Beobachtungsfenster** (`SEKTOR 51`) mit winziger grüner LED (`REC`) — im roten Alarmlicht in Akt 1 & Akt 3 blitzt dahinter kurz eine weiße Kittel-Silhouette auf.
  2. Auf dem Armband des Helden steht klein `#50 · S-51`.
  3. Beim Twist in Akt 5 schneiden wir direkt **durch genau dieses dunkle Fenster** ins helle Labor der Forscher.
- **Hero:** **Ben / „Du“** — vollständig überarbeiteter Ocker-Zip-Hoodie-Held mit Umhängetasche (`flat2D` 3×-supersampled Bézier-Rig, sauber ohne Bartschatten/Augenringe, maximales Farbkontrast-Pop gegen kalten Bunker-Beton, rotes Alarmlicht und blauen Himmel).
- **Klaus HD-2D Licht-Dramaturgie (5 visuelle Welten):**
  - Akt 1 (`0–11 s`): Kalter Stahl-Korridor (`bunker_corridor`) → schockartiger Umschlag auf tiefes Alarm-Rot (`bunker_alarm`).
  - Akt 2 (`11–38 s`): Angespannte Bunkernotbeleuchtung mit kaltem Scan-Grün der Armbänder (`bunker_alarm` + lokale Scan-Impulse).
  - Akt 3 (`38–55 s`): Hohes Tempo (`38–44 cuts/min`), rotes Stroboskop + kalter Terminal-Monitor (`ZUGRIFF VERWEIGERT`).
  - Akt 4 (`55–74 s`): Klaustrophobische dunkle Schleuse mit eisblau-rotem Gegenlicht durch die Glasscheibe → **`[1.05 s HARD TOTAL SILENCE DROP]`**.
  - Akt 5 (`75–104 s`): Blendend warmer Sonnenlicht-Blitz → hellblauer Sommerhimmel & normale Stadtstraße (`day_street`, maximaler Dunkel→Hell-Kontrast) → kühles weißes Labor (`bright_lab`) → düsteres Bunker-Loop-Finale (`bunker_alarm` + `2.0 s` stummer Nachhall).

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(Steuerung über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Kein `[low voice]` am Start! Der Hook beginnt sofort mit `[urgent]` ab `0.00 s` mit konkreten Zahlen (`Fünfzig` / `EINUNDFÜNFZIG`), damit er im TikTok-Feed sofort den Scroll stoppt. Nach der Generierung als `episodes/ep09-bunker-remake/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Fünfzig Plätze im Bunker — doch der Monitor zeigt EINUNDFÜNFZIG. Als Letzter rettest du dich durch die Stahltür. Sofort schaltet das Licht auf Rot: In zehn Minuten muss der Überzählige raus.

[tense] Sofort starren alle dich an. Du hältst deinen Ausweis hoch — er ist echt! [whispers] Doch die Menge beginnt schon zu flüstern.

[firm] Der Kommandant sperrt die Tür und befiehlt eine Prüfung. Hoch über der Halle glänzt das dunkle Fenster der Leitstelle — völlig stumm. Zwei Wachen gehen durch die Reihen und scannen jedes Armband. [uneasy] Alle fünfzig Ausweise leuchten grün. Niemand versteht, woher der Überzählige kommt. Auf dem Timer bleiben noch fünf Minuten.

[urgent] Du reißt das Wort an dich: Wir zählen per Hand! Eins, zwei, drei — bis fünfzig. [puzzled] Du erstarrst: Im Raum sind GENAU fünfzig Menschen. Kein Einziger mehr!

[tense] Doch hoch über euch blinkt der Monitor weiter: einundfünfzig. Der Kommandant hackt das Terminal — [cold, flatly] ZUGRIFF VERWEIGERT.

[panicked] Noch zwei Minuten! Panik bricht aus. Jemand brüllt: Werft den Letzten raus! Zwei Wachen packen dich und stoßen dich in die Schleuse.

[breathless, urgent] Hinter dem Glas hilft dir niemand. Zehn Sekunden bis zum Sauerstoffstopp. Du hämmerst gegen die Tür. Fünf. Vier. Drei. [tense] Die Außentür zischt auf. Du kneifst die Augen zu.

[long pause] [quietly, stunned] Doch es passiert NICHTS. Du öffnest die Augen. Blauer Himmel. Sonne. Auf der Straße fahren ganz normal Autos. Es gibt keine Katastrophe.

[cold, matter-of-fact] Hinter dem dunklen Fenster über der Halle sitzen Menschen in weißen Kitteln. Einer notiert ruhig: Testperson eins nach neun Minuten ausgeschlossen.

[chilling, quietly] Der andere drückt einen roten Knopf. Im Bunker heult wieder der Alarm. Jetzt steht dort: Plätze neunundvierzig — Menschen fünfzig. [pause] Wer bleibt am Ende allein übrig?
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
50 Plätze im Bunker – doch der Monitor zeigt 51. Als Letzter rettest du dich durch die Stahltür. Sofort schaltet das Licht auf Rot: In 10 Minuten muss der Überzählige raus.

Sofort starren alle dich an. Du hältst deinen Ausweis hoch – er ist echt! Doch die Menge beginnt schon zu flüstern.

Der Kommandant sperrt die Tür und befiehlt eine Prüfung. Hoch über der Halle glänzt das dunkle Fenster der Leitstelle – völlig stumm. Zwei Wachen gehen durch die Reihen und scannen jedes Armband. Alle 50 Ausweise leuchten grün. Niemand versteht, woher der Überzählige kommt. Auf dem Timer bleiben noch 5 Minuten.

Du reißt das Wort an dich: „Wir zählen per Hand!“ 1, 2, 3 – bis 50. Du erstarrst: Im Raum sind GENAU 50 Menschen. Kein Einziger mehr!

Doch hoch über euch blinkt der Monitor weiter: 51. Der Kommandant hackt das Terminal – ZUGRIFF VERWEIGERT.

Noch 2 Minuten! Panik bricht aus. Jemand brüllt: „Werft den Letzten raus!“ Zwei Wachen packen dich und stoßen dich in die Schleuse.

Hinter dem Glas hilft dir niemand. 10 Sekunden bis zum Sauerstoffstopp. Du hämmerst gegen die Tür. 5. 4. 3. Die Außentür zischt auf. Du kneifst die Augen zu.

Doch es passiert NICHTS. Du öffnest die Augen. Blauer Himmel. Sonne. Auf der Straße fahren ganz normal Autos. Es gibt keine Katastrophe.

Hinter dem dunklen Fenster über der Halle sitzen Menschen in weißen Kitteln. Einer notiert ruhig: „Testperson 1 nach 9 Minuten ausgeschlossen.“

Der andere drückt einen roten Knopf. Im Bunker heult wieder der Alarm. Jetzt steht dort: Plätze 49 – Menschen 50. Wer bleibt am Ende allein übrig?
```

---

## Русский синхронный перевод (для Piper RU ревью-прохода)

### Акт 1 · Стоп-скролл хук (`0–11 с` · `0 → −`)
- Пятьдесят мест в бункере — но монитор показывает ПЯТЬДЕСЯТ ОДИН.
- Ты последним вбегаешь за стальную дверь.
- Свет мгновенно становится красным: через десять минут лишний должен выйти.

### Акт 2 · Подозрение и проверка (`11–38 с` · `− → + → −−`)
- Все взгляды тут же упираются в тебя. Ты поднимаешь пропуск — он настоящий! Но толпа уже начинает шептаться.
- Командир блокирует дверь и приказывает проверить всех. Двое охранников идут по залу и сканируют каждый браслет.
- Все пятьдесят пропусков горят зелёным. Никто не понимает, откуда взялся лишний. На таймере остаётся пять минут.

### Акт 3 · Аномалия середины (`38–55 с` · `−− → ?!`)
- Ты кричишь: «Давайте пересчитаем вручную!» Раз, два, три — ровно до пятидесяти.
- Ты замираешь: в зале ровно ПЯТЬДЕСЯТ человек. Ни одним больше!
- Но монитор под потолком упрямо мигает: пятьдесят один. Командир взламывает терминал — ДОСТУП ЗАПРЕЩЁН.

### Акт 4 · Кризис, шлюз и яма тишины (`55–74 с` · `?! → −−−`)
- Осталось две минуты! Начинается паника. Кто-то орёт: «Выкиньте последнего!» Двое охранников хватают тебя и швыряют в шлюз.
- За стеклом никто не помогает. Десять секунд до отключения кислорода. Ты бьёшь кулаками в дверь. Пять. Четыре. Три.
- Внешняя дверь с шипением открывается. Ты крепко зажмуриваешь глаза.
- *`[1.05 с ПОЛНОЙ ТИШИНЫ]`*

### Акт 5 · Переворот парадигмы и петля (`75–104 с` · `−−− → ⚡`)
- Но не происходит НИЧЕГО. Ты открываешь глаза. Голубое небо. Солнце. По улице спокойно едут машины. Никакой катастрофы нет.
- А за тёмным стеклом над залом сидят люди в белых халатах. Один спокойно записывает: «Испытуемый один исключён через девять минут».
- Другой нажимает красную кнопку. В бункере снова воет сирена. Теперь на экране горит: мест сорок девять — людей пятьдесят.
- Как думаешь, кто в итоге останется один?
- *`[2.0 с визуальный хвост: экран 49 / 50 и паникующая толпа в бункере]`*

---

## 5-Act Production Hooks (3D-Displays, Kamera, Acting & SFX)

| Akt / Zeit | Polarität | `[SCREEN]` / Diegetische Beweise | `[CAM]` (`camCraft.ts`) | `[ACTING]` (`charMotion.ts`) & `[SFX]` (`plinkfx`) |
|---|---|---|---|---|
| **Akt 1** (`0–11 s`) | `0 → −` | Riesige LED-Anzeigetafel `50 → 51` (`drawDigitRollCanvas`), Stahltür `BUNKER 07`, Chekhov-Fenster `SEKTOR 51` + grüner `REC`-Punkt oben | `JumpCutPunchIn` auf `50 → 51` Monitor → schneller Schnitt zur Stahltür & Alarm-Kippung | Hero sprintet herein (`profile`, `walkPhase > 0`), `beatStartle` beim roten Alarm; `door-heavy` + `siren` + `alarm` |
| **Akt 2** (`11–38 s`) | `− → + → −−` | Hero-Ausweis `#50 · S-51` + grünes Armband, Scan-Board `50 / 50 · GÜLTIG`, roter Countdown `05:00` | Schuss-Gegenschuss Menge vs. Hero, OTS über Kommandantenschulter, dynamische Wachen-Verfolgung | Menge dreht Köpfe (`reactOffsetSec`), Hero `beatLeanIn` mit Ausweis, `beatSigh` Erleichterung → Schock; `radar-ping`, `ding-correct`, `whisper` |
| **Akt 3** (`38–55 s`) | `−− → ?!` | Handzähl-HUD `48 · 49 · 50 ✓` vs. Deckenmonitor `51 ✕`, Terminal-Makro `ZUGRIFF VERWEIGERT`, kurzer Silhouette-Blitz im dunklen Hallenfenster | **Schnelle Schnittfolge (`40 cuts/min`)**, `JumpCutPunchIn` auf `51`, enger Makro aufs Terminal (`subTop`) | Hero zählt mit Zeigegeste (`beatPointGesture`), `beatDoubleTake` zum Monitor; `click-hard`, `type`, `buzzer-wrong` + `horror-sting` |
| **Akt 4** (`55–74 s`) | `?! → −−−` | Countdown `02:00` → `00:10` Sauerstoffstopp, kalte Menge hinter Schleusenglas, `5 · 4 · 3` | Hektischer Handheld-Drift, tiefe Dutch-Angle-Schleusentür, Fäuste am Glas → **`[SILENCE: 1.05s]`** | Wachen zerren Hero, Hero hämmert gegen Glas, kneift Augen zu (`eyes_shut`); `hit-heavy`, `heartbeat` Ramp, Pneumatik-Zischen → **Total-Cutoff auf 0** |
| **Akt 5** (`75–104 s`) | `−−− → ⚡` | Blendend blauer Himmel & sonnige Straße mit fahrenden Autos, Schnitt **durch das dunkle Hallenfenster** ins weiße Labor (`STUDIE 51`), Klemmbrett `TESTPERSON 1 · 9 MIN.`, roter Knopf, finaler Odometer-Flip `PLÄTZE: 49 · MENSCHEN: 50` | **Entschleunigt (`26 cuts/min`)** + `<FlashCut />` Dunkel→Sonne + `CrashZoom` auf roten Knopf & `49 / 50` → ruhiger `2.0 s` Tail | Hero blinzelt ins Sonnenlicht (`beatDoubleBlink`), Forscher schreibt & drückt Knopf (2-Bone-IK), Bunker-Menge erstarrt in Panik; Vogelgezwitscher/Stadt-Atmo → `button` → `alarm` → tiefer Schluss-Sub |
