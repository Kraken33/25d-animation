---
name: episode-act-production
description: >-
  Build, animate, visually verify, and render a 2.5D Three.js + Remotion episode
  one Act at a time with expressive grounded character acting (`charMotion.ts`),
  cinematic camera helpers (`camCraft.ts`), and final HD QC. Use whenever
  implementing scenes, polishing an act, fixing character/prop motion, or
  rendering a new episode.
---

# Episode Act-by-Act Production & Visual QA

Never build all acts blind and launch a full-episode render upfront. Build, spot-check, render, inspect, and get user sign-off **one Act at a time (~15–22 s each)**, then render the full HD master once every act is approved.

## Step-by-Step Act Loop (Repeat for Act 1 → Act N)

### 1. Implement One Act at a Time
Consult [references/animation-and-camera-patterns.md](./references/animation-and-camera-patterns.md) for `charMotion.ts`, `camCraft.ts`, and portrait camera recipes:
- **Camera & Framing:** Frame emotional close-ups tight (**head ~55–65% of portrait width**). Mix elevations (ground macros, high top-down POVs, aerials, Dutch tilts, reverse angles, over-the-shoulder two-shots). Verify no beams, railings, props, or foreground heads block faces.
- **Character Acting (`src/engine/charMotion.ts` & `src/engine/liveChar.ts`):**
  - Drive hero/speaking characters via `composeCharMotion(idlePersonality(t, preset, seed), ...)` with **1–2 purposeful story beats per shot** (`beatSigh`, `beatStartle`, `beatDoubleBlink`, `beatNod`, `beatHeadShake`, `beatLeanIn`, `beatDoubleTake`, `beatHeadTurnArc`, `eyeSaccade`). Keep motion grounded and restrained.
  - Use `autoViewFromCamera(charPos, charFacingYaw, camPos)` (or explicit `cameraYaw` / `cameraPitch`) under steep high/low/orbiting cameras so 2D cards never look like tilted flat cardboard.
  - Omit `liveTime` / use `idlePersonality(t, "frozen")` on paralyzed/frozen characters.
  - Use `view: "profile"` + `facing: 1 | -1` for sideways movement; set `walkPhase: 0` whenever stationary (**never walk in place**).
- **Dynamic Props:** Animate story props naturally (stamping footprints, fluttering kites/ribbons, rain ripples, lifted mid-stride shoes) instead of static sprites.
- **Visual Look & Characters:** Follow `klaus-hd2d-rendering` for shaders/lighting/GPU-safe shadows and `bezier-character-design` for any new character rigs or expressions.
- **Macro Caption Protection:** Add every ground-level/prop macro time range to `subTop` so captions shift to `position="top"` inside `SAFE_ZONES.combined` and never cover key numbers or props.
- **Fast Still Spot-Check:** Before rendering an act, spot-check tricky shots in ~1–2 s:
  ```bash
  npx remotion still <Composition> <out.png> --frame=<N> --gl=angle
  ```

### 2. Typecheck & Render Just This Act
Compute the Act's frame range (`startFrame = Math.floor(startSec * 30)`, `endFrame = Math.ceil(endSec * 30)`) and run:

```bash
npm run typecheck && npm run render -- <Composition> \
  --range <startFrame>-<endFrame> \
  --out actN.mp4 \
  --audio episodes/<ep>/audio/mix.wav
```

`scripts/render.mjs` automatically prepends `out/<Composition>/` and slices/muxes the matching audio window into `out/<Composition>/actN.mp4`. Always pass a bare filename (`--out actN.mp4`).

### 3. Self-Inspect Before Presenting to User
- **For original episodes:** Inspect 3–6 representative stills (via `remotion still` or frames from `actN.mp4`) with `read_file` to confirm clean framing, unobstructed faces, readable captions/HUDs, and grounded contact shadows.
- **Optional QA Sheets (`make_qa_sheets.py`)** — use `compare` when adapting a reference video, or `motion` only when debugging a tricky animation/prop beat:
  ```bash
  # Reference comparison (ORIG top / OURS bottom with visual-drift score)
  python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py compare \
    --video out/<Comp>/actN.mp4 --start-frame <startFrame> \
    --orig-dir <artifact_dir>/scratch/orig_shots \
    --shots "61:91.20:Porch,62:92.65:60deg" \
    --out <artifact_dir>/<ep>_actN_compare.jpg

  # 6-frame motion strip (debug frozen characters or animated props)
  python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py motion \
    --video out/<Comp>/actN.mp4 --start-frame <startFrame> \
    --times "93.30,93.50,93.70,93.90,94.00" \
    --title "ACT N · SHOT #XX" \
    --out <artifact_dir>/<ep>_actN_motion.jpg
  ```

Fix any visual/framing defect and re-render `actN.mp4`, then share `out/<Comp>/actN.mp4` with the user for approval before moving to the next Act.

---

## Final Full-Length Master Render & QC (Only After All Acts Are Approved)

1. **Render Complete HD Episode:**
   ```bash
   npm run typecheck && npm run render -- <Composition> \
     --audio episodes/<ep>/audio/mix.wav
   ```
2. **Verify Stream Specs & 18-Frame QC Sheet:**
   ```bash
   ffprobe -v error \
     -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,sample_rate,channels \
     -of default=noprint_wrappers=1 out/<Comp>/final.mp4

   python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py qc \
     --video out/<Comp>/final.mp4 \
     --stamps "0.55:A1_01,9.45:A1_06,..." \
     --out <artifact_dir>/<ep>_final_18frame_qc.jpg
   ```
   Inspect `<ep>_final_18frame_qc.jpg` via `read_file` and confirm `1080×1920`, `30 fps`, H.264 + AAC `48 kHz` stereo, duration `> 60 s`, zero unintended black/glitched frames, and clean captions.

## References & Companion Skills
- [Acting, Camera & Framing Cheat Sheet](./references/animation-and-camera-patterns.md)
- Companion skills: `bezier-character-design`, `klaus-hd2d-rendering`
