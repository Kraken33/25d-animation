import type { DrawCharOpts } from "./modernChar";

/**
 * Deterministic Procedural Character Acting & Micro-Motion Engine (`charMotion.ts`)
 * =================================================================================
 * Built for Remotion + `modernChar.ts` (100% deterministic from time `t`, zero mutable state):
 *  - Classical Disney principles tuned for restrained, grounded 2.5D storytelling:
 *      * Anticipation (2–4 frame reverse wind-up before primary beats)
 *      * Follow-Through / Overlapping Action (head & gaze lag 4–6 frames behind torso)
 *      * Damped Overshoot Spring (natural weight settle, zero rubbery wobbling)
 *  - Human FACS / Nonverbal Micro-Life:
 *      * Crisp Eye Saccades (2–3 frame rapid snap + steady fixation, never robotic sine drift)
 *      * Character Personality Tempos (`calm`, `nervous`, `confident`, `frozen`)
 *      * One-Shot Story Beats: `beatSigh`, `beatStartle`, `beatNod`, `beatHeadShake`,
 *        `beatDoubleBlink`, `beatBreathHold`, `beatLeanIn`
 */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(b - a, 1e-6));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOutSine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));

/** Deterministic pseudo-random in [0, 1) from integer index + seed */
function hash01(i: number, seed = 0): number {
  const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Damped spring overshoot curve (Disney follow-through settle).
 * Returns 0 for t <= 0, peaks softly past 1.0, and settles cleanly to 1.0.
 */
export function dampedOvershoot(t: number, freq = 2.6, decay = 5.5): number {
  if (t <= 0) return 0;
  const w = freq * Math.PI * 2;
  return 1 - Math.exp(-decay * t) * (Math.cos(w * t) + (decay / w) * Math.sin(w * t));
}

/**
 * Classic 2–4 frame anticipation curve: dips slightly negative (`-windupAmt`) before
 * surging cleanly to `1.0`.
 */
export function anticipationCurve(
  localT: number,
  windupDur = 0.12,
  actionDur = 0.28,
  windupAmt = 0.22
): number {
  if (localT <= 0) return 0;
  if (localT < windupDur) {
    const p = localT / windupDur;
    return -Math.sin(p * Math.PI) * windupAmt;
  }
  const p = clamp01((localT - windupDur) / Math.max(actionDur, 1e-4));
  return easeOutCubic(p);
}

export type GazeWaypoint = {
  t: number;
  x: number;
  y: number;
};

/**
 * Realistic human eye saccades: eyes snap rapidly (~0.08 s / 2–3 frames) to each new target
 * and then HOLD steady until the next waypoint (eliminates robotic floating pupils!).
 */
export function eyeSaccade(
  t: number,
  waypoints: GazeWaypoint[],
  snapDur = 0.08
): { lookX: number; lookY: number } {
  if (waypoints.length === 0) return { lookX: 0, lookY: 0 };
  if (t <= waypoints[0].t) return { lookX: waypoints[0].x, lookY: waypoints[0].y };

  let prev = waypoints[0];
  for (let i = 1; i < waypoints.length; i++) {
    const cur = waypoints[i];
    if (t < cur.t) return { lookX: prev.x, lookY: prev.y };
    if (t < cur.t + snapDur) {
      const p = easeOutCubic((t - cur.t) / snapDur);
      return {
        lookX: prev.x + (cur.x - prev.x) * p,
        lookY: prev.y + (cur.y - prev.y) * p,
      };
    }
    prev = cur;
  }
  return { lookX: prev.x, lookY: prev.y };
}

export type CharMotionLayer = Partial<DrawCharOpts>;

export type PersonalityPreset = "calm" | "nervous" | "confident" | "frozen";

/**
 * Restrained, personality-tuned idle baseline (breathing, asynchronous blinks, crisp eye saccades).
 * Uses `liveTime: undefined` so `modernChar.ts` doesn't stack competing auto-oscillations.
 */
export function idlePersonality(
  t: number,
  preset: PersonalityPreset = "calm",
  seed = 1
): CharMotionLayer {
  if (preset === "frozen") {
    return { breath: 0, headTilt: 0, blink: false };
  }

  // Non-integer frequencies prevent mechanical looping
  const breathHz = preset === "nervous" ? 0.42 : preset === "confident" ? 0.20 : 0.27;
  const breathAmp = preset === "nervous" ? 0.24 : preset === "confident" ? 0.16 : 0.20;
  const breath = Math.sin(t * breathHz * Math.PI * 2 + seed * 1.7) * breathAmp;

  // Deterministic natural blink schedule (varies per cycle)
  const avgBlinkSec = preset === "nervous" ? 2.6 : preset === "confident" ? 5.2 : 3.9;
  const cycleIdx = Math.floor(t / avgBlinkSec);
  const cycleStart = cycleIdx * avgBlinkSec;
  const blinkAt = cycleStart + (0.35 + hash01(cycleIdx, seed) * 0.55) * avgBlinkSec;
  const blink = t >= blinkAt && t <= blinkAt + 0.12;

  // Crisp periodic saccadic eye glances (snap in 0.08 s, hold still!)
  const gazePeriod = preset === "nervous" ? 1.55 : preset === "confident" ? 3.4 : 2.5;
  const gIdx = Math.floor(t / gazePeriod);
  const gLocal = t - gIdx * gazePeriod;
  const targetFor = (idx: number) => {
    const r1 = hash01(idx * 3, seed + 5);
    const r2 = hash01(idx * 3 + 1, seed + 11);
    const spreadX = preset === "nervous" ? 0.65 : preset === "confident" ? 0.25 : 0.38;
    const spreadY = preset === "nervous" ? 0.28 : 0.16;
    // Bias toward center so character looks grounded, not darting wildly
    const x = r1 < 0.45 ? 0 : (r1 - 0.5) * 2 * spreadX;
    const y = r2 < 0.55 ? 0 : (r2 - 0.5) * 2 * spreadY;
    return { x, y };
  };
  const prevG = targetFor(Math.max(0, gIdx - 1));
  const curG = targetFor(gIdx);
  const snapP = easeOutCubic(gLocal / 0.08);
  const lookX = prevG.x + (curG.x - prevG.x) * snapP;
  const lookY = prevG.y + (curG.y - prevG.y) * snapP;

  // Very subtle head micro-settle (zero rubbery bobbing)
  const headTilt = Math.sin(t * 0.65 + seed * 2.3) * (preset === "nervous" ? 0.014 : 0.008);

  return { breath, blink, lookX, lookY, headTilt };
}

/**
 * ONE-SHOT BEAT: Deep Realistic Sigh (`localT = t - startSec`).
 * Inhale (chest + shoulders lift, eyes close near peak) -> brief pause -> long weighted exhale + gentle tilt!
 */
export function beatSigh(localT: number, duration = 1.9, intensity = 1.0): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const p = localT / duration;

  let breath = 0;
  let shoulderY = 0;
  let headTilt = 0;
  let blink = false;
  let lookY = 0;

  if (p < 0.38) {
    // Smooth inhale
    const k = easeInOutSine(p / 0.38);
    breath = k * 1.15 * intensity;
    shoulderY = -k * 10 * intensity;
    headTilt = -k * 0.03 * intensity;
    if (p > 0.26) blink = true;
  } else if (p < 0.48) {
    // Brief breath hold at peak
    breath = 1.15 * intensity;
    shoulderY = -10 * intensity;
    headTilt = -0.03 * intensity;
    blink = true;
  } else {
    // Weighted exhale with follow-through head drop & shoulder release
    const k = easeOutCubic((p - 0.48) / 0.52);
    const recover = smoothstep(0.80, 1.0, p);
    breath = (1.15 - k * 1.65) * (1 - recover * 0.7) * intensity;
    shoulderY = (-10 + k * 18) * (1 - recover * 0.65) * intensity;
    headTilt = (-0.03 + k * 0.10) * (1 - recover * 0.55) * intensity;
    lookY = Math.sin(k * Math.PI) * 0.38 * intensity;
    if (p < 0.68) blink = true;
  }

  return {
    breath,
    headTilt,
    lookY,
    blink: blink || undefined,
    armOffsetL: [0, shoulderY],
    armOffsetR: [0, shoulderY],
  };
}

/**
 * ONE-SHOT BEAT: Crisp Startle / Flinch (`localT = t - startSec`).
 * 2-frame snappy jump + wide eyes + damped spring settle with delayed head follow-through!
 */
export function beatStartle(localT: number, duration = 0.75, intensity = 1.0): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const snap = easeOutCubic(localT / 0.07);
  const decay = 1 - smoothstep(0.10, duration, localT);
  const spring = Math.exp(-6.2 * localT) * Math.sin(localT * 18);

  // Head lags ~0.08 s behind torso (Disney overlapping action!)
  const headLag = localT > 0.06 ? Math.exp(-5.5 * (localT - 0.06)) * Math.sin((localT - 0.06) * 14) : 0;

  return {
    breath: (snap * 0.85 * decay) * intensity,
    squash: (snap * 0.045 * decay + spring * 0.015) * intensity,
    bodyLean: (-snap * 0.055 * decay) * intensity,
    headTilt: (-snap * 0.05 * decay + headLag * 0.04) * intensity,
    armOffsetL: [-12 * snap * decay * intensity, -22 * snap * decay * intensity],
    armOffsetR: [12 * snap * decay * intensity, -22 * snap * decay * intensity],
    blink: false,
  };
}

/**
 * ONE-SHOT BEAT: Restrained Natural Nod (`count` = 1 slow confirm or 2 quick nods).
 * Includes 2–3 frame upward anticipation + damped follow-through!
 */
export function beatNod(
  localT: number,
  count = 1,
  duration = 0.65,
  intensity = 1.0
): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const p = localT / duration;
  const env = Math.sin(p * Math.PI);
  // Subtle upward anticipation in first 14%, then smooth downward nod pulse(s)
  const wave =
    p < 0.14
      ? -Math.sin((p / 0.14) * Math.PI) * 0.35
      : Math.sin(((p - 0.14) / 0.86) * Math.PI * count) * env;

  return {
    headTilt: wave * 0.085 * intensity,
    lookY: wave * 0.26 * intensity,
    breath: -wave * 0.14 * intensity,
  };
}

/**
 * ONE-SHOT BEAT: Disbelief / "No" Head Shake with eyes staying locked forward.
 */
export function beatHeadShake(
  localT: number,
  duration = 0.85,
  intensity = 1.0
): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const p = localT / duration;
  const env = Math.sin(p * Math.PI);
  const osc = Math.sin(p * Math.PI * 3.5) * env;
  return {
    headShiftX: osc * 0.85 * intensity,
    headTilt: osc * 0.045 * intensity,
    // Eyes counter-track slightly so character maintains eye contact!
    lookX: -osc * 0.42 * intensity,
  };
}

/**
 * ONE-SHOT BEAT: Nervous / Confused Double Blink (classic human processing micro-expression).
 */
export function beatDoubleBlink(localT: number): CharMotionLayer {
  if (localT < 0 || localT > 0.38) return {};
  const blink = (localT >= 0.0 && localT <= 0.11) || (localT >= 0.24 && localT <= 0.35);
  return blink ? { blink: true } : {};
}

/**
 * ONE-SHOT BEAT: Horror / Shock Breath-Hold (rigid freeze with optional frightened eye darts & micro-tremble).
 */
export function beatBreathHold(
  localT: number,
  duration = 1.6,
  trembleAmt = 0.25
): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const dart = eyeSaccade(localT, [
    { t: 0.0, x: 0, y: 0 },
    { t: 0.45, x: -0.55, y: 0.08 },
    { t: 0.95, x: 0.55, y: 0.05 },
    { t: 1.35, x: 0, y: 0 },
  ]);
  return {
    breath: 0,
    headTilt: 0,
    blink: false,
    tremble: trembleAmt,
    lookX: dart.lookX,
    lookY: dart.lookY,
  };
}

/**
 * ONE-SHOT BEAT: Purposeful Lean-In / Pull-Back with 2-frame anticipation & delayed head tilt.
 */
export function beatLeanIn(
  localT: number,
  duration = 1.2,
  dir: 1 | -1 = 1,
  intensity = 1.0
): CharMotionLayer {
  if (localT < 0 || localT > duration) return {};
  const inCurve = anticipationCurve(localT, 0.10, 0.32, 0.18);
  const outFade = 1 - smoothstep(duration - 0.32, duration, localT);
  const amt = inCurve * outFade * intensity;
  // Head settles 0.10 s after torso (overlapping action)
  const headAmt = anticipationCurve(Math.max(0, localT - 0.10), 0.08, 0.30, 0.12) * outFade * intensity;

  return {
    bodyLean: dir * amt * 0.075,
    headTilt: dir * headAmt * 0.065,
    headShiftX: dir * headAmt * 0.35,
  };
}

/**
 * Cleanly composes base `DrawCharOpts` with any number of procedural `CharMotionLayer`s.
 * Additive numeric channels sum naturally; explicit `blink`, `expr`, `mouthOpen`, `tremble` override cleanly.
 */
export function composeCharMotion(
  base: DrawCharOpts,
  ...layers: CharMotionLayer[]
): DrawCharOpts {
  const out: DrawCharOpts = { ...base };
  let armLX = base.armOffsetL?.[0] ?? 0;
  let armLY = base.armOffsetL?.[1] ?? 0;
  let armRX = base.armOffsetR?.[0] ?? 0;
  let armRY = base.armOffsetR?.[1] ?? 0;

  for (const l of layers) {
    if (!l) continue;
    if (l.breath !== undefined) out.breath = (out.breath ?? 0) + l.breath;
    if (l.headTilt !== undefined) out.headTilt = (out.headTilt ?? 0) + l.headTilt;
    if (l.headShiftX !== undefined) out.headShiftX = (out.headShiftX ?? 0) + l.headShiftX;
    if (l.lookX !== undefined) out.lookX = Math.max(-1, Math.min(1, (out.lookX ?? 0) + l.lookX));
    if (l.lookY !== undefined) out.lookY = Math.max(-1, Math.min(1, (out.lookY ?? 0) + l.lookY));
    if (l.bodyLean !== undefined) out.bodyLean = (out.bodyLean ?? 0) + l.bodyLean;
    if (l.squash !== undefined) out.squash = (out.squash ?? 0) + l.squash;
    if (l.tremble !== undefined) out.tremble = Math.max(out.tremble ?? 0, l.tremble);
    if (l.armOffsetL) {
      armLX += l.armOffsetL[0];
      armLY += l.armOffsetL[1];
    }
    if (l.armOffsetR) {
      armRX += l.armOffsetR[0];
      armRY += l.armOffsetR[1];
    }
    if (l.blink !== undefined) out.blink = l.blink;
    if (l.expr !== undefined) out.expr = l.expr;
    if (l.mouthOpen !== undefined) out.mouthOpen = l.mouthOpen;
  }

  if (armLX !== 0 || armLY !== 0) out.armOffsetL = [armLX, armLY];
  if (armRX !== 0 || armRY !== 0) out.armOffsetR = [armRX, armRY];
  return out;
}
