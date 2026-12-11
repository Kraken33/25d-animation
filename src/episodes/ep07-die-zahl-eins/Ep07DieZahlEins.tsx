import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import { createLiveCharCard, type LiveCharCard } from "../../engine/liveChar";
import {
  applyKlausWorldShader,
  setKlausMood,
  type KlausMood,
} from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep07-die-zahl-eins/voice/words.json";
import {
  BAKER_CFG,
  CROWD_1_CFG,
  CROWD_2_CFG,
  CROWD_3_CFG,
  HERO_CFG,
  HERO_PAST_CFG,
  MIA_CFG,
  STRANGER_CFG,
  TIM_CFG,
} from "./cast";
import { B7, createEp07Screens, S7 } from "./screens";
import { Ep07HudOverlays } from "./HudOverlays";

export const EP07_FRAMES = B7.total_frames;
const WORDS = wordsData as WordTiming[];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * clamp01(p);
}

function smoothstep(a: number, b: number, x: number): number {
  const u = clamp01((x - a) / Math.max(1e-5, b - a));
  return u * u * (3 - 2 * u);
}

function makeWorldMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

/** Deterministic floating sunlit pollen / atmospheric dust particles */
const DUST_COUNT = 85;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 16,
    y: 0.4 + h(2) * 6.5,
    z: (h(3) - 0.5) * 24 - 2,
    sp: 0.22 + h(4) * 0.40,
    ph: h(5) * Math.PI * 2,
  };
});

/** Stylized painterly European street tree */
const StreetTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  trunkMat: THREE.MeshStandardMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  foliageAccentMat: THREE.MeshStandardMaterial;
}> = ({ position, scale = 1, trunkMat, foliageMat, foliageAccentMat }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 1.35, 0]} material={trunkMat} castShadow receiveShadow>
      <cylinderGeometry args={[0.14, 0.22, 2.7, 8]} />
    </mesh>
    <mesh position={[0, 3.05, 0]} material={foliageMat} castShadow>
      <dodecahedronGeometry args={[1.18, 1]} />
    </mesh>
    <mesh position={[0.68, 2.72, 0.32]} material={foliageAccentMat} castShadow>
      <dodecahedronGeometry args={[0.78, 1]} />
    </mesh>
    <mesh position={[-0.65, 2.85, -0.25]} material={foliageMat} castShadow>
      <dodecahedronGeometry args={[0.82, 1]} />
    </mesh>
  </group>
);

/** Classic European cast-iron streetlamp with warm glowing lantern */
const StreetLamp: React.FC<{
  position: [number, number, number];
  metalMat: THREE.MeshStandardMaterial;
  lit?: boolean;
}> = ({ position, metalMat, lit = true }) => (
  <group position={position}>
    <mesh position={[0, 2.15, 0]} material={metalMat} castShadow>
      <cylinderGeometry args={[0.06, 0.11, 4.3, 8]} />
    </mesh>
    <mesh position={[0, 0.22, 0]} material={metalMat} castShadow>
      <cylinderGeometry args={[0.16, 0.22, 0.44, 8]} />
    </mesh>
    <mesh position={[0, 4.48, 0]}>
      <cylinderGeometry args={[0.24, 0.16, 0.42, 6]} />
      <meshStandardMaterial
        color={lit ? "#fff3cf" : "#8fa0b5"}
        emissive={lit ? "#ffca6e" : "#111824"}
        emissiveIntensity={lit ? 1.4 : 0.1}
        roughness={0.35}
      />
    </mesh>
    <mesh position={[0, 4.78, 0]} material={metalMat}>
      <coneGeometry args={[0.30, 0.22, 6]} />
    </mesh>
  </group>
);

type CharKey =
  | "hero"
  | "heroPast"
  | "mia"
  | "tim"
  | "baker"
  | "stranger"
  | "crowd1"
  | "crowd2"
  | "crowd3"
  | "crowd4";

const Ep07Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const bounce1Ref = useRef<THREE.PointLight>(null);
  const bounce2Ref = useRef<THREE.PointLight>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  const screens = useMemo(() => createEp07Screens(), []);
  const contactShadowTex = useMemo(() => createContactShadowTexture(), []);

  // Shared Klaus painterly 3D materials (clean broad shading, zero noisy wall bumpMaps!)
  const mats = useMemo(() => {
    return {
      cobble: makeWorldMat({ map: screens.cobbleTex, color: "#c2bbb5", roughness: 0.88 }),
      sidewalk: makeWorldMat({ color: "#cfc6bc", roughness: 0.90 }),
      curb: makeWorldMat({ color: "#9c948c", roughness: 0.88 }),
      wallOchre: makeWorldMat({ color: "#d6a46c", roughness: 0.88 }),
      wallCream: makeWorldMat({ color: "#e3d4be", roughness: 0.90 }),
      wallTerracotta: makeWorldMat({ color: "#b86b54", roughness: 0.88 }),
      wallSage: makeWorldMat({ color: "#7f998a", roughness: 0.88 }),
      wallSlate: makeWorldMat({ color: "#586882", roughness: 0.86 }),
      roofTile: makeWorldMat({ color: "#6e3b34", roughness: 0.84 }),
      woodDark: makeWorldMat({ color: "#4d3222", roughness: 0.84 }),
      woodWarm: makeWorldMat({ color: "#8c5b36", roughness: 0.82 }),
      cafeTeal: makeWorldMat({ color: "#2d4b52", roughness: 0.80 }),
      awningRed: makeWorldMat({ color: "#a83b36", roughness: 0.86 }),
      awningCream: makeWorldMat({ color: "#f2e5cf", roughness: 0.86 }),
      ironDark: makeWorldMat({ color: "#232836", roughness: 0.65, metalness: 0.25 }),
      foliageWarm: makeWorldMat({ color: "#6e8c50", roughness: 0.92 }),
      foliageGold: makeWorldMat({ color: "#c28c3e", roughness: 0.92 }),
      shutterBlue: makeWorldMat({ color: "#46637d", roughness: 0.84 }),
      glassDay: makeWorldMat({ color: "#698bb0", roughness: 0.28, metalness: 0.15 }),
      cafeFloor: makeWorldMat({ color: "#6b482e", roughness: 0.80 }),
      cafeWallWarm: makeWorldMat({ color: "#d6b084", roughness: 0.88 }),
      cafeBoothRed: makeWorldMat({ color: "#8c373c", roughness: 0.90 }),
      ceramicCup: makeWorldMat({ color: "#f5eee4", roughness: 0.45 }),
      coffeeDark: makeWorldMat({ color: "#3b2012", roughness: 0.35 }),
      duskStreet: makeWorldMat({ color: "#323d52", roughness: 0.85 }),
      wetAsphalt: makeWorldMat({ color: "#252e3f", roughness: 0.36, metalness: 0.16 }),
      wetSidewalk: makeWorldMat({ color: "#454f63", roughness: 0.52, metalness: 0.08 }),
      stripeWhite: makeWorldMat({ color: "#d8e0ec", roughness: 0.55 }),
      stormWallDark: makeWorldMat({ color: "#2b3347", roughness: 0.82 }),
      stormWallBrick: makeWorldMat({ color: "#42323d", roughness: 0.84 }),
      truckCab: makeWorldMat({ color: "#243044", roughness: 0.42, metalness: 0.32 }),
      truckBox: makeWorldMat({ color: "#768396", roughness: 0.52, metalness: 0.22 }),
      chrome: makeWorldMat({ color: "#c2cee0", roughness: 0.28, metalness: 0.65 }),
      shoeBlue: makeWorldMat({ color: "#2e547d", roughness: 0.65 }),
      shoeSole: makeWorldMat({ color: "#e6ecf5", roughness: 0.72 }),
      bridgeStone: makeWorldMat({ color: "#4e596e", roughness: 0.78 }),
      riverDark: makeWorldMat({ color: "#142238", roughness: 0.25, metalness: 0.35 }),
      cloudDark: new THREE.MeshStandardMaterial({ color: "#1b2438", roughness: 0.96, metalness: 0.0 }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
    };
  }, [screens, contactShadowTex]);

  // Live 2D Bézier Character Card Pool (Y-axis billboarded PlaneGeometry + Klaus char shader)
  const chars = useMemo(() => {
    const mk = (cfg: typeof HERO_CFG, height = 1.74) => ({
      card: createLiveCharCard(cfg, 0.14),
      height,
    });
    return {
      hero: mk(HERO_CFG, 1.74),
      heroPast: mk(HERO_PAST_CFG, 1.74),
      mia: mk(MIA_CFG, 1.66),
      tim: mk(TIM_CFG, 1.78),
      baker: mk(BAKER_CFG, 1.80),
      stranger: mk(STRANGER_CFG, 1.76),
      crowd1: mk(CROWD_1_CFG, 1.68),
      crowd2: mk(CROWD_2_CFG, 1.80),
      crowd3: mk(CROWD_3_CFG, 1.70),
      crowd4: mk(CROWD_2_CFG, 1.76),
    };
  }, []);

  // Floating 3D Diegetic Number Materials (one per character slot, dynamically swappable)
  const numMats = useMemo(() => {
    const mkNum = (tex: THREE.CanvasTexture) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    return {
      hero: mkNum(screens.num1Pale),
      heroPast: mkNum(screens.num1Pale),
      mia: mkNum(screens.num38Gold),
      tim: mkNum(screens.num14Gold),
      baker: mkNum(screens.num5Amber),
      stranger: mkNum(screens.num0Cold),
      crowd1: mkNum(screens.num41Gold),
      crowd2: mkNum(screens.num27Gold),
      crowd3: mkNum(screens.num22Gold),
      crowd4: mkNum(screens.num19Gold),
    };
  }, [screens]);

  // Soft radial dust particle sprite texture
  const dustTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(255, 242, 200, 0.95)");
    g.addColorStop(0.5, "rgba(255, 215, 140, 0.35)");
    g.addColorStop(1, "rgba(255, 200, 120, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  // Soft feathered golden god-ray shaft texture (zero hard cone edges!)
  const sunbeamTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    // Vertical falloff + soft horizontal feather
    const hGrad = ctx.createLinearGradient(0, 0, 256, 0);
    hGrad.addColorStop(0.0, "rgba(255, 220, 120, 0)");
    hGrad.addColorStop(0.22, "rgba(255, 224, 130, 0.38)");
    hGrad.addColorStop(0.50, "rgba(255, 242, 185, 0.85)");
    hGrad.addColorStop(0.78, "rgba(255, 224, 130, 0.38)");
    hGrad.addColorStop(1.0, "rgba(255, 220, 120, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 256, 512);
    ctx.globalCompositeOperation = "destination-in";
    const vGrad = ctx.createLinearGradient(0, 0, 0, 512);
    vGrad.addColorStop(0.0, "rgba(255,255,255,0.0)");
    vGrad.addColorStop(0.14, "rgba(255,255,255,0.95)");
    vGrad.addColorStop(0.76, "rgba(255,255,255,0.55)");
    vGrad.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 256, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  // Radiant golden sun disc breaking between dark parting storm clouds
  const sunDiscTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0.0, "rgba(255, 252, 230, 1.0)");
    g.addColorStop(0.22, "rgba(255, 232, 145, 0.92)");
    g.addColorStop(0.52, "rgba(255, 190, 74, 0.42)");
    g.addColorStop(1.0, "rgba(255, 160, 40, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const dustInitPos = useMemo(() => {
    const arr = new Float32Array(DUST_COUNT * 3);
    DUST_SEEDS.forEach((s, i) => {
      arr[i * 3] = s.x;
      arr[i * 3 + 1] = s.y;
      arr[i * 3 + 2] = s.z;
    });
    return arr;
  }, []);

  const act1GroupRef = useRef<THREE.Group>(null);
  const act2GroupRef = useRef<THREE.Group>(null);
  const act3GroupRef = useRef<THREE.Group>(null);
  const bridgeGroupRef = useRef<THREE.Group>(null);
  const truckGroupRef = useRef<THREE.Group>(null);
  const shoeStepRef = useRef<THREE.Group>(null);
  const pedSignalMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const blazeRingRef = useRef<THREE.Mesh>(null);
  const goldBurstRef = useRef<THREE.Mesh>(null);
  const sunbeamRef = useRef<THREE.Mesh>(null);
  const sunDiscRef = useRef<THREE.Mesh>(null);
  const cloudLeftRef = useRef<THREE.Group>(null);
  const cloudRightRef = useRef<THREE.Group>(null);
  const hazardMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const steamRefs = useRef<Array<THREE.Mesh | null>>([]);
  const drizzleRefs = useRef<Array<THREE.Mesh | null>>([]);
  const rainRefs = useRef<Array<THREE.Mesh | null>>([]);
  const bridgeRainRefs = useRef<Array<THREE.Mesh | null>>([]);
  const rippleRefs = useRef<Array<THREE.Mesh | null>>([]);

  const charRefs = useRef<Record<CharKey, THREE.Group | null>>({
    hero: null,
    heroPast: null,
    mia: null,
    tim: null,
    baker: null,
    stranger: null,
    crowd1: null,
    crowd2: null,
    crowd3: null,
    crowd4: null,
  });
  const charPlaneRefs = useRef<Record<CharKey, THREE.Mesh | null>>({
    hero: null,
    heroPast: null,
    mia: null,
    tim: null,
    baker: null,
    stranger: null,
    crowd1: null,
    crowd2: null,
    crowd3: null,
    crowd4: null,
  });
  const numPlaneRefs = useRef<Record<CharKey, THREE.Mesh | null>>({
    hero: null,
    heroPast: null,
    mia: null,
    tim: null,
    baker: null,
    stranger: null,
    crowd1: null,
    crowd2: null,
    crowd3: null,
    crowd4: null,
  });

  // Dispose GPU resources on unmount
  useEffect(() => {
    return () => {
      Object.values(chars).forEach((c) => c.card.dispose());
      Object.values(numMats).forEach((m) => m.dispose());
      dustTex.dispose();
      sunbeamTex.dispose();
      sunDiscTex.dispose();
    };
  }, [chars, numMats, dustTex, sunbeamTex, sunDiscTex]);

  // Dynamic razor-sharp DOF focus target (cInf=0 prevents soapy blur on aerial/top-down shots like S02!)
  const dofFocusRef = useRef(4.0);

  // Per-frame deterministic director (all camera, mood, lighting, character & floating number updates)
  const updateScene = (time: number) => {
    const cam = camera as THREE.PerspectiveCamera;
    let camX = 0, camY = 1.6, camZ = 6.2;
    let lookX = 0, lookY = 1.45, lookZ = 0;
    let fov = 38;
    let roll = 0;

    let mood: KlausMood = "golden_street";
    let skyHex = "#95b9df";
    let fogHex = "#d8c4ae";
    let fogDensity = 0.013;
    let dirColor = "#ffdfad";
    let dirInt = 2.15;
    let dirPos: [number, number, number] = [9, 13, 8];
    let hemiSky = "#b5d6ff";
    let hemiGround = "#d49a6a";
    let hemiInt = 0.92;
    let b1Color = "#ffba66";
    let b1Int = 0.55;
    let b1Pos: [number, number, number] = [-4.2, 2.2, -1.5];
    let b2Color = "#ffaa52";
    let b2Int = 0.45;
    let b2Pos: [number, number, number] = [4.5, 2.2, -7.5];

    // Toggle scene sets cleanly by act
    const inAct1 = time < S7.s12_cafe_table_wide;
    const inAct2 = time >= S7.s12_cafe_table_wide && time < S7.s19_rain_downpour_wide;
    const inBridge = time >= S7.s44_flashback_bridge_wide && time < S7.s47_clouds_part_sky;
    const inAct3Plus = time >= S7.s19_rain_downpour_wide && !inBridge;
    if (act1GroupRef.current) act1GroupRef.current.visible = inAct1;
    if (act2GroupRef.current) act2GroupRef.current.visible = inAct2;
    if (act3GroupRef.current) act3GroupRef.current.visible = inAct3Plus;
    if (bridgeGroupRef.current) bridgeGroupRef.current.visible = inBridge;
    if (truckGroupRef.current) truckGroupRef.current.visible = false;
    if (shoeStepRef.current) shoeStepRef.current.visible = false;
    if (blazeRingRef.current) blazeRingRef.current.visible = false;
    if (goldBurstRef.current) goldBurstRef.current.visible = false;
    if (sunbeamRef.current) sunbeamRef.current.visible = false;
    if (sunDiscRef.current) sunDiscRef.current.visible = false;
    if (cloudLeftRef.current) cloudLeftRef.current.visible = false;
    if (cloudRightRef.current) cloudRightRef.current.visible = false;

    // Helper: hide all characters initially
    const hideAll = () => {
      (Object.keys(charRefs.current) as CharKey[]).forEach((k) => {
        const g = charRefs.current[k];
        if (g) g.visible = false;
      });
    };
    hideAll();

    const placeChar = (
      k: CharKey,
      x: number,
      y: number,
      z: number,
      opts: Parameters<LiveCharCard["update"]>[0],
      numOpts?: {
        show?: boolean;
        scale?: number;
        yOff?: number;
        tex?: THREE.CanvasTexture;
        opacity?: number;
        rollZ?: number;
      }
    ) => {
      const g = charRefs.current[k];
      if (!g) return;
      g.visible = true;
      g.position.set(x, y, z);
      g.rotation.set(0, 0, numOpts?.rollZ ?? 0);
      chars[k].card.update(opts);

      // Keep horizontal lying adults at true 1:1 adult body & head proportions (~1.72m length matching kneeling Max!)
      const cPlane = charPlaneRefs.current[k];
      if (cPlane) {
        if (opts.posture === "lying") {
          const lieSc = 1.92;
          cPlane.scale.set(lieSc, lieSc, 1);
          cPlane.position.set(0, chars[k].height * 0.458 * lieSc, 0);
        } else {
          cPlane.scale.set(1, 1, 1);
          cPlane.position.set(0, chars[k].height * 0.46, 0);
        }
      }

      const nMesh = numPlaneRefs.current[k];
      if (nMesh) {
        const show = numOpts?.show ?? true;
        nMesh.visible = show;
        if (show) {
          const sc = numOpts?.scale ?? 0.62;
          const bob = Math.sin(time * 2.3 + x * 1.1 + z * 0.7) * 0.038;
          const baseH = chars[k].height * 0.96 + 0.14 + (numOpts?.yOff ?? 0);
          nMesh.position.set(0, baseH + bob, 0.02);
          nMesh.scale.set(sc, sc, sc);
          if (numOpts?.tex && numMats[k].map !== numOpts.tex) {
            numMats[k].map = numOpts.tex;
            numMats[k].needsUpdate = true;
          }
          numMats[k].opacity = numOpts?.opacity ?? 1.0;
        }
      }
    };

    // =========================================================================
    // ACT 1 — HOOK, WORLD RULE & LONELINESS (0.00 - 21.87s)
    // =========================================================================
    if (time < S7.s02_hook_rule_iso) {
      // Shot #01 (0.00 - 1.55s): Dramatic sunlit street hero shot — Max + pale "1" vs golden crowd behind
      const p = clamp01((time - S7.s01_hook_hero_one) / 1.55);
      camX = lerp(0.18, 0.04, p);
      camY = lerp(1.42, 1.40, p);
      camZ = lerp(5.05, 4.45, p);
      lookX = 0.0;
      lookY = 1.32;
      lookZ = 1.2;
      fov = lerp(41, 37, p);

      placeChar(
        "hero",
        0.0,
        0,
        1.6,
        {
          view: "front",
          expr: "nervous",
          armPose: "idle",
          lookY: -0.35 + p * 0.2,
          headTilt: -0.02,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.62, yOff: 0.0 }
      );
      // Sunlit golden passersby strolling naturally behind him
      placeChar(
        "crowd1",
        lerp(-2.4, -1.5, p),
        0,
        -2.4,
        { view: "profile", facing: 1, expr: "warm_smirk", walkPhase: time * 1.4, liveTime: time, liveSeed: 11 },
        { scale: 0.72 }
      );
      placeChar(
        "crowd2",
        lerp(2.7, 1.8, p),
        0,
        -4.2,
        { view: "profile", facing: -1, expr: "happy_relief", walkPhase: time * 1.35, liveTime: time, liveSeed: 12 },
        { scale: 0.72 }
      );
      placeChar(
        "crowd3",
        lerp(-1.1, -0.4, p),
        0,
        -6.8,
        { view: "profile", facing: 1, expr: "neutral", walkPhase: time * 1.2, liveTime: time, liveSeed: 13 },
        { scale: 0.75 }
      );
    } else if (time < S7.s03_rule_close_one) {
      // Shot #02 (1.55 - 3.25s): High ~50° isometric overview of sunlit European boulevard & floating numbers
      const p = clamp01((time - S7.s02_hook_rule_iso) / 1.70);
      camX = lerp(4.8, 3.6, p);
      camY = lerp(7.2, 6.6, p);
      camZ = lerp(8.0, 6.9, p);
      lookX = -0.2;
      lookY = 1.3;
      lookZ = -1.2;
      fov = 38;

      placeChar(
        "hero",
        0.0,
        0,
        0.4,
        { view: "front", expr: "neutral", armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.76, yOff: 0.04 }
      );
      placeChar(
        "crowd1",
        lerp(-2.5, -1.3, p),
        0,
        -2.2,
        { view: "profile", facing: 1, expr: "warm_smirk", walkPhase: time * 1.4, liveTime: time, liveSeed: 11 },
        { scale: 0.88, yOff: 0.04 }
      );
      placeChar(
        "crowd2",
        lerp(2.8, 1.4, p),
        0,
        -3.8,
        { view: "profile", facing: -1, expr: "happy_relief", walkPhase: time * 1.45, liveTime: time, liveSeed: 12 },
        { scale: 0.88, yOff: 0.04 }
      );
      placeChar(
        "crowd3",
        lerp(-2.2, -0.8, p),
        0,
        2.6,
        { view: "profile", facing: 1, expr: "warm_smirk", walkPhase: time * 1.35, liveTime: time, liveSeed: 13 },
        { scale: 0.84, yOff: 0.04 }
      );
      placeChar(
        "crowd4",
        lerp(2.2, 1.1, p),
        0,
        -6.2,
        { view: "profile", facing: -1, expr: "neutral", walkPhase: time * 1.3, liveTime: time, liveSeed: 14 },
        { scale: 0.86, yOff: 0.04 }
      );
      placeChar(
        "mia",
        -3.2,
        0,
        -0.4,
        { view: "front", expr: "happy_relief", armPose: "hips", liveTime: time, liveSeed: 2 },
        { scale: 0.90, yOff: 0.06 }
      );
    } else if (time < S7.s04_mia_38_hero) {
      // Shot #03 (3.25 - 4.95s): Low upward hero close-up — Max looking up at his luminous pale "1"
      const p = clamp01((time - S7.s03_rule_close_one) / 1.70);
      camX = lerp(-0.12, 0.05, p);
      camY = lerp(1.06, 1.14, p);
      camZ = lerp(3.95, 3.60, p);
      lookX = 0.0;
      lookY = lerp(1.42, 1.48, p);
      lookZ = 1.6;
      fov = 38;

      placeChar(
        "hero",
        0.0,
        0,
        1.6,
        {
          view: "front",
          expr: "nervous",
          armPose: "idle",
          lookY: -0.65,
          headTilt: lerp(-0.02, 0.03, p),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.64, yOff: -0.02 }
      );
    } else if (time < S7.s05_tim_14_hero) {
      // Shot #04 (4.95 - 6.66s): Mia ("38") sunlit radiant medium-close portrait!
      const p = clamp01((time - S7.s04_mia_38_hero) / 1.71);
      camX = lerp(-2.05, -2.25, p);
      camY = 1.36;
      camZ = lerp(3.55, 3.18, p);
      lookX = -2.2;
      lookY = 1.28;
      lookZ = 0.5;
      fov = 37;
      dirColor = "#ffe5b5";
      dirInt = 2.3;

      placeChar(
        "mia",
        -2.2,
        0,
        0.5,
        {
          view: "front",
          expr: "happy_relief",
          mouthOpen: 0.25 + 0.25 * Math.sin(p * Math.PI),
          armPose: "hips",
          headTilt: lerp(-0.04, 0.04, smoothstep(0.1, 0.8, p)),
          liveTime: time,
          liveSeed: 2,
        },
        { scale: 0.68, yOff: -0.04 }
      );
      placeChar(
        "crowd2",
        lerp(1.4, 0.5, p),
        0,
        -4.5,
        { view: "profile", facing: -1, expr: "neutral", walkPhase: time * 1.25, liveTime: time, liveSeed: 12 },
        { scale: 0.68 }
      );
    } else if (time < S7.s06_baker_5_easter) {
      // Shot #05 (6.66 - 8.64s): Tim ("14") confident grin, slightly low dynamic angle
      const p = clamp01((time - S7.s05_tim_14_hero) / 1.98);
      camX = lerp(2.05, 2.28, p);
      camY = 1.32;
      camZ = lerp(3.75, 3.30, p);
      lookX = 2.2;
      lookY = 1.34;
      lookZ = 0.4;
      fov = 37;

      placeChar(
        "tim",
        2.2,
        0,
        0.4,
        {
          view: "front",
          expr: "eager_grin",
          mouthOpen: 0.22 + 0.18 * Math.sin(p * Math.PI * 1.5),
          armPose: "hips",
          headTilt: lerp(0.03, -0.03, smoothstep(0.2, 0.85, p)),
          liveTime: time,
          liveSeed: 3,
        },
        { scale: 0.68, yOff: -0.04 }
      );
      placeChar(
        "crowd1",
        lerp(-1.5, -0.4, p),
        0,
        -5.0,
        { view: "profile", facing: 1, expr: "warm_smirk", walkPhase: time * 1.3, liveTime: time, liveSeed: 11 },
        { scale: 0.68 }
      );
    } else if (time < S7.s07_pale_one_cu) {
      // Shot #06 (8.64 - 10.79s): Grumpy corner Baker ("5") outside «ПЕКАРНЯ» + EASTER EGG #1 (Stranger "0" in bg!)
      const p = clamp01((time - S7.s06_baker_5_easter) / 2.15);
      camX = lerp(0.15, -0.20, p);
      camY = 1.48;
      camZ = lerp(3.85, 3.45, p);
      lookX = -2.62;
      lookY = 1.36;
      lookZ = -1.6;
      fov = 43;

      // Grumpy Baker framed cleanly at left-mid beneath bakery awning & sign!
      placeChar(
        "baker",
        -3.15,
        0,
        -1.15,
        {
          view: "front",
          expr: "angry_scowl",
          armPose: "hips",
          headTilt: lerp(-0.02, 0.02, p),
          liveTime: time,
          liveSeed: 4,
        },
        { scale: 0.68, yOff: -0.02 }
      );

      // EASTER EGG #1: Olive-parka Stranger clearly strolling across sunlit background lane with dim cold "0"!
      placeChar(
        "stranger",
        lerp(-2.35, -3.55, p),
        0,
        -5.8,
        {
          view: "profile",
          facing: -1,
          expr: "sad_plead",
          armPose: "idle",
          walkPhase: time * 1.15,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.66, yOff: -0.02, opacity: 0.92 }
      );
    } else if (time < S7.s08_crowd_walk_profile) {
      // Shot #07 (10.79 - 13.62s): Tight emotional close-up of Max & his pale lonely "1"
      const p = clamp01((time - S7.s07_pale_one_cu) / 2.83);
      camX = lerp(0.08, -0.04, p);
      camY = 1.40;
      camZ = lerp(3.52, 3.12, p);
      lookX = 0.0;
      lookY = 1.34;
      lookZ = 1.0;
      fov = 36;
      // Slightly cooler melancholic contrast for loneliness beat
      dirColor = "#f5d7b0";
      dirInt = 1.85;
      skyHex = "#86a8cf";

      placeChar(
        "hero",
        0.0,
        0,
        1.0,
        {
          view: "front",
          expr: "sad_plead",
          armPose: "idle",
          lookY: lerp(-0.55, 0.25, smoothstep(0.35, 0.85, p)),
          headTilt: lerp(-0.03, 0.05, smoothstep(0.3, 0.9, p)),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.60, yOff: -0.06, opacity: 0.85 }
      );
    } else if (time < S7.s09_crowd_top60) {
      // Shot #08 (13.62 - 15.97s): True side-profile tracking shot — Max walks right through golden crowd
      const p = clamp01((time - S7.s08_crowd_walk_profile) / 2.35);
      const heroX = lerp(-1.8, 0.75, p);
      camX = heroX + 0.15;
      camY = 1.48;
      camZ = 4.65;
      lookX = heroX + 0.25;
      lookY = 1.48;
      lookZ = 0.0;
      fov = 38;

      placeChar(
        "hero",
        heroX,
        0,
        0.0,
        {
          view: "profile",
          facing: 1,
          expr: "sad_plead",
          armPose: "idle",
          walkPhase: time * 1.45,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.66, yOff: 0.0, opacity: 0.82 }
      );
      // Taller golden passersby walking opposite direction cleanly separated in depth!
      placeChar(
        "crowd1",
        lerp(2.6, -1.6, p),
        0,
        -1.65,
        { view: "profile", facing: -1, expr: "warm_smirk", walkPhase: time * 1.65, liveTime: time, liveSeed: 11 },
        { scale: 0.84, yOff: 0.04 }
      );
      placeChar(
        "crowd2",
        lerp(0.8, -3.2, p),
        0,
        -2.9,
        { view: "profile", facing: -1, expr: "happy_relief", walkPhase: time * 1.55, liveTime: time, liveSeed: 12 },
        { scale: 0.88, yOff: 0.04 }
      );
      placeChar(
        "crowd3",
        lerp(-3.2, 1.4, p),
        0,
        -3.8,
        { view: "profile", facing: 1, expr: "neutral", walkPhase: time * 1.5, liveTime: time, liveSeed: 13 },
        { scale: 0.84, yOff: 0.04 }
      );
    } else if (time < S7.s10_hero_soft_smile_cu) {
      // Shot #09 (15.97 - 18.07s): High ~60° top-down POV looking down onto Max amidst sea of golden numbers
      const p = clamp01((time - S7.s09_crowd_top60) / 2.10);
      const heroZ = lerp(1.2, -1.2, p);
      camX = lerp(-0.6, 0.5, p);
      camY = 6.9;
      camZ = heroZ + 4.1;
      lookX = 0.0;
      lookY = 1.2;
      lookZ = heroZ - 0.5;
      fov = 38;

      placeChar(
        "hero",
        0.0,
        0,
        heroZ,
        { view: "back", expr: "neutral", armPose: "idle", walkPhase: time * 1.4, liveTime: time, liveSeed: 1 },
        { scale: 0.78, yOff: 0.08, opacity: 0.85 }
      );
      placeChar(
        "crowd1",
        -1.08,
        0,
        lerp(-2.4, 0.8, p),
        { view: "front", expr: "happy_relief", walkPhase: time * 1.55, liveTime: time, liveSeed: 11 },
        { scale: 0.92, yOff: 0.1 }
      );
      placeChar(
        "crowd2",
        1.12,
        0,
        lerp(-1.4, 1.8, p),
        { view: "front", expr: "warm_smirk", walkPhase: time * 1.5, liveTime: time, liveSeed: 12 },
        { scale: 0.92, yOff: 0.1 }
      );
      placeChar(
        "crowd3",
        -0.95,
        0,
        lerp(1.4, -2.6, p),
        { view: "back", expr: "neutral", walkPhase: time * 1.45, liveTime: time, liveSeed: 13 },
        { scale: 0.88, yOff: 0.1 }
      );
      placeChar(
        "crowd4",
        0.95,
        0,
        lerp(-3.8, -0.6, p),
        { view: "front", expr: "warm_smirk", walkPhase: time * 1.5, liveTime: time, liveSeed: 14 },
        { scale: 0.90, yOff: 0.1 }
      );
    } else if (time < S7.s11_cafe_exterior_bridge) {
      // Shot #10 (18.07 - 20.22s): Tight warm golden-hour close-up of Max's hopeful blooming smile!
      const p = clamp01((time - S7.s10_hero_soft_smile_cu) / 2.15);
      camX = lerp(0.12, -0.05, p);
      camY = 1.40;
      camZ = lerp(3.42, 3.04, p);
      lookX = 0.0;
      lookY = 1.34;
      lookZ = 0.9;
      fov = 36;
      // Warm golden-hour glow blooming across his face
      dirColor = "#ffd28a";
      dirInt = 2.35;
      skyHex = "#d9a982";
      fogHex = "#e8be96";
      b1Color = "#ffaa4a";
      b1Int = 0.85;
      b1Pos = [1.4, 1.8, 1.5];

      const exprNow = p < 0.32 ? "neutral" : p < 0.65 ? "warm_smirk" : "happy_relief";
      placeChar(
        "hero",
        0.0,
        0,
        0.9,
        {
          view: "front",
          expr: exprNow,
          mouthOpen: p > 0.65 ? 0.28 : 0.0,
          armPose: "idle",
          lookX: lerp(0.0, 0.42, smoothstep(0.2, 0.85, p)),
          headTilt: lerp(0.03, -0.04, smoothstep(0.25, 0.85, p)),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.58, yOff: -0.06, opacity: 0.92 }
      );
    } else if (time < S7.s12_cafe_table_wide) {
      // Shot #11 (20.22 - 21.87s): Inviting dusk 3/4 exterior of «КАФЕ УЮТ» bridging into Act 2!
      const p = clamp01((time - S7.s11_cafe_exterior_bridge) / 1.65);
      camX = lerp(-1.35, -0.45, p);
      camY = lerp(1.90, 1.72, p);
      camZ = lerp(-1.35, -2.45, p);
      lookX = 3.6;
      lookY = 1.68;
      lookZ = -7.8;
      fov = 44;
      mood = "cozy_cafe";
      skyHex = "#4f6085";
      fogHex = "#6b5f73";
      fogDensity = 0.015;
      dirColor = "#ffb86c";
      dirInt = 1.55;
      hemiSky = "#899ec9";
      hemiGround = "#b87442";
      hemiInt = 0.72;
      b2Color = "#ff9d42";
      b2Int = 1.25;
      b2Pos = [4.6, 2.2, -7.8];

      // Max walking happily toward the warm glowing «КАФЕ УЮТ» entrance!
      placeChar(
        "hero",
        lerp(1.2, 2.75, p),
        0,
        lerp(-5.4, -7.2, p),
        {
          view: "profile",
          facing: 1,
          expr: "warm_smirk",
          armPose: "idle",
          walkPhase: time * 1.45,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.70, yOff: 0.0 }
      );
      // Mia (38) and Tim (14) warmly waiting right by the cafe glass doorway!
      placeChar(
        "mia",
        4.15,
        0,
        -7.25,
        { view: "front", expr: "happy_relief", armPose: "hips", liveTime: time, liveSeed: 2 },
        { scale: 0.74 }
      );
      placeChar(
        "tim",
        4.35,
        0,
        -8.65,
        { view: "front", expr: "eager_grin", armPose: "idle", liveTime: time, liveSeed: 3 },
        { scale: 0.74 }
      );
    } else if (time < S7.s13_mia_hand_squeeze) {
      // =======================================================================
      // ACT 2 — COZY CAFE WARMTH & FIRST CRACK (21.87 - 34.12s, frames 656..1024)
      // Shot #12 (21.87 - 23.62s): Warm 3/4 establishing shot of cafe booth (Max 1, Mia 38, Tim 14)
      // =======================================================================
      const p = clamp01((time - S7.s12_cafe_table_wide) / 1.75);
      mood = "cozy_cafe";
      skyHex = "#344260";
      fogHex = "#4f3728";
      fogDensity = 0.012;
      dirColor = "#ffcb82";
      dirInt = 1.65;
      dirPos = [27, 9, 5];
      hemiSky = "#ffdfab";
      hemiGround = "#7d4524";
      hemiInt = 0.88;
      b1Color = "#ff9d42";
      b1Int = 1.55;
      b1Pos = [24.0, 2.55, 0.2];
      b2Color = "#ffc470";
      b2Int = 0.85;
      b2Pos = [22.2, 2.1, 1.8];

      camX = lerp(24.15, 23.95, p);
      camY = lerp(1.66, 1.56, p);
      camZ = lerp(4.85, 4.35, p);
      lookX = 24.0;
      lookY = 1.22;
      lookZ = -0.5;
      fov = 46;

      // Max seated left, Mia seated center-back, Tim seated right around steaming coffee table!
      placeChar(
        "hero",
        23.08,
        0.02,
        -0.15,
        { view: "three_quarter", facing: 1, expr: "happy_relief", seated: true, armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.56, yOff: -0.10 }
      );
      placeChar(
        "mia",
        24.0,
        0.02,
        -1.08,
        { view: "front", expr: "happy_relief", mouthOpen: 0.32, seated: true, armPose: "idle", liveTime: time, liveSeed: 2 },
        { scale: 0.62, yOff: -0.08 }
      );
      placeChar(
        "tim",
        24.92,
        0.02,
        -0.20,
        { view: "three_quarter", facing: -1, expr: "eager_grin", seated: true, armPose: "idle", liveTime: time, liveSeed: 3 },
        { scale: 0.60, yOff: -0.08 }
      );
    } else if (time < S7.s14_tim_clap_easter) {
      // Shot #13 (23.62 - 25.71s): Warm intimate close-up on Mia (38) smiling lovingly ("Ради тебя пройду сквозь огонь!")
      const p = clamp01((time - S7.s13_mia_hand_squeeze) / 2.09);
      mood = "cozy_cafe";
      skyHex = "#313f5c";
      fogHex = "#4f3728";
      fogDensity = 0.012;
      dirColor = "#ffd08c";
      dirInt = 1.75;
      dirPos = [27, 9, 5];
      hemiSky = "#ffe2b5";
      hemiGround = "#854b28";
      hemiInt = 0.92;
      b1Color = "#ffa248";
      b1Int = 1.7;
      b1Pos = [23.8, 2.4, 0.4];
      b2Color = "#ffcf82";
      b2Int = 0.65;
      b2Pos = [25.2, 1.9, -1.8];

      camX = lerp(23.75, 23.92, p);
      camY = 1.38;
      camZ = lerp(1.52, 1.18, p);
      lookX = 23.95;
      lookY = 1.24;
      lookZ = -1.08;
      fov = 37;

      placeChar(
        "mia",
        23.95,
        0.02,
        -1.08,
        {
          view: "front",
          expr: "happy_relief",
          mouthOpen: 0.25 + 0.30 * Math.abs(Math.sin(p * Math.PI * 2.2)),
          seated: true,
          armPose: "reach_down",
          actionPhase: 0.35 + 0.45 * Math.sin(p * Math.PI),
          bodyLean: 0.05 * Math.sin(p * Math.PI),
          headTilt: lerp(-0.04, 0.05, smoothstep(0.15, 0.85, p)),
          liveTime: time,
          liveSeed: 2,
        },
        { scale: 0.62, yOff: -0.06 }
      );
      // Max's blue sleeve tucked at lower-left so Mia visibly reaches across to clasp his hand!
      placeChar(
        "hero",
        23.08,
        -0.12,
        0.15,
        { view: "three_quarter", facing: 1, expr: "happy_relief", seated: true, armPose: "reach_down", actionPhase: 0.4, liveTime: time, liveSeed: 1 },
        { show: false }
      );
    } else if (time < S7.s15_hero_warm_laugh) {
      // Shot #14 (25.71 - 27.56s): Tim (14) grinning confidently + EASTER EGG #2: Stranger ("0") outside rainy cafe window!
      const p = clamp01((time - S7.s14_tim_clap_easter) / 1.85);
      mood = "cozy_cafe";
      skyHex = "#2a3854";
      fogHex = "#46342a";
      fogDensity = 0.012;
      dirColor = "#ffc980";
      dirInt = 1.65;
      dirPos = [27, 9, 5];
      hemiSky = "#ffdfb0";
      hemiGround = "#7d4524";
      hemiInt = 0.88;
      b1Color = "#ff9d42";
      b1Int = 1.65;
      b1Pos = [24.6, 2.4, 0.4];
      b2Color = "#75a6e0";
      b2Int = 0.85;
      b2Pos = [24.0, 2.2, -5.2];

      camX = lerp(24.42, 24.34, p);
      camY = 1.44;
      camZ = lerp(3.22, 2.98, p);
      lookX = 24.40;
      lookY = 1.24;
      lookZ = -1.2;
      fov = 44;

      // Tim leaning warmly left & physically patting Max's shoulder ("Тим уверенно хлопает тебя по плечу!")
      placeChar(
        "tim",
        24.68,
        0.02,
        -0.80,
        {
          view: "three_quarter",
          facing: -1,
          expr: "eager_grin",
          mouthOpen: 0.25 + 0.25 * Math.abs(Math.sin(p * Math.PI * 2.4)),
          seated: true,
          armPose: "pat_shoulder",
          actionPhase: p,
          bodyLean: -0.04 * Math.sin(p * Math.PI),
          headTilt: lerp(0.04, -0.04, smoothstep(0.15, 0.85, p)),
          liveTime: time,
          liveSeed: 3,
        },
        { scale: 0.58, yOff: -0.10 }
      );
      // Max seated right beside Tim on the left so Tim's hand physically pats his shoulder!
      placeChar(
        "hero",
        24.10,
        0.02,
        -0.76,
        { view: "three_quarter", facing: 1, expr: "happy_relief", seated: true, armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.52, yOff: -0.10, opacity: 0.90 }
      );

      // EASTER EGG #2: Outside the panoramic cafe window (z = -5.1), Olive-Parka Stranger walks past right between them with dim cold "0"!
      const strX = lerp(24.92, 23.85, smoothstep(0.0, 1.0, p));
      placeChar(
        "stranger",
        strX,
        0.24,
        -5.10,
        {
          view: "profile",
          facing: -1,
          expr: "sad_plead",
          armPose: "idle",
          walkPhase: time * 1.1,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.68, yOff: -0.06, opacity: 0.92 }
      );
    } else if (time < S7.s16_hero_smile_fades) {
      // Shot #15 (27.56 - 29.05s): Brief heartwarming close-up of Max smiling happily in amber cafe glow
      const p = clamp01((time - S7.s15_hero_warm_laugh) / 1.49);
      mood = "cozy_cafe";
      skyHex = "#2a3854";
      fogHex = "#4a3326";
      fogDensity = 0.012;
      dirColor = "#ffd08a";
      dirInt = 1.75;
      dirPos = [26, 9, 5];
      hemiSky = "#ffe0b2";
      hemiGround = "#854c28";
      hemiInt = 0.90;
      b1Color = "#ffa248";
      b1Int = 1.7;
      b1Pos = [23.6, 2.3, 0.8];
      b2Color = "#ffba66";
      b2Int = 0.6;
      b2Pos = [22.2, 1.8, -1.2];

      camX = lerp(23.15, 23.02, p);
      camY = 1.38;
      camZ = lerp(2.42, 2.15, p);
      lookX = 22.95;
      lookY = 1.22;
      lookZ = -0.35;
      fov = 37;

      placeChar(
        "hero",
        22.95,
        0.02,
        -0.35,
        {
          view: "front",
          expr: "happy_relief",
          mouthOpen: 0.20 * (1 - p),
          seated: true,
          armPose: "idle",
          headTilt: lerp(-0.03, 0.01, p),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.56, yOff: -0.14 }
      );
    } else if (time < S7.s17_math_two_vs_one) {
      // Shot #16 (29.05 - 31.03s): Eerie slow push-in as Max's smile slowly FADES & warm lighting smoothly chills!
      const p = clamp01((time - S7.s16_hero_smile_fades) / 1.98);
      const chill = smoothstep(0.15, 0.95, p);
      mood = "cozy_cafe";
      skyHex = "#" + new THREE.Color("#2a3854").lerp(new THREE.Color("#192338"), chill).getHexString();
      fogHex = "#" + new THREE.Color("#453128").lerp(new THREE.Color("#1f283d"), chill).getHexString();
      fogDensity = lerp(0.012, 0.016, chill);
      dirColor = "#" + new THREE.Color("#f0c690").lerp(new THREE.Color("#9ab6de"), chill).getHexString();
      dirInt = lerp(1.68, 1.32, chill);
      dirPos = [26, 9, 5];
      hemiSky = "#" + new THREE.Color("#ebd0ac").lerp(new THREE.Color("#88a8d8"), chill).getHexString();
      hemiGround = "#4f3a34";
      hemiInt = lerp(0.86, 0.72, chill);
      b1Color = "#" + new THREE.Color("#f5a04a").lerp(new THREE.Color("#7ca6db"), chill).getHexString();
      b1Int = lerp(1.55, 0.95, chill);
      b1Pos = [23.5, 2.3, 0.8];
      b2Color = "#6898d4";
      b2Int = lerp(0.35, 1.15, chill);
      b2Pos = [23.0, 2.2, -3.5];

      camX = lerp(23.02, 22.96, p);
      camY = 1.38;
      camZ = lerp(2.28, 1.98, p);
      lookX = 22.95;
      lookY = 1.24;
      lookZ = -0.35;
      fov = lerp(37, 35, p);

      const exprNow = p < 0.28 ? "warm_smirk" : p < 0.62 ? "neutral" : "suspicious";
      placeChar(
        "hero",
        22.95,
        0.02,
        -0.35,
        {
          view: "front",
          expr: exprNow,
          seated: true,
          armPose: "idle",
          lookY: lerp(0.0, -0.45, smoothstep(0.35, 0.9, p)),
          headTilt: lerp(0.01, -0.04, smoothstep(0.3, 0.9, p)),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.55, yOff: -0.14, opacity: 0.88 }
      );
    } else if (time < S7.s18_hero_doubt_cu) {
      // Shot #17 (31.03 - 32.68s): OTS reverse shot from behind Max looking at Mia (38) + Tim (14) with HUD "МИЯ + ТИМ = 2 ?"
      const p = clamp01((time - S7.s17_math_two_vs_one) / 1.65);
      mood = "cozy_cafe";
      skyHex = "#24304a";
      fogHex = "#3d2c28";
      fogDensity = 0.013;
      dirColor = "#f0c28a";
      dirInt = 1.55;
      dirPos = [27, 9, 5];
      hemiSky = "#d4c2ad";
      hemiGround = "#693e24";
      hemiInt = 0.82;
      b1Color = "#ff9d42";
      b1Int = 1.45;
      b1Pos = [24.2, 2.4, -0.2];
      b2Color = "#6898d4";
      b2Int = 0.65;
      b2Pos = [24.0, 2.2, -4.5];

      camX = lerp(22.15, 22.35, p);
      camY = 1.48;
      camZ = lerp(2.95, 2.70, p);
      lookX = 24.55;
      lookY = 1.24;
      lookZ = -0.85;
      fov = 43;

      // Max's back shoulder tucked cleanly into lower-left foreground (no blocking Mia/Tim!)
      placeChar(
        "hero",
        22.55,
        -0.16,
        1.25,
        { view: "back", expr: "neutral", seated: true, armPose: "idle", liveTime: time, liveSeed: 1 },
        { show: false }
      );
      placeChar(
        "mia",
        23.95,
        0.02,
        -1.05,
        { view: "front", expr: "happy_relief", mouthOpen: 0.25, seated: true, armPose: "idle", liveTime: time, liveSeed: 2 },
        { scale: 0.62, yOff: -0.08 }
      );
      placeChar(
        "tim",
        25.10,
        0.02,
        -0.78,
        { view: "front", expr: "eager_grin", seated: true, armPose: "idle", liveTime: time, liveSeed: 3 },
        { scale: 0.62, yOff: -0.08 }
      );
    } else if (time < S7.s19_rain_downpour_wide) {
      // Shot #18 (32.68 - 34.12s): Razor-tight moody doubt close-up of Max & his pale "1" as cool dusk rain begins outside!
      const p = clamp01((time - S7.s18_hero_doubt_cu) / 1.44);
      mood = "rain_storm";
      skyHex = "#1e2a42";
      fogHex = "#20283d";
      fogDensity = 0.016;
      dirColor = "#a8c2e8";
      dirInt = 1.35;
      dirPos = [26, 9, 5];
      hemiSky = "#89a8d6";
      hemiGround = "#3d3336";
      hemiInt = 0.76;
      b1Color = "#ffaa5c";
      b1Int = 0.75;
      b1Pos = [24.2, 2.1, 1.4];
      b2Color = "#66a3eb";
      b2Int = 1.25;
      b2Pos = [23.0, 2.2, -3.5];

      camX = lerp(22.96, 22.90, p);
      camY = 1.38;
      camZ = lerp(2.12, 1.88, p);
      lookX = 22.95;
      lookY = 1.24;
      lookZ = -0.35;
      fov = 36;

      placeChar(
        "hero",
        22.95,
        0.02,
        -0.35,
        {
          view: "front",
          expr: "nervous",
          seated: true,
          armPose: "idle",
          lookY: -0.68,
          headTilt: lerp(-0.04, 0.02, p),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.55, yOff: -0.14, opacity: 0.88 }
      );
    } else if (time < S7.s20_crosswalk_green_macro) {
      // =======================================================================
      // ACT 3 — MID-ANOMALY: RAINY INTERSECTION, TRUCK & BLAZING WHITE "1"
      // Shot #19 (34.12 - 37.41s): Sudden cold downpour at the city crosswalk!
      // =======================================================================
      const p = clamp01((time - S7.s19_rain_downpour_wide) / 3.29);
      mood = "rain_storm";
      skyHex = "#182236";
      fogHex = "#1b273d";
      fogDensity = 0.020;
      dirColor = "#9cc2f2";
      dirInt = 1.45;
      dirPos = [-20, 12, 8];
      hemiSky = "#7ba6e0";
      hemiGround = "#27354d";
      hemiInt = 0.82;
      b1Color = "#6bb5ff";
      b1Int = 1.1;
      b1Pos = [-26.0, 3.2, -2.5];
      b2Color = "#ffba66";
      b2Int = 0.85;
      b2Pos = [-23.2, 3.2, 3.4];

      if (pedSignalMatRef.current) {
        pedSignalMatRef.current.map = screens.pedRed;
        pedSignalMatRef.current.needsUpdate = true;
      }

      camX = lerp(-25.8, -26.0, p);
      camY = lerp(1.78, 1.60, p);
      camZ = lerp(7.65, 6.85, p);
      lookX = -26.0;
      lookY = 1.35;
      lookZ = 1.2;
      fov = 45;

      // Max (1), Mia (38), Tim (14) huddled together cleanly at the curb edge waiting for green!
      placeChar(
        "hero",
        -26.0,
        0.14,
        2.75,
        { view: "back", expr: "nervous", armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.64, yOff: -0.06, tex: screens.num1Pale }
      );
      placeChar(
        "mia",
        -26.88,
        0.14,
        2.88,
        { view: "back", expr: "neutral", armPose: "idle", liveTime: time, liveSeed: 2 },
        { scale: 0.66, yOff: -0.06 }
      );
      placeChar(
        "tim",
        -25.12,
        0.14,
        2.88,
        { view: "back", expr: "neutral", armPose: "idle", liveTime: time, liveSeed: 3 },
        { scale: 0.66, yOff: -0.06 }
      );
    } else if (time < S7.s21_shoe_puddle_macro) {
      // Shot #20 (37.41 - 38.96s, subTop!): Dramatic macro of pedestrian crossing signal snapping RED -> GREEN!
      const p = clamp01((time - S7.s20_crosswalk_green_macro) / 1.55);
      const isGreen = p >= 0.26;
      mood = "rain_storm";
      skyHex = "#162033";
      fogHex = "#192438";
      fogDensity = 0.018;
      dirColor = isGreen ? "#a6f0c6" : "#ff9b9b";
      dirInt = 1.35;
      dirPos = [-20, 12, 8];
      hemiSky = "#7ba6e0";
      hemiGround = "#26334a";
      hemiInt = 0.78;
      b1Color = isGreen ? "#34f57b" : "#ff3333";
      b1Int = 1.65;
      b1Pos = [-23.8, 2.75, -2.8];
      b2Color = "#6bb5ff";
      b2Int = 0.65;
      b2Pos = [-25.5, 3.0, -1.5];

      if (pedSignalMatRef.current) {
        pedSignalMatRef.current.map = isGreen ? screens.pedGreen : screens.pedRed;
        pedSignalMatRef.current.needsUpdate = true;
      }

      camX = lerp(-23.85, -23.95, p);
      camY = 2.68;
      camZ = lerp(-1.15, -1.52, p);
      lookX = -24.10;
      lookY = 2.72;
      lookZ = -3.40;
      fov = 34;
    } else if (time < S7.s22_truck_red_burst) {
      // Shot #21 (38.96 - 40.50s, subTop!): Ground-level macro of Max's sneaker stepping off curb into wet puddle!
      const p = clamp01((time - S7.s21_shoe_puddle_macro) / 1.54);
      mood = "rain_storm";
      skyHex = "#172236";
      fogHex = "#1b273d";
      fogDensity = 0.020;
      dirColor = "#9cc2f2";
      dirInt = 1.45;
      dirPos = [-22, 10, 8];
      hemiSky = "#7ba6e0";
      hemiGround = "#27354d";
      hemiInt = 0.85;
      b1Color = "#42f587";
      b1Int = 0.95;
      b1Pos = [-24.6, 1.4, 1.4];
      b2Color = "#70b5ff";
      b2Int = 1.0;
      b2Pos = [-27.0, 1.2, 2.8];

      const stepP = smoothstep(0.06, 0.72, p);
      const shoeZ = lerp(2.48, 1.66, stepP);
      if (shoeStepRef.current) {
        shoeStepRef.current.visible = true;
        // Smooth lifting step off the sidewalk curb down into the shimmering crosswalk puddle!
        const lift = Math.sin(stepP * Math.PI) * 0.28;
        shoeStepRef.current.position.set(-26.0, lerp(0.16, 0.02, stepP) + lift, shoeZ);
        shoeStepRef.current.rotation.x = Math.sin(stepP * Math.PI) * 0.30;
      }

      camX = lerp(-24.65, -24.85, p);
      camY = lerp(0.62, 0.46, p);
      camZ = lerp(3.15, 2.72, p);
      lookX = -26.0;
      lookY = 0.24;
      lookZ = shoeZ;
      fov = 40;
    } else if (time < S7.s23_headlights_pov) {
      // Shot #22 (40.50 - 42.51s): MID-ANOMALY SHOCK! Dutch-tilted massive cargo truck blasting through RED light!
      const p = clamp01((time - S7.s22_truck_red_burst) / 2.01);
      mood = "rain_storm";
      skyHex = "#141d30";
      fogHex = "#19253d";
      fogDensity = 0.018;
      dirColor = "#9dc4f5";
      dirInt = 1.45;
      dirPos = [-20, 12, 8];
      hemiSky = "#749fd9";
      hemiGround = "#25334a";
      hemiInt = 0.80;
      b1Color = "#ff2424";
      b1Int = 1.85;
      b1Pos = [-27.2, 4.4, -2.8];
      b2Color = "#fff6d6";
      b2Int = 2.6;
      b2Pos = [lerp(-35.5, -28.0, p), 1.4, 0.6];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(lerp(-37.8, -30.2, p), 0, 0.55);
        truckGroupRef.current.rotation.set(0, 0, 0);
      }

      camX = lerp(-24.5, -25.3, p);
      camY = 1.48;
      camZ = lerp(4.85, 4.15, p);
      lookX = lerp(-32.5, -29.2, p);
      lookY = 1.62;
      lookZ = 0.4;
      fov = 44;
      roll = -0.095;

      // Max caught mid-crosswalk looking left in shock!
      placeChar(
        "hero",
        -26.0,
        0.02,
        1.15,
        { view: "profile", facing: -1, expr: "shock", armPose: "grabbed", headTilt: -0.04 },
        { scale: 0.64, yOff: -0.06, tex: screens.num1Pale }
      );
    } else if (time < S7.s24_hero_frozen_shock) {
      // Shot #23 (42.51 - 44.06s): Blinding front-on POV of the roaring truck grille & twin headlights surging right at camera!
      const p = clamp01((time - S7.s23_headlights_pov) / 1.55);
      mood = "rain_storm";
      skyHex = "#101726";
      fogHex = "#192438";
      fogDensity = 0.020;
      dirColor = "#eef6ff";
      dirInt = 1.9;
      dirPos = [-28, 8, 4];
      hemiSky = "#8eb8eb";
      hemiGround = "#2d3b54";
      hemiInt = 0.85;
      b1Color = "#fff8de";
      b1Int = 3.8;
      b1Pos = [lerp(-30.5, -26.8, p), 1.35, 0.55];
      b2Color = "#ffffff";
      b2Int = 2.4;
      b2Pos = [-26.2, 1.5, 0.55];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(lerp(-35.2, -30.4, p), 0, 0.55);
        truckGroupRef.current.rotation.set(0, 0, 0);
      }

      // Camera shaking intensely in the crosswalk looking straight into BOTH blinding twin headlights & cab!
      const shakeX = Math.sin(time * 48) * 0.04;
      const shakeY = Math.cos(time * 53) * 0.035;
      camX = -22.2 + shakeX;
      camY = 1.32 + shakeY;
      camZ = 0.65;
      lookX = -30.5;
      lookY = 1.38;
      lookZ = 0.55;
      fov = lerp(45, 38, p);
      roll = 0.065 * Math.sin(time * 22);
    } else if (time < S7.s25_mia_jumps_back) {
      // Shot #24 (44.06 - 45.55s): Tight Dutch-tilted close-up of Max paralyzed in blinding headlight glare!
      const p = clamp01((time - S7.s24_hero_frozen_shock) / 1.49);
      mood = "cold_shock";
      skyHex = "#131c30";
      fogHex = "#1b2842";
      fogDensity = 0.020;
      dirColor = "#fff9e6";
      dirInt = 2.65;
      dirPos = [-32, 3.2, 2.5];
      hemiSky = "#9cc5f5";
      hemiGround = "#2b3854";
      hemiInt = 0.86;
      b1Color = "#fff6d1";
      b1Int = 3.2;
      b1Pos = [-28.2, 1.45, 1.25];
      b2Color = "#72b4ff";
      b2Int = 0.9;
      b2Pos = [-24.2, 1.8, 1.4];

      camX = -25.85;
      camY = 1.36;
      camZ = lerp(3.45, 3.05, p);
      lookX = -26.0;
      lookY = 1.32;
      lookZ = 1.15;
      fov = 36;
      roll = 0.075;

      // Frozen in terror (omit liveTime so he stays genuinely paralyzed in the headlights!)
      placeChar(
        "hero",
        -26.0,
        0.02,
        1.15,
        {
          view: "front",
          expr: "shock",
          mouthOpen: 0.72,
          armPose: "grabbed",
          lookX: -0.65,
          sweat: true,
        },
        { scale: 0.62, yOff: -0.08, tex: screens.num1Pale }
      );
    } else if (time < S7.s26_tim_petrified) {
      // Shot #25 (45.55 - 47.10s): Mia (38) yanks her hand away and jumps backward onto the sidewalk in sheer panic!
      const p = clamp01((time - S7.s25_mia_jumps_back) / 1.55);
      mood = "rain_storm";
      skyHex = "#152036";
      fogHex = "#1a2640";
      fogDensity = 0.020;
      dirColor = "#cfe3ff";
      dirInt = 1.8;
      dirPos = [-30, 8, 5];
      hemiSky = "#82aee6";
      hemiGround = "#283652";
      hemiInt = 0.82;
      b1Color = "#fff4cf";
      b1Int = 1.65;
      b1Pos = [-29.0, 1.8, 1.4];
      b2Color = "#6fb2ff";
      b2Int = 0.95;
      b2Pos = [-25.5, 2.2, 4.2];

      camX = lerp(-26.5, -26.85, p);
      camY = 1.42;
      camZ = 5.45;
      lookX = lerp(-26.8, -27.25, p);
      lookY = 1.32;
      lookZ = 2.85;
      fov = 39;

      // Mia visibly yanking her hand away & springing backward off the crosswalk onto the curb!
      const jumpP = smoothstep(0.04, 0.76, p);
      const jumpArc = Math.sin(jumpP * Math.PI) * 0.28;
      const miaZ = lerp(2.15, 3.45, jumpP);
      placeChar(
        "mia",
        lerp(-26.75, -27.45, jumpP),
        0.14 + jumpArc,
        miaZ,
        {
          view: "profile",
          facing: -1,
          expr: "shock",
          mouthOpen: 0.85,
          armPose: "yank_back",
          actionPhase: smoothstep(0.0, 0.55, p),
          bodyLean: lerp(0.06, -0.16, jumpP),
          walkPhase: p < 0.76 ? p * 1.6 : 0,
          liveTime: time,
          liveSeed: 2,
        },
        { scale: 0.66, yOff: -0.06 }
      );
    } else if (time < S7.s27_crowd_frozen_wide) {
      // Shot #26 (47.10 - 48.77s): Tim (14) PETRIFIED like stone on the curb! (No liveTime -> truly frozen!)
      const p = clamp01((time - S7.s26_tim_petrified) / 1.67);
      mood = "rain_storm";
      skyHex = "#141e33";
      fogHex = "#19243d";
      fogDensity = 0.020;
      dirColor = "#c7deff";
      dirInt = 1.65;
      dirPos = [-30, 8, 5];
      hemiSky = "#7ba6e0";
      hemiGround = "#26334c";
      hemiInt = 0.80;
      b1Color = "#fff2cc";
      b1Int = 1.6;
      b1Pos = [-28.5, 1.7, 1.5];
      b2Color = "#68a8f0";
      b2Int = 0.9;
      b2Pos = [-23.8, 2.2, 4.0];

      camX = lerp(-24.85, -24.95, p);
      camY = 1.38;
      camZ = lerp(5.65, 5.25, p);
      lookX = -25.05;
      lookY = 1.26;
      lookZ = 2.95;
      fov = 38;

      // Rigidly frozen Tim — omit liveTime, tiny frightened eye-dart only!
      placeChar(
        "tim",
        -25.05,
        0.14,
        2.95,
        {
          view: "front",
          expr: "shock",
          mouthOpen: 0.55,
          armPose: "idle",
          lookX: Math.sin(p * Math.PI * 3) * 0.14 - 0.35,
          sweat: true,
        },
        { scale: 0.60, yOff: -0.12 }
      );
    } else if (time < S7.s28_shopfront_reflection) {
      // Shot #27 (48.77 - 50.32s): High angled wide shot — entire crowd & Mia/Tim frozen on sidewalk while truck bears down on Max!
      const p = clamp01((time - S7.s27_crowd_frozen_wide) / 1.55);
      mood = "rain_storm";
      skyHex = "#121b2e";
      fogHex = "#18233b";
      fogDensity = 0.018;
      dirColor = "#a8cbff";
      dirInt = 1.55;
      dirPos = [-22, 12, 8];
      hemiSky = "#7aa4de";
      hemiGround = "#24314a";
      hemiInt = 0.80;
      b1Color = "#fff6d4";
      b1Int = 2.9;
      b1Pos = [lerp(-30.5, -28.0, p), 1.5, 0.6];
      b2Color = "#66a6f0";
      b2Int = 0.9;
      b2Pos = [-24.5, 3.2, 3.6];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(lerp(-33.0, -30.5, p), 0, 0.55);
        truckGroupRef.current.rotation.set(0, 0, 0);
      }

      camX = lerp(-22.8, -23.5, p);
      camY = 5.4;
      camZ = lerp(6.8, 6.2, p);
      lookX = -26.5;
      lookY = 1.1;
      lookZ = 1.4;
      fov = 44;

      // Max alone in crosswalk, everyone else frozen like statues on the sidewalk!
      placeChar(
        "hero",
        -26.0,
        0.02,
        1.15,
        { view: "profile", facing: -1, expr: "shock", armPose: "grabbed" },
        { scale: 0.72, yOff: 0.0, tex: screens.num1Pale }
      );
      placeChar("mia", -27.55, 0.14, 3.45, { view: "front", expr: "shock", armPose: "grabbed" }, { scale: 0.74 });
      placeChar("tim", -25.05, 0.14, 3.05, { view: "front", expr: "shock", armPose: "idle" }, { scale: 0.74 });
      placeChar("crowd1", -28.8, 0.14, 3.15, { view: "front", expr: "shock", armPose: "idle" }, { scale: 0.72 });
      placeChar("crowd2", -23.9, 0.14, 3.20, { view: "front", expr: "shock", armPose: "idle" }, { scale: 0.72 });
    } else if (time < S7.s29_one_blazes_white) {
      // Shot #28 (50.32 - 51.92s): Moody wet-glass reflection shot — Max sees his "1" NOT fading, pulsing brighter!
      const p = clamp01((time - S7.s28_shopfront_reflection) / 1.60);
      mood = "cold_shock";
      skyHex = "#101829";
      fogHex = "#152038";
      fogDensity = 0.018;
      dirColor = "#c8e4ff";
      dirInt = 1.65;
      dirPos = [-28, 8, 6];
      hemiSky = "#86b5ed";
      hemiGround = "#212e47";
      hemiInt = 0.80;
      b1Color = "#d9f0ff";
      b1Int = lerp(1.2, 2.4, p);
      b1Pos = [-26.0, 2.1, 2.1];
      b2Color = "#66a6f0";
      b2Int = 0.9;
      b2Pos = [-24.5, 2.0, 4.0];

      camX = lerp(-25.65, -25.85, p);
      camY = 1.42;
      camZ = lerp(3.45, 3.10, p);
      lookX = -26.0;
      lookY = 1.38;
      lookZ = 1.15;
      fov = 37;

      const pulseScale = 0.64 + 0.08 * p + 0.03 * Math.sin(p * Math.PI * 6);
      placeChar(
        "hero",
        -26.0,
        0.02,
        1.15,
        {
          view: "front",
          expr: "awe_gasp",
          mouthOpen: 0.55,
          armPose: "idle",
          lookY: -0.68,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: pulseScale, yOff: -0.06, tex: p > 0.75 ? screens.num1Blaze : screens.num1Pale }
      );
    } else if (time < S7.s30_olive_blur_leap) {
      // Shot #29 (51.92 - 53.17s): EXPLOSIVE ACT 3 CLIMAX — Max's "1" IGNITES BLINDING RADIANT PURE WHITE!
      const p = clamp01((time - S7.s29_one_blazes_white) / 1.25);
      mood = "cold_shock";
      skyHex = "#182845";
      fogHex = "#24395e";
      fogDensity = 0.015;
      dirColor = "#ffffff";
      dirInt = lerp(2.2, 3.1, p);
      dirPos = [-26, 6, 4];
      hemiSky = "#d9efff";
      hemiGround = "#48658f";
      hemiInt = 1.15;
      b1Color = "#ffffff";
      b1Int = lerp(2.5, 5.2, p);
      b1Pos = [-26.0, 2.05, 1.45];
      b2Color = "#bfe6ff";
      b2Int = 2.0;
      b2Pos = [-26.0, 1.5, 2.2];

      camX = -25.95;
      camY = 1.48;
      camZ = lerp(3.32, 2.86, p);
      lookX = -26.0;
      lookY = 1.44;
      lookZ = 1.15;
      fov = lerp(37, 33, p);

      placeChar(
        "hero",
        -26.0,
        0.02,
        1.15,
        {
          view: "front",
          expr: "awe_gasp",
          mouthOpen: 0.65,
          armPose: "idle",
          lookY: -0.75,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: lerp(0.72, 0.94, smoothstep(0.0, 0.85, p)), yOff: -0.06, tex: screens.num1Blaze }
      );

      // Expanding radiant white shockwave halo ring centered cleanly around the blazing "1"!
      if (blazeRingRef.current) {
        blazeRingRef.current.visible = true;
        blazeRingRef.current.position.set(-26.0, 1.98, 1.18);
        const rScale = 0.35 + p * 0.85;
        blazeRingRef.current.scale.set(rScale, rScale, rScale);
        const rm = blazeRingRef.current.material as THREE.MeshBasicMaterial;
        rm.opacity = (1 - p * 0.60) * 0.62;
      }
    } else if (time < S7.s31_hands_shove_impact) {
      // Shot #30 (53.17 - 54.34s): Split-second electrifying glimpse of the OLIVE-PARKA FIGURE lunging off the curb toward Max!
      const p = clamp01((time - S7.s30_olive_blur_leap) / 1.17);
      mood = "rain_storm";
      skyHex = "#121b2e";
      fogHex = "#192640";
      fogDensity = 0.018;
      dirColor = "#e8f2ff";
      dirInt = 2.1;
      dirPos = [-32, 6, 4];
      hemiSky = "#8eb8eb";
      hemiGround = "#2c3c57";
      hemiInt = 0.86;
      b1Color = "#fff6d6";
      b1Int = 3.0;
      b1Pos = [-28.8, 1.4, 0.7];
      b2Color = "#ffffff";
      b2Int = 1.8;
      b2Pos = [-26.0, 1.9, 1.3];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(lerp(-31.8, -29.6, p), 0, 0.55);
        truckGroupRef.current.rotation.set(0, 0, 0);
      }

      camX = lerp(-26.15, -25.90, p);
      camY = 1.34;
      camZ = lerp(5.35, 4.95, p);
      lookX = -26.25;
      lookY = 1.24;
      lookZ = 1.35;
      fov = 45;
      roll = -0.085;

      // Max frozen center-right with blazing white "1"
      placeChar(
        "hero",
        -25.68,
        0.02,
        1.42,
        { view: "front", expr: "shock", armPose: "grabbed" },
        { scale: 0.68, yOff: -0.06, tex: screens.num1Blaze }
      );
      // Olive-parka Stranger sprinting/lunging IN FROM THE LEFT (`facing: 1`, LEFT -> RIGHT) — 100% continuous with S31 shove!
      placeChar(
        "stranger",
        lerp(-27.65, -26.35, smoothstep(0.0, 1.0, p)),
        0.04,
        lerp(2.10, 1.46, smoothstep(0.0, 1.0, p)),
        {
          view: "profile",
          facing: 1,
          expr: "angry_panic",
          armPose: "reach_button",
          walkPhase: time * 3.4,
          liveTime: time,
          liveSeed: 5,
        },
        { show: false } // Keep his "0" hidden until Act 5's heartbreaking reveal!
      );
    } else if (time < S7.s32_crash_aftermath) {
      // =======================================================================
      // ACT 4 — FULL ANIMATED ACTION: SHOVE, FALL, HANDS-&-KNEES CRAWL, ROLL OVER, TEARS!
      // Shot #31 (54.34 - 56.92s): "Две сильные руки с размаху толкают тебя обратно на тротуар!"
      // =======================================================================
      const p = clamp01((time - S7.s31_hands_shove_impact) / 2.58);
      mood = "rain_storm";
      skyHex = "#121a2c";
      fogHex = "#192640";
      fogDensity = 0.018;
      dirColor = "#eef6ff";
      dirInt = 2.25;
      dirPos = [-32, 6, 4];
      hemiSky = "#8fb8eb";
      hemiGround = "#2b3a54";
      hemiInt = 0.88;
      b1Color = "#fff6d6";
      b1Int = 3.4;
      b1Pos = [lerp(-29.2, -25.5, p), 1.45, 0.65];
      b2Color = "#ffffff";
      b2Int = 1.6;
      b2Pos = [-25.6, 1.8, 2.2];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(lerp(-32.4, -29.0, smoothstep(0.0, 0.92, p)), 0, 0.45);
        truckGroupRef.current.rotation.set(0, lerp(0, 0.14, smoothstep(0.55, 1.0, p)), 0);
      }

      const sh = Math.sin(time * 42) * 0.035 * (1 - p * 0.4);
      camX = lerp(-24.6, -25.0, p) + sh;
      camY = 1.38 + Math.cos(time * 38) * 0.025;
      camZ = lerp(6.25, 5.85, p);
      lookX = -25.65;
      lookY = 1.24;
      lookZ = 1.85;
      fov = 46;
      roll = -0.095;

      // Explosive two-handed shove thrust (0..0.45) -> Max knocked tumbling clear onto the sidewalk!
      const thrustP = smoothstep(0.0, 0.42, p);
      const shoveP = smoothstep(0.14, 0.82, p);
      const arc = Math.sin(shoveP * Math.PI) * 0.36;
      placeChar(
        "stranger",
        lerp(-26.35, -26.02, thrustP),
        0.04,
        lerp(1.45, 1.38, thrustP),
        {
          view: "profile",
          facing: 1,
          expr: "angry_panic",
          mouthOpen: 0.8,
          armPose: "shove_both",
          actionPhase: thrustP,
          bodyLean: lerp(-0.08, 0.16, thrustP),
          walkPhase: p < 0.42 ? p * 2.2 : 0,
          liveTime: time,
          liveSeed: 5,
        },
        { show: false }
      );
      placeChar(
        "hero",
        lerp(-25.68, -24.72, shoveP),
        0.14 + arc,
        lerp(1.52, 3.12, shoveP),
        {
          view: "front",
          expr: "shock",
          mouthOpen: 0.90,
          armPose: "tumble_back",
          bodyLean: lerp(0.0, -0.24, shoveP),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.58, yOff: -0.10, tex: screens.num1Blaze }
      );
    } else if (time < S7.s33_crawl_puddles_low) {
      // Shot #32 (56.92 - 60.20s): Rainy crash aftermath — crooked stopped truck, blinking amber hazard lights, Stranger truly LYING on asphalt!
      const p = clamp01((time - S7.s32_crash_aftermath) / 3.28);
      const hazOn = Math.sin(time * 9.5) > 0;
      mood = "rain_storm";
      skyHex = "#152036";
      fogHex = "#1c2b47";
      fogDensity = 0.017;
      dirColor = "#c4deff";
      dirInt = 1.95;
      dirPos = [-20, 12, 8];
      hemiSky = "#8cb5eb";
      hemiGround = "#344666";
      hemiInt = 1.05;
      b1Color = "#ffaa3b";
      b1Int = hazOn ? 2.8 : 0.85;
      b1Pos = [-26.2, 1.8, 1.3];
      b2Color = "#94c8ff";
      b2Int = 1.85;
      b2Pos = [-25.0, 3.2, 3.0];

      if (hazardMatRef.current) {
        hazardMatRef.current.emissiveIntensity = hazOn ? 2.6 : 0.15;
      }
      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(-29.4, 0, -0.35);
        truckGroupRef.current.rotation.set(0, 0.24, 0);
      }

      camX = lerp(-24.4, -24.9, p);
      camY = lerp(2.25, 1.82, p);
      camZ = lerp(6.75, 5.95, p);
      lookX = -25.65;
      lookY = 0.74;
      lookZ = 1.95;
      fov = 45;

      // Max shaken on his knees on the wet curb looking in horror toward the fallen stranger
      placeChar(
        "hero",
        -24.95,
        0.12,
        2.95,
        {
          view: "profile",
          facing: -1,
          posture: "kneeling",
          expr: "shock",
          mouthOpen: 0.6,
          armPose: "idle",
          tremble: 0.7,
          tears: true,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.58, yOff: -0.18, tex: screens.num1Pale }
      );
      // Olive-parka Stranger genuinely LYING motionless on the rain-slicked asphalt (full adult scale!)
      placeChar(
        "stranger",
        -26.42,
        0.04,
        1.78,
        { view: "profile", facing: 1, posture: "lying", actionPhase: 0.12, expr: "eyes_closed" },
        { show: false }
      );
    } else if (time < S7.s34_mia_tim_far_frozen) {
      // Shot #33 (60.20 - 63.15s): "Дрожа, ты ползёшь по лужам" — TRUE HANDS-AND-KNEES CRAWLING ANIMATION!
      const p = clamp01((time - S7.s33_crawl_puddles_low) / 2.95);
      const hazOn = Math.sin(time * 9.5) > 0;
      mood = "rain_storm";
      skyHex = "#162238";
      fogHex = "#1e2e4a";
      fogDensity = 0.016;
      dirColor = "#cde3ff";
      dirInt = 2.15;
      dirPos = [-22, 11, 8];
      hemiSky = "#94bcf0";
      hemiGround = "#3a4d6e";
      hemiInt = 1.12;
      b1Color = "#ffad42";
      b1Int = hazOn ? 2.5 : 0.95;
      b1Pos = [-26.8, 1.7, 1.2];
      b2Color = "#9ad0ff";
      b2Int = 2.15;
      b2Pos = [-25.0, 2.5, 3.2];

      if (hazardMatRef.current) {
        hazardMatRef.current.emissiveIntensity = hazOn ? 2.6 : 0.15;
      }
      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(-29.4, 0, -0.35);
        truckGroupRef.current.rotation.set(0, 0.24, 0);
      }

      const heroX = lerp(-24.82, -25.48, smoothstep(0.0, 1.0, p));
      const heroZ = lerp(2.58, 1.92, smoothstep(0.0, 1.0, p));
      camX = lerp(-24.85, -25.25, p);
      camY = 0.72;
      camZ = lerp(5.10, 4.55, p);
      lookX = -25.68;
      lookY = 0.48;
      lookZ = 1.92;
      fov = 44;

      // Max GENUINELY CRAWLING ON HANDS AND KNEES through wet puddles, trembling & tearful!
      placeChar(
        "hero",
        heroX,
        0.02,
        heroZ,
        {
          view: "profile",
          facing: -1,
          posture: "crawling",
          expr: "sad_plead",
          walkPhase: time * 1.45,
          tremble: 0.95,
          tears: true,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.56, yOff: -0.62, tex: screens.num1Pale }
      );
      // Fallen Stranger lying ahead on wet zebra stripes (full adult scale!)
      placeChar(
        "stranger",
        -26.62,
        0.04,
        1.72,
        { view: "profile", facing: 1, posture: "lying", actionPhase: 0.15, expr: "eyes_closed" },
        { show: false }
      );
    } else if (time < S7.s35_turn_savior_ots) {
      // Shot #34 (63.15 - 65.67s): Wide cold reverse shot — Mia (38) and Tim (14) standing distant & rigidly frozen!
      const p = clamp01((time - S7.s34_mia_tim_far_frozen) / 2.52);
      mood = "rain_storm";
      skyHex = "#101726";
      fogHex = "#162138";
      fogDensity = 0.022;
      dirColor = "#9dc0eb";
      dirInt = 1.35;
      dirPos = [-22, 11, 8];
      hemiSky = "#6e95cc";
      hemiGround = "#233047";
      hemiInt = 0.78;
      b1Color = "#ffba66";
      b1Int = 1.35;
      b1Pos = [-29.6, 3.6, 3.2];
      b2Color = "#6aa8eb";
      b2Int = 0.85;
      b2Pos = [-26.0, 2.2, 2.0];

      camX = lerp(-26.15, -26.40, p);
      camY = 1.44;
      camZ = lerp(0.15, 0.55, p);
      lookX = -28.22;
      lookY = 1.24;
      lookZ = 3.55;
      fov = 44;

      // Mia (38) and Tim (14) frozen far back on the sidewalk under the streetlamp (omit liveTime!)
      placeChar(
        "mia",
        -28.75,
        0.14,
        3.55,
        { view: "front", expr: "shock", armPose: "grabbed", sweat: true },
        { scale: 0.64, yOff: -0.06 }
      );
      placeChar(
        "tim",
        -27.72,
        0.14,
        3.62,
        { view: "front", expr: "shock", armPose: "idle", sweat: true },
        { scale: 0.64, yOff: -0.06 }
      );
    } else if (time < S7.s36_hero_heart_stops_cu) {
      // Shot #35 (65.67 - 67.32s): "Ты бережно переворачиваешь спасителя" — Kneeling Max gently ROLLING OVER the lying Stranger!
      const p = clamp01((time - S7.s35_turn_savior_ots) / 1.65);
      mood = "rain_storm";
      skyHex = "#152138";
      fogHex = "#1c2c47";
      fogDensity = 0.016;
      dirColor = "#cfe4ff";
      dirInt = 2.2;
      dirPos = [-23, 11, 7];
      hemiSky = "#94bcf0";
      hemiGround = "#384a6b";
      hemiInt = 1.12;
      b1Color = "#a3d4ff";
      b1Int = 2.35;
      b1Pos = [-25.7, 2.4, 2.8];
      b2Color = "#ffae47";
      b2Int = 1.35;
      b2Pos = [-27.6, 1.6, 0.8];

      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(-29.4, 0, -0.35);
        truckGroupRef.current.rotation.set(0, 0.24, 0);
      }

      const rollP = smoothstep(0.08, 0.90, p);
      camX = lerp(-25.45, -25.68, p);
      camY = lerp(1.24, 1.05, p);
      camZ = lerp(4.55, 4.10, p);
      lookX = -25.85;
      lookY = 0.56;
      lookZ = 1.72;
      fov = 42;

      // Max KNEELING right beside the adult-proportioned Stranger, gently reaching down to turn him over!
      placeChar(
        "hero",
        -24.98,
        0.02,
        1.85,
        {
          view: "profile",
          facing: -1,
          posture: "kneeling",
          expr: "sad_plead",
          armPose: "reach_down",
          actionPhase: rollP,
          bodyLean: lerp(0.06, 0.14, rollP),
          tears: true,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.54, yOff: -0.22, tex: screens.num1Pale }
      );
      // Stranger genuinely ROLLING OVER from face-down/side (0.1) -> face-up onto his back (1.0)!
      placeChar(
        "stranger",
        -26.68,
        0.04,
        1.65,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: lerp(0.10, 1.0, rollP),
          expr: rollP < 0.45 ? "eyes_closed" : "sad_plead",
          liveTime: time,
          liveSeed: 5,
        },
        { show: false }
      );
    } else if (time < S7.s37_stranger_face_reveal) {
      // Shot #36 (67.32 - 68.64s): Tight emotional close-up — Max's heart stops in stunned tearful disbelief!
      const p = clamp01((time - S7.s36_hero_heart_stops_cu) / 1.32);
      mood = "cold_shock";
      skyHex = "#0f1726";
      fogHex = "#141f36";
      fogDensity = 0.020;
      dirColor = "#bfd9fa";
      dirInt = 1.65;
      dirPos = [-24, 8, 6];
      hemiSky = "#82abdf";
      hemiGround = "#24314a";
      hemiInt = 0.84;
      b1Color = "#8cc8ff";
      b1Int = 1.5;
      b1Pos = [-25.4, 1.8, 3.0];
      b2Color = "#ffaa4a";
      b2Int = 0.55;
      b2Pos = [-28.0, 1.2, 0.8];

      camX = -25.42;
      camY = 1.08;
      camZ = lerp(4.25, 3.92, p);
      lookX = -25.45;
      lookY = 0.96;
      lookZ = 2.05;
      fov = 37;

      placeChar(
        "hero",
        -25.45,
        0.02,
        2.05,
        {
          view: "front",
          posture: "kneeling",
          expr: p < 0.4 ? "shock" : "awe_gasp",
          mouthOpen: lerp(0.55, 0.30, p),
          armPose: "idle",
          lookY: 0.35,
          tears: true,
          tremble: 0.45,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.54, yOff: -0.26, tex: screens.num1Pale, opacity: 0.84 }
      );
    } else if (time < S7.s38_olive_jacket_mid) {
      // Shot #37 (68.64 - 70.87s): BIG REVEAL — Close-up of the Stranger LYING face-up on wet rain-slicked asphalt!
      const p = clamp01((time - S7.s37_stranger_face_reveal) / 2.23);
      mood = "rain_storm";
      skyHex = "#142036";
      fogHex = "#1b2a45";
      fogDensity = 0.016;
      dirColor = "#d6e8ff";
      dirInt = 2.25;
      dirPos = [-24, 10, 6];
      hemiSky = "#98c0f2";
      hemiGround = "#394c6e";
      hemiInt = 1.14;
      b1Color = "#a8d6ff";
      b1Int = 2.45;
      b1Pos = [-25.6, 2.0, 3.0];
      b2Color = "#ffb24f";
      b2Int = 1.25;
      b2Pos = [-27.8, 1.5, 0.8];

      camX = lerp(-25.76, -25.80, p);
      camY = lerp(0.92, 0.84, p);
      camZ = lerp(4.25, 3.88, p);
      lookX = -25.82;
      lookY = 0.42;
      lookZ = 1.58;
      fov = 35;

      // Tired gentle stranger genuinely LYING face-up on wet asphalt (number still HIDDEN until Act 5!)
      placeChar(
        "stranger",
        -26.20,
        0.04,
        1.58,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "sad_plead",
          headTilt: lerp(0.05, 0.0, p),
          liveTime: time,
          liveSeed: 5,
        },
        { show: false }
      );
    } else if (time < S7.s39_hero_whisper_why) {
      // Shot #38 (70.87 - 73.30s): High-3/4 medium shot — Kneeling Max beside the lying tired man in his old olive-green parka!
      const p = clamp01((time - S7.s38_olive_jacket_mid) / 2.43);
      const hazOn = Math.sin(time * 8.0) > 0;
      mood = "rain_storm";
      skyHex = "#152138";
      fogHex = "#1c2c47";
      fogDensity = 0.016;
      dirColor = "#cfe4ff";
      dirInt = 2.15;
      dirPos = [-23, 11, 7];
      hemiSky = "#94bcf0";
      hemiGround = "#384a6b";
      hemiInt = 1.12;
      b1Color = "#a3d4ff";
      b1Int = 2.25;
      b1Pos = [-25.7, 2.6, 2.8];
      b2Color = "#ffad42";
      b2Int = hazOn ? 2.2 : 0.9;
      b2Pos = [-27.8, 1.5, 0.6];

      if (hazardMatRef.current) {
        hazardMatRef.current.emissiveIntensity = hazOn ? 2.4 : 0.15;
      }
      if (truckGroupRef.current) {
        truckGroupRef.current.visible = true;
        truckGroupRef.current.position.set(-29.4, 0, -0.35);
        truckGroupRef.current.rotation.set(0, 0.24, 0);
      }

      camX = lerp(-25.45, -25.72, p);
      camY = lerp(2.12, 1.88, p);
      camZ = lerp(6.05, 5.55, p);
      lookX = -25.85;
      lookY = 0.68;
      lookZ = 1.72;
      fov = 44;

      // Max KNEELING right beside the full adult-sized LYING olive-parka Stranger!
      placeChar(
        "hero",
        -24.96,
        0.02,
        1.88,
        {
          view: "profile",
          facing: -1,
          posture: "kneeling",
          expr: "sad_plead",
          armPose: "reach_down",
          actionPhase: 0.72,
          tears: true,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.56, yOff: -0.22, tex: screens.num1Pale }
      );
      placeChar(
        "stranger",
        -26.72,
        0.04,
        1.65,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "sad_plead",
          liveTime: time,
          liveSeed: 5,
        },
        { show: false }
      );
    } else if (time < S7.s40_silence_hold) {
      // Shot #39 (73.30 - 76.34s): "Ты шепчешь сквозь слёзы: «ЗАЧЕМ?!»" — Streaming animated tears + trembling + clean headroom!
      const p = clamp01((time - S7.s39_hero_whisper_why) / 3.04);
      mood = "rain_storm";
      skyHex = "#0d1422";
      fogHex = "#121c30";
      fogDensity = 0.022;
      dirColor = "#b5d3f5";
      dirInt = 1.6;
      dirPos = [-24, 8, 6];
      hemiSky = "#7ba4db";
      hemiGround = "#222f47";
      hemiInt = 0.84;
      b1Color = "#88c4ff";
      b1Int = 1.45;
      b1Pos = [-25.4, 1.7, 3.0];
      b2Color = "#6aa8eb";
      b2Int = 0.75;
      b2Pos = [-26.5, 1.4, 1.2];

      camX = -25.40;
      camY = 1.08;
      camZ = lerp(4.32, 3.98, p);
      lookX = -25.45;
      lookY = 0.96;
      lookZ = 2.05;
      fov = 37;

      placeChar(
        "hero",
        -25.45,
        0.02,
        2.05,
        {
          view: "front",
          posture: "kneeling",
          expr: "sad_plead",
          mouthOpen: 0.18 + 0.30 * Math.abs(Math.sin(p * Math.PI * 4.2)),
          armPose: "plead",
          tears: true,
          tremble: 0.65,
          headTilt: lerp(-0.04, 0.04, smoothstep(0.15, 0.85, p)),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.54, yOff: -0.26, tex: screens.num1Pale, opacity: 0.86 }
      );
    } else if (time < S7.s41_tilt_up_rain) {
      // Shot #40 (76.34 - 77.39s): 1.05s TOTAL DIGITAL SILENCE HOLD! Slow-motion rain, glistening tears, eyes lifting UP!
      const p = clamp01((time - S7.s40_silence_hold) / 1.05);
      mood = "cold_shock";
      skyHex = "#0b111d";
      fogHex = "#10192b";
      fogDensity = 0.022;
      dirColor = "#a8c9f0";
      dirInt = 1.45;
      dirPos = [-24, 8, 6];
      hemiSky = "#6e98d1";
      hemiGround = "#1c283d";
      hemiInt = 0.78;
      b1Color = "#7ec0ff";
      b1Int = 1.35;
      b1Pos = [-25.5, 1.9, 3.0];
      b2Color = "#4e7db8";
      b2Int = 0.6;
      b2Pos = [-26.2, 1.4, 1.2];

      camX = -25.45;
      camY = lerp(1.06, 1.10, p);
      camZ = lerp(3.98, 3.80, p);
      lookX = -25.45;
      lookY = lerp(0.96, 1.02, p);
      lookZ = 2.05;
      fov = 36;

      placeChar(
        "hero",
        -25.45,
        0.02,
        2.05,
        {
          view: "front",
          posture: "kneeling",
          expr: "sad_plead",
          mouthOpen: 0.0,
          armPose: "idle",
          tears: true,
          lookY: lerp(0.18, -0.78, smoothstep(0.12, 0.95, p)),
          headTilt: lerp(0.03, -0.02, p),
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.54, yOff: -0.26, tex: screens.num1Pale, opacity: 0.78 }
      );
    } else if (time < S7.s42_cold_zero_reveal) {
      // =======================================================================
      // ACT 5 — COLD "0", 5-YEAR BRIDGE FLASHBACK & GOLDEN SUNBEAM MIRACLE (77.39 - 107.77s)
      // Shot #41 (77.39 - 79.78s): Slow camera tilt rising from supine Stranger's face into cold stormy rain above!
      // =======================================================================
      const p = clamp01((time - S7.s41_tilt_up_rain) / 2.39);
      mood = "rain_storm";
      skyHex = "#111b2e";
      fogHex = "#182640";
      fogDensity = 0.017;
      dirColor = "#c8e0ff";
      dirInt = 2.05;
      dirPos = [-24, 10, 6];
      hemiSky = "#8cb4eb";
      hemiGround = "#324463";
      hemiInt = 1.05;
      b1Color = "#9ad0ff";
      b1Int = 2.0;
      b1Pos = [-25.8, 2.2, 3.0];
      b2Color = "#6aa8eb";
      b2Int = 1.1;
      b2Pos = [-26.2, 1.8, 1.2];

      camX = -25.94;
      camY = lerp(0.92, 1.28, smoothstep(0.0, 1.0, p));
      camZ = lerp(4.05, 4.22, p);
      lookX = -25.98;
      lookY = lerp(0.46, 1.22, smoothstep(0.05, 0.95, p));
      lookZ = 1.58;
      fov = 38;

      placeChar(
        "stranger",
        -26.20,
        0.04,
        1.58,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "sad_plead",
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.68, yOff: -0.44, tex: screens.num0Cold, opacity: smoothstep(0.35, 0.95, p) }
      );
    } else if (time < S7.s43_stranger_weak_smile) {
      // Shot #42 (79.78 - 83.72s): Devastating reveal of the COLD ICY EMPTY "0" trembling above the supine Stranger!
      const p = clamp01((time - S7.s42_cold_zero_reveal) / 3.94);
      mood = "cold_shock";
      skyHex = "#0f192b";
      fogHex = "#15233d";
      fogDensity = 0.018;
      dirColor = "#bddaff";
      dirInt = 1.95;
      dirPos = [-24, 10, 6];
      hemiSky = "#80aae3";
      hemiGround = "#2b3c59";
      hemiInt = 1.0;
      b1Color = "#7ec4ff";
      b1Int = 2.1;
      b1Pos = [-26.0, 2.1, 2.6];
      b2Color = "#5a96d6";
      b2Int = 1.2;
      b2Pos = [-26.2, 1.5, 1.0];

      camX = lerp(-25.82, -25.88, p);
      camY = 1.18;
      camZ = lerp(4.88, 4.48, p);
      lookX = -25.88;
      lookY = 1.10;
      lookZ = 1.58;
      fov = 38;

      placeChar(
        "stranger",
        -26.20,
        0.04,
        1.58,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "sad_plead",
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.78 + Math.sin(p * Math.PI * 5) * 0.018, yOff: -0.28, tex: screens.num0Cold, opacity: 0.96 }
      );
    } else if (time < S7.s44_flashback_bridge_wide) {
      // Shot #43 (83.72 - 86.07s): Heartbreaking close-up — the supine Stranger smiles weakly and whispers softly!
      const p = clamp01((time - S7.s43_stranger_weak_smile) / 2.35);
      mood = "rain_storm";
      skyHex = "#121d33";
      fogHex = "#192842";
      fogDensity = 0.017;
      dirColor = "#d6e8ff";
      dirInt = 2.15;
      dirPos = [-24, 10, 6];
      hemiSky = "#92bbf0";
      hemiGround = "#364869";
      hemiInt = 1.10;
      b1Color = "#b5dcff";
      b1Int = 2.2;
      b1Pos = [-25.7, 1.9, 2.9];
      b2Color = "#ffba66";
      b2Int = 0.95;
      b2Pos = [-27.6, 1.4, 0.8];

      camX = -25.76;
      camY = lerp(0.86, 0.78, p);
      camZ = lerp(4.22, 3.88, p);
      lookX = -25.82;
      lookY = 0.34;
      lookZ = 1.58;
      fov = 35;

      placeChar(
        "stranger",
        -26.20,
        0.04,
        1.58,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: p < 0.25 ? "sad_plead" : "warm_smirk",
          mouthOpen: p > 0.35 ? 0.16 + 0.18 * Math.abs(Math.sin(p * Math.PI * 3.5)) : 0.0,
          liveTime: time,
          liveSeed: 5,
        },
        { show: false }
      );
    } else if (time < S7.s45_flashback_coffee_hand) {
      // Shot #44 (86.07 - 89.50s): 5 YEARS AGO FLASHBACK — Rainy dusk city bridge! Stranger gripping wet iron railing right at the river edge!
      const p = clamp01((time - S7.s44_flashback_bridge_wide) / 3.43);
      mood = "snow_dusk";
      skyHex = "#222e48";
      fogHex = "#2a3854";
      fogDensity = 0.016;
      dirColor = "#c8dbf5";
      dirInt = 1.85;
      dirPos = [56, 10, 8];
      hemiSky = "#92b0dc";
      hemiGround = "#3e4252";
      hemiInt = 1.02;
      b1Color = "#ffba66";
      b1Int = 2.65;
      b1Pos = [51.6, 3.4, -0.6];
      b2Color = "#7ea8db";
      b2Int = 1.25;
      b2Pos = [50.2, 2.0, 2.0];

      camX = lerp(50.35, 50.85, p);
      camY = 1.56;
      camZ = lerp(3.55, 3.05, p);
      lookX = 52.18;
      lookY = 1.26;
      lookZ = -0.75;
      fov = 42;

      // Stranger standing right beside the iron river railing at x=52.58, physically gripping the top bar (y=1.04)!
      placeChar(
        "stranger",
        51.96,
        0.02,
        -0.75,
        {
          view: "profile",
          facing: 1,
          expr: "sad_plead",
          armPose: "grip_rail",
          lookY: 0.42,
          headTilt: 0.08,
          tears: true,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.60, yOff: -0.06, tex: screens.num0Cold, opacity: 0.90 }
      );
    } else if (time < S7.s46_flashback_two_souls) {
      // Shot #45 (89.50 - 93.84s): "Ты остановился, отдал мне свой горячий кофе — и просто спросил: «С тобой всё в порядке?»"
      const p = clamp01((time - S7.s45_flashback_coffee_hand) / 4.34);
      mood = "snow_dusk";
      skyHex = "#24314d";
      fogHex = "#323d54";
      fogDensity = 0.015;
      dirColor = "#ffe0b2";
      dirInt = 2.0;
      dirPos = [55, 10, 8];
      hemiSky = "#a8bee2";
      hemiGround = "#54473d";
      hemiInt = 1.05;
      b1Color = "#ffb85c";
      b1Int = 2.85;
      b1Pos = [51.5, 3.2, -0.4];
      b2Color = "#ffd48a";
      b2Int = 1.35;
      b2Pos = [51.3, 1.5, 1.4];

      camX = lerp(51.45, 51.38, p);
      camY = 1.44;
      camZ = lerp(3.48, 3.05, p);
      lookX = 51.45;
      lookY = 1.24;
      lookZ = -0.68;
      fov = 41;

      const handoffP = smoothstep(0.15, 0.72, p);
      // Younger Max stops warmly beside him and EXTENDS THE STEAMING HOT COFFEE CUP (`hold_coffee`)!
      placeChar(
        "heroPast",
        lerp(50.40, 50.92, smoothstep(0.0, 0.30, p)),
        0.02,
        -0.62,
        {
          view: "profile",
          facing: 1,
          expr: "warm_smirk",
          mouthOpen: p > 0.45 ? 0.18 + 0.18 * Math.abs(Math.sin(p * Math.PI * 3.2)) : 0.0,
          armPose: "hold_coffee",
          actionPhase: handoffP,
          walkPhase: p < 0.30 ? time * 1.4 : 0,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.56, yOff: -0.08, tex: screens.num1Pale, opacity: 0.80 }
      );
      // Stranger turns back from the railing toward Max in stunned gratitude (clean natural pose!)
      placeChar(
        "stranger",
        51.98,
        0.02,
        -0.75,
        {
          view: "profile",
          facing: -1,
          expr: p < 0.38 ? "awe_gasp" : "sad_plead",
          armPose: p > 0.60 ? "reach_down" : "idle",
          actionPhase: smoothstep(0.60, 0.95, p) * 0.55,
          headTilt: lerp(0.06, -0.03, handoffP),
          tears: true,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.58, yOff: -0.08, tex: screens.num0Cold, opacity: 0.88 }
      );
    } else if (time < S7.s47_clouds_part_sky) {
      // Shot #46 (93.84 - 97.54s): Wide poignant shot of the empty misty rainy bridge — Stranger holding the warm coffee cup!
      const p = clamp01((time - S7.s46_flashback_two_souls) / 3.70);
      mood = "snow_dusk";
      skyHex = "#273552";
      fogHex = "#37425c";
      fogDensity = 0.014;
      dirColor = "#ffe2b8";
      dirInt = 2.0;
      dirPos = [56, 10, 8];
      hemiSky = "#a8bee0";
      hemiGround = "#54473d";
      hemiInt = 1.04;
      b1Color = "#ffba5e";
      b1Int = 2.95;
      b1Pos = [51.5, 3.4, -0.7];
      b2Color = "#ffd280";
      b2Int = 1.1;
      b2Pos = [51.7, 1.5, 1.5];

      camX = lerp(51.4, 50.7, p);
      camY = lerp(1.66, 1.98, p);
      camZ = lerp(4.55, 5.55, p);
      lookX = 51.55;
      lookY = 1.24;
      lookZ = -0.70;
      fov = 44;

      placeChar(
        "heroPast",
        50.92,
        0.02,
        -0.62,
        { view: "profile", facing: 1, expr: "happy_relief", armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.58, yOff: -0.06, tex: screens.num1Pale, opacity: 0.84 }
      );
      // Stranger now holding the steaming hot coffee cup warmly in both hands right by the bridge railing!
      placeChar(
        "stranger",
        51.96,
        0.02,
        -0.75,
        {
          view: "profile",
          facing: -1,
          expr: "warm_smirk",
          armPose: "hold_coffee",
          actionPhase: 0.35,
          tears: true,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.60, yOff: -0.06, tex: screens.num0Cold, opacity: 0.84 }
      );
    } else if (time < S7.s48_golden_asphalt_two) {
      // Shot #47 (97.54 - 99.84s): MASSIVE LIGHTING CONTRAST SHOCK! Dark storm clouds part wide & a GOLDEN SUNBEAM pierces the twilight sky!
      const p = clamp01((time - S7.s47_clouds_part_sky) / 2.30);
      const sunP = smoothstep(0.05, 0.92, p);
      mood = sunP > 0.35 ? "golden_miracle" : "rain_storm";
      skyHex = "#" + new THREE.Color("#142038").lerp(new THREE.Color("#455c82"), sunP).getHexString();
      fogHex = "#" + new THREE.Color("#1c2b47").lerp(new THREE.Color("#8a6d48"), sunP).getHexString();
      fogDensity = lerp(0.015, 0.0075, sunP);
      dirColor = "#" + new THREE.Color("#b5d4ff").lerp(new THREE.Color("#ffdc8a"), sunP).getHexString();
      dirInt = lerp(1.65, 2.75, sunP);
      dirPos = [-22, 14, 8];
      hemiSky = "#" + new THREE.Color("#82aae0").lerp(new THREE.Color("#ffe5ad"), sunP).getHexString();
      hemiGround = "#" + new THREE.Color("#2a3a54").lerp(new THREE.Color("#9e7238"), sunP).getHexString();
      hemiInt = lerp(0.95, 1.18, sunP);
      b1Color = "#ffc852";
      b1Int = lerp(0.4, 2.8, sunP);
      b1Pos = [-26.0, 4.5, 1.5];
      b2Color = "#ffe296";
      b2Int = lerp(0.3, 1.7, sunP);
      b2Pos = [-25.6, 1.8, 2.8];

      // Dark storm clouds visibly part left & right around the glowing golden sun disc + soft feathered god-ray!
      if (cloudLeftRef.current) {
        cloudLeftRef.current.visible = true;
        cloudLeftRef.current.position.set(lerp(-27.0, -30.4, sunP), 5.8, -1.8);
      }
      if (cloudRightRef.current) {
        cloudRightRef.current.visible = true;
        cloudRightRef.current.position.set(lerp(-24.8, -21.4, sunP), 5.8, -1.8);
      }
      if (sunDiscRef.current) {
        sunDiscRef.current.visible = true;
        sunDiscRef.current.position.set(-25.9, 5.9, -2.5);
        const sdm = sunDiscRef.current.material as THREE.MeshBasicMaterial;
        sdm.opacity = 0.25 + sunP * 0.72;
        const sc = 2.6 + sunP * 1.8;
        sunDiscRef.current.scale.set(sc, sc, 1);
      }
      if (sunbeamRef.current) {
        sunbeamRef.current.visible = true;
        sunbeamRef.current.position.set(-25.85, 3.2, 0.75);
        const sm = sunbeamRef.current.material as THREE.MeshBasicMaterial;
        sm.opacity = sunP * 0.52;
      }

      camX = -25.6;
      camY = lerp(1.6, 2.1, p);
      camZ = lerp(5.4, 6.1, p);
      lookX = -25.9;
      lookY = lerp(5.2, 2.3, smoothstep(0.15, 0.95, p));
      lookZ = 0.9;
      fov = 46;

      placeChar(
        "hero",
        -24.96,
        0.02,
        1.88,
        { view: "profile", facing: -1, posture: "kneeling", expr: "awe_gasp", armPose: "idle", liveTime: time, liveSeed: 1 },
        { scale: 0.56, yOff: -0.22, tex: screens.num1Pale }
      );
      placeChar(
        "stranger",
        -26.72,
        0.04,
        1.65,
        { view: "profile", facing: 1, posture: "lying", actionPhase: 1.0, expr: "warm_smirk", liveTime: time, liveSeed: 5 },
        { scale: 0.62, yOff: -0.32, tex: screens.num0Cold }
      );
    } else if (time < S7.s49_zero_to_golden_one) {
      // Shot #48 (99.84 - 101.99s): Warm golden-lit medium shot of Max & the Stranger bathed in sunlight on glistening dark asphalt!
      const p = clamp01((time - S7.s48_golden_asphalt_two) / 2.15);
      mood = "golden_miracle";
      skyHex = "#48608a";
      fogHex = "#947448";
      fogDensity = 0.007;
      dirColor = "#ffde90";
      dirInt = 2.65;
      dirPos = [-22, 13, 8];
      hemiSky = "#ffe8b5";
      hemiGround = "#9e7238";
      hemiInt = 1.15;
      b1Color = "#ffca5c";
      b1Int = 2.5;
      b1Pos = [-25.8, 3.8, 2.2];
      b2Color = "#ffe29c";
      b2Int = 1.45;
      b2Pos = [-25.4, 1.5, 3.1];

      if (sunbeamRef.current) {
        sunbeamRef.current.visible = true;
        sunbeamRef.current.position.set(-25.85, 3.2, 0.75);
        const sm = sunbeamRef.current.material as THREE.MeshBasicMaterial;
        sm.opacity = 0.42;
      }

      camX = lerp(-25.48, -25.72, p);
      camY = lerp(1.90, 1.68, p);
      camZ = lerp(5.85, 5.45, p);
      lookX = -25.86;
      lookY = 0.76;
      lookZ = 1.72;
      fov = 43;

      placeChar(
        "hero",
        -24.96,
        0.02,
        1.88,
        {
          view: "profile",
          facing: -1,
          posture: "kneeling",
          expr: p < 0.45 ? "awe_gasp" : "happy_relief",
          armPose: "reach_down",
          actionPhase: 0.72,
          tears: true,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.56, yOff: -0.22, tex: screens.num1Gold }
      );
      placeChar(
        "stranger",
        -26.72,
        0.04,
        1.65,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "happy_relief",
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.68, yOff: -0.32, tex: screens.num0Cold }
      );
    } else if (time < S7.s50_final_embrace_gold) {
      // Shot #49 (101.99 - 104.34s): CLIMAX MIRACLE — Cold icy "0" fractures in golden light & TRANSFORMS INTO VIVID GOLDEN "1"!
      const p = clamp01((time - S7.s49_zero_to_golden_one) / 2.35);
      const flipped = p >= 0.44;
      const burstP = clamp01((p - 0.40) / 0.38);
      mood = "golden_miracle";
      skyHex = "#3d537a";
      fogHex = "#8c6c42";
      fogDensity = 0.007;
      dirColor = "#ffe296";
      dirInt = 2.65;
      dirPos = [-22, 13, 8];
      hemiSky = "#ffe6ad";
      hemiGround = "#9c7036";
      hemiInt = 1.15;
      b1Color = "#ffcf5e";
      b1Int = flipped ? 3.2 : 2.1;
      b1Pos = [-26.0, 2.2, 2.4];
      b2Color = "#ffe6a6";
      b2Int = 1.5;
      b2Pos = [-26.2, 1.4, 3.1];

      if (sunbeamRef.current) {
        sunbeamRef.current.visible = true;
        sunbeamRef.current.position.set(-26.05, 3.1, 0.55);
        const sm = sunbeamRef.current.material as THREE.MeshBasicMaterial;
        sm.opacity = flipped ? 0.46 : 0.30;
      }
      if (goldBurstRef.current && p >= 0.40 && p < 0.78) {
        goldBurstRef.current.visible = true;
        goldBurstRef.current.position.set(-26.20, 1.61, 1.62);
        const gs = 0.30 + burstP * 0.78;
        goldBurstRef.current.scale.set(gs, gs, gs);
        const gm = goldBurstRef.current.material as THREE.MeshBasicMaterial;
        gm.opacity = (1 - burstP) * 0.65;
      }

      camX = -25.84;
      camY = 1.22;
      camZ = lerp(4.90, 4.56, p);
      lookX = -25.90;
      lookY = 1.12;
      lookZ = 1.58;
      fov = 38;

      const morphScale = !flipped
        ? lerp(0.76, 0.58, smoothstep(0.25, 0.44, p))
        : lerp(0.64, 0.94, smoothstep(0.44, 0.72, p));
      placeChar(
        "stranger",
        -26.20,
        0.04,
        1.58,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "happy_relief",
          mouthOpen: flipped ? 0.32 : 0.12,
          liveTime: time,
          liveSeed: 5,
        },
        {
          scale: morphScale,
          yOff: -0.26,
          tex: flipped ? screens.num1Gold : screens.num0Cold,
        }
      );
    } else {
      // Shots #50 & #51 (104.34 - 107.77s): Radiant golden crane pull-back + 2.05s closing question tail (card cleanly above both golden 1s!)
      const p = clamp01((time - S7.s50_final_embrace_gold) / 3.43);
      mood = "golden_miracle";
      skyHex = "#4a638e";
      fogHex = "#99784a";
      fogDensity = 0.0068;
      dirColor = "#ffe296";
      dirInt = 2.65;
      dirPos = [-22, 13, 8];
      hemiSky = "#ffe8b2";
      hemiGround = "#9e7238";
      hemiInt = 1.16;
      b1Color = "#ffcf5e";
      b1Int = 2.8;
      b1Pos = [-25.8, 3.8, 2.2];
      b2Color = "#ffe8a6";
      b2Int = 1.6;
      b2Pos = [-25.4, 1.8, 3.2];

      if (sunbeamRef.current) {
        sunbeamRef.current.visible = true;
        sunbeamRef.current.position.set(-25.82, 3.3, 0.65);
        const sm = sunbeamRef.current.material as THREE.MeshBasicMaterial;
        sm.opacity = 0.44;
      }

      camX = lerp(-25.55, -25.74, p);
      camY = lerp(1.74, 2.48, p);
      camZ = lerp(5.65, 7.15, p);
      lookX = -25.76;
      lookY = lerp(0.92, 1.48, p);
      lookZ = 1.70;
      fov = 44;

      placeChar(
        "hero",
        -24.94,
        0.02,
        1.88,
        {
          view: "profile",
          facing: -1,
          posture: "kneeling",
          expr: "happy_relief",
          mouthOpen: 0.28,
          armPose: "reach_down",
          actionPhase: 0.65,
          liveTime: time,
          liveSeed: 1,
        },
        { scale: 0.64, yOff: -0.22, tex: screens.num1Gold }
      );
      placeChar(
        "stranger",
        -26.76,
        0.04,
        1.65,
        {
          view: "profile",
          facing: 1,
          posture: "lying",
          actionPhase: 1.0,
          expr: "happy_relief",
          mouthOpen: 0.28,
          liveTime: time,
          liveSeed: 5,
        },
        { scale: 0.78, yOff: -0.30, tex: screens.num1Gold }
      );
    }

    // Apply camera & Klaus mood synchronously
    cam.layers.enable(NOINK);
    cam.position.set(camX, camY, camZ);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(lookX, lookY, lookZ);
    if (roll !== 0) cam.rotateZ(roll);
    dofFocusRef.current = Math.hypot(camX - lookX, camY - lookY, camZ - lookZ);

    setKlausMood(mood);
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(fogHex, fogDensity);

    if (dirLightRef.current) {
      dirLightRef.current.color.set(dirColor);
      dirLightRef.current.intensity = dirInt;
      dirLightRef.current.position.set(...dirPos);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.set(hemiSky);
      hemiLightRef.current.groundColor.set(hemiGround);
      hemiLightRef.current.intensity = hemiInt;
    }
    if (bounce1Ref.current) {
      bounce1Ref.current.color.set(b1Color);
      bounce1Ref.current.intensity = b1Int;
      bounce1Ref.current.position.set(...b1Pos);
    }
    if (bounce2Ref.current) {
      bounce2Ref.current.color.set(b2Color);
      bounce2Ref.current.intensity = b2Int;
      bounce2Ref.current.position.set(...b2Pos);
    }

    // Y-axis billboard all visible 2D character planes & floating numbers toward camera
    (Object.keys(charRefs.current) as CharKey[]).forEach((k) => {
      const g = charRefs.current[k];
      const plane = charPlaneRefs.current[k];
      const nPlane = numPlaneRefs.current[k];
      if (!g || !g.visible) return;
      const yaw = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z);
      if (plane) plane.rotation.y = yaw;
      if (nPlane) nPlane.rotation.y = yaw;
    });

    // Deterministic animated coffee steam wisps + outside drizzle streaks in Act 2
    if (inAct2) {
      steamRefs.current.forEach((m, idx) => {
        if (!m) return;
        const cupIdx = Math.floor(idx / 3);
        const wispIdx = idx % 3;
        const cupXs = [23.35, 24.02, 24.68];
        const cupZs = [0.02, -0.35, -0.05];
        const ph = (time * 0.65 + cupIdx * 0.27 + wispIdx * 0.33) % 1;
        m.position.set(
          cupXs[cupIdx] + Math.sin(time * 2.2 + idx * 1.7) * 0.025,
          0.95 + ph * 0.22,
          cupZs[cupIdx]
        );
        const sc = 0.48 + ph * 0.45;
        m.scale.set(sc, sc, sc);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - ph) * 0.20;
      });
      drizzleRefs.current.forEach((m, idx) => {
        if (!m) return;
        const dropOn = time >= S7.s14_tim_clap_easter;
        m.visible = dropOn;
        if (!dropOn) return;
        const speed = 3.8 + (idx % 5) * 0.45;
        const y = 4.4 - ((time * speed + idx * 0.73) % 4.5);
        const x = 20.6 + ((idx * 1.17) % 6.8);
        const z = -4.25 - (idx % 3) * 0.45;
        m.position.set(x, y, z);
      });
    }

    // Deterministic heavy pouring rain streaks (slow-motion during 1.05s silence hold, stops when golden sunbeam breaks through!)
    if (inAct3Plus) {
      const rainStops = time >= S7.s47_clouds_part_sky;
      const rainFade = rainStops ? clamp01(1 - (time - S7.s47_clouds_part_sky) / 1.4) : 1.0;
      const slowTime =
        time >= S7.s40_silence_hold && time < S7.s41_tilt_up_rain
          ? S7.s40_silence_hold + (time - S7.s40_silence_hold) * 0.12
          : time;
      rainRefs.current.forEach((m, idx) => {
        if (!m) return;
        m.visible = rainFade > 0.02;
        if (!m.visible) return;
        const speed = 9.5 + (idx % 7) * 0.9;
        const y = 7.2 - ((slowTime * speed + idx * 0.61) % 7.5);
        const rx = -33.5 + ((idx * 1.43) % 14.0);
        const rz = -3.6 + ((idx * 2.11) % 9.2);
        m.position.set(rx, y, rz);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.42 * rainFade;
      });
      rippleRefs.current.forEach((m, idx) => {
        if (!m) return;
        m.visible = rainFade > 0.02;
        if (!m.visible) return;
        const ph = (slowTime * 1.35 + idx * 0.31) % 1;
        const sc = 0.25 + ph * 1.35;
        m.scale.set(sc, sc, 1);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - ph) * 0.55 * rainFade;
      });
    }

    // Dedicated falling evening rain streaks on the 5-year-ago rainy bridge flashback (S44-S46)!
    if (inBridge) {
      bridgeRainRefs.current.forEach((m, idx) => {
        if (!m) return;
        m.visible = true;
        const speed = 8.2 + (idx % 6) * 0.85;
        const y = 6.2 - ((time * speed + idx * 0.57) % 6.6);
        const rx = 48.2 + ((idx * 1.13) % 7.2);
        const rz = -2.4 + ((idx * 1.37) % 3.1);
        m.position.set(rx, y, rz);
      });
    }

    // Deterministic drifting sunlight pollen / golden miracle motes
    if (dustGeoRef.current) {
      const posAttr = dustGeoRef.current.getAttribute("position") as THREE.BufferAttribute;
      const cxOff = inAct3Plus ? -26.0 : inBridge ? 52.0 : inAct2 ? 24.0 : 0.0;
      for (let i = 0; i < DUST_COUNT; i++) {
        const s = DUST_SEEDS[i];
        posAttr.setXYZ(
          i,
          cxOff + s.x + Math.sin(time * s.sp + s.ph) * 0.45,
          s.y + Math.cos(time * s.sp * 0.8 + s.ph) * 0.30,
          s.z + Math.sin(time * s.sp * 0.6 + s.ph * 1.3) * 0.40
        );
      }
      posAttr.needsUpdate = true;
    }
  };

  // Run synchronously on every render frame (guarantees deterministic Remotion still & video output)
  useFrame(() => {
    updateScene(t);
  });

  // Also run once immediately before first paint
  updateScene(t);

  return (
    <>
      {/* Single 2048x2048 shadow-casting key directional light (GPU-safe!) */}
      <directionalLight
        ref={dirLightRef}
        position={[9, 13, 8]}
        intensity={2.15}
        color="#ffdfad"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <hemisphereLight ref={hemiLightRef} args={["#b5d6ff", "#d49a6a", 0.92]} />
      {/* Strictly non-shadow-casting fake-GI bounce lights */}
      <pointLight ref={bounce1Ref} position={[-4.2, 2.2, -1.5]} intensity={0.55} decay={2} distance={14} color="#ffba66" />
      <pointLight ref={bounce2Ref} position={[4.5, 2.2, -7.5]} intensity={0.45} decay={2} distance={14} color="#ffaa52" />

      {/* Deterministic atmospheric floating dust / sunlight pollen */}
      <points>
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[dustInitPos, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          map={dustTex}
          size={0.14}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* =====================================================================
          ACT 1 WORLD: SUNLIT EUROPEAN BOULEVARD, CORNER BAKERY & COZY CAFE
         ===================================================================== */}
      <group ref={act1GroupRef}>
        {/* Cobblestone avenue */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} material={mats.cobble} receiveShadow>
          <planeGeometry args={[12, 42]} />
        </mesh>

        {/* Left & right raised stone sidewalks */}
        <mesh position={[-5.4, 0.08, -4]} material={mats.sidewalk} receiveShadow>
          <boxGeometry args={[3.4, 0.16, 42]} />
        </mesh>
        <mesh position={[5.4, 0.08, -4]} material={mats.sidewalk} receiveShadow>
          <boxGeometry args={[3.4, 0.16, 42]} />
        </mesh>
        {/* Stone curbs */}
        <mesh position={[-3.7, 0.09, -4]} material={mats.curb} receiveShadow>
          <boxGeometry args={[0.24, 0.18, 42]} />
        </mesh>
        <mesh position={[3.7, 0.09, -4]} material={mats.curb} receiveShadow>
          <boxGeometry args={[0.24, 0.18, 42]} />
        </mesh>

        {/* LEFT FACADE: CORNER BAKERY («ПЕКАРНЯ», z = -4.5..+2.0) */}
        <group position={[-6.8, 0, -1.2]}>
          {/* Bakery building block */}
          <mesh position={[0, 4.6, 0]} material={mats.wallOchre} castShadow receiveShadow>
            <boxGeometry args={[3.4, 9.2, 7.2]} />
          </mesh>
          {/* Roof cornice & warm terracotta roof */}
          <mesh position={[0.15, 9.35, 0]} material={mats.woodDark} castShadow>
            <boxGeometry args={[3.7, 0.32, 7.5]} />
          </mesh>
          <mesh position={[0, 10.2, 0]} material={mats.roofTile} castShadow>
            <boxGeometry args={[3.1, 1.4, 7.1]} />
          </mesh>
          {/* Ground floor wood shopfront surround */}
          <mesh position={[1.66, 1.75, 0]} material={mats.woodDark} castShadow>
            <boxGeometry args={[0.24, 3.5, 6.4]} />
          </mesh>
          {/* Glowing bakery display window */}
          <mesh position={[1.79, 1.65, 1.15]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2.55, 2.15]} />
            <meshBasicMaterial map={screens.bakeryWin} />
          </mesh>
          {/* Bakery doorway (left of window) */}
          <mesh position={[1.78, 1.32, -1.55]} material={mats.woodWarm}>
            <boxGeometry args={[0.12, 2.55, 1.35]} />
          </mesh>
          {/* Bakery fascia sign («ПЕКАРНЯ») */}
          <mesh position={[1.82, 3.32, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[4.4, 1.18]} />
            <meshBasicMaterial map={screens.bakerySign} />
          </mesh>
          {/* Striped red-and-cream sloped awning */}
          {Array.from({ length: 8 }, (_, idx) => (
            <mesh
              key={idx}
              position={[2.22, 2.72, -2.45 + idx * 0.7]}
              rotation={[0, 0, -0.34]}
              material={idx % 2 === 0 ? mats.awningRed : mats.awningCream}
              castShadow
            >
              <boxGeometry args={[1.25, 0.08, 0.70]} />
            </mesh>
          ))}
          {/* Upper story shuttered windows */}
          {[-1.8, 1.4].map((wz, wi) => (
            <group key={wi} position={[1.72, 5.6, wz]}>
              <mesh material={mats.glassDay}>
                <boxGeometry args={[0.14, 1.55, 1.05]} />
              </mesh>
              <mesh position={[0.04, 0, -0.68]} material={mats.shutterBlue}>
                <boxGeometry args={[0.08, 1.58, 0.34]} />
              </mesh>
              <mesh position={[0.04, 0, 0.68]} material={mats.shutterBlue}>
                <boxGeometry args={[0.08, 1.58, 0.34]} />
              </mesh>
              <mesh position={[0.16, -0.85, 0]} material={mats.woodDark}>
                <boxGeometry args={[0.32, 0.16, 1.3]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* LEFT BACKGROUND TOWNHOUSES (z = -9.5 and z = +6.2) */}
        <group position={[-7.0, 0, -9.2]}>
          <mesh position={[0, 5.2, 0]} material={mats.wallTerracotta} castShadow receiveShadow>
            <boxGeometry args={[3.6, 10.4, 8.2]} />
          </mesh>
          {[-2.0, 1.8].map((wz, wi) => (
            <mesh key={wi} position={[1.82, 4.8, wz]} material={mats.glassDay}>
              <boxGeometry args={[0.12, 1.6, 1.1]} />
            </mesh>
          ))}
        </group>
        <group position={[-7.0, 0, 6.4]}>
          <mesh position={[0, 4.8, 0]} material={mats.wallCream} castShadow receiveShadow>
            <boxGeometry args={[3.6, 9.6, 7.6]} />
          </mesh>
        </group>

        {/* RIGHT FACADE: CREAM TOWNHOUSE (z = +1.5) & COZY CAFE («КАФЕ УЮТ», z = -8.0) */}
        <group position={[7.0, 0, 1.6]}>
          <mesh position={[0, 5.0, 0]} material={mats.wallCream} castShadow receiveShadow>
            <boxGeometry args={[3.6, 10.0, 8.4]} />
          </mesh>
          {[-2.2, 1.6].map((wz, wi) => (
            <group key={wi} position={[-1.82, 5.2, wz]}>
              <mesh material={mats.glassDay}>
                <boxGeometry args={[0.14, 1.65, 1.1]} />
              </mesh>
              <mesh position={[-0.04, 0, -0.7]} material={mats.wallSage}>
                <boxGeometry args={[0.08, 1.65, 0.34]} />
              </mesh>
              <mesh position={[-0.04, 0, 0.7]} material={mats.wallSage}>
                <boxGeometry args={[0.08, 1.65, 0.34]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* COZY CORNER CAFE («КАФЕ УЮТ», z = -8.0) */}
        <group position={[6.8, 0, -7.8]}>
          <mesh position={[0, 4.8, 0]} material={mats.wallSage} castShadow receiveShadow>
            <boxGeometry args={[3.4, 9.6, 7.8]} />
          </mesh>
          {/* Cafe timber storefront */}
          <mesh position={[-1.66, 1.8, 0]} material={mats.cafeTeal} castShadow>
            <boxGeometry args={[0.24, 3.6, 7.0]} />
          </mesh>
          {/* Two big glowing amber cafe windows */}
          <mesh position={[-1.79, 1.68, -1.55]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[2.35, 2.25]} />
            <meshBasicMaterial map={screens.cafeWin} />
          </mesh>
          <mesh position={[-1.79, 1.68, 1.65]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[2.35, 2.25]} />
            <meshBasicMaterial map={screens.cafeWin} />
          </mesh>
          {/* Cafe fascia sign («КАФЕ УЮТ») */}
          <mesh position={[-1.82, 3.35, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[4.6, 1.2]} />
            <meshBasicMaterial map={screens.cafeSign} />
          </mesh>
          {/* Warm overhead string lights along cafe curb */}
          {[-2.4, -1.2, 0, 1.2, 2.4].map((bz, bi) => (
            <mesh key={bi} position={[-2.15, 2.95 - Math.abs(bz) * 0.04, bz]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial
                color="#fff3c4"
                emissive="#ffbd4a"
                emissiveIntensity={1.55}
              />
            </mesh>
          ))}
        </group>

        {/* DISTANT CITY SQUARE FACADE (closes boulevard horizon with European charm!) */}
        <group position={[0, 0, -21]}>
          <mesh position={[-5.2, 4.6, 0]} material={mats.wallTerracotta}>
            <boxGeometry args={[5.8, 9.2, 4]} />
          </mesh>
          <mesh position={[0.4, 4.2, -1.6]} material={mats.wallCream}>
            <boxGeometry args={[6.4, 8.4, 4]} />
          </mesh>
          {/* Distant center square cornice, roof & shuttered windows */}
          <mesh position={[0.4, 8.6, -1.5]} material={mats.roofTile}>
            <boxGeometry args={[6.7, 0.85, 4.2]} />
          </mesh>
          {[-1.4, 0.4, 2.2].map((wx, wi) => (
            <group key={wi}>
              <mesh position={[wx, 5.8, 0.44]} material={mats.shutterBlue}>
                <boxGeometry args={[1.05, 1.55, 0.14]} />
              </mesh>
              <mesh position={[wx, 3.4, 0.44]} material={mats.shutterBlue}>
                <boxGeometry args={[1.05, 1.55, 0.14]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.4, 1.25, 0.44]} material={mats.woodDark}>
            <boxGeometry args={[1.8, 2.5, 0.16]} />
          </mesh>
          <mesh position={[6.2, 4.8, 0.4]} material={mats.wallOchre}>
            <boxGeometry args={[5.8, 9.6, 4]} />
          </mesh>
        </group>

        {/* PAINTERLY STREET TREES & WROUGHT-IRON LAMPS */}
        <StreetTree position={[-4.35, 0.16, 4.8]} scale={0.95} trunkMat={mats.woodDark} foliageMat={mats.foliageWarm} foliageAccentMat={mats.foliageGold} />
        <StreetTree position={[-4.35, 0.16, -9.6]} scale={1.05} trunkMat={mats.woodDark} foliageMat={mats.foliageGold} foliageAccentMat={mats.foliageWarm} />
        <StreetTree position={[4.35, 0.16, 3.8]} scale={1.0} trunkMat={mats.woodDark} foliageMat={mats.foliageGold} foliageAccentMat={mats.foliageWarm} />
        <StreetTree position={[4.35, 0.16, -3.2]} scale={0.92} trunkMat={mats.woodDark} foliageMat={mats.foliageWarm} foliageAccentMat={mats.foliageGold} />
        <StreetLamp position={[-3.85, 0.16, 1.8]} metalMat={mats.ironDark} lit={true} />
        <StreetLamp position={[3.85, 0.16, -4.6]} metalMat={mats.ironDark} lit={true} />
        <StreetLamp position={[-3.85, 0.16, -10.8]} metalMat={mats.ironDark} lit={true} />
      </group>

      {/* =====================================================================
          ACT 2 WORLD: COZY «КАФЕ УЮТ» INTERIOR + PANORAMIC RAINY STREET WINDOW
         ===================================================================== */}
      <group ref={act2GroupRef} visible={false}>
        {/* Warm honey-oak wooden cafe floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0, 0]} material={mats.cafeFloor} receiveShadow>
          <planeGeometry args={[12, 10]} />
        </mesh>
        {/* Cozy timber ceiling & exposed oak beams */}
        <mesh position={[24, 3.85, 0]} material={mats.woodDark}>
          <boxGeometry args={[12, 0.18, 10]} />
        </mesh>
        {[-2.4, -0.2, 2.0].map((bz, bi) => (
          <mesh key={bi} position={[24, 3.68, bz]} material={mats.woodWarm}>
            <boxGeometry args={[11.6, 0.22, 0.26]} />
          </mesh>
        ))}

        {/* Left & right cozy walls (teal wainscoting + warm ochre plaster) */}
        <mesh position={[18.8, 1.9, 0]} material={mats.cafeWallWarm} receiveShadow>
          <boxGeometry args={[0.3, 3.9, 10]} />
        </mesh>
        <mesh position={[18.96, 0.62, 0]} material={mats.cafeTeal}>
          <boxGeometry args={[0.08, 1.24, 9.8]} />
        </mesh>
        <mesh position={[29.2, 1.9, 0]} material={mats.cafeWallWarm} receiveShadow>
          <boxGeometry args={[0.3, 3.9, 10]} />
        </mesh>
        <mesh position={[29.04, 0.62, 0]} material={mats.cafeTeal}>
          <boxGeometry args={[0.08, 1.24, 9.8]} />
        </mesh>

        {/* Hand-lettered cafe chalkboard menu on left-back wall */}
        <mesh position={[19.04, 2.05, -0.8]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.55, 1.95]} />
          <meshBasicMaterial map={screens.cafeMenu} />
        </mesh>

        {/* Back Wall Framing a HUGE Panoramic Street Window (z = -3.7) so Easter Egg #2 Stranger is clearly visible! */}
        {/* Lower wall sill under window */}
        <mesh position={[24, 0.42, -3.7]} material={mats.cafeTeal} receiveShadow>
          <boxGeometry args={[10.8, 0.84, 0.34]} />
        </mesh>
        {/* Top lintel header above window */}
        <mesh position={[24, 3.48, -3.7]} material={mats.cafeWallWarm}>
          <boxGeometry args={[10.8, 0.78, 0.34]} />
        </mesh>
        {/* Left & right masonry piers */}
        <mesh position={[19.7, 1.95, -3.7]} material={mats.cafeWallWarm}>
          <boxGeometry args={[1.7, 2.35, 0.36]} />
        </mesh>
        <mesh position={[28.3, 1.95, -3.7]} material={mats.cafeWallWarm}>
          <boxGeometry args={[1.7, 2.35, 0.36]} />
        </mesh>
        {/* Dark timber window mullions (positioned off-center so Stranger passes unobstructed!) */}
        <mesh position={[22.15, 1.95, -3.7]} material={mats.woodDark}>
          <boxGeometry args={[0.10, 2.32, 0.14]} />
        </mesh>
        <mesh position={[26.15, 1.95, -3.7]} material={mats.woodDark}>
          <boxGeometry args={[0.10, 2.32, 0.14]} />
        </mesh>
        <mesh position={[24, 0.86, -3.65]} material={mats.woodWarm}>
          <boxGeometry args={[7.4, 0.12, 0.48]} />
        </mesh>

        {/* Exterior evening sidewalk (slightly raised so Stranger's olive parka & face show clearly through window!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.22, -7.2]} material={mats.duskStreet}>
          <planeGeometry args={[18, 8]} />
        </mesh>
        <mesh position={[24, 3.6, -10.8]} material={mats.wallSlate}>
          <boxGeometry args={[18, 8.2, 1.6]} />
        </mesh>
        {/* Soft warm lit windows across the street outside */}
        {[20.6, 22.8, 25.4, 27.6].map((wx, wi) => (
          <mesh key={wi} position={[wx, 2.6, -9.96]}>
            <planeGeometry args={[1.05, 1.45]} />
            <meshStandardMaterial
              color="#ffe2a8"
              emissive="#ffae4a"
              emissiveIntensity={wi % 2 === 0 ? 1.15 : 0.65}
            />
          </mesh>
        ))}
        <StreetLamp position={[21.6, 0.0, -6.2]} metalMat={mats.ironDark} lit={true} />

        {/* Subtle animated dusk drizzle drops outside window (NOINK layer) */}
        {Array.from({ length: 28 }, (_, di) => (
          <mesh
            key={di}
            ref={(el) => {
              drizzleRefs.current[di] = el;
              if (el) el.layers.set(NOINK);
            }}
            position={[24, 2.0, -4.5]}
            rotation={[0, 0, 0.12]}
            visible={false}
          >
            <planeGeometry args={[0.022, 0.34]} />
            <meshBasicMaterial color="#b5d8ff" transparent opacity={0.42} depthWrite={false} />
          </mesh>
        ))}

        {/* COZY BOOTH FURNITURE: Walnut table, velvet benches, steaming coffee cups & table lamp */}
        {/* Back cushioned booth bench (low enough so Stranger outside the window is 100% visible!) */}
        <mesh position={[24.0, 0.36, -1.65]} material={mats.cafeBoothRed} castShadow receiveShadow>
          <boxGeometry args={[3.8, 0.68, 0.65]} />
        </mesh>
        <mesh position={[24.0, 0.74, -1.94]} material={mats.cafeBoothRed} castShadow>
          <boxGeometry args={[3.8, 0.56, 0.24]} />
        </mesh>
        {/* Left & right side booth chairs */}
        <mesh position={[22.42, 0.42, 0.15]} material={mats.cafeBoothRed} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.72, 1.25]} />
        </mesh>
        <mesh position={[25.55, 0.42, -0.35]} material={mats.cafeBoothRed} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.72, 1.25]} />
        </mesh>
        {/* Center walnut cafe table */}
        <mesh position={[24.0, 0.78, -0.15]} material={mats.woodWarm} castShadow receiveShadow>
          <boxGeometry args={[2.15, 0.10, 1.22]} />
        </mesh>
        <mesh position={[24.0, 0.38, -0.15]} material={mats.ironDark} castShadow>
          <cylinderGeometry args={[0.10, 0.14, 0.76, 10]} />
        </mesh>
        {/* 3 ceramic coffee mugs on the table */}
        {[
          [23.35, 0.02],
          [24.02, -0.35],
          [24.68, -0.05],
        ].map(([cx, cz], ci) => (
          <group key={ci} position={[cx, 0.83, cz]}>
            <mesh position={[0, 0.075, 0]} material={mats.ceramicCup} castShadow>
              <cylinderGeometry args={[0.075, 0.062, 0.15, 12]} />
            </mesh>
            <mesh position={[0, 0.145, 0]} material={mats.coffeeDark}>
              <cylinderGeometry args={[0.068, 0.068, 0.015, 12]} />
            </mesh>
          </group>
        ))}
        {/* Small glowing warm cafe table candle/lamp */}
        <group position={[24.0, 0.84, 0.12]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.07, 0.06, 0.18, 10]} />
            <meshStandardMaterial color="#fff3cc" emissive="#ffb84d" emissiveIntensity={1.55} />
          </mesh>
        </group>
        {/* 9 animated rising steam wisps above the 3 coffee mugs (NOINK layer) */}
        {Array.from({ length: 9 }, (_, si) => (
          <mesh
            key={si}
            ref={(el) => {
              steamRefs.current[si] = el;
              if (el) el.layers.set(NOINK);
            }}
            position={[24.0, 1.05, 0]}
          >
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial color="#fff6eb" transparent opacity={0.20} depthWrite={false} />
          </mesh>
        ))}

        {/* Two warm hanging amber pendant lamps above booth */}
        {[23.1, 24.9].map((lx, li) => (
          <group key={li} position={[lx, 2.82, -0.2]}>
            <mesh position={[0, 0.52, 0]} material={mats.ironDark}>
              <cylinderGeometry args={[0.02, 0.02, 1.04, 6]} />
            </mesh>
            <mesh position={[0, 0.04, 0]} material={mats.woodDark}>
              <coneGeometry args={[0.32, 0.24, 12]} />
            </mesh>
            <mesh position={[0, -0.08, 0]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial color="#fff6d6" emissive="#ffbf59" emissiveIntensity={1.65} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =====================================================================
          ACT 3-5 WORLD: RAINY EUROPEAN INTERSECTION, ZEBRA CROSSWALK & CARGO TRUCK
         ===================================================================== */}
      <group ref={act3GroupRef} visible={false}>
        {/* Wet rain-slicked dark asphalt road (x = -46..-8, z = -3.2..+3.2) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-26, 0, 0]} material={mats.wetAsphalt} receiveShadow>
          <planeGeometry args={[44, 18]} />
        </mesh>

        {/* Crisp white zebra crosswalk stripes across the intersection */}
        {[-1.85, -1.1, -0.35, 0.4, 1.15, 1.9].map((cz, ci) => (
          <mesh key={ci} rotation={[-Math.PI / 2, 0, 0]} position={[-26.0, 0.012, cz]} material={mats.stripeWhite} receiveShadow>
            <planeGeometry args={[2.1, 0.44]} />
          </mesh>
        ))}

        {/* Raised wet sidewalks (front z = +4.2, far z = -4.2) & stone curbs */}
        <mesh position={[-26, 0.07, 4.45]} material={mats.wetSidewalk} receiveShadow>
          <boxGeometry args={[44, 0.14, 4.0]} />
        </mesh>
        <mesh position={[-26, 0.07, -4.45]} material={mats.wetSidewalk} receiveShadow>
          <boxGeometry args={[44, 0.14, 4.0]} />
        </mesh>
        <mesh position={[-26, 0.08, 2.46]} material={mats.curb} receiveShadow>
          <boxGeometry args={[44, 0.16, 0.22]} />
        </mesh>
        <mesh position={[-26, 0.08, -2.46]} material={mats.curb} receiveShadow>
          <boxGeometry args={[44, 0.16, 0.22]} />
        </mesh>

        {/* Stormy wet urban storefronts lining far sidewalk (z = -7.6) */}
        <group position={[-26, 0, -7.6]}>
          <mesh position={[-8.5, 5.2, 0]} material={mats.stormWallBrick} castShadow receiveShadow>
            <boxGeometry args={[7.5, 10.4, 3.6]} />
          </mesh>
          <mesh position={[0, 5.6, -0.2]} material={mats.stormWallDark} castShadow receiveShadow>
            <boxGeometry args={[9.0, 11.2, 3.6]} />
          </mesh>
          <mesh position={[8.5, 4.8, 0]} material={mats.stormWallBrick} castShadow receiveShadow>
            <boxGeometry args={[7.5, 9.6, 3.6]} />
          </mesh>
          {/* Dim warm/cool lit upper windows across the rainy intersection */}
          {[-9.8, -7.0, -2.2, 0.4, 2.8, 7.2, 9.8].map((wx, wi) => (
            <mesh key={wi} position={[wx, 4.4 + (wi % 2) * 1.4, 1.84]}>
              <planeGeometry args={[1.15, 1.65]} />
              <meshStandardMaterial
                color={wi % 3 === 0 ? "#ffe0a3" : "#7fa9d9"}
                emissive={wi % 3 === 0 ? "#e69a3c" : "#3a669c"}
                emissiveIntensity={wi % 3 === 0 ? 0.95 : 0.45}
              />
            </mesh>
          ))}
        </group>

        {/* Pedestrian Crossing Signal Pole (far sidewalk right of crosswalk: x = -24.1, z = -3.4) */}
        <group position={[-24.1, 0.14, -3.4]}>
          <mesh position={[0, 1.7, 0]} material={mats.ironDark} castShadow>
            <cylinderGeometry args={[0.065, 0.08, 3.4, 8]} />
          </mesh>
          {/* Traffic signal housing */}
          <mesh position={[0, 2.58, 0.05]} material={mats.ironDark} castShadow>
            <boxGeometry args={[0.42, 0.78, 0.30]} />
          </mesh>
          {/* Glowing PEDESTRIAN RED / GREEN face (swapped dynamically in S20!) */}
          <mesh position={[0, 2.58, 0.21]}>
            <planeGeometry args={[0.36, 0.72]} />
            <meshBasicMaterial ref={pedSignalMatRef} map={screens.pedRed} />
          </mesh>
        </group>

        {/* Overhead Road Traffic Light glowing BLAZING RED (calibrated for ACES_FILMIC!) */}
        <group position={[-28.8, 0.14, -2.8]}>
          <mesh position={[0, 2.35, 0]} material={mats.ironDark} castShadow>
            <cylinderGeometry args={[0.08, 0.10, 4.7, 8]} />
          </mesh>
          <mesh position={[1.4, 4.45, 0]} material={mats.ironDark} castShadow>
            <boxGeometry args={[2.9, 0.14, 0.14]} />
          </mesh>
          <mesh position={[1.9, 4.15, 0.12]} material={mats.ironDark}>
            <boxGeometry args={[0.48, 1.15, 0.32]} />
          </mesh>
          {/* Saturated ACES-safe RED signal lamp */}
          <mesh position={[1.9, 4.46, 0.29]}>
            <circleGeometry args={[0.16, 16]} />
            <meshStandardMaterial color="#ff2424" emissive="#ff1414" emissiveIntensity={1.48} />
          </mesh>
          <mesh position={[1.9, 4.14, 0.29]}>
            <circleGeometry args={[0.14, 16]} />
            <meshStandardMaterial color="#382c12" roughness={0.8} />
          </mesh>
          <mesh position={[1.9, 3.82, 0.29]}>
            <circleGeometry args={[0.14, 16]} />
            <meshStandardMaterial color="#122e1d" roughness={0.8} />
          </mesh>
        </group>

        {/* Streetlamps illuminating the rainy intersection */}
        <StreetLamp position={[-22.8, 0.14, 3.2]} metalMat={mats.ironDark} lit={true} />
        <StreetLamp position={[-30.2, 0.14, 3.2]} metalMat={mats.ironDark} lit={true} />
        <StreetLamp position={[-29.5, 0.14, -3.4]} metalMat={mats.ironDark} lit={true} />

        {/* Animated Stylized 3D Sneaker stepping into puddle (S21 ground macro!) */}
        <group ref={shoeStepRef} position={[-26.0, 0.16, 2.4]} scale={[1.38, 1.38, 1.38]} visible={false}>
          {/* Lower leg / cuff */}
          <mesh position={[0, 0.42, 0.08]} material={mats.ironDark} castShadow>
            <cylinderGeometry args={[0.10, 0.09, 0.62, 10]} />
          </mesh>
          {/* Sneaker upper */}
          <mesh position={[0, 0.12, -0.02]} material={mats.shoeBlue} castShadow>
            <boxGeometry args={[0.20, 0.15, 0.42]} />
          </mesh>
          {/* Crisp white toe cap & wedge sole */}
          <mesh position={[0, 0.03, -0.02]} material={mats.shoeSole} castShadow>
            <boxGeometry args={[0.21, 0.065, 0.44]} />
          </mesh>
        </group>

        {/* MASSIVE STYLIZED 3D CARGO TRUCK (blasts left -> right through RED light!) */}
        <group ref={truckGroupRef} position={[-35, 0, 0.55]} visible={false}>
          {/* Tall steel cargo container */}
          <mesh position={[-2.6, 2.05, 0]} material={mats.truckBox} castShadow receiveShadow>
            <boxGeometry args={[6.4, 2.85, 2.42]} />
          </mesh>
          {/* Heavy metallic truck cab facing +X */}
          <mesh position={[1.75, 1.48, 0]} material={mats.truckCab} castShadow receiveShadow>
            <boxGeometry args={[2.25, 2.15, 2.34]} />
          </mesh>
          {/* Dark windshield */}
          <mesh position={[2.88, 1.92, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glassDay}>
            <planeGeometry args={[2.06, 0.88]} />
          </mesh>
          {/* Chrome front grille & heavy bumper */}
          <mesh position={[2.89, 1.05, 0]} material={mats.chrome}>
            <boxGeometry args={[0.08, 0.62, 1.55]} />
          </mesh>
          <mesh position={[2.94, 0.54, 0]} material={mats.ironDark} castShadow>
            <boxGeometry args={[0.24, 0.32, 2.42]} />
          </mesh>
          {/* Blinding twin LED headlights */}
          {[-0.86, 0.86].map((hz, hi) => (
            <group key={hi} position={[2.92, 0.96, hz]}>
              <mesh>
                <boxGeometry args={[0.10, 0.24, 0.34]} />
                <meshStandardMaterial color="#ffffff" emissive="#fff8d6" emissiveIntensity={3.2} />
              </mesh>
              {/* Translucent additive headlight beam cone slicing through the rain (NOINK layer!) */}
              <mesh
                ref={(el) => {
                  if (el) el.layers.set(NOINK);
                }}
                position={[3.2, -0.22, 0]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <coneGeometry args={[1.35, 6.4, 16, 1, true]} />
                <meshBasicMaterial
                  color="#fff5cc"
                  transparent
                  opacity={0.11}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            </group>
          ))}
          {/* Roof amber clearance lights + blinking front hazard turn signals */}
          {[-0.7, 0, 0.7].map((rz, ri) => (
            <mesh key={ri} position={[2.72, 2.62, rz]}>
              <boxGeometry args={[0.14, 0.10, 0.18]} />
              <meshStandardMaterial color="#ffaa22" emissive="#ff8800" emissiveIntensity={1.6} />
            </mesh>
          ))}
          {[-1.08, 1.08].map((hz, hi) => (
            <mesh key={hi} position={[2.93, 0.96, hz]}>
              <boxGeometry args={[0.08, 0.20, 0.18]} />
              <meshStandardMaterial
                ref={hi === 0 ? hazardMatRef : undefined}
                color="#ff9911"
                emissive="#ff7700"
                emissiveIntensity={0.2}
              />
            </mesh>
          ))}
          {/* Heavy truck tires */}
          {[
            [1.85, 0.48, 1.16],
            [1.85, 0.48, -1.16],
            [-1.6, 0.48, 1.16],
            [-1.6, 0.48, -1.16],
            [-4.2, 0.48, 1.16],
            [-4.2, 0.48, -1.16],
          ].map(([wx, wy, wz], wi) => (
            <mesh key={wi} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} material={mats.ironDark} castShadow>
              <cylinderGeometry args={[0.48, 0.48, 0.34, 14]} />
            </mesh>
          ))}
        </group>

        {/* Blazing White "1" Optical Shockwave Halo Ring (S29, NOINK layer!) */}
        <mesh
          ref={(el) => {
            blazeRingRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[-26.0, 1.82, 1.18]}
          visible={false}
        >
          <ringGeometry args={[0.48, 0.62, 32]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0.65}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* 60 Deterministic Heavy Slanted 3D Rain Streaks (NOINK layer!) */}
        {Array.from({ length: 60 }, (_, ri) => (
          <mesh
            key={ri}
            ref={(el) => {
              rainRefs.current[ri] = el;
              if (el) el.layers.set(NOINK);
            }}
            position={[-26, 3.0, 0]}
            rotation={[0, 0, 0.14]}
          >
            <planeGeometry args={[0.022, 0.56]} />
            <meshBasicMaterial color="#c4e0ff" transparent opacity={0.42} depthWrite={false} />
          </mesh>
        ))}

        {/* Expanding Concentric Rain Puddle Ripples on Wet Crosswalk Asphalt (NOINK layer!) */}
        {[
          [-26.0, 1.68],
          [-25.2, 1.15],
          [-26.9, 1.35],
          [-25.7, 0.45],
          [-26.4, 2.05],
        ].map(([px, pz], pi) => (
          <mesh
            key={pi}
            ref={(el) => {
              rippleRefs.current[pi] = el;
              if (el) el.layers.set(NOINK);
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[px, 0.018, pz]}
          >
            <ringGeometry args={[0.14, 0.18, 24]} />
            <meshBasicMaterial color="#b5d8ff" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        ))}

        {/* ACT 5 GOLDEN MIRACLE: Dark Painterly Parting Storm Clouds (NOINK), Radiant Sun Disc, Feathered God-Ray Shaft & 0 -> 1 Golden Burst! */}
        <group
          ref={(el) => {
            cloudLeftRef.current = el;
          }}
          position={[-28, 5.8, -1.8]}
          visible={false}
        >
          <mesh
            ref={(el) => { if (el) el.layers.set(NOINK); }}
            material={mats.cloudDark}
            position={[0, 0, 0]}
            scale={[2.6, 0.95, 1.3]}
          >
            <sphereGeometry args={[1.25, 16, 12]} />
          </mesh>
          <mesh
            ref={(el) => { if (el) el.layers.set(NOINK); }}
            material={mats.cloudDark}
            position={[1.7, -0.32, 0.2]}
            scale={[2.1, 0.78, 1.1]}
          >
            <sphereGeometry args={[1.05, 16, 12]} />
          </mesh>
        </group>
        <group
          ref={(el) => {
            cloudRightRef.current = el;
          }}
          position={[-24, 5.8, -1.8]}
          visible={false}
        >
          <mesh
            ref={(el) => { if (el) el.layers.set(NOINK); }}
            material={mats.cloudDark}
            position={[0, 0, 0]}
            scale={[2.6, 0.95, 1.3]}
          >
            <sphereGeometry args={[1.25, 16, 12]} />
          </mesh>
          <mesh
            ref={(el) => { if (el) el.layers.set(NOINK); }}
            material={mats.cloudDark}
            position={[-1.7, -0.32, 0.2]}
            scale={[2.1, 0.78, 1.1]}
          >
            <sphereGeometry args={[1.05, 16, 12]} />
          </mesh>
        </group>
        {/* Radiant golden sun disc breaking between parting dark storm clouds (NOINK) */}
        <mesh
          ref={(el) => {
            sunDiscRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[-25.9, 5.9, -2.5]}
          visible={false}
        >
          <planeGeometry args={[1.0, 1.0]} />
          <meshBasicMaterial
            map={sunDiscTex}
            transparent
            opacity={0.85}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* Soft feathered golden god-ray plane positioned behind characters (z=0.75, NEVER crosses camera lens!) */}
        <mesh
          ref={(el) => {
            sunbeamRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[-25.85, 3.2, 0.75]}
          rotation={[0, 0, -0.10]}
          visible={false}
        >
          <planeGeometry args={[3.4, 8.8]} />
          <meshBasicMaterial
            map={sunbeamTex}
            transparent
            opacity={0.44}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh
          ref={(el) => {
            goldBurstRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[-26.20, 1.24, 1.62]}
          visible={false}
        >
          <ringGeometry args={[0.38, 0.425, 48]} />
          <meshBasicMaterial
            color="#ffe680"
            transparent
            opacity={0.65}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* =====================================================================
          ACT 5 FLASHBACK WORLD (5 YEARS AGO): RAINY DUSK CITY BRIDGE OVER RIVER
         ===================================================================== */}
      <group ref={bridgeGroupRef} visible={false}>
        {/* Wet stone bridge deck & walkway ending cleanly at river overlook edge x = 52.70 */}
        <mesh position={[46.7, -0.18, 0.2]} material={mats.bridgeStone} receiveShadow>
          <boxGeometry args={[12.0, 0.36, 4.8]} />
        </mesh>
        {/* Dark shimmering river surface below bridge */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[52, -3.8, -8]} material={mats.riverDark}>
          <planeGeometry args={[48, 28]} />
        </mesh>
        {/* Ornate wrought-iron bridge railing along far edge (z = -2.1) AND right river overlook edge (x = 52.58, y = 1.04) so Stranger physically grips the wet rail in S44! */}
        <mesh position={[50.0, 1.04, -2.1]} material={mats.ironDark} castShadow>
          <boxGeometry args={[16, 0.09, 0.12]} />
        </mesh>
        <mesh position={[50.0, 0.16, -2.1]} material={mats.bridgeStone} receiveShadow>
          <boxGeometry args={[16, 0.34, 0.28]} />
        </mesh>
        {Array.from({ length: 13 }, (_, bi) => (
          <mesh key={bi} position={[44 + bi * 0.72, 0.60, -2.1]} material={mats.ironDark}>
            <cylinderGeometry args={[0.032, 0.032, 0.90, 6]} />
          </mesh>
        ))}
        {/* Right river-overlook iron balustrade (x = 52.58) right where Stranger's hands grip! */}
        <mesh position={[52.58, 1.02, 0.2]} material={mats.ironDark} castShadow>
          <boxGeometry args={[0.11, 0.085, 10.0]} />
        </mesh>
        <mesh position={[52.58, 0.16, 0.2]} material={mats.bridgeStone} receiveShadow>
          <boxGeometry args={[0.26, 0.34, 10.0]} />
        </mesh>
        {Array.from({ length: 11 }, (_, bi) => (
          <mesh key={bi} position={[52.58, 0.59, -2.0 + bi * 0.55]} material={mats.ironDark}>
            <cylinderGeometry args={[0.030, 0.030, 0.88, 6]} />
          </mesh>
        ))}
        {/* Heavy stone corner pillar & vintage bridge streetlamps */}
        <mesh position={[52.58, 0.72, -2.1]} material={mats.bridgeStone} castShadow>
          <boxGeometry args={[0.62, 1.48, 0.62]} />
        </mesh>
        <StreetLamp position={[52.58, 0.0, -2.1]} metalMat={mats.ironDark} lit={true} />
        <StreetLamp position={[47.2, 0.0, -2.1]} metalMat={mats.ironDark} lit={true} />

        {/* 48 Deterministic Slanted Evening Rain Streaks on the Rainy Bridge (NOINK layer!) */}
        {Array.from({ length: 48 }, (_, ri) => (
          <mesh
            key={ri}
            ref={(el) => {
              bridgeRainRefs.current[ri] = el;
              if (el) el.layers.set(NOINK);
            }}
            position={[51.5, 3.0, 0]}
            rotation={[0, 0, 0.14]}
          >
            <planeGeometry args={[0.013, 0.42]} />
            <meshBasicMaterial color="#bfdfff" transparent opacity={0.34} depthWrite={false} />
          </mesh>
        ))}

        {/* Distant misty riverfront city skyline across the dark water */}
        <group position={[52, -3.5, -18]}>
          <mesh position={[-7, 4.5, 0]} material={mats.stormWallDark}>
            <boxGeometry args={[6, 9, 3]} />
          </mesh>
          <mesh position={[0, 5.5, -1]} material={mats.stormWallBrick}>
            <boxGeometry args={[7, 11, 3]} />
          </mesh>
          <mesh position={[7.5, 4.2, 0]} material={mats.stormWallDark}>
            <boxGeometry args={[6, 8.4, 3]} />
          </mesh>
          {[-8.2, -5.5, -1.8, 0.6, 2.8, 6.2, 8.8].map((wx, wi) => (
            <mesh key={wi} position={[wx, 4.8 + (wi % 2) * 1.2, 1.56]}>
              <planeGeometry args={[0.9, 1.2]} />
              <meshStandardMaterial
                color="#ffe0a3"
                emissive="#e89a38"
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* =====================================================================
          2D BÉZIER CHARACTER CARDS + CONTACT SHADOW BLOBS + FLOATING NUMBERS
         ===================================================================== */}
      {(Object.keys(chars) as CharKey[]).map((k) => {
        const { card, height } = chars[k];
        return (
          <group
            key={k}
            ref={(el) => {
              charRefs.current[k] = el;
            }}
            visible={false}
          >
            {/* 2D Bézier Character Plane (castShadow OFF — uses soft oval shadow blob!) */}
            <mesh
              ref={(el) => {
                charPlaneRefs.current[k] = el;
              }}
              material={card.mat}
            >
              <planeGeometry args={[height * 0.6, height]} />
            </mesh>

            {/* Floating Diegetic Glowing Number above head (NOINK layer -> zero square ink box!) */}
            <mesh
              ref={(el) => {
                numPlaneRefs.current[k] = el;
                if (el) el.layers.set(NOINK);
              }}
              position={[0, height * 0.96 + 0.14, 0.02]}
              material={numMats[k]}
            >
              <planeGeometry args={[1.0, 1.0]} />
            </mesh>

            {/* Soft blurred radial contact shadow blob under feet (NOINK layer) */}
            <mesh
              ref={(el) => {
                if (el) el.layers.set(NOINK);
              }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.015, 0]}
              material={mats.shadowMat}
            >
              <planeGeometry args={[1.12, 0.74]} />
            </mesh>
          </group>
        );
      })}

      {/* Klaus / HD-2D Filmic Post-Processing Stack (cInf=0 keeps aerial & close-up 2D characters 100% razor-sharp!) */}
      <PostStack
        focus={dofFocusRef.current}
        cInf={0}
        ink={{ widthNear: 3.2, widthFar: 1.8 }}
        bloomIntensity={0.34}
        grade="day"
        chromaticAberration={0.0012}
        filmGrain={0.015}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep07DieZahlEins: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Shift subtitles to TOP safe-zone during ground-level/macro prop shots
  const isSubTop =
    (t >= S7.s20_crosswalk_green_macro && t < S7.s22_truck_red_burst) ||
    t >= S7.s51_end_question_tail;

  return (
    <AbsoluteFill style={{ background: "#141824" }}>
      <Audio src={staticFile("episodes/ep07-die-zahl-eins/mix.wav")} />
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
        <Ep07Scene t={t} frame={frame} />
      </ThreeCanvas>

      <Ep07HudOverlays t={t} />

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
