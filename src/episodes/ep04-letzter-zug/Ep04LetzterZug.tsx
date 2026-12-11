import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import { createContactShadowTexture, createGlowSpriteTexture } from "../../engine/pbrTextures";
import { createLiveCharCard } from "../../engine/liveChar";
import { applyKlausWorldShader, setKlausMood, type KlausMood } from "../../engine/klausShade";
import type { ArmPose, CharView, DrawCharOpts, ModernExpr } from "../../engine/modernChar";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep04-letzter-zug/voice/words.json";
import { HERO_CFG, PASSENGERS_CFG } from "./cast";
import {
  B4,
  createEp04Screens,
  paintBrakePlaque,
  paintDoorSign,
  paintOverheadLed,
  paintPhoneNews,
  paintPlatformMonitor,
} from "./screens";

export const EP04_FRAMES = B4.total_frames; // 2853 frames = 95.09s @ 30fps

const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / Math.max(b - a, 1e-6));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// Exact shot boundaries derived directly from active timeline.json beats (millisecond-synced for DE/RU!)
export const S4 = {
  // Act 1: Hook, locked doors, empty cab, jammed brake
  s01_hook_cabin: 0.0,
  s02_led_speed: Math.min(2.6, B4.doors_locked * 0.42),
  s03_doors_locked: B4.doors_locked,
  s04_empty_cab: B4.empty_cab,
  s05_brake_jam: B4.brake_jammed,

  // Act 2: Oblivious passengers + NO REFLECTION visual shock!
  s06_passengers_wide: B4.passengers_turn,
  s07_wave_woman: B4.wave_woman,
  s08_window_approach: B4.window_freeze,
  s09_no_reflection: B4.no_reflection,

  // Act 3: 23:14 phone news, 23:12 clock, smash override, sparks countdown!
  s10_phone_news: B4.phone_news,
  s11_clock_2312: B4.clock_2312,
  s12_epiphany_smash: B4.epiphany_smash,
  s13_sparks_countdown: B4.sparks_scream,

  // Act 4: Halt before rubble, 6 escape, doors slam, monitor rewrites, empty reflection!
  s14_rubble_stop: B4.train_stops,
  s15_doors_escape: B4.doors_escape,
  s16_doors_shut: B4.doors_shut,
  s17_monitor_rewrite: B4.platform_monitor,
  s18_final_reflection: B4.final_window,
};

const IMPACT_TIMES = [
  B4.doors_locked + 0.1,
  B4.brake_jammed + 0.85,
  B4.epiphany_smash + 3.45,
  B4.count_5,
  B4.count_4,
  B4.count_3,
  B4.doors_shut + 1.1,
];

function impactShake(t: number, frame: number): [number, number] {
  let amp = 0;
  for (const ti of IMPACT_TIMES) {
    const dt = t - ti;
    if (dt >= 0 && dt < 0.24) {
      amp = Math.max(amp, (1 - dt / 0.24) ** 2 * 0.085);
    }
  }
  if (t >= B4.sparks_scream && t < B4.train_stops) {
    amp = Math.max(amp, 0.038);
  }
  if (amp <= 0) return [0, 0];
  const sign = frame % 2 === 0 ? 1 : -1;
  return [sign * amp, ((frame % 3) - 1) * amp * 0.55];
}

// Deterministic floating dust motes
const DUST_MOTES = Array.from({ length: 28 }, (_, i) => ({
  x: (((i * 73) % 100) / 100 - 0.5) * 3.2,
  y: 0.4 + (((i * 41) % 100) / 100) * 2.3,
  z: -3.8 + (((i * 29) % 100) / 100) * 7.8,
  sp: 0.22 + (i % 5) * 0.09,
}));

// Deterministic braking sparks
const SPARKS = Array.from({ length: 34 }, (_, i) => ({
  seed: i * 17.3 + 3.1,
  side: i % 2 === 0 ? -1 : 1,
  yBase: 0.4 + ((i * 37) % 100) / 100 * 1.9,
  zOff: ((i * 53) % 100) / 100 * 9.0,
  speed: 14 + (i % 5) * 3.5,
}));

// Deterministic glass shards when smashing override box
const GLASS_SHARDS = Array.from({ length: 16 }, (_, i) => ({
  vx: (((i * 31) % 100) / 100 - 0.5) * 2.2 + 0.8,
  vy: 0.6 + (((i * 47) % 100) / 100) * 1.6,
  vz: (((i * 61) % 100) / 100 - 0.5) * 1.8,
  rx: (i % 7) * 0.8,
  ry: (i % 5) * 1.1,
  s: 0.035 + (i % 3) * 0.018,
}));

// Individualized escape timings, sprint speeds, spread-out platform destinations, and survivor personalities (ZERO clone army!)
const ESCAPE_PROFILES: {
  delay: number;
  runDur: number;
  doorZ: number;
  platX: number;
  platZ: number;
  strideHz: number;
  runPose: ArmPose;
  runExpr: ModernExpr;
  survPose: ArmPose;
  survExpr: ModernExpr;
  seed: number;
}[] = [
  { delay: 0.25, runDur: 2.15, doorZ: -0.45, platX: -3.55, platZ: -1.45, strideHz: 3.1, runPose: "idle", runExpr: "shock", survPose: "hips", survExpr: "happy_relief", seed: 11 },
  { delay: 0.60, runDur: 2.35, doorZ: 0.15, platX: -4.25, platZ: -0.65, strideHz: 2.8, runPose: "plead", runExpr: "angry_panic", survPose: "raise_right", survExpr: "talking", seed: 29 },
  { delay: 0.95, runDur: 2.05, doorZ: -0.15, platX: -3.35, platZ: 0.85, strideHz: 3.3, runPose: "hold_both", runExpr: "nervous", survPose: "plead", survExpr: "nervous", seed: 47 },
  { delay: 1.35, runDur: 2.40, doorZ: 0.42, platX: -4.65, platZ: 1.35, strideHz: 2.7, runPose: "idle", runExpr: "shock", survPose: "idle", survExpr: "sad_plead", seed: 63 },
  { delay: 0.45, runDur: 2.25, doorZ: 0.30, platX: -3.85, platZ: 0.15, strideHz: 3.0, runPose: "plead", runExpr: "sad_plead", survPose: "point", survExpr: "talking", seed: 81 },
  { delay: 1.15, runDur: 2.10, doorZ: -0.35, platX: -4.95, platZ: -1.85, strideHz: 3.2, runPose: "idle", runExpr: "nervous", survPose: "hips", survExpr: "nervous", seed: 97 },
];
// 6 seated passengers inside the subway car (x placed right over bench seat front so hips sit ON cushion & bent knees extend into aisle!)
const PASSENGER_SEATS = [
  { x: 1.32, z: -1.65, face: -1 as const }, // 0: Woman hero waves at
  { x: 1.32, z: 0.15, face: -1 as const },  // 1: Man with 23:14 breaking news phone (clear of z=-0.95 reflection window!)
  { x: 1.32, z: 1.35, face: -1 as const },  // 2: Young woman in teal
  { x: 1.32, z: 2.55, face: -1 as const },  // 3: Commuter in olive
  { x: -1.32, z: 1.35, face: 1 as const },  // 4: Woman with bun & glasses
  { x: -1.32, z: 2.65, face: 1 as const },  // 5: Young man in slate
];

/** Klaus-shaded PBR material helper */
function makeKlausMat(
  color: string,
  roughness = 0.84,
  metalness = 0.06,
  extra?: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
  applyKlausWorldShader(mat);
  return mat;
}

const Ep04World: React.FC<{ flatChars?: boolean; thumbnailMode?: boolean }> = ({
  flatChars = true,
  thumbnailMode = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera, scene } = useThree();
  const t = thumbnailMode ? B4.no_reflection + 3.2 : frame / fps;

  // Determine mood per shot & sync Klaus shader uniforms synchronously!
  const isColdShock =
    (t >= S4.s08_window_approach && t < S4.s10_phone_news) ||
    t >= S4.s17_monitor_rewrite;
  const isBrightPlatform = t >= S4.s15_doors_escape && t < S4.s16_doors_shut;
  const isClimaxRed = t >= S4.s12_epiphany_smash && t < S4.s14_rubble_stop;

  const mood: KlausMood = isColdShock
    ? "cold_shock"
    : isBrightPlatform
    ? "living_room"
    : "warm_bunker";
  setKlausMood(mood);

  // Sync FogExp2 per mood
  useMemo(() => {
    scene.fog = new THREE.FogExp2("#151c2b", 0.022);
  }, [scene]);
  if (scene.fog instanceof THREE.FogExp2) {
    scene.fog.color.set(
      isColdShock ? "#11192e" : isBrightPlatform ? "#243044" : isClimaxRed ? "#291418" : "#1c1a24"
    );
    scene.fog.density = isColdShock ? 0.024 : isBrightPlatform ? 0.015 : 0.018;
  }

  // Materials (Klaus painterly world shaders)
  const mats = useMemo(() => {
    const shadowTex = createContactShadowTexture();
    const dustTex = createGlowSpriteTexture(
      "rgba(255, 240, 200, 0.95)",
      "rgba(255, 215, 145, 0.4)",
      "rgba(255, 200, 120, 0.0)"
    );
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    return {
      shadowTex,
      dustTex,
      shadowMat,
      floor: makeKlausMat("#394150", 0.86, 0.08),
      floorStripe: makeKlausMat("#e6b932", 0.72, 0.05),
      wallUpper: makeKlausMat("#d9c8a0", 0.80, 0.04),
      wallLower: makeKlausMat("#546275", 0.76, 0.18),
      ceiling: makeKlausMat("#cfd4dc", 0.82, 0.05),
      metalDark: makeKlausMat("#272e3a", 0.55, 0.35),
      metalRail: makeKlausMat("#c8d0db", 0.32, 0.65),
      seatBlue: makeKlausMat("#2f507a", 0.88, 0.02),
      redBox: makeKlausMat("#c9241e", 0.52, 0.18),
      strapYellow: makeKlausMat("#f0be2e", 0.72, 0.05),
      tunnelWall: makeKlausMat("#252a36", 0.92, 0.02),
      rubble: makeKlausMat("#4a4c54", 0.94, 0.02),
      platformFloor: makeKlausMat("#b9c4d4", 0.84, 0.05),
      platformWall: makeKlausMat("#3b4a62", 0.82, 0.06),
      glassPane: new THREE.MeshPhysicalMaterial({
        color: "#09111c",
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.42,
      }),
      clearGlass: new THREE.MeshStandardMaterial({
        color: "#b8e4ff",
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.32,
      }),
    };
  }, []);

  // Screens pack (painted synchronously every frame!)
  const screens = useMemo(() => createEp04Screens(), []);
  useEffect(() => () => screens.dispose(), [screens]);
  paintOverheadLed(screens, t);
  paintDoorSign(screens, t);
  paintBrakePlaque(screens, t);
  if (t >= S4.s06_passengers_wide && t <= S4.s11_clock_2312 + 0.5) {
    paintPhoneNews(screens, t);
  }
  if (t >= S4.s15_doors_escape) {
    paintPlatformMonitor(screens, t);
  }

  // Live Bézier character cards (Hero + 6 Passengers + 6 Mirrored Reflection Passengers!)
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.25, flatChars);
    const passengers = PASSENGERS_CFG.map((cfg) => createLiveCharCard(cfg, 0.24, flatChars));
    const reflections = PASSENGERS_CFG.map((cfg) => createLiveCharCard(cfg, 0.24, flatChars));
    return { hero, passengers, reflections };
  }, [flatChars]);

  useEffect(() => {
    return () => {
      cards.hero.dispose();
      cards.passengers.forEach((c) => c.dispose());
      cards.reflections.forEach((c) => c.dispose());
    };
  }, [cards]);

  // Train speed & sway dynamics
  const trainSpeed =
    t < B4.sparks_scream
      ? 1.0 + 0.45 * clamp01(t / 12.0)
      : t < B4.train_stops
      ? lerp(1.45, 0.0, smoothstep(B4.sparks_scream, B4.train_stops - 0.15, t))
      : 0.0;

  const cabinSwayX = trainSpeed * (Math.sin(t * 7.8) * 0.024 + Math.sin(t * 13.4) * 0.009);
  const cabinSwayY = trainSpeed * Math.abs(Math.sin(t * 9.5)) * 0.014;
  const strapSwingZ =
    t >= B4.sparks_scream && t < B4.train_stops
      ? -0.52 + Math.sin(t * 16) * 0.14
      : trainSpeed * Math.sin(t * 4.4) * 0.16;

  // Subway sliding door open progress (0 = closed, 1 = wide open)
  const doorOpen =
    t < B4.doors_escape
      ? 0
      : t < B4.doors_shut + 0.85
      ? smoothstep(B4.doors_escape + 0.15, B4.doors_escape + 1.15, t)
      : 1 - smoothstep(B4.doors_shut + 0.85, B4.doors_shut + 1.25, t);

  // Override glass smashed state (synced right to "Du schlägst die Scheibe der Notentriegelung ein")
  const glassSmashed = t >= B4.epiphany_smash + 3.45;
  const smashAge = Math.max(0, t - (B4.epiphany_smash + 3.45));
  const brakeLeverAngle =
    t >= B4.brake_jammed + 0.6 && t < S4.s06_passengers_wide
      ? Math.sin(t * 28) * 0.12 // jammed rattle!
      : glassSmashed
      ? -1.25 * smoothstep(0.1, 0.85, smashAge) // pulled all the way down!
      : 0;

  // Hero world placement, expression, and restrained living-character choreography
  let heroPos: [number, number, number] = [0.0, 0.0, 0.6];
  let heroOpts: DrawCharOpts = { expr: "shock", armPose: "idle", liveTime: t, liveSeed: 1 };
  let heroVisible = true;

  if (t < S4.s02_led_speed) {
    // Shot 1: Hero holding pole / stumbling in speeding car
    heroPos = [0.15 + cabinSwayX * 2, 0.0, -0.8];
    heroOpts = {
      expr: "shock",
      armPose: "plead",
      view: "front",
      facing: 1,
      headTilt: Math.sin(t * 5) * 0.05,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s03_doors_locked) {
    // Shot 2: Hero front CU below overhead LED speed sign!
    heroPos = [0.0, 0.0, -2.55];
    heroOpts = {
      expr: "shock",
      armPose: "plead",
      view: "front",
      lookY: -0.55, // looking UP at LED sign!
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s04_empty_cab) {
    // Shot 3: Hero facing locked left subway doors (profile) then running toward cab
    const runP = smoothstep(B4.doors_locked + 2.4, S4.s04_empty_cab, t);
    heroPos = [lerp(-0.92, -0.25, runP), 0.0, lerp(0.18, -2.0, runP)];
    heroOpts = {
      expr: "angry_panic",
      armPose: runP > 0.1 ? "idle" : "plead",
      view: runP > 0.1 ? "back" : "profile",
      facing: -1,
      walkPhase: runP > 0.08 ? t * 11.5 : 0, // ONLY walk while translating!
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s05_brake_jam) {
    // Shot 4: Hero OTS tucked cleanly into lower-left corner peering into EMPTY driver's cabin!
    heroPos = [-0.62, -0.18, -3.52];
    heroOpts = {
      expr: "shock",
      armPose: "idle",
      view: "back",
      headTilt: 0.04,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s06_passengers_wide) {
    // Shot 5: Hero yanking jammed red emergency brake lever on left wall!
    heroPos = [-1.05, 0.0, -3.05];
    heroOpts = {
      expr: "angry_panic",
      armPose: "reach_button",
      view: "profile",
      facing: -1,
      headTilt: Math.sin(t * 18) * 0.05,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s07_wave_woman) {
    // Shot 6: Hero cleanly behind camera so tracking shot down the seated passenger row has zero foreground obstructions!
    heroPos = [-1.45, 0.0, -3.55];
    heroVisible = false;
  } else if (t < S4.s08_window_approach) {
    // Shot 7: Hero leans in & ACTIVELY WAVES hand briskly back-and-forth right in front of unblinking woman!
    const isWaving = t >= B4.wave_woman + 0.15;
    heroPos = [0.36, 0.0, -1.62];
    heroOpts = {
      expr: isWaving ? "nervous" : "suspicious",
      armPose: isWaving ? "wave" : "plead",
      wavePhase: isWaving ? (t - (B4.wave_woman + 0.15)) * 2.35 : 0,
      bodyLean: isWaving ? 0.05 : 0.02,
      headTilt: isWaving ? Math.sin((t - B4.wave_woman) * 5.0) * 0.04 : 0,
      view: "profile",
      facing: 1,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s09_no_reflection) {
    // Shot 8: Hero freezes and slowly turns to dark glossy window
    heroPos = [0.55, 0.0, -0.95];
    heroOpts = {
      expr: "shock",
      armPose: "idle",
      view: "three_quarter",
      facing: 1,
      lookX: 0.55,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s10_phone_news) {
    // Shot 9: ICONIC NO-REFLECTION SHOT! Hero stands right in front of dark glass, raises hand!
    const raiseHand = t >= B4.no_reflection + 2.5;
    heroPos = [0.85, 0.0, -0.92];
    heroOpts = {
      expr: "shock",
      armPose: raiseHand ? "raise_right" : "idle",
      view: "profile",
      facing: 1,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s11_clock_2312) {
    // Shot 10: Tight macro on phone news (Hero off-frame)
    heroVisible = false;
  } else if (t < S4.s12_epiphany_smash) {
    // Shot 11: Hero snaps head UP to giant overhead LED clock 23:12!
    heroPos = [0.1, 0.0, -2.55];
    heroOpts = {
      expr: "shock",
      armPose: "idle",
      view: "front",
      lookY: -0.65,
      headTilt: -0.04,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s13_sparks_countdown) {
    // Shot 12: Hero smashes override box & pulls lever with full body weight!
    heroPos = [-1.02, 0.0, -3.05];
    heroOpts = {
      expr: "angry_panic",
      armPose: glassSmashed ? "hold_both" : "reach_button",
      view: "profile",
      facing: -1,
      headTilt: glassSmashed ? -0.10 : 0.06,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s14_rubble_stop) {
    // Shot 13: Tight heroic strain CU in red emergency sparks!
    heroPos = [-0.95, 0.0, -3.0];
    heroOpts = {
      expr: "angry_panic",
      armPose: "hold_both",
      view: "front",
      headTilt: Math.sin(t * 20) * 0.04,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s15_doors_escape) {
    // Shot 14: Windshield POV of rubble
    heroVisible = false;
  } else if (t < S4.s16_doors_shut) {
    // Shot 15: Hero watches relieved as 6 passengers rush out onto bright platform!
    const stepP = smoothstep(B4.doors_escape + 3.2, S4.s16_doors_shut, t);
    heroPos = [lerp(0.1, -0.75, stepP), 0.0, lerp(-1.2, -0.1, stepP)];
    heroOpts = {
      expr: "happy_relief",
      armPose: "idle",
      view: "profile",
      facing: -1,
      walkPhase: stepP > 0.05 ? t * 7.5 : 0,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s17_monitor_rewrite) {
    // Shot 16: Doors slam shut RIGHT in front of Hero's face!
    heroPos = [-1.25, 0.0, 0.0];
    heroOpts = {
      expr: t >= B4.doors_shut + 1.0 ? "shock" : "sad_plead",
      armPose: "plead",
      view: "profile",
      facing: -1,
      liveTime: t,
      liveSeed: 1,
    };
  } else if (t < S4.s18_final_reflection) {
    // Shot 17: Hero OTS silhouette looking through glass door at rewriting platform monitor
    heroPos = [-1.32, 0.0, 0.35];
    heroOpts = {
      expr: "shock",
      armPose: "idle",
      view: "profile",
      facing: -1,
      liveTime: t,
      liveSeed: 1,
    };
  } else {
    // Shot 18: Final quiet empty-reflection shot & haunting question!
    heroPos = [0.92, 0.0, -0.92];
    heroOpts = {
      expr: t >= B4.final_question - 0.2 ? "sad_plead" : "nervous",
      armPose: "idle",
      view: "three_quarter",
      facing: 1,
      lookX: 0.4,
      liveTime: t,
      liveSeed: 1,
    };
  }

  if (thumbnailMode) {
    // Dedicated high-CTR Thumbnail Hero pose: shocked + sweat drop raising hand right toward the empty dark window!
    heroPos = [0.68, 0.0, -1.05];
    heroOpts = {
      expr: "shock",
      armPose: "raise_right",
      sweat: true,
      view: "three_quarter",
      facing: 1,
      lookX: 0.45,
      headTilt: -0.04,
      liveTime: 1.2,
      liveSeed: 1,
    };
  }
  cards.hero.update(heroOpts);

  // Update 6 passengers + their mirrored reflections!
  // Individualized staggered escape starts right as doors hiss open (`doors_escape + 0.25s`)!
  const escapeBaseT = B4.doors_escape + 0.20;
  const escaping = t >= escapeBaseT;
  const escapeT = Math.max(0, t - escapeBaseT);

  // ================================================================ Camera Choreography
  let camPos: [number, number, number] = [0.0, 1.55, 3.0];
  let camLook: [number, number, number] = [0.0, 1.45, -2.5];
  let camRoll = 0;
  let dofFocus = 3.2;
  let dofCInf = 0.012;

  if (t < S4.s02_led_speed) {
    // Shot 1 (0.00 - 2.30s): Explosive forward dolly rush down bright swaying subway car!
    const p = smoothstep(0, S4.s02_led_speed, t);
    camPos = [cabinSwayX * 1.4, 1.54 + cabinSwayY, lerp(2.65, 0.85, p)];
    camLook = [0.05, 1.62, -4.2];
    camRoll = cabinSwayX * 1.4;
    dofFocus = 2.8;
  } else if (t < S4.s03_doors_locked) {
    // Shot 2 (2.30 - 5.45s): Full LED sign (140 КМ/Ч · БЕЗ ОСТАНОВОК) + shocked Hero cleanly below!
    const p = smoothstep(S4.s02_led_speed, S4.s03_doors_locked, t);
    camPos = [cabinSwayX, lerp(1.58, 1.66, p), lerp(1.15, 0.55, p)];
    camLook = [0.0, lerp(1.78, 1.92, p), -4.1];
    dofFocus = 3.2;
  } else if (t < S4.s04_empty_cab) {
    // Shot 3 (5.45 - 9.24s): Full locked subway doors + blinking ЗАБЛОКИРОВАНО sign + Hero tugging!
    const p = smoothstep(S4.s03_doors_locked, S4.s04_empty_cab, t);
    camPos = [lerp(1.45, 1.12, p), 1.48, lerp(0.55, 0.05, p)];
    camLook = [-1.85, lerp(1.52, 1.62, p), lerp(-0.02, -0.22, p)];
    dofFocus = 2.6;
  } else if (t < S4.s05_brake_jam) {
    // Shot 4 (9.24 - 13.00s): Clean OTS push right into EMPTY driver's cabin (seat + flashing console clear!)
    const p = smoothstep(S4.s04_empty_cab, S4.s05_brake_jam, t);
    camPos = [lerp(0.22, 0.12, p), 1.56, lerp(-2.35, -3.05, p)];
    camLook = [0.05, 1.24, -6.1];
    dofFocus = 2.6;
  } else if (t < S4.s06_passengers_wide) {
    // Shot 5 (13.00 - 16.20s): Tight action shot on Hero yanking jammed red brake box!
    const p = smoothstep(S4.s05_brake_jam, S4.s06_passengers_wide, t);
    camPos = [lerp(-0.12, -0.32, p), 1.46, lerp(-2.05, -2.35, p)];
    camLook = [-1.55, 1.36, -3.12];
    camRoll = -0.05;
    dofFocus = 1.55;
  } else if (t < S4.s07_wave_woman) {
    // Shot 6 (16.20 - 23.55s): Dramatic angled tracking shot along the bright seated row — passengers calmly staring at glowing phones!
    const p = smoothstep(S4.s06_passengers_wide, S4.s07_wave_woman, t);
    camPos = [lerp(-1.18, -0.95, p), 1.52, lerp(-2.75, -1.05, p)];
    camLook = [1.28, 1.18, lerp(-0.35, 1.55, p)];
    dofFocus = 2.8;
  } else if (t < S4.s08_window_approach) {
    // Shot 7 (23.55 - 30.26s): Unobstructed two-shot — Hero waving right in front of unblinking woman!
    const p = smoothstep(S4.s07_wave_woman, S4.s08_window_approach, t);
    camPos = [lerp(-0.68, -0.45, p), 1.38, lerp(-0.32, -0.58, p)];
    camLook = [0.92, 1.26, -1.65];
    dofFocus = 1.95;
  } else if (t < S4.s09_no_reflection) {
    // Shot 8 (30.26 - 34.05s): Chilling push-in on Hero's face turning toward dark glass
    const p = smoothstep(S4.s08_window_approach, S4.s09_no_reflection, t);
    camPos = [lerp(-0.55, -0.32, p), 1.48, lerp(-0.95, -0.92, p)];
    camLook = [0.95, 1.44, -0.95];
    dofFocus = 1.45;
  } else if (t < S4.s10_phone_news) {
    // Shot 9 (34.05 - 39.44s): ICONIC NO-REFLECTION OTS! Hero foreground-left raising hand, huge dark glossy window clearly shows mirrored passengers & EMPTY GLASS opposite Hero!
    const p = smoothstep(S4.s09_no_reflection, S4.s10_phone_news, t);
    camPos = [lerp(-0.68, -0.38, p), 1.56, lerp(-1.52, -1.35, p)];
    camLook = [1.92, 1.58, lerp(-0.32, -0.18, p)];
    dofFocus = 2.6;
  } else if (t < S4.s11_clock_2312) {
    // Shot 10 (39.44 - 46.57s): Clean centered macro on single glowing smartphone (СРОЧНО 23:14 · 7 ПОГИБШИХ) [subTop!]
    const p = smoothstep(S4.s10_phone_news, S4.s11_clock_2312, t);
    camPos = [lerp(0.38, 0.48, p), 1.06, 0.15];
    camLook = [1.14, 1.06, 0.15];
    dofFocus = 0.68;
    dofCInf = 0.003;
  } else if (t < S4.s12_epiphany_smash) {
    // Shot 11 (46.57 - 52.46s): Snap up from shocked Hero to giant red LED clock 23:12 (full text margin!)
    const p = smoothstep(S4.s11_clock_2312, S4.s12_epiphany_smash, t);
    camPos = [0.05, lerp(1.42, 1.88, p), lerp(0.15, -0.55, p)];
    camLook = [0.0, lerp(1.68, 2.48, p), -4.12];
    dofFocus = 3.2;
  } else if (t < S4.s13_sparks_countdown) {
    // Shot 12 (52.46 - 59.51s): Dynamic low Dutch-tilt macro on Hero smashing glass & yanking override lever! [subTop]
    const p = smoothstep(S4.s12_epiphany_smash, S4.s13_sparks_countdown, t);
    camPos = [lerp(-0.22, -0.45, p), 1.38, lerp(-2.05, -2.38, p)];
    camLook = [-1.62, 1.38, -3.08];
    camRoll = -0.09;
    dofFocus = 1.5;
  } else if (t < S4.s14_rubble_stop) {
    // Shot 13 (59.51 - 65.81s): High-octane Dutch-tilt climax: full LED 23:13:55->59 + flying sparks!
    const p = smoothstep(S4.s13_sparks_countdown, S4.s14_rubble_stop, t);
    camPos = [lerp(0.15, -0.05, p), 1.55, lerp(-0.25, -0.85, p)];
    camLook = [0.0, lerp(1.85, 2.25, p), -4.12];
    camRoll = 0.06 * Math.sin(t * 2.5) + 0.04;
    dofFocus = 3.0;
  } else if (t < S4.s15_doors_escape) {
    // Shot 14 (65.81 - 68.93s): Dramatic front windshield POV — train halts 2m before jagged collapsed concrete & beams!
    const p = smoothstep(S4.s14_rubble_stop, S4.s15_doors_escape, t);
    camPos = [0.0, 1.56, lerp(-6.1, -6.55, p)];
    camLook = [0.0, 1.05, -10.8];
    dofFocus = 4.2;
  } else if (t < S4.s16_doors_shut) {
    // Shot 15 (68.93 - 74.20s): Bright wide shot as sliding doors open and all 6 passengers rush onto platform!
    const p = smoothstep(S4.s15_doors_escape, S4.s16_doors_shut, t);
    camPos = [lerp(0.95, 0.55, p), 1.52, lerp(1.45, 0.85, p)];
    camLook = [-2.2, 1.32, -0.25];
    dofFocus = 3.1;
  } else if (t < S4.s17_monitor_rewrite) {
    // Shot 16 (74.20 - 78.38s): Tight dramatic shot — doors slam shut right in front of Hero!
    const p = smoothstep(S4.s16_doors_shut, S4.s17_monitor_rewrite, t);
    camPos = [lerp(0.15, -0.05, p), 1.46, lerp(0.95, 0.72, p)];
    camLook = [-1.85, 1.46, -0.02];
    dofFocus = 1.9;
  } else if (t < S4.s18_final_reflection) {
    // Shot 17 (78.38 - 87.20s): Clean full-frame push-in onto giant platform monitor rewriting 7 -> 6/1! [subTop]
    const p = smoothstep(S4.s17_monitor_rewrite, S4.s18_final_reflection, t);
    camPos = [lerp(-2.10, -2.75, p), 1.68, 0.0];
    camLook = [-5.8, 1.66, 0.0];
    dofFocus = 3.2;
    dofCInf = 0.004;
  } else {
    // Shot 18 (87.20 - 95.09s): Haunting slow pullback on Hero facing dark empty window reflection -> cut to black!
    const p = smoothstep(S4.s18_final_reflection, B4.total_dur - 0.35, t);
    camPos = [lerp(-0.35, -0.75, p), 1.56, lerp(-1.35, -1.65, p)];
    camLook = [2.35, 1.56, -0.25];
    dofFocus = 2.6;
  }

  if (thumbnailMode) {
    // Dedicated high-CTR 9:16 Thumbnail camera: Hero + raised hand fully inside frame left + glossy dark reflection window right!
    camPos = [-0.76, 1.56, -1.94];
    camLook = [1.85, 1.48, -0.32];
    camRoll = -0.025;
    dofFocus = 2.6;
    dofCInf = 0.003;
  }

  const [shX, shY] = thumbnailMode ? [0, 0] : impactShake(t, frame);
  camera.position.set(camPos[0] + shX, camPos[1] + shY, camPos[2]);
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  if (Math.abs(camRoll) > 0.001) {
    camera.rotation.z += camRoll;
  }

  // Always Y-billboard 2D character planes smoothly toward active camera so NEVER edge-on!
  const heroYaw = Math.atan2(camPos[0] - heroPos[0], camPos[2] - heroPos[2]);

  // Camera right vector in XZ plane: cross(forward, up) = (-fwdZ, fwdX)
  const camFwdX = camLook[0] - camPos[0];
  const camFwdZ = camLook[2] - camPos[2];
  const camRightX = -camFwdZ;

  // Compute per-passenger world position + animation state (seated -> waking -> staggered sprint -> living platform survivors!)
  const passengerStates = PASSENGER_SEATS.map((seat, i) => {
    const ep = ESCAPE_PROFILES[i];
    const localRunT = escapeT - ep.delay;
    const pRun = escaping ? clamp01(localRunT / ep.runDur) : 0;
    const isSeated = !escaping || localRunT < -0.18;
    const isWaking = escaping && localRunT >= -0.18 && pRun <= 0.01;
    const isRunning = escaping && pRun > 0.01 && pRun < 0.99;
    const hasArrived = escaping && pRun >= 0.99;

    let px = seat.x;
    let py = 0.0;
    let pz = seat.z;

    if (t >= S4.s17_monitor_rewrite) {
      // Safely spread along platform clear of center news monitor sightline
      px = -4.5 - (i % 2) * 0.55;
      pz = i < 3 ? -2.2 - i * 0.55 : 2.1 + (i - 3) * 0.55;
    } else if (isRunning || hasArrived) {
      // Smooth 2-stage natural path: bench -> individual doorway lane -> spread-out platform spot!
      const u = smoothstep(0, 1, pRun);
      const midX = -1.92;
      if (u < 0.52) {
        const u1 = u / 0.52;
        px = lerp(seat.x, midX, u1);
        pz = lerp(seat.z, ep.doorZ, smoothstep(0, 1, u1));
      } else {
        const u2 = (u - 0.52) / 0.48;
        px = lerp(midX, ep.platX, u2);
        pz = lerp(ep.doorZ, ep.platZ, smoothstep(0, 1, u2));
      }
    }

    // Update 2D Bézier character card with individualized living micro-motion!
    const screenFacing: 1 | -1 = seat.face * camRightX >= 0 ? 1 : -1;
    if (isSeated) {
      cards.passengers[i].update({
        expr: "deadpan",
        armPose: "hold_phone",
        seated: true,
        view: "profile",
        facing: screenFacing,
        walkPhase: 0,
        headTilt: 0.16,
        lookY: 0.55,
      });
    } else if (isWaking) {
      // Snapping awake in surprise right before bolting!
      cards.passengers[i].update({
        expr: ep.runExpr,
        armPose: "plead",
        seated: false,
        view: "three_quarter",
        facing: screenFacing,
        walkPhase: 0,
        headTilt: -0.06,
        liveTime: t,
        liveSeed: ep.seed,
      });
    } else if (isRunning) {
      // Individualized brisk sprint out the doors (unique stride speed, forward lean, varied arms & faces!)
      const stridePhase = (localRunT * ep.strideHz) % 1.0;
      cards.passengers[i].update({
        expr: ep.runExpr,
        armPose: ep.runPose,
        seated: false,
        view: "profile",
        facing: -1,
        walkPhase: stridePhase,
        bodyLean: 0.08 + (i % 3) * 0.025,
        headTilt: Math.sin(t * 9 + ep.seed) * 0.04,
        mouthOpen: 0.45 + 0.4 * Math.abs(Math.sin(t * 7 + ep.seed)),
        liveTime: t,
        liveSeed: ep.seed,
      });
    } else {
      // Arrived safely on bright platform: ZERO walking in place, varied relieved/shocked/talking survivors with async blinking, breathing & mouth motion!
      const talkCycle = 0.25 + 0.65 * Math.abs(Math.sin(t * (5.2 + (i % 3) * 1.1) + ep.seed));
      cards.passengers[i].update({
        expr: ep.survExpr,
        armPose: ep.survPose,
        seated: false,
        view: i % 2 === 0 ? "three_quarter" : "front",
        facing: 1,
        walkPhase: 0,
        headTilt: Math.sin(t * 1.4 + ep.seed) * 0.045,
        lookX: Math.sin(t * 0.8 + ep.seed) * 0.35,
        mouthOpen: ep.survExpr === "talking" ? talkCycle : 0.4,
        liveTime: t,
        liveSeed: ep.seed,
      });
    }

    cards.reflections[i].update({
      expr: "deadpan",
      armPose: "hold_phone",
      seated: true,
      view: "profile",
      facing: -1,
      headTilt: 0.16,
      lookY: 0.55,
    });

    return { px, py, pz };
  });

  // Tunnel rushing scroll offset
  const tunnelScroll = (t * 28.0 * (trainSpeed > 0.05 ? 1 : 0)) % 12;
  const stationPassZ = -18 + t * 14.5; // Station blurs past in 0.0..4.5s!

  // Flicker ceiling lights slightly during high speed & braking
  const lightFlicker =
    t >= B4.sparks_scream && t < B4.train_stops
      ? 0.55 + 0.45 * Math.sin(t * 38.0)
      : trainSpeed > 0.5
      ? 0.92 + 0.08 * Math.sin(t * 23.0)
      : 1.0;

  return (
    <>
      <color attach="background" args={[isBrightPlatform ? "#1c2638" : "#0b0f18"]} />

      {/* Single 2048x2048 Directional Key Light (GPU-safe!) */}
      <directionalLight
        position={isBrightPlatform ? [-5, 7, 3] : [2.5, 6.5, 2.5]}
        intensity={isColdShock ? 1.55 : isBrightPlatform ? 2.2 : 1.95}
        color={isColdShock ? "#9cd4ff" : isBrightPlatform ? "#eef5ff" : "#ffe7bd"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
      />

      {/* Painterly sky/ground bounce Hemisphere Light */}
      <hemisphereLight
        args={[
          isColdShock ? "#6baeff" : "#c7daf7",
          isColdShock ? "#233659" : "#d99b52",
          isColdShock ? 0.72 : 0.95,
        ]}
      />

      {/* Local Non-Shadow Fake-GI Bounce PointLights (NEVER castShadow!) */}
      <pointLight
        position={[0, 2.55, -1.0]}
        intensity={1.55 * lightFlicker}
        distance={9}
        decay={2}
        color={isClimaxRed ? "#ff5238" : isColdShock ? "#7dc7ff" : "#ffdf9e"}
      />
      <pointLight
        position={[0, 2.55, 1.8]}
        intensity={1.25 * lightFlicker}
        distance={9}
        decay={2}
        color={isColdShock ? "#6cb8ff" : "#ffd896"}
      />
      <pointLight
        position={[0, 2.2, -3.8]}
        intensity={isClimaxRed ? 1.9 : 1.1}
        distance={6}
        decay={2}
        color="#ff3828"
      />
      {thumbnailMode && (
        <pointLight
          position={[-0.2, 1.65, -1.6]}
          intensity={2.4}
          distance={5}
          decay={2}
          color="#ffe2a8"
        />
      )}
      {t >= S4.s15_doors_escape && (
        <pointLight
          position={[-4.5, 2.8, 0]}
          intensity={2.4}
          distance={12}
          decay={2}
          color="#d8ecff"
        />
      )}

      {/* ======================================================== SUBWAY CAR SHELL */}
      <group position={[cabinSwayX * 0.4, cabinSwayY * 0.4, 0]}>
        {/* Floor + Yellow door warning strips */}
        <mesh position={[0, -0.05, -0.5]} receiveShadow material={mats.floor}>
          <boxGeometry args={[3.95, 0.1, 10.2]} />
        </mesh>
        <mesh position={[-1.72, 0.004, 0.0]} receiveShadow material={mats.floorStripe}>
          <boxGeometry args={[0.38, 0.01, 2.05]} />
        </mesh>
        <mesh position={[1.72, 0.004, 0.0]} receiveShadow material={mats.floorStripe}>
          <boxGeometry args={[0.38, 0.01, 2.05]} />
        </mesh>

        {/* Ceiling + Glowing warm-white fluorescent strip fixtures */}
        <mesh position={[0, 2.95, -0.5]} material={mats.ceiling}>
          <boxGeometry args={[3.95, 0.12, 10.2]} />
        </mesh>
        {[-2.4, 0.0, 2.4].map((z, idx) => (
          <group key={idx} position={[0, 2.87, z]}>
            <mesh onUpdate={(m) => m.layers.set(NOINK)}>
              <boxGeometry args={[0.32, 0.05, 1.7]} />
              <meshStandardMaterial
                color="#fff6e0"
                emissive={isClimaxRed ? "#ff4428" : "#ffe8b0"}
                emissiveIntensity={1.25 * lightFlicker}
              />
            </mesh>
          </group>
        ))}

        {/* Overhead Handrails + Swinging Yellow Grab Straps (placed clear of center aisle & door sign!) */}
        {[-1.15, 1.15].map((rx, ri) => (
          <group key={ri}>
            <mesh position={[rx, 2.58, -0.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.metalRail}>
              <cylinderGeometry args={[0.022, 0.022, 7.6, 12]} />
            </mesh>
            {[-2.8, -1.5, 1.2, 2.4].map((sz, si) => (
              <group key={si} position={[rx, 2.58, sz]} rotation={[strapSwingZ, 0, cabinSwayX * 2.2]}>
                <mesh position={[0, -0.12, 0]} material={mats.metalDark}>
                  <boxGeometry args={[0.024, 0.24, 0.024]} />
                </mesh>
                <mesh position={[0, -0.28, 0]} material={mats.strapYellow}>
                  <torusGeometry args={[0.068, 0.016, 8, 16]} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Vertical stainless side grab poles beside benches (clear of Wave Woman & center aisle!) */}
        {[
          [-1.22, -2.35],
          [1.22, -2.35],
          [-1.22, 1.95],
          [1.22, 1.95],
        ].map(([px, pz], pi) => (
          <mesh key={pi} position={[px, 1.45, pz]} castShadow material={mats.metalRail}>
            <cylinderGeometry args={[0.028, 0.028, 2.9, 12]} />
          </mesh>
        ))}

        {/* RIGHT WALL (x = +1.92): Lower wainscoting, upper cream panel, large dark glossy window! */}
        <mesh position={[1.94, 0.56, -0.5]} receiveShadow material={mats.wallLower}>
          <boxGeometry args={[0.1, 1.12, 10.2]} />
        </mesh>
        <mesh position={[1.94, 2.52, -0.5]} material={mats.wallUpper}>
          <boxGeometry args={[0.1, 0.78, 10.2]} />
        </mesh>
        {/* Right window pillars framing the reflection glass */}
        {[-3.9, -2.2, 0.75, 3.3].map((wz, i) => (
          <mesh key={i} position={[1.92, 1.62, wz]} material={mats.metalDark}>
            <boxGeometry args={[0.14, 1.16, 0.24]} />
          </mesh>
        ))}
        {/* Dark glossy right window glass pane (reveals mirrored reflection world behind!) */}
        <mesh position={[1.92, 1.62, -0.72]} rotation={[0, -Math.PI / 2, 0]} material={mats.glassPane} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[2.72, 1.06]} />
        </mesh>
        <mesh position={[1.92, 1.62, 2.02]} rotation={[0, -Math.PI / 2, 0]} material={mats.glassPane} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[2.32, 1.06]} />
        </mesh>

        {/* LEFT WALL (x = -1.92) with ANIMATED SLIDING SUBWAY DOORS at z = 0.0! */}
        <mesh position={[-1.94, 0.56, -2.85]} receiveShadow material={mats.wallLower}>
          <boxGeometry args={[0.1, 1.12, 3.8]} />
        </mesh>
        <mesh position={[-1.94, 0.56, 2.65]} receiveShadow material={mats.wallLower}>
          <boxGeometry args={[0.1, 1.12, 3.5]} />
        </mesh>
        <mesh position={[-1.94, 2.52, -0.5]} material={mats.wallUpper}>
          <boxGeometry args={[0.1, 0.78, 10.2]} />
        </mesh>
        {/* Door frame pillars */}
        {[-1.02, 1.02].map((dz, i) => (
          <mesh key={i} position={[-1.92, 1.45, dz]} material={mats.metalDark}>
            <boxGeometry args={[0.16, 2.9, 0.16]} />
          </mesh>
        ))}

        {/* Sliding Door Leaves (left & right slide open outward along Z!) */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[-1.90, 1.12, side * (0.46 + doorOpen * 0.86)]}
          >
            {/* Lower door metal panel */}
            <mesh position={[0, -0.56, 0]} material={mats.wallLower}>
              <boxGeometry args={[0.08, 1.12, 0.88]} />
            </mesh>
            {/* Upper door glass frame */}
            <mesh position={[0, 0.52, side * 0.40]} material={mats.metalDark}>
              <boxGeometry args={[0.09, 1.06, 0.08]} />
            </mesh>
            <mesh position={[0, 0.52, -side * 0.40]} material={mats.metalDark}>
              <boxGeometry args={[0.09, 1.06, 0.08]} />
            </mesh>
            <mesh position={[0, 1.02, 0]} material={mats.metalDark}>
              <boxGeometry args={[0.09, 0.08, 0.88]} />
            </mesh>
            {/* Door window clear glass */}
            <mesh position={[0, 0.52, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.clearGlass} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.74, 0.94]} />
            </mesh>
          </group>
        ))}

        {/* Door Status Sign above left subway doors */}
        <mesh position={[-1.84, 2.45, 0.0]} rotation={[0, Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[1.18, 0.52]} />
          <meshBasicMaterial map={screens.doorSign.tex} />
        </mesh>

        {/* REAR BULKHEAD WALL (z = +4.45) with connecting-car door so the car never looks like a dark void! */}
        <mesh position={[0, 1.45, 4.45]} material={mats.wallUpper}>
          <boxGeometry args={[3.95, 2.9, 0.14]} />
        </mesh>
        <mesh position={[0, 1.15, 4.36]} material={mats.wallLower}>
          <boxGeometry args={[1.18, 2.2, 0.08]} />
        </mesh>
        <mesh position={[0, 1.65, 4.31]} material={mats.metalDark}>
          <boxGeometry args={[0.78, 0.92, 0.04]} />
        </mesh>

        {/* FRONT BULKHEAD + DRIVER CAB PARTITION (z = -4.25) */}
        <mesh position={[-1.32, 1.45, -4.25]} material={mats.wallUpper}>
          <boxGeometry args={[1.3, 2.9, 0.14]} />
        </mesh>
        <mesh position={[1.32, 1.45, -4.25]} material={mats.wallUpper}>
          <boxGeometry args={[1.3, 2.9, 0.14]} />
        </mesh>
        <mesh position={[0, 0.55, -4.25]} material={mats.wallLower}>
          <boxGeometry args={[1.36, 1.1, 0.14]} />
        </mesh>
        <mesh position={[0, 2.52, -4.25]} material={mats.wallUpper}>
          <boxGeometry args={[1.36, 0.78, 0.14]} />
        </mesh>
        {/* Cab partition glass */}
        <mesh position={[0, 1.62, -4.25]} material={mats.clearGlass} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[1.28, 1.02]} />
        </mesh>

        {/* GIANT OVERHEAD LED MARQUEE (z = -4.16, y = 2.52) — sized for 100% portrait legibility! */}
        <mesh position={[0, 2.52, -4.15]} onUpdate={(m) => m.layers.set(NOINK)}>
          <boxGeometry args={[2.04, 0.54, 0.08]} />
          <meshStandardMaterial color="#141418" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.52, -4.10]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[1.94, 0.46]} />
          <meshBasicMaterial map={screens.overheadLed.tex} />
        </mesh>

        {/* EMERGENCY BRAKE & MANUAL OVERRIDE BOX (x = -1.83, z = -3.1, y = 1.42) */}
        <group position={[-1.83, 1.42, -3.1]}>
          <mesh material={mats.redBox}>
            <boxGeometry args={[0.14, 0.72, 0.68]} />
          </mesh>
          <mesh position={[0.075, 0, 0]} rotation={[0, Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[0.62, 0.62]} />
            <meshBasicMaterial map={screens.brakePlaque.tex} />
          </mesh>
          {/* 3D Red Steel Brake Lever (mounted right beside plaque so text stays 100% readable!) */}
          <group position={[0.10, -0.04, 0.42]} rotation={[brakeLeverAngle, 0, 0]}>
            <mesh position={[0, 0.16, 0]} material={mats.metalRail}>
              <cylinderGeometry args={[0.024, 0.024, 0.34, 10]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.redBox}>
              <cylinderGeometry args={[0.045, 0.045, 0.16, 12]} />
            </mesh>
          </group>
          {/* Protective glass cover (vanishes into shards when smashed!) */}
          {!glassSmashed && t >= S4.s12_epiphany_smash && (
            <mesh position={[0.18, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.clearGlass} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.66, 0.66]} />
            </mesh>
          )}
          {/* Animated flying glass shards right after smash! */}
          {glassSmashed && smashAge < 1.3 && (
            <group>
              {GLASS_SHARDS.map((sh, si) => (
                <mesh
                  key={si}
                  position={[
                    0.18 + sh.vx * smashAge,
                    sh.vy * smashAge - 4.2 * smashAge * smashAge,
                    sh.vz * smashAge,
                  ]}
                  rotation={[sh.rx + smashAge * 9, sh.ry + smashAge * 7, 0]}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <boxGeometry args={[sh.s, sh.s * 1.4, 0.01]} />
                  <meshBasicMaterial color="#d8f4ff" transparent opacity={Math.max(0, 1 - smashAge / 1.2)} />
                </mesh>
              ))}
            </group>
          )}
        </group>

        {/* EMPTY DRIVER'S CABIN (z = -4.3 .. -7.2) */}
        <group position={[0, 0, -5.7]}>
          <pointLight position={[0, 2.35, 0.1]} intensity={1.8} distance={5} decay={2} color="#ffd0b8" />
          <mesh position={[0, -0.05, 0]} material={mats.metalDark}>
            <boxGeometry args={[3.8, 0.1, 3.0]} />
          </mesh>
          <mesh position={[0, 2.95, 0]} material={mats.metalDark}>
            <boxGeometry args={[3.8, 0.1, 3.0]} />
          </mesh>
          {/* Empty Driver Seat (high-contrast silhouette clearly empty!) */}
          <mesh position={[0.15, 0.55, 0.12]} material={mats.seatBlue}>
            <boxGeometry args={[0.62, 0.14, 0.56]} />
          </mesh>
          <mesh position={[0.15, 1.08, 0.38]} material={mats.seatBlue}>
            <boxGeometry args={[0.60, 0.96, 0.14]} />
          </mesh>
          <mesh position={[0.15, 1.66, 0.38]} material={mats.metalDark}>
            <boxGeometry args={[0.34, 0.22, 0.12]} />
          </mesh>
          {/* Throttle stick on console */}
          <mesh position={[-0.38, 1.24, -0.78]} rotation={[-0.35, 0, 0]} material={mats.metalRail}>
            <cylinderGeometry args={[0.022, 0.022, 0.36, 10]} />
          </mesh>
          <mesh position={[-0.38, 1.40, -0.84]} rotation={[0, 0, Math.PI / 2]} material={mats.strapYellow}>
            <cylinderGeometry args={[0.04, 0.04, 0.16, 10]} />
          </mesh>
          {/* Control Console + Flashing Red Alarm Buttons */}
          <mesh position={[0, 0.72, -1.05]} material={mats.metalDark}>
            <boxGeometry args={[2.8, 0.84, 0.65]} />
          </mesh>
          {[-0.65, -0.2, 0.25, 0.68].map((bx, bi) => (
            <mesh key={bi} position={[bx, 1.18, -0.95]} onUpdate={(m) => m.layers.set(NOINK)}>
              <boxGeometry args={[0.24, 0.05, 0.18]} />
              <meshStandardMaterial
                color="#ff2020"
                emissive="#ff1414"
                emissiveIntensity={Math.floor(t * 5 + bi) % 2 === 0 ? 1.45 : 0.25}
              />
            </mesh>
          ))}
        </group>

        {/* SEATED BENCHES (Right & Left — recessed cleanly behind seated passenger planes so knees hang naturally in front with ZERO clipping!) */}
        <mesh position={[1.64, 0.44, 0.4]} receiveShadow material={mats.seatBlue}>
          <boxGeometry args={[0.46, 0.14, 5.2]} />
        </mesh>
        <mesh position={[1.64, 0.20, 0.4]} material={mats.metalDark}>
          <boxGeometry args={[0.38, 0.34, 5.05]} />
        </mesh>
        <mesh position={[1.84, 0.86, 0.4]} material={mats.seatBlue}>
          <boxGeometry args={[0.12, 0.72, 5.2]} />
        </mesh>
        <mesh position={[-1.64, 0.44, 2.05]} receiveShadow material={mats.seatBlue}>
          <boxGeometry args={[0.46, 0.14, 2.4]} />
        </mesh>
        <mesh position={[-1.64, 0.20, 2.05]} material={mats.metalDark}>
          <boxGeometry args={[0.38, 0.34, 2.25]} />
        </mesh>
        <mesh position={[-1.84, 0.86, 2.05]} material={mats.seatBlue}>
          <boxGeometry args={[0.12, 0.72, 2.4]} />
        </mesh>

        {/* 6 PASSENGERS (Seated with in-hand phones -> staggered lively sprint onto bright platform -> individualized living survivors!) */}
        {passengerStates.map(({ px, py, pz }, i) => {
          const pYaw = Math.atan2(camPos[0] - px, camPos[2] - pz);

          return (
            <group key={i} position={[px, py, pz]}>
              {/* Soft contact shadow blob */}
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.85, 0.52]} />
              </mesh>
              {/* 2D Bézier passenger card on NOINK layer so 3D depth Sobel InkPass NEVER adds jagged pixel teeth! */}
              <mesh position={[0, 0.86, 0]} rotation={[0, pYaw, 0]} material={cards.passengers[i].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.06, 1.76]} />
              </mesh>
            </group>
          );
        })}

        {/* MACRO SMARTPHONE (single crisp centered 3D phone prop strictly during Shot 10 s10_phone_news!) */}
        {t >= S4.s10_phone_news && t < S4.s11_clock_2312 && (
          <group position={[1.14, 1.06, 0.15]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh onUpdate={(m) => m.layers.set(NOINK)}>
              <boxGeometry args={[0.26, 0.44, 0.024]} />
              <meshStandardMaterial color="#141822" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.014]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.235, 0.40]} />
              <meshBasicMaterial map={screens.phoneNews.tex} />
            </mesh>
          </group>
        )}

        {/* HERO CHARACTER (Always Y-billboarded PlaneGeometry card + soft contact shadow blob!) */}
        {heroVisible && (
          <group position={heroPos}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.92, 0.56]} />
            </mesh>
            <mesh
              position={[0, 0.90, 0]}
              rotation={[0, heroYaw, 0]}
              material={cards.hero.mat}
              onUpdate={(m) => m.layers.set(NOINK)}
            >
              <planeGeometry args={[1.12, 1.86]} />
            </mesh>
          </group>
        )}

        {/* ======================================================== MIRRORED REFLECTION WORLD BEHIND RIGHT GLASS! */}
        {/* Open-front dark mirrored cabin behind x=+1.92: ALL mirrored passengers clearly visible inside window — ZERO HERO REFLECTION! */}
        {(t >= S4.s08_window_approach && t < S4.s10_phone_news) || t >= S4.s18_final_reflection ? (
          <group position={[2.02, 0, 0]}>
            {/* Dark glossy midnight-blue glass reflection backdrop facing -X */}
            <mesh position={[1.85, 1.65, 0.0]} rotation={[0, -Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[8.0, 3.2]} />
              <meshBasicMaterial color="#0b1529" />
            </mesh>
            {/* Subtle diagonal specular glass sheen streaks right behind glass plane! */}
            {[-0.9, 0.1, 0.95].map((gz, gi) => (
              <mesh key={gi} position={[0.02, 1.66, gz]} rotation={[0.42, -Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.14, 1.25]} />
                <meshBasicMaterial color="#9ad6ff" transparent opacity={0.14} />
              </mesh>
            ))}
            {/* Mirrored cabin ceiling light bar reflected cleanly ABOVE reflection heads */}
            <mesh position={[0.9, 2.34, -0.15]} rotation={[0, -Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.6, 0.09]} />
              <meshBasicMaterial color="#b3e0ff" transparent opacity={0.36} />
            </mesh>
            {/* Mirrored seated passengers clearly visible in Act 2 (before escape!) — in Act 4 finale the car is EMPTY & Hero STILL has NO reflection! */}
            {t < S4.s15_doors_escape &&
              [
                { idx: 4, x: 0.72, z: -0.05 },
                { idx: 5, x: 0.85, z: 0.62 },
                { idx: 2, x: 0.96, z: 1.25 },
              ].map((rp) => (
                <group key={rp.idx} position={[rp.x, 0.72, rp.z]}>
                  <mesh position={[0, 0.85, 0]} rotation={[0, -Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.78, 1.30]} />
                    <meshBasicMaterial
                      map={cards.reflections[rp.idx].tex}
                      color="#a8dcff"
                      transparent
                      opacity={0.76}
                      alphaTest={0.2}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              ))}
            {/* Empty mirrored subway bench visible in Act 4 finale reflection (proving mirror works, yet Hero is invisible!) */}
            {t >= S4.s18_final_reflection && (
              <mesh position={[0.95, 1.25, 0.25]} rotation={[0, -Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[3.4, 0.42]} />
                <meshBasicMaterial color="#2a4770" transparent opacity={0.55} />
              </mesh>
            )}
          </group>
        ) : null}
      </group>

      {/* ======================================================== RUSHING TUNNEL + STATION FLY-BY + RUBBLE */}
      <group>
        {/* Tunnel ribs & streaking sodium tunnel lights */}
        {Array.from({ length: 12 }, (_, i) => {
          const z = -22 + ((i * 3.0 + tunnelScroll) % 36);
          return (
            <group key={i} position={[0, 0, z]}>
              <mesh position={[3.2, 1.6, 0]} material={mats.tunnelWall}>
                <boxGeometry args={[0.35, 3.6, 0.35]} />
              </mesh>
              <mesh position={[-3.2, 1.6, 0]} material={mats.tunnelWall}>
                <boxGeometry args={[0.35, 3.6, 0.35]} />
              </mesh>
              {/* Streaking tunnel lamp */}
              <mesh position={[3.0, 2.05, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                <boxGeometry args={[0.08, 0.14, 0.85]} />
                <meshStandardMaterial color="#ffd580" emissive="#ff9a2e" emissiveIntensity={1.4} />
              </mesh>
            </group>
          );
        })}

        {/* Passing Station Platform blurring past right outside the window during 0.0 - 4.8s! */}
        {t < 5.0 && (
          <group position={[-3.6, 0, stationPassZ]}>
            <mesh position={[0, 0.2, 0]} material={mats.platformFloor}>
              <boxGeometry args={[3.2, 0.4, 14]} />
            </mesh>
            <mesh position={[-1.4, 1.7, 0]} rotation={[0, Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[6.4, 1.3]} />
              <meshBasicMaterial map={screens.stationSign.tex} />
            </mesh>
          </group>
        )}

        {/* COLLAPSED CONCRETE TUNNEL RUBBLE + STEEL RAILS + FALLEN BEAMS (2 meters ahead of windshield in Act 3/4!) */}
        {t >= S4.s13_sparks_countdown && (
          <group position={[0, 0, -10.8]}>
            {/* Subway floor & gleaming steel tracks leading right into the collapse */}
            <mesh position={[0, -0.05, 1.8]} material={mats.tunnelWall}>
              <boxGeometry args={[5.4, 0.1, 6.0]} />
            </mesh>
            {[-0.72, 0.72].map((rx, ri) => (
              <mesh key={ri} position={[rx, 0.04, 1.8]} material={mats.metalRail}>
                <boxGeometry args={[0.10, 0.08, 6.0]} />
              </mesh>
            ))}
            {/* Sculptural angular collapsed concrete slabs & jagged boulders */}
            <mesh position={[-0.75, 0.68, 0.45]} rotation={[0.22, 0.48, -0.18]} castShadow material={mats.rubble}>
              <boxGeometry args={[1.65, 1.35, 1.25]} />
            </mesh>
            <mesh position={[0.85, 0.72, 0.35]} rotation={[-0.18, -0.52, 0.25]} castShadow material={mats.rubble}>
              <boxGeometry args={[1.55, 1.45, 1.2]} />
            </mesh>
            <mesh position={[0.05, 1.58, 0.15]} rotation={[0.35, 0.25, 0.12]} castShadow material={mats.rubble}>
              <dodecahedronGeometry args={[1.15, 0]} />
            </mesh>
            <mesh position={[-1.45, 1.45, 0.55]} rotation={[0.4, 0.1, -0.5]} material={mats.rubble}>
              <dodecahedronGeometry args={[0.92, 0]} />
            </mesh>
            <mesh position={[1.42, 1.35, 0.55]} rotation={[-0.3, 0.4, 0.3]} material={mats.rubble}>
              <dodecahedronGeometry args={[0.88, 0]} />
            </mesh>
            {/* Fallen steel ceiling I-beams & warning hazard stripe beam across rubble! */}
            <mesh position={[-0.15, 1.35, 1.05]} rotation={[0.15, 0.08, -0.48]} material={mats.metalDark}>
              <boxGeometry args={[3.9, 0.24, 0.26]} />
            </mesh>
            <mesh position={[0.25, 0.85, 1.18]} rotation={[-0.1, -0.12, 0.32]} material={mats.floorStripe}>
              <boxGeometry args={[2.6, 0.16, 0.16]} />
            </mesh>
            {/* Off-axis angled warm train headlight illuminating sculptural shadows across rubble! */}
            <pointLight position={[-1.6, 1.6, 3.2]} intensity={3.0} distance={9} decay={2} color="#ffdfa0" />
            <pointLight position={[1.4, 0.9, 2.8]} intensity={1.8} distance={7} decay={2} color="#ff5533" />
          </group>
        )}

        {/* BRIGHT STATION PLATFORM OUTSIDE LEFT DOORS (Act 4: doors_escape -> end!) */}
        {thumbnailMode && (
        <pointLight
          position={[-0.2, 1.65, -1.6]}
          intensity={2.4}
          distance={5}
          decay={2}
          color="#ffe2a8"
        />
      )}
      {t >= S4.s15_doors_escape && (
          <group position={[-5.4, 0, 0]}>
            <mesh position={[0, -0.06, 0]} receiveShadow material={mats.platformFloor}>
              <boxGeometry args={[6.8, 0.12, 16]} />
            </mesh>
            <mesh position={[3.15, 0.006, 0]} material={mats.floorStripe}>
              <boxGeometry args={[0.35, 0.01, 16]} />
            </mesh>
            <mesh position={[-3.3, 2.0, 0]} material={mats.platformWall}>
              <boxGeometry args={[0.2, 4.4, 16]} />
            </mesh>
            <mesh position={[0, 4.1, 0]} material={mats.ceiling}>
              <boxGeometry args={[7.0, 0.2, 16]} />
            </mesh>
            {/* Station name sign raised cleanly above top subtitle safe zone */}
            <mesh position={[-3.15, 3.65, 0]} rotation={[0, Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[4.4, 0.85]} />
              <meshBasicMaterial map={screens.stationSign.tex} />
            </mesh>
            {/* GIANT STATION NEWS MONITOR (rewrites 7 ПОГИБШИХ -> 6 ВЫЖИВШИХ · 1 ЖЕРТВА!) */}
            <group position={[-0.65, 1.66, 0.0]}>
              <mesh material={mats.metalDark}>
                <boxGeometry args={[0.16, 1.56, 2.34]} />
              </mesh>
              <mesh position={[0.10, 0, 0]} rotation={[0, Math.PI / 2, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[2.22, 1.44]} />
                <meshBasicMaterial map={screens.platformMonitor.tex} />
              </mesh>
            </group>
          </group>
        )}
      </group>

      {/* ======================================================== BRAKING SPARKS (Act 3 Climax — visible spraying past windshield & windows!) */}
      {t >= S4.s13_sparks_countdown && t < S4.s14_rubble_stop && (
        <group>
          {SPARKS.map((sp, i) => {
            const z = -9.5 + ((sp.zOff + t * sp.speed) % 6.0);
            const y = 0.75 + ((sp.yBase + Math.sin(t * 14 + sp.seed) * 0.35) % 1.45);
            const x = i % 3 === 0 ? sp.side * (0.25 + (i % 5) * 0.16) : sp.side * 1.15;
            return (
              <mesh key={i} position={[x, y, z]} onUpdate={(m) => m.layers.set(NOINK)}>
                <boxGeometry args={[0.045, 0.045, 0.65]} />
                <meshBasicMaterial color={i % 2 === 0 ? "#ffe066" : "#ff7024"} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* DETERMINISTIC FLOATING DUST MOTES (Zero Math.random!) */}
      <group>
        {DUST_MOTES.map((d, i) => (
          <mesh
            key={i}
            position={[
              d.x + Math.sin(t * d.sp + i) * 0.14,
              d.y + Math.cos(t * d.sp * 0.8 + i) * 0.10,
              d.z,
            ]}
            onUpdate={(m) => m.layers.set(NOINK)}
          >
            <planeGeometry args={[0.055, 0.055]} />
            <meshBasicMaterial
              map={mats.dustTex}
              color={isColdShock ? "#9cd4ff" : "#ffe6b3"}
              transparent
              opacity={0.42}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Klaus HD-2D Post-Processing Stack (ACESFilmic + Bloom 0.85 + 4x MSAA + SMAA + Deterministic Grain!) */}
      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: 2.5, widthFar: 1.4, strength: 0.72 }}
        bloomIntensity={isClimaxRed ? 0.58 : 0.36}
        grade={isColdShock ? "thriller" : isBrightPlatform ? "day" : "golden"}
        chromaticAberration={0.0014}
        filmGrain={0.018}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep04LetzterZug: React.FC<EpisodeRenderProps & { flatChars?: boolean; thumbnailMode?: boolean }> = ({
  safeZone = "off",
  subtitles = true,
  flatChars = true,
  thumbnailMode = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Move subtitles to top safe-zone on phone macro, brake plaque & giant platform monitor so numbers stay 100% unobstructed!
  const subTop =
    (t >= S4.s05_brake_jam && t < S4.s06_passengers_wide) ||
    (t >= S4.s10_phone_news && t < S4.s11_clock_2312) ||
    (t >= S4.s12_epiphany_smash && t < S4.s13_sparks_countdown) ||
    (t >= S4.s17_monitor_rewrite && t < S4.s18_final_reflection);

  const cutToBlack = t >= B4.total_dur - 0.35;

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <Audio src={staticFile("episodes/ep04-letzter-zug/mix.wav")} />

      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.1,
        }}
        camera={{ fov: 46, near: 0.15, far: 120 }}
      >
        <Ep04World flatChars={flatChars} thumbnailMode={thumbnailMode} />
      </ThreeCanvas>

      {thumbnailMode && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            justifyContent: "flex-start",
            alignItems: "center",
            paddingTop: 110,
            background:
              "linear-gradient(180deg, rgba(6,10,20,0.72) 0%, rgba(6,10,20,0.0) 36%, rgba(6,10,20,0.0) 72%, rgba(6,10,20,0.55) 100%)",
          }}
        >
          {/* Glowing red LED pill badge matching the train marquee */}
          <div
            style={{
              background: "#120c14",
              border: "5px solid #ff332a",
              borderRadius: 16,
              padding: "10px 30px",
              marginBottom: 26,
              boxShadow: "0 0 28px rgba(255,45,35,0.55), 0 10px 24px rgba(0,0,0,0.7)",
              fontFamily: '"Arial Black", "Inter", monospace',
              fontWeight: 900,
              fontSize: 46,
              letterSpacing: "0.06em",
              color: "#ff3d33",
            }}
          >
            23:14 · KEIN HALT
          </div>

          {/* High-CTR German Display Title */}
          <div
            style={{
              textAlign: "center",
              lineHeight: 0.96,
              fontFamily: '"Arial Black", "Montserrat", system-ui, sans-serif',
              fontWeight: 900,
              textTransform: "uppercase",
            }}
          >
            <div
              style={{
                fontSize: 128,
                color: "#FFFFFF",
                WebkitTextStroke: "9px #0b0a10",
                paintOrder: "stroke fill",
                textShadow: "0 10px 0 #0b0a10, 0 18px 36px rgba(0,0,0,0.85)",
              }}
            >
              KEIN
            </div>
            <div
              style={{
                fontSize: 108,
                color: "#FFE047",
                WebkitTextStroke: "9px #0b0a10",
                paintOrder: "stroke fill",
                textShadow: "0 10px 0 #0b0a10, 0 18px 40px rgba(0,0,0,0.88)",
              }}
            >
              SPIEGELBILD!
            </div>
          </div>
        </AbsoluteFill>
      )}

      {cutToBlack && !thumbnailMode && <AbsoluteFill style={{ background: "#000000" }} />}
      {subtitles && !cutToBlack && !thumbnailMode ? (
        <Subtitles words={WORDS} position={subTop ? "top" : "bottom"} />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
