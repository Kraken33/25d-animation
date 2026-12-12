import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import {
  autoViewFromCamera,
  createLiveCharCard,
  crowdLifeOpts,
  type CrowdSceneMood,
  type LiveCharCard,
} from "../../engine/liveChar";
import type { ArmPose, CharView, DrawCharOpts, ModernExpr } from "../../engine/modernChar";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import {
  applyCamPose,
  CAM_CURVES,
  crashZoomPunch,
  handheld,
  jumpCutPunchIn,
  reactOffsetSec,
  type CamPose,
} from "../../engine/camCraft";
import {
  beatBreathHold,
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadShake,
  beatHeadTurnArc,
  beatLeanIn,
  beatNod,
  beatSigh,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep09-bunker-remake/voice/words.json";
import {
  COMMANDER_CFG,
  GUARD_1_CFG,
  GUARD_2_CFG,
  HERO_CFG,
  makeDiverseCrowdMember,
  SCIENTIST_1_CFG,
  SCIENTIST_2_CFG,
} from "./cast";
import {
  B9,
  createEp09Screens,
  inSpan,
  isSubTop,
  paintClipboard,
  paintLabMonitor,
  paintMainBoard,
  paintOxygenBoard,
  paintScanBoard,
  paintTerminal,
  S9,
} from "./screens";
import { Ep09HudOverlays } from "./HudOverlays";
import {
  AirlockSet,
  BunkerHallSet,
  CorridorSet,
  ObservationLabSet,
  SunlitStreetSet,
  useBunkerMaterials,
} from "./BunkerWorlds";

export const EP09_FRAMES = B9.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);
const spanP = (t: number, span: readonly [number, number]) =>
  clamp01((t - span[0]) / Math.max(1e-5, span[1] - span[0]));

/** 16 diverse bunker hall residents arranged cleanly in staggered depth rows (never blocking faces!) */
const HALL_CROWD: { x: number; z: number; seed: number; scale: number }[] = [
  // Front-flank rows (leave central aisle clear for Hero, Commander & Guards)
  { x: -2.15, z: 0.25, seed: 2, scale: 1.0 },
  { x: -1.18, z: -0.25, seed: 3, scale: 0.97 },
  { x: 1.18, z: -0.20, seed: 4, scale: 1.01 },
  { x: 2.18, z: 0.30, seed: 6, scale: 0.98 },
  // Mid rows
  { x: -2.85, z: -1.55, seed: 7, scale: 1.0 },
  { x: -1.85, z: -1.75, seed: 9, scale: 0.96 },
  { x: -0.78, z: -1.65, seed: 10, scale: 1.02 },
  { x: 0.82, z: -1.70, seed: 12, scale: 0.96 },
  { x: 1.88, z: -1.60, seed: 13, scale: 1.0 },
  { x: 2.82, z: -1.50, seed: 15, scale: 0.98 },
  // Back rows beneath giant overhead LED board
  { x: -2.55, z: -3.25, seed: 16, scale: 0.98 },
  { x: -1.45, z: -3.45, seed: 18, scale: 0.96 },
  { x: -0.35, z: -3.35, seed: 19, scale: 1.01 },
  { x: 0.72, z: -3.40, seed: 21, scale: 0.97 },
  { x: 1.80, z: -3.30, seed: 22, scale: 1.0 },
  { x: 2.75, z: -3.20, seed: 24, scale: 0.98 },
];

/** Deterministic floating bunker dust motes (zero Math.random!) */
const DUST_COUNT = 54;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 7.6,
    y: 0.4 + h(2) * 4.6,
    z: -5.4 + h(3) * 9.5,
    sp: 0.16 + h(4) * 0.28,
    ph: h(5) * Math.PI * 2,
  };
});

type WorldMode = "corridor" | "hall" | "airlock" | "street" | "lab";

function worldAt(t: number): WorldMode {
  if (inSpan(t, S9.a1_corridor_run) || inSpan(t, S9.a1_door_slam)) return "corridor";
  if (t >= S9.a4_airlock_slam[0] && t < S9.a5_eyes_open[0]) return "airlock";
  if (t >= S9.a5_eyes_open[0] && t < S9.a5_lab_reveal[0]) return "street";
  if (t >= S9.a5_lab_reveal[0] && t < S9.a5_bunker_return[0]) return "lab";
  return "hall";
}

function formatBunkerTimer(t: number): string {
  if (t < B9.alarm_red) return "10:00";
  if (t < B9.timer_5min) {
    const p = clamp01((t - B9.alarm_red) / Math.max(1, B9.timer_5min - B9.alarm_red));
    const secs = Math.round(lerp(600, 305, p));
    return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  }
  if (t < B9.timer_2min) {
    const p = clamp01((t - B9.timer_5min) / Math.max(1, B9.timer_2min - B9.timer_5min));
    const secs = Math.round(lerp(300, 125, p));
    return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  }
  const p = clamp01((t - B9.timer_2min) / Math.max(1, B9.guards_drag - B9.timer_2min));
  const secs = Math.max(48, Math.round(lerp(120, 62, p)));
  return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
}

/** Deterministic camera & world choreography for all 5 Acts */
function computeShotCamera(t: number): CamPose {
  const [hx, hy] = handheld(t, 0.012);

  // ==================== ACT 1 (0.00 .. 9.80s · 7 SHOTS) ====================
  if (inSpan(t, S9.a1_hook_board)) {
    // 3-step Jump-Cut Punch-In tuned for 9:16 portrait: full 50/51 board -> tight lock on glowing red 51!
    const lt = t - S9.a1_hook_board[0];
    const jc = jumpCutPunchIn(lt, [0.55, 1.15], [1.0, 1.24, 1.56]);
    const dist = 10.6 / jc.zoom;
    const targetX = jc.stepIndex === 2 ? 0.85 : jc.stepIndex === 1 ? 0.35 : 0.0;
    return {
      pos: [targetX + hx * 0.35, 3.16 + hy * 0.3, -5.92 + dist],
      look: [targetX, 3.16, -5.92],
      fov: 42,
      roll: jc.stepIndex === 2 ? -0.02 : 0,
    };
  }
  if (inSpan(t, S9.a1_hook_hero)) {
    // Tight 60% CU of Hero's stunned face bathed in crimson alarm glow
    const p = CAM_CURVES.heavy(spanP(t, S9.a1_hook_hero));
    return {
      pos: [0.06 + hx * 0.45, 1.54 + hy * 0.35, lerp(2.65, 2.38, p)],
      look: [0.0, 1.48, 1.05],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a1_corridor_run)) {
    // True full-body side-tracking sprint camera (+X looking across -X so Hero sprints LEFT->RIGHT into closing blast door!)
    const p = spanP(t, S9.a1_corridor_run);
    const heroZ = lerp(1.95, -2.55, p);
    const stepPulse = Math.sin(((t - S9.a1_corridor_run[0]) * 2.15) * Math.PI * 4) * 0.025;
    return {
      pos: [3.35 + hx * 0.55, 1.06 + stepPulse + hy * 0.4, heroZ - 0.14],
      look: [0.0, 1.02, heroZ - 0.26],
      fov: 50,
      roll: -0.04,
    };
  }
  if (inSpan(t, S9.a1_door_slam)) {
    // Low dramatic Dutch macro as massive twin blast doors slam shut (subTop!)
    const p = CAM_CURVES.rushIn(spanP(t, S9.a1_door_slam));
    const slamT = t - (S9.a1_door_slam[0] + 0.32);
    const shake = slamT >= 0 && slamT < 0.28 ? Math.sin(slamT * 88) * (1 - slamT / 0.28) * 0.08 : 0;
    return {
      pos: [0.16 + shake, 1.02 + shake * 0.5, lerp(0.55, 0.05, p)],
      look: [0.0, 1.85, -2.95],
      fov: 48,
      roll: 0.04,
    };
  }
  if (inSpan(t, S9.a1_hall_wide)) {
    // Wide 3/4 establishing shot of Bunker Hall: Hero at foreground + overhead 50/50 board + Chekhov high dark window!
    const p = CAM_CURVES.heavy(spanP(t, S9.a1_hall_wide));
    return {
      pos: [lerp(-0.35, -0.10, p) + hx, 1.98 + hy, lerp(4.25, 3.85, p)],
      look: [0.0, 2.75, -4.8],
      fov: 54,
    };
  }
  if (inSpan(t, S9.a1_alarm_flip)) {
    // Dramatic upward tilt as crimson alarm slams on: full 51 | 09:46 board + dark SEKTOR 51 window above!
    const p = CAM_CURVES.heavy(spanP(t, S9.a1_alarm_flip));
    return {
      pos: [0.0 + hx * 0.5, lerp(2.15, 2.45, p) + hy * 0.35, lerp(3.45, 2.55, p)],
      look: [0.0, lerp(3.35, 3.72, p), -5.92],
      fov: 48,
      roll: lerp(0, -0.025, p),
    };
  }
  if (inSpan(t, S9.a1_hero_dread)) {
    // Tight 60% CU Hero looking up in dread under red alarm lights (centered framing!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a1_hero_dread));
    return {
      pos: [0.0 + hx * 0.4, 1.50 + hy * 0.35, lerp(2.62, 2.34, p)],
      look: [0.0, 1.50, 1.05],
      fov: 38,
    };
  }

  // ==================== ACT 2 (9.80 .. 32.74s · 13 SHOTS) ====================
  if (inSpan(t, S9.a2_crowd_turn)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_crowd_turn));
    return {
      pos: [lerp(-0.3, 0.35, p) + hx, 1.68 + hy, lerp(1.55, 1.15, p)],
      look: [0.0, 1.38, -2.8],
      fov: 52,
    };
  }
  if (inSpan(t, S9.a2_hero_cornered)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_hero_cornered));
    return {
      pos: [0.72 + hx * 0.5, 1.52 + hy * 0.4, lerp(0.15, 0.45, p)],
      look: [0.0, 1.44, 1.95],
      fov: 44,
    };
  }
  if (inSpan(t, S9.a2_raise_pass)) {
    // Framed cleanly on Hero + his hand physically raising the full #50 Ausweis card (+X = screen-left when cam is at -Z!)
    const p = CAM_CURVES.land(spanP(t, S9.a2_raise_pass));
    return {
      pos: [0.16 + hx * 0.35, 1.38 + hy * 0.25, lerp(-0.62, -0.32, p)],
      look: [0.18, 1.38, 1.95],
      fov: 46,
    };
  }
  if (inSpan(t, S9.a2_pass_macro)) {
    // Tight macro of Hero's full biometric ID badge (#50 · GÜLTIG · CODE S-51) — fits 100% inside 9:16! (subTop!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_pass_macro));
    return {
      pos: [0.46 + hx * 0.2, 1.36 + hy * 0.18, lerp(0.74, 0.92, p)],
      look: [0.46, 1.36, 1.88],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a2_crowd_whisper)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_crowd_whisper));
    return {
      pos: [-1.42 + hx * 0.4, 1.46 + hy * 0.35, lerp(1.45, 1.12, p)],
      look: [-1.62, 1.42, -0.15],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a2_commander_lock)) {
    // Low upward authoritative angle on Commander
    const p = CAM_CURVES.land(spanP(t, S9.a2_commander_lock));
    return {
      pos: [0.52 + hx * 0.45, 1.12 + hy * 0.3, lerp(0.45, 0.05, p)],
      look: [0.0, 1.54, -1.55],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a2_door_lock_hud)) {
    // Crisp lock-down shot on heavy steel blast bolts & glowing red lock strip!
    const p = CAM_CURVES.rushIn(spanP(t, S9.a2_door_lock_hud));
    return {
      pos: [0.0 + hx * 0.3, 1.72 + hy * 0.25, lerp(1.15, 1.65, p)],
      look: [0.0, 1.85, 4.86],
      fov: 46,
    };
  }
  if (inSpan(t, S9.a2_chekhov_window)) {
    // CHEKHOV CLUE BEAT: Slow push straight into the recessed illuminated 3D Observation Room ("SEKTOR 51 · LEITSTELLE")!
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_chekhov_window));
    return {
      pos: [lerp(-0.22, 0.18, p) + hx * 0.3, lerp(4.25, 4.95, p) + hy * 0.22, lerp(2.15, 0.45, p)],
      look: [0.0, 5.15, -6.35],
      fov: 46,
    };
  }
  if (inSpan(t, S9.a2_guards_march)) {
    // Smooth left->right side-tracking shot: Guard 1 strides through aisle scanning wristbands while residents physically step back & aside!
    const p = spanP(t, S9.a2_guards_march);
    const gx = lerp(-2.15, 1.35, p);
    return {
      pos: [gx * 0.72 + 0.18 + hx * 0.35, 1.34 + hy * 0.28, 2.25],
      look: [gx + 0.18, 1.18, -0.55],
      fov: 48,
    };
  }
  if (inSpan(t, S9.a2_scan_wrist_macro)) {
    // Macro of Guard scanning resident's green wristband (subTop!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_scan_wrist_macro));
    return {
      pos: [-0.45 + hx * 0.3, 1.18 + hy * 0.25, lerp(1.25, 0.95, p)],
      look: [-0.95, 1.05, -0.2],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a2_scan_board_50)) {
    // Diegetic Scan Board filling up to 50 / 50 ALLE AUSWEISE GÜLTIG — 100% unobstructed & centered!
    const p = CAM_CURVES.land(spanP(t, S9.a2_scan_board_50));
    return {
      pos: [lerp(0.85, 0.35, p) + hx * 0.25, 2.35 + hy * 0.2, -0.75],
      look: [-4.34, 2.35, -0.75],
      fov: 44,
    };
  }
  if (inSpan(t, S9.a2_baffled_react)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_baffled_react));
    return {
      pos: [-0.12 + hx * 0.35, 1.52 + hy * 0.25, lerp(0.55, 0.32, p)],
      look: [0.0, 1.50, -1.55],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a2_timer_5min)) {
    // Full overhead LED board showing 51 PERSONEN | 05:00 cleanly inside 9:16!
    const p = CAM_CURVES.heavy(spanP(t, S9.a2_timer_5min));
    return {
      pos: [0.65 + hx * 0.35, 2.95 + hy * 0.25, lerp(2.25, 1.25, p)],
      look: [0.45, 3.15, -5.92],
      fov: 44,
    };
  }

  // ==================== ACT 3 (32.74 .. 49.38s · 11 SHOTS · MID-ANOMALY!) ====================
  if (inSpan(t, S9.a3_hero_shout)) {
    const p = CAM_CURVES.land(spanP(t, S9.a3_hero_shout));
    return {
      pos: [0.14 + hx * 0.45, 1.44 + hy * 0.3, lerp(0.16, 0.42, p)],
      look: [0.0, 1.36, 1.95],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a3_count_1)) {
    const p = CAM_CURVES.whip(spanP(t, S9.a3_count_1));
    return {
      pos: [lerp(-2.1, 2.0, p), 1.54, 1.45],
      look: [lerp(-1.8, 1.8, p), 1.20, -1.75],
      fov: 46,
    };
  }
  if (inSpan(t, S9.a3_count_2)) {
    // High isometric aerial sweep across all rows!
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_count_2));
    return {
      pos: [lerp(2.4, -2.2, p), 4.65, 2.35],
      look: [0.0, 1.15, -1.65],
      fov: 52,
    };
  }
  if (inSpan(t, S9.a3_hero_freeze)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_hero_freeze));
    return {
      pos: [-0.08 + hx * 0.28, 1.48 + hy * 0.2, lerp(0.24, 0.48, p)],
      look: [0.0, 1.38, 1.95],
      fov: 38,
    };
  }
  if (inSpan(t, S9.a3_count_proof_50)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_count_proof_50));
    return {
      pos: [0.0 + hx * 0.4, 4.9, lerp(2.2, 1.65, p)],
      look: [0.0, 1.1, -1.7],
      fov: 54,
    };
  }
  if (inSpan(t, S9.a3_monitor_51_punch)) {
    // 3-step Jump-Cut Punch-In straight onto stubborn red "51" (9:16 tuned + subTop)!
    const lt = t - S9.a3_monitor_51_punch[0];
    const jc = jumpCutPunchIn(lt, [0.42, 0.86], [1.0, 1.28, 1.62]);
    const dist = 6.9 / jc.zoom;
    return {
      pos: [-0.94 + hx * 0.25, 2.98 + hy * 0.25, -5.92 + dist],
      look: [-0.98, 2.96, -5.92],
      fov: 40,
      roll: jc.stepIndex === 2 ? 0.025 : 0,
    };
  }
  if (inSpan(t, S9.a3_window_glint)) {
    // Chekhov reminder: full "SEKTOR 51 · LEITSTELLE" plaque + glowing 3D room & white silhouettes!
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_window_glint));
    return {
      pos: [0.12 + hx * 0.3, 4.65 + hy * 0.2, lerp(1.15, 0.25, p)],
      look: [0.0, 5.12, -5.92],
      fov: 42,
    };
  }
  if (inSpan(t, S9.a3_cmd_rush)) {
    const p = CAM_CURVES.land(spanP(t, S9.a3_cmd_rush));
    const cx = lerp(-0.35, 2.25, p);
    return {
      pos: [cx - 0.15, 1.44, -0.35],
      look: [cx + 0.55, 1.32, -2.15],
      fov: 48,
    };
  }
  if (inSpan(t, S9.a3_terminal_type)) {
    // Clean 9:16 macro on Commander's admin terminal (subTop sits cleanly above top bezel!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_terminal_type));
    return {
      pos: [lerp(0.18, 0.44, p) + hx * 0.2, 1.68 + hy * 0.18, -2.15],
      look: [3.39, 1.72, -2.15],
      fov: 44,
    };
  }
  if (inSpan(t, S9.a3_access_denied)) {
    // Crash-Zoom Impact Slam onto full-width red ZUGRIFF VERWEIGERT (subTop!)
    const cz = crashZoomPunch(t - S9.a3_access_denied[0], 3.75, 2.86, {
      mode: "impact",
      windupDur: 0.16,
      rushDur: 0.16,
      shakeAmp: 0.048,
    });
    return {
      pos: [3.39 - cz.distance + cz.shake[0], 1.68 + cz.shake[1], -2.15],
      look: [3.39, 1.72, -2.15],
      fov: 44,
      roll: cz.shake[0] * 0.5,
    };
  }
  if (inSpan(t, S9.a3_cmd_shock)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a3_cmd_shock));
    return {
      pos: [2.72 + hx * 0.3, 1.48 + hy * 0.2, lerp(-0.62, -0.84, p)],
      look: [2.25, 1.36, -2.12],
      fov: 40,
    };
  }

  // ==================== ACT 4 (49.38 .. 75.18s · 14 SHOTS · AIRLOCK & SILENCE!) ====================
  if (inSpan(t, S9.a4_timer_2min)) {
    const p = CAM_CURVES.rushIn(spanP(t, S9.a4_timer_2min));
    return {
      pos: [0.88 + hx * 0.55, 2.88 + hy * 0.35, lerp(-0.1, -1.35, p)],
      look: [0.95, 3.12, -5.92],
      fov: 40,
      roll: -0.035,
    };
  }
  if (inSpan(t, S9.a4_crowd_panic)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_crowd_panic));
    return {
      pos: [lerp(-0.4, 0.4, p) + hx * 1.4, 1.58 + hy * 1.2, lerp(2.1, 1.4, p)],
      look: [0.0, 1.4, -1.8],
      fov: 52,
      roll: 0.055,
    };
  }
  if (inSpan(t, S9.a4_accuser_yell)) {
    const p = CAM_CURVES.land(spanP(t, S9.a4_accuser_yell));
    return {
      pos: [-0.95 + hx * 0.65, 1.44 + hy * 0.45, lerp(1.58, 1.28, p)],
      look: [-1.18, 1.32, -0.25],
      fov: 40,
      roll: -0.035,
    };
  }
  if (inSpan(t, S9.a4_hero_plead)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_hero_plead));
    return {
      pos: [-0.12 + hx * 0.55, 1.44 + hy * 0.4, lerp(0.18, 0.42, p)],
      look: [0.0, 1.34, 1.95],
      fov: 40,
      roll: 0.025,
    };
  }
  if (inSpan(t, S9.a4_guards_grab)) {
    const p = CAM_CURVES.land(spanP(t, S9.a4_guards_grab));
    return {
      pos: [0.32 + hx * 1.0, 1.28 + hy * 0.75, lerp(-0.55, 0.55, p)],
      look: [0.0, 1.34, lerp(1.95, 3.15, p)],
      fov: 52,
      roll: -0.055,
    };
  }
  if (inSpan(t, S9.a4_airlock_slam)) {
    // Inside dark airlock as Hero tumbles back
    const p = CAM_CURVES.land(spanP(t, S9.a4_airlock_slam));
    return {
      pos: [0.42 + hx * 1.1, 1.28 + hy * 0.7, lerp(-1.35, -1.05, p)],
      look: [0.0, 1.32, 0.55],
      fov: 48,
      roll: 0.06,
    };
  }
  if (inSpan(t, S9.a4_cold_crowd_glass)) {
    // Reverse POV from inside airlock through thick glass at motionless cold crowd!
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_cold_crowd_glass));
    return {
      pos: [0.0 + hx * 0.35, 1.52 + hy * 0.25, lerp(-0.55, 0.35, p)],
      look: [0.0, 1.48, 3.2],
      fov: 46,
    };
  }
  if (inSpan(t, S9.a4_hero_trapped)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_hero_trapped));
    return {
      pos: [-0.14 + hx * 0.35, 1.44 + hy * 0.28, lerp(1.72, 1.48, p)],
      look: [0.0, 1.36, 0.05],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a4_oxygen_hud)) {
    // Clean full-width 9:16 macro on glowing crimson SAUERSTOFFSTOPP panel (subTop!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_oxygen_hud));
    return {
      pos: [lerp(-1.62, -1.38, p) + hx * 0.22, 1.98 + hy * 0.18, 0.10],
      look: [1.79, 2.02, 0.10],
      fov: 48,
    };
  }
  if (inSpan(t, S9.a4_hero_bang_glass)) {
    // Dutch-angle frantic hammering on glass with synchronized 4-thump impact shakes + cold crowd visible through glass!
    let shk = 0;
    for (const dt of [0.22, 0.72, 1.22, 1.72]) {
      const d = t - (B9.fist_bang + dt);
      if (d >= 0 && d < 0.22) shk = Math.max(shk, (1 - d / 0.22) ** 2 * 0.09);
    }
    const sign = Math.floor(t * 30) % 2 === 0 ? 1 : -1;
    return {
      pos: [0.68 + sign * shk + hx * 0.7, 1.42 + hy * 0.55, -0.95],
      look: [0.0, 1.48, 1.65],
      fov: 46,
      roll: -0.055 + sign * shk * 0.45,
    };
  }
  if (inSpan(t, S9.a4_count_543)) {
    const p = spanP(t, S9.a4_count_543);
    if (p < 0.33 || (p >= 0.66 && p < 0.85)) {
      return {
        pos: [-1.46 + hx * 0.22, 1.98 + hy * 0.18, 0.10],
        look: [1.79, 2.02, 0.10],
        fov: 48,
      };
    }
    return {
      pos: [0.08 + hx * 0.45, 1.46 + hy * 0.3, 1.54],
      look: [0.0, 1.38, 0.05],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a4_outer_door_open)) {
    // Low angle watching heavy outer steel doors hiss & slide apart into blinding golden light!
    const p = CAM_CURVES.heavy(spanP(t, S9.a4_outer_door_open));
    return {
      pos: [0.0 + hx * 0.35, 1.18 + hy * 0.28, lerp(1.42, 0.92, p)],
      look: [0.0, 1.52, -1.95],
      fov: 52,
    };
  }
  if (inSpan(t, S9.a4_eyes_shut) || inSpan(t, S9.a4_silence_hold)) {
    // Tight CU Hero squeezing eyes shut -> slow breath-held push through 1.05s total silence!
    const p = CAM_CURVES.heavy(
      clamp01((t - S9.a4_eyes_shut[0]) / (S9.a4_silence_hold[1] - S9.a4_eyes_shut[0]))
    );
    return {
      pos: [0.0, 1.46, lerp(-1.58, -1.32, p)],
      look: [0.0, 1.38, 0.05],
      fov: 38,
    };
  }

  // ==================== ACT 5 (75.18 .. 105.92s · 11 SHOTS · TWIST & LOOP TAIL!) ====================
  if (inSpan(t, S9.a5_eyes_open)) {
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_eyes_open));
    return {
      pos: [0.14 + hx * 0.25, 1.50 + hy * 0.2, lerp(-0.08, 0.28, p)],
      look: [0.0, 1.44, -1.75],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a5_sky_reveal)) {
    // Sweeping upward reveal from sunlit European roofs & lush treetops -> dazzling azure sky, painterly clouds & golden sun!
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_sky_reveal));
    return {
      pos: [-0.45 + hx * 0.25, lerp(1.55, 1.45, p) + hy * 0.18, -0.15],
      look: [lerp(-0.2, 2.0, p), lerp(3.4, 10.8, p), lerp(9.5, 16.5, p)],
      fov: 56,
    };
  }
  if (inSpan(t, S9.a5_street_wide)) {
    // Cinematic sunlit boulevard establishing shot: detailed cars cruising in foreground, stunned Hero outside warm timber Research Institute, lush trees, streetlamp & blue sky!
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_street_wide));
    return {
      pos: [lerp(2.75, 1.45, p) + hx * 0.22, 1.85 + hy * 0.16, lerp(4.85, 4.15, p)],
      look: [lerp(-0.45, -0.25, p), 1.95, -2.65],
      fov: 52,
    };
  }
  if (inSpan(t, S9.a5_hero_looks_up)) {
    // Hero in lower foreground outside timber doorway looking straight up at the giant recessed dark tinted Observation Window & faint observer silhouettes!
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_hero_looks_up));
    return {
      pos: [0.42 + hx * 0.25, 1.52, lerp(1.65, 2.35, p)],
      look: [0.0, lerp(2.05, 4.65, p), -2.65],
      fov: 52,
    };
  }
  if (inSpan(t, S9.a5_lab_reveal)) {
    // Chekhov Payoff: BOTH sterile white-coat scientists cleanly inside 9:16 in front of live bunker CCTV!
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_lab_reveal));
    return {
      pos: [lerp(-0.32, 0.26, p) + hx * 0.25, 1.62 + hy * 0.18, lerp(3.05, 2.65, p)],
      look: [0.0, 1.52, -1.72],
      fov: 50,
    };
  }
  if (inSpan(t, S9.a5_clipboard_macro)) {
    // Full-width readable overhead macro on Scientist 1's clipboard (subTop sits cleanly above!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_clipboard_macro));
    return {
      pos: [-0.95 + hx * 0.12, lerp(2.74, 2.48, p), lerp(0.14, 0.02, p)],
      look: [-0.95, 1.12, -0.78],
      fov: 44,
    };
  }
  if (inSpan(t, S9.a5_red_button_press)) {
    // Crash-Zoom onto glossy RED RESET BUTTON + descending Scientist hand! (subTop!)
    const cz = crashZoomPunch(t - S9.a5_red_button_press[0], 1.98, 1.32, {
      mode: "impact",
      windupDur: 0.22,
      rushDur: 0.18,
      shakeAmp: 0.038,
    });
    return {
      pos: [0.98 + cz.shake[0], 1.32 + cz.distance * 0.45 + cz.shake[1], -0.75 + cz.distance * 0.85],
      look: [0.98, 1.28, -0.75],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a5_bunker_return)) {
    const p = CAM_CURVES.land(spanP(t, S9.a5_bunker_return));
    return {
      pos: [0.0 + hx * 0.9, 1.82 + hy * 0.6, lerp(2.85, 2.05, p)],
      look: [0.0, 1.68, -2.5],
      fov: 52,
      roll: -0.035,
    };
  }
  if (inSpan(t, S9.a5_screen_49)) {
    // Full-column shot of giant overhead board rolling PLÄTZE: 50 -> 49! (subTop!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_screen_49));
    return {
      pos: [-0.94 + hx * 0.22, 3.16 + hy * 0.18, lerp(-1.35, -1.78, p)],
      look: [-0.96, 3.16, -5.92],
      fov: 40,
    };
  }
  if (inSpan(t, S9.a5_screen_50)) {
    // Smooth glide across to full-width MENSCHEN: 50! (subTop!)
    const p = CAM_CURVES.heavy(spanP(t, S9.a5_screen_50));
    return {
      pos: [lerp(-0.15, 0.94, p) + hx * 0.22, 3.16 + hy * 0.18, -1.62],
      look: [lerp(-0.10, 0.96, p), 3.16, -5.92],
      fov: 40,
    };
  }
  // a5_loop_tail: Slow haunting pullback framing BOTH the 49/50 LED board + terrified crowd below!
  const p = CAM_CURVES.heavy(spanP(t, S9.a5_loop_tail));
  return {
    pos: [0.0 + hx * 0.2, lerp(2.65, 2.45, p) + hy * 0.15, lerp(0.55, 2.95, p)],
    look: [0.0, lerp(2.85, 2.25, p), -4.8],
    fov: 52,
  };
}

const Ep09Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const { mats, dispose: disposeWorldMats } = useBunkerMaterials();
  const screens = useMemo(() => createEp09Screens(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    [shadowTex]
  );

  // Create flat2D 3x-supersampled Bezier live character cards!
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.24, true);
    const commander = createLiveCharCard(COMMANDER_CFG, 0.24, true);
    const guard1 = createLiveCharCard(GUARD_1_CFG, 0.24, true);
    const guard2 = createLiveCharCard(GUARD_2_CFG, 0.24, true);
    const sci1 = createLiveCharCard(SCIENTIST_1_CFG, 0.24, true);
    const sci2 = createLiveCharCard(SCIENTIST_2_CFG, 0.24, true);
    const crowd = HALL_CROWD.map((c) => createLiveCharCard(makeDiverseCrowdMember(c.seed), 0.24, true));
    return { hero, commander, guard1, guard2, sci1, sci2, crowd };
  }, []);

  useEffect(() => {
    return () => {
      disposeWorldMats();
      screens.dispose();
      shadowTex.dispose();
      shadowMat.dispose();
      cards.hero.dispose();
      cards.commander.dispose();
      cards.guard1.dispose();
      cards.guard2.dispose();
      cards.sci1.dispose();
      cards.sci2.dispose();
      cards.crowd.forEach((c) => c.dispose());
    };
  }, [disposeWorldMats, screens, shadowTex, shadowMat, cards]);

  // Deterministic floating dust geometry
  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_COUNT * 3);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  // Determine active world & lighting mood
  const world = worldAt(t);
  const alarmOn =
    (t >= B9.alarm_red && t < B9.silence_drop_start) ||
    t >= B9.bunker_loop ||
    inSpan(t, S9.a1_hook_board) ||
    inSpan(t, S9.a1_hook_hero);

  const klausMood: KlausMood =
    world === "street"
      ? "golden_street"
      : world === "lab"
      ? "living_room"
      : alarmOn
      ? "warm_bunker"
      : "cold_shock";

  // Sync Klaus shader uniforms & fog synchronously BEFORE render (calibrated to ep01 vivid color contrast!)
  setKlausMood(klausMood);
  const bgHex =
    world === "street"
      ? "#1e80e6"
      : world === "lab"
      ? "#0b1a2e"
      : world === "corridor"
      ? "#240c0a"
      : alarmOn
      ? "#20060a"
      : "#0c1d24";
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(
    world === "street" ? "#8cc8f8" : bgHex,
    world === "street" ? 0.005 : world === "lab" ? 0.012 : 0.026
  );

  // Apply deterministic camCraft pose
  const camPose = computeShotCamera(t);
  applyCamPose(camera, camPose);

  // Update deterministic dust motes
  const dustAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < DUST_COUNT; i++) {
    const s = DUST_SEEDS[i];
    dustAttr.setXYZ(
      i,
      s.x + Math.sin(t * s.sp + s.ph) * 0.25,
      0.35 + ((s.y + t * s.sp * 0.14) % 4.6),
      s.z + Math.cos(t * s.sp * 0.8 + s.ph) * 0.22
    );
  }
  dustAttr.needsUpdate = true;

  // ==================== UPDATE DIEGETIC 3D SCREENS ====================
  if (inSpan(t, S9.a1_hook_board)) {
    const rollP = clamp01((t - 0.62) / 0.72);
    paintMainBoard(screens.mainBoard, { mode: "hook_50_51", t, rollP });
  } else if (inSpan(t, S9.a1_hall_wide)) {
    paintMainBoard(screens.mainBoard, { mode: "normal_50", t });
  } else if (t >= B9.bunker_loop) {
    const rollP = inSpan(t, S9.a5_bunker_return)
      ? 0
      : clamp01((t - (S9.a5_screen_49[0] + 0.55)) / 0.85);
    paintMainBoard(screens.mainBoard, {
      mode: "loop_49_50",
      t,
      rollP,
      highlight50: t >= S9.a5_screen_50[0],
    });
  } else {
    paintMainBoard(screens.mainBoard, {
      mode: "alarm_51",
      t,
      timerText: formatBunkerTimer(t),
    });
  }

  if (t >= S9.a2_guards_march[0] && t <= S9.a2_timer_5min[1]) {
    const p = clamp01((t - S9.a2_guards_march[0]) / Math.max(0.5, S9.a2_scan_board_50[0] + 1.2 - S9.a2_guards_march[0]));
    paintScanBoard(screens.scanBoard, Math.round(12 + 38 * p), t);
  }
  if (t >= S9.a3_cmd_rush[0] && t <= S9.a3_cmd_shock[1]) {
    const denied = t >= S9.a3_access_denied[0];
    paintTerminal(
      screens.terminal,
      denied ? "denied" : "typing",
      spanP(t, S9.a3_terminal_type),
      t
    );
  }
  if (world === "airlock") {
    const secsLeft =
      t < B9.oxygen_10
        ? 10
        : Math.max(
            2.2,
            10 - (t - B9.oxygen_10) * 0.92
          );
    paintOxygenBoard(screens.oxygenBoard, secsLeft, t);
  }
  if (world === "lab") {
    paintLabMonitor(screens.labMonitor, t, t >= B9.red_button + 0.7 ? "loop" : "normal");
    paintClipboard(screens.clipboard, clamp01((t - (S9.a5_clipboard_macro[0] + 0.25)) / 2.6));
  }

  // ==================== WORLD PROP ANIMATION PARAMETERS ====================
  const corridorDoorOpen = inSpan(t, S9.a1_corridor_run)
    ? lerp(0.85, 0.22, CAM_CURVES.heavy(spanP(t, S9.a1_corridor_run)))
    : inSpan(t, S9.a1_door_slam)
    ? lerp(0.22, 0.0, CAM_CURVES.rushIn(clamp01(spanP(t, S9.a1_door_slam) / 0.42)))
    : 0;

  // Chekhov white-coat glint behind high dark gallery window in Act 1 alarm, Act 2 observation beat & Act 3 glint!
  const windowSilhouetteAlpha = inSpan(t, S9.a1_alarm_flip)
    ? 0.22 * Math.sin(spanP(t, S9.a1_alarm_flip) * Math.PI)
    : inSpan(t, S9.a2_chekhov_window)
    ? 0.26 * Math.sin(spanP(t, S9.a2_chekhov_window) * Math.PI)
    : inSpan(t, S9.a3_window_glint)
    ? 0.36 * Math.sin(spanP(t, S9.a3_window_glint) * Math.PI)
    : 0;

  const doorLocked = t >= B9.commander_order + 0.45;
  const outerDoorOpen = inSpan(t, S9.a4_outer_door_open)
    ? CAM_CURVES.heavy(spanP(t, S9.a4_outer_door_open)) * 0.82
    : t >= S9.a4_eyes_shut[0] && world === "airlock"
    ? 0.92
    : 0.0;
  const redBtnPress = inSpan(t, S9.a5_red_button_press)
    ? CAM_CURVES.rushIn(clamp01((t - (B9.red_button + 0.45)) / 0.28))
    : 0;

  // ==================== CHARACTER PLACEMENT & DISNEY ACTING ====================
  // Helper: billboard Y yaw toward camera
  const yawToCam = (x: number, z: number) => Math.atan2(camPose.pos[0] - x, camPose.pos[2] - z);

  // --- HERO ("Du") ---
  let heroVisible = true;
  let heroPos: [number, number, number] = [0, 0, 1.05];
  let heroFacingYaw = 0;
  let heroOpts: DrawCharOpts = { view: "front", expr: "neutral", armPose: "idle", liveTime: t, liveSeed: 1 };

  let heroFlightAmt = 0;
  if (world === "corridor") {
    if (inSpan(t, S9.a1_corridor_run)) {
      const p = spanP(t, S9.a1_corridor_run);
      const runPhase = ((t - S9.a1_corridor_run[0]) * 2.15) % 1;
      heroFlightAmt = Math.max(0, Math.sin((runPhase * 4 - 0.35) * Math.PI));
      heroPos = [0.0, 0, lerp(1.95, -2.55, p)];
      heroOpts = {
        view: "profile",
        facing: 1,
        expr: "angry_panic",
        mouthOpen: 0.38,
        armPose: "idle",
        walkPhase: runPhase,
        runIntensity: 1.0, // Full athletic 4-phase sprint: bent pumping arms, high heel kick, flight arc!
        bodyLean: 0.18,
        headTilt: -0.06,
        liveTime: t,
        liveSeed: 1,
      };
    } else {
      heroVisible = false; // Low macro focused purely on steel blast door slamming shut
    }
  } else if (world === "hall") {
    if (inSpan(t, S9.a1_hook_board) || inSpan(t, S9.a2_door_lock_hud) || inSpan(t, S9.a2_chekhov_window) || inSpan(t, S9.a2_scan_board_50) || inSpan(t, S9.a2_timer_5min) || inSpan(t, S9.a3_monitor_51_punch) || inSpan(t, S9.a3_window_glint) || inSpan(t, S9.a3_terminal_type) || inSpan(t, S9.a3_access_denied) || inSpan(t, S9.a4_timer_2min) || t >= B9.bunker_loop) {
      heroVisible = false;
    } else if (inSpan(t, S9.a1_hook_hero)) {
      heroPos = [0, 0, 1.05];
      heroOpts = composeCharMotion(
        { view: "front", expr: "shock", mouthOpen: 0.42, armPose: "idle" },
        idlePersonality(t, "nervous", 11),
        beatStartle(t - (S9.a1_hook_hero[0] + 0.12), 0.55, 1.0)
      );
    } else if (inSpan(t, S9.a1_hall_wide)) {
      heroPos = [0, 0, 1.55];
      heroOpts = composeCharMotion(
        { view: "back_three_quarter", facing: 1, expr: "relieved_squeeze", armPose: "idle" },
        idlePersonality(t, "calm", 12),
        beatSigh(t - (S9.a1_hall_wide[0] + 0.05), 0.6, 0.8)
      );
    } else if (inSpan(t, S9.a1_alarm_flip)) {
      heroPos = [0, 0, 1.55];
      heroOpts = composeCharMotion(
        { view: "back_three_quarter", facing: 1, expr: "shock", armPose: "idle" },
        idlePersonality(t, "nervous", 13),
        beatStartle(t - (S9.a1_alarm_flip[0] + 0.10), 0.65, 1.0)
      );
    } else if (inSpan(t, S9.a1_hero_dread)) {
      heroPos = [0, 0, 1.05];
      heroOpts = composeCharMotion(
        { view: "front", expr: "nervous", mouthOpen: 0.18, armPose: "idle" },
        idlePersonality(t, "nervous", 14),
        beatHeadTurnArc(t - (S9.a1_hero_dread[0] + 0.25), -1, 1, 0.55),
        eyeSaccade(t, [
          { t: S9.a1_hero_dread[0], x: 0, y: -0.55 },
          { t: S9.a1_hero_dread[0] + 0.85, x: 0.45, y: -0.1 },
        ])
      );
    } else if (inSpan(t, S9.a2_raise_pass) || inSpan(t, S9.a2_pass_macro)) {
      heroPos = [0, 0, 1.95];
      const raiseP = CAM_CURVES.land(clamp01((t - S9.a2_raise_pass[0]) / 0.58));
      heroOpts = composeCharMotion(
        { view: "front", expr: "sad_plead", mouthOpen: 0.32, armPose: "hold_pass", actionPhase: Math.max(0.05, raiseP) },
        idlePersonality(t, "nervous", 21),
        beatLeanIn(t - (S9.a2_raise_pass[0] + 0.15), 0.9, 1, 0.8)
      );
    } else if (inSpan(t, S9.a3_hero_shout)) {
      heroPos = [0, 0, 1.95];
      heroOpts = composeCharMotion(
        { view: "front", expr: "furious_shout", mouthOpen: 0.65, armPose: "raise_right" },
        idlePersonality(t, "confident", 31),
        beatLeanIn(t - (S9.a3_hero_shout[0] + 0.12), 0.85, 1, 1.0)
      );
    } else if (inSpan(t, S9.a3_hero_freeze)) {
      heroPos = [0, 0, 1.95];
      heroOpts = composeCharMotion(
        { view: "front", expr: "awe_gasp", mouthOpen: 0.35, armPose: "idle" },
        idlePersonality(t, "frozen", 32),
        beatDoubleTake(t - (S9.a3_hero_freeze[0] + 0.22), 1, 1.25, 1.0)
      );
    } else if (inSpan(t, S9.a4_hero_plead)) {
      heroPos = [0, 0, 1.95];
      heroOpts = composeCharMotion(
        { view: "front", expr: "sad_plead", mouthOpen: 0.55, armPose: "plead" },
        idlePersonality(t, "nervous", 41),
        beatHeadShake(t - (S9.a4_hero_plead[0] + 0.2), 0.85, 1.0)
      );
    } else if (inSpan(t, S9.a4_guards_grab)) {
      const p = CAM_CURVES.land(spanP(t, S9.a4_guards_grab));
      heroPos = [0, 0, lerp(1.95, 3.25, p)];
      heroOpts = { view: "front", expr: "angry_panic", mouthOpen: 0.65, armPose: "tumble_back", bodyLean: -0.14, liveTime: t, liveSeed: 42 };
    } else {
      heroPos = [0, 0, 1.95];
      heroOpts = composeCharMotion(
        { view: "front", expr: "nervous", armPose: "idle" },
        idlePersonality(t, "nervous", 22)
      );
    }
  } else if (world === "airlock") {
    const countPanelCut =
      inSpan(t, S9.a4_count_543) &&
      (spanP(t, S9.a4_count_543) < 0.33 ||
        (spanP(t, S9.a4_count_543) >= 0.66 && spanP(t, S9.a4_count_543) < 0.85));
    if (
      inSpan(t, S9.a4_cold_crowd_glass) ||
      inSpan(t, S9.a4_oxygen_hud) ||
      inSpan(t, S9.a4_outer_door_open) ||
      countPanelCut
    ) {
      heroVisible = false;
    } else if (inSpan(t, S9.a4_airlock_slam)) {
      const p = CAM_CURVES.land(spanP(t, S9.a4_airlock_slam));
      heroPos = [0, 0, lerp(0.95, 0.05, p)];
      heroOpts = { view: "front", expr: "shock", mouthOpen: 0.6, armPose: "tumble_back", bodyLean: -0.16, liveTime: t, liveSeed: 45 };
    } else if (inSpan(t, S9.a4_hero_bang_glass)) {
      heroPos = [0, 0, 0.92];
      const bangCycle = Math.sin((t - B9.fist_bang) * Math.PI * 4.0);
      heroOpts = {
        view: "back_three_quarter",
        facing: 1,
        expr: "furious_shout",
        armPose: "plead",
        bodyLean: 0.08 + bangCycle * 0.06,
        armOffsetR: [0, bangCycle * 28],
        armOffsetL: [0, -bangCycle * 24],
        liveTime: t,
        liveSeed: 46,
      };
    } else if (inSpan(t, S9.a4_eyes_shut) || inSpan(t, S9.a4_silence_hold)) {
      heroPos = [0, 0, 0.05];
      heroOpts = composeCharMotion(
        { view: "front", expr: "eyes_closed", mouthOpen: 0.0, armPose: "idle" },
        idlePersonality(t, "frozen", 47),
        beatBreathHold(t - (S9.a4_eyes_shut[0] + 0.1), 2.8)
      );
    } else {
      heroPos = [0, 0, 0.05];
      heroOpts = composeCharMotion(
        { view: "front", expr: "sad_plead", mouthOpen: 0.35, armPose: "hold_both" },
        idlePersonality(t, "nervous", 48)
      );
    }
  } else if (world === "street") {
    heroPos = [0, 0.12, -1.65];
    if (inSpan(t, S9.a5_eyes_open)) {
      const opened = t > S9.a5_eyes_open[0] + 0.38;
      heroOpts = composeCharMotion(
        { view: "front", expr: opened ? "awe_gasp" : "eyes_closed", mouthOpen: opened ? 0.28 : 0, armPose: "idle" },
        idlePersonality(t, "calm", 51),
        beatDoubleBlink(t - (S9.a5_eyes_open[0] + 0.32))
      );
    } else if (inSpan(t, S9.a5_hero_looks_up)) {
      heroOpts = composeCharMotion(
        { view: "back_three_quarter", facing: 1, expr: "awe_gasp", armPose: "idle" },
        idlePersonality(t, "calm", 52),
        beatHeadTurnArc(t - (S9.a5_hero_looks_up[0] + 0.2), -1, 1, 0.7)
      );
    } else {
      heroOpts = composeCharMotion(
        { view: "front", expr: "awe_gasp", mouthOpen: 0.22, armPose: "idle" },
        idlePersonality(t, "calm", 53)
      );
    }
  } else {
    heroVisible = false;
  }

  if (heroVisible) {
    cards.hero.update(heroOpts);
  }

  // --- COMMANDER & GUARDS (Hall + Airlock) ---
  let cmdVisible =
    world === "hall" &&
    !inSpan(t, S9.a1_hook_board) &&
    !inSpan(t, S9.a1_hook_hero) &&
    !inSpan(t, S9.a3_terminal_type) &&
    !inSpan(t, S9.a3_access_denied);
  const isAerialCount = inSpan(t, S9.a3_count_2) || inSpan(t, S9.a3_count_proof_50);
  let cmdPos: [number, number, number] = [0.0, 0, -1.55];
  let cmdOpts: DrawCharOpts = composeCharMotion(
    { view: "front", expr: "angry_scowl", armPose: "hips", cameraPitch: isAerialCount ? 0.56 : 0 },
    idlePersonality(t, "confident", 61)
  );

  if (inSpan(t, S9.a2_commander_lock)) {
    cmdOpts = composeCharMotion(
      { view: "front", expr: "angry_scowl", mouthOpen: 0.42, armPose: "point" },
      idlePersonality(t, "confident", 62),
      beatNod(t - (S9.a2_commander_lock[0] + 0.35), 0.55)
    );
  } else if (inSpan(t, S9.a2_baffled_react)) {
    cmdOpts = composeCharMotion(
      { view: "front", expr: "shock", mouthOpen: 0.22, armPose: "idle" },
      idlePersonality(t, "nervous", 63),
      beatDoubleBlink(t - (S9.a2_baffled_react[0] + 0.45))
    );
  } else if (inSpan(t, S9.a3_cmd_rush)) {
    const p = CAM_CURVES.land(spanP(t, S9.a3_cmd_rush));
    cmdPos = [lerp(-0.35, 2.25, p), 0, -2.15];
    cmdOpts = {
      view: "profile",
      facing: 1,
      expr: "angry_scowl",
      armPose: "idle",
      walkPhase: ((t - S9.a3_cmd_rush[0]) * 1.95) % 1,
      runIntensity: 0.45,
      bodyLean: 0.12,
      liveTime: t,
      liveSeed: 64,
    };
  } else if (inSpan(t, S9.a3_cmd_shock)) {
    cmdPos = [2.25, 0, -2.12];
    cmdOpts = composeCharMotion(
      {
        view: "front",
        expr: "shock",
        mouthOpen: 0.46,
        armPose: "idle",
      },
      idlePersonality(t, "nervous", 65),
      beatStartle(t - (S9.a3_cmd_shock[0] + 0.12), 0.6, 1.0)
    );
  } else if (t >= B9.bunker_loop) {
    cmdPos = [0.0, 0, -1.65];
    cmdOpts = composeCharMotion(
      { view: "front", expr: "shock", mouthOpen: 0.42, armPose: "idle" },
      idlePersonality(t, "nervous", 66)
    );
  }
  if (cmdVisible) cards.commander.update(cmdOpts);

  // Guards 1 & 2
  const guardsVisible =
    world === "hall" &&
    !inSpan(t, S9.a1_hook_board) &&
    !inSpan(t, S9.a1_hook_hero) &&
    !inSpan(t, S9.a3_terminal_type) &&
    !inSpan(t, S9.a3_access_denied);
  let g1Pos: [number, number, number] = [-1.45, 0, -2.45];
  let g2Pos: [number, number, number] = [1.45, 0, -2.45];
  let g1Opts: DrawCharOpts = { ...idlePersonality(t, "confident", 71), view: "front", expr: "deadpan", armPose: "idle" };
  let g2Opts: DrawCharOpts = { ...idlePersonality(t, "confident", 72), view: "front", expr: "deadpan", armPose: "idle" };

  if (inSpan(t, S9.a2_guards_march)) {
    // Guard 1 marches cleanly LEFT->RIGHT in true profile with biometric scanner while Guard 2 checks background row!
    const p = spanP(t, S9.a2_guards_march);
    const gx = lerp(-2.15, 1.35, p);
    const walkCyc = ((t - S9.a2_guards_march[0]) * 1.48) % 1;
    g1Pos = [gx, 0, -0.55];
    g2Pos = [lerp(2.4, 0.4, p), 0, -2.55];
    g1Opts = {
      view: "profile",
      facing: 1,
      expr: "angry_scowl",
      armPose: "hold_phone",
      walkPhase: walkCyc,
      bodyLean: 0.08,
      liveTime: t,
      liveSeed: 73,
    };
    g2Opts = {
      view: "profile",
      facing: -1,
      expr: "neutral",
      armPose: "hold_phone",
      walkPhase: (walkCyc + 0.35) % 1,
      bodyLean: 0.05,
      liveTime: t,
      liveSeed: 74,
    };
  } else if (inSpan(t, S9.a2_scan_wrist_macro)) {
    g1Pos = [-0.55, 0, -0.25];
    g1Opts = { view: "profile", facing: -1, expr: "neutral", armPose: "hold_phone", liveTime: t, liveSeed: 75 };
  } else if (inSpan(t, S9.a4_guards_grab)) {
    const p = CAM_CURVES.land(spanP(t, S9.a4_guards_grab));
    const hz = lerp(1.95, 3.25, p);
    g1Pos = [-0.52, 0, hz - 0.14];
    g2Pos = [0.52, 0, hz - 0.14];
    g1Opts = { view: "front", expr: "angry_scowl", armPose: "shove_both", actionPhase: p, liveTime: t, liveSeed: 76 };
    g2Opts = { view: "front", expr: "angry_scowl", armPose: "shove_both", actionPhase: p, liveTime: t, liveSeed: 77 };
  }
  if (guardsVisible) {
    cards.guard1.update(g1Opts);
    cards.guard2.update(g2Opts);
  }

  // --- SCIENTISTS 1 & 2 (Observation Lab in Act 5) ---
  const sciVisible = world === "lab" && !inSpan(t, S9.a5_clipboard_macro) && !inSpan(t, S9.a5_red_button_press);
  if (sciVisible) {
    cards.sci1.update({
      ...idlePersonality(t, "calm", 81),
      view: "front",
      expr: "neutral",
      armPose: "hold_both",
    });
    cards.sci2.update({
      ...idlePersonality(t, "confident", 82),
      view: "front",
      expr: "warm_smirk",
      armPose: "hips",
    });
  }

  // --- CROWD (16 Diverse Residents in Bunker Hall + Cold Watchers Behind Airlock Glass!) ---
  const showCrowd =
    (world === "hall" &&
      !inSpan(t, S9.a1_hook_board) &&
      !inSpan(t, S9.a1_hook_hero) &&
      !inSpan(t, S9.a3_terminal_type) &&
      !inSpan(t, S9.a3_access_denied)) ||
    (world === "airlock" &&
      (inSpan(t, S9.a4_cold_crowd_glass) || inSpan(t, S9.a4_hero_bang_glass)));

  // Compute dynamic crowd positions during Act 2 Guards March & Act 3 Commander Rush so aisles stay 100% clear!
  const crowdDynPos: { x: number; z: number; evadeP: number; isStepping: boolean }[] = HALL_CROWD.map((c, idx) => {
    if (world === "hall" && inSpan(t, S9.a2_guards_march)) {
      const p = spanP(t, S9.a2_guards_march);
      const gx = lerp(-2.15, 1.35, p);
      // Put 3 residents directly in/near the Guard's z=-0.55 aisle so they react & step back/aside cleanly!
      if (idx === 1) {
        const baseX = -0.95;
        const evadeP = CAM_CURVES.land(clamp01((gx - (baseX - 1.25)) / 0.85));
        return {
          x: baseX - evadeP * 0.28,
          z: -0.52 - evadeP * 0.88,
          evadeP,
          isStepping: evadeP > 0.03 && evadeP < 0.94,
        };
      }
      if (idx === 2) {
        const baseX = 0.45;
        const evadeP = CAM_CURVES.land(clamp01((gx - (baseX - 1.25)) / 0.85));
        return {
          x: baseX + evadeP * 0.32,
          z: -0.50 - evadeP * 0.92,
          evadeP,
          isStepping: evadeP > 0.03 && evadeP < 0.94,
        };
      }
      if (idx === 3) {
        const baseX = 1.65;
        const evadeP = CAM_CURVES.land(clamp01((gx - (baseX - 1.25)) / 0.85));
        return {
          x: baseX + evadeP * 0.25,
          z: -0.45 - evadeP * 0.78,
          evadeP,
          isStepping: evadeP > 0.03 && evadeP < 0.94,
        };
      }
    }
    // Act 3 Commander Rush & Shock: clear the right-side terminal aisle (idx 7, 8, 9) so ZERO heads block Commander or terminal!
    if (world === "hall" && inSpan(t, S9.a3_cmd_rush)) {
      const p = CAM_CURVES.land(spanP(t, S9.a3_cmd_rush));
      const cx = lerp(-0.35, 2.25, p);
      if (idx === 7 || idx === 8 || idx === 9) {
        const evadeP = CAM_CURVES.land(clamp01((cx - (c.x - 1.35)) / 0.85));
        return {
          x: c.x - (idx === 9 ? 0.45 : 0.15) * evadeP,
          z: -2.85 - (idx === 8 ? 0.25 : 0.1) * evadeP,
          evadeP,
          isStepping: evadeP > 0.04 && evadeP < 0.94,
        };
      }
    }
    if (world === "hall" && inSpan(t, S9.a3_cmd_shock) && (idx === 2 || idx === 3 || idx === 8 || idx === 9)) {
      return { x: c.x - 1.25, z: -3.25, evadeP: 0, isStepping: false };
    }
    return { x: c.x, z: c.z, evadeP: 0, isStepping: false };
  });

  if (showCrowd) {
    const crowdMood: CrowdSceneMood =
      t >= B9.bunker_loop
        ? "panic"
        : inSpan(t, S9.a4_cold_crowd_glass)
        ? "horror"
        : t >= B9.timer_2min
        ? "panic"
        : t >= B9.all_stare
        ? "suspicious"
        : t >= B9.alarm_red
        ? "alert"
        : "calm";

    HALL_CROWD.forEach((c, idx) => {
      // Unique irrational-spaced time offset & speed multiplier per resident so NO TWO PEOPLE move in sync!
      const phi = idx * 2.39996 + c.seed * 1.61803;
      const spd = 0.72 + ((idx * 19 + c.seed * 7) % 11) * 0.055; // 0.72 .. 1.27x unique rhythm per person
      const tInd = t * spd + phi * 1.3;
      const base = crowdLifeOpts(c.seed + idx * 13, tInd, frame + idx * 37, crowdMood);
      const dyn = crowdDynPos[idx];

      let expr: ModernExpr = base.expr ?? "neutral";
      // Restrained, individually varied arm poses & asynchronous micro-gestures (ZERO robotic unison sine waves!)
      let armPose: ArmPose =
        crowdMood === "panic"
          ? (["idle", "plead", "hips", "raise_right", "idle", "hold_both"][(idx + c.seed) % 6] as ArmPose)
          : (idx + c.seed) % 5 === 0
          ? "hips"
          : "idle";
      let bodyLean = Math.sin(t * (0.95 + (idx % 5) * 0.27) + phi) * (crowdMood === "panic" ? 0.055 : 0.022);
      const headTilt = Math.sin(t * (0.78 + (idx % 7) * 0.23) + phi * 1.7) * (crowdMood === "panic" ? 0.075 : 0.038);
      const breath = Math.sin(t * (1.35 + (idx % 6) * 0.21) + phi * 2.1) * 0.42;
      // Independent slow natural micro-arm drift (each person moves at their own slow, human rhythm)
      const driftA = Math.sin(t * (1.4 + (idx % 5) * 0.42) + phi) * (crowdMood === "panic" ? 9.5 : 3.5);
      const driftB = Math.cos(t * (1.15 + (idx % 4) * 0.37) + phi * 1.4) * (crowdMood === "panic" ? 8.5 : 3.0);
      let armOffsetL: [number, number] = [driftA * 0.4, driftA];
      let armOffsetR: [number, number] = [-driftB * 0.4, driftB];
      let walkPhase = 0;
      let lookX = base.lookX ?? 0;

      if (inSpan(t, S9.a2_crowd_turn)) {
        const delay = reactOffsetSec(idx % 6, 0.75);
        const turned = t - S9.a2_crowd_turn[0] >= delay;
        expr = turned ? "suspicious" : "neutral";
      } else if ((inSpan(t, S9.a2_guards_march) || inSpan(t, S9.a3_cmd_rush)) && dyn.evadeP > 0.02) {
        // Resident physically steps back & aside out of Guard/Commander's path and glances nervously!
        expr = "nervous";
        armPose = dyn.evadeP > 0.35 ? "raise_right" : "idle";
        bodyLean = -0.10 * Math.sin(dyn.evadeP * Math.PI);
        walkPhase = dyn.isStepping ? ((t * 1.9 + idx * 0.3) % 1) : 0;
        lookX = 0.65;
      } else if (inSpan(t, S9.a4_accuser_yell) && idx === 1) {
        expr = "furious_shout";
        armPose = "point";
        bodyLean = 0.08 + Math.sin(t * 4.2) * 0.03;
      } else if (inSpan(t, S9.a4_cold_crowd_glass) || inSpan(t, S9.a4_hero_bang_glass)) {
        // Motionless cold eerie stillness behind airlock glass (tiny asynchronous blinks/glances only)
        expr = idx % 2 === 0 ? "deadpan" : "nervous";
        armPose = "idle";
        bodyLean = 0;
        armOffsetL = [0, 0];
        armOffsetR = [0, 0];
      }
      cards.crowd[idx].update({
        ...base,
        view: "front",
        expr,
        armPose,
        bodyLean,
        headTilt,
        breath,
        armOffsetL,
        armOffsetR,
        walkPhase,
        lookX,
        cameraPitch: isAerialCount ? 0.56 : 0,
        mouthOpen: idx === 1 && inSpan(t, S9.a4_accuser_yell) ? 0.65 : base.mouthOpen,
      });
    });
  }

  // Lighting parameters tuned per world (1 directional shadow caster + ambient/hemisphere + clean NON-SHADOW pointLights!)
  const isDay = world === "street";
  const isLab = world === "lab";
  const isCorr = world === "corridor";
  const dirColor = isDay ? "#fff7e4" : isLab ? "#eef6ff" : isCorr ? "#ffd099" : alarmOn ? "#ff9086" : "#c8f2ff";
  const dirInt = isDay ? 2.95 : isLab ? 2.15 : isCorr ? 1.95 : alarmOn ? 1.65 : 2.05;
  const hemiSky = isDay ? "#9ed8ff" : isLab ? "#7ab8ff" : isCorr ? "#ff9252" : alarmOn ? "#c2303c" : "#56e4cc";
  const hemiGnd = isDay ? "#d9b88c" : isLab ? "#16263b" : isCorr ? "#3b1712" : alarmOn ? "#4d141c" : "#22343d";
  const hemiInt = isDay ? 1.15 : isLab ? 0.95 : isCorr ? 0.88 : 0.92;
  const ambInt = isDay ? 0.42 : isLab ? 0.34 : 0.24;

  // High-res 3D macro pass card ONLY during a2_pass_macro (during a2_raise_pass Hero physically holds the pass in his hand!)
  const showPassProp = world === "hall" && inSpan(t, S9.a2_pass_macro);
  // Hide Hero during a2_guards_march (clean aisle camera) & a2_pass_macro (clean full-screen ID macro without duplicate card behind)
  const renderHero = heroVisible && !(world === "hall" && (inSpan(t, S9.a2_guards_march) || inSpan(t, S9.a2_pass_macro)));

  return (
    <>
      {/* Single 2048x2048 Directional Shadow Caster (GPU-safe!) */}
      <directionalLight
        position={isDay ? [6, 12, 8] : [3.2, 6.2, 4.2]}
        intensity={dirInt}
        color={dirColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.5}
        shadow-camera-far={26}
      />
      <ambientLight intensity={ambInt} color={isDay ? "#e4f2ff" : isLab ? "#90c4ff" : isCorr ? "#ffad70" : alarmOn ? "#ff7678" : "#70e8d4"} />
      <hemisphereLight args={[hemiSky, hemiGnd, hemiInt]} />

      {/* Local fake-GI bounce lights (STRICTLY castShadow OFF!) */}
      {world === "corridor" && (
        <>
          <pointLight position={[0, 2.6, -2.1]} intensity={8.2} distance={13} decay={1.8} color="#ff7a24" />
          <pointLight position={[0.4, 3.6, 0.6]} intensity={5.2} distance={11} decay={1.8} color="#ff2a1e" />
          <pointLight position={[1.8, 1.35, heroPos[2]]} intensity={3.2} distance={8} decay={2} color="#ffd08c" />
        </>
      )}
      {world === "hall" && (
        <>
          <pointLight
            position={[0, 3.3, -4.2]}
            intensity={alarmOn ? 6.8 + 2.4 * Math.sin(t * 9) : 4.6}
            distance={14}
            decay={1.8}
            color={alarmOn ? "#ff222c" : "#3ef5c4"}
          />
          <pointLight position={[-2.6, 2.3, 1.1]} intensity={2.8} distance={10} decay={1.9} color={alarmOn ? "#ff5448" : "#56d4ff"} />
          <pointLight position={[2.6, 2.3, -1.6]} intensity={2.4} distance={9} decay={1.9} color="#58d4ff" />
          <pointLight position={[0.0, 2.4, 3.3]} intensity={3.2} distance={9} decay={1.9} color={doorLocked ? "#ff5850" : "#64ffc2"} />
          {/* Cool clinical interior light inside the recessed Sector 51 observation room so its 3D depth reads cleanly! */}
          <pointLight position={[0.0, 5.25, -7.05]} intensity={3.8} distance={6.5} decay={2} color="#8cd0ff" />
        </>
      )}
      {world === "airlock" && (
        <>
          <pointLight position={[0, 2.8, 0.2]} intensity={5.6} distance={9} decay={1.8} color="#ff222c" />
          <pointLight position={[0, 2.2, 2.75]} intensity={3.0} distance={8} decay={1.9} color="#76b8ff" />
          <pointLight position={[0, 1.6, -2.0]} intensity={outerDoorOpen * 9.5} distance={11} decay={1.8} color="#fff0c4" />
        </>
      )}
      {world === "lab" && (
        <>
          <pointLight position={[0, 2.6, -1.8]} intensity={7.2} distance={12} decay={1.7} color="#52b4ff" />
          <pointLight position={[0, 2.4, 1.2]} intensity={4.2} distance={9} decay={1.8} color="#eef6ff" />
        </>
      )}

      {/* 5 Modular Painterly 3D Worlds */}
      <CorridorSet
        visible={world === "corridor"}
        mats={mats}
        screens={screens}
        doorOpen={corridorDoorOpen}
        alarmOn={alarmOn}
      />
      <BunkerHallSet
        visible={world === "hall"}
        mats={mats}
        screens={screens}
        alarmOn={alarmOn}
        windowSilhouetteAlpha={windowSilhouetteAlpha}
        doorLocked={doorLocked}
      />
      <AirlockSet
        visible={world === "airlock"}
        mats={mats}
        screens={screens}
        outerDoorOpen={outerDoorOpen}
      />
      <SunlitStreetSet visible={world === "street"} mats={mats} t={t} />
      <ObservationLabSet
        visible={world === "lab"}
        mats={mats}
        screens={screens}
        redBtnPress={redBtnPress}
      />

      {/* Deterministic Atmospheric Dust Motes (bunker & lab interiors) */}
      {world !== "street" && (
        <points geometry={dustGeo}>
          <pointsMaterial
            color={alarmOn ? "#ffb4aa" : "#c8e0ff"}
            size={0.026}
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      )}

      {/* Hero Biometric Pass Card Prop (Act 2 raise_pass & pass_macro) */}
      {showPassProp && (
        <mesh position={[0.46, 1.36, 1.88]} rotation={[0, Math.PI, 0]} castShadow>
          <boxGeometry args={[0.38, 0.24, 0.015]} />
          <meshBasicMaterial map={screens.passCard.tex} />
        </mesh>
      )}

      {/* ==================== 2D FLAT2D BEZIER CHARACTER CARDS ==================== */}
      {/* Hero ("Du" — Upgraded Ochre Zip-Hoodie + Soft Radial Contact Shadow) */}
      {renderHero && (
        <group position={heroPos}>
          <mesh
            position={[0, 0.92, 0]}
            rotation={[0, yawToCam(heroPos[0], heroPos[2]), 0]}
            material={cards.hero.mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.15, 1.92]} />
          </mesh>
          <mesh
            position={[0, 0.015, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[1 - heroFlightAmt * 0.28, 1 - heroFlightAmt * 0.22, 1]}
            material={shadowMat}
          >
            <planeGeometry args={[1.02, 0.64]} />
          </mesh>
        </group>
      )}

      {/* Commander */}
      {cmdVisible && (
        <group position={cmdPos}>
          <mesh
            position={[0, 0.96, 0]}
            rotation={[0, yawToCam(cmdPos[0], cmdPos[2]), 0]}
            material={cards.commander.mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.20, 2.0]} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
            <planeGeometry args={[1.06, 0.66]} />
          </mesh>
        </group>
      )}

      {/* Security Guards 1 & 2 */}
      {guardsVisible && (
        <>
          <group position={g1Pos}>
            <mesh
              position={[0, 0.95, 0]}
              rotation={[0, yawToCam(g1Pos[0], g1Pos[2]), 0]}
              material={cards.guard1.mat}
              layers={NOINK}
            >
              <planeGeometry args={[1.18, 1.97]} />
            </mesh>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
              <planeGeometry args={[1.04, 0.65]} />
            </mesh>
            {/* Soft additive cyan biometric scan beam (NOINK so zero hard outline; tip at scanner -> widens forward!) */}
            {inSpan(t, S9.a2_guards_march) && (
              <mesh
                position={[0.72, 1.02, 0.05]}
                rotation={[0, 0, Math.PI / 2]}
                layers={NOINK}
              >
                <coneGeometry args={[0.24, 0.88, 18, 1, true]} />
                <meshBasicMaterial
                  color="#4bf5c8"
                  transparent
                  opacity={0.13 + 0.05 * Math.sin(t * 16)}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            )}
          </group>
          <group position={g2Pos}>
            <mesh
              position={[0, 0.95, 0]}
              rotation={[0, yawToCam(g2Pos[0], g2Pos[2]), 0]}
              material={cards.guard2.mat}
              layers={NOINK}
            >
              <planeGeometry args={[1.18, 1.97]} />
            </mesh>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
              <planeGeometry args={[1.04, 0.65]} />
            </mesh>
            {/* Soft additive cyan biometric scan beam facing left for Guard 2 */}
            {inSpan(t, S9.a2_guards_march) && (
              <mesh
                position={[-0.72, 1.02, 0.05]}
                rotation={[0, 0, -Math.PI / 2]}
                layers={NOINK}
              >
                <coneGeometry args={[0.24, 0.88, 18, 1, true]} />
                <meshBasicMaterial
                  color="#4bf5c8"
                  transparent
                  opacity={0.13 + 0.05 * Math.sin(t * 16)}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            )}
          </group>
        </>
      )}

      {/* Observation Lab Scientists 1 & 2 (Act 5 — framed cleanly inside 9:16 portrait!) */}
      {sciVisible && (
        <>
          <group position={[-0.52, 0, -1.72]}>
            <mesh
              position={[0, 0.95, 0]}
              rotation={[0, yawToCam(-0.52, -1.72), 0]}
              material={cards.sci1.mat}
              layers={NOINK}
            >
              <planeGeometry args={[1.18, 1.96]} />
            </mesh>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
              <planeGeometry args={[1.04, 0.65]} />
            </mesh>
          </group>
          <group position={[0.56, 0, -1.72]}>
            <mesh
              position={[0, 0.95, 0]}
              rotation={[0, yawToCam(0.56, -1.72), 0]}
              material={cards.sci2.mat}
              layers={NOINK}
            >
              <planeGeometry args={[1.18, 1.96]} />
            </mesh>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
              <planeGeometry args={[1.04, 0.65]} />
            </mesh>
          </group>
        </>
      )}

      {/* 16 Diverse Bunker Residents (Hall + Cold Watchers behind Airlock Glass) */}
      {showCrowd &&
        HALL_CROWD.map((c, idx) => {
          const dyn = crowdDynPos[idx];
          const cx = world === "airlock" ? (idx % 5 - 2) * 0.62 : dyn.x;
          const cz = world === "airlock" ? 2.65 + Math.floor(idx / 5) * 0.85 : dyn.z;
          return (
            <group key={c.seed} position={[cx, 0, cz]} scale={c.scale}>
              <mesh
                position={[0, 0.92, 0]}
                rotation={[0, yawToCam(cx, cz), 0]}
                material={cards.crowd[idx].mat}
                layers={NOINK}
              >
                <planeGeometry args={[1.14, 1.90]} />
              </mesh>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
                <planeGeometry args={[0.98, 0.62]} />
              </mesh>
            </group>
          );
        })}

      {/* Klaus / HD-2D Post-Processing Stack (ep01-matched electric vibrancy: "day" on sunlit street, pure saturated "off" inside neon bunker/lab!) */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 3.0, widthFar: 1.6 }}
        bloomIntensity={t < 3.0 || world === "street" ? 0.52 : 0.44}
        grade={world === "street" ? "day" : "off"}
        chromaticAberration={0.0014}
        filmGrain={0.015}
        grainSeed={frame}
        multisampling={0}
        smaa={true}
      />
    </>
  );
};

export const Ep09BunkerRemake: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Vibrant scroll-stopping mobile contrast/saturation polish (+ extra punch on 0-3s hook!)
  const hookPopAmt = 1 - clamp01((t - 2.85) / 0.45);
  const hookFilter = `contrast(${(1.04 + 0.08 * hookPopAmt).toFixed(3)}) saturate(${(1.10 + 0.10 * hookPopAmt).toFixed(3)}) brightness(${(1.04 + 0.03 * hookPopAmt).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ background: "#111824" }}>
      <Audio src={staticFile("episodes/ep09-bunker-remake/mix.wav")} />
      <AbsoluteFill style={{ filter: hookFilter }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          dpr={1}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
          }}
        >
          <Ep09Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      <Ep09HudOverlays t={t} />

      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={isSubTop(t) ? "top" : "bottom"}
          fontSize={58}
        />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
