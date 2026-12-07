# Animation, Camera & Lighting Patterns (`Three.js` + `Remotion`)

Battle-tested recipes extracted from Episode 2 (`Ep02HundertSchritte`) and Episode 3 (`Ep03BunkerFalle`) for fast, consistent 2.5D Klaus / HD-2D cartoon craft.

## 1. Grounded Living Character Animation (`src/engine/modernChar.ts`)

`drawModernChar` supports `liveTime?: number` and `liveSeed?: number`:
- **What `liveTime` does automatically (intentionally restrained):**
  - Gentle chest breathing (`±0.18`), rare natural blinks (`~3.6 s` cycle, skipped on `shock`), whisper-subtle head micro-drift (`±0.012 rad`), gentle eye-gaze drift (`±0.09`), and subtle facial life.
  - **Does NOT** wave arms, bob heads, squash/stretch, or sway bodies automatically.
- **How to choreograph close-ups (strictly 1–2 purposeful movements per shot):**
  - **Warm blooming smile (e.g., `#63`):** Start `expr: p < 0.18 ? "neutral" : "happy_relief"`, animate `mouthOpen: lerp(0.16, 0.80, smoothstep(0.18, 0.88, p))` + tiny gentle nod `headTilt: lerp(-0.02, 0.032, p)`. Keep `armPose: "idle"` (calm arms at sides).
  - **Realization / noticing something (e.g., `#65`):** Animate eye glance `lookY: lerp(0.22, 0.65, p)` + slight puzzled `headTilt: lerp(0, -0.038, p)`.
  - **Eerie unblinking lean & whisper (e.g., `#69`, `#70`):** Omit `liveTime` so eyes never auto-blink; animate slow `bodyLean` / vertical lean + `headTilt` (`0 → 0.04 rad`) and `expr: "talking"` with `mouthOpen` synced to speech, settling to `neutral` right before black.
  - **Genuinely frozen / paralyzed victims:** Omit `liveTime` (`walkPhase: 0`, locked posture). Optional tiny frightened `lookX` / `lookY` darting only if terrified (`#47`).
- **Walking & side-profile rules:**
  - Moving left/right across frame → `view: "profile"`, `facing: 1` (right) or `-1` (left).
  - `walkPhase > 0` **only** while world X/Z position is actually moving; standing still → `walkPhase: 0`.
  - Give each visible character a distinct `liveSeed` (`0, 1.4, 2.8, 4.1, ...`) so crowds never breathe or blink in lockstep.
- **Creature / Zombie Shamble Kinematics (`zombieChar.ts`):**
  - Drive world-space movement with `zombieLurchProgress(p, numSteps)` (heavy forward lunge on lead-leg plant `0..0.42`, slow stall during trailing-leg drag `0.42..1.0`) instead of linear interpolation, paired with permanent `crookedTilt`, hunched lean, and involuntary micro-twitches.

## 2. Proven Portrait (`9:16`) Camera Recipes

| Shot Type | Typical Distance (`|camZ - subjZ|`) | `fov` | Notes |
| :--- | :--- | :--- | :--- |
| **Tight Emotional Close-Up** (head ~55–65% width) | `1.6 – 2.1` | `38–39` | `dofCInf: 6.5–8.5`; keep framing clean above chest/railing |
| **Over-the-Shoulder / Foreground Head Two-Shot** | `2.3 – 2.7` to main subject | `42–44` | Tuck foreground back-of-head into lower-left (`x ≈ -0.55..-0.68`, `z ≈ 0.8–1.1` ahead of main subject) so main subject + background light/prop stay 100% unobstructed |
| **Ground-Level Prop / Sneaker Macro** | `2.4 – 2.8` (`camY ≈ 0.70–0.78`) | `40` | Enable `subTop = true` so captions move to top safe-zone |
| **High `60°` Top-Down Diagonal Macro** | `camY ≈ 2.48`, `dz ≈ 1.8` | `40` | Great for dramatic shoe/floor reveals (`#37`, `#62`); `subTop = true` |
| **Reverse-Angle Prop Reveal** | Mirror `camX` & flip prop (`faceLeft={true}`) | `40` | Proves both sides of a prop (`#66 → #67`); add cool rim light on reverse cut |
| **Isometric Aerial Street** | `camY ≈ 12.2 → 6.8`, `dz ≈ 10` | `46` | `dofCInf: 0.0` (deep focus); animate footprints / 3D floating numbers |
| **Hard Cut to Solid Black** | Overlay `<AbsoluteFill style={{ background: "#000000" }} />` | — | Trigger ~`0.25–0.35 s` after the final spoken word and hide subtitles |

## 3. Lighting, Shadows & Klaus HD-2D Look
- **Shadow map (GPU-safe):** Always set `castShadow`, `shadow-mapSize={[2048, 2048]}`, `shadow-bias={-0.0005}` on ONE key `directionalLight` with tight `shadow.camera` bounds, `receiveShadow` on ground/floors/walls, and `castShadow` on 3D architecture/props. **NEVER enable `castShadow` on `pointLight`s** (6-face shadow cubemaps hang Remotion multi-tab GPU renders — keep local fake-GI bounce `pointLight`s non-shadow-casting!).
- **Soft oval contact shadows under characters:** Keep `castShadow` **OFF** on 2D character `<mesh>` cards and place a soft blurred radial contact shadow blob (`createContactShadowTexture()` `256×256`, `mats.shadowMat`, `opacity ≈ 0.86`, `y = 0.015`, `NOINK` layer) directly under every standing character (including inside secondary `WebGLRenderTarget` CCTV scenes) and inside `SingleSneaker` (kept on pavement even when `stepLift > 0`).
- **Klaus painterly shaders & post (`klaus-hd2d-rendering`):** Apply `applyKlausCharShader` to 2D character cards (protects black ink outlines via `inkMask`) and `applyKlausWorldShader` to non-emissive 3D meshes (albedo-masked vertical height gradient so dark windows stay velvety). Remove noisy wall `bumpMap`s, sync `setKlausMood(mood)` every frame, add `FogExp2` + deterministic floating dust `THREE.Points`, and pass `grainSeed={frame}` into `PostStack` (`ACES_FILMIC`, `Bloom 0.85`, `SMAA HIGH`).
- **ACES Filmic emissive calibration:** Under `ACES_FILMIC`, overly bright red emissives clip toward yellow — keep saturated red beacons/lamps around `emissive: "#ff1414", emissiveIntensity: 1.45`.
- **Daytime asphalt contrast:** Use mid-slate asphalt (`#5b616d`), never pitch black, so directional shadows pop cleanly.
- **Moody interiors / porches / night:** Keep `ambientLight` low (`0.34–0.44`) and rely on warm non-shadow `pointLight` bounce pools (`decay = 2`) + recessed 3D interior walls/doorframes so light naturally falls off into cool indigo shadows.
- **No face glare:** Never place additive glow sprites directly in front of a character's face.
- **Dynamic 3D/2D props:** Build articulated components (e.g., `<AnimatedKite />` with cel borders, cross-spars, and multi-segment travelling-wave ribbon tail; progressively stamping footprint meshes; fluttering/limp vent ribbons; crisp small particle droplets) rather than flat static planes.
- **Safe large-file edits:** When editing large episode TSX files with `edit_file`, always include 2–3 unique surrounding lines in `Target` (never generic lines like `return (` or `</>`) so multi-occurrence replacement cannot corrupt sibling shots.
