---
name: short-launch-pack
description: >-
  Build the complete post-render launch package for a German 2.5D animated Short:
  (1) `@Кадры404`-style hyper-expressive 9:16 + 3:4 comic cover posters using a clean
  white-background hero render, dense 3-layer visual drama, luminous warm/cool rim
  lighting, yellow comic action dashes, and either a jagged fiery-orange brush-slash
  German headline or pure visual clash, (2) multi-section timestamped ElevenLabs Music
  prompts synced to `timeline.json`, and (3) high-CTR German TikTok descriptions and
  YouTube Shorts titles. Use whenever generating covers, background music prompts, or
  publishing copy for an episode.
---

# Short Launch Pack — Cover, Multi-Section Music & Publishing Copy

Run this workflow after an episode's script, `timeline.json`, or `final.mp4` is ready.

---

## 1. `@Кадры404` Comic-Drama Cover Posters (`cover.png` `9:16` + `cover_3x4.png` `3:4`)

Full visual reference library (61 downloaded channel thumbnails + contact sheets + style breakdown): `references/kadry404-previews/STYLE_RULES.md`.

**Hard Prohibitions:**
- **NEVER** pass downloaded `@Кадры404` thumbnails (or any external channel thumbnail) as an image reference to `image-generator` — they are a study archive for deriving rules only, never templates to trace or duplicate.
- **NEVER** use `scripts/render_cover.mjs` scoreboard/counter-box layouts or raw dark cropped video frames.
- **NEVER** leave sparse empty skies, static full-body poses, neutral smiles, or dark obsidian trapezoid headline ribbons.
- **NEVER** mix a 2D cartoon hero with a 3D CGI or photorealistic background — every pixel must share thick black comic ink outlines (`#0a0a0f`) and vibrant cel-shaded 2D illustration.

### Step 1A — Render Clean Hero Reference on Pure White Background
Generate the episode's exact protagonist from `cast.ts` cleanly centered on pure `#ffffff` white:
```bash
node scripts/render_hero_white.mjs \
  --cast src/episodes/<ep>/cast.ts \
  --export <HERO_CFG_EXPORT> \
  --expr <shock|amazed_smile|warm_smirk|nervous> \
  --armPose <idle|hips|raise_right> \
  --out out/<Composition>/hero_white_ref.png
```
Inspect `out/<Composition>/hero_white_ref.png` via `read_file` to verify crisp Bézier ink contours, exact outfit colors, hair, and stubble.

### Step 1B — Detect Episode Palette & Choose Headline Mode
Extract the episode's real visual palette from the rendered video (or representative act stills):
```bash
python3 scripts/extract_episode_palette.py --video out/<Composition>/final.mp4
```
Distill from `episodes/<ep>/SCRIPT.md`:
1. **Core Visual Conflict (Midground Hook):** The single explosive action, dilemma, or standoff that tells the premise in 0.5 seconds.
2. **Hero Emotion & Tactile Prop (Foreground):** Either **Extreme Panic/Shock** (wide white oval eyes, wide screaming/gasping mouth, 1–3 glossy cyan sweat drops `💧`, chunky 4-finger hands grabbing head or reaching for prop) OR **Sly Mastermind Smirk** (half-lidded side-eye grin, hand on chin, holding signature tool/prop).
3. **Headline Mode (100% German — pick one):**
   - **Mode A — Jagged Fiery-Orange Brush-Slash Badge (Default ~75% of episodes):** Best when 2–4 punchy German words multiply curiosity (e.g., `VERRAT FÜR` / `15.000 €?`, `AUSGANG` / `KOSTET 5 €?!`, `WELCHE` / `TÜR?!`).
   - **Mode B — Pure Visual Clash / Diegetic Sign Only (~25% of episodes):** Best when the visual standoff itself is instantly iconic without floating text (e.g., `ep15` Spear vs. Shield clash) OR when a glowing in-world LED counter/sign (`BUNKER 69`, `100°C`, `101 / 100`) sits natively in the scene.

### Step 1C — Generate 100% Original `@Кадры404`-Rule `9:16` Poster via `image-generator`
Pass **ONLY our own character references**: `out/branding/canonical_hero_sheet.png` (our locked pure-white expressive comic model sheet establishing the exact face geometry, spiky dark-brown hair tufts `#3d2518`, nose, ears, eyebrows, chin stubble dots, chunky 4-finger hands, and torso/body proportions — **NEVER** drift face or body structure across episodes!) + `out/<Composition>/hero_white_ref.png` (exact episode outfit colors/garment from `cast.ts`). If `out/branding/canonical_hero_sheet.png` does not exist yet, generate it ONCE first on a pure `#ffffff` white background (1 full-body proportion anchor + 4 emotional busts) before creating any cover. Pass ZERO external thumbnails — invent a fresh, original composition tailored to `SCRIPT.md` enforcing every written `@Кадры404` rule:
- **Exact Same Character Identity, Different Pose & Emotion:** Paint the **exact same person** from `out/branding/canonical_hero_sheet.png` (identical head contour, spiky dark-brown hair silhouette, nose, ears, chin stubble, and body structure), adapted into the episode's specific pose, extreme emotion, and outfit from `hero_white_ref.png`, drawn with thick crisp black ink outlines (`#0a0a0f`) and cel-shaded highlights.
- **Dense 3-Layer Edge-to-Edge Drama (Zero Dead Space):**
  - `y: 48%–100%` (**Foreground**): Oversized close-up protagonist (head ~35–50% of frame width, bust/chest-up — never tiny full-body) in extreme reaction or sly scheming pose + signature tactile prop.
  - `y: 25%–58%` (**Midground**): Explosive visual conflict, standoff, crowd reaction, or glowing dilemma prop with crisp energy sparks/light blooms.
  - `y: 0%–34%` (**Upper Zone**): Rich dark atmospheric architecture/skyline/banners/ceiling lamps framing the action.
- **Luminous Warm-vs-Cool Rim Lighting:** Trace outer black silhouettes of the hero, rivals, and key props with bright glowing colored rim-light halos (golden-orange `#ffbe2e`/`#ff6b00` vs. electric cyan-blue `#2ce8ff`/`#2088ff`) against deep indigo/navy/charcoal architectural backgrounds.
- **Signature Comic Action Motifs:** Include **2–3 bold tapered bright-yellow (`#ffe033`) exclamation burst dashes (`\ | /`)** with black ink outlines beside the hero's head or focal shock element (plus glossy cyan sweat drops `💧` for panic/dilemma beats).
- **Headline Styling (when using Mode A):**
  - Upper-center inside `y: 13%–34%` (`≥ 6%` side margins), dynamic tilt **`-4°` to `-6°`**.
  - Ragged **fiery orange-to-vermilion (`#ff6a00` → `#ff3b00`) torn comic brush-slash backing** with thick black ink border *(crimson `#e51919` for horror/bans, cyan `#18d8ff` for cryo/sci-fi)*.
  - **2 short ultra-bold italicized heavy cartoon uppercase German lines (`2–4` words total):** Line 1 pure **White (`#ffffff`)**; Line 2 vivid **Electric Yellow-Gold (`#ffe600` → `#ffb800`)**, slightly larger — both with ultra-thick black stroke + hard 3D drop shadow.
- **Strict `3:4` Safe Band (`y: 13%–87%`):** Keep the headline badge (Mode A), central midground conflict, and foreground hero's full head + expressive hands/prop cleanly inside `y: 13%–87%`. Reserve `0%–13%` for top architecture/banners/sky and `87%–100%` for lower chest/table/anvil/floor continuation.

### Step 1D — Export Both Formats, Stamp Trilogy Bar (If Series) & Visually Verify
- **Standalone episodes:** Resize the chosen poster to `1080×1920` (`out/<Comp>/cover.png`) and center-crop `y: 240..1680` to `1080×1440` (`out/<Comp>/cover_3x4.png`).
- **Connected multi-part series / trilogies (NEVER use `"Teil 1 / Teil 2 / Teil 3"` in titles or headlines!):** Keep a clean un-stamped copy as `out/<Comp>/cover_raw.jpg`, then stamp our pixel-identical bold-ink riveted brass-and-steel bottom series nameplate bar cleanly below the hero's chin (`y: 1546..1670`, right at the bottom edge of the `3:4` crop so it is unmistakable even at ~110px mobile profile grid width!) using `scripts/stamp_series_bar.py`:
  ```bash
  python3 scripts/stamp_series_bar.py \
    --src out/<Comp>/cover_raw.jpg \
    --out-dir out/<Comp> \
    --series "AUFZUG 07" \
    --tag "ETAGE 40" \
    --accent red   # red | cyan | gold | green — shift color across the 3-column row!
  ```
  This exports both `out/<Comp>/cover.png` (`1080×1920`) and `out/<Comp>/cover_3x4.png` (`1080×1440`) automatically so all 3 thumbnails snap into one matching box-set row on TikTok and YouTube Shorts profile grids.
- Visually inspect **both** `cover.png` and `cover_3x4.png` via `read_file` to verify zero clipped text, zero Russian/typo artifacts, zero overlap over the hero's chin/face/hands in `3:4`, exact canonical hero match with `out/branding/canonical_hero_sheet.png`, and unmistakable `@Кадры404` visual pop.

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
