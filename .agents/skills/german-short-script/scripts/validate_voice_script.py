#!/usr/bin/env python3
"""
Validate an ElevenLabs (eleven_v4 / eleven_v3) expressive voiceover script.

Checks:
- Unclosed/unbalanced square brackets
- Unsupported SSML tags (<break>, <prosody>, <emphasis>, etc.)
- German / non-English audio tags (must be English even for German narration)
- Sound-effect tags that conflict with this project's separate SFX pipeline
- Over-tagging (>2 tags per sentence or overly long bracket cues)
- Bare digits or symbols that may mispronounce in German TTS
- Excess ALL-CAPS runs
- Spoken word count and estimated duration against the 65-95s Shorts target (>60s TikTok DE rule)

Usage:
    python3 validate_voice_script.py path/to/SCRIPT.md
    python3 validate_voice_script.py path/to/voice_script.txt --clean-subtitles
    cat script.txt | python3 validate_voice_script.py -
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

GERMAN_TAG_WORDS = {
    "flüstert", "flüsternd", "flüstern", "lacht", "lachend", "seufzt", "seufzend",
    "angespannt", "ruhig", "panisch", "schnell", "langsam", "kalt", "schreit",
    "schreiend", "ängstlich", "leise", "laut", "traurig", "wütend", "mechanisch",
    "erstaunt", "geschockt", "dringend", "ernst", "ironisch", "sarkastisch",
    "lange", "kurze", "atemlos", "verwirrt", "entsetzt", "nachdenklich",
    "bedrohlich", "geheimnisvoll", "monoton", "neutral", "erleichtert",
    "keucht", "schluckt", "räuspert", "düster", "kühl",
}

SFX_TAG_KEYWORDS = {
    "siren", "sirens", "alarm", "gunshot", "gunshots", "explosion", "door slam",
    "door slams", "footsteps", "thunder", "rain", "applause", "cheering",
    "music", "beep", "beeps", "static", "glitch", "buzz", "buzzing", "crash",
    "glass breaking", "knock", "knocking", "heartbeat", "wind",
}

SSML_PATTERN = re.compile(r"<\s*/?\s*(break|prosody|emphasis|speak|phoneme|say-as|sub|audio|p|s)\b[^>]*>", re.I)


def extract_script_from_markdown(md_text: str) -> str:
    """Extract the most relevant ```text fenced block from a SCRIPT.md file."""
    # Prefer a ```text block under an ElevenLabs / Sprechertext heading
    section_match = re.search(
        r"(?im)^##[^\n]*(?:elevenlabs|sprechertext|voice|performance)[^\n]*\n(.*?)(?=^##\s|\Z)",
        md_text,
        flags=re.S,
    )
    search_area = section_match.group(1) if section_match else md_text
    block = re.search(r"```(?:text|txt)?\s*\n(.*?)\n```", search_area, flags=re.S)
    if block:
        return block.group(1).strip()
    # Fallback: first fenced block anywhere
    block = re.search(r"```(?:text|txt)?\s*\n(.*?)\n```", md_text, flags=re.S)
    if block:
        return block.group(1).strip()
    return md_text.strip()


def strip_tags(text: str) -> str:
    """Remove inline [audio tags] and tidy whitespace for clean subtitle preview."""
    cleaned = re.sub(r"\[[^\]]*\]", "", text)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
    cleaned = re.sub(r" *\n *", "\n", cleaned)
    cleaned = re.sub(r" +([.,!?;:…])", r"\1", cleaned)
    return cleaned.strip()


def validate(text: str) -> tuple[list[str], list[str], dict]:
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Bracket balance check
    depth = 0
    for idx, ch in enumerate(text):
        if ch == "[":
            if depth > 0:
                errors.append(f"Nested '[' detected near character {idx}.")
            depth += 1
        elif ch == "]":
            if depth == 0:
                errors.append(f"Unmatched ']' detected near character {idx}.")
            else:
                depth -= 1
    if depth != 0:
        errors.append("Unclosed '[' bracket detected in script.")

    # 2. SSML check
    ssml_hits = SSML_PATTERN.findall(text)
    if ssml_hits:
        errors.append(
            f"Unsupported SSML tag(s) found ({', '.join(sorted(set(ssml_hits)))}). "
            "Eleven v3/v4 do not support SSML; use [pause], [long pause], or ellipses instead."
        )

    # 3. Inspect all [tags]
    tags = re.findall(r"\[([^\]]+)\]", text)
    pause_count = 0
    long_pause_count = 0

    for raw_tag in tags:
        tag = raw_tag.strip()
        lower = tag.lower()
        words = re.findall(r"[A-Za-zÄÖÜäöüß-]+", lower)

        if not tag:
            errors.append("Empty audio tag '[]' found.")
            continue

        if lower == "pause":
            pause_count += 1
        elif lower == "long pause":
            long_pause_count += 1

        # German characters or German cue words inside tags
        if re.search(r"[äöüßÄÖÜ]", tag) or any(w in GERMAN_TAG_WORDS for w in words):
            errors.append(
                f"Non-English/German audio tag '[{tag}]'. "
                "Always write ElevenLabs audio tags in English (e.g. [whispers], [tense], [pause])."
            )
        elif tag == "Pause" or tag == "Lange Pause":
            errors.append(f"Capitalized/German pause tag '[{tag}]'. Use lowercase English '[pause]' or '[long pause]'.")

        # SFX tags
        if lower in SFX_TAG_KEYWORDS or any(k in lower for k in SFX_TAG_KEYWORDS):
            warnings.append(
                f"Sound-effect tag '[{tag}]' detected. Keep voice.wav vocal-only and layer SFX in audio/build_audio.py."
            )

        # Overly verbose tag
        if len(words) > 4:
            warnings.append(
                f"Verbose audio tag '[{tag}]' ({len(words)} words). Keep tags concise (1–3 words) for reliable delivery."
            )

    if len(tags) == 0:
        warnings.append("No [audio tags] found. Add inline English cues for eleven_v4 / eleven_v3 expressiveness.")

    # 4. Sentence-level tag density
    # Split on sentence-ending punctuation or newlines
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]
    overtagged_sentences = 0
    for s in sentences:
        s_tags = re.findall(r"\[[^\]]+\]", s)
        if len(s_tags) > 2:
            overtagged_sentences += 1
            preview = s[:90] + ("…" if len(s) > 90 else "")
            warnings.append(
                f"Too many tags ({len(s_tags)}) in one sentence (max 2 recommended): \"{preview}\""
            )

    # 5. Spoken text checks (digits, symbols, ALL-CAPS)
    spoken = strip_tags(SSML_PATTERN.sub("", text))
    bare_digits = re.findall(r"\b\d+(?:[.,]\d+)?\b", spoken)
    if bare_digits:
        sample = ", ".join(bare_digits[:8])
        warnings.append(
            f"Bare numeric digits found in ElevenLabs text ({sample}). "
            "Spell out German numbers (e.g. 'fünfzig', 'einundfünfzig') for clean pronunciation."
        )

    bad_symbols = sorted(set(re.findall(r"[%€$&/@#§]", spoken)))
    if bad_symbols:
        warnings.append(
            f"TTS-sensitive symbol(s) found ({', '.join(bad_symbols)}). Spell them out in German (e.g. 'Prozent', 'Euro')."
        )

    caps_runs = re.findall(r"\b(?:[A-ZÄÖÜ]{2,}\s+){3,}[A-ZÄÖÜ]{2,}\b", spoken)
    if caps_runs:
        warnings.append(
            f"Long ALL-CAPS sequence detected ('{caps_runs[0][:50]}'). Limit CAPS emphasis to 1–2 words at a time."
        )

    # 6. Word count & duration estimate
    spoken_words = re.findall(r"[A-Za-zÄÖÜäöüß0-9]+(?:[-'][A-Za-zÄÖÜäöüß0-9]+)*", spoken)
    word_count = len(spoken_words)
    pause_seconds = pause_count * 0.55 + long_pause_count * 1.25
    est_fast = word_count / 3.0 + pause_seconds
    est_mid = word_count / 2.75 + pause_seconds
    est_slow = word_count / 2.5 + pause_seconds

    if est_slow < 60:
        warnings.append(
            f"Estimated duration ({est_fast:.0f}–{est_slow:.0f}s for {word_count} words) is under 60s "
            "(TikTok Creator Rewards DE requires >60s)."
        )
    elif est_fast > 105:
        warnings.append(
            f"Estimated duration ({est_fast:.0f}–{est_slow:.0f}s for {word_count} words) exceeds the 65–95s sweet spot."
        )

    stats = {
        "word_count": word_count,
        "tag_count": len(tags),
        "pause_tags": pause_count + long_pause_count,
        "sentence_count": len(sentences),
        "est_fast_s": est_fast,
        "est_mid_s": est_mid,
        "est_slow_s": est_slow,
        "tags_used": tags,
        "clean_text": spoken,
    }
    return errors, warnings, stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate an ElevenLabs v3/v4 expressive narration script.")
    parser.add_argument("input", help="Path to SCRIPT.md, .txt file, or '-' for stdin")
    parser.add_argument("--raw", action="store_true", help="Treat input as raw text without extracting markdown fenced block")
    parser.add_argument("--clean-subtitles", action="store_true", help="Print clean tag-stripped text for subtitles")
    args = parser.parse_args()

    if args.input == "-":
        raw = sys.stdin.read()
        is_md = False
    else:
        path = Path(args.input)
        if not path.exists():
            print(f"ERROR: File not found: {path}", file=sys.stderr)
            return 2
        raw = path.read_text(encoding="utf-8")
        is_md = path.suffix.lower() == ".md"

    script_text = raw.strip() if (args.raw or not is_md) else extract_script_from_markdown(raw)
    errors, warnings, stats = validate(script_text)

    print("=== ElevenLabs Voice Script Validation ===")
    print(f"Spoken words : {stats['word_count']}")
    print(f"Audio tags   : {stats['tag_count']} (pauses: {stats['pause_tags']})")
    print(f"Est. duration: {stats['est_fast_s']:.0f}–{stats['est_slow_s']:.0f}s (target: 65–95s, strictly >60s)")
    if stats["tags_used"]:
        unique_tags = list(dict.fromkeys(f"[{t.strip()}]" for t in stats["tags_used"]))
        print(f"Tags used    : {', '.join(unique_tags)}")

    if errors:
        print(f"\nERRORS ({len(errors)}):")
        for e in errors:
            print(f"  [x] {e}")

    if warnings:
        print(f"\nWARNINGS ({len(warnings)}):")
        for w in warnings:
            print(f"  [!] {w}")

    if not errors and not warnings:
        print("\nPASS: Clean expressive script ready for ElevenLabs eleven_v4 / eleven_v3.")
    elif not errors:
        print("\nPASS WITH WARNINGS: Review warnings above before generating audio.")
    else:
        print("\nFAIL: Fix errors above before generating audio.")

    if args.clean_subtitles:
        print("\n=== Clean Subtitle Text (Tags Stripped) ===")
        print(stats["clean_text"])

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
