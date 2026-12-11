---
description: Core production rules, visual/animation standards, and act-by-act workflow for 2.5D German animated Shorts in this workspace.
---

# Project Rules — 2.5D German Animated Shorts (`Three.js` + `Remotion`)

Follow these rules automatically on every new episode or edit without waiting for the user to repeat them.

## 1. Format, Audio & Safe-Zone Standards
- **Master spec:** `1080×1920` (9:16 vertical HD), `30 fps` (`2K` optional: `1440×2560`).
- **Duration:** Strictly **`> 60 s`** (required for TikTok Creator Rewards DE), target **65–110 s**.
- **Audio:** 100% original / Content-ID-free mix at **`-15 LUFS`**, true peak `≤ -1.2 dBTP`, `48 kHz` stereo.
- **Mandatory Voice Signature (every episode):** Always apply the channel's subtle studio vocal modification to every ElevenLabs voiceover inside `tighten_voice_de.py` (exact `ep04` chain): pitch/timbre shift **`-0.8` semitones** (`PITCH_FACTOR = 0.955`, `asetrate` + `atempo = 1/0.955` so duration/tempo stay 1:1), broadcast EQ (`highpass=85`, `+2.2 dB @ 155 Hz`, `-1.8 dB @ 420 Hz`, `+2.0 dB @ 3.2 kHz`, `lowpass=14500`), subtle dry-booth early reflections (`aecho=0.92:0.90:16|29:0.05|0.025`), gentle optical compression (`acompressor=threshold=-18dB:ratio=2.6:attack=12:release=110:makeup=2.2`), and soft analog tape warmth (`np.tanh(src * 1.15) / np.tanh(1.15)`). Never ship unmodified stock TTS voiceovers.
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
5. **Final Master Render, QC & Optimization Telemetry:** Only after **all acts are approved**, render full `final.mp4`, verify stream specs with `ffprobe`, visually inspect an 18-frame full-episode QC contact sheet, and **automatically write `episodes/<ep>/ANALYTICS_NOTES.md`** logging exact quantitative production metrics (total cuts & cuts/min overall + per Act + 0–10s hook + 40–55s retention zone, number & min/median/max duration of voice pauses, speech-vs-pause ratio, words/sec, camera angle/shot-type breakdown, lighting/color shifts, SFX count, and hypotheses + post-publish metrics table) so every episode can be systematically compared and optimized against YouTube Shorts / TikTok analytics.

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

## 5. Viral Retention, Script & Monetization-Safety Rules (`ANALYTICS_BENCHMARKS.md`)
Apply these data-backed rules (derived from our full `@Кадры404` 53-video / Top-10 benchmark in `ANALYTICS_BENCHMARKS.md`) automatically on every new episode (`ep06+`):
- **Standalone `95–110 s` Watch-Time Sweet Spot:** Produce strictly **100% self-contained standalone stories** — NEVER split stories into `"Teil 2 / Part 2"` cliffhangers. Target **`95–110 s`** (`> 60 s` mandatory, avoid `< 75 s`; `100–130 s` standalone stories yield `6×–10×` higher median views via total watch-time).
- **Zero-Dead-Air `0–3 s` Rule + Number Hook:** Start narration at **`0.00–0.10 s`** with **`9–10` punchy words** (`25–31` words in `0–10 s`), introducing a **concrete bizarre rule + measurable number** right away, with elevated opening audio energy. Open narration in **2nd-person `Du`-Form** (even if the title uses 3rd person) for immediate cognitive immersion. Always verify real-world topical freshness (never frame an already-released event as upcoming).
- **Funnel Pacing Curve & Mandatory `40–55 s` Mid-Anomaly:**
  - Follow the proven retention pacing funnel (`@0.22`): **`~40 cuts/min`** in `0–3 s` → **`35–42 cuts/min`** in `0–10 s` → **re-accelerate to `33–48 cuts/min` during `40–55 s`** around a mandatory **mid-video anomaly / false-relief break (`38–55 s`)** → **deliberately decelerate to `24–30 cuts/min`** on the climax twist + hold **`1.5–2.2 s`** of visual tail silence on the closing payoff/question screen.
- **Paradigm-Shift Twist, `0.8–1.2 s` Silence Drop & Ending Mix:**
  - Flip the opening premise in the final `15–25 s`, preceded by a **`0.8–1.2 s` hard music/SFX drop** right before the key reveal line.
  - Rotate the 3 proven ending engines across episodes: (1) **World-Flip / Loop Reveal** (max reach & rewatches), (2) **Open Riddle / Binary Choice (`?`)** (`3–6×` comments/1k views), and (3) **Emotional Resolution + Lore Whisper Hook** (highest like rate).
- **Diegetic HUD Proof & High-Contrast Lighting Shocks:**
  - Build key numbers, timers, and red/green status flips as **giant legible diegetic in-world screens/HUDs** so the stakes read even on mute. Keep `STILL` shots `≤ 12%` and place the strongest **dark-to-bright or palette contrast shift** directly on the climax twist.
- **Voice Pacing & Tight Broadcast Loudness:** Target **`140–160 WPM`** (`2.35–2.70 words/sec`), tight dynamic range (`LRA ≤ 4.0 LU`), and **`-14.5` to `-15.0 LUFS`** (`TP ≤ -1.2 dBTP`).
- **Strict Monetization & Anti-Copy Originality Rule:** When adapting patterns from any reference video, **keep the structural/retention mechanics ONLY — NEVER copy shots, camera compositions, character outfits, props, or locations 1:1.** Every scene must feature freshly composed environments, distinct Bézier characters, original camera angles, and unique visual beats so the channel remains 100% monetization-safe (zero reused-content risk).
