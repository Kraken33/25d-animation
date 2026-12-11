import * as THREE from "three";
import {
  CHAR_INK,
  drawModernFaceDecal,
  type DrawCharOpts,
  type ModernCharConfig,
} from "./modernChar";

/**
 * Flat-2D-Look Stylized 3D Character Rig (Rigs Clips technique × Original Lukas design)
 * =====================================================================================
 * Looks 100% like a crisp hand-drawn 2D cartoon character while living in true 3D space:
 *  - FLAT / UNLIT 2D COLOR (`MeshBasicMaterial` + toneMapped): ZERO 3D sphere/cylinder
 *    shading gradients across the face or body, while STILL casting real 3D shadows (`castShadow`)!
 *  - ZERO 3D nose, ZERO 3D ears, ZERO segmented robot shoulder/elbow/knee balls!
 *  - SEAMLESS SPLINE LIMBS: Continuous curved `TubeGeometry` along Bezier splines
 *    (shoulder -> elbow -> wrist, hip -> knee -> ankle) so limbs bend like 2D vector animation!
 *  - 2D PAINTED CLOTHING DETAILS: Kangaroo pocket, drawstrings, crossbody strap & orange buckle,
 *    and ribbed hem are drawn cleanly on a high-res 2D CanvasTexture wrapped onto the hoodie!
 *  - CLEAN OUTER-ONLY INK OUTLINE: Crisp `CHAR_INK` (`#1d1126`) inverted-hull silhouette shell.
 */

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

function createFlat2DMat(color: string, map?: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: map ? new THREE.Color("#ffffff") : new THREE.Color(color),
    map: map ?? null,
    toneMapped: true,
  });
}

function createOutlineMat(width = 0.014): THREE.ShaderMaterial {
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
        vec3 pos = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
}

function addOutlinedMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  outlineMat: THREE.Material | null,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  if (outlineMat) {
    const out = new THREE.Mesh(geo, outlineMat);
    out.castShadow = false;
    out.receiveShadow = false;
    mesh.add(out);
  }
  return mesh;
}

type LoftRing = {
  y: number;
  rx: number;
  rzFront: number;
  rzBack: number;
  zOff?: number;
  sq?: number;
};

function createLoftGeometry(rings: LoftRing[], radialSegs = 32): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const nRings = rings.length;
  const minY = rings[0].y;
  const maxY = rings[nRings - 1].y;
  const spanY = Math.max(0.0001, maxY - minY);

  for (let r = 0; r < nRings; r++) {
    const ring = rings[r];
    const sq = ring.sq ?? 2.2;
    const zOff = ring.zOff ?? 0;
    const v = (ring.y - minY) / spanY;
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      // u = 0.5 faces +Z (front center!) so 2D textures map symmetrically onto the front chest!
      const theta = (u - 0.5) * Math.PI * 2 + Math.PI * 0.5;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / sq);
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
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const botCenter = positions.length / 3;
  positions.push(0, rings[0].y, rings[0].zOff ?? 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(botCenter, s, s + 1);
  }

  const topCenter = positions.length / 3;
  const topStart = (nRings - 1) * stride;
  positions.push(0, rings[nRings - 1].y, rings[nRings - 1].zOff ?? 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(topCenter, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a crisp 1024×512 hand-drawn 2D clothing texture wrapped around the hoodie torso:
 *   - u = 0.5 is dead-center front (+Z), u = 0/1 is back (-Z)
 *   - Paints kangaroo pocket, drawstrings, bottom ribbed hem line, and diagonal crossbody strap + buckle
 *     FLAT in 2D ink style (zero boxy 3D extrusions!).
 */
function createHoodieTexture(cfg: ModernCharConfig): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // Base flat hoodie color
  ctx.fillStyle = cfg.topColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle 2D flat lower ribbed hem band
  ctx.fillStyle = shadeHex(cfg.topColor, 0.86);
  ctx.fillRect(0, h - 46, w, 46);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, h - 46);
  ctx.lineTo(w, h - 46);
  ctx.stroke();

  // Front center is x = w * 0.5 = 512
  const cx = w * 0.5;

  // Front Kangaroo Pocket (clean 2D Bézier lines!)
  ctx.save();
  ctx.fillStyle = shadeHex(cfg.topColor, 0.90);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 108, h - 54);
  ctx.lineTo(cx - 84, h - 188);
  ctx.lineTo(cx + 84, h - 188);
  ctx.lineTo(cx + 108, h - 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Hoodie Drawstrings (crisp 2D lines with ink borders)
  for (const dx of [-34, 34]) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + dx, 48);
    ctx.quadraticCurveTo(cx + dx * 1.08, 120, cx + dx * 0.96, 185);
    ctx.stroke();

    ctx.strokeStyle = "#f2f0eb";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(cx + dx, 48);
    ctx.quadraticCurveTo(cx + dx * 1.08, 120, cx + dx * 0.96, 185);
    ctx.stroke();
  }

  // Painted Diagonal Crossbody Bag Strap + Orange Accent Buckle!
  if (cfg.bag === "crossbody") {
    const drawStrap = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 36;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = "#262c3a";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    // Front diagonal (top-left shoulder -> bottom-right hip)
    drawStrap(cx - 125, 0, cx + 245, h - 42);
    // Back diagonal wrapping cleanly around
    drawStrap(cx + 245, h - 42, w + 15, h * 0.42);
    drawStrap(-15, h * 0.42, cx - 125, 0);

    // Orange accent buckle on front chest
    ctx.save();
    ctx.translate(cx + 18, h * 0.36);
    ctx.rotate(0.76);
    ctx.fillStyle = cfg.accentColor ?? "#f28c28";
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.fillRect(-16, -20, 32, 40);
    ctx.strokeRect(-16, -20, 32, 40);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Curved 3D face patch hugging the front of our flat-2D head.
 */
function createCurvedFacePatch(
  rx: number,
  ry: number,
  rz: number,
  yCenter: number,
  zOffset: number
): THREE.BufferGeometry {
  const segX = 20;
  const segY = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const phi = (v - 0.5) * 1.28;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const theta = (u - 0.5) * 1.48;
      const x = Math.sin(theta) * Math.cos(phi * 0.68) * rx;
      const y = yCenter + Math.sin(phi) * ry;
      const z = Math.cos(theta) * Math.cos(phi * 0.68) * rz + zOffset;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth seamless bending spline limb (TubeGeometry + rounded end caps)
 * with ZERO segmented shoulder/elbow/knee joints!
 */
function buildSplineLimbGeo(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  tubularSegs = 16,
  radialSegs = 12
): THREE.BufferGeometry {
  const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
  return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

/**
 * Clean flat-2D cartoon wedge shoe (simple rounded silhouette).
 */
function createCartoonShoeGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.068, 0.0);
  shape.lineTo(0.105, 0.0);
  shape.quadraticCurveTo(0.125, 0.008, 0.120, 0.036);
  shape.bezierCurveTo(0.105, 0.068, 0.055, 0.082, 0.015, 0.092);
  shape.lineTo(-0.052, 0.096);
  shape.quadraticCurveTo(-0.078, 0.088, -0.075, 0.036);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.074,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  geo.translate(0, 0, -0.037);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Swept hair tuft blade (flat-2D shaded, ZERO internal outline clutter!).
 */
function createHairTuftGeo(length: number, width: number, curve = 0.025): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.55, 0);
  shape.bezierCurveTo(-width * 0.42 + curve, length * 0.48, -width * 0.12 + curve, length * 0.84, curve * 1.2, length);
  shape.bezierCurveTo(width * 0.35 + curve * 0.5, length * 0.62, width * 0.52, length * 0.22, width * 0.55, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width * 0.24,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: width * 0.08,
    bevelThickness: width * 0.08,
  });
  geo.translate(0, 0, -width * 0.12);
  geo.computeVertexNormals();
  return geo;
}

export type LiveChar3DRig = {
  root: THREE.Group;
  cfg: ModernCharConfig;
  faceCanvas: HTMLCanvasElement;
  faceTex: THREE.CanvasTexture;
  update: (opts: DrawCharOpts) => void;
  dispose: () => void;
};

export function createLiveChar3DRig(cfg: ModernCharConfig): LiveChar3DRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- FLAT 2D MATERIALS (ZERO 3D lighting gradient across face/body!) ---
  const skinMat = track(createFlat2DMat(cfg.skin));
  const hairMat = track(createFlat2DMat(cfg.hairColor));
  const hoodieTex = track(createHoodieTexture(cfg));
  const hoodieMat = track(createFlat2DMat("#ffffff", hoodieTex));
  const sleeveMat = track(createFlat2DMat(cfg.topColor));
  const collarMat = track(createFlat2DMat(cfg.collarColor));
  const pantsMat = track(createFlat2DMat(cfg.pantsColor));
  const shoeMat = track(createFlat2DMat(shadeHex(cfg.pantsColor, 0.85)));
  const soleMat = track(createFlat2DMat("#f2f0eb"));
  const accentMat = track(createFlat2DMat(cfg.accentColor ?? "#f28c28"));
  const outlineMat = track(createOutlineMat(0.015));
  const limbOutlineMat = track(createOutlineMat(0.012));

  // --- Pelvis Root ---
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.58, 0);
  root.add(pelvis);

  // --- 1. SEAMLESS SPLINE LEGS (Continuous smooth tubes — ZERO knee/hip robot joints!) ---
  const makeSplineLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    pelvis.add(legGroup);

    let geo = buildSplineLimbGeo(
      new THREE.Vector3(side * 0.10, 0.02, 0),
      new THREE.Vector3(side * 0.10, -0.25, 0),
      new THREE.Vector3(side * 0.10, -0.50, 0),
      0.044
    );
    const mesh = new THREE.Mesh(geo, pantsMat);
    mesh.castShadow = true;
    legGroup.add(mesh);
    const outMesh = new THREE.Mesh(geo, limbOutlineMat);
    mesh.add(outMesh);

    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.10, -0.50, 0);
    legGroup.add(footGroup);

    const shoeGeo = track(createCartoonShoeGeo());
    const shoe = addOutlinedMesh(footGroup, shoeGeo, shoeMat, limbOutlineMat);
    shoe.position.set(0, -0.08, 0.02);

    const soleGeo = track(new THREE.BoxGeometry(0.098, 0.020, 0.205));
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.072, 0.036);
    footGroup.add(sole);

    const setPoints = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, footPitch = 0) => {
      const next = buildSplineLimbGeo(p0, p1, p2, 0.044, 14, 10);
      mesh.geometry.dispose();
      mesh.geometry = next;
      outMesh.geometry = next;
      footGroup.position.copy(p2);
      footGroup.rotation.x = footPitch;
    };

    const cleanup = () => {
      mesh.geometry.dispose();
    };

    return { setPoints, cleanup };
  };

  const legL = makeSplineLeg(-1);
  const legR = makeSplineLeg(1);

  // --- 2. TORSO (ONE seamless flat-2D-textured oversized trapezoidal hoodie!) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0, 0);
  pelvis.add(torso);

  const hoodieGeo = track(
    createLoftGeometry(
      [
        { y: -0.03, rx: 0.230, rzFront: 0.145, rzBack: 0.145, sq: 2.6 },
        { y: 0.06, rx: 0.246, rzFront: 0.158, rzBack: 0.156, sq: 2.55 },
        { y: 0.26, rx: 0.232, rzFront: 0.156, rzBack: 0.158, sq: 2.45 },
        { y: 0.46, rx: 0.202, rzFront: 0.142, rzBack: 0.145, sq: 2.35 },
        { y: 0.58, rx: 0.162, rzFront: 0.112, rzBack: 0.118, sq: 2.25 },
        { y: 0.64, rx: 0.105, rzFront: 0.088, rzBack: 0.092, sq: 2.15 },
      ],
      32
    )
  );
  addOutlinedMesh(torso, hoodieGeo, hoodieMat, outlineMat);

  // Slim flat-shaded folded hood collar (clean 2D silhouette)
  const collarGeo = track(new THREE.TorusGeometry(0.110, 0.033, 12, 24));
  collarGeo.rotateX(Math.PI / 2 + 0.12);
  const collar = addOutlinedMesh(torso, collarGeo, collarMat, limbOutlineMat);
  collar.position.set(0, 0.625, -0.008);
  collar.scale.set(1.14, 0.78, 1.12);

  // Draped back hood flap (flat-2D shaded)
  const hoodBackGeo = track(
    createLoftGeometry(
      [
        { y: 0.43, rx: 0.105, rzFront: 0.03, rzBack: 0.075, zOff: -0.132, sq: 2.3 },
        { y: 0.54, rx: 0.145, rzFront: 0.04, rzBack: 0.092, zOff: -0.140, sq: 2.3 },
        { y: 0.63, rx: 0.120, rzFront: 0.03, rzBack: 0.062, zOff: -0.100, sq: 2.2 },
      ],
      20
    )
  );
  addOutlinedMesh(torso, hoodBackGeo, collarMat, limbOutlineMat);

  // --- 3. SEAMLESS SPLINE ARMS (Continuous smooth Bezier tubes — ZERO shoulder/elbow balls!) ---
  const makeSplineArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    torso.add(armGroup);

    const p0Init = new THREE.Vector3(side * 0.19, 0.53, 0);
    const p1Init = new THREE.Vector3(side * 0.28, 0.34, 0.02);
    const p2Init = new THREE.Vector3(side * 0.26, 0.14, 0.04);
    const geo = buildSplineLimbGeo(p0Init, p1Init, p2Init, 0.056);
    const mesh = new THREE.Mesh(geo, sleeveMat);
    mesh.castShadow = true;
    armGroup.add(mesh);
    const outMesh = new THREE.Mesh(geo, limbOutlineMat);
    mesh.add(outMesh);

    // Rounded shoulder cap ONLY for silhouette continuity (no inner outline seam!)
    const shCapGeo = track(new THREE.SphereGeometry(0.056, 12, 10));
    const shCap = new THREE.Mesh(shCapGeo, sleeveMat);
    shCap.position.copy(p0Init);
    armGroup.add(shCap);

    // Simple flat-2D rounded cartoon hand at wrist
    const handGroup = new THREE.Group();
    handGroup.position.copy(p2Init);
    armGroup.add(handGroup);

    const handGeo = track(new THREE.SphereGeometry(0.046, 14, 12));
    handGeo.scale(0.95, 1.05, 0.78);
    addOutlinedMesh(handGroup, handGeo, skinMat, limbOutlineMat);

    if (side === 1 && cfg.wristband) {
      const bandMat = track(createFlat2DMat(cfg.wristband));
      const bandGeo = track(new THREE.TorusGeometry(0.048, 0.011, 8, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(0, 0.028, 0);
      handGroup.add(band);
    }

    const setPoints = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => {
      const next = buildSplineLimbGeo(p0, p1, p2, 0.056, 16, 12);
      mesh.geometry.dispose();
      mesh.geometry = next;
      outMesh.geometry = next;
      shCap.position.copy(p0);
      handGroup.position.copy(p2);
    };

    const cleanup = () => {
      mesh.geometry.dispose();
    };

    return { setPoints, cleanup };
  };

  const armL = makeSplineArm(-1);
  const armR = makeSplineArm(1);

  // --- 4. NECK & FLAT-2D HEAD (ZERO 3D nose, ZERO 3D ears, ZERO sphere shading!) ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.64, 0.0);
  torso.add(neck);

  const neckGeo = track(new THREE.CylinderGeometry(0.054, 0.064, 0.09, 16));
  const neckMesh = addOutlinedMesh(neck, neckGeo, skinMat, limbOutlineMat, false);
  neckMesh.position.set(0, 0.025, 0);

  const head = new THREE.Group();
  head.position.set(0, 0.065, 0.008);
  const hScale = (cfg.headScale ?? 1.0) * 1.18;
  head.scale.setScalar(hScale);
  neck.add(head);

  // Smooth flat-2D cartoon head (clean iconic silhouette from every angle!)
  const headGeo = track(
    createLoftGeometry(
      [
        { y: 0.0, rx: 0.072, rzFront: 0.072, rzBack: 0.062, zOff: 0.008, sq: 2.25 },
        { y: 0.055, rx: 0.140, rzFront: 0.142, rzBack: 0.130, zOff: 0.005, sq: 2.25 },
        { y: 0.148, rx: 0.178, rzFront: 0.172, rzBack: 0.168, zOff: 0.0, sq: 2.15 },
        { y: 0.248, rx: 0.180, rzFront: 0.170, rzBack: 0.172, zOff: -0.003, sq: 2.1 },
        { y: 0.335, rx: 0.145, rzFront: 0.138, rzBack: 0.145, zOff: -0.006, sq: 2.05 },
        { y: 0.376, rx: 0.070, rzFront: 0.066, rzBack: 0.070, zOff: -0.008, sq: 2.0 },
      ],
      32
    )
  );
  addOutlinedMesh(head, headGeo, skinMat, outlineMat);

  // --- LIVE 2D BÉZIER FACE DECAL (Eyes, Brows, 2D Nose, Mouth, Sweat, Tears!) ---
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d")!;
  faceCtx.imageSmoothingEnabled = true;
  faceCtx.imageSmoothingQuality = "high";

  const faceTex = track(new THREE.CanvasTexture(faceCanvas));
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.generateMipmaps = true;
  faceTex.minFilter = THREE.LinearMipmapLinearFilter;
  faceTex.magFilter = THREE.LinearFilter;
  faceTex.anisotropy = 8;

  const faceMat = track(
    new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const facePatchGeo = track(createCurvedFacePatch(0.179, 0.162, 0.174, 0.156, 0.012));
  const faceMesh = new THREE.Mesh(facePatchGeo, faceMat);
  faceMesh.renderOrder = 2;
  head.add(faceMesh);

  // --- FLAT-2D COHESIVE HAIR SILHOUETTE (NO noisy internal triangle seams!) ---
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  if (cfg.hairStyle !== "scientist_bald") {
    const capGeo = track(
      new THREE.SphereGeometry(0.194, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)
    );
    capGeo.scale(1.03, 1.03, 1.04);
    const cap = addOutlinedMesh(hairGroup, capGeo, hairMat, outlineMat);
    cap.position.set(0, 0.232, -0.016);
    cap.rotation.x = -0.32;

    // Back nape hair block (flat-2D seamless with cap — NO interior outline clutter!)
    const napeGeo = track(
      createLoftGeometry(
        [
          { y: 0.09, rx: 0.156, rzFront: 0.02, rzBack: 0.092, zOff: -0.105, sq: 2.3 },
          { y: 0.19, rx: 0.186, rzFront: 0.03, rzBack: 0.112, zOff: -0.102, sq: 2.25 },
          { y: 0.27, rx: 0.186, rzFront: 0.04, rzBack: 0.110, zOff: -0.092, sq: 2.2 },
        ],
        20
      )
    );
    addOutlinedMesh(hairGroup, napeGeo, hairMat, outlineMat);

    // Swept crown silhouette tufts (OUTER silhouette only — flat-2D hair looks unified!)
    const lockSpecs: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      len: number;
      w: number;
      curve: number;
    }> = [
      // Integrated crown sweep (matching 2D Lukas!)
      { pos: [-0.07, 0.365, 0.04], rot: [-0.40, -0.18, -0.62], len: 0.105, w: 0.092, curve: 0.028 },
      { pos: [0.01, 0.378, 0.00], rot: [-0.48, 0.14, -0.78], len: 0.118, w: 0.096, curve: 0.032 },
      { pos: [0.08, 0.350, -0.03], rot: [-0.42, 0.32, -1.02], len: 0.098, w: 0.086, curve: 0.022 },
    ];
    for (const s of lockSpecs) {
      const geo = track(createHairTuftGeo(s.len, s.w, s.curve));
      const lock = addOutlinedMesh(hairGroup, geo, hairMat, outlineMat);
      lock.position.set(...s.pos);
      lock.rotation.set(...s.rot);
    }
  }

  // --- POSE & ANIMATION CONTROLLER ---
  const update = (opts: DrawCharOpts = {}) => {
    const {
      armPose = "idle",
      headTilt = 0,
      walkPhase = 0,
      wavePhase = 0,
      lookX = 0,
      lookY = 0,
      breath = 0,
      bodyLean = 0,
      liveTime,
      liveSeed = 0,
    } = opts;

    const hasLive = liveTime !== undefined;
    const lt = hasLive ? liveTime + liveSeed * 1.73 : 0;
    const liveBreath = hasLive ? Math.sin(lt * 2.15) * 0.012 : 0;
    const effBreath = breath * 0.015 + liveBreath;

    drawModernFaceDecal(faceCtx, cfg, opts);
    faceTex.needsUpdate = true;

    // 1. Walk stride kinematics (smooth bending spline legs!)
    const walking = walkPhase > 0.001;
    const stride = walking ? Math.sin(walkPhase) : 0;
    const liftL = walking ? Math.max(0, Math.cos(walkPhase)) : 0;
    const liftR = walking ? Math.max(0, -Math.cos(walkPhase)) : 0;
    const walkBob = walking ? Math.abs(Math.sin(walkPhase)) * 0.038 : 0;

    pelvis.position.y = 0.58 + walkBob;
    pelvis.rotation.y = walking ? stride * 0.10 : 0;

    legL.setPoints(
      new THREE.Vector3(-0.095, 0.02, 0),
      new THREE.Vector3(-0.095, -0.24 + liftL * 0.05, walking ? stride * 0.14 + liftL * 0.12 : 0.01),
      new THREE.Vector3(-0.095, -0.50 + liftL * 0.10, walking ? stride * 0.28 : 0),
      walking ? -liftL * 0.25 : 0
    );
    legR.setPoints(
      new THREE.Vector3(0.095, 0.02, 0),
      new THREE.Vector3(0.095, -0.24 + liftR * 0.05, walking ? -stride * 0.14 + liftR * 0.12 : 0.01),
      new THREE.Vector3(0.095, -0.50 + liftR * 0.10, walking ? -stride * 0.28 : 0),
      walking ? -liftR * 0.25 : 0
    );

    // 2. Torso breathing & lean
    torso.scale.set(1 + effBreath * 0.45, 1 + effBreath, 1 + effBreath * 0.45);
    torso.rotation.x = bodyLean * 0.20 + (walking ? 0.05 : 0);
    torso.rotation.y = walking ? -stride * 0.14 : 0;
    torso.rotation.z = 0;

    // 3. Head tilt & subtle gaze turn
    head.rotation.z = -headTilt;
    head.rotation.y = lookX * 0.22;
    head.rotation.x = lookY * 0.14;

    // 4. Seamless Bending Spline Arms (ZERO segmented joints!)
    const armSwing = walking ? stride * 0.24 : 0;
    const shL = new THREE.Vector3(-0.195, 0.52, 0.0);
    const shR = new THREE.Vector3(0.195, 0.52, 0.0);

    let elL = new THREE.Vector3(-0.29, 0.31, -armSwing * 0.5);
    let wrL = new THREE.Vector3(-0.26, 0.10, -armSwing + 0.05);
    let elR = new THREE.Vector3(0.29, 0.31, armSwing * 0.5);
    let wrR = new THREE.Vector3(0.26, 0.10, armSwing + 0.05);

    if (armPose === "hips") {
      elL = new THREE.Vector3(-0.37, 0.34, 0.02);
      wrL = new THREE.Vector3(-0.23, 0.15, 0.06);
      elR = new THREE.Vector3(0.37, 0.34, 0.02);
      wrR = new THREE.Vector3(0.23, 0.15, 0.06);
    } else if (armPose === "wave") {
      const w = Math.sin(wavePhase * 6 + lt * 7) * 0.08;
      elR = new THREE.Vector3(0.36, 0.62, 0.06);
      wrR = new THREE.Vector3(0.46 + w, 0.88, 0.12);
    } else if (armPose === "point") {
      elR = new THREE.Vector3(0.26, 0.52, 0.22);
      wrR = new THREE.Vector3(0.22, 0.54, 0.46);
    } else if (armPose === "plead") {
      elL = new THREE.Vector3(-0.30, 0.34, 0.16);
      wrL = new THREE.Vector3(-0.18, 0.44, 0.34);
      elR = new THREE.Vector3(0.30, 0.34, 0.16);
      wrR = new THREE.Vector3(0.18, 0.44, 0.34);
    } else if (armPose === "raise_right") {
      elR = new THREE.Vector3(0.32, 0.66, 0.06);
      wrR = new THREE.Vector3(0.30, 0.94, 0.10);
    } else if (armPose === "hold_phone") {
      elR = new THREE.Vector3(0.28, 0.32, 0.18);
      wrR = new THREE.Vector3(0.14, 0.48, 0.34);
    }

    armL.setPoints(shL, elL, wrL);
    armR.setPoints(shR, elR, wrR);
  };

  update({ expr: "neutral" });

  const dispose = () => {
    legL.cleanup();
    legR.cleanup();
    armL.cleanup();
    armR.cleanup();
    for (const d of disposables) d.dispose();
  };

  return { root, cfg, faceCanvas, faceTex, update, dispose };
}
