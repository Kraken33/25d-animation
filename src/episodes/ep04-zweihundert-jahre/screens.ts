import * as THREE from "three";

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

export type Ep04Act1Textures = {
  podSign: THREE.CanvasTexture;
  timerScreen: ReturnType<typeof makeCanvas>;
  sysCyanScreen: ReturnType<typeof makeCanvas>;
  sysRedScreen: ReturnType<typeof makeCanvas>;
  podMetal: THREE.CanvasTexture;
  dispose: () => void;
};

/** Shot #03: Weathered red-striped hazard plaque "KAPSEL 118 / NICHT WECKEN" */
function buildPodSignTexture(): THREE.CanvasTexture {
  const { canvas, ctx, tex } = makeCanvas(1024, 384);
  const w = canvas.width;
  const h = canvas.height;

  // Metallic grey-blue weathered plate
  ctx.fillStyle = "#8a96a6";
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical grime streaks
  const grd = ctx.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, "rgba(20, 32, 52, 0.22)");
  grd.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
  grd.addColorStop(1, "rgba(12, 20, 36, 0.28)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, w, h);

  // Top & bottom red-white diagonal hazard stripes
  const stripeH = 44;
  const drawStripes = (y0: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, w, stripeH);
    ctx.clip();
    ctx.fillStyle = "#c2c9d2";
    ctx.fillRect(0, y0, w, stripeH);
    ctx.fillStyle = "#8f2027";
    for (let x = -stripeH * 2; x < w + stripeH * 2; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + stripeH);
      ctx.lineTo(x + 34, y0 + stripeH);
      ctx.lineTo(x + 34 + stripeH, y0);
      ctx.lineTo(x + stripeH, y0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawStripes(0);
  drawStripes(h - stripeH);

  // Inner dark metallic frame lines
  ctx.strokeStyle = "#263244";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.strokeStyle = "rgba(20, 28, 42, 0.55)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, stripeH);
  ctx.lineTo(w, stripeH);
  ctx.moveTo(0, h - stripeH);
  ctx.lineTo(w, h - stripeH);
  ctx.stroke();

  // Corner bolts
  const bolts = [
    [34, stripeH + 28],
    [w - 34, stripeH + 28],
    [34, h - stripeH - 28],
    [w - 34, h - stripeH - 28],
  ];
  for (const [bx, by] of bolts) {
    ctx.fillStyle = "#3a4556";
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#18202c";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Sub-label: KAPSEL 118
  ctx.fillStyle = "#2b3748";
  ctx.font = `900 44px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KAPSEL 118", w * 0.5, 114);

  // Main red stamped warning: NICHT WECKEN
  ctx.fillStyle = "#8a161c";
  ctx.font = `900 112px "Arial Black", system-ui, sans-serif`;
  ctx.fillText("NICHT WECKEN", w * 0.5, 232);

  // Subtle distress scratches over paint
  ctx.fillStyle = "rgba(138, 150, 166, 0.25)";
  for (let i = 0; i < 45; i++) {
    const sx = (i * 197) % w;
    const sy = stripeH + ((i * 73) % (h - stripeH * 2));
    ctx.fillRect(sx, sy, 6 + (i % 14), 2 + (i % 3));
  }

  tex.needsUpdate = true;
  return tex;
}

/** Brushed dark-slate metallic panel texture for cryo pods & bunker bulkheads */
function buildPodMetalTexture(): THREE.CanvasTexture {
  const { canvas, ctx, tex } = makeCanvas(512, 512);
  ctx.fillStyle = "#2b425e";
  ctx.fillRect(0, 0, 512, 512);

  // Fine brushed horizontal grain
  for (let y = 0; y < 512; y += 3) {
    const a = 0.02 + ((y * 17) % 10) * 0.004;
    ctx.fillStyle = y % 6 === 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`;
    ctx.fillRect(0, y, 512, 2);
  }
  // Crisp panel seam border
  ctx.strokeStyle = "rgba(8, 14, 28, 0.55)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Shot #05: Red LED countdown panel "BIS AUSGANGSSPERRUNG / 08:00 -> 07:59 -> 07:57" */
export function paintTimerScreen(
  pack: ReturnType<typeof makeCanvas>,
  timeText: string,
  t: number
) {
  const { ctx, canvas, tex } = pack;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#0b070a";
  ctx.fillRect(0, 0, w, h);

  // Subtle crimson LED radial wash
  const pulse = 0.22 + 0.08 * Math.sin(t * 7.5);
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.58, 12, w * 0.5, h * 0.58, w * 0.48);
  grad.addColorStop(0, `rgba(255, 58, 42, ${pulse})`);
  grad.addColorStop(1, "rgba(10, 4, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Outer red glowing frame
  ctx.strokeStyle = "#e03b2c";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Header line
  ctx.fillStyle = "#f2a08c";
  ctx.font = `800 44px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BIS AUSGANGSSPERRUNG", w * 0.5, 86);

  // Giant glowing red digits
  ctx.save();
  ctx.shadowColor = "rgba(255, 52, 36, 0.9)";
  ctx.shadowBlur = 34;
  ctx.fillStyle = "#ff4430";
  ctx.font = `900 186px "Menlo", "Courier New", monospace`;
  ctx.fillText(timeText, w * 0.5, 250);
  ctx.restore();

  // Subtle scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
  tex.needsUpdate = true;
}

/** Shot #06 & #07: Bunker System Warning Wall Screen (cyan shutdown OR crimson deadly surface) */
export function paintSystemWarningScreen(
  pack: ReturnType<typeof makeCanvas>,
  mode: "cyan_shutdown" | "red_deadly",
  t: number
) {
  const { ctx, canvas, tex } = pack;
  const w = canvas.width;
  const h = canvas.height;
  const isRed = mode === "red_deadly";

  const accent = isRed ? "#eb3426" : "#44c2ec";
  const accentBright = isRed ? "#ff5244" : "#70dcff";
  const bg = isRed ? "#0c070a" : "#071022";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft glow behind triangle
  const pulse = 0.22 + 0.08 * Math.sin(t * 9);
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.43, 18, w * 0.5, h * 0.43, w * 0.45);
  grad.addColorStop(0, isRed ? `rgba(255, 48, 36, ${pulse})` : `rgba(72, 200, 255, ${pulse})`);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Top banner
  ctx.fillStyle = accent;
  ctx.fillRect(28, 36, w - 56, 86);
  ctx.fillStyle = "#080c14";
  ctx.font = `900 50px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BUNKERSYSTEM", w * 0.5, 81);

  // Glowing warning triangle
  const cx = w * 0.5;
  const cy = 345;
  const r = 138;
  ctx.save();
  ctx.shadowColor = accentBright;
  ctx.shadowBlur = 28;
  ctx.strokeStyle = accentBright;
  ctx.lineWidth = 18;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.92);
  ctx.lineTo(cx + r * 0.96, cy + r * 0.72);
  ctx.lineTo(cx - r * 0.96, cy + r * 0.72);
  ctx.closePath();
  ctx.stroke();

  // Exclamation mark inside triangle
  ctx.fillStyle = accentBright;
  ctx.fillRect(cx - 11, cy - 42, 22, 82);
  ctx.beginPath();
  ctx.arc(cx, cy + 68, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp warning text lines (centered cleanly in upper 70% so bottom subtitles never overlap)
  ctx.fillStyle = "#f2f6ff";
  ctx.textAlign = "center";
  if (isRed) {
    ctx.font = `900 80px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("OBERFLÄCHE", w * 0.5, 580);
    ctx.fillStyle = "#ffdad6";
    ctx.font = `900 66px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("TÖDLICH", w * 0.5, 672);
  } else {
    ctx.font = `900 84px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("ACHTUNG", w * 0.5, 578);
    ctx.fillStyle = "#d8f2ff";
    ctx.font = `900 48px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("ABSCHALTUNG LÄUFT", w * 0.5, 668);
  }

  // Scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  for (let y = 0; y < h; y += 7) {
    ctx.fillRect(0, y, w, 2);
  }
  tex.needsUpdate = true;
}

export function createEp04Act1Textures(): Ep04Act1Textures {
  const podSign = buildPodSignTexture();
  const podMetal = buildPodMetalTexture();
  const timerScreen = makeCanvas(1024, 384);
  const sysCyanScreen = makeCanvas(860, 1080);
  const sysRedScreen = makeCanvas(860, 1080);

  paintTimerScreen(timerScreen, "08:00", 0);
  paintSystemWarningScreen(sysCyanScreen, "cyan_shutdown", 0);
  paintSystemWarningScreen(sysRedScreen, "red_deadly", 0);

  return {
    podSign,
    timerScreen,
    sysCyanScreen,
    sysRedScreen,
    podMetal,
    dispose: () => {
      podSign.dispose();
      podMetal.dispose();
      timerScreen.tex.dispose();
      sysCyanScreen.tex.dispose();
      sysRedScreen.tex.dispose();
    },
  };
}
