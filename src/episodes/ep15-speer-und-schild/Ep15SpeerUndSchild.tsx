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
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep15-speer-und-schild/voice/words.json";
import {
  BLACKSMITH_CFG,
  BLUE_KING_CFG,
  BLUE_MESSENGER_CFG,
  BLUE_SOLDIER_CFGS,
  RED_KING_CFG,
  RED_MESSENGER_CFG,
  RED_SOLDIER_CFGS,
} from "./cast";
import {
  activeShot15,
  B15,
  shotProgress15,
  type ShotKey15,
} from "./screens";
import {
  BlacksmithApron3D,
  BlueCrown3D,
  ForgeAndFieldWorld,
  HeldLetter3D,
  HeldShield3D,
  HeldSpear3D,
  KettleHelmet3D,
  RedCrown3D,
  SweatDrop3D,
  type BattlefieldSkyMode,
  type MacroMode15,
} from "./ForgeAndFieldWorld";

export const EP15_FRAMES = B15.total_frames;
const WORDS = wordsData as WordTiming[];

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));
const smoothstep = (p: number) => {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
};

const STRIDE_METERS = 0.96;
function walkAlong(
  from: [number, number, number],
  to: [number, number, number],
  progress: number,
  restYaw?: number
): { pos: [number, number, number]; yaw: number; walkPhase: number; walking: boolean } {
  const c = Math.max(0, Math.min(1, progress));
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const totalDist = Math.hypot(dx, dz);
  const pos: [number, number, number] = [from[0] + dx * c, from[1] + dy * c, from[2] + dz * c];
  const walkYaw = totalDist > 1e-4 ? Math.atan2(dx, dz) : restYaw ?? 0;
  const walking = c > 0.002 && c < 0.998 && totalDist > 0.05;
  const yaw = walking ? walkYaw : restYaw !== undefined ? restYaw : walkYaw;
  const walkPhase = walking ? (totalDist * c) / STRIDE_METERS : 0;
  return { pos, yaw, walkPhase, walking };
}

/** Sub-cut selector inside multi-cut sequences s22, s28, s42 (normalized to shotProgress15 so German voiceover stays 100% synced!). */
function subCut22(t: number): "sunset" | "day3" | "red_grumble" | "blue_grumble" | "red_shout" {
  const p = shotProgress15(t, "s22");
  if (p < 0.13) return "sunset";
  if (p < 0.25) return "day3";
  if (p < 0.54) return "red_grumble";
  if (p < 0.80) return "blue_grumble";
  return "red_shout";
}

function subCut28(t: number): "red_run" | "blue_run" | "door_wide" | "ots_red" | "ots_blue" | "smith_q" | "smith_smirk" {
  const p = shotProgress15(t, "s28");
  if (p < 0.17) return "red_run";
  if (p < 0.29) return "blue_run";
  if (p < 0.41) return "door_wide";
  if (p < 0.50) return "ots_red";
  if (p < 0.59) return "ots_blue";
  if (p < 0.84) return "smith_q";
  return "smith_smirk";
}

function subCut42(t: number): "anvil" | "disc" | "bars" {
  const p = shotProgress15(t, "s42");
  if (p < 0.30) return "anvil";
  if (p < 0.66) return "disc";
  return "bars";
}

function isMacro15(shot: ShotKey15): boolean {
  return (
    shot === "s01" ||
    shot === "s04" ||
    shot === "s13" ||
    shot === "s14" ||
    shot === "s29" ||
    shot === "s37" ||
    shot === "s42" ||
    shot === "s43" ||
    shot === "s44"
  );
}

/**
 * Exact 3D camera pose for every single one of the 47 shots (plus internal sub-cuts)
 * of ep15-speer-und-schild, matching wBjro0wrHpI's perspectives, dollies, OTS angles & framing!
 */
function getCamPose15(shot: ShotKey15, p: number, t: number): CamPose {
  const sp = smoothstep(p);
  switch (shot) {
    // ================= ACT 1 — DER HANDEL & 10.000 SOLDATEN (#01–#11) =================
    case "s01":
      // Tight macro vertical gleaming spear blade in warm forge bokeh
      return { pos: [0, 22.12, lerp(2.55, 2.38, sp)], look: [0, 22.10, 0], fov: 42 };
    case "s02":
      // Left-oblique 3/4 Forge two-shot: Blacksmith left edge, Red King right-center holding spear, wooden door behind
      return {
        pos: [lerp(-0.08, 0.08, sp), lerp(1.22, 1.24, sp), lerp(1.88, 1.62, sp)],
        look: [lerp(0.14, 0.20, sp), 1.16, -0.55],
        fov: 44,
      };
    case "s03":
      // Right-oblique 3/4 tighter close-up on Red King grinning proudly, glowing forge hood upper-left!
      return {
        pos: [lerp(0.92, 0.78, sp), lerp(1.25, 1.27, sp), lerp(1.12, 0.88, sp)],
        look: [0.34, 1.20, -0.52],
        fov: 40,
      };
    case "s04":
      // Tight angled macro on Giant Silver-Cobalt Shield in forge
      return { pos: [lerp(-0.10, 0.02, sp), 22.08, lerp(3.22, 2.94, sp)], look: [-0.08, 22.06, 0], fov: 44 };
    case "s05":
      // Left-oblique 3/4 Forge two-shot: Blacksmith edge-left, Blue King center-right holding shield
      return {
        pos: [lerp(-0.08, 0.08, sp), lerp(1.24, 1.26, sp), lerp(1.92, 1.66, sp)],
        look: [lerp(0.14, 0.20, sp), 1.18, -0.55],
        fov: 44,
      };
    case "s06":
      // Tight close-up push-in on Blue King smirking confidently with shield lower-right (full castle crown visible!)
      return {
        pos: [lerp(0.76, 0.62, sp), lerp(1.28, 1.30, sp), lerp(1.18, 0.94, sp)],
        look: [0.36, 1.24, -0.52],
        fov: 41,
      };
    case "s07":
      // 1-point deep misty grey battlefield vista — BOTH Red & Blue armies sweeping deep along left & right flanks!
      return {
        pos: [0, lerp(2.1, 1.9, sp), lerp(-43.5, -46.5, sp)],
        look: [0, 1.15, -68.0],
        fov: 55,
      };
    case "s08":
      // Tight 3/4 close-up on Red King against warm dusk sky & sculpted clouds, gripping vertical spear
      return {
        pos: [lerp(-1.55, -1.72, sp), lerp(1.16, 1.18, sp), lerp(-58.32, -58.55, sp)],
        look: [-2.35, 1.26, -60.0],
        fov: 40,
      };
    case "s09":
      // Tight 3/4 close-up on Blue King against sculpted dawn clouds, confident smirk
      return {
        pos: [lerp(1.55, 1.72, sp), lerp(1.16, 1.18, sp), lerp(-58.30, -58.52, sp)],
        look: [2.35, 1.26, -60.0],
        fov: 40,
      };
    case "s10":
      // High-corner dramatic crane overlooking 10,000 soldiers (Red foreground bottom-left, colossal Blue army + banners across green hill!)
      return {
        pos: [lerp(-9.6, -7.8, sp), lerp(5.1, 4.3, sp), lerp(-49.8, -51.2, sp)],
        look: [lerp(2.6, 4.0, sp), lerp(0.55, 0.45, sp), lerp(-60.8, -62.0, sp)],
        fov: 50,
      };
    case "s11":
      // Side-profile medium on Red King (left-third facing right) with Red Army dense behind him & sculpted dawn clouds!
      return {
        pos: [-1.75, 1.18, -56.85],
        look: [-1.75, 1.28, -60.0],
        fov: 46,
      };

    // ================= ACT 2 — DER PLÖTZLICHE STOPP & ZWEIFEL (#12–#20) =================
    case "s12":
      // Over-the-shoulder foreground past Red King (lower-left) — camera cleanly IN FRONT of x = -3.2 Red Army!
      return {
        pos: [lerp(-2.85, -2.55, sp), lerp(1.56, 1.48, sp), lerp(-59.15, -59.35, sp)],
        look: [lerp(2.4, 2.8, sp), 1.28, -60.1],
        fov: 46,
      };
    case "s13":
      // Tight macro profile: gleaming spear tip thrusting from left
      return { pos: [0, 22.0, 2.25], look: [0, 22.0, 0], fov: 40 };
    case "s14":
      // Tight macro punch-in on round blue-silver shield looming dead-center
      return { pos: [0, 22.05, lerp(2.85, 2.38, sp)], look: [0, 22.04, 0], fov: 44 };
    case "s15":
      // Active pullback/pan right past startled Red soldiers (0..0.38) to Red King centered halting advance (0.38..1)!
      return {
        pos: [lerp(-1.95, -0.35, sp), lerp(1.26, 1.30, sp), lerp(-57.6, -59.25, sp)],
        look: [lerp(-2.85, -2.35, sp), 1.22, -60.0],
        fov: 44,
      };
    case "s16":
      // Tight push-in on Red King sweating, wide worried eyes -> suspicious squint
      return {
        pos: [lerp(-0.85, -1.08, sp), 1.26, -59.95],
        look: [-2.35, 1.25, -60.0],
        fov: 38,
      };
    case "s17":
      // Low-angle tight close-up on Blue King towering behind giant circular shield
      return {
        pos: [lerp(0.85, 1.08, sp), 1.16, -59.95],
        look: [2.35, 1.28, -60.0],
        fov: 39,
      };
    case "s18":
      // Medium frontal-oblique on Blue King frozen with shield in front of blue army
      return {
        pos: [0.05, 1.32, -59.55],
        look: [2.65, 1.24, -60.1],
        fov: 45,
      };
    case "s19":
      // Active pan right across Red army to Red King nervously clutching angled spear
      return {
        pos: [lerp(-1.15, -0.55, sp), 1.26, lerp(-58.2, -59.4, sp)],
        look: [lerp(-3.05, -2.35, sp), 1.20, -60.1],
        fov: 42,
      };
    case "s20":
      // Tight close-up push-in on Blue King peeking anxiously over shield rim, sweating!
      return {
        pos: [lerp(0.98, 1.20, sp), 1.26, -59.95],
        look: [2.35, 1.28, -60.0],
        fov: 38,
      };

    // ================= ACT 3 — SIEBEN TAGE STILLSTAND & AUFRUHR (#21–#27) =================
    case "s21":
      // Wide symmetrical daylight standoff (TAG 1): MASSIVE Red Army left & Blue Army right sweeping deep into valley!
      return { pos: [0, 2.05, -43.5], look: [0, 1.05, -62.0], fov: 56 };
    case "s22": {
      const sc = subCut22(t);
      if (sc === "sunset" || sc === "day3") {
        return { pos: [0, 2.05, -43.5], look: [0, 1.05, -62.0], fov: 56 };
      }
      if (sc === "red_grumble") {
        return { pos: [-0.75, 1.26, -57.4], look: [-2.75, 1.20, -59.8], fov: 44 };
      }
      if (sc === "blue_grumble") {
        return { pos: [0.75, 1.26, -57.4], look: [2.75, 1.20, -59.8], fov: 44 };
      }
      // red_shout tight close-up (hero soldier 100% unobstructed in front of red ranks!)
      return { pos: [-1.35, 1.24, -58.35], look: [-2.65, 1.22, -59.65], fov: 39 };
    }
    case "s23":
      // Tight close-up on Blue soldier shouting in front of cobalt ranks!
      return { pos: [1.35, 1.24, -58.35], look: [2.65, 1.22, -59.65], fov: 39 };
    case "s24": {
      // Red soldier glaring (0..0.55) -> quick pan right to Red King sweating nervously (0.55..1)!
      const panP = smoothstep((p - 0.48) / 0.35);
      return {
        pos: [lerp(-1.35, -0.45, panP), 1.26, lerp(-58.25, -59.65, panP)],
        look: [lerp(-2.65, -2.35, panP), 1.22, -60.0],
        fov: 42,
      };
    }
    case "s25":
      // Blue King sweating behind shield (overcast)
      return { pos: [lerp(0.35, 0.58, sp), 1.28, -59.85], look: [2.35, 1.24, -60.0], fov: 41 };
    case "s26":
      // Red King sweating behind spear (overcast)
      return { pos: [lerp(-0.35, -0.58, sp), 1.28, -59.85], look: [-2.35, 1.24, -60.0], fov: 41 };
    case "s27":
      // Blue King uneasy behind shield (overcast)
      return { pos: [lerp(0.42, 0.64, sp), 1.28, -59.85], look: [2.35, 1.24, -60.0], fov: 40 };

    // ================= ACT 4 — DIE HEIMLICHEN BOTEN & DIE ANTWORT (#28–#31) =================
    case "s28": {
      const sc = subCut28(t);
      if (sc === "red_run") {
        const rp = Math.min(1, p / 0.17);
        const mx = lerp(37.2, 41.8, rp);
        return { pos: [mx, 1.18, 2.75], look: [mx + 0.25, 1.12, -0.4], fov: 44 };
      }
      if (sc === "blue_run") {
        const bp = Math.min(1, (p - 0.17) / 0.12);
        const mx = lerp(42.4, 38.2, bp);
        return { pos: [mx, 1.18, 2.75], look: [mx - 0.25, 1.12, -0.4], fov: 44 };
      }
      if (sc === "door_wide") {
        const dp = smoothstep((p - 0.29) / 0.12);
        return { pos: [40.0, 1.32, lerp(-21.2, -22.2, dp)], look: [40.0, 1.18, -28.0], fov: 46 };
      }
      if (sc === "ots_red" || sc === "ots_blue") {
        // Clean over-the-shoulder two-shot: messenger + wax-sealed letter foreground-left + Blacksmith clearly visible right-center!
        return { pos: [0.16, 1.24, 1.28], look: [-0.02, 1.16, -0.82], fov: 45 };
      }
      if (sc === "smith_q") {
        // Frontal medium-close on Blacksmith holding letter with floating question text
        return { pos: [0.02, 1.22, 0.85], look: [0.0, 1.20, -0.82], fov: 40 };
      }
      // smith_smirk tight push-in
      const smP = smoothstep((p - 0.84) / 0.16);
      return { pos: [0.0, 1.24, lerp(0.75, 0.56, smP)], look: [0.0, 1.22, -0.82], fov: 38 };
    }
    case "s29":
      // Top-down overhead macro on wooden desk with TWO identical wax-sealed reply letters
      return { pos: [0, 22.02, lerp(2.75, 2.62, sp)], look: [0, 22.02, 0], fov: 44 };
    case "s30":
      // Symmetrical night exterior wide of Blacksmith's lit doorway — messengers walking away left & right!
      return { pos: [40.0, 1.48, -19.8], look: [40.0, 1.22, -27.5], fov: 48 };
    case "s31":
      // Next morning wide dawn battlefield — BOTH MASSIVE Red & Blue armies sweeping down left & right flanks + kings advancing!
      return { pos: [0, lerp(2.15, 1.90, sp), lerp(-43.0, -45.5, sp)], look: [0, 1.05, -62.0], fov: 56 };

    // ================= ACT 5 — FINALER AUGENBLICK & EISEN-TWIST (#32–#47) =================
    case "s32":
      // Red King raises spear diagonally across chest
      return { pos: [-0.25, 1.28, -59.25], look: [-2.35, 1.22, -60.0], fov: 42 };
    case "s33":
      // Over-the-shoulder past Red King to Blue King — camera cleanly IN FRONT of x = -3.2 Red Army!
      return { pos: [-2.85, 1.54, -59.15], look: [2.4, 1.26, -60.1], fov: 46 };
    case "s34":
      // Side-profile medium of Red King centered stepping forward right gripping horizontal spear IN HIS HANDS!
      return { pos: [lerp(-1.95, -1.25, sp), 1.22, -57.15], look: [lerp(-1.95, -1.25, sp), 1.15, -60.0], fov: 45 };
    case "s35":
      // Side-profile medium of Blue King centered stepping forward left with shield angled 3/4 toward camera!
      return { pos: [lerp(1.95, 1.25, sp), 1.22, -57.15], look: [lerp(1.95, 1.25, sp), 1.15, -60.0], fov: 45 };
    case "s36":
      // Extreme tight close-up on Red King's eyes & crown
      return { pos: [-0.08, 1.30, -59.95], look: [-1.32, 1.28, -60.0], fov: 34 };
    case "s37":
      // Tight macro profile: Spear tip creeping millimeter-by-millimeter until inches from Blue Shield!
      return { pos: [0, 22.02, 2.38], look: [0, 22.02, 0], fov: 42 };
    case "s38":
      // Tight close-up on Red King sweating, frozen
      return { pos: [-0.15, 1.26, -59.92], look: [-1.32, 1.25, -60.0], fov: 36 };
    case "s39":
      // Tight close-up on Blue King sweating behind shield rim, frozen
      return { pos: [0.15, 1.26, -59.92], look: [1.32, 1.26, -60.0], fov: 36 };
    case "s40":
      // Wide side-profile standoff: BOTH frozen kings + spear poised inches from shield + BOTH armies visible behind them!
      return { pos: [0, 1.45, -48.6], look: [0, 1.08, -60.0], fov: 54 };
    case "s41":
      // Oblique 3/4 forge interior: Blacksmith standing beside anvil & blazing stone hearth, slow push-in
      return {
        pos: [lerp(0.65, 0.45, sp), lerp(1.36, 1.32, sp), lerp(1.52, 1.24, sp)],
        look: [-0.82, 1.18, -0.95],
        fov: 46,
      };
    case "s42": {
      const sc = subCut42(t);
      if (sc === "anvil") return { pos: [0, 22.05, lerp(2.55, 2.38, sp)], look: [0, 22.02, 0], fov: 44 };
      if (sc === "disc") return { pos: [0, 22.02, lerp(2.95, 2.75, sp)], look: [0, 22.0, 0], fov: 46 };
      return { pos: [0, 22.0, lerp(2.85, 2.68, sp)], look: [0, 22.0, 0], fov: 46 };
    }
    case "s43":
      // Extreme macro gliding across plain dull iron spear blade edge
      return { pos: [lerp(-0.18, 0.14, sp), 22.10, 1.65], look: [lerp(-0.08, 0.10, sp), 22.06, 0], fov: 38 };
    case "s44":
      // Overhead 3/4 macro on warm oak workbench showing plain iron spearhead + plain iron disc
      return { pos: [lerp(-0.12, 0.08, sp), 22.06, lerp(2.95, 2.78, sp)], look: [0, 22.0, 0], fov: 46 };
    case "s45":
      // Wide battlefield standoff — BOTH frozen kings + BOTH massive armies sweeping behind!
      return { pos: [0, 1.45, -48.6], look: [0, 1.08, -60.0], fov: 54 };
    case "s46":
      // Slightly tighter side standoff — BOTH kings + spear + armies cleanly visible!
      return { pos: [0, 1.38, lerp(-48.8, -49.6, sp)], look: [0, 1.10, -60.0], fov: 52 };
    case "s47":
      // Final slow push-in close-up on Blacksmith in warm glowing orange forge light — cool knowing smirk straight to camera!
      return {
        pos: [0.0, 1.25, lerp(0.86, 0.62, sp)],
        look: [0.0, 1.24, -0.82],
        fov: 38,
      };
  }
}

function getMoodAndSky(shot: ShotKey15, t: number): {
  mood: KlausMood;
  sky: BattlefieldSkyMode;
  bg: string;
  fogCol: string;
  fogDensity: number;
} {
  if (shot === "s07") {
    // Linear fog starting at 22m -> 68m so foreground/midground Red & Blue troops stay 100% vivid & readable!
    return { mood: "day_yard", sky: "mist", bg: "#8a9098", fogCol: "#969ca4", fogDensity: 0.0 };
  }
  if (shot === "s21") {
    return { mood: "day_yard", sky: "day", bg: "#79aee0", fogCol: "#c4d9ed", fogDensity: 0.008 };
  }
  if (shot === "s22") {
    const sc = subCut22(t);
    if (sc === "sunset") {
      return { mood: "warm_bunker", sky: "sunset", bg: "#4a2c38", fogCol: "#8a5244", fogDensity: 0.015 };
    }
    return { mood: "cold_shock", sky: "overcast", bg: "#636b73", fogCol: "#707880", fogDensity: 0.016 };
  }
  if (shot === "s23" || shot === "s24" || shot === "s25" || shot === "s26" || shot === "s27") {
    return { mood: "cold_shock", sky: "overcast", bg: "#636b73", fogCol: "#707880", fogDensity: 0.016 };
  }
  if (shot === "s28") {
    const sc = subCut28(t);
    if (sc === "red_run" || sc === "blue_run" || sc === "door_wide") {
      return { mood: "night_yard", sky: "overcast", bg: "#071028", fogCol: "#091536", fogDensity: 0.032 };
    }
    return { mood: "warm_bunker", sky: "dawn", bg: "#26150c", fogCol: "#2b170d", fogDensity: 0.016 };
  }
  if (shot === "s30") {
    return { mood: "night_yard", sky: "overcast", bg: "#070f26", fogCol: "#091536", fogDensity: 0.025 };
  }
  if (
    shot === "s01" || shot === "s02" || shot === "s03" || shot === "s04" ||
    shot === "s05" || shot === "s06" || shot === "s29" || shot === "s41" ||
    shot === "s42" || shot === "s43" || shot === "s44" || shot === "s47"
  ) {
    return { mood: "warm_bunker", sky: "dawn", bg: "#29150b", fogCol: "#2b160c", fogDensity: 0.012 };
  }
  // Open dawn battlefield (s08..s20, s31..s40, s45..s46)
  return { mood: "living_room", sky: "dawn", bg: "#876373", fogCol: "#b59188", fogDensity: 0.010 };
}

function getStageCenter(shot: ShotKey15, t: number): [number, number, number] {
  if (isMacro15(shot)) return [0, 22, 0];
  if (shot === "s28") {
    const sc = subCut28(t);
    if (sc === "red_run" || sc === "blue_run") return [40, 0, 0];
    if (sc === "door_wide") return [40, 0, -25];
    return [0, 0, 0];
  }
  if (shot === "s30") return [40, 0, -25];
  if (shot === "s02" || shot === "s03" || shot === "s05" || shot === "s06" || shot === "s41" || shot === "s47") {
    return [0, 0, 0];
  }
  return [0, 0, -60];
}

const Ep15Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot15(t);
  const p = shotProgress15(t, shot);
  const sp = smoothstep(p);

  const camPose = getCamPose15(shot, p, t);
  const { mood, sky, bg, fogCol, fogDensity } = getMoodAndSky(shot, t);
  const stageCenter = getStageCenter(shot, t);

  // Sync Klaus mood & fog synchronously before render
  setKlausMood(mood);
  scene.background = new THREE.Color(bg);
  if (shot === "s07") {
    // Pushed-back linear mist (starts at 24m -> full mist at 72m) so Red & Blue troops on the flanks stay vivid & readable!
    scene.fog = new THREE.Fog("#989fa8", 24, 72);
  } else {
    scene.fog = new THREE.FogExp2(fogCol, isMacro15(shot) ? 0.002 : fogDensity);
  }
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  // Instantiate all Full 3D Hero Rigs once
  const rigs = useMemo(() => {
    const smith = createFullChar3D(BLACKSMITH_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const redKing = createFullChar3D(RED_KING_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const blueKing = createFullChar3D(BLUE_KING_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const redSoldiers = RED_SOLDIER_CFGS.map((c) => createFullChar3D(c, { headMode: "2d_card", legMode: "3d_mesh" }));
    const blueSoldiers = BLUE_SOLDIER_CFGS.map((c) => createFullChar3D(c, { headMode: "2d_card", legMode: "3d_mesh" }));
    const redMsg = createFullChar3D(RED_MESSENGER_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const blueMsg = createFullChar3D(BLUE_MESSENGER_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    return { smith, redKing, blueKing, redSoldiers, blueSoldiers, redMsg, blueMsg };
  }, []);

  useEffect(() => {
    return () => {
      rigs.smith.dispose();
      rigs.redKing.dispose();
      rigs.blueKing.dispose();
      rigs.redSoldiers.forEach((r) => r.dispose());
      rigs.blueSoldiers.forEach((r) => r.dispose());
      rigs.redMsg.dispose();
      rigs.blueMsg.dispose();
    };
  }, [rigs]);

  // Helper to update a rig cleanly with camera-aware orientation
  const updateRig = (
    rig: FullChar3DRig,
    pos: [number, number, number],
    yaw: number,
    opts: DrawCharOpts
  ) => {
    rig.update(opts, camPose.pos, pos, yaw);
  };

  // =========================================================================
  // CHARACTER VISIBILITY, POSITIONS, PROPS & EXPRESSIVE ACTING PER SHOT
  // =========================================================================
  let smithVis = false;
  let smithPos: [number, number, number] = [-0.55, 0, -0.65];
  let smithYaw = 0.65;
  let smithLetter: "none" | "red" | "blue" = "none" as "none" | "red" | "blue";
  let smithOpts: DrawCharOpts = { ...idlePersonality(t, "calm", 1), expr: "neutral", armPose: "idle" };

  let redKingVis = false;
  let redKingPos: [number, number, number] = [0.42, 0, -0.52];
  let redKingYaw = -0.15;
  let redKingSpearVis = true;
  let redKingSpearPos: [number, number, number] = [0.24, 0.96, 0.16];
  let redKingSpearRot: [number, number, number] = [0, 0, 0.08];
  let redKingSweat = false;
  let redKingOpts: DrawCharOpts = { ...idlePersonality(t, "confident", 2), expr: "neutral", armPose: "idle" };

  let blueKingVis = false;
  let blueKingPos: [number, number, number] = [0.42, 0, -0.52];
  let blueKingYaw = -0.15;
  let blueKingShieldVis = true;
  let blueKingShieldPos: [number, number, number] = [-0.16, 0.84, 0.24];
  let blueKingShieldRot: [number, number, number] = [0, -0.25, 0];
  let blueKingSweat = false;
  let blueKingOpts: DrawCharOpts = { ...idlePersonality(t, "confident", 3), expr: "neutral", armPose: "idle" };

  let redSoldiersVis = false;
  let redSoldierPositions: [number, number, number][] = [
    [-5.55, 0, -59.65],
    [-6.15, 0, -60.15],
    [-6.75, 0, -59.45],
  ];
  let redSoldierYaw = Math.PI * 0.5;
  let redSoldierOpts: DrawCharOpts = { ...idlePersonality(t, "nervous", 4), expr: "angry_scowl", armPose: "idle" };

  let blueSoldiersVis = false;
  let blueSoldierPositions: [number, number, number][] = [
    [5.55, 0, -59.65],
    [6.15, 0, -60.15],
    [6.75, 0, -59.45],
  ];
  let blueSoldierYaw = -Math.PI * 0.5;
  let blueSoldierOpts: DrawCharOpts = { ...idlePersonality(t, "nervous", 5), expr: "angry_scowl", armPose: "idle" };

  let redMsgVis = false;
  let redMsgPos: [number, number, number] = [40, 0, 0];
  let redMsgYaw = Math.PI * 0.5;
  let redMsgOpts: DrawCharOpts = { ...idlePersonality(t, "nervous", 6), expr: "neutral", armPose: "hold_both" };

  let blueMsgVis = false;
  let blueMsgPos: [number, number, number] = [40, 0, 0];
  let blueMsgYaw = -Math.PI * 0.5;
  let blueMsgOpts: DrawCharOpts = { ...idlePersonality(t, "nervous", 7), expr: "neutral", armPose: "hold_both" };

  // Macro mode selection
  let macroMode: MacroMode15 = "none";
  let macroP = p;
  let clashShowShield = false;

  if (shot === "s01") {
    macroMode = "spear_forge";
  } else if (shot === "s02") {
    smithVis = true;
    smithPos = [-0.26, 0, -0.52];
    smithYaw = 0.85;
    smithOpts = composeCharMotion(idlePersonality(t, "calm", 1), beatNod(p, 1, 0.55), {
      expr: p > 0.45 ? "warm_smirk" : "neutral",
      armPose: "hold_both",
    });

    redKingVis = true;
    redKingPos = [0.44, 0, -0.52];
    redKingYaw = -0.22;
    redKingSpearPos = [-0.24, 1.05, 0.16];
    redKingSpearRot = [0, 0, 0.04];
    redKingOpts = composeCharMotion(idlePersonality(t, "confident", 2), beatLeanIn(p, 0.85, 1, 0.65), {
      expr: p > 0.55 ? "eager_grin" : "warm_smirk",
      armPose: "hold_both",
    });
  } else if (shot === "s03") {
    smithVis = true;
    smithPos = [-0.42, 0, -0.68];
    smithYaw = 0.78;
    smithOpts = { ...idlePersonality(t, "calm", 1), expr: "warm_smirk", armPose: "idle" };

    redKingVis = true;
    redKingPos = [0.36, 0, -0.52];
    redKingYaw = 0.25;
    // Keep spear cleanly tucked beside shoulder/chest (NEVER crossing face or eyes!)
    redKingSpearPos = [-0.28, 0.92, 0.12];
    redKingSpearRot = [0.06, 0, 0.12];
    redKingOpts = composeCharMotion(idlePersonality(t, "confident", 2), beatNod(p, 1, 0.55), {
      expr: "eager_grin",
      armPose: "hold_both",
    });
  } else if (shot === "s04") {
    macroMode = "shield_forge";
  } else if (shot === "s05") {
    smithVis = true;
    smithPos = [-0.26, 0, -0.52];
    smithYaw = 0.85;
    smithOpts = { ...idlePersonality(t, "calm", 1), expr: "warm_smirk", armPose: "idle" };

    blueKingVis = true;
    blueKingPos = [0.44, 0, -0.52];
    blueKingYaw = -0.22;
    blueKingShieldPos = [-0.24, 0.78, 0.22];
    blueKingShieldRot = [0, -0.45, 0];
    blueKingOpts = composeCharMotion(idlePersonality(t, "confident", 3), beatNod(p, 1, 0.55), {
      expr: p > 0.5 ? "warm_smirk" : "neutral",
      armPose: "hold_both",
    });
  } else if (shot === "s06") {
    smithVis = true;
    smithPos = [-0.42, 0, -0.68];
    smithYaw = 0.78;
    smithOpts = { ...idlePersonality(t, "calm", 1), expr: "warm_smirk", armPose: "idle" };

    blueKingVis = true;
    blueKingPos = [0.36, 0, -0.52];
    blueKingYaw = 0.16;
    blueKingShieldPos = [0.26, 0.66, 0.26];
    blueKingShieldRot = [0, 0.24, 0];
    blueKingOpts = composeCharMotion(idlePersonality(t, "confident", 3), beatLeanIn(p, 0.85, 1, 0.6), {
      expr: "warm_smirk",
      armPose: "hold_both",
    });
  } else if (shot === "s07") {
    // Distant misty kings silhouetted in front of massive left & right armies
    redKingVis = true;
    redKingPos = [-2.4, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    blueKingVis = true;
    blueKingPos = [2.4, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
  } else if (shot === "s08") {
    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = 0.38;
    redKingSpearPos = [-0.26, 1.05, 0.16];
    redKingSpearRot = [0, 0, 0.04];
    redKingOpts = composeCharMotion(idlePersonality(t, "confident", 2), beatLeanIn(p, 0.85, 1, 0.65), {
      expr: "eager_grin",
      armPose: "hold_both",
    });
  } else if (shot === "s09") {
    blueKingVis = true;
    blueKingPos = [2.35, 0, -60.0];
    blueKingYaw = -0.38;
    blueKingShieldPos = [0.34, 0.62, 0.20];
    blueKingShieldRot = [0, 0.42, 0];
    blueKingOpts = composeCharMotion(idlePersonality(t, "confident", 3), beatDoubleBlink(p - 0.35), {
      expr: p > 0.38 ? "warm_smirk" : "neutral",
      armPose: "idle",
    });
  } else if (shot === "s10") {
    redKingVis = true;
    redKingPos = [-2.5, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.18, 1.05, 0.18];
    redKingSpearRot = [0, 0, 0.08];

    blueKingVis = true;
    blueKingPos = [2.6, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.85, 0.28];
    blueKingShieldRot = [0, 0, 0];
  } else if (shot === "s11") {
    // Red King profile facing right, raises spear upright (0..0.34) then thrusts diagonally up-right (0.34..0.68)!
    redKingVis = true;
    redKingPos = [-2.15, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    const thrustP = smoothstep((p - 0.32) / 0.34);
    redKingSpearPos = [0.06, lerp(1.16, 1.04, thrustP), lerp(0.24, 0.56, thrustP)];
    redKingSpearRot = [lerp(0.05, 0.96, thrustP), 0, 0];
    redKingOpts = composeCharMotion(idlePersonality(t, "nervous", 2), beatLeanIn(p - 0.25, 0.75, 1, 0.75), {
      expr: p > 0.35 && p < 0.85 ? "talking" : "angry_scowl",
      mouthOpen: p > 0.35 && p < 0.85 ? 0.55 + 0.35 * Math.sin(t * 22) : 0,
      armPose: p > 0.35 ? "point" : "raise_right",
    });
  } else if (shot === "s12") {
    // OTS past Red King (left foreground) to Blue King stepping forward with shield!
    redKingVis = true;
    redKingPos = [-2.05, 0, -59.65];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.08, 0.96, 0.58];
    redKingSpearRot = [1.18, 0, 0];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "angry_scowl", armPose: "point" };

    const bWalk = walkAlong([2.75, 0, -60.0], [2.15, 0, -60.0], smoothstep((p - 0.22) / 0.55), -Math.PI * 0.5);
    blueKingVis = true;
    blueKingPos = bWalk.pos;
    blueKingYaw = bWalk.yaw;
    blueKingShieldPos = [-0.04, 0.80, 0.30];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = {
      ...idlePersonality(t, "confident", 3),
      walkPhase: bWalk.walkPhase,
      expr: "angry_scowl",
      armPose: "hold_both",
    };
  } else if (shot === "s13") {
    macroMode = "spear_clash";
    clashShowShield = false;
  } else if (shot === "s14") {
    macroMode = "shield_clash";
  } else if (shot === "s15") {
    // Pan past puzzled red soldiers (standing cleanly IN FRONT of x = -3.2 instanced army!) to Red King halting suddenly!
    redSoldiersVis = true;
    redSoldierPositions = [[-2.65, 0, -59.65], [-2.90, 0, -60.25], [-3.02, 0, -59.15]];
    redSoldierYaw = Math.PI * 0.45;
    redSoldierOpts = { ...idlePersonality(t, "nervous", 4), expr: "nervous", armPose: "idle" };

    const haltWalk = walkAlong([-2.55, 0, -60.0], [-2.25, 0, -60.0], Math.min(1, p * 2.2), Math.PI * 0.5);
    redKingVis = true;
    redKingPos = haltWalk.pos;
    redKingYaw = haltWalk.yaw;
    redKingSpearPos = [0.02, 0.82, 0.26];
    redKingSpearRot = [0, 0, Math.PI * 0.5];
    redKingSweat = p > 0.55;
    redKingOpts = composeCharMotion(idlePersonality(t, "nervous", 2), beatStartle(p - 0.45), {
      walkPhase: haltWalk.walkPhase,
      expr: p > 0.52 ? "nervous" : "shock",
      armPose: "hold_both",
    });
  } else if (shot === "s16") {
    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.02, 0.78, 0.26];
    redKingSpearRot = [0, 0, Math.PI * 0.48];
    redKingSweat = true;
    redKingOpts = composeCharMotion(idlePersonality(t, "nervous", 2), beatDoubleBlink(p - 0.35), {
      expr: p > 0.58 ? "suspicious" : "nervous",
      armPose: "hold_both",
    });
  } else if (shot === "s17") {
    blueKingVis = true;
    blueKingPos = [2.35, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.66, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = { ...idlePersonality(t, "nervous", 3), expr: "suspicious", armPose: "hold_both" };
  } else if (shot === "s18") {
    blueKingVis = true;
    blueKingPos = [2.35, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.68, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingSweat = p > 0.45;
    blueKingOpts = { ...idlePersonality(t, "frozen", 3), expr: "nervous", armPose: "hold_both" };
  } else if (shot === "s19") {
    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = Math.PI * 0.44;
    redKingSpearPos = [0.05, 0.82, 0.26];
    redKingSpearRot = [0.32, 0, 1.25];
    redKingSweat = true;
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "nervous", tremble: 0.22, armPose: "hold_both" };
  } else if (shot === "s20") {
    blueKingVis = true;
    blueKingPos = [2.35, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.68, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingSweat = true;
    blueKingOpts = composeCharMotion(idlePersonality(t, "nervous", 3), beatDoubleBlink(p - 0.35), {
      expr: p > 0.62 ? "suspicious" : "nervous",
      armPose: "hold_both",
    });
  } else if (shot === "s21") {
    // Frozen wide standoff (TAG 1) — kings standing clearly in front of massive Red & Blue armies!
    redKingVis = true;
    redKingPos = [-2.4, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.18, 1.02, 0.22];
    redKingSpearRot = [0.22, 0, 0];
    redKingOpts = { ...idlePersonality(t, "frozen", 2), expr: "neutral", armPose: "idle" };

    blueKingVis = true;
    blueKingPos = [2.4, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.85, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = { ...idlePersonality(t, "frozen", 3), expr: "neutral", armPose: "idle" };
  } else if (shot === "s22") {
    const sc = subCut22(t);
    if (sc === "sunset" || sc === "day3") {
      redKingVis = true;
      redKingPos = [-2.4, 0, -60.0];
      redKingYaw = Math.PI * 0.5;
      redKingSpearPos = [0.18, 1.02, 0.22];
      redKingSpearRot = [0.22, 0, 0];
      redKingOpts = { ...idlePersonality(t, "frozen", 2), expr: "neutral", armPose: "idle" };

      blueKingVis = true;
      blueKingPos = [2.4, 0, -60.0];
      blueKingYaw = -Math.PI * 0.5;
      blueKingShieldPos = [0.0, 0.85, 0.28];
      blueKingShieldRot = [0, 0, 0];
      blueKingOpts = { ...idlePersonality(t, "frozen", 3), expr: "neutral", armPose: "idle" };
    } else if (sc === "red_grumble" || sc === "red_shout") {
      redSoldiersVis = true;
      redSoldierPositions = [[-2.65, 0, -59.65], [-2.92, 0, -60.35], [-3.02, 0, -59.05]];
      redSoldierYaw = Math.PI * 0.36;
      redSoldierOpts = {
        ...idlePersonality(t, "nervous", 4),
        expr: sc === "red_shout" ? "talking" : "angry_scowl",
        mouthOpen: sc === "red_shout" ? 0.52 + 0.38 * Math.sin(t * 24) : 0,
        armPose: sc === "red_shout" ? "raise_right" : "hips",
      };
    } else {
      blueSoldiersVis = true;
      blueSoldierPositions = [[2.65, 0, -59.65], [2.92, 0, -60.35], [3.02, 0, -59.05]];
      blueSoldierYaw = -Math.PI * 0.36;
      blueSoldierOpts = { ...idlePersonality(t, "nervous", 5), expr: "angry_scowl", armPose: "hips" };
    }
  } else if (shot === "s23") {
    blueSoldiersVis = true;
    blueSoldierPositions = [[2.65, 0, -59.65], [2.92, 0, -60.35], [3.02, 0, -59.05]];
    blueSoldierYaw = -Math.PI * 0.36;
    blueSoldierOpts = {
      ...idlePersonality(t, "nervous", 5),
      expr: "talking",
      mouthOpen: 0.55 + 0.35 * Math.sin(t * 24),
      armPose: "raise_right",
    };
  } else if (shot === "s24") {
    redSoldiersVis = true;
    redSoldierPositions = [[-2.65, 0, -59.65], [-2.92, 0, -60.35], [-3.02, 0, -59.05]];
    redSoldierYaw = Math.PI * 0.36;
    redSoldierOpts = { ...idlePersonality(t, "nervous", 4), expr: "angry_scowl", armPose: "hips" };

    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.02, 0.80, 0.25];
    redKingSpearRot = [0, 0, Math.PI * 0.5];
    redKingSweat = true;
    redKingOpts = composeCharMotion(idlePersonality(t, "nervous", 2), beatSigh(p - 0.25), {
      expr: "nervous",
      armPose: "hold_both",
    });
  } else if (shot === "s25" || shot === "s27") {
    blueKingVis = true;
    blueKingPos = [2.35, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.66, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingSweat = true;
    blueKingOpts = composeCharMotion(idlePersonality(t, "nervous", 3), beatDoubleBlink(p - 0.35), {
      expr: "nervous",
      tremble: shot === "s27" ? 0.22 : 0.08,
      armPose: "hold_both",
    });
  } else if (shot === "s26") {
    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.02, 0.80, 0.25];
    redKingSpearRot = [0, 0, Math.PI * 0.5];
    redKingSweat = true;
    redKingOpts = composeCharMotion(idlePersonality(t, "nervous", 2), beatDoubleBlink(p - 0.3), {
      expr: "nervous",
      lookX: Math.sin(t * 2.4) * 0.28,
      armPose: "hold_both",
    });
  } else if (shot === "s28") {
    const sc = subCut28(t);
    if (sc === "red_run") {
      const rw = walkAlong([36.8, 0, -0.4], [42.2, 0, -0.4], Math.min(1, p / 0.17), Math.PI * 0.5);
      redMsgVis = true;
      redMsgPos = rw.pos;
      redMsgYaw = rw.yaw;
      redMsgOpts = {
        ...idlePersonality(t, "nervous", 6),
        walkPhase: rw.walkPhase,
        runIntensity: 0.9,
        expr: "neutral",
        armPose: "hold_both",
      };
    } else if (sc === "blue_run") {
      const bw = walkAlong([42.8, 0, -0.4], [37.8, 0, -0.4], Math.min(1, (p - 0.17) / 0.12), -Math.PI * 0.5);
      blueMsgVis = true;
      blueMsgPos = bw.pos;
      blueMsgYaw = bw.yaw;
      blueMsgOpts = {
        ...idlePersonality(t, "nervous", 7),
        walkPhase: bw.walkPhase,
        runIntensity: 0.9,
        expr: "neutral",
        armPose: "hold_both",
      };
    } else if (sc === "door_wide") {
      smithVis = true;
      smithPos = [40.0, 0, -28.0];
      smithYaw = 0;
      smithOpts = { ...idlePersonality(t, "calm", 1), expr: "neutral", armPose: "idle" };
    } else if (sc === "ots_red") {
      smithVis = true;
      smithPos = [0.22, 0, -0.82];
      smithYaw = -0.28;
      smithOpts = { ...idlePersonality(t, "calm", 1), expr: "neutral", armPose: "idle" };

      redMsgVis = true;
      redMsgPos = [-0.24, 0, 0.04];
      redMsgYaw = Math.PI - 0.65;
      redMsgOpts = { ...idlePersonality(t, "nervous", 6), expr: "neutral", armPose: "hold_both" };
    } else if (sc === "ots_blue") {
      smithVis = true;
      smithPos = [0.22, 0, -0.82];
      smithYaw = -0.28;
      smithOpts = { ...idlePersonality(t, "calm", 1), expr: "neutral", armPose: "idle" };

      blueMsgVis = true;
      blueMsgPos = [-0.24, 0, 0.04];
      blueMsgYaw = Math.PI - 0.65;
      blueMsgOpts = { ...idlePersonality(t, "nervous", 7), expr: "neutral", armPose: "hold_both" };
    } else if (sc === "smith_q") {
      smithVis = true;
      smithPos = [0.0, 0, -0.82];
      smithYaw = 0;
      smithLetter = "blue";
      smithOpts = { ...idlePersonality(t, "calm", 1), expr: "deadpan", armPose: "hold_both" };
    } else {
      smithVis = true;
      smithPos = [0.0, 0, -0.82];
      smithYaw = 0;
      smithOpts = composeCharMotion(idlePersonality(t, "calm", 1), beatNod((p - 0.84) * 4.5, 1, 0.65), {
        expr: "warm_smirk",
        armPose: "idle",
      });
    }
  } else if (shot === "s29") {
    macroMode = "two_letters";
  } else if (shot === "s30") {
    smithVis = true;
    smithPos = [40.0, 0, -27.7];
    smithYaw = 0;
    smithOpts = { ...idlePersonality(t, "calm", 1), expr: "warm_smirk", armPose: "idle" };

    const rw = walkAlong([39.35, 0, -25.8], [36.2, 0, -25.4], smoothstep(p), -Math.PI * 0.5);
    redMsgVis = true;
    redMsgPos = rw.pos;
    redMsgYaw = rw.yaw;
    redMsgOpts = { ...idlePersonality(t, "nervous", 6), walkPhase: rw.walkPhase, expr: "neutral", armPose: "hold_both" };

    const bw = walkAlong([40.65, 0, -25.8], [43.8, 0, -25.4], smoothstep(p), Math.PI * 0.5);
    blueMsgVis = true;
    blueMsgPos = bw.pos;
    blueMsgYaw = bw.yaw;
    blueMsgOpts = { ...idlePersonality(t, "nervous", 7), walkPhase: bw.walkPhase, expr: "neutral", armPose: "hold_both" };
  } else if (shot === "s31") {
    const rw = walkAlong([-2.65, 0, -60.0], [-1.95, 0, -60.0], sp, Math.PI * 0.5);
    redKingVis = true;
    redKingPos = rw.pos;
    redKingYaw = rw.yaw;
    redKingSpearPos = [0.16, 1.04, 0.20];
    redKingSpearRot = [0.12, 0, 0];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), walkPhase: rw.walkPhase, expr: "angry_scowl", armPose: "hold_both" };

    const bw = walkAlong([2.65, 0, -60.0], [1.95, 0, -60.0], sp, -Math.PI * 0.5);
    blueKingVis = true;
    blueKingPos = bw.pos;
    blueKingYaw = bw.yaw;
    blueKingShieldPos = [0.0, 0.85, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = { ...idlePersonality(t, "nervous", 3), walkPhase: bw.walkPhase, expr: "angry_scowl", armPose: "hold_both" };
  } else if (shot === "s32") {
    redKingVis = true;
    redKingPos = [-2.35, 0, -60.0];
    redKingYaw = Math.PI * 0.42;
    redKingSpearPos = [0.05, 0.92, 0.24];
    redKingSpearRot = [0.18, 0, lerp(0.15, 0.85, sp)];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "angry_scowl", armPose: "hold_both" };
  } else if (shot === "s33") {
    redKingVis = true;
    redKingPos = [-2.05, 0, -59.65];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.08, 0.94, 0.50];
    redKingSpearRot = [1.22, 0, 0];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "angry_scowl", armPose: "point" };

    blueKingVis = true;
    blueKingPos = [2.25, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, lerp(0.70, 0.84, sp), 0.30];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = { ...idlePersonality(t, "nervous", 3), expr: "angry_scowl", armPose: "hold_both" };
  } else if (shot === "s34") {
    // 1m06s ("Ein Schritt."): Spear shaft runs CLEANLY in front of torso (-X = toward camera!) & right through gripping hand!
    const rw = walkAlong([-2.05, 0, -60.0], [-1.30, 0, -60.0], sp, Math.PI * 0.5);
    redKingVis = true;
    redKingPos = rw.pos;
    redKingYaw = rw.yaw;
    redKingSpearPos = [-0.18, 0.96, 0.14];
    redKingSpearRot = [Math.PI * 0.5, 0, 0];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), walkPhase: rw.walkPhase, expr: "angry_scowl", armPose: "point" };
  } else if (shot === "s35") {
    const bw = walkAlong([2.05, 0, -60.0], [1.30, 0, -60.0], sp, -Math.PI * 0.5);
    blueKingVis = true;
    blueKingPos = bw.pos;
    blueKingYaw = bw.yaw;
    // Bright silver-cobalt FRONT face angled 3/4 toward camera!
    blueKingShieldPos = [0.12, 0.94, 0.34];
    blueKingShieldRot = [0, 0.62, 0];
    blueKingOpts = { ...idlePersonality(t, "nervous", 3), walkPhase: bw.walkPhase, expr: "angry_scowl", armPose: "hold_both" };
  } else if (shot === "s36") {
    redKingVis = true;
    redKingPos = [-1.32, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.05, 1.00, 0.56];
    redKingSpearRot = [Math.PI * 0.5, 0, 0];
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "angry_scowl", armPose: "point" };
  } else if (shot === "s37") {
    macroMode = "spear_clash";
    clashShowShield = true;
  } else if (shot === "s38") {
    redKingVis = true;
    redKingPos = [-1.32, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    redKingSpearPos = [0.05, 0.86, 0.38];
    redKingSpearRot = [1.38, 0, 0];
    redKingSweat = true;
    redKingOpts = { ...idlePersonality(t, "nervous", 2), expr: "nervous", tremble: 0.25, armPose: "hold_both" };
  } else if (shot === "s39") {
    blueKingVis = true;
    blueKingPos = [1.32, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.68, 0.28];
    blueKingShieldRot = [0, 0, 0];
    blueKingSweat = true;
    blueKingOpts = { ...idlePersonality(t, "nervous", 3), expr: "nervous", tremble: 0.25, armPose: "hold_both" };
  } else if (shot === "s40" || shot === "s45" || shot === "s46") {
    redKingVis = true;
    redKingPos = [-1.58, 0, -60.0];
    redKingYaw = Math.PI * 0.5;
    // Spear shaft runs cleanly through Red King's outstretched hand (y = 0.96), gleaming blade inches from Blue Shield!
    redKingSpearPos = [0.02, 0.96, 1.15];
    redKingSpearRot = [Math.PI * 0.5, 0, 0];
    redKingOpts = { ...idlePersonality(t, "frozen", 2), expr: "nervous", armPose: "point" };

    blueKingVis = true;
    blueKingPos = [1.58, 0, -60.0];
    blueKingYaw = -Math.PI * 0.5;
    blueKingShieldPos = [0.0, 0.86, 0.32];
    blueKingShieldRot = [0, 0, 0];
    blueKingOpts = { ...idlePersonality(t, "frozen", 3), expr: "nervous", armPose: "hold_both" };
  } else if (shot === "s41") {
    smithVis = true;
    smithPos = [-0.52, 0, -0.82];
    smithYaw = lerp(-0.85, -0.25, sp);
    smithOpts = composeCharMotion(idlePersonality(t, "calm", 1), beatNod(p - 0.3, 1, 0.55), {
      expr: p > 0.35 ? "warm_smirk" : "neutral",
      armPose: "hips",
    });
  } else if (shot === "s42") {
    const sc = subCut42(t);
    macroMode = sc === "anvil" ? "iron_anvil" : sc === "disc" ? "iron_disc" : "iron_bars";
  } else if (shot === "s43") {
    macroMode = "iron_anvil";
  } else if (shot === "s44") {
    macroMode = "iron_bench";
  } else if (shot === "s47") {
    smithVis = true;
    smithPos = [0.0, 0, -0.82];
    smithYaw = 0;
    smithOpts = composeCharMotion(idlePersonality(t, "calm", 1), beatNod(p - 0.25, 1, 0.55), {
      expr: p > 0.28 ? "warm_smirk" : "deadpan",
      armPose: "idle",
    });
  }

  // Update visible rigs synchronously
  if (smithVis) updateRig(rigs.smith, smithPos, smithYaw, smithOpts);
  if (redKingVis) updateRig(rigs.redKing, redKingPos, redKingYaw, redKingOpts);
  if (blueKingVis) updateRig(rigs.blueKing, blueKingPos, blueKingYaw, blueKingOpts);
  if (redSoldiersVis) {
    rigs.redSoldiers.forEach((r, i) => updateRig(r, redSoldierPositions[i], redSoldierYaw, redSoldierOpts));
  }
  if (blueSoldiersVis) {
    rigs.blueSoldiers.forEach((r, i) => updateRig(r, blueSoldierPositions[i], blueSoldierYaw, blueSoldierOpts));
  }
  if (redMsgVis) updateRig(rigs.redMsg, redMsgPos, redMsgYaw, redMsgOpts);
  if (blueMsgVis) updateRig(rigs.blueMsg, blueMsgPos, blueMsgYaw, blueMsgOpts);

  const isForge = stageCenter[0] === 0 && stageCenter[1] === 0 && stageCenter[2] === 0;
  const isNight = stageCenter[0] === 40;

  return (
    <>
      {/* Sky/Ground Hemisphere Fill — calibrated to ORIG Rec.709 character & ground luminance! */}
      <hemisphereLight
        args={[
          isNight ? "#4f75c9" : isForge ? "#ffb478" : sky === "overcast" ? "#b8c4d4" : "#ffe6cc",
          isNight ? "#1c2d5c" : isForge ? "#472512" : "#6c7838",
          isNight ? 1.15 : isForge ? 0.72 : sky === "overcast" ? 1.40 : sky === "mist" ? 1.45 : 1.38,
        ]}
      />

      {/* SINGLE GPU-Safe 2048×2048 Shadow-Casting Key Light */}
      <directionalLight
        position={[stageCenter[0] + 6, stageCenter[1] + 9, stageCenter[2] + 7]}
        intensity={isNight ? 0.92 : isForge ? 1.12 : sky === "overcast" ? 1.78 : sky === "mist" ? 1.85 : 2.15}
        color={isNight ? "#9cbaff" : isForge ? "#ffc488" : sky === "sunset" ? "#ffa670" : "#fff5e6"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />

      {/* Strictly NON-SHADOW Fake-GI Local Bounce PointLights (castShadow ALWAYS OFF!) */}
      {isForge && (
        <>
          {/* Warm Hearth Fire Glow */}
          <pointLight
            position={[-1.55, 1.55, -2.0]}
            intensity={3.8 + 0.35 * Math.sin(t * 11.4)}
            distance={9.5}
            decay={2}
            color="#ff8c38"
          />
          {/* Overhead Warm Amber Fill */}
          <pointLight position={[0.45, 2.35, 0.65]} intensity={2.3} distance={8.5} decay={2} color="#ffd7a3" />
        </>
      )}
      {isNight && stageCenter[2] === -25 && (
        <>
          <pointLight position={[40.0, 1.65, -27.2]} intensity={6.2} distance={11.5} decay={2} color="#ffb959" />
          {/* Balanced moonlight fill on night workshop facade so stonework & messengers match ORIG luma ~28! */}
          <pointLight position={[40.0, 3.2, -20.8]} intensity={5.2} distance={18} decay={2} color="#7ea8ff" />
        </>
      )}
      {isNight && stageCenter[2] === 0 && (
        <>
          <pointLight position={[40.0, 3.4, 3.2]} intensity={6.5} distance={22} decay={2} color="#82adff" />
          <pointLight position={[37.5, 2.4, 2.5]} intensity={4.2} distance={18} decay={2} color="#a8c9ff" />
        </>
      )}
      {isMacro15(shot) && (
        <>
          <pointLight
            position={[-0.9, 23.2, 2.4]}
            intensity={
              shot === "s42" || shot === "s43"
                ? 4.6
                : shot === "s44"
                ? 3.8
                : shot === "s01" || shot === "s04" || shot === "s29"
                ? 3.0
                : 2.4
            }
            distance={12}
            decay={2}
            color={shot === "s01" || shot === "s29" || shot === "s44" ? "#ffda9e" : "#f2f7ff"}
          />
          <pointLight
            position={[1.4, 21.8, 2.2]}
            intensity={shot === "s42" || shot === "s43" || shot === "s44" ? 3.0 : 1.8}
            distance={11}
            decay={2}
            color="#d0e0f8"
          />
        </>
      )}

      {/* 3D World Stages */}
      <ForgeAndFieldWorld
        t={t}
        skyMode={sky}
        macroMode={macroMode}
        macroP={macroP}
        clashShowShield={clashShowShield}
      />

      {/* Active Characters & Attached 3D Props (Crowns/Helmets/Sweat portaled directly into rig.headGroup — ZERO floating!) */}
      {smithVis && (
        <group position={smithPos} rotation={[0, smithYaw, 0]}>
          <primitive object={rigs.smith.root} />
          {createPortal(<BlacksmithApron3D />, rigs.smith.torsoGroup)}
          {smithLetter !== "none" && (
            <HeldLetter3D
              position={[0.0, 0.88, 0.28]}
              sealColor={smithLetter === "red" ? "#c41e28" : "#1c4db8"}
              scale={1.15}
            />
          )}
        </group>
      )}

      {redKingVis && (
        <group position={redKingPos} rotation={[0, redKingYaw, 0]}>
          <primitive object={rigs.redKing.root} />
          {createPortal(
            <>
              <RedCrown3D
                headTilt={redKingOpts.headTilt ?? 0}
                headShiftX={redKingOpts.headShiftX ?? 0}
              />
              {redKingSweat && <SweatDrop3D position={[0.165, 0.20, 0.045]} scale={0.44} />}
            </>,
            rigs.redKing.headGroup
          )}
          {redKingSpearVis && (
            <HeldSpear3D position={redKingSpearPos} rotation={redKingSpearRot} />
          )}
        </group>
      )}

      {blueKingVis && (
        <group position={blueKingPos} rotation={[0, blueKingYaw, 0]}>
          <primitive object={rigs.blueKing.root} />
          {createPortal(
            <>
              <BlueCrown3D
                headTilt={blueKingOpts.headTilt ?? 0}
                headShiftX={blueKingOpts.headShiftX ?? 0}
              />
              {blueKingSweat && <SweatDrop3D position={[0.165, 0.20, 0.045]} scale={0.44} />}
            </>,
            rigs.blueKing.headGroup
          )}
          {blueKingShieldVis && (
            <HeldShield3D position={blueKingShieldPos} rotation={blueKingShieldRot} radius={0.46} />
          )}
        </group>
      )}

      {redSoldiersVis &&
        rigs.redSoldiers.map((rig, i) => (
          <group key={`rs-${i}`} position={redSoldierPositions[i]} rotation={[0, redSoldierYaw, 0]}>
            <primitive object={rig.root} />
            {createPortal(
              <KettleHelmet3D
                faction="red"
                headTilt={redSoldierOpts.headTilt ?? 0}
                headShiftX={redSoldierOpts.headShiftX ?? 0}
              />,
              rig.headGroup
            )}
            <HeldSpear3D position={[-0.24, 1.05, 0.12]} rotation={[0, 0, 0.04]} length={2.2} />
          </group>
        ))}

      {blueSoldiersVis &&
        rigs.blueSoldiers.map((rig, i) => (
          <group key={`bs-${i}`} position={blueSoldierPositions[i]} rotation={[0, blueSoldierYaw, 0]}>
            <primitive object={rig.root} />
            {createPortal(
              <KettleHelmet3D
                faction="blue"
                headTilt={blueSoldierOpts.headTilt ?? 0}
                headShiftX={blueSoldierOpts.headShiftX ?? 0}
              />,
              rig.headGroup
            )}
            <HeldSpear3D position={[0.24, 1.05, 0.12]} rotation={[0, 0, -0.04]} length={2.2} />
          </group>
        ))}

      {redMsgVis && (
        <group position={redMsgPos} rotation={[0, redMsgYaw, 0]}>
          <primitive object={rigs.redMsg.root} />
          <HeldLetter3D position={[0.04, 0.86, 0.25]} sealColor="#c41e28" />
        </group>
      )}

      {blueMsgVis && (
        <group position={blueMsgPos} rotation={[0, blueMsgYaw, 0]}>
          <primitive object={rigs.blueMsg.root} />
          <HeldLetter3D position={[0.04, 0.86, 0.25]} sealColor="#1c4db8" />
        </group>
      )}

      {/* Klaus / HD-2D Post-Processing Stack */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.3, widthFar: 1.25 }}
        bloomIntensity={0.28}
        grade="off"
        grainSeed={frame}
      />
    </>
  );
};

// ============================================================================
// DIEGETIC OVERLAYS (TAG 1 / TAG 3 / TAG 7, Question Graphic, Reply Banner)
// ============================================================================

const DiegeticBadge: React.FC<{ t: number; shot: ShotKey15 }> = ({ t, shot }) => {
  // Day counter pills matching ORIG #21 & #22 (TAG 1 at 33s, TAG 3 right at 34s, TAG 7 at 35.3s)!
  let dayLabel: string | null = null;
  if (shot === "s21") dayLabel = "TAG 1";
  else if (shot === "s22") {
    const sc = subCut22(t);
    if (sc === "sunset" || sc === "day3") dayLabel = "TAG 3";
    else if (sc === "red_grumble") dayLabel = "TAG 7";
  }

  // Soldiers revolt yellow-white top shout banner matching ORIG 38s–40s!
  const showRevoltBanner =
    (shot === "s22" && subCut22(t) === "red_shout") ||
    shot === "s23" ||
    (shot === "s24" && shotProgress15(t, "s24") < 0.45);

  // Blacksmith floating question graphic in s28f
  const showSmithQuestion = shot === "s28" && subCut28(t) === "smith_q";

  // Bold golden reply title in s30 fading out cleanly at 60.1s (matching ORIG 60s!)
  const showGoldenReply = shot === "s30" && shotProgress15(t, "s30") < 0.72;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {dayLabel && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(18, 22, 30, 0.72)",
            border: "3px solid rgba(255,255,255,0.88)",
            borderRadius: 12,
            padding: "10px 36px",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 52,
            letterSpacing: 3,
            color: "#ffffff",
            textShadow: "0 4px 10px rgba(0,0,0,0.85)",
          }}
        >
          {dayLabel}
        </div>
      )}

      {showRevoltBanner && (
        <div
          style={{
            position: "absolute",
            top: 255,
            left: "50%",
            transform: "translateX(-50%)",
            width: "84%",
            textAlign: "center",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 56,
            lineHeight: 1.12,
            color: "#ffd84d",
            WebkitTextStroke: "3px #140c1a",
            textShadow: "0 6px 14px rgba(0,0,0,0.92)",
          }}
        >
          „KÄMPFT ENDLICH –<br />ODER LASST UNS<br />NACH HAUSE!“
        </div>
      )}

      {showSmithQuestion && (
        <div
          style={{
            position: "absolute",
            top: "23%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "84%",
            textAlign: "center",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            textTransform: "uppercase",
            lineHeight: 1.18,
          }}
        >
          <div
            style={{
              fontSize: 58,
              color: "#ffffff",
              WebkitTextStroke: "3px #140c1a",
              textShadow: "0 6px 14px rgba(0,0,0,0.92)",
            }}
          >
            „WAS IST STÄRKER?
          </div>
          <div
            style={{
              fontSize: 64,
              color: "#ffd447",
              WebkitTextStroke: "3px #140c1a",
              textShadow: "0 6px 14px rgba(0,0,0,0.92)",
              marginTop: 8,
            }}
          >
            SPEER ODER SCHILD?“
          </div>
        </div>
      )}

      {showGoldenReply && (
        <div
          style={{
            position: "absolute",
            top: "36%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "86%",
            textAlign: "center",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 70,
            lineHeight: 1.15,
            color: "#ffd84d",
            WebkitTextStroke: "3.5px #120b18",
            textShadow: "0 8px 22px rgba(0,0,0,0.95)",
            letterSpacing: 1.5,
          }}
        >
          „GREIFT AN –<br />UND FINDET ES HERAUS.“
        </div>
      )}
    </AbsoluteFill>
  );
};

export const Ep15SpeerUndSchild: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot15(t);

  // Move captions cleanly to top on prop-centered macro shots (s01, s29, s42b/c, s43, s44)
  const subTop =
    shot === "s01" ||
    shot === "s29" ||
    shot === "s42" ||
    shot === "s43" ||
    shot === "s44";

  // Hide duplicate bottom subtitles during centered big-text cards (s30 golden title)
  const showSubs = subtitles && shot !== "s30";

  return (
    <AbsoluteFill style={{ backgroundColor: "#14100c" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <Ep15Scene t={t} frame={frame} />
      </ThreeCanvas>

      <DiegeticBadge t={t} shot={shot} />

      {showSubs && (
        <Subtitles
          words={WORDS}
          maxWordsPerLine={3}
          maxChars={22}
          position={subTop ? "top" : "bottom"}
          uppercase={true}
        />
      )}

      <SafeZones mode={safeZone} />

      <Audio src={staticFile("audio/ep15-speer-und-schild.wav")} />
    </AbsoluteFill>
  );
};
