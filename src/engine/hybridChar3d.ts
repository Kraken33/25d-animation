import * as THREE from "three";
import { applyKlausCharShader, KLAUS_UNIFORMS } from "./klausShade";
import { autoViewFromCamera } from "./liveChar";
import {
  CHAR_INK,
  drawModernChar,
  type DrawCharOpts,
  type ModernCharConfig,
} from "./modernChar";
import { createContactShadowTexture } from "./pbrTextures";

/**
 * Hybrid 2.5D Character Rig (Ricks Clips × Klaus HD-2D × Original Bézier Cast)
 * ============================================================================
 * ONLY the body (torso garment + collar/hood) is true 3D geometry — shaded to look
 * 100% crisp 2D cartoon (flat Klaus-matched cel shader + smooth-normal `#1d1126` ink outline
 * + high-res 2D hand-drawn garment CanvasTexture for pockets, zippers, drawstrings, straps, badges).
 *
 * The head + neck, both arms + hands, and both legs + shoes remain our EXACT hand-drawn
 * asymmetric cubic Bézier 2D nodes (`modernChar.ts`), depth-sandwiched and ray-locked to the
 * 3D torso's neck, shoulder, and hip sockets so the character turns smoothly through 360°
 * and holds up under steep high-angle and low-angle cameras with zero cardboard snapping!
 */

const PX = 0.00192; // 1.92 m / 1000 design px (1:1 with standard LiveCharCard)
const SUPERSAMPLE = 2; // 2× anti-aliased offscreen canvas for crisp vector ink

// Design-space Y landmarks (`soleY = 960` -> `worldY = 0.000`)
const SOLE_Y_PX = 960;
const TORSO_TOP_Y = (SOLE_Y_PX - 362) * PX; // 1.14816 m
const NECK_PIVOT_Y = (SOLE_Y_PX - 358) * PX; // 1.15584 m
const TORSO_BOT_Y = (SOLE_Y_PX - 762) * PX; // 0.38016 m
const PELVIS_Y = (SOLE_Y_PX - 756) * PX; // 0.39168 m

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

// ============================================================================
// 1. SMOOTH-NORMAL INVERTED-HULL CARTOON INK OUTLINE (ZERO SEAM CRACKS!)
// ============================================================================

/**
 * Clones a BufferGeometry and replaces its vertex normals with welded position-averaged
 * smooth normals so inverted-hull outlines extrude seamlessly across UV seams & sharp caps.
 */
function buildSmoothOutlineGeometry(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  if (!pos || !norm) return geo;

  const accum = new Map<string, [number, number, number]>();
  const keyOf = (i: number) =>
    `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;

  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(i);
    const cur = accum.get(k);
    if (cur) {
      cur[0] += norm.getX(i);
      cur[1] += norm.getY(i);
      cur[2] += norm.getZ(i);
    } else {
      accum.set(k, [norm.getX(i), norm.getY(i), norm.getZ(i)]);
    }
  }

  const smooth = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = accum.get(keyOf(i))!;
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    smooth[i * 3] = v[0] / len;
    smooth[i * 3 + 1] = v[1] / len;
    smooth[i * 3 + 2] = v[2] / len;
  }

  geo.setAttribute("normal", new THREE.BufferAttribute(smooth, 3));
  return geo;
}

/**
 * Crisp dark plum-charcoal (`#1d1126`) inverted-hull outline matching 2D `OUTER_INK = 10.5 px`.
 * Uses `<tonemapping_fragment>` + `<colorspace_fragment>` so ink color matches 2D cards 1:1.
 */
function createCartoonOutlineMat(width = 0.0128): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uColor: { value: new THREE.Color(CHAR_INK) },
      uWidth: { value: width },
    },
    vertexShader: /* glsl */ `
      uniform float uWidth;
      void main() {
        vec3 extruded = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// ============================================================================
// 2. FLAT-2D-LOOK KLAUS-MATCHED 3D TORSO MATERIAL
// ============================================================================

const TORSO_FRAG_DECL = /* glsl */ `
#include <common>
uniform vec3 uCharBounceCol;
uniform float uCharBounceAmt;
uniform vec3 uCharRimCol;
uniform float uCharRimAmt;
uniform vec3 uCharShadowTint;
uniform float uCharShadowAmt;
uniform float uFlat2DStrength;
uniform float uCelStepAmt;
`;

const TORSO_NORMAL_OVERRIDE = /* glsl */ `
#include <normal_fragment_maps>
vec3 trueViewN = normalize( normal );
// Flatten view-space lighting normal toward camera-facing (0, 0, 1) so the 3D body
// has the EXACT same flat crisp 2D brightness as the 2D sleeves, head & legs!
normal = normalize( mix( trueViewN, vec3( 0.0, 0.0, 1.0 ), uFlat2DStrength ) );
`;

const TORSO_OPAQUE_INJECT = /* glsl */ `
{
  // Protect painted dark ink seams/drawstrings from washing out
  float inkMask = smoothstep( 0.03, 0.14, dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) );

  // 1. Subtle crisp 2D cel shade crescent on side strictly facing away from key light (Ricks Clips / 2D cartoon look!)
  // Weighted by front-facing light alignment so back-views stay brightness-matched 1:1 with the 2D sleeves!
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 kDir = normalize( directionalLights[ 0 ].direction );
    float frontLight = smoothstep( -0.05, 0.35, kDir.z );
    float ndl = dot( trueViewN, kDir );
    float celShadow = 1.0 - smoothstep( -0.24, -0.04, ndl );
    vec3 celTint = outgoingLight * mix( vec3( 1.0 ), vec3( 0.88, 0.88, 0.93 ), celShadow * uCelStepAmt * frontLight * inkMask );
    outgoingLight = celTint;
  }
  #endif

  // 2. Klaus Floor Bounce Light (bottom-to-top along torso UV.y — matches 2D char shader!)
  #ifdef USE_MAP
  float bounceMask = pow( clamp( 1.0 - vMapUv.y, 0.0, 1.0 ), 1.75 );
  #else
  float bounceMask = 0.0;
  #endif
  outgoingLight += diffuseColor.rgb * uCharBounceCol * bounceMask * uCharBounceAmt * 0.72 * inkMask;

  // 3. Subtle Fresnel Edge Rim Wrap matching Klaus 2D alpha-edge rim (only near silhouette grazing edge!)
  float rimFactor = smoothstep( 0.62, 0.94, 1.0 - clamp( abs( trueViewN.z ), 0.0, 1.0 ) );
  outgoingLight += uCharRimCol * rimFactor * uCharRimAmt * 0.22 * inkMask;

  // 4. Deep Indigo-Violet Colored Shadows matching Klaus 2D cards (zero dead muddy black!)
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) );
  float shadowZone = 1.0 - smoothstep( 0.04, 0.44, directLuma );
  vec3 screenedShadow = 1.0 - ( 1.0 - outgoingLight ) * ( 1.0 - uCharShadowTint * 0.24 );
  outgoingLight = mix( outgoingLight, screenedShadow, shadowZone * uCharShadowAmt * inkMask );
}
#include <opaque_fragment>
`;

/**
 * Creates a 3D MeshStandardMaterial that renders 100% like flat 2D cartoon illustration
 * while participating seamlessly in Three.js directional/hemisphere lights & Klaus moods.
 */
function createFlat2DTorsoMaterial(
  color: string,
  map: THREE.Texture | null,
  emissiveIntensity = 0.08,
  flat2D = false
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: map ? new THREE.Color("#ffffff") : new THREE.Color(color),
    map: map ?? null,
    emissiveMap: map ?? null,
    emissive: map ? new THREE.Color("#ffffff") : new THREE.Color(color),
    emissiveIntensity: flat2D ? Math.max(emissiveIntensity, 0.42) : emissiveIntensity,
    roughness: 1.0,
    metalness: 0.0,
  });

  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uCharBounceCol: KLAUS_UNIFORMS.uCharBounceCol,
      uCharBounceAmt: KLAUS_UNIFORMS.uCharBounceAmt,
      uCharRimCol: KLAUS_UNIFORMS.uCharRimCol,
      uCharRimAmt: KLAUS_UNIFORMS.uCharRimAmt,
      uCharShadowTint: KLAUS_UNIFORMS.uCharShadowTint,
      uCharShadowAmt: KLAUS_UNIFORMS.uCharShadowAmt,
      uFlat2DStrength: { value: flat2D ? 0.98 : 0.94 },
      uCelStepAmt: { value: flat2D ? 0.16 : 0.24 },
    });
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", TORSO_FRAG_DECL)
      .replace("#include <normal_fragment_maps>", TORSO_NORMAL_OVERRIDE)
      .replace("#include <opaque_fragment>", TORSO_OPAQUE_INJECT);
  };
  mat.customProgramCacheKey = () => `hybrid_flat2d_torso_${flat2D ? "flat" : "klaus"}_v1`;
  mat.needsUpdate = true;
  return mat;
}

// ============================================================================
// 3. ASYMMETRIC SCULPTED 3D TORSO & COLLAR GEOMETRY (BIG-MEDIUM-SMALL)
// ============================================================================

type LoftRing = {
  y: number;
  rx: number;
  rzFront: number;
  rzBack: number;
  zOff?: number;
  sq?: number;
};

function createLoftGeometry(rings: LoftRing[], radialSegs = 40): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const nRings = rings.length;
  const minY = rings[0].y;
  const maxY = rings[nRings - 1].y;
  const spanY = Math.max(0.0001, maxY - minY);

  for (let r = 0; r < nRings; r++) {
    const ring = rings[r];
    const sq = ring.sq ?? 2.35;
    const zOff = ring.zOff ?? 0;
    const v = (ring.y - minY) / spanY;
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      // u = 0.5 faces +Z (front center), u = 0/1 faces -Z (back center),
      // u = 0.25 faces -X (viewer-left on front view), u = 0.75 faces +X (viewer-right on front view)!
      const theta = (u - 0.5) * Math.PI * 2 + Math.PI * 0.5;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);
      // Mirror X so canvas left-to-right (u increasing) reads naturally left-to-right on front (+Z) chest!
      const sx = -Math.sign(ca) * Math.pow(Math.abs(ca), 2 / sq);
      const sz = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / sq);
      const rz = sa >= 0 ? ring.rzFront : ring.rzBack;
      positions.push(sx * ring.rx, ring.y, sz * rz + zOff);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < nRings - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Outward-facing winding (CCW from outside, accounting for mirrored sx!)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // Bottom cap (closed solid so low-angle worm's-eye camera sees clean dark underside!)
  const botCenter = positions.length / 3;
  positions.push(0, rings[0].y, rings[0].zOff ?? 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(botCenter, s + 1, s);
  }

  // Top cap
  const topCenter = positions.length / 3;
  const topStart = (nRings - 1) * stride;
  positions.push(0, rings[nRings - 1].y, rings[nRings - 1].zOff ?? 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(topCenter, topStart + s, topStart + s + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smoothly subdivides control rings via Catmull-Rom interpolation so the 3D silhouette
 * has butter-smooth Bézier curvature with ZERO visible polygon corners!
 */
function subdivideLoftRings(ctrl: LoftRing[], subdivPerSpan = 3): LoftRing[] {
  if (ctrl.length < 3) return ctrl;
  const out: LoftRing[] = [];
  const sample = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };
  for (let i = 0; i < ctrl.length - 1; i++) {
    const r0 = ctrl[Math.max(0, i - 1)];
    const r1 = ctrl[i];
    const r2 = ctrl[i + 1];
    const r3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const steps = i === ctrl.length - 2 ? subdivPerSpan : subdivPerSpan;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push({
        y: sample(r0.y, r1.y, r2.y, r3.y, t),
        rx: Math.max(0.01, sample(r0.rx, r1.rx, r2.rx, r3.rx, t)),
        rzFront: Math.max(0.01, sample(r0.rzFront, r1.rzFront, r2.rzFront, r3.rzFront, t)),
        rzBack: Math.max(0.01, sample(r0.rzBack, r1.rzBack, r2.rzBack, r3.rzBack, t)),
        zOff: sample(r0.zOff ?? 0, r1.zOff ?? 0, r2.zOff ?? 0, r3.zOff ?? 0, t),
        sq: sample(r0.sq ?? 2.35, r1.sq ?? 2.35, r2.sq ?? 2.35, r3.sq ?? 2.35, t),
      });
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

/**
 * Builds the iconic Big-Medium-Small oversized trapezoidal 3D torso loft matching `drawTorsoNode`:
 *   - Straighter decisive back spine (`rzBack`) vs lush softly curved front chest drape (`rzFront`)
 *   - Flared lower hem tucking cleanly down over the top of the 2D legs (`y ≈ 0.355..1.148`)
 */
function buildTorsoLoftGeo(outfitStyle: ModernCharConfig["outfitStyle"]): THREE.BufferGeometry {
  if (outfitStyle === "dress") {
    return createLoftGeometry(
      subdivideLoftRings([
        { y: 0.285, rx: 0.255, rzFront: 0.185, rzBack: 0.175, zOff: 0.0, sq: 2.35 },
        { y: 0.330, rx: 0.282, rzFront: 0.205, rzBack: 0.195, zOff: 0.0, sq: 2.35 },
        { y: 0.540, rx: 0.248, rzFront: 0.178, rzBack: 0.165, zOff: 0.004, sq: 2.35 },
        { y: 0.780, rx: 0.205, rzFront: 0.148, rzBack: 0.132, zOff: 0.006, sq: 2.35 },
        { y: 0.990, rx: 0.184, rzFront: 0.128, rzBack: 0.114, zOff: 0.004, sq: 2.30 },
        { y: 1.095, rx: 0.150, rzFront: 0.106, rzBack: 0.098, zOff: 0.0, sq: 2.25 },
        { y: 1.148, rx: 0.088, rzFront: 0.074, rzBack: 0.074, zOff: 0.0, sq: 2.15 },
      ], 3),
      48
    );
  }

  if (outfitStyle === "lab_coat" || outfitStyle === "commander" || outfitStyle === "guard") {
    return createLoftGeometry(
      subdivideLoftRings([
        { y: 0.315, rx: 0.215, rzFront: 0.142, rzBack: 0.135, zOff: 0.0, sq: 2.55 },
        { y: 0.360, rx: 0.244, rzFront: 0.162, rzBack: 0.148, zOff: 0.004, sq: 2.55 },
        { y: 0.560, rx: 0.236, rzFront: 0.160, rzBack: 0.142, zOff: 0.008, sq: 2.50 },
        { y: 0.800, rx: 0.214, rzFront: 0.148, rzBack: 0.126, zOff: 0.010, sq: 2.45 },
        { y: 1.010, rx: 0.192, rzFront: 0.132, rzBack: 0.114, zOff: 0.005, sq: 2.35 },
        { y: 1.100, rx: 0.152, rzFront: 0.108, rzBack: 0.098, zOff: 0.0, sq: 2.25 },
        { y: 1.148, rx: 0.092, rzFront: 0.078, rzBack: 0.078, zOff: 0.0, sq: 2.15 },
      ], 3),
      48
    );
  }

  // Default signature oversized hoodie / zip_hoodie / sweater (butter-smooth Bézier silhouette!)
  return createLoftGeometry(
    subdivideLoftRings([
      { y: 0.354, rx: 0.194, rzFront: 0.126, rzBack: 0.118, zOff: 0.002, sq: 2.48 },
      { y: 0.386, rx: 0.236, rzFront: 0.156, rzBack: 0.140, zOff: 0.004, sq: 2.50 },
      { y: 0.455, rx: 0.252, rzFront: 0.172, rzBack: 0.150, zOff: 0.008, sq: 2.48 },
      { y: 0.625, rx: 0.242, rzFront: 0.174, rzBack: 0.144, zOff: 0.012, sq: 2.44 },
      { y: 0.825, rx: 0.220, rzFront: 0.160, rzBack: 0.130, zOff: 0.012, sq: 2.38 },
      { y: 1.015, rx: 0.190, rzFront: 0.136, rzBack: 0.116, zOff: 0.006, sq: 2.30 },
      { y: 1.102, rx: 0.148, rzFront: 0.108, rzBack: 0.100, zOff: 0.002, sq: 2.22 },
      { y: 1.148, rx: 0.092, rzFront: 0.080, rzBack: 0.080, zOff: 0.0, sq: 2.15 },
    ], 3),
    48
  );
}

/**
 * Builds a chunky sculpted 3D back hood drape resting naturally behind the upper shoulders.
 * Subdivided smoothly so its silhouette reads like a pure curved Bézier stroke from every angle!
 */
function buildBackHoodGeo(): THREE.BufferGeometry {
  return createLoftGeometry(
    subdivideLoftRings([
      { y: 0.945, rx: 0.072, rzFront: 0.016, rzBack: 0.044, zOff: -0.112, sq: 2.15 },
      { y: 0.995, rx: 0.134, rzFront: 0.028, rzBack: 0.084, zOff: -0.128, sq: 2.20 },
      { y: 1.075, rx: 0.160, rzFront: 0.038, rzBack: 0.108, zOff: -0.136, sq: 2.18 },
      { y: 1.150, rx: 0.150, rzFront: 0.038, rzBack: 0.102, zOff: -0.126, sq: 2.12 },
      { y: 1.202, rx: 0.112, rzFront: 0.028, rzBack: 0.074, zOff: -0.106, sq: 2.08 },
      { y: 1.224, rx: 0.056, rzFront: 0.018, rzBack: 0.034, zOff: -0.088, sq: 2.02 },
    ], 3),
    36
  );
}

// ============================================================================
// 4. HIGH-RES 2D HAND-DRAWN GARMENT TEXTURE (2048×1024 CANVAS)
// ============================================================================

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export type HybridTorsoExtras = {
  /** Optional participant number badge (e.g. `"101"`, `"4"`) stamped onto chest/back */
  chestBadge?: string;
};

/**
 * Generates a crisp 2048×1024 hand-drawn 2D vector texture wrapped smoothly around the 3D torso:
 *   - `x = 1024` (`u = 0.5`) is dead-center FRONT (`+Z`)
 *   - `x = 0` & `x = 2048` (`u = 0, 1`) are dead-center BACK (`-Z`)
 *   - `y = 0` is top neck opening, `y = 1024` is bottom hem
 */
function createHybridTorsoTexture(
  cfg: ModernCharConfig,
  extras?: HybridTorsoExtras
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const cx = w * 0.5; // 1024 = front center
  const innerW = 10; // matches 2D INNER_INK proportionally on 2048px wrap

  // 1. Base flat garment color
  ctx.fillStyle = cfg.topColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle darker underside bottom cap area (`y > h - 42`) for low worm's-eye angle realism
  if (cfg.outfitStyle !== "dress") {
    ctx.fillStyle = shadeHex(cfg.topColor, 0.62);
    ctx.fillRect(0, h - 38, w, 38);
  }

  // 2. Ribbed bottom waistband band (hoodie / zip_hoodie / sweater)
  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie" || cfg.outfitStyle === "sweater") {
    const bandTop = h - 128;
    ctx.fillStyle = shadeHex(cfg.topColor, 0.86);
    ctx.fillRect(0, bandTop, w, 92);

    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(0, bandTop);
    ctx.lineTo(w, bandTop);
    ctx.stroke();
  }

  // 3. Center back vertical seam (at x = 0 and x = w, matching 2D back view!)
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = innerW * 0.85;
  for (const bx of [0, w]) {
    ctx.beginPath();
    ctx.moveTo(bx, 180);
    ctx.lineTo(bx, h - 128);
    ctx.stroke();
  }

  // 4. Outfit-specific crisp 2D interior details on front (+Z)
  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie") {
    // Stylized kangaroo pocket (straight angled top vs curved side entries!)
    const pTop = h - 365;
    const pBot = h - 128;
    ctx.save();
    ctx.fillStyle = shadeHex(cfg.topColor, 0.91);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(cx - 148, pTop + 4);
    ctx.lineTo(cx + 148, pTop + 4);
    ctx.bezierCurveTo(cx + 186, pTop + 90, cx + 210, pBot - 48, cx + 196, pBot);
    ctx.lineTo(cx - 196, pBot);
    ctx.bezierCurveTo(cx - 210, pBot - 48, cx - 186, pTop + 90, cx - 148, pTop + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front center zipper for zip_hoodie (divides chest & pocket cleanly!)
    if (cfg.outfitStyle === "zip_hoodie") {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = innerW;
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(cx, h - 128);
      ctx.stroke();

      // Tiny metallic zipper pull near collar
      ctx.fillStyle = "#d8e0eb";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6;
      roundRectPath(ctx, cx - 10, 128, 20, 36, 5);
      ctx.fill();
      ctx.stroke();
    }

    // Asymmetric curved white hoodie drawstrings breaking vertically across upper chest!
    for (const side of [-1, 1]) {
      const dx = side * 44;
      const len = side < 0 ? 275 : 252;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(cx + dx, 68);
      ctx.bezierCurveTo(cx + dx * 1.18, 150, cx + dx * 0.92, 215, cx + dx * 1.05, 68 + len);
      ctx.stroke();

      ctx.strokeStyle = "#f2efe8";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(cx + dx, 68);
      ctx.bezierCurveTo(cx + dx * 1.18, 150, cx + dx * 0.92, 215, cx + dx * 1.05, 68 + len);
      ctx.stroke();
    }

    // Subtle interior cloth drape fold near outer armpit (skipped when chestBadge is present for clean readability!)
    if (!extras?.chestBadge) {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = innerW * 0.72;
      ctx.beginPath();
      ctx.moveTo(cx - 315, 290);
      ctx.bezierCurveTo(cx - 270, 326, cx - 252, 358, cx - 266, 392);
      ctx.stroke();
    }
  } else if (cfg.outfitStyle === "sweater") {
    // Knit V-collar detail + subtle armpit cloth drape creases
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(cx - 105, 36);
    ctx.lineTo(cx, cfg.chestText ? 175 : 220);
    ctx.lineTo(cx + 105, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!cfg.chestText) {
      ctx.beginPath();
      ctx.moveTo(cx, 220);
      ctx.lineTo(cx, h - 128);
      ctx.stroke();
    } else {
      ctx.strokeStyle = shadeHex(cfg.topColor, 0.62);
      ctx.lineWidth = innerW * 0.72;
      ctx.beginPath();
      ctx.moveTo(cx - 255, 295);
      ctx.bezierCurveTo(cx - 196, 345, cx - 170, 385, cx - 185, 425);
      ctx.moveTo(cx + 255, 305);
      ctx.bezierCurveTo(cx + 196, 350, cx + 172, 388, cx + 188, 425);
      ctx.stroke();
    }
  } else if (cfg.outfitStyle === "lab_coat" || cfg.outfitStyle === "commander" || cfg.outfitStyle === "guard") {
    // Crisp shirt V + lapels + buttons
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(cx - 95, 24);
    ctx.lineTo(cx, 295);
    ctx.lineTo(cx + 95, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent tie/stripe
    if (cfg.accentColor) {
      ctx.fillStyle = cfg.accentColor;
      ctx.beginPath();
      ctx.moveTo(cx - 18, 70);
      ctx.lineTo(cx + 18, 70);
      ctx.lineTo(cx + 24, 248);
      ctx.lineTo(cx, 286);
      ctx.lineTo(cx - 24, 248);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Coat center seam + buttons
    ctx.beginPath();
    ctx.moveTo(cx, 295);
    ctx.lineTo(cx, h - 38);
    ctx.stroke();

    for (const by of [380, 510, 640]) {
      ctx.fillStyle = shadeHex(cfg.topColor, 0.68);
      ctx.beginPath();
      ctx.arc(cx + 34, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (cfg.outfitStyle === "dress") {
    // Clean cinched waist sash line
    const wy = 490;
    ctx.fillStyle = cfg.accentColor ?? shadeHex(cfg.topColor, 0.80);
    ctx.fillRect(0, wy, w, 46);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(0, wy);
    ctx.lineTo(w, wy);
    ctx.moveTo(0, wy + 46);
    ctx.lineTo(w, wy + 46);
    ctx.stroke();
  }

  // 5. Optional screen-printed chest text (e.g. varsity sweater wordmark!)
  if (cfg.chestText) {
    ctx.save();
    ctx.translate(cx, 390);
    if (cfg.chestTextMirrored) ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(255, 250, 240, 0.09)";
    ctx.fillRect(-170, -72, 340, 144);
    ctx.fillStyle = "rgba(240, 232, 214, 0.44)";
    ctx.fillRect(-138, -54, 276, 6);
    ctx.fillRect(-138, 48, 276, 6);
    ctx.font = "800 82px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = shadeHex(cfg.topColor, 0.55);
    ctx.globalAlpha = 0.45;
    ctx.fillText(cfg.chestText, 4, 5);
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = "rgba(246, 240, 226, 0.90)";
    ctx.fillText(cfg.chestText, 0, 0);
    ctx.restore();
  }

  // 6. Optional diagonal crossbody bag strap (smooth continuous 360° loop with ZERO V-kink!)
  if (cfg.bag === "crossbody") {
    // Periodic cosine path around the 2048px circumference:
    //   x = 640 (top-left shoulder, u = 0.3125) -> y = 20 (top of shoulder)
    //   x = 1024 (front chest center, u = 0.5)  -> y = 278 (clean chest diagonal!)
    //   x = 1664 (right-back hip, u = 0.8125)   -> y = 856 (smooth C∞ turn right above ribbed hem!)
    const strapPeakX = 640;
    const traceLoop = (xOff: number) => {
      ctx.beginPath();
      const N = 96;
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * w + xOff;
        const theta = ((x - strapPeakX) / w) * Math.PI * 2;
        const y = 438 - 418 * Math.cos(theta);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    for (const xOff of [-w, 0, w]) {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 64;
      ctx.lineCap = "round";
      traceLoop(xOff);
      ctx.stroke();

      ctx.strokeStyle = "#1d222e";
      ctx.lineWidth = 42;
      traceLoop(xOff);
      ctx.stroke();
    }

    // Subtle accent strap buckle on front chest (aligned to exact tangent of cosine curve!)
    if (cfg.accentColor) {
      const bx = cx + 48;
      const bTheta = ((bx - strapPeakX) / w) * Math.PI * 2;
      const by = 438 - 418 * Math.cos(bTheta);
      const dyDx = (418 * Math.sin(bTheta) * Math.PI * 2) / w;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.atan(dyDx) + Math.PI / 2);
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 10;
      roundRectPath(ctx, -30, -26, 60, 52, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (cfg.bag === "backpack") {
    // Clean backpack straps looping over both front shoulders
    for (const side of [-1, 1]) {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 54;
      ctx.beginPath();
      ctx.moveTo(cx + side * 210, 0);
      ctx.bezierCurveTo(cx + side * 265, 220, cx + side * 285, 420, cx + side * 365, 580);
      ctx.stroke();
      ctx.strokeStyle = "#1e2330";
      ctx.lineWidth = 34;
      ctx.stroke();
    }
  }

  // 7. Optional participant number chest badge (e.g. Ep12 "101")
  if (extras?.chestBadge) {
    const stampBadge = (bx: number, by: number, num: string) => {
      const bw = num.length >= 3 ? 250 : 200;
      const bh = 148;
      const r = 20;
      ctx.save();
      ctx.fillStyle = "rgba(12, 16, 32, 0.35)";
      roundRectPath(ctx, bx - bw / 2 + 6, by - bh / 2 + 10, bw, bh, r);
      ctx.fill();

      ctx.fillStyle = "#f4f6fb";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 14;
      roundRectPath(ctx, bx - bw / 2, by - bh / 2, bw, bh, r);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(bx - 38, by - bh / 2 + 10, 76, 12);

      ctx.fillStyle = "#111624";
      ctx.font = `900 ${num.length >= 3 ? 92 : 102}px "Arial Black", "Helvetica Neue", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(num, bx, by + 10);
      ctx.restore();
    };
    stampBadge(cx, 415, extras.chestBadge);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle 2D-inked texture for the 3D folded collar ring (adds the signature thin
 * interior fold crease line just like `drawHoodieCollarLayer`!).
 */
function createCollarTexture(collarColor: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = collarColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal interior fabric fold crease line
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.lineTo(w, h * 0.52);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 5. CROPPED 2D PART CARD FACTORY (HEAD+NECK, NEAR ARM, FAR ARM, LEGS)
// ============================================================================

type PartCard = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  geo: THREE.PlaneGeometry;
  mesh: THREE.Mesh;
  yMin: number;
  yMax: number;
  centerWorldY: number;
  draw: (cfg: ModernCharConfig, opts: DrawCharOpts) => void;
  dispose: () => void;
};

function createPartCard(
  yMin: number,
  yMax: number,
  emissiveIntensity: number,
  flat2D: boolean
): PartCard {
  const logicalW = 600;
  const logicalH = yMax - yMin;

  const canvas = document.createElement("canvas");
  canvas.width = logicalW * SUPERSAMPLE;
  canvas.height = logicalH * SUPERSAMPLE;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;

  const mat = flat2D
    ? new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: Math.max(emissiveIntensity, 0.42),
        transparent: true,
        alphaTest: 0.08,
        side: THREE.DoubleSide,
        roughness: 1.0,
        metalness: 0.0,
      })
    : applyKlausCharShader(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity,
          transparent: true,
          alphaTest: 0.08,
          side: THREE.DoubleSide,
          roughness: 0.90,
          metalness: 0.0,
        })
      );

  const worldW = logicalW * PX;
  const worldH = logicalH * PX;
  const geo = new THREE.PlaneGeometry(worldW, worldH);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  const centerWorldY = (SOLE_Y_PX - (yMin + yMax) * 0.5) * PX;

  const draw = (cfg: ModernCharConfig, opts: DrawCharOpts) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(SUPERSAMPLE, 0, 0, SUPERSAMPLE, 0, -yMin * SUPERSAMPLE);
    drawModernChar(ctx, cfg, opts);
    tex.needsUpdate = true;
  };

  const dispose = () => {
    tex.dispose();
    mat.dispose();
    geo.dispose();
  };

  return { canvas, ctx, tex, mat, geo, mesh, yMin, yMax, centerWorldY, draw, dispose };
}

// ============================================================================
// 6. HYBRID 3D-BODY + 2D-PARTS CHARACTER RIG
// ============================================================================

export type HybridChar3DOptions = {
  /** Base emissive matching `createLiveCharCard` (default `0.08`) */
  emissiveIntensity?: number;
  /** Pure flat 2D mode vs Klaus HD-2D painterly lighting integration (default `false` = Klaus) */
  flat2D?: boolean;
  /** Inverted-hull outer ink thickness in world meters (default `0.0128` matching `OUTER_INK = 10.5 px`) */
  outlineWidth?: number;
  /** Include grounded soft blurred contact shadow blob under feet (default `true`) */
  contactShadow?: boolean;
  /** Optional chest badge (e.g. `"101"`) */
  chestBadge?: string;
};

export type HybridChar3DRig = {
  /** Mount this THREE.Group in your scene (`<primitive object={rig.root} position={...} rotation={[0, yaw, 0]} />`) */
  root: THREE.Group;
  /** Direct reference to the 3D torso sub-group */
  torsoGroup: THREE.Group;
  cfg: ModernCharConfig;
  /**
   * Synchronously updates the 3D torso kinematics and all 4 2D Bézier parts
   * (`head_neck`, `legs`, `near_arm`, `far_arm`) for the live 3D camera position & character yaw!
   */
  update: (
    opts: DrawCharOpts,
    cameraPos: [number, number, number] | THREE.Vector3,
    charWorldPos?: [number, number, number],
    charFacingYaw?: number
  ) => void;
  dispose: () => void;
};

export function createHybridChar3D(
  cfg: ModernCharConfig,
  options: HybridChar3DOptions = {}
): HybridChar3DRig {
  const {
    emissiveIntensity = 0.08,
    flat2D = false,
    outlineWidth = 0.0128,
    contactShadow = true,
    chestBadge,
  } = options;

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Soft Grounded Contact Shadow Blob (User Preference: NO cardboard cutout castShadow!) ---
  if (contactShadow) {
    const shadowTex = track(createContactShadowTexture());
    const shadowGeo = track(new THREE.PlaneGeometry(0.92, 0.58));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      })
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, 0.004, 0);
    root.add(shadowMesh);
  }

  // --- 1. TRUE 3D TORSO (FLAT-2D-LOOK SHADER + CRISP OUTER INK OUTLINE!) ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, PELVIS_Y, 0);
  root.add(torsoPivot);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -PELVIS_Y, 0);
  torsoPivot.add(torsoGroup);

  const torsoTex = track(createHybridTorsoTexture(cfg, { chestBadge }));
  const torsoMat = track(createFlat2DTorsoMaterial(cfg.topColor, torsoTex, emissiveIntensity, flat2D));
  const outlineMat = track(createCartoonOutlineMat(outlineWidth));
  const collarOutlineMat = track(createCartoonOutlineMat(outlineWidth * 0.90));

  const addOutlined3D = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    outMat: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);

    const smoothGeo = track(buildSmoothOutlineGeometry(geo));
    const outMesh = new THREE.Mesh(smoothGeo, outMat);
    outMesh.castShadow = false;
    outMesh.receiveShadow = false;
    mesh.add(outMesh);
    return mesh;
  };

  const torsoGeo = track(buildTorsoLoftGeo(cfg.outfitStyle));
  addOutlined3D(torsoGroup, torsoGeo, torsoMat, outlineMat);

  // 3D Folded Collar Ring & Draped Back Hood (automatically creates TRUE 3D 2-layer neck sandwich!)
  const isHoodie = cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie";
  const collarCol = cfg.outfitStyle === "dress" ? shadeHex(cfg.topColor, 0.90) : cfg.collarColor;
  const collarTex = track(createCollarTexture(collarCol));
  const collarMat = track(createFlat2DTorsoMaterial(collarCol, collarTex, emissiveIntensity, flat2D));

  const collarGeo = track(
    new THREE.TorusGeometry(isHoodie ? 0.112 : 0.096, isHoodie ? 0.036 : 0.022, 16, 36)
  );
  collarGeo.rotateX(Math.PI / 2 + (isHoodie ? 0.16 : 0.08));
  const collarMesh = addOutlined3D(torsoGroup, collarGeo, collarMat, collarOutlineMat);
  collarMesh.position.set(0, TORSO_TOP_Y - (isHoodie ? 0.010 : 0.004), isHoodie ? 0.004 : 0.0);
  collarMesh.scale.set(isHoodie ? 1.18 : 1.08, isHoodie ? 0.92 : 0.78, isHoodie ? 1.14 : 1.02);

  if (isHoodie) {
    const backHoodGeo = track(buildBackHoodGeo());
    const hoodFlatMat = track(createFlat2DTorsoMaterial(cfg.collarColor, null, emissiveIntensity, flat2D));
    addOutlined3D(torsoGroup, backHoodGeo, hoodFlatMat, collarOutlineMat);
  }

  // Optional stylized 3D flat-2D backpack on back
  if (cfg.bag === "backpack") {
    const packMat = track(createFlat2DTorsoMaterial("#2a3245", null, emissiveIntensity, flat2D));
    const packGeo = track(
      createLoftGeometry(
        [
          { y: 0.56, rx: 0.135, rzFront: 0.02, rzBack: 0.088, zOff: -0.155, sq: 2.8 },
          { y: 0.68, rx: 0.152, rzFront: 0.02, rzBack: 0.105, zOff: -0.162, sq: 2.8 },
          { y: 0.92, rx: 0.146, rzFront: 0.02, rzBack: 0.098, zOff: -0.155, sq: 2.7 },
          { y: 1.02, rx: 0.112, rzFront: 0.02, rzBack: 0.068, zOff: -0.138, sq: 2.5 },
        ],
        24
      )
    );
    addOutlined3D(torsoGroup, packGeo, packMat, collarOutlineMat);
  }

  // --- 2. FOUR MODULAR 2D BÉZIER PART CARDS (EXACT SAME LEGS, ARMS/HANDS, HEAD+NECK!) ---
  const legsCard = track(createPartCard(600, 1000, emissiveIntensity, flat2D));
  const farArmCard = track(createPartCard(60, 920, emissiveIntensity, flat2D));
  const nearArmCard = track(createPartCard(60, 920, emissiveIntensity, flat2D));
  const headNeckCard = track(createPartCard(0, 480, emissiveIntensity, flat2D));

  // Legs pivot stays anchored to ground (y = 0); top of thighs tucks naturally inside 3D torso hem!
  const legsPivot = new THREE.Group();
  root.add(legsPivot);
  legsCard.mesh.position.set(0, legsCard.centerWorldY, 0);
  legsPivot.add(legsCard.mesh);

  // Head+Neck pivot sits RIGHT INSIDE the 3D collar opening (`y = NECK_PIVOT_Y`),
  // so the front 3D collar overlaps the neck base and the back 3D hood peeks behind!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, NECK_PIVOT_Y, 0);
  root.add(headPivot);
  headNeckCard.mesh.position.set(0, headNeckCard.centerWorldY - NECK_PIVOT_Y, 0);
  headPivot.add(headNeckCard.mesh);

  // Near & Far Arm pivots are ray-projected cleanly IN FRONT OF and BEHIND the 3D torso
  // so near arms NEVER clip into the 3D chest/belly and far arms are cleanly occluded by the 3D body!
  const farArmPivot = new THREE.Group();
  root.add(farArmPivot);
  farArmCard.mesh.position.set(0, farArmCard.centerWorldY, 0);
  farArmPivot.add(farArmCard.mesh);

  const nearArmPivot = new THREE.Group();
  root.add(nearArmPivot);
  nearArmCard.mesh.position.set(0, nearArmCard.centerWorldY, 0);
  nearArmPivot.add(nearArmCard.mesh);

  // Reusable scratch vectors (zero per-frame GC churn!)
  const tmpCam = new THREE.Vector3();
  const tmpLocalCam = new THREE.Vector3();

  const update: HybridChar3DRig["update"] = (
    opts,
    cameraPos,
    charWorldPos,
    charFacingYaw
  ) => {
    const cxW = charWorldPos ? charWorldPos[0] : root.position.x;
    const cyW = charWorldPos ? charWorldPos[1] : root.position.y;
    const czW = charWorldPos ? charWorldPos[2] : root.position.z;
    const facingYaw = charFacingYaw !== undefined ? charFacingYaw : root.rotation.y;

    if (Array.isArray(cameraPos)) {
      tmpCam.set(cameraPos[0], cameraPos[1], cameraPos[2]);
    } else {
      tmpCam.copy(cameraPos);
    }

    // Compute exact relative camera yaw, elevation & view parameters
    const auto = autoViewFromCamera([cxW, cyW, czW], facingYaw, [tmpCam.x, tmpCam.y, tmpCam.z], 1.72);

    // Camera position in character-local space (undo root translation & Y rotation)
    const dxW = tmpCam.x - cxW;
    const dyW = tmpCam.y - cyW;
    const dzW = tmpCam.z - czW;
    const cosY = Math.cos(-facingYaw);
    const sinY = Math.sin(-facingYaw);
    tmpLocalCam.set(dxW * cosY + dzW * sinY, dyW, -dxW * sinY + dzW * cosY);

    const localHoriz = Math.max(0.001, Math.hypot(tmpLocalCam.x, tmpLocalCam.z));
    const localBillboardYaw = Math.atan2(tmpLocalCam.x, tmpLocalCam.z);
    const dirToCamX = tmpLocalCam.x / localHoriz;
    const dirToCamZ = tmpLocalCam.z / localHoriz;

    const absRel = opts.cameraYaw !== undefined ? opts.cameraYaw : auto.cameraYaw;
    const effFacing = opts.facing ?? auto.facing;
    const effPitch = opts.cameraPitch !== undefined ? opts.cameraPitch : auto.cameraPitch;

    // --- Match 3D Torso kinematics 1:1 with `modernChar.ts` upper-body transform! ---
    const posture = opts.posture ?? (opts.seated ? "seated" : "standing");
    const walkPhase = opts.walkPhase ?? 0;
    const runAmt = posture === "standing" ? Math.max(0, Math.min(1, opts.runIntensity ?? 0)) : 0;
    const isMoving = walkPhase > 0 || runAmt > 0.01;
    const walkBob = isMoving && posture === "standing" ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 16 : 0;
    const runBob = runAmt > 0 ? Math.sin((walkPhase * 4 - 0.35) * Math.PI) * 22 + 12 : 0;
    const bobPx = walkBob * (1 - runAmt) + runBob * runAmt;

    const hasLive = opts.liveTime !== undefined;
    const lt = hasLive ? (opts.liveTime ?? 0) + (opts.liveSeed ?? 0) * 1.73 : 0;
    const effBreath = hasLive ? (opts.breath ?? 0) + Math.sin(lt * 1.75) * 0.18 : (opts.breath ?? 0);
    const breathScaleY = 1 + effBreath * 0.016;
    const breathScaleXZ = 1 + effBreath * 0.010;

    const bodyLean = opts.bodyLean ?? 0;
    const squash = opts.squash ?? 0;
    const kneeBend = opts.kneeBend ?? 0;
    const useGroundedIK = posture === "standing" && opts.armPose !== "climb_ladder";

    const hipShiftPx = useGroundedIK ? Math.sin(bodyLean) * 105 : 0;
    const crouchSinkPx = useGroundedIK
      ? Math.max(0, -squash) * 65 + Math.max(0, kneeBend) * 26 + Math.abs(bodyLean) * 12
      : 0;
    const stretchRisePx = useGroundedIK ? Math.max(0, squash) * 10 : 0;
    const kneelDropPx = posture === "kneeling" ? 132 : 0;
    const seatDropPx = posture === "seated" ? 44 : 0;

    // Move & lean the 3D torso along the exact screen-right axis of the billboarded 2D rig!
    // (In 2D canvas, +X points along `screenRight = (dirToCamZ, 0, -dirToCamX)` when facing = 1,
    //  or flipped when facing = -1!)
    const sRightX = dirToCamZ * effFacing;
    const sRightZ = -dirToCamX * effFacing;
    const shiftWorld = hipShiftPx * PX;
    const dropWorld = (crouchSinkPx - stretchRisePx - bobPx + kneelDropPx * 0.72 + seatDropPx) * PX;

    torsoPivot.position.set(sRightX * shiftWorld, PELVIS_Y - dropWorld, sRightZ * shiftWorld);
    // Align lean axis cleanly perpendicular to the view plane so 3D torso lean matches 2D arms & head!
    const leanAxis = new THREE.Vector3(dirToCamX, 0, dirToCamZ).normalize();
    torsoPivot.quaternion.setFromAxisAngle(leanAxis, -bodyLean * effFacing);
    torsoPivot.scale.set(
      (1 - squash * 0.35) * breathScaleXZ,
      (1 + squash * 0.75) * breathScaleY,
      (1 - squash * 0.35) * breathScaleXZ
    );

    // Subtle organic 3D torso twist during walking/running!
    const walkTwist = isMoving ? Math.sin(walkPhase * Math.PI * 2) * (0.09 + runAmt * 0.08) : 0;
    torsoGroup.rotation.y = walkTwist;

    // --- Compute exact 3D shoulder projection for pixel-locked 2D arms across 360°! ---
    // At shoulder height (`y = 1.04`), torso half-width is ~0.186 m -> ~97 px.
    // Projected horizontal shoulder half-span = `95 * |cos(absRel)|` (clamped gently at profile so sleeves anchor cleanly!)
    const cosRel = Math.abs(Math.cos(absRel));
    const shoulderSpanOverride = Math.round(10 + cosRel * 84);

    // Shared 2D draw options (skipPitchLayoutShift = true so 2D parts stay locked to true 3D torso sockets!)
    const basePartOpts: DrawCharOpts = {
      ...opts,
      view: opts.view ?? auto.view,
      facing: effFacing,
      cameraYaw: absRel,
      cameraPitch: effPitch,
      skipPitchLayoutShift: true,
      shoulderSpanOverride,
    };

    // --- 1. LEGS CARD (centered at y = 0, tops tucked inside 3D torso hem!) ---
    legsPivot.position.set(0, 0, posture === "seated" ? 0.16 * dirToCamZ : 0);
    if (posture === "seated") {
      legsPivot.position.x = 0.16 * dirToCamX;
    }
    legsPivot.rotation.set(0, localBillboardYaw, 0);
    legsCard.draw(cfg, { ...basePartOpts, partMask: "legs" });

    // --- 2. HEAD + NECK CARD (centered INSIDE 3D collar ring at NECK_PIVOT_Y!) ---
    // Subtle pitch toward steep elevated cameras around the neck pivot keeps head un-squished
    // while keeping neck base tucked cleanly inside the 3D collar!
    const elev = Math.atan2(tmpLocalCam.y - 1.05, localHoriz);
    const headPitchX = -elev * 0.20;
    headPivot.position.set(0, NECK_PIVOT_Y + Math.max(0, effPitch) * 0.022, 0);
    headPivot.rotation.set(0, localBillboardYaw, 0, "YXZ");
    headPivot.rotation.x = headPitchX;
    // Compensate vertical center if legs/body bobbed or crouched (already drawn inside headNeckCard via basePartOpts!)
    headNeckCard.draw(cfg, { ...basePartOpts, partMask: "head_neck" });

    // --- 3. RAY-LOCKED NEAR & FAR ARM CARDS (ZERO TORSO CLIPPING + ZERO PERSPECTIVE DRIFT!) ---
    // Push near arm +0.23 m toward camera (cleanly IN FRONT of 3D chest/belly/hem)
    // and far arm -0.23 m away from camera (cleanly BEHIND 3D torso so 3D body occludes far shoulder!)
    // while scaling each card along the exact camera ray so screen alignment stays 100% pixel-exact!
    const armAnchorY = 0.90;
    const rayDx = tmpLocalCam.x;
    const rayDy = tmpLocalCam.y - armAnchorY;
    const rayDz = tmpLocalCam.z;
    const camDist = Math.max(0.75, Math.hypot(rayDx, rayDy, rayDz));
    const ux = rayDx / camDist;
    const uy = rayDy / camDist;
    const uz = rayDz / camDist;

    const pushDist = Math.min(0.24, camDist * 0.22);
    const nearScale = (camDist - pushDist) / camDist;
    const farScale = (camDist + pushDist) / camDist;

    // Position pivot at `anchor + u * push`, shift mesh relative to anchor so scale centers on `armAnchorY`!
    nearArmPivot.position.set(ux * pushDist, armAnchorY + uy * pushDist, uz * pushDist);
    nearArmPivot.rotation.set(0, localBillboardYaw, 0);
    nearArmPivot.scale.setScalar(nearScale);
    nearArmCard.mesh.position.set(0, nearArmCard.centerWorldY - armAnchorY, 0);
    nearArmCard.draw(cfg, { ...basePartOpts, partMask: "near_arm" });

    farArmPivot.position.set(-ux * pushDist, armAnchorY - uy * pushDist, -uz * pushDist);
    farArmPivot.rotation.set(0, localBillboardYaw, 0);
    farArmPivot.scale.setScalar(farScale);
    farArmCard.mesh.position.set(0, farArmCard.centerWorldY - armAnchorY, 0);
    farArmCard.draw(cfg, { ...basePartOpts, partMask: "far_arm" });
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { root, torsoGroup, cfg, update, dispose };
}
