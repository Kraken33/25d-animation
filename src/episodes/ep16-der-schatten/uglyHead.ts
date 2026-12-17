/**
 * Episode 16 — Standalone Ugly-Wonky Ricks 2D Bézier Head Renderer
 * ================================================================
 * Brand-new dedicated rig built ONLY for `ep16-der-schatten` (zero changes to
 * the shared `modernChar.ts` / `fullChar3d.ts` channel rigs!).
 *
 * Keeps the channel's crisp bold-ink Ricks aesthetic (`#1d1126` outer ink,
 * 100% asymmetric cubic Bézier curves, zero geometric primitives for anatomy)
 * while making every character deliberately ugly, wonky, and deadpan:
 *   - Lopsided gaunt/lumpy cranium & awkward chin
 *   - Uneven offset white eyeballs with tiny vacant pinprick pupils
 *   - Heavy droopy under-eye bags & crooked asymmetric eyebrows
 *   - Prominent crooked lumpy nose with visible nostril dot
 *   - Patchy scraggly stubble, forehead creases, facial mole
 *   - Crooked downturned deadpan mouth & uneven gapped teeth in shock/talking
 */

export const UGLY_INK = "#1d1126";
const OUTER_INK = 10.5;
const INNER_INK = 4.6;

export type UglyArchetype =
  | "wonky_hero"
  | "wonky_cop"
  | "wonky_doc"
  | "wonky_nurse"
  | "wonky_bystander";

export type UglyHairStyle =
  | "ugly_receding"
  | "ugly_combover"
  | "ugly_mop"
  | "police_cap"
  | "scrub_cap";

export type UglyOutfitStyle = "suit" | "police" | "scrubs" | "casual";

export type UglyExpr =
  | "deadpan"
  | "neutral"
  | "shock"
  | "awe_gasp"
  | "nervous"
  | "talking"
  | "angry_panic"
  | "furious_shout"
  | "sad_plead"
  | "eyes_closed";

export type UglyCharConfig = {
  name: string;
  archetype: UglyArchetype;
  skin: string;
  hairColor: string;
  hairStyle: UglyHairStyle;
  outfitStyle: UglyOutfitStyle;
  topColor: string;
  shirtColor: string;
  tieColor?: string;
  pantsColor: string;
  shoeColor?: string;
  badgeColor?: string;
  capColor?: string;
  stubble?: "none" | "patchy" | "heavy_scruff";
  surgicalMask?: boolean;
  moleSide?: "left" | "right" | "none";
  slouch?: number; // Subtle crooked resting head/shoulder hunch in radians
  headScale?: number;
};

export type UglyHeadDrawOpts = {
  expr?: UglyExpr;
  mouthOpen?: number;
  blink?: boolean;
  lookX?: number;
  lookY?: number;
  /** Signed camera yaw relative to character front in radians (0 = front, ±PI/2 = profile, ±PI = back). */
  cameraYaw?: number;
  /** Camera pitch (-1 = worm's eye, +1 = bird's eye). */
  cameraPitch?: number;
  headTilt?: number;
  liveTime?: number;
  sweat?: boolean;
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
  const b = clamp(Math.round((n & 255) * factor), 0, 255);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function createSkinGradient(ctx: CanvasRenderingContext2D, skin: string): CanvasGradient {
  const g = ctx.createRadialGradient(-24, -40, 18, 10, 10, 155);
  g.addColorStop(0.0, shadeHex(skin, 1.05));
  g.addColorStop(0.65, skin);
  g.addColorStop(1.0, shadeHex(skin, 0.87));
  return g;
}

function traceUglyHeadPath(
  ctx: CanvasRenderingContext2D,
  arch: UglyArchetype,
  isProfile: boolean,
  turn34: number
) {
  ctx.beginPath();
  if (isProfile) {
    // Awkward tall profile skull with prominent crooked protruding nose & weak/lumpy chin
    ctx.moveTo(64, -68);
    ctx.bezierCurveTo(72, -46, 78, -28, 76, -12);
    // Big goofy protruding crooked nose in profile!
    ctx.lineTo(116, 12);
    ctx.bezierCurveTo(120, 24, 102, 30, 82, 24);
    // Awkward upper lip & recessed/jutting chin depending on archetype
    const chinX = arch === "wonky_cop" ? 86 : 68;
    ctx.lineTo(74, 52);
    ctx.bezierCurveTo(chinX, 78, 56, 98, 12, 98);
    ctx.lineTo(-48, 80);
    ctx.bezierCurveTo(-110, 62, -118, -36, -82, -104);
    ctx.bezierCurveTo(-48, -138, 38, -128, 64, -68);
  } else if (arch === "wonky_cop") {
    // Heavy square-jawed lumpy mug with thick uneven cheeks & slightly squashed crown
    const fx = 90 + turn34 * 8;
    ctx.moveTo(-98, -34);
    ctx.bezierCurveTo(-104, -108, -38, -120, 18, -114);
    ctx.bezierCurveTo(70, -108, fx + 4, -78, fx + 2, -22);
    ctx.bezierCurveTo(fx + 10, 18, fx + 14, 54, fx - 4, 80);
    ctx.bezierCurveTo(fx - 18, 104, 38, 108, -8, 102);
    ctx.bezierCurveTo(-60, 96, -96, 78, -100, 34);
    ctx.bezierCurveTo(-104, 6, -94, -12, -98, -34);
  } else if (arch === "wonky_doc" || arch === "wonky_nurse") {
    // Tall narrow gaunt egg-beaker cranium with thin crooked cheeks & pointy off-center chin
    const fx = 78 + turn34 * 7;
    ctx.moveTo(-82, -38);
    ctx.bezierCurveTo(-88, -124, -30, -142, 14, -134);
    ctx.bezierCurveTo(58, -126, fx, -92, fx - 2, -30);
    ctx.bezierCurveTo(fx - 8, 6, fx + 2, 30, fx - 10, 56);
    ctx.bezierCurveTo(fx - 22, 90, 28, 108, 0, 106);
    ctx.bezierCurveTo(-40, 102, -74, 76, -82, 28);
    ctx.bezierCurveTo(-88, 2, -78, -16, -82, -38);
  } else {
    // wonky_hero / wonky_bystander: tall slightly blocky-lumpy cranium, dented right temple, awkward jutting jaw!
    const fx = 84 + turn34 * 8;
    ctx.moveTo(-88, -38);
    ctx.bezierCurveTo(-94, -118, -46, -136, 14, -130);
    ctx.bezierCurveTo(62, -124, fx + 2, -96, fx - 2, -36);
    // Dented temple -> lumpy cheekbone -> crooked square-ish chin
    ctx.bezierCurveTo(fx - 14, -10, fx + 6, 20, fx - 2, 54);
    ctx.bezierCurveTo(fx - 8, 92, 46, 106, 8, 104);
    ctx.bezierCurveTo(-38, 102, -82, 88, -88, 46);
    ctx.bezierCurveTo(-94, 14, -82, -10, -88, -38);
  }
  ctx.closePath();
}

function drawPatchyStubble(
  ctx: CanvasRenderingContext2D,
  mode: "patchy" | "heavy_scruff",
  isProfile: boolean
) {
  ctx.save();
  // Faint greyish unshaven smudge along jaw
  ctx.fillStyle = mode === "heavy_scruff" ? "rgba(44, 30, 38, 0.22)" : "rgba(50, 32, 40, 0.12)";
  ctx.beginPath();
  ctx.moveTo(-98, 28);
  ctx.bezierCurveTo(-30, 44, 36, 40, 102, 26);
  ctx.lineTo(106, 118);
  ctx.lineTo(-104, 118);
  ctx.closePath();
  ctx.fill();

  // Deliberately irregular patchy stubble ticks & dots (uglier & scruffier than neat beards!)
  ctx.strokeStyle = "rgba(32, 18, 28, 0.78)";
  ctx.fillStyle = "rgba(32, 18, 28, 0.75)";
  ctx.lineCap = "round";
  const count = mode === "heavy_scruff" ? 56 : 34;
  for (let i = 0; i < count; i++) {
    // Deterministic ugly scatter
    const h1 = ((i * 73 + 19) % 101) / 100;
    const h2 = ((i * 41 + 37) % 97) / 96;
    const xMin = isProfile ? -10 : -78;
    const xMax = isProfile ? 84 : 78;
    const sx = xMin + h1 * (xMax - xMin);
    const sy = 34 + h2 * 64;
    // Leave small gap directly over lip line
    if (!isProfile && Math.abs(sx - 4) < 26 && sy > 42 && sy < 62) continue;
    // Create subtle bald patches in patchy mode!
    if (mode === "patchy" && ((sx > -34 && sx < -12 && sy < 66) || (sx > 22 && sx < 44 && sy > 68))) {
      continue;
    }
    if (i % 3 === 0) {
      ctx.fillRect(sx, sy, 3.8, 3.8);
    } else {
      ctx.lineWidth = 2.6 + (i % 2) * 1.1;
      const dx = ((i * 17) % 5) - 2;
      const dy = 4.2 + (i % 3) * 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx, sy + dy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawUglyHairInterior(
  ctx: CanvasRenderingContext2D,
  cfg: UglyCharConfig,
  isProfile: boolean
) {
  if (cfg.hairStyle === "scrub_cap") return;
  ctx.save();
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = OUTER_INK * 0.72;
  ctx.beginPath();
  ctx.moveTo(-125, -148);
  ctx.lineTo(125, -148);
  if (cfg.hairStyle === "ugly_receding" || cfg.hairStyle === "police_cap") {
    // High patchy jagged receding hairline exposing big forehead (exact @outofthisworld_9 energy!)
    ctx.lineTo(125, -86);
    ctx.lineTo(74, -92);
    ctx.lineTo(62, -74);
    ctx.lineTo(42, -98);
    ctx.lineTo(18, -80);
    ctx.lineTo(-4, -100);
    ctx.lineTo(-26, -78);
    ctx.lineTo(-50, -94);
    ctx.lineTo(-70, -68);
    if (isProfile) {
      ctx.lineTo(-28, -56);
      ctx.lineTo(-34, 8);
      ctx.lineTo(-56, 36);
      ctx.lineTo(-125, 42);
    } else {
      ctx.lineTo(-82, -20);
      ctx.lineTo(-125, -12);
    }
  } else if (cfg.hairStyle === "ugly_combover") {
    // Receding bald temples with sad thin jagged combover
    ctx.lineTo(125, -104);
    ctx.lineTo(78, -90);
    ctx.lineTo(42, -106);
    ctx.lineTo(10, -86);
    ctx.lineTo(-28, -102);
    ctx.lineTo(-68, -76);
    ctx.lineTo(-84, -18);
    ctx.lineTo(-125, -12);
  } else {
    // ugly_mop: lopsided greasy bowl/mop cut
    ctx.lineTo(125, -62);
    ctx.lineTo(64, -56);
    ctx.lineTo(36, -74);
    ctx.lineTo(6, -52);
    ctx.lineTo(-32, -68);
    ctx.lineTo(-74, -46);
    ctx.lineTo(-125, -24);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Scraggly stray forehead hairs sticking down from patchy hairline
  if (cfg.hairStyle === "ugly_receding" || cfg.hairStyle === "ugly_combover") {
    ctx.lineWidth = 3.2;
    for (const hx of [-50, -22, 8, 36, 62]) {
      ctx.beginPath();
      ctx.moveTo(hx, -92);
      ctx.lineTo(hx + ((hx * 7) % 9) - 4, -72 + Math.abs(hx % 11));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawUglyHairExterior(
  ctx: CanvasRenderingContext2D,
  cfg: UglyCharConfig,
  isBack: boolean
) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (cfg.hairStyle === "police_cap") {
    const capCol = cfg.capColor || "#22344c";
    ctx.fillStyle = capCol;
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    // Slightly tall, slightly cocked peaked police cap
    ctx.beginPath();
    ctx.moveTo(-104, -58);
    ctx.lineTo(-116, -118);
    ctx.bezierCurveTo(-56, -148, 56, -146, 114, -116);
    ctx.lineTo(102, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cap band
    ctx.fillStyle = "#161f2e";
    ctx.beginPath();
    ctx.moveTo(-102, -62);
    ctx.quadraticCurveTo(0, -76, 100, -62);
    ctx.lineTo(98, -44);
    ctx.quadraticCurveTo(0, -56, -100, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor brim sticking forward
    if (!isBack) {
      ctx.fillStyle = "#131922";
      ctx.beginPath();
      ctx.moveTo(-46, -54);
      ctx.lineTo(124, -44);
      ctx.bezierCurveTo(114, -22, 32, -26, -46, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold police shield badge on crown!
      ctx.fillStyle = "#f2ca46";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(10, -110);
      ctx.lineTo(32, -110);
      ctx.lineTo(34, -88);
      ctx.lineTo(21, -76);
      ctx.lineTo(8, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (cfg.hairStyle === "scrub_cap") {
    const capCol = cfg.capColor || "#1f9c6c";
    ctx.fillStyle = capCol;
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = OUTER_INK * 0.9;
    ctx.beginPath();
    ctx.moveTo(-94, -64);
    ctx.bezierCurveTo(-98, -138, -42, -160, 12, -156);
    ctx.bezierCurveTo(68, -152, 98, -124, 92, -62);
    ctx.bezierCurveTo(38, -76, -42, -76, -94, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = INNER_INK;
    ctx.beginPath();
    ctx.moveTo(-86, -80);
    ctx.quadraticCurveTo(0, -92, 84, -78);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isBack) {
    ctx.restore();
    return;
  }

  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = OUTER_INK * 0.72;
  if (cfg.hairStyle === "ugly_receding") {
    // Scraggly uneven spiky tufts sticking awkwardly off the boxy crown
    ctx.beginPath();
    ctx.moveTo(-54, -116);
    ctx.lineTo(-46, -150);
    ctx.lineTo(-28, -124);
    ctx.lineTo(-10, -154);
    ctx.lineTo(6, -126);
    ctx.lineTo(24, -144);
    ctx.lineTo(36, -122);
    ctx.lineTo(56, -134);
    ctx.lineTo(54, -112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.hairStyle === "ugly_combover") {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-36, -124);
    ctx.quadraticCurveTo(-6, -154, 38, -134);
    ctx.moveTo(-18, -126);
    ctx.quadraticCurveTo(14, -148, 52, -126);
    ctx.stroke();
  } else {
    // ugly_mop lumpy tuft
    ctx.beginPath();
    ctx.moveTo(-72, -104);
    ctx.bezierCurveTo(-56, -154, 34, -158, 72, -106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawUglyEyes(
  ctx: CanvasRenderingContext2D,
  arch: UglyArchetype,
  expr: UglyExpr,
  blink: boolean,
  lookX: number,
  lookY: number,
  liveT: number | null,
  singleProfile: boolean
) {
  const lx = lookX * 7.5;
  const ly = lookY * 6.0;
  const isLive = liveT !== null;
  const tL = liveT ?? 0;
  const jitter =
    isLive && (expr === "shock" || expr === "angry_panic" || expr === "nervous")
      ? Math.sin(tL * 20) * 1.1
      : 0;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Deliberately misaligned eyes: [cx, cy, rx, ry, pupilOffX, pupilOffY]
  const eyes: Array<[number, number, number, number, number, number]> = singleProfile
    ? [[8, -10, 17, 13, 4, 0]]
    : arch === "wonky_cop"
      ? [
          [-34, -4, 21, 13, 3, 2],
          [32, -17, 17, 16, -2, -1],
        ]
      : arch === "wonky_doc"
        ? [
            [-28, -18, 15, 17, 2, -2],
            [29, -4, 20, 13, -3, 1],
          ]
        : arch === "wonky_nurse"
          ? [
              [-28, -6, 19, 15, -2, 1],
              [28, -18, 16, 13, 3, -1],
            ]
          : [
              // wonky_hero / wonky_bystander: iconic derpy high-left / low-droopy-right mismatch!
              [-32, -18, 17, 13, 3, -1],
              [33, -3, 21, 16, -2, 2],
            ];

  if (blink || expr === "eyes_closed") {
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = 6.4;
    for (const [ex, ey, rx] of eyes) {
      ctx.beginPath();
      ctx.moveTo(ex - rx, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 3, ex + rx, ey + 1);
      ctx.stroke();
    }
    return;
  }

  const isWide = expr === "shock" || expr === "awe_gasp" || expr === "angry_panic" || expr === "furious_shout";
  const isHalfLid = expr === "deadpan" || expr === "neutral" || expr === "sad_plead";

  for (let i = 0; i < eyes.length; i++) {
    const [ex, ey, baseRx, baseRy, pox, poy] = eyes[i];
    const rx = baseRx * (isWide ? 1.18 : 1.0);
    const ry = baseRy * (isWide ? 1.32 : isHalfLid ? 0.88 : 1.0);

    // Heavy droopy purple-taupe under-eye bag
    ctx.strokeStyle = "rgba(88, 52, 76, 0.48)";
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(ex - rx * 0.84, ey + ry + 5);
    ctx.bezierCurveTo(
      ex - rx * 0.25,
      ey + ry + 14,
      ex + rx * 0.35,
      ey + ry + 13,
      ex + rx * 0.88,
      ey + ry + 3
    );
    ctx.stroke();

    // Slightly sallow off-white asymmetric Bézier sclera
    ctx.beginPath();
    ctx.moveTo(ex - rx, ey);
    ctx.bezierCurveTo(ex - rx * 0.9, ey - ry * 1.18, ex + rx * 0.85, ey - ry * 1.04, ex + rx, ey + (i === 0 ? -1 : 2));
    ctx.bezierCurveTo(ex + rx * 0.9, ey + ry * 1.12, ex - rx * 0.85, ey + ry * 1.18, ex - rx, ey);
    ctx.closePath();
    ctx.fillStyle = "#f4f1e4";
    ctx.fill();
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = 5.4;
    ctx.stroke();

    // Tiny vacant deadpan pinprick pupil!
    const pr = isWide ? 3.5 : 4.3;
    const px = ex + lx * 0.65 + pox + jitter;
    const py = ey + ly * 0.65 + poy + jitter * 0.7;
    ctx.fillStyle = UGLY_INK;
    ctx.beginPath();
    ctx.moveTo(px - pr, py);
    ctx.bezierCurveTo(px - pr, py - pr * 1.15, px + pr, py - pr * 1.15, px + pr, py);
    ctx.bezierCurveTo(px + pr, py + pr * 1.15, px - pr, py + pr * 1.15, px - pr, py);
    ctx.closePath();
    ctx.fill();

    // Heavy flat top eyelid line for deadpan tired expression
    if (isHalfLid) {
      ctx.strokeStyle = UGLY_INK;
      ctx.lineWidth = 6.0;
      const lidTilt = i === 0 ? -2.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(ex - rx - 2, ey - ry * 0.50 + lidTilt);
      ctx.lineTo(ex + rx + 2, ey - ry * 0.50 - lidTilt);
      ctx.stroke();
    }
  }

  // Crooked uneven eyebrows (one thick, one scraggly thin!)
  ctx.strokeStyle = UGLY_INK;
  for (let i = 0; i < eyes.length; i++) {
    const [ex, ey, rx, ry] = eyes[i];
    ctx.lineWidth = i === 0 ? 7.8 : 5.4;
    const by = ey - ry - (isWide ? 16 : 10);
    ctx.beginPath();
    if (expr === "nervous" || expr === "sad_plead") {
      const innerLift = i === 0 ? -10 : 10;
      ctx.moveTo(ex - rx, by + (i === 0 ? 6 : -6));
      ctx.quadraticCurveTo(ex, by - 2, ex + rx, by + innerLift);
    } else if (expr === "angry_panic" || expr === "furious_shout") {
      const innerDrop = i === 0 ? 11 : -11;
      ctx.moveTo(ex - rx, by - (i === 0 ? 5 : -8));
      ctx.lineTo(ex + rx, by + innerDrop);
    } else {
      ctx.moveTo(ex - rx, by + (i === 0 ? -3 : 3));
      ctx.quadraticCurveTo(ex + (i === 0 ? -4 : 4), by - (isWide ? 11 : 4), ex + rx, by + (i === 0 ? 2 : -4));
    }
    ctx.stroke();
  }
}

function drawUglyMouth(
  ctx: CanvasRenderingContext2D,
  arch: UglyArchetype,
  expr: UglyExpr,
  mouthOpen: number,
  liveT: number | null
) {
  const isLive = liveT !== null;
  const tL = liveT ?? 0;
  const shiftX = arch === "wonky_cop" ? -5 : 5;
  ctx.save();
  ctx.translate(shiftX, 6);
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = 6.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expr === "shock" || expr === "awe_gasp" || expr === "angry_panic" || expr === "furious_shout") {
    const gasp = isLive ? Math.sin(tL * 5.2) * 1.8 : 0;
    const w = expr === "furious_shout" ? 30 : 22;
    const h = (expr === "awe_gasp" ? 14 : 24) + gasp;
    const traceOpen = () => {
      ctx.beginPath();
      ctx.moveTo(-w, 42);
      ctx.bezierCurveTo(-w * 0.5, 32 - h * 0.35, w * 0.6, 36 - h * 0.25, w * 0.95, 45);
      ctx.bezierCurveTo(w * 0.85, 48 + h, -w * 0.75, 52 + h, -w, 42);
      ctx.closePath();
    };
    traceOpen();
    ctx.fillStyle = "#4d1724";
    ctx.fill();
    ctx.save();
    traceOpen();
    ctx.clip();
    // Goofy uneven gapped yellowed buck teeth!
    ctx.fillStyle = "#f2ecc6";
    ctx.fillRect(-14, 30, 10, 12);
    ctx.fillRect(3, 32, 9, 10);
    ctx.restore();
    traceOpen();
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = 6.2;
    ctx.stroke();
  } else if (expr === "talking") {
    const h = 8 + Math.max(0.08, mouthOpen) * 16;
    const traceTalk = () => {
      ctx.beginPath();
      ctx.moveTo(-22, 46);
      ctx.bezierCurveTo(-12, 42 - h * 0.6, 14, 44 - h * 0.5, 22, 49);
      ctx.bezierCurveTo(16, 48 + h, -14, 52 + h, -22, 46);
      ctx.closePath();
    };
    traceTalk();
    ctx.fillStyle = "#521a28";
    ctx.fill();
    ctx.save();
    traceTalk();
    ctx.clip();
    ctx.fillStyle = "#f2ecc6";
    ctx.fillRect(-10, 36, 9, 9);
    ctx.fillRect(5, 38, 8, 8);
    ctx.restore();
    traceTalk();
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = 6.0;
    ctx.stroke();
  } else if (expr === "nervous" || expr === "sad_plead") {
    const q = isLive ? Math.sin(tL * 5.0) * 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(-26, 54 + q);
    ctx.bezierCurveTo(-10, 40 - q, 8, 42 + q, 22, 57 - q);
    ctx.stroke();
  } else {
    // Classic deadpan crooked downturned slack mouth!
    const tw = isLive ? Math.sin(tL * 1.8) * 0.9 : 0;
    ctx.beginPath();
    ctx.moveTo(-24, 49 + tw);
    ctx.bezierCurveTo(-6, 46, 10, 47, 23, 54 - tw);
    ctx.stroke();
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-26, 45);
    ctx.lineTo(-22, 54);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSurgicalMask(ctx: CanvasRenderingContext2D, isProfile: boolean) {
  ctx.save();
  // Ear straps
  ctx.strokeStyle = "#b8ebe0";
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-48, 22);
  ctx.lineTo(-96, 6);
  ctx.moveTo(-46, 56);
  ctx.lineTo(-94, 24);
  if (!isProfile) {
    ctx.moveTo(50, 22);
    ctx.lineTo(84, 8);
  }
  ctx.stroke();
  // Pleated mask body
  ctx.fillStyle = "#95e2d5";
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = INNER_INK * 1.2;
  ctx.beginPath();
  ctx.moveTo(-48, 16);
  ctx.bezierCurveTo(-10, 6, 26, 6, 54, 18);
  ctx.bezierCurveTo(56, 44, 48, 68, 24, 74);
  ctx.bezierCurveTo(-6, 78, -36, 72, -46, 58);
  ctx.bezierCurveTo(-52, 44, -52, 28, -48, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Mask pleats
  ctx.strokeStyle = "rgba(29, 17, 38, 0.36)";
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-40, 34);
  ctx.quadraticCurveTo(4, 30, 46, 35);
  ctx.moveTo(-38, 50);
  ctx.quadraticCurveTo(4, 46, 42, 51);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the Ugly-Wonky Ricks head onto a 600×480 design canvas (neck base at `(300, 370)`).
 * Caller can scale ctx for 3× supersampling (`1800×1440`).
 */
export function drawUglyHeadCard(
  ctx: CanvasRenderingContext2D,
  cfg: UglyCharConfig,
  opts: UglyHeadDrawOpts = {}
) {
  const {
    expr = "deadpan",
    mouthOpen = 0,
    blink = false,
    lookX = 0,
    lookY = 0,
    cameraYaw = 0,
    cameraPitch = 0,
    headTilt = 0,
    liveTime = null,
    sweat = false,
  } = opts;

  // Normalize relative camera yaw to [-PI, PI]
  let yaw = cameraYaw;
  while (yaw > Math.PI) yaw -= Math.PI * 2;
  while (yaw < -Math.PI) yaw += Math.PI * 2;
  const absYaw = Math.abs(yaw);
  // Canvas profile & 3/4 face naturally point +X (screen right).
  // relYaw = camWorldYaw - charYaw: when char faces screen LEFT (charYaw < 0 from +Z cam), relYaw > 0 -> flip horizontally!
  const flipX = yaw > 0.15;
  const isBack = absYaw > 2.25;
  const isProfile = !isBack && absYaw > 1.08;
  const turn34 = clamp((absYaw - 0.1) / 1.0, 0, 1);

  const hi = Math.max(0, cameraPitch);
  const lo = Math.max(0, -cameraPitch);
  const sc = (cfg.headScale ?? 1.0) * (1 + hi * 0.12 - lo * 0.04);

  ctx.save();
  ctx.translate(300, 358);
  ctx.rotate(headTilt + (cfg.slouch ?? 0));
  ctx.scale(sc, sc);
  if (flipX) ctx.scale(-1, 1);

  // Move to head center above neck pivot
  ctx.translate(0, -112);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (isBack) {
    // Clean back-of-head Bézier silhouette with ugly ears sticking out unevenly!
    ctx.fillStyle = cfg.skin;
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = OUTER_INK * 0.85;
    // Left ear (bigger/lower)
    ctx.beginPath();
    ctx.moveTo(-88, -14);
    ctx.bezierCurveTo(-118, -20, -120, 32, -88, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right ear (smaller/higher)
    ctx.beginPath();
    ctx.moveTo(86, -24);
    ctx.bezierCurveTo(110, -28, 112, 14, 86, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back cranium
    ctx.beginPath();
    ctx.moveTo(-88, -28);
    ctx.bezierCurveTo(-96, -122, -44, -138, 6, -134);
    ctx.bezierCurveTo(58, -130, 96, -98, 90, -22);
    ctx.bezierCurveTo(88, 62, 54, 102, 2, 102);
    ctx.bezierCurveTo(-52, 102, -86, 62, -88, -28);
    ctx.closePath();
    ctx.fillStyle = cfg.hairStyle === "scrub_cap" ? cfg.skin : cfg.hairColor;
    ctx.fill();
    // Exposed ugly nape skin at bottom
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeHex(cfg.skin, 0.94);
    ctx.fillRect(-100, 48, 200, 70);
    ctx.restore();
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = OUTER_INK;
    ctx.stroke();
    drawUglyHairExterior(ctx, cfg, true);
    ctx.restore();
    return;
  }

  // Far ear peeking asymmetrically on +X when facing near-front
  if (!isProfile && turn34 < 0.5) {
    const fVis = 1 - turn34 / 0.5;
    ctx.fillStyle = shadeHex(cfg.skin, 0.91);
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = OUTER_INK * 0.82;
    ctx.beginPath();
    ctx.moveTo(80, -22);
    ctx.bezierCurveTo(86 + 22 * fVis, -26, 88 + 24 * fVis, 14, 78, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main wonky asymmetric Bézier head fill
  traceUglyHeadPath(ctx, cfg.archetype, isProfile, turn34);
  ctx.fillStyle = createSkinGradient(ctx, cfg.skin);
  ctx.fill();

  // Clip interior skin details (chin shade, patchy stubble, hairline)
  ctx.save();
  ctx.clip();

  const chinWash = ctx.createLinearGradient(0, 32, 0, 106);
  chinWash.addColorStop(0.0, "rgba(118, 52, 46, 0.0)");
  chinWash.addColorStop(0.65, "rgba(118, 52, 46, 0.08)");
  chinWash.addColorStop(1.0, "rgba(86, 36, 42, 0.20)");
  ctx.fillStyle = chinWash;
  ctx.fillRect(-130, 26, 260, 96);

  if (cfg.stubble && cfg.stubble !== "none") {
    drawPatchyStubble(ctx, cfg.stubble, isProfile);
  }
  drawUglyHairInterior(ctx, cfg, isProfile);
  ctx.restore();

  // Bold outer silhouette ink
  traceUglyHeadPath(ctx, cfg.archetype, isProfile, turn34);
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();

  // Exterior ugly hair tufts or cap
  drawUglyHairExterior(ctx, cfg, false);

  // Near ear (slightly oversized & awkwardly low!)
  const earX = isProfile ? -34 : -88 + turn34 * 40;
  const earY = (isProfile ? 14 : 10) - hi * 18 + lo * 14;
  ctx.fillStyle = shadeHex(cfg.skin, 0.93);
  ctx.strokeStyle = UGLY_INK;
  ctx.lineWidth = OUTER_INK * 0.85;
  ctx.beginPath();
  ctx.moveTo(earX + 4, earY - 24);
  ctx.bezierCurveTo(earX - 28, earY - 26, earX - 30, earY + 28, earX + 4, earY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = INNER_INK;
  ctx.beginPath();
  ctx.moveTo(earX - 3, earY - 10);
  ctx.bezierCurveTo(earX - 15, earY - 6, earX - 15, earY + 12, earX - 2, earY + 10);
  ctx.stroke();

  // ---- FACE FEATURES ----
  const facePitchY = hi * 26 - lo * 22;
  ctx.save();
  if (isProfile) {
    ctx.translate(42, 2 + facePitchY);
    ctx.scale(0.84, 1 - hi * 0.12);
  } else {
    ctx.translate(turn34 * 34, 4 + facePitchY);
    ctx.scale(1.0 - turn34 * 0.18, 1 - hi * 0.12);
  }

  // Prominent crooked lumpy nose (non-profile; profile nose is built into head contour)
  if (!isProfile) {
    ctx.fillStyle = shadeHex(cfg.skin, 0.91);
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = INNER_INK * 1.15;
    ctx.beginPath();
    if (cfg.archetype === "wonky_cop") {
      ctx.moveTo(4, -14);
      ctx.bezierCurveTo(20, -4, 30, 14, 20, 24);
      ctx.bezierCurveTo(10, 30, -6, 26, -8, 16);
    } else {
      ctx.moveTo(6, -18);
      ctx.bezierCurveTo(14, -4, 30, 6, 22, 22);
      ctx.bezierCurveTo(14, 30, -2, 26, -4, 16);
    }
    ctx.fill();
    ctx.stroke();
    // Little dark nostril dot
    ctx.fillStyle = UGLY_INK;
    ctx.fillRect(6, 16, 4.8, 4.8);
  }

  // Tired forehead worry creases + asymmetric cheek mole
  if (!isProfile) {
    ctx.strokeStyle = "rgba(48, 28, 38, 0.42)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-36, -60);
    ctx.quadraticCurveTo(-2, -64, 28, -58);
    ctx.moveTo(-24, -49);
    ctx.quadraticCurveTo(2, -53, 20, -48);
    ctx.stroke();
    if (cfg.moleSide && cfg.moleSide !== "none") {
      const mx = cfg.moleSide === "right" ? 44 : -46;
      const my = cfg.moleSide === "right" ? 28 : 34;
      ctx.fillStyle = "#4d2b25";
      ctx.beginPath();
      ctx.moveTo(mx - 4.2, my);
      ctx.bezierCurveTo(mx - 4.2, my - 4.2, mx + 4.2, my - 4.2, mx + 4.2, my);
      ctx.bezierCurveTo(mx + 4.2, my + 4.2, mx - 4.2, my + 4.2, mx - 4.2, my);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Ugly mismatched eyes!
  drawUglyEyes(ctx, cfg.archetype, expr, blink, lookX, lookY, liveTime, isProfile);

  // Ugly mouth or pleated surgical mask!
  if (cfg.surgicalMask) {
    drawSurgicalMask(ctx, isProfile);
  } else {
    ctx.save();
    if (isProfile) {
      ctx.translate(16, 2);
      ctx.scale(0.68, 0.96);
    }
    drawUglyMouth(ctx, cfg.archetype, expr, mouthOpen, liveTime);
    ctx.restore();
  }

  // Optional comic panic sweat drop
  if (sweat) {
    ctx.fillStyle = "#9be2ff";
    ctx.strokeStyle = UGLY_INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-64, -56);
    ctx.bezierCurveTo(-76, -34, -74, -22, -64, -22);
    ctx.bezierCurveTo(-54, -22, -52, -34, -64, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // end face features
  ctx.restore(); // end head node
}
