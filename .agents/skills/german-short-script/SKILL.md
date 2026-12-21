---
name: german-short-script
description: >-
  Architect, critique, polish, and voice-direct standalone German 2.5D animated
  Short scripts (65–110 s) using modular premise evolution, foreshadowing-payoff
  contracts, epistemic/plot-hole tracking, blind spoiler-forecasting & peer
  review, spoken German ("Sprechsprache") cadence, and ElevenLabs v4/v3 audio
  direction. Use whenever ideating, writing, auditing, or revising an episode's
  `SCRIPT.md`.
---

# German Short Story Architecture & ElevenLabs Voice Direction

End-to-end writers' room workflow for standalone German Shorts (**65–110 s**, strictly `> 60 s` for TikTok Creator Rewards DE):
**Premise Selection → Blueprint & Belief Ledger → Spoken German Draft → Blind Spoiler & Critic Audit → Validate**.

Never write a script in one single-shot pass from the first rough draft without locking the blueprint and logic first. Reusing proven/viral structures, settings, hooks, countdowns, twists, or formats from high-performing episodes is **explicitly encouraged** — double down on what works for the audience.

---

## Stage 1 · Premise Selection & Evolution

Choose the core premise for the episode:
- **Scaling a winning / viral pattern (or concrete user concept):** Lock the proven structure, hook formula, setting, or twist engine directly and tailor the specific scenario, stakes, and climax to make it hit even harder.
- **Brainstorming fresh options:** Open [references/narrative-mechanisms.md](references/narrative-mechanisms.md) as a toolkit and generate **3–4 premise candidates** (free to reuse any proven mechanism, setting, or ending style). For each candidate, state in 3–4 compact lines:
  1. **Mechanism + POV + Setting** (pick whichever POV fits the story best: `2nd-person Du`, `3rd-person observer`, or `1st-person`)
  2. **Core Engine & Rational Antagonist/Obstacle** (why every side's move makes 100% sense)
  3. **Suspense Lever** (countdown, narrowing options, or escalating physical/social pressure)
  4. **Climax Reinterpretation & Ending Engine**

Score candidates (`1–5`) on **Instant Clarity (`0–3 s`)**, **Logical Tightness**, **Twist Impact**, and **Visual 2.5D Tellability**. Optionally apply **1–2 Mutation Operators** from [references/narrative-mechanisms.md](references/narrative-mechanisms.md) to sharpen the winning premise's weakest slot, then present the shortlist to the user (or lock the winner if the user already gave a concrete idea and asked to run end-to-end).

---

## Stage 2 · Story Blueprint (Lock Before Writing Prose)

Fill Section 1 of `episodes/<slug>/SCRIPT.md` (matching `episodes/_template/SCRIPT.md`) **before** writing a single line of narration:

1. **Bookend Pair (`Opening ↔ Closing`):** Design Sentence #1 and the final reveal/line together so the ending meaningfully reframes the opening.
2. **Antagonist / Rival Rationality Check:** Write 1 sentence proving the rival/group's actions are completely rational from what *they* know. Zero cardboard villains shouting *"Netter Versuch!"* or doing stupid things just to push the plot.
3. **Foreshadowing–Payoff Contract (`CFPG`):** Register every key setup as a row:
   `| Clue ID | Planted Beat | Surface Reading | True Meaning | Payoff Beat |`
   Every planted clue must pay off, and every late reveal must have an honest physical setup earlier.
4. **Epistemic & World-State Ledger (`FACTTRACK`):** Map every beat's `Physical Reality`, `What POV Knows`, `What Rival Believes`, and `Viable Options Left`.
   - **Hard POV Honesty Rule:** Never narrate fake internal surprise (`[puzzled]`, `[dread]`, *"Du erstarrst!"*) for a trick that the POV character secretly engineered beforehand. If the protagonist is a hidden mastermind, **use 3rd-person observer** (like `ep05`, `ep11`, `ep15`) or report strictly observable physical actions without faking thoughts.
5. **100% Authentic German Localization:** Use natural modern German names (`Hannah`, `Sophie`, `Emma`, `Mia`, `Laura`, `Clara`, `Lukas`, `Jonas`, `Tobias`, `Katrin`, etc.) across all cast, signs, phones, and documents — zero Slavic or untranslated leftovers.

---

## Stage 3 · Spoken German ("Sprechsprache") & ElevenLabs Direction

Draft `~190–275` spoken words in `episodes/<slug>/SCRIPT.md` directly from the locked blueprint:

### Spoken German & TTS Hygiene
- **Immediate Live Hook (`0–5 s`):** Open inside concrete action, stakes, or a vivid contradiction. Never open with *"Stell dir vor…"* or *"Hast du dich jemals gefragt…"*.
- **Short beats & contrast:** Keep sentences to 1 idea (4–14 words). Alternate setup lines with crisp 2–5 word impact lines.
- **Active present tense (`Präsens`):** `"Die Wache sperrt die Tür"` beats `"Die Tür wird gesperrt"` *(past tense `Präteritum` is fine for fables/historical stories like `ep15`)*.
- **Natural pivots:** Prefer `doch / sofort / dann / aber / plötzlich` over stiff `jedoch / daraufhin / anschließend / dennoch`. Cut filler (`eigentlich`, `irgendwie`, `sozusagen`).
- **One story beat per paragraph** (2–4 sentences) so ElevenLabs resets breath cleanly.
- **ElevenLabs German pronunciation fixes (Performance Text only — keep crisp digits in Clean Subtitles & 3D screens):**
  - Spell out numbers & ordinals (`einundfünfzig`, `zehn Sekunden`, `Nummer sieben`).
  - Expand abbreviations & symbols (`z. B.` → `zum Beispiel`, `Nr.` → `Nummer`, `Min.` → `Minuten`, `%` → `Prozent`, `€` → `Euro`).
  - Replace English loanwords that trigger accent switches (`Error` → `Computerfehler`, `ID` → `Ausweis`, `Lockdown` → `Abriegelung`) unless intentional.
  - Strip decorative quotes around single words in TTS text; keep colons before announcements.

### ElevenLabs v4 / v3 Direction
- **Recommended settings:** `eleven_v4` (`stability: 0.35–0.45`, `similarity_boost: 0.75`) or `eleven_v3` (`Creative 0.0` / `Natural 0.5`). Older models read `[tags]` aloud.
- **Hard Tag Rules:**
  1. **English tags only** — never German (`[whispers]`, not `[flüstert]`). See [references/audio-tags.md](references/audio-tags.md).
  2. **No SSML** (`<break>` / `<prosody>`) — use `[pause]`, `[long pause]`, `…`, or `—`.
  3. **Restraint:** 8–16 tags per episode (~1 per mood shift, max 2 per sentence). Explicitly reset tone after `[cold, mechanical]` lines.
  4. **No SFX tags** (`[siren]`, `[door slams]`) — SFX are layered separately via `plinkfx` in `build_audio.py`.
  5. Use `ALL CAPS` sparingly on 1–2 stressed words (`NIE`, `ALLE`).

---

## Stage 4 · Blind Two-Stage Twist & Impact Audit (Before Audio!)

Never trust self-review in the same conversation context. Before generating voiceover or building 3D sets, run the blind viral-twist workflow via `run_workflow`:

- **ScriptPath:** `<workspace>/.agents/skills/german-short-script/scripts/blind_script_review.py`
- **Args:** `{"script_path": "episodes/<slug>/SCRIPT.md"}`

The workflow runs **3 independent blind agents in parallel** calibrated for real TikTok / YouTube Shorts viewers (1x speed — **NOT** forensic building-code nitpicking!):
1. **Two-Stage Blind Twist Forecaster:** Reads `~38%` first to test if the **mid-video twist (`38–68%`)** genuinely breaks expectations (`mid_twist_surprise`), then predicts the ending at `~68%` to test **ending unpredictability (`ending_surprise`, not spoiled by Guess #1)** and **Like/Rewatch Punch (`like_worthy_payoff`)**.
2. **Lightweight Viewer Sanity Checker:** Flags **ONLY** blatant, viewer-breaking contradictions an ordinary viewer would immediately spot on first watch (direct self-contradictions, broken basic math, or POV lies) — explicitly ignoring stylized Shorts conveniences (fire-code technicalities, exact stair/security travel seconds, etc.).
3. **Retention & Craft Editor:** Audits the `0–3 s` hook, pacing, mute visual clarity, and spoken German rhythm (`Sprechsprache`), returning at most 3 high-impact polish notes.

**Gate:** Revise only if the **mid-twist** (`< 6/10`) or **ending** (spoiled by Guess #1 or `< 6/10`) is predictable, **Like/Rewatch Punch** `< 7/10`, or a **blatant viewer-breaking contradiction** is flagged (max **1–2 targeted passes** — never over-polish into sterile realism).

---

## Stage 5 · Automated Voice Script Validation

Save both synchronized sections in `SCRIPT.md`:
1. **ElevenLabs Performance Script** (inline English `[audio tags]`, spelled-out German numbers).
2. **Clean Subtitle Reference** (no `[tags]`, crisp digits for `words.json` & `Subtitles.tsx`, `[SUB: TOP]` tags where macro props sit at the bottom).

Run the voice script validator and confirm **0 errors**:
```bash
python3 .agents/skills/german-short-script/scripts/validate_voice_script.py \
  episodes/<slug>/SCRIPT.md
```
