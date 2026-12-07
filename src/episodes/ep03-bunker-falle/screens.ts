import * as THREE from "three";
import timelineData from "../../../episodes/ep03-bunker-falle/voice/timeline.json";
import {
  createPainterlyBunkerBlocks,
  createPainterlyGround,
  createPainterlySoilStrata,
  createPainterlyTexture,
  createPainterlyWood,
  createSeededRng,
  paintPaperGrain,
} from "../../engine/diorama";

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
  deskWood: THREE.CanvasTexture;
  grassDay: THREE.CanvasTexture;
  grassNight: THREE.CanvasTexture;
  paintedMetal: THREE.CanvasTexture;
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

  // 1. Food shelf sign: VORRAT · 60 TAGE (weathered painterly enamel)
  const fs = makeCanvas(768, 180);
  const fsG = fs.ctx.createLinearGradient(0, 0, 0, 180);
  fsG.addColorStop(0, "#e3b034");
  fsG.addColorStop(1, "#c48c1e");
  fs.ctx.fillStyle = fsG;
  fs.ctx.fillRect(0, 0, 768, 180);
  paintPaperGrain(fs.ctx, 768, 180, createSeededRng(101), 0.045, false);
  fs.ctx.strokeStyle = "#1b1418";
  fs.ctx.lineWidth = 14;
  fs.ctx.strokeRect(8, 8, 752, 164);
  fs.ctx.fillStyle = "#1b1418";
  fs.ctx.textAlign = "center";
  fs.ctx.textBaseline = "middle";
  fs.ctx.font = `900 72px "Arial Black", system-ui, sans-serif`;
  fs.ctx.fillText("VORRAT · 60 TAGE", 384, 94);
  fs.tex.needsUpdate = true;

  // 2. Water shelf sign: WASSER · 400 L (weathered painterly enamel)
  const ws = makeCanvas(768, 180);
  const wsG = ws.ctx.createLinearGradient(0, 0, 0, 180);
  wsG.addColorStop(0, "#e2edf7");
  wsG.addColorStop(1, "#c4d6e6");
  ws.ctx.fillStyle = wsG;
  ws.ctx.fillRect(0, 0, 768, 180);
  paintPaperGrain(ws.ctx, 768, 180, createSeededRng(102), 0.042, false);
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

  // 6. Hand-painted gouache concrete bunker masonry block wall (zero diagonal pixel artifacts!)
  const bunkerBlock = createPainterlyBunkerBlocks({ seed: 301, repeatX: 3, repeatY: 2 });

  // 7. Bold yellow-black industrial diagonal hazard stripes (with subtle gouache wear)
  const hz = makeCanvas(512, 512);
  const hzG = hz.ctx.createLinearGradient(0, 0, 0, 512);
  hzG.addColorStop(0, "#e6ae2c");
  hzG.addColorStop(1, "#c98f1a");
  hz.ctx.fillStyle = hzG;
  hz.ctx.fillRect(0, 0, 512, 512);
  hz.ctx.fillStyle = "#1b1622";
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
  paintPaperGrain(hz.ctx, 512, 512, createSeededRng(302), 0.04, true);
  hz.tex.wrapS = hz.tex.wrapT = THREE.RepeatWrapping;
  hz.tex.repeat.set(2, 1);
  hz.tex.needsUpdate = true;

  // 8. Painterly suburban wooden clapboard house siding (gouache grain + warm/cool tonal drift)
  const woodClapboard = createPainterlyWood({
    orientation: "horizontal",
    planks: 12,
    baseTop: "#c4a37d",
    baseBottom: "#a38361",
    warmBlotch: "#e0c49d",
    coolBlotch: "#6a5552",
    grooveAlpha: 0.50,
    seed: 303,
    repeatX: 2,
    repeatY: 2,
  });

  // 9. Painterly single-board vertical fence wood (each 3D picket gets rich natural grain without squished repeats!)
  const fenceWood = createPainterlyWood({
    orientation: "vertical",
    planks: 1,
    baseTop: "#ab8660",
    baseBottom: "#846244",
    warmBlotch: "#cca47a",
    coolBlotch: "#4f3a36",
    grooveAlpha: 0.35,
    seed: 304,
    repeatX: 1,
    repeatY: 1,
  });

  // 9b. Rich warm gouache timber for bunker desk
  const deskWood = createPainterlyWood({
    orientation: "horizontal",
    planks: 3,
    baseTop: "#8a6240",
    baseBottom: "#61432c",
    warmBlotch: "#b08256",
    coolBlotch: "#3d2624",
    grooveAlpha: 0.28,
    seed: 305,
    repeatX: 1,
    repeatY: 1,
  });

  // 9c. Painterly sunlit & cobalt-night grass lawns
  const grassDay = createPainterlyGround({
    topColor: "#6d9c54",
    midColor: "#5c8847",
    bottomColor: "#48703d",
    warmBlotch: "#9bc268",
    coolBlotch: "#325846",
    tufts: true,
    seed: 306,
    repeatX: 4,
    repeatY: 4,
  });
  const grassNight = createPainterlyGround({
    topColor: "#2d486b",
    midColor: "#223857",
    bottomColor: "#172742",
    warmBlotch: "#40638f",
    coolBlotch: "#121b38",
    tufts: true,
    seed: 307,
    repeatX: 4,
    repeatY: 4,
  });

  // 9d. Neutral gouache-brushed metal/plastic surface (multiplies cleanly with any material color!)
  const paintedMetal = createPainterlyTexture({
    width: 512,
    height: 512,
    seed: 308,
    topColor: "#eceef2",
    midColor: "#dedfe6",
    bottomColor: "#c8cbd6",
    warmBlotch: "#fff8eb",
    coolBlotch: "#9fa4ba",
    blotchCount: 44,
    blotchAlpha: 0.16,
    strokeStretch: 1.6,
    paperGrain: 0.042,
    repeatX: 1,
    repeatY: 1,
  });

  // 10. Painterly subterranean cross-section earth/soil strata
  const soilStrata = createPainterlySoilStrata(309);

  // 11. Painterly dusty olive-grey CCTV yard earth (zero pixel-grid noise!)
  const yardDirt = createPainterlyGround({
    topColor: "#6e7762",
    midColor: "#606856",
    bottomColor: "#4f5749",
    warmBlotch: "#8e967a",
    coolBlotch: "#39423a",
    tufts: false,
    seed: 310,
    repeatX: 3,
    repeatY: 3,
  });

  return {
    tvScreen,
    deskMonitor,
    foodSign: fs.tex,
    waterSign: ws.tex,
    canLabel: cl.tex,
    genWarning: gw.tex,
    filterSign: fl.tex,
    bunkerBlock,
    hazardStripe: hz.tex,
    woodClapboard,
    fenceWood,
    deskWood,
    grassDay,
    grassNight,
    paintedMetal,
    soilStrata,
    yardDirt,
    dispose: () => {
      tvScreen.tex.dispose();
      deskMonitor.tex.dispose();
      fs.tex.dispose();
      ws.tex.dispose();
      cl.tex.dispose();
      gw.tex.dispose();
      fl.tex.dispose();
      bunkerBlock.dispose();
      hz.tex.dispose();
      woodClapboard.dispose();
      fenceWood.dispose();
      deskWood.dispose();
      grassDay.dispose();
      grassNight.dispose();
      paintedMetal.dispose();
      soilStrata.dispose();
      yardDirt.dispose();
    },
  };
}
