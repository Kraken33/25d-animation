---
name: animation-principles
description: >-
  Apply Disney's 12 Principles of Animation (adapted from dylantarre/animation-principles,
  MIT) directly to deterministic 30 fps Three.js + Remotion 2.5D character acting
  (`src/engine/charMotion.ts`, `modernChar.ts`), camera choreography, and prop motion.
  Use whenever choreographing character beats, fixing stiff/robotic motion, tuning
  anticipation/arcs/follow-through/timing, or reviewing animated acts before render.
---

# Disney's 12 Animation Principles for 2.5D Shorts (`30 fps` · `Three.js` + `Remotion`)

Adapted from [`dylantarre/animation-principles`](https://github.com/dylantarre/animation-principles) (MIT) and calibrated strictly to this workspace's **restrained, grounded 2.5D storytelling rules** (`AGENTS.md`):
- **Deterministic pure functions of time `t` (`frame / 30`)** — zero mutable frame state so Remotion multi-tab rendering is 100% reproducible.
- **Grounded restraint** — never rubbery cartoon bouncing or constant idle waving; give each close-up or character beat **1–2 purposeful, story-motivated actions** backed by real weight, anticipation, arcs, and follow-through.

---

## 1. The 12 Principles → Our Engine Mapping

| # | Principle | Concrete Rule in This Workspace (`30 fps`) | Engine Hook (`src/engine/charMotion.ts` / Three.js) |
|---|---|---|---|
| 1 | **Squash & Stretch** | Subtle volume-preserving elasticity (`±2–5%` max for humans: `squash: -0.04..+0.05`). Never rubbery idle wobble. | `squash` in `beatStartle`, `beatImpactSettle`, `beatDoubleTake` |
| 2 | **Anticipation** | Reverse counter-motion **2–4 frames (`0.07–0.13 s`)** before small actions; **5–8 frames (`0.16–0.27 s`)** before major takes or lunges. | `anticipationCurve()`, `beatLeanIn`, `beatDoubleTake`, `beatNod` |
| 3 | **Staging** | **One focal idea per shot.** Hold background/crowd slower & lower amplitude while hero acts. Verify silhouette clarity on every key pose. | `idlePersonality()` + `crowdLifeOpts()` amplitude hierarchy |
| 4 | **Pose-to-Pose + Straight-Ahead** | Author hero acting **Pose-to-Pose** (Key Pose → Hold → Breakdown → Settle); use **Straight-Ahead** math only for wind, dust, hair, kite tails, rain ripples. | `poseToPose()`, `eyeSaccade()`, `dampedOvershoot()` |
| 5 | **Follow-Through & Overlapping Action** | **Never move torso, head, eyes, and arms on the same frame!** **Eyes lead by 2–3 frames**, torso drives, **head lags 3–4 frames (`0.10–0.13 s`)**, shoulders/arms settle **5–6 frames (`0.16–0.20 s`)** later. | `overlapLag()`, `beatHeadTurnArc()`, `beatDoubleTake()`, `beatStartle()` |
| 6 | **Slow In / Slow Out** | **Zero linear `lerp` on living motion or camera pushes.** Use `easeInOutCubic` / `easeOutCubic` / `anticipationCurve` / `dampedOvershoot`. | `easeOutCubic`, `easeInOutSine`, `dampedOvershoot`, `smoothstep` |
| 7 | **Arc** | Natural joints rotate around pivots — heads, hands, and cameras travel in **curved arcs**, never flat horizontal straight lines (e.g., head dips subtly downward mid-turn before rising on target). | `arcDip()`, `beatHeadTurnArc()`, `beatPointGesture()` |
| 8 | **Secondary Action** | One quiet supporting cue reinforces the main emotion without stealing focus: shoulder drop on exhale, brow/gaze lead, subtle breath-hold before shock, double-blink during confusion. | `beatSigh`, `beatDoubleBlink`, `beatBreathHold`, `beatWeightShift` |
| 9 | **Timing (`30 fps` budget)** | Speed communicates **mass & emotion**: `2–3 fr` = snap/saccade; `4–6 fr` = startle/double-take; `8–12 fr` = natural turn/nod; `18–30 fr` = heavy sigh/dread; **3–6 fr hold** on peak expression so the eye reads it! | Explicit `30 fps` durations in every `beat*` helper |
| 10 | **Exaggeration** | Push **timing contrast** and **key-pose silhouette** (longer hold before snap, crisp pose contrast), not rubbery anatomy distortion. | Peak hold frames + silhouette separation |
| 11 | **Solid Drawing** | Maintain 3D form, contact shadows, and perspective consistency across angles (`autoViewFromCamera`, true `view: "profile"` when walking sideways, grounded `createContactShadowTexture`). | `autoViewFromCamera()`, `createCharNormalMap(true)` |
| 12 | **Appeal** | Distinctive rhythm per character (`calm`, `nervous`, `confident`, `frozen`) + Big–Medium–Small silhouette clarity + readable emotional intent. | `idlePersonality(t, preset, seed)` |

---

## 2. `30 fps` Frame-Budget Cheat Sheet

Use these exact durations when timing beats in Remotion (`t = frame / 30`):

| Action Type | Frames @ 30 fps | Seconds | Principle Notes |
|---|---|---|---|
| **Eye saccade (gaze snap)** | `2–3 fr` | `0.07–0.10 s` | Snap fast, then **HOLD completely still** (`eyeSaccade`). Never sine-drift pupils. |
| **Blink** | `3–4 fr` | `0.10–0.13 s` | Closed `3–4 fr`; double-blink gap `4 fr` (`beatDoubleBlink`). |
| **Micro-anticipation** | `3–4 fr` | `0.10–0.13 s` | Opposite direction `-15%..-25%` before nod, lean, or gesture. |
| **Startle / Double-Take snap** | `3–5 fr` | `0.10–0.17 s` | Fast out, `4–6 fr` peak hold, then damped settle with `3–4 fr` head lag. |
| **Natural head turn (Arc)** | `8–12 fr` | `0.27–0.40 s` | Eyes lead by `3 fr`; head dips subtly along downward arc mid-turn; blink at midpoint masks large turns. |
| **Deliberate gesture / point** | `10–14 fr` | `0.33–0.47 s` | `3–4 fr` pull-back anticipation → curved arc extension → `3 fr` overshoot settle. |
| **Heavy sigh / dread** | `45–60 fr` | `1.5–2.0 s` | Slow inhale (`38%`) → peak hold (`10%`) → weighted exhale + delayed shoulder/head drop (`52%`). |
| **Camera push / Whip-pan** | `8–14 fr` whip / `60+ fr` push | `0.27–0.47 s` / `2.0+ s` | Never linear! Ease out into target framing with `0.05 s` micro-settle on fast moves. |

---

## 3. Pre-Render Motion Diagnostic Checklist

Before approving any character shot or act, audit against these 6 classic "AI/robotic animation" bugs:

1. **Unison Robot Bug (Missing Overlap):** Do torso, head, eyes, and arms start and stop on the exact same frame?
   → *Fix:* Lead with `eyeSaccade` (`-0.08 s`), drive `bodyLean` at `0`, lag `headTilt`/`headShiftX` by `+0.09..0.12 s`, lag `armOffset` by `+0.14..0.18 s`.
2. **Telegraphed-Nothing Bug (Missing Anticipation):** Does a nod, lean, reach, or startle pop from static `0` straight to peak?
   → *Fix:* Wrap with `anticipationCurve()` or use `beatDoubleTake` / `beatHeadTurnArc` / `beatPointGesture`.
3. **Flat Slider Bug (Missing Arc):** Does the head or hand slide horizontally in a straight line?
   → *Fix:* Add vertical curvature (`arcDip`) so turns dip slightly at midpoint and arm raises sweep in a natural shoulder arc.
4. **Floaty Sine-Wave Bug (Missing Slow-In/Out & Holds):** Are pupils, hands, or body drifting continuously on `Math.sin(t)`?
   → *Fix:* Replace continuous sine with **Pose → Hold → Ease → Hold** (`poseToPose`, `eyeSaccade`, `idlePersonality`).
5. **No-Weight Snap Bug (Missing Follow-Through):** Does an abrupt stop freeze dead on frame N?
   → *Fix:* Add restrained `dampedOvershoot()` (`3–6%` past target) so mass visibly settles.
6. **Rubbery Over-Animation Bug (Violating `AGENTS.md`):** Is `squash` > `0.06` or is the character bobbing constantly while idle?
   → *Fix:* Cap human `squash` at `±0.05` on peaks only, keep `idlePersonality` subtle, and omit motion completely on `frozen` characters.

---

## 4. Hand & Contact Contract (Adapted from `three-d-hands-contacts`, MIT)

Whenever a character touches, grips, lifts, or leans on a prop (mug, button, door handle, phone, railing, ladder):
1. **Four Explicit Phases (`approach → establishment → hold → release`):** Never teleport a hand into a grip. Pre-shape the hand open during `approach`, close fingers onto the handle/prop during `establishment`, hold locked with zero slide, and open cleanly on `release`.
2. **Fixed Bone Lengths — Move the Prop, Never Rubber-Stretch the Arm:** Use `solveArm2BoneIK` with fixed upper-arm & forearm lengths (`122 + 114 px`). Always place buttons, handles, and table props *inside* the character's reach envelope instead of stretching sleeves unnaturally.
3. **Prop-Frame Contact Anchor:** Compute the hand/wrist target in the **prop's local rotated frame** (e.g., mug handle `(mugX, mugY) + rotate(handleLocal, mugTilt)`), never hardcoded world coordinates, so tilting or moving the prop never causes wrist sliding or clipping.
4. **No Overshoot Spring on Locked Contacts:** Never stack free spring bounce on a hand gripping a solid support or holding a prop — lock the grip cleanly and put secondary follow-through on the torso/head/knees instead.
5. **Layered Grip Depth & Silhouette Clarity:** Draw back-palm behind the handle, prop/handle in the middle, and wrapped fingers/thumb on top so the grip reads unmistakably in silhouette.

---

## 5. Detailed Principle Reference

For deep theory, domain interactions, and troubleshooting recipes for all 12 principles, read [references/twelve-principles.md](references/twelve-principles.md).
