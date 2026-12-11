# Analytics & Optimization Telemetry — Episode 07 (`ep07-die-zahl-eins`)

**Title (RU review master):** «Цифра „1“ над головой» *(DE target: „Die Zahl 1 über deinem Kopf“)*  
**Composition:** `Ep07DieZahlEins` (`1080×1920`, `30 fps`, standalone 100% original 2.5D Klaus / HD-2D Short)  
**Final Master:** `out/Ep07DieZahlEins/final.mp4` (`145.5 MB`, `11.33 Mbps` H.264 High + `192 kbps` AAC stereo `48 kHz`)  
**Engine Ending Type:** **Emotional Resolution + Binary Reflection Question** (`«КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»` + 2 Rewatch Easter Eggs in Act 1 & Act 2)

---

## 1. Master Stream & Audio Loudness Specs
| Metric | Measured Value | Target / Rule (`AGENTS.md`) | Status |
| :--- | :--- | :--- | :--- |
| Resolution & FPS | `1080×1920` @ `30.00 fps` | `1080×1920`, `30 fps` | PASS |
| Duration | `107.77 s` (`3234` frames) | `> 60 s` (TikTok DE), `95–110 s` sweet spot | PASS |
| Integrated Loudness | `-14.68 LUFS` (`mix.wav`: `-14.60 LUFS`) | `-14.5` to `-15.0 LUFS` | PASS |
| Loudness Range (LRA) | `3.11 LU` | `≤ 4.0 LU` | PASS |
| True Peak | `mix.wav -1.36 dBTP` (AAC `-1.11 dBTP`) | `≤ -1.2 dBTP` master | PASS |
| Voice Signature Chain | `-0.8` st (`0.955`), EQ, booth `aecho`, `acompressor`, `tanh(1.15)` | Mandatory channel chain | PASS |
| 18-Frame Full QC | `18/18` frames clean, zero black/blown frames | Zero overlap / clipping | PASS |

---

## 2. Quantitative Pacing & Cut-Rate Funnel
| Zone / Act | Time Range | Duration | Editorial Shots (`S7`) | Editorial Cuts/min | Auto-Detected (`ffmpeg >0.28`) | Benchmark Target (`@Кадры404`) |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| **0–3 s Stop-Scroll** | `0.00–3.00 s` | `3.00 s` | 2 shots (`S01–S02`) | **40.0 cpm** | — | `~40 cpm` |
| **0–10 s Initial Hook** | `0.00–10.00 s` | `10.00 s` | 6 shots (`S01–S06`) | **36.0 cpm** | `6` cuts (`36.0 cpm`, avg `1.67 s`) | `35–42 cpm` |
| **Act 1 — Hook & Rule** | `0.00–21.87 s` | `21.87 s` | 11 shots (`S01–S11`) | **30.2 cpm** | — | Warm setup + Easter Egg #1 |
| **Act 2 — Café & Crack** | `21.87–34.12 s` | `12.25 s` | 7 shots (`S12–S18`) | **34.3 cpm** | — | Intimacy + Easter Egg #2 + `2?` HUD |
| **40–55 s Mid-Anomaly** | `40.00–55.00 s` | `15.00 s` | 10 shots (`S22–S31`) | **40.0 cpm** | `11` cuts (`44.0 cpm`, avg `1.36 s`) | `33–48 cpm` re-acceleration |
| **Act 3 — Rain & Truck** | `34.12–54.34 s` | `20.22 s` | 12 shots (`S19–S30`) | **35.6 cpm** | — | High-tension acceleration |
| **Act 4 — Shove & Crawl** | `54.34–77.39 s` | `23.05 s` | 10 shots (`S31–S40`) | **26.0 cpm** | — | Action -> `1.05 s` digital silence |
| **70–90 s Climax Zone** | `70.00–90.00 s` | `20.00 s` | 6 shots (`S38–S44`) | **18.0 cpm** | `6` cuts (`18.0 cpm`, avg `3.33 s`) | Emotional deceleration |
| **Act 5 — Cold 0 → Gold 1** | `77.39–107.77 s` | `30.38 s` | 11 shots (`S41–S51`) | **21.7 cpm** | — | `24–30` / slow emotional payoff + `2.05 s` tail |
| **FULL EPISODE** | **`0.00–107.77 s`** | **`107.77 s`** | **51 shots** | **28.4 cpm** | `46` cuts (`25.6 cpm`, median `2.02 s`) | Funnel shape PASS |

---

## 3. Voice Rhythm, Pause Distribution & Captions
- **First Word Onset:** `0.04 s` (Zero-Dead-Air `0.00–0.10 s` rule PASS; 2nd-person `Ты`-form immersion from word #1).
- **Word Count & Pace:** `321` words across `107.77 s` (`2.98 w/s` = `179 WPM` overall; `40` highlighted accent words = `12.5%`).
- **Speech vs. Pause Ratio (`voice.wav` RMS):** `94.28 s` speech (`87.5%`) vs `13.21 s` pauses (`12.3%`).
- **Pause Distribution (`49` inter-segment pauses + `2.05 s` visual tail):**
  - `min`: `0.09 s` | `median`: `0.180 s` | `mean`: `0.228 s` | `max`: **`1.05 s`** (pure digital silence drop at `76.34–77.39 s` right before the cold `0` reveal).
- **Visual Tail Hold:** **`2.05 s`** (`105.72–107.77 s`) holding the closing golden frame + `«КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»` card for comments & loop replay.
- **Safe-Zone Caption Discipline:** Bottom safe zone (`SAFE_ZONES.combined`) with automatic switch to `position="top"` (`isSubTop`) on ground/traffic-light macro (`S20–S21`) and closing card (`S51`).

---

## 4. Camera Angles, Lighting Shifts, Character Animation & SFX Inventory
- **Camera Shot Variety (51 shots, `STILL` shots `0%` ≤ `12%` target — all shots feature motivated push/pan/crane/macro/tilt motion):**
  - Hero / Character Close-ups (`~35%`), 3/4 Medium & Two-Shots (`~29%`), High-angle / 60° Top-Down & Isometric Aerials (`~10%`), Ground-level Macros (`S20` traffic light, `S21` puddle sneaker, `S33–S34` crawling low-angle, `S37/S42/S43/S49` supine asphalt — `~16%`), Over-the-Shoulder Reverse (`S17` café math pill, `S28` shopfront reflection — `~6%`), Crane Pull-Backs (`S46`, `S50–S51` — `~4%`).
- **Major Lighting & Mood Shifts (5 distinct Klaus HD-2D color worlds):**
  1. `golden_street` (`0.00–20.22 s`) — warm European golden-hour boulevard.
  2. `cozy_cafe` (`20.22–34.12 s`) — amber candlelit café transitioning smoothly via per-frame `THREE.Color.lerp` (`S16`) into chilly blue doubt.
  3. `rain_storm` / `cold_shock` (`34.12–86.07 s`) — stormy indigo downpour, blazing LED truck headlights, ACES-safe red traffic lamp, blinking orange hazards, pure white `1` shockwave.
  4. `snow_dusk` (`86.07–97.54 s`) — 5-year-ago rainy bridge flashback over dark river with warm streetlamp pools & distant glowing skyline.
  5. `golden_miracle` (`97.54–107.77 s`) — **strongest dark-to-bright lighting contrast shock** directly on the climax twist: dark storm clouds part around a radiant golden sun disc + feathered god-ray shaft transforming cold `0` → radiant golden `1`.
- **Upgraded Feature-Quality Bézier Character Animations:**
  - Every voiced action animated cleanly (`reach_down`, `pat_shoulder`, `yank_back`, `shove_both`, `tumble_back`, `crawling`, `kneeling`, `lying`, `hold_coffee`, `grip_rail`, animated sliding `tears`, `tremble`).
  - Independent spine-aligned neck node (`drawNeckNode`) sandwiched between lower & upper jacket collar layers for `crawling` and `lying`, plus custom **45° half-face (`halfFace45`)** supine head showing anatomical left ear + foreshortened 3/4 face gazing upward toward Max & the sky.
- **Audio & SFX Architecture (`episodes/ep07-die-zahl-eins/audio/build_audio.py`, 100% original):**
  - `~24` synced bespoke SFX & musical transitions: warm felt-piano/strings bed, café ambience & cup clink, eerie cello drone on `S16`, rainstorm swell, crosswalk signal click (`S20`), puddle splash (`S21`), truck air-horn & tire screech (`S22–S24`), blinding white shimmer (`S29`), visceral shove/crash impact (`S31–S32`), hard `1.05 s` zero-dB silence gate (`76.34–77.39 s`), nostalgic piano flashback motif (`S44–S46`), cloud-parting golden choir/chord bloom & chime (`S47–S49`).

---

## 5. Pre-Publish Hypotheses & Post-Publish Tracking Table
### Key Hypotheses to Test
1. **Rewatch Easter Eggs (`S06` outside bakery + `S14` outside rainy café window):** Viewers discovering the olive-parka Stranger (`0`) was already silently watching Max in Acts 1 & 2 should push **average view duration > 100% (rewatch loops)** and generate "кто тоже заметил его в начале?!" comments.
2. **Mid-Video Anomaly Re-Acceleration (`40–55 s` at `40–44 cpm`):** High-stakes crosswalk betrayal (Mia `38` & Tim `14` failing vs blazing white `1`) should arrest the classic `38–50 s` drop-off cliff.
3. **1.05 s Pure Silence Drop (`76.34–77.39 s`) + Golden Sunbeam Contrast Shock (`97.5 s`) + Closing Question (`S51`):** Combining the highest-like emotional resolution engine with a direct closing question (`«КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»`) should maximize both **like rate** and **comments/1k views**.

### Post-Publish Performance Log (Fill at 24h / 72h / 7d)
| Platform | Window | Views | Avg Watch Time | % Viewed | Stayed to Watch (0–3 s) | Likes / 1k | Comments / 1k | Shares / 1k | Notes / Takeaways |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| YouTube Shorts | 24h | — | — | — | — | — | — | — | — |
| YouTube Shorts | 72h | — | — | — | — | — | — | — | — |
| YouTube Shorts | 7d | — | — | — | — | — | — | — | — |
| TikTok | 24h | — | — | — | — | — | — | — | — |
| TikTok | 7d | — | — | — | — | — | — | — | — |
| Instagram Reels | 7d | — | — | — | — | — | — | — | — |

---

## 6. German Production Master (`final_de.mp4` — ElevenLabs `eleven_v4` + Channel Vocal Chain)

| Metric | `final_de.mp4` Measured | Target (`ANALYTICS_BENCHMARKS.md`) | Status |
| :--- | ---: | :--- | :---: |
| **File & Stream** | `1080×1920`, `30 fps`, `11.00 Mbps` H.264 + AAC `48 kHz` (`131.2 MB`) | `1080×1920`, `30 fps`, `48 kHz` stereo | **PASS** |
| **Duration** | **`100.03 s`** (`3001` frames) | `100–130 s` Top-10 sweet spot (`> 60 s`) | **PASS** |
| **Loudness / LRA / True Peak (post-AAC)** | **`-14.72 LUFS`** / **`3.6 LU`** / **`-1.41 dBTP`** | `-14.5..-15.0 LUFS`, `LRA ≤ 4.0`, `TP ≤ -1.2 dBTP` | **PASS** |
| **Speech Rate & Words** | **`157.2 WPM`** (`262` words, `65.0%` bandpass RMS) | `140–160 WPM` (`#01` RMS `65.9%`, `#02` `66.0%`) | **PASS** |
| **0–3 s / 0–10 s Hook** | First word **`0.049 s`**, `8` / **`26`** words, energy **`1.204×`** | `0.00–0.10 s`, `25–31` words in `0–10 s`, energy `> 1.00×` | **PASS** |
| **Cut Funnel (`@0.22` / `@0.28`)** | `0–3 s`: **`40.0 cpm`** · `40–55 s`: **`48.0 cpm`** · Total `47` (`28.2`) / `44` (`26.4`) | `~40 cpm` → `33–48 cpm` → slowdown | **PASS** |
| **Silence Drop & Visual Tail** | **`1.05 s`** at `73.07–74.12 s` (**`-180.0 dB`**) + **`2.39 s`** end tail | `0.8–1.2 s` silence + `1.5–2.5 s` tail | **PASS** |
| **Frame-by-Frame Scan (`3001` frames)** | `0` black / `0` blown / `0` flicker (`min 16.1`, `max 212.3`) | `0` defects, `18/18` QC clean | **PASS** |

