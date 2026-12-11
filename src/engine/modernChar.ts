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
  | "amazed_smile"
  | "eager_grin"
  | "awe_gasp"
  | "warm_smirk"
  | "nervous"
  | "suspicious"
  | "shock"
  | "talking"
  | "angry_panic"
  | "furious_shout"
  | "angry_scowl"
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
  | "grabbed"
  | "hold_both"
  | "dance"
  | "wave"
  | "hold_phone"
  | "hold_crowbar"
  | "hold_gamepad"
  | "shove_both"
  | "tumble_back"
  | "yank_back"
  | "reach_down"
  | "pat_shoulder"
  | "hold_coffee"
  | "grip_rail"
  | "pull_overhead"
  | "climb_ladder";

export type CharPosture = "standing" | "seated" | "crawling" | "kneeling" | "lying";

export type CharView = "front" | "three_quarter" | "back" | "back_three_quarter" | "profile";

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
  | "bun"
  | "beanie";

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
  sunglasses?: boolean;
  balaclava?: boolean;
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
  dancePhase?: number;
  wavePhase?: number;
  seated?: boolean;
  posture?: CharPosture;
  actionPhase?: number;
  tears?: boolean;
  tremble?: number;
  lookX?: number;
  lookY?: number;
  breath?: number;
  squash?: number;
  armOffsetL?: [number, number];
  armOffsetR?: [number, number];
  bodyLean?: number;
  /** Vertical camera elevation perspective: -1 (low worm's-eye ~-30°) .. 0 (eye-level) .. +1 (steep top-down ~+60°) */
  cameraPitch?: number;
  /** Fine horizontal camera angle around character (0 = dead front, PI/2 = profile, PI = dead back; quantized to 7.5° / 48 steps) */
  cameraYaw?: number;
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
  isFar: boolean,
  cameraPitch = 0
) {
  const hi = Math.max(0, cameraPitch);
  const lo = Math.max(0, -cameraPitch);
  const footX = hipX + strideX;
  const footY = soleY - 22 - liftY - hi * 14;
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

  const hipW = 18 + hi * 3;
  ctx.beginPath();
  // Top hip outer edge -> curved outer calf -> ankle outer
  ctx.moveTo(hipX - hipW * dir, hipY - 6);
  ctx.bezierCurveTo(
    hipX - (24 + hi * 2) * dir,
    hipY + (footY - hipY) * 0.34,
    kneeX - 15 * dir,
    kneeY + (footY - kneeY) * 0.45,
    footX - 10 * dir,
    footY + 2
  );
  // Ankle cuff straight across
  ctx.lineTo(footX + 12 * dir, footY + 2);
  // Straight crisp inner shin back up to hip
  ctx.bezierCurveTo(
    kneeX + 11 * dir,
    kneeY + (footY - kneeY) * 0.25,
    hipX + 16 * dir,
    hipY + (footY - hipY) * 0.30,
    hipX + hipW * dir,
    hipY - 6
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stylized angular wedge sneaker (adapts cleanly to high top-down OR low-angle camera pitch!)
  ctx.save();
  ctx.translate(footX, footY);
  if (liftY > 4) ctx.rotate(-dir * Math.min(0.24, liftY * 0.008));

  ctx.fillStyle = isFar ? "#1a1e29" : "#252b38";
  if (hi > 0.25) {
    // High / Top-Down Sneaker: foreshortened top-view toe-box extending forward & downward with tongue/laces!
    const toeFwd = (28 + hi * 16) * dir;
    const toeDrop = 19 + hi * 22;
    ctx.beginPath();
    ctx.moveTo(-14 * dir, -4);
    ctx.lineTo(-16 * dir, 14 + hi * 6);
    ctx.bezierCurveTo(-12 * dir, toeDrop + 4, toeFwd * 0.55, toeDrop + 8, toeFwd, toeDrop - 4);
    ctx.bezierCurveTo(toeFwd + 6 * dir, toeDrop - 16, 22 * dir, 0, 12 * dir, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp top-view sneaker laces & white toe-cap trim
    ctx.strokeStyle = "#8a94a8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10 * dir, 14 + hi * 8);
    ctx.quadraticCurveTo(toeFwd * 0.45, toeDrop + 3, toeFwd - 4 * dir, toeDrop - 6);
    ctx.stroke();

    ctx.strokeStyle = "#d8dce6";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(4 * dir, 4 + hi * 4);
    ctx.lineTo(14 * dir, 7 + hi * 5);
    ctx.moveTo(8 * dir, 11 + hi * 6);
    ctx.lineTo(18 * dir, 14 + hi * 7);
    ctx.stroke();
  } else {
    // Standard / Low-angle Sneaker (thicker grounded sole on low worm's-eye angle!)
    const soleThick = 19 + lo * 8;
    ctx.beginPath();
    ctx.moveTo(-13 * dir, -2);
    ctx.lineTo(-15 * dir, soleThick);
    ctx.lineTo(36 * dir, soleThick);
    ctx.bezierCurveTo(38 * dir, 6, 26 * dir, 0, 12 * dir, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#8a94a8";
    ctx.lineWidth = 4 + lo * 1.5;
    ctx.beginPath();
    ctx.moveTo(-11 * dir, soleThick - 4);
    ctx.lineTo(32 * dir, soleThick - 4);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * True seated Bézier leg node (bent ~90° at the knee: thigh resting forward on seat cushion,
 * lower shin dropping cleanly IN FRONT of the bench, angled wedge sneaker planted on the floor).
 */
function drawSeatedLegNode(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  soleY: number,
  pantsColor: string,
  isProfile: boolean,
  facingRight: boolean,
  isFar: boolean
) {
  const dir = facingRight ? 1 : -1;
  ctx.save();
  ctx.fillStyle = isFar ? shadeHex(pantsColor, 0.78) : pantsColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (isProfile) {
    // True side-seated 90° L-bend: unmistakable horizontal thigh extending 135px forward -> crisp knee -> vertical shin to floor!
    const kneeX = hipX + 132 * dir;
    const kneeY = hipY + 8;
    const footX = kneeX + 8 * dir;
    const footY = soleY - 22;

    ctx.beginPath();
    ctx.moveTo(hipX - 24 * dir, hipY - 28);
    // Top of horizontal thigh extending cleanly forward to rounded knee cap
    ctx.bezierCurveTo(hipX + 48 * dir, hipY - 30, kneeX + 24 * dir, kneeY - 28, kneeX + 24 * dir, kneeY + 8);
    // Front/outer shin dropping straight down to ankle
    ctx.bezierCurveTo(kneeX + 24 * dir, kneeY + 86, footX + 16 * dir, footY - 40, footX + 12 * dir, footY + 2);
    // Ankle cuff
    ctx.lineTo(footX - 16 * dir, footY + 2);
    // Back of shin straight up to inner knee crease (90° corner!)
    ctx.bezierCurveTo(footX - 16 * dir, footY - 46, kneeX - 18 * dir, kneeY + 66, kneeX - 18 * dir, kneeY + 28);
    // Flat underside of thigh resting squarely ON TOP of the subway bench seat!
    ctx.lineTo(hipX - 24 * dir, hipY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle fabric fold at inner knee crease
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(kneeX - 16 * dir, kneeY + 26);
    ctx.lineTo(kneeX + 4 * dir, kneeY + 12);
    ctx.stroke();

    ctx.save();
    ctx.translate(footX, footY);
    ctx.fillStyle = isFar ? "#1a1e29" : "#252b38";
    ctx.beginPath();
    ctx.moveTo(-16 * dir, -2);
    ctx.lineTo(-18 * dir, 19);
    ctx.lineTo(38 * dir, 19);
    ctx.bezierCurveTo(40 * dir, 6, 28 * dir, 0, 12 * dir, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8a94a8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12 * dir, 15);
    ctx.lineTo(34 * dir, 15);
    ctx.stroke();
    ctx.restore();
  } else {
    const kneeX = hipX + (isFar ? 14 : -14);
    const kneeY = hipY + 42;
    const footX = kneeX + (isFar ? 8 : -8);
    const footY = soleY - 22;

    // Lower shin dropping straight down in front of bench
    ctx.beginPath();
    ctx.moveTo(kneeX - 20, kneeY - 4);
    ctx.bezierCurveTo(kneeX - 22, kneeY + 56, footX - 14, footY - 28, footX - 12, footY + 2);
    ctx.lineTo(footX + 12, footY + 2);
    ctx.bezierCurveTo(footX + 14, footY - 28, kneeX + 22, kneeY + 56, kneeX + 20, kneeY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Foreshortened seated thigh & rounded knee cap overlapping top of shin
    ctx.fillStyle = isFar ? shadeHex(pantsColor, 0.88) : shadeHex(pantsColor, 1.12);
    ctx.beginPath();
    ctx.moveTo(hipX - 24, hipY - 12);
    ctx.bezierCurveTo(hipX - 30, hipY + 24, kneeX - 28, kneeY + 18, kneeX, kneeY + 20);
    ctx.bezierCurveTo(kneeX + 28, kneeY + 18, hipX + 30, hipY + 24, hipX + 24, hipY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knee fabric crease line
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(kneeX - 12, kneeY + 6);
    ctx.quadraticCurveTo(kneeX, kneeY + 13, kneeX + 12, kneeY + 6);
    ctx.stroke();

    ctx.save();
    ctx.translate(footX, footY);
    const sDir = isFar ? 1 : -1;
    ctx.fillStyle = isFar ? "#1a1e29" : "#252b38";
    ctx.beginPath();
    ctx.moveTo(-14 * sDir, -2);
    ctx.lineTo(-16 * sDir, 19);
    ctx.lineTo(32 * sDir, 19);
    ctx.bezierCurveTo(34 * sDir, 6, 22 * sDir, 0, 10 * sDir, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8a94a8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11 * sDir, 15);
    ctx.lineTo(28 * sDir, 15);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Stylized kneeling leg node (100% Bézier): knee firmly planted on the ground (`soleY`),
 * lower shin and angled wedge sneaker tucked cleanly behind.
 */
function drawKneelingLegNode(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  soleY: number,
  pantsColor: string,
  isProfile: boolean,
  isFar: boolean
) {
  ctx.save();
  ctx.fillStyle = isFar ? shadeHex(pantsColor, 0.78) : pantsColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (isProfile) {
    const kneeX = hipX + (isFar ? 38 : 16);
    const kneeY = soleY - 22;
    const footX = hipX - (isFar ? 105 : 128);
    const footY = soleY - 18;

    ctx.beginPath();
    ctx.moveTo(hipX - 24, hipY - 14);
    ctx.bezierCurveTo(hipX + 18, hipY + 34, kneeX + 26, kneeY - 48, kneeX + 22, kneeY + 12);
    ctx.bezierCurveTo(kneeX + 12, kneeY + 24, kneeX - 18, kneeY + 22, footX + 12, footY + 16);
    ctx.lineTo(footX + 6, footY - 18);
    ctx.bezierCurveTo(kneeX - 30, kneeY - 16, kneeX - 26, kneeY - 24, hipX - 28, hipY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tucked sneaker resting behind knee
    ctx.save();
    ctx.translate(footX, footY);
    ctx.fillStyle = isFar ? "#1a1e29" : "#252b38";
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.lineTo(14, 18);
    ctx.lineTo(-26, 20);
    ctx.bezierCurveTo(-34, 4, -24, -18, 14, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    const offX = isFar ? 44 : -44;
    const kneeX = hipX + offX;
    const kneeY = soleY - 22;
    ctx.beginPath();
    ctx.moveTo(kneeX - 24, hipY - 10);
    ctx.bezierCurveTo(kneeX - 28, hipY + 55, kneeX - 24, kneeY - 12, kneeX - 20, kneeY + 18);
    ctx.bezierCurveTo(kneeX - 6, kneeY + 26, kneeX + 16, kneeY + 26, kneeX + 24, kneeY + 16);
    ctx.bezierCurveTo(kneeX + 28, kneeY - 14, kneeX + 26, hipY + 55, kneeX + 22, hipY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Stylized Bézier hot paper coffee cup held inside hands (with cardboard sleeve, lid & rising steam!)
 */
function drawCoffeeCupProp(ctx: CanvasRenderingContext2D, x: number, y: number, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.22, 1.22);
  // Cup body (tapered Bézier trapezoid)
  ctx.fillStyle = "#f2eadb";
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 6.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-24, -34);
  ctx.lineTo(24, -34);
  ctx.bezierCurveTo(21, -8, 18, 18, 16, 36);
  ctx.lineTo(-16, 36);
  ctx.bezierCurveTo(-18, 18, -21, -8, -24, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm kraft cardboard sleeve
  ctx.fillStyle = "#b5743c";
  ctx.beginPath();
  ctx.moveTo(-21, -12);
  ctx.lineTo(21, -12);
  ctx.lineTo(18, 16);
  ctx.lineTo(-18, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark sip lid
  ctx.fillStyle = "#262b38";
  ctx.beginPath();
  ctx.moveTo(-28, -34);
  ctx.bezierCurveTo(-28, -46, 28, -46, 28, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Two delicate rising Bézier steam curls above lid
  ctx.strokeStyle = "rgba(245, 250, 255, 0.85)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const sx of [-9, 8]) {
    const sw = Math.sin(phase * 3.2 + sx) * 5;
    ctx.beginPath();
    ctx.moveTo(sx, -50);
    ctx.bezierCurveTo(sx - 10 + sw, -66, sx + 10 - sw, -82, sx + sw, -98);
    ctx.stroke();
  }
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
  turn34: number, // 0.0 (dead front) .. 1.0 (profile)
  breath: number,
  cameraPitch = 0,
  isBack34 = false,
  omitCollarLayer = false,
  profileBlend?: number,
  backT = 0.5
) {
  const hi = Math.max(0, cameraPitch);
  const lo = Math.max(0, -cameraPitch);
  const pB = profileBlend ?? (isProfile ? 1 : 0);
  const bExpand = breath * 6;
  // Perspective width shift: smoothly narrows toward profile (pB) + widens shoulders on high top-down!
  const topW = (114 - pB * 38) + bExpand * 0.6 + hi * 22 - lo * 12;
  const botW = (138 - pB * 44) + bExpand - hi * 10 + lo * 12;
  const hemY = botY;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 0. LOW-ANGLE UNDERSIDE HEM SHADOW (visible when looking UP from worm's-eye angle!)
  if (lo > 0.25 && cfg.outfitStyle !== "dress") {
    ctx.fillStyle = shadeHex(cfg.topColor, 0.56);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - botW * 0.90, hemY - 12);
    ctx.bezierCurveTo(
      cx - botW * 0.55,
      hemY + 18 + lo * 22,
      cx + botW * 0.55,
      hemY + 18 + lo * 22,
      cx + botW * 0.90,
      hemY - 12
    );
    ctx.bezierCurveTo(
      cx + botW * 0.45,
      hemY - 4,
      cx - botW * 0.45,
      hemY - 4,
      cx - botW * 0.90,
      hemY - 12
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 1. BIG SILHOUETTE BREAKER: Chunky back hood mass peeking behind the neck/back-shoulder!
  if (cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie") {
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.beginPath();
    if (isBack || isBack34) {
      const hShift = isBack34 ? -18 : 0;
      // Sculpted trapezoidal hood resting boldly across upper back
      ctx.moveTo(cx - 86 + hShift, topY - 10);
      ctx.bezierCurveTo(cx - 98 + hShift, topY + 62, cx - 44 + hShift, topY + 114, cx + 6 + hShift, topY + 112);
      ctx.bezierCurveTo(cx + 68 + hShift, topY + 110, cx + 96 + hShift, topY + 56, cx + 84 + hShift, topY - 10);
      ctx.bezierCurveTo(cx + 34 + hShift, topY - 34, cx - 38 + hShift, topY - 34, cx - 86 + hShift, topY - 10);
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

  if (isBack || isBack34) {
    // Crisp thin center back seam + subtle shoulder fold (slides smoothly with backT!)
    const seamX = isBack34 ? cx - (1 - backT) * 38 : cx;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(seamX, topY + 95);
    ctx.bezierCurveTo(seamX - 2, (topY + hemY) * 0.52, seamX + 2, hemY - 60, seamX, hemY - 40);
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

  // 3. FRONT FOLDED COLLAR / HOOD RIM (skipped when caller sandwiches Neck between Back/Body and Front Collar!)
  if (!omitCollarLayer) {
    drawHoodieCollarLayer(ctx, cfg, cx, topY, isProfile, isBack, turn34, breath, cameraPitch, isBack34, pB, backT);
  }

  ctx.restore();
}

/**
 * Front hoodie collar rim (or back hood drape on back/back_three_quarter) drawn AS A SEPARATE LAYER
 * AFTER the neck so the neck emerges cleanly from INSIDE the hoodie with ZERO protruding corners!
 */
function drawHoodieCollarLayer(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  cx: number,
  topY: number,
  isProfile: boolean,
  isBack: boolean,
  turn34: number,
  breath: number,
  cameraPitch = 0,
  isBack34 = false,
  profileBlend?: number,
  backT = 0.5
) {
  if (cfg.outfitStyle !== "hoodie" && cfg.outfitStyle !== "zip_hoodie") return;
  const hi = Math.max(0, cameraPitch);
  const lo = Math.max(0, -cameraPitch);
  const pB = profileBlend ?? (isProfile ? 1 : 0);
  const bExpand = breath * 6;
  const topW = (114 - pB * 38) + bExpand * 0.6 + hi * 22 - lo * 12;
  const centerShift = isBack ? 0 : turn34 * (44 + pB * 14);
  const px = cx + centerShift;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (isBack || isBack34) {
    const hShift = isBack34 ? -(1 - backT) * 34 : 0;
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.94;
    ctx.beginPath();
    ctx.moveTo(cx - 78 + hShift, topY - 4);
    ctx.bezierCurveTo(cx - 88 + hShift, topY + 60, cx - 38 + hShift, topY + 106, cx + 4 + hShift, topY + 104);
    ctx.bezierCurveTo(cx + 62 + hShift, topY + 102, cx + 88 + hShift, topY + 52, cx + 76 + hShift, topY - 4);
    ctx.bezierCurveTo(cx + 30 + hShift, topY - 24, cx - 34 + hShift, topY - 24, cx - 78 + hShift, topY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx - 46 + hShift, topY + 42);
    ctx.bezierCurveTo(cx - 12 + hShift, topY + 62, cx + 26 + hShift, topY + 60, cx + 48 + hShift, topY + 38);
    ctx.stroke();
  } else {
    const colDrop = hi * 14 - lo * 8;
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.92;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.66, topY - 8 - hi * 6);
    // Straight upper collar shelf -> curved lower drape wrapping around front throat (hiding neck base!)
    ctx.lineTo(cx + topW * 0.68, topY - 6 - hi * 6);
    ctx.bezierCurveTo(
      cx + topW * 0.80,
      topY + 24 + colDrop,
      cx + topW * 0.42,
      topY + 46 + colDrop,
      px,
      topY + 44 + colDrop
    );
    ctx.bezierCurveTo(
      cx - topW * 0.52,
      topY + 46 + colDrop,
      cx - topW * 0.82,
      topY + 24 + colDrop,
      cx - topW * 0.66,
      topY - 8 - hi * 6
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner thin collar fold crease
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.44, topY + 16 + colDrop * 0.6);
    ctx.bezierCurveTo(cx - 8, topY + 28 + colDrop * 0.7, cx + 26, topY + 26 + colDrop * 0.7, cx + topW * 0.42, topY + 14 + colDrop * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Independent Bézier neck node aligned strictly along the torso/spine axis (`neckAngle`).
 * Drawn BETWEEN the lower jacket/hood layer and the upper front collar rim so the neck
 * naturally emerges from INSIDE the jacket with zero corners poking over fabric!
 */
function drawNeckNode(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  neckX: number,
  neckY: number,
  neckAngle: number,
  neckLen: number
) {
  const sc = cfg.headScale ?? 1.0;
  ctx.save();
  ctx.translate(neckX, neckY);
  ctx.rotate(neckAngle);
  ctx.scale(sc, sc);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = shadeHex(cfg.skin, 0.90);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.9;
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.lineTo(-20, -neckLen - 16);
  ctx.lineTo(22, -neckLen - 16);
  ctx.bezierCurveTo(25, -neckLen * 0.4, 27, 6, 25, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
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
  tears: boolean,
  liveT: number | null,
  neckAngle?: number,
  omitNeck = false,
  halfFace45 = false,
  flipHeadX = false,
  cameraPitch = 0,
  isBack34 = false,
  backT = 0.5,
  hasContinuousYaw = false
) {
  const hi = Math.max(0, cameraPitch);
  const lo = Math.max(0, -cameraPitch);
  // Perspective scale: head looms closer/bigger on high top-down, slightly smaller/receding on low worm's-eye!
  const sc = (cfg.headScale ?? 1.0) * (1 + hi * 0.16 - lo * 0.05);

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const hasSeparateNeck = neckAngle !== undefined;
  const nAng = neckAngle ?? headTilt;
  const neckLen = hasSeparateNeck ? 42 : 0;

  // 1. NECK NODE — skipped when caller already sandwiched drawNeckNode between lower & upper jacket layers!
  if (!omitNeck) {
    ctx.save();
    ctx.translate(neckX + headShiftX * 14, neckY);
    ctx.rotate(nAng);
    ctx.scale(sc, sc);
    ctx.fillStyle = shadeHex(cfg.skin, 0.90);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    ctx.beginPath();
    if (hasSeparateNeck) {
      ctx.moveTo(-24, 18);
      ctx.lineTo(-20, -neckLen - 14);
      ctx.lineTo(22, -neckLen - 14);
      ctx.bezierCurveTo(25, -neckLen * 0.4, 27, 4, 25, 18);
    } else {
      ctx.moveTo(-24, 16);
      ctx.lineTo(-22, -26);
      ctx.lineTo(24, -26);
      ctx.bezierCurveTo(26, -8, 28, 6, 26, 16);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. INDEPENDENT HEAD NODE — pivoted at the TOP END of the spine-aligned neck!
  const headPivotX = neckX + headShiftX * 14 + Math.sin(nAng) * neckLen * sc;
  const headPivotY = neckY - Math.cos(nAng) * neckLen * sc;
  ctx.translate(headPivotX, headPivotY);
  ctx.rotate(headTilt);
  ctx.scale(sc, sc);
  if (flipHeadX) ctx.scale(-1, 1);

  // Head center sits cleanly ABOVE the upper neck joint
  ctx.translate(0, hasSeparateNeck ? -84 : -112);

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

  // ---- BACK 3/4 OVER-THE-SHOULDER VIEW (~101°..161°, smoothly parameterized by backT 0..1!) ----
  if (isBack34) {
    // Far cheek recedes smoothly as head turns from 101° (backT=0) toward 161° dead-back (backT=1)
    const cheekPull = backT * 14;
    ctx.fillStyle = cfg.balaclava ? "#1e202c" : cfg.skin;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.beginPath();
    ctx.moveTo(42, -56);
    ctx.bezierCurveTo(92 - cheekPull * 0.4, -48, 102 - cheekPull * 0.7, -12, 106 - cheekPull, 6);
    ctx.lineTo(94 - cheekPull * 0.6, 18);
    ctx.bezierCurveTo(92 - cheekPull * 0.5, 54, 72 - cheekPull * 0.3, 86, 26, 94);
    ctx.bezierCurveTo(-24, 98, -74, 84, -96, 44);
    ctx.bezierCurveTo(-116, -8, -104, -92, -34, -114);
    ctx.bezierCurveTo(22, -124, 74, -94, 86, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle peeking far eyebrow & eye corner (smoothly tucks away past backT > 0.58!)
    if (!cfg.balaclava && backT < 0.58) {
      const eShift = backT * 14;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(74 + eShift * 0.3, -16);
      ctx.quadraticCurveTo(86 + eShift * 0.2, -20, 96 - eShift * 0.3, -13);
      ctx.stroke();
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(86 + eShift * 0.1, -3);
      ctx.bezierCurveTo(92, -4, 94, 4, 88, 6);
      ctx.bezierCurveTo(82, 5, 81, -2, 86 + eShift * 0.1, -3);
      ctx.fill();
    }

    // Far ear begins peeking on +X outer edge as head approaches dead-back (backT > 0.62)
    if (backT > 0.62 && !cfg.balaclava) {
      const fAmt = (backT - 0.62) / 0.38;
      ctx.fillStyle = cfg.skin;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = OUTER_INK * 0.85;
      ctx.beginPath();
      ctx.moveTo(92, -12);
      ctx.bezierCurveTo(96 + fAmt * 26, -18, 96 + fAmt * 28, 22, 92, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main swept back-of-head hair mass expanding smoothly from ~58% (backT=0) to ~94% (backT=1)
    if (!cfg.balaclava && cfg.hairStyle !== "scientist_bald") {
      const hairEdgeX = 10 + backT * 74;
      ctx.fillStyle = cfg.hairColor;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = OUTER_INK;
      ctx.beginPath();
      ctx.moveTo(64 + backT * 28, -54);
      ctx.bezierCurveTo(hairEdgeX + 24, -22, hairEdgeX + 8, 12, hairEdgeX, 68);
      ctx.bezierCurveTo(-18, 78, -68, 72, -96, 42);
      ctx.bezierCurveTo(-116, -8, -104, -92, -34, -114);
      ctx.bezierCurveTo(22, -124, 68 + backT * 20, -94, 64 + backT * 28, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Prominent near ear sliding smoothly from center-right (backT=0) toward outer-left edge (backT=1)!
      const nEarX = 28 - backT * 116;
      const nEarY = 4 - hi * 18 + lo * 14;
      ctx.fillStyle = cfg.skin;
      ctx.lineWidth = OUTER_INK * 0.85;
      ctx.beginPath();
      ctx.moveTo(nEarX + 4, nEarY - 16);
      ctx.bezierCurveTo(nEarX - 24, nEarY - 20, nEarX - 26, nEarY + 24, nEarX + 4, nEarY + 22);
      ctx.bezierCurveTo(nEarX + 14, nEarY + 14, nEarX + 14, nEarY - 8, nEarX + 4, nEarY - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.lineWidth = INNER_INK;
      ctx.beginPath();
      ctx.moveTo(nEarX - 2, nEarY - 6);
      ctx.bezierCurveTo(nEarX - 12, nEarY - 4, nEarX - 12, nEarY + 10, nEarX - 2, nEarY + 11);
      ctx.stroke();

      drawStylizedHairExterior(ctx, cfg, false, true);
    }
    ctx.restore();
    return;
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
    ctx.fillStyle = cfg.balaclava
      ? "#1e202c"
      : cfg.hairStyle === "scientist_bald"
        ? cfg.skin
        : cfg.hairColor;
    ctx.fill();

    // Clean warm nape peek at bottom
    if (!cfg.balaclava && cfg.hairStyle !== "scientist_bald") {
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

    if (!cfg.balaclava) {
      drawStylizedHairExterior(ctx, cfg, false, true);
    }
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
      // Top of forehead -> clean brow bridge -> compact stylized profile nose -> crisp chin -> curved back skull!
      ctx.moveTo(74, -48);
      ctx.lineTo(84, -14);
      ctx.lineTo(106, 6);
      ctx.bezierCurveTo(108, 14, 98, 20, 84, 20);
      // Upper lip & decisive straight angular chin/jaw
      ctx.lineTo(82, 56);
      ctx.bezierCurveTo(78, 82, 54, 92, 18, 90);
      // Clean straight underside of jaw back toward ear/nape
      ctx.lineTo(-42, 74);
      // Lush smooth curved back of cranium sweeping over top!
      ctx.bezierCurveTo(-114, 54, -122, -46, -78, -94);
      ctx.bezierCurveTo(-38, -124, 46, -112, 74, -48);
    } else if (halfFace45) {
      // True 45° half-face / deep three-quarter head:
      // Lush rounded cranium in back (-X, resting on ground) + crisp 45° brow/cheek/chin silhouette on +X!
      ctx.moveTo(76, -56);
      // Forehead -> gentle brow dip -> subtle 45° far cheekbone curve -> decisive tapered chin!
      ctx.bezierCurveTo(88, -32, 92, -10, 94, 10);
      ctx.bezierCurveTo(94, 34, 86, 62, 66, 78);
      ctx.bezierCurveTo(46, 94, 18, 96, -8, 88);
      // Clean angular jaw sweeping back beneath the left ear
      ctx.lineTo(-52, 74);
      // Lush curved back of skull sweeping smoothly over the crown
      ctx.bezierCurveTo(-112, 54, -120, -44, -76, -94);
      ctx.bezierCurveTo(-34, -124, 46, -114, 76, -56);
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

  // Fill clean skin base (or charcoal ski-mask knit when wearing balaclava!)
  headPath();
  ctx.fillStyle = cfg.balaclava ? "#1e202c" : cfg.skin;
  ctx.fill();

  // Clip interior head details (jaw stubble, beard, sculpted wavy bangs, or balaclava eye cutout)
  ctx.save();
  ctx.clip();

  if (cfg.balaclava) {
    // Subtle dark fabric rib seam down the center + asymmetric Bézier eye-window cutout exposing skin
    ctx.strokeStyle = "rgba(110, 128, 175, 0.22)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(isProfile ? 10 : -14, -108);
    ctx.bezierCurveTo(isProfile ? 22 : -4, -30, isProfile ? 24 : 2, 35, isProfile ? 18 : 6, 94);
    ctx.stroke();

    // Asymmetric curved eye cutout (100% Bézier, zero ellipses!)
    const traceCutout = () => {
      ctx.beginPath();
      if (isProfile) {
        ctx.moveTo(22, -32);
        ctx.bezierCurveTo(46, -40, 74, -36, 86, -16);
        ctx.bezierCurveTo(84, 4, 62, 14, 34, 10);
        ctx.bezierCurveTo(18, 6, 14, -18, 22, -32);
      } else {
        const fx = 18 + turn34 * 16;
        ctx.moveTo(fx - 64, -22);
        ctx.bezierCurveTo(fx - 38, -44, fx + 36, -44, fx + 64, -22);
        ctx.bezierCurveTo(fx + 68, 2, fx + 44, 18, fx + 6, 16);
        ctx.bezierCurveTo(fx - 36, 18, fx - 68, 4, fx - 64, -22);
      }
      ctx.closePath();
    };
    traceCutout();
    ctx.fillStyle = cfg.skin;
    ctx.fill();
    traceCutout();
    ctx.strokeStyle = "#0e0f17";
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }

  // Stylized jaw stubble along the angular 3/4 jawline
  if (cfg.stubble === "light") {
    ctx.fillStyle = "rgba(52, 32, 41, 0.72)";
    const count = 18;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const sx = isProfile ? -24 + u * 102 : -70 + u * 148;
      const curveY = isProfile
        ? 72 + Math.sin(u * Math.PI) * 16 - u * 6
        : 64 + Math.sin(u * Math.PI) * 24;
      const jx = ((i * 29) % 7) - 3;
      const jy = ((i * 19) % 7) - 3;
      ctx.fillRect(sx + jx, curveY + jy, 4.0, 4.0);
      if (i % 2 === 0) {
        ctx.fillRect(sx + jx * 0.6, curveY - 10 + jy, 3.2, 3.2);
      }
    }
  } else if (cfg.stubble === "full") {
    // Rich feature-animation dense 5-o'clock stubble: soft sculpted chin/jaw glaze + layered stubble ticks!
    ctx.save();
    ctx.fillStyle = "rgba(44, 30, 38, 0.28)";
    ctx.beginPath();
    if (isProfile || halfFace45) {
      ctx.moveTo(-46, 36);
      ctx.bezierCurveTo(-18, 44, 16, 38, 46, 36);
      ctx.bezierCurveTo(72, 34, 88, 42, 94, 56);
      ctx.lineTo(94, 106);
      ctx.lineTo(-56, 106);
    } else {
      ctx.moveTo(-98, 22);
      ctx.bezierCurveTo(-78, 34, -56, 44, -28, 36);
      ctx.bezierCurveTo(-4, 28, 32, 28, 56, 36);
      ctx.bezierCurveTo(76, 42, 90, 32, 102, 22);
      ctx.lineTo(104, 108);
      ctx.lineTo(-100, 108);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp multi-row stubble grain following the angular jaw & chin (leaves mouth & eyes 100% clear!)
    ctx.strokeStyle = "rgba(32, 20, 28, 0.72)";
    ctx.lineCap = "round";
    const rows = [
      { yOff: 44, count: 22, len: 5.5, lw: 3.4 },
      { yOff: 58, count: 26, len: 6.2, lw: 3.8 },
      { yOff: 72, count: 24, len: 6.8, lw: 4.0 },
      { yOff: 84, count: 16, len: 6.0, lw: 3.8 },
    ];
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      ctx.lineWidth = row.lw;
      for (let i = 0; i < row.count; i++) {
        const u = i / Math.max(1, row.count - 1);
        const sx = isProfile || halfFace45 ? -36 + u * 120 : -84 + u * 172;
        const arch = Math.sin(u * Math.PI);
        const sy = row.yOff + arch * (r < 2 ? 12 : 16);
        // Leave a clean subtle breathing pocket directly on the center mouth area
        if (!isProfile && !halfFace45 && Math.abs(sx - 8) < 34 && sy > 42 && sy < 66) continue;
        if (halfFace45 && Math.abs(sx - 50) < 28 && sy > 36 && sy < 64) continue;
        const jx = (((i * 37 + r * 17) % 9) - 4) * 1.1;
        const jy = (((i * 23 + r * 31) % 7) - 3) * 1.0;
        const tilt = (u - 0.5) * 2.2;
        ctx.beginPath();
        ctx.moveTo(sx + jx, sy + jy);
        ctx.lineTo(sx + jx + tilt, sy + jy + row.len);
        ctx.stroke();
      }
    }
    ctx.restore();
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

  // Sculpted interior hair cap + asymmetric wavy bangs (expands downward over forehead on high top-down!)
  ctx.save();
  if (hi > 0.01) {
    ctx.translate(0, -108);
    ctx.scale(1.0 + hi * 0.04, 1.0 + hi * 0.42);
    ctx.translate(0, 108);
  } else if (lo > 0.01) {
    ctx.translate(0, -108);
    ctx.scale(1.0, Math.max(0.68, 1.0 - lo * 0.28));
    ctx.translate(0, 108);
  }
  drawStylizedHairInterior(ctx, cfg, isProfile || halfFace45, turn34);
  ctx.restore();

  // Subtle underside jaw shadow plane visible ONLY on dramatic low-angle shots!
  if (lo > 0.25 && !cfg.balaclava) {
    ctx.fillStyle = "rgba(43, 30, 77, 0.20)";
    ctx.beginPath();
    ctx.moveTo(-88, 66);
    ctx.bezierCurveTo(-20, 78 - lo * 14, 42, 78 - lo * 14, 96, 62);
    ctx.lineTo(96, 114);
    ctx.lineTo(-96, 114);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore(); // end head clip

  // Bold variable outer head silhouette outline (round joins prevent sharp corner spikes!)
  headPath();
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  // SILHOUETTE BREAKER: Sculpted swept exterior hair locks breaking cleanly past the crown (with subtle living micro-sway!)
  const hairSway = liveT !== null ? Math.sin(liveT * 2.4 + 0.7) * 0.024 : 0;
  ctx.save();
  if (hairSway !== 0) {
    ctx.translate(0, -82);
    ctx.rotate(hairSway);
    ctx.translate(0, 82);
  }
  if (hi > 0.01) {
    ctx.translate(0, hi * 14);
    ctx.scale(1 + hi * 0.05, 1 + hi * 0.14);
  }
  drawStylizedHairExterior(ctx, cfg, isProfile, false);
  ctx.restore();

  // SILHOUETTE BREAKER: Stylized near ear (slides smoothly across head with continuous cameraYaw!)
  const earX = isProfile
    ? -36
    : halfFace45
      ? -44
      : hasContinuousYaw
        ? -96 + turn34 * 48
        : -94;
  const earY = (isProfile ? 10 : halfFace45 ? 14 : 6) - hi * 22 + lo * 18;

  // Far ear peeks smoothly on +X side when near dead-front (turn34 < 0.36) so 0° turnaround is seamless!
  if (hasContinuousYaw && !isProfile && !halfFace45 && turn34 < 0.36) {
    const fVis = 1 - turn34 / 0.36;
    const fEarX = 94 - (1 - fVis) * 8;
    ctx.fillStyle = cfg.balaclava ? "#1e202c" : cfg.skin;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.85;
    ctx.beginPath();
    ctx.moveTo(fEarX - 4, earY - 20);
    ctx.bezierCurveTo(fEarX + 22 * fVis, earY - 22, fEarX + 24 * fVis, earY + 22, fEarX - 4, earY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = cfg.balaclava ? "#1e202c" : cfg.skin;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.85;
  ctx.beginPath();
  ctx.moveTo(earX + 4, earY - 22);
  ctx.bezierCurveTo(earX - 24, earY - 24, earX - 26, earY + 24, earX + 4, earY + 22);
  if (isProfile || halfFace45) {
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

  // ---- FACE SUB-NODES (Eyes Node + Nose + Mouth Node!) ----
  // Classic 2D perspective pitch: features shift DOWN + slightly foreshorten on high angle, UP on low angle!
  const facePitchY = hi * 30 - lo * 26;
  const facePitchScaleY = 1 - hi * 0.14 - lo * 0.05;
  ctx.save();
  if (isProfile) {
    // True side-profile alignment: single near eye right behind brow/nose bridge (x=+50) & mouth near front lip edge!
    ctx.translate(46, 2 + facePitchY);
    ctx.scale(0.84, facePitchScaleY);
  } else if (halfFace45) {
    // True 45° half-face foreshortening: near eye full, far eye tucked close to 45° brow edge, crisp 3/4 nose & off-center mouth!
    ctx.translate(42, 2 + facePitchY);
    ctx.scale(0.74, 0.98 * facePitchScaleY);
  } else if (hasContinuousYaw) {
    // Smooth continuous face slide & horizontal foreshortening from 0° dead-front -> 82.5° deep 3/4!
    ctx.translate(turn34 * 44, 4 + facePitchY);
    ctx.scale(1.0 - turn34 * 0.22, facePitchScaleY);
  } else {
    ctx.translate(18 + turn34 * 16, 4 + facePitchY);
    ctx.scale(0.92, facePitchScaleY);
  }

  // Stylized angular 3/4 nose (skip when balaclava covers nose & mouth!)
  if (!isProfile && !cfg.balaclava) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK * (halfFace45 ? 1.35 : 1.15);
    ctx.beginPath();
    if (halfFace45) {
      ctx.moveTo(12, -10);
      ctx.lineTo(30, 12);
      ctx.lineTo(12, 19);
    } else {
      ctx.moveTo(10, -8);
      ctx.lineTo(22, 12);
      ctx.lineTo(8, 17);
    }
    ctx.stroke();
  }

  // Eyes Node + Mouth Node (balaclava hides mouth behind knit mask; subtle fabric crease if talking/shocked)
  drawEyesNode(ctx, expr, blink, mouthOpen, lookX, lookY, liveT, isProfile);
  if (!cfg.balaclava) {
    ctx.save();
    if (isProfile) {
      ctx.translate(18, 2);
      ctx.scale(0.68, 0.96);
    } else if (halfFace45) {
      ctx.translate(10, 2);
      ctx.scale(0.82, 0.96);
    }
    drawMouthNode(ctx, expr, mouthOpen, liveT);
    ctx.restore();
  } else if (expr === "shock" || expr === "awe_gasp" || expr === "happy_relief" || expr === "eager_grin") {
    // Expressive subtle knit fabric curve over mouth area so emotions still pop through ski mask!
    ctx.save();
    ctx.strokeStyle = "rgba(130, 150, 198, 0.34)";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    if (expr === "happy_relief" || expr === "eager_grin") {
      ctx.moveTo(-20, 40);
      ctx.bezierCurveTo(-4, 54, 16, 54, 28, 38);
    } else {
      ctx.moveTo(-14, 46);
      ctx.bezierCurveTo(-4, 38, 10, 38, 18, 46);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Optional stylized angular-round glasses
  if (cfg.glasses) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    if (isProfile) {
      // Single side-profile lens right over eye + temple arm sweeping straight back to ear!
      ctx.beginPath();
      ctx.moveTo(-16, -14);
      ctx.lineTo(22, -14);
      ctx.bezierCurveTo(26, 12, 16, 22, 3, 22);
      ctx.bezierCurveTo(-12, 22, -20, 12, -16, -14);
      ctx.closePath();
      ctx.stroke();
      // Temple arm back to ear
      ctx.beginPath();
      ctx.moveTo(-17, -4);
      ctx.lineTo(-92, 6);
      ctx.stroke();
    } else {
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
  }

  // Optional comic dark sunglasses (asymmetric Bézier wayfarer shades with crisp specular glint)
  if (cfg.sunglasses) {
    ctx.save();
    for (const gx of [-34, 34]) {
      const traceLens = () => {
        ctx.beginPath();
        ctx.moveTo(gx - 28, -20);
        ctx.bezierCurveTo(gx - 10, -23, gx + 12, -23, gx + 28, -19);
        ctx.bezierCurveTo(gx + 31, -2, gx + 22, 16, gx + 2, 16);
        ctx.bezierCurveTo(gx - 18, 16, gx - 30, 2, gx - 28, -20);
        ctx.closePath();
      };
      traceLens();
      ctx.fillStyle = "#191524";
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Subtle diagonal cyan-white comic glint across dark lens
      ctx.fillStyle = "rgba(180, 215, 255, 0.28)";
      ctx.beginPath();
      ctx.moveTo(gx - 16, -24);
      ctx.lineTo(gx - 4, -24);
      ctx.lineTo(gx - 20, 18);
      ctx.lineTo(gx - 30, 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      traceLens();
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6.5;
      ctx.stroke();
    }
    // Bridge & temple bar
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.bezierCurveTo(-3, -15, 3, -15, 8, -12);
    ctx.stroke();
    ctx.restore();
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

  // Animated glistening Bézier tears welling under eyes & rolling down cheeks!
  if (tears && !isBack) {
    ctx.save();
    const eyeXs = isProfile ? [30] : [-38, 38];
    const dropT = liveT !== null ? liveT : 0.4;
    for (let i = 0; i < eyeXs.length; i++) {
      const ex = eyeXs[i];
      // Translucent tear sheen pooled along lower eyelid
      ctx.fillStyle = "rgba(186, 232, 255, 0.78)";
      ctx.beginPath();
      ctx.moveTo(ex - 16, 8);
      ctx.bezierCurveTo(ex - 6, 18, ex + 8, 18, ex + 16, 8);
      ctx.bezierCurveTo(ex + 6, 12, ex - 6, 12, ex - 16, 8);
      ctx.closePath();
      ctx.fill();

      // Animated sliding teardrop rolling down cheek (deterministic from liveT!)
      const ph = (dropT * 0.72 + i * 0.45) % 1;
      const ty = 14 + ph * 64;
      const tx = ex + (i === 0 ? -4 : 4) * ph;
      const sc = 0.75 + 0.35 * Math.sin(ph * Math.PI);
      const alpha = Math.min(1, ph * 4) * Math.min(1, (1 - ph) * 3.5);
      ctx.save();
      ctx.globalAlpha = alpha * 0.92;
      ctx.translate(tx, ty);
      ctx.scale(sc, sc);
      ctx.fillStyle = "#bce9ff";
      ctx.strokeStyle = "#3a6e99";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.bezierCurveTo(8, -1, 10, 9, 0, 14);
      ctx.bezierCurveTo(-10, 9, -8, -1, 0, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tiny white specular glint on teardrop
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.bezierCurveTo(1, 0, 2, 5, -1, 6);
      ctx.bezierCurveTo(-3, 5, -3, 1, -2, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.restore(); // end head pivot
}

/** Sculpted refined angular interior hair cap & subtle crisp cut bangs ABOVE eyebrows! */
function drawStylizedHairInterior(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  isProfile: boolean,
  turn34: number
) {
  if (cfg.hairStyle === "scientist_bald" || cfg.balaclava || cfg.hairStyle === "beanie") return;
  ctx.save();
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.78;
  ctx.lineJoin = "miter";
  ctx.miterLimit = 2.4;

  ctx.beginPath();
  ctx.moveTo(-125, -135);
  ctx.lineTo(125, -135);
  ctx.lineTo(125, -56);

  if (isProfile) {
    // Clean refined side-profile hairline: subtle angled fringe -> sleek sideburn -> smooth nape!
    ctx.lineTo(74, -55);
    ctx.lineTo(54, -48);
    ctx.lineTo(36, -58);
    ctx.lineTo(14, -49);
    ctx.lineTo(-10, -54);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-36, -2);
    ctx.lineTo(-54, 54);
    ctx.lineTo(-76, 86);
    ctx.lineTo(-125, 86);
  } else if (cfg.hairStyle === "messy_crop" || cfg.hairStyle === "spiky_sweep" || cfg.hairStyle === "spiky_crown") {
    // Subtle refined graphic cut bangs: gentler shallower notches (y = -58..-48, full brow clearance!)
    const sh = turn34 * 10;
    ctx.lineTo(84 + sh, -56);
    ctx.lineTo(62 + sh, -48);
    ctx.lineTo(42 + sh, -59);
    ctx.lineTo(18 + sh, -47);
    ctx.lineTo(-4 + sh, -59);
    ctx.lineTo(-32 + sh, -49);
    ctx.lineTo(-58 + sh, -58);
    ctx.lineTo(-88, -32);
    ctx.lineTo(-104, -2);
    ctx.lineTo(-125, -2);
  } else {
    // Side-part / bob / long_hair: sleek refined diagonal part above eyebrows
    ctx.lineTo(78, -54);
    ctx.lineTo(30, -49);
    ctx.lineTo(14, -60);
    ctx.lineTo(-44, -50);
    ctx.lineTo(-90, -34);
    ctx.lineTo(-125, -20);
  }

  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * SILHOUETTE BREAKER: Compact, refined angular hair planes breaking gently past the crown.
 * Clean graphic corners without overly aggressive sawtooth spikes.
 */
function drawStylizedHairExterior(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  isProfile: boolean,
  isBack: boolean
) {
  if (cfg.hairStyle === "scientist_bald" || cfg.balaclava) return;

  if (cfg.hairStyle === "beanie") {
    // Chunky folded knit beanie (100% asymmetric cubic Bézier curves + rib cuff)
    const bCol = cfg.accentColor || "#d99b26";
    const bDark = shadeHex(bCol, 0.78);
    ctx.save();
    // Upper slouched knit crown
    ctx.fillStyle = bCol;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.92;
    ctx.beginPath();
    ctx.moveTo(-104, -44);
    ctx.bezierCurveTo(-112, -108, -56, -142, 4, -138);
    ctx.bezierCurveTo(64, -134, 104, -102, 100, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Chunky folded knit brim cuff
    ctx.fillStyle = bDark;
    ctx.beginPath();
    ctx.moveTo(-108, -46);
    ctx.bezierCurveTo(-52, -62, 52, -62, 104, -44);
    ctx.lineTo(100, -18);
    ctx.bezierCurveTo(48, -32, -48, -32, -104, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Thin interior rib creases on cuff
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK * 0.85;
    for (const rx of [-66, -24, 20, 62]) {
      ctx.beginPath();
      ctx.moveTo(rx, -48);
      ctx.lineTo(rx - 3, -24);
      ctx.stroke();
    }
    // Two small stylized hair tufts peeking cleanly out below front cuff (not on back view)
    if (!isBack) {
      ctx.fillStyle = cfg.hairColor;
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = INNER_INK * 1.1;
      ctx.beginPath();
      ctx.moveTo(-48, -24);
      ctx.bezierCurveTo(-56, -8, -42, -4, -30, -22);
      ctx.bezierCurveTo(-18, -2, 0, -6, 6, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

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

  if (cfg.hairStyle === "side_part" || cfg.hairStyle === "scientist_part") {
    ctx.save();
    ctx.fillStyle = cfg.hairColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.92;
    ctx.lineJoin = "miter";
    ctx.miterLimit = 2.4;
    ctx.beginPath();
    ctx.moveTo(-58, -96);
    ctx.lineTo(-14, -120);
    ctx.lineTo(42, -119);
    ctx.lineTo(62, -104);
    ctx.lineTo(40, -96);
    ctx.lineTo(-10, -90);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-58, -96);
    ctx.lineTo(-14, -120);
    ctx.lineTo(42, -119);
    ctx.lineTo(62, -104);
    ctx.lineTo(40, -96);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (cfg.hairStyle === "long_hair" || cfg.hairStyle === "bob" || cfg.hairStyle === "bun") {
    const flip = isBack ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);
    ctx.fillStyle = cfg.hairColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.95;
    ctx.lineJoin = "miter";
    ctx.miterLimit = 2.4;
    ctx.beginPath();
    ctx.moveTo(-88, -72);
    ctx.quadraticCurveTo(-80, -106, -54, -116);
    ctx.lineTo(-12, -124);
    ctx.lineTo(36, -122);
    ctx.quadraticCurveTo(72, -108, 86, -76);
    ctx.lineTo(20, -76);
    ctx.lineTo(-88, -72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-88, -72);
    ctx.quadraticCurveTo(-80, -106, -54, -116);
    ctx.lineTo(-12, -124);
    ctx.lineTo(36, -122);
    ctx.quadraticCurveTo(72, -108, 86, -76);
    ctx.stroke();
    if (cfg.hairStyle === "bun") {
      ctx.beginPath();
      ctx.moveTo(-60, -112);
      ctx.lineTo(-54, -136);
      ctx.lineTo(-24, -138);
      ctx.lineTo(-16, -118);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Refined compact angular crest: sleek, subtler protrusions hugging the crown cleanly!
  const flip = isBack ? -1 : 1;
  ctx.save();
  ctx.scale(flip, 1);
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = OUTER_INK * 0.95;
  ctx.lineJoin = "miter";
  ctx.miterLimit = 2.4;
  ctx.lineCap = "round";

  const shiftX = isProfile ? -8 : 0;
  ctx.beginPath();
  ctx.moveTo(-84 + shiftX, -78);
  // Subtle back-left tuft
  ctx.quadraticCurveTo(-84 + shiftX, -104, -54 + shiftX, -120);
  ctx.lineTo(-40 + shiftX, -108);
  // Refined swept center crest (gentler height y = -128 instead of aggressive -136!)
  ctx.quadraticCurveTo(-8 + shiftX, -129, 36 + shiftX, -128);
  ctx.lineTo(28 + shiftX, -108);
  // Subtle right cowlick hugging crown (no aggressive protruding side needle!)
  ctx.lineTo(68 + shiftX, -113);
  ctx.lineTo(62 + shiftX, -98);
  ctx.quadraticCurveTo(78 + shiftX, -92, 78 + shiftX, -76);
  // Close seamlessly inside hair cap (filled only!)
  ctx.lineTo(18 + shiftX, -74);
  ctx.lineTo(-84 + shiftX, -78);
  ctx.closePath();
  ctx.fill();

  // Stroke ONLY the outer crest
  ctx.beginPath();
  ctx.moveTo(-84 + shiftX, -78);
  ctx.quadraticCurveTo(-84 + shiftX, -104, -54 + shiftX, -120);
  ctx.lineTo(-40 + shiftX, -108);
  ctx.quadraticCurveTo(-8 + shiftX, -129, 36 + shiftX, -128);
  ctx.lineTo(28 + shiftX, -108);
  ctx.lineTo(68 + shiftX, -113);
  ctx.lineTo(62 + shiftX, -98);
  ctx.quadraticCurveTo(78 + shiftX, -92, 78 + shiftX, -76);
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
  liveT: number | null,
  singleProfile = false
) {
  const lx = lookX * 9;
  const ly = lookY * 7;
  const isLive = liveT !== null;
  const tL = liveT ?? 0;
  const browBreath = isLive ? Math.sin(tL * 1.9) * 1.2 : 0;
  const trembleX = isLive ? Math.sin(tL * 15) * 0.7 : 0;
  const trembleY = isLive ? Math.cos(tL * 18) * 0.55 : 0;
  const eyeXs = singleProfile ? [2] : [-34, 34];

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expr === "relieved_squeeze" || expr === "eyes_closed") {
    const sq = isLive ? Math.sin(tL * 3.4) * 1.1 : 0;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    if (singleProfile) {
      ctx.moveTo(-14, -14 + sq * 0.4);
      ctx.lineTo(18 - sq * 0.4, -2);
      ctx.lineTo(-14, 10 - sq * 0.4);
    } else {
      ctx.moveTo(-54, -14 + sq * 0.4);
      ctx.lineTo(-22 + sq * 0.4, -2);
      ctx.lineTo(-54, 10 - sq * 0.4);
      ctx.moveTo(54, -14 + sq * 0.4);
      ctx.lineTo(22 - sq * 0.4, -2);
      ctx.lineTo(54, 10 - sq * 0.4);
    }
    ctx.stroke();
  } else if (expr === "happy_relief") {
    const smileDrive = Math.max(0, Math.min(1, mouthOpen * 0.85 + 0.15));
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 8.5;
    for (const ex of eyeXs) {
      ctx.beginPath();
      ctx.moveTo(ex - 16, 4);
      ctx.bezierCurveTo(ex - 8, -14 - smileDrive * 3, ex + 10, -14 - smileDrive * 3, ex + 16, 4);
      ctx.stroke();
    }
    ctx.lineWidth = 6.5;
    const by = -28 - smileDrive * 4 - browBreath;
    ctx.beginPath();
    for (const ex of eyeXs) {
      ctx.moveTo(ex - 16, by + 2);
      ctx.quadraticCurveTo(ex, by - 5, ex + 16, by + 2);
    }
    ctx.stroke();
  } else if (expr === "shock" || expr === "awe_gasp" || expr === "amazed_smile") {
    const isAmazed = expr === "amazed_smile";
    const isAwe = expr === "awe_gasp";
    ctx.lineWidth = 6.5;
    const shockXs = singleProfile ? [2] : [-30, 32];
    const rx = isAmazed ? 20 : isAwe ? 22 : 24;
    const ry = isAmazed ? 22 : isAwe ? 24 : 26;
    for (const ex of shockXs) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(ex - rx, -4);
      ctx.bezierCurveTo(ex - rx, -4 - ry, ex + rx * 0.92, -6 - ry, ex + rx, -4);
      ctx.bezierCurveTo(ex + rx, -4 + ry, ex - rx * 0.92, -2 + ry, ex - rx, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const px = ex + lx * 0.55 + (isAmazed ? 0 : trembleX) + (singleProfile ? 4 : 0);
      const py = -2 + ly * 0.55 + (isAmazed ? 0 : trembleY);
      const pr = isAmazed ? 9.5 : isAwe ? 7.5 : 6.0;
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(px - pr, py - 1);
      ctx.bezierCurveTo(px - pr, py - pr * 1.15, px + pr, py - pr * 1.15, px + pr, py - 1);
      ctx.bezierCurveTo(px + pr, py + pr * 1.05, px - pr, py + pr * 1.05, px - pr, py - 1);
      ctx.closePath();
      ctx.fill();

      // Bright lively catchlight dot on amazed/awe eyes so they sparkle with realization!
      if (isAmazed || isAwe) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px - pr * 0.55, py - pr * 0.65, 4.8, 4.8);
      }
    }
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    if (isAwe && !singleProfile) {
      // Asymmetric intrigued/amazed brows: left brow high arched, right brow slightly flatter!
      ctx.moveTo(-50, -34);
      ctx.quadraticCurveTo(-30, -49, -10, -36);
      ctx.moveTo(12, -32);
      ctx.quadraticCurveTo(32, -40, 52, -31);
    } else if (isAmazed) {
      for (const ex of shockXs) {
        ctx.moveTo(ex - 20, -34 - browBreath);
        ctx.quadraticCurveTo(ex, -46 - browBreath, ex + 20, -34 - browBreath);
      }
    } else {
      for (const ex of shockXs) {
        ctx.moveTo(ex - 22, -38);
        ctx.quadraticCurveTo(ex, -50, ex + 22, -38);
      }
    }
    ctx.stroke();
  } else if (expr === "deadpan" || expr === "eager_grin" || expr === "angry_scowl") {
    const isEager = expr === "eager_grin";
    const isScowl = expr === "angry_scowl";
    for (const ex of eyeXs) {
      ctx.save();
      ctx.fillStyle = "#f2f4f8";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6;
      const lidY = isEager ? -9 : isScowl ? -4 : -6;
      ctx.beginPath();
      ctx.moveTo(ex - 22, lidY);
      ctx.lineTo(ex + 22, lidY);
      ctx.bezierCurveTo(ex + 22, 16, ex - 22, 16, ex - 22, lidY);
      ctx.closePath();
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = CHAR_INK;
      const px = ex + lx * 0.45 + (singleProfile ? 5 : 0);
      ctx.beginPath();
      ctx.moveTo(px - 10, lidY);
      ctx.lineTo(px + 10, lidY);
      ctx.bezierCurveTo(px + 9, 10, px - 9, 10, px - 10, lidY);
      ctx.closePath();
      ctx.fill();
      if (isEager) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px - 4, lidY + 2, 4.2, 4.2);
      }
      ctx.restore();

      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      if (isScowl && !singleProfile) {
        const innerDown = ex < 0 ? 7 : -7;
        ctx.moveTo(ex - 23, lidY - innerDown * 0.5);
        ctx.lineTo(ex + 23, lidY + innerDown * 0.5);
      } else {
        ctx.moveTo(ex - 23, lidY);
        ctx.lineTo(ex + 23, lidY);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    if (isScowl) {
      if (singleProfile) {
        ctx.moveTo(-18, -28);
        ctx.lineTo(22, -14);
      } else {
        ctx.moveTo(-54, -29);
        ctx.lineTo(-12, -13);
        ctx.moveTo(54, -29);
        ctx.lineTo(12, -13);
      }
    } else if (isEager && !singleProfile) {
      // Confident cocked-brow eager look!
      ctx.moveTo(-52, -26);
      ctx.quadraticCurveTo(-32, -37, -14, -28);
      ctx.moveTo(14, -24);
      ctx.quadraticCurveTo(32, -28, 52, -22);
    } else {
      for (const ex of eyeXs) {
        ctx.moveTo(ex - 20, -25);
        ctx.lineTo(ex + 20, -25);
      }
    }
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    for (const ex of eyeXs) {
      ctx.moveTo(ex - 15 + lx * 0.4, -2 + ly * 0.4);
      ctx.lineTo(ex + 15 + lx * 0.4, -2 + ly * 0.4);
    }
    ctx.stroke();
  } else {
    const eh = 13 + (isLive ? Math.sin(tL * 3.1) * 0.9 : 0);
    const normXs = singleProfile ? [4] : [-32, 34];
    for (const ex of normXs) {
      const cxE = ex + lx;
      const cyE = -4 + ly;
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath();
      ctx.moveTo(cxE - 9, cyE);
      ctx.bezierCurveTo(cxE - 9, cyE - eh, cxE + 9, cyE - eh, cxE + 9, cyE);
      ctx.bezierCurveTo(cxE + 8, cyE + eh * 0.95, cxE - 8, cyE + eh * 0.95, cxE - 9, cyE);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cxE - 4, cyE - eh * 0.55, 4.2, 4.2);
    }

    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    if (expr === "suspicious" || expr === "angry_panic" || expr === "furious_shout") {
      const slope = expr === "furious_shout" ? 16 : expr === "angry_panic" ? 13 : 6;
      ctx.beginPath();
      if (singleProfile) {
        ctx.moveTo(-18, -26);
        ctx.lineTo(22, -24 + slope);
      } else {
        ctx.moveTo(-54, -26);
        ctx.lineTo(-14, -24 + slope);
        ctx.moveTo(54, -26);
        ctx.lineTo(14, -24 + slope);
      }
      ctx.stroke();
    } else if (expr === "warm_smirk") {
      // Calm knowing relaxed brows (one gently lifted!)
      ctx.beginPath();
      if (singleProfile) {
        ctx.moveTo(-16, -29 - browBreath * 0.4);
        ctx.quadraticCurveTo(2, -35 - browBreath * 0.4, 20, -29 - browBreath * 0.4);
      } else {
        ctx.moveTo(-48, -27 - browBreath * 0.4);
        ctx.quadraticCurveTo(-32, -34 - browBreath * 0.4, -16, -27 - browBreath * 0.4);
        ctx.moveTo(18, -30 - browBreath * 0.4);
        ctx.quadraticCurveTo(34, -38 - browBreath * 0.4, 50, -29 - browBreath * 0.4);
      }
      ctx.stroke();
    } else if (expr === "nervous" || expr === "sad_plead") {
      ctx.beginPath();
      if (singleProfile) {
        ctx.moveTo(-18, -20 + browBreath * 0.6);
        ctx.lineTo(20, -32 - browBreath * 0.5);
      } else {
        ctx.moveTo(-52, -20 + browBreath * 0.6);
        ctx.lineTo(-14, -32 - browBreath * 0.5);
        ctx.moveTo(52, -20 + browBreath * 0.6);
        ctx.lineTo(14, -32 - browBreath * 0.5);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      for (const ex of normXs) {
        ctx.moveTo(ex - 16, -26 + browBreath * 0.5);
        ctx.quadraticCurveTo(ex, -30 + browBreath * 0.5, ex + 16, -26 + browBreath * 0.5);
      }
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
  } else if (expr === "furious_shout") {
    // Roaring wide open shouting mouth (inverted trapezoid arch with sharp upper tooth row!)
    const shoutAmt = Math.max(0.45, Math.min(1.0, mouthOpen * 0.9 + 0.45));
    const mw = 28 + shoutAmt * 10;
    const topY = 32;
    const botY = 48 + shoutAmt * 22;
    const traceRoar = () => {
      ctx.beginPath();
      ctx.moveTo(-mw * 0.82, topY);
      ctx.quadraticCurveTo(0, topY - 8, mw * 0.82, topY);
      ctx.bezierCurveTo(mw * 1.06, botY, -mw * 1.06, botY, -mw * 0.82, topY);
      ctx.closePath();
    };
    traceRoar();
    ctx.fillStyle = "#4d1220";
    ctx.fill();
    ctx.save();
    traceRoar();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw, topY - 6, mw * 2, 12);
    ctx.fillStyle = "#d95b68";
    ctx.beginPath();
    ctx.moveTo(-16, botY + 4);
    ctx.bezierCurveTo(-10, botY - 11, 10, botY - 11, 16, botY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    traceRoar();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6.5;
    ctx.stroke();
  } else if (expr === "angry_scowl") {
    // Cold tight downward grimace with subtle angry corner sneer!
    const q = isLive ? Math.sin(tL * 8) * 1.2 : 0;
    ctx.beginPath();
    ctx.moveTo(-26, 52 + q);
    ctx.bezierCurveTo(-12, 38, 10, 40, 26, 56 - q);
    ctx.stroke();
  } else if (expr === "amazed_smile") {
    // Bright open delighted smile (taller & softer than happy_relief, paired with wide sparkling eyes!)
    const openAmt = Math.max(0.25, Math.min(0.85, mouthOpen * 0.7 + 0.25));
    const mw = 24 + openAmt * 7;
    const topY = 38;
    const botY = 50 + openAmt * 16;
    const traceJoy = () => {
      ctx.beginPath();
      ctx.moveTo(-mw, topY);
      ctx.quadraticCurveTo(0, topY + 7, mw, topY);
      ctx.bezierCurveTo(mw * 0.65, botY, -mw * 0.65, botY, -mw, topY);
      ctx.closePath();
    };
    traceJoy();
    ctx.fillStyle = "#692030";
    ctx.fill();
    ctx.save();
    traceJoy();
    ctx.clip();
    ctx.fillStyle = "#e8707c";
    ctx.beginPath();
    ctx.moveTo(-14, botY + 3);
    ctx.bezierCurveTo(-8, botY - 9, 8, botY - 9, 14, botY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    traceJoy();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6.5;
    ctx.stroke();
  } else if (expr === "eager_grin") {
    // Asymmetric sly/eager smirk curving up confidently on one side!
    const pulse = isLive ? Math.sin(tL * 3.2) * 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(-24, 46);
    ctx.bezierCurveTo(-4, 52 + pulse, 14, 48, 28, 35 - pulse);
    ctx.stroke();
  } else if (expr === "warm_smirk") {
    // Calm, poised, mastermind closed upward smile!
    const pulse = isLive ? Math.sin(tL * 2.2) * 1.2 : 0;
    ctx.beginPath();
    ctx.moveTo(-22, 42);
    ctx.bezierCurveTo(-8, 56 + pulse, 12, 56 + pulse, 24, 40);
    ctx.stroke();
  } else if (expr === "awe_gasp") {
    // Small soft amazed open mouth ("wait... what?!") — much subtler than full shock O!
    const g = isLive ? Math.sin(tL * 3.8) * 1.1 : 0;
    ctx.fillStyle = "#5c1b29";
    ctx.beginPath();
    ctx.moveTo(-12, 46);
    ctx.bezierCurveTo(-12, 34 - g, 12, 34 - g, 12, 46);
    ctx.bezierCurveTo(12, 57 + g, -12, 57 + g, -12, 46);
    ctx.closePath();
    ctx.fill();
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
    dancePhase = 0,
    wavePhase = 0,
    seated = false,
    posture: postureOpt,
    actionPhase = 0.5,
    tears = false,
    tremble = 0,
    lookX = 0,
    lookY = 0,
    breath = 0,
    squash = 0,
    armOffsetL = [0, 0],
    armOffsetR = [0, 0],
    bodyLean = 0,
    cameraPitch = 0,
    cameraYaw,
    liveTime,
    liveSeed = 0,
  } = opts;

  const pitch = Math.max(-1, Math.min(1, cameraPitch));
  const pitchHi = Math.max(0, pitch);
  const pitchLo = Math.max(0, -pitch);

  // Fine 48-step (7.5°) procedural turnaround when `cameraYaw` (0..PI) is provided!
  const hasContinuousYaw = cameraYaw !== undefined;
  const yawDegRaw = hasContinuousYaw ? (Math.max(0, Math.min(Math.PI, cameraYaw)) * 180) / Math.PI : 0;
  const yawDegQ = hasContinuousYaw ? Math.round(yawDegRaw / 7.5) * 7.5 : 0;
  const yawRadQ = (yawDegQ * Math.PI) / 180;

  const hasLive = liveTime !== undefined;
  const lt = hasLive ? liveTime + liveSeed * 1.73 : 0;

  const effBreath = hasLive ? breath + Math.sin(lt * 1.75) * 0.18 : breath;
  const effHeadTilt = hasLive ? headTilt + Math.sin(lt * 1.15 + 0.5) * 0.012 : headTilt;
  const effLookX = hasLive ? lookX + Math.sin(lt * 0.95 + 0.8) * 0.08 : lookX;
  const effLookY = hasLive ? lookY + Math.cos(lt * 1.05 + 0.4) * 0.05 : lookY;
  const autoBlink =
    hasLive &&
    expr !== "shock" &&
    expr !== "furious_shout" &&
    expr !== "awe_gasp" &&
    (lt + 1.4) % 3.6 > 3.47;
  const effBlink = blink || autoBlink;

  const posture: CharPosture = postureOpt ?? (seated ? "seated" : "standing");
  const isSeated = posture === "seated";
  const isKneeling = posture === "kneeling";
  const isCrawling = posture === "crawling";
  const isLying = posture === "lying";

  const isProfile = hasContinuousYaw ? yawDegQ >= 82.5 && yawDegQ <= 101.25 : view === "profile";
  const isBack = hasContinuousYaw ? yawDegQ > 161.25 : view === "back";
  const isBack34 = hasContinuousYaw ? yawDegQ > 101.25 && yawDegQ <= 161.25 : view === "back_three_quarter";
  const isThreeQuarter = hasContinuousYaw ? yawDegQ > 0 && yawDegQ < 82.5 : view === "three_quarter";
  // Continuous turn34 (0.0 at 0° dead-front -> 0.96 at 82.5° deep 3/4), profileBlend (sin^1.4), and backT (0..1)!
  const turn34 = hasContinuousYaw
    ? isProfile
      ? 1.0
      : isBack
        ? 0.0
        : isBack34
          ? 0.68
          : (yawDegQ / 82.5) * 0.96
    : isProfile
      ? 1.0
      : isThreeQuarter || isBack34
        ? 0.68
        : 0.34;
  const profileBlend = hasContinuousYaw ? Math.pow(Math.sin(yawRadQ), 1.4) : isProfile ? 1 : 0;
  const backT = hasContinuousYaw && isBack34 ? Math.max(0, Math.min(1, (yawDegQ - 101.25) / 60)) : 0.5;

  ctx.save();
  if ((hasContinuousYaw || isProfile || isThreeQuarter || isBack34) && facing === -1) {
    ctx.translate(600, 0);
    ctx.scale(-1, 1);
  }

  // Optional trembling micro-shiver (for "Дрожа, ты ползёшь" & tearful shock!)
  if (tremble > 0) {
    const shT = hasLive ? lt : actionPhase * 10;
    ctx.translate(Math.sin(shT * 31) * tremble * 4.5, Math.cos(shT * 27) * tremble * 2.5);
  }

  // Grounded sole pivot at `(300, 960)` for whole-body squash/lean
  const soleY = 960;

  // =========================================================================
  // DEDICATED FEATURE-ANIMATION POSTURE: TRUE HANDS-AND-KNEES CRAWLING!
  // Seamless shoulder/collar-tucked neck bridge + lifted head looking forward!
  // =========================================================================
  if (isCrawling) {
    const cyc = walkPhase * Math.PI * 2;
    const armFwd = Math.sin(cyc) * 56;
    const kneeFwd = Math.sin(cyc + Math.PI) * 48;
    const liftNearHand = Math.max(0, Math.cos(cyc)) * 26;
    const liftFarHand = Math.max(0, -Math.cos(cyc)) * 26;
    const bobC = Math.abs(Math.sin(cyc)) * 9;

    // 1. Far crawling knee + shin sliding along ground
    ctx.save();
    ctx.fillStyle = shadeHex(cfg.pantsColor, 0.78);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const fkX = 212 - kneeFwd * 0.6;
    const fkY = soleY - 26;
    ctx.beginPath();
    ctx.moveTo(188, 768 - bobC);
    ctx.bezierCurveTo(222, 818, fkX + 26, fkY - 35, fkX + 18, fkY + 14);
    ctx.bezierCurveTo(fkX - 18, fkY + 22, fkX - 96, fkY + 18, fkX - 114, fkY + 8);
    ctx.lineTo(fkX - 108, fkY - 22);
    ctx.bezierCurveTo(fkX - 50, fkY - 20, fkX - 24, fkY - 24, 160, 788 - bobC);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Far reaching hand planting onto puddle surface
    drawArmNode(
      ctx,
      366,
      716 - bobC,
      416 - armFwd * 0.45,
      826 - liftFarHand * 0.5,
      434 - armFwd,
      soleY - 22 - liftFarHand,
      cfg.topColor,
      cfg.skin,
      true,
      cfg.wristband
    );

    // 3. LOWER JACKET LAYER: Hunched forward crawling torso (spine angle = 1.02 rad!)
    const crawlSpine = 1.02;
    const collarX = 270 + Math.sin(crawlSpine) * 154;
    const collarY = 774 - bobC - Math.cos(crawlSpine) * 154;

    ctx.save();
    ctx.translate(270, 774 - bobC);
    ctx.rotate(crawlSpine);
    drawTorsoNode(ctx, cfg, 0, -162, 165, true, false, 1.0, effBreath);
    ctx.restore();

    // 4. MIDDLE LAYER: INDEPENDENT SPINE-ALIGNED NECK (tucked INSIDE the hoodie collar!)
    drawNeckNode(ctx, cfg, collarX + headShiftX * 14, collarY, crawlSpine, 42);

    // 5. UPPER JACKET COLLAR LAYER: Curved front hoodie collar rim wrapping OVER the base of the neck!
    ctx.save();
    ctx.translate(collarX, collarY);
    ctx.rotate(crawlSpine);
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-42, 18);
    ctx.bezierCurveTo(-18, -6, 24, -6, 48, 16);
    ctx.bezierCurveTo(42, 42, 14, 52, -20, 48);
    ctx.bezierCurveTo(-40, 44, -48, 32, -42, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp curved upper collar fold line hugging the neck naturally
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(-30, 14);
    ctx.bezierCurveTo(-8, 28, 18, 28, 36, 16);
    ctx.stroke();
    ctx.restore();

    // 6. Near crawling knee + sneaker cycling cleanly in foreground
    ctx.save();
    ctx.fillStyle = cfg.pantsColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const nkX = 202 + kneeFwd * 0.6;
    const nkY = soleY - 22;
    ctx.beginPath();
    ctx.moveTo(176, 776 - bobC);
    ctx.bezierCurveTo(214, 824, nkX + 28, nkY - 35, nkX + 20, nkY + 14);
    ctx.bezierCurveTo(nkX - 18, nkY + 22, nkX - 98, nkY + 18, nkX - 118, nkY + 10);
    ctx.lineTo(nkX - 112, nkY - 22);
    ctx.bezierCurveTo(nkX - 52, nkY - 18, nkX - 22, nkY - 22, 148, 798 - bobC);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#252b38";
    ctx.beginPath();
    ctx.moveTo(nkX - 102, nkY - 20);
    ctx.lineTo(nkX - 102, nkY + 18);
    ctx.lineTo(nkX - 140, nkY + 18);
    ctx.bezierCurveTo(nkX - 144, nkY, nkX - 134, nkY - 18, nkX - 102, nkY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 7. Near reaching arm extending forward into puddles!
    drawArmNode(
      ctx,
      344,
      728 - bobC,
      390 + armFwd * 0.45,
      834 - liftNearHand * 0.5,
      422 + armFwd,
      soleY - 20 - liftNearHand,
      cfg.topColor,
      cfg.skin,
      false,
      null
    );

    // 8. TOP LAYER: INDEPENDENT LIFTED HEAD (`omitNeck: true`, pivoted at top end of spine neck!)
    drawHeadNode(
      ctx,
      cfg,
      collarX,
      collarY,
      effHeadTilt - 0.08,
      headShiftX,
      true,
      false,
      1.0,
      expr,
      effBlink,
      mouthOpen,
      effLookX,
      effLookY,
      sweat,
      tears,
      hasLive ? lt : null,
      crawlSpine,
      true // Neck already drawn cleanly underneath upper jacket collar layer!
    );
    ctx.restore();
    return;
  }

  // =========================================================================
  // DEDICATED FEATURE-ANIMATION POSTURE: SUPINE LYING ON HIS BACK (~45° TO CAMERA!)
  // Both shoulders & chest rest flat on the wet asphalt, near knee gently bent up,
  // head resting on bunched hood & tilting softly LEFT (~45°) toward the viewer!
  // =========================================================================
  if (isLying) {
    const turnP = Math.max(0, Math.min(1, actionPhase));
    const groundY = soleY - 62;
    const breathRise = effBreath * 4.5;
    // Gently fit full supine length (feet + hair spikes) with clean unclipped margins inside 600px card!
    ctx.save();
    ctx.translate(300, soleY);
    ctx.scale(0.93, 0.93);
    ctx.translate(-300, -soleY);
    ctx.translate(-42, 0);

    // 1. Far outstretched leg resting flat on wet asphalt
    ctx.save();
    ctx.fillStyle = shadeHex(cfg.pantsColor, 0.78);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(272, groundY - 24);
    ctx.bezierCurveTo(212, groundY - 34, 152, groundY - 18, 86, groundY + 4);
    ctx.lineTo(94, groundY + 34);
    ctx.bezierCurveTo(156, groundY + 20, 214, groundY + 12, 276, groundY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Far sneaker resting on side
    ctx.fillStyle = "#1b1f2b";
    ctx.beginPath();
    ctx.moveTo(92, groundY + 2);
    ctx.lineTo(54, groundY + 10);
    ctx.lineTo(62, groundY + 40);
    ctx.bezierCurveTo(78, groundY + 42, 92, groundY + 36, 98, groundY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Near leg lying supine with softly bent knee rising naturally in 3/4 depth!
    ctx.fillStyle = cfg.pantsColor;
    ctx.beginPath();
    ctx.moveTo(286, groundY + 2);
    ctx.bezierCurveTo(234, groundY - 42, 186, groundY - 46, 158, groundY - 14);
    ctx.bezierCurveTo(132, groundY + 14, 118, groundY + 30, 102, groundY + 44);
    ctx.lineTo(134, groundY + 56);
    ctx.bezierCurveTo(156, groundY + 38, 174, groundY + 16, 198, groundY + 10);
    ctx.bezierCurveTo(226, groundY + 22, 258, groundY + 36, 294, groundY + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Near sneaker planted on wet pavement
    ctx.fillStyle = "#252b38";
    ctx.beginPath();
    ctx.moveTo(106, groundY + 34);
    ctx.lineTo(74, groundY + 56);
    ctx.lineTo(118, groundY + 62);
    ctx.bezierCurveTo(132, groundY + 56, 134, groundY + 44, 124, groundY + 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Far arm resting relaxed slightly up-back on asphalt behind supine shoulder
    drawArmNode(
      ctx,
      392,
      groundY - 46,
      368,
      groundY - 76,
      324,
      groundY - 72,
      cfg.topColor,
      cfg.skin,
      true,
      cfg.wristband
    );

    // 4. LOWER JACKET LAYER: Bunched olive hood resting on asphalt BEHIND neck & head (like a soft pillow!)
    ctx.save();
    ctx.fillStyle = cfg.collarColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(418, groundY - 48);
    ctx.bezierCurveTo(464, groundY - 62, 514, groundY - 42, 518, groundY + 4);
    ctx.bezierCurveTo(516, groundY + 36, 466, groundY + 42, 424, groundY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. MIDDLE LAYER: INDEPENDENT HORIZONTAL SPINE-ALIGNED NECK (ABOVE back hood, UNDERNEATH front chest jacket!)
    const lieCollarX = 434;
    const lieCollarY = groundY - 8 - breathRise * 0.5;
    drawNeckNode(ctx, cfg, lieCollarX + headShiftX * 14, lieCollarY, 1.48, 42);

    // 6. UPPER JACKET LAYER: Broad supine olive-parka chest & curved front collar rim wrapping OVER the base of the neck!
    ctx.save();
    ctx.fillStyle = cfg.topColor;
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    // Top-far shoulder -> hip
    ctx.moveTo(432, groundY - 46 - breathRise);
    ctx.bezierCurveTo(380, groundY - 56 - breathRise, 318, groundY - 44, 268, groundY - 26);
    // Waist hem curving cleanly down toward near hip
    ctx.bezierCurveTo(256, groundY + 4, 264, groundY + 36, 286, groundY + 48);
    // Near belly/chest side sweeping back to near shoulder
    ctx.bezierCurveTo(346, groundY + 56, 408, groundY + 48, 444, groundY + 22 - breathRise * 0.5);
    // Smooth concave front collar rim hugging cleanly AROUND the base of the neck!
    ctx.bezierCurveTo(434, groundY + 2 - breathRise * 0.6, 428, groundY - 26 - breathRise, 432, groundY - 46 - breathRise);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center parka zipper & hood drawstrings running cleanly down his upward-facing chest!
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(430, groundY - 12 - breathRise);
    ctx.bezierCurveTo(382, groundY - 4 - breathRise * 0.5, 326, groundY + 4, 272, groundY + 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(346, groundY + 18);
    ctx.lineTo(312, groundY + 22);
    ctx.lineTo(316, groundY + 42);
    ctx.stroke();
    ctx.strokeStyle = "#d9e2ec";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(424, groundY - 20 - breathRise);
    ctx.lineTo(392, groundY - 16 - breathRise);
    ctx.moveTo(426, groundY - 4 - breathRise);
    ctx.lineTo(394, groundY + 2 - breathRise);
    ctx.stroke();
    ctx.restore();

    // 7. Near arm resting naturally beside his body on the wet pavement (softly opening as he turns toward us!)
    drawArmNode(
      ctx,
      416,
      groundY + 16,
      368 + turnP * 10,
      groundY + 56,
      312 + turnP * 24,
      groundY + 62 - turnP * 10,
      cfg.topColor,
      cfg.skin,
      false,
      null
    );

    // 8. TOP LAYER: INDEPENDENT HEAD (`omitNeck: true`) — TRUE 45° HALF-FACE!
    // Scale head 0.78× relative to lying body so when lying card scales 1.48× to full adult length,
    // head diameter matches kneeling Max 1:1 while torso & legs read as full adult proportions!
    drawHeadNode(
      ctx,
      { ...cfg, headScale: (cfg.headScale ?? 1.0) * 0.78 },
      lieCollarX,
      lieCollarY,
      1.36 - 0.14 * turnP + effHeadTilt,
      headShiftX,
      false,
      false,
      0.85,
      expr,
      effBlink,
      mouthOpen,
      -(effLookX - 0.12),
      effLookY,
      sweat,
      tears,
      hasLive ? lt : null,
      1.48,
      true, // Neck already sandwiched cleanly between back hood & front chest jacket!
      true, // True 45° half-face (left ear + foreshortened 3/4 face!)
      true  // Flip local X so back of head + left ear rest on lower-near side, face gazes UP & 45° toward viewer!
    );
    ctx.restore();
    ctx.restore();
    return;
  }

  if (squash !== 0 || bodyLean !== 0) {
    ctx.translate(300, soleY);
    if (bodyLean !== 0) ctx.rotate(bodyLean);
    if (squash !== 0) ctx.scale(1 - squash * 0.6, 1 + squash);
    ctx.translate(-300, -soleY);
  }

  const cx =
    armPose === "shove_both" && isProfile
      ? 248
      : isSeated && isProfile
      ? 256
      : 300;
  const bob = walkPhase > 0 && posture === "standing" ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 16 : 0;
  const breathLift = effBreath * 7;

  // ---- BIG–MEDIUM–SMALL VERTICAL PROPORTIONS (adapts to vertical cameraPitch!) ----
  const kneelDrop = isKneeling ? 132 : 0;
  // High top-down foreshortens legs & torso dramatically while head looms forward; low-angle elongates legs!
  const pitchHipShift = posture === "standing" ? pitchHi * 82 - pitchLo * 42 : 0;
  const pitchTorsoTopShift = posture === "standing" ? pitchHi * 176 - pitchLo * 34 : 0;
  const pitchTorsoBotShift = posture === "standing" ? pitchHi * 76 - pitchLo * 38 : 0;
  const hipY = (isSeated && isProfile ? 708 : 756 - bob + (isSeated ? 44 : 0) + kneelDrop * 0.62) + pitchHipShift;
  const torsoTop = (isSeated && isProfile ? 334 : 362 - bob + (isSeated ? 44 : 0)) + kneelDrop - breathLift + pitchTorsoTopShift;
  const torsoBot = (isSeated && isProfile ? 698 : 762 - bob + (isSeated ? 44 : 0)) + kneelDrop * 0.85 + pitchTorsoBotShift;
  const neckX = cx + (isBack ? 0 : turn34 * 10);
  const neckY = torsoTop - 4 + pitchHi * 22 - pitchLo * 8;

  // ---- 1. LEGS NODE (Standing stride, Ladder climb, Kneeling, OR true 90°-bent seated legs!) ----
  const stride = walkPhase > 0 && posture === "standing" ? Math.sin(walkPhase * Math.PI * 2) * (isProfile ? 68 : 36) : 0;
  if (posture === "standing") {
    if (armPose === "climb_ladder") {
      // Opposite-limb rung stepping: alternating high knee/foot lifts matching hand-over-hand ladder climb!
      const cLeg = Math.sin(actionPhase * Math.PI * 2);
      const liftFar = Math.max(0, cLeg) * 82 + 12;
      const liftNear = Math.max(0, -cLeg) * 82 + 12;
      drawLegNode(ctx, cx + 44, hipY, 10, liftFar, soleY, cfg.pantsColor, true, true, pitch);
      drawLegNode(ctx, cx - 44, hipY, -10, liftNear, soleY, cfg.pantsColor, !isBack, false, pitch);
    } else if (isProfile) {
      drawLegNode(ctx, cx - 8, hipY, -14 - stride, Math.max(0, stride * 0.38), soleY, cfg.pantsColor, true, true, pitch);
      drawLegNode(ctx, cx + 10, hipY, 16 + stride, Math.max(0, -stride * 0.38), soleY, cfg.pantsColor, true, false, pitch);
    } else {
      const legHalf = Math.round(44 - profileBlend * 34);
      drawLegNode(ctx, cx + legHalf, hipY, 4 + stride, Math.max(0, -stride * 0.35), soleY, cfg.pantsColor, true, true, pitch);
      drawLegNode(ctx, cx - legHalf, hipY, -4 - stride, Math.max(0, stride * 0.35), soleY, cfg.pantsColor, !isBack && !isBack34, false, pitch);
    }
  } else if (isKneeling) {
    drawKneelingLegNode(ctx, cx, hipY, soleY, cfg.pantsColor, isProfile, true);
    drawKneelingLegNode(ctx, cx, hipY, soleY, cfg.pantsColor, isProfile, false);
  }

  // ---- 2. FAR ARM NODE (pivoted at far shoulder, slightly darker tonal shift for crisp separation!) ----
  const shY = torsoTop + 56;
  const [lxOff, lyOff] = armOffsetL;
  const [rxOff, ryOff] = armOffsetR;
  const runArm = walkPhase > 0 ? Math.sin(walkPhase * Math.PI * 2) * 64 : 0;

  // Far arm sits behind torso on leading (+X) side in 3/4 & profile — angled cleanly outside hem so it reads in silhouette!
  const farShX = cx + Math.round(96 - profileBlend * 70);
  const dWave = Math.sin(dancePhase * Math.PI * 2);
  if (armPose === "hips") {
    drawArmNode(ctx, farShX, shY, farShX + 76 + rxOff * 0.4, shY + 92 + ryOff * 0.4, farShX + 28 + rxOff * 0.2, shY + 194 + ryOff * 0.2, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "plead" || armPose === "raise_right" || armPose === "point") {
    drawArmNode(ctx, farShX, shY, farShX + 76 + rxOff * 0.4, shY + 28 + ryOff * 0.4, farShX + 124 + rxOff, shY - 38 + ryOff, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "hold_both") {
    drawArmNode(ctx, farShX, shY, farShX + 68 + rxOff * 0.4, shY + 42 + ryOff * 0.4, farShX + 86 + rxOff, shY - 18 + ryOff, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "dance") {
    drawArmNode(
      ctx,
      farShX,
      shY,
      farShX + 78 + dWave * 24,
      shY - 14 - dWave * 54,
      farShX + 116 + dWave * 36,
      shY - 102 - dWave * 74,
      cfg.topColor,
      cfg.skin,
      true,
      cfg.wristband
    );
  } else if (armPose === "hold_phone") {
    if (isProfile) {
      drawArmNode(ctx, farShX, shY, farShX + 44, shY + 106, farShX + 126, shY + 72, cfg.topColor, cfg.skin, true, cfg.wristband);
    } else {
      drawArmNode(ctx, farShX, shY, farShX + 28, shY + 104, farShX - 18, shY + 128, cfg.topColor, cfg.skin, true, cfg.wristband);
    }
  } else if (armPose === "hold_crowbar") {
    drawArmNode(ctx, farShX, shY, farShX + 42, shY + 116, farShX + 34, shY + 224, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "hold_gamepad") {
    drawArmNode(ctx, farShX, shY, farShX + 28, shY + 102, cx + 38, shY + 136, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "wave") {
    drawArmNode(ctx, farShX, shY, farShX + 34, shY + 124, farShX + 26, shY + 236, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "shove_both") {
    // Coiled -> explosive two-handed forward shove lunge (clean margin inside 600px card!)
    const thrust = Math.max(0, Math.min(1, actionPhase));
    const ext = 65 + thrust * 115;
    drawArmNode(ctx, farShX, shY, farShX + ext * 0.55, shY + 24 - thrust * 24, farShX + ext, shY + 8 - thrust * 28, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "tumble_back") {
    drawArmNode(ctx, farShX, shY, farShX + 64, shY - 22, farShX + 102, shY - 88, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "yank_back") {
    const yk = Math.max(0, Math.min(1, actionPhase));
    drawArmNode(ctx, farShX, shY, farShX + 54 - yk * 56, shY + 64, farShX + 94 - yk * 102, shY + 44 - yk * 26, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "reach_down") {
    const rd = Math.max(0, Math.min(1, actionPhase));
    drawArmNode(ctx, farShX, shY, farShX + 58 + rd * 24, shY + 98 + rd * 18, farShX + 112 + rd * 34, shY + 178 + rd * 36, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "pat_shoulder") {
    const pat = Math.sin(actionPhase * Math.PI * 4) * 20;
    drawArmNode(ctx, farShX, shY, farShX + 88, shY + 12 + pat * 0.4, farShX + 168, shY + 24 + pat, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "hold_coffee") {
    const ext = 0.65 + Math.max(0, Math.min(1, actionPhase)) * 0.35;
    drawArmNode(ctx, farShX, shY, farShX + 58 * ext, shY + 72, farShX + 132 * ext, shY + 42, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "grip_rail") {
    drawArmNode(ctx, farShX, shY, farShX + 76, shY + 62, farShX + 154, shY + 52, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "pull_overhead") {
    // Two-handed overhead grab -> forceful downward pull keeping hands locked onto hatch pull-bar (zero awkward triangles!)
    const pull = Math.max(0, Math.min(1, actionPhase));
    const elX = farShX + 44 + pull * 22;
    const elY = shY - 155 + pull * 105;
    const wrX = cx + 56 + pull * 8;
    const wrY = shY - 355 + pull * 145;
    drawArmNode(ctx, farShX, shY, elX, elY, wrX, wrY, cfg.topColor, cfg.skin, true, cfg.wristband);
  } else if (armPose === "climb_ladder") {
    // Hand-over-hand ladder descent (reaching up/in onto steel ladder rails & rungs!)
    const cArm = Math.sin(actionPhase * Math.PI * 2);
    const elX = farShX + 58 - cArm * 10;
    const elY = shY - 35 - cArm * 42;
    const wrX = cx + 82;
    const wrY = shY - 160 - cArm * 92;
    drawArmNode(ctx, farShX, shY, elX, elY, wrX, wrY, cfg.topColor, cfg.skin, true, cfg.wristband);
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
  // ---- 3. TORSO BACK/BODY -> NECK -> FRONT HOODIE COLLAR SANDWICH! ----
  // Layer 3A: Back hood hump + main torso mass (collar omitted so neck tucks INSIDE hoodie!)
  const hasHoodieSandwich = cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "zip_hoodie";
  drawTorsoNode(ctx, cfg, cx, torsoTop, torsoBot, isProfile, isBack, turn34, effBreath, pitch, isBack34, hasHoodieSandwich, profileBlend, backT);

  // Layer 3B: Neck tucked cleanly BETWEEN back hood/torso and front folded collar!
  if (hasHoodieSandwich) {
    const neckSc = (cfg.headScale ?? 1.0) * (1 + pitchHi * 0.16 - pitchLo * 0.05);
    ctx.save();
    ctx.translate(neckX + headShiftX * 14, neckY);
    ctx.rotate(effHeadTilt);
    ctx.scale(neckSc, neckSc);
    ctx.fillStyle = shadeHex(cfg.skin, 0.90);
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-24, 22);
    ctx.lineTo(-22, -32);
    ctx.lineTo(24, -32);
    ctx.bezierCurveTo(26, -8, 28, 10, 26, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Layer 3C: Front folded hoodie collar (or back hood drape) cleanly OVER the neck base!
    drawHoodieCollarLayer(ctx, cfg, cx, torsoTop, isProfile, isBack, turn34, effBreath, pitch, isBack34, profileBlend, backT);
  }

  // When seated, draw bent thighs/knees cleanly overlapping lower hem so sitting posture reads 100% naturally!
  if (isSeated) {
    if (isProfile) {
      // Far seated leg slightly forward for crisp depth separation, near leg cleanly over hip!
      drawSeatedLegNode(ctx, cx + 18, hipY - 8, soleY, cfg.pantsColor, true, true, true);
      drawSeatedLegNode(ctx, cx - 2, hipY, soleY, cfg.pantsColor, true, true, false);
    } else {
      drawSeatedLegNode(ctx, cx + 48, hipY - 12, soleY, cfg.pantsColor, false, true, true);
      drawSeatedLegNode(ctx, cx - 48, hipY - 12, soleY, cfg.pantsColor, false, false, false);
    }
  }

  // ---- 4. NEAR ARM NODE (pivoted at near shoulder, layered cleanly OVER torso!) ----
  const nearShX = cx - Math.round(92 - profileBlend * 78);
  if (armPose === "hips") {
    drawArmNode(ctx, nearShX, shY, nearShX - 80 + lxOff * 0.4, shY + 92 + lyOff * 0.4, nearShX - 24 + lxOff * 0.2, shY + 194 + lyOff * 0.2, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "plead") {
    drawArmNode(ctx, nearShX, shY, nearShX - 76 + lxOff * 0.4, shY + 28 + lyOff * 0.4, nearShX - 118 + lxOff, shY - 38 + lyOff, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "hold_both") {
    drawArmNode(ctx, nearShX, shY, nearShX - 66 + lxOff * 0.4, shY + 42 + lyOff * 0.4, nearShX - 74 + lxOff, shY - 18 + lyOff, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "hold_phone") {
    if (isProfile) {
      // Draw sleek glowing smartphone PHYSICALLY HELD inside both hands (zero floating 3D boxes!)
      const phX = nearShX + 158;
      const phY = shY + 52;
      // Soft screen glow cone toward face
      ctx.save();
      const grd = ctx.createRadialGradient(phX - 14, phY - 18, 8, phX - 28, phY - 34, 115);
      grd.addColorStop(0, "rgba(130, 215, 255, 0.36)");
      grd.addColorStop(1, "rgba(130, 215, 255, 0.0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(phX - 24, phY - 28, 115, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tilted smartphone chassis + bright glowing screen face
      ctx.save();
      ctx.translate(phX, phY);
      ctx.rotate(0.46);
      ctx.fillStyle = "#171c26";
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-14, -44, 28, 88, 7);
      ctx.fill();
      ctx.stroke();
      // Glowing cyan-white phone screen facing the seated passenger!
      ctx.fillStyle = "#8ce0ff";
      ctx.fillRect(-12, -36, 9, 72);
      ctx.restore();

      // Near arm reaching cleanly forward so hand wraps directly onto the phone!
      drawArmNode(ctx, nearShX, shY + 6, nearShX + 46, shY + 116, phX - 6, phY + 12, cfg.topColor, cfg.skin, false, null);
    } else {
      drawArmNode(ctx, nearShX, shY + 4, nearShX - 24, shY + 104, nearShX + 26, shY + 128, cfg.topColor, cfg.skin, false, null);
    }
  } else if (armPose === "hold_crowbar") {
    // Near arm gripping a bold red-and-steel curved Bézier crowbar!
    const wrX = nearShX + (isProfile ? 118 : 68) + lxOff * 0.5;
    const wrY = shY + 118 + lyOff * 0.5;
    drawArmNode(ctx, nearShX, shY + 4, nearShX + (isProfile ? 42 : -22), shY + 116, wrX, wrY, cfg.topColor, cfg.skin, false, null);
    ctx.save();
    ctx.translate(wrX, wrY);
    ctx.rotate(isProfile ? -0.35 : -0.52);
    // Steel crowbar shaft + curved J-hook claw
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-24, 54);
    ctx.lineTo(18, -118);
    ctx.bezierCurveTo(28, -158, 66, -154, 62, -116);
    ctx.stroke();
    ctx.strokeStyle = "#c93838";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-22, 46);
    ctx.lineTo(14, -98);
    ctx.stroke();
    ctx.strokeStyle = "#cfd8e6";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(14, -98);
    ctx.lineTo(18, -118);
    ctx.bezierCurveTo(28, -158, 66, -154, 62, -116);
    ctx.stroke();
    ctx.restore();
  } else if (armPose === "hold_gamepad") {
    // Both hands holding a stylized ergonomic dark gamepad with glowing cyan/magenta LED bar!
    const gpX = cx + (isProfile ? 94 : 6);
    const gpY = shY + 138;
    drawArmNode(ctx, nearShX, shY + 4, nearShX - 18, shY + 112, gpX - 42, gpY + 4, cfg.topColor, cfg.skin, false, null);
    ctx.save();
    ctx.translate(gpX, gpY);
    const tracePad = () => {
      ctx.beginPath();
      ctx.moveTo(-48, -16);
      ctx.bezierCurveTo(-18, -22, 18, -22, 48, -16);
      ctx.bezierCurveTo(64, -8, 68, 28, 52, 36);
      ctx.bezierCurveTo(38, 40, 26, 20, 14, 16);
      ctx.lineTo(-14, 16);
      ctx.bezierCurveTo(-26, 20, -38, 40, -52, 36);
      ctx.bezierCurveTo(-68, 28, -64, -8, -48, -16);
      ctx.closePath();
    };
    tracePad();
    ctx.fillStyle = "#232a3b";
    ctx.fill();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 7.5;
    ctx.stroke();
    // Glowing cyan lightbar across top + neon buttons
    ctx.strokeStyle = "#4ff0ff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(18, -12);
    ctx.stroke();
    ctx.fillStyle = "#ff4fd8";
    ctx.fillRect(26, -4, 9, 9);
    ctx.fillStyle = "#4ff0ff";
    ctx.fillRect(38, 4, 9, 9);
    ctx.fillStyle = "#dce6f5";
    ctx.fillRect(-36, -2, 16, 6);
    ctx.fillRect(-31, -7, 6, 16);
    ctx.restore();
  } else if (armPose === "wave") {
    // Active brisk hand-wave reaching forward right in front of someone's face!
    const w = Math.sin(wavePhase * Math.PI * 2);
    const elX = nearShX + (isProfile ? 102 : 76) + w * 14;
    const elY = shY + 10 - Math.abs(w) * 8;
    const wrX = nearShX + (isProfile ? 176 : 142) + w * 50;
    const wrY = shY - 94 - Math.abs(w) * 26;
    drawArmNode(ctx, nearShX, shY + 2, elX, elY, wrX, wrY, cfg.topColor, cfg.skin, false, null);
    // Crisp cartoon motion arcs beside the waving hand (white core + dark ink stroke for readability on dark glass!)
    ctx.save();
    ctx.lineCap = "round";
    const arcSide = w >= 0 ? -1 : 1;
    const drawArcs = (stroke: string, lw: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(wrX + arcSide * 26, wrY - 8, 22, arcSide > 0 ? -0.7 : Math.PI - 0.7, arcSide > 0 ? 0.7 : Math.PI + 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wrX + arcSide * 42, wrY - 8, 30, arcSide > 0 ? -0.55 : Math.PI - 0.55, arcSide > 0 ? 0.55 : Math.PI + 0.55);
      ctx.stroke();
    };
    drawArcs(CHAR_INK, 9);
    drawArcs("#fff3d1", 4);
    ctx.restore();
  } else if (armPose === "dance") {
    drawArmNode(
      ctx,
      nearShX,
      shY + 4,
      nearShX - 74 + dWave * 24,
      shY - 12 + dWave * 56,
      nearShX - 112 + dWave * 38,
      shY - 96 + dWave * 78,
      cfg.topColor,
      cfg.skin,
      false,
      null
    );
  } else if (armPose === "shove_both") {
    const thrust = Math.max(0, Math.min(1, actionPhase));
    const ext = 58 + thrust * 120;
    drawArmNode(ctx, nearShX, shY + 6, nearShX + ext * 0.52, shY + 34 - thrust * 20, nearShX + ext, shY + 18 - thrust * 24, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "tumble_back") {
    drawArmNode(ctx, nearShX, shY + 4, nearShX - 66, shY - 14, nearShX - 104, shY - 82, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "yank_back") {
    const yk = Math.max(0, Math.min(1, actionPhase));
    drawArmNode(ctx, nearShX, shY + 6, nearShX + 26 - yk * 82, shY + 86 - yk * 16, nearShX + 68 - yk * 144, shY + 64 - yk * 28, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "reach_down") {
    const rd = Math.max(0, Math.min(1, actionPhase));
    drawArmNode(ctx, nearShX, shY + 6, nearShX + (isProfile ? 48 : -24) + rd * 22, shY + 106 + rd * 18, nearShX + (isProfile ? 104 : -14) + rd * 34, shY + 188 + rd * 36, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "pat_shoulder") {
    drawArmNode(ctx, nearShX, shY + 6, nearShX - 38, shY + 116, nearShX - 18, shY + 210, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "hold_coffee") {
    const ext = 0.65 + Math.max(0, Math.min(1, actionPhase)) * 0.35;
    const cupX = isProfile ? nearShX + 148 * ext : cx + 38;
    const cupY = shY + 34;
    drawCoffeeCupProp(ctx, cupX, cupY, hasLive ? lt : actionPhase * 3);
    drawArmNode(ctx, nearShX, shY + 6, nearShX + (isProfile ? 62 * ext : 26), shY + 86, cupX - 10, cupY + 12, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "grip_rail") {
    drawArmNode(ctx, nearShX, shY + 6, nearShX + 68, shY + 70, nearShX + 146, shY + 56, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "pull_overhead") {
    // Near arm gripping hatch pull-bar overhead -> pulling down cleanly with hands staying up on the handle bar!
    const pull = Math.max(0, Math.min(1, actionPhase));
    const elX = nearShX - 46 - pull * 22;
    const elY = shY - 150 + pull * 105;
    const wrX = cx - 54 - pull * 8;
    const wrY = shY - 350 + pull * 145;
    drawArmNode(ctx, nearShX, shY + 4, elX, elY, wrX, wrY, cfg.topColor, cfg.skin, false, null);
  } else if (armPose === "climb_ladder") {
    // Hand-over-hand ladder descent (near arm gripping opposite rung!)
    const cArm = Math.sin(actionPhase * Math.PI * 2);
    const elX = nearShX - 58 + cArm * 10;
    const elY = shY - 35 + cArm * 42;
    const wrX = cx - 82;
    const wrY = shY - 160 + cArm * 92;
    drawArmNode(ctx, nearShX, shY + 4, elX, elY, wrX, wrY, cfg.topColor, cfg.skin, false, null);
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
    tears,
    hasLive ? lt : null,
    undefined,
    hasHoodieSandwich, // Neck already sandwiched cleanly between back hood/body and front collar!
    false,
    false,
    pitch,
    isBack34,
    backT,
    hasContinuousYaw
  );

  ctx.restore();
}

/**
 * Renders ONLY the crisp 2D Bézier facial features (eyes, brows, mouth, blush, sweat, tears,
 * optional glasses/stubble) onto a transparent square canvas (default 512×512) for projection
 * onto a stylized 3D cel-shaded head mesh.
 */
export function drawModernFaceDecal(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  opts: DrawCharOpts = {}
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const {
    expr = "neutral",
    blink = false,
    sweat = false,
    tears = false,
    mouthOpen = 0.5,
    lookX = 0,
    lookY = 0,
    liveTime,
    liveSeed = 0,
  } = opts;

  const hasLive = liveTime !== undefined;
  const lt = hasLive ? liveTime + liveSeed * 1.73 : 0;

  let effBlink = blink;
  if (
    hasLive &&
    !blink &&
    expr !== "shock" &&
    expr !== "awe_gasp" &&
    expr !== "relieved_squeeze" &&
    expr !== "eyes_closed"
  ) {
    const period = 4.2 + (Math.abs(Math.sin(liveSeed * 12.9898)) % 1.8);
    const phase = lt % period;
    if (phase > period - 0.13) effBlink = true;
  }

  // Center of eyes at (w * 0.5, h * 0.42), bold expressive scale matching 2D Lukas proportions!
  const scale = w / 156;
  ctx.translate(w * 0.5, h * 0.42);
  ctx.scale(scale, scale);

  // Subtle warm cheek blush on cheerful / nervous / shocked expressions
  if (
    expr === "happy_relief" ||
    expr === "amazed_smile" ||
    expr === "eager_grin" ||
    expr === "warm_smirk" ||
    expr === "nervous" ||
    expr === "sad_plead"
  ) {
    ctx.save();
    ctx.fillStyle = "rgba(232, 112, 92, 0.22)";
    for (const bx of [-48, 48]) {
      ctx.beginPath();
      ctx.moveTo(bx - 14, 18);
      ctx.bezierCurveTo(bx - 12, 10, bx + 12, 10, bx + 14, 18);
      ctx.bezierCurveTo(bx + 12, 26, bx - 12, 26, bx - 14, 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional subtle chin stubble shadow
  if (cfg.stubble && cfg.stubble !== "none") {
    ctx.save();
    ctx.fillStyle =
      cfg.stubble === "light"
        ? "rgba(45, 32, 30, 0.11)"
        : cfg.stubble === "full"
          ? "rgba(45, 32, 30, 0.22)"
          : "rgba(45, 32, 30, 0.35)";
    ctx.beginPath();
    ctx.moveTo(-48, 36);
    ctx.bezierCurveTo(-42, 74, -18, 86, 0, 86);
    ctx.bezierCurveTo(18, 86, 42, 74, 48, 36);
    ctx.bezierCurveTo(28, 48, -28, 48, -48, 36);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Modular Eyes & Brows
  drawEyesNode(ctx, expr, effBlink, mouthOpen, lookX, lookY, hasLive ? lt : null, false);

  // Clean 2D Bézier cartoon nose (keeps face 100% flat 2D instead of 3D-shaded bump!)
  if (!cfg.balaclava) {
    ctx.save();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 5.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(2, 6);
    ctx.quadraticCurveTo(9, 17, 1, 22);
    ctx.stroke();
    ctx.restore();
  }

  // Optional Tears
  if (tears) {
    ctx.save();
    ctx.fillStyle = "rgba(130, 212, 255, 0.85)";
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 3.2;
    for (const tx of [-42, 42]) {
      ctx.beginPath();
      ctx.moveTo(tx, 14);
      ctx.bezierCurveTo(tx + 8, 28, tx + 6, 38, tx, 38);
      ctx.bezierCurveTo(tx - 6, 38, tx - 8, 28, tx, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Optional Sweat Drop (temple)
  if (sweat) {
    ctx.save();
    const sx = 66;
    const sy = -36 + (hasLive ? Math.sin(lt * 5) * 2.5 : 0);
    ctx.fillStyle = "#8ce4ff";
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 14);
    ctx.bezierCurveTo(sx + 12, sy + 2, sx + 10, sy + 16, sx, sy + 16);
    ctx.bezierCurveTo(sx - 10, sy + 16, sx - 12, sy + 2, sx, sy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Modular Mouth
  if (!cfg.balaclava) {
    drawMouthNode(ctx, expr, mouthOpen, hasLive ? lt : null);
  }

  // Optional Glasses / Sunglasses
  if (cfg.glasses || cfg.sunglasses) {
    ctx.save();
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6.0;
    ctx.fillStyle = cfg.sunglasses ? "rgba(18, 22, 34, 0.88)" : "rgba(210, 240, 255, 0.16)";
    for (const gx of [-34, 34]) {
      ctx.beginPath();
      ctx.moveTo(gx - 22, -14);
      ctx.lineTo(gx + 22, -14);
      ctx.bezierCurveTo(gx + 24, 14, gx + 14, 18, gx, 18);
      ctx.bezierCurveTo(gx - 14, 18, gx - 24, 14, gx - 22, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.quadraticCurveTo(0, -10, 12, -6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
