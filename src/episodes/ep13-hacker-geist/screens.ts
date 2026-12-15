import * as THREE from "three";
import timelineData from "../../../episodes/ep13-hacker-geist/voice/timeline.json";

export const B13 = {
  ...timelineData,
  total_frames: Math.ceil(timelineData.total_dur * 30),
} as const;

export type ShotKey13 =
  | "s01" | "s02" | "s03" | "s04" | "s05" | "s06" | "s07" | "s08" | "s09" | "s10"
  | "s11" | "s12" | "s13" | "s14" | "s15" | "s16" | "s17"
  | "s18" | "s19" | "s20" | "s21" | "s22" | "s23" | "s24" | "s25" | "s26" | "s27" | "s28" | "s29" | "s30"
  | "s31" | "s32" | "s33" | "s34" | "s35" | "s36" | "s37" | "s38" | "s39" | "s40"
  | "s41" | "s42" | "s43" | "s44" | "s45" | "s46" | "s47"
  | "s48" | "s49" | "s50" | "s51" | "s52" | "s53" | "s54" | "s55" | "s56" | "s57" | "s58" | "s59" | "s60" | "s61" | "s62";

export const SHOT_ORDER_13: ShotKey13[] = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10",
  "s11", "s12", "s13", "s14", "s15", "s16", "s17",
  "s18", "s19", "s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28", "s29", "s30",
  "s31", "s32", "s33", "s34", "s35", "s36", "s37", "s38", "s39", "s40",
  "s41", "s42", "s43", "s44", "s45", "s46", "s47",
  "s48", "s49", "s50", "s51", "s52", "s53", "s54", "s55", "s56", "s57", "s58", "s59", "s60", "s61", "s62",
];

export function shotWindow13(shot: ShotKey13): [number, number] {
  const idx = SHOT_ORDER_13.indexOf(shot);
  const start = B13[shot];
  const end = idx + 1 < SHOT_ORDER_13.length ? B13[SHOT_ORDER_13[idx + 1]] : B13.total_dur;
  return [start, end];
}

export function activeShot13(t: number): ShotKey13 {
  for (let i = SHOT_ORDER_13.length - 1; i >= 0; i--) {
    const k = SHOT_ORDER_13[i];
    if (t >= B13[k] - 1e-4) return k;
  }
  return "s01";
}

export function shotProgress13(t: number, shot: ShotKey13): number {
  const [s0, s1] = shotWindow13(shot);
  return Math.max(0, Math.min(1, (t - s0) / Math.max(0.001, s1 - s0)));
}

export type CanvasTexBundle = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
};

export function makeScreenTex(w: number, h: number): CanvasTexBundle {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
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

/** Draw the iconic cute-yet-eerie white Ghost emblem ("GEIST") matching ref shots #04, #24, #27, #32, #47! */
export function drawGhostIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill = "#f8fbff",
  eyeColor = "#0a1433"
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = size * 0.78;
  const h = size;
  const topY = -h * 0.5;
  const botY = h * 0.48;

  ctx.beginPath();
  ctx.arc(0, topY + w * 0.5, w * 0.5, Math.PI, 0, false);
  ctx.lineTo(w * 0.5, botY);
  // 3 soft ghost scallops along bottom
  const sw = w / 3;
  ctx.quadraticCurveTo(w * 0.5 - sw * 0.5, botY - size * 0.16, w * 0.5 - sw, botY);
  ctx.quadraticCurveTo(0, botY - size * 0.16, -w * 0.5 + sw, botY);
  ctx.quadraticCurveTo(-w * 0.5 + sw * 0.5, botY - size * 0.16, -w * 0.5, botY);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();

  // Two oval cyber eyes
  ctx.fillStyle = eyeColor;
  const ex = w * 0.19;
  const ey = topY + w * 0.52;
  ctx.beginPath();
  ctx.ellipse(-ex, ey, size * 0.068, size * 0.095, 0, 0, Math.PI * 2);
  ctx.ellipse(ex, ey, size * 0.068, size * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Helper to draw Lukas's iconic stylized portrait inside FBI ID Badge & Corkboard Photo! */
export function drawLukasPortrait(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  smug = false
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Cool pale photo backdrop
  ctx.fillStyle = "#dce6f5";
  ctx.fillRect(x, y, w, h);

  const cx = x + w * 0.5;
  const cy = y + h * 0.54;
  const r = Math.min(w, h) * 0.34;

  // Yellow ochre zip-hoodie shoulders
  ctx.fillStyle = "#e2a21e";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = Math.max(3, r * 0.10);
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 1.06, r * 1.42, r * 1.05, 0, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Dark hood collar & white strings
  ctx.fillStyle = "#1b2236";
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.85, r * 0.62, r * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2f6ff";
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.20, y + h * 0.86);
  ctx.lineTo(cx - r * 0.20, y + h * 0.99);
  ctx.moveTo(cx + r * 0.20, y + h * 0.86);
  ctx.lineTo(cx + r * 0.20, y + h * 0.99);
  ctx.stroke();

  // Head oval
  ctx.fillStyle = "#f6cfb0";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = Math.max(3, r * 0.10);
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spiky crown hair
  ctx.fillStyle = "#2d1d15";
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.02, cy - r * 0.15);
  ctx.lineTo(cx - r * 0.88, cy - r * 0.85);
  ctx.lineTo(cx - r * 0.45, cy - r * 0.68);
  ctx.lineTo(cx - r * 0.20, cy - r * 1.08);
  ctx.lineTo(cx + r * 0.12, cy - r * 0.72);
  ctx.lineTo(cx + r * 0.52, cy - r * 1.05);
  ctx.lineTo(cx + r * 0.88, cy - r * 0.62);
  ctx.lineTo(cx + r * 1.02, cy - r * 0.15);
  ctx.quadraticCurveTo(cx, cy - r * 0.34, cx - r * 1.02, cy - r * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes & brows
  ctx.fillStyle = "#1d1126";
  ctx.beginPath();
  ctx.arc(cx - r * 0.30, cy - r * 0.02, r * 0.11, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.30, cy - r * 0.02, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  // Heavy brows
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = Math.max(3, r * 0.11);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.50, cy - r * 0.16);
  ctx.lineTo(cx - r * 0.12, cy - r * 0.12);
  ctx.moveTo(cx + r * 0.12, cy - r * 0.12);
  ctx.lineTo(cx + r * 0.50, cy - r * 0.16);
  ctx.stroke();

  // Mouth
  ctx.lineWidth = Math.max(2.5, r * 0.08);
  ctx.beginPath();
  if (smug) {
    ctx.moveTo(cx - r * 0.20, cy + r * 0.34);
    ctx.quadraticCurveTo(cx + r * 0.05, cy + r * 0.44, cx + r * 0.24, cy + r * 0.28);
  } else {
    ctx.moveTo(cx - r * 0.18, cy + r * 0.34);
    ctx.lineTo(cx + r * 0.18, cy + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// ACT 1 MACRO & DIEGETIC SCREENS (Shots #01–#17)
// ============================================================================

/** Shot #02: Wide table canvas holding BOTH "10 JAHRE HAFT" (left) and "GEIST · GESUCHT" (right). */
export function drawWantedTableCards(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  // Warm interrogation tabletop backdrop
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.08, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, "#f2e5cb");
  bg.addColorStop(0.58, "#d4c3a4");
  bg.addColorStop(1, "#7b6d58");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // ---- LEFT CARD: 10 JAHRE HAFT ----
  const lw = W * 0.37;
  const lh = H * 0.62;
  const lx = W * 0.08;
  const ly = H * 0.22;
  ctx.save();
  ctx.shadowColor = "rgba(18,14,10,0.34)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#faf3e3";
  ctx.fillRect(lx, ly, lw, lh);
  ctx.restore();

  // Prison window box
  const bx = lx + lw * 0.12;
  const by = ly + lh * 0.08;
  const bw = lw * 0.76;
  const bh = lh * 0.47;
  ctx.fillStyle = "#e6dcc8";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#3b352c";
  ctx.lineWidth = 10;
  ctx.strokeRect(bx, by, bw, bh);
  // Vertical prison bars
  ctx.fillStyle = "#2b2a33";
  const barCount = 7;
  for (let i = 1; i <= barCount; i++) {
    const px = bx + (bw / (barCount + 1)) * i - 7;
    ctx.fillRect(px, by, 14, bh);
  }
  // Horizontal crossbar
  ctx.fillRect(bx, by + bh * 0.44, bw, 16);

  // Bold red "10 JAHRE" + dark "HAFT"
  ctx.fillStyle = "#c92a2a";
  ctx.font = "900 104px 'Arial Black', Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("10 JAHRE", lx + lw * 0.5, ly + lh * 0.75);
  ctx.fillStyle = "#2b2824";
  ctx.font = "900 66px 'Arial Black', sans-serif";
  ctx.fillText("GEFÄNGNIS", lx + lw * 0.5, ly + lh * 0.89);

  // ---- RIGHT CARD: GEIST · GESUCHT ----
  const rx = W * 0.55;
  const ry = H * 0.22;
  ctx.save();
  ctx.shadowColor = "rgba(18,14,10,0.38)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#fbf5e8";
  ctx.fillRect(rx, ry, lw, lh);
  ctx.restore();

  // Dark portrait frame with hacker silhouette + red "?"
  const fx = rx + lw * 0.11;
  const fy = ry + lh * 0.08;
  const fw = lw * 0.78;
  const fh = lh * 0.49;
  ctx.fillStyle = "#080d1e";
  ctx.fillRect(fx, fy, fw, fh);
  // Mysterious navy silhouette head & shoulders
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();
  ctx.fillStyle = "#162954";
  ctx.beginPath();
  ctx.arc(fx + fw * 0.5, fy + fh * 0.42, fw * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + fw * 0.5, fy + fh * 1.02, fw * 0.44, fh * 0.40, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // Glowing red "?"
  ctx.save();
  ctx.fillStyle = "#e62e2e";
  ctx.shadowColor = "rgba(255,40,40,0.65)";
  ctx.shadowBlur = 18;
  ctx.font = "900 185px 'Arial Black', Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("?", fx + fw * 0.5, fy + fh * 0.62);
  ctx.restore();

  // Bold red "GEIST" + dark "GESUCHT"
  ctx.fillStyle = "#c92a2a";
  ctx.font = "900 124px 'Arial Black', Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST", rx + lw * 0.5, ry + lh * 0.76);
  ctx.fillStyle = "#2b2824";
  ctx.font = "900 64px 'Arial Black', sans-serif";
  ctx.fillText("GESUCHT", rx + lw * 0.5, ry + lh * 0.90);

  bundle.tex.needsUpdate = true;
}

/** Shot #01 tiny red "?" file sitting on the interrogation table. */
export function drawTableRedQuestionFile(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#f4ecdc";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0a1228";
  ctx.fillRect(W * 0.14, H * 0.12, W * 0.72, H * 0.50);
  ctx.fillStyle = "#e62e2e";
  ctx.font = "900 140px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("?", W * 0.5, H * 0.48);
  ctx.fillStyle = "#c92a2a";
  ctx.font = "900 68px 'Arial Black', sans-serif";
  ctx.fillText("GEIST", W * 0.5, H * 0.80);
  bundle.tex.needsUpdate = true;
}

/** Shot #03 translucent Ghost hologram overlay over Lukas's face. */
export function drawGhostOverlayTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGhostIcon(ctx, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.72, "rgba(245,250,255,0.88)", "rgba(18,32,68,0.82)");
  bundle.tex.needsUpdate = true;
}

/** Shot #04: Tall cyber dark-blue screen with glowing white Ghost icon "GEIST · im Netz". */
export function drawGhostBillboardTex(bundle: CanvasTexBundle, t: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#05102b");
  g.addColorStop(0.55, "#091b47");
  g.addColorStop(1, "#040b20");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle scanlines
  ctx.fillStyle = "rgba(80,170,255,0.05)";
  for (let y = 0; y < H; y += 14) {
    ctx.fillRect(0, y, W, 3);
  }

  // Cyan outer frame
  ctx.strokeStyle = "#2d77d4";
  ctx.lineWidth = 10;
  roundRect(ctx, 26, 26, W - 52, H - 52, 28);
  ctx.stroke();

  // Pulsing glow behind ghost
  const pulse = 0.86 + 0.14 * Math.sin(t * 6.0);
  const rad = ctx.createRadialGradient(W * 0.5, H * 0.42, 20, W * 0.5, H * 0.42, W * 0.42);
  rad.addColorStop(0, `rgba(120,220,255,${0.32 * pulse})`);
  rad.addColorStop(1, "rgba(10,25,65,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  drawGhostIcon(ctx, W * 0.5, H * 0.41, W * 0.44, "#f9fbff", "#07122e");

  // "GEIST" cyan glowing title
  ctx.save();
  ctx.fillStyle = "#66e8ff";
  ctx.shadowColor = "rgba(80,225,255,0.72)";
  ctx.shadowBlur = 22;
  ctx.font = "900 124px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST", W * 0.5, H * 0.72);
  ctx.restore();

  ctx.fillStyle = "#b8d7f5";
  ctx.font = "700 44px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("im Netz", W * 0.5, H * 0.80);

  bundle.tex.needsUpdate = true;
}

/** Shots #05, #06, #07: Cyber Hack HUD screens (BANK / BÖRSE / SERVER). */
export function drawCyberHackScreen(
  bundle: CanvasTexBundle,
  mode: "bank" | "stock" | "gov",
  p: number
) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#05102b");
  g.addColorStop(0.5, "#081940");
  g.addColorStop(1, "#040c24");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal tech grid
  ctx.strokeStyle = "rgba(100,220,255,0.06)";
  ctx.lineWidth = 2;
  for (let y = 80; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Rounded glowing cyan icon card
  const cx = W * 0.5;
  const boxW = W * 0.74;
  const boxH = W * 0.56;
  const bx = (W - boxW) * 0.5;
  const by = H * 0.21;
  ctx.strokeStyle = "#66d9f0";
  ctx.lineWidth = 10;
  roundRect(ctx, bx, by, boxW, boxH, 42);
  ctx.stroke();
  ctx.fillStyle = "rgba(32,120,180,0.14)";
  ctx.fill();

  ctx.fillStyle = "#7be8f7";
  ctx.strokeStyle = "#7be8f7";
  if (mode === "bank" || mode === "gov") {
    // Bank / Capitol classical building icon
    const icx = cx;
    const icy = by + boxH * 0.52;
    const iw = boxW * 0.54;
    // Pediment roof triangle
    ctx.beginPath();
    ctx.moveTo(icx, icy - boxH * 0.30);
    ctx.lineTo(icx - iw * 0.54, icy - boxH * 0.08);
    ctx.lineTo(icx + iw * 0.54, icy - boxH * 0.08);
    ctx.closePath();
    ctx.fill();
    // Columns
    const cols = mode === "bank" ? 4 : 5;
    for (let i = 0; i < cols; i++) {
      const rx = icx - iw * 0.40 + (iw * 0.80 * i) / (cols - 1) - 16;
      ctx.fillRect(rx, icy - boxH * 0.02, 32, boxH * 0.25);
    }
    // Base steps
    ctx.fillRect(icx - iw * 0.54, icy + boxH * 0.24, iw * 1.08, 24);
  } else {
    // Stock exchange rising chart arrow
    const gx0 = bx + boxW * 0.16;
    const gy0 = by + boxH * 0.78;
    const gw = boxW * 0.68;
    const gh = boxH * 0.56;
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Axes
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - gh);
    ctx.lineTo(gx0, gy0);
    ctx.lineTo(gx0 + gw, gy0);
    ctx.stroke();
    // Rising zig-zag line animated by p
    const drawP = Math.min(1, p * 1.35 + 0.15);
    ctx.strokeStyle = "#92f2ff";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(gx0 + gw * 0.08, gy0 - gh * 0.16);
    if (drawP > 0.2) ctx.lineTo(gx0 + gw * 0.35, gy0 - gh * 0.54);
    if (drawP > 0.5) ctx.lineTo(gx0 + gw * 0.56, gy0 - gh * 0.36);
    if (drawP > 0.7) ctx.lineTo(gx0 + gw * 0.88, gy0 - gh * 0.88);
    ctx.stroke();
    // Arrowhead
    if (drawP > 0.72) {
      const ax = gx0 + gw * 0.88;
      const ay = gy0 - gh * 0.88;
      ctx.beginPath();
      ctx.moveTo(ax - 34, ay + 4);
      ctx.lineTo(ax, ay);
      ctx.lineTo(ax - 6, ay + 36);
      ctx.stroke();
    }
  }

  // Labels
  const title = mode === "bank" ? "BANK" : mode === "stock" ? "BÖRSE" : "SERVER";
  const sub = mode === "bank" ? "DATENTRESOR" : mode === "stock" ? "HANDELSSYSTEM" : "REGIERUNG";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 128px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, cx, H * 0.63);
  ctx.fillStyle = "#9cd2f0";
  ctx.font = "700 44px Arial, sans-serif";
  ctx.fillText(sub, cx, H * 0.69);

  // Loading progress bar
  const barW = W * 0.70;
  const barH = 34;
  const barX = (W - barW) * 0.5;
  const barY = H * 0.74;
  ctx.fillStyle = "rgba(100,170,220,0.22)";
  roundRect(ctx, barX, barY, barW, barH, 17);
  ctx.fill();
  const fillPct = Math.min(1, Math.max(0.14, p * 1.18));
  ctx.fillStyle = "#76eef7";
  roundRect(ctx, barX, barY, barW * fillPct, barH, 17);
  ctx.fill();

  // Green "ZUGRIFF OFFEN" badge pops in at end of Bank shot (ref #05 END!)
  if (mode === "bank" && p > 0.68) {
    const bw2 = W * 0.76;
    const bh2 = 104;
    const bx2 = (W - bw2) * 0.5;
    const by2 = H * 0.805;
    ctx.save();
    ctx.translate(cx, by2 + bh2 * 0.5);
    ctx.rotate(-0.045);
    ctx.fillStyle = "#0f3d32";
    ctx.strokeStyle = "#32e88b";
    ctx.lineWidth = 8;
    roundRect(ctx, -bw2 * 0.5, -bh2 * 0.5, bw2, bh2, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#4aff9f";
    ctx.font = "900 58px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ZUGRIFF OFFEN", 0, 2);
    ctx.restore();
  }

  bundle.tex.needsUpdate = true;
}

/** Shot #10: PIZZA-EXPRESS delivery webpage with Pepperoni XXL & price glitch 14,99 € -> 0 €! */
export function drawPizzaSiteTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Dark browser top bar (matches ORIG #10 dark top band so top subtitles have zero overlap!)
  ctx.fillStyle = "#08122b";
  ctx.fillRect(0, 0, W, H * 0.21);

  // Warm cream site body below
  ctx.fillStyle = "#fbf5e8";
  ctx.fillRect(0, H * 0.21, W, H * 0.79);

  // Red top header bar below dark chrome
  ctx.fillStyle = "#d93b26";
  ctx.fillRect(0, H * 0.21, W, H * 0.095);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 64px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PIZZA-EXPRESS", W * 0.5, H * 0.273);

  // Illustrated Pepperoni XXL Pizza!
  const pcx = W * 0.5;
  const pcy = H * 0.485;
  const pr = W * 0.285;
  // Crust
  ctx.fillStyle = "#e09d3e";
  ctx.beginPath();
  ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
  ctx.fill();
  // Melted cheese
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(pcx, pcy, pr * 0.87, 0, Math.PI * 2);
  ctx.fill();
  // Slice lines
  ctx.strokeStyle = "#d99429";
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(pcx - Math.cos(a) * pr * 0.86, pcy - Math.sin(a) * pr * 0.86);
    ctx.lineTo(pcx + Math.cos(a) * pr * 0.86, pcy + Math.sin(a) * pr * 0.86);
    ctx.stroke();
  }
  // Pepperoni slices
  const peps: [number, number][] = [
    [-0.38, -0.35], [0.22, -0.42], [0.46, -0.08], [-0.46, 0.12],
    [0.02, 0.04], [-0.18, 0.44], [0.34, 0.36], [0.0, -0.22],
  ];
  ctx.fillStyle = "#c92a2a";
  for (const [dx, dy] of peps) {
    ctx.beginPath();
    ctx.arc(pcx + dx * pr, pcy + dy * pr, pr * 0.115, 0, Math.PI * 2);
    ctx.fill();
  }

  // Product name
  ctx.fillStyle = "#1c1c24";
  ctx.font = "800 62px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Pepperoni XXL", W * 0.5, H * 0.725);

  // Price: glitches from 14,99 € -> 0 € right around p = 0.55!
  const hacked = p > 0.56;
  if (!hacked) {
    ctx.fillStyle = "#1b1d26";
    ctx.font = "900 96px 'Arial Black', sans-serif";
    ctx.fillText("14,99 €", W * 0.5, H * 0.815);
  } else {
    ctx.fillStyle = "#9898a6";
    ctx.font = "800 52px Arial, sans-serif";
    ctx.fillText("14,99 €", W * 0.34, H * 0.805);
    ctx.strokeStyle = "#d92b2b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(W * 0.21, H * 0.793);
    ctx.lineTo(W * 0.47, H * 0.793);
    ctx.stroke();

    ctx.fillStyle = "#16a34a";
    ctx.font = "900 112px 'Arial Black', sans-serif";
    ctx.fillText("0 €", W * 0.65, H * 0.822);
  }

  // Order button at bottom
  ctx.fillStyle = hacked ? "#16a34a" : "#d93b26";
  roundRect(ctx, W * 0.16, H * 0.865, W * 0.68, H * 0.08, 22);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px 'Arial Black', sans-serif";
  ctx.fillText(hacked ? "KOSTENLOS BESTELLT ✓" : "JETZT BESTELLEN", W * 0.5, H * 0.918);

  bundle.tex.needsUpdate = true;
}

/** Shot #12: FBI Order Trace screen — "FBI · BESTELLSUCHE", Lindenstraße 12, pulsing red map pin! */
export function drawFbiTraceTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#f2f3f5";
  ctx.fillRect(0, 0, W, H);

  // Dark FBI blue header
  ctx.fillStyle = "#13295c";
  ctx.fillRect(0, 0, W, H * 0.145);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 56px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FBI · BESTELLSUCHE", W * 0.5, H * 0.092);

  // Order details
  ctx.fillStyle = "#141824";
  ctx.font = "900 58px 'Arial Black', sans-serif";
  ctx.fillText("Pepperoni XXL — 0 €", W * 0.5, H * 0.22);
  ctx.fillStyle = "#626a7a";
  ctx.font = "700 34px Arial, sans-serif";
  ctx.fillText("LIEFERADRESSE:", W * 0.5, H * 0.27);
  ctx.fillStyle = "#141824";
  ctx.font = "900 50px 'Arial Black', sans-serif";
  ctx.fillText("Lindenstraße 12, Whg. 7", W * 0.5, H * 0.325);

  // Crisp City Street Grid Map
  const mx = W * 0.06;
  const my = H * 0.365;
  const mw = W * 0.88;
  const mh = H * 0.56;
  ctx.fillStyle = "#e6e4d8";
  ctx.fillRect(mx, my, mw, mh);

  // Light green park blocks + crisp white avenues
  ctx.fillStyle = "#d9e3cf";
  ctx.fillRect(mx + mw * 0.06, my + mh * 0.08, mw * 0.22, mh * 0.22);
  ctx.fillRect(mx + mw * 0.72, my + mh * 0.68, mw * 0.22, mh * 0.22);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 22;
  for (let i = 1; i <= 4; i++) {
    const gx = mx + (mw * i) / 5;
    ctx.beginPath();
    ctx.moveTo(gx, my);
    ctx.lineTo(gx, my + mh);
    ctx.stroke();
    const gy = my + (mh * i) / 5;
    ctx.beginPath();
    ctx.moveTo(mx, gy);
    ctx.lineTo(mx + mw, gy);
    ctx.stroke();
  }

  // Pulsing Red Target Pin right at center!
  const px = mx + mw * 0.52;
  const py = my + mh * 0.48;
  const pulse = (p * 2.2) % 1;
  ctx.strokeStyle = `rgba(220,38,38,${0.85 * (1 - pulse)})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(px, py, 32 + pulse * 95, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(220,38,38,0.22)";
  ctx.beginPath();
  ctx.arc(px, py, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.arc(px, py, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(px, py, 11, 0, Math.PI * 2);
  ctx.fill();

  bundle.tex.needsUpdate = true;
}

/** Shot #16: FBI Cooperation Agreement document with red circular FBI stamp! */
export function drawDealPaperTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Cream legal paper
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#fbf5e6");
  g.addColorStop(1, "#ede1c5");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle paper border
  ctx.strokeStyle = "#c9bba0";
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Header
  ctx.fillStyle = "#18274a";
  ctx.font = "900 88px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FBI", W * 0.5, H * 0.14);
  ctx.fillStyle = "#1d2433";
  ctx.font = "900 50px 'Arial Black', sans-serif";
  ctx.fillText("KOOPERATIONSVERTRAG", W * 0.5, H * 0.215);
  ctx.fillStyle = "#485266";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("SONDERABTEILUNG CYBERKRIMINALITÄT", W * 0.5, H * 0.265);

  ctx.strokeStyle = "#223052";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.12, H * 0.30);
  ctx.lineTo(W * 0.88, H * 0.30);
  ctx.stroke();

  // Simulated clean legal paragraphs
  ctx.fillStyle = "#9e9482";
  for (let i = 0; i < 8; i++) {
    const rw = i === 3 || i === 7 ? W * 0.48 : W * 0.74;
    ctx.fillRect(W * 0.13, H * (0.36 + i * 0.048), rw, 14);
  }

  // Red circular FBI stamp (lands cleanly around p = 0.45!)
  if (p > 0.35) {
    const sc = p < 0.48 ? 1.25 - ((p - 0.35) / 0.13) * 0.25 : 1.0;
    ctx.save();
    ctx.translate(W * 0.28, H * 0.80);
    ctx.scale(sc, sc);
    ctx.rotate(-0.16);
    ctx.strokeStyle = "rgba(195,38,38,0.82)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(195,38,38,0.85)";
    ctx.font = "900 56px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FBI", 0, 2);
    ctx.restore();
  }

  // Signature line right
  ctx.strokeStyle = "#3a404f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W * 0.54, H * 0.83);
  ctx.lineTo(W * 0.88, H * 0.83);
  ctx.stroke();
  ctx.fillStyle = "#626a7a";
  ctx.font = "600 24px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Unterschrift", W * 0.71, H * 0.865);

  bundle.tex.needsUpdate = true;
}

/** Shot #17: FBI Consultant ID Badge with Lukas's portrait & barcode! */
export function drawFbiBadgeTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Glossy white plastic card
  ctx.fillStyle = "#f7f8fc";
  roundRect(ctx, 8, 8, W - 16, H - 16, 36);
  ctx.fill();
  ctx.strokeStyle = "#c8d0df";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Royal FBI blue header strip
  ctx.save();
  roundRect(ctx, 8, 8, W - 16, H - 16, 36);
  ctx.clip();
  ctx.fillStyle = "#163578";
  ctx.fillRect(0, 0, W, H * 0.24);
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FBI", W * 0.5, H * 0.175);

  // Left Lukas ID portrait
  drawLukasPortrait(ctx, W * 0.07, H * 0.31, W * 0.34, H * 0.58, false);
  ctx.strokeStyle = "#1d2742";
  ctx.lineWidth = 6;
  ctx.strokeRect(W * 0.07, H * 0.31, W * 0.34, H * 0.58);

  // Right text: AUSWEIS / BERATER + crisp barcode
  ctx.fillStyle = "#131b30";
  ctx.font = "900 58px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("AUSWEIS", W * 0.69, H * 0.44);
  ctx.fillStyle = "#364669";
  ctx.font = "800 38px Arial, sans-serif";
  ctx.fillText("BERATER", W * 0.69, H * 0.54);

  // Crisp barcode
  const bx0 = W * 0.47;
  const bw = W * 0.44;
  const by = H * 0.66;
  const bh = H * 0.20;
  ctx.fillStyle = "#151926";
  const widths = [6, 3, 9, 4, 3, 8, 5, 3, 10, 4, 6, 3, 8, 5, 3, 7, 4, 9, 3, 6];
  let cx = bx0;
  for (let i = 0; i < widths.length && cx < bx0 + bw; i++) {
    ctx.fillRect(cx, by, widths[i], bh);
    cx += widths[i] + ((i % 3 === 0) ? 8 : 5);
  }

  bundle.tex.needsUpdate = true;
}

/** Simple night city window skyline canvas for Lukas's apartment (Shots #09, #11, #14, #26, #46). */
export function drawNightSkylineTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#050d24");
  g.addColorStop(0.6, "#0c1b44");
  g.addColorStop(1, "#13295e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Crisp deterministic stars
  ctx.fillStyle = "#e8f2ff";
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197 + 53) % 980) * (W / 1000);
    const sy = ((i * 113 + 29) % 480) * (H / 1000);
    const sr = (i % 3 === 0) ? 3.5 : 2.0;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // City buildings silhouette + warm yellow lit windows
  const bldgs = [
    [0.02, 0.42, 0.14], [0.15, 0.34, 0.15], [0.29, 0.50, 0.12],
    [0.40, 0.28, 0.16], [0.55, 0.40, 0.14], [0.68, 0.32, 0.16], [0.83, 0.46, 0.16],
  ];
  for (let bi = 0; bi < bldgs.length; bi++) {
    const [bxp, byp, bwp] = bldgs[bi];
    const x = bxp * W;
    const y = byp * H;
    const w = bwp * W;
    const h = H - y;
    ctx.fillStyle = "#08122b";
    ctx.fillRect(x, y, w, h);
    // Warm lit apartment windows
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        if ((bi * 7 + r * 5 + c * 3) % 3 === 0) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#ffd966" : "#80c4ff";
          ctx.fillRect(x + w * (0.16 + c * 0.27), y + 24 + r * 44, w * 0.16, 22);
        }
      }
    }
  }
  bundle.tex.needsUpdate = true;
}

// ============================================================================
// ACT 2 DIEGETIC SCREENS, CORK BOARD, ARCHIVE BOXES & MACRO PROPS (#18–#30)
// ============================================================================

/** Glowing FBI Wall Crest Plaque (Shots #18, #23, #28, #30). */
export function drawFbiWallSignTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#102454";
  roundRect(ctx, 8, 8, W - 16, H - 16, 24);
  ctx.fill();
  ctx.strokeStyle = "#e0a938";
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = "#ffd257";
  ctx.font = "900 132px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FBI", W * 0.5, H * 0.44);

  ctx.fillStyle = "#9ec2ff";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("CYBER-ABTEILUNG", W * 0.5, H * 0.78);
  bundle.tex.needsUpdate = true;
}

/** Archive cardboard box front texture ("GEIST 2018" .. "GEIST 2024", Shot #20). */
export function drawArchiveBoxTex(bundle: CanvasTexBundle, year: string) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#c99b56";
  ctx.fillRect(0, 0, W, H);
  // Lid overlap shadow line
  ctx.fillStyle = "#b0823e";
  ctx.fillRect(0, 0, W, H * 0.20);
  ctx.strokeStyle = "#5c411c";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  ctx.beginPath();
  ctx.moveTo(0, H * 0.20);
  ctx.lineTo(W, H * 0.20);
  ctx.stroke();

  // Handle cutout slot
  ctx.fillStyle = "#3a2810";
  roundRect(ctx, W * 0.34, H * 0.76, W * 0.32, H * 0.12, 16);
  ctx.fill();

  // Crisp printed black label (clean spacing between GEIST & year!)
  ctx.fillStyle = "#1a140d";
  ctx.font = "900 58px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST", W * 0.5, H * 0.44);
  ctx.font = "900 68px 'Arial Black', sans-serif";
  ctx.fillText(year, W * 0.5, H * 0.67);
  bundle.tex.needsUpdate = true;
}

/**
 * Nora's Cork Investigation Board ("GEIST · 8 JAHRE SUCHE", Shots #21, #22 & Act 5 #59, #60, #62!).
 * `foundMode = false` -> Center dark silhouette + big red "?" (`IDENTITÄT UNBEKANNT`)
 * `foundMode = true`  -> Center LUKAS PHOTO + bold red `GEFUNDEN` label!
 */
export function drawCorkBoardTex(bundle: CanvasTexBundle, foundMode = false) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Warm cork background + subtle texture flecks
  const cg = ctx.createLinearGradient(0, 0, W, H);
  cg.addColorStop(0, "#d9b77c");
  cg.addColorStop(1, "#bc9454");
  ctx.fillStyle = cg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(92,58,18,0.10)";
  for (let i = 0; i < 420; i++) {
    const fx = (i * 293 + 17) % W;
    const fy = (i * 197 + 41) % H;
    ctx.fillRect(fx, fy, 4 + (i % 5), 3 + (i % 4));
  }

  // Dark wooden outer frame
  ctx.strokeStyle = "#4d3319";
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, W - 34, H - 34);

  // Header
  ctx.fillStyle = "#141824";
  ctx.font = "900 112px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST", W * 0.5, H * 0.105);
  ctx.fillStyle = "#b82222";
  ctx.font = "900 44px 'Arial Black', sans-serif";
  ctx.fillText("8 JAHRE SUCHE", W * 0.5, H * 0.155);

  const cx = W * 0.5;
  const cy = H * 0.525;

  // Satellite hack cards arranged around center matching ORIG #21/#22!
  const cards: { x: number; y: number; title: string; year: string; icon: "bank" | "stock" | "gov" }[] = [
    { x: W * 0.50, y: H * 0.265, title: "REGIERUNG", year: "2019", icon: "gov" },
    { x: W * 0.14, y: H * 0.34, title: "BANK", year: "2018", icon: "bank" },
    { x: W * 0.86, y: H * 0.34, title: "BÖRSE", year: "2020", icon: "stock" },
    { x: W * 0.13, y: H * 0.56, title: "BANK", year: "2022", icon: "bank" },
    { x: W * 0.87, y: H * 0.56, title: "SERVER", year: "2023", icon: "gov" },
    { x: W * 0.15, y: H * 0.78, title: "SERVER", year: "2024", icon: "gov" },
    { x: W * 0.50, y: H * 0.825, title: "BÖRSE", year: "2025", icon: "stock" },
    { x: W * 0.85, y: H * 0.78, title: "BANK", year: "2025", icon: "bank" },
  ];

  // Red investigation yarn lines connecting every hack card to center!
  ctx.strokeStyle = "#cc2424";
  ctx.lineWidth = 7;
  for (const c of cards) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  }

  // Draw satellite hack cards
  const cw = W * 0.21;
  const ch = H * 0.155;
  for (const c of cards) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#faf3e3";
    ctx.fillRect(c.x - cw * 0.5, c.y - ch * 0.5, cw, ch);
    ctx.restore();

    // Inner dark cyber thumbnail
    ctx.fillStyle = "#0b1a3d";
    ctx.fillRect(c.x - cw * 0.42, c.y - ch * 0.40, cw * 0.84, ch * 0.50);
    ctx.strokeStyle = "#76e4f7";
    ctx.fillStyle = "#76e4f7";
    ctx.lineWidth = 5;
    if (c.icon === "stock") {
      ctx.beginPath();
      ctx.moveTo(c.x - cw * 0.26, c.y + ch * 0.02);
      ctx.lineTo(c.x - cw * 0.06, c.y - ch * 0.18);
      ctx.lineTo(c.x + cw * 0.08, c.y - ch * 0.08);
      ctx.lineTo(c.x + cw * 0.26, c.y - ch * 0.28);
      ctx.stroke();
    } else {
      // Mini columns
      ctx.fillRect(c.x - cw * 0.22, c.y - ch * 0.28, cw * 0.44, 8);
      for (let k = -1; k <= 1; k++) {
        ctx.fillRect(c.x + k * cw * 0.13 - 4, c.y - ch * 0.18, 8, ch * 0.20);
      }
      ctx.fillRect(c.x - cw * 0.24, c.y + ch * 0.02, cw * 0.48, 8);
    }

    ctx.fillStyle = "#181d2b";
    ctx.font = "900 26px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.title, c.x, c.y + ch * 0.27);
    ctx.fillStyle = "#5c6270";
    ctx.font = "700 22px Arial, sans-serif";
    ctx.fillText(c.year, c.x, c.y + ch * 0.43);

    // Red pushpin dot at top
    ctx.fillStyle = "#d92626";
    ctx.beginPath();
    ctx.arc(c.x, c.y - ch * 0.44, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- CENTER HERO CARD ("?" vs LUKAS PHOTO "GEFUNDEN") ----
  const mw = W * 0.39;
  const mh = H * 0.34;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.38)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#fcf7eb";
  ctx.fillRect(cx - mw * 0.5, cy - mh * 0.5, mw, mh);
  ctx.restore();

  const ix = cx - mw * 0.44;
  const iy = cy - mh * 0.44;
  const iw = mw * 0.88;
  const ih = mh * 0.72;

  if (!foundMode) {
    // Dark silhouette + glowing red "?"
    ctx.fillStyle = "#080f24";
    ctx.fillRect(ix, iy, iw, ih);
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    ctx.fillStyle = "#182d5e";
    ctx.beginPath();
    ctx.arc(cx, iy + ih * 0.43, iw * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, iy + ih * 1.04, iw * 0.42, ih * 0.40, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#e62e2e";
    ctx.shadowColor = "rgba(255,40,40,0.65)";
    ctx.shadowBlur = 18;
    ctx.font = "900 210px 'Arial Black', Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("?", cx, iy + ih * 0.65);
    ctx.restore();

    ctx.fillStyle = "#1b2030";
    ctx.font = "900 32px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IDENTITÄT UNBEKANNT", cx, cy + mh * 0.42);
  } else {
    // Act 5 Reveal: LUKAS PHOTO + bold red "GEFUNDEN"!
    drawLukasPortrait(ctx, ix, iy, iw, ih, true);
    ctx.strokeStyle = "#1d2436";
    ctx.lineWidth = 6;
    ctx.strokeRect(ix, iy, iw, ih);

    ctx.fillStyle = "#d92626";
    ctx.font = "900 54px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GEFUNDEN", cx, cy + mh * 0.44);
  }

  // Center top red pushpin
  ctx.fillStyle = "#e02424";
  ctx.beginPath();
  ctx.arc(cx, cy - mh * 0.46, 13, 0, Math.PI * 2);
  ctx.fill();

  bundle.tex.needsUpdate = true;
}

/**
 * Cyber World Map War-Room Wall (Shots #24 & #25):
 * Dark glowing blue continents, grid lines, pulsing red pins, and pop-up Ghost cards for KANADA & KOREA!
 */
export function drawWorldMapTex(
  bundle: CanvasTexBundle,
  showCanada: boolean,
  showKorea: boolean,
  p: number
) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Deep cyber navy sea
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#051230");
  bg.addColorStop(0.55, "#081e4d");
  bg.addColorStop(1, "#040d26");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Tech latitude/longitude grid
  ctx.strokeStyle = "rgba(80,175,255,0.11)";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 96) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Stylized bold geometric continents (North/South America left, Europe/Africa mid, Asia/Korea right)
  ctx.fillStyle = "#12428c";
  ctx.strokeStyle = "#3685e8";
  ctx.lineWidth = 5;
  const polys: [number, number][][] = [
    // North America (Canada/USA)
    [[0.06, 0.25], [0.28, 0.22], [0.34, 0.36], [0.26, 0.52], [0.16, 0.56], [0.08, 0.44]],
    // South America
    [[0.22, 0.58], [0.33, 0.62], [0.31, 0.85], [0.24, 0.90], [0.19, 0.72]],
    // Europe + Africa
    [[0.44, 0.24], [0.58, 0.24], [0.60, 0.42], [0.56, 0.78], [0.46, 0.76], [0.42, 0.46]],
    // Asia + Korea
    [[0.61, 0.22], [0.92, 0.24], [0.94, 0.52], [0.84, 0.60], [0.70, 0.58], [0.61, 0.44]],
    // Australia
    [[0.79, 0.68], [0.91, 0.70], [0.90, 0.84], [0.78, 0.82]],
  ];
  for (const poly of polys) {
    ctx.beginPath();
    poly.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px * W, py * H);
      else ctx.lineTo(px * W, py * H);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Header
  ctx.fillStyle = "#76e4ff";
  ctx.font = "900 72px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST · SPUREN", W * 0.5, H * 0.14);

  const drawMarkerCard = (
    pinX: number,
    pinY: number,
    cardX: number,
    cardY: number,
    label: string,
    flagColor: string
  ) => {
    // Pulsing red radar rings at pin
    const pulse = (p * 2.5) % 1;
    ctx.strokeStyle = `rgba(255,60,60,${0.85 * (1 - pulse)})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(pinX, pinY, 18 + pulse * 54, 0, Math.PI * 2);
    ctx.stroke();

    // Red teardrop pin
    ctx.fillStyle = "#e62e2e";
    ctx.beginPath();
    ctx.arc(pinX, pinY - 12, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pinX, pinY - 12, 8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white popup Ghost card
    const cw = W * 0.22;
    const ch = H * 0.34;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#f7f9fc";
    roundRect(ctx, cardX - cw * 0.5, cardY, cw, ch, 18);
    ctx.fill();
    ctx.restore();

    // Inner dark cyber screen with white Ghost
    ctx.fillStyle = "#081433";
    roundRect(ctx, cardX - cw * 0.44, cardY + ch * 0.07, cw * 0.88, ch * 0.62, 12);
    ctx.fill();

    // Mini flag corner badge
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cardX + cw * 0.22, cardY + ch * 0.11, cw * 0.18, ch * 0.12);
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.arc(cardX + cw * 0.31, cardY + ch * 0.17, cw * 0.045, 0, Math.PI * 2);
    ctx.fill();

    drawGhostIcon(ctx, cardX, cardY + ch * 0.39, cw * 0.34, "#ffffff", "#081433");

    // Bold Red Country Name
    ctx.fillStyle = "#d92626";
    ctx.font = "900 54px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, cardX, cardY + ch * 0.88);
  };

  if (showCanada) {
    drawMarkerCard(W * 0.21, H * 0.34, W * 0.22, H * 0.44, "KANADA", "#d92626");
  }
  if (showKorea) {
    drawMarkerCard(W * 0.82, H * 0.37, W * 0.80, H * 0.45, "KOREA", "#1f4ec9");
  }

  bundle.tex.needsUpdate = true;
}

/** Shot #27: Night Office Laptop showing Ghost mocking FBI ("Kalt, Agenten. Sehr kalt."). */
export function drawGhostMockLaptopTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Laptop screen frame backdrop
  ctx.fillStyle = "#e8edf5";
  ctx.fillRect(0, 0, W, H);

  // Dark FBI blue inbox top bar
  ctx.fillStyle = "#122a63";
  ctx.fillRect(0, 0, W, H * 0.13);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FBI · POSTEINGANG", W * 0.5, H * 0.084);

  // Dark cobalt message card centered
  const cx = W * 0.5;
  const cw = W * 0.86;
  const ch = H * 0.72;
  const bx = (W - cw) * 0.5;
  const by = H * 0.18;
  ctx.fillStyle = "#081436";
  roundRect(ctx, bx, by, cw, ch, 26);
  ctx.fill();
  ctx.strokeStyle = "#3a86e8";
  ctx.lineWidth = 6;
  ctx.stroke();

  // White Ghost icon centered upper half
  const bob = Math.sin(p * Math.PI * 2) * 8;
  drawGhostIcon(ctx, cx, by + ch * 0.30 + bob, cw * 0.34, "#ffffff", "#081436");

  // Mocking message text (positioned cleanly above bottom subtitle band!)
  ctx.fillStyle = "#76e4ff";
  ctx.font = "900 46px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GEIST:", cx, by + ch * 0.57);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px 'Arial Black', sans-serif";
  ctx.fillText("Kalt, Agenten.", cx, by + ch * 0.67);
  ctx.fillText("Sehr kalt.", cx, by + ch * 0.77);

  bundle.tex.needsUpdate = true;
}

/** Shot #29: Smartphone Lock Screen on Desk ("9:41" -> "+5.000 €" FBI Bonus Notification!). */
export function drawBonusPhoneTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Phone black bezel
  ctx.fillStyle = "#0b0e18";
  roundRect(ctx, 0, 0, W, H, 72);
  ctx.fill();

  // Deep navy OLED screen
  const pad = 26;
  const sg = ctx.createLinearGradient(0, pad, 0, H - pad);
  sg.addColorStop(0, "#0b1a42");
  sg.addColorStop(1, "#050d24");
  ctx.fillStyle = sg;
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 52);
  ctx.fill();

  // Top notch
  ctx.fillStyle = "#0b0e18";
  roundRect(ctx, W * 0.34, pad + 12, W * 0.32, 34, 17);
  ctx.fill();

  // Clock "9:41"
  ctx.fillStyle = "#d9e6ff";
  ctx.font = "600 132px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("9:41", W * 0.5, H * 0.215);

  // Notification banner slides/pops in around p = 0.45!
  if (p > 0.42) {
    const pop = Math.min(1, (p - 0.42) / 0.16);
    const ease = 1 - Math.pow(1 - pop, 3);
    const ny = H * 0.34 + (1 - ease) * 45;
    const nw = W * 0.84;
    const nh = H * 0.21;
    const nx = (W - nw) * 0.5;

    ctx.save();
    ctx.globalAlpha = ease;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#f7f9fc";
    roundRect(ctx, nx, ny, nw, nh, 28);
    ctx.fill();
    ctx.restore();

    // Green Euro/Dollar icon square
    ctx.save();
    ctx.globalAlpha = ease;
    ctx.fillStyle = "#16a34a";
    roundRect(ctx, nx + 26, ny + 32, 92, 92, 22);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 60px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("€", nx + 72, ny + 98);

    // Notification copy
    ctx.textAlign = "left";
    ctx.fillStyle = "#546078";
    ctx.font = "800 30px Arial, sans-serif";
    ctx.fillText("FBI · BUCHHALTUNG", nx + 140, ny + 66);

    ctx.fillStyle = "#161d2e";
    ctx.font = "700 36px Arial, sans-serif";
    ctx.fillText("Prämie überwiesen", nx + 140, ny + 114);

    ctx.fillStyle = "#16a34a";
    ctx.font = "900 66px 'Arial Black', sans-serif";
    ctx.fillText("+5.000 €", nx + 140, ny + 186);
    ctx.restore();
  }

  bundle.tex.needsUpdate = true;
}

// ============================================================================
// ACT 3 MACRO EVIDENCE FOLDER ("BEWEIS NR. 47 · KANADA", Shots #32 & #39)
// ============================================================================

/** Open royal-blue case folder with crisp white BEWEIS NR. 47 · KANADA evidence sheet! */
export function drawClue47FolderTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Royal blue folder border backing
  ctx.fillStyle = "#194da8";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#103270";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);

  // Crisp off-white evidence sheet inside folder
  const padX = W * 0.065;
  const padY = H * 0.065;
  const sw = W - padX * 2;
  const sh = H - padY * 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#f7f4eb";
  ctx.fillRect(padX, padY, sw, sh);
  ctx.restore();

  // Header: BEWEIS NR. 47
  ctx.fillStyle = "#162038";
  ctx.font = "900 58px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BEWEIS NR. 47", W * 0.5, padY + sh * 0.105);

  // Dark cyber screen snapshot inside sheet
  const gx = padX + sw * 0.09;
  const gy = padY + sh * 0.155;
  const gw = sw * 0.82;
  const gh = sh * 0.44;
  ctx.fillStyle = "#081433";
  roundRect(ctx, gx, gy, gw, gh, 16);
  ctx.fill();

  // Subtle server/code bars on left & right of ghost (matching ORIG #32!)
  ctx.fillStyle = "rgba(75,180,255,0.22)";
  for (let row = 0; row < 7; row++) {
    const ry = gy + gh * (0.18 + row * 0.105);
    ctx.fillRect(gx + gw * 0.08, ry, gw * 0.16, 12);
    ctx.fillRect(gx + gw * 0.76, ry, gw * 0.16, 12);
  }

  // Mini Canadian Flag badge top-right inside screen
  const fx = gx + gw * 0.72;
  const fy = gy + gh * 0.08;
  const fw = gw * 0.21;
  const fh = gh * 0.18;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = "#d92626";
  ctx.fillRect(fx, fy, fw * 0.24, fh);
  ctx.fillRect(fx + fw * 0.76, fy, fw * 0.24, fh);
  // Stylized red maple leaf center dot/diamond
  ctx.beginPath();
  ctx.moveTo(fx + fw * 0.5, fy + fh * 0.18);
  ctx.lineTo(fx + fw * 0.64, fy + fh * 0.52);
  ctx.lineTo(fx + fw * 0.5, fy + fh * 0.82);
  ctx.lineTo(fx + fw * 0.36, fy + fh * 0.52);
  ctx.closePath();
  ctx.fill();

  // White Ghost emblem center
  drawGhostIcon(ctx, W * 0.5, gy + gh * 0.54, gw * 0.32, "#ffffff", "#081433");

  // Bold Red "KANADA" + "Spur des Geistes"
  ctx.fillStyle = "#c92424";
  ctx.font = "900 108px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("KANADA", W * 0.5, padY + sh * 0.76);

  ctx.fillStyle = "#2b3242";
  ctx.font = "700 44px Arial, sans-serif";
  ctx.fillText("Spur des Geistes", W * 0.5, padY + sh * 0.86);

  bundle.tex.needsUpdate = true;
}

// ============================================================================
// ACT 4 SECRET ENVELOPE, SEOUL CARD & GHOST CHAT PHONE (#42, #45, #47, #55)
// ============================================================================

/** Sealed manila envelope with bold red "GEHEIM" stamp (Shots #42 & #55). */
export function drawSecretEnvelopeTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Warm kraft/manila envelope body
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#ebd49e");
  g.addColorStop(1, "#d4b777");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle stitched border
  ctx.strokeStyle = "#8a6d38";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(92,68,26,0.45)";
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.setLineDash([]);

  // Subtle top triangular flap crease line
  ctx.strokeStyle = "rgba(110,82,34,0.38)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(W * 0.5, H * 0.44);
  ctx.lineTo(W - 16, 16);
  ctx.stroke();

  // Bold Red "GEHEIM" rubber stamp box (upper-left matching ORIG #42!)
  ctx.save();
  ctx.translate(W * 0.30, H * 0.36);
  ctx.rotate(-0.04);
  ctx.fillStyle = "#c92424";
  roundRect(ctx, -205, -56, 410, 112, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GEHEIM", 0, 3);
  ctx.restore();

  bundle.tex.needsUpdate = true;
}

/** Crisp white raid-location card ("ORT DES ZUGRIFFS: SEOUL", Shots #45 & #55). */
export function drawSeoulCardTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#fcfaf2";
  ctx.fillRect(0, 0, W, H);

  // Double crimson border frame matching ORIG #45!
  ctx.strokeStyle = "#c92424";
  ctx.lineWidth = 22;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.lineWidth = 5;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  ctx.fillStyle = "#2b3040";
  ctx.font = "800 50px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ORT DES ZUGRIFFS:", W * 0.5, H * 0.37);

  ctx.fillStyle = "#111522";
  ctx.font = "900 148px 'Arial Black', Impact, sans-serif";
  ctx.fillText("SEOUL", W * 0.5, H * 0.72);

  bundle.tex.needsUpdate = true;
}

/** Shot #47: Smartphone Ghost Chat UI typing & sending "Viel Glück in Seoul. Ich bin nicht dort."! */
export function drawGhostChatPhoneTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Black smartphone bezel
  ctx.fillStyle = "#0a0d16";
  roundRect(ctx, 0, 0, W, H, 72);
  ctx.fill();

  // Deep midnight navy chat app screen
  const pad = 26;
  ctx.fillStyle = "#07112b";
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 52);
  ctx.fill();

  // Top chat app header bar
  ctx.fillStyle = "#0d1c45";
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 52);
  ctx.clip();
  ctx.fillRect(pad, pad, W - pad * 2, H * 0.165);
  ctx.restore();

  // White Ghost circular avatar left
  ctx.fillStyle = "#1a3578";
  ctx.beginPath();
  ctx.arc(W * 0.17, H * 0.115, 52, 0, Math.PI * 2);
  ctx.fill();
  drawGhostIcon(ctx, W * 0.17, H * 0.115, 62, "#ffffff", "#0d1c45");

  // Header titles: GEIST / an: FBI · Hotline
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px 'Arial Black', sans-serif";
  ctx.fillText("GEIST", W * 0.27, H * 0.105);
  ctx.fillStyle = "#8cb5e8";
  ctx.font = "600 30px Arial, sans-serif";
  ctx.fillText("an: FBI · Hotline", W * 0.27, H * 0.145);

  // Subtle horizontal divider under header
  ctx.fillStyle = "rgba(120,180,255,0.18)";
  ctx.fillRect(pad, H * 0.18, W - pad * 2, 3);

  const fullMsg = "Viel Glück in Seoul. Ich bin nicht dort.";
  const isSent = p >= 0.64;

  // Sent Blue Chat Bubble pops cleanly in center at p >= 0.64!
  if (isSent) {
    const pop = Math.min(1, (p - 0.64) / 0.12);
    const ease = 1 - Math.pow(1 - pop, 3);
    const bw = W * 0.74;
    const bh = H * 0.185;
    const bx = W - pad - bw - 34;
    const by = H * 0.44 + (1 - ease) * 38;

    ctx.save();
    ctx.globalAlpha = ease;
    ctx.shadowColor = "rgba(30,130,255,0.45)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#1c7ef2";
    roundRect(ctx, bx, by, bw, bh, 32);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = ease;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Viel Glück in Seoul.", bx + bw * 0.5, by + bh * 0.39);
    ctx.fillText("Ich bin nicht dort.", bx + bw * 0.5, by + bh * 0.66);

    ctx.fillStyle = "#b8dcff";
    ctx.font = "700 28px Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("gesendet ✓✓", bx + bw - 28, by + bh * 0.89);
    ctx.restore();
  }

  // Bottom Input Bar + Blue Paper-Plane Send Button
  const barY = H * 0.855;
  const barH = 104;
  ctx.fillStyle = "#12244f";
  roundRect(ctx, pad + 26, barY, W - pad * 2 - 160, barH, 52);
  ctx.fill();
  ctx.strokeStyle = "#2c4c94";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Dynamic character-by-character typing from p = 0.18..0.62!
  let typedText = "Nachricht...";
  let typedColor = "#6a84b5";
  if (!isSent && p > 0.16) {
    const tp = Math.min(1, (p - 0.16) / 0.46);
    const nChars = Math.max(1, Math.floor(tp * fullMsg.length));
    const slice = fullMsg.slice(0, nChars);
    typedText = slice.length > 26 ? "…" + slice.slice(-25) : slice;
    typedColor = "#ffffff";
  }
  ctx.fillStyle = typedColor;
  ctx.font = "700 34px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(typedText, pad + 62, barY + barH * 0.5);
  ctx.textBaseline = "alphabetic";

  // Blue circular send button
  const sCx = W - pad - 68;
  const sCy = barY + barH * 0.5;
  const sendScale = isSent && p < 0.72 ? 1.15 : 1.0;
  ctx.save();
  ctx.translate(sCx, sCy);
  ctx.scale(sendScale, sendScale);
  ctx.fillStyle = "#1c84ff";
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.fill();
  // Crisp white paper plane arrow
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(26, 0);
  ctx.lineTo(-20, 18);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  bundle.tex.needsUpdate = true;
}

// ============================================================================
// ACT 5 FINALE SCREENS: 40 ENVELOPES, 40 CITIES, INBOX, SEOUL EMAIL & LOCK
// ============================================================================

/** Shot #50: High-DPI grid of 40 numbered manila envelopes (Nr. 1..Nr. 40) with red wax dots on oak desk! */
export function drawFortyEnvelopesTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Rich warm oak conference tabletop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#694222");
  bg.addColorStop(0.5, "#784c27");
  bg.addColorStop(1, "#57351a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal wood grain streaks
  ctx.fillStyle = "rgba(40,22,8,0.12)";
  for (let y = 0; y < H; y += 26) {
    ctx.fillRect(0, y, W, 6);
  }

  const cols = 8;
  const rows = 5;
  const marginX = W * 0.04;
  const marginY = H * 0.08;
  const cellW = (W - marginX * 2) / cols;
  const cellH = (H - marginY * 2) / rows;
  const ew = cellW * 0.84;
  const eh = cellH * 0.78;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const num = r * cols + c + 1;
      const x = marginX + c * cellW + (cellW - ew) * 0.5;
      const y = marginY + r * cellH + (cellH - eh) * 0.5;

      // Drop shadow
      ctx.fillStyle = "rgba(18,10,4,0.34)";
      ctx.fillRect(x + 6, y + 8, ew, eh);

      // Manila envelope face
      ctx.fillStyle = "#f2d896";
      ctx.fillRect(x, y, ew, eh);
      ctx.strokeStyle = "#a38343";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, ew, eh);

      // Envelope triangular top flap
      ctx.strokeStyle = "#b5934c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ew * 0.5, y + eh * 0.44);
      ctx.lineTo(x + ew, y);
      ctx.stroke();

      // Red wax dot seal
      ctx.fillStyle = "#d92626";
      ctx.beginPath();
      ctx.arc(x + ew * 0.5, y + eh * 0.44, 9, 0, Math.PI * 2);
      ctx.fill();

      // Crisp black label "Nr. 1" .. "Nr. 40"
      ctx.fillStyle = "#1c1710";
      ctx.font = "900 34px 'Arial Black', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Nr. ${num}`, x + ew * 0.5, y + eh * 0.80);
    }
  }

  bundle.tex.needsUpdate = true;
}

/** Shot #51: Dark cyber digital list "ZUGRIFF · 40 ADRESSEN" popping in & scrolling up! */
export function drawFortyCitiesListTex(bundle: CanvasTexBundle, p: number) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#05102b");
  g.addColorStop(1, "#081840");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = "#76e4ff";
  ctx.font = "900 58px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ZUGRIFF · 40 ADRESSEN", W * 0.5, H * 0.13);
  ctx.fillStyle = "rgba(110,200,255,0.28)";
  ctx.fillRect(W * 0.08, H * 0.16, W * 0.84, 4);

  const rows: [string, string][] = [
    ["MITARBEITER 03", "RIO"],
    ["MITARBEITER 04", "OSLO"],
    ["MITARBEITER 05", "TOKIO"],
    ["MITARBEITER 06", "LIMA"],
    ["MITARBEITER 07", "DUBAI"],
    ["MITARBEITER 08", "PRAG"],
    ["MITARBEITER 09", "MANILA"],
    ["MITARBEITER 10", "KIEW"],
    ["MITARBEITER 11", "DAKAR"],
    ["MITARBEITER 12", "BERLIN"],
  ];

  const revealed = Math.min(rows.length, Math.floor(p * 11.5) + 1);
  const scrollOffset = p > 0.65 ? ((p - 0.65) / 0.35) * 165 : 0;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, H * 0.175, W, H * 0.78);
  ctx.clip();

  for (let i = 0; i < revealed; i++) {
    const ry = H * 0.21 + i * 114 - scrollOffset;
    const rw = W * 0.86;
    const rh = 92;
    const rx = (W - rw) * 0.5;

    ctx.fillStyle = i % 2 === 0 ? "#0d2254" : "#112a63";
    roundRect(ctx, rx, ry, rw, rh, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(95,185,255,0.28)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Small silhouette avatar dot
    ctx.fillStyle = "#3a6bb8";
    ctx.beginPath();
    ctx.arc(rx + 48, ry + rh * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();

    // Employee name -> City
    ctx.textAlign = "left";
    ctx.fillStyle = "#c8dcff";
    ctx.font = "800 34px Arial, sans-serif";
    ctx.fillText(rows[i][0], rx + 88, ry + rh * 0.61);

    ctx.fillStyle = "#62b5ff";
    ctx.font = "900 38px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("→", W * 0.62, ry + rh * 0.61);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px 'Arial Black', sans-serif";
    ctx.fillText(rows[i][1], W * 0.68, ry + rh * 0.62);
  }
  ctx.restore();

  bundle.tex.needsUpdate = true;
}

/** Shot #53: White Laptop Inbox "FBI · POSTEINGANG" highlighting top unread GEIST message! */
export function drawFbiInboxTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#f2f4f8";
  ctx.fillRect(0, 0, W, H);

  // FBI Navy Header
  ctx.fillStyle = "#142c66";
  ctx.fillRect(0, 0, W, H * 0.14);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FBI · POSTEINGANG", W * 0.5, H * 0.09);

  // Highlighted top unread row: GEIST · gestern, 23:47
  ctx.fillStyle = "#dce9ff";
  ctx.fillRect(0, H * 0.17, W, H * 0.16);
  ctx.fillStyle = "#1c7ef2";
  ctx.fillRect(0, H * 0.17, 16, H * 0.16);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0e1b3b";
  ctx.font = "900 44px 'Arial Black', sans-serif";
  ctx.fillText("GEIST · gestern, 23:47", 48, H * 0.245);
  ctx.fillStyle = "#3a4d78";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("Betreff: Viel Glück in Seoul...", 48, H * 0.298);

  // Grey subordinate rows below
  for (let i = 0; i < 4; i++) {
    const ry = H * (0.37 + i * 0.13);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(24, ry, W - 48, H * 0.105);
    ctx.strokeStyle = "#d8dee9";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, ry, W - 48, H * 0.105);
    ctx.fillStyle = "#828c9e";
    ctx.font = "600 36px Arial, sans-serif";
    ctx.fillText("Dienstnotiz · Intern", 52, ry + H * 0.068);
  }

  bundle.tex.needsUpdate = true;
}

/** Shots #54 & #55: Opened Ghost Message on Laptop ("Viel Glück in Seoul. Ich bin nicht dort."). */
export function drawSeoulEmailTex(bundle: CanvasTexBundle) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#08122e";
  ctx.fillRect(0, 0, W, H);

  // Top bar
  ctx.fillStyle = "#10224f";
  ctx.fillRect(0, 0, W, H * 0.18);
  drawGhostIcon(ctx, 84, H * 0.09, 64, "#ffffff", "#10224f");

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px 'Arial Black', sans-serif";
  ctx.fillText("Nachricht vom Geist", 148, H * 0.088);
  ctx.fillStyle = "#8ab4e8";
  ctx.font = "600 28px Arial, sans-serif";
  ctx.fillText("erhalten gestern, 23:47", 148, H * 0.14);

  // Glowing electric-blue message box centered
  const bw = W * 0.86;
  const bh = H * 0.36;
  const bx = (W - bw) * 0.5;
  const by = H * 0.34;
  ctx.save();
  ctx.shadowColor = "rgba(30,130,255,0.45)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#1b74e8";
  roundRect(ctx, bx, by, bw, bh, 28);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 50px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Viel Glück in Seoul.", W * 0.5, by + bh * 0.42);
  ctx.fillText("Ich bin nicht dort.", W * 0.5, by + bh * 0.72);

  bundle.tex.needsUpdate = true;
}

/** Shots #57 & #58: Electronic Keycard Door Lock Panel (Green OFFEN -> Snaps to Vivid Red GESPERRT!). */
export function drawElectronicLockTex(bundle: CanvasTexBundle, locked: boolean) {
  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  // Dark metallic lock bezel
  ctx.fillStyle = "#111b33";
  roundRect(ctx, 10, 10, W - 20, H - 20, 44);
  ctx.fill();
  ctx.strokeStyle = "#2b4275";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Status LED circle top
  const ledCol = locked ? "#ef233c" : "#22e574";
  const ledGlow = locked ? "rgba(255,35,55,0.68)" : "rgba(34,235,120,0.65)";
  const rad = ctx.createRadialGradient(W * 0.5, H * 0.22, 16, W * 0.5, H * 0.22, 118);
  rad.addColorStop(0, ledGlow);
  rad.addColorStop(1, "rgba(17,27,51,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H * 0.45);

  ctx.fillStyle = ledCol;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.22, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.arc(W * 0.5 - 16, H * 0.22 - 16, 16, 0, Math.PI * 2);
  ctx.fill();

  // Crisp White Padlock Icon center (shackle lifted when unlocked, closed when locked!)
  const cx = W * 0.5;
  const cy = H * 0.56;
  ctx.strokeStyle = "#f4f7ff";
  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (locked) {
    ctx.arc(cx, cy - 68, 56, Math.PI, 0, false);
    ctx.lineTo(cx + 56, cy - 22);
    ctx.moveTo(cx - 56, cy - 68);
    ctx.lineTo(cx - 56, cy - 22);
  } else {
    // Shackle lifted open!
    ctx.arc(cx, cy - 96, 56, Math.PI, 0, false);
    ctx.moveTo(cx - 56, cy - 96);
    ctx.lineTo(cx - 56, cy - 22);
  }
  ctx.stroke();

  // Padlock solid body
  ctx.fillStyle = "#f4f7ff";
  roundRect(ctx, cx - 88, cy - 28, 176, 146, 26);
  ctx.fill();

  // Keyhole dot
  ctx.fillStyle = "#111b33";
  ctx.beginPath();
  ctx.arc(cx, cy + 36, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 7, cy + 44, 14, 34);

  // Status Text bottom ("OFFEN" green vs "GESPERRT" crimson!)
  ctx.fillStyle = locked ? "#ff3b4a" : "#2ef286";
  ctx.font = "900 72px 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(locked ? "GESPERRT" : "OFFEN", W * 0.5, H * 0.875);

  bundle.tex.needsUpdate = true;
}




