import * as THREE from "three";
import timelineData from "../../../episodes/ep11-toedliche-auktion/voice/timeline.json";

export const B11 = timelineData as {
  hook_1b: number;
  hook_auction: number;
  hook_1d: number;
  hook_paradox: number;
  hook_crowd: number;
  rules_intro: number;
  rule_second_trap: number;
  rule_second_pay: number;
  rule_second_nothing: number;
  rule_nodeals: number;
  crowd_laugh: number;
  bids_explode: number;
  crowd_bails: number;
  two_rivals: number;
  two_rivals_names: number;
  bid_800: number;
  bid_900: number;
  bid_999: number;
  hall_freezes: number;
  gavel_count: number;
  bid_1b_plus_1: number;
  crowd_shock: number;
  math_h_quit: number;
  math_h_win: number;
  math_h_punch: number;
  math_m_trap: number;
  math_m_calc: number;
  math_m_win: number;
  spiral_start: number;
  spiral_bids: number;
  spiral_3b: number;
  spiral_49b: number;
  bid_5b: number;
  limit_hit: number;
  limit_alert: number;
  tension_drop_start: number;
  tension_drop_end: number;
  sold_slam: number;
  dead_silence: number;
  markus_loss: number;
  heinrich_loss: number;
  stare_host: number;
  open_case: number;
  stamp_prop: number;
  stamp_word: number;
  host_zero: number;
  host_deduct: number;
  profit_89: number;
  cta_end: number;
  total_dur: number;
  total_frames: number;
};

const mid = (a: number, b: number, frac = 0.5) => a + (b - a) * frac;

/**
 * Upgraded Ep05-paced editorial table for ep11-toedliche-auktion (56 dynamic shots).
 * Zero 6–10s static PowerPoint holds, greedy VIP faces by 1.9s, full 2nd-place trap inside 0–9.5s!
 */
export const S11 = {
  // === ACT 1: EP05-GRADE PARADOX HOOK (0.00–10.45s) ===
  // 0.0–1.8s: $1B Vault | 1.8–3.6s: $1 Hero Shot | 3.6–5.3s: Lukas Paradox CU ("verlierst ALLES.")
  // 5.3–7.7s: Calm 2.3s Tripod Pan across 50 greedy billionaires | 7.7–9.6s: Single Rule Card | 9.6–10.4s: Shock Gulp!
  a1_vault_slam: [0.0, B11.hook_1d] as [number, number],
  a1_dollar_one: [B11.hook_1d, B11.hook_paradox] as [number, number],
  a1_host_paradox_cu: [B11.hook_paradox, B11.hook_crowd] as [number, number],
  a1_crowd_pan: [B11.hook_crowd, B11.rule_second_trap] as [number, number],
  a1_trap_card: [B11.rule_second_trap, B11.rule_second_nothing] as [number, number],
  a1_crowd_gulp: [B11.rule_second_nothing, B11.crowd_laugh] as [number, number],

  // === ACT 2: WAR OF EGOS — $1 TO $999M ===
  a2_vip_laugh_wide: [B11.crowd_laugh, mid(B11.crowd_laugh, B11.bids_explode, 0.50)] as [number, number],
  a2_vip_smug_cu: [mid(B11.crowd_laugh, B11.bids_explode, 0.50), B11.bids_explode] as [number, number],
  a2_paddles_10m: [B11.bids_explode, mid(B11.bids_explode, B11.crowd_bails, 0.55)] as [number, number],
  a2_board_500m: [mid(B11.bids_explode, B11.crowd_bails, 0.55), B11.crowd_bails] as [number, number],
  a2_crowd_bails: [B11.crowd_bails, B11.two_rivals] as [number, number],
  a2_rivals_wide: [B11.two_rivals, B11.two_rivals_names] as [number, number],
  a2_markus_intro: [B11.two_rivals_names, mid(B11.two_rivals_names, B11.bid_800, 0.50)] as [number, number],
  a2_heinrich_intro: [mid(B11.two_rivals_names, B11.bid_800, 0.50), B11.bid_800] as [number, number],
  a2_markus_800: [B11.bid_800, B11.bid_900] as [number, number],
  a2_heinrich_900: [B11.bid_900, B11.bid_999] as [number, number],
  a2_markus_999: [B11.bid_999, mid(B11.bid_999, B11.hall_freezes, 0.52)] as [number, number],
  a2_board_999: [mid(B11.bid_999, B11.hall_freezes, 0.52), B11.hall_freezes] as [number, number],
  a2_hall_freezes: [B11.hall_freezes, mid(B11.hall_freezes, B11.gavel_count, 0.50)] as [number, number],
  a2_vault_glow: [mid(B11.hall_freezes, B11.gavel_count, 0.50), B11.gavel_count] as [number, number],

  // === ACT 3: TWIST 1 — $1,000,000,001 MATH TRAP (ZERO 10s SLIDES — CUT WITH REACTIONS!) ===
  a3_gavel_rise: [B11.gavel_count, B11.bid_1b_plus_1] as [number, number],
  a3_heinrich_shout: [B11.bid_1b_plus_1, mid(B11.bid_1b_plus_1, B11.crowd_shock, 0.52)] as [number, number],
  a3_board_1b_plus_1: [mid(B11.bid_1b_plus_1, B11.crowd_shock, 0.52), B11.crowd_shock] as [number, number],
  a3_crowd_shock: [B11.crowd_shock, mid(B11.crowd_shock, B11.math_h_quit, 0.55)] as [number, number],
  a3_host_math_cue: [mid(B11.crowd_shock, B11.math_h_quit, 0.55), B11.math_h_quit] as [number, number],
  a3_math_h_quit: [B11.math_h_quit, mid(B11.math_h_quit, B11.math_h_win, 0.68)] as [number, number],
  a3_math_h_react: [mid(B11.math_h_quit, B11.math_h_win, 0.68), B11.math_h_win] as [number, number],
  a3_math_h_win: [B11.math_h_win, B11.math_h_punch] as [number, number],
  a3_math_h_punch: [B11.math_h_punch, B11.math_m_trap] as [number, number],
  a3_markus_trapped: [B11.math_m_trap, B11.math_m_calc] as [number, number],
  a3_math_m_quit: [B11.math_m_calc, mid(B11.math_m_calc, B11.math_m_win, 0.66)] as [number, number],
  a3_math_m_sweat: [mid(B11.math_m_calc, B11.math_m_win, 0.66), B11.math_m_win] as [number, number],
  a3_math_m_win: [B11.math_m_win, B11.spiral_start] as [number, number],

  // === ACT 4: CRIMSON DEATH SPIRAL TO $5.0B SOLD ===
  a4_spiral_wide: [B11.spiral_start, mid(B11.spiral_start, B11.spiral_bids, 0.50)] as [number, number],
  a4_spiral_duel: [mid(B11.spiral_start, B11.spiral_bids, 0.50), B11.spiral_bids] as [number, number],
  a4_bid_1_5b: [B11.spiral_bids, B11.spiral_49b] as [number, number],
  a4_bid_3b_49b: [B11.spiral_49b, B11.bid_5b] as [number, number],
  a4_markus_5b: [B11.bid_5b, B11.limit_hit] as [number, number],
  a4_heinrich_reach: [B11.limit_hit, mid(B11.limit_hit, B11.tension_drop_start, 0.36)] as [number, number],
  a4_credit_limit_red: [mid(B11.limit_hit, B11.tension_drop_start, 0.36), B11.tension_drop_start] as [number, number],
  a4_tension_gavel: [B11.tension_drop_start, B11.sold_slam] as [number, number],
  a4_sold_slam: [B11.sold_slam, B11.dead_silence] as [number, number],
  a4_silence_wide: [B11.dead_silence, B11.markus_loss] as [number, number],
  a4_loss_markus: [B11.markus_loss, B11.heinrich_loss] as [number, number],
  a4_loss_heinrich: [B11.heinrich_loss, B11.stare_host] as [number, number],

  // === ACT 5: TWIST 2 — SPIELGELD & +$8.9B KNOCKOUT + CTA ===
  a5_rivals_stare: [B11.stare_host, B11.open_case] as [number, number],
  a5_host_open_vault: [B11.open_case, mid(B11.open_case, B11.stamp_prop, 0.54)] as [number, number],
  a5_bill_pull: [mid(B11.open_case, B11.stamp_prop, 0.54), B11.stamp_prop] as [number, number],
  a5_bill_flip_spielgeld: [B11.stamp_prop, B11.host_zero] as [number, number],
  a5_host_zero_smirk: [B11.host_zero, B11.host_deduct] as [number, number],
  a5_host_deduct: [B11.host_deduct, mid(B11.host_deduct, B11.profit_89, 0.68)] as [number, number],
  a5_host_deduct_cu: [mid(B11.host_deduct, B11.profit_89, 0.68), B11.profit_89] as [number, number],
  a5_gold_explosion: [B11.profit_89, mid(B11.profit_89, B11.cta_end, 0.52)] as [number, number],
  a5_profit_orbit: [mid(B11.profit_89, B11.cta_end, 0.52), B11.cta_end] as [number, number],
  a5_cta_final: [B11.cta_end, B11.total_dur + 0.5] as [number, number],
} as const;

export type ShotKey11 = keyof typeof S11;

export function inRange(t: number, r: readonly [number, number]): boolean {
  return t >= r[0] && t < r[1];
}

export function rangeProgress(t: number, r: readonly [number, number]): number {
  return Math.max(0, Math.min(1, (t - r[0]) / Math.max(0.001, r[1] - r[0])));
}

export function activeShot11(t: number): ShotKey11 {
  const entries = Object.entries(S11) as [ShotKey11, [number, number]][];
  for (const [k, r] of entries) {
    if (t >= r[0] && t < r[1]) return k;
  }
  return "a5_cta_final";
}

export interface ScreenTex {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

export function makeScreenTex(w: number, h: number): ScreenTex {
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

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draws the Grand Auction Stage LED Board (1024x768 4:3 portrait-friendly!) in rich obsidian-gold / crimson luxury palette.
 */
export function drawAuctionBoard(st: ScreenTex, t: number) {
  const { ctx, canvas } = st;
  const W = canvas.width;
  const H = canvas.height;
  const shot = activeShot11(t);

  const isCrimson = t >= B11.spiral_start && t < B11.stare_host;
  const isGoldWin = t >= B11.profit_89;

  // Background luxury gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (isGoldWin) {
    bg.addColorStop(0, "#3b2706");
    bg.addColorStop(0.5, "#1f1505");
    bg.addColorStop(1, "#0d0904");
  } else if (isCrimson) {
    bg.addColorStop(0, "#3d080f");
    bg.addColorStop(1, "#140407");
  } else {
    bg.addColorStop(0, "#1c130e");
    bg.addColorStop(1, "#0b0806");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ornate gold double bezel border
  ctx.strokeStyle = isCrimson ? "#ff3848" : "#e8b93e";
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.strokeStyle = isCrimson ? "rgba(255,100,110,0.45)" : "rgba(255,215,100,0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // 1. ACT 1: HOOK & RULES
  if (t < B11.rules_intro) {
    ctx.fillStyle = "#f2c94c";
    ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
    ctx.fillText("VIP-AUKTION · LOT #01", W / 2, 130);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 94px 'Arial Black', Impact, sans-serif";
    ctx.fillText("$1.000.000.000", W / 2, 330);

    const isOneDollar = t >= B11.hook_1d;
    rrect(ctx, 110, 480, W - 220, 160, 24);
    ctx.fillStyle = isOneDollar ? "#16a34a" : "#2e2012";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = isOneDollar ? "#86efac" : "#e8b93e";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = isOneDollar ? "900 68px 'Arial Black', Impact, sans-serif" : "900 54px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isOneDollar ? "STARTGEBOT: $1" : "BAR IM GLASKASTEN", W / 2, 562);
  } else if (t < B11.crowd_laugh) {
    // SINGLE-FOCUS GIANT-TEXT RULE CARD ("DIE EINZIGE REGEL: AUCH DER 2. PLATZ ZAHLT SEIN GEBOT!")
    const redBg = ctx.createLinearGradient(0, 0, 0, H);
    redBg.addColorStop(0, "#4a0810");
    redBg.addColorStop(1, "#180408");
    ctx.fillStyle = redBg;
    ctx.fillRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = "#ffd23f";
    ctx.font = "900 50px 'Arial Black', Impact, sans-serif";
    ctx.fillText("☠️ DIE EINZIGE REGEL", W / 2, 128);

    rrect(ctx, 72, 200, W - 144, 260, 28);
    ctx.fillStyle = "#dc2626";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
    ctx.fillText("AUCH DER 2. PLATZ", W / 2, 274);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 66px 'Arial Black', Impact, sans-serif";
    ctx.fillText("ZAHLT SEIN GEBOT!", W / 2, 376);

    rrect(ctx, 72, 515, W - 144, 155, 24);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#ff4858";
    ctx.stroke();

    ctx.fillStyle = "#ff6b78";
    ctx.font = "900 50px 'Arial Black', Impact, sans-serif";
    ctx.fillText("…UND VERLIERT ALLES ❌", W / 2, 594);
  } else if (t < B11.gavel_count) {
    // ACT 2: ESCALATING LIVE BID TICKER ($1 -> $999M)
    let bidStr = "$10.000.000";
    let bidder = "50 SUPERREICHE BIETEN";
    let accent = "#f2c94c";

    if (t < B11.bids_explode) {
      bidStr = "$1 → $1 MIO";
      bidder = "50 SUPERREICHE IM SAAL";
    } else if (t < mid(B11.bids_explode, B11.crowd_bails, 0.55)) {
      bidStr = "$200.000.000";
      bidder = "GEBOTE EXPLODIEREN!";
    } else if (t < B11.two_rivals) {
      bidStr = "$500.000.000";
      bidder = "48 BIETER STEIGEN AUS ❌";
      accent = "#f59e0b";
    } else if (t < B11.bid_800) {
      bidStr = "MARKUS vs. HEINRICH";
      bidder = "$15 MRD  •  DUELL  •  $12 MRD";
    } else if (t < B11.bid_900) {
      bidStr = "$800.000.000";
      bidder = "MARKUS (#07)";
      accent = "#38b6ff";
    } else if (t < B11.bid_999) {
      bidStr = "$900.000.000";
      bidder = "HEINRICH (#14)";
      accent = "#ff9b3d";
    } else {
      bidStr = "$999.000.000";
      bidder = "MARKUS · NUR $1 MIO GEWINN!";
      accent = "#ff4d5a";
    }

    ctx.fillStyle = accent;
    ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
    ctx.fillText("AKTUELLES HÖCHSTGEBOT", W / 2, 134);

    ctx.fillStyle = "#ffffff";
    ctx.font = bidStr.length > 14 ? "900 72px 'Arial Black', Impact, sans-serif" : "900 102px 'Arial Black', Impact, sans-serif";
    ctx.fillText(bidStr, W / 2, 345);

    rrect(ctx, 84, 500, W - 168, 132, 22);
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = "900 42px 'Arial Black', Impact, sans-serif";
    ctx.fillText(bidder, W / 2, 568);
  } else if (t < B11.math_h_quit) {
    // ACT 3a: GAVEL 3..2.. -> $1.000.000.001 SHOCK!
    if (t < B11.bid_1b_plus_1) {
      ctx.fillStyle = "#ff4d5a";
      ctx.font = "900 48px 'Arial Black', Impact, sans-serif";
      ctx.fillText("ZUM ERSTEN… ZUM ZWEITEN…", W / 2, 140);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 104px 'Arial Black', Impact, sans-serif";
      ctx.fillText("$999.000.000", W / 2, 355);
      ctx.fillStyle = "#f2c94c";
      ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
      ctx.fillText("2. PLATZ: HEINRICH (-$900 MIO)", W / 2, 560);
    } else {
      ctx.fillStyle = "#ffd23f";
      ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
      ctx.fillText("⚡ NEUES GEBOT · HEINRICH (#14)", W / 2, 136);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 92px 'Arial Black', Impact, sans-serif";
      ctx.fillText("$1.000.000.001", W / 2, 345);
      rrect(ctx, 96, 495, W - 192, 134, 22);
      ctx.fillStyle = "#b91c1c";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ffd23f";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
      ctx.fillText("MEHR ALS DER PREIS SELBST?!", W / 2, 564);
    }
  } else if (t < B11.spiral_start) {
    // ACT 3b: PROGRESSIVE 2-COLUMN MATH PROOF BOARD (Left lights up first, Right pops in on win!)
    const isMarkus = t >= B11.math_m_trap;
    const hiRight =
      shot === "a3_math_h_win" ||
      shot === "a3_math_h_punch" ||
      shot === "a3_math_m_win";

    ctx.fillStyle = "#ffd23f";
    ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
    ctx.fillText(
      isMarkus ? "DIE FALLE FÜR MARKUS (#07)" : "WARUM HEINRICH RECHT HAT:",
      W / 2,
      104
    );

    // Left column: QUIT (MASSIVE LOSS ❌)
    ctx.save();
    ctx.globalAlpha = hiRight ? 0.42 : 1.0;
    rrect(ctx, 52, 170, 444, 520, 22);
    ctx.fillStyle = !hiRight ? "rgba(185,28,28,0.62)" : "rgba(185,28,28,0.18)";
    ctx.fill();
    ctx.lineWidth = !hiRight ? 9 : 3;
    ctx.strokeStyle = !hiRight ? "#ffffff" : "#ff4050";
    ctx.stroke();

    ctx.fillStyle = "#ff858f";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText("❌ AUFHÖREN", 274, 245);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("2. PLATZ = KEIN PREIS", 274, 330);
    ctx.fillStyle = "#ff3b4a";
    ctx.font = "900 72px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isMarkus ? "-$999 MIO" : "-$900 MIO", 274, 468);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("TOTALVERLUST", 274, 600);
    ctx.restore();

    // Right column: OVERBID (SMALLER LOSS ✅ — stays dimmed until right beat!)
    ctx.save();
    ctx.globalAlpha = hiRight ? 1.0 : 0.24;
    rrect(ctx, 528, 170, 444, 520, 22);
    ctx.fillStyle = hiRight ? "rgba(22,163,74,0.62)" : "rgba(22,163,74,0.12)";
    ctx.fill();
    ctx.lineWidth = hiRight ? 9 : 3;
    ctx.strokeStyle = hiRight ? "#ffffff" : "#4ade80";
    ctx.stroke();

    ctx.fillStyle = "#86efac";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isMarkus ? "✅ $1,1 MRD" : "✅ $1 MRD + $1", 750, 245);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText("1. PLATZ (+$1 MRD)", 750, 330);
    ctx.fillStyle = "#4ade80";
    ctx.font = "900 78px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isMarkus ? "-$100 MIO" : "-$1", 750, 468);
    ctx.fillStyle = "#bbf7d0";
    ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
    ctx.fillText(isMarkus ? "SPART $899 MIO!" : "SPART $899.999.999!", 750, 600);
    ctx.restore();
  } else if (t < B11.sold_slam) {
    // ACT 4a: EXACT WORD-SYNCED CRIMSON DEATH SPIRAL ($1.5B -> $3.0B -> $4.9B -> $5.0B)
    let curBid = "$1.500.000.000";
    let sub = "TODESSPIRALE · BEIDE IM MINUS!";
    if (t < B11.spiral_bids) {
      curBid = "$1.100.000.000";
    } else if (t < B11.spiral_3b) {
      curBid = "$1.500.000.000";
    } else if (t < B11.spiral_49b) {
      curBid = "$3.000.000.000";
      sub = "PANIK · KEINER KANN AUFHÖREN!";
    } else if (t < B11.bid_5b) {
      curBid = "$4.900.000.000";
      sub = "HEINRICH (#14) · AM LIMIT!";
    } else {
      curBid = "$5.000.000.000";
      sub = t >= B11.limit_hit ? "HEINRICH: LIMIT ERREICHT ❌" : "MARKUS (#07) · 5 MILLIARDEN!";
    }

    ctx.fillStyle = "#ff4858";
    ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
    ctx.fillText("🔴 LIVE-GEBOT · PANIK-SPIRALE", W / 2, 134);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 90px 'Arial Black', Impact, sans-serif";
    ctx.fillText(curBid, W / 2, 345);

    rrect(ctx, 76, 500, W - 152, 134, 22);
    ctx.fillStyle = "rgba(220,38,38,0.45)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ff6b78";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px 'Arial Black', Impact, sans-serif";
    ctx.fillText(sub, W / 2, 568);
  } else if (t < B11.stare_host) {
    // ACT 4b: VERKAUFT! & BRUTAL LOSS BILL
    ctx.fillStyle = "#ff3848";
    ctx.font = "900 58px 'Arial Black', Impact, sans-serif";
    ctx.fillText("🔨 VERKAUFT · $5,0 MRD", W / 2, 112);

    rrect(ctx, 56, 188, 440, 490, 22);
    ctx.fillStyle = "rgba(31,50,82,0.55)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#38b6ff";
    ctx.stroke();
    ctx.fillStyle = "#93c5fd";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText("1. PLATZ · MARKUS", 276, 266);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px 'Arial Black', Impact, sans-serif";
    ctx.fillText("ZAHLT $5 MRD", 276, 350);
    ctx.fillText("KRIEGT $1 MRD", 276, 396);
    ctx.fillStyle = "#ff4858";
    ctx.font = "900 72px 'Arial Black', Impact, sans-serif";
    ctx.fillText("-$4,0 MRD", 276, 540);

    rrect(ctx, 528, 188, 440, 490, 22);
    ctx.fillStyle = "rgba(94,26,36,0.55)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ff4858";
    ctx.stroke();
    ctx.fillStyle = "#fca5a5";
    ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
    ctx.fillText("2. PLATZ · HEINRICH", 748, 266);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px 'Arial Black', Impact, sans-serif";
    ctx.fillText("ZAHLT $4,9 MRD", 748, 350);
    ctx.fillText("KRIEGT $0", 748, 396);
    ctx.fillStyle = "#ff2e3d";
    ctx.font = "900 72px 'Arial Black', Impact, sans-serif";
    ctx.fillText("-$4,9 MRD", 748, 540);
  } else if (t < B11.profit_89) {
    // ACT 5a: SPIELGELD & $0 ACCOUNT REVEAL
    if (t < B11.stamp_prop) {
      ctx.fillStyle = "#e8b93e";
      ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
      ctx.fillText("VERANSTALTER · LUKAS (20)", W / 2, 180);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 74px 'Arial Black', Impact, sans-serif";
      ctx.fillText("ÖFFNET DEN KASTEN…", W / 2, 410);
    } else if (t < B11.host_zero) {
      ctx.fillStyle = "#ff3848";
      ctx.font = "900 120px 'Arial Black', Impact, sans-serif";
      ctx.fillText("SPIELGELD!", W / 2, 320);
      ctx.fillStyle = "#ffd23f";
      ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
      ctx.fillText("KEIN ECHTER CENT IM KASTEN", W / 2, 510);
    } else {
      // Sequential animated ledger reveal (rows pop in dynamically with narration!)
      const pLed = rangeProgress(t, [B11.host_deduct, mid(B11.host_deduct, B11.profit_89, 0.68)]);
      ctx.fillStyle = "#ffd23f";
      ctx.font = "900 44px 'Arial Black', Impact, sans-serif";
      ctx.fillText("KONTO HEUTE MORGEN: $0", W / 2, 132);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 48px 'Arial Black', Impact, sans-serif";
      if (pLed >= 0.05) ctx.fillText("+$5,0 MRD (MARKUS)", W / 2, 275);
      if (pLed >= 0.28) ctx.fillText("+$4,9 MRD (HEINRICH)", W / 2, 355);
      if (pLed >= 0.52) {
        ctx.fillStyle = "#ff7882";
        ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
        ctx.fillText("- $1,0 MRD PREIS", W / 2, 455);
      }
      if (pLed >= 0.76) {
        rrect(ctx, 140, 530, W - 280, 130, 22);
        ctx.fillStyle = "rgba(22, 163, 74, 0.35)";
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#4ade80";
        ctx.stroke();
        ctx.fillStyle = "#4ade80";
        ctx.font = "900 74px 'Arial Black', Impact, sans-serif";
        ctx.fillText("= +$8,9 MRD!", W / 2, 598);
      }
    }
  } else {
    // ACT 5b: GOLD JACKPOT +$8.900.000.000!
    ctx.fillStyle = "#ffd23f";
    ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
    ctx.fillText("🏆 REINGEWINN AUS $0", W / 2, 134);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 88px 'Arial Black', Impact, sans-serif";
    ctx.fillText("+$8.900.000.000", W / 2, 345);

    rrect(ctx, 100, 495, W - 200, 140, 24);
    ctx.fillStyle = "#d99b1e";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#fff8dc";
    ctx.stroke();

    ctx.fillStyle = "#140c02";
    ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
    ctx.fillText("IN 10 MIN · OHNE 1 CENT", W / 2, 566);
  }

  st.tex.needsUpdate = true;
}

/**
 * Overhead gold ribbon banner above the auction stage (1024x160).
 */
export function drawOverheadRibbon(st: ScreenTex, t: number) {
  const { ctx, canvas } = st;
  const W = canvas.width;
  const H = canvas.height;
  const isCrimson = t >= B11.spiral_start && t < B11.stare_host;

  ctx.fillStyle = isCrimson ? "#2b050a" : "#120c08";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = isCrimson ? "#ff3344" : "#e8b93e";
  ctx.fillRect(0, 0, W, 10);
  ctx.fillRect(0, H - 10, W, 10);

  let text = "AUKTION #03  •  $1.000.000.000  •  STARTGEBOT: $1";
  if (t >= B11.profit_89) {
    text = "🏆 GEWINN: +$8.900.000.000  •  EINSATZ: $0";
  } else if (t >= B11.sold_slam) {
    text = "🔨 VERKAUFT!  •  MARKUS -$4,0 MRD  •  HEINRICH -$4,9 MRD";
  } else if (t >= B11.spiral_start) {
    text = "🔴 TODESSPIRALE  •  2. PLATZ ZAHLT ALLES!";
  } else if (t >= B11.bid_1b_plus_1) {
    text = "⚡ $1.000.000.001  •  MATHE-FALLE AKTIV";
  } else if (t >= B11.two_rivals) {
    text = "MARKUS ($15 MRD)  vs.  HEINRICH ($12 MRD)";
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isCrimson ? "#ff8892" : "#ffd86b";
  ctx.font = "900 38px 'Arial Black', Impact, sans-serif";
  ctx.fillText(text, W / 2, H / 2 + 2);
  st.tex.needsUpdate = true;
}

/**
 * Heinrich's glowing desk credit-limit terminal (512x320) — flashes crimson KREDITLIMIT ERREICHT!
 */
export function drawCreditTerminal(st: ScreenTex, t: number) {
  const { ctx, canvas } = st;
  const W = canvas.width;
  const H = canvas.height;
  const inSpiral = t >= B11.spiral_start;
  const nearLimit = t >= B11.spiral_49b;
  const maxed = t >= B11.limit_hit + 0.6;
  const flash = maxed && Math.sin(t * 22) > 0;

  ctx.fillStyle = flash ? "#5c0912" : "#120c12";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = maxed ? "#ff3344" : nearLimit ? "#f59e0b" : "#e8b93e";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = maxed ? "#ff7a85" : "#ffd23f";
  ctx.font = "900 24px 'Arial Black', Impact, sans-serif";
  ctx.fillText("HEINRICH · VIP-KREDITLINIE", W / 2, 54, W - 64);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
  const mainTxt = !inSpiral
    ? "$5,0 MRD LIMIT"
    : maxed
    ? "$0 VERFÜGBAR"
    : nearLimit
    ? "$4,9 / $5,0 MRD"
    : "$5,0 MRD LIMIT";
  ctx.fillText(mainTxt, W / 2, 136, W - 64);

  // Status bar
  ctx.fillStyle = "#2b161b";
  ctx.fillRect(46, 192, W - 92, 32);
  ctx.fillStyle = !inSpiral
    ? "#22c55e"
    : maxed
    ? "#ff2233"
    : nearLimit
    ? "#f59e0b"
    : "#eab308";
  const barFrac = !inSpiral ? 1.0 : maxed ? 1.0 : nearLimit ? 0.96 : 0.65;
  ctx.fillRect(46, 192, (W - 92) * barFrac, 32);

  ctx.fillStyle = !inSpiral
    ? "#86efac"
    : maxed
    ? "#ffffff"
    : nearLimit
    ? "#fde68a"
    : "#fde68a";
  ctx.font = "900 26px 'Arial Black', Impact, sans-serif";
  const subTxt = !inSpiral
    ? "✓ VIP-BIETER #14 · AKTIV"
    : maxed
    ? "❌ KREDITLIMIT ERREICHT!"
    : nearLimit
    ? "⚠ NUR $0,1 MRD ÜBRIG"
    : "⚡ LIVE-GEBOTE AKTIV";
  ctx.fillText(subTxt, W / 2, 268, W - 64);

  st.tex.needsUpdate = true;
}

/**
 * Generates front ($100 emerald banknote) and back (giant crimson SPIELGELD stamp) textures
 * for the Act 5 macro 3D flipping bill reveal!
 */
export function makePropBillTextures(): {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  dispose: () => void;
} {
  // FRONT: Crisp stylized $100 banknote
  const f = makeScreenTex(1024, 480);
  {
    const { ctx } = f;
    const g = ctx.createLinearGradient(0, 0, 1024, 480);
    g.addColorStop(0, "#d7e6cf");
    g.addColorStop(0.5, "#eef5e8");
    g.addColorStop(1, "#c8dcbf");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 480);

    // Ornate banknote double border
    ctx.strokeStyle = "#1b4328";
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 984, 440);
    ctx.strokeStyle = "#3a6b48";
    ctx.lineWidth = 4;
    ctx.strokeRect(38, 38, 948, 404);

    // Center portrait oval
    ctx.fillStyle = "#c2d6b8";
    ctx.strokeStyle = "#1b4328";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(512, 240, 128, 152, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stylized "$100" emblem inside portrait
    ctx.fillStyle = "#1b4328";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 92px Georgia, serif";
    ctx.fillText("$100", 512, 244);

    // Corners
    ctx.font = "900 76px 'Arial Black', Impact, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("100", 62, 102);
    ctx.fillText("100", 62, 384);
    ctx.textAlign = "right";
    ctx.fillText("100", 962, 102);
    ctx.fillText("100", 962, 384);

    // Top banner
    ctx.textAlign = "center";
    ctx.font = "900 32px Georgia, serif";
    ctx.fillText("ONE HUNDRED DOLLARS", 512, 74);
    ctx.fillText("FEDERAL RESERVE NOTE", 512, 412);
    f.tex.needsUpdate = true;
  }

  // BACK: Same bill paper + HUGE BOLD CRIMSON DIAGONAL RUBBER STAMP "SPIELGELD"!
  const b = makeScreenTex(1024, 480);
  {
    const { ctx } = b;
    ctx.drawImage(f.canvas, 0, 0);
    ctx.fillStyle = "rgba(255, 248, 236, 0.35)";
    ctx.fillRect(0, 0, 1024, 480);

    ctx.save();
    ctx.translate(512, 240);
    ctx.rotate(-0.19);
    // Thick crimson stamp box
    ctx.fillStyle = "rgba(215, 22, 36, 0.14)";
    ctx.fillRect(-390, -108, 780, 216);
    ctx.strokeStyle = "#d91424";
    ctx.lineWidth = 18;
    ctx.strokeRect(-390, -108, 780, 216);
    ctx.lineWidth = 5;
    ctx.strokeRect(-368, -88, 736, 176);

    ctx.fillStyle = "#d91424";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 116px 'Arial Black', Impact, sans-serif";
    ctx.fillText("SPIELGELD", 0, -14);
    ctx.font = "900 34px 'Arial Black', Impact, sans-serif";
    ctx.fillText("KEIN ZAHLUNGSMITTEL · REQUISITE", 0, 62);
    ctx.restore();
    b.tex.needsUpdate = true;
  }

  return {
    front: f.tex,
    back: b.tex,
    dispose: () => {
      f.tex.dispose();
      b.tex.dispose();
    },
  };
}

/**
 * Generates an ivory-and-gold auction bidder paddle texture (#07, #14, etc.).
 */
export function makePaddleTexture(num: string, accent = "#d4a234"): THREE.CanvasTexture {
  const s = makeScreenTex(256, 256);
  const { ctx } = s;
  ctx.fillStyle = "#f9f3e3";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = "#17120e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 108px 'Arial Black', Impact, sans-serif";
  ctx.fillText(num, 128, 134);
  s.tex.needsUpdate = true;
  return s.tex;
}
