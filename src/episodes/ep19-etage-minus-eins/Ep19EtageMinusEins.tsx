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
  type CamPose,
} from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadShake,
  beatStartle,
  composeCharMotion,
  idlePersonality,
  walkAlong,
  type CharMotionLayer,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep19-etage-minus-eins/voice/words.json";
import { ELEVATOR_STRANGERS } from "../ep18-aufzug-07/cast";
import {
  activeShot19,
  B19,
  createEp19Screens,
  isSubTop19,
  paintArenaMainLed,
  paintChairNumber,
  paintElevatorHeader19,
  paintExitSign,
  shotProgress19,
  type ShotKey19,
} from "./screens";
import {
  CHAIR_SPECS,
  ControlCorridorSet,
  EtageMinusOneArena,
  useArenaMaterials,
} from "./ArenaWorld";

export const EP19_FRAMES = B19.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/**
 * All 9 Ep-1 Survivors (EXACT order of ELEVATOR_STRANGERS):
 *   0: Clara (POV / "Du", petrol sweater, bob)
 *   1: Herr Weber (elderly man with wooden cane & glasses)
 *   2: Herr Brandt (suit antagonist -> claims Chair 1!)
 *   3: Markus (green zip-hoodie -> Chair 2)
 *   4: Hannah (burgundy sweater -> Chair 3)
 *   5: Jonas (slate hoodie & beanie -> Chair 4)
 *   6: Sophie (plum sweater & bun -> Chair 5)
 *   7: Tim (forest sweater -> Chair 6)
 *   8: Laura (rust dress & blonde bob -> Chair 7)
 *
 * Chair assignment map for Acts 2–5:
 *   Person index -> Chair index (0..6 for Brandt..Laura; -1 for Clara & Weber!)
 */
const PERSON_CHAIR_IDX = [-1, -1, 0, 1, 2, 3, 4, 5, 6] as const;

const PERSON_SCALES = [0.96, 0.98, 1.03, 1.04, 0.96, 1.0, 0.95, 0.98, 0.96] as const;

/** Starting packed positions inside AUFZUG 07 cabin (clean center sightline to 0|7 doors in s01!). */
const CABIN_START_POS: [number, number][] = [
  [-0.96, -9.28], // 0: Clara (front-left frame edge)
  [0.98, -9.32],  // 1: Herr Weber (front-right frame edge)
  [0.88, -8.92],  // 2: Herr Brandt (right lead surging out!)
  [-1.12, -9.68], // 3: Markus
  [1.15, -9.72],  // 4: Hannah
  [-0.55, -10.05], // 5: Jonas
  [0.58, -10.08], // 6: Sophie
  [-1.08, -10.35], // 7: Tim
  [1.06, -10.32], // 8: Laura
];

/** Spread-out arrival positions inside ETAGE -1 arena after stepping out of AUFZUG 07 (s02..s09). */
const ARENA_ARRIVAL_POS: [number, number][] = [
  [-0.78, -5.25], // 0: Clara (foreground left-center)
  [0.72, -5.35],  // 1: Herr Weber (beside Clara!)
  [-1.98, -5.05], // 2: Herr Brandt (front-left)
  [1.96, -5.12],  // 3: Markus (front-right)
  [-3.05, -5.55], // 4: Hannah
  [3.02, -5.58],  // 5: Jonas
  [-1.42, -6.28], // 6: Sophie
  [0.02, -6.38],  // 7: Tim
  [1.48, -6.25],  // 8: Laura
];

/** Deterministic floating arena dust motes (zero Math.random!) */
const DUST_COUNT = 54;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 131.7 + k * 293.3) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 14.0,
    y: 0.4 + h(2) * 6.0,
    z: (h(3) - 0.5) * 14.0,
    sp: 0.22 + h(4) * 0.40,
    ph: h(5) * Math.PI * 2,
  };
});

/** Herr Weber's signature wooden walking cane (3D prop attached cleanly beside his card). */
const WoodenCane3D: React.FC<{ pos: [number, number, number]; tilt?: number }> = ({
  pos,
  tilt = 0.08,
}) => (
  <group position={pos} rotation={[0, 0, tilt]}>
    <mesh position={[0, 0.44, 0]} castShadow>
      <cylinderGeometry args={[0.02, 0.017, 0.88, 10]} />
      <meshStandardMaterial color="#5c361c" roughness={0.62} />
    </mesh>
    {/* Curved brass/wood handle */}
    <mesh position={[0.04, 0.88, 0]} rotation={[0, 0, -0.35]}>
      <boxGeometry args={[0.13, 0.036, 0.036]} />
      <meshStandardMaterial color="#c99b44" roughness={0.35} metalness={0.65} />
    </mesh>
  </group>
);

function getCamPose19(shot: ShotKey19, p: number): CamPose {
  // Pure silky-smooth steadicam/dolly camera (zero continuous handheld shivering!).
  const sp = CAM_CURVES.heavy(p);
  const rush = CAM_CURVES.rushIn(p);

  switch (shot) {
    // ===================== ACT 1: 1-SECOND DOOR-BURST HOOK & 9 VS 8 RULE (s01–s09) =====================
    case "s01": {
      // Explosive 1.0-second hook! Start inside AUFZUG 07 with unobstructed center sightline straight through
      // the riveted `0 | 7` steel doors as they BLAST OPEN into the blinding white ETAGE -1 arena & 8 chairs!
      const impactEnv = p > 0.08 && p < 0.24 ? Math.sin(((p - 0.08) / 0.16) * Math.PI) : 0;
      const thumpY = -impactEnv * 0.025;
      return {
        pos: [
          lerp(0.0, 0.08, rush),
          lerp(1.42, 1.52, rush) + thumpY,
          lerp(-10.15, -7.20, rush),
        ],
        look: [0.0, lerp(1.38, 1.28, rush), lerp(-5.5, 0.5, rush)],
        fov: lerp(56, 60, rush),
        roll: lerp(0.0, -0.012, rush),
      };
    }

    case "s02": {
      // Unobstructed oblique wide positioned inside the clear lane between chairs and elevator (z = -3.75)
      // showing the towering AUFZUG 07 · ETAGE -1 portal & all 9 Ep-1 strangers spilling out!
      return {
        pos: [lerp(1.85, 1.15, sp), lerp(1.62, 1.56, sp), lerp(-3.68, -3.52, sp)],
        look: [lerp(-0.18, 0.05, sp), lerp(1.32, 1.28, sp), lerp(-6.8, -6.2, sp)],
        fov: lerp(58, 54, sp),
        roll: 0.012,
      };
    }

    case "s03": {
      // Elevated sweeping oblique arc showcasing the entire circular arena + ALL 8 numbered steel chairs!
      const ang = lerp(-0.52, 0.42, sp);
      const r = lerp(7.35, 6.85, sp);
      return {
        pos: [Math.sin(ang) * r, lerp(4.25, 3.35, sp), Math.cos(ang) * r - 0.15],
        look: [0.0, lerp(0.82, 0.92, sp), 0.0],
        fov: lerp(58, 54, sp),
        roll: lerp(-0.016, 0.012, sp),
      };
    }

    case "s04": {
      // Tight unobstructed two-shot reaction on Clara & Herr Weber counting heads vs chairs (clear of Chair #2!)
      return {
        pos: [lerp(-0.10, 0.08, sp), lerp(1.34, 1.32, sp), lerp(-3.68, -3.88, sp)],
        look: [lerp(-0.06, 0.02, sp), lerp(1.26, 1.24, sp), -5.30],
        fov: lerp(44, 41, sp),
        roll: -0.010,
      };
    }

    case "s05": {
      // COLOR SHOCK! Dramatic low upward sweep catching the giant overhead LED board & 360° gantry flipping BLOOD RED!
      return {
        pos: [lerp(-1.2, 0.75, sp), lerp(1.85, 2.45, sp), lerp(-1.2, 0.2, sp)],
        look: [0.0, lerp(5.15, 5.48, sp), 8.15],
        fov: lerp(54, 48, sp),
        roll: lerp(-0.018, 0.014, sp),
      };
    }

    case "s06": {
      // Crisp unobstructed full-width macro punch-in cleanly IN FRONT of the overhead glass ring (z=3.85..4.30)!
      return {
        pos: [lerp(-0.14, 0.10, sp), lerp(5.46, 5.50, sp), lerp(3.85, 4.30, sp)],
        look: [0.0, 5.48, 8.15],
        fov: lerp(56, 52, sp),
        roll: 0.006,
      };
    }

    case "s07": {
      // Clean unobstructed left->right lateral POV dolly sweep (z = -3.65, zero chair blocking!) across all 9 faces!
      return {
        pos: [lerp(-2.35, 2.35, sp), lerp(1.36, 1.34, sp), -3.65],
        look: [lerp(-2.05, 2.05, sp), 1.26, -5.55],
        fov: 48,
        roll: lerp(-0.012, 0.012, sp),
      };
    }

    case "s08": {
      // Low-angle predatory tight CU on Herr Brandt eyeing Chair 1 (centered cleanly above bottom subtitles!)
      return {
        pos: [lerp(-1.72, -1.82, sp), lerp(1.24, 1.28, sp), lerp(-3.68, -3.86, sp)],
        look: [-1.98, 1.32, -5.05],
        fov: lerp(38, 34, sp),
        roll: -0.016,
      };
    }

    case "s09": {
      // Tight shock close-up on Clara centered in upper-middle golden sweetspot (zero subtitle overlap!)
      return {
        pos: [lerp(-0.56, -0.68, rush), lerp(1.24, 1.26, rush), lerp(-3.82, -4.02, rush)],
        look: [-0.78, 1.22, -5.25],
        fov: lerp(40, 36, rush),
        roll: 0.014,
      };
    }

    // ===================== ACT 2: STAMPEDE & CHAIR 8 DILEMMA (s10–s19, silky-smooth steadicam) =====================
    case "s10": {
      // Dynamic low tracking dolly inside clear corridor watching Brandt shove past crowd toward Chair 1!
      return {
        pos: [lerp(-0.42, -1.08, sp), lerp(1.42, 1.38, sp), lerp(-2.15, -1.25, sp)],
        look: [lerp(-1.95, -2.28, sp), 1.22, lerp(-4.35, -2.55, sp)],
        fov: lerp(52, 48, sp),
        roll: -0.016,
      };
    }

    case "s11": {
      // Clean 3/4 oblique medium shot from arena center watching Brandt slam into Chair 1 (`1` clearly legible!)
      return {
        pos: [lerp(-0.28, -0.58, sp), lerp(1.44, 1.24, sp), lerp(-0.35, -0.78, sp)],
        look: [-2.37, lerp(1.18, 1.06, sp), -2.37],
        fov: lerp(46, 42, sp),
        roll: 0.012,
      };
    }

    case "s12": {
      // Elevated 110-degree arena arc sweeping across Chairs 2..7 as all 6 remaining rivals sprint & sit!
      const ang = lerp(-0.35, 1.48, sp);
      const r = lerp(6.65, 6.15, sp);
      return {
        pos: [Math.sin(ang) * r, lerp(4.10, 3.35, sp), Math.cos(ang) * r],
        look: [lerp(0.3, -0.3, sp), 0.95, lerp(-0.4, 0.4, sp)],
        fov: lerp(56, 52, sp),
        roll: lerp(-0.014, 0.014, sp),
      };
    }

    case "s13": {
      // Dramatic low push-in straight toward the LONE EMPTY CHAIR 8 gleaming under its cyan spotlight!
      const c8 = CHAIR_SPECS[7];
      return {
        pos: [lerp(-0.22, -1.08, sp), lerp(1.14, 1.04, sp), lerp(0.55, 0.24, sp)],
        look: [c8.x, 0.96, c8.z],
        fov: lerp(48, 42, sp),
        roll: -0.010,
      };
    }

    case "s14": {
      // Split-depth dilemma shot: Clara crisp on left foreground glancing back at limping Herr Weber with cane!
      return {
        pos: [lerp(-2.38, -2.22, sp), lerp(1.36, 1.34, sp), lerp(-0.22, -0.45, sp)],
        look: [lerp(-0.45, -0.68, sp), 1.20, lerp(-1.68, -1.52, sp)],
        fov: lerp(46, 44, sp),
        roll: 0.010,
      };
    }

    case "s15": {
      // Silky lateral tracking dolly running parallel to Clara's foot-locked sprint right up to Chair 8!
      return {
        pos: [lerp(-0.52, -1.28, sp), lerp(1.36, 1.30, sp), lerp(1.12, 1.42, sp)],
        look: [lerp(-1.42, -2.62, sp), 1.18, lerp(-1.05, -0.06, sp)],
        fov: lerp(48, 44, sp),
        roll: -0.014,
      };
    }

    case "s16": {
      // Crisp unobstructed crimson timer macro: 02:30 · 1 PLATZ FREI (cleanly in front of overhead glass ring!)
      return {
        pos: [lerp(-0.10, 0.08, sp), 5.48, lerp(3.92, 4.32, sp)],
        look: [0.0, 5.48, 8.15],
        fov: lerp(55, 50, sp),
        roll: 0.006,
      };
    }

    case "s17": {
      // Classic OTS past Clara sweeping across seated Brandt (#1), Markus (#2), Hannah (#3) shouting furiously!
      return {
        pos: [lerp(-2.65, -2.42, sp), 1.42, lerp(0.92, 0.78, sp)],
        look: [lerp(-1.55, 0.85, sp), 1.15, lerp(-2.15, -2.65, sp)],
        fov: 48,
        roll: -0.012,
      };
    }

    case "s18": {
      // Tight angry close-up on seated Herr Brandt in Chair 1 yelling ("Setz dich — sonst sterben wir!")
      const c1 = CHAIR_SPECS[0];
      const seatX = c1.x + Math.sin(c1.yaw) * 0.14;
      const seatZ = c1.z + Math.cos(c1.yaw) * 0.14;
      return {
        pos: [lerp(seatX + 1.48, seatX + 1.32, sp), lerp(1.30, 1.28, sp), lerp(seatZ + 1.48, seatZ + 1.32, sp)],
        look: [seatX, 1.28, seatZ],
        fov: lerp(42, 38, sp),
        roll: -0.016,
      };
    }

    case "s19": {
      // Tight conflicted close-up on Clara beside Chair 8 glancing back at Weber, reaching down toward armrest!
      return {
        pos: [lerp(-1.18, -1.42, sp), lerp(1.28, 1.20, sp), lerp(0.72, 0.52, sp)],
        look: [-2.42, lerp(1.22, 1.14, sp), -0.08],
        fov: lerp(40, 36, sp),
        roll: 0.012,
      };
    }

    // ===================== ACT 3: MID-VIDEO ANOMALY — CLAMPS & GLASS CAGES (s20–s28) =====================
    case "s20": {
      // Macro push-in onto Chair 8's left armrest as recessed brushed-steel wrist clamp jaws glint out!
      return {
        pos: [lerp(-2.38, -2.62, sp), lerp(1.06, 0.94, sp), lerp(0.96, 0.74, sp)],
        look: [-3.28, 0.78, 0.36],
        fov: lerp(38, 30, sp),
        roll: -0.014,
      };
    }

    case "s21": {
      // Razor-tight shock freeze on Clara yanking back from the armrest!
      return {
        pos: [lerp(-1.14, -1.34, rush), 1.24, lerp(0.36, 0.20, rush)],
        look: [-2.35, 1.22, -0.05],
        fov: lerp(39, 34, rush),
        roll: 0.016,
      };
    }

    case "s22": {
      // Oblique mid-low shot: Clara's full kneeling body & shocked face beside Chair 8 inspecting underneath!
      return {
        pos: [lerp(-0.82, -1.12, sp), lerp(0.96, 0.84, sp), lerp(1.92, 1.68, sp)],
        look: [-2.62, 0.78, 0.18],
        fov: lerp(50, 46, sp),
        roll: -0.010,
      };
    }

    case "s23": {
      // Clean unobstructed macro on the entire bolted FIXIERUNG AKTIV · PLATZ 08 titanium plate!
      return {
        pos: [lerp(-2.12, -2.28, sp), lerp(0.28, 0.29, sp), lerp(0.04, 0.0, sp)],
        look: [-3.04, 0.36, 0.0],
        fov: lerp(46, 40, sp),
        roll: 0.006,
      };
    }

    case "s24": {
      // Dynamic upward crane-tilt tracing the glowing crimson power cable from Chair 8 up the sector column to the ceiling!
      return {
        pos: [lerp(-2.15, -2.55, sp), lerp(0.65, 2.35, sp), lerp(1.95, 1.55, sp)],
        look: [lerp(-4.9, -4.4, sp), lerp(0.25, 5.95, sp), lerp(0.0, -0.35, sp)],
        fov: lerp(52, 56, sp),
        roll: lerp(-0.012, 0.012, sp),
      };
    }

    case "s25": {
      // Dramatic 45° diagonal upward sweep across the ring: 4–5 massive gleaming glass cylinders & pistons filling frame!
      return {
        pos: [lerp(-0.35, 0.45, sp), 1.38, lerp(-3.85, -3.45, sp)],
        look: [lerp(-0.95, 0.95, sp), 5.05, 2.85],
        fov: lerp(58, 54, sp),
        roll: lerp(-0.016, 0.016, sp),
      };
    }

    case "s26": {
      // Low-angle horror CU on Clara staring straight up (overhead glass cages & crimson gantry looming behind!)
      return {
        pos: [lerp(-1.12, -1.32, sp), lerp(0.98, 1.04, sp), lerp(0.55, 0.40, sp)],
        look: [-2.35, 1.28, -0.05],
        fov: lerp(41, 36, sp),
        roll: -0.014,
      };
    }

    case "s27": {
      // Iconic wide visual proof ("Das sind KÄFIGE!"): 7 seated passengers directly beneath hovering glass cylinders!
      return {
        pos: [lerp(-3.85, -1.95, sp), 1.88, lerp(-5.75, -5.45, sp)],
        look: [lerp(0.55, -0.25, sp), 2.55, lerp(1.45, 0.95, sp)],
        fov: 58,
        roll: 0.008,
      };
    }

    case "s28": {
      // Unobstructed crimson LED macro: 01:00 — LOCKDOWN
      return {
        pos: [lerp(-0.10, 0.08, sp), 5.48, lerp(3.92, 4.35, sp)],
        look: [0.0, 5.48, 8.15],
        fov: lerp(55, 49, sp),
        roll: 0.006,
      };
    }

    // ===================== ACT 4: CRISIS, DISBELIEF & SACRIFICE REVERSAL (s29–s38) =====================
    case "s29": {
      // Energetic low-angle push-in: Clara springs up shouting ("Steht auf! Es ist eine Falle!")
      return {
        pos: [lerp(-0.88, -1.18, sp), lerp(1.18, 1.24, sp), lerp(0.76, 0.52, sp)],
        look: [-2.32, 1.24, -0.05],
        fov: lerp(44, 38, sp),
        roll: -0.014,
      };
    }

    case "s30": {
      // Tight cynical close-up on seated Herr Brandt mocking Clara ("Billiger Trick!")
      const c1 = CHAIR_SPECS[0];
      const seatX = c1.x + Math.sin(c1.yaw) * 0.14;
      const seatZ = c1.z + Math.cos(c1.yaw) * 0.14;
      return {
        pos: [lerp(seatX + 1.48, seatX + 1.28, sp), 1.28, lerp(seatZ + 1.48, seatZ + 1.28, sp)],
        look: [seatX, 1.28, seatZ],
        fov: lerp(40, 36, sp),
        roll: 0.015,
      };
    }

    case "s31": {
      // Smooth center-out dolly sweep across Chairs 2..5: every seated stranger shakes head and clings tighter!
      return {
        pos: [lerp(-0.25, 0.65, sp), 1.40, lerp(-0.35, 0.45, sp)],
        look: [lerp(0.15, 2.85, sp), 1.15, lerp(-3.15, 2.05, sp)],
        fov: 48,
        roll: lerp(-0.010, 0.010, sp),
      };
    }

    case "s32": {
      // Quiet emotional medium two-shot: Herr Weber limps up beside Clara with his wooden cane
      return {
        pos: [lerp(-0.92, -1.16, sp), 1.32, lerp(1.52, 1.22, sp)],
        look: [-1.95, 1.22, -0.15],
        fov: lerp(46, 42, sp),
        roll: 0.0,
      };
    }

    case "s33": {
      // Intimate two-shot close-up: BOTH Clara (left) & Herr Weber ("Nimm ihn — ich bin alt.", right) cleanly framed!
      return {
        pos: [lerp(-1.72, -1.84, sp), 1.30, lerp(1.88, 1.62, sp)],
        look: [-1.96, 1.26, -0.12],
        fov: lerp(46, 42, sp),
        roll: 0.0,
      };
    }

    case "s34": {
      // Blazing crimson 00:10 countdown macro (cleanly in front of overhead glass ring!)
      return {
        pos: [0.0, 5.48, lerp(3.85, 4.35, rush)],
        look: [0.0, 5.48, 8.15],
        fov: lerp(54, 48, rush),
        roll: 0.008,
      };
    }

    case "s35": {
      // HEROIC REVERSAL! Dynamic tracking medium-wide: Clara pulls Weber AWAY from empty Chair 8 into center!
      return {
        pos: [lerp(-1.15, 0.45, sp), 1.48, lerp(2.85, 2.55, sp)],
        look: [lerp(-2.25, -0.85, sp), 1.18, lerp(-0.05, 0.12, sp)],
        fov: lerp(50, 52, sp),
        roll: -0.012,
      };
    }

    case "s36": {
      // Wide dramatic arena shot: 7 seated strangers staring in horror at Clara & Weber standing by empty Chair 8!
      return {
        pos: [lerp(-4.65, -3.55, sp), 2.75, lerp(-4.15, -3.45, sp)],
        look: [0.0, 1.15, 0.20],
        fov: 54,
        roll: 0.010,
      };
    }

    case "s37": {
      // Rapid 3-beat countdown montage ("5. 4. 3."): LED 00:05 -> Clara & Weber bracing -> overhead pistons unlocking!
      if (p < 0.34) {
        return {
          pos: [0.0, 5.48, lerp(3.95, 4.35, p / 0.34)],
          look: [0.0, 5.48, 8.15],
          fov: lerp(54, 48, p / 0.34),
          roll: -0.010,
        };
      }
      if (p < 0.68) {
        const subP = (p - 0.34) / 0.34;
        return {
          pos: [lerp(-0.04, -0.02, subP), 1.30, lerp(2.65, 2.38, subP)],
          look: [-0.04, 1.26, 0.20],
          fov: lerp(46, 42, subP),
          roll: 0.012,
        };
      }
      const subP = (p - 0.68) / 0.32;
      return {
        pos: [0.25, 1.45, -3.55],
        look: [lerp(-0.4, 0.4, subP), 5.05, 2.85],
        fov: lerp(58, 52, subP),
        roll: -0.016,
      };
    }

    case "s38": {
      // 1.3s dead-silence vacuum before cages slam: still two-shot on Clara & Weber eyes squeezed shut!
      return {
        pos: [-0.04, 1.28, 2.48],
        look: [-0.04, 1.26, 0.20],
        fov: 44,
        roll: 0.0,
      };
    }

    // ===================== ACT 5: CAGE TWIST, GOLDEN EXIT & EP-3 ARCHITECT LORE-BOMB (s39–s50) =====================
    case "s39": {
      // KRA-BUMM! All 8 heavy glass cylinders SLAM down simultaneously! Brief physical thump right at impact (p=0.35).
      const thumpEnv = p > 0.32 && p < 0.48 ? Math.sin(((p - 0.32) / 0.16) * Math.PI) : 0;
      const slamY = -thumpEnv * 0.09;
      return {
        pos: [lerp(-5.15, -4.05, sp), lerp(2.72, 2.25, sp) + slamY, lerp(-4.35, -3.55, sp)],
        look: [0.0, 1.52, 0.25],
        fov: lerp(56, 52, sp),
        roll: -0.012,
      };
    }

    case "s40": {
      // Tight dramatic close-up outside Chair 1's sealed glass cylinder: wrist clamps snap shut on panicked Brandt!
      const c1 = CHAIR_SPECS[0];
      const seatX = c1.x + Math.sin(c1.yaw) * 0.14;
      const seatZ = c1.z + Math.cos(c1.yaw) * 0.14;
      return {
        pos: [lerp(seatX + 1.92, seatX + 1.54, sp), lerp(1.24, 1.18, sp), lerp(seatZ + 1.92, seatZ + 1.54, sp)],
        look: [seatX, 1.16, seatZ],
        fov: lerp(46, 40, sp),
        roll: -0.014,
      };
    }

    case "s41": {
      // Smooth orbital medium sweep past sealed glass cages #2..#5: trapped passengers pounding on bulletproof glass!
      const ang = lerp(-0.45, 0.95, sp);
      return {
        pos: [Math.sin(ang) * 1.15, 1.36, Math.cos(ang) * 1.15],
        look: [Math.sin(ang) * 3.35, 1.24, Math.cos(ang) * 3.35],
        fov: 48,
        roll: lerp(-0.012, 0.012, sp),
      };
    }

    case "s42": {
      // Poetic contrast: Chair 8's glass cylinder sealed shut — completely EMPTY inside!
      const c8 = CHAIR_SPECS[7];
      return {
        pos: [lerp(-0.75, -1.32, sp), 1.26, lerp(0.58, 0.22, sp)],
        look: [c8.x, 1.16, c8.z],
        fov: lerp(46, 41, sp),
        roll: 0.0,
      };
    }

    case "s43": {
      // COLOR SHOCK! Warm golden daylight floods the arena cleanly PAST Chair 6 (z=4.35..5.15) as AUSGANG — FREI opens!
      return {
        pos: [0.0, lerp(1.70, 1.82, sp), lerp(4.35, 5.15, sp)],
        look: [0.0, 2.05, 8.45],
        fov: lerp(54, 48, sp),
        roll: 0.0,
      };
    }

    case "s44": {
      // Warm golden two-shot: Clara & Herr Weber blinking in tearful relief bathed in sunlit amber!
      return {
        pos: [lerp(-0.18, 0.14, sp), 1.32, lerp(3.45, 3.15, sp)],
        look: [0.0, 1.26, 1.35],
        fov: lerp(46, 42, sp),
        roll: 0.0,
      };
    }

    case "s45": {
      // Sweeping rear-oblique tracking shot following Clara & Weber walking cleanly around Chair 6 into golden AUSGANG!
      return {
        pos: [lerp(-1.95, -1.15, sp), 1.62, lerp(1.45, 4.15, sp)],
        look: [0.0, 1.62, lerp(5.2, 8.35, sp)],
        fov: lerp(52, 48, sp),
        roll: 0.0,
      };
    }

    case "s46": {
      // Set 3 Control Corridor (cold clinical cyan/slate): Clara & Weber walk in & FREEZE before director desk!
      return {
        pos: [lerp(29.25, 29.78, sp), 1.54, lerp(3.45, 1.35, sp)],
        look: [30.0, 1.24, -2.25],
        fov: lerp(48, 44, sp),
        roll: 0.0,
      };
    }

    case "s47": {
      // Tight stunned close-up on Clara looking down at the desk bathed in icy cyan monitor glow!
      return {
        pos: [lerp(30.02, 29.92, sp), 1.24, lerp(-2.12, -1.96, sp)],
        look: [29.68, 1.28, -0.95],
        fov: lerp(40, 35, sp),
        roll: -0.012,
      };
    }

    case "s48": {
      // Clean overhead oblique desk macro: thick red dossier PROJEKT AUFZUG 07 · ERBAUER!
      return {
        pos: [30.0, lerp(1.94, 1.66, sp), lerp(-1.70, -1.86, sp)],
        look: [30.0, 0.94, -2.14],
        fov: lerp(42, 36, sp),
        roll: 0.0,
      };
    }

    case "s49": {
      // THE JAW-DROP REVEAL! Open dossier right page: full Lukas yellow-hoodie polaroid + caption cleanly framed!
      return {
        pos: [lerp(30.18, 30.285, sp), lerp(2.12, 1.94, sp), lerp(-1.86, -2.02, sp)],
        look: [lerp(30.20, 30.285, sp), 0.94, lerp(-2.14, -2.18, sp)],
        fov: lerp(44, 38, sp),
        roll: 0.0,
      };
    }

    case "s50": {
      // Chilling slow final push-in framing BOTH Lukas's photo & 100% of "ER WEISS ES SELBST NICHT MEHR." with generous margins!
      return {
        pos: [30.285, lerp(2.04, 1.94, sp), lerp(-1.90, -1.78, sp)],
        look: [30.285, 0.94, lerp(-2.10, -1.96, sp)],
        fov: lerp(45, 42, sp),
        roll: 0.0,
      };
    }
  }
}

const Ep19Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot19(t);
  const p = shotProgress19(t, shot);
  const mats = useArenaMaterials();
  const screens = useMemo(() => createEp19Screens(), []);
  useEffect(() => () => screens.dispose(), [screens]);

  // Create live 2D Bézier cards for all 9 Ep-1 survivors (reusing exact Ep-18 cast configs!)
  const cards = useMemo(() => {
    const arr: LiveCharCard[] = ELEVATOR_STRANGERS.map((cfg) => createLiveCharCard(cfg));
    return arr;
  }, []);
  useEffect(() => () => cards.forEach((c) => c.dispose()), [cards]);

  const shadowMat = useMemo(() => {
    const tex = createContactShadowTexture();
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
  }, []);
  useEffect(
    () => () => {
      shadowMat.map?.dispose();
      shadowMat.dispose();
    },
    [shadowMat]
  );

  // Determine lighting / set state per shot
  const inCorridor =
    shot === "s46" || shot === "s47" || shot === "s48" || shot === "s49" || shot === "s50";
  const goldMode = shot === "s43" || shot === "s44" || shot === "s45";
  const alarmRed = !inCorridor && !goldMode && t >= B19.s05 - 0.01;
  const strobePulse = alarmRed ? 0.5 + 0.5 * Math.sin(t * (t >= B19.s28 ? 14.0 : 8.5)) : 0;

  // Elevator door animation: BLASTS OPEN in 1.0s during s01 (0.12 -> 1.08s), stays open in s02, closes cleanly after!
  const doorOpen =
    shot === "s01"
      ? CAM_CURVES.rushIn(clamp01((t - 0.12) / 0.96))
      : shot === "s02"
      ? 1.0
      : shot === "s03"
      ? 1.0 - clamp01(p * 1.4)
      : 0.0;

  // Golden exit vault opening (Act 5 s43..s45)
  const exitOpen =
    shot === "s43"
      ? CAM_CURVES.heavy(clamp01((p - 0.12) / 0.72))
      : shot === "s44" || shot === "s45"
      ? 1.0
      : 0.0;

  // Bulletproof glass cylinder drop (s25 arming twitch; s37 unlock drop to 0.14; Act 5 s39 slams down to 1.0!)
  const cylinderDrop =
    t < B19.s25
      ? 0.0
      : shot === "s25"
      ? clamp01((p - 0.35) / 0.25) * 0.075
      : shot === "s37" && p >= 0.68
      ? lerp(0.075, 0.15, clamp01((p - 0.68) / 0.32))
      : t < B19.s39
      ? t >= B19.s38
        ? 0.15
        : 0.075
      : shot === "s39"
      ? lerp(0.15, 1.0, CAM_CURVES.rushIn(clamp01(p / 0.36)))
      : 1.0;

  // Armrest steel clamp reveal (s20 animates rising smoothly out of padding; Act 5 s39+ snaps shut!)
  const clampClose =
    t >= B19.s39
      ? 1.0
      : shot === "s20"
      ? lerp(0.06, 0.44, CAM_CURVES.heavy(p))
      : t > B19.s20 && t < B19.s39
      ? 0.44
      : 0.0;

  // Occupied & locked flags for chairs 1..8
  const occupiedFlags = useMemo(() => {
    return CHAIR_SPECS.map((_, idx) => {
      if (idx === 7) return false; // Chair 8 stays EMPTY!
      if (idx === 0) return t >= B19.s11 + 0.45;
      return t >= B19.s12 + idx * 0.24;
    });
  }, [t]);

  const lockedFlags = useMemo(() => {
    return CHAIR_SPECS.map((_, idx) => t >= B19.s39 + 0.35 && (idx < 7 || t >= B19.s42));
  }, [t]);

  // Synchronously update dynamic diegetic screens every frame
  paintElevatorHeader19(screens.elevatorHeader.ctx, screens.elevatorHeader.tex, true);
  paintExitSign(screens.exitSign.ctx, screens.exitSign.tex, goldMode);

  // Compute main arena LED timer & mode
  let timerStr = "05:00";
  let headline = "9 GÄSTE · 8 STÜHLE";
  let subLine = "ETAGE -1 · PHASE 2";
  let ledMode: "white" | "alarm" | "lockdown" | "gold" = "white";

  if (goldMode) {
    ledMode = "gold";
    timerStr = "FREI";
    headline = "EXPERIMENT BESTANDEN";
    subLine = "AUSGANG GEÖFFNET · 2 ÜBERLEBENDE";
  } else if (alarmRed) {
    ledMode = t >= B19.s28 ? "lockdown" : "alarm";
    if (t < B19.s16) {
      timerStr = "05:00";
      subLine = "WER KEINEN STUHL HAT, BLEIBT HIER";
    } else if (t < B19.s28) {
      timerStr = "02:30";
      subLine = "1 PLATZ FREI · PLATZ 08";
    } else if (t < B19.s34) {
      timerStr = "01:00";
      subLine = "FIXIERUNG AKTIV · LOCKDOWN";
    } else if (t < B19.s37) {
      timerStr = "00:10";
      subLine = "HYDRAULIK-VERRIEGELUNG STARTET";
    } else if (t < B19.s38) {
      const cd = Math.max(1, 5 - Math.floor(p * 3.1));
      timerStr = `00:0${cd}`;
      subLine = "ABRIEGELUNG IN WENIGEN SEKUNDEN";
    } else {
      timerStr = "00:00";
      headline = "KÄFIGE VERRIEGELT";
      subLine = "7 / 9 FIXIERT · PLATZ 8 LEER";
    }
  }
  paintArenaMainLed(screens.arenaMainLed.ctx, screens.arenaMainLed.tex, {
    mode: ledMode,
    timerStr,
    headline,
    subLine,
    pulse: 0.7 + 0.3 * strobePulse,
  });

  for (let i = 0; i < 8; i++) {
    paintChairNumber(
      screens.chairNumbers[i].ctx,
      screens.chairNumbers[i].tex,
      i + 1,
      lockedFlags[i] ? "locked" : occupiedFlags[i] ? "occupied" : "free"
    );
  }

  // Apply Klaus mood & atmospheric fog synchronously
  const klausMood: KlausMood = inCorridor
    ? "cold_shock"
    : goldMode
    ? "day_yard"
    : alarmRed
    ? "pipe_dark"
    : "cold_shock";
  setKlausMood(klausMood);

  const fogColor = inCorridor
    ? "#0b1420"
    : goldMode
    ? "#362a16"
    : alarmRed
    ? "#22080c"
    : "#1a2636";
  const fogDensity = inCorridor ? 0.022 : goldMode ? 0.012 : alarmRed ? 0.024 : 0.016;
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);

  // Camera placement
  const camPose = getCamPose19(shot, p);
  applyCamPose(camera, camPose);
  const camPos3: [number, number, number] = [camPose.pos[0], camPose.pos[1], camPose.pos[2]];

  const yawToCam = (x: number, z: number) => Math.atan2(camPos3[0] - x, camPos3[2] - z);

  // Compute all 9 character transforms & live poses for the current frame
  const charStates = ELEVATOR_STRANGERS.map((_, idx) => {
    const scale = PERSON_SCALES[idx];
    let pos: [number, number, number] = [ARENA_ARRIVAL_POS[idx][0], 0, ARENA_ARRIVAL_POS[idx][1]];
    let facingYaw = 0; // +Z toward arena center
    let walkPhase = 0;
    let posture: DrawCharOpts["posture"] = "standing";
    let expr: DrawCharOpts["expr"] = "nervous";
    let armPose: DrawCharOpts["armPose"] = "idle";
    let visible = !inCorridor;
    let lookX = 0;
    let lookY = 0;

    if (shot === "s01") {
      // Inside AUFZUG 07: doors blast open and front passengers surge forward into blinding white light!
      const stepP = clamp01((t - 0.55) / 1.05);
      const from = CABIN_START_POS[idx];
      const to: [number, number] = [
        lerp(from[0], ARENA_ARRIVAL_POS[idx][0] * 0.55, 0.65),
        lerp(from[1], -7.35 + (idx < 3 ? 0.65 : -0.35), 0.72),
      ];
      // Hide characters directly behind camera in s01 so nobody clips the lens
      if (idx >= 5 && t < 0.7) visible = false;
      const w = walkAlong([from[0], 0, from[1]], [to[0], 0, to[1]], stepP, 0);
      pos = w.pos;
      facingYaw = w.yaw;
      walkPhase = w.walkPhase;
      expr = idx === 2 ? "angry_scowl" : "shock";
      armPose = idx === 0 ? "plead" : "idle";
    } else if (shot === "s02") {
      // Foot-locked walk out of AUFZUG 07 onto radial ETAGE -1 floor!
      const startPt: [number, number, number] = [
        lerp(CABIN_START_POS[idx][0], ARENA_ARRIVAL_POS[idx][0] * 0.55, 0.55),
        0,
        -7.85 - (idx > 3 ? 0.65 : 0),
      ];
      const endPt: [number, number, number] = [ARENA_ARRIVAL_POS[idx][0], 0, ARENA_ARRIVAL_POS[idx][1]];
      const stagger = clamp01((p - idx * 0.03) / 0.82);
      const w = walkAlong(startPt, endPt, stagger, 0);
      pos = w.pos;
      facingYaw = w.yaw;
      walkPhase = w.walkPhase;
      expr = idx === 0 || idx === 1 ? "nervous" : idx === 2 ? "suspicious" : "shock";
      armPose = "idle";
    } else if (shot === "s03" || shot === "s04" || shot === "s05" || shot === "s06" || shot === "s07" || shot === "s08" || shot === "s09") {
      pos = [ARENA_ARRIVAL_POS[idx][0], 0, ARENA_ARRIVAL_POS[idx][1]];
      facingYaw = Math.atan2(-pos[0], -pos[2]); // looking inward at the 8 chairs
      walkPhase = 0;

      if (shot === "s04") {
        // Clara & Herr Weber counting heads vs chairs
        expr = idx === 0 ? "nervous" : idx === 1 ? "suspicious" : "nervous";
        lookX = idx === 0 ? Math.sin(p * Math.PI * 2) * 0.7 : -0.35;
      } else if (alarmRed) {
        if (idx === 2) {
          // Herr Brandt turns predatory in s08
          expr = shot === "s08" ? (p > 0.35 ? "angry_scowl" : "suspicious") : "angry_scowl";
          lookX = shot === "s08" ? -0.45 : 0.0;
          armPose = shot === "s08" ? "hips" : "idle";
        } else if (idx === 0) {
          expr = shot === "s09" ? "shock" : "nervous";
          armPose = shot === "s09" ? "plead" : "idle";
          lookY = shot === "s05" ? 0.5 : 0.0;
        } else {
          expr = idx % 2 === 0 ? "shock" : "nervous";
          lookY = shot === "s05" ? 0.55 : 0.0;
        }
      }
    } else if (
      shot === "s10" ||
      shot === "s11" ||
      shot === "s12" ||
      shot === "s13" ||
      shot === "s14" ||
      shot === "s15" ||
      shot === "s16" ||
      shot === "s17" ||
      shot === "s18" ||
      shot === "s19"
    ) {
      // ===================== ACT 2: STAMPEDE & CHAIR 8 DILEMMA (s10–s19) =====================
      const cIdx = PERSON_CHAIR_IDX[idx];
      const seatPosFor = (ci: number): [number, number, number] => {
        const ch = CHAIR_SPECS[ci];
        return [ch.x + Math.sin(ch.yaw) * 0.14, 0.08, ch.z + Math.cos(ch.yaw) * 0.14];
      };
      const frontOfChair = (ci: number): [number, number, number] => {
        const ch = CHAIR_SPECS[ci];
        return [ch.x + Math.sin(ch.yaw) * 0.65, 0, ch.z + Math.cos(ch.yaw) * 0.65];
      };

      if (cIdx >= 0) {
        // The 7 chair-grabbers: Brandt (#0), Markus (#1), Hannah (#2), Jonas (#3), Sophie (#4), Tim (#5), Laura (#6)
        const ch = CHAIR_SPECS[cIdx];
        const startPt: [number, number, number] = [ARENA_ARRIVAL_POS[idx][0], 0, ARENA_ARRIVAL_POS[idx][1]];
        const approachPt = frontOfChair(cIdx);
        const seatedPt = seatPosFor(cIdx);

        if (shot === "s10") {
          // Chaos stampede! Brandt charges hard right toward Chair 1; others break into sprints!
          const prog = cIdx === 0 ? clamp01(p * 0.88) : clamp01((p - cIdx * 0.05) * 0.55);
          const w = walkAlong(startPt, approachPt, prog, ch.yaw);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = cIdx === 0 ? "furious_shout" : "angry_panic";
          armPose = cIdx === 0 ? "shove_both" : "idle";
        } else if (shot === "s11") {
          if (cIdx === 0) {
            // Brandt finishes sprint and drops into Chair 1 at p = 0.42!
            if (p < 0.42) {
              const w = walkAlong(
                [lerp(startPt[0], approachPt[0], 0.85), 0, lerp(startPt[2], approachPt[2], 0.85)],
                [ch.x + Math.sin(ch.yaw) * 0.25, 0, ch.z + Math.cos(ch.yaw) * 0.25],
                p / 0.42,
                ch.yaw
              );
              pos = w.pos;
              facingYaw = w.yaw;
              walkPhase = w.walkPhase;
              expr = "angry_scowl";
              armPose = "shove_both";
            } else {
              pos = seatedPt;
              facingYaw = ch.yaw;
              posture = "seated";
              expr = "sinister_grin";
              armPose = "hips";
            }
          } else {
            const prog = clamp01(0.45 + p * 0.40 - cIdx * 0.04);
            const w = walkAlong(startPt, approachPt, prog, ch.yaw);
            pos = w.pos;
            facingYaw = w.yaw;
            walkPhase = w.walkPhase;
            expr = "angry_panic";
          }
        } else if (shot === "s12") {
          if (cIdx === 0) {
            pos = seatedPt;
            facingYaw = ch.yaw;
            posture = "seated";
            expr = "sinister_grin";
            armPose = "hips";
          } else {
            // Staggered rapid lock-in onto Chairs 2..7!
            const sitAt = 0.14 + (cIdx - 1) * 0.13;
            if (p < sitAt) {
              const w = walkAlong(
                [lerp(startPt[0], approachPt[0], 0.62), 0, lerp(startPt[2], approachPt[2], 0.62)],
                approachPt,
                clamp01(p / Math.max(0.08, sitAt)),
                ch.yaw
              );
              pos = w.pos;
              facingYaw = w.yaw;
              walkPhase = w.walkPhase;
              expr = "angry_panic";
            } else {
              pos = seatedPt;
              facingYaw = ch.yaw;
              posture = "seated";
              expr = "relieved_squeeze";
              armPose = "hips";
            }
          }
        } else {
          // s13..s19: all 7 rivals seated in Chairs 1..7!
          pos = seatedPt;
          facingYaw = Math.atan2(-2.42 - pos[0], -0.08 - pos[2]); // glare toward Clara at Chair 8
          posture = "seated";
          const yelling = shot === "s17" || shot === "s18";
          if (yelling) {
            expr = "talking";
            armPose = cIdx === 0 || cIdx === 1 || cIdx === 6 ? "point" : "shove_both";
          } else {
            expr = cIdx === 0 ? "angry_scowl" : "nervous";
            armPose = cIdx === 0 ? "point" : "idle";
          }
        }
      } else if (idx === 0) {
        // CLARA (POV / "Du"): gets shoved aside in s10..s12, spots Chair 8 in s13..s14, SPRINTS to Chair 8 in s15!
        const c8 = CHAIR_SPECS[7];
        if (shot === "s10" || shot === "s11") {
          const w = walkAlong([-0.78, 0, -5.25], [-0.95, 0, -3.55], shot === "s10" ? p * 0.5 : 0.5 + p * 0.5, 0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "shock";
          armPose = "plead";
        } else if (shot === "s12") {
          const w = walkAlong([-0.95, 0, -3.55], [-1.15, 0, -1.65], p, 0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "nervous";
        } else if (shot === "s13" || shot === "s14") {
          pos = [-1.25, 0, -1.35];
          facingYaw = shot === "s14" ? Math.atan2(0.35 - pos[0], -1.95 - pos[2]) : Math.atan2(c8.x - pos[0], c8.z - pos[2]);
          expr = "nervous";
          lookX = shot === "s14" ? 0.45 : -0.35;
        } else if (shot === "s15") {
          // Foot-locked high-energy sprint right up to Chair 8!
          const w = walkAlong([-1.25, 0, -1.35], [-2.42, 0, -0.08], clamp01(p / 0.84), Math.atan2(c8.x + 2.42, c8.z + 0.08));
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = p < 0.84 ? "angry_panic" : "shock";
          armPose = p < 0.84 ? "idle" : "plead";
        } else {
          // s16..s19: standing right beside Chair 8!
          pos = [-2.42, 0, -0.08];
          facingYaw =
            shot === "s17"
              ? Math.atan2(-1.0 - pos[0], -2.2 - pos[2])
              : shot === "s19" && p < 0.45
              ? Math.atan2(-0.65 - pos[0], -1.25 - pos[2])
              : Math.atan2(c8.x - pos[0], c8.z - pos[2]);
          expr = shot === "s19" ? "nervous" : "shock";
          armPose = shot === "s19" && p > 0.52 ? "reach_down" : "idle";
          lookY = shot === "s19" && p > 0.52 ? -0.45 : 0.0;
        }
      } else if (idx === 1) {
        // HERR WEBER (elderly man with wooden cane): slower limping stride behind Clara!
        if (shot === "s10" || shot === "s11") {
          const w = walkAlong([0.72, 0, -5.35], [0.65, 0, -3.95], shot === "s10" ? p * 0.45 : 0.45 + p * 0.55, 0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "shock";
        } else if (shot === "s12" || shot === "s13") {
          const w = walkAlong([0.65, 0, -3.95], [0.42, 0, -2.25], shot === "s12" ? p * 0.6 : 0.6 + p * 0.4, -0.35);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "sad_plead";
        } else if (shot === "s14") {
          const w = walkAlong([0.42, 0, -2.25], [-0.15, 0, -1.78], p, -0.8);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "sad_plead";
        } else if (shot === "s15") {
          const w = walkAlong([-0.15, 0, -1.78], [-0.68, 0, -1.25], p, -1.0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "sad_plead";
        } else {
          pos = [-0.68, 0, -1.25];
          facingYaw = Math.atan2(-2.42 - pos[0], -0.08 - pos[2]);
          expr = "sad_plead";
        }
      }
    } else if (
      shot === "s20" ||
      shot === "s21" ||
      shot === "s22" ||
      shot === "s23" ||
      shot === "s24" ||
      shot === "s25" ||
      shot === "s26" ||
      shot === "s27" ||
      shot === "s28"
    ) {
      // ===================== ACT 3: MID-VIDEO ANOMALY — CLAMPS & GLASS CAGES (s20–s28) =====================
      const cIdx = PERSON_CHAIR_IDX[idx];
      const c8 = CHAIR_SPECS[7];
      if (cIdx >= 0) {
        const ch = CHAIR_SPECS[cIdx];
        pos = [ch.x + Math.sin(ch.yaw) * 0.14, 0.08, ch.z + Math.cos(ch.yaw) * 0.14];
        facingYaw = Math.atan2(-2.35 - pos[0], -0.05 - pos[2]);
        posture = "seated";
        expr = cIdx === 0 ? "angry_scowl" : "nervous";
        armPose = cIdx === 0 ? "hips" : "idle";
      } else if (idx === 0) {
        // CLARA: hidden cleanly in pure mechanical macros s20 & s23; kneeling in s22; horror upward gaze in s26!
        if (shot === "s20" || shot === "s23") {
          visible = false;
        } else if (shot === "s22") {
          pos = [-2.22, 0, 0.48];
          facingYaw = Math.atan2(c8.x - pos[0], c8.z - pos[2]);
          posture = "kneeling";
          expr = "shock";
          armPose = "reach_down";
          lookY = -0.35;
        } else {
          pos = [-2.35, 0, -0.05];
          facingYaw =
            shot === "s21" || shot === "s26"
              ? Math.atan2(camPos3[0] - pos[0], camPos3[2] - pos[2])
              : Math.atan2(c8.x - pos[0], c8.z - pos[2]);
          expr = "shock";
          armPose = shot === "s21" || shot === "s26" ? "plead" : "idle";
          lookY = shot === "s26" || shot === "s27" ? 0.65 : shot === "s21" ? -0.30 : 0.25;
        }
      } else if (idx === 1) {
        // HERR WEBER watching anxiously from midground with wooden cane
        pos = [-0.68, 0, -1.25];
        facingYaw = Math.atan2(-2.35 - pos[0], -0.05 - pos[2]);
        expr = "nervous";
        lookY = shot === "s27" ? 0.45 : 0.0;
      }
    } else if (
      shot === "s29" ||
      shot === "s30" ||
      shot === "s31" ||
      shot === "s32" ||
      shot === "s33" ||
      shot === "s34" ||
      shot === "s35" ||
      shot === "s36" ||
      shot === "s37" ||
      shot === "s38"
    ) {
      // ===================== ACT 4: CRISIS, DISBELIEF & SACRIFICE REVERSAL (s29–s38) =====================
      const cIdx = PERSON_CHAIR_IDX[idx];
      if (cIdx >= 0) {
        const ch = CHAIR_SPECS[cIdx];
        pos = [ch.x + Math.sin(ch.yaw) * 0.14, 0.08, ch.z + Math.cos(ch.yaw) * 0.14];
        facingYaw = Math.atan2(-0.5 - pos[0], 0.15 - pos[2]);
        posture = "seated";
        if (shot === "s30" && cIdx === 0) {
          expr = "talking";
          armPose = "point";
        } else if (shot === "s36" || shot === "s37" || shot === "s38") {
          expr = "shock";
          armPose = cIdx % 2 === 0 ? "plead" : "idle";
        } else {
          expr = cIdx === 0 ? "sinister_grin" : "angry_scowl";
          armPose = cIdx === 0 ? "hips" : "idle";
        }
      } else if (idx === 0) {
        // CLARA: warns ring (s29), listens to Weber (s32..s33), PULLS Weber AWAY from Chair 8 (s35), braces in center (s36..s38)!
        if (shot === "s29" || shot === "s30" || shot === "s31") {
          pos = [-2.32, 0, -0.05];
          facingYaw = Math.PI / 2;
          expr = shot === "s29" ? "talking" : "shock";
          armPose = shot === "s29" ? "shove_both" : "plead";
        } else if (shot === "s32" || shot === "s33" || shot === "s34") {
          pos = [-2.35, 0, 0.08];
          facingYaw = Math.atan2(-1.58 - pos[0], -0.32 - pos[2]);
          expr = shot === "s33" ? "sad_plead" : "nervous";
          armPose = "idle";
        } else if (shot === "s35") {
          // Foot-locked brisk retreat pulling Weber AWAY from Chair 8 into center!
          const moveP = clamp01((p - 0.14) / 0.78);
          const w = walkAlong([-2.22, 0, 0.08], [-0.42, 0, 0.35], moveP, Math.PI / 2);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "angry_panic";
          armPose = p < 0.78 ? "yank_back" : "plead";
        } else {
          // s36..s38: braced in center alongside Weber!
          pos = [-0.42, 0, 0.35];
          facingYaw = 0;
          expr = shot === "s38" ? "eyes_closed" : "shock";
          armPose = "plead";
        }
      } else if (idx === 1) {
        // HERR WEBER: limps up beside Clara (s32), offers Chair 8 (s33), pulled away to safety (s35..s38)!
        if (shot === "s29" || shot === "s30" || shot === "s31") {
          pos = [-0.68, 0, -1.25];
          facingYaw = Math.atan2(-2.32 - pos[0], -0.05 - pos[2]);
          expr = "nervous";
        } else if (shot === "s32") {
          const w = walkAlong([-0.68, 0, -1.25], [-1.58, 0, -0.32], clamp01(p / 0.85), Math.atan2(-2.35 + 1.58, 0.08 + 0.32));
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = p > 0.72 ? "talking" : "sad_plead";
          armPose = p > 0.72 ? "point" : "idle";
        } else if (shot === "s33" || shot === "s34") {
          pos = [-1.58, 0, -0.32];
          facingYaw = Math.atan2(-2.35 - pos[0], 0.08 - pos[2]);
          expr = shot === "s33" ? "talking" : "sad_plead";
          armPose = shot === "s33" ? "point" : "idle";
        } else if (shot === "s35") {
          const moveP = clamp01((p - 0.16) / 0.76);
          const w = walkAlong([-1.58, 0, -0.32], [0.35, 0, 0.05], moveP, Math.PI / 2);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "shock";
          armPose = "plead";
        } else {
          pos = [0.35, 0, 0.05];
          facingYaw = 0;
          expr = shot === "s38" ? "eyes_closed" : "shock";
          armPose = "plead";
        }
      }
    } else if (inCorridor) {
      // Set 3 Control Corridor (s46..s50): Clara & Weber walk in & freeze; hide cleanly in s48..s50 desk macros!
      visible = (idx === 0 || idx === 1) && (shot === "s46" || shot === "s47");
      if (idx === 0) {
        if (shot === "s46") {
          const w = walkAlong([29.55, 0, 0.95], [29.68, 0, -0.95], clamp01(p / 0.65), Math.PI);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = p > 0.65 ? "shock" : "nervous";
          lookY = p > 0.65 ? -0.40 : 0.0;
        } else {
          pos = [29.68, 0, -0.95];
          facingYaw = Math.PI;
          expr = "shock";
          lookY = -0.45;
          armPose = "plead";
        }
      } else if (idx === 1) {
        if (shot === "s46") {
          const w = walkAlong([30.52, 0, 1.25], [30.55, 0, -0.65], clamp01(p / 0.72), Math.PI);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = p > 0.72 ? "shock" : "nervous";
        } else {
          pos = [30.55, 0, -0.65];
          facingYaw = Math.PI;
          expr = "shock";
        }
      }
    } else {
      // ===================== ACT 5 ARENA SHOTS (s39–s45): CAGE SLAM & GOLDEN EXIT! =====================
      const cIdx = PERSON_CHAIR_IDX[idx];
      if (cIdx >= 0) {
        const ch = CHAIR_SPECS[cIdx];
        pos = [ch.x + Math.sin(ch.yaw) * 0.14, 0.08, ch.z + Math.cos(ch.yaw) * 0.14];
        facingYaw = ch.yaw;
        posture = "seated";
        // Trapped inside sealed bulletproof glass cylinders pounding helplessly!
        const poundBeat = Math.sin(t * 11.5 + idx * 1.7) > 0;
        expr = cIdx === 0 || poundBeat ? "furious_shout" : "angry_panic";
        armPose = shot === "s40" && cIdx === 0 ? "grabbed" : poundBeat ? "shove_both" : "plead";
      } else if (idx === 0) {
        // CLARA: safe in center during cage slam (s39..s42), warm relief in s43..s44, walking out into gold in s45!
        if (shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42") {
          pos = [-0.42, 0, 0.35];
          facingYaw = Math.atan2(-2.37 - pos[0], -2.37 - pos[2]);
          expr = "shock";
          armPose = "plead";
        } else if (shot === "s43" || shot === "s44") {
          pos = [-0.52, 0, 1.35];
          facingYaw = 0; // facing +Z toward golden AUSGANG — FREI!
          expr = shot === "s44" ? "happy_relief" : "amazed_smile";
          armPose = "idle";
        } else {
          // s45: walking cleanly around Chair 6's sealed cylinder into the golden exit!
          const w = walkAlong([-1.25, 0, 2.85], [-0.52, 0, 6.85], p, 0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "happy_relief";
          armPose = "idle";
        }
      } else if (idx === 1) {
        // HERR WEBER: safe in center, warm relief in gold, walking side-by-side out with his wooden cane!
        if (shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42") {
          pos = [0.35, 0, 0.05];
          facingYaw = Math.atan2(-2.37 - pos[0], -2.37 - pos[2]);
          expr = "shock";
          armPose = "plead";
        } else if (shot === "s43" || shot === "s44") {
          pos = [0.52, 0, 1.30];
          facingYaw = 0;
          expr = "happy_relief";
          armPose = "idle";
        } else {
          const w = walkAlong([1.25, 0, 2.75], [0.52, 0, 6.65], p, 0);
          pos = w.pos;
          facingYaw = w.yaw;
          walkPhase = w.walkPhase;
          expr = "happy_relief";
          armPose = "idle";
        }
      }
    }

    // Apply grounded expressive acting beats via composeCharMotion
    const shotLocalT = t - B19[shot];
    const baseIdle = idlePersonality(t, alarmRed ? "nervous" : "calm", 190 + idx * 17);
    const layers: CharMotionLayer[] = [baseIdle];
    if (shot === "s04" && idx === 0) layers.push(beatDoubleTake(shotLocalT - 0.15, 1, 1.25));
    if (shot === "s09" && idx === 0) layers.push(beatStartle(shotLocalT - 0.08, 0.75, 1.0));
    if (shot === "s08" && idx === 2) layers.push(beatDoubleBlink(shotLocalT - 0.45));
    if (shot === "s07" && idx % 3 === 1) layers.push(beatHeadShake(shotLocalT - 0.25, 0.85, 0.8));
    if (shot === "s19" && idx === 0) layers.push(beatDoubleTake(shotLocalT - 0.10, -1, 1.15));
    if ((shot === "s21" || shot === "s26") && idx === 0) layers.push(beatStartle(shotLocalT - 0.06, 0.85, 1.0));
    if (shot === "s31" && idx >= 3) layers.push(beatHeadShake(shotLocalT - 0.15, 0.9, 0.9));
    if (shot === "s35" && idx === 1) layers.push(beatStartle(shotLocalT - 0.10, 0.65, 0.9));
    if (shot === "s46" && idx === 0) layers.push(beatStartle(shotLocalT - 1.95, 0.75, 1.0));
    if (shot === "s47" && idx === 0) layers.push(beatStartle(shotLocalT - 0.08, 0.85, 0.9));

    const viewInfo = autoViewFromCamera(pos, facingYaw, camPos3);
    // Rhythmic mouth animation whenever a character is speaking/yelling (`expr === "talking"`)
    const mouthOpen =
      expr === "talking"
        ? 0.22 + 0.58 * Math.abs(Math.sin(t * 15.5 + idx * 1.9)) * (0.65 + 0.35 * Math.sin(t * 6.3 + idx))
        : undefined;
    const baseOpts: DrawCharOpts = {
      expr,
      mouthOpen,
      armPose,
      posture,
      view: viewInfo.view,
      facing: viewInfo.facing,
      cameraYaw: viewInfo.cameraYaw,
      cameraPitch: viewInfo.cameraPitch,
      walkPhase,
      lookX,
      lookY,
      liveTime: t,
      liveSeed: 190 + idx * 13,
    };

    cards[idx].update(composeCharMotion(baseOpts, ...layers));

    return { pos, scale, visible, posture };
  });

  // Deterministic floating dust geometry
  const dustGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(DUST_COUNT * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return geo;
  }, []);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  const dAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < DUST_COUNT; i++) {
    const s = DUST_SEEDS[i];
    const ox = inCorridor ? 30 : 0;
    dAttr.setXYZ(
      i,
      ox + s.x + Math.sin(t * s.sp + s.ph) * 0.25,
      s.y + Math.cos(t * s.sp * 0.8 + s.ph) * 0.18,
      s.z + Math.sin(t * s.sp * 0.6 + s.ph * 1.4) * 0.25
    );
  }
  dAttr.needsUpdate = true;

  // GPU-Safe Lighting: strictly ONE 2048x2048 directionalLight (castShadow) + hemisphereLight + non-shadow bounce pointLights!
  const keyColor = inCorridor
    ? "#a5d8ff"
    : goldMode
    ? "#ffe2a8"
    : alarmRed
    ? "#ff7a7a"
    : "#e8f3ff";
  const keyInt = inCorridor ? 1.65 : goldMode ? 2.45 : alarmRed ? 2.35 : 2.35;
  const hemiSky = inCorridor ? "#5ea8e8" : goldMode ? "#ffd98c" : alarmRed ? "#b83b4a" : "#a8d2ff";
  const hemiGnd = inCorridor ? "#1c2a3a" : goldMode ? "#8a5a26" : alarmRed ? "#521c26" : "#445368";

  return (
    <>
      <hemisphereLight args={[hemiSky, hemiGnd, goldMode ? 1.05 : alarmRed ? 0.96 : 0.98]} />
      <directionalLight
        position={[inCorridor ? 33 : 6.5, 11.5, inCorridor ? 2.5 : -4.5]}
        intensity={keyInt}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={28}
      />

      {/* Non-shadow fake-GI bounce lights (decay = 2, NEVER castShadow on pointLights!) */}
      {!inCorridor && (
        <>
          {/* Center chair-ring overhead fill */}
          <pointLight
            position={[0, 4.8, 0]}
            intensity={goldMode ? 18 : alarmRed ? 20 + strobePulse * 12 : 20}
            distance={18}
            decay={2}
            color={goldMode ? "#ffd278" : alarmRed ? "#ff4a4a" : "#d9f0ff"}
          />
          {/* Elevator doorway & arrival-row fill so all 9 faces pop clearly in crimson alarm! */}
          <pointLight
            position={[0, 2.6, -4.2]}
            intensity={alarmRed ? 18 : 16}
            distance={12}
            decay={2}
            color={shot === "s01" ? "#ff5252" : alarmRed ? "#ff9898" : "#d4ecff"}
          />
          {/* Golden exit vestibule warm spill */}
          <pointLight
            position={[0, 2.6, 8.2]}
            intensity={goldMode ? 32 : 8}
            distance={14}
            decay={2}
            color={goldMode ? "#ffbe44" : alarmRed ? "#ff3333" : "#7cc7ff"}
          />
        </>
      )}
      {inCorridor && (
        <>
          <pointLight position={[30, 2.6, -2.0]} intensity={12} distance={10} decay={2} color="#8fd3ff" />
          <pointLight position={[30, 2.8, -5.8]} intensity={10} distance={10} decay={2} color="#38bdf8" />
        </>
      )}

      {/* Sets 1 & 2: Seamless AUFZUG 07 Portal + Circular ETAGE -1 Arena */}
      {!inCorridor && (
        <EtageMinusOneArena
          mats={mats}
          screens={screens}
          doorOpen={doorOpen}
          exitOpen={exitOpen}
          cylinderDrop={cylinderDrop}
          clampClose={clampClose}
          alarmRed={alarmRed}
          goldMode={goldMode}
          occupiedFlags={occupiedFlags}
          lockedFlags={lockedFlags}
          strobePulse={strobePulse}
        />
      )}

      {/* Set 3: Deserted Observation Control Corridor */}
      {inCorridor && (
        <ControlCorridorSet
          mats={mats}
          screens={screens}
          dossierOpenAmt={shot === "s49" || shot === "s50" ? 1 : 0}
        />
      )}

      {/* Floating atmospheric dust motes */}
      <points geometry={dustGeo} layers={NOINK}>
        <pointsMaterial
          color={goldMode ? "#ffe7a8" : alarmRed ? "#ff8888" : "#c8e8ff"}
          size={0.034}
          transparent
          opacity={0.40}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* All 9 Ep-1 Survivors (2D Bézier cards, castShadow OFF + soft radial contact shadow blobs!) */}
      {charStates.map((st, idx) => {
        if (!st.visible) return null;
        const w = 1.15 * st.scale;
        const h = 1.92 * st.scale;
        return (
          <group key={idx} position={st.pos}>
            <mesh
              position={[0, h * 0.48, 0]}
              rotation={[0, yawToCam(st.pos[0], st.pos[2]), 0]}
              material={cards[idx].mat}
              layers={NOINK}
            >
              <planeGeometry args={[w, h]} />
            </mesh>
            {st.posture === "standing" && (
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
                <planeGeometry args={[0.98 * st.scale, 0.62 * st.scale]} />
              </mesh>
            )}
            {/* Herr Weber's signature wooden cane */}
            {idx === 1 && st.posture === "standing" && <WoodenCane3D pos={[0.38, 0, 0.08]} />}
          </group>
        );
      })}

      {/* Klaus ACESFilmic + Bloom + SMAA + Deterministic Film Grain */}
      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={alarmRed ? 0.46 : goldMode ? 0.50 : 0.36}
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

export const Ep19EtageMinusEins: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot19(t);
  const p = shotProgress19(t, shot);
  const subTop = isSubTop19(shot);

  // Subtle mobile hook punch during 0–2.8s
  const hookPop = 1 - clamp01((t - 2.6) / 0.45);
  const filter = `contrast(${(1.04 + 0.06 * hookPop).toFixed(3)}) saturate(${(1.08 + 0.08 * hookPop).toFixed(3)}) brightness(${(1.03 + 0.03 * hookPop).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0c1420" }}>
      <Audio src={staticFile("episodes/ep19-etage-minus-eins/mix.wav")} />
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
          <Ep19Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Act 1 s01 Blinding White Flash right as AUFZUG 07 doors burst open! */}
      {shot === "s01" && p >= 0.20 && p <= 0.48 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: "#eef8ff",
            opacity: Math.sin(((p - 0.20) / 0.28) * Math.PI) * 0.42,
          }}
        />
      )}

      {/* Act 4 s38 Dead-Silence Impact Flash before glass cages slam */}
      {shot === "s38" && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: p < 0.55 ? "#08060a" : "#fff5f5",
            opacity: p < 0.55 ? clamp01(p / 0.30) * 0.88 : clamp01((p - 0.55) / 0.38),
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
