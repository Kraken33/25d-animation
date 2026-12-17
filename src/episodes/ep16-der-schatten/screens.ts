import * as THREE from "three";
import timelineData from "../../../episodes/ep16-der-schatten/voice/timeline.json";

export const B16 = timelineData as {
  s01: number;
  s02: number;
  s03: number;
  s04: number;
  s05: number;
  s06: number;
  s07: number;
  s08: number;
  s09: number;
  s10: number;
  p01_end: number;
  p02_end: number;
  p03_start: number;
  p03_end: number;
  p06_end: number;
  p07_start: number;
  p07_end: number;
  p08_start: number;
  p09_start: number;
  p09_end: number;
  p10_start: number;
  p11_end: number;
  p12_start: number;
  total_dur: number;
  total_frames: number;
};

export type ShotKey16 =
  | "s01"
  | "s02"
  | "s03"
  | "s04"
  | "s05"
  | "s06"
  | "s07"
  | "s08"
  | "s09"
  | "s10";

const SHOT_LIST: Array<{ key: ShotKey16; t0: number; t1: number }> = [
  { key: "s01", t0: B16.s01, t1: B16.s02 },
  { key: "s02", t0: B16.s02, t1: B16.s03 },
  { key: "s03", t0: B16.s03, t1: B16.s04 },
  { key: "s04", t0: B16.s04, t1: B16.s05 },
  { key: "s05", t0: B16.s05, t1: B16.s06 },
  { key: "s06", t0: B16.s06, t1: B16.s07 },
  { key: "s07", t0: B16.s07, t1: B16.s08 },
  { key: "s08", t0: B16.s08, t1: B16.s09 },
  { key: "s09", t0: B16.s09, t1: B16.s10 },
  { key: "s10", t0: B16.s10, t1: B16.total_dur + 0.5 },
];

export function activeShot16(t: number): ShotKey16 {
  for (let i = SHOT_LIST.length - 1; i >= 0; i--) {
    if (t >= SHOT_LIST[i].t0) return SHOT_LIST[i].key;
  }
  return "s01";
}

export function shotProgress16(t: number, key: ShotKey16): number {
  const row = SHOT_LIST.find((r) => r.key === key);
  if (!row) return 0;
  const dur = Math.max(0.001, row.t1 - row.t0);
  return Math.max(0, Math.min(1, (t - row.t0) / dur));
}

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws the exact iconic humanoid shadow silhouette (head, shoulders, slightly spread arms,
 * torso, tapered legs & shoes) used BOTH for the black shadow victim AND the white chalk outline!
 */
function traceHumanoidShadowPath(ctx: CanvasRenderingContext2D, cx: number, topY: number, botY: number) {
  const h = botY - topY;
  const u = (frac: number) => topY + frac * h;
  ctx.beginPath();
  ctx.moveTo(cx - 46, u(0.03));
  ctx.lineTo(cx - 18, u(0.03));
  ctx.lineTo(cx - 14, u(0.36));
  ctx.lineTo(cx + 14, u(0.36));
  ctx.lineTo(cx + 18, u(0.03));
  ctx.lineTo(cx + 46, u(0.03));
  ctx.lineTo(cx + 54, u(0.42));
  ctx.lineTo(cx + 132, u(0.56));
  ctx.bezierCurveTo(cx + 142, u(0.59), cx + 136, u(0.63), cx + 120, u(0.62));
  ctx.lineTo(cx + 68, u(0.56));
  ctx.lineTo(cx + 64, u(0.72));
  ctx.lineTo(cx + 26, u(0.75));
  ctx.bezierCurveTo(cx + 76, u(0.79), cx + 76, u(0.97), cx, u(0.97));
  ctx.bezierCurveTo(cx - 76, u(0.97), cx - 76, u(0.79), cx - 26, u(0.75));
  ctx.lineTo(cx - 64, u(0.72));
  ctx.lineTo(cx - 68, u(0.56));
  ctx.lineTo(cx - 120, u(0.62));
  ctx.bezierCurveTo(cx - 136, u(0.63), cx - 142, u(0.59), cx - 132, u(0.56));
  ctx.lineTo(cx - 54, u(0.42));
  ctx.closePath();
}

export type Ep16Textures = {
  shadowVictim: THREE.CanvasTexture;
  chalkOutline: THREE.CanvasTexture;
  wantedPoster: THREE.CanvasTexture;
  murderSign: THREE.CanvasTexture;
  phonePolice: THREE.CanvasTexture;
  policeTape: THREE.CanvasTexture;
  erSign: THREE.CanvasTexture;
  ambulanceSign: THREE.CanvasTexture;
  marker1: THREE.CanvasTexture;
  marker2: THREE.CanvasTexture;
  marker3: THREE.CanvasTexture;
  policeCarSide: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  hospitalTile: THREE.CanvasTexture;
  windowLit: THREE.CanvasTexture;
  windowDim: THREE.CanvasTexture;
  wallClock: THREE.CanvasTexture;
  ekgCanvas: HTMLCanvasElement;
  ekgTex: THREE.CanvasTexture;
  updateEkg: (t: number, flatline: boolean) => void;
  dispose: () => void;
};

export function createEp16Textures(): Ep16Textures {
  const shadowVictim = makeTex(512, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    traceHumanoidShadowPath(ctx, w * 0.5, 28, h - 36);
    ctx.fillStyle = "#000000";
    ctx.fill();
  });

  const chalkOutline = makeTex(512, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(1.13, 1.07);
    ctx.translate(-w * 0.5, -h * 0.5);
    traceHumanoidShadowPath(ctx, w * 0.5, 28, h - 36);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.98)";
    ctx.lineWidth = 24;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "rgba(235, 240, 252, 0.58)";
    ctx.lineWidth = 34;
    ctx.setLineDash([14, 7, 22, 6]);
    ctx.stroke();
    ctx.restore();
  });

  const wantedPoster = makeTex(384, 512, (ctx, w, h) => {
    ctx.fillStyle = "#f4ead4";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#2b1d18";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = "#cc2424";
    ctx.font = "900 66px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GESUCHT", w / 2, 86);
    ctx.fillStyle = "#ffbf24";
    ctx.strokeStyle = "#261b18";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, 200, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 68, 200 + Math.sin(a) * 68);
      ctx.lineTo(w / 2 + Math.cos(a) * 90, 200 + Math.sin(a) * 90);
      ctx.stroke();
    }
    ctx.fillStyle = "#221818";
    ctx.font = "800 32px 'Helvetica Neue', Arial, sans-serif";
    ctx.fillText("DIE SONNE", w / 2, 332);
    ctx.fillText("IST ENTKOMMEN!", w / 2, 374);
    ctx.font = "700 22px 'Helvetica Neue', Arial, sans-serif";
    ctx.fillStyle = "#8a2820";
    ctx.fillText("NICHT DIREKT ANSEHEN!", w / 2, 434);
  });

  const murderSign = makeTex(768, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1b2e4a";
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = "#0e1828";
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 150px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MORD", w / 2, h / 2 + 6);
  });

  const phonePolice = makeTex(256, 448, (ctx, w, h) => {
    ctx.fillStyle = "#1c2e48";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#0a0e14";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = "#a8c0e0";
    ctx.font = "700 28px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Anruf läuft…", w / 2, 118);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 46px 'Helvetica Neue', Arial, sans-serif";
    ctx.fillText("POLIZEI", w / 2, 184);
    ctx.fillStyle = "#66b2ff";
    ctx.font = "800 34px 'Helvetica Neue', Arial, sans-serif";
    ctx.fillText("110", w / 2, 232);
    ctx.fillStyle = "#f02c2c";
    ctx.beginPath();
    ctx.arc(w / 2, 344, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, 356, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });

  const policeTape = makeTex(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = "#ffd626";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#18181f";
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.font = "900 58px 'Helvetica Neue', Arial, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText("POLIZEI  •  ABSPERRUNG  •  POLIZEI", w / 2, h / 2 + 2);
  });
  policeTape.wrapS = THREE.RepeatWrapping;
  policeTape.repeat.set(3, 1);

  const erSign = makeTex(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = "#24b56c";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#125c38";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 102px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NOTAUFNAHME", w / 2, h / 2 + 4);
  });

  const ambulanceSign = makeTex(768, 192, (ctx, w, h) => {
    ctx.fillStyle = "#f4f7fa";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e0282c";
    ctx.fillRect(0, h - 26, w, 26);
    ctx.font = "900 96px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NOTARZT", w / 2, h * 0.44);
  });

  const makeMarker = (num: string) =>
    makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#ffd628";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#1b1612";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = "#181412";
      ctx.font = "900 164px 'Helvetica Neue', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(num, w / 2, h / 2 + 8);
    });
  const marker1 = makeMarker("1");
  const marker2 = makeMarker("2");
  const marker3 = makeMarker("3");

  const policeCarSide = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = "#f2f6fa";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1e4278";
    ctx.fillRect(0, h * 0.56, w, h * 0.44);
    ctx.fillStyle = "#ffd428";
    ctx.fillRect(0, h * 0.48, w, h * 0.10);
    ctx.fillStyle = "#18325c";
    ctx.font = "900 66px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("POLIZEI", w / 2, h * 0.26);
  });

  // Bright, crisp warm-tan concrete sidewalk tiles (matching @outofthisworld_9's readable contrast!)
  const sidewalkTile = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#918373";
    ctx.fillRect(0, 0, w, h);
    // Subtle warm tile variation per slab
    const tones = ["#8b7d6d", "#968878", "#8d8070", "#998b7b"];
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        ctx.fillStyle = tones[(gx * 3 + gy) % tones.length];
        ctx.fillRect(gx * 128 + 3, gy * 128 + 3, 122, 122);
      }
    }
    ctx.strokeStyle = "#695d52";
    ctx.lineWidth = 6;
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  sidewalkTile.wrapS = THREE.RepeatWrapping;
  sidewalkTile.wrapT = THREE.RepeatWrapping;
  sidewalkTile.repeat.set(10, 6);

  // Vivid clinical turquoise-mint hospital wall tiles with bright white wainscot band!
  const hospitalTile = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#5aaea4";
    ctx.fillRect(0, 0, w, h);
    // Lower darker dado tint + crisp white trim stripe
    ctx.fillStyle = "#48968e";
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = "#9fe0d6";
    ctx.fillRect(0, h * 0.60, w, 14);
    ctx.strokeStyle = "rgba(42, 92, 88, 0.45)";
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  hospitalTile.wrapS = THREE.RepeatWrapping;
  hospitalTile.wrapT = THREE.RepeatWrapping;
  hospitalTile.repeat.set(4, 2);

  // Multi-pane glowing apartment window (lit & dim variants)
  const windowLit = makeTex(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#fff09e");
    g.addColorStop(1, "#ffca4a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Subtle curtain shadow at top corners
    ctx.fillStyle = "rgba(180, 110, 30, 0.25)";
    ctx.fillRect(0, 0, w, 34);
    // Crisp window mullions
    ctx.strokeStyle = "#33262e";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h * 0.52);
    ctx.lineTo(w, h * 0.52);
    ctx.stroke();
  });

  const windowDim = makeTex(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#38466e");
    g.addColorStop(1, "#252f4d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1c2236";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h * 0.52);
    ctx.lineTo(w, h * 0.52);
    ctx.stroke();
  });

  // Operating Room Round Wall Clock!
  const wallClock = makeTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#f4f6f2";
    ctx.strokeStyle = "#263638";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hour ticks
    ctx.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 82, h / 2 + Math.sin(a) * 82);
      ctx.lineTo(w / 2 + Math.cos(a) * 98, h / 2 + Math.sin(a) * 98);
      ctx.stroke();
    }
    // Clock hands (11:15)
    ctx.strokeStyle = "#1c2226";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 - 24, h / 2 - 48);
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + 64, h / 2 + 4);
    ctx.stroke();
    ctx.strokeStyle = "#d92b2b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + 12, h / 2 + 72);
    ctx.stroke();
  });

  // Dynamic Live -> Flatline EKG Monitor CanvasTexture
  const ekgCanvas = document.createElement("canvas");
  ekgCanvas.width = 512;
  ekgCanvas.height = 288;
  const ekgCtx = ekgCanvas.getContext("2d")!;
  const ekgTex = new THREE.CanvasTexture(ekgCanvas);
  ekgTex.colorSpace = THREE.SRGBColorSpace;
  ekgTex.anisotropy = 4;

  function updateEkg(t: number, flatline: boolean) {
    const w = ekgCanvas.width;
    const h = ekgCanvas.height;
    ekgCtx.fillStyle = "#081c20";
    ekgCtx.fillRect(0, 0, w, h);

    ekgCtx.strokeStyle = "rgba(52, 190, 165, 0.25)";
    ekgCtx.lineWidth = 2;
    for (let x = 0; x < w; x += 36) {
      ekgCtx.beginPath();
      ekgCtx.moveTo(x, 0);
      ekgCtx.lineTo(x, h);
      ekgCtx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ekgCtx.beginPath();
      ekgCtx.moveTo(0, y);
      ekgCtx.lineTo(w, y);
      ekgCtx.stroke();
    }

    ekgCtx.strokeStyle = "#234e54";
    ekgCtx.lineWidth = 10;
    ekgCtx.strokeRect(5, 5, w - 10, h - 10);

    ekgCtx.strokeStyle = "#48ff94";
    ekgCtx.lineWidth = 8;
    ekgCtx.lineCap = "round";
    ekgCtx.lineJoin = "round";
    ekgCtx.beginPath();
    const midY = h * 0.56;
    if (flatline) {
      ekgCtx.moveTo(16, midY);
      ekgCtx.lineTo(w - 16, midY);
    } else {
      for (let x = 16; x <= w - 16; x += 4) {
        const phase = (x / 115 - t * 2.6) % 1;
        const p = phase < 0 ? phase + 1 : phase;
        let dy = 0;
        if (p > 0.35 && p < 0.42) dy = -18;
        else if (p >= 0.42 && p < 0.47) dy = 24;
        else if (p >= 0.47 && p < 0.53) dy = -82;
        else if (p >= 0.53 && p < 0.59) dy = 42;
        else if (p >= 0.64 && p < 0.74) dy = -22 * Math.sin(((p - 0.64) / 0.1) * Math.PI);
        const y = midY + dy;
        if (x === 16) ekgCtx.moveTo(x, y);
        else ekgCtx.lineTo(x, y);
      }
    }
    ekgCtx.stroke();

    ekgCtx.fillStyle = flatline ? "#ff525c" : "#52ff9e";
    ekgCtx.font = "900 68px 'Helvetica Neue', Arial, sans-serif";
    ekgCtx.textAlign = "right";
    ekgCtx.fillText(flatline ? "0" : "118", w - 26, 76);
    ekgCtx.font = "700 24px 'Helvetica Neue', Arial, sans-serif";
    ekgCtx.fillStyle = "#8ee8c6";
    ekgCtx.fillText("BPM", w - 28, 108);

    ekgTex.needsUpdate = true;
  }

  updateEkg(0, false);

  const allTex = [
    shadowVictim,
    chalkOutline,
    wantedPoster,
    murderSign,
    phonePolice,
    policeTape,
    erSign,
    ambulanceSign,
    marker1,
    marker2,
    marker3,
    policeCarSide,
    sidewalkTile,
    hospitalTile,
    windowLit,
    windowDim,
    wallClock,
    ekgTex,
  ];

  return {
    shadowVictim,
    chalkOutline,
    wantedPoster,
    murderSign,
    phonePolice,
    policeTape,
    erSign,
    ambulanceSign,
    marker1,
    marker2,
    marker3,
    policeCarSide,
    sidewalkTile,
    hospitalTile,
    windowLit,
    windowDim,
    wallClock,
    ekgCanvas,
    ekgTex,
    updateEkg,
    dispose: () => allTex.forEach((tx) => tx.dispose()),
  };
}
