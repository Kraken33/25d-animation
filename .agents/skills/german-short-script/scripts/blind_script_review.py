"""
Blind Multi-Critic & Two-Stage Twist Forecaster for Viral Shorts (for `run_workflow`).

Calibrated specifically for TikTok / YouTube Shorts (65–110 s) viral impact:
1. Two-Stage Blind Twist Forecaster (acting as a normal sharp Shorts viewer at 1x speed):
   - Stage A (~35% -> ~65%): Tests whether the MID-VIDEO TWIST is genuinely unexpected and
     re-accelerates retention.
   - Stage B (~65% -> 100%): Tests whether the FINAL ENDING is unpredictable (not spoiled
     by Guess #1) and delivers a high-like/rewatch payoff.
2. Viewer-Level Sanity Check (Lightweight — NOT a forensic courtroom!):
   - Flags ONLY blatant contradictions an ordinary viewer would immediately spot on first
     watch (e.g., direct factual self-contradictions, obvious broken math, or 2nd-person
     POV lying about its own secret scheme).
   - Explicitly ignores stylized Shorts suspension-of-disbelief details (fire-code realism,
     exact travel/response timings, minor physics conveniences).
3. Retention, Spoken German & Like-Trigger Critic:
   - Evaluates 0–3 s hook, mid-video escalation, crisp German Sprechsprache, and whether
     the climax actually makes viewers tap Like / Comment / Rewatch.

Invoke via `run_workflow`:
    ScriptPath: "/Users/vanluv/develop/videos/project1/.agents/skills/german-short-script/scripts/blind_script_review.py"
    Args: {"script_path": "episodes/<slug>/SCRIPT.md"}
"""
import json
import re
from pathlib import Path

script_rel = args.get("script_path")
if not script_rel:
    raise ValueError("Missing required arg: script_path (e.g. 'episodes/ep21-aufzug-raub/SCRIPT.md')")

root = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
script_file = (root / script_rel) if not Path(script_rel).is_absolute() else Path(script_rel)
if not script_file.exists():
    raise FileNotFoundError(f"Script file not found: {script_file}")

raw_md = script_file.read_text(encoding="utf-8")


# Extract ONLY the spoken ElevenLabs / Performance fenced block (never leak Story Bible / Blueprint!)
def extract_performance_block(md_text: str) -> str:
    sections = list(re.finditer(r"(?im)^##\s+([^\n]+)\n(.*?)(?=^##\s|\Z)", md_text, flags=re.S))
    for m in sections:
        heading = m.group(1).lower()
        body = m.group(2)
        if any(k in heading for k in ("performance", "sprechertext", "voice script", "elevenlabs")):
            blk = re.search(r"```(?:text|txt)?\s*\n(.*?)\n```", body, flags=re.S)
            if blk:
                return blk.group(1).strip()
    blk = re.search(r"```(?:text|txt)?\s*\n(.*?)\n```", md_text, flags=re.S)
    if blk:
        return blk.group(1).strip()
    raise ValueError("Could not find a ```text performance script block — refusing to leak Story Bible to blind forecaster.")


perf_raw = extract_performance_block(raw_md)


def strip_tags(txt: str) -> str:
    s = re.sub(r"\[[^\]]*\]", "", txt)
    s = re.sub(r"[ \t]{2,}", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    return s.strip()


clean_story = strip_tags(perf_raw)
paragraphs = [p.strip() for p in re.split(r"\n\s*\n", clean_story) if p.strip()]
mid_cut = max(1, int(len(paragraphs) * 0.38))
end_cut = max(mid_cut + 1, int(len(paragraphs) * 0.68))

part1_setup = "\n\n".join(paragraphs[:mid_cut])
part2_mid = "\n\n".join(paragraphs[mid_cut:end_cut])
part3_end = "\n\n".join(paragraphs[end_cut:])

phase("Blind Parallel Review (Shorts Twist & Impact)")


# 1. Two-Stage Blind Twist Forecaster (Mid-Twist + Ending Unpredictability)
async def run_forecaster():
    fc = agent(
        prompt=(
            "You are a normal, sharp TikTok / YouTube Shorts viewer watching a 90-second German thriller "
            "in real time at 1x speed (NOT a forensic detective pausing to analyze building codes). "
            "Do NOT read any workspace files. React naturally and honestly based strictly on the text shown."
        ),
        role="Blind Twist Forecaster",
        type_name="research",
    )
    t1 = await fc(
        f"Here is ONLY the opening ~38% of an untitled German Short:\n\n"
        f"---\n{part1_setup}\n---\n\n"
        "As a scrolling viewer:\n"
        "1. What do you expect will happen NEXT in the middle of the video? (1–2 sentences)\n"
        "2. How hooked are you right now (0-10)?",
        schema={
            "type": "object",
            "properties": {
                "expected_mid_turn": {"type": "string"},
                "opening_curiosity_0_to_10": {"type": "number"},
            },
            "required": ["expected_mid_turn", "opening_curiosity_0_to_10"],
        },
    )
    t2 = await fc(
        f"Now here is the MIDDLE of the video (~38%–68%):\n\n"
        f"---\n{part2_mid}\n---\n\n"
        "Evaluate the mid-video turn and forecast the ending:\n"
        "1. Mid-twist surprise (0-10): Did the middle break your expectation and spike curiosity?\n"
        "2. Predict the 2 most likely ENDINGS from here (guess_1 = #1 gut expectation, guess_2 = backup).\n"
        "3. How tense/eager are you to watch to the very last second (0-10)?",
        schema={
            "type": "object",
            "properties": {
                "mid_twist_surprise_0_to_10": {"type": "number"},
                "mid_twist_note": {"type": "string"},
                "ending_guess_1": {"type": "string"},
                "ending_guess_2": {"type": "string"},
                "midstory_tension_0_to_10": {"type": "number"},
            },
            "required": [
                "mid_twist_surprise_0_to_10",
                "mid_twist_note",
                "ending_guess_1",
                "ending_guess_2",
                "midstory_tension_0_to_10",
            ],
        },
    )
    t3 = await fc(
        f"Now here is the ACTUAL ENDING:\n\n"
        f"---\n{part3_end}\n---\n\n"
        "Evaluate honestly as a Shorts viewer:\n"
        "1. Did your ending_guess_1 basically predict this ending? (true/false)\n"
        "2. Ending surprise (0-10): How genuinely unexpected was the payoff?\n"
        "3. Like & Rewatch Punch (0-10): Does this ending deliver a 'WHOA / smart / chills' hit that makes you tap Like, rewatch, or comment?\n"
        "4. One short, practical tip to make the mid-twist or ending hit even harder (if needed).",
        schema={
            "type": "object",
            "properties": {
                "ending_spoiled_by_guess_1": {"type": "boolean"},
                "ending_surprise_0_to_10": {"type": "number"},
                "like_worthy_payoff_0_to_10": {"type": "number"},
                "verdict": {"type": "string"},
                "sharpest_upgrade": {"type": "string"},
            },
            "required": [
                "ending_spoiled_by_guess_1",
                "ending_surprise_0_to_10",
                "like_worthy_payoff_0_to_10",
                "verdict",
                "sharpest_upgrade",
            ],
        },
    )
    del fc
    return {"stage1_opening": t1, "stage2_mid": t2, "stage3_ending": t3}


# 2. Lightweight Viewer-Level Sanity Check (NO nitpicking!)
async def run_sanity_check():
    return await agent(
        prompt=(
            "You are a pragmatic Shorts story editor checking a 90-second German thriller ONLY for "
            "blatant, viewer-breaking contradictions — the kind an average viewer immediately calls out "
            "on a single watch (e.g., direct self-contradictions like 'two men ripped it away' vs. 'he gave it voluntarily', "
            "broken basic arithmetic, or a 2nd-person narrator lying about a secret trick 'Du' engineered).\n\n"
            "IMPORTANT — DO NOT NITPICK:\n"
            "- Viral Shorts use stylized thriller shorthand (like Squid Game, Money Heist, or Black Mirror).\n"
            "- IGNORE real-world fire-code technicalities, exact stair/elevator transit seconds, security response speed, "
            "average adult body-weight statistics, or minor heist-movie conveniences.\n"
            "- Only put an issue in `blatant_viewer_breakers` if a normal viewer watching once would genuinely say 'Wait, that directly contradicts what you just said!'.\n\n"
            f"Script:\n---\n{perf_raw}\n---"
        ),
        role="Viewer Sanity Checker",
        type_name="research",
        schema={
            "type": "object",
            "properties": {
                "sanity_score_0_to_10": {"type": "number"},
                "pov_cheat_detected": {"type": "boolean"},
                "blatant_viewer_breakers": {"type": "array", "items": {"type": "string"}},
                "optional_polish": {"type": "array", "items": {"type": "string"}},
            },
            "required": [
                "sanity_score_0_to_10",
                "pov_cheat_detected",
                "blatant_viewer_breakers",
                "optional_polish",
            ],
        },
    )


# 3. Short-Form Retention, Spoken German & Like-Trigger Critic
async def run_craft_critic():
    return await agent(
        prompt=(
            "You are a German YouTube Shorts / TikTok Retention & Viral Craft Editor. "
            "Do NOT read any workspace files. Judge this 90-second script purely on scroll-stopping power, "
            "natural spoken German ('Sprechsprache'), and emotional/intellectual Like-worthiness.\n\n"
            f"Script:\n---\n{perf_raw}\n---\n\n"
            "Score (0-10) on:\n"
            "1. 0–3 s Hook Strength\n"
            "2. Pacing & Mute Visual Clarity\n"
            "3. Spoken German Rhythm ('Sprechsprache')\n"
            "List at most 3 high-impact polish notes (skip tiny nitpicks) and 1 optional punch-up."
        ),
        role="Retention & Craft Critic",
        type_name="research",
        schema={
            "type": "object",
            "properties": {
                "hook_0_to_10": {"type": "number"},
                "pacing_visual_0_to_10": {"type": "number"},
                "spoken_german_0_to_10": {"type": "number"},
                "top_polish_notes": {"type": "array", "items": {"type": "string"}},
                "optional_punchup": {"type": "string"},
            },
            "required": [
                "hook_0_to_10",
                "pacing_visual_0_to_10",
                "spoken_german_0_to_10",
                "top_polish_notes",
                "optional_punchup",
            ],
        },
    )


tasks = ["forecaster", "sanity", "craft"]


async def dispatch(name):
    if name == "forecaster":
        return await run_forecaster()
    if name == "sanity":
        return await run_sanity_check()
    return await run_craft_critic()


fc_res, sanity_res, craft_res = await parallel(tasks, dispatch)

phase("Gate Decision")

s2 = fc_res["stage2_mid"]
s3 = fc_res["stage3_ending"]

hard_fails = []
if s2["mid_twist_surprise_0_to_10"] < 6:
    hard_fails.append(f"PREDICTABLE MID-TWIST ({s2['mid_twist_surprise_0_to_10']}/10): Mid-video turn did not surprise the viewer.")
if s3["ending_spoiled_by_guess_1"] or s3["ending_surprise_0_to_10"] < 6:
    hard_fails.append(
        f"PREDICTABLE ENDING (spoiled_by_guess_1={s3['ending_spoiled_by_guess_1']}, surprise={s3['ending_surprise_0_to_10']}/10)."
    )
if s3["like_worthy_payoff_0_to_10"] < 7:
    hard_fails.append(f"WEAK PAYOFF ({s3['like_worthy_payoff_0_to_10']}/10): Ending lacks strong Like/Rewatch punch.")
if sanity_res["pov_cheat_detected"]:
    hard_fails.append("POV CHEAT: Narrator blatantly lies about POV character's own secret plan.")
if sanity_res["sanity_score_0_to_10"] < 6 or len(sanity_res["blatant_viewer_breakers"]) > 0:
    hard_fails.append(
        f"BLATANT VIEWER BREAKER ({sanity_res['sanity_score_0_to_10']}/10): {len(sanity_res['blatant_viewer_breakers'])} obvious contradiction(s)."
    )

gate = "FAIL -> TARGETED TWIST/FIX PASS" if hard_fails else "PASS -> READY FOR VOICEOVER"

report = {
    "script": str(script_rel),
    "gate": gate,
    "hard_fails": hard_fails,
    "scores": {
        "hook": craft_res["hook_0_to_10"],
        "mid_twist_surprise": s2["mid_twist_surprise_0_to_10"],
        "midstory_tension": s2["midstory_tension_0_to_10"],
        "ending_surprise": s3["ending_surprise_0_to_10"],
        "like_worthy_payoff": s3["like_worthy_payoff_0_to_10"],
        "viewer_sanity": sanity_res["sanity_score_0_to_10"],
        "pacing_visual": craft_res["pacing_visual_0_to_10"],
        "spoken_german": craft_res["spoken_german_0_to_10"],
    },
    "forecaster": fc_res,
    "sanity_check": sanity_res,
    "craft_critic": craft_res,
}

log(f"Gate: {gate}")
print(json.dumps(report, ensure_ascii=False, indent=2))
