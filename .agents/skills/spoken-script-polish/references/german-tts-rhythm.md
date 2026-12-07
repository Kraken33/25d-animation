# German TTS Rhythm & Pronunciation Rules

How to shape German narration text so ElevenLabs (`eleven_v4` / `eleven_v3`) delivers natural, human cadence even before adding audio tags.

---

## 1. Rhythm & Cadence Patterns

### Pattern A: Setup → Short Punch
Long sentences build momentum; short fragments create shock and gravity.

- **Flat:** `Du hältst deinen echten Ausweis hoch, aber trotzdem beginnen die Menschen in der Menge bereits misstrauisch zu flüstern.`
- **Spoken:** `Du hältst deinen Ausweis hoch. Er ist echt. Doch die Menge beginnt schon zu flüstern.`

### Pattern B: Triplet Escalation (Countdown / Action)
Three clipped beats accelerate perceived urgency without needing `[rushed]`:
- `Fünf. Vier. Drei.`
- `Die Tür klemmt. Das Licht flackert. Der Alarm geht los.`

### Pattern C: Whiplash Contrast on the Twist
Drop from tight, hard consonants in the climax to open, calm imagery in the twist:
- Climax: `Du hämmerst mit den Fäusten gegen die Tür. Fünf. Vier. Drei.`
- Twist: `Du öffnest die Augen. Über dir ist blauer Himmel. Die Sonne scheint.`

---

## 2. Schriftsprache → Sprechsprache Cheat Sheet

| Avoid (Written / Stiff) | Prefer (Spoken / Natural) |
|---|---|
| `jedoch`, `dennoch`, `allerdings` | `doch`, `aber`, `nur` |
| `daraufhin`, `anschließend` | `sofort`, `dann`, `und plötzlich` |
| `es wird gemeldet, dass…` | `der Computer meldet:` |
| `du bist gezwungen, zu…` | `du musst…` |
| `im Anschluss daran` | `danach`, `eine Minute später` |
| `offensichtlich existiert kein…` | `es gibt kein…` |
| `aufgrund der Tatsache, dass…` | `denn…`, `weil…` |

---

## 3. German ElevenLabs Pronunciation Hygiene

ElevenLabs handles German very well, but these specific inputs frequently cause misreads or awkward English accent bleed:

| Problem | Risk | Fix for ElevenLabs Text |
|---|---|---|
| Bare numbers (`51`, `49`, `1984`, `00:10`) | Wrong gender/case ending (`ein` vs `eine`), English number bleed | Spell out with exact German inflection (`einundfünfzig`, `zehn Sekunden`, `Nummer sieben`) |
| Abbreviations (`Nr.`, `ca.`, `z. B.`, `Min.`, `Std.`) | Read as letters or awkward pauses | Expand fully (`Nummer`, `etwa`, `zum Beispiel`, `Minuten`, `Stunden`) |
| Symbols (`%`, `€`, `&`, `/`, `–`) | Skipped or misread | Write `Prozent`, `Euro`, `und`; use `—` or `–` only for deliberate speech pauses |
| Acronyms (`KI`, `ID`, `VIP`, `CCTV`) | Read as a word instead of letters (or vice versa) | Test or hyphenate/spell if needed (`K-I` or `künstliche Intelligenz`, `Ausweis` instead of `ID`) |
| English loanwords in German (`Safe`, `Error`, `Lockdown`, `Scanner`) | Sudden English voice shift | Use German where natural (`Computerfehler`, `Ausweis`, `Notausgang`) |
| Quotes around single words (`„Studie 51“`) | Odd intonation drop | Remove decorative quotes in TTS text; keep them only in subtitles/3D screens |
| Colons before spoken announcements | Great! Creates a crisp 0.25s beat | Keep colons before system quotes (`Der Computer meldet: Achtung!`) |

---

## 4. Word Budget Quick Reference (`2.6–2.9 words/sec`)

| Target Video Length | Spoken Words (excluding `[tags]`) | Notes |
|---|---|---|
| ~65 s *(minimum safe for TikTok DE)* | ~175–185 words | Add 1–2 `[pause]` tags for safety margin above 60 s |
| **~75–85 s *(sweet spot)*** | **~200–235 words** | Ideal balance of tension, twist, and completion rate |
| ~90–95 s *(rich twist story)* | ~240–265 words | Tighten filler so energy never sags in the middle |
