import * as THREE from "three";
import timelineData from "../../../episodes/ep21-aufzug-raub/voice/timeline.json";

export const B21 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_21 = [
  "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09",
  "s10", "s11", "s12", "s13", "s14", "s15", "s16", "s17",
  "s18", "s19", "s20", "s21", "s22", "s23", "s24", "s25",
  "s26", "s27", "s28", "s29", "s30", "s31",
  "s32", "s33", "s34", "s35", "s36", "s37", "s38", "s39", "s40", "s41", "s42", "s43",
] as const;

export type ShotKey21 = (typeof SHOT_KEYS_21)[number];

export function activeShot21(t: number): ShotKey21 {
  let cur: ShotKey21 = "s01";
  for (const k of SHOT_KEYS_21) {
    if (t >= B21[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotSpan21(k: ShotKey21): [number, number] {
  const idx = SHOT_KEYS_21.indexOf(k);
  const start = B21[k];
  const end = idx + 1 < SHOT_KEYS_21.length ? B21[SHOT_KEYS_21[idx + 1]] : B21.total_dur;
  return [start, end];
}

export function shotProgress21(t: number, k: ShotKey21): number {
  const [s, e] = shotSpan21(k);
  return Math.max(0, Math.min(1, (t - s) / Math.max(1e-4, e - s)));
}

/** Shifts subtitles to top safe-zone during macro LED/prop shots so numbers & props stay 100% unobstructed. */
const SUB_TOP_SHOTS = new Set<ShotKey21>([
  "s07", "s08", "s12", "s13", "s20", "s21", "s26", "s28", "s35", "s36", "s40",
]);

export function isSubTop21(shot: ShotKey21): boolean {
  return SUB_TOP_SHOTS.has(shot);
}

export type Ep21ScreenPack = {
  corridorSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  freightSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  summitBanner: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  fireBoxSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  brassPlaque: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  mainLed: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  floorStrip: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  lobbySign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  radioScreen: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  gpsModule: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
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

export function createEp21Screens(): Ep21ScreenPack {
  const corridorSign = mkSurf(1024, 256);
  const freightSign = mkSurf(1024, 256);
  const summitBanner = mkSurf(512, 1024);
  const fireBoxSign = mkSurf(512, 256);
  const brassPlaque = mkSurf(1024, 340);
  const mainLed = mkSurf(1024, 640);
  const floorStrip = mkSurf(512, 256);
  const lobbySign = mkSurf(1024, 256);
  const radioScreen = mkSurf(512, 384);
  const gpsModule = mkSurf(512, 320);

  // Paint every texture synchronously inside creation (never black in remotion still!)
  paintCorridorSign(corridorSign.ctx, corridorSign.tex);
  paintFreightSign(freightSign.ctx, freightSign.tex);
  paintSummitBanner(summitBanner.ctx, summitBanner.tex);
  paintFireBoxSign(fireBoxSign.ctx, fireBoxSign.tex);
  paintBrassPlaque(brassPlaque.ctx, brassPlaque.tex);
  paintMainLed(mainLed.ctx, mainLed.tex, {
    mode: "red",
    weightKg: 660,
    statusLine: "FAHRT GESPERRT",
    topLine: "LIMIT 600 KG · ÜBERGEWICHT",
  });
  paintFloorStrip(floorStrip.ctx, floorStrip.tex, "40", "red");
  paintLobbySign(lobbySign.ctx, lobbySign.tex);
  paintRadioScreen(radioScreen.ctx, radioScreen.tex, 0.5);
  paintGpsModule(gpsModule.ctx, gpsModule.tex, 0.5);

  return {
    corridorSign,
    freightSign,
    summitBanner,
    fireBoxSign,
    brassPlaque,
    mainLed,
    floorStrip,
    lobbySign,
    radioScreen,
    gpsModule,
    dispose: () => {
      corridorSign.tex.dispose();
      freightSign.tex.dispose();
      summitBanner.tex.dispose();
      fireBoxSign.tex.dispose();
      brassPlaque.tex.dispose();
      mainLed.tex.dispose();
      floorStrip.tex.dispose();
      lobbySign.tex.dispose();
      radioScreen.tex.dispose();
      gpsModule.tex.dispose();
    },
  };
}

export function paintCorridorSign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#141824";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#d9a94e";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = "#ff5a3c";
  ctx.font = "900 48px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ETAGE 40  ·  TECH-GIPFEL", W / 2, H * 0.33);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 76px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("AUFZUG 07", W / 2, H * 0.72);
  tex.needsUpdate = true;
}

export function paintFreightSign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#1c1f28";
  ctx.fillRect(0, 0, W, H);
  // Industrial amber stripe border
  ctx.strokeStyle = "#e8a82e";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.fillStyle = "#e8a82e";
  ctx.font = "900 42px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("NUR PERSONAL · EXPRESS", W / 2, H * 0.30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 74px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("LASTENAUFZUG", W / 2, H * 0.70);
  tex.needsUpdate = true;
}

export function paintSummitBanner(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#101a30");
  grad.addColorStop(0.55, "#19294a");
  grad.addColorStop(1, "#0d1424");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#e4b64c";
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, W - 32, H - 32);

  // Stylized geometric gold chip emblem
  ctx.strokeStyle = "#48d8ff";
  ctx.lineWidth = 8;
  ctx.strokeRect(W / 2 - 72, 160, 144, 144);
  ctx.fillStyle = "rgba(72,216,255,0.22)";
  ctx.fillRect(W / 2 - 48, 184, 96, 96);
  ctx.fillStyle = "#e4b64c";
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(W / 2 + i * 26 - 4, 134, 8, 26);
    ctx.fillRect(W / 2 + i * 26 - 4, 304, 8, 26);
  }

  ctx.fillStyle = "#e4b64c";
  ctx.font = "900 54px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TECH", W / 2, 460);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 62px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("GIPFEL", W / 2, 535);
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "800 42px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("ETAGE 40", W / 2, 645);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("KEYNOTE · VIP", W / 2, 740);
  tex.needsUpdate = true;
}

export function paintFireBoxSign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#b8141a";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 62px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FEUERALARM", W / 2, H * 0.52);
  tex.needsUpdate = true;
}

export function paintBrassPlaque(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#7a5b28");
  grad.addColorStop(0.45, "#dfba66");
  grad.addColorStop(1, "#6b4c1e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#181410";
  ctx.fillRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = "#e8c468";
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Corner brass screws
  ctx.fillStyle = "#d9b458";
  for (const [rx, ry] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#f7dc92";
  ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AUFZUG 07", W / 2, H * 0.36);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 58px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("MAX. 600 KG  ·  8 PERSONEN", W / 2, H * 0.72);
  tex.needsUpdate = true;
}

export function paintMainLed(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  opts: {
    mode: "amber" | "red" | "green";
    weightKg: number;
    topLine: string;
    statusLine: string;
    countdownStr?: string;
    flashPhase?: number;
  },
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isRed = opts.mode === "red";
  const isGreen = opts.mode === "green";
  const pulse = opts.flashPhase !== undefined ? 0.5 + 0.5 * Math.sin(opts.flashPhase) : 1;

  ctx.fillStyle = isRed ? "#1e0508" : isGreen ? "#061c12" : "#12151e";
  ctx.fillRect(0, 0, W, H);

  // Outer bezel frame
  const borderCol = isRed ? "#ff2834" : isGreen ? "#34f59a" : "#f0b43c";
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // Subtle horizontal LED scanlines
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 3);

  // Header strip
  ctx.fillStyle = isRed
    ? `rgba(255, 36, 48, ${(0.22 + 0.16 * pulse).toFixed(2)})`
    : isGreen
      ? "rgba(42, 235, 146, 0.22)"
      : "rgba(240, 180, 60, 0.18)";
  ctx.fillRect(28, 28, W - 56, 108);

  ctx.fillStyle = isRed ? "#ff9ca2" : isGreen ? "#a8ffd8" : "#ffe29c";
  ctx.font = "900 46px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.topLine, W / 2, 84);

  // Giant central weight readout
  ctx.fillStyle = isRed ? "#ff3540" : isGreen ? "#3ef5a3" : "#ffca52";
  ctx.font = "900 212px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${Math.round(opts.weightKg)} KG`, W / 2, 315);

  // Bottom status bar (with optional 00:40 timer pill)
  ctx.fillStyle = isRed ? "#9e0c18" : isGreen ? "#0e6b44" : "#3a2e16";
  ctx.fillRect(38, 468, W - 76, 124);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(38, 468, W - 76, 124);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 62px -apple-system, BlinkMacSystemFont, sans-serif";
  const bottomTxt = opts.countdownStr ? `${opts.statusLine}  ·  ${opts.countdownStr}` : opts.statusLine;
  ctx.fillText(bottomTxt, W / 2, 532);

  tex.needsUpdate = true;
}

export function paintFloorStrip(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  floorStr: string,
  colorMode: "amber" | "red" | "green",
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#0e1018";
  ctx.fillRect(0, 0, W, H);
  const col = colorMode === "red" ? "#ff3038" : colorMode === "green" ? "#3ef5a3" : "#ffbf47";
  ctx.strokeStyle = col;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.fillStyle = col;
  ctx.font = "900 132px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(floorStr, W / 2, H * 0.54);
  tex.needsUpdate = true;
}

export function paintLobbySign(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#101726";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#e4b95a";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.fillStyle = "#e4b95a";
  ctx.font = "900 44px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ERDGESCHOSS  ·  HAUPTAUSGANG", W / 2, H * 0.34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("LOBBY", W / 2, H * 0.72);
  tex.needsUpdate = true;
}

export function paintRadioScreen(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture, wavePhase: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#091814";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#3ef5a3";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = "#3ef5a3";
  ctx.font = "900 44px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FUNK · LEITSTELLE", W / 2, 76);

  // Waveform bars
  for (let i = 0; i < 16; i++) {
    const h = 24 + Math.abs(Math.sin(wavePhase * 8 + i * 0.72)) * 96;
    ctx.fillStyle = i % 3 === 0 ? "#ffe066" : "#3ef5a3";
    ctx.fillRect(46 + i * 26, 200 - h / 2, 16, h);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 46px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("FEHLALARM 40. OG", W / 2, 326);
  tex.needsUpdate = true;
}

export function paintGpsModule(ctx: CanvasRenderingContext2D, tex: THREE.CanvasTexture, blink: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = "#0a1714";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#2cf298";
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = blink > 0.45 ? "#2cf298" : "#115e3d";
  ctx.beginPath();
  ctx.arc(82, 92, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 56px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("GPS AKTIV", 132, 112);

  ctx.fillStyle = "#8afcd0";
  ctx.font = "800 40px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SIGNAL → POLIZEI", W / 2, 236);
  tex.needsUpdate = true;
}
