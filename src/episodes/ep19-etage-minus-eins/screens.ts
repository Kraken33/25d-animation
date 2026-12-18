import * as THREE from "three";
import timelineData from "../../../episodes/ep19-etage-minus-eins/voice/timeline.json";
import { drawModernChar } from "../../engine/modernChar";
import { HERO_NO_BAG_CFG } from "../ep18-aufzug-07/cast";

export const B19 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_19 = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09",
  "s10", "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19",
  "s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28",
  "s29", "s30", "s31", "s32", "s33", "s34", "s35", "s36", "s37", "s38",
  "s39", "s40", "s41", "s42", "s43", "s44", "s45", "s46", "s47", "s48", "s49", "s50",
] as const;

export type ShotKey19 = (typeof SHOT_KEYS_19)[number];

export function activeShot19(t: number): ShotKey19 {
  let cur: ShotKey19 = "s01";
  for (const k of SHOT_KEYS_19) {
    if (t >= B19[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotSpan19(k: ShotKey19): [number, number] {
  const idx = SHOT_KEYS_19.indexOf(k);
  const start = B19[k];
  const end = idx + 1 < SHOT_KEYS_19.length ? B19[SHOT_KEYS_19[idx + 1]] : B19.total_dur;
  return [start, end];
}

export function shotProgress19(t: number, k: ShotKey19): number {
  const [s, e] = shotSpan19(k);
  return Math.max(0, Math.min(1, (t - s) / Math.max(1e-4, e - s)));
}

/** Shifts captions to safe top zone during macro LED, plate, clamp, or dossier shots. */
const SUB_TOP_SHOTS_19 = new Set<ShotKey19>([
  "s01", "s06", "s16", "s20", "s23", "s28", "s34", "s37", "s40", "s43", "s48", "s49", "s50",
]);

export function isSubTop19(shot: ShotKey19): boolean {
  return SUB_TOP_SHOTS_19.has(shot);
}

type Surf = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
};

export type Ep19ScreenPack = {
  elevatorHeader: Surf;
  arenaMainLed: Surf;
  exitSign: Surf;
  underSeatPlate: Surf;
  chairNumbers: Surf[];
  dossierCover: Surf;
  dossierOpen: Surf;
  corridorMonA: Surf;
  corridorMonB: Surf;
  dispose: () => void;
};

function mkSurf(w: number, h: number): Surf {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

export function createEp19Screens(): Ep19ScreenPack {
  const elevatorHeader = mkSurf(1024, 256);
  const arenaMainLed = mkSurf(1280, 640);
  const exitSign = mkSurf(1024, 280);
  const underSeatPlate = mkSurf(1024, 512);
  const chairNumbers = Array.from({ length: 8 }, () => mkSurf(256, 256));
  const dossierCover = mkSurf(768, 1024);
  const dossierOpen = mkSurf(1400, 960);
  const corridorMonA = mkSurf(768, 512);
  const corridorMonB = mkSurf(768, 512);

  // Paint every texture synchronously on creation (never blank in remotion still!)
  paintElevatorHeader19(elevatorHeader.ctx, elevatorHeader.tex, true);
  paintArenaMainLed(arenaMainLed.ctx, arenaMainLed.tex, {
    mode: "white",
    timerStr: "05:00",
    headline: "9 GÄSTE · 8 STÜHLE",
    subLine: "ETAGE -1 · PHASE 2",
  });
  paintExitSign(exitSign.ctx, exitSign.tex, false);
  paintUnderSeatPlate(underSeatPlate.ctx, underSeatPlate.tex);
  chairNumbers.forEach((s, idx) => paintChairNumber(s.ctx, s.tex, idx + 1, "free"));
  paintDossierCover(dossierCover.ctx, dossierCover.tex);
  paintDossierOpen(dossierOpen.ctx, dossierOpen.tex);
  paintCorridorMonitor(corridorMonA.ctx, corridorMonA.tex, "PHASE 1", "AUFZUG 07 · ABGESCHLOSSEN", "OPFER #01: AUSGESTOSSEN (08:00)", "#22d3ee");
  paintCorridorMonitor(corridorMonB.ctx, corridorMonB.tex, "PHASE 2", "ETAGE -1 · 7 / 9 FIXIERT", "2 SUBJEKTE FREIGEGEBEN", "#f59e0b");

  return {
    elevatorHeader,
    arenaMainLed,
    exitSign,
    underSeatPlate,
    chairNumbers,
    dossierCover,
    dossierOpen,
    corridorMonA,
    corridorMonB,
    dispose: () => {
      elevatorHeader.tex.dispose();
      arenaMainLed.tex.dispose();
      exitSign.tex.dispose();
      underSeatPlate.tex.dispose();
      chairNumbers.forEach((s) => s.tex.dispose());
      dossierCover.tex.dispose();
      dossierOpen.tex.dispose();
      corridorMonA.tex.dispose();
      corridorMonB.tex.dispose();
    },
  };
}

export function paintElevatorHeader19(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  alarmRed: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#111622";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = alarmRed ? "#ef4444" : "#cbd5e1";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  // Left brass-accent badge: AUFZUG 07
  ctx.fillStyle = "#c89b44";
  ctx.fillRect(28, 30, 310, H - 60);
  ctx.fillStyle = "#141824";
  ctx.font = "900 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AUFZUG 07", 183, H / 2);

  // Center text: ETAGE
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 50px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ETAGE", 374, H / 2 - 22);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 30px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("PHASE 2 · SEKTOR B", 374, H / 2 + 34);

  // Right glowing LED box: -1
  ctx.fillStyle = alarmRed ? "#3b0a0a" : "#0b1e2e";
  ctx.fillRect(W - 236, 26, 208, H - 52);
  ctx.strokeStyle = alarmRed ? "#ff3b3b" : "#38bdf8";
  ctx.lineWidth = 6;
  ctx.strokeRect(W - 236, 26, 208, H - 52);

  ctx.fillStyle = alarmRed ? "#ff4040" : "#38bdf8";
  ctx.font = "900 124px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("-1", W - 132, H / 2 + 6);

  tex.needsUpdate = true;
}

export function paintArenaMainLed(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  opts: {
    mode: "white" | "alarm" | "lockdown" | "gold";
    timerStr: string;
    headline: string;
    subLine: string;
    pulse?: number;
  }
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  const bg =
    opts.mode === "alarm"
      ? "#1b0609"
      : opts.mode === "lockdown"
      ? "#2a0508"
      : opts.mode === "gold"
      ? "#1a1407"
      : "#0c1420";
  const accent =
    opts.mode === "alarm" || opts.mode === "lockdown"
      ? "#ff3333"
      : opts.mode === "gold"
      ? "#fbbf24"
      : "#38bdf8";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle LED matrix grid
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < H; y += 10) {
    ctx.fillRect(0, y, W, 2);
  }

  // Border frame with hazard corners
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Top header bar
  ctx.fillStyle =
    opts.mode === "alarm" || opts.mode === "lockdown"
      ? "#b91c1c"
      : opts.mode === "gold"
      ? "#b45309"
      : "#0369a1";
  ctx.fillRect(28, 28, W - 56, 98);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 58px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.headline, W / 2, 79);

  // Giant center timer / readout
  const glow = opts.pulse ?? 1;
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24 * glow;
  ctx.fillStyle =
    opts.mode === "gold" ? "#fde047" : opts.mode === "white" ? "#e0f2fe" : "#ff4d4d";
  ctx.font = "900 260px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(opts.timerStr, W / 2, H / 2 + 24);
  ctx.restore();

  // Bottom status bar
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(28, H - 122, W - 56, 92);
  ctx.fillStyle = opts.mode === "gold" ? "#fef08a" : "#f8fafc";
  ctx.font = "800 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(opts.subLine, W / 2, H - 74);

  tex.needsUpdate = true;
}

export function paintExitSign(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  openGold: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = openGold ? "#142416" : "#220a0d";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = openGold ? "#4ade80" : "#ef4444";
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = openGold ? "#bbf7d0" : "#fca5a5";
  ctx.font = "900 108px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(openGold ? "AUSGANG · FREI" : "AUSGANG GESPERRT", W / 2, H / 2 - 14);

  ctx.fillStyle = openGold ? "#fde047" : "#ef4444";
  ctx.font = "800 34px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(openGold ? "EXPERIMENT BESTANDEN · SEKTOR K-07" : "VERRIEGELT · BITTE PLATZ NEHMEN", W / 2, H - 52);

  tex.needsUpdate = true;
}

export function paintChairNumber(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  num: number,
  state: "free" | "occupied" | "locked"
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = state === "locked" ? "#3b090c" : state === "occupied" ? "#1e293b" : "#0f172a";
  ctx.fillRect(0, 0, W, H);

  const ring = state === "locked" ? "#ff3b3b" : state === "occupied" ? "#f59e0b" : "#38bdf8";
  ctx.strokeStyle = ring;
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 144px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(num), W / 2, H / 2 - 8);

  ctx.fillStyle = ring;
  ctx.font = "800 28px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(state === "locked" ? "FIXIERT" : state === "occupied" ? "BELEGT" : "PLATZ", W / 2, H - 36);

  tex.needsUpdate = true;
}

export function paintUnderSeatPlate(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Brushed gunmetal steel plate
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#475569");
  g.addColorStop(0.5, "#64748b");
  g.addColorStop(1, "#334155");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Brushed horizontal grain
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  for (let y = 0; y < H; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Corner steel bolts
  const bolts = [
    [42, 42],
    [W - 42, 42],
    [42, H - 42],
    [W - 42, H - 42],
  ];
  for (const [bx, by] of bolts) {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(bx, by, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Yellow-black hazard strip top & bottom
  ctx.fillStyle = "#eab308";
  ctx.fillRect(80, 26, W - 160, 44);
  ctx.fillStyle = "#0f172a";
  for (let x = 80; x < W - 80; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 28, 26);
    ctx.lineTo(x + 12, 70);
    ctx.lineTo(x - 16, 70);
    ctx.closePath();
    ctx.fill();
  }

  // Main stenciled warning box
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(66, 98, W - 132, 290);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 8;
  ctx.strokeRect(66, 98, W - 132, 290);

  ctx.fillStyle = "#ff4040";
  ctx.font = "900 88px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FIXIERUNG AKTIV", W / 2, 190);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 54px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("PLATZ 08 · KÄFIG-MODUS", W / 2, 286);

  ctx.fillStyle = "#facc15";
  ctx.font = "700 32px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("HYDRAULIK-ZYLINDER & ARMKLAMMERN GEKOPPELT", W / 2, 348);

  // Serial stamp bottom
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 28px monospace";
  ctx.fillText("PROJEKT AUFZUG 07  //  SN: A07-P2-008  //  SPERRDRUCK 42 BAR", W / 2, H - 46);

  tex.needsUpdate = true;
}

export function paintDossierCover(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Deep crimson heavy cardboard folder
  ctx.fillStyle = "#7f1d1d";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#450a0a";
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, W - 22, H - 22);

  // Cream pasted archival label card
  ctx.fillStyle = "#f8f4ea";
  ctx.fillRect(72, 170, W - 144, 520);
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 8;
  ctx.strokeRect(72, 170, W - 144, 520);

  ctx.fillStyle = "#991b1b";
  ctx.font = "900 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("STRENG GEHEIM · AKTE 07", W / 2, 250);

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 84px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("AUFZUG 07", W / 2, 385);

  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 94px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("ERBAUER", W / 2, 515);

  ctx.fillStyle = "#475569";
  ctx.font = "700 32px monospace";
  ctx.fillText("PHASE 1 + PHASE 2 · ARCHIV", W / 2, 620);

  tex.needsUpdate = true;
}

export function paintDossierOpen(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Crimson open folder backing
  ctx.fillStyle = "#7c1919";
  ctx.fillRect(0, 0, W, H);

  // Left cream page (blueprint & specs)
  ctx.fillStyle = "#f4efe4";
  ctx.fillRect(28, 28, W / 2 - 42, H - 56);
  // Right cream page (Lukas photo + red warning note!)
  ctx.fillStyle = "#f7f3e8";
  ctx.fillRect(W / 2 + 14, 28, W / 2 - 42, H - 56);

  // Center fold shadow
  const fold = ctx.createLinearGradient(W / 2 - 28, 0, W / 2 + 28, 0);
  fold.addColorStop(0, "rgba(0,0,0,0)");
  fold.addColorStop(0.5, "rgba(0,0,0,0.28)");
  fold.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fold;
  ctx.fillRect(W / 2 - 28, 28, 56, H - 56);

  // === LEFT PAGE: Blueprint of AUFZUG 07 ===
  ctx.fillStyle = "#991b1b";
  ctx.font = "900 42px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PROJEKT AUFZUG 07", 64, 96);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 32px monospace";
  ctx.fillText("BAUPLAN & SYSTEMSPECS", 64, 146);

  // Blueprint dark-blue box
  ctx.fillStyle = "#102a43";
  ctx.fillRect(64, 178, W / 2 - 120, 440);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 178, W / 2 - 120, 440);

  // Simple blueprint shaft + cabin diagram
  ctx.strokeStyle = "rgba(56,189,248,0.35)";
  ctx.lineWidth = 2;
  for (let gx = 96; gx < W / 2 - 64; gx += 44) {
    ctx.beginPath();
    ctx.moveTo(gx, 178);
    ctx.lineTo(gx, 618);
    ctx.stroke();
  }
  for (let gy = 210; gy < 618; gy += 44) {
    ctx.beginPath();
    ctx.moveTo(64, gy);
    ctx.lineTo(W / 2 - 56, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 5;
  ctx.strokeRect(190, 230, 180, 140);
  ctx.strokeRect(150, 445, 260, 130);
  ctx.fillStyle = "#e0f2fe";
  ctx.font = "800 26px monospace";
  ctx.fillText("KABINE 07 (680 KG FAKE)", 115, 214);
  ctx.fillText("ETAGE -1 (8 KÄFIGE)", 135, 428);

  // Spec bullets bottom-left
  ctx.fillStyle = "#1e293b";
  ctx.font = "700 28px monospace";
  ctx.fillText("• HONORAR: 10.000.000 €", 64, 680);
  ctx.fillText("• GEDÄCHTNIS-LÖSCHUNG: OK", 64, 730);
  ctx.fillText("• STATUS: TESTPERSON #01", 64, 780);
  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 32px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("ABGESCHLOSSEN · PHASE 1 & 2", 64, 855);

  // === RIGHT PAGE: LUKAS PHOTO + CHILLING RED STAMP ===
  const rx = W / 2 + 56;
  const rw = W / 2 - 112;

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 46px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CHEF-ARCHITEKT / ERBAUER", rx + rw / 2, 92);

  // Polaroid photo card
  const px = rx + 54;
  const py = 126;
  const pw = rw - 108;
  const ph = 490;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);

  // Photo inner frame with crisp neutral ID backdrop
  const ix = px + 22;
  const iy = py + 22;
  const iw = pw - 44;
  const ih = ph - 110;
  const bg = ctx.createLinearGradient(ix, iy, ix, iy + ih);
  bg.addColorStop(0, "#dbe7f3");
  bg.addColorStop(1, "#b8cadc");
  ctx.fillStyle = bg;
  ctx.fillRect(ix, iy, iw, ih);

  // Render pixel-exact Lukas (HERO_NO_BAG_CFG in ochre/yellow hoodie!) into offscreen 600x1000 canvas and crop bust!
  const charC = document.createElement("canvas");
  charC.width = 600;
  charC.height = 1000;
  const cctx = charC.getContext("2d")!;
  drawModernChar(cctx, HERO_NO_BAG_CFG, {
    expr: "neutral",
    armPose: "idle",
    view: "front",
    facing: 1,
    lookX: 0,
    lookY: 0,
    blink: false,
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();
  // Crop head + ochre hoodie shoulders cleanly inside ID portrait frame
  ctx.drawImage(charC, 75, 78, 450, 520, ix + 8, iy + 8, iw - 16, ih);
  ctx.restore();

  // Photo caption strip
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 32px monospace";
  ctx.textAlign = "center";
  ctx.fillText("LUKAS M. · ID #01", px + pw / 2, py + ph - 48);

  // Bold crimson handwritten note card pinned across bottom-right!
  ctx.save();
  ctx.translate(rx + rw / 2, 742);
  ctx.rotate(-0.045);
  ctx.fillStyle = "#fef08a";
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 14;
  ctx.fillRect(-265, -108, 530, 212);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#b91c1c";
  ctx.lineWidth = 8;
  ctx.strokeRect(-265, -108, 530, 212);

  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 54px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ER WEISS ES", 0, -34);
  ctx.fillText("SELBST NICHT MEHR.", 0, 36);
  ctx.restore();

  tex.needsUpdate = true;
}

export function paintCorridorMonitor(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  badge: string,
  title: string,
  status: string,
  color: string
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#07111e";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = color;
  ctx.fillRect(32, 34, 210, 56);
  ctx.fillStyle = "#07111e";
  ctx.font = "900 34px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badge, 137, 63);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "900 40px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(title, 34, 154);

  // Mini telemetry bars
  for (let i = 0; i < 8; i++) {
    const bh = 42 + ((i * 37) % 110);
    ctx.fillStyle = i === 7 ? "#ef4444" : color;
    ctx.fillRect(42 + i * 82, 370 - bh, 52, bh);
  }

  ctx.fillStyle = "#fde047";
  ctx.font = "800 32px monospace";
  ctx.fillText(status, 34, H - 54);

  tex.needsUpdate = true;
}
