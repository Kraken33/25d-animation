import * as THREE from "three";
import timelineData from "../../../episodes/ep02-hundert-schritte/voice/timeline.json";

export const B2 = timelineData;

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

export type Ep02TexturePack = {
  shoeCounter: ReturnType<typeof makeCanvas>;
  chalkboard: ReturnType<typeof makeCanvas>;
  houseSiding: THREE.CanvasTexture;
  greySiding: THREE.CanvasTexture;
  brickSchool: THREE.CanvasTexture;
  dayAsphalt: THREE.CanvasTexture;
  floating94: THREE.CanvasTexture;
  porchWood: THREE.CanvasTexture;
  hallwayPlanks: THREE.CanvasTexture;
  grassTex: THREE.CanvasTexture;
  candyFloor: THREE.CanvasTexture;
  candySign: ReturnType<typeof makeCanvas>;
  windowDayTex: THREE.CanvasTexture;
  windowGlowTex: THREE.CanvasTexture;
  windowFloodTex: THREE.CanvasTexture;
  dispose: () => void;
};

export function createEp02Textures(): Ep02TexturePack {
  const shoeCounter = makeCanvas(512, 220);
  const chalkboard = makeCanvas(1024, 512);
  const candySign = makeCanvas(768, 220);

  // Chalkboard texture
  const cb = chalkboard.ctx;
  cb.fillStyle = "#1b3d2b";
  cb.fillRect(0, 0, 1024, 512);
  cb.strokeStyle = "#8a5a32";
  cb.lineWidth = 28;
  cb.strokeRect(14, 14, 996, 484);
  cb.fillStyle = "rgba(255,255,255,0.88)";
  cb.textAlign = "center";
  cb.textBaseline = "middle";
  cb.font = `800 66px "Marker Felt", "Comic Sans MS", system-ui, sans-serif`;
  cb.fillText("100 SCHRITTE / TAG", 512, 185);
  cb.font = `700 44px "Marker Felt", "Comic Sans MS", system-ui, sans-serif`;
  cb.fillStyle = "rgba(255,240,180,0.85)";
  cb.fillText("94 → 93 → 92 … 0!", 512, 315);
  chalkboard.tex.needsUpdate = true;

  // Candy shop banner
  const cs = candySign.ctx;
  cs.fillStyle = "#f7d4e2";
  cs.fillRect(0, 0, 768, 220);
  cs.strokeStyle = "#d94e7a";
  cs.lineWidth = 14;
  cs.strokeRect(12, 12, 744, 196);
  cs.fillStyle = "#b82555";
  cs.textAlign = "center";
  cs.textBaseline = "middle";
  cs.font = `900 64px "Arial Black", system-ui, sans-serif`;
  cs.fillText("SÜSSIGKEITEN", 384, 114);
  candySign.tex.needsUpdate = true;

  // Suburban house siding
  const hs = makeCanvas(512, 512);
  hs.ctx.fillStyle = "#e6d8be";
  hs.ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 36) {
    hs.ctx.fillStyle = "rgba(95, 78, 52, 0.16)";
    hs.ctx.fillRect(0, y, 512, 5);
    hs.ctx.fillStyle = "rgba(255, 252, 240, 0.25)";
    hs.ctx.fillRect(0, y + 5, 512, 3);
  }
  hs.tex.wrapS = hs.tex.wrapT = THREE.RepeatWrapping;
  hs.tex.repeat.set(3, 2);
  hs.tex.needsUpdate = true;

  // Cool pale-grey apartment stucco/siding for Wagon backdrop (Shot #12)
  const gs = makeCanvas(256, 256);
  gs.ctx.fillStyle = "#c2c6cc";
  gs.ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    gs.ctx.fillStyle = "rgba(60, 68, 80, 0.12)";
    gs.ctx.fillRect(0, y, 256, 3);
  }
  gs.tex.wrapS = gs.tex.wrapT = THREE.RepeatWrapping;
  gs.tex.repeat.set(2, 2);
  gs.tex.needsUpdate = true;

  // Orange-brick 2-story school building facade (Shot #06)
  const bs = makeCanvas(256, 256);
  bs.ctx.fillStyle = "#b85d38";
  bs.ctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    bs.ctx.fillStyle = "rgba(235, 220, 200, 0.25)";
    bs.ctx.fillRect(0, y, 256, 2);
    const off = (r % 2) * 16;
    for (let x = off; x < 256; x += 32) {
      bs.ctx.fillStyle = "rgba(95, 38, 18, 0.22)";
      bs.ctx.fillRect(x, y, 2, 16);
    }
  }
  bs.tex.wrapS = bs.tex.wrapT = THREE.RepeatWrapping;
  bs.tex.repeat.set(3, 2);
  bs.tex.needsUpdate = true;

  // Sunlit mid-slate daytime asphalt so diagonal cast shadows POP clearly (Shots #03, #04, #06!)
  const da = makeCanvas(256, 256);
  da.ctx.fillStyle = "#5b616d";
  da.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 71) % 256;
    const y = (i * 113) % 256;
    da.ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(18,22,28,0.08)";
    da.ctx.fillRect(x, y, 3, 3);
  }
  da.tex.wrapS = da.tex.wrapT = THREE.RepeatWrapping;
  da.tex.repeat.set(10, 3);
  da.tex.needsUpdate = true;

  // Huge bold mint-green floating "94" badge over the school building (Shot #06!)
  const f94 = makeCanvas(512, 320);
  f94.ctx.clearRect(0, 0, 512, 320);
  f94.ctx.textAlign = "center";
  f94.ctx.textBaseline = "middle";
  f94.ctx.font = `900 220px "Arial Black", system-ui, sans-serif`;
  f94.ctx.lineJoin = "round";
  f94.ctx.strokeStyle = "#161d24";
  f94.ctx.lineWidth = 24;
  f94.ctx.strokeText("94", 256, 168);
  f94.ctx.fillStyle = "#62ebae";
  f94.ctx.fillText("94", 256, 168);
  f94.tex.needsUpdate = true;

  // Warm wooden porch floorboards
  const pw = makeCanvas(512, 512);
  pw.ctx.fillStyle = "#8a5a34";
  pw.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const y = i * 64;
    const d = ((i * 19) % 16) - 8;
    pw.ctx.fillStyle = `rgb(${138 + d}, ${90 + d}, ${52 + d})`;
    pw.ctx.fillRect(0, y + 2, 512, 60);
    pw.ctx.fillStyle = "rgba(32, 18, 8, 0.52)";
    pw.ctx.fillRect(0, y, 512, 4);
    pw.ctx.strokeStyle = "rgba(65, 38, 16, 0.18)";
    pw.ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      pw.ctx.beginPath();
      pw.ctx.moveTo(0, y + 14 + g * 18);
      pw.ctx.lineTo(512, y + 18 + g * 18);
      pw.ctx.stroke();
    }
  }
  pw.tex.wrapS = pw.tex.wrapT = THREE.RepeatWrapping;
  pw.tex.repeat.set(3, 3);
  pw.tex.needsUpdate = true;

  // Soft stylized grass
  const gr = makeCanvas(256, 256);
  gr.ctx.fillStyle = "#4d9e49";
  gr.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    gr.ctx.fillStyle = i % 2 === 0 ? "rgba(95, 180, 75, 0.35)" : "rgba(42, 108, 44, 0.35)";
    gr.ctx.fillRect(x, y, 8, 14);
  }
  gr.tex.wrapS = gr.tex.wrapT = THREE.RepeatWrapping;
  gr.tex.repeat.set(12, 6);
  gr.tex.needsUpdate = true;

  // Pink-and-white checkered candy shop floor (ref_part2 r1c2-c4!)
  const cf = makeCanvas(256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      cf.ctx.fillStyle = (r + c) % 2 === 0 ? "#f7f2f5" : "#f2a4be";
      cf.ctx.fillRect(c * 64, r * 64, 64, 64);
    }
  }
  cf.tex.wrapS = cf.tex.wrapT = THREE.RepeatWrapping;
  cf.tex.repeat.set(6, 6);
  cf.tex.needsUpdate = true;

  // Longitudinal warm wooden floorboards (vertical plank lines so perspective converges into hallway!)
  const hp = makeCanvas(512, 512);
  hp.ctx.fillStyle = "#855530";
  hp.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6; i++) {
    const x = i * (512 / 6);
    const pwW = 512 / 6;
    const d = ((i * 23) % 18) - 9;
    hp.ctx.fillStyle = `rgb(${136 + d}, ${88 + d}, ${48 + d})`;
    hp.ctx.fillRect(x + 2, 0, pwW - 4, 512);
    hp.ctx.fillStyle = "rgba(28, 15, 6, 0.58)";
    hp.ctx.fillRect(x, 0, 4, 512);
    hp.ctx.strokeStyle = "rgba(58, 32, 12, 0.22)";
    hp.ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      hp.ctx.beginPath();
      hp.ctx.moveTo(x + 16 + g * 22, 0);
      hp.ctx.lineTo(x + 20 + g * 22, 512);
      hp.ctx.stroke();
    }
  }
  hp.tex.wrapS = hp.tex.wrapT = THREE.RepeatWrapping;
  hp.tex.repeat.set(2, 3);
  hp.tex.needsUpdate = true;

  // Crisp 4-pane house window helper (outer frame + sill shadow + 2x2 cross-mullions + glass sheen!)
  const makeWindowTex = (frameCol: string, glassTop: string, glassBot: string, sheenAlpha: number) => {
    const wc = makeCanvas(256, 256);
    const g = wc.ctx;
    // Outer frame & subtle inner drop shadow
    g.fillStyle = frameCol;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(20, 14, 24, 0.48)";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 248, 248);
    // Glass gradient
    const grad = g.createLinearGradient(0, 22, 0, 234);
    grad.addColorStop(0, glassTop);
    grad.addColorStop(1, glassBot);
    g.fillStyle = grad;
    g.fillRect(22, 22, 212, 212);
    // Subtle diagonal glass highlight sheen
    if (sheenAlpha > 0) {
      g.fillStyle = `rgba(255, 255, 255, ${sheenAlpha})`;
      g.beginPath();
      g.moveTo(22, 118);
      g.lineTo(132, 22);
      g.lineTo(174, 22);
      g.lineTo(22, 160);
      g.closePath();
      g.fill();
    }
    // Top inner recess shadow cast by window frame
    g.fillStyle = "rgba(15, 12, 22, 0.24)";
    g.fillRect(22, 22, 212, 14);
    g.fillRect(22, 22, 12, 212);
    // 2x2 cross-mullions
    g.fillStyle = frameCol;
    g.fillRect(118, 18, 20, 220);
    g.fillRect(18, 118, 220, 20);
    // Bottom sill highlight
    g.fillStyle = "rgba(0, 0, 0, 0.22)";
    g.fillRect(0, 240, 256, 16);
    wc.tex.needsUpdate = true;
    return wc.tex;
  };

  const windowDayTex = makeWindowTex("#eef2f6", "#2a5d96", "#427ab8", 0.16);
  const windowGlowTex = makeWindowTex("#2d2219", "#ffd578", "#f7a842", 0.08);
  const windowFloodTex = makeWindowTex("#a5acb3", "#586069", "#727b84", 0.1);

  paintShoeCounter(shoeCounter, "100", "#5af2ff");

  return {
    shoeCounter,
    chalkboard,
    houseSiding: hs.tex,
    greySiding: gs.tex,
    brickSchool: bs.tex,
    dayAsphalt: da.tex,
    floating94: f94.tex,
    porchWood: pw.tex,
    hallwayPlanks: hp.tex,
    grassTex: gr.tex,
    candyFloor: cf.tex,
    candySign,
    windowDayTex,
    windowGlowTex,
    windowFloodTex,
    dispose: () => {
      shoeCounter.tex.dispose();
      chalkboard.tex.dispose();
      hs.tex.dispose();
      gs.tex.dispose();
      bs.tex.dispose();
      da.tex.dispose();
      f94.tex.dispose();
      pw.tex.dispose();
      hp.tex.dispose();
      gr.tex.dispose();
      cf.tex.dispose();
      candySign.tex.dispose();
      windowDayTex.dispose();
      windowGlowTex.dispose();
      windowFloodTex.dispose();
    },
  };
}

export function paintShoeCounter(
  pack: ReturnType<typeof makeCanvas>,
  value: string,
  color = "#6ef5ff"
) {
  const { ctx, canvas, tex } = pack;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#080f18";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#26384d";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Subtle dark 7-segment ghost background ("888") + CRT scanlines
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 18; y < h - 18; y += 9) ctx.fillRect(16, y, w - 32, 3);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 138px "SF Mono", "Menlo", "Arial Black", monospace`;
  ctx.fillStyle = "rgba(255,255,255,0.055)";
  ctx.fillText("888", w / 2, h / 2 + 6);

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 28;
  ctx.fillStyle = color;
  ctx.fillText(value, w / 2, h / 2 + 6);
  ctx.restore();
  tex.needsUpdate = true;
}
