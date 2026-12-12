---
name: viral-story-screenwriting
description: >-
  Architect high-retention 95–110 s standalone German 2.5D animated Short scripts from
  a raw idea or premise before voice polishing. Fuses classical screenwriting dramaturgy
  (Egri premise-as-tyrant, McKee polarity value-turns, Truby 7-step organic spine,
  Chekhov plant-and-payoff; adapted from jtydhr88/screenwriting-skills, MIT) with our
  channel's quantitative retention funnel (`ANALYTICS_BENCHMARKS.md`, `AGENTS.md`):
  0–3 s Du-Form number hook, 38–55 s mid-anomaly, 0.8–1.2 s silence drop before
  paradigm-shift twist, diegetic mute-readable screens, and 3 rotating ending engines.
  Use FIRST whenever brainstorming an episode concept, designing a plot twist, writing
  a new `SCRIPT.md`, or diagnosing why a draft feels flat or predictable.
---

# Viral Story Screenwriting & Dramaturgy (`95–110 s` Standalone German Shorts)

Use this skill **FIRST** when creating any new episode (`ep08+`) or fixing a weak plot — **before** running `spoken-script-polish` (Stage 2) and `elevenlabs-voice-director` (Stage 3).

```text
[Raw Idea / Theme]
        │
        ▼  1. viral-story-screenwriting  (THIS SKILL: premise, polarity turns, Chekhov clue, 5-act beat sheet + German draft)
        ▼  2. spoken-script-polish       (Sprechsprache rhythm, active present tense, TTS pronunciation hygiene)
        ▼  3. elevenlabs-voice-director  (inline English [audio tags], pacing, silence drops, validation)
```

---

## 1. Pre-Writing Gate (5 Non-Negotiable Checks)

Before writing a single line of narration, lock these 5 items in a brief **Story Bible Header**:

1. **One Premise as Tyrant (Egri):** Write the story's single governing rule in one line:
   `[Concrete Bizarre Rule + Number] + [Escalating Pressure] → [Irreversible Paradigm-Shift Twist]`.
   Every beat must prove this ONE premise. Cut any subplot, backstory, or joke that doesn't serve it.
2. **Closed / Endgame Opening (In Media Res):** Never open with lore or backstory ("Im Jahr 2089..."). Drop the viewer directly into the live crisis at **`0.00–0.10 s`** in **2nd-person `Du`-Form** (`"Du wachst auf..."`, `"Auf deiner Stirn blinkt..."`, `"Vor dir stehen..."`).
3. **Hidden-in-Plain-Sight Chekhov Clue (Rewatch Engine):** Plant **1 concrete visual or verbal detail in `0–18 s`** that looks innocent on watch #1, then **completely flips meaning** at the `75–95 s` twist — triggering instant rewatches!
4. **100% Standalone & Monetization-Safe:**
   - **NEVER** split into `"Teil 2 / Part 2"` cliffhangers.
   - Verify real-world topical freshness (never frame an already-released event as upcoming).
   - Keep **structural retention mechanics ONLY** — never copy settings, props, outfits, or beats from reference channels.
5. **Select 1 of the 3 Proven Ending Engines** (rotate across consecutive episodes):
   - **Engine A — World-Flip / Loop Reveal:** Reframing the entire world/premise (max reach & rewatches).
   - **Engine B — Open Riddle / Binary Choice (`?`):** Forces the viewer to solve a logic gap or pick side A vs B (`3–6×` comments/1k views).
   - **Engine C — Emotional Payoff + Lore Whisper:** Heart-tugging sacrifice/truth + 1 mysterious final detail (highest like rate).

---

## 2. The 5-Act `95–110 s` Retention Blueprint (`230–275` German Words)

Target **`140–160 WPM`** (`2.35–2.65 words/sec`) + deliberate pauses = **`95–110 s`** master duration (`> 60 s` mandatory, avoid `< 75 s`).

| Act / Zone | Time Window | Word Budget | Polarity Turn (McKee) | Mandatory Story & Production Beats |
|---|---|---:|---|---|
| **Act 1 · Stop-Scroll Hook** | `0–10 s` *(0–3 s critical!)* | **25–31 w** *(9–10 w in 0–3 s)* | `0 → −` (Instant Trap) | Start speech at `0.00–0.10 s`. Bizarre rule + measurable number in `Du`-Form. **Plant Chekhov Clue #1** + giant diegetic 3D screen/number (`camCraft` `jumpCutPunchIn`). |
| **Act 2 · Obvious Plan Fails** | `10–38 s` | **65–80 w** | `− → + → −−` (Escalation) | Protagonist tries the logical Plan #1 (`Truby` Desire + Plan). Brief false hope (`+`), immediately crushed by a harder rule or antagonist (`−−`). Every visual beat stays mute-readable. |
| **Act 3 · Mid-Anomaly Break** | `38–55 s` *(Drop-off zone!)* | **40–50 w** | `−− → ?!` (**Mandatory Pattern Interrupt**) | **Re-accelerate cut pace (`33–48 cuts/min`).** Introduce a shocking logical contradiction or **false relief** that breaks the expected trajectory (e.g., manual recount contradicts monitor, frozen CCTV bird, unexpected ally turns strange). |
| **Act 4 · Crisis & Silence Drop** | `55–75 s` | **45–55 w** | `?! → −−−` (All-Is-Lost Showdown) | Ticking clock hits critical threshold (`3… 2… 1` / `10 → 1`). Protagonist is forced into an irreversible choice. End Act 4 with a scripted **`[0.8–1.2 s HARD TOTAL SILENCE DROP]`** right before the reveal line! |
| **Act 5 · Paradigm-Shift Twist & Tail** | `75–108 s` | **45–60 w** | `−−− → ⚡` (**Irreversible Flip**) | **Deliberately decelerate cuts (`24–30 cuts/min`)** + strongest dark↔bright lighting shock (`klausShade` mood flip) + optional single `camCraft` `bulletTimeClock` or `crashZoomPunch`. Pay off the `0–18 s` Chekhov Clue! Close with chosen Ending Engine + **`1.5–2.2 s` silent visual tail hold**. |

---

## 3. McKee Polarity Audit & Diagnostic Checklist

Before handing the draft to `spoken-script-polish`, run these 6 ruthless dramaturgy checks:

1. **Polarity Turn Test (McKee):** Mark every beat's opening and closing value (`+` safe/hopeful vs `−` trapped/doomed). If ANY beat begins and ends on the same polarity (e.g. `− → −`), it is filler exposition — **delete it or inject a reversal!**
2. **The Mute Test:** Read ONLY the visual/diegetic screen cues (`[SCREEN: ...]`, `[PROP: ...]`, `[ACTING: ...]`). Can a viewer on mute understand the rule, the mid-anomaly, and the final flip? If not, convert abstract narration into a concrete in-world visual proof!
3. **Rule of One-Sentence Beats (Truby Accordion):** In a 100 s Short, every sentence must either **raise stakes**, **reveal a clue**, or **flip expectations**. Zero generic transitions ("Die Zeit vergeht...", "Du denkst kurz nach...").
4. **Word-Count & Hook-Timing Check:**
   - First `0–3 s` sentence = **9–10 words max**, contains a **concrete number**, opens in **`Du`-Form**.
   - First `0–10 s` = **25–31 words**.
   - Total script = **230–275 words** (`~95–110 s` with dramatic pauses).
5. **Chekhov Rewatch Check:** Does the twist at `80 s` genuinely re-contextualize something the audience ALREADY saw or heard in `0–18 s`? (A twist that comes out of nowhere feels cheap; a twist that explains an early oddity triggers 2× rewatches!)
6. **Production Hooks Embedded:** Tag key moments in `SCRIPT.md` right next to the narration so downstream stages stay locked:
   - `[SCREEN: 50 → 49]` (diegetic HUD / `drawDigitRollCanvas`)
   - `[SILENCE: 1.0s]` (hard BGM/SFX drop before twist)
   - `[CAM: JumpCutPunchIn / BulletTime / CrashZoom]` (`camCraft.ts`)
   - `[ACTING: beatDoubleTake / beatHeadTurnArc / beatSigh]` (`charMotion.ts`)
   - `[SFX: plinkfx horror-sting / door-heavy / warning]` (`dsp.py`)

---

## 4. Deep Dramaturgy Reference

For premise formulas, the 6 proven viral Short premise archetypes, Chekhov clue planting patterns, and twist-engineering templates, read [references/dramaturgy-engines.md](references/dramaturgy-engines.md).
