import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import { autoViewFromCamera, createLiveCharCard } from "../../engine/liveChar";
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
  createSeatedLapMaterial,
  CRYING_WOMAN_CFG,
  drawCryingTears,
  EXHAUSTED_78_CFG,
  FIGHTER_4_CFG,
  LUKAS_101_CFG,
  makeArenaContestant,
  updateArenaCharCard,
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
 * Computes clamped micro-billboarding yaw (max ±12° when facing camera, 0° from behind)
 * so a 2D seated character card stays nested cleanly inside its 3D Chair Sandwich
 * without ever slicing diagonally into the 3D backrest or 3D armrests!
 */
function clampedSeatCardYaw(
  seatPos: [number, number, number],
  seatYaw: number,
  camPos: [number, number, number]
): number {
  const camYaw = Math.atan2(camPos[0] - seatPos[0], camPos[2] - seatPos[2]);
  let rel = camYaw - seatYaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) > Math.PI * 0.5) return 0; // Camera behind chair: keep parallel to backrest!
  return Math.max(-0.20, Math.min(0.20, rel * 0.25));
}

/** Creates a PlaneGeometry whose UV V-axis is sliced cleanly to [vMin..vMax] of a character texture. */
function makeSlicedPlaneGeo(w: number, h: number, vMin: number, vMax: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i);
    uv.setY(i, vMin + v * (vMax - vMin));
  }
  uv.needsUpdate = true;
  return geo;
}

interface FoldedSeatGeos {
  upperGeo: THREE.PlaneGeometry;
  legsGeo: THREE.PlaneGeometry;
}

/**
 * Reusable Hybrid 2.5D Seated Character:
 *  - Upper Body (2D Bézier head + torso + arms + badge, cleanly cut at waist/seat line y = 736):
 *    sits DEEP BACK inside the sculpted 3D chair (z = -0.06, reclined -5°), with 3D armrests wrapping forward!
 *  - Lower Body (TRUE 3D Matte-Black Seated Legs — `SeatedLegs3D`):
 *    3D thighs rest ON TOP of the 3D seat cushion -> smooth 3D knees -> tapered 3D shins hanging OFF
 *    the chair's front bolster -> 3D sneakers planted flat on the floor!
 */
const SeatedArenaChar: React.FC<{
  position: [number, number, number];
  yaw: number;
  cardMat: THREE.Material;
  lapMat?: THREE.Material;
  geos: FoldedSeatGeos;
  chairMats: ArenaChairMatSet;
  shadowTex: THREE.Texture;
  camPos: [number, number, number];
  theme?: "arena_blue" | "spotlight_white";
  micsRed?: boolean;
  scaleX?: number;
  children?: React.ReactNode;
}> = ({
  position,
  yaw,
  cardMat,
  geos,
  chairMats,
  shadowTex,
  camPos,
  theme = "arena_blue",
  micsRed = false,
  scaleX = 1.0,
  children,
}) => {
  const microYaw = clampedSeatCardYaw(position, yaw, camPos);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Full-depth sculpted 3D chair */}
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

      {/* SIMPLIFIED SLIM TAPERED-RECTANGLE 3D BLACK LEGS */}
      <SeatedLegs3D mats={chairMats} scaleX={scaleX} />

      {/* 2D UPPER BODY ONLY (cleanly cut at seat height y = 736, seated flush on y = 0.345 cushion!) */}
      <mesh
        position={[0, 1.032, -0.055]}
        rotation={[-0.085, microYaw * 0.5, 0]}
        scale={[scaleX, 1, 1]}
        geometry={geos.upperGeo}
        material={cardMat}
        layers={NOINK}
      />

      {children}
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
      // ONE CONTINUOUS SILKY CRANE-UP CAMERA MOVE (1.08s -> 2.49s, ZERO CUT!)
      // Starts low behind foreground seated contestant's green-lit chair back -> smoothly cranes UP & BACK
      // revealing glowing white ring, A/B/C/D floor letters, packed far-side curved tiers & TEILNEHMER: 101!
      const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 2.2);
      return {
        pos: [lerp(-0.42, 0.0, ease), lerp(1.58, 10.6, ease), lerp(6.85, 10.35, ease)],
        look: [lerp(-0.15, 0.0, ease), lerp(1.42, 0.85, ease), lerp(-3.8, -1.6, ease)],
        fov: lerp(44, 52, ease),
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
        pos: [lerp(-2.2, 1.6, smoothstep(p)), 1.52, 1.55],
        look: [lerp(-2.0, 1.8, smoothstep(p)), 1.38, 4.5],
        fov: 38,
      };
    case "s06b_fighter_loom":
      return withHandheld(
        {
          pos: [1.55, lerp(1.38, 1.55, smoothstep(p)), lerp(2.25, 2.85, smoothstep(p))],
          look: [1.55, 1.48, 4.5],
          fov: 34,
        },
        t,
        0.02
      );
    case "s07_no_flinch":
      return {
        pos: [2.15, 1.62, 3.55],
        look: [-1.15, 1.38, 4.45],
        fov: 39,
      };
    case "s08_crying_woman":
      return withHandheld(
        {
          pos: [-1.55, 1.48, lerp(2.75, 3.05, smoothstep(p))],
          look: [-1.55, 1.44, 4.5],
          fov: 33,
        },
        t,
        0.012
      );
    case "s09_turn_away":
      return {
        pos: [-2.15, 1.56, 3.65],
        look: [1.05, 1.42, 4.5],
        fov: 38,
      };
    case "s10_businessman_phone":
      return {
        pos: [lerp(0.15, 0.35, smoothstep(p)), 1.48, 2.28],
        look: [0.22, 1.38, 4.5],
        fov: 36,
      };
    case "s11_phone_bribe":
      return {
        pos: [0.22, 1.46, lerp(3.38, 3.54, smoothstep(p))],
        look: [0.22, 1.46, 4.25],
        fov: 34,
      };
    case "s12_no_bite":
      return {
        pos: [0.95, 1.54, 3.55],
        look: [1.55, 1.42, 4.5],
        fov: 36,
      };

    // ================= ACT 3 — 18 STUNDEN SPÄTER & LUKAS =================
    case "s13_18h_timelapse":
      return {
        pos: [lerp(-1.2, 1.0, p), 9.1, lerp(8.4, 7.8, p)],
        look: [0, 0.3, -0.5],
        fov: 48,
      };
    case "s14_31_left":
      return {
        pos: [0.25, 3.52, lerp(2.55, 2.05, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 43,
      };
    case "s15_exhausted_wait":
      return {
        pos: [lerp(-2.6, -1.8, smoothstep(p)), 1.52, 2.35],
        look: [-2.1, 1.36, 4.5],
        fov: 37,
      };
    case "s16_lukas_corner":
      return {
        pos: [lerp(-4.0, -4.55, smoothstep(p)), 1.46, 1.8],
        look: [-6.1, 1.38, 1.8],
        fov: 38,
      };
    case "s17_lukas_reads_rules":
      return {
        pos: [-4.95, 1.62, 1.25],
        look: [-8.6, 2.55, 1.8],
        fov: 44,
      };
    case "s18_lukas_detail":
      return {
        pos: [lerp(-7.15, -7.02, smoothstep(p)), 1.48, 1.8],
        look: [-6.1, 1.46, 1.8],
        fov: 32,
      };
    case "s19_rule_whip":
      return {
        pos: [lerp(-6.2, -6.7, smoothstep(p)), 2.82, 1.8],
        look: [-8.6, 2.82, 1.8],
        fov: lerp(38, 30, smoothstep(p)),
      };
    case "s20_rule_yellow":
      return {
        pos: [-6.7, 2.86, 1.8],
        look: [-8.6, 2.86, 1.8],
        fov: lerp(30, 28, smoothstep(p)),
      };
    case "s21_rule_red":
      return {
        pos: [-6.7, 2.74, 1.8],
        look: [-8.6, 2.74, 1.8],
        fov: lerp(28, 25.5, smoothstep(p)),
      };

    // ================= ACT 4 — DIE ERKENNTNIS & DER GANG INS ZENTRUM =================
    case "s22_lukas_back_turn":
      return {
        pos: [-5.15, 1.54, 1.8],
        look: [-8.6, 2.0, 1.8],
        fov: 36,
      };
    case "s23_lukas_smirk":
      return {
        pos: [lerp(-4.85, -5.05, smoothstep(p)), 1.52, 1.8],
        look: [-6.1, 1.5, 1.8],
        fov: 32,
      };
    case "s24_lukas_ots_hall":
      return {
        pos: [lerp(-6.95, -6.55, smoothstep(p)), 1.58, 1.55],
        look: [2.2, 1.35, 3.8],
        fov: 40,
      };
    case "s25a_clock_10m":
      return {
        pos: [0, 3.62, lerp(2.45, 2.05, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 43,
      };
    case "s25b_lukas_stands":
      return {
        pos: [-4.45, lerp(1.42, 1.56, smoothstep(p)), 1.8],
        look: [-6.1, lerp(1.38, 1.52, smoothstep(p)), 1.8],
        fov: 37,
      };
    case "s26_walk_aisle":
      return {
        pos: [lerp(-3.2, -1.6, smoothstep(p)), 1.68, 3.85],
        look: [lerp(-4.6, -1.8, smoothstep(p)), 1.35, 1.4],
        fov: 42,
      };
    case "s27_top_circle_3m":
      return {
        pos: [0, 7.6, 4.9],
        look: [0, 0.3, 0],
        fov: 46,
      };
    case "s28_pull_paper":
      return {
        pos: [0, 1.52, lerp(-2.05, -1.82, smoothstep(p))],
        look: [0, 1.42, 0],
        fov: 35,
      };
    case "s29_macro_write":
      return {
        pos: [0, 2.25, -4.65],
        look: [0, 2.25, -5.8],
        fov: 44,
      };
    case "s30_raise_sheet":
      return {
        pos: [0.52, 1.62, -1.25],
        look: [0, 1.65, 4.5],
        fov: 42,
      };

    // ================= ACT 5 — DIE 12-MANN-FALLE & DAS RÄTSEL-ENDE =================
    case "s31_12_read":
      return {
        pos: [0.18, 1.68, -1.75],
        look: [0, 1.55, 4.5],
        fov: 44,
      };
    case "s32_hall_freeze":
      return {
        pos: [0, 1.56, 2.15],
        look: [0, 1.45, 4.5],
        fov: 38,
      };
    case "s33_12_shout": {
      const shake = p > 0.42 ? Math.sin(t * 85) * 0.035 : 0;
      return {
        pos: [shake, 1.56 + shake * 0.5, lerp(2.15, 2.55, smoothstep(p))],
        look: [0, 1.45, 4.5],
        fov: lerp(38, 35, smoothstep(p)),
      };
    }
    case "s34_crimson_shock":
      return withHandheld(
        {
          pos: [0, 1.56, 2.55],
          look: [0, 1.45, 4.5],
          fov: 35,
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
        pos: [0, 3.62, lerp(2.45, 2.05, smoothstep(p))],
        look: [0, 3.62, -7.6],
        fov: 43,
      };
    case "s36_lukas_silent_smile":
      return {
        pos: [0, 1.56, lerp(1.95, 1.65, smoothstep(p))],
        look: [0, 1.50, 0],
        fov: 34,
      };
    case "s37_riddle_question":
      return {
        pos: [0, 2.25, lerp(-4.52, -4.78, smoothstep(p))],
        look: [0, 2.25, -5.8],
        fov: 43,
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
  { x: -4.1, y: 0, z: 2.0, yaw: Math.PI * 0.5, num: "24", seed: 24, survives18h: false, in12Trap: false },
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
  const hideArenaChars = isSpotlightShot || isMacroPaperShot || isDoorShot || isMacroMicShot;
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
  const phoneBundle = useMemo(() => makeScreenTex(512, 896), []);
  const macroPaperBundle = useMemo(() => makeScreenTex(1024, 1024), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const chairMats = useArenaChairMaterials();
  const foldedGeos = useMemo<FoldedSeatGeos>(() => ({
    upperGeo: makeSlicedPlaneGeo(1.12, 1.38, 0.264, 1.0),
    legsGeo: makeSlicedPlaneGeo(1.12, 0.465, 0.015, 0.238),
  }), []);
  useEffect(() => {
    return () => {
      foldedGeos.upperGeo.dispose();
      foldedGeos.legsGeo.dispose();
    };
  }, [foldedGeos]);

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
  const megaMode: MegaWallMode =
    isSpotlightShot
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
  drawArenaRibbon(ribbonBundle, ribbonCount, ribbonClock, isCrimson);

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

  // Persistent LiveCharCards for Hero & Cast
  const lukasCard = useMemo(() => createLiveCharCard(LUKAS_101_CFG, 0.14, true), []);
  const fighterCard = useMemo(() => createLiveCharCard(FIGHTER_4_CFG, 0.12, true), []);
  const womanCard = useMemo(() => createLiveCharCard(CRYING_WOMAN_CFG, 0.14, true), []);
  const bizCard = useMemo(() => createLiveCharCard(BUSINESSMAN_9_CFG, 0.14, true), []);
  const exhaustedCard = useMemo(() => createLiveCharCard(EXHAUSTED_78_CFG, 0.12, true), []);
  const watcherCard = useMemo(() => createLiveCharCard(WATCHER_31_CFG, 0.12, true), []);
  const lone74Card = useMemo(() => createLiveCharCard(makeArenaContestant(74), 0.14, true), []);
  const shadow67Card = useMemo(() => createLiveCharCard(makeArenaContestant(67), 0.04, true), []);
  const crowdCards = useMemo(
    () => HERO_CROWD_SLOTS.map((s) => createLiveCharCard(makeArenaContestant(s.seed), 0.14, true)),
    []
  );
  const farCrowdCards = useMemo(
    () => FAR_CROWD_SLOTS.map((s) => createLiveCharCard(makeArenaContestant(s.seed), 0.14, true)),
    []
  );

  // Horizontal 3D lap/thigh materials matched 1:1 to each seated character's pants & top!
  const lapMats = useMemo(() => {
    return {
      lukas: createSeatedLapMaterial(LUKAS_101_CFG),
      fighter: createSeatedLapMaterial(FIGHTER_4_CFG),
      woman: createSeatedLapMaterial(CRYING_WOMAN_CFG),
      biz: createSeatedLapMaterial(BUSINESSMAN_9_CFG),
      exhausted: createSeatedLapMaterial(EXHAUSTED_78_CFG),
      watcher: createSeatedLapMaterial(WATCHER_31_CFG),
      lone74: createSeatedLapMaterial(makeArenaContestant(74)),
      shadow67: createSeatedLapMaterial(makeArenaContestant(67)),
      crowd: HERO_CROWD_SLOTS.map((s) => createSeatedLapMaterial(makeArenaContestant(s.seed))),
      farCrowd: FAR_CROWD_SLOTS.map((s) => createSeatedLapMaterial(makeArenaContestant(s.seed))),
    };
  }, []);

  useEffect(() => {
    return () => {
      lukasCard.dispose();
      fighterCard.dispose();
      womanCard.dispose();
      bizCard.dispose();
      exhaustedCard.dispose();
      watcherCard.dispose();
      lone74Card.dispose();
      shadow67Card.dispose();
      crowdCards.forEach((c) => c.dispose());
      farCrowdCards.forEach((c) => c.dispose());
      [
        lapMats.lukas,
        lapMats.fighter,
        lapMats.woman,
        lapMats.biz,
        lapMats.exhausted,
        lapMats.watcher,
        lapMats.lone74,
        lapMats.shadow67,
        ...lapMats.crowd,
        ...lapMats.farCrowd,
      ].forEach((b) => {
        b.tex.dispose();
        b.mat.dispose();
      });
    };
  }, [lukasCard, fighterCard, womanCard, bizCard, exhaustedCard, watcherCard, lone74Card, shadow67Card, crowdCards, farCrowdCards, lapMats]);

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
    lukasExpr = p > 0.35 ? "shock" : "suspicious";
  } else if (shot === "s22_lukas_back_turn") {
    lukasYaw = -Math.PI * 0.5;
    lukasPosture = "standing";
    lukasExpr = "neutral";
  } else if (shot === "s23_lukas_smirk") {
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "standing";
    lukasExpr = p > 0.32 ? "warm_smirk" : "suspicious";
  } else if (shot === "s24_lukas_ots_hall") {
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "standing";
    lukasExpr = "warm_smirk";
  } else if (shot === "s25b_lukas_stands") {
    lukasPosture = p > 0.38 ? "standing" : "seated";
    lukasExpr = "suspicious";
  } else if (shot === "s26_walk_aisle") {
    lukasPos = [lerp(-5.1, -1.6, smoothstep(p)), 0, lerp(1.8, 0.8, smoothstep(p))];
    lukasYaw = Math.PI * 0.5;
    lukasPosture = "standing";
    lukasExpr = "deadpan";
    lukasWalk = p * 2.2;
  } else if (shot === "s27_top_circle_3m") {
    lukasPos = [lerp(-1.4, 0, smoothstep(p)), 0, lerp(0.5, 0, smoothstep(p))];
    lukasYaw = p > 0.72 ? 0 : Math.PI * 0.5;
    lukasPosture = "standing";
    lukasWalk = p < 0.72 ? (p / 0.72) * 1.4 : 0;
  } else if (shot === "s28_pull_paper") {
    lukasPos = [0, 0, 0];
    lukasYaw = Math.PI; // Facing camera at -z
    lukasPosture = "standing";
    lukasArm = "hold_clipboard";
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
    lukasExpr = p > 0.52 ? "warm_smirk" : "deadpan";
  }

  const lukasView = autoViewFromCamera(lukasPos, lukasYaw, camPose.pos, 1.82);
  const lukasMotion = composeCharMotion(
    idlePersonality(t, shot === "s23_lukas_smirk" || shot === "s36_lukas_silent_smile" ? "confident" : "calm", 101),
    beatStartle(t - (S12.s18_lukas_detail[0] + 0.35), 0.72),
    beatNod(t - (S12.s23_lukas_smirk[0] + 0.45), 1, 0.75, 0.55),
    beatDoubleBlink(t - (S12.s16_lukas_corner[0] + 1.2))
  );
  updateArenaCharCard(
    lukasCard,
    {
      expr: lukasExpr,
      armPose: lukasArm,
      posture: lukasPosture,
      view: shot === "s26_walk_aisle" ? "profile" : lukasView.view,
      facing: shot === "s26_walk_aisle" ? 1 : lukasView.facing,
      cameraYaw: lukasView.cameraYaw,
      cameraPitch: lukasView.cameraPitch,
      walkPhase: lukasWalk,
      ...lukasMotion,
    } satisfies DrawCharOpts,
    "101"
  );

  // === UPDATE ACT 2 KEY CHARACTERS (Fighter #4, Crying Woman #27, Businessman #9) ===
  const fighterPos: [number, number, number] = [1.55, 0, 4.5];
  const fighterView = autoViewFromCamera(fighterPos, Math.PI, camPose.pos, 1.92);
  const fighterLoom = shot === "s06b_fighter_loom";
  const fighterStanding = fighterLoom && p > 0.22;
  const fighterMotion = composeCharMotion(
    idlePersonality(t, fighterLoom ? "nervous" : "calm", 4),
    beatLeanIn(t - (S12.s06b_fighter_loom[0] + 0.2), 1.4, 1, 0.85),
    beatHeadShake(t - (S12.s12_no_bite[0] + 0.25), 1, 0.65)
  );
  updateArenaCharCard(
    fighterCard,
    {
      expr: fighterLoom ? "angry_scowl" : "deadpan",
      armPose: fighterLoom ? "shove_both" : "idle",
      posture: fighterStanding ? "standing" : "seated",
      view: fighterView.view,
      facing: fighterView.facing,
      cameraPitch: fighterView.cameraPitch,
      walkPhase: 0,
      ...fighterMotion,
    } satisfies DrawCharOpts,
    "4"
  );

  const womanPos: [number, number, number] = [-1.55, 0, 4.5];
  const womanView = autoViewFromCamera(womanPos, Math.PI, camPose.pos, 1.72);
  const isCrying = shot === "s08_crying_woman" || shot === "s09_turn_away";
  updateArenaCharCard(
    womanCard,
    {
      expr: isCrying ? "sad_plead" : "nervous",
      armPose: isCrying ? "plead" : "idle",
      posture: "seated",
      view: womanView.view,
      facing: womanView.facing,
      cameraPitch: womanView.cameraPitch,
      walkPhase: 0,
      ...idlePersonality(t, isCrying ? "nervous" : "calm", 27),
      headTilt: isCrying ? Math.sin(t * 12) * 0.055 : 0,
    } satisfies DrawCharOpts,
    "27"
  );
  if (shot === "s08_crying_woman") {
    drawCryingTears(womanCard, t);
  }

  const bizPos: [number, number, number] = [0.22, 0, 4.5];
  const bizView = autoViewFromCamera(bizPos, Math.PI, camPose.pos, 1.80);
  const bizShouting =
    (shot === "s33_12_shout" && p > 0.42) || shot === "s34_crimson_shock";
  const bizFrozen = shot === "s32_hall_freeze";
  updateArenaCharCard(
    bizCard,
    {
      expr: bizShouting
        ? "furious_shout"
        : bizFrozen
        ? "shock"
        : shot === "s10_businessman_phone" || shot === "s11_phone_bribe"
        ? "warm_smirk"
        : "deadpan",
      armPose: shot === "s10_businessman_phone" || shot === "s11_phone_bribe" ? "hold_phone" : "idle",
      posture: "seated",
      view: bizView.view,
      facing: bizView.facing,
      cameraPitch: bizView.cameraPitch,
      walkPhase: 0,
      ...(bizFrozen ? idlePersonality(t, "frozen", 9) : idlePersonality(t, "calm", 9)),
    } satisfies DrawCharOpts,
    "9"
  );

  // Exhausted #78 (Act 3 Shot #15)
  const exPos: [number, number, number] = [-2.1, 0, 4.5];
  const exView = autoViewFromCamera(exPos, Math.PI, camPose.pos, 1.76);
  const exMotion = composeCharMotion(
    idlePersonality(t, "nervous", 78),
    beatSigh(t - (S12.s15_exhausted_wait[0] + 0.5), 1.0),
    eyeSaccade(t, [
      { t: S12.s15_exhausted_wait[0] + 0.3, x: -0.7, y: 0.1 },
      { t: S12.s15_exhausted_wait[0] + 1.1, x: 0.7, y: 0.0 },
    ])
  );
  updateArenaCharCard(
    exhaustedCard,
    {
      expr: "nervous",
      armPose: "idle",
      posture: "seated",
      view: exView.view,
      facing: exView.facing,
      cameraPitch: exView.cameraPitch,
      walkPhase: 0,
      ...exMotion,
    } satisfies DrawCharOpts,
    "78"
  );

  // Aisle Watcher #31 (Act 4 Shot #26)
  const watchPos: [number, number, number] = [-3.9, 0, 2.55];
  const watchView = autoViewFromCamera(watchPos, Math.PI * 0.4, camPose.pos, 1.78);
  updateArenaCharCard(
    watcherCard,
    {
      expr: "suspicious",
      armPose: "idle",
      posture: "seated",
      view: watchView.view,
      facing: watchView.facing,
      cameraPitch: watchView.cameraPitch,
      walkPhase: 0,
      ...idlePersonality(t, "calm", 31),
      lookX: shot === "s26_walk_aisle" ? lerp(-0.5, 0.7, p) : 0,
    } satisfies DrawCharOpts,
    "31"
  );

  // Spotlight Lone #74 (in sculpted 3D spotlight-white theater chair!) & Shadow #67 (Act 1 Shot #04c)
  if (isSpotlightShot) {
    updateArenaCharCard(
      lone74Card,
      {
        expr: "nervous",
        armPose: "idle",
        posture: "seated",
        view: "front",
        facing: 1,
        walkPhase: 0,
        ...idlePersonality(t, "nervous", 74),
      } satisfies DrawCharOpts,
      "74"
    );
    updateArenaCharCard(
      shadow67Card,
      {
        expr: "deadpan",
        armPose: "idle",
        posture: "seated",
        view: "front",
        facing: 1,
        walkPhase: 0,
        ...idlePersonality(t, "calm", 67),
      } satisfies DrawCharOpts,
      "67"
    );
  }

  // Update Foreground & Side Crowd Slots (seated in real sculpted 3D ArenaChair3D meshes!)
  HERO_CROWD_SLOTS.forEach((slot, i) => {
    const visible = !isAfter18h || slot.survives18h;
    if (!visible) return;
    const isFrozen = shot === "s32_hall_freeze";
    const isShouting =
      ((shot === "s33_12_shout" && p > 0.42) || shot === "s34_crimson_shock") && slot.in12Trap;
    const isTurningAway = shot === "s09_turn_away";
    const slotView = autoViewFromCamera([slot.x, slot.y, slot.z], slot.yaw, camPose.pos, 1.76);
    updateArenaCharCard(
      crowdCards[i],
      {
        expr: isShouting
          ? i % 2 === 0
            ? "furious_shout"
            : "awe_gasp"
          : isFrozen
          ? "shock"
          : shot === "s31_12_read"
          ? "suspicious"
          : "deadpan",
        armPose: "idle",
        posture: "seated",
        view: isTurningAway ? "profile" : slotView.view,
        facing: isTurningAway ? (i % 2 === 0 ? 1 : -1) : slotView.facing,
        cameraPitch: slotView.cameraPitch,
        walkPhase: 0,
        ...(isFrozen ? idlePersonality(t, "frozen", slot.seed) : idlePersonality(t, "calm", slot.seed)),
      } satisfies DrawCharOpts,
      slot.num
    );
  });

  // Update Far-Side Crowd Slots (visible in wide crane/overhead arena shots!)
  const showFarCrowd =
    shot === "s01b_arena_crane" || shot === "s13_18h_timelapse" || shot === "s27_top_circle_3m";
  if (showFarCrowd) {
    FAR_CROWD_SLOTS.forEach((slot, i) => {
      if (isAfter18h && !slot.survives18h) return;
      const sv = autoViewFromCamera([slot.x, slot.y, slot.z], slot.yaw, camPose.pos, 1.76);
      updateArenaCharCard(
        farCrowdCards[i],
        {
          expr: "deadpan",
          armPose: "idle",
          posture: "seated",
          view: sv.view,
          facing: sv.facing,
          cameraPitch: sv.cameraPitch,
          walkPhase: 0,
          ...idlePersonality(t, "calm", slot.seed),
        } satisfies DrawCharOpts,
        slot.num
      );
    });
  }

  // Blast door opening animation (Shot #01a: starts half-open 0.52 matching ref 00s -> slams shut by p = 0.72!)
  const doorOpen = shot === "s01a_doors_slam" ? Math.max(0, 1 - smoothstep(p / 0.72)) * 0.52 : 0;

  // Held Paper height in Shot #30 & #31
  const paperLiftY = shot === "s30_raise_sheet" ? lerp(1.15, 2.08, smoothstep(p)) : 2.08;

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
        intensity={isSpotlightShot ? 0.25 : isCrimson ? 1.8 : 2.2}
        distance={16}
        decay={2}
        color={isCrimson ? "#ff3838" : "#5ca2ff"}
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
        showEmptyBgChairs={isAfter18h}
      />

      {/* === HERO LUKAS (#101) — Seated in 3-Plane Folded 3D Chair OR Standing/Walking === */}
      {!hideArenaChars && (
        lukasPosture === "seated" ? (
          <SeatedArenaChar
            position={lukasPos}
            yaw={lukasYaw}
            cardMat={lukasCard.mat}
            lapMat={lapMats.lukas.mat}
            geos={foldedGeos}
            chairMats={chairMats}
            shadowTex={shadowTex}
            camPos={camPose.pos}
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
              <mesh
                position={[0, 0.95, 0]}
                rotation={[lukasView.cardPitchX, lukasView.cardYawY, 0]}
                material={lukasCard.mat}
                layers={NOINK}
              >
                <planeGeometry args={[1.22, 2.02]} />
              </mesh>
              {/* Held white sheet of paper in Shots #28, #30, #31 */}
              {(shot === "s28_pull_paper" || shot === "s30_raise_sheet" || shot === "s31_12_read") && (
                <mesh
                  position={[
                    0,
                    shot === "s28_pull_paper" ? 1.12 : paperLiftY,
                    shot === "s28_pull_paper" ? -0.32 : 0.22,
                  ]}
                  layers={NOINK}
                >
                  <planeGeometry args={[0.72, 0.56]} />
                  <meshStandardMaterial color="#f5f6fa" roughness={0.85} side={THREE.DoubleSide} />
                </mesh>
              )}
            </group>
          </>
        )
      )}

      {/* === KEY ACT 2 & ACT 3/4 CHARACTERS (3-Plane Folded 3D Seated Rig!) === */}
      {!hideArenaChars && (
        <>
          {/* Fighter #4 */}
          {!isAfter18h && (
            fighterStanding ? (
              <>
                <ArenaChair3D position={fighterPos} rotationY={Math.PI} mats={chairMats} micsRed={micsRed} />
                <group position={[fighterPos[0], 0, fighterPos[2] - 0.35]}>
                  <mesh
                    position={[0, 1.02, 0]}
                    rotation={[fighterView.cardPitchX, fighterView.cardYawY, 0]}
                    material={fighterCard.mat}
                    layers={NOINK}
                  >
                    <planeGeometry args={[1.38, 2.12]} />
                  </mesh>
                </group>
              </>
            ) : (
              <SeatedArenaChar
                position={fighterPos}
                yaw={Math.PI}
                cardMat={fighterCard.mat}
                lapMat={lapMats.fighter.mat}
                geos={foldedGeos}
                chairMats={chairMats}
                shadowTex={shadowTex}
                camPos={camPose.pos}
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
              cardMat={womanCard.mat}
              lapMat={lapMats.woman.mat}
              geos={foldedGeos}
              chairMats={chairMats}
              shadowTex={shadowTex}
              camPos={camPose.pos}
              micsRed={micsRed}
            />
          )}

          {/* Businessman #9 + Glowing Smartphone in Shot #11 */}
          <SeatedArenaChar
            position={bizPos}
            yaw={Math.PI}
            cardMat={bizCard.mat}
            lapMat={lapMats.biz.mat}
            geos={foldedGeos}
            chairMats={chairMats}
            shadowTex={shadowTex}
            camPos={camPose.pos}
            micsRed={micsRed}
          >
            {shot === "s11_phone_bribe" && (
              <group position={[0, 1.46 + Math.sin(t * 4) * 0.015, 0.38]}>
                <mesh position={[0, 0, 0.02]}>
                  <boxGeometry args={[0.42, 0.72, 0.035]} />
                  <meshStandardMaterial color="#121828" roughness={0.35} metalness={0.6} />
                </mesh>
                <mesh position={[0, 0, 0.04]} layers={NOINK}>
                  <planeGeometry args={[0.37, 0.65]} />
                  <meshBasicMaterial map={phoneBundle.tex} toneMapped={false} />
                </mesh>
              </group>
            )}
          </SeatedArenaChar>

          {/* Exhausted #78 */}
          {isAfter18h && (
            <SeatedArenaChar
              position={exPos}
              yaw={Math.PI}
              cardMat={exhaustedCard.mat}
              lapMat={lapMats.exhausted.mat}
              geos={foldedGeos}
              chairMats={chairMats}
              shadowTex={shadowTex}
              camPos={camPose.pos}
              micsRed={micsRed}
            />
          )}

          {/* Aisle Watcher #31 */}
          {isAfter18h && (
            <SeatedArenaChar
              position={watchPos}
              yaw={Math.PI * 0.4}
              cardMat={watcherCard.mat}
              lapMat={lapMats.watcher.mat}
              geos={foldedGeos}
              chairMats={chairMats}
              shadowTex={shadowTex}
              camPos={camPose.pos}
              micsRed={micsRed}
            />
          )}

          {/* Curved Tier Crowd Contestants (every occupied seat uses the 3-Plane Folded 3D Seated Rig!) */}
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
                cardMat={crowdCards[i].mat}
                lapMat={lapMats.crowd[i].mat}
                geos={foldedGeos}
                chairMats={chairMats}
                shadowTex={shadowTex}
                camPos={camPose.pos}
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
                  cardMat={farCrowdCards[i].mat}
                  lapMat={lapMats.farCrowd[i].mat}
                  geos={foldedGeos}
                  chairMats={chairMats}
                  shadowTex={shadowTex}
                  camPos={camPose.pos}
                  micsRed={micsRed}
                />
              );
            })}
        </>
      )}

      {/* === ACT 1 SHOT #04c SPOTLIGHT LONE #74 (3-Plane Folded White 3D Chair!) & SHADOW #67 === */}
      {isSpotlightShot && (
        <>
          <SeatedArenaChar
            position={[0, 0, -2.1]}
            yaw={0}
            cardMat={lone74Card.mat}
            lapMat={lapMats.lone74.mat}
            geos={foldedGeos}
            chairMats={chairMats}
            shadowTex={shadowTex}
            camPos={camPose.pos}
            theme="spotlight_white"
            micsRed={false}
          />
          {/* Darkened foreground shadowed contestant #67 seated in arena-blue 3D chair */}
          <SeatedArenaChar
            position={[-0.58, 0, 0.85]}
            yaw={0}
            cardMat={shadow67Card.mat}
            lapMat={lapMats.shadow67.mat}
            geos={foldedGeos}
            chairMats={chairMats}
            shadowTex={shadowTex}
            camPos={camPose.pos}
            theme="arena_blue"
            micsRed={false}
          />
        </>
      )}

      {/* === MACRO PAPER STAGE FOR SHOT #29 (WRITING LINE) & SHOT #37 (ICONIC RED "?") === */}
      {isMacroPaperShot && (
        <group position={[0, 2.25, -5.8]}>
          {/* In Shot #37, Lukas peeks cleanly above & below the held white sheet! */}
          {shot === "s37_riddle_question" && (
            <mesh position={[0, -0.08, -0.18]} material={lukasCard.mat} layers={NOINK}>
              <planeGeometry args={[1.45, 2.4]} />
            </mesh>
          )}
          <mesh position={[0, 0, 0]} layers={NOINK}>
            <planeGeometry args={[shot === "s29_macro_write" ? 1.15 : 0.92, shot === "s29_macro_write" ? 1.75 : 0.96]} />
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

  // Move subtitles cleanly to top safe zone during Rule Board highlights, Phone Bribe, Macro Writing & Riddle "?"!
  const subTop =
    shot === "s11_phone_bribe" ||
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
