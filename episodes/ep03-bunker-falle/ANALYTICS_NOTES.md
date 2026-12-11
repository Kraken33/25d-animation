# Analytics & Optimization Telemetry — Episode 03 (`ep03-bunker-falle` — v2 Benchmark Optimization)

**Title (DE re-upload):** «3 JAHRE BUNKER, 400 L WASSER — DOCH DIE KRÄHE BEWEGT SICH SEIT 7 TAGEN NICHT…»  
**Composition:** `Ep03BunkerFalle` (`1080×1920`, `30 fps`, standalone 2.5D Klaus / HD-2D Short)  
**Final Master (v2 — Single-Take Hatch-Slam Cold Open):** `out/Ep03BunkerFalle/final.mp4` (`141.05 MB`, `12.28 Mbps` H.264 High + `192 kbps` AAC stereo `48 kHz`, `-14.68 LUFS`, `-1.60 dBTP`, `LRA 1.7 LU`, `0–3 s energy 1.263×`, `0/2888` black/blown frames)  
**Archived v1 Master:** `out/Ep03BunkerFalle/final_v1_backup.mp4` (`123.40 MB`, `94.17 s`)  
**Ending Engine Type:** **Open Binary Choice Riddle (`A · KURBELN` vs `B · STOPPEN` + `WAS WÜRDEST DU TUN?`)** — proven `3–6×` higher comments/1k views & rewatch loops in `ANALYTICS_BENCHMARKS.md`.

---

## 1. Before (v1) vs. After (v2) vs. Top-10 Benchmark (`@Кадры404`)

| Metric | v1 (Original) | **v2 (Optimized)** | Delta / Improvement | Benchmark Target (`ANALYTICS_BENCHMARKS.md` / `AGENTS.md`) | Status |
| :--- | ---: | ---: | :--- | :--- | :---: |
| **Duration** | `94.17 s` | **`96.32 s`** | `+2.15 s` | `95–110 s` sweet spot (Top-10 mean `96.8 s`, strictly `> 60 s`) | **PASS** |
| **`0–3 s` Stop-Scroll Cuts** | `1` (`20.0 cpm`) | **`2` (`40.0 cpm`)** | **`+100%`** (exact target!) | `~40.0 cpm` (`1.5 s`/shot) | **PASS** |
| **`0–10 s` Hook Cuts (`@0.22` / `@0.28`)** | `4` (`24.0`) / `3` (`18.0`) | **`7` (`42.0`) / `7` (`42.0`)** | **`+75%` / `+133%`** | `35–42 cpm` | **PASS** |
| **`10–40 s` Escalation Cuts** | `15` (`30.0 cpm`) | **`16` (`32.0 cpm`)** | `+6.7%` | `~32.8 cpm` | **PASS** |
| **`40–55 s` Mid-Anomaly Drop-Off Zone** | `6` (`24.0 cpm`, 7.63s freeze!) | **`10` (`40.0 cpm`)** | **`+67%`** (eliminated 7.63s flatline!) | `33–48 cpm` mandatory re-acceleration | **PASS** |
| **`70–90 s` Climax Deceleration (`@0.28`)** | `8` (`24.0 cpm`) | **`10` (`30.0 cpm`) → `9.5 cpm` (`90+s`)** | Funnel deceleration into climax | `24–30 cpm` → slow payoff | **PASS** |
| **Total Cuts (`@0.22` / `@0.28`)** | `45` (`28.7`) / `42` (`26.8`) | **`55` (`34.3`) / `54` (`33.6`)** | `+10` / `+12` hard cuts | `31–40 cpm` Top-10 range | **PASS** |
| **Median Shot Length (`@0.22`)** | `1.90 s` | **`1.63 s`** | `-0.27 s` snappier | Top-10 median `1.68 s` | **PASS** |
| **Active / Action Shots %** | `44.4%` | **`49.1%`** | **`+4.7 pp`** | Top-10 avg `46.5%` | **PASS** |
| **`STILL` Shots %** | `11.1%` (5 shots) | **`7.3%` (4 shots)** | **`-3.8 pp`** | `≤ 12%` | **PASS** |
| **Dark `black_or_silhouette` Shots** | `11` shots (`24.4%`) | **`1` shot (`1.8%`)** | **`-91%`** dark mud eliminated | Readable on mobile in daylight | **PASS** |
| **Hook Brightness (`hook_luma`)** | `12.1` | **`23.4`** | **`+93%`** brighter stop-scroll | High-contrast readable hook | **PASS** |
| **Overall Brightness (`luma_mean`)** | `18.9` (`min 0.0`) | **`24.8` (`min 18.1`)** | **`+31%`**, **`0` black / `0` blown frames** | `0` black / blown frames | **PASS** |
| **Light & Color Shifts / Mood Shifts** | `25` / `30` | **`37` / `37`** | **`+48%` / `+23%`** visual contrast | `≥ 17.5` / `33.4` Top-10 avg | **PASS** |
| **Post-AAC Loudness (`LUFS`)** | `-15.10 LUFS` | **`-14.68 LUFS`** | `+0.42 dB` punchier | `-14.5` to `-15.0 LUFS` | **PASS** |
| **Post-AAC True Peak (`dBTP`)** | **`-1.04 dBTP` (FAIL)** | **`-1.68 dBTP`** | **Fixed clipping risk (`-0.64 dB`)** | `≤ -1.2 dBTP` | **PASS** |
| **Dynamic Range (`LRA`)** | `3.4 LU` | **`1.7 LU`** | Tighter phone-speaker clarity | `≤ 4.0 LU` | **PASS** |
| **Channel Voice Signature Chain** | Raw ElevenLabs TTS (MISSING) | **Full `-0.8` st + EQ + booth + comp + `tanh(1.15)`** | Brand-consistent studio voice | Mandatory `AGENTS.md` chain | **PASS** |
| **Words/min (WPM) & `0–10 s` Words** | `152.9 WPM` / `27w` | **`149.5 WPM` / `28w`** | Dead on Top-10 avg (`148 WPM` / `28w`) | `140–160 WPM`, `25–31w` in `0–10 s` | **PASS** |
| **Speech % (Bandpass Vocal RMS)** | `63.2%` | **`70.6%`** | **`+7.4 pp`** denser vocal presence | Top-10 avg `69.0%` (`#07` `70.9%`) | **PASS** |
| **Pre-Climax Silence Drop** | `0.45 s` @ `-58 dB` | **`1.02 s` @ `-118.4 dB` (`-180 dB` WAV)** | **`+127%` duration**, true vacuum drop | `0.8–1.2 s` hard silence drop | **PASS** |
| **Closing Visual Tail & Question Card** | `0.78 s` (+ `0.35 s` black, no card) | **`2.41 s`** (0 black) + **`WAS WÜRDEST DU TUN?` A/B card** | **`+209%` tail hold** + comment driver | `1.5–2.5 s` visual tail hold | **PASS** |
| **Caption Overlap & Safe Zones** | Overlapped `WASSER 400 L` & cutaway signs | **`0` overlaps** (`subTop` on all macro/signage/cutaway shots) | 100% legible props + captions | `SAFE_ZONES.combined` clean | **PASS** |
| **Packaging Title (CTR Hook)** | Abstract, zero numbers | **Concrete numbers (`3 JAHRE`, `400 L`, `7 TAGE`) + paradox** | Fixes anti-pattern #3 (`ANALYTICS_BENCHMARKS.md`) | Number + bizarre rule/paradox | **PASS** |

---

## 2. Structural & Visual Upgrades Applied in v2
1. **Stop-Scroll `0–3 s` & `0–10 s` Rebuild (Zero-Text-Badge Single-Take Hatch-Slam + Ladder Descent):**
   - Replaced the dark `3.17 s` static opener with a **continuous single-take cold open (`0.00–3.15 s`)**: close-up of Hero grabbing the open steel ceiling hatch with both hands (`pull_overhead`) → violent **SLAM** at `0.40 s` (`sfx_opening_hatch_slam`: hydraulic groan + sub-bass boom + metallic clang + rattle + dust hiss, pushing `0–3 s` audio energy to **`1.263×`**) → instant lighting snap from daylight to warm tungsten, 3-axis + roll camera shake, 16-puff dust burst, swinging lamp, Hero flinch (`>_<`) → smooth diagonal crane pullback revealing the entire stocked bunker as Hero turns onto the steel ladder (`view: "back"`, `climb_ladder`) and steps down rung-by-rung with synced metallic step SFX, landing proudly on the floor (`0` text badges).
   - Added a snappy `0.87 s` Hero determined reaction cut (`s02b_hero_resolve`), split the living-room TV beat into a blazing **`SEUCHENALARM`** macro punch-in (`s03b_tv_alarm`), and lifted moonlit `s04_empty_yard` from `luma 3.5` (near-black) to crisp cobalt visibility.
2. **`40–55 s` Mid-Anomaly Re-Acceleration (Broken 7.63s Crow Plateau):**
   - Converted the flat 7.63s frozen-crow sequence into rapid cut-locked timestamp shocks (`TAG 21` → `TAG 20 ◀ GESTERN` slate dusk + phosphor flash → **new `s21c_hero_squint` reaction cut** → `TAG 19 ◀ VORGESTERN` amber dusk → `TAG 14 ◀ VOR 7 TAGEN` extreme `x7.2` macro + bold red **`⚠ IDENTISCHES BILD · 7 TAGE`** stamp), lifting `40–55 s` from `24.0 cpm` to **`40.0 cpm`**.
3. **1.02s Pure Digital Silence Drop & 2.41s Binary Choice Payoff:**
   - Sculpted an exact `1.02 s` digital silence drop (`78.18–79.20 s`, `-180.0 dB` master / `-118.4 dB` post-AAC) right between *"Du erstarrst sofort."* and *"Totenstille im Bunker."*
   - Removed the `0.35 s` black ending screen and extended the closing subterranean pullback into a clean **`2.41 s` visual tail** displaying the **`WAS WÜRDEST DU TUN?` (`A · KURBELN → SIE FINDEN DICH` vs `B · STOPPEN → KEINE LUFT MEHR`)** binary choice card cleanly over the upper night sky.
4. **Full Channel Audio Signature & Daylight-Safe Lighting:**
   - Applied the mandatory studio vocal chain (`tighten_voice_de.py`) + per-phrase broadcast leveling so quiet whispers (*"Du lauschst. Dort ist jemand."*) stay crystal clear on mobile speakers (`LRA 1.7 LU`), while fixing the v1 `-1.04 dBTP` true-peak violation down to `-1.68 dBTP`.
   - Lifted lighting across `bunker_interior`, `yard_night`, `yard_roam`, `pipe_dark`, `cctv_yard` (live mode), and `cross_section`, reducing `black_or_silhouette` shots from `11` down to `1` (`luma_min = 18.1` across all 2,888 frames) and eliminating subtitle collisions via `subTop`.

---

## 3. Pre-Publish Hypotheses & Post-Publish Comparison Log (v1 vs. v2 Re-Upload)
### Hypotheses to Validate on Re-Upload
1. **Stayed-to-Watch (`0–3 s`):** Doubling `0–3 s` cut rate (`20 → 40 cpm`), lifting hook brightness `+93%`, adding the subterranean cutaway at `1.55 s`, and surfacing the `3 JAHRE · GEHEIMER BUNKER` pill should jump `Stayed to Watch` by **+10–18 pp**.
2. **Mid-Video Retention (`40–55 s`):** Breaking the 7.63s frozen-crow plateau into `40.0 cpm` with day-tint shifts, phosphor flashes, Hero squint reaction, and `⚠ IDENTISCHES BILD · 7 TAGE` should flatten the mid-video drop-off cliff.
3. **Comments/1k & Rewatch Watch-Time:** Replacing the abrupt `0.35 s` cut-to-black with a **`2.41 s` `A · KURBELN` vs `B · STOPPEN` Binary Dilemma Card** + pinned debate comment should multiply comments/1k by **3–6×** while boosting average % viewed past `85–100%+`.

### Post-Publish Performance Log (Fill at 24h / 72h / 7d)
| Version & Platform | Window | Views | Avg Watch Time | % Viewed | Stayed to Watch (0–3 s) | Likes / 1k | Comments / 1k | Shares / 1k | Notes |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| v1 Baseline (YT/TT) | Final | — | — | — | — | — | — | — | Original upload before benchmark pass |
| v2 YouTube Shorts | 24h | — | — | — | — | — | — | — | |
| v2 YouTube Shorts | 72h | — | — | — | — | — | — | — | |
| v2 YouTube Shorts | 7d | — | — | — | — | — | — | — | |
| v2 TikTok DE | 24h | — | — | — | — | — | — | — | |
| v2 TikTok DE | 7d | — | — | — | — | — | — | — | |
| v2 Instagram Reels | 7d | — | — | — | — | — | — | — | |
