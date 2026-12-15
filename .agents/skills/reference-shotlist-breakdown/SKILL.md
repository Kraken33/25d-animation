---
name: reference-shotlist-breakdown
description: >-
  Deconstruct a reference video into a complete frame-accurate hard-cut shotlist,
  labeled contact sheets with dominant color palettes & motion badges, 3-frame
  progression sheets for moving shots, pixel-measured lighting/color telemetry,
  and an audio/SFX transient cue map mapped to episode audio timings. Use FIRST
  before writing any scene code whenever creating or rebuilding an episode based
  on a reference video.
---

# Reference Video Shotlist Breakdown

Never build a scene from memory or rough impressions of a reference video. Run this workflow **before writing any Three.js/Remotion scene code** so every cut (`@frame`), camera move, framing scale, color palette, key-light direction, story prop, and SFX hit is measured and captured upfront.

## Step-by-Step Procedure

### 1. Run Full Shot, Motion, Lighting & Audio Breakdown
Run [scripts/extract_shots.py](./scripts/extract_shots.py) on the reference video:

```bash
python3 .agents/skills/reference-shotlist-breakdown/scripts/extract_shots.py \
  --video "<path/to/reference.mp4>" \
  --out-dir "<artifact_dir>" \
  --threshold 0.22
```

This single fast pass (PIL + NumPy + SciPy + `ffmpeg`, no `drawtext` or OpenCV required):
- Detects hard cuts and fade-to-black dips with exact source frame numbers (`@start–@end`), merges near-duplicate cuts (`< 0.30 s`), and samples every shot midpoint into `<artifact_dir>/scratch/orig_shots/shot_XX.jpg`.
- Assembles **labeled main contact sheets** (`orig_shotlist_sheet_1.jpg`, ...) with timecodes, `@frame` indices, **motion badges (`STILL` / `SUBTLE` / `ACTIVE` / `ACTION`)**, **key-light side**, **luma**, and **3-color dominant hex swatches**.
- Automatically detects moving or longer shots (`active`/`action`, camera pan/tilt, or `≥ 2.2 s`) and builds **3-frame progression sheets** (`orig_moving_keyframes_sheet_1.jpg`, ...) showing `START → MID → END` so camera pushes, character entrances, and expression beats are never missed.
- Runs pure-NumPy HPSS audio analysis to generate **`<artifact_dir>/scratch/rhythm_and_sound.md`** (compact `VIDEO.md`-style telemetry: visual change curve, audio energy curve, per-shot lighting/palette/motion table, BPM/cut-lock stats, and a timestamped **SFX / Transient Cue Map**).

*(If too many or too few cuts are detected, re-run with `--threshold 0.18` for dark scenes or `--threshold 0.28` for fast action.)*

### 2. Visually Inspect Every Sheet + Read Telemetry
1. Read **every** `orig_shotlist_sheet_*.jpg` AND **every** `orig_moving_keyframes_sheet_*.jpg` via `read_file`. Do not guess uninspected shots or assume a midpoint frame tells the whole story of a moving shot.
2. Read `<artifact_dir>/scratch/rhythm_and_sound.md` to capture measured hex palettes, exposure/warmth (`L` / `W`), key-light side (`left`/`right`/`top`/`bottom`/`even`), camera pan hints, and SFX hits locked to cuts.

### 3. Group Shots into 5–7 Reviewable Acts & Map to Audio Beats
Read the episode's `episodes/<ep>/voice/words.json` and `episodes/<ep>/voice/timeline.json` (if already generated) and group all shots into **Acts of ~15–22 seconds each** (typically 5–7 acts for a 75–110 s Short).
- Also use the **Detected SFX / Transient Cue Map** in `rhythm_and_sound.md` to cross-check or populate `episodes/<ep>/audio/cues.md`, making sure key impacts, whooshes, and pops stay locked to our corresponding German-script hard cuts and visual events.

### 4. Write the Master Shotlist Blueprint Artifact
Save `<artifact_dir>/<ep>_original_shotlist.md` with one markdown table per Act (so during Act production you only need to read the current Act's table, keeping context lean) containing:
- **Shot `#`** (`#01..#N`)
- **Ref Timecode (`@Frames`)** & **Target Audio Timecode** (`words.json` / `timeline.json`; align cuts to exact 30 fps frame numbers where possible)
- **Spoken Line / Caption**
- **Camera & Framing (Anti-Flat-Camera Spec):** Explicitly record the **perspective class** (`left-oblique 3/4`, `right-oblique 3/4`, `high-corner`, `diagonal corridor wall`, `over-the-shoulder foreground`, `1-point deep`, `tight macro`, or `straight frontal`) AND the **camera motion delta** from the `START→MID→END` strip (exact dolly/push-in growth %, pan direction, tracking target, and continuity traps such as keeping unrevealed doors/landmarks behind the camera until their reveal shot). Never collapse oblique reference angles into generic flat "medium shot" notes.
- **Character & Action** (exact view `front`/`back`/`profile` + facing direction, expression progression `START→END`, and **1–2 purposeful subtle movements** for that shot — plus mark any genuinely frozen characters)
- **Environment, Palette, Lighting & SFX** (key-light side & mood preset from `rhythm_and_sound.md`, key palette hexes, shadow pools, animated environmental props, locked SFX cues, and whether `subTop` is needed for macro prop visibility)

### 5. Hand Off to Act-by-Act Production
Once the shotlist artifact is complete, activate **`episode-act-production`** to build, render, verify (including objective `compare` drift scoring & `motion` delta checks), and get user approval **one Act at a time** starting with Act 1.
