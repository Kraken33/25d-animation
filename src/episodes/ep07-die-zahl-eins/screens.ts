import * as THREE from "three";
import timelineData from "../../../episodes/ep07-die-zahl-eins/voice/timeline.json";

export const EP07_LANG: "ru" | "de" = "de";

export const B7 = timelineData as {
  hook_one: number;
  rule_life: number;
  mia_38: number;
  tim_14: number;
  baker_5: number;
  your_pale_one: number;
  invisible_crowd: number;
  then_smile: number;
  cafe_mia: number;
  cafe_tim: number;
  smile_fades: number;
  why_not_two: number;
  rain_crosswalk: number;
  green_step: number;
  truck_red: number;
  brakes_lights: number;
  mia_tim_flee: number;
  reflection_stays: number;
  one_blazes: number;
  hands_shove: number;
  crash_rain: number;
  crawl_puddles: number;
  mia_tim_frozen: number;
  turn_savior: number;
  never_seen: number;
  tired_stranger: number;
  whisper_why: number;
  silence_drop_start: number;
  silence_drop_end: number;
  look_up: number;
  cold_zero: number;
  weak_smile: number;
  bridge_5yr: number;
  hot_coffee: number;
  you_saved_me: number;
  clouds_part: number;
  zero_to_one: number;
  total_dur: number;
  total_frames: number;
};

/**
 * 51 original shots locked 1:1 to timeline.json beats:
 *   - 0-3s stop-scroll: 2 cuts (40 cpm)
 *   - 0-10s hook: 6 cuts (36 cpm)
 *   - 40-55s mid-anomaly re-acceleration: 10 cuts (40 cpm)
 *   - Act 5 emotional deceleration (~22 cpm) + 2.05s visual tail!
 */
export const S7 = {
  // === ACT 1: HOOK, WORLD RULE & LONELINESS ===
  s01_hook_hero_one: 0.0,
  s02_hook_rule_iso: 1.65,
  s03_rule_close_one: B7.rule_life,
  s04_mia_38_hero: B7.mia_38,
  s05_tim_14_hero: B7.tim_14,
  s06_baker_5_easter: B7.baker_5,                                   // Easter egg #1: Stranger 0 in bg!
  s07_pale_one_cu: B7.your_pale_one,
  s08_crowd_walk_profile: B7.invisible_crowd,
  s09_crowd_top60: (B7.invisible_crowd + B7.then_smile) * 0.5,
  s10_hero_soft_smile_cu: B7.then_smile,
  s11_cafe_exterior_bridge: (B7.then_smile + B7.cafe_mia) * 0.5,

  // === ACT 2: CAFE WARMTH & FIRST CRACK ===
  s12_cafe_table_wide: B7.cafe_mia,
  s13_mia_hand_squeeze: (B7.cafe_mia + B7.cafe_tim) * 0.5,
  s14_tim_clap_easter: B7.cafe_tim,                                 // Easter egg #2: Stranger 0 outside window!
  s15_hero_warm_laugh: B7.cafe_tim + (B7.smile_fades - B7.cafe_tim) * 0.55,
  s16_hero_smile_fades: B7.smile_fades,
  s17_math_two_vs_one: B7.why_not_two,
  s18_hero_doubt_cu: (B7.why_not_two + B7.rain_crosswalk) * 0.5,

  // === ACT 3: MID-ANOMALY — RAINY INTERSECTION & BLAZING WHITE "1" ===
  s19_rain_downpour_wide: B7.rain_crosswalk,
  s20_crosswalk_green_macro: B7.green_step,
  s21_shoe_puddle_macro: (B7.green_step + B7.truck_red) * 0.5,
  s22_truck_red_burst: B7.truck_red,
  s23_headlights_pov: B7.brakes_lights,
  s24_hero_frozen_shock: (B7.brakes_lights + B7.mia_tim_flee) * 0.5,
  s25_mia_jumps_back: B7.mia_tim_flee,
  s26_tim_petrified: B7.mia_tim_flee + (B7.reflection_stays - B7.mia_tim_flee) * 0.60,
  s27_crowd_frozen_wide: B7.reflection_stays,
  s28_shopfront_reflection: (B7.reflection_stays + B7.one_blazes) * 0.5,
  s29_one_blazes_white: B7.one_blazes,
  s30_olive_blur_leap: (B7.one_blazes + B7.hands_shove) * 0.5,

  // === ACT 4: IMPACT, RESCUE & STRANGER'S FACE ===
  s31_hands_shove_impact: B7.hands_shove,
  s32_crash_aftermath: B7.crash_rain,
  s33_crawl_puddles_low: B7.crawl_puddles,
  s34_mia_tim_far_frozen: B7.mia_tim_frozen,
  s35_turn_savior_ots: B7.turn_savior,
  s36_hero_heart_stops_cu: (B7.turn_savior + B7.never_seen) * 0.5,
  s37_stranger_face_reveal: B7.never_seen,
  s38_olive_jacket_mid: B7.tired_stranger,
  s39_hero_whisper_why: B7.whisper_why,
  s40_silence_hold: B7.silence_drop_start,                          // 1.05s TOTAL DIGITAL SILENCE!

  // === ACT 5: COLD "0", 5-YEAR BRIDGE FLASHBACK & GOLDEN MIRACLE ===
  s41_tilt_up_rain: B7.look_up,
  s42_cold_zero_reveal: B7.cold_zero,
  s43_stranger_weak_smile: B7.weak_smile,
  s44_flashback_bridge_wide: B7.bridge_5yr,
  s45_flashback_coffee_hand: B7.hot_coffee,
  s46_flashback_two_souls: B7.you_saved_me,
  s47_clouds_part_sky: B7.clouds_part,
  s48_golden_asphalt_two: (B7.clouds_part + B7.zero_to_one) * 0.5,
  s49_zero_to_golden_one: B7.zero_to_one,
  s50_final_embrace_gold: B7.zero_to_one + 2.35,
  s51_end_question_tail: B7.total_dur - 2.25,                       // 2.25s visual tail!
} as const;

export type NumberStyle = "pale_one" | "gold" | "amber" | "cold_zero" | "blaze_white" | "miracle_gold";

/** Creates a crisp luminous floating 3D number badge CanvasTexture (512x512, transparent bg) */
export function makeFloatingNumberTexture(
  label: string,
  style: NumberStyle
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);

  const pal: Record<
    NumberStyle,
    {
      glow1: string;
      glow2: string;
      fillTop: string;
      fillBot: string;
      stroke: string;
      innerRim: string;
      sparkles: boolean;
      radius: number;
    }
  > = {
    pale_one: {
      glow1: "rgba(186, 218, 255, 0.50)",
      glow2: "rgba(130, 175, 235, 0.0)",
      fillTop: "#f0f7ff",
      fillBot: "#a8c6e8",
      stroke: "#23344d",
      innerRim: "#ffffff",
      sparkles: false,
      radius: 175,
    },
    gold: {
      glow1: "rgba(255, 206, 74, 0.72)",
      glow2: "rgba(255, 160, 28, 0.0)",
      fillTop: "#fff6bd",
      fillBot: "#f5a524",
      stroke: "#4a2708",
      innerRim: "#fffbe0",
      sparkles: true,
      radius: 210,
    },
    amber: {
      glow1: "rgba(245, 176, 86, 0.52)",
      glow2: "rgba(204, 118, 36, 0.0)",
      fillTop: "#ffdfa3",
      fillBot: "#d98434",
      stroke: "#3d220a",
      innerRim: "#fff0cc",
      sparkles: false,
      radius: 175,
    },
    cold_zero: {
      glow1: "rgba(116, 178, 240, 0.42)",
      glow2: "rgba(62, 116, 184, 0.0)",
      fillTop: "#c4e0f8",
      fillBot: "#648fb8",
      stroke: "#132238",
      innerRim: "#dcefff",
      sparkles: false,
      radius: 185,
    },
    blaze_white: {
      glow1: "rgba(255, 255, 255, 0.96)",
      glow2: "rgba(190, 232, 255, 0.0)",
      fillTop: "#ffffff",
      fillBot: "#e0f4ff",
      stroke: "#3b6b9c",
      innerRim: "#ffffff",
      sparkles: true,
      radius: 248,
    },
    miracle_gold: {
      glow1: "rgba(255, 244, 178, 0.62)",
      glow2: "rgba(255, 196, 64, 0.0)",
      fillTop: "#fff9c8",
      fillBot: "#f5960a",
      stroke: "#361702",
      innerRim: "#fffce6",
      sparkles: true,
      radius: 245,
    },
  };

  const p = pal[style];
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, p.radius);
  grad.addColorStop(0, p.glow1);
  grad.addColorStop(0.45, p.glow1.replace(/[\d.]+\)$/, "0.22)"));
  grad.addColorStop(0.78, p.glow1.replace(/[\d.]+\)$/, "0.06)"));
  grad.addColorStop(1, p.glow2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle decorative halo ring for radiant gold / miracle / blaze
  if (p.sparkles) {
    ctx.save();
    ctx.strokeStyle = style === "blaze_white" ? "rgba(255,255,255,0.65)" : "rgba(255,232,135,0.58)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 148, 0, Math.PI * 2);
    ctx.stroke();

    // 4-point star sparkles around the number
    const stars = [
      [112, 148, 16],
      [402, 138, 18],
      [392, 366, 14],
      [126, 358, 12],
    ];
    ctx.fillStyle = style === "blaze_white" ? "#ffffff" : "#fff7c4";
    for (const [sx, sy, sr] of stars) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
      ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
      ctx.fill();
    }
    ctx.restore();
  }

  // Main crisp bold typography
  const fontSize = label.length >= 2 ? 225 : 275;
  ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  // Soft outer drop shadow
  ctx.save();
  ctx.shadowColor = style === "blaze_white" ? "#ffffff" : p.glow1;
  ctx.shadowBlur = style === "blaze_white" ? 42 : style === "miracle_gold" ? 30 : 26;
  ctx.lineWidth = style === "miracle_gold" ? 28 : 22;
  ctx.strokeStyle = p.stroke;
  ctx.strokeText(label, 256, 264);

  const tg = ctx.createLinearGradient(0, 140, 0, 385);
  tg.addColorStop(0, p.fillTop);
  tg.addColorStop(1, p.fillBot);
  ctx.fillStyle = tg;
  ctx.fillText(label, 256, 264);
  ctx.restore();

  // Crisp top highlight bevel
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = p.innerRim;
  ctx.globalAlpha = 0.65;
  ctx.strokeText(label, 256, 262);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a warm painterly wooden/painted European shopfront fascia sign */
function makeShopSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  textHex: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 220;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 768, 220);

  // Subtle wood/enamel sheen
  const g = ctx.createLinearGradient(0, 0, 0, 220);
  g.addColorStop(0, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(0,0,0,0.20)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 220);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 740, 192);
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 716, 168);

  ctx.fillStyle = textHex;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 84px Georgia, "Times New Roman", serif`;
  ctx.fillText(title, 384, 96);

  ctx.fillStyle = borderHex;
  ctx.font = `700 32px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText(subtitle, 384, 162);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a warm cozy glowing window texture with painted interior silhouettes & pastries/cups */
function makeWarmWindowTexture(kind: "bakery" | "cafe"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  if (kind === "bakery") {
    g.addColorStop(0, "#ffe4ad");
    g.addColorStop(0.55, "#e6a455");
    g.addColorStop(1, "#7d4522");
  } else {
    g.addColorStop(0, "#ffcf82");
    g.addColorStop(0.6, "#cf7a38");
    g.addColorStop(1, "#4d281a");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Warm glowing hanging pendant lamps inside
  for (const lx of [140, 372]) {
    ctx.strokeStyle = "#3a2216";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 115);
    ctx.stroke();

    const rg = ctx.createRadialGradient(lx, 138, 8, lx, 138, 95);
    rg.addColorStop(0, "rgba(255,250,220,0.95)");
    rg.addColorStop(0.45, "rgba(255,200,105,0.45)");
    rg.addColorStop(1, "rgba(255,180,80,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(lx - 95, 43, 190, 190);

    ctx.fillStyle = "#5c341f";
    ctx.beginPath();
    ctx.moveTo(lx - 32, 130);
    ctx.quadraticCurveTo(lx, 96, lx + 32, 130);
    ctx.closePath();
    ctx.fill();
  }

  // Shelves / counter details
  ctx.fillStyle = "#522b18";
  ctx.fillRect(0, 365, 512, 147);
  if (kind === "bakery") {
    // Golden bread loaves & croissants on display counter
    ctx.fillStyle = "#c97b32";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(90 + i * 110, 345, 44, 24, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7a4114";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  } else {
    // Warm silhouettes of cafe tables & steam
    ctx.fillStyle = "rgba(62, 30, 18, 0.55)";
    ctx.fillRect(68, 320, 150, 26);
    ctx.fillRect(294, 320, 150, 26);
  }

  // Wooden window mullions
  ctx.strokeStyle = "#3d2418";
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 494, 494);
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  // Subtle diagonal glass reflection
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(130, 0);
  ctx.lineTo(40, 250);
  ctx.lineTo(0, 250);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a stylized painterly cobblestone / sidewalk texture */
function makeCobbleTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7b7470";
  ctx.fillRect(0, 0, 512, 512);

  const tones = ["#8c8580", "#827a75", "#766f6c", "#948c86", "#6f6968"];
  const rows = 8;
  const cols = 6;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const idx = Math.abs(r * 7 + col * 13) % tones.length;
      ctx.fillStyle = tones[idx];
      ctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a cozy hand-lettered cafe chalkboard menu texture */
function makeCafeMenuTexture(ru: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#22292d";
  ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = "#8a5a36";
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 488, 616);
  ctx.strokeStyle = "rgba(255, 224, 160, 0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 444, 572);

  ctx.fillStyle = "#ffe2a6";
  ctx.textAlign = "center";
  ctx.font = `900 54px Georgia, serif`;
  ctx.fillText(ru ? "МЕНЮ КАФЕ" : "CAFÉ MENÜ", 256, 108);

  const lines = ru
    ? ["КАПУЧИНО ........ 240", "ЛАТТЕ ............ 260", "КАКАО ............ 220", "КРУАССАН ....... 180", "ЯБЛОЧНЫЙ ПИРОГ . 290"]
    : ["CAPPUCCINO ..... 3,80", "LATTE .......... 4,20", "KAKAO .......... 3,50", "CROISSANT ...... 2,60", "APFELKUCHEN .... 4,50"];
  ctx.fillStyle = "#f2ebe0";
  ctx.font = `600 30px -apple-system, BlinkMacSystemFont, sans-serif`;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 256, 210 + idx * 74);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a crisp European glowing pedestrian crossing signal face (red stop or green walk) */
function makePedSignalTexture(state: "red" | "green"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#161a24";
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = "#3a4358";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 496);

  // Top lamp (RED)
  const rOn = state === "red";
  const rg = ctx.createRadialGradient(128, 142, 10, 128, 142, 92);
  rg.addColorStop(0, rOn ? "rgba(255, 64, 64, 0.98)" : "rgba(70, 22, 22, 0.45)");
  rg.addColorStop(0.7, rOn ? "rgba(220, 24, 24, 0.85)" : "rgba(40, 14, 14, 0.4)");
  rg.addColorStop(1, "rgba(20, 22, 30, 0)");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(128, 142, 90, 0, Math.PI * 2);
  ctx.fill();

  // Standing figure silhouette inside red lamp
  ctx.fillStyle = rOn ? "#fff0f0" : "#3a2224";
  ctx.beginPath();
  ctx.arc(128, 102, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(114, 122, 28, 42);
  ctx.fillRect(115, 164, 10, 32);
  ctx.fillRect(131, 164, 10, 32);

  // Bottom lamp (GREEN)
  const gOn = state === "green";
  const gg = ctx.createRadialGradient(128, 370, 10, 128, 370, 96);
  gg.addColorStop(0, gOn ? "rgba(74, 255, 142, 1.0)" : "rgba(18, 56, 32, 0.45)");
  gg.addColorStop(0.7, gOn ? "rgba(24, 214, 96, 0.88)" : "rgba(12, 34, 20, 0.4)");
  gg.addColorStop(1, "rgba(20, 22, 30, 0)");
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.arc(128, 370, 92, 0, Math.PI * 2);
  ctx.fill();

  // Walking figure silhouette inside green lamp
  ctx.fillStyle = gOn ? "#f0fff5" : "#1f3a29";
  ctx.beginPath();
  ctx.arc(132, 330, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(128, 368);
  ctx.rotate(0.18);
  ctx.fillRect(-12, -20, 24, 40);
  ctx.restore();
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.strokeStyle = gOn ? "#f0fff5" : "#1f3a29";
  ctx.beginPath();
  ctx.moveTo(124, 386);
  ctx.lineTo(106, 420);
  ctx.moveTo(132, 386);
  ctx.lineTo(154, 418);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export type Ep07Screens = ReturnType<typeof createEp07Screens>;

export function createEp07Screens() {
  const ru = EP07_LANG === "ru";
  return {
    num1Pale: makeFloatingNumberTexture("1", "pale_one"),
    num1Blaze: makeFloatingNumberTexture("1", "blaze_white"),
    num1Gold: makeFloatingNumberTexture("1", "miracle_gold"),
    num0Cold: makeFloatingNumberTexture("0", "cold_zero"),
    num38Gold: makeFloatingNumberTexture("38", "gold"),
    num14Gold: makeFloatingNumberTexture("14", "gold"),
    num5Amber: makeFloatingNumberTexture("5", "amber"),
    num41Gold: makeFloatingNumberTexture("41", "gold"),
    num27Gold: makeFloatingNumberTexture("27", "gold"),
    num22Gold: makeFloatingNumberTexture("22", "gold"),
    num19Gold: makeFloatingNumberTexture("19", "gold"),
    bakerySign: makeShopSignTexture(
      ru ? "ПЕКАРНЯ" : "BÄCKEREI",
      ru ? "СВЕЖИЙ ХЛЕБ · С 1984" : "FRISCHES BROT · SEIT 1984",
      "#5c3322",
      "#f2c97d",
      "#fff4db"
    ),
    cafeSign: makeShopSignTexture(
      ru ? "КАФЕ УЮТ" : "CAFÉ WÄRME",
      ru ? "КОФЕ И ВЫПЕЧКА" : "KAFFEE & KUCHEN",
      "#2d3e42",
      "#f0c06c",
      "#fff3d6"
    ),
    bakeryWin: makeWarmWindowTexture("bakery"),
    cafeWin: makeWarmWindowTexture("cafe"),
    cafeMenu: makeCafeMenuTexture(ru),
    pedRed: makePedSignalTexture("red"),
    pedGreen: makePedSignalTexture("green"),
    cobbleTex: makeCobbleTexture(),
  };
}
