import * as THREE from "three";
import timelineData from "../../../episodes/ep23-wagen-13/voice/timeline.json";

export const B23 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_23 = Array.from({ length: 40 }, (_, i) =>
  `s${String(i + 1).padStart(2, "0")}`,
) as readonly string[];

export type ShotKey23 = (typeof SHOT_KEYS_23)[number];

export function activeShot23(t: number): ShotKey23 {
  for (let i = SHOT_KEYS_23.length - 1; i >= 0; i--) {
    const k = SHOT_KEYS_23[i];
    if (t >= (B23[k] ?? 0) - 1e-4) return k;
  }
  return "s01";
}

export function shotBounds23(shot: ShotKey23): [number, number] {
  const idx = SHOT_KEYS_23.indexOf(shot);
  const t0 = B23[shot] ?? 0;
  const t1 =
    idx >= 0 && idx + 1 < SHOT_KEYS_23.length
      ? (B23[SHOT_KEYS_23[idx + 1]] ?? B23.total_dur)
      : B23.total_dur;
  return [t0, t1];
}

export function shotProgress23(t: number, shot: ShotKey23): number {
  const [t0, t1] = shotBounds23(shot);
  return Math.max(0, Math.min(1, (t - t0) / Math.max(0.05, t1 - t0)));
}

/** Move subtitles to top safe zone during clock/phone/tablet/rule macros & choice overlays! */
const SUB_TOP_SHOTS = new Set<string>([
  "s02", "s04", "s05", "s07", "s11", "s14", "s16",
  "s17", "s20", "s24", "s30", "s36", "s37",
]);

export function isSubTop23(t: number): boolean {
  return SUB_TOP_SHOTS.has(activeShot23(t));
}

export type ClockState = {
  timeText: string;       // "02:14" | "02:15" | "02:16" | "02:19"
  statusText: string;     // "GESPERRT" | "WARNUNG" | "FREI" | "ABKOPPLUNG 00:10"
  statusColor: "red" | "amber" | "green";
  countdownText?: string; // e.g. "00:10"
  carLabel?: string;      // "WAGEN 13"
};

export type ScreenBundle23 = {
  clockCanvas: HTMLCanvasElement;
  clockCtx: CanvasRenderingContext2D;
  clockTex: THREE.CanvasTexture;
  tabletCanvas: HTMLCanvasElement;
  tabletCtx: CanvasRenderingContext2D;
  tabletTex: THREE.CanvasTexture;
  doorSignCanvas: HTMLCanvasElement;
  doorSignCtx: CanvasRenderingContext2D;
  doorSignTex: THREE.CanvasTexture;
  dispose: () => void;
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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

export function createEp23Screens(): ScreenBundle23 {
  const clockCanvas = document.createElement("canvas");
  clockCanvas.width = 1024;
  clockCanvas.height = 384;
  const clockCtx = clockCanvas.getContext("2d")!;
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  clockTex.anisotropy = 4;

  const tabletCanvas = document.createElement("canvas");
  tabletCanvas.width = 768;
  tabletCanvas.height = 512;
  const tabletCtx = tabletCanvas.getContext("2d")!;
  const tabletTex = new THREE.CanvasTexture(tabletCanvas);
  tabletTex.colorSpace = THREE.SRGBColorSpace;
  tabletTex.anisotropy = 4;

  const doorSignCanvas = document.createElement("canvas");
  doorSignCanvas.width = 512;
  doorSignCanvas.height = 160;
  const doorSignCtx = doorSignCanvas.getContext("2d")!;
  const doorSignTex = new THREE.CanvasTexture(doorSignCanvas);
  doorSignTex.colorSpace = THREE.SRGBColorSpace;

  return {
    clockCanvas,
    clockCtx,
    clockTex,
    tabletCanvas,
    tabletCtx,
    tabletTex,
    doorSignCanvas,
    doorSignCtx,
    doorSignTex,
    dispose: () => {
      clockTex.dispose();
      tabletTex.dispose();
      doorSignTex.dispose();
    },
  };
}

/** Paint overhead ICE digital LED display (`WAGEN 13 · 02:14 · GESPERRT`). */
export function paintClockDisplay(screens: ScreenBundle23, st: ClockState) {
  const ctx = screens.clockCtx;
  const W = 1024;
  const H = 384;

  ctx.fillStyle = "#080b12";
  ctx.fillRect(0, 0, W, H);

  // Subtle LED matrix grid
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < H; y += 12) ctx.fillRect(0, y, W, 2);

  // Outer bezel
  const accent =
    st.statusColor === "green"
      ? "#32f288"
      : st.statusColor === "amber"
        ? "#ffbc2e"
        : "#ff2a3c";

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  roundRect(ctx, 16, 16, W - 32, H - 32, 22);
  ctx.stroke();

  // Top strip: WAGEN 13 + status pill
  ctx.fillStyle = "#94a6c2";
  ctx.font = "900 44px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(st.carLabel ?? "ICE · WAGEN 13", 54, 86);

  // Status badge right
  ctx.fillStyle = accent;
  roundRect(ctx, W - 440, 38, 390, 68, 12);
  ctx.fill();
  ctx.fillStyle = st.statusColor === "amber" ? "#1b1100" : "#0b0f17";
  ctx.font = "900 40px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(st.statusText, W - 245, 86);

  // Divider line
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(48, 126, W - 96, 3);

  // Giant glowing time digits
  ctx.textAlign = st.countdownText ? "left" : "center";
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24;
  ctx.font = "900 178px ui-monospace, 'SF Mono', Menlo, monospace";
  ctx.fillText(st.timeText, st.countdownText ? 68 : W / 2, 316);
  ctx.shadowBlur = 0;

  if (st.countdownText) {
    ctx.fillStyle = "rgba(255,42,60,0.22)";
    roundRect(ctx, W - 365, 162, 305, 174, 16);
    ctx.fill();
    ctx.strokeStyle = "#ff2a3c";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = "#ffccd1";
    ctx.font = "800 32px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ABKOPPLUNG", W - 212, 212);

    ctx.fillStyle = "#ff3346";
    ctx.font = "900 92px ui-monospace, 'SF Mono', Menlo, monospace";
    ctx.fillText(st.countdownText, W - 212, 308);
  }

  screens.clockTex.needsUpdate = true;
}

/** Paint in-world tablet / phone screen (`02:14` frozen clue or vestibule CCTV). */
export function paintTabletScreen(
  screens: ScreenBundle23,
  mode: "cctv" | "brandt_phone" | "weber_tablet",
  timeText: string,
  t: number,
) {
  const ctx = screens.tabletCtx;
  const W = 768;
  const H = 512;

  ctx.fillStyle = "#0b111c";
  ctx.fillRect(0, 0, W, H);

  if (mode === "cctv") {
    // Grainy monochrome vestibule CCTV feed
    ctx.fillStyle = "#18222e";
    ctx.fillRect(28, 28, W - 56, H - 56);
    // Perspective corridor bars
    ctx.strokeStyle = "rgba(180,220,255,0.25)";
    ctx.lineWidth = 5;
    ctx.strokeRect(210, 80, 348, 352);
    ctx.beginPath();
    ctx.moveTo(28, 28); ctx.lineTo(210, 80);
    ctx.moveTo(W - 28, 28); ctx.lineTo(558, 80);
    ctx.moveTo(28, H - 28); ctx.lineTo(210, 432);
    ctx.moveTo(W - 28, H - 28); ctx.lineTo(558, 432);
    ctx.stroke();

    // Scanlines
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    const sy = ((t * 110) % (H - 56)) + 28;
    ctx.fillRect(28, sy, W - 56, 8);
    for (let y = 32; y < H - 32; y += 14) {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(28, y, W - 56, 3);
    }

    // REC dot + camera ID
    ctx.fillStyle = "#ff2b3d";
    ctx.beginPath();
    ctx.arc(72, 74, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6f2ff";
    ctx.font = "900 32px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("LIVE · ÜBERGANG 13", 102, 85);

    ctx.textAlign = "right";
    ctx.fillStyle = "#76e3ff";
    ctx.fillText(timeText, W - 58, 85);
  } else {
    // Dark slate phone/tablet UI showing unmistakable giant frozen `02:14`!
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, mode === "weber_tablet" ? "#102138" : "#151a24");
    grad.addColorStop(1, "#070a10");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = mode === "weber_tablet" ? "#36e386" : "#ff4b55";
    ctx.lineWidth = 10;
    roundRect(ctx, 20, 20, W - 40, H - 40, 28);
    ctx.stroke();

    ctx.fillStyle = mode === "weber_tablet" ? "#9ff2c3" : "#ffb5b8";
    ctx.font = "800 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      mode === "weber_tablet" ? "DB · DIENST-TABLET · KEIN NETZ" : "KEIN SIGNAL · GESPERRT",
      W / 2,
      108,
    );

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = mode === "weber_tablet" ? "#4df59c" : "#ff4252";
    ctx.shadowBlur = 22;
    ctx.font = "900 205px ui-monospace, Menlo, monospace";
    ctx.fillText(timeText, W / 2, 342);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#8aa0bf";
    ctx.font = "700 32px system-ui, sans-serif";
    ctx.fillText("UHRZEIT EINGEFROREN", W / 2, 434);
  }

  screens.tabletTex.needsUpdate = true;
}

/** Paint glowing door indicator strip (`GESPERRT` / `WARNUNG` / `FREI`). */
export function paintDoorSign(
  screens: ScreenBundle23,
  text: string,
  color: "red" | "amber" | "green",
) {
  const ctx = screens.doorSignCtx;
  const W = 512;
  const H = 160;
  ctx.fillStyle = "#0a0d14";
  ctx.fillRect(0, 0, W, H);

  const hex = color === "green" ? "#2ee87f" : color === "amber" ? "#ffb829" : "#ff2838";
  ctx.fillStyle = hex;
  roundRect(ctx, 14, 14, W - 28, H - 28, 18);
  ctx.fill();

  ctx.fillStyle = "#090c12";
  ctx.font = "900 72px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, W / 2, 108);
  screens.doorSignTex.needsUpdate = true;
}
