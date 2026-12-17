import * as THREE from "three";
import timelineData from "../../../episodes/ep15-speer-und-schild/voice/timeline.json";

export const B15 = timelineData as {
  s01: number; s02: number; s03: number; s04: number; s05: number;
  s06: number; s07: number; s08: number; s09: number; s10: number;
  s11: number; s12: number; s13: number; s14: number; s15: number;
  s16: number; s17: number; s18: number; s19: number; s20: number;
  s21: number; s22: number; s23: number; s24: number; s25: number;
  s26: number; s27: number; s28: number; s29: number; s30: number;
  s31: number; s32: number; s33: number; s34: number; s35: number;
  s36: number; s37: number; s38: number; s39: number; s40: number;
  s41: number; s42: number; s43: number; s44: number; s45: number;
  s46: number; s47: number;
  total_dur: number;
  total_frames: number;
};

export type ShotKey15 =
  | "s01" | "s02" | "s03" | "s04" | "s05" | "s06" | "s07" | "s08" | "s09" | "s10" | "s11"
  | "s12" | "s13" | "s14" | "s15" | "s16" | "s17" | "s18" | "s19" | "s20"
  | "s21" | "s22" | "s23" | "s24" | "s25" | "s26" | "s27"
  | "s28" | "s29" | "s30" | "s31"
  | "s32" | "s33" | "s34" | "s35" | "s36" | "s37" | "s38" | "s39" | "s40"
  | "s41" | "s42" | "s43" | "s44" | "s45" | "s46" | "s47";

export const SHOT_ORDER_15: ShotKey15[] = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10", "s11",
  "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19", "s20",
  "s21", "s22", "s23", "s24", "s25", "s26", "s27",
  "s28", "s29", "s30", "s31",
  "s32", "s33", "s34", "s35", "s36", "s37", "s38", "s39", "s40",
  "s41", "s42", "s43", "s44", "s45", "s46", "s47",
];

export function activeShot15(t: number): ShotKey15 {
  for (let i = SHOT_ORDER_15.length - 1; i >= 0; i--) {
    const k = SHOT_ORDER_15[i];
    if (t >= B15[k] - 1e-4) return k;
  }
  return "s01";
}

export function shotWindow15(shot: ShotKey15): [number, number] {
  const idx = SHOT_ORDER_15.indexOf(shot);
  const start = B15[shot];
  const end = idx + 1 < SHOT_ORDER_15.length ? B15[SHOT_ORDER_15[idx + 1]] : B15.total_dur;
  return [start, end];
}

export function shotProgress15(t: number, shot: ShotKey15): number {
  const [s, e] = shotWindow15(shot);
  return Math.max(0, Math.min(1, (t - s) / Math.max(0.001, e - s)));
}

// ============================================================================
// HIGH-CRAFT PAINTERLY CANVAS TEXTURES (100% Synchronous inside useMemo!)
// ============================================================================

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Rich hand-painted mottled warm stone/plaster texture for the blacksmith's forge walls.
 * Matches ORIG's warm sienna/ochre/umber organic painterly texture (ZERO harsh brick grid!).
 */
export function makeForgeStoneTex(warmTint = "#7c4722"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(1501);

  // Warm layered base gradient
  const baseG = ctx.createLinearGradient(0, 0, 512, 512);
  baseG.addColorStop(0, warmTint);
  baseG.addColorStop(0.5, "#693a1a");
  baseG.addColorStop(1, "#542c13");
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, 512, 512);

  // Rich organic painterly plaster & soot blotches (soft layered radial brushes)
  for (let i = 0; i < 340; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 18 + rand() * 78;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const roll = rand();
    if (roll > 0.62) {
      g.addColorStop(0, "rgba(218, 138, 66, 0.22)");
      g.addColorStop(0.6, "rgba(176, 98, 42, 0.08)");
    } else if (roll > 0.28) {
      g.addColorStop(0, "rgba(62, 28, 12, 0.26)");
      g.addColorStop(0.65, "rgba(44, 18, 8, 0.10)");
    } else {
      g.addColorStop(0, "rgba(136, 76, 36, 0.20)");
      g.addColorStop(0.65, "rgba(96, 52, 22, 0.07)");
    }
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Subtle organic stone texture dabs (painterly stipple, NO boxy brick grid!)
  for (let i = 0; i < 520; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 6 + rand() * 24;
    const ry = 4 + rand() * 16;
    ctx.fillStyle = rand() > 0.5 ? "rgba(220,148,78,0.09)" : "rgba(32,15,7,0.12)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint irregular hand-drawn mortar hairlines (very soft, organic cobble feel)
  ctx.strokeStyle = "rgba(38,18,8,0.20)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (rand() - 0.5) * 85;
      y += (rand() - 0.5) * 60;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Dramatic cracked quarry stone texture for the plain-iron reveal wall & floor (s42b, s42c). */
export function makeRawStoneTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(4202);

  ctx.fillStyle = "#69625a";
  ctx.fillRect(0, 0, 512, 512);

  // Multi-tone painterly rock faces
  for (let i = 0; i < 260; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 20 + rand() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = rand() > 0.48;
    g.addColorStop(0, bright ? "rgba(156,148,136,0.26)" : "rgba(36,33,30,0.32)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Irregular stone fracture polygons & dark crevices matching ORIG s42b/c
  for (let i = 0; i < 38; i++) {
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.strokeStyle = "rgba(18,16,14,0.72)";
    ctx.lineWidth = 2.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 96;
      y += (rand() - 0.5) * 96;
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Soft highlight bevel next to crevice
    ctx.strokeStyle = "rgba(180,172,162,0.18)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Rich warm honey-chestnut painted oak wood texture (smooth organic grain, subtle seams — matching ORIG s29 & s44!). */
export function makeOakWoodTex(base = "#84552c"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(1509);

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, base);
  bg.addColorStop(0.5, "#744824");
  bg.addColorStop(1, "#5e3819");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly wood grain bands (vertical flowing waves)
  const planks = 4;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const tone = 0.92 + rand() * 0.16;
    ctx.fillStyle = `rgba(${Math.round(138 * tone)}, ${Math.round(88 * tone)}, ${Math.round(46 * tone)}, 0.35)`;
    ctx.fillRect(x, 0, pw, 512);

    // Rich silky grain streaks
    for (let g = 0; g < 28; g++) {
      const gx = x + 4 + rand() * (pw - 8);
      ctx.strokeStyle = rand() > 0.45 ? "rgba(44,24,10,0.22)" : "rgba(196,136,76,0.16)";
      ctx.lineWidth = 1.5 + rand() * 2.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(
        gx + (rand() - 0.5) * 18,
        165,
        gx + (rand() - 0.5) * 18,
        345,
        gx + (rand() - 0.5) * 8,
        512
      );
      ctx.stroke();
    }

    // Subtle soft plank seam (never harsh black!)
    ctx.strokeStyle = "rgba(32,16,6,0.38)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Subtle warm patina overlay
  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 30 + rand() * 70;
    const gr = ctx.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, rand() > 0.5 ? "rgba(195,134,68,0.10)" : "rgba(38,20,8,0.12)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Rich painterly olive-moss medieval battlefield meadow texture calibrated to match ORIG ground brightness. */
export function makeMeadowGrassTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(1510);

  ctx.fillStyle = "#6c7d2c";
  ctx.fillRect(0, 0, 512, 512);

  // Broad painterly olive/moss/ochre meadow dapples
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 16 + rand() * 64;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const roll = rand();
    if (roll > 0.60) {
      g.addColorStop(0, "rgba(156, 172, 62, 0.28)");
    } else if (roll > 0.25) {
      g.addColorStop(0, "rgba(68, 82, 26, 0.24)");
    } else {
      g.addColorStop(0, "rgba(134, 126, 52, 0.22)");
    }
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Dense directional painterly grass blades
  for (let i = 0; i < 1400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.strokeStyle = rand() > 0.45 ? "rgba(166,182,68,0.34)" : "rgba(52,64,20,0.30)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 6, y - 6 - rand() * 11);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-Resolution 2048×1024 Equirectangular Painted Sky Panorama Texture!
 * Renders seamless multi-stop atmospheric gradients + sculpted Klaus/feature-animation
 * cumulus cloud banks (sunlit warm peach/cream tops + soft violet/mauve undersides,
 * ZERO blurry ovals, ZERO harsh sphere outlines!) tailored to each battlefield mood.
 */
export function makeSkyPanoramaTex(
  mode: "mist" | "dawn" | "day" | "sunset" | "overcast"
): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(mode === "dawn" ? 701 : mode === "day" ? 702 : mode === "sunset" ? 703 : mode === "overcast" ? 704 : 705);

  // 1. Rich multi-stop vertical atmospheric sky gradient (y = 0 zenith -> y = 512 horizon -> y = 1024 nadir)
  const skyG = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (mode === "dawn") {
    skyG.addColorStop(0.0, "#382a4a");
    skyG.addColorStop(0.22, "#594364");
    skyG.addColorStop(0.42, "#876178");
    skyG.addColorStop(0.62, "#be8a88");
    skyG.addColorStop(0.80, "#e6b49e");
    skyG.addColorStop(1.0, "#f5d4b8");
  } else if (mode === "day") {
    skyG.addColorStop(0.0, "#2d6ec4");
    skyG.addColorStop(0.32, "#4f92db");
    skyG.addColorStop(0.64, "#84bae8");
    skyG.addColorStop(0.86, "#bdddf5");
    skyG.addColorStop(1.0, "#e0effa");
  } else if (mode === "sunset") {
    skyG.addColorStop(0.0, "#241830");
    skyG.addColorStop(0.28, "#4c2a42");
    skyG.addColorStop(0.55, "#8f4542");
    skyG.addColorStop(0.78, "#cf744c");
    skyG.addColorStop(1.0, "#f2aa6b");
  } else if (mode === "overcast") {
    skyG.addColorStop(0.0, "#3d444d");
    skyG.addColorStop(0.35, "#565f69");
    skyG.addColorStop(0.72, "#76808a");
    skyG.addColorStop(1.0, "#97a0a8");
  } else {
    // mist (100-year war grey fog)
    skyG.addColorStop(0.0, "#686f78");
    skyG.addColorStop(0.45, "#828991");
    skyG.addColorStop(0.80, "#9ca2a8");
    skyG.addColorStop(1.0, "#aeb4b8");
  }
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal sun-glow bloom along horizon for dawn & sunset
  if (mode === "dawn" || mode === "sunset") {
    for (const sx of [W * 0.25, W * 0.75]) {
      const sunG = ctx.createRadialGradient(sx, H * 0.49, 10, sx, H * 0.49, 440);
      sunG.addColorStop(0, mode === "dawn" ? "rgba(255, 224, 186, 0.45)" : "rgba(255, 178, 102, 0.52)");
      sunG.addColorStop(0.5, mode === "dawn" ? "rgba(242, 182, 152, 0.18)" : "rgba(220, 112, 72, 0.22)");
      sunG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(sx - 440, H * 0.49 - 440, 880, 880);
    }
  }

  // 2. High-altitude painted cirrus wisps
  if (mode !== "mist") {
    ctx.save();
    for (let i = 0; i < 22; i++) {
      const x = rand() * W;
      const y = H * (0.14 + rand() * 0.24);
      const len = 140 + rand() * 280;
      const hgt = 8 + rand() * 18;
      const wg = ctx.createLinearGradient(x - len * 0.5, y, x + len * 0.5, y);
      const col =
        mode === "day"
          ? "rgba(255,255,255,0.22)"
          : mode === "overcast"
          ? "rgba(180,190,200,0.16)"
          : "rgba(255,228,214,0.22)";
      wg.addColorStop(0, "rgba(255,255,255,0)");
      wg.addColorStop(0.5, col);
      wg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.5, hgt, (rand() - 0.5) * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Sculpted Feature-Animation Cumulus Cloud Banks (crisp sunlit billows + shaded undersides, tileable across 360°)
  if (mode !== "mist") {
    const pal =
      mode === "dawn"
        ? { hi: "#fce8de", mid: "#e8c8c4", lo: "#9e7c8a", base: "#7c5e70" }
        : mode === "day"
        ? { hi: "#ffffff", mid: "#edf4fc", lo: "#b6cde3", base: "#8ca9c7" }
        : mode === "sunset"
        ? { hi: "#ffd19e", mid: "#e0906c", lo: "#8c4a52", base: "#5e3044" }
        : { hi: "#9aa3ad", mid: "#7e8791", lo: "#59626c", base: "#454d57" };

    // Helper to draw a sculpted multi-puff cumulus bank with wraparound at x=0/W
    const drawCloudBank = (cx: number, cy: number, scale: number) => {
      const puffs = [
        [-115, 18, 62],
        [-64, -8, 78],
        [4, -24, 92],
        [72, -4, 76],
        [124, 20, 58],
        [-32, 24, 70],
        [42, 24, 68],
      ];
      for (const ox of [0, -W, W]) {
        const bx = cx + ox;
        if (bx < -400 || bx > W + 400) continue;

        // Soft underside shadow pass
        ctx.fillStyle = pal.lo;
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(bx + px * scale, cy + (py + 14) * scale, pr * scale * 0.98, 0, Math.PI * 2);
          ctx.fill();
        }
        // Flat painterly cloud base shadow
        ctx.fillStyle = pal.base;
        ctx.beginPath();
        ctx.ellipse(bx, cy + 44 * scale, 158 * scale, 28 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mid-tone billow body
        ctx.fillStyle = pal.mid;
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(bx + px * scale, cy + py * scale, pr * scale * 0.94, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp sunlit top highlight rim
        ctx.fillStyle = pal.hi;
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(bx + (px - 6) * scale, cy + (py - 12) * scale, pr * scale * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    // Far horizon lower cloud deck
    for (let i = 0; i < 9; i++) {
      drawCloudBank((i / 9) * W + rand() * 90, H * (0.43 + rand() * 0.04), 0.78 + rand() * 0.35);
    }
    // Mid-sky hero sculpted cumulus banks (matching ORIG #11, #21, #31!)
    const dayScale = mode === "day" ? 0.72 : 1.0;
    const heroClouds = [
      [180, 0.34, 1.25 * dayScale],
      [540, 0.31, 1.45 * dayScale],
      [960, 0.35, 1.18 * dayScale],
      [1340, 0.30, 1.38 * dayScale],
      [1740, 0.34, 1.28 * dayScale],
    ];
    for (const [cx, cyf, sc] of heroClouds) {
      drawCloudBank(cx, H * cyf, sc);
    }
  } else {
    // Soft atmospheric grey fog bands for s07
    for (let i = 0; i < 18; i++) {
      const y = H * (0.28 + rand() * 0.28);
      const fg = ctx.createLinearGradient(0, y - 35, 0, y + 35);
      fg.addColorStop(0, "rgba(180,186,192,0)");
      fg.addColorStop(0.5, "rgba(188,194,198,0.22)");
      fg.addColorStop(1, "rgba(180,186,192,0)");
      ctx.fillStyle = fg;
      ctx.fillRect(0, y - 35, W, 70);
    }
  }

  // 4. Soft atmospheric horizon mist veil blending clouds smoothly into distant hills
  const mistG = ctx.createLinearGradient(0, H * 0.44, 0, H * 0.56);
  const mistCol =
    mode === "dawn"
      ? "rgba(232, 186, 168, 0.65)"
      : mode === "day"
      ? "rgba(175, 212, 245, 0.38)"
      : mode === "sunset"
      ? "rgba(222, 142, 92, 0.72)"
      : mode === "overcast"
      ? "rgba(140, 148, 156, 0.72)"
      : "rgba(170, 176, 182, 0.85)";
  mistG.addColorStop(0, "rgba(255,255,255,0)");
  mistG.addColorStop(0.65, mistCol);
  mistG.addColorStop(1, mistCol);
  ctx.fillStyle = mistG;
  ctx.fillRect(0, H * 0.44, W, H * 0.14);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft blurred distant Blue Army horizon strip for macro spear thrust shot (s13). */
export function makeBlueRanksBlurTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(1313);

  // Dawn sky upper half + grassy meadow lower half
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "#7b656e");
  sky.addColorStop(1, "#bfa294");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 148);

  const grs = ctx.createLinearGradient(0, 148, 0, 256);
  grs.addColorStop(0, "#5e6a26");
  grs.addColorStop(1, "#3d4816");
  ctx.fillStyle = grs;
  ctx.fillRect(0, 148, 512, 108);

  // Soft out-of-focus rows of cobalt Blue Army soldiers along the horizon (matching ORIG #13!)
  for (let i = 0; i < 42; i++) {
    const x = 6 + i * 12.2 + (rand() - 0.5) * 4;
    const y = 138 + (rand() - 0.5) * 8;
    // Blurred cobalt body
    const bg = ctx.createRadialGradient(x, y + 18, 2, x, y + 18, 18);
    bg.addColorStop(0, "rgba(24, 58, 156, 0.82)");
    bg.addColorStop(1, "rgba(24, 58, 156, 0)");
    ctx.fillStyle = bg;
    ctx.fillRect(x - 18, y, 36, 36);
    // Blurred head/helmet dot
    const hg = ctx.createRadialGradient(x, y - 2, 1, x, y - 2, 9);
    hg.addColorStop(0, "rgba(218, 196, 174, 0.72)");
    hg.addColorStop(1, "rgba(218, 196, 174, 0)");
    ctx.fillStyle = hg;
    ctx.fillRect(x - 9, y - 11, 18, 18);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Layered readable midnight-blue & indigo village/forest silhouette backdrop (calibrated to ORIG 46s–48s luma ~25!). */
export function makeNightBackdropTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = seededRand(2828);

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#102052");
  g.addColorStop(0.50, "#1d3880");
  g.addColorStop(1, "#2f57b0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Far misty village towers & conifers (readable royal-indigo contrast matching ORIG 46s–48s!)
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = layer === 0 ? "#1b3375" : layer === 1 ? "#122459" : "#0b1840";
    const step = layer === 0 ? 28 : layer === 1 ? 36 : 46;
    for (let x = -20; x < 540; x += step) {
      const h = 140 + rand() * 160 + layer * 25;
      const w = 18 + rand() * 24;
      ctx.fillRect(x, 512 - h, w, h);
      ctx.beginPath();
      ctx.moveTo(x - 4, 512 - h);
      ctx.lineTo(x + w * 0.5, 512 - h - 22 - rand() * 28);
      ctx.lineTo(x + w + 4, 512 - h);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Iconic Blue-Silver Concentric Target Shield face texture with gleaming metallic radial sheen. */
export function makeBlueShieldTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const cx = 256;
  const cy = 256;

  // Bright gleaming brushed-silver metallic disc (stays crisp & luminous from every angle!)
  const bg = ctx.createRadialGradient(cx - 56, cy - 58, 22, cx, cy, 250);
  bg.addColorStop(0, "#ffffff");
  bg.addColorStop(0.58, "#d4dce8");
  bg.addColorStop(1, "#8f9bae");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // Outer specular bevel ring
  ctx.strokeStyle = "#f7f9fc";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  // Iconic vibrant royal cobalt-blue painted ring
  const blueG = ctx.createRadialGradient(cx - 40, cy - 40, 20, cx, cy, 178);
  blueG.addColorStop(0, "#2f6be0");
  blueG.addColorStop(0.7, "#1e4db8");
  blueG.addColorStop(1, "#14378c");
  ctx.fillStyle = blueG;
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.fill();

  // Brushed highlight arc across cobalt ring
  ctx.strokeStyle = "rgba(160, 205, 255, 0.36)";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 136, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Bright inner silver circle behind steel boss
  const mid = ctx.createRadialGradient(cx - 22, cy - 22, 6, cx, cy, 94);
  mid.addColorStop(0, "#ffffff");
  mid.addColorStop(0.55, "#d8e0ec");
  mid.addColorStop(1, "#8f9cae");
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.fill();

  // Bold cartoon ink outer rim
  ctx.strokeStyle = "#181220";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crimson (spear emblem) or Cobalt (shield emblem) war banner texture. */
export function makeWarBannerTex(faction: "red" | "blue"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = faction === "red" ? "#8f151f" : "#18409c";
  ctx.fillRect(0, 0, 256, 384);

  // Subtle fabric weave gradient
  const fg = ctx.createLinearGradient(0, 0, 256, 384);
  fg.addColorStop(0, "rgba(255,255,255,0.10)");
  fg.addColorStop(0.5, "rgba(0,0,0,0)");
  fg.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = faction === "red" ? "#e8bc40" : "#e2e8f5";
  ctx.lineWidth = 12;
  ctx.strokeRect(16, 16, 224, 352);

  if (faction === "red") {
    ctx.fillStyle = "#f0c64a";
    ctx.fillRect(122, 118, 12, 195);
    ctx.beginPath();
    ctx.moveTo(128, 52);
    ctx.lineTo(156, 118);
    ctx.lineTo(128, 134);
    ctx.lineTo(100, 118);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = "#e8eef8";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(128, 186, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#e8eef8";
    ctx.beginPath();
    ctx.arc(128, 186, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp cream parchment envelope with crimson, cobalt, or dark-red wax seal. */
export function makeWaxLetterTex(sealColor: string, showLines = false): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;

  const pg = ctx.createLinearGradient(0, 0, 512, 320);
  pg.addColorStop(0, "#f7e8c6");
  pg.addColorStop(1, "#e8d2a2");
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = "#2b1c14";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 306);

  if (showLines) {
    ctx.fillStyle = sealColor;
    ctx.beginPath();
    ctx.arc(256, 84, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2b1c14";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.strokeStyle = "rgba(70,48,32,0.72)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    for (let row = 0; row < 3; row++) {
      const y = 165 + row * 44;
      ctx.beginPath();
      ctx.moveTo(78, y);
      for (let x = 96; x <= 434; x += 26) {
        ctx.lineTo(x, y + (x % 52 === 0 ? -7 : 7));
      }
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "#3a2518";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.lineTo(256, 178);
    ctx.lineTo(500, 12);
    ctx.stroke();

    ctx.fillStyle = sealColor;
    ctx.beginPath();
    ctx.arc(256, 172, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#261510";
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
