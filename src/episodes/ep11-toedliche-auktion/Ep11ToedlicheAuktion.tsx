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
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadShake,
  beatLeanIn,
  beatNod,
  beatSigh,
  beatStartle,
  beatWeightShift,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep11-toedliche-auktion/voice/words.json";
import { HEINRICH_CFG, HOST_LUKAS_CFG, MARKUS_CFG, VIP_GUEST_CFGS } from "./cast";
import {
  activeShot11,
  B11,
  drawAuctionBoard,
  drawCreditTerminal,
  drawOverheadRibbon,
  inRange,
  makeScreenTex,
  rangeProgress,
  S11,
  type ShotKey11,
} from "./screens";
import { AuctionWorld } from "./AuctionWorld";
import { Ep11HudOverlays } from "./HudOverlays";

export const EP11_FRAMES = B11.total_frames;
const WORDS = wordsData as WordTiming[];

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));

function withHandheld(pose: CamPose, t: number, amp = 0.022, freqScale = 1.6): CamPose {
  const [dx, dy, dz] = handheld(t, amp, freqScale);
  return {
    ...pose,
    pos: [pose.pos[0] + dx, pose.pos[1] + dy, pose.pos[2] + dz],
  };
}

function withCrashPunch(
  pose: CamPose,
  localT: number,
  fovClose: number,
  shakeAmp = 0.032
): CamPose {
  const cz = crashZoomPunch(localT, pose.fov, fovClose, {
    mode: "impact",
    windupDur: 0.14,
    rushDur: 0.16,
    shakeAmp,
  });
  return {
    ...pose,
    pos: [pose.pos[0] + cz.shake[0], pose.pos[1] + cz.shake[1], pose.pos[2]],
    fov: cz.distance,
  };
}

interface VipSlot {
  x: number;
  y: number;
  z: number;
  cfgIdx: number;
  seed: number;
}

const VIP_SLOTS: VipSlot[] = [
  // Row 1 tightly packed across 9:16 portrait view (z = 4.78, y = 0)
  { x: -2.55, y: 0, z: 4.78, cfgIdx: 0, seed: 11 },
  { x: -1.55, y: 0, z: 4.78, cfgIdx: 1, seed: 22 },
  { x: -0.55, y: 0, z: 4.78, cfgIdx: 2, seed: 33 },
  { x: 0.55, y: 0, z: 4.78, cfgIdx: 3, seed: 44 },
  { x: 1.55, y: 0, z: 4.78, cfgIdx: 4, seed: 55 },
  { x: 2.55, y: 0, z: 4.78, cfgIdx: 5, seed: 66 },
  // Row 2 elevated riser (z = 6.38, y = 0.46)
  { x: -2.75, y: 0.46, z: 6.38, cfgIdx: 6, seed: 77 },
  { x: -1.75, y: 0.46, z: 6.38, cfgIdx: 7, seed: 88 },
  { x: -0.75, y: 0.46, z: 6.38, cfgIdx: 0, seed: 99 },
  { x: 0.75, y: 0.46, z: 6.38, cfgIdx: 1, seed: 110 },
  { x: 1.75, y: 0.46, z: 6.38, cfgIdx: 2, seed: 121 },
  { x: 2.75, y: 0.46, z: 6.38, cfgIdx: 3, seed: 132 },
];

function isBoardShot(shot: ShotKey11): boolean {
  return (
    shot === "a1_trap_card" ||
    shot === "a2_board_500m" ||
    shot === "a2_board_999" ||
    shot === "a3_board_1b_plus_1" ||
    shot === "a3_math_h_quit" ||
    shot === "a3_math_h_win" ||
    shot === "a3_math_m_quit" ||
    shot === "a3_math_m_win" ||
    shot === "a4_bid_1_5b" ||
    shot === "a5_host_deduct"
  );
}

function isSubTop(t: number): boolean {
  const s = activeShot11(t);
  return (
    isBoardShot(s) ||
    s === "a4_credit_limit_red" ||
    s === "a4_tension_gavel" ||
    s === "a4_sold_slam" ||
    s === "a5_bill_flip_spielgeld"
  );
}

/**
 * Per-shot camera choreography for all 5 Acts (54 shots).
 * Portrait 9:16 tight framing: emotional close-ups frame head ~55-65% portrait width,
 * LED board shots frame full board unobstructed, macro prop shots frame gavel/credit/bill tightly.
 */
function computeCamPose(t: number): CamPose {
  const shot: ShotKey11 = activeShot11(t);
  const p = rangeProgress(t, S11[shot]);
  const localT = Math.max(0, t - S11[shot][0]);
  const e = CAM_CURVES.land(p);

  switch (shot) {
    // === ACT 1: EP05-GRADE PARADOX HOOK ===
    case "a1_vault_slam": {
      // Iconic 45° golden glass vault drop push-in
      return {
        pos: [lerp(3.50, 2.95, e), lerp(2.15, 1.82, e), lerp(1.85, 1.05, e)],
        look: [0.95, 1.56, -2.75],
        fov: lerp(46, 42, e),
        roll: 0,
      };
    }
    case "a1_dollar_one":
      // Live 3D hero medium shot framing Lukas + golden vault + FULL uncropped LED board ($1B / STARTGEBOT: $1)!
      return {
        pos: [lerp(-0.32, -0.10, e), lerp(2.58, 2.42, e), lerp(4.15, 3.65, e)],
        look: [-0.04, 2.48, -2.85],
        fov: 48,
        roll: 0,
      };
    case "a1_host_paradox_cu":
      // Tight sinister smirk CU on amber-gold Host Lukas ("verlierst aber fast sicher ALLES.")
      return {
        pos: [-1.12, 1.94, lerp(-0.88, -1.16, e)],
        look: [-1.15, 1.82, -2.78],
        fov: 30,
        roll: 0,
      };
    case "a1_crowd_pan": {
      // Unhurried Ep05-paced centered tripod pan (2.3s!) sweeping left-to-right on "50 der gierigsten Milliardäre eingesperrt."
      const cosP = 0.5 - 0.5 * Math.cos(Math.PI * p);
      const panP = lerp(p, cosP, 0.35);
      return {
        pos: [0, 2.04, lerp(-0.68, -0.52, panP)],
        look: [lerp(0.92, -0.92, panP), 1.56, 3.35],
        fov: 53,
        roll: 0,
      };
    }
    case "a1_trap_card":
      // Clean full 4:3 Grand LED Board ("DIE EINZIGE REGEL: AUCH DER 2. PLATZ ZAHLT SEIN GEBOT!")
      return {
        pos: [0, 4.35, lerp(1.62, 1.32, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a1_crowd_gulp":
      // Instant shocked/nervous reaction from Heinrich & Markus right as "sein Gebot." lands!
      return {
        pos: [0, 1.92, lerp(-1.25, -0.92, e)],
        look: [0, 1.46, 3.10],
        fov: 54,
        roll: 0,
      };

    // === ACT 2: WAR OF EGOS ($1 -> $999M) ===
    case "a2_vip_laugh_wide":
      // Wide reverse shot of the packed laughing VIP hall raising paddles!
      return {
        pos: [lerp(-0.35, 0.35, p), 2.55, -0.95],
        look: [0, 1.65, 5.2],
        fov: 52,
        roll: 0,
      };
    case "a2_vip_smug_cu":
      // Tight CU on front-row VIP guest laughing smugly (shifted slightly so #35 paddle stays clear of her face!)
      return {
        pos: [-0.62, 1.56, lerp(2.85, 3.10, e)],
        look: [-0.55, 1.44, 4.78],
        fov: 32,
        roll: 0,
      };
    case "a2_paddles_10m":
      // Dynamic sweep across VIP paddles shooting up!
      return {
        pos: [lerp(-0.95, 0.95, p), 2.35, -0.45],
        look: [0, 1.75, 5.2],
        fov: 52,
        roll: lerp(-0.02, 0.02, p),
      };
    case "a2_board_500m":
      return {
        pos: [0, 4.35, lerp(1.65, 1.32, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a2_crowd_bails":
      // High angle looking down at VIPs backing off nervously
      return {
        pos: [0, 3.85, -0.75],
        look: [0, 1.45, 5.1],
        fov: 52,
        roll: 0,
      };
    case "a2_rivals_wide":
      // Symmetrical 9:16 two-shot framing BOTH Markus & Heinrich with outer paddles!
      return {
        pos: [0, 1.98, lerp(-1.42, -1.12, e)],
        look: [0, 1.42, 3.10],
        fov: 58,
        roll: 0,
      };
    case "a2_markus_intro":
      // Crisp portrait intro of Tech Billionaire Markus ($15 MRD) + outer #07 paddle!
      return {
        pos: [-1.04, 1.58, lerp(0.50, 0.76, e)],
        look: [-1.04, 1.46, 3.10],
        fov: 40,
        roll: -0.015,
      };
    case "a2_heinrich_intro":
      // Crisp portrait intro of Oil Tycoon Heinrich ($12 MRD), cleanly clear of credit terminal!
      return {
        pos: [0.84, 1.58, lerp(0.60, 0.86, e)],
        look: [0.84, 1.46, 3.10],
        fov: 37,
        roll: 0.015,
      };
    case "a2_markus_800":
      // Medium-CU framing Markus smirking + full uncropped #07 paddle!
      return {
        pos: [-1.02, 1.58, lerp(0.18, 0.34, e)],
        look: [-1.04, 1.48, 3.10],
        fov: 44,
        roll: 0,
      };
    case "a2_heinrich_900":
      // Medium-CU framing Heinrich countering + full uncropped #14 paddle!
      return {
        pos: [0.98, 1.62, lerp(0.18, 0.34, e)],
        look: [1.02, 1.52, 3.10],
        fov: 44,
        roll: 0,
      };
    case "a2_markus_999":
      // Tense CU framing Markus gritting teeth ($999M!) + full uncropped #07 paddle!
      return {
        pos: [-1.02, 1.58, lerp(0.22, 0.38, e)],
        look: [-1.04, 1.48, 3.10],
        fov: 44,
        roll: -0.018,
      };
    case "a2_board_999":
      return {
        pos: [0, 4.35, lerp(1.62, 1.32, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a2_hall_freezes":
      return {
        pos: [0, 2.85, lerp(5.1, 4.3, p)],
        look: [0, 2.35, -2.75],
        fov: 45,
        roll: 0,
      };
    case "a2_vault_glow":
      return {
        pos: [lerp(3.15, 2.75, p), 2.02, 1.25],
        look: [0.95, 1.85, -2.75],
        fov: 42,
        roll: 0,
      };

    // === ACT 3: TWIST 1 — $1,000,000,001 MATH TRAP ===
    case "a3_gavel_rise":
      // Dramatic low-angle macro on mahogany gavel raising on podium (3... 2...)
      return {
        pos: [-0.22, 1.72, lerp(-0.92, -1.12, e)],
        look: [-0.82, 1.62, -2.14],
        fov: 36,
        roll: 0.02,
      };
    case "a3_heinrich_shout": {
      // Crash-zoom punch-in on Heinrich screaming "$1 BILLION AND $1!" + full uncropped #14 paddle!
      const base: CamPose = {
        pos: [0.98, 1.62, 0.22],
        look: [1.02, 1.52, 3.10],
        fov: 46,
        roll: 0.024,
      };
      return withCrashPunch(base, localT, 42, 0.018);
    }
    case "a3_board_1b_plus_1":
      return {
        pos: [0, 4.35, lerp(1.65, 1.38, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a3_crowd_shock":
      return {
        pos: [lerp(-0.85, 0.85, p), 2.15, 0.95],
        look: [0, 1.55, 5.0],
        fov: 48,
        roll: 0,
      };
    case "a3_host_math_cue":
      return {
        pos: [-1.08, 1.92, lerp(-0.85, -1.08, e)],
        look: [-1.15, 1.80, -2.78],
        fov: 31,
        roll: 0,
      };
    case "a3_math_h_quit":
      return {
        pos: [-0.15, 4.35, lerp(1.62, 1.36, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a3_math_h_react":
      // Reaction cut to smirking Heinrich (#14) breaking up the math board!
      return {
        pos: [0.96, 1.56, lerp(0.85, 1.08, e)],
        look: [0.92, 1.46, 3.10],
        fov: 34,
        roll: 0.02,
      };
    case "a3_math_h_win":
      return {
        pos: [0.15, 4.35, lerp(1.56, 1.32, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a3_math_h_punch":
      // Confident CU of Host Lukas nodding ("und verliert nur 1 DOLLAR!") + green -$1 badge!
      return {
        pos: [-1.10, 1.92, lerp(-0.78, -1.02, e)],
        look: [-1.15, 1.78, -2.78],
        fov: 32,
        roll: 0,
      };
    case "a3_markus_trapped":
      // Tight panicked CU on Markus realizing the trap just snapped shut!
      return {
        pos: [-0.94, 1.58, lerp(0.82, 1.06, e)],
        look: [-0.92, 1.46, 3.10],
        fov: 35,
        roll: -0.03,
      };
    case "a3_math_m_quit":
      return {
        pos: [-0.15, 4.35, lerp(1.62, 1.36, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a3_math_m_sweat":
      // Extreme tense CU on sweating Markus calculating!
      return {
        pos: [-0.92, 1.60, lerp(1.02, 1.24, e)],
        look: [-0.92, 1.48, 3.10],
        fov: 31,
        roll: -0.038,
      };
    case "a3_math_m_win":
      return {
        pos: [0.15, 4.35, lerp(1.56, 1.32, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };

    // === ACT 4: CRIMSON DEATH SPIRAL TO $5.0B SOLD ===
    case "a4_spiral_wide":
      // Pulled back cleanly so BOTH Markus (#07) & Heinrich (#14) + both raised paddles fit inside 9:16 with gentle tension breath (no seasick shake!)
      return withHandheld(
        {
          pos: [0, 1.98, lerp(-1.74, -1.62, e)],
          look: [0, 1.50, 3.10],
          fov: 65,
          roll: 0,
        },
        t,
        0.008,
        0.75
      );
    case "a4_spiral_duel":
      // Smooth continuous slow push-in keeping BOTH rivals and their alternating paddles cleanly framed (zero jarring roll flip!)
      return withHandheld(
        {
          pos: [0, 1.96, lerp(-1.62, -1.50, e)],
          look: [0, 1.52, 3.10],
          fov: 65,
          roll: -0.008,
        },
        t,
        0.010,
        0.85
      );
    case "a4_bid_1_5b":
      return {
        pos: [0, 4.35, lerp(1.62, 1.28, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: -0.012,
      };
    case "a4_bid_3b_49b":
      // Medium-CU pulled back to frame BOTH shouting Heinrich AND his raised #14 paddle completely inside 9:16!
      return withHandheld(
        {
          pos: [0.98, 1.66, lerp(0.14, 0.24, e)],
          look: [1.02, 1.56, 3.10],
          fov: 44,
          roll: 0.015,
        },
        t,
        0.010,
        0.9
      );
    case "a4_markus_5b": {
      // Medium-CU pulled back to frame BOTH shouting Markus AND his raised #07 paddle completely inside 9:16!
      const base: CamPose = {
        pos: [-1.02, 1.60, 0.18],
        look: [-1.04, 1.52, 3.10],
        fov: 46,
        roll: -0.018,
      };
      return withCrashPunch(base, localT, 43, 0.014);
    }
    case "a4_heinrich_reach":
      return withHandheld(
        {
          pos: [0.84, 1.56, 0.68],
          look: [0.84, 1.44, 3.10],
          fov: 38,
          roll: 0.018,
        },
        t,
        0.010,
        0.9
      );
    case "a4_credit_limit_red":
      // Tight macro facing Heinrich's flashing red VIP Credit Terminal (-Z face at [1.90, 1.18, 2.15])!
      return {
        pos: [2.16, 1.32, lerp(0.18, 0.42, e)],
        look: [1.90, 1.18, 2.15],
        fov: 48,
        roll: -0.02,
      };
    case "a4_tension_gavel":
      // 0.46s breath-hold macro on gavel poised high over the brass block!
      return {
        pos: [-0.28, 1.72, -1.08],
        look: [-0.76, 1.58, -2.09],
        fov: lerp(34, 28, e),
        roll: 0.03,
      };
    case "a4_sold_slam": {
      // Violent gavel impact punch!
      const base: CamPose = {
        pos: [-0.32, 1.66, -1.14],
        look: [-0.76, 1.54, -2.09],
        fov: 34,
        roll: -0.04,
      };
      return withCrashPunch(base, localT, 27, 0.045);
    }
    case "a4_silence_wide":
      return {
        pos: [0, 3.05, lerp(4.8, 5.4, p)],
        look: [0, 2.05, -2.5],
        fov: 46,
        roll: 0,
      };
    case "a4_loss_markus":
      // Emotional devastated portrait of Markus (#07) with floating -$4,0 MRD stamp (NO 8s PowerPoint!)
      return {
        pos: [-0.94, 1.54, lerp(0.70, 0.96, e)],
        look: [-0.92, 1.42, 3.10],
        fov: 38,
        roll: -0.02,
      };
    case "a4_loss_heinrich":
      // Emotional devastated portrait of Heinrich (#14) with floating -$4,9 MRD stamp!
      return {
        pos: [0.94, 1.54, lerp(0.70, 0.96, e)],
        look: [0.92, 1.42, 3.10],
        fov: 38,
        roll: 0.02,
      };

    // === ACT 5: TWIST 2 — SPIELGELD & +$8.9B KNOCKOUT + CTA ===
    case "a5_rivals_stare":
      return {
        pos: [0, 1.92, -1.32],
        look: [0, 1.44, 3.10],
        fov: 58,
        roll: 0,
      };
    case "a5_host_open_vault":
      // Smooth medium shot framing BOTH Lukas (left, [-0.68, 0.42, -1.42]) AND the wide-open $1B vault (right)!
      return {
        pos: [lerp(-0.45, -0.05, e), 1.98, lerp(2.45, 1.85, e)],
        look: [-0.14, 1.75, -2.05],
        fov: 48,
        roll: 0,
      };
    case "a5_bill_pull":
      // Tight push toward crisp $100 bill pulled from the glass vault (full bill edge-to-edge!)
      return {
        pos: [0.82, 2.15, lerp(2.55, 2.15, e)],
        look: [0.82, 2.15, -0.85],
        fov: 46,
        roll: 0,
      };
    case "a5_bill_flip_spielgeld": {
      // Hero macro: bill flips 180° exposing GIANT RED "SPIELGELD" stamp 100% uncropped!
      const jc = jumpCutPunchIn(localT, [0.42, 0.95], [1.0, 1.08, 1.12]);
      return {
        pos: [0.82, 2.15, 2.18],
        look: [0.82, 2.15, -0.85],
        fov: 46 / jc.zoom,
        roll: 0,
      };
    }
    case "a5_host_zero_smirk":
      // Confident tight CU of Lukas smiling ("Heute Morgen hatte ich 0 DOLLAR") at [-0.68, 0.42, -1.42]
      return {
        pos: [-0.66, 1.94, lerp(0.35, 0.10, e)],
        look: [-0.68, 1.82, -1.42],
        fov: 31,
        roll: 0,
      };
    case "a5_host_deduct":
      return {
        pos: [0, 4.35, lerp(1.62, 1.34, e)],
        look: [0, 4.35, -5.96],
        fov: 48,
        roll: 0,
      };
    case "a5_host_deduct_cu":
      // Quick confident reaction cut to Lukas right before the +$8.9B gold explosion!
      return {
        pos: [-0.66, 1.94, lerp(0.18, -0.04, e)],
        look: [-0.68, 1.82, -1.42],
        fov: 30,
        roll: 0.015,
      };
    case "a5_gold_explosion":
      // Blinding golden triumph reveal: Lukas standing completely CLEAR in front of vault & +$8.9B board!
      return {
        pos: [lerp(-0.45, -0.05, e), lerp(2.22, 2.40, e), lerp(3.65, 3.05, e)],
        look: [-0.15, 2.68, -2.55],
        fov: lerp(48, 45, e),
        roll: 0,
      };
    case "a5_profit_orbit": {
      const ang = lerp(-0.28, 0.28, p);
      return {
        pos: [Math.sin(ang) * 4.2, 2.65, -1.4 + Math.cos(ang) * 4.8],
        look: [-0.1, 2.40, -2.2],
        fov: 46,
        roll: 0,
      };
    }
    case "a5_cta_final":
      // Clean Lukas CTA portrait (framed slightly lower so top CTA banner never touches hair!)
      return {
        pos: [-0.66, 1.98, lerp(1.35, 0.95, e)],
        look: [-0.68, 2.02, -1.42],
        fov: 38,
        roll: 0,
      };
  }
}

const Ep11Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();

  const screens = useMemo(() => {
    return {
      board: makeScreenTex(1024, 768),
      ribbon: makeScreenTex(1024, 160),
      credit: makeScreenTex(512, 320),
    };
  }, []);

  const shadowMat = useMemo(() => {
    const tex = createContactShadowTexture();
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
  }, []);

  const hostCard = useMemo(() => createLiveCharCard(HOST_LUKAS_CFG), []);
  const markusCard = useMemo(() => createLiveCharCard(MARKUS_CFG), []);
  const heinrichCard = useMemo(() => createLiveCharCard(HEINRICH_CFG), []);
  // 12 independent VIP cards (one per seat!) so every guest has distinct expression, pose & animation beats!
  const vipCards = useMemo(
    () => VIP_SLOTS.map((slot) => createLiveCharCard(VIP_GUEST_CFGS[slot.cfgIdx])),
    []
  );

  useEffect(() => {
    return () => {
      screens.board.tex.dispose();
      screens.ribbon.tex.dispose();
      screens.credit.tex.dispose();
      shadowMat.map?.dispose();
      shadowMat.dispose();
      hostCard.dispose();
      markusCard.dispose();
      heinrichCard.dispose();
      vipCards.forEach((c) => c.dispose());
    };
  }, [screens, shadowMat, hostCard, markusCard, heinrichCard, vipCards]);

  // Mood & atmosphere sync (Mahogany-Gold -> Crimson Panic -> Somber -> Blinding Gold!)
  const isCrimson = t >= B11.spiral_start && t < B11.dead_silence;
  const isSomber = t >= B11.dead_silence && t < B11.stamp_prop;
  const isJackpot = t >= B11.profit_89;

  const mood: KlausMood = isJackpot
    ? "golden_miracle"
    : isCrimson
    ? "warm_bunker"
    : isSomber
    ? "cold_shock"
    : "golden_street";
  setKlausMood(mood);

  const fogHex = isJackpot
    ? "#3d2b0b"
    : isCrimson
    ? "#2c070c"
    : isSomber
    ? "#161b29"
    : "#2b1c12";
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, isJackpot ? 0.009 : isCrimson ? 0.015 : 0.010);

  // Camera update
  const camPose = computeCamPose(t);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);
  const camPos: [number, number, number] = camPose.pos;

  // Update diegetic Canvas2D displays
  drawAuctionBoard(screens.board, t);
  drawOverheadRibbon(screens.ribbon, t);
  drawCreditTerminal(screens.credit, t);

  // Host position: behind podium in Acts 1-4 -> on hard cut to a5_host_open_vault, starts cleanly IN FRONT of podium
  // (z=-1.68 > podium front -1.83) and takes 2 calm, smooth steps to [-0.68, 0.42, -1.36] (ZERO podium clipping!)
  const inAct5Stage = t >= B11.open_case;
  const walkToVaultP = rangeProgress(t, [B11.open_case, B11.open_case + 1.15]);
  const walkEase = 0.5 - 0.5 * Math.cos(Math.PI * walkToVaultP);
  const hostPos: [number, number, number] = inAct5Stage
    ? [lerp(-0.42, -0.68, walkEase), 0.42, lerp(-1.68, -1.36, walkEase)]
    : [-1.15, 0.42, -2.78];
  const hostWalking = inAct5Stage && walkToVaultP > 0.02 && walkToVaultP < 0.98;

  const markusPos: [number, number, number] = [-0.92, 0.0, 3.10];
  const heinrichPos: [number, number, number] = [0.92, 0.0, 3.10];

  const yawToCam = (px: number, pz: number) => Math.atan2(camPos[0] - px, camPos[2] - pz);

  // === CHARACTER ACTING: HOST LUKAS ===
  let hostExpr: ModernExpr = "warm_smirk";
  let hostArm: ArmPose = "idle";
  if (t < B11.hook_paradox) {
    hostExpr = "talking";
    hostArm = "point";
  } else if (t < B11.crowd_laugh) {
    hostExpr = "sinister_grin";
    hostArm = "hips";
  } else if (t >= B11.gavel_count && t < B11.bid_1b_plus_1) {
    hostExpr = "talking";
    hostArm = "raise_right";
  } else if (t >= B11.crowd_shock && t < B11.spiral_start) {
    hostExpr = "warm_smirk";
    hostArm = "point";
  } else if (t >= B11.tension_drop_start && t < B11.dead_silence) {
    hostExpr = "angry_scowl";
    hostArm = "raise_right";
  } else if (t >= B11.open_case && t < B11.stamp_prop) {
    hostExpr = "warm_smirk";
    hostArm = "idle";
  } else if (t >= B11.stamp_prop && t < B11.profit_89) {
    hostExpr = "sinister_grin";
    hostArm = "hips";
  } else if (t >= B11.profit_89) {
    // Cool, confident mastermind smirk at CTA (replaces wide bug-eyed amazed_smile!)
    hostExpr = t >= B11.cta_end ? "warm_smirk" : "eager_grin";
    hostArm = t >= B11.cta_end ? "hips" : "raise_right";
  }

  const hostMotion = composeCharMotion(
    idlePersonality(t, isJackpot ? "confident" : "calm", 11),
    // Restrained, commanding auctioneer micro-acting (never bobbleheading!)
    beatNod(t - (B11.hook_1d + 0.18), 1, 0.70, 0.55),
    beatLeanIn(t - (B11.hook_paradox + 0.10), 1.45, 1, 0.58),
    beatNod(t - (B11.math_h_punch + 0.10), 1, 0.72, 0.60),
    beatWeightShift(t - (B11.math_h_punch + 0.15), 1, 1.4, 0.48),
    beatNod(t - (B11.host_zero + 0.18), 1, 0.75, 0.55),
    beatLeanIn(t - (B11.host_deduct + 2.4), 1.2, -1, 0.50),
    beatWeightShift(t - (B11.cta_end + 0.35), 1, 1.9, 0.48)
  );
  const hostView = autoViewFromCamera(hostPos, 0, camPos);
  hostCard.update({
    expr: hostExpr,
    armPose: hostArm,
    view: hostView.view,
    facing: 1,
    // walkPhase is in CYCLES (1.0 = 2 calm footsteps)! Previously `t * 7.5` caused 15Hz jackhammer shaking!
    walkPhase: hostWalking ? walkToVaultP * 1.0 : 0,
    mouthOpen:
      t < B11.crowd_laugh ||
      inRange(t, S11.a3_host_math_cue) ||
      inRange(t, S11.a3_math_h_punch) ||
      t >= B11.host_zero
        ? Math.sin(t * 16) > 0
          ? 0.52
          : 0.14
        : 0,
    cameraYaw: hostView.cameraYaw,
    cameraPitch: hostView.cameraPitch,
    ...hostMotion,
  } satisfies DrawCharOpts);

  // === CHARACTER ACTING: MARKUS (#07, LEFT RIVAL — composed, calculating stillness) ===
  let markusExpr: ModernExpr = "sinister_grin";
  let markusArm: ArmPose = "hips";
  if (t >= B11.rule_second_nothing && t < B11.crowd_laugh) {
    markusExpr = "nervous";
    markusArm = "idle";
  } else if (t >= B11.crowd_laugh && t < B11.crowd_bails) {
    markusExpr = "eager_grin";
    markusArm = "raise_right";
  } else if (t >= B11.crowd_bails && t < B11.bid_800) {
    markusExpr = "warm_smirk";
    markusArm = "hips";
  } else if (t >= B11.bid_800 && t < B11.bid_900) {
    markusExpr = "warm_smirk";
    markusArm = "raise_right";
  } else if (t >= B11.bid_900 && t < B11.bid_999) {
    markusExpr = "suspicious";
    markusArm = "hips";
  } else if (t >= B11.bid_999 && t < B11.bid_1b_plus_1) {
    markusExpr = "angry_scowl";
    markusArm = "raise_right";
  } else if (t >= B11.bid_1b_plus_1 && t < B11.spiral_start) {
    markusExpr = t >= B11.math_m_trap ? "nervous" : "shock";
    markusArm = t >= B11.math_m_trap ? "plead" : "idle";
  } else if (t >= B11.spiral_start && t < B11.sold_slam) {
    markusExpr = t >= B11.bid_5b ? "furious_shout" : "angry_panic";
    markusArm = t >= B11.bid_5b ? "raise_right" : "plead";
  } else if (t >= B11.sold_slam && t < B11.stamp_prop) {
    markusExpr = "sad_plead";
    markusArm = "plead";
  } else if (t >= B11.stamp_prop) {
    markusExpr = "shock";
    markusArm = "plead";
  }

  const markusOpeningGaze = inRange(t, S11.a1_crowd_pan)
    ? eyeSaccade(t - S11.a1_crowd_pan[0], [
        { t: 0.0, x: -0.22, y: -0.04 },
        { t: 0.85, x: 0.28, y: -0.04 },
        { t: 1.65, x: 0.05, y: 0.0 },
      ])
    : {};

  const markusMotion = composeCharMotion(
    idlePersonality(t, isCrimson || inRange(t, S11.a3_math_m_sweat) ? "nervous" : "confident", 27),
    // Act 1 tripod pan: poised stillness + sharp eye glance + ONE tiny confident nod!
    markusOpeningGaze,
    beatNod(t - (B11.hook_crowd + 1.15), 1, 0.72, 0.48),
    // Act 1 trap shock: crisp restrained flinch + slight disbelief head shake!
    beatStartle(t - (B11.rule_second_nothing + 0.06), 0.70, 0.62),
    beatHeadShake(t - (B11.rule_second_nothing + 0.42), 0.85, 0.52),
    // Act 2 rival intro & bids: subtle weight shift, restrained nod & tense lean!
    beatWeightShift(t - (B11.two_rivals_names + 0.12), 1, 1.35, 0.60),
    beatNod(t - (B11.bid_800 + 0.12), 1, 0.75, 0.65),
    beatLeanIn(t - (B11.bid_999 + 0.10), 1.35, -1, 0.72),
    // Act 3 & 4 shock, calculation panic, and devastated sigh!
    beatStartle(t - (B11.bid_1b_plus_1 + 0.08), 0.75, 0.85),
    beatDoubleTake(t - (B11.math_m_trap + 0.08), 1, 1.35, 0.78),
    beatHeadShake(t - (S11.a3_math_m_sweat[0] + 0.08), 0.90, 0.65),
    beatSigh(t - (B11.markus_loss + 0.18), 1.6, 0.85),
    beatHeadShake(t - (B11.markus_loss + 1.35), 1.1, 0.55)
  );
  const markusView = autoViewFromCamera(markusPos, Math.PI, camPos);
  markusCard.update({
    expr: markusExpr,
    armPose: markusArm,
    view: markusView.view,
    facing: 1,
    walkPhase: 0,
    sweat: (t >= B11.rule_second_nothing && t < B11.crowd_laugh) || t >= B11.math_m_trap,
    tremble: inRange(t, S11.a3_math_m_sweat) || isCrimson ? 0.32 : 0,
    mouthOpen:
      inRange(t, S11.a2_markus_800) ||
      inRange(t, S11.a2_markus_999) ||
      inRange(t, S11.a4_markus_5b)
        ? 0.52 + 0.22 * Math.sin(t * 17)
        : 0,
    cameraYaw: markusView.cameraYaw,
    cameraPitch: markusView.cameraPitch,
    ...markusMotion,
  } satisfies DrawCharOpts);

  // === CHARACTER ACTING: HEINRICH (#14, RIGHT RIVAL — grounded heavy alpha, subtle weight shifts) ===
  let heinrichExpr: ModernExpr = "suspicious";
  let heinrichArm: ArmPose = "hips";
  if (t >= B11.rule_second_nothing && t < B11.crowd_laugh) {
    heinrichExpr = "shock";
    heinrichArm = "idle";
  } else if (t >= B11.crowd_laugh && t < B11.bid_900) {
    heinrichExpr = t < B11.crowd_bails ? "eager_grin" : "warm_smirk";
    heinrichArm = t < B11.crowd_bails ? "raise_right" : "hips";
  } else if (t >= B11.bid_900 && t < B11.bid_999) {
    heinrichExpr = "eager_grin";
    heinrichArm = "raise_right";
  } else if (t >= B11.bid_999 && t < B11.bid_1b_plus_1) {
    heinrichExpr = "nervous";
    heinrichArm = "idle";
  } else if (t >= B11.bid_1b_plus_1 && t < B11.spiral_start) {
    heinrichExpr = t < B11.crowd_shock ? "furious_shout" : "sinister_grin";
    heinrichArm = t < B11.crowd_shock ? "raise_right" : "hips";
  } else if (t >= B11.spiral_start && t < B11.limit_hit) {
    heinrichExpr = "angry_panic";
    heinrichArm = "raise_right";
  } else if (t >= B11.limit_hit && t < B11.sold_slam) {
    heinrichExpr = "shock";
    heinrichArm = "reach_button";
  } else if (t >= B11.sold_slam) {
    heinrichExpr = t >= B11.stamp_prop ? "shock" : "sad_plead";
    heinrichArm = "plead";
  }

  // Subtle calculating hand micro-adjustment during Act 1 crowd tripod pan
  const heinrichHandShift: [number, number] = inRange(t, S11.a1_crowd_pan)
    ? [Math.sin((t - S11.a1_crowd_pan[0]) * 3.2) * 5, -Math.sin((t - S11.a1_crowd_pan[0]) * 3.2) * 6]
    : [0, 0];

  const heinrichMotion = composeCharMotion(
    idlePersonality(t, isCrimson ? "nervous" : "confident", 41),
    // Act 1 crowd tripod pan: grounded weight shift onto one foot + subtle hand adjustment!
    beatWeightShift(t - (B11.hook_crowd + 0.35), -1, 1.5, 0.58),
    { armOffsetR: heinrichHandShift },
    // Act 1 trap shock: crisp startle!
    beatStartle(t - (B11.rule_second_nothing + 0.12), 0.70, 0.70),
    // Act 2 intro & counter-bid!
    beatLeanIn(t - (S11.a2_heinrich_intro[0] + 0.10), 1.25, -1, 0.62),
    beatNod(t - (B11.bid_900 + 0.10), 1, 0.72, 0.68),
    // Act 3 $1B+$1 shout + smug math nod!
    beatLeanIn(t - B11.bid_1b_plus_1, 1.35, -1, 0.85),
    beatNod(t - (S11.a3_math_h_react[0] + 0.12), 1, 0.80, 0.62),
    beatWeightShift(t - (S11.a3_math_h_react[0] + 0.15), -1, 1.3, 0.50),
    // Act 4 credit limit shock + devastated loss sigh!
    beatStartle(t - (B11.limit_hit + 0.75), 0.75, 0.85),
    beatSigh(t - (B11.heinrich_loss + 0.15), 1.5, 0.85),
    beatHeadShake(t - (B11.heinrich_loss + 1.15), 1.1, 0.60)
  );
  const heinrichView = autoViewFromCamera(heinrichPos, Math.PI, camPos);
  heinrichCard.update({
    expr: heinrichExpr,
    armPose: heinrichArm,
    view: heinrichView.view,
    facing: -1,
    walkPhase: 0,
    sweat: (t >= B11.rule_second_nothing && t < B11.crowd_laugh) || t >= B11.bid_999,
    tremble: isCrimson ? 0.30 : 0,
    mouthOpen:
      inRange(t, S11.a2_heinrich_900) ||
      inRange(t, S11.a3_heinrich_shout) ||
      inRange(t, S11.a4_bid_3b_49b)
        ? 0.54 + 0.22 * Math.sin(t * 18)
        : 0,
    cameraYaw: heinrichView.cameraYaw,
    cameraPitch: heinrichView.cameraPitch,
    ...heinrichMotion,
  } satisfies DrawCharOpts);

  // === 12 INDEPENDENT VIP GUESTS — EACH WITH ONE RESTRAINED SIGNATURE QUIRK ===
  // Everyone blinks asynchronously at their own cadence (via idlePersonality + distinct seeds/presets),
  // while each person gets ONE subtle physical tell (breathing, weight shift, hand micro-motion,
  // quiet glance, subtle nod, or brief whisper) — NEVER bobbleheading in unison!
  type VipQuirk =
    | "blink_glance"
    | "weight_shift"
    | "subtle_nod"
    | "deep_breather"
    | "hand_fidget"
    | "quiet_whisper";

  const VIP_QUIRKS: VipQuirk[] = [
    "blink_glance",  // Seat 0: poised glance + natural blinks
    "weight_shift",  // Seat 1: gently shifts foot-to-foot
    "subtle_nod",    // Seat 2 (woman in green): observant double-blink + tiny nod
    "deep_breather", // Seat 3 (bald exec): calm heavy breathing / occasional sigh
    "hand_fidget",   // Seat 4: subtle hand/wrist micro-motion
    "quiet_whisper", // Seat 5: brief side-whisper
    "deep_breather", // Seat 6
    "hand_fidget",   // Seat 7
    "blink_glance",  // Seat 8
    "weight_shift",  // Seat 9
    "quiet_whisper", // Seat 10
    "subtle_nod",    // Seat 11
  ];

  const VIP_GREEDY_EXPRS: ModernExpr[] = [
    "warm_smirk", "suspicious", "eager_grin", "deadpan", "sinister_grin", "talking",
    "angry_scowl", "warm_smirk", "suspicious", "eager_grin", "talking", "deadpan",
  ];
  const VIP_TRAP_EXPRS: ModernExpr[] = [
    "shock", "nervous", "awe_gasp", "suspicious", "shock", "nervous",
    "nervous", "awe_gasp", "shock", "suspicious", "nervous", "awe_gasp",
  ];
  const VIP_BAIL_EXPRS: ModernExpr[] = [
    "nervous", "sad_plead", "suspicious", "deadpan", "nervous", "shock",
    "sad_plead", "nervous", "suspicious", "nervous", "sad_plead", "deadpan",
  ];
  const VIP_OPEN_ARMS: ArmPose[] = [
    "hips", "idle", "idle", "hips", "hold_phone", "idle",
    "idle", "hips", "idle", "idle", "hold_phone", "hips",
  ];

  vipCards.forEach((card, i) => {
    const slot = VIP_SLOTS[i];
    const quirk = VIP_QUIRKS[i];
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const stag = (i % 6) * 0.16;

    // Distinct blink/breath temperament per seat (calm ~3.9s, confident ~5.2s, nervous ~2.6s)
    const basePreset = isCrimson
      ? "nervous"
      : quirk === "blink_glance"
      ? "nervous" // livelier natural blink rate (~2.6s) without body wobble
      : quirk === "deep_breather" || quirk === "subtle_nod"
      ? "confident"
      : "calm";

    let expr: ModernExpr;
    let armPose: ArmPose = VIP_OPEN_ARMS[i];
    if (t < B11.rule_second_nothing) {
      expr = VIP_GREEDY_EXPRS[i];
      armPose = VIP_OPEN_ARMS[i];
    } else if (t < B11.crowd_laugh) {
      expr = VIP_TRAP_EXPRS[i];
      armPose = quirk === "hand_fidget" ? "plead" : "idle";
    } else if (t < B11.crowd_bails) {
      expr = VIP_GREEDY_EXPRS[(i + 2) % 12];
      armPose = t >= B11.bids_explode ? "raise_right" : VIP_OPEN_ARMS[i];
    } else if (t < B11.bid_1b_plus_1) {
      expr = VIP_BAIL_EXPRS[i];
      armPose = "idle";
    } else if (t < B11.spiral_start) {
      expr = VIP_TRAP_EXPRS[(i + 2) % 12];
      armPose = quirk === "hand_fidget" ? "plead" : "idle";
    } else if (t < B11.sold_slam) {
      expr = i % 3 === 0 ? "angry_panic" : i % 3 === 1 ? "awe_gasp" : "shock";
      armPose = i % 3 === 0 ? "plead" : "idle";
    } else {
      expr = t >= B11.stamp_prop ? (i % 2 === 0 ? "shock" : "awe_gasp") : VIP_BAIL_EXPRS[i];
      armPose = "idle";
    }

    // Build ONE restrained, character-specific quirk layer instead of moving everyone at once!
    const cycleT = (t + i * 1.37) % 4.8;
    const quirkLayer =
      quirk === "weight_shift"
        ? beatWeightShift(cycleT - 1.2, dir, 1.9, 0.52)
        : quirk === "hand_fidget"
        ? {
            armOffsetR: [
              Math.sin(t * 2.1 + i) * 5.5,
              Math.cos(t * 1.7 + i * 1.3) * 7.0,
            ] as [number, number],
            armOffsetL: [0, Math.sin(t * 1.3 + i) * 3.0] as [number, number],
          }
        : quirk === "deep_breather"
        ? composeCharMotion(
            { breath: Math.sin(t * 1.35 + i * 1.9) * 0.24 },
            beatSigh(((t + i * 2.1) % 7.5) - 1.6, 2.2, 0.52)
          )
        : quirk === "subtle_nod"
        ? composeCharMotion(
            beatDoubleBlink(((t + i * 1.8) % 5.4) - 2.1),
            beatNod(cycleT - 1.7, 1, 0.80, 0.45)
          )
        : quirk === "blink_glance"
        ? beatDoubleBlink(((t + i * 1.4) % 4.3) - 1.9)
        : {
            // quiet_whisper: tiny head lean toward neighbor during brief chatter window
            headTilt: cycleT > 1.4 && cycleT < 2.8 ? dir * 0.032 : 0,
            lookX: cycleT > 1.4 && cycleT < 2.8 ? dir * 0.42 : 0,
          };

    // Organic, varied reaction waves on major story shocks (only subsets flinch; others freeze/shake!)
    const trapReaction =
      quirk === "weight_shift" || quirk === "hand_fidget"
        ? beatStartle(t - (B11.rule_second_nothing + stag * 0.4), 0.65, 0.55)
        : quirk === "subtle_nod"
        ? beatHeadShake(t - (B11.rule_second_nothing + 0.15 + stag * 0.3), 0.80, 0.45)
        : beatBreathHold(t - (B11.rule_second_nothing + stag * 0.2), 1.1, 0.12);

    const shock1BReaction =
      i % 2 === 0
        ? beatStartle(t - (B11.bid_1b_plus_1 + stag * 0.4), 0.70, 0.65)
        : beatBreathHold(t - (B11.bid_1b_plus_1 + stag * 0.2), 1.2, 0.16);

    const spielgeldReaction =
      i % 2 === 1
        ? beatStartle(t - (B11.stamp_prop + stag * 0.4), 0.70, 0.65)
        : beatDoubleBlink(t - (B11.stamp_prop + 0.1 + stag * 0.3));

    const vMot = composeCharMotion(
      idlePersonality(t, basePreset, slot.seed + i * 7),
      quirkLayer,
      trapReaction,
      quirk === "subtle_nod" || quirk === "quiet_whisper"
        ? beatNod(t - (B11.crowd_laugh + stag), 1, 0.75, 0.55)
        : {},
      quirk === "weight_shift" || quirk === "subtle_nod"
        ? beatHeadShake(t - (B11.crowd_bails + stag), 0.85, 0.48)
        : {},
      shock1BReaction,
      spielgeldReaction
    );

    const isQuietWhisper =
      quirk === "quiet_whisper" &&
      cycleT > 1.4 &&
      cycleT < 2.8 &&
      t < B11.crowd_bails &&
      Math.sin(t * 10 + i) > 0.15;

    card.update({
      expr,
      armPose,
      view: i % 4 === 2 ? "three_quarter" : "front",
      facing: dir,
      walkPhase: 0,
      sweat: t >= B11.crowd_bails && i % 3 === 0,
      mouthOpen: isQuietWhisper ? 0.36 : 0,
      ...vMot,
    } satisfies DrawCharOpts);
  });

  // === DYNAMIC PROP ANIMATIONS ===
  const vaultDropP = Math.min(1, t / 0.55);
  const showHookBills = t < 2.2;
  const crowdPaddlesUp =
    t >= B11.bids_explode && t < B11.crowd_bails
      ? 1.0
      : t >= B11.crowd_laugh && t < B11.bids_explode
      ? 0.35
      : 0;
  const smooth01 = (v: number) => {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  };
  let markusPaddleUp = 0;
  if (t >= B11.bid_800 && t < B11.bid_900) {
    markusPaddleUp = smooth01((t - B11.bid_800) / 0.18);
  } else if (t >= B11.bid_999 && t < B11.bid_1b_plus_1) {
    markusPaddleUp = smooth01((t - B11.bid_999) / 0.18);
  } else if (t >= B11.spiral_start && t < B11.bid_5b) {
    // Smooth alternating rapid bids during the Death Spiral two-shot (no jarring 0/1 teleports!)
    const waveM = 0.5 + 0.5 * Math.sin((t - B11.spiral_start) * 4.2 + 0.6);
    markusPaddleUp = smooth01((waveM - 0.18) / 0.64);
  } else if (t >= B11.bid_5b && t < B11.sold_slam) {
    // Snaps UP right as Markus shouts "$5 MILLIARDEN!" and stays raised clearly in frame!
    markusPaddleUp = lerp(0.15, 1.0, smooth01((t - B11.bid_5b) / 0.20));
  }

  let heinrichPaddleUp = 0;
  if (t >= B11.bid_900 && t < B11.bid_999) {
    heinrichPaddleUp = smooth01((t - B11.bid_900) / 0.18);
  } else if (t >= B11.bid_1b_plus_1 && t < B11.crowd_shock) {
    heinrichPaddleUp = smooth01((t - B11.bid_1b_plus_1) / 0.18);
  } else if (t >= B11.spiral_start && t < B11.spiral_49b) {
    // Alternating counter-bids in the Death Spiral two-shot
    const waveH = 0.5 + 0.5 * Math.sin((t - B11.spiral_start) * 4.2 + 0.6 + Math.PI);
    heinrichPaddleUp = smooth01((waveH - 0.18) / 0.64);
  } else if (t >= B11.spiral_49b && t < B11.limit_hit) {
    // Snaps UP right as Heinrich shouts "4,9!" and stays raised clearly in frame!
    heinrichPaddleUp = lerp(0.15, 1.0, smooth01((t - B11.spiral_49b) / 0.18));
  }

  let gavelLift = 0;
  if (inRange(t, S11.a3_gavel_rise)) {
    gavelLift = lerp(0.15, 0.92, rangeProgress(t, S11.a3_gavel_rise));
  } else if (inRange(t, S11.a4_tension_gavel)) {
    gavelLift = 1.0;
  } else if (t >= B11.sold_slam && t < B11.sold_slam + 0.12) {
    gavelLift = Math.max(0, 1 - (t - B11.sold_slam) / 0.12);
  }
  const gavelSlamP =
    t >= B11.sold_slam && t < B11.sold_slam + 0.65
      ? (t - B11.sold_slam) / 0.65
      : 0;

  const vaultDoorOpen = rangeProgress(t, [B11.open_case + 0.1, B11.open_case + 1.3]);
  const showPropBill = t >= S11.a5_bill_pull[0] && t < B11.host_zero;
  const billFlipP = rangeProgress(t, [B11.stamp_prop - 0.18, B11.stamp_prop + 0.32]);
  const jackpotBurst = t >= B11.profit_89 ? 1.0 : 0;

  // Hide overhead ribbon across portrait framing so zero half-clipped white text ever creeps into top border!
  const showRibbon = false;

  // Lighting mood parameters (GPU-safe single shadow directionalLight + warm cover-matched sconce/hall bounce!)
  const keyColor = isJackpot
    ? "#fff4cc"
    : isCrimson
    ? "#ff525e"
    : isSomber
    ? "#94b0e0"
    : "#ffebb8";
  const keyIntensity = isJackpot ? 3.3 : isCrimson ? 2.2 : isSomber ? 1.85 : 2.95;

  return (
    <>
      {/* Single 2048x2048 directional shadow caster (GPU-SAFE!) */}
      <directionalLight
        position={[4.5, 10.5, 5.5]}
        intensity={keyIntensity}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-5}
        shadow-camera-near={1}
        shadow-camera-far={24}
      />
      <hemisphereLight
        args={[
          isCrimson ? "#ff4a5a" : isSomber ? "#6482bf" : "#ffebb8",
          isCrimson ? "#2a090e" : "#5c361e",
          isJackpot ? 1.35 : isCrimson ? 0.90 : 1.18,
        ]}
      />
      {/* Non-shadow warm-gold / crimson luxury bounce pointLights (NEVER castShadow!) */}
      <pointLight
        position={[0.95, 4.4, -2.0]}
        color={isCrimson ? "#ff2636" : "#ffd670"}
        intensity={isJackpot ? 28 : 22}
        distance={22}
        decay={2}
      />
      <pointLight
        position={[-3.2, 4.2, 2.5]}
        color={isCrimson ? "#ff3848" : "#ffcf7d"}
        intensity={18}
        distance={22}
        decay={2}
      />
      <pointLight
        position={[3.2, 4.2, 2.5]}
        color={isCrimson ? "#ff2233" : "#ffcf7d"}
        intensity={18}
        distance={22}
        decay={2}
      />
      {/* Warm rear-gallery sconce bounce so emerald panels & mahogany pilasters behind VIPs glow richly! */}
      <pointLight
        position={[0, 4.4, 6.2]}
        color={isCrimson ? "#ff2e3d" : "#ffd078"}
        intensity={isCrimson ? 14 : 22}
        distance={20}
        decay={2}
      />

      <AuctionWorld
        t={t}
        boardTex={screens.board.tex}
        ribbonTex={screens.ribbon.tex}
        creditTex={screens.credit.tex}
        showHookBills={showHookBills}
        vaultDropP={vaultDropP}
        gavelLift={gavelLift}
        gavelSlamP={gavelSlamP}
        markusPaddleUp={markusPaddleUp}
        heinrichPaddleUp={heinrichPaddleUp}
        crowdPaddlesUp={crowdPaddlesUp}
        vaultDoorOpen={vaultDoorOpen}
        showPropBill={showPropBill}
        billFlipP={billFlipP}
        jackpotBurst={jackpotBurst}
        isCrimson={isCrimson}
        showRibbon={showRibbon}
      />

      {/* Host Lukas (Organizer on Stage Dais) */}
      {!showPropBill && (
        <group position={hostPos}>
          <mesh
            position={[0, 1.06, 0]}
            rotation={[0, yawToCam(hostPos[0], hostPos[2]), 0]}
            material={hostCard.mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.32, 2.20]} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
            <planeGeometry args={[1.05, 0.65]} />
          </mesh>
        </group>
      )}

      {/* Rival 1: Markus (#07, Left Front Desk) */}
      <group position={markusPos}>
        <mesh
          position={[0, 1.08, 0]}
          rotation={[0, yawToCam(markusPos[0], markusPos[2]), 0]}
          material={markusCard.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.36, 2.26]} />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
          <planeGeometry args={[1.1, 0.68]} />
        </mesh>
      </group>

      {/* Rival 2: Heinrich (#14, Right Front Desk) */}
      <group position={heinrichPos}>
        <mesh
          position={[0, 1.08, 0]}
          rotation={[0, yawToCam(heinrichPos[0], heinrichPos[2]), 0]}
          material={heinrichCard.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.38, 2.28]} />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
          <planeGeometry args={[1.12, 0.7]} />
        </mesh>
      </group>

      {/* 12 Tiered VIP Auction Guests — each uses its own independent animated card! */}
      {VIP_SLOTS.map((slot, idx) => (
        <group key={idx} position={[slot.x, slot.y, slot.z]}>
          <mesh
            position={[0, 1.02, 0]}
            rotation={[0, yawToCam(slot.x, slot.z), 0]}
            material={vipCards[idx].mat}
            layers={NOINK}
          >
            <planeGeometry args={[1.22, 2.04]} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat}>
            <planeGeometry args={[0.95, 0.56]} />
          </mesh>
        </group>
      ))}

      {/* Klaus / HD-2D Post-Processing Stack */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.6, widthFar: 1.4 }}
        bloomIntensity={isJackpot ? 0.68 : isCrimson ? 0.50 : 0.42}
        grade={isJackpot ? "day" : "off"}
        grainSeed={frame}
      />
    </>
  );
};

export const Ep11ToedlicheAuktion: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  return (
    <AbsoluteFill style={{ backgroundColor: "#140c08" }}>
      <Audio src={staticFile("episodes/ep11-toedliche-auktion/mix.wav")} />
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
          <Ep11Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      <Ep11HudOverlays t={t} />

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
