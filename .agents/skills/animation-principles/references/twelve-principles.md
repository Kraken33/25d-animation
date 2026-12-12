# Twelve Principles of Animation — Distilled Reference

> Adapted from [dylantarre/animation-principles](https://github.com/dylantarre/animation-principles) (MIT License, © Dylan Tarre) and tailored for 30 fps 2.5D Three.js + Remotion storytelling.

---

## 1. Squash & Stretch
- **Core rule:** Preserve volume — when mass compresses vertically, it widens slightly horizontally (handled via `squash` in `modernChar.ts`).
- **Elasticity spectrum:**
  - *Humans in grounded drama:* `±0.02..0.05` peak only (on sudden startle, impact landing, or heavy weight drop).
  - *Props (doors, buttons, UI badges, diegetic HUDs):* `±0.03..0.08` on click/pop impacts.
- **Anti-pattern:** Continuous squash oscillation during idle — looks rubbery and destroys dramatic tension.

## 2. Anticipation
- **Core rule:** Every intentional action is preceded by a smaller **counter-movement** in the opposite direction (Newton's 3rd law + viewer attention cue).
- **Ratio:** Roughly `1:2` to `1:3` anticipation-to-action (`3–4 frames` wind-up before a `8–12 frame` action).
- **Examples in our shorts:**
  - Before nodding down → head lifts subtly up (`-30%`) for 3 frames.
  - Before leaning in to inspect a clue → torso recoils slightly back for 3 frames.
  - Before pointing or reaching for a button → hand pulls back slightly toward torso before sweeping out.
  - Before a camera push-in on a shock reveal → `2–3 frames` stillness or tiny pull-back makes the punch hit twice as hard.

## 3. Staging
- **Core rule:** **One clear idea per shot.** Every frame has a single primary focal point.
- **Attention hierarchy:**
  1. *Primary action:* Hero's key emotional beat or diegetic HUD flip.
  2. *Secondary action:* Supporting gesture/breath (lower amplitude, offset timing).
  3. *Ambient life:* Background crowd / dust / lighting flicker (never competing in speed or contrast with the hero).
- **Silhouette test:** Would the hero's emotion and action still read if filled solid black against white? Always keep arms separated from torso contour on gestures (`point`, `reach_button`, `plead`).

## 4. Straight Ahead Action & Pose to Pose
- **Pose-to-Pose** (use for **characters & cameras**): Define exact key poses at story beats, hold them long enough to read (`0.25–0.60 s`), and connect them with crisp eased breakdowns (`poseToPose()`).
- **Straight-Ahead** (use for **physics & environment**): Continuous procedural simulation of wind-whipped ribbons, dust particles, rain ripples, flicker, smoke.

## 5. Follow-Through & Overlapping Action
- **Core rule:** Connected parts of a body have different mass and stiffness, so they **never start or stop simultaneously**.
- **Chain order for human characters (`30 fps`):**
  1. **Eyes** (`t - 0.08 s` / `2–3 frames` BEFORE the head turns — *eyes always lead the head!*).
  2. **Torso / Spine** (`t = 0`, primary driver).
  3. **Head / Neck** (`t + 0.09..0.12 s` / `3–4 frames` drag + soft overshoot settle).
  4. **Shoulders / Arms / Props** (`t + 0.14..0.18 s` / `4–6 frames` drag & settle).
- **Why it matters:** Simply offsetting head and arm response by 3–5 frames transforms a stiff "paper cutout" into a believable living actor.

## 6. Slow In & Slow Out (Easing)
- **Core rule:** Real mass accelerates out of stillness and decelerates into a stop.
- **Default curves:**
  - *Snappy reaction / UI HUD pop:* `easeOutCubic` or `dampedOvershoot`.
  - *Natural turn / gesture / camera move:* `easeInOutSine` or `smoothstep` with asymmetric weighting (faster acceleration into arrival, longer cushion at settle).
  - *Heavy impact / hard cut shock:* `easeInQuad` into impact, zero cushion (instant stop + micro-recoil).
- **Ban list:** Raw linear `a + (b - a) * p` on character joints or camera dollies (except steady mechanical conveyor/train motion).

## 7. Arc
- **Core rule:** Because limbs and necks pivot around joints, organic movement follows **curved paths**, never straight lines.
- **Practical application in `modernChar.ts`:**
  - During a horizontal `headShiftX` / head turn, add a subtle **downward midpoint dip** (`arcDip(p)`) in `headTilt` and `lookY`, optionally paired with a midpoint blink on wide turns (classic Disney "blink-through-turn").
  - During `armOffsetL` / `armOffsetR` raises or pointing, curve `X` and `Y` out of phase so the wrist travels along a circular shoulder arc rather than a diagonal ruler line.

## 8. Secondary Action
- **Core rule:** A small supporting movement enriches the primary emotion without upstaging it.
- **High-value secondary actions in our shorts:**
  - *Exhale / relief:* Primary = shoulders & chest drop; Secondary = eyes briefly close + slight downward glance.
  - *Realization / suspicion:* Primary = lean in; Secondary = crisp double-blink (`beatDoubleBlink`) + narrowed gaze lock.
  - *Dread / freeze:* Primary = body freezes completely (`breath: 0`); Secondary = frightened eye saccades left/right + micro `tremble`.

## 9. Timing
- **Core rule:** The number of frames between poses defines **weight, age, and emotion**.
  - *Fast (`2–5 fr`):* Startle, eye snap, panic, realization, light objects.
  - *Medium (`8–14 fr`):* Conversational nod, look-around, purposeful gesture.
  - *Slow (`20–45 fr`):* Dread, exhaustion, heavy doors, solemn twist.
- **Holds are half of acting:** A snappy `5-frame` reaction followed by a `12-frame` stillness hold reads 10× stronger than a mushy `17-frame` continuous drift.

## 10. Exaggeration
- **Core rule:** Push the **readability of the idea** past literal webcam realism — in our grounded style, exaggerate **timing contrast** (crisp snap vs. dead stillness) and **pose clarity** rather than distorting anatomy.
- **Never exaggerate everything equally:** Contrast makes the climax beat feel shocking.

## 11. Solid Drawing
- **Core rule:** Forms must feel three-dimensional and physically anchored in the 3D set.
- **In our pipeline:** Always pair 2D cards with `createCharNormalMap(true)`, `applyKlausCharShader`, `autoViewFromCamera()`, grounded `createContactShadowTexture()`, and true `view: "profile"` whenever a character moves sideways.

## 12. Appeal
- **Core rule:** Appeal = `Clarity × Distinctiveness × Consistency × Polish`.
- **In our pipeline:** Give every character a consistent motion signature via `idlePersonality(t, preset, seed)` (`calm` vs. `nervous` vs. `confident` vs. `frozen`) so even without dialogue, the audience reads who is confident and who is terrified within 1 second.
