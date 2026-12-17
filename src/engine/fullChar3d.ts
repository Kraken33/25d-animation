import * as THREE from "three";
import { NOINK } from "./ink";
import { applyKlausCharShader, KLAUS_UNIFORMS } from "./klausShade";
import { autoViewFromCamera } from "./liveChar";
import {
  CHAR_INK,
  drawModernChar,
  drawModernHeadWrapTexture,
  type DrawCharOpts,
  type ModernCharConfig,
} from "./modernChar";
import { createContactShadowTexture } from "./pbrTextures";

/**
 * Full 3D Flat-2D-Look Cartoon Character Rig (Ricks Clips × Klaus HD-2D × Original Cast)
 * ======================================================================================
 * EVERY body part (head, neck, ears, hair crown, torso, collar/hood, tapered sleeves,
 * sculpted hands with thumbs, tapered 2-bone IK legs, and wedge sneakers) is TRUE 3D
 * geometry shaded to look 100% like crisp hand-drawn 2D cartoon illustration:
 *   - Flat-2D Klaus-matched cel shader (`uFlat2DStrength = 0.94` + crisp cel crescent + floor bounce + indigo shadows)
 *   - Welded smooth-normal inverted-hull outer ink outline (`#1d1126`) matching 2D `OUTER_INK`
 *   - High-res 2D vector CanvasTextures wrapped directly onto the 3D head (live animated eyes/brows/nose/mouth
 *     + zigzag bangs + sideburns + back hair), torso (pocket/zipper/drawstrings/crossbody/badge), sleeves (cuff/wristband),
 *     and sneakers (sole stripe + laces)
 *   - True 3D 2-Bone Analytical Knee IK keeping feet glued flat to `y = 0` while walking, crouching, or sitting
 *   - Works from EVERY camera angle (360° orbit, top-down, low-angle, CCTV, mirrors) with zero billboarding!
 */

const PX = 0.00192;
const SOLE_Y_PX = 960;
const ORIG_NECK_Y_2D = (SOLE_Y_PX - 358) * PX; // 1.15584 m (reference neck Y in 2D modernChar canvas)
const TORSO_TOP_Y = 1.080; // Compact Ricks-Clips proportions (~0.53 m torso : ~0.53 m legs : ~0.39 m head!)
const NECK_PIVOT_Y = 1.076; // Exact ~1.6 cm visible neck cleanly above closed collar top across ALL camera angles!
const PELVIS_Y = 0.560;
const HEAD_CARD_SUPERSAMPLE = 3; // 3× razor-sharp vector anti-aliasing on tight close-ups!

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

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

// ============================================================================
// 1. WELDED SMOOTH-NORMAL INVERTED-HULL CARTOON INK OUTLINE
// ============================================================================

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
 * Shrinks a mesh's fill geometry strictly INWARD along welded smooth normals by `insetWidth`,
 * preserving original surface normals for smooth shading while letting a paired `BackSide` ink shell
 * create a centered cartoon outline (`inset + outset = OUTER_INK * PX`) with ZERO outward bloat!
 */
function buildInsetFillGeometry(src: THREE.BufferGeometry, insetWidth: number): THREE.BufferGeometry {
  const geo = src.clone();
  if (insetWidth <= 0) return geo;
  const smooth = buildSmoothOutlineGeometry(src);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const sNorm = smooth.getAttribute("normal") as THREE.BufferAttribute;
  if (!pos || !sNorm) {
    smooth.dispose();
    return geo;
  }
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) - sNorm.getX(i) * insetWidth,
      pos.getY(i) - sNorm.getY(i) * insetWidth,
      pos.getZ(i) - sNorm.getZ(i) * insetWidth
    );
  }
  pos.needsUpdate = true;
  smooth.dispose();
  return geo;
}

function createSolidInkMat(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    depthWrite: true,
    uniforms: {
      uColor: { value: new THREE.Color(CHAR_INK) },
    },
    vertexShader: /* glsl */ `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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

function createCartoonOutlineMat(width = 0.0124): THREE.ShaderMaterial {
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
// 2. FLAT-2D-LOOK KLAUS-MATCHED 3D CARTOON MATERIAL
// ============================================================================

const FLAT2D_FRAG_DECL = /* glsl */ `
#include <common>
uniform vec3 uCharBounceCol;
uniform float uCharBounceAmt;
uniform vec3 uCharRimCol;
uniform float uCharRimAmt;
uniform vec3 uCharShadowTint;
uniform float uCharShadowAmt;
uniform float uFlat2DStrength;
uniform float uCelStepAmt;
uniform float uBounceScale;
uniform float uInnerInkThresh;
uniform float uInnerInkWorldPx;
uniform vec3 uInkColor;
`;

const FLAT2D_NORMAL_OVERRIDE = /* glsl */ `
#include <normal_fragment_maps>
vec3 trueViewN = normalize( normal );
normal = normalize( mix( trueViewN, vec3( 0.0, 0.0, 1.0 ), uFlat2DStrength ) );
`;

const FLAT2D_OPAQUE_INJECT = /* glsl */ `
{
  float inkMask = smoothstep( 0.03, 0.14, dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) );

  // 1. Soft velvety directional shade crescent on shadow side (matching spherical face dome!)
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 kDir = normalize( directionalLights[ 0 ].direction );
    float frontLight = smoothstep( -0.10, 0.35, kDir.z );
    float ndl = dot( trueViewN, kDir );
    float celShadow = 1.0 - smoothstep( -0.38, 0.18, ndl );
    outgoingLight *= mix( vec3( 1.0 ), vec3( 0.87, 0.87, 0.925 ), celShadow * uCelStepAmt * frontLight * inkMask );
  }
  #endif

  // 2. Klaus Floor Bounce Light (optional per-part scaling so torso/legs catch warm ground glow while head stays clean)
  #ifdef USE_MAP
  float bounceMask = pow( clamp( 1.0 - vMapUv.y, 0.0, 1.0 ), 1.75 );
  #else
  float bounceMask = 0.0;
  #endif
  outgoingLight += diffuseColor.rgb * uCharBounceCol * bounceMask * uCharBounceAmt * uBounceScale * inkMask;

  // 3. Subtle Fresnel Edge Rim Wrap matching Klaus 2D aesthetic
  float rimFactor = smoothstep( 0.64, 0.94, 1.0 - clamp( abs( trueViewN.z ), 0.0, 1.0 ) );
  outgoingLight += uCharRimCol * rimFactor * uCharRimAmt * 0.20 * inkMask;

  // 4. Deep Indigo-Violet Colored Shadows (zero muddy black!)
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) );
  float shadowZone = 1.0 - smoothstep( 0.04, 0.44, directLuma );
  vec3 screenedShadow = 1.0 - ( 1.0 - outgoingLight ) * ( 1.0 - uCharShadowTint * 0.24 );
  outgoingLight = mix( outgoingLight, screenedShadow, shadowZone * uCharShadowAmt * inkMask );

  // 5. Front-Face Cartoon Contour Ink:
  //    Curvature-normalized screen-space fwidth(nz^2) inner outline (strictly inside shape, radius-independent!)
  if ( uInnerInkWorldPx > 0.01 ) {
    float nz = clamp( abs( trueViewN.z ), 0.0, 1.0 );
    float u = nz * nz;
    float gradU = clamp( length( vec2( dFdx( u ), dFdy( u ) ) ), 0.0008, 0.22 );
    float distPx = u / gradU;
    float viewDist = max( length( vViewPosition ), 0.75 );
    float targetPx = clamp( uInnerInkWorldPx / viewDist, 5.5, 24.0 );
    float edgeInk = 1.0 - smoothstep( targetPx - 1.25, targetPx + 0.95, distPx );
    edgeInk = max( edgeInk, 1.0 - smoothstep( 0.06, 0.16, nz ) );
    outgoingLight = mix( outgoingLight, uInkColor, edgeInk );
  } else if ( uInnerInkThresh > 0.01 ) {
    float edgeInk = smoothstep( uInnerInkThresh + 0.045, uInnerInkThresh - 0.045, abs( trueViewN.z ) );
    outgoingLight = mix( outgoingLight, uInkColor, edgeInk );
  }
}
#include <opaque_fragment>
`;

function createFlat2DMaterial(
  color: string,
  map: THREE.Texture | null,
  opts: {
    emissiveIntensity?: number;
    flat2D?: boolean;
    celStepAmt?: number;
    bounceScale?: number;
    innerInkThresh?: number;
    innerInkWorldPx?: number;
  } = {}
): THREE.MeshStandardMaterial {
  const {
    emissiveIntensity = 0.08,
    flat2D = false,
    celStepAmt = flat2D ? 0.14 : 0.22,
    bounceScale = 0.65,
    innerInkThresh = 0.0,
    innerInkWorldPx = 0.0,
  } = opts;

  const effEmissive = flat2D
    ? emissiveIntensity < 0.08
      ? emissiveIntensity * 2.8
      : Math.max(emissiveIntensity, 0.42)
    : emissiveIntensity;
  const mat = new THREE.MeshStandardMaterial({
    color: map ? new THREE.Color("#ffffff") : new THREE.Color(color),
    map: map ?? null,
    emissiveMap: map ?? null,
    emissive: map ? new THREE.Color("#ffffff") : new THREE.Color(color),
    emissiveIntensity: effEmissive,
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
      uFlat2DStrength: { value: flat2D ? 0.90 : 0.82 },
      uCelStepAmt: { value: celStepAmt },
      uBounceScale: { value: bounceScale },
      uInnerInkThresh: { value: innerInkThresh },
      uInnerInkWorldPx: { value: innerInkWorldPx },
      uInkColor: { value: new THREE.Color(CHAR_INK) },
    });
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", FLAT2D_FRAG_DECL)
      .replace("#include <normal_fragment_maps>", FLAT2D_NORMAL_OVERRIDE)
      .replace("#include <opaque_fragment>", FLAT2D_OPAQUE_INJECT);
  };
  mat.customProgramCacheKey = () =>
    `full3d_flat2d_${flat2D ? "f" : "k"}_${Math.round(celStepAmt * 100)}_${Math.round(bounceScale * 100)}_${Math.round(innerInkThresh * 100)}_${Math.round(innerInkWorldPx * 10)}`;
  mat.needsUpdate = true;
  return mat;
}

// ============================================================================
// 2B. SPHERICAL 3D DOME FACE SHADER FOR 2D HEAD CARD (KLAUS × RICKS CLIPS!)
// ============================================================================

const FACE_DOME_DECL = /* glsl */ `
#include <common>
uniform vec3 uCharBounceCol;
uniform float uCharBounceAmt;
uniform vec3 uCharRimCol;
uniform float uCharRimAmt;
uniform vec3 uCharShadowTint;
uniform float uCharShadowAmt;
uniform float uFaceDomeAmt;
uniform float uFaceRimScale;
`;

const FACE_DOME_NORMAL_INJECT = /* glsl */ `
#include <normal_fragment_maps>
float faceDomeZ = 1.0;
vec3 faceDomeN = normal;
#ifdef USE_MAP
{
  // Head center in 600x480 head card UV space is (0.50, 0.517), radii ~(0.185, 0.235)
  vec2 hd = ( vMapUv - vec2( 0.50, 0.517 ) ) / vec2( 0.185, 0.235 );
  float r2 = dot( hd, hd );
  vec2 cl = r2 > 1.0 ? normalize( hd ) * 0.94 : hd;
  faceDomeZ = sqrt( max( 0.18, 1.0 - dot( cl, cl ) ) );
  faceDomeN = normalize( vec3( cl.x * 0.65, cl.y * 0.57, faceDomeZ ) );
  normal = normalize( mix( normal, faceDomeN, uFaceDomeAmt ) );
}
#endif
`;

const FACE_DOME_OPAQUE_INJECT = /* glsl */ `
#ifdef USE_MAP
{
  // Protect crisp dark cartoon outlines, eyes, brows & mouth from washing out!
  float inkMask = smoothstep( 0.03, 0.15, dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ) );

  // 1. Soft warm subsurface terminator + directional rim along the curved 3D cheek dome
  float rimAlign = 0.55;
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 kDir = normalize( directionalLights[ 0 ].direction );
    float ndl = dot( faceDomeN, kDir );
    // Warm peachy subsurface boost across the lit-to-shadow terminator roll
    float term = smoothstep( -0.15, 0.35, ndl ) * ( 1.0 - smoothstep( 0.35, 0.85, ndl ) );
    outgoingLight += diffuseColor.rgb * vec3( 0.18, 0.075, 0.032 ) * term * uFaceDomeAmt * inkMask;
    rimAlign = clamp( dot( normalize( faceDomeN.xy + vec2( 1e-4 ) ), normalize( kDir.xy + vec2( 1e-4 ) ) ) * 0.5 + 0.55, 0.20, 1.0 );
  }
  #endif

  // 2. Subtle bottom chin bounce light (catches floor / desk / screen glow softly!)
  float chinBounce = pow( clamp( ( 0.56 - vMapUv.y ) / 0.34, 0.0, 1.0 ), 1.8 );
  outgoingLight += diffuseColor.rgb * uCharBounceCol * chinBounce * uCharBounceAmt * 0.28 * inkMask;

  // 3. Soft spherical Fresnel Rim Light kissing the lit cheek & temple contour
  float rimFactor = smoothstep( 0.39, 0.87, 1.0 - faceDomeZ );
  outgoingLight += uCharRimCol * rimFactor * rimAlign * uCharRimAmt * uFaceRimScale * inkMask;

  // 4. Deep Indigo-Violet Colored Shadows on shaded cheek/jaw (zero muddy grey!)
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) );
  float shadowZone = 1.0 - smoothstep( 0.06, 0.48, directLuma );
  vec3 screenedShadow = 1.0 - ( 1.0 - outgoingLight ) * ( 1.0 - uCharShadowTint * 0.21 );
  outgoingLight = mix( outgoingLight, screenedShadow, shadowZone * uCharShadowAmt * 0.70 * inkMask );
}
#endif
#include <opaque_fragment>
`;

function applyKlausFaceDomeShader(
  mat: THREE.MeshStandardMaterial,
  flat2D: boolean
): THREE.MeshStandardMaterial {
  mat.alphaTest = 0.45;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uCharBounceCol: KLAUS_UNIFORMS.uCharBounceCol,
      uCharBounceAmt: KLAUS_UNIFORMS.uCharBounceAmt,
      uCharRimCol: KLAUS_UNIFORMS.uCharRimCol,
      uCharRimAmt: KLAUS_UNIFORMS.uCharRimAmt,
      uCharShadowTint: KLAUS_UNIFORMS.uCharShadowTint,
      uCharShadowAmt: KLAUS_UNIFORMS.uCharShadowAmt,
      uFaceDomeAmt: { value: flat2D ? 0.43 : 0.62 },
      uFaceRimScale: { value: flat2D ? 0.14 : 0.24 },
    });
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", FACE_DOME_DECL)
      .replace("#include <normal_fragment_maps>", FACE_DOME_NORMAL_INJECT)
      .replace("#include <opaque_fragment>", FACE_DOME_OPAQUE_INJECT);
  };
  mat.customProgramCacheKey = () => `klaus_face_dome_v1_${flat2D ? "f" : "k"}`;
  mat.needsUpdate = true;
  return mat;
}

// ============================================================================
// 3. SMOOTH CATMULL-ROM LOFT BUILDERS (TORSO, COLLAR, HOOD, HEAD, HAIR CROWN)
// ============================================================================

type LoftRing = {
  y: number;
  rx: number;
  rzFront: number;
  rzBack: number;
  zOff?: number;
  sq?: number;
};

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
    for (let k = 0; k < subdivPerSpan; k++) {
      const t = k / subdivPerSpan;
      out.push({
        y: sample(r0.y, r1.y, r2.y, r3.y, t),
        rx: Math.max(0.008, sample(r0.rx, r1.rx, r2.rx, r3.rx, t)),
        rzFront: Math.max(0.008, sample(r0.rzFront, r1.rzFront, r2.rzFront, r3.rzFront, t)),
        rzBack: Math.max(0.008, sample(r0.rzBack, r1.rzBack, r2.rzBack, r3.rzBack, t)),
        zOff: sample(r0.zOff ?? 0, r1.zOff ?? 0, r2.zOff ?? 0, r3.zOff ?? 0, t),
        sq: sample(r0.sq ?? 2.35, r1.sq ?? 2.35, r2.sq ?? 2.35, r3.sq ?? 2.35, t),
      });
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

function createLoftGeometry(rings: LoftRing[], radialSegs = 44): THREE.BufferGeometry {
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
      // u increasing goes viewer-left (-X) -> front (+Z) -> viewer-right (+X)!
      const theta = (u - 0.5) * Math.PI * 2 + Math.PI * 0.5;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);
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
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const botCenter = positions.length / 3;
  positions.push(0, rings[0].y, rings[0].zOff ?? 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(botCenter, s + 1, s);
  }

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
  // Weld UV seam (s = 0 & s = radialSegs) for continuous torso normals!
  const nAttr = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < nRings; i++) {
    const i0 = i * stride;
    const i1 = i * stride + radialSegs;
    const nx = nAttr.getX(i0) + nAttr.getX(i1);
    const ny = nAttr.getY(i0) + nAttr.getY(i1);
    const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
    const nl = Math.hypot(nx, ny, nz) || 1;
    nAttr.setXYZ(i0, nx / nl, ny / nl, nz / nl);
    nAttr.setXYZ(i1, nx / nl, ny / nl, nz / nl);
  }
  nAttr.needsUpdate = true;
  return geo;
}

function buildTorsoLoftGeo(outfitStyle: ModernCharConfig["outfitStyle"]): THREE.BufferGeometry {
  if (outfitStyle === "dress") {
    return createLoftGeometry(
      subdivideLoftRings([
        { y: 0.485, rx: 0.200, rzFront: 0.144, rzBack: 0.136, zOff: 0.0, sq: 2.30 },
        { y: 0.530, rx: 0.218, rzFront: 0.156, rzBack: 0.146, zOff: 0.0, sq: 2.30 },
        { y: 0.710, rx: 0.188, rzFront: 0.136, rzBack: 0.124, zOff: 0.004, sq: 2.30 },
        { y: 0.900, rx: 0.162, rzFront: 0.116, rzBack: 0.104, zOff: 0.004, sq: 2.28 },
        { y: 1.015, rx: 0.138, rzFront: 0.098, rzBack: 0.090, zOff: 0.0, sq: 2.22 },
        { y: 1.058, rx: 0.086, rzFront: 0.072, rzBack: 0.072, zOff: 0.0, sq: 2.15 },
      ], 3),
      48
    );
  }

  if (outfitStyle === "lab_coat" || outfitStyle === "commander" || outfitStyle === "guard") {
    return createLoftGeometry(
      subdivideLoftRings([
        { y: 0.505, rx: 0.168, rzFront: 0.114, rzBack: 0.108, zOff: 0.0, sq: 2.45 },
        { y: 0.545, rx: 0.194, rzFront: 0.132, rzBack: 0.120, zOff: 0.003, sq: 2.45 },
        { y: 0.710, rx: 0.190, rzFront: 0.132, rzBack: 0.116, zOff: 0.007, sq: 2.42 },
        { y: 0.895, rx: 0.174, rzFront: 0.122, rzBack: 0.104, zOff: 0.006, sq: 2.35 },
        { y: 1.015, rx: 0.142, rzFront: 0.100, rzBack: 0.090, zOff: 0.002, sq: 2.25 },
        { y: 1.058, rx: 0.088, rzFront: 0.074, rzBack: 0.074, zOff: 0.0, sq: 2.15 },
      ], 3),
      48
    );
  }

  return createLoftGeometry(
    subdivideLoftRings([
      { y: 0.530, rx: 0.148, rzFront: 0.104, rzBack: 0.096, zOff: 0.002, sq: 2.35 },
      { y: 0.564, rx: 0.186, rzFront: 0.132, rzBack: 0.118, zOff: 0.004, sq: 2.40 },
      { y: 0.635, rx: 0.198, rzFront: 0.142, rzBack: 0.124, zOff: 0.007, sq: 2.40 },
      { y: 0.775, rx: 0.192, rzFront: 0.140, rzBack: 0.120, zOff: 0.009, sq: 2.38 },
      { y: 0.925, rx: 0.174, rzFront: 0.126, rzBack: 0.108, zOff: 0.006, sq: 2.32 },
      { y: 1.015, rx: 0.142, rzFront: 0.102, rzBack: 0.092, zOff: 0.002, sq: 2.24 },
      { y: 1.058, rx: 0.088, rzFront: 0.074, rzBack: 0.074, zOff: 0.0, sq: 2.15 },
    ], 3),
    48
  );
}

function buildSnugCollarGeo(isHoodie: boolean): THREE.BufferGeometry {
  // Watertight closed rounded-rectangle collar band hugging tightly around the neck!
  // Zero hollow donut hole -> high-angle cameras NEVER look down into a pit or expose extra neck length!
  if (isHoodie) {
    return createLoftGeometry(
      subdivideLoftRings(
        [
          { y: 1.040, rx: 0.106, rzFront: 0.080, rzBack: 0.078, zOff: 0.002, sq: 2.9 },
          { y: 1.056, rx: 0.120, rzFront: 0.090, rzBack: 0.088, zOff: 0.002, sq: 3.1 },
          { y: 1.084, rx: 0.120, rzFront: 0.090, rzBack: 0.088, zOff: 0.002, sq: 3.1 },
          { y: 1.102, rx: 0.108, rzFront: 0.080, rzBack: 0.078, zOff: 0.001, sq: 3.0 },
          { y: 1.108, rx: 0.062, rzFront: 0.048, rzBack: 0.048, zOff: 0.000, sq: 2.6 },
        ],
        2
      ),
      36
    );
  }
  return createLoftGeometry(
    subdivideLoftRings(
      [
        { y: 1.044, rx: 0.092, rzFront: 0.072, rzBack: 0.070, zOff: 0.001, sq: 2.9 },
        { y: 1.058, rx: 0.100, rzFront: 0.078, rzBack: 0.076, zOff: 0.001, sq: 3.1 },
        { y: 1.084, rx: 0.100, rzFront: 0.078, rzBack: 0.076, zOff: 0.001, sq: 3.1 },
        { y: 1.100, rx: 0.090, rzFront: 0.070, rzBack: 0.068, zOff: 0.000, sq: 3.0 },
        { y: 1.105, rx: 0.056, rzFront: 0.044, rzBack: 0.044, zOff: 0.000, sq: 2.6 },
      ],
      2
    ),
    36
  );
}

function buildBackHoodGeo(): THREE.BufferGeometry {
  return createLoftGeometry(
    subdivideLoftRings([
      { y: 0.895, rx: 0.064, rzFront: 0.014, rzBack: 0.038, zOff: -0.094, sq: 2.15 },
      { y: 0.940, rx: 0.118, rzFront: 0.024, rzBack: 0.074, zOff: -0.108, sq: 2.20 },
      { y: 1.010, rx: 0.142, rzFront: 0.034, rzBack: 0.094, zOff: -0.114, sq: 2.18 },
      { y: 1.080, rx: 0.134, rzFront: 0.034, rzBack: 0.090, zOff: -0.106, sq: 2.12 },
      { y: 1.128, rx: 0.100, rzFront: 0.024, rzBack: 0.066, zOff: -0.090, sq: 2.08 },
      { y: 1.150, rx: 0.050, rzFront: 0.016, rzBack: 0.030, zOff: -0.074, sq: 2.02 },
    ], 3),
    36
  );
}

/**
 * Stylized asymmetric cartoon head loft matching 2D Lukas proportions (`y = 0` chin -> `y = 0.376` crown):
 * Slightly fuller soft-squared jaw (`sq = 2.30`) tapering cleanly into a compact rounded cranium (`sq = 2.04`)!
 */
function buildCartoonHeadGeo(): THREE.BufferGeometry {
  return createLoftGeometry(
    subdivideLoftRings([
      { y: 0.000, rx: 0.068, rzFront: 0.066, rzBack: 0.058, zOff: 0.008, sq: 2.20 },
      { y: 0.036, rx: 0.142, rzFront: 0.138, rzBack: 0.126, zOff: 0.006, sq: 2.30 },
      { y: 0.112, rx: 0.184, rzFront: 0.174, rzBack: 0.168, zOff: 0.003, sq: 2.28 },
      { y: 0.205, rx: 0.194, rzFront: 0.178, rzBack: 0.180, zOff: 0.000, sq: 2.18 },
      { y: 0.296, rx: 0.174, rzFront: 0.160, rzBack: 0.170, zOff: -0.004, sq: 2.08 },
      { y: 0.354, rx: 0.112, rzFront: 0.104, rzBack: 0.114, zOff: -0.006, sq: 2.02 },
      { y: 0.376, rx: 0.044, rzFront: 0.042, rzBack: 0.046, zOff: -0.006, sq: 2.00 },
    ], 3),
    48
  );
}

/**
 * Single watertight sculpted 3D hair crown shell (ONE smooth closed manifold — ZERO intersecting seams!)
 * Hugs the skull cleanly (compact height matching 2D Lukas!) with crisp sculpted asymmetric hair spikes!
 */
function buildSculptedHairCrownGeo(hairStyle: ModernCharConfig["hairStyle"]): THREE.BufferGeometry {
  const segU = 72;
  const segV = 30;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const isBeanie = hairStyle === "beanie";
  const isSidePart = hairStyle === "side_part" || hairStyle === "scientist_part";
  const isSmooth = hairStyle === "bob" || hairStyle === "long_hair" || hairStyle === "bun";

  // Crisp narrow swept cartoon hair spikes (reads like 2D Lukas's 4 asymmetric crown tufts — NEVER a tall puffball!)
  const spikes: Array<{ phi: number; vCenter: number; wPhi: number; wV: number; ampY: number; ampR: number; leanX: number; leanZ: number }> =
    isBeanie
      ? []
      : isSmooth
        ? [{ phi: Math.PI, vCenter: 0.45, wPhi: 1.2, wV: 0.35, ampY: 0.010, ampR: 0.014, leanX: 0, leanZ: 0 }]
        : isSidePart
          ? [
              { phi: -0.55, vCenter: 0.72, wPhi: 0.34, wV: 0.24, ampY: 0.042, ampR: 0.018, leanX: -0.022, leanZ: 0.010 },
              { phi: 0.25, vCenter: 0.80, wPhi: 0.32, wV: 0.22, ampY: 0.032, ampR: 0.014, leanX: -0.016, leanZ: 0.006 },
            ]
          : [
              // 4 distinct crisp swept cartoon tufts breaking the top/back silhouette cleanly!
              { phi: -1.18, vCenter: 0.62, wPhi: 0.28, wV: 0.24, ampY: 0.048, ampR: 0.022, leanX: -0.026, leanZ: 0.006 },
              { phi: -0.42, vCenter: 0.76, wPhi: 0.28, wV: 0.22, ampY: 0.056, ampR: 0.018, leanX: -0.022, leanZ: 0.012 },
              { phi: 0.42, vCenter: 0.74, wPhi: 0.28, wV: 0.22, ampY: 0.052, ampR: 0.018, leanX: -0.014, leanZ: 0.010 },
              { phi: 1.22, vCenter: 0.60, wPhi: 0.28, wV: 0.24, ampY: 0.044, ampR: 0.020, leanX: 0.016, leanZ: 0.002 },
              { phi: 2.35, vCenter: 0.56, wPhi: 0.32, wV: 0.24, ampY: 0.042, ampR: 0.024, leanX: 0.012, leanZ: -0.018 },
              { phi: -2.35, vCenter: 0.56, wPhi: 0.32, wV: 0.24, ampY: 0.040, ampR: 0.024, leanX: -0.012, leanZ: -0.018 },
            ];

  const wrapAngle = (a: number) => {
    let d = a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const elev = v * (Math.PI * 0.5);
    const cosE = Math.cos(elev);
    const sinE = Math.sin(elev);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const phi = (u - 0.5) * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const backFactor = Math.max(0, -cosP);
      // Base sits cleanly ABOVE the front zigzag hairline (`0.295`) and tucked INSIDE the head radius
      // so there is ZERO dark double-outline ridge across the forehead!
      const baseY = 0.298 - backFactor * 0.135;
      const topY = isBeanie ? 0.415 : 0.382;
      let y = baseY + (topY - baseY) * sinE;

      // Tuck v <= 0.16 front skirt deeply inside the skull so forehead bangs merge 100% seamlessly with ZERO seam line!
      const frontFade = Math.max(0, cosP);
      const skirtInset = v === 0 ? 0.72 : v < 0.16 ? 0.78 + (v / 0.16) * 0.22 * (1 - frontFade * 0.10) : 1.0;
      const capScale = v === 1 ? 0.01 : skirtInset;
      const baseRx = (isBeanie ? 0.194 : 0.186) * cosE * capScale;
      const baseRz = (isBeanie ? 0.182 : 0.172) * cosE * capScale;

      let x = sinP * baseRx;
      let z = cosP * baseRz - 0.008;

      if (v > 0.18) {
        const vFade = Math.min(1, (v - 0.18) / 0.20);
        for (const sp of spikes) {
          const dPhi = wrapAngle(phi - sp.phi) / sp.wPhi;
          const dV = (v - sp.vCenter) / sp.wV;
          const d2 = dPhi * dPhi + dV * dV;
          if (d2 < 1.8) {
            // Crisp conical-curved cartoon hair peak (sharper tip than wide Gaussian!)
            const w = Math.pow(Math.max(0, 1 - Math.sqrt(d2) / 1.34), 1.45) * vFade;
            y += sp.ampY * w;
            x += (sinP * sp.ampR + sp.leanX) * w;
            z += (cosP * sp.ampR + sp.leanZ) * w;
          }
        }
      }

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const botC = positions.length / 3;
  positions.push(0, 0.25, -0.01);
  uvs.push(0.5, 0);
  for (let iu = 0; iu < segU; iu++) {
    indices.push(botC, iu + 1, iu);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stylized rounded cartoon ear with subtle flat-2D C-curve crease on front face!
 */
function buildCartoonEarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.008, -0.028);
  shape.bezierCurveTo(0.032, -0.032, 0.042, 0.026, -0.002, 0.030);
  shape.bezierCurveTo(-0.014, 0.024, -0.014, -0.020, -0.008, -0.028);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.007,
    bevelThickness: 0.007,
  });
  geo.translate(0, 0, -0.007);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 4. TAPERED 2-SEGMENT ROUNDED-JOINT LIMB LOFT (CRISP ELBOWS & KNEES!)
// ============================================================================

const _tmpP = new THREE.Vector3();

/**
 * Builds a twist-free, sharp-mitered 2-segment 3D cartoon limb loft along `p0 -> p1 -> p2`
 * matching `drawArmNode` 1:1:
 *   - Smooth rounded shoulder/hip dome cap (`p0`)
 *   - STRAIGHT decisive upper segment -> RAZOR-SHARP mitered elbow/knee corner right at `p1`
 *     (exact geometric cylinder-intersection miter plane -> zero rounded rubber-hose sag, zero inner pinch!)
 *   - STRAIGHT tapered lower segment -> crisp cuffed wrist/ankle (`p2`)
 */
function buildTaperedLimbGeo(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  r0: number,
  r1: number,
  r2: number,
  radialSegs = 16
): THREE.BufferGeometry {
  const u1 = new THREE.Vector3().subVectors(p1, p0);
  const len1 = Math.max(1e-4, u1.length());
  u1.divideScalar(len1);

  const u2 = new THREE.Vector3().subVectors(p2, p1);
  const len2 = Math.max(1e-4, u2.length());
  u2.divideScalar(len2);

  // Bend plane basis: `bendAxis` perpendicular to (u1, u2), `bisectorT` along average limb flow
  const bendAxis = new THREE.Vector3().crossVectors(u1, u2);
  const hasBend = bendAxis.lengthSq() > 1e-5;
  if (hasBend) {
    bendAxis.normalize();
  } else {
    if (Math.abs(u1.y) < 0.92) bendAxis.set(0, 1, 0).cross(u1).normalize();
    else bendAxis.set(0, 0, 1).cross(u1).normalize();
  }

  const bisectorT = new THREE.Vector3().addVectors(u1, u2);
  if (bisectorT.lengthSq() < 1e-5) {
    bisectorT.copy(u1);
  } else {
    bisectorT.normalize();
  }

  // Exact miter scale at the sharp elbow plane (`1 / cos(halfAngle)` along the bend plane only!)
  const cosHalf = Math.max(0.58, Math.min(1.0, u1.dot(bisectorT)));
  const miterScale = Math.min(1.42, 1.0 / cosHalf);

  // Per-segment cross-section axes `(inPlane, outOfPlane)` aligned with `bendAxis` so every ring stays twist-free!
  const n1 = new THREE.Vector3().crossVectors(u1, bendAxis).normalize();
  const nMid = new THREE.Vector3().crossVectors(bisectorT, bendAxis).normalize();
  const n2 = new THREE.Vector3().crossVectors(u2, bendAxis).normalize();

  type RingSpec = {
    center: THREE.Vector3;
    axA: THREE.Vector3; // in bend plane
    axB: THREE.Vector3; // out of bend plane (`bendAxis`)
    radA: number;
    radB: number;
    v: number;
  };

  const rings: RingSpec[] = [];
  // True 10-ring exact mathematical hemisphere cap (zero kinks/facets under close-up fwidth outlines!)
  const domeSteps = 10;
  for (let k = domeSteps; k >= 1; k--) {
    const phi = (k / (domeSteps + 0.35)) * (Math.PI * 0.5);
    const dFrac = -Math.sin(phi);
    const rFrac = Math.cos(phi);
    rings.push({
      center: p0.clone().addScaledVector(u1, r0 * dFrac),
      axA: n1,
      axB: bendAxis,
      radA: r0 * rFrac,
      radB: r0 * rFrac,
      v: 0,
    });
  }
  // Straight upper arm (`p0` -> intermediate rings -> crisp elbow right at `p1`!)
  rings.push({ center: p0.clone(), axA: n1, axB: bendAxis, radA: r0, radB: r0, v: 0.0 });
  rings.push({
    center: new THREE.Vector3().lerpVectors(p0, p1, 0.45),
    axA: n1,
    axB: bendAxis,
    radA: r0 + (r1 - r0) * 0.45,
    radB: r0 + (r1 - r0) * 0.45,
    v: 0.225,
  });
  rings.push({
    center: new THREE.Vector3().lerpVectors(p0, p1, 0.86),
    axA: n1,
    axB: bendAxis,
    radA: r0 + (r1 - r0) * 0.86,
    radB: r0 + (r1 - r0) * 0.86,
    v: 0.43,
  });
  rings.push({
    center: new THREE.Vector3().lerpVectors(p0, p1, 0.94),
    axA: n1.clone().lerp(nMid, 0.45).normalize(),
    axB: bendAxis,
    radA: r1 * (1 + (miterScale - 1) * 0.45),
    radB: r1,
    v: 0.47,
  });
  // CRISP ELBOW RING AT `p1`
  rings.push({
    center: p1.clone(),
    axA: nMid,
    axB: bendAxis,
    radA: r1 * miterScale,
    radB: r1,
    v: 0.5,
  });
  // Straight tapered forearm (`p1` -> crisp wrist cuff `p2`!)
  rings.push({
    center: new THREE.Vector3().lerpVectors(p1, p2, 0.06),
    axA: n2.clone().lerp(nMid, 0.45).normalize(),
    axB: bendAxis,
    radA: r1 * (1 + (miterScale - 1) * 0.45),
    radB: r1,
    v: 0.53,
  });
  rings.push({
    center: new THREE.Vector3().lerpVectors(p1, p2, 0.16),
    axA: n2,
    axB: bendAxis,
    radA: r1 + (r2 - r1) * 0.16,
    radB: r1 + (r2 - r1) * 0.16,
    v: 0.58,
  });
  rings.push({
    center: new THREE.Vector3().lerpVectors(p1, p2, 0.55),
    axA: n2,
    axB: bendAxis,
    radA: r1 + (r2 - r1) * 0.55,
    radB: r1 + (r2 - r1) * 0.55,
    v: 0.775,
  });
  rings.push({ center: p2.clone(), axA: n2, axB: bendAxis, radA: r2, radB: r2, v: 1.0 });
  rings.push({
    center: p2.clone().addScaledVector(u2, r2 * 0.16),
    axA: n2,
    axB: bendAxis,
    radA: r2 * 0.76,
    radB: r2 * 0.76,
    v: 1.0,
  });

  const nRings = rings.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < nRings; i++) {
    const rg = rings[i];
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Note: cross(u_axis, axA) = +bendAxis -> `(axA * cos + axB * sin)` matches our CCW outward winding!
      _tmpP
        .copy(rg.center)
        .addScaledVector(rg.axA, ca * rg.radA)
        .addScaledVector(rg.axB, sa * rg.radB);
      positions.push(_tmpP.x, _tmpP.y, _tmpP.z);
      uvs.push(u, rg.v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < nRings - 1; i++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = i * stride + s;
      const b = a + 1;
      const c = (i + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Close start & end poles with matching outward-facing winding
  const startPole = positions.length / 3;
  const sp = p0.clone().addScaledVector(u1, -r0 * 1.0);
  positions.push(sp.x, sp.y, sp.z);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(startPole, s, s + 1);
  }

  const endPole = positions.length / 3;
  const ep = p2.clone().addScaledVector(u2, r2 * 0.24);
  positions.push(ep.x, ep.y, ep.z);
  uvs.push(0.5, 1);
  const lastStart = (nRings - 1) * stride;
  for (let s = 0; s < radialSegs; s++) {
    indices.push(endPole, lastStart + s + 1, lastStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Weld UV seam (s = 0 & s = radialSegs) and assign exact analytical sphere normals on the shoulder dome!
  const nAttr = geo.getAttribute("normal") as THREE.BufferAttribute;
  const pAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < nRings; i++) {
    const i0 = i * stride;
    const i1 = i * stride + radialSegs;
    const nx = nAttr.getX(i0) + nAttr.getX(i1);
    const ny = nAttr.getY(i0) + nAttr.getY(i1);
    const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
    const nl = Math.hypot(nx, ny, nz) || 1;
    nAttr.setXYZ(i0, nx / nl, ny / nl, nz / nl);
    nAttr.setXYZ(i1, nx / nl, ny / nl, nz / nl);
    if (i <= domeSteps) {
      for (let s = 0; s <= radialSegs; s++) {
        const idx = i * stride + s;
        const dx = pAttr.getX(idx) - p0.x;
        const dy = pAttr.getY(idx) - p0.y;
        const dz = pAttr.getZ(idx) - p0.z;
        const dl = Math.hypot(dx, dy, dz) || 1;
        nAttr.setXYZ(idx, dx / dl, dy / dl, dz / dl);
      }
    }
  }
  nAttr.setXYZ(startPole, -u1.x, -u1.y, -u1.z);
  nAttr.needsUpdate = true;
  return geo;
}

/**
 * Exact 1:1 3D extrusion of `drawArmNode`'s iconic 2D Bézier cartoon hand (`modernChar.ts` lines 1359–1365 * PX):
 * Local +Y points away from wrist toward fingertips; compact cute tucked thumb sits on the inward side (`-side * X`)!
 */
function buildCartoonHandGeo(side: -1 | 1): THREE.BufferGeometry {
  // Exact 2D `drawArmNode` hand coordinates mapped cleanly:
  //   2D +X (along forearm) -> 3D +Y, 2D +Y (thumb side) -> 3D (-side * X) so thumbs ALWAYS point inward toward torso!
  const tDir = -side;
  const shape = new THREE.Shape();
  shape.moveTo(-9 * PX * tDir, -4 * PX);
  shape.lineTo(-8 * PX * tDir, 20 * PX);
  shape.bezierCurveTo(-5 * PX * tDir, 30 * PX, 8 * PX * tDir, 30 * PX, 11 * PX * tDir, 20 * PX);
  shape.lineTo(11 * PX * tDir, 9 * PX);
  shape.bezierCurveTo(18 * PX * tDir, 8 * PX, 18 * PX * tDir, 0 * PX, 12 * PX * tDir, -3 * PX);
  shape.lineTo(8 * PX * tDir, -4 * PX);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.0085,
    bevelThickness: 0.0080,
  });
  geo.translate(0, 0, -0.007);
  geo.computeVertexNormals();
  // Smoothly pillow hand normals toward radial dome so inside-of-shape fwidth ink wraps cleanly around palm & thumb!
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const tmp = new THREE.Vector3();
  const rad = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i) - 0.022;
    const pz = pos.getZ(i);
    tmp.set(norm.getX(i), norm.getY(i), norm.getZ(i));
    rad.set(px * 1.65, py * 1.25, pz * 1.35);
    if (rad.lengthSq() > 1e-6) {
      rad.normalize();
      tmp.lerp(rad, 0.58).normalize();
      norm.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
  }
  norm.needsUpdate = true;
  return geo;
}

/**
 * Builds a twist-free smooth quadratic Bézier thin stick-line 3D tube along `p0 -> p1 -> p2`
 * (Ricks Clips signature noodle/stick-line limbs) with exact hemispherical rounded endcaps
 * so silhouettes and BackSide ink outlines stay silky-smooth from every 360° camera angle.
 */
function buildCurvedStickLimbGeo(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  radialSegs = 16,
  curveSteps = 16,
  bendWeight = 0.78
): THREE.BufferGeometry {
  // Compute quadratic Bézier control point so B(0.5) lands `bendWeight` of the way toward elbow/knee `p1`
  const midLinear = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
  const midTarget = midLinear.clone().lerp(p1, bendWeight);
  const ctrl = midTarget.clone().multiplyScalar(2).sub(midLinear);

  const pts: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const vs: number[] = [];

  for (let i = 0; i <= curveSteps; i++) {
    const t = i / curveSteps;
    const omt = 1 - t;
    const pt = new THREE.Vector3(
      omt * omt * p0.x + 2 * omt * t * ctrl.x + t * t * p2.x,
      omt * omt * p0.y + 2 * omt * t * ctrl.y + t * t * p2.y,
      omt * omt * p0.z + 2 * omt * t * ctrl.z + t * t * p2.z
    );
    const tan = new THREE.Vector3(
      2 * omt * (ctrl.x - p0.x) + 2 * t * (p2.x - ctrl.x),
      2 * omt * (ctrl.y - p0.y) + 2 * t * (p2.y - ctrl.y),
      2 * omt * (ctrl.z - p0.z) + 2 * t * (p2.z - ctrl.z)
    );
    if (tan.lengthSq() < 1e-8) {
      tan.subVectors(p2, p0);
    }
    if (tan.lengthSq() < 1e-8) tan.set(0, -1, 0);
    else tan.normalize();
    pts.push(pt);
    tangents.push(tan);
    vs.push(t);
  }

  // Parallel-transport (Bishop) frame along the curve for 100% twist-free rings
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const n0 = new THREE.Vector3();
  if (Math.abs(tangents[0].z) < 0.9) n0.set(0, 0, 1).cross(tangents[0]).normalize();
  else n0.set(1, 0, 0).cross(tangents[0]).normalize();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());

  const qStep = new THREE.Quaternion();
  for (let i = 1; i <= curveSteps; i++) {
    qStep.setFromUnitVectors(tangents[i - 1], tangents[i]);
    const ni = normals[i - 1].clone().applyQuaternion(qStep);
    ni.addScaledVector(tangents[i], -ni.dot(tangents[i]));
    if (ni.lengthSq() < 1e-6) ni.copy(normals[i - 1]);
    else ni.normalize();
    normals.push(ni);
    binormals.push(new THREE.Vector3().crossVectors(tangents[i], ni).normalize());
  }

  type TubeRing = {
    center: THREE.Vector3;
    axA: THREE.Vector3;
    axB: THREE.Vector3;
    rad: number;
    v: number;
    capCenter?: THREE.Vector3;
  };
  const rings: TubeRing[] = [];
  const capSteps = 5;

  // Start hemispherical dome cap around p0
  const tStart = tangents[0];
  for (let k = capSteps; k >= 1; k--) {
    const phi = (k / (capSteps + 0.35)) * (Math.PI * 0.5);
    rings.push({
      center: p0.clone().addScaledVector(tStart, -radius * Math.sin(phi)),
      axA: normals[0],
      axB: binormals[0],
      rad: radius * Math.cos(phi),
      v: 0,
      capCenter: p0,
    });
  }

  // Main curved stick body rings
  for (let i = 0; i <= curveSteps; i++) {
    rings.push({
      center: pts[i],
      axA: normals[i],
      axB: binormals[i],
      rad: radius,
      v: vs[i],
    });
  }

  // End hemispherical dome cap around p2
  const tEnd = tangents[curveSteps];
  for (let k = 1; k <= capSteps; k++) {
    const phi = (k / (capSteps + 0.35)) * (Math.PI * 0.5);
    rings.push({
      center: p2.clone().addScaledVector(tEnd, radius * Math.sin(phi)),
      axA: normals[curveSteps],
      axB: binormals[curveSteps],
      rad: radius * Math.cos(phi),
      v: 1,
      capCenter: p2,
    });
  }

  const nRings = rings.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < nRings; i++) {
    const rg = rings[i];
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      _tmpP
        .copy(rg.center)
        .addScaledVector(rg.axA, ca * rg.rad)
        .addScaledVector(rg.axB, sa * rg.rad);
      positions.push(_tmpP.x, _tmpP.y, _tmpP.z);
      uvs.push(u, rg.v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < nRings - 1; i++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = i * stride + s;
      const b = a + 1;
      const c = (i + 1) * stride + s;
      const d = c + 1;
      // Since axB = cross(T, axA), winding (a, b, c) / (b, d, c) faces outward!
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const startPole = positions.length / 3;
  const sp = p0.clone().addScaledVector(tStart, -radius);
  positions.push(sp.x, sp.y, sp.z);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(startPole, s + 1, s);
  }

  const endPole = positions.length / 3;
  const ep = p2.clone().addScaledVector(tEnd, radius);
  positions.push(ep.x, ep.y, ep.z);
  uvs.push(0.5, 1);
  const lastStart = (nRings - 1) * stride;
  for (let s = 0; s < radialSegs; s++) {
    indices.push(endPole, lastStart + s, lastStart + s + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Assign exact smooth analytical normals (cylindrical along tube, spherical on endcaps) for flawless outline extrusion!
  const pAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const nAttr = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < nRings; i++) {
    const rg = rings[i];
    const refCenter = rg.capCenter ?? rg.center;
    for (let s = 0; s <= radialSegs; s++) {
      const idx = i * stride + s;
      const dx = pAttr.getX(idx) - refCenter.x;
      const dy = pAttr.getY(idx) - refCenter.y;
      const dz = pAttr.getZ(idx) - refCenter.z;
      const dl = Math.hypot(dx, dy, dz) || 1;
      nAttr.setXYZ(idx, dx / dl, dy / dl, dz / dl);
    }
  }
  nAttr.setXYZ(startPole, -tStart.x, -tStart.y, -tStart.z);
  nAttr.setXYZ(endPole, tEnd.x, tEnd.y, tEnd.z);
  nAttr.needsUpdate = true;
  return geo;
}

/**
 * Minimal Ricks-Clips rounded flat-sole pill/oval sneaker (`y = 0` flat sole, `+Z` forward toe).
 * Clean compact silhouette balanced with thin stick-line legs!
 */
function buildPillShoeGeo(): THREE.BufferGeometry {
  return createLoftGeometry(
    subdivideLoftRings(
      [
        { y: 0.002, rx: 0.024, rzFront: 0.064, rzBack: 0.036, zOff: 0.008, sq: 2.15 },
        { y: 0.008, rx: 0.027, rzFront: 0.070, rzBack: 0.040, zOff: 0.008, sq: 2.15 },
        { y: 0.020, rx: 0.026, rzFront: 0.064, rzBack: 0.038, zOff: 0.007, sq: 2.10 },
        { y: 0.030, rx: 0.018, rzFront: 0.042, rzBack: 0.028, zOff: 0.004, sq: 2.05 },
        { y: 0.034, rx: 0.009, rzFront: 0.018, rzBack: 0.014, zOff: 0.002, sq: 2.00 },
      ],
      2
    ),
    24
  );
}

/**
 * Stylized 3D angular wedge sneaker matching `drawLegNode` (`y = 0` flat sole, `+Z` forward toe!).
 */
function buildCartoonSneakerGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Drawn in side-profile XY (X -> +Z toe, Y -> +Y up)
  shape.moveTo(-0.044, 0.009);
  shape.lineTo(0.112, 0.009);
  shape.bezierCurveTo(0.122, 0.012, 0.120, 0.036, 0.102, 0.046);
  shape.bezierCurveTo(0.072, 0.060, 0.044, 0.066, 0.018, 0.078);
  shape.lineTo(-0.034, 0.078);
  shape.bezierCurveTo(-0.050, 0.070, -0.052, 0.032, -0.044, 0.009);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.009,
    bevelThickness: 0.009,
  });
  geo.translate(0, 0, -0.029);
  // Rotate so shape +X points along +Z (forward toe!)
  geo.rotateY(-Math.PI / 2);

  // Remap UVs by height (`y`) so our 2D sneaker texture cleanly paints the pale grey sole stripe right at the bottom!
  const pos = geo.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const y = pos.getY(i);
    uv[i * 2] = (z + 0.06) / 0.20;
    uv[i * 2 + 1] = Math.max(0, Math.min(1, y / 0.088));
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 5. HIGH-RES 2D HAND-DRAWN TEXTURES (TORSO, COLLAR, SLEEVE, SNEAKER)
// ============================================================================

function createTorsoTexture(
  cfg: ModernCharConfig,
  chestBadge?: string,
  texWidth = 2048,
  chestBadgeBack = false
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const scale = texWidth / 2048;
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const cx = w * 0.5;
  const innerW = 12;

  ctx.fillStyle = cfg.topColor;
  ctx.fillRect(0, 0, w, h);

  if (cfg.outfitStyle !== "dress") {
    ctx.fillStyle = shadeHex(cfg.topColor, 0.72);
    ctx.fillRect(0, h - 28, w, 28);
  }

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

  // Center back vertical seam
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = innerW * 0.85;
  for (const bx of [0, w]) {
    ctx.beginPath();
    ctx.moveTo(bx, 180);
    ctx.lineTo(bx, h - 128);
    ctx.stroke();
  }

  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie") {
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

    if (cfg.outfitStyle === "zip_hoodie") {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = innerW;
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(cx, h - 128);
      ctx.stroke();

      ctx.fillStyle = "#d8e0eb";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6;
      roundRectPath(ctx, cx - 10, 128, 20, 36, 5);
      ctx.fill();
      ctx.stroke();
    }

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
  } else if (cfg.outfitStyle === "sweater") {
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
    }
  } else if (cfg.outfitStyle === "lab_coat" || cfg.outfitStyle === "commander" || cfg.outfitStyle === "guard") {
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
    ctx.fillStyle = "rgba(246, 240, 226, 0.90)";
    ctx.fillText(cfg.chestText, 0, 0);
    ctx.restore();
  }

  if (cfg.bag === "crossbody") {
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

  if (chestBadge) {
    const drawBadgeAt = (bx: number, by: number) => {
      const bw = chestBadge.length >= 3 ? 242 : 196;
      const bh = 178;
      const r = 22;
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
      ctx.font = `900 ${chestBadge.length >= 3 ? 92 : 102}px "Arial Black", "Helvetica Neue", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(chestBadge, bx, by + 10);
      ctx.restore();
    };
    drawBadgeAt(cx, 415);
    if (chestBadgeBack) {
      // Back center sits at u = 0 / u = 1 (x = 0 and x = w wrapped smoothly!)
      drawBadgeAt(0, 445);
      drawBadgeAt(w, 445);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createCollarTexture(collarColor: string, drawSeam = true): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = collarColor;
  ctx.fillRect(0, 0, w, h);
  if (drawSeam) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.52);
    ctx.lineTo(w, h * 0.52);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2D Sleeve Texture (`v = 0` shoulder -> `v = 1` wrist):
 * Flat garment color + crisp dark ink cuff seam + optional biometric wristband!
 */
function createSleeveTexture(
  topColor: string,
  wristband?: string | null
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = topColor;
  ctx.fillRect(0, 0, w, h);

  // Note: Canvas y = 0 maps to UV v = 1 (wrist), y = h maps to UV v = 0 (shoulder)!
  // Exact 2D `drawArmNode` thin crisp interior cuff seam (`18 px` before wrist -> ~9% from wrist end!)
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(w, 44);
  ctx.stroke();

  if (wristband) {
    ctx.fillStyle = "#181d26";
    ctx.fillRect(0, 18, w, 34);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(w, 18);
    ctx.moveTo(0, 52);
    ctx.lineTo(w, 52);
    ctx.stroke();
    ctx.fillStyle = wristband;
    ctx.fillRect(w * 0.35, 27, w * 0.30, 16);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2D Wedge Sneaker Texture (`v = 0` bottom sole -> `v = 1` ankle top):
 * Dark slate upper (`#252b38`) + crisp `#909aad` sole stripe + white top-view lace ticks!
 */
function createSneakerTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#252b38";
  ctx.fillRect(0, 0, w, h);

  // Canvas y = h is UV v = 0 (sole bottom): crisp pale grey sole stripe!
  ctx.fillStyle = "#9aa4b8";
  ctx.fillRect(0, h - 54, w, 30);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, h - 54);
  ctx.lineTo(w, h - 54);
  ctx.moveTo(0, h - 24);
  ctx.lineTo(w, h - 24);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 6. ANALYTICAL 3D 2-BONE KNEE IK (FEET GLUED TO FLOOR, KNEES BEND +Z!)
// ============================================================================

function solveKneeIK3D(
  hip: THREE.Vector3,
  ankle: THREE.Vector3,
  l1: number,
  l2: number,
  forwardDir: THREE.Vector3
): THREE.Vector3 {
  const diff = new THREE.Vector3().subVectors(ankle, hip);
  const rawD = diff.length();
  const d = Math.max(0.06, Math.min(l1 + l2 - 0.002, rawD));
  const dir = diff.clone().divideScalar(Math.max(1e-5, rawD));

  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));

  // Bend plane perpendicular to hip->ankle pointing toward +Z forwardDir
  const bend = forwardDir.clone().addScaledVector(dir, -forwardDir.dot(dir));
  if (bend.lengthSq() < 1e-5) bend.set(0, 0, 1);
  bend.normalize();

  return hip.clone().addScaledVector(dir, a).addScaledVector(bend, h);
}

// ============================================================================
// 7. FULL 3D FLAT-2D-LOOK CHARACTER RIG
// ============================================================================

export type FullChar3DOptions = {
  emissiveIntensity?: number;
  flat2D?: boolean;
  outlineWidth?: number;
  contactShadow?: boolean;
  chestBadge?: string;
  /** Also stamp `chestBadge` on the back of the garment (e.g. hero `#101` back-view shots) */
  chestBadgeBack?: boolean;
  /**
   * Head rendering mode:
   * - `"2d_card"` (default): Exact 2D Bézier head, hair, neck & flat 2D emotions (`modernChar.ts`)
   *   sandwiched cleanly inside the 3D collar ring on top of the 3D body/arms/hands!
   * - `"3d_mesh"`: Sculpted 3D head mesh with UV-wrapped face & 3D hair crown.
   */
  headMode?: "2d_card" | "3d_mesh";
  /**
   * Legs & sneakers rendering mode:
   * - `"3d_mesh"` (default): Ricks-Clips true 3D thin dark-ink stick legs + compact minimal outlined pill shoes!
   * - `"2d_card"`: Legacy 2D Bézier trouser legs & angled wedge sneakers (`modernChar.ts`).
   * - `"none"`: Omit legs entirely (for characters seated in external 3D chairs with `SeatedLegs3D`).
   */
  legMode?: "2d_card" | "3d_mesh" | "none";
  /** When true, automatically hides built-in legs while `posture === "seated"` (for 3D chair seating) */
  hideSeatedLegs?: boolean;
  /** Torso texture width (`2048` hero default, `1024` for crowds) */
  torsoTexWidth?: number;
  /** Supersampling factor for 2D head/legs cards (`3` hero default, `2` for crowds) */
  cardSupersample?: number;
  /** Optional Three.js layer index applied to all meshes (defaults to `NOINK` when `outlineMode !== "screen_ink"`). */
  layer?: number;
  /**
   * 3D cartoon outline rendering mode:
   * - `"outer_hull"` (default): Centered inset-fill + welded smooth-normal BackSide ink shell matching
   *   the 2D face card's `OUTER_INK` (`10.5 * PX = 0.020 m`) 1:1 at every camera distance!
   * - `"screen_ink"`: World `InkPass` screen-space outline (keeps 3D meshes on layer 0).
   * - `"inner_fwidth"`: Curvature-normalized screen-space `fwidth` inner ink shader.
   */
  outlineMode?: "screen_ink" | "outer_hull" | "inner_fwidth";
};

export type FullChar3DRig = {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  cfg: ModernCharConfig;
  headCanvas: HTMLCanvasElement;
  headTex: THREE.CanvasTexture;
  update: (
    opts: DrawCharOpts,
    cameraPos?: [number, number, number] | THREE.Vector3,
    charWorldPos?: [number, number, number],
    charFacingYaw?: number
  ) => void;
  dispose: () => void;
};

export function createFullChar3D(
  cfg: ModernCharConfig,
  options: FullChar3DOptions = {}
): FullChar3DRig {
  const {
    emissiveIntensity = 0.08,
    flat2D = false,
    outlineWidth = 0.0092,
    contactShadow = true,
    chestBadge,
    chestBadgeBack = false,
    headMode = "2d_card",
    legMode = "3d_mesh",
    hideSeatedLegs = false,
    torsoTexWidth = 2048,
    cardSupersample = HEAD_CARD_SUPERSAMPLE,
    layer,
    outlineMode = "outer_hull",
  } = options;
  const useScreenInk = outlineMode === "screen_ink";
  const useInnerInk = outlineMode === "inner_fwidth";
  const effLayer = layer !== undefined ? layer : useScreenInk ? undefined : NOINK;
  const noInkCards: THREE.Object3D[] = [];
  const use2DHead = headMode === "2d_card";
  const use2DLegs = legMode === "2d_card";
  const use3DLegs = legMode === "3d_mesh";
  const effCardEmissive = flat2D
    ? emissiveIntensity < 0.08
      ? emissiveIntensity * 2.8
      : Math.max(emissiveIntensity, 0.42)
    : emissiveIntensity;

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Soft Grounded Contact Shadow Blob ---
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
    noInkCards.push(shadowMesh);
  }

  // --- Shared Flat-2D Materials & Arm-Matched Outlines ---
  // Match torso/collar/hood/shoe outline width directly to the thin-line arm outline (`outlineArm = 0.0090 m`)!
  const torsoInset = outlineWidth * 0.25; // 0.0023 m inward
  const collarInset = outlineWidth * 0.20; // 0.0018 m inward
  const hoodInset = outlineWidth * 0.22; // 0.0020 m inward
  const shoeInset = 0.0015;

  const outlineTorso = track(createCartoonOutlineMat(outlineWidth * 0.75)); // +0.0069 m outward -> 0.0092 m total (matches arm!)
  const outlineHead = track(createCartoonOutlineMat(outlineWidth * 0.85));
  const outlineCollar = track(createCartoonOutlineMat(outlineWidth * 0.80)); // +0.0074 m outward -> 0.0092 m total (matches arm!)
  const outlineArm = track(createCartoonOutlineMat(0.0090)); // crisp dark ink border around thin stick-line arm!
  const outlineShoe = track(createCartoonOutlineMat(0.0077)); // +0.0015 m inset -> 0.0092 m total (matches arm!)
  const outlineSmall = track(createCartoonOutlineMat(outlineWidth * 0.75));
  const solidInkMat = track(createSolidInkMat());

  const torsoTex = track(createTorsoTexture(cfg, chestBadge, torsoTexWidth, chestBadgeBack));
  const torsoMat = track(
    createFlat2DMaterial(cfg.topColor, torsoTex, {
      emissiveIntensity,
      flat2D,
      bounceScale: 0.72,
      innerInkThresh: 0.0,
      innerInkWorldPx: useInnerInk ? 56.0 : 0.0,
    })
  );

  const isHoodie = cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie";
  const collarCol = cfg.outfitStyle === "dress" ? shadeHex(cfg.topColor, 0.90) : cfg.collarColor;
  const collarTex = track(createCollarTexture(collarCol, isHoodie));
  const collarMat = track(
    createFlat2DMaterial(collarCol, collarTex, {
      emissiveIntensity,
      flat2D,
      bounceScale: 0.25,
      innerInkWorldPx: useInnerInk ? 50.0 : 0.0,
    })
  );
  const hoodFlatMat = track(
    createFlat2DMaterial(cfg.collarColor, null, {
      emissiveIntensity,
      flat2D,
      bounceScale: 0.25,
      innerInkWorldPx: useInnerInk ? 50.0 : 0.0,
    })
  );

  // Thin Ricks-Clips stick-line arm material (slightly shaded outfit topColor so arms separate cleanly over torso!)
  const armFillColor = shadeHex(cfg.topColor, 0.92);
  const sleeveMatL = track(
    createFlat2DMaterial(armFillColor, null, {
      emissiveIntensity,
      flat2D,
      celStepAmt: 0.10,
      bounceScale: 0.30,
      innerInkThresh: 0.0,
      innerInkWorldPx: 0.0,
    })
  );
  const sleeveMatR = cfg.wristband
    ? track(
        createFlat2DMaterial(
          armFillColor,
          track(createSleeveTexture(armFillColor, cfg.wristband)),
          {
            emissiveIntensity,
            flat2D,
            celStepAmt: 0.10,
            bounceScale: 0.30,
            innerInkThresh: 0.0,
            innerInkWorldPx: 0.0,
          }
        )
      )
    : sleeveMatL;

  const skinMat = track(
    createFlat2DMaterial(cfg.skin, null, {
      emissiveIntensity,
      flat2D,
      celStepAmt: 0.14,
      bounceScale: 0.15,
      innerInkThresh: 0.0,
    })
  );
  const neckMat = track(
    createFlat2DMaterial(shadeHex(cfg.skin, 0.92), null, {
      emissiveIntensity,
      flat2D,
      celStepAmt: 0.10,
      bounceScale: 0.10,
    })
  );
  const hairCol = cfg.hairStyle === "beanie" ? "#262c3d" : cfg.hairColor;
  const hairMat = track(
    createFlat2DMaterial(hairCol, null, { emissiveIntensity, flat2D, celStepAmt: 0.10, bounceScale: 0.08 })
  );
  const pillShoeMat = track(
    createFlat2DMaterial("#e4e8f0", null, {
      emissiveIntensity,
      flat2D,
      celStepAmt: 0.12,
      bounceScale: 0.22,
    })
  );

  const addOutlined3D = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    outMat: THREE.Material,
    forceOuterHull = false,
    insetWidth = 0
  ) => {
    const useHull = (!useInnerInk && !useScreenInk) || forceOuterHull;
    const fillGeo = useHull && insetWidth > 0 ? track(buildInsetFillGeometry(geo, insetWidth)) : geo;
    const mesh = new THREE.Mesh(fillGeo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);

    if (useHull) {
      const smoothGeo = track(buildSmoothOutlineGeometry(geo));
      const outMesh = new THREE.Mesh(smoothGeo, outMat);
      outMesh.castShadow = false;
      outMesh.receiveShadow = false;
      mesh.add(outMesh);
    }
    return mesh;
  };

  // --- 1. RICKS-CLIPS THIN STICK-LINE 3D LEGS & MINIMAL PILL SHOES (OPTIONAL 2D CARD OR NONE) ---
  const legsCardYMin = 600;
  const legsCardYMax = 1000;
  const legsCardCenterY = (SOLE_Y_PX - (legsCardYMin + legsCardYMax) * 0.5) * PX;
  let legsPivot: THREE.Group | null = null;
  let legsCanvas: HTMLCanvasElement | null = null;
  let legsCtx: CanvasRenderingContext2D | null = null;
  let legsTex: THREE.CanvasTexture | null = null;

  const LEG_STICK_R = 0.0155; // Sleek Ricks-Clips dark thin-line stick leg (~31 mm diameter)
  const ANKLE_FLOOR_Y = 0.024;
  const makeLeg3D = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    root.add(legGroup);

    const p0 = new THREE.Vector3(side * 0.084, PELVIS_Y + 0.045, 0);
    const p1 = new THREE.Vector3(side * 0.084, 0.23, 0.008);
    const p2 = new THREE.Vector3(side * 0.084, ANKLE_FLOOR_Y, 0);
    const initGeo = buildCurvedStickLimbGeo(p0, p1, p2, LEG_STICK_R, 14, 14, 0.85);

    const mesh = new THREE.Mesh(initGeo, solidInkMat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    legGroup.add(mesh);

    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.084, 0, 0);
    legGroup.add(footGroup);

    const shoeGeo = track(buildPillShoeGeo());
    const shoe = addOutlined3D(footGroup, shoeGeo, pillShoeMat, outlineShoe, true, shoeInset);
    shoe.position.set(0, 0.0, 0.002);

    const setPose = (hip: THREE.Vector3, knee: THREE.Vector3, ankle: THREE.Vector3, footPitch = 0) => {
      const nextGeo = buildCurvedStickLimbGeo(hip, knee, ankle, LEG_STICK_R, 14, 14, 0.85);
      mesh.geometry.dispose();
      mesh.geometry = nextGeo;

      footGroup.position.set(ankle.x, Math.max(0, ankle.y - ANKLE_FLOOR_Y), ankle.z);
      footGroup.rotation.x = footPitch;
    };

    const setVisible = (v: boolean) => {
      legGroup.visible = v;
    };

    const cleanup = () => {
      mesh.geometry.dispose();
    };

    return { setPose, setVisible, cleanup };
  };

  let legL: ReturnType<typeof makeLeg3D> | null = null;
  let legR: ReturnType<typeof makeLeg3D> | null = null;

  if (use2DLegs) {
    legsPivot = new THREE.Group();
    root.add(legsPivot);

    legsCanvas = document.createElement("canvas");
    legsCanvas.width = 600 * cardSupersample;
    legsCanvas.height = (legsCardYMax - legsCardYMin) * cardSupersample;
    legsCtx = legsCanvas.getContext("2d")!;
    legsCtx.imageSmoothingEnabled = true;
    legsCtx.imageSmoothingQuality = "high";

    legsTex = track(new THREE.CanvasTexture(legsCanvas));
    legsTex.colorSpace = THREE.SRGBColorSpace;
    legsTex.generateMipmaps = true;
    legsTex.minFilter = THREE.LinearMipmapLinearFilter;
    legsTex.magFilter = THREE.LinearFilter;
    legsTex.anisotropy = 8;

    const legsCardMat = track(
      flat2D
        ? new THREE.MeshStandardMaterial({
            map: legsTex,
            emissiveMap: legsTex,
            emissive: new THREE.Color("#ffffff"),
            emissiveIntensity: effCardEmissive,
            transparent: true,
            alphaTest: 0.08,
            side: THREE.DoubleSide,
            roughness: 1.0,
            metalness: 0.0,
          })
        : applyKlausCharShader(
            new THREE.MeshStandardMaterial({
              map: legsTex,
              emissiveMap: legsTex,
              emissive: new THREE.Color("#ffffff"),
              emissiveIntensity,
              transparent: true,
              alphaTest: 0.08,
              side: THREE.DoubleSide,
              roughness: 0.90,
              metalness: 0.0,
            })
          )
    );

    const legsPlaneGeo = track(new THREE.PlaneGeometry(600 * PX, (legsCardYMax - legsCardYMin) * PX));
    const legsCardMesh = new THREE.Mesh(legsPlaneGeo, legsCardMat);
    legsCardMesh.castShadow = false;
    legsCardMesh.receiveShadow = false;
    legsCardMesh.position.set(0, legsCardCenterY, 0);
    legsPivot.add(legsCardMesh);
    noInkCards.push(legsCardMesh);
  } else if (use3DLegs) {
    legL = makeLeg3D(-1);
    legR = makeLeg3D(1);
  }

  // --- 2. UPPER-BODY PELVIS PIVOT & 3D TORSO + COLLAR + BACK HOOD ---
  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, PELVIS_Y, 0);
  root.add(upperPivot);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -PELVIS_Y, 0);
  upperPivot.add(torsoGroup);

  const torsoGeo = track(buildTorsoLoftGeo(cfg.outfitStyle));
  addOutlined3D(torsoGroup, torsoGeo, torsoMat, outlineTorso, false, torsoInset);

  const collarGeo = track(buildSnugCollarGeo(isHoodie));
  addOutlined3D(torsoGroup, collarGeo, collarMat, outlineCollar, false, collarInset);

  if (isHoodie) {
    const backHoodGeo = track(buildBackHoodGeo());
    addOutlined3D(torsoGroup, backHoodGeo, hoodFlatMat, outlineCollar, false, hoodInset);
  }

  if (cfg.bag === "backpack") {
    const packMat = track(
      createFlat2DMaterial("#2a3245", null, { emissiveIntensity, flat2D, bounceScale: 0.35 })
    );
    const packGeo = track(
      createLoftGeometry(
        subdivideLoftRings([
          { y: 0.64, rx: 0.118, rzFront: 0.018, rzBack: 0.076, zOff: -0.126, sq: 2.8 },
          { y: 0.73, rx: 0.132, rzFront: 0.018, rzBack: 0.090, zOff: -0.132, sq: 2.8 },
          { y: 0.90, rx: 0.126, rzFront: 0.018, rzBack: 0.084, zOff: -0.126, sq: 2.7 },
          { y: 0.98, rx: 0.098, rzFront: 0.018, rzBack: 0.058, zOff: -0.112, sq: 2.5 },
        ], 2),
        28
      )
    );
    addOutlined3D(torsoGroup, packGeo, packMat, outlineCollar, false, hoodInset);
  }

  // --- 3. RICKS-CLIPS THIN-LINE CURVED 3D STICK ARMS & MINIMAL DARK BALL HANDS ---
  const ARM_CORE_R = 0.0105; // Sleek thin outfit-colored noodle core (+ 0.0090 m ink border -> 0.039 m total width!)
  const HAND_BALL_R = 0.0255; // Clean iconic round dark-ink ball hand matching Ricks Clips!
  const sharedHandGeo = track(new THREE.SphereGeometry(HAND_BALL_R, 18, 14));
  const makeArm3D = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    torsoGroup.add(armGroup);

    const p0Init = new THREE.Vector3(side * 0.156, 0.945, 0.006);
    const p1Init = new THREE.Vector3(side * 0.235, 0.775, 0.025);
    const p2Init = new THREE.Vector3(side * 0.198, 0.605, 0.050);

    const initGeo = buildCurvedStickLimbGeo(p0Init, p1Init, p2Init, ARM_CORE_R, 16, 18, 0.78);
    const sMat = side === 1 ? sleeveMatR : sleeveMatL;

    const mesh = new THREE.Mesh(initGeo, sMat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    armGroup.add(mesh);

    const outMesh = useScreenInk ? null : new THREE.Mesh(initGeo, outlineArm);
    if (outMesh) {
      outMesh.castShadow = false;
      outMesh.receiveShadow = false;
      mesh.add(outMesh);
    }

    const handMesh = new THREE.Mesh(sharedHandGeo, solidInkMat);
    handMesh.castShadow = false;
    handMesh.receiveShadow = false;
    handMesh.position.copy(p2Init);
    armGroup.add(handMesh);

    const setPose = (sh: THREE.Vector3, el: THREE.Vector3, wr: THREE.Vector3) => {
      const nextGeo = buildCurvedStickLimbGeo(sh, el, wr, ARM_CORE_R, 16, 18, 0.78);
      mesh.geometry.dispose();
      mesh.geometry = nextGeo;
      if (outMesh) {
        outMesh.geometry = nextGeo;
      }
      handMesh.position.copy(wr);
    };

    const cleanup = () => {
      mesh.geometry.dispose();
    };

    return { setPose, cleanup };
  };

  const armL = makeArm3D(-1);
  const armR = makeArm3D(1);

  // --- 4. HEAD & NECK (DEFAULT: EXACT 2D BÉZIER HEAD+FACE SANDWICHED INSIDE 3D COLLAR; OPTIONAL 3D HEAD) ---
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, use2DHead ? NECK_PIVOT_Y : TORSO_TOP_Y - 0.018, use2DHead ? 0.0 : 0.002);
  torsoGroup.add(neckGroup);

  const headGroup = new THREE.Group();
  neckGroup.add(headGroup);

  let headCanvas: HTMLCanvasElement;
  let headCtx: CanvasRenderingContext2D;
  let headTex: THREE.CanvasTexture;
  const headCardYMin = 0;
  const headCardYMax = 480;
  const headCardCenterY = (SOLE_Y_PX - (headCardYMin + headCardYMax) * 0.5) * PX;

  if (use2DHead) {
    headCanvas = document.createElement("canvas");
    headCanvas.width = 600 * cardSupersample;
    headCanvas.height = (headCardYMax - headCardYMin) * cardSupersample;
    headCtx = headCanvas.getContext("2d")!;
    headCtx.imageSmoothingEnabled = true;
    headCtx.imageSmoothingQuality = "high";

    headTex = track(new THREE.CanvasTexture(headCanvas));
    headTex.colorSpace = THREE.SRGBColorSpace;
    headTex.generateMipmaps = true;
    headTex.minFilter = THREE.LinearMipmapLinearFilter;
    headTex.magFilter = THREE.LinearFilter;
    headTex.anisotropy = 8;

    const headCardMat = track(
      applyKlausFaceDomeShader(
        new THREE.MeshStandardMaterial({
          map: headTex,
          emissiveMap: headTex,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: flat2D ? effCardEmissive : emissiveIntensity,
          transparent: true,
          alphaTest: 0.45,
          side: THREE.DoubleSide,
          roughness: flat2D ? 0.96 : 0.90,
          metalness: 0.0,
        }),
        flat2D
      )
    );

    const headPlaneGeo = track(new THREE.PlaneGeometry(600 * PX, (headCardYMax - headCardYMin) * PX));
    const headCardMesh = new THREE.Mesh(headPlaneGeo, headCardMat);
    headCardMesh.castShadow = false;
    headCardMesh.receiveShadow = false;
    // Offset plane relative to 2D reference neck Y so the 2D neck sits dead-center INSIDE the 3D collar ring!
    headCardMesh.position.set(0, headCardCenterY - ORIG_NECK_Y_2D, 0);
    headGroup.add(headCardMesh);
  } else {
    const neckGeo = track(new THREE.CylinderGeometry(0.046, 0.054, 0.115, 20));
    const neckMesh = addOutlined3D(neckGroup, neckGeo, neckMat, outlineSmall);
    neckMesh.position.set(0, 0.048, 0);

    headGroup.position.set(0, 0.072, 0.006);
    const hScale = cfg.headScale ?? 1.0;
    headGroup.scale.setScalar(hScale);

    headCanvas = document.createElement("canvas");
    headCanvas.width = 1200;
    headCanvas.height = 512;
    headCtx = headCanvas.getContext("2d")!;
    headCtx.imageSmoothingEnabled = true;
    headCtx.imageSmoothingQuality = "high";

    headTex = track(new THREE.CanvasTexture(headCanvas));
    headTex.colorSpace = THREE.SRGBColorSpace;
    headTex.wrapS = THREE.RepeatWrapping;
    headTex.wrapT = THREE.ClampToEdgeWrapping;
    headTex.generateMipmaps = true;
    headTex.minFilter = THREE.LinearMipmapLinearFilter;
    headTex.magFilter = THREE.LinearFilter;
    headTex.anisotropy = 8;

    const headMat = track(
      createFlat2DMaterial("#ffffff", headTex, {
        emissiveIntensity,
        flat2D,
        celStepAmt: 0.14,
        bounceScale: 0.14,
      })
    );

    const headGeo = track(buildCartoonHeadGeo());
    addOutlined3D(headGroup, headGeo, headMat, outlineHead);

    if (!cfg.balaclava) {
      const earGeo = track(buildCartoonEarGeo());
      for (const side of [-1, 1] as const) {
        const ear = addOutlined3D(headGroup, earGeo, skinMat, outlineSmall);
        ear.position.set(side * 0.184, 0.186, -0.012);
        ear.scale.x = side;
        ear.rotation.y = -side * 0.22;
      }
    }

    if (!cfg.balaclava && cfg.hairStyle !== "scientist_bald") {
      const crownGeo = track(buildSculptedHairCrownGeo(cfg.hairStyle));
      addOutlined3D(headGroup, crownGeo, hairMat, outlineHead);

      if (cfg.hairStyle === "beanie") {
        const brimGeo = track(new THREE.TorusGeometry(0.184, 0.028, 12, 32));
        brimGeo.rotateX(Math.PI / 2 - 0.12);
        const brim = addOutlined3D(headGroup, brimGeo, hairMat, outlineCollar);
        brim.position.set(0, 0.292, -0.008);
        brim.scale.set(1.06, 1.0, 1.02);
      }

      if (cfg.hairStyle === "bun") {
        const bunGeo = track(new THREE.SphereGeometry(0.088, 20, 16));
        const bun = addOutlined3D(headGroup, bunGeo, hairMat, outlineCollar);
        bun.position.set(0, 0.365, -0.155);
      }

      if (cfg.hairStyle === "long_hair" || cfg.hairStyle === "bob") {
        const dropY = cfg.hairStyle === "long_hair" ? -0.12 : 0.02;
        const drapeGeo = track(
          createLoftGeometry(
            subdivideLoftRings([
              { y: dropY, rx: 0.175, rzFront: 0.025, rzBack: 0.075, zOff: -0.115, sq: 2.3 },
              { y: 0.10, rx: 0.205, rzFront: 0.035, rzBack: 0.105, zOff: -0.108, sq: 2.25 },
              { y: 0.24, rx: 0.202, rzFront: 0.035, rzBack: 0.110, zOff: -0.085, sq: 2.2 },
            ], 2),
            28
          )
        );
        addOutlined3D(headGroup, drapeGeo, hairMat, outlineCollar);
      }
    }
  }

  // --- 5. LIVE POSE & ANIMATION CONTROLLER ---
  const forwardZ = new THREE.Vector3(0, 0, 1);
  const tmpCam = new THREE.Vector3();
  const tmpLocalCam = new THREE.Vector3();

  const update: FullChar3DRig["update"] = (
    opts = {},
    cameraPos,
    charWorldPos,
    charFacingYaw
  ) => {
    const {
      armPose = "idle",
      headTilt = 0,
      headShiftX = 0,
      walkPhase = 0,
      runIntensity = 0,
      wavePhase = 0,
      dancePhase = 0,
      actionPhase = 0.5,
      seated = false,
      posture: postureOpt,
      lookX = 0,
      lookY = 0,
      breath = 0,
      squash = 0,
      kneeBend = 0,
      stanceWidth = 0,
      bodyLean = 0,
      armOffsetL = [0, 0],
      armOffsetR = [0, 0],
      liveTime,
      liveSeed = 0,
    } = opts;

    const posture = postureOpt ?? (seated ? "seated" : "standing");
    const isSeated = posture === "seated";

    const hasLive = liveTime !== undefined;
    const lt = hasLive ? liveTime + liveSeed * 1.73 : 0;
    const effBreath = hasLive ? breath + Math.sin(lt * 1.85) * 0.18 : breath;
    const effHeadTilt = hasLive ? headTilt + Math.sin(lt * 1.15 + 0.5) * 0.012 : headTilt;
    const effLookX = hasLive ? lookX + Math.sin(lt * 0.95 + 0.8) * 0.08 : lookX;
    const effLookY = hasLive ? lookY + Math.cos(lt * 1.05 + 0.4) * 0.05 : lookY;

    // 1. Update Head & Face (2D exact Bézier head card OR 3D wrapped head)
    if (!use2DHead) {
      drawModernHeadWrapTexture(headCtx, cfg, {
        ...opts,
        lookX: effLookX,
        lookY: effLookY,
      });
      headTex.needsUpdate = true;
    }

    // 2. Grounded 3D Walk / Sprint / Crouch / Seated Kinematics
    const runAmt = posture === "standing" ? Math.max(0, Math.min(1, runIntensity)) : 0;
    const walking = posture === "standing" && (walkPhase > 0.001 || runAmt > 0.01);
    const cyc = walkPhase * Math.PI * 2;
    const stride = walking ? Math.sin(cyc) : 0;
    const liftL = walking ? Math.max(0, Math.cos(cyc)) : 0;
    const liftR = walking ? Math.max(0, -Math.cos(cyc)) : 0;
    const walkBob = walking ? Math.abs(Math.sin(cyc)) * (16 * PX + runAmt * 0.020) : 0;

    const crouchDrop =
      Math.max(0, -squash) * (65 * PX) +
      Math.max(0, kneeBend) * (26 * PX) +
      (isSeated ? (hideSeatedLegs || legMode === "none" ? 0.175 : 0.045) : 0);
    const stretchRise = Math.max(0, squash) * (10 * PX);
    const pelvisNowY = PELVIS_Y + walkBob - crouchDrop + stretchRise;

    const legRestHalf = 0.284; // Matches standing hip-to-ankle (0.566 m) so taller stick legs stay crisp & straight!
    const stanceX = 0.068 + stanceWidth * 0.048;

    if (use2DLegs && legsPivot && legsCtx && legsCanvas && legsTex) {
      if (isSeated && hideSeatedLegs) {
        legsPivot.visible = false;
      } else {
        legsPivot.visible = true;
        const cxW = charWorldPos ? charWorldPos[0] : root.position.x;
        const cyW = charWorldPos ? charWorldPos[1] : root.position.y;
        const czW = charWorldPos ? charWorldPos[2] : root.position.z;
        const baseYaw = charFacingYaw !== undefined ? charFacingYaw : root.rotation.y;

        if (cameraPos) {
          if (Array.isArray(cameraPos)) tmpCam.set(cameraPos[0], cameraPos[1], cameraPos[2]);
          else tmpCam.copy(cameraPos);
        } else {
          tmpCam.set(cxW + Math.sin(baseYaw) * 3.0, cyW + 1.15, czW + Math.cos(baseYaw) * 3.0);
        }

        const autoL = autoViewFromCamera([cxW, cyW, czW], baseYaw, [tmpCam.x, tmpCam.y, tmpCam.z], 1.72);
        const dxW = tmpCam.x - cxW;
        const dzW = tmpCam.z - czW;
        const cosY = Math.cos(-baseYaw);
        const sinY = Math.sin(-baseYaw);
        const locCamX = dxW * cosY + dzW * sinY;
        const locCamZ = -dxW * sinY + dzW * cosY;
        const locHoriz = Math.max(0.001, Math.hypot(locCamX, locCamZ));
        const locBillboardYaw = Math.atan2(locCamX, locCamZ);

        legsPivot.position.set(
          isSeated ? (locCamX / locHoriz) * 0.16 : 0,
          0,
          isSeated ? (locCamZ / locHoriz) * 0.16 : 0
        );
        legsPivot.rotation.set(0, locBillboardYaw, 0);

        legsCtx.setTransform(1, 0, 0, 1, 0, 0);
        legsCtx.clearRect(0, 0, legsCanvas.width, legsCanvas.height);
        legsCtx.setTransform(
          cardSupersample,
          0,
          0,
          cardSupersample,
          0,
          -legsCardYMin * cardSupersample
        );
        drawModernChar(legsCtx, cfg, {
          ...opts,
          view: opts.view ?? autoL.view,
          facing: opts.facing ?? autoL.facing,
          cameraYaw: opts.cameraYaw !== undefined ? opts.cameraYaw : autoL.cameraYaw,
          cameraPitch: opts.cameraPitch !== undefined ? opts.cameraPitch : autoL.cameraPitch,
          partMask: "legs",
          skipPitchLayoutShift: true,
        });
        legsTex.needsUpdate = true;
      }
    } else if (legL && legR) {
      if (isSeated && hideSeatedLegs) {
        legL.setVisible(false);
        legR.setVisible(false);
      } else {
        legL.setVisible(true);
        legR.setVisible(true);
        if (isSeated) {
          for (const side of [-1, 1] as const) {
            const leg = side < 0 ? legL : legR;
            const hip = new THREE.Vector3(side * 0.072, pelvisNowY + 0.025, 0.0);
            const knee = new THREE.Vector3(side * 0.076, pelvisNowY + 0.005, 0.24);
            const ankle = new THREE.Vector3(side * 0.076, ANKLE_FLOOR_Y, 0.25);
            leg.setPose(hip, knee, ankle, 0);
          }
        } else {
          const strideLen = 0.24 + runAmt * 0.16;
          const liftAmp = 0.080 + runAmt * 0.08;

          const hipL = new THREE.Vector3(-stanceX * 0.96, pelvisNowY + 0.030, 0);
          const ankleL = new THREE.Vector3(
            -stanceX,
            ANKLE_FLOOR_Y + liftL * liftAmp,
            walking ? stride * strideLen : 0
          );
          const kneeL = solveKneeIK3D(hipL, ankleL, legRestHalf, legRestHalf, forwardZ);
          legL.setPose(hipL, kneeL, ankleL, walking ? -liftL * (0.28 + runAmt * 0.22) : 0);

          const hipR = new THREE.Vector3(stanceX * 0.96, pelvisNowY + 0.030, 0);
          const ankleR = new THREE.Vector3(
            stanceX,
            ANKLE_FLOOR_Y + liftR * liftAmp,
            walking ? -stride * strideLen : 0
          );
          const kneeR = solveKneeIK3D(hipR, ankleR, legRestHalf, legRestHalf, forwardZ);
          legR.setPose(hipR, kneeR, ankleR, walking ? -liftR * (0.28 + runAmt * 0.22) : 0);
        }
      }
    }

    // 3. Upper-Body Pelvis Transform (Lean, Squash, Breathing & Walk Twist!)
    upperPivot.position.set(0, pelvisNowY, 0);
    upperPivot.rotation.set(
      bodyLean * 0.35 + (walking ? 0.05 + runAmt * 0.10 : 0),
      walking ? -stride * (0.10 + runAmt * 0.08) : 0,
      0
    );
    upperPivot.scale.set(
      (1 - squash * 0.30) * (1 + effBreath * 0.012),
      (1 + squash * 0.65) * (1 + effBreath * 0.018),
      (1 - squash * 0.30) * (1 + effBreath * 0.012)
    );

    // 4. Camera-Relative Local Vector (used by both 2D Head Card and View-Adaptive Over-Body 3D Shoulders)
    const cxW = charWorldPos ? charWorldPos[0] : root.position.x;
    const cyW = charWorldPos ? charWorldPos[1] : root.position.y;
    const czW = charWorldPos ? charWorldPos[2] : root.position.z;
    const baseYaw = charFacingYaw !== undefined ? charFacingYaw : root.rotation.y;
    const effWorldYaw = baseYaw + upperPivot.rotation.y;

    if (cameraPos) {
      if (Array.isArray(cameraPos)) tmpCam.set(cameraPos[0], cameraPos[1], cameraPos[2]);
      else tmpCam.copy(cameraPos);
    } else {
      tmpCam.set(cxW + Math.sin(effWorldYaw) * 3.0, cyW + 1.15, czW + Math.cos(effWorldYaw) * 3.0);
    }

    const dxW = tmpCam.x - cxW;
    const dyW = tmpCam.y - cyW;
    const dzW = tmpCam.z - czW;
    const cosY = Math.cos(-effWorldYaw);
    const sinY = Math.sin(-effWorldYaw);
    tmpLocalCam.set(dxW * cosY + dzW * sinY, dyW, -dxW * sinY + dzW * cosY);
    const localHoriz = Math.max(0.001, Math.hypot(tmpLocalCam.x, tmpLocalCam.z));
    const camDirZ = Math.max(-1, Math.min(1, tmpLocalCam.z / localHoriz));

    // Head Orientation & Exact 2D Head/Face Draw (or 3D Head Tilt)
    if (use2DHead) {
      // Natural human head stabilization during walking: head inherits only ~25% of rhythmic torso twist
      const headWorldYaw = baseYaw + upperPivot.rotation.y * 0.25;
      const auto = autoViewFromCamera([cxW, cyW, czW], headWorldYaw, [tmpCam.x, tmpCam.y, tmpCam.z], 1.72);
      const localBillboardYaw = Math.atan2(tmpLocalCam.x, tmpLocalCam.z);
      const elev = Math.atan2(tmpLocalCam.y - 1.10, localHoriz);
      const effPitch = opts.cameraPitch !== undefined ? opts.cameraPitch : auto.cameraPitch;

      // Keep 2D head card at exact consistent neck height inside the 3D collar ring across all camera pitches!
      neckGroup.position.set(0, NECK_PIVOT_Y, 0);
      headGroup.position.set(0, 0, 0);
      headGroup.rotation.set(0, localBillboardYaw, 0, "YXZ");
      headGroup.rotation.x = -elev * 0.20 - upperPivot.rotation.x;

      headCtx.setTransform(1, 0, 0, 1, 0, 0);
      headCtx.clearRect(0, 0, headCanvas.width, headCanvas.height);
      headCtx.setTransform(
        cardSupersample,
        0,
        0,
        cardSupersample,
        0,
        -headCardYMin * cardSupersample
      );
      const useAutoSigned = opts.signedCameraYaw === undefined && opts.cameraYaw === undefined && opts.view === undefined;
      // Zero out upper-body motion in 2D draw because `upperPivot` already animates bob/lean/squash/breath in 3D!
      drawModernChar(headCtx, cfg, {
        ...opts,
        posture: "standing",
        seated: false,
        walkPhase: 0,
        runIntensity: 0,
        bodyLean: 0,
        squash: 0,
        kneeBend: 0,
        breath: 0,
        view: opts.view ?? auto.view,
        facing: opts.facing ?? auto.facing,
        cameraYaw: opts.cameraYaw !== undefined ? opts.cameraYaw : auto.cameraYaw,
        signedCameraYaw: opts.signedCameraYaw !== undefined ? opts.signedCameraYaw : useAutoSigned ? auto.signedYaw : undefined,
        cameraPitch: effPitch,
        partMask: "head_neck",
        skipPitchLayoutShift: true,
      });
      headTex.needsUpdate = true;
    } else {
      headGroup.position.set(headShiftX * 0.025, 0.072, 0.006);
      headGroup.rotation.set(effLookY * 0.14, effLookX * 0.22, -effHeadTilt);
    }

    // 5. Expressive Ricks-Clips Thin-Line Curved 3D Stick Arms & Clean Ball Hands
    const [lxOff, lyOff] = armOffsetL;
    const [rxOff, ryOff] = armOffsetR;
    const oxL = lxOff * PX;
    const oyL = -lyOff * PX;
    const oxR = rxOff * PX;
    const oyR = -ryOff * PX;

    const armSwing = walking ? stride * (0.22 + runAmt * 0.14) : 0;

    // Symmetrical side-attached shoulders tucked cleanly into the compact upper torso side silhouette!
    // (Zero protruding shoulder lumps over the chest — matches Ricks Clips from every 360° angle!)
    const shL = new THREE.Vector3(isSeated ? -0.160 : -0.156, 0.945, isSeated ? 0.014 : 0.006);
    const shR = new THREE.Vector3(isSeated ? 0.160 : 0.156, 0.945, isSeated ? 0.014 : 0.006);

    // Smooth curved Ricks-Clips idle / walking / seated arm arcs proportioned to the shorter torso!
    // When seated at a desk (`!hideSeatedLegs`), arms curve gently forward onto tabletop height (`y ≈ 0.825 m`) so hands NEVER drop through desks!
    const seatDeskArms = isSeated && !hideSeatedLegs;
    let elL = seatDeskArms
      ? new THREE.Vector3(-0.245 + oxL * 0.3, 0.835 + oyL * 0.3, 0.095)
      : isSeated
      ? new THREE.Vector3(-0.248 + oxL * 0.3, 0.785 + oyL * 0.3, 0.095)
      : new THREE.Vector3(-0.235 + oxL * 0.4, 0.775 + oyL * 0.4, 0.025 - armSwing * 0.45);
    let wrL = seatDeskArms
      ? new THREE.Vector3(-0.145 + oxL * 0.4, 0.818 + oyL * 0.4, 0.215)
      : isSeated
      ? new THREE.Vector3(-0.135 + oxL * 0.4, 0.645 + oyL * 0.4, 0.205)
      : new THREE.Vector3(-0.198 + oxL, 0.605 + oyL, 0.050 - armSwing);
    let elR = seatDeskArms
      ? new THREE.Vector3(0.245 + oxR * 0.3, 0.835 + oyR * 0.3, 0.095)
      : isSeated
      ? new THREE.Vector3(0.248 + oxR * 0.3, 0.785 + oyR * 0.3, 0.095)
      : new THREE.Vector3(0.235 + oxR * 0.4, 0.775 + oyR * 0.4, 0.025 + armSwing * 0.45);
    let wrR = seatDeskArms
      ? new THREE.Vector3(0.145 + oxR * 0.4, 0.818 + oyR * 0.4, 0.215)
      : isSeated
      ? new THREE.Vector3(0.135 + oxR * 0.4, 0.645 + oyR * 0.4, 0.205)
      : new THREE.Vector3(0.198 + oxR, 0.605 + oyR, 0.050 + armSwing);

    if (armPose === "hips") {
      // Iconic Ricks-Clips graceful curved side loop resting ball hands cleanly on the compact hips!
      elL = new THREE.Vector3(-0.310 + oxL * 0.4, 0.800 + oyL * 0.4, 0.040);
      wrL = new THREE.Vector3(-0.175 + oxL * 0.2, 0.660 + oyL * 0.2, 0.105);
      elR = new THREE.Vector3(0.310 + oxR * 0.4, 0.800 + oyR * 0.4, 0.040);
      wrR = new THREE.Vector3(0.175 + oxR * 0.2, 0.660 + oyR * 0.2, 0.105);
    } else if (armPose === "raise_right") {
      elR = new THREE.Vector3(0.285, 0.905, 0.055);
      wrR = new THREE.Vector3(0.350, 1.080, 0.115);
    } else if (armPose === "wave") {
      const wv = Math.sin(wavePhase * Math.PI * 2 + lt * 7.5) * 0.065;
      elR = new THREE.Vector3(0.290, 0.935, 0.050);
      wrR = new THREE.Vector3(0.340 + wv, 1.155, 0.100);
    } else if (armPose === "point") {
      elR = new THREE.Vector3(0.230, 0.925, 0.175);
      wrR = new THREE.Vector3(0.185, 0.960, 0.375);
    } else if (armPose === "plead") {
      elL = new THREE.Vector3(-0.275, 0.840, 0.095);
      wrL = new THREE.Vector3(-0.300, 1.020, 0.205);
      elR = new THREE.Vector3(0.275, 0.840, 0.095);
      wrR = new THREE.Vector3(0.300, 1.020, 0.205);
    } else if (armPose === "hold_both") {
      elL = new THREE.Vector3(-0.260, 0.825, 0.125);
      wrL = new THREE.Vector3(-0.150, 0.905, 0.295);
      elR = new THREE.Vector3(0.260, 0.825, 0.125);
      wrR = new THREE.Vector3(0.150, 0.905, 0.295);
    } else if (armPose === "hold_phone") {
      elR = new THREE.Vector3(0.235, 0.805, 0.135);
      wrR = new THREE.Vector3(0.095, 0.930, 0.285);
    } else if (armPose === "dance") {
      const dw = Math.sin(dancePhase * Math.PI * 2);
      elL = new THREE.Vector3(-0.290 + dw * 0.035, 0.975 - dw * 0.08, 0.05);
      wrL = new THREE.Vector3(-0.355 + dw * 0.06, 1.170 - dw * 0.12, 0.08);
      elR = new THREE.Vector3(0.290 + dw * 0.035, 0.975 + dw * 0.08, 0.05);
      wrR = new THREE.Vector3(0.355 + dw * 0.06, 1.170 + dw * 0.12, 0.08);
    } else if (armPose === "shove_both") {
      const th = Math.max(0, Math.min(1, actionPhase));
      elL = new THREE.Vector3(-0.225, 0.905, 0.145 + th * 0.09);
      wrL = new THREE.Vector3(-0.170, 0.940, 0.285 + th * 0.18);
      elR = new THREE.Vector3(0.225, 0.905, 0.145 + th * 0.09);
      wrR = new THREE.Vector3(0.170, 0.940, 0.285 + th * 0.18);
    } else if (armPose === "reach_down") {
      elL = new THREE.Vector3(-0.225, 0.780, 0.110);
      wrL = new THREE.Vector3(-0.175, 0.625, 0.215);
      elR = new THREE.Vector3(0.225, 0.780, 0.110);
      wrR = new THREE.Vector3(0.175, 0.625, 0.215);
    } else if (armPose === "tumble_back") {
      elL = new THREE.Vector3(-0.295, 1.005, 0.055);
      wrL = new THREE.Vector3(-0.365, 1.185, 0.110);
      elR = new THREE.Vector3(0.295, 1.005, 0.055);
      wrR = new THREE.Vector3(0.365, 1.185, 0.110);
    } else if (armPose === "hold_clipboard") {
      elL = new THREE.Vector3(-0.240, 0.815, 0.110);
      wrL = new THREE.Vector3(-0.150, 0.895, 0.265);
      elR = new THREE.Vector3(0.240, 0.815, 0.110);
      wrR = new THREE.Vector3(0.150, 0.895, 0.265);
    } else if (armPose === "pull_overhead") {
      elL = new THREE.Vector3(-0.265, 1.140, 0.090);
      wrL = new THREE.Vector3(-0.230, 1.430, 0.160);
      elR = new THREE.Vector3(0.265, 1.140, 0.090);
      wrR = new THREE.Vector3(0.230, 1.430, 0.160);
    }

    armL.setPose(shL, elL, wrL);
    armR.setPose(shR, elR, wrR);
  };

  if (effLayer !== undefined) {
    if (useScreenInk) {
      // Only 2D billboard cards stay on NOINK; 3D body meshes stay on layer 0 for crisp screen-space InkPass!
      headGroup.traverse((obj) => obj.layers.set(effLayer));
      for (const card of noInkCards) card.layers.set(effLayer);
    } else {
      root.traverse((obj) => obj.layers.set(effLayer));
    }
  }

  update({ expr: "neutral" });

  const dispose = () => {
    legL?.cleanup();
    legR?.cleanup();
    armL.cleanup();
    armR.cleanup();
    for (const d of disposables) d.dispose();
  };

  return { root, torsoGroup, headGroup, cfg, headCanvas, headTex, update, dispose };
}
