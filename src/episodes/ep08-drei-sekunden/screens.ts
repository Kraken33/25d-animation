import * as THREE from "three";
import timelineData from "../../../episodes/ep08-drei-sekunden/voice/timeline.json";

export const B8 = timelineData as Record<string, number> & {
  hook_mirror: number;
  bath_freeze: number;
  mug_reach: number;
  late_smile: number;
  illusion_thought: number;
  future_flash: number;
  cafe_window: number;
  cafe_coffee: number;
  bus_crosswalk: number;
  truck_red: number;
  euphoria_laugh: number;
  night_bath: number;
  raise_hand: number;
  clench_fists: number;
  countdown_zero: number;
  reflection_panic: number;
  turns_pale: number;
  grabs_hammer: number;
  silent_scream: number;
  hands_glass: number;
  hammer_swing: number;
  spin_door: number;
  wall_clock: number;
  silence_drop_start: number;
  silence_drop_end: number;
  all_reversed: number;
  clues_flash: number;
  always_mirrored: number;
  mirror_normal: number;
  twist_reveal: number;
  you_are_late: number;
  hammer_crash: number;
  loop_whisper: number;
  total_dur: number;
  total_frames: number;
};

const mid = (a: number, b: number, r = 0.5) => Number((a + (b - a) * r).toFixed(3));

/**
 * Precision 30fps Shot Table for ep08-drei-sekunden — 100% anchored to B8 beats
 * so Russian & German voiceovers stay frame-locked automatically!
 */
export const S8 = {
  // === ACT 1 — MORNING BATHROOM & 3-SECOND MIRROR ANOMALY ===
  a1_hook_punch:   [0.00, mid(0.00, B8.bath_freeze, 0.48)] as const,
  a1_ots_lag:      [mid(0.00, B8.bath_freeze, 0.48), B8.bath_freeze] as const,
  a1_jonas_freeze: [B8.bath_freeze, B8.mug_reach] as const,
  a1_mirror_reach: [B8.mug_reach, mid(B8.mug_reach, B8.late_smile, 0.44)] as const,
  a1_mug_macro:    [mid(B8.mug_reach, B8.late_smile, 0.44), B8.late_smile] as const,
  a1_bath_wide:    [B8.late_smile, mid(B8.late_smile, B8.illusion_thought, 0.42)] as const,
  a1_jonas_blink:  [mid(B8.late_smile, B8.illusion_thought, 0.42), mid(B8.late_smile, B8.illusion_thought, 0.72)] as const,
  a1_eerie_smile:  [mid(B8.late_smile, B8.illusion_thought, 0.72), B8.illusion_thought] as const,

  // === ACT 2 — GOLDEN STREET SUPERPOWER: CAFE COFFEE & CROSSWALK TRUCK ===
  a2_street_walk:  [B8.illusion_thought, B8.future_flash] as const,
  a2_eureka_cu:    [B8.future_flash, mid(B8.future_flash, B8.cafe_window, 0.50)] as const,
  a2_cafe_walk:    [mid(B8.future_flash, B8.cafe_window, 0.50), B8.cafe_window] as const,
  a2_cafe_refl:    [B8.cafe_window, mid(B8.cafe_window, B8.cafe_coffee, 0.62)] as const,
  a2_cafe_jump:    [mid(B8.cafe_window, B8.cafe_coffee, 0.62), B8.cafe_coffee] as const,
  a2_coffee_smash: [B8.cafe_coffee, mid(B8.cafe_coffee, B8.bus_crosswalk, 0.80)] as const,
  a2_cross_wide:   [mid(B8.cafe_coffee, B8.bus_crosswalk, 0.80), B8.bus_crosswalk] as const,
  a2_bus_refl:     [B8.bus_crosswalk, mid(B8.bus_crosswalk, B8.truck_red, 0.62)] as const,
  a2_curb_jump:    [mid(B8.bus_crosswalk, B8.truck_red, 0.62), B8.truck_red] as const,
  a2_truck_roar:   [B8.truck_red, B8.euphoria_laugh] as const,
  a2_euphoria_cu:  [B8.euphoria_laugh, B8.night_bath] as const,

  // === ACT 3 — MID-ANOMALY: NIGHT BATHROOM, RULE BREAK & REFLECTION PANIC ===
  a3_night_wide:   [B8.night_bath, mid(B8.night_bath, B8.raise_hand, 0.52)] as const,
  a3_jonas_intent: [mid(B8.night_bath, B8.raise_hand, 0.52), B8.raise_hand] as const,
  a3_refl_raise:   [B8.raise_hand, mid(B8.raise_hand, B8.clench_fists, 0.54)] as const,
  a3_refl_hand_cu: [mid(B8.raise_hand, B8.clench_fists, 0.54), B8.clench_fists] as const,
  a3_clench_cu:    [B8.clench_fists, mid(B8.clench_fists, B8.countdown_zero, 0.55)] as const,
  a3_ots_standoff: [mid(B8.clench_fists, B8.countdown_zero, 0.55), B8.countdown_zero] as const,
  a3_count_321:    [B8.countdown_zero, mid(B8.countdown_zero, B8.reflection_panic, 0.48)] as const,
  a3_zero_broken:  [mid(B8.countdown_zero, B8.reflection_panic, 0.48), mid(B8.countdown_zero, B8.reflection_panic, 0.76)] as const,
  a3_refl_freeze:  [mid(B8.countdown_zero, B8.reflection_panic, 0.76), B8.reflection_panic] as const,
  a3_smile_dies:   [B8.reflection_panic, mid(B8.reflection_panic, B8.turns_pale, 0.48)] as const,
  a3_refl_backs:   [mid(B8.reflection_panic, B8.turns_pale, 0.48), B8.turns_pale] as const,
  a3_turns_pale:   [B8.turns_pale, mid(B8.turns_pale, B8.grabs_hammer, 0.48)] as const,
  a3_primal_stare: [mid(B8.turns_pale, B8.grabs_hammer, 0.48), B8.grabs_hammer] as const,

  // === ACT 4 — CRISIS: 3D HAMMER, HANDS ON GLASS, WHIP-PAN & 1.05s SILENCE DROP ===
  a4_grab_hammer:  [B8.grabs_hammer, mid(B8.grabs_hammer, B8.silent_scream, 0.50)] as const,
  a4_hammer_cu:    [mid(B8.grabs_hammer, B8.silent_scream, 0.50), B8.silent_scream] as const,
  a4_silent_scream:[B8.silent_scream, B8.hands_glass] as const,
  a4_hands_glass:  [B8.hands_glass, mid(B8.hands_glass, B8.hammer_swing, 0.52)] as const,
  a4_side_standoff:[mid(B8.hands_glass, B8.hammer_swing, 0.52), B8.hammer_swing] as const,
  a4_hammer_windup:[B8.hammer_swing, mid(B8.hammer_swing, B8.spin_door, 0.56)] as const,
  a4_jonas_flinch: [mid(B8.hammer_swing, B8.spin_door, 0.56), B8.spin_door] as const,
  a4_whip_door:    [B8.spin_door, B8.wall_clock] as const,
  a4_jonas_crimson:[B8.wall_clock, mid(B8.wall_clock, B8.silence_drop_start, 0.55)] as const,
  a4_clock_silence:[mid(B8.wall_clock, B8.silence_drop_start, 0.55), B8.all_reversed] as const,

  // === ACT 5 — PARADIGM-SHIFT TWIST, CLUE FLASHBACKS, SHATTER & LOOP TAIL ===
  a5_clock_reveal: [B8.all_reversed, B8.clues_flash] as const,
  a5_flash_sweater:[B8.clues_flash, mid(B8.clues_flash, B8.always_mirrored, 0.25)] as const,
  a5_flash_cafe:   [mid(B8.clues_flash, B8.always_mirrored, 0.25), mid(B8.clues_flash, B8.always_mirrored, 0.52)] as const,
  a5_flash_stop:   [mid(B8.clues_flash, B8.always_mirrored, 0.52), mid(B8.clues_flash, B8.always_mirrored, 0.74)] as const,
  a5_flash_morning:[mid(B8.clues_flash, B8.always_mirrored, 0.74), B8.always_mirrored] as const,
  a5_devastated_cu:[B8.always_mirrored, B8.mirror_normal] as const,
  a5_mirror_2104:  [B8.mirror_normal, B8.twist_reveal] as const,
  a5_split_truth:  [B8.twist_reveal, B8.you_are_late] as const,
  a5_hammer_strike:[B8.you_are_late, B8.hammer_crash] as const,
  a5_world_shatter:[B8.hammer_crash, B8.loop_whisper] as const,
  a5_loop_tail:    [B8.loop_whisper, B8.total_dur + 0.2] as const,
} as const;

export function inSpan(t: number, span: readonly [number, number]): boolean {
  return t >= span[0] && t < span[1];
}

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

/** Painterly ceramic bathroom subway tile texture (clean graphic lines, zero noisy bump!) */
function createBathTileTexture(baseHex: string, groutHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;

  // Subtle painterly tonal variation per tile
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const h = Math.sin(r * 19.7 + col * 47.3) * 43758.5453;
      const frac = h - Math.floor(h);
      const alpha = (frac - 0.5) * 0.06;
      ctx.fillStyle = alpha > 0 ? `rgba(255,255,255,${alpha.toFixed(3)})` : `rgba(20,38,58,${(-alpha).toFixed(3)})`;
      ctx.fillRect(col * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }

  // Crisp graphic grout lines
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 4;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(512, r * rh);
    ctx.stroke();
  }
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = 0; col <= cols; col++) {
      const x = (col * cw + offset) % 512;
      ctx.beginPath();
      ctx.moveTo(x, r * rh);
      ctx.lineTo(x, (r + 1) * rh);
      ctx.stroke();
    }
  }

  return toTex(c, 3, 2);
}

/** Checkerboard / geometric ceramic bathroom floor texture */
function createBathFloorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const n = 4;
  const s = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#cfd8df" : "#95a8b8";
      ctx.fillRect(x * s, y * s, s, s);
      ctx.strokeStyle = "#6c7f90";
      ctx.lineWidth = 4;
      ctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }
  return toTex(c, 4, 4);
}

/** Soft painterly veined marble counter texture */
function createMarbleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = "#ece9e2";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "rgba(130, 142, 152, 0.28)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const y0 = 24 + i * 40;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(140, y0 + (i % 2 ? 28 : -22), 310, y0 + (i % 2 ? -18 : 26), 512, y0 + 8);
    ctx.stroke();
  }
  return toTex(c, 2, 1);
}

/** Translucent diagonal specular sheen for the mirror glass plane at z = 0 */
function createMirrorGlassTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Faint cool cyan glass tint + edge bevel reflection
  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, "rgba(205, 238, 255, 0.13)");
  bg.addColorStop(0.5, "rgba(180, 220, 240, 0.04)");
  bg.addColorStop(1, "rgba(155, 200, 228, 0.11)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal painterly specular glass streaks (reads instantly as mirror glass!)
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.moveTo(70, 0);
  ctx.lineTo(135, 0);
  ctx.lineTo(0, 210);
  ctx.lineTo(0, 125);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  ctx.beginPath();
  ctx.moveTo(165, 0);
  ctx.lineTo(195, 0);
  ctx.lineTo(0, 310);
  ctx.lineTo(0, 268);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.10)";
  ctx.beginPath();
  ctx.moveTo(512, 240);
  ctx.lineTo(512, 315);
  ctx.lineTo(360, 512);
  ctx.lineTo(295, 512);
  ctx.closePath();
  ctx.fill();

  // Crisp inner beveled glass edge highlight
  ctx.strokeStyle = "rgba(230, 248, 255, 0.34)";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 496);
  ctx.restore();

  return toTex(c);
}

/**
 * Draws a crisp 7-segment style glowing red LED wall clock.
 * When `mirrored = true`, flips horizontally so every digit is backwards (Chekhov Clue #1!).
 */
function drawDigitalClock(
  ctx: CanvasRenderingContext2D,
  timeStr: string,
  mirrored: boolean,
  blinkColon: boolean,
  nightIntensity = false
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Matte dark-charcoal plastic housing
  ctx.fillStyle = "#11131a";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#2b3242";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);

  // Subtle recessed glass inner bezel
  ctx.fillStyle = "#090b10";
  ctx.fillRect(24, 24, W - 48, H - 48);

  // Faint unlit ghost segments ("88:88") for authentic LED clock realism
  ctx.save();
  ctx.translate(W * 0.5, H * 0.54);
  if (mirrored) ctx.scale(-1, 1);
  ctx.font = "900 132px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(85, 16, 22, 0.25)";
  ctx.fillText("88:88", 0, 0);

  // Active glowing red LED digits (calibrated for ACES_FILMIC — vivid red, never clipping yellow)
  const shown = blinkColon ? timeStr : timeStr.replace(":", " ");
  ctx.shadowColor = nightIntensity ? "#ff1d25" : "#ff2e38";
  ctx.shadowBlur = nightIntensity ? 26 : 16;
  ctx.fillStyle = nightIntensity ? "#ff353d" : "#ff3d47";
  ctx.fillText(shown, 0, 0);
  ctx.restore();
}

/** Warm sunlit European sandstone sidewalk texture */
function createSidewalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#dfd5c3";
  ctx.fillRect(0, 0, 512, 512);
  const n = 4;
  const s = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const h = Math.sin(x * 31.3 + y * 57.1) * 43758.5453;
      const frac = h - Math.floor(h);
      ctx.fillStyle = frac > 0.5 ? "rgba(255,248,234,0.12)" : "rgba(120,104,84,0.08)";
      ctx.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
      ctx.strokeStyle = "#b5a894";
      ctx.lineWidth = 4;
      ctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }
  return toTex(c, 5, 2);
}

/** Mid-slate daytime asphalt with crisp painted crosswalk stripes (never pitch black!) */
function createAsphaltCrosswalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#4d5563";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle broad painterly road wear bands
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fillRect(0, 90, 512, 70);
  ctx.fillRect(0, 340, 512, 70);
  // Crisp white zebra crosswalk stripes in the middle band
  ctx.fillStyle = "#eceae2";
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(145, 36 + i * 96, 222, 52);
  }
  return toTex(c, 1, 1);
}

/** Warm café storefront signboard — supports Chekhov Clue #2 (mirrored "ÉFAC" vs real "CAFÉ")! */
function createCafeSignTexture(mirrored: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = "#2b1c18";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#e6b86a";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.save();
  ctx.translate(256, 84);
  if (mirrored) ctx.scale(-1, 1);
  ctx.font = "900 84px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff1d0";
  ctx.fillText("CAFÉ", 0, 0);
  ctx.restore();
  return toTex(c);
}

/** Red octagonal STOP sign — Chekhov Clue #3 (mirrored "POTS" in Jonas's world!) */
function createStopSignTexture(mirrored: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const cx = 128, cy = 128, r = 114;
  const drawOct = (rad: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  drawOct(r);
  ctx.fillStyle = "#c92a2a";
  ctx.fill();
  ctx.strokeStyle = "#f4f2eb";
  ctx.lineWidth = 12;
  drawOct(r - 12);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy + 4);
  if (mirrored) ctx.scale(-1, 1);
  ctx.font = "900 66px 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("STOP", 0, 0);
  ctx.restore();
  return toTex(c);
}

/** Seamless vertical flowing faucet water stream texture (scroll offset.y every frame!) */
function createWaterStreamTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  // Translucent cool aquatic body gradient (brighter specular core, softer edges)
  const base = ctx.createLinearGradient(0, 0, 256, 0);
  base.addColorStop(0.0, "rgba(130, 210, 245, 0.24)");
  base.addColorStop(0.28, "rgba(185, 238, 255, 0.62)");
  base.addColorStop(0.50, "rgba(232, 252, 255, 0.80)");
  base.addColorStop(0.75, "rgba(160, 224, 252, 0.56)");
  base.addColorStop(1.0, "rgba(120, 200, 240, 0.22)");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 512);

  // Seamless looping sinuous specular water ribbons (vertical period = 512px)
  const ribbons = [
    { x: 46, amp: 10, w: 12, a: 0.45, ph: 0.2 },
    { x: 96, amp: 14, w: 18, a: 0.72, ph: 1.5 },
    { x: 138, amp: 8, w: 10, a: 0.85, ph: 2.8 },
    { x: 186, amp: 12, w: 14, a: 0.52, ph: 4.1 },
    { x: 220, amp: 9, w: 9, a: 0.38, ph: 5.2 },
  ];
  for (const r of ribbons) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${r.a})`;
    ctx.lineWidth = r.w;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let y = 0; y <= 512; y += 16) {
      const ang = (y / 512) * Math.PI * 4 + r.ph;
      const x = r.x + Math.sin(ang) * r.amp;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Aerated micro-bubbles & bright foam streaks
  for (let i = 0; i < 36; i++) {
    const h1 = Math.sin(i * 73.1 + 11.7) * 43758.5453;
    const h2 = Math.sin(i * 191.3 + 43.9) * 43758.5453;
    const fx = h1 - Math.floor(h1);
    const fy = h2 - Math.floor(h2);
    const bx = 28 + fx * 200;
    const by = fy * 512;
    const br = 2.5 + (i % 4) * 1.8;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.75)" : "rgba(180, 240, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 0.75, br * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Detailed varnished hickory/walnut hammer handle texture with wood grain & rubberized lower grip */
function createHammerWoodTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  // Warm oiled hickory base
  const woodGrad = ctx.createLinearGradient(0, 0, 256, 0);
  woodGrad.addColorStop(0, "#6d4528");
  woodGrad.addColorStop(0.35, "#9c683d");
  woodGrad.addColorStop(0.65, "#835430");
  woodGrad.addColorStop(1, "#5c3920");
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 256, 512);

  // Longitudinal wood grain fibers
  for (let i = 0; i < 42; i++) {
    const x0 = (i / 42) * 256;
    const dark = i % 3 === 0;
    ctx.strokeStyle = dark ? "rgba(42, 22, 10, 0.36)" : "rgba(218, 166, 114, 0.20)";
    ctx.lineWidth = dark ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.bezierCurveTo(
      x0 + Math.sin(i * 1.7) * 8,
      170,
      x0 - Math.cos(i * 2.3) * 8,
      340,
      x0 + Math.sin(i * 0.9) * 4,
      512
    );
    ctx.stroke();
  }

  // Subtle wood knot & wear sheen near upper shaft
  ctx.strokeStyle = "rgba(45, 22, 10, 0.32)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(112, 155, 11, 34, 0.08, 0, Math.PI * 2);
  ctx.stroke();

  // Ribbed dark charcoal rubber grip sleeve on lower 38% of handle (bottom of UV)
  const gripTop = 318;
  ctx.fillStyle = "#1c2028";
  ctx.fillRect(0, gripTop, 256, 512 - gripTop);
  // Brass/steel collar ring between wood and rubber grip
  ctx.fillStyle = "#b89558";
  ctx.fillRect(0, gripTop - 10, 256, 12);
  ctx.fillStyle = "rgba(255,255,255,0.30)";
  ctx.fillRect(0, gripTop - 9, 256, 3);
  // Horizontal textured grip ribs
  for (let y = gripTop + 14; y < 504; y += 16) {
    ctx.fillStyle = "#2b313e";
    ctx.fillRect(0, y, 256, 6);
    ctx.fillStyle = "#101318";
    ctx.fillRect(0, y + 6, 256, 4);
  }

  return toTex(c);
}

/** Forged brushed dark-steel hammer head texture with metallic sheen & wear scratches */
function createHammerSteelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, "#758291");
  g.addColorStop(0.35, "#4c5664");
  g.addColorStop(0.7, "#313844");
  g.addColorStop(1, "#5c6878");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Fine brushed directional metal grain & forged pitting
  for (let i = 0; i < 90; i++) {
    const h = Math.sin(i * 47.3 + 9.1) * 43758.5453;
    const f = h - Math.floor(h);
    const y = f * 256;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(225, 238, 252, 0.16)" : "rgba(16, 22, 30, 0.24)";
    ctx.lineWidth = 1.2 + (i % 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (i % 5 - 2) * 3);
    ctx.stroke();
  }
  // Sharp bright specular bevel edges + battle/work scratches
  ctx.strokeStyle = "rgba(235, 245, 255, 0.38)";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);
  for (let i = 0; i < 14; i++) {
    const x1 = ((i * 53) % 210) + 18;
    const y1 = ((i * 97) % 210) + 18;
    ctx.strokeStyle = "rgba(225, 238, 255, 0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + 22 - (i % 3) * 8, y1 + 12 + (i % 4) * 5);
    ctx.stroke();
  }
  return toTex(c);
}

export type Ep08Screens = {
  bathTileMorning: THREE.CanvasTexture;
  bathTileNight: THREE.CanvasTexture;
  bathFloor: THREE.CanvasTexture;
  marbleTex: THREE.CanvasTexture;
  mirrorGlassTex: THREE.CanvasTexture;
  waterStreamTex: THREE.CanvasTexture;
  hammerWoodTex: THREE.CanvasTexture;
  hammerSteelTex: THREE.CanvasTexture;
  clockRealTex: THREE.CanvasTexture;
  clockMirroredTex: THREE.CanvasTexture;
  sidewalkTex: THREE.CanvasTexture;
  asphaltCrosswalkTex: THREE.CanvasTexture;
  cafeSignMirroredTex: THREE.CanvasTexture;
  cafeSignRealTex: THREE.CanvasTexture;
  stopSignMirroredTex: THREE.CanvasTexture;
  updateClocks: (timeStr: string, blinkColon: boolean, nightIntensity: boolean) => void;
};

export function createEp08Screens(): Ep08Screens {
  const bathTileMorning = createBathTileTexture("#dce8ee", "#9db4c2");
  const bathTileNight = createBathTileTexture("#7d97ad", "#43596e");
  const bathFloor = createBathFloorTexture();
  const marbleTex = createMarbleTexture();
  const mirrorGlassTex = createMirrorGlassTexture();
  const waterStreamTex = createWaterStreamTexture();
  const hammerWoodTex = createHammerWoodTexture();
  const hammerSteelTex = createHammerSteelTexture();
  const sidewalkTex = createSidewalkTexture();
  const asphaltCrosswalkTex = createAsphaltCrosswalkTexture();
  const cafeSignMirroredTex = createCafeSignTexture(true);
  const cafeSignRealTex = createCafeSignTexture(false);
  const stopSignMirroredTex = createStopSignTexture(true);

  const [cReal, ctxReal] = makeCanvas(512, 220);
  const [cMir, ctxMir] = makeCanvas(512, 220);
  const clockRealTex = toTex(cReal);
  const clockMirroredTex = toTex(cMir);

  let lastKey = "";
  const updateClocks = (timeStr: string, blinkColon: boolean, nightIntensity: boolean) => {
    const key = `${timeStr}|${blinkColon ? 1 : 0}|${nightIntensity ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;
    drawDigitalClock(ctxReal, timeStr, false, blinkColon, nightIntensity);
    drawDigitalClock(ctxMir, timeStr, true, blinkColon, nightIntensity);
    clockRealTex.needsUpdate = true;
    clockMirroredTex.needsUpdate = true;
  };
  updateClocks("07:08", true, false);

  return {
    bathTileMorning,
    bathTileNight,
    bathFloor,
    marbleTex,
    mirrorGlassTex,
    waterStreamTex,
    hammerWoodTex,
    hammerSteelTex,
    clockRealTex,
    clockMirroredTex,
    sidewalkTex,
    asphaltCrosswalkTex,
    cafeSignMirroredTex,
    cafeSignRealTex,
    stopSignMirroredTex,
    updateClocks,
  };
}
