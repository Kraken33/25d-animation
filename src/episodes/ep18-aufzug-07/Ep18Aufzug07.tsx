import React, { useEffect, useMemo } from "react";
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
  type LiveCharCard,
} from "../../engine/liveChar";
import type { DrawCharOpts } from "../../engine/modernChar";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import {
  applyCamPose,
  CAM_CURVES,
  handheld,
  type CamPose,
} from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadShake,
  beatLeanIn,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
  walkAlong,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep18-aufzug-07/voice/words.json";
import {
  BRANDT_CFG,
  CLARA_CFG,
  DR_KAESTNER_CFG,
  DR_VOIGT_CFG,
  ELEVATOR_STRANGERS,
  HERO_CFG,
  HERO_NO_BAG_CFG,
  MARKUS_CFG,
  WEBER_CFG,
} from "./cast";
import {
  activeShot18,
  B18,
  createEp18Screens,
  isSubTop18,
  paintClipboard,
  paintEtageMinusOneCctv,
  paintFloorStrip,
  paintIntercom,
  paintMainLed,
  shotProgress18,
  type ShotKey18,
} from "./screens";
import {
  Briefcase3D,
  Corridor40Set,
  ElevatorCabinSet,
  HeavyToolbox3D,
  KeycardSeed3D,
  MessengerBag3D,
  ObservationLabSet,
  ShaftSet,
  SoundstageSet,
  useElevatorMaterials,
} from "./ElevatorWorld";

export const EP18_FRAMES = B18.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/**
 * Staggered standing positions inside the 4.6m × 4.4m Elevator 07 cabin for the 9 strangers.
 * Order matches ELEVATOR_STRANGERS:
 *   0: Clara, 1: Herr Weber, 2: Herr Brandt, 3: Markus,
 *   4: Hannah, 5: Jonas, 6: Sophie, 7: Tim, 8: Laura
 * Carefully spaced so zero 2D Bézier cards intersect or block the back-wall LED/brass plaque!
 */
const CABIN_SLOTS: { x: number; z: number; seed: number; scale: number }[] = [
  // Front-mid flanks (Clara & Weber frame foreground OTS shots cleanly!)
  { x: -1.18, z: 0.35, seed: 11, scale: 0.96 }, // 0: Clara
  { x: 1.24, z: 0.42, seed: 12, scale: 0.98 },  // 1: Herr Weber
  // Mid-center flanks (Brandt & Markus prominent!)
  { x: -1.58, z: -0.48, seed: 13, scale: 1.03 }, // 2: Herr Brandt
  { x: 1.56, z: -0.52, seed: 14, scale: 1.04 },  // 3: Markus
  // Mid-back row
  { x: -0.52, z: -0.78, seed: 15, scale: 0.96 }, // 4: Hannah
  { x: 0.56, z: -0.82, seed: 16, scale: 1.00 },  // 5: Jonas
  // Back row beneath LED screen (low enough that overhead screen y=2.66 stays 100% clear!)
  { x: -1.32, z: -1.48, seed: 17, scale: 0.95 }, // 6: Sophie
  { x: 0.02, z: -1.55, seed: 18, scale: 0.98 },  // 7: Tim
  { x: 1.32, z: -1.46, seed: 19, scale: 0.96 },  // 8: Laura
];

/** Deterministic floating dust motes (zero Math.random!) */
const DUST_COUNT = 42;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 4.4,
    y: 0.35 + h(2) * 3.1,
    z: (h(3) - 0.5) * 4.2,
    sp: 0.25 + h(4) * 0.45,
    ph: h(5) * Math.PI * 2,
  };
});

/** Formats countdown seconds as MM:SS */
function fmtTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/** Cinematic 3D camera choreography for every shot (Act 1 fully authored + Acts 2–5 ready for act-by-act polish). */
function getCamPose18(shot: ShotKey18, p: number, t: number): CamPose {
  const [hx, hy] = handheld(t, 0.012, 7.1);
  const sp = CAM_CURVES.heavy(p);

  switch (shot) {
    // ===================== ACT 1: HOOK & ÜBERGEWICHT (s01–s09) =====================
    case "s01":
    case "s02": {
      // High-velocity 4-beat viral hook (0.00 -> 5.05s):
      //   0.00..1.35s: Explosive 1.15s last-second sprint straight through fast-closing "0|7" doors + SLAM at 1.32s!
      //   1.35..2.75s: Snappy punch-in on Lukas panting in pure relief right in front of closed "07" doors!
      //   2.75..3.90s: Dramatic low-angle Dutch cut onto the locked "0|7" steel seam & pulsing crimson beacons!
      //   3.90..5.05s: Tight hero CU — his relieved smile drops into an uneasy double-take right before 9 strangers!
      const hookT = Math.max(0, t - B18.s01);
      if (hookT < 1.35) {
        const push = CAM_CURVES.rushIn(clamp01(hookT / 1.32));
        const slamT = hookT - 1.26;
        const shake = slamT >= 0 ? Math.sin(slamT * 130) * (1 - clamp01(slamT / 0.24)) * 0.075 : 0;
        return {
          pos: [lerp(0.0, -0.10, push) + hx * 0.55 + shake, lerp(1.48, 1.42, push) + hy * 0.4 + shake * 0.5, lerp(3.95, 3.35, push)],
          look: [lerp(0.0, 0.14, push), lerp(1.48, 1.42, push), lerp(-1.5, 0.05, push)],
          fov: lerp(56, 51, push),
          roll: lerp(0.0, -0.022, push) + shake * 0.25,
        };
      }
      if (hookT < 2.75) {
        const bp = CAM_CURVES.heavy((hookT - 1.35) / 1.40);
        const tailShake = hookT < 1.56 ? Math.sin((hookT - 1.26) * 130) * (1 - (hookT - 1.26) / 0.30) * 0.055 : 0;
        return {
          pos: [lerp(-0.10, -0.04, bp) + hx * 0.35 + tailShake, lerp(1.42, 1.44, bp) + hy * 0.3, lerp(3.35, 3.10, bp)],
          look: [0.16, 1.44, 0.25],
          fov: 48,
          roll: lerp(-0.016, 0.008, bp),
        };
      }
      if (hookT < 3.90) {
        // Dramatic low-angle Dutch cut straight onto the slammed "0|7" steel bulkhead & pulsing red beacons!
        const dp = CAM_CURVES.heavy((hookT - 2.75) / 1.15);
        const lockT = hookT - 2.95;
        const clank = lockT >= 0 && lockT < 0.20 ? Math.sin(lockT * 135) * (1 - lockT / 0.20) * 0.045 : 0;
        return {
          pos: [lerp(-0.52, -0.22, dp) + clank, lerp(1.06, 1.28, dp) + clank * 0.5, lerp(2.72, 2.25, dp)],
          look: [0.0, lerp(1.68, 2.08, dp), 0.0],
          fov: 50,
          roll: lerp(0.036, 0.018, dp),
        };
      }
      // 3.90..5.05s: Tight front hero CU — relieved grin fades into uneasy double-take sensing 9 strangers behind!
      const ep = CAM_CURVES.heavy((hookT - 3.90) / 1.15);
      return {
        pos: [lerp(0.16, 0.22, ep) + hx * 0.3, 1.40 + hy * 0.25, lerp(2.68, 2.46, ep)],
        look: [0.22, 1.40, 1.34],
        fov: 38,
        roll: lerp(0.0, -0.016, ep),
      };
    }
    case "s03": {
      // Smooth left->right POV sweep across the packed cabin so ALL 9 distinct strangers are clearly visible & countable!
      const sweep = CAM_CURVES.heavy(p);
      return {
        pos: [lerp(-1.42, 1.42, sweep) + hx * 0.45, lerp(1.56, 1.56, sweep) + Math.sin(p * Math.PI) * 0.08 + hy * 0.35, 2.04],
        look: [lerp(-1.18, 1.18, sweep), lerp(1.36, 1.36, sweep) + Math.sin(p * Math.PI) * 0.10, -1.08],
        fov: 60,
        roll: lerp(-0.014, 0.014, sweep),
      };
    }
    case "s04": {
      // Crisp high-angle macro push-in: FULL 600 KG LED + FULL brass plaque cleanly below top sub!
      return {
        pos: [lerp(-0.20, 0.0, sp) + hx * 0.35, lerp(2.26, 2.34, sp) + hy * 0.3, lerp(1.42, 0.96, sp)],
        look: [0.0, 2.28, -2.10],
        fov: 48,
      };
    }
    case "s05": {
      // Low-angle upward cabin tilt as fluorescent lights flicker & brakes slam violently!
      const jolt = p > 0.32 && p < 0.68 ? Math.sin((p - 0.32) * 85) * (1 - (p - 0.32) / 0.36) * 0.11 : 0;
      return {
        pos: [-0.55 + hx + jolt * 0.5, 1.15 + jolt, 1.95],
        look: [0.10, lerp(1.75, 2.25, sp), -0.95],
        fov: 56,
        roll: lerp(0.01, -0.04, sp) + jolt * 0.22,
      };
    }
    case "s06": {
      // Tight dramatic ceiling angle on rotating crimson emergency beacon igniting blood-red alarm!
      return {
        pos: [lerp(0.68, -0.45, sp), 2.55 + hy * 0.4, lerp(0.85, 0.55, sp)],
        look: [0.0, 3.38, -0.45],
        fov: 46,
        roll: lerp(-0.04, 0.03, sp),
      };
    }
    case "s07": {
      // Aggressive push-in on giant crimson LED: ENTIRE red bezel (ÜBERGEWICHT 680 KG · 10:00) crisp & unclipped!
      return {
        pos: [lerp(0.14, 0.0, sp) + hx * 0.35, 2.55 + hy * 0.25, lerp(1.22, 0.78, sp)],
        look: [0.0, 2.58, -2.10],
        fov: 46,
        roll: lerp(0.018, 0.0, sp),
      };
    }
    case "s08": {
      // Tight emotional close-up of Lukas's shocked face (head ~58% portrait width, centered cleanly above bottom sub!)
      return {
        pos: [0.14 + hx * 0.3, 1.38 + hy * 0.25, lerp(-0.38, -0.18, sp)],
        look: [0.12, 1.38, 1.18],
        fov: 38,
        roll: -0.015,
      };
    }
    case "s09": {
      // Over-the-shoulder past Clara (left) & Lukas/Weber (right) gazing up at ticking crimson 680 KG screen!
      return {
        pos: [lerp(-0.42, 0.08, sp) + hx * 0.5, lerp(1.48, 1.56, sp) + hy * 0.4, lerp(1.92, 1.66, sp)],
        look: [0.0, 2.02, -2.10],
        fov: 54,
      };
    }

    // ===================== ACT 2: LOGICAL PLAN FAILS (s10–s19) =====================
    case "s10": {
      // Sweeping low-angle pan across the entire red-lit cabin as ALL 9 heads snap accusingly toward Lukas!
      return {
        pos: [lerp(-1.32, 1.32, sp) + hx * 0.5, 1.44 + hy * 0.4, 1.92],
        look: [lerp(-1.08, 1.08, sp), 1.34, -1.05],
        fov: 56,
        roll: lerp(-0.022, 0.022, sp),
      };
    }
    case "s11": {
      // Tight Dutch-angle close-up on Lukas cornered ("Du warst der Letzte.")
      return {
        pos: [lerp(-0.22, -0.06, sp) + hx * 0.3, 1.38 + hy * 0.25, lerp(-0.36, -0.16, sp)],
        look: [0.10, 1.38, 1.18],
        fov: 38,
        roll: 0.026,
      };
    }
    case "s12": {
      // Oblique 3/4 mid-wide pushing down toward Lukas dropping his bag into the open hatch (full head + keycard!)
      return {
        pos: [lerp(1.62, 1.32, sp) + hx * 0.4, lerp(1.38, 1.24, sp) + hy * 0.3, lerp(2.05, 1.78, sp)],
        look: [-0.08, lerp(1.04, 0.90, sp), 0.58],
        fov: 52,
        roll: -0.016,
      };
    }
    case "s13": {
      // Steep downward Dutch macro right into the dark recessed shaft as the bag tumbles into the abyss!
      return {
        pos: [lerp(0.24, 0.08, sp) + hx * 0.3, lerp(1.22, 0.92, sp), lerp(1.18, 1.02, sp)],
        look: [0.0, lerp(-1.25, -2.4, sp), 0.65],
        fov: 54,
        roll: -0.038,
      };
    }
    case "s14": {
      // Energetic oblique side-angle inside cabin as Brandt, Hannah & Laura hurl coats & briefcases down!
      return {
        pos: [lerp(-1.55, -1.18, sp) + hx * 0.7, 1.46 + hy * 0.5, lerp(1.68, 1.48, sp)],
        look: [0.22, 0.94, 0.28],
        fov: 54,
        roll: 0.022,
      };
    }
    case "s15": {
      // Low dramatic angle beside open hatch as sturdy Markus heaves the heavy red steel toolbox down (full head!)
      const dropImpact = p > 0.68 && p < 0.88 ? Math.sin((p - 0.68) * 95) * (1 - (p - 0.68) / 0.20) * 0.045 : 0;
      return {
        pos: [lerp(1.48, 1.22, sp) + dropImpact, 1.06 + dropImpact * 0.6, lerp(2.02, 1.78, sp)],
        look: [-0.14, 1.04, 0.48],
        fov: 54,
        roll: 0.024,
      };
    }
    case "s16": {
      // Dramatic low-angle upward wide: all 10 passengers tilt heads up hopefully toward the LED screen!
      return {
        pos: [lerp(-0.18, 0.22, sp) + hx * 0.4, 0.92 + hy * 0.3, lerp(1.98, 1.72, sp)],
        look: [0.0, 1.88, -1.55],
        fov: 58,
      };
    }
    case "s17": {
      // Snap punch-in on giant crimson LED: stubbornly frozen at 680 KG (zero grams dropped!)
      return {
        pos: [lerp(-0.12, 0.0, sp) + hx * 0.3, 2.55 + hy * 0.2, lerp(1.24, 0.82, sp)],
        look: [0.0, 2.58, -2.10],
        fov: 46,
      };
    }
    case "s18": {
      // Clean tight 3-shot stunned reaction dolly: Clara (left) · Lukas (center) · Herr Weber (right)!
      return {
        pos: [lerp(-0.20, 0.18, sp) + hx * 0.4, 1.44 + hy * 0.3, lerp(1.82, 1.60, sp)],
        look: [0.0, 1.38, -0.25],
        fov: 48,
        roll: -0.012,
      };
    }
    case "s19": {
      // Tilted tension push-in straight onto pulsing yellow-on-red 05:00 countdown box (zero edge clip!)
      return {
        pos: [lerp(0.12, 0.0, sp) + hx * 0.3, lerp(2.50, 2.42, sp) + hy * 0.2, lerp(1.28, 0.86, sp)],
        look: [0.0, 2.44, -2.10],
        fov: 46,
        roll: lerp(-0.026, -0.010, sp),
      };
    }

    // ===================== ACT 3: MID-VIDEO ANOMALY (s20–s28) =====================
    case "s20": {
      // Energetic oblique push-in on Lukas stepping forward urgently calling out the weight count!
      return {
        pos: [lerp(0.68, 0.42, sp) + hx * 0.4, 1.34 + hy * 0.3, lerp(1.52, 1.18, sp)],
        look: [-0.06, 1.38, -0.25],
        fov: 48,
        roll: -0.018,
      };
    }
    case "s21": {
      // Brisk sweeping pan across ALL 9 commuters calling out their real weights!
      return {
        pos: [lerp(-1.36, 1.36, sp) + hx * 0.45, 1.48 + hy * 0.3, 1.92],
        look: [lerp(-1.12, 1.12, sp), 1.38, -1.05],
        fov: 56,
        roll: lerp(-0.018, 0.018, sp),
      };
    }
    case "s22": {
      // Razor-tight crash push-in on Lukas's stunned frozen realization ("Doch du erstarrst.")
      return {
        pos: [lerp(-0.14, -0.02, sp) + hx * 0.25, 1.40 + hy * 0.2, lerp(0.95, 0.68, sp)],
        look: [0.0, 1.40, -0.35],
        fov: 38,
        roll: 0.024,
      };
    }
    case "s23": {
      // High-corner diagonal cabin wide: all 10 passengers visible below diegetic 10 PERSONEN = 580 KG HUD!
      return {
        pos: [lerp(-1.42, -1.08, sp) + hx * 0.4, 2.28 + hy * 0.3, lerp(1.92, 1.66, sp)],
        look: [0.12, 1.32, -0.82],
        fov: 58,
      };
    }
    case "s24": {
      // Dramatic low-angle heroic push-in on Lukas shouting upward ("Ihr seid UNTER dem Limit!")
      return {
        pos: [lerp(0.36, 0.14, sp) + hx * 0.35, 1.08 + hy * 0.25, lerp(1.18, 0.92, sp)],
        look: [0.0, 1.46, -0.28],
        fov: 44,
        roll: -0.026,
      };
    }
    case "s25": {
      // Harsh tilted whip-snap onto stubborn crimson 680 KG LED!
      return {
        pos: [0.0 + hx * 0.3, 2.55 + hy * 0.2, lerp(1.26, 0.80, sp)],
        look: [0.0, 2.58, -2.10],
        fov: 46,
        roll: 0.022,
      };
    }
    case "s26": {
      // Oblique 3/4 along right cabin wall: Herr Weber's reaching arm pressing the glowing red NOTRUF button!
      return {
        pos: [lerp(0.32, 0.56, sp) + hx * 0.35, 1.32 + hy * 0.25, lerp(1.18, 0.92, sp)],
        look: [1.88, 1.24, -0.52],
        fov: 50,
        roll: -0.014,
      };
    }
    case "s27": {
      // Punch-in macro on giant crimson VERBINDUNG BLOCKIERT flash with damped buzzer recoil!
      const buz = p < 0.22 ? Math.sin(p * 130) * (1 - p / 0.22) * 0.05 : 0;
      return {
        pos: [buz, 2.55 + buz * 0.4, lerp(1.26, 0.78, sp)],
        look: [0.0, 2.58, -2.10],
        fov: 46,
      };
    }
    case "s28": {
      // Chaotic low-angle cabin pan: 02:00 crimson timer overhead as Brandt & crowd erupt in panic!
      return {
        pos: [lerp(0.62, -0.58, sp) + hx * 0.8, 1.34 + hy * 0.6, lerp(1.92, 1.68, sp)],
        look: [0.0, 1.62, -1.65],
        fov: 56,
        roll: lerp(0.022, -0.026, sp),
      };
    }

    // ===================== ACT 4: CRISIS, BETRAYAL & DROP (s29–s39) =====================
    case "s29": {
      // Low-angle Dutch push-in on Herr Brandt furiously shouting & pointing straight at Lukas!
      return {
        pos: [lerp(0.42, 0.16, sp) + hx * 0.4, 1.12 + hy * 0.3, lerp(1.36, 1.02, sp)],
        look: [-0.08, 1.40, -0.35],
        fov: 44,
        roll: 0.030,
      };
    }
    case "s30": {
      // Cornered tight push-in on Lukas shouting desperately ("Du schreist, die Waage lügt –")
      return {
        pos: [lerp(-0.26, -0.04, sp) + hx * 0.35, 1.38 + hy * 0.25, lerp(1.06, 0.78, sp)],
        look: [0.02, 1.38, -0.45],
        fov: 40,
        roll: -0.024,
      };
    }
    case "s31": {
      // Dynamic handheld struggle angle framed cleanly over open square hatch (full headroom for Lukas + Brandt & Markus!)
      const throwShake = p > 0.45 && p < 0.72 ? Math.sin((p - 0.45) * 95) * 0.045 : 0;
      return {
        pos: [lerp(1.18, 0.82, sp) + hx * 0.8 + throwShake, lerp(1.54, 1.28, sp) + hy * 0.5, lerp(2.38, 2.15, sp)],
        look: [0.0, lerp(1.12, 0.72, sp), 0.62],
        fov: 56,
        roll: lerp(-0.022, 0.028, sp),
      };
    }
    case "s32": {
      // Inside ShaftSet: diagonal wide looking down onto the narrow steel I-beam (y=-2.05) as Lukas drops cleanly from open chute!
      const landJolt = p > 0.45 && p < 0.68 ? Math.sin((p - 0.45) * 95) * (1 - (p - 0.45) / 0.23) * 0.06 : 0;
      return {
        pos: [lerp(1.52, 1.18, sp) + hx * 0.5, lerp(-0.45, -0.98, sp) + landJolt, lerp(2.08, 1.82, sp)],
        look: [0.0, -1.24, 0.0],
        fov: 54,
        roll: -0.024,
      };
    }
    case "s33": {
      // Steep dramatic low-angle POV from INSIDE the shaft pit looking straight UP past the brass rim at 9 looming faces!
      return {
        pos: [0.0 + hx * 0.3, lerp(-0.52, -0.36, sp), 0.96],
        look: [0.0, 1.28, -0.68],
        fov: 62,
        roll: lerp(-0.018, 0.018, sp),
      };
    }
    case "s34": {
      // Intimate emotional push-in on Clara (left) & Herr Weber (right) fully framed & hesitating in horror (Ep 2 setup!)
      return {
        pos: [0.0 + hx * 0.3, 1.38 + hy * 0.2, lerp(1.98, 1.66, sp)],
        look: [0.0, 1.34, -0.35],
        fov: 50,
      };
    }
    case "s35": {
      // Tight crimson push-in on ticking 00:10 LED countdown ("10 Sekunden.")
      return {
        pos: [0.0 + hx * 0.3, 2.55 + hy * 0.2, lerp(1.24, 0.76, sp)],
        look: [0.0, 2.56, -2.10],
        fov: 46,
      };
    }
    case "s36": {
      // Inside ShaftSet: overhead hatch SLAMS shut with camera shake -> tilts down as Lukas slips on I-beam!
      const slamShake = p < 0.28 ? Math.sin(p * 120) * (1 - p / 0.28) * 0.075 : 0;
      return {
        pos: [lerp(1.12, 0.84, sp) + slamShake, lerp(-0.95, -1.35, sp) + slamShake * 0.5, lerp(1.78, 1.48, sp)],
        look: [0.0, lerp(-0.65, -1.38, sp), 0.0],
        fov: 52,
        roll: lerp(0.015, 0.042, sp),
      };
    }
    case "s37": {
      // Iconic 3-beat rhythmic hard cuts ("Fünf. Vier. Drei."):
      if (p < 0.34) {
        // "Fünf." -> tight pulsing 00:05 crimson LED
        return { pos: [0.0, 2.48, 0.92], look: [0.0, 2.48, -2.10], fov: 44, roll: -0.02 };
      }
      if (p < 0.67) {
        // "Vier." -> extreme tight close-up on Lukas's terrified face in shaft light!
        return { pos: [0.08, -0.78, 1.05], look: [0.0, -0.82, 0.0], fov: 36, roll: 0.025 };
      }
      // "Drei." -> tight pulsing 00:03 crimson LED
      return { pos: [0.0, 2.46, 0.78], look: [0.0, 2.46, -2.10], fov: 42, roll: 0.02 };
    }
    case "s38": {
      // Dramatic falling camera strictly INSIDE shaft walls (z=1.96 < 2.25!) tracking full flailing body & kicking legs!
      const fallY = lerp(-2.55, -7.85, Math.pow(p, 1.42));
      return {
        pos: [lerp(0.28, -0.24, p) + hx * 0.7, fallY + 1.02, 1.96],
        look: [0.0, fallY + 0.90, 0.52],
        fov: 64,
        roll: lerp(-0.04, 0.06, p),
      };
    }
    case "s39": {
      // Sensory vacuum: dark shaft fading smoothly into blinding white flash before Act 5!
      return {
        pos: [0.0, -7.8, 1.85],
        look: [0.0, -8.2, 0.0],
        fov: 56,
      };
    }

    // ===================== ACT 5: COLOR-SHOCK PARADIGM SHIFT & ETAGE -1 (s40–s52) =====================
    case "s40": {
      // Low oblique angle beside clean padded blue crash mat with damped impact recoil at p=0.24!
      const hitT = p - 0.24;
      const matRecoil = hitT >= 0 && hitT < 0.26 ? Math.sin(hitT * 85) * (1 - hitT / 0.26) * 0.055 : 0;
      return {
        pos: [lerp(2.45, 1.98, sp) + hx * 0.35, 1.05 - matRecoil + hy * 0.25, lerp(2.68, 2.28, sp)],
        look: [0.0, lerp(0.95, 1.08, sp), 0.0],
        fov: 52,
      };
    }
    case "s41": {
      // COLOR SHOCK! Giant overhead studio floodlights ignite — sweeping upward warehouse reveal!
      return {
        pos: [lerp(-2.25, -1.55, sp) + hx * 0.4, lerp(0.95, 1.65, sp) + hy * 0.3, lerp(3.15, 4.15, sp)],
        look: [0.0, lerp(3.6, 2.35, sp), -0.8],
        fov: 58,
      };
    }
    case "s42": {
      // Grand wide architectural pull-back: AUFZUG 07 hangs harmlessly on hydraulic rig inside ground-floor hall!
      return {
        pos: [lerp(3.55, 4.35, sp) + hx * 0.3, lerp(2.35, 2.75, sp), lerp(5.15, 6.25, sp)],
        look: [0.0, 2.05, -0.6],
        fov: 56,
      };
    }
    case "s43": {
      // Lukas looks up past the steel catwalk, railings & telemetry server racks into the glowing TEST 07 observation booth!
      return {
        pos: [lerp(-1.55, -0.85, sp) + hx * 0.3, lerp(1.58, 1.92, sp), lerp(0.15, -1.25, sp)],
        look: [0.0, 2.95, -6.6],
        fov: 54,
      };
    }
    case "s44": {
      // Inside sterile clinical lab: Dr. Kästner (left) & Dr. Voigt (right) SEATED in swivel chairs behind glowing console!
      return {
        pos: [lerp(1.08, 0.62, sp) + hx * 0.3, 1.42 + hy * 0.2, lerp(2.22, 1.85, sp)],
        look: [0.0, 1.32, -0.92],
        fov: 48,
      };
    }
    case "s45": {
      // Crisp macro push-in on Dr. Kästner's full wooden clipboard cleanly below top subtitle (proud at z=+0.18!)
      return {
        pos: [0.0 + hx * 0.2, 1.66 + hy * 0.2, lerp(2.68, 2.38, sp)],
        look: [0.0, 1.62, 0.18],
        fov: 48,
        roll: -0.014,
      };
    }
    case "s46": {
      // Inside clinical lab looking through glass: clean unobstructed view of BOTH fists violently slamming glass!
      const hit1 = p >= 0.16 && p < 0.28 ? Math.sin((p - 0.16) * 140) * (1 - (p - 0.16) / 0.12) * 0.065 : 0;
      const hit2 = p >= 0.38 && p < 0.50 ? Math.sin((p - 0.38) * 140) * (1 - (p - 0.38) / 0.12) * 0.075 : 0;
      const shake = hit1 + hit2;
      return {
        pos: [lerp(-0.18, 0.06, sp) + shake, 1.44 + shake * 0.5, lerp(0.55, 0.32, sp)],
        look: [0.0, 1.32, -1.48],
        fov: 48,
        roll: shake * 0.35,
      };
    }
    case "s47": {
      // Inside Elevator 07: LED flips BRIGHT EMERALD GREEN (599 KG — DANKE) while passengers cheer in relief!
      return {
        pos: [0.0 + hx * 0.3, lerp(2.05, 2.28, sp), lerp(1.92, 1.28, sp)],
        look: [0.0, 2.22, -2.10],
        fov: 52,
      };
    }
    case "s48": {
      // Doors stay locked — lighting snaps BLOOD-RED as LED plunges to ZIEL-ETAGE: -1!
      return {
        pos: [lerp(0.28, 0.0, sp) + hx * 0.4, lerp(1.88, 2.15, sp), lerp(1.92, 1.32, sp)],
        look: [0.0, 2.12, -2.10],
        fov: 52,
        roll: lerp(0.0, -0.032, sp),
      };
    }
    case "s49": {
      // Clinical lab oblique push-in: SEATED Dr. Voigt's sinister grin + glowing crimson start button cleanly centered!
      return {
        pos: [lerp(0.68, 0.48, sp) + hx * 0.25, 1.36 + hy * 0.2, lerp(1.78, 1.42, sp)],
        look: [0.46, 1.18, -0.55],
        fov: 48,
      };
    }
    case "s50": {
      // Chilling tight close-up on SEATED Dr. Kästner speaking calmly ("Phase 1 war nur der Filter.")
      return {
        pos: [lerp(-0.26, -0.38, sp) + hx * 0.2, 1.34 + hy * 0.2, lerp(0.65, 0.42, sp)],
        look: [-0.52, 1.34, -0.92],
        fov: 38,
      };
    }
    case "s51": {
      // Warehouse high wide: AUFZUG 07 smoothly sinks down into the dark sub-floor ETAGE -1 pit!
      return {
        pos: [lerp(2.85, 3.35, sp) + hx * 0.3, 2.55, lerp(4.45, 4.95, sp)],
        look: [0.0, lerp(1.45, 0.35, sp), 0.0],
        fov: 54,
      };
    }
    case "s52": {
      // Final 2.3s chilling CCTV sneak-peek of ETAGE -1 (9 GÄSTE · 8 STÜHLE) — full bezel cleanly inside frame!
      return {
        pos: [0.0, 1.68, lerp(3.04, 2.74, sp)],
        look: [0.0, 1.62, 0.22],
        fov: 48,
      };
    }

    // Default fallback for Acts 2–5 (will be authored act-by-act after Act 1 review)
    default:
      return {
        pos: [0.55, 1.58, 1.85],
        look: [0.0, 1.62, -1.8],
        fov: 52,
      };
  }
}

const Ep18Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const mats = useElevatorMaterials();
  const screens = useMemo(() => createEp18Screens(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
    [shadowTex]
  );

  // Create charming 2D Bézier LiveCharCards (3x supersampled + aligned 3D normal dome + Klaus light wrap!)
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.14);
    const heroNoBag = createLiveCharCard(HERO_NO_BAG_CFG, 0.14);
    const strangers = ELEVATOR_STRANGERS.map((cfg) => createLiveCharCard(cfg, 0.14));
    const kaestner = createLiveCharCard(DR_KAESTNER_CFG, 0.14);
    const voigt = createLiveCharCard(DR_VOIGT_CFG, 0.14);
    return { hero, heroNoBag, strangers, kaestner, voigt };
  }, []);

  useEffect(() => {
    return () => {
      mats.dispose();
      screens.dispose();
      shadowTex.dispose();
      shadowMat.dispose();
      cards.hero.dispose();
      cards.heroNoBag.dispose();
      cards.strangers.forEach((c) => c.dispose());
      cards.kaestner.dispose();
      cards.voigt.dispose();
    };
  }, [mats, screens, shadowTex, shadowMat, cards]);

  // Deterministic floating dust geometry
  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_COUNT * 3);
    DUST_SEEDS.forEach((d, i) => {
      pos[i * 3] = d.x;
      pos[i * 3 + 1] = d.y;
      pos[i * 3 + 2] = d.z;
    });
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  const shot = activeShot18(t);
  const p = shotProgress18(t, shot);

  // Determine active world & alarm mood
  const world: "corridor" | "cabin" | "shaft" | "soundstage" | "lab" =
    shot === "s01" || shot === "s02"
      ? "corridor"
      : shot === "s32" ||
          shot === "s36" ||
          (shot === "s37" && p >= 0.34 && p < 0.67) ||
          shot === "s38" ||
          shot === "s39"
        ? "shaft"
        : shot === "s40" || shot === "s41" || shot === "s42" || shot === "s43" || shot === "s51"
          ? "soundstage"
          : shot === "s44" || shot === "s45" || shot === "s46" || shot === "s49" || shot === "s50" || shot === "s52"
            ? "lab"
            : "cabin";

  const floodlightsOn =
    shot === "s40"
      ? 0.0
      : shot === "s41"
        ? CAM_CURVES.land(clamp01((p - 0.06) / 0.14))
        : world === "soundstage"
          ? 1.0
          : 0.0;
  const isGreenRelief = shot === "s47";
  const isMinusOne = shot === "s48" || shot === "s51" || shot === "s52";
  const alarmOn = (t >= B18.s06 - 1e-4 && t < B18.s40) || isMinusOne;
  const isFlicker = shot === "s05";

  // Deterministic fluorescent flicker in s05
  const lightFlicker = isFlicker
    ? Math.sin(t * 58) * Math.cos(t * 27) > -0.15
      ? 0.9
      : 0.08
    : 1.0;

  // Apply Klaus painterly shader mood synchronously (massive color-shock flip in Act 5!)
  const mood: KlausMood =
    world === "soundstage"
      ? floodlightsOn > 0.3
        ? "day_yard"
        : "cold_shock"
      : world === "lab"
        ? "cold_shock"
        : world === "corridor"
          ? "warm_bunker"
          : isGreenRelief
            ? "warm_bunker"
            : alarmOn
              ? "pipe_dark"
              : "warm_bunker";
  setKlausMood(mood);

  // Fog setup
  const fogColor =
    world === "soundstage"
      ? floodlightsOn > 0.3
        ? "#c9dfee"
        : "#121a28"
      : world === "lab"
        ? "#18283b"
        : world === "corridor"
          ? "#261d1c"
          : isGreenRelief
            ? "#0d261f"
            : alarmOn
              ? "#21070a"
              : "#1c1a1c";
  if (!(scene.fog instanceof THREE.FogExp2)) {
    scene.fog = new THREE.FogExp2(fogColor, 0.026);
  } else {
    scene.fog.color.set(fogColor);
    scene.fog.density =
      world === "soundstage"
        ? floodlightsOn > 0.3
          ? 0.014
          : 0.028
        : world === "lab"
          ? 0.018
          : world === "corridor"
            ? 0.026
            : alarmOn
              ? 0.036
              : 0.022;
  }
  scene.background = new THREE.Color(fogColor);

  // Apply camera pose
  const camPose = getCamPose18(shot, p, t);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);
  const camPos = camPose.pos;

  // Update dynamic diegetic LED screens synchronously
  if (world === "corridor") {
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "40", "amber");
  } else if (shot === "s03" || shot === "s04") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "normal",
      weightKg: 600,
      subLine: "MAX. 9 PERSONEN  ·  ETAGE 40",
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "40", "amber");
  } else if (shot === "s05") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "flicker",
      weightKg: 600,
      subLine: "SENSOR-FEHLER...",
      pulse: Math.sin(t * 42) * 0.5 + 0.5,
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "32", "red");
  } else if (shot === "s27") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "blocked",
      pulse: Math.sin(t * 22) * 0.5 + 0.5,
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "32", "red");
  } else if (shot === "s47" || shot === "s46") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, { mode: "green_ok" });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "00", "green");
  } else if (shot === "s48" || shot === "s49" || shot === "s50" || shot === "s51" || shot === "s52") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "minus_one",
      pulse: Math.sin(t * 9) * 0.5 + 0.5,
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "-1", "red");
  } else if (world === "soundstage" || world === "lab") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "alarm",
      weightKg: 680,
      timerStr: "00:00",
      subLine: "TEST 07 · PHASE 1 ABGESCHLOSSEN",
      pulse: 0.4,
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "00", "amber");
  } else if (alarmOn) {
    // Narrative countdown synced cleanly to script beats: 10:00 (s07) -> 05:00 (s19) -> 02:18 (s25) -> 02:00 (s28)
    let countdownSec = 600 - Math.floor(Math.max(0, t - B18.s07) * 1.1);
    if (shot === "s10" || shot === "s11") countdownSec = 588 - Math.floor((t - B18.s10) * 1.2);
    else if (shot === "s12" || shot === "s13" || shot === "s14" || shot === "s15") countdownSec = 420 - Math.floor((t - B18.s12) * 5.0);
    else if (shot === "s16" || shot === "s17" || shot === "s18") countdownSec = 314 - Math.floor((t - B18.s16) * 1.2);
    else if (shot === "s19") countdownSec = Math.max(298, 300 - Math.floor((t - B18.s19) * 1.0));
    else if (shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" || shot === "s24") countdownSec = 215 - Math.floor((t - B18.s20) * 4.5);
    else if (shot === "s25" || shot === "s26") countdownSec = 138 - Math.floor((t - B18.s25) * 2.0);
    else if (shot === "s28") countdownSec = Math.max(118, 120 - Math.floor((t - B18.s28) * 1.0));
    else if (shot === "s29" || shot === "s30" || shot === "s31") countdownSec = 78 - Math.floor((t - B18.s29) * 3.0);
    else if (shot === "s33" || shot === "s34") countdownSec = 24 - Math.floor((t - B18.s33) * 2.0);
    else if (shot === "s35") countdownSec = Math.max(9, 10 - Math.floor((t - B18.s35) * 1.0));
    else if (shot === "s37") countdownSec = p < 0.34 ? 5 : 3;

    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "alarm",
      weightKg: 680,
      timerStr: fmtTimer(countdownSec),
      subLine: "MAX. 600 KG  ·  BREMSEN LÖSEN IN:",
      pulse: Math.sin(t * 8) * 0.5 + 0.5,
    });
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "32", "red");
  }
  const intercomBlocked = t >= B18.s26 + 1.15;
  paintIntercom(screens.intercom.ctx, screens.intercom.tex, intercomBlocked);
  if (shot === "s45") {
    paintClipboard(screens.clipboard.ctx, screens.clipboard.tex, clamp01((p - 0.12) / 0.55));
  }
  if (shot === "s52") {
    paintEtageMinusOneCctv(screens.cctvMinusOne.ctx, screens.cctvMinusOne.tex, Math.sin(t * 9) * 0.5 + 0.5);
  }
  const redBtnPress = shot === "s49" ? CAM_CURVES.land(clamp01((p - 0.35) / 0.28)) : 0;
  const cabinDropY = shot === "s51" ? lerp(0.0, -3.35, CAM_CURVES.heavy(p)) : 0;
  // Blue crash mat physical compression when Lukas hits it in s40 (p=0.24..0.62)
  const matSquash =
    shot === "s40" && p >= 0.24 && p < 0.62
      ? Math.sin(((p - 0.24) / 0.38) * Math.PI) * Math.exp(-(p - 0.24) * 3.2)
      : 0;
  // Glass shock-ripple impact ring during Lukas's two fist-pounding strikes in s46 (p=0.16 & p=0.38)
  const glassImpact =
    shot === "s46"
      ? p >= 0.16 && p < 0.34
        ? clamp01((p - 0.16) / 0.18)
        : p >= 0.38 && p < 0.56
          ? clamp01((p - 0.38) / 0.18)
          : 0
      : 0;

  // Floor maintenance hatch opens in Act 2 s12–s15 AND Act 4 s31–s34, then slams shut in s36!
  const hatchOpen =
    shot === "s12"
      ? CAM_CURVES.land(clamp01(p / 0.25))
      : shot === "s13" || shot === "s14" || shot === "s15" || shot === "s32" || shot === "s33" || shot === "s34"
        ? 1.0
        : shot === "s31"
          ? CAM_CURVES.land(clamp01((p - 0.15) / 0.35))
          : shot === "s36"
            ? 1.0 - CAM_CURVES.rushIn(clamp01(p / 0.22))
            : 0.0;

  // Permanent continuity: once Lukas drops his crossbody bag in s12 (p >= 0.38), he wears HERO_NO_BAG_CFG!
  const heroDroppedBag = t >= B18.s12 + 0.82;
  const activeHeroCard = heroDroppedBag ? cards.heroNoBag : cards.hero;

  // Fast 1.32s closing-door hook: doors are ALREADY closing from frame 0 (0.76 -> 0.34 in 1.05s)
  // while Lukas sprints in, then SLAM shut (0.34 -> 0.0) right behind him at 1.32s!
  const hookT = Math.max(0, t - B18.s01);
  const corridorDoorOpen =
    shot === "s01" || shot === "s02"
      ? hookT < 1.05
        ? lerp(0.76, 0.34, hookT / 1.05)
        : lerp(0.34, 0.0, clamp01((hookT - 1.05) / 0.26))
      : 0;

  // Helper: Y-axis billboard facing camera
  const yawToCam = (x: number, z: number) => Math.atan2(camPos[0] - x, camPos[2] - z);

  // ================= CHARACTER ACTING & LOCOMOTION =================
  let heroPos: [number, number, number] = [0.12, 0, 1.18];
  let heroTiltZ = 0;
  let heroFlightAmt = 0;
  let heroVisible = true;
  let heroOpts: DrawCharOpts = {
    view: "front",
    expr: "nervous",
    armPose: "idle",
    liveTime: t,
    liveSeed: 1,
  };

  if (shot === "s01" || shot === "s02") {
    // High-velocity 1.15s last-second sprint -> SLAM (1.32s) -> relieved grin -> door lock cut -> uneasy turn!
    if (hookT < 1.15) {
      const sprintP = clamp01(hookT / 1.15);
      const w = walkAlong([0.22, 0, -4.4], [0.22, 0, 1.08], sprintP);
      const runPhase = (hookT * 2.85) % 1;
      const pump = Math.sin(runPhase * Math.PI * 2);
      heroFlightAmt = Math.max(0, Math.sin((runPhase * 4 - 0.35) * Math.PI));
      heroPos = w.pos;
      heroOpts = {
        view: "front",
        expr: hookT < 0.65 ? "angry_panic" : "relieved_squeeze",
        mouthOpen: hookT < 0.65 ? 0.48 : 0.28,
        armPose: "idle",
        armOffsetL: [-14 - pump * 14, -28 + pump * 38],
        armOffsetR: [14 - pump * 14, -28 - pump * 38],
        walkPhase: runPhase,
        runIntensity: 0.96,
        bodyLean: pump * 0.075,
        liveTime: t,
        liveSeed: 1,
      };
    } else if (hookT < 1.85) {
      const skidP = clamp01((hookT - 1.15) / 0.28);
      heroPos = [0.22, 0, lerp(1.08, 1.34, skidP)];
      heroOpts = {
        ...composeCharMotion(
          idlePersonality(t, "nervous", 2),
          beatStartle(hookT - 1.30, 0.50, 0.65)
        ),
        view: "front",
        expr: "relieved_squeeze",
        mouthOpen: 0.18,
        armPose: "hips",
        bodyLean: lerp(0.06, 0.0, skidP),
      };
    } else if (hookT < 2.75) {
      heroPos = [0.22, 0, 1.34];
      heroOpts = {
        ...composeCharMotion(
          idlePersonality(t, "calm", 2),
          beatDoubleBlink(hookT - 2.05)
        ),
        view: "front",
        expr: "happy_relief",
        mouthOpen: 0.12,
        armPose: "hips",
      };
    } else if (hookT < 3.90) {
      // Low-angle dramatic cut purely onto the slamming/locking "0|7" steel bulkhead & red beacons
      heroVisible = false;
    } else {
      // 3.90..5.05s: Tight hero CU — relieved smile drops as he senses quiet eyes behind him!
      const uneasy = hookT >= 4.28;
      heroPos = [0.22, 0, 1.34];
      heroOpts = {
        ...composeCharMotion(
          idlePersonality(t, uneasy ? "nervous" : "calm", 3),
          beatDoubleTake(hookT - 4.25, 1, 0.85),
          eyeSaccade(t, [
            { t: 3.90, x: 0.0, y: 0.0 },
            { t: 4.30, x: -0.45, y: 0.0 },
            { t: 4.70, x: 0.45, y: -0.08 },
          ])
        ),
        view: "front",
        expr: uneasy ? "nervous" : "happy_relief",
        mouthOpen: uneasy ? 0.22 : 0.10,
        armPose: uneasy ? "idle" : "hips",
      };
    }
  } else if (shot === "s03") {
    // Pure first-person POV sweeping cleanly left-to-right across all 9 strangers (zero foreground head blocking!)
    heroVisible = false;
  } else if (shot === "s04" || shot === "s06" || shot === "s07") {
    heroVisible = false;
  } else if (shot === "s05") {
    // Startled upward look as lights flicker & cabin jolts
    heroPos = [0.58, 0, 0.78];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 5),
        beatStartle(t - (B18.s05 + 0.35), 0.75, 1.1)
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.45,
      headTilt: -0.14,
      armPose: "plead",
    };
  } else if (shot === "s08") {
    // Tight hero close-up in crimson alarm light: frozen shock looking up!
    heroPos = [0.12, 0, 1.18];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 8),
        beatStartle(t - (B18.s08 + 0.12), 0.75, 0.9),
        beatLeanIn(t - (B18.s08 + 0.4), 1.2, -1, 0.9),
        eyeSaccade(t, [
          { t: B18.s08, x: 0.0, y: -0.55 },
          { t: B18.s08 + 0.85, x: -0.22, y: -0.45 },
          { t: B18.s08 + 1.35, x: 0.15, y: -0.55 },
        ])
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.58 + 0.12 * Math.sin(t * 7),
      headTilt: -0.08,
      armPose: "idle",
    };
  } else if (shot === "s09") {
    // Back-right foreground silhouette of Lukas gazing up with Clara & Weber at the giant red display
    heroPos = [0.58, 0, 0.88];
    heroOpts = {
      ...idlePersonality(t, "nervous", 9),
      view: "back_three_quarter",
      facing: -1,
      expr: "shock",
      armPose: "idle",
    };
  } else if (shot === "s10" || shot === "s13" || shot === "s17" || shot === "s19") {
    heroVisible = false;
  } else if (shot === "s11") {
    // Tight cornered Dutch close-up: Lukas nervous & pleading ("Du warst der Letzte.")
    heroPos = [0.12, 0, 1.18];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 11),
        beatDoubleBlink(t - (B18.s11 + 0.25)),
        eyeSaccade(t, [
          { t: B18.s11, x: -0.55, y: 0.0 },
          { t: B18.s11 + 0.55, x: 0.55, y: 0.0 },
          { t: B18.s11 + 1.15, x: -0.35, y: 0.1 },
        ])
      ),
      view: "front",
      expr: "sad_plead",
      mouthOpen: 0.35,
      armPose: "plead",
    };
  } else if (shot === "s12") {
    // Lukas stands beside open floor hatch dropping his crossbody bag down into the shaft!
    heroPos = [-0.62, 0, 0.58];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 12),
        beatLeanIn(t - (B18.s12 + 0.25), 1.4, 1, 0.8)
      ),
      view: "profile",
      facing: 1,
      expr: "nervous",
      mouthOpen: 0.28,
      bodyLean: lerp(0.04, 0.18, clamp01(p / 0.55)),
      armPose: p < 0.38 ? "hold_both" : "reach_down",
    };
  } else if (shot === "s14") {
    // Lukas stepped back slightly watching others toss coats/bags
    heroPos = [-1.05, 0, -0.25];
    heroOpts = {
      ...idlePersonality(t, "nervous", 14),
      view: "front",
      expr: "nervous",
      armPose: "idle",
    };
  } else if (shot === "s15") {
    // Lukas steps back left while Markus heaves the heavy red toolbox down the hatch!
    heroPos = [-1.25, 0, -0.35];
    heroOpts = {
      ...idlePersonality(t, "nervous", 15),
      view: "front",
      expr: "nervous",
      armPose: "idle",
    };
  } else if (shot === "s16") {
    // Low upward wide: Lukas center-front tilting head up hopefully toward 680 KG display!
    heroPos = [0.02, 0, 0.42];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 16),
        beatDoubleBlink(t - (B18.s16 + 0.5))
      ),
      view: "front",
      expr: "awe_gasp",
      mouthOpen: 0.24,
      headTilt: -0.18,
      armPose: "idle",
    };
  } else if (shot === "s18") {
    // Tight 3-shot disbelief reaction: Lukas center between Clara (left) & Herr Weber (right)!
    heroPos = [0.0, 0, -0.18];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 18),
        beatHeadShake(t - (B18.s18 + 0.28), 0.9, 0.85)
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.52,
      headTilt: -0.06,
      armPose: "plead",
    };
  } else if (shot === "s20") {
    // Lukas steps forward urgently gesturing & calling out ("Jeder nennt sein Gewicht!")
    const w = walkAlong([0.0, 0, 0.12], [-0.04, 0, -0.25], clamp01(p / 0.55));
    heroPos = w.pos;
    heroOpts = {
      ...idlePersonality(t, "nervous", 20),
      view: "front",
      walkPhase: w.walkPhase,
      expr: "talking",
      mouthOpen: 0.25 + 0.58 * Math.abs(Math.sin(t * 15)),
      armPose: p < 0.45 ? "raise_right" : "point",
    };
  } else if (shot === "s21" || shot === "s25" || shot === "s26" || shot === "s27") {
    heroVisible = false;
  } else if (shot === "s22") {
    // Razor-tight stunned freeze as Lukas finishes the sum in his head!
    heroPos = [0.0, 0, -0.35];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 22),
        beatStartle(t - (B18.s22 + 0.08), 0.75, 0.95),
        eyeSaccade(t, [
          { t: B18.s22, x: -0.25, y: -0.35 },
          { t: B18.s22 + 0.55, x: 0.22, y: -0.40 },
          { t: B18.s22 + 1.05, x: 0.0, y: 0.0 },
        ])
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.48,
      armPose: "idle",
    };
  } else if (shot === "s23") {
    // High-corner cabin wide beneath 10 PERSONEN = 580 KG HUD
    heroPos = [0.06, 0, 0.45];
    heroOpts = {
      ...idlePersonality(t, "nervous", 23),
      view: "front",
      expr: "talking",
      mouthOpen: 0.3 + 0.45 * Math.abs(Math.sin(t * 14)),
      armPose: "plead",
    };
  } else if (shot === "s24") {
    // Heroic low-angle push-in: Lukas shouting upward pointing at the screen ("Ihr seid UNTER dem Limit!")
    heroPos = [0.0, 0, -0.28];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 24),
        beatLeanIn(t - (B18.s24 + 0.15), 1.1, 1, 0.85)
      ),
      view: "front",
      expr: "talking",
      mouthOpen: 0.35 + 0.58 * Math.abs(Math.sin(t * 16)),
      headTilt: -0.10,
      armPose: "raise_right",
    };
  } else if (shot === "s28") {
    // Chaos erupts at 02:00: Lukas pinned front-right looking back in alarm
    heroPos = [0.85, 0, 0.72];
    heroOpts = {
      ...idlePersonality(t, "nervous", 28),
      view: "front",
      expr: "shock",
      mouthOpen: 0.45,
      armPose: "plead",
    };
  } else if (shot === "s29" || shot === "s33" || shot === "s34" || shot === "s35" || (shot === "s37" && (p < 0.34 || p >= 0.67)) || shot === "s39") {
    heroVisible = false;
  } else if (shot === "s30") {
    // Cornered Lukas shouting desperately ("Du schreist, die Waage lügt –")
    heroPos = [0.02, 0, -0.45];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 30),
        beatHeadShake(t - (B18.s30 + 0.2), 0.85, 0.9)
      ),
      view: "front",
      expr: "talking",
      mouthOpen: 0.38 + 0.55 * Math.abs(Math.sin(t * 16)),
      armPose: "plead",
    };
  } else if (shot === "s31") {
    // Brandt & Markus hoist Lukas cleanly OVER the open square floor hatch (z=0.68, ZERO hatch-lid clipping!) and shove him DOWN!
    const liftP = clamp01(p / 0.44);
    const dropP = clamp01((p - 0.44) / 0.56);
    const yNow = p < 0.44 ? lerp(0.0, 0.24, CAM_CURVES.heavy(liftP)) : lerp(0.24, -1.45, Math.pow(dropP, 1.55));
    heroPos = [0.0, yNow, 0.68];
    heroTiltZ = p >= 0.44 ? Math.sin(dropP * 12) * 0.10 : 0;
    heroOpts = {
      ...idlePersonality(t, "nervous", 31),
      view: "front",
      expr: "shock",
      mouthOpen: 0.72,
      walkPhase: (t - B18.s31) * 4.5, // frantic kicking legs as they hoist & drop him!
      kneeBend: 0.35 + 0.3 * Math.sin(t * 18),
      bodyLean: p < 0.44 ? -0.10 : 0.14,
      armPose: p < 0.44 ? "grabbed" : "tumble_back",
      armOffsetL: p >= 0.44 ? [-22 + Math.sin(t * 22) * 20, -36 + Math.cos(t * 19) * 22] : undefined,
      armOffsetR: p >= 0.44 ? [22 + Math.cos(t * 21) * 20, -36 + Math.sin(t * 17) * 22] : undefined,
    };
  } else if (shot === "s32") {
    // Inside ShaftSet: Lukas drops cleanly from open chute (y=+0.35 -> -2.05) flailing mid-air, then cushions landing on steel I-beam!
    const dropP = clamp01(p / 0.44);
    const landT = Math.max(0, p - 0.44);
    const yBeam = lerp(0.35, -2.05, Math.pow(dropP, 1.55));
    const wobble = p > 0.44 ? Math.sin(landT * 22) * Math.exp(-landT * 3.8) * 0.16 : Math.sin(t * 18) * 0.12;
    heroPos = [0.0, yBeam, 0.0];
    heroTiltZ = p < 0.44 ? Math.sin(t * 14) * 0.12 : wobble * 0.4;
    heroOpts = {
      ...idlePersonality(t, "nervous", 32),
      view: "front",
      expr: "shock",
      mouthOpen: 0.58,
      walkPhase: p < 0.44 ? (t - B18.s32) * 4.8 : 0,
      kneeBend: p < 0.44 ? 0.35 : lerp(0.78, 0.12, clamp01(landT / 0.42)),
      squash: p >= 0.44 && landT < 0.22 ? -0.10 * (1 - landT / 0.22) : 0,
      bodyLean: wobble,
      armPose: p < 0.44 ? "tumble_back" : "plead",
      armOffsetL: p < 0.44 ? [-24 + Math.sin(t * 24) * 24, -40 + Math.cos(t * 20) * 26] : undefined,
      armOffsetR: p < 0.44 ? [24 + Math.cos(t * 23) * 24, -40 + Math.sin(t * 18) * 26] : undefined,
    };
  } else if (shot === "s36") {
    // Overhead hatch slams shut -> Lukas's feet visibly slip FORWARD off the I-beam edge (z: 0 -> +0.52, clear of metal beam!)
    const slipP = clamp01((p - 0.30) / 0.70);
    heroPos = [lerp(0.0, 0.08, slipP), lerp(-2.05, -2.55, Math.pow(slipP, 1.85)), lerp(0.0, 0.52, Math.pow(slipP, 1.15))];
    heroTiltZ = slipP * 0.16;
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 36),
        beatStartle(t - B18.s36, 0.7, 1.1)
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.72,
      walkPhase: slipP > 0.2 ? (t - B18.s36) * 4.6 : 0,
      bodyLean: lerp(-0.04, 0.24, slipP),
      armPose: slipP > 0.2 ? "tumble_back" : "pull_overhead",
      armOffsetL: slipP > 0.2 ? [-20 + Math.sin(t * 24) * 22, -38 + Math.cos(t * 20) * 24] : undefined,
      armOffsetR: slipP > 0.2 ? [20 + Math.cos(t * 22) * 22, -38 + Math.sin(t * 19) * 24] : undefined,
    };
  } else if (shot === "s37") {
    // Middle beat ("Vier."): extreme tight close-up of Lukas's terrified eyes in dark crimson shaft!
    heroPos = [0.0, -2.18, 0.0];
    heroOpts = {
      ...idlePersonality(t, "nervous", 37),
      view: "front",
      expr: "shock",
      mouthOpen: 0.65,
      armPose: "tumble_back",
    };
  } else if (shot === "s38") {
    // Plunging cleanly down open shaft center (z=+0.52, ZERO metal bar clipping!) with BIG asymmetric kicking legs & flailing arms!
    const fallY = lerp(-2.55, -7.85, Math.pow(p, 1.42));
    heroPos = [Math.sin(t * 9) * 0.10, fallY, 0.52];
    heroTiltZ = Math.sin(t * 10.5) * 0.24;
    const flailPhase = Math.floor((t - B18.s38) * 6.5) % 3;
    heroOpts = {
      view: "front",
      expr: "eyes_closed",
      mouthOpen: 0.22 + 0.28 * Math.abs(Math.sin(t * 14)),
      walkPhase: (t - B18.s38) * 6.2, // fast kicking legs!
      kneeBend: 0.28 + 0.48 * Math.abs(Math.sin(t * 16)),
      bodyLean: -0.16 + Math.sin(t * 15) * 0.20,
      headTilt: Math.cos(t * 13) * 0.18,
      squash: Math.sin(t * 18) * 0.045,
      armPose: flailPhase === 0 ? "tumble_back" : flailPhase === 1 ? "raise_right" : "plead",
      armOffsetL: [-38 + Math.sin(t * 22) * 52, -48 + Math.cos(t * 19) * 58],
      armOffsetR: [38 + Math.cos(t * 21) * 52, -48 + Math.sin(t * 17) * 58],
      liveTime: t,
      liveSeed: 38,
    };
  } else if (shot === "s40") {
    // Realistic 3-phase cushioned mat landing: flailing drop (0..0.24) -> kneeling squash impact (0.24..0.60) -> stunned stand-up (0.60..1.0)!
    const dropP = clamp01(p / 0.24);
    const impactT = Math.max(0, p - 0.24);
    const riseP = clamp01((p - 0.56) / 0.34);
    const matTop = 0.36 - matSquash * 0.08;
    const bounceY = p < 0.24 ? lerp(1.95, 0.36, dropP * dropP) : matTop;
    heroPos = [0.0, bounceY, 0.0];
    heroTiltZ = p < 0.24 ? Math.sin(t * 14) * 0.14 : 0;
    const isKneeling = p >= 0.24 && p < 0.64;
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 40),
        beatDoubleBlink(t - (B18.s40 + 1.15))
      ),
      view: "front",
      posture: isKneeling ? "kneeling" : "standing",
      expr: p < 0.28 ? "eyes_closed" : p < 0.54 ? "relieved_squeeze" : "awe_gasp",
      mouthOpen: p < 0.28 ? 0.2 : p < 0.54 ? 0.3 : 0.44,
      walkPhase: p < 0.24 ? (t - B18.s40) * 4.8 : 0,
      kneeBend: p < 0.24 ? 0.35 : isKneeling ? 0.92 : lerp(0.65, 0.0, riseP),
      squash: p >= 0.24 && impactT < 0.22 ? -0.15 * Math.sin((impactT / 0.22) * Math.PI) : 0,
      bodyLean: p < 0.24 ? -0.14 : isKneeling ? lerp(0.28, 0.12, clamp01(impactT / 0.35)) : lerp(0.10, -0.04, riseP),
      headTilt: p < 0.55 ? 0.14 : -0.16,
      armPose: p < 0.24 ? "tumble_back" : isKneeling ? "reach_down" : "plead",
      armOffsetL: p < 0.24 ? [-24 + Math.sin(t * 22) * 24, -40 + Math.cos(t * 18) * 28] : undefined,
      armOffsetR: p < 0.24 ? [24 + Math.cos(t * 21) * 24, -40 + Math.sin(t * 17) * 28] : undefined,
    };
  } else if (shot === "s41") {
    // Blinding studio floodlights ignite — Lukas blinks in stunned disbelief!
    heroPos = [0.15, 0.36, 0.25];
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 41),
        beatStartle(t - (B18.s41 + 0.12), 0.75, 0.9)
      ),
      view: "front",
      expr: "shock",
      mouthOpen: 0.45,
      headTilt: -0.18,
      armPose: "plead",
    };
  } else if (shot === "s42") {
    // Grand wide reveal: Lukas standing beside the blue mat staring up at suspended AUFZUG 07!
    heroPos = [1.55, 0.0, 1.35];
    heroOpts = {
      ...idlePersonality(t, "nervous", 42),
      view: "back_three_quarter",
      facing: -1,
      expr: "shock",
      armPose: "idle",
    };
  } else if (shot === "s43") {
    // Lukas standing in warehouse foreground staring up toward elevated TEST 07 observation booth!
    heroPos = [-0.55, 0.0, -2.15];
    heroOpts = {
      ...idlePersonality(t, "nervous", 43),
      view: "back",
      expr: "shock",
      armPose: "idle",
    };
  } else if (shot === "s46") {
    // Seen from INSIDE clinical lab through glass: Lukas RIGHT against the glass (z=-1.46) with TWO violent fist-pounding lunges -> sudden freeze!
    const strike1 = p >= 0.08 && p < 0.30 ? Math.sin(((p - 0.08) / 0.22) * Math.PI) : 0;
    const strike2 = p >= 0.30 && p < 0.52 ? Math.sin(((p - 0.30) / 0.22) * Math.PI) : 0;
    const strike = Math.max(strike1, strike2);
    const windup = (p >= 0.02 && p < 0.12) || (p >= 0.26 && p < 0.35);
    const pounding = p < 0.54;
    heroPos = [0.0, 0.0, -1.52 + strike * 0.14]; // lunges right up to glass plane at z=-1.25!
    heroOpts = {
      ...composeCharMotion(
        idlePersonality(t, "nervous", 46),
        beatStartle(t - (B18.s46 + 1.18), 0.75, 1.0)
      ),
      view: "front",
      expr: pounding ? "furious_shout" : "shock",
      mouthOpen: pounding ? 0.58 + 0.35 * strike : 0.48,
      bodyLean: pounding ? (windup ? -0.12 : 0.22 * strike) : -0.04,
      squash: pounding ? strike * 0.06 : 0,
      headTilt: pounding ? -0.04 * strike : 0.16,
      armPose: pounding ? "shove_both" : "idle",
      armOffsetL: pounding ? (windup ? [-26, 18] : [-12 * strike, -28 * strike]) : undefined,
      armOffsetR: pounding ? (windup ? [26, 18] : [12 * strike, -24 * strike]) : undefined,
    };
  } else if (shot === "s51") {
    // Lukas watching helplessly from edge of pit as AUFZUG 07 sinks beneath ground floor into ETAGE -1!
    heroPos = [1.88, 0.0, 1.48];
    heroOpts = {
      ...idlePersonality(t, "nervous", 51),
      view: "back_three_quarter",
      facing: -1,
      expr: "shock",
      armPose: "plead",
    };
  } else if (
    shot === "s44" ||
    shot === "s45" ||
    shot === "s47" ||
    shot === "s48" ||
    shot === "s49" ||
    shot === "s50" ||
    shot === "s52"
  ) {
    heroVisible = false;
  }

  if (heroVisible) {
    activeHeroCard.update(heroOpts);
  }

  // Dynamic positions for the 9 strangers per shot (keeps hatch clear & frames full 9-person sweeps cleanly!)
  const strangerSlots = CABIN_SLOTS.map((slot, idx) => {
    if (shot === "s03" || shot === "s10" || shot === "s21") {
      // Crisp 2-row cinema-staggered crowd (5 back + 4 front = ALL 9 faces 100% unobstructed left-to-right!)
      // Order: 0:Clara, 1:Weber, 2:Brandt, 3:Markus, 4:Hannah, 5:Jonas, 6:Sophie, 7:Tim, 8:Laura
      const crowd9: [number, number][] = [
        [-1.32, -0.58], // 0: Clara (front-left)
        [1.32, -0.58],  // 1: Herr Weber (front-right)
        [-0.88, -1.46], // 2: Herr Brandt (back mid-left)
        [0.88, -1.46],  // 3: Markus (back mid-right)
        [-0.44, -0.54], // 4: Hannah (front center-left)
        [0.44, -0.54],  // 5: Jonas (front center-right)
        [-1.74, -1.48], // 6: Sophie (back far-left)
        [0.0, -1.52],   // 7: Tim (back dead-center)
        [1.74, -1.48],  // 8: Laura (back far-right)
      ];
      return { ...slot, x: crowd9[idx][0], z: crowd9[idx][1] };
    }
    if (shot === "s12") {
      // Clear around the open center hatch (x=0, z=0.65) so Lukas & falling bag read unobstructed
      if (idx === 0) return { ...slot, x: -1.55, z: -0.25 };
      if (idx === 1) return { ...slot, x: 1.48, z: -0.10 };
    }
    if (shot === "s14") {
      // Brandt (2), Hannah (4), Laura (8) step right up around the open hatch tossing items!
      if (idx === 2) return { ...slot, x: 0.72, z: 0.45 };
      if (idx === 4) return { ...slot, x: -0.45, z: -0.18 };
      if (idx === 8) return { ...slot, x: 0.92, z: -0.32 };
      if (idx === 0) return { ...slot, x: -1.65, z: -0.85 };
      if (idx === 1) return { ...slot, x: 1.65, z: 0.35 };
    }
    if (shot === "s15") {
      // Markus (3) centered directly beside the open floor hatch heaving the heavy red toolbox!
      if (idx === 3) return { ...slot, x: -0.58, z: 0.52 };
      if (idx === 0) return { ...slot, x: -1.65, z: -0.75 };
      if (idx === 1) return { ...slot, x: 1.42, z: -0.22 };
    }
    if (shot === "s18") {
      // Clean tight 3-shot: Clara (left) · Lukas (center) · Herr Weber (right), clear background
      if (idx === 0) return { ...slot, x: -0.60, z: -0.32 };
      if (idx === 1) return { ...slot, x: 0.62, z: -0.32 };
      return { ...slot, x: idx % 2 === 0 ? -1.85 : 1.85, z: -1.65 };
    }
    if (shot === "s26") {
      // Herr Weber (idx=1) steps right up to the right-wall NOTRUF intercom panel (x=2.24, z=-0.55)!
      if (idx === 1) return { ...slot, x: 1.56, z: -0.55 };
      // Clear everyone else well left so Weber + intercom panel read 100% unobstructed!
      return { ...slot, x: -0.85 - (idx % 3) * 0.48, z: -0.35 - Math.floor(idx / 3) * 0.55 };
    }
    if (shot === "s29") {
      // Herr Brandt (idx=2) front-center furious shout, Markus (idx=3) stepping up right behind him!
      if (idx === 2) return { ...slot, x: -0.06, z: -0.32 };
      if (idx === 3) return { ...slot, x: 0.72, z: -0.68 };
      return { ...slot, x: slot.x * 1.15, z: -1.45 };
    }
    if (shot === "s31") {
      // Brandt (left) & Markus (right) flank the open square hatch (z=0.68) cleanly throwing Lukas straight down the hole!
      const thrust = p >= 0.44 ? clamp01((p - 0.44) / 0.25) : 0;
      if (idx === 2) return { ...slot, x: lerp(-0.74, -0.62, thrust), z: 0.68 };
      if (idx === 3) return { ...slot, x: lerp(0.74, 0.62, thrust), z: 0.68 };
      return { ...slot, x: slot.x * 1.15, z: -1.35 };
    }
    if (shot === "s33") {
      // Steep POV looking UP from shaft pit through floor hatch: 9 faces leaning in crisp staggered arc!
      const ring: [number, number][] = [
        [-1.08, -0.18], [1.08, -0.18], [-0.54, -0.38], [0.54, -0.38],
        [0.0, -0.46], [-1.35, -0.95], [1.35, -0.95], [-0.62, -1.18], [0.62, -1.18],
      ];
      return { ...slot, x: ring[idx][0], z: ring[idx][1] };
    }
    if (shot === "s34") {
      // EPISODE 2 SETUP: Isolate Clara (left, idx=0) & Herr Weber (right, idx=1) comfortably inside portrait frame!
      if (idx === 0) return { ...slot, x: -0.38, z: -0.32 };
      if (idx === 1) return { ...slot, x: 0.40, z: -0.32 };
      return { ...slot, x: idx % 2 === 0 ? -1.85 : 1.85, z: -1.65 };
    }
    return slot;
  });

  // Update the 9 elevator strangers inside cabin
  const showStrangers =
    world === "cabin" &&
    (shot === "s03" ||
      shot === "s05" ||
      shot === "s09" ||
      shot === "s10" ||
      shot === "s12" ||
      shot === "s14" ||
      shot === "s15" ||
      shot === "s16" ||
      shot === "s18" ||
      shot === "s20" ||
      shot === "s21" ||
      shot === "s23" ||
      shot === "s26" ||
      shot === "s28" ||
      shot === "s29" ||
      shot === "s31" ||
      shot === "s33" ||
      shot === "s34" ||
      shot === "s47" ||
      shot === "s48");

  if (showStrangers) {
    strangerSlots.forEach((slot, idx) => {
      const card = cards.strangers[idx];
      const isFrontFlank = idx === 0 || idx === 1; // Clara & Herr Weber
      let opts: DrawCharOpts;
      if (shot === "s03") {
        opts = {
          ...composeCharMotion(
            idlePersonality(t, idx % 2 === 0 ? "calm" : "nervous", slot.seed),
            beatDoubleBlink(t - (B18.s03 + 0.3 + idx * 0.16))
          ),
          view: "front",
          expr: idx === 2 ? "suspicious" : idx === 0 || idx === 1 ? "neutral" : "deadpan",
          armPose: idx === 2 ? "hips" : "idle",
        };
      } else if (shot === "s05") {
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            beatStartle(t - (B18.s05 + 0.32 + (idx % 3) * 0.04), 0.75, 1.0)
          ),
          view: "front",
          expr: "shock",
          mouthOpen: 0.45,
          headTilt: -0.14,
          armPose: idx % 3 === 0 ? "plead" : "idle",
        };
      } else if (shot === "s09") {
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: isFrontFlank ? "back_three_quarter" : "front",
          facing: idx === 0 ? 1 : -1,
          expr: alarmOn ? "shock" : "nervous",
          mouthOpen: isFrontFlank ? 0.2 : 0.35,
          headTilt: -0.12,
          armPose: "idle",
        };
      } else if (shot === "s10") {
        // All 9 heads snap accusingly toward Lukas!
        const isHostile = idx === 2 || idx === 3 || idx === 4 || idx === 5;
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            beatDoubleTake(t - (B18.s10 + 0.12 + (idx % 3) * 0.06), idx % 2 === 0 ? 1 : -1, 0.8)
          ),
          view: "front",
          expr: idx === 2 ? "angry_scowl" : isHostile ? "suspicious" : "nervous",
          armPose: idx === 2 ? "point" : idx === 3 ? "hips" : "idle",
        };
      } else if (shot === "s14") {
        // Brandt (2), Hannah (4), Laura (8) throwing coats & bags down the hatch!
        const isThrower = idx === 2 || idx === 4 || idx === 8;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: idx === 2 ? "profile" : "front",
          facing: idx === 2 ? -1 : 1,
          expr: isThrower ? "angry_panic" : "nervous",
          mouthOpen: isThrower ? 0.42 : 0.15,
          bodyLean: isThrower ? 0.12 : 0,
          armPose: isThrower ? "reach_down" : "idle",
        };
      } else if (shot === "s15") {
        // Markus (3) heaves heavy red steel toolbox straight into the open hatch!
        const isMarkus = idx === 3;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: isMarkus ? "profile" : "front",
          facing: 1,
          expr: isMarkus ? "angry_scowl" : "nervous",
          mouthOpen: isMarkus ? 0.38 : 0.15,
          bodyLean: isMarkus ? lerp(0.04, 0.22, clamp01(p / 0.55)) : 0,
          armPose: isMarkus ? (p < 0.38 ? "hold_both" : "reach_down") : "idle",
        };
      } else if (shot === "s16") {
        // Everyone tilting head UP hopefully toward the 680 KG LED!
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: "front",
          expr: idx === 0 || idx === 1 ? "awe_gasp" : "nervous",
          mouthOpen: 0.22,
          headTilt: -0.18,
          armPose: "idle",
        };
      } else if (shot === "s18") {
        // Tight disbelief reaction: Clara & Herr Weber shocked beside Lukas!
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            beatStartle(t - (B18.s18 + 0.10 + idx * 0.08), 0.7, 0.75)
          ),
          view: "front",
          expr: idx === 0 ? "sad_plead" : "shock",
          mouthOpen: 0.42,
          headTilt: idx === 0 ? 0.06 : -0.06,
          armPose: idx === 1 ? "plead" : "idle",
        };
      } else if (shot === "s21") {
        // Commuters rapidly calling out their real weights as the camera sweeps across!
        const speakingNow = Math.sin(t * 14 + idx * 1.3) > 0.1;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: "front",
          expr: speakingNow ? "talking" : "nervous",
          mouthOpen: speakingNow ? 0.35 + 0.45 * Math.abs(Math.sin(t * 18 + idx)) : 0.12,
          armPose: idx === 2 || idx === 4 ? "raise_right" : "idle",
        };
      } else if (shot === "s23") {
        // High-corner wide: all 9 strangers glancing around confused under the 580 KG math reveal
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: "front",
          expr: idx === 2 ? "suspicious" : idx === 0 || idx === 1 ? "shock" : "nervous",
          mouthOpen: 0.25,
          armPose: idx === 3 ? "hips" : "idle",
        };
      } else if (shot === "s26") {
        // Herr Weber (idx=1) reaches out with his rig-native 2D arm to hammer the red NOTRUF button!
        const isWeber = idx === 1;
        const pressPulse = isWeber && p > 0.35 ? Math.sin((p - 0.35) * 28) * 0.04 : 0;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: isWeber ? "profile" : "front",
          facing: 1,
          expr: isWeber ? "nervous" : "shock",
          mouthOpen: isWeber ? 0.3 : 0.2,
          bodyLean: isWeber ? 0.08 + pressPulse : 0,
          armPose: isWeber ? "reach_button" : "idle",
        };
      } else if (shot === "s28") {
        // 02:00 panic erupts: Brandt & Markus furiously shouting, crowd panicking!
        const isShouter = idx === 2 || idx === 3 || idx === 5;
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            beatStartle(t - (B18.s28 + 0.08 + (idx % 3) * 0.06), 0.7, 0.8)
          ),
          view: "front",
          expr: isShouter ? "furious_shout" : idx === 0 || idx === 1 ? "shock" : "angry_panic",
          mouthOpen: isShouter ? 0.48 + 0.42 * Math.abs(Math.sin(t * 16 + idx)) : 0.45,
          armPose: idx === 2 ? "point" : idx === 3 ? "raise_right" : idx === 4 ? "plead" : "idle",
        };
      } else if (shot === "s29") {
        // Herr Brandt (2) screaming & pointing directly at Lukas; Markus (3) menacing behind!
        const isBrandt = idx === 2;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: "front",
          expr: isBrandt ? "furious_shout" : idx === 3 ? "angry_scowl" : "angry_panic",
          mouthOpen: isBrandt ? 0.42 + 0.52 * Math.abs(Math.sin(t * 17)) : 0.25,
          armPose: isBrandt ? "point" : idx === 3 ? "shove_both" : "idle",
        };
      } else if (shot === "s31") {
        // Brandt (2) & Markus (3) shoving Lukas down into the open floor hatch!
        const isGrabber = idx === 2 || idx === 3;
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: isGrabber ? "profile" : "front",
          facing: idx === 2 ? 1 : -1,
          expr: idx === 2 ? "furious_shout" : idx === 3 ? "angry_scowl" : "shock",
          mouthOpen: isGrabber ? 0.5 : 0.35,
          bodyLean: isGrabber ? 0.14 : 0,
          armPose: isGrabber ? "shove_both" : "idle",
        };
      } else if (shot === "s33") {
        // Cold crowd leaning over the floor hatch staring down at Lukas on the steel I-beam!
        opts = {
          ...idlePersonality(t, "calm", slot.seed),
          view: "front",
          expr: idx === 2 || idx === 3 ? "angry_scowl" : idx === 0 || idx === 1 ? "sad_plead" : "suspicious",
          headTilt: 0.14,
          armPose: idx === 2 ? "hips" : "idle",
        };
      } else if (shot === "s34") {
        // EPISODE 2 SETUP: Clara & Herr Weber recoil in horrified hesitation — yet cannot intervene!
        const isClara = idx === 0;
        const isWeber = idx === 1;
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            isWeber ? beatHeadShake(t - (B18.s34 + 0.45), 0.9, 0.7) : beatDoubleBlink(t - (B18.s34 + 0.35))
          ),
          view: "front",
          expr: "sad_plead",
          mouthOpen: isClara ? 0.32 : 0.22,
          headTilt: 0.10,
          armPose: isClara ? (p < 0.48 ? "reach_down" : "plead") : "idle",
        };
      } else if (shot === "s47") {
        // Inside cabin on Monitor 2: LED turns GREEN (599 KG — DANKE) -> passengers cheer in relief!
        opts = {
          ...idlePersonality(t, "calm", slot.seed),
          view: "front",
          expr: idx === 0 || idx === 1 ? "relieved_squeeze" : idx % 2 === 0 ? "happy_relief" : "amazed_smile",
          mouthOpen: 0.55,
          armPose: idx === 2 || idx === 3 || idx === 5 ? "raise_right" : "idle",
        };
      } else if (shot === "s48") {
        // Doors stay locked & floor hits -1 -> relief instantly shatters into sheer terror!
        opts = {
          ...composeCharMotion(
            idlePersonality(t, "nervous", slot.seed),
            beatStartle(t - (B18.s48 + 0.12 + (idx % 3) * 0.05), 0.75, 1.0)
          ),
          view: "front",
          expr: "shock",
          mouthOpen: 0.62,
          headTilt: -0.14,
          armPose: idx === 0 || idx === 2 ? "plead" : "idle",
        };
      } else {
        opts = {
          ...idlePersonality(t, "nervous", slot.seed),
          view: "front",
          expr: "nervous",
          armPose: "idle",
        };
      }
      card.update(opts);
    });
  }

  // Update Scientists (Dr. Kästner & Dr. Voigt genuinely SEATED in chairs behind their control desks!)
  const showScientistsLab = world === "lab" && (shot === "s44" || shot === "s49" || shot === "s50");
  const showScientistsBooth = world === "soundstage" && (shot === "s42" || shot === "s43" || shot === "s51");
  if (showScientistsLab || showScientistsBooth) {
    cards.kaestner.update({
      ...idlePersonality(t, "calm", 81),
      view: "front",
      posture: "seated",
      expr: shot === "s50" ? "talking" : "warm_smirk",
      mouthOpen: shot === "s50" ? 0.25 + 0.48 * Math.abs(Math.sin(t * 14)) : 0.12,
      armPose: shot === "s44" ? "hold_clipboard" : "hips",
    });
    cards.voigt.update({
      ...idlePersonality(t, "confident", 82),
      view: "front",
      posture: "seated",
      expr: shot === "s49" ? "sinister_grin" : "warm_smirk",
      mouthOpen: shot === "s49" ? 0.25 : 0.1,
      bodyLean: shot === "s49" ? lerp(0.0, 0.12, redBtnPress) : 0,
      armPose: shot === "s49" ? "reach_button" : "idle",
    });
  }

  // Lighting parameters tuned per mood (strictly 1 GPU-safe directional shadow caster!)
  const isBrightHall = world === "soundstage" && floodlightsOn > 0.3;
  const dirColor = isBrightHall
    ? "#f4fbff"
    : world === "lab"
      ? "#cbe8ff"
      : isGreenRelief
        ? "#b4ffe0"
        : world === "corridor"
          ? "#ffd6a3"
          : alarmOn
            ? "#ff6868"
            : "#ffe8c6";
  const dirInt = isBrightHall
    ? 2.85
    : world === "soundstage"
      ? 0.95
      : world === "lab"
        ? 2.15
        : isGreenRelief
          ? 2.25
          : world === "corridor"
            ? 2.1
            : isFlicker
              ? 0.55 + lightFlicker * 1.45
              : alarmOn
                ? 1.55
                : 2.05;
  const hemiSky = isBrightHall
    ? "#d8f2ff"
    : world === "lab"
      ? "#88c8ff"
      : isGreenRelief
        ? "#5cf5b8"
        : world === "corridor"
          ? "#ffb074"
          : alarmOn
            ? "#cc2832"
            : "#9bd4e8";
  const hemiGnd = isBrightHall
    ? "#6d88a8"
    : world === "lab"
      ? "#24364a"
      : isGreenRelief
        ? "#183b2d"
        : world === "corridor"
          ? "#3b2318"
          : alarmOn
            ? "#450d14"
            : "#3a291f";
  const beaconAngle = t * 5.8;

  // Animate dust motes deterministically
  const dustArr = dustGeo.attributes.position.array as Float32Array;
  for (let i = 0; i < DUST_COUNT; i++) {
    const d = DUST_SEEDS[i];
    dustArr[i * 3] = d.x + Math.sin(t * d.sp + d.ph) * 0.12;
    dustArr[i * 3 + 1] = ((d.y + t * 0.06 * d.sp) % 3.2) + 0.25;
    dustArr[i * 3 + 2] = d.z + Math.cos(t * d.sp * 0.8 + d.ph) * 0.12;
  }
  dustGeo.attributes.position.needsUpdate = true;

  return (
    <>
      {/* Single 2048x2048 GPU-Safe Directional Shadow Light */}
      <directionalLight
        position={isBrightHall ? [4.5, 9.2, 6.2] : world === "corridor" ? [2.8, 5.2, 4.2] : [2.2, 4.8, 2.8]}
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
        shadow-camera-far={24}
      />
      <ambientLight
        intensity={isBrightHall ? 0.62 : world === "lab" ? 0.42 : isFlicker ? 0.14 + lightFlicker * 0.18 : alarmOn ? 0.30 : 0.32}
        color={isBrightHall ? "#e8f6ff" : world === "lab" ? "#b6ddff" : isGreenRelief ? "#78f5c4" : alarmOn ? "#ff7a7a" : "#ffe5c4"}
      />
      <hemisphereLight args={[hemiSky, hemiGnd, isBrightHall ? 1.25 : world === "lab" ? 1.0 : alarmOn ? 0.88 : 0.95]} />

      {/* Local fake-GI bounce lights (STRICTLY castShadow OFF!) */}
      {world === "corridor" && (
        <>
          {/* Radiant golden-amber hallway glow visible through the closing doors */}
          <pointLight position={[0, 2.1, -6.2]} intensity={10.5} distance={16} decay={1.8} color="#ff9638" />
          <pointLight position={[0, 2.6, -1.4]} intensity={7.2} distance={12} decay={1.9} color="#ffb966" />
          {/* Warm interior elevator vestibule key + pulsing crimson beacon bounce */}
          <pointLight position={[0, 2.6, 2.1]} intensity={5.4} distance={10} decay={2} color="#ffd8a8" />
          <pointLight
            position={[0, 2.9, 0.55]}
            intensity={2.6 + 2.2 * (0.5 + 0.5 * Math.sin(t * 9.0))}
            distance={7}
            decay={2}
            color="#ff3828"
          />
        </>
      )}
      {world === "cabin" && (
        <>
          <pointLight
            position={[0, 2.85, -1.35]}
            intensity={isGreenRelief ? 6.4 : alarmOn ? 7.2 + 2.6 * Math.sin(t * 10) : 4.2 * lightFlicker}
            distance={10}
            decay={2}
            color={isGreenRelief ? "#3ef5a3" : alarmOn ? "#ff222c" : "#64f0c8"}
          />
          <pointLight
            position={[0, 2.4, 0.85]}
            intensity={isGreenRelief ? 4.8 : alarmOn ? 4.4 : 4.6 * lightFlicker}
            distance={9}
            decay={2}
            color={isGreenRelief ? "#7bffca" : alarmOn ? "#ff4e4e" : "#ffe0b2"}
          />
          <pointLight
            position={[-1.6, 1.6, -0.2]}
            intensity={isGreenRelief ? 2.8 : alarmOn ? 2.6 : 2.2 * lightFlicker}
            distance={7}
            decay={2}
            color={isGreenRelief ? "#52f0b0" : alarmOn ? "#ff3540" : "#ffd29d"}
          />
          {hatchOpen > 0.1 && (
            <pointLight
              position={[0, -1.2, 0.65]}
              intensity={3.6}
              distance={8}
              decay={2}
              color="#ff3842"
            />
          )}
        </>
      )}
      {world === "shaft" && (
        <>
          {/* Crimson overhead spill from open hatch + moody steel-blue shaft fill so walls stay readable! */}
          <pointLight
            position={[0, 0.25, 0.2]}
            intensity={hatchOpen > 0.05 ? 6.8 * hatchOpen : 1.6}
            distance={12}
            decay={2}
            color="#ff2e38"
          />
          <pointLight
            position={[0.9, heroPos[1] + 1.3, 1.55]}
            intensity={shot === "s39" ? 0.5 : 4.2}
            distance={10}
            decay={2}
            color="#ff5a62"
          />
          <pointLight
            position={[-1.4, heroPos[1] + 0.6, -1.2]}
            intensity={2.8}
            distance={12}
            decay={2}
            color="#4a74a8"
          />
        </>
      )}

      {world === "soundstage" && (
        <>
          <pointLight
            position={[0, 6.2, 1.5]}
            intensity={1.8 + floodlightsOn * 11.5}
            distance={18}
            decay={1.8}
            color="#e6f5ff"
          />
          <pointLight
            position={[0, 1.6, 1.8]}
            intensity={2.4 + floodlightsOn * 4.5}
            distance={12}
            decay={2}
            color={floodlightsOn > 0.3 ? "#d4eeff" : "#4488e8"}
          />
          {/* Cool clinical interior light inside elevated TEST 07 observation gallery (offset to avoid window glare!) */}
          <pointLight position={[-1.8, 4.3, -7.1]} intensity={5.2} distance={10} decay={2} color="#82d4ff" />
        </>
      )}
      {world === "lab" && (
        <>
          <pointLight position={[0, 2.8, 0.8]} intensity={6.8} distance={12} decay={1.8} color="#dff2ff" />
          <pointLight position={[0, 2.2, -1.6]} intensity={5.4} distance={10} decay={1.8} color="#68beff" />
          {shot === "s49" && (
            <pointLight
              position={[0.52, 1.32, -0.15]}
              intensity={2.4 + redBtnPress * 3.8}
              distance={5}
              decay={2}
              color="#ff2832"
            />
          )}
        </>
      )}

      {/* 3D Sets */}
      <Corridor40Set
        visible={world === "corridor"}
        mats={mats}
        screens={screens}
        doorOpen={corridorDoorOpen}
        beaconPulse={0.5 + 0.5 * Math.sin(t * 9.0)}
      />
      <ElevatorCabinSet
        visible={world === "cabin"}
        mats={mats}
        screens={screens}
        alarmOn={alarmOn}
        lightFlicker={lightFlicker}
        beaconAngle={beaconAngle}
        hatchOpen={hatchOpen}
        hideHatchLid={shot === "s33"}
      />
      <ShaftSet
        visible={world === "shaft"}
        mats={mats}
        hatchOpen={hatchOpen}
        beaconAngle={beaconAngle}
      />
      <SoundstageSet
        visible={world === "soundstage"}
        mats={mats}
        screens={screens}
        floodlightsOn={floodlightsOn}
        cabinDropY={cabinDropY}
        matSquash={matSquash}
      />
      <ObservationLabSet
        visible={world === "lab"}
        mats={mats}
        screens={screens}
        redBtnPress={redBtnPress}
        showClipboardMacro={shot === "s45"}
        showCctvMinusOneMacro={shot === "s52"}
        glassImpact={glassImpact}
        hideChairs={shot === "s46"}
      />

      {/* Act 2 Dynamic 3D Props (tossed bags, briefcases, heavy toolbox + Ep 3 Prequel Keycard Seed!) */}
      {shot === "s12" && (
        <>
          {/* Lukas's crossbody bag arcing into the open floor hatch */}
          <MessengerBag3D
            position={[
              lerp(-0.34, 0.0, clamp01((p - 0.30) / 0.55)),
              p < 0.35 ? lerp(0.86, 0.72, p / 0.35) : lerp(0.72, -1.65, Math.pow(clamp01((p - 0.35) / 0.65), 1.8)),
              lerp(0.58, 0.65, clamp01((p - 0.30) / 0.55)),
            ]}
            rotation={[p * 2.2, 0.4 + p * 1.6, p * 1.1]}
          />
          {/* EPISODE 3 CHEKHOV SEED: Matte-black unmarked keycard peeking from Lukas's ochre hoodie pocket! */}
          {p > 0.14 && p < 0.92 && (
            <KeycardSeed3D
              position={[-0.45, 0.78, 0.68]}
              rotation={[0.12, 0.65, -0.28]}
            />
          )}
        </>
      )}
      {shot === "s13" && (
        /* Low shaft macro: bag tumbling down into the dark abyss! */
        <MessengerBag3D
          position={[
            Math.sin(p * 4.5) * 0.08,
            lerp(-0.15, -5.8, Math.pow(p, 1.55)),
            0.65 + Math.cos(p * 3.8) * 0.06,
          ]}
          rotation={[p * 6.5, p * 4.2, p * 3.1]}
        />
      )}
      {shot === "s14" && (
        <>
          {/* Brandt's leather briefcase + Hannah's burgundy purse arcing down the hatch */}
          <Briefcase3D
            position={[
              lerp(0.45, 0.02, clamp01(p / 0.58)),
              p < 0.45 ? lerp(0.92, 0.78, p / 0.45) : lerp(0.78, -2.4, Math.pow((p - 0.45) / 0.55, 1.7)),
              lerp(0.45, 0.65, clamp01(p / 0.58)),
            ]}
            rotation={[p * 4.2, 0.3 + p * 2.4, p * 1.8]}
          />
          <Briefcase3D
            color="#7a2038"
            position={[
              lerp(-0.32, -0.02, clamp01((p - 0.25) / 0.62)),
              p < 0.55 ? lerp(0.88, 0.65, clamp01((p - 0.25) / 0.30)) : lerp(0.65, -2.2, Math.pow((p - 0.55) / 0.45, 1.7)),
              lerp(0.05, 0.65, clamp01((p - 0.25) / 0.62)),
            ]}
            rotation={[p * 3.1, -0.5 + p * 3.0, -p * 2.1]}
          />
        </>
      )}
      {shot === "s15" && (
        /* Markus heaves heavy crimson-and-steel toolbox straight into the open hatch! */
        <HeavyToolbox3D
          position={[
            lerp(-0.26, 0.0, clamp01((p - 0.20) / 0.42)),
            p < 0.42 ? lerp(0.86, 0.68, p / 0.42) : lerp(0.68, -4.2, Math.pow((p - 0.42) / 0.58, 1.85)),
            lerp(0.55, 0.65, clamp01((p - 0.20) / 0.42)),
          ]}
          rotation={[p < 0.42 ? 0.15 : (p - 0.42) * 3.6, 0.25, p < 0.42 ? -0.1 : (p - 0.42) * 1.4]}
        />
      )}

      {/* Deterministic Atmospheric Dust Motes */}
      <points geometry={dustGeo} layers={NOINK}>
        <pointsMaterial
          color={alarmOn ? "#ff8888" : "#ffe6bd"}
          size={0.032}
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Hero (Lukas — 2D Bézier PlaneGeometry card, castShadow OFF + soft contact shadow blob when grounded!) */}
      {heroVisible && (
        <group position={heroPos}>
          <mesh
            position={[0, 0.92, 0]}
            rotation={[0, yawToCam(heroPos[0], heroPos[2]), heroTiltZ]}
            material={activeHeroCard.mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.15, 1.92]} />
          </mesh>
          {shot !== "s38" &&
            shot !== "s31" &&
            shot !== "s40" &&
            !(shot === "s32" && p < 0.44) &&
            !(shot === "s36" && p > 0.35) && (
              <mesh
                position={[0, 0.015, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[1 - heroFlightAmt * 0.28, 1 - heroFlightAmt * 0.22, 1]}
                material={shadowMat}
              >
                <planeGeometry args={[1.02, 0.64]} />
              </mesh>
            )}
        </group>
      )}

      {/* 9 Distinct Elevator Strangers (2D Bézier cards + soft contact shadows!) */}
      {showStrangers &&
        strangerSlots.map((slot, idx) => {
          const w = 1.15 * slot.scale;
          const h = 1.92 * slot.scale;
          return (
            <group key={idx} position={[slot.x, 0, slot.z]}>
              <mesh
                position={[0, h * 0.48, 0]}
                rotation={[0, yawToCam(slot.x, slot.z), 0]}
                material={cards.strangers[idx].mat}
                layers={NOINK}
              >
                <planeGeometry args={[w, h]} />
              </mesh>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
                <planeGeometry args={[0.98 * slot.scale, 0.62 * slot.scale]} />
              </mesh>
            </group>
          );
        })}

      {/* Scientists SEATED in swivel chairs behind clinical lab desk (z=-0.92, y=-0.08 so lap sits naturally on cushion!) */}
      {showScientistsLab && (
        <>
          <group position={[-0.52, -0.08, -0.92]}>
            <mesh position={[0, 0.94, 0]} rotation={[0, yawToCam(-0.52, -0.92), 0]} material={cards.kaestner.mat} layers={NOINK}>
              <planeGeometry args={[1.16, 1.94]} />
            </mesh>
          </group>
          <group position={[0.56, -0.08, -0.92]}>
            <mesh position={[0, 0.94, 0]} rotation={[0, yawToCam(0.56, -0.92), 0]} material={cards.voigt.mat} layers={NOINK}>
              <planeGeometry args={[1.16, 1.94]} />
            </mesh>
          </group>
        </>
      )}
      {/* Scientists SEATED behind elevated tinted-glass gallery console in warehouse shots (s42, s43, s51) */}
      {showScientistsBooth && (
        <>
          <group position={[-0.78, 2.38, -7.02]}>
            <mesh position={[0, 0.94, 0]} rotation={[0, yawToCam(-0.78, -7.02), 0]} material={cards.kaestner.mat} layers={NOINK}>
              <planeGeometry args={[1.16, 1.94]} />
            </mesh>
          </group>
          <group position={[0.78, 2.38, -7.02]}>
            <mesh position={[0, 0.94, 0]} rotation={[0, yawToCam(0.78, -7.02), 0]} material={cards.voigt.mat} layers={NOINK}>
              <planeGeometry args={[1.16, 1.94]} />
            </mesh>
          </group>
        </>
      )}

      {/* Klaus ACESFilmic + Bloom + SMAA + Deterministic Grain PostStack */}
      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={alarmOn ? 0.48 : 0.38}
        grade="off"
        chromaticAberration={0.0014}
        filmGrain={0.016}
        grainSeed={frame}
        multisampling={0}
        smaa={true}
      />
    </>
  );
};

/** Clean mute-readable diegetic math badges for Act 3 (s21 weight callouts & s23 580 KG < 600 KG proof). */
const Act3MathHud: React.FC<{ shot: ShotKey18; p: number }> = ({ shot, p }) => {
  if (shot === "s21") {
    const tags = [
      { label: "54 kg", x: "12%", y: "24%", at: 0.08 },
      { label: "71 kg", x: "60%", y: "21%", at: 0.28 },
      { label: "63 kg", x: "18%", y: "44%", at: 0.48 },
      { label: "78 kg", x: "62%", y: "39%", at: 0.66 },
      { label: "59 kg", x: "38%", y: "31%", at: 0.80 },
    ];
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {tags.map((tg, i) => {
          const vis = clamp01((p - tg.at) / 0.12);
          if (vis <= 0.01) return null;
          const sc = 0.72 + 0.28 * CAM_CURVES.land(vis);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: tg.x,
                top: tg.y,
                transform: `scale(${sc.toFixed(3)})`,
                opacity: vis,
                background: "rgba(12, 18, 28, 0.88)",
                border: "4px solid #3ef5a3",
                borderRadius: 18,
                padding: "10px 24px",
                color: "#e8fff6",
                fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
                fontWeight: 900,
                fontSize: 44,
                letterSpacing: "0.02em",
                boxShadow: "0 10px 28px rgba(0,0,0,0.55)",
              }}
            >
              +{tg.label}
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }
  if (shot === "s23") {
    const pop = CAM_CURVES.land(clamp01(p / 0.22));
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "17%",
            transform: `translateX(-50%) scale(${(0.84 + 0.16 * pop).toFixed(3)})`,
            opacity: pop,
            width: "84%",
            background: "rgba(8, 22, 20, 0.92)",
            border: "6px solid #3ef5a3",
            borderRadius: 24,
            padding: "22px 28px",
            textAlign: "center",
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
            boxShadow: "0 18px 46px rgba(0, 0, 0, 0.65)",
          }}
        >
          <div style={{ color: "#8ffad0", fontSize: 34, fontWeight: 800, letterSpacing: "0.08em" }}>
            ECHTES GEWICHT · 10 PERSONEN
          </div>
          <div style={{ color: "#3ef5a3", fontSize: 102, fontWeight: 900, lineHeight: 1.05, margin: "6px 0" }}>
            580 KG
          </div>
          <div style={{ color: "#ffffff", fontSize: 36, fontWeight: 800 }}>
            ✓ UNTER DEM LIMIT (600 KG)
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  return null;
};

export const Ep18Aufzug07: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot18(t);
  const p = shotProgress18(t, shot);
  const subTop = isSubTop18(shot);

  // Subtle mobile hook punch during 0–3s
  const hookPop = 1 - clamp01((t - 2.8) / 0.45);
  const filter = `contrast(${(1.04 + 0.06 * hookPop).toFixed(3)}) saturate(${(1.08 + 0.08 * hookPop).toFixed(3)}) brightness(${(1.03 + 0.03 * hookPop).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#14090c" }}>
      <Audio src={staticFile("episodes/ep18-aufzug-07/mix.wav")} />
      <AbsoluteFill style={{ filter }}>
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
          <Ep18Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      <Act3MathHud shot={shot} p={p} />

      {/* Act 4 Finale (s39): 1.2s Sensory Vacuum -> Blinding Sterile White Palate-Cleanser Flash into Act 5! */}
      {shot === "s39" && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: p < 0.48 ? "#06070a" : "#f4f9ff",
            opacity: p < 0.48 ? clamp01(p / 0.25) * 0.92 : clamp01((p - 0.48) / 0.42),
          }}
        />
      )}
      {/* Act 5 Color-Shock Floodlight Ignition Flash (s41 start) */}
      {shot === "s41" && p >= 0.05 && p < 0.26 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: "#eef8ff",
            opacity: (1 - clamp01((p - 0.05) / 0.21)) * 0.72,
          }}
        />
      )}

      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={subTop ? "top" : "bottom"}
          fontSize={58}
        />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
