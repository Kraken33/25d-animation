---
name: short-launch-pack
description: >-
  Build the complete post-render launch package for a German 2.5D animated Short:
  (1) theme-driven 9:16 + 3:4 cover posters using ONLY a clean white-background hero
  render plus auto-detected primary/secondary episode colors and story theme (never
  reused scoreboard templates or scene crops), (2) multi-section timestamped ElevenLabs
  Music prompts synced to `timeline.json`, and (3) high-CTR German TikTok descriptions
  and YouTube Shorts titles. Use whenever generating covers, background music prompts,
  or publishing copy for an episode.
---

# Short Launch Pack — Cover, Multi-Section Music & Publishing Copy

Run this workflow after an episode's script, `timeline.json`, or `final.mp4` is ready.

---

## 1. Theme-Driven Cover Posters (`cover.png` `9:16` + `cover_3x4.png` `3:4`)

**Hard Prohibitions:**
- **NEVER** use `scripts/render_cover.mjs` scoreboard/counter-box layouts as visual references.
- **NEVER** crop the hero out of a dark or crowded video frame.

### Step 1A — Render Clean Hero on Pure White Background
Generate the episode's exact protagonist from `cast.ts` cleanly centered on pure `#ffffff` white:
```bash
node scripts/render_hero_white.mjs \
  --cast src/episodes/<ep>/cast.ts \
  --export <HERO_CFG_EXPORT> \
  --expr <shock|amazed_smile|warm_smirk|nervous> \
  --armPose <idle|hips|raise_right> \
  --out out/<Composition>/hero_white_ref.png
```
Inspect `out/<Composition>/hero_white_ref.png` via `read_file` to verify crisp Bézier ink contours, exact outfit colors, and pure white background.

### Step 1B — Detect Primary & Secondary Colors + Main Story Theme
Extract the episode's real visual palette from the rendered video (or representative act stills):
```bash
python3 scripts/extract_episode_palette.py --video out/<Composition>/final.mp4
```
Record:
1. **Primary Color** (dominant world/atmosphere hex + name, e.g., `#185858` industrial teal or `#483858` plum-indigo).
2. **Secondary / Accent Color** (distinct contrasting highlight hex + name, e.g., `#f0b838` acid-gold or `#e04868` neon-rose).
3. **Main Theme & Central Hook** (distilled from `episodes/<ep>/SCRIPT.md` and `meta.json`: the single visual conflict or ironic twist that makes a viewer stop scrolling).

### Step 1C — Generate Original Bold-Ink 9:16 Poster via `image-generator`
Pass **ONLY `out/<Composition>/hero_white_ref.png`** as the reference image to `image-generator` with a rich, original story-driven brief:
- **Exact Character Continuity:** Keep the exact cartoon hero face, hairstyle, thick black ink outline, flat cel-shaded 2D graphic-novel style, and exact outfit from the white-background reference image.
- **Unified Bold-Ink 2D World:** Hero, midground story props/crowd/threat, and background architecture MUST share thick black comic ink outlines and cel-shaded 2D illustration (zero photorealism, zero 3D CGI background).
- **Theme-Locked Palette:** Anchor the entire poster in the episode's detected **Primary Color** (world/atmosphere) and **Secondary Color** (rim lighting, glowing story props, headline ribbon accent).
- **Strict Center-Weighted `3:4` Safe Band (`y: 17%–83%`):**
  - `0%–17%`: Atmospheric ceiling/sky/architecture ONLY (zero text or vital props).
  - `18%–34%`: Bold condensed 2-line German uppercase headline (`2–4` words total, `-2°` tilt, `≥ 10%` side margins): Line 1 **Ice-White `#ffffff`** with thick dark ink outline; Line 2 in the bright **Secondary/Accent Color** inside a skewed dark-obsidian ribbon bar (`#0d111a`) with glowing rim border (NO jagged orange starburst!).
  - `35%–56%`: Iconic midground story hook matching the episode's main theme (e.g., silhouettes, towering bulkhead door, glowing anomaly).
  - `48%–83%`: Foreground hero matching `hero_white_ref.png` with full head, torso, and expressive pose completely above `y = 83%`.
  - `83%–100%`: Lower torso/legs/floor continuation ONLY (safe from TikTok `3:4` grid crop & bottom-left view counter).

### Step 1D — Export Both Formats & Visually Verify
Resize the chosen poster to `1080×1920` (`out/<Comp>/cover.png`) and center-crop `y: 240..1680` to `1080×1440` (`out/<Comp>/cover_3x4.png`), then visually inspect **both** files via `read_file` to verify zero clipped text, zero clipped head/hands in `3:4`, and clean legibility.

---

## 2. Multi-Section ElevenLabs Music Prompt (When Generating Custom BGM)

Use **ElevenLabs Music** (not Suno) whenever the story shifts through distinct emotional acts so the music evolves dynamically in sync with `episodes/<ep>/voice/timeline.json`:
1. Read `episodes/<ep>/voice/timeline.json` and group the episode into **4–5 timed musical sections** totaling `total_dur + 3–5 s` (e.g., `0:00–0:20`, `0:20–0:40`, `0:40–1:05`, `1:05–1:28`, `1:28–1:46`).
2. Write a clean, strictly **100% instrumental (no vocals, no lyrics, no spoken words)** ElevenLabs Music prompt specifying:
   - Overall genre, tempo (BPM), and mix space (*"leaves clean midrange space for German narration voiceover, no busy lead melodies"*).
   - Exact timestamped section-by-section instrumentation & mood shifts matching each Act's narrative turn (e.g., playful upbeat → comedic tension → eerie mystery pulse → dramatic reveal swell → sly comedic bass sting).
   - Clean 2-second tail/resolve at the end.

---

## 3. TikTok & YouTube Shorts Publishing Kit (German)

Deliver ready-to-paste copy tailored to the episode's hook and comment-trigger ending:
1. **YouTube Shorts Titles (3–5 options, `≤ 60` chars):** Curiosity-gap / numbers-first German hooks with 0–1 high-contrast emoji, no spoilers of the final twist.
2. **TikTok Description:**
   - 1 punchy hook line (`1 sentence` echoing the premise without spoiling the twist).
   - 1 direct **comment-trigger CTA** matching the ending (e.g., *"👇 Was glaubst du, was er ihm zugeflüstert hat? Schreib’s in die Kommentare!"*).
   - 5–7 focused German + niche animation/storytelling hashtags (`#storytime #animation #kurzgeschichte #waswärewenn #shorts #deutsch` + 1–2 topic-specific tags).
