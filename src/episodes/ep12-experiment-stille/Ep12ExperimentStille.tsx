import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import { createFullChar3D, type FullChar3DRig } from "../../engine/fullChar3d";
import type { ArmPose, DrawCharOpts, ModernExpr } from "../../engine/modernChar";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import { applyCamPose, handheld, type CamPose } from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatHeadShake,
  beatLeanIn,
  beatNod,
  beatSigh,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep12-experiment-stille/voice/words.json";
import {
  BUSINESSMAN_9_CFG,
  CRYING_WOMAN_CFG,
  EXHAUSTED_78_CFG,
  FIGHTER_4_CFG,
  LUKAS_101_CFG,
  makeArenaContestant,
  WATCHER_31_CFG,
} from "./cast";
import {
  activeShot12,
  B12,
  drawArenaRibbon,
  drawMacroPaper,
  drawMegaWall,
  drawPhoneScreen,
  drawRuleBoard,
  makeScreenTex,
  rangeProgress,
  S12,
  type MegaWallMode,
  type ShotKey12,
} from "./screens";
import {
  ARENA_SEATS,
  ArenaChair3D,
  SeatedLegs3D,
  SilenceWorld,
  useArenaChairMaterials,
  type ArenaChairMatSet,
} from "./SilenceWorld";
import { Ep12HudOverlays } from "./HudOverlays";

export const EP12_FRAMES = B12.total_frames;
const WORDS = wordsData as WordTiming[];

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));
const smoothstep = (p: number) => {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
};

/**
 * Hybrid 3D-Body + 2D-Head Seated Contestant inside a sculpted 3D Arena Chair:
 *  - Upper Body (`createFullChar3D`: flat-2D-look 3D torso/collar/hood/badge + 3D tapered arms
 *    & sculpted hands resting neatly inside the chair armrests + exact 2D Bézier head & emotions)
 *    sits physically inside `ArenaChair3D`, flush on the `y = 0.345` cushion & gently reclined!
 *  - Lower Body (`SeatedLegs3D`): slim matte-black seated thighs, knees & feet resting on the seat!
 */
const SeatedArenaChar: React.FC<{
  position: [number, number, number];
  yaw: number;
  chairYaw?: number;
  rig: FullChar3DRig;
  chairMats: ArenaChairMatSet;
  shadowTex: THREE.Texture;
  theme?: "arena_blue" | "spotlight_white";
  micsRed?: boolean;
  scaleX?: number;
  children?: React.ReactNode;
}> = ({
  position,
  yaw,
  chairYaw,
  rig,
  chairMats,
  shadowTex,
  theme = "arena_blue",
  micsRed = false,
  scaleX = 1.0,
  children,
}) => {
  const seatYaw = chairYaw ?? yaw;
  return (
    <group position={position}>
      {/* Full-depth sculpted 3D chair (bolted to floor at seatYaw) */}
      <group rotation={[0, seatYaw, 0]}>
        <ArenaChair3D mats={chairMats} theme={theme} micsRed={micsRed} />
        {/* Soft contact shadow on top of lower 3D seat cushion under thighs/hips */}
        <mesh position={[0, 0.348, 0.06]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <planeGeometry args={[0.72, 0.40]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.46} depthWrite={false} />
        </mesh>
        {/* Floor contact shadow under slim 3D feet */}
        <mesh position={[0, 0.012, 0.27]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <planeGeometry args={[0.72, 0.38]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.60} depthWrite={false} />
        </mesh>
        {/* Slim stylized black seated legs resting on top of the 3D seat cushion */}
        <SeatedLegs3D mats={chairMats} scaleX={scaleX} />
      </group>

      {/* 3D Flat-2D-Look Torso + 3D Arms/Hands + 2D Head seated flush inside 3D chair! */}
      <group rotation={[0, yaw, 0]}>
        <group
          position={[0, -0.018, 0.015]}
          rotation={[-0.075, 0, 0]}
          scale={[scaleX * 1.04, 1.04, 1.04]}
        >
          <primitive object={rig.root} />
        </group>

        {children}
      </group>
    </group>
  );
};

function withHandheld(pose: CamPose, t: number, amp = 0.016, freqScale = 1.4): CamPose {
  const [dx, dy, dz] = handheld(t, amp, freqScale);
  return {
    ...pose,
    pos: [pose.pos[0] + dx, pose.pos[1] + dy, pose.pos[2] + dz],
  };
}

/**
 * Computes exact 3D camera pose for every single one of the 46 sub-shots (37 reference shots)
 * of ep12-experiment-stille ("Experiment Stille"), matched 1:1 to P_fRjfJi3aY!
 */
function getCamPose12(shot: ShotKey12, p: number, t: number): CamPose {
  switch (shot) {
    // ================= ACT 1 — DIE HALLE & DIE TÖDLICHE REGEL =================
    case "s01a_doors_slam": {
      // Diagonal angle matching ref 00s->01s: half-closed bright doorway slams smoothly into royal-blue doors!
      const slamShake = p > 0.72 && p < 0.94 ? Math.sin(t * 72) * 0.045 * (1 - (p - 0.72) / 0.22) : 0;
      return {
        pos: [lerp(2.25, 1.55, smoothstep(p)) + slamShake, 2.38 + slamShake * 0.5, lerp(5.95, 6.25, smoothstep(p))],
        look: [lerp(-0.15, 0.0, smoothstep(p)), 2.35, 9.4],
        fov: 46,
      };
    }
    case "s01b_arena_crane": {
      // ONE CONTINUOUS SILKY CRANE-UP MATCHING ORIG 1.5s -> 2.0s EXACTLY!
      // Starts pulled back cleanly behind 4-5 foreground heads (NO giant single head!) looking across
      // 8-wide packed stadium tiers + dark vertical hall + TEILNEHMER: 101 -> cranes UP revealing
      // compact glowing white ring + B/C/D floor letters + 2 full foreground rows!
      const ease = smoothstep(p);
      return {
        pos: [0.0, lerp(2.55, 6.25, ease), lerp(8.55, 8.75, ease)],
        look: [0.0, lerp(1.62, 1.32, ease), lerp(-2.6, -1.25, ease)],
        fov: lerp(47, 51, ease),
      };
    }
    case "s02a_prize_roll":
      return {
        pos: [0, 3.62, lerp(2.55, 2.15, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 44,
      };
    case "s02b_one_rule":
      return {
        pos: [0, 3.62, lerp(2.45, 2.05, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 44,
      };
    case "s03_raus_stamp": {
      const punch = p > 0.34 && p < 0.56 ? Math.sin(t * 90) * 0.06 * (1 - (p - 0.34) / 0.22) : 0;
      return {
        pos: [punch, 3.62 + punch * 0.5, p > 0.34 ? 1.95 : 2.35],
        look: [0, 3.62, -7.6],
        fov: p > 0.34 ? 42 : 44,
      };
    }
    case "s04a_crowd_mics":
      return withHandheld(
        {
          pos: [0, 2.28, lerp(-0.15, 0.15, p)],
          look: [0, 1.88, 4.5],
          fov: 44,
        },
        t,
        0.012
      );
    case "s04b_mic_macro":
      return {
        pos: [0, 2.58, lerp(-0.35, 0.15, smoothstep(p))],
        look: [0, 2.66, 1.85],
        fov: 38,
      };
    case "s04c_spotlight_one":
      return {
        pos: [lerp(0.42, 0.22, p), 2.85, lerp(4.1, 3.65, smoothstep(p))],
        look: [-0.08, 1.05, -2.1],
        fov: 44,
      };
    case "s04d_clock_24h":
      return {
        pos: [0, 3.62, lerp(2.55, 2.15, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 44,
      };
    case "s05_burn_500k":
      return {
        pos: [0, 3.62, lerp(2.40, 2.05, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 43,
      };

    // ================= ACT 2 — DER PSYCHOKRIEG =================
    case "s06a_psych_pan":
      return {
        pos: [lerp(-1.95, 1.45, smoothstep(p)), 1.38, 1.45],
        look: [lerp(-1.85, 1.55, smoothstep(p)), 1.24, 4.5],
        fov: 39,
      };
    case "s06b_fighter_loom":
      return withHandheld(
        {
          pos: [1.55, lerp(1.24, 1.42, smoothstep(p)), lerp(2.05, 2.55, smoothstep(p))],
          look: [1.55, 1.36, 4.15],
          fov: 35,
        },
        t,
        0.018
      );
    case "s07_no_flinch":
      // Tight reverse OTS past Fighter #4's dark hood (far-right edge) onto large deadpan opposing row!
      return {
        pos: [1.18, 1.32, 4.78],
        look: [0.15, 1.12, -4.15],
        fov: 25,
      };
    case "s08_crying_woman":
      return withHandheld(
        {
          pos: [-1.55, 1.34, lerp(2.42, 2.68, smoothstep(p))],
          look: [-1.55, 1.26, 4.5],
          fov: 34,
        },
        t,
        0.012
      );
    case "s09_turn_away":
      // Tight reverse OTS past Crying Woman #27's blonde hair (left edge) onto large unanimous turning row!
      return {
        pos: [-1.22, 1.30, 4.88],
        look: [-0.25, 1.10, -4.15],
        fov: 25,
      };
    case "s10_businessman_phone":
      return {
        pos: [lerp(0.05, 0.34, smoothstep(p)), 1.36, 2.18],
        look: [0.22, 1.24, 4.5],
        fov: 36,
      };
    case "s11_phone_bribe":
      return {
        pos: [0.22, 1.32, lerp(2.26, 2.42, smoothstep(p))],
        look: [0.22, 1.28, 4.08],
        fov: 38,
      };
    case "s12_no_bite":
      // Tight reverse OTS past Businessman #9's shoulder (right edge) onto large stern bearded rival #35!
      return {
        pos: [-0.02, 1.30, 4.88],
        look: [0.20, 1.10, -4.15],
        fov: 24,
      };

    // ================= ACT 3 — 18 STUNDEN SPÄTER & LUKAS =================
    case "s13_18h_timelapse":
      return {
        pos: [lerp(-0.9, 0.9, p), 6.8, lerp(6.4, 5.9, p)],
        look: [0, 0.35, -0.5],
        fov: 54,
      };
    case "s14_31_left":
      return {
        pos: [0.25, 3.55, lerp(2.65, 2.20, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 43,
      };
    case "s15_exhausted_wait":
      return {
        pos: [lerp(-2.35, -1.55, smoothstep(p)), 1.32, 2.05],
        look: [-1.62, 1.18, 4.5],
        fov: 37,
      };
    case "s16_lukas_corner":
      return {
        pos: [lerp(-3.55, -4.15, smoothstep(p)), 1.26, 1.8],
        look: [-6.1, 1.04, 1.8],
        fov: 38,
      };
    case "s17_lukas_reads_rules":
      return {
        pos: [-4.55, 1.48, 1.02],
        look: [-8.6, 2.22, 1.8],
        fov: 46,
      };
    case "s18_lukas_detail":
      return {
        pos: [lerp(-7.82, -7.58, smoothstep(p)), 1.34, 1.8],
        look: [-6.1, 1.30, 1.8],
        fov: 34,
      };
    case "s19_rule_whip":
      return {
        pos: [lerp(-3.30, -3.55, smoothstep(p)), 2.60, 1.8],
        look: [-8.6, 2.60, 1.8],
        fov: lerp(44.5, 43.0, smoothstep(p)),
      };
    case "s20_rule_yellow":
      return {
        pos: [lerp(-3.55, -3.70, smoothstep(p)), 2.62, 1.8],
        look: [-8.6, 2.62, 1.8],
        fov: lerp(43.0, 42.0, smoothstep(p)),
      };
    case "s21_rule_red":
      return {
        pos: [lerp(-3.70, -3.85, smoothstep(p)), 2.62, 1.8],
        look: [-8.6, 2.62, 1.8],
        fov: lerp(42.0, 41.2, smoothstep(p)),
      };

    // ================= ACT 4 — DIE ERKENNTNIS & DER GANG INS ZENTRUM =================
    case "s22_lukas_back_turn":
      return {
        pos: [-4.25, 1.24, 1.8],
        look: [-6.1, 1.18, 1.8],
        fov: 38,
      };
    case "s23_lukas_smirk":
      return {
        pos: [lerp(-4.35, -4.55, smoothstep(p)), 1.24, 1.8],
        look: [-6.1, 1.14, 1.8],
        fov: 35,
      };
    case "s24_lukas_ots_hall":
      return {
        pos: [lerp(-7.55, -7.25, smoothstep(p)), 1.34, 1.76],
        look: [1.5, 1.12, 3.55],
        fov: 44,
      };
    case "s25a_clock_10m":
      return {
        pos: [0, 3.62, lerp(2.80, 2.40, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 45,
      };
    case "s25b_lukas_stands":
      return {
        pos: [-3.95, lerp(1.24, 1.46, smoothstep(p)), 1.8],
        look: [-5.85, lerp(1.10, 1.32, smoothstep(p)), 1.8],
        fov: 38,
      };
    case "s26_walk_aisle":
      return {
        pos: [lerp(-3.55, -2.25, smoothstep(p)), 1.52, 5.15],
        look: [lerp(-4.15, -2.55, smoothstep(p)), 0.98, 1.65],
        fov: 46,
      };
    case "s27_top_circle_3m":
      return {
        pos: [0.35, 7.1, 4.6],
        look: [0, 0.35, 0],
        fov: 46,
      };
    case "s28_pull_paper":
      return {
        pos: [0, 1.24, lerp(-2.75, -2.48, smoothstep(p))],
        look: [0, 1.14, 0],
        fov: 38,
      };
    case "s29_macro_write":
      return {
        pos: [0, 2.25, -4.65],
        look: [0, 2.25, -5.8],
        fov: 44,
      };
    case "s30_raise_sheet":
      return {
        pos: [0.34, 1.46, -2.05],
        look: [0.14, 1.42, 3.8],
        fov: 46,
      };

    // ================= ACT 5 — DIE 12-MANN-FALLE & DAS RÄTSEL-ENDE =================
    case "s31_12_read":
      return {
        pos: [0.05, 1.56, -2.85],
        look: [0, 1.46, 4.5],
        fov: 48,
      };
    case "s32_hall_freeze":
      return {
        pos: [-0.08, 1.44, 1.35],
        look: [-0.08, 1.24, 4.5],
        fov: 44,
      };
    case "s33_12_shout": {
      const shake = p > 0.42 ? Math.sin(t * 85) * 0.035 : 0;
      return {
        pos: [-0.08 + shake, 1.44 + shake * 0.5, lerp(1.35, 1.85, smoothstep(p))],
        look: [-0.08, 1.24, 4.5],
        fov: lerp(44, 40, smoothstep(p)),
      };
    }
    case "s34_crimson_shock":
      return withHandheld(
        {
          pos: [-0.08, 1.44, 1.85],
          look: [-0.08, 1.24, 4.5],
          fov: 40,
        },
        t,
        0.024
      );
    case "s35a_mic_red_flash":
      return {
        pos: [0, 2.58, lerp(-0.35, 0.15, smoothstep(p))],
        look: [0, 2.66, 1.85],
        fov: 38,
      };
    case "s35b_board_12_out":
      return {
        pos: [0, 3.62, lerp(2.75, 2.35, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 45,
      };
    case "s36_lukas_silent_smile":
      return {
        pos: [0, 1.34, lerp(2.45, 2.10, smoothstep(p))],
        look: [0, 1.18, 0],
        fov: 36,
      };
    case "s37_riddle_question":
      return {
        pos: [0, 2.38, lerp(-4.10, -4.38, smoothstep(p))],
        look: [0, 2.38, -5.8],
        fov: 45,
      };
  }
}

/** Curated foreground/crowd slots with explicit IDs matching the reference story beats */
const HERO_CROWD_SLOTS: {
  x: number;
  y: number;
  z: number;
  yaw: number;
  num: string;
  seed: number;
  survives18h: boolean;
  in12Trap: boolean;
}[] = [
  // Front curved row facing center (z ~ 4.4–4.6)
  { x: -2.4, y: 0, z: 4.35, yaw: Math.PI, num: "10", seed: 10, survives18h: true, in12Trap: true },
  { x: -0.78, y: 0, z: 4.52, yaw: Math.PI, num: "3", seed: 3, survives18h: true, in12Trap: true },
  { x: 0.92, y: 0, z: 4.50, yaw: Math.PI, num: "8", seed: 8, survives18h: true, in12Trap: true },
  { x: 2.35, y: 0, z: 4.35, yaw: Math.PI, num: "16", seed: 16, survives18h: false, in12Trap: false },
  // Second elevated row (y = 0.42, z ~ 6.0)
  { x: -1.65, y: 0.42, z: 5.95, yaw: Math.PI, num: "15", seed: 15, survives18h: true, in12Trap: true },
  { x: 0.0, y: 0.42, z: 6.1, yaw: Math.PI, num: "90", seed: 90, survives18h: true, in12Trap: true },
  { x: 1.65, y: 0.42, z: 5.95, yaw: Math.PI, num: "22", seed: 22, survives18h: true, in12Trap: true },
  { x: -3.0, y: 0.42, z: 5.5, yaw: Math.PI + 0.35, num: "41", seed: 41, survives18h: false, in12Trap: false },
  { x: 3.0, y: 0.42, z: 5.5, yaw: Math.PI - 0.35, num: "52", seed: 52, survives18h: true, in12Trap: true },
  // Side banks visible in wide overhead shots (#01c, #13, #27)
  { x: -4.4, y: 0, z: -0.8, yaw: Math.PI * 0.5, num: "12", seed: 12, survives18h: false, in12Trap: false },
  { x: -4.3, y: 0, z: 0.6, yaw: Math.PI * 0.5, num: "19", seed: 19, survives18h: true, in12Trap: false },
  { x: -3.85, y: 0, z: 3.15, yaw: Math.PI * 0.68, num: "24", seed: 24, survives18h: false, in12Trap: false },
  { x: 4.4, y: 0, z: -0.8, yaw: -Math.PI * 0.5, num: "37", seed: 37, survives18h: true, in12Trap: false },
  { x: 4.3, y: 0, z: 0.6, yaw: -Math.PI * 0.5, num: "45", seed: 45, survives18h: false, in12Trap: false },
  { x: 4.1, y: 0, z: 2.0, yaw: -Math.PI * 0.5, num: "61", seed: 61, survives18h: true, in12Trap: false },
  // Back tier fillers
  { x: -2.2, y: 0.88, z: 7.45, yaw: Math.PI, num: "84", seed: 84, survives18h: false, in12Trap: false },
  { x: 0.0, y: 0.88, z: 7.65, yaw: Math.PI, num: "88", seed: 88, survives18h: true, in12Trap: true },
  { x: 2.2, y: 0.88, z: 7.45, yaw: Math.PI, num: "95", seed: 95, survives18h: false, in12Trap: false },
];

/** Far-side curved arena banks (z < 0, facing +Z) filling the grand overhead crane reveal! */
const FAR_CROWD_SLOTS: {
  x: number;
  y: number;
  z: number;
  yaw: number;
  num: string;
  seed: number;
  survives18h: boolean;
}[] = [
  // Row 1 across far arc (z ~ -3.8..-4.3)
  { x: -2.4, y: 0, z: -3.7, yaw: 0.35, num: "32", seed: 132, survives18h: true },
  { x: -1.45, y: 0, z: -4.15, yaw: 0.2, num: "33", seed: 133, survives18h: false },
  { x: -0.48, y: 0, z: -4.35, yaw: 0.06, num: "34", seed: 134, survives18h: true },
  { x: 0.48, y: 0, z: -4.35, yaw: -0.06, num: "35", seed: 135, survives18h: false },
  { x: 1.45, y: 0, z: -4.15, yaw: -0.2, num: "36", seed: 136, survives18h: true },
  { x: 2.4, y: 0, z: -3.7, yaw: -0.35, num: "38", seed: 138, survives18h: false },
  // Row 2 elevated far arc (y = 0.42, z ~ -5.2..-5.8)
  { x: -2.9, y: 0.42, z: -5.1, yaw: 0.35, num: "42", seed: 142, survives18h: false },
  { x: -1.8, y: 0.42, z: -5.6, yaw: 0.2, num: "43", seed: 143, survives18h: true },
  { x: -0.65, y: 0.42, z: -5.85, yaw: 0.08, num: "44", seed: 144, survives18h: false },
  { x: 0.65, y: 0.42, z: -5.85, yaw: -0.08, num: "46", seed: 146, survives18h: true },
  { x: 1.8, y: 0.42, z: -5.6, yaw: -0.2, num: "47", seed: 147, survives18h: false },
  { x: 2.9, y: 0.42, z: -5.1, yaw: -0.35, num: "48", seed: 148, survives18h: true },
];

/** Dense 3-tier circular stadium amphitheater crowd (63 contestants, 8-wide rows) matching ORIG 1.5s & 2.0s! */
const AMPHITHEATER_SLOTS: {
  x: number;
  y: number;
  z: number;
  yaw: number;
  num: string;
  seed: number;
  survives18h: boolean;
}[] = (() => {
  const out: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    num: string;
    seed: number;
    survives18h: boolean;
  }[] = [];
  let numCounter = 2;
  const addArc = (r: number, y: number, degStart: number, degEnd: number, count: number, seedOffset: number) => {
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0.5 : i / (count - 1);
      const rad = ((degStart + (degEnd - degStart) * frac) * Math.PI) / 180;
      const x = Math.cos(rad) * r;
      const z = Math.sin(rad) * r;
      const yaw = Math.atan2(-x, -z);
      const n = numCounter++;
      out.push({
        x,
        y,
        z,
        yaw,
        num: String(n),
        seed: seedOffset + i * 11 + n * 6,
        survives18h: (n * 7 + i) % 3 === 0,
      });
    }
  };
  // Far & side 3-tier stadium amphitheater (43 tightly-packed seats -> 8-9 contestants wide per row!)
  addArc(3.22, 0.0, -166, -14, 12, 200);
  addArc(4.38, 0.58, -168, -12, 14, 300);
  addArc(5.56, 1.22, -170, -10, 17, 400);
  // Near foreground Row 1 (9 seats curving across bottom!)
  addArc(3.22, 0.0, 22, 158, 9, 500);
  // Near foreground Row 2 (11 elevated seats with green chair-back LEDs cleanly framing bottom 25%!)
  addArc(4.45, 0.58, 22, 158, 11, 600);
  return out;
})();

const Ep12Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot12(t);
  const p = rangeProgress(t, S12[shot]);
  const camPose = getCamPose12(shot, p, t);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  const isCrimson =
    shot === "s34_crimson_shock" ||
    shot === "s35a_mic_red_flash" ||
    shot === "s35b_board_12_out" ||
    shot === "s25a_clock_10m";
  const micsRed =
    shot === "s34_crimson_shock" ||
    shot === "s35a_mic_red_flash" ||
    shot === "s35b_board_12_out";
  const isAfter18h = t >= B12.s13_18h;
  const isSpotlightShot = shot === "s04c_spotlight_one";
  const isMacroPaperShot = shot === "s29_macro_write" || shot === "s37_riddle_question";
  const isDoorShot = shot === "s01a_doors_slam";
  const isMacroMicShot = shot === "s04b_mic_macro" || shot === "s35a_mic_red_flash";
  const isPureRuleBoardShot =
    shot === "s19_rule_whip" || shot === "s20_rule_yellow" || shot === "s21_rule_red";
  const isAmphitheaterShot =
    shot === "s01b_arena_crane" || shot === "s13_18h_timelapse" || shot === "s27_top_circle_3m";
  const hideArenaChars =
    isSpotlightShot || isMacroPaperShot || isDoorShot || isMacroMicShot || isPureRuleBoardShot;
  const isRuleShot =
    shot === "s17_lukas_reads_rules" ||
    shot === "s19_rule_whip" ||
    shot === "s20_rule_yellow" ||
    shot === "s21_rule_red";

  // Sync Klaus HD-2D painterly mood synchronously every frame
  const mood: KlausMood =
    shot === "s05_burn_500k"
      ? "warm_bunker"
      : isCrimson
      ? "pipe_dark"
      : isRuleShot || isMacroPaperShot
      ? "living_room"
      : "cold_shock";
  setKlausMood(mood);

  // Subtle royal-navy FogExp2 atmospheric depth (rich cobalt blue, NEVER crushed black!)
  useEffect(() => {
    scene.fog = new THREE.FogExp2(
      isCrimson ? "#260914" : "#0e2254",
      isMacroPaperShot || isRuleShot ? 0.003 : 0.009
    );
    scene.background = new THREE.Color(isCrimson ? "#1e0710" : "#0d2050");
  }, [scene, isCrimson, isMacroPaperShot, isRuleShot]);

  // Screen Canvas Textures
  const megaBundle = useMemo(() => makeScreenTex(1024, 1024), []);
  const ribbonBundle = useMemo(() => makeScreenTex(1024, 192), []);
  const ruleBundle = useMemo(() => makeScreenTex(1024, 1280), []);
  const phoneBundle = useMemo(() => {
    const b = makeScreenTex(512, 896);
    drawPhoneScreen(b); // Draw synchronously before first render so Remotion stills are NEVER blank black!
    return b;
  }, []);
  const macroPaperBundle = useMemo(() => makeScreenTex(1024, 1024), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const chairMats = useArenaChairMaterials();

  useEffect(() => {
    drawPhoneScreen(phoneBundle);
    return () => {
      megaBundle.tex.dispose();
      ribbonBundle.tex.dispose();
      ruleBundle.tex.dispose();
      phoneBundle.tex.dispose();
      macroPaperBundle.tex.dispose();
      shadowTex.dispose();
    };
  }, [megaBundle, ribbonBundle, ruleBundle, phoneBundle, macroPaperBundle, shadowTex]);

  // Update dynamic screen textures for the current frame
  // Dim Mega-LED wall cleanly to deep royal blue behind Act 2 reverse-OTS reaction shots so faces pop!
  const isAct2ReverseOts =
    shot === "s07_no_flinch" || shot === "s09_turn_away" || shot === "s12_no_bite";
  const megaMode: MegaWallMode =
    isSpotlightShot || isAct2ReverseOts || isAmphitheaterShot || shot === "s36_lukas_silent_smile"
      ? "black"
      : shot === "s02a_prize_roll"
      ? "prize_roll"
      : shot === "s02b_one_rule"
      ? "one_rule"
      : shot === "s03_raus_stamp"
      ? "raus_stamp"
      : shot === "s04d_clock_24h"
      ? "clock_24h"
      : shot === "s05_burn_500k"
      ? "burn_500k"
      : shot === "s14_31_left"
      ? "left_31"
      : shot === "s25a_clock_10m"
      ? "countdown_10m"
      : shot === "s35b_board_12_out"
      ? "alarm_12_out"
      : "ambient";
  drawMegaWall(megaBundle, megaMode, p, t);

  const ribbonCount =
    shot === "s13_18h_timelapse"
      ? Math.round(lerp(92, 42, p))
      : shot === "s35b_board_12_out" || shot === "s36_lukas_silent_smile" || shot === "s37_riddle_question"
      ? 19
      : isAfter18h
      ? 31
      : 101;
  const ribbonClock =
    shot === "s13_18h_timelapse"
      ? `${String(Math.round(lerp(22, 6, p))).padStart(2, "0")}:00:00`
      : t >= B12.s27_3min
      ? "00:02:44"
      : t >= B12.s25_10min
      ? "00:09:59"
      : isAfter18h
      ? "06:00:00"
      : "24:00:00";
  drawArenaRibbon(ribbonBundle, ribbonCount, ribbonClock, isCrimson, isAmphitheaterShot);

  const ruleMode =
    shot === "s20_rule_yellow"
      ? "yellow_sweep"
      : shot === "s21_rule_red"
      ? "red_focus"
      : "clean";
  drawRuleBoard(ruleBundle, ruleMode, p);

  if (shot === "s29_macro_write") {
    drawMacroPaper(macroPaperBundle, "write_line", p);
  } else if (shot === "s37_riddle_question") {
    drawMacroPaper(macroPaperBundle, "riddle_q", p);
  }

  // Persistent 3D-Body + 2D-Head/Legs Character Rigs (flat-2D Klaus look on NOINK layer!)
  const lukasRig = useMemo(
    () =>
      createFullChar3D(LUKAS_101_CFG, {
        emissiveIntensity: 0.14,
        flat2D: true,
        chestBadge: "101",
        chestBadgeBack: true,
        headMode: "2d_card",
        legMode: "2d_card",
        hideSeatedLegs: true,
        contactShadow: false,
        torsoTexWidth: 2048,
        cardSupersample: 3,
        layer: NOINK,
      }),
    []
  );
  const fighterRig = useMemo(
    () =>
      createFullChar3D(FIGHTER_4_CFG, {
        emissiveIntensity: 0.12,
        flat2D: true,
        chestBadge: "4",
        headMode: "2d_card",
        legMode: "2d_card",
        hideSeatedLegs: true,
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 3,
        layer: NOINK,
      }),
    []
  );
  const womanRig = useMemo(
    () =>
      createFullChar3D(CRYING_WOMAN_CFG, {
        emissiveIntensity: 0.14,
        flat2D: true,
        chestBadge: "27",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 3,
        layer: NOINK,
      }),
    []
  );
  const bizRig = useMemo(
    () =>
      createFullChar3D(BUSINESSMAN_9_CFG, {
        emissiveIntensity: 0.14,
        flat2D: true,
        chestBadge: "9",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 3,
        layer: NOINK,
      }),
    []
  );
  const exhaustedRig = useMemo(
    () =>
      createFullChar3D(EXHAUSTED_78_CFG, {
        emissiveIntensity: 0.12,
        flat2D: true,
        chestBadge: "78",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 2,
        layer: NOINK,
      }),
    []
  );
  const watcherRig = useMemo(
    () =>
      createFullChar3D(WATCHER_31_CFG, {
        emissiveIntensity: 0.12,
        flat2D: true,
        chestBadge: "31",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 2,
        layer: NOINK,
      }),
    []
  );
  const lone74Rig = useMemo(
    () =>
      createFullChar3D(makeArenaContestant(74), {
        emissiveIntensity: 0.14,
        flat2D: true,
        chestBadge: "74",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 3,
        layer: NOINK,
      }),
    []
  );
  const shadow67Rig = useMemo(
    () =>
      createFullChar3D(makeArenaContestant(67), {
        emissiveIntensity: 0.04,
        flat2D: true,
        chestBadge: "67",
        headMode: "2d_card",
        legMode: "none",
        contactShadow: false,
        torsoTexWidth: 1024,
        cardSupersample: 2,
        layer: NOINK,
      }),
    []
  );
  const crowdRigs = useMemo(
    () =>
      HERO_CROWD_SLOTS.map((s) =>
        createFullChar3D(makeArenaContestant(s.seed), {
          emissiveIntensity: 0.14,
          flat2D: true,
          chestBadge: s.num,
          headMode: "2d_card",
          legMode: "none",
          contactShadow: false,
          torsoTexWidth: 1024,
          cardSupersample: 2,
          layer: NOINK,
        })
      ),
    []
  );
  const farCrowdRigs = useMemo(
    () =>
      FAR_CROWD_SLOTS.map((s) =>
        createFullChar3D(makeArenaContestant(s.seed), {
          emissiveIntensity: 0.14,
          flat2D: true,
          chestBadge: s.num,
          headMode: "2d_card",
          legMode: "none",
          contactShadow: false,
          torsoTexWidth: 512,
          cardSupersample: 2,
          layer: NOINK,
        })
      ),
    []
  );
  const amphitheaterRigs = useMemo(
    () =>
      AMPHITHEATER_SLOTS.map((s) =>
        createFullChar3D(makeArenaContestant(s.seed), {
          emissiveIntensity: 0.14,
          flat2D: true,
          chestBadge: s.num,
          headMode: "2d_card",
          legMode: "none",
          contactShadow: false,
          torsoTexWidth: 512,
          cardSupersample: 1,
          layer: NOINK,
        })
      ),
    []
  );

  useEffect(() => {
    return () => {
      lukasRig.dispose();
      fighterRig.dispose();
      womanRig.dispose();
      bizRig.dispose();
      exhaustedRig.dispose();
      watcherRig.dispose();
      lone74Rig.dispose();
      shadow67Rig.dispose();
      crowdRigs.forEach((r) => r.dispose());
      farCrowdRigs.forEach((r) => r.dispose());
      amphitheaterRigs.forEach((r) => r.dispose());
    };
  }, [lukasRig, fighterRig, womanRig, bizRig, exhaustedRig, watcherRig, lone74Rig, shadow67Rig, crowdRigs, farCrowdRigs, amphitheaterRigs]);

  // === UPDATE LUKAS (#101) POSITION, VIEW & ACTING ===
  let lukasPos: [number, number, number] = [-6.1, 0, 1.8];
  let lukasYaw = Math.PI * 0.5; // Facing inward toward arena
  let lukasPosture: DrawCharOpts["posture"] = "seated";
  let lukasExpr: ModernExpr = "deadpan";
  let lukasArm: ArmPose = "idle";
  let lukasWalk = 0;

  if (shot === "s16_lukas_corner") {
    lukasPosture = "seated";
    lukasExpr = "neutral";
  } else if (shot === "s17_lukas_reads_rules") {
    lukasYaw = -Math.PI * 0.5; // Looking at white rule board on x = -8.6
    lukasPosture = "seated";
    lukasExpr = "neutral";
  } else if (shot === "s18_lukas_detail") {
    lukasYaw = -Math.PI * 0.5;
    lukasPosture = "seated";
    lukasExpr = p > 0.35 ? "nervous" : "suspicious";
  } else if (shot === "s22_lukas_back_turn") {
    lukasYaw = -Math.PI * 0.5;
    lukasPosture = "seated";
    lukasExpr = "neutral";
  } else if (shot === "s23_lukas_smirk") {
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "seated";
    lukasExpr = p > 0.25 ? "warm_smirk" : "suspicious";
  } else if (shot === "s24_lukas_ots_hall") {
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "seated";
    lukasExpr = "warm_smirk";
  } else if (shot === "s25b_lukas_stands") {
    const standT = smoothstep((p - 0.32) / 0.45);
    lukasPosture = p > 0.32 ? "standing" : "seated";
    lukasPos = p > 0.32 ? [lerp(-5.82, -5.55, standT), 0, 1.8] : [-6.1, 0, 1.8];
    lukasExpr = "suspicious";
  } else if (shot === "s26_walk_aisle") {
    lukasPos = [lerp(-4.85, -2.15, smoothstep(p)), 0, lerp(1.65, 1.15, smoothstep(p))];
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "standing";
    lukasExpr = "deadpan";
    lukasWalk = p * 2.4;
  } else if (shot === "s27_top_circle_3m") {
    lukasPos = [lerp(-1.4, 0, smoothstep(p)), 0, lerp(0.5, 0, smoothstep(p))];
    lukasYaw = p > 0.72 ? 0 : Math.PI * 0.5;
    lukasPosture = "standing";
    lukasWalk = p < 0.72 ? (p / 0.72) * 1.4 : 0;
  } else if (shot === "s28_pull_paper") {
    lukasPos = [0, 0, 0];
    lukasYaw = Math.PI; // Facing camera at -z
    lukasPosture = "standing";
    lukasArm = "hold_both";
    lukasExpr = "deadpan";
  } else if (shot === "s30_raise_sheet" || shot === "s31_12_read") {
    lukasPos = [0, 0, 0];
    lukasYaw = 0; // Facing crowd at +z (back to camera at -z)
    lukasPosture = "standing";
    lukasArm = "pull_overhead";
    lukasExpr = "deadpan";
  } else if (shot === "s36_lukas_silent_smile") {
    lukasPos = [0, 0, 0];
    lukasYaw = 0; // Facing camera at +z
    lukasPosture = "standing";
    lukasExpr = p > 0.45 ? "warm_smirk" : "deadpan";
  } else if (shot === "s37_riddle_question") {
    lukasPosture = "standing";
    lukasArm = "hips";
    lukasExpr = "deadpan";
  }

  const lukasMotion = composeCharMotion(
    idlePersonality(t, shot === "s23_lukas_smirk" || shot === "s36_lukas_silent_smile" ? "confident" : "calm", 101),
    beatStartle(t - (S12.s18_lukas_detail[0] + 0.35), 0.72),
    beatNod(t - (S12.s23_lukas_smirk[0] + 0.45), 1, 0.75, 0.55),
    beatDoubleBlink(t - (S12.s16_lukas_corner[0] + 1.2))
  );
  const lukasWorldPos: [number, number, number] =
    shot === "s37_riddle_question" ? [0, 1.15, -6.02] : lukasPos;
  const lukasWorldYaw = shot === "s37_riddle_question" ? 0 : lukasYaw;
  lukasRig.update(
    {
      expr: lukasExpr,
      armPose: lukasArm,
      posture: shot === "s37_riddle_question" ? "standing" : lukasPosture,
      walkPhase: lukasWalk,
      ...lukasMotion,
    } satisfies DrawCharOpts,
    camPose.pos,
    lukasWorldPos,
    lukasWorldYaw
  );

  // === UPDATE ACT 2 KEY CHARACTERS (Fighter #4, Crying Woman #27, Businessman #9) ===
  const fighterPos: [number, number, number] = [1.55, 0, 4.5];
  const fighterLoom = shot === "s06b_fighter_loom";
  const fighterStanding = (fighterLoom && p > 0.22) || shot === "s07_no_flinch";
  const fighterWorldPos: [number, number, number] = fighterStanding
    ? [fighterPos[0], 0, fighterPos[2] - 0.35]
    : fighterPos;
  const fighterMotion = composeCharMotion(
    idlePersonality(t, fighterLoom ? "nervous" : "calm", 4),
    beatLeanIn(t - (S12.s06b_fighter_loom[0] + 0.2), 1.4, 1, 0.85),
    beatHeadShake(t - (S12.s12_no_bite[0] + 0.25), 1, 0.65)
  );
  fighterRig.update(
    {
      expr: fighterLoom ? "angry_scowl" : "deadpan",
      armPose: fighterLoom ? "shove_both" : "idle",
      posture: fighterStanding ? "standing" : "seated",
      walkPhase: 0,
      ...fighterMotion,
    } satisfies DrawCharOpts,
    camPose.pos,
    fighterWorldPos,
    Math.PI
  );

  const womanPos: [number, number, number] = [-1.55, 0, 4.5];
  const isCrying = shot === "s08_crying_woman" || shot === "s09_turn_away";
  womanRig.update(
    {
      expr: isCrying ? "sad_plead" : "nervous",
      armPose: isCrying ? "plead" : "idle",
      posture: "seated",
      tears: shot === "s08_crying_woman",
      walkPhase: 0,
      ...idlePersonality(t, isCrying ? "nervous" : "calm", 27),
      headTilt: isCrying ? Math.sin(t * 12) * 0.055 : 0,
    } satisfies DrawCharOpts,
    camPose.pos,
    womanPos,
    Math.PI
  );

  const bizPos: [number, number, number] = [0.22, 0, 4.5];
  const bizShouting =
    (shot === "s33_12_shout" && p > 0.42) || shot === "s34_crimson_shock";
  const bizFrozen = shot === "s32_hall_freeze";
  bizRig.update(
    {
      expr: bizShouting
        ? "furious_shout"
        : bizFrozen
        ? "nervous"
        : shot === "s10_businessman_phone" || shot === "s11_phone_bribe"
        ? "warm_smirk"
        : "deadpan",
      armPose: shot === "s10_businessman_phone" || shot === "s11_phone_bribe" ? "hold_phone" : "idle",
      posture: "seated",
      walkPhase: 0,
      ...(bizFrozen ? idlePersonality(t, "frozen", 9) : idlePersonality(t, "calm", 9)),
    } satisfies DrawCharOpts,
    camPose.pos,
    bizPos,
    Math.PI
  );

  // Exhausted #78 (Act 3 Shot #15 — sits in vacated #27 seat x = -1.62 with zero crowd overlap!)
  const exPos: [number, number, number] = [-1.62, 0, 4.5];
  const exMotion = composeCharMotion(
    idlePersonality(t, "nervous", 78),
    beatSigh(t - (S12.s15_exhausted_wait[0] + 0.5), 1.0),
    eyeSaccade(t, [
      { t: S12.s15_exhausted_wait[0] + 0.3, x: -0.7, y: 0.1 },
      { t: S12.s15_exhausted_wait[0] + 1.1, x: 0.7, y: 0.0 },
    ])
  );
  exhaustedRig.update(
    {
      expr: "nervous",
      armPose: "idle",
      posture: "seated",
      walkPhase: 0,
      ...exMotion,
    } satisfies DrawCharOpts,
    camPose.pos,
    exPos,
    Math.PI
  );

  // Aisle Watcher #31 (Act 4 Shot #26)
  const watchPos: [number, number, number] = [-4.25, 0, 2.75];
  watcherRig.update(
    {
      expr: "suspicious",
      armPose: "idle",
      posture: "seated",
      walkPhase: 0,
      ...idlePersonality(t, "calm", 31),
      lookX: shot === "s26_walk_aisle" ? lerp(-0.5, 0.7, p) : 0,
    } satisfies DrawCharOpts,
    camPose.pos,
    watchPos,
    Math.PI * 0.52
  );

  // Spotlight Lone #74 (in sculpted 3D spotlight-white theater chair!) & Shadow #67 (Act 1 Shot #04c)
  if (isSpotlightShot) {
    lone74Rig.update(
      {
        expr: "nervous",
        armPose: "idle",
        posture: "seated",
        walkPhase: 0,
        ...idlePersonality(t, "nervous", 74),
      } satisfies DrawCharOpts,
      camPose.pos,
      [0, 0, -2.1],
      0
    );
    shadow67Rig.update(
      {
        expr: "deadpan",
        armPose: "idle",
        posture: "seated",
        walkPhase: 0,
        ...idlePersonality(t, "calm", 67),
      } satisfies DrawCharOpts,
      camPose.pos,
      [-0.58, 0, 0.85],
      0
    );
  }

  // Update Packed 52-Seat 3-Tier Amphitheater Crowd (ONLY during wide crane/overhead shots!)
  if (isAmphitheaterShot) {
    AMPHITHEATER_SLOTS.forEach((slot, i) => {
      if (isAfter18h && !slot.survives18h) return;
      amphitheaterRigs[i].update(
        {
          expr: "deadpan",
          armPose: "idle",
          posture: "seated",
          walkPhase: 0,
          ...idlePersonality(t, "calm", slot.seed),
        } satisfies DrawCharOpts,
        camPose.pos,
        [slot.x, slot.y, slot.z],
        slot.yaw
      );
    });
  }

  // Update Foreground & Side Crowd Slots (seated in real sculpted 3D ArenaChair3D meshes!)
  if (!isAmphitheaterShot) {
    HERO_CROWD_SLOTS.forEach((slot, i) => {
      const visible = !isAfter18h || slot.survives18h;
      if (!visible) return;
      const isFrozen = shot === "s32_hall_freeze";
      const isShouting =
        ((shot === "s33_12_shout" && p > 0.42) || shot === "s34_crimson_shock") && slot.in12Trap;
      const isTurningAway = shot === "s09_turn_away";
      crowdRigs[i].update(
        {
          expr: isShouting
            ? "furious_shout"
            : isFrozen
            ? "nervous"
            : shot === "s31_12_read"
            ? "suspicious"
            : "deadpan",
          armPose: "idle",
          posture: "seated",
          ...(isTurningAway ? { view: "profile" as const, facing: i % 2 === 0 ? 1 : -1 } : {}),
          walkPhase: 0,
          ...(isFrozen ? idlePersonality(t, "frozen", slot.seed) : idlePersonality(t, "calm", slot.seed)),
        } satisfies DrawCharOpts,
        camPose.pos,
        [slot.x, slot.y, slot.z],
        slot.yaw
      );
    });
  }

  // Update Far-Side Crowd Slots (visible in Act 2 reverse-OTS reaction shots & Act 5 #36!)
  const showFarCrowd =
    !isAmphitheaterShot &&
    (shot === "s07_no_flinch" ||
      shot === "s09_turn_away" ||
      shot === "s12_no_bite" ||
      shot === "s36_lukas_silent_smile");
  if (showFarCrowd) {
    const farTurningAway = shot === "s09_turn_away";
    const farNoBite = shot === "s12_no_bite";
    FAR_CROWD_SLOTS.forEach((slot, i) => {
      if (isAfter18h && !slot.survives18h) return;
      const farMotion = farNoBite
        ? composeCharMotion(
            idlePersonality(t, "calm", slot.seed),
            beatHeadShake(t - (S12.s12_no_bite[0] + 0.25 + (i % 3) * 0.12), 1, 0.55)
          )
        : idlePersonality(t, "calm", slot.seed);
      farCrowdRigs[i].update(
        {
          expr: farNoBite ? "suspicious" : "deadpan",
          armPose: "idle",
          posture: "seated",
          ...(farTurningAway
            ? {
                view: "profile" as const,
                facing: 1 as const,
                cameraYaw: Math.PI * 0.5,
              }
            : {}),
          walkPhase: 0,
          ...farMotion,
        } satisfies DrawCharOpts,
        camPose.pos,
        [slot.x, slot.y, slot.z],
        slot.yaw
      );
    });
  }

  // Blast door opening animation (Shot #01a: starts half-open 0.52 matching ref 00s -> slams shut by p = 0.72!)
  const doorOpen = shot === "s01a_doors_slam" ? Math.max(0, 1 - smoothstep(p / 0.72)) * 0.52 : 0;

  // Held Paper height in Shot #30 & #31
  const paperLiftY = shot === "s30_raise_sheet" ? lerp(1.42, 1.92, smoothstep(p)) : 1.92;

  return (
    <>
      {/* === GPU-SAFE 3-POINT + FAKE-GI LIGHTING (Rich Cobalt-Blue World, ZERO castShadow ON pointLights!) === */}
      <hemisphereLight
        args={[
          isCrimson ? "#ff6868" : "#9bc6ff",
          isCrimson ? "#3b0e18" : "#2d4c99",
          isSpotlightShot ? 0.34 : 1.25,
        ]}
      />
      <directionalLight
        position={[4.5, 9.5, 5.5]}
        intensity={isSpotlightShot ? 0.28 : isCrimson ? 1.25 : 1.95}
        color={isCrimson ? "#ff7878" : "#eef5ff"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
      />
      {/* Non-shadow fake-GI cobalt bounce lights (decay=2, strictly NO castShadow!) */}
      <pointLight
        position={[0, 4.5, -3.5]}
        intensity={isSpotlightShot ? 0.45 : shot === "s05_burn_500k" ? 3.5 : isCrimson ? 2.8 : 2.6}
        distance={18}
        decay={2}
        color={shot === "s05_burn_500k" ? "#ff7a22" : isCrimson ? "#ff2c2c" : "#4a94ff"}
      />
      <pointLight
        position={[0, 4.8, 4.5]}
        intensity={isSpotlightShot ? 0.25 : shot === "s34_crimson_shock" ? 5.2 : isCrimson ? 2.4 : 2.2}
        distance={16}
        decay={2}
        color={isCrimson ? "#ff2424" : "#5ca2ff"}
      />
      <pointLight
        position={[-6.8, 2.8, 1.8]}
        intensity={isSpotlightShot ? 0.15 : isRuleShot || shot === "s16_lukas_corner" || shot === "s18_lukas_detail" ? 2.6 : 1.1}
        distance={10}
        decay={2}
        color="#eef4ff"
      />
      {isSpotlightShot && (
        <pointLight
          position={[0, 3.2, -2.1]}
          intensity={2.4}
          distance={5.5}
          decay={2}
          color="#fff0cc"
        />
      )}

      {/* === 3D CIRCULAR SILENCE ARENA WORLD === */}
      <SilenceWorld
        t={t}
        megaTex={megaBundle.tex}
        ribbonTex={ribbonBundle.tex}
        ruleTex={ruleBundle.tex}
        doorOpen={doorOpen}
        micsRed={micsRed}
        showSpotlight={isSpotlightShot}
        isCrimson={isCrimson}
        showMacroMic={shot === "s04b_mic_macro" || shot === "s35a_mic_red_flash"}
        showCrowdMic={shot === "s04a_crowd_mics"}
        showEmptyBgChairs={false}
        packedAmphitheater={isAmphitheaterShot}
      />

      {/* === HERO LUKAS (#101) — 3D Body/Arms + 2D Head/Legs Seated in 3D Chair OR Standing/Walking === */}
      {!hideArenaChars && (
        lukasPosture === "seated" ? (
          <SeatedArenaChar
            position={lukasPos}
            yaw={lukasYaw}
            chairYaw={Math.PI * 0.5}
            rig={lukasRig}
            chairMats={chairMats}
            shadowTex={shadowTex}
            micsRed={micsRed}
          />
        ) : (
          <>
            {/* Empty 3D corner chair stays behind Lukas once he stands up! */}
            <ArenaChair3D position={[-6.1, 0, 1.8]} rotationY={Math.PI * 0.5} mats={chairMats} micsRed={micsRed} />
            <group position={lukasPos}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
                <planeGeometry args={[1.15, 0.72]} />
                <meshBasicMaterial map={shadowTex} transparent opacity={0.78} depthWrite={false} />
              </mesh>
              <group rotation={[0, lukasYaw, 0]} scale={[1.05, 1.05, 1.05]}>
                <primitive object={lukasRig.root} />
              </group>
              {/* Held white sheet of paper in Shots #28, #30, #31 (bright crisp paper-white!) */}
              {(shot === "s28_pull_paper" || shot === "s30_raise_sheet" || shot === "s31_12_read") && (
                <group
                  position={[
                    0,
                    shot === "s28_pull_paper" ? 0.96 : paperLiftY,
                    shot === "s28_pull_paper" ? -0.24 : 0.22,
                  ]}
                >
                  {/* Crisp dark ink outline backing (always behind white sheet relative to -Z camera!) */}
                  <mesh position={[0, 0, 0.004]} layers={NOINK}>
                    <planeGeometry args={shot === "s28_pull_paper" ? [0.29, 0.41] : [0.69, 0.49]} />
                    <meshBasicMaterial color="#181224" side={THREE.DoubleSide} />
                  </mesh>
                  {/* Luminous crisp white sheet */}
                  <mesh position={[0, 0, 0]} layers={NOINK}>
                    <planeGeometry args={shot === "s28_pull_paper" ? [0.26, 0.38] : [0.66, 0.46]} />
                    <meshStandardMaterial
                      color="#ffffff"
                      emissive="#dde5f5"
                      emissiveIntensity={0.68}
                      roughness={0.85}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              )}
            </group>
          </>
        )
      )}

      {/* === KEY ACT 2 & ACT 3/4 CHARACTERS (3D Body/Arms + 2D Head/Legs!) === */}
      {!hideArenaChars && !isAmphitheaterShot && (
        <>
          {/* Fighter #4 */}
          {!isAfter18h && (
            fighterStanding ? (
              <>
                <ArenaChair3D position={fighterPos} rotationY={Math.PI} mats={chairMats} micsRed={micsRed} />
                <group position={fighterWorldPos} rotation={[0, Math.PI, 0]} scale={[1.16, 1.12, 1.12]}>
                  <primitive object={fighterRig.root} />
                </group>
              </>
            ) : (
              <SeatedArenaChar
                position={fighterPos}
                yaw={Math.PI}
                rig={fighterRig}
                chairMats={chairMats}
                shadowTex={shadowTex}
                micsRed={micsRed}
                scaleX={1.12}
              />
            )
          )}

          {/* Crying Woman #27 */}
          {!isAfter18h && (
            <SeatedArenaChar
              position={womanPos}
              yaw={Math.PI}
              rig={womanRig}
              chairMats={chairMats}
              shadowTex={shadowTex}
              micsRed={micsRed}
            />
          )}

          {/* Businessman #9 + Glowing Smartphone in Shots #10 & #11 */}
          <SeatedArenaChar
            position={bizPos}
            yaw={Math.PI}
            rig={bizRig}
            chairMats={chairMats}
            shadowTex={shadowTex}
            micsRed={micsRed}
          >
            {(shot === "s10_businessman_phone" || shot === "s11_phone_bribe") && (
              <group
                position={[
                  shot === "s11_phone_bribe" ? 0.0 : lerp(0.18, 0.06, smoothstep(p)),
                  shot === "s11_phone_bribe"
                    ? 1.22 + Math.sin(t * 4.5) * 0.012
                    : lerp(0.76, 1.18, smoothstep(Math.max(0, (p - 0.18) / 0.65))),
                  shot === "s11_phone_bribe" ? 0.42 : 0.34,
                ]}
                scale={shot === "s11_phone_bribe" ? [0.94, 0.94, 0.94] : [0.58, 0.58, 0.58]}
              >
                {/* Sleek dark obsidian smartphone chassis */}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.38, 0.65, 0.028]} />
                  <meshStandardMaterial color="#121a30" roughness={0.32} metalness={0.55} />
                </mesh>
                {/* Bright crisp white NOTIZEN screen facing camera (+Z in local yaw=PI -> world -Z!) */}
                <mesh position={[0, 0, 0.016]} layers={NOINK}>
                  <planeGeometry args={[0.345, 0.605]} />
                  <meshBasicMaterial map={phoneBundle.tex} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </SeatedArenaChar>

          {/* Exhausted #78 */}
          {isAfter18h && (
            <SeatedArenaChar
              position={exPos}
              yaw={Math.PI}
              rig={exhaustedRig}
              chairMats={chairMats}
              shadowTex={shadowTex}
              micsRed={micsRed}
            />
          )}

          {/* Aisle Watcher #31 */}
          {isAfter18h && (
            <SeatedArenaChar
              position={watchPos}
              yaw={Math.PI * 0.52}
              rig={watcherRig}
              chairMats={chairMats}
              shadowTex={shadowTex}
              micsRed={micsRed}
            />
          )}

          {/* Curved Tier Crowd Contestants */}
          {HERO_CROWD_SLOTS.map((slot, i) => {
            if (isAfter18h && !slot.survives18h) {
              return (
                <ArenaChair3D
                  key={slot.num}
                  position={[slot.x, slot.y, slot.z]}
                  rotationY={slot.yaw}
                  mats={chairMats}
                  micsRed={micsRed}
                />
              );
            }
            return (
              <SeatedArenaChar
                key={slot.num}
                position={[slot.x, slot.y, slot.z]}
                yaw={slot.yaw}
                rig={crowdRigs[i]}
                chairMats={chairMats}
                shadowTex={shadowTex}
                micsRed={micsRed}
              />
            );
          })}

          {/* Far-Side Curved Arena Crowd (fills wide overhead crane reveals cleanly!) */}
          {showFarCrowd &&
            FAR_CROWD_SLOTS.map((slot, i) => {
              if (isAfter18h && !slot.survives18h) {
                return (
                  <ArenaChair3D
                    key={slot.num}
                    position={[slot.x, slot.y, slot.z]}
                    rotationY={slot.yaw}
                    mats={chairMats}
                    micsRed={micsRed}
                  />
                );
              }
              return (
                <SeatedArenaChar
                  key={slot.num}
                  position={[slot.x, slot.y, slot.z]}
                  yaw={slot.yaw}
                  rig={farCrowdRigs[i]}
                  chairMats={chairMats}
                  shadowTex={shadowTex}
                  micsRed={micsRed}
                />
              );
            })}
        </>
      )}

      {/* === PACKED 63-SEAT 3-TIER AMPHITHEATER CROWD (Wide Crane #01b, Timelapse #13, Circle #27) === */}
      {!hideArenaChars && isAmphitheaterShot && (
        <>
          {AMPHITHEATER_SLOTS.map((slot, i) => {
            if (isAfter18h && !slot.survives18h) {
              return (
                <group key={`amp_${slot.num}`} position={[slot.x, slot.y, slot.z]} scale={[0.84, 0.88, 0.84]}>
                  <ArenaChair3D
                    position={[0, 0, 0]}
                    rotationY={slot.yaw}
                    mats={chairMats}
                    micsRed={micsRed}
                  />
                </group>
              );
            }
            return (
              <group key={`amp_${slot.num}`} position={[slot.x, slot.y, slot.z]} scale={[0.84, 0.88, 0.84]}>
                <SeatedArenaChar
                  position={[0, 0, 0]}
                  yaw={slot.yaw}
                  rig={amphitheaterRigs[i]}
                  chairMats={chairMats}
                  shadowTex={shadowTex}
                  micsRed={micsRed}
                />
              </group>
            );
          })}
        </>
      )}

      {/* === ACT 1 SHOT #04c SPOTLIGHT LONE #74 (White 3D Chair!) & SHADOW #67 === */}
      {isSpotlightShot && (
        <>
          <SeatedArenaChar
            position={[0, 0, -2.1]}
            yaw={0}
            rig={lone74Rig}
            chairMats={chairMats}
            shadowTex={shadowTex}
            theme="spotlight_white"
            micsRed={false}
          />
          {/* Darkened foreground shadowed contestant #67 seated in arena-blue 3D chair */}
          <SeatedArenaChar
            position={[-0.58, 0, 0.85]}
            yaw={0}
            rig={shadow67Rig}
            chairMats={chairMats}
            shadowTex={shadowTex}
            theme="arena_blue"
            micsRed={false}
          />
        </>
      )}

      {/* === MACRO PAPER STAGE FOR SHOT #29 (WRITING LINE) & SHOT #37 (ICONIC RED "?") === */}
      {isMacroPaperShot && (
        <group position={[0, 2.25, -5.8]}>
          {/* Dark dramatic cobalt vignette backdrop behind Shot #37 so top subtitle & red "?" pop! */}
          {shot === "s37_riddle_question" && (
            <>
              <mesh position={[0, 0, -0.55]} layers={NOINK}>
                <planeGeometry args={[4.2, 4.2]} />
                <meshBasicMaterial color="#0b1536" />
              </mesh>
              {/* Lukas peeks cleanly behind top & bottom (yellow hoodie!) of the held white riddle sheet! */}
              <group position={[0, -1.26, -0.44]} scale={[1.32, 1.32, 1.32]}>
                <primitive object={lukasRig.root} />
              </group>
              {/* Crisp dark ink outline backing behind the held riddle sheet */}
              <mesh position={[0, -0.02, -0.008]} layers={NOINK}>
                <planeGeometry args={[0.92, 0.84]} />
                <meshBasicMaterial color="#181122" />
              </mesh>
            </>
          )}
          <mesh position={[0, shot === "s37_riddle_question" ? -0.02 : 0, 0]} layers={NOINK}>
            <planeGeometry args={[shot === "s29_macro_write" ? 1.15 : 0.88, shot === "s29_macro_write" ? 1.75 : 0.80]} />
            <meshBasicMaterial map={macroPaperBundle.tex} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* === KLAUS / HD-2D POST-PROCESSING STACK (ACESFilmic + Bloom + SMAA + Deterministic Grain) === */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.6, widthFar: 1.4 }}
        bloomIntensity={isCrimson ? 0.48 : 0.38}
        grade="off"
        grainSeed={frame}
      />
    </>
  );
};

export const Ep12ExperimentStille: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot12(t);

  // Move subtitles cleanly to top safe zone during Rule Board shots, Phone Bribe, Macro Writing & Riddle "?"!
  const subTop =
    shot === "s11_phone_bribe" ||
    shot === "s19_rule_whip" ||
    shot === "s20_rule_yellow" ||
    shot === "s21_rule_red" ||
    shot === "s29_macro_write" ||
    shot === "s37_riddle_question";

  const isCrimson =
    shot === "s34_crimson_shock" ||
    shot === "s35a_mic_red_flash" ||
    shot === "s35b_board_12_out" ||
    shot === "s25a_clock_10m";

  return (
    <AbsoluteFill style={{ backgroundColor: "#060b1d" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.20,
        }}
      >
        <Ep12Scene t={t} frame={frame} />
      </ThreeCanvas>

      <Ep12HudOverlays t={t} isCrimson={isCrimson} />

      {subtitles && (
        <Subtitles
          words={WORDS}
          maxWordsPerLine={3}
          maxChars={22}
          position={subTop ? "top" : "bottom"}
          uppercase={true}
        />
      )}

      <SafeZones mode={safeZone} />

      <Audio src={staticFile("episodes/ep12-experiment-stille/mix.wav")} />
    </AbsoluteFill>
  );
};
