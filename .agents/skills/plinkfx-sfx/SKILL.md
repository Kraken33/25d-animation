---
name: plinkfx-sfx
description: >-
  Design, render, measure, and drop 100% Content-ID-free CC0 procedural sound effects
  into episode audio mixes (`scripts/audio/dsp.py` + `episodes/<ep>/audio/build_audio.py`)
  using `plinkfx` (303 tuned CC0 SFX across 22 categories, 4 anti-repetition takes per sound,
  custom JSON recipes, and automated loudness/click/aliasing QC). Use whenever authoring SFX,
  upgrading flat Python synth sounds, or auditing episode sound effects.
---

# `plinkfx` Procedural CC0 SFX Pipeline (`48 kHz` · Content-ID-Free)

Adapted from [`maximilianfeix/plinkfx`](https://github.com/maximilianfeix/plinkfx) (`MIT` code + `CC0-1.0` sounds) and wired directly into `scripts/audio/dsp.py` for zero-friction use inside every episode's `build_audio.py`.

---

## 1. One-Line Usage in `build_audio.py`

Import `plinkfx_sfx` from `scripts/audio/dsp.py` — it automatically renders via local `./node_modules/.bin/plinkfx` at `48 kHz`, caches results in `.cache/plinkfx/`, and returns a mono `np.ndarray` ready for `add(buf, t0, clip, gain_db, pan)`:

```python
from dsp import plinkfx_sfx

# 1. Catalogue sound (303 CC0 SFX, 4 built-in takes variant=0..3 so repeats never loop!)
add(sfx, 1.20, plinkfx_sfx("step-stone", variant=0), gain_db=-6.0, pan=-0.15)
add(sfx, 1.65, plinkfx_sfx("step-stone", variant=1), gain_db=-6.5, pan=0.10)

# 2. Dramatic twist / horror / HUD cue with optional semitone pitch tuning
add(sfx, 42.10, plinkfx_sfx("horror-sting", pitch=-2.0), gain_db=-3.0)
add(sfx, 18.40, plinkfx_sfx("radar-ping", pitch=+3.0), gain_db=-5.0)
add(sfx, 25.00, plinkfx_sfx("door-heavy"), gain_db=-2.0)

# 3. Custom layered JSON recipe (transient + body + tail)
custom_lock = {
    "verb": [0.35, 0.22],
    "layers": [
        {"wave": "noise", "hp": 2200, "a": 0.001, "d": 0.025, "shape": -5, "gain": 0.9},
        {"wave": "modal", "freq": 520, "modes": [1, 2.756, 5.404], "d": 0.22, "shape": -4},
        {"wave": "sine", "freq": 110, "to": 42, "d": 0.16, "shape": -5, "drive": 1.2},
    ],
}
add(sfx, 31.50, plinkfx_sfx(custom_lock), gain_db=-4.0)
```

---

## 2. Best Categories for Our Shorts Channel

Browse locally anytime with `npx plinkfx list <category>`:

| Story Need | Category | Go-To Sounds |
|---|---|---|
| **Twist / Dread / Shock** | `horror` | `horror-sting`, `jumpscare`, `dread-drone`, `static-burst`, `whisper`, `chains-rattle`, `music-box` |
| **Diegetic HUD / Bunker Screens** | `alert`, `ui` | `radar-ping`, `warning`, `alarm`, `countdown`, `buzzer-wrong`, `ding-correct`, `click-hard`, `error`, `notify`, `type`, `tick` |
| **Footsteps (never identical!)** | `footstep` | `step-stone`, `step-metal`, `step-wood`, `step-water`, `step-gravel`, `step-heavy`, `step-snow`, `step-grass` (rotate `variant=0..3`!) |
| **Doors, Switches, Machines** | `mechanic` | `door-heavy`, `door-open`, `door-close`, `lock-open`, `locked`, `lever`, `button`, `machine`, `ratchet` |
| **Impacts, Falls, Whooshes** | `hit`, `world` | `whoosh`, `hit-heavy`, `body-fall`, `thud`, `glass-break`, `metal-clang`, `wind`, `water-drop`, `rock-crumble` |
| **Heartbeat / Tension** | `alert` | `heartbeat`, `low-health`, `siren` |

---

## 3. Sound Design & Automated QA (`measure` + `check` + `--png`)

When designing a custom JSON recipe (e.g., `episodes/<ep>/audio/sounds/<name>.json`):
1. **Start from the closest catalogue sound:** `npx plinkfx show door-heavy > sound.json`
2. **Design in 3 layers:** *Transient* (1–30 ms click/noise burst) + *Body* (modal/FM/pitched core) + *Tail* (exponential decay `shape: -4..-7` + subtle `verb` or `echo`).
3. **Auto-level & QC before mixing:**
   ```bash
   npx plinkfx level sound.json --like door-heavy
   npx plinkfx check sound.json --cat mechanic       # must report 0 failures!
   npx plinkfx measure sound.json --like door-heavy  # LUFS, true peak, centroid, DC
   npx plinkfx render sound.json -o sound.wav --png sound.png
   ```
4. **Always inspect `sound.png`** via `read_file` (waveform + log spectrogram: verify zero start-click vertical line, clean fade-out tail, no aliasing mirrors) and audit final episode mix against our channel spec (`-15 LUFS`, `TP <= -1.2 dBTP`, `48 kHz` stereo).

For complete JSON parameter docs (`modal`, `fm`, `pluck`, `formant`, `shape`, `verb`, `echo`, `vary`), see [reference.md](reference.md).
