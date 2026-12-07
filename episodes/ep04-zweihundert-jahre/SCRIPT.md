# Episode 04 — „200 Jahre im Bunker (Objekt Null)“ (`ep04-zweihundert-jahre`)

- **Hero:** Variante C (Bunker-Kapsel-Überlebender, konsistent mit dem Kanal-Look; im Labor-/Kapsel-Overall)
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer `~90–102 s` (YouTube Shorts, TikTok Creator Rewards DE, Reels)
- **Perspektive:** `Du`-Form (POV-Sci-Fi-Thriller, adaptiert nach Referenzvideo `101.4 s` / `41` Shots)
- **Musik-Lizenz:** 100 % eigen / synthetisiert (kein Content ID)

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für starke Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags & Satzzeichen gesteuert)* | Optional (`style` `0.1`) |

> **Wichtig:** Unbedingt **Eleven v4** oder **Eleven v3** auswählen! Ältere Modelle (`Multilingual v2` / `Flash v2.5`) lesen die englischen `[Tags]` laut mit.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[low voice, intense] Du wachst unter der Erde auf — zweihundert Jahre nach dem Atomkrieg. Hunderte leere Kapseln. Auf deiner steht nur: [quietly] Nicht wecken.

[tense] Plötzlich startet das System: [cold, mechanical] In acht Minuten verriegelt der Ausgang für immer.

[urgent] Du rennst durch leere Korridore. Das System warnt: [cold, mechanical] Oberfläche tödlich.

[puzzled] Doch in der Kantine ist alles ordentlich aufgeräumt. Keine Panik. Sie sind selbst gegangen.

[uneasy] Im Archiv findest du das Logbuch: Evakuierung vor siebenundachtzig Jahren. Neben deiner Kapsel — eine rote Null.

Auf der Überwachungskamera kehrt der letzte Wachmann zu dir zurück. Er hantiert an deiner Kapsel — dann bricht das Bild ab.

[urgent] Plötzlich knallt das Sicherheitsschott hinter dir zu. Kein Zurück. Noch drei Minuten.

[curious] Du watest durch einen überfluteten Tunnel — und hörst Vogelgezwitscher. Aus einem Riss im Beton wächst eine grüne Pflanze.

[cold, mechanical] Oben überlebt niemand, [tense] warnt das System wieder. Aber du glaubst ihm nicht mehr. Weniger als eine Minute.

[breathless, urgent] Du erreichst das riesige Stahltor. Die Automatik streikt. Du reißt am Nothebel. Licht aus. Langsam öffnet sich das Tor.

[pause] [stunned] Grelles Sonnenlicht trifft dich. Statt einer radioaktiven Wüste siehst du grüne Wälder, Ruinen — und eine strahlende neue Stadt.

[relieved, softly] Gleiter am Himmel. Menschen auf den Straßen. Die Menschheit hat überlebt. Zum ersten Mal lächelst du.

Eine kleine Drohne schwebt heran: [cold, mechanical] Willkommen. Identitätsprüfung. [tense] Sofort leuchtet der Scanner rot. [cold, mechanical] Fehler. Objekt Null hat die Quarantäne verlassen.

[urgent] Überall heulen Sirenen. Menschen rennen in Schutzräume. Gewaltige Schutzschilde fahren hoch.

[dread] Du drehst dich zum Bunkertor um — und liest das Schild draußen: [slowly] Quarantäne. Objekt Null. Nicht öffnen.

[long pause] [chilling, quietly] Zweihundert Jahre hattest du Angst vor der Welt dahinter… und jetzt hat diese ganze Welt Angst vor DIR.
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Du wachst unter der Erde auf – 200 Jahre nach dem Atomkrieg. Hunderte leere Kapseln. Auf deiner steht nur: „Nicht wecken.“

Plötzlich startet das System: „In 8 Minuten verriegelt der Ausgang für immer.“

Du rennst durch leere Korridore. Das System warnt: „Oberfläche tödlich.“

Doch in der Kantine ist alles ordentlich aufgeräumt. Keine Panik. Sie sind selbst gegangen.

Im Archiv findest du das Logbuch: Evakuierung vor 87 Jahren. Neben deiner Kapsel – eine rote 0.

Auf der Überwachungskamera kehrt der letzte Wachmann zu dir zurück. Er hantiert an deiner Kapsel – dann bricht das Bild ab.

Plötzlich knallt das Sicherheitsschott hinter dir zu. Kein Zurück. Noch 3 Minuten.

Du watest durch einen überfluteten Tunnel – und hörst Vogelgezwitscher. Aus einem Riss im Beton wächst eine grüne Pflanze.

„Oben überlebt niemand“, warnt das System wieder. Aber du glaubst ihm nicht mehr. Weniger als eine Minute.

Du erreichst das riesige Stahltor. Die Automatik streikt. Du reißt am Nothebel. Licht aus. Langsam öffnet sich das Tor.

Grelles Sonnenlicht trifft dich. Statt einer radioaktiven Wüste siehst du grüne Wälder, Ruinen – und eine strahlende neue Stadt.

Gleiter am Himmel. Menschen auf den Straßen. Die Menschheit hat überlebt. Zum ersten Mal lächelst du.

Eine kleine Drohne schwebt heran: „Willkommen. Identitätsprüfung.“ Sofort leuchtet der Scanner rot. „Fehler. Objekt 0 hat die Quarantäne verlassen.“

Überall heulen Sirenen. Menschen rennen in Schutzräume. Gewaltige Schutzschilde fahren hoch.

Du drehst dich zum Bunkertor um – und liest das Schild draußen: „Quarantäne. Objekt 0. Nicht öffnen.“

200 Jahre hattest du Angst vor der Welt dahinter… und jetzt hat diese ganze Welt Angst vor dir.
```
