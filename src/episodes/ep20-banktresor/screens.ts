import * as THREE from "three";
import timelineData from "../../../episodes/ep20-banktresor/voice/timeline.json";

export const B20 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_20 = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09",
  "s10", "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19",
  "s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28",
  "s29", "s30", "s31", "s32", "s33", "s34", "s35", "s36", "s37", "s38",
  "s39", "s40", "s41", "s42", "s43", "s44", "s45", "s46", "s47", "s48", "s49", "s50",
] as const;

export type ShotKey20 = (typeof SHOT_KEYS_20)[number];

export function activeShot20(t: number): ShotKey20 {
  let cur: ShotKey20 = "s01";
  for (const k of SHOT_KEYS_20) {
    if (t >= B20[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotSpan20(k: ShotKey20): [number, number] {
  const idx = SHOT_KEYS_20.indexOf(k);
  const start = B20[k];
  const end = idx + 1 < SHOT_KEYS_20.length ? B20[SHOT_KEYS_20[idx + 1]] : B20.total_dur;
  return [start, end];
}

export function shotProgress20(t: number, k: ShotKey20): number {
  const [s, e] = shotSpan20(k);
  return Math.max(0, Math.min(1, (t - s) / Math.max(1e-4, e - s)));
}

/** Shifts subtitles to top safe-zone during macro LED, suitcase, UV banknote, key-fob, trunk, or CCTV shots. */
const SUB_TOP_SHOTS_20 = new Set<ShotKey20>([
  "s01", "s02", "s06", "s07", "s12", "s13", "s14", "s16", "s17", "s19", "s20", "s21", "s22", "s23",
  "s26", "s27", "s28", "s29", "s30", "s32", "s33", "s35", "s36", "s37", "s41", "s42", "s43", "s44",
  "s45", "s46", "s50",
]);

export function isSubTop20(shot: ShotKey20): boolean {
  return SUB_TOP_SHOTS_20.has(shot);
}

type Surf = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
};

export type Ep20ScreenPack = {
  vaultHeader: Surf;
  vaultMainLed: Surf;
  scannerTablet: Surf;
  uvBanknote: Surf;
  chuteTimer: Surf;
  phoneCctv: Surf;
  caseTags: Surf[];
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

export function createEp20Screens(): Ep20ScreenPack {
  const vaultHeader = mkSurf(1024, 240);
  const vaultMainLed = mkSurf(1280, 640);
  const scannerTablet = mkSurf(640, 480);
  const uvBanknote = mkSurf(1024, 512);
  const chuteTimer = mkSurf(512, 256);
  const phoneCctv = mkSurf(640, 1120);
  const caseTags = Array.from({ length: 10 }, () => mkSurf(256, 128));

  // Paint every texture synchronously on creation (never blank in remotion still!)
  paintVaultHeader(vaultHeader.ctx, vaultHeader.tex, false);
  paintVaultMainLed(vaultMainLed.ctx, vaultMainLed.tex, {
    mode: "counting",
    amountStr: "9.840.000 €",
    headline: "10 KOFFER · PRÜFUNG",
    timerStr: "10:00",
    subLine: "TRESOR 01 · SCANNER AKTIV",
  });
  paintScannerTablet(scannerTablet.ctx, scannerTablet.tex, false, "9.840.000 €");
  paintUvBanknote(uvBanknote.ctx, uvBanknote.tex, true);
  paintChuteTimer(chuteTimer.ctx, chuteTimer.tex, "00:10");
  paintPhoneCctv(phoneCctv.ctx, phoneCctv.tex, 0);
  caseTags.forEach((s, i) => paintCaseTag(s.ctx, s.tex, i + 1, false));

  return {
    vaultHeader,
    vaultMainLed,
    scannerTablet,
    uvBanknote,
    chuteTimer,
    phoneCctv,
    caseTags,
    dispose: () => {
      vaultHeader.tex.dispose();
      vaultMainLed.tex.dispose();
      scannerTablet.tex.dispose();
      uvBanknote.tex.dispose();
      chuteTimer.tex.dispose();
      phoneCctv.tex.dispose();
      caseTags.forEach((s) => s.tex.dispose());
    },
  };
}

export function paintVaultHeader(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  alarmRed: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#101622";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = alarmRed ? "#ef4444" : "#d4a33a";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  // Left gold/crimson badge
  ctx.fillStyle = alarmRed ? "#b91c1c" : "#d4a33a";
  ctx.fillRect(28, 28, 315, H - 56);
  ctx.fillStyle = alarmRed ? "#ffffff" : "#111827";
  ctx.font = "900 46px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TRESOR 01", 185, H / 2);

  // Right title
  ctx.fillStyle = alarmRed ? "#fca5a5" : "#e2e8f0";
  ctx.font = "800 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(alarmRed ? "SPERRALARM · VERRIEGELT" : "ZENTRALBANK · HOCHSICHERHEIT", 374, H / 2 - 22);

  ctx.fillStyle = alarmRed ? "#ef4444" : "#facc15";
  ctx.font = "700 28px monospace";
  ctx.fillText(alarmRed ? "STATUS: LOCKDOWN AKTIV" : "40T STAHLTÜR · SEKTOR A-01", 374, H / 2 + 34);

  tex.needsUpdate = true;
}

export function paintVaultMainLed(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  opts: {
    mode: "counting" | "alarm" | "uv";
    amountStr: string;
    headline: string;
    timerStr: string;
    subLine: string;
    flash?: boolean;
  }
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isRed = opts.mode === "alarm";
  const isUv = opts.mode === "uv";

  ctx.fillStyle = isRed ? (opts.flash ? "#2c0609" : "#190406") : isUv ? "#071026" : "#08141c";
  ctx.fillRect(0, 0, W, H);

  // Scanline texture
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < H; y += 8) {
    ctx.fillRect(0, y, W, 3);
  }

  // Outer bezel frame
  ctx.strokeStyle = isRed ? "#ef4444" : isUv ? "#38bdf8" : "#22c55e";
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Top header ribbon
  ctx.fillStyle = isRed ? "#b91c1c" : isUv ? "#1d4ed8" : "#15803d";
  ctx.fillRect(36, 36, W - 72, 84);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.subLine, W / 2, 78);

  // Giant amount readout
  ctx.fillStyle = isRed ? "#ff4d4d" : isUv ? "#60a5fa" : "#4ade80";
  ctx.font = "900 132px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(opts.amountStr, W / 2, 245);

  // Bold warning / status headline
  ctx.fillStyle = isRed ? "#fde047" : "#e2e8f0";
  ctx.font = "900 72px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(opts.headline, W / 2, 382);

  // Bottom countdown bar
  ctx.fillStyle = isRed ? "#450a0a" : "#0f2433";
  ctx.fillRect(64, 456, W - 128, 124);
  ctx.strokeStyle = isRed ? "#f87171" : "#38bdf8";
  ctx.lineWidth = 5;
  ctx.strokeRect(64, 456, W - 128, 124);

  ctx.fillStyle = isRed ? "#fecaca" : "#93c5fd";
  ctx.font = "800 42px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(isRed ? "POLIZEI TRIFFT EIN IN:" : "ZEITFENSTER TRESOR:", 104, 518);

  ctx.fillStyle = isRed ? "#ffffff" : "#4ade80";
  ctx.font = "900 78px monospace";
  ctx.textAlign = "right";
  ctx.fillText(opts.timerStr, W - 104, 520);

  tex.needsUpdate = true;
}

export function paintScannerTablet(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  alarmRed: boolean,
  amountStr: string
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = alarmRed ? "#1e0508" : "#071820";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = alarmRed ? "#ef4444" : "#22d3ee";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = alarmRed ? "#dc2626" : "#0e7490";
  ctx.fillRect(24, 24, W - 48, 66);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(alarmRed ? "ALARM · FEHLBETRAG!" : "GELDSCANNER v4.2", W / 2, 57);

  ctx.fillStyle = alarmRed ? "#ff5555" : "#4ade80";
  ctx.font = "900 74px monospace";
  ctx.fillText(amountStr, W / 2, 188);

  ctx.fillStyle = alarmRed ? "#fde047" : "#bae6fd";
  ctx.font = "900 42px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText(alarmRed ? "-1.000.000 € FEHLT" : "10 KOFFER OK", W / 2, 286);

  // 10 mini suitcase bars
  for (let i = 0; i < 10; i++) {
    const bx = 42 + i * 56;
    const isEmpty = alarmRed && i === 9;
    ctx.fillStyle = isEmpty ? "#ef4444" : alarmRed ? "#f59e0b" : "#22c55e";
    ctx.fillRect(bx, 344, 44, isEmpty ? 28 : 88);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 20px monospace";
    ctx.fillText(`${i + 1}`, bx + 22, 452);
  }

  tex.needsUpdate = true;
}

export function paintUvBanknote(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  uvMode: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Base stylized 500 EUR bill (purple-violet in normal light, eerie glowing flat paper under UV)
  const g = ctx.createLinearGradient(0, 0, W, H);
  if (uvMode) {
    g.addColorStop(0, "#1c2d6e");
    g.addColorStop(0.5, "#283e8f");
    g.addColorStop(1, "#18245c");
  } else {
    g.addColorStop(0, "#d8b4e2");
    g.addColorStop(0.5, "#c084cf");
    g.addColorStop(1, "#9d5eb0");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Ornate border
  ctx.strokeStyle = uvMode ? "#60a5fa" : "#581c87";
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Left watermark zone — completely EMPTY dashed box under UV!
  ctx.fillStyle = uvMode ? "rgba(186,230,253,0.14)" : "rgba(255,255,255,0.22)";
  ctx.fillRect(70, 74, 240, H - 148);
  ctx.strokeStyle = uvMode ? "#f87171" : "#6b21a8";
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(70, 74, 240, H - 148);
  ctx.setLineDash([]);

  // Huge 500 numerals
  ctx.fillStyle = uvMode ? "#93c5fd" : "#4c1d95";
  ctx.font = "900 132px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillText("500", W - 76, 62);

  ctx.font = "800 52px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("EURO", W - 76, 200);

  // Missing security thread center line
  ctx.strokeStyle = uvMode ? "#ef4444" : "rgba(60,20,80,0.25)";
  ctx.lineWidth = 6;
  ctx.setLineDash([12, 16]);
  ctx.beginPath();
  ctx.moveTo(465, 44);
  ctx.lineTo(465, H - 44);
  ctx.stroke();
  ctx.setLineDash([]);

  if (uvMode) {
    // Glowing UV revelation stamp!
    ctx.save();
    ctx.translate(W * 0.52, H * 0.56);
    ctx.rotate(-0.14);
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 12;
    ctx.strokeRect(-270, -76, 540, 152);
    ctx.fillStyle = "rgba(244,63,94,0.20)";
    ctx.fillRect(-270, -76, 540, 152);
    ctx.fillStyle = "#fde047";
    ctx.font = "900 76px -apple-system, Helvetica Neue, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SPIELGELD!", 0, -14);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "800 32px monospace";
    ctx.fillText("KEINE UV-FASERN · FÄLSCHUNG", 0, 46);
    ctx.restore();
  }

  tex.needsUpdate = true;
}

export function paintChuteTimer(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  timeStr: string
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#160305";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = "#fca5a5";
  ctx.font = "800 32px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GELDSCHACHT · SPERRE", W / 2, 54);

  ctx.fillStyle = "#ff3b3b";
  ctx.font = "900 128px monospace";
  ctx.fillText(timeStr, W / 2, 168);

  tex.needsUpdate = true;
}

export function paintPhoneCctv(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  tPulse: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#0b111c";
  ctx.fillRect(0, 0, W, H);

  // Header status bar
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(48, 46, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 32px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("LIVE · CAM-01 TRESOR", 78, 46);

  // Surveillance viewport
  ctx.fillStyle = "#161b26";
  ctx.fillRect(28, 120, W - 56, 610);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 120, W - 56, 610);

  // Stylized locked vault door in CCTV view
  ctx.fillStyle = "#2b3547";
  ctx.fillRect(150, 180, 340, 420);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(320, 390, 96, 0, Math.PI * 2);
  ctx.stroke();

  // 4 frantic crew silhouettes banging on the locked vault door!
  const shake = Math.sin(tPulse * 18) * 6;
  const crewX = [175, 265, 365, 455];
  crewX.forEach((cx, i) => {
    const dy = (i % 2 === 0 ? 1 : -1) * shake;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx, 515 + dy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 32, 545 + dy, 64, 150);
  });

  // CCTV scanlines
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let y = 120; y < 730; y += 10) {
    ctx.fillRect(28, y, W - 56, 3);
  }

  // Red LOCKED stamp across feed
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(46, 764, W - 92, 124);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TRESOR VERRIEGELT", W / 2, 810);
  ctx.fillStyle = "#fde047";
  ctx.font = "800 30px monospace";
  ctx.fillText("AUSSENSPERRE AKTIV", W / 2, 858);

  // Bottom police arrival bar
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(46, 920, W - 92, 130);
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 6;
  ctx.strokeRect(46, 920, W - 92, 130);
  ctx.fillStyle = "#60a5fa";
  ctx.font = "900 36px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.fillText("POLIZEI EINGETROFFEN", W / 2, 968);
  ctx.fillStyle = "#f87171";
  ctx.font = "800 30px monospace";
  ctx.fillText("EINHEITEN VOR ORT · 00:00", W / 2, 1018);

  tex.needsUpdate = true;
}

export function paintCaseTag(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  num: number,
  emptyAlert: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = emptyAlert ? "#7f1d1d" : "#1e293b";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = emptyAlert ? "#ef4444" : "#d4a33a";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  ctx.fillStyle = emptyAlert ? "#fde047" : "#f8fafc";
  ctx.font = "900 58px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`#${String(num).padStart(2, "0")}`, W / 2, H / 2 - (emptyAlert ? 14 : 0));

  if (emptyAlert) {
    ctx.fillStyle = "#fca5a5";
    ctx.font = "900 28px -apple-system, Helvetica Neue, Arial, sans-serif";
    ctx.fillText("LEER!", W / 2, H - 28);
  }
  tex.needsUpdate = true;
}
