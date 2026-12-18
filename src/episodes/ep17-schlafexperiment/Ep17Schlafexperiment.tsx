import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { createPortal, useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { createFullChar3D, type FullChar3DRig } from "../../engine/fullChar3d";
import type { DrawCharOpts } from "../../engine/modernChar";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { applyCamPose, type CamPose } from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatLeanIn,
  beatNod,
  beatSigh,
  beatStartle,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep17-schlafexperiment/voice/words.json";
import {
  COMMANDER_CFG,
  DOCTOR_CFG,
  HERO_OP_CFG,
  JONAS_DAY0_CFG,
  JONAS_GAUNT_CFG,
  PRISONER_01_CFG,
  PRISONER_01_GAUNT_CFG,
  PRISONER_02_CFG,
  PRISONER_03_CFG,
  PRISONER_05_CFG,
  SCIENTIST_PANIC_CFG,
  SOLDIER_CFG,
} from "./cast";
import {
  activeShot17,
  B17,
  dayLabelForShot17,
  isSubTop17,
  shotIndex17,
  shotProgress17,
  type ShotKey17,
} from "./screens";
import {
  EegElectrodes3D,
  GasMaskFilter3D,
  Headphones3D,
  Pistol3D,
  SleepExpWorld,
  SweatDrop3D,
  ZONE_ARMY_X,
  ZONE_BUNKER_X,
  ZONE_EXTERIOR_X,
  ZONE_INFIRMARY_X,
  ZONE_MACRO_Y,
  ZONE_ROULETTE_X,
  type MacroMode17,
} from "./SleepExpWorld";

export const EP17_FRAMES = B17.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);
const smooth = (p: number) => {
  const c = clamp01(p);
  return c * c * (3 - 2 * c);
};

const STRIDE_METERS = 0.96;
function walkAlong(
  from: [number, number, number],
  to: [number, number, number],
  progress: number,
  restYaw?: number
): { pos: [number, number, number]; yaw: number; walkPhase: number; walking: boolean } {
  const c = clamp01(progress);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dz);
  const pos: [number, number, number] = [from[0] + dx * c, from[1] + dy * c, from[2] + dz * c];
  const walkYaw = dist > 1e-4 ? Math.atan2(dx, dz) : restYaw ?? 0;
  const walking = c > 0.002 && c < 0.998 && dist > 0.05;
  return {
    pos,
    yaw: walking ? walkYaw : restYaw ?? walkYaw,
    walkPhase: walking ? (dist * c) / STRIDE_METERS : 0,
    walking,
  };
}

/** Determine active Zone and Macro Mode for each of the 102 shots. */
function getMacroMode17(n: number): MacroMode17 {
  switch (n) {
    case 4: return "blackout_eye";
    case 7:
    case 49: return "gas_valve";
    case 9:
    case 18:
    case 26:
    case 38: return "calendar";
    case 16:
    case 40:
    case 41: return "no_contact";
    case 23:
    case 28:
    case 29:
    case 31:
    case 34:
    case 50: return "mic_console";
    case 33:
    case 48: return "watch";
    case 36:
    case 37: return "o2_meter";
    case 44:
    case 52: return "intercom_grille";
    case 63: return "morphine_tray";
    case 68:
    case 98: return "ecg_monitor";
    case 78:
    case 97: return "eeg_chart";
    case 101: return "strap_unbuckle";
    default: return "none";
  }
}

/** Active lighting mood & fog color per shot (Klaus HD-2D unified look). */
function getSceneMood17(n: number): { mood: KlausMood; fogHex: string; fogDensity: number; bgHex: string; keyIntensity: number; fillIntensity: number } {
  if (n === 4) return { mood: "pipe_dark", fogHex: "#030304", fogDensity: 0.01, bgHex: "#030304", keyIntensity: 0.0, fillIntensity: 0.05 };
  if (n <= 5) return { mood: "warm_bunker", fogHex: "#182028", fogDensity: 0.018, bgHex: "#141b22", keyIntensity: 2.0, fillIntensity: 0.92 };
  if (n === 6) return { mood: "snow_dusk", fogHex: "#142236", fogDensity: 0.016, bgHex: "#0e192a", keyIntensity: 1.85, fillIntensity: 0.95 };
  if (n === 73) return { mood: "pipe_dark", fogHex: "#360a0a", fogDensity: 0.026, bgHex: "#200606", keyIntensity: 1.25, fillIntensity: 0.45 };
  if (n === 100) return { mood: "golden_miracle", fogHex: "#3e3222", fogDensity: 0.014, bgHex: "#2c2317", keyIntensity: 2.25, fillIntensity: 1.15 };
  if ((n >= 63 && n <= 71) || n === 101) {
    return { mood: "cold_shock", fogHex: "#b4c5b8", fogDensity: 0.014, bgHex: "#a7baa9", keyIntensity: 2.25, fillIntensity: 1.25 };
  }
  if (n >= 56 && n <= 62) {
    return { mood: "pipe_dark", fogHex: "#111912", fogDensity: 0.028, bgHex: "#0b110c", keyIntensity: 1.05, fillIntensity: 0.55 };
  }
  if (n >= 83 && n <= 93) {
    return { mood: "cold_shock", fogHex: "#222b23", fogDensity: 0.018, bgHex: "#1b231c", keyIntensity: 1.95, fillIntensity: 0.88 };
  }
  if (n >= 94 && n <= 102) {
    return { mood: "warm_bunker", fogHex: "#242c24", fogDensity: 0.016, bgHex: "#1c231d", keyIntensity: 1.85, fillIntensity: 0.92 };
  }
  return { mood: "warm_bunker", fogHex: "#263026", fogDensity: 0.016, bgHex: "#1e271f", keyIntensity: 2.15, fillIntensity: 1.05 };
}

/** Exact 3D camera choreography for all 102 shots (anti-flat-camera, oblique 3/4, OTS, tight CUs). */
function getCamPose17(shot: ShotKey17, p: number, t: number): CamPose {
  const n = shotIndex17(shot);
  const sp = smooth(p);
  const bx = ZONE_BUNKER_X;
  const ix = ZONE_INFIRMARY_X;

  // Macro stage shots (Zone D at y = 30)
  const macro = getMacroMode17(n);
  if (macro !== "none") {
    const my = ZONE_MACRO_Y;
    if (macro === "blackout_eye") {
      return { pos: [0, my, lerp(2.85, 2.55, sp)], look: [0, my, 0], fov: 38 };
    }
    if (macro === "gas_valve") {
      return { pos: [lerp(0.22, -0.10, sp), my + lerp(0.18, 0.04, sp), lerp(4.65, 4.25, sp)], look: [0.12, my + 0.04, 0], fov: 46 };
    }
    if (macro === "calendar") {
      return { pos: [0, my + 0.05, lerp(4.95, 4.55, sp)], look: [0, my + 0.0, 0], fov: 44 };
    }
    if (macro === "no_contact") {
      const z0 = n === 41 ? 4.15 : 4.55;
      const z1 = n === 41 ? 3.75 : 4.20;
      return { pos: [lerp(-0.14, 0.08, sp), my + lerp(0.15, -0.08, sp), lerp(z0, z1, sp)], look: [0.05, my - 0.02, 0], fov: 45 };
    }
    if (macro === "mic_console") {
      const shake = (n === 28 || n === 29 || n === 50) ? Math.sin(t * 48) * 0.035 : 0;
      return {
        pos: [lerp(-0.18, 0.18, sp) + shake, my + lerp(0.12, -0.02, sp), lerp(4.75, 4.30, sp)],
        look: [shake * 0.5, my + 0.04, 0],
        fov: 46,
      };
    }
    if (macro === "watch") {
      return { pos: [lerp(-0.10, 0.10, sp), my + 0.08, lerp(3.45, 3.12, sp)], look: [0, my + 0.08, 0], fov: 42 };
    }
    if (macro === "o2_meter") {
      if (n === 37) {
        return { pos: [0, my - 0.78, lerp(3.15, 2.85, sp)], look: [0, my - 0.78, 0], fov: 44 };
      }
      return { pos: [0, my + lerp(0.28, -0.14, sp), lerp(4.85, 4.45, sp)], look: [0, my + lerp(0.16, -0.18, sp), 0], fov: 46 };
    }
    if (macro === "intercom_grille") {
      const shake = n === 52 ? Math.sin(t * 54) * 0.045 : 0;
      return { pos: [shake, my + 0.10 + shake * 0.6, lerp(3.65, 3.30, sp)], look: [0, my + 0.10, 0], fov: 44 };
    }
    if (macro === "morphine_tray") {
      return { pos: [0, my + 0.12, lerp(4.55, 4.18, sp)], look: [0, my + 0.08, 0], fov: 45 };
    }
    if (macro === "ecg_monitor") {
      return { pos: [0, my + 0.10, lerp(4.25, 3.88, sp)], look: [0, my + 0.10, 0], fov: 44 };
    }
    if (macro === "eeg_chart") {
      return { pos: [0, my + lerp(0.12, -0.06, sp), lerp(4.85, 4.45, sp)], look: [0, my + 0.04, 0], fov: 45 };
    }
    if (macro === "strap_unbuckle") {
      return { pos: [0, my + 0.04, lerp(3.85, 3.45, sp)], look: [0, my + 0.04, 0], fov: 44 };
    }
  }

  // Zone A: Roulette Intro (#01..#05)
  if (n === 1) return { pos: [lerp(-0.35, 0.20, sp), 1.82, lerp(7.2, 6.2, sp)], look: [0, 1.56, -0.5], fov: 50 };
  if (n === 2) return { pos: [0.22, 1.74, 5.85], look: [0, 1.56, -0.5], fov: 48 };
  if (n === 3) return { pos: [lerp(0.12, 0.0, sp), 1.54, lerp(4.95, 3.85, sp)], look: [0, 1.44, -0.35], fov: 46 };
  if (n === 5) return { pos: [0, 1.52, lerp(4.65, 3.85, sp)], look: [0, 1.40, -0.35], fov: 46 };

  // Zone B: Exterior Snowy Soviet Base (#06)
  if (n === 6) {
    return {
      pos: [ZONE_EXTERIOR_X + lerp(-1.4, 0.45, sp), lerp(2.35, 2.05, sp), lerp(9.4, 7.9, sp)],
      look: [ZONE_EXTERIOR_X - 0.2, 1.85, -2.8],
      fov: 50,
    };
  }

  // Zone F: Crimson Sleepless Army Vision (#73)
  if (n === 73) {
    return {
      pos: [ZONE_ARMY_X, lerp(1.55, 1.38, sp), lerp(2.6, 0.45, sp)],
      look: [ZONE_ARMY_X, 1.45, -7.5],
      fov: 50,
    };
  }

  // Zone E: Cold Infirmary (#64..#71)
  if (n === 64) {
    return { pos: [ix + lerp(-0.55, -0.35, sp), 1.48, lerp(1.65, 1.25, sp)], look: [ix - 0.65, 1.24, -1.65], fov: 45 };
  }
  if (n === 65 || n === 66) {
    return { pos: [ix - 0.15, 1.28, 0.85], look: [ix, 2.85, -0.8], fov: 48 };
  }
  if (n === 67) {
    // Tight CU on Prisoner 05 closing his eyes
    return { pos: [ix + 0.85, 1.34, lerp(-0.28, -0.52, sp)], look: [ix + 0.85, 1.32, -1.65], fov: 37 };
  }
  if (n === 69) {
    // OTS behind Doctor facing both strapped beds (#04 left, #02 right)
    return { pos: [ix + lerp(-0.22, 0.18, sp), 1.52, lerp(1.55, 1.28, sp)], look: [ix, 1.26, -1.65], fov: 48 };
  }
  if (n === 70) {
    return { pos: [ix + 0.85, 1.34, lerp(-0.26, -0.48, sp)], look: [ix + 0.85, 1.32, -1.65], fov: 36 };
  }
  if (n === 71) {
    return { pos: [ix - 0.85, 1.34, lerp(-0.26, -0.50, sp)], look: [ix - 0.85, 1.32, -1.65], fov: 36 };
  }

  // Zone C: Observation Booth & Test Chamber (bx = 40)
  switch (n) {
    case 8: // Five prisoners escorted by gas-mask guard inside open bunker chamber (zero desk clipping!)
      return { pos: [bx + lerp(-2.1, 0.9, sp), 1.42, -0.85], look: [bx + lerp(-1.3, 0.9, sp), 1.18, -3.5], fov: 48 };
    case 10: // Tight CU Jonas Tag 0 smiling inside open chamber (zero desk clipping!)
      return { pos: [bx - 0.58, 1.24, lerp(-0.68, -0.98, sp)], look: [bx - 0.65, 1.18, -2.6], fov: 40 };
    case 11: // OTS you wearing headphones at night booth desk facing illuminated porthole & spinning reels
      return { pos: [bx + lerp(-1.05, -0.82, sp), lerp(1.56, 1.48, sp), lerp(3.55, 3.15, sp)], look: [bx + 0.32, 1.32, 0.35], fov: 48 };
    case 12: // Two-shot at open chamber vault doorway: both brothers cleanly framed unobstructed!
      return { pos: [bx + lerp(1.78, 1.92, sp), 1.32, lerp(4.45, 3.92, sp)], look: [bx + 1.95, 1.18, 0.55], fov: 46 };
    case 13: // Tight CU You promising "30 Tage"
      return { pos: [bx + 1.48, 1.24, lerp(3.38, 3.08, sp)], look: [bx + 1.56, 1.18, 1.55], fov: 40 };
    case 14: // Tight CU Jonas hopeful "dann nach Hause"
      return { pos: [bx + 2.42, 1.24, lerp(3.38, 3.08, sp)], look: [bx + 2.34, 1.18, 1.55], fov: 40 };

    // Act 2: Chamber & Paranoia
    case 15: // Long horizontal chamber survey pan left->right ending on wall mic grille
      if (p < 0.82) {
        const pp = smooth(p / 0.82);
        return { pos: [bx + lerp(-2.1, 2.2, pp), 1.58, lerp(-0.9, -1.1, pp)], look: [bx + lerp(-2.4, 2.2, pp), 1.12, -5.2], fov: 48 };
      }
      return { pos: [bx - 1.35, 1.48, -1.95], look: [bx - 2.45, 1.48, -2.0], fov: 42 };
    case 17: // Door seals -> oblique pan into chamber as gas hisses in
      if (p < 0.36) {
        return { pos: [bx + 1.55, 1.42, lerp(2.85, 2.55, p / 0.36)], look: [bx + 2.15, 1.28, 0.0], fov: 44 };
      }
      return {
        pos: [bx + lerp(-1.1, 0.65, (p - 0.36) / 0.64), 1.48, -0.95],
        look: [bx + 0.1, 1.26, -3.55],
        fov: 46,
      };
    case 19: // Prisoners sharing stories
      return { pos: [bx + lerp(-0.85, -0.45, sp), 1.48, -1.15], look: [bx + 0.05, 1.24, -3.65], fov: 46 };
    case 20: // OTS booth listening
      return { pos: [bx + lerp(-1.12, -0.88, sp), 1.58, lerp(3.25, 2.88, sp)], look: [bx + 0.15, 1.38, 0.25], fov: 45 };
    case 21: // Stories turn darker -> Day 5 paranoia (slow ominous pull/pan)
      return { pos: [bx + lerp(0.45, -0.65, sp), 1.52, lerp(-1.15, -0.85, sp)], look: [bx, 1.24, -3.75], fov: 47 };
    case 22: // Tight side-oblique CU Prisoner 02 whispering into wall mic
      return { pos: [bx - 1.28, 1.35, lerp(-1.35, -1.55, sp)], look: [bx - 2.18, 1.34, -2.02], fov: 36 };
    case 24: // Tight CU You clutching headphones disturbed
      return { pos: [bx - 0.28, 1.35, lerp(0.82, 1.04, sp)], look: [bx - 0.35, 1.32, 2.15], fov: 36 };
    case 25: // Tight CU Jonas whispering sideways into wall mic
      return { pos: [bx - 1.25, 1.35, lerp(-1.32, -1.55, sp)], look: [bx - 2.15, 1.34, -2.02], fov: 36 };

    // Act 3: Day 9 Screaming & Paper Pasting
    case 27: // Looking through porthole from booth as Prisoner 02 runs screaming wall-to-wall
      return { pos: [bx + Math.sin(t * 28) * 0.025, 1.48, lerp(2.15, 1.75, sp)], look: [bx, 1.38, -3.2], fov: 46 };
    case 30: // Jonas & #01 tearing pages -> pan to porthole as pages slap onto glass
      if (p < 0.38) {
        return { pos: [bx - 0.65, 1.44, -1.25], look: [bx + 0.15, 1.28, -3.55], fov: 45 };
      }
      return { pos: [bx, 1.48, lerp(2.35, 1.88, (p - 0.38) / 0.62)], look: [bx, 1.48, 0.0], fov: 44 };
    case 32: // OTS booth staring at papered porthole in dead silence
      return { pos: [bx + lerp(-1.15, -0.95, sp), 1.56, lerp(3.32, 2.98, sp)], look: [bx + 0.12, 1.44, 0.15], fov: 45 };
    case 35: // CU You adjusting headphones telling yourself they're broken
      return { pos: [bx - 0.28, 1.35, lerp(0.84, 1.02, sp)], look: [bx - 0.35, 1.32, 2.15], fov: 36 };

    // Act 4: Day 14 Intercom & Jonas's Calm Voice
    case 39:
      return { pos: [bx + lerp(-1.12, -0.90, sp), 1.56, lerp(3.25, 2.88, sp)], look: [bx + 0.10, 1.42, 0.15], fov: 45 };
    case 42: // OTS booth with Commander towering behind you
      return { pos: [bx + lerp(-1.32, -1.08, sp), 1.55, lerp(3.45, 3.05, sp)], look: [bx + 0.35, 1.38, 1.45], fov: 46 };
    case 43: // Tight CU You sweating making the promise
      return { pos: [bx - 0.28, 1.35, lerp(0.82, 1.02, sp)], look: [bx - 0.35, 1.32, 2.15], fov: 35 };
    case 45: // Papered porthole with calm staring eye peeking through center slit
      return { pos: [bx, 1.48, lerp(2.05, 1.78, sp)], look: [bx, 1.48, 0.05], fov: 42 };
    case 46: // Tight CU You shocked: "Es ist Jonas' Stimme"
      return { pos: [bx - 0.28, 1.35, lerp(0.86, 1.06, sp)], look: [bx - 0.35, 1.32, 2.15], fov: 35 };
    case 47: // Tight chilling zoom into calm eye in porthole slit
      return { pos: [bx, 1.48, lerp(1.58, 1.08, sp)], look: [bx, 1.48, 0.05], fov: 38 };

    // Act 5: Begging & Opening Chamber
    case 51: // Shaking papered porthole ("NEIN!")
      return { pos: [bx + Math.sin(t * 58) * 0.05, 1.48 + Math.cos(t * 52) * 0.04, 1.92], look: [bx, 1.48, 0.0], fov: 43 };
    case 53: // Tight CU You clutching headphones in panic
      return { pos: [bx - 0.28 + Math.sin(t * 36) * 0.02, 1.35, 0.92], look: [bx - 0.35, 1.32, 2.15], fov: 36 };
    case 54: // Soldiers entering dark chamber doorway
      return { pos: [bx + lerp(1.25, 1.65, sp), 1.48, lerp(3.35, 2.65, sp)], look: [bx + 2.15, 1.28, -0.45], fov: 46 };
    case 55: // Shaking CU You covering ears as soldiers scream
      return { pos: [bx - 0.28 + Math.sin(t * 52) * 0.04, 1.35 + Math.cos(t * 48) * 0.03, 0.92], look: [bx - 0.35, 1.32, 2.15], fov: 36 };
    case 56: // Back-view follow shot as You enter dark doorway
      return { pos: [bx + 2.15, 1.52, lerp(3.25, 2.25, sp)], look: [bx + 2.15, 1.28, -1.8], fov: 46 };
    case 57: // Long sweeping dark flashlight exploration: water -> untouched food -> You shutting eyes in grief
      if (p < 0.38) {
        const pp = p / 0.38;
        return { pos: [bx + lerp(1.6, 0.4, pp), 1.45, -1.2], look: [bx + lerp(1.8, -0.5, pp), 0.22, -4.4], fov: 48 };
      }
      if (p < 0.72) {
        const pp = (p - 0.38) / 0.34;
        return { pos: [bx + 0.9, 1.42, -2.5], look: [bx + lerp(2.2, 2.6, pp), 0.65, -5.5], fov: 44 };
      }
      return { pos: [bx + 0.15, 1.36, -1.45], look: [bx + 0.2, 1.32, -2.8], fov: 36 };
    case 58: // 4 gaunt survivors standing in dark chamber
      return { pos: [bx + lerp(-0.35, 0.35, sp), 1.44, lerp(-0.95, -1.25, sp)], look: [bx, 1.28, -4.2], fov: 48 };
    case 59: // Tight CU gaunt hollow-eyed Jonas
      return { pos: [bx + 0.48, 1.35, lerp(-2.72, -2.98, sp)], look: [bx + 0.52, 1.32, -4.15], fov: 36 };
    case 60: // OTS over your shoulder hugging unresponsive staring Jonas
      return { pos: [bx + lerp(-0.35, -0.18, sp), 1.42, lerp(-2.55, -2.88, sp)], look: [bx + 0.52, 1.32, -4.15], fov: 39 };
    case 61: // Doorway struggle: Prisoner 01 lunging at soldier
      return { pos: [bx + 1.45 + Math.sin(t * 42) * 0.04, 1.45, 2.15], look: [bx + 2.15, 1.28, -0.6], fov: 45 };
    case 62: // High angle down on spinning dropped flashlight in flooded dark floor
      return { pos: [bx + 0.45, lerp(2.15, 1.85, sp), -1.65], look: [bx + 0.55, 0.10, -3.2], fov: 46 };

    // Act 6 Commander shots (#72, #74)
    case 72:
      return { pos: [bx + 0.38, 1.38, lerp(3.45, 3.15, sp)], look: [bx + 0.35, 1.35, 1.9], fov: 37 };
    case 74:
      return { pos: [bx + 0.35, 1.35, lerp(3.25, 2.95, sp)], look: [bx + 0.35, 1.35, 1.9], fov: 35 };

    // Act 7: Jonas wired to EEG & Chamber Sealed (#75..#82)
    case 75: // Oblique chamber shot: Jonas strapped upright + scientist wiring EEG
      return { pos: [bx + lerp(-0.85, -0.45, sp), 1.48, lerp(-0.95, -1.35, sp)], look: [bx + 0.2, 1.28, -3.55], fov: 47 };
    case 76: // Tight CU Jonas with 5 EEG forehead electrodes
      return { pos: [bx, lerp(1.42, 1.36, sp), lerp(-2.05, -2.28, sp)], look: [bx, 1.35, -3.45], fov: 36 };
    case 77: // Tighter trembling CU Jonas humming nonstop
      return { pos: [bx + Math.sin(t * 34) * 0.012, 1.36, lerp(-2.18, -2.38, sp)], look: [bx, 1.35, -3.45], fov: 35 };
    case 79: // Extreme vacant dead-stare CU Jonas: "als wäre niemand da"
      return { pos: [bx, 1.36, lerp(-2.22, -2.42, sp)], look: [bx, 1.35, -3.45], fov: 34 };
    case 80: // Oblique 3/4 Commander + gas-mask guard ordering seal
      return { pos: [bx + lerp(1.15, 1.48, sp), 1.46, lerp(2.85, 2.52, sp)], look: [bx + 2.05, 1.32, 0.35], fov: 45 };
    case 81: // Wide chamber view: nurse, wired Jonas, scientist inside
      return { pos: [bx + lerp(-0.25, 0.25, sp), 1.48, -0.75], look: [bx, 1.28, -3.55], fov: 50 };
    case 82: // Back view of You trapped inside as heavy vault door slams shut
      return { pos: [bx + 1.75, 1.46, -2.85], look: [bx + 2.15, 1.30, 0.15], fov: 46 };

    // Act 8: Shooting & "WAS bist du?!" (#83..#93)
    case 83: // Dramatic low front CU wild scientist drawing pistol straight at lens
      return { pos: [bx + 0.92, 1.32, lerp(-1.15, -1.48, sp)], look: [bx + 0.95, 1.34, -2.65], fov: 38 };
    case 84: // Reverse angle toward doorway & Commander with 2× muzzle flashes!
      return { pos: [bx + 1.35 + Math.sin(t * 62) * 0.04, 1.44, -2.55], look: [bx + 2.05, 1.32, -0.45], fov: 44 };
    case 85: // Low floor angle on Commander's dropped cap
      return { pos: [bx + 1.4, 0.55, lerp(-0.35, -0.65, sp)], look: [bx + 1.4, 0.12, -1.6], fov: 42 };
    case 86: // Slow pan across Prisoner 02's empty slumped chair
      return { pos: [bx + lerp(-1.35, -1.85, sp), 1.38, -1.25], look: [bx - 1.85, 1.15, -3.65], fov: 46 };
    case 87: // OTS behind scientist aiming pistol at wired Jonas
      return { pos: [bx + lerp(0.55, 0.25, sp), 1.45, lerp(-1.25, -1.55, sp)], look: [bx, 1.32, -3.55], fov: 45 };
    case 88: // Extreme shaking CU screaming scientist aiming barrel
      return { pos: [bx + 0.92 + Math.sin(t * 58) * 0.035, 1.32, -1.55], look: [bx + 0.95, 1.34, -2.65], fov: 35 };
    case 89: // You darting in front of Jonas
      return { pos: [bx + 0.35, 1.42, -0.95], look: [bx, 1.28, -3.15], fov: 46 };
    case 90: // OTS behind scientist: You shielding Jonas with outstretched arms
      return { pos: [bx + 0.45, 1.42, lerp(-1.15, -1.45, sp)], look: [bx, 1.30, -3.15], fov: 45 };
    case 91: // Tight CU wired Jonas: "Erinnerst du dich nicht?"
      return { pos: [bx, 1.36, lerp(-2.12, -2.28, sp)], look: [bx, 1.35, -3.45], fov: 35 };
    case 92: // Chilling slow push-in on Jonas smiling: "Wir sind ihr..."
      return { pos: [bx, 1.36, lerp(-2.15, -2.48, sp)], look: [bx, 1.35, -3.45], fov: 34 };
    case 93: // Tight CU You frozen in dread
      return { pos: [bx + 0.05, 1.35, lerp(-3.25, -3.05, sp)], look: [bx, 1.32, -1.95], fov: 36 };

    // Act 9: Deep Sleep & Only Way Out (#94..#102)
    case 94: // Jonas softening, stopping the fight
      return { pos: [bx, 1.36, lerp(-2.12, -2.32, sp)], look: [bx, 1.35, -3.45], fov: 35 };
    case 95: // Head gently sinking into white pillow
      return { pos: [bx, lerp(1.38, 1.31, sp), lerp(-2.22, -2.38, sp)], look: [bx, 1.32, -3.45], fov: 34 };
    case 96: // Tight serene CU eyes closing
      return { pos: [bx, 1.34, lerp(-2.28, -2.44, sp)], look: [bx, 1.33, -3.45], fov: 33 };
    case 99: // Soft whisper "So... beinahe... frei."
      return { pos: [bx, 1.34, lerp(-2.24, -2.40, sp)], look: [bx, 1.33, -3.45], fov: 34 };
    case 100: // Warm golden flashback: Day 0 doorway promise
      return { pos: [bx + lerp(1.75, 2.05, sp), 1.44, lerp(3.35, 2.98, sp)], look: [bx + 2.02, 1.28, 0.35], fov: 44 };
    case 102: // Final lingering pull-back on peaceful sleeping Jonas
    default:
      return { pos: [bx, 1.34, lerp(-2.35, -2.02, sp)], look: [bx, 1.33, -3.45], fov: 35 };
  }
}

const SceneContent17: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera, scene } = useThree();
  const t = frame / fps;
  const shot = activeShot17(t);
  const n = shotIndex17(shot);
  const p = shotProgress17(t, shot);
  const sp = smooth(p);

  // Build all 12 character rigs once synchronously
  const rigs = useMemo(() => {
    const hero = createFullChar3D(HERO_OP_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const jonasDay0 = createFullChar3D(JONAS_DAY0_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "04" });
    const jonasGaunt = createFullChar3D(JONAS_GAUNT_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "04" });
    const p01 = createFullChar3D(PRISONER_01_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "01", torsoTexWidth: 1024, cardSupersample: 2 });
    const p01Gaunt = createFullChar3D(PRISONER_01_GAUNT_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "01", torsoTexWidth: 1024, cardSupersample: 2 });
    const p02 = createFullChar3D(PRISONER_02_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "02", torsoTexWidth: 1024, cardSupersample: 2 });
    const p03 = createFullChar3D(PRISONER_03_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "03", torsoTexWidth: 1024, cardSupersample: 2 });
    const p05 = createFullChar3D(PRISONER_05_CFG, { headMode: "2d_card", legMode: "3d_mesh", chestBadge: "05", torsoTexWidth: 1024, cardSupersample: 2 });
    const commander = createFullChar3D(COMMANDER_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const soldierA = createFullChar3D(SOLDIER_CFG, { headMode: "2d_card", legMode: "3d_mesh", torsoTexWidth: 1024, cardSupersample: 2 });
    const soldierB = createFullChar3D(SOLDIER_CFG, { headMode: "2d_card", legMode: "3d_mesh", torsoTexWidth: 1024, cardSupersample: 2 });
    const doctor = createFullChar3D(DOCTOR_CFG, { headMode: "2d_card", legMode: "3d_mesh", torsoTexWidth: 1024, cardSupersample: 2 });
    const scientist = createFullChar3D(SCIENTIST_PANIC_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    return { hero, jonasDay0, jonasGaunt, p01, p01Gaunt, p02, p03, p05, commander, soldierA, soldierB, doctor, scientist };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(rigs).forEach((r) => r.dispose());
    };
  }, [rigs]);

  // Mood, fog & camera pose updated synchronously
  const moodSpec = getSceneMood17(n);
  const camPose = getCamPose17(shot, p, t);
  setKlausMood(moodSpec.mood);
  scene.background = new THREE.Color(moodSpec.bgHex);
  scene.fog = new THREE.FogExp2(moodSpec.fogHex, moodSpec.fogDensity);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  // Place & animate characters synchronously per shot
  const placeRig = (
    rig: FullChar3DRig,
    visible: boolean,
    pos: [number, number, number],
    yaw: number,
    opts: DrawCharOpts
  ) => {
    rig.root.visible = visible;
    if (!visible) return;
    rig.root.position.set(pos[0], pos[1], pos[2]);
    rig.root.rotation.set(0, yaw, 0);
    rig.update(opts, camPose.pos, pos, yaw);
  };

  // Default hide all rigs, then enable active actors for current shot
  Object.values(rigs).forEach((r) => {
    r.root.visible = false;
  });

  const bx = ZONE_BUNKER_X;
  const ix = ZONE_INFIRMARY_X;
  const talkPulse = 0.25 + 0.55 * Math.abs(Math.sin(t * 14.5));

  // Wearable attachment visibility flags
  let heroHeadphones = false;
  let heroSweat = false;
  let jonasEeg = false;
  let scientistPistol = false;
  let muzzleFlash = 0;

  // ==================== CHARACTER STAGING BY SHOT ====================
  // Zone A Roulette (#01..#05): Gaunt Jonas inside Akte 015 pod!
  const rouletteOffset =
    n === 1 ? lerp(7.2, 2.4, smooth(p)) :
    n === 2 ? lerp(2.4, 0.0, smooth(p)) : 0.0;

  if (n <= 3 || n === 5) {
    placeRig(rigs.jonasGaunt, true, [ZONE_ROULETTE_X + rouletteOffset, 0.44, -0.58], 0, {
      ...composeCharMotion(idlePersonality(t, "nervous", 4)),
      expr: n === 5 ? "shock" : "deadpan",
      armPose: "idle",
      mouthOpen: n === 5 ? 0.5 : 0.0,
    });
  }

  // Act 1 Bunker shots (#08, #10..#14)
  if (n === 8) {
    const step = p * 0.7;
    const gW = walkAlong([bx - 2.65, 0, -3.2], [bx - 1.75, 0, -3.2], step, Math.PI * 0.25);
    placeRig(rigs.soldierA, true, gW.pos, gW.yaw, { expr: "neutral", walkPhase: gW.walkPhase, armPose: "hold_both" });
    placeRig(rigs.p01, true, [bx - 1.55 + step * 0.6, 0, -3.55], 0.15, { ...composeCharMotion(idlePersonality(t, "nervous", 1)), expr: "nervous" });
    placeRig(rigs.p02, true, [bx - 0.72 + step * 0.6, 0, -3.45], 0.05, { ...composeCharMotion(idlePersonality(t, "nervous", 2)), expr: "suspicious" });
    placeRig(rigs.p03, true, [bx + 0.12 + step * 0.6, 0, -3.55], -0.05, { ...composeCharMotion(idlePersonality(t, "nervous", 3)), expr: "nervous" });
    placeRig(rigs.jonasDay0, true, [bx + 0.94 + step * 0.6, 0, -3.45], -0.1, { ...composeCharMotion(idlePersonality(t, "confident", 4)), expr: "neutral" });
    placeRig(rigs.p05, true, [bx + 1.75 + step * 0.6, 0, -3.55], -0.18, { ...composeCharMotion(idlePersonality(t, "nervous", 5)), expr: "nervous" });
  }
  if (n === 10) {
    placeRig(rigs.jonasDay0, true, [bx - 0.65, 0, -2.6], 0.08, {
      ...composeCharMotion(idlePersonality(t, "confident", 4), beatNod(p, 0.35), beatDoubleBlink(p)),
      expr: "happy_relief",
      mouthOpen: 0.35,
      armPose: "idle",
    });
  }
  if (n === 11 || n === 20 || n === 32 || n === 39) {
    heroHeadphones = true;
    placeRig(rigs.hero, true, [bx - 0.68, 0, 2.08], Math.PI * 0.88, {
      ...composeCharMotion(idlePersonality(t, "nervous", 9), beatLeanIn(p, 0.4)),
      expr: "neutral",
      armPose: "hips",
    });
  }
  if (n === 12 || n === 13 || n === 14 || n === 100) {
    placeRig(rigs.hero, true, [bx + 1.56, 0, 1.55], n === 13 ? 0.0 : 0.12, {
      ...composeCharMotion(idlePersonality(t, "confident", 7), beatNod(p, 0.4)),
      expr: n === 13 ? "talking" : "happy_relief",
      mouthOpen: n === 13 ? talkPulse : 0.25,
      armPose: n === 12 || n === 100 ? "pat_shoulder" : "idle",
    });
    placeRig(rigs.jonasDay0, true, [bx + 2.34, 0, 1.55], n === 14 ? 0.0 : -0.12, {
      ...composeCharMotion(idlePersonality(t, "confident", 4), beatNod(p, 0.55)),
      expr: n === 12 ? "nervous" : "happy_relief",
      mouthOpen: n === 14 ? 0.42 : 0.15,
      armPose: "idle",
    });
  }

  // Act 2: Chamber, Gas & Paranoia (#15, #17, #19, #21, #22, #24, #25)
  if (n === 15 || n === 17 || n === 19 || n === 21) {
    const paranoid = n === 21 && p > 0.45;
    const jonasRig = paranoid ? rigs.jonasGaunt : rigs.jonasDay0;
    placeRig(rigs.p01, true, [bx - 2.0, 0, -3.9], paranoid ? -Math.PI * 0.72 : 0.35, {
      ...composeCharMotion(idlePersonality(t, "nervous", 1)),
      expr: paranoid ? "suspicious" : n === 19 ? "talking" : "neutral",
      mouthOpen: n === 19 ? talkPulse : 0.0,
    });
    placeRig(rigs.p02, true, [bx - 0.95, 0, -3.55], paranoid ? Math.PI * 0.85 : 0.18, {
      ...composeCharMotion(idlePersonality(t, "nervous", 2)),
      expr: paranoid ? "angry_scowl" : n === 17 ? "nervous" : "talking",
      mouthOpen: n === 19 ? talkPulse * 0.8 : 0.0,
    });
    placeRig(jonasRig, true, [bx + 0.05, 0, -3.6], paranoid ? 0.12 : 0.0, {
      ...composeCharMotion(idlePersonality(t, "nervous", 4)),
      expr: paranoid ? "suspicious" : n === 17 ? "nervous" : "neutral",
    });
    placeRig(rigs.p03, true, [bx + 1.05, 0, -3.55], paranoid ? -Math.PI * 0.82 : -0.22, {
      ...composeCharMotion(idlePersonality(t, "nervous", 3)),
      expr: paranoid ? "suspicious" : "neutral",
    });
    placeRig(rigs.p05, true, [bx + 2.0, 0, -3.9], paranoid ? Math.PI * 0.75 : -0.35, {
      ...composeCharMotion(idlePersonality(t, "nervous", 5)),
      expr: paranoid ? "nervous" : n === 19 ? "talking" : "neutral",
      mouthOpen: n === 19 ? talkPulse * 0.7 : 0.0,
    });
  }
  if (n === 22) {
    placeRig(rigs.p02, true, [bx - 2.15, 0, -2.02], -Math.PI * 0.42, {
      ...composeCharMotion(idlePersonality(t, "nervous", 2), beatLeanIn(p, 0.3)),
      expr: "talking",
      mouthOpen: talkPulse * 0.65,
    });
  }
  if (n === 24 || n === 35 || n === 43 || n === 46 || n === 53 || n === 55) {
    heroHeadphones = true;
    heroSweat = n === 24 || n === 43 || n === 53;
    const exprMap: Record<number, DrawCharOpts["expr"]> = {
      24: "nervous",
      35: "sad_plead",
      43: "talking",
      46: "shock",
      53: "angry_panic",
      55: p > 0.35 && p < 0.75 ? "eyes_closed" : "shock",
    };
    placeRig(rigs.hero, true, [bx - 0.35, 0, 2.15], Math.PI, {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 7),
        n === 46 ? beatStartle(p, 0.15) : beatSigh(p, 0.4)
      ),
      expr: exprMap[n] ?? "nervous",
      mouthOpen: n === 43 ? talkPulse : n === 46 || n === 53 || n === 55 ? 0.65 : 0.0,
      armPose: n === 24 || n === 53 || n === 55 ? "grabbed" : n === 35 ? "raise_right" : "idle",
      sweat: heroSweat,
    });
  }
  if (n === 25) {
    placeRig(rigs.jonasGaunt, true, [bx - 2.15, 0, -2.02], -Math.PI * 0.42, {
      ...composeCharMotion(idlePersonality(t, "nervous", 4)),
      expr: "talking",
      mouthOpen: talkPulse * 0.55,
    });
  }

  // Act 3: Day 9 Screaming & Paper Pasting (#27, #30)
  if (n === 27) {
    const pingPong = Math.abs(((p * 2.6) % 2) - 1);
    const runW = walkAlong([bx - 2.1, 0, -2.85], [bx + 2.1, 0, -2.85], pingPong);
    placeRig(rigs.p02, true, runW.pos, runW.yaw, {
      expr: "furious_shout",
      mouthOpen: 0.85,
      walkPhase: runW.walkPhase * 1.4,
      armPose: "shove_both",
    });
  }
  if (n === 30 && p < 0.45) {
    placeRig(rigs.jonasGaunt, true, [bx - 0.45, 0, -3.5], 0.1, {
      ...composeCharMotion(idlePersonality(t, "nervous", 4)),
      expr: "deadpan",
      armPose: "hold_both",
    });
    placeRig(rigs.p01Gaunt, true, [bx + 0.65, 0, -3.5], -0.15, {
      ...composeCharMotion(idlePersonality(t, "nervous", 1)),
      expr: "angry_scowl",
      armPose: "hold_both",
    });
  }

  // Act 4: Commander behind you in booth (#42)
  if (n === 42) {
    heroHeadphones = true;
    placeRig(rigs.hero, true, [bx - 0.52, 0, 2.18], Math.PI * 0.88, {
      ...composeCharMotion(idlePersonality(t, "nervous", 7)),
      expr: "talking",
      mouthOpen: talkPulse,
    });
    placeRig(rigs.commander, true, [bx + 0.55, 0, 1.55], -0.22, {
      ...composeCharMotion(idlePersonality(t, "confident", 11)),
      expr: "suspicious",
      armPose: "hips",
    });
  }

  // Act 5: Opening the Chamber (#54, #56..#61)
  if (n === 54) {
    const sA = walkAlong([bx + 1.85, 0, 1.65], [bx + 2.0, 0, -0.55], p, Math.PI);
    const sB = walkAlong([bx + 2.55, 0, 2.05], [bx + 2.35, 0, -0.15], p, Math.PI);
    placeRig(rigs.soldierA, true, sA.pos, sA.yaw, { expr: "neutral", walkPhase: sA.walkPhase, armPose: "hold_both" });
    placeRig(rigs.soldierB, true, sB.pos, sB.yaw, { expr: "neutral", walkPhase: sB.walkPhase, armPose: "hold_both" });
  }
  if (n === 56) {
    const hW = walkAlong([bx + 2.15, 0, 1.85], [bx + 2.15, 0, -0.25], p, Math.PI);
    placeRig(rigs.hero, true, hW.pos, hW.yaw, { expr: "nervous", walkPhase: hW.walkPhase, armPose: "idle" });
  }
  if (n === 57 && p >= 0.72) {
    placeRig(rigs.hero, true, [bx + 0.2, 0, -2.8], 0.08, {
      ...composeCharMotion(idlePersonality(t, "nervous", 7), beatSigh(p, 0.78)),
      expr: "eyes_closed",
      armPose: "idle",
    });
  }
  if (n === 58 || n === 59 || n === 60) {
    placeRig(rigs.p01Gaunt, true, [bx - 1.55, 0, -4.15], 0.06, { ...composeCharMotion(idlePersonality(t, "frozen", 1)), expr: "shock" });
    placeRig(rigs.p02, true, [bx - 0.52, 0, -4.15], 0.02, { ...composeCharMotion(idlePersonality(t, "frozen", 2)), expr: "shock" });
    placeRig(rigs.jonasGaunt, true, [bx + 0.52, 0, -4.15], 0.0, {
      ...composeCharMotion(idlePersonality(t, "frozen", 4)),
      expr: "shock",
      mouthOpen: 0.18,
      armPose: "idle",
    });
    placeRig(rigs.p05, true, [bx + 1.52, 0, -4.15], -0.06, { ...composeCharMotion(idlePersonality(t, "frozen", 5)), expr: "shock" });
    if (n === 60) {
      // You stepping in tightly to hug unresponsive Jonas
      placeRig(rigs.hero, true, [bx + 0.08, 0, -3.72], Math.PI * 0.78, {
        ...composeCharMotion(idlePersonality(t, "nervous", 7)),
        expr: "sad_plead",
        armPose: "shove_both",
      });
    }
  }
  if (n === 61) {
    placeRig(rigs.p01Gaunt, true, [bx + 1.82, 0, -0.55], 0.35, { expr: "furious_shout", mouthOpen: 0.9, armPose: "shove_both" });
    placeRig(rigs.soldierA, true, [bx + 2.38, 0, -0.35], -Math.PI * 0.72, { expr: "shock", armPose: "tumble_back" });
  }

  // Act 6: Infirmary (#64..#71) & Commander (#72, #74)
  if (n === 64) {
    const shakeX = p < 0.75 ? Math.sin(t * 36) * 0.045 : 0;
    placeRig(rigs.p01Gaunt, true, [ix - 0.85 + shakeX, 0.08, -1.58], 0, {
      expr: p < 0.75 ? "furious_shout" : "eyes_closed",
      mouthOpen: p < 0.75 ? 0.85 : 0.0,
      armPose: "idle",
    });
    placeRig(rigs.doctor, true, [ix - 1.85, 0, -1.0], 0.45, {
      ...composeCharMotion(idlePersonality(t, "nervous", 12)),
      expr: "shock",
    });
  }
  if (n === 65 || n === 66) {
    placeRig(rigs.doctor, true, [ix - 0.85, 0, -0.4], 0.3, { expr: "neutral" });
  }
  if (n === 67) {
    placeRig(rigs.p05, true, [ix + 0.85, 0.08, -1.58], 0, {
      expr: p < 0.55 ? "shock" : "eyes_closed",
      blink: p >= 0.4 && p < 0.55,
      armPose: "idle",
    });
  }
  if (n === 69 || n === 70 || n === 71) {
    placeRig(rigs.jonasGaunt, true, [ix - 0.85, 0.08, -1.58], 0, {
      ...composeCharMotion(idlePersonality(t, "frozen", 4)),
      expr: n === 71 ? "talking" : "shock",
      mouthOpen: n === 71 ? talkPulse * 0.7 : 0.0,
    });
    placeRig(rigs.p02, true, [ix + 0.85, 0.08, -1.58], 0, {
      ...composeCharMotion(idlePersonality(t, "frozen", 2)),
      expr: n === 70 ? "talking" : "shock",
      mouthOpen: n === 70 ? talkPulse * 0.8 : 0.0,
    });
    if (n === 69) {
      placeRig(rigs.doctor, true, [ix, 0, -0.15], Math.PI, {
        ...composeCharMotion(idlePersonality(t, "confident", 12)),
        expr: "neutral",
      });
    }
  }
  if (n === 72 || n === 74) {
    placeRig(rigs.commander, true, [bx + 0.35, 0, 1.9], 0.0, {
      ...composeCharMotion(idlePersonality(t, "confident", 11), beatNod(p, 0.35)),
      expr: n === 74 ? "talking" : "suspicious",
      mouthOpen: n === 74 ? talkPulse : 0.0,
      armPose: "hips",
    });
  }

  // Act 7: EEG & Sealing Chamber (#75..#77, #79..#82)
  if ((n >= 75 && n <= 77) || n === 79 || n === 81 || (n >= 87 && n <= 96) || n === 99 || n === 102) {
    jonasEeg = true;
    const jExpr: DrawCharOpts["expr"] =
      n === 77 ? "talking" :
      n === 79 ? "deadpan" :
      n === 91 ? "talking" :
      n === 92 ? (p > 0.55 ? "sinister_grin" : "talking") :
      n === 94 ? (p > 0.6 ? "sad_plead" : "neutral") :
      n === 95 ? (p > 0.45 ? "eyes_closed" : "sad_plead") :
      n === 96 || n === 102 ? "eyes_closed" :
      n === 99 ? "eyes_closed" :
      "shock";
    const jMouth =
      n === 77 ? 0.38 + 0.2 * Math.sin(t * 22) :
      n === 91 || n === 92 ? talkPulse * 0.72 :
      n === 99 ? talkPulse * 0.42 :
      0.0;
    const sinkY = n === 95 ? lerp(0.08, 0.02, sp) : n >= 96 ? 0.02 : 0.08;
    placeRig(rigs.jonasGaunt, true, [bx, sinkY, -3.45], 0, {
      ...composeCharMotion(idlePersonality(t, n >= 95 ? "frozen" : "nervous", 4)),
      expr: jExpr,
      mouthOpen: jMouth,
      armPose: "idle",
    });
  }
  if (n === 75 || n === 81) {
    placeRig(rigs.scientist, true, [bx + 1.05, 0, -3.1], -0.45, {
      ...composeCharMotion(idlePersonality(t, "nervous", 14)),
      expr: "nervous",
      armPose: "reach_button",
    });
    if (n === 81) {
      placeRig(rigs.doctor, true, [bx - 1.35, 0, -2.95], 0.38, {
        ...composeCharMotion(idlePersonality(t, "nervous", 12)),
        expr: "nervous",
      });
    }
  }
  if (n === 80) {
    placeRig(rigs.commander, true, [bx + 2.05, 0, 0.55], -0.25, {
      ...composeCharMotion(idlePersonality(t, "confident", 11)),
      expr: "talking",
      mouthOpen: talkPulse,
      armPose: "point",
    });
    placeRig(rigs.soldierA, true, [bx + 1.25, 0, 0.85], 0.15, { expr: "neutral", armPose: "hold_both" });
  }
  if (n === 82) {
    placeRig(rigs.hero, true, [bx + 1.75, 0, -1.65], 0.15, {
      ...composeCharMotion(idlePersonality(t, "nervous", 7)),
      expr: "shock",
    });
    placeRig(rigs.soldierA, true, [bx + 2.35, 0, 0.72], Math.PI, { expr: "neutral", armPose: "hold_both" });
  }

  // Act 8: Shooting & "WAS bist du?!" (#83, #84, #87..#90, #93)
  if (n === 83 || n === 87 || n === 88 || n === 90) {
    scientistPistol = true;
    const sciPos: [number, number, number] =
      n === 83 || n === 88 ? [bx + 0.95, 0, -2.65] : [bx + 0.58, 0, -1.95];
    const sciYaw = n === 83 || n === 88 ? 0 : Math.PI * 0.85;
    placeRig(rigs.scientist, true, sciPos, sciYaw, {
      ...composeCharMotion(idlePersonality(t, "nervous", 14)),
      expr: n === 88 ? "furious_shout" : "angry_panic",
      mouthOpen: n === 88 ? 0.92 : 0.45,
      armPose: "hold_both",
    });
  }
  if (n === 84) {
    // Two distinct bright gunshots at p = 0.20 and p = 0.62!
    const f1 = Math.max(0, 1 - Math.abs(p - 0.22) * 14);
    const f2 = Math.max(0, 1 - Math.abs(p - 0.62) * 14);
    muzzleFlash = Math.max(f1, f2);
    placeRig(rigs.commander, true, [bx + 2.05, 0, -0.55], Math.PI * 0.9, {
      expr: "shock",
      mouthOpen: 0.8,
      armPose: "tumble_back",
    });
  }
  if (n === 89 || n === 90 || n === 93) {
    const hW = n === 89 ? walkAlong([bx + 1.15, 0, -2.55], [bx + 0.02, 0, -2.62], p, 0) : null;
    const hPos: [number, number, number] = hW ? hW.pos : n === 93 ? [bx, 0, -1.95] : [bx, 0, -2.62];
    const hYaw = n === 93 ? Math.PI : 0;
    placeRig(rigs.hero, true, hPos, hYaw, {
      ...composeCharMotion(idlePersonality(t, "nervous", 7), ...(n === 93 ? [beatSigh(p, 0.3)] : [])),
      expr: n === 93 ? "shock" : "angry_panic",
      mouthOpen: n === 93 ? 0.35 : 0.0,
      walkPhase: hW ? hW.walkPhase : 0,
      armPose: n === 90 ? "shove_both" : "idle",
    });
  }

  // ==================== WORLD PROP STATE ====================
  const roulettePaperCount = n === 3 ? Math.min(10, Math.floor(p * 12)) : 0;
  const rouletteEyePeek = n === 3 && p > 0.55;
  const portholePaperCount =
    n < 30 ? 0 :
    n === 30 ? Math.min(14, Math.floor(Math.max(0, (p - 0.32) / 0.65) * 15)) :
    n === 100 ? 0 : 14;
  const portholeEyeVisible = n === 45 || n === 47;
  const doorOpen =
    n === 12 || n === 100 ? 0.72 :
    n === 17 ? lerp(0.85, 0.0, Math.min(1, p * 3.0)) :
    n === 54 ? smooth(p) * 0.88 :
    n === 56 || n === 61 || n === 80 ? 0.88 :
    n === 82 ? lerp(0.85, 0.02, smooth(p)) :
    0.0;
  const gasOpacity =
    n === 17 ? smooth(Math.max(0, (p - 0.35) / 0.65)) * 0.52 :
    n >= 18 && n <= 48 ? 0.45 :
    n === 49 ? lerp(0.45, 0.0, smooth(p)) :
    0.0;

  // Dynamic VU levels per shot
  const vuLevels: [number, number, number, number, number] =
    n === 23 ? [0.4 + 0.3 * Math.sin(t * 9), 0.5 + 0.3 * Math.cos(t * 11), 0.3 + 0.25 * Math.sin(t * 7), 0.6 + 0.25 * Math.sin(t * 13), 0.45 + 0.2 * Math.cos(t * 8)] :
    n === 28 ? [0.15, lerp(0.96, 0.14, smooth(p)), 0.1, 0.12, 0.1] :
    n === 29 ? [0.95, 0.88, 0.15, 0.12, 0.1] :
    n === 31 || n === 34 ? [0.02, 0.02, 0.02, 0.02, 0.02] :
    n === 50 ? [0.94, 0.96, 0.2, 0.95, 0.22] :
    [0.12, 0.18, 0.1, 0.15, 0.08];

  const calendarDay =
    n === 9 ? 30 :
    n === 18 ? 2 :
    n === 26 ? (p < 0.42 ? 8 : 9) :
    n === 38 ? Math.min(14, 10 + Math.floor(p * 5)) :
    30;
  const calendarFlipP = n === 26 || n === 38 ? (p * (n === 38 ? 5 : 1)) % 1 : 0;

  // Active light target center X/Y so our single 2048x2048 shadow key light always covers the visible zone!
  const macroActive = getMacroMode17(n) !== "none";
  const zoneX =
    macroActive ? 0 :
    n <= 5 ? ZONE_ROULETTE_X :
    n === 6 ? ZONE_EXTERIOR_X :
    n === 73 ? ZONE_ARMY_X :
    n >= 64 && n <= 71 ? ZONE_INFIRMARY_X :
    ZONE_BUNKER_X;
  const zoneY = macroActive ? ZONE_MACRO_Y : 0;

  const dirTarget = useMemo(() => new THREE.Object3D(), []);
  dirTarget.position.set(zoneX, zoneY, 0);
  dirTarget.updateMatrixWorld();

  return (
    <>
      <primitive object={dirTarget} />
      {/* GPU-Safe 3-Point Klaus Lighting: 1 shadow-casting directionalLight aimed at active zone + hemisphere + non-shadow bounce lights */}
      <hemisphereLight
        args={[
          n >= 63 && n <= 71 ? "#eaf8ee" : n === 6 ? "#668ec9" : "#98b09c",
          n === 100 ? "#d49b50" : "#3f3b32",
          moodSpec.fillIntensity,
        ]}
      />
      <directionalLight
        target={dirTarget}
        position={[zoneX + 3.4, zoneY + 5.6, 5.2]}
        intensity={moodSpec.keyIntensity}
        color={n === 100 ? "#ffe0ac" : n >= 63 && n <= 71 ? "#f4fff8" : "#f7ebd4"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      {/* Non-shadow fake-GI bounce lights (NEVER castShadow on pointLight!) */}
      <pointLight
        position={[zoneX - 1.4, zoneY + 2.5, 2.6]}
        color={n === 73 ? "#ff3824" : n >= 63 && n <= 71 ? "#d4f5e0" : "#ffc578"}
        intensity={n === 4 ? 0 : 1.45}
        distance={18}
        decay={2}
      />
      <pointLight
        position={[zoneX + 1.6, zoneY + 2.1, -2.6]}
        color={n === 57 || n === 58 || n === 59 || n === 60 ? "#ffecc2" : "#80a68d"}
        intensity={n === 4 ? 0 : 1.35}
        distance={18}
        decay={2}
      />

      {/* 6-Zone 3D World */}
      <SleepExpWorld
        t={t}
        shotIndex={n}
        shotP={p}
        rouletteOffset={rouletteOffset}
        roulettePaperCount={roulettePaperCount}
        rouletteEyePeek={rouletteEyePeek}
        portholePaperCount={portholePaperCount}
        portholeEyeVisible={portholeEyeVisible}
        doorOpen={doorOpen}
        gasOpacity={gasOpacity}
        waterVisible={n >= 57 && n <= 62}
        flashlightAngle={p * Math.PI * 1.45 - 0.6}
        droppedFlashlightVisible={n === 62}
        restraintChairVisible={n >= 75 && n <= 102 && n !== 100}
        capOnFloorVisible={n === 85}
        muzzleFlash={muzzleFlash}
        macroMode={getMacroMode17(n)}
        calendarDay={calendarDay}
        calendarFlipP={calendarFlipP}
        valveTurns={n === 7 ? p * 1.15 : -p * 1.45}
        valvePressure={n === 7 ? lerp(0.18, 0.92, sp) : lerp(0.92, 0.08, sp)}
        vuLevels={vuLevels}
        activeToggle={n === 34 ? Math.min(4, Math.floor(p * 5)) : -1}
        intercomPressed={n === 41 && p > 0.25}
        intercomPulse={0.5 + 0.5 * Math.sin(t * 16)}
        watchHour={n === 48 ? -Math.PI / 2 : -Math.PI / 2 + p * 0.7}
        watchMin={n === 48 ? lerp(-Math.PI * 0.72, -Math.PI / 2, sp) : -Math.PI / 2 + p * Math.PI * 4}
        morphineCount={Math.min(10, 1 + Math.floor(p * 10))}
        ecgFlatline={n === 68 || n === 98 || (n === 64 && p > 0.65)}
        ecgFlatP={n === 64 ? clamp01((p - 0.65) / 0.35) : p}
        eegMode={n === 97 ? "deep_sleep_to_flat" : "normal_to_flat"}
        strapUnbuckleP={sp}
        surgicalLampOn={n >= 66 && n <= 67}
      />

      {/* Mounted 3D Character Rigs & Wearable 3D Props */}
      {Object.values(rigs).map((r, i) => (
        <primitive key={i} object={r.root} />
      ))}
      {createPortal(<Headphones3D visible={heroHeadphones} />, rigs.hero.headGroup)}
      {createPortal(<SweatDrop3D visible={heroSweat} />, rigs.hero.headGroup)}
      {createPortal(<EegElectrodes3D visible={jonasEeg} />, rigs.jonasGaunt.headGroup)}
      {createPortal(<GasMaskFilter3D visible={rigs.soldierA.root.visible} />, rigs.soldierA.headGroup)}
      {createPortal(<GasMaskFilter3D visible={rigs.soldierB.root.visible} />, rigs.soldierB.headGroup)}
      {createPortal(<Pistol3D visible={scientistPistol} flash={muzzleFlash} />, rigs.scientist.torsoGroup)}

      {/* Unified Klaus HD-2D Post-Processing Stack */}
      <PostStack
        grainSeed={frame}
        bloomIntensity={n === 66 ? 0.85 : n === 84 ? 0.65 : 0.35}
        ink={n === 4 ? false : { widthNear: 3.2, widthFar: 1.8 }}
        cInf={0}
      />
    </>
  );
};

export const Ep17Schlafexperiment: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot17(t);
  const n = shotIndex17(shot);
  const p = shotProgress17(t, shot);
  const dayLabel = dayLabelForShot17(shot, p);
  const fadeOutOpacity = n === 102 && p > 0.78 ? clamp01((p - 0.78) / 0.22) : 0;

  return (
    <AbsoluteFill style={{ background: "#0f1419" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      >
        <SceneContent17 frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Series Framing Header: Roulette Lightbox (#01..#05) OR Case-File Day Pill (#06..#102) */}
      {n <= 5 && n !== 4 && (
        <div
          style={{
            position: "absolute",
            top: 96,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "linear-gradient(180deg, rgba(16,18,22,0.92), rgba(10,12,15,0.88))",
              border: "3px solid #d4a64a",
              borderRadius: 12,
              padding: "12px 34px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.65), 0 0 24px rgba(212,166,74,0.22)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "'Impact', 'Arial Black', sans-serif",
                fontSize: 64,
                letterSpacing: 5,
                color: "#f4ebd4",
                lineHeight: 1.0,
                textShadow: "0 3px 12px rgba(255,190,80,0.35)",
              }}
            >
              LICHT AUS
            </div>
            <div
              style={{
                fontFamily: "'Helvetica Neue', Arial, sans-serif",
                fontWeight: 800,
                fontSize: 22,
                letterSpacing: 11,
                color: "#e2b24e",
                marginTop: 4,
              }}
            >
              ROULETTE
            </div>
          </div>
        </div>
      )}

      {/* Case File Reveal Title Card on Shot #05 (positioned cleanly above pod, zero subtitle collision!) */}
      {n === 5 && (
        <div
          style={{
            position: "absolute",
            top: 295,
            left: 48,
            right: 48,
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontFamily: "'Arial Black', 'Helvetica Neue', sans-serif",
              fontSize: 38,
              letterSpacing: 2,
              color: "#f6efe0",
              textShadow: "0 4px 16px rgba(0,0,0,0.95)",
            }}
          >
            DAS RUSSISCHE <span style={{ color: "#f0a830" }}>SCHLAFEXPERIMENT</span>
          </div>
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 22,
              letterSpacing: 4,
              color: "#c8bfa8",
              marginTop: 8,
              textShadow: "0 2px 10px rgba(0,0,0,0.9)",
            }}
          >
            AKTE 015 // TAG FÜNFZEHN
          </div>
        </div>
      )}

      {/* Clean Gold-Bordered Top Case-File & Day Badge (#06..#102, safely inside platform top zone) */}
      {dayLabel && (
        <div
          style={{
            position: "absolute",
            top: 98,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "rgba(14, 17, 15, 0.84)",
              border: "2px solid rgba(214, 170, 78, 0.78)",
              borderRadius: 999,
              padding: "7px 26px",
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              fontWeight: 800,
              fontSize: 20,
              letterSpacing: 2.2,
              color: "#e6ddc4",
              boxShadow: "0 6px 18px rgba(0,0,0,0.5)",
            }}
          >
            LICHT AUS ROULETTE · DAS RUSSISCHE SCHLAFEXPERIMENT
          </div>
          <div
            style={{
              background: "rgba(18, 22, 18, 0.88)",
              border: "1.5px solid rgba(232, 178, 66, 0.65)",
              borderRadius: 999,
              padding: "4px 20px",
              fontFamily: "monospace",
              fontWeight: 800,
              fontSize: 20,
              letterSpacing: 2,
              color: "#f2ba49",
            }}
          >
            • {dayLabel}
          </div>
        </div>
      )}

      {/* Episode Master Audio Track (Studio Preview + Studio Playback) */}
      <Audio src={staticFile("episodes/ep17-schlafexperiment/mix.wav")} />

      {/* Burned-in German Kinetic Subtitles */}
      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={isSubTop17(shot) ? "top" : "bottom"}
          maxWordsPerLine={4}
          maxChars={24}
        />
      ) : null}

      {/* Gentle closing fade-to-black on final 0.8s of Shot #102 */}
      {fadeOutOpacity > 0 && (
        <AbsoluteFill style={{ background: "#000000", opacity: fadeOutOpacity, pointerEvents: "none" }} />
      )}

      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
