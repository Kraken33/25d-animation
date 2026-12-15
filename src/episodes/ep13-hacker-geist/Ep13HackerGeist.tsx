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
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep13-hacker-geist/voice/words.json";
import {
  FBI_AGENT_LEAD_CFG,
  FBI_AGENT_PARTNER_CFG,
  FBI_DIRECTOR_CFG,
  LUKAS_CFG,
  NORA_CFG,
} from "./cast";
import {
  activeShot13,
  B13,
  drawBonusPhoneTex,
  drawClue47FolderTex,
  drawCorkBoardTex,
  drawCyberHackScreen,
  drawDealPaperTex,
  drawElectronicLockTex,
  drawFbiBadgeTex,
  drawFbiInboxTex,
  drawFbiTraceTex,
  drawFortyCitiesListTex,
  drawFortyEnvelopesTex,
  drawGhostBillboardTex,
  drawGhostChatPhoneTex,
  drawGhostMockLaptopTex,
  drawGhostOverlayTex,
  drawPizzaSiteTex,
  drawSecretEnvelopeTex,
  drawSeoulCardTex,
  drawSeoulEmailTex,
  drawWantedTableCards,
  drawWorldMapTex,
  makeScreenTex,
  shotProgress13,
  type ShotKey13,
} from "./screens";
import { BlueFolder3D, Envelope3D, HackerWorld, HeldFbiBadge3D, PizzaSlice3D, SweatDrop3D } from "./HackerWorld";

export const EP13_FRAMES = B13.total_frames;
const WORDS = wordsData as WordTiming[];

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.max(0, Math.min(1, p));
const smoothstep = (p: number) => {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
};

// Locked tripod pass-through (zero constant idle handheld shake — only intentional pans/dollies move!)
function withHandheld(pose: CamPose, _t: number, _amp = 0, _freqScale = 1.3): CamPose {
  return pose;
}

/**
 * Exact 3D camera pose for every shot of ep13-hacker-geist matched 1:1 to TWEeVM-y1jE!
 * (Act 1 Shots #01–#17 fully choreographed first; Acts 2–5 added cleanly act-by-act.)
 */
function getCamPose13(shot: ShotKey13, p: number, t: number): CamPose {
  const sp = smoothstep(p);
  switch (shot) {
    // ================= ACT 1 — DER DEAL & DIE PIZZA-PANNE (#01–#17) =================
    case "s01":
      // Elevated 3/4 over-the-shoulder looking DOWN past foreground FBI agent (large left)
      // across strong trapezoid interrogation table toward Lukas + red "?" file + hanging lamp top-left!
      return withHandheld(
        {
          pos: [lerp(-0.42, -0.34, sp), lerp(1.94, 1.84, sp), lerp(1.62, 1.44, sp)],
          look: [0.06, 1.08, -0.58],
          fov: 50,
        },
        t,
        0.008
      );
    case "s02": {
      // REAL 3D OBLIQUE TOP-DOWN (~56° pitch!) across horizontal table:
      // Starts on LEFT card ("10 JAHRE GEFÄNGNIS") -> smoothly pans right to "GEIST · GESUCHT"
      // with authentic trapezoid perspective taper & warm table margins on both sides!
      const panP = smoothstep((p - 0.28) / 0.40);
      const xPan = lerp(-1.02, 1.02, panP);
      return {
        pos: [xPan, lerp(19.05, 18.88, sp), lerp(2.05, 1.90, sp)],
        look: [xPan, 16.0, -0.10],
        fov: 45,
      };
    }
    case "s03":
      // Tight portrait close-up Lukas (slight low-angle upward tilt matching ORIG #03!)
      return withHandheld(
        {
          pos: [0.08, 1.38, lerp(0.74, 0.62, sp)],
          look: [0.08, 1.42, -0.82],
          fov: 38,
        },
        t,
        0.006
      );
    case "s04":
      // Strong 3/4 oblique low-mid angle from left looking up-right past dark foreground head
      // toward the angled towering "GEIST · im Netz" cyber billboard (matching ORIG #04!)
      return withHandheld(
        {
          pos: [lerp(-22.58, -22.42, sp), 1.32, lerp(2.26, 1.98, sp)],
          look: [-21.84, 1.54, -0.78],
          fov: 46,
        },
        t,
        0.007
      );
    case "s05":
      // Subtle 3D oblique terminal push-in (left-angled perspective matching ORIG #05!)
      return {
        pos: [lerp(-0.14, -0.06, sp), 15.96, lerp(2.96, 2.74, sp)],
        look: [0.0, 16.0, 0],
        fov: 44,
      };
    case "s06":
      // Subtle 3D oblique terminal push-in (right-angled perspective matching ORIG #06!)
      return {
        pos: [lerp(0.12, 0.05, sp), 16.04, lerp(2.92, 2.72, sp)],
        look: [0.0, 16.0, 0],
        fov: 44,
      };
    case "s07":
      // Subtle 3D low-angle terminal push-in (matching ORIG #07!)
      return {
        pos: [0.0, lerp(15.88, 15.96, sp), lerp(2.92, 2.70, sp)],
        look: [0.0, 16.02, 0],
        fov: 44,
      };
    case "s08":
      // Tight slight low-angle close-up Lukas grinning smugly at his night desk
      return withHandheld(
        {
          pos: [22.62, 1.34, lerp(0.58, 0.48, sp)],
          look: [22.62, 1.42, -0.92],
          fov: 38,
        },
        t,
        0.006
      );
    case "s09":
      // Elevated 3/4 DIAGONAL shot from front-left looking down-right across the wooden desk
      // so the desk slopes diagonally, starry window wraps behind, and warm orange desk lamp sits right!
      return withHandheld(
        {
          pos: [lerp(21.38, 21.52, sp), lerp(1.78, 1.72, sp), lerp(1.78, 1.62, sp)],
          look: [22.68, 1.16, -0.68],
          fov: 48,
        },
        t,
        0.008
      );
    case "s10":
      // Subtle 3D monitor perspective tilt + slow zoom on PIZZA-EXPRESS!
      return {
        pos: [lerp(-0.08, 0.02, sp), 16.06, lerp(2.68, 2.54, sp)],
        look: [0, 16.0, 0],
        fov: 42,
      };
    case "s11":
      // Slight 3/4 right-to-left close-up Lukas munching pizza slice (starry city left, open pizza box foreground right!)
      return withHandheld(
        {
          pos: [22.92, 1.46, lerp(0.84, 0.72, sp)],
          look: [22.54, 1.30, -0.88],
          fov: 42,
        },
        t,
        0.007
      );
    case "s12":
      // Subtle 3D screen perspective push-in on FBI · BESTELLSUCHE map trace
      return {
        pos: [0.05, 16.06, lerp(2.68, 2.48, sp)],
        look: [0, 15.98, 0],
        fov: 42,
      };
    case "s13":
      // Strong 3/4 DIAGONAL hallway corridor perspective looking down-right toward brown apartment door
      // with Lead FBI agent in 3/4 back-profile reaching to knock (matching ORIG #13!)
      return withHandheld(
        {
          pos: [19.42, 1.56, 1.62],
          look: [20.38, 1.24, -0.35],
          fov: 48,
        },
        t,
        0.006
      );
    case "s14":
      // High 3/4 OVER-THE-SHOULDER from inside open left doorway looking diagonally down-right into apartment:
      // Foreground dark FBI agent shoulder/back fills left foreground, Lukas frozen behind desk with pizza slice, lamp glows right!
      return withHandheld(
        {
          pos: [lerp(20.42, 20.56, sp), lerp(1.74, 1.68, sp), lerp(1.56, 1.40, sp)],
          look: [22.46, 1.18, -0.68],
          fov: 50,
        },
        t,
        0.010
      );
    case "s15":
      // REVERSE LOW-ANGLE POV from Lukas's side looking UP-LEFT at both stern FBI agents in the dark doorway
      // (Lead Agent imposing right, Partner clearly visible behind-left, dark door frame edge right!)
      return withHandheld(
        {
          pos: [22.02, 1.22, -0.44],
          look: [20.64, 1.46, 0.02],
          fov: 44,
        },
        t,
        0.007
      );
    case "s16":
      // REAL 3D PERSPECTIVE ON HORIZONTAL TABLE (~52° pitch looking down across cream contract!)
      // Strong trapezoid taper + dark room visible along top edge (0–18%) just like ORIG #16!
      return {
        pos: [0.0, lerp(17.92, 17.80, sp), lerp(1.66, 1.54, sp)],
        look: [0.0, 16.0, -0.18],
        fov: 44,
      };
    case "s17":
      // REAL 3D PERSPECTIVE ON HORIZONTAL TABLE (~62° pitch looking down at FBI badge!)
      // Beige table fills upper 72% + dark navy floor drop-off at bottom (72–100%) just like ORIG #17!
      return {
        pos: [0.0, lerp(17.78, 17.68, sp), lerp(1.02, 0.96, sp)],
        look: [0.0, 16.0, 0.16],
        fov: 44,
      };

    // ================= ACT 2 — AGENTIN NORA & DAS KATZ-UND-MAUS-SPIEL (#18–#30) =================
    case "s18":
      // Elevated 3/4 diagonal from front-left across Lukas's beige FBI desk (FBI wall logo visible right!)
      return withHandheld(
        {
          pos: [lerp(-46.82, -46.68, sp), lerp(1.74, 1.68, sp), lerp(1.88, 1.72, sp)],
          look: [-45.82, 1.24, -0.58],
          fov: 48,
        },
        t,
        0.008
      );
    case "s19":
      // Tight portrait close-up Agentin Nora against bright pale office wall (blue folder & FBI badge clearly visible!)
      return withHandheld(
        {
          pos: [lerp(-44.52, -44.40, sp), 1.38, 0.0],
          look: [-42.95, 1.32, 0.0],
          fov: 41,
        },
        t,
        0.006
      );
    case "s20":
      // 3/4 diagonal archive corridor looking along stacked GEIST 2018–2024 boxes with Nora clearly framed right!
      return withHandheld(
        {
          pos: [lerp(-73.12, -72.88, sp), 1.54, lerp(1.78, 1.62, sp)],
          look: [-71.48, 1.38, -0.95],
          fov: 48,
        },
        t,
        0.008
      );
    case "s21":
      // Medium slight low-angle push-in on Nora's cork investigation board (pale wall + full board visible!)
      return withHandheld(
        {
          pos: [-67.60, 1.54, lerp(2.18, 1.62, sp)],
          look: [-67.60, 1.60, -1.0],
          fov: 46,
        },
        t,
        0.006
      );
    case "s22":
      // ACTION dramatic dolly zoom-in directly onto center dark silhouette + glowing red "?"
      return withHandheld(
        {
          pos: [-67.60, lerp(1.60, 1.62, sp), lerp(1.38, 0.42, sp)],
          look: [-67.60, 1.58, -1.0],
          fov: lerp(42, 26, sp),
        },
        t,
        0.005
      );
    case "s23":
      // Slight low-angle 3/4 medium-close Lukas flashing his FBI badge smugly (FBI crest wall right!)
      return withHandheld(
        {
          pos: [lerp(-46.18, -46.10, sp), 1.34, lerp(0.96, 0.84, sp)],
          look: [-45.88, 1.38, -0.58],
          fov: 42,
        },
        t,
        0.007
      );
    case "s24": {
      // Angled 3/4 cyber war-room world map pan: sweeps onto North America as KANADA card pops!
      const panX = lerp(-94.45, -95.08, smoothstep(p));
      return withHandheld(
        {
          pos: [panX + 0.32, 1.66, lerp(0.32, 0.14, sp)],
          look: [panX, 1.68, -2.4],
          fov: 46,
        },
        t,
        0.006
      );
    }
    case "s25":
      // Wide rear OTS behind two silhouetted FBI agents looking UP at giant glowing KANADA + KOREA world map!
      return withHandheld(
        {
          pos: [-94.0, 1.44, lerp(2.85, 2.68, sp)],
          look: [-94.0, 1.68, -2.4],
          fov: 54,
        },
        t,
        0.007
      );
    case "s26":
      // Slight elevated close-up Lukas laughing wickedly at night desk over glowing phone
      return withHandheld(
        {
          pos: [22.62, 1.54, lerp(0.68, 0.56, sp)],
          look: [22.62, 1.36, -0.92],
          fov: 39,
        },
        t,
        0.007
      );
    case "s27":
      // 3D perspective angle of glowing laptop monitor on night desk (starry city skyline framed cleanly around bezel!)
      return withHandheld(
        {
          pos: [lerp(22.40, 22.52, sp), 1.52, lerp(1.78, 1.62, sp)],
          look: [22.55, 1.36, -0.48],
          fov: 46,
        },
        t,
        0.006
      );
    case "s28":
      // Medium 3/4 office two-shot: both Lukas (left) & bald glasses FBI Director (right) cleanly framed!
      return withHandheld(
        {
          pos: [lerp(-45.55, -45.48, sp), 1.52, lerp(2.14, 1.98, sp)],
          look: [-45.58, 1.32, -0.52],
          fov: 47,
        },
        t,
        0.007
      );
    case "s29":
      // REAL 3D HORIZONTAL TABLETOP (~58° pitch!) smartphone on beige desk with clean desk margins all around!
      return {
        pos: [0.0, lerp(18.38, 18.22, sp), lerp(1.48, 1.36, sp)],
        look: [0.0, 16.0, 0.04],
        fov: 44,
      };
    case "s30":
      // Tight portrait close-up Lukas smiling smugly in FBI office
      return withHandheld(
        {
          pos: [-46.02, 1.42, lerp(0.66, 0.56, sp)],
          look: [-46.02, 1.40, -0.68],
          fov: 38,
        },
        t,
        0.005
      );

    // ================= ACT 3 — DER VERSPRECHER: „INTUITION“ (#31–#40) =================
    case "s31":
      // Medium 3/4 office two-shot with gentle pan-left: Lukas seated left, Nora approaches right with blue folder!
      return withHandheld(
        {
          pos: [lerp(-45.55, -45.78, sp), 1.50, lerp(2.05, 1.92, sp)],
          look: [lerp(-45.58, -45.66, sp), 1.28, -0.52],
          fov: 46,
        },
        t,
        0.007
      );
    case "s32":
      // REAL 3D HORIZONTAL TABLETOP (~58° pitch!) open blue folder "BEWEIS NR. 47 · KANADA"
      // with dark top band (0–18%) + dark floor drop-off bottom matching ORIG #32!
      return {
        pos: [0.0, lerp(18.22, 18.04, sp), lerp(1.52, 1.36, sp)],
        look: [0.0, 16.0, -0.02],
        fov: 45,
      };
    case "s33":
      // Tight close-up Lukas: casual smirk -> sudden cold realization ("Das ist eine Fälschung.")!
      // Face framed higher so bottom subtitle sits cleanly on collar/badge below chin!
      return withHandheld(
        {
          pos: [-46.02, 1.38, lerp(0.76, 0.64, sp)],
          look: [-46.02, 1.30, -0.68],
          fov: 39,
        },
        t,
        0.005
      );
    case "s34":
      // Tight close-up Nora slowly raising her narrowed eyes (head framed higher above subtitle!)
      return withHandheld(
        {
          pos: [lerp(-44.36, -44.20, sp), 1.38, lerp(0.06, -0.02, sp)],
          look: [-42.95, 1.32, 0.0],
          fov: 39,
        },
        t,
        0.004
      );
    case "s35":
      // Extreme tight close-up Nora — "Woher weißt du das?" (intense piercing stare, subtitle on blazer!)
      return withHandheld(
        {
          pos: [lerp(-44.14, -44.04, sp), 1.36, 0.0],
          look: [-42.95, 1.33, 0.0],
          fov: 37,
        },
        t,
        0.003
      );
    case "s36":
      // Tight close-up Lukas frozen dead still in total shock (head framed higher above subtitle!)
      return {
        pos: [-46.02, 1.38, lerp(0.68, 0.64, sp)],
        look: [-46.02, 1.30, -0.68],
        fov: 39,
      };
    case "s37":
      // Tight close-up Lukas sweating nervously — "Intuition."
      return withHandheld(
        {
          pos: [-46.02, 1.38, 0.68],
          look: [-46.02, 1.30, -0.68],
          fov: 39,
        },
        t,
        0.004
      );
    case "s38":
      // Slightly wider unblinking silent stare from Nora (camera cleanly in front of glass partition at -44.35!)
      return {
        pos: [-44.26, 1.36, 0.0],
        look: [-42.95, 1.26, 0.0],
        fov: 45,
      };
    case "s39":
      // REAL 3D HORIZONTAL TABLETOP (~58° pitch!) blue folder slams smoothly 180° shut over BEWEIS NR. 47!
      return {
        pos: [0.0, lerp(18.18, 18.24, sp), lerp(1.48, 1.52, sp)],
        look: [0.0, 16.0, -0.02],
        fov: 45,
      };
    case "s40":
      // Wide 3/4 diagonal FBI office with bright glass partition corridor right:
      // BOTH Lukas seated relieved LEFT behind desk AND Nora walking away past glass partition RIGHT!
      return withHandheld(
        {
          pos: [lerp(-45.55, -45.48, sp), 1.52, lerp(2.74, 2.58, sp)],
          look: [-45.45, 1.24, -0.68],
          fov: 50,
        },
        t,
        0.007
      );

    // ================= ACT 4 — DER GEHEIME UMSCHLAG & DIE FALLE (#41–#47) =================
    case "s41":
      // Medium 3/4 office two-shot: Lukas seated left, Nora standing right handing sealed manila envelope!
      return withHandheld(
        {
          pos: [lerp(-45.52, -45.64, sp), 1.50, lerp(2.06, 1.94, sp)],
          look: [-45.60, 1.28, -0.52],
          fov: 46,
        },
        t,
        0.006
      );
    case "s42":
      // REAL 3D HORIZONTAL TABLETOP (~58° pitch!) manila GEHEIM envelope slides cleanly down-center onto desk!
      return {
        pos: [0.0, lerp(18.02, 17.88, sp), lerp(1.26, 1.18, sp)],
        look: [0.0, 16.0, 0.08],
        fov: 44,
      };
    case "s43":
      // Tight close-up Nora (cleanly in front of glass at -44.22!) giving calm, inscrutable smile!
      return withHandheld(
        {
          pos: [lerp(-44.22, -44.14, sp), 1.38, 0.0],
          look: [-42.95, 1.32, 0.0],
          fov: 40,
        },
        t,
        0.005
      );
    case "s44":
      // Medium 3/4 office two-shot: Lukas listening intently left, Nora speaking right ("Die Adresse niemandem verraten.")
      return withHandheld(
        {
          pos: [lerp(-45.64, -45.54, sp), 1.48, lerp(2.00, 1.90, sp)],
          look: [-45.62, 1.30, -0.52],
          fov: 46,
        },
        t,
        0.006
      );
    case "s45":
      // REAL 3D HORIZONTAL TABLETOP (~58° pitch!) white "ORT DES ZUGRIFFS: SEOUL" card slides out of envelope!
      return {
        pos: [0.0, lerp(17.98, 17.82, sp), lerp(1.24, 1.12, sp)],
        look: [0.04, 16.0, 0.04],
        fov: 44,
      };
    case "s46":
      // 3/4 night apartment medium-close: Lukas at starry night desk with glowing phone, cocky smirk!
      return withHandheld(
        {
          pos: [lerp(22.25, 22.38, sp), 1.50, lerp(1.12, 0.96, sp)],
          look: [22.60, 1.34, -0.88],
          fov: 43,
        },
        t,
        0.006
      );
    case "s47":
      // REAL 3D HORIZONTAL TABLETOP (~56° pitch!) smartphone dark chat UI typing & sending Seoul taunt!
      return {
        pos: [0.0, lerp(18.18, 17.98, sp), lerp(1.38, 1.24, sp)],
        look: [0.0, 16.0, 0.02],
        fov: 43,
      };

    // ================= ACT 5 — VIERZIG UMSCHLÄGE & DAS FINALE (#48–#62) =================
    case "s48":
      // Medium-wide office shot cleanly in front of glass partition (-44.35): Nora standing sternly inside her office!
      return withHandheld(
        {
          pos: [lerp(-44.26, -44.18, sp), 1.40, 0.24],
          look: [-42.95, 1.30, 0.0],
          fov: 46,
        },
        t,
        0.006
      );
    case "s49":
      // Tight close-up Lukas entering Nora's office uneasily (wavy nervous mouth)
      return withHandheld(
        {
          pos: [-46.02, 1.38, lerp(0.72, 0.64, sp)],
          look: [-46.02, 1.30, -0.68],
          fov: 39,
        },
        t,
        0.005
      );
    case "s50": {
      // REAL 3D HORIZONTAL CONFERENCE DESK (~64° pitch!) sweeping smoothly across 40 numbered envelopes!
      const panX = lerp(-0.85, 0.85, sp);
      return {
        pos: [panX, 18.15, 1.05],
        look: [panX, 16.0, -0.04],
        fov: 44,
      };
    }
    case "s51":
      // Dark cyber digital scrolling list "ZUGRIFF · 40 ADRESSEN"
      return {
        pos: [0.0, 16.0, lerp(2.74, 2.58, sp)],
        look: [0.0, 16.0, 0.0],
        fov: 43,
      };
    case "s52":
      // Tight close-up Nora serene triumphant smile (cleanly in front of glass at -44.20!) — "Alle waren erfunden."
      return withHandheld(
        {
          pos: [lerp(-44.22, -44.12, sp), 1.38, 0.0],
          look: [-42.95, 1.32, 0.0],
          fov: 39,
        },
        t,
        0.004
      );
    case "s53":
      // Crisp 3D angled laptop screen framed cleanly inside grey office backdrop (zero text clipping!)
      return {
        pos: [-0.04, 16.06, lerp(3.26, 3.12, sp)],
        look: [0.0, 16.0, 0.0],
        fov: 43,
      };
    case "s54":
      // Crisp 3D angled laptop screen: opened Ghost Seoul message cleanly framed!
      return {
        pos: [0.04, 16.06, lerp(3.18, 3.04, sp)],
        look: [0.0, 16.0, 0.0],
        fov: 43,
      };
    case "s55":
      // HIGH-ANGLE REAL 3D WOODEN DESK (~50° pitch!): open silver laptop with Seoul message TOP +
      // GEHEIM envelope & "ORT DES ZUGRIFFS: SEOUL" card BOTTOM — devastating smoking-gun push-in!
      return {
        pos: [0.0, lerp(17.95, 17.78, sp), lerp(1.62, 1.44, sp)],
        look: [0.0, 16.04, -0.14],
        fov: 45,
      };
    case "s56":
      // Tight close-up Lukas: stunned shock -> panicked eye-dart sideways toward door + sweat drop!
      return withHandheld(
        {
          pos: [-46.02, 1.38, lerp(0.68, 0.58, sp)],
          look: [-46.02, 1.30, -0.68],
          fov: 38,
        },
        t,
        0.005
      );
    case "s57":
      // Medium 3/4 diagonal shot of closed brown FBI office door + glowing electronic lock panel on right
      return withHandheld(
        {
          pos: [lerp(-118.42, -118.18, sp), 1.36, lerp(1.88, 1.56, sp)],
          look: [-117.85, 1.24, -0.88],
          fov: 46,
        },
        t,
        0.005
      );
    case "s58": {
      // Tight macro of electronic lock panel on brown door: green OFFEN snaps to vivid red GESPERRT!
      // Pulled slightly back so bottom subtitle sits cleanly below lock bezel on brown wood!
      const lockJolt = p > 0.24 && p < 0.42 ? Math.sin(t * 95) * 0.010 * (1 - (p - 0.24) / 0.18) : 0;
      return {
        pos: [-117.55 + lockJolt, 1.30 + lockJolt * 0.6, lerp(-0.12, -0.18, sp)],
        look: [-117.56, 1.28, -0.84],
        fov: 43,
      };
    }
    case "s59":
      // Wide 3/4 OTS past Lukas's dark shoulder (left) showing BOTH the 180°-flipping cork board AND Nora (right)!
      return withHandheld(
        {
          pos: [lerp(-68.62, -68.52, sp), 1.48, lerp(2.68, 2.52, sp)],
          look: [-67.08, 1.42, -0.95],
          fov: 52,
        },
        t,
        0.007
      );
    case "s60":
      // Dramatic ACTION dolly zoom-in straight onto LUKAS'S PHOTO + bold red "GEFUNDEN" on cork board!
      return withHandheld(
        {
          pos: [-67.60, lerp(1.58, 1.60, sp), lerp(1.36, 0.36, sp)],
          look: [-67.60, 1.56, -1.0],
          fov: lerp(42, 24, sp),
        },
        t,
        0.005
      );
    case "s61":
      // Tight close-up Nora beaming warmly with triumphant closed-arc-eye grin (^ ^) cleanly in front of glass!
      return withHandheld(
        {
          pos: [lerp(-44.18, -44.10, sp), 1.38, 0.0],
          look: [-42.95, 1.32, 0.0],
          fov: 38,
        },
        t,
        0.004
      );
    case "s62":
      // Final wide OTS checkmate shot past frozen Lukas (left): BOTH GEFUNDEN board AND proud smiling Nora (right)!
      return withHandheld(
        {
          pos: [lerp(-68.54, -68.68, sp), 1.48, lerp(2.54, 2.74, sp)],
          look: [-67.06, 1.42, -0.95],
          fov: 52,
        },
        t,
        0.005
      );

    default:
      // Placeholder fallback for Acts 2–5 (implemented act-by-act)
      return {
        pos: [0.08, 1.52, 0.6],
        look: [0.08, 1.48, -0.82],
        fov: 40,
      };
  }
}

const Ep13Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera } = useThree();
  const shot = activeShot13(t);
  const p = shotProgress13(t, shot);
  const camPose = getCamPose13(shot, p, t);

  // Synchronously lock camera pose every frame
  applyCamPose(camera as THREE.PerspectiveCamera, camPose);

  // Per-shot Klaus lighting mood
  const mood: KlausMood = useMemo(() => {
    if (
      shot === "s02" ||
      shot === "s10" ||
      shot === "s16" ||
      shot === "s17" ||
      shot === "s29" ||
      shot === "s42" ||
      shot === "s45" ||
      shot === "s50" ||
      shot === "s55" ||
      shot === "s57" ||
      shot === "s58"
    )
      return "warm_bunker";
    if (
      shot === "s12" ||
      shot === "s19" ||
      shot === "s20" ||
      shot === "s21" ||
      shot === "s22" ||
      shot === "s32" ||
      shot === "s34" ||
      shot === "s38" ||
      shot === "s39" ||
      shot === "s40" ||
      shot === "s43" ||
      shot === "s48" ||
      shot === "s52" ||
      shot === "s53" ||
      shot === "s59" ||
      shot === "s60" ||
      shot === "s61" ||
      shot === "s62"
    )
      return "day_yard";
    if (shot === "s35") return "cold_shock";
    return "night_yard";
  }, [shot]);
  setKlausMood(mood);

  // === FULL 3D CHARACTER RIGS (Ricks-Clips thin stick limbs + face-matched bold body outlines) ===
  const lukasRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(LUKAS_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        hideSeatedLegs: false,
        outlineMode: "outer_hull",
        contactShadow: true,
        torsoTexWidth: 2048,
        cardSupersample: 3,
      }),
    []
  );

  // Lukas wearing his crisp white "FBI" Consultant chest badge from Shot #18 onward!
  const lukasFbiRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(LUKAS_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        hideSeatedLegs: false,
        outlineMode: "outer_hull",
        contactShadow: true,
        chestBadge: "FBI",
        torsoTexWidth: 2048,
        cardSupersample: 3,
      }),
    []
  );

  const agentLeadRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(FBI_AGENT_LEAD_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        outlineMode: "outer_hull",
        contactShadow: true,
        torsoTexWidth: 1024,
        cardSupersample: 3,
      }),
    []
  );

  const agentPartnerRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(FBI_AGENT_PARTNER_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        outlineMode: "outer_hull",
        contactShadow: true,
        torsoTexWidth: 1024,
        cardSupersample: 2,
      }),
    []
  );

  // Keep Nora & Director ready for Acts 2–5 (dispose cleanly on unmount)
  const noraRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(NORA_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        outlineMode: "outer_hull",
        contactShadow: true,
        chestBadge: "FBI",
        torsoTexWidth: 2048,
        cardSupersample: 3,
      }),
    []
  );

  const directorRig: FullChar3DRig = useMemo(
    () =>
      createFullChar3D(FBI_DIRECTOR_CFG, {
        headMode: "2d_card",
        legMode: "3d_mesh",
        outlineMode: "outer_hull",
        contactShadow: true,
        torsoTexWidth: 1024,
        cardSupersample: 2,
      }),
    []
  );

  useEffect(() => {
    return () => {
      lukasRig.dispose();
      lukasFbiRig.dispose();
      agentLeadRig.dispose();
      agentPartnerRig.dispose();
      noraRig.dispose();
      directorRig.dispose();
    };
  }, [lukasRig, lukasFbiRig, agentLeadRig, agentPartnerRig, noraRig, directorRig]);

  // === HIGH-DPI DYNAMIC CANVAS TEXTURES ===
  const ghostBillboardBundle = useMemo(() => makeScreenTex(1024, 1536), []);
  const ghostOverlayBundle = useMemo(() => {
    const b = makeScreenTex(768, 768);
    drawGhostOverlayTex(b);
    return b;
  }, []);
  const wantedCardsBundle = useMemo(() => {
    const b = makeScreenTex(2048, 1360);
    drawWantedTableCards(b);
    return b;
  }, []);
  const macroPortraitBundle = useMemo(() => makeScreenTex(1024, 1536), []);
  const macroBadgeBundle = useMemo(() => {
    const b = makeScreenTex(1200, 760);
    drawFbiBadgeTex(b);
    return b;
  }, []);
  const corkBoardBundle = useMemo(() => makeScreenTex(1600, 1200), []);
  const worldMapBundle = useMemo(() => makeScreenTex(1920, 1080), []);
  const mockLaptopBundle = useMemo(() => makeScreenTex(900, 1180), []);
  const clue47Bundle = useMemo(() => {
    const b = makeScreenTex(1024, 1360);
    drawClue47FolderTex(b);
    return b;
  }, []);
  const secretEnvelopeBundle = useMemo(() => {
    const b = makeScreenTex(1200, 780);
    drawSecretEnvelopeTex(b);
    return b;
  }, []);
  const seoulCardBundle = useMemo(() => {
    const b = makeScreenTex(1024, 640);
    drawSeoulCardTex(b);
    return b;
  }, []);
  const fortyEnvBundle = useMemo(() => {
    const b = makeScreenTex(2048, 1280);
    drawFortyEnvelopesTex(b);
    return b;
  }, []);
  const fbiInboxBundle = useMemo(() => {
    const b = makeScreenTex(1024, 1280);
    drawFbiInboxTex(b);
    return b;
  }, []);
  const seoulEmailBundle = useMemo(() => {
    const b = makeScreenTex(1024, 820);
    drawSeoulEmailTex(b);
    return b;
  }, []);
  const doorLockBundle = useMemo(() => makeScreenTex(512, 840), []);

  useEffect(() => {
    return () => {
      ghostBillboardBundle.tex.dispose();
      ghostOverlayBundle.tex.dispose();
      wantedCardsBundle.tex.dispose();
      macroPortraitBundle.tex.dispose();
      macroBadgeBundle.tex.dispose();
      corkBoardBundle.tex.dispose();
      worldMapBundle.tex.dispose();
      mockLaptopBundle.tex.dispose();
      clue47Bundle.tex.dispose();
      secretEnvelopeBundle.tex.dispose();
      seoulCardBundle.tex.dispose();
      fortyEnvBundle.tex.dispose();
      fbiInboxBundle.tex.dispose();
      seoulEmailBundle.tex.dispose();
      doorLockBundle.tex.dispose();
    };
  }, [
    ghostBillboardBundle,
    ghostOverlayBundle,
    wantedCardsBundle,
    macroPortraitBundle,
    macroBadgeBundle,
    corkBoardBundle,
    worldMapBundle,
    mockLaptopBundle,
    clue47Bundle,
    secretEnvelopeBundle,
    seoulCardBundle,
    fortyEnvBundle,
    fbiInboxBundle,
    seoulEmailBundle,
    doorLockBundle,
  ]);

  // Draw active dynamic canvases synchronously for this frame
  if (shot === "s04") {
    drawGhostBillboardTex(ghostBillboardBundle, t);
  } else if (shot === "s05") {
    drawCyberHackScreen(macroPortraitBundle, "bank", p);
  } else if (shot === "s06") {
    drawCyberHackScreen(macroPortraitBundle, "stock", p);
  } else if (shot === "s07") {
    drawCyberHackScreen(macroPortraitBundle, "gov", p);
  } else if (shot === "s10") {
    drawPizzaSiteTex(macroPortraitBundle, p);
  } else if (shot === "s12") {
    drawFbiTraceTex(macroPortraitBundle, p);
  } else if (shot === "s16") {
    drawDealPaperTex(macroPortraitBundle, p);
  } else if (shot === "s21" || shot === "s22") {
    drawCorkBoardTex(corkBoardBundle, false);
  } else if (shot === "s59" || shot === "s60" || shot === "s62") {
    drawCorkBoardTex(corkBoardBundle, true);
  } else if (shot === "s24") {
    drawWorldMapTex(worldMapBundle, p > 0.45, false, p);
  } else if (shot === "s25") {
    drawWorldMapTex(worldMapBundle, true, true, p);
  } else if (shot === "s27") {
    drawGhostMockLaptopTex(mockLaptopBundle, p);
  } else if (shot === "s29") {
    drawBonusPhoneTex(macroPortraitBundle, p);
  } else if (shot === "s47") {
    drawGhostChatPhoneTex(macroPortraitBundle, p);
  } else if (shot === "s51") {
    drawFortyCitiesListTex(macroPortraitBundle, p);
  } else if (shot === "s57") {
    drawElectronicLockTex(doorLockBundle, false);
  } else if (shot === "s58") {
    drawElectronicLockTex(doorLockBundle, p >= 0.24);
  }

  // === DETERMINE MACRO STAGE CONFIGURATION (local coords inside y=16 group!) ===
  const macroPlane = useMemo(() => {
    if (shot === "s02") {
      // Real horizontal tabletop posters viewed at ~56° pitch -> authentic 3D trapezoid perspective!
      return {
        visible: true,
        tabletop: true,
        w: 4.55,
        h: 3.02,
        pos: [0, 0.004, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        backdropColor: "#0a1224",
        tableColor: "#cbb99a",
        tableSize: [6.8, 4.2] as [number, number],
        tablePos: [0, -0.05, 0] as [number, number, number],
        showDeskShadow: false,
      };
    }
    if (shot === "s05" || shot === "s06" || shot === "s07") {
      return {
        visible: true,
        tabletop: false,
        w: 1.52,
        h: 2.28,
        pos: [0, 0, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        backdropColor: "#05102b",
        showDeskShadow: false,
      };
    }
    if (shot === "s10") {
      return {
        visible: true,
        tabletop: false,
        w: 1.46,
        h: 2.19,
        pos: [0, 0, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        backdropColor: "#08122b",
        showDeskShadow: false,
      };
    }
    if (shot === "s12") {
      return {
        visible: true,
        tabletop: false,
        w: 1.46,
        h: 2.19,
        pos: [0, 0, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        backdropColor: "#13295c",
        showDeskShadow: false,
      };
    }
    if (shot === "s16") {
      // Real horizontal table with top dark room visible beyond top edge (z < -0.95) matching ORIG #16!
      return {
        visible: true,
        tabletop: true,
        w: 1.10,
        h: 1.50,
        pos: [0, 0.006, 0.02] as [number, number, number],
        rot: [0, 0, 0.02] as [number, number, number],
        backdropColor: "#070f22",
        tableColor: "#c5b393",
        tableSize: [4.6, 2.05] as [number, number],
        tablePos: [0, -0.05, 0.08] as [number, number, number],
        showDeskShadow: true,
      };
    }
    if (shot === "s17") {
      // Real horizontal table with dark navy floor drop-off along bottom edge (z > 0.42) & clean side margins matching ORIG #17!
      return {
        visible: true,
        tabletop: true,
        w: 0.72,
        h: 0.45,
        pos: [0, 0.006, 0.04] as [number, number, number],
        rot: [0, 0, 0.015] as [number, number, number],
        backdropColor: "#060e21",
        tableColor: "#c2ae8b",
        tableSize: [4.4, 1.95] as [number, number],
        tablePos: [0, -0.05, -0.55] as [number, number, number],
        showDeskShadow: true,
      };
    }
    if (shot === "s29") {
      // Real horizontal desk tabletop with smartphone lying flat at ~58° downward perspective (matching ORIG #29!)
      return {
        visible: true,
        tabletop: true,
        w: 0.84,
        h: 1.56,
        pos: [0, 0.008, 0.06] as [number, number, number],
        rot: [0, 0, 0.0] as [number, number, number],
        backdropColor: "#081022",
        tableColor: "#bfa985",
        tableSize: [5.4, 3.6] as [number, number],
        tablePos: [0, -0.05, 0] as [number, number, number],
        showDeskShadow: true,
      };
    }
    if (shot === "s32" || shot === "s39") {
      // Real horizontal desk tabletop with open royal-blue folder "BEWEIS NR. 47 · KANADA"
      // + dark top band & bottom floor drop-off + real 3D hinging cover slamming shut in #39!
      const closeP = shot === "s39" ? smoothstep((p - 0.50) / 0.34) : 0;
      return {
        visible: true,
        tabletop: true,
        w: 1.02,
        h: 1.34,
        pos: [0, 0.008, 0.04] as [number, number, number],
        rot: [0, 0, 0.0] as [number, number, number],
        backdropColor: "#08132b",
        tableColor: "#c4b08e",
        tableSize: [4.8, 1.88] as [number, number],
        tablePos: [0, -0.05, 0.02] as [number, number, number],
        showDeskShadow: true,
        folderCloseP: closeP,
      };
    }
    if (shot === "s42") {
      // Real horizontal desk tabletop: GEHEIM manila envelope slides smoothly down-center onto desk!
      const slideP = smoothstep(Math.min(1, p * 1.45));
      return {
        visible: true,
        tabletop: true,
        w: 1.02,
        h: 0.66,
        pos: [lerp(-0.35, 0.04, slideP), 0.008, lerp(-0.48, 0.02, slideP)] as [number, number, number],
        rot: [0, 0, lerp(0.14, 0.04, slideP)] as [number, number, number],
        backdropColor: "#071124",
        tableColor: "#c5b089",
        tableSize: [4.8, 2.20] as [number, number],
        tablePos: [0, -0.05, -0.42] as [number, number, number],
        showDeskShadow: true,
      };
    }
    if (shot === "s45") {
      // Real horizontal desk tabletop: white "ORT DES ZUGRIFFS: SEOUL" card slides cleanly out of left envelope!
      const pullP = smoothstep(Math.min(1, p * 1.55));
      return {
        visible: true,
        tabletop: true,
        w: 0.96,
        h: 0.64,
        pos: [-0.94, 0.008, 0.0] as [number, number, number],
        rot: [0, 0, 0.14] as [number, number, number],
        backdropColor: "#071124",
        tableColor: "#c4af88",
        tableSize: [5.0, 2.30] as [number, number],
        tablePos: [0, -0.05, -0.45] as [number, number, number],
        showDeskShadow: true,
        secondaryCard: {
          tex: seoulCardBundle.tex,
          w: 0.88,
          h: 0.56,
          pos: [lerp(-0.68, 0.08, pullP), 0.015, lerp(-0.04, 0.04, pullP)] as [number, number, number],
          rotZ: lerp(0.14, 0.10, pullP),
        },
      };
    }
    if (shot === "s47") {
      // Real horizontal dark wooden night desk: Ghost smartphone typing & sending Seoul taunt!
      return {
        visible: true,
        tabletop: true,
        w: 0.88,
        h: 1.62,
        pos: [0, 0.008, 0.02] as [number, number, number],
        rot: [0, 0, 0.0] as [number, number, number],
        backdropColor: "#050b1c",
        tableColor: "#3d291a",
        tableSize: [5.4, 3.8] as [number, number],
        tablePos: [0, -0.05, 0] as [number, number, number],
        showDeskShadow: true,
      };
    }
    if (shot === "s50") {
      // Real horizontal oak conference table covered in 40 numbered manila envelopes (Nr. 1..Nr. 40)!
      return {
        visible: true,
        tabletop: true,
        w: 4.10,
        h: 2.56,
        pos: [0, 0.006, 0.0] as [number, number, number],
        rot: [0, 0, 0.0] as [number, number, number],
        backdropColor: "#0b1428",
        tableColor: "#694222",
        tableSize: [5.2, 3.2] as [number, number],
        tablePos: [0, -0.05, 0] as [number, number, number],
        showDeskShadow: false,
      };
    }
    if (shot === "s51") {
      // Dark cyber list "ZUGRIFF · 40 ADRESSEN"
      return {
        visible: true,
        tabletop: false,
        w: 1.48,
        h: 2.22,
        pos: [0, 0, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        backdropColor: "#05102b",
        showDeskShadow: false,
      };
    }
    if (shot === "s53" || shot === "s54") {
      // Crisp 3D angled laptop screen: white inbox (#53) -> opened Ghost Seoul message (#54)!
      return {
        visible: true,
        tabletop: false,
        w: 1.46,
        h: shot === "s53" ? 1.82 : 1.18,
        pos: [0, 0, 0] as [number, number, number],
        rot: [0.03, shot === "s53" ? -0.04 : 0.04, 0] as [number, number, number],
        backdropColor: shot === "s53" ? "#d5dce8" : "#c5cedb",
        showDeskShadow: false,
      };
    }
    if (shot === "s55") {
      // Devastating smoking-gun horizontal wooden desk: open silver laptop TOP + GEHEIM envelope & SEOUL card BOTTOM!
      return {
        visible: true,
        tabletop: true,
        w: 0.72,
        h: 0.46,
        pos: [-0.08, 0.008, 0.30] as [number, number, number],
        rot: [0, 0, 0.03] as [number, number, number],
        backdropColor: "#0b1428",
        tableColor: "#633f22",
        tableSize: [4.8, 2.8] as [number, number],
        tablePos: [0, -0.05, 0.0] as [number, number, number],
        showDeskShadow: true,
        secondaryCard: {
          tex: seoulCardBundle.tex,
          w: 0.74,
          h: 0.46,
          pos: [0.02, 0.016, 0.56] as [number, number, number],
          rotZ: 0.04,
        },
        deskLaptopTex: seoulEmailBundle.tex,
      };
    }
    return {
      visible: false,
      tabletop: false,
      w: 1,
      h: 1,
      pos: [0, 0, 0] as [number, number, number],
      rot: [0, 0, 0] as [number, number, number],
    };
  }, [shot, p, seoulCardBundle.tex, seoulEmailBundle.tex]);

  const activeMacroTex =
    shot === "s02"
      ? wantedCardsBundle.tex
      : shot === "s17"
      ? macroBadgeBundle.tex
      : shot === "s32" || shot === "s39"
      ? clue47Bundle.tex
      : shot === "s42" || shot === "s45" || shot === "s55"
      ? secretEnvelopeBundle.tex
      : shot === "s50"
      ? fortyEnvBundle.tex
      : shot === "s53"
      ? fbiInboxBundle.tex
      : shot === "s54"
      ? seoulEmailBundle.tex
      : macroPortraitBundle.tex;

  // === CHARACTER POSITIONING & ACTING FOR ALL 5 ACTS (#01–#62) ===
  const isInterrogation = shot === "s01" || shot === "s03";
  const isNightApt =
    shot === "s08" ||
    shot === "s09" ||
    shot === "s11" ||
    shot === "s13" ||
    shot === "s14" ||
    shot === "s15" ||
    shot === "s26" ||
    shot === "s27" ||
    shot === "s46";
  const isFbiOffice =
    shot === "s18" ||
    shot === "s19" ||
    shot === "s23" ||
    shot === "s28" ||
    shot === "s30" ||
    shot === "s31" ||
    shot === "s33" ||
    shot === "s34" ||
    shot === "s35" ||
    shot === "s36" ||
    shot === "s37" ||
    shot === "s38" ||
    shot === "s40" ||
    shot === "s41" ||
    shot === "s43" ||
    shot === "s44" ||
    shot === "s48" ||
    shot === "s49" ||
    shot === "s52" ||
    shot === "s56" ||
    shot === "s61";
  const isArchiveOrBoard =
    shot === "s20" || shot === "s21" || shot === "s22" || shot === "s59" || shot === "s60" || shot === "s62";
  const isWarRoom = shot === "s24" || shot === "s25";
  const isDoorLock = shot === "s57" || shot === "s58";
  const useFbiLukas =
    shot === "s18" ||
    shot === "s23" ||
    shot === "s28" ||
    shot === "s30" ||
    shot === "s31" ||
    shot === "s33" ||
    shot === "s36" ||
    shot === "s37" ||
    shot === "s40" ||
    shot === "s41" ||
    shot === "s44" ||
    shot === "s49" ||
    shot === "s56" ||
    shot === "s59" ||
    shot === "s62";
  const activeLukasRig = useFbiLukas ? lukasFbiRig : lukasRig;

  // Lukas world transform & acting beats
  let lukasPos: [number, number, number] = [0.08, 0.06, -0.82];
  let lukasYaw = 0;
  let lukasVisible = false;
  let lukasOpts: DrawCharOpts = {
    expr: "deadpan",
    armPose: "idle",
    posture: "seated",
    walkPhase: 0,
  };

  if (shot === "s01") {
    lukasVisible = true;
    lukasPos = [0.08, 0.04, -0.82];
    lukasYaw = 0.04;
    const m = composeCharMotion(
      idlePersonality(t, "nervous", 11),
      eyeSaccade(t, [
        { t: 0.0, x: 0.0, y: 0.0 },
        { t: 0.6, x: 0.0, y: 0.35 },
        { t: 1.7, x: -0.15, y: 0.05 },
      ]),
      beatDoubleBlink(t - 1.35)
    );
    lukasOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s03") {
    lukasVisible = true;
    lukasPos = [0.08, 0.04, -0.82];
    lukasYaw = 0;
    const isSmirk = p > 0.62;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 13),
      beatNod(t - (B13.s03 + 1.55), 1, 0.65, 0.8)
    );
    lukasOpts = {
      expr: isSmirk ? "warm_smirk" : "deadpan",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s08") {
    lukasVisible = true;
    lukasPos = [22.62, 0.04, -1.24];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 18),
      beatNod(t - (B13.s08 + 0.12), 1, 0.55, 0.9)
    );
    lukasOpts = {
      expr: "happy_relief",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s09") {
    lukasVisible = true;
    lukasPos = [22.62, 0.04, -1.24];
    lukasYaw = -0.10;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 19),
      eyeSaccade(t, [
        { t: B13.s09, x: -0.25, y: 0.12 },
        { t: B13.s09 + 0.8, x: -0.40, y: 0.18 },
      ])
    );
    lukasOpts = {
      expr: "neutral",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s11") {
    lukasVisible = true;
    lukasPos = [22.62, 0.04, -1.24];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 21),
      beatNod(t - (B13.s11 + 0.15), 1, 0.65, 1.0)
    );
    lukasOpts = {
      expr: p < 0.40 ? "eager_grin" : "amazed_smile",
      armPose: "hold_mug",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s14") {
    lukasVisible = true;
    lukasPos = [22.58, 0.04, -1.26];
    lukasYaw = -0.28;
    const m = composeCharMotion(
      idlePersonality(t, "nervous", 24),
      beatStartle(t - (B13.s14 + 0.06), 0.6, 1.1)
    );
    lukasOpts = {
      expr: p < 0.55 ? "shock" : "nervous",
      armPose: "hold_mug",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s18") {
    // Wide FBI Bullpen: Lukas seated smugly at his new FBI desk (wearing FBI badge!)
    lukasVisible = true;
    lukasPos = [-45.95, 0.05, -0.82];
    lukasYaw = -0.14;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 41),
      beatNod(t - (B13.s18 + 0.35), 1, 0.65, 0.7)
    );
    lukasOpts = {
      expr: "warm_smirk",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s23") {
    // Medium-close Lukas standing/leaning behind FBI desk flashing his FBI badge smugly!
    lukasVisible = true;
    lukasPos = [-45.95, 0.02, -0.82];
    lukasYaw = -0.10;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 43),
      beatNod(t - (B13.s23 + 0.40), 1, 0.70, 0.85)
    );
    lukasOpts = {
      expr: "sinister_grin",
      armPose: "hold_pass",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s26") {
    // Night apartment close-up: Lukas laughing wickedly (> < eyes) over his glowing phone!
    lukasVisible = true;
    lukasPos = [22.62, 0.04, -1.24];
    lukasYaw = 0;
    const laughBob = Math.sin(p * Math.PI * 6) * 0.04;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 46),
      beatNod(t - (B13.s26 + 0.08), 2, 0.95, 1.0)
    );
    lukasOpts = {
      expr: "happy_relief",
      armPose: "idle",
      posture: "seated",
      breath: laughBob,
      ...m,
    };
  } else if (shot === "s28") {
    // FBI office two-shot: Lukas seated left looking pleased while FBI Director praises him!
    lukasVisible = true;
    lukasPos = [-46.08, 0.05, -0.82];
    lukasYaw = 0.22;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 48),
      beatNod(t - (B13.s28 + 0.3), 1, 0.6, 0.75)
    );
    lukasOpts = {
      expr: "warm_smirk",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s30") {
    // Tight close-up Lukas smug grin after receiving +5.000 € bonus
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 50),
      beatDoubleBlink(t - (B13.s30 + 0.15))
    );
    lukasOpts = {
      expr: "warm_smirk",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s31") {
    // Two-shot at desk: Lukas seated left looking curiously up as Nora approaches with blue folder
    lukasVisible = true;
    lukasPos = [-46.12, 0.05, -0.82];
    lukasYaw = 0.25;
    lukasOpts = {
      expr: "neutral",
      armPose: "idle",
      posture: "seated",
      ...idlePersonality(t, "calm", 71),
    };
  } else if (shot === "s33") {
    // 3-stage slip-up close-up: casual deadpan -> relaxed warm_smirk -> sudden panic nervous + sweat drop!
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, p > 0.72 ? "nervous" : "calm", 73),
      beatStartle(t - (B13.s33 + 1.80), 0.55, 1.0)
    );
    lukasOpts = {
      expr: p < 0.35 ? "deadpan" : p < 0.72 ? "warm_smirk" : "nervous",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s36") {
    // Completely frozen dead still in total shock!
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    lukasOpts = {
      expr: "shock",
      armPose: "idle",
      posture: "seated",
      ...idlePersonality(t, "frozen", 76),
    };
  } else if (shot === "s37") {
    // Sweating nervously, wavy mouth — "Intuition."
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, "nervous", 77),
      eyeSaccade(t, [
        { t: B13.s37, x: 0.0, y: 0.0 },
        { t: B13.s37 + 0.35, x: 0.30, y: -0.05 },
        { t: B13.s37 + 0.95, x: 0.0, y: 0.0 },
      ]),
      beatNod(t - (B13.s37 + 0.20), 1, 0.55, 0.65)
    );
    lukasOpts = {
      expr: "nervous",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s40") {
    // Wide glass-partition office: Lukas seated left exhaling with huge relief!
    lukasVisible = true;
    lukasPos = [-46.12, 0.05, -0.82];
    lukasYaw = 0.08;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 80),
      beatSigh(t - (B13.s40 + 0.15), 1.4, 1.0)
    );
    lukasOpts = {
      expr: p < 0.45 ? "happy_relief" : "warm_smirk",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s41" || shot === "s44") {
    // Office two-shot: Lukas seated left receiving secret envelope / listening to Nora
    lukasVisible = true;
    lukasPos = [-46.12, 0.05, -0.82];
    lukasYaw = 0.28;
    const m = composeCharMotion(
      idlePersonality(t, "calm", 81),
      shot === "s44" ? beatNod(t - (B13.s44 + 0.45), 1, 0.65, 0.75) : {}
    );
    lukasOpts = {
      expr: shot === "s41" ? "neutral" : "warm_smirk",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s46") {
    // Night apartment: Lukas seated smugly at starry night desk deciding to mock the FBI again!
    lukasVisible = true;
    lukasPos = [22.62, 0.04, -1.24];
    lukasYaw = -0.10;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 86),
      beatNod(t - (B13.s46 + 0.65), 1, 0.70, 0.85),
      beatDoubleBlink(t - (B13.s46 + 1.85))
    );
    lukasOpts = {
      expr: p < 0.45 ? "warm_smirk" : "sinister_grin",
      armPose: "idle",
      posture: "seated",
      ...m,
    };
  } else if (shot === "s49") {
    // Lukas entering Nora's office uneasily
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    lukasOpts = {
      expr: "nervous",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "nervous", 89),
    };
  } else if (shot === "s56") {
    // Utter jaw-dropped shock -> panicked eye-dart sideways right toward the door!
    lukasVisible = true;
    lukasPos = [-46.02, 0.05, -0.82];
    lukasYaw = 0;
    const m = composeCharMotion(
      idlePersonality(t, p < 0.62 ? "frozen" : "nervous", 96),
      eyeSaccade(t, [
        { t: B13.s56, x: 0.0, y: 0.0 },
        { t: B13.s56 + 1.55, x: 0.48, y: 0.02 },
      ])
    );
    lukasOpts = {
      expr: p < 0.62 ? "shock" : "nervous",
      armPose: "idle",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s59" || shot === "s62") {
    // Foreground left OTS silhouette of frozen Lukas watching Nora flip the board / deliver checkmate!
    lukasVisible = true;
    lukasPos = [-68.42, 0.02, 1.18];
    lukasYaw = Math.PI - 0.56;
    lukasOpts = {
      expr: "shock",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "frozen", 99),
    };
  }

  // Lead FBI Agent transform & acting
  let agentLeadPos: [number, number, number] = [-0.46, 0.04, 0.72];
  let agentLeadYaw = Math.PI - 0.36;
  let agentLeadVisible = false;
  let agentLeadOpts: DrawCharOpts = {
    expr: "angry_scowl",
    armPose: "idle",
    posture: "seated",
    walkPhase: 0,
  };

  // Partner FBI Agent transform & acting
  let agentPartnerPos: [number, number, number] = [20.52, 0.0, -0.45];
  let agentPartnerYaw = Math.PI / 2;
  let agentPartnerVisible = false;
  let agentPartnerOpts: DrawCharOpts = {
    expr: "deadpan",
    armPose: "idle",
    posture: "standing",
    walkPhase: 0,
  };

  if (shot === "s01") {
    // Large imposing foreground FBI agent on LEFT shoulder-to-head matching ORIG #01 (cleanly clear of table front +0.475!)
    agentLeadVisible = true;
    agentLeadPos = [-0.46, 0.06, 0.74];
    agentLeadYaw = Math.PI * 0.68;
    agentLeadOpts = {
      expr: "angry_scowl",
      armPose: "idle",
      posture: "seated",
      ...idlePersonality(t, "confident", 31),
    };
  } else if (shot === "s04") {
    // Prominent dark foreground viewer head/shoulder on LEFT edge looking up-right at angled monitor!
    agentLeadVisible = true;
    agentLeadPos = [-22.64, -0.06, 0.95];
    agentLeadYaw = Math.PI - 0.55;
    agentLeadOpts = { expr: "deadpan", armPose: "idle", posture: "standing" };
  } else if (shot === "s13") {
    // Hallway 3/4 back-profile knocking right at the brown apartment door!
    agentLeadVisible = true;
    agentLeadPos = [19.95, 0.0, 0.02];
    agentLeadYaw = Math.PI * 0.62;
    const knockPulse = Math.sin(p * Math.PI * 6) > 0 ? "raise_right" : "point";
    agentLeadOpts = {
      expr: "angry_scowl",
      armPose: knockPulse,
      posture: "standing",
      ...idlePersonality(t, "confident", 33),
    };
  } else if (shot === "s14") {
    // Agents bursting in foreground-left (dark back/shoulder framing left edge, matching ORIG #14!)
    agentLeadVisible = true;
    agentLeadPos = [lerp(20.66, 20.88, smoothstep(p)), 0.02, 0.66];
    agentLeadYaw = Math.PI * 0.68;
    agentLeadOpts = {
      expr: "angry_scowl",
      armPose: "idle",
      posture: "standing",
      walkPhase: p < 0.7 ? p * 2.2 : 0,
    };
    agentPartnerVisible = true;
    agentPartnerPos = [lerp(20.28, 20.48, smoothstep(p)), 0.02, 0.14];
    agentPartnerYaw = Math.PI * 0.62;
    agentPartnerOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "standing",
      walkPhase: p < 0.7 ? p * 2.2 + 0.5 : 0,
    };
  } else if (shot === "s15") {
    // Reverse low-angle POV: Lead Agent large center-right, Partner clearly peeking left-behind!
    agentLeadVisible = true;
    agentLeadPos = [20.92, 0.0, -0.18];
    agentLeadYaw = Math.PI * 0.42;
    agentLeadOpts = {
      expr: "suspicious",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "confident", 35),
    };
    agentPartnerVisible = true;
    agentPartnerPos = [20.46, -0.02, 0.42];
    agentPartnerYaw = Math.PI * 0.48;
    agentPartnerOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "calm", 36),
    };
  } else if (shot === "s18") {
    // Subtle coworker silhouette at far-left background edge of FBI bullpen (matching ORIG #18!)
    agentPartnerVisible = true;
    agentPartnerPos = [-47.18, 0.04, -1.10];
    agentPartnerYaw = 0.25;
    agentPartnerOpts = { expr: "neutral", armPose: "idle", posture: "seated" };
  } else if (shot === "s25") {
    // Two silhouetted FBI agents standing rear-OTS staring up at giant glowing KANADA + KOREA world map!
    agentLeadVisible = true;
    agentLeadPos = [-94.55, -0.08, 0.95];
    agentLeadYaw = Math.PI + 0.16;
    agentLeadOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "calm", 55),
    };
    agentPartnerVisible = true;
    agentPartnerPos = [-93.45, -0.08, 0.98];
    agentPartnerYaw = Math.PI - 0.18;
    agentPartnerOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "calm", 56),
    };
  }

  // === AGENTIN NORA & FBI DIRECTOR ACTING (Act 2) ===
  let noraPos: [number, number, number] = [-42.95, 0.0, 0.0];
  let noraYaw = -Math.PI / 2;
  let noraVisible = false;
  let noraHoldFolder = false;
  let noraHoldEnvelope = false;
  let noraOpts: DrawCharOpts = {
    expr: "suspicious",
    armPose: "hold_clipboard",
    posture: "standing",
    walkPhase: 0,
  };

  if (shot === "s19") {
    // Hero Intro: Nora starts facing 3/4 profile left, turns smoothly right into camera clutching blue folder!
    noraVisible = true;
    noraHoldFolder = true;
    noraPos = [-42.95, 0.0, 0.0];
    const turnP = smoothstep(Math.min(1, p * 1.45));
    // Facing camera at (-44.15, 0) means world yaw = -Math.PI / 2! Start rotated away by -0.82 rad.
    noraYaw = lerp(-Math.PI / 2 - 0.85, -Math.PI / 2, turnP);
    noraOpts = {
      expr: p < 0.35 ? "deadpan" : "suspicious",
      armPose: "hold_clipboard",
      posture: "standing",
      ...idlePersonality(t, "confident", 61),
    };
  } else if (shot === "s20") {
    // Nora walking along the right side of the GEIST 2018–2024 archive shelves (cleanly framed in right third!)
    noraVisible = true;
    noraHoldFolder = true;
    noraPos = [lerp(-71.15, -71.50, smoothstep(p)), 0.0, -0.35];
    noraYaw = -Math.PI * 0.34;
    noraOpts = {
      expr: "suspicious",
      armPose: "hold_clipboard",
      posture: "standing",
      walkPhase: p * 3.0,
    };
  } else if (shot === "s31") {
    // Two-shot: Nora walks up cleanly beside right edge of Lukas's desk (desk ends at x = -45.46) holding blue folder!
    noraVisible = true;
    noraHoldFolder = true;
    noraPos = [lerp(-44.92, -45.20, smoothstep(p)), 0.0, -0.36];
    noraYaw = -0.92;
    noraOpts = {
      expr: "deadpan",
      armPose: "hold_clipboard",
      posture: "standing",
      walkPhase: p < 0.65 ? p * 2.4 : 0,
    };
  } else if (shot === "s34") {
    // Nora slowly raises her eyes from folder directly into camera with razor-sharp narrowed brows!
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    const eyeUp = smoothstep((p - 0.20) / 0.55);
    const m = composeCharMotion(
      idlePersonality(t, "confident", 74),
      beatLeanIn(t - (B13.s34 + 0.35), 1.3, 1, 0.6)
    );
    noraOpts = {
      expr: p < 0.32 ? "deadpan" : "suspicious",
      armPose: "idle",
      posture: "standing",
      lookY: lerp(0.42, 0.0, eyeUp),
      ...m,
    };
  } else if (shot === "s35") {
    // Extreme close-up Nora piercing stare — "Woher weißt du das?"
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    noraOpts = {
      expr: "suspicious",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "frozen", 75),
    };
  } else if (shot === "s38") {
    // Several seconds of dead-still unblinking stare from Nora
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    noraOpts = {
      expr: "suspicious",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "frozen", 78),
    };
  } else if (shot === "s40") {
    // Wide glass-partition office: Nora walking calmly away on the right right in front of the glass divider!
    noraVisible = true;
    noraHoldFolder = true;
    noraPos = [lerp(-44.88, -44.42, smoothstep(p)), 0.0, lerp(-0.35, -1.05, smoothstep(p))];
    noraYaw = Math.PI * 0.68;
    noraOpts = {
      expr: "deadpan",
      armPose: "hold_clipboard",
      posture: "standing",
      walkPhase: p * 3.2,
    };
  } else if (shot === "s41") {
    // Nora stands cleanly beside right edge of desk (desk ends at x = -45.46) handing sealed manila envelope across to Lukas!
    noraVisible = true;
    noraHoldEnvelope = true;
    noraPos = [lerp(-45.02, -45.20, smoothstep(p)), 0.0, -0.36];
    noraYaw = -0.98;
    noraOpts = {
      expr: "neutral",
      armPose: "hold_pass",
      posture: "standing",
      ...idlePersonality(t, "calm", 82),
    };
  } else if (shot === "s43") {
    // Tight close-up Nora polite, subtly knowing smile ("Morgen geheimer Zugriff.")
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 83),
      beatNod(t - (B13.s43 + 0.25), 1, 0.70, 0.75)
    );
    noraOpts = {
      expr: "amazed_smile",
      armPose: "idle",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s44") {
    // Two-shot: Nora instructing Lukas cleanly beside right edge of desk ("Die Adresse niemandem verraten.")
    noraVisible = true;
    noraPos = [-45.20, 0.0, -0.36];
    noraYaw = -0.95;
    noraOpts = {
      expr: "talking",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "confident", 84),
    };
  } else if (shot === "s48") {
    // Nora standing sternly inside her glass-partition office waiting for Lukas!
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    noraOpts = {
      expr: "deadpan",
      armPose: "idle",
      posture: "standing",
      ...idlePersonality(t, "confident", 88),
    };
  } else if (shot === "s52") {
    // Tight close-up Nora serene razor-sharp smile ("Alle waren erfunden.")
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 92),
      beatNod(t - (B13.s52 + 0.35), 1, 0.70, 0.7)
    );
    noraOpts = {
      expr: "amazed_smile",
      armPose: "idle",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s59") {
    // Nora standing right beside wheeled investigation board as she spins it 180° to face Lukas!
    noraVisible = true;
    noraPos = [-66.32, 0.0, -0.45];
    noraYaw = -0.62;
    noraOpts = {
      expr: "warm_smirk",
      armPose: p < 0.65 ? "point" : "idle",
      posture: "standing",
      ...idlePersonality(t, "confident", 97),
    };
  } else if (shot === "s61") {
    // Tight close-up Nora beaming warmly with triumphant closed-arc-eye grin (^ ^)!
    noraVisible = true;
    noraPos = [-42.95, 0.0, 0.0];
    noraYaw = -Math.PI / 2;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 101),
      beatNod(t - (B13.s61 + 0.25), 1, 0.75, 0.7)
    );
    noraOpts = {
      expr: "happy_relief",
      armPose: "idle",
      posture: "standing",
      ...m,
    };
  } else if (shot === "s62") {
    // Final checkmate shot: Nora standing proudly smiling beside the flipped GEFUNDEN board!
    noraVisible = true;
    noraPos = [-66.32, 0.0, -0.42];
    noraYaw = -0.68;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 102),
      beatNod(t - (B13.s62 + 0.55), 1, 0.85, 0.75)
    );
    noraOpts = {
      expr: "happy_relief",
      armPose: "idle",
      posture: "standing",
      ...m,
    };
  }

  let directorPos: [number, number, number] = [-45.10, 0.0, -0.42];
  let directorYaw = -0.72;
  let directorVisible = false;
  let directorOpts: DrawCharOpts = {
    expr: "amazed_smile",
    armPose: "idle",
    posture: "standing",
    walkPhase: 0,
  };

  if (shot === "s28") {
    // Bald glasses-wearing FBI Director standing cleanly beside right edge of desk praising Lukas!
    directorVisible = true;
    directorPos = [lerp(-44.95, -45.18, smoothstep(p)), 0.0, -0.36];
    directorYaw = -0.82;
    const m = composeCharMotion(
      idlePersonality(t, "confident", 68),
      beatNod(t - (B13.s28 + 0.15), 2, 0.85, 0.9)
    );
    directorOpts = {
      expr: "amazed_smile",
      armPose: "idle",
      posture: "standing",
      walkPhase: p < 0.55 ? p * 2.0 : 0,
      ...m,
    };
  }

  // Synchronously update active FullChar3D rigs
  if (lukasVisible) activeLukasRig.update(lukasOpts, camPose.pos, lukasPos, lukasYaw);
  if (agentLeadVisible) agentLeadRig.update(agentLeadOpts, camPose.pos, agentLeadPos, agentLeadYaw);
  if (agentPartnerVisible) agentPartnerRig.update(agentPartnerOpts, camPose.pos, agentPartnerPos, agentPartnerYaw);
  if (noraVisible) noraRig.update(noraOpts, camPose.pos, noraPos, noraYaw);
  if (directorVisible) directorRig.update(directorOpts, camPose.pos, directorPos, directorYaw);

  // Shot #03 translucent Ghost overlay alpha (peaks cleanly mid-shot on "Dieser Hacker bist DU!")
  const ghostFlashAlpha =
    shot === "s03"
      ? p > 0.22 && p < 0.74
        ? Math.sin(((p - 0.22) / 0.52) * Math.PI) * 0.78
        : 0
      : 0;

  // Apartment door open angle (#13 closed, #14/#15 swung wide open)
  const aptDoorAngle =
    shot === "s13"
      ? 0
      : shot === "s14"
      ? lerp(0.25, 1.38, smoothstep(Math.min(1, p * 2.2)))
      : 1.38;

  // Zone-specific lighting anchors (single shadow caster + non-shadow bounce lights — GPU SAFE!)
  const zoneX =
    shot === "s04"
      ? -22
      : isNightApt
      ? 22
      : isFbiOffice
      ? -46
      : isArchiveOrBoard
      ? -70
      : isWarRoom
      ? -94
      : isDoorLock
      ? -118
      : 0;
  const isMacro = macroPlane.visible;
  const isBrightOffice =
    shot === "s19" ||
    shot === "s20" ||
    shot === "s21" ||
    shot === "s22" ||
    shot === "s34" ||
    shot === "s35" ||
    shot === "s38" ||
    shot === "s43" ||
    shot === "s48" ||
    shot === "s52" ||
    shot === "s59" ||
    shot === "s60" ||
    shot === "s61" ||
    shot === "s62";

  // Wheeled cork board 180° flip animation in Shot #59 (Math.PI white back -> 0 cork GEFUNDEN front!)
  const corkBoardYaw =
    shot === "s59" ? lerp(Math.PI, 0, smoothstep((p - 0.14) / 0.58)) : 0;

  return (
    <>
      <color
        attach="background"
        args={[
          isMacro
            ? macroPlane.backdropColor ?? "#06102b"
            : isBrightOffice
            ? "#b9c2cf"
            : "#132242",
        ]}
      />
      {!isMacro && !isBrightOffice && <fogExp2 attach="fog" args={["#132242", 0.011]} />}

      {/* Sky/Ground Hemisphere Bounce */}
      <hemisphereLight
        args={[
          isMacro || isBrightOffice ? "#ffffff" : "#8fb0ff",
          isInterrogation ? "#c89b62" : isBrightOffice ? "#d6cbb8" : "#304878",
          isMacro || isBrightOffice ? 1.18 : 0.96,
        ]}
      />

      {/* SINGLE GPU-Safe 2048x2048 Shadow-Casting Key Light */}
      <directionalLight
        position={[zoneX - 2.2, isMacro ? 21 : 5.4, 3.6]}
        intensity={isMacro || isBrightOffice ? 1.25 : 1.55}
        color={isInterrogation ? "#ffe7c2" : isNightApt ? "#a9c7ff" : "#e8f0ff"}
        castShadow={!isMacro}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />

      {/* Non-shadow Fake-GI Local Bounce PointLights (decay = 2, castShadow OFF!) */}
      {isInterrogation && (
        <>
          <pointLight
            position={[-0.22, 1.92, -0.02]}
            intensity={shot === "s03" ? 1.3 : 2.6}
            distance={5.5}
            decay={2}
            color={shot === "s03" ? "#9ec4ff" : "#ffe2b0"}
          />
          {/* Subtle architectural fill so back interrogation wall & one-way mirror read cleanly! */}
          <pointLight position={[0.0, 2.2, -2.0]} intensity={2.0} distance={6.5} decay={2} color="#b8d0f8" />
        </>
      )}
      {isNightApt && (
        <>
          {/* Warm amber desk lamp glow (right side) */}
          <pointLight position={[23.08, 1.24, -0.46]} intensity={3.2} distance={4.5} decay={2} color="#ffaa42" />
          {/* Cool cyan laptop glow (left/front of Lukas) */}
          <pointLight position={[21.95, 1.15, -0.32]} intensity={1.7} distance={3.8} decay={2} color="#58b8ff" />
          {/* Soft bedroom ambient fill so apartment walls & bookshelf read cleanly behind desk */}
          <pointLight position={[22.8, 2.2, -1.6]} intensity={1.4} distance={6.0} decay={2} color="#8fb4ff" />
          {/* Moody hallway doorway spill lighting brown door cleanly in #13 */}
          <pointLight position={[20.15, 2.05, 0.85]} intensity={2.4} distance={5.2} decay={2} color="#dce6ff" />
        </>
      )}
      {shot === "s04" && (
        <pointLight position={[-21.8, 1.6, 0.4]} intensity={2.4} distance={5} decay={2} color="#48b8ff" />
      )}
      {isFbiOffice && (
        <>
          <pointLight position={[-46.0, 2.6, 0.6]} intensity={2.4} distance={7.0} decay={2} color="#e8f1ff" />
          <pointLight position={[-46.0, 2.35, -1.45]} intensity={2.6} distance={7.5} decay={2} color="#cfe0ff" />
          <pointLight position={[-44.8, 2.85, 1.6]} intensity={1.5} distance={6.5} decay={2} color="#eef4ff" />
        </>
      )}
      {isArchiveOrBoard && (
        <pointLight position={[-70.0, 2.7, 1.4]} intensity={2.6} distance={8.0} decay={2} color="#fff5e4" />
      )}
      {isWarRoom && (
        <pointLight position={[-94.0, 2.0, -0.8]} intensity={2.6} distance={6.5} decay={2} color="#4aa8ff" />
      )}
      {isDoorLock && (
        <pointLight
          position={[-117.5, 1.85, 0.8]}
          intensity={2.4}
          distance={5.5}
          decay={2}
          color={shot === "s58" && p >= 0.24 ? "#ff9e9e" : "#ffe8c8"}
        />
      )}

      {/* === 3D WORLD ZONES === */}
      <HackerWorld
        aptDoorAngle={aptDoorAngle}
        showPizzaDesk={shot === "s11" || shot === "s14"}
        showNightPhone={shot === "s26" || shot === "s46"}
        showMockLaptop={shot === "s27"}
        mockLaptopTex={mockLaptopBundle.tex}
        ghostBillboardTex={ghostBillboardBundle.tex}
        corkBoardTex={corkBoardBundle.tex}
        corkBoardYaw={corkBoardYaw}
        worldMapTex={worldMapBundle.tex}
        doorLockTex={doorLockBundle.tex}
        macroTex={activeMacroTex}
        macroPlane={macroPlane}
      />

      {/* === ACTIVE 3D CHARACTERS === */}
      {lukasVisible && (
        <group position={lukasPos} rotation={[0, lukasYaw, 0]}>
          <primitive object={activeLukasRig.root} />
          {/* 3D Pepperoni Pizza Slice held in Lukas's right hand during Shots #11 & #14! */}
          {(shot === "s11" || shot === "s14") && (
            <PizzaSlice3D
              position={[0.17, 1.01, 0.19]}
              rotation={[0.08, -0.15, -0.18]}
              scale={shot === "s11" ? 0.80 : 0.85}
            />
          )}
          {/* 3D FBI ID Badge flashed proudly by Lukas in Shot #23! */}
          {shot === "s23" && (
            <HeldFbiBadge3D position={[-0.22, 0.91, 0.24]} rotation={[0.05, 0.18, -0.06]} />
          )}
          {/* Comic sweat drop tucked cleanly on Lukas's right temple (#33 END, #37, #56 END)! */}
          {((shot === "s33" && p > 0.72) || shot === "s37" || (shot === "s56" && p > 0.62)) && (
            <SweatDrop3D
              position={[0.135, 1.47 - (shot === "s37" ? p * 0.020 : 0), 0.135]}
              scale={0.38}
            />
          )}
        </group>
      )}

      {noraVisible && (
        <group position={noraPos} rotation={[0, noraYaw, 0]}>
          <primitive object={noraRig.root} />
          {noraHoldFolder && (
            <BlueFolder3D position={[0.0, 0.83, 0.22]} rotation={[0.08, 0.0, 0.02]} />
          )}
          {noraHoldEnvelope && (
            <Envelope3D position={[-0.08, 0.91, 0.34]} rotation={[0.32, 0.15, -0.08]} />
          )}
        </group>
      )}

      {directorVisible && (
        <group position={directorPos} rotation={[0, directorYaw, 0]}>
          <primitive object={directorRig.root} />
        </group>
      )}

      {agentLeadVisible && (
        <group position={agentLeadPos} rotation={[0, agentLeadYaw, 0]}>
          <primitive object={agentLeadRig.root} />
        </group>
      )}

      {agentPartnerVisible && (
        <group position={agentPartnerPos} rotation={[0, agentPartnerYaw, 0]}>
          <primitive object={agentPartnerRig.root} />
        </group>
      )}

      {/* === SHOT #03 TRANSLUCENT WHITE GHOST HOLOGRAM FLASH OVER LUKAS'S FACE === */}
      {ghostFlashAlpha > 0.01 && (
        <mesh position={[0.08, 1.42, -0.35]} layers={NOINK}>
          <planeGeometry args={[0.42, 0.42]} />
          <meshBasicMaterial
            map={ghostOverlayBundle.tex}
            transparent
            opacity={ghostFlashAlpha * 0.56}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* === KLAUS / HD-2D POST-PROCESSING STACK === */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.4, widthFar: 1.3 }}
        bloomIntensity={shot === "s04" || shot === "s05" || shot === "s06" || shot === "s07" ? 0.42 : 0.28}
        grade="off"
        grainSeed={frame}
      />
    </>
  );
};

export const Ep13HackerGeist: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot13(t);

  const subTop =
    shot === "s02" ||
    shot === "s04" ||
    shot === "s05" ||
    shot === "s06" ||
    shot === "s07" ||
    shot === "s10" ||
    shot === "s16" ||
    shot === "s17" ||
    shot === "s24" ||
    shot === "s25" ||
    shot === "s29" ||
    shot === "s32" ||
    shot === "s39" ||
    shot === "s42" ||
    shot === "s45" ||
    shot === "s47" ||
    shot === "s50" ||
    shot === "s53" ||
    shot === "s54" ||
    shot === "s55";

  return (
    <AbsoluteFill style={{ backgroundColor: "#060b1d" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
        }}
      >
        <Ep13Scene t={t} frame={frame} />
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

      <Audio src={staticFile("audio/ep13-hacker-geist.wav")} />
    </AbsoluteFill>
  );
};
