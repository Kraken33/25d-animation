import * as THREE from "three";
import timelineData from "../../../episodes/ep04-letzter-zug/voice/timeline.json";

export const B4 = timelineData as {
  hook_train: number;
  faster: number;
  doors_locked: number;
  empty_cab: number;
  brake_jammed: number;
  passengers_turn: number;
  wave_woman: number;
  window_freeze: number;
  no_reflection: number;
  phone_news: number;
  clock_2312: number;
  epiphany_smash: number;
  sparks_scream: number;
  count_5: number;
  count_4: number;
  count_3: number;
  train_stops: number;
  doors_escape: number;
  doors_shut: number;
  platform_monitor: number;
  one_victim: number;
  final_window: number;
  final_question: number;
  total_dur: number;
  total_frames: number;
};

type CanvasTex = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
};

function makeCanvas(w: number, h: number): CanvasTex {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return { canvas, ctx, tex };
}

export type Ep04Screens = {
  overheadLed: CanvasTex;
  brakePlaque: CanvasTex;
  phoneNews: CanvasTex;
  platformMonitor: CanvasTex;
  doorSign: CanvasTex;
  stationSign: CanvasTex;
  dispose: () => void;
};

export function createEp04Screens(): Ep04Screens {
  const overheadLed = makeCanvas(1024, 256);
  const brakePlaque = makeCanvas(512, 512);
  const phoneNews = makeCanvas(540, 900);
  const platformMonitor = makeCanvas(1024, 640);
  const doorSign = makeCanvas(512, 256);
  const stationSign = makeCanvas(1024, 256);

  // Paint static German station sign once
  {
    const { ctx } = stationSign;
    ctx.fillStyle = "#182334";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = "#e6b83a";
    ctx.fillRect(0, 0, 1024, 26);
    ctx.fillRect(0, 230, 1024, 26);
    ctx.fillStyle = "#f4f7fb";
    ctx.font = '900 76px "Arial Black", "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NORDSTADT · U7", 512, 128);
    stationSign.tex.needsUpdate = true;
  }

  return {
    overheadLed,
    brakePlaque,
    phoneNews,
    platformMonitor,
    doorSign,
    stationSign,
    dispose: () => {
      overheadLed.tex.dispose();
      brakePlaque.tex.dispose();
      phoneNews.tex.dispose();
      platformMonitor.tex.dispose();
      doorSign.tex.dispose();
      stationSign.tex.dispose();
    },
  };
}

/** Overhead red/amber German subway LED marquee */
export function paintOverheadLed(screens: Ep04Screens, t: number) {
  const { ctx, tex } = screens.overheadLed;
  const W = 1024;
  const H = 256;

  ctx.fillStyle = "#0b090e";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 2);

  const blink = Math.floor(t * 3.5) % 2 === 0;
  ctx.strokeStyle = t >= B4.doors_locked && t < B4.train_stops ? "#ff2a2a" : "#ffb020";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (t < B4.doors_locked) {
    const kmh = Math.min(152, Math.round(114 + t * 6.5));
    ctx.fillStyle = "#ffae24";
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText("LINIE U7 · LETZTER ZUG", W / 2, 74);
    ctx.fillStyle = blink ? "#ff3b2f" : "#ff6b3d";
    ctx.font = '900 72px "Arial Black", monospace';
    ctx.fillText(`${kmh} KM/H · KEIN HALT`, W / 2, 174);
  } else if (t < B4.clock_2312 - 0.5) {
    ctx.fillStyle = blink ? "#ff2626" : "#b81414";
    ctx.font = '900 84px "Arial Black", sans-serif';
    ctx.fillText("⚠ KEIN HALT ⚠", W / 2, 92);
    ctx.fillStyle = "#ffca42";
    ctx.font = '900 50px "Arial Black", monospace';
    ctx.fillText("23:11 · TÜREN VERRIEGELT", W / 2, 188);
  } else if (t < B4.sparks_scream) {
    const sec = Math.min(59, 12 + Math.floor((t - B4.clock_2312) * 3.2));
    ctx.fillStyle = "#ff3b2f";
    ctx.font = '900 118px "Arial Black", monospace';
    ctx.fillText(`23:12:${String(sec).padStart(2, "0")}`, W / 2, 106);
    ctx.fillStyle = "#ffe066";
    ctx.font = '900 40px "Arial Black", sans-serif';
    ctx.fillText("NOTFALL · EINSTURZ IN 2 MIN", W / 2, 206);
  } else if (t < B4.train_stops) {
    let sec = 54;
    if (t >= B4.count_3) sec = 59;
    else if (t >= B4.count_4) sec = 58;
    else if (t >= B4.count_5) sec = 57;
    else sec = 54 + Math.min(2, Math.floor((t - B4.sparks_scream) * 0.7));

    ctx.fillStyle = blink ? "#ff2222" : "#ff6633";
    ctx.font = '900 118px "Arial Black", monospace';
    ctx.fillText(`23:13:${String(sec).padStart(2, "0")}`, W / 2, 106);
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText("NOTBREMSUNG AKTIV!", W / 2, 206);
  } else {
    ctx.fillStyle = "#3ce88a";
    ctx.font = '900 76px "Arial Black", sans-serif';
    ctx.fillText("HALT · 23:14", W / 2, 98);
    ctx.fillStyle = "#f2f5fa";
    ctx.font = '900 46px "Arial Black", sans-serif';
    ctx.fillText(t >= B4.doors_shut ? "TÜREN GESCHLOSSEN" : "AUSSTIEG BAHNSTEIG", W / 2, 186);
  }

  tex.needsUpdate = true;
}

/** Door sign & lock status (German) */
export function paintDoorSign(screens: Ep04Screens, t: number) {
  const { ctx, tex } = screens.doorSign;
  const W = 512;
  const H = 256;
  const locked = t >= B4.doors_locked && (t < B4.doors_escape || t >= B4.doors_shut);
  const blink = Math.floor(t * 4) % 2 === 0;

  ctx.fillStyle = "#161a22";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = locked ? "#ff2b2b" : "#3ce88a";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = locked ? (blink ? "#ff2b2b" : "#cc1818") : "#3ce88a";
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.fillText(locked ? "🔒 VERRIEGELT" : "✓ TÜREN OFFEN", W / 2, 96);

  ctx.fillStyle = "#d9e1ee";
  ctx.font = '700 34px "Arial Black", sans-serif';
  ctx.fillText("NOTAUSGANG", W / 2, 178);
  tex.needsUpdate = true;
}

/** Emergency brake / manual override plaque (German) */
export function paintBrakePlaque(screens: Ep04Screens, t: number) {
  const { ctx, tex } = screens.brakePlaque;
  const W = 512;
  const H = 512;
  const isOverride = t >= B4.epiphany_smash;
  const smashed = t >= B4.epiphany_smash + 3.45;
  const blink = Math.floor(t * 4.5) % 2 === 0;

  ctx.fillStyle = "#b81d18";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#f2c12e";
  ctx.fillRect(0, 0, W, 56);
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = "#141418";
  for (let x = -40; x < W + 40; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 12, 56);
    ctx.lineTo(x - 20, 56);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, H - 56);
    ctx.lineTo(x + 32, H - 56);
    ctx.lineTo(x + 12, H);
    ctx.lineTo(x - 20, H);
    ctx.closePath();
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = isOverride ? '900 38px "Arial Black", sans-serif' : '900 54px "Arial Black", sans-serif';
  ctx.fillText(isOverride ? "NOTENTRIEGELUNG" : "NOTBREMSE", W / 2, 138);

  ctx.fillStyle = "#0e0c12";
  ctx.fillRect(36, 206, W - 72, 118);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 206, W - 72, 118);

  if (!isOverride) {
    ctx.fillStyle = blink ? "#ff2a2a" : "#ff6644";
    ctx.font = '900 46px "Arial Black", sans-serif';
    ctx.fillText("GESPERRT", W / 2, 265);
    ctx.fillStyle = "#ffe28a";
    ctx.font = '700 30px "Arial Black", sans-serif';
    ctx.fillText("HEBEL BLOCKIERT", W / 2, 392);
  } else if (!smashed) {
    ctx.fillStyle = "#ffe047";
    ctx.font = '900 32px "Arial Black", sans-serif';
    ctx.fillText("SCHEIBE EINSCHLAGEN", W / 2, 265);
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 30px "Arial Black", sans-serif';
    ctx.fillText("MANUELL AUSLÖSEN", W / 2, 392);
  } else {
    ctx.fillStyle = "#3ce88a";
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText("AKTIVIERT!", W / 2, 265);
    ctx.strokeStyle = "rgba(220,245,255,0.88)";
    ctx.lineWidth = 5;
    const cx = 256;
    const cy = 265;
    for (const [dx, dy] of [
      [-190, -140], [180, -130], [-210, 90], [200, 120], [30, -180], [-40, 170],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * 0.55, cy + dy * 0.45);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
    }
  }

  tex.needsUpdate = true;
}

/** Passenger's smartphone screen showing the 23:14 German breaking news! */
export function paintPhoneNews(screens: Ep04Screens, t: number) {
  const { ctx, tex } = screens.phoneNews;
  const W = 540;
  const H = 900;
  const pulse = 0.55 + 0.45 * Math.sin(t * 7.0);

  ctx.fillStyle = "#10141f";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#1a2236";
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = "#c8d6f0";
  ctx.font = '700 28px "Inter", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("23:14  ·  5G", 28, 32);
  ctx.textAlign = "right";
  ctx.fillText("NEWS 24", W - 28, 32);

  ctx.fillStyle = "#d91e28";
  ctx.fillRect(0, 62, W, 92);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("⚡ EILMELDUNG", W / 2, 108);

  ctx.fillStyle = "#1b2438";
  ctx.fillRect(28, 180, W - 56, 210);
  ctx.strokeStyle = "#ff3b30";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 180, W - 56, 210);

  ctx.fillStyle = "#ff2e2e";
  ctx.fillRect(52, 206, 178, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 40px "Arial Black", monospace';
  ctx.fillText("23:14", 141, 235);

  ctx.fillStyle = "#ffd644";
  ctx.font = '900 34px "Arial Black", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("LINIE U7", 252, 235);

  ctx.fillStyle = "#f2f6ff";
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("TUNNEL-EINSTURZ", W / 2, 322);

  ctx.fillStyle = "#dbe4f5";
  ctx.font = '700 31px "Arial", sans-serif';
  ctx.fillText("Schweres U-Bahn-Unglück", W / 2, 456);
  ctx.fillText("im Tunnel kurz vor", W / 2, 502);
  ctx.fillText("Station «Nordstadt».", W / 2, 548);

  ctx.fillStyle = `rgba(217, 24, 34, ${(0.82 + 0.18 * pulse).toFixed(2)})`;
  ctx.fillRect(36, 616, W - 72, 194);
  ctx.strokeStyle = "#ff9999";
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 616, W - 72, 194);

  ctx.fillStyle = "#ffffff";
  ctx.font = '900 76px "Arial Black", sans-serif';
  ctx.fillText("7 TOTE", W / 2, 692);
  ctx.fillStyle = "#ffe580";
  ctx.font = '700 28px "Arial Black", sans-serif';
  ctx.fillText("KEINE ÜBERLEBENDEN", W / 2, 766);

  tex.needsUpdate = true;
}

/** Giant station platform monitor: glitches & rewrites 7 TOTE -> 6 ÜBERLEBENDE · 1 OPFER! */
export function paintPlatformMonitor(screens: Ep04Screens, t: number) {
  const { ctx, tex } = screens.platformMonitor;
  const W = 1024;
  const H = 640;

  const glitchStart = B4.platform_monitor + 2.2;
  const glitchEnd = glitchStart + 0.55;
  const rewritten = t >= glitchEnd;
  const inGlitch = t >= glitchStart && t < glitchEnd;

  ctx.fillStyle = "#0e1522";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = rewritten ? "#3ce88a" : "#ff2e2e";
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = rewritten ? "#183642" : "#c81d25";
  ctx.fillRect(16, 16, W - 32, 98);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rewritten ? "⚡ UPDATE · 23:14 · U7" : "⚡ EILMELDUNG · 23:14 · U7", W / 2, 66);

  if (!rewritten) {
    ctx.fillStyle = "#e8effa";
    ctx.font = '900 54px "Arial Black", sans-serif';
    ctx.fillText("U-BAHN-UNGLÜCK IM TUNNEL", W / 2, 224);

    ctx.fillStyle = "#c91c24";
    ctx.fillRect(96, 316, W - 192, 210);
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 108px "Arial Black", sans-serif';
    ctx.fillText("7 TOTE", W / 2, 422);
  } else {
    ctx.fillStyle = "#173d2e";
    ctx.fillRect(64, 146, W - 128, 152);
    ctx.strokeStyle = "#3ce88a";
    ctx.lineWidth = 6;
    ctx.strokeRect(64, 146, W - 128, 152);
    ctx.fillStyle = "#5affaa";
    ctx.font = '900 72px "Arial Black", sans-serif';
    ctx.fillText("6 ÜBERLEBENDE", W / 2, 224);

    const showVictim = t >= B4.one_victim - 0.3;
    ctx.fillStyle = showVictim ? "#b81420" : "#3a141b";
    ctx.fillRect(64, 338, W - 128, 236);
    ctx.strokeStyle = "#ff5555";
    ctx.lineWidth = 6;
    ctx.strokeRect(64, 338, W - 128, 236);

    ctx.fillStyle = "#ffffff";
    ctx.font = '900 84px "Arial Black", sans-serif';
    ctx.fillText("1 OPFER", W / 2, 422);

    ctx.fillStyle = "#ffe066";
    ctx.font = '900 36px "Arial Black", sans-serif';
    ctx.fillText("DER MANN AN DER NOTBREMSE", W / 2, 518);
  }

  if (inGlitch) {
    const p = (t - glitchStart) / (glitchEnd - glitchStart);
    for (let i = 0; i < 14; i++) {
      const y = ((i * 47 + Math.floor(p * 320)) % (H - 40)) + 16;
      const h = 10 + (i % 4) * 10;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,40,60,0.65)" : i % 3 === 1 ? "rgba(60,245,255,0.55)" : "rgba(255,255,255,0.45)";
      ctx.fillRect(16, y, W - 32, h);
    }
  }

  tex.needsUpdate = true;
}
