import * as THREE from "three";
import timelineData from "../../../episodes/ep18-aufzug-07/voice/timeline.json";

export const B18 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_18 = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09",
  "s10", "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19",
  "s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28",
  "s29", "s30", "s31", "s32", "s33", "s34", "s35", "s36", "s37", "s38", "s39",
  "s40", "s41", "s42", "s43", "s44", "s45", "s46", "s47", "s48", "s49", "s50", "s51", "s52",
] as const;

export type ShotKey18 = (typeof SHOT_KEYS_18)[number];

export function activeShot18(t: number): ShotKey18 {
  let cur: ShotKey18 = "s01";
  for (const k of SHOT_KEYS_18) {
    if (t >= B18[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotSpan18(k: ShotKey18): [number, number] {
  const idx = SHOT_KEYS_18.indexOf(k);
  const start = B18[k];
  const end = idx + 1 < SHOT_KEYS_18.length ? B18[SHOT_KEYS_18[idx + 1]] : B18.total_dur;
  return [start, end];
}

export function shotProgress18(t: number, k: ShotKey18): number {
  const [s, e] = shotSpan18(k);
  return Math.max(0, Math.min(1, (t - s) / Math.max(1e-4, e - s)));
}

/** Shifts captions to safe top zone during macro plaque/LED/hatch/clipboard shots so numbers stay unobstructed. */
const SUB_TOP_SHOTS = new Set<ShotKey18>([
  "s04", "s07", "s13", "s17", "s19", "s25", "s27", "s35", "s40", "s45", "s47", "s48", "s52",
]);

export function isSubTop18(shot: ShotKey18): boolean {
  return SUB_TOP_SHOTS.has(shot);
}

export type Ep18ScreenPack = {
  corridorSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  boothSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  brassPlaque: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  mainLed: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  floorStrip: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  intercom: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  clipboard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  cctvMinusOne: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  dispose: () => void;
};

function mkSurf(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

export function createEp18Screens(): Ep18ScreenPack {
  const corridorSign = mkSurf(1024, 256);
  const boothSign = mkSurf(1024, 256);
  const brassPlaque = mkSurf(1024, 384);
  const mainLed = mkSurf(1024, 640);
  const floorStrip = mkSurf(512, 256);
  const intercom = mkSurf(512, 512);
  const clipboard = mkSurf(768, 1024);
  const cctvMinusOne = mkSurf(1024, 1152);

  // Paint static textures synchronously right at creation (never black in remotion still!)
  paintCorridorSign(corridorSign.ctx, corridorSign.tex);
  paintBoothSign(boothSign.ctx, boothSign.tex);
  paintBrassPlaque(brassPlaque.ctx, brassPlaque.tex);
  paintMainLed(mainLed.ctx, mainLed.tex, { mode: "normal", weightKg: 600, timerStr: "40. STOCK", subLine: "ALLE 10 PLÄTZE BELEGT" });
  paintFloorStrip(floorStrip.ctx, floorStrip.tex, "40", "amber");
  paintIntercom(intercom.ctx, intercom.tex, false);
  paintClipboard(clipboard.ctx, clipboard.tex, 1);
  paintEtageMinusOneCctv(cctvMinusOne.ctx, cctvMinusOne.tex, 0.5);

  return {
    corridorSign,
    boothSign,
    brassPlaque,
    mainLed,
    floorStrip,
    intercom,
    clipboard,
    cctvMinusOne,
    dispose: () => {
      corridorSign.tex.dispose();
      boothSign.tex.dispose();
      brassPlaque.tex.dispose();
      mainLed.tex.dispose();
      floorStrip.tex.dispose();
      intercom.tex.dispose();
      clipboard.tex.dispose();
      cctvMinusOne.tex.dispose();
    },
  };
}

export function paintCorridorSign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#161b26";
  ctx.fillRect(0, 0, W, H);

  // Brushed brass outer trim
  ctx.strokeStyle = "#d9a74a";
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.fillStyle = "#f2c66d";
  ctx.font = "900 66px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ETAGE 40 · AUFZUG 07", W / 2, H / 2 + 4);
  tex.needsUpdate = true;
}

export function paintBoothSign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#121b28";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#56b8e8";
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.fillStyle = "#d8f0ff";
  ctx.font = "900 64px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TEST 07 · BEOBACHTUNG", W / 2, H / 2 + 4);
  tex.needsUpdate = true;
}

export function paintBrassPlaque(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#d7ab54");
  grad.addColorStop(0.5, "#f0ca76");
  grad.addColorStop(1, "#b48332");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal brushed-metal lines
  ctx.strokeStyle = "rgba(60, 35, 10, 0.12)";
  ctx.lineWidth = 2;
  for (let y = 10; y < H; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Dark engraved border + 4 corner rivets
  ctx.strokeStyle = "#23190c";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  for (const [rx, ry] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 13, 0, Math.PI * 2);
    ctx.fillStyle = "#3a2912";
    ctx.fill();
  }

  ctx.fillStyle = "#1c1308";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 104px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("AUFZUG 07", W / 2, 128);

  // Divider bar
  ctx.fillRect(140, 198, W - 280, 6);

  ctx.font = "900 84px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("MAX. 600 KG", W / 2, 276);
  tex.needsUpdate = true;
}

export type MainLedOpts = {
  mode: "normal" | "flicker" | "alarm" | "blocked" | "green_ok" | "minus_one";
  weightKg?: number;
  timerStr?: string;
  subLine?: string;
  pulse?: number;
};

export function paintMainLed(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  opts: MainLedOpts
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = opts.pulse ?? 0;

  const isAlarm = opts.mode === "alarm" || opts.mode === "blocked" || opts.mode === "minus_one";
  const isGreen = opts.mode === "green_ok";
  const bg = isAlarm
    ? "#1f0507"
    : isGreen
      ? "#052216"
      : opts.mode === "flicker"
        ? "#191512"
        : "#09181c";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer glowing bezel frame
  const borderCol = isAlarm
    ? `rgba(255, 42, 42, ${0.85 + 0.15 * p})`
    : isGreen
      ? "#32f59a"
      : "#4be6be";
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Subtle scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 3);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (opts.mode === "normal" || opts.mode === "flicker") {
    ctx.fillStyle = opts.mode === "flicker" ? "#ffb84d" : "#7bf5d8";
    ctx.font = "800 56px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("AUFZUG 07  ·  LIMIT", W / 2, 115);

    ctx.fillStyle = opts.mode === "flicker" ? "#ff7733" : "#e8fff8";
    ctx.font = "900 170px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("600 KG", W / 2, 295);

    ctx.fillStyle = "#5eead4";
    ctx.font = "800 54px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(opts.subLine ?? "MAX. 9 PERSONEN", W / 2, 465);

    if (opts.mode === "flicker") {
      ctx.fillStyle = "rgba(255, 60, 40, 0.25)";
      ctx.fillRect(40, 210 + Math.round(p * 60), W - 80, 46);
    }
  } else if (opts.mode === "alarm") {
    // Crimson header bar
    ctx.fillStyle = "#b8141a";
    ctx.fillRect(36, 36, W - 72, 112);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("⚠ ÜBERGEWICHT", W / 2, 95);

    // Massive readable weight
    ctx.fillStyle = "#ff3b3b";
    ctx.font = "900 198px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${opts.weightKg ?? 680} KG`, W / 2, 285);

    // Limit subline
    ctx.fillStyle = "#ffaaaa";
    ctx.font = "800 44px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(opts.subLine ?? "MAX. 600 KG  ·  BREMSEN LÖSEN IN:", W / 2, 412);

    // Countdown box
    ctx.fillStyle = "#3b090c";
    ctx.fillRect(240, 456, W - 480, 128);
    ctx.strokeStyle = "#ff4545";
    ctx.lineWidth = 6;
    ctx.strokeRect(240, 456, W - 480, 128);

    ctx.fillStyle = "#ffe066";
    ctx.font = "900 102px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(opts.timerStr ?? "10:00", W / 2, 524);
  } else if (opts.mode === "blocked") {
    ctx.fillStyle = "#c41219";
    ctx.fillRect(36, 36, W - 72, H - 72);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 106px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("VERBINDUNG", W / 2, 248);
    ctx.fillStyle = "#ffe066";
    ctx.font = "900 122px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("BLOCKIERT", W / 2, 396);
  } else if (opts.mode === "green_ok") {
    ctx.fillStyle = "#0b5e38";
    ctx.fillRect(36, 36, W - 72, 118);
    ctx.fillStyle = "#e8fff3";
    ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("✓ GEWICHT OK", W / 2, 98);

    ctx.fillStyle = "#3ef5a3";
    ctx.font = "900 198px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("599 KG", W / 2, 315);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 84px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("DANKE.", W / 2, 505);
  } else if (opts.mode === "minus_one") {
    ctx.fillStyle = "#ff4545";
    ctx.font = "900 76px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("ZIEL-ETAGE", W / 2, 130);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 250px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("-1", W / 2, 355);

    ctx.fillStyle = "#ff6b6b";
    ctx.font = "800 54px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("AUFZUG 07  ·  PHASE 2", W / 2, 540);
  }

  tex.needsUpdate = true;
}

export function paintFloorStrip(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  floorStr: string,
  tone: "amber" | "red" | "green"
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#0e0f14";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = tone === "red" ? "#e02b2b" : tone === "green" ? "#34eb9b" : "#e5a94c";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = tone === "red" ? "#ff3b3b" : tone === "green" ? "#3ef5a3" : "#ffca64";
  ctx.font = "900 148px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(floorStr, W / 2, H / 2 + 6);
  tex.needsUpdate = true;
}

export function paintIntercom(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  blocked: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#1c222e";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#6e7a90";
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Speaker grille lines
  ctx.fillStyle = "#0c0f16";
  for (let y = 52; y <= 148; y += 22) {
    ctx.fillRect(72, y, W - 144, 10);
  }

  // Status LCD
  ctx.fillStyle = blocked ? "#960e14" : "#0b241c";
  ctx.fillRect(54, 194, W - 108, 122);
  ctx.fillStyle = blocked ? "#ffe066" : "#4ef2a8";
  ctx.font = "900 44px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(blocked ? "BLOCKIERT" : "NOTRUF", W / 2, 255);

  // Red emergency call button
  ctx.beginPath();
  ctx.arc(W / 2, 405, 58, 0, Math.PI * 2);
  ctx.fillStyle = "#d92128";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#f2c86b";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("SOS", W / 2, 408);
  tex.needsUpdate = true;
}

export function paintClipboard(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  progress: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Wood clipboard base
  ctx.fillStyle = "#6e4c2e";
  ctx.fillRect(0, 0, W, H);
  // Crisp white sheet
  ctx.fillStyle = "#f6f5ef";
  ctx.fillRect(46, 86, W - 92, H - 132);
  // Metal clip
  ctx.fillStyle = "#8a95a5";
  ctx.fillRect(W / 2 - 120, 32, 240, 74);

  ctx.fillStyle = "#1a2232";
  ctx.textAlign = "center";
  ctx.font = "900 62px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("TEST 07 · PHASE 1", W / 2, 200);

  ctx.fillStyle = "#4d5a70";
  ctx.font = "700 36px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("AUFZUG 07  |  GRUPPE 10", W / 2, 265);

  ctx.fillStyle = "#1a2232";
  ctx.fillRect(96, 305, W - 192, 5);

  if (progress > 0.1) {
    ctx.fillStyle = "#b81c22";
    ctx.font = "900 54px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("ERSTES OPFER", W / 2, 430);
    ctx.fillText("AUSGESTOSSEN:", W / 2, 505);
    ctx.font = "900 92px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("08:00 MIN ✓", W / 2, 640);
  }
  tex.needsUpdate = true;
}

/**
 * EPISODE 2 SEQUEL LORE-DOOR MONITOR (s52):
 * High-angle clinical CCTV feed of the stark white circular hall on ETAGE -1 with
 * exactly 8 numbered chairs (1–8), bold "9 GÄSTE · 8 STÜHLE" counter, and diegetic
 * dossier footer "AKTE 07-B · ETAGE -1".
 */
export function paintEtageMinusOneCctv(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  pulse: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Outer monitor bezel
  ctx.fillStyle = "#0b1118";
  ctx.fillRect(0, 0, W, H);

  // Stark white circular hall spotlight floor (y = 115..985)
  const cx = W / 2;
  const cy = 625;
  const rg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 470);
  rg.addColorStop(0, "#f2f8ff");
  rg.addColorStop(0.58, "#cfe0ef");
  rg.addColorStop(0.86, "#5b728a");
  rg.addColorStop(1, "#182433");
  ctx.fillStyle = rg;
  ctx.fillRect(28, 118, W - 56, 868);

  // Perspective floor concentric rings
  ctx.save();
  ctx.strokeStyle = "rgba(35, 55, 78, 0.28)";
  ctx.lineWidth = 4;
  for (const r of [140, 265, 370]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Draw 8 stylized overhead/3-4 chairs in a stark circle with crisp numbers 1..8!
  for (let i = 0; i < 8; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 8;
    const rx = 258;
    const ry = 186;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry;

    // Soft contact shadow under each chair
    ctx.fillStyle = "rgba(18, 28, 42, 0.34)";
    ctx.beginPath();
    ctx.ellipse(x, y + 26, 44, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chair backrest (dark navy steel)
    ctx.fillStyle = "#1c2636";
    ctx.strokeStyle = "#0e131c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x - 32, y - 34, 64, 26, 8);
    ctx.fill();
    ctx.stroke();

    // Chair seat cushion (warm slate-steel)
    ctx.fillStyle = "#334259";
    ctx.beginPath();
    ctx.roundRect(x - 36, y - 10, 72, 42, 8);
    ctx.fill();
    ctx.stroke();

    // Crisp number 1..8 on each chair!
    ctx.fillStyle = "#ffe066";
    ctx.font = "900 32px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x, y + 12);
  }

  // Center floor stencil: ETAGE -1
  ctx.fillStyle = "rgba(180, 28, 38, 0.25)";
  ctx.font = "900 72px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("-1", cx, cy + 4);

  // Subtle CCTV scanlines
  ctx.fillStyle = "rgba(0, 12, 24, 0.10)";
  for (let y = 118; y < 986; y += 8) ctx.fillRect(28, y, W - 56, 3);

  // Top CCTV REC HUD bar
  ctx.fillStyle = "#0d141f";
  ctx.fillRect(28, 28, W - 56, 88);
  // Pulsing red REC dot
  ctx.beginPath();
  ctx.arc(76, 72, 16, 0, Math.PI * 2);
  ctx.fillStyle = pulse > 0.35 ? "#ff2a32" : "#6e1015";
  ctx.fill();

  ctx.fillStyle = "#e8f2ff";
  ctx.textAlign = "left";
  ctx.font = "900 42px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("REC · CAM 02 · ETAGE -1", 110, 74);

  ctx.fillStyle = "#f2c66d";
  ctx.textAlign = "right";
  ctx.font = "900 38px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("AUFZUG 07", W - 54, 74);

  // Bold high-contrast crimson banner: 9 GÄSTE · 8 STÜHLE!
  ctx.fillStyle = "#b8121a";
  ctx.fillRect(72, 150, W - 144, 128);
  ctx.strokeStyle = "#ff4a52";
  ctx.lineWidth = 8;
  ctx.strokeRect(72, 150, W - 144, 128);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("9 GÄSTE · ", W / 2 - 175, 216);
  ctx.fillStyle = "#ffe066";
  ctx.fillText("8 STÜHLE", W / 2 + 178, 216);

  // Clean diegetic dossier footer bar: AKTE 07-B · ETAGE -1 · PHASE 2
  ctx.fillStyle = "#101824";
  ctx.fillRect(28, 998, W - 56, 126);
  ctx.strokeStyle = "#3ef5a3";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 998, W - 56, 126);

  ctx.fillStyle = "#3ef5a3";
  ctx.font = "900 46px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("AKTE 07-B  ·  ETAGE -1", W / 2, 1044);
  ctx.fillStyle = "#b9d4ec";
  ctx.font = "800 32px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("PHASE 2 WIRD GESTARTET…", W / 2, 1094);

  // Crisp crimson outer monitor frame border
  ctx.strokeStyle = "#ff2e36";
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  tex.needsUpdate = true;
}
