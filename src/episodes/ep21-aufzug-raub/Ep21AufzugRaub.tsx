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
  beatHeadShake,
  beatLeanIn,
  beatNod,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
  walkAlong,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep21-aufzug-raub/voice/words.json";
import {
  CABIN_GUESTS,
  CHIEF_CFG,
  HERO_CFG,
  POLICE_1_CFG,
  POLICE_2_CFG,
  THIEF_CFG,
} from "./cast";
import {
  activeShot21,
  B21,
  createEp21Screens,
  isSubTop21,
  paintFloorStrip,
  paintGpsModule,
  paintMainLed,
  paintRadioScreen,
  shotProgress21,
  type ShotKey21,
} from "./screens";
import {
  AsthmaInhaler3D,
  Corridor40HeistSet,
  DetailedCoat3D,
  DetailedHandbag3D,
  DetailedSneaker3D,
  DiscardedClothesPile3D,
  GrandLobbySet,
  HeistCabinSet,
  RigMatched2DHand,
  SilverBriefcase3D,
  SmokeCanister3D,
  useHeistMaterials,
} from "./HeistElevatorWorld";

export const EP21_FRAMES = B21.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/**
 * Foot-locked multi-segment path walker (`walkPhase = cumulativeDist / 0.96`, `yaw = atan2(dx, dz)`):
 * Allows characters to funnel cleanly through narrow doorways without ever clipping door frames!
 */
function walkPath(
  waypoints: [number, number, number][],
  progress: number,
  restYaw: number,
): { pos: [number, number, number]; yaw: number; walkPhase: number } {
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const dx = waypoints[i + 1][0] - waypoints[i][0];
    const dz = waypoints[i + 1][2] - waypoints[i][2];
    const l = Math.hypot(dx, dz);
    segLens.push(l);
    totalLen += l;
  }
  const p = clamp01(progress);
  const targetDist = totalLen * p;
  if (totalLen < 1e-4) {
    return { pos: waypoints[0], yaw: restYaw, walkPhase: 0 };
  }
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (targetDist <= acc + l || i === segLens.length - 1) {
      const sp = l > 1e-4 ? clamp01((targetDist - acc) / l) : 1;
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const pos: [number, number, number] = [
        lerp(a[0], b[0], sp),
        lerp(a[1], b[1], sp),
        lerp(a[2], b[2], sp),
      ];
      const moving = p > 0.001 && p < 0.999;
      const yaw = moving ? Math.atan2(b[0] - a[0], b[2] - a[2]) : restYaw;
      return { pos, yaw, walkPhase: moving ? targetDist / 0.96 : 0 };
    }
    acc += l;
  }
  return { pos: waypoints[waypoints.length - 1], yaw: restYaw, walkPhase: 0 };
}

/**
 * Staggered standing slots inside the 4.6m × 4.5m Elevator 07 cabin for the 5 Tech-Summit guests
 * (leaving clear space front-center/right for Billionaire + Sicherheitschef and unobstructed view of overhead LED!).
 * Order: 0 Elena, 1 Dr. Weber, 2 Hannah, 3 Jonas, 4 Laura
 */
const GUEST_SLOTS: { x: number; z: number; seed: number; scale: number }[] = [
  { x: -1.24, z: 0.34, seed: 21, scale: 0.97 },  // 0: Elena (front-left, vocal challenger!)
  { x: 1.38, z: -0.22, seed: 22, scale: 0.99 },  // 1: Dr. Weber (mid-right)
  { x: -1.48, z: -0.82, seed: 23, scale: 0.96 }, // 2: Hannah (back-left)
  { x: -0.18, z: -1.28, seed: 24, scale: 1.00 }, // 3: Jonas (back-center)
  { x: 1.12, z: -1.24, seed: 25, scale: 0.96 },  // 4: Laura (back-right)
];

/** Deterministic floating dust / ash motes (ZERO Math.random -> zero Remotion flicker!). */
const DUST_COUNT = 44;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 4.4,
    y: 0.35 + h(2) * 3.1,
    z: (h(3) - 0.5) * 4.4,
    sp: 0.25 + h(4) * 0.45,
    ph: h(5) * Math.PI * 2,
  };
});

/** Cinematic 3D camera choreography for every shot (smooth low-frequency handheld breath — ZERO high-frequency jitter!). */
function getCamPose21(shot: ShotKey21, p: number, t: number): CamPose {
  // Low-frequency gentle cinematic camera breath (~0.4–1.0 Hz, zero frame-to-frame jitter!)
  const [hx, hy] = handheld(t, 0.0045, 0.28);
  const sp = CAM_CURVES.heavy(p);

  switch (shot) {
    // ===================== ACT 1: FEUER & ÜBERGEWICHT (s01–s09) =====================
    case "s01": {
      // Explosive oblique fire-escape hook: camera inside Elevator 07 vestibule looking diagonally out into smoky
      // 40th-floor corridor as guests & billionaire rush in before doors slam & JAM at p=0.84!
      const rush = CAM_CURVES.rushIn(p);
      const jamT = p - 0.82;
      const shake = jamT >= 0 ? Math.sin(jamT * 160) * (1 - clamp01(jamT / 0.18)) * 0.08 : 0;
      return {
        pos: [lerp(-0.42, -0.12, rush) + hx * 0.6 + shake, lerp(1.52, 1.44, rush) + hy * 0.4 + shake * 0.4, lerp(3.88, 3.18, rush)],
        look: [lerp(0.18, 0.06, rush), lerp(1.48, 1.54, rush), lerp(-2.4, -0.25, rush)],
        fov: lerp(56, 50, rush),
        roll: lerp(-0.024, 0.018, rush) + shake * 0.25,
      };
    }
    case "s02": {
      // Dramatic low-angle oblique shot on the jammed ~32cm steel door crack with dense smoke pouring in!
      return {
        pos: [lerp(0.46, 0.22, sp) + hx * 0.35, lerp(1.06, 1.24, sp) + hy * 0.25, lerp(2.58, 2.02, sp)],
        look: [0.0, lerp(1.22, 1.38, sp), -0.10],
        fov: 50,
        roll: lerp(0.032, 0.014, sp),
      };
    }
    case "s03": {
      // Smooth dynamic left->right sweep across ALL 7 trapped passengers inside smoky Elevator 07!
      const sweep = CAM_CURVES.heavy(p);
      return {
        pos: [lerp(-1.38, 1.38, sweep) + hx * 0.45, 1.56 + Math.sin(p * Math.PI) * 0.07 + hy * 0.3, 1.98],
        look: [lerp(-1.12, 1.12, sweep), 1.38 + Math.sin(p * Math.PI) * 0.06, -0.88],
        fov: 58,
        roll: lerp(-0.016, 0.016, sweep),
      };
    }
    case "s04": {
      // Tight hero push-in on Der Milliardär (Viktor Falk) clutching the heavy gleaming 15 KG silver briefcase!
      return {
        pos: [lerp(-0.56, -0.28, sp) + hx * 0.28, lerp(1.36, 1.32, sp) + hy * 0.22, lerp(2.08, 1.74, sp)],
        look: [-0.08, 1.22, 0.28],
        fov: 44,
        roll: lerp(-0.016, -0.006, sp),
      };
    }
    case "s05": {
      // Over-the-shoulder two-shot revealing Sicherheitschef right beside the billionaire, tense protective stance!
      return {
        pos: [lerp(-0.32, 0.16, sp) + hx * 0.28, lerp(1.42, 1.40, sp) + hy * 0.22, lerp(2.04, 1.72, sp)],
        look: [0.64, 1.34, 0.12],
        fov: 44,
        roll: lerp(0.014, 0.004, sp),
      };
    }
    case "s06": {
      // Whip-tilt up to flickering ceiling lights & rotating crimson emergency beacon!
      const flick = p > 0.25 && p < 0.55 ? Math.sin(p * 110) * 0.04 : 0;
      return {
        pos: [lerp(-0.62, 0.44, sp) + flick, lerp(1.65, 2.38, sp), lerp(1.45, 0.78, sp)],
        look: [0.0, lerp(2.85, 3.36, sp), -0.65],
        fov: 48,
        roll: lerp(-0.035, 0.032, sp),
      };
    }
    case "s07": {
      // Aggressive push-in on giant crimson LED: ENTIRE red bezel (LIMIT 600 KG · 660 KG · FAHRT GESPERRT) cleanly below top sub!
      return {
        pos: [lerp(0.18, 0.0, sp) + hx * 0.25, 2.62 + hy * 0.18, lerp(1.56, 1.16, sp)],
        look: [0.0, 2.66, -2.07],
        fov: 48,
        roll: lerp(0.018, 0.0, sp),
      };
    }
    case "s08": {
      // Harsh tight Dutch cut framing BOTH FAHRT GESPERRT + brass plaque AUFZUG 07 · MAX. 600 KG cleanly below top sub!
      return {
        pos: [lerp(-0.20, 0.0, sp) + hx * 0.22, lerp(2.30, 2.34, sp) + hy * 0.18, lerp(1.48, 1.18, sp)],
        look: [0.0, 2.32, -2.08],
        fov: 48,
        roll: lerp(-0.022, -0.008, sp),
      };
    }
    case "s09": {
      // Over-the-shoulder crimson reaction shot inside smoky cabin looking across trapped passengers!
      return {
        pos: [lerp(-0.92, -0.42, sp) + hx * 0.45, 1.48 + hy * 0.3, lerp(1.76, 1.46, sp)],
        look: [0.22, 1.42, -0.45],
        fov: 50,
        roll: lerp(0.018, -0.012, sp),
      };
    }

    // ===================== ACT 2: ASTHMA-SPRAY & 20 KILO ZU VIEL (s10–s17) =====================
    case "s10":
      // Chaotic oblique cabin wide: guests coughing & hurling coats, bags & shoes toward the door!
      return {
        pos: [lerp(1.24, -1.02, sp) + hx * 0.5, 1.50 + hy * 0.3, lerp(1.94, 1.62, sp)],
        look: [lerp(0.15, -0.15, sp), 1.24, -0.25],
        fov: 56,
        roll: lerp(0.024, -0.022, sp),
      };
    case "s11":
      // Low corridor-side shot outside jammed "0 | 7" door crack as coats, bag & shoes fly out onto floor!
      return {
        pos: [lerp(-1.38, -0.78, sp) + hx * 0.35, lerp(0.86, 0.68, sp) + hy * 0.2, lerp(-2.68, -2.18, sp)],
        look: [0.08, lerp(0.76, 0.42, sp), -0.35],
        fov: 52,
        roll: lerp(-0.028, -0.012, sp),
      };
    case "s12":
      // CLUE C1: Tight close-up on billionaire gasping & raising blue-white Asthma-Spray to mouth!
      return {
        pos: [lerp(0.38, 0.14, sp) + hx * 0.22, lerp(1.42, 1.44, sp) + hy * 0.16, lerp(1.84, 1.56, sp)],
        look: [-0.04, 1.38, 0.28],
        fov: 40,
        roll: lerp(-0.018, -0.008, sp),
      };
    case "s13":
      // Giant crimson LED drops 660 -> 620 KG and locks red (full bezel cleanly framed below top sub!)
      return {
        pos: [lerp(-0.16, 0.0, sp) + hx * 0.22, 2.62 + hy * 0.16, lerp(1.54, 1.16, sp)],
        look: [0.0, 2.66, -2.07],
        fov: 48,
        roll: lerp(-0.015, 0.0, sp),
      };
    case "s14":
      // Wide oblique cabin reveal: bare floor, empty-handed guests staring at the ONLY item left — silver briefcase!
      return {
        pos: [lerp(1.12, 0.48, sp) + hx * 0.35, 1.42 + hy * 0.25, lerp(1.96, 1.62, sp)],
        look: [-0.14, 1.12, 0.18],
        fov: 54,
        roll: lerp(0.016, 0.004, sp),
      };
    case "s15":
      // CLUE C2: Dramatic low-angle CU on billionaire clutching silver briefcase to chest: "Da ist mein Milliarden-Chip drin!"
      return {
        pos: [lerp(-0.52, -0.24, sp) + hx * 0.24, lerp(1.20, 1.24, sp) + hy * 0.18, lerp(1.90, 1.62, sp)],
        look: [-0.08, 1.26, 0.28],
        fov: 42,
        roll: lerp(0.022, 0.008, sp),
      };
    case "s16":
      // Sharp reverse CU on Elena (at x=-1.24, z=0.34) coughing furiously & pointing ("Was bringt uns dein Chip?!")
      return {
        pos: [lerp(-0.36, -0.58, sp) + hx * 0.24, 1.40 + hy * 0.18, lerp(1.88, 1.62, sp)],
        look: [-1.20, 1.38, 0.34],
        fov: 40,
        roll: lerp(-0.022, -0.010, sp),
      };
    case "s17":
      // Over-the-shoulder rising pressure: passengers pressing in through crimson smoke; security chief eyeing door
      return {
        pos: [lerp(-0.92, 0.42, sp) + hx * 0.4, 1.56 + hy * 0.25, lerp(1.90, 1.68, sp)],
        look: [0.16, 1.34, -0.22],
        fov: 54,
        roll: lerp(-0.014, 0.018, sp),
      };

    // ===================== ACT 3: KOFFER-ABWURF & LASTENAUFZUG (s18–s25) =====================
    case "s18": {
      // CLUE C3: Inside cabin looking obliquely toward jammed front doors as Sicherheitschef braces against narrow gap!
      const strain = p > 0.45 ? Math.sin(p * 14) * 0.008 : 0;
      return {
        pos: [lerp(-1.18, -0.74, sp) + hx * 0.35 + strain, 1.38 + hy * 0.22, lerp(0.05, 0.45, sp)],
        look: [0.06, 1.34, 2.18],
        fov: 50,
        roll: lerp(0.022, 0.012, sp),
      };
    }
    case "s19":
      // Crisp oblique profile shot on the narrow jammed steel gap: Sicherheitschef's shoulder clearly blocked by steel edge!
      return {
        pos: [lerp(0.92, 0.68, sp) + hx * 0.2, 1.34 + hy * 0.15, lerp(1.18, 1.02, sp)],
        look: [-0.04, 1.32, 2.18],
        fov: 50,
        roll: -0.016,
      };
    case "s20":
      // Low corridor-side shot watching the heavy 15kg silver briefcase shoved out through jammed "0 | 7" crack!
      return {
        pos: [lerp(1.02, 0.56, sp) + hx * 0.28, lerp(0.72, 0.54, sp) + hy * 0.18, lerp(-2.35, -1.92, sp)],
        look: [0.0, lerp(0.56, 0.32, sp), -0.35],
        fov: 48,
        roll: lerp(0.022, 0.008, sp),
      };
    case "s21":
      // Harsh cut crimson LED: 620 -> 605 KG · FAHRT GESPERRT (full bezel cleanly below top sub!)
      return {
        pos: [lerp(0.16, 0.0, sp) + hx * 0.22, 2.62 + hy * 0.16, lerp(1.52, 1.16, sp)],
        look: [0.0, 2.66, -2.07],
        fov: 48,
        roll: lerp(0.016, 0.0, sp),
      };
    case "s22":
      // Shocked passengers frozen inside crimson smoky cabin peering toward the front door gap
      return {
        pos: [lerp(0.78, -0.22, sp) + hx * 0.32, 1.44 + hy * 0.22, lerp(1.88, 1.62, sp)],
        look: [-0.08, 1.38, 0.18],
        fov: 48,
        roll: lerp(-0.014, 0.012, sp),
      };
    case "s23":
      // MID-TWIST: Dark gas-masked figure emerges calmly through swirling red-lit corridor smoke!
      return {
        pos: [lerp(-0.42, -0.14, sp) + hx * 0.3, 1.38 + hy * 0.2, lerp(-0.48, -0.78, sp)],
        look: [0.18, 1.36, -3.8],
        fov: 48,
        roll: lerp(-0.02, -0.006, sp),
      };
    case "s24":
      // Low 3/4 corridor tracking shot: masked thief faces camera-3/4, steps past handbag/shoes & grabs ONLY silver briefcase!
      return {
        pos: [lerp(-1.26, -0.82, sp) + hx * 0.25, lerp(0.94, 0.88, sp) + hy * 0.16, lerp(-2.72, -2.28, sp)],
        look: [0.08, lerp(0.84, 0.92, sp), -0.92],
        fov: 50,
        roll: lerp(-0.016, 0.008, sp),
      };
    case "s25":
      // Wide corridor reveal: thief strides into neighboring LASTENAUFZUG on right; heavy L|A doors slam shut!
      return {
        pos: [lerp(0.85, 2.15, sp) + hx * 0.32, 1.62 + hy * 0.2, lerp(-4.85, -4.15, sp)],
        look: [lerp(2.45, 3.35, sp), 1.48, 0.0],
        fov: 56,
        roll: lerp(-0.012, 0.008, sp),
      };

    // ===================== ACT 4: 40 SEKUNDEN & FEHLALARM (s26–s31) =====================
    case "s26":
      // Claustrophobic crimson LED countdown: STEUERUNG GESPERRT · 605 KG · 00:40 -> 00:01 (cleanly below top sub!)
      return {
        pos: [lerp(-0.18, 0.10, sp) + hx * 0.22, 2.62 + hy * 0.16, lerp(1.54, 1.18, sp)],
        look: [0.0, 2.66, -2.07],
        fov: 48,
        roll: lerp(-0.014, 0.014, sp),
      };
    case "s27": {
      // Violent mechanical jolt: jammed "0 | 7" front steel doors SLAM shut!
      const slamShake = p > 0.34 && p < 0.72 ? Math.sin(p * 155) * (1 - (p - 0.34) / 0.38) * 0.095 : 0;
      return {
        pos: [lerp(0.42, 0.12, sp) + slamShake, 1.32 + slamShake * 0.45, lerp(0.28, 0.65, sp)],
        look: [0.0, 1.30, 2.28],
        fov: 52,
        roll: lerp(0.022, -0.010, sp) + slamShake * 0.25,
      };
    }
    case "s28":
      // COLOR FLIP: LED snaps from crimson directly to vivid EMERALD GREEN 550 KG · FAHRT FREI!
      return {
        pos: [lerp(-0.16, 0.0, sp) + hx * 0.20, 2.62 + hy * 0.15, lerp(1.54, 1.14, sp)],
        look: [0.0, 2.66, -2.07],
        fov: 48,
        roll: lerp(-0.012, 0.0, sp),
      };
    case "s29": {
      // Express downward rush: cool crisp cabin lighting, subtle low-frequency elevator drop sway, floor digits racing 40->01!
      const dropVib = Math.sin(t * 14) * 0.004;
      return {
        pos: [lerp(-0.78, 0.88, sp) + hx * 0.35, lerp(1.66, 1.42, sp) + dropVib, lerp(1.94, 1.66, sp)],
        look: [lerp(-0.10, 0.22, sp), 1.46, -0.55],
        fov: 54,
        roll: lerp(-0.018, 0.016, sp),
      };
    }
    case "s30":
      // Tight crisp macro directly on the right-wall radio / intercom speaker console (x=+2.13, y=1.28, cleanly above handrail!)
      return {
        pos: [lerp(1.04, 1.28, sp) + hx * 0.14, 1.32 + hy * 0.10, lerp(1.22, 1.15, sp)],
        look: [2.14, 1.28, 1.15],
        fov: 44,
        roll: -0.012,
      };
    case "s31":
      // Low dramatic flash-cut on Floor 40 corridor: two unobstructed fizzing smoke canisters on empty floor — ZERO fire!
      return {
        pos: [lerp(-0.78, -0.22, sp) + hx * 0.20, lerp(0.68, 0.54, sp) + hy * 0.12, lerp(-3.38, -2.92, sp)],
        look: [0.06, 0.20, -1.96],
        fov: 46,
        roll: lerp(-0.020, 0.008, sp),
      };

    // ===================== ACT 5: ASTHMA-SPRAY-TWIST & SCHACHMATT (s32–s43) =====================
    case "s32":
      // COLOR SHOCK: Grand night glass Lobby! Doors open, Sicherheitschef turns hastily away toward exit
      return {
        pos: [lerp(-2.25, -1.45, sp) + hx * 0.30, 1.66 + hy * 0.22, lerp(0.55, 1.25, sp)],
        look: [0.35, 1.38, 3.20],
        fov: 54,
        roll: lerp(-0.014, 0.008, sp),
      };
    case "s33":
      // OTS following Sicherheitschef walking briskly toward glass exit ("Boss, ich sperre die Ausgänge!")
      return {
        pos: [lerp(-0.45, -0.08, sp) + hx * 0.25, 1.46 + hy * 0.18, lerp(2.15, 1.38, sp)],
        look: [0.74, 1.38, -0.45],
        fov: 48,
        roll: lerp(0.012, -0.006, sp),
      };
    case "s34":
      // ICE-COLD HERO PUSH-IN: Zero panic left — lethal calm smirk ("Bleib stehen.")
      return {
        pos: [lerp(0.26, 0.06, sp) + hx * 0.18, 1.42 + hy * 0.14, lerp(0.68, 0.96, sp)],
        look: [-0.22, 1.40, 2.35],
        fov: 38,
        roll: lerp(0.012, 0.0, sp),
      };
    case "s35":
      // PAYOFF MACRO 1: Clean close-up unscrewing the blue-white Asthma-Spray cap!
      return {
        pos: [lerp(0.18, 0.04, sp), 1.22, lerp(0.86, 0.96, sp)],
        look: [-0.22, 1.16, 1.98],
        fov: 42,
        roll: -0.010,
      };
    case "s36":
      // PAYOFF MACRO 2: Tiny gleaming 3g cyan-gold microchip tumbles cleanly out onto black-ink circle paw!
      return {
        pos: [lerp(0.06, -0.02, sp), lerp(1.16, 1.06, sp), lerp(0.88, 0.96, sp)],
        look: [-0.22, 1.04, 1.98],
        fov: 42,
        roll: 0.008,
      };
    case "s37":
      // Confident billionaire CU holding glowing 3g chip beside him ("Der echte Prototyp wiegt 3 Gramm.")
      return {
        pos: [lerp(-0.18, 0.10, sp) + hx * 0.20, 1.42 + hy * 0.15, lerp(0.76, 0.96, sp)],
        look: [-0.18, 1.40, 2.35],
        fov: 40,
        roll: -0.010,
      };
    case "s38":
      // Wide dramatic push through clean right glass bay (x in [0.1, 2.0]) — zero mullion blocking masked thief & police!
      return {
        pos: [lerp(0.45, 1.08, sp) + hx * 0.25, 1.56 + hy * 0.18, lerp(-0.85, -2.65, sp)],
        look: [1.10, 1.08, -6.55],
        fov: 52,
        roll: lerp(-0.014, 0.010, sp),
      };
    case "s39":
      // Frozen Sicherheitschef bathed in alternating blue & red police strobes ("Seit einer Woche Maulwurf...")
      return {
        pos: [lerp(0.28, 0.54, sp) + hx * 0.20, 1.42 + hy * 0.16, lerp(-2.05, -1.78, sp)],
        look: [0.75, 1.40, -0.35],
        fov: 40,
        roll: lerp(0.018, 0.004, sp),
      };
    case "s40":
      // PAYOFF MACRO 3: Full OPEN 15 KG silver briefcase showing ALL 3 BLEI 5 KG bars + FULL GPS AKTIV screen!
      return {
        pos: [lerp(-0.14, 0.04, sp), lerp(1.56, 1.38, sp), lerp(-4.22, -4.54, sp)],
        look: [0.0, 0.22, -6.0],
        fov: 48,
        roll: -0.008,
      };
    case "s41":
      // Tight dramatic confrontation two-shot: billionaire stepping closer to frozen Sicherheitschef
      return {
        pos: [lerp(-1.28, -0.78, sp) + hx * 0.24, 1.46 + hy * 0.16, lerp(1.62, 1.08, sp)],
        look: [0.28, 1.38, 0.18],
        fov: 46,
        roll: lerp(-0.012, 0.008, sp),
      };
    case "s42":
      // Razor-tight ice-cold billionaire CU: "...dass der Chip im Silberkoffer liegt – dir."
      return {
        pos: [lerp(0.18, -0.02, sp) + hx * 0.16, 1.42 + hy * 0.12, lerp(-0.24, -0.02, sp)],
        look: [-0.20, 1.40, 1.35],
        fov: 36,
        roll: -0.008,
      };
    case "s43":
      // CHECKMATE FINALE: 2 German POLIZEI officers flanking Sicherheitschef + full gleaming steel handcuffs inside frame!
      return {
        pos: [lerp(0.18, 0.58, sp) + hx * 0.20, 1.36 + hy * 0.14, lerp(2.18, 1.72, sp)],
        look: [0.75, 1.24, -0.35],
        fov: 52,
        roll: lerp(0.010, -0.008, sp),
      };
  }
}

function getShotMood21(shot: ShotKey21): KlausMood {
  if (shot === "s01" || shot === "s02" || shot === "s11" || shot === "s20" || shot === "s23" || shot === "s24" || shot === "s25" || shot === "s31") {
    return "warm_bunker";
  }
  if (shot === "s28" || shot === "s29" || shot === "s30") {
    return "cold_shock";
  }
  if (shot === "s32" || shot === "s33" || shot === "s34" || shot === "s35" || shot === "s36" || shot === "s37" || shot === "s38" || shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42" || shot === "s43") {
    return "night_yard";
  }
  return "warm_bunker";
}

const Ep21Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot21(t);
  const p = shotProgress21(t, shot);
  const camPose = getCamPose21(shot, p, t);
  const camPos = camPose.pos;

  const mats = useHeistMaterials();
  const screens = useMemo(() => createEp21Screens(), []);

  // Deterministic dust sprite + ground contact shadow material
  const { shadowMat, dustGeo, dustMat } = useMemo(() => {
    const shTex = createContactShadowTexture();
    const sMat = new THREE.MeshBasicMaterial({
      map: shTex,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    const dGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_COUNT * 3);
    dGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dc = document.createElement("canvas");
    dc.width = 64;
    dc.height = 64;
    const dctx = dc.getContext("2d")!;
    const dg = dctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    dg.addColorStop(0, "rgba(255,242,220,0.95)");
    dg.addColorStop(0.5, "rgba(255,215,170,0.4)");
    dg.addColorStop(1, "rgba(255,200,150,0.0)");
    dctx.fillStyle = dg;
    dctx.fillRect(0, 0, 64, 64);
    const dTex = new THREE.CanvasTexture(dc);
    const dMat = new THREE.PointsMaterial({
      map: dTex,
      size: 0.085,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { shadowMat: sMat, dustGeo: dGeo, dustMat: dMat };
  }, []);

  // Create live 2D Bézier character cards (default emissiveIntensity = 0.08 -> crisp Klaus shading!)
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.08);
    const chief = createLiveCharCard(CHIEF_CFG, 0.08);
    const guests = CABIN_GUESTS.map((cfg) => createLiveCharCard(cfg, 0.08));
    const thief = createLiveCharCard(THIEF_CFG, 0.06);
    const police1 = createLiveCharCard(POLICE_1_CFG, 0.08);
    const police2 = createLiveCharCard(POLICE_2_CFG, 0.08);
    return { hero, chief, guests, thief, police1, police2 };
  }, []);

  useEffect(() => {
    return () => {
      mats.dispose();
      screens.dispose();
      shadowMat.map?.dispose();
      shadowMat.dispose();
      dustGeo.dispose();
      dustMat.map?.dispose();
      dustMat.dispose();
      cards.hero.dispose();
      cards.chief.dispose();
      cards.guests.forEach((g) => g.dispose());
      cards.thief.dispose();
      cards.police1.dispose();
      cards.police2.dispose();
    };
  }, [mats, screens, shadowMat, dustGeo, dustMat, cards]);

  // Update deterministic floating dust / smoke ash motes
  const posAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < DUST_COUNT; i++) {
    const ds = DUST_SEEDS[i];
    posAttr.setXYZ(
      i,
      ds.x + Math.sin(t * ds.sp + ds.ph) * 0.25,
      ((ds.y + t * ds.sp * 0.22) % 3.4) + 0.15,
      ds.z + Math.cos(t * ds.sp * 0.8 + ds.ph) * 0.25,
    );
  }
  posAttr.needsUpdate = true;

  // Apply camera pose & Klaus mood + Fog synchronously every frame
  applyCamPose(camera, camPose);
  const mood = getShotMood21(shot);
  setKlausMood(mood);

  const isCorridorShot =
    shot === "s01" || shot === "s02" || shot === "s11" || shot === "s20" ||
    shot === "s23" || shot === "s24" || shot === "s25" || shot === "s31";
  const isLobbyShot =
    shot === "s32" || shot === "s33" || shot === "s34" || shot === "s35" || shot === "s36" ||
    shot === "s37" || shot === "s38" || shot === "s39" || shot === "s40" || shot === "s41" ||
    shot === "s42" || shot === "s43";
  const isCabinShot = !isCorridorShot && !isLobbyShot;

  const isRedAlarm =
    shot === "s06" || shot === "s07" || shot === "s08" || shot === "s09" ||
    shot === "s10" || shot === "s12" || shot === "s13" || shot === "s14" ||
    shot === "s15" || shot === "s16" || shot === "s17" || shot === "s18" ||
    shot === "s19" || shot === "s21" || shot === "s22" || shot === "s26" || shot === "s27";
  const isGreenGo = shot === "s28" || shot === "s29" || shot === "s30";

  // Light atmospheric fog so corridor, characters & props stay 100% crisp and readable!
  const fogHex = isLobbyShot
    ? "#0c1424"
    : isGreenGo
      ? "#0d1f1e"
      : isRedAlarm || isCorridorShot
        ? "#240c10"
        : "#211512";
  const fogDensity = isCorridorShot ? 0.011 : isLobbyShot ? 0.008 : 0.009;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, fogDensity);

  // Sync dynamic diegetic LED screens synchronously every frame
  const beaconPulse = 0.5 + 0.5 * Math.sin(t * 7.5);
  const beaconAngle = t * 5.2;
  const lightFlicker = shot === "s06" ? (Math.sin(t * 38) > -0.2 ? 1.0 : 0.25) : 1.0;

  if (shot === "s13") {
    const w = Math.round(lerp(660, 620, clamp01(p / 0.55)));
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: w,
      topLine: "LIMIT 600 KG · ÜBERGEWICHT",
      statusLine: "FAHRT GESPERRT",
      flashPhase: t * 8,
    });
  } else if (shot === "s14" || shot === "s15" || shot === "s16" || shot === "s17" || shot === "s18" || shot === "s19") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: 620,
      topLine: "LIMIT 600 KG · ÜBERGEWICHT",
      statusLine: "FAHRT GESPERRT",
      flashPhase: t * 8,
    });
  } else if (shot === "s21") {
    const w = Math.round(lerp(620, 605, clamp01(p / 0.25)));
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: w,
      topLine: "LIMIT 600 KG · ÜBERGEWICHT",
      statusLine: "FAHRT GESPERRT",
      flashPhase: t * 8,
    });
  } else if (shot === "s22" || shot === "s27") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: 605,
      topLine: "LIMIT 600 KG · ÜBERGEWICHT",
      statusLine: "FAHRT GESPERRT",
      flashPhase: t * 8,
    });
  } else if (shot === "s26") {
    const rem = Math.max(1, Math.round(lerp(40, 3, p)));
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: 605,
      topLine: "STEUERUNG GESPERRT",
      statusLine: "WARTEZEIT",
      countdownStr: `00:${String(rem).padStart(2, "0")}`,
      flashPhase: t * 6,
    });
  } else if (isGreenGo) {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "green",
      weightKg: 550,
      topLine: "LIMIT 600 KG · OK",
      statusLine: "FAHRT FREI",
    });
  } else if (shot === "s03" || shot === "s04" || shot === "s05") {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "amber",
      weightKg: 660,
      topLine: "AUFZUG 07 · ETAGE 40",
      statusLine: "WAAGE PRÜFT...",
    });
  } else {
    paintMainLed(screens.mainLed.ctx, screens.mainLed.tex, {
      mode: "red",
      weightKg: 660,
      topLine: "LIMIT 600 KG · ÜBERGEWICHT",
      statusLine: "FAHRT GESPERRT",
      flashPhase: t * 8,
    });
  }

  // Floor indicator strip ("40" -> express drop "40..01" in s29 -> "EG")
  if (shot === "s29") {
    const fl = Math.max(1, Math.round(lerp(40, 1, p)));
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, String(fl).padStart(2, "0"), "green");
  } else if (isGreenGo) {
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "40", "green");
  } else {
    paintFloorStrip(screens.floorStrip.ctx, screens.floorStrip.tex, "40", "red");
  }
  if (shot === "s30") paintRadioScreen(screens.radioScreen.ctx, screens.radioScreen.tex, t);
  if (shot === "s40") paintGpsModule(screens.gpsModule.ctx, screens.gpsModule.tex, 0.5 + 0.5 * Math.sin(t * 10));

  // Helper: orient Y-axis billboard toward camera
  const yawToCam = (x: number, z: number) => Math.atan2(camPos[0] - x, camPos[2] - z);

  // Helper: render a live 2D Bézier character cleanly grounded with contact shadow blob
  const drawCard = (
    card: LiveCharCard,
    x: number,
    z: number,
    facingYaw: number,
    opts: DrawCharOpts,
    scale = 1.0,
    y = 0,
  ) => {
    const auto = autoViewFromCamera([x, y, z], facingYaw, camPos);
    card.update({
      view: opts.view ?? auto.view,
      facing: opts.facing ?? auto.facing,
      cameraPitch: opts.cameraPitch ?? auto.cameraPitch,
      ...opts,
    });
    return (
      <group position={[x, y, z]} scale={[scale, scale, scale]}>
        {/* Soft oval ground contact shadow (castShadow OFF + layers={NOINK} so PostStack never outlines the quad!) */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} layers={NOINK}>
          <planeGeometry args={[0.92, 0.44]} />
        </mesh>
        <mesh position={[0, 0.96, 0]} rotation={[0, yawToCam(x, z), 0]} material={card.mat} layers={NOINK}>
          <planeGeometry args={[1.18, 1.96]} />
        </mesh>
      </group>
    );
  };

  // === DOOR OPENINGS ===
  // In s01: doors stay wide open (0.94) until p=0.56 while all 3 funnel cleanly through the center doorway,
  // then slam & JAM at 0.21 (~44cm briefcase-on-edge gap, still far too narrow for a person!) at p=0.86!
  const corrElev07Open =
    shot === "s01"
      ? lerp(0.94, 0.21, CAM_CURVES.rushIn(clamp01((p - 0.56) / 0.30)))
      : shot === "s31"
        ? 0.0
        : 0.21;
  // In s25: freight doors stay wide open (0.96) until the thief is 100% inside (p=0.64), then slam shut!
  const corrFreightOpen =
    shot === "s25"
      ? lerp(0.96, 0.0, CAM_CURVES.rushIn(clamp01((p - 0.64) / 0.30)))
      : 0.96;
  const cabinFrontDoorOpen =
    shot === "s27"
      ? lerp(0.21, 0.0, CAM_CURVES.rushIn(clamp01((p - 0.20) / 0.35)))
      : isGreenGo
        ? 0.0
        : 0.21;

  // === DYNAMIC LIGHTING (GPU-SAFE: SINGLE 2048px directionalLight with castShadow; ZERO castShadow on pointLights!) ===
  // Tuned generously bright for crisp mobile readability across corridor, red-alarm cabin & night glass lobby!
  const policeBlueOn = Math.sin(t * 9.0) > 0;
  const keyColor = isLobbyShot
    ? "#e8f1ff"
    : isGreenGo
      ? "#e4fff4"
      : isRedAlarm
        ? "#ffa896"
        : "#ffd4a8";
  const keyIntensity = isLobbyShot ? 2.55 : isRedAlarm ? 2.25 : 2.45;

  // === ACT 1–5 CHARACTER STAGING ===
  // Act 1 s01 Corridor rush: all 3 funnel strictly through center of wide-open Elevator 07 doorway (ZERO door-frame clipping!)
  const s01ElenaWalk = walkPath(
    [
      [-0.86, 0, -3.2],
      [-0.22, 0, -0.35],
      [-0.18, 0, 0.38],
      [-0.94, 0, 1.55],
    ],
    clamp01(p / 0.48),
    0,
  );
  const s01HeroWalk = walkPath(
    [
      [-0.18, 0, -4.5],
      [-0.02, 0, -0.30],
      [-0.02, 0, 0.35],
      [-0.16, 0, 1.15],
    ],
    clamp01(p / 0.56),
    0,
  );
  const s01ChiefWalk = walkPath(
    [
      [0.64, 0, -4.9],
      [0.18, 0, -0.35],
      [0.18, 0, 0.38],
      [0.58, 0, 1.12],
    ],
    clamp01(p / 0.60),
    0,
  );

  // Cabin standing coordinates (Hero front-center-left, Sicherheitschef front-right; foot-locked walkAlong in s18!)
  const heroCabinPos: [number, number] = [-0.08, 0.28];
  const chiefS18Walk = walkAlong([0.62, 0, 0.42], [0.08, 0, 1.82], clamp01(p / 0.44), 0);
  const chiefCabinPos: [number, number] =
    shot === "s18"
      ? [chiefS18Walk.pos[0], chiefS18Walk.pos[2]]
      : shot === "s19"
        ? [0.16, 1.90]
        : [0.68, 0.12];
  const chiefCabinWalkPhase = shot === "s18" ? chiefS18Walk.walkPhase : 0;

  // Whether silver briefcase is still held by hero inside cabin (Acts 1–2 up through s19)
  const heroHoldsCaseInCabin =
    isCabinShot &&
    shot !== "s21" && shot !== "s22" && shot !== "s26" && shot !== "s27" && !isGreenGo;

  // Speaking states (MANDATORY: expr="talking" whenever speaking!)
  const heroSpeaking = shot === "s15" || shot === "s34" || shot === "s37" || shot === "s41" || shot === "s42";
  const chiefSpeaking = shot === "s33";
  const elenaSpeaking = shot === "s16";
  const talkMouth = 0.25 + 0.55 * Math.abs(Math.sin(t * 16.5));

  // Act 3 thief movement (foot-locked! In s25: 2-segment path walks right down corridor then STRAIGHT through center of LASTENAUFZUG at x=3.40!)
  const thiefS23 = walkAlong([0.24, 0, -5.6], [0.16, 0, -2.0], p, 0);
  const thiefS24 = walkAlong([0.16, 0, -2.0], [0.06, 0, -1.02], clamp01(p / 0.48), 0);
  const thiefS25 = walkPath(
    [
      [0.52, 0, -1.42],
      [3.38, 0, -1.28],
      [3.40, 0, 0.98],
    ],
    clamp01(p / 0.62),
    0,
  );

  // Act 5 Lobby choreography (foot-locked walkAlong!)
  const chiefLobbyWalk =
    shot === "s32"
      ? walkAlong([0.35, 0, 3.6], [0.75, 0, 1.2], p, Math.PI)
      : shot === "s33"
        ? walkAlong([0.75, 0, 1.2], [0.75, 0, -0.35], p, Math.PI)
        : { pos: [0.75, 0, -0.35] as [number, number, number], yaw: Math.PI, walkPhase: 0 };

  const heroLobbyPos: [number, number] =
    shot === "s41" || shot === "s42" || shot === "s43"
      ? [-0.20, 1.35]
      : [-0.22, 2.35];

  const policeStep =
    shot === "s43" ? clamp01(p / 0.42) : 0;
  const pol1Walk = walkAlong([-0.52, 0, -1.90], [0.22, 0, -0.46], policeStep, 0.55);
  const pol2Walk = walkAlong([1.92, 0, -1.90], [1.34, 0, -0.50], policeStep, 0.12);

  return (
    <>
      {/* === GPU-SAFE 3-POINT LIGHTING (Single shadow-casting directionalLight; ZERO castShadow on pointLights!) === */}
      <ambientLight
        intensity={isLobbyShot ? 0.62 : isCorridorShot ? 0.56 : 0.52}
        color={isLobbyShot ? "#c8ddff" : isGreenGo ? "#c8ffe8" : "#ffe2d0"}
      />
      <hemisphereLight
        args={[
          isLobbyShot ? "#9ec4ff" : isGreenGo ? "#b4ffe0" : "#ffd0b4",
          isLobbyShot ? "#4d5c7a" : "#6c483d",
          isLobbyShot ? 1.38 : isCorridorShot ? 1.42 : 1.24,
        ]}
      />
      <directionalLight
        position={[3.5, 6.2, 4.2]}
        intensity={(isCorridorShot ? 2.65 : keyIntensity) * lightFlicker}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
      />
      {/* Non-shadow fake-GI bounce lights (decay=2, strictly NO castShadow!) */}
      <pointLight
        position={[0, 3.1, -0.6]}
        intensity={(isRedAlarm ? 3.2 + beaconPulse * 1.4 : isGreenGo ? 2.9 : 2.6) * lightFlicker}
        color={isRedAlarm ? "#ff5258" : isGreenGo ? "#5ef7b4" : "#ffdcad"}
        distance={14}
        decay={2}
      />
      {isCorridorShot && (
        <>
          <pointLight
            position={[1.2, 2.8, -2.6]}
            intensity={3.8}
            color="#ffe4c8"
            distance={16}
            decay={2}
          />
          <pointLight
            position={[0.0, 2.2, 1.8]}
            intensity={2.4}
            color="#ffd8b8"
            distance={12}
            decay={2}
          />
        </>
      )}
      <pointLight
        position={[-1.8, 2.0, 1.6]}
        intensity={isLobbyShot ? 2.8 : 1.7}
        color={isLobbyShot ? (policeBlueOn ? "#58a2ff" : "#ff646e") : "#ffb98a"}
        distance={14}
        decay={2}
      />
      {isLobbyShot && (
        <>
          {/* Bright overhead lobby chandelier fill so Hero, Sicherheitschef & Asthma-Spray stay super crisp! */}
          <pointLight
            position={[0.2, 3.6, 2.4]}
            intensity={3.6}
            color="#e6f0ff"
            distance={16}
            decay={2}
          />
          <pointLight
            position={[0.5, 2.3, -5.8]}
            intensity={4.8}
            color={policeBlueOn ? "#4298ff" : "#ff4552"}
            distance={18}
            decay={2}
          />
          {/* Crisp non-shadow overhead spotlight illuminating open lead/GPS briefcase & exterior takedown plaza */}
          <pointLight
            position={[0.6, 3.0, -5.4]}
            intensity={3.8}
            color="#e4f2ff"
            distance={16}
            decay={2}
          />
        </>
      )}

      {/* Deterministic atmospheric dust / ash motes */}
      <points geometry={dustGeo} material={dustMat} layers={NOINK} />

      {/* ==================== 3D ARCHITECTURAL SETS ==================== */}
      <Corridor40HeistSet
        visible={isCorridorShot}
        mats={mats}
        screens={screens}
        elev07DoorOpen={corrElev07Open}
        freightDoorOpen={corrFreightOpen}
        beaconPulse={beaconPulse}
        t={t}
        smokeIntensity={shot === "s31" ? 0.45 : 0.96}
      />

      <HeistCabinSet
        visible={isCabinShot}
        mats={mats}
        screens={screens}
        lightMode={isGreenGo ? "cool" : isRedAlarm ? "red" : "warm"}
        lightFlicker={lightFlicker}
        beaconAngle={beaconAngle}
        frontDoorOpen={cabinFrontDoorOpen}
        smokeAmt={isGreenGo ? 0.0 : isRedAlarm ? 0.85 : 0.65}
        t={t}
      />

      <GrandLobbySet
        visible={isLobbyShot}
        mats={mats}
        screens={screens}
        elevDoorOpen={shot === "s32" ? clamp01(p / 0.35) : 0.92}
        policeFlashPhase={t}
      />

      {/* ==================== CORRIDOR CHARACTERS & PROPS (s01, s02, s11, s20, s23-s25, s31) ==================== */}
      {shot === "s01" && (
        <>
          {drawCard(
            cards.guests[0],
            s01ElenaWalk.pos[0],
            s01ElenaWalk.pos[2],
            s01ElenaWalk.yaw,
            { expr: "angry_panic", armPose: "idle", walkPhase: s01ElenaWalk.walkPhase },
            0.97,
          )}
          {/* Billionaire physically gripping the 15 KG silver briefcase by the handle while running in! */}
          {drawCard(
            cards.hero,
            s01HeroWalk.pos[0],
            s01HeroWalk.pos[2],
            s01HeroWalk.yaw,
            { expr: "shock", armPose: "hold_briefcase_side", walkPhase: s01HeroWalk.walkPhase },
            1.02,
          )}
          {drawCard(
            cards.chief,
            s01ChiefWalk.pos[0],
            s01ChiefWalk.pos[2],
            s01ChiefWalk.yaw,
            { expr: "nervous", armPose: "raise_right", walkPhase: s01ChiefWalk.walkPhase },
            1.05,
          )}
        </>
      )}

      {shot === "s02" && (
        <>
          {/* Trapped silhouettes inside the jammed gap recoiling from smoke — hero clutching briefcase tightly with both hands! */}
          {drawCard(
            cards.hero,
            -0.68,
            0.95,
            Math.PI,
            { expr: "shock", armPose: "hold_briefcase_chest", actionPhase: 0.25, ...idlePersonality(t, "nervous", 1) },
            1.02,
          )}
          {drawCard(
            cards.chief,
            0.86,
            1.02,
            Math.PI,
            { expr: "angry_scowl", armPose: "shove_both", ...idlePersonality(t, "nervous", 2) },
            1.05,
          )}
        </>
      )}

      {(shot === "s20" || shot === "s23" || shot === "s24" || shot === "s25") && (
        <DiscardedClothesPile3D position={[0.0, 0.0, -0.95]} mats={mats} />
      )}

      {/* Act 2 s11: Detailed leather handbag, wool coats & laced sneakers physically arc OUT through jammed crack and land 1:1 on the floor (ZERO floor scale-grow!) */}
      {shot === "s11" && (() => {
        // Exact landing coordinates relative to pile origin [0, 0, -0.95]:
        //   bag:    [ 0.46, 0, -1.39]  coat: [-0.58, 0, -1.23]  shoe1: [-0.18, 0, -1.57]
        //   blazer: [ 0.68, 0, -1.01]  shoe2: [ 0.08, 0, -1.69]
        const pBag = clamp01(p / 0.34);
        const pCoat = clamp01((p - 0.14) / 0.34);
        const pShoe1 = clamp01((p - 0.30) / 0.32);
        const pBlazer = clamp01((p - 0.44) / 0.32);
        const pShoe2 = clamp01((p - 0.56) / 0.32);

        const bounce = (u: number, h: number) =>
          u < 0.80
            ? Math.sin((u / 0.80) * Math.PI) * h
            : Math.sin(((u - 0.80) / 0.20) * Math.PI) * (h * 0.22);

        return (
          <>
            <DiscardedClothesPile3D
              position={[0.0, 0.0, -0.95]}
              mats={mats}
              showBag={pBag >= 0.99}
              showCoat={pCoat >= 0.99}
              showShoe1={pShoe1 >= 0.99}
              showBlazer={pBlazer >= 0.99}
              showShoe2={pShoe2 >= 0.99}
            />
            {pBag > 0.005 && pBag < 0.99 && (
              <DetailedHandbag3D
                position={[lerp(0.0, 0.46, pBag), lerp(0.88, 0.0, clamp01(pBag / 0.80)) + bounce(pBag, 0.52), lerp(0.18, -1.39, pBag)]}
                rotation={[lerp(1.4, 0.08, pBag), lerp(1.8, -0.52, pBag), lerp(0.9, 0.05, pBag)]}
                mats={mats}
              />
            )}
            {pCoat > 0.005 && pCoat < 0.99 && (
              <DetailedCoat3D
                position={[lerp(0.0, -0.58, pCoat), lerp(0.96, 0.0, clamp01(pCoat / 0.80)) + bounce(pCoat, 0.46), lerp(0.18, -1.23, pCoat)]}
                rotation={[lerp(1.2, 0.0, pCoat), lerp(-2.1, 0.42, pCoat), lerp(0.8, 0.0, pCoat)]}
                mats={mats}
                burgundy={false}
              />
            )}
            {pShoe1 > 0.005 && pShoe1 < 0.99 && (
              <DetailedSneaker3D
                position={[lerp(0.0, -0.18, pShoe1), lerp(0.84, 0.0, clamp01(pShoe1 / 0.80)) + bounce(pShoe1, 0.62), lerp(0.18, -1.57, pShoe1)]}
                rotation={[lerp(3.2, 0.0, pShoe1), lerp(2.2, 0.85, pShoe1), lerp(1.8, 0.0, pShoe1)]}
                mats={mats}
              />
            )}
            {pBlazer > 0.005 && pBlazer < 0.99 && (
              <DetailedCoat3D
                position={[lerp(0.0, 0.68, pBlazer), lerp(0.92, 0.0, clamp01(pBlazer / 0.80)) + bounce(pBlazer, 0.42), lerp(0.18, -1.01, pBlazer)]}
                rotation={[lerp(-1.1, 0.0, pBlazer), lerp(1.9, -0.55, pBlazer), lerp(-0.7, 0.0, pBlazer)]}
                mats={mats}
                burgundy={true}
              />
            )}
            {pShoe2 > 0.005 && pShoe2 < 0.99 && (
              <DetailedSneaker3D
                position={[lerp(0.0, 0.08, pShoe2), lerp(0.82, 0.0, clamp01(pShoe2 / 0.80)) + bounce(pShoe2, 0.56), lerp(0.18, -1.69, pShoe2)]}
                rotation={[lerp(3.6, 0.0, pShoe2), lerp(-2.4, -0.35, pShoe2), lerp(2.1, 0.14, pShoe2)]}
                mats={mats}
              />
            )}
          </>
        );
      })()}

      {shot === "s20" && (() => {
        // Briefcase passes NARROW-EDGE-FIRST (0.13m thick inside 0.44m jammed gap -> ZERO door clipping!),
        // then clears the doors (z < -0.24) and tips flat onto the corridor floor with heavy weight!
        const slideP = CAM_CURVES.heavy(clamp01(p / 0.64));
        const tipP = CAM_CURVES.land(clamp01((p - 0.58) / 0.36));
        const zCase = lerp(0.26, -0.86, CAM_CURVES.heavy(p));
        const yCase = lerp(0.32, 0.04, tipP) + Math.sin(tipP * Math.PI) * 0.06;
        const rotZ = lerp(Math.PI / 2, 0, tipP);
        const rotY = lerp(0.0, 0.26, tipP);
        return (
          <>
            {/* Billionaire coughing inside the narrow jammed door crack shoving the heavy silver case out edge-first */}
            {drawCard(
              cards.hero,
              -0.04,
              0.78,
              Math.PI,
              { expr: "awe_gasp", mouthOpen: 0.55, armPose: "shove_both", actionPhase: slideP, bodyLean: 0.14 },
              1.02,
            )}
            <SilverBriefcase3D
              position={[0.0, yCase, zCase]}
              rotation={[0, rotY, rotZ]}
              scale={0.84}
              mats={mats}
            />
          </>
        );
      })()}

      {shot === "s23" && (
        <>
          <SilverBriefcase3D position={[0.0, 0.04, -0.86]} rotation={[0, 0.26, 0]} scale={0.84} mats={mats} />
          {drawCard(
            cards.thief,
            thiefS23.pos[0],
            thiefS23.pos[2],
            thiefS23.yaw,
            { expr: "deadpan", armPose: "idle", walkPhase: thiefS23.walkPhase },
            1.04,
          )}
        </>
      )}

      {shot === "s24" && (() => {
        const grabP = CAM_CURVES.heavy(clamp01((p - 0.50) / 0.34));
        const tx = thiefS24.pos[0];
        const tz = thiefS24.pos[2];
        const ang = yawToCam(tx, tz);
        const holdingNow = p >= 0.80;
        return (
          <>
            {!holdingNow && (
              <SilverBriefcase3D
                position={[
                  lerp(0.0, tx - 0.22, grabP),
                  lerp(0.04, 0.56, grabP),
                  lerp(-0.86, tz - 0.14, grabP),
                ]}
                rotation={[0, lerp(0.26, 0.85, grabP), lerp(0, 0.12, grabP)]}
                scale={0.84}
                mats={mats}
              />
            )}
            {drawCard(
              cards.thief,
              tx,
              tz,
              ang,
              {
                view: "front",
                expr: "deadpan",
                armPose: holdingNow ? "hold_briefcase_side" : p > 0.44 ? "reach_down" : "idle",
                actionPhase: p > 0.44 ? clamp01((p - 0.44) / 0.34) : 0,
                bodyLean: p > 0.44 && !holdingNow ? 0.12 : 0.0,
                walkPhase: thiefS24.walkPhase,
              },
              1.04,
            )}
          </>
        );
      })()}

      {shot === "s25" && (
        <>
          {/* Gas-masked thief strides FORWARD (autoViewFromCamera -> crisp profile then back_three_quarter!)
              carrying the 15 KG silver briefcase in hand straight through center of LASTENAUFZUG at x=3.40! */}
          {drawCard(
            cards.thief,
            thiefS25.pos[0],
            thiefS25.pos[2],
            thiefS25.yaw,
            { expr: "deadpan", armPose: "hold_briefcase_side", walkPhase: thiefS25.walkPhase },
            1.04,
          )}
        </>
      )}

      {shot === "s31" && (
        <>
          {/* Two discarded smoke canisters sitting cleanly unobstructed in foreground on Floor 40 carpet */}
          <group position={[-0.28, 0.08, -2.14]} scale={[1.45, 1.45, 1.45]}>
            <SmokeCanister3D position={[0, 0, 0]} rotation={[0.1, 0.42, Math.PI / 2]} mats={mats} t={t} />
          </group>
          <group position={[0.38, 0.08, -1.96]} scale={[1.45, 1.45, 1.45]}>
            <SmokeCanister3D position={[0, 0, 0]} rotation={[0.12, -0.58, Math.PI / 2]} mats={mats} t={t + 1.7} />
          </group>
          <DiscardedClothesPile3D position={[0.0, 0.0, -0.78]} mats={mats} />
        </>
      )}

      {/* ==================== ELEVATOR 07 CABIN CHARACTERS & PROPS (Acts 1–4) ==================== */}
      {isCabinShot && (
        <>
          {/* 5 Tech-Summit Guests */}
          {GUEST_SLOTS.map((slot, idx) => {
            const isElena = idx === 0;
            const gMot = composeCharMotion(
              idlePersonality(t, isRedAlarm ? "nervous" : "calm", slot.seed),
              beatStartle(t - (B21.s06 + 0.1 + idx * 0.04), 0.75, 0.75),
            );
            return (
              <React.Fragment key={`guest-${idx}`}>
                {drawCard(
                  cards.guests[idx],
                  slot.x,
                  slot.z,
                  0,
                  {
                    expr: isElena && elenaSpeaking
                      ? "talking"
                      : isGreenGo
                        ? "happy_relief"
                        : isRedAlarm
                          ? idx % 2 === 0
                            ? "angry_panic"
                            : "shock"
                          : "nervous",
                    mouthOpen: isElena && elenaSpeaking ? talkMouth : undefined,
                    armPose:
                      isElena && elenaSpeaking
                        ? "point"
                        : shot === "s10"
                          ? "raise_right"
                          : "idle",
                    ...gMot,
                  },
                  slot.scale,
                )}
              </React.Fragment>
            );
          })}

          {/* Billionaire Protagonist (Viktor Falk) — physically grips silver briefcase with 2D hands OR brings 2D Asthma-Spray directly to mouth! */}
          {drawCard(
            cards.hero,
            heroCabinPos[0],
            heroCabinPos[1],
            0,
            {
              expr: heroSpeaking
                ? "talking"
                : shot === "s12"
                  ? p > 0.44 && p < 0.72
                    ? "eyes_closed"
                    : "awe_gasp"
                  : isGreenGo
                    ? "warm_smirk"
                    : shot === "s04"
                      ? "nervous"
                      : "shock",
              mouthOpen: heroSpeaking ? talkMouth : shot === "s12" ? (p > 0.44 && p < 0.72 ? 0.35 : 0.68) : undefined,
              armPose:
                shot === "s12"
                  ? "use_inhaler"
                  : heroHoldsCaseInCabin
                    ? "hold_briefcase_chest"
                    : "idle",
              actionPhase:
                shot === "s12"
                  ? CAM_CURVES.heavy(clamp01(p / 0.42)) * (1 - clamp01((p - 0.80) / 0.20) * 0.40)
                  : shot === "s15"
                    ? CAM_CURVES.heavy(clamp01(p / 0.45))
                    : 0.15,
              ...composeCharMotion(
                idlePersonality(t, isRedAlarm ? "nervous" : "calm", 101),
                beatDoubleBlink(t - (B21.s04 + 0.8)),
                beatLeanIn(t - (B21.s15 + 0.1), 1.8, 1, 0.7),
              ),
            },
            1.02,
          )}

          {/* Act 2 s10: Detailed handbag, burgundy coat & sneaker flying forward inside cabin toward jammed front door! */}
          {shot === "s10" && (() => {
            const a1 = clamp01(p / 0.58);
            const a2 = clamp01((p - 0.22) / 0.58);
            const a3 = clamp01((p - 0.42) / 0.52);
            return (
              <>
                <DetailedHandbag3D
                  position={[lerp(-1.1, 0.04, a1), lerp(0.95, 0.74, a1) + Math.sin(a1 * Math.PI) * 0.52, lerp(-0.1, 1.98, a1)]}
                  rotation={[a1 * 3.2, a1 * 2.2, a1 * 1.4]}
                  mats={mats}
                />
                {a2 > 0.01 && (
                  <DetailedCoat3D
                    position={[lerp(1.15, -0.04, a2), lerp(1.05, 0.70, a2) + Math.sin(a2 * Math.PI) * 0.46, lerp(-0.4, 1.98, a2)]}
                    rotation={[-a2 * 2.6, a2 * 3.0, a2 * 1.8]}
                    mats={mats}
                    burgundy={true}
                  />
                )}
                {a3 > 0.01 && (
                  <DetailedSneaker3D
                    position={[lerp(-0.9, 0.02, a3), lerp(0.75, 0.68, a3) + Math.sin(a3 * Math.PI) * 0.58, lerp(-0.6, 2.02, a3)]}
                    rotation={[a3 * 4.0, a3 * 2.4, a3 * 2.2]}
                    mats={mats}
                  />
                )}
              </>
            );
          })()}

          {/* Sicherheitschef (Henrik Vogt) — loyal protector facade inside cabin */}
          {drawCard(
            cards.chief,
            chiefCabinPos[0],
            chiefCabinPos[1],
            0,
            {
              view: shot === "s19" ? "profile" : undefined,
              facing: shot === "s19" ? -1 : undefined,
              expr: shot === "s18" || shot === "s19" ? "angry_scowl" : isGreenGo ? "neutral" : "suspicious",
              armPose: shot === "s18" || shot === "s19" ? "shove_both" : "idle",
              bodyLean: shot === "s18" && p > 0.45 ? 0.14 : shot === "s19" ? 0.12 : 0,
              walkPhase: chiefCabinWalkPhase,
              ...composeCharMotion(
                idlePersonality(t, "calm", 202),
                eyeSaccade(t % 3.2, [
                  { t: 0.0, x: 0, y: 0 },
                  { t: 0.8, x: -0.45, y: 0.04 },
                  { t: 1.8, x: 0.45, y: -0.04 },
                  { t: 2.6, x: 0, y: 0 },
                ]),
                beatHeadShake(t - (B21.s19 + 0.1), 0.85, 0.9),
              ),
            },
            1.05,
          )}
        </>
      )}

      {/* ==================== ACT 5 GRAND GLASS LOBBY CHARACTERS & PAYOFF PROPS (s32–s43) ==================== */}
      {isLobbyShot && (
        <>
          {/* Background guests exiting Elevator 07 cleanly to the left in s32 */}
          {shot === "s32" && (() => {
            const g1 = walkAlong([-0.55, 0, 3.8], [-2.15, 0, 1.6], p, -0.6);
            const g2 = walkAlong([-0.95, 0, 4.0], [-2.65, 0, 2.1], p, -0.6);
            return (
              <>
                {drawCard(cards.guests[0], g1.pos[0], g1.pos[2], g1.yaw, { expr: "happy_relief", armPose: "idle", walkPhase: g1.walkPhase }, 0.96)}
                {drawCard(cards.guests[1], g2.pos[0], g2.pos[2], g2.yaw, { expr: "neutral", armPose: "idle", walkPhase: g2.walkPhase }, 0.98)}
              </>
            );
          })()}

          {/* Billionaire standing ice-cold in Lobby (in s37 raises gleaming 3g chip right in his own 2D hand!) */}
          {shot !== "s35" && shot !== "s36" && shot !== "s38" && shot !== "s40" && (
            drawCard(
              cards.hero,
              heroLobbyPos[0],
              heroLobbyPos[1],
              Math.PI,
              {
                expr: heroSpeaking ? "talking" : "warm_smirk",
                mouthOpen: heroSpeaking ? talkMouth : undefined,
                armPose:
                  shot === "s37"
                    ? "hold_chip"
                    : shot === "s41" && p > 0.45
                      ? "point"
                      : "hips",
                actionPhase: shot === "s37" ? CAM_CURVES.heavy(clamp01(p / 0.40)) : 0,
                ...composeCharMotion(
                  idlePersonality(t, "confident", 301),
                  beatNod(t - (B21.s41 + 0.3), 1, 0.7, 0.8),
                ),
              },
              1.03,
            )
          )}

          {/* PAYOFF MACRO 1 & 2 (s35–s36): Unscrewing Asthma-Spray cap -> glowing 3g chip tumbles onto rig-matched 2D hand (ZERO black spheres!) */}
          {(shot === "s35" || shot === "s36") && (() => {
            const capP = shot === "s35" ? CAM_CURVES.heavy(p) : 1.0;
            const dropP = shot === "s36" ? CAM_CURVES.heavy(p) : 0;
            const yawHand = yawToCam(-0.22, 1.92);
            return (
              <>
                <AsthmaInhaler3D
                  position={[-0.22, shot === "s36" ? 1.32 : 1.24, 1.98]}
                  rotation={[0.08, Math.PI + 0.38, shot === "s36" ? 0.32 : 0.08]}
                  scale={0.76}
                  mats={mats}
                  capOpen={capP}
                  chipDrop={0}
                  showPaw={false}
                />
                {/* Upper rig-matched 2D hand (exact navy suit sleeve + skin tone + ink outline!) gripping the blue inhaler */}
                <RigMatched2DHand
                  position={[-0.34, shot === "s36" ? 1.38 : 1.32, 1.94]}
                  rotation={[0, yawHand, shot === "s36" ? -0.18 : -0.06]}
                  scale={0.72}
                  variant="grip"
                  sleeveColor={HERO_CFG.topColor}
                  skinColor={HERO_CFG.skin}
                />
                {/* In s35: second rig-matched 2D hand twisting & pulling off the cap cleanly from the bottom-right */}
                {shot === "s35" && (
                  <RigMatched2DHand
                    position={[lerp(-0.24, -0.34, capP), lerp(1.12, 1.02, capP), 1.82]}
                    rotation={[0, yawHand, 0.14 - capP * 0.22]}
                    scale={0.68}
                    variant="grip"
                    sleeveColor={HERO_CFG.topColor}
                    skinColor={HERO_CFG.skin}
                    flipX={true}
                  />
                )}
                {/* Dedicated crisp glowing 3g Microchip falling smoothly right into the CENTER of the catching 2D palm in s36! */}
                {shot === "s36" && (
                  <>
                    <group
                      position={[-0.14, lerp(1.18, 0.93, dropP), 1.78]}
                      rotation={[0.5 + dropP * 1.4, dropP * 2.6, 0.25]}
                      scale={[1.55, 1.55, 1.55]}
                    >
                      <mesh material={mats.darkSteel}>
                        <boxGeometry args={[0.078, 0.016, 0.078]} />
                      </mesh>
                      <mesh position={[0, 0.010, 0]} material={mats.chipGlow}>
                        <boxGeometry args={[0.052, 0.010, 0.052]} />
                      </mesh>
                      <mesh position={[0, -0.010, 0]} material={mats.chipGlow}>
                        <boxGeometry args={[0.052, 0.010, 0.052]} />
                      </mesh>
                      {[-0.026, 0, 0.026].map((px, pi) => (
                        <React.Fragment key={`cpin-${pi}`}>
                          <mesh position={[px, 0, 0.044]} material={mats.brass}>
                            <boxGeometry args={[0.010, 0.008, 0.016]} />
                          </mesh>
                          <mesh position={[px, 0, -0.044]} material={mats.brass}>
                            <boxGeometry args={[0.010, 0.008, 0.016]} />
                          </mesh>
                        </React.Fragment>
                      ))}
                    </group>
                    {/* Catching open 2D hand aligned so chip lands DEAD-CENTER in the open palm (remember +X is left when looking +Z!) */}
                    <RigMatched2DHand
                      position={[-0.04, 0.85, 1.82]}
                      rotation={[0, yawHand, 0.06]}
                      scale={0.84}
                      variant="palm_up"
                      sleeveColor={HERO_CFG.topColor}
                      skinColor={HERO_CFG.skin}
                    />
                  </>
                )}
              </>
            );
          })()}

          {/* Sicherheitschef attempting escape -> frozen in flashing police lights -> raises hands in front & gets 2D-cuffed in s43! */}
          {shot !== "s35" && shot !== "s36" && shot !== "s38" && shot !== "s40" && (
            drawCard(
              cards.chief,
              chiefLobbyWalk.pos[0],
              chiefLobbyWalk.pos[2],
              shot === "s33"
                ? 0.45
                : shot === "s39"
                  ? Math.PI
                  : shot === "s41" || shot === "s43"
                    ? 0
                    : chiefLobbyWalk.yaw,
              {
                expr: chiefSpeaking
                  ? "talking"
                  : shot === "s39" || shot === "s41" || shot === "s42" || shot === "s43"
                    ? "shock"
                    : "nervous",
                mouthOpen: chiefSpeaking ? talkMouth : shot === "s39" || shot === "s43" ? 0.38 : undefined,
                armPose: shot === "s43" ? "cuffed_front" : "idle",
                actionPhase: shot === "s43" ? clamp01((p - 0.08) / 0.72) : 0,
                walkPhase: chiefLobbyWalk.walkPhase,
                ...idlePersonality(t, shot === "s39" ? "frozen" : "nervous", 302),
              },
              1.05,
            )
          )}

          {/* Exterior Plaza Takedown centered cleanly inside unobstructed glass bay (s38, s40) */}
          {(shot === "s38" || shot === "s40") && (
            <>
              <SilverBriefcase3D
                position={[shot === "s40" ? 0.0 : 1.02, 0.02, -6.0]}
                rotation={[0, 0.08, 0]}
                scale={shot === "s40" ? 1.55 : 1.05}
                mats={mats}
                screens={screens}
                openAmt={shot === "s40" ? CAM_CURVES.heavy(clamp01(p * 1.45)) : 0.0}
              />
              {shot === "s38" && (
                <>
                  {drawCard(cards.thief, 1.15, -6.65, 0, { expr: "shock", posture: "kneeling", armPose: "grabbed" }, 1.02)}
                  {drawCard(cards.police1, 0.32, -6.45, 0.4, { expr: "angry_scowl", armPose: "point" }, 1.04)}
                  {drawCard(cards.police2, 1.94, -6.48, -0.4, { expr: "angry_scowl", armPose: "shove_both" }, 1.04)}
                </>
              )}
            </>
          )}

          {/* Finale Arrest (s43): 2 German POLIZEI officers flank Sicherheitschef; Officer 1 reaches in with 2D handcuffs & snaps them directly onto Chief's front-folded 2D wrists! */}
          {shot === "s43" && (() => {
            const cuffPhase = clamp01((p - 0.08) / 0.72);
            return (
              <>
                {drawCard(
                  cards.police1,
                  pol1Walk.pos[0],
                  pol1Walk.pos[2],
                  pol1Walk.yaw,
                  {
                    expr: "angry_scowl",
                    armPose: "apply_cuffs",
                    actionPhase: cuffPhase,
                    walkPhase: pol1Walk.walkPhase,
                  },
                  1.05,
                )}
                {drawCard(
                  cards.police2,
                  pol2Walk.pos[0],
                  pol2Walk.pos[2],
                  pol2Walk.yaw,
                  {
                    facing: 1,
                    expr: "angry_scowl",
                    armPose: p > 0.42 ? "hips" : "idle",
                    walkPhase: pol2Walk.walkPhase,
                  },
                  1.05,
                )}
              </>
            );
          })()}
        </>
      )}

      {/* Klaus ACESFilmic + Bloom + SMAA + Deterministic Film Grain PostStack (widthFar=0 -> ZERO distant ink-edge shimmer!) */}
      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 1.8, widthFar: 0.0 }}
        bloomIntensity={isRedAlarm || isLobbyShot ? 0.44 : 0.34}
        grade="off"
        chromaticAberration={0.0012}
        filmGrain={0.014}
        grainSeed={frame}
        multisampling={0}
        smaa={true}
      />
    </>
  );
};

export const Ep21AufzugRaub: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot21(t);
  const subTop = isSubTop21(shot);

  // Mobile-bright retention grade (bright, punchy shadows with crisp contrast!)
  const hookPop = 1 - clamp01((t - 2.3) / 0.45);
  const filter = `contrast(${(1.04 + 0.05 * hookPop).toFixed(3)}) saturate(${(1.08 + 0.06 * hookPop).toFixed(3)}) brightness(${(1.16 + 0.03 * hookPop).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#14090c" }}>
      <Audio src={staticFile("episodes/ep21-aufzug-raub/mix.wav")} />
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
          <Ep21Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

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
