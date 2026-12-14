import * as THREE from "three";
import timelineData from "../../../episodes/ep10-teilen-oder-stehlen/voice/timeline.json";

export const B10 = timelineData as {
  hook_100m: number;
  two_strangers: number;
  one_button: number;
  rules_intro: number;
  rule_green: number;
  rule_red_steal: number;
  rule_double_red: number;
  rule_no_share: number;
  greed_wins: number;
  pair1_cry: number;
  pair2_shake: number;
  pair3_bully: number;
  zero_percent: number;
  finale_viktor: number;
  finale_jonas: number;
  viktor_taunt: number;
  one_minute: number;
  chair_smash: number;
  sparks_lock: number;
  viktor_yells: number;
  jonas_points: number;
  proof_jonas: number;
  proof_viktor_red: number;
  proof_viktor_green: number;
  ten_seconds: number;
  hand_trembles: number;
  tension_drop_start: number;
  tension_drop_end: number;
  viktor_breaks: number;
  gold_explosion: number;
  final_debate: number;
  total_dur: number;
  total_frames: number;
};

const mid = (a: number, b: number, p = 0.5) => Number((a + (b - a) * p).toFixed(3));

/**
 * Exact 66-shot Profile A (Money / Game-Theory / Montage) editorial table (~96.99s, ~40.8 cuts/min):
 *   - Act 1 (0.00–9.36s):    7 shots (~44.9 cpm — bright gold 0-3s stop-scroll hook!)
 *   - Act 2 (9.36–37.14s):  19 shots (~41.0 cpm — brutal rules + fast 3-pair fail montage)
 *   - Act 3 (37.14–58.52s): 15 shots (~42.1 cpm — Viktor 2 Mrd vs Jonas 0 € + WTF chair smash!)
 *   - Act 4 (58.52–79.50s): 14 shots (~40.0 cpm — RED lock-in + 1-step asymmetric math proof)
 *   - Act 5 (79.50–96.99s): 11 shots (~37.7 cpm — crimson 00:10 -> 0.45s drop -> gold explosion + 0.65s tail)
 */
export const S10 = {
  // === ACT 1 · EXACT EP05 $1B SIGNATURE HOOK (0.00 .. B10.rule_green · 7 shots) ===
  a1_gold_monolith: [0.0, B10.two_strangers] as const,
  a1_buttons_macro: [B10.two_strangers, mid(B10.two_strangers, B10.one_button, 0.34)] as const,
  a1_two_strangers: [mid(B10.two_strangers, B10.one_button, 0.34), mid(B10.two_strangers, B10.one_button, 0.68)] as const,
  a1_timer_0300: [mid(B10.two_strangers, B10.one_button, 0.68), B10.one_button] as const,
  a1_hand_hover: [B10.one_button, mid(B10.one_button, B10.rules_intro, 0.48)] as const,
  a1_vault_orbit: [mid(B10.one_button, B10.rules_intro, 0.48), B10.rules_intro] as const,
  a1_rules_flash: [B10.rules_intro, B10.rule_green] as const,

  // === ACT 2a · BRUTAL RULES & CHEKHOV CLUE (B10.rule_green .. B10.greed_wins · 7 shots) ===
  a2_rule_green: [B10.rule_green, mid(B10.rule_green, B10.rule_red_steal, 0.58)] as const,
  a2_rule_green_split: [mid(B10.rule_green, B10.rule_red_steal, 0.58), B10.rule_red_steal] as const,
  a2_rule_red: [B10.rule_red_steal, mid(B10.rule_red_steal, B10.rule_double_red, 0.55)] as const,
  a2_rule_red_steal: [mid(B10.rule_red_steal, B10.rule_double_red, 0.55), B10.rule_double_red] as const,
  a2_rule_doppel: [B10.rule_double_red, mid(B10.rule_double_red, B10.rule_no_share, 0.52)] as const,
  a2_rule_burn_macro: [mid(B10.rule_double_red, B10.rule_no_share, 0.52), B10.rule_no_share] as const,
  a2_rule_noshare: [B10.rule_no_share, B10.greed_wins] as const,

  // === ACT 2b · 3-PAIR FAIL MONTAGE (B10.greed_wins .. B10.finale_viktor · 12 shots) ===
  a2_greed_title: [B10.greed_wins, B10.pair1_cry] as const,
  a2_p1_cry: [B10.pair1_cry, mid(B10.pair1_cry, B10.pair2_shake, 0.44)] as const,
  a2_p1_both_red: [mid(B10.pair1_cry, B10.pair2_shake, 0.44), mid(B10.pair1_cry, B10.pair2_shake, 0.72)] as const,
  a2_p1_fire: [mid(B10.pair1_cry, B10.pair2_shake, 0.72), B10.pair2_shake] as const,
  a2_p2_handshake: [B10.pair2_shake, mid(B10.pair2_shake, B10.pair3_bully, 0.42)] as const,
  a2_p2_betray_grin: [mid(B10.pair2_shake, B10.pair3_bully, 0.42), mid(B10.pair2_shake, B10.pair3_bully, 0.72)] as const,
  a2_p2_steal_100m: [mid(B10.pair2_shake, B10.pair3_bully, 0.72), B10.pair3_bully] as const,
  a2_p3_bully_threat: [B10.pair3_bully, mid(B10.pair3_bully, B10.zero_percent, 0.46)] as const,
  a2_p3_both_red: [mid(B10.pair3_bully, B10.zero_percent, 0.46), mid(B10.pair3_bully, B10.zero_percent, 0.74)] as const,
  a2_p3_fire: [mid(B10.pair3_bully, B10.zero_percent, 0.74), B10.zero_percent] as const,
  a2_zero_ticker_wide: [B10.zero_percent, mid(B10.zero_percent, B10.finale_viktor, 0.50)] as const,
  a2_zero_ticker_zoom: [mid(B10.zero_percent, B10.finale_viktor, 0.50), B10.finale_viktor] as const,

  // === ACT 3 · FINALE & WTF CHAIR SMASH (B10.finale_viktor .. B10.sparks_lock · 15 shots) ===
  a3_vault_doors: [B10.finale_viktor, mid(B10.finale_viktor, B10.finale_jonas, 0.34)] as const,
  a3_viktor_reveal: [mid(B10.finale_viktor, B10.finale_jonas, 0.34), mid(B10.finale_viktor, B10.finale_jonas, 0.68)] as const,
  a3_viktor_hud: [mid(B10.finale_viktor, B10.finale_jonas, 0.68), B10.finale_jonas] as const,
  a3_jonas_reveal: [B10.finale_jonas, mid(B10.finale_jonas, B10.viktor_taunt, 0.48)] as const,
  a3_jonas_hud: [mid(B10.finale_jonas, B10.viktor_taunt, 0.48), mid(B10.finale_jonas, B10.viktor_taunt, 0.78)] as const,
  a3_faceoff_wide: [mid(B10.finale_jonas, B10.viktor_taunt, 0.78), B10.viktor_taunt] as const,
  a3_viktor_lean: [B10.viktor_taunt, mid(B10.viktor_taunt, B10.one_minute, 0.36)] as const,
  a3_viktor_cu: [mid(B10.viktor_taunt, B10.one_minute, 0.36), mid(B10.viktor_taunt, B10.one_minute, 0.70)] as const,
  a3_jonas_calm_cu: [mid(B10.viktor_taunt, B10.one_minute, 0.70), B10.one_minute] as const,
  a3_timer_0100: [B10.one_minute, mid(B10.one_minute, B10.chair_smash, 0.52)] as const,
  a3_jonas_stand: [mid(B10.one_minute, B10.chair_smash, 0.52), B10.chair_smash] as const,
  a3_chair_raise: [B10.chair_smash, mid(B10.chair_smash, B10.sparks_lock, 0.34)] as const,
  a3_chair_impact: [mid(B10.chair_smash, B10.sparks_lock, 0.34), mid(B10.chair_smash, B10.sparks_lock, 0.60)] as const,
  a3_shards_macro: [mid(B10.chair_smash, B10.sparks_lock, 0.60), mid(B10.chair_smash, B10.sparks_lock, 0.80)] as const,
  a3_viktor_shock_cu: [mid(B10.chair_smash, B10.sparks_lock, 0.80), B10.sparks_lock] as const,

  // === ACT 4 · LOCK-IN & ASYMMETRIC PROOF (B10.sparks_lock .. B10.ten_seconds · 14 shots) ===
  a4_sparks_console: [B10.sparks_lock, mid(B10.sparks_lock, B10.viktor_yells, 0.36)] as const,
  a4_jonas_press_red: [mid(B10.sparks_lock, B10.viktor_yells, 0.36), mid(B10.sparks_lock, B10.viktor_yells, 0.68)] as const,
  a4_locked_hud: [mid(B10.sparks_lock, B10.viktor_yells, 0.68), B10.viktor_yells] as const,
  a4_viktor_yell_wide: [B10.viktor_yells, mid(B10.viktor_yells, B10.jonas_points, 0.48)] as const,
  a4_viktor_yell_cu: [mid(B10.viktor_yells, B10.jonas_points, 0.48), B10.jonas_points] as const,
  a4_jonas_point: [B10.jonas_points, mid(B10.jonas_points, B10.proof_jonas, 0.52)] as const,
  a4_rule_callback: [mid(B10.jonas_points, B10.proof_jonas, 0.52), B10.proof_jonas] as const,
  a4_proof_jonas: [B10.proof_jonas, mid(B10.proof_jonas, B10.proof_viktor_red, 0.58)] as const,
  a4_jonas_smirk: [mid(B10.proof_jonas, B10.proof_viktor_red, 0.58), B10.proof_viktor_red] as const,
  a4_proof_viktor_red: [B10.proof_viktor_red, mid(B10.proof_viktor_red, B10.proof_viktor_green, 0.56)] as const,
  a4_viktor_sweat: [mid(B10.proof_viktor_red, B10.proof_viktor_green, 0.56), B10.proof_viktor_green] as const,
  a4_proof_viktor_green: [B10.proof_viktor_green, mid(B10.proof_viktor_green, B10.ten_seconds, 0.42)] as const,
  a4_split_checkmate: [mid(B10.proof_viktor_green, B10.ten_seconds, 0.42), mid(B10.proof_viktor_green, B10.ten_seconds, 0.76)] as const,
  a4_standoff_tension: [mid(B10.proof_viktor_green, B10.ten_seconds, 0.76), B10.ten_seconds] as const,

  // === ACT 5 · CRIMSON ALARM, 0.45s DROP, GOLD EXPLOSION & LOOP TAIL (B10.ten_seconds .. end · 11 shots) ===
  a5_alarm_0010: [B10.ten_seconds, mid(B10.ten_seconds, B10.hand_trembles, 0.50)] as const,
  a5_vault_dark_crimson: [mid(B10.ten_seconds, B10.hand_trembles, 0.50), B10.hand_trembles] as const,
  a5_hand_tremble: [B10.hand_trembles, mid(B10.hand_trembles, B10.tension_drop_start, 0.44)] as const,
  a5_glasses_reflect: [mid(B10.hand_trembles, B10.tension_drop_start, 0.44), mid(B10.hand_trembles, B10.tension_drop_start, 0.76)] as const,
  a5_countdown_321: [mid(B10.hand_trembles, B10.tension_drop_start, 0.76), B10.viktor_breaks] as const,
  a5_slam_green: [B10.viktor_breaks, B10.gold_explosion] as const,
  a5_gold_flash: [B10.gold_explosion, mid(B10.gold_explosion, B10.final_debate, 0.45)] as const,
  a5_jonas_100m: [mid(B10.gold_explosion, B10.final_debate, 0.45), mid(B10.gold_explosion, B10.final_debate, 0.78)] as const,
  a5_viktor_defeat: [mid(B10.gold_explosion, B10.final_debate, 0.78), B10.final_debate] as const,
  a5_jonas_smirk_end: [B10.final_debate, mid(B10.final_debate, B10.total_dur, 0.54)] as const,
  a5_debate_loop: [mid(B10.final_debate, B10.total_dur, 0.54), B10.total_dur] as const,
} as const;

export type ShotKey10 = keyof typeof S10;

export function inRange(t: number, r: readonly [number, number]): boolean {
  return t >= r[0] && t < r[1];
}

export function rangeProgress(t: number, r: readonly [number, number]): number {
  return Math.max(0, Math.min(1, (t - r[0]) / Math.max(0.001, r[1] - r[0])));
}

export function activeShot10(t: number): ShotKey10 {
  const keys = Object.keys(S10) as ShotKey10[];
  for (const k of keys) {
    if (inRange(t, S10[k])) return k;
  }
  return "a5_debate_loop";
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function makeScreenTex(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
} {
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

/**
 * Giant overhead circular-vault display (1024x320):
 * Shows 03:00 timer, 0% HABEN GETEILT ticker, 01:00 warning, 00:10 crimson alarm,
 * or 100.000.000 € -> JONAS gold jackpot banner!
 */
export function drawOverheadBanner(
  ctx: CanvasRenderingContext2D,
  t: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isJackpot = t >= B10.gold_explosion;
  const isAlarm = t >= B10.ten_seconds && t < B10.gold_explosion;
  const isZeroTicker = t >= B10.zero_percent && t < B10.finale_viktor;
  const isOneMin = t >= B10.one_minute && t < B10.ten_seconds;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (isJackpot) {
    bg.addColorStop(0, "#fff2b2");
    bg.addColorStop(1, "#e8a317");
  } else if (isAlarm) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 14);
    bg.addColorStop(0, pulse > 0.5 ? "#52070d" : "#220408");
    bg.addColorStop(1, "#120306");
  } else if (isZeroTicker) {
    bg.addColorStop(0, "#240a10");
    bg.addColorStop(1, "#0d070c");
  } else {
    bg.addColorStop(0, "#141822");
    bg.addColorStop(1, "#090c12");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Border frame
  ctx.strokeStyle = isJackpot ? "#ffffff" : isAlarm || isZeroTicker ? "#ff2a3c" : "#f5c443";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (isJackpot) {
    ctx.fillStyle = "#1a1204";
    ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
    ctx.fillText("GEWINNER · JONAS", W / 2, 82);
    ctx.font = "900 96px 'Arial Black', Impact, sans-serif";
    ctx.fillText("$1.000.000.000", W / 2, 204);
    return;
  }

  if (isZeroTicker) {
    ctx.fillStyle = "#ff4252";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText("BISHERIGE BILANZ", W / 2, 74);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 72px 'Arial Black', Impact, sans-serif";
    ctx.fillText("0 % HABEN GETEILT", W / 2, 198);
    return;
  }

  // Countdown timer string
  let timerStr = "03:00";
  let subLabel = "TEILEN ODER STEHLEN · $1 MRD";
  let accent = "#ffd24a";
  if (isAlarm) {
    const rem = Math.max(0, 10 - (t - B10.ten_seconds) * 1.45);
    const sec = Math.ceil(rem);
    timerStr = sec <= 0 ? "00:00" : `00:${String(Math.min(10, sec)).padStart(2, "0")}`;
    subLabel = "ENTSCHEIDUNG ERZWUNGEN";
    accent = "#ff3042";
  } else if (isOneMin) {
    const rem = Math.max(11, 60 - Math.floor((t - B10.one_minute) * 1.65));
    timerStr = `00:${String(rem).padStart(2, "0")}`;
    subLabel = t >= B10.sparks_lock ? "JONAS: ROT EINGELOGGT 🔒" : "FINALE · NOCH 1 MINUTE";
    accent = t >= B10.sparks_lock ? "#ff4455" : "#ffbe3b";
  } else if (t >= B10.finale_viktor) {
    timerStr = "02:15";
    subLabel = "FINALE · VIKTOR vs. JONAS";
    accent = "#ffd24a";
  } else if (t >= B10.greed_wins) {
    timerStr = "00:00";
    subLabel = "DOPPEL-ROT · GELD VERBRANNT";
    accent = "#ff6a2b";
  }

  ctx.fillStyle = accent;
  ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
  ctx.fillText(subLabel, W / 2, 68);

  ctx.fillStyle = isAlarm ? "#ff3848" : "#ffffff";
  ctx.font = "900 132px 'Arial Black', Impact, sans-serif";
  ctx.fillText(timerStr, W / 2, 200);
}

/**
 * Monumental Back Vault Wall Screen (1024x768):
 * Displays 100M title, 3 brutal rules + no-sharing, 0% stat, or the 1-Step Asymmetric Proof!
 */
export function drawMainVaultWall(
  ctx: CanvasRenderingContext2D,
  t: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isJackpot = t >= B10.gold_explosion;
  const isProof = t >= B10.proof_jonas && t < B10.ten_seconds;
  const isAlarm = t >= B10.ten_seconds && t < B10.gold_explosion;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (isJackpot) {
    bg.addColorStop(0, "#fff4c2");
    bg.addColorStop(1, "#d99214");
  } else if (isAlarm) {
    bg.addColorStop(0, "#2c050a");
    bg.addColorStop(1, "#0c0205");
  } else {
    bg.addColorStop(0, "#121723");
    bg.addColorStop(1, "#080b12");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = isJackpot ? "#ffffff" : isAlarm ? "#ff2a3c" : "#d9a938";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (isJackpot) {
    ctx.fillStyle = "#1c1204";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText("VIKTOR: GRÜN  |  JONAS: ROT", W / 2, 165);
    ctx.fillStyle = "#0f0a02";
    ctx.font = "900 78px 'Arial Black', Impact, sans-serif";
    ctx.fillText("$1.000.000.000", W / 2, 365);
    roundRectPath(ctx, 84, 500, W - 168, 130, 22);
    ctx.fillStyle = "#0e303e";
    ctx.fill();
    ctx.fillStyle = "#2ef2d0";
    ctx.font = "900 50px 'Arial Black', Impact, sans-serif";
    ctx.fillText("→ AN JONAS ($0)", W / 2, 566);
    return;
  }

  if (isAlarm) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 16);
    const isFinanzamt = t >= B10.ten_seconds + 2.2;
    ctx.fillStyle = isFinanzamt ? "#ff2a3c" : "#ff3b4c";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText(
      isFinanzamt ? "🔴 LIVE · 10.000.000 ZUSCHAUER" : "JONAS: ROT EINGELOGGT 🔒",
      W / 2,
      120
    );

    ctx.fillStyle = pulse > 0.4 ? "#ffffff" : "#ffd24a";
    ctx.font = "900 42px 'Arial Black', Impact, sans-serif";
    ctx.fillText(
      isFinanzamt ? "👁️ FINANZAMT SCHAUT ZU!" : "VIKTOR WÄHLT JETZT:",
      W / 2,
      225
    );

    // Top box RED = -$20 MRD + KNAST
    roundRectPath(ctx, 56, 310, W - 112, 200, 22);
    ctx.fillStyle = "#5a0b15";
    ctx.fill();
    ctx.strokeStyle = "#ff3042";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#ff5a68";
    ctx.font = "900 36px 'Arial Black', Impact, sans-serif";
    ctx.fillText("DRÜCKT ROT:", W / 2, 372);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isFinanzamt ? "-$20 MRD + STEUERBETRUG ❌" : "-$20.000.000.000 ❌", W / 2, 448);

    // Bottom box GREEN = FREIHEIT / $0 VERLUST
    roundRectPath(ctx, 56, 545, W - 112, 200, 22);
    ctx.fillStyle = "#0b3d28";
    ctx.fill();
    ctx.strokeStyle = "#2ee68a";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#3ef59b";
    ctx.font = "900 36px 'Arial Black', Impact, sans-serif";
    ctx.fillText("DRÜCKT GRÜN:", W / 2, 608);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 36px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isFinanzamt ? "$0 VERLUST · FREIHEIT ✅" : "$0 VERLUST ✅", W / 2, 684);
    return;
  }

  if (isProof) {
    const isViktorCounter = t >= B10.proof_viktor_green;
    if (isViktorCounter) {
      // TWIST 2a: Viktor's ice-cold UNO-reverse ("Vermögen läuft auf meine FRAU — auf meinem Namen $0!")
      ctx.fillStyle = "#ff3b4c";
      ctx.font = "900 42px 'Arial Black', Impact, sans-serif";
      ctx.fillText("⚠️ STEUERTRICK ENTHÜLLT!", W / 2, 82);

      roundRectPath(ctx, 44, 150, W - 88, 250, 22);
      ctx.fillStyle = "#2a0e18";
      ctx.fill();
      ctx.strokeStyle = "#ff3848";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = "#ffd24a";
      ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
      ctx.fillText("VIKTORS EIGENER NAME:", W / 2, 222);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 72px 'Arial Black', Impact, sans-serif";
      ctx.fillText("$0", W / 2, 318);

      roundRectPath(ctx, 44, 438, W - 88, 150, 20);
      ctx.fillStyle = "#181d2c";
      ctx.fill();
      ctx.strokeStyle = "#8b98b8";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = "#c8d6f0";
      ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
      ctx.fillText("$20 MRD  →  KONTO DER FRAU", W / 2, 514);

      roundRectPath(ctx, 44, 622, W - 88, 160, 20);
      ctx.fillStyle = "#5e0c18";
      ctx.fill();
      ctx.strokeStyle = "#ff5a24";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = "#ffd24a";
      ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
      ctx.fillText("BEIDE RISIKO: $0", W / 2, 676);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 36px 'Arial Black', Impact, sans-serif";
      ctx.fillText("🔥 MILLIARDE VERBRENNT!", W / 2, 738);
      return;
    }

    // 1-Step Asymmetric Checkmate Split-Screen Board (Twist 1!)
    ctx.fillStyle = "#ffd24a";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText("SCHACHMATT · DIE RECHNUNG", W / 2, 74);

    const showViktorRed = t >= B10.proof_viktor_red;

    // Top card: JONAS ($0)
    roundRectPath(ctx, 44, 130, W - 88, 285, 22);
    ctx.fillStyle = "#0e2b36";
    ctx.fill();
    ctx.strokeStyle = "#2ef2d0";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = "#2ef2d0";
    ctx.font = "900 42px 'Arial Black', Impact, sans-serif";
    ctx.fillText("JONAS · KONTO: $0", W / 2, 190);

    ctx.fillStyle = "#ff4a5a";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("ROT EINGELOGGT 🔒", W / 2, 248);

    roundRectPath(ctx, 84, 290, W - 168, 96, 16);
    ctx.fillStyle = "#104632";
    ctx.fill();
    ctx.fillStyle = "#48ff9b";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText("RISIKO BEI ROT+ROT: $0 ✅", W / 2, 340);

    // Bottom card: VIKTOR ($20.000.000.000)
    roundRectPath(ctx, 44, 448, W - 88, 345, 22);
    ctx.fillStyle = "#211524";
    ctx.fill();
    ctx.strokeStyle = showViktorRed ? "#ff3848" : "#8b92a8";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = "#ffd24a";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText("VIKTOR · $20.000.000.000", W / 2, 504);

    // Option 1: ROT -> -$20 MRD
    roundRectPath(ctx, 76, 548, W - 152, 98, 16);
    ctx.fillStyle = showViktorRed ? "#5e0c18" : "#181a24";
    ctx.fill();
    ctx.fillStyle = showViktorRed ? "#ffffff" : "#5e6478";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("ROT  →  -$20.000.000.000 ❌", W / 2, 598);

    // Option 2: GRÜN -> $0 LOSS, JONAS +$1B
    roundRectPath(ctx, 76, 666, W - 152, 102, 16);
    ctx.fillStyle = showViktorRed ? "#0e472d" : "#181a24";
    ctx.fill();
    ctx.fillStyle = showViktorRed ? "#48ff9b" : "#5e6478";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("GRÜN  →  $0 VERLUST ✅", W / 2, 704);
    ctx.fillStyle = showViktorRed ? "#ffd24a" : "#444a5c";
    ctx.font = "900 28px 'Arial Black', Impact, sans-serif";
    ctx.fillText("(ABER JONAS +$1.000.000.000)", W / 2, 744);
    return;
  }

  // Pure clean ep05 royal-blue studio backdrop behind $1B glass cube on Shot #01 & Shot #06 (zero edge text bleed!)
  if (t < B10.two_strangers || inRange(t, S10.a1_vault_orbit)) {
    ctx.fillStyle = "#0e224d";
    ctx.fillRect(0, 0, W, H);
    return;
  }

  // Act 1 (two_strangers .. rules_intro): Clean minimalist $1B Series Arena Title
  if (t < B10.rules_intro) {
    ctx.fillStyle = "#ffd24a";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText("EXPERIMENT · SPIEL 02", W / 2, 190);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 76px 'Arial Black', Impact, sans-serif";
    ctx.fillText("$1.000.000.000", W / 2, 330);
    ctx.fillStyle = "#3ef59b";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText("🟢 TEILEN", W / 2 - 175, 495);
    ctx.fillStyle = "#ff4252";
    ctx.fillText("🔴 STEHLEN", W / 2 + 175, 495);
    return;
  }

  // Default / Rules Wall (Act 2, Act 3, early Act 4) — 9:16-portrait-safe stacked rows!
  ctx.fillStyle = "#ffd24a";
  ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
  ctx.fillText("DIE REGELN", W / 2, 74);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px 'Arial Black', Impact, sans-serif";
  ctx.fillText("$1.000.000.000 IM GLASWÜRFEL", W / 2, 122);

  const hlGreen = t >= B10.rule_green && t < B10.rule_red_steal;
  const hlRed = t >= B10.rule_red_steal && t < B10.rule_double_red;
  const hlDoppel =
    (t >= B10.rule_double_red && t < B10.rule_no_share) ||
    (t >= B10.jonas_points && t < B10.proof_jonas);
  const hlNoShare = t >= B10.rule_no_share && t < B10.greed_wins;

  const rows: {
    y: number;
    top: string;
    bot: string;
    bg: string;
    border: string;
    active: boolean;
  }[] = [
    {
      y: 170,
      top: "🟢 + 🟢  BEIDE GRÜN",
      bot: "$500 MIO / $500 MIO",
      bg: hlGreen ? "#0e4d30" : "#131c24",
      border: hlGreen ? "#3ef59b" : "#2b4238",
      active: hlGreen || t < B10.rule_green,
    },
    {
      y: 335,
      top: "🔴 + 🟢  EINER ROT",
      bot: "$1.000.000.000 / $0",
      bg: hlRed ? "#52141b" : "#181824",
      border: hlRed ? "#ff4a5a" : "#422a32",
      active: hlRed || t < B10.rule_green,
    },
    {
      y: 500,
      top: "🔴 + 🔴  BEIDE ROT",
      bot: "🔥 + 100% VERMÖGEN WEG!",
      bg: hlDoppel ? "#6e0a16" : "#22121a",
      border: hlDoppel ? "#ff2a3c" : "#6b242c",
      active: hlDoppel || t >= B10.rule_double_red,
    },
    {
      y: 665,
      top: "❌  TEILEN DANACH",
      bot: "STRENG VERBOTEN",
      bg: hlNoShare ? "#4d2c0a" : "#171822",
      border: hlNoShare ? "#ffae2b" : "#3a352c",
      active: hlNoShare || t >= B10.rule_no_share,
    },
  ];

  for (const r of rows) {
    roundRectPath(ctx, 42, r.y, W - 84, 140, 20);
    ctx.fillStyle = r.bg;
    ctx.fill();
    ctx.strokeStyle = r.border;
    ctx.lineWidth = r.active ? 7 : 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = r.active ? "#ffffff" : "#9ba4b8";
    ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
    ctx.fillText(r.top, W / 2, r.y + 46);

    ctx.fillStyle = r.active ? "#ffd24a" : "#808aa0";
    ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
    ctx.fillText(r.bot, W / 2, r.y + 98);
  }
}

/**
 * Front-facing Podium Identity & Net-Worth HUD (512x256):
 * Mounted on the front of each glass podium!
 */
export function drawPodiumScreen(
  ctx: CanvasRenderingContext2D,
  side: "left" | "right",
  t: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isFinale = t >= B10.finale_viktor;
  const isJonasLocked = side === "right" && t >= B10.sparks_lock + 1.5;
  const isViktorGreen = side === "left" && t >= B10.viktor_breaks + 1.0;

  ctx.fillStyle = "#0a0e16";
  ctx.fillRect(0, 0, W, H);

  let border = "#d9a938";
  let name = side === "left" ? "SPIELER A" : "SPIELER B";
  let sub = "BEREIT";
  let value = "$1.000.000.000";
  let valCol = "#ffd24a";

  if (isFinale) {
    if (side === "left") {
      const isTaxTrick = t >= B10.proof_viktor_green && t < B10.ten_seconds + 2.2;
      name = "VIKTOR · MILLIARDÄR";
      sub = isViktorGreen ? "WAHL: GRÜN ✅" : isTaxTrick ? "EIGENER NAME (TRICK)" : "VERMÖGEN";
      value = isViktorGreen ? "$0 VERLUST" : isTaxTrick ? "$0 (AUF FRAU)" : "$20.000.000.000";
      border = isViktorGreen ? "#3ef59b" : isTaxTrick ? "#ff3848" : "#ffd24a";
      valCol = isViktorGreen ? "#3ef59b" : isTaxTrick ? "#ff5260" : "#ffd24a";
    } else {
      name = "JONAS · STUDENT";
      sub = isJonasLocked ? "ROT EINGELOGGT 🔒" : "KONTOSTAND";
      value = t >= B10.gold_explosion ? "+$1.000.000.000" : "$0";
      border = isJonasLocked ? "#ff3848" : "#2ef2d0";
      valCol = t >= B10.gold_explosion ? "#ffd24a" : isJonasLocked ? "#ff5260" : "#2ef2d0";
    }
  } else if (t >= B10.pair1_cry && t < B10.zero_percent) {
    name = t < B10.pair2_shake ? "PAAR 1" : t < B10.pair3_bully ? "PAAR 2" : "PAAR 3";
    sub = "ENTSCHEIDUNG";
    value = t >= B10.pair2_shake && t < B10.pair3_bully && side === "right" ? "ROT · STEHLEN" : "ROT + ROT 🔥";
    border = "#ff3848";
    valCol = "#ff5a68";
  }

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#c8d2e6";
  ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
  ctx.fillText(name, W / 2, 54);

  ctx.fillStyle = border;
  ctx.font = "900 28px 'Arial Black', Impact, sans-serif";
  ctx.fillText(sub, W / 2, 114);

  ctx.fillStyle = valCol;
  ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
  ctx.fillText(value, W / 2, 188);
}
