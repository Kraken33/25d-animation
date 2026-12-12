import * as THREE from "three";
import timelineData from "../../../episodes/ep08-long-drei-sekunden/voice/timeline.json";
import { createEp08Screens, type Ep08Screens } from "../ep08-drei-sekunden/screens";

export const BL8 = timelineData as Record<string, number> & {
  co_hammer: number;
  co_face: number;
  co_palms: number;
  co_clock: number;
  co_rewind: number;
  ch1_card_start: number;
  ch1_card_end: number;
  ch1_morning: number;
  ch1_freeze: number;
  ch1_mug: number;
  ch1_smile: number;
  ch1_eureka: number;
  ch1_cafe_refl: number;
  ch1_cafe_smash: number;
  ch1_bus_refl: number;
  ch1_mara_clue: number;
  ch1_truck: number;
  ch1_night: number;
  ch1_raise: number;
  ch1_clench: number;
  ch1_panic: number;
  ch1_hammer: number;
  ch1_spin: number;
  silence_drop_start: number;
  silence_drop_end: number;
  ch1_reversed: number;
  ch1_clues: number;
  ch1_truth: number;
  ch1_crash: number;
  ch1_faucet_grab: number;
  ch1_mirror_land: number;
  ch1_mara_line: number;
  total_dur: number;
  total_frames: number;
};

/**
 * 16:9 Cinema Shot Table for ep08-long-drei-sekunden (Cold Open + Chapter 1, 134.38s).
 * Deliberate cinematic pacing: ~28 cuts/min Cold Open -> ~18–22 cuts/min Chapter 1 ->
 * 32+ cuts/min rule-break/shatter spikes -> 12 cuts/min icy Mirror World landing with Mara.
 */
export const SL8 = {
  // === COLD OPEN: IN MEDIA RES HAMMER OVER CRACKING GLASS (0.00 .. 18.73s) ===
  co_hammer_raise:  [0.00, BL8.co_face] as const,                 // 0.00..3.09s: Wide 16:9 crimson bathroom: hammer raised behind cracking glass!
  co_face_cu:       [BL8.co_face, BL8.co_palms] as const,         // 3.09..5.69s: Tight 16:9 CU on pale stranger wearing YOUR face!
  co_palms_glass:   [BL8.co_palms, 7.80] as const,                // 5.69..7.80s: Jonas slamming palms on glass screaming silently
  co_ots_standoff:  [7.80, BL8.co_clock] as const,                // 7.80..9.82s: Widescreen OTS standoff across cracking mirror
  co_red_clock:     [BL8.co_clock, BL8.co_rewind] as const,       // 9.82..13.26s: Reversed crimson wall clock 40:12 macro!
  co_rewind_flash:  [BL8.co_rewind, BL8.ch1_card_start] as const, // 13.26..16.48s: Fast push-in on Jonas before morning rewind
  co_chapter_card:  [BL8.ch1_card_start, BL8.ch1_card_end] as const, // 16.48..18.73s: Cinema Title Card ("14 ЧАСОВ РАНЕЕ · ГЛАВА 1")

  // === CHAPTER 1A: MORNING BATHROOM, CLUE #3 HAIRLINE CRACK & 3s DELAY (18.73 .. 37.42s) ===
  c1_bath_wide:     [BL8.ch1_morning, 21.60] as const,            // 18.73..21.60s: Widescreen 16:9 sunlit morning bathroom establishing (07:08)
  c1_crack_clue:    [21.60, BL8.ch1_freeze] as const,             // 21.60..24.80s: CLUE #3: Push-in on tiny old hairline crack in lower-left corner!
  c1_jonas_freeze:  [BL8.ch1_freeze, 26.85] as const,             // 24.80..26.85s: Tight 16:9 CU Jonas freezing + mirrored 80:Γ0 behind!
  c1_ots_lag:       [26.85, BL8.ch1_mug] as const,                // 26.85..28.81s: 16:9 OTS: reflection reaches mug while Jonas stays still
  c1_mirror_reach:  [BL8.ch1_mug, 30.75] as const,                // 28.81..30.75s: Inside mirror CU: reflection smoothly lifts mug ("3...")
  c1_mug_macro:     [30.75, BL8.ch1_smile] as const,              // 30.75..33.00s: Marble counter macro: untouched mug + faucet + 3-2-1 hand enters!
  c1_jonas_blink:   [BL8.ch1_smile, 35.10] as const,              // 33.00..35.10s: Jonas double-blink shock CU
  c1_eerie_smile:   [35.10, BL8.ch1_eureka] as const,             // 35.10..37.42s: Reflection ALREADY calmly smiling inside mirror

  // === CHAPTER 1B: GOLDEN STREET SUPERPOWER & CLUE #2 MARA (37.42 .. 65.98s) ===
  c1_street_walk:   [BL8.ch1_eureka, 40.00] as const,             // 37.42..40.00s: Widescreen 16:9 profile walk past mirrored ÉFAC café
  c1_eureka_cu:     [40.00, BL8.ch1_cafe_refl] as const,          // 40.00..42.47s: Golden light realization CU ("видишь будущее!")
  c1_cafe_refl:     [BL8.ch1_cafe_refl, 44.10] as const,          // 42.47..44.10s: Café glass CU — reflection jumps back 3s early!
  c1_cafe_jump:     [44.10, BL8.ch1_cafe_smash] as const,         // 44.10..45.26s: Jonas leaps backward on sunlit sidewalk
  c1_coffee_smash:  [BL8.ch1_cafe_smash, BL8.ch1_bus_refl] as const, // 45.26..49.90s: Low Dutch macro: 3-2-1 + scalding coffee smashes & splashes!
  c1_cross_bus:     [BL8.ch1_bus_refl, BL8.ch1_mara_clue] as const,  // 49.90..53.15s: 16:9 crosswalk & bus window: reflection yanks back in terror!
  c1_mara_window:   [BL8.ch1_mara_clue, BL8.ch1_truck] as const,  // 53.15..59.22s: CLUE #2: Slow zoom inside bus glass onto FROZEN MARA (shush pose!)
  c1_truck_roar:    [BL8.ch1_truck, 62.90] as const,              // 59.22..62.90s: Jonas leaps back -> massive crimson truck blasts through RED!
  c1_euphoria_cu:   [62.90, BL8.ch1_night] as const,              // 62.90..65.98s: Golden sunlight euphoria laugh ("никто не остановит!")

  // === CHAPTER 1C: NIGHT RULE-BREAK, 1.18s SILENCE & TWIST #1 (65.98 .. 108.81s) ===
  c1_night_wide:    [BL8.ch1_night, BL8.ch1_raise] as const,      // 65.98..69.32s: Cold 16:9 night bathroom establishing (40:12 / 21:04)
  c1_refl_raise:    [BL8.ch1_raise, BL8.ch1_clench] as const,     // 69.32..71.47s: Inside mirror: reflection slowly raises right hand
  c1_clench_ots:    [BL8.ch1_clench, 73.20] as const,             // 71.47..73.20s: Widescreen OTS standoff: clenched fists vs raised mirror hand
  c1_count_321:     [73.20, 75.35] as const,                      // 73.20..75.35s: 3-step Jump-Cut Punch-In on Jonas (3 · 2 · 1)
  c1_zero_broken:   [75.35, BL8.ch1_panic] as const,              // 75.35..77.17s: "0 ❌" RULE BROKEN! Arm stayed down!
  c1_refl_pale:     [BL8.ch1_panic, 79.70] as const,              // 77.17..79.70s: Reflection turns WHITE AS CHALK (JONAS_PALE_CFG) & stumbles back
  c1_primal_stare:  [79.70, BL8.ch1_hammer] as const,             // 79.70..82.21s: Dutch-tilt primal terror behind glass
  c1_grab_hammer:   [BL8.ch1_hammer, 84.10] as const,             // 82.21..84.10s: Pale reflection grabs heavy 3D hammer
  c1_silent_scream: [84.10, BL8.ch1_spin] as const,               // 84.10..85.88s: Behind-glass silent scream ("Что ты такое?!")
  c1_whip_spin:     [BL8.ch1_spin, 87.85] as const,               // 85.88..87.85s: Whip-pan spin toward door -> crimson clock glows!
  c1_clock_silence: [87.85, BL8.ch1_reversed] as const,           // 87.85..90.90s: Crimson clock macro + 1.18s HARD TOTAL SILENCE DROP!
  c1_clock_reveal:  [BL8.ch1_reversed, BL8.ch1_clues] as const,   // 90.90..93.38s: Backwards red clock realization hold
  c1_flash_sweater: [BL8.ch1_clues, 94.75] as const,              // 93.38..94.75s: Clue Flashback #1 — AVON sweater
  c1_flash_cafe:    [94.75, 96.05] as const,                      // 94.75..96.05s: Clue Flashback #2 — ÉFAC café
  c1_flash_stop:    [96.05, 97.45] as const,                      // 96.05..97.45s: Clue Flashback #3 — POTS stop sign
  c1_flash_morning: [97.45, BL8.ch1_truth] as const,              // 97.45..100.29s: Clue Flashback #4 — 80:Γ0 morning clock
  c1_mirror_2104:   [BL8.ch1_truth, 104.70] as const,             // 100.29..104.70s: Slow push-in on normal 21:04 & NOVA behind glass
  c1_split_truth:   [104.70, BL8.ch1_crash] as const,             // 104.70..108.81s: Widescreen two-room truth split: Mirror Jonas vs Real Jonas

  // === CHAPTER 1D: BRAND-NEW CLIMAX — SHATTER, FAUCET RESCUE & MARA (108.81 .. 134.38s) ===
  c1_hammer_crash:  [BL8.ch1_crash, 111.45] as const,             // 108.81..111.45s: Real Jonas swings 3D hammer STRAIGHT AT CAMERA -> SHATTER!
  c1_void_fall:     [111.45, BL8.ch1_faucet_grab] as const,       // 111.45..114.13s: Obsidian shards rip apart floor beneath Jonas!
  c1_faucet_glow:   [BL8.ch1_faucet_grab, 117.40] as const,       // 114.13..117.40s: Chrome bathroom faucet flares silver-cyan — Mara's arm shoots out!
  c1_portal_pull:   [117.40, BL8.ch1_mirror_land] as const,       // 117.40..121.09s: Camera & Jonas yanked violently into glowing liquid silver chrome!
  c1_mirror_land:   [BL8.ch1_mirror_land, 124.00] as const,       // 121.09..124.00s: Jonas hits cold indigo reversed-tile floor of Mirror World!
  c1_mara_reveal:   [124.00, BL8.ch1_mara_line] as const,         // 124.00..126.42s: Low upward angle: Mara standing over Jonas in silver haze!
  c1_mara_speech:   [BL8.ch1_mara_line, 131.95] as const,         // 126.42..131.95s: Tight 16:9 cinema CU on Mara's crooked smirk + glowing cyan wristband
  c1_ch1_outro:     [131.95, BL8.total_dur + 0.2] as const,       // 131.95..134.38s: Wide Mirror World hold + "ДАЛЕЕ В ГЛАВЕ 2" card
} as const;

export function inSpan(t: number, span: readonly [number, number]): boolean {
  return t >= span[0] && t < span[1];
}

export type Ep08LongScreens = Ep08Screens & {
  hairlineCrackTex: THREE.CanvasTexture;
  mirrorWorldTileTex: THREE.CanvasTexture;
  mirrorWorldFloorTex: THREE.CanvasTexture;
  mirrorWorldSignTex: THREE.CanvasTexture;
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Subtle pre-existing hairline crack in bottom-left corner of morning mirror (Chekhov Clue #3) */
function createHairlineCrackTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Corner origin at bottom-left (24, 488) branching upward-right
  const drawCrack = (stroke: string, width: number, ox = 0, oy = 0) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(16 + ox, 496 + oy);
    ctx.lineTo(74 + ox, 442 + oy);
    ctx.lineTo(132 + ox, 412 + oy);
    ctx.lineTo(195 + ox, 344 + oy);
    ctx.lineTo(242 + ox, 326 + oy);
    ctx.stroke();

    // Branch 1
    ctx.beginPath();
    ctx.moveTo(74 + ox, 442 + oy);
    ctx.lineTo(66 + ox, 370 + oy);
    ctx.lineTo(94 + ox, 318 + oy);
    ctx.stroke();

    // Branch 2
    ctx.beginPath();
    ctx.moveTo(132 + ox, 412 + oy);
    ctx.lineTo(208 + ox, 422 + oy);
    ctx.lineTo(265 + ox, 405 + oy);
    ctx.stroke();

    // Micro splinter
    ctx.beginPath();
    ctx.moveTo(195 + ox, 344 + oy);
    ctx.lineTo(188 + ox, 286 + oy);
    ctx.stroke();
  };

  // Dark fracture core + bright silver light-catching bevel
  drawCrack("rgba(12, 22, 38, 0.72)", 3.8, 0, 0);
  drawCrack("rgba(225, 245, 255, 0.90)", 1.9, 2.2, -1.6);

  // Soft pinpoint chip glint at corner origin
  const g = ctx.createRadialGradient(28, 484, 2, 28, 484, 34);
  g.addColorStop(0, "rgba(235, 250, 255, 0.85)");
  g.addColorStop(0.4, "rgba(150, 220, 255, 0.32)");
  g.addColorStop(1, "rgba(150, 220, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 445, 70, 67);

  return toTex(c);
}

/** Cold silver-indigo Mirror World subway tiles (Chapter 1D) */
function createMirrorWorldTileTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#263650";
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const h = Math.sin(r * 23.1 + col * 51.7) * 43758.5453;
      const frac = h - Math.floor(h);
      ctx.fillStyle = frac > 0.5 ? "rgba(130, 195, 235, 0.07)" : "rgba(10, 16, 30, 0.14)";
      ctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }
  ctx.strokeStyle = "#162136";
  ctx.lineWidth = 4;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(512, r * rh);
    ctx.stroke();
  }
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = 0; col <= cols; col++) {
      const x = (col * cw + off) % 512;
      ctx.beginPath();
      ctx.moveTo(x, r * rh);
      ctx.lineTo(x, (r + 1) * rh);
      ctx.stroke();
    }
  }
  return toTex(c, 4, 2);
}

/** Cold reflective indigo-slate Mirror World floor tiles */
function createMirrorWorldFloorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const n = 4;
  const s = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#24354f" : "#182438";
      ctx.fillRect(x * s, y * s, s, s);
      ctx.strokeStyle = "#3b567a";
      ctx.lineWidth = 3;
      ctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }
  return toTex(c, 6, 6);
}

/** Reversed glowing neon EXIT sign inside the Mirror World corridor ("ТИХЭ" / mirrored EXIT) */
function createMirrorWorldSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = "#10192b";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#6ee2ea";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.save();
  ctx.translate(256, 84);
  ctx.scale(-1, 1);
  ctx.font = '900 74px "Arial Black", "Montserrat", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#6ee2ea";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ccf8ff";
  ctx.fillText("ВЫХОД · 00", 0, 0);
  ctx.restore();
  return toTex(c);
}

export function createEp08LongScreens(): Ep08LongScreens {
  return {
    ...createEp08Screens(),
    hairlineCrackTex: createHairlineCrackTexture(),
    mirrorWorldTileTex: createMirrorWorldTileTexture(),
    mirrorWorldFloorTex: createMirrorWorldFloorTexture(),
    mirrorWorldSignTex: createMirrorWorldSignTexture(),
  };
}
