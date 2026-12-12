---
name: spoken-script-polish
description: >-
  Rewrite or polish plain German narration into voice-first spoken German
  ("Sprechsprache") optimized for ElevenLabs text-to-speech and 65-95s viral
  Shorts (YouTube Shorts, TikTok DE, Reels). Use before adding ElevenLabs audio
  tags when a draft script sounds robotic, overly written, flat in rhythm, or
  contains German TTS pronunciation traps.
---

# Spoken German Script Polish (Voice-First Narration)

Audio tags can only amplify good spoken cadence — they cannot rescue stiff, written-style prose ("Schriftsprache"). Use this skill to rewrite plain drafts into punchy, breathable **spoken German** built for high-retention 65–95 s POV Shorts, then hand off to `elevenlabs-voice-director` for emotional `[audio tags]`.

## When to Run This Skill
- Right after drafting a new episode's `SCRIPT.md` before directing it for ElevenLabs.
- Whenever a generated voiceover sounds monotonous, rushed, or awkward even with good voice settings.
- When adapting an English/Russian story outline into natural spoken German (`Du`-Form, POV).

---

## Step-by-Step Rewrite Procedure

### 1. Lock the Duration & Word Budget
- Target **230–275 spoken words** (yields **~95–110 seconds** at 140–160 WPM / 2.35–2.65 words/sec, plus natural pauses and the `0.8–1.2 s` pre-twist silence drop — aligned with `ANALYTICS_BENCHMARKS.md` & `AGENTS.md`).
- Strictly keep spoken duration **>60 seconds** (required for TikTok Creator Rewards DE) and avoid `< 75 seconds`.

### 2. Convert "Schriftsprache" into "Sprechsprache"
Consult [references/german-tts-rhythm.md](references/german-tts-rhythm.md) and apply these edits:
- **Split nested clauses (`Schachtelsätze`):** Keep sentences to 1 idea (4–14 words). One breath = one sentence.
- **Prefer active present tense (`Präsens`):** `"Die Wachen packen dich"` beats `"Du wirst von den Wachen gepackt"`.
- **Replace formal connectors** (`jedoch`, `daraufhin`, `dennoch`, `anschließend`) with natural spoken pivots (`Doch`, `Und plötzlich`, `Sofort`, `Dann`, `Aber`).
- **Cut filler adverbs** that weaken dramatic impact (`eigentlich`, `irgendwie`, `sozusagen`, `ziemlich`).

### 3. Engineer Sentence-Length Contrast (The Shorts Cadence)
Alternate setup sentences with sharp 2–4 word impact hits so the voice naturally rises and drops without sounding sing-song:
- **Setup (10–15 words):** `"Du schlägst vor, alle per Hand nachzuzählen. Im Bunker sind wirklich genau fünfzig Menschen."`
- **Impact hit (2–4 words):** `"Kein Einziger mehr."`
- **Pivot:** `"Doch der Bildschirm zeigt weiter einundfünfzig."`

### 4. Eliminate German TTS Pronunciation Traps
Check every line against [references/german-tts-rhythm.md](references/german-tts-rhythm.md):
- **Numbers & ordinals:** Spell out (`einundfünfzig`, `neunundvierzig`, `zehn`, `erster`) in the TTS text. Keep digits (`51`, `49`, `10`) for subtitles and 3D screens.
- **Abbreviations:** Expand `z. B.` → `zum Beispiel`, `ca.` → `etwa`, `Nr.` → `Nummer`, `Min.` → `Minuten`, `Sek.` → `Sekunden`, `%` → `Prozent`.
- **Anglicisms / loanwords:** Watch out for English words embedded in German sentences that trigger accent switches (`Countdown`, `Admin`, `System-Error`). Replace with crisp German equivalents (`Timer`, `Computerfehler`, `Zugriff verweigert`) unless intentional.
- **Consonant clusters & tongue-twisters:** Read aloud mentally; simplify awkward chains (`Stahlschleusenschließmechanismus` → `die Stahltür der Schleuse`).

### 5. Structure Paragraphs as Breathable Story Beats
- Put **one beat per paragraph** (2–4 sentences each) so ElevenLabs resets breathing cleanly at beat boundaries.
- Anchor the opening hook (`0–4 s`) in 1–2 immediate sentences (`"Stell dir vor: ..."`).
- End with a short, open loop/comment question (`6–12 words`) that invites rewatches and comments.

### 6. Hand Off to Voice Direction
Once the spoken rhythm and pronunciation hygiene are clean, invoke **`elevenlabs-voice-director`** to add inline English `[audio tags]`, emotional arc shifts, emphasis, and run `validate_voice_script.py`.

## References
- [German TTS Rhythm & Pronunciation Rules](references/german-tts-rhythm.md)
