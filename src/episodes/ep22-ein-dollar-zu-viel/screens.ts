import * as THREE from "three";
import timelineData from "../../../episodes/ep22-ein-dollar-zu-viel/voice/timeline.json";

export const B22 = timelineData as Record<string, number> & {
  total_dur: number;
  total_frames: number;
};

export const SHOT_KEYS_22 = Array.from({ length: 50 }, (_, i) =>
  `s${String(i + 1).padStart(2, "0")}`,
) as readonly string[];

export type ShotKey22 = (typeof SHOT_KEYS_22)[number];

export function activeShot22(t: number): ShotKey22 {
  for (let i = SHOT_KEYS_22.length - 1; i >= 0; i--) {
    const k = SHOT_KEYS_22[i];
    if (t >= (B22[k] ?? 0) - 1e-4) return k;
  }
  return "s01";
}

export function shotBounds22(shot: ShotKey22): [number, number] {
  const idx = SHOT_KEYS_22.indexOf(shot);
  const t0 = B22[shot] ?? 0;
  const t1 =
    idx >= 0 && idx + 1 < SHOT_KEYS_22.length
      ? (B22[SHOT_KEYS_22[idx + 1]] ?? B22.total_dur)
      : B22.total_dur;
  return [t0, t1];
}

export function shotProgress22(t: number, shot: ShotKey22): number {
  const [t0, t1] = shotBounds22(shot);
  return Math.max(0, Math.min(1, (t - t0) / Math.max(0.05, t1 - t0)));
}

/**
 * Switch subtitles to `position="top"` during keypad macros, full-screen scoreboard
 * inserts, and countdown timer macros so key dollar numbers & buttons stay 100% visible!
 */
const SUB_TOP_SHOTS = new Set<string>([
  "s01", "s03", "s06", "s09", "s10", "s13", "s16", "s17",
  "s24", "s25", "s29", "s34", "s36", "s38", "s39", "s44", "s45",
]);

export function isSubTop22(t: number): boolean {
  return SUB_TOP_SHOTS.has(activeShot22(t));
}

export type ScoreboardMode = "rule" | "proposal" | "roster" | "timer_macro";

export type ScoreboardState = {
  mode: ScoreboardMode;
  timerText: string;
  timerRed?: boolean;
  total: number;
  overLimit: boolean;
  amounts: number[]; // length 10
  highlightRows?: number[]; // 1-based indices (e.g. [2] or [1, 2, 3])
  highlightColor?: "red" | "gold" | "green";
  lockedRows?: number[]; // 1-based indices showing lock badge
  ruleProgress?: number; // 0..1 for "rule" mode
  proposalCount?: number; // 0..10 for "proposal" mode
};

export type TerminalState = {
  stationLabel: string; // e.g. "TERMINAL 01"
  subHeader: string;    // e.g. "DEIN BETRAG" or "REGEL · GESAMTSUMME"
  amountText: string;   // e.g. "$100.000" or "$1.000.001"
  amountColor: string;  // "#ffffff" | "#ff3a3a" | "#ffd646" | "#34e878"
  pillText: string;     // "LIMIT OK" | "LIMIT ÜBERSCHRITTEN" | "GESPERRT"
  pillRed: boolean;
  warningBanner?: string; // e.g. "WENN DU NACHGIBST: $99.999"
  activeKey?: string;     // "+1" | "-1" | "OK" | "5" | "1" | "9"
  keyPressed?: number;    // 0..1 press intensity
  showPaw?: boolean;
  pawTargetKey?: string;
  pawPress?: number;      // 0..1 (1 = touching key)
  pawTremble?: number;    // subtle shake for s45
};

export type Ep22Screens = {
  boardCanvas: HTMLCanvasElement;
  boardCtx: CanvasRenderingContext2D;
  boardTex: THREE.CanvasTexture;
  macroCanvas: HTMLCanvasElement;
  macroCtx: CanvasRenderingContext2D;
  macroTex: THREE.CanvasTexture;
  podiumCanvas: HTMLCanvasElement;
  podiumCtx: CanvasRenderingContext2D;
  podiumTex: THREE.CanvasTexture;
  dispose: () => void;
};

function fmtDollar(n: number): string {
  return "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function fmtNum(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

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

export function createEp22Screens(): Ep22Screens {
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = 1024;
  boardCanvas.height = 1536;
  const boardCtx = boardCanvas.getContext("2d")!;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 4;

  const macroCanvas = document.createElement("canvas");
  macroCanvas.width = 1024;
  macroCanvas.height = 768;
  const macroCtx = macroCanvas.getContext("2d")!;
  const macroTex = new THREE.CanvasTexture(macroCanvas);
  macroTex.colorSpace = THREE.SRGBColorSpace;
  macroTex.anisotropy = 4;

  const podiumCanvas = document.createElement("canvas");
  podiumCanvas.width = 512;
  podiumCanvas.height = 384;
  const podiumCtx = podiumCanvas.getContext("2d")!;
  const podiumTex = new THREE.CanvasTexture(podiumCanvas);
  podiumTex.colorSpace = THREE.SRGBColorSpace;
  podiumTex.anisotropy = 4;

  return {
    boardCanvas,
    boardCtx,
    boardTex,
    macroCanvas,
    macroCtx,
    macroTex,
    podiumCanvas,
    podiumCtx,
    podiumTex,
    dispose: () => {
      boardTex.dispose();
      macroTex.dispose();
      podiumTex.dispose();
    },
  };
}

export function paintScoreboard(screens: Ep22Screens, st: ScoreboardState) {
  const ctx = screens.boardCtx;
  const W = 1024;
  const H = 1536;

  // Deep obsidian OLED background with subtle radial backlight
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.34, 80, W * 0.5, H * 0.5, 900);
  if (st.mode === "timer_macro") {
    bg.addColorStop(0, "#240a10");
    bg.addColorStop(1, "#070910");
  } else if (st.mode === "proposal") {
    bg.addColorStop(0, "#241d0b");
    bg.addColorStop(1, "#080b12");
  } else if (st.overLimit) {
    bg.addColorStop(0, "#28090e");
    bg.addColorStop(1, "#080a11");
  } else {
    bg.addColorStop(0, "#082418");
    bg.addColorStop(1, "#070b11");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal scanlines for crisp LED texture
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < H; y += 8) {
    ctx.fillRect(0, y, W, 2);
  }

  // Outer glowing architectural bezel inside canvas
  ctx.strokeStyle = st.overLimit
    ? "#d92b38"
    : st.mode === "proposal"
      ? "#f0b930"
      : "#24d474";
  ctx.lineWidth = 10;
  roundRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.stroke();

  if (st.mode === "timer_macro") {
    // Extreme macro view of the giant red countdown clock (matching ref Shots #36 & #44)
    ctx.fillStyle = "#0b0d14";
    roundRect(ctx, 76, 360, W - 152, 420, 38);
    ctx.fill();
    ctx.strokeStyle = "#ff2b38";
    ctx.lineWidth = 14;
    ctx.shadowColor = "#ff2b38";
    ctx.shadowBlur = 36;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ff323e";
    ctx.font = "900 220px 'SF Mono', Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,40,56,0.75)";
    ctx.shadowBlur = 30;
    ctx.fillText(st.timerText, W * 0.5, 576);
    ctx.shadowBlur = 0;

    // Label beneath timer
    ctx.fillStyle = "#9aa7bf";
    ctx.font = "800 50px system-ui, -apple-system, sans-serif";
    ctx.fillText("VERBLEIBENDE ZEIT", W * 0.5, 290);

    // Hint of giant total peeking from bottom edge (green in s36, blood-red in s44!)
    ctx.fillStyle = st.overLimit ? "#ff3038" : "#22e076";
    ctx.font = "900 132px system-ui, -apple-system, sans-serif";
    ctx.fillText(fmtDollar(st.total), W * 0.5, 1180);

    ctx.fillStyle = st.overLimit ? "#8c1520" : "#0e5c32";
    roundRect(ctx, 140, 1290, W - 280, 96, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 46px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      st.overLimit ? "LIMIT ÜBERSCHRITTEN" : "IM LIMIT",
      W * 0.5,
      1338,
    );
    screens.boardTex.needsUpdate = true;
    return;
  }

  // --- Standard Top Header Bar (LIMIT $1.000.000 + TIMER) ---
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#8a99b3";
  ctx.font = "800 34px system-ui, -apple-system, sans-serif";
  ctx.fillText("LIMIT", 64, 58);

  ctx.fillStyle = "#eef4ff";
  ctx.font = "900 52px system-ui, -apple-system, sans-serif";
  ctx.fillText("$1.000.000", 64, 98);

  // Timer pill top-right
  const tBoxW = 280;
  const tBoxH = 104;
  const tBoxX = W - 64 - tBoxW;
  const tBoxY = 58;
  ctx.fillStyle = st.timerRed ? "#2a0910" : "#111726";
  roundRect(ctx, tBoxX, tBoxY, tBoxW, tBoxH, 18);
  ctx.fill();
  ctx.strokeStyle = st.timerRed ? "#ff2e3b" : "#3a4b6b";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = st.timerRed ? "#ff3844" : "#e2ecff";
  ctx.font = "900 64px 'SF Mono', Menlo, monospace";
  ctx.fillText(st.timerText, tBoxX + tBoxW * 0.5, tBoxY + tBoxH * 0.54);

  // Divider line
  ctx.strokeStyle = "rgba(180,205,245,0.16)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 192);
  ctx.lineTo(W - 64, 192);
  ctx.stroke();

  if (st.mode === "rule") {
    // Shot #03: Rule diagram with animated green->red limit progress bar
    const prog = Math.max(0, Math.min(1, st.ruleProgress ?? 0.65));
    const crossed = prog > 0.68;

    ctx.textAlign = "center";
    ctx.fillStyle = "#95a7c4";
    ctx.font = "800 44px system-ui, -apple-system, sans-serif";
    ctx.fillText("SPIELREGEL", W * 0.5, 290);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 104px system-ui, -apple-system, sans-serif";
    ctx.fillText("≤ $1.000.000", W * 0.5, 420);

    // Status pill
    ctx.fillStyle = crossed ? "#a61622" : "#11703e";
    roundRect(ctx, 130, 540, W - 260, 96, 18);
    ctx.fill();
    ctx.strokeStyle = crossed ? "#ff4a54" : "#38f08a";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 46px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      crossed ? "LIMIT ÜBERSCHRITTEN!" : "ALLE BEKOMMEN IHR GELD",
      W * 0.5,
      588,
    );

    // Progress track
    const barX = 96;
    const barY = 790;
    const barW = W - 192;
    const barH = 110;
    ctx.fillStyle = "#121826";
    roundRect(ctx, barX, barY, barW, barH, 20);
    ctx.fill();
    ctx.strokeStyle = "#364561";
    ctx.lineWidth = 4;
    ctx.stroke();

    const fillW = Math.max(24, barW * (0.28 + prog * 0.68));
    ctx.fillStyle = crossed ? "#e62632" : "#22d46e";
    roundRect(ctx, barX + 8, barY + 8, fillW - 16, barH - 16, 14);
    ctx.fill();

    // Vertical Limit Marker at 74%
    const limX = barX + barW * 0.74;
    ctx.strokeStyle = "#ffe047";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(limX, barY - 36);
    ctx.lineTo(limX, barY + barH + 36);
    ctx.stroke();

    ctx.fillStyle = "#ffe047";
    ctx.font = "900 38px system-ui, -apple-system, sans-serif";
    ctx.fillText("LIMIT", limX, barY - 64);

    ctx.fillStyle = "#8e9fb8";
    ctx.font = "800 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("SUMME ALLER 10 BETRÄGE", W * 0.5, barY + barH + 100);

    // Big bottom callout if crossed
    if (crossed) {
      ctx.fillStyle = "#ff404c";
      ctx.font = "900 72px system-ui, -apple-system, sans-serif";
      ctx.fillText("AUSZAHLUNG: $0", W * 0.5, 1210);
    } else {
      ctx.fillStyle = "#3ce88a";
      ctx.font = "900 62px system-ui, -apple-system, sans-serif";
      ctx.fillText("JEDER GEWINNT!", W * 0.5, 1210);
    }

    screens.boardTex.needsUpdate = true;
    return;
  }

  // --- Shared Main Total & Banner for "proposal" & "roster" ---
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (st.mode === "proposal") {
    ctx.fillStyle = "#f2c94c";
    ctx.font = "800 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("VORSCHLAG · FAIR TEILEN", W * 0.5, 255);

    ctx.fillStyle = "#ffd94a";
    ctx.font = "900 124px system-ui, -apple-system, sans-serif";
    ctx.shadowColor = "rgba(255,212,60,0.45)";
    ctx.shadowBlur = 24;
    ctx.fillText("$1.000.000", W * 0.5, 375);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#524010";
    roundRect(ctx, 130, 470, W - 260, 82, 16);
    ctx.fill();
    ctx.strokeStyle = "#ffd94a";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#fff5cc";
    ctx.font = "900 42px system-ui, -apple-system, sans-serif";
    ctx.fillText("JE $100.000 FÜR ALLE?", W * 0.5, 512);
  } else {
    ctx.fillStyle = "#8c9db8";
    ctx.font = "800 38px system-ui, -apple-system, sans-serif";
    ctx.fillText("ANGEFORDERT GESAMT", W * 0.5, 250);

    const totalCol = st.overLimit ? "#ff323e" : "#22e677";
    ctx.fillStyle = totalCol;
    ctx.font = "900 118px system-ui, -apple-system, sans-serif";
    ctx.shadowColor = st.overLimit ? "rgba(255,40,56,0.55)" : "rgba(32,230,118,0.5)";
    ctx.shadowBlur = 28;
    ctx.fillText(fmtDollar(st.total), W * 0.5, 372);
    ctx.shadowBlur = 0;

    ctx.fillStyle = st.overLimit ? "#8c131f" : "#0e6334";
    roundRect(ctx, 120, 466, W - 240, 86, 16);
    ctx.fill();
    ctx.strokeStyle = st.overLimit ? "#ff4a56" : "#3cf08c";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      st.overLimit ? "LIMIT ÜBERSCHRITTEN" : "IM LIMIT · AUSZAHLUNG OK",
      W * 0.5,
      510,
    );
  }

  // --- 2-Column 10-Player Roster Grid (01..05 left, 06..10 right) ---
  const hiSet = new Set(st.highlightRows ?? []);
  const lockSet = new Set(st.lockedRows ?? []);
  const propCount = st.proposalCount ?? 10;

  const colW = 430;
  const rowH = 148;
  const startY = 620;
  const leftX = 64;
  const rightX = W - 64 - colW;

  for (let i = 0; i < 10; i++) {
    const id = i + 1;
    const isRight = i >= 5;
    const row = i % 5;
    const x = isRight ? rightX : leftX;
    const y = startY + row * (rowH + 16);
    const val = st.amounts[i] ?? 100000;
    const isHi = hiSet.has(id);
    const isLocked = lockSet.has(id);
    const isProposalLit = st.mode === "proposal" && id <= propCount;

    // Row box
    ctx.fillStyle = isHi
      ? st.highlightColor === "green"
        ? "rgba(24,180,96,0.22)"
        : st.highlightColor === "gold"
          ? "rgba(245,196,48,0.20)"
          : "rgba(235,40,56,0.24)"
      : "rgba(20,28,44,0.78)";
    roundRect(ctx, x, y, colW, rowH, 16);
    ctx.fill();

    ctx.strokeStyle = isHi
      ? st.highlightColor === "green"
        ? "#35f089"
        : st.highlightColor === "gold"
          ? "#ffd84d"
          : "#ff404d"
      : isProposalLit
        ? "#e8be3a"
        : "rgba(130,155,196,0.22)";
    ctx.lineWidth = isHi ? 5 : 2.5;
    ctx.stroke();

    // Station ID badge
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isHi ? "#ffffff" : "#7e92b3";
    ctx.font = "900 42px 'SF Mono', Menlo, monospace";
    ctx.fillText(String(id).padStart(2, "0"), x + 24, y + rowH * 0.5);

    // Amount
    ctx.textAlign = "right";
    let amtColor = "#e8f0ff";
    if (st.mode === "proposal") {
      amtColor = isProposalLit ? "#ffd94a" : "#556480";
    } else if (val > 100000) {
      amtColor = "#ff404c";
    } else if (val < 100000) {
      amtColor = "#ffd94a";
    } else if (!st.overLimit) {
      amtColor = "#52f096";
    }
    ctx.fillStyle = amtColor;
    ctx.font = "900 48px 'SF Mono', Menlo, monospace";
    ctx.fillText(fmtNum(val), x + colW - (isLocked ? 64 : 24), y + rowH * 0.5);

    // Optional lock badge (Acts 4-5 for players 03..10 who locked their screens!)
    if (isLocked) {
      const lx = x + colW - 34;
      const ly = y + rowH * 0.5;
      ctx.fillStyle = "#19a862";
      roundRect(ctx, lx - 16, ly - 8, 32, 24, 5);
      ctx.fill();
      ctx.strokeStyle = "#7cf5b5";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(lx, ly - 9, 10, Math.PI, 0);
      ctx.stroke();
    }
  }

  screens.boardTex.needsUpdate = true;
}

const KEY_LAYOUT: Array<{ label: string; col: number; row: number; colSpan?: number; rowSpan?: number; color?: string }> = [
  { label: "1", col: 0, row: 0 },
  { label: "2", col: 1, row: 0 },
  { label: "3", col: 2, row: 0 },
  { label: "4", col: 0, row: 1 },
  { label: "5", col: 1, row: 1 },
  { label: "6", col: 2, row: 1 },
  { label: "7", col: 0, row: 2 },
  { label: "8", col: 1, row: 2 },
  { label: "9", col: 2, row: 2 },
  { label: "-1", col: 0, row: 3, color: "#783024" },
  { label: "0", col: 1, row: 3 },
  { label: "+1", col: 2, row: 3, color: "#8c2c24" },
  { label: "OK", col: 3, row: 0, rowSpan: 4, color: "#158f48" },
];

export function paintTerminal(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  W: number,
  H: number,
  st: TerminalState,
) {
  ctx.save();
  const s = W / 1024;
  ctx.scale(s, s);

  // Dark slate brushed console panel
  const bg = ctx.createLinearGradient(0, 0, 0, 768);
  bg.addColorStop(0, "#121a2b");
  bg.addColorStop(1, "#0a0f1a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 768);

  // Outer glowing border
  ctx.strokeStyle = st.pillRed ? "#d62936" : "#22c76a";
  ctx.lineWidth = 8;
  roundRect(ctx, 14, 14, 996, 740, 24);
  ctx.stroke();

  // Top Header: Station label (left) + Status Pill (right)
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#8da0be";
  ctx.font = "900 32px 'SF Mono', Menlo, monospace";
  ctx.fillText(st.stationLabel, 46, 56);

  const pillW = 390;
  const pillH = 52;
  const pillX = 1024 - 46 - pillW;
  const pillY = 30;
  ctx.fillStyle = st.pillRed ? "#9e1522" : "#0e753c";
  roundRect(ctx, pillX, pillY, pillW, pillH, 12);
  ctx.fill();
  ctx.strokeStyle = st.pillRed ? "#ff4c58" : "#3cf08c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px system-ui, -apple-system, sans-serif";
  ctx.fillText(st.pillText, pillX + pillW * 0.5, pillY + pillH * 0.52);

  // Sub-header & Main Dollar Readout
  ctx.textAlign = "center";
  ctx.fillStyle = "#9eb0cc";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText(st.subHeader, 512, 118);

  ctx.fillStyle = st.amountColor;
  ctx.font = "900 104px system-ui, -apple-system, sans-serif";
  ctx.shadowColor = st.amountColor;
  ctx.shadowBlur = 18;
  ctx.fillText(st.amountText, 512, 206);
  ctx.shadowBlur = 0;

  // Optional yellow dilemma warning bar (Shot #45: "WENN DU NACHGIBST: $99.999")
  let gridTop = 290;
  if (st.warningBanner) {
    ctx.fillStyle = "#4d3a08";
    roundRect(ctx, 46, 262, 932, 68, 12);
    ctx.fill();
    ctx.strokeStyle = "#ffd93b";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffe55c";
    ctx.font = "900 38px system-ui, -apple-system, sans-serif";
    ctx.fillText(st.warningBanner, 512, 297);
    gridTop = 348;
  }

  // Keypad Grid (4 columns x 4 rows)
  const gridLeft = 58;
  const gridW = 908;
  const gridH = 730 - gridTop;
  const gap = 16;
  const colW = (gridW - gap * 3) / 4;
  const rowH = (gridH - gap * 3) / 4;

  const keyCenters: Record<string, [number, number]> = {};

  for (const k of KEY_LAYOUT) {
    const kx = gridLeft + k.col * (colW + gap);
    const ky = gridTop + k.row * (rowH + gap);
    const kw = colW * (k.colSpan ?? 1) + gap * ((k.colSpan ?? 1) - 1);
    const kh = rowH * (k.rowSpan ?? 1) + gap * ((k.rowSpan ?? 1) - 1);
    keyCenters[k.label] = [kx + kw * 0.5, ky + kh * 0.5];

    const isAct = st.activeKey === k.label && (st.keyPressed ?? 0) > 0.05;
    const press = isAct ? (st.keyPressed ?? 0) : 0;

    // Tactile button bevel
    ctx.fillStyle = isAct
      ? k.label === "OK"
        ? "#29e878"
        : "#ff5a36"
      : k.color ?? "#1d273b";
    roundRect(ctx, kx, ky + press * 4, kw, kh - press * 4, 14);
    ctx.fill();

    ctx.strokeStyle = isAct ? "#fff4b8" : "rgba(180,206,245,0.28)";
    ctx.lineWidth = isAct ? 5 : 3;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = k.label === "OK"
      ? "900 54px system-ui, -apple-system, sans-serif"
      : "900 44px 'SF Mono', Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(k.label, kx + kw * 0.5, ky + kh * 0.5 + press * 3);

    // Impact glow ring when pressed
    if (press > 0.35) {
      ctx.strokeStyle = `rgba(255,235,120,${(1 - press * 0.5) * 0.85})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(kx + kw * 0.5, ky + kh * 0.5, 24 + press * 42, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // RIG-NATIVE MACRO BLACK-INK PAW (#1d1126, zero wrist, zero realistic skin fingers — AGENTS.md §3!)
  if (st.showPaw && st.pawTargetKey && keyCenters[st.pawTargetKey]) {
    const [tx, ty] = keyCenters[st.pawTargetKey];
    const press = Math.max(0, Math.min(1, st.pawPress ?? 0));
    const trem = st.pawTremble ?? 0;
    // Paw glides diagonally down-left onto the target key
    const px = tx + (1 - press) * 95 + trem;
    const py = ty + (1 - press) * 70 + trem * 0.6;
    const radius = 56 - press * 7;

    // Soft floating drop shadow beneath paw
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(px + 12 * (1 - press), py + 20 * (1 - press) + 8, radius * 1.05, radius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Signature round black-ink circle paw (#1d1126) with crisp subtle cyan/white top rim highlight
    ctx.fillStyle = "#1d1126";
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#4d5c82";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Painterly specular crescent on paw
    ctx.fillStyle = "rgba(180,210,255,0.22)";
    ctx.beginPath();
    ctx.ellipse(px - radius * 0.28, py - radius * 0.30, radius * 0.32, radius * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  tex.needsUpdate = true;
}

/** Generate a synchronous crisp CanvasTexture for each podium's front station number plate ("01".."10"). */
export function makeStationPlaqueTex(stationNum: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0e131e";
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = "#4c5f82";
  ctx.lineWidth = 8;
  roundRect(ctx, 10, 10, 236, 140, 14);
  ctx.stroke();

  ctx.fillStyle = "#e8f0ff";
  ctx.font = "900 94px 'SF Mono', Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(stationNum).padStart(2, "0"), 128, 84);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
