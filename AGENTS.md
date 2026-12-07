---
description: Core production rules, visual/animation standards, and act-by-act workflow for 2.5D German animated Shorts in this workspace.
---

# Project Rules — 2.5D German Animated Shorts (`Three.js` + `Remotion`)

Follow these rules automatically on every new episode or edit without waiting for the user to repeat them.

## 1. Format, Audio & Safe-Zone Standards
- **Master spec:** `1080×1920` (9:16 vertical HD), `30 fps` (`2K` optional: `1440×2560`).
- **Duration:** Strictly **`> 60 s`** (required for TikTok Creator Rewards DE), target **65–110 s**.
- **Audio:** 100% original / Content-ID-free mix at **`-15 LUFS`**, true peak `≤ -1.2 dBTP`, `48 kHz` stereo.
- **Captions:** Keep all German subtitles strictly inside `SAFE_ZONES.combined` (`config/channel.ts`). Always switch subtitles to `position="top"` (`subTop`) during ground-level/macro prop shots so key numbers or props remain 100% unobstructed.

## 2. Mandatory End-to-End Episode Pipeline
Run every new episode through these stages in order using the workspace skills:
1. **Script & Voice:** `spoken-script-polish` → `elevenlabs-voice-director` → generate voiceover + `words.json` + `timeline.json` + audio mix (`mix.wav`).
2. **Reference Breakdown (when adapting a reference video):** Run `reference-shotlist-breakdown` FIRST to detect frame-accurate cuts (`@frame`), extract labeled contact sheets (with color palettes & motion badges) + 3-frame `START → MID → END` progression sheets for moving shots, measure per-shot lighting/color & audio SFX transients (`rhythm_and_sound.md`), visually inspect every sheet, and write a complete act-by-act shotlist before writing scene code.
3. **Characters & Painterly Look Setup:** Follow `bezier-character-design` for any new/edited character rigs (and verify on a 2-second white-BG turnaround + 2× face zoom sheet) and `klaus-hd2d-rendering` for the episode's shaders, lighting moods, `FogExp2`, dust particles, and `PostStack` setup.
4. **Act-by-Act Production & Approval:** Follow `episode-act-production`:
   - **Never render the full episode upfront.** Spot-check new shots in ~1–2 s with `npx remotion still <Comp> <out.png> --frame=<N> --gl=angle`, then build and render **one Act at a time** (~15–20 s each) using:
     `npm run typecheck && npm run render -- <Composition> --range <start>-<end> --out actN.mp4 --audio episodes/<ep>/audio/mix.wav`
     *(Always pass a bare filename to `--out`, e.g. `act1.mp4` or `final.mp4` — `scripts/render.mjs` automatically prepends `out/<Composition>/`.)*
   - After rendering each act, generate **side-by-side comparison sheets** (`ORIG` top / `OURS` bottom with quantitative visual-drift scoring, fixing lowest-scoring / drifted shots first) and/or **6-frame motion strips** (with frame-to-frame `Δ%` checks to catch frozen characters or over-animation), **visually inspect them yourself via `read_file`** to fix any overlaps or framing defects first, then present `actN.mp4` + sheets to the user for approval before starting the next act.
5. **Final Master Render & QC:** Only after **all acts are approved**, render full `final.mp4`, verify stream specs with `ffprobe`, and visually inspect an 18-frame full-episode QC contact sheet.

## 3. Character Design, Rigging & Prop Animation Discipline
- **Stylized Bézier character architecture (`bezier-character-design`):**
  - Build **all** 2D characters (protagonists, side cast, monsters/zombies) 100% with asymmetric cubic Bézier curves — **zero** `<circle>`, `<ellipse>`, or symmetric rectangles for head, face, or torso.
  - Use **Big–Medium–Small** proportions (~52% oversized trapezoidal upper garment, ~25% compact angular-curved head, ~21% slim tapered legs + angled wedge shoes), **Straight vs. Curve** line contrast, default **3/4 turn + Silhouette Breakers**, variable line weights (`10.5 px` outer / `4.6 px` inner), and modular joint-pivoted nodes.
  - Render characters on Y-axis-only billboarded `THREE.PlaneGeometry` (never `THREE.Sprite`), paired with `createCharNormalMap(true)` and `applyKlausCharShader(mat)`. Never pre-bake muddy dark ellipses on faces/torsos.
- **No static living characters — and no over-animated rubbery characters:**
  - Keep the global `liveTime` baseline in `src/engine/modernChar.ts` **grounded and restrained** (gentle chest breathing + rare natural blink + subtle micro-facial life only; no constant automatic arm waving, head bobbing, squash-and-stretch, or body sway).
  - Give each close-up or character beat strictly **1–2 purposeful, story-motivated movements** (e.g., blooming smile + gentle nod; downward glance + slight puzzled tilt; slow deliberate lean + unblinking stare; whispering mouth + slight tilt).
  - **Frozen/paralyzed characters** omit `liveTime` so they stay rigidly locked for narrative contrast (optional tiny frightened eye-darts only).
- **Never walk in place:** Set `walkPhase > 0` **only** when the character's world position is actively translating across the ground. Stationary characters must have `walkPhase: 0`.
- **True side profiles:** Use `view: "profile"` with explicit `facing: 1 | -1` whenever a character walks sideways or looks left/right — never slide a front-facing sprite sideways.
- **Animate dynamic environmental props:** Story props must move naturally instead of acting as static sprites (e.g., progressively stamping footprints, wind-whipped kites with travelling-wave tails, mid-stride lifted/tilted shoes with grounded contact shadows, rain ripples, sneeze droplets, limp/fluttering ribbons).
- **Character continuity:** Preserve protagonist design cleanly across all shots (no accidental stubble, accessories, or under-eye bags unless part of the character's design).

## 4. Visual Craft, Klaus HD-2D Rendering, Lighting & Tooling
- **Klaus / HD-2D painterly rendering (`klaus-hd2d-rendering`):**
  - Apply `applyKlausWorldShader` to non-emissive 3D materials (soft 4-step painterly banding, cool indigo shadow hue-shifting, warm terminator saturation boost, albedo-masked vertical height gradient; omit noisy high-frequency wall `bumpMap`s). Sync mood uniforms every frame via `setKlausMood(mood)`.
  - Use `PostStack` with `ACES_FILMIC` (`exposure: 1.1`), high-threshold `BloomEffect` (`0.85` optical Light Wrap), `4× MSAA + SMAA HIGH`, warm vignette, subtle edge chromatic aberration, and deterministic per-frame film grain (`grainSeed={frame}`), plus `FogExp2` and deterministic floating dust `THREE.Points`.
- **Lighting & shadows (GPU-safe):**
  - Use a single `2048×2048` `directionalLight` (`castShadow`, `shadow-bias={-0.0005}`) for architectural/prop shadows + `hemisphereLight` + non-shadow local bounce `pointLight`s (`decay = 2`). **NEVER enable `castShadow` on `pointLight`s** (causes Remotion multi-tab WebGL GPU hangs!).
  - **Character shadows:** Keep `castShadow` **OFF** on 2D character cards and place a soft blurred radial contact shadow blob (`createContactShadowTexture()`, `256×256`, `opacity ~ 0.86`) beneath every standing character (including inside secondary CCTV render targets).
  - Keep daytime asphalt mid-slate (not pitch black); calibrate saturated red emissives around `emissiveIntensity: 1.45` under `ACES_FILMIC`; never place harsh additive glow sprites directly over a character's face.
- **Close-up framing & zero obstructions:** Frame emotional close-ups tight so the character's head fills **~55–65% of portrait width**. Verify in rendered stills that beams/railings never cut across faces, foreground over-the-shoulder heads tuck cleanly into lower corners, and foreground figures never overlap background faces.
- **Camera variety:** Mix ground-level macros, high `~60°` top-down POVs, isometric aerials, Dutch-tilted action macros, reverse-angle cuts, recessed 3/4 interiors, and crisp hard cuts to solid black on cliffhanger endings.
- **Local macOS tooling notes:** `ffmpeg` here lacks `drawtext` — use Python `PIL` (`ImageDraw`) via the skill scripts for labeled sheets. Use `npx remotion still <Comp> out.png --frame=<N> --gl=angle` for 1–2 s 3D frame checks and `esbuild` + Chrome headless for 2 s white-BG character turnarounds.
