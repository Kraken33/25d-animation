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
import wordsData from "../../../episodes/ep14-bunker-69/voice/words.json";
import {
  BUDDY_68_CFG,
  CHEF_1_CFG,
  CHEF_2_CFG,
  DOCTOR_CFG,
  HERO_69_CFG,
  VAULT68_MEN_CFGS,
  VAULT69_WOMEN_CROWD,
  WOMAN_ANJA_CFG,
  WOMAN_KATJA_CFG,
  WOMAN_LENA_CFG,
  WOMAN_NINA_CFG,
  WOMAN_OLGA_CFG,
  WOMAN_VAULT68_CFG,
  WOMAN_VERA_CFG,
} from "./cast";
import {
  activeShot14,
  B14,
  drawArcadeScreenTex,
  drawAtriumBoardTex,
  drawDatePlanBoardTex,
  drawGeneticsChartTex,
  drawKitchenBoardTex,
  drawPhoneConflictTex,
  drawPhoneWeekTex,
  drawSundayBubbleTex,
  drawSupplyBoardTex,
  makeScreenTex,
  shotProgress14,
  type ShotKey14,
} from "./screens";
import {
  Bunker69World,
  ChefToque3D,
  DizzySpirals3D,
  HeldMealPlate3D,
  SweatDrop3D,
} from "./Bunker69World";

export const EP14_FRAMES = B14.total_frames;
const WORDS = wordsData as WordTiming[];

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));
const smoothstep = (p: number) => {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
};

/**
 * Exact foot-to-floor locked walking helper for `fullChar3d.ts` (strideLen = 0.24 m -> 0.96 m per full 2-step cycle).
 * Guarantees:
 *   1. Character `yaw` always points straight along the exact travel vector `atan2(dx, dz)` (zero sideways crab-drifting).
 *   2. `walkPhase = distanceTraveled / 0.96` (feet plant cleanly on floor tiles with zero ice-skating or treadmill sliding).
 *   3. `walkPhase = 0` whenever stationary (c <= 0 or c >= 1).
 */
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

/**
 * Exact 3D camera pose for every single one of the 42 hard-cut shots of ep14-bunker-69,
 * matched 1:1 to dScLKybLUtA!
 */
function getCamPose14(shot: ShotKey14, p: number): CamPose {
  const sp = smoothstep(p);
  switch (shot) {
    // ================= ACT 1 — EINZUG INS PARADIES & ERSTE RISSE (#01–#10) =================
    case "s01":
      // Bunker 69 Atrium: strong cinematic push-in & subtle arc (hero grows from mid-wide to hero scale!)
      return {
        pos: [lerp(-0.22, 0.16, sp), lerp(1.56, 1.40, sp), lerp(4.38, 3.02, sp)],
        look: [lerp(0.02, 0.18, sp), lerp(1.44, 1.38, sp), -2.2],
        fov: 47,
      };
    case "s02":
      // Tight energetic close-up angled slightly right so KÜCHE doorway sits cleanly upper-left (matching ORIG #02!)
      return {
        pos: [lerp(2.12, 2.24, sp), lerp(1.28, 1.32, sp), lerp(1.48, 1.12, sp)],
        look: [2.46, 1.28, -0.10],
        fov: 39,
      };
    case "s03":
      // DRAMATIC 3/4 LEFT-OBLIQUE ANGLE in Supply Storage: diagonal shelves, tanks, floor stripes & active pan!
      return {
        pos: [lerp(18.75, 19.65, sp), lerp(1.56, 1.48, sp), lerp(2.65, 2.15, sp)],
        look: [lerp(21.05, 21.55, sp), lerp(1.42, 1.56, sp), -2.65],
        fov: 48,
      };
    case "s04":
      // Centered big triumphant hero under "100 JAHRE" board with energetic push-in!
      return {
        pos: [21.0, lerp(1.36, 1.30, sp), lerp(2.42, 1.82, sp)],
        look: [21.0, lerp(1.42, 1.46, sp), -2.4],
        fov: 46,
      };
    case "s05":
      // Oblique 3/4 Canteen over-table shot (KÜCHE upper-left, Anja center-left, hero big in close right foreground!)
      return {
        pos: [lerp(-16.18, -16.42, sp), lerp(1.48, 1.42, sp), lerp(2.18, 1.88, sp)],
        look: [lerp(-17.42, -17.32, sp), 1.18, -1.85],
        fov: 46,
      };
    case "s06":
      // Macro Stage: 3D Smartphone WOCHE calendar with smooth engaging push-in!
      return {
        pos: [0.02, 18.04, lerp(3.48, 3.18, sp)],
        look: [0.02, 18.02, 0],
        fov: 42,
      };
    case "s07":
      // Oblique 3/4 Canteen shot (KÜCHE left background) pushing in tightly on Anja & Vera's rising suspicion!
      return {
        pos: [lerp(-16.48, -16.68, sp), lerp(1.38, 1.32, sp), lerp(2.18, 1.72, sp)],
        look: [-17.45, 1.16, -1.60],
        fov: 44,
      };
    case "s08":
      // Macro Stage: 3D Smartphone FREITAG 19:00 conflict with tense micro-zoom!
      return {
        pos: [0.02, 18.04, lerp(3.46, 3.18, sp)],
        look: [0.02, 18.02, 0],
        fov: 42,
      };
    case "s09":
      // Oblique Canteen shot (KÜCHE upper-left, glaring women left, hero walking big into right foreground!)
      return {
        pos: [lerp(-16.25, -16.05, sp), 1.42, lerp(2.75, 2.42, sp)],
        look: [lerp(-17.38, -17.05, sp), 1.18, -1.35],
        fov: 46,
      };
    case "s10":
      // DRAMATIC LEFT-WALL OBLIQUE CORRIDOR ANGLE (teal cabin doors receding steeply right + BOTH characters 100% framed!)
      return {
        pos: [lerp(-1.18, -1.04, sp), 1.42, lerp(-17.95, -18.35, sp)],
        look: [lerp(0.62, 0.52, sp), 1.24, -22.75],
        fov: 47,
      };

    // ================= ACT 2 — FLUCHT INS LAGER, 200 PORTIONEN & DATE-PLAN (#11–#18) =================
    case "s11":
      // Tighter dynamic off-center follow-dolly behind hero sneaking down Dormitory Corridor toward VORRAT door
      return {
        pos: [lerp(-0.26, -0.14, sp), lerp(1.46, 1.42, sp), lerp(-18.25, -20.05, sp)],
        look: [0.06, 1.22, -26.5],
        fov: 44,
      };
    case "s12":
      // Clear 3/4 diagonal push-in in Dark Storage Gaming Hideout (ENTIRE glowing arcade monitor visible right!)
      return {
        pos: [lerp(19.42, 19.65, sp), lerp(1.38, 1.32, sp), lerp(-19.65, -20.25, sp)],
        look: [20.52, 1.16, -22.65],
        fov: 46,
      };
    case "s13":
      // HIGH-ANGLE 3/4 LEFT-CORNER SHOT of Industrial Kitchen (BOTH chefs diagonally visible + hero bottom-left!)
      return {
        pos: [lerp(-24.15, -23.65, sp), lerp(1.86, 1.72, sp), lerp(-18.25, -18.85, sp)],
        look: [lerp(-22.15, -22.25, sp), 1.15, -23.25],
        fov: 48,
      };
    case "s14":
      // Macro Stage: Kitchen LED Board with punchy slow push-in as "100" lights up!
      return {
        pos: [0, 18.08, lerp(3.68, 3.36, sp)],
        look: [0, 18.06, 0],
        fov: 42,
      };
    case "s15":
      // SHARP RIGHT-OBLIQUE REVERSE ANGLE in Kitchen looking diagonally toward bright open Canteen doorway!
      return {
        pos: [lerp(-19.85, -20.35, sp), lerp(1.56, 1.48, sp), lerp(-19.35, -19.95, sp)],
        look: [lerp(-24.15, -24.85, sp), 1.16, -22.45],
        fov: 46,
      };
    case "s16":
      // LEFT-OBLIQUE 3/4 LOUNGE SHOT: angled DATE-PLAN board, left girls & shocked hero 100% inside right foreground!
      return {
        pos: [lerp(-1.15, -0.85, sp), lerp(1.50, 1.44, sp), lerp(-40.35, -40.85, sp)],
        look: [lerp(0.15, 0.25, sp), 1.38, -46.4],
        fov: 48,
      };
    case "s17":
      // ANGLED 3/4 CLOSE-UP on DATE-PLAN whiteboard (all 7 columns crisp in perspective + dome lamp top-right!)
      return {
        pos: [lerp(-1.22, -0.82, sp), lerp(1.86, 1.90, sp), lerp(-43.45, -43.92, sp)],
        look: [lerp(0.16, 0.04, sp), 1.84, -47.22],
        fov: 44,
      };
    case "s18":
      // Oblique Lounge push-in as angry women actively storm inward closing around trapped hero (100% framed!)
      return {
        pos: [lerp(-0.62, -0.42, sp), lerp(1.44, 1.38, sp), lerp(-40.55, -41.15, sp)],
        look: [0.28, 1.32, -45.8],
        fov: 47,
      };

    // ================= ACT 3 — SKANDAL, EIN TAG FREI & DIAGNOSE (#19–#24) =================
    case "s19":
      // Clean angled Bunker Hall side two-shot against left olive wall (BOTH women 100% framed, ZERO whiteboard!)
      return {
        pos: [lerp(-0.25, -0.42, sp), lerp(1.38, 1.34, sp), lerp(-41.05, -41.45, sp)],
        look: [-2.45, 1.24, -44.2],
        fov: 46,
      };
    case "s20":
      // ACTIVE RIGHTWARD TRACKING PAN + PUSH-IN (pan_right) keeping angry girls left & grimacing hero big right!
      return {
        pos: [lerp(-0.72, 0.18, sp), lerp(1.48, 1.38, sp), lerp(-40.55, -41.45, sp)],
        look: [lerp(-0.25, 0.30, sp), lerp(1.30, 1.24, sp), -44.2],
        fov: 46,
      };
    case "s21":
      // TIGHT HIGH-ANGLE CLOSE-UP PUSH-IN on dizzy exhausted hero + full Sunday cloud top-right!
      return {
        pos: [lerp(20.40, 20.48, sp), lerp(1.46, 1.40, sp), lerp(-42.12, -42.48, sp)],
        look: [20.58, 1.26, -43.75],
        fov: 40,
      };
    case "s22":
      // STRONG LEFT-OBLIQUE 3/4 INFIRMARY SHOT: hero BIG lower-left, KRANKENSTATION & easel diagonally right!
      return {
        pos: [lerp(19.45, 19.68, sp), lerp(1.48, 1.42, sp), lerp(-41.55, -41.92, sp)],
        look: [21.38, 1.34, -45.65],
        fov: 46,
      };
    case "s23":
      // Crisp tight push-in on Doctor's Genetics Family Tree Easel + animated doctor pointing left!
      return {
        pos: [lerp(21.52, 21.62, sp), lerp(1.44, 1.40, sp), lerp(-42.55, -42.85, sp)],
        look: [21.86, 1.38, -45.55],
        fov: 42,
      };
    case "s24":
      // Oblique 3/4 Infirmary shot tightening dramatically onto hero's suspicious furrowed glare!
      return {
        pos: [lerp(19.55, 19.92, sp), lerp(1.46, 1.36, sp), lerp(-41.68, -42.38, sp)],
        look: [lerp(21.28, 20.68, sp), lerp(1.34, 1.24, sp), lerp(-45.55, -44.05, sp)],
        fov: lerp(46, 41, sp),
      };

    // ================= ACT 4 — FÖRDERBAND, TECHNIK-KORRIDOR & TÜR 68 (#25–#33) =================
    case "s25":
      // Evening Industrial Kitchen oblique over-the-shoulder behind hero watching active chefs!
      return {
        pos: [lerp(-21.55, -21.85, sp), lerp(1.56, 1.48, sp), lerp(-18.85, -19.35, sp)],
        look: [-22.45, 1.22, -23.4],
        fov: 46,
      };
    case "s26":
      // Macro Stage: Kitchen LED Display "200 / 100 + 100 / KANTINE / FÖRDERBAND" with push-in
      return {
        pos: [0, 18.08, lerp(3.65, 3.35, sp)],
        look: [0, 18.06, 0],
        fov: 42,
      };
    case "s27":
      // ANGLED ELEVATED 3/4 TRACKING PAN DEAD-CENTER LOCKED onto Tray #0 gliding diagonally into wall hatch!
      return {
        pos: [lerp(-21.35, -18.85, p), 1.56, -19.25],
        look: [lerp(-20.45, -17.75, p), 1.04, -20.95],
        fov: 44,
      };
    case "s28":
      // Over-the-shoulder oblique kitchen corner: hero BIG right foreground, hatch center-left, TECH. KORRIDOR right!
      return {
        pos: [lerp(-20.65, -20.35, sp), 1.54, lerp(-18.55, -18.75, sp)],
        look: [-17.65, 1.18, -22.25],
        fov: 46,
      };
    case "s29":
      // ANGLED 3/4 CORRIDOR TRACKING SHOT looking +Z (conveyor belt RIGHT, tiles LEFT, NO Door 68 spoiler behind!)
      return {
        pos: [lerp(-21.15, -21.25, sp), lerp(1.48, 1.40, sp), lerp(-45.65, -46.25, sp)],
        look: [-22.15, 1.22, -39.5],
        fov: 46,
      };
    case "s30":
      // EPIC DEEP 1-POINT CORRIDOR DOLLY from behind hero walking far toward monumental steel Door 68!
      return {
        pos: [-22.0, lerp(1.60, 1.50, sp), lerp(-45.85, -48.35, sp)],
        look: [-22.0, 1.46, -53.8],
        fov: 48,
      };
    case "s31":
      // Low-angle dramatic macro push-in on hazard "68" bulkhead placard with steel door seam context!
      return {
        pos: [-22.0, lerp(2.38, 2.48, sp), lerp(-50.85, -51.45, sp)],
        look: [-22.0, 2.82, -53.4],
        fov: 42,
      };
    case "s32":
      // Macro Stage: Brushed-Steel Intercom Panel (clean black-bezel button press, NO hand!) with push-in
      return {
        pos: [0, 18.06, lerp(3.46, 3.22, sp)],
        look: [0, 18.06, 0],
        fov: 42,
      };
    case "s33":
      // OBLIQUE SIDE-WALL ANGLE framing hero big beside glowing green intercom box on right jamb!
      return {
        pos: [lerp(-22.55, -22.35, sp), lerp(1.38, 1.34, sp), lerp(-50.35, -50.78, sp)],
        look: [-21.18, 1.30, -53.45],
        fov: 42,
      };

    // ================= ACT 5 — BUNKER 68, SCHLEUSE & POINTE (#34–#42) =================
    case "s34":
      // ICONIC LOW-LEFT OBLIQUE 3/4 UPWARD REVEAL of Vault 68 (receding plum wall, high LED board over door, cobalt guy right!)
      return {
        pos: [lerp(-36.15, -35.75, sp), lerp(1.30, 1.36, sp), lerp(-42.35, -42.85, sp)],
        look: [-33.35, 1.62, -47.24],
        fov: 48,
      };
    case "s35":
      // Clean warm medium-tight push-in on Vault 68 lone woman beside intercom (ZERO cut-off board overhead!)
      return {
        pos: [lerp(-35.25, -35.12, sp), lerp(1.28, 1.26, sp), lerp(-44.55, -44.95, sp)],
        look: [-35.05, 1.20, -46.95],
        fov: 40,
      };
    case "s36":
      // Macro Stage: Heavy Airlock Control Box ("SCHLEUSE" + red button + black-circle paw) with crisp impact kick!
      return {
        pos: [0, 18.06 + (p > 0.48 && p < 0.65 ? Math.sin((p - 0.48) * 60) * 0.018 : 0), lerp(3.48, 3.24, sp)],
        look: [0, 18.06, 0],
        fov: 42,
      };
    case "s37":
      // OBLIQUE 3/4 REVERSE ANGLE in Vault 68: eager blue men left, woman center & glowing red SCHLEUSE button right!
      return {
        pos: [lerp(-32.05, -32.20, sp), 1.34, lerp(-43.95, -44.18, sp)],
        look: [-32.85, 1.22, -47.0],
        fov: 46,
      };
    case "s38":
      // Dynamic energetic wide dolly-in as massive twin Door 68 leaves slide rapidly open!
      return {
        pos: [-22.0, lerp(1.54, 1.44, sp), lerp(-47.95, -49.15, sp)],
        look: [-22.0, 1.38, -54.2],
        fov: 48,
      };
    case "s39":
      // Tight vibrant two-shot push-in showing FULL "68" header + "BUNKER 68" + BOTH characters 100% inside margins!
      return {
        pos: [-22.0, lerp(1.44, 1.40, sp), lerp(-49.42, -49.75, sp)],
        look: [-22.0, 1.50, -53.6],
        fov: 47,
      };
    case "s40":
      // Intimate conspiratorial whisper push-in keeping FULL "68" header & both faces cleanly inside margins!
      return {
        pos: [lerp(-22.0, -21.94, sp), lerp(1.42, 1.40, sp), lerp(-49.55, -49.85, sp)],
        look: [lerp(-22.0, -21.94, sp), 1.50, -53.2],
        fov: lerp(46, 44, sp),
      };
    case "s41":
      // Tight dramatic close-up push-in on hero's sly knowing smirk (Vault 68 crowd visibly streaming past right behind!)
      return {
        pos: [lerp(-22.14, -22.22, sp), lerp(1.38, 1.35, sp), lerp(-50.82, -51.18, sp)],
        look: [-22.18, 1.34, -52.8],
        fov: 39,
      };
    case "s42":
      // Punchy snap pull-back punchline two-shot: FULL "68" header + hero's smirk vs buddy's HUGE horrified shock!
      return {
        pos: [-22.0, 1.42, lerp(-49.75, -49.42, sp)],
        look: [-22.0, 1.50, -53.6],
        fov: 47,
      };
  }
}

function getShotMood14(shot: ShotKey14): KlausMood {
  if (shot === "s12") return "pipe_dark";
  if (shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33") return "cold_shock";
  if (shot === "s34" || shot === "s35" || shot === "s36" || shot === "s37") return "cold_shock";
  if (shot === "s21" || shot === "s22" || shot === "s23" || shot === "s24") return "cold_shock";
  return "warm_bunker";
}

function isMacroShot(shot: ShotKey14): boolean {
  return shot === "s06" || shot === "s08" || shot === "s14" || shot === "s26" || shot === "s32" || shot === "s36";
}

const Ep14Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot14(t);
  const p = shotProgress14(t, shot);
  const sp = smoothstep(p);

  // Live Canvas Texture Bundles
  const atriumBoard = useMemo(() => makeScreenTex(768, 420), []);
  const supplyBoard = useMemo(() => makeScreenTex(768, 360), []);
  const arcadeScreen = useMemo(() => makeScreenTex(640, 440), []);
  const kitchenBoard = useMemo(() => makeScreenTex(720, 880), []);
  const datePlanBoard = useMemo(() => {
    const b = makeScreenTex(1024, 700);
    drawDatePlanBoardTex(b.ctx, 1024, 700);
    b.tex.needsUpdate = true;
    return b;
  }, []);
  const geneticsChart = useMemo(() => makeScreenTex(768, 820), []);
  const phoneScreen = useMemo(() => makeScreenTex(620, 980), []);
  const sundayBubble = useMemo(() => {
    const b = makeScreenTex(512, 420);
    drawSundayBubbleTex(b.ctx, 512, 420);
    b.tex.needsUpdate = true;
    return b;
  }, []);

  useEffect(() => {
    return () => {
      atriumBoard.tex.dispose();
      supplyBoard.tex.dispose();
      arcadeScreen.tex.dispose();
      kitchenBoard.tex.dispose();
      datePlanBoard.tex.dispose();
      geneticsChart.tex.dispose();
      phoneScreen.tex.dispose();
      sundayBubble.tex.dispose();
    };
  }, [atriumBoard, supplyBoard, arcadeScreen, kitchenBoard, datePlanBoard, geneticsChart, phoneScreen, sundayBubble]);

  // Create Full-3D Stylized Character Rigs once (disposed cleanly on unmount)
  const rigs = useMemo(() => {
    const hero = createFullChar3D(HERO_69_CFG, { headMode: "2d_card", legMode: "3d_mesh", hideSeatedLegs: false });
    const anja = createFullChar3D(WOMAN_ANJA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const vera = createFullChar3D(WOMAN_VERA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const katja = createFullChar3D(WOMAN_KATJA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const lena = createFullChar3D(WOMAN_LENA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const nina = createFullChar3D(WOMAN_NINA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const olga = createFullChar3D(WOMAN_OLGA_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const chef1 = createFullChar3D(CHEF_1_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const chef2 = createFullChar3D(CHEF_2_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const doctor = createFullChar3D(DOCTOR_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const woman68 = createFullChar3D(WOMAN_VAULT68_CFG, { headMode: "2d_card", legMode: "3d_mesh" });
    const buddy68 = createFullChar3D(BUDDY_68_CFG, { headMode: "2d_card", legMode: "3d_mesh" });

    // Crowd pools (lighter texture res for crisp performance)
    const crowdWomen: FullChar3DRig[] = VAULT69_WOMEN_CROWD.map((cfg) =>
      createFullChar3D(cfg, { headMode: "2d_card", legMode: "3d_mesh", torsoTexWidth: 1024, cardSupersample: 2 })
    );
    const crowdMen68: FullChar3DRig[] = VAULT68_MEN_CFGS.map((cfg) =>
      createFullChar3D(cfg, { headMode: "2d_card", legMode: "3d_mesh", torsoTexWidth: 1024, cardSupersample: 2 })
    );

    return {
      hero,
      anja,
      vera,
      katja,
      lena,
      nina,
      olga,
      chef1,
      chef2,
      doctor,
      woman68,
      buddy68,
      crowdWomen,
      crowdMen68,
    };
  }, []);

  useEffect(() => {
    return () => {
      rigs.hero.dispose();
      rigs.anja.dispose();
      rigs.vera.dispose();
      rigs.katja.dispose();
      rigs.lena.dispose();
      rigs.nina.dispose();
      rigs.olga.dispose();
      rigs.chef1.dispose();
      rigs.chef2.dispose();
      rigs.doctor.dispose();
      rigs.woman68.dispose();
      rigs.buddy68.dispose();
      rigs.crowdWomen.forEach((r) => r.dispose());
      rigs.crowdMen68.forEach((r) => r.dispose());
    };
  }, [rigs]);

  // 1. Update Mood, Fog, and Camera synchronously for exact deterministic Remotion frame
  const mood = getShotMood14(shot);
  setKlausMood(mood);

  const camPose = getCamPose14(shot, p);
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  const fogColor =
    shot === "s12"
      ? "#071018"
      : shot === "s34" || shot === "s35" || shot === "s37"
      ? "#382c4d"
      : mood === "cold_shock"
      ? "#162026"
      : "#292218";
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(
    fogColor,
    isMacroShot(shot) ? 0.004 : shot === "s34" || shot === "s35" || shot === "s37" ? 0.010 : 0.022
  );

  // 2. Update Live Animated Canvas Textures
  if (shot === "s01" || shot === "s02") {
    const boardT = shot === "s02" ? 2.6 : p * 2.9;
    drawAtriumBoardTex(atriumBoard.ctx, 768, 420, boardT);
    atriumBoard.tex.needsUpdate = true;
  }
  if (shot === "s03" || shot === "s04") {
    const show100 = shot === "s04" || p >= 0.58;
    drawSupplyBoardTex(supplyBoard.ctx, 768, 360, show100);
    supplyBoard.tex.needsUpdate = true;
  }
  if (shot === "s06") {
    drawPhoneWeekTex(phoneScreen.ctx, 620, 980, p);
    phoneScreen.tex.needsUpdate = true;
  } else if (shot === "s08") {
    drawPhoneConflictTex(phoneScreen.ctx, 620, 980, p);
    phoneScreen.tex.needsUpdate = true;
  }
  if (shot === "s12") {
    drawArcadeScreenTex(arcadeScreen.ctx, 640, 440, t);
    arcadeScreen.tex.needsUpdate = true;
  }
  if (shot === "s14" || shot === "s26") {
    drawKitchenBoardTex(kitchenBoard.ctx, 720, 880, shot === "s14" ? "s14" : "s26", p);
    kitchenBoard.tex.needsUpdate = true;
  }
  if (shot === "s22" || shot === "s23" || shot === "s24") {
    const gp = shot === "s22" ? 0.05 : shot === "s23" ? p : 0.95;
    drawGeneticsChartTex(geneticsChart.ctx, 768, 820, gp);
    geneticsChart.tex.needsUpdate = true;
  }

  // 3. Dynamic World Props State
  const easelRevealP =
    shot === "s22"
      ? smoothstep((p - 0.65) / 0.25)
      : shot === "s23"
      ? 1
      : shot === "s24"
      ? 1 - smoothstep((p - 0.72) / 0.20)
      : 0;
  const door68OpenP =
    shot === "s38" ? smoothstep(p) : shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42" ? 1 : 0;
  const conveyorPhase =
    shot === "s27"
      ? lerp(0.15, 2.85, p)
      : shot === "s28"
      ? lerp(2.55, 3.22, p)
      : t * 1.15;
  const macroMode: "none" | "phone_week" | "phone_conflict" | "kitchen_board" | "intercom" | "airlock_btn" =
    shot === "s06"
      ? "phone_week"
      : shot === "s08"
      ? "phone_conflict"
      : shot === "s14" || shot === "s26"
      ? "kitchen_board"
      : shot === "s32"
      ? "intercom"
      : shot === "s36"
      ? "airlock_btn"
      : "none";
  const macroPressP =
    shot === "s32" ? smoothstep((p - 0.12) / 0.55) : shot === "s36" ? smoothstep((p - 0.15) / 0.60) : 0;

  // 4. Character Choreography & Acting (Exact per-shot blocking + grounded charMotion)
  let heroVis = false;
  let heroPos: [number, number, number] = [0, 0, 0];
  let heroYaw = 0;
  let heroOpts: DrawCharOpts = { expr: "neutral", armPose: "idle", walkPhase: 0 };
  let heroPlate = false;
  let heroSweat = false;
  let heroDizzy = false;

  // Named secondary characters visibility/transform/opts
  let anjaVis = false, anjaPos: [number, number, number] = [0, 0, 0], anjaYaw = 0, anjaOpts: DrawCharOpts = {};
  let veraVis = false, veraPos: [number, number, number] = [0, 0, 0], veraYaw = 0, veraOpts: DrawCharOpts = {};
  let katjaVis = false, katjaPos: [number, number, number] = [0, 0, 0], katjaYaw = 0, katjaOpts: DrawCharOpts = {};
  let lenaVis = false, lenaPos: [number, number, number] = [0, 0, 0], lenaYaw = 0, lenaOpts: DrawCharOpts = {};
  let ninaVis = false, ninaPos: [number, number, number] = [0, 0, 0], ninaYaw = 0, ninaOpts: DrawCharOpts = {};
  let olgaVis = false, olgaPos: [number, number, number] = [0, 0, 0], olgaYaw = 0, olgaOpts: DrawCharOpts = {};
  let chef1Vis = false, chef1Pos: [number, number, number] = [0, 0, 0], chef1Yaw = 0, chef1Opts: DrawCharOpts = {};
  let chef2Vis = false, chef2Pos: [number, number, number] = [0, 0, 0], chef2Yaw = 0, chef2Opts: DrawCharOpts = {};
  let doctorVis = false, doctorPos: [number, number, number] = [0, 0, 0], doctorYaw = 0, doctorOpts: DrawCharOpts = {};
  let woman68Vis = false, woman68Pos: [number, number, number] = [0, 0, 0], woman68Yaw = 0, woman68Opts: DrawCharOpts = {};
  let buddy68Vis = false, buddy68Pos: [number, number, number] = [0, 0, 0], buddy68Yaw = 0, buddy68Opts: DrawCharOpts = {};
  let buddySweat = false;

  // Crowd arrays for Atrium (s01–s02), Lounge (s18/s20), Airlock (s37–s42)
  const crowdWomenNodes: { rig: FullChar3DRig; pos: [number, number, number]; yaw: number; opts: DrawCharOpts }[] = [];
  const crowdMenNodes: { rig: FullChar3DRig; pos: [number, number, number]; yaw: number; opts: DrawCharOpts }[] = [];

  const camP = camPose.pos;

  switch (shot) {
    // ------------------- ACT 1 -------------------
    case "s01": {
      // Hero stands proudly planted on floor (FIXED position — zero drifting while camera pushes in strongly!)
      heroVis = true;
      heroPos = [0.18, 0, 0.42];
      heroYaw = 0.06;
      const m = composeCharMotion(
        idlePersonality(t, "confident", 1),
        beatNod(t - 0.85, 0.55),
        beatDoubleBlink(t - 1.55)
      );
      heroOpts = {
        ...m,
        view: "front",
        expr: p >= 0.62 ? "eager_grin" : "amazed_smile",
        armPose: p >= 0.62 ? "hips" : "idle",
        walkPhase: 0,
      };
      // Dense lively crowd of Vault 69 women flanking both sides in staggered depth!
      const spots: [number, number, number][] = [
        [-1.38, 0, -1.05],
        [-0.86, 0, -1.50],
        [-0.32, 0, -1.85],
        [0.68, 0, -1.32],
        [1.22, 0, -1.08],
        [1.72, 0, -1.58],
        [-1.12, 0, -2.20],
        [0.95, 0, -2.12],
      ];
      spots.forEach((pos, idx) => {
        const cm = composeCharMotion(idlePersonality(t, "calm", idx + 10), beatNod(t - (0.4 + idx * 0.25), 0.5));
        crowdWomenNodes.push({
          rig: rigs.crowdWomen[idx % rigs.crowdWomen.length],
          pos,
          yaw: idx < 3 ? 0.28 : -0.28,
          opts: {
            ...cm,
            view: "front",
            expr: idx % 2 === 0 ? "happy_relief" : "amazed_smile",
            armPose: idx === 1 || idx === 4 ? "wave" : "idle",
            wavePhase: t * 3.8 + idx,
            walkPhase: 0,
          },
        });
      });
      break;
    }

    case "s02": {
      // Tight energetic close-up positioned right so KÜCHE doorway sits cleanly upper-left (matching ORIG #02!)
      heroVis = true;
      heroPos = [2.48, 0, -0.10];
      heroYaw = -0.22;
      const m = composeCharMotion(idlePersonality(t, "confident", 2), beatLeanIn(t - (B14.s02 + 0.08), 0.45, 1));
      heroOpts = {
        ...m,
        view: "front",
        expr: "happy_relief",
        armPose: "hips",
        mouthOpen: 0.35 + 0.18 * Math.sin(t * 14),
        walkPhase: 0,
      };
      // Soft background women peeking cleanly behind hero's left & right shoulders
      [
        [1.65, 0, -1.85],
        [2.95, 0, -1.95],
        [3.35, 0, -1.55],
      ].forEach((pos, idx) => {
        crowdWomenNodes.push({
          rig: rigs.crowdWomen[(idx + 2) % rigs.crowdWomen.length],
          pos: pos as [number, number, number],
          yaw: -0.18,
          opts: { view: "front", expr: "amazed_smile", armPose: "idle", walkPhase: 0 },
        });
      });
      break;
    }

    case "s03": {
      // Supply Storage 3/4 oblique walk: hero walks diagonally from left foreground toward tanks looking up at 100 JAHRE!
      heroVis = true;
      const w = walkAlong([19.28, 0, 0.78], [20.72, 0, -0.25], p / 0.76, 0.32);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroOpts = {
        expr: p >= 0.56 ? "awe_gasp" : "amazed_smile",
        armPose: p >= 0.68 ? "raise_right" : "idle",
        headTilt: p >= 0.56 ? -0.12 : 0.0,
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s04": {
      // Centered big hero under 100 JAHRE: smug grin -> wide triumphant arms-spread euphoric ^_^!
      heroVis = true;
      heroPos = [21.0, 0, -0.15];
      heroYaw = 0;
      const m = composeCharMotion(idlePersonality(t, "confident", 4), beatNod(t - (B14.s04 + 0.32), 0.55));
      heroOpts = {
        ...m,
        view: "front",
        expr: p < 0.25 ? "amazed_smile" : "happy_relief",
        armPose: p < 0.22 ? "hips" : "dance",
        dancePhase: 0.78 + 0.16 * Math.sin(p * Math.PI * 2.4),
        walkPhase: 0,
      };
      break;
    }

    case "s05": {
      // Oblique over-table shot: Anja sits left smiling; hero enters BIG in close right foreground turning from profile -> back_3/4!
      anjaVis = true;
      anjaPos = [-17.65, 0.14, -1.10];
      anjaYaw = 0.34;
      anjaOpts = {
        view: "front",
        seated: true,
        expr: "happy_relief",
        armPose: "wave",
        wavePhase: t * 4.0,
        walkPhase: 0,
      };
      veraVis = true;
      veraPos = [-16.95, 0.14, -2.18];
      veraYaw = -0.22;
      veraOpts = { view: "front", seated: true, expr: "amazed_smile", armPose: "idle", walkPhase: 0 };

      heroVis = true;
      const w = walkAlong([-15.88, 0, 0.92], [-16.68, 0, 0.36], p / 0.72, -2.42);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroOpts = {
        expr: "amazed_smile",
        armPose: p < 0.52 ? "wave" : "idle",
        wavePhase: t * 4.8,
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s06":
    case "s08":
    case "s14":
    case "s26":
    case "s32":
    case "s36":
      // Dedicated Macro Prop Stage shots — no full-body characters needed
      break;

    case "s07": {
      // Oblique 3/4 across wooden table: Anja & Vera lean closer comparing phones with rising synchronized suspicion!
      anjaVis = true;
      anjaPos = [-17.68, 0.14, -1.10];
      anjaYaw = lerp(0.18, 0.42, smoothstep((p - 0.38) / 0.42));
      anjaOpts = {
        view: "front",
        seated: true,
        expr: p > 0.52 ? "suspicious" : "neutral",
        armPose: "hold_phone",
        headTilt: lerp(0.03, -0.10, sp),
        walkPhase: 0,
      };
      veraVis = true;
      veraPos = [-17.02, 0.14, -1.10];
      veraYaw = lerp(-0.18, -0.44, smoothstep((p - 0.38) / 0.42));
      veraOpts = {
        view: "front",
        seated: true,
        expr: p > 0.52 ? "suspicious" : "neutral",
        armPose: "hold_phone",
        headTilt: lerp(-0.03, 0.10, sp),
        walkPhase: 0,
      };
      break;
    }

    case "s09": {
      // Oblique Canteen shot: both angry women glare left; hero walks big & cleanly into right foreground (100% inside frame!)
      anjaVis = true;
      anjaPos = [-17.88, 0.14, -1.10];
      anjaYaw = 0.42;
      anjaOpts = { view: "front", seated: true, expr: "angry_scowl", armPose: "hips", walkPhase: 0 };

      veraVis = true;
      veraPos = [-17.20, 0.14, -1.10];
      veraYaw = 0.30;
      veraOpts = { view: "front", seated: true, expr: "angry_scowl", armPose: "hold_phone", walkPhase: 0 };

      heroVis = true;
      const w = walkAlong([-16.82, 0, -0.05], [-16.38, 0, 0.72], p, 0.18);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroPlate = true;
      heroSweat = p < 0.65;
      heroOpts = {
        expr: p < 0.42 ? "nervous" : "happy_relief",
        armPose: "hold_both",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s10": {
      // DRAMATIC LEFT-WALL OBLIQUE CORRIDOR: Katja approaches -> hero grimaces (><) waving off -> Katja turns back & walks diagonally down hall!
      const walkP = (p - 0.55) / 0.45;
      const kw = walkAlong([-0.35, 0, -21.05], [-0.82, 0, -24.45], walkP, 0.48);
      katjaVis = true;
      katjaPos = kw.pos;
      katjaYaw = p < 0.55 ? 0.48 : kw.yaw;
      katjaOpts = {
        expr: p < 0.46 ? "happy_relief" : "sad_plead",
        armPose: p < 0.42 ? "wave" : "idle",
        wavePhase: t * 4.2,
        walkPhase: p >= 0.55 ? kw.walkPhase : 0,
      };

      heroVis = true;
      heroPos = [0.36, 0, -20.85];
      heroYaw = -0.45;
      const m = composeCharMotion(idlePersonality(t, "nervous", 10), beatSigh(t - (B14.s10 + 3.4), 0.9));
      heroOpts = {
        ...m,
        view: "front",
        expr: p < 0.20 ? "nervous" : p < 0.72 ? "relieved_squeeze" : "happy_relief",
        armPose: p >= 0.18 && p < 0.72 ? "raise_right" : "idle",
        headTilt: p >= 0.22 && p < 0.68 ? 0.08 * Math.sin(t * 10) : 0,
        walkPhase: 0,
      };
      break;
    }

    // ------------------- ACT 2 -------------------
    case "s11": {
      // Hero walking briskly away down Dormitory Corridor toward VORRAT door with cautious head glances!
      heroVis = true;
      const w = walkAlong([0.0, 0, -19.85], [0.0, 0, -23.85], p, Math.PI);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroOpts = {
        expr: "neutral",
        armPose: "idle",
        headTilt: 0.05 * Math.sin(t * 2.8),
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s12": {
      // Dark Storage Gaming Hideout: hero seated happily left-center with lively gaming groove, full arcade screen visible right!
      heroVis = true;
      heroPos = [20.02, 0.08, -22.15];
      heroYaw = 0.28;
      const m = idlePersonality(t, "calm", 12);
      heroOpts = {
        ...m,
        view: "front",
        seated: true,
        expr: "happy_relief",
        armPose: "hold_gamepad",
        headTilt: 0.06 * Math.sin(t * 5.2),
        walkPhase: 0,
      };
      break;
    }

    case "s13": {
      // High-angle 3/4 Left-Corner Kitchen: both chefs actively plating diagonally; hero walks into close lower-left foreground!
      chef1Vis = true;
      chef1Pos = [-23.15, 0, -23.45];
      chef1Yaw = 0.18;
      chef1Opts = {
        view: "front",
        expr: "amazed_smile",
        armPose: "hold_both",
        headTilt: 0.05 * Math.sin(t * 3.8),
        walkPhase: 0,
      };

      chef2Vis = true;
      chef2Pos = [-21.35, 0, -23.45];
      chef2Yaw = -0.15;
      chef2Opts = {
        view: "front",
        expr: "eager_grin",
        armPose: "hold_both",
        headTilt: -0.05 * Math.sin(t * 4.2),
        walkPhase: 0,
      };

      heroVis = true;
      const w = walkAlong([-24.35, 0, -20.45], [-23.45, 0, -20.65], (p - 0.24) / 0.62, 0.55);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroPlate = true;
      heroOpts = {
        expr: "suspicious",
        armPose: "hold_both",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s15": {
      // Sharp right-oblique reverse angle: hero pauses holding plate -> shrugs -> turns & walks cleanly out bright Canteen doorway!
      heroVis = true;
      const w = walkAlong([-22.35, 0, -21.35], [-25.75, 0, -22.65], (p - 0.24) / 0.76, -0.45);
      heroPos = w.pos;
      heroYaw = p < 0.24 ? -0.45 : w.yaw;
      heroPlate = p < 0.58;
      heroOpts = {
        expr: "neutral",
        armPose: p < 0.58 ? "hold_both" : "idle",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s16": {
      // Left-oblique 3/4 Lounge: girls gesturing at DATE-PLAN board; hero walks BIG into right foreground & jaw-drops SHOCKED!
      anjaVis = true;
      anjaPos = [-1.25, 0, -44.85];
      anjaYaw = 0.72;
      anjaOpts = {
        view: "three_quarter",
        facing: 1,
        expr: "talking",
        armPose: "point",
        mouthOpen: 0.25 + 0.35 * Math.abs(Math.sin(t * 9)),
        walkPhase: 0,
      };

      lenaVis = true;
      lenaPos = [-0.95, 0, -45.45];
      lenaYaw = 0.52;
      lenaOpts = { view: "three_quarter", facing: 1, expr: "amazed_smile", armPose: "idle", walkPhase: 0 };

      ninaVis = true;
      ninaPos = [0.65, 0, -45.75];
      ninaYaw = -0.35;
      ninaOpts = { view: "front", expr: "talking", armPose: "raise_right", walkPhase: 0 };

      heroVis = true;
      const w = walkAlong([1.35, 0, -42.95], [0.36, 0, -43.05], p / 0.54, -0.58);
      heroPos = w.pos;
      heroYaw = w.yaw;
      const st = beatStartle(t - (B14.s16 + 0.92), 0.45);
      heroOpts = {
        ...st,
        expr: p > 0.50 ? "shock" : "neutral",
        armPose: "idle",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s17": {
      // Angled 3/4 close-up of DATE-PLAN whiteboard with woman actively pointing on left edge!
      lenaVis = true;
      lenaPos = [-1.32, 0, -46.15];
      lenaYaw = 0.92;
      lenaOpts = {
        view: "three_quarter",
        facing: 1,
        expr: "talking",
        armPose: "point",
        headTilt: 0.05 * Math.sin(t * 5),
        walkPhase: 0,
      };
      break;
    }

    case "s18": {
      // Oblique Lounge push-in: angry women ACTIVELY STEP INWARD closing around overwhelmed hero (100% framed!)
      heroVis = true;
      heroPos = [0.22, 0, -43.65];
      heroYaw = 0.0;
      const m = idlePersonality(t, "nervous", 18);
      heroOpts = {
        ...m,
        view: "front",
        expr: "nervous",
        armPose: "idle",
        headTilt: lerp(0.0, 0.08, sp) * Math.sin(t * 7),
        walkPhase: 0,
      };
      const vw = walkAlong([-0.88, 0, -43.95], [-0.35, 0, -43.78], p / 0.78, 0.75);
      veraVis = true;
      veraPos = vw.pos;
      veraYaw = vw.walking ? vw.yaw : 0.75;
      veraOpts = {
        view: "three_quarter",
        facing: 1,
        expr: "furious_shout",
        armPose: "point",
        mouthOpen: 0.35 + 0.4 * Math.abs(Math.sin(t * 12)),
        walkPhase: vw.walkPhase,
      };

      anjaVis = true;
      anjaPos = [-1.05, 0, -44.28];
      anjaYaw = 0.58;
      anjaOpts = { view: "front", expr: "angry_scowl", armPose: "hips", walkPhase: 0 };

      const nw = walkAlong([1.32, 0, -44.15], [0.86, 0, -43.92], p / 0.82, -0.72);
      ninaVis = true;
      ninaPos = nw.pos;
      ninaYaw = nw.walking ? nw.yaw : -0.72;
      ninaOpts = {
        view: "three_quarter",
        facing: -1,
        expr: "angry_panic",
        armPose: "point",
        walkPhase: nw.walkPhase,
      };
      break;
    }

    // ------------------- ACT 3 -------------------
    case "s19": {
      // Clean angled Bunker Hall face-off (ZERO whiteboard behind!): Olga shouts right; Nina spins from back-3/4 into angry profile!
      olgaVis = true;
      olgaPos = [-2.58, 0, -43.85];
      olgaYaw = 1.15;
      olgaOpts = {
        view: "profile",
        facing: 1,
        expr: "furious_shout",
        armPose: "point",
        mouthOpen: 0.45 + 0.35 * Math.abs(Math.sin(t * 11.5)),
        headTilt: 0.06 * Math.sin(t * 8),
        walkPhase: 0,
      };
      const turnP = smoothstep((p - 0.14) / 0.36);
      ninaVis = true;
      ninaPos = [-1.82, 0, -44.05];
      ninaYaw = lerp(Math.PI * 0.88, -1.32, turnP);
      ninaOpts = {
        view: turnP < 0.35 ? "back_three_quarter" : "profile",
        facing: -1,
        expr: turnP < 0.35 ? "angry_scowl" : "furious_shout",
        armPose: turnP < 0.35 ? "hips" : "point",
        mouthOpen: turnP > 0.4 ? 0.35 + 0.4 * Math.abs(Math.sin(t * 10.5)) : 0,
        walkPhase: 0,
      };
      break;
    }

    case "s20": {
      // Active rightward tracking pan + push-in: chaotic bickering behind grimacing hero growing big in foreground right!
      heroVis = true;
      heroPos = [0.55, 0.08, -43.55];
      heroYaw = -0.05;
      heroOpts = {
        view: "front",
        seated: true,
        expr: "relieved_squeeze",
        armPose: "hips",
        headTilt: 0.08 * Math.sin(t * 11),
        walkPhase: 0,
      };
      veraVis = true;
      veraPos = [lerp(-0.55, -0.25, sp), 0, -44.40];
      veraYaw = 0.62;
      veraOpts = {
        view: "three_quarter",
        facing: 1,
        expr: "furious_shout",
        armPose: "raise_right",
        mouthOpen: 0.4 + 0.4 * Math.abs(Math.sin(t * 12)),
        walkPhase: 0,
      };

      anjaVis = true;
      anjaPos = [-1.05, 0, -44.75];
      anjaYaw = 0.68;
      anjaOpts = { view: "front", expr: "angry_panic", armPose: "point", headTilt: 0.06 * Math.sin(t * 9), walkPhase: 0 };

      olgaVis = true;
      olgaPos = [-0.10, 0, -45.12];
      olgaYaw = -0.45;
      olgaOpts = { view: "front", expr: "angry_scowl", armPose: "hips", walkPhase: 0 };
      break;
    }

    case "s21": {
      // Tight high-angle close-up push-in on dizzy spiral-eyed hero seated in Infirmary chair dreaming of Sunday!
      heroVis = true;
      heroPos = [20.52, 0.08, -43.75];
      heroYaw = 0.06;
      heroDizzy = p < 0.84;
      const m = composeCharMotion(idlePersonality(t, "calm", 21), beatSigh(t - (B14.s21 + 0.4), 1.4));
      heroOpts = {
        ...m,
        view: "front",
        seated: true,
        expr: "nervous",
        armPose: "idle",
        walkPhase: 0,
      };
      // Doctor enters background doorway near end of s21 with exact foot-locked stride!
      if (p > 0.68) {
        const dw = walkAlong([22.05, 0, -45.55], [21.15, 0, -45.55], (p - 0.68) / 0.30, -0.42);
        doctorVis = true;
        doctorPos = dw.pos;
        doctorYaw = dw.yaw;
        doctorOpts = { expr: "neutral", armPose: "hold_clipboard", walkPhase: dw.walkPhase };
      }
      break;
    }

    case "s22": {
      // Strong Left-Oblique 3/4 Infirmary: hero BIG lower-left, Vera peeks behind, doctor steps up to unveil Genetics Easel!
      heroVis = true;
      heroPos = [20.52, 0.08, -43.75];
      heroYaw = 0.16;
      heroOpts = { view: "front", seated: true, expr: "nervous", armPose: "idle", walkPhase: 0 };

      veraVis = true;
      veraPos = [20.28, 0, -44.65];
      veraYaw = 0.42;
      veraOpts = { view: "front", expr: "suspicious", armPose: "idle", walkPhase: 0 };

      const dw = walkAlong([21.05, 0, -45.65], [21.32, 0, -45.35], smoothstep((p - 0.25) / 0.42), -0.25);
      doctorVis = true;
      doctorPos = dw.pos;
      doctorYaw = dw.walking ? dw.yaw : -0.25;
      doctorOpts = {
        view: "front",
        expr: "talking",
        armPose: p > 0.55 ? "point" : "hold_clipboard",
        mouthOpen: 0.25 + 0.35 * Math.abs(Math.sin(t * 9)),
        walkPhase: dw.walkPhase,
      };
      break;
    }

    case "s23": {
      // Tight focus on Doctor's Genetics Family Tree Easel (doctor pointing left with animated talking nod!)
      doctorVis = true;
      doctorPos = [21.02, 0, -45.28];
      doctorYaw = 0.62;
      doctorOpts = {
        view: "three_quarter",
        facing: 1,
        expr: "talking",
        armPose: "point",
        mouthOpen: 0.28 + 0.38 * Math.abs(Math.sin(t * 9.5)),
        headTilt: 0.04 * Math.sin(t * 4.5),
        walkPhase: 0,
      };
      break;
    }

    case "s24": {
      // Oblique 3/4 Infirmary tightening onto hero: absorbs grim news -> easel flips -> sharp furrowed suspicious glare!
      heroVis = true;
      heroPos = [20.52, 0.08, -43.75];
      heroYaw = 0.12;
      const m = composeCharMotion(idlePersonality(t, "nervous", 24), beatNod(t - (B14.s24 + 2.6), 0.7));
      heroOpts = {
        ...m,
        view: "front",
        seated: true,
        expr: p < 0.70 ? "nervous" : "suspicious",
        armPose: "idle",
        walkPhase: 0,
      };
      doctorVis = true;
      doctorPos = [21.25, 0, -45.45];
      doctorYaw = -0.22;
      doctorOpts = { view: "front", expr: "deadpan", armPose: "hold_clipboard", walkPhase: 0 };
      break;
    }

    // ------------------- ACT 4 -------------------
    case "s25": {
      // Evening Industrial Kitchen oblique over-the-shoulder behind hero watching active chefs plating!
      heroVis = true;
      heroPos = [-21.95, 0, -20.85];
      heroYaw = lerp(Math.PI, Math.PI - 0.24, sp);
      heroOpts = { view: "back", expr: "neutral", armPose: "idle", walkPhase: 0 };

      chef1Vis = true;
      chef1Pos = [-23.15, 0, -23.45];
      chef1Yaw = 0.15;
      chef1Opts = {
        view: "front",
        expr: "neutral",
        armPose: "hold_both",
        headTilt: 0.05 * Math.sin(t * 4.2),
        walkPhase: 0,
      };

      chef2Vis = true;
      chef2Pos = [-21.35, 0, -23.45];
      chef2Yaw = -0.15;
      chef2Opts = {
        view: "front",
        expr: "neutral",
        armPose: "hold_both",
        headTilt: -0.05 * Math.sin(t * 3.8),
        walkPhase: 0,
      };
      break;
    }

    case "s27":
      // Angled elevated 3/4 tracking pan locked onto yellow meal tray gliding diagonally into wall hatch!
      break;

    case "s28": {
      // Over-the-shoulder oblique kitchen corner: hero BIG right foreground watching tray vanish into hatch -> turns toward TECH. KORRIDOR!
      heroVis = true;
      heroPos = [-19.25, 0, -19.68];
      heroYaw = lerp(Math.PI - 0.65, Math.PI - 0.28, smoothstep((p - 0.35) / 0.55));
      heroOpts = { view: "back_three_quarter", facing: 1, expr: "suspicious", armPose: "idle", walkPhase: 0 };
      break;
    }

    case "s29": {
      // Angled 3/4 Cold Technical Corridor looking +Z: hero walks briskly FORWARD toward camera (small -> big, conveyor RIGHT, zero Door 68 spoiler!)
      heroVis = true;
      const w = walkAlong([-21.75, 0, -39.6], [-21.75, 0, -43.2], p, Math.PI);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroOpts = {
        expr: "suspicious",
        armPose: "idle",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s30": {
      // Hero walking deep away down Technical Corridor toward monumental steel Door 68 (shrinking dramatically into depth!)
      heroVis = true;
      const w = walkAlong([-22.0, 0, -48.1], [-22.0, 0, -52.35], p / 0.86, Math.PI);
      heroPos = w.pos;
      heroYaw = w.yaw;
      heroOpts = {
        expr: "neutral",
        armPose: "idle",
        walkPhase: w.walkPhase,
      };
      break;
    }

    case "s31":
      // Low-angle dramatic macro push-in on "68" hazard bulkhead placard with steel lintel & seam context!
      break;

    case "s33": {
      // Oblique side-wall angle: hero standing big beside glowing green intercom box on right jamb (3-beat transformation!)
      heroVis = true;
      heroPos = [-21.68, 0, -52.52];
      heroYaw = -0.32;
      const st = beatStartle(t - (B14.s33 + 1.15), 0.52);
      heroOpts = {
        ...st,
        view: "front",
        expr: p < 0.36 ? "nervous" : p < 0.72 ? "shock" : "happy_relief",
        armPose: "idle",
        walkPhase: 0,
      };
      break;
    }

    // ------------------- ACT 5 -------------------
    case "s34": {
      // ICONIC LOW-LEFT OBLIQUE 3/4 UPWARD REVEAL of Vault 68: lone woman left of steel door, blue-suit man BIG foreground right!
      woman68Vis = true;
      woman68Pos = [-34.48, 0, -46.55];
      woman68Yaw = 0.25;
      woman68Opts = { view: "front", expr: "amazed_smile", armPose: "idle", walkPhase: 0 };

      crowdMenNodes.push({
        rig: rigs.crowdMen68[0],
        pos: [-33.85, 0, -44.95],
        yaw: Math.PI - 0.28,
        opts: { view: "back", expr: "neutral", armPose: "idle", walkPhase: 0 },
      });
      break;
    }

    case "s35": {
      // Clean warm medium-tight push-in on Vault 68's lone woman beside intercom (ZERO cut-off board overhead!)
      woman68Vis = true;
      woman68Pos = [-35.05, 0, -46.65];
      woman68Yaw = 0.08;
      const m = composeCharMotion(idlePersonality(t, "calm", 35), beatLeanIn(t - (B14.s35 + 0.25), 0.75, 1));
      woman68Opts = {
        ...m,
        view: "front",
        expr: "happy_relief",
        armPose: "plead",
        mouthOpen: 0.35 + 0.28 * Math.abs(Math.sin(t * 10.5)),
        walkPhase: 0,
      };
      break;
    }

    case "s37": {
      // Oblique 3/4 reverse angle in Vault 68: lone woman pressing red SCHLEUSE button right, cobalt men leaning eagerly left!
      woman68Vis = true;
      woman68Pos = [-32.68, 0, -46.65];
      woman68Yaw = 0.32;
      woman68Opts = { view: "front", expr: "happy_relief", armPose: "reach_button", walkPhase: 0 };

      crowdMenNodes.push({
        rig: rigs.crowdMen68[0],
        pos: [-33.65, 0, -46.25],
        yaw: 0.85,
        opts: { view: "three_quarter", facing: 1, expr: "happy_relief", armPose: "idle", walkPhase: 0 },
      });
      crowdMenNodes.push({
        rig: rigs.crowdMen68[1],
        pos: [-34.25, 0, -45.75],
        yaw: 0.72,
        opts: { view: "three_quarter", facing: 1, expr: "amazed_smile", armPose: "idle", walkPhase: 0 },
      });
      break;
    }

    case "s38": {
      // Dynamic energetic dolly-in: 3 cleanly spaced Vault 69 women watching massive twin Door 68 fly open!
      anjaVis = true;
      anjaPos = [-22.68, 0, -51.35];
      anjaYaw = Math.PI + 0.22;
      anjaOpts = { view: "back", expr: "neutral", armPose: "idle", walkPhase: 0 };

      veraVis = true;
      veraPos = [-22.12, 0, -51.25];
      veraYaw = Math.PI;
      veraOpts = { view: "back", expr: "neutral", armPose: "idle", walkPhase: 0 };

      ninaVis = true;
      ninaPos = [-21.32, 0, -51.32];
      ninaYaw = Math.PI - 0.22;
      ninaOpts = { view: "back", expr: "neutral", armPose: "idle", walkPhase: 0 };

      // Vault 68 men walking briskly forward through open doorway (exact foot-locked stride!)
      rigs.crowdMen68.forEach((rig, idx) => {
        const zOff = (idx % 2) * 0.45;
        const mw = walkAlong(
          [-22.55 + idx * 0.28, 0, -55.4 - zOff],
          [-22.55 + idx * 0.28, 0, -54.0 - zOff],
          p,
          0
        );
        crowdMenNodes.push({
          rig,
          pos: mw.pos,
          yaw: mw.yaw,
          opts: { expr: "happy_relief", armPose: idx === 0 ? "wave" : "idle", walkPhase: mw.walkPhase + idx * 0.2 },
        });
      });
      break;
    }

    case "s39": {
      // Tight vibrant two-shot under open Door 68: hero (left) & blonde Vault 68 buddy (right) + lively cheering crowd behind!
      heroVis = true;
      heroPos = [-22.34, 0, -52.35];
      heroYaw = 0.18;
      const m = beatDoubleBlink(t - (B14.s39 + 2.4));
      heroOpts = {
        ...m,
        view: "front",
        expr: p < 0.56 ? "amazed_smile" : "deadpan",
        armPose: "idle",
        walkPhase: 0,
      };

      buddy68Vis = true;
      buddy68Pos = [-21.66, 0, -52.35];
      buddy68Yaw = -0.18;
      buddy68Opts = {
        view: "front",
        expr: p < 0.52 ? "awe_gasp" : "happy_relief",
        armPose: p < 0.52 ? "idle" : "dance",
        dancePhase: 0.78 + 0.18 * Math.sin(t * 6.0),
        headTilt: p >= 0.52 ? 0.06 * Math.sin(t * 7) : 0,
        walkPhase: 0,
      };

      // Excited Vault 68 men bobbing & nodding behind them!
      rigs.crowdMen68.forEach((rig, idx) => {
        const cm = composeCharMotion(idlePersonality(t, "confident", idx + 40), beatNod(t - idx * 0.35, 0.6));
        crowdMenNodes.push({
          rig,
          pos: [-22.65 + idx * 0.34, 0, -54.15 - (idx % 2) * 0.52],
          yaw: 0.08 * (idx - 2),
          opts: { ...cm, view: "front", expr: "happy_relief", armPose: idx === 2 ? "wave" : "idle", wavePhase: t * 4, walkPhase: 0 },
        });
      });
      break;
    }

    case "s40": {
      // Intimate whisper push-in: Hero lays hand on buddy's shoulder AND leans closely into his ear visibly whispering (animated talking mouth!)
      const leanP = smoothstep((p - 0.16) / 0.34);
      const whispering = leanP > 0.35;
      const whisperMouth = 0.08 + 0.85 * Math.pow(Math.abs(Math.sin(t * 14.5)), 1.3);
      heroVis = true;
      heroPos = [lerp(-22.34, -22.04, leanP), 0, -52.30];
      heroYaw = lerp(0.18, 0.58, leanP);
      heroOpts = {
        view: "front",
        expr: whispering ? "talking" : "happy_relief",
        armPose: "pat_shoulder",
        headTilt: lerp(0.0, 0.16, leanP),
        mouthOpen: whispering ? whisperMouth : 0,
        walkPhase: 0,
      };

      buddy68Vis = true;
      buddy68Pos = [-21.62, 0, -52.35];
      buddy68Yaw = -0.20;
      buddy68Opts = {
        view: "front",
        expr: p > 0.72 ? "suspicious" : "happy_relief",
        armPose: "idle",
        headTilt: lerp(0.0, -0.08, leanP),
        walkPhase: 0,
      };

      rigs.crowdMen68.forEach((rig, idx) => {
        const cm = idlePersonality(t, "calm", idx + 50);
        crowdMenNodes.push({
          rig,
          pos: [-22.65 + idx * 0.34, 0, -54.15 - (idx % 2) * 0.52],
          yaw: 0,
          opts: { ...cm, view: "front", expr: "amazed_smile", armPose: "idle", walkPhase: 0 },
        });
      });
      break;
    }

    case "s41": {
      // Tight close-up push-in on hero's sly knowing smirk while Vault 68 men actively stream past right behind him!
      heroVis = true;
      heroPos = [-22.34, 0, -52.35];
      heroYaw = 0.08;
      const m = composeCharMotion(idlePersonality(t, "confident", 41), beatNod(t - (B14.s41 + 0.42), 0.72));
      heroOpts = {
        ...m,
        view: "front",
        expr: "warm_smirk",
        armPose: "pat_shoulder",
        walkPhase: 0,
      };

      rigs.crowdMen68.forEach((rig, idx) => {
        const mw = walkAlong(
          [-22.15 + idx * 0.30, 0, -54.55 - (idx % 2) * 0.48],
          [-22.15 + idx * 0.30, 0, -53.45 - (idx % 2) * 0.48],
          p,
          0
        );
        crowdMenNodes.push({
          rig,
          pos: mw.pos,
          yaw: mw.yaw,
          opts: { expr: "happy_relief", armPose: "idle", walkPhase: mw.walkPhase + idx * 0.25 },
        });
      });
      break;
    }

    case "s42": {
      // FINAL VIRAL COMMENT-HOOK PUNCHLINE: Hero holds calm sly smirk while buddy snaps into HUGE trembling sweaty HORROR!
      heroVis = true;
      heroPos = [-22.36, 0, -52.35];
      heroYaw = 0.16;
      heroOpts = {
        view: "front",
        expr: "warm_smirk",
        armPose: "pat_shoulder",
        walkPhase: 0,
      };

      buddy68Vis = true;
      buddy68Pos = [-21.62, 0, -52.35];
      buddy68Yaw = -0.18;
      buddySweat = true;
      buddy68Opts = {
        view: "front",
        expr: "shock",
        armPose: "idle",
        sweat: true,
        headTilt: -0.08 + 0.028 * Math.sin(t * 22),
        walkPhase: 0,
      };

      rigs.crowdMen68.forEach((rig, idx) => {
        const cm = idlePersonality(t, "calm", idx + 60);
        crowdMenNodes.push({
          rig,
          pos: [-22.65 + idx * 0.34, 0, -54.15 - (idx % 2) * 0.52],
          yaw: 0,
          opts: { ...cm, view: "front", expr: "amazed_smile", armPose: "idle", walkPhase: 0 },
        });
      });
      break;
    }
  }

  // Update every active FullChar3DRig synchronously before render
  if (heroVis) rigs.hero.update(heroOpts, camP, heroPos, heroYaw);
  if (anjaVis) rigs.anja.update(anjaOpts, camP, anjaPos, anjaYaw);
  if (veraVis) rigs.vera.update(veraOpts, camP, veraPos, veraYaw);
  if (katjaVis) rigs.katja.update(katjaOpts, camP, katjaPos, katjaYaw);
  if (lenaVis) rigs.lena.update(lenaOpts, camP, lenaPos, lenaYaw);
  if (ninaVis) rigs.nina.update(ninaOpts, camP, ninaPos, ninaYaw);
  if (olgaVis) rigs.olga.update(olgaOpts, camP, olgaPos, olgaYaw);
  if (chef1Vis) rigs.chef1.update(chef1Opts, camP, chef1Pos, chef1Yaw);
  if (chef2Vis) rigs.chef2.update(chef2Opts, camP, chef2Pos, chef2Yaw);
  if (doctorVis) rigs.doctor.update(doctorOpts, camP, doctorPos, doctorYaw);
  if (woman68Vis) rigs.woman68.update(woman68Opts, camP, woman68Pos, woman68Yaw);
  if (buddy68Vis) rigs.buddy68.update(buddy68Opts, camP, buddy68Pos, buddy68Yaw);
  crowdWomenNodes.forEach((n) => n.rig.update(n.opts, camP, n.pos, n.yaw));
  crowdMenNodes.forEach((n) => n.rig.update(n.opts, camP, n.pos, n.yaw));

  // Single GPU-safe directional shadow caster positioned over the active stage!
  const stageCenter: [number, number, number] = isMacroShot(shot)
    ? [0, 18, 0]
    : shot === "s03" || shot === "s04"
    ? [21, 0, 0]
    : shot === "s05" || shot === "s07" || shot === "s09"
    ? [-17, 0, 0]
    : shot === "s10" || shot === "s11"
    ? [0, 0, -22]
    : shot === "s12"
    ? [20, 0, -22]
    : shot === "s13" || shot === "s15" || shot === "s25" || shot === "s27" || shot === "s28"
    ? [-22, 0, -22]
    : shot === "s16" || shot === "s17" || shot === "s18" || shot === "s19" || shot === "s20"
    ? [0, 0, -44]
    : shot === "s21" || shot === "s22" || shot === "s23" || shot === "s24"
    ? [21, 0, -44]
    : shot === "s34" || shot === "s35" || shot === "s37"
    ? [-34, 0, -44]
    : shot === "s29" || shot === "s30" || shot === "s31" || shot === "s33" || shot === "s38" || shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42"
    ? [-22, 0, -52]
    : [0, 0, 0];

  const keyCol =
    shot === "s12"
      ? "#4ec4e8"
      : shot === "s34" || shot === "s35" || shot === "s37"
      ? "#e3d6ff"
      : mood === "cold_shock"
      ? "#d6ecff"
      : "#ffe0a6";
  const keyInt = shot === "s12" ? 0.65 : shot === "s34" || shot === "s35" || shot === "s37" ? 2.35 : isMacroShot(shot) ? 1.25 : 2.15;
  const hemiSky = shot === "s12" ? "#264e6b" : shot === "s34" || shot === "s35" || shot === "s37" ? "#cab8f2" : "#c7b89c";
  const hemiGnd = shot === "s12" ? "#0d1a24" : shot === "s34" || shot === "s35" || shot === "s37" ? "#7a6696" : "#9c733d";
  const hemiInt = shot === "s12" ? 0.42 : shot === "s34" || shot === "s35" || shot === "s37" ? 1.25 : 0.95;

  const showSundayCloud = shot === "s21" && p >= 0.20 && p <= 0.78;

  return (
    <>
      {/* GPU-Safe Klaus 3-Point Lighting: ONE shadow-casting directionalLight + hemisphereLight + non-shadow bounce pointLights */}
      <hemisphereLight args={[hemiSky, hemiGnd, hemiInt]} />
      <directionalLight
        position={[stageCenter[0] + 3.2, stageCenter[1] + 5.8, stageCenter[2] + 4.4]}
        intensity={keyInt}
        color={keyCol}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-6.5}
        shadow-camera-right={6.5}
        shadow-camera-top={6.5}
        shadow-camera-bottom={-6.5}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
      />
      {/* Local non-shadow fake-GI bounce lights (castShadow ALWAYS OFF!) */}
      <pointLight
        position={[stageCenter[0], stageCenter[1] + 2.8, stageCenter[2] + 0.8]}
        intensity={shot === "s12" ? 0.45 : isMacroShot(shot) ? 0.95 : 2.35}
        distance={12}
        decay={2}
        color={shot === "s12" ? "#38d9f5" : "#ffd694"}
      />
      {shot === "s12" && (
        <>
          <pointLight position={[20.85, 1.38, -22.2]} intensity={3.8} distance={5.8} decay={2} color="#45e6ff" />
          <pointLight position={[19.85, 1.65, -21.2]} intensity={1.8} distance={5.0} decay={2} color="#7ac9e8" />
        </>
      )}
      {shot === "s29" && (
        <pointLight position={[-22.0, 2.75, -41.5]} intensity={3.2} distance={14} decay={2} color="#dceeff" />
      )}
      {/* Extra warm storage fill light so packed colorful ration shelves pop vividly in s03/s04 */}
      {(shot === "s03" || shot === "s04") && (
        <pointLight position={[21.0, 2.4, -1.6]} intensity={2.6} distance={10} decay={2} color="#ffe4ad" />
      )}
      {(shot === "s05" || shot === "s07" || shot === "s09") && (
        <pointLight position={[-17.35, 2.1, -3.9]} intensity={2.8} distance={7} decay={2} color="#fff2d6" />
      )}
      {/* Dormitory Corridor bright overhead fill lights so background hallway & VORRAT door read richly (s10, s11) */}
      {(shot === "s10" || shot === "s11") && (
        <>
          <pointLight position={[0.0, 2.8, -21.0]} intensity={2.6} distance={11} decay={2} color="#eef5ff" />
          <pointLight position={[0.0, 2.7, -25.8]} intensity={3.2} distance={12} decay={2} color="#f5f8ff" />
        </>
      )}
      {/* Kitchen overhead warm fill + Vault 68 plum fill + Airlock climax key fill */}
      {(shot === "s13" || shot === "s15" || shot === "s25") && (
        <pointLight position={[-22.2, 2.7, -21.8]} intensity={3.2} distance={12} decay={2} color="#fff1d4" />
      )}
      {(shot === "s34" || shot === "s35" || shot === "s37") && (
        <>
          <pointLight position={[-33.7, 2.8, -44.6]} intensity={4.6} distance={14} decay={2} color="#f0e6ff" />
          <pointLight position={[-34.2, 2.2, -46.8]} intensity={3.4} distance={11} decay={2} color="#e0d0ff" />
        </>
      )}
      {(shot === "s38" || shot === "s39" || shot === "s40" || shot === "s41" || shot === "s42") && (
        <>
          <pointLight position={[-22.0, 2.2, -55.0]} intensity={3.2} distance={10} decay={2} color="#ffdf9e" />
          <pointLight position={[-22.0, 2.4, -50.8]} intensity={2.4} distance={9} decay={2} color="#ffe8c2" />
        </>
      )}

      {/* Detailed 3D Bunker Environments */}
      <Bunker69World
        t={t}
        atriumBoardTex={atriumBoard.tex}
        supplyBoardTex={supplyBoard.tex}
        arcadeScreenTex={arcadeScreen.tex}
        kitchenBoardTex={kitchenBoard.tex}
        datePlanBoardTex={datePlanBoard.tex}
        geneticsChartTex={geneticsChart.tex}
        phoneScreenTex={phoneScreen.tex}
        sundayBubbleTex={sundayBubble.tex}
        easelRevealP={easelRevealP}
        door68OpenP={door68OpenP}
        conveyorPhase={conveyorPhase}
        macroMode={macroMode}
        macroPressP={macroPressP}
      />

      {/* Active Characters & Attached Props */}
      {heroVis && (
        <group position={heroPos} rotation={[0, heroYaw, 0]}>
          <primitive object={rigs.hero.root} />
          {heroPlate && <HeldMealPlate3D position={[0.0, 0.86, 0.28]} />}
          {heroSweat && <SweatDrop3D position={[0.14, 1.46, 0.14]} scale={0.42} />}
          {heroDizzy && <DizzySpirals3D position={[0, 1.24, 0.18]} t={t} />}
        </group>
      )}
      {/* Floating Sunday ("SO / FREI") Thought Cloud in Shot #21 with bouncy pop-in animation! */}
      {showSundayCloud && (
        <mesh
          position={[20.72, 1.52, -43.55]}
          scale={(() => {
            const popIn = Math.min(1, (p - 0.20) / 0.12);
            const popOut = Math.min(1, (0.78 - p) / 0.10);
            const s = Math.min(popIn, popOut);
            const bounce = s < 1 ? s * (1.12 - 0.12 * s) : 1 + 0.03 * Math.sin(t * 5);
            return [bounce, bounce, 1];
          })()}
          layers={NOINK}
        >
          <planeGeometry args={[0.42, 0.34]} />
          <meshBasicMaterial map={sundayBubble.tex} transparent />
        </mesh>
      )}

      {anjaVis && (
        <group position={anjaPos} rotation={[0, anjaYaw, 0]}>
          <primitive object={rigs.anja.root} />
        </group>
      )}
      {veraVis && (
        <group position={veraPos} rotation={[0, veraYaw, 0]}>
          <primitive object={rigs.vera.root} />
        </group>
      )}
      {katjaVis && (
        <group position={katjaPos} rotation={[0, katjaYaw, 0]}>
          <primitive object={rigs.katja.root} />
        </group>
      )}
      {lenaVis && (
        <group position={lenaPos} rotation={[0, lenaYaw, 0]}>
          <primitive object={rigs.lena.root} />
        </group>
      )}
      {ninaVis && (
        <group position={ninaPos} rotation={[0, ninaYaw, 0]}>
          <primitive object={rigs.nina.root} />
        </group>
      )}
      {olgaVis && (
        <group position={olgaPos} rotation={[0, olgaYaw, 0]}>
          <primitive object={rigs.olga.root} />
        </group>
      )}
      {chef1Vis && (
        <group position={chef1Pos} rotation={[0, chef1Yaw, 0]}>
          <primitive object={rigs.chef1.root} />
          <ChefToque3D position={[0, 1.38, 0]} />
        </group>
      )}
      {chef2Vis && (
        <group position={chef2Pos} rotation={[0, chef2Yaw, 0]}>
          <primitive object={rigs.chef2.root} />
          <ChefToque3D position={[0, 1.38, 0]} />
        </group>
      )}
      {doctorVis && (
        <group position={doctorPos} rotation={[0, doctorYaw, 0]}>
          <primitive object={rigs.doctor.root} />
        </group>
      )}
      {woman68Vis && (
        <group position={woman68Pos} rotation={[0, woman68Yaw, 0]}>
          <primitive object={rigs.woman68.root} />
        </group>
      )}
      {buddy68Vis && (
        <group position={buddy68Pos} rotation={[0, buddy68Yaw, 0]}>
          <primitive object={rigs.buddy68.root} />
          {buddySweat && <SweatDrop3D position={[0.14, 1.46, 0.14]} scale={0.44} />}
        </group>
      )}

      {crowdWomenNodes.map((n, i) => (
        <group key={`cw-${i}`} position={n.pos} rotation={[0, n.yaw, 0]}>
          <primitive object={n.rig.root} />
        </group>
      ))}
      {crowdMenNodes.map((n, i) => (
        <group key={`cm-${i}`} position={n.pos} rotation={[0, n.yaw, 0]}>
          <primitive object={n.rig.root} />
        </group>
      ))}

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

export const Ep14Bunker69: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot14(t);

  // Switch captions to top only for low-prop/floor macro shots (phones in s06/s08 sit cleanly ABOVE bottom captions!)
  const subTop =
    shot === "s27";

  return (
    <AbsoluteFill style={{ backgroundColor: "#14110c" }}>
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
        <Ep14Scene t={t} frame={frame} />
      </ThreeCanvas>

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

      <Audio src={staticFile("audio/ep14-bunker-69.wav")} />
    </AbsoluteFill>
  );
};
