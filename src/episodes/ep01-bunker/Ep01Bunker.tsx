import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import {
  createAsphaltTextureFallback,
  createBlastDoorTexture,
  createBunkerFloorPBR,
  createBunkerWallPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createHazardStripeTexture,
  createOfficeFacadeTexture,
  createSidewalkPBR,
  createWoodCladdingPBR,
} from "./pbrLocal";
import { createLiveCharCard, crowdLifeOpts, type CrowdSceneMood } from "../../engine/liveChar";
import type { ArmPose, CharView, DrawCharOpts, ModernExpr } from "../../engine/modernChar";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep01-bunker/voice/words.json";
import {
  B,
  createEp01Screens,
  paintClipboard,
  paintMainBoard,
  paintOxygenBoard,
  paintScanBoard,
  paintTerminal,
} from "./screens";
import {
  COMMANDER_CFG,
  GUARD_CFG,
  HERO_CFG,
  makeDiverseCrowdMember,
  SCIENTIST_1_CFG,
  SCIENTIST_2_CFG,
} from "./cast";

export const EP01_BUNKER_FRAMES = B.total_frames; // 3499 frames = 116.63s (~1:56) @ 30 fps

const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(b - a, 1e-6));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const IMPACT_TIMES = [
  B.door_closed + 2.8,
  B.access_denied - 0.08,
  B.fist_bang + 0.05,
  B.fist_bang + 0.48,
  B.fist_bang + 0.92,
  B.fist_bang + 1.36,
  B.red_button + 0.55,
  B.show_49 + 0.55,
  B.show_50 + 0.55,
];

function impactShake(t: number, frame: number): [number, number] {
  let amp = 0;
  for (const ti of IMPACT_TIMES) {
    const dt = t - ti;
    if (dt >= 0 && dt < 0.26) {
      amp = Math.max(amp, (1 - dt / 0.26) ** 2 * 0.12);
    }
  }
  if (amp <= 0) return [0, 0];
  const sign = frame % 2 === 0 ? 1 : -1;
  return [sign * amp, ((frame % 3) - 1) * amp * 0.55];
}

const DUST_MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: (((i * 73) % 100) / 100 - 0.5) * 3.4,
  y: 0.45 + (((i * 41) % 100) / 100) * 3.3,
  z: -0.2 + (((i * 29) % 100) / 100) * 1.6,
  s: 0.008 + (i % 3) * 0.005,
  sp: 0.25 + (i % 5) * 0.12,
}));

const HALL_CROWD: { x: number; z: number; seed: number; scale: number }[] = [
  { x: -1.9, z: -0.45, seed: 2, scale: 1.0 },
  { x: -0.95, z: -0.8, seed: 3, scale: 0.96 },
  { x: 0.9, z: -0.75, seed: 4, scale: 1.02 },
  { x: 1.85, z: -0.5, seed: 6, scale: 0.97 },
  { x: -2.4, z: -1.85, seed: 7, scale: 1.0 },
  { x: -1.45, z: -2.0, seed: 9, scale: 0.95 },
  { x: -0.45, z: -1.9, seed: 10, scale: 1.01 },
  { x: 0.48, z: -2.1, seed: 12, scale: 0.94 },
  { x: 1.45, z: -1.85, seed: 13, scale: 1.0 },
  { x: 2.35, z: -1.95, seed: 15, scale: 0.98 },
  { x: -2.2, z: -3.3, seed: 16, scale: 0.98 },
  { x: -1.15, z: -3.5, seed: 18, scale: 0.95 },
  { x: -0.1, z: -3.4, seed: 19, scale: 1.02 },
  { x: 0.95, z: -3.5, seed: 21, scale: 0.96 },
  { x: 2.05, z: -3.35, seed: 22, scale: 1.0 },
  { x: -1.7, z: -4.7, seed: 24, scale: 0.97 },
  { x: -0.65, z: -4.8, seed: 25, scale: 1.0 },
  { x: 0.55, z: -4.75, seed: 27, scale: 0.96 },
  { x: 1.65, z: -4.7, seed: 28, scale: 0.99 },
];

type WorldMode = "corridor" | "hall" | "airlock" | "street" | "lab";
function worldAt(t: number): WorldMode {
  if (t < B.hall_screen) return "corridor";
  if (t < B.airlock_glass) return "hall";
  if (t < B.eyes_shut) return "airlock";
  if (t < B.lab_reveal) return "street";
  if (t < B.bunker_return) return "lab";
  return "hall";
}

function crowdMoodAt(t: number): CrowdSceneMood {
  if (t < B.alert_trigger) return "calm";
  if (t < B.turn_to_you) return "alert";
  if (t < B.crowd_panic) return "suspicious";
  if (t < B.airlock_glass) return "panic";
  if (t < B.eyes_shut) return "suspicious";
  if (t < B.bunker_return + 1.25) return "calm"; // brief calm before alarm fires again!
  return "horror";
}

const Ep01PbrWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const t = frame / fps;
  const world = worldAt(t);

  // PBR textures
  const pbr = useMemo(() => {
    const wallCorr = createBunkerWallPBR(3, 1.5);
    const wallHall = createBunkerWallPBR(6, 2);
    const floor = createBunkerFloorPBR(5, 10);
    const blastDoor = createBlastDoorTexture();
    const hazard = createHazardStripeTexture(3);
    const wood = createWoodCladdingPBR(6, 1);
    const office = createOfficeFacadeTexture(3, 2);
    const sidewalk = createSidewalkPBR(14, 2);
    const asphalt = createAsphaltTextureFallback();
    const glowOrange = createGlowSpriteTexture("rgba(255, 170, 95, 0.95)", "rgba(255, 80, 24, 0.45)", "rgba(255, 60, 20, 0.14)");
    const glowRed = createGlowSpriteTexture("rgba(255, 75, 55, 0.95)", "rgba(255, 20, 15, 0.35)", "rgba(255, 20, 15, 0.12)");
    const glowWhite = createGlowSpriteTexture("rgba(255, 248, 232, 0.9)", "rgba(180, 220, 255, 0.25)", "rgba(180, 220, 255, 0.06)");
    const glowBlue = createGlowSpriteTexture("rgba(110, 195, 255, 0.85)", "rgba(40, 115, 225, 0.32)", "rgba(25, 85, 185, 0.09)");
    const shadowTex = createContactShadowTexture();
    return {
      wallCorr, wallHall, floor, blastDoor, hazard, wood, office, sidewalk, asphalt,
      glowOrange, glowRed, glowWhite, glowBlue, shadowTex,
    };
  }, []);

  // Screens pack (painted synchronously!)
  const screens = useMemo(() => createEp01Screens(), []);
  useEffect(() => () => screens.dispose(), [screens]);

  if (world === "hall") {
    paintMainBoard(screens, t);
    if (t >= B.scan_board - 0.3 && t <= B.baffled + 0.5) paintScanBoard(screens, t);
    if (t >= B.cmd_terminal - 0.3 && t <= B.timer_2min + 0.3) paintTerminal(screens, t);
  } else if (world === "airlock") {
    paintOxygenBoard(screens, t);
  } else if (world === "lab") {
    if (t >= B.clipboard_write - 0.3 && t <= B.red_button + 0.3) paintClipboard(screens, t);
  }

  // Persistent live character cards (Hero + Commander + Guards + Scientists + 19 diverse crowd members!)
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.25);
    const cmd = createLiveCharCard(COMMANDER_CFG, 0.24);
    const guard1 = createLiveCharCard(GUARD_CFG, 0.24);
    const guard2 = createLiveCharCard(GUARD_CFG, 0.24);
    const sci1 = createLiveCharCard(SCIENTIST_1_CFG, 0.24);
    const sci2 = createLiveCharCard(SCIENTIST_2_CFG, 0.24);
    const crowd = HALL_CROWD.map((c) => createLiveCharCard(makeDiverseCrowdMember(c.seed), 0.22));
    return { hero, cmd, guard1, guard2, sci1, sci2, crowd };
  }, []);

  useEffect(() => {
    return () => {
      cards.hero.dispose();
      cards.cmd.dispose();
      cards.guard1.dispose();
      cards.guard2.dispose();
      cards.sci1.dispose();
      cards.sci2.dispose();
      cards.crowd.forEach((c) => c.dispose());
    };
  }, [cards]);

  // ================================================================ Live Character Animation Drivers
  const isRunning = world === "corridor" && t >= 0.45 && t < 3.1;
  const runProgress = smoothstep(0.45, 3.1, t);
  const walkPhase = isRunning ? (t * 2.9) % 1 : 0;

  // Build Hero C's dynamic per-frame animation options
  const heroOpts: DrawCharOpts = (() => {
    const blink = frame % 58 >= 54;
    if (world === "corridor") {
      if (isRunning) {
        return {
          view: "front", expr: "shock", armPose: "idle", walkPhase,
          bodyLean: 0.09, squash: Math.sin(walkPhase * Math.PI * 4) * 0.045,
          headTilt: Math.sin(walkPhase * Math.PI * 2) * 0.06,
        };
      }
      if (t < 4.5) {
        const stopBounce = t < 3.45 ? -Math.sin(clamp01((t - 3.1) / 0.35) * Math.PI) * 0.09 : 0;
        const br = Math.sin((t - 3.1) * 11) * 0.95;
        return {
          view: "front", expr: "relieved_squeeze", armPose: "hips",
          breath: br, squash: stopBounce + br * 0.025, headTilt: Math.sin(t * 5) * 0.04,
        };
      }
      if (t < B.sirens_end) {
        const pop = t < 4.8 ? Math.sin(clamp01((t - 4.5) / 0.3) * Math.PI) * 0.06 : 0;
        return {
          view: "front", expr: "happy_relief", armPose: "hips",
          breath: Math.sin(t * 3.2) * 0.5, squash: pop, headTilt: Math.sin(t * 2.3) * 0.05,
        };
      }
      const recoil = t < B.sirens_end + 0.32 ? Math.sin(clamp01((t - B.sirens_end) / 0.32) * Math.PI) * 0.08 : 0;
      return {
        view: "front", expr: "nervous", armPose: "hips", sweat: true, blink,
        breath: Math.sin(t * 4.5) * 0.45, squash: recoil,
        lookX: t < B.sirens_end + 0.8 ? 0.85 : -0.7, lookY: -0.45,
        headTilt: (t < B.sirens_end + 0.8 ? 0.06 : -0.05) + Math.sin(t * 28) * 0.008,
      };
    }
    if (world === "hall") {
      if (t < B.alert_trigger) {
        // Over-the-shoulder back view looking across crowd!
        return { view: "back", armPose: "hips", breath: Math.sin(t * 2.2) * 0.35, headTilt: Math.sin(t * 1.4) * 0.07 };
      }
      if (t < B.turn_to_you) {
        return { view: "front", expr: "shock", armPose: "idle", sweat: true, lookY: -0.6, breath: Math.sin(t * 6) * 0.5 };
      }
      if (t < B.show_pass) {
        return {
          view: "front", expr: "nervous", armPose: "hips", sweat: true, blink,
          lookX: Math.sin(t * 3.4) * 0.8, headTilt: Math.sin(t * 2.1) * 0.05, breath: Math.sin(t * 5) * 0.5,
        };
      }
      if (t < B.crowd_whisper) {
        const raise = smoothstep(B.show_pass, B.show_pass + 0.35, t);
        return {
          view: "front", expr: "talking", armPose: "hold_pass",
          mouthOpen: 0.3 + 0.6 * Math.abs(Math.sin(t * 14)),
          armOffsetR: [0, (1 - raise) * 70], headTilt: 0.04,
        };
      }
      if (t < B.propose_count) {
        return { view: "front", expr: "nervous", armPose: "hips", sweat: true, blink, lookX: Math.sin(t * 2.2) * 0.6 };
      }
      if (t < B.count_pan) {
        return {
          view: "front", expr: "talking", armPose: "raise_right",
          mouthOpen: 0.3 + 0.6 * Math.abs(Math.sin(t * 13)),
          armOffsetR: [Math.sin(t * 6) * 10, Math.cos(t * 6) * 12], headTilt: -0.05,
        };
      }
      if (t < B.hero_realize + 1.8) {
        return { view: "front", expr: "nervous", armPose: "idle", lookX: Math.sin(t * 4.5) * 0.85, headTilt: Math.sin(t * 3) * 0.05 };
      }
      if (t < B.stubborn_51) {
        const pop = t < B.hero_realize + 2.15 ? Math.sin(clamp01((t - (B.hero_realize + 1.8)) / 0.35) * Math.PI) * 0.09 : 0;
        return { view: "front", expr: "shock", armPose: "idle", sweat: true, squash: pop, breath: Math.sin(t * 7) * 0.6 };
      }
      if (t < B.guards_grab) {
        return {
          view: "front", expr: "sad_plead", armPose: "plead", sweat: true,
          armOffsetL: [Math.sin(t * 9) * 16, Math.cos(t * 9) * 18],
          armOffsetR: [-Math.sin(t * 9) * 16, Math.cos(t * 9) * 18],
          headTilt: Math.sin(t * 6) * 0.06,
        };
      }
      return {
        view: "front", expr: "shock", armPose: "grabbed", sweat: true,
        armOffsetL: [Math.sin(t * 16) * 8, Math.cos(t * 16) * 10],
        armOffsetR: [-Math.sin(t * 16) * 8, -Math.cos(t * 16) * 10],
      };
    }
    if (world === "airlock") {
      if (t < B.oxygen_announce) {
        return { view: "back", armPose: "plead", breath: Math.sin(t * 6) * 0.6, headTilt: Math.sin(t * 2.5) * 0.06 };
      }
      if (t >= B.fist_bang && t < B.count_5) {
        const bang = Math.sin(t * 16);
        return {
          view: "front", expr: "angry_panic", armPose: "plead", sweat: true,
          armOffsetL: [0, bang * 34], armOffsetR: [0, -bang * 34],
          squash: Math.abs(bang) * 0.04,
        };
      }
      return { view: "front", expr: "shock", armPose: "idle", sweat: true, breath: Math.sin(t * 8) * 0.7 };
    }
    // World === "street" (starts at eyes_shut with dreamy bright outdoor haze behind Hero!)
    if (t < B.eyes_open) {
      return {
        view: "front", expr: "eyes_closed", armPose: "idle", sweat: t < B.nothing_happens,
        breath: Math.sin(t * 4.5) * 0.65, headTilt: Math.sin(t * 1.8) * 0.03,
      };
    }
    if (t < B.street_sky) {
      const pop = t < B.eyes_open + 0.28 ? Math.sin(clamp01((t - B.eyes_open) / 0.28) * Math.PI) * 0.09 : 0;
      return { view: "front", expr: "shock", armPose: "idle", squash: pop, breath: Math.sin(t * 3) * 0.4 };
    }
    return {
      view: "front", expr: "shock", armPose: "idle",
      lookX: Math.sin(t * 1.6) * 0.65, lookY: t < B.street_cars ? -0.7 : 0,
      breath: Math.sin(t * 2.5) * 0.35, headTilt: Math.sin(t * 1.2) * 0.04,
    };
  })();
  cards.hero.update(heroOpts);

  // Commander (PROFILE typing rapidly at desk during terminal scene!)
  const cmdIsTyping = t >= B.cmd_terminal && t < B.access_denied;
  cards.cmd.update({
    view: cmdIsTyping ? "profile" : "front",
    facing: 1,
    expr: t >= B.access_denied && t < B.timer_2min ? "shock" : t >= B.bunker_return ? "shock" : t >= B.commander_enter && t < B.guards_scan ? "talking" : "suspicious",
    armPose: cmdIsTyping ? "plead" : t >= B.commander_enter && t < B.guards_scan ? "point" : "hips",
    mouthOpen: 0.35 + 0.55 * Math.abs(Math.sin(t * 13)),
    armOffsetL: cmdIsTyping ? [38, 42 + Math.sin(t * 28) * 14] : [0, 0],
    armOffsetR: cmdIsTyping ? [48, 42 - Math.sin(t * 28) * 14] : [0, 0],
    blink: frame % 71 >= 67,
    breath: Math.sin(t * 2.5) * 0.35,
  });

  // Guards (walking patrol or grabbing Hero)
  const gWalk = t >= B.guards_scan && t < B.scan_board ? (t * 2.2) % 1 : 0;
  cards.guard1.update({ view: "front", expr: "suspicious", armPose: "idle", walkPhase: gWalk, blink: frame % 63 >= 59 });
  cards.guard2.update({ view: "front", expr: "suspicious", armPose: "idle", walkPhase: (gWalk + 0.5) % 1, blink: frame % 79 >= 75 });

  // Scientists choreography across Tinted Window (street) + Observation Lab (lab):
  //  - Tinted window: Sci1 in 3/4 profile holding clipboard on right; Sci2 seated FROM BEHIND at desk on left
  //  - Lab wide (lab_reveal): BOTH seated FROM BEHIND in 3D chairs watching 4 CCTV monitors
  //  - Sci1 close-up (sci_note): Front deadpan half-lidded eyes behind glasses + clipboard & blue pen
  //  - Red button (red_button): Over-the-shoulder Sci2 FROM BEHIND reaching long curved arm onto red button!
  const inTintedWindow = world === "street" && t >= B.tinted_window - 0.5;
  const sciBack = world === "lab" && t < B.sci_note;
  const sciClose = world === "lab" && t >= B.sci_note && t < B.clipboard_write;
  const sciPressing = world === "lab" && t >= B.red_button;
  const btnReach = smoothstep(B.red_button + 0.1, B.red_button + 0.52, t);
  const btnDip = smoothstep(B.red_button + 0.42, B.red_button + 0.62, t) * (1 - smoothstep(B.red_button + 0.95, B.red_button + 1.3, t));

  cards.sci1.update({
    view: inTintedWindow ? "profile" : sciBack ? "back" : "front",
    facing: inTintedWindow ? -1 : 1,
    expr: sciClose || inTintedWindow ? "deadpan" : "neutral",
    armPose: sciBack ? "hips" : "hold_clipboard",
    blink: !sciClose && frame % 68 >= 64,
    breath: Math.sin(t * 1.9) * 0.25,
    headTilt: sciClose ? Math.sin(t * 1.1) * 0.02 : Math.sin(t * 1.1) * 0.035,
  });
  cards.sci2.update({
    view: sciPressing || sciBack || inTintedWindow ? "back" : "front",
    facing: 1,
    expr: "deadpan",
    armPose: sciPressing ? "reach_button" : "hips",
    armOffsetR: sciPressing ? [lerp(-28, 22, btnReach), lerp(-58, 12, btnReach) + btnDip * 26] : [0, 0],
    blink: frame % 83 >= 79,
    breath: Math.sin(t * 2.1 + 1) * 0.25,
    headTilt: sciPressing ? -0.04 : Math.sin(t * 1.3 + 2) * 0.035,
  });

  // Update ALL 19 diverse crowd members independently whenever hall or airlock is visible!
  if (world === "hall" || world === "airlock") {
    const cMood = crowdMoodAt(t);
    HALL_CROWD.forEach((c, idx) => {
      cards.crowd[idx].update(crowdLifeOpts(c.seed, t, frame, cMood));
    });
  }

  // ================================================================ Shared PBR Materials
  const mats = useMemo(() => {
    return {
      corrWall: new THREE.MeshStandardMaterial({ map: pbr.wallCorr.map, roughnessMap: pbr.wallCorr.roughnessMap, roughness: 0.85, metalness: 0.22 }),
      hallWall: new THREE.MeshStandardMaterial({ map: pbr.wallHall.map, roughnessMap: pbr.wallHall.roughnessMap, roughness: 0.82, metalness: 0.2, color: "#98a8a8" }),
      airlockWall: new THREE.MeshStandardMaterial({ map: pbr.wallCorr.map, roughnessMap: pbr.wallCorr.roughnessMap, roughness: 0.8, metalness: 0.25, color: "#783a3e" }),
      floorMat: new THREE.MeshStandardMaterial({ map: pbr.floor.map, roughnessMap: pbr.floor.roughnessMap, roughness: 0.62, metalness: 0.34 }),
      blastDoor: new THREE.MeshStandardMaterial({ map: pbr.blastDoor, roughness: 0.55, metalness: 0.48 }),
      hazard: new THREE.MeshStandardMaterial({ map: pbr.hazard, roughness: 0.6, metalness: 0.15 }),
      pipe: new THREE.MeshStandardMaterial({ color: "#4d3c3c", roughness: 0.45, metalness: 0.62 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: "#222630", roughness: 0.5, metalness: 0.55 }),
      crate: new THREE.MeshStandardMaterial({ color: "#4b4a44", roughness: 0.88, metalness: 0.08 }),
      woodClad: new THREE.MeshStandardMaterial({ map: pbr.wood.map, roughness: 0.82, metalness: 0.05 }),
      officeFacade: new THREE.MeshStandardMaterial({ map: pbr.office, roughness: 0.78, metalness: 0.1 }),
      sidewalk: new THREE.MeshStandardMaterial({ map: pbr.sidewalk, roughness: 0.88, metalness: 0.04 }),
      asphalt: new THREE.MeshStandardMaterial({ map: pbr.asphalt, roughness: 0.9, metalness: 0.05 }),
      treeGreen: new THREE.MeshStandardMaterial({ color: "#3d9c4b", roughness: 0.82 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#6a4834", roughness: 0.9 }),
      carBlue: new THREE.MeshStandardMaterial({ color: "#2859b8", roughness: 0.32, metalness: 0.45 }),
      carGlass: new THREE.MeshStandardMaterial({ color: "#152336", roughness: 0.15, metalness: 0.6 }),
      carWheel: new THREE.MeshStandardMaterial({ color: "#191c22", roughness: 0.85 }),
      labWall: new THREE.MeshStandardMaterial({ map: pbr.wallHall.map, roughness: 0.58, metalness: 0.25, color: "#1d3554" }),
      labFloor: new THREE.MeshStandardMaterial({ map: pbr.floor.map, roughnessMap: pbr.floor.roughnessMap, roughness: 0.28, metalness: 0.45, color: "#1a2f4d" }),
      labDesk: new THREE.MeshStandardMaterial({ color: "#141d2b", roughness: 0.42, metalness: 0.42 }),
      chairBack: new THREE.MeshStandardMaterial({ color: "#0b0f17", roughness: 0.58, metalness: 0.22 }),
      labSkyMat: new THREE.MeshBasicMaterial({ color: "#6ea9e6" }),
      labCloudMat: new THREE.MeshBasicMaterial({ color: "#dcebfa", transparent: true, opacity: 0.65 }),
      lampEmissive: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff4dc"), emissiveIntensity: 2.6, roughness: 0.2 }),
      sirenRed: new THREE.MeshStandardMaterial({ color: "#ff2c24", emissive: new THREE.Color("#ff241c"), emissiveIntensity: 3.2, roughness: 0.2 }),
      redButton: new THREE.MeshStandardMaterial({ color: "#d6221c", emissive: new THREE.Color("#9e120e"), emissiveIntensity: 0.45, roughness: 0.28 }),
      closeupTint: new THREE.MeshBasicMaterial({ color: "#081220", transparent: true, opacity: 0.52, depthWrite: false }),
      orangePortal: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.52, 0.18), toneMapped: false }),
      whiteLight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: false }),
      sunGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.4), toneMapped: false }),
      glass: new THREE.MeshBasicMaterial({ color: "#88c2e8", transparent: true, opacity: 0.16, depthWrite: false }),
      tintedGlass: new THREE.MeshPhysicalMaterial({ color: "#0b1a2e", transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.35 }),
      scanBeam: new THREE.MeshBasicMaterial({ color: "#3ef5a3", transparent: true, opacity: 0.32, depthWrite: false }),
      glowOrange: new THREE.SpriteMaterial({ map: pbr.glowOrange, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }),
      glowRed: new THREE.SpriteMaterial({ map: pbr.glowRed, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }),
      glowWhite: new THREE.SpriteMaterial({ map: pbr.glowWhite, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.42 }),
      glowBlue: new THREE.SpriteMaterial({ map: pbr.glowBlue, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.45 }),
      shadowMat: new THREE.MeshBasicMaterial({ map: pbr.shadowTex, transparent: true, depthWrite: false }),
      dustMat: new THREE.MeshBasicMaterial({ color: "#ffd9b3", transparent: true, opacity: 0.36, depthWrite: false }),
      skin3d: new THREE.MeshStandardMaterial({ color: "#f2c6a0", roughness: 0.7 }),
      sleeve3d: new THREE.MeshStandardMaterial({ color: "#edf1f7", roughness: 0.75 }),
    };
  }, [pbr]);

  // Dynamic lighting values (stays teal on bunker_return for 1.25s then SNAPS to crimson!)
  const isRedAlert = (t >= B.alert_trigger && t < B.eyes_shut) || t >= B.bunker_return + 1.25;
  const doorClosed = smoothstep(1.3, B.door_closed + 2.8, t);
  const doorSlideX = lerp(-1.85, 0.0, doorClosed);
  const portalIntensity = Math.max(0.05, (1 - doorClosed) * 14.0);
  mats.glowOrange.opacity = (1 - doorClosed) * 0.85;

  const sirenAngle = t * 5.4;
  const sirenPulse = 0.55 + 0.45 * Math.sin(sirenAngle * 2);
  mats.sirenRed.emissiveIntensity = isRedAlert || world === "corridor" ? 2.4 + sirenPulse * 2.4 : 0.35;
  mats.glowRed.opacity = isRedAlert || t >= 3.8 ? 0.55 + sirenPulse * 0.4 : 0.25;
  mats.redButton.emissiveIntensity = t >= B.red_button + 0.5 && t < B.bunker_return ? 0.85 : 0.4;

  // ================================================================ Camera Choreography (synchronized to B!)
  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK);

  let pos: [number, number, number] = [0, 1.6, 7.2];
  let look: [number, number, number] = [0, 1.7, 0];
  let fov = 44;
  let dofFocus = 4.5;
  let dofCInf = 4.5;

  const heroCorrZ = isRunning ? lerp(-0.75, 1.85, runProgress) : 1.85;
  const heroCorrX = isRunning ? lerp(0.55, 0.0, runProgress) : 0.0;
  const heroBob = isRunning ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.12 : Math.sin(t * 2.5) * 0.015;

  if (world === "corridor") {
    if (t < 4.5) {
      const p = smoothstep(0, 4.5, t);
      pos = [lerp(-0.18, 0.05, p), lerp(1.75, 1.5, p), lerp(7.8, 4.5, p)];
      look = [0, lerp(1.85, 1.52, p), lerp(-0.5, 1.0, p)];
      fov = lerp(46, 40, p);
      dofFocus = Math.max(0.8, pos[2] - heroCorrZ);
      dofCInf = lerp(7.5, 6.0, p);
    } else {
      const p = clamp01((t - 4.5) / (B.hall_screen - 4.5));
      pos = [lerp(0.05, -0.06, p), lerp(1.48, 1.44, p), lerp(4.25, 3.65, p)];
      look = [0, 1.46, 1.85];
      fov = 38;
      dofFocus = pos[2] - 1.85;
      dofCInf = 8.5;
    }
  } else if (world === "hall") {
    if (t < B.alert_trigger) {
      // Shot 3: Over-the-shoulder Hero FROM BEHIND -> push toward 50 PLÄTZE!
      const split = B.hall_screen + 1.3;
      if (t < split) {
        const q = smoothstep(B.hall_screen, split, t);
        pos = [lerp(-0.18, 0.0, q), lerp(1.52, 1.68, q), lerp(4.15, 3.15, q)];
        look = [0, lerp(1.55, 2.05, q), -6.2];
        fov = 45;
        dofFocus = 4.6;
        dofCInf = 3.5;
      } else {
        const q = smoothstep(split, B.alert_trigger, t);
        pos = [0, lerp(2.45, 2.78, q), lerp(1.25, 0.35, q)];
        look = [0, 2.8, -6.2];
        fov = 42;
        dofFocus = pos[2] - -6.1;
        dofCInf = 2.5;
      }
    } else if (t < B.computer_alert) {
      // Shot 4a: Lights flip RED! Shocked Hero & spinning red siren
      const p = clamp01((t - B.alert_trigger) / (B.computer_alert - B.alert_trigger));
      pos = [lerp(0.3, -0.1, p), lerp(1.55, 1.85, p), lerp(3.85, 3.25, p)];
      look = [0, lerp(1.6, 2.25, p), -2.5];
      dofFocus = 2.1;
      dofCInf = 6.5;
    } else if (t < B.turn_to_you) {
      // Shot 4b: Giant red 51 monitor + countdown framed over blurred crowd heads!
      const p = clamp01((t - B.computer_alert) / (B.turn_to_you - B.computer_alert));
      pos = [0, 2.75, lerp(1.1, 0.25, p)];
      look = [0, 2.78, -6.18];
      dofFocus = pos[2] - -6.1;
      dofCInf = 3.5;
    } else if (t < B.turn_to_you + 2.3) {
      // Shot 5a: Crowd turns suspiciously to stare at you
      const p = clamp01((t - B.turn_to_you) / 2.3);
      pos = [lerp(-0.3, 0.3, p), 1.48, lerp(1.75, 1.25, p)];
      look = [0, 1.42, -1.3];
      dofFocus = 2.2;
      dofCInf = 7.5;
    } else if (t < B.show_pass) {
      // Shot 5b: Close-up Hero C nervous + glancing + sweat
      const p = clamp01((t - (B.turn_to_you + 2.3)) / (B.show_pass - (B.turn_to_you + 2.3)));
      pos = [0, 1.48, lerp(3.7, 3.3, p)];
      look = [0, 1.45, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 9.0;
    } else if (t < B.crowd_whisper) {
      // Shot 6a: Hero holds up valid ID pass
      const p = clamp01((t - B.show_pass) / (B.crowd_whisper - B.show_pass));
      pos = [0.22, 1.46, lerp(3.75, 3.25, p)];
      look = [0.18, 1.44, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 8.5;
    } else if (t < B.commander_enter) {
      // Shot 6b: Whispering diverse crowd
      const p = clamp01((t - B.crowd_whisper) / (B.commander_enter - B.crowd_whisper));
      pos = [lerp(-1.2, -0.7, p), 1.46, lerp(1.5, 1.1, p)];
      look = [-1.0, 1.4, -0.8];
      dofFocus = 2.1;
      dofCInf = 8.0;
    } else if (t < B.guards_scan) {
      // Shot 7a: Commander stepping forward under red beacon
      const p = clamp01((t - B.commander_enter) / (B.guards_scan - B.commander_enter));
      pos = [2.6, 1.5, lerp(2.2, 1.65, p)];
      look = [2.6, 1.48, -0.35];
      dofFocus = pos[2] - -0.3;
      dofCInf = 7.5;
    } else if (t < B.scan_board) {
      // Shot 7b: Dynamic pan across guards scanning residents
      const p = clamp01((t - B.guards_scan) / (B.scan_board - B.guards_scan));
      pos = [lerp(-2.4, 2.2, p), 2.05, lerp(1.9, 0.9, p)];
      look = [0, 1.35, -1.8];
      dofFocus = 3.0;
      dofCInf = 4.0;
    } else if (t < B.baffled) {
      // Shot 7c: AUSWEISPRÜFUNG 0->50/50 monitor
      const p = clamp01((t - B.scan_board) / (B.baffled - B.scan_board));
      pos = [-3.2, 1.9, lerp(1.45, 0.95, p)];
      look = [-3.2, 1.9, -2.4];
      dofFocus = pos[2] - -2.35;
      dofCInf = 2.0;
    } else if (t < B.timer_5min) {
      // Shot 8a: Commander & crowd baffled with giant 51 screen behind
      const p = clamp01((t - B.baffled) / (B.timer_5min - B.baffled));
      pos = [lerp(2.4, 2.0, p), 1.55, lerp(2.0, 1.55, p)];
      look = [1.4, 1.65, -2.5];
      dofFocus = 2.1;
      dofCInf = 7.0;
    } else if (t < B.propose_count) {
      // Shot 8b: Red countdown board 04:59
      const p = clamp01((t - B.timer_5min) / (B.propose_count - B.timer_5min));
      pos = [0, 2.8, lerp(1.0, 0.35, p)];
      look = [0, 2.8, -6.18];
      dofFocus = pos[2] - -6.1;
      dofCInf = 2.0;
    } else if (t < B.count_pan) {
      // Shot 9a: Hero raises hand suggesting manual count
      const p = clamp01((t - B.propose_count) / (B.count_pan - B.propose_count));
      pos = [0.1, 1.46, lerp(3.75, 3.3, p)];
      look = [0.05, 1.45, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 8.5;
    } else if (t < B.hero_realize) {
      // Shot 9b: High pan across diverse crowd for manual recount
      const p = clamp01((t - B.count_pan) / (B.hero_realize - B.count_pan));
      pos = [lerp(-1.4, 1.4, p), 3.1, 2.2];
      look = [0, 1.3, -1.8];
      dofFocus = 4.2;
      dofCInf = 0;
    } else if (t < B.stubborn_51) {
      // Shot 9c: Tight Hero close-up -> SHOCK ("genau 50 Menschen!")
      const p = clamp01((t - B.hero_realize) / (B.stubborn_51 - B.hero_realize));
      pos = [0, 1.5, lerp(3.55, 3.0, p)];
      look = [0, 1.48, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 9.5;
    } else if (t < B.cmd_terminal) {
      // Shot 9d: Stubborn red 51 screen
      const p = clamp01((t - B.stubborn_51) / (B.cmd_terminal - B.stubborn_51));
      pos = [0, 2.8, lerp(1.1, 0.35, p)];
      look = [0, 2.8, -6.18];
      dofFocus = pos[2] - -6.1;
      dofCInf = 3.0;
    } else if (t < B.terminal_typing) {
      // Shot 10a: Commander IN PROFILE rapidly typing at terminal!
      const p = clamp01((t - B.cmd_terminal) / (B.terminal_typing - B.cmd_terminal));
      pos = [2.6, 1.55, lerp(1.85, 1.3, p)];
      look = [2.85, 1.45, -1.35];
      dofFocus = 2.6;
      dofCInf = 5.5;
    } else if (t < B.timer_2min) {
      // Shot 10b: Tight on Commander's terminal -> ZUGRIFF VERWEIGERT!
      const p = clamp01((t - B.terminal_typing) / (B.timer_2min - B.terminal_typing));
      pos = [3.2, 1.45, lerp(2.35, 1.85, p)];
      look = [3.2, 1.45, -1.5];
      dofFocus = pos[2] - -1.44;
      dofCInf = 1.5;
    } else if (t < B.crowd_panic) {
      // Shot 11a: Timer 01:58
      const p = clamp01((t - B.timer_2min) / (B.crowd_panic - B.timer_2min));
      pos = [0, 2.75, lerp(0.85, 0.35, p)];
      look = [0, 2.75, -6.18];
      dofFocus = pos[2] - -6.1;
      dofCInf = 2.0;
    } else if (t < B.hero_plead) {
      // Shot 11b: Panicking diverse crowd surging forward!
      const p = clamp01((t - B.crowd_panic) / (B.hero_plead - B.crowd_panic));
      pos = [Math.sin(t * 9) * 0.08, 1.52, lerp(1.45, 0.7, p)];
      look = [0, 1.45, -1.5];
      dofFocus = 1.8;
      dofCInf = 7.5;
    } else if (t < B.guards_grab) {
      // Shot 11c: Hero pleading ("Computerfehler!")
      const p = clamp01((t - B.hero_plead) / (B.guards_grab - B.hero_plead));
      pos = [0, 1.48, lerp(3.65, 3.15, p)];
      look = [0, 1.46, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 8.5;
    } else if (t < B.airlock_glass) {
      // Shot 11d: Two guards grabbing & dragging Hero
      const p = clamp01((t - B.guards_grab) / (B.airlock_glass - B.guards_grab));
      pos = [0, 1.52, lerp(4.1, 3.4, p)];
      look = [0, 1.46, 1.75];
      dofFocus = pos[2] - 1.75;
      dofCInf = 6.0;
    } else if (t < B.final_achtung) {
      // Shot 17a (bunker_return): Wide shot over crowd — screen starts TEAL 50 PLÄTZE then SNAPS RED!
      const p = clamp01((t - B.bunker_return) / (B.final_achtung - B.bunker_return));
      pos = [lerp(-0.35, 0.2, p), 2.15, lerp(2.2, 1.5, p)];
      look = [0, 1.85, -3.5];
      dofFocus = 3.2;
      dofCInf = 4.5;
    } else if (t < B.final_screen) {
      // Shot 17b (final_achtung): Dramatic close-up on horrified bearded resident in foreground!
      const p = clamp01((t - B.final_achtung) / (B.final_screen - B.final_achtung));
      pos = [0.9, 1.52, lerp(1.05, 0.55, p)];
      look = [0.9, 1.48, -0.75];
      dofFocus = pos[2] - -0.75;
      dofCInf = 9.5;
    } else if (t < B.show_49) {
      // Shot 17c (final_screen): Tight close-up on shocked Commander turning toward the monitor!
      const p = clamp01((t - B.final_screen) / (B.show_49 - B.final_screen));
      pos = [2.6, 1.52, lerp(1.5, 1.0, p)];
      look = [2.6, 1.48, -0.3];
      dofFocus = pos[2] - -0.3;
      dofCInf = 9.0;
    } else if (t < B.final_question) {
      // Shot 17d (show_49 -> show_50): Full crimson monitor revealing PLÄTZE – 49 / MENSCHEN – 50!
      const p = clamp01((t - B.show_49) / (B.final_question - B.show_49));
      pos = [0, 2.82, lerp(0.95, 0.25, p)];
      look = [0, 2.82, -6.18];
      dofFocus = pos[2] - -6.1;
      dofCInf = 2.0;
    } else {
      // Shot 17e (final_question -> end): Chilling close-up on terrified residents glancing at each other!
      const p = clamp01((t - B.final_question) / (B.total_dur - B.final_question));
      pos = [lerp(-0.95, -0.55, p), 1.5, lerp(0.95, 0.55, p)];
      look = [-0.95, 1.46, -0.8];
      dofFocus = pos[2] - -0.8;
      dofCInf = 9.5;
    }
  } else if (world === "airlock") {
    if (t < B.oxygen_announce) {
      const p = clamp01((t - B.airlock_glass) / (B.oxygen_announce - B.airlock_glass));
      pos = [lerp(-0.22, 0.18, p), 1.52, lerp(2.55, 1.9, p)];
      look = [0, 1.48, -2.5];
      dofFocus = 3.5;
      dofCInf = 5.5;
    } else if (t < B.fist_bang) {
      const p = clamp01((t - B.oxygen_announce) / (B.fist_bang - B.oxygen_announce));
      pos = [0, 2.85, lerp(3.1, 2.45, p)];
      look = [0, 2.85, -2.8];
      dofFocus = pos[2] - -2.75;
      dofCInf = 2.0;
    } else if (t < B.count_5) {
      const p = clamp01((t - B.fist_bang) / (B.count_5 - B.fist_bang));
      pos = [0, 1.48, lerp(2.55, 2.05, p)];
      look = [0, 1.45, 0.0];
      dofFocus = pos[2] - 0.1;
      dofCInf = 6.5;
    } else if (t < B.count_4) {
      pos = [0, 2.85, 2.35]; look = [0, 2.85, -2.8]; dofFocus = 5.1; dofCInf = 1.5;
    } else if (t < B.count_3) {
      pos = [0, 1.48, 1.85]; look = [0, 1.48, 0.0]; dofFocus = 1.75; dofCInf = 8.5;
    } else if (t < B.airlock_open) {
      pos = [0, 2.85, 2.15]; look = [0, 2.85, -2.8]; dofFocus = 4.9; dofCInf = 1.5;
    } else {
      // Shot 13a (airlock_open): Steel NOTAUSGANG door slides open to bright white daylight!
      const p = clamp01((t - B.airlock_open) / (B.eyes_shut - B.airlock_open));
      pos = [0, 1.75, lerp(3.2, 2.0, p)];
      look = [0, 1.75, -3.0];
      dofFocus = 3.2;
      dofCInf = 3.0;
    }
  } else if (world === "street") {
    if (t < B.eyes_open) {
      // Shot 13b (eyes_shut -> nothing_happens): Tight close-up Hero squeezing eyes shut with soft sunlit street haze behind!
      const p = clamp01((t - B.eyes_shut) / (B.eyes_open - B.eyes_shut));
      pos = [0, 1.6, lerp(-1.8, -2.15, p)];
      look = [0, 1.58, -3.55];
      fov = 38;
      dofFocus = pos[2] - -3.55;
      dofCInf = 13.0;
    } else if (t < B.street_sky) {
      // Shot 13c (eyes_open): Haze clears, Hero pops eyes wide open outside wooden doorway!
      const p = clamp01((t - B.eyes_open) / (B.street_sky - B.eyes_open));
      pos = [0, 1.58, lerp(-1.95, -1.55, p)];
      look = [0, 1.52, -3.55];
      fov = 40;
      dofFocus = pos[2] - -3.55;
      dofCInf = 7.0;
    } else if (t < B.street_sun) {
      // Shot 14a (street_sky): STEEP 60° UPWARD TILT between two buildings to DEEP BLUE SKY!
      const p = smoothstep(B.street_sky, B.street_sun, t);
      pos = [0.2, 1.6, 2.5];
      look = [lerp(-0.4, 0.5, p), lerp(11.5, 19.5, p), -5.0];
      fov = 56;
      dofFocus = 18;
      dofCInf = 0;
    } else if (t < B.street_cars) {
      // Shot 14b (street_sun): Pan right onto HUGE GLOWING SUN above building roofline!
      const p = smoothstep(B.street_sun, B.street_cars, t);
      pos = [0.4, 1.6, 2.5];
      look = [lerp(1.2, 2.5, p), lerp(18.0, 21.0, p), -8.5];
      fov = 54;
      dofFocus = 20;
      dofCInf = 0;
    } else if (t < B.no_disaster) {
      // Shot 14c (street_cars): Street level — Hero at doorway while cleanly-scaled blue car zooms past!
      const p = clamp01((t - B.street_cars) / (B.no_disaster - B.street_cars));
      pos = [lerp(-0.4, 0.25, p), 1.72, lerp(4.8, 5.2, p)];
      look = [0, 1.5, -3.0];
      fov = 44;
      dofFocus = 7.8;
      dofCInf = 1.5;
    } else if (t < B.tinted_window) {
      // Shot 14d (no_disaster): Dramatic diagonal elevated street view (just like ref r2c6!)
      const p = smoothstep(B.no_disaster, B.tinted_window, t);
      pos = [lerp(-2.6, -1.6, p), lerp(4.4, 5.1, p), lerp(5.6, 5.2, p)];
      look = [lerp(1.2, 2.0, p), 1.4, -3.5];
      fov = 46;
      dofFocus = 9.0;
      dofCInf = 0;
    } else {
      // Shot 14e (tinted_window): Diagonal glide along wooden facade peering into DARK TINTED LAB WINDOW (ref_88.5 -> ref_90.0!)
      const p = smoothstep(B.tinted_window, B.lab_reveal, t);
      pos = [lerp(2.05, 4.35, p), lerp(1.66, 1.62, p), lerp(1.35, -0.82, p)];
      look = [lerp(4.95, 4.85, p), lerp(1.58, 1.54, p), -5.8];
      fov = lerp(45, 48, p);
      dofFocus = 4.6;
      dofCInf = 1.4;
    }
  } else {
    // world === "lab"
    if (t < B.sci_note) {
      // Shot 15a (lab_reveal): Cinematic 3/4 diagonal wide shot — BOTH seated scientists in foreground chairs + all 4 CCTV screens + sky/building (ref_91.5!)
      const p = clamp01((t - B.lab_reveal) / (B.sci_note - B.lab_reveal));
      pos = [lerp(-0.68, -0.44, p), lerp(1.54, 1.48, p), lerp(4.65, 4.18, p)];
      look = [lerp(0.08, 0.05, p), lerp(1.66, 1.64, p), -3.25];
      fov = 52;
      dofFocus = 6.0;
      dofCInf = 1.4;
    } else if (t < B.clipboard_write) {
      // Shot 15b (sci_note): Tight deadpan close-up Scientist 1 with glasses & full clipboard against softly blurred office/window backdrop (ref_93.2!)
      const p = clamp01((t - B.sci_note) / (B.clipboard_write - B.sci_note));
      pos = [-6.2, 1.18, lerp(2.12, 1.88, p)];
      look = [-6.2, 1.14, 0.0];
      fov = 38;
      dofFocus = pos[2] - 0.0;
      dofCInf = 11.5;
    } else if (t < B.red_button) {
      // Shot 15c (clipboard_write): Crisp 3D Wooden Clipboard with clean dark headroom for top subtitles (ref_95.5!)
      const p = clamp01((t - B.clipboard_write) / (B.red_button - B.clipboard_write));
      pos = [-11.5, 1.78, lerp(1.18, 0.96, p)];
      look = [-11.5, 1.78, -2.0];
      fov = 42;
      dofFocus = pos[2] - -1.98;
      dofCInf = 0.8;
    } else {
      // Shot 16 (red_button): Over-the-shoulder shot past Scientist 2's back/ear + curved white arm pressing RED BUTTON in front of full REC monitor (ref_97.5!)
      const p = clamp01((t - B.red_button) / (B.bunker_return - B.red_button));
      pos = [lerp(5.52, 5.62, p), lerp(1.38, 1.34, p), lerp(0.85, 0.65, p)];
      look = [6.28, 1.24, -2.1];
      fov = 46;
      dofFocus = 2.2;
      dofCInf = 2.0;
    }
  }

  const [sx, sy] = impactShake(t, frame);
  cam.fov = fov;
  cam.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  cam.lookAt(look[0] + sx * 0.3, look[1] + sy * 0.3, look[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Dynamic prop motion
  const airlockDoorOpen = smoothstep(B.airlock_open, B.eyes_shut - 0.15, t);
  const carX = lerp(-11, 12, clamp01((t - B.street_cars) / 2.2));
  const buttonPress = smoothstep(B.red_button + 0.35, B.red_button + 0.6, t) * (1 - smoothstep(B.red_button + 0.95, B.red_button + 1.35, t));
  const guardDragOffset = t >= B.guards_grab && t < B.airlock_glass ? smoothstep(B.guards_grab, B.airlock_glass - 0.15, t) * 0.45 : 0;
  const heroShakeX = t >= B.fist_bang && t < B.count_5 ? Math.sin(t * 45) * 0.05 : 0;

  return (
    <>
      {/* ============================================================ WORLD 1: ENTRY CORRIDOR */}
      {world === "corridor" && (
        <>
          <color attach="background" args={["#1c0708"]} />
          <fog attach="fog" args={["#1c0708", 5.5, 19]} />

          <ambientLight intensity={0.28} color="#4d2626" />
          <hemisphereLight args={["#993d2b", "#140e12", 0.55]} />
          <pointLight position={[0, 3.8, 2.5]} intensity={4.5} distance={10} decay={2} color="#ffdfb3" castShadow />
          <pointLight position={[0.4, 1.7, -0.4]} intensity={portalIntensity} distance={12} decay={1.8} color="#ff782b" castShadow />
          <pointLight
            position={[Math.sin(sirenAngle) * 1.4, 3.55, 1.6 + Math.cos(sirenAngle) * 0.8]}
            intensity={t >= 3.8 ? 9.5 + sirenPulse * 7.0 : 4.5}
            distance={11}
            decay={1.8}
            color="#ff241c"
          />

          <mesh position={[0, 0, 2.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMat} receiveShadow>
            <planeGeometry args={[5.4, 16]} />
          </mesh>
          <mesh position={[0, 4.4, 2.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.corrWall}>
            <planeGeometry args={[5.4, 16]} />
          </mesh>
          <mesh position={[-2.5, 2.2, 2.5]} rotation={[0, Math.PI / 2, 0]} material={mats.corrWall} receiveShadow>
            <planeGeometry args={[16, 4.5]} />
          </mesh>
          <mesh position={[2.5, 2.2, 2.5]} rotation={[0, -Math.PI / 2, 0]} material={mats.corrWall} receiveShadow>
            <planeGeometry args={[16, 4.5]} />
          </mesh>
          {[-2.25, 2.25].map((px) =>
            [3.65, 3.92].map((py) => (
              <mesh key={`${px}-${py}`} position={[px, py, 2.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipe}>
                <cylinderGeometry args={[0.07, 0.07, 14, 10]} />
              </mesh>
            ))
          )}
          {[1.4, 4.2, 6.8].map((rz) => (
            <group key={rz} position={[0, 0, rz]}>
              <mesh position={[-2.35, 2.2, 0]} material={mats.darkSteel}><boxGeometry args={[0.22, 4.4, 0.25]} /></mesh>
              <mesh position={[2.35, 2.2, 0]} material={mats.darkSteel}><boxGeometry args={[0.22, 4.4, 0.25]} /></mesh>
              <mesh position={[0, 4.22, 0]} material={mats.darkSteel}><boxGeometry args={[4.9, 0.26, 0.28]} /></mesh>
            </group>
          ))}
          <mesh position={[1.75, 0.65, 5.4]} material={mats.crate} castShadow receiveShadow>
            <boxGeometry args={[1.1, 1.3, 1.1]} />
          </mesh>

          <group position={[0, 0, 0]}>
            <mesh position={[-1.95, 2.2, 0]} material={mats.corrWall}><boxGeometry args={[1.5, 4.6, 0.5]} /></mesh>
            <mesh position={[1.95, 2.2, 0]} material={mats.corrWall}><boxGeometry args={[1.5, 4.6, 0.5]} /></mesh>
            <mesh position={[0, 3.85, 0]} material={mats.corrWall}><boxGeometry args={[5.4, 1.3, 0.5]} /></mesh>
            <mesh position={[-1.24, 1.62, 0.08]} material={mats.darkSteel}><boxGeometry args={[0.14, 3.25, 0.58]} /></mesh>
            <mesh position={[1.24, 1.62, 0.08]} material={mats.darkSteel}><boxGeometry args={[0.14, 3.25, 0.58]} /></mesh>
            <mesh position={[0, 3.16, 0.28]} material={mats.hazard}><boxGeometry args={[2.56, 0.24, 0.1]} /></mesh>
            <mesh position={[0, 0.05, 0.28]} material={mats.hazard}><boxGeometry args={[2.56, 0.1, 0.24]} /></mesh>
            <mesh position={[0, 3.62, 0.29]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.1, 0.44]} />
              <meshBasicMaterial map={screens.bunkerSign.tex} toneMapped={false} />
            </mesh>
            <mesh position={[0, 4.08, 0.55]} material={mats.darkSteel}><cylinderGeometry args={[0.16, 0.18, 0.22, 14]} /></mesh>
            <mesh position={[0, 3.94, 0.55]} material={mats.lampEmissive}><sphereGeometry args={[0.13, 14, 14]} /></mesh>
            <sprite position={[0, 3.94, 0.55]} scale={[1.4, 1.4, 1]} material={mats.glowWhite} onUpdate={(m) => m.layers.set(NOINK)} />
            <mesh position={[1.25, 3.62, 0.42]} material={mats.sirenRed}><cylinderGeometry args={[0.12, 0.16, 0.24, 16]} /></mesh>
            <sprite position={[1.25, 3.62, 0.52]} scale={[1.8 + sirenPulse * 0.7, 1.8 + sirenPulse * 0.7, 1]} material={mats.glowRed} onUpdate={(m) => m.layers.set(NOINK)} />
            <sprite position={[-1.18, 3.62, 0.48]} scale={[1.1, 1.1, 1]} material={mats.glowRed} onUpdate={(m) => m.layers.set(NOINK)} />
            <mesh position={[0, 1.65, -0.55]} material={mats.orangePortal} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[2.6, 3.3]} /></mesh>
            <sprite position={[0.15, 1.6, 0.25]} scale={[3.8, 3.8, 1]} material={mats.glowOrange} onUpdate={(m) => m.layers.set(NOINK)} />
            <mesh position={[doorSlideX, 1.62, 0.12]} material={mats.blastDoor} castShadow receiveShadow><boxGeometry args={[2.38, 3.18, 0.22]} /></mesh>
          </group>

          {DUST_MOTES.map((d, idx) => (
            <mesh key={idx} position={[d.x + Math.sin(t * d.sp + idx) * 0.15, d.y + Math.cos(t * d.sp * 0.8 + idx) * 0.12, d.z]} material={mats.dustMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <circleGeometry args={[d.s, 8]} />
            </mesh>
          ))}

          <mesh position={[heroCorrX, 0.015, heroCorrZ]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.25, 0.55]} />
          </mesh>
          <mesh position={[heroCorrX, 0.96 + heroBob, heroCorrZ]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.18, 1.96]} />
          </mesh>
        </>
      )}

      {/* ============================================================ WORLD 2: PBR MAIN BUNKER HALL */}
      {world === "hall" && (
        <>
          <color attach="background" args={[isRedAlert ? "#19070a" : "#0a1518"]} />
          <fog attach="fog" args={[isRedAlert ? "#1c080c" : "#0a1518", 8, 24]} />

          <ambientLight intensity={0.3} color={isRedAlert ? "#5c2529" : "#3b5e66"} />
          <hemisphereLight args={[isRedAlert ? "#8c383a" : "#5e8a94", "#0f1518", 0.65]} />
          <pointLight
            position={[0, 2.8, -4.6]}
            intensity={isRedAlert ? 11 + sirenPulse * 5 : 9.0}
            distance={16}
            decay={1.7}
            color={isRedAlert ? "#ff3830" : "#58eaf0"}
          />
          <pointLight position={[-1.6, 4.1, -1.0]} intensity={isRedAlert ? 3.5 : 5.0} distance={11} decay={2} color={isRedAlert ? "#ff998a" : "#e8f3ff"} />
          <pointLight position={[1.6, 4.1, -2.5]} intensity={isRedAlert ? 3.5 : 5.0} distance={11} decay={2} color={isRedAlert ? "#ff998a" : "#e8f3ff"} />
          <pointLight position={[0.0, 3.8, 1.8]} intensity={4.0} distance={10} decay={2} color={isRedAlert ? "#ffd0c4" : "#dcebff"} />

          <mesh position={[0, 0, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMat} receiveShadow><planeGeometry args={[11, 18]} /></mesh>
          <mesh position={[0, 4.7, -1.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.hallWall}><planeGeometry args={[11, 18]} /></mesh>
          <mesh position={[0, 2.4, -6.5]} material={mats.hallWall}><boxGeometry args={[11, 5.2, 0.4]} /></mesh>
          <mesh position={[-4.6, 2.4, -1.5]} material={mats.hallWall}><boxGeometry args={[0.4, 5.2, 16]} /></mesh>
          <mesh position={[4.6, 2.4, -1.5]} material={mats.hallWall}><boxGeometry args={[0.4, 5.2, 16]} /></mesh>

          {/* Receding rows of glowing ceiling fixtures */}
          {[-4.6, -2.6, -0.6, 1.4].map((lz) =>
            [-2.4, 0.0, 2.4].map((lx) => (
              <group key={`${lx}-${lz}`} position={[lx, 4.55, lz]}>
                <mesh material={mats.darkSteel}><cylinderGeometry args={[0.14, 0.16, 0.14, 12]} /></mesh>
                <mesh position={[0, -0.09, 0]} material={isRedAlert && lx === 0 ? mats.sirenRed : mats.lampEmissive}><sphereGeometry args={[0.1, 12, 12]} /></mesh>
                <sprite
                  position={[0, -0.1, 0]}
                  scale={[1.0, 1.0, 1]}
                  material={isRedAlert && lx === 0 ? mats.glowRed : mats.glowWhite}
                  onUpdate={(m) => m.layers.set(NOINK)}
                />
              </group>
            ))
          )}

          {/* Giant Main Bunker Board */}
          <group position={[0, 2.8, -6.18]}>
            <mesh position={[0, 0, -0.1]} material={mats.darkSteel}><boxGeometry args={[2.95, 3.55, 0.16]} /></mesh>
            <mesh position={[0, -1.82, 0.02]} material={mats.hazard}><boxGeometry args={[2.95, 0.16, 0.2]} /></mesh>
            <mesh position={[0, 0, 0.04]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.68, 3.3]} />
              <meshBasicMaterial map={screens.mainBoard.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* Left wall Ausweisprüfung Scan Monitor */}
          <group position={[-3.2, 1.9, -2.4]}>
            <mesh position={[0, 0, -0.09]} material={mats.darkSteel}><boxGeometry args={[1.65, 2.15, 0.14]} /></mesh>
            <mesh position={[0, 0, 0.04]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.48, 1.98]} />
              <meshBasicMaterial map={screens.scanBoard.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* Right side Commander Terminal Desk */}
          <group position={[3.2, 0, -1.6]}>
            <mesh position={[0, 0.55, 0]} material={mats.darkSteel}><boxGeometry args={[1.9, 1.1, 0.9]} /></mesh>
            <mesh position={[0, 1.45, 0.05]} material={mats.darkSteel}><boxGeometry args={[1.45, 1.05, 0.14]} /></mesh>
            <mesh position={[0, 1.45, 0.16]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.32, 0.92]} />
              <meshBasicMaterial map={screens.terminal.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* 19 Diverse Living Crowd Residents (each with contact shadow, independent blinking/glancing/whispering!) */}
          {HALL_CROWD.map((c, idx) => {
            const cMood = crowdMoodAt(t);
            const bob = cMood === "panic" ? Math.abs(Math.sin(t * 10 + c.seed)) * 0.08 : Math.sin(t * 2.1 + c.seed) * 0.015;
            return (
              <group key={c.seed} position={[c.x, 0, c.z]}>
                <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.05 * c.scale, 0.45 * c.scale]} />
                </mesh>
                <mesh position={[0, 0.94 * c.scale + bob, 0]} material={cards.crowd[idx].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.12 * c.scale, 1.88 * c.scale]} />
                </mesh>
              </group>
            );
          })}

          {/* Commander (stands cleanly in front of terminal desk in profile during Shot 10a!) */}
          <group position={[cmdIsTyping ? 2.32 : 2.6, 0, cmdIsTyping ? -0.82 : -0.3]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.2, 0.5]} />
            </mesh>
            <mesh position={[0, 0.96, 0]} material={cards.cmd.mat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.18, 1.96]} />
            </mesh>
          </group>

          {/* Patrol Guard scanning wristbands */}
          {t >= B.guards_scan && t < B.scan_board && (
            <group position={[lerp(-2.2, 2.0, clamp01((t - B.guards_scan) / (B.scan_board - B.guards_scan))), 0, 0.25]}>
              <mesh position={[0, 0.96, 0]} material={cards.guard1.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.14, 1.9]} />
              </mesh>
              <mesh position={[0.45, 1.15, 0.15]} rotation={[0, 0, -0.2]} material={mats.scanBeam} onUpdate={(m) => m.layers.set(NOINK)}>
                <coneGeometry args={[0.38, 1.1, 12]} />
              </mesh>
            </group>
          )}

          {/* Two Guards grabbing Hero */}
          {t >= B.guards_grab && t < B.airlock_glass && (
            <>
              <mesh position={[-0.78, 0.96, 1.68 + guardDragOffset]} material={cards.guard1.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.15, 1.92]} />
              </mesh>
              <mesh position={[0.78, 0.96, 1.68 + guardDragOffset]} material={cards.guard2.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.15, 1.92]} />
              </mesh>
            </>
          )}

          {/* Hero C in Hall (hidden after being kicked out at bunker_return!) */}
          {t < B.bunker_return && (
            <group position={[0, 0, 1.75 + guardDragOffset]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.25, 0.55]} />
              </mesh>
              <mesh position={[0, 0.96, 0]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.2, 2.0]} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* ============================================================ WORLD 3: PBR AIRLOCK CHAMBER */}
      {world === "airlock" && (
        <>
          <color attach="background" args={[t >= B.eyes_shut ? "#f4f8fc" : "#21070a"]} />
          <fog attach="fog" args={[t >= B.eyes_shut ? "#f4f8fc" : "#21070a", 8, 22]} />

          <ambientLight intensity={t >= B.eyes_shut ? 0.9 : 0.28} color={t >= B.eyes_shut ? "#ffffff" : "#612529"} />
          <hemisphereLight args={[t >= B.eyes_shut ? "#ffffff" : "#803b3e", "#1c1215", t >= B.eyes_shut ? 1.2 : 0.65]} />
          <pointLight
            position={[0, 3.4, 0.6]}
            intensity={t >= B.eyes_shut ? 1.5 : 8.5 + sirenPulse * 4.5}
            distance={12}
            decay={1.8}
            color="#ff332b"
          />

          {t < B.eyes_shut && (
            <>
              <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMat} receiveShadow><planeGeometry args={[8, 10]} /></mesh>
              <mesh position={[-2.6, 2.2, 0]} material={mats.airlockWall}><boxGeometry args={[0.4, 5.0, 10]} /></mesh>
              <mesh position={[2.6, 2.2, 0]} material={mats.airlockWall}><boxGeometry args={[0.4, 5.0, 10]} /></mesh>

              {t < B.oxygen_announce ? (
                <>
                  <mesh position={[0, 0.42, -1.8]} material={mats.airlockWall}><boxGeometry args={[5.4, 0.85, 0.3]} /></mesh>
                  <mesh position={[0, 3.25, -1.8]} material={mats.airlockWall}><boxGeometry args={[5.4, 1.5, 0.3]} /></mesh>
                  <mesh position={[0, 1.68, -1.8]} material={mats.glass} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[4.8, 1.85]} /></mesh>
                  {[-1.3, -0.45, 0.45, 1.3].map((x, idx) => (
                    <mesh key={x} position={[x, 1.05, -2.75 - (idx % 2) * 0.22]} material={cards.crowd[idx].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                      <planeGeometry args={[1.15, 1.92]} />
                    </mesh>
                  ))}
                </>
              ) : (
                <>
                  <mesh position={[0, 2.2, -3.5]} material={mats.whiteLight} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[5.2, 4.8]} /></mesh>
                  <mesh position={[-2.1, 2.2, -3.1]} material={mats.airlockWall}><boxGeometry args={[1.8, 5.0, 0.35]} /></mesh>
                  <mesh position={[2.1, 2.2, -3.1]} material={mats.airlockWall}><boxGeometry args={[1.8, 5.0, 0.35]} /></mesh>
                  <mesh position={[0, 3.9, -3.1]} material={mats.airlockWall}><boxGeometry args={[5.6, 1.5, 0.35]} /></mesh>
                  <mesh position={[lerp(0, 2.35, airlockDoorOpen), 1.65, -2.95]} material={mats.blastDoor}><boxGeometry args={[2.5, 3.3, 0.24]} /></mesh>
                  <mesh position={[0, 3.55, -2.85]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[2.2, 0.48]} />
                    <meshBasicMaterial map={screens.exitSign.tex} toneMapped={false} />
                  </mesh>
                  <mesh position={[0, 2.7, -2.75]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[1.95, 1.14]} />
                    <meshBasicMaterial map={screens.oxygenBoard.tex} toneMapped={false} />
                  </mesh>
                </>
              )}
            </>
          )}

          <mesh position={[heroShakeX, 0.015, 0.1]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.2, 0.5]} />
          </mesh>
          <mesh position={[heroShakeX, 0.96, 0.1]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.18, 1.96]} />
          </mesh>
        </>
      )}

      {/* ============================================================ WORLD 4: PBR SUNNY CITY STREET */}
      {world === "street" && (
        <>
          <color attach="background" args={["#1c75d8"]} />
          <fog attach="fog" args={["#b6d6f5", 32, 95]} />

          <ambientLight intensity={0.58} color="#dceeff" />
          <hemisphereLight args={["#dceeff", "#b5a084", 0.95]} />
          <directionalLight position={[12, 18, 14]} intensity={2.6} color="#fff7e6" castShadow />

          {/* Huge Perfectly Round Glowing Sun Orb + Soft Halo visible in steep upward sky tilt! */}
          <mesh position={[3.2, 22.0, -9.5]} material={mats.sunGlow} onUpdate={(m) => m.layers.set(NOINK)}>
            <sphereGeometry args={[2.1, 24, 24]} />
          </mesh>
          <sprite position={[3.2, 22.0, -9.4]} scale={[12, 12, 1]} material={mats.glowWhite} onUpdate={(m) => m.layers.set(NOINK)} />

          {/* Textured Asphalt Road + Dashed Markings + Concrete Sidewalk Pavers */}
          <mesh position={[0, 0, 1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.asphalt} receiveShadow>
            <planeGeometry args={[42, 7.5]} />
          </mesh>
          {[-6, -2.5, 1, 4.5, 8].map((x) => (
            <mesh key={x} position={[x, 0.02, 1.6]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.6, 0.18]} />
              <meshBasicMaterial color="#f5f5f5" />
            </mesh>
          ))}
          <mesh position={[0, 0.09, -3.5]} material={mats.sidewalk} receiveShadow>
            <boxGeometry args={[42, 0.18, 3.8]} />
          </mesh>

          {/* Ground Floor Warm Wood Cladding SPLIT cleanly around the recessed dark lab window (x: +2.8..+6.8)! */}
          <mesh position={[-2.6, 1.95, -6.1]} material={mats.woodClad} receiveShadow>
            <boxGeometry args={[10.8, 3.6, 3.4]} />
          </mesh>
          <mesh position={[9.4, 1.95, -6.1]} material={mats.woodClad} receiveShadow>
            <boxGeometry args={[5.2, 3.6, 3.4]} />
          </mesh>
          {/* Upper Multi-Story Office Towers with wide sky gap right above center-right! */}
          <mesh position={[-4.2, 8.2, -6.2]} material={mats.officeFacade}>
            <boxGeometry args={[11.2, 9.0, 3.6]} />
          </mesh>
          <mesh position={[9.0, 7.6, -6.2]} material={mats.officeFacade}>
            <boxGeometry args={[6.4, 7.8, 3.6]} />
          </mesh>
          {/* Neighbor building on far right for sky framing */}
          <mesh position={[7.2, 8.5, 6.2]} material={mats.officeFacade}>
            <boxGeometry args={[5.2, 14.0, 4.0]} />
          </mesh>

          {/* Recessed 3D Institute Doorway with Open Door Leaf + Sign + Sidewalk Box */}
          <mesh position={[0, 1.5, -4.38]} material={mats.darkSteel}><boxGeometry args={[1.5, 2.7, 0.12]} /></mesh>
          <mesh position={[-0.78, 1.5, -3.95]} rotation={[0, 0.55, 0]} material={mats.darkSteel} castShadow>
            <boxGeometry args={[0.1, 2.65, 1.25]} />
          </mesh>
          <mesh position={[-1.72, 1.85, -4.36]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.15, 0.64]} />
            <meshBasicMaterial map={screens.instituteSign.tex} />
          </mesh>
          <mesh position={[-3.3, 0.52, -3.6]} material={mats.crate} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.68, 0.72]} />
          </mesh>

          {/* TRUE RECESSED DARK TINTED OBSERVATION WINDOW (x = 4.8, open top skylight showing office building + sky like ref_88.5/90.0!) */}
          <group position={[4.8, 0.18, -4.4]}>
            {/* Deep dark navy lab room interior (open top skylight above y=2.65 so daylight office building + blue sky shine above!) */}
            <mesh position={[0, 1.32, -2.9]} material={mats.labWall}><boxGeometry args={[4.4, 2.65, 0.18]} /></mesh>
            <mesh position={[0, 0.02, -1.45]} rotation={[-Math.PI / 2, 0, 0]} material={mats.labFloor}><planeGeometry args={[4.4, 3.0]} /></mesh>
            <mesh position={[-2.12, 1.32, -1.45]} material={mats.labWall}><boxGeometry args={[0.16, 2.65, 3.0]} /></mesh>
            <mesh position={[2.12, 1.32, -1.45]} material={mats.labWall}><boxGeometry args={[0.16, 2.65, 3.0]} /></mesh>

            {/* Distant neighboring office facade visible ABOVE the dark navy wall through the upper window! */}
            <mesh position={[0.45, 5.2, -7.8]} material={mats.officeFacade}><boxGeometry args={[6.5, 7.6, 1.0]} /></mesh>

            {/* Interior Control Desk + Dark Monitors + Tiny Red Button on left side */}
            <mesh position={[-0.78, 0.45, -2.35]} material={mats.labDesk}><boxGeometry args={[2.1, 0.9, 0.85]} /></mesh>
            <mesh position={[-1.08, 1.62, -2.74]} material={mats.darkSteel}><boxGeometry args={[1.1, 0.68, 0.08]} /></mesh>
            <mesh position={[-1.25, 1.12, -2.42]} material={mats.darkSteel}><boxGeometry args={[0.72, 0.45, 0.08]} /></mesh>
            <mesh position={[-0.45, 1.12, -2.42]} material={mats.darkSteel}><boxGeometry args={[0.68, 0.45, 0.08]} /></mesh>
            <mesh position={[-0.78, 0.94, -2.18]} material={mats.redButton}><cylinderGeometry args={[0.075, 0.085, 0.06, 14]} /></mesh>

            {/* Scientist #2 seated FROM BEHIND in 3D office chair at desk (left, ref_90.0!) */}
            <group position={[-0.72, 0, -1.55]}>
              <mesh position={[0, 0.72, 0]} material={cards.sci2.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
              <mesh position={[0, 0.64, 0.08]} material={mats.chairBack}><boxGeometry args={[0.56, 0.66, 0.09]} /></mesh>
              <mesh position={[0, 0.34, 0.02]} material={mats.chairBack}><boxGeometry args={[0.62, 0.08, 0.46]} /></mesh>
              <mesh position={[0, 0.16, 0.02]} material={mats.darkSteel}><cylinderGeometry args={[0.035, 0.035, 0.34, 10]} /></mesh>
            </group>

            {/* Scientist #1 standing in 3/4 PROFILE holding clipboard on right (ref_88.5 & ref_90.0!) */}
            <mesh position={[0.92, 0.84, -1.25]} material={cards.sci1.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.98, 1.66]} /></mesh>

            {/* Subtle cool blue glow inside room + dark specular floor pool */}
            <pointLight position={[-0.3, 1.6, -1.2]} intensity={6.5} distance={7.5} color="#72b8ff" />
            <mesh position={[-0.6, 0.04, -1.1]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.4, 1.6]} />
              <meshBasicMaterial map={pbr.glowBlue} blending={THREE.AdditiveBlending} transparent opacity={0.38} depthWrite={false} />
            </mesh>

            {/* Subtle tinted glass pane + crisp black architectural window frame & wide unobstructed showcase pane! */}
            <mesh position={[0, 1.62, 0.02]} material={mats.tintedGlass} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[3.95, 3.05]} /></mesh>
            <mesh position={[0, 3.16, 0.06]} material={mats.darkSteel}><boxGeometry args={[4.18, 0.16, 0.18]} /></mesh>
            <mesh position={[0, 0.12, 0.06]} material={mats.darkSteel}><boxGeometry args={[4.18, 0.16, 0.18]} /></mesh>
            <mesh position={[-2.02, 1.64, 0.06]} material={mats.darkSteel}><boxGeometry args={[0.16, 3.18, 0.18]} /></mesh>
            <mesh position={[2.02, 1.64, 0.06]} material={mats.darkSteel}><boxGeometry args={[0.16, 3.18, 0.18]} /></mesh>
            <mesh position={[1.45, 1.64, 0.06]} material={mats.darkSteel}><boxGeometry args={[0.12, 3.08, 0.14]} /></mesh>
          </group>

          {/* Trees (right tree shifted left to x=1.55 so it never intrudes on tinted window glide!) */}
          {[-4.6, 1.55].map((tx) => (
            <group key={tx} position={[tx, 0.18, -2.55]}>
              <mesh position={[0, 1.0, 0]} material={mats.trunk} castShadow><cylinderGeometry args={[0.14, 0.18, 2.0, 10]} /></mesh>
              <mesh position={[0, 2.45, 0]} material={mats.treeGreen} castShadow><sphereGeometry args={[0.92, 16, 16]} /></mesh>
            </group>
          ))}

          {/* Cleanly-scaled Passing 3D Blue Car (well proportioned on asphalt road!) */}
          <group position={[carX, 0.32, 0.7]} scale={[0.72, 0.72, 0.72]}>
            <mesh position={[0, 0.25, 0]} material={mats.carBlue} castShadow><boxGeometry args={[3.1, 0.85, 1.45]} /></mesh>
            <mesh position={[-0.15, 0.9, 0]} material={mats.carBlue} castShadow><boxGeometry args={[1.7, 0.65, 1.32]} /></mesh>
            <mesh position={[-0.15, 0.9, 0.68]} material={mats.carGlass}><boxGeometry args={[1.4, 0.45, 0.06]} /></mesh>
            {[-0.95, 0.95].map((wx) => (
              <mesh key={wx} position={[wx, -0.1, 0.72]} rotation={[Math.PI / 2, 0, 0]} material={mats.carWheel}>
                <cylinderGeometry args={[0.36, 0.36, 0.2, 16]} />
              </mesh>
            ))}
          </group>

          {/* Stunned Hero C grounded with soft contact shadow */}
          <mesh position={[0, 0.2, -3.55]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.15, 0.5]} />
          </mesh>
          <mesh position={[0, 1.12, -3.55]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.12, 1.88]} />
          </mesh>
        </>
      )}

      {/* ============================================================ WORLD 5: PBR OBSERVATION LAB */}
      {world === "lab" && (
        <>
          <color attach="background" args={["#070f1c"]} />
          <fog attach="fog" args={["#070f1c", 18, 42]} />

          <ambientLight intensity={0.34} color="#5d8ec7" />
          <hemisphereLight args={["#8cbef5", "#0c1422", 0.72]} />
          {/* Blue CCTV monitor spill across wall panels, glossy floor, desk & chairs */}
          <pointLight position={[0.0, 2.5, -1.6]} intensity={9.5} distance={15} decay={1.6} color="#64b8ff" />
          <pointLight position={[-1.5, 1.4, 0.8]} intensity={4.5} distance={10} decay={1.8} color="#4d9ef0" />
          <pointLight position={[1.8, 1.5, 0.6]} intensity={4.5} distance={10} decay={1.8} color="#4d9ef0" />
          {/* Warm-neutral fill for Scientist 1 close-up station at x = -6.2 */}
          <pointLight position={[-6.2, 2.2, 2.2]} intensity={6.5} distance={8} decay={1.8} color="#e8eef7" />
          {/* Focused desk light for Over-the-Shoulder Red Button station at x = 6.2 */}
          <pointLight position={[6.2, 2.3, -0.4]} intensity={4.8} distance={8} decay={1.8} color="#6eaef0" />
          <pointLight position={[6.45, 1.38, -1.55]} intensity={1.4} distance={3.5} decay={2} color="#ff3b30" />

          {/* ======================== STATION A: MAIN 3/4 DIAGONAL OBSERVATION LAB (ref_91.5!) ======================== */}
          {/* Daylight blue sky + soft clouds + neighboring office building visible ABOVE the dark navy lab wall! */}
          <mesh position={[0.4, 6.2, -9.5]} material={mats.labSkyMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[18, 8.5]} />
          </mesh>
          <mesh position={[-1.4, 5.8, -9.2]} material={mats.labCloudMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <circleGeometry args={[1.6, 20]} />
          </mesh>
          <mesh position={[0.2, 5.1, -9.2]} material={mats.labCloudMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <circleGeometry args={[1.3, 20]} />
          </mesh>
          <mesh position={[3.35, 5.8, -6.8]} material={mats.officeFacade}>
            <boxGeometry args={[3.4, 6.2, 2.2]} />
          </mesh>

          {/* Glossy dark navy lab floor + dramatic blue reflected light pools! */}
          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.labFloor} receiveShadow>
            <planeGeometry args={[12, 12]} />
          </mesh>
          <mesh position={[0.2, 0.02, -0.1]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[5.4, 3.2]} />
            <meshBasicMaterial map={pbr.glowBlue} blending={THREE.AdditiveBlending} transparent opacity={0.42} depthWrite={false} />
          </mesh>
          <mesh position={[1.45, 0.025, 0.65]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[3.4, 2.4]} />
            <meshBasicMaterial map={pbr.glowBlue} blending={THREE.AdditiveBlending} transparent opacity={0.34} depthWrite={false} />
          </mesh>

          {/* Dark Navy Paneled Monitor Wall — stops cleanly at y = 4.18m so blue sky & office tower show above! */}
          <mesh position={[0.1, 2.09, -3.45]} material={mats.labWall}><boxGeometry args={[9.2, 4.18, 0.36]} /></mesh>
          {/* Crisp dark architectural wall panel seams */}
          {[-2.4, -1.2, 0.0, 1.2, 2.4, 3.6].map((sx) => (
            <mesh key={sx} position={[sx, 2.09, -3.26]} material={mats.darkSteel}><boxGeometry args={[0.025, 4.16, 0.02]} /></mesh>
          ))}
          {[1.3, 2.5, 3.55].map((sy) => (
            <mesh key={sy} position={[0.1, sy, -3.26]} material={mats.darkSteel}><boxGeometry args={[9.1, 0.025, 0.02]} /></mesh>
          ))}

          {/* Sleek Glowing STUDIE „51“ Header Plaque */}
          <mesh position={[-0.12, 3.68, -3.23]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[2.25, 0.46]} />
            <meshBasicMaterial map={screens.labHeader.tex} toneMapped={false} />
          </mesh>

          {/* Upper Wall Monitors (Large left crowd + bright right street with REAL Hero C!) */}
          <group position={[-1.45, 2.52, -3.22]}>
            <mesh position={[0, 0, -0.05]} material={mats.darkSteel}><boxGeometry args={[2.16, 1.18, 0.09]} /></mesh>
            <mesh position={[0, 0, 0.03]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.04, 1.08]} />
              <meshBasicMaterial map={screens.cctvCrowd.tex} toneMapped={false} />
            </mesh>
          </group>
          <group position={[1.15, 2.54, -3.22]}>
            <mesh position={[0, 0, -0.05]} material={mats.darkSteel}><boxGeometry args={[2.12, 1.16, 0.09]} /></mesh>
            <mesh position={[0, 0, 0.03]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.0, 1.06]} />
              <meshBasicMaterial map={screens.cctvStreet.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* Sleek Dark Control Desk + 2 Standing Desk Monitors + Small Red Button on Right! */}
          <mesh position={[0.25, 0.5, -2.18]} material={mats.labDesk}><boxGeometry args={[6.4, 1.0, 1.28]} /></mesh>
          {/* Desk Monitor Left: KAM 1 · HALLE */}
          <group position={[-0.95, 1.46, -2.42]}>
            <mesh position={[0, 0, -0.05]} material={mats.darkSteel}><boxGeometry args={[1.66, 0.88, 0.08]} /></mesh>
            <mesh position={[0, 0, 0.03]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.56, 0.78]} />
              <meshBasicMaterial map={screens.cctvHall.tex} toneMapped={false} />
            </mesh>
          </group>
          {/* Desk Monitor Right: KAM 3 · SCHLEUSE */}
          <group position={[0.85, 1.46, -2.42]}>
            <mesh position={[0, 0, -0.05]} material={mats.darkSteel}><boxGeometry args={[1.56, 0.88, 0.08]} /></mesh>
            <mesh position={[0, 0, 0.03]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.46, 0.78]} />
              <meshBasicMaterial map={screens.cctvAirlock.tex} toneMapped={false} />
            </mesh>
          </group>
          {/* Red Button Console sitting on right end of desk (continuity to Shot 16!) */}
          <mesh position={[1.45, 1.04, -2.12]} material={mats.darkSteel}><boxGeometry args={[0.42, 0.1, 0.34]} /></mesh>
          <mesh position={[1.45, 1.11, -2.12]} material={mats.redButton}><cylinderGeometry args={[0.1, 0.115, 0.08, 18]} /></mesh>
          <sprite position={[0.1, 2.2, -2.65]} scale={[4.8, 2.8, 1]} material={mats.glowBlue} onUpdate={(m) => m.layers.set(NOINK)} />

          {/* Two Detailed 3D Office Chairs + Seated Scientists FROM BEHIND clearly framed in foreground left & right (ref_91.5!) */}
          {sciBack && (
            <>
              {/* Left Chair — Scientist #1 (grey hair + pale ears + white coat tails peeking cleanly below chair!) */}
              <group position={[-1.12, 0, -0.35]}>
                <mesh position={[0, 1.04, 0]} material={cards.sci1.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.06, 1.78]} /></mesh>
                <mesh position={[0, 0.72, 0.1]} material={mats.chairBack}><boxGeometry args={[0.72, 0.78, 0.12]} /></mesh>
                <mesh position={[0, 0.34, 0.04]} material={mats.chairBack}><boxGeometry args={[0.78, 0.1, 0.54]} /></mesh>
                <mesh position={[0, 0.16, 0.04]} material={mats.darkSteel}><cylinderGeometry args={[0.045, 0.045, 0.34, 12]} /></mesh>
              </group>

              {/* Right Chair — Scientist #2 (dark hair + pale ears + curved arm + white coat tails + pedestal leg!) */}
              <group position={[1.06, 0, -0.82]}>
                <mesh position={[0, 1.06, 0]} material={cards.sci2.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.06, 1.78]} /></mesh>
                <mesh position={[0, 0.72, 0.1]} material={mats.chairBack}><boxGeometry args={[0.7, 0.76, 0.12]} /></mesh>
                <mesh position={[0, 0.35, 0.04]} material={mats.chairBack}><boxGeometry args={[0.76, 0.1, 0.52]} /></mesh>
                <mesh position={[0, 0.16, 0.04]} material={mats.darkSteel}><cylinderGeometry args={[0.045, 0.045, 0.34, 12]} /></mesh>
              </group>
            </>
          )}

          {/* ======================== STATION B: SCIENTIST #1 CLOSE-UP (x = -6.2, ref_93.2!) ======================== */}
          <group position={[-6.2, 0, 0]}>
            {/* Softly blurred tinted-window + neighboring building + street backdrop behind Scientist #1 (matte tint — zero light bulb hotspot!) */}
            <mesh position={[0, 1.8, -3.6]} material={mats.officeFacade}><boxGeometry args={[6.4, 5.2, 0.2]} /></mesh>
            <mesh position={[0, 1.6, -2.5]} material={mats.closeupTint} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[5.5, 4.6]} /></mesh>
            <mesh position={[-0.75, 1.8, -2.3]} material={mats.darkSteel}><boxGeometry args={[0.1, 4.4, 0.1]} /></mesh>
            <mesh position={[0, 1.05, -2.3]} material={mats.darkSteel}><boxGeometry args={[5.5, 0.12, 0.1]} /></mesh>
            {/* Crisp Scientist #1 front card (deadpan eyes behind glasses + layered lab coat + clipboard & blue pen!) */}
            {sciClose && (
              <mesh position={[0, 0.96, 0]} material={cards.sci1.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.22, 2.04]} />
              </mesh>
            )}
          </group>

          {/* ======================== STATION C: CLIPBOARD WRITING (x = -11.5, ref_95.5!) ======================== */}
          <group position={[-11.5, 1.62, -2.0]} rotation={[0, 0, 0.025]}>
            {/* Deep dark ambient backing so edges stay clean and dramatic */}
            <mesh position={[0, 0, -0.25]} material={mats.chairBack}><planeGeometry args={[5.0, 6.0]} /></mesh>
            <mesh position={[0, 0, 0.02]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.42, 1.86]} />
              <meshBasicMaterial map={screens.clipboard.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* ======================== STATION D: OVER-THE-SHOULDER RED BUTTON (x = 6.2, ref_97.5!) ======================== */}
          <group position={[6.2, 0, -1.6]}>
            {/* Dark navy paneled lab wall behind console */}
            <mesh position={[0.4, 2.0, -1.05]} material={mats.labWall}><boxGeometry args={[5.5, 4.5, 0.24]} /></mesh>
            {[-0.6, 0.2, 1.0, 1.8].map((sx) => (
              <mesh key={sx} position={[sx, 2.0, -0.92]} material={mats.darkSteel}><boxGeometry args={[0.025, 4.4, 0.02]} /></mesh>
            ))}
            {/* Control desk top */}
            <mesh position={[0.4, 0.48, -0.15]} material={mats.labDesk}><boxGeometry args={[3.6, 0.96, 1.4]} /></mesh>

            {/* Airlock KAM 3 · SCHLEUSE monitor directly behind the red button (glowing white doorway + ● REC!) */}
            <group position={[0.15, 1.62, -0.68]}>
              <mesh position={[0, 0, -0.05]} material={mats.darkSteel}><boxGeometry args={[1.64, 1.04, 0.1]} /></mesh>
              <mesh position={[0, 0, 0.03]} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.52, 0.92]} />
                <meshBasicMaterial map={screens.cctvAirlock.tex} toneMapped={false} />
              </mesh>
            </group>

            {/* Sleek Black Console Box + Rich Crimson Red Button */}
            <mesh position={[0.38, 1.02, -0.06]} material={mats.chairBack}><boxGeometry args={[0.92, 0.14, 0.62]} /></mesh>
            <mesh position={[0.2, 1.13 - buttonPress * 0.045, -0.06]} material={mats.redButton}><cylinderGeometry args={[0.145, 0.16, 0.09, 22]} /></mesh>

            {/* Over-the-Shoulder Scientist #2 in foreground left (z=0.62 clears desk front edge so full curved arm + hand render cleanly!) */}
            {sciPressing && (
              <group position={[-0.64, 0.18, 0.62]} rotation={[0, -0.14, 0]}>
                <mesh position={[0, 0.96, 0]} material={cards.sci2.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.48, 2.46]} />
                </mesh>
              </group>
            )}
          </group>
        </>
      )}

      {/* Subtle world ink + thin-lens DOF + HDR Bloom + Neutral ToneMap */}
      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: world === "street" ? 3.8 : 2.8, widthFar: 1.7, strength: world === "street" ? 0.85 : 0.7 }}
        bloomIntensity={world === "street" ? 0.48 : 0.6}
        grade={world === "street" ? "day" : "off"}
      />
    </>
  );
};

export const Ep01Bunker: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Blinding white airlock flash transition (peaks right as door opens -> softens into dreamy daylight haze on eyes_shut!)
  const flashPeak = B.eyes_shut;
  const whiteFlash =
    t >= B.airlock_open + 0.7 && t < B.eyes_open
      ? t < flashPeak
        ? smoothstep(B.airlock_open + 0.7, flashPeak, t) * 0.92
        : t < B.nothing_happens
          ? lerp(0.55, 0.36, smoothstep(flashPeak, B.nothing_happens, t))
          : lerp(0.36, 0.0, smoothstep(B.nothing_happens, B.eyes_open, t))
      : 0;

  // Smart subtitle position: move to top safe-zone on tight face close-ups, clipboard writing & full-frame crimson monitors!
  const subTop =
    (t >= 4.5 && t < B.hall_screen) ||
    (t >= B.turn_to_you + 2.3 && t < B.crowd_whisper) ||
    (t >= B.hero_realize && t < B.stubborn_51) ||
    (t >= B.hero_plead && t < B.airlock_glass) ||
    (t >= B.clipboard_write && t < B.red_button) ||
    (t >= B.show_49 && t < B.final_question);

  return (
    <AbsoluteFill style={{ background: "#0a1014" }}>
      <Audio src={staticFile("episodes/ep01-bunker/mix.wav")} />

      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.05,
        }}
        camera={{ fov: 44, near: 0.2, far: 140 }}
      >
        <Ep01PbrWorld />
      </ThreeCanvas>

      {whiteFlash > 0.01 && (
        <AbsoluteFill style={{ background: "#ffffff", opacity: whiteFlash }} />
      )}

      {subtitles ? <Subtitles words={WORDS} position={subTop ? "top" : "bottom"} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
