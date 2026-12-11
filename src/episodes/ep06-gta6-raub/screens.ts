import * as THREE from "three";
import timelineData from "../../../episodes/ep06-gta6-raub/voice/timeline.json";

export const EP06_LANG: "ru" | "de" = "ru";

export const B6 = timelineData as {
  hook_midnight: number;
  hook_police_gone: number;
  hook_catastrophe: number;
  details_pivot: number;
  spati_shutter: number;
  delivery_cancel: number;
  tram_stop: number;
  windows_neon: number;
  all_playing: number;
  except_you: number;
  genius_idea: number;
  plan_math: number;
  gear_up: number;
  ghost_streets: number;
  abandoned_cruiser: number;
  pry_backdoor: number;
  nothing_alarm: number;
  sticky_note: number;
  empty_showroom: number;
  empty_warehouse: number;
  sudden_gunfire: number;
  open_door: number;
  reveal_sofa: number;
  reveal_projector: number;
  cop_turn: number;
  cop_inspect: number;
  cop_line: number;
  turn_leave: number;
  guard_line: number;
  five_min_later: number;
  outside_irony: number;
  final_question: number;
  total_dur: number;
  total_frames: number;
};

/**
 * 58 original shots locked 1:1 to timeline.json beats (funnel pacing:
 * ~42 cpm in 0-10s hook -> ~35 cpm setup -> ~44 cpm 40-58s mid-anomaly -> ~26 cpm finale).
 */
export const S6 = {
  // === ACT 1: NEON COUNTDOWN HOOK & VANISHING CITY (0.00 - 28.55s) ===
  s01_rooftop_countdown: 0.0,
  s02_iso_police_stop: B6.hook_police_gone,             // 2.17s
  s03_cruiser_abandoned: B6.hook_police_gone + 1.55,    // 3.72s
  s04_ben_shock_street: B6.hook_catastrophe,            // 5.26s
  s05_ben_details_cu: B6.details_pivot,                 // 7.65s
  s06_spati_shutter: B6.spati_shutter,                  // 9.13s
  s07_spati_cardboard: B6.spati_shutter + 2.20,         // 11.33s
  s08_delivery_phone: B6.delivery_cancel,               // 13.52s
  s09_delivery_zero_km: B6.delivery_cancel + 2.40,      // 15.92s
  s10_tram_braking: B6.tram_stop,                       // 18.38s
  s11_tram_led_macro: B6.tram_stop + 2.10,              // 20.48s
  s12_aerial_pink_blocks: B6.windows_neon,              // 22.62s
  s13_windows_close_glow: B6.windows_neon + 2.00,       // 24.62s
  s14_ben_realize_cu: B6.all_playing,                   // 26.54s

  // === ACT 2: BROKEN CONSOLE, HEIST PLAN & GHOST CITY (28.55 - 50.04s) ===
  s15_loft_wide: B6.except_you,                         // 28.55s
  s16_console_smoke_macro: B6.except_you + 1.75,        // 30.30s
  s17_ben_idea_cu: B6.genius_idea,                      // 32.25s
  s18_ben_smirk_neon: B6.genius_idea + 1.35,            // 33.60s
  s19_plan_map_hud: B6.plan_math,                       // 34.94s
  s20_store_horizon_view: B6.plan_math + 2.55,          // 37.49s
  s21_gear_mask_snap: B6.gear_up,                       // 39.87s
  s22_gear_crowbar_snap: B6.gear_up + 1.45,             // 41.32s
  s23_ghost_street_wide: B6.ghost_streets,              // 42.92s
  s24_ghost_traffic_light: B6.ghost_streets + 1.35,     // 44.27s
  s25_cruiser_low_track: B6.abandoned_cruiser,          // 45.55s
  s26_coffee_steam_macro: B6.abandoned_cruiser + 2.25,  // 47.80s

  // === ACT 3: MID-ANOMALY — STICKY NOTE, EMPTY STORE & GUNFIRE (50.04 - 67.80s) ===
  s27_alley_ots_approach: B6.pry_backdoor,              // 50.04s
  s28_crowbar_pry_macro: B6.pry_backdoor + 1.45,        // 51.49s
  s29_ben_brace_siren: B6.pry_backdoor + 2.90,          // 52.94s
  s30_silence_cu: B6.nothing_alarm,                     // 54.26s
  s31_alarm_sticky_hud: B6.sticky_note,                 // 55.02s
  s32_ben_puzzled_mask: B6.sticky_note + 2.55,          // 57.57s
  s33_showroom_top60: B6.empty_showroom,                // 59.37s
  s34_empty_pedestal_tag: B6.empty_showroom + 1.55,     // 60.92s
  s35_warehouse_low_push: B6.empty_warehouse,           // 62.28s
  s36_corridor_pink_crack: B6.sudden_gunfire,           // 63.92s
  s37_ben_gunfire_shock: B6.sudden_gunfire + 2.00,      // 65.92s

  // === ACT 4: BACKROOM TWIST & 0.95s SILENCE DROP (67.80 - 86.14s) ===
  s38_door_handle_macro: B6.open_door,                  // 67.80s
  s39_bright_room_ots: B6.open_door + 1.25,             // 69.05s
  s40_sofa_wide_cast: B6.reveal_sofa,                   // 70.18s
  s41_cops_uniform_mid: B6.reveal_sofa + 2.15,          // 72.33s
  s42_projector_hero: B6.reveal_projector,              // 74.39s
  // 0.95s dramatic silence drop across s43..s46!
  s43_cop_turn_cu: B6.cop_turn,                         // 76.92s
  s44_ben_mask_rev_cu: B6.cop_inspect,                  // 79.63s
  s45_crowbar_awkward_cu: B6.cop_inspect + 1.45,        // 81.08s
  s46_cop_deadpan_line: B6.cop_line,                    // 82.58s

  // === ACT 5: CONTROLLER TOSS, CO-OP PAYOFF & VIRAL COMMENT HOOK (86.14 - 107.90s) ===
  s47_ben_turn_leave: B6.turn_leave,                    // 86.14s
  s48_guard_toss_action: B6.turn_leave + 1.85,          // 87.99s
  s49_guard_invite_cu: B6.guard_line,                   // 89.96s
  s50_lobby_join_hud: B6.guard_line + 1.85,             // 91.81s
  s51_sofa_coop_joy: B6.five_min_later,                 // 93.62s
  s52_projector_store_heist: B6.five_min_later + 2.15,  // 95.77s
  s53_exterior_open_door: B6.outside_irony,             // 97.83s
  s54_manager_clueless_cu: B6.outside_irony + 2.45,     // 100.28s
  s55_final_choice_card: B6.final_question,             // 102.28s
  end: B6.total_dur,                                    // 107.90s
};

export const ACT_RANGES = {
  act1: [0, Math.ceil(S6.s15_loft_wide * 30)] as [number, number],
  act2: [Math.floor(S6.s15_loft_wide * 30), Math.ceil(S6.s27_alley_ots_approach * 30)] as [number, number],
  act3: [Math.floor(S6.s27_alley_ots_approach * 30), Math.ceil(S6.s38_door_handle_macro * 30)] as [number, number],
  act4: [Math.floor(S6.s38_door_handle_macro * 30), Math.ceil(S6.s47_ben_turn_leave * 30)] as [number, number],
  act5: [Math.floor(S6.s47_ben_turn_leave * 30), B6.total_frames] as [number, number],
};

function makeCanvasTex(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

export type Ep06Screens = {
  rooftop: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  spatiSign: THREE.CanvasTexture;
  spatiCardboard: THREE.CanvasTexture;
  tramLed: THREE.CanvasTexture;
  techArenaSign: THREE.CanvasTexture;
  personalDoorSign: THREE.CanvasTexture;
  policeDecal: THREE.CanvasTexture;
  projector: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  consoleLed: THREE.CanvasTexture;
  alarmSticky: THREE.CanvasTexture;
};

export function createEp06Screens(): Ep06Screens {
  const ru = EP06_LANG === "ru";

  // 1. Dynamic Rooftop Neon Countdown Billboard
  const rooftop = makeCanvasTex(1024, 512);
  updateRooftopBillboard(rooftop, 0);

  // 2. Späti / 24/7 Neon Sign
  const sp = makeCanvasTex(512, 160);
  sp.ctx.fillStyle = "#0e1929";
  sp.ctx.fillRect(0, 0, 512, 160);
  sp.ctx.strokeStyle = "#38f5d0";
  sp.ctx.lineWidth = 10;
  sp.ctx.strokeRect(10, 10, 492, 140);
  sp.ctx.fillStyle = "#5efce0";
  sp.ctx.font = "900 66px -apple-system, BlinkMacSystemFont, sans-serif";
  sp.ctx.textAlign = "center";
  sp.ctx.textBaseline = "middle";
  sp.ctx.fillText(ru ? "МАРКЕТ 24/7" : "SPÄTI 24/7", 256, 84);
  sp.tex.needsUpdate = true;

  // 3. Cardboard Hand-Written Sign taped on shutter
  const cb = makeCanvasTex(512, 320);
  cb.ctx.fillStyle = "#c99b63";
  cb.ctx.fillRect(0, 0, 512, 320);
  cb.ctx.strokeStyle = "#5c3d1e";
  cb.ctx.lineWidth = 10;
  cb.ctx.strokeRect(8, 8, 496, 304);
  // Duct tape strips at corners
  cb.ctx.fillStyle = "rgba(225,230,238,0.82)";
  cb.ctx.fillRect(-10, 16, 110, 32);
  cb.ctx.fillRect(412, 16, 110, 32);
  cb.ctx.fillStyle = "#1a1414";
  cb.ctx.font = "900 54px -apple-system, sans-serif";
  cb.ctx.textAlign = "center";
  cb.ctx.fillText(ru ? "ИЗВИНИТЕ," : "SORRY,", 256, 118);
  cb.ctx.fillStyle = "#b81d62";
  cb.ctx.font = "900 84px -apple-system, sans-serif";
  cb.ctx.fillText("GTA VI!", 256, 224);
  cb.tex.needsUpdate = true;

  // 4. Tram Orange Dot-Matrix LED
  const tr = makeCanvasTex(768, 192);
  tr.ctx.fillStyle = "#110d0a";
  tr.ctx.fillRect(0, 0, 768, 192);
  tr.ctx.strokeStyle = "#3a2614";
  tr.ctx.lineWidth = 8;
  tr.ctx.strokeRect(6, 6, 756, 180);
  tr.ctx.fillStyle = "#ff9d1c";
  tr.ctx.font = "900 76px monospace";
  tr.ctx.textAlign = "center";
  tr.ctx.textBaseline = "middle";
  tr.ctx.fillText(ru ? "УШЁЛ ИГРАТЬ!" : "BIN ZOCKEN!", 384, 98);
  tr.tex.needsUpdate = true;

  // 5. TECH-ARENA Storefront Sign
  const ta = makeCanvasTex(1024, 220);
  ta.ctx.fillStyle = "#0b152b";
  ta.ctx.fillRect(0, 0, 1024, 220);
  ta.ctx.strokeStyle = "#38d9ff";
  ta.ctx.lineWidth = 10;
  ta.ctx.strokeRect(10, 10, 1004, 200);
  ta.ctx.fillStyle = "#62ebff";
  ta.ctx.font = "900 104px -apple-system, sans-serif";
  ta.ctx.textAlign = "center";
  ta.ctx.textBaseline = "middle";
  ta.ctx.fillText(ru ? "ТЕХ-АРЕНА" : "TECH-ARENA", 512, 114);
  ta.tex.needsUpdate = true;

  // 6. Staff Steel Door Sign ("ПЕРСОНАЛ" / "PERSONAL")
  const pd = makeCanvasTex(512, 160);
  pd.ctx.fillStyle = "#202736";
  pd.ctx.fillRect(0, 0, 512, 160);
  pd.ctx.strokeStyle = "#e8ecf4";
  pd.ctx.lineWidth = 8;
  pd.ctx.strokeRect(10, 10, 492, 140);
  pd.ctx.fillStyle = "#f4f7fc";
  pd.ctx.font = "900 66px -apple-system, sans-serif";
  pd.ctx.textAlign = "center";
  pd.ctx.textBaseline = "middle";
  pd.ctx.fillText(ru ? "ПЕРСОНАЛ" : "PERSONAL", 256, 84);
  pd.tex.needsUpdate = true;

  // 7. Police Cruiser Side Decal
  const pol = makeCanvasTex(512, 128);
  pol.ctx.fillStyle = "#16468c";
  pol.ctx.fillRect(0, 0, 512, 128);
  pol.ctx.fillStyle = "#f4f8ff";
  pol.ctx.font = "900 72px -apple-system, sans-serif";
  pol.ctx.textAlign = "center";
  pol.ctx.textBaseline = "middle";
  pol.ctx.fillText(ru ? "ПОЛИЦИЯ" : "POLIZEI", 256, 68);
  pol.tex.needsUpdate = true;

  // 8. Dynamic Backroom 100" Projector Screen
  const projector = makeCanvasTex(1024, 576);
  updateProjectorScreen(projector, "bank_3_4", 0);

  // 9. Broken Console Red Status Screen
  const cl = makeCanvasTex(512, 256);
  cl.ctx.fillStyle = "#1a0a10";
  cl.ctx.fillRect(0, 0, 512, 256);
  cl.ctx.strokeStyle = "#ff2b4a";
  cl.ctx.lineWidth = 10;
  cl.ctx.strokeRect(10, 10, 492, 236);
  cl.ctx.fillStyle = "#ff425e";
  cl.ctx.font = "900 62px monospace";
  cl.ctx.textAlign = "center";
  cl.ctx.fillText(ru ? "ОШИБКА 404" : "DEFEKT", 256, 104);
  cl.ctx.fillStyle = "#ffd6de";
  cl.ctx.font = "700 40px monospace";
  cl.ctx.fillText("0 FPS · OVERHEAT", 256, 184);
  cl.tex.needsUpdate = true;

  // 10. In-World Alarm Panel Sticky Note
  const as = makeCanvasTex(384, 384);
  as.ctx.fillStyle = "#ffe55c";
  as.ctx.fillRect(0, 0, 384, 384);
  as.ctx.fillStyle = "#f2cf35";
  as.ctx.fillRect(0, 0, 384, 52);
  as.ctx.fillStyle = "#1e1a14";
  as.ctx.font = "900 44px -apple-system, sans-serif";
  as.ctx.textAlign = "center";
  as.ctx.fillText(ru ? "СИГНАЛКА" : "ALARM AUS", 192, 148);
  as.ctx.fillStyle = "#c91c2b";
  as.ctx.font = "900 52px -apple-system, sans-serif";
  as.ctx.fillText(ru ? "ВЫКЛ!" : "NICHT", 192, 224);
  as.ctx.fillStyle = "#1e1a14";
  as.ctx.font = "800 40px -apple-system, sans-serif";
  as.ctx.fillText(ru ? "НЕ МЕШАТЬ" : "STÖREN!", 192, 298);
  as.tex.needsUpdate = true;

  return {
    rooftop,
    spatiSign: sp.tex,
    spatiCardboard: cb.tex,
    tramLed: tr.tex,
    techArenaSign: ta.tex,
    personalDoorSign: pd.tex,
    policeDecal: pol.tex,
    projector,
    consoleLed: cl.tex,
    alarmSticky: as.tex,
  };
}

export function updateRooftopBillboard(
  target: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture },
  t: number
) {
  const { ctx } = target;
  const ru = EP06_LANG === "ru";
  const launched = t >= 1.05;

  // Vice-City twilight gradient backdrop
  const g = ctx.createLinearGradient(0, 0, 1024, 512);
  if (launched) {
    g.addColorStop(0, "#3b0a5e");
    g.addColorStop(0.5, "#9c196e");
    g.addColorStop(1, "#ff6b4a");
  } else {
    g.addColorStop(0, "#120c29");
    g.addColorStop(1, "#2a1245");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Palm silhouette accents on left/right corners
  ctx.fillStyle = "rgba(18, 8, 32, 0.55)";
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.lineTo(140, 390);
  ctx.lineTo(260, 512);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1024, 512);
  ctx.lineTo(860, 375);
  ctx.lineTo(740, 512);
  ctx.closePath();
  ctx.fill();

  // Outer glowing neon border
  ctx.strokeStyle = launched ? "#4ff6ff" : "#ff4fd8";
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, 992, 480);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (!launched) {
    const secsLeft = t < 0.52 ? "00:00:02" : "00:00:01";
    ctx.fillStyle = "#ffb8f0";
    ctx.font = "800 54px -apple-system, sans-serif";
    ctx.fillText("GTA VI LAUNCH", 512, 130);
    ctx.fillStyle = "#5ef8ff";
    ctx.font = "900 168px monospace";
    ctx.fillText(secsLeft, 512, 305);
  } else {
    // Explosive GTA VI LIVE! card
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 182px -apple-system, sans-serif";
    ctx.fillText("GTA VI", 512, 195);
    ctx.fillStyle = "#4ff6ff";
    ctx.font = "900 76px -apple-system, sans-serif";
    ctx.fillText(ru ? "00:00 · ВЫШЛА!" : "00:00 · JETZT LIVE!", 512, 365);
  }
  target.tex.needsUpdate = true;
}

export function updateProjectorScreen(
  target: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture },
  mode: "bank_3_4" | "joined_4_4" | "store_heist",
  t: number
) {
  const { ctx } = target;
  const ru = EP06_LANG === "ru";

  // Vibrant Vice-City game viewport
  const g = ctx.createLinearGradient(0, 0, 0, 576);
  g.addColorStop(0, "#24114a");
  g.addColorStop(0.55, "#75227a");
  g.addColorStop(1, "#ff7a59");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 576);

  // Stylized palm skyline & city road inside the game screen
  ctx.fillStyle = "#19132e";
  ctx.fillRect(0, 340, 1024, 236);
  // Stylized building facade in game
  const bldCol = mode === "store_heist" ? "#1e3a6e" : "#d9cbb8";
  ctx.fillStyle = bldCol;
  ctx.fillRect(220, 150, 584, 220);
  ctx.fillStyle = mode === "store_heist" ? "#38e8ff" : "#3a3548";
  ctx.fillRect(280, 210, 464, 150);

  // Header mission banner
  ctx.fillStyle = "rgba(10, 14, 28, 0.88)";
  ctx.fillRect(40, 28, 944, 96);
  ctx.strokeStyle = "#4ff6ff";
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 28, 944, 96);

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#4ff6ff";
  ctx.font = "900 44px -apple-system, sans-serif";
  const title =
    mode === "store_heist"
      ? ru
        ? "МИССИЯ: ОГРАБЛЕНИЕ МАГАЗИНА"
        : "MISSION: TECHNIKLADEN-RAUB"
      : ru
        ? "МИССИЯ: ОГРАБЛЕНИЕ БАНКА"
        : "MISSION: BANKÜBERFALL";
  ctx.fillText(title, 72, 78);

  // Wanted stars top right (blinking 4 stars!)
  const blink = Math.sin(t * 14) > 0;
  ctx.textAlign = "right";
  ctx.fillStyle = blink ? "#ffe047" : "#ff4d6d";
  ctx.font = "900 46px sans-serif";
  ctx.fillText("★★★★☆", 956, 78);

  // Bottom player lobby bar
  ctx.fillStyle = "rgba(10, 14, 28, 0.90)";
  ctx.fillRect(140, 420, 744, 118);
  ctx.strokeStyle = mode === "bank_3_4" ? "#ff5c7a" : "#42f59b";
  ctx.lineWidth = 6;
  ctx.strokeRect(140, 420, 744, 118);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px -apple-system, sans-serif";
  if (mode === "bank_3_4") {
    ctx.fillStyle = "#ff7893";
    ctx.fillText(ru ? "КОМАНДА 3/4 · НУЖЕН ВОДИТЕЛЬ" : "TEAM 3/4 · FAHRER GESUCHT", 512, 480);
  } else {
    ctx.fillStyle = "#42f59b";
    ctx.fillText(
      ru ? "КОМАНДА 4/4 · «ВЗЛОМЩИК» В ИГРЕ ✓" : "TEAM 4/4 · „EINBRECHER“ BEREIT ✓",
      512,
      480
    );
  }

  // Animated getaway car silhouettes streaking across bottom road
  const carX = ((t * 260) % 1140) - 80;
  ctx.fillStyle = "#ff3b9a";
  ctx.fillRect(carX, 344, 110, 38);
  ctx.fillStyle = "#4ff6ff";
  ctx.fillRect(carX + 18, 326, 62, 22);

  target.tex.needsUpdate = true;
}
