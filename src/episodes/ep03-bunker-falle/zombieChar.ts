import * as THREE from "three";
import { createCharNormalMap } from "../../engine/liveChar";
import { applyKlausCharShader } from "../../engine/klausShade";

export type ZombieVariant = {
  hairStyle: "cap" | "spiky" | "tuft" | "messy";
  coatColor: string;
  skinColor?: string;
  headScale?: number;
  armStyle: "reach_droop" | "limp_hunch";
  /** Permanent eerie crooked neck angle (radians) */
  crookedTilt: number;
};

export type DrawZombieOpts = {
  view?: "front" | "back" | "profile";
  facing?: 1 | -1;
  /** Continuous shamble cycle 0..1 (0 = stationary swaying zombie, >0 = asymmetric limp-drag walk) */
  walkPhase?: number;
  headTilt?: number;
  bodyLean?: number;
  lookX?: number;
  lookY?: number;
  mouthOpen?: number;
  liveTime?: number;
  liveSeed?: number;
};

export const ZOMBIE_VARIANTS: ZombieVariant[] = [
  { hairStyle: "cap", coatColor: "#28303d", skinColor: "#d9e2e6", headScale: 1.04, armStyle: "reach_droop", crookedTilt: 0.16 },
  { hairStyle: "spiky", coatColor: "#232a36", skinColor: "#d1dbe0", headScale: 1.0, armStyle: "limp_hunch", crookedTilt: -0.18 },
  { hairStyle: "tuft", coatColor: "#2d3542", skinColor: "#d7e0e5", headScale: 0.98, armStyle: "reach_droop", crookedTilt: 0.14 },
  { hairStyle: "messy", coatColor: "#202733", skinColor: "#ced8de", headScale: 1.02, armStyle: "limp_hunch", crookedTilt: -0.15 },
  { hairStyle: "cap", coatColor: "#2a3240", skinColor: "#d6dfe4", headScale: 0.97, armStyle: "reach_droop", crookedTilt: 0.20 },
  { hairStyle: "spiky", coatColor: "#252d39", skinColor: "#d2dce2", headScale: 1.01, armStyle: "limp_hunch", crookedTilt: -0.13 },
];

const INK = "#12101c";
const OUTER_INK = 10.5;
const INNER_INK = 4.6;

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

/**
 * Nonlinear halting lurch curve for world-space zombie movement:
 * Each step lunges heavily forward during the lead-leg plant and stalls
 * while the stiff injured trailing leg drags along the ground.
 */
export function zombieLurchProgress(p: number, numSteps: number): number {
  const u = Math.max(0, Math.min(1, p));
  const scaled = u * numSteps;
  const whole = Math.floor(scaled);
  const frac = scaled - whole;
  const eased =
    frac < 0.42
      ? 0.78 * Math.sin((frac / 0.42) * (Math.PI * 0.5))
      : 0.78 + 0.22 * ((frac - 0.42) / 0.58);
  return Math.max(0, Math.min(1, (whole + eased) / numSteps));
}

// ============================================================================
// MODULAR BÉZIER ZOMBIE RIG NODES (Matches modernChar.ts Big–Medium–Small!)
//   ZERO <circle>, ZERO <ellipse>, ZERO symmetric rectangles!
//   Straight vs. Curve gaunt silhouettes + Silhouette Breakers + Variable Ink!
// ============================================================================

/** SMALL (~21% height): Gaunt limping/dragging tapered Bézier leg + scuffed wedge shoe */
function drawZombieLegNode(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  liftY: number,
  soleY: number,
  isProfile: boolean,
  isFar: boolean,
  isDragging: boolean
) {
  const footY = soleY - 22 - liftY;
  const dir = 1;
  // Stiff awkward forward/backward knee bend for zombie limp!
  const kneeX = hipX * 0.42 + footX * 0.58 + (isDragging ? -12 : 18);
  const kneeY = hipY * 0.48 + footY * 0.52;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = isFar ? "#141821" : "#1c222e";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;

  // Gaunt straight-vs-curve trouser leg
  ctx.beginPath();
  ctx.moveTo(hipX - 16, hipY - 6);
  ctx.lineTo(kneeX - 14, kneeY);
  ctx.bezierCurveTo(kneeX - 13, kneeY + 34, footX - 10, footY - 12, footX - 9, footY + 2);
  ctx.lineTo(footX + 10, footY + 2);
  ctx.lineTo(kneeX + 11, kneeY + 4);
  ctx.bezierCurveTo(hipX + 14, hipY + 46, hipX + 16, hipY + 12, hipX + 16, hipY - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Scuffed angular wedge boot/shoe pivoted at ankle
  ctx.save();
  ctx.translate(footX, footY);
  if (liftY > 4) ctx.rotate(-0.20);
  else if (isDragging) ctx.rotate(0.10);

  const fDir = isProfile ? dir : footX >= 300 ? 1 : -1;
  ctx.fillStyle = isFar ? "#12151d" : "#1a1f2b";
  ctx.beginPath();
  ctx.moveTo(-12 * fDir, -2);
  ctx.lineTo(-14 * fDir, 19);
  ctx.lineTo(35 * fDir, 19);
  ctx.bezierCurveTo(36 * fDir, 6, 24 * fDir, 0, 11 * fDir, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/** Articulated 2-segment crooked zombie coat sleeve + dead-weight drooping clawed hand */
function drawZombieArmNode(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  elX: number,
  elY: number,
  wrX: number,
  wrY: number,
  coatColor: string,
  skinColor: string,
  isFar: boolean,
  droopHandAngle: number
) {
  const u1x = elX - shX, u1y = elY - shY;
  const l1 = Math.max(1, Math.hypot(u1x, u1y));
  const d1x = u1x / l1, d1y = u1y / l1;
  const n1x = -d1y, n1y = d1x;

  const u2x = wrX - elX, u2y = wrY - elY;
  const l2 = Math.max(1, Math.hypot(u2x, u2y));
  const d2x = u2x / l2, d2y = u2y / l2;
  const n2x = -d2y, n2y = d2x;

  let bnx = n1x + n2x;
  let bny = n1y + n2y;
  const bl = Math.hypot(bnx, bny);
  if (bl > 0.2) { bnx /= bl; bny /= bl; } else { bnx = n1x; bny = n1y; }

  const shW = 19;
  const elW = 16;
  const wrW = 12;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Dead-weight drooping pale zombie hand (broken wrist angle!)
  ctx.save();
  ctx.translate(wrX, wrY);
  ctx.rotate(droopHandAngle);
  ctx.fillStyle = isFar ? shadeHex(skinColor, 0.80) : skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK * 0.82;
  ctx.beginPath();
  ctx.moveTo(-3, -8);
  ctx.lineTo(20, -6);
  // Crooked gaunt drooping fingers
  ctx.bezierCurveTo(32, -2, 34, 14, 24, 20);
  ctx.lineTo(14, 10);
  ctx.lineTo(12, 22);
  ctx.bezierCurveTo(4, 20, 0, 12, -3, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Sculpted 2-segment gaunt coat sleeve (straight bony top edge vs sagging cloth underside!)
  const sOutX = shX + n1x * shW, sOutY = shY + n1y * shW;
  const sInX = shX - n1x * shW, sInY = shY - n1y * shW;
  const eOutX = elX + bnx * elW, eOutY = elY + bny * elW;
  const eInX = elX - bnx * (elW + 4), eInY = elY - bny * (elW + 4);
  const wOutX = wrX + n2x * wrW, wOutY = wrY + n2y * wrW;
  const wInX = wrX - n2x * wrW, wInY = wrY - n2y * wrW;

  ctx.fillStyle = isFar ? shadeHex(coatColor, 0.74) : coatColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.beginPath();
  ctx.moveTo(sInX, sInY);
  ctx.bezierCurveTo(sInX - d1x * 18, sInY - d1y * 18, sOutX - d1x * 18, sOutY - d1y * 18, sOutX, sOutY);
  ctx.lineTo(eOutX, eOutY);
  ctx.lineTo(wOutX, wOutY);
  ctx.lineTo(wInX, wInY);
  ctx.bezierCurveTo((wInX + eInX) * 0.5 - n2x * 5, (wInY + eInY) * 0.5 - n2y * 5, eInX, eInY, eInX, eInY);
  ctx.bezierCurveTo((eInX + sInX) * 0.5 - n1x * 5, (eInY + sInY) * 0.5 - n1y * 5, sInX, sInY, sInX, sInY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thin interior cuff & elbow wrinkle
  ctx.strokeStyle = INK;
  ctx.lineWidth = INNER_INK;
  const cuffX = wrX - d2x * 15;
  const cuffY = wrY - d2y * 15;
  ctx.beginPath();
  ctx.moveTo(cuffX + n2x * wrW, cuffY + n2y * wrW);
  ctx.lineTo(cuffX - n2x * wrW, cuffY - n2y * wrW);
  ctx.moveTo(elX - bnx * 3, elY - bny * 3);
  ctx.lineTo(elX - bnx * (elW - 2), elY - bny * (elW - 2));
  ctx.stroke();

  ctx.restore();
}

/** BIG (~52% height): Hunched oversized trapezoidal 3-button tattered dark coat via asymmetric Béziers! */
function drawZombieTorsoNode(
  ctx: CanvasRenderingContext2D,
  v: ZombieVariant,
  cx: number,
  topY: number,
  botY: number,
  isProfile: boolean,
  isBack: boolean
) {
  const topW = isProfile ? 74 : 108;
  const botW = isProfile ? 88 : 126;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // SILHOUETTE BREAKER: Upturned hunched jagged coat collar behind neck!
  ctx.fillStyle = shadeHex(v.coatColor, 0.82);
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK * 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - topW * 0.72, topY + 12);
  ctx.lineTo(cx - topW * 0.86, topY - 38);
  ctx.bezierCurveTo(cx - 24, topY - 46, cx + 32, topY - 42, cx + topW * 0.72, topY - 26);
  ctx.lineTo(cx + topW * 0.62, topY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main hunched trapezoidal coat (curved hunchback vs straight slumped front!)
  const coatPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.78, topY + 12);
    // Hunched arched back silhouette (Curve!)
    ctx.bezierCurveTo(
      cx - botW * 1.14,
      topY + 115,
      cx - botW * 1.04,
      botY - 120,
      cx - botW * 0.90,
      botY - 10
    );
    // Subtle jagged tattered coat hem breaking bottom silhouette!
    ctx.lineTo(cx - botW * 0.42, botY + 12);
    ctx.lineTo(cx - botW * 0.14, botY - 4);
    ctx.lineTo(cx + botW * 0.34, botY + 14);
    ctx.lineTo(cx + botW * 0.92, botY - 8);
    // Straight slumped forward chest edge (Straight!)
    ctx.lineTo(cx + topW * 0.84, topY + 16);
    ctx.bezierCurveTo(cx + topW * 0.35, topY - 8, cx - topW * 0.35, topY - 10, cx - topW * 0.78, topY + 12);
    ctx.closePath();
  };

  coatPath();
  ctx.fillStyle = v.coatColor;
  ctx.fill();

  // Interior coat details (thin variable inner line weight!)
  ctx.save();
  ctx.clip();

  if (isBack) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx, topY + 24);
    ctx.bezierCurveTo(cx - 10, (topY + botY) * 0.5, cx - 6, botY - 50, cx - 2, botY + 12);
    ctx.stroke();
  } else {
    const px = isProfile ? cx + 44 : cx + 18;
    // Angular coat lapels
    ctx.fillStyle = shadeHex(v.coatColor, 0.76);
    ctx.strokeStyle = INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(px - 44, topY - 2);
    ctx.lineTo(px + 2, topY + 84);
    ctx.lineTo(px + 42, topY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center coat placket
    ctx.beginPath();
    ctx.moveTo(px + 2, topY + 84);
    ctx.lineTo(px - 4, botY + 10);
    ctx.stroke();

    // Signature 3 angular-styled coat buttons (drawn as crisp small diamonds/squares — zero circles!)
    ctx.fillStyle = "#8a96a3";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    for (const by of [topY + 128, topY + 194, topY + 260]) {
      ctx.beginPath();
      ctx.moveTo(px, by - 7);
      ctx.lineTo(px + 7, by);
      ctx.lineTo(px, by + 7);
      ctx.lineTo(px - 7, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  coatPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();

  ctx.restore();
}

/** MEDIUM (~25% height): Gaunt angular-curved Bézier zombie head pivoted at NECK BASE! */
function drawZombieHeadNode(
  ctx: CanvasRenderingContext2D,
  v: ZombieVariant,
  neckX: number,
  neckY: number,
  headTilt: number,
  isProfile: boolean,
  isBack: boolean,
  lookX: number,
  lookY: number,
  mouthOpen: number
) {
  const skin = v.skinColor ?? "#d7e0e5";
  const hs = v.headScale ?? 1.0;

  ctx.save();
  ctx.translate(neckX, neckY);
  ctx.rotate(headTilt);
  ctx.scale(hs, hs);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Thin gaunt zombie neck connecting hunched coat to tilted head
  ctx.fillStyle = shadeHex(skin, 0.84);
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK * 0.85;
  ctx.beginPath();
  ctx.moveTo(-18, 18);
  ctx.lineTo(-14, -26);
  ctx.lineTo(20, -26);
  ctx.lineTo(22, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head sits above neck pivot (~232 px tall -> ~25% figure height!)
  ctx.translate(isProfile ? 18 : 0, -112);

  if (isBack) {
    // Stylized back-of-head ears + dark hair dome + pale nape peek
    for (const side of [-1, 1]) {
      ctx.fillStyle = skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = OUTER_INK * 0.82;
      ctx.beginPath();
      ctx.moveTo(side * 94, -12);
      ctx.bezierCurveTo(side * 120, -20, side * 122, 20, side * 94, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const backPath = () => {
      ctx.beginPath();
      ctx.moveTo(-98, -22);
      ctx.bezierCurveTo(-104, -92, -52, -114, 0, -114);
      ctx.bezierCurveTo(54, -114, 104, -90, 98, -20);
      ctx.lineTo(84, 56);
      ctx.bezierCurveTo(60, 92, 26, 98, 0, 98);
      ctx.bezierCurveTo(-28, 98, -62, 90, -84, 56);
      ctx.closePath();
    };
    backPath();
    ctx.fillStyle = "#161a24";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = skin;
    ctx.fillRect(-100, 66, 200, 44);
    ctx.restore();
    backPath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUTER_INK;
    ctx.stroke();
    drawZombieHairExterior(ctx, v.hairStyle, false, true);
    ctx.restore();
    return;
  }

  // Gaunt asymmetric Bézier skull (hollow cheekbones + sharp jaw vs curved cranium!)
  const headPath = () => {
    ctx.beginPath();
    if (isProfile) {
      ctx.moveTo(74, -48);
      ctx.lineTo(88, -14);
      ctx.lineTo(114, 8);
      ctx.bezierCurveTo(114, 16, 102, 20, 86, 20);
      // Hollow sunken zombie cheek + sharp slack chin
      ctx.lineTo(84, 66);
      ctx.bezierCurveTo(78, 94, 50, 102, 16, 98);
      ctx.lineTo(-42, 76);
      ctx.bezierCurveTo(-114, 54, -122, -46, -78, -96);
      ctx.bezierCurveTo(-38, -124, 48, -112, 74, -48);
    } else {
      ctx.moveTo(-98, -26);
      ctx.bezierCurveTo(-102, -98, -44, -116, 14, -114);
      ctx.bezierCurveTo(68, -112, 98, -80, 96, -22);
      // Slight gaunt cheek pinch + angular chin!
      ctx.lineTo(88, 48);
      ctx.bezierCurveTo(78, 86, 46, 102, 12, 102);
      ctx.lineTo(-42, 92);
      ctx.bezierCurveTo(-82, 78, -98, 38, -98, -26);
    }
    ctx.closePath();
  };

  headPath();
  ctx.fillStyle = skin;
  ctx.fill();

  // Clip interior dark hair cap + jagged bangs
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#161a24";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK * 0.78;
  ctx.beginPath();
  ctx.moveTo(-124, -135);
  ctx.lineTo(124, -135);
  ctx.lineTo(124, -36);
  if (isProfile) {
    ctx.bezierCurveTo(72, -32, 48, -42, 26, -24);
    ctx.bezierCurveTo(-6, -18, -18, 12, -26, 32);
    ctx.bezierCurveTo(-44, 56, -58, 76, -74, 90);
    ctx.lineTo(-124, 90);
  } else {
    ctx.bezierCurveTo(78, -30, 56, -18, 36, -38);
    ctx.bezierCurveTo(14, -14, -10, -18, -22, -38);
    ctx.bezierCurveTo(-44, -16, -72, -18, -104, 8);
    ctx.lineTo(-124, 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  headPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();

  drawZombieHairExterior(ctx, v.hairStyle, isProfile, false);

  // Gaunt ear silhouette breaker
  const earX = isProfile ? -36 : -94;
  ctx.fillStyle = skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK * 0.82;
  ctx.beginPath();
  ctx.moveTo(earX + 4, -16);
  ctx.bezierCurveTo(earX - 22, -18, earX - 24, 24, earX + 4, 22);
  ctx.fill();
  ctx.stroke();

  // ---- ICONIC HOLLOW WIDE-OPEN UNBLINKING ZOMBIE EYES + SLACK JAW (ZERO circles/ellipses!) ----
  ctx.save();
  if (isProfile) {
    ctx.translate(48, 8);
    ctx.scale(0.68, 1.0);
  } else {
    ctx.translate(16, 8);
    ctx.scale(0.94, 1.0);
  }

  // Gaunt angular nose bridge in 3/4 (cleanly centered between & below eye sockets)
  if (!isProfile) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(1, 5);
    ctx.lineTo(9, 21);
    ctx.lineTo(-1, 25);
    ctx.stroke();
  }

  // Heavy dark sunken eye sockets + wide staring hollow white Bézier eyes + pinpoint pupils!
  const eyeSpread = isProfile ? 33 : 39;
  for (const ex of [-eyeSpread, eyeSpread]) {
    // Sunken dark socket (Bézier crescent bag around eye)
    ctx.fillStyle = "rgba(18, 22, 36, 0.46)";
    ctx.beginPath();
    ctx.moveTo(ex - 33, -2);
    ctx.bezierCurveTo(ex - 32, -30, ex + 30, -30, ex + 33, -2);
    ctx.bezierCurveTo(ex + 34, 32, ex - 34, 34, ex - 33, -2);
    ctx.closePath();
    ctx.fill();

    // Wide unblinking hollow white eye
    ctx.fillStyle = "#f2f6f8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(ex - 25, -4);
    ctx.bezierCurveTo(ex - 24, -24, ex + 24, -26, ex + 25, -4);
    ctx.bezierCurveTo(ex + 25, 20, ex - 25, 22, ex - 25, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pinpoint dead staring pupil
    const px = ex + lookX * 9;
    const py = -2 + lookY * 7;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(px - 6, py);
    ctx.bezierCurveTo(px - 6, py - 6.5, px + 6, py - 6.5, px + 6, py);
    ctx.bezierCurveTo(px + 6, py + 6.5, px - 6, py + 6.5, px - 6, py);
    ctx.closePath();
    ctx.fill();
  }

  // Slack parted hollow zombie jaw (asymmetric gaunt Bézier mouth!)
  const my = 48;
  const mh = 10 + mouthOpen * 16;
  ctx.fillStyle = "#141621";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-22, my);
  ctx.bezierCurveTo(-18, my - mh * 0.75, 18, my - mh * 0.9, 22, my + 2);
  ctx.bezierCurveTo(18, my + mh, -18, my + mh * 0.95, -22, my);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle gaunt jaw stubble speckles
  ctx.fillStyle = "rgba(18, 20, 30, 0.55)";
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 18 - 2, 74 - Math.abs(i) * 3, 3.6, 3.6);
  }

  ctx.restore();
  ctx.restore();
}

function drawZombieHairExterior(
  ctx: CanvasRenderingContext2D,
  style: ZombieVariant["hairStyle"],
  isProfile: boolean,
  isBack: boolean
) {
  ctx.save();
  if (isBack) ctx.scale(-1, 1);
  ctx.fillStyle = "#161a24";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const sx = isProfile ? -6 : 0;

  if (style === "spiky" || style === "messy") {
    ctx.beginPath();
    ctx.moveTo(-76 + sx, -82);
    ctx.bezierCurveTo(-78 + sx, -124, -48 + sx, -144, -26 + sx, -148);
    ctx.lineTo(-22 + sx, -112);
    ctx.bezierCurveTo(-4 + sx, -156, 30 + sx, -166, 52 + sx, -154);
    ctx.lineTo(38 + sx, -112);
    ctx.bezierCurveTo(60 + sx, -134, 84 + sx, -126, 92 + sx, -108);
    ctx.lineTo(72 + sx, -76);
    ctx.bezierCurveTo(14 + sx, -66, -34 + sx, -68, -76 + sx, -82);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-76 + sx, -82);
    ctx.bezierCurveTo(-78 + sx, -124, -48 + sx, -144, -26 + sx, -148);
    ctx.lineTo(-22 + sx, -112);
    ctx.bezierCurveTo(-4 + sx, -156, 30 + sx, -166, 52 + sx, -154);
    ctx.lineTo(38 + sx, -112);
    ctx.bezierCurveTo(60 + sx, -134, 84 + sx, -126, 92 + sx, -108);
    ctx.lineTo(72 + sx, -76);
    ctx.stroke();
  } else if (style === "tuft") {
    ctx.beginPath();
    ctx.moveTo(-26 + sx, -102);
    ctx.bezierCurveTo(-12 + sx, -148, 22 + sx, -152, 34 + sx, -134);
    ctx.lineTo(20 + sx, -100);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-26 + sx, -102);
    ctx.bezierCurveTo(-12 + sx, -148, 22 + sx, -152, 34 + sx, -134);
    ctx.lineTo(20 + sx, -100);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws the stylized Bézier Zombie with REAL ZOMBIE MECHANICS:
 *  - Asymmetric limp / drag-step shamble (heavy lead-leg lurch + dragging stiff back foot)
 *  - Hunched forward spine, crooked broken-neck head tilt, eerie involuntary head micro-twitch
 *  - Outstretched crooked reaching arms with dead-weight drooping wrists OR slack hunched arms
 *  - Matches modernChar.ts Big–Medium–Small proportions & Straight-vs-Curve Bézier aesthetic 100%!
 */
export function drawZombieChar(
  ctx: CanvasRenderingContext2D,
  v: ZombieVariant,
  opts: DrawZombieOpts = {}
) {
  const view = opts.view ?? "front";
  const facing = opts.facing ?? 1;
  const walk = opts.walkPhase ?? 0;
  const lt = opts.liveTime;
  const seed = opts.liveSeed ?? 0;

  const isWalking = walk > 0;
  const isProfile = view === "profile";
  const isBack = view === "back";

  // ---- ASYMMETRIC ZOMBIE LIMP / DRAG KINEMATICS ----
  let leadX = 0;
  let leadLift = 0;
  let dragX = 0;
  let limpDip = 0;
  let limpRoll = 0;
  let limpPitch = 0;

  if (isWalking) {
    const f = walk % 1;
    if (f < 0.42) {
      const u = f / 0.42;
      const s = Math.sin(u * Math.PI);
      leadX = -22 + u * 84;
      leadLift = s * 30;
      dragX = -50 + u * 12;
      limpDip = Math.sin(u * Math.PI * 0.85) * 24;
      limpRoll = 0.085 * Math.sin(u * Math.PI);
      limpPitch = 0.06 * Math.sin(u * Math.PI);
    } else {
      const u = (f - 0.42) / 0.58;
      leadX = 62 - u * 84;
      leadLift = 0;
      dragX = -38 + u * 52 - Math.sin(u * Math.PI) * 14;
      limpDip = (1 - u) * 16;
      limpRoll = -0.05 * Math.sin(u * Math.PI);
      limpPitch = -0.025 * Math.sin(u * Math.PI);
    }
  }

  let twitch = 0;
  let idleSway = 0;
  if (lt !== undefined) {
    const twCycle = (lt * 0.55 + seed * 0.73) % 1;
    if (twCycle > 0.86 && twCycle < 0.94) {
      twitch = Math.sin(((twCycle - 0.86) / 0.08) * Math.PI) * 0.14 * (seed % 2 > 1 ? 1 : -1);
    }
    idleSway = Math.sin(lt * 0.85 + seed * 1.4) * 0.03 + Math.sin(lt * 1.7 + seed) * 0.01;
  }

  const headTilt = (opts.headTilt ?? 0) + v.crookedTilt + twitch + limpRoll * 0.6;
  const hunchLean =
    (opts.bodyLean ?? 0) +
    (isProfile ? 0.16 : 0.0) +
    limpPitch +
    (!isProfile ? limpRoll + idleSway : 0);

  const skin = v.skinColor ?? "#d7e0e5";
  const soleY = 960;
  const cx = 300;
  const hipY = 754 + limpDip * 0.55;
  const torsoTop = 366 + limpDip * 0.7;
  const torsoBot = 762 + limpDip * 0.55;
  const shY = torsoTop + 58;
  const armBounce = isWalking ? limpDip * 0.65 : Math.sin((lt ?? 0) * 1.2 + seed) * 6;

  ctx.save();
  if (isProfile && facing === -1) {
    ctx.translate(600, 0);
    ctx.scale(-1, 1);
  }

  // Whole-body hunched limp pivot at soles (300, 960)
  ctx.translate(300, soleY);
  ctx.rotate(hunchLean);
  ctx.translate(-300, -soleY);

  // ---- 1. GAUNT LIMPING / DRAGGING LEGS NODE (SMALL: ~21% height) ----
  if (isProfile) {
    drawZombieLegNode(ctx, cx - 12, hipY, cx - 16 + dragX, 0, soleY, true, true, true);
    drawZombieLegNode(ctx, cx + 12, hipY, cx + 16 + leadX, leadLift, soleY, true, false, false);
  } else {
    const lDip = isWalking ? leadLift * 0.5 : 0;
    drawZombieLegNode(ctx, cx + 42, hipY, cx + 44, lDip, soleY, false, true, false);
    drawZombieLegNode(ctx, cx - 42, hipY, cx - 46, 0, soleY, false, false, true);
  }

  // ---- 2. FAR ZOMBIE ARM NODE ----
  if (isProfile) {
    if (v.armStyle === "reach_droop") {
      drawZombieArmNode(ctx, cx + 28, shY, cx + 114, shY + 14 + armBounce * 0.5, cx + 186, shY - 6 + armBounce, v.coatColor, skin, true, 0.85);
    } else {
      drawZombieArmNode(ctx, cx + 24, shY, cx + 82, shY + 116 + armBounce * 0.4, cx + 112, shY + 218 + armBounce * 0.6, v.coatColor, skin, true, 1.35);
    }
  } else {
    drawZombieArmNode(ctx, cx + 92, shY + 6, cx + 122, shY + 128 - armBounce * 0.35, cx + 104, shY + 242 - armBounce * 0.5, v.coatColor, skin, true, 1.65);
  }

  // ---- 3. HUNCHED TRAPEZOIDAL 3-BUTTON COAT NODE (BIG: ~52% height) ----
  drawZombieTorsoNode(ctx, v, cx, torsoTop, torsoBot, isProfile, isBack);

  // ---- 4. NEAR ZOMBIE ARM NODE ----
  if (isProfile) {
    if (v.armStyle === "reach_droop") {
      drawZombieArmNode(ctx, cx - 10, shY + 8, cx + 86, shY + 42 + armBounce * 0.6, cx + 162, shY + 24 + armBounce, v.coatColor, skin, false, 0.95);
    } else {
      drawZombieArmNode(ctx, cx - 12, shY + 8, cx + 44, shY + 132 + armBounce * 0.5, cx + 76, shY + 236 + armBounce * 0.7, v.coatColor, skin, false, 1.45);
    }
  } else {
    drawZombieArmNode(ctx, cx - 88, shY - 2, cx - 124, shY + 118 + armBounce * 0.4, cx - 106, shY + 232 + armBounce * 0.6, v.coatColor, skin, false, 1.45);
  }

  // ---- 5. CROOKED-NECK GAUNT ZOMBIE HEAD NODE (MEDIUM: ~25% height) ----
  drawZombieHeadNode(
    ctx,
    v,
    cx + (isProfile ? 24 : limpRoll * 32),
    torsoTop - 4,
    headTilt,
    isProfile,
    isBack,
    opts.lookX ?? 0,
    opts.lookY ?? 0,
    opts.mouthOpen ?? 0.32
  );

  ctx.restore();
}

export type LiveZombieCard = {
  variant: ZombieVariant;
  tex: THREE.CanvasTexture;
  normalTex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  depthMat: THREE.MeshDepthMaterial;
  distanceMat: THREE.MeshDistanceMaterial;
  update: (opts: DrawZombieOpts) => void;
  dispose: () => void;
};

export function createZombieCard(
  variant: ZombieVariant,
  emissiveIntensity = 0.14
): LiveZombieCard {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  // Matches the new Big–Medium–Small head & torso normal dome!
  const normalTex = createCharNormalMap(true);

  const mat = applyKlausCharShader(
    new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.58, 0.58),
      emissiveMap: tex,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity,
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.90,
      metalness: 0.0,
    })
  );

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });
  const distanceMat = new THREE.MeshDistanceMaterial({
    map: tex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });

  const update = (opts: DrawZombieOpts) => {
    ctx.clearRect(0, 0, 600, 1000);
    drawZombieChar(ctx, variant, opts);
    tex.needsUpdate = true;
  };

  const dispose = () => {
    tex.dispose();
    normalTex.dispose();
    mat.dispose();
    depthMat.dispose();
    distanceMat.dispose();
  };

  return { variant, tex, normalTex, mat, depthMat, distanceMat, update, dispose };
}
