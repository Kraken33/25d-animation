import * as THREE from "three";
import timelineData from "../../../episodes/ep03-bunker-falle/voice/timeline.json";

export const B3 = timelineData;

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return { canvas, ctx, tex };
}

export type Ep03TexturePack = {
  tvScreen: ReturnType<typeof makeCanvas>;
  deskMonitor: ReturnType<typeof makeCanvas>;
  foodSign: THREE.CanvasTexture;
  waterSign: THREE.CanvasTexture;
  canLabel: THREE.CanvasTexture;
  genWarning: THREE.CanvasTexture;
  filterSign: THREE.CanvasTexture;
  bunkerBlock: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  woodClapboard: THREE.CanvasTexture;
  fenceWood: THREE.CanvasTexture;
  soilStrata: THREE.CanvasTexture;
  yardDirt: THREE.CanvasTexture;
  dispose: () => void;
};

/** Paints the living-room TV broadcast screen (switches cleanly to bright biohazard outbreak alert) */
export function paintTvAlert(
  pack: ReturnType<typeof makeCanvas>,
  alertActive: boolean,
  t: number
) {
  const { ctx, canvas, tex } = pack;
  const w = canvas.width;
  const h = canvas.height;

  // Deep CRT navy-slate background
  ctx.fillStyle = alertActive ? "#091529" : "#0e1d36";
  ctx.fillRect(0, 0, w, h);

  // Subtle radial glow behind emblem
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 15, w * 0.5, h * 0.44, w * 0.46);
  if (alertActive) {
    const pulse = 0.24 + 0.12 * Math.sin(t * 14);
    grad.addColorStop(0, `rgba(255, 196, 42, ${pulse})`);
    grad.addColorStop(0.55, "rgba(220, 48, 48, 0.12)");
    grad.addColorStop(1, "rgba(6, 12, 24, 0)");
  } else {
    grad.addColorStop(0, "rgba(68, 155, 255, 0.28)");
    grad.addColorStop(1, "rgba(6, 12, 24, 0)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Top broadcast header bar
  ctx.fillStyle = alertActive ? "#c92626" : "#1f4f8a";
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 32px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(alertActive ? "● EILMELDUNG · NOTSTAND" : "● NACHRICHTEN LIVE", 28, 34);

  // Blinking red/amber dot top right
  const blinkOn = Math.floor(t * 4) % 2 === 0;
  ctx.fillStyle = blinkOn ? "#ffe047" : "#702020";
  ctx.beginPath();
  ctx.arc(w - 42, 32, 11, 0, Math.PI * 2);
  ctx.fill();

  if (alertActive) {
    // High-contrast circular yellow-black biohazard / hazard warning disc
    const cx = w * 0.5;
    const cy = h * 0.46;
    const R = 108;

    ctx.save();
    ctx.shadowColor = "rgba(255, 205, 45, 0.7)";
    ctx.shadowBlur = 32;
    ctx.fillStyle = "#f2c429";
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#141118";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized trefoil hazard symbol
    ctx.fillStyle = "#141118";
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R * 0.78, a - 0.5, a + 0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#f2c429";
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#141118";
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Bottom red outbreak banner
    ctx.fillStyle = "#b81d24";
    ctx.fillRect(42, h - 108, w - 84, 74);
    ctx.strokeStyle = "#ffe047";
    ctx.lineWidth = 4;
    ctx.strokeRect(42, h - 108, w - 84, 74);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `900 44px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("SEUCHENALARM", cx, h - 70);
  } else {
    // News studio breaking banner right before outbreak alert triggers
    ctx.fillStyle = "rgba(180, 220, 255, 0.16)";
    ctx.fillRect(64, 110, w - 128, 220);
    ctx.strokeStyle = "rgba(120, 190, 255, 0.5)";
    ctx.lineWidth = 4;
    ctx.strokeRect(64, 110, w - 128, 220);

    ctx.fillStyle = "#dff1ff";
    ctx.textAlign = "center";
    ctx.font = `900 50px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("SONDERMELDUNG", w * 0.5, 200);
    ctx.fillStyle = "#7cc6ff";
    ctx.font = `700 30px system-ui, sans-serif`;
    ctx.fillText("REGIERUNG WARNT BEVÖLKERUNG", w * 0.5, 265);

    ctx.fillStyle = "#162d52";
    ctx.fillRect(0, h - 78, w, 78);
    ctx.fillStyle = "#dce9ff";
    ctx.font = `700 28px system-ui, sans-serif`;
    ctx.fillText("ALLE BÜRGER IN SICHERHEIT BLEIBEN · BITTE RUHE BEWAHREN", w * 0.5, h - 38);
  }

  // CRT scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
  tex.needsUpdate = true;
}

/** Paints a crisp transparent CRT HUD overlay (scanlines + KAM 1 · HOF + REC/ARCHIV + optional rewind scrub bar) over the live 3D RenderTarget monitor! */
export function paintDeskMonitorHud(
  pack: ReturnType<typeof makeCanvas>,
  opts: {
    dayText: string;
    t: number;
    isArchive?: boolean;
    archiveDay?: number; // 14.0 .. 21.0
  }
) {
  const { ctx, canvas, tex } = pack;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle CRT scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 2);

  // Top-left camera label & timestamp
  ctx.fillStyle = "rgba(242, 250, 238, 0.96)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 4;
  ctx.font = `700 22px "Menlo", monospace`;
  ctx.textAlign = "left";
  ctx.fillText("KAM 1 · HOF", 20, 34);
  ctx.font = `700 19px "Menlo", monospace`;
  ctx.fillText(opts.dayText, 20, 60);

  // Top-right badge: REC or ARCHIV
  const badgeText = opts.isArchive ? "ARCHIV" : "REC";
  const dotVisible = opts.isArchive ? true : Math.floor(opts.t * 2.5) % 2 === 0;
  if (dotVisible) {
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.arc(opts.isArchive ? w - 108 : w - 78, 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = opts.isArchive ? "#ffe047" : "#f2f5f0";
  ctx.font = `700 20px "Menlo", monospace`;
  ctx.fillText(badgeText, opts.isArchive ? w - 94 : w - 64, 35);
  ctx.shadowBlur = 0;

  // Bottom Archive Rewind Scrub Bar (exact ORIG #14/#15/#17/#18/#19 look!)
  if (opts.isArchive) {
    const barY = h - 98;
    ctx.fillStyle = "rgba(10, 18, 30, 0.88)";
    ctx.fillRect(0, barY, w, 98);
    ctx.fillStyle = "rgba(120, 175, 230, 0.35)";
    ctx.fillRect(0, barY, w, 3);

    ctx.fillStyle = "#e8f2ff";
    ctx.font = `700 18px "Menlo", monospace`;
    ctx.textAlign = "left";
    ctx.fillText("◀◀ RÜCKLAUF", 18, barY + 26);

    // Track line
    const x0 = 26;
    const x1 = w - 26;
    const trackY = barY + 54;
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(x0, trackY - 3, x1 - x0, 6);

    const dayVal = Math.max(14, Math.min(21, opts.archiveDay ?? 21));
    const u = (dayVal - 14) / 7;
    const cx = x0 + u * (x1 - x0);

    // Red frozen region (14..21) vs cyan active segment
    ctx.fillStyle = dayVal <= 14.3 ? "#4ec6ff" : "#d93636";
    ctx.fillRect(cx, trackY - 3, x1 - cx, 6);

    // Day tick marks 14..21
    ctx.font = `700 14px "Menlo", monospace`;
    ctx.textAlign = "center";
    for (let d = 14; d <= 21; d++) {
      const tx = x0 + ((d - 14) / 7) * (x1 - x0);
      ctx.fillStyle = "rgba(210, 230, 255, 0.72)";
      ctx.fillRect(tx - 1, trackY + 6, 2, 7);
      ctx.fillText(String(d), tx, trackY + 28);
    }

    // Bright white I-beam playhead cursor
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 3, trackY - 14, 6, 26);
    ctx.fillRect(cx - 8, trackY - 14, 16, 4);
    ctx.fillRect(cx - 8, trackY + 9, 16, 4);
  }

  tex.needsUpdate = true;
}

export function createEp03Textures(): Ep03TexturePack {
  const tvScreen = makeCanvas(768, 480);
  paintTvAlert(tvScreen, false, 0);
  const deskMonitor = makeCanvas(512, 512);
  paintDeskMonitorHud(deskMonitor, { dayText: "TAG 03 16:14:24", t: 0 });

  // 1. Food shelf sign: VORRAT · 60 TAGE
  const fs = makeCanvas(768, 180);
  fs.ctx.fillStyle = "#d9a226";
  fs.ctx.fillRect(0, 0, 768, 180);
  fs.ctx.strokeStyle = "#1b1412";
  fs.ctx.lineWidth = 14;
  fs.ctx.strokeRect(8, 8, 752, 164);
  fs.ctx.fillStyle = "#1b1412";
  fs.ctx.textAlign = "center";
  fs.ctx.textBaseline = "middle";
  fs.ctx.font = `900 72px "Arial Black", system-ui, sans-serif`;
  fs.ctx.fillText("VORRAT · 60 TAGE", 384, 94);
  fs.tex.needsUpdate = true;

  // 2. Water shelf sign: WASSER · 400 L
  const ws = makeCanvas(768, 180);
  ws.ctx.fillStyle = "#d8e6f2";
  ws.ctx.fillRect(0, 0, 768, 180);
  ws.ctx.strokeStyle = "#182c45";
  ws.ctx.lineWidth = 14;
  ws.ctx.strokeRect(8, 8, 752, 164);
  ws.ctx.fillStyle = "#14263d";
  ws.ctx.textAlign = "center";
  ws.ctx.textBaseline = "middle";
  ws.ctx.font = `900 74px "Arial Black", system-ui, sans-serif`;
  ws.ctx.fillText("WASSER · 400 L", 384, 94);
  ws.tex.needsUpdate = true;

  // 3. Red metallic food can wrap label
  const cl = makeCanvas(512, 256);
  cl.ctx.fillStyle = "#b82d25";
  cl.ctx.fillRect(0, 0, 512, 256);
  // Metallic top & bottom rims
  cl.ctx.fillStyle = "#8a929e";
  cl.ctx.fillRect(0, 0, 512, 24);
  cl.ctx.fillRect(0, 232, 512, 24);
  // Cream center band
  cl.ctx.fillStyle = "#f2dec0";
  cl.ctx.fillRect(0, 68, 512, 118);
  cl.ctx.fillStyle = "#1c1315";
  cl.ctx.fillRect(0, 66, 512, 5);
  cl.ctx.fillRect(0, 184, 512, 5);
  cl.ctx.fillStyle = "#8f1d18";
  cl.ctx.textAlign = "center";
  cl.ctx.textBaseline = "middle";
  cl.ctx.font = `900 44px "Arial Black", system-ui, sans-serif`;
  cl.ctx.fillText("VORRAT", 128, 128);
  cl.ctx.fillText("VORRAT", 384, 128);
  cl.tex.needsUpdate = true;

  // 4. Generator warning sign: NICHT EINSCHALTEN / ZU LAUT
  const gw = makeCanvas(512, 384);
  gw.ctx.fillStyle = "#e8e2d0";
  gw.ctx.fillRect(0, 0, 512, 384);
  // Subtle industrial dirt & rivets
  gw.ctx.strokeStyle = "#b51d1d";
  gw.ctx.lineWidth = 22;
  gw.ctx.strokeRect(18, 18, 476, 348);
  gw.ctx.strokeStyle = "#1a1418";
  gw.ctx.lineWidth = 6;
  gw.ctx.strokeRect(4, 4, 504, 376);
  gw.ctx.fillStyle = "#1a1418";
  gw.ctx.textAlign = "center";
  gw.ctx.textBaseline = "middle";
  gw.ctx.font = `900 54px "Arial Black", system-ui, sans-serif`;
  gw.ctx.fillText("NICHT", 256, 102);
  gw.ctx.font = `900 46px "Arial Black", system-ui, sans-serif`;
  gw.ctx.fillText("EINSCHALTEN", 256, 178);
  gw.ctx.fillStyle = "#b51d1d";
  gw.ctx.font = `900 66px "Arial Black", system-ui, sans-serif`;
  gw.ctx.fillText("ZU LAUT", 256, 286);
  gw.tex.needsUpdate = true;

  // 5. Filter stencil sign
  const fl = makeCanvas(384, 160);
  fl.ctx.fillStyle = "#cfa029";
  fl.ctx.fillRect(0, 0, 384, 160);
  fl.ctx.strokeStyle = "#1b1416";
  fl.ctx.lineWidth = 10;
  fl.ctx.strokeRect(6, 6, 372, 148);
  fl.ctx.fillStyle = "#1b1416";
  fl.ctx.textAlign = "center";
  fl.ctx.textBaseline = "middle";
  fl.ctx.font = `900 66px "Arial Black", system-ui, sans-serif`;
  fl.ctx.fillText("FILTER", 192, 84);
  fl.tex.needsUpdate = true;

  // 6. Stylized inked concrete bunker masonry block wall (neutral cool slate-concrete so lights color it cleanly!)
  const bb = makeCanvas(512, 512);
  bb.ctx.fillStyle = "#767d85";
  bb.ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const cols = 4;
    const cw = 512 / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const shade = ((r * 31 + c * 17) % 16) - 8;
      bb.ctx.fillStyle = `rgb(${120 + shade}, ${126 + shade}, ${134 + shade})`;
      bb.ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      // Soft top bevel highlight + bottom shadow bevel for 3D block depth
      bb.ctx.fillStyle = "rgba(255,255,255,0.09)";
      bb.ctx.fillRect(x + 4, y + 4, cw - 8, 5);
      bb.ctx.fillStyle = "rgba(10,14,20,0.18)";
      bb.ctx.fillRect(x + 4, y + rh - 8, cw - 8, 5);
      bb.ctx.strokeStyle = "rgba(18, 22, 28, 0.72)";
      bb.ctx.lineWidth = 4.5;
      bb.ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }
  // Subtle concrete grain speckles
  for (let i = 0; i < 650; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    bb.ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.04)";
    bb.ctx.fillRect(x, y, 4, 4);
  }
  bb.tex.wrapS = bb.tex.wrapT = THREE.RepeatWrapping;
  bb.tex.repeat.set(3, 2);
  bb.tex.needsUpdate = true;

  // 7. Bold yellow-black industrial diagonal hazard stripes (hatch frame)
  const hz = makeCanvas(512, 512);
  hz.ctx.fillStyle = "#e0a522";
  hz.ctx.fillRect(0, 0, 512, 512);
  hz.ctx.fillStyle = "#19151c";
  const sw = 64;
  for (let i = -512; i < 1024; i += sw * 2) {
    hz.ctx.beginPath();
    hz.ctx.moveTo(i, 0);
    hz.ctx.lineTo(i + sw, 0);
    hz.ctx.lineTo(i + sw - 512, 512);
    hz.ctx.lineTo(i - 512, 512);
    hz.ctx.closePath();
    hz.ctx.fill();
  }
  hz.tex.wrapS = hz.tex.wrapT = THREE.RepeatWrapping;
  hz.tex.repeat.set(2, 1);
  hz.tex.needsUpdate = true;

  // 8. Suburban wooden clapboard house siding (for Shots #02 & #04!)
  const wc = makeCanvas(512, 512);
  wc.ctx.fillStyle = "#b59674";
  wc.ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 42) {
    const d = ((y * 7) % 14) - 7;
    wc.ctx.fillStyle = `rgb(${182 + d}, ${150 + d}, ${116 + d})`;
    wc.ctx.fillRect(0, y, 512, 38);
    wc.ctx.fillStyle = "rgba(38, 22, 12, 0.42)";
    wc.ctx.fillRect(0, y + 36, 512, 6);
    wc.ctx.fillStyle = "rgba(255, 244, 220, 0.16)";
    wc.ctx.fillRect(0, y + 2, 512, 4);
  }
  wc.tex.wrapS = wc.tex.wrapT = THREE.RepeatWrapping;
  wc.tex.repeat.set(2, 2);
  wc.tex.needsUpdate = true;

  // 9. Vertical garden fence wooden planks
  const fw = makeCanvas(512, 512);
  fw.ctx.fillStyle = "#967452";
  fw.ctx.fillRect(0, 0, 512, 512);
  const planks = 8;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const d = ((i * 23) % 18) - 9;
    fw.ctx.fillStyle = `rgb(${152 + d}, ${118 + d}, ${84 + d})`;
    fw.ctx.fillRect(x + 3, 0, pw - 6, 512);
    fw.ctx.fillStyle = "rgba(28, 16, 10, 0.72)";
    fw.ctx.fillRect(x, 0, 4, 512);
  }
  fw.tex.wrapS = fw.tex.wrapT = THREE.RepeatWrapping;
  fw.tex.repeat.set(3, 1);
  fw.tex.needsUpdate = true;

  // 10. Subterranean cross-section earth/soil strata texture (Shots #16a, #29c, #37)
  const ss = makeCanvas(512, 512);
  ss.ctx.fillStyle = "#262321";
  ss.ctx.fillRect(0, 0, 512, 512);
  const bands = [
    { y: 0, h: 42, col: "#1e2e24" },
    { y: 42, h: 110, col: "#362c25" },
    { y: 152, h: 150, col: "#2a231e" },
    { y: 302, h: 210, col: "#1f1b18" },
  ];
  for (const b of bands) {
    ss.ctx.fillStyle = b.col;
    ss.ctx.fillRect(0, b.y, 512, b.h);
  }
  for (let i = 0; i < 420; i++) {
    const x = (i * 83) % 512;
    const y = 36 + ((i * 67) % 470);
    const r = 3 + (i % 7);
    ss.ctx.fillStyle = i % 3 === 0 ? "rgba(95, 86, 78, 0.45)" : "rgba(12, 10, 10, 0.55)";
    ss.ctx.beginPath();
    ss.ctx.ellipse(x, y, r * 1.4, r, (i % 5) * 0.4, 0, Math.PI * 2);
    ss.ctx.fill();
  }
  ss.tex.wrapS = ss.tex.wrapT = THREE.RepeatWrapping;
  ss.tex.repeat.set(2, 1);
  ss.tex.needsUpdate = true;

  // 11. Clean dusty olive-grey CCTV yard soil texture (puddles are placed as real 3D world-space meshes!)
  const yd = makeCanvas(512, 512);
  yd.ctx.fillStyle = "#626a58";
  yd.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % 512;
    const y = (i * 59) % 512;
    yd.ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,240,0.055)" : "rgba(18,22,16,0.095)";
    yd.ctx.fillRect(x, y, 4 + (i % 4), 4 + (i % 3));
  }
  // Subtle organic tonal blotches (no repeating hard ovals)
  for (let i = 0; i < 24; i++) {
    const x = (i * 137) % 512;
    const y = (i * 89) % 512;
    yd.ctx.fillStyle = i % 2 === 0 ? "rgba(38, 44, 34, 0.14)" : "rgba(125, 134, 112, 0.10)";
    yd.ctx.beginPath();
    yd.ctx.ellipse(x, y, 36 + (i % 25), 22 + (i % 16), (i % 5) * 0.4, 0, Math.PI * 2);
    yd.ctx.fill();
  }
  yd.tex.wrapS = yd.tex.wrapT = THREE.RepeatWrapping;
  yd.tex.repeat.set(3, 3);
  yd.tex.needsUpdate = true;

  return {
    tvScreen,
    deskMonitor,
    foodSign: fs.tex,
    waterSign: ws.tex,
    canLabel: cl.tex,
    genWarning: gw.tex,
    filterSign: fl.tex,
    bunkerBlock: bb.tex,
    hazardStripe: hz.tex,
    woodClapboard: wc.tex,
    fenceWood: fw.tex,
    soilStrata: ss.tex,
    yardDirt: yd.tex,
    dispose: () => {
      tvScreen.tex.dispose();
      deskMonitor.tex.dispose();
      fs.tex.dispose();
      ws.tex.dispose();
      cl.tex.dispose();
      gw.tex.dispose();
      fl.tex.dispose();
      bb.tex.dispose();
      hz.tex.dispose();
      wc.tex.dispose();
      fw.tex.dispose();
      ss.tex.dispose();
      yd.tex.dispose();
    },
  };
}
