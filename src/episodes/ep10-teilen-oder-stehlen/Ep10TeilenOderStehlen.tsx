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
import {
  applyCamPose,
  CAM_CURVES,
  crashZoomPunch,
  handheld,
  jumpCutPunchIn,
  type CamPose,
} from "../../engine/camCraft";
import {
  beatBreathHold,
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
import wordsData from "../../../episodes/ep10-teilen-oder-stehlen/voice/words.json";
import {
  JONAS_CFG,
  PAIR1_A_CFG,
  PAIR1_B_CFG,
  PAIR2_A_CFG,
  PAIR2_B_CFG,
  PAIR3_BULLY_CFG,
  PAIR3_OPP_CFG,
  SPECTATOR_CFGS,
  VIKTOR_CFG,
} from "./cast";
import {
  activeShot10,
  B10,
  drawMainVaultWall,
  drawOverheadBanner,
  drawPodiumScreen,
  inRange,
  makeScreenTex,
  rangeProgress,
  S10,
  type ShotKey10,
} from "./screens";
import { VaultWorld } from "./VaultWorld";
import { Ep10HudOverlays } from "./HudOverlays";

export const EP10_FRAMES = B10.total_frames;
const WORDS = wordsData as WordTiming[];

interface SpectatorSlot {
  x: number;
  y: number;
  z: number;
  side: "left" | "right";
  cfgIdx: number;
  seed: number;
  tier: "lower" | "upper";
}

/**
 * 28 tightly packed stadium spectators standing behind the LEFT fence (14 viewers, all facing RIGHT +X)
 * and behind the RIGHT fence (14 viewers, all facing LEFT -X) — facing each other across the arena!
 */
const SPECTATOR_SLOTS: SpectatorSlot[] = (() => {
  const slots: SpectatorSlot[] = [];
  const zFront = [-2.85, -1.90, -0.95, 0.0, 0.95, 1.90, 2.75];
  const zBack = [-2.40, -1.45, -0.50, 0.45, 1.40, 2.35, 3.05];

  (["left", "right"] as const).forEach((side, sIdx) => {
    const sign = side === "left" ? -1 : 1;
    // Front row directly behind the glowing arena fence (x = ±2.94, y = 0)
    zFront.forEach((z, i) => {
      slots.push({
        x: sign * 2.94,
        y: 0,
        z,
        side,
        cfgIdx: (i + sIdx * 3) % SPECTATOR_CFGS.length,
        seed: 101 + sIdx * 40 + i * 5,
        tier: "lower",
      });
    });
    // Raised second tier on bleacher riser (x = ±3.82, y = 0.78)
    zBack.forEach((z, i) => {
      slots.push({
        x: sign * 3.82,
        y: 0.78,
        z,
        side,
        cfgIdx: (i * 3 + 2 + sIdx * 2) % SPECTATOR_CFGS.length,
        seed: 201 + sIdx * 40 + i * 7,
        tier: "upper",
      });
    });
  });
  return slots;
})();

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));

function isSubTop(t: number): boolean {
  const s = activeShot10(t);
  return (
    s === "a1_buttons_macro" ||
    s === "a1_two_strangers" ||
    s === "a1_hand_hover" ||
    s === "a1_rules_flash" ||
    s === "a2_rule_green" ||
    s === "a2_rule_red" ||
    s === "a2_rule_doppel" ||
    s === "a2_rule_noshare" ||
    s === "a2_zero_ticker_wide" ||
    s === "a2_zero_ticker_zoom" ||
    s === "a3_viktor_hud" ||
    s === "a3_jonas_hud" ||
    s === "a3_shards_macro" ||
    s === "a4_sparks_console" ||
    s === "a4_locked_hud" ||
    s === "a4_rule_callback" ||
    s === "a4_proof_jonas" ||
    s === "a4_proof_viktor_red" ||
    s === "a4_split_checkmate" ||
    s === "a5_hand_tremble" ||
    s === "a5_slam_green"
  );
}

/**
 * Computes the exact 3D camera pose for every shot in our 66-shot Profile A table.
 * Mixes bright golden monolith hooks, tight button macros, 3/4 close-ups, OTS duels,
 * low Dutch-angle chair smash crash-zoom, and crimson alarm countdowns.
 */
function evalEp10Camera(t: number, shot: ShotKey10): CamPose {
  const r = S10[shot];
  const p = rangeProgress(t, r);
  const eHeavy = CAM_CURVES.drift(p);
  const eLand = CAM_CURVES.drift(p);

  let pos: [number, number, number] = [0, 2.2, 6.0];
  let look: [number, number, number] = [0, 1.45, -0.35];
  let fov = 44;
  let roll = 0;

  switch (shot) {
    // === ACT 1 · EXACT 1:1 EP05 45-DEGREE CORNER $1.000.000.000 GLASS CUBE SLAM (0.00..1.43s) ===
    case "a1_gold_monolith": {
      const fastP = 1 - Math.pow(1 - p, 2.4);
      const slamShake =
        t >= 0.26 && t < 0.62
          ? Math.sin((t - 0.26) * 78) * 0.14 * Math.exp(-(t - 0.26) * 9) * 0.62
          : 0;
      // Exact ep05 Shot #01 45-degree corner orbit (0.72 -> 0.90 rad), clean headroom from frame 0 to 43!
      const orbAngle = lerp(0.72, 0.90, fastP);
      const dist = lerp(4.25, 3.30, fastP);
      pos = [
        Math.cos(orbAngle) * dist + slamShake,
        lerp(2.55 * 0.62, 1.98 * 0.62, fastP) + slamShake * 0.6,
        -1.60 + Math.sin(orbAngle) * dist,
      ];
      look = [0, lerp(2.15 * 0.62, 1.90 * 0.62, fastP), -1.60];
      fov = lerp(48, 43, fastP);
      break;
    }
    case "a1_buttons_macro":
      // Shot 2: LEFT fenced stadium crowd + Viktor podium + giant $1B glass cube on the right!
      pos = [lerp(1.95, 1.78, eLand), 1.82, lerp(3.75, 3.45, eLand)];
      look = [-1.22, 1.40, -0.55];
      fov = 48;
      break;
    case "a1_two_strangers":
      // Shot 3: Mirror dolly on RIGHT fenced stadium crowd + Jonas podium + giant $1B glass cube on the left!
      pos = [lerp(-1.95, -1.78, eHeavy), 1.82, lerp(3.75, 3.45, eHeavy)];
      look = [1.22, 1.40, -0.55];
      fov = 48;
      break;
    case "a1_timer_0300":
      // Shot 4 ("TEILEN oder STEHLEN"): Full wide arena face-off showing BOTH podiums + giant $1B glass cube + lifted monitor!
      pos = [0, 2.25, lerp(8.35, 7.85, eHeavy)];
      look = [0, 2.05, -0.55];
      fov = 52;
      break;
    case "a1_hand_hover":
      // Shot 5 ("3 MINUTEN Zeit."): Crisp overhead 03:00 timer banner (lifted y=6.95)!
      pos = [0, 6.45, lerp(3.75, 3.45, eHeavy)];
      look = [0, 6.95, -2.85];
      fov = 46;
      break;
    case "a1_vault_orbit": {
      // Shot 6 ("Das Geld: in einem Glaswürfel."): Exact ep05 Shot #06 -45° corner push onto the $1B glass cube!
      pos = [
        lerp(-4.65 * 0.62, -4.0 * 0.62, eHeavy),
        lerp(2.55 * 0.62, 2.35 * 0.62, eHeavy),
        -1.60 + lerp(4.65 * 0.62, 4.0 * 0.62, eHeavy),
      ];
      look = [0, 1.9 * 0.62, -1.60];
      fov = 42;
      break;
    }
    case "a1_rules_flash":
      // Clean full view of lifted Rules Monitor (y=4.30) — 100% above the $1B glass cube!
      pos = [0, 4.35, lerp(3.45, 3.05, eLand)];
      look = [0, 4.30, -4.15];
      fov = 45;
      break;

    // === ACT 2a · RULES WALL & CHEKHOV CLUE (lifted +1.10m cleanly above $1B cube!) ===
    case "a2_rule_green":
      pos = [0, 4.95, lerp(3.25, 3.00, eHeavy)];
      look = [0, 4.95, -4.15];
      fov = 44;
      break;
    case "a2_rule_green_split":
      pos = [0, 2.05, lerp(7.1, 6.75, eHeavy)];
      look = [0, 1.48, -0.35];
      fov = 48;
      break;
    case "a2_rule_red":
      pos = [0, 4.45, lerp(3.25, 3.00, eHeavy)];
      look = [0, 4.45, -4.15];
      fov = 44;
      break;
    case "a2_rule_red_steal":
      pos = [lerp(0.62, 0.74, eHeavy), 1.70, lerp(2.70, 2.52, eHeavy)];
      look = [1.48, 1.42, -0.05];
      fov = 40;
      break;
    case "a2_rule_doppel":
      pos = [0, 3.95, lerp(3.35, 3.00, eLand)];
      look = [0, 3.95, -4.15];
      fov = 44;
      break;
    case "a2_rule_burn_macro":
      // Dramatic high ep05 flamethrower shot showing hazard nozzle + roaring flame jet onto $1B glass cube!
      pos = [lerp(1.45, 1.15, eHeavy), lerp(3.45, 3.05, eHeavy), lerp(1.85, 1.45, eHeavy)];
      look = [0, 1.95, -1.60];
      fov = 48;
      break;
    case "a2_rule_noshare":
      pos = [0, 3.60, lerp(3.45, 3.10, eLand)];
      look = [0, 3.60, -4.15];
      fov = 44;
      break;

    // === ACT 2b · 3-PAIR FAIL MONTAGE (opens with fenced spectator stand pan!) ===
    case "a2_greed_title":
      pos = [lerp(0.15, 0.65, eHeavy), 1.92, 3.35];
      look = [-2.95, 1.42, lerp(-0.85, 0.35, eHeavy)];
      fov = 46;
      break;
    case "a2_p1_cry":
      pos = [-0.65, 1.65, lerp(2.20, 2.02, eHeavy)];
      look = [-1.55, 1.48, -0.15];
      fov = 36;
      break;
    case "a2_p1_both_red":
      pos = [0, 2.05, lerp(7.15, 6.85, eHeavy)];
      look = [0, 1.45, -0.25];
      fov = 48;
      break;
    case "a2_p1_fire":
      pos = [lerp(1.45, 1.22, eHeavy), 3.10, lerp(1.55, 1.25, eHeavy)];
      look = [0, 1.55, -1.60];
      fov = 48;
      break;
    case "a2_p2_handshake":
      pos = [0, 1.92, lerp(6.95, 6.55, eHeavy)];
      look = [0, 1.45, -0.25];
      fov = 46;
      break;
    case "a2_p2_betray_grin":
      pos = [0.68, 1.66, lerp(2.12, 1.94, eHeavy)];
      look = [1.55, 1.52, -0.15];
      fov = 34;
      break;
    case "a2_p2_steal_100m":
      pos = [0, 2.10, lerp(7.20, 6.90, eHeavy)];
      look = [0, 1.48, -0.3];
      fov = 48;
      break;
    case "a2_p3_bully_threat":
      pos = [-0.58, 1.58, lerp(2.12, 1.94, eHeavy)];
      look = [-1.55, 1.52, -0.15];
      fov = 36;
      roll = 0.03;
      break;
    case "a2_p3_both_red":
      pos = [0, 2.05, lerp(7.10, 6.80, eHeavy)];
      look = [0, 1.45, -0.25];
      fov = 48;
      break;
    case "a2_p3_fire":
      pos = [lerp(-1.45, -1.22, eHeavy), 3.10, lerp(1.55, 1.25, eHeavy)];
      look = [0, 1.55, -1.60];
      fov = 48;
      break;
    case "a2_zero_ticker_wide":
      pos = [0, 5.95, lerp(5.4, 4.9, eHeavy)];
      look = [0, 6.85, -2.85];
      fov = 46;
      break;
    case "a2_zero_ticker_zoom":
      pos = [0, 6.55, lerp(4.75, 4.35, eLand)];
      look = [0, 6.95, -2.85];
      fov = 46;
      break;

    // === ACT 3 · FINALE VIKTOR vs JONAS & WTF CHAIR SMASH ===
    case "a3_vault_doors":
      pos = [lerp(-0.55, 0.55, eHeavy), 2.75, lerp(8.1, 7.35, eHeavy)];
      look = [0, 1.75, -0.55];
      fov = 50;
      break;
    case "a3_viktor_reveal":
      pos = [-0.48, 1.62, lerp(2.45, 2.12, eLand)];
      look = [-1.55, 1.48, -0.15];
      fov = 36;
      break;
    case "a3_viktor_hud":
      // Pulled cleanly back so full "$20.000.000.000" podium plaque fits with breathing margins!
      pos = [-0.90, 0.92, lerp(2.85, 2.55, eLand)];
      look = [-1.22, 0.56, 0.28];
      fov = 40;
      break;
    case "a3_jonas_reveal":
      pos = [0.48, 1.62, lerp(2.45, 2.12, eLand)];
      look = [1.55, 1.48, -0.15];
      fov = 36;
      break;
    case "a3_jonas_hud":
      // Pulled cleanly back so full "JONAS · STUDENT / $0" podium plaque fits cleanly!
      pos = [0.90, 0.92, lerp(2.85, 2.55, eLand)];
      look = [1.22, 0.56, 0.28];
      fov = 40;
      break;
    case "a3_faceoff_wide":
      pos = [0, 2.05, lerp(7.35, 7.0, eHeavy)];
      look = [0, 1.48, -0.25];
      fov = 48;
      break;
    case "a3_viktor_lean":
      pos = [-0.62, 1.64, lerp(2.05, 1.88, eHeavy)];
      look = [-1.55, 1.52, -0.15];
      fov = 34;
      break;
    case "a3_viktor_cu":
      pos = [-0.85, 1.65, lerp(1.52, 1.32, eHeavy)];
      look = [-1.55, 1.56, -0.15];
      fov = 30;
      break;
    case "a3_jonas_calm_cu":
      pos = [0.85, 1.64, lerp(1.52, 1.32, eHeavy)];
      look = [1.55, 1.54, -0.15];
      fov = 30;
      break;
    case "a3_timer_0100":
      pos = [0, 6.45, lerp(3.6, 3.2, eLand)];
      look = [0, 6.95, -2.85];
      fov = 44;
      break;
    case "a3_jonas_stand":
      pos = [0.35, 1.55, lerp(3.05, 2.70, eHeavy)];
      look = [1.62, 1.32, 0.05];
      fov = 40;
      break;
    case "a3_chair_raise":
      pos = [0.25, 1.22, lerp(2.75, 2.55, eHeavy)];
      look = [1.55, 1.62, 0.05];
      fov = 42;
      roll = -0.06;
      break;
    case "a3_chair_impact": {
      const cz = crashZoomPunch(t - r[0], 2.35, 1.65, { mode: "impact" });
      pos = [0.48 + cz.shake[0] * 0.14, 1.65 + cz.shake[1] * 0.14, cz.distance];
      look = [1.22, 1.12, 0.28];
      fov = 38;
      roll = 0.05;
      break;
    }
    case "a3_shards_macro":
      pos = [lerp(0.95, 1.08, eHeavy), 1.48, lerp(1.55, 1.38, eHeavy)];
      look = [1.05, 0.94, 0.28];
      fov = 34;
      break;
    case "a3_viktor_shock_cu":
      pos = [-0.82, 1.66, lerp(1.52, 1.28, eLand)];
      look = [-1.55, 1.56, -0.15];
      fov = 30;
      break;

    // === ACT 4 · LOCK-IN & ASYMMETRIC 1-STEP PROOF ===
    case "a4_sparks_console":
      pos = [lerp(1.05, 1.20, eHeavy), 1.48, lerp(1.58, 1.45, eHeavy)];
      look = [1.22, 0.95, 0.28];
      fov = 36;
      break;
    case "a4_jonas_press_red":
      pos = [0.35, 1.60, lerp(2.45, 2.15, eHeavy)];
      look = [1.45, 1.30, 0.05];
      fov = 38;
      break;
    case "a4_locked_hud":
      pos = [1.35, 1.48, lerp(1.48, 1.28, eLand)];
      look = [1.38, 0.94, 0.28];
      fov = 34;
      break;
    case "a4_viktor_yell_wide":
      pos = [0.25, 1.82, lerp(4.25, 3.85, eHeavy)];
      look = [-1.95, 1.58, -0.35];
      fov = 44;
      break;
    case "a4_viktor_yell_cu":
      pos = [-0.85, 1.66, lerp(1.48, 1.26, eHeavy)];
      look = [-1.55, 1.55, -0.15];
      fov = 30;
      roll = -0.03;
      break;
    case "a4_jonas_point":
      pos = [0.45, 1.62, lerp(2.30, 2.12, eHeavy)];
      look = [1.55, 1.48, -0.15];
      fov = 36;
      break;
    case "a4_rule_callback":
      pos = [0, 3.95, lerp(3.4, 3.05, eLand)];
      look = [0, 3.95, -4.15];
      fov = 44;
      break;
    case "a4_proof_jonas":
      pos = [0, 4.75, lerp(3.45, 3.10, eLand)];
      look = [0, 4.75, -4.15];
      fov = 44;
      break;
    case "a4_jonas_smirk":
      pos = [0.85, 1.64, lerp(1.48, 1.30, eHeavy)];
      look = [1.55, 1.54, -0.15];
      fov = 30;
      break;
    case "a4_proof_viktor_red":
      pos = [0, 3.95, lerp(3.45, 3.10, eLand)];
      look = [0, 3.95, -4.15];
      fov = 44;
      break;
    case "a4_viktor_sweat":
      pos = [-0.85, 1.66, lerp(1.48, 1.28, eHeavy)];
      look = [-1.55, 1.56, -0.15];
      fov = 30;
      break;
    case "a4_proof_viktor_green":
      // TWIST 2a: Tight smug close-up on Viktor laughing ice-cold ("Auf MEINEM Namen stehen $0!")
      pos = [-0.82, 1.66, lerp(1.52, 1.24, eLand)];
      look = [-1.55, 1.56, -0.15];
      fov = 30;
      break;
    case "a4_split_checkmate":
      // TWIST 2a Wall Reveal: "⚠️ STEUERTRICK ENTHÜLLT · VIKTORS KONTO: $0"
      pos = [0, 4.30, lerp(3.65, 3.30, eHeavy)];
      look = [0, 4.30, -4.15];
      fov = 46;
      break;
    case "a4_standoff_tension":
      pos = [0, 1.98, lerp(7.15, 6.85, eHeavy)];
      look = [0, 1.48, -0.25];
      fov = 48;
      break;

    // === ACT 5 · CRIMSON ALARM, 0.45s DROP, GOLD EXPLOSION & LOOP TAIL ===
    case "a5_alarm_0010":
      pos = [0, 6.45, lerp(3.6, 3.2, eLand)];
      look = [0, 6.95, -2.85];
      fov = 44;
      break;
    case "a5_vault_dark_crimson":
      // TWIST 2b: Tight calm close-up on Jonas smiling & pointing straight into the LIVE camera ("Das Finanzamt schaut zu!")
      pos = [0.82, 1.65, lerp(1.52, 1.24, eHeavy)];
      look = [1.55, 1.54, -0.15];
      fov = 30;
      break;
    case "a5_hand_tremble":
      pos = [-1.05, 1.48, lerp(1.52, 1.34, eHeavy)];
      look = [-1.08, 0.94, 0.28];
      fov = 34;
      roll = 0.03;
      break;
    case "a5_glasses_reflect":
      pos = [-0.85, 1.66, lerp(1.42, 1.22, eHeavy)];
      look = [-1.55, 1.56, -0.15];
      fov = 29;
      break;
    case "a5_countdown_321":
      pos = [0, 4.30, lerp(3.65, 3.30, eHeavy)];
      look = [0, 4.30, -4.15];
      fov = 46;
      break;
    case "a5_slam_green": {
      const cz = crashZoomPunch(t - r[0], 1.62, 1.25, { mode: "impact" });
      pos = [-1.38 + cz.shake[0] * 0.09, 1.48 + cz.shake[1] * 0.09, cz.distance];
      look = [-1.38, 0.94, 0.28];
      fov = 36;
      break;
    }
    case "a5_gold_flash":
      pos = [0, 2.15, lerp(6.8, 7.35, eHeavy)];
      look = [0, 1.55, -0.45];
      fov = 48;
      break;
    case "a5_jonas_100m":
      pos = [0.45, 1.62, lerp(2.40, 2.08, eHeavy)];
      look = [1.55, 1.50, -0.15];
      fov = 36;
      break;
    case "a5_viktor_defeat":
      pos = [-0.52, 1.68, lerp(2.25, 2.08, eHeavy)];
      look = [-1.55, 1.45, -0.15];
      fov = 36;
      break;
    case "a5_jonas_smirk_end":
      pos = [0.85, 1.65, lerp(1.45, 1.26, eHeavy)];
      look = [1.55, 1.55, -0.15];
      fov = 30;
      break;
    case "a5_debate_loop":
      pos = [0, 2.05, lerp(7.25, 7.05, eHeavy)];
      look = [0, 1.48, -0.35];
      fov = 48;
      break;
  }

  return {
    pos,
    look,
    fov,
    roll,
  };
}

const Ep10Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot10(t);
  const camPose = evalEp10Camera(t, shot);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  // Determine lighting / Klaus mood phase (ep05 winning Royal-Blue Stadium -> Crimson Fury -> Blinding Gold!)
  const isJackpot = t >= B10.gold_explosion;
  const isAlarm = t >= B10.ten_seconds && t < B10.gold_explosion;
  const isFire =
    inRange(t, S10.a2_rule_burn_macro) ||
    inRange(t, S10.a2_p1_fire) ||
    inRange(t, S10.a2_p3_fire);

  const mood: KlausMood = isJackpot
    ? "golden_miracle"
    : isAlarm
    ? "warm_bunker"
    : t < B10.rules_intro
    ? "day_yard"
    : "cold_shock";

  setKlausMood(mood);

  // ep05-calibrated Royal Cobalt-Blue stadium fog (#0d1f47 -> #260912 crimson alarm -> #f5e096 blinding gold!)
  const fogHex = isJackpot ? "#f5e096" : isAlarm ? "#260912" : isFire ? "#261516" : "#0d1f47";
  const fogDensity = isJackpot ? 0.010 : isAlarm ? 0.019 : 0.012;
  if (!(scene.fog instanceof THREE.FogExp2)) {
    scene.fog = new THREE.FogExp2(fogHex, fogDensity);
  } else {
    scene.fog.color.set(fogHex);
    scene.fog.density = fogDensity;
  }
  scene.background = new THREE.Color(fogHex);

  // Dynamic Canvas2D 3D Screen textures
  const screens = useMemo(() => {
    return {
      overhead: makeScreenTex(1024, 320),
      wall: makeScreenTex(768, 840),
      leftPod: makeScreenTex(512, 256),
      rightPod: makeScreenTex(512, 256),
    };
  }, []);

  drawOverheadBanner(screens.overhead.ctx, t);
  screens.overhead.tex.needsUpdate = true;
  drawMainVaultWall(screens.wall.ctx, t);
  screens.wall.tex.needsUpdate = true;
  drawPodiumScreen(screens.leftPod.ctx, "left", t);
  screens.leftPod.tex.needsUpdate = true;
  drawPodiumScreen(screens.rightPod.ctx, "right", t);
  screens.rightPod.tex.needsUpdate = true;

  // Soft blurred contact shadow texture under standing characters
  const shadowMat = useMemo(() => {
    const tex = createContactShadowTexture();
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
  }, []);

  // flat2D 3x-supersampled Bezier live character cards (+ 8 shared live spectator cards!)
  const cards = useMemo(() => {
    return {
      jonas: createLiveCharCard(JONAS_CFG, 0.24, true),
      viktor: createLiveCharCard(VIKTOR_CFG, 0.24, true),
      p1a: createLiveCharCard(PAIR1_A_CFG, 0.24, true),
      p1b: createLiveCharCard(PAIR1_B_CFG, 0.24, true),
      p2a: createLiveCharCard(PAIR2_A_CFG, 0.24, true),
      p2b: createLiveCharCard(PAIR2_B_CFG, 0.24, true),
      p3a: createLiveCharCard(PAIR3_BULLY_CFG, 0.24, true),
      p3b: createLiveCharCard(PAIR3_OPP_CFG, 0.24, true),
    };
  }, []);

  const spectatorCardsLeft = useMemo(
    () => SPECTATOR_CFGS.map((cfg) => createLiveCharCard(cfg, 0.30, true)),
    []
  );
  const spectatorCardsRight = useMemo(
    () => SPECTATOR_CFGS.map((cfg) => createLiveCharCard(cfg, 0.30, true)),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(cards).forEach((c) => c.dispose());
      spectatorCardsLeft.forEach((c) => c.dispose());
      spectatorCardsRight.forEach((c) => c.dispose());
      screens.overhead.tex.dispose();
      screens.wall.tex.dispose();
      screens.leftPod.tex.dispose();
      screens.rightPod.tex.dispose();
      shadowMat.dispose();
    };
  }, [cards, spectatorCardsLeft, spectatorCardsRight, screens, shadowMat]);

  // Determine which pair stands at the podiums
  const showFinale = t >= B10.finale_viktor || t < B10.pair1_cry;
  const showPair1 = t >= B10.pair1_cry && t < B10.pair2_shake;
  const showPair2 = t >= B10.pair2_shake && t < B10.pair3_bully;
  const showPair3 = t >= B10.pair3_bully && t < B10.finale_viktor;

  const leftPos: [number, number, number] = [-1.55, 0, -0.15];
  const rightPos: [number, number, number] = [1.55, 0, -0.15];
  const yawToCam = (x: number, z: number) => Math.atan2(camPose.pos[0] - x, camPose.pos[2] - z);

  // Story prop animation flags
  const greenSmashed = t >= S10.a3_chair_impact[0] + 0.14;
  const sparksIntensity =
    greenSmashed && t < B10.jonas_points
      ? Math.max(0.25, 1.0 - (t - S10.a3_chair_impact[0]) * 0.08)
      : greenSmashed && t < B10.gold_explosion
      ? 0.22
      : 0;
  const jonasRedLocked = t >= S10.a4_jonas_press_red[0] + 0.35;
  const viktorGreenPressed = t >= S10.a5_slam_green[0] + 0.28;
  const jackpotBurst = isJackpot ? Math.min(1, (t - B10.gold_explosion) / 0.35) : 0;

  let chairSwing = 0;
  if (inRange(t, S10.a3_chair_raise)) {
    chairSwing = rangeProgress(t, S10.a3_chair_raise) * 0.5;
  } else if (inRange(t, S10.a3_chair_impact)) {
    chairSwing = 0.5 + rangeProgress(t, S10.a3_chair_impact) * 0.5;
  } else if (t >= S10.a3_chair_impact[1]) {
    chairSwing = 0; // chair dropped back on floor out of the way
  }

  // Helper: animated speech mouthOpen pulse for dialogue/shouting beats
  const talkPulse = (phase: number, base = 0.25, amp = 0.52) =>
    Math.max(0.06, Math.min(0.95, base + amp * (0.5 + 0.5 * Math.sin(phase * 17.5) * Math.cos(phase * 7.3))));

  // === UPDATE HERO & ANTAGONIST LIVE CHARACTER CARDS WITH RICH DISNEY ACTING ===
  if (showFinale) {
    // Viktor (Left podium, facing right +X toward opponent/camera)
    let vExpr: ModernExpr = "suspicious";
    let vArm: ArmPose = "hips";
    let vMouth: number | undefined = undefined;
    let vAction: number | undefined = undefined;
    let vForceFront = false;
    let vLayers = [
      idlePersonality(t, "confident", 11),
      eyeSaccade(t, [
        { t: 0, x: 0.35, y: 0.0 },
        { t: 3.5, x: 0.15, y: 0.35 },
        { t: 6.2, x: 0.45, y: -0.1 },
      ]),
    ];

    if (t < B10.pair1_cry) {
      // Act 1 & Act 2a: evaluating the 100M hoard & hovering over buttons
      const pAct = rangeProgress(t, S10.a1_two_strangers);
      vExpr = t < B10.one_button ? "eager_grin" : "suspicious";
      vArm = inRange(t, S10.a1_hand_hover) ? "reach_button" : "hips";
      vAction = inRange(t, S10.a1_hand_hover) ? 0.35 + 0.55 * CAM_CURVES.heavy(rangeProgress(t, S10.a1_hand_hover)) : undefined;
      vLayers = [
        idlePersonality(t, "confident", 11),
        beatLeanIn(t - S10.a1_two_strangers[0], 1.8, 1, 0.55),
        beatHeadTurnArc(t - S10.a1_vault_orbit[0], -1, 1, 0.9),
        eyeSaccade(t, [
          { t: S10.a1_two_strangers[0], x: 0.45, y: 0.05 },
          { t: S10.a1_two_strangers[0] + 0.65, x: 0.15, y: 0.35 },
          { t: S10.a1_vault_orbit[0] + 0.3, x: 0.4, y: -0.15 },
        ]),
      ];
      void pAct;
    } else if (inRange(t, S10.a3_vault_doors) || inRange(t, S10.a3_viktor_reveal) || inRange(t, S10.a3_viktor_hud)) {
      vExpr = "sinister_grin";
      vArm = "hips";
      vMouth = 0.22 + 0.12 * Math.sin(t * 4);
      vForceFront = inRange(t, S10.a3_viktor_reveal);
      vLayers = [
        idlePersonality(t, "confident", 11),
        beatNod(t - (S10.a3_viktor_reveal[0] + 0.15), 0.75),
        eyeSaccade(t, [
          { t: S10.a3_viktor_reveal[0], x: -0.25, y: 0.05 },
          { t: S10.a3_viktor_reveal[0] + 0.55, x: 0.38, y: -0.05 },
        ]),
      ];
    } else if (t >= B10.viktor_taunt && t < S10.a3_viktor_shock_cu[0]) {
      // Viktor smugly taunting Jonas ("Ich brauch das Geld nicht...")
      vExpr = "sinister_grin";
      vArm = inRange(t, S10.a3_viktor_cu) ? "point" : "hips";
      vAction = inRange(t, S10.a3_viktor_cu) ? CAM_CURVES.land(rangeProgress(t, S10.a3_viktor_cu)) : undefined;
      vMouth = talkPulse(t - B10.viktor_taunt, 0.18, 0.46);
      vForceFront = inRange(t, S10.a3_viktor_lean) || inRange(t, S10.a3_viktor_cu);
      vLayers = [
        idlePersonality(t, "confident", 11),
        beatLeanIn(t - (B10.viktor_taunt + 0.15), 2.2, 1, 0.75),
        beatHeadTurnArc(t - S10.a3_viktor_cu[0], -1, 1, 0.9),
        eyeSaccade(t, [
          { t: S10.a3_viktor_lean[0], x: 0.35, y: 0.0 },
          { t: S10.a3_viktor_cu[0] + 0.4, x: 0.15, y: -0.08 },
        ]),
      ];
    } else if (inRange(t, S10.a3_viktor_shock_cu)) {
      // Viktor's jaw drops after chair smash!
      const p = rangeProgress(t, S10.a3_viktor_shock_cu);
      vExpr = "shock";
      vArm = "idle";
      vMouth = lerp(0.15, 0.85, CAM_CURVES.land(p));
      vForceFront = true;
      vLayers = [
        idlePersonality(t, "nervous", 11),
        beatStartle(t - (S10.a3_viktor_shock_cu[0] + 0.04), 0.75),
        eyeSaccade(t, [
          { t: S10.a3_viktor_shock_cu[0], x: 0.45, y: 0.25 },
          { t: S10.a3_viktor_shock_cu[0] + 0.35, x: 0.55, y: -0.1 },
        ]),
      ];
    } else if (inRange(t, S10.a4_viktor_yell_wide) || inRange(t, S10.a4_viktor_yell_cu)) {
      // Viktor explodes yelling ("Bist du WAHNSINNIG?!")
      vExpr = "furious_shout";
      vArm = "point";
      vAction = 0.6 + 0.4 * Math.sin(t * 14);
      vMouth = talkPulse(t - S10.a4_viktor_yell_wide[0], 0.42, 0.50);
      vForceFront = inRange(t, S10.a4_viktor_yell_cu);
      vLayers = [
        idlePersonality(t, "nervous", 11),
        beatStartle(t - S10.a4_viktor_yell_wide[0], 0.65),
        beatLeanIn(t - S10.a4_viktor_yell_wide[0], 1.6, 1, 0.9),
        beatHeadShake(t - (S10.a4_viktor_yell_cu[0] + 0.08), 0.95),
      ];
    } else if (t >= B10.proof_viktor_red && t < B10.proof_viktor_green) {
      // Viktor realizes he is trapped in the -$20 Billion math!
      const pSw = rangeProgress(t, S10.a4_viktor_sweat);
      vExpr = pSw > 0.35 ? "angry_panic" : "nervous";
      vArm = "idle";
      vMouth = lerp(0.12, 0.48, pSw);
      vForceFront = inRange(t, S10.a4_viktor_sweat);
      vLayers = [
        idlePersonality(t, "nervous", 11),
        beatDoubleTake(t - (S10.a4_viktor_sweat[0] + 0.1), 1),
        eyeSaccade(t, [
          { t: S10.a4_viktor_sweat[0], x: 0.0, y: -0.45 },
          { t: S10.a4_viktor_sweat[0] + 0.45, x: 0.48, y: 0.15 },
          { t: S10.a4_viktor_sweat[0] + 0.9, x: -0.25, y: 0.35 },
        ]),
      ];
    } else if (t >= B10.proof_viktor_green && t < B10.ten_seconds) {
      // TWIST 2a: Viktor suddenly LAUGHS ice-cold ("Vermögen läuft auf meine FRAU — auf meinem Namen $0!")
      vExpr = "eager_grin";
      vArm = "hips";
      vMouth = talkPulse(t - B10.proof_viktor_green, 0.34, 0.44);
      vForceFront = inRange(t, S10.a4_proof_viktor_green);
      vLayers = [
        idlePersonality(t, "confident", 11),
        beatNod(t - (B10.proof_viktor_green + 0.25), 0.7),
        beatHeadShake(t - (B10.proof_viktor_green + 1.4), 0.65),
      ];
    } else if (t >= B10.ten_seconds && t < B10.viktor_breaks) {
      // TWIST 2b: Finanzamt LIVE broadcast shock -> trembling panic over RED button!
      vExpr = t >= B10.hand_trembles ? "shock" : "angry_panic";
      vArm = "reach_button";
      vAction = 0.55 + 0.18 * Math.sin(t * 22);
      vMouth = 0.38 + 0.24 * Math.sin(t * 10);
      vForceFront = inRange(t, S10.a5_glasses_reflect);
      vLayers = [
        idlePersonality(t, "nervous", 11),
        beatStartle(t - B10.hand_trembles, 0.8),
        beatBreathHold(t - B10.tension_drop_start, 0.48),
        eyeSaccade(t, [
          { t: S10.a5_glasses_reflect[0], x: 0.15, y: 0.42 },
          { t: S10.a5_glasses_reflect[0] + 0.38, x: -0.35, y: 0.38 },
          { t: S10.a5_glasses_reflect[0] + 0.72, x: 0.25, y: 0.45 },
        ]),
      ];
    } else if (inRange(t, S10.a5_slam_green)) {
      // Viktor breaks and SLAMS GREEN!
      const p = rangeProgress(t, S10.a5_slam_green);
      vExpr = "furious_shout";
      vArm = "reach_button";
      vAction = Math.min(1, p * 2.4);
      vMouth = 0.68;
      vLayers = [
        idlePersonality(t, "nervous", 11),
        beatLeanIn(t - S10.a5_slam_green[0], 0.9, 1, 1.0),
      ];
    } else if (t >= B10.gold_explosion) {
      // Defeated shock & heavy sigh
      vExpr = inRange(t, S10.a5_viktor_defeat) ? "sad_plead" : "shock";
      vArm = "idle";
      vMouth = inRange(t, S10.a5_viktor_defeat) ? 0.26 : 0.62;
      vForceFront = inRange(t, S10.a5_viktor_defeat);
      vLayers = [
        idlePersonality(t, "calm", 11),
        beatSigh(t - (S10.a5_viktor_defeat[0] + 0.08), 1.0),
        beatHeadShake(t - (S10.a5_viktor_defeat[0] + 0.55), 0.75),
      ];
    }

    const vView = vForceFront
      ? { view: "three_quarter" as const, facing: 1 as const }
      : autoViewFromCamera(leftPos, Math.PI / 2, camPose.pos);
    cards.viktor.update(
      composeCharMotion(
        {
          ...vView,
          expr: vExpr,
          armPose: vArm,
          mouthOpen: vMouth,
          actionPhase: vAction,
          facing: 1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 11,
        } as DrawCharOpts,
        ...vLayers
      )
    );

    // Jonas (Right podium, facing left -X toward opponent/camera)
    let jExpr: ModernExpr = "neutral";
    let jArm: ArmPose = "idle";
    let jMouth: number | undefined = undefined;
    let jAction: number | undefined = undefined;
    let jForceFront = false;
    let jLayers = [
      idlePersonality(t, "calm", 22),
      eyeSaccade(t, [
        { t: 0, x: -0.35, y: 0.0 },
        { t: 3.2, x: -0.15, y: 0.25 },
        { t: 6.5, x: -0.4, y: -0.1 },
      ]),
    ];

    if (t < B10.pair1_cry) {
      jExpr = t < B10.one_button ? "suspicious" : "neutral";
      jArm = inRange(t, S10.a1_buttons_macro) ? "reach_button" : "idle";
      jAction = inRange(t, S10.a1_buttons_macro) ? 0.25 + 0.55 * CAM_CURVES.heavy(rangeProgress(t, S10.a1_buttons_macro)) : undefined;
      jLayers = [
        idlePersonality(t, "calm", 22),
        beatHeadTurnArc(t - S10.a1_two_strangers[0], 1, -1, 1.1),
      ];
    } else if (inRange(t, S10.a3_jonas_reveal) || inRange(t, S10.a3_jonas_hud) || inRange(t, S10.a3_faceoff_wide)) {
      jExpr = "neutral";
      jArm = "hips";
      jForceFront = inRange(t, S10.a3_jonas_reveal);
      jLayers = [
        idlePersonality(t, "calm", 22),
        beatNod(t - (S10.a3_jonas_reveal[0] + 0.25), 0.55),
        eyeSaccade(t, [
          { t: S10.a3_jonas_reveal[0], x: 0.2, y: 0.1 },
          { t: S10.a3_jonas_reveal[0] + 0.6, x: -0.38, y: -0.05 },
        ]),
      ];
    } else if (inRange(t, S10.a3_jonas_calm_cu)) {
      jExpr = "deadpan";
      jForceFront = true;
      jLayers = [
        idlePersonality(t, "calm", 22),
        beatNod(t - (S10.a3_jonas_calm_cu[0] + 0.20), 0.55),
        eyeSaccade(t, [
          { t: S10.a3_jonas_calm_cu[0], x: -0.4, y: 0.0 },
          { t: S10.a3_jonas_calm_cu[0] + 0.65, x: -0.1, y: 0.35 },
        ]),
      ];
    } else if (inRange(t, S10.a3_jonas_stand) || inRange(t, S10.a3_chair_raise) || inRange(t, S10.a3_chair_impact)) {
      const pAct = inRange(t, S10.a3_chair_impact)
        ? 0.6 + 0.4 * rangeProgress(t, S10.a3_chair_impact)
        : rangeProgress(t, S10.a3_chair_raise);
      jExpr = "angry_scowl";
      jArm = "hold_both";
      jAction = Math.max(0.15, pAct);
      jMouth = inRange(t, S10.a3_chair_impact) ? 0.52 : 0.12;
      jForceFront = true;
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatLeanIn(t - S10.a3_chair_impact[0], 0.7, -1, 0.95),
      ];
    } else if (inRange(t, S10.a4_jonas_press_red)) {
      const p = rangeProgress(t, S10.a4_jonas_press_red);
      jExpr = "warm_smirk";
      jArm = "reach_button";
      jAction = CAM_CURVES.land(p);
      jMouth = 0.22;
      jForceFront = true;
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatLeanIn(t - (S10.a4_jonas_press_red[0] + 0.08), 0.85, -1, 0.75),
      ];
    } else if (inRange(t, S10.a4_jonas_point)) {
      const p = rangeProgress(t, S10.a4_jonas_point);
      jExpr = "warm_smirk";
      jArm = "point";
      jAction = CAM_CURVES.land(p);
      jMouth = 0.28;
      jForceFront = true;
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatNod(t - (S10.a4_jonas_point[0] + 0.12), 0.65),
        eyeSaccade(t, [
          { t: S10.a4_jonas_point[0], x: -0.35, y: 0.0 },
          { t: S10.a4_jonas_point[0] + 0.45, x: 0.0, y: -0.45 },
        ]),
      ];
    } else if (inRange(t, S10.a4_jonas_smirk) || inRange(t, S10.a4_standoff_tension)) {
      jExpr = inRange(t, S10.a4_standoff_tension) ? "deadpan" : "warm_smirk";
      jArm = "hips";
      jMouth = inRange(t, S10.a4_standoff_tension) ? 0.06 : 0.24 + 0.1 * Math.sin(t * 5);
      jForceFront = inRange(t, S10.a4_jonas_smirk);
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatHeadTurnArc(t - S10.a4_jonas_smirk[0], 1, 0, 0.8),
        beatNod(t - (S10.a4_jonas_smirk[0] + 0.35), 0.55),
      ];
    } else if (inRange(t, S10.a5_vault_dark_crimson)) {
      // TWIST 2b: Jonas smiles calmly & points straight into the LIVE camera ("Diese Show läuft LIVE — und das Finanzamt schaut zu!")
      jExpr = "warm_smirk";
      jArm = "point";
      jAction = CAM_CURVES.land(rangeProgress(t, S10.a5_vault_dark_crimson));
      jMouth = talkPulse(t - S10.a5_vault_dark_crimson[0], 0.28, 0.38);
      jForceFront = true;
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatNod(t - (S10.a5_vault_dark_crimson[0] + 0.20), 0.7),
        eyeSaccade(t, [
          { t: S10.a5_vault_dark_crimson[0], x: -0.25, y: 0.0 },
          { t: S10.a5_vault_dark_crimson[0] + 0.45, x: 0.0, y: 0.0 },
        ]),
      ];
    } else if (t >= B10.gold_explosion) {
      // Radiant triumph & confident closing smirk!
      const pWin = rangeProgress(t, S10.a5_jonas_100m);
      jExpr = inRange(t, S10.a5_jonas_smirk_end) ? "warm_smirk" : "happy_relief";
      jArm = inRange(t, S10.a5_gold_flash) ? "raise_right" : "hips";
      jAction = inRange(t, S10.a5_gold_flash) ? CAM_CURVES.land(rangeProgress(t, S10.a5_gold_flash)) : undefined;
      jMouth = inRange(t, S10.a5_jonas_smirk_end) ? 0.32 : lerp(0.38, 0.72, pWin);
      jForceFront = inRange(t, S10.a5_jonas_100m) || inRange(t, S10.a5_jonas_smirk_end);
      jLayers = [
        idlePersonality(t, "confident", 22),
        beatNod(t - (S10.a5_jonas_100m[0] + 0.15), 0.75),
        beatNod(t - (S10.a5_jonas_smirk_end[0] + 0.20), 0.65),
        eyeSaccade(t, [
          { t: S10.a5_jonas_smirk_end[0], x: -0.3, y: 0.0 },
          { t: S10.a5_jonas_smirk_end[0] + 0.5, x: 0.0, y: 0.0 },
        ]),
      ];
    }

    const jView = jForceFront
      ? { view: "three_quarter" as const, facing: -1 as const }
      : autoViewFromCamera(rightPos, -Math.PI / 2, camPose.pos);
    cards.jonas.update(
      composeCharMotion(
        {
          ...jView,
          expr: jExpr,
          armPose: jArm,
          mouthOpen: jMouth,
          actionPhase: jAction,
          facing: -1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 22,
        } as DrawCharOpts,
        ...jLayers
      )
    );
  }

  // Update Montage Pairs with vivid, unmistakable acting & animated arms/mouths!
  if (showPair1) {
    const pCry = rangeProgress(t, S10.a2_p1_cry);
    const pSlam = rangeProgress(t, S10.a2_p1_both_red);
    const vL = inRange(t, S10.a2_p1_cry)
      ? { view: "three_quarter" as const, facing: 1 as const }
      : autoViewFromCamera(leftPos, Math.PI / 2, camPose.pos);
    const vR = autoViewFromCamera(rightPos, -Math.PI / 2, camPose.pos);
    cards.p1a.update(
      composeCharMotion(
        {
          ...vL,
          expr: inRange(t, S10.a2_p1_cry) ? "sad_plead" : "shock",
          armPose: inRange(t, S10.a2_p1_cry) ? "plead" : "reach_button",
          mouthOpen: inRange(t, S10.a2_p1_cry) ? talkPulse(t - S10.a2_p1_cry[0], 0.28, 0.45) : 0.72,
          actionPhase: inRange(t, S10.a2_p1_cry) ? 0.35 + 0.55 * Math.sin(pCry * Math.PI) : CAM_CURVES.land(pSlam),
          facing: 1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 31,
        },
        idlePersonality(t, "nervous", 31),
        beatHeadShake(t - S10.a2_p1_cry[0], 0.85),
        beatLeanIn(t - S10.a2_p1_both_red[0], 0.7, 1, 0.9)
      )
    );
    cards.p1b.update(
      composeCharMotion(
        {
          ...vR,
          expr: inRange(t, S10.a2_p1_fire) ? "shock" : "suspicious",
          armPose: "reach_button",
          mouthOpen: inRange(t, S10.a2_p1_fire) ? 0.75 : 0.15,
          actionPhase: CAM_CURVES.land(pSlam),
          facing: -1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 32,
        },
        idlePersonality(t, "nervous", 32),
        beatLeanIn(t - S10.a2_p1_both_red[0], 0.7, -1, 0.9)
      )
    );
  } else if (showPair2) {
    const pGrin = rangeProgress(t, S10.a2_p2_betray_grin);
    const vL = autoViewFromCamera(leftPos, Math.PI / 2, camPose.pos);
    const vR = inRange(t, S10.a2_p2_betray_grin)
      ? { view: "three_quarter" as const, facing: -1 as const }
      : autoViewFromCamera(rightPos, -Math.PI / 2, camPose.pos);
    cards.p2a.update(
      composeCharMotion(
        {
          ...vL,
          expr: inRange(t, S10.a2_p2_steal_100m) ? "shock" : "happy_relief",
          armPose: inRange(t, S10.a2_p2_handshake) ? "reach_button" : "idle",
          mouthOpen: inRange(t, S10.a2_p2_steal_100m) ? 0.82 : 0.45,
          actionPhase: CAM_CURVES.land(rangeProgress(t, S10.a2_p2_handshake)),
          facing: 1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 41,
        },
        idlePersonality(t, "calm", 41),
        beatNod(t - S10.a2_p2_handshake[0], 0.65),
        beatStartle(t - S10.a2_p2_steal_100m[0], 0.8)
      )
    );
    cards.p2b.update(
      composeCharMotion(
        {
          ...vR,
          expr: "sinister_grin",
          armPose: inRange(t, S10.a2_p2_betray_grin) ? "reach_button" : "hips",
          mouthOpen: lerp(0.18, 0.58, pGrin),
          actionPhase: CAM_CURVES.land(pGrin),
          facing: -1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 42,
        },
        idlePersonality(t, "confident", 42),
        beatLeanIn(t - S10.a2_p2_betray_grin[0], 0.85, -1, 0.85),
        eyeSaccade(t, [
          { t: S10.a2_p2_betray_grin[0], x: -0.4, y: 0.0 },
          { t: S10.a2_p2_betray_grin[0] + 0.45, x: 0.0, y: 0.2 },
        ])
      )
    );
  } else if (showPair3) {
    const pBully = rangeProgress(t, S10.a2_p3_bully_threat);
    const vL = inRange(t, S10.a2_p3_bully_threat)
      ? { view: "three_quarter" as const, facing: 1 as const }
      : autoViewFromCamera(leftPos, Math.PI / 2, camPose.pos);
    const vR = autoViewFromCamera(rightPos, -Math.PI / 2, camPose.pos);
    cards.p3a.update(
      composeCharMotion(
        {
          ...vL,
          expr: "furious_shout",
          armPose: inRange(t, S10.a2_p3_bully_threat) ? "point" : "reach_button",
          mouthOpen: talkPulse(t - S10.a2_p3_bully_threat[0], 0.45, 0.48),
          actionPhase: 0.45 + 0.55 * Math.sin(pBully * Math.PI * 2),
          facing: 1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 51,
        },
        idlePersonality(t, "nervous", 51),
        beatLeanIn(t - S10.a2_p3_bully_threat[0], 1.1, 1, 1.0),
        beatHeadShake(t - S10.a2_p3_bully_threat[0], 0.9)
      )
    );
    cards.p3b.update(
      composeCharMotion(
        {
          ...vR,
          expr: "angry_panic",
          armPose: "reach_button",
          mouthOpen: 0.58,
          actionPhase: CAM_CURVES.land(rangeProgress(t, S10.a2_p3_both_red)),
          facing: -1,
          walkPhase: 0,
          liveTime: t,
          liveSeed: 52,
        },
        idlePersonality(t, "nervous", 52),
        beatStartle(t - S10.a2_p3_bully_threat[0], 0.85)
      )
    );
  }

  // Update opposing Left Crowd (facing RIGHT +1) & Right Crowd (facing LEFT -1) behind the arena fences!
  for (let i = 0; i < SPECTATOR_CFGS.length; i++) {
    const seed = 101 + i * 13;
    let sExpr: ModernExpr = i % 2 === 0 ? "eager_grin" : "neutral";
    let sArm: ArmPose = i % 3 === 0 ? "hips" : "idle";
    let sMouth: number | undefined = undefined;
    let sAction: number | undefined = undefined;

    if (isJackpot) {
      sExpr = i % 2 === 0 ? "happy_relief" : "amazed_smile";
      sArm = i % 2 === 0 ? "wave" : "raise_right";
      sMouth = 0.55 + 0.25 * Math.sin(t * 7 + i);
      sAction = 0.5 + 0.5 * Math.sin(t * 6 + i);
    } else if (isAlarm) {
      sExpr = i % 2 === 0 ? "shock" : "nervous";
      sArm = "idle";
      sMouth = 0.35 + 0.15 * Math.sin(t * 9 + i);
    } else if (greenSmashed && t < B10.proof_jonas) {
      sExpr = i % 2 === 0 ? "shock" : "awe_gasp";
      sArm = i % 3 === 0 ? "raise_right" : "idle";
      sMouth = 0.65;
    } else if (isFire) {
      sExpr = "shock";
      sMouth = 0.6;
    } else if (t >= B10.greed_wins && t < B10.finale_viktor) {
      sExpr = i % 2 === 0 ? "suspicious" : "nervous";
      sArm = i % 3 === 1 ? "point" : "hips";
    }

    const baseMotion = idlePersonality(t, isAlarm || greenSmashed ? "nervous" : "calm", seed);
    spectatorCardsLeft[i].update(
      composeCharMotion(
        {
          view: "three_quarter",
          facing: 1, // Left stand faces RIGHT across the arena!
          expr: sExpr,
          armPose: sArm,
          mouthOpen: sMouth,
          actionPhase: sAction,
          walkPhase: 0,
          liveTime: t,
          liveSeed: seed,
        },
        baseMotion
      )
    );
    spectatorCardsRight[i].update(
      composeCharMotion(
        {
          view: "three_quarter",
          facing: -1, // Right stand faces LEFT across the arena!
          expr: sExpr,
          armPose: sArm,
          mouthOpen: sMouth,
          actionPhase: sAction,
          walkPhase: 0,
          liveTime: t,
          liveSeed: seed + 50,
        },
        idlePersonality(t, isAlarm || greenSmashed ? "nervous" : "calm", seed + 50)
      )
    );
  }

  const leftCard = showPair1 ? cards.p1a : showPair2 ? cards.p2a : showPair3 ? cards.p3a : cards.viktor;
  const rightCard = showPair1 ? cards.p1b : showPair2 ? cards.p2b : showPair3 ? cards.p3b : cards.jonas;

  // ep05-matched bright high-contrast Royal-Blue Studio Lighting (Y 0-3s >= 95, dark crimson alarm, blinding gold TwJmp!)
  const keyColor = isJackpot ? "#fff6d6" : isAlarm ? "#ff8e99" : t < B10.rules_intro ? "#fff2db" : "#e8f2ff";
  const keyIntensity = isJackpot ? 3.8 : isAlarm ? 1.55 : t < B10.rules_intro ? 2.45 : 2.15;
  const hemiSky = isJackpot ? "#fff4cc" : isAlarm ? "#ff4a58" : "#8ec0ff";
  const hemiGround = isJackpot ? "#ffd24a" : isAlarm ? "#4a0c18" : "#2c3c6b";
  const hemiIntensity = isJackpot ? 1.85 : isAlarm ? 0.65 : 1.15;

  const isPureCubeRight = inRange(t, S10.a1_gold_monolith);
  const isPureCubeLeft = inRange(t, S10.a1_vault_orbit);
  const isPureCubeShot = isPureCubeRight || isPureCubeLeft;
  const hideStandSide: "left" | "right" | null = isPureCubeRight
    ? "right"
    : isPureCubeLeft
    ? "left"
    : null;

  return (
    <>
      {/* Single 2048x2048 directional shadow caster (GPU-safe!) */}
      <directionalLight
        position={[5.5, 11.5, 6.5]}
        intensity={keyIntensity}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-5}
        shadow-camera-near={1}
        shadow-camera-far={25}
      />
      <hemisphereLight args={[hemiSky, hemiGround, hemiIntensity]} />
      {/* Non-shadow ep05-style studio bounce lights (NEVER castShadow on pointLights!) */}
      <pointLight
        position={[0, 3.8, 0.8]}
        color={isFire ? "#ff6a18" : isAlarm ? "#ff2636" : "#ffefc8"}
        intensity={isJackpot ? 24 : isAlarm ? 10 : 12}
        distance={18}
        decay={2}
      />
      <pointLight
        position={[-4.5, 4.0, 4.2]}
        color={isAlarm ? "#ff2e44" : "#6bbcff"}
        intensity={isAlarm ? 16 : 16}
        distance={20}
        decay={2}
      />
      <pointLight
        position={[4.5, 4.0, 4.2]}
        color={sparksIntensity > 0.1 ? "#5ef2ff" : isAlarm ? "#ff384c" : "#8cc4ff"}
        intensity={sparksIntensity > 0.1 ? 20 : 15}
        distance={20}
        decay={2}
      />

      <VaultWorld
        t={t}
        overheadTex={screens.overhead.tex}
        wallTex={screens.wall.tex}
        leftPodiumTex={screens.leftPod.tex}
        rightPodiumTex={screens.rightPod.tex}
        showHookBills={isPureCubeShot}
        hideDuelPodiums={isPureCubeShot}
        hideStandSide={hideStandSide}
        fireIntensity={isFire ? 1.0 : 0}
        greenSmashed={greenSmashed}
        sparksIntensity={sparksIntensity}
        jonasRedLocked={jonasRedLocked}
        viktorGreenPressed={viktorGreenPressed}
        chairSwing={chairSwing}
        jackpotBurst={jackpotBurst}
        isAlarm={isAlarm}
      />

      {/* Left Character (Viktor or Montage Player A) + Soft Grounded Contact Shadow */}
      {!isPureCubeShot && (
      <group position={leftPos}>
        <mesh
          position={[0, 1.08, 0]}
          rotation={[0, yawToCam(leftPos[0], leftPos[2]), 0]}
          material={leftCard.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.36, 2.26]} />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
          <planeGeometry args={[1.12, 0.70]} />
        </mesh>
      </group>
      )}

      {/* Right Character (Jonas or Montage Player B) + Soft Grounded Contact Shadow */}
      {!isPureCubeShot && (
      <group position={rightPos}>
        <mesh
          position={[0, 1.08, 0]}
          rotation={[0, yawToCam(rightPos[0], rightPos[2]), 0]}
          material={rightCard.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.34, 2.22]} />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
          <planeGeometry args={[1.10, 0.68]} />
        </mesh>
      </group>
      )}

      {/* 28 Live Animated Stadium Spectators (keep background crowd alive behind $1B cube; cull only camera-side stand!) */}
      {SPECTATOR_SLOTS.filter((slot) => slot.side !== hideStandSide).map((slot, idx) => (
        <group key={idx} position={[slot.x, slot.y, slot.z]}>
          <mesh
            position={[0, 1.02, 0]}
            rotation={[0, yawToCam(slot.x, slot.z), 0]}
            material={(slot.side === "left" ? spectatorCardsLeft : spectatorCardsRight)[slot.cfgIdx].mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.22, 2.04]} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
            <planeGeometry args={[0.96, 0.58]} />
          </mesh>
        </group>
      ))}

      {/* Klaus / HD-2D Post-Processing Stack */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={isJackpot ? 0.72 : t < 3.0 ? 0.55 : 0.42}
        grade={isJackpot ? "day" : "off"}
        grainSeed={frame}
      />
    </>
  );
};

export const Ep10TeilenOderStehlen: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0d14" }}>
      <Audio src={staticFile("episodes/ep10-teilen-oder-stehlen/mix.wav")} />
      <AbsoluteFill>
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          dpr={1}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
        >
          <Ep10Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      <Ep10HudOverlays t={t} />

      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={isSubTop(t) ? "top" : "bottom"}
          fontSize={56}
        />
      ) : null}

      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
