# Episode Analytics & Production Telemetry — `ep08-drei-sekunden` (*«3 Sekunden voraus» / «3 секунды вперёд»*)

> Auto-logged on final HD master completion (`out/Ep08DreiSekunden/final.mp4`) for systematic comparison against `ANALYTICS_BENCHMARKS.md` and post-publish YouTube Shorts / TikTok DE retention curves.

## 1. Master Technical Specs (`ffprobe` + `analyze_episode.py`)
| Metric | Measured Value | Target / Spec | Status |
|---|---|---|---|
| **Resolution & FPS** | `1080×1920` @ `30.0 fps` (9:16 H.264 High) | `1080×1920`, `30 fps` | PASS |
| **Duration** | **`108.04 s`** (`3242` frames) | `95–110 s` standalone (`> 60 s` TikTok DE) | PASS |
| **File Size & Bitrate** | `154.1 MB` (`11.97 Mbps` video, `192 kbps` AAC) | HD master | PASS |
| **Integrated Loudness** | **`-14.77 LUFS`** (`LRA 2.93 LU` on `mix.wav`) | `-14.5` to `-15.0 LUFS`, `LRA ≤ 4.0 LU` | PASS |
| **True Peak** | **`-1.63 dBTP`** (`48 kHz` stereo) | `≤ -1.2 dBTP` | PASS |
| **Vocal Signature** | Piper RU review pass + mandatory `-0.8` st studio chain | Never ship unmodified stock TTS | PASS |
| **QC Contact Sheet** | `18/18` frames clean (zero black/blown frames) | 18-frame visual inspection | PASS |

---

## 2. Editorial Pacing & Retention Funnel
- **Exact S8 Shot Table (`screens.ts`):** **53 editorial shots** (`29.4 cuts/min` overall, mean `2.04 s/shot`).
- **Auto-Detected Hard Visual Cuts (`ffmpeg scene > 0.28`):** **52 cuts** (`28.9 cuts/min`, mean `2.08 s`, median `1.62 s`, min `0.27 s`, max `10.94 s`).

### Per-Act & Retention-Zone Breakdown
| Segment / Retention Zone | Time Span | Editorial Shots (`S8`) | Cuts/Min | Benchmark Target | Visual / Narrative Function |
|---|---|---|---|---|---|
| **0–10 s Initial Hook** | `0.00–10.00 s` | `7` shots (`9` visual cuts w/ 3-step jump-cut) | `54.0` (visual) / `42.0` (S8) | `35–42 cuts/min` | Immediate `0.04 s` hook, 3-second mirror lag proof, `80:Γ0`/`AVON` planted |
| **Act 1 — Morning Bathroom** | `0.00–12.36 s` | `8` shots | `38.8 cuts/min` | Fast hook setup | Warm sunlit two-room mirror, 3D terracotta cup lag, eerie early smile |
| **Act 2 — Golden Street Superpower** | `12.36–36.99 s` | `11` shots | `26.8 cuts/min` | Mid-story groove | Café coffee dodge (`ÉFAC`), crosswalk red-light truck (`POTS`), euphoria |
| **Act 3 — Mid-Anomaly Rule Break** | `36.99–55.67 s` | `13` shots | **`41.8 cuts/min`** | `33–48 cuts/min` | Cold night bathroom (`40:12`), `3·2·1·0 ✕` jump-cut punch-in, pale terror |
| **40–55 s Mid Retention Zone** | `40.00–55.00 s` | `9` visual cuts | **`36.0 cuts/min`** | `33–48 cuts/min` | Mandatory mid-video anomaly re-acceleration |
| **Act 4 — Crisis & Silence Drop** | `55.67–74.55 s` | `10` shots | `31.8 cuts/min` | Escalating dread | Heavy 3D hammer, silent scream, palms on glass, whip-pan, **`1.05 s` dead silence** |
| **70–90 s Climax Twist Zone** | `70.00–90.00 s` | `9` visual cuts | **`27.0 cuts/min`** | `24–30 cuts/min` | Deliberate deceleration into paradigm-shift twist + 4 rapid clue flashbacks |
| **Act 5 — Twist, Shatter & Loop Tail** | `74.55–108.04 s` | `11` shots | `19.7 cuts/min` | Climax + tail hold | `AVON`/`ÉFAC`/`POTS`/`80:Γ0` reveal, hammer strike into lens, obsidian shards, **`2.06 s` tail + delayed blink** |

---

## 3. Voice, Pause & Audio Telemetry
- **Total Words:** `278` words (`2.57 words/sec` = **`154 WPM`**, inside `140–160 WPM` target).
- **Hook Onset:** `0.04 s` (zero dead air, target `0.00–0.10 s`).
- **Speech vs. Pause Ratio:** Speech `93.63 s` (`86.7%`) | Pauses `14.14 s` (`13.1%`).
- **Voice Pauses:** `50` inter-segment pauses + `2.06 s` closing visual tail (`min = 0.09 s`, `median = 0.195 s`, `mean = 0.242 s`, `max = 1.05 s` — exact `73.50–74.55 s` silence drop before the twist!).
- **Accented Words:** `41` (`14.7%` of spoken words).
- **SFX & Sound Design (`audio/build_audio.py`):** `30+` synced procedural + `plinkfx` CC0 SFX hits (faucet drip, mug thud, café crash, truck horn/whoosh, fluorescent buzz, hammer grab/swing/shatter, heartbeat ramp, `1.05 s` hard mute drop, chilling `sfx_blink_chime` at `107.12 s`).

---

## 4. Visual Craft, Camera & Lighting Telemetry
- **Ending Engine:** **Engine A — World-Flip / Loop Reveal** + subtle closing comment-hook question (`ОНО ТОЧНО МОРГАЕТ ОДНОВРЕМЕННО?`) over the `2.06 s` tail with a chilling delayed eye-blink at `107.12 s`.
- **Camera Shot-Type Variety:** 3-step Jump-Cut Punch-Ins (`a1_hook_punch`, `a3_count_321`), OTS two-room splits (`a1_ots_lag`, `a3_ots_standoff`), low Dutch-tilt prop macros (`a1_mug_macro`, `a2_coffee_smash`), side-profile street tracking (`a2_street_walk`, `a2_curb_jump`), whip-pan (`a4_whip_door`), first-person lens-impact rush-in (`a5_hammer_strike`), and obsidian void CU (`a5_loop_tail`).
- **Palette / Lighting Contrast Shifts (4 Distinct Visual Worlds):**
  1. Warm golden morning bathroom (`living_room`, `#e6f0f5` tile + amber vanity bounce).
  2. Bright sunlit European street (`golden_street`, `#9ecdf2` sky + sandstone/ochre/crimson truck).
  3. Cold indigo night horror bathroom (`cold_shock`, flickering vanity + crimson `40:12` clock glow).
  4. Blinding white flash → pitch-black obsidian shatter void (`#04060d` + silver 3D shards + spiderweb glass overlay).
- **Character Upgrades Shipped in Ep08:** `flat2D` graphic shading (`NOINK` layer + `3×` supersampled `1800×3000` Canvas2D contours), handleless 3D cups with cleanly tucked 2D sleeves, and `charMotion.ts` living micro-acting on every hero shot.
- **Mute-Readable Diegetic Proofs:** Mirrored vs. real LED clocks (`80:Γ0`/`07:08`, `40:12`/`21:04`), mirrored sweater (`AVON` vs `NOVA`), mirrored café (`ÉFAC` vs `CAFÉ`), mirrored stop sign (`POTS`), `3 · 2 · 1 · 0 ✕` countdown HUD, and shattered glass spiderweb overlay.

---

## 5. Optimization Hypotheses & Post-Publish Tracking
### Hypotheses to Validate
1. **H1 (Rewatch Engine):** Planting 4 visible-in-plain-sight mirrored clues (`80:Γ0`, `AVON`, `ÉFAC`, `POTS`) and flashing them back at `77–82 s` should drive **> 115% average view duration** via immediate rewatches to verify earlier frames.
2. **H2 (Mid-Video Retention):** Re-accelerating to `41.8 cuts/min` in Act 3 (`37–55 s`) around the `3·2·1·0 ✕` rule break + pale-face transformation should hold the `45 s` retention curve above `68%`.
3. **H3 (Comment Rate):** Combining the delayed `107.12 s` eye-blink with the top question (`ОНО ТОЧНО МОРГАЕТ ОДНОВРЕМЕННО?`) should lift comments/1k views by `2×–4×`.

### Post-Publish Metrics Log
| Platform | Publish Date | Views (48h) | Views (7d) | Avg View Dur (s) | AVD % | Viewed vs Swiped % | Likes / 1k | Comments / 1k | Shares / 1k | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| YouTube Shorts | — | — | — | — | — | — | — | — | — | Pending upload |
| TikTok DE | — | — | — | — | — | — | — | — | — | Pending upload |
| Instagram Reels | — | — | — | — | — | — | — | — | — | Pending upload |
