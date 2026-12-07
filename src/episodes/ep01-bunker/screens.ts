import * as THREE from "three";
import timelineData from "../../../episodes/ep01-bunker/voice/timeline.json";
import { drawModernChar, type DrawCharOpts, type ModernCharConfig } from "../../engine/modernChar";
import { HERO_CFG, makeDiverseCrowdMember } from "./cast";

export const B = timelineData;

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

export type Ep01ScreenPack = {
  mainBoard: ReturnType<typeof makeCanvas>;
  scanBoard: ReturnType<typeof makeCanvas>;
  terminal: ReturnType<typeof makeCanvas>;
  oxygenBoard: ReturnType<typeof makeCanvas>;
  clipboard: ReturnType<typeof makeCanvas>;
  bunkerSign: ReturnType<typeof makeCanvas>;
  exitSign: ReturnType<typeof makeCanvas>;
  labHeader: ReturnType<typeof makeCanvas>;
  instituteSign: ReturnType<typeof makeCanvas>;
  cctvHall: ReturnType<typeof makeCanvas>;
  cctvStreet: ReturnType<typeof makeCanvas>;
  cctvAirlock: ReturnType<typeof makeCanvas>;
  cctvCrowd: ReturnType<typeof makeCanvas>;
  dispose: () => void;
};

export function createEp01Screens(): Ep01ScreenPack {
  const mainBoard = makeCanvas(1024, 1280);
  const scanBoard = makeCanvas(900, 1200);
  const terminal = makeCanvas(1024, 720);
  const oxygenBoard = makeCanvas(1024, 600);
  const clipboard = makeCanvas(900, 1180);
  const bunkerSign = makeCanvas(1024, 220);
  const exitSign = makeCanvas(1024, 220);
  const labHeader = makeCanvas(1024, 220);
  const instituteSign = makeCanvas(768, 420);
  const cctvHall = makeCanvas(960, 540);
  const cctvStreet = makeCanvas(960, 540);
  const cctvAirlock = makeCanvas(960, 540);
  const cctvCrowd = makeCanvas(960, 540);

  drawSignBanner(bunkerSign.ctx, 1024, 220, "BUNKER NR. 7", "#ffd84d", "#1a0b0e");
  bunkerSign.tex.needsUpdate = true;

  drawSignBanner(exitSign.ctx, 1024, 220, "NOTAUSGANG", "#ffffff", "#b81d24");
  exitSign.tex.needsUpdate = true;

  drawLabHeaderBanner(labHeader.ctx, 1024, 220, "STUDIE „51“");
  labHeader.tex.needsUpdate = true;

  drawInstituteSign(instituteSign.ctx, 768, 420);
  instituteSign.tex.needsUpdate = true;

  drawCctvHall(cctvHall.ctx, 960, 540);
  cctvHall.tex.needsUpdate = true;

  drawCctvStreet(cctvStreet.ctx, 960, 540);
  cctvStreet.tex.needsUpdate = true;

  drawCctvAirlock(cctvAirlock.ctx, 960, 540);
  cctvAirlock.tex.needsUpdate = true;

  drawCctvCrowd(cctvCrowd.ctx, 960, 540);
  cctvCrowd.tex.needsUpdate = true;

  return {
    mainBoard,
    scanBoard,
    terminal,
    oxygenBoard,
    clipboard,
    bunkerSign,
    exitSign,
    labHeader,
    instituteSign,
    cctvHall,
    cctvStreet,
    cctvAirlock,
    cctvCrowd,
    dispose: () => {
      [
        mainBoard, scanBoard, terminal, oxygenBoard, clipboard,
        bunkerSign, exitSign, labHeader, instituteSign,
        cctvHall, cctvStreet, cctvAirlock, cctvCrowd,
      ].forEach((c) => c.tex.dispose());
    },
  };
}

function drawSignBanner(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, fg: string, bg: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(h * 0.56)}px "Arial Black", "SF Pro Display", system-ui, sans-serif`;
  ctx.fillText(text, w / 2, h / 2 + 4);
}

function drawInstituteSign(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f2f4f8";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#263245";
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.fillStyle = "#182436";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 56px "SF Pro Display", system-ui, sans-serif`;
  ctx.fillText("INSTITUT FÜR", w / 2, h * 0.34);
  ctx.font = `800 42px "SF Pro Display", system-ui, sans-serif`;
  ctx.fillStyle = "#31547d";
  ctx.fillText("VERHALTENSFORSCHUNG", w / 2, h * 0.62);
  ctx.font = `700 28px "SF Mono", monospace`;
  ctx.fillStyle = "#6c7a8f";
  ctx.fillText("SEKTOR B · EINGANG 7", w / 2, h * 0.82);
}

function drawLabHeaderBanner(ctx: CanvasRenderingContext2D, w: number, h: number, text: string) {
  // Sleek dark obsidian plaque with glowing cyan-white lettering (no bulky border box, ref_91.5!)
  ctx.fillStyle = "#060b12";
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#68d8ff";
  ctx.shadowBlur = 26;
  ctx.fillStyle = "#dcf3ff";
  ctx.font = `900 ${Math.round(h * 0.56)}px "Arial Black", "SF Pro Display", system-ui, sans-serif`;
  ctx.fillText(text, w / 2, h / 2 + 4);
  ctx.shadowBlur = 0;
}

function stampChar(
  ctx: CanvasRenderingContext2D,
  cfg: ModernCharConfig,
  opts: DrawCharOpts,
  cx: number,
  soleY: number,
  height: number
) {
  const scale = height / 1000;
  ctx.save();
  ctx.translate(cx - 300 * scale, soleY - 955 * scale);
  ctx.scale(scale, scale);
  drawModernChar(ctx, cfg, opts);
  ctx.restore();
}

function drawCctvChrome(ctx: CanvasRenderingContext2D, w: number, h: number, label: string, lightTopBar = false) {
  // Subtle CRT/CCTV scanlines across the whole feed
  ctx.fillStyle = "rgba(0,0,0,0.11)";
  for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 2);

  if (lightTopBar) {
    ctx.fillStyle = "rgba(18, 22, 30, 0.38)";
    ctx.fillRect(0, 0, w, 62);
  }

  // Left camera label
  ctx.fillStyle = "#e8f0f8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `800 24px "SF Mono", "Menlo", monospace`;
  ctx.fillText(label, 28, 34);

  // Right glowing red REC indicator (just like ref_91.5 & ref_97.5!)
  ctx.save();
  ctx.shadowColor = "#ff2e24";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#ff332b";
  ctx.beginPath();
  ctx.arc(w - 108, 34, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.font = `800 24px "SF Mono", "Menlo", monospace`;
  ctx.fillText("REC", w - 88, 35);
}

function drawCctvHall(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Lower-left desk monitor: Wide Bunker Hall with glowing cyan 50 screen + 11 REAL cartoon residents!
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#141c24");
  bg.addColorStop(0.68, "#1b242e");
  bg.addColorStop(1, "#0d1218");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Wall panel seams
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 3;
  for (let x = 120; x < w; x += 140) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h * 0.72);
    ctx.stroke();
  }

  // Cyan "50" screen mounted high on center back wall
  ctx.save();
  ctx.shadowColor = "#55e4f5";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#4bcce0";
  ctx.fillRect(w * 0.36, 76, w * 0.28, 102);
  ctx.restore();
  ctx.strokeStyle = "#16202b";
  ctx.lineWidth = 6;
  ctx.strokeRect(w * 0.36, 76, w * 0.28, 102);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 58px "Arial Black", sans-serif`;
  ctx.fillText("50", w * 0.5, 130);

  // Back row (6 real diverse residents)
  const backSeeds = [12, 18, 24, 9, 15, 27];
  backSeeds.forEach((seed, i) => {
    stampChar(
      ctx,
      makeDiverseCrowdMember(seed),
      { expr: i % 2 === 0 ? "neutral" : "nervous", armPose: "idle", lookX: (i % 3) - 1 },
      135 + i * 136,
      h * 0.87,
      280
    );
  });

  // Front row (6 real diverse residents)
  const frontSeeds = [2, 3, 4, 6, 7, 10];
  frontSeeds.forEach((seed, i) => {
    stampChar(
      ctx,
      makeDiverseCrowdMember(seed),
      { expr: i === 2 || i === 4 ? "suspicious" : "neutral", armPose: i % 2 === 0 ? "hips" : "idle" },
      105 + i * 150,
      h * 0.99,
      325
    );
  });

  drawCctvChrome(ctx, w, h, "KAM 1 · HALLE");
}

function drawCctvStreet(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Upper-right wall monitor: Crisp architectural street view with REAL Hero C standing outside wooden doorway (ref_91.5!)
  // Light grey concrete upper facade
  ctx.fillStyle = "#cbd1d9";
  ctx.fillRect(0, 0, w, h * 0.54);
  // Subtle horizontal siding lines on concrete wall
  ctx.strokeStyle = "rgba(80, 90, 105, 0.14)";
  ctx.lineWidth = 2;
  for (let y = 70; y < h * 0.54; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Darker grey mid dado band
  ctx.fillStyle = "#9da4ae";
  ctx.fillRect(0, h * 0.54, w, h * 0.24);
  // Sidewalk ground
  ctx.fillStyle = "#767d87";
  ctx.fillRect(0, h * 0.78, w, h * 0.22);

  // Warm wooden doorway surround on left (matching our street building!)
  const woodX = w * 0.11;
  const woodW = w * 0.30;
  const woodY = h * 0.14;
  const woodH = h * 0.64;
  ctx.fillStyle = "#b08c63";
  ctx.fillRect(woodX, woodY, woodW, woodH);
  ctx.strokeStyle = "rgba(70, 48, 25, 0.28)";
  ctx.lineWidth = 3;
  for (let px = woodX + 24; px < woodX + woodW; px += 28) {
    ctx.beginPath();
    ctx.moveTo(px, woodY);
    ctx.lineTo(px, woodY + woodH);
    ctx.stroke();
  }

  // Dark recessed doorway opening inside wooden surround
  ctx.fillStyle = "#191c22";
  ctx.fillRect(woodX + woodW * 0.28, woodY + woodH * 0.19, woodW * 0.44, woodH * 0.81);
  ctx.strokeStyle = "#2d323d";
  ctx.lineWidth = 5;
  ctx.strokeRect(woodX + woodW * 0.28, woodY + woodH * 0.19, woodW * 0.44, woodH * 0.81);

  // REAL Hero C (Variant C — Ocker Zip-Hoodie + Crossbody!) standing stunned outside!
  stampChar(
    ctx,
    HERO_CFG,
    { view: "front", expr: "nervous", armPose: "hips", lookX: -0.25 },
    w * 0.56,
    h * 0.94,
    375
  );

  drawCctvChrome(ctx, w, h, "KAM 4 · STRASSE", true);
}

function drawCctvAirlock(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Lower-right desk monitor (and hero monitor behind red button in ref_97.5!):
  // Deep crimson-black airlock + glowing white open doorway!
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#1c0507");
  bg.addColorStop(1, "#2a090d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark red doorway alcove recess
  ctx.fillStyle = "#421419";
  ctx.fillRect(w * 0.28, 92, w * 0.44, h - 108);

  // Glowing white open doorway rectangle in center
  ctx.save();
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#f4f6fa";
  ctx.fillRect(w * 0.41, 122, w * 0.18, h - 160);
  ctx.restore();

  drawCctvChrome(ctx, w, h, "KAM 3 · SCHLEUSE");
}

function drawCctvCrowd(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Upper-left wall monitor: Close-in bunker crowd with cyan "50" screen & detailed diverse faces (ref_91.5!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#111a24");
  bg.addColorStop(1, "#090e15");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Cyan "50" screen on upper left-center
  ctx.save();
  ctx.shadowColor = "#55e4f5";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#47c7db";
  ctx.fillRect(w * 0.08, 72, w * 0.34, 96);
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 56px "Arial Black", sans-serif`;
  ctx.fillText("50", w * 0.25, 124);

  // Back crowd row (5 characters)
  [21, 13, 25, 16, 22].forEach((seed, i) => {
    stampChar(
      ctx,
      makeDiverseCrowdMember(seed),
      { expr: i % 2 === 0 ? "neutral" : "suspicious", armPose: "idle" },
      140 + i * 168,
      h * 0.89,
      330
    );
  });

  // Front crowd row (6 crisp large characters — faces, glasses, dresses, beards crystal clear!)
  [3, 4, 6, 7, 9, 2].forEach((seed, i) => {
    stampChar(
      ctx,
      makeDiverseCrowdMember(seed),
      { expr: i === 1 || i === 4 ? "nervous" : "neutral", armPose: i % 2 === 0 ? "hips" : "idle" },
      95 + i * 155,
      h * 1.04,
      385
    );
  });

  drawCctvChrome(ctx, w, h, "KAM 2 · SEKTOR B");
}

/** Updates giant bunker status screen synchronized to timeline.json */
export function paintMainBoard(pack: Ep01ScreenPack, t: number) {
  const { ctx, canvas, tex } = pack.mainBoard;
  const w = canvas.width;
  const h = canvas.height;

  // Mode 1: Normal teal screen (0..alert_trigger, AND brief calm moment 104.16..105.45 right before alarm snaps red again!)
  const isFinalCalmReset = t >= B.bunker_return && t < B.bunker_return + 1.25;
  if (t < B.alert_trigger || isFinalCalmReset) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0b2833");
    g.addColorStop(1, "#041118");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#4be1e8";
    ctx.lineWidth = 14;
    ctx.strokeRect(44, 44, w - 88, h - 88);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#7cf2f7";
    ctx.font = `800 44px "SF Pro Display", system-ui, sans-serif`;
    ctx.fillText("SYSTEM „ARCHE“ · BUNKER NR. 7", w / 2, 130);

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 260px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("50", w / 2, 405);

    ctx.fillStyle = "#bfeef2";
    ctx.font = `900 76px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("PLÄTZE", w / 2, 575);

    const showFull = isFinalCalmReset || t >= B.hall_screen + 1.4;
    ctx.fillStyle = showFull ? "#ffe047" : "#4be1e8";
    ctx.font = `900 66px "Arial Black", system-ui, sans-serif`;
    ctx.fillText(showFull ? "ALLE BELEGT" : "KAPAZITÄT", w / 2, 690);

    const filled = isFinalCalmReset ? 50 : Math.min(50, Math.floor(38 + Math.max(0, t - B.hall_screen) * 6.5));
    const cols = 10;
    const cell = 60;
    const gap = 14;
    const gridW = cols * cell + (cols - 1) * gap;
    const gx0 = (w - gridW) / 2;
    const gy0 = 785;
    for (let i = 0; i < 50; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      ctx.fillStyle = i < filled ? "#3ef5a3" : "rgba(255,255,255,0.12)";
      ctx.fillRect(gx0 + c * (cell + gap), gy0 + r * (cell + gap), cell, cell - 8);
    }
    tex.needsUpdate = true;
    return;
  }

  // Mode 3: Final Twist (bunker_return+): PLÄTZE 49 / MENSCHEN 50
  if (t >= B.bunker_return) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#5c090e");
    g.addColorStop(1, "#1e0305");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#ff3b30";
    ctx.lineWidth = 16;
    ctx.strokeRect(42, 42, w - 84, h - 84);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ff8078";
    ctx.font = `800 42px "SF Pro Display", system-ui, sans-serif`;
    ctx.fillText("SYSTEM „ARCHE“ · BUNKER NR. 7", w / 2, 128);

    ctx.fillStyle = "#ff4a40";
    ctx.font = `900 58px "Arial Black", system-ui, sans-serif`;
    ctx.fillText("ÜBERZÄHLIGE PERSON", w / 2, 260);

    if (t >= B.show_49) {
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ff3b30";
      ctx.shadowBlur = 22;
      ctx.font = `900 104px "Arial Black", system-ui, sans-serif`;
      ctx.fillText("PLÄTZE – 49", w / 2, 540);
      ctx.shadowBlur = 0;
    }

    if (t >= B.show_50) {
      ctx.fillStyle = "#ffe047";
      ctx.shadowColor = "#ff3b30";
      ctx.shadowBlur = 26;
      ctx.font = `900 90px "Arial Black", system-ui, sans-serif`;
      ctx.fillText("MENSCHEN – 50", w / 2, 790);
      ctx.shadowBlur = 0;
    } else if (t < B.show_49) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 118px "Arial Black", system-ui, sans-serif`;
      ctx.fillText("ACHTUNG!", w / 2, 600);
    }

    ctx.fillStyle = "#ff9994";
    ctx.font = `800 52px "SF Mono", monospace`;
    ctx.fillText("NEUSTART · 10:00", w / 2, 1080);

    tex.needsUpdate = true;
    return;
  }

  // Mode 2: Red Alert 51 PERSONEN ERKANNT + ticking countdown
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#4c080c");
  g.addColorStop(1, "#1a0204");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#ff3b30";
  ctx.lineWidth = 16;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ff8a82";
  ctx.font = `800 42px "SF Pro Display", system-ui, sans-serif`;
  ctx.fillText("SYSTEM „ARCHE“ · BUNKER NR. 7", w / 2, 125);

  ctx.fillStyle = "#ff4e45";
  ctx.font = `900 108px "Arial Black", system-ui, sans-serif`;
  ctx.fillText("ACHTUNG!", w / 2, 265);

  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ff2e2e";
  ctx.shadowBlur = 32;
  ctx.font = `900 280px "Arial Black", system-ui, sans-serif`;
  ctx.fillText("51", w / 2, 540);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#f7f7fa";
  ctx.font = `900 54px "Arial Black", system-ui, sans-serif`;
  ctx.fillText("PERSONEN ERKANNT", w / 2, 745);

  ctx.fillStyle = "#ffb8b3";
  ctx.font = `800 54px "SF Pro Display", system-ui, sans-serif`;
  ctx.fillText("MAX. PLÄTZE: 50", w / 2, 855);

  let remSec = 595;
  if (t < B.turn_to_you) remSec = Math.max(582, 600 - Math.floor((t - B.computer_alert) * 2.5));
  else if (t < B.timer_5min) remSec = Math.max(310, 560 - Math.floor((t - B.turn_to_you) * 12));
  else if (t < B.stubborn_51) remSec = Math.max(255, 300 - Math.floor((t - B.timer_5min) * 3.5));
  else if (t < B.timer_2min) remSec = Math.max(130, 220 - Math.floor((t - B.stubborn_51) * 10));
  else remSec = Math.max(60, 120 - Math.floor((t - B.timer_2min) * 3.8));

  const mm = String(Math.floor(remSec / 60)).padStart(2, "0");
  const ss = String(remSec % 60).padStart(2, "0");

  ctx.fillStyle = "#ffe047";
  ctx.font = `900 132px "SF Mono", "Menlo", monospace`;
  ctx.fillText(`${mm}:${ss}`, w / 2, 1065);

  tex.needsUpdate = true;
}

export function paintScanBoard(pack: Ep01ScreenPack, t: number) {
  const { ctx, canvas, tex } = pack.scanBoard;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#0a1424";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#4be1e8";
  ctx.lineWidth = 14;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  const p = Math.max(0, Math.min(1, (t - B.scan_board) / 1.4));
  const count = Math.round(p * 50);

  ctx.textAlign = "center";
  ctx.fillStyle = "#91efff";
  ctx.font = `900 58px "Arial Black", sans-serif`;
  ctx.fillText("AUSWEISPRÜFUNG", w / 2, 185);

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 175px "Arial Black", sans-serif`;
  ctx.fillText(`${count} / 50`, w / 2, 430);

  const bx = 95;
  const bw = w - 190;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(bx, 540, bw, 58);
  ctx.fillStyle = "#3ef5a3";
  ctx.fillRect(bx, 540, bw * p, 58);

  if (count >= 50) {
    ctx.fillStyle = "#3ef5a3";
    ctx.font = `900 66px "Arial Black", sans-serif`;
    ctx.fillText("ALLE 50 GÜLTIG ✓", w / 2, 740);
    ctx.fillStyle = "#ff5c52";
    ctx.font = `800 46px "SF Mono", monospace`;
    ctx.fillText("SENSOR-STATUS: 51 (!)", w / 2, 860);
  } else {
    ctx.fillStyle = "#c8d8eb";
    ctx.font = `700 44px "SF Mono", monospace`;
    ctx.fillText("SCANNE ARMBÄNDER...", w / 2, 740);
  }
  tex.needsUpdate = true;
}

export function paintTerminal(pack: Ep01ScreenPack, t: number) {
  const { ctx, canvas, tex } = pack.terminal;
  const w = canvas.width;
  const h = canvas.height;

  const denied = t >= B.access_denied - 0.1;
  if (denied) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 24);
    ctx.fillStyle = `rgb(${Math.round(170 * pulse)}, 14, 20)`;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#ff9999";
    ctx.lineWidth = 16;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 94px "Arial Black", sans-serif`;
    ctx.fillText("ZUGRIFF", w / 2, h * 0.41);
    ctx.fillText("VERWEIGERT", w / 2, h * 0.62);
    tex.needsUpdate = true;
    return;
  }

  ctx.fillStyle = "#081214";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#45e68b";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const lines = [
    "> ADMIN: KOMMANDANT_07",
    "> ABFRAGE: SYSTEMDATEN",
    "> SENSOR_ZÄHLUNG: 51",
    "> AUSWEIS_REGISTER: 50",
    "> ÖFFNE PROTOKOLL...",
  ];
  const progress = Math.max(0, (t - B.cmd_terminal) * 1.45);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `700 44px "SF Mono", "Menlo", monospace`;
  ctx.fillStyle = "#5cf29c";

  lines.forEach((ln, idx) => {
    const chars = Math.max(0, Math.min(ln.length, Math.floor((progress - idx * 0.6) * 32)));
    if (chars > 0) ctx.fillText(ln.slice(0, chars), 68, 86 + idx * 104);
  });
  tex.needsUpdate = true;
}

export function paintOxygenBoard(pack: Ep01ScreenPack, t: number) {
  const { ctx, canvas, tex } = pack.oxygenBoard;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#2b0507";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#ff3b30";
  ctx.lineWidth = 16;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  let sec = 10;
  if (t >= B.count_3 - 0.05) sec = 3;
  else if (t >= B.count_4 - 0.05) sec = 4;
  else if (t >= B.count_5 - 0.05) sec = 5;
  else if (t >= B.oxygen_announce + 0.8) sec = Math.max(6, 10 - Math.floor((t - (B.oxygen_announce + 0.8)) * 1.1));

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ff7870";
  ctx.font = `900 52px "Arial Black", sans-serif`;
  ctx.fillText("SAUERSTOFFSTOPP O₂", w / 2, h * 0.27);

  ctx.fillStyle = "#ff3b30";
  ctx.shadowColor = "#ff2a2a";
  ctx.shadowBlur = 28;
  ctx.font = `900 220px "SF Mono", "Menlo", monospace`;
  ctx.fillText(`00:${String(sec).padStart(2, "0")}`, w / 2, h * 0.67);
  ctx.shadowBlur = 0;

  tex.needsUpdate = true;
}

export function paintClipboard(pack: Ep01ScreenPack, t: number) {
  const { ctx, canvas, tex } = pack.clipboard;
  const w = canvas.width;
  const h = canvas.height;

  // Rich warm dark-oak clipboard frame (ref_95.5!)
  ctx.fillStyle = "#6e4914";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#3a2508";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Off-white paper sheet with subtle soft shadow
  const px = 48;
  const py = 56;
  const pw = w - 96;
  const ph = h - 112;
  ctx.fillStyle = "#e8e7e4";
  ctx.fillRect(px, py, pw, ph);
  const paperGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  paperGrad.addColorStop(0, "#f5f4f0");
  paperGrad.addColorStop(1, "#dcdcd8");
  ctx.fillStyle = paperGrad;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = "#1c1712";
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);

  // Printed header
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#141820";
  ctx.font = `900 66px "Arial Black", "SF Pro Display", sans-serif`;
  ctx.fillText("STUDIE „51“", w / 2, 168);

  ctx.fillStyle = "#2d3542";
  ctx.font = `700 35px "SF Mono", "Menlo", monospace`;
  ctx.fillText("GRUPPE NR. 1  ·  50 PERS.", w / 2, 244);

  // Thick crisp divider line
  ctx.strokeStyle = "#1c2028";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(108, 304);
  ctx.lineTo(w - 108, 304);
  ctx.stroke();

  // Faint horizontal ruled notebook lines across the page (ref_95.5!)
  ctx.strokeStyle = "rgba(110, 118, 130, 0.25)";
  ctx.lineWidth = 2;
  for (let ly = 485; ly <= 1045; ly += 140) {
    ctx.beginPath();
    ctx.moveTo(108, ly);
    ctx.lineTo(w - 108, ly);
    ctx.stroke();
  }

  // Animated crisp red marker handwriting
  const p = Math.max(0, Math.min(1, (t - B.clipboard_write + 0.08) / 2.35));
  const noteLines = ["TESTPERSON 1", "NACH 9 MINUTEN", "AUSGESCHLOSSEN."];
  const fullLen = noteLines.join("").length;
  let rem = Math.floor(p * fullLen);

  ctx.fillStyle = "#b5161c";
  ctx.font = `900 64px "Marker Felt", "Comic Sans MS", "Arial Black", sans-serif`;
  let cursorX = w / 2;
  let cursorY = 452;
  noteLines.forEach((line, idx) => {
    const take = Math.max(0, Math.min(line.length, rem));
    rem -= take;
    const shown = line.slice(0, take);
    const y = 452 + idx * 140;
    if (shown.length > 0) {
      ctx.fillText(shown, w / 2, y);
      const met = ctx.measureText(shown);
      cursorX = w / 2 + met.width / 2 + 6;
      cursorY = y;
    }
  });

  // Clean cartoon hand gripping dark-blue marker (matching ref_95.5 — NO boxy sleeve rectangle!)
  if (p > 0.02 && p < 0.99) {
    ctx.save();
    ctx.translate(cursorX, cursorY);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Dark-blue marker angled diagonally up-left from tip
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 10;
    ctx.save();
    ctx.rotate(-0.48);
    ctx.fillStyle = "#223d82";
    ctx.beginPath();
    ctx.roundRect(-16, -125, 40, 140, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Clean cartoon palm + curved index finger gripping marker from the right!
    ctx.fillStyle = "#eed2b5";
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 10;
    // Palm / hand base on the right
    ctx.beginPath();
    ctx.ellipse(112, 48, 86, 94, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rounded index finger pressing along marker shaft
    ctx.save();
    ctx.translate(58, 22);
    ctx.rotate(-0.56);
    ctx.beginPath();
    ctx.roundRect(-24, -78, 48, 138, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  tex.needsUpdate = true;
}
