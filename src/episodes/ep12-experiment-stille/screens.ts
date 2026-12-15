import * as THREE from "three";
import timelineData from "../../../episodes/ep12-experiment-stille/voice/timeline.json";

export const B12 = {
  ...timelineData,
  total_frames: Math.ceil(timelineData.total_dur * 30),
};

export type ShotKey12 =
  // ACT 1 — DIE HALLE & DIE TÖDLICHE REGEL
  | "s01a_doors_slam"
  | "s01b_arena_crane"
  | "s02a_prize_roll"
  | "s02b_one_rule"
  | "s03_raus_stamp"
  | "s04a_crowd_mics"
  | "s04b_mic_macro"
  | "s04c_spotlight_one"
  | "s04d_clock_24h"
  | "s05_burn_500k"
  // ACT 2 — DER PSYCHOKRIEG
  | "s06a_psych_pan"
  | "s06b_fighter_loom"
  | "s07_no_flinch"
  | "s08_crying_woman"
  | "s09_turn_away"
  | "s10_businessman_phone"
  | "s11_phone_bribe"
  | "s12_no_bite"
  // ACT 3 — 18 STUNDEN SPÄTER & LUKAS FINDET DIE LÜCKE
  | "s13_18h_timelapse"
  | "s14_31_left"
  | "s15_exhausted_wait"
  | "s16_lukas_corner"
  | "s17_lukas_reads_rules"
  | "s18_lukas_detail"
  | "s19_rule_whip"
  | "s20_rule_yellow"
  | "s21_rule_red"
  // ACT 4 — DIE ERKENNTNIS & DER GANG INS ZENTRUM
  | "s22_lukas_back_turn"
  | "s23_lukas_smirk"
  | "s24_lukas_ots_hall"
  | "s25a_clock_10m"
  | "s25b_lukas_stands"
  | "s26_walk_aisle"
  | "s27_top_circle_3m"
  | "s28_pull_paper"
  | "s29_macro_write"
  | "s30_raise_sheet"
  // ACT 5 — DIE 12-MANN-FALLE & DAS RÄTSEL-ENDE
  | "s31_12_read"
  | "s32_hall_freeze"
  | "s33_12_shout"
  | "s34_crimson_shock"
  | "s35a_mic_red_flash"
  | "s35b_board_12_out"
  | "s36_lukas_silent_smile"
  | "s37_riddle_question";

export const S12: Record<ShotKey12, [number, number]> = {
  // === ACT 1 (0.00 – s06_war) ===
  s01a_doors_slam: [0.0, 1.08],
  s01b_arena_crane: [1.08, B12.s02_prize],
  s02a_prize_roll: [B12.s02_prize, B12.s02_rule],
  s02b_one_rule: [B12.s02_rule, B12.s03_out],
  s03_raus_stamp: [B12.s03_out, B12.s04_mics],
  s04a_crowd_mics: [B12.s04_mics, B12.s04_mics + 1.25],
  s04b_mic_macro: [B12.s04_mics + 1.25, B12.s04_one_winner],
  s04c_spotlight_one: [B12.s04_one_winner, B12.s04_24h],
  s04d_clock_24h: [B12.s04_24h, B12.s05_burn],
  s05_burn_500k: [B12.s05_burn, B12.s06_war],

  // === ACT 2 (s06_war – s13_18h) ===
  s06a_psych_pan: [B12.s06_war, B12.s06_fighter + 0.55],
  s06b_fighter_loom: [B12.s06_fighter + 0.55, B12.s07_no_flinch],
  s07_no_flinch: [B12.s07_no_flinch, B12.s08_cry],
  s08_crying_woman: [B12.s08_cry, B12.s09_turn_away],
  s09_turn_away: [B12.s09_turn_away, B12.s10_phone],
  s10_businessman_phone: [B12.s10_phone, B12.s11_bribe],
  s11_phone_bribe: [B12.s11_bribe, B12.s12_no_bite],
  s12_no_bite: [B12.s12_no_bite, B12.s13_18h],

  // === ACT 3 (s13_18h – s22_realize_head) ===
  s13_18h_timelapse: [B12.s13_18h, B12.s14_31_left],
  s14_31_left: [B12.s14_31_left, B12.s15_waiting],
  s15_exhausted_wait: [B12.s15_waiting, B12.s16_lukas_intro],
  s16_lukas_corner: [B12.s16_lukas_intro, B12.s17_reread],
  s17_lukas_reads_rules: [B12.s17_reread, B12.s18_detail],
  s18_lukas_detail: [B12.s18_detail, B12.s19_written],
  s19_rule_whip: [B12.s19_written, B12.s20_rule_quote],
  s20_rule_yellow: [B12.s20_rule_quote, B12.s21_distinction],
  s21_rule_red: [B12.s21_distinction, B12.s22_realize_head],

  // === ACT 4 (s22_realize_head – s31_read) ===
  s22_lukas_back_turn: [B12.s22_realize_head, B12.s23_not_convince],
  s23_lukas_smirk: [B12.s23_not_convince, B12.s24_cant_stay_silent],
  s24_lukas_ots_hall: [B12.s24_cant_stay_silent, B12.s25_10min],
  s25a_clock_10m: [B12.s25_10min, B12.s25_stand_up],
  s25b_lukas_stands: [B12.s25_stand_up, B12.s26_walk_center],
  s26_walk_aisle: [B12.s26_walk_center, B12.s27_3min],
  s27_top_circle_3m: [B12.s27_3min, B12.s28_paper],
  s28_pull_paper: [B12.s28_paper, B12.s29_write],
  s29_macro_write: [B12.s29_write, B12.s30_raise],
  s30_raise_sheet: [B12.s30_raise, B12.s31_read],

  // === ACT 5 (s31_read – total_dur) ===
  s31_12_read: [B12.s31_read, B12.s32_freeze],
  s32_hall_freeze: [B12.s32_freeze, B12.s33_shout],
  s33_12_shout: [B12.s33_shout, B12.s35_mics_red - 0.72],
  s34_crimson_shock: [B12.s35_mics_red - 0.72, B12.s35_mics_red],
  s35a_mic_red_flash: [B12.s35_mics_red, B12.s35_12_out],
  s35b_board_12_out: [B12.s35_12_out, B12.s36_no_sound],
  s36_lukas_silent_smile: [B12.s36_no_sound, B12.s37_riddle],
  s37_riddle_question: [B12.s37_riddle, B12.total_dur + 1.0],
};

export function inRange(t: number, range: [number, number]): boolean {
  return t >= range[0] && t < range[1];
}

export function rangeProgress(t: number, range: [number, number]): number {
  const span = Math.max(0.001, range[1] - range[0]);
  return Math.max(0, Math.min(1, (t - range[0]) / span));
}

export function activeShot12(t: number): ShotKey12 {
  for (const [k, r] of Object.entries(S12) as [ShotKey12, [number, number]][]) {
    if (t >= r[0] && t < r[1]) return k;
  }
  return "s37_riddle_question";
}

export interface ScreenTexBundle {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

export function makeScreenTex(w: number, h: number): ScreenTexBundle {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return { canvas, ctx, tex };
}

function drawScanlinesAndFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accentColor: string
) {
  // Subtle LED panel grid & vertical seam matching ref's crisp dark-navy wall panels
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  ctx.fillRect(w * 0.5 - 3, 0, 6, h);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(w, 14);
  ctx.moveTo(0, h - 14);
  ctx.lineTo(w, h - 14);
  ctx.stroke();

  ctx.fillStyle = "rgba(0,0,0,0.14)";
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }
}

export type MegaWallMode =
  | "prize_roll"
  | "one_rule"
  | "raus_stamp"
  | "clock_24h"
  | "burn_500k"
  | "left_31"
  | "countdown_10m"
  | "alarm_12_out"
  | "black"
  | "ambient";

/**
 * High-contrast giant dark-navy arena LED display wall (1024×1024) matching every
 * iconic graphic beat of the reference video in crisp German!
 */
export function drawMegaWall(
  b: ScreenTexBundle,
  mode: MegaWallMode,
  p: number,
  t: number
) {
  const { ctx, canvas, tex } = b;
  const w = canvas.width;
  const h = canvas.height;

  if (mode === "black") {
    ctx.fillStyle = "#0b1a42";
    ctx.fillRect(0, 0, w, h);
    tex.needsUpdate = true;
    return;
  }

  // Rich cobalt-royal midnight blue (matches original blue palette, never crushed black!)
  const isCrimson = mode === "countdown_10m" || mode === "alarm_12_out";
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 50, w * 0.5, h * 0.5, w * 0.68);
  if (isCrimson) {
    bgGrad.addColorStop(0, "#380d1b");
    bgGrad.addColorStop(1, "#160610");
  } else {
    bgGrad.addColorStop(0, "#1a3578");
    bgGrad.addColorStop(1, "#0d1f4e");
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const trim = isCrimson ? "#ff3b30" : "#55adff";
  drawScanlinesAndFrame(ctx, w, h, trim);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (mode === "prize_roll") {
    // "$0 -> $500 000" rapid golden digital rollup (cleanly above bottom subtitle band)
    const ease = 1 - Math.pow(1 - Math.min(1, p / 0.58), 3);
    const val = Math.round(500000 * ease);
    const formatted = "$" + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

    ctx.fillStyle = "#c9dcff";
    ctx.font = '800 54px "Arial Black", sans-serif';
    ctx.fillText("PREIS", w * 0.5, h * 0.34);

    ctx.save();
    ctx.shadowColor = "#ffb820";
    ctx.shadowBlur = 28;
    ctx.fillStyle = "#ffd633";
    ctx.font = '900 116px "Arial Black", sans-serif';
    ctx.fillText(formatted, w * 0.5, h * 0.48);
    ctx.restore();

    // Glowing gold bar under prize
    const barW = 480 * Math.min(1, p * 2.2);
    ctx.fillStyle = "#ffd633";
    ctx.fillRect(w * 0.5 - barW * 0.5, h * 0.57, barW, 10);
  } else if (mode === "one_rule") {
    // "EINE REGEL" holds solo at 05s, then pops in "RAUS FLIEGT, WER EIN EINZIGES WORT"
    ctx.fillStyle = "#eef4ff";
    ctx.font = '900 64px "Arial Black", sans-serif';
    ctx.fillText("EINE REGEL", w * 0.5, h * 0.27);

    if (p > 0.48) {
      const rp = Math.min(1, (p - 0.48) / 0.16);
      ctx.save();
      ctx.globalAlpha = rp;
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 52px "Arial Black", sans-serif';
      ctx.fillText("RAUS FLIEGT, WER", w * 0.5, h * 0.41);
      ctx.fillText("EIN EINZIGES", w * 0.5, h * 0.49);

      ctx.shadowColor = "#ff2828";
      ctx.shadowBlur = 26;
      ctx.fillStyle = "#ff352e";
      ctx.font = '900 116px "Arial Black", sans-serif';
      ctx.fillText("WORT", w * 0.5, h * 0.595);

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#eef4ff";
      ctx.font = '900 46px "Arial Black", sans-serif';
      ctx.fillText("AUSSPRICHT", w * 0.5, h * 0.69);
      ctx.restore();
    }
  } else if (mode === "raus_stamp") {
    // White human silhouette + yellow speech bubble -> VIOLENT RED X + "RAUS" BANNER!
    // Positioned cleanly in upper-middle safe band so bottom captions NEVER overlap!
    const stamped = p > 0.34;
    const slamP = stamped ? Math.min(1, (p - 0.34) / 0.14) : 0;

    // Silhouette head + shoulders
    ctx.fillStyle = stamped ? "#d64545" : "#eef4ff";
    ctx.beginPath();
    ctx.arc(w * 0.46, h * 0.31, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.54);
    ctx.quadraticCurveTo(w * 0.35, h * 0.39, w * 0.46, h * 0.39);
    ctx.quadraticCurveTo(w * 0.57, h * 0.39, w * 0.58, h * 0.54);
    ctx.closePath();
    ctx.fill();

    // Yellow speech bubble with 3 dots
    ctx.fillStyle = "#ffd633";
    ctx.beginPath();
    ctx.ellipse(w * 0.63, h * 0.22, 78, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.56, h * 0.25);
    ctx.lineTo(w * 0.53, h * 0.30);
    ctx.lineTo(w * 0.61, h * 0.27);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#161a2a";
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.arc(w * 0.63 + dx, h * 0.22, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!stamped) {
      ctx.fillStyle = "#ffd633";
      ctx.font = '900 76px "Arial Black", sans-serif';
      ctx.fillText("EIN WORT", w * 0.5, h * 0.63);
    } else {
      const sc = 1.32 - 0.32 * slamP;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.40);
      ctx.scale(sc, sc);
      ctx.strokeStyle = "#f22424";
      ctx.lineWidth = 38;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-185, -185);
      ctx.lineTo(185, 185);
      ctx.moveTo(185, -185);
      ctx.lineTo(-185, 185);
      ctx.stroke();
      ctx.restore();

      // Red "RAUS" banner cleanly above subtitle band
      ctx.save();
      ctx.fillStyle = "#e62424";
      ctx.fillRect(w * 0.18, h * 0.555, w * 0.64, 114);
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 88px "Arial Black", sans-serif';
      ctx.fillText("RAUS", w * 0.5, h * 0.615);
      ctx.restore();
    }
  } else if (mode === "clock_24h") {
    // Giant crisp white 24:00:00 -> golden/red warning underneath
    ctx.save();
    ctx.shadowColor = "rgba(180, 220, 255, 0.5)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#f5f8ff";
    ctx.font = '900 122px "Courier New", monospace';
    ctx.fillText("24:00:00", w * 0.5, h * 0.37);
    ctx.restore();

    if (p > 0.36) {
      const wp = Math.min(1, (p - 0.36) / 0.18);
      ctx.save();
      ctx.globalAlpha = wp;
      ctx.fillStyle = "#ffd24d";
      ctx.font = '800 34px "Arial Black", sans-serif';
      ctx.fillText("SCHWEIGEN ZWEI ODER MEHR —", w * 0.5, h * 0.52);

      ctx.shadowColor = "#ff2b2b";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#ff382e";
      ctx.font = '900 58px "Arial Black", sans-serif';
      ctx.fillText("PREIS VERBRENNT", w * 0.5, h * 0.61);
      ctx.restore();
    }
  } else if (mode === "burn_500k") {
    // Stylized rising orange-gold flames sweep upward erasing "$500 000" -> stark red "$0"!
    const flameY = h * (0.86 - p * 0.78);

    // Draw "$500 000" ABOVE the flame wall
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, Math.max(0, flameY + 24));
    ctx.clip();

    ctx.fillStyle = "#d5e4ff";
    ctx.font = '800 54px "Arial Black", sans-serif';
    ctx.fillText("PREIS", w * 0.5, h * 0.33);

    ctx.shadowColor = "#ffa820";
    ctx.shadowBlur = 26;
    ctx.fillStyle = "#ffd633";
    ctx.font = '900 116px "Arial Black", sans-serif';
    ctx.fillText("$500 000", w * 0.5, h * 0.47);
    ctx.restore();

    // Draw "$0" REVEALED BELOW the flame wall once flames pass midpoint
    if (p > 0.54) {
      const zp = Math.min(1, (p - 0.54) / 0.24);
      ctx.save();
      ctx.globalAlpha = zp;
      ctx.shadowColor = "#ff2828";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#ff3a2d";
      ctx.font = '900 142px "Arial Black", sans-serif';
      ctx.fillText("$0", w * 0.5, h * 0.60);
      ctx.restore();
    }

    // Draw sweeping stylized orange-gold triangular flame band
    const drawFlameLayer = (yOff: number, amp: number, color: string, teeth: number, phase: number) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, flameY + yOff + 90);
      for (let i = 0; i <= teeth; i++) {
        const fx = (i / teeth) * w;
        const tip = i % 2 === 1 ? -amp - Math.sin(t * 14 + i * 1.7 + phase) * 24 : 24;
        ctx.lineTo(fx, flameY + yOff + tip);
      }
      ctx.lineTo(w, flameY + yOff + 90);
      ctx.closePath();
      ctx.fill();
    };
    drawFlameLayer(-12, 118, "#f05414", 18, 0);
    drawFlameLayer(10, 82, "#ff9e1c", 22, 1.4);
    drawFlameLayer(28, 48, "#ffe259", 26, 2.8);
  } else if (mode === "left_31") {
    // "VON 101 TEILNEHMERN / ÜBRIG:" + rapid countdown 54 -> 31 locking on 31!
    const num = Math.round(54 - 23 * Math.min(1, p / 0.52));
    ctx.fillStyle = "#e0ecff";
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText("VON 101 TEILNEHMERN", w * 0.5, h * 0.29);
    ctx.fillText("ÜBRIG:", w * 0.5, h * 0.36);

    ctx.save();
    ctx.shadowColor = "#ffd028";
    ctx.shadowBlur = 34;
    ctx.fillStyle = "#ffd633";
    ctx.font = '900 230px "Arial Black", sans-serif';
    ctx.fillText(String(num), w * 0.5, h * 0.59);
    ctx.restore();
  } else if (mode === "countdown_10m") {
    // Red countdown clock ticking 00:10:00 -> 00:09:59 + TEILNEHMER: 31
    const clockTxt = p < 0.48 ? "00:10:00" : "00:09:59";
    ctx.fillStyle = "#f4d8d8";
    ctx.font = '900 54px "Arial Black", sans-serif';
    ctx.fillText("BIS ZUM ENDE", w * 0.5, h * 0.30);

    ctx.save();
    ctx.shadowColor = "#ff2626";
    ctx.shadowBlur = 32;
    ctx.fillStyle = "#ff382b";
    ctx.font = '900 144px "Courier New", monospace';
    ctx.fillText(clockTxt, w * 0.5, h * 0.47);
    ctx.restore();

    ctx.fillStyle = "#ffd633";
    ctx.font = '900 62px "Arial Black", sans-serif';
    ctx.fillText("TEILNEHMER: 31", w * 0.5, h * 0.65);
  } else if (mode === "alarm_12_out") {
    // Rapid elimination counter: RAUS 0 -> 12, ÜBRIG 31 -> 19, clock 00:02:44 -> 00:02:42
    const outCount = Math.round(12 * Math.min(1, p / 0.68));
    const remCount = 31 - outCount;
    const secStr = p < 0.45 ? "00:02:44" : p < 0.82 ? "00:02:43" : "00:02:42";

    ctx.fillStyle = "#ffffff";
    ctx.font = '900 64px "Arial Black", sans-serif';
    ctx.fillText("RAUS", w * 0.5, h * 0.21);

    ctx.save();
    ctx.shadowColor = "#ff2424";
    ctx.shadowBlur = 36;
    ctx.fillStyle = "#ff3226";
    ctx.font = '900 205px "Arial Black", sans-serif';
    ctx.fillText(String(outCount), w * 0.5, h * 0.39);
    ctx.restore();

    ctx.fillStyle = "#ffd633";
    ctx.font = '900 68px "Arial Black", sans-serif';
    ctx.fillText(`ÜBRIG: ${remCount}`, w * 0.5, h * 0.55);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = '700 44px "Courier New", monospace';
    ctx.fillText(secStr, w * 0.5, h * 0.64);
  } else {
    ctx.fillStyle = "#8cb4ff";
    ctx.font = '900 62px "Arial Black", sans-serif';
    ctx.fillText("EXPERIMENT „STILLE“", w * 0.5, h * 0.42);
    ctx.fillStyle = "#ffd633";
    ctx.font = '900 72px "Arial Black", sans-serif';
    ctx.fillText("$500 000", w * 0.5, h * 0.56);
  }

  tex.needsUpdate = true;
}

/**
 * Overhead circular arena LED ribbon (1024×192) displaying title, timer & survivor count.
 */
export function drawArenaRibbon(
  b: ScreenTexBundle,
  count: number,
  clockStr: string,
  isCrimson: boolean,
  compactCountOnly = false
) {
  const { ctx, canvas, tex } = b;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = isCrimson ? "#220710" : "#08122e";
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (compactCountOnly) {
    ctx.save();
    ctx.shadowColor = isCrimson ? "#ff3828" : "#ffb820";
    ctx.shadowBlur = 14;
    ctx.fillStyle = isCrimson ? "#ff4638" : "#ffd633";
    ctx.font = '900 78px "Arial Black", sans-serif';
    ctx.fillText(`TEILNEHMER: ${count}`, w * 0.5, h * 0.52);
    ctx.restore();
  } else {
    ctx.fillStyle = isCrimson ? "#ff2a2a" : "#2f7cff";
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);

    ctx.fillStyle = "#d8e6ff";
    ctx.font = '900 46px "Arial Black", sans-serif';
    ctx.fillText("EXPERIMENT „STILLE“", w * 0.5, h * 0.34);

    ctx.fillStyle = isCrimson ? "#ff4638" : "#ffd633";
    ctx.font = '900 48px "Arial Black", sans-serif';
    ctx.fillText(`TEILNEHMER: ${count}   ·   ${clockStr}`, w * 0.5, h * 0.72);
  }
  tex.needsUpdate = true;
}

/**
 * Illuminated white Rule Board wall (1024×1280) for Act 3 & Act 4 (Shots #17, #19–#23).
 * Supports animated yellow highlighter sweep (Shot #20) and crimson AUSSPRICHT focus (Shot #21)!
 */
export function drawRuleBoard(
  b: ScreenTexBundle,
  mode: "clean" | "yellow_sweep" | "red_focus",
  p: number
) {
  const { ctx, canvas, tex } = b;
  const w = canvas.width;
  const h = canvas.height;

  // Bright illuminated white glass board
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#f5f7fc");
  grad.addColorStop(1, "#dfe5f2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dark header bar
  ctx.fillStyle = "#0e1a3a";
  ctx.fillRect(0, 0, w, 175);
  ctx.fillStyle = "#3a8dff";
  ctx.fillRect(0, 167, w, 8);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 58px "Arial Black", sans-serif';
  ctx.fillText("REGELN", w * 0.5, 68);
  ctx.fillStyle = "#9cc4ff";
  ctx.font = '800 38px "Arial Black", sans-serif';
  ctx.fillText("EXPERIMENT „STILLE“", w * 0.5, 130);

  // Rule 1 highlight background
  const hlSweep = mode === "yellow_sweep" ? Math.min(1, p * 1.45) : mode === "red_focus" ? 1 : 0;
  if (hlSweep > 0) {
    const hlColor = mode === "red_focus" ? "rgba(255, 224, 72, 0.85)" : "rgba(255, 226, 66, 0.92)";
    ctx.fillStyle = hlColor;
    // Line 1b: "WER EIN WORT"
    const w1 = Math.min(1, hlSweep * 1.8) * 760;
    ctx.fillRect(110, 355, w1, 82);
    // Line 1c: "AUSSPRICHT."
    if (hlSweep > 0.45) {
      const w2 = Math.min(1, (hlSweep - 0.45) / 0.55) * 690;
      ctx.fillRect(110, 445, w2, 84);
    }
  }

  ctx.textAlign = "left";
  // Rule 1
  ctx.fillStyle = "#e02424";
  ctx.font = '900 72px "Arial Black", sans-serif';
  ctx.fillText("1", 46, 305);

  ctx.fillStyle = "#111827";
  ctx.font = '900 66px "Arial Black", sans-serif';
  ctx.fillText("RAUS FLIEGT,", 118, 305);

  ctx.fillStyle = mode === "red_focus" ? "#dc1c1c" : "#111827";
  ctx.fillText("WER EIN WORT", 118, 396);
  ctx.fillText("AUSSPRICHT.", 118, 488);

  // Subtle horizontal divider
  ctx.fillStyle = "#bcc6da";
  ctx.fillRect(46, 575, w - 92, 4);

  // Rule 2
  ctx.fillStyle = "#e02424";
  ctx.font = '900 62px "Arial Black", sans-serif';
  ctx.fillText("2", 46, 665);
  ctx.fillStyle = "#182032";
  ctx.font = '900 54px "Arial Black", sans-serif';
  ctx.fillText("DEN PREIS KRIEGT", 118, 660);
  ctx.fillText("NUR EINER.", 118, 728);

  ctx.fillStyle = "#bcc6da";
  ctx.fillRect(46, 800, w - 92, 4);

  // Rule 3
  ctx.fillStyle = "#e02424";
  ctx.font = '900 62px "Arial Black", sans-serif';
  ctx.fillText("3", 46, 895);
  ctx.fillStyle = "#182032";
  ctx.font = '800 44px "Arial Black", sans-serif';
  ctx.fillText("SCHWEIGEN NACH 24 STUNDEN", 118, 888);
  ctx.fillText("ZWEI ODER MEHR —", 118, 948);
  ctx.fillText("VERBRENNT DER PREIS.", 118, 1008);

  // Shot #21 dark obsidian callout pill emphasizing AUSSPRICHT!
  if (mode === "red_focus" && p > 0.35) {
    const bp = Math.min(1, (p - 0.35) / 0.18);
    ctx.save();
    ctx.globalAlpha = bp;
    const bx = 132;
    const by = 560;
    const bw = 760;
    const bh = 210;
    ctx.fillStyle = "rgba(12, 16, 28, 0.96)";
    ctx.strokeStyle = "#ffd633";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 26);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#c9d6f0";
    ctx.font = '800 34px "Arial Black", sans-serif';
    ctx.fillText("SONDERN WER ES EINFACH", w * 0.5, by + 62);

    ctx.fillStyle = "#ffd633";
    ctx.font = '900 76px "Arial Black", sans-serif';
    ctx.fillText("AUSSPRICHT", w * 0.5, by + 140);
    ctx.fillRect(bx + 110, by + 184, bw - 220, 8);
    ctx.restore();
  }

  tex.needsUpdate = true;
}

/**
 * Businessman's Smartphone Notes card (512×896) for Shot #11.
 */
export function drawPhoneScreen(b: ScreenTexBundle) {
  const { ctx, canvas, tex } = b;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#f9fafc";
  ctx.fillRect(0, 0, w, h);

  // Dark blue top bar: NOTIZEN
  ctx.fillStyle = "#14244d";
  ctx.fillRect(0, 0, w, 128);
  ctx.fillStyle = "#9ec3ff";
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("NOTIZEN", w * 0.5, 68);

  // Subtle horizontal notebook lines
  ctx.fillStyle = "#e4e9f2";
  for (let y = 210; y < h - 60; y += 84) {
    ctx.fillRect(36, y, w - 72, 3);
  }

  ctx.fillStyle = "#111827";
  ctx.font = '900 66px "Arial Black", sans-serif';
  ctx.fillText("SAG NUR", w * 0.5, 255);
  ctx.fillText("EIN WORT —", w * 0.5, 345);

  ctx.fillStyle = "#d91e26";
  ctx.font = '900 72px "Arial Black", sans-serif';
  ctx.fillText("ICH GEB DIR", w * 0.5, 485);
  ctx.font = '900 80px "Arial Black", sans-serif';
  ctx.fillText("EINE", w * 0.5, 585);
  ctx.fillText("MILLION!", w * 0.5, 675);

  tex.needsUpdate = true;
}

/**
 * Macro White Paper canvas (1024×1024) for BOTH Shot #29 (ochre-sleeved hand + marker scribbling
 * a mysterious line!) AND Shot #37 (iconic giant red "?" with thick ink outline!).
 */
export function drawMacroPaper(
  b: ScreenTexBundle,
  mode: "write_line" | "riddle_q",
  p: number
) {
  const { ctx, canvas, tex } = b;
  const w = canvas.width;
  const h = canvas.height;

  // Textured warm off-white paper with soft vignette
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 100, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, "#faf9f5");
  grad.addColorStop(1, "#c8ccd4");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (mode === "write_line") {
    // Animated mysterious wavy scribble drawn left-to-right!
    const drawEndX = 110 + Math.min(1, p * 1.12) * 800;
    ctx.save();
    ctx.strokeStyle = "#161b33";
    ctx.lineWidth = 26;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    let lastX = 110;
    let lastY = h * 0.45;
    ctx.moveTo(lastX, lastY);
    const steps = 110;
    for (let i = 1; i <= steps; i++) {
      const fx = 110 + (i / steps) * 800;
      if (fx > drawEndX) break;
      const wave =
        Math.sin(i * 0.48) * 44 +
        Math.cos(i * 1.13) * 22 +
        (fx - 110) * 0.08;
      const fy = h * 0.43 + wave;
      ctx.lineTo(fx, fy);
      lastX = fx;
      lastY = fy;
    }
    ctx.stroke();

    // Stylized ochre-sleeved forearm + hand gripping dark felt marker right at (lastX, lastY)!
    ctx.translate(lastX, lastY);
    ctx.rotate(0.42);
    // Marker barrel
    ctx.fillStyle = "#1f2e63";
    ctx.strokeStyle = "#14111e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-14, -8, 42, 220, 12);
    ctx.fill();
    ctx.stroke();
    // Marker nib
    ctx.fillStyle = "#11162a";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(4, -26);
    ctx.lineTo(18, -4);
    ctx.closePath();
    ctx.fill();
    // Stylized hand + yellow/ochre sleeve cuff
    ctx.fillStyle = "#f6cfb0";
    ctx.beginPath();
    ctx.roundRect(14, 24, 108, 126, 44);
    ctx.fill();
    ctx.stroke();
    // Ochre hoodie sleeve matching Lukas #101!
    ctx.fillStyle = "#e2a21e";
    ctx.beginPath();
    ctx.roundRect(24, 134, 132, 340, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Iconic Shot #37: Giant bold red "?" with thick black ink outline!
    const pulse = 1 + Math.sin(p * Math.PI * 2) * 0.025;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.52);
    ctx.scale(pulse, pulse);

    // Subtle soft shadow
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.font = '900 720px "Arial Black", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 14, 18);

    // Thick dark ink outline + vivid crimson fill
    ctx.strokeStyle = "#181122";
    ctx.lineWidth = 46;
    ctx.lineJoin = "round";
    ctx.strokeText("?", 0, 0);

    const qGrad = ctx.createLinearGradient(0, -300, 0, 300);
    qGrad.addColorStop(0, "#ff3b2f");
    qGrad.addColorStop(1, "#c81818");
    ctx.fillStyle = qGrad;
    ctx.fillText("?", 0, 0);
    ctx.restore();

    // Stylized ochre hoodie sleeves & thumbs gripping left & right margins of the paper (matching ref #37!)
    ctx.save();
    ctx.strokeStyle = "#181122";
    ctx.lineWidth = 18;
    ctx.lineJoin = "round";
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.translate(side === -1 ? 0 : w, h * 0.56);
      ctx.scale(side === -1 ? 1 : -1, 1);
      // Ochre forearm band gripping edge
      ctx.fillStyle = "#e2a21e";
      ctx.beginPath();
      ctx.roundRect(-24, -180, 96, 360, 28);
      ctx.fill();
      ctx.stroke();
      // Cream thumb gripping onto front edge of paper
      ctx.fillStyle = "#f2dfd0";
      ctx.beginPath();
      ctx.roundRect(42, -58, 76, 116, 38);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  tex.needsUpdate = true;
}

/**
 * Circular arena floor texture (1024×1024) with crisp central glowing white ring
 * and the 4 iconic colored sector letters A (blue), B (green), C (gold), D (violet)!
 */
export function makeArenaFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  // Rich deep cobalt-navy circular floor (dark & crisp so white ring + crowd pop!)
  const bg = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  bg.addColorStop(0, "#10214f");
  bg.addColorStop(0.45, "#0d1b42");
  bg.addColorStop(1, "#0a1536");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric rings & radial sector seams
  ctx.strokeStyle = "rgba(110, 165, 255, 0.20)";
  ctx.lineWidth = 3;
  for (const r of [145, 235, 340, 455]) {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(a) * 82, 512 + Math.sin(a) * 82);
    ctx.lineTo(512 + Math.cos(a) * 510, 512 + Math.sin(a) * 510);
    ctx.stroke();
  }

  // Compact crisp white central circle ring (r = 56px -> ~1.36m radius on 12.5m floor, exact match to ref!)
  ctx.save();
  ctx.fillStyle = "#0a1638";
  ctx.beginPath();
  ctx.arc(512, 512, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "#9cc4ff";
  ctx.shadowBlur = 5;
  ctx.strokeStyle = "#f4f8ff";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(512, 512, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Bright bold Sector Letters A, B, C, D tightly hugging the compact white ring (r ~ 84px -> ~2.05m)!
  const sectors: [string, number, number, string, number][] = [
    ["A", 512, 512 + 86, "#5cb4ff", 0],
    ["B", 512 + 86, 512 + 10, "#42f09e", -Math.PI * 0.5],
    ["C", 512, 512 - 84, "#ffd84d", 0],
    ["D", 512 - 86, 512 + 10, "#d068ff", Math.PI * 0.5],
  ];
  ctx.font = '900 46px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [ltr, x, y, col, rot] of sectors) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.fillStyle = col;
    ctx.fillText(ltr, 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
