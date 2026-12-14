# ElevenLabs Audio Tags Reference (`eleven_v4` / `eleven_v3`)

> **Rule #1:** Always write tags in **English** inside `[square brackets]`, even when the narration text is in German. Eleven v3/v4 treat English tags as control metadata rather than spoken words.

---

## 1. Emotions & Psychological Tone

Best for Sci-Fi, Psychothriller, Dystopia, and Mystery narration:

| Tag | Vocal Effect | Good Moments in a Short |
|---|---|---|
| `[tense]` | Tight, suspenseful energy | Alarm starts, suspicion rises |
| `[uneasy]` | Subtle discomfort, wary delivery | First strange detail noticed |
| `[curious]` | Intrigued, leaning-in tone | Hook, discovering a clue |
| `[puzzled]` | Confused, questioning cadence | Paradox / numbers don't add up |
| `[anxious]` | Restless, faster breath, worry | Timer ticking down |
| `[urgent]` | Driving forward, high stakes | Escalation, running out of time |
| `[panicked]` | High stress, frantic edge | Crowd turns, trapped in airlock |
| `[fearful]` / `[scared]` | Vulnerable, shaken | Facing immediate danger |
| `[dread]` / `[ominous]` | Dark, foreboding weight | Realizing a trap or sinister truth |
| `[chilling]` | Cold, unsettling calm | Final twist / closing hook question |
| `[calm]` / `[softly]` | Grounded, open, gentle | False sense of safety / sudden blue sky |
| `[stunned]` / `[disbelieving]` | Breathless shock, slow processing | Twist reveal ("Doch es passiert nichts.") |
| `[somber]` / `[grim]` | Heavy, serious gravity | Consequences, isolation |
| `[sarcastic]` / `[ironic]` | Dry, biting undertone | Absurd dystopian rules |
| `[relieved]` | Exhaling tension | Brief false relief before Twist 2 |

---

## 2. Delivery, Volume & Pacing

Control projection and tempo inline (especially important on `eleven_v4`, where `speed` and `style` sliders are unavailable):

| Tag | Vocal Effect | Usage Notes |
|---|---|---|
| `[whispers]` | Close, quiet, secretive | Use for eerie reveals, crowds whispering, or final hook |
| `[quietly]` | Lowered volume without full whisper | Great for stunned aftermath or intimate moments |
| `[low voice]` | Deeper, serious, intimate | Strong opener for POV thriller hooks or mid-story dread |
| `[slowly]` | Deliberate, stretched cadence | Countdown beats, twist realizations |
| `[rushed]` / `[quickly]` | Accelerated tempo | Chaos, sudden action, trying to explain under pressure |
| `[breathless]` | Short of air, high physical tension | Pounding on a door, running, climax |
| `[flatly]` / `[deadpan]` | Emotionless, stripped of warmth | Clinical notes, bureaucratic horror |
| `[matter-of-fact]` | Neutral, observational | Scientists taking notes in the twist |
| `[cold, mechanical]` | Detached computer/system voice | Intercom, terminal, or AI announcements |
| `[authoritative]` | Firm, commanding | Commander giving orders |

---

## 3. Non-Verbal Human Reactions

Use **sparingly** (at most 1–2 per 90-second video) so they land as authentic accents rather than gimmicks:

| Tag | Effect | Best Use |
|---|---|---|
| `[sighs]` | Soft exhale of exhaustion or dread | Realizing there's no way out |
| `[exhales]` | Release of held breath | After surviving a fake climax |
| `[inhales sharply]` / `[gasps]` | Sudden shock intake | Split-second twist reveal |
| `[swallows]` / `[gulps]` | Nervous hesitation | Before reading a terrifying result |
| `[chuckles darkly]` | Subtle eerie laugh | Cynical or ironic dystopian turn |
| `[clears throat]` | Formal beat reset | Only for bureaucratic/presenter framing |

---

## 4. Pauses & Micro-Timing (No SSML!)

`eleven_v4` and `eleven_v3` do **not** support `<break time="..." />`. Use these instead:

| Technique | Effect | Example |
|---|---|---|
| `[pause]` | Short dramatic beat (~0.4–0.7 s) | `Doch es passiert nichts. [pause] Du öffnest die Augen.` |
| `[long pause]` | Heavy silence before a twist (~1.0–1.5 s) | `Fünf. Vier. Drei. [long pause] [quietly] Die Außenschleuse öffnet sich.` |
| `…` (ellipsis) | Trailing thought, hesitation | `Im Bunker sind wirklich… genau fünfzig Menschen.` |
| `—` (em-dash) | Sudden cut or sharp pivot | `Fünfzig Plätze — alle belegt.` |
| `CAPITALS` | Vocal stress on 1–2 key words | `Kein EINZIGER mehr.` / `Es gibt KEINE Katastrophe.` |
| Paragraph break | Natural breath reset between beats | Separate each narrative beat with a blank line |

---

## 5. Compound Tags (Natural Language)

Eleven v4/v3 understand short 2-word natural combinations when one word isn't specific enough:
- `[quietly, stunned]`
- `[cold, mechanical]`
- `[urgent, breathless]`
- `[calm, chilling]`
- `[low, ominous]`
- `[tense, hushed]`

Keep compound tags to **2–3 words max**. Long prose instructions inside brackets degrade performance.

---

## 6. Tags & Patterns to Avoid

1. **German tags:** `[flüstert]`, `[angespannt]`, `[Pause]`, `[schreit]` — **NEVER use.** Always English.
2. **SSML tags:** `<break time="1s"/>`, `<emphasis>`, `<prosody rate="fast">` — **NEVER use** on v3/v4.
3. **Sound-effect tags:** `[sirens]`, `[alarm]`, `[gunshot]`, `[door slams]`, `[applause]`, `[footsteps]` — **AVOID.** In this project, SFX are synthesized and mixed separately in `episodes/<slug>/audio/build_audio.py`. Letting TTS hallucinate SFX ruins clean ducking and audio mastering.
4. **Extreme shouting on calm voices:** `[screams]`, `[yelling furiously]` often distort or break voice identity on smooth narrative voices (like `Marc`). Prefer `[urgent]`, `[panicked]`, `[intense]` + punctuation (`!`).
5. **Tag stacking / spam:** Never put 3+ tags in one sentence (`[tense] [whispers] [slowly] ... [gasps] [panicked]`). The model destabilizes and produces pacing glitches.
6. **Forgetting to reset tone:** After tagging a system quote `[cold, mechanical]`, the next narrator sentence can stay robotic unless you reset with `[tense]`, `[urgent]`, or `[calm]`.
