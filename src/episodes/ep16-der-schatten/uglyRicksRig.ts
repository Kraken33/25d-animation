import * as THREE from "three";
import { applyKlausCharShader } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import {
  drawUglyHeadCard,
  UGLY_INK,
  type UglyCharConfig,
  type UglyExpr,
} from "./uglyHead";

/**
 * Episode 16 — Brand-New Standalone 3D Ugly-Wonky Ricks Character Rig
 * ====================================================================
 * Completely self-contained inside `ep16-der-schatten/` (leaves shared
 * `modernChar.ts` and `fullChar3d.ts` untouched!).
 *
 * Combines our Ricks-Clips 3D thin-stick-limb + bold-ink cel-shaded torso
 * silhouette with our brand-new Ugly-Wonky 2D Bézier Head (`uglyHead.ts`).
 */

export type UglyArmPose =
  | "idle"
  | "shock_hands"
  | "hold_phone_look"
  | "hold_phone_ear"
  | "hold_notepad"
  | "kneel_chalk"
  | "hands_wide"
  | "push_gurney"
  | "reach_lamp"
  | "pat_shoulder"
  | "point";

export type UglyRigPose = {
  pos: [number, number, number];
  yaw: number;
  expr?: UglyExpr;
  mouthOpen?: number;
  blink?: boolean;
  lookX?: number;
  lookY?: number;
  armPose?: UglyArmPose;
  walkPhase?: number;
  /** Optional explicit foot lift [leftLiftM, rightLiftM] for dramatic step-back gag (Shot #06). */
  stepLift?: [number, number];
  /** Optional kneel amount 0..1 (Shot #03 chalk officer). */
  kneel?: number;
  bodyLean?: number;
  headTilt?: number;
  headYawOffset?: number;
  liveTime?: number;
  sweat?: boolean;
  /** Hide contact shadow when standing on top of the custom gag shadow or gurney. */
  showContactShadow?: boolean;
  visible?: boolean;
};

export type UglyRicksRig = {
  root: THREE.Group;
  cfg: UglyCharConfig;
  update: (pose: UglyRigPose, cameraPos: THREE.Vector3) => void;
  dispose: () => void;
};

const PX = 0.00192;
const TORSO_H = 0.52;
const PELVIS_Y = 0.56;
const NECK_Y = 1.075;
const LEG_STICK_R = 0.0165;
const ARM_STICK_R = 0.015;
const HAND_BALL_R = 0.027;
const HEAD_SUPERSAMPLE = 3;

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

function buildOutlineShell(src: THREE.BufferGeometry, width: number): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const norm = geo.getAttribute("normal") as THREE.BufferAttribute;
  if (!pos || !norm) return geo;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + norm.getX(i) * width,
      pos.getY(i) + norm.getY(i) * width,
      pos.getZ(i) + norm.getZ(i) * width
    );
  }
  pos.needsUpdate = true;
  return geo;
}

function createTorsoTexture(cfg: UglyCharConfig): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // In Three.js CylinderGeometry, u = 0.5 faces +Z (front of character)!
  const cx = w * 0.5;
  ctx.fillStyle = cfg.topColor;
  ctx.fillRect(0, 0, w, h);

  // Darker lower hem shade
  ctx.fillStyle = shadeHex(cfg.topColor, 0.78);
  ctx.fillRect(0, h - 34, w, 34);

  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = 11;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (cfg.outfitStyle === "suit") {
    // Crisp white dress shirt V-opening
    ctx.fillStyle = cfg.shirtColor;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 18);
    ctx.lineTo(cx, 360);
    ctx.lineTo(cx + 88, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Suit jacket lapels (subtle lighter teal-slate highlight)
    ctx.fillStyle = shadeHex(cfg.topColor, 1.32);
    // Left lapel
    ctx.beginPath();
    ctx.moveTo(cx - 88, 18);
    ctx.lineTo(cx - 146, 130);
    ctx.lineTo(cx - 108, 174);
    ctx.lineTo(cx - 134, 215);
    ctx.lineTo(cx, 360);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right lapel
    ctx.beginPath();
    ctx.moveTo(cx + 88, 18);
    ctx.lineTo(cx + 146, 130);
    ctx.lineTo(cx + 108, 174);
    ctx.lineTo(cx + 134, 215);
    ctx.lineTo(cx, 360);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright crimson red necktie!
    const tie = cfg.tieColor || "#c82528";
    ctx.fillStyle = tie;
    // Tie knot
    ctx.beginPath();
    ctx.moveTo(cx - 22, 24);
    ctx.lineTo(cx + 22, 24);
    ctx.lineTo(cx + 16, 76);
    ctx.lineTo(cx - 16, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tie blade
    ctx.beginPath();
    ctx.moveTo(cx - 15, 76);
    ctx.lineTo(cx + 15, 76);
    ctx.lineTo(cx + 28, 305);
    ctx.lineTo(cx, 355);
    ctx.lineTo(cx - 28, 305);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center jacket seam & 2 buttons
    ctx.beginPath();
    ctx.moveTo(cx, 360);
    ctx.lineTo(cx, h - 26);
    ctx.stroke();
    for (const by of [440, 560]) {
      ctx.fillStyle = shadeHex(cfg.topColor, 0.58);
      ctx.beginPath();
      ctx.arc(cx + 34, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Pocket square
    ctx.fillStyle = "#f2efe6";
    ctx.beginPath();
    ctx.moveTo(cx + 96, 260);
    ctx.lineTo(cx + 168, 260);
    ctx.lineTo(cx + 156, 224);
    ctx.lineTo(cx + 114, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.outfitStyle === "police") {
    // Shirt collar V + dark police tie
    ctx.fillStyle = cfg.shirtColor;
    ctx.beginPath();
    ctx.moveTo(cx - 72, 18);
    ctx.lineTo(cx, 175);
    ctx.lineTo(cx + 72, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cfg.tieColor || "#1a2230";
    ctx.beginPath();
    ctx.moveTo(cx - 16, 56);
    ctx.lineTo(cx + 16, 56);
    ctx.lineTo(cx + 22, 340);
    ctx.lineTo(cx, 380);
    ctx.lineTo(cx - 22, 340);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Breast pockets
    ctx.fillStyle = shadeHex(cfg.topColor, 0.88);
    for (const px of [cx - 155, cx + 68]) {
      ctx.fillRect(px, 210, 88, 92);
      ctx.strokeRect(px, 210, 88, 92);
      ctx.beginPath();
      ctx.moveTo(px, 240);
      ctx.lineTo(px + 44, 262);
      ctx.lineTo(px + 88, 240);
      ctx.stroke();
    }

    // Gold Police Shield Badge on left chest (+X side in UV = right of center!)
    ctx.fillStyle = cfg.badgeColor || "#f2ca46";
    ctx.beginPath();
    ctx.moveTo(cx + 88, 126);
    ctx.lineTo(cx + 144, 126);
    ctx.lineTo(cx + 148, 172);
    ctx.lineTo(cx + 116, 200);
    ctx.lineTo(cx + 84, 172);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoulder epaulettes
    ctx.fillStyle = "#e6bf40";
    ctx.fillRect(cx - 255, 22, 74, 28);
    ctx.strokeRect(cx - 255, 22, 74, 28);
    ctx.fillRect(cx + 181, 22, 74, 28);
    ctx.strokeRect(cx + 181, 22, 74, 28);

    // Black utility belt near bottom of torso
    ctx.fillStyle = "#191c24";
    ctx.fillRect(0, h - 140, w, 74);
    ctx.strokeRect(0, h - 140, w, 74);
    // Silver belt buckle
    ctx.fillStyle = "#d9dee8";
    ctx.fillRect(cx - 34, h - 134, 68, 62);
    ctx.strokeRect(cx - 34, h - 134, 68, 62);
  } else if (cfg.outfitStyle === "scrubs") {
    // V-neck surgical scrubs
    ctx.fillStyle = cfg.shirtColor;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 18);
    ctx.lineTo(cx, 176);
    ctx.lineTo(cx + 88, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pocket with pen
    ctx.fillStyle = shadeHex(cfg.topColor, 0.88);
    ctx.fillRect(cx + 76, 218, 86, 98);
    ctx.strokeRect(cx + 76, 218, 86, 98);
    // Little clipboard / pen stick
    ctx.fillStyle = "#f2f4f8";
    ctx.fillRect(cx + 96, 186, 12, 34);
    ctx.strokeRect(cx + 96, 186, 12, 34);
  } else {
    // Casual sweater / jacket
    ctx.fillStyle = cfg.shirtColor;
    ctx.beginPath();
    ctx.moveTo(cx - 82, 18);
    ctx.lineTo(cx, 165);
    ctx.lineTo(cx + 82, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, 165);
    ctx.lineTo(cx, h - 34);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeStickSegment(
  radius: number,
  mat: THREE.Material,
  outlineMat: THREE.Material
): { group: THREE.Group; setEndpoints: (a: THREE.Vector3, b: THREE.Vector3) => void } {
  const group = new THREE.Group();
  const cylGeo = new THREE.CylinderGeometry(radius, radius, 1, 10);
  const fill = new THREE.Mesh(cylGeo, mat);
  fill.castShadow = false;
  fill.receiveShadow = false;
  const outGeo = buildOutlineShell(cylGeo, 0.0055);
  const out = new THREE.Mesh(outGeo, outlineMat);
  out.castShadow = false;
  group.add(fill, out);

  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  return {
    group,
    setEndpoints(a: THREE.Vector3, b: THREE.Vector3) {
      dir.subVectors(b, a);
      const len = Math.max(0.001, dir.length());
      mid.addVectors(a, b).multiplyScalar(0.5);
      group.position.copy(mid);
      group.scale.set(1, len, 1);
      dir.normalize();
      quat.setFromUnitVectors(up, dir);
      group.quaternion.copy(quat);
    },
  };
}

export function createUglyRicksRig(cfg: UglyCharConfig): UglyRicksRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const inkMat = track(
    new THREE.MeshBasicMaterial({
      color: UGLY_INK,
      side: THREE.BackSide,
    })
  );
  const inkSolidMat = track(
    new THREE.MeshStandardMaterial({
      color: UGLY_INK,
      roughness: 0.92,
    })
  );
  applyKlausCharShader(inkSolidMat);

  // --- 1. SOFT CONTACT SHADOW BLOB ---
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const shadowGeo = track(new THREE.PlaneGeometry(0.68, 0.68));
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.014, 0);
  root.add(contactShadow);

  // --- 2. 3D RICKS TAPERED TORSO + BOLD OUTLINE ---
  const torsoTex = track(createTorsoTexture(cfg));
  const torsoMat = track(
    new THREE.MeshStandardMaterial({
      map: torsoTex,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  applyKlausCharShader(torsoMat);

  // Slightly wonky trapezoidal Ricks torso (narrower shoulders, wider waist/hem)
  const torsoGeo = track(new THREE.CylinderGeometry(0.152, 0.184, TORSO_H, 24, 1, false));
  torsoGeo.scale(1.0, 1.0, 0.72);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.position.set(0, PELVIS_Y + TORSO_H * 0.5, 0);
  // In Three.js CylinderGeometry, u=0.5 faces -Z, so rotate PI around Y to put shirt/tie/badge cleanly on +Z front!
  torsoMesh.rotation.y = Math.PI;
  torsoMesh.castShadow = false;
  torsoMesh.receiveShadow = true;

  const torsoOutGeo = track(buildOutlineShell(torsoGeo, 0.013));
  const torsoOut = new THREE.Mesh(torsoOutGeo, inkMat);
  torsoOut.position.copy(torsoMesh.position);
  torsoOut.rotation.y = Math.PI;

  // Rounded top shoulder cap so camera looking down never sees flat cylinder seam
  const capGeo = track(new THREE.SphereGeometry(0.154, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  capGeo.scale(1.0, 0.35, 0.72);
  const capMesh = new THREE.Mesh(
    capGeo,
    track(
      applyKlausCharShader(
        new THREE.MeshStandardMaterial({ color: cfg.topColor, roughness: 0.88 })
      )
    )
  );
  capMesh.position.set(0, PELVIS_Y + TORSO_H - 0.005, 0);

  // Short skinny wonky neck cylinder
  const neckGeo = track(new THREE.CylinderGeometry(0.036, 0.044, 0.11, 14));
  const neckMat = track(
    applyKlausCharShader(
      new THREE.MeshStandardMaterial({ color: shadeHex(cfg.skin, 0.91), roughness: 0.86 })
    )
  );
  const neckMesh = new THREE.Mesh(neckGeo, neckMat);
  neckMesh.position.set(0, NECK_Y, 0);
  const neckOut = new THREE.Mesh(track(buildOutlineShell(neckGeo, 0.008)), inkMat);
  neckOut.position.copy(neckMesh.position);

  bodyGroup.add(torsoMesh, torsoOut, capMesh, neckMesh, neckOut);

  // --- 3. 3D THIN RICKS STICK ARMS + BALL HANDS ---
  const armMat = track(
    applyKlausCharShader(
      new THREE.MeshStandardMaterial({
        color: shadeHex(cfg.topColor, 0.72),
        roughness: 0.88,
      })
    )
  );
  const legMat = track(
    applyKlausCharShader(
      new THREE.MeshStandardMaterial({
        color: cfg.pantsColor,
        roughness: 0.9,
      })
    )
  );
  const shoeMat = track(
    applyKlausCharShader(
      new THREE.MeshStandardMaterial({
        color: cfg.shoeColor || "#18171c",
        roughness: 0.82,
      })
    )
  );

  const lUpperArm = makeStickSegment(ARM_STICK_R, armMat, inkMat);
  const lForeArm = makeStickSegment(ARM_STICK_R * 0.92, armMat, inkMat);
  const rUpperArm = makeStickSegment(ARM_STICK_R, armMat, inkMat);
  const rForeArm = makeStickSegment(ARM_STICK_R * 0.92, armMat, inkMat);
  bodyGroup.add(lUpperArm.group, lForeArm.group, rUpperArm.group, rForeArm.group);

  const jointGeo = track(new THREE.SphereGeometry(ARM_STICK_R * 1.04, 10, 8));
  const handGeo = track(new THREE.SphereGeometry(HAND_BALL_R, 12, 10));
  const lElbowBall = new THREE.Mesh(jointGeo, armMat);
  const rElbowBall = new THREE.Mesh(jointGeo, armMat);
  const lHand = new THREE.Mesh(handGeo, inkSolidMat);
  const rHand = new THREE.Mesh(handGeo, inkSolidMat);
  bodyGroup.add(lElbowBall, rElbowBall, lHand, rHand);

  // --- 4. 3D THIN RICKS STICK LEGS + MINIMAL PILL SHOES ---
  const lThigh = makeStickSegment(LEG_STICK_R, legMat, inkMat);
  const lShin = makeStickSegment(LEG_STICK_R * 0.92, legMat, inkMat);
  const rThigh = makeStickSegment(LEG_STICK_R, legMat, inkMat);
  const rShin = makeStickSegment(LEG_STICK_R * 0.92, legMat, inkMat);
  root.add(lThigh.group, lShin.group, rThigh.group, rShin.group);

  const kneeGeo = track(new THREE.SphereGeometry(LEG_STICK_R * 1.05, 10, 8));
  const lKneeBall = new THREE.Mesh(kneeGeo, legMat);
  const rKneeBall = new THREE.Mesh(kneeGeo, legMat);
  root.add(lKneeBall, rKneeBall);

  const makeShoe = () => {
    const g = new THREE.Group();
    const sGeo = track(new THREE.CapsuleGeometry(0.036, 0.078, 6, 12));
    sGeo.rotateX(Math.PI / 2);
    sGeo.scale(0.95, 0.78, 1.0);
    const fill = new THREE.Mesh(sGeo, shoeMat);
    fill.position.set(0, 0.028, 0.032);
    const out = new THREE.Mesh(track(buildOutlineShell(sGeo, 0.008)), inkMat);
    out.position.copy(fill.position);
    g.add(fill, out);
    return g;
  };
  const lShoe = makeShoe();
  const rShoe = makeShoe();
  root.add(lShoe, rShoe);

  // --- 5. BRAND-NEW UGLY-WONKY 2D BÉZIER HEAD CARD (3× SUPERSAMPLED) ---
  const headCanvas = document.createElement("canvas");
  headCanvas.width = 600 * HEAD_SUPERSAMPLE;
  headCanvas.height = 480 * HEAD_SUPERSAMPLE;
  const headCtx = headCanvas.getContext("2d")!;
  const headTex = track(new THREE.CanvasTexture(headCanvas));
  headTex.colorSpace = THREE.SRGBColorSpace;
  headTex.anisotropy = 4;

  const headMat = track(
    new THREE.MeshStandardMaterial({
      map: headTex,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.88,
    })
  );
  applyKlausCharShader(headMat);

  const headPlaneGeo = track(new THREE.PlaneGeometry(600 * PX, 480 * PX));
  const headMesh = new THREE.Mesh(headPlaneGeo, headMat);
  headMesh.castShadow = false;
  headMesh.receiveShadow = false;
  // Pivot at neck base (canvas y = 358 -> center y = 240 -> shift up by 118 px * PX!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, NECK_Y + 0.02, 0);
  headMesh.position.set(0, (358 - 240) * PX, 0.01);
  headPivot.add(headMesh);
  bodyGroup.add(headPivot);

  // Reusable vectors for zero-GC updates
  const vLSh = new THREE.Vector3();
  const vLEl = new THREE.Vector3();
  const vLWr = new THREE.Vector3();
  const vRSh = new THREE.Vector3();
  const vREl = new THREE.Vector3();
  const vRWr = new THREE.Vector3();
  const vLHip = new THREE.Vector3();
  const vLKnee = new THREE.Vector3();
  const vLAnkle = new THREE.Vector3();
  const vRHip = new THREE.Vector3();
  const vRKnee = new THREE.Vector3();
  const vRAnkle = new THREE.Vector3();
  const vHeadWorld = new THREE.Vector3();

  function update(pose: UglyRigPose, cameraPos: THREE.Vector3) {
    root.visible = pose.visible ?? true;
    if (!root.visible) return;

    const {
      pos,
      yaw,
      expr = "deadpan",
      mouthOpen = 0,
      blink = false,
      lookX = 0,
      lookY = 0,
      armPose = "idle",
      walkPhase = 0,
      stepLift = [0, 0],
      kneel = 0,
      bodyLean = 0,
      headTilt = 0,
      headYawOffset = 0,
      liveTime = 0,
      sweat = false,
      showContactShadow = true,
    } = pose;

    root.position.set(pos[0], pos[1], pos[2]);
    root.rotation.set(0, yaw, 0);
    contactShadow.visible = showContactShadow;

    // Subtle breathing + walk bob + kneel drop
    const walkSin = Math.sin(walkPhase * Math.PI * 2);
    const walkCos = Math.cos(walkPhase * Math.PI * 2);
    const isWalking = Math.abs(walkPhase) > 0.0001;
    const walkBob = isWalking ? Math.abs(walkSin) * 0.032 : Math.sin(liveTime * 2.1) * 0.008;
    const kneelDrop = kneel * 0.28;

    bodyGroup.position.set(0, walkBob - kneelDrop, kneel * 0.05);
    bodyGroup.rotation.set(bodyLean + kneel * 0.24, 0, Math.sin(liveTime * 1.4) * 0.012);

    // --- LEGS ---
    const hipY = PELVIS_Y + 0.02 + walkBob - kneelDrop;
    const stride = isWalking ? 0.19 : 0;
    const lSwingZ = isWalking ? walkSin * stride : 0;
    const rSwingZ = isWalking ? -walkSin * stride : 0;
    const lLiftY = (isWalking ? Math.max(0, walkCos) * 0.08 : 0) + stepLift[0];
    const rLiftY = (isWalking ? Math.max(0, -walkCos) * 0.08 : 0) + stepLift[1];

    vLHip.set(-0.085, hipY, kneel * 0.04);
    vRHip.set(0.085, hipY, kneel * 0.04);

    if (kneel > 0.1) {
      // Kneeling officer drawing chalk outline on ground!
      vLAnkle.set(-0.09, 0.03, 0.18 * kneel);
      vLKnee.set(-0.095, 0.24, 0.22 * kneel);
      vRAnkle.set(0.095, 0.03, -0.26 * kneel);
      vRKnee.set(0.095, 0.07, -0.02);
    } else {
      vLAnkle.set(-0.09, 0.042 + lLiftY, lSwingZ - stepLift[0] * 0.45);
      vRAnkle.set(0.09, 0.042 + rLiftY, rSwingZ - stepLift[1] * 0.45);
      // Slight forward knee bend when stepping or standing slightly wonky
      vLKnee.set(
        -0.092,
        (vLHip.y + vLAnkle.y) * 0.5 + 0.015,
        (vLHip.z + vLAnkle.z) * 0.5 + 0.04 + lLiftY * 0.7
      );
      vRKnee.set(
        0.092,
        (vRHip.y + vRAnkle.y) * 0.5 + 0.015,
        (vRHip.z + vRAnkle.z) * 0.5 + 0.04 + rLiftY * 0.7
      );
    }

    lThigh.setEndpoints(vLHip, vLKnee);
    lShin.setEndpoints(vLKnee, vLAnkle);
    rThigh.setEndpoints(vRHip, vRKnee);
    rShin.setEndpoints(vRKnee, vRAnkle);
    lKneeBall.position.copy(vLKnee);
    rKneeBall.position.copy(vRKnee);

    lShoe.position.set(vLAnkle.x, Math.max(0, vLAnkle.y - 0.042), vLAnkle.z);
    rShoe.position.set(vRAnkle.x, Math.max(0, vRAnkle.y - 0.042), vRAnkle.z);
    lShoe.rotation.x = stepLift[0] > 0.02 ? 0.35 : 0;
    rShoe.rotation.x = stepLift[1] > 0.02 ? 0.35 : 0;

    // --- ARMS (in bodyGroup local space) ---
    const shY = PELVIS_Y + TORSO_H - 0.065;
    vLSh.set(-0.165, shY, 0);
    vRSh.set(0.165, shY, 0);

    const idleSway = Math.sin(liveTime * 2.0) * 0.018;
    const armSwing = isWalking ? walkSin * 0.14 : 0;

    if (armPose === "shock_hands") {
      // Hands up clutching cheeks/head in horror ("MORD!")
      vLEl.set(-0.27, shY - 0.08, 0.12);
      vLWr.set(-0.16, shY + 0.16, 0.14);
      vREl.set(0.27, shY - 0.08, 0.12);
      vRWr.set(0.16, shY + 0.16, 0.14);
    } else if (armPose === "hold_phone_look") {
      // Holding smartphone up in front of face ("Calling POLIZEI")
      vLEl.set(-0.22, shY - 0.14, 0.16);
      vLWr.set(-0.15, shY + 0.08, 0.34);
      vREl.set(0.22, shY - 0.18, 0.04);
      vRWr.set(0.26, shY - 0.38, 0.06);
    } else if (armPose === "hold_phone_ear") {
      // Phone pressed to ear while calling police
      vLEl.set(-0.24, shY - 0.18, 0.03);
      vLWr.set(-0.31, shY - 0.37, 0.06);
      vREl.set(0.26, shY - 0.04, 0.12);
      vRWr.set(0.15, shY + 0.19, 0.08);
    } else if (armPose === "hold_notepad") {
      // Cop holding notepad & pen in front of chest
      vLEl.set(-0.22, shY - 0.18, 0.10);
      vLWr.set(-0.08, shY - 0.24, 0.26);
      vREl.set(0.22, shY - 0.18, 0.10);
      vRWr.set(0.06, shY - 0.22, 0.28);
    } else if (armPose === "kneel_chalk") {
      // Kneeling officer reaching down to draw white chalk outline
      vLEl.set(-0.22, shY - 0.20, 0.12);
      vLWr.set(-0.14, shY - 0.42, 0.22);
      vREl.set(0.22, shY - 0.18, 0.18);
      vRWr.set(0.12, shY - 0.44, 0.36);
    } else if (armPose === "hands_wide") {
      // Flustered/baffled arms spread out awkwardly!
      vLEl.set(-0.28, shY - 0.12, 0.06);
      vLWr.set(-0.38, shY - 0.20 + idleSway, 0.18);
      vREl.set(0.28, shY - 0.12, 0.06);
      vRWr.set(0.38, shY - 0.20 - idleSway, 0.18);
    } else if (armPose === "push_gurney") {
      // Pushing hospital gurney straight ahead
      vLEl.set(-0.20, shY - 0.10, 0.18);
      vLWr.set(-0.18, shY - 0.12, 0.38);
      vREl.set(0.20, shY - 0.10, 0.18);
      vRWr.set(0.18, shY - 0.12, 0.38);
    } else if (armPose === "reach_lamp") {
      // Surgeon reaching right hand UP to snap on the overhead surgical lamp!
      vLEl.set(-0.23, shY - 0.16, 0.06);
      vLWr.set(-0.18, shY - 0.28, 0.16);
      vREl.set(0.25, shY + 0.08, 0.12);
      vRWr.set(0.22, shY + 0.36, 0.22);
    } else if (armPose === "pat_shoulder") {
      // Officer reaching forward to console Dietrich with a sympathetic shoulder pat
      vLEl.set(-0.22, shY - 0.18, 0.03);
      vLWr.set(-0.26, shY - 0.38, 0.04);
      vREl.set(0.20, shY - 0.04, 0.16);
      vRWr.set(0.06, shY - 0.02, 0.38);
    } else if (armPose === "point") {
      vLEl.set(-0.22, shY - 0.18, 0.03);
      vLWr.set(-0.26, shY - 0.38, 0.04);
      vREl.set(0.22, shY - 0.05, 0.18);
      vRWr.set(0.16, shY - 0.04, 0.42);
    } else {
      // Awkward slightly-stiff Ricks idle arms hanging slightly out from hips
      vLEl.set(-0.23, shY - 0.18, -armSwing * 0.5 + 0.02);
      vLWr.set(-0.28, shY - 0.38 + idleSway, -armSwing + 0.05);
      vREl.set(0.23, shY - 0.18, armSwing * 0.5 + 0.02);
      vRWr.set(0.28, shY - 0.38 - idleSway, armSwing + 0.05);
    }

    lUpperArm.setEndpoints(vLSh, vLEl);
    lForeArm.setEndpoints(vLEl, vLWr);
    rUpperArm.setEndpoints(vRSh, vREl);
    rForeArm.setEndpoints(vREl, vRWr);
    lElbowBall.position.copy(vLEl);
    rElbowBall.position.copy(vREl);
    lHand.position.copy(vLWr);
    rHand.position.copy(vRWr);

    // --- BILLBOARDED UGLY 2D HEAD CARD (Y-AXIS ONLY + TRUE CAMERA YAW/PITCH!) ---
    vHeadWorld.set(
      pos[0],
      pos[1] + NECK_Y + walkBob - kneelDrop + 0.15,
      pos[2]
    );
    const dx = cameraPos.x - vHeadWorld.x;
    const dy = cameraPos.y - vHeadWorld.y;
    const dz = cameraPos.z - vHeadWorld.z;
    const horizDist = Math.max(0.001, Math.hypot(dx, dz));
    const camWorldYaw = Math.atan2(dx, dz);
    const relYaw = camWorldYaw - (yaw + headYawOffset);
    const camPitch = Math.max(-0.9, Math.min(0.9, Math.atan2(dy, horizDist) / 1.1));

    // Rotate headPivot around Y so 2D card faces camera cleanly!
    headPivot.rotation.set(0, camWorldYaw - yaw, 0);

    // Redraw 3× supersampled Ugly-Wonky Head CanvasTexture
    headCtx.setTransform(1, 0, 0, 1, 0, 0);
    headCtx.clearRect(0, 0, headCanvas.width, headCanvas.height);
    headCtx.save();
    headCtx.scale(HEAD_SUPERSAMPLE, HEAD_SUPERSAMPLE);
    drawUglyHeadCard(headCtx, cfg, {
      expr,
      mouthOpen,
      blink,
      lookX,
      lookY,
      cameraYaw: relYaw,
      cameraPitch: camPitch,
      headTilt,
      liveTime,
      sweat,
    });
    headCtx.restore();
    headTex.needsUpdate = true;
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { root, cfg, update, dispose };
}
