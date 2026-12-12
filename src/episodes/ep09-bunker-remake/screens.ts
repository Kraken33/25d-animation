import * as THREE from "three";
import timelineData from "../../../episodes/ep09-bunker-remake/voice/timeline.json";
import { drawDigitRollCanvas } from "../../engine/CamOverlays";

export const B9 = timelineData as {
  hook_50_51: number;
  door_last_sec: number;
  alarm_red: number;
  all_stare: number;
  show_pass: number;
  commander_order: number;
  control_window: number;
  guards_scan: number;
  scan_50_valid: number;
  timer_5min: number;
  propose_count: number;
  manual_count: number;
  realize_50: number;
  stubborn_51: number;
  cmd_terminal: number;
  access_denied: number;
  timer_2min: number;
  crowd_yell: number;
  guards_drag: number;
  glass_cold: number;
  oxygen_10: number;
  fist_bang: number;
  outer_hiss: number;
  silence_drop_start: number;
  silence_drop_end: number;
  nothing_happens: number;
  open_eyes_sky: number;
  normal_street: number;
  dark_window_lab: number;
  sci_note: number;
  red_button: number;
  bunker_loop: number;
  screen_49_50: number;
  final_question: number;
  total_dur: number;
  total_frames: number;
};

/**
 * Exact 57-shot retention-funnel editorial table for Ep09BunkerRemake (~105.92s):
 *   - Act 1 (0.00-9.80s):   7 shots (~42.9 cuts/min — instant 0-3s hook!)
 *   - Act 2 (9.80-32.74s): 13 shots (~34.0 cuts/min — escalation + Chekhov window)
 *   - Act 3 (32.74-49.38s): 12 shots (~43.3 cuts/min — mid-anomaly re-acceleration!)
 *   - Act 4 (49.38-75.18s): 14 shots (~32.5 cuts/min — panic, airlock & 1.05s silence drop)
 *   - Act 5 (75.18-105.92s): 11 shots (~21.5 cuts/min — twist deceleration + 2.05s tail)
 */
const mid = (a: number, b: number, p = 0.5) => Number((a + (b - a) * p).toFixed(3));

export const S9 = {
  // === ACT 1 (0.00 .. B9.all_stare · 7 shots) ===
  a1_hook_board: [0.0, mid(0.0, B9.door_last_sec, 0.62)] as const,
  a1_hook_hero: [mid(0.0, B9.door_last_sec, 0.62), B9.door_last_sec] as const,
  a1_corridor_run: [B9.door_last_sec, mid(B9.door_last_sec, B9.alarm_red, 0.52)] as const,
  a1_door_slam: [mid(B9.door_last_sec, B9.alarm_red, 0.52), mid(B9.door_last_sec, B9.alarm_red, 0.78)] as const,
  a1_hall_wide: [mid(B9.door_last_sec, B9.alarm_red, 0.78), B9.alarm_red] as const,
  a1_alarm_flip: [B9.alarm_red, mid(B9.alarm_red, B9.all_stare, 0.52)] as const,
  a1_hero_dread: [mid(B9.alarm_red, B9.all_stare, 0.52), B9.all_stare] as const,

  // === ACT 2 (B9.all_stare .. B9.propose_count · 13 shots) ===
  a2_crowd_turn: [B9.all_stare, mid(B9.all_stare, B9.show_pass, 0.52)] as const,
  a2_hero_cornered: [mid(B9.all_stare, B9.show_pass, 0.52), B9.show_pass] as const,
  a2_raise_pass: [B9.show_pass, mid(B9.show_pass, B9.commander_order, 0.36)] as const,
  a2_pass_macro: [mid(B9.show_pass, B9.commander_order, 0.36), mid(B9.show_pass, B9.commander_order, 0.62)] as const,
  a2_crowd_whisper: [mid(B9.show_pass, B9.commander_order, 0.62), B9.commander_order] as const,
  a2_commander_lock: [B9.commander_order, mid(B9.commander_order, B9.control_window, 0.58)] as const,
  a2_door_lock_hud: [mid(B9.commander_order, B9.control_window, 0.58), B9.control_window] as const,
  a2_chekhov_window: [B9.control_window, B9.guards_scan] as const,
  a2_guards_march: [B9.guards_scan, mid(B9.guards_scan, B9.scan_50_valid, 0.60)] as const,
  a2_scan_wrist_macro: [mid(B9.guards_scan, B9.scan_50_valid, 0.60), B9.scan_50_valid] as const,
  a2_scan_board_50: [B9.scan_50_valid, mid(B9.scan_50_valid, B9.timer_5min, 0.50)] as const,
  a2_baffled_react: [mid(B9.scan_50_valid, B9.timer_5min, 0.50), B9.timer_5min] as const,
  a2_timer_5min: [B9.timer_5min, B9.propose_count] as const,

  // === ACT 3 (B9.propose_count .. B9.timer_2min · 11 shots — Mid-Anomaly Fast Cut Zone!) ===
  a3_hero_shout: [B9.propose_count, B9.manual_count] as const,
  a3_count_1: [B9.manual_count, mid(B9.manual_count, B9.realize_50, 0.48)] as const,
  a3_count_2: [mid(B9.manual_count, B9.realize_50, 0.48), B9.realize_50] as const,
  a3_hero_freeze: [B9.realize_50, mid(B9.realize_50, B9.stubborn_51, 0.48)] as const,
  a3_count_proof_50: [mid(B9.realize_50, B9.stubborn_51, 0.48), B9.stubborn_51] as const,
  a3_monitor_51_punch: [B9.stubborn_51, mid(B9.stubborn_51, B9.cmd_terminal, 0.58)] as const,
  a3_window_glint: [mid(B9.stubborn_51, B9.cmd_terminal, 0.58), B9.cmd_terminal] as const,
  a3_cmd_rush: [B9.cmd_terminal, mid(B9.cmd_terminal, B9.access_denied, 0.48)] as const,
  a3_terminal_type: [mid(B9.cmd_terminal, B9.access_denied, 0.48), B9.access_denied] as const,
  a3_access_denied: [B9.access_denied, mid(B9.access_denied, B9.timer_2min, 0.56)] as const,
  a3_cmd_shock: [mid(B9.access_denied, B9.timer_2min, 0.56), B9.timer_2min] as const,

  // === ACT 4 (B9.timer_2min .. B9.silence_drop_end · 14 shots — Crisis, Airlock & 1.05s Silence Drop!) ===
  a4_timer_2min: [B9.timer_2min, mid(B9.timer_2min, B9.crowd_yell, 0.46)] as const,
  a4_crowd_panic: [mid(B9.timer_2min, B9.crowd_yell, 0.46), B9.crowd_yell] as const,
  a4_accuser_yell: [B9.crowd_yell, mid(B9.crowd_yell, B9.guards_drag, 0.55)] as const,
  a4_hero_plead: [mid(B9.crowd_yell, B9.guards_drag, 0.55), B9.guards_drag] as const,
  a4_guards_grab: [B9.guards_drag, mid(B9.guards_drag, B9.glass_cold, 0.54)] as const,
  a4_airlock_slam: [mid(B9.guards_drag, B9.glass_cold, 0.54), B9.glass_cold] as const,
  a4_cold_crowd_glass: [B9.glass_cold, mid(B9.glass_cold, B9.oxygen_10, 0.55)] as const,
  a4_hero_trapped: [mid(B9.glass_cold, B9.oxygen_10, 0.55), B9.oxygen_10] as const,
  a4_oxygen_hud: [B9.oxygen_10, B9.fist_bang] as const,
  a4_hero_bang_glass: [B9.fist_bang, mid(B9.fist_bang, B9.outer_hiss, 0.45)] as const,
  a4_count_543: [mid(B9.fist_bang, B9.outer_hiss, 0.45), B9.outer_hiss] as const,
  a4_outer_door_open: [B9.outer_hiss, mid(B9.outer_hiss, B9.silence_drop_start, 0.56)] as const,
  a4_eyes_shut: [mid(B9.outer_hiss, B9.silence_drop_start, 0.56), B9.silence_drop_start] as const,
  a4_silence_hold: [B9.silence_drop_start, B9.silence_drop_end] as const,

  // === ACT 5 (B9.nothing_happens .. B9.total_dur · 11 shots — Paradigm Shift, Lab & 49/50 Loop Tail!) ===
  a5_eyes_open: [B9.nothing_happens, B9.open_eyes_sky] as const,
  a5_sky_reveal: [B9.open_eyes_sky, B9.normal_street] as const,
  a5_street_wide: [B9.normal_street, mid(B9.normal_street, B9.dark_window_lab, 0.62)] as const,
  a5_hero_looks_up: [mid(B9.normal_street, B9.dark_window_lab, 0.62), B9.dark_window_lab] as const,
  a5_lab_reveal: [B9.dark_window_lab, B9.sci_note] as const,
  a5_clipboard_macro: [B9.sci_note, B9.red_button] as const,
  a5_red_button_press: [B9.red_button, B9.bunker_loop] as const,
  a5_bunker_return: [B9.bunker_loop, B9.screen_49_50] as const,
  a5_screen_49: [B9.screen_49_50, mid(B9.screen_49_50, B9.final_question, 0.56)] as const,
  a5_screen_50: [mid(B9.screen_49_50, B9.final_question, 0.56), B9.final_question] as const,
  a5_loop_tail: [B9.final_question, B9.total_dur + 0.2] as const,
} as const;

export function inSpan(t: number, span: readonly [number, number]): boolean {
  return t >= span[0] && t < span[1];
}

/** Macro / lower-frame prop shots where subtitles MUST shift to top (`SAFE_ZONES.combined`) */
export const SUB_TOP_SPANS: readonly (readonly [number, number])[] = [
  S9.a1_corridor_run,
  S9.a1_door_slam,
  S9.a2_pass_macro,
  S9.a2_scan_wrist_macro,
  S9.a3_monitor_51_punch,
  S9.a3_window_glint,
  S9.a3_terminal_type,
  S9.a3_access_denied,
  S9.a4_oxygen_hud,
  S9.a4_count_543,
  S9.a5_clipboard_macro,
  S9.a5_red_button_press,
  S9.a5_screen_49,
  S9.a5_screen_50,
];

export function isSubTop(t: number): boolean {
  return SUB_TOP_SPANS.some((sp) => inSpan(t, sp));
}

export type Ep09Screens = {
  mainBoard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  scanBoard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  terminal: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  oxygenBoard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  clipboard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  passCard: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  doorSign: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  windowPlaque: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  labMonitor: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  dispose: () => void;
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

function drawScanlines(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.08) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
}

export function createEp09Screens(): Ep09Screens {
  const mainBoard = makeCanvasTex(1024, 512);
  const scanBoard = makeCanvasTex(768, 512);
  const terminal = makeCanvasTex(768, 512);
  const oxygenBoard = makeCanvasTex(768, 384);
  const clipboard = makeCanvasTex(512, 680);
  const passCard = makeCanvasTex(512, 320);
  const doorSign = makeCanvasTex(768, 192);
  const windowPlaque = makeCanvasTex(768, 128);
  const labMonitor = makeCanvasTex(768, 448);

  // Static signs painted once cleanly
  paintDoorSign(doorSign.ctx, 768, 192);
  doorSign.tex.needsUpdate = true;

  paintWindowPlaque(windowPlaque.ctx, 768, 128);
  windowPlaque.tex.needsUpdate = true;

  paintPassCard(passCard.ctx, 512, 320);
  passCard.tex.needsUpdate = true;

  return {
    mainBoard,
    scanBoard,
    terminal,
    oxygenBoard,
    clipboard,
    passCard,
    doorSign,
    windowPlaque,
    labMonitor,
    dispose: () => {
      mainBoard.tex.dispose();
      scanBoard.tex.dispose();
      terminal.tex.dispose();
      oxygenBoard.tex.dispose();
      clipboard.tex.dispose();
      passCard.tex.dispose();
      doorSign.tex.dispose();
      windowPlaque.tex.dispose();
      labMonitor.tex.dispose();
    },
  };
}

function paintDoorSign(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#161b26";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#d99830";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = "#f2c14e";
  ctx.font = "900 84px -apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BUNKER 07", w / 2, h / 2 + 4);
}

function paintWindowPlaque(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#121722";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#394863";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = "#9ab2d4";
  ctx.font = "800 44px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SEKTOR 51 · LEITSTELLE", w / 2, h / 2 + 2);
}

function paintPassCard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f3f6fa";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#18334e";
  ctx.fillRect(0, 0, w, 74);
  ctx.fillStyle = "#3ef5a3";
  ctx.fillRect(0, 74, w, 12);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("BUNKER 07 · AUSWEIS", 24, 48);

  // Badge number & subtle Chekhov S-51 stamp
  ctx.fillStyle = "#162030";
  ctx.font = "900 88px -apple-system, sans-serif";
  ctx.fillText("#50", 28, 190);
  ctx.fillStyle = "#169c65";
  ctx.font = "900 38px -apple-system, sans-serif";
  ctx.fillText("GÜLTIG ✓", 28, 252);

  ctx.fillStyle = "#5c6c82";
  ctx.font = "700 22px monospace";
  ctx.fillText("CODE: S-51 · PROBAND", 28, 294);

  // Stylized silhouette portrait box on right
  ctx.fillStyle = "#dce5f0";
  ctx.fillRect(w - 165, 110, 132, 165);
  ctx.strokeStyle = "#1b283b";
  ctx.lineWidth = 4;
  ctx.strokeRect(w - 165, 110, 132, 165);
  ctx.fillStyle = "#d89226";
  ctx.fillRect(w - 145, 200, 92, 75);
  ctx.fillStyle = "#f6cfb0";
  ctx.fillRect(w - 126, 134, 54, 62);
  ctx.fillStyle = "#3a2419";
  ctx.fillRect(w - 130, 124, 62, 24);
}

/** Giant overhead bunker LED display — supports rolling odometer 50->51 and 50->49! */
export function paintMainBoard(
  s: Ep09Screens["mainBoard"],
  opts: {
    mode: "hook_50_51" | "normal_50" | "alarm_51" | "loop_49_50";
    t: number;
    rollP?: number;
    timerText?: string;
    highlight50?: boolean;
  }
) {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  const pulse = 0.5 + 0.5 * Math.sin(opts.t * 10.0);

  const isRed = opts.mode !== "normal_50";
  ctx.fillStyle = isRed ? "#16070a" : "#07151c";
  ctx.fillRect(0, 0, w, h);

  // Outer glowing border
  ctx.strokeStyle = isRed
    ? `rgba(255, 58, 58, ${0.72 + 0.28 * pulse})`
    : "#38e8a8";
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Header strip
  ctx.fillStyle = isRed ? "#7c1118" : "#0f3b40";
  ctx.fillRect(22, 22, w - 44, 76);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (opts.mode === "normal_50") {
    ctx.fillText("SYSTEM „ARCHE“ · BUNKER 07", w / 2, 60);
    ctx.fillStyle = "#4ff5b5";
    ctx.font = "900 170px -apple-system, sans-serif";
    ctx.fillText("50 / 50", w / 2, 255);
    ctx.fillStyle = "#c9f7e7";
    ctx.font = "800 50px -apple-system, sans-serif";
    ctx.fillText("PLÄTZE · ALLE BELEGT", w / 2, 412);
  } else if (opts.mode === "hook_50_51") {
    const p = Math.max(0, Math.min(1, opts.rollP ?? 0));
    ctx.fillText(p > 0.35 ? "⚠ ACHTUNG · ÜBERZÄHLIGER ⚠" : "SYSTEM „ARCHE“ · KAPAZITÄT", w / 2, 60);

    // Left column: PLÄTZE 50
    ctx.fillStyle = "#9ab2c9";
    ctx.font = "800 40px -apple-system, sans-serif";
    ctx.fillText("PLÄTZE", w * 0.27, 158);
    ctx.fillStyle = "#4ff5b5";
    ctx.font = "900 185px -apple-system, sans-serif";
    ctx.fillText("50", w * 0.27, 305);

    // Divider
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(w / 2 - 3, 125, 6, 330);

    // Right column: MENSCHEN rolling 50 -> 51!
    ctx.fillStyle = "#ff9ea6";
    ctx.font = "800 40px -apple-system, sans-serif";
    ctx.fillText("PERSONEN", w * 0.73, 158);
    drawDigitRollCanvas(
      ctx,
      "50",
      "51",
      p,
      w * 0.73,
      305,
      185,
      p > 0.35 ? "#ff3b47" : "#4ff5b5",
      "-apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif"
    );

    ctx.fillStyle = p > 0.35 ? "#ffccd0" : "#b8e6d8";
    ctx.font = "800 36px -apple-system, sans-serif";
    ctx.fillText(p > 0.35 ? "1 PERSON ZU VIEL ERKANNT" : "ALLE PLÄTZE BELEGT", w / 2, 452);
  } else if (opts.mode === "alarm_51") {
    ctx.fillText("⚠ ACHTUNG · ALARM ⚠", w / 2, 60);
    ctx.fillStyle = "#ff3b47";
    ctx.font = "900 182px -apple-system, sans-serif";
    ctx.fillText("51", w * 0.28, 256);
    ctx.fillStyle = "#ffd3d7";
    ctx.font = "800 40px -apple-system, sans-serif";
    ctx.fillText("PERSONEN", w * 0.28, 376);
    ctx.fillStyle = "#95a7be";
    ctx.font = "800 34px -apple-system, sans-serif";
    ctx.fillText("PLÄTZE: 50", w * 0.28, 434);

    // Right: countdown timer box
    ctx.fillStyle = "#2b090e";
    ctx.fillRect(w * 0.52, 134, w * 0.43, 210);
    ctx.strokeStyle = "#ff454f";
    ctx.lineWidth = 6;
    ctx.strokeRect(w * 0.52, 134, w * 0.43, 210);
    ctx.fillStyle = "#ffea70";
    ctx.font = "900 112px monospace";
    ctx.fillText(opts.timerText ?? "10:00", w * 0.735, 242);
    ctx.fillStyle = "#ff9fa6";
    ctx.font = "800 32px -apple-system, sans-serif";
    ctx.fillText("BIS ZUM RAUSWURF", w * 0.735, 405);
  } else {
    // loop_49_50 — Final Twist!
    const p = Math.max(0, Math.min(1, opts.rollP ?? 1));
    ctx.fillText("⚠ ACHTUNG · 1 PERSON ZU VIEL ⚠", w / 2, 60);

    // Left: PLÄTZE rolling 50 -> 49!
    ctx.fillStyle = "#ffd966";
    ctx.font = "800 44px -apple-system, sans-serif";
    ctx.fillText("PLÄTZE", w * 0.27, 156);
    drawDigitRollCanvas(
      ctx,
      "50",
      "49",
      p,
      w * 0.27,
      306,
      192,
      "#ff3b47",
      "-apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif"
    );

    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fillRect(w / 2 - 3, 125, 6, 330);

    // Right: MENSCHEN 50
    ctx.fillStyle = opts.highlight50 ? "#ffffff" : "#ffb5bc";
    ctx.font = "800 44px -apple-system, sans-serif";
    ctx.fillText("MENSCHEN", w * 0.73, 156);
    ctx.fillStyle = opts.highlight50 ? "#ffea70" : "#ffffff";
    ctx.font = "900 192px -apple-system, sans-serif";
    ctx.fillText("50", w * 0.73, 306);

    ctx.fillStyle = "#ffccd0";
    ctx.font = "800 36px -apple-system, sans-serif";
    ctx.fillText("NEUER ZYKLUS · 10:00 MIN", w / 2, 452);
  }

  drawScanlines(ctx, w, h, 0.08);
  tex.needsUpdate = true;
}

export function paintScanBoard(s: Ep09Screens["scanBoard"], count: number, t: number) {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#08171c";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#3ef5a3";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#0f3840";
  ctx.fillRect(20, 20, w - 40, 74);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BIOMETRIE-PRÜFUNG", w / 2, 57);

  ctx.fillStyle = "#3ef5a3";
  ctx.font = "900 160px -apple-system, sans-serif";
  ctx.fillText(`${Math.min(50, Math.round(count))} / 50`, w / 2, 236);

  // Progress bar
  const bw = w - 120;
  ctx.fillStyle = "#143038";
  ctx.fillRect(60, 344, bw, 36);
  ctx.fillStyle = "#3ef5a3";
  ctx.fillRect(60, 344, bw * Math.min(1, count / 50), 36);

  ctx.fillStyle = count >= 50 ? "#a9ffe0" : "#80b8c0";
  ctx.font = "800 38px -apple-system, sans-serif";
  const dots = ".".repeat((Math.floor(t * 4) % 3) + 1);
  ctx.fillText(count >= 50 ? "ALLE AUSWEISE GÜLTIG ✓" : `SCANNE ARMBÄNDER${dots}`, w / 2, 444);

  drawScanlines(ctx, w, h, 0.07);
  tex.needsUpdate = true;
}

export function paintTerminal(
  s: Ep09Screens["terminal"],
  phase: "typing" | "denied",
  p: number,
  t: number
) {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = phase === "denied" ? "#1c0508" : "#071419";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = phase === "denied" ? "#ff3844" : "#35c6ff";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = "700 32px monospace";
  ctx.fillStyle = "#6ee6ff";
  ctx.fillText("> ADMIN: KOMMANDANT", 44, 48);
  const cmd = "> OPEN /SYS/SENSOR_LOG";
  const shown = phase === "denied" ? cmd : cmd.slice(0, Math.max(4, Math.floor(p * cmd.length)));
  ctx.fillText(shown + (Math.floor(t * 6) % 2 === 0 && phase === "typing" ? "_" : ""), 44, 104);
  ctx.fillStyle = "#9ab8cc";
  ctx.fillText("> AUTH_KEY: ********", 44, 160);

  if (phase === "denied") {
    const flash = 0.5 + 0.5 * Math.sin(t * 18);
    ctx.fillStyle = `rgba(210, 20, 32, ${0.85 + 0.15 * flash})`;
    ctx.fillRect(42, 236, w - 84, 210);
    ctx.strokeStyle = "#ffd6d9";
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 236, w - 84, 210);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 72px -apple-system, sans-serif";
    ctx.fillText("ZUGRIFF", w / 2, 308);
    ctx.fillText("VERWEIGERT", w / 2, 388);
  }
  drawScanlines(ctx, w, h, 0.08);
  tex.needsUpdate = true;
}

export function paintOxygenBoard(s: Ep09Screens["oxygenBoard"], secsLeft: number, t: number) {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  const pulse = 0.5 + 0.5 * Math.sin(t * 14);
  ctx.fillStyle = "#190609";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = `rgba(255, 50, 58, ${0.7 + 0.3 * pulse})`;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#8a121b";
  ctx.fillRect(20, 20, w - 40, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SAUERSTOFFSTOPP", w / 2, 54);

  const clamped = Math.max(0, Math.min(10, Math.ceil(secsLeft)));
  ctx.fillStyle = "#ffea70";
  ctx.font = "900 175px monospace";
  ctx.fillText(`00:${String(clamped).padStart(2, "0")}`, w / 2, 218);

  // Oxygen bar
  const bw = w - 120;
  ctx.fillStyle = "#341016";
  ctx.fillRect(60, 316, bw, 32);
  ctx.fillStyle = "#ff3b47";
  ctx.fillRect(60, 316, bw * Math.max(0, Math.min(1, secsLeft / 10)), 32);
  drawScanlines(ctx, w, h, 0.08);
  tex.needsUpdate = true;
}

export function paintClipboard(s: Ep09Screens["clipboard"], writeP: number) {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#f7f5ef";
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = "#182438";
  ctx.fillRect(0, 0, w, 96);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STUDIE „51“", w / 2, 48);

  ctx.textAlign = "left";
  ctx.fillStyle = "#2b3950";
  ctx.font = "800 26px -apple-system, sans-serif";
  ctx.fillText("GRUPPE 01 · 50 PROBANDEN", 34, 146);
  ctx.fillText("STATUS: AKTIV", 34, 186);

  // Notebook lines
  ctx.strokeStyle = "#d4dce6";
  ctx.lineWidth = 2;
  for (let y = 232; y < h - 40; y += 54) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(w - 34, y);
    ctx.stroke();
  }

  // Progressive handwritten-style note
  const lines = [
    "TESTPERSON 1",
    "NACH 9 MINUTEN",
    "AUSGESCHLOSSEN ✓",
    "→ ZYKLUS 2: 49 / 50",
  ];
  const totalChars = lines.join("").length;
  let rem = Math.floor(Math.max(0, Math.min(1, writeP)) * totalChars);
  ctx.fillStyle = "#14223d";
  ctx.font = "italic 900 34px Georgia, serif";
  lines.forEach((ln, idx) => {
    const take = Math.max(0, Math.min(ln.length, rem));
    rem -= ln.length;
    if (take > 0) {
      if (idx === 3) ctx.fillStyle = "#c82333";
      ctx.fillText(ln.slice(0, take), 38, 272 + idx * 54);
    }
  });
  tex.needsUpdate = true;
}

export function paintLabMonitor(s: Ep09Screens["labMonitor"], t: number, mode: "normal" | "loop") {
  const { ctx, canvas, tex } = s;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = mode === "loop" ? "#210a0f" : "#0b141f";
  ctx.fillRect(0, 0, w, h);

  // Top surveillance bar
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = "#3ef5a3";
  ctx.font = "800 26px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("CAM 01 · BUNKER HALLE", 22, 30);

  // Blinking REC dot
  if (Math.floor(t * 2.5) % 2 === 0) {
    ctx.fillStyle = "#ff3844";
    ctx.beginPath();
    ctx.arc(w - 110, 30, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText("REC", w - 92, 30);

  // Stylized bunker interior silhouettes inside CCTV monitor
  ctx.fillStyle = mode === "loop" ? "#45131c" : "#1c2a3d";
  ctx.fillRect(34, 80, w - 68, 260);
  // Mini LED board inside CCTV
  ctx.fillStyle = "#ff3b47";
  ctx.fillRect(w / 2 - 110, 96, 220, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(mode === "loop" ? "49 / 50" : "50 / 51", w / 2, 132);

  // Tiny crowd heads
  ctx.fillStyle = "#101622";
  for (let i = 0; i < 12; i++) {
    const cx = 100 + i * 52;
    const cy = 278 + ((i * 17) % 22);
    ctx.fillRect(cx - 12, cy, 24, 54);
    ctx.fillRect(cx - 9, cy - 18, 18, 18);
  }

  ctx.fillStyle = mode === "loop" ? "#ff6872" : "#9dc4e6";
  ctx.font = "800 28px monospace";
  ctx.fillText(
    mode === "loop" ? "ZYKLUS 2 GESTARTET · 49 PLÄTZE" : "BEOBACHTUNG AKTIV · 49 IM RAUM",
    w / 2,
    392
  );
  drawScanlines(ctx, w, h, 0.12);
  tex.needsUpdate = true;
}
