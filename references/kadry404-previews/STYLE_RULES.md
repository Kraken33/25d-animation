# `@Кадры404` Thumbnail / Cover Visual Ruleset

Extracted from all **61** channel previews downloaded from `https://www.youtube.com/@%D0%9A%D0%B0%D0%B4%D1%80%D1%8B404` into `references/kadry404-previews/` (manifest: `manifest.json`, visual grids: `_contact_sheet_01.png`–`_contact_sheet_04.png`).

---

## 1. Visual Language & Art Direction
- **Style:** Dense, hyper-expressive **2D cel-shaded comic / graphic-novel poster** with thick crisp black ink outlines (`#0a0a0f`) on every character, prop, and architectural detail. Zero photorealism, zero 3D CGI backgrounds, zero sterile empty skies.
- **3-Layer Edge-to-Edge Story Composition (Zero Dead Space):**
  1. **Foreground (`y: 48%–100%`):** Oversized close-up protagonist (head ~35–50% of frame width, bust/chest-up — never tiny full-body) + signature tactile story prop (hammer & anvil, glowing jar, wax envelope, phone, glowing pills, flashlight).
  2. **Midground (`y: 25%–58%`):** High-stakes visual conflict, standoff, crowd reaction, or glowing dilemma object (clashing rivals with spark burst, angry crowd + ballot box, numbered trap doors, glowing paywall).
  3. **Upper Zone (`y: 0%–34%`):** Rich atmospheric architecture (throne room + banners + braziers, dark bunker corridor, neon skyline, dimly lit room) behind either the Headline Badge (Mode A) or pure visual storytelling / diegetic sign (Mode B).

## 2. Character Acting, Context-Matched Expressions & Signature Comic Motifs
- **Never Passive & Never Repetitive:** Never show a calm neutral smile staring straight ahead, AND never default blindly to the same "wide-eyed screaming hands-on-head" panic face across consecutive covers. Always read `SCRIPT.md` and check the last 2–3 covers so the channel grid stays emotionally varied.
- **6 Context-Matched High-Impact Emotions (choose from the story's core tension):**
  - *Furious Defiance / Cold Standoff:* Deeply furrowed V-brows, sharp narrowed eyes glaring at rival or viewer, clenched teeth/jaw, fist slammed on table/podium or accusing point (*ultimatums, greed duels, standoffs*).
  - *Sly Mastermind / Ice-Cold Smirk:* Half-lidded mischievous side-eye, confident toothy smirk, cocked brows, hand stroking chin or calmly revealing a hidden trump-card prop (*counter-traps, heists, outsmarting*).
  - *Suspicious / Detective Paranoia:* One eyebrow arched, narrowed sideways glance, tight skeptical mouth, peering around a door or inspecting a suspicious clue (*whodunits, secret floors, anomalies*).
  - *Agonizing Torn Dilemma / Quiet Dread:* Worried angled brows, gritted/wavy tense mouth (NOT goofy cartoon screaming), 1–2 sweat drops, trembling hand hovering above two buttons/doors (*ticking-clock moral dilemmas*).
  - *Awe / Greedy Temptation:* Bright eyes reflecting glowing gold/cash/treasure, stunned parted mouth leaning toward a dazzling prize (*billion-dollar hooks, vaults, auctions*).
  - *True Survival Panic / Terror (max ~25% of covers, NEVER two episodes in a row):* Wide oval eyes, gasping/screaming mouth, cyan sweat drops (`💧`), hands bracing against danger or reaching desperately (*fires, monsters, collapsing traps — vary hand poses!*).
- **Signature Yellow Comic Action Motifs (`\ | /`):** 2–3 bold tapered bright-yellow (`#ffe033`) exclamation burst lines (or sharp comic anger/tension marks) with thick black ink outlines popping beside the hero's head or the focal conflict object.
- **Locked Canonical Character Model Sheet Across Every Cover:** Always anchor EVERY episode preview to our single permanent pure-white expressive comic model sheet (`out/branding/canonical_hero_sheet.png`: full-body proportion anchor + 4 emotional busts with identical face contour, spiky dark-brown hair `#3d2518`, nose, ears, chin stubble dots, and chunky 4-finger cartoon hands). On each episode cover, paint **that exact same face and body structure** in a new episode-specific pose, emotion, and outfit taken from `hero_white_ref.png` (`cast.ts`) so viewers recognize our channel protagonist immediately in every feed.

## 3. Lighting, Color Contrast & Rim-Light Pop
- **Luminous Outer Rim-Light Halo:** Trace the outer black ink silhouette of the hero, key rivals, and hero props with a bright glowing colored rim outline (warm golden-orange `#ffbe2e` / `#ff6b00` vs. cool electric cyan-blue `#2ce8ff` / `#2088ff`) so silhouettes pop explosively against dark navy/indigo/charcoal architectural backgrounds.
- **Energy Sparks & Volumetric Glows:** Add radiant spark showers, glowing UI counters/screens/artifacts, firelight bounce, and crisp cel-shaded specular highlights.

## 4. Two Proven Headline Modes (Always 100% German)
- **Mode A — Jagged Fiery-Orange Brush-Slash Headline Badge (~72% of covers):**
  - Position: Upper-center inside `3:4` safe band (`y: 13%–34%`, `≥ 6%` side margins), dynamic tilt **`-4°` to `-6°`**.
  - Backing: Energetic ragged **fiery orange-to-vermilion (`#ff6a00` → `#ff3b00`) torn brush-slash / jagged comic splash** with thick black outer ink border *(genre variants: crimson `#e51919` for horror/bans, electric cyan `#18d8ff` for cryo/sci-fi — fiery orange is default)*.
  - Text: **2 short ultra-bold italicized heavy cartoon uppercase lines (`2–4` words max)**:
    - **Line 1:** Pure bright **White (`#ffffff`)** with ultra-thick solid black stroke + hard 3D black drop shadow.
    - **Line 2 (Power Word / Number / Question):** Vivid **Electric Yellow-Gold (`#ffe600` → `#ffb800`)** with ultra-thick solid black stroke + hard drop shadow, slightly larger than Line 1.
- **Mode B — Pure Visual Clash / Diegetic Sign Only (~28% of covers, e.g., `#35` Spear & Shield, `#19` Bunker 69, `#48` `101 / 100`):**
  - **Zero floating headline banner** when the visual standoff itself is instantly readable (or integrate a single glowing diegetic LED/neon counter/sign naturally into the scene architecture).

## 5. Dual-Format Safe Band (`9:16` + `3:4`), Connected Series Bar & Strict Originality
- Master output: `1080×1920` (`cover.png`) + `1080×1440` center crop (`cover_3x4.png`, `y: 240..1680` = `12.5%–87.5%`).
- Keep headline badge (if Mode A), central midground conflict, and foreground hero's full head + expressive hands/prop cleanly inside **`y: 13%–87%`** so neither TikTok's `3:4` grid crop nor YouTube Shorts overlays clip anything vital.
- **Connected Trilogy / Series Profile-Grid Bar (`scripts/stamp_series_bar.py`):** For multi-part connected episodes, NEVER put `"Teil 1 / Teil 2 / Teil 3"` on covers or titles (kills cold-feed CTR). Instead, stamp a pixel-identical bold-ink riveted brass-and-steel nameplate bar cleanly below the hero's chin at `y: 1546..1670` (bottom of `3:4`, readable even at 110px phone thumbnail width!) showing `<SERIES>` (white) + `<FLOOR/CHAPTER>` (vibrant accent pill cycling `red` → `cyan` → `gold` across the 3-column profile row).
- **Zero Thumbnail Copying:** Never pass any image from `references/kadry404-previews/` as an image reference to `image-generator`. Pass **only** `out/branding/canonical_hero_sheet.png` (locked face & body structure) + our episode's `hero_white_ref.png` (episode outfit) and generate a 100% original composition purely from these written rules + `SCRIPT.md`.
