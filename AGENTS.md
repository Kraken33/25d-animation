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
- **100% German Localization:** Whenever adapting a foreign/Russian reference video, replace **every** character name, phone contact, room sign, chart label, and prop text with natural modern German names (`Hannah`, `Sophie`, `Emma`, `Mia`, `Laura`, `Clara`, `Lukas`, `Jonas`, etc.) — zero Slavic or untranslated leftover strings on screen.

## 2. Episode Production Pipeline
1. **Script & Audio:** Use `german-short-script` to write/polish/direct `SCRIPT.md` → generate voiceover + `words.json` + `timeline.json` → mix `mix.wav` with `plinkfx-sfx`.
2. **Reference Breakdown (optional — only when adapting a reference video):** Run `reference-shotlist-breakdown` before writing scene code.
3. **Characters & Look:** Use `bezier-character-design` for new/edited character rigs and `klaus-hd2d-rendering` for shaders, lighting moods, and `PostStack`.
4. **Act-by-Act Production (`episode-act-production`):** Never render the full episode upfront. Spot-check shots in ~1–2 s with `npx remotion still <Comp> <out.png> --frame=<N> --gl=angle`, then render **one Act at a time** (~15–22 s) with:
   `npm run typecheck && npm run render -- <Composition> --range <start>-<end> --out actN.mp4 --audio episodes/<ep>/audio/mix.wav`
   *(Always pass a bare filename to `--out` — `scripts/render.mjs` prepends `out/<Composition>/`.)*
   Self-inspect rendered frames via `read_file`, fix framing/overlap defects, and get user approval before moving to the next Act.
5. **Final Master Render & QC:** Only after all acts are approved, render `final.mp4`, verify stream specs with `ffprobe`, and visually inspect an 18-frame QC contact sheet.
6. **Launch Pack (`short-launch-pack`):** Generate the white-BG hero + auto-detected palette/theme cover (`cover.png` & `cover_3x4.png`), multi-section ElevenLabs Music prompt (when needed), and German TikTok + YouTube Shorts titles/descriptions.

## 3. Non-Negotiable Technical Invariants
- **GPU-Safe Shadows (CRITICAL):** Use a single `2048×2048` `directionalLight` (`castShadow`, `shadow-bias={-0.0005}`) + `hemisphereLight` + non-shadow bounce `pointLight`s (`decay = 2`). **NEVER enable `castShadow` on `pointLight`s** (causes Remotion multi-tab WebGL GPU hangs).
- **2D Characters (`bezier-character-design` & `charMotion.ts`):**
  - 100% asymmetric cubic Bézier anatomy (zero `<circle>`/`<ellipse>`), universal 2-layer neck-collar sandwich (`back/body` → `neck` → `front collar` → `head`) across all `outfitStyle`s, Y-axis billboarded `PlaneGeometry` (never `THREE.Sprite`), `castShadow` **OFF** + soft radial contact shadow blob (`createContactShadowTexture()`) under feet.
  - **Foot-Locked Walking (CRITICAL):** Always drive locomotion with `walkAlong(from, to, progress, restYaw)` from `src/engine/charMotion.ts` (`walkPhase = dist / 0.96`, `yaw = atan2(dx, dz)`). NEVER pass raw `t * k` radians into `walkPhase`, NEVER drift `pos` while `walkPhase === 0`, and NEVER walk in place.
  - **Rig-Native Macro Hands, Hair & Speaking:** In macro prop shots (phones, buttons, intercoms), **NEVER draw realistic skin hands, fingers, or wrists** — either omit the hand completely or use **only the rig's signature round black-ink circle paw (`#1d1126`, zero wrist)**. Always use standard rig hairstyles (`long_hair`, `bob`, `bun`, etc.) — NEVER improvise 3D sphere-cluster hair. Whenever a character speaks or whispers, set `expr: "talking"` (with rhythmic `mouthOpen`), since fixed smiles like `warm_smirk` do not animate the mouth. Show preview stills before a full re-render whenever introducing new macro hands or custom head props.
  - Use `autoViewFromCamera` (or explicit `cameraYaw`/`cameraPitch`) under steep/orbiting cameras, `composeCharMotion()` for grounded acting beats (never rubbery idle waving), true `view: "profile"` for sideways movement, and strict protagonist continuity.
- **Anti-Flat-Camera, 3D Hygiene & Look (`klaus-hd2d-rendering`):**
  - Apply `applyKlausWorldShader` + `setKlausMood(mood)` + `PostStack` (`grainSeed={frame}`). Frame close-ups tight (head ~55–65% portrait width) with zero obstructions across faces; calibrate saturated red emissives around `emissiveIntensity: 1.45` under `ACES_FILMIC`.
  - **Match Real 3D Angles & Motion:** Do NOT default consecutive shots to static frontal `pos.x ≈ look.x` cameras. Preserve oblique 3/4 room perspectives, receding diagonal corridor walls, high-corner angles, over-the-shoulder foreground layering, and active dollies/pans/push-ins.
  - **Zero Shimmer, Clipping & Black Voids:** Never overlap coplanar floors at `y = 0` (trim abutting rooms cleanly at doorways); offset glass/decals `≥ 0.03 m` proud of frames; seat characters `≥ 0.25 m` behind table edges; keep moving props/belts clear of characters; draw static procedural Canvas textures synchronously inside `useMemo` (never `useEffect`); ensure dark/moody rooms still have readable fill/rim lighting.
- **Local macOS Tooling:** `ffmpeg` here lacks `drawtext` — use Python `PIL` (`ImageDraw`) for labeled sheets.

## 4. Unified Channel Preview / Cover Standard (`@Кадры404` Comic-Drama Standard — TikTok `3:4` & YouTube Shorts `9:16`)
Every episode cover (`out/<Composition>/cover.png`, `1080×1920` + `cover_3x4.png`, `1080×1440`) MUST follow the channel's **`@Кадры404` Hyper-Expressive 2D Bold-Ink Comic Standard** (`short-launch-pack`, reference library & full spec in `references/kadry404-previews/STYLE_RULES.md`):
- **NO Reused Templates, NO Raw Scene Crops, & NO External Thumbnail Copying:** NEVER use `scripts/render_cover.mjs`, raw dark video frames, or downloaded `@Кадры404` thumbnails as image references to `image-generator`. Every cover MUST be 100% original artwork generated **strictly from these written rules** using **ONLY our own character references** (`out/branding/youtube_avatar_1024x1024.png` for the recurring channel face/hair/stubble + the episode's `hero_white_ref.png` for that episode's outfit).
- **Mandatory Recurring Channel Main Character (Brand Continuity):** EVERY episode preview across the channel MUST feature the **exact same recurring main protagonist** (our canonical channel hero from `out/branding/youtube_avatar_1024x1024.png` — round peach face, messy spiky dark-brown hair `#3d2518`, subtle chin stubble dots, expressive bold-ink cartoon features), simply dressed in whatever outfit fits that episode's `cast.ts` (`hero_white_ref.png`, e.g., teal Bunker-69 hoodie, blacksmith apron, amber hoodie, etc.) so viewers recognize our channel instantly in the feed.
- **Exact Cast + `@Кадры404` Rules Pipeline:**
  1. Render the episode's exact protagonist outfit from `cast.ts` cleanly centered on pure `#ffffff` white via `node scripts/render_hero_white.mjs --cast src/episodes/<ep>/cast.ts --export <HERO_CFG> --out out/<Comp>/hero_white_ref.png`.
  2. Detect the episode's palette via `python3 scripts/extract_episode_palette.py --video out/<Comp>/final.mp4` and distill the single most explosive visual conflict/hook from `SCRIPT.md`.
  3. Generate a **100% original** `9:16` bold-ink comic poster via `image-generator` passing **ONLY `out/branding/youtube_avatar_1024x1024.png` (recurring channel protagonist identity) + `out/<Comp>/hero_white_ref.png` (episode outfit)** as visual references, translating the written `@Кадры404` rules (dense 3-layer drama, rim-light halos, hyper-expressive acting, comic dashes, German headline badge) into a fresh composition tailored to the episode's script.
  4. Resize to `1080×1920` (`cover.png`) + `1080×1440` center crop (`cover_3x4.png`, `y: 240..1680`) → visually inspect **both** via `read_file`.
- **Dense 3-Layer Composition & Luminous Rim-Light Pop:**
  - **Foreground (`y: 48%–100%`):** Oversized close-up protagonist (head ~35–50% of frame width, bust/chest-up — NEVER tiny full-body) with chunky 4-finger cartoon hands holding/reaching for a signature prop.
  - **Midground (`y: 25%–58%`):** High-stakes visual conflict, standoff, crowd reaction, or glowing dilemma object with energy sparks/blooms.
  - **Upper Zone (`y: 0%–34%`):** Rich architectural context behind either the Headline Badge or pure visual standoff.
  - **Glowing Rim-Light Halo:** Trace the outer black ink contours of the hero, key rivals, and props with luminous warm-gold/orange (`#ffbe2e`/`#ff6b00`) vs. electric cyan-blue (`#2ce8ff`/`#2088ff`) rim glows against darker deep-indigo/slate backgrounds so every silhouette pops explosively.
- **Hyper-Expressive Acting & Signature Comic Motifs:**
  - **NEVER passive neutral smiles.** Use either **extreme shock/panic** (huge wide oval eyes, open screaming/gasping mouth, **1–3 glossy cyan sweat drops `💧`** on cheek, expressive hands) OR **sly mastermind smirk** (half-lidded side-eye, toothy grin, chin-rubbing/scheming pose).
  - Add **2–3 bright yellow tapered comic exclamation dashes (`\ | /`, `#ffe033` with black outline)** popping near the hero's head or focal shock element.
- **Two Proven Headline Modes (100% German — NEVER use static dark trapezoid ribbons):**
  - **Mode A — Jagged Fiery-Orange Brush-Slash Badge (Default ~75% of episodes):** Placed at `y: 13%–34%` (`≥ 6%` side margins, `-4°` to `-6°` tilt) on a ragged fiery-orange (`#ff6a00`→`#ff3b00`) torn comic brush splash with bold black ink border *(crimson `#e51919` for horror/bans, cyan `#18d8ff` for cryo/sci-fi)*. **2 short ultra-bold italicized uppercase German lines (`2–4` words max):** Line 1 pure **White `#ffffff`**; Line 2 vivid **Electric Yellow-Gold `#ffe600`→`#ffb800`** (slightly larger), both with ultra-thick black outline + hard 3D drop shadow.
  - **Mode B — Pure Visual Clash / Diegetic Sign Mode (~25% of episodes, e.g., `ep15` Spear vs. Shield):** Zero floating headline banner when the visual conflict itself is self-explanatory (or only an in-world glowing LED sign/counter built into the architecture).
- **Strict `3:4` Center-Crop Safe Band (`y: 13%–87%`):** Keep headline badge (Mode A), central midground action/conflict, and foreground hero's full head + expressive hands/prop inside `y: 13%–87%`; use `0%–13%` only for top architecture/banners/sky and `87%–100%` only for lower chest/table/anvil/floor continuation.
