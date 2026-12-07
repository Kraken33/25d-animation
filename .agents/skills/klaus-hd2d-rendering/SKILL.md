---
name: klaus-hd2d-rendering
description: >-
  Configure and tune the Klaus / HD-2D painterly Three.js + Remotion rendering
  pipeline: 2D character bounce light & alpha-edge Light Wrap, 3D painterly
  hue-shifted shadows & terminator glow, fake-GI 3-point lighting, FogExp2 &
  dust particles, ACESFilmic + Bloom + SMAA + grain post-processing, and
  GPU-safe Remotion rendering. Use whenever setting up a new episode's look,
  tuning lighting/moods, editing shaders, or debugging WebGL/render artifacts.
---

# Klaus / HD-2D Painterly Rendering & Lighting Pipeline

Our channel's unified visual look merges crisp 2D Bézier characters (`PlaneGeometry` Y-billboards) into painterly 3D dioramas inspired by *Klaus* and HD-2D games. All core shader and post-processing building blocks live in `src/engine/klausShade.ts`, `src/engine/PostStack.tsx`, `src/engine/grade.ts`, and `src/engine/pbrTextures.ts`.

---

## 1. 2D Character Painterly Shader (`applyKlausCharShader`)

Apply `applyKlausCharShader(mat)` (`src/engine/klausShade.ts`) to every 2D character `MeshStandardMaterial`:
- **Base Material Settings:** `alphaTest: 0.5`, `transparent: true`, `side: THREE.DoubleSide`, `roughness: 0.90`, `metalness: 0.0`, paired with `normalMap: createCharNormalMap(true)`.
- **Floor Bounce Light (Bottom-to-Top Gradient):** Tints the lower portion of the character along `vMapUv.y` with the active scene mood's floor bounce color so characters sit naturally on warm wood, concrete, or grass.
- **Alpha-Neighborhood Fresnel Rim / Light Wrap:** Samples 8 neighboring alpha texels to detect opaque edges and wraps background rim light softly inside the silhouette.
  - **Ink Protection Rule (CRITICAL):** Multiply rim wrap by `(0.14 + 0.86 * inkMask)` (where `inkMask = smoothstep(0.08, 0.28, luma)`) so rim light hugs the **colored interior** next to the edge without washing out crisp black outer ink outlines!
- **Colored Indigo-Violet Shadows:** Never darken shadowed character regions to muddy pure black — blend shadows toward deep indigo-violet (`uShadowTint`).

---

## 2. 3D World Painterly Shader (`applyKlausWorldShader`)

Apply `applyKlausWorldShader(mat)` to every non-emissive 3D architectural/prop `MeshStandardMaterial` in the episode:
- **Match Detail Density:** Remove high-frequency noise `bumpMap` / `normalMap` maps from large walls and floors — rely on clean broad textures + smooth vertical height gradients so 3D backgrounds match the graphic simplicity of 2D characters.
- **4-Step Soft Painterly Banding & Shadow Hue Shifting:** When directional `NdotL < 0.5`, shift color hue toward cool indigo/violet rather than simply lowering luminance.
- **Terminator Subsurface Glow (`NdotL 0.42–0.55`):** Add a `+25%` saturation boost and subtle warm subsurface tint right along the light-to-shadow terminator boundary.
- **Height Gradient (`worldPosition.y`) — Albedo-Masked Rule (CRITICAL!):**
  - Always multiply the vertical height tint by `diffuseColor.rgb * albMask` (`smoothstep(0.04, 0.22, max(r, g, b))`). Without albedo masking, dark windows, night skies, and pitch shadows wash out into milky lavender!
- **Three.js `r175` Vertex Shader Gotcha:**
  - In Three.js `r175`, `worldPosition` is conditionally compiled inside `#include <worldpos_vertex>`. Always declare `varying vec3 vKlausWorldPos;` and compute `vKlausWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;` explicitly in `onBeforeCompile` so it never fails to compile on non-envMap materials.

---

## 3. Per-Frame Mood Sync (`setKlausMood`)

Call `setKlausMood(mood)` synchronously inside `useFrame` (or before render) every frame so global shader uniforms (`uBounceCol`, `uRimCol`, `uCharRimAmt`, `uShadowTint`, `uHeightLo`, `uHeightHi`) match the exact shot mood (`warm_bunker`, `cold_shock`, `pipe_dark`, `day_yard`, `night_yard`, `cctv_yard`, `living_room`, or new episode-specific presets).

---

## 4. Cinematic 3-Point Lighting, Fake GI & GPU Safety

1. **Key Light (Single Shadow Caster):**
   - One warm or mood-keyed `directionalLight` with `castShadow`, `shadow-mapSize={[2048, 2048]}`, `shadow-bias={-0.0005}`, and tight `shadow-camera-{left,right,top,bottom}` bounds matching the visible stage.
   - Architecture and 3D props use `castShadow` / `receiveShadow`; 2D character cards keep `castShadow` **OFF** and use soft blurred radial contact shadow blobs (`mats.shadowMat`, `256×256`, `opacity: 0.86`) beneath feet.
2. **GPU-Hang Prevention Rule (CRITICAL for Remotion!):**
   - **NEVER set `castShadow` on `pointLight`s!** A `pointLight` renders a 6-face shadow cubemap every frame; across 4 parallel Remotion headless Chrome render workers, that causes WebGL GPU hangs and 10× slowdowns.
   - Keep all 2–3 local fake-GI bounce `pointLight`s (`decay = 2`, intensity `0.4–0.7`, rich bounce hues near lamps/windows/consoles) strictly **non-shadow-casting**.
3. **Sky/Ground Bounce:** Add a `hemisphereLight` (cool sky `#6b8cff`, warm ground `#ff9e5e`, intensity `0.6–0.9` scaled by scene mood).
4. **Aerial Perspective & Floating Dust:**
   - Use `scene.fog = new THREE.FogExp2(fogColor, density)` updated per mood (`0.015–0.038`).
   - Add deterministic floating dust `THREE.Points` with a soft radial alpha sprite and `THREE.AdditiveBlending`. **Always drive dust positions deterministically from `(t, seed)`** — never `Math.random()` inside render loops, so parallel Remotion frames never flicker!
5. **Secondary Render Targets (In-World Monitors / CCTV):**
   - When rendering a live secondary `THREE.Scene` into a `WebGLRenderTarget` (e.g., desk CCTV monitor), include the same soft radial contact shadow blobs under characters and matching lighting mood so the monitor picture matches full-screen CCTV shots 1:1.

---

## 5. Post-Processing Stack (`PostStack.tsx` + `grade.ts`)

1. **ACES Filmic Tone Mapping:**
   - `ToneMappingMode.ACES_FILMIC` with `toneMappingExposure = 1.1` (configured on renderer & `ToneMappingEffect`).
   - **ACES Saturated Emissive Calibration:** Under `ACES_FILMIC`, high emissive intensities (`> 2.0`) push saturated reds/oranges toward yellow-white. Keep red alarm lamps/beacons around `emissive: "#ff1414", emissiveIntensity: 1.45` so they glow richly red instead of clipping yellow.
2. **Optical Light Wrap Bloom:**
   - `BloomEffect` with high threshold (`luminanceThreshold: 0.85`, `intensity: 0.35`, `radius: 0.70`, `mipmapBlur`) — creates soft optical Light Wrap around bright rim contours and practical bulbs without glowing midtones.
3. **Anti-Aliasing:** `4× MSAA` on `EffectComposer` + `SMAAEffect(SMAAPreset.HIGH)` for razor-sharp 2D Bézier linework.
4. **Filmic Finish (`grade.ts`):**
   - Warm subtle vignette, faint radial edge chromatic aberration (`gradeCA: 0.0014`), and **deterministic per-frame film grain** (`gradeGrain: 0.018`, pass `grainSeed={frame}`) to remove sterile WebGL flatness without temporal flicker or random divergence across workers.

---

## 6. Fast Visual Verification (`remotion still` Before/After Grid)

Whenever tuning lighting, moods, or shaders, never wait for a full render to check results. Render 4–5 representative frames (~1–2 s each) and stitch a labeled comparison grid:

```bash
npx remotion still <Composition> <out_dir>/f0129.png --frame=129 --gl=angle
```

Inspect every still with `read_file` and verify:
- [ ] Black character outlines stay deep and crisp (no white-washed rim halo over black ink).
- [ ] Dark windows, night skies, and backgrounds stay velvety (no milky lavender height-gradient washout).
- [ ] Red/orange practical emissives retain their true hue under `ACES_FILMIC` (not clipping to yellow).
- [ ] Soft oval contact shadows sit cleanly under all standing characters (including inside CCTV monitors).
- [ ] Dust particles and grain read as subtle cinematic texture, never visual clutter over faces or subtitles.
