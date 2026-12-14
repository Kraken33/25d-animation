---
description: Core production rules, technical invariants, and act-by-act workflow for 2.5D German animated Shorts in this workspace.
---

# Project Rules — 2.5D German Animated Shorts (`Three.js` + `Remotion`)

Follow these rules automatically on every episode or edit. Detailed recipes live in `.agents/skills/` — load only the skill needed for the current stage.

## 1. Format, Audio & Safe-Zone Standards
- **Master spec:** `1080×1920` (9:16 vertical HD), `30 fps` (`2K` optional: `1440×2560`).
- **Duration:** Strictly **`> 60 s`** (required for TikTok Creator Rewards DE), target **65–110 s**.
- **Audio:** 100% original / Content-ID-free mix at **`-15 LUFS`**, true peak `≤ -1.2 dBTP`, `48 kHz` stereo.
- **Mandatory Voice Signature (every episode):** Always apply the channel's studio vocal chain to every ElevenLabs voiceover inside `tighten_voice_de.py` (exact `ep04` chain): pitch/timbre shift **`-0.8` semitones** (`PITCH_FACTOR = 0.955`, `asetrate` + `atempo = 1/0.955` so duration stays 1:1), broadcast EQ (`highpass=85`, `+2.2 dB @ 155 Hz`, `-1.8 dB @ 420 Hz`, `+2.0 dB @ 3.2 kHz`, `lowpass=14500`), dry-booth early reflections (`aecho=0.92:0.90:16|29:0.05|0.025`), optical compression (`acompressor=threshold=-18dB:ratio=2.6:attack=12:release=110:makeup=2.2`), and soft tape warmth (`np.tanh(src * 1.15) / np.tanh(1.15)`). Never ship unmodified stock TTS.
- **Captions:** Keep German subtitles inside `SAFE_ZONES.combined` (`config/channel.ts`). Switch to `position="top"` (`subTop`) during ground-level/macro prop shots so key numbers or props stay unobstructed.

## 2. Episode Production Pipeline
1. **Script & Audio:** Use `german-short-script` to write/polish/direct `SCRIPT.md` → generate voiceover + `words.json` + `timeline.json` → mix `mix.wav` with `plinkfx-sfx`.
2. **Reference Breakdown (optional — only when adapting a reference video):** Run `reference-shotlist-breakdown` before writing scene code.
3. **Characters & Look:** Use `bezier-character-design` for new/edited character rigs and `klaus-hd2d-rendering` for shaders, lighting moods, and `PostStack`.
4. **Act-by-Act Production (`episode-act-production`):** Never render the full episode upfront. Spot-check shots in ~1–2 s with `npx remotion still <Comp> <out.png> --frame=<N> --gl=angle`, then render **one Act at a time** (~15–22 s) with:
   `npm run typecheck && npm run render -- <Composition> --range <start>-<end> --out actN.mp4 --audio episodes/<ep>/audio/mix.wav`
   *(Always pass a bare filename to `--out` — `scripts/render.mjs` prepends `out/<Composition>/`.)*
   Self-inspect rendered frames via `read_file`, fix framing/overlap defects, and get user approval before moving to the next Act.
5. **Final Master Render & QC:** Only after all acts are approved, render `final.mp4`, verify stream specs with `ffprobe`, and visually inspect an 18-frame QC contact sheet.

## 3. Non-Negotiable Technical Invariants
- **GPU-Safe Shadows (CRITICAL):** Use a single `2048×2048` `directionalLight` (`castShadow`, `shadow-bias={-0.0005}`) + `hemisphereLight` + non-shadow bounce `pointLight`s (`decay = 2`). **NEVER enable `castShadow` on `pointLight`s** (causes Remotion multi-tab WebGL GPU hangs).
- **2D Characters (`bezier-character-design` & `charMotion.ts`):**
  - 100% asymmetric cubic Bézier anatomy (zero `<circle>`/`<ellipse>`), universal 2-layer neck-collar sandwich (`back/body` → `neck` → `front collar` → `head`) across all `outfitStyle`s, Y-axis billboarded `PlaneGeometry` (never `THREE.Sprite`), `castShadow` **OFF** + soft radial contact shadow blob (`createContactShadowTexture()`) under feet.
  - Use `autoViewFromCamera` (or explicit `cameraYaw`/`cameraPitch`) under steep/orbiting cameras, `composeCharMotion()` for grounded acting beats (never rubbery idle waving), `walkPhase: 0` when stationary, true `view: "profile"` for sideways movement, and strict protagonist continuity.
- **Framing & Look (`klaus-hd2d-rendering`):** Apply `applyKlausWorldShader` + `setKlausMood(mood)` + `PostStack` (`grainSeed={frame}`). Frame close-ups tight (head ~55–65% portrait width) with zero obstructions across faces; calibrate saturated red emissives around `emissiveIntensity: 1.45` under `ACES_FILMIC`.
- **Local macOS Tooling:** `ffmpeg` here lacks `drawtext` — use Python `PIL` (`ImageDraw`) for labeled sheets.

## 4. Unified Channel Preview / Cover Standard (TikTok `3:4` & YouTube Shorts `9:16`)
Every episode cover (`out/<Composition>/cover.png`, `1080×1920`) MUST follow the channel's **2D Bold-Ink Graphic-Novel Poster Standard**:
- **Unified Bold-Ink 2D World:** Hero, midground hook props, and dark navy/indigo/charcoal story background share thick black ink outlines and cel-shaded comic illustration (never mix 2D hero with 3D/photorealistic background).
- **Signature Headline Badge (NO Jagged Orange Starburst):** Ultra-bold condensed uppercase across **2 short lines (`2–4` words)** at `-2°` tilt: Line 1 **Ice-White `#ffffff`** with thick dark ink outline; Line 2 **Acid-Gold `#ffd23f`** (or **Mint-Cyan `#2ef2d0`** for sci-fi) inside a skewed dark-obsidian ribbon bar (`#0d111a`) with glowing rim border.
- **Strict Center-Weighted `3:4` Safe Band (`y: 17%–83%`):**
  - `0%–17%`: Atmospheric ceiling/sky/pipes ONLY (zero text or vital props).
  - `18%–34%`: Centered headline (`≥ 10%` side margins).
  - `35%–56%`: Glowing midground story hook/number/threat.
  - `48%–83%`: Foreground 2D hero (matching `cast.ts`) with full head, torso, and expressive hands completely above `y = 83%`.
  - `83%–100%`: Lower torso/legs/floor continuation ONLY (safe from TikTok `3:4` crop & bottom-left counter).
- **2-Stage Cover Pipeline:** Generate `out/<Comp>/cover_ref.png` via `node scripts/render_cover.mjs` → paint final `9:16` poster via `image-generator` → resize to `1080×1920` (`cover.png`) + `1080×1440` center crop (`cover_3x4.png`, `y: 240..1680`) → visually verify **both** via `read_file`.
