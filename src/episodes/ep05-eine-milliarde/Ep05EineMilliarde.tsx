import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { createLiveCharCard, type LiveCharCard } from "../../engine/liveChar";
import {
  applyKlausWorldShader,
  setKlausMood,
  type KlausMood,
} from "../../engine/klausShade";
import {
  createBlastDoorTexture,
  createContactShadowTexture,
  createGlowSpriteTexture,
} from "../../engine/pbrTextures";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep05-eine-milliarde/voice/words.json";
import {
  BIZ_CFG,
  CROWD_CFGS,
  FIGHTER_CFG,
  HERO_CFG,
  WOMAN_CFG,
} from "./cast";
import {
  B5,
  createEp05Screens,
  S5,
  updateWallTimer,
} from "./screens";
import { Ep05HudOverlays } from "./HudOverlays";

export const EP05_FRAMES = B5.total_frames;
const WORDS = wordsData as WordTiming[];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * clamp01(p);
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
}

/** Deterministic seated arena slots arranged in two concentric rings around the glass cube */
type CrowdSlot = {
  id: number;
  x: number;
  y: number;
  z: number;
  ring: 1 | 2;
  angle: number;
  cfgIdx: number;
  isFighter?: boolean;
  isWoman?: boolean;
  isBiz?: boolean;
  isHero?: boolean;
};

const CROWD_SLOTS: CrowdSlot[] = (() => {
  const slots: CrowdSlot[] = [];
  let id = 0;
  // Inner ring (18 dense seats at r = 5.15m, y = 0.0m)
  const n1 = 18;
  for (let i = 0; i < n1; i++) {
    const a = (i / n1) * Math.PI * 2 + 0.08;
    const z = Math.sin(a) * 5.15;
    const x = Math.cos(a) * 5.15;
    if (z < -4.2 && Math.abs(x) < 2.2) continue;
    slots.push({
      id: id++,
      x,
      y: 0.0,
      z,
      ring: 1,
      angle: a,
      cfgIdx: i % CROWD_CFGS.length,
      isFighter: i === 3,
      isWoman: i === 6,
      isBiz: i === 2,
      isHero: i === 8,
    });
  }
  // Outer raised tier (24 dense seats at r = 7.25m, y = 0.72m)
  const n2 = 24;
  for (let i = 0; i < n2; i++) {
    const a = (i / n2) * Math.PI * 2 + 0.02;
    const z = Math.sin(a) * 7.25;
    const x = Math.cos(a) * 7.25;
    if (z < -5.8 && Math.abs(x) < 2.6) continue;
    slots.push({
      id: id++,
      x,
      y: 0.72,
      z,
      ring: 2,
      angle: a,
      cfgIdx: (i * 3 + 1) % CROWD_CFGS.length,
    });
  }
  return slots;
})();

/** Deterministic flying $100 bills bursting from the cube slam in Shot #01 & floating in #04 */
const BILL_COUNT = 28;
const BILL_SEEDS = Array.from({ length: BILL_COUNT }, (_, i) => {
  const h1 = Math.sin(i * 91.7 + 12.3) * 43758.5453;
  const h2 = Math.sin(i * 213.3 + 45.1) * 43758.5453;
  const h3 = Math.sin(i * 317.9 + 88.7) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const r2 = h2 - Math.floor(h2);
  const r3 = h3 - Math.floor(h3);
  const a = (i / BILL_COUNT) * Math.PI * 2 + r1 * 0.4;
  return {
    angle: a,
    r0: 1.65 + r1 * 0.65,
    rSpeed: 0.95 + r2 * 1.15,
    y0: 0.45 + r3 * 2.9,
    ySpeed: 0.4 + r1 * 0.7,
    spinX: 2.2 + r2 * 3.5,
    spinY: 1.8 + r3 * 3.2,
    ph: r1 * Math.PI * 2,
  };
});

/** Deterministic glowing fire embers shooting out of the flamethrower jet in Shot #14 */
const SPARK_COUNT = 24;
const SPARK_SEEDS = Array.from({ length: SPARK_COUNT }, (_, i) => {
  const h1 = Math.sin(i * 151.3 + 9.2) * 43758.5453;
  const h2 = Math.sin(i * 277.7 + 33.4) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const r2 = h2 - Math.floor(h2);
  return {
    a: (i / SPARK_COUNT) * Math.PI * 2 + r1 * 0.5,
    spread: 0.35 + r1 * 1.35,
    speed: 2.4 + r2 * 2.2,
    ph: r2,
  };
});

/** Deterministic floating dust motes in the arena (zero Math.random in render!) */
const DUST_COUNT = 84;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const h3 = Math.sin(i * 419.2 + 77.9) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const r2 = h2 - Math.floor(h2);
  const r3 = h3 - Math.floor(h3);
  return {
    x: (r1 - 0.5) * 14.0,
    y: 0.6 + r2 * 5.8,
    z: (r3 - 0.5) * 14.0,
    sp: 0.35 + r1 * 0.55,
    ph: r2 * Math.PI * 2,
  };
});

/** Small crisp chest number badge helper drawn cleanly onto character canvas */
function drawChestBadge(card: LiveCharCard, numStr: string) {
  const { ctx } = card;
  ctx.save();
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 6;
  const bx = 258;
  const by = 456;
  const bw = 84;
  const bh = 62;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#121726";
  ctx.font = '900 40px "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numStr, bx + bw * 0.5, by + bh * 0.53);
  ctx.restore();
  card.tex.needsUpdate = true;
}

/** Crisp 2D black felt-tip marker gripped directly in profile raised hand (Shot #54!) */
function drawProfileMarkerInHand(card: LiveCharCard) {
  const { ctx } = card;
  ctx.save();
  // Exact profile raised-arm hand coordinates: farShX + 124 = 450, shY - 38 = 380
  ctx.translate(454, 376);
  ctx.rotate(-0.42);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // White marker barrel
  ctx.fillStyle = "#f1f5f9";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-24, -12, 74, 24, 6);
  ctx.fill();
  ctx.stroke();
  // Black cap end
  ctx.fillStyle = "#1b2234";
  ctx.beginPath();
  ctx.roundRect(-34, -12, 20, 24, 5);
  ctx.fill();
  ctx.stroke();
  // Sharp black felt nib pointing straight toward glass cube!
  ctx.fillStyle = "#111420";
  ctx.beginPath();
  ctx.moveTo(50, -9);
  ctx.lineTo(74, 0);
  ctx.lineTo(50, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  card.tex.needsUpdate = true;
}

/** Crisp 2D black felt-tip marker held upright in front of chest in Shot #67! */
function drawFrontMarkerInHand(card: LiveCharCard) {
  const { ctx } = card;
  ctx.save();
  // Centered cleanly between hands right below chest badge #47
  ctx.translate(302, 576);
  ctx.rotate(0.24);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // White barrel
  ctx.fillStyle = "#f1f5f9";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-13, -46, 26, 78, 7);
  ctx.fill();
  ctx.stroke();
  // Black cap at bottom
  ctx.fillStyle = "#1b2234";
  ctx.beginPath();
  ctx.roundRect(-13, 18, 26, 20, 5);
  ctx.fill();
  ctx.stroke();
  // Sharp black felt nib pointing up-right!
  ctx.fillStyle = "#111420";
  ctx.beginPath();
  ctx.moveTo(-10, -46);
  ctx.lineTo(0, -72);
  ctx.lineTo(10, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  card.tex.needsUpdate = true;
}

/** Animated streaming cartoon tears aligned cleanly beneath both 3/4 eyes (Shot #20!) */
function drawStreamingTears(card: LiveCharCard, t: number) {
  const { ctx } = card;
  ctx.save();
  ctx.fillStyle = "rgba(116, 208, 255, 0.90)";
  ctx.strokeStyle = "#1d1126";
  ctx.lineWidth = 4;
  // Exact 3/4 front eye bottom positions: left eye ~286, right eye ~356, bottom y ~258
  const eyeXs = [286, 356];
  for (let idx = 0; idx < 2; idx++) {
    const ex = eyeXs[idx];
    const len = 30 + 9 * Math.sin(t * 9 + idx * 2.1);
    ctx.beginPath();
    ctx.moveTo(ex - 6, 256);
    ctx.bezierCurveTo(ex - 9, 256 + len * 0.6, ex - 8, 256 + len, ex, 256 + len + 4);
    ctx.bezierCurveTo(ex + 8, 256 + len, ex + 9, 256 + len * 0.6, ex + 6, 256);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Falling animated droplet below stream
    const dropP = (t * 2.4 + idx * 0.5) % 1.0;
    const dy = 264 + len + dropP * 40;
    ctx.beginPath();
    ctx.arc(ex, dy, 5.0 * (1 - dropP * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  card.tex.needsUpdate = true;
}

const ArenaScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();

  // Procedural 3D screens & textures
  const screens = useMemo(() => createEp05Screens(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const blastDoorTex = useMemo(() => createBlastDoorTexture(), []);
  const dustTex = useMemo(() => createGlowSpriteTexture("#b8dcff"), []);

  // Hollow curved raised tier ring (inner pit stays at y=0.0, outer balcony sits at y=0.72!)
  const outerTierGeo = useMemo(() => {
    const outer = new THREE.Shape();
    outer.absarc(0, 0, 11.1, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 6.35, 0, Math.PI * 2, true);
    outer.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.72,
      bevelEnabled: false,
      curveSegments: 48,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // Klaus painterly 3D materials (bright TV Game-Show Studio palette — zero dark basement mud!)
  const mats = useMemo(() => {
    const floorMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#152850",
        roughness: 0.80,
        metalness: 0.08,
      })
    );
    const tierMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#224385",
        roughness: 0.74,
        metalness: 0.10,
      })
    );
    const wallMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#18336b",
        roughness: 0.82,
        metalness: 0.06,
        side: THREE.BackSide,
      })
    );
    const deskMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#284d96",
        roughness: 0.70,
        metalness: 0.14,
      })
    );
    const steelMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#7f96bd",
        roughness: 0.38,
        metalness: 0.48,
      })
    );
    const darkSteelMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#283959",
        roughness: 0.50,
        metalness: 0.38,
      })
    );
    const cashMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: screens.cashTex,
        color: "#dfe8d8",
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    const billMat = new THREE.MeshStandardMaterial({
      map: screens.billTex,
      color: "#ffffff",
      emissive: new THREE.Color("#7acc80"),
      emissiveIntensity: 0.14,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const hazardMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: screens.hazardTex,
        roughness: 0.52,
        metalness: 0.18,
      })
    );
    const blastDoorMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: blastDoorTex,
        color: "#cde0f7",
        roughness: 0.44,
        metalness: 0.25,
      })
    );
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#d4ecff",
      transparent: true,
      opacity: 0.20,
      roughness: 0.52,
      metalness: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cyanLedMat = new THREE.MeshStandardMaterial({
      color: "#52b8ff",
      emissive: new THREE.Color("#3da8ff"),
      emissiveIntensity: 1.45,
      roughness: 0.28,
    });
    const studioStripMat = new THREE.MeshStandardMaterial({
      color: "#d8eeff",
      emissive: new THREE.Color("#8fd0ff"),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const redGlowMat = new THREE.MeshStandardMaterial({
      color: "#ff2a38",
      emissive: new THREE.Color("#ff1414"),
      emissiveIntensity: 1.45, // ACES-calibrated saturated red!
      roughness: 0.25,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#fff2c2",
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flameOuterMat = new THREE.MeshBasicMaterial({
      color: "#ff3314",
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flameMidMat = new THREE.MeshBasicMaterial({
      color: "#ff9924",
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flameCoreMat = new THREE.MeshBasicMaterial({
      color: "#fff8c8",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const sparkMat = new THREE.MeshBasicMaterial({
      color: "#ffd859",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const brokenTabletMat = new THREE.MeshStandardMaterial({
      map: screens.brokenTabletTex,
      emissiveMap: screens.brokenTabletTex,
      emissive: new THREE.Color("#ff5268"),
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.25,
    });
    const shardMat = new THREE.MeshBasicMaterial({
      color: "#c8ecff",
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const scribbleMat = new THREE.MeshBasicMaterial({
      map: screens.scribbleTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const screenMat = new THREE.MeshBasicMaterial({
      map: screens.wallTimer.tex,
    });
    const bannerMat = new THREE.MeshBasicMaterial({
      map: screens.arenaBannerTex,
      side: THREE.DoubleSide,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    return {
      floorMat,
      tierMat,
      wallMat,
      deskMat,
      steelMat,
      darkSteelMat,
      cashMat,
      billMat,
      hazardMat,
      blastDoorMat,
      glassMat,
      cyanLedMat,
      studioStripMat,
      redGlowMat,
      beamMat,
      flameOuterMat,
      flameMidMat,
      flameCoreMat,
      sparkMat,
      brokenTabletMat,
      shardMat,
      scribbleMat,
      screenMat,
      bannerMat,
      shadowMat,
    };
  }, [screens, shadowTex, blastDoorTex]);

  // Bright, crisp 2D Bézier character cards (emissiveIntensity 0.34 so faces pop vibrantly!)
  const heroCard = useMemo(() => createLiveCharCard(HERO_CFG, 0.34), []);
  const fighterCard = useMemo(() => createLiveCharCard(FIGHTER_CFG, 0.34), []);
  const womanCard = useMemo(() => createLiveCharCard(WOMAN_CFG, 0.34), []);
  const bizCard = useMemo(() => createLiveCharCard(BIZ_CFG, 0.34), []);
  const crowdCards = useMemo(
    () => CROWD_CFGS.map((cfg) => createLiveCharCard(cfg, 0.34)),
    []
  );

  // Refs for billboarded meshes & moving doors/nozzle/dust
  const crowdMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const stageMeshRef = useRef<THREE.Mesh>(null);
  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const nozzleGroupRef = useRef<THREE.Group>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  const dustPosArr = useMemo(() => new Float32Array(DUST_COUNT * 3), []);

  useEffect(() => {
    return () => {
      screens.dispose();
      shadowTex.dispose();
      blastDoorTex.dispose();
      dustTex.dispose();
      outerTierGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      heroCard.dispose();
      fighterCard.dispose();
      womanCard.dispose();
      bizCard.dispose();
      crowdCards.forEach((c) => c.dispose());
    };
  }, [
    screens,
    shadowTex,
    blastDoorTex,
    mats,
    heroCard,
    fighterCard,
    womanCard,
    bizCard,
    crowdCards,
  ]);

  // === Determine mood & bright Game-Show Studio palette per shot ===
  const isConfiscate = t >= S5.s12_confiscation && t < S5.s13_nozzle_ceiling;
  const isFlamethrower =
    (t >= S5.s13_nozzle_ceiling && t < S5.act2_start) ||
    (t >= S5.s53b_nozzle_3min && t < S5.s54_marker_turn);
  const isFlameJet = t >= S5.s14_flamethrower_aim && t < S5.act2_start;
  const isAct5Fury = t >= S5.act5_start && t < S5.s54_marker_turn;
  const isTimer10m = t >= S5.s37_timer_10min && t < S5.s38_walk_to_cube;
  const isTimer3m = t >= S5.s53_timer_3min && t < S5.s53b_nozzle_3min;
  const isBrokenFloor = t >= S5.s40_shattered_tablet && t < S5.s41_crowd_idiot_1;
  const isGlassMacro =
    (t >= S5.s55_write_on_glass && t < S5.s56_crowd_reads) ||
    (t >= S5.s66_glass_question && t < S5.s67_final_cta);
  const isAct6Victory =
    t >= S5.s63_victory_99 && t < S5.s66_glass_question;
  const isAct6FinalCta = t >= S5.s67_final_cta;
  const isDangerRed = isConfiscate || isFlamethrower || isTimer10m || isAct5Fury;
  const isWarmGoldCube =
    t < S5.s02_crowd_pan ||
    (t >= S5.s06_cube_corner && t < S5.s07_tablet_macro) ||
    (t >= S5.s43_hero_calm_smile && t < S5.act4_start) ||
    isGlassMacro ||
    isAct6Victory;
  const mood: KlausMood = isConfiscate || isFlameJet || isGlassMacro
    ? "living_room"
    : isFlamethrower || isTimer10m || isAct5Fury
    ? "warm_bunker"
    : isWarmGoldCube
    ? "day_yard"
    : "cold_shock";

  // Synchronously update Klaus mood & crisp stadium fog (rich royal blue or crimson fury!)
  setKlausMood(mood);
  const fogColor = (isFlamethrower && !isFlameJet) || isTimer10m || isAct5Fury
    ? "#260912"
    : isConfiscate || isFlameJet
    ? "#261816"
    : isBrokenFloor
    ? "#0b142c"
    : "#0d1f47";
  const fogDensity = (isFlamethrower && !isFlameJet) || isTimer10m || isAct5Fury ? 0.017 : 0.012;
  if (!(scene.fog instanceof THREE.FogExp2)) {
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  } else {
    scene.fog.color.set(fogColor);
    scene.fog.density = fogDensity;
  }
  scene.background = new THREE.Color(fogColor);

  // Update dynamic wall timer screen (24h -> 06h -> 10m -> 03m -> clean dark blue during Act 6 victory!)
  const wallTimerMode =
    t >= S5.s62_counter_climb
      ? "victory"
      : t >= S5.s53_timer_3min
      ? "3m"
      : t >= S5.s37_timer_10min
      ? "10m"
      : t >= S5.s28_clock_18h
      ? "6h"
      : "24h";
  updateWallTimer(screens.wallTimer, wallTimerMode, t);

  // === Determine which principal is standing on the center stage beside the $1B cube ===
  const fighterOnStage =
    t >= S5.s17_fighter_threat && t < S5.s20_woman_cries;
  const womanOnStage =
    t >= S5.s20_woman_cries && t < S5.s22_crowd_turn_2;
  const bizOnStage =
    t >= S5.s23_biz_intro && t < S5.s28_clock_18h;
  const heroWalking =
    t >= S5.s38_walk_to_cube && t < S5.s39_lift_and_smash;
  const heroOnStage =
    t >= S5.s38_walk_to_cube;

  const walkP = heroWalking
    ? smoothstep(S5.s38_walk_to_cube, S5.s39_lift_and_smash, t)
    : 1.0;
  const stageCard: LiveCharCard | null = isGlassMacro
    ? null
    : fighterOnStage
    ? fighterCard
    : womanOnStage
    ? womanCard
    : bizOnStage
    ? bizCard
    : heroOnStage
    ? heroCard
    : null;
  const stagePos: [number, number, number] = heroWalking
    ? [lerp(-2.85, 0.0, walkP), 0.0, lerp(3.85, 2.72, walkP)]
    : isAct6FinalCta
    ? [0.42, 0.0, 2.82]
    : [0.0, 0.0, 2.72];

  // === Update crowd & featured character expressions (restrained living animation!) ===
  const isCrowdIgnore = t >= S5.s21_crowd_turn_1 && t < S5.s23_biz_intro;
  const isCrowdSkeptic = t >= S5.s26_crowd_skeptic && t < S5.s27_biz_crossed_out;
  const isCrowdBitter = t >= S5.s30_arena_deadlock && t < S5.act3_start;
  const isCrowdMocking = t >= S5.s41_crowd_idiot_1 && t < S5.s43_hero_calm_smile;
  const isCrowdReading = t >= S5.s56_crowd_reads && t < S5.s57_flip_fighter;
  const isCrowdFlipped = t >= S5.s57_flip_fighter && t < S5.act6_start;
  const isCrowdRushVote = t >= S5.act6_start && t < S5.s63_victory_99;
  const isCrowdCheering = t >= S5.s63_victory_99;

  crowdCards.forEach((card, idx) => {
    const cheerCycle = (["happy_relief", "amazed_smile", "eager_grin", "warm_smirk"] as const)[idx % 4];
    const rushCycle = idx === 5
      ? "eager_grin"
      : (["amazed_smile", "awe_gasp", "warm_smirk", "happy_relief"] as const)[idx % 4];
    const flipCycle = (["awe_gasp", "amazed_smile", "eager_grin", "warm_smirk"] as const)[idx % 4];
    const readCycle = idx === 1
      ? "suspicious"
      : (["deadpan", "nervous", "angry_scowl", "suspicious"] as const)[idx % 4];
    const furyCycle = idx === 4
      ? "angry_panic"
      : (["furious_shout", "angry_scowl", "angry_panic"] as const)[idx % 3];
    const mockCycle = (["eager_grin", "happy_relief", "awe_gasp", "deadpan"] as const)[idx % 4];
    const bitterCycle = (["angry_scowl", "angry_panic", "deadpan"] as const)[idx % 3];
    const greedyExpr = isCrowdCheering
      ? cheerCycle
      : isCrowdRushVote
      ? rushCycle
      : isCrowdFlipped
      ? flipCycle
      : isCrowdReading
      ? readCycle
      : isAct5Fury
      ? furyCycle
      : isCrowdIgnore
      ? "deadpan"
      : isCrowdMocking
      ? mockCycle
      : isCrowdSkeptic
      ? idx % 2 === 0
        ? "suspicious"
        : "deadpan"
      : isCrowdBitter
      ? bitterCycle
      : idx % 3 === 0
      ? "suspicious"
      : idx % 3 === 1
      ? "eager_grin"
      : "angry_scowl";
    const lookCycle = Math.sin(t * 0.8 + idx * 1.9);
    card.update({
      view: isCrowdIgnore ? "profile" : "front",
      facing: idx % 2 === 0 ? 1 : -1,
      expr: greedyExpr,
      armPose: isCrowdCheering
        ? idx % 2 === 0
          ? "raise_right"
          : "hips"
        : isCrowdRushVote
        ? "hold_phone"
        : isAct5Fury
        ? idx % 2 === 0
          ? "plead"
          : "hips"
        : isCrowdMocking && idx % 3 === 0
        ? "hips"
        : "idle",
      seated: true,
      walkPhase: 0,
      lookX: isCrowdIgnore
        ? 0.8
        : isCrowdReading
        ? 0
        : isCrowdSkeptic
        ? -0.4
        : lookCycle > 0.35
        ? 0.6
        : lookCycle < -0.35
        ? -0.6
        : 0,
      lookY:
        (t >= S5.s07_tablet_macro && t < S5.s11_no_sharing_card) || isCrowdRushVote
          ? 0.55
          : isCrowdReading
          ? -0.25
          : isCrowdIgnore
          ? 0.65
          : -0.05,
      headTilt: isAct5Fury
        ? Math.sin(t * 7.0 + idx) * 0.05
        : isCrowdRushVote || isCrowdCheering
        ? Math.sin(t * 5.2 + idx) * 0.05
        : isCrowdMocking
        ? Math.sin(t * 5.0 + idx) * 0.06
        : Math.sin(t * 0.7 + idx) * 0.03,
      mouthOpen: isAct5Fury
        ? 0.68 + 0.14 * Math.sin(t * 14 + idx)
        : isCrowdCheering
        ? 0.62
        : isCrowdRushVote
        ? 0.44
        : isCrowdFlipped
        ? 0.58
        : isCrowdMocking
        ? 0.52
        : isCrowdBitter
        ? 0.38
        : 0.05,
      liveTime: t,
      liveSeed: idx * 13 + 7,
    });
  });

  // Fighter #60 (Act 1 #03c/#08, Act 2 #17/#19/#32, Act 5 #51 ROAR -> #57 JAW-DROP SHOCK!)
  const isVoterTap = t >= S5.s08_voter_tap && t < S5.s09_no_self_vote;
  const isFighterThreat = t >= S5.s17_fighter_threat && t < S5.s18_fighter_zero_screen;
  const isFighterStunned = t >= S5.s19_fighter_stunned && t < S5.s20_woman_cries;
  const isFighterBurn = t >= S5.s32_fighter_burn && t < S5.act3_start;
  const isFighterFury = isAct5Fury;
  const isFighterFlipShock = t >= S5.s57_flip_fighter;
  fighterCard.update({
    view: "front",
    expr: isFighterFlipShock
      ? "shock"
      : isFighterStunned
      ? "shock"
      : isFighterFury
      ? "furious_shout"
      : isFighterThreat || isFighterBurn
      ? "angry_panic"
      : isVoterTap
      ? "suspicious"
      : "angry_scowl",
    armPose: isFighterThreat || isFighterFury
      ? "hips"
      : isVoterTap
      ? "hold_phone"
      : "idle",
    seated: !fighterOnStage,
    walkPhase: 0,
    bodyLean: isFighterThreat || isFighterFury ? 0.07 : isFighterBurn ? 0.04 : 0,
    lookX: isVoterTap ? Math.sin((t - S5.s08_voter_tap) * 4.5) * 0.65 : 0,
    lookY: isVoterTap ? 0.55 : isFighterFlipShock ? -0.15 : -0.05,
    headTilt: isFighterThreat || isFighterFury
      ? -0.06
      : isFighterStunned || isFighterFlipShock
      ? 0.04
      : isFighterBurn
      ? -0.05
      : 0,
    mouthOpen: isFighterFlipShock
      ? 0.88
      : isFighterThreat || isFighterFury
      ? 0.72 + 0.16 * Math.sin(t * 14)
      : isFighterStunned
      ? 0.42
      : isFighterBurn
      ? 0.35
      : isVoterTap
      ? 0.1
      : 0.35,
    sweat: isFighterStunned,
    liveTime: t,
    liveSeed: 60,
  });
  drawChestBadge(fighterCard, "60");

  // Woman (Act 1 #03b, Act 2 #20 crying, Act 5 #58 ECSTATIC SMILE FLIP!)
  const isWomanCrying = t >= S5.s20_woman_cries && t < S5.s22_crowd_turn_2;
  const isWomanFlipSmile = t >= S5.s58_flip_woman;
  womanCard.update({
    view: "front",
    expr: isWomanFlipSmile
      ? "happy_relief"
      : isAct5Fury
      ? "furious_shout"
      : isWomanCrying
      ? "sad_plead"
      : "suspicious",
    armPose: isWomanFlipSmile
      ? "hips"
      : isWomanCrying
      ? "plead"
      : t >= S5.s03_greedy_faces && t < S5.s04_arena_wide
      ? "hips"
      : "idle",
    seated: !womanOnStage,
    walkPhase: 0,
    headTilt: isWomanFlipSmile
      ? 0.05
      : isWomanCrying
      ? Math.sin((t - S5.s20_woman_cries) * 3.5) * 0.07
      : t >= S5.s03_greedy_faces && t < S5.s04_arena_wide
      ? -0.05
      : 0,
    mouthOpen: isWomanFlipSmile
      ? 0.65
      : isAct5Fury
      ? 0.55
      : isWomanCrying
      ? 0.45 + 0.18 * Math.sin(t * 10)
      : 0,
    lookX: isWomanCrying || isWomanFlipSmile ? 0 : 0.25,
    liveTime: t,
    liveSeed: 31,
  });
  if (isWomanCrying) {
    drawStreamingTears(womanCard, t);
  }

  // Businessman #18 (Act 1 #03a, Act 2 #23/#27, Act 5 #49 FURY -> #59 EAGER GRIN FLIP!)
  const isBizSmug =
    (t >= S5.s03_greedy_faces && t < S5.s04_arena_wide) ||
    (t >= S5.s23_biz_intro && t < S5.s26_crowd_skeptic);
  const isBizPanic = t >= S5.s27_biz_crossed_out && t < S5.s28_clock_18h;
  const isBizFlipSmile = t >= S5.s59_flip_biz;
  bizCard.update({
    view: "front",
    expr: isBizFlipSmile
      ? "amazed_smile"
      : isAct5Fury
      ? "angry_scowl"
      : isBizPanic
      ? "shock"
      : isBizSmug
      ? "eager_grin"
      : "suspicious",
    armPose: bizOnStage
      ? isBizPanic
        ? "plead"
        : "hold_pass"
      : isAct5Fury
      ? "hips"
      : t >= S5.s03_greedy_faces && t < S5.s04_arena_wide
      ? "hips"
      : "idle",
    seated: !bizOnStage,
    walkPhase: 0,
    mouthOpen: isBizFlipSmile
      ? 0.58
      : isAct5Fury
      ? 0.72
      : isBizPanic
      ? 0.55
      : isBizSmug
      ? 0.36
      : 0,
    sweat: isBizPanic,
    headTilt: isBizFlipSmile ? 0.04 : isBizPanic ? -0.05 : 0.04,
    liveTime: t,
    liveSeed: 18,
  });
  drawChestBadge(bizCard, "18");

  // Hero #47 (Kirill / Lukas — Act 3 -> Act 4 -> Act 5 #54 marker profile turn!)
  const isHeroEpiphany =
    t >= S5.s35_epiphany_face && t < S5.s36_loophole_yellow;
  const isHeroLifting =
    t >= S5.s39_lift_and_smash && t < B5.tablet_smash;
  const isHeroSmashing =
    t >= B5.tablet_smash && t < S5.s40_shattered_tablet;
  const isHeroCalmSmile =
    (t >= S5.s43_hero_calm_smile && t < S5.act4_start) ||
    (t >= S5.s47_green_reveal && t < S5.act5_start) ||
    t >= S5.act6_start;
  const isHeroConfident =
    t >= S5.act4_start && t < S5.s47_green_reveal;
  const isHeroMarkerTurn =
    t >= S5.s54_marker_turn && t < S5.s55_write_on_glass;

  const isHeroVictoryLaugh =
    t >= S5.s63_victory_99 && t < S5.s65_hero_orbit_cube;
  const isHeroVictoryProud =
    t >= S5.s65_hero_orbit_cube && t < S5.s66_glass_question;
  const isHeroKnowingSmirk =
    (t >= S5.s43_hero_calm_smile && t < S5.act4_start) ||
    (t >= S5.s47_green_reveal && t < S5.act5_start) ||
    isHeroMarkerTurn ||
    (t >= S5.act6_start && t < S5.s63_victory_99) ||
    isAct6FinalCta;

  heroCard.update({
    view: heroWalking || isHeroMarkerTurn ? "profile" : "front",
    facing: 1,
    expr: isHeroVictoryLaugh
      ? "happy_relief"
      : isHeroVictoryProud
      ? "amazed_smile"
      : isHeroKnowingSmirk
      ? "warm_smirk"
      : isHeroEpiphany
      ? "awe_gasp"
      : isHeroSmashing
      ? "furious_shout"
      : "neutral",
    armPose: isHeroMarkerTurn
      ? "point"
      : isAct6FinalCta
      ? "hold_phone"
      : isAct6Victory
      ? "hips"
      : isHeroLifting
      ? "raise_right"
      : isHeroSmashing
      ? "reach_button"
      : isHeroCalmSmile || isHeroConfident
      ? "hips"
      : t >= S5.s33_hero_intro && t < S5.s38_walk_to_cube
      ? "hold_phone"
      : "idle",
    seated: !heroOnStage,
    walkPhase: heroWalking ? (t - S5.s38_walk_to_cube) * 1.45 : 0,
    bodyLean: isHeroSmashing ? 0.14 : isHeroLifting ? -0.05 : 0,
    lookY:
      t >= S5.s33_hero_intro && t < S5.s35_epiphany_face
        ? 0.48
        : t >= S5.s46_no_tablet_pulse && t < S5.s47_math_98_vs_99
        ? 0.45
        : 0,
    headTilt: isAct6FinalCta
      ? Math.sin((t - S5.s67_final_cta) * 1.8) * 0.03
      : isHeroCalmSmile
      ? Math.sin((t - S5.s43_hero_calm_smile) * 2.1) * 0.04
      : isHeroEpiphany
      ? -0.04
      : 0,
    mouthOpen: isAct6Victory
      ? 0.56
      : isAct6FinalCta
      ? 0.24
      : isHeroCalmSmile
      ? 0.32
      : isHeroEpiphany
      ? 0.22
      : 0,
    liveTime: t,
    liveSeed: 47,
  });
  if (isHeroMarkerTurn) {
    drawProfileMarkerInHand(heroCard);
  } else if (!heroWalking) {
    drawChestBadge(heroCard, "47");
    if (isAct6FinalCta) {
      drawFrontMarkerInHand(heroCard);
    }
  }

  // === ACT 1 CAMERA CHOREOGRAPHY (14 crisp hard cuts matching reference!) ===
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let fov = 42;
  let focusDist = 5.0;

  if (t < S5.s02_crowd_pan) {
    // Shot #01 (0.00–1.56s): EXPLOSIVE HOOK — Cube SLAM + whip-zoom + orbital twist + impact shake!
    const p = clamp01(t / S5.s02_crowd_pan);
    const fastP = 1 - Math.pow(1 - p, 2.6);
    const shake =
      t >= 0.26 && t < 0.62
        ? Math.sin((t - 0.26) * 78) * 0.14 * Math.exp(-(t - 0.26) * 9)
        : 0;
    const orbAngle = lerp(0.72, 0.96, fastP);
    const dist = lerp(7.8, 5.15, fastP);
    camPos.set(
      Math.cos(orbAngle) * dist + shake,
      lerp(2.55, 1.92, fastP) + shake * 0.6,
      Math.sin(orbAngle) * dist
    );
    camLook.set(0.0, lerp(2.15, 1.85, fastP), 0.0);
    fov = lerp(48, 42, fastP);
    focusDist = dist;
  } else if (t < S5.s03_greedy_faces) {
    // Shot #02 (1.56–3.85s): Fast energetic tracking sweep across brightly lit tiered greedy seats!
    const p = smoothstep(S5.s02_crowd_pan, S5.s03_greedy_faces, t);
    const a = lerp(0.18, 1.05, p);
    camPos.set(Math.cos(a) * 1.65, lerp(2.65, 2.25, p), Math.sin(a) * 1.65);
    camLook.set(Math.cos(a + 0.16) * 6.3, 1.50, Math.sin(a + 0.16) * 6.3);
    fov = 43;
    focusDist = 4.8;
  } else if (t < S5.s04_arena_wide) {
    // Shot #03 (3.85–5.65s): 3 RAPID-FIRE GREEDY CLOSE-UP SNAP-CUTS (0.60s each: Biz #18 -> Woman -> Fighter #60!)
    const localT = t - S5.s03_greedy_faces;
    const dur = S5.s04_arena_wide - S5.s03_greedy_faces;
    const seg = dur / 3;
    const targetSlot =
      localT < seg
        ? CROWD_SLOTS.find((s) => s.isBiz)!
        : localT < seg * 2
        ? CROWD_SLOTS.find((s) => s.isWoman)!
        : CROWD_SLOTS.find((s) => s.isFighter)!;
    const subP = clamp01((localT % seg) / seg);
    const len = Math.hypot(targetSlot.x, targetSlot.z) || 1;
    const ux = targetSlot.x / len;
    const uz = targetSlot.z / len;
    const dist = lerp(2.35, 1.92, subP);
    camPos.set(
      targetSlot.x - ux * dist,
      1.66,
      targetSlot.z - uz * dist
    );
    camLook.set(targetSlot.x, 1.54, targetSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s05_doors_timer) {
    // Shot #04 (5.65–7.04s): Spiraling studio god-ray descent showing 40 illuminated seats encircling $1B cube!
    const p = smoothstep(S5.s04_arena_wide, S5.s05_doors_timer, t);
    const orb = lerp(-0.28, 0.08, p);
    const rad = lerp(10.6, 8.2, p);
    camPos.set(Math.sin(orb) * rad, lerp(12.2, 9.8, p), Math.cos(orb) * rad);
    camLook.set(0.0, 1.25, 0.0);
    fov = 52;
    focusDist = 12.5;
  } else if (t < S5.s06_cube_corner) {
    // Shot #05 (7.04–9.33s): Heavy blast doors SLAM shut (0..0.72s) -> clean full-frame 24:00:00 wall LED!
    const localT = t - S5.s05_doors_timer;
    if (localT < 0.72) {
      const slamShake =
        localT > 0.36
          ? Math.sin((localT - 0.36) * 70) * 0.09 * Math.exp(-(localT - 0.36) * 10)
          : 0;
      camPos.set(0.35 + slamShake, 2.2 + slamShake * 0.5, -4.6);
      camLook.set(0.0, 2.25, -10.2);
      fov = 44;
      focusDist = 5.6;
    } else {
      const p = smoothstep(0.72, 2.29, localT);
      // Positioned cleanly back so ALL of "ОСТАЛОСЬ 24:00:00 · 24 ЧАСА" fits with room above bottom captions!
      camPos.set(0.0, 4.75, lerp(-1.2, -1.8, p));
      camLook.set(0.0, 4.55, -10.2);
      fov = 42;
      focusDist = 8.8;
    }
  } else if (t < S5.s07_tablet_macro) {
    // Shot #06 (9.33–11.17s): Crisp angled corner push onto the $1B glass cube showing glass frame!
    const p = smoothstep(S5.s06_cube_corner, S5.s07_tablet_macro, t);
    camPos.set(lerp(-4.65, -4.0, p), lerp(2.55, 2.35, p), lerp(4.65, 4.0, p));
    camLook.set(0.0, 1.9, 0.0);
    fov = 42;
    focusDist = 5.8;
  } else if (t < S5.s08_voter_tap) {
    // Shot #07 (11.17–12.10s): Ambient arena backdrop behind crisp tablet macro overlay
    camPos.set(2.8, 3.2, 4.5);
    camLook.set(0.0, 1.2, 0.0);
    fov = 44;
    focusDist = 5.5;
  } else if (t < S5.s09_no_self_vote) {
    // Shot #08 (12.10–13.08s): Tight centered close-up on Fighter #60 secretly tapping his desk tablet!
    const p = smoothstep(S5.s08_voter_tap, S5.s09_no_self_vote, t);
    const fSlot = CROWD_SLOTS.find((s) => s.isFighter)!;
    const ux = fSlot.x / 5.15;
    const uz = fSlot.z / 5.15;
    const dist = lerp(2.25, 2.0, p);
    camPos.set(fSlot.x - ux * dist, 1.66, fSlot.z - uz * dist);
    camLook.set(fSlot.x, 1.48, fSlot.z);
    fov = 36;
    focusDist = dist;
  } else if (t < S5.s10_need_99_hud) {
    // Shot #09 (13.08–14.53s): Ambient backdrop behind red NO SELF VOTE tablet macro
    camPos.set(-2.8, 3.0, 4.4);
    camLook.set(0.0, 1.2, 0.0);
    fov = 44;
    focusDist = 5.5;
  } else if (t < S5.s11_no_sharing_card) {
    // Shot #10 (14.53–17.05s): High isometric arena overview behind gold "99 / 99 ГОЛОСОВ" HUD
    const p = smoothstep(S5.s10_need_99_hud, S5.s11_no_sharing_card, t);
    camPos.set(lerp(5.2, 4.4, p), lerp(10.6, 9.6, p), lerp(8.4, 7.6, p));
    camLook.set(0.0, 1.1, 0.0);
    fov = 50;
    focusDist = 12.0;
  } else if (t < S5.s12_confiscation) {
    // Shot #11 (17.05–19.65s): Moody arena backdrop behind red NO SHARING rule card
    camPos.set(0.0, 2.8, 5.2);
    camLook.set(0.0, 1.5, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s13_nozzle_ceiling) {
    // Shot #12 (19.65–21.50s): Bright warm-lit cash cube looking away from wall timer under slamming CONFISCATION stamp!
    const p = smoothstep(S5.s12_confiscation, S5.s13_nozzle_ceiling, t);
    const localT = t - S5.s12_confiscation;
    const shake =
      localT > 0.14
        ? Math.sin((localT - 0.14) * 62) * 0.07 * Math.exp(-(localT - 0.14) * 9)
        : 0;
    camPos.set(shake, 2.35 + shake * 0.4, lerp(-5.45, -4.85, p));
    camLook.set(0.0, 2.05, 0.0);
    fov = 44;
    focusDist = 5.1;
  } else if (t < S5.s14_flamethrower_aim) {
    // Shot #13 (21.50–22.95s): Dramatic low-to-high crimson ceiling angle revealing sleek hazard flamethrower!
    const p = smoothstep(S5.s13_nozzle_ceiling, S5.s14_flamethrower_aim, t);
    camPos.set(lerp(3.6, 3.05, p), lerp(2.85, 3.25, p), lerp(3.8, 3.25, p));
    camLook.set(0.0, lerp(5.45, 5.15, p), 0.0);
    fov = 44;
    focusDist = 5.0;
  } else if (t < S5.act2_start) {
    // Shot #14 (22.95–24.39s): High downward POV showing red flamethrower nozzle at top aiming down onto $1B cash cube!
    const p = smoothstep(S5.s14_flamethrower_aim, S5.act2_start, t);
    camPos.set(lerp(2.45, 2.15, p), lerp(6.05, 5.55, p), lerp(2.75, 2.35, p));
    camLook.set(0.0, 1.85, 0.0);
    fov = 48;
    focusDist = 5.4;
  }
  // =========================================================================
  // ACT 2 CAMERA CHOREOGRAPHY (18 fast hard cuts: War of Greed & Impasse!)
  // =========================================================================
  else if (t < S5.s16_greed_scowl) {
    // Shot #15 (24.39–25.08s): Fast snap close-up on greedy smug front-row rival!
    const p = smoothstep(S5.s15_greed_smirk, S5.s16_greed_scowl, t);
    const sl = CROWD_SLOTS[0];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.15, 1.85, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.66, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.54, sl.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s17_fighter_threat) {
    // Shot #16 (25.08–25.78s): Fast reverse close-up on scowling rival!
    const p = smoothstep(S5.s16_greed_scowl, S5.s17_fighter_threat, t);
    const sl = CROWD_SLOTS[4];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.15, 1.88, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.66, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.54, sl.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s18_fighter_zero_screen) {
    // Shot #17 (25.78–27.55s): Menacing Fighter #60 standing beside $1B glass cube threatening the arena!
    const p = smoothstep(S5.s17_fighter_threat, S5.s18_fighter_zero_screen, t);
    camPos.set(lerp(0.85, 0.35, p), lerp(1.38, 1.52, p), lerp(5.45, 4.75, p));
    camLook.set(0.0, 1.38, 2.72);
    fov = 38;
    focusDist = 2.6;
  } else if (t < S5.s19_fighter_stunned) {
    // Shot #18 (27.55–28.38s): Backdrop behind bold "УЧАСТНИК № 60: ? -> 0 ГОЛОСОВ" screen overlay
    camPos.set(0.0, 2.5, 5.2);
    camLook.set(0.0, 1.6, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s20_woman_cries) {
    // Shot #19 (28.38–29.19s): Tight close-up on Fighter #60 stunned by 0 votes!
    const p = smoothstep(S5.s19_fighter_stunned, S5.s20_woman_cries, t);
    camPos.set(lerp(-0.22, 0.18, p), 1.66, lerp(4.78, 4.52, p));
    camLook.set(0.0, 1.54, 2.72);
    fov = 34;
    focusDist = 1.95;
  } else if (t < S5.s21_crowd_turn_1) {
    // Shot #20 (29.19–30.98s): Tight emotional close-up on Woman in red crying & pleading beside $1B cube!
    const p = smoothstep(S5.s20_woman_cries, S5.s21_crowd_turn_1, t);
    camPos.set(lerp(-0.32, 0.12, p), 1.64, lerp(4.85, 4.48, p));
    camLook.set(0.0, 1.52, 2.72);
    fov = 34;
    focusDist = 1.95;
  } else if (t < S5.s22_crowd_turn_2) {
    // Shot #21 (30.98–31.82s): Clean OTS angle — Woman tucked cleanly in lower-left corner, seated crowd ignoring her!
    const p = smoothstep(S5.s21_crowd_turn_1, S5.s22_crowd_turn_2, t);
    camPos.set(lerp(-0.95, -0.78, p), 2.15, 2.05);
    camLook.set(0.45, 1.32, 5.4);
    fov = 44;
    focusDist = 3.8;
  } else if (t < S5.s23_biz_intro) {
    // Shot #22 (31.82–32.68s): Wide seated bench row ignoring her, staring straight down at tablets!
    const p = smoothstep(S5.s22_crowd_turn_2, S5.s23_biz_intro, t);
    camPos.set(lerp(-1.4, 1.2, p), 2.15, 1.95);
    camLook.set(0.0, 1.42, 6.2);
    fov = 44;
    focusDist = 4.6;
  } else if (t < S5.s24_biz_10m_card) {
    // Shot #23 (32.68–33.65s): Medium bright shot on Businessman #18 pitching beside the cash cube!
    const p = smoothstep(S5.s23_biz_intro, S5.s24_biz_10m_card, t);
    camPos.set(lerp(-0.75, -0.32, p), 1.52, lerp(5.35, 4.88, p));
    camLook.set(0.0, 1.44, 2.72);
    fov = 38;
    focusDist = 2.4;
  } else if (t < S5.s25_biz_smug) {
    // Shot #24 (33.65–35.25s): Backdrop behind crisp "$10 МЛН КАЖДОМУ" offer card macro!
    camPos.set(1.8, 2.4, 5.2);
    camLook.set(0.0, 1.6, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s26_crowd_skeptic) {
    // Shot #25 (35.25–36.15s): Tight confident close-up on Businessman #18 smiling smugly!
    const p = smoothstep(S5.s25_biz_smug, S5.s26_crowd_skeptic, t);
    camPos.set(0.15, 1.66, lerp(4.72, 4.46, p));
    camLook.set(0.0, 1.54, 2.72);
    fov = 34;
    focusDist = 1.9;
  } else if (t < S5.s27_biz_crossed_out) {
    // Shot #26 (36.15–37.25s): Skeptical crowd participants narrowing eyes distrustfully!
    const p = smoothstep(S5.s26_crowd_skeptic, S5.s27_biz_crossed_out, t);
    const sl = CROWD_SLOTS[5];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.45, 2.15, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.72, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.52, sl.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.s28_clock_18h) {
    // Shot #27 (37.25–39.59s): Medium shot on Businessman #18 panicking beneath slamming red penalty banner!
    const p = smoothstep(S5.s27_biz_crossed_out, S5.s28_clock_18h, t);
    const localT = t - S5.s27_biz_crossed_out;
    const shake =
      localT > 0.14
        ? Math.sin((localT - 0.14) * 58) * 0.06 * Math.exp(-(localT - 0.14) * 8)
        : 0;
    camPos.set(shake, 1.62, lerp(5.15, 4.78, p));
    camLook.set(0.0, 1.62, 2.72);
    fov = 38;
    focusDist = 2.3;
  } else if (t < S5.s29_leaderboard_max2) {
    // Shot #28 (39.59–41.35s): Dramatic low-to-high wide angle of $1B cube & exhausted arena below 17:53/06:06 clock!
    const p = smoothstep(S5.s28_clock_18h, S5.s29_leaderboard_max2, t);
    camPos.set(lerp(4.4, 3.6, p), lerp(2.2, 2.5, p), lerp(6.8, 6.2, p));
    camLook.set(0.0, 2.25, 0.0);
    fov = 48;
    focusDist = 7.4;
  } else if (t < S5.s30_arena_deadlock) {
    // Shot #29 (41.35–43.39s): Backdrop behind crisp "ГОЛОСА · ЛИДЕРЫ — МАКСИМУМ 2 ГОЛОСА" leaderboard UI!
    camPos.set(0.0, 6.5, 8.2);
    camLook.set(0.0, 1.5, 0.0);
    fov = 48;
    focusDist = 9.5;
  } else if (t < S5.s31_bitter_glare) {
    // Shot #30 (43.39–44.25s): High wide shot over crowd shoulders staring bitterly at the $1B cash cube!
    const p = smoothstep(S5.s30_arena_deadlock, S5.s31_bitter_glare, t);
    camPos.set(lerp(-1.2, 0.6, p), 3.65, 7.35);
    camLook.set(0.0, 1.55, 0.0);
    fov = 46;
    focusDist = 7.6;
  } else if (t < S5.s32_fighter_burn) {
    // Shot #31 (44.25–45.10s): Tight clenched-teeth angry close-up ("Если не мне –")!
    const p = smoothstep(S5.s31_bitter_glare, S5.s32_fighter_burn, t);
    const sl = CROWD_SLOTS[7];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.15, 1.85, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.66, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.54, sl.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.act3_start) {
    // Shot #32 (45.10–46.08s): Tight menacing close-up on Fighter #60 ("пусть деньги сгорят!")!
    const p = smoothstep(S5.s32_fighter_burn, S5.act3_start, t);
    const fSlot = CROWD_SLOTS.find((s) => s.isFighter)!;
    const len = Math.hypot(fSlot.x, fSlot.z) || 1;
    const dist = lerp(2.2, 1.85, p);
    camPos.set(fSlot.x - (fSlot.x / len) * dist, 1.66, fSlot.z - (fSlot.z / len) * dist);
    camLook.set(fSlot.x, 1.54, fSlot.z);
    fov = 34;
    focusDist = dist;
  }
  // =========================================================================
  // ACT 3 CAMERA CHOREOGRAPHY — THE NUCLEAR MID RE-HOOK (11 shots #33–#43!)
  // =========================================================================
  else if (t < S5.s34_rules_read) {
    // Shot #33 (46.08–47.75s): Dramatic push-in isolating bright orange Hero #47 seated calmly in the blue crowd!
    const p = smoothstep(S5.s33_hero_intro, S5.s34_rules_read, t);
    const hSlot = CROWD_SLOTS.find((s) => s.isHero)!;
    const len = Math.hypot(hSlot.x, hSlot.z) || 1;
    const dist = lerp(3.45, 2.25, p);
    camPos.set(
      hSlot.x - (hSlot.x / len) * dist,
      lerp(1.88, 1.62, p),
      hSlot.z - (hSlot.z / len) * dist
    );
    camLook.set(hSlot.x, 1.38, hSlot.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.s35_epiphany_face) {
    // Shot #34 (47.75–49.45s): Arena backdrop behind crisp 5-Rule Tablet sheet
    camPos.set(-2.4, 2.8, 4.8);
    camLook.set(0.0, 1.5, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s36_loophole_yellow) {
    // Shot #35 (49.45–50.25s): Tight 0.80s Hero close-up (~60% head width) — eyes widen on loophole epiphany!
    const p = smoothstep(S5.s35_epiphany_face, S5.s36_loophole_yellow, t);
    const hSlot = CROWD_SLOTS.find((s) => s.isHero)!;
    const len = Math.hypot(hSlot.x, hSlot.z) || 1;
    const dist = lerp(2.05, 1.78, p);
    camPos.set(
      hSlot.x - (hSlot.x / len) * dist,
      1.66,
      hSlot.z - (hSlot.z / len) * dist
    );
    camLook.set(hSlot.x, 1.54, hSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s37_timer_10min) {
    // Shot #36 (50.25–51.08s): Backdrop behind bright YELLOW LOOPHOLE HIGHLIGHT rules sheet!
    camPos.set(-2.2, 2.8, 4.6);
    camLook.set(0.0, 1.5, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s38_walk_to_cube) {
    // Shot #37 (51.08–53.14s): Crimson red alarm backdrop behind giant ticking 10:00 countdown!
    camPos.set(0.0, 4.6, -2.0);
    camLook.set(0.0, 4.5, -10.2);
    fov = 44;
    focusDist = 8.2;
  } else if (t < S5.s39_lift_and_smash) {
    // Shot #38 (53.14–54.35s): Tracking camera INSIDE inner ring (zero spectator heads blocking!) following orange Hero #47 striding to cube!
    camPos.set(
      lerp(-2.35, -0.45, walkP),
      1.52,
      lerp(4.78, 4.58, walkP)
    );
    camLook.set(stagePos[0] + 0.25, 1.18, stagePos[2] - 0.55);
    fov = 44;
    focusDist = 2.6;
  } else if (t < S5.s40_shattered_tablet) {
    // Shot #39 (54.35–56.05s): Dramatic push + tilt UP framing BOTH Hero & full lifted tablet -> WHIP-DOWN + SHAKE on SMASH!
    const preSmash = smoothstep(S5.s39_lift_and_smash, B5.tablet_smash, t);
    const postSmash = smoothstep(B5.tablet_smash, B5.tablet_smash + 0.24, t);
    const smashShake =
      t >= B5.tablet_smash + 0.14
        ? Math.sin((t - B5.tablet_smash - 0.14) * 84) *
          0.14 *
          Math.exp(-(t - B5.tablet_smash - 0.14) * 9)
        : 0;
    camPos.set(
      lerp(-0.45, 0.22, preSmash) + smashShake,
      lerp(1.48, 1.82, preSmash) - postSmash * 0.55 + smashShake * 0.5,
      lerp(5.85, 5.35, preSmash)
    );
    camLook.set(0.0, lerp(1.62, 1.88, preSmash) - postSmash * 1.15, 2.82);
    fov = lerp(40, 44, postSmash);
    focusDist = 2.8;
  } else if (t < S5.s41_crowd_idiot_1) {
    // Shot #40 (56.05–56.71s): Tight low floor macro on the SHATTERED SPIDERWEB TABLET + crackling sparks!
    const p = smoothstep(S5.s40_shattered_tablet, S5.s41_crowd_idiot_1, t);
    camPos.set(lerp(0.18, -0.14, p), lerp(0.92, 0.78, p), lerp(4.05, 3.85, p));
    camLook.set(0.0, 0.04, 3.16);
    fov = 40;
    focusDist = 1.15;
  } else if (t < S5.s42_crowd_idiot_2) {
    // Shot #41 (56.71–57.68s): Mocking crowd reaction #1 (Biz #18 & neighbors laughing/staring in disbelief!)
    const p = smoothstep(S5.s41_crowd_idiot_1, S5.s42_crowd_idiot_2, t);
    const bSlot = CROWD_SLOTS.find((s) => s.isBiz)!;
    const len = Math.hypot(bSlot.x, bSlot.z) || 1;
    const dist = lerp(2.55, 2.25, p);
    camPos.set(bSlot.x - (bSlot.x / len) * dist, 1.72, bSlot.z - (bSlot.z / len) * dist);
    camLook.set(bSlot.x, 1.50, bSlot.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.s43_hero_calm_smile) {
    // Shot #42 (57.68–58.65s): Mocking crowd reaction #2 (opposite bench row shaking heads!)
    const p = smoothstep(S5.s42_crowd_idiot_2, S5.s43_hero_calm_smile, t);
    const sl = CROWD_SLOTS[5];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.55, 2.22, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.72, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.50, sl.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.act4_start) {
    // Shot #43 (58.65–60.50s): Tight ~60% close-up on Kirill #47's serene confident smile ("даже не оправдывается!")!
    const p = smoothstep(S5.s43_hero_calm_smile, S5.act4_start, t);
    camPos.set(lerp(0.18, -0.06, p), 1.66, lerp(4.78, 4.42, p));
    camLook.set(0.0, 1.54, 2.72);
    fov = 34;
    focusDist = 1.9;
  }
  // =========================================================================
  // ACT 4 CAMERA CHOREOGRAPHY — THE GENIUS MATH REVEAL (Shots #44–#47)
  // =========================================================================
  else if (t < S5.s45_need_99_foreign) {
    // Shot #44 (60.50–63.20s): High isometric shot looking down at orange Kirill #47 & $1B cube under "-1 ГОЛОС" badge!
    const p = smoothstep(S5.s44_minus_one_vote, S5.s45_need_99_foreign, t);
    camPos.set(lerp(2.8, 2.2, p), lerp(5.8, 5.1, p), lerp(6.6, 5.8, p));
    camLook.set(0.0, 1.35, 1.4);
    fov = 46;
    focusDist = 6.8;
  } else if (t < S5.s46_no_tablet_pulse) {
    // Shot #45 (63.20–65.80s): High wide arena overview behind giant gold "99 ЧУЖИХ ГОЛОСОВ" card!
    const p = smoothstep(S5.s45_need_99_foreign, S5.s46_no_tablet_pulse, t);
    camPos.set(lerp(-0.6, 0.2, p), lerp(10.8, 9.6, p), lerp(8.4, 7.4, p));
    camLook.set(0.0, 1.2, 0.0);
    fov = 50;
    focusDist = 11.8;
  } else if (t < S5.s47_math_98_vs_99) {
    // Shot #46 (65.80–69.16s): Downward 3/4 shot showing Kirill #47 standing calmly above red-pulsing shattered tablet!
    const p = smoothstep(S5.s46_no_tablet_pulse, S5.s47_math_98_vs_99, t);
    camPos.set(lerp(0.55, 0.25, p), lerp(2.55, 2.28, p), lerp(5.65, 5.15, p));
    camLook.set(0.0, 0.72, 2.96);
    fov = 42;
    focusDist = 3.0;
  } else if (t < S5.act5_start) {
    // Shot #47 (69.16–75.93s): Medium-wide framing orange Kirill #47 cleanly below the 98/99 ❌ vs 99/99 ✅ split cards!
    const p = smoothstep(S5.s47_math_98_vs_99, S5.act5_start, t);
    camPos.set(lerp(-1.15, -0.65, p), lerp(2.05, 1.92, p), lerp(6.45, 5.85, p));
    camLook.set(lerp(-0.35, -0.15, p), 1.65, 1.85);
    fov = 44;
    focusDist = 4.2;
  }
  // =========================================================================
  // ACT 5 CAMERA CHOREOGRAPHY — RED FURY, 03:00 & MYSTERY LINE (12 shots #48–#59)
  // =========================================================================
  else if (t < S5.s49_fury_biz) {
    // Shot #48 (75.93–76.78s): Crimson fury close-up on raging front-row rival!
    const p = smoothstep(S5.s48_fury_1, S5.s49_fury_biz, t);
    const sl = CROWD_SLOTS[0];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.2, 1.88, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.66, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.54, sl.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s50_fury_crowd) {
    // Shot #49 (76.78–77.72s): Crimson fury close-up on raging Businessman #18!
    const p = smoothstep(S5.s49_fury_biz, S5.s50_fury_crowd, t);
    const bSlot = CROWD_SLOTS.find((s) => s.isBiz)!;
    const len = Math.hypot(bSlot.x, bSlot.z) || 1;
    const dist = lerp(2.25, 1.92, p);
    camPos.set(bSlot.x - (bSlot.x / len) * dist, 1.66, bSlot.z - (bSlot.z / len) * dist);
    camLook.set(bSlot.x, 1.54, bSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s51_fury_fighter) {
    // Shot #50 (77.72–78.65s): Crimson fury medium shot on shouting crowd bench!
    const p = smoothstep(S5.s50_fury_crowd, S5.s51_fury_fighter, t);
    const sl = CROWD_SLOTS[5];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.65, 2.30, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.72, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.50, sl.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.s52_ready_burn) {
    // Shot #51 (78.65–79.62s): Tight crimson roar close-up on Fighter #60 ("чем достанется ТЕБЕ!")!
    const p = smoothstep(S5.s51_fury_fighter, S5.s52_ready_burn, t);
    const fSlot = CROWD_SLOTS.find((s) => s.isFighter)!;
    const len = Math.hypot(fSlot.x, fSlot.z) || 1;
    const dist = lerp(2.15, 1.82, p);
    camPos.set(fSlot.x - (fSlot.x / len) * dist, 1.66, fSlot.z - (fSlot.z / len) * dist);
    camLook.set(fSlot.x, 1.54, fSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s53_timer_3min) {
    // Shot #52 (79.62–81.63s): Dramatic warm-crimson glass cube with defiant angry arena behind!
    const p = smoothstep(S5.s52_ready_burn, S5.s53_timer_3min, t);
    camPos.set(lerp(4.4, 3.85, p), lerp(2.35, 2.15, p), lerp(4.75, 4.15, p));
    camLook.set(0.0, 1.85, 0.0);
    fov = 44;
    focusDist = 5.8;
  } else if (t < S5.s53b_nozzle_3min) {
    // Shot #53a (81.63–82.46s): Backdrop behind giant pulsing 03:00 crimson countdown!
    camPos.set(0.0, 4.6, -2.0);
    camLook.set(0.0, 4.5, -10.2);
    fov = 44;
    focusDist = 8.2;
  } else if (t < S5.s54_marker_turn) {
    // Shot #53b (82.46–83.29s): Dramatic low-upward shot on primed red-hot flamethrower nozzle descending!
    const p = smoothstep(S5.s53b_nozzle_3min, S5.s54_marker_turn, t);
    camPos.set(lerp(3.2, 2.6, p), lerp(3.1, 3.5, p), lerp(3.4, 2.8, p));
    camLook.set(0.0, 5.25, 0.0);
    fov = 42;
    focusDist = 4.6;
  } else if (t < S5.s55_write_on_glass) {
    // Shot #54 (83.29–84.42s): Bright clarity snap! Kirill #47 centered cleanly in profile pulling marker & turning to glass cube!
    const p = smoothstep(S5.s54_marker_turn, S5.s55_write_on_glass, t);
    camPos.set(lerp(2.45, 2.15, p), lerp(1.52, 1.56, p), lerp(3.42, 3.12, p));
    camLook.set(0.0, 1.46, lerp(2.74, 2.52, p));
    fov = 40;
    focusDist = 2.5;
  } else if (t < S5.s56_crowd_reads) {
    // Shot #55 (84.42–86.52s): Bright crisp glass cube wall macro behind animated Bézier hand writing ONE line!
    const p = smoothstep(S5.s55_write_on_glass, S5.s56_crowd_reads, t);
    camPos.set(lerp(-0.42, 0.42, p), 2.12, 3.35);
    camLook.set(lerp(-0.14, 0.24, p), 2.04, 0.0);
    fov = 42;
    focusDist = 3.35;
  } else if (t < S5.s57_flip_fighter) {
    // Shot #56 (86.52–87.35s): Front-row spectators squinting toward glass cube reading the secret line!
    const p = smoothstep(S5.s56_crowd_reads, S5.s57_flip_fighter, t);
    const sl = CROWD_SLOTS[1];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(2.75, 2.35, p);
    camPos.set(sl.x - (sl.x / len) * dist, 1.72, sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.52, sl.z);
    fov = 38;
    focusDist = dist;
  } else if (t < S5.s58_flip_woman) {
    // Shot #57 (87.35–87.98s): LIGHTNING 0.63s SHOCK CUT — Fighter #60 jaw-dropped!
    const p = smoothstep(S5.s57_flip_fighter, S5.s58_flip_woman, t);
    const fSlot = CROWD_SLOTS.find((s) => s.isFighter)!;
    const len = Math.hypot(fSlot.x, fSlot.z) || 1;
    const dist = lerp(2.15, 1.88, p);
    camPos.set(fSlot.x - (fSlot.x / len) * dist, 1.66, fSlot.z - (fSlot.z / len) * dist);
    camLook.set(fSlot.x, 1.54, fSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s59_flip_biz) {
    // Shot #58 (87.98–88.62s): LIGHTNING 0.64s ECSTATIC CUT — Woman beaming wide smile!
    const p = smoothstep(S5.s58_flip_woman, S5.s59_flip_biz, t);
    const wSlot = CROWD_SLOTS.find((s) => s.isWoman)!;
    const len = Math.hypot(wSlot.x, wSlot.z) || 1;
    const dist = lerp(2.15, 1.88, p);
    camPos.set(wSlot.x - (wSlot.x / len) * dist, 1.66, wSlot.z - (wSlot.z / len) * dist);
    camLook.set(wSlot.x, 1.54, wSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.act6_start) {
    // Shot #59 (88.62–89.35s): LIGHTNING 0.73s GRIN CUT — Businessman #18 amazed & eager!
    const p = smoothstep(S5.s59_flip_biz, S5.act6_start, t);
    const bSlot = CROWD_SLOTS.find((s) => s.isBiz)!;
    const len = Math.hypot(bSlot.x, bSlot.z) || 1;
    const dist = lerp(2.15, 1.88, p);
    camPos.set(bSlot.x - (bSlot.x / len) * dist, 1.66, bSlot.z - (bSlot.z / len) * dist);
    camLook.set(bSlot.x, 1.54, bSlot.z);
    fov = 34;
    focusDist = dist;
  } else if (t < S5.s61_tablet_vote_47) {
    // Shot #60 (89.35–90.42s): Crowd rushing eagerly to grab & tap tablets for Kirill!
    const p = smoothstep(S5.s60_rush_vote, S5.s61_tablet_vote_47, t);
    const sl = CROWD_SLOTS[5];
    const len = Math.hypot(sl.x, sl.z) || 1;
    const dist = lerp(3.35, 2.65, p);
    camPos.set(sl.x - (sl.x / len) * dist, lerp(1.92, 1.68, p), sl.z - (sl.z / len) * dist);
    camLook.set(sl.x, 1.38, sl.z);
    fov = 44;
    focusDist = dist;
  } else if (t < S5.s62_counter_climb) {
    // Shot #61 (90.42–91.78s): Soft blurred arena backdrop behind interactive № 47 tablet vote macro!
    camPos.set(0.0, 2.2, 5.2);
    camLook.set(0.0, 1.6, 0.0);
    fov = 42;
    focusDist = 5.2;
  } else if (t < S5.s64_hero_triumph_cu) {
    // Shots #62–#63 (91.78–96.03s): Kirill + gleaming $1B cube cleanly in lower half below giant live scoreboard (50->80->98->99/99)!
    const p = smoothstep(S5.s62_counter_climb, S5.s64_hero_triumph_cu, t);
    camPos.set(0.0, lerp(3.85, 3.45, p), lerp(6.85, 6.15, p));
    camLook.set(0.0, lerp(2.85, 2.68, p), 0.0);
    fov = 48;
    focusDist = 6.5;
  } else if (t < S5.s65_hero_orbit_cube) {
    // Shot #64 (96.03–96.57s): Tight heroic triumphant close-up of beaming Kirill #47 in front of cash stacks!
    const p = smoothstep(S5.s64_hero_triumph_cu, S5.s65_hero_orbit_cube, t);
    camPos.set(0.0, lerp(1.56, 1.60, p), lerp(4.78, 4.46, p));
    camLook.set(0.0, 1.50, 2.72);
    fov = 34;
    focusDist = 1.95;
  } else if (t < S5.s66_glass_question) {
    // Shot #65 (96.57–97.91s): Sweeping golden high-angle orbit — Kirill cleanly LEFT-CENTER (full uncropped) beside gleaming $1B cube on RIGHT!
    const p = smoothstep(S5.s65_hero_orbit_cube, S5.s66_glass_question, t);
    const orb = lerp(0.56, 0.28, p);
    const dist = lerp(6.65, 5.95, p);
    camPos.set(Math.sin(orb) * dist, lerp(3.25, 2.85, p), Math.cos(orb) * dist);
    camLook.set(0.05, 1.48, 0.95);
    fov = 48;
    focusDist = dist;
  } else if (t < S5.s67_final_cta) {
    // Shot #66 (97.91–99.75s): Clean bright glass wall macro showing the cursive scribbled line behind giant golden "?"!
    const p = smoothstep(S5.s66_glass_question, S5.s67_final_cta, t);
    camPos.set(lerp(-0.22, 0.22, p), 1.84, 3.55);
    camLook.set(0.05, 1.80, 0.0);
    fov = 42;
    focusDist = 3.55;
  } else {
    // Shot #67 (99.75–102.52s): Iconic Viral Closing Frame — smiling Kirill #47 holding marker cleanly uncropped in LEFT-CENTER + scribbled glass wall receding RIGHT!
    const p = smoothstep(S5.s67_final_cta, B5.total_dur, t);
    camPos.set(lerp(2.25, 2.08, p), 1.54, lerp(4.42, 4.24, p));
    camLook.set(0.18, 1.54, 2.15);
    fov = 48;
    focusDist = 2.8;
  }

  // Synchronously apply camera position & orientation before PostStack renders
  camera.position.copy(camPos);
  if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(camLook);
  camera.updateMatrixWorld();

  // Synchronously animate blast doors, flamethrower descent, billboards, and deterministic dust
  useFrame(() => {
    // Blast doors slam shut at Shot #05 (t >= s05_doors_timer)
    const doorClose = smoothstep(
      S5.s05_doors_timer + 0.04,
      S5.s05_doors_timer + 0.40,
      t
    );
    const doorOffset = lerp(2.45, 1.26, doorClose);
    if (leftDoorRef.current) leftDoorRef.current.position.x = -doorOffset;
    if (rightDoorRef.current) rightDoorRef.current.position.x = doorOffset;

    // Flamethrower nozzle drops down during Act 1 (#13–#14) AND Act 5 (#53b)!
    const nozzleAct1 = t >= S5.s13_nozzle_ceiling && t < S5.act2_start;
    const nozzleAct5 = t >= S5.s53b_nozzle_3min && t < S5.s54_marker_turn;
    const nozzleDrop = nozzleAct1
      ? smoothstep(S5.s13_nozzle_ceiling, S5.s13_nozzle_ceiling + 0.75, t)
      : nozzleAct5
      ? smoothstep(S5.s53b_nozzle_3min, S5.s53b_nozzle_3min + 0.45, t)
      : 0;
    if (nozzleGroupRef.current) {
      nozzleGroupRef.current.position.y = lerp(9.4, 5.45, nozzleDrop);
    }

    // Y-axis billboard all 2D character planes toward camera
    for (let i = 0; i < CROWD_SLOTS.length; i++) {
      const m = crowdMeshRefs.current[i];
      if (!m) continue;
      const s = CROWD_SLOTS[i];
      m.rotation.y = Math.atan2(camPos.x - s.x, camPos.z - s.z);
    }
    if (stageMeshRef.current) {
      stageMeshRef.current.rotation.y = Math.atan2(
        camPos.x - stagePos[0],
        camPos.z - stagePos[2]
      );
    }

    // Deterministic floating dust motion
    if (dustGeoRef.current) {
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = DUST_SEEDS[i];
        dustPosArr[i * 3] = d.x + Math.sin(t * d.sp + d.ph) * 0.28;
        dustPosArr[i * 3 + 1] = d.y + Math.cos(t * d.sp * 0.7 + d.ph) * 0.22;
        dustPosArr[i * 3 + 2] = d.z + Math.sin(t * d.sp * 0.8 + d.ph * 1.4) * 0.28;
      }
      const attr = dustGeoRef.current.getAttribute("position") as THREE.BufferAttribute;
      if (attr) attr.needsUpdate = true;
    }
  });

  // Also set initial transforms synchronously so frame 0 / remotion still matches 100%
  const doorCloseNow = smoothstep(
    S5.s05_doors_timer + 0.04,
    S5.s05_doors_timer + 0.40,
    t
  );
  const doorOffNow = lerp(2.45, 1.26, doorCloseNow);
  const nozzleAct1Now = t >= S5.s13_nozzle_ceiling && t < S5.act2_start;
  const nozzleAct5Now = t >= S5.s53b_nozzle_3min && t < S5.s54_marker_turn;
  const nozzleYNow = lerp(
    9.4,
    5.45,
    nozzleAct1Now
      ? smoothstep(S5.s13_nozzle_ceiling, S5.s13_nozzle_ceiling + 0.75, t)
      : nozzleAct5Now
      ? smoothstep(S5.s53b_nozzle_3min, S5.s53b_nozzle_3min + 0.45, t)
      : 0
  );
  for (let i = 0; i < DUST_COUNT; i++) {
    const d = DUST_SEEDS[i];
    dustPosArr[i * 3] = d.x + Math.sin(t * d.sp + d.ph) * 0.28;
    dustPosArr[i * 3 + 1] = d.y + Math.cos(t * d.sp * 0.7 + d.ph) * 0.22;
    dustPosArr[i * 3 + 2] = d.z + Math.sin(t * d.sp * 0.8 + d.ph * 1.4) * 0.28;
  }

  // Opening Cube Drop Slam physics (0.00 -> 0.28s drop + tiny crisp elastic bounce!)
  const cubeDropY =
    t < 0.28
      ? (1 - (t / 0.28) * (t / 0.28)) * 1.75
      : t < 0.44
      ? Math.sin(((t - 0.28) / 0.16) * Math.PI) * 0.09
      : 0;
  const showBills =
    t < S5.s02_crowd_pan ||
    (t >= S5.s04_arena_wide && t < S5.s05_doors_timer) ||
    (t >= S5.s65_hero_orbit_cube && t < S5.s66_glass_question);
  const flameIntensity = isFlameJet
    ? clamp01((t - S5.s14_flamethrower_aim - 0.08) / 0.22) *
      (0.86 + 0.14 * Math.sin(t * 42))
    : nozzleAct5Now
    ? 0.34 * (0.8 + 0.2 * Math.sin(t * 48)) // menacing primed pilot flame flicker at 03:00!
    : 0;

  return (
    <>
      {/* === BALANCED HIGH-CONTRAST STUDIO KLAUS LIGHTING (rich, vibrant, zero blow-out!) === */}
      <hemisphereLight
        args={[
          isConfiscate || isGlassMacro
            ? "#ffe8d0"
            : isFlameJet
            ? "#ffb87a"
            : isAct5Fury || isFlamethrower
            ? "#ff5260"
            : "#8ec0ff",
          isConfiscate || isGlassMacro
            ? "#604538"
            : isFlameJet
            ? "#4f2114"
            : isAct5Fury || isFlamethrower
            ? "#4a0c18"
            : "#2c3c6b",
          isConfiscate || isGlassMacro
            ? 1.35
            : isFlameJet
            ? 1.05
            : isAct5Fury
            ? 1.15
            : isFlamethrower
            ? 0.85
            : 1.05,
        ]}
      />
      {/* Single 2048x2048 directionalLight shadow caster */}
      <directionalLight
        position={[5.5, 11.5, 6.5]}
        intensity={
          isConfiscate || isGlassMacro
            ? 2.15
            : isWarmGoldCube
            ? 1.85
            : isAct5Fury
            ? 1.95
            : isFlameJet
            ? 1.65
            : 1.95
        }
        color={
          isConfiscate || isGlassMacro
            ? "#ffe6cc"
            : isWarmGoldCube
            ? "#fff2db"
            : isAct5Fury
            ? "#ff9ea8"
            : isFlameJet
            ? "#ffc996"
            : "#e8f2ff"
        }
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={26}
      />
      {/* Non-shadow local studio bounce lights (NEVER castShadow on pointLights!) */}
      <pointLight
        position={[2.2, 6.0, 2.2]}
        intensity={isFlameJet ? 22 : isAct5Fury ? 24 : isConfiscate ? 14 : 11}
        distance={20}
        decay={2}
        color={
          isFlameJet
            ? "#ff7e24"
            : isAct5Fury
            ? "#ff2a3c"
            : isConfiscate
            ? "#ffd6b0"
            : "#ffefc8"
        }
      />
      <pointLight
        position={[-4.5, 4.2, 4.8]}
        intensity={isAct5Fury ? 26 : 18}
        distance={20}
        decay={2}
        color={(isFlamethrower && !isFlameJet) || isAct5Fury ? "#ff2e44" : "#6bbcff"}
      />
      <pointLight
        position={[4.5, 4.2, 4.8]}
        intensity={isAct5Fury ? 24 : 16}
        distance={20}
        decay={2}
        color={isAct5Fury ? "#ff384c" : "#8cc4ff"}
      />
      <pointLight
        position={[0.0, 3.2, -6.5]}
        intensity={14}
        distance={14}
        decay={2}
        color="#8ec4ff"
      />

      {/* === CIRCULAR VOTING ARENA ARCHITECTURE === */}
      {/* Main floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={mats.floorMat}
        receiveShadow
      >
        <circleGeometry args={[12.5, 48]} />
      </mesh>
      {/* Glowing concentric floor neon rings */}
      {[3.4, 4.85, 6.85].map((rad, idx) => (
        <mesh
          key={idx}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.014, 0]}
          material={isDangerRed ? mats.redGlowMat : mats.cyanLedMat}
        >
          <ringGeometry args={[rad - 0.04, rad + 0.04, 64]} />
        </mesh>
      ))}
      {/* Raised outer seating tier (hollow curved ring — inner pit stays cleanly at y=0.0!) */}
      <mesh geometry={outerTierGeo} position={[0, 0, 0]} material={mats.tierMat} receiveShadow />
      {/* Outer arena cylindrical walls */}
      <mesh position={[0, 5.2, 0]} material={mats.wallMat}>
        <cylinderGeometry args={[11.2, 11.2, 10.6, 40, 1, true]} />
      </mesh>
      {/* Vertical steel arena ribs + glowing studio light strips around perimeter */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <group key={i}>
            <mesh
              position={[Math.cos(a) * 10.85, 5.0, Math.sin(a) * 10.85]}
              rotation={[0, -a, 0]}
              material={mats.steelMat}
            >
              <boxGeometry args={[0.38, 10.2, 0.45]} />
            </mesh>
            {/* Bright vertical studio neon accent inside rib */}
            <mesh
              position={[Math.cos(a) * 10.58, 3.4, Math.sin(a) * 10.58]}
              rotation={[0, -a, 0]}
              material={isFlamethrower || isAct5Fury ? mats.redGlowMat : mats.studioStripMat}
            >
              <boxGeometry args={[0.08, 4.8, 0.14]} />
            </mesh>
          </group>
        );
      })}
      {/* Horizontal glowing studio light ring behind Tier 2 (eliminates dark void behind faces!) */}
      <mesh position={[0, 2.65, 0]} rotation={[Math.PI / 2, 0, 0]} material={isFlamethrower || isAct5Fury ? mats.redGlowMat : mats.studioStripMat}>
        <torusGeometry args={[10.55, 0.08, 8, 64]} />
      </mesh>
      <mesh position={[0, 4.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={isFlamethrower || isAct5Fury ? mats.redGlowMat : mats.cyanLedMat}>
        <torusGeometry args={[10.55, 0.06, 8, 64]} />
      </mesh>
      {/* Overhead circular $1,000,000,000 LED ring banner — tucked high at y=8.4, r=8.8 so it frames wide shots cleanly! */}
      <mesh position={[0, 8.4, 0]} material={mats.bannerMat}>
        <cylinderGeometry args={[8.8, 8.8, 0.85, 48, 1, true]} />
      </mesh>

      {/* === GIANT CENTRAL $1B GLASS CASH CUBE (with opening Drop-Slam animation!) === */}
      <group position={[0, 0, 0]}>
        {/* Steel base plinth */}
        <mesh position={[0, 0.14, 0]} material={mats.darkSteelMat} castShadow receiveShadow>
          <boxGeometry args={[3.55, 0.28, 3.55]} />
        </mesh>
        <group position={[0, cubeDropY, 0]}>
          {/* Main massive stack of $100 bill bundles */}
          <mesh position={[0, 1.48, 0]} material={mats.cashMat} castShadow receiveShadow>
            <boxGeometry args={[2.76, 2.42, 2.76]} />
          </mesh>
          {/* Stepped top pallets of cash for rich silhouette */}
          <mesh position={[-0.32, 2.82, -0.25]} material={mats.cashMat} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.34, 1.75]} />
          </mesh>
          <mesh position={[0.45, 2.78, 0.38]} material={mats.cashMat} castShadow receiveShadow>
            <boxGeometry args={[1.25, 0.26, 1.35]} />
          </mesh>

          {/* Glass cube walls */}
          <mesh position={[0, 1.88, 0]} material={mats.glassMat}>
            <boxGeometry args={[3.22, 3.22, 3.22]} />
          </mesh>
          {/* Permanent illegible marker scribble decal on front glass wall after Shot #55! */}
          {t >= S5.s56_crowd_reads ? (
            <mesh position={[0.18, 1.78, 1.64]} material={mats.scribbleMat}>
              <planeGeometry args={[2.15, 0.80]} />
            </mesh>
          ) : null}
          {/* 4 crisp corner steel frame posts + top/bottom edge rails */}
          {[
            [-1.62, -1.62],
            [1.62, -1.62],
            [-1.62, 1.62],
            [1.62, 1.62],
          ].map(([px, pz], idx) => (
            <mesh
              key={idx}
              position={[px, 1.88, pz]}
              material={mats.steelMat}
              castShadow
            >
              <boxGeometry args={[0.11, 3.3, 0.11]} />
            </mesh>
          ))}
          {/* Top horizontal glass frame rails */}
          {[
            { p: [0, 3.5, -1.62] as [number, number, number], s: [3.35, 0.11, 0.11] as [number, number, number] },
            { p: [0, 3.5, 1.62] as [number, number, number], s: [3.35, 0.11, 0.11] as [number, number, number] },
            { p: [-1.62, 3.5, 0] as [number, number, number], s: [0.11, 0.11, 3.35] as [number, number, number] },
            { p: [1.62, 3.5, 0] as [number, number, number], s: [0.11, 0.11, 3.35] as [number, number, number] },
          ].map((r, i) => (
            <mesh key={i} position={r.p} material={mats.steelMat} castShadow>
              <boxGeometry args={r.s} />
            </mesh>
          ))}
        </group>
      </group>

      {/* === 28 FLYING 3D $100 DOLLAR BILLS (kinetic opening hook burst!) === */}
      {showBills
        ? BILL_SEEDS.map((b, idx) => {
            const bt = Math.max(0, t - 0.18);
            const r = b.r0 + Math.min(2.6, bt * b.rSpeed);
            const a = b.angle + bt * 0.45;
            const by = ((b.y0 + bt * b.ySpeed) % 4.4) + 0.4;
            return (
              <mesh
                key={idx}
                position={[Math.cos(a) * r, by, Math.sin(a) * r]}
                rotation={[
                  bt * b.spinX + b.ph,
                  bt * b.spinY + b.ph,
                  Math.sin(bt * 2.5 + b.ph) * 0.6,
                ]}
                material={mats.billMat}
              >
                <planeGeometry args={[0.38, 0.19]} />
              </mesh>
            );
          })
        : null}

      {/* === HEAVY BLAST DOORS + GIANT 24:00:00 WALL LED (z = -10.2) === */}
      <group position={[0, 0, -10.2]}>
        {/* Door frame */}
        <mesh position={[-2.75, 2.25, 0.15]} material={mats.darkSteelMat}>
          <boxGeometry args={[0.55, 4.6, 0.55]} />
        </mesh>
        <mesh position={[2.75, 2.25, 0.15]} material={mats.darkSteelMat}>
          <boxGeometry args={[0.55, 4.6, 0.55]} />
        </mesh>
        {/* Sliding left & right blast doors */}
        <mesh
          ref={leftDoorRef}
          position={[-doorOffNow, 2.2, 0]}
          material={mats.blastDoorMat}
        >
          <boxGeometry args={[2.5, 4.4, 0.28]} />
        </mesh>
        <mesh
          ref={rightDoorRef}
          position={[doorOffNow, 2.2, 0]}
          material={mats.blastDoorMat}
        >
          <boxGeometry args={[2.5, 4.4, 0.28]} />
        </mesh>
        {/* Giant wall countdown LED above blast doors */}
        <mesh position={[0, 4.95, 0.22]} material={mats.darkSteelMat}>
          <boxGeometry args={[4.6, 2.95, 0.18]} />
        </mesh>
        <mesh position={[0, 4.95, 0.34]} material={mats.screenMat}>
          <planeGeometry args={[4.3, 2.68]} />
        </mesh>
      </group>

      {/* === OVERHEAD FLAMETHROWER NOZZLE (drops down at Shot #13–#14!) === */}
      <group ref={nozzleGroupRef} position={[0, nozzleYNow, 0]}>
        {/* Ceiling truss mount */}
        <mesh position={[0, 1.2, 0]} material={mats.darkSteelMat}>
          <cylinderGeometry args={[0.38, 0.44, 1.4, 20]} />
        </mesh>
        {/* Yellow/black hazard striped barrel */}
        <mesh position={[0, 0.15, 0]} material={mats.hazardMat}>
          <cylinderGeometry args={[0.42, 0.36, 0.95, 24]} />
        </mesh>
        {/* Tapered steel nozzle tip */}
        <mesh position={[0, -0.52, 0]} material={mats.darkSteelMat}>
          <cylinderGeometry args={[0.34, 0.24, 0.46, 24]} />
        </mesh>
        {/* Glowing red igniter ring */}
        <mesh position={[0, -0.76, 0]} material={mats.redGlowMat}>
          <torusGeometry args={[0.21, 0.055, 12, 24]} />
        </mesh>
        {/* === REAL 3D VOLUMETRIC FLAME JET + EMBERS (Shot #14!) === */}
        {flameIntensity > 0.02 ? (
          <group position={[0, -0.78, 0]}>
            {/* Outer roaring crimson flame cone */}
            <mesh
              position={[0, -1.15 * flameIntensity, 0]}
              scale={[1.0 + 0.12 * Math.sin(t * 36), flameIntensity, 1.0 + 0.12 * Math.cos(t * 31)]}
              material={mats.flameOuterMat}
            >
              <coneGeometry args={[0.82, 2.35, 20, 1, true]} />
            </mesh>
            {/* Mid blazing orange flame cone */}
            <mesh
              position={[0, -0.95 * flameIntensity, 0]}
              scale={[1.0 + 0.1 * Math.cos(t * 44), flameIntensity, 1.0 + 0.1 * Math.sin(t * 39)]}
              material={mats.flameMidMat}
            >
              <coneGeometry args={[0.56, 1.92, 20, 1, true]} />
            </mesh>
            {/* Hot white-yellow inner core */}
            <mesh
              position={[0, -0.68 * flameIntensity, 0]}
              scale={[1.0, flameIntensity, 1.0]}
              material={mats.flameCoreMat}
            >
              <coneGeometry args={[0.30, 1.35, 16, 1, true]} />
            </mesh>
            {/* 24 Deterministic flying sparks shooting out toward the cash cube */}
            {SPARK_SEEDS.map((sp, k) => {
              const prog = ((t * sp.speed + sp.ph) % 1.0);
              const sr = prog * sp.spread;
              const sy = -0.25 - prog * 2.25;
              return (
                <mesh
                  key={k}
                  position={[Math.cos(sp.a) * sr, sy, Math.sin(sp.a) * sr]}
                  material={mats.sparkMat}
                >
                  <sphereGeometry args={[0.045 * (1 - prog * 0.65), 6, 6]} />
                </mesh>
              );
            })}
          </group>
        ) : null}
      </group>

      {/* === FEATURED STANDING CHARACTER ON CENTER STAGE (Act 2: Fighter #60 / Woman / Biz #18!) === */}
      {stageCard ? (
        <group position={stagePos}>
          <mesh
            position={[0, 0.02, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mats.shadowMat}
          >
            <planeGeometry args={[1.38, 1.38]} />
          </mesh>
          <mesh
            ref={stageMeshRef}
            position={[0, 1.06, 0]}
            rotation={[0, Math.atan2(camPos.x - stagePos[0], camPos.z - stagePos[2]), 0]}
            material={stageCard.mat}
          >
            <planeGeometry args={[1.28, 2.12]} />
          </mesh>
        </group>
      ) : null}

      {/* === ANIMATED 3D LIFTED / SMASHED TABLET PROP & SHARDS (Act 3 #39–#40 & Act 4!) === */}
      {t >= S5.s39_lift_and_smash && t < B5.tablet_smash + 0.18 ? (() => {
        const liftP = smoothstep(S5.s39_lift_and_smash, B5.tablet_smash, t);
        const slamP = smoothstep(B5.tablet_smash, B5.tablet_smash + 0.18, t);
        const ty = lerp(1.86, 2.28, liftP) * (1 - slamP) + 0.06 * slamP;
        const tz = lerp(2.85, 3.16, slamP);
        const rotX = lerp(-0.22, -Math.PI * 0.48, slamP);
        return (
          <group position={[0.16 * (1 - slamP), ty, tz]} rotation={[rotX, 0.12 * (1 - slamP), 0.14 * (1 - slamP)]}>
            <mesh material={mats.steelMat}>
              <boxGeometry args={[0.42, 0.56, 0.04]} />
            </mesh>
            <mesh position={[0, 0, 0.024]} material={mats.cyanLedMat}>
              <planeGeometry args={[0.35, 0.49]} />
            </mesh>
          </group>
        );
      })() : null}

      {/* Permanent shattered spiderweb tablet on arena floor after smash (Shot #40 & Act 4 #46!) */}
      {t >= B5.tablet_smash + 0.16 ? (
        <group position={[0.0, 0.035, 3.16]}>
          <mesh rotation={[-Math.PI / 2, 0, 0.22]} material={mats.brokenTabletMat} receiveShadow>
            <boxGeometry args={[0.64, 0.88, 0.04]} />
          </mesh>
          {/* Pulsing red holographic beacon ring around shattered tablet in Act 4 (#44–#46)! */}
          {t >= S5.act4_start && t < S5.s47_math_98_vs_99 ? (() => {
            const rp = (t * 1.15) % 1.0;
            const sc = 0.55 + rp * 0.95;
            return (
              <mesh
                position={[0, 0.02, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[sc, sc, 1]}
                material={mats.redGlowMat}
              >
                <ringGeometry args={[0.56, 0.63, 32]} />
              </mesh>
            );
          })() : null}
        </group>
      ) : null}

      {/* Explosive glass shard burst + crackling electric sparks on tablet impact (#39b–#40!) */}
      {t >= B5.tablet_smash + 0.14 && t < S5.s41_crowd_idiot_1 ? (
        <group position={[0.0, 0.08, 3.16]}>
          {SPARK_SEEDS.slice(0, 16).map((sp, k) => {
            const dt = Math.max(0, t - (B5.tablet_smash + 0.14));
            const burst = Math.min(1.0, dt * 2.4);
            const r = sp.spread * 0.65 * burst + (k % 3) * 0.06;
            const sy = Math.max(0.02, 0.62 * burst - 0.58 * burst * burst) + (k % 2) * 0.04 * Math.sin(t * 32 + k);
            return (
              <mesh
                key={k}
                position={[Math.cos(sp.a) * r, sy, Math.sin(sp.a) * r]}
                rotation={[t * 6 + k, t * 8 + k, k]}
                material={k % 3 === 0 ? mats.redGlowMat : mats.shardMat}
              >
                <boxGeometry args={[0.06, 0.03, 0.015]} />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* === 40 SEATED ARENA PARTICIPANTS (with glowing desks + soft contact shadows) === */}
      {CROWD_SLOTS.map((slot, idx) => {
        // Hide participant from their bench seat while they are standing on center stage (zero clones!)
        const hideSeatChar =
          (slot.isFighter && fighterOnStage) ||
          (slot.isWoman && womanOnStage) ||
          (slot.isBiz && bizOnStage) ||
          (slot.isHero && heroOnStage);
        const card = slot.isHero
          ? heroCard
          : slot.isFighter
          ? fighterCard
          : slot.isWoman
          ? womanCard
          : slot.isBiz
          ? bizCard
          : crowdCards[slot.cfgIdx];
        const yawToCenter = Math.atan2(-slot.x, -slot.z);
        const inX = slot.x - Math.cos(slot.angle) * 0.72;
        const inZ = slot.z - Math.sin(slot.angle) * 0.72;
        const baseY = slot.y;
        return (
          <group key={slot.id}>
            {/* Low sleek individual voting console desk (never blocks close-up torsos!) */}
            <group position={[inX, baseY, inZ]} rotation={[0, yawToCenter, 0]}>
              <mesh position={[0, 0.28, 0]} material={mats.deskMat} castShadow receiveShadow>
                <boxGeometry args={[0.96, 0.56, 0.30]} />
              </mesh>
              <mesh
                position={[0, 0.58, -0.02]}
                rotation={[-0.32, 0, 0]}
                material={isDangerRed ? mats.redGlowMat : mats.cyanLedMat}
              >
                <boxGeometry args={[0.42, 0.035, 0.26]} />
              </mesh>
            </group>
            {!hideSeatChar ? (
              <>
                <mesh
                  position={[slot.x, baseY + 0.02, slot.z]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  material={mats.shadowMat}
                >
                  <planeGeometry args={[1.25, 1.25]} />
                </mesh>
                <mesh
                  ref={(el) => {
                    crowdMeshRefs.current[idx] = el;
                  }}
                  position={[slot.x, baseY + 0.96, slot.z]}
                  rotation={[0, Math.atan2(camPos.x - slot.x, camPos.z - slot.z), 0]}
                  material={card.mat}
                >
                  <planeGeometry args={[1.18, 1.96]} />
                </mesh>
              </>
            ) : null}
          </group>
        );
      })}

      {/* === DETERMINISTIC FLOATING ARENA DUST MOTES === */}
      <points>
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[dustPosArr, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.14}
          map={dustTex}
          color={isDangerRed ? "#ff8a75" : "#a8d4ff"}
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* === KLAUS POST-PROCESSING STACK (Bright Studio Grade!) === */}
      <PostStack
        focus={focusDist}
        cInf={3.5}
        ink={{ widthNear: 3.6, widthFar: 2.2 }}
        bloomIntensity={0.38}
        grade="day"
        chromaticAberration={0.0012}
        filmGrain={0.014}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep05EineMilliarde: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Shift subtitles to top during floor macro (#40), Act 4 infographics (#44, #45, #47), and Act 6 scoreboard (#62–#63)!
  const isSubTop =
    (t >= S5.s40_shattered_tablet && t < S5.s41_crowd_idiot_1) ||
    (t >= S5.s44_minus_one_vote && t < S5.s46_no_tablet_pulse) ||
    (t >= S5.s47_math_98_vs_99 && t < S5.act5_start) ||
    (t >= S5.s62_counter_climb && t < S5.s64_hero_triumph_cu);

  return (
    <AbsoluteFill style={{ background: "#070e22" }}>
      <Audio src={staticFile("episodes/ep05-eine-milliarde/mix.wav")} />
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
        <ArenaScene t={t} frame={frame} />
      </ThreeCanvas>

      <Ep05HudOverlays t={t} />

      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={isSubTop ? "top" : "bottom"}
          fontSize={58}
        />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
