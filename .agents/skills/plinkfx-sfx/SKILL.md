---
name: plinkfx-sfx
description: >-
  Drop 100% Content-ID-free CC0 procedural sound effects into episode audio
  mixes (`scripts/audio/dsp.py` + `episodes/<ep>/audio/build_audio.py`) using
  `plinkfx` (303 tuned CC0 SFX across 22 categories, 4 anti-repetition takes
  per sound, plus optional custom JSON recipes). Use whenever authoring or
  upgrading SFX in `build_audio.py`.
---

# `plinkfx` Procedural CC0 SFX (`48 kHz` · Content-ID-Free)

Wired directly into `scripts/audio/dsp.py` for one-line use inside every episode's `build_audio.py`.

## 1. One-Line Usage in `build_audio.py`

`plinkfx_sfx` renders via `./node_modules/.bin/plinkfx` at `48 kHz`, caches in `.cache/plinkfx/`, and returns a mono `np.ndarray` ready for `add(buf, t0, clip, gain_db, pan)`:

```python
from dsp import plinkfx_sfx

# Catalogue sound (303 CC0 SFX, rotate variant=0..3 so repeats never sound identical)
add(sfx, 1.20, plinkfx_sfx("step-stone", variant=0), gain_db=-6.0, pan=-0.15)
add(sfx, 1.65, plinkfx_sfx("step-stone", variant=1), gain_db=-6.5, pan=0.10)

# Optional semitone pitch tuning
add(sfx, 42.10, plinkfx_sfx("horror-sting", pitch=-2.0), gain_db=-3.0)
add(sfx, 18.40, plinkfx_sfx("radar-ping", pitch=+3.0), gain_db=-5.0)
add(sfx, 25.00, plinkfx_sfx("door-heavy"), gain_db=-2.0)
```

## 2. Go-To Categories (Browse Anytime: `npx plinkfx list <category>`)

| Story Need | Category | Go-To Sounds |
|---|---|---|
| **Twist / Dread / Shock** | `horror` | `horror-sting`, `jumpscare`, `dread-drone`, `static-burst`, `whisper`, `chains-rattle`, `music-box` |
| **Diegetic HUD / Screens** | `alert`, `ui` | `radar-ping`, `warning`, `alarm`, `countdown`, `buzzer-wrong`, `ding-correct`, `click-hard`, `error`, `notify`, `type`, `tick` |
| **Footsteps (rotate `variant=0..3`)** | `footstep` | `step-stone`, `step-metal`, `step-wood`, `step-water`, `step-gravel`, `step-heavy`, `step-snow`, `step-grass` |
| **Doors, Switches, Machines** | `mechanic` | `door-heavy`, `door-open`, `door-close`, `lock-open`, `locked`, `lever`, `button`, `machine`, `ratchet` |
| **Impacts, Falls, Whooshes** | `hit`, `world` | `whoosh`, `hit-heavy`, `body-fall`, `thud`, `glass-break`, `metal-clang`, `wind`, `water-drop`, `rock-crumble` |
| **Heartbeat / Tension** | `alert` | `heartbeat`, `low-health`, `siren` |

## 3. Custom JSON Recipes (Only If No Catalogue Sound Fits)
Pass a recipe dict directly to `plinkfx_sfx({...})` or start from `npx plinkfx show <name>`. For full synthesis parameters (`modal`, `fm`, `pluck`, `formant`, `shape`, `verb`, `echo`), see [reference.md](reference.md).
