---
name: episode-act-production
description: >-
  Build, animate, visually verify (with quantitative visual-drift scoring and
  motion-delta strips), render a 2.5D Three.js + Remotion episode act by act
  with restrained living-character animation, run final HD QC, and generate
  quantitative optimization telemetry (`ANALYTICS_NOTES.md`). Use whenever
  implementing scenes, polishing an act, fixing character/prop motion, or
  rendering a new episode.
---

# Episode Act-by-Act Production & Visual QA

Never build all acts blind and launch a 5-minute full render upfront. Build, render, self-inspect (visually AND quantitatively), and get user sign-off **one Act at a time (~15–22 s each)**, then render the full HD master once every act is approved.

## Step-by-Step Act Loop (Repeat for Act 1 → Act N)

### 1. Plan & Implement One Act at a Time
Keep context lean by reading **only the current Act's rows** from `<ep>_original_shotlist.md` and `<artifact_dir>/scratch/rhythm_and_sound.md`, and consult [references/animation-and-camera-patterns.md](./references/animation-and-camera-patterns.md) while implementing:
- **Camera, Timing & Framing:** Match every hard cut in the shotlist using exact `30 fps` frame timing where possible (`@frame` alignment). Frame close-ups tight (**head ~55–65% of portrait width**). Match camera moves observed in `orig_moving_keyframes_sheet_*.jpg` (`START → MID → END`) and mix elevations (ground macros, `~60°` top-down POVs, isometric aerials, Dutch tilts, reverse angles, angled 3/4 recessed rooms, over-shoulder POVs, hard cut to black).
- **Restrained Living Character Animation (`modernChar.ts`):**
  - Pass `liveTime: t` + unique `liveSeed` for every non-frozen character (provides grounded breathing + rare natural blink + subtle micro-facial life only).
  - Choreograph strictly **1–2 purposeful subtle movements per close-up shot** (e.g., blooming smile + gentle nod; downward eye glance + slight tilt; slow lean + unblinking gaze). Do NOT stack simultaneous arm waving, head bobbing, squash-and-stretch, and body sway.
  - Omit `liveTime` on genuinely frozen/paralyzed characters (optional tiny frightened eye-darts only).
  - Use `view: "profile"` + `facing: 1 | -1` for sideways movement or looks.
  - Set `walkPhase: 0` whenever a character is stationary (**never walk in place**).
- **Animated Story Props:** Never leave dynamic props as static sprites (animate footprints stamping on pavement, kites fluttering/whipping in wind, shoes lifting/tilting mid-stride with grounded contact shadows, rain ripples, sneeze droplets).
- **Lighting, Klaus HD-2D & Shadows:** Follow the `klaus-hd2d-rendering` skill: apply `applyKlausWorldShader` to non-emissive 3D materials, sync `setKlausMood(mood)` per frame, use `PostStack` (`ACES_FILMIC`, `Bloom 0.85`, `SMAA`, `grainSeed={frame}`), match the reference shot's measured **key-light side**, **exposure (`L`)**, **warmth (`W`)**, and **dominant palette hexes** from `rhythm_and_sound.md`. Use ONE `2048×2048` `directionalLight` shadow caster (NEVER `castShadow` on `pointLight`s!) and soft blurred radial contact shadow blobs (`mats.shadowMat`, `castShadow` OFF on character cards) beneath every character and shoe. Avoid additive glow sprites directly over faces.
- **Character Rig Cohesion:** Follow `bezier-character-design` for any new characters or expressions (100% Bézier Big–Medium–Small proportions, Y-billboard `PlaneGeometry`, `createCharNormalMap(true)`, `applyKlausCharShader`).
- **Fast Still Spot-Check:** Before launching a 45–60 s Act render, verify framing and lighting on tricky shots in ~1–2 s with `npx remotion still <Composition> <out.png> --frame=<N> --gl=angle`.
- **Macro Caption Protection:** Add every ground-level/prop macro time range to `subTop` so captions shift to `position="top"` inside `SAFE_ZONES.combined` and never cover key numbers or props.

### 2. Typecheck & Render Just This Act (~35–60 s)
Compute the Act's frame range (`startFrame = Math.floor(startSec * 30)`, `endFrame = Math.ceil(endSec * 30)`) and run:

```bash
npm run typecheck && npm run render -- <Composition> \
  --range <startFrame>-<endFrame> \
  --out actN.mp4 \
  --audio episodes/<ep>/audio/mix.wav
```

`scripts/render.mjs` automatically prepends `out/<Composition>/` and slices/muxes the matching audio window (`-ss` / `-t` / `-shortest`) into `out/<Composition>/actN.mp4`. Always pass a bare filename (`--out actN.mp4`, never `--out out/<Comp>/actN.mp4`).

### 3. Generate & Self-Inspect Comparison Sheets + Quantitative Motion Strips
Use [scripts/make_qa_sheets.py](./scripts/make_qa_sheets.py) BEFORE presenting the act to the user:

- **Side-by-side comparison (`ORIG` top / `OURS` bottom) with visual match scoring** when adapting a reference video:
  ```bash
  python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py compare \
    --video out/<Comp>/actN.mp4 --start-frame <startFrame> \
    --orig-dir <artifact_dir>/scratch/orig_shots \
    --shots "61:91.20:Porch,62:92.65:60deg,63:93.75:OpaSmile" \
    --out <artifact_dir>/<ep>_actN_compare.jpg
  ```
  The script scores each shot (`0–100`), displays `Match`, structural layout `%`, exposure drift (`dL`), and warmth drift (`dW`) right on the `OURS` banner, and prints a **worst-shots-first fix list** (e.g., too bright `-> lower ambientLight`, subject shifted right `-> adjust camX`). Fix the lowest-scoring / drifted shots first!
- **6-frame motion strip with frame-to-frame pixel delta (`d%`)** for animated props, walk cycles, or close-up expressions:
  ```bash
  python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py motion \
    --video out/<Comp>/actN.mp4 --start-frame <startFrame> \
    --times "93.30,93.50,93.70,93.90,94.00" \
    --title "ACT 7 · SHOT #63 (Opa blooming smile)" \
    --out <artifact_dir>/<ep>_actN_motion.jpg
  ```
  Use the printed `Motion Delta` verdict alongside visual inspection:
  - `mean d < 0.15%` on a living character/prop → **accidental static bug** (verify `liveTime` or animation).
  - `0.15% – 5.5%` → ideal restrained living close-up motion.
  - `5.5% – 18%` → active walk / prop / camera move.
  - `> 18%` on a calm close-up → check for unintentional jitter or over-animation.

**Mandatory self-check (`read_file` on every generated sheet):**
- [ ] Lowest-scoring `compare` shots investigated and fixed (no severe `dL`/`dW` washout or framing shift).
- [ ] No beams, railings, props, or foreground heads blocking faces or key subjects.
- [ ] Foreground characters cleanly separated from background characters' faces.
- [ ] Stationary characters have zero walk-in-place legs; dynamic props visibly move across frames (`d% > 0`).
- [ ] Close-up characters show restrained 1–2 subtle movements (neither frozen nor hyperactive).
- [ ] All captions readable inside safe zones (`subTop` active on every macro prop shot).

Fix any defect you spot and re-render `actN.mp4` before asking the user to review.

### 4. Present Act to User & Wait for Approval
Share `out/<Comp>/actN.mp4` + the comparison/motion sheet links concisely. Apply any requested feedback on this Act before moving to Act `N+1`.

---

## Final Full-Length Master Render & QC (Only After All Acts Are Approved)

### 1. Render Complete HD Episode
```bash
npm run typecheck && npm run render -- <Composition> \
  --audio episodes/<ep>/audio/mix.wav
```

### 2. Verify Stream Specs & Visual QC Sheet
Run `ffprobe` and generate an 18-frame full-episode QC contact sheet spanning all acts (the script also automatically flags accidental pitch-black or blown-out white frames):

```bash
ffprobe -v error \
  -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,sample_rate,channels \
  -of default=noprint_wrappers=1 out/<Comp>/final.mp4

python3 .agents/skills/episode-act-production/scripts/make_qa_sheets.py qc \
  --video out/<Comp>/final.mp4 \
  --stamps "0.55:A1_01,9.45:A1_06,..." \
  --out <artifact_dir>/<ep>_final_18frame_qc.jpg
```

Inspect `<ep>_final_18frame_qc.jpg` via `read_file` and confirm:
- `1080×1920`, `30 fps`, H.264 + AAC stereo `48 kHz`, duration `> 60 s`.
- Zero black/glitched frames (except intentional ending cut to black), crisp shadows, clean captions.

### 3. Mandatory Optimization Telemetry (`episodes/<ep>/ANALYTICS_NOTES.md`)
Immediately after the final HD master passes QC (for **every** episode, without waiting to be asked), extract exact quantitative metrics using [scripts/analyze_episode.py](./scripts/analyze_episode.py) plus the episode's `S`-table shot definitions:

```bash
python3 .agents/skills/episode-act-production/scripts/analyze_episode.py \
  --ep episodes/<ep> \
  --video out/<Comp>/final.mp4
```

Then write **`episodes/<ep>/ANALYTICS_NOTES.md`** containing:
1. **Master summary:** file paths, resolution/fps/bitrate, duration (`> 60 s`), audio `LUFS` & `dBTP`, reference benchmark.
2. **Editing rhythm & cut density:** exact total cuts & `cuts/min` overall, min/median/mean/max shot duration, **per-Act breakdown**, and the 3 critical retention windows (`0–10 s` Initial Hook, `40–55 s` Mid Retention Zone, `70–90 s` Climax).
3. **Voice, pauses & speech pacing:** number of speech segments & inter-segment pauses + ending CTA tail, speech-vs-pause `%`, min/median/mean/max pause durations, speaking rate (`words/sec` & `wpm`), subtitle accent density `%`, and voice signature chain confirmation.
4. **Camera angles & visual diversity:** full shot-type count & `%` table (close-ups, HUD cards/macros, mid-wide, high isometric/orbit, low/upward angles, 3D action/macros, profile/OTS), lighting/color shifts, facial emotion variety, and SFX/music phase count.
5. **Optimization hypotheses & post-publish tracking table:** specific hypotheses tested in this episode vs. prior episodes + an empty 48-hour post-publish table (YouTube Shorts, TikTok DE, Instagram Reels: Views, `Viewed vs Swiped`, `30 s` & `50 s` retention, `Avg % Viewed`, Likes, Comments, Takeaway for next episode).

## References & Companion Skills
- [Animation, Camera & Lighting Patterns](./references/animation-and-camera-patterns.md)
- Companion skill: `bezier-character-design` (`.agents/skills/bezier-character-design/SKILL.md`)
- Companion skill: `klaus-hd2d-rendering` (`.agents/skills/klaus-hd2d-rendering/SKILL.md`)
