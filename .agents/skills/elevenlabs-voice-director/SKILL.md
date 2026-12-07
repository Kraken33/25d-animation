---
name: elevenlabs-voice-director
description: >-
  Convert plain narration text into expressive, performance-directed scripts for
  ElevenLabs Eleven v4 and Eleven v3 models using inline English audio tags,
  emotional arcs, pacing cues, and German TTS normalization. Use when preparing
  or upgrading voiceover text in SCRIPT.md, adding emotions or delivery marks
  for ElevenLabs, or directing vocal performance for a video episode.
---

# ElevenLabs Voice Director (`eleven_v4` / `eleven_v3`)

Turn flat voiceover scripts into cinema-grade, emotionally dynamic narration for ElevenLabs while keeping `voice.wav` clean for mixing and keeping subtitles free of tag leaks.

## Prerequisites & Model Settings

Audio tags **only work on `eleven_v4`, `eleven_v4_turbo`, and `eleven_v3`**. Older models (`eleven_multilingual_v2`, `eleven_flash_v2_5`) will read `[whispers]` literally out loud.

Always include recommended generation settings at the top of the directed script:

| Setting | `eleven_v4` (Recommended) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.35–0.45` *(lower = stronger tag response)* | Creative (`0.0`) or Natural (`0.5`) — **never** Robust (`1.0`) |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Not supported on v4 *(control via tags & punctuation)* | Optional (`style` `0.0–0.2`) |

> If tags seem ignored in generation, lower `stability` first before adding more tags.

---

## Workflow

### Step 1: Read the Source Script & Context
1. Read the episode's `SCRIPT.md` (and `audio/cues.md` if present) to understand the 7-beat arc, tone, and where SFX/music carry the drama.
2. Identify the narrator's voice profile (e.g., calm narrative male voice). Match tag intensity to what that voice can perform convincingly.
3. If the plain German text feels stiff, overly literary, or lacks spoken rhythm, run the `spoken-script-polish` skill **first** before adding audio tags.

### Step 2: Map the Emotional Arc
Consult [references/beat-arc-guide.md](references/beat-arc-guide.md) to assign a clear vocal progression across the episode's beats instead of keeping one flat mood:
- **Hook (0–4 s):** Intimate, urgent, or intriguing pull-in (`[intense, low voice]` or `[curious]`).
- **Rule & Timer (4–15 s):** Crisp narrative setup; contrast system/computer announcements with `[cold, flatly]` or `[mechanical, detached]`.
- **Escalation 1 (15–35 s):** Rising suspicion and unease (`[uneasy]`, `[tense]`, `[whispers]`).
- **Escalation 2 (35–55 s):** Disbelief shifting into pressure and panic (`[puzzled]` → `[urgent]` → `[panicked]`).
- **Climax (55–68 s):** Peak breathlessness, clipped rhythm, countdown tension (`[breathless, urgent]`, short beats, `[pause]`).
- **Twist 1 (68–82 s):** Sudden tonal drop into eerie calm or stunned disbelief (`[long pause] [quietly, stunned]` or `[calm, soft]`).
- **Twist 2 / Loop-End (82–95 s):** Chilling realization and lingering final question (`[cold, matter-of-fact]` → `[chilling, quietly]`).

### Step 3: Apply Audio Tags & Punctuation
Consult [references/audio-tags.md](references/audio-tags.md) for the vetted tag catalog and follow these hard rules:

1. **English tags only — even inside German text.**
   - Good: `[whispers] Doch die Menge beginnt schon zu flüstern.`
   - Bad: `[flüstert] Doch die Menge beginnt schon zu flüstern.` *(German tags often fail or get spoken aloud.)*
2. **No SSML tags.** Never use `<break time="1s" />` or `<prosody>`. Use `[pause]`, `[long pause]`, ellipses (`…`), or em-dashes (`—`).
3. **Restraint beats spam.**
   - Aim for **1 tag per beat/mood shift** (typically 8–16 tags total for a 75–95 s short).
   - Never exceed **2 tags in a single sentence**. Tags persist until a new tag or natural shift overrides them.
4. **No SFX tags in voiceover.** Do **not** use `[siren]`, `[gunshot]`, `[door slams]`, or `[applause]`. This project layers bespoke SFX in `episodes/<slug>/audio/build_audio.py`; keep `voice.wav` strictly vocal.
5. **Punctuation drives micro-pacing:**
   - `…` (ellipsis) for hesitation, eerie realization, or trailing off.
   - `—` (em-dash) for sudden interruptions or sharp pivots.
   - `CAPITALS` sparingly on single high-impact words for vocal stress (e.g., `NICHTS`, `GENAU fünfzig`, `ZUGRIFF VERWEIGERT`). Never write whole sentences in ALL CAPS.
6. **Reset after in-story quotes.** If you tag a computer/intercom line with `[cold, mechanical]`, explicitly reset the narrator's tone on the next line (e.g., `[tense]` or `[urgent]`).
7. **German TTS pronunciation hygiene:**
   - Spell out numbers (`einundfünfzig`, `neunundvierzig`, `zehn`) in the ElevenLabs text so German pronunciation is 100% clean.
   - Spell out symbols and abbreviations (`Prozent`, `Nummer sieben`, `Minuten`).

### Step 4: Output Both Versions
Always deliver **two synchronized outputs** (or sections in `SCRIPT.md`):
1. **ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)** — contains `[audio tags]`, pacing punctuation, emphasis, and spelled-out German numbers. Ready to copy-paste into ElevenLabs or pass to the API.
2. **Clean Subtitle Reference** — stripped of all `[tags]` and using crisp digits (`50`, `51`, `49`) so `build_words.py` and `Subtitles.tsx` never display bracketed tags on screen.

### Step 5: Validate Before Finishing
Run the validator script on the generated ElevenLabs performance text:

```bash
python3 .agents/skills/elevenlabs-voice-director/scripts/validate_voice_script.py <path-to-script-or-markdown>
```

Check that the validator reports:
- **0 errors** (no SSML, no unclosed brackets, no German tags, no SFX tags).
- **Tag density** within healthy bounds (~1–2 tags per paragraph, max 2 per sentence).
- **Estimated duration** in the channel target window (**65–95 s** at ~2.7 words/sec, strictly `>60 s` for TikTok Creator Rewards DE).
- Review the generated **clean subtitle preview** to confirm no stray brackets remain.

## References
- [Audio Tag Catalog & Pitfalls](references/audio-tags.md)
- [7-Beat Emotional Arc Guide (with German Before/After)](references/beat-arc-guide.md)
- [Validator Script](scripts/validate_voice_script.py)
