import * as THREE from "three";
import timelineCh2 from "../../../episodes/ep08-long-drei-sekunden/voice/timeline_ch2.json";
import { createEp08LongScreens, type Ep08LongScreens } from "./screens";

export const BL8_CH2 = timelineCh2 as Record<string, number> & {
  ch2_card_start: number;
  ch2_card_end: number;
  c2_corridor: number;
  c2_puppets: number;
  c2_mara_story: number;
  c2_shadowwalker: number;
  c2_refuse: number;
  c2_l1_intro: number;
  c2_l1_steam: number;
  c2_l1_backfire: number;
  c2_l1_panic: number;
  c2_l1_blackout: number;
  c2_l2_idea: number;
  c2_l2_phone: number;
  c2_l2_slam: number;
  c2_l2_rule2: number;
  c2_l3_idea: number;
  c2_l3_warn: number;
  c2_l3_enter: number;
  c2_l3_tunnel: number;
  c2_l3_anomaly: number;
  silence_drop_start: number;
  silence_drop_end: number;
  c2_l3_47: number;
  c2_l3_charge: number;
  c2_l3_yank: number;
  c2_outro: number;
  total_dur: number;
  total_frames: number;
};

/**
 * 16:9 Cinema Shot Table for Chapter 2 ("Три правила Зазеркалья", 152.66s).
 * Deliberate pacing: 15–18 cuts/min across Mirror World & Loopholes 1–2,
 * spiking to 30+ cuts/min during the Infinite Elevator Anomaly #47 climax!
 */
export const SL8_CH2 = {
  // === TITLE CARD & ACT 2A: MIRROR WORLD & MARA (0.00 .. 32.67s) ===
  c2_title_card:     [0.00, BL8_CH2.ch2_card_end] as const,
  c2_corridor_wide:  [BL8_CH2.c2_corridor, BL8_CH2.c2_puppets] as const,
  c2_puppets_walk:   [BL8_CH2.c2_puppets, 10.20] as const,
  c2_puppets_cu:     [10.20, BL8_CH2.c2_mara_story] as const,
  c2_mara_snap:      [BL8_CH2.c2_mara_story, 18.00] as const,
  c2_mara_cu:        [18.00, BL8_CH2.c2_shadowwalker] as const,
  c2_mara_portals:   [BL8_CH2.c2_shadowwalker, BL8_CH2.c2_refuse] as const,
  c2_jonas_defiant:  [BL8_CH2.c2_refuse, BL8_CH2.c2_l1_intro] as const,

  // === ACT 2B: LOOPHOLE #1 — STEAM MESSAGE & TRASH BAG BLACKOUT (32.67 .. 61.96s) ===
  c2_portal_open:    [BL8_CH2.c2_l1_intro, BL8_CH2.c2_l1_steam] as const,
  c2_steam_write:    [BL8_CH2.c2_l1_steam, 41.00] as const,
  c2_steam_macro:    [41.00, BL8_CH2.c2_l1_backfire] as const,
  c2_real_arrives:   [BL8_CH2.c2_l1_backfire, 47.20] as const,
  c2_real_horror:    [47.20, BL8_CH2.c2_l1_panic] as const,
  c2_real_bags:      [BL8_CH2.c2_l1_panic, BL8_CH2.c2_l1_blackout] as const,
  c2_blackout_1:     [BL8_CH2.c2_l1_blackout, 56.50] as const,
  c2_blackout_2:     [56.50, 58.30] as const,
  c2_blackout_dark:  [58.30, BL8_CH2.c2_l2_idea] as const,

  // === ACT 2C: LOOPHOLE #2 — MIDNIGHT PHONE & GRANITE SLAM (61.96 .. 90.98s) ===
  c2_dark_rule1:     [BL8_CH2.c2_l2_idea, 65.50] as const,
  c2_mara_rule1_cu:  [65.50, BL8_CH2.c2_l2_phone] as const,
  c2_phone_spot:     [BL8_CH2.c2_l2_phone, 72.50] as const,
  c2_bedroom_sleep:  [72.50, BL8_CH2.c2_l2_slam] as const,
  c2_shoulder_run:   [BL8_CH2.c2_l2_slam, 77.85] as const,
  c2_granite_slam:   [77.85, BL8_CH2.c2_l2_rule2] as const,
  c2_red_locked:     [BL8_CH2.c2_l2_rule2, 85.40] as const,
  c2_mara_rule2:     [85.40, BL8_CH2.c2_l3_idea] as const,

  // === ACT 2D: LOOPHOLE #3 — INFINITE ELEVATOR & COPY #47 (90.98 .. 152.66s) ===
  c2_jonas_eureka:   [BL8_CH2.c2_l3_idea, 94.60] as const,
  c2_jonas_stack_cu: [94.60, BL8_CH2.c2_l3_warn] as const,
  c2_mara_fear_cu:   [BL8_CH2.c2_l3_warn, 101.40] as const,
  c2_mara_grab:      [101.40, BL8_CH2.c2_l3_enter] as const,
  c2_elevator_dive:  [BL8_CH2.c2_l3_enter, BL8_CH2.c2_l3_tunnel] as const,
  c2_tunnel_wide:    [BL8_CH2.c2_l3_tunnel, 113.00] as const,
  c2_tunnel_cascade: [113.00, BL8_CH2.c2_l3_anomaly] as const,
  c2_lights_flicker: [BL8_CH2.c2_l3_anomaly, 120.40] as const,
  c2_47_freeze_sil:  [120.40, BL8_CH2.c2_l3_47] as const, // includes 1.15s HARD SILENCE DROP!
  c2_47_scar_cu:     [BL8_CH2.c2_l3_47, 127.80] as const,
  c2_47_hammer_lift: [127.80, BL8_CH2.c2_l3_charge] as const,
  c2_47_charge:      [BL8_CH2.c2_l3_charge, 133.20] as const,
  c2_jonas_terror:   [133.20, BL8_CH2.c2_l3_yank] as const,
  c2_mara_yank_out:  [BL8_CH2.c2_l3_yank, 138.20] as const,
  c2_elevator_shut:  [138.20, BL8_CH2.c2_outro] as const,
  c2_floor_gasp:     [BL8_CH2.c2_outro, 145.40] as const,
  c2_mara_zero_swap: [145.40, 150.25] as const,
  c2_ch2_outro:      [150.25, BL8_CH2.total_dur + 0.2] as const,
} as const;

export function inSpan(t: number, span: readonly [number, number]): boolean {
  return t >= span[0] && t < span[1];
}

export type Ep08Ch2Screens = Ep08LongScreens & {
  steamMsgNormalTex: THREE.CanvasTexture;
  steamMsgMirroredTex: THREE.CanvasTexture;
  elevatorPanelTex: THREE.CanvasTexture;
  phoneLockTex: THREE.CanvasTexture;
  scarDecalTex: THREE.CanvasTexture;
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Foggy steam glass with finger-traced "Я ЖИВОЙ · НЕ БЕЙ" */
function createSteamMessageTexture(mirrored: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 440);
  // Translucent misty condensation base
  const g = ctx.createRadialGradient(384, 220, 40, 384, 220, 420);
  g.addColorStop(0, "rgba(215, 232, 245, 0.78)");
  g.addColorStop(1, "rgba(175, 200, 222, 0.48)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 440);

  ctx.save();
  if (mirrored) {
    ctx.translate(768, 0);
    ctx.scale(-1, 1);
  }
  ctx.font = '900 84px "Arial Black", "Montserrat", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Dark wiped-clean glass strokes with condensation drip highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 10;
  ctx.strokeText("Я ЖИВОЙ", 384, 158);
  ctx.strokeText("НЕ БЕЙ", 384, 286);
  ctx.fillStyle = "#14263d";
  ctx.fillText("Я ЖИВОЙ", 384, 158);
  ctx.fillText("НЕ БЕЙ", 384, 286);

  // Subtle condensation drips beneath letters
  ctx.strokeStyle = "rgba(18, 36, 62, 0.55)";
  ctx.lineWidth = 4;
  for (const dx of [220, 345, 490, 560]) {
    ctx.beginPath();
    ctx.moveTo(dx, 326);
    ctx.lineTo(dx, 368 + ((dx * 7) % 36));
    ctx.stroke();
  }
  ctx.restore();
  return toTex(c);
}

/** Brushed brass/steel elevator floor indicator: "ЛИФТ · 07" */
function createElevatorPanelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = "#12151e";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#d4a854";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.font = '900 66px "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#ff5a44";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff6854";
  ctx.fillText("ЛИФТ · 07", 256, 84);
  return toTex(c);
}

/** Midnight glowing smartphone lock screen (02:17) */
function createPhoneLockTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(440, 760);
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, "#0b1a38");
  g.addColorStop(1, "#163868");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 440, 760);

  ctx.font = '900 112px "Montserrat", "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.fillStyle = "#e0f4ff";
  ctx.shadowColor = "#6ee2ea";
  ctx.shadowBlur = 24;
  ctx.fillText("02:17", 220, 210);

  ctx.shadowBlur = 0;
  ctx.font = '700 28px "Inter", sans-serif';
  ctx.fillStyle = "#93c5fd";
  ctx.fillText("ПЯТНИЦА · 12 ДЕКАБРЯ", 220, 275);
  return toTex(c);
}

/** Crisp crimson diagonal scar decal for Copy #47's right eyebrow reveal! */
function createScarDecalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = "#8a1c28";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(30, 24);
  ctx.lineTo(94, 98);
  ctx.stroke();
  ctx.strokeStyle = "#e87882";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(33, 21);
  ctx.lineTo(97, 95);
  ctx.stroke();
  return toTex(c);
}

export function createEp08Ch2Screens(): Ep08Ch2Screens {
  return {
    ...createEp08LongScreens(),
    steamMsgNormalTex: createSteamMessageTexture(false),
    steamMsgMirroredTex: createSteamMessageTexture(true),
    elevatorPanelTex: createElevatorPanelTexture(),
    phoneLockTex: createPhoneLockTexture(),
    scarDecalTex: createScarDecalTexture(),
  };
}
