import * as THREE from "three";
import { CHAR_INK, drawModernChar, type DrawCharOpts, type HairStyle, type ModernCharConfig } from "../../engine/modernChar";
import type { LiveCharCard } from "../../engine/liveChar";

/**
 * Episode 12 Protagonist — Lukas (#101, 23 Jahre).
 * Signature channel ochre/amber zip-hoodie (#e2a21e) + crisp white badge "101"
 * so he pops cleanly against the royal cobalt-blue circular experiment arena!
 */
export const LUKAS_101_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#2d1d15",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#e2a21e",
  collarColor: "#20273b",
  pantsColor: "#181d2c",
  accentColor: "#ffe066",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Massive Intimidating Fighter (#4, Act 2 Shot #06–#07 & #12). */
export const FIGHTER_4_CFG: ModernCharConfig = {
  skin: "#e3b089",
  hairColor: "#18181f",
  hairStyle: "beanie",
  outfitStyle: "hoodie",
  topColor: "#232c45",
  collarColor: "#12182b",
  pantsColor: "#141a2e",
  accentColor: "#465880",
  bag: "none",
  stubble: "beard",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/** Crying Woman (#27, Act 2 Shot #08–#09). */
export const CRYING_WOMAN_CFG: ModernCharConfig = {
  skin: "#f7d3b6",
  hairColor: "#d9a944",
  hairStyle: "long_hair",
  outfitStyle: "dress",
  topColor: "#9c2235",
  collarColor: "#5e1220",
  pantsColor: "#2b1019",
  accentColor: "#f3c766",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Rich Businessman (#9, Act 2 Shot #10–#12 & Act 5 crowd). */
export const BUSINESSMAN_9_CFG: ModernCharConfig = {
  skin: "#f2c9aa",
  hairColor: "#1b1c24",
  hairStyle: "side_part",
  outfitStyle: "lab_coat",
  topColor: "#213154",
  collarColor: "#f5f7fc",
  pantsColor: "#141d33",
  accentColor: "#46adff",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/** Exhausted Survivor (#78, Act 3 Shot #15). */
export const EXHAUSTED_78_CFG: ModernCharConfig = {
  skin: "#e8ba96",
  hairColor: "#262123",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#435885",
  collarColor: "#283654",
  pantsColor: "#1a2236",
  accentColor: "#758cb8",
  bag: "none",
  stubble: "light",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/** Suspicious Aisle Watcher (#31, Act 4 Shot #26). */
export const WATCHER_31_CFG: ModernCharConfig = {
  skin: "#e2b28d",
  hairColor: "#201b1a",
  hairStyle: "beanie",
  outfitStyle: "zip_hoodie",
  topColor: "#694c38",
  collarColor: "#33251c",
  pantsColor: "#1c2233",
  accentColor: "#d4a870",
  bag: "none",
  stubble: "beard",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/** Diverse Arena Contestant Generator. */
export function makeArenaContestant(seed: number): ModernCharConfig {
  const s = Math.abs(seed);
  const isFemale = s % 3 === 1;
  const isSenior = s % 7 === 4;
  const tops = [
    "#3a568f",
    "#7c3b59",
    "#3d6962",
    "#7a5238",
    "#4e457c",
    "#326180",
    "#784545",
    "#586644",
    "#374f7d",
    "#68527d",
  ];
  const skins = ["#f5cba8", "#ecc09b", "#f8d8be", "#e2b18c", "#d29e78"];
  const hairMale: HairStyle[] = [
    "side_part",
    "messy_crop",
    "spiky_sweep",
    "beanie",
    "scientist_bald",
  ];
  const hairFemale: HairStyle[] = ["long_hair", "bob", "bun"];
  const hairColors = isSenior
    ? ["#aeb6c4", "#c5cddb"]
    : ["#231a16", "#452e20", "#69452a", "#a37b42", "#1c1b22"];

  return {
    skin: skins[s % skins.length],
    hairColor: hairColors[(s * 3) % hairColors.length],
    hairStyle: isFemale
      ? hairFemale[s % hairFemale.length]
      : hairMale[s % hairMale.length],
    outfitStyle:
      isFemale && s % 2 === 0
        ? "dress"
        : s % 3 === 0
        ? "sweater"
        : s % 2 === 0
        ? "hoodie"
        : "zip_hoodie",
    topColor: tops[(s * 3 + Math.floor(s / 7) + (isFemale ? 2 : 0)) % tops.length],
    collarColor: "#26324f",
    pantsColor: "#192136",
    bag: "none",
    stubble: !isFemale && s % 4 === 0 ? "light" : !isFemale && s % 5 === 0 ? "beard" : "none",
    underEyes: isSenior || s % 5 === 2,
    glasses: isSenior || s % 6 === 3,
    wristband: null,
  };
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

/**
 * Draws a crisp, thick-inked participant number tag ("101", "4", "9", "3", etc.)
 * directly onto a LiveCharCard's 3×-supersampled 600×1000 logical canvas.
 */
export function stampChestBadge(
  card: LiveCharCard,
  num: string,
  opts?: { seated?: boolean; xOffset?: number; yOffset?: number }
) {
  const ctx = card.ctx;
  const cx = 300 + (opts?.xOffset ?? 0);
  const cy = (opts?.seated ? 540 : 530) + (opts?.yOffset ?? 0);
  const w = num.length >= 3 ? 116 : 92;
  const h = 68;
  const r = 10;

  ctx.save();
  ctx.fillStyle = "rgba(12, 16, 32, 0.38)";
  roundRectPath(ctx, cx - w / 2 + 3, cy - h / 2 + 5, w, h, r);
  ctx.fill();

  ctx.fillStyle = "#f4f6fb";
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7;
  roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, r);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(cx - 18, cy - h / 2 + 4, 36, 6);

  ctx.fillStyle = "#111624";
  ctx.font = `900 ${num.length >= 3 ? 42 : 46}px "Arial Black", "Helvetica Neue", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(num, cx, cy + 4);
  ctx.restore();
  card.tex.needsUpdate = true;
}

/**
 * Generates a bold-ink 2D horizontal Lap & Thighs CanvasTexture (512×320) that rests flat
 * ON TOP of the 3D chair seat cushion (connecting the reclined upper torso plane at the back
 * to the hanging shins/feet plane off the front lip of the 3D chair!).
 * Top of canvas (y = 0) -> back against torso (z = -0.08)
 * Bottom of canvas (y = 320) -> front kneecaps at chair lip (z = +0.28)
 */
export function createSeatedLapTexture(cfg: ModernCharConfig): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 11;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const drawThigh = (cx: number, sign: 1 | -1) => {
    ctx.save();
    ctx.fillStyle = cfg.pantsColor;
    ctx.beginPath();
    ctx.moveTo(cx - 56, 36);
    ctx.bezierCurveTo(cx - 64, 128, cx - 54, 224, cx - 44 + sign * 4, 272);
    ctx.bezierCurveTo(cx - 34, 304, cx + 34, 304, cx + 44 + sign * 4, 272);
    ctx.bezierCurveTo(cx + 54, 224, cx + 64, 128, cx + 56, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp inner knee fold line near front edge
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 256);
    ctx.quadraticCurveTo(cx, 270, cx + 26, 256);
    ctx.stroke();
    ctx.restore();
  };

  drawThigh(256 - 76, -1);
  drawThigh(256 + 76, 1);

  // Lower hoodie/jacket drape bridging the hip fold at back edge (y = 0..108, seamless overlap with Plane 1!)
  ctx.save();
  ctx.fillStyle = cfg.topColor;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(92, 0);
  ctx.lineTo(420, 0);
  ctx.bezierCurveTo(426, 66, 396, 102, 348, 106);
  ctx.quadraticCurveTo(256, 118, 164, 106);
  ctx.bezierCurveTo(116, 102, 86, 66, 92, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean 100% Bézier character renderer (ZERO 2D chair painting — characters sit inside
 * real sculpted 3D ArenaChair3D meshes via depth-sandwiched seating!).
 */
export function updateArenaCharCard(
  card: LiveCharCard,
  opts: DrawCharOpts,
  badgeNum?: string
) {
  const SUPERSAMPLE = 3;
  const ctx = card.ctx;
  const isSeated = opts.posture === "seated";
  const isBackView = opts.view === "back" || opts.view === "back_three_quarter";

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, card.canvas.width, card.canvas.height);
  ctx.setTransform(SUPERSAMPLE, 0, 0, SUPERSAMPLE, 0, 0);

  // When seated in a 3D chair with 3D black legs, render clean upper-body hem (standing torso)
  // without flat 2D knee ovals stamped over the hoodie, then erase cleanly below the seat line!
  const drawOpts: DrawCharOpts = isSeated
    ? { ...opts, posture: "standing", walkPhase: 0 }
    : opts;
  drawModernChar(ctx, card.cfg, drawOpts);

  if (badgeNum && !isBackView) {
    stampChestBadge(card, badgeNum, { seated: isSeated });
  } else if (badgeNum === "101" && isBackView) {
    stampChestBadge(card, "101", { seated: isSeated, yOffset: -18 });
  }

  // Hard clean cut right at the bottom of the hoodie/coat hem (y = 736) so ZERO 2D legs poke below the 3D seat!
  if (isSeated) {
    ctx.clearRect(0, 736, 600, 264);
  }

  card.tex.needsUpdate = true;
}

/** Draws animated stylized blue crying tears streaming down cheeks (Shot #08 Crying Woman). */
export function drawCryingTears(card: LiveCharCard, t: number) {
  const ctx = card.ctx;
  ctx.save();
  const lx = 266;
  const rx = 334;
  const topY = 260;
  const flow = (t * 2.4) % 1;

  for (const x of [lx, rx]) {
    const grad = ctx.createLinearGradient(x, topY, x, topY + 95);
    grad.addColorStop(0, "rgba(130, 224, 255, 0.92)");
    grad.addColorStop(1, "rgba(84, 185, 255, 0.28)");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#3a9ad9";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 7, topY);
    ctx.bezierCurveTo(x - 10, topY + 38, x - 11, topY + 72, x - 4, topY + 92);
    ctx.bezierCurveTo(x, topY + 98, x + 5, topY + 94, x + 7, topY + 86);
    ctx.bezierCurveTo(x + 10, topY + 58, x + 9, topY + 30, x + 6, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const dy = topY + 24 + flow * 74;
    ctx.fillStyle = "#c8f1ff";
    ctx.beginPath();
    ctx.arc(x, dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  card.tex.needsUpdate = true;
}

/**
 * Creates a lighting-matched 2D bold-ink Horizontal Lap & Thighs MeshStandardMaterial
 * (matches flat2D LiveCharCard emissive/brightness 1:1!) for the horizontal middle plane
 * of our 3-Plane Folded 3D Seated Rig.
 */
export function createSeatedLapMaterial(cfg: ModernCharConfig): {
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
} {
  const tex = createSeatedLapTexture(cfg);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 0.42,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.DoubleSide,
    roughness: 1.0,
    metalness: 0.0,
  });
  return { tex, mat };
}
