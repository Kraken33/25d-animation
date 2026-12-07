/**
 * Stylized 2.5D Modular Character Rig (Canvas2D, 600x1000 design space, soles at y = 960).
 * Built 100% with asymmetric cubic Bézier curves (NO circles, NO ellipses, NO symmetric rectangles
 * for head, face, or torso!) following feature-animation design rules:
 *
 *  1. Big–Medium–Small Proportions:
 *       - BIG (~53% height): Sculpted trapezoidal oversized hoodie/jacket upper mass (y ~ 345..760)
 *       - MEDIUM (~24% height): Compact expressive angular-curved head (y ~ 115..335)
 *       - SMALL (~21% height): Slim tapered stylized legs & angled wedge sneakers (y ~ 745..960)
 *  2. Straight vs. Curve Contrast on every silhouette (jaw, back, sleeves, hood, hair, legs).
 *  3. Default 3/4 Turn + Silhouette Breakers: swept asymmetric hair tufts, protruding angular nose,
 *     chunky folded hood collar, sleeve cuffs & subtle hem drape.
 *  4. Variable-Weight Line Art: bold outer silhouette ink (10–11 px) + crisp thin interior seams (4–5 px),
 *     plus tonal depth shift separating far limb, torso, and near limb.
 *  5. Modular Joint-Pivoted Hierarchy:
 *       Pelvis -> Legs (hip/knee/ankle pivots)
 *       Pelvis -> Torso (spine pivot) -> Far Arm (shoulder pivot) -> Near Arm (shoulder pivot)
 *       Torso  -> Neck Pivot -> Head -> Hair -> Eyes Node & Mouth Node
 */

export const CHAR_INK = "#1d1126";

export type ModernExpr =
  | "neutral"
  | "deadpan"
  | "relieved_squeeze"
  | "happy_relief"
  | "nervous"
  | "suspicious"
  | "shock"
  | "talking"
  | "angry_panic"
  | "sad_plead"
  | "eyes_closed";

export type ArmPose =
  | "hips"
  | "idle"
  | "plead"
  | "hold_pass"
  | "hold_clipboard"
  | "reach_button"
  | "raise_right"
  | "point"
  | "grabbed";

export type CharView = "front" | "three_quarter" | "back" | "profile";

export type HairStyle =
  | "spiky_sweep"
  | "spiky_crown"
  | "messy_crop"
  | "side_part"
  | "scientist_part"
  | "bob"
  | "long_hair"
  | "commander_cap"
  | "guard_cap"
  | "scientist_bald"
  | "bun";

export type OutfitStyle =
  | "hoodie"
  | "zip_hoodie"
  | "lab_coat"
  | "commander"
  | "guard"
  | "sweater"
  | "dress";

export type BagStyle = "none" | "crossbody" | "backpack";

export type ModernCharConfig = {
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  topColor: string;
  collarColor: string;
  pantsColor: string;
  accentColor?: string;
  bag?: BagStyle;
  stubble?: "none" | "light" | "full" | "beard";
  underEyes?: boolean;
  glasses?: boolean;
  wristband?: string | null;
  headScale?: number;
};

export type DrawCharOpts = {
  view?: CharView;
  facing?: 1 | -1;
  expr?: ModernExpr;
  armPose?: ArmPose;
  blink?: boolean;
  sweat?: boolean;
  mouthOpen?: number;
  headTilt?: number;
  headShiftX?: number;
  walkPhase?: number;
  lookX?: number;
  lookY?: number;
  breath?: number;
  squash?: number;
  armOffsetL?: [number, number];
  armOffsetR?: [number, number];
  bodyLean?: number;
  liveTime?: number;
  liveSeed?: number;
};

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

// --- Preset Protagonist Candidates ---
export const HERO_VARIANTS: Record<"A" | "B" | "C", { name: string; label: string; cfg: ModernCharConfig }> = {
  A: {
    name: "Lukas",
    label: "A · Petrol-Hoodie + Crossbody",
    cfg: {
      skin: "#f6cda8",
      hairColor: "#33221c",
      hairStyle: "spiky_sweep",
      outfitStyle: "hoodie",
      topColor: "#2d8294",
      collarColor: "#8b98a8",
      pantsColor: "#252b3b",
      accentColor: "#f28c28",
      bag: "crossbody",
      stubble: "light",
      underEyes: false,
      glasses: false,
      wristband: "#3ef5a3",
    },
  },
  B: {
    name: "Max",
    label: "B · Terracotta-Hoodie + Rucksack",
    cfg: {
      skin: "#f4c8a2",
      hairColor: "#2a1d1a",
      hairStyle: "spiky_crown",
      outfitStyle: "hoodie",
      topColor: "#cf6236",
      collarColor: "#3e4656",
      pantsColor: "#242836",
      accentColor: "#e8eef5",
      bag: "backpack",
      stubble: "light",
      underEyes: false,
      glasses: false,
      wristband: "#4be1e8",
    },
  },
  C: {
    name: "Finn",
    label: "C · Ocker-Zip-Hoodie + Crossbody",
    cfg: {
      skin: "#f8d2ae",
      hairColor: "#3a281e",
      hairStyle: "messy_crop",
      outfitStyle: "zip_hoodie",
      topColor: "#cc8d2b",
      collarColor: "#7c8496",
      pantsColor: "#222738",
      accentColor: "#ff6b35",
      bag: "crossbody",
      stubble: "light",
      underEyes: false,
      glasses: false,
      wristband: "#3ef5a3",
    },
  },
};

const OUTER_INK = 10.5;
const INNER_INK = 4.6;

// ============================================================================
// MODULAR RIG NODES (Each node owns its own joint pivot & Bézier geometry!)
// ============================================================================

/**
 * SMALL (~21% height): Stylized tapered leg pivoted at the HIP joint `(hipX, hipY)`.
 * Straight vs. Curve contrast: crisp straight inner shin vs subtly curved outer calf,
 * ending in an angular sculpted wedge sneaker (zero circles/ellipses!).
 */
function drawLegNode(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  strideX: number,
  liftY: number,
  soleY: number,
  pantsColor: string,
  facingRight: boolean,
  isFar: boolean
) {
  const footX = hipX + strideX;
  const footY = soleY - 22 - liftY;
  const kneeX = hipX * 0.45 + footX * 0.55 + (facingRight ? 10 : -4);
  const kneeY = hipY * 0.48 + footY * 0.52;
  const dir = facingRight ? 1 : -1;

  ctx.save();
  // Tapered stylized trouser leg via Bézier (straight inner line vs curved outer thigh/calf!)
  ctx.fillStyle = isFar ? shadeHex(pantsColor, 0.78) : pantsColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.beginPath();
  // Top hip outer edge -> curved outer calf -> ankle outer
  ctx.moveTo(hipX - 18 * dir, hipY - 6);
  ctx.bezierCurveTo(
    hipX - 24 * dir,
    hipY + 58,
    kneeX - 16 * dir,
    kneeY + 34,
    footX - 10 * dir,
    footY + 2
  );
  // Ankle cuff straight across
  ctx.lineTo(footX + 12 * dir, footY + 2);
  // Straight crisp inner shin back up to hip
  ctx.bezierCurveTo(
    kneeX + 11 * dir,
    kneeY + 12,
    hipX + 16 * dir,
    hipY + 52,
    hipX + 18 * dir,
    hipY - 6
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stylized angular wedge sneaker (pivoted at ankle `(footX, footY)`!)
  ctx.save();
  ctx.translate(footX, footY);
  if (liftY > 4) ctx.rotate(-dir * Math.min(0.24, liftY * 0.008));

  ctx.fillStyle = isFar ? "#1a1e29" : "#252b38";
  ctx.beginPath();
  ctx.moveTo(-13 * dir, -2);
  // Straight heel back
  ctx.lineTo(-15 * dir, 19);
  // Flat crisp sole extending forward
  ctx.lineTo(36 * dir, 19);
  // Curved angular toe box sweeping back to ankle collar
  ctx.bezierCurveTo(38 * dir, 6, 26 * dir, 0, 12 * dir, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thin crisp sole stripe (variable interior weight)
  ctx.strokeStyle = "#8a94a8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-11 * dir, 15);
  ctx.lineTo(32 * dir, 15);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

/**
 * Articulated stylized arm pivoted at SHOULDER `(shX, shY)` -> ELBOW `(elX, elY)` -> WRIST `(wrX, wrY)`.
 * Proper 2-segment joint normals + smooth rounded shoulder cap that tucks seamlessly into the hoodie,
 * Straight vs. Curve sleeve contrast, cuffed wrist + sculpted angular hand (zero boxy corners!).
 */
function drawArmNode(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  elX: number,
  elY: number,
  wrX: number,
  wrY: number,
  sleeveColor: string,
  skinColor: string,
  isFar: boolean,
  wristband?: string | null
) {
  // Segment 1 (shoulder -> elbow) & Segment 2 (elbow -> wrist) unit normals
  const u1x = elX - shX, u1y = elY - shY;
  const l1 = Math.max(1, Math.hypot(u1x, u1y));
  const d1x = u1x / l1, d1y = u1y / l1;
  const n1x = -d1y, n1y = d1x;

  const u2x = wrX - elX, u2y = wrY - elY;
  const l2 = Math.max(1, Math.hypot(u2x, u2y));
  const d2x = u2x / l2, d2y = u2y / l2;
  const n2x = -d2y, n2y = d2x;

  // Smooth bisector normal at elbow (never pinches on sharp bends like hands-on-hips or plead!)
  let bnx = n1x + n2x;
  let bny = n1y + n2y;
  const bl = Math.hypot(bnx, bny);
  if (bl > 0.2) {
    bnx /= bl;
    bny /= bl;
  } else {
    bnx = n1x;
    bny = n1y;
  }

  const shW = 22;
  const elW = 19;
  const wrW = 14;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Stylized sculpted hand (pivoted at wrist `(wrX, wrY)`)
  const handAngle = Math.atan2(u2y, u2x);
  ctx.save();
  ctx.translate(wrX, wrY);
  ctx.rotate(handAngle);
  ctx.fillStyle = isFar ? shadeHex(skinColor, 0.86) : skinColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.88;
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.lineTo(20, -8);
  ctx.bezierCurveTo(30, -5, 30, 8, 20, 11);
  ctx.lineTo(9, 11);
  ctx.bezierCurveTo(8, 18, 0, 18, -3, 12);
  ctx.lineTo(-4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Sculpted 2-segment hoodie sleeve with rounded shoulder cap (Straight outer edge vs Curved inner drape!)
  const sOutX = shX + n1x * shW, sOutY = shY + n1y * shW;
  const sInX = shX - n1x * shW, sInY = shY - n1y * shW;
  const eOutX = elX + bnx * elW, eOutY = elY + bny * elW;
  const eInX = elX - bnx * (elW + 4), eInY = elY - bny * (elW + 4);
  const wOutX = wrX + n2x * wrW, wOutY = wrY + n2y * wrW;
  const wInX = wrX - n2x * wrW, wInY = wrY - n2y * wrW;

  ctx.fillStyle = isFar ? shadeHex(sleeveColor, 0.78) : sleeveColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.beginPath();
  // Smooth rounded shoulder cap curving organically around shoulder pivot!
  ctx.moveTo(sInX, sInY);
  ctx.bezierCurveTo(
    sInX - d1x * 22,
    sInY - d1y * 22,
    sOutX - d1x * 22,
    sOutY - d1y * 22,
    sOutX,
    sOutY
  );
  // Decisive straight-angled outer upper-arm & forearm (Straight!)
  ctx.lineTo(eOutX, eOutY);
  ctx.lineTo(wOutX, wOutY);
  // Crisp cuffed wrist end
  ctx.lineTo(wInX, wInY);
  // Plush curved inner sleeve drape sweeping past elbow back to shoulder (Curve!)
  ctx.bezierCurveTo(
    (wInX + eInX) * 0.5 - n2x * 6,
    (wInY + eInY) * 0.5 - n2y * 6,
    eInX - bnx * 4,
    eInY - bny * 4,
    eInX,
    eInY
  );
  ctx.bezierCurveTo(
    (eInX + sInX) * 0.5 - n1x * 6,
    (eInY + sInY) * 0.5 - n1y * 6,
    sInX - n1x * 3,
    sInY - n1y * 3,
    sInX,
    sInY
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thin interior cuff seam & clean inside elbow crease (guaranteed inside sleeve!)
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = INNER_INK;
  const cuffX = wrX - d2x * 18;
  const cuffY = wrY - d2y * 18;
  ctx.beginPath();
  ctx.moveTo(cuffX + n2x * wrW, cuffY + n2y * wrW);
  ctx.lineTo(cuffX - n2x * wrW, cuffY - n2y * wrW);
  ctx.moveTo(elX - bnx * 3, elY - bny * 3);
  ctx.lineTo(elX - bnx * (elW - 3), elY - bny * (elW - 3));
  ctx.stroke();

  // Optional biometric wristband
  if (wristband) {
    ctx.save();
    ctx.translate(cuffX, cuffY);
    ctx.rotate(handAngle);
    ctx.fillStyle = "#181d26";
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -15);
    ctx.lineTo(8, -15);
    ctx.lineTo(8, 15);
    ctx.lineTo(-8, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = wristband;
    ctx.fillRect(-4, -8, 8, 16);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * BIG (~53% height): Oversized trapezoidal stylized hoodie/coat torso built with asymmetric Béziers!
 * Straight vs. Curve contrast: crisp straight slanted back/shoulder vs lush curved front chest drape,
 * chunky folded hood collar silhouette breaker, diagonal zipper & asymmetric kangaroo pocket.
 */
function drawTorsoNode(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  cx: number,
  topY: number,
  botY: number,
  isProfile: boolean,
  isBack: boolean,
  turn34: number, // 0.35 for subtle default 3/4, 0.72 for strong 3/4, 1.0 for profile
  breath: number
) {
  const bExpand = breath * 6;
  const topW = (isProfile ? 76 : 114) + bExpand * 0.6;
  const botW = (isProfile ? 94 : 138) + bExpand;
  const hemY = botY;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. BIG SILHOUETTE BREAKER: Chunky back hood mass peeking behind the neck/back-shoulder!
  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie") {
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.beginPath();
    if (isBack) {
      // Sculpted trapezoidal hood resting boldly across upper back
      ctx.moveTo(cx - 86, topY - 10);
      ctx.bezierCurveTo(cx - 98, topY + 62, cx - 44, topY + 114, cx + 6, topY + 112);
      ctx.bezierCurveTo(cx + 68, topY + 110, cx + 96, topY + 56, cx + 84, topY - 10);
      ctx.bezierCurveTo(cx + 34, topY - 34, cx - 38, topY - 34, cx - 86, topY - 10);
    } else {
      // Asymmetric back-of-hood hump jutting out behind the back shoulder (strong 3/4 silhouette breaker!)
      ctx.moveTo(cx - topW * 0.85, topY + 10);
      ctx.bezierCurveTo(
        cx - topW * 1.18,
        topY - 22,
        cx - topW * 0.78,
        topY - 62,
        cx - topW * 0.14,
        topY - 46
      );
      ctx.lineTo(cx + topW * 0.56, topY - 24);
      ctx.lineTo(cx + topW * 0.62, topY + 26);
      ctx.lineTo(cx - topW * 0.76, topY + 32);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. MAIN TRAPEZOIDAL TORSO MASS (Asymmetric Straight-vs-Curve Bézier silhouette!)
  const torsoPath = () => {
    ctx.beginPath();
    if (cfg.outfitStyle === "dress") {
      ctx.moveTo(cx - topW * 0.76, topY + 8);
      ctx.bezierCurveTo(cx - 10, topY - 12, cx + 22, topY - 10, cx + topW * 0.78, topY + 12);
      ctx.bezierCurveTo(cx + botW * 1.08, topY + 140, cx + botW * 1.24, hemY - 40, cx + botW * 1.16, hemY + 22);
      ctx.bezierCurveTo(cx + 28, hemY + 42, cx - 42, hemY + 38, cx - botW * 1.10, hemY + 18);
      ctx.lineTo(cx - topW * 0.76, topY + 8);
    } else {
      // Top-left back shoulder -> straight crisp angled back -> flared lower hem -> curved front chest!
      ctx.moveTo(cx - topW * 0.82, topY + 12);
      // Straight decisive back/left silhouette edge (Straight!)
      ctx.lineTo(cx - botW * 0.94, hemY - 36);
      // Subtle angled hem notch & wide ribbed waist sweep
      ctx.bezierCurveTo(
        cx - botW * 0.96,
        hemY - 6,
        cx - botW * 0.68,
        hemY + 12,
        cx - botW * 0.25,
        hemY + 14
      );
      ctx.bezierCurveTo(
        cx + botW * 0.36,
        hemY + 16,
        cx + botW * 0.88,
        hemY + 4,
        cx + botW * 0.94,
        hemY - 28
      );
      // Lush sweeping curved front chest/belly edge (Curve!)
      ctx.bezierCurveTo(
        cx + botW * 1.02,
        topY + 215,
        cx + topW * 1.06,
        topY + 82,
        cx + topW * 0.82,
        topY + 14
      );
      // Asymmetric angled shoulder line
      ctx.bezierCurveTo(
        cx + topW * 0.35,
        topY - 8,
        cx - topW * 0.35,
        topY - 8,
        cx - topW * 0.82,
        topY + 12
      );
    }
    ctx.closePath();
  };

  torsoPath();
  ctx.fillStyle = cfg.topColor;
  ctx.fill();

  // Clip interior garment details (thin interior line weight!)
  ctx.save();
  ctx.clip();

  // Ribbed bottom hoodie waistband band (subtle darker value shift!)
  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie" || cfg.outfitStyle === "sweater") {
    ctx.fillStyle = shadeHex(cfg.topColor, 0.86);
    ctx.beginPath();
    ctx.moveTo(cx - botW * 1.1, hemY - 40);
    ctx.bezierCurveTo(cx, hemY - 28, cx + botW * 0.5, hemY - 30, cx + botW * 1.1, hemY - 42);
    ctx.lineTo(cx + botW * 1.1, hemY + 40);
    ctx.lineTo(cx - botW * 1.1, hemY + 40);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx - botW, hemY - 40);
    ctx.bezierCurveTo(cx, hemY - 28, cx + botW * 0.5, hemY - 30, cx + botW, hemY - 42);
    ctx.stroke();
  }

  const centerShift = isBack ? 0 : turn34 * (isProfile ? 58 : 44);
  const px = cx + centerShift;

  if (isBack) {
    // Crisp thin center back seam + subtle shoulder fold
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx, topY + 95);
    ctx.bezierCurveTo(cx - 2, (topY + hemY) * 0.52, cx + 2, hemY - 60, cx, hemY - 40);
    ctx.stroke();
  } else if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie") {
    // Subtle angled front zipper line following chest curve
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    if (cfg.outfitStyle === "zip_hoodie") {
      ctx.beginPath();
      ctx.moveTo(px, topY + 24);
      ctx.bezierCurveTo(px + 10, topY + 145, px + 8, hemY - 120, px - 2, hemY - 40);
      ctx.stroke();
    }

    // Asymmetric curved white hoodie drawstrings breaking vertically across chest!
    ctx.strokeStyle = "#f2efe8";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(px - 18, topY + 22);
    ctx.bezierCurveTo(px - 26, topY + 68, px - 18, topY + 102, px - 22, topY + 126);
    if (!isProfile) {
      ctx.moveTo(px + 16, topY + 22);
      ctx.bezierCurveTo(px + 24, topY + 62, px + 18, topY + 96, px + 22, topY + 114);
    }
    ctx.stroke();

    // Stylized angled kangaroo pocket (Straight top vs curved side opening!)
    ctx.fillStyle = shadeHex(cfg.topColor, 0.91);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    const pTop = hemY - 160;
    const pBot = hemY - 40;
    ctx.beginPath();
    if (isProfile) {
      ctx.moveTo(cx - 4, pTop);
      ctx.lineTo(cx + 88, pTop - 6);
      ctx.lineTo(cx + 96, pBot);
      ctx.lineTo(cx - 14, pBot);
    } else {
      ctx.moveTo(px - 66, pTop + 4);
      ctx.lineTo(px + 62, pTop - 2);
      ctx.bezierCurveTo(px + 80, pTop + 44, px + 92, pBot - 24, px + 84, pBot);
      ctx.lineTo(px - 88, pBot);
      ctx.bezierCurveTo(px - 92, pBot - 30, px - 78, pTop + 46, px - 66, pTop + 4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle interior cloth drape fold near chest/armpit
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK * 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.56, topY + 95);
    ctx.bezierCurveTo(cx - topW * 0.34, topY + 114, cx - topW * 0.20, topY + 132, cx - topW * 0.28, topY + 148);
    ctx.stroke();
  } else if (cfg.outfitStyle === "sweater") {
    // Cozy sculpted cardigan placket + V-neck collar + crisp thin button lines
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(px - 42, topY + 2);
    ctx.lineTo(px + 4, topY + 76);
    ctx.lineTo(px + 44, topY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(px + 4, topY + 76);
    ctx.bezierCurveTo(px + 10, topY + 180, px + 6, hemY - 100, px, hemY - 40);
    ctx.stroke();
  }

  // Bag straps if any
  if (cfg.bag === "crossbody") {
    ctx.strokeStyle = "#181a24";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.65, topY - 4);
    ctx.bezierCurveTo(cx - 10, topY + 130, cx + 48, hemY - 120, cx + botW * 0.88, hemY - 42);
    ctx.stroke();
  }

  ctx.restore(); // end torso clip

  // Bold variable outer torso silhouette outline!
  torsoPath();
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();

  // 3. FRONT FOLDED COLLAR / HOOD RIM (overlaps top of chest for layered 3D depth!)
  if (!isBack && (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie")) {
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.92;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.66, topY - 8);
    // Straight upper collar shelf -> curved lower drape wrapping around front throat!
    ctx.lineTo(cx + topW * 0.68, topY - 6);
    ctx.bezierCurveTo(
      cx + topW * 0.80,
      topY + 24,
      cx + topW * 0.42,
      topY + 46,
      px,
      topY + 44
    );
    ctx.bezierCurveTo(
      cx - topW * 0.52,
      topY + 46,
      cx - topW * 0.82,
      topY + 24,
      cx - topW * 0.66,
      topY - 8
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner thin collar fold crease
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.44, topY + 16);
    ctx.bezierCurveTo(cx - 8, topY + 28, cx + 26, topY + 26, cx + topW * 0.42, topY + 14);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * MEDIUM (~24% height): Stylized asymmetric Bézier head pivoted at the NECK BASE `(neckX, neckY)`!
 * ZERO circles or ellipses!
 *   - Straight vs. Curve: crisp angular cheekbone/jawline on front edge vs smooth curved cranium in back.
 *   - Silhouette Breakers: protruding sculpted angular nose, asymmetric ear, swept curved hair locks!
 */
function drawHeadNode(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  neckX: number,
  neckY: number,
  headTilt: number,
  headShiftX: number,
  isProfile: boolean,
  isBack: boolean,
  turn34: number,
  expr: ModernExpr,
  blink: boolean,
  mouthOpen: number,
  lookX: number,
  lookY: number,
  sweat: boolean,
  liveT: number | null
) {
  const sc = cfg.headScale ?? 1.0;

  ctx.save();
  // Pivot cleanly at the NECK JOINT so head tilts & nods feel anatomically grounded!
  ctx.translate(neckX + headShiftX * 14, neckY);
  ctx.rotate(headTilt);
  ctx.scale(sc, sc);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Neck cylinder stub (short stylized straight-vs-curved neck connecting head to collar)
  ctx.fillStyle = shadeHex(cfg.skin, 0.90);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.9;
  ctx.beginPath();
  ctx.moveTo(-24, 16);
  ctx.lineTo(-22, -26);
  ctx.lineTo(24, -26);
  ctx.bezierCurveTo(26, -8, 28, 6, 26, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head center sits cleanly ABOVE the neck pivot at `(0, -112)` (~225 px tall -> ~24% of figure height!)
  ctx.translate(0, -112);

  // Back hair drape for bob/long_hair
  if (cfg.hairStyle === "long_hair" || cfg.hairStyle === "bob") {
    const hDrop = cfg.hairStyle === "long_hair" ? 138 : 88;
    ctx.fillStyle = cfg.hairColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.beginPath();
    ctx.moveTo(-104, -20);
    ctx.bezierCurveTo(-124, 40, -116, hDrop - 12, -88, hDrop);
    ctx.lineTo(86, hDrop - 8);
    ctx.bezierCurveTo(108, hDrop - 30, 108, 30, 94, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // ---- BACK VIEW ----
  if (isBack) {
    // Left & right stylized Bézier ears peeking cleanly from back of head
    for (const side of [-1, 1]) {
      ctx.fillStyle = cfg.skin;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = OUTER_INK * 0.85;
      ctx.beginPath();
      ctx.moveTo(side * 96, -14);
      ctx.bezierCurveTo(side * 124, -22, side * 126, 22, side * 98, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Asymmetric Bézier back-of-head silhouette (curved crown tapering into neat angular jawline/nape)
    const backHeadPath = () => {
      ctx.beginPath();
      ctx.moveTo(-98, -22);
      ctx.bezierCurveTo(-104, -92, -52, -114, 0, -114);
      ctx.bezierCurveTo(54, -114, 104, -90, 98, -20);
      ctx.lineTo(86, 54);
      ctx.bezierCurveTo(64, 90, 30, 98, 0, 98);
      ctx.bezierCurveTo(-32, 98, -66, 88, -86, 54);
      ctx.closePath();
    };
    backHeadPath();
    ctx.fillStyle = cfg.hairStyle === "scientist_bald" ? cfg.skin : cfg.hairColor;
    ctx.fill();

    // Clean warm nape peek at bottom
    if (cfg.hairStyle !== "scientist_bald") {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = cfg.skin;
      ctx.beginPath();
      ctx.moveTo(-100, 68);
      ctx.bezierCurveTo(-30, 74, 30, 74, 100, 68);
      ctx.lineTo(100, 110);
      ctx.lineTo(-100, 110);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = INNER_INK;
      ctx.beginPath();
      ctx.moveTo(-96, 68);
      ctx.bezierCurveTo(-30, 74, 30, 74, 96, 68);
      ctx.stroke();
      ctx.restore();
    }

    backHeadPath();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.stroke();

    drawStylizedHairExterior(ctx, cfg, false, true);
    ctx.restore();
    return;
  }

  // ---- 3/4 & PROFILE BÉZIER HEAD SILHOUETTE (ZERO circles/ellipses!) ----
  // Straight vs. Curve:
  //   - Back of skull (-X): lush smooth convex curve
  //   - Front cheek & jaw (+X): decisive straight/angular cheekbone tapering to a chiseled chin!
  //   - Silhouette breaker: protruding angular stylized nose integrated on the 3/4 or profile edge!
  const headPath = () => {
    ctx.beginPath();
    if (isProfile) {
      // Top of forehead -> straight angular brow -> protruding stylized nose -> crisp chin -> curved back skull!
      ctx.moveTo(74, -46);
      // Straight brow bridge stepping out into angular stylized nose
      ctx.lineTo(86, -12);
      ctx.lineTo(114, 10);
      ctx.bezierCurveTo(116, 18, 106, 22, 88, 22);
      // Upper lip & decisive straight angular chin/jaw
      ctx.lineTo(84, 58);
      ctx.bezierCurveTo(80, 84, 56, 94, 18, 92);
      // Clean straight underside of jaw back toward ear/nape
      ctx.lineTo(-42, 74);
      // Lush smooth curved back of cranium sweeping over top!
      ctx.bezierCurveTo(-114, 54, -122, -46, -78, -94);
      ctx.bezierCurveTo(-38, -124, 46, -112, 74, -46);
    } else {
      // Dynamic 3/4 asymmetric head (Straight angular front cheek/jaw vs smooth curved back cranium!)
      const fx = 92 + turn34 * 8;
      ctx.moveTo(-98, -28);
      // Lush smooth convex cranium sweeping across top
      ctx.bezierCurveTo(-102, -98, -46, -116, 14, -114);
      ctx.bezierCurveTo(68, -112, fx, -82, fx - 2, -24);
      // Decisive straight-angled front cheek & chiseled 3/4 jawline
      ctx.lineTo(fx - 8, 42);
      ctx.bezierCurveTo(fx - 14, 78, 52, 96, 14, 96);
      // Straight angled under-chin sweeping left to curved back-jaw
      ctx.lineTo(-44, 86);
      ctx.bezierCurveTo(-84, 74, -98, 36, -98, -28);
    }
    ctx.closePath();
  };

  // Fill clean skin base (real 3D Klaus normalMap + lights provide directional shading!)
  headPath();
  ctx.fillStyle = cfg.skin;
  ctx.fill();

  // Clip interior head details (jaw stubble, beard, sculpted wavy bangs)
  ctx.save();
  ctx.clip();

  // Stylized light jaw stubble along the angular 3/4 jawline
  if (cfg.stubble === "light" || cfg.stubble === "full") {
    ctx.fillStyle = "#342029";
    const count = cfg.stubble === "full" ? 26 : 18;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const sx = isProfile
        ? -24 + u * 102
        : -70 + u * 148;
      const curveY = isProfile
        ? 72 + Math.sin(u * Math.PI) * 16 - u * 6
        : 64 + Math.sin(u * Math.PI) * 24;
      const jx = ((i * 29) % 7) - 3;
      const jy = ((i * 19) % 7) - 3;
      ctx.fillRect(sx + jx, curveY + jy, 4.2, 4.2);
      if (i % 2 === 0) {
        ctx.fillRect(sx + jx * 0.6, curveY - 10 + jy, 3.4, 3.4);
      }
    }
  } else if (cfg.stubble === "beard") {
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath();
    ctx.moveTo(-102, 22);
    ctx.bezierCurveTo(-20, 42, 42, 40, 108, 22);
    ctx.lineTo(108, 114);
    ctx.lineTo(-102, 114);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted interior hair cap + asymmetric wavy bangs (Straight vs. Curve!)
  drawStylizedHairInterior(ctx, cfg, isProfile, turn34);
  ctx.restore(); // end head clip

  // Bold variable outer head silhouette outline
  headPath();
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();

  // SILHOUETTE BREAKER: Sculpted swept exterior hair locks breaking cleanly past the crown!
  drawStylizedHairExterior(ctx, cfg, isProfile, false);

  // SILHOUETTE BREAKER: Stylized back/side ear with crisp thin interior crease!
  const earX = isProfile ? -36 : -94;
  const earY = isProfile ? 10 : 6;
  ctx.fillStyle = cfg.skin;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.85;
  ctx.beginPath();
  ctx.moveTo(earX + 4, earY - 22);
  ctx.bezierCurveTo(earX - 24, earY - 24, earX - 26, earY + 24, earX + 4, earY + 22);
  if (isProfile) {
    ctx.bezierCurveTo(earX + 10, earY + 12, earX + 10, earY - 12, earX + 4, earY - 22);
  }
  ctx.fill();
  ctx.stroke();
  // Thin interior ear fold
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = INNER_INK;
  ctx.beginPath();
  ctx.moveTo(earX - 3, earY - 9);
  ctx.bezierCurveTo(earX - 13, earY - 6, earX - 13, earY + 10, earX - 2, earY + 9);
  ctx.stroke();

  // ---- FACE SUB-NODES (Eyes Node + Nose + Mouth Node shifted cleanly in 3/4 space!) ----
  ctx.save();
  if (isProfile) {
    ctx.translate(54, 4);
    ctx.scale(0.68, 1.0);
  } else {
    ctx.translate(18 + turn34 * 16, 4);
    ctx.scale(0.92, 1.0);
  }

  // Stylized angular 3/4 nose (thin crisp interior line — NO nose needed in profile since it's in the silhouette!)
  if (!isProfile) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK * 1.15;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(22, 12);
    ctx.lineTo(8, 17);
    ctx.stroke();
  }

  // Eyes Node + Mouth Node
  drawEyesNode(ctx, expr, blink, mouthOpen, lookX, lookY, liveT);
  drawMouthNode(ctx, expr, mouthOpen, liveT);

  // Optional stylized angular-round glasses
  if (cfg.glasses) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    for (const gx of [-34, 34]) {
      ctx.beginPath();
      ctx.moveTo(gx - 24, -14);
      ctx.lineTo(gx + 24, -14);
      ctx.bezierCurveTo(gx + 28, 12, gx + 18, 22, gx, 22);
      ctx.bezierCurveTo(gx - 18, 22, gx - 28, 12, gx - 24, -14);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(10, -6);
    ctx.stroke();
  }
  ctx.restore();

  // Stylized teardrop sweat drop (Bézier!)
  if (sweat) {
    ctx.save();
    ctx.translate(-56, -42);
    ctx.fillStyle = "#b8e7ff";
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.bezierCurveTo(10, -2, 14, 10, 0, 16);
    ctx.bezierCurveTo(-14, 10, -10, -2, 0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // end head pivot
}

/** Sculpted interior hair cap & asymmetric wavy bangs (Straight vs. Curve!) */
function drawStylizedHairInterior(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  isProfile: boolean,
  turn34: number
) {
  if (cfg.hairStyle === "scientist_bald") return;
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.78;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-125, -135);
  ctx.lineTo(125, -135);
  ctx.lineTo(125, -36);

  if (isProfile) {
    // Dynamic side-profile hairline: swept front fringe -> straight sideburn angle -> curving down back of head!
    ctx.bezierCurveTo(78, -32, 54, -46, 36, -24);
    ctx.lineTo(14, -36);
    ctx.bezierCurveTo(-10, -22, -16, 4, -22, 24);
    ctx.lineTo(-34, 16);
    ctx.bezierCurveTo(-48, 48, -58, 72, -74, 88);
    ctx.lineTo(-125, 88);
  } else if (cfg.hairStyle === "messy_crop" || cfg.hairStyle === "spiky_sweep" || cfg.hairStyle === "spiky_crown") {
    // Asymmetric swept 3/4 bangs: crisp angular tips alternating with curved locks!
    const sh = turn34 * 12;
    ctx.bezierCurveTo(86 + sh, -34, 62 + sh, -16, 46 + sh, -38);
    ctx.bezierCurveTo(26 + sh, -8, 6 + sh, -14, -4 + sh, -40);
    ctx.bezierCurveTo(-24 + sh, -10, -48 + sh, -18, -62 + sh, -36);
    ctx.bezierCurveTo(-78, -14, -92, 4, -104, 12);
    ctx.lineTo(-125, 12);
  } else {
    // Side-part / bob / neat wave
    ctx.bezierCurveTo(64, -22, 22, -46, -12, -32);
    ctx.bezierCurveTo(-52, -14, -84, -16, -125, -4);
  }

  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/**
 * SILHOUETTE BREAKER: Swept asymmetric hair locks breaking boldly past the top skull contour!
 * Seamless fill fusing into the hair cap + variable bold outer contour only (zero inner seam!).
 */
function drawStylizedHairExterior(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  isProfile: boolean,
  isBack: boolean
) {
  if (cfg.hairStyle === "scientist_bald") return;

  if (cfg.hairStyle === "commander_cap" || cfg.hairStyle === "guard_cap") {
    const capCol = cfg.hairStyle === "commander_cap" ? "#4a5d3b" : "#1c2436";
    ctx.fillStyle = capCol;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    ctx.beginPath();
    ctx.moveTo(-98, -48);
    ctx.bezierCurveTo(-92, -124, 72, -126, 98, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#141822";
    ctx.beginPath();
    ctx.moveTo(-18, -54);
    ctx.lineTo(118, -44);
    ctx.bezierCurveTo(112, -26, 48, -28, -18, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (cfg.hairStyle === "side_part") {
    // Subtle asymmetric cowlick tuft breaking top-right crown for Neighbor/supporting cast
    ctx.save();
    ctx.fillStyle = cfg.hairColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.95;
    ctx.beginPath();
    ctx.moveTo(-24, -104);
    ctx.bezierCurveTo(-4, -138, 36, -140, 56, -118);
    ctx.bezierCurveTo(38, -108, 22, -102, 34, -96);
    ctx.bezierCurveTo(10, -90, -10, -92, -24, -104);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -104);
    ctx.bezierCurveTo(-4, -138, 36, -140, 56, -118);
    ctx.bezierCurveTo(38, -108, 22, -102, 34, -96);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Signature asymmetric swept messy/spiky silhouette-breaker tufts (Straight underside vs Curved upper sweep!)
  const flip = isBack ? -1 : 1;
  ctx.save();
  ctx.scale(flip, 1);
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const shiftX = isProfile ? -8 : 0;
  ctx.beginPath();
  ctx.moveTo(-78 + shiftX, -82);
  // Lock 1 (back-left): curved rising sweep -> straight crisp back-cut
  ctx.bezierCurveTo(-82 + shiftX, -124, -56 + shiftX, -146, -34 + shiftX, -152);
  ctx.lineTo(-26 + shiftX, -116);
  // Lock 2 (hero tall sweeping crest): lush convex upper arc -> straight angular front edge!
  ctx.bezierCurveTo(-6 + shiftX, -162, 34 + shiftX, -174, 58 + shiftX, -164);
  ctx.lineTo(42 + shiftX, -114);
  // Lock 3 (forward cowlick breaking right silhouette): curved arc -> crisp tip!
  ctx.bezierCurveTo(64 + shiftX, -138, 92 + shiftX, -132, 98 + shiftX, -114);
  ctx.lineTo(74 + shiftX, -76);
  // Close seamlessly inside hair cap (filled only!)
  ctx.bezierCurveTo(18 + shiftX, -66, -34 + shiftX, -68, -78 + shiftX, -82);
  ctx.closePath();
  ctx.fill();

  // Stroke ONLY the outer crest so hair locks fuse seamlessly with zero inner seam!
  ctx.beginPath();
  ctx.moveTo(-78 + shiftX, -82);
  ctx.bezierCurveTo(-82 + shiftX, -124, -56 + shiftX, -146, -34 + shiftX, -152);
  ctx.lineTo(-26 + shiftX, -116);
  ctx.bezierCurveTo(-6 + shiftX, -162, 34 + shiftX, -174, 58 + shiftX, -164);
  ctx.lineTo(42 + shiftX, -114);
  ctx.bezierCurveTo(64 + shiftX, -138, 92 + shiftX, -132, 98 + shiftX, -114);
  ctx.lineTo(74 + shiftX, -76);
  ctx.stroke();

  ctx.restore();
}

/** Modular Eyes & Brows Node (ZERO circles/ellipses — expressive Bézier eyes & tapered brows!) */
function drawEyesNode(
  ctx: CanvasRenderingContext2D,
  expr: ModernExpr,
  blink: boolean,
  mouthOpen: number,
  lookX: number,
  lookY: number,
  liveT: number | null
) {
  const lx = lookX * 9;
  const ly = lookY * 7;
  const isLive = liveT !== null;
  const tL = liveT ?? 0;
  const browBreath = isLive ? Math.sin(tL * 1.9) * 1.2 : 0;
  const trembleX = isLive ? Math.sin(tL * 15) * 0.7 : 0;
  const trembleY = isLive ? Math.cos(tL * 18) * 0.55 : 0;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expr === "relieved_squeeze" || expr === "eyes_closed") {
    const sq = isLive ? Math.sin(tL * 3.4) * 1.1 : 0;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(-54, -14 + sq * 0.4);
    ctx.lineTo(-22 + sq * 0.4, -2);
    ctx.lineTo(-54, 10 - sq * 0.4);
    ctx.moveTo(54, -14 + sq * 0.4);
    ctx.lineTo(22 - sq * 0.4, -2);
    ctx.lineTo(54, 10 - sq * 0.4);
    ctx.stroke();
  } else if (expr === "happy_relief") {
    const smileDrive = Math.max(0, Math.min(1, mouthOpen * 0.85 + 0.15));
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 8.5;
    for (const ex of [-34, 34]) {
      ctx.beginPath();
      ctx.moveTo(ex - 16, 4);
      ctx.bezierCurveTo(ex - 8, -14 - smileDrive * 3, ex + 10, -14 - smileDrive * 3, ex + 16, 4);
      ctx.stroke();
    }
    // Lifted warm brows
    ctx.lineWidth = 6.5;
    const by = -28 - smileDrive * 4 - browBreath;
    ctx.beginPath();
    ctx.moveTo(-50, by + 3);
    ctx.quadraticCurveTo(-34, by - 5, -18, by + 1);
    ctx.moveTo(18, by + 1);
    ctx.quadraticCurveTo(34, by - 5, 50, by + 3);
    ctx.stroke();
  } else if (expr === "shock") {
    // Huge angular-curved shocked Bézier sclera + trembling pinpoint pupils
    ctx.lineWidth = 7;
    for (const ex of [-30, 32]) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(ex - 24, -4);
      ctx.bezierCurveTo(ex - 24, -28, ex + 22, -30, ex + 24, -4);
      ctx.bezierCurveTo(ex + 24, 22, ex - 22, 24, ex - 24, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pinpoint angular pupil
      const px = ex + lx * 0.55 + trembleX;
      const py = -2 + ly * 0.55 + trembleY;
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(px - 6, py - 2);
      ctx.bezierCurveTo(px - 6, py - 8, px + 6, py - 8, px + 6, py - 2);
      ctx.bezierCurveTo(px + 6, py + 6, px - 6, py + 6, px - 6, py - 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-54, -38);
    ctx.quadraticCurveTo(-30, -50, -12, -38);
    ctx.moveTo(14, -38);
    ctx.quadraticCurveTo(32, -50, 56, -38);
    ctx.stroke();
  } else if (expr === "deadpan") {
    // Heavy flat-lidded clinical/dread Bézier eyes
    for (const ex of [-34, 34]) {
      ctx.save();
      ctx.fillStyle = "#f2f4f8";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ex - 22, -6);
      ctx.lineTo(ex + 22, -6);
      ctx.bezierCurveTo(ex + 22, 16, ex - 22, 16, ex - 22, -6);
      ctx.closePath();
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(ex - 11 + lx * 0.4, -6);
      ctx.lineTo(ex + 11 + lx * 0.4, -6);
      ctx.bezierCurveTo(ex + 10 + lx * 0.4, 9, ex - 10 + lx * 0.4, 9, ex - 11 + lx * 0.4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Heavy straight upper lid stroke
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(ex - 23, -6);
      ctx.lineTo(ex + 23, -6);
      ctx.stroke();
    }
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-52, -26);
    ctx.lineTo(-14, -24);
    ctx.moveTo(14, -24);
    ctx.lineTo(52, -26);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-48 + lx * 0.4, -2 + ly * 0.4);
    ctx.lineTo(-18 + lx * 0.4, -2 + ly * 0.4);
    ctx.moveTo(18 + lx * 0.4, -2 + ly * 0.4);
    ctx.lineTo(48 + lx * 0.4, -2 + ly * 0.4);
    ctx.stroke();
  } else {
    // Stylized sculpted Bézier eyes (crisp slightly tapered almond-bean shape + tiny specular glint!)
    const eh = 13 + (isLive ? Math.sin(tL * 3.1) * 0.9 : 0);
    for (const ex of [-32, 34]) {
      const cxE = ex + lx;
      const cyE = -4 + ly;
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(cxE - 9, cyE);
      ctx.bezierCurveTo(cxE - 9, cyE - eh, cxE + 9, cyE - eh, cxE + 9, cyE);
      ctx.bezierCurveTo(cxE + 8, cyE + eh * 0.95, cxE - 8, cyE + eh * 0.95, cxE - 9, cyE);
      ctx.closePath();
      ctx.fill();

      // Tiny bright eye glint (pure life in close-ups!)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cxE - 4, cyE - eh * 0.55, 4.2, 4.2);
    }

    // Expressive sculpted brows
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    if (expr === "suspicious" || expr === "angry_panic") {
      const slope = expr === "angry_panic" ? 13 : 6;
      ctx.beginPath();
      ctx.moveTo(-54, -26);
      ctx.lineTo(-14, -24 + slope);
      ctx.moveTo(54, -26);
      ctx.lineTo(14, -24 + slope);
      ctx.stroke();
    } else if (expr === "nervous" || expr === "sad_plead") {
      ctx.beginPath();
      ctx.moveTo(-52, -20 + browBreath * 0.6);
      ctx.lineTo(-14, -32 - browBreath * 0.5);
      ctx.moveTo(52, -20 + browBreath * 0.6);
      ctx.lineTo(14, -32 - browBreath * 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-48, -26 + browBreath * 0.5);
      ctx.quadraticCurveTo(-32, -30 + browBreath * 0.5, -16, -26 + browBreath * 0.5);
      ctx.moveTo(16, -26 + browBreath * 0.5);
      ctx.quadraticCurveTo(32, -30 + browBreath * 0.5, 48, -26 + browBreath * 0.5);
      ctx.stroke();
    }
  }
}

/** Modular Mouth Node (100% Bézier curves!) */
function drawMouthNode(
  ctx: CanvasRenderingContext2D,
  expr: ModernExpr,
  mouthOpen: number,
  liveT: number | null
) {
  const isLive = liveT !== null;
  const tL = liveT ?? 0;
  const trembleX = isLive ? Math.sin(tL * 15) * 0.7 : 0;

  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expr === "relieved_squeeze" || expr === "angry_panic") {
    const clench = isLive ? Math.sin(tL * 6.5) * 2.0 : 0;
    const hw = 30 + clench * 0.7;
    const h = 22 - clench * 0.5;
    const y0 = 34;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-hw, y0 + 2);
    ctx.lineTo(hw, y0 + 2);
    ctx.bezierCurveTo(hw + 4, y0 + h, hw - 6, y0 + h + 2, 0, y0 + h + 2);
    ctx.bezierCurveTo(-hw + 6, y0 + h + 2, -hw - 4, y0 + h, -hw, y0 + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-hw, y0 + h * 0.54);
    ctx.lineTo(hw, y0 + h * 0.54);
    for (const tx of [-14, 0, 14]) {
      ctx.moveTo(tx, y0 + 2);
      ctx.lineTo(tx, y0 + h + 1);
    }
    ctx.stroke();
  } else if (expr === "happy_relief") {
    const openAmt = Math.max(0.22, Math.min(1.0, mouthOpen * 0.85 + 0.22));
    const mw = 28 + openAmt * 10;
    const topY = 36 - openAmt * 2;
    const botY = 50 + openAmt * 22;

    const traceSmile = () => {
      ctx.beginPath();
      ctx.moveTo(-mw, topY);
      ctx.quadraticCurveTo(0, topY + 4, mw, topY);
      ctx.bezierCurveTo(mw * 0.82, botY, -mw * 0.82, botY, -mw, topY);
      ctx.closePath();
    };

    // 1. Fill mouth cavity
    traceSmile();
    ctx.fillStyle = "#5c1b29";
    ctx.fill();

    // 2. Clip teeth & soft tongue cleanly INSIDE mouth cavity (unstroked!)
    ctx.save();
    traceSmile();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw - 4, topY - 2, mw * 2 + 8, 8 + openAmt * 3);
    ctx.fillStyle = "#e86e78";
    ctx.beginPath();
    ctx.moveTo(-18, botY + 4);
    ctx.bezierCurveTo(-12, botY - 12, 12, botY - 12, 18, botY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Re-trace ONLY the clean outer smile contour and stroke!
    traceSmile();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6.5;
    ctx.stroke();
  } else if (expr === "nervous" || expr === "eyes_closed") {
    const q1 = isLive ? Math.sin(tL * 4.2) * 1.3 : 0;
    const q2 = isLive ? Math.cos(tL * 3.8) * 1.1 : 0;
    ctx.beginPath();
    ctx.moveTo(-28, 46 + q1 * 0.4);
    ctx.quadraticCurveTo(-18, 35 - q1, -9, 46 + q2 * 0.4);
    ctx.quadraticCurveTo(0, 56 + q1, 9, 45 - q2 * 0.4);
    ctx.quadraticCurveTo(18, 35 + q2, 28, 46 - q1 * 0.4);
    ctx.stroke();
  } else if (expr === "shock") {
    const gasp = isLive ? Math.sin(tL * 4.4) * 1.6 : 0;
    const rx = 18 - gasp * 0.2;
    const ry = 23 + gasp;
    const mx = trembleX * 0.3;
    const my = 48;
    ctx.fillStyle = "#5c1b29";
    ctx.beginPath();
    ctx.moveTo(mx - rx, my);
    ctx.bezierCurveTo(mx - rx, my - ry, mx + rx, my - ry, mx + rx, my);
    ctx.bezierCurveTo(mx + rx, my + ry, mx - rx, my + ry, mx - rx, my);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === "talking") {
    const h = 9 + Math.max(0.05, mouthOpen) * 16;
    ctx.fillStyle = "#5c1b29";
    ctx.beginPath();
    ctx.moveTo(-20, 44);
    ctx.bezierCurveTo(-18, 44 - h, 18, 44 - h, 20, 44);
    ctx.bezierCurveTo(18, 44 + h, -18, 44 + h, -20, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === "sad_plead") {
    ctx.beginPath();
    ctx.moveTo(-20, 54);
    ctx.quadraticCurveTo(0, 40, 20, 54);
    ctx.stroke();
  } else {
    // Crisp slight asymmetric 3/4 smirk/neutral line
    const curve = isLive ? Math.sin(tL * 1.6 + 0.4) * 1.6 : 0;
    ctx.beginPath();
    ctx.moveTo(-20, 46);
    ctx.quadraticCurveTo(2, 46 + curve, 22, 44);
    ctx.stroke();
  }
}

// ============================================================================
// MAIN MODULAR CHARACTER COMPOSER
// ============================================================================

export function drawModernChar(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  opts: DrawCharOpts = {}
): void {
  const {
    view = "front",
    facing = 1,
    expr = "nervous",
    armPose = "hips",
    blink = false,
    sweat = false,
    mouthOpen = 0.6,
    headTilt = 0,
    headShiftX = 0,
    walkPhase = 0,
    lookX = 0,
    lookY = 0,
    breath = 0,
    squash = 0,
    armOffsetL = [0, 0],
    armOffsetR = [0, 0],
    bodyLean = 0,
    liveTime,
    liveSeed = 0,
  } = opts;

  const hasLive = liveTime !== undefined;
  const lt = hasLive ? liveTime + liveSeed * 1.73 : 0;

  const effBreath = hasLive ? breath + Math.sin(lt * 1.75) * 0.18 : breath;
  const effHeadTilt = hasLive ? headTilt + Math.sin(lt * 1.15 + 0.5) * 0.012 : headTilt;
  const effLookX = hasLive ? lookX + Math.sin(lt * 0.95 + 0.8) * 0.08 : lookX;
  const effLookY = hasLive ? lookY + Math.cos(lt * 1.05 + 0.4) * 0.05 : lookY;
  const autoBlink = hasLive && expr !== "shock" && ((lt + 1.4) % 3.6 > 3.47);
  const effBlink = blink || autoBlink;

  const isProfile = view === "profile";
  const isBack = view === "back";
  const isThreeQuarter = view === "three_quarter";
  // Subtle default 3/4 turn even on "front" so character NEVER looks like a flat symmetrical diagram!
  const turn34 = isProfile ? 1.0 : isThreeQuarter ? 0.68 : 0.34;

  ctx.save();
  if ((isProfile || isThreeQuarter) && facing === -1) {
    ctx.translate(600, 0);
    ctx.scale(-1, 1);
  }

  // Grounded sole pivot at `(300, 960)` for whole-body squash/lean
  const soleY = 960;
  if (squash !== 0 || bodyLean !== 0) {
    ctx.translate(300, soleY);
    if (bodyLean !== 0) ctx.rotate(bodyLean);
    if (squash !== 0) ctx.scale(1 - squash * 0.6, 1 + squash);
    ctx.translate(-300, -soleY);
  }

  const cx = 300;
  const bob = walkPhase > 0 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 16 : 0;
  const breathLift = effBreath * 7;

  // ---- BIG–MEDIUM–SMALL VERTICAL PROPORTIONS ----
  //   SMALL  (~21%): Legs   y = 755 .. 960 (~205 px)
  //   BIG    (~52%): Torso  y = 358 .. 765 (~407 px — broad stylized trapezoidal hoodie!)
  //   MEDIUM (~25%): Head   y = 115 .. 352 (~237 px — compact expressive head on neck pivot!)
  const hipY = 756 - bob;
  const torsoTop = 362 - bob - breathLift;
  const torsoBot = 762 - bob;
  const neckX = cx + (isBack ? 0 : turn34 * 10);
  const neckY = torsoTop - 4;

  // ---- 1. LEGS NODE (SMALL: ~21% height, hip-pivoted with stride & foot lift) ----
  const stride = walkPhase > 0 ? Math.sin(walkPhase * Math.PI * 2) * (isProfile ? 68 : 36) : 0;
  if (isProfile) {
    drawLegNode(ctx, cx - 8, hipY, -14 - stride, Math.max(0, stride * 0.38), soleY, cfg.pantsColor, true, true);
    drawLegNode(ctx, cx + 10, hipY, 16 + stride, Math.max(0, -stride * 0.38), soleY, cfg.pantsColor, true, false);
  } else {
    drawLegNode(ctx, cx + 44, hipY, 4 + stride, Math.max(0, -stride * 0.35), soleY, cfg.pantsColor, true, true);
    drawLegNode(ctx, cx - 44, hipY, -4 - stride, Math.max(0, stride * 0.35), soleY, cfg.pantsColor, !isBack, false);
  }

  // ---- 2. FAR ARM NODE (pivoted at far shoulder, slightly darker tonal shift for crisp separation!) ----
  const shY = torsoTop + 56;
  const [lxOff, lyOff] = armOffsetL;
  const [rxOff, ryOff] = armOffsetR;
  const runArm = walkPhase > 0 ? Math.sin(walkPhase * Math.PI * 2) * 64 : 0;

  // Far arm sits behind torso on leading (+X) side in 3/4 & profile — angled cleanly outside hem so it reads in silhouette!
  const farShX = cx + (isProfile ? 26 : 96);
  if (armPose === "hips") {
    drawArmNode(ctx, farShX, shY, farShX + 76 + rxOff * 0.4, shY + 92 + ryOff * 0.4, farShX + 28 + rxOff * 0.2, shY + 194 + ryOff * 0.2, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "plead" || armPose === "raise_right" || armPose === "point") {
    drawArmNode(ctx, farShX, shY, farShX + 76 + rxOff * 0.4, shY + 28 + ryOff * 0.4, farShX + 124 + rxOff, shY - 38 + ryOff, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else {
    drawArmNode(
      ctx,
      farShX,
      shY,
      farShX + (isProfile ? 46 : 44) + runArm * 0.6 + rxOff * 0.4,
      shY + 128 + ryOff * 0.4,
      farShX + (isProfile ? 68 : 42) + runArm * 1.05 + rxOff,
      shY + 244 - Math.abs(runArm) * 0.45 + ryOff,
      cfg.topColor,
      cfg.skin,
      true,
      cfg.wristband
    );
  }

  // ---- 3. TORSO NODE (BIG: ~52% height, sculpted asymmetric Bézier trapezoidal hoodie!) ----
  drawTorsoNode(ctx, cfg, cx, torsoTop, torsoBot, isProfile, isBack, turn34, effBreath);

  // ---- 4. NEAR ARM NODE (pivoted at near shoulder, layered cleanly OVER torso!) ----
  const nearShX = cx - (isProfile ? 14 : 92);
  if (armPose === "hips") {
    drawArmNode(ctx, nearShX, shY, nearShX - 80 + lxOff * 0.4, shY + 92 + lyOff * 0.4, nearShX - 24 + lxOff * 0.2, shY + 194 + lyOff * 0.2, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "plead") {
    drawArmNode(ctx, nearShX, shY, nearShX - 76 + lxOff * 0.4, shY + 28 + lyOff * 0.4, nearShX - 118 + lxOff, shY - 38 + lyOff, cfg.topColor, cfg.skin, false, null);
  } else {
    drawArmNode(
      ctx,
      nearShX,
      shY + 4,
      nearShX - (isProfile ? 20 : 34) - runArm * 0.65 + lxOff * 0.4,
      shY + 132 + lyOff * 0.4,
      nearShX - (isProfile ? -14 : 26) - runArm * 1.1 + lxOff,
      shY + 248 - Math.abs(runArm) * 0.45 + lyOff,
      cfg.topColor,
      cfg.skin,
      false,
      null
    );
  }

  // ---- 5. HEAD NODE (MEDIUM: ~25% height, pivoted at NECK BASE `(neckX, neckY)`!) ----
  drawHeadNode(
    ctx,
    cfg,
    neckX,
    neckY,
    effHeadTilt,
    headShiftX,
    isProfile,
    isBack,
    turn34,
    expr,
    effBlink,
    mouthOpen,
    effLookX,
    effLookY,
    sweat,
    hasLive ? lt : null
  );

  ctx.restore();
}
