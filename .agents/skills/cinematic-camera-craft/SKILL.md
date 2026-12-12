---
name: cinematic-camera-craft
description: >-
  Direct cinematic Three.js + Remotion 3D cameras, motion-designer cubic-Bézier curves,
  dual-clock bullet-time orbits, 3-step jump-cut punch-ins, crash-zoom slams, global hit-stop
  freezes, deterministic handheld breathing, and rolling odometer diegetic HUD numbers using
  `src/engine/camCraft.ts` and `src/engine/CamOverlays.tsx` (distilled from
  Vincentwei1021/video-shotcraft [Apache-2.0] and hughminhphan/motion-kit [MIT]).
  Use whenever choreographing episode cameras, tuning hooks/twists/climax shots, or fixing
  flat robotic camera tweens.
---

# Cinematic Camera Craft & Motion-Designer Grammar (`30 fps` · `Three.js` + `Remotion`)

Distilled from [`video-shotcraft`](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0) and [`motion-kit`](https://github.com/hughminhphan/motion-kit) (MIT), built 100% deterministically in `src/engine/camCraft.ts` and `src/engine/CamOverlays.tsx`.

---

## 1. Core Motion-Designer Rules (`motion-kit`)
1. **Never default to linear `lerp` or generic `smoothstep` on cameras/props:** Pick a curve by intent from `CAM_CURVES`:
   - `CAM_CURVES.heavy` — 3D cameras, heavy doors, dramatic reveals.
   - `CAM_CURVES.land` — fast entrances with a long confident settle.
   - `CAM_CURVES.whip` — AE 85% Easy Ease (*hang → snap → hang*) for whip-pans & digit rolls.
   - `CAM_CURVES.leave` — accelerating exits (`~0.65×` entrance duration).
   - `CAM_CURVES.rushIn` — rapid ease-in crash-zoom plunges.
2. **Spherical Orbit Cameras, Never Flat XYZ Tweens:** Use `evalOrbitCamera(t, keys, { handheldAmp, aliveDriftAz })` so distance interpolates geometrically (`d0 * (d1/d0)^p`) and rotations stay true curved arcs.
3. **Holds Stay Alive:** Never freeze a camera dead after a move — add subtle `handheld(t, 0.012)` or `aliveDriftAz` so the frame breathes until the cut (unless total stillness is a deliberate horror beat).
4. **Uneven Cause-Effect Reactions, Never Even Staggers:** Use `reactOffsetSec(i)` (`0, 2, 4.5, 7.5, 11, 15 frames @ 30fps`) and `lagged(fn, frame, delayFrames)` instead of robotic `i * 0.1s` loops.
5. **Duration From Distance & Weight:** Use `durFromDist(dist, weight)` (`0.7` light, `1.0` normal, `1.35` heavy) so small UI shifts snap fast while big camera travels take earned time.

---

## 2. Signature Camera Devices & Restraint Budgets (`video-shotcraft`)

| Device | Function / Component | Best Story Slot | Max Uses / Episode |
|---|---|---|---|
| **3-Step Jump-Cut Punch-In** | `jumpCutPunchIn()` + `<JumpCutTick />` | `0–3 s` hook or `40–55 s` anomaly lock-on (`1.0× → 1.48× → 2.12×`) | `1–2×` (always pair each step with a `plinkfx` `click-hard` / `tick`!) |
| **Crash-Zoom Punch** | `crashZoomPunch(..., { mode: "impact" \| "elastic" })` | Shock reveal / naming a key object (`6 fr` pull-back → `6 fr` rush) | `≤ 2×` (never mix elastic bounce + impact shake on same shot) |
| **Dual-Clock Bullet-Time Orbit** | `bulletTimeClock()` + `evalOrbitCamera()` | Climax freeze while camera orbits `35–55°` around suspended action | `≤ 1×` |
| **Global Hit-Stop + Impact Frame** | `hitStopClock()` + `<ImpactFlash />` | Single hardest climax punch/crash (`2–3 fr` global freeze + speed-lines) | `≤ 1×` (MUST lock to a `plinkfx` `hit-heavy` / `horror-sting`!) |
| **Warm Optical Flash Cut** | `<FlashCut />` | Flashback transition, dark→bright twist cut, insight pop | `1–2×` |
| **Rolling Odometer Numbers** | `drawDigitRollCanvas()` (3D screen) / `<DigitRoll />` (overlay) | Diegetic counters (`50 → 49`, `1 → 0`, countdowns, money) | Anytime numbers flip |

---

## 3. Beat-Synced Precision
- Store all musical beat timestamps in **floating-point seconds** (`t_i = t0 + i * T`), converting to Remotion frames only at the final boundary (`Math.round(t * 30)`), keeping visual-to-audio sync error `≤ 1–2 frames`.
