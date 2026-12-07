---
name: bezier-character-design
description: >-
  Design, rig, animate, and visually verify stylized 2D Canvas characters
  (protagonists, side cast, monsters/zombies) built 100% with asymmetric cubic
  Bézier curves, Big–Medium–Small proportions, Straight-vs-Curve contrast,
  variable-weight ink, modular joint pivots, 3D normal maps, and fast white-BG
  preview sheets. Use whenever creating a new character, redesigning a rig,
  adding expressions/poses, or fixing character drawing defects.
---

# Stylized Bézier 2D Character Design & Modular Rigging

All 2D characters in this workspace share one cohesive feature-animation visual grammar (`src/engine/modernChar.ts` for humans, `src/episodes/<ep>/zombieChar.ts` for creatures) rendered onto `600×1000` Canvas2D textures (soles anchored at `y = 960`) and displayed on Y-axis billboarded `THREE.PlaneGeometry` cards.

---

## 1. Non-Negotiable Visual Design Rules

1. **ZERO Geometric Primitives for Anatomy:**
   - **Never** use `ctx.arc`, `ctx.ellipse`, `<circle>`, `<ellipse>`, or symmetric rectangles for heads, faces, jaws, hair, torsos, limbs, eyes, or mouths.
   - Construct **every** anatomical shape with asymmetric cubic Bézier paths (`ctx.bezierCurveTo`).
2. **Big–Medium–Small Mass Proportions (`600×1000`, soles at `y = 960`):**
   - **BIG (~52–53% height):** Oversized sculpted trapezoidal upper garment (hoodie, jacket, tattered coat, `y ≈ 345..762`).
   - **MEDIUM (~24–25% height):** Compact expressive angular-curved head (`y ≈ 115..335`, center `y ≈ 246`).
   - **SMALL (~21% height):** Slim tapered stylized legs & angled wedge shoes (`y ≈ 745..960`).
3. **Straight vs. Curve Contrast:**
   - Give every mass one straight/angular tension side opposing a flowing curved side (e.g., angular jaw corner vs. rounded cheek, straighter back spine vs. curved chest drape, crisp angled sleeve edge vs. soft elbow fold, sharp hair tips vs. smooth skull crown).
4. **Default 3/4 Turn & Silhouette Breakers:**
   - Turn front-facing heads and torsos into a natural 3/4 semi-profile (never flat symmetrical front mugshots).
   - Always include distinct silhouette breakers protruding past the smooth body contour: asymmetric swept hair locks, protruding angular nose, visible far ear, chunky folded hood/raised coat collar, pocket/buttons, sleeve cuffs, and subtle hem drape.
5. **Variable-Weight Line Art & Depth Separation:**
   - **Outer silhouette ink:** `OUTER_INK = 10.5` (`lineJoin = "round"`, `lineCap = "round"`, deep plum-charcoal ink `#1d1126` for humans / `#12101c` for creatures).
   - **Interior seam & facial detail ink:** `INNER_INK = 4.6` (collar folds, zippers, pockets, nose bridge, brow creases).
   - **Tonal limb separation:** Shade the far arm and far leg darker (`shadeHex(color, 0.78..0.85)`) so they cleanly recede behind the torso even without heavy inner strokes.
6. **Clean Unmuddy Surfaces (Let 3D Light Sculpt Form):**
   - Never pre-bake muddy dark-purple ellipses or faux-shadow blobs directly onto faces or torsos — real 3D lighting + tangent-space `normalMap` + `applyKlausCharShader` handle volume cleanly.
   - Keep character continuity strict (no accidental stubble, accessories, or `underEyes: true` unless intentionally part of the design).

---

## 2. Modular Joint-Pivoted Hierarchy

Build every character rig as explicit modular draw nodes in strict painter's back-to-front depth order:

1. **Pelvis / Sole Pivot (`(300, 960)`):** Whole-body `bodyLean` or hunched limp rotation.
2. **Legs Node (`drawLegNode` / `drawZombieLegNode`):** Far leg first, near leg second, with hip → knee → ankle pivots and angled wedge sneakers/boots.
3. **Far Arm Node (`drawArmNode` / `drawZombieArmNode`):** Shoulder → elbow → wrist pivot behind torso.
4. **Torso Node (`drawTorsoNode` / `drawZombieTorsoNode`):** Spine pivot, oversized trapezoidal garment, collar/hood mass, pocket/buttons/zipper.
5. **Near Arm Node:** Shoulder → elbow → wrist pivot in front of torso.
6. **Head Node (`drawHeadNode` / `drawZombieHeadNode`):** Neck pivot (`headTilt`), angular-curved jaw/cranium, ear, interior hair bangs, exterior hair silhouette, Eyes Node, Mouth Node.

---

## 3. Battle-Tested Canvas2D Geometry & Bug-Prevention Recipes

### A. Smooth 2-Segment Bent Arms (No Boxy Shoulders or Floating Elbow Creases)
Never compute sleeve thickness from a single shoulder-to-wrist perpendicular vector! On bent arms (`hips`, `reach_button`, `reach_droop`), that collapses at the elbow and creates boxy shoulders. Instead:
- Compute unit normals `n1` for the upper arm (`shoulder → elbow`) and `n2` for the forearm (`elbow → wrist`).
- Compute the normalized elbow miter/bisector `bn = normalize(n1 + n2)` (clamped for sharp bends).
- Cap the shoulder with a smooth rounded Bézier dome bridging `+n1 * rSh` to `-n1 * rSh`, trace outer edge via `bn`, taper to wrist cuff, and draw any elbow crease directly along the elbow joint point.

### B. Clipped Mouths / Smiles — Prevent the Stray Arc Bug!
Whenever drawing interior mouth details (teeth, tongue) inside `ctx.save(); ctx.clip();`, creating the tongue path **replaces the active Canvas2D path**. Calling `ctx.stroke()` after `ctx.restore()` would then stroke the tongue's arc instead of the mouth outline!

**Mandatory pattern:**
```ts
const traceMouth = () => {
  ctx.beginPath();
  ctx.moveTo(...);
  ctx.bezierCurveTo(...);
  ctx.closePath();
};
traceMouth();
ctx.fillStyle = "#5b1a2a";
ctx.fill();
ctx.save();
ctx.clip();
// draw teeth & tongue (fill only, never stroke outer edge)
ctx.restore();
traceMouth(); // RE-TRACE before stroking!
ctx.strokeStyle = CHAR_INK;
ctx.lineWidth = 6.5;
ctx.stroke();
```

### C. 3/4 Nose vs. Eye Socket Clearance
In 3/4 front views, verify that the angular nose bridge never collides with the inner edge of the right eye or dark eye socket:
- Keep front 3/4 eye spread wide enough (e.g., `eyeSpread = isProfile ? 33 : 39`) and anchor the nose cleanly in the center gap below eye midline (`x ≈ 0..9`, `y ≈ 5..25`).

### D. Non-Human / Creature Kinematics (`zombieChar.ts` Pattern)
When rigging creatures/zombies in the same Bézier style:
- Use nonlinear halting world-space motion (`zombieLurchProgress(p, numSteps)`): heavy forward lunge during lead-leg plant (`0..0.42`) + slow stall while the stiff trailing leg drags (`0.42..1.0`).
- Combine permanent crooked neck tilt (`crookedTilt`), hunched forward spine, dead-weight drooping wrists (`reach_droop` / `limp_hunch`), and rare involuntary micro-twitches (`liveTime`).

---

## 4. 3D Scene Integration (`src/engine/liveChar.ts`)

- **Never use `THREE.Sprite`** — sprites ignore 3D scene lighting. Always render character cards on a `PlaneGeometry` rotated around the **Y axis only** toward the camera (`Math.atan2(camX - x, camZ - z)`).
- **Normal-map alignment:** Pass `compactHead = true` to `createCharNormalMap(true)` so the 3D normal dome matches the Big–Medium–Small head (`y ≈ 246` → `123` on 512px map) and oversized torso (`y ≈ 562` → `282`).
- **Klaus shader:** Wrap every character `MeshStandardMaterial` with `applyKlausCharShader(mat)` (`alphaTest: 0.5`, floor bounce light, alpha-edge Light Wrap, colored indigo shadows).
- **Soft oval shadow blobs under feet (User Preference):**
  - Keep `castShadow` **OFF** on 2D character `<mesh>` cards (prevents sharp cardboard cutout shadows across floors/walls).
  - Always place a grounded soft blurred radial shadow blob (`createContactShadowTexture()` `256×256`, `mats.shadowMat`, `opacity ≈ 0.86`, `y = 0.015`) beneath every standing character — including inside secondary `WebGLRenderTarget` cameras (e.g., CCTV monitors).

---

## 5. Fast 2-Second White-BG Verification Workflow

Before rendering full 3D scenes after any character rig or expression edit, render a pure-white turnaround + **2× face zoom** sheet via `esbuild` + macOS Chrome headless (~2 seconds) and visually inspect it with `read_file`:

```bash
node -e '
const esbuild = require("esbuild"), fs = require("fs");
const entry = `
import { drawModernChar } from "./src/engine/modernChar.ts";
import { HERO_CFG } from "./src/episodes/<ep>/cast.ts";
const items = [
  { label: "FRONT · HAPPY", draw: (c) => drawModernChar(c, HERO_CFG, { view: "front", expr: "happy_relief", mouthOpen: 0.72, armPose: "hips", liveTime: 1.0 }) },
  { label: "FACE 2x ZOOM", zoomFace: true, draw: (c) => drawModernChar(c, HERO_CFG, { view: "front", expr: "happy_relief", mouthOpen: 0.72, armPose: "hips", liveTime: 1.0 }) },
  { label: "PROFILE WALK", draw: (c) => drawModernChar(c, HERO_CFG, { view: "profile", facing: 1, walkPhase: 0.25, liveTime: 1.5 }) },
  { label: "BACK VIEW", draw: (c) => drawModernChar(c, HERO_CFG, { view: "back", liveTime: 0.5 }) },
];
const grid = document.getElementById("grid");
items.forEach((it) => {
  const card = document.createElement("div"); card.className = "card";
  const c = document.createElement("canvas"); c.width = 600; c.height = 1000;
  const ctx = c.getContext("2d");
  if (it.zoomFace) {
    const t = document.createElement("canvas"); t.width = 600; t.height = 1000;
    it.draw(t.getContext("2d")); ctx.drawImage(t, 120, 80, 360, 420, 0, 120, 600, 700);
  } else { it.draw(ctx); }
  const lbl = document.createElement("div"); lbl.className = "lbl"; lbl.textContent = it.label;
  card.append(c, lbl); grid.appendChild(card);
});
`;
const res = esbuild.buildSync({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife" });
fs.writeFileSync("<artifact_dir>/scratch/cast_check.html",
  `<!doctype html><html><body style="margin:0;background:#fff;padding:24px;font-family:-apple-system,sans-serif">` +
  `<div id="grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px"></div>` +
  `<style>.card{border:1px solid #e5e7eb;border-radius:12px;padding:12px;text-align:center}canvas{width:280px;height:466px}.lbl{margin-top:8px;font:700 13px sans-serif}</style>` +
  `<script>${res.outputFiles[0].text}</script></body></html>`);
' && "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --window-size=1400,600 \
  --screenshot="<artifact_dir>/cast_check.png" \
  "file://<artifact_dir>/scratch/cast_check.html"
```

**Mandatory Visual Checklist (`read_file` on `cast_check.png`):**
- [ ] Zero stray strokes around smiles/mouths (verified on 2× face zoom).
- [ ] Zero nose/eye-socket overlap in both 3/4 front and side profile.
- [ ] Smooth shoulder caps and clean elbow bends (no floating crease lines).
- [ ] Clear Big–Medium–Small silhouette readability and crisp outer vs. inner line hierarchy.
- [ ] Check live 3D close-up framing via `npx remotion still <Comp> out.png --frame=<N> --gl=angle` whenever head height changes so tight close-ups aren't cropped at the top edge.
