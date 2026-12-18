import * as THREE from "three";
import timelineData from "../../../episodes/ep17-schlafexperiment/voice/timeline.json";

export type ShotKey17 =
  | "s01" | "s02" | "s03" | "s04" | "s05" | "s06" | "s07" | "s08" | "s09" | "s10"
  | "s11" | "s12" | "s13" | "s14" | "s15" | "s16" | "s17" | "s18" | "s19" | "s20"
  | "s21" | "s22" | "s23" | "s24" | "s25" | "s26" | "s27" | "s28" | "s29" | "s30"
  | "s31" | "s32" | "s33" | "s34" | "s35" | "s36" | "s37" | "s38" | "s39" | "s40"
  | "s41" | "s42" | "s43" | "s44" | "s45" | "s46" | "s47" | "s48" | "s49" | "s50"
  | "s51" | "s52" | "s53" | "s54" | "s55" | "s56" | "s57" | "s58" | "s59" | "s60"
  | "s61" | "s62" | "s63" | "s64" | "s65" | "s66" | "s67" | "s68" | "s69" | "s70"
  | "s71" | "s72" | "s73" | "s74" | "s75" | "s76" | "s77" | "s78" | "s79" | "s80"
  | "s81" | "s82" | "s83" | "s84" | "s85" | "s86" | "s87" | "s88" | "s89" | "s90"
  | "s91" | "s92" | "s93" | "s94" | "s95" | "s96" | "s97" | "s98" | "s99" | "s100"
  | "s101" | "s102";

export const B17 = timelineData as Record<ShotKey17, number> & {
  total_dur: number;
  total_frames: number;
  acts: Record<string, { start_s: number; end_s: number; start_frame: number; end_frame: number; dur_s: number }>;
};

export const SHOT_KEYS_17: ShotKey17[] = Array.from(
  { length: 102 },
  (_, i) => `s${String(i + 1).padStart(2, "0")}` as ShotKey17
);

export function activeShot17(t: number): ShotKey17 {
  let cur: ShotKey17 = "s01";
  for (let i = 0; i < SHOT_KEYS_17.length; i++) {
    const k = SHOT_KEYS_17[i];
    if (t >= B17[k] - 1e-4) cur = k;
    else break;
  }
  return cur;
}

export function shotIndex17(shot: ShotKey17): number {
  return parseInt(shot.slice(1), 10);
}

export function shotProgress17(t: number, shot: ShotKey17): number {
  const idx = SHOT_KEYS_17.indexOf(shot);
  const t0 = B17[shot];
  const t1 = idx < SHOT_KEYS_17.length - 1 ? B17[SHOT_KEYS_17[idx + 1]] : B17.total_dur;
  return Math.max(0, Math.min(1, (t - t0) / Math.max(0.05, t1 - t0)));
}

/** Top header day badge text per shot (null during Roulette intro #01..#05). */
export function dayLabelForShot17(shot: ShotKey17, p: number): string | null {
  const n = shotIndex17(shot);
  if (n <= 5) return null;
  if (n <= 16) return "TAG 0";
  if (n === 17) return p < 0.35 ? "TAG 0" : "TAG 1";
  if (n <= 20) return "TAG 1";
  if (n === 21) return p < 0.42 ? "TAG 1" : "TAG 5";
  if (n <= 25) return "TAG 5";
  if (n <= 37) return "TAG 9";
  if (n === 38) return p < 0.5 ? "TAG 10" : "TAG 14";
  if (n <= 47) return "TAG 14";
  if (n <= 53) return "TAG 15 · 00:00";
  if (n === 100) return "TAG 0 · ERINNERUNG";
  return "TAG 15";
}

/** Shifts captions to top during lower-frame macro props so nothing important is covered. */
export function isSubTop17(shot: ShotKey17): boolean {
  const n = shotIndex17(shot);
  return [7, 9, 16, 18, 23, 26, 28, 29, 31, 33, 34, 36, 37, 38, 40, 41, 44, 48, 49, 50, 52, 62, 63, 68, 78, 85, 97, 98, 101].includes(n);
}

export function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { canvas, ctx, tex };
}

/** Vintage Soviet tear-off wall calendar ("TAG" + big bold number + optional ripping flap). */
export function drawCalendarTex(ctx: CanvasRenderingContext2D, w: number, h: number, dayNum: number, flipP = 0) {
  ctx.clearRect(0, 0, w, h);
  // Subtle drop shadow + cream card body
  ctx.fillStyle = "#181d18";
  ctx.fillRect(0, 0, w, h);
  const pad = 28;
  const cw = w - pad * 2;
  const ch = h - pad * 2;
  ctx.fillStyle = "#ebe6cf";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 14;
  ctx.fillRect(pad, pad, cw, ch);
  ctx.strokeRect(pad, pad, cw, ch);

  // Crimson header bar
  const hdrH = Math.round(ch * 0.24);
  ctx.fillStyle = "#9c261f";
  ctx.fillRect(pad, pad, cw, hdrH);
  ctx.strokeRect(pad, pad, cw, hdrH);

  // Binding metal rings
  ctx.fillStyle = "#2b2f2c";
  ctx.beginPath();
  ctx.arc(pad + cw * 0.26, pad + 24, 14, 0, Math.PI * 2);
  ctx.arc(pad + cw * 0.74, pad + 24, 14, 0, Math.PI * 2);
  ctx.fill();

  // Header "TAG"
  ctx.fillStyle = "#f4efe0";
  ctx.font = "900 84px -apple-system, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TAG", w / 2, pad + hdrH * 0.56);

  // Big bold number
  ctx.save();
  ctx.translate(w / 2, pad + hdrH + (ch - hdrH) * 0.52);
  if (flipP > 0.02 && flipP < 0.98) {
    const tilt = Math.sin(flipP * Math.PI) * 0.14;
    ctx.rotate(tilt);
    ctx.scale(1, 1 - Math.sin(flipP * Math.PI) * 0.12);
  }
  ctx.fillStyle = "#1b1c1a";
  ctx.font = "900 320px -apple-system, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(String(dayNum), 0, 12);
  ctx.restore();

  // Bottom torn paper grain lines
  ctx.strokeStyle = "rgba(40,42,35,0.16)";
  ctx.lineWidth = 3;
  for (let y = pad + hdrH + 40; y < pad + ch - 20; y += 64) {
    ctx.beginPath();
    ctx.moveTo(pad + 24, y);
    ctx.lineTo(pad + cw - 24, y);
    ctx.stroke();
  }
}

/** Taped cream warning sign: "KEIN KONTAKT MIT DEN PROBANDEN". */
export function drawNoContactSignTex(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#e9e3cd";
  ctx.fillRect(0, 0, w, h);
  // Subtle aged paper vignette
  const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.65);
  g.addColorStop(0, "rgba(255,252,240,0.25)");
  g.addColorStop(1, "rgba(110,98,74,0.28)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Outer charcoal border
  ctx.strokeStyle = "#1e1a18";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Red industrial accent stripe bottom
  ctx.fillStyle = "#a62920";
  ctx.fillRect(46, h - 54, w - 92, 16);

  ctx.fillStyle = "#1d1b18";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 84px Georgia, 'Times New Roman', serif";
  ctx.fillText("KEIN KONTAKT", w / 2, h * 0.34);
  ctx.font = "800 54px Georgia, 'Times New Roman', serif";
  ctx.fillText("MIT DEN PROBANDEN", w / 2, h * 0.65);
}

/** 5-Channel "KAMMER-MIKROFONE" VU meter panel + toggle switches. */
export function drawMicConsoleTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  levels: [number, number, number, number, number],
  activeToggle = -1
) {
  // Olive-slate brushed steel panel
  ctx.fillStyle = "#3c4338";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#171a16";
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Rivets
  ctx.fillStyle = "#252a23";
  for (let rx = 28; rx <= w - 28; rx += 120) {
    ctx.beginPath();
    ctx.arc(rx, 24, 6, 0, Math.PI * 2);
    ctx.arc(rx, h - 24, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Title engraving
  ctx.fillStyle = "#d9d4be";
  ctx.font = "800 38px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("KAMMER-MIKROFONE", w / 2, 74);

  // 5 staggered circular VU dials
  const positions = [
    [w * 0.14, 210],
    [w * 0.32, 265],
    [w * 0.50, 210],
    [w * 0.68, 265],
    [w * 0.86, 210],
  ];

  positions.forEach(([cx, cy], idx) => {
    const r = 68;
    // Bezel
    ctx.fillStyle = "#191c18";
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.fill();
    // Warm cream face
    ctx.fillStyle = "#ede8d0";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Red danger arc (right side)
    ctx.strokeStyle = "#b82a20";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 15, -Math.PI * 0.28, -Math.PI * 0.04);
    ctx.stroke();

    // Tick marks
    ctx.strokeStyle = "#22241f";
    ctx.lineWidth = 3;
    for (let k = 0; k <= 8; k++) {
      const a = -Math.PI * 0.85 + (k / 8) * Math.PI * 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22));
      ctx.lineTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.stroke();
    }

    // Needle angle driven by level [0..1]
    const lv = Math.max(0, Math.min(1, levels[idx]));
    const ang = -Math.PI * 0.84 + lv * Math.PI * 0.78;
    ctx.strokeStyle = lv > 0.78 ? "#c7241a" : "#1b1c18";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
    ctx.stroke();

    // Center cap
    ctx.fillStyle = "#242622";
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 8, 0, Math.PI * 2);
    ctx.fill();

    // Channel number below
    ctx.fillStyle = "#d9d4be";
    ctx.font = "700 28px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(idx + 1), cx, cy + r + 34);

    // Lower toggle switch slot
    const sx = cx;
    const sy = h - 108;
    ctx.fillStyle = "#1c1f1a";
    ctx.fillRect(sx - 18, sy - 38, 36, 76);
    const isUp = idx === activeToggle;
    ctx.fillStyle = isUp ? "#d9a94e" : "#888f80";
    ctx.fillRect(sx - 11, isUp ? sy - 30 : sy + 2, 22, 28);
  });
}

/** O2 Oxygen Meter + Live Scrolling Seismograph Paper Trace (#36, #37). */
export function drawO2MeterTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  needleLevel = 0.84
) {
  ctx.fillStyle = "#3d463c";
  ctx.fillRect(0, 0, w, h);

  // Top round O2 dial
  const cx = w / 2;
  const cy = h * 0.31;
  const r = w * 0.30;
  ctx.fillStyle = "#191c18";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efead4";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Red zone arc
  ctx.strokeStyle = "#bf2920";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 24, -0.35, 0.45);
  ctx.stroke();

  // Dial ticks
  ctx.strokeStyle = "#1c1e1a";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * 0.75 + (i / 14) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 28), cy + Math.sin(a) * (r - 28));
    ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.stroke();
  }

  ctx.fillStyle = "#1b1e1a";
  ctx.font = "900 56px monospace";
  ctx.textAlign = "center";
  ctx.fillText("O₂", cx, cy + 72);

  // Vibrating needle in red zone
  const vib = Math.sin(t * 28) * 0.04 + Math.cos(t * 17) * 0.025;
  const na = Math.PI * 0.78 + Math.min(1, needleLevel + vib) * Math.PI * 1.42;
  ctx.strokeStyle = "#191a17";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 24), cy + Math.sin(na) * (r - 24));
  ctx.stroke();
  ctx.fillStyle = "#191a17";
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  // Lower scrolling graph paper strip
  const gx = 32;
  const gy = h * 0.62;
  const gw = w - 64;
  const gh = h * 0.32;
  ctx.fillStyle = "#f2eedb";
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = "#1c1e1a";
  ctx.lineWidth = 8;
  ctx.strokeRect(gx, gy, gw, gh);

  // Faint horizontal ruled lines
  ctx.strokeStyle = "rgba(110,120,105,0.32)";
  ctx.lineWidth = 2;
  for (let y = gy + 24; y < gy + gh; y += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
  }

  // Intense ragged blue ink breathing waveform
  ctx.strokeStyle = "#203b8c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  const midY = gy + gh * 0.5;
  for (let x = 0; x <= gw; x += 4) {
    const phase = (x / gw) * 28.0 + t * 14.0;
    const wave =
      Math.sin(phase) * 0.45 +
      Math.sin(phase * 2.3 + 0.8) * 0.32 +
      Math.sin(phase * 4.7) * 0.22;
    const py = midY + wave * (gh * 0.40);
    if (x === 0) ctx.moveTo(gx + x, py);
    else ctx.lineTo(gx + x, py);
  }
  ctx.stroke();
}

/** 4-Channel EEG Brainwave Paper Chart (#78 & #97). */
export function drawEegChartTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  mode: "normal_to_flat" | "deep_sleep_to_flat",
  p: number
) {
  ctx.fillStyle = "#f3efe0";
  ctx.fillRect(0, 0, w, h);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(130,136,120,0.28)";
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Top header bar
  ctx.fillStyle = "#242923";
  ctx.fillRect(0, 0, w, 68);
  ctx.fillStyle = "#e6e2cc";
  ctx.font = "800 34px monospace";
  ctx.textAlign = "center";
  ctx.fillText("EEG · HIRNSTRÖME · PROBAND 04", w / 2, 46);

  // 4 ink traces scrolling left-to-right
  const flatThresholdX =
    mode === "normal_to_flat"
      ? (p < 0.45 ? 1.1 : Math.max(0.22, 1.0 - (p - 0.45) * 1.45))
      : (p < 0.62 ? 1.1 : Math.max(0.45, 1.0 - (p - 0.62) * 1.6));
  const deepSleepStart = mode === "deep_sleep_to_flat" ? Math.max(0.05, 0.85 - p * 1.15) : 2.0;

  ctx.strokeStyle = "#1c2d73";
  ctx.lineWidth = 4.5;
  for (let ch = 0; ch < 4; ch++) {
    const cy = 175 + ch * 185;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const xn = x / w;
      let amp = 0;
      if (xn >= flatThresholdX) {
        amp = 0;
      } else if (xn >= deepSleepStart) {
        // Slow smooth rolling deep-sleep delta waves!
        const ph = xn * 18.0 + t * 5.0 + ch * 1.1;
        amp = Math.sin(ph) * 62.0;
      } else {
        // Rapid active waking beta/alpha waves
        const ph = xn * 58.0 + t * 18.0 + ch * 2.3;
        amp =
          Math.sin(ph) * 24 +
          Math.sin(ph * 2.1 + ch) * 16 +
          Math.cos(ph * 3.7) * 9;
      }
      const py = cy + amp;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  // Dark steel frame border
  ctx.strokeStyle = "#1c1f1b";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);
}

/** Green Phosphor CRT Heart Monitor ("HF" — #64, #68, #98). */
export function drawEcgMonitorTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  flatline: boolean,
  flatProgress = 0
) {
  ctx.fillStyle = "#08170e";
  ctx.fillRect(0, 0, w, h);

  // Phosphor grid
  ctx.strokeStyle = "rgba(44, 148, 86, 0.24)";
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Header "HF" (Herzfrequenz) & BPM readout
  ctx.fillStyle = "#5aff9c";
  ctx.font = "800 54px monospace";
  ctx.textAlign = "left";
  ctx.fillText("HF", 38, 78);
  ctx.textAlign = "right";
  ctx.fillText(flatline && flatProgress > 0.2 ? "--" : "74", w - 38, 78);

  // Trace sweep
  const midY = h * 0.56;
  ctx.shadowColor = "#38ff85";
  ctx.shadowBlur = 18;
  ctx.strokeStyle = "#66ffaa";
  ctx.lineWidth = 7;
  ctx.beginPath();
  const sweepX = flatline ? Math.min(w - 20, w * (0.28 + flatProgress * 0.72)) : ((t * 0.65) % 1) * w;
  for (let x = 20; x <= sweepX; x += 3) {
    const xn = x / w;
    let dy = 0;
    if (!flatline || xn < 0.24) {
      const beat = (xn * 3.6) % 1;
      if (beat > 0.30 && beat < 0.36) dy = -26;
      else if (beat >= 0.36 && beat < 0.41) dy = 34;
      else if (beat >= 0.41 && beat < 0.46) dy = -128;
      else if (beat >= 0.46 && beat < 0.51) dy = 56;
      else if (beat >= 0.54 && beat < 0.64) dy = -22 * Math.sin(((beat - 0.54) / 0.1) * Math.PI);
    }
    if (x === 20) ctx.moveTo(x, midY + dy);
    else ctx.lineTo(x, midY + dy);
  }
  ctx.stroke();

  // Bright leading phosphor dot
  ctx.fillStyle = "#d9ffea";
  ctx.beginPath();
  ctx.arc(sweepX, midY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

/** Dad's Vintage Gold Wristwatch Dial (#33, #48). */
export function drawWatchDialTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hourAngle: number,
  minAngle: number
) {
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.44;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#d4a847";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1c1512";
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = "#f4eed8";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 12 hour markers
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#1c1814";
    ctx.lineWidth = i % 3 === 0 ? 10 : 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 28), cy + Math.sin(a) * (r - 28));
    ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.stroke();
  }

  // Hour hand
  ctx.strokeStyle = "#1b1815";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * (r * 0.52), cy + Math.sin(hourAngle) * (r * 0.52));
  ctx.stroke();

  // Minute hand
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minAngle) * (r * 0.78), cy + Math.sin(minAngle) * (r * 0.78));
  ctx.stroke();

  ctx.fillStyle = "#b88a28";
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
}

/** Roulette Pod Nameplate Plaque Texture (100% original German channel files). */
export function drawPodPlaqueTex(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  code: string,
  title: string,
  accent: string
) {
  ctx.fillStyle = "#15191c";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = accent;
  ctx.font = "800 32px monospace";
  ctx.textAlign = "center";
  ctx.fillText(code, w / 2, h * 0.36);

  ctx.fillStyle = "#f2efe4";
  ctx.font = "900 44px -apple-system, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(title, w / 2, h * 0.74);
}
