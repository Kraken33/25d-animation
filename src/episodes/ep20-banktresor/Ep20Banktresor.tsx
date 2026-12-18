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
import wordsData from "../../../episodes/ep20-banktresor/voice/words.json";
import { EP20_CAST } from "./cast";
import {
  activeShot20,
  B20,
  createEp20Screens,
  isSubTop20,
  paintCaseTag,
  paintChuteTimer,
  paintPhoneCctv,
  paintScannerTablet,
  paintUvBanknote,
  paintVaultHeader,
  paintVaultMainLed,
  shotProgress20,
  type ShotKey20,
} from "./screens";
import {
  CHUTE_ORIGIN_X,
  ChuteSet,
  GARAGE_ORIGIN_X,
  SunlitGarageSet,
  useVaultMaterials,
  VaultRoomSet,
} from "./VaultWorld";

export const EP20_FRAMES = B20.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/**
 * Character card indices in EP20_CAST:
 *   0: Lukas (with backpack, Act 1 – Act 2 s12)
 *   1: Lukas (no bag, Act 2 s12 – Act 5)
 *   2: Viktor (Boss)
 *   3: Marco (Muscle)
 *   4: Nina (Hacker)
 *   5: Tobias (Safecracker)
 */
const CHAR_SCALES = [0.98, 0.98, 1.04, 1.05, 0.95, 0.99] as const;

/** Deterministic floating dust motes (zero Math.random!) */
const DUST_COUNT = 52;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 157.3 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 11.5,
    y: 0.4 + h(2) * 4.4,
    z: (h(3) - 0.5) * 10.5,
    sp: 0.20 + h(4) * 0.38,
    ph: h(5) * Math.PI * 2,
  };
});

/**
 * Macro 3D Prop: Tiny Matte-Black Wireless Key Fob + Rig-Native Round Black-Ink Paw (`#1d1126`, zero wrist/fingers!).
 * Used in Act 5 `s42` when Lukas clicks the remote to pop the €10M trunk.
 */
const KeyFobMacroProp: React.FC<{ pos: [number, number, number]; clickAmt: number }> = ({
  pos,
  clickAmt,
}) => {
  const pressed = clickAmt > 0.45;
  const pawY = lerp(0.16, 0.048, clamp01((clickAmt - 0.12) / 0.35));
  return (
    // Tilted cleanly toward the -Z camera so top chrome bezel, glowing buttons & black-ink paw read razor-sharp!
    <group position={pos} rotation={[-1.12, 0.12, -0.06]}>
      {/* Sleek matte-black key fob shell */}
      <mesh castShadow>
        <boxGeometry args={[0.24, 0.07, 0.42]} />
        <meshStandardMaterial color="#1f2735" roughness={0.32} metalness={0.48} />
      </mesh>
      {/* Brushed chrome bezel ring */}
      <mesh position={[0, 0.036, 0]}>
        <boxGeometry args={[0.20, 0.012, 0.36]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.85} />
      </mesh>
      {/* Button 1 (Trunk unlock - glows emerald when pressed!) */}
      <mesh position={[0, pressed ? 0.034 : 0.048, -0.07]}>
        <cylinderGeometry args={[0.048, 0.052, 0.025, 18]} />
        <meshStandardMaterial
          color={pressed ? "#4ade80" : "#334155"}
          emissive={pressed ? "#22c55e" : "#000000"}
          emissiveIntensity={pressed ? 1.5 : 0}
        />
      </mesh>
      {/* Button 2 (Vault remote lock - crimson dot) */}
      <mesh position={[0, 0.046, 0.08]}>
        <cylinderGeometry args={[0.044, 0.048, 0.022, 18]} />
        <meshStandardMaterial color="#b91c1c" emissive="#dc2626" emissiveIntensity={1.1} />
      </mesh>
      {/* Metal keyring loop */}
      <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.055, 0.014, 10, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.88} />
      </mesh>
      {/* Rig-native round black-ink circle paw (#1d1126, zero wrist/fingers!) pressing the button */}
      <mesh position={[0.035, pawY, -0.07]}>
        <sphereGeometry args={[0.062, 20, 20]} />
        <meshStandardMaterial color="#1d1126" roughness={0.9} />
      </mesh>
    </group>
  );
};

/**
 * Macro 3D Prop: Lukas's Smartphone displaying Live Vault CCTV Feed (`TRESOR VERRIEGELT`).
 * Oriented cleanly toward the -Z camera (rotation.y = Math.PI)!
 */
const SmartphoneCctvProp: React.FC<{
  pos: [number, number, number];
  tex: THREE.CanvasTexture;
}> = ({ pos, tex }) => (
  <group position={pos} rotation={[0.06, Math.PI - 0.08, -0.02]}>
    <mesh castShadow>
      <boxGeometry args={[0.42, 0.74, 0.042]} />
      <meshStandardMaterial color="#182030" roughness={0.28} metalness={0.72} />
    </mesh>
    <mesh position={[0, 0, 0.025]}>
      <planeGeometry args={[0.37, 0.66]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  </group>
);

function getCamPose20(shot: ShotKey20, p: number): CamPose {
  const sp = CAM_CURVES.heavy(p);
  const rush = CAM_CURVES.rushIn(p);

  switch (shot) {
    // ===================== ACT 1: 1-SECOND VAULT-DOOR HOOK & 10M PARADOX (s01–s09) =====================
    case "s01": {
      // Explosive 1-second hook! Low oblique interior angle staring toward the 40-ton steel vault door
      // as Lukas sprints cleanly through the WIDE-OPEN right gap BEFORE the massive door SLAMS shut at p=0.56!
      const slamEnv = p > 0.54 && p < 0.72 ? Math.sin(((p - 0.54) / 0.18) * Math.PI) : 0;
      const thumpY = -slamEnv * 0.05;
      const thumpX = Math.sin(p * 85) * slamEnv * 0.024;
      return {
        pos: [lerp(1.42, 1.18, rush) + thumpX, lerp(1.38, 1.32, rush) + thumpY, lerp(-1.18, -0.88, rush)],
        look: [lerp(0.05, -0.06, sp), lerp(1.42, 1.50, sp), -5.35],
        fov: lerp(58, 54, sp),
        roll: lerp(-0.016, 0.008, sp),
      };
    }

    case "s02": {
      // Oblique elevated 3/4 wide sweep across the entire high-security bank vault:
      // safe-deposit box walls, steel I-beams, central heist table w/ 10 cases, all 4 crew & green LED!
      return {
        pos: [lerp(-3.85, -3.05, sp), lerp(2.38, 2.16, sp), lerp(-4.25, -3.65, sp)],
        look: [lerp(0.05, 0.16, sp), lerp(1.44, 1.40, sp), lerp(1.05, 1.32, sp)],
        fov: lerp(58, 55, sp),
        roll: lerp(0.012, -0.006, sp),
      };
    }

    case "s03": {
      // Slick high 3/4 diagonal dolly gliding over all 10 numbered aluminum suitcases (#01-#10)
      return {
        pos: [lerp(-2.22, -0.68, sp), lerp(2.05, 1.82, sp), lerp(-1.05, -0.88, sp)],
        look: [lerp(0.08, 0.45, sp), lerp(0.95, 0.98, sp), 0.55],
        fov: lerp(46, 43, sp),
        roll: -0.014,
      };
    }

    case "s04": {
      // Oblique medium group shot framing ALL 4 accomplices (Marco, Viktor, Tobias & Nina) around the scanner!
      return {
        pos: [lerp(-2.15, -1.65, sp), lerp(1.78, 1.68, sp), lerp(-2.75, -2.35, sp)],
        look: [lerp(0.32, 0.48, sp), lerp(1.38, 1.35, sp), 1.42],
        fov: lerp(55, 51, sp),
        roll: 0.010,
      };
    }

    case "s05": {
      // COLOR SHOCK! Dramatic low-angle sweep upward as vault lights & giant wall LED flash BLOOD RED!
      return {
        pos: [lerp(-1.35, 0.35, rush), lerp(1.48, 2.02, rush), lerp(-1.25, -0.25, rush)],
        look: [0.0, lerp(2.85, 3.02, sp), 5.45],
        fov: lerp(56, 50, rush),
        roll: lerp(-0.020, 0.010, sp),
      };
    }

    case "s06": {
      // Razor-sharp hero macro on blazing red wall LED: FULL 9.000.000 € · 1 MILLION FEHLT · 10:00 edge-to-edge!
      return {
        pos: [lerp(0.10, -0.04, sp), 3.05, lerp(-1.55, -0.95, sp)],
        look: [0.0, 3.05, 5.41],
        fov: lerp(52, 48, sp),
        roll: 0.0,
      };
    }

    case "s07": {
      // Tight shocked CU on Nina bathed in crimson scanner glow
      return {
        pos: [lerp(1.02, 1.18, sp), 1.40, lerp(-0.18, -0.02, sp)],
        look: [2.35, 1.44, 1.18],
        fov: 38,
        roll: -0.012,
      };
    }

    case "s08": {
      // Predatory low-angle tight CU on Viktor (Boss) snapping his glare straight toward Lukas
      return {
        pos: [lerp(-0.38, -0.18, sp), 1.30, lerp(0.08, 0.24, sp)],
        look: [0.05, 1.50, 1.78],
        fov: 38,
        roll: 0.016,
      };
    }

    case "s09": {
      // Tight shocked reaction CU on Lukas with the locked 40-ton steel vault door & golden wheel behind him
      return {
        pos: [lerp(-0.78, -0.92, sp), 1.42, lerp(-0.62, -0.78, sp)],
        look: [-1.15, 1.44, -2.35],
        fov: 38,
        roll: -0.012,
      };
    }

    // ===================== ACT 2: SUSPICION & EMPTY SUITCASE #10 (s10–s19) =====================
    case "s10":
      return {
        pos: [lerp(-2.85, -2.35, sp), 1.72, lerp(-3.65, -3.15, sp)],
        look: [0.25, 1.32, 1.15],
        fov: 52,
        roll: 0.010,
      };
    case "s11":
      return {
        pos: [lerp(0.85, 0.55, sp), 1.46, lerp(1.15, 0.72, sp)],
        look: [-1.10, 1.38, -2.15],
        fov: 44,
        roll: -0.012,
      };
    case "s12":
      // Left-front diagonal showing BOTH Lukas leaning over the steel table AND his dumped empty black backpack!
      return {
        pos: [lerp(-3.25, -2.85, sp), 1.86, lerp(-2.35, -2.02, sp)],
        look: [-1.55, 1.08, -0.25],
        fov: 50,
        roll: 0.010,
      };
    case "s13":
      // Medium-tight shot of Lukas turning pockets out — with tiny Chekhov wireless key fob glinting at his hip!
      return {
        pos: [lerp(-0.68, -0.84, sp), 1.24, lerp(0.08, -0.10, sp)],
        look: [-1.52, 1.12, -1.65],
        fov: 44,
        roll: -0.010,
      };
    case "s14":
      return {
        pos: [lerp(-0.75, -0.92, sp), 1.44, lerp(-0.18, -0.34, sp)],
        look: [-1.55, 1.46, -1.65],
        fov: 38,
        roll: 0.008,
      };
    case "s15":
      return {
        pos: [lerp(-2.05, 0.85, sp), 2.25, lerp(-1.15, -0.95, sp)],
        look: [lerp(-0.45, 0.55, sp), 0.96, 0.55],
        fov: 48,
        roll: -0.012,
      };
    case "s16":
      return {
        pos: [lerp(1.52, 1.28, rush), lerp(1.56, 1.44, rush), lerp(-0.92, -0.62, rush)],
        look: [1.22, 0.98, 0.24],
        fov: lerp(44, 38, rush),
        roll: 0.014,
      };
    case "s17":
      // Top-down 60-deg contrast macro: empty #10 LEER! centered cleanly beside packed #09 & #05!
      return {
        pos: [1.14, 2.06, lerp(-0.62, -0.46, sp)],
        look: [1.14, 0.94, 0.24],
        fov: 44,
        roll: 0.0,
      };
    case "s18":
      // Centered furious CU on Viktor glaring straight at Lukas with 04:50 blazing behind him!
      return {
        pos: [lerp(-0.30, -0.15, sp), 1.38, lerp(-0.14, 0.04, sp)],
        look: [-0.15, 1.48, 1.52],
        fov: 38,
        roll: -0.014,
      };
    case "s19":
      return {
        pos: [lerp(-0.08, 0.06, sp), 3.05, lerp(-1.45, -0.92, sp)],
        look: [0.0, 3.05, 5.41],
        fov: 49,
        roll: 0.0,
      };

    // ===================== ACT 3: BLUE UV ANOMALY & RADIO RECEIVER (s20–s28) =====================
    case "s20":
      return {
        pos: [lerp(-1.95, -1.42, sp), 1.76, lerp(-1.28, -0.98, sp)],
        look: [-0.35, 1.66, 0.42],
        fov: 44,
        roll: -0.010,
      };
    case "s21":
      // Full edge-to-edge readable UV €500 macro showing empty watermark box + SPIELGELD! stamp!
      return {
        pos: [-0.35, 1.78, lerp(-0.98, -0.78, rush)],
        look: [-0.35, 1.78, 0.43],
        fov: lerp(46, 42, rush),
        roll: 0.008,
      };
    case "s22":
      return {
        pos: [lerp(-0.18, -0.32, sp), 1.46, lerp(-0.15, -0.30, sp)],
        look: [-1.05, 1.46, -1.45],
        fov: 38,
        roll: -0.014,
      };
    case "s23":
      // Slow macro pan across the UV bill's blank watermark box -> missing security thread -> SPIELGELD!
      return {
        pos: [lerp(-0.52, -0.22, sp), 1.78, -0.72],
        look: [lerp(-0.48, -0.24, sp), 1.78, 0.43],
        fov: 40,
        roll: 0.0,
      };
    case "s24":
      return {
        pos: [lerp(-2.35, -0.85, sp), 1.85, lerp(-1.65, -1.25, sp)],
        look: [-0.25, 1.15, 0.45],
        fov: 48,
        roll: 0.016,
      };
    case "s25":
      return {
        pos: [lerp(2.65, 1.95, sp), 2.15, lerp(-2.35, -1.85, sp)],
        look: [-0.25, 1.18, 0.65],
        fov: 52,
        roll: -0.010,
      };
    case "s26":
      return {
        pos: [lerp(0.85, 1.18, sp), lerp(2.85, 3.85, sp), lerp(2.65, 3.65, sp)],
        look: [1.42, lerp(3.45, 4.18, sp), 5.52],
        fov: 42,
        roll: 0.012,
      };
    case "s27":
      return {
        pos: [lerp(1.26, 1.42, sp), 4.16, lerp(4.02, 4.35, sp)],
        look: [1.42, 4.18, 5.52],
        fov: 38,
        roll: 0.0,
      };
    case "s28":
      return {
        pos: [0.0, 3.05, lerp(-1.45, -0.88, rush)],
        look: [0.0, 3.05, 5.41],
        fov: 49,
        roll: 0.0,
      };

    // ===================== ACT 4: BETRAYAL & MONEY CHUTE (s29–s38) =====================
    case "s29":
      return {
        pos: [lerp(-0.45, -0.62, sp), 1.44, lerp(-0.12, -0.28, sp)],
        look: [-1.15, 1.46, -1.55],
        fov: 38,
        roll: -0.015,
      };
    case "s30":
      return {
        pos: [lerp(-0.42, -0.20, sp), 1.32, lerp(0.18, 0.34, sp)],
        look: [0.15, 1.50, 1.75],
        fov: 38,
        roll: 0.016,
      };
    case "s31":
      return {
        pos: [lerp(-1.45, -0.65, sp), 1.62, lerp(-3.65, -3.15, sp)],
        look: [0.85, 1.32, -1.35],
        fov: 50,
        roll: 0.018,
      };
    case "s32":
      return {
        pos: [lerp(0.65, 1.18, sp), 1.48, lerp(-3.45, -3.10, sp)],
        look: [2.72, 0.45, -1.55],
        fov: 50,
        roll: -0.014,
      };
    case "s33":
      return {
        pos: [lerp(1.45, 2.05, sp), 2.85, lerp(-3.55, -3.15, sp)],
        look: [2.78, 0.72, -1.65],
        fov: 52,
        roll: 0.020,
      };
    case "s34":
      return {
        pos: [CHUTE_ORIGIN_X + lerp(-0.18, 0.12, sp), lerp(1.15, 1.38, sp), -0.35],
        look: [CHUTE_ORIGIN_X, 4.45, 0.05],
        fov: 56,
        roll: -0.018,
      };
    case "s35":
      return {
        pos: [CHUTE_ORIGIN_X + lerp(0.16, -0.14, sp), 1.45, lerp(-0.88, -0.78, sp)],
        look: [CHUTE_ORIGIN_X, 1.48, 0.35],
        fov: 48,
        roll: 0.012,
      };
    case "s36":
      // Crisp macro on red chute countdown 00:10 glowing clearly above swirling white smoke!
      return {
        pos: [CHUTE_ORIGIN_X, 2.02, lerp(-0.62, -0.36, rush)],
        look: [CHUTE_ORIGIN_X, 2.02, 0.88],
        fov: 48,
        roll: 0.0,
      };
    case "s37":
      return {
        pos: [CHUTE_ORIGIN_X + lerp(-0.12, 0.12, sp), lerp(1.38, 1.68, sp), -0.78],
        look: [CHUTE_ORIGIN_X, 1.56, 0.45],
        fov: lerp(46, 40, rush),
        roll: lerp(-0.02, 0.02, sp),
      };
    case "s38":
      return {
        pos: [CHUTE_ORIGIN_X, 1.55, -0.65],
        look: [CHUTE_ORIGIN_X, 0.25, 0.15],
        fov: 52,
        roll: 0.0,
      };

    // ===================== ACT 5: SUNLIT GARAGE & €10M MASTERMIND TWIST (s39–s50) =====================
    case "s39": {
      // Dynamic low-oblique tracking shot catching Lukas bursting out of the open ceiling steel chute,
      // tumbling mid-air -> cushioned kneeling impact onto pre-staged crash pad w/ camera recoil -> standing up!
      const hitT = p - 0.28;
      const hitRecoil = hitT >= 0 && hitT < 0.24 ? Math.sin(hitT * 85) * (1 - hitT / 0.24) * 0.06 : 0;
      const lookY = p < 0.28 ? lerp(2.55, 0.95, p / 0.28) : lerp(0.95, 1.24, CAM_CURVES.heavy(clamp01((p - 0.28) / 0.72)));
      return {
        pos: [
          GARAGE_ORIGIN_X + lerp(-3.85, -3.15, sp),
          lerp(1.42, 1.38, sp) - hitRecoil,
          lerp(-5.15, -4.45, sp),
        ],
        look: [GARAGE_ORIGIN_X - 1.35, lookY, -1.85],
        fov: 54,
        roll: -0.012,
      };
    }
    case "s40":
      // Wide sunlit 3/4 establishing reveal showcasing BOTH Lukas AND the full sculpted black sports coupe!
      return {
        pos: [GARAGE_ORIGIN_X + lerp(-4.45, -3.15, sp), lerp(2.05, 1.78, sp), lerp(-5.55, -4.85, sp)],
        look: [GARAGE_ORIGIN_X + 0.45, 1.05, -0.85],
        fov: 54,
        roll: 0.008,
      };
    case "s41":
      return {
        pos: [GARAGE_ORIGIN_X + lerp(-1.12, -1.35, sp), 1.56, lerp(-3.55, -3.32, sp)],
        look: [GARAGE_ORIGIN_X - 1.55, 1.58, -1.85],
        fov: 38,
        roll: -0.010,
      };
    case "s42":
      // Crisp key-fob macro showing glowing green button, red vault button, chrome ring & black-ink paw!
      return {
        pos: [GARAGE_ORIGIN_X - 1.55, 1.44, lerp(-3.20, -3.02, sp)],
        look: [GARAGE_ORIGIN_X - 1.55, 1.22, -2.35],
        fov: 38,
        roll: 0.0,
      };
    case "s43":
      // Dramatic rear push-in on sculpted sports coupe as trunk opens to 10M real €500 stacks w/ quad exhausts & B·LK 404 plate!
      return {
        pos: [GARAGE_ORIGIN_X + lerp(3.48, 2.72, rush), lerp(1.80, 1.56, rush), lerp(-5.45, -4.55, rush)],
        look: [GARAGE_ORIGIN_X + 2.08, 1.02, -1.94],
        fov: lerp(50, 44, rush),
        roll: 0.010,
      };
    case "s44":
      return {
        pos: [GARAGE_ORIGIN_X + 2.48, 2.38, lerp(-3.45, -3.20, sp)],
        look: [GARAGE_ORIGIN_X + 2.08, 1.02, -1.94],
        fov: 38,
        roll: 0.0,
      };
    case "s45":
      // Crisp smartphone live CCTV feed macro (facing -Z toward camera!)
      return {
        pos: [GARAGE_ORIGIN_X - 0.85, 1.42, lerp(-3.68, -3.45, sp)],
        look: [GARAGE_ORIGIN_X - 0.85, 1.42, -2.35],
        fov: 40,
        roll: 0.0,
      };
    case "s46":
      return {
        pos: [GARAGE_ORIGIN_X + lerp(-2.85, -1.65, sp), 1.86, lerp(-4.25, -3.45, sp)],
        look: [GARAGE_ORIGIN_X + 0.25, 1.52, 8.2],
        fov: 54,
        roll: -0.010,
      };
    case "s47":
      // Flashback inside shadowed vault corner: Viktor & Marco plotting while Lukas listens!
      return {
        pos: [lerp(-2.85, -2.25, sp), 1.48, lerp(-2.65, -2.15, sp)],
        look: [0.35, 1.38, 1.55],
        fov: 46,
        roll: 0.014,
      };
    case "s48":
      // Quick mastermind flashback: Lukas swapping cases & planting radio transmitter
      return {
        pos: [lerp(-1.95, -1.25, sp), 1.78, lerp(-1.55, -1.15, sp)],
        look: [0.25, 1.22, 0.55],
        fov: 46,
        roll: -0.012,
      };
    case "s49":
      // Golden triumphant medium shot: Lukas standing cleanly beside rear-left of sculpted sports coupe closing the €10M trunk!
      return {
        pos: [GARAGE_ORIGIN_X + lerp(-1.35, -0.95, sp), 1.72, lerp(-5.45, -4.85, sp)],
        look: [GARAGE_ORIGIN_X + 0.15, 1.18, -1.95],
        fov: 52,
        roll: 0.008,
      };
    case "s50":
      // Final golden hero close-up push-in on smirking Lukas with sunlit AUSFAHRT & German POLIZEI cruiser behind!
      return {
        pos: [GARAGE_ORIGIN_X + lerp(-0.55, -0.72, sp), 1.48, lerp(-4.35, -4.02, sp)],
        look: [GARAGE_ORIGIN_X - 0.65, 1.46, -2.65],
        fov: 38,
        roll: -0.010,
      };
  }
}

type CharPoseState = {
  pos: [number, number, number];
  facingYaw: number;
  visible: boolean;
  scale: number;
  tiltZ?: number;
  opts: DrawCharOpts;
};

const Ep20Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot20(t);
  const p = shotProgress20(t, shot);
  const mats = useVaultMaterials();
  const screens = useMemo(() => createEp20Screens(), []);
  useEffect(() => () => screens.dispose(), [screens]);

  const cards = useMemo<LiveCharCard[]>(
    () => EP20_CAST.map((cfg) => createLiveCharCard(cfg)),
    []
  );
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

  // Set flags
  const inChute = shot === "s34" || shot === "s35" || shot === "s36" || shot === "s37" || shot === "s38";
  const inGarage =
    shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42" || shot === "s43" ||
    shot === "s44" || shot === "s45" || shot === "s46" || shot === "s49" || shot === "s50";
  const inFlashback = shot === "s47" || shot === "s48";

  // Lighting mood flags
  const alarmRed =
    !inGarage &&
    !inFlashback &&
    shot !== "s01" &&
    shot !== "s02" &&
    shot !== "s03" &&
    shot !== "s04";
  const uvActive =
    shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" ||
    shot === "s24" || shot === "s25";
  const strobePulse = alarmRed ? 0.5 + 0.5 * Math.sin(t * 9.5) : 0;
  const radioBlink = Math.sin(t * 14.0) > 0;

  // Vault door slam animation in s01:
  // Stays wide open (1.0 -> 0.80) while Lukas crosses the z=-5.62 threshold (p = 0..0.28),
  // then accelerates sharply and SLAMS shut right behind his heels at p = 0.56 (t = 1.01s)!
  const doorOpen =
    shot === "s01"
      ? p < 0.24
        ? lerp(1.0, 0.84, p / 0.24)
        : lerp(0.84, 0.0, CAM_CURVES.rushIn(clamp01((p - 0.24) / 0.32)))
      : 0;

  // Suitcase open amounts (#01..#10)
  const caseOpenAmts = useMemo(() => {
    const arr = new Array<number>(10).fill(0);
    if (shot === "s15") {
      for (let i = 0; i < 9; i++) {
        arr[i] = CAM_CURVES.land(clamp01((p - i * 0.08) / 0.22));
      }
    } else if (shot === "s16") {
      for (let i = 0; i < 9; i++) arr[i] = 1;
      arr[9] = CAM_CURVES.rushIn(clamp01((p - 0.12) / 0.36));
    } else if (
      shot === "s17" || shot === "s18" || shot === "s19" ||
      shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" ||
      shot === "s24" || shot === "s25" || shot === "s26" || shot === "s27" || shot === "s28" ||
      shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33"
    ) {
      for (let i = 0; i < 10; i++) arr[i] = 1;
    } else if (shot === "s48") {
      arr[0] = 1;
      arr[1] = 1;
      arr[9] = 1;
    }
    return arr;
  }, [shot, p]);

  const hatchOpen =
    shot === "s32"
      ? CAM_CURVES.heavy(clamp01((p - 0.12) / 0.52))
      : shot === "s33"
      ? 1
      : 0;
  const showDumpedBag =
    !inChute &&
    !inGarage &&
    !inFlashback &&
    shot !== "s01" && shot !== "s02" && shot !== "s03" && shot !== "s04" &&
    shot !== "s05" && shot !== "s06" && shot !== "s07" && shot !== "s08" &&
    shot !== "s09" && shot !== "s10" && shot !== "s11";
  const showUvScatter =
    shot === "s24" || shot === "s25" || shot === "s26" || shot === "s27" || shot === "s28" ||
    shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33";
  const showUvHeroBill = shot === "s20" || shot === "s21" || shot === "s23";

  // Chute animations
  const topHatchOpen = shot === "s34" ? 1 - CAM_CURVES.rushIn(clamp01((p - 0.18) / 0.36)) : 0;
  const bottomHatchOpen = shot === "s38" ? CAM_CURVES.rushIn(clamp01((p - 0.55) / 0.42)) : 0;
  const smokeAmt =
    shot === "s35"
      ? clamp01(p / 0.35)
      : shot === "s36" || shot === "s37"
      ? 1.0
      : shot === "s38"
      ? 1 - p * 0.6
      : 0;

  // Garage animations
  const trunkOpen =
    shot === "s43"
      ? CAM_CURVES.land(clamp01((p - 0.08) / 0.55))
      : shot === "s44" || shot === "s45" || shot === "s46"
      ? 1
      : shot === "s49"
      ? 1 - CAM_CURVES.heavy(clamp01((p - 0.42) / 0.38))
      : 0;
  const policePulse =
    shot === "s46" || shot === "s49" || shot === "s50" ? t * 2.6 : 0;

  // s39 physical ceiling-chute drop & landing pad squash/dust curves (exact ep18 quality!)
  const chuteDoorOpen = shot === "s39" ? CAM_CURVES.rushIn(clamp01(p / 0.12)) : 1;
  const landImpactT = shot === "s39" ? Math.max(0, p - 0.28) : 0;
  const padSquash =
    shot === "s39" && landImpactT > 0 && landImpactT < 0.24
      ? Math.sin((landImpactT / 0.24) * Math.PI)
      : 0;
  const landDustP =
    shot === "s39" && landImpactT > 0 && landImpactT < 0.34
      ? clamp01(landImpactT / 0.34)
      : 0;

  // Paint dynamic screens synchronously each frame
  paintVaultHeader(screens.vaultHeader.ctx, screens.vaultHeader.tex, alarmRed);

  let ledTimer = "10:00";
  if (shot === "s19" || shot === "s15" || shot === "s16" || shot === "s17" || shot === "s18") ledTimer = "04:50";
  else if (shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" || shot === "s24" || shot === "s25") ledTimer = "02:35";
  else if (shot === "s26" || shot === "s27" || shot === "s28") ledTimer = "01:50";
  else if (shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33") ledTimer = "00:55";

  if (!alarmRed) {
    const countVal = shot === "s04" ? "9.940.000 €" : "10.000.000 €";
    paintVaultMainLed(screens.vaultMainLed.ctx, screens.vaultMainLed.tex, {
      mode: "counting",
      amountStr: countVal,
      headline: "10 METALLKOFFER · OK",
      timerStr: "10:00",
      subLine: "TRESOR 01 · GELDSCANNER AKTIV",
    });
    paintScannerTablet(screens.scannerTablet.ctx, screens.scannerTablet.tex, false, countVal);
  } else {
    paintVaultMainLed(screens.vaultMainLed.ctx, screens.vaultMainLed.tex, {
      mode: uvActive ? "uv" : "alarm",
      amountStr: "9.000.000 €",
      headline: uvActive ? "UV-WARNUNG · FÄLSCHUNG!" : "1 MILLION FEHLT!",
      timerStr: ledTimer,
      subLine: "ALARM · FEHLBETRAG ERKANNT",
      flash: strobePulse > 0.55,
    });
    paintScannerTablet(screens.scannerTablet.ctx, screens.scannerTablet.tex, true, "9.000.000 €");
  }

  paintCaseTag(screens.caseTags[9].ctx, screens.caseTags[9].tex, 10, caseOpenAmts[9] > 0.2);
  if (showUvHeroBill) {
    paintUvBanknote(screens.uvBanknote.ctx, screens.uvBanknote.tex, true);
  }
  if (inChute) {
    const chuteStr =
      shot === "s36"
        ? "00:10"
        : shot === "s37"
        ? p < 0.34
          ? "00:05"
          : p < 0.67
          ? "00:04"
          : "00:03"
        : shot === "s38"
        ? "00:00"
        : "00:12";
    paintChuteTimer(screens.chuteTimer.ctx, screens.chuteTimer.tex, chuteStr);
  }
  if (shot === "s45") {
    paintPhoneCctv(screens.phoneCctv.ctx, screens.phoneCctv.tex, t);
  }

  // Camera & Mood Sync
  const camPose = getCamPose20(shot, p);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  const mood: KlausMood = inGarage
    ? "golden_miracle"
    : inFlashback || uvActive
    ? "cold_shock"
    : inChute
    ? "pipe_dark"
    : alarmRed
    ? "warm_bunker"
    : "warm_bunker";
  setKlausMood(mood);

  // Atmospheric FogExp2 per set/mood
  const fogColor = inGarage
    ? "#ffe6b3"
    : inFlashback
    ? "#101b33"
    : uvActive
    ? "#0e1a3a"
    : inChute
    ? "#1a0b10"
    : alarmRed
    ? "#260b12"
    : "#1a2232";
  const fogDensity = inGarage ? 0.015 : inChute ? 0.032 : 0.022;
  if (!(scene.fog instanceof THREE.FogExp2)) {
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  } else {
    scene.fog.color.set(fogColor);
    scene.fog.density = fogDensity;
  }

  const dustTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }, []);
  useEffect(() => () => dustTex.dispose(), [dustTex]);

  // Deterministic floating dust geometry
  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DUST_COUNT * 3), 3));
    return g;
  }, []);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  const dustOriginX = inChute ? CHUTE_ORIGIN_X : inGarage ? GARAGE_ORIGIN_X : 0;
  const posAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < DUST_COUNT; i++) {
    const s = DUST_SEEDS[i];
    const spread = inChute ? 0.14 : 1.0;
    posAttr.setXYZ(
      i,
      dustOriginX + s.x * spread + Math.sin(t * s.sp + s.ph) * 0.25,
      s.y + Math.cos(t * s.sp * 0.7 + s.ph) * 0.18,
      s.z * spread + Math.sin(t * s.sp * 0.5 + s.ph) * 0.25
    );
  }
  posAttr.needsUpdate = true;

  // === CHARACTER CHOREOGRAPHY (All 5 Characters, Foot-Locked via walkAlong + Grounded Acting!) ===
  const charStates = useMemo<CharPoseState[]>(() => {
    const useBagLukas =
      shot === "s01" || shot === "s02" || shot === "s03" || shot === "s04" ||
      shot === "s05" || shot === "s06" || shot === "s07" || shot === "s08" ||
      shot === "s09" || shot === "s10" || shot === "s11";

    const st: CharPoseState[] = EP20_CAST.map((_, idx) => ({
      pos: [0, 0, 0] as [number, number, number],
      facingYaw: 0,
      visible: false,
      scale: CHAR_SCALES[idx],
      opts: { view: "three_quarter", expr: "neutral", armPose: "idle", walkPhase: 0 },
    }));

    const lukasIdx = useBagLukas ? 0 : 1;
    const setC = (
      idx: number,
      x: number,
      y: number,
      z: number,
      facingYaw: number,
      opts: DrawCharOpts,
      tiltZ = 0
    ) => {
      st[idx].pos = [x, y, z];
      st[idx].facingYaw = facingYaw;
      st[idx].visible = true;
      st[idx].tiltZ = tiltZ;
      st[idx].opts = opts;
    };

    const talkMouth = (seed: number) => 0.35 + 0.55 * Math.abs(Math.sin(t * 14 + seed));

    // ---- ACT 1 (s01–s09) ----
    if (shot === "s01") {
      // Collision-free athletic dive/sprint through the wide-open RIGHT doorway gap (+0.52, -6.55) -> (-0.28, -3.72)!
      // Crosses threshold (z=-5.62) at p=0.16 while door is still 90% open outward, lands cleanly inside at p=0.44
      // BEFORE the 40-ton steel door slams shut behind him at p=0.56!
      const sprintP = clamp01(p / 0.44);
      const w = walkAlong([0.58, 0, -6.55], [0.18, 0, -3.72], sprintP, 0.12);
      const landed = p >= 0.44;
      const landT = Math.max(0, p - 0.44);
      const diveArcY = landed ? 0 : Math.sin(sprintP * Math.PI) * 0.22;
      setC(
        lukasIdx,
        w.pos[0],
        diveArcY,
        w.pos[2],
        landed ? 0.22 : w.yaw,
        {
          view: landed ? "three_quarter" : "front",
          facing: 1,
          expr: "shock",
          armPose: landed ? "plead" : "shove_both",
          walkPhase: landed ? 0 : w.walkPhase,
          bodyLean: landed ? lerp(0.18, 0.0, clamp01(landT / 0.22)) : 0.20,
          kneeBend: landed ? lerp(0.55, 0.0, clamp01(landT / 0.24)) : 0.24,
          squash: landed && landT < 0.16 ? -0.10 * Math.sin((landT / 0.16) * Math.PI) : 0,
          sweat: true,
        },
        landed ? 0 : -0.08 * Math.sin(sprintP * Math.PI)
      );
    } else if (
      shot === "s02" || shot === "s03" || shot === "s04" || shot === "s05" ||
      shot === "s06" || shot === "s07" || shot === "s08" || shot === "s09"
    ) {
      // Lukas standing cleanly on front side of vault (-1.15, -2.35) facing +Z toward table & crew
      const lukasShock = alarmRed;
      setC(lukasIdx, -1.15, 0, -2.35, 0.18, {
        view: "three_quarter",
        facing: 1,
        expr: lukasShock ? "shock" : "nervous",
        armPose: lukasShock ? "plead" : "idle",
        sweat: lukasShock,
      });
      // Viktor (Boss) center behind heist table (0.05, +1.78) facing -Z
      // In s04 ("Geteilt wird durch 5. Oder durch 4.") Viktor speaks with animated mouth & sly threat!
      setC(2, 0.05, 0, 1.78, Math.PI, {
        view: "three_quarter",
        facing: -1,
        expr:
          shot === "s04"
            ? "talking"
            : shot === "s08" || shot === "s09"
            ? "angry_scowl"
            : alarmRed
            ? "suspicious"
            : "neutral",
        mouthOpen: shot === "s04" ? talkMouth(4) : 0,
        armPose: shot === "s08" || shot === "s04" ? "hips" : "idle",
      });
      // Marco (Muscle) left behind table (-1.28, +1.84) facing -Z
      setC(3, -1.28, 0, 1.84, Math.PI, {
        view: "three_quarter",
        facing: 1,
        expr: alarmRed ? "angry_scowl" : "neutral",
        armPose: "hips",
      });
      // Nina (Hacker) right end of table beside scanner console (+2.35, +1.18)
      setC(4, 2.35, 0, 1.18, -Math.PI * 0.72, {
        view: "three_quarter",
        facing: -1,
        expr: alarmRed ? "shock" : "nervous",
        armPose: "hold_clipboard",
        sweat: alarmRed,
      });
      // Tobias (Safecracker) right behind table (+1.22, +1.84)
      setC(5, 1.22, 0, 1.84, Math.PI, {
        view: "three_quarter",
        facing: -1,
        expr: alarmRed ? "shock" : "neutral",
        armPose: "idle",
      });
    }
    // ---- ACT 2 (s10–s19) ----
    else if (
      shot === "s10" || shot === "s11" || shot === "s12" || shot === "s13" ||
      shot === "s14" || shot === "s15" || shot === "s16" || shot === "s17" ||
      shot === "s18" || shot === "s19"
    ) {
      const lukasX = shot === "s12" ? -1.45 : shot === "s13" || shot === "s14" ? -1.55 : -1.10;
      const lukasZ = shot === "s12" ? -0.95 : shot === "s13" || shot === "s14" ? -1.65 : -2.15;
      setC(lukasIdx, lukasX, 0, lukasZ, 0.25, {
        view: "three_quarter",
        facing: 1,
        expr: shot === "s14" ? "talking" : "nervous",
        mouthOpen: shot === "s14" ? talkMouth(1) : 0,
        armPose: shot === "s12" ? "shove_both" : "plead",
        sweat: true,
      });
      const stepIn = shot === "s10" ? clamp01(p / 0.75) : 1;
      const vw = walkAlong([0.05, 0, 1.78], [-0.15, 0, 1.52], stepIn, Math.PI);
      setC(2, vw.pos[0], 0, vw.pos[2], Math.PI, {
        view: "three_quarter",
        facing: -1,
        expr: shot === "s18" ? "furious_shout" : "angry_scowl",
        armPose: shot === "s10" || shot === "s11" ? "point" : "hips",
        walkPhase: shot === "s10" ? vw.walkPhase : 0,
      });
      setC(3, -1.25, 0, 1.65, Math.PI, {
        view: "three_quarter",
        facing: 1,
        expr: "angry_scowl",
        armPose: "hips",
      });
      setC(4, 2.35, 0, 1.18, -Math.PI * 0.75, {
        view: "three_quarter",
        facing: -1,
        expr: "suspicious",
        armPose: "hold_clipboard",
      });
      setC(5, 1.25, 0, 1.65, Math.PI, {
        view: "three_quarter",
        facing: -1,
        expr: shot === "s16" || shot === "s17" ? "shock" : "nervous",
        armPose: shot === "s15" || shot === "s16" ? "reach_down" : "idle",
      });
    }
    // ---- ACT 3 (s20–s28) ----
    else if (
      shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" ||
      shot === "s24" || shot === "s25" || shot === "s26" || shot === "s27" || shot === "s28"
    ) {
      setC(lukasIdx, -1.05, 0, -1.45, 0.35, {
        view: "three_quarter",
        facing: 1,
        expr: "shock",
        armPose: shot === "s20" ? "raise_right" : shot === "s24" ? "shove_both" : "plead",
        sweat: true,
      });
      setC(2, 0.15, 0, 1.75, Math.PI, { view: "three_quarter", facing: -1, expr: "suspicious", armPose: "hips" });
      setC(3, -1.20, 0, 1.82, Math.PI, { view: "three_quarter", facing: 1, expr: "angry_scowl", armPose: "idle" });
      setC(4, 2.30, 0, 1.25, -Math.PI * 0.7, { view: "three_quarter", facing: -1, expr: "nervous", armPose: "hold_clipboard" });
      setC(5, 1.25, 0, 1.80, Math.PI, { view: "three_quarter", facing: -1, expr: "shock", armPose: "idle" });
    }
    // ---- ACT 4 (s29–s38) ----
    else if (shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33") {
      if (shot === "s29" || shot === "s30") {
        setC(lukasIdx, -1.15, 0, -1.55, 0.25, {
          view: "three_quarter",
          facing: 1,
          expr: shot === "s29" ? "talking" : "shock",
          mouthOpen: shot === "s29" ? talkMouth(2) : 0,
          armPose: shot === "s29" ? "point" : "plead",
          sweat: true,
        });
        setC(2, 0.15, 0, 1.75, Math.PI, {
          view: "three_quarter",
          facing: -1,
          expr: shot === "s30" ? "talking" : "sinister_grin",
          mouthOpen: shot === "s30" ? talkMouth(3) : 0,
          armPose: "hips",
        });
        setC(3, -1.25, 0, 1.80, Math.PI, { view: "three_quarter", facing: 1, expr: "angry_scowl", armPose: "hips" });
      } else if (shot === "s31" || shot === "s32") {
        const dragP = shot === "s31" ? clamp01(p / 0.85) : 1;
        const lw = walkAlong([-0.6, 0, -1.55], [1.75, 0, -1.65], dragP, Math.PI * 0.5);
        setC(lukasIdx, lw.pos[0], 0, lw.pos[2], lw.yaw, {
          view: "three_quarter",
          facing: 1,
          expr: "angry_panic",
          armPose: "grabbed",
          walkPhase: shot === "s31" ? lw.walkPhase : 0,
          sweat: true,
        });
        setC(2, lw.pos[0] - 0.82, 0, lw.pos[2] - 0.18, Math.PI * 0.5, {
          view: "three_quarter",
          facing: 1,
          expr: "angry_scowl",
          armPose: "shove_both",
        });
        setC(3, shot === "s32" ? 2.15 : lw.pos[0] + 0.72, 0, shot === "s32" ? -1.25 : lw.pos[2] + 0.22, -Math.PI * 0.4, {
          view: "three_quarter",
          facing: -1,
          expr: "angry_scowl",
          armPose: shot === "s32" ? "reach_down" : "shove_both",
        });
      } else if (shot === "s33") {
        const dropY = -CAM_CURVES.rushIn(clamp01((p - 0.12) / 0.68)) * 1.85;
        setC(lukasIdx, 2.85, dropY, -1.65, Math.PI, {
          view: "front",
          expr: "shock",
          armPose: "tumble_back",
          sweat: true,
        });
        setC(2, 1.82, 0, -1.35, Math.PI * 0.45, { view: "three_quarter", facing: 1, expr: "sinister_grin", armPose: "shove_both" });
        setC(3, 3.82, 0, -1.45, -Math.PI * 0.45, { view: "three_quarter", facing: -1, expr: "angry_scowl", armPose: "shove_both" });
      }
    } else if (inChute) {
      setC(lukasIdx, CHUTE_ORIGIN_X, 0.05, 0.22, Math.PI, {
        view: "front",
        expr: shot === "s37" || shot === "s38" ? "eyes_closed" : "shock",
        armPose: "grabbed",
        sweat: true,
      });
    }
    // ---- ACT 5 (s39–s50) ----
    else if (inGarage) {
      if (shot === "s39") {
        // Authentic 3-phase Ep18-grade chute drop & cushioned crash-pad landing:
        //   0.00..0.28: Gravity-accelerated drop straight out of open ceiling chute w/ kicking legs, flailing arms & tilt
        //   0.28..0.62: Cushioned kneeling impact w/ body squash, bracing hand & dust burst
        //   0.62..1.00: Smooth confident stand-up into golden sunlight with calm smirk!
        const dropP = clamp01(p / 0.28);
        const impactT = Math.max(0, p - 0.28);
        const riseP = clamp01((p - 0.58) / 0.36);
        const matTop = 0.18 - padSquash * 0.06;
        const dropY = p < 0.28 ? lerp(2.55, 0.18, dropP * dropP) : matTop;
        const tiltZ = p < 0.28 ? Math.sin(t * 15) * 0.16 : 0;
        const isKneeling = p >= 0.28 && p < 0.62;
        setC(
          lukasIdx,
          GARAGE_ORIGIN_X - 1.55,
          dropY,
          -1.85,
          Math.PI,
          {
            view: "front",
            posture: isKneeling ? "kneeling" : "standing",
            expr: p < 0.32 ? "eyes_closed" : p < 0.56 ? "relieved_squeeze" : "warm_smirk",
            mouthOpen: p < 0.32 ? 0.22 : p < 0.56 ? 0.18 : 0,
            walkPhase: p < 0.28 ? (t - B20.s39) * 5.6 : 0,
            kneeBend: p < 0.28 ? 0.38 : isKneeling ? 0.92 : lerp(0.68, 0.0, riseP),
            squash:
              p >= 0.28 && impactT < 0.22
                ? -0.16 * Math.sin((impactT / 0.22) * Math.PI)
                : 0,
            bodyLean:
              p < 0.28
                ? -0.14
                : isKneeling
                ? lerp(0.28, 0.10, clamp01(impactT / 0.32))
                : lerp(0.10, -0.02, riseP),
            headTilt: p < 0.56 ? 0.14 : -0.06,
            armPose: p < 0.28 ? "tumble_back" : isKneeling ? "reach_down" : "idle",
            armOffsetL:
              p < 0.28
                ? [-24 + Math.sin(t * 22) * 24, -40 + Math.cos(t * 18) * 28]
                : undefined,
            armOffsetR:
              p < 0.28
                ? [24 + Math.cos(t * 21) * 24, -40 + Math.sin(t * 17) * 28]
                : undefined,
          },
          tiltZ
        );
      } else {
        const lx =
          shot === "s49" || shot === "s50"
            ? GARAGE_ORIGIN_X - 0.65
            : GARAGE_ORIGIN_X - 1.55;
        const lz = shot === "s49" || shot === "s50" ? -2.65 : -1.85;
        const standY = shot === "s40" || shot === "s41" || shot === "s42" ? 0.18 : 0;
        setC(lukasIdx, lx, standY, lz, Math.PI, {
          view: "three_quarter",
          facing: 1,
          expr: shot === "s40" ? "warm_smirk" : "sinister_grin",
          armPose: shot === "s45" ? "hold_phone" : shot === "s49" ? "hips" : "idle",
        });
      }
    } else if (inFlashback) {
      if (shot === "s47") {
        setC(2, 0.25, 0, 1.55, -Math.PI * 0.6, {
          view: "three_quarter",
          facing: -1,
          expr: "talking",
          mouthOpen: talkMouth(5),
          armPose: "point",
        });
        setC(3, 1.25, 0, 1.65, -Math.PI * 0.4, {
          view: "three_quarter",
          facing: -1,
          expr: "sinister_grin",
          armPose: "hips",
        });
        setC(lukasIdx, -2.05, 0, -0.55, 0.5, {
          view: "three_quarter",
          facing: 1,
          expr: "suspicious",
          armPose: "idle",
        });
      } else {
        setC(lukasIdx, -0.55, 0, -0.55, 0.2, {
          view: "three_quarter",
          facing: 1,
          expr: "warm_smirk",
          armPose: "reach_down",
        });
      }
    }

    return st;
  }, [shot, p, t, alarmRed, inChute, inGarage, inFlashback]);

  // Apply grounded Klaus/charMotion beats + camera-aware perspective redraw on every visible card
  const camPosArr: [number, number, number] = [camPose.pos[0], camPose.pos[1], camPose.pos[2]];
  const shotLocalT = t - B20[shot];
  charStates.forEach((st, idx) => {
    if (!st.visible) return;
    const isHero = idx === 0 || idx === 1;
    const preset = isHero ? (inGarage ? "confident" : "nervous") : idx === 2 ? "confident" : "calm";
    const layers: CharMotionLayer[] = [idlePersonality(t, preset, 200 + idx * 17)];
    if (isHero && (shot === "s09" || shot === "s22")) {
      layers.push(beatStartle(shotLocalT - 0.08, 0.75, 1.0));
    }
    if (idx === 2 && shot === "s08") {
      layers.push(beatDoubleTake(shotLocalT - 0.06, -1, 0.95));
    }
    if (isHero && shot === "s14") {
      layers.push(beatHeadShake(shotLocalT - 0.12, 0.75, 0.9));
    }
    if (isHero && shot === "s41") {
      layers.push(beatDoubleBlink(shotLocalT - 0.25));
    }
    const persp = autoViewFromCamera(st.pos, st.facingYaw, camPosArr);
    const baseOpts: DrawCharOpts = {
      ...st.opts,
      view: persp.view,
      facing: persp.facing,
      cameraYaw: persp.cameraYaw,
      cameraPitch: persp.cameraPitch,
      liveTime: t,
      liveSeed: 200 + idx * 13,
    };
    cards[idx].update(composeCharMotion(baseOpts, ...layers));
  });

  const yawToCam = (cx: number, cz: number) => Math.atan2(camPose.pos[0] - cx, camPose.pos[2] - cz);

  // GPU-Safe Lighting: strictly ONE 2048x2048 directionalLight (castShadow) + hemisphereLight + non-shadow pointLights!
  const keyColor = inGarage
    ? "#ffe2a3"
    : inFlashback
    ? "#7dd3fc"
    : uvActive
    ? "#60a5fa"
    : alarmRed
    ? "#ff7b7b"
    : "#ffe6bd";
  const keyInt = inGarage ? 2.65 : uvActive ? 1.85 : alarmRed ? 2.25 : 2.35;
  const hemiSky = inGarage ? "#ffd98c" : uvActive ? "#3b82f6" : alarmRed ? "#b83b4a" : "#9dc6f5";
  const hemiGnd = inGarage ? "#8a5a26" : uvActive ? "#172554" : alarmRed ? "#4c1620" : "#3a4559";

  return (
    <>
      <hemisphereLight args={[hemiSky, hemiGnd, inGarage ? 1.15 : 1.08]} />
      <directionalLight
        position={[
          inChute ? CHUTE_ORIGIN_X + 2 : inGarage ? GARAGE_ORIGIN_X + 4 : 5.5,
          10.5,
          inGarage ? 9.5 : -4.5,
        ]}
        intensity={keyInt}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={26}
      />

      {/* Non-shadow fake-GI bounce pointLights (decay = 2, NEVER castShadow!) */}
      {!inChute && !inGarage && (
        <>
          {/* Central heist table spotlight / electric-blue UV cone */}
          <pointLight
            position={[0, 2.45, 0.55]}
            intensity={uvActive ? 28 : alarmRed ? 18 + strobePulse * 10 : 22}
            distance={14}
            decay={2}
            color={uvActive ? "#38bdf8" : alarmRed ? "#ff4d4d" : "#ffd891"}
          />
          {/* Vault door & foreground Lukas bounce fill */}
          <pointLight
            position={[-0.4, 2.6, -3.2]}
            intensity={alarmRed ? 18 : 22}
            distance={12}
            decay={2}
            color={alarmRed ? "#ff8888" : "#dceeff"}
          />
          {/* Outer corridor warm bounce visible through doorway in s01 */}
          <pointLight
            position={[0, 3.1, -7.0]}
            intensity={14}
            distance={10}
            decay={2}
            color="#ffe4b5"
          />
          {/* Back wall LED & crew rim fill */}
          <pointLight
            position={[0.4, 3.0, 3.8]}
            intensity={alarmRed ? 20 : 14}
            distance={12}
            decay={2}
            color={alarmRed ? "#ff3838" : "#60a5fa"}
          />
        </>
      )}
      {inChute && (
        <>
          <pointLight position={[CHUTE_ORIGIN_X, 2.3, -0.2]} intensity={14} distance={8} decay={2} color="#ff4444" />
          <pointLight
            position={[CHUTE_ORIGIN_X, 0.4, 0]}
            intensity={bottomHatchOpen * 26}
            distance={8}
            decay={2}
            color="#ffe099"
          />
        </>
      )}
      {inGarage && (
        <>
          <pointLight position={[GARAGE_ORIGIN_X, 3.2, 4.5]} intensity={32} distance={18} decay={2} color="#ffd580" />
          <pointLight position={[GARAGE_ORIGIN_X + 1.5, 2.2, -2.5]} intensity={18} distance={12} decay={2} color="#fff1c4" />
          {policePulse > 0.001 && (
            <pointLight
              position={[GARAGE_ORIGIN_X, 2.4, 8.2]}
              intensity={22}
              distance={16}
              decay={2}
              color={Math.sin(policePulse * Math.PI * 2) > 0 ? "#ef4444" : "#3b82f6"}
            />
          )}
        </>
      )}

      {/* SET 1: High-Security Central Bank Vault */}
      {!inChute && !inGarage && (
        <VaultRoomSet
          mats={mats}
          screens={screens}
          doorOpen={doorOpen}
          alarmRed={alarmRed}
          uvActive={uvActive}
          strobePulse={strobePulse}
          caseOpenAmts={caseOpenAmts}
          hatchOpen={hatchOpen}
          showDumpedBag={showDumpedBag}
          showUvScatter={showUvScatter}
          showUvHeroBill={showUvHeroBill}
          radioBlink={radioBlink}
        />
      )}

      {/* SET 2: Armored Money Chute */}
      {inChute && (
        <ChuteSet
          mats={mats}
          screens={screens}
          topHatchOpen={topHatchOpen}
          bottomHatchOpen={bottomHatchOpen}
          smokeAmt={smokeAmt}
          t={t}
        />
      )}

      {/* SET 3: Sunlit Underground Garage + Sculpted Black Getaway Sports Coupe + German POLIZEI Cruisers */}
      {inGarage && (
        <SunlitGarageSet
          mats={mats}
          screens={screens}
          trunkOpen={trunkOpen}
          policePulse={policePulse}
          chuteDoorOpen={chuteDoorOpen}
          padSquash={padSquash}
          landDustP={landDustP}
        />
      )}

      {/* Act 2 s13 Chekhov Clue: tiny matte-black wireless key fob tucked discreetly at Lukas's raised hoodie sleeve cuff! */}
      {shot === "s13" && (
        <group position={[-1.12, 1.15, -1.52]} rotation={[0.18, 0.35, -0.45]} scale={[0.40, 0.40, 0.40]}>
          <mesh>
            <boxGeometry args={[0.24, 0.07, 0.42]} />
            <meshStandardMaterial color="#181d26" roughness={0.25} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.045, -0.06]}>
            <cylinderGeometry args={[0.048, 0.052, 0.025, 14]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.058, 0.015, 8, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      )}

      {/* Macro Props in Act 5 */}
      {shot === "s42" && (
        <KeyFobMacroProp pos={[GARAGE_ORIGIN_X - 1.55, 1.22, -2.35]} clickAmt={p} />
      )}
      {shot === "s45" && (
        <SmartphoneCctvProp pos={[GARAGE_ORIGIN_X - 0.85, 1.42, -2.35]} tex={screens.phoneCctv.tex} />
      )}

      {/* Atmospheric floating dust motes (soft radial bokeh sprites!) */}
      <points geometry={dustGeo} layers={NOINK}>
        <pointsMaterial
          map={dustTex}
          color={inGarage ? "#fff0b8" : uvActive ? "#7dd3fc" : alarmRed ? "#ff9999" : "#d8e8ff"}
          size={0.075}
          transparent
          opacity={0.44}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* All 2D Bézier Character Cards (castShadow OFF + soft radial contact shadow blobs!) */}
      {charStates.map((st, idx) => {
        if (!st.visible) return null;
        const w = 1.15 * st.scale;
        const h = 1.92 * st.scale;
        return (
          <group key={idx} position={st.pos}>
            <mesh
              position={[0, h * 0.48, 0]}
              rotation={[0, yawToCam(st.pos[0], st.pos[2]), st.tiltZ ?? 0]}
              material={cards[idx].mat}
              layers={NOINK}
            >
              <planeGeometry args={[w, h]} />
            </mesh>
            {st.pos[1] >= -0.05 && st.pos[1] <= 0.35 && (
              <mesh
                position={[0, 0.016, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                material={shadowMat}
                layers={NOINK}
              >
                <planeGeometry args={[0.96 * st.scale, 0.60 * st.scale]} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Klaus ACESFilmic + Bloom + SMAA + Deterministic Film Grain */}
      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={inGarage ? 0.48 : alarmRed ? 0.44 : 0.36}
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

export const Ep20Banktresor: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot20(t);
  const p = shotProgress20(t, shot);
  const subTop = isSubTop20(shot);

  const hookPop = 1 - clamp01((t - 2.6) / 0.45);
  const filter = `contrast(${(1.04 + 0.06 * hookPop).toFixed(3)}) saturate(${(1.08 + 0.08 * hookPop).toFixed(3)}) brightness(${(1.03 + 0.03 * hookPop).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0c121e" }}>
      <Audio src={staticFile("episodes/ep20-banktresor/mix.wav")} />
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
          <Ep20Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Act 1 s01 Impact Flash right as 40-ton steel vault door SLAMS shut at p=0.56! */}
      {shot === "s01" && p >= 0.52 && p <= 0.68 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: "#fff2cc",
            opacity: Math.sin(((p - 0.52) / 0.16) * Math.PI) * 0.28,
          }}
        />
      )}

      {/* Act 1 s05 Crimson Color-Shock Ignition Pulse */}
      {shot === "s05" && p <= 0.32 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: "#ff1e1e",
            opacity: (1 - p / 0.32) * 0.36,
          }}
        />
      )}

      {/* Act 4 s38 Dead-Silence Vacuum + Blinding Sunlight Flash before Garage Reveal! */}
      {shot === "s38" && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: p < 0.55 ? "#060408" : "#fff8e0",
            opacity: p < 0.55 ? clamp01(p / 0.30) * 0.90 : clamp01((p - 0.55) / 0.38),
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
