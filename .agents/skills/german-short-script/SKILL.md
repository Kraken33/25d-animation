---
name: german-short-script
description: >-
  Write, polish, and voice-direct standalone German 2.5D animated Short scripts
  (65–110 s) from raw idea to ElevenLabs v4/v3 performance text with inline
  English audio tags, spoken German ("Sprechsprache") cadence, TTS pronunciation
  hygiene, and clean subtitle text. Use whenever creating or revising an
  episode's `SCRIPT.md` or directing narration for ElevenLabs.
---

# German Short Scriptwriting & ElevenLabs Voice Direction

Single end-to-end workflow for standalone German POV Shorts (**65–110 s**, strictly `> 60 s` for TikTok Creator Rewards DE): **Story & Twist → Spoken German → ElevenLabs Direction → Validate**.

---

## 1. Story & Structure (`~190–275` Spoken Words)

1. **One Governing Premise:** `[Concrete Bizarre Rule + Number] + [Escalating Pressure] → [Irreversible Twist]`. Cut any backstory or subplot that doesn't serve it.
2. **In Media Res Opening (`0–10 s`):** Drop directly into the live conflict in **2nd-person `Du`-Form** (`"Du wachst auf..."`, `"Vor dir stehen..."`). Zero throat-clearing intros (*"Hast du dich jemals gefragt..."*).
3. **Plant a Chekhov Clue (`0–18 s`):** Hide 1 concrete visual or verbal detail early that flips meaning at the climax — earning rewatches.
4. **Mute-Readable Visuals:** Tag key in-world visual beats right in `SCRIPT.md` (`[SCREEN: 50 → 49]`, `[PROP: ...]`) so the stakes read even on mute.
5. **5-Act Spine:**
   - **Act 1 · Hook (`0–10 s`):** Immediate rule/paradox + measurable number + Clue #1.
   - **Act 2 · First Plan Fails (`10–38 s`):** Logical attempt brings brief hope (`+`), then gets crushed (`−−`).
   - **Act 3 · Mid-Anomaly (`38–55 s`):** Unexpected glitch, loophole, or false relief (`?!`) breaks the pattern.
   - **Act 4 · Crisis (`55–75 s`):** Ticking clock hits zero; irreversible choice + brief `[pause]` / tension drop before the reveal.
   - **Act 5 · Paradigm-Shift Twist & Comment Hook (`75–108 s`):** Pay off Clue #1 and invert the premise. **Always 100% standalone** (never `"Teil 2 folgt"` cliffhangers). For maximum TikTok & YouTube Shorts engagement, strongly favor **interactive comment-trigger endings** (e.g. an unheard whisper in someone's ear → *"Schreib in die Kommentare, was du ihm zugeflüstert hast!"*, an impossible moral choice, or *"Wie hättest du dich entschieden?"*), rotating occasionally with *World-Flip/Loop Reveals* or *Open Riddles (`?`)*.
6. **100% Authentic German Names & Localization:** Whenever adapting a foreign or Russian reference story, replace every single character name, on-screen smartphone contact, room sign, and chart label with natural modern German names (`Hannah`, `Sophie`, `Emma`, `Mia`, `Laura`, `Clara`, `Lukas`, `Jonas`, etc.) — never leave Slavic or untranslated names in the script or visual tags.

---

## 2. Spoken German ("Sprechsprache") & TTS Hygiene

Rewrite stiff written prose into breathable spoken narration before adding tags:
- **Short beats & contrast:** Keep sentences to 1 idea (4–14 words). Alternate setup sentences with 2–4 word impact punches (*"Kein Einziger mehr."* / *"Fünf. Vier. Drei."*).
- **Active present tense (`Präsens`):** `"Die Wachen packen dich"` beats `"Du wirst gepackt"`.
- **Natural pivots:** Replace `jedoch / daraufhin / anschließend / dennoch` with `doch / sofort / dann / und plötzlich / aber`. Cut filler (`eigentlich`, `irgendwie`, `sozusagen`).
- **One story beat per paragraph** (2–4 sentences) so ElevenLabs resets breath cleanly.
- **ElevenLabs German pronunciation fixes (TTS text only — keep digits for subtitles/3D screens):**
  - Spell out numbers & ordinals (`einundfünfzig`, `zehn Sekunden`, `Nummer sieben`).
  - Expand abbreviations & symbols (`z. B.` → `zum Beispiel`, `Nr.` → `Nummer`, `Min.` → `Minuten`, `%` → `Prozent`, `€` → `Euro`).
  - Replace English loanwords that trigger accent switches (`Error` → `Computerfehler`, `ID` → `Ausweis`, `Lockdown` → `Abriegelung`) unless intentional.
  - Strip decorative quotes around single words in TTS text; keep colons before system announcements (`Der Computer meldet: Achtung!`).

---

## 3. ElevenLabs Direction (`eleven_v4` / `eleven_v3`)

Recommended settings: **Model `eleven_v4`** (`stability: 0.35–0.45`, `similarity_boost: 0.75`) or **`eleven_v3`** (`Creative 0.0` / `Natural 0.5`). Older models read `[tags]` out loud!

### Emotional Arc
- **Hook:** High-presence pull-in (`[urgent]`, `[intense]`, or `[curious]`).
- **Rule & System:** Steady narrator; contrast computer/intercom lines with `[cold, mechanical]` or `[flatly]`, then **explicitly reset** the narrator's tone on the next line.
- **Escalation → Climax:** `[uneasy]` / `[tense]` → `[puzzled]` → `[urgent]` / `[panicked]` / `[breathless]`.
- **Twist & Ending:** Sharp tonal drop (`[long pause] [quietly, stunned]` → `[cold, matter-of-fact]` → `[chilling, quietly]`).

### Hard Tag Rules
1. **English tags only** — never German (`[whispers]`, not `[flüstert]`). See [references/audio-tags.md](references/audio-tags.md).
2. **No SSML** (`<break>` / `<prosody>`) — use `[pause]`, `[long pause]`, `…`, or `—`.
3. **Restraint:** 8–16 tags per episode (~1 per mood shift, max 2 per sentence).
4. **No SFX tags** (`[siren]`, `[door slams]`) — SFX are layered separately via `plinkfx` in `build_audio.py`.
5. Use `ALL CAPS` sparingly on single stressed words only (`NICHTS`, `GENAU fünfzig`).

---

## 4. Dual Output & Validation

Always save two synchronized sections in `SCRIPT.md`:
1. **ElevenLabs Performance Text** (with `[audio tags]` and spelled-out German numbers).
2. **Clean Subtitle Reference** (no `[tags]`, crisp digits `50`, `51`, `49` for `words.json` / `Subtitles.tsx`).

Validate before generating audio:
```bash
python3 .agents/skills/german-short-script/scripts/validate_voice_script.py <path-to-script>
```
Confirm **0 errors** (no SSML, German tags, unclosed brackets, or SFX tags) and estimated duration `> 60 s`.
