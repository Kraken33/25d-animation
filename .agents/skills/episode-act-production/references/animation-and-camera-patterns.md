# Acting, Camera & Framing Cheat Sheet (`30 fps` · `Three.js` + `Remotion`)

Concise engine reference for `src/engine/charMotion.ts`, `src/engine/camCraft.ts`, `src/engine/CamOverlays.tsx`, and proven `9:16` portrait framing.

---

## 1. Character Acting (`src/engine/charMotion.ts` + `liveChar.ts`)

All acting functions are **deterministic pure functions of time `t = frame / 30`** (zero mutable state across Remotion workers).

- **Standard Hero Pattern:** Combine `idlePersonality(t, preset, seed)` (`"calm" | "nervous" | "confident" | "frozen"`) with **1–2 story-motivated beats per shot** via `composeCharMotion(...)`:
  - `eyeSaccade()` — crisp 2–3 frame gaze snaps with still holds (never sine-drift pupils).
  - `beatDoubleBlink()` / `beatSigh()` / `beatBreathHold()` — subtle micro-reactions.
  - `beatNod()` / `beatHeadShake()` / `beatLeanIn()` / `beatWeightShift()` — grounded conversational beats.
  - `beatStartle()` / `beatDoubleTake()` / `beatHeadTurnArc()` / `beatPointGesture()` — dramatic beats with built-in anticipation (`2–4 fr`), curved arc dip, and overlapping follow-through (eyes lead → torso → head lags → arms settle).
- **Multi-Angle Perspective:** Call `autoViewFromCamera(charPos, charFacingYaw, camPos)` (or pass explicit `cameraYaw` / `cameraPitch`) under steep high/low/orbiting cameras so 2D rigs redraw for the exact 3D angle.
- **Restraint Rules:**
  - Keep motion grounded (no constant idle arm waving, rubbery sway, or head bobbing).
  - `walkPhase > 0` **only** while world X/Z position is moving; stationary → `walkPhase: 0`.
  - Sideways walks/looks → `view: "profile"` with `facing: 1 | -1`.
  - Frozen/paralyzed characters → `idlePersonality(t, "frozen")` (omit `liveTime`).
  - Give crowd characters distinct seeds (`0, 1.4, 2.8, ...`) so they never blink in lockstep.
- **Prop Contacts:** Place buttons/handles/mugs inside fixed arm reach (`solveArm2BoneIK`) and compute grip targets in the prop's local rotated frame so hands never rubber-stretch or slide.

---

## 2. Cinematic Camera Helpers (`src/engine/camCraft.ts` + `CamOverlays.tsx`)

Use easing curves instead of linear `lerp`, and keep signature devices **sparing** so they hit hard:

- **Curves (`CAM_CURVES`):** `heavy` (3D cameras/doors), `land` (fast entrance + confident settle), `whip` (whip-pans/digit rolls), `leave` (accelerating exits), `rushIn` (crash-zooms).
- **Living Holds:** Add subtle `handheld(t, 0.012)` or `evalOrbitCamera(t, keys, { aliveDriftAz })` so holds breathe naturally (except deliberate frozen horror beats).
- **Uneven Staggers:** Use `reactOffsetSec(i)` / `lagged(fn, frame, delayFrames)` instead of robotic `i * 0.1s` loops.
- **Signature Devices (use sparingly!):**
  - `jumpCutPunchIn()` + `<JumpCutTick />` — 3-step zoom lock-on (`1–2×/ep`, pair with `plinkfx` `click-hard`/`tick`).
  - `crashZoomPunch(..., { mode: "impact" | "elastic" })` — shock reveal (`≤ 2×/ep`).
  - `bulletTimeClock()` + `evalOrbitCamera()` — climax slow-mo orbit (`≤ 1×/ep`).
  - `hitStopClock()` + `<ImpactFlash />` — single 2–3 frame climax impact freeze (`≤ 1×/ep`, lock to `hit-heavy`/`horror-sting`).
  - `<FlashCut />` — brief warm optical flash transition (`1–2×/ep`).
  - `drawDigitRollCanvas()` / `<DigitRoll />` — rolling odometer counters for 3D screens & HUDs.

---

## 3. Proven `9:16` Portrait Camera Presets

| Shot Type | Distance (`|camZ - subjZ|`) | `fov` | Notes |
|---|---|---|---|
| **Tight Emotional Close-Up** (head ~55–65% width) | `1.6 – 2.1` | `38–39` | `dofCInf: 6.5–8.5`; keep framing clean above chest/railing |
| **Over-the-Shoulder Two-Shot** | `2.3 – 2.7` to subject | `42–44` | Tuck foreground head into lower corner (`x ≈ -0.6`, `z ≈ +0.9`) |
| **Ground-Level Prop Macro** | `2.4 – 2.8` (`camY ≈ 0.72`) | `40` | Set `subTop = true` so captions move to top safe-zone |
| **High `60°` Top-Down Macro** | `camY ≈ 2.48`, `dz ≈ 1.8` | `40` | Great for floor/prop reveals; `subTop = true` |
| **Isometric Aerial** | `camY ≈ 12.2 → 6.8`, `dz ≈ 10` | `46` | `dofCInf: 0.0` (deep focus) |
| **Hard Cut to Solid Black** | `<AbsoluteFill style={{ background: "#000" }} />` | — | Trigger cleanly after final line & hide subtitles |

---

## 4. Safe Large-File Edits
When editing large episode `.tsx` files with `edit_file`, include 2–3 unique surrounding lines in `Target` (never generic lines like `return (` or `</>`) so multi-occurrence replacement cannot corrupt sibling shots.
