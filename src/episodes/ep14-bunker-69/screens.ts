import * as THREE from "three";
import timelineData from "../../../episodes/ep14-bunker-69/voice/timeline.json";

export const B14 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export type ShotKey14 =
  | "s01" | "s02" | "s03" | "s04" | "s05" | "s06" | "s07" | "s08" | "s09" | "s10"
  | "s11" | "s12" | "s13" | "s14" | "s15" | "s16" | "s17" | "s18" | "s19" | "s20"
  | "s21" | "s22" | "s23" | "s24" | "s25" | "s26" | "s27" | "s28" | "s29" | "s30"
  | "s31" | "s32" | "s33" | "s34" | "s35" | "s36" | "s37" | "s38" | "s39" | "s40"
  | "s41" | "s42";

export const SHOT_KEYS_14: ShotKey14[] = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10",
  "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19", "s20",
  "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28", "s29", "s30",
  "s31", "s32", "s33", "s34", "s35", "s36", "s37", "s38", "s39", "s40",
  "s41", "s42",
];

export function activeShot14(t: number): ShotKey14 {
  let cur: ShotKey14 = "s01";
  for (const k of SHOT_KEYS_14) {
    if (t >= B14[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotProgress14(t: number, shot: ShotKey14): number {
  const idx = SHOT_KEYS_14.indexOf(shot);
  const t0 = B14[shot];
  const t1 = idx < SHOT_KEYS_14.length - 1 ? B14[SHOT_KEYS_14[idx + 1]] : B14.total_dur;
  return Math.max(0, Math.min(1, (t - t0) / Math.max(0.05, t1 - t0)));
}

export function makeScreenTex(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

function roundRect(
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
 * 1. Bunker 69 Resident LED Wall Board (Shot #01–#02).
 * Matches reference timing:
 *   stage 0 (< 0.7s): empty dark LED slots
 *   stage 1 (0.7..2.0s): "MÄNNER: 1" lights up bright cyan-white
 *   stage 2 (>= 2.0s): "FRAUEN: 99" lights up vivid rose-gold!
 */
export function drawAtriumBoardTex(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = "#0e1522";
  ctx.fillRect(0, 0, w, h);

  // Subtle scanlines
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

  // Outer brushed frame border
  ctx.strokeStyle = "#3a4a63";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Header strip
  ctx.fillStyle = "#1a2942";
  ctx.fillRect(16, 16, w - 32, 68);
  ctx.fillStyle = "#b8d2f2";
  ctx.font = "900 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BUNKER 69 · BEWOHNER", w / 2, 50);

  // Row 1 box (MÄNNER: 1)
  roundRect(ctx, 36, 108, w - 72, 118, 14);
  ctx.fillStyle = "#101c30";
  ctx.fill();
  ctx.strokeStyle = "#263d61";
  ctx.lineWidth = 4;
  ctx.stroke();

  if (t >= 0.72) {
    const a = Math.min(1, (t - 0.72) / 0.16);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "900 62px system-ui, -apple-system, sans-serif";
    ctx.fillText("MÄNNER: 1", w / 2, 168);
    ctx.restore();
  }

  // Row 2 box (FRAUEN: 99)
  roundRect(ctx, 36, 250, w - 72, 126, 14);
  ctx.fillStyle = "#191326";
  ctx.fill();
  ctx.strokeStyle = t >= 2.02 ? "#e1527c" : "#26334d";
  ctx.lineWidth = 4;
  ctx.stroke();

  if (t >= 2.02) {
    const a = Math.min(1, (t - 2.02) / 0.16);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = "#fb7185";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ff8fa3";
    ctx.font = "900 66px system-ui, -apple-system, sans-serif";
    ctx.fillText("FRAUEN: 99", w / 2, 314);
    ctx.restore();
  }
}

/**
 * 2. Supply Storage LED Board (Shot #03–#04):
 * "NAHRUNG & WASSER" -> flashes & reveals "100 JAHRE" at t >= 4.72s!
 */
export function drawSupplyBoardTex(ctx: CanvasRenderingContext2D, w: number, h: number, show100: boolean) {
  ctx.fillStyle = "#0a221c";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#28705a";
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = "#7ed9b4";
  ctx.font = "800 32px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("NAHRUNG & WASSER", w / 2, show100 ? 64 : h / 2 - 34);

  if (show100) {
    ctx.save();
    ctx.shadowColor = "#4ade80";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#e8fff3";
    ctx.font = "900 102px system-ui, -apple-system, sans-serif";
    ctx.fillText("100 JAHRE", w / 2, h / 2 + 34);
    ctx.restore();
  } else {
    ctx.fillStyle = "#19473a";
    roundRect(ctx, 70, h / 2 + 12, w - 140, 44, 10);
    ctx.fill();
    ctx.fillStyle = "#4fa88a";
    ctx.font = "700 24px monospace";
    ctx.fillText("RESERVE STATUS: OPTIMAL", w / 2, h / 2 + 34);
  }
}

/**
 * 3. Overhead Illuminated Room Signboard ("KÜCHE", "VORRAT", "KRANKENSTATION", "TECH. KORRIDOR", "BUNKER 68").
 */
export function drawDoorSignTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label: string,
  bg = "#1b2824",
  fg = "#f0ead6",
  border = "#7a8c74"
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = fg;
  const fs = label.length > 11 ? 46 : label.length > 8 ? 56 : 68;
  ctx.font = `900 ${fs}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 2);
}

/**
 * 4. Smartphone Week Schedule UI (Shot #06):
 * Animated date pills popping in sequentially (MO -> DI -> MI -> DO).
 */
export function drawPhoneWeekTex(ctx: CanvasRenderingContext2D, w: number, h: number, p: number) {
  ctx.fillStyle = "#f4f2ea";
  ctx.fillRect(0, 0, w, h);

  // Header bar (deep teal)
  ctx.fillStyle = "#0e5a61";
  ctx.fillRect(0, 0, w, 138);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("WOCHE", w / 2, 76);

  const days = [
    { d: "MO", label: "19:00 HANNAH", bg: "#49b8d6", fg: "#092129", showAt: 0.06 },
    { d: "DI", label: "20:00 SOPHIE", bg: "#52c7a8", fg: "#0b2920", showAt: 0.20 },
    { d: "MI", label: "18:30 EMMA", bg: "#b5db48", fg: "#1e2908", showAt: 0.34 },
    { d: "DO", label: "19:30 MIA", bg: "#f2c14e", fg: "#2b1e06", showAt: 0.48 },
    { d: "FR", label: "19:00 LAURA", bg: "#f08b49", fg: "#2b1206", showAt: 0.62 },
    { d: "SA", label: "20:00 CLARA", bg: "#e86b99", fg: "#2b0a18", showAt: 0.76 },
    { d: "SO", label: "", bg: "", fg: "", showAt: 9 },
  ];

  const startY = 176;
  const rowH = 112;
  days.forEach((row, i) => {
    const y = startY + i * rowH;
    // Subtle divider line
    ctx.strokeStyle = "#dcd8cc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(34, y + rowH - 12);
    ctx.lineTo(w - 34, y + rowH - 12);
    ctx.stroke();

    // Day code
    ctx.fillStyle = "#525866";
    ctx.font = "800 34px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(row.d, 42, y + 44);

    if (row.label && p >= row.showAt) {
      const pop = Math.min(1, (p - row.showAt) / 0.14);
      const scale = 0.84 + 0.16 * pop;
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.translate(w * 0.58, y + 44);
      ctx.scale(scale, scale);
      roundRect(ctx, -220, -36, 440, 74, 18);
      ctx.fillStyle = row.bg;
      ctx.fill();
      ctx.strokeStyle = "#1b1d26";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = row.fg;
      ctx.font = "900 36px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(row.label, 0, 3);
      ctx.restore();
    }
  });
}

/**
 * 5. Smartphone Double-Booked Friday Conflict UI (Shot #08):
 * "FREITAG / 19:00" with conflicting bright cards "ANJA" & "VERA"!
 */
export function drawPhoneConflictTex(ctx: CanvasRenderingContext2D, w: number, h: number, p: number) {
  ctx.fillStyle = "#f7f5ee";
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = "#0e5a61";
  ctx.fillRect(0, 0, w, 150);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FREITAG", w / 2, 82);

  // Time stamp
  ctx.fillStyle = "#18202c";
  ctx.font = "900 76px system-ui, -apple-system, sans-serif";
  ctx.fillText("19:00", w / 2, 245);

  const pulse = 1 + 0.025 * Math.sin(p * Math.PI * 6);

  // Card 1: LAURA (Amber-Gold)
  ctx.save();
  ctx.translate(w / 2, 415);
  ctx.scale(pulse, pulse);
  roundRect(ctx, -230, -68, 460, 136, 26);
  ctx.fillStyle = "#e6b325";
  ctx.fill();
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#1a1408";
  ctx.font = "900 64px system-ui, -apple-system, sans-serif";
  ctx.fillText("LAURA", 0, 5);
  ctx.restore();

  // Card 2: CLARA (Crimson-Magenta)
  ctx.save();
  ctx.translate(w / 2, 600);
  ctx.scale(pulse, pulse);
  roundRect(ctx, -230, -68, 460, 136, 26);
  ctx.fillStyle = "#c92a5d";
  ctx.fill();
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 64px system-ui, -apple-system, sans-serif";
  ctx.fillText("CLARA", 0, 5);
  ctx.restore();

  // Subtle red conflict pill below
  roundRect(ctx, 110, 740, w - 220, 68, 34);
  ctx.fillStyle = "#ffe2e6";
  ctx.fill();
  ctx.strokeStyle = "#d92644";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#b81432";
  ctx.font = "900 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("⚠ DOPPELTERMIN!", w / 2, 776);
}

/**
 * 6. Retro Space-Shooter Computer Screen (Shot #12):
 * Animated live starfield, alien invaders, player ship & laser bolts!
 */
export function drawArcadeScreenTex(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = "#080d24";
  ctx.fillRect(0, 0, w, h);

  // Starfield
  ctx.fillStyle = "#cde4ff";
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197 + 41) % w);
    const sy = ((i * 113 + Math.floor(t * 70)) % h);
    const sz = i % 3 === 0 ? 5 : 3;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Score HUD
  ctx.fillStyle = "#ffd94a";
  ctx.font = "900 30px monospace";
  ctx.textAlign = "left";
  ctx.fillText(`PUNKTE ${83240 + Math.floor(t * 120)}`, 24, 42);

  // Enemy wave
  const wob = Math.sin(t * 4.5) * 28;
  for (let i = 0; i < 5; i++) {
    const ex = 110 + i * 105 + wob;
    const ey = 120 + (i % 2) * 34;
    ctx.fillStyle = i % 2 === 0 ? "#ff5277" : "#4ee3c1";
    ctx.fillRect(ex - 22, ey - 14, 44, 24);
    ctx.fillRect(ex - 14, ey - 22, 28, 10);
    ctx.fillStyle = "#080d24";
    ctx.fillRect(ex - 11, ey - 6, 7, 7);
    ctx.fillRect(ex + 4, ey - 6, 7, 7);
  }

  // Player ship + glowing cyan laser
  const px = w / 2 + Math.sin(t * 3.8) * 110;
  const py = h - 74;
  ctx.fillStyle = "#38f5ff";
  ctx.beginPath();
  ctx.moveTo(px, py - 28);
  ctx.lineTo(px + 28, py + 18);
  ctx.lineTo(px - 28, py + 18);
  ctx.closePath();
  ctx.fill();

  // Animated laser bolts
  const ly = h - 110 - ((t * 480) % 240);
  ctx.fillStyle = "#fff176";
  ctx.fillRect(px - 4, ly, 8, 28);
  ctx.fillRect(px - 4, ((ly + 120) % (h - 140)) + 80, 8, 24);
}

/**
 * 7. Kitchen Digital Production Display (Shot #14 & Shot #26):
 * mode "s14": "PORTIONEN PRO TAG: 200" + "BEWOHNER: 100" (revealed at p > 0.55)
 * mode "s26": "PORTIONEN PRO TAG: 200" + bold glowing "100 + 100"!
 */
export function drawKitchenBoardTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "s14" | "s26",
  p: number
) {
  ctx.fillStyle = "#171412";
  ctx.fillRect(0, 0, w, h);

  // Brass-amber glowing bezel
  ctx.strokeStyle = "#947842";
  ctx.lineWidth = 14;
  roundRect(ctx, 14, 14, w - 28, h - 28, 24);
  ctx.stroke();

  // Title
  ctx.fillStyle = "#f2e7cf";
  ctx.font = "900 44px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KÜCHE", w / 2, 82);

  // Top panel (200)
  roundRect(ctx, 48, 134, w - 96, 300, 20);
  ctx.fillStyle = "#241d16";
  ctx.fill();
  ctx.strokeStyle = "#4d3c28";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#d9c8a9";
  ctx.font = "800 32px system-ui, -apple-system, sans-serif";
  ctx.fillText("PORTIONEN PRO TAG", w / 2, 198);

  ctx.save();
  ctx.shadowColor = "#f5b841";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 148px system-ui, -apple-system, sans-serif";
  ctx.fillText("200", w / 2, 326);
  ctx.restore();

  // Bottom panel
  roundRect(ctx, 48, 474, w - 96, 330, 20);
  ctx.fillStyle = "#211c17";
  ctx.fill();
  ctx.strokeStyle = "#4d3c28";
  ctx.lineWidth = 4;
  ctx.stroke();

  if (mode === "s14") {
    ctx.fillStyle = "#d9c8a9";
    ctx.font = "800 34px system-ui, -apple-system, sans-serif";
    ctx.fillText("BEWOHNER", w / 2, 540);

    if (p >= 0.56) {
      const a = Math.min(1, (p - 0.56) / 0.14);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.shadowColor = "#34d399";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#7cf2c8";
      ctx.font = "900 148px system-ui, -apple-system, sans-serif";
      ctx.fillText("100", w / 2, 682);
      ctx.restore();
    }
  } else {
    // Shot #26: "100 + 100" bold glowing reveal + "KANTINE / FÖRDERBAND" sub-labels at p >= 0.50 (matching ORIG #26!)
    ctx.save();
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#fffdf5";
    ctx.font = "900 108px system-ui, -apple-system, sans-serif";
    ctx.fillText("100 + 100", w / 2, 590);
    ctx.restore();

    if (p >= 0.50) {
      const a = Math.min(1, (p - 0.50) / 0.16);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#f2d68a";
      ctx.font = "800 32px system-ui, -apple-system, sans-serif";
      ctx.fillText("KANTINE", w / 2, 690);
      ctx.fillStyle = "#7cf2c8";
      ctx.font = "800 32px system-ui, -apple-system, sans-serif";
      ctx.fillText("FÖRDERBAND", w / 2, 742);
      ctx.restore();
    }
  }
}

/**
 * 8. Lounge Whiteboard: "DATE-PLAN" (Shots #16, #17, #18, #20).
 * 7 columns (MO DI MI DO FR SA SO) packed 100% solid with colorful date sticky-cards!
 */
export function drawDatePlanBoardTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f4f2eb";
  ctx.fillRect(0, 0, w, h);

  // Subtle metallic frame inset
  ctx.strokeStyle = "#464d54";
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  // Title
  ctx.fillStyle = "#1a1d24";
  ctx.font = "900 64px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DATE-PLAN", w / 2, 86);

  const cols = ["MO", "DI", "MI", "DO", "FR", "SA", "SO"];
  const palette = ["#f2b84b", "#e8788a", "#5ec2d9", "#7fd470", "#b884e3", "#f08b54", "#6b9cf2"];
  const marginX = 52;
  const gridW = w - marginX * 2;
  const colW = gridW / 7;

  cols.forEach((c, ci) => {
    const cx = marginX + ci * colW + colW / 2;
    ctx.fillStyle = "#525866";
    ctx.font = "800 30px system-ui, -apple-system, sans-serif";
    ctx.fillText(c, cx, 152);

    for (let ri = 0; ri < 5; ri++) {
      const x = marginX + ci * colW + 8;
      const y = 184 + ri * 98;
      const cw = colW - 16;
      const ch = 82;
      const color = palette[(ci * 3 + ri * 2) % palette.length];

      roundRect(ctx, x, y, cw, ch, 10);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "rgba(25,20,35,0.28)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tiny simulated handwritten name bars on each sticky card
      ctx.fillStyle = "rgba(20,22,30,0.45)";
      ctx.fillRect(x + 12, y + 22, cw - 24, 9);
      ctx.fillStyle = "rgba(20,22,30,0.28)";
      ctx.fillRect(x + 12, y + 44, (cw - 24) * 0.68, 8);
    }
  });
}

/**
 * 9. Doctor's Genetics Family Tree Chart (Shots #22, #23, #24).
 * Animates progressively in Shot #23:
 *   p < 0.48: Single blue male top node -> 3 red female nodes (... 99) -> grey child nodes
 *   p >= 0.48: Golden father-to-all-children connecting lines illuminate
 *   p >= 0.68: Bold amber warning box "GEMEINSAMER VATER" pops in!
 */
export function drawGeneticsChartTex(ctx: CanvasRenderingContext2D, w: number, h: number, p: number) {
  ctx.fillStyle = "#f7f6f0";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#3a4547";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  const cx = w / 2;
  const dadY = 148;
  const momY = 340;
  const kidY = 515;
  const momXs = [cx - 210, cx - 50, cx + 110];

  const showGold = p >= 0.48;
  const showBanner = p >= 0.68;

  // Lines: Dad -> Moms (and golden highlight lines directly to kids!)
  momXs.forEach((mx) => {
    ctx.strokeStyle = showGold ? "#e89c17" : "#6c7682";
    ctx.lineWidth = showGold ? 9 : 6;
    ctx.beginPath();
    ctx.moveTo(cx, dadY + 34);
    ctx.lineTo(mx, momY - 30);
    ctx.stroke();

    // Mom -> Child line
    ctx.strokeStyle = showGold ? "#e89c17" : "#808b96";
    ctx.lineWidth = showGold ? 9 : 6;
    ctx.beginPath();
    ctx.moveTo(mx, momY + 30);
    ctx.lineTo(mx, kidY - 26);
    ctx.stroke();
  });

  // Top Blue Male Node (♂)
  ctx.beginPath();
  ctx.arc(cx, dadY, 44, 0, Math.PI * 2);
  ctx.fillStyle = "#2b9db8";
  ctx.fill();
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♂", cx, dadY + 2);

  // Female Nodes (♀ ... 99)
  momXs.forEach((mx) => {
    ctx.beginPath();
    ctx.arc(mx, momY, 34, 0, Math.PI * 2);
    ctx.fillStyle = "#e06d7d";
    ctx.fill();
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px system-ui, sans-serif";
    ctx.fillText("♀", mx, momY + 2);
  });

  // "... 99" right side indicator
  ctx.fillStyle = "#c94258";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText("… 99", cx + 240, momY + 4);

  // Child Nodes
  momXs.forEach((mx) => {
    ctx.beginPath();
    ctx.arc(mx, kidY, 26, 0, Math.PI * 2);
    ctx.fillStyle = showGold ? "#ffd56b" : "#cbd2d9";
    ctx.fill();
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 6;
    ctx.stroke();
  });

  // Connecting sibling arc when golden highlight activates
  if (showGold) {
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(momXs[0], kidY + 44);
    ctx.lineTo(momXs[2], kidY + 44);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Amber Warning Box: "GEMEINSAMER VATER" (positioned cleanly above bottom subtitle safe zone!)
  if (showBanner) {
    const a = Math.min(1, (p - 0.68) / 0.14);
    ctx.save();
    ctx.globalAlpha = a;
    roundRect(ctx, 64, 578, w - 128, 108, 18);
    ctx.fillStyle = "#f2b830";
    ctx.fill();
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#1a1308";
    ctx.font = "900 44px system-ui, -apple-system, sans-serif";
    ctx.fillText("GEMEINSAMER VATER", cx, 634);
    ctx.restore();
  }
}

/**
 * 10. Yellow/Black Hazard Bulkhead Sign "68" (Shots #30, #31, #38–#42).
 */
export function drawDoor68PlacardTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#d4a11e";
  ctx.fillRect(0, 0, w, h);

  // Diagonal black hazard stripes along bottom band
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, h - 54, w, 54);
  ctx.clip();
  ctx.fillStyle = "#1a1916";
  for (let x = -80; x < w + 80; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + 28, h);
    ctx.lineTo(x + 68, h - 54);
    ctx.lineTo(x + 40, h - 54);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rivets & frame
  ctx.strokeStyle = "#262118";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Giant bold "68"
  ctx.fillStyle = "#141414";
  ctx.font = "900 184px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("68", w / 2, h / 2 - 22);
}

/**
 * 11. Vault 68 Residents LED Wall Board (Shot #34):
 * "BEWOHNER BUNKER 68" / "MÄNNER: 99" / "FRAUEN: 1"
 */
export function drawVault68BoardTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#101228";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#5b4c82";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = "#201e42";
  ctx.fillRect(16, 16, w - 32, 68);
  ctx.fillStyle = "#c8c2f0";
  ctx.font = "900 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BEWOHNER BUNKER 68", w / 2, 50);

  // MÄNNER: 99
  roundRect(ctx, 36, 108, w - 72, 122, 14);
  ctx.fillStyle = "#141c3d";
  ctx.fill();
  ctx.strokeStyle = "#3f65c4";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = "#60a5fa";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#dbeafe";
  ctx.font = "900 66px system-ui, -apple-system, sans-serif";
  ctx.fillText("MÄNNER: 99", w / 2, 170);
  ctx.restore();

  // FRAUEN: 1
  roundRect(ctx, 36, 252, w - 72, 118, 14);
  ctx.fillStyle = "#211530";
  ctx.fill();
  ctx.strokeStyle = "#8a569e";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#f2c6de";
  ctx.font = "900 58px system-ui, -apple-system, sans-serif";
  ctx.fillText("FRAUEN: 1", w / 2, 312);
}

/**
 * 12. Intercom Brushed-Steel Speaker Grid & Label Texture (Shot #32).
 */
export function drawIntercomPlateTex(ctx: CanvasRenderingContext2D, w: number, h: number, pressed: boolean) {
  // Brushed metallic gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#bfc6cf");
  grad.addColorStop(0.5, "#9ea7b2");
  grad.addColorStop(1, "#848e9a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#262b33";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Perforated speaker grille (8x5 holes)
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 8; c++) {
      const gx = 96 + c * 46;
      const gy = 82 + r * 36;
      ctx.beginPath();
      ctx.arc(gx, gy, 10, 0, Math.PI * 2);
      ctx.fillStyle = "#1b2026";
      ctx.fill();
    }
  }

  // Status LED top-right
  ctx.beginPath();
  ctx.arc(w - 64, 82, 14, 0, Math.PI * 2);
  ctx.fillStyle = pressed ? "#22c55e" : "#8a2222";
  ctx.fill();
  ctx.strokeStyle = "#1b2026";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Corner hex bolts
  const bolts = [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]];
  bolts.forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#5c6470";
    ctx.fill();
    ctx.strokeStyle = "#1f242b";
    ctx.lineWidth = 4;
    ctx.stroke();
  });
}

/**
 * 13. Airlock Control Box Front Plate ("SCHLEUSE" / "ÖFFNEN", Shot #36).
 */
export function drawAirlockBoxTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#111a26";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#324459";
  ctx.lineWidth = 14;
  roundRect(ctx, 10, 10, w - 20, h - 20, 22);
  ctx.stroke();

  ctx.fillStyle = "#e8f0fa";
  ctx.font = "900 58px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SCHLEUSE", w / 2, 110);

  // Lower engraved plate "ÖFFNEN"
  roundRect(ctx, 88, h - 148, w - 176, 92, 14);
  ctx.fillStyle = "#0b111a";
  ctx.fill();
  ctx.strokeStyle = "#485d78";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px system-ui, -apple-system, sans-serif";
  ctx.fillText("ÖFFNEN", w / 2, h - 100);
}

/**
 * 14. Comic Sunday Thought Bubble ("SO", Shot #21).
 */
export function drawSundayBubbleTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);

  // Fluffy cloud silhouette
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 12;
  const puffs = [
    [w * 0.32, h * 0.44, 90],
    [w * 0.50, h * 0.34, 105],
    [w * 0.68, h * 0.44, 88],
    [w * 0.62, h * 0.60, 82],
    [w * 0.38, h * 0.60, 82],
  ];
  ctx.beginPath();
  puffs.forEach(([x, y, r]) => {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  });
  ctx.stroke();
  ctx.fill();

  // Small trailing thought bubbles bottom-left
  ctx.beginPath();
  ctx.arc(w * 0.20, h * 0.78, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.12, h * 0.88, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mini tear-off calendar icon inside cloud ("SO")
  roundRect(ctx, w * 0.33, h * 0.28, w * 0.34, h * 0.40, 18);
  ctx.fillStyle = "#f8f8f5";
  ctx.fill();
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 8;
  ctx.stroke();

  // Green header strip on calendar
  ctx.fillStyle = "#22a86b";
  roundRect(ctx, w * 0.33, h * 0.28, w * 0.34, h * 0.13, 14);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SO", w * 0.50, h * 0.35);

  ctx.fillStyle = "#1d1126";
  ctx.font = "900 72px system-ui, sans-serif";
  ctx.fillText("FREI", w * 0.50, h * 0.55);
}

/**
 * 15. Checkerboard Bunker Floor Texture (procedural crisp graphic-novel tile grid).
 */
export function makeCheckerFloorTex(c1: string, c2: string, repeatX = 8, repeatY = 8): THREE.CanvasTexture {
  const { canvas, ctx, tex } = makeScreenTex(256, 256);
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = c2;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);
  ctx.strokeRect(128, 0, 128, 128);
  ctx.strokeRect(0, 128, 128, 128);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * 17. Signature Black-Circle Rig Paw gripping Smartphone (Shots #06 & #08).
 * Matches our character rig's exact round dark-ink hand (#1d1126) — ZERO wrist, ZERO fingers!
 */
export function drawPhoneHandTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);

  // Clean round black-ink character paw hugging lower-right bezel edge (no wrist, no skin fingers!)
  ctx.fillStyle = "#1d1126";
  ctx.beginPath();
  ctx.arc(w * 0.34, h * 0.66, w * 0.17, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rim highlight matching our 3D character rig's dark-plum ink paw
  ctx.strokeStyle = "#3a2b4a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(w * 0.34, h * 0.66, w * 0.145, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();
}

/**
 * 18. Signature Black-Circle Rig Paw pressing Red Airlock Button (Shot #36).
 * Clean black-ink circle hand (#1d1126) at end of Vault-69 teal sleeve — ZERO skin hand, ZERO wrist, ZERO fingers!
 */
export function drawPointHandTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Clean Vault-69 teal stick/sleeve arm entering from bottom-right
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 62;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.24);
  ctx.lineTo(w * 0.98, h * 0.98);
  ctx.stroke();

  ctx.strokeStyle = "#14858b";
  ctx.lineWidth = 36;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.24);
  ctx.lineTo(w * 0.98, h * 0.98);
  ctx.stroke();

  // Exact signature black-ink circle hand (#1d1126) pressing the button — zero wrist, zero fingers!
  ctx.fillStyle = "#1d1126";
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.22, w * 0.115, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top-left rim sheen on the dark-ink circle hand
  ctx.strokeStyle = "#3a2b4a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.22, w * 0.092, -Math.PI * 0.9, -Math.PI * 0.2);
  ctx.stroke();
}

/**
 * 16. Glazed Commercial Kitchen Subway Tile Texture.
 */
export function makeKitchenTileTex(repeatX = 6, repeatY = 4): THREE.CanvasTexture {
  const { ctx, tex } = makeScreenTex(256, 256);
  ctx.fillStyle = "#cdc8bc";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#8a857a";
  ctx.lineWidth = 5;
  const rows = 4;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#d4cfc2" : "#cbc5b8";
      ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
      ctx.strokeRect(c * cw, r * rh, cw, rh);
    }
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}
