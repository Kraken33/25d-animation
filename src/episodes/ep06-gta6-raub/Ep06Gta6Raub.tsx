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
import { createContactShadowTexture } from "../../engine/pbrTextures";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep06-gta6-raub/voice/words.json";
import {
  BEN_CFG,
  BEN_MASKED_CFG,
  CLERK_1_CFG,
  CLERK_2_CFG,
  COP_2_CFG,
  COP_3_CFG,
  COP_LEAD_CFG,
  GUARD_CFG,
  MANAGER_CFG,
} from "./cast";
import {
  B6,
  createEp06Screens,
  S6,
  updateProjectorScreen,
  updateRooftopBillboard,
} from "./screens";
import { Ep06HudOverlays } from "./HudOverlays";

export const EP06_FRAMES = B6.total_frames;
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

/** Deterministic floating neon dust particles */
const DUST_COUNT = 80;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 18,
    y: 0.4 + h(2) * 7.5,
    z: (h(3) - 0.5) * 22,
    sp: 0.25 + h(4) * 0.45,
    ph: h(5) * Math.PI * 2,
  };
});

/** Deterministic animated apartment windows (36 glowing Vice-City pink/cyan windows across facade towers) */
type WinSpec = { x: number; y: number; z: number; rotY: number; phase: number; pink: boolean };
const APARTMENT_WINDOWS: WinSpec[] = (() => {
  const arr: WinSpec[] = [];
  // Left apartment facade (x = -7.6)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      arr.push({
        x: -7.52,
        y: 2.6 + row * 1.65,
        z: -11.5 + col * 3.1,
        rotY: Math.PI / 2,
        phase: (row * 5 + col) * 0.73,
        pink: (row + col) % 2 === 0,
      });
    }
  }
  // Right apartment facade (x = +7.6)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      arr.push({
        x: 7.52,
        y: 2.6 + row * 1.65,
        z: -10.5 + col * 3.4,
        rotY: -Math.PI / 2,
        phase: (row * 4 + col) * 0.91 + 1.2,
        pink: (row + col) % 2 === 1,
      });
    }
  }
  return arr;
})();

/** Helper: stylized 3D German/European Police Cruiser */
const PoliceCruiser: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  policeTex: THREE.CanvasTexture;
  bodyMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
  darkMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  flashOn: boolean;
  t: number;
  withCoffee?: boolean;
  doorOpen?: boolean;
}> = ({
  position,
  rotationY = 0,
  policeTex,
  bodyMat,
  blueMat,
  darkMat,
  glassMat,
  flashOn,
  t,
  withCoffee = false,
  doorOpen = false,
}) => {
  const blueFlash = flashOn && Math.sin(t * 16) > 0;
  const redFlash = flashOn && Math.sin(t * 16) <= 0;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Chassis lower body */}
      <mesh position={[0, 0.56, 0]} material={bodyMat} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.62, 4.15]} />
      </mesh>
      {/* Blue side stripe */}
      <mesh position={[0, 0.62, 0]} material={blueMat}>
        <boxGeometry args={[1.98, 0.24, 4.18]} />
      </mesh>
      {/* Cabin greenhouse */}
      <mesh position={[0, 1.12, -0.15]} material={glassMat} castShadow>
        <boxGeometry args={[1.66, 0.56, 2.05]} />
      </mesh>
      {/* Cabin roof cap */}
      <mesh position={[0, 1.42, -0.15]} material={bodyMat} castShadow>
        <boxGeometry args={[1.70, 0.08, 2.08]} />
      </mesh>
      {/* Side POLIZEI / ПОЛИЦИЯ decals */}
      <mesh position={[0.995, 0.62, 0.1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.75, 0.42]} />
        <meshBasicMaterial map={policeTex} />
      </mesh>
      <mesh position={[-0.995, 0.62, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.75, 0.42]} />
        <meshBasicMaterial map={policeTex} />
      </mesh>
      {/* Swung-open driver door when abandoned! */}
      {doorOpen ? (
        <group position={[-0.96, 0.66, 0.45]} rotation={[0, -1.05, 0]}>
          <mesh position={[0, 0, -0.45]} material={bodyMat} castShadow>
            <boxGeometry args={[0.1, 0.64, 0.92]} />
          </mesh>
        </group>
      ) : null}
      {/* Roof lightbar (ACES calibrated red/blue emissives) */}
      <mesh position={[-0.36, 1.54, -0.15]}>
        <boxGeometry args={[0.56, 0.16, 0.26]} />
        <meshStandardMaterial
          color="#248aff"
          emissive="#299bff"
          emissiveIntensity={blueFlash ? 1.85 : 0.22}
        />
      </mesh>
      <mesh position={[0.36, 1.54, -0.15]}>
        <boxGeometry args={[0.56, 0.16, 0.26]} />
        <meshStandardMaterial
          color="#ff2442"
          emissive="#ff1c38"
          emissiveIntensity={redFlash ? 1.55 : 0.22}
        />
      </mesh>
      {/* Headlights & taillights */}
      <mesh position={[-0.64, 0.6, 2.09]}>
        <boxGeometry args={[0.42, 0.16, 0.05]} />
        <meshStandardMaterial color="#fff8e0" emissive="#fff0c0" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0.64, 0.6, 2.09]}>
        <boxGeometry args={[0.42, 0.16, 0.05]} />
        <meshStandardMaterial color="#fff8e0" emissive="#fff0c0" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[-0.64, 0.6, -2.09]}>
        <boxGeometry args={[0.44, 0.16, 0.05]} />
        <meshStandardMaterial color="#ff2030" emissive="#ff1424" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0.64, 0.6, -2.09]}>
        <boxGeometry args={[0.44, 0.16, 0.05]} />
        <meshStandardMaterial color="#ff2030" emissive="#ff1424" emissiveIntensity={1.4} />
      </mesh>
      {/* 4 Wheels */}
      {[
        [-0.95, 0.34, 1.25],
        [0.95, 0.34, 1.25],
        [-0.95, 0.34, -1.25],
        [0.95, 0.34, -1.25],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} material={darkMat} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.26, 16]} />
        </mesh>
      ))}
      {/* Steaming paper coffee cup left on cruiser roof! */}
      {withCoffee ? (
        <group position={[0.25, 1.47, 0.42]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.10, 0.075, 0.26, 14]} />
            <meshStandardMaterial color="#e8dec8" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.095, 0.088, 0.09, 14]} />
            <meshStandardMaterial color="#7a4c28" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.108, 0.105, 0.04, 14]} />
            <meshStandardMaterial color="#20242c" roughness={0.6} />
          </mesh>
          {/* 3 animated rising steam wisps */}
          {[0, 1, 2].map((si) => {
            const ph = (t * 0.75 + si * 0.33) % 1;
            const sy = 0.34 + ph * 0.58;
            const sx = Math.sin(t * 2.5 + si * 2.1) * 0.055;
            const sc = 0.65 + ph * 0.7;
            return (
              <mesh key={si} position={[sx, sy, 0]} scale={[sc, sc, sc]}>
                <sphereGeometry args={[0.065, 10, 10]} />
                <meshBasicMaterial
                  color="#eef6ff"
                  transparent
                  opacity={(1 - ph) * 0.42}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      ) : null}
    </group>
  );
};

const Ep06Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const bounce1Ref = useRef<THREE.PointLight>(null);
  const bounce2Ref = useRef<THREE.PointLight>(null);
  const shutterRef = useRef<THREE.Group>(null);
  const backDoorRef = useRef<THREE.Group>(null);
  const staffDoorRef = useRef<THREE.Group>(null);
  const thrownPadRef = useRef<THREE.Group>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  // Screens & textures
  const screens = useMemo(() => createEp06Screens(), []);
  const contactShadowTex = useMemo(() => createContactShadowTexture(), []);

  // Shared Klaus painterly world materials
  const mats = useMemo(() => {
    return {
      asphalt: makeWorldMat({ color: "#272d3e", roughness: 0.86, metalness: 0.05 }),
      sidewalk: makeWorldMat({ color: "#3d4459", roughness: 0.9 }),
      buildingDark: makeWorldMat({ color: "#20253a", roughness: 0.88 }),
      buildingPlum: makeWorldMat({ color: "#2b2242", roughness: 0.88 }),
      buildingBrick: makeWorldMat({ color: "#4a2c32", roughness: 0.9 }),
      carWhite: makeWorldMat({ color: "#dbe3f0", roughness: 0.52, metalness: 0.1 }),
      carBlue: makeWorldMat({ color: "#1a4e96", roughness: 0.48, metalness: 0.12 }),
      darkMetal: makeWorldMat({ color: "#191e2b", roughness: 0.65, metalness: 0.25 }),
      steel: makeWorldMat({ color: "#525e75", roughness: 0.55, metalness: 0.35 }),
      glassDark: makeWorldMat({ color: "#1a2842", roughness: 0.28, metalness: 0.2 }),
      tramYellow: makeWorldMat({ color: "#d99d26", roughness: 0.58 }),
      loftWall: makeWorldMat({ color: "#3d2d3b", roughness: 0.9 }),
      loftWood: makeWorldMat({ color: "#5c3e2b", roughness: 0.82 }),
      showroomFloor: makeWorldMat({ color: "#1d2942", roughness: 0.62, metalness: 0.15 }),
      showroomWall: makeWorldMat({ color: "#23304f", roughness: 0.84 }),
      warehouseFloor: makeWorldMat({ color: "#2a303d", roughness: 0.88 }),
      backroomWall: makeWorldMat({ color: "#352645", roughness: 0.84 }),
      backroomFloor: makeWorldMat({ color: "#4d3528", roughness: 0.8 }),
      sofaFabric: makeWorldMat({ color: "#7a2a42", roughness: 0.92 }),
      pizzaBox: makeWorldMat({ color: "#d4b483", roughness: 0.88 }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    };
  }, [contactShadowTex]);

  // Live 2D Bézier Character Card Pool (all Y-axis billboarded PlaneGeometry + Klaus char shader)
  const chars = useMemo(() => {
    const mk = (cfg: typeof BEN_CFG, height = 1.72) => ({
      card: createLiveCharCard(cfg, 0.14),
      height,
    });
    return {
      ben: mk(BEN_CFG, 1.72),
      benMasked: mk(BEN_MASKED_CFG, 1.72),
      copLead: mk(COP_LEAD_CFG, 1.80),
      cop2: mk(COP_2_CFG, 1.76),
      cop3: mk(COP_3_CFG, 1.78),
      manager: mk(MANAGER_CFG, 1.74),
      guard: mk(GUARD_CFG, 1.82),
      clerk1: mk(CLERK_1_CFG, 1.70),
      clerk2: mk(CLERK_2_CFG, 1.68),
    };
  }, []);

  // Attach character groups & card mesh refs for Y-axis billboarding
  const charRefs = useRef<Record<string, THREE.Group | null>>({});
  const charPlaneRefs = useRef<Record<string, THREE.Mesh | null>>({});

  // Dust positions array
  const dustPositions = useMemo(() => new Float32Array(DUST_COUNT * 3), []);

  // Configure fog once
  useEffect(() => {
    scene.fog = new THREE.FogExp2("#140f29", 0.018);
  }, [scene]);

  // Per-frame synchronous update (camera, Klaus mood, character cards, dynamic screens, animated props!)
  useFrame(() => {
    // 1. Update dynamic billboard & projector textures
    updateRooftopBillboard(screens.rooftop, t);
    const projMode =
      t >= S6.s52_projector_store_heist
        ? "store_heist"
        : t >= S6.s50_lobby_join_hud
          ? "joined_4_4"
          : "bank_3_4";
    updateProjectorScreen(screens.projector, projMode, t);

    // 2. Default hide all characters; selectively activate per shot!
    const allKeys = Object.keys(chars) as Array<keyof typeof chars>;
    for (const k of allKeys) {
      const grp = charRefs.current[k];
      if (grp) grp.visible = false;
    }

    let camX = 0, camY = 2.2, camZ = 8;
    let lookX = 0, lookY = 1.5, lookZ = 0;
    let fov = 42;
    let roll = 0;
    let mood: KlausMood = "neon_city";
    let fogCol = "#140f29";
    let fogDens = 0.016;
    let keyPos: [number, number, number] = [8, 14, 10];
    let keyCol = "#ffd6f0";
    let keyInt = 1.45;
    let hemiInt = 0.85;
    let b1: { pos: [number, number, number]; col: string; int: number } = { pos: [-4, 4, -8], col: "#ff4fd8", int: 2.2 };
    let b2: { pos: [number, number, number]; col: string; int: number } = { pos: [4, 3.5, 4], col: "#38e8ff", int: 1.8 };

    const placeChar = (
      key: keyof typeof chars,
      x: number,
      y: number,
      z: number,
      opts: Parameters<LiveCharCard["update"]>[0],
      scale = 1.0
    ) => {
      const entry = chars[key];
      const grp = charRefs.current[key];
      const plane = charPlaneRefs.current[key];
      if (!grp) return;
      grp.visible = true;
      grp.position.set(x, y, z);
      grp.scale.set(scale, scale, scale);
      entry.card.update(opts);
      // Y-axis only billboard toward active camera
      if (plane) {
        const yaw = Math.atan2(camX - x, camZ - z);
        plane.rotation.set(0, yaw, 0);
      }
    };

    // Animated shutters & doors default states
    let shutterY = 0; // 0 = open, -2.2 = closed
    let backDoorRot = 0;
    let staffDoorRot = 0;
    let showThrownPad = false;

    // =========================================================================
    // ACT 1: NEON COUNTDOWN HOOK & VANISHING CITY (0.00 - 28.55s)
    // =========================================================================
    if (t < S6.s02_iso_police_stop) {
      // #01 Rooftop Giant Neon Countdown (00:00:02 -> 00:00:00 -> GTA VI LIVE!) — full 9:16 portrait fit!
      const p = clamp01(t / S6.s02_iso_police_stop);
      const pop = t >= 1.05 ? Math.exp(-(t - 1.05) * 6) * 0.45 : 0;
      camX = lerp(-0.5, 0.0, p);
      camY = lerp(6.8, 7.2, p);
      camZ = lerp(2.2, -0.2, p) - pop;
      lookX = 0;
      lookY = 7.3;
      lookZ = -15.6;
      fov = 46;
      mood = "neon_city";
      fogCol = "#1e0d38";
      fogDens = 0.010;
      keyCol = "#ffb8f5";
      keyInt = 1.65;
      b1 = { pos: [0, 7.8, -12.5], col: "#ff4fd8", int: 3.4 };
      b2 = { pos: [0, 6.2, -11.5], col: "#4ff6ff", int: 2.8 };
    } else if (t < S6.s03_cruiser_abandoned) {
      // #02 High Isometric Intersection (55 deg) — 3 police cars brake & officers sprint away clearly inside frame!
      const p = clamp01((t - S6.s02_iso_police_stop) / (S6.s03_cruiser_abandoned - S6.s02_iso_police_stop));
      camX = lerp(9.2, 7.4, p);
      camY = lerp(10.6, 9.4, p);
      camZ = lerp(10.2, 8.4, p);
      lookX = 0;
      lookY = 0.8;
      lookZ = -1.2;
      fov = 46;
      mood = "neon_city";
      fogDens = 0.012;
      // 3 cops sprinting off in true side profile clearly visible inside 9:16 crop!
      placeChar("copLead", lerp(-1.5, -4.4, p), 0, lerp(0.8, 0.2, p), {
        view: "profile",
        facing: -1,
        walkPhase: (t * 2.8) % 1,
        expr: "eager_grin",
        armPose: "idle",
        liveTime: t,
        liveSeed: 1,
      });
      placeChar("cop2", lerp(1.6, 4.6, p), 0, lerp(-1.6, -2.2, p), {
        view: "profile",
        facing: 1,
        walkPhase: (t * 3.1 + 0.3) % 1,
        expr: "eager_grin",
        armPose: "idle",
        liveTime: t,
        liveSeed: 2,
      });
      placeChar("cop3", lerp(-0.8, 2.8, p), 0, lerp(-4.4, -5.2, p), {
        view: "profile",
        facing: 1,
        walkPhase: (t * 2.9 + 0.6) % 1,
        expr: "happy_relief",
        armPose: "idle",
        liveTime: t,
        liveSeed: 3,
      });
    } else if (t < S6.s04_ben_shock_street) {
      // #03 Low-angle dramatic hero shot on empty crooked police cruiser with flashing lightbar!
      const p = clamp01((t - S6.s03_cruiser_abandoned) / (S6.s04_ben_shock_street - S6.s03_cruiser_abandoned));
      camX = lerp(-3.6, -2.5, p);
      camY = 1.05;
      camZ = lerp(4.8, 3.6, p);
      lookX = -0.3;
      lookY = 1.1;
      lookZ = 0.2;
      fov = 38;
      roll = -0.04;
      mood = "neon_city";
      b1 = { pos: [-0.8, 2.2, 0.5], col: "#299bff", int: Math.sin(t * 16) > 0 ? 3.5 : 0.4 };
      b2 = { pos: [0.6, 2.2, 0.5], col: "#ff2442", int: Math.sin(t * 16) <= 0 ? 3.0 : 0.4 };
    } else if (t < S6.s05_ben_details_cu) {
      // #04 Medium-Close on Ben on the empty neon street ("Zuerst denkst du an eine Katastrophe")
      const p = clamp01((t - S6.s04_ben_shock_street) / (S6.s05_ben_details_cu - S6.s04_ben_shock_street));
      camX = lerp(3.4, 3.8, p);
      camY = 1.48;
      camZ = lerp(6.8, 6.2, p);
      lookX = 4.2;
      lookY = 1.38;
      lookZ = 3.2;
      fov = 36;
      mood = "neon_city";
      placeChar("ben", 4.2, 0, 3.2, {
        view: "front",
        expr: "nervous",
        lookX: lerp(-0.5, 0.5, smoothstep(0.2, 0.8, p)),
        headTilt: lerp(-0.04, 0.05, p),
        armPose: "idle",
        liveTime: t,
        liveSeed: 10,
      });
    } else if (t < S6.s06_spati_shutter) {
      // #05 Tight CU on Ben noticing strange details (head sits cleanly ABOVE bottom subtitles!)
      const p = clamp01((t - S6.s05_ben_details_cu) / (S6.s06_spati_shutter - S6.s05_ben_details_cu));
      camX = 4.2;
      camY = 1.36;
      camZ = lerp(5.15, 4.92, p);
      lookX = 4.2;
      lookY = 1.20;
      lookZ = 3.2;
      fov = 34;
      mood = "neon_city";
      placeChar("ben", 4.2, 0, 3.2, {
        view: "front",
        expr: "suspicious",
        lookX: lerp(0.1, -0.55, smoothstep(0.15, 0.85, p)),
        headTilt: lerp(0.0, -0.06, p),
        armPose: "idle",
        liveTime: t,
        liveSeed: 11,
      });
    } else if (t < S6.s07_spati_cardboard) {
      // #06 Späti / 24/7 storefront — metal shutter slamming straight down!
      const p = clamp01((t - S6.s06_spati_shutter) / (S6.s07_spati_cardboard - S6.s06_spati_shutter));
      shutterY = lerp(0.0, -2.35, smoothstep(0.08, 0.72, p));
      camX = lerp(-1.2, -2.2, p);
      camY = 1.75;
      camZ = lerp(4.8, 4.2, p);
      lookX = -7.3;
      lookY = 1.75;
      lookZ = 2.6;
      fov = 44;
      mood = "neon_city";
      b1 = { pos: [-5.8, 3.2, 2.6], col: "#42f5d4", int: 2.8 };
      // Ben watching from right foreground edge
      placeChar("ben", -4.4, 0, 4.8, {
        view: "back",
        armPose: "idle",
        liveTime: t,
        liveSeed: 12,
      });
    } else if (t < S6.s08_delivery_phone) {
      // #07 Tight Macro on the cardboard "ИЗВИНИТЕ, GTA VI!" — full sign inside 9:16 frame!
      const p = clamp01((t - S6.s07_spati_cardboard) / (S6.s08_delivery_phone - S6.s07_spati_cardboard));
      shutterY = -2.35;
      camX = lerp(-2.9, -3.5, p);
      camY = 1.48;
      camZ = 2.6;
      lookX = -7.1;
      lookY = 1.45;
      lookZ = 2.6;
      fov = 40;
      roll = 0.025;
      mood = "neon_city";
      b1 = { pos: [-5.4, 2.2, 2.6], col: "#ffe3a8", int: 2.4 };
    } else if (t < S6.s10_tram_braking) {
      // #08-#09 Dark-mode Delivery App HUD over moody blurred neon street backdrop (subTop active!)
      const p = clamp01((t - S6.s08_delivery_phone) / (S6.s10_tram_braking - S6.s08_delivery_phone));
      camX = lerp(0.5, -0.5, p);
      camY = 2.6;
      camZ = 8.5;
      lookX = 0;
      lookY = 2.5;
      lookZ = -12;
      fov = 46;
      mood = "neon_city";
      fogDens = 0.024;
    } else if (t < S6.s11_tram_led_macro) {
      // #10 Dutch-tilted track on stopped city tram in the middle of the avenue!
      const p = clamp01((t - S6.s10_tram_braking) / (S6.s11_tram_led_macro - S6.s10_tram_braking));
      camX = lerp(4.8, 3.6, p);
      camY = 1.55;
      camZ = lerp(-2.5, -4.6, p);
      lookX = 1.6;
      lookY = 1.8;
      lookZ = -8.5;
      fov = 42;
      roll = -0.05;
      mood = "neon_city";
      b1 = { pos: [2.2, 3.2, -5.8], col: "#ff9d1c", int: 2.6 };
    } else if (t < S6.s12_aerial_pink_blocks) {
      // #11 Tight Macro on Tram's glowing orange LED sign ("УШЁЛ ИГРАТЬ!" / "BIN ZOCKEN!") — full width fit!
      const p = clamp01((t - S6.s11_tram_led_macro) / (S6.s12_aerial_pink_blocks - S6.s11_tram_led_macro));
      camX = 1.6;
      camY = 2.65;
      camZ = lerp(-0.4, -1.35, p);
      lookX = 1.6;
      lookY = 2.68;
      lookZ = -6.9;
      fov = 42;
      mood = "neon_city";
      b1 = { pos: [1.6, 3.2, -4.6], col: "#ff9d1c", int: 2.8 };
    } else if (t < S6.s13_windows_close_glow) {
      // #12 Sweeping Aerial Pull-Out across apartment block glowing with Vice-City pink/cyan windows!
      const p = clamp01((t - S6.s12_aerial_pink_blocks) / (S6.s13_windows_close_glow - S6.s12_aerial_pink_blocks));
      camX = lerp(3.5, 4.8, p);
      camY = lerp(5.2, 7.6, p);
      camZ = lerp(2.0, 7.5, p);
      lookX = -5.5;
      lookY = 5.4;
      lookZ = -5.5;
      fov = 46;
      mood = "neon_city";
      fogCol = "#220c3b";
      fogDens = 0.012;
      b1 = { pos: [-3.5, 6.0, -5.0], col: "#ff4fd8", int: 3.4 };
      b2 = { pos: [3.5, 5.0, -5.0], col: "#38e8ff", int: 2.6 };
    } else if (t < S6.s14_ben_realize_cu) {
      // #13 Close diagonal pan across pulsing neon windows on right facade
      const p = clamp01((t - S6.s13_windows_close_glow) / (S6.s14_ben_realize_cu - S6.s13_windows_close_glow));
      camX = 1.8;
      camY = lerp(4.2, 6.0, p);
      camZ = lerp(-1.5, -6.5, p);
      lookX = 7.4;
      lookY = 5.0;
      lookZ = lerp(-3.0, -7.5, p);
      fov = 40;
      mood = "neon_city";
      b1 = { pos: [5.5, 5.2, -5.0], col: "#ff4fd8", int: 3.2 };
    } else if (t < S6.s15_loft_wide) {
      // #14 Tight CU Ben's realization (head cleanly ABOVE bottom subtitles!)
      const p = clamp01((t - S6.s14_ben_realize_cu) / (S6.s15_loft_wide - S6.s14_ben_realize_cu));
      camX = 4.2;
      camY = 1.36;
      camZ = lerp(5.15, 4.90, p);
      lookX = 4.2;
      lookY = 1.20;
      lookZ = 3.2;
      fov = 34;
      mood = "neon_city";
      b1 = { pos: [3.2, 2.0, 4.2], col: "#ff4fd8", int: 2.8 };
      b2 = { pos: [5.2, 2.0, 4.0], col: "#38e8ff", int: 2.2 };
      placeChar("ben", 4.2, 0, 3.2, {
        view: "front",
        expr: p < 0.35 ? "awe_gasp" : "amazed_smile",
        mouthOpen: p < 0.35 ? 0.6 : 0.2,
        headTilt: lerp(0.0, 0.05, p),
        armPose: "idle",
        liveTime: t,
        liveSeed: 14,
      });

    // =========================================================================
    // ACT 2: BROKEN CONSOLE, HEIST PLAN & GHOST CITY (28.55 - 50.04s)
    // =========================================================================
    } else if (t < S6.s16_console_smoke_macro) {
      // #15 Ben's Cozy Industrial Loft Bedroom (Zone B: x = 50, z = 0)
      const p = clamp01((t - S6.s15_loft_wide) / (S6.s16_console_smoke_macro - S6.s15_loft_wide));
      camX = lerp(47.2, 47.8, p);
      camY = 2.05;
      camZ = lerp(4.2, 3.6, p);
      lookX = 50.4;
      lookY = 1.2;
      lookZ = -1.2;
      fov = 42;
      mood = "warm_bunker";
      fogCol = "#1c1328";
      fogDens = 0.015;
      keyPos = [54, 8, 5];
      keyCol = "#ffb87a";
      b1 = { pos: [48.2, 2.2, -1.2], col: "#ff9b42", int: 2.6 };
      b2 = { pos: [52.2, 2.5, -2.2], col: "#ff4fd8", int: 2.0 };
      placeChar("ben", 49.4, 0, 0.3, {
        view: "profile",
        facing: 1,
        expr: "sad_plead",
        headTilt: -0.08,
        armPose: "idle",
        liveTime: t,
        liveSeed: 15,
      });
    } else if (t < S6.s17_ben_idea_cu) {
      // #16 Macro on Smoking Broken Console ("ОШИБКА 404 · 0 FPS")
      const p = clamp01((t - S6.s16_console_smoke_macro) / (S6.s17_ben_idea_cu - S6.s16_console_smoke_macro));
      camX = lerp(50.2, 50.55, p);
      camY = 1.42;
      camZ = lerp(0.55, -0.05, p);
      lookX = 51.0;
      lookY = 1.15;
      lookZ = -1.6;
      fov = 34;
      mood = "warm_bunker";
      b1 = { pos: [51.0, 1.5, -1.1], col: "#ff2b4a", int: 2.4 };
    } else if (t < S6.s18_ben_smirk_neon) {
      // #17 Tight CU Ben in loft — lightbulb realization!
      const p = clamp01((t - S6.s17_ben_idea_cu) / (S6.s18_ben_smirk_neon - S6.s17_ben_idea_cu));
      camX = 49.4;
      camY = 1.48;
      camZ = lerp(1.95, 1.62, p);
      lookX = 49.4;
      lookY = 1.40;
      lookZ = 0.3;
      fov = 32;
      mood = "neon_city";
      b1 = { pos: [48.5, 2.1, 1.5], col: "#4ff6ff", int: 2.6 };
      b2 = { pos: [50.4, 1.9, 1.2], col: "#ff4fd8", int: 2.2 };
      placeChar("ben", 49.4, 0, 0.3, {
        view: "front",
        expr: p < 0.4 ? "awe_gasp" : "warm_smirk",
        headTilt: lerp(-0.05, 0.06, p),
        armPose: "idle",
        liveTime: t,
        liveSeed: 17,
      });
    } else if (t < S6.s19_plan_map_hud) {
      // #18 Ultra-tight confident smirk CU before plan map
      const p = clamp01((t - S6.s18_ben_smirk_neon) / (S6.s19_plan_map_hud - S6.s18_ben_smirk_neon));
      camX = 49.4;
      camY = 1.46;
      camZ = lerp(1.62, 1.48, p);
      lookX = 49.4;
      lookY = 1.41;
      lookZ = 0.3;
      fov = 30;
      mood = "neon_city";
      b1 = { pos: [48.6, 2.0, 1.4], col: "#4ff6ff", int: 3.0 };
      placeChar("ben", 49.4, 0, 0.3, {
        view: "front",
        expr: "eager_grin",
        headTilt: 0.05,
        armPose: "hips",
        liveTime: t,
        liveSeed: 18,
      });
    } else if (t < S6.s20_store_horizon_view) {
      // #19 Neon Heist Map HUD backdrop (subTop active!)
      camX = 0;
      camY = 4.2;
      camZ = 9.5;
      lookX = 0;
      lookY = 2.0;
      lookZ = -10;
      fov = 44;
      mood = "neon_city";
    } else if (t < S6.s21_gear_mask_snap) {
      // #20 Low-angle Tech-Arena neon facade glowing down the empty block
      const p = clamp01((t - S6.s20_store_horizon_view) / (S6.s21_gear_mask_snap - S6.s20_store_horizon_view));
      camX = lerp(-56.5, -55.2, p);
      camY = 1.5;
      camZ = lerp(18.5, 15.2, p);
      lookX = -55.0;
      lookY = 3.2;
      lookZ = 7.5;
      fov = 40;
      mood = "neon_city";
      b1 = { pos: [-55.0, 4.2, 9.5], col: "#38e8ff", int: 3.4 };
    } else if (t < S6.s22_gear_crowbar_snap) {
      // #21 Snap-Cut: Ben pulling on black balaclava!
      const p = clamp01((t - S6.s21_gear_mask_snap) / (S6.s22_gear_crowbar_snap - S6.s21_gear_mask_snap));
      camX = 49.4;
      camY = 1.48;
      camZ = lerp(1.75, 1.52, p);
      lookX = 49.4;
      lookY = 1.40;
      lookZ = 0.3;
      fov = 31;
      mood = "neon_city";
      b1 = { pos: [48.6, 2.0, 1.4], col: "#38e8ff", int: 2.8 };
      placeChar("benMasked", 49.4, 0, 0.3, {
        view: "front",
        expr: "suspicious",
        headTilt: -0.04,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 21,
      });
    } else if (t < S6.s23_ghost_street_wide) {
      // #22 Action Snap-Cut: Ben masked striding out with crowbar in side profile!
      const p = clamp01((t - S6.s22_gear_crowbar_snap) / (S6.s23_ghost_street_wide - S6.s22_gear_crowbar_snap));
      const bx = lerp(-2.2, 0.8, p);
      camX = bx + 0.3;
      camY = 1.35;
      camZ = 7.2;
      lookX = bx;
      lookY = 1.15;
      lookZ = 3.8;
      fov = 36;
      mood = "neon_city";
      placeChar("benMasked", bx, 0, 3.8, {
        view: "profile",
        facing: 1,
        walkPhase: (t * 2.2) % 1,
        expr: "suspicious",
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 22,
      });
    } else if (t < S6.s24_ghost_traffic_light) {
      // #23 Wide high-contrast Ghost Avenue — completely deserted!
      const p = clamp01((t - S6.s23_ghost_street_wide) / (S6.s24_ghost_traffic_light - S6.s23_ghost_street_wide));
      const bz = lerp(9.5, 6.2, p);
      camX = 0.2;
      camY = 2.4;
      camZ = bz + 5.2;
      lookX = 0;
      lookY = 1.6;
      lookZ = -10;
      fov = 46;
      mood = "neon_city";
      placeChar("benMasked", -0.6, 0, bz, {
        view: "back",
        walkPhase: (t * 2.0) % 1,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 23,
      });
    } else if (t < S6.s25_cruiser_low_track) {
      // #24 Lonely blinking green traffic light & dark avenue
      const p = clamp01((t - S6.s24_ghost_traffic_light) / (S6.s25_cruiser_low_track - S6.s24_ghost_traffic_light));
      camX = lerp(3.4, 2.8, p);
      camY = 2.6;
      camZ = 5.4;
      lookX = 4.9;
      lookY = 3.8;
      lookZ = 1.2;
      fov = 38;
      mood = "neon_city";
      b1 = { pos: [4.5, 4.0, 1.5], col: "#22ff88", int: 2.4 };
    } else if (t < S6.s26_coffee_steam_macro) {
      // #25 Low-angle Dutch track past abandoned police cruiser (Ben walks past in profile!)
      const p = clamp01((t - S6.s25_cruiser_low_track) / (S6.s26_coffee_steam_macro - S6.s25_cruiser_low_track));
      const bx = lerp(-3.4, -1.6, p);
      camX = lerp(-4.2, -3.2, p);
      camY = 1.05;
      camZ = 4.6;
      lookX = -0.6;
      lookY = 1.15;
      lookZ = 0.6;
      fov = 38;
      roll = -0.04;
      mood = "neon_city";
      b1 = { pos: [-0.8, 2.4, 0.5], col: "#299bff", int: Math.sin(t * 16) > 0 ? 3.2 : 0.4 };
      b2 = { pos: [0.6, 2.4, 0.5], col: "#ff2442", int: Math.sin(t * 16) <= 0 ? 2.8 : 0.4 };
      placeChar("benMasked", bx, 0, 2.3, {
        view: "profile",
        facing: 1,
        walkPhase: (t * 1.9) % 1,
        expr: "suspicious",
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 25,
      });
    } else if (t < S6.s27_alley_ots_approach) {
      // #26 Macro on Steaming Paper Coffee Cup sitting on the flashing police cruiser roof!
      const p = clamp01((t - S6.s26_coffee_steam_macro) / (S6.s27_alley_ots_approach - S6.s26_coffee_steam_macro));
      camX = lerp(-1.2, -0.8, p);
      camY = 1.98;
      camZ = lerp(2.15, 1.75, p);
      lookX = -0.15;
      lookY = 1.66;
      lookZ = 0.55;
      fov = 30;
      mood = "neon_city";
      b1 = { pos: [-0.4, 2.2, 0.4], col: "#299bff", int: Math.sin(t * 16) > 0 ? 3.2 : 0.5 };
      b2 = { pos: [0.4, 2.2, 0.4], col: "#ff2442", int: Math.sin(t * 16) <= 0 ? 2.8 : 0.5 };

    // =========================================================================
    // ACT 3: MID-ANOMALY — STICKY NOTE, EMPTY STORE & GUNFIRE (50.04 - 67.80s)
    // =========================================================================
    } else if (t < S6.s28_crowbar_pry_macro) {
      // #27 Dark Rear Alley OTS — Ben creeps up to Tech-Arena steel backdoor
      const p = clamp01((t - S6.s27_alley_ots_approach) / (S6.s28_crowbar_pry_macro - S6.s27_alley_ots_approach));
      camX = lerp(-62.8, -61.8, p);
      camY = 1.6;
      camZ = 14.2;
      lookX = -59.5;
      lookY = 1.45;
      lookZ = 10.6;
      fov = 40;
      mood = "pipe_dark";
      fogCol = "#0d1322";
      fogDens = 0.022;
      b1 = { pos: [-60.5, 3.2, 11.2], col: "#ffd18a", int: 2.2 };
      placeChar("benMasked", lerp(-61.8, -60.5, p), 0, lerp(12.2, 11.2, p), {
        view: "back",
        walkPhase: (t * 1.8) % 1,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 27,
      });
    } else if (t < S6.s29_ben_brace_siren) {
      // #28 Action Macro: Prying open steel backdoor with crowbar!
      const p = clamp01((t - S6.s28_crowbar_pry_macro) / (S6.s29_ben_brace_siren - S6.s28_crowbar_pry_macro));
      backDoorRot = lerp(0, -0.75, smoothstep(0.45, 0.95, p));
      camX = -61.2;
      camY = 1.38;
      camZ = lerp(12.6, 12.1, p);
      lookX = -59.6;
      lookY = 1.25;
      lookZ = 10.4;
      fov = 34;
      roll = 0.04 * Math.sin(p * 18) * (p < 0.6 ? 1 : 0);
      mood = "pipe_dark";
      b1 = { pos: [-60.2, 2.8, 11.4], col: "#ffd18a", int: 2.4 };
      placeChar("benMasked", -60.5, 0, 11.1, {
        view: "profile",
        facing: 1,
        expr: "angry_scowl",
        armPose: "hold_crowbar",
        armOffsetL: [0, -Math.sin(p * 12) * 18],
        liveTime: t,
        liveSeed: 28,
      });
    } else if (t < S6.s30_silence_cu) {
      // #29 Tight CU Ben squeezing eyes shut waiting for screaming siren!
      const p = clamp01((t - S6.s29_ben_brace_siren) / (S6.s30_silence_cu - S6.s29_ben_brace_siren));
      backDoorRot = -0.85;
      camX = -59.5;
      camY = 1.48;
      camZ = lerp(9.2, 8.95, p);
      lookX = -59.5;
      lookY = 1.40;
      lookZ = 7.6;
      fov = 31;
      mood = "cold_shock";
      placeChar("benMasked", -59.5, 0, 7.6, {
        view: "front",
        expr: "eyes_closed",
        sweat: true,
        headTilt: -0.06,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 29,
      });
    } else if (t < S6.s31_alarm_sticky_hud) {
      // #30 "Тишина." — Ben slowly opens one confused eye!
      const p = clamp01((t - S6.s30_silence_cu) / (S6.s31_alarm_sticky_hud - S6.s30_silence_cu));
      camX = -59.5;
      camY = 1.48;
      camZ = 8.95;
      lookX = -59.5;
      lookY = 1.40;
      lookZ = 7.6;
      fov = 31;
      mood = "cold_shock";
      placeChar("benMasked", -59.5, 0, 7.6, {
        view: "front",
        expr: "suspicious",
        lookX: lerp(0, 0.5, p),
        headTilt: lerp(-0.06, 0.05, p),
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 30,
      });
    } else if (t < S6.s32_ben_puzzled_mask) {
      // #31 Macro Alarm Panel + Yellow Sticky Note HUD (subTop active!)
      camX = -57.5;
      camY = 1.5;
      camZ = 7.8;
      lookX = -59.8;
      lookY = 1.5;
      lookZ = 6.2;
      fov = 38;
      mood = "cold_shock";
    } else if (t < S6.s33_showroom_top60) {
      // #32 Puzzled Ben masked CU reacting to sticky note
      const p = clamp01((t - S6.s32_ben_puzzled_mask) / (S6.s33_showroom_top60 - S6.s32_ben_puzzled_mask));
      camX = -56.4;
      camY = 1.47;
      camZ = lerp(4.6, 4.35, p);
      lookX = -56.4;
      lookY = 1.40;
      lookZ = 3.0;
      fov = 31;
      mood = "cold_shock";
      placeChar("benMasked", -56.4, 0, 3.0, {
        view: "front",
        expr: "nervous",
        headTilt: lerp(0.05, -0.07, p),
        lookX: -0.4,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 32,
      });
    } else if (t < S6.s34_empty_pedestal_tag) {
      // #33 High 60-degree Top-Down Showroom — 4 empty glass pedestals!
      const p = clamp01((t - S6.s33_showroom_top60) / (S6.s34_empty_pedestal_tag - S6.s33_showroom_top60));
      camX = lerp(-55.0, -54.2, p);
      camY = 6.8;
      camZ = lerp(4.2, 2.8, p);
      lookX = -55.0;
      lookY = 0.6;
      lookZ = -0.2;
      fov = 44;
      mood = "cold_shock";
      b1 = { pos: [-55.0, 4.0, 0], col: "#38d9ff", int: 2.6 };
      placeChar("benMasked", lerp(-56.8, -55.8, p), 0, lerp(2.2, 1.1, p), {
        view: "back",
        walkPhase: (t * 1.6) % 1,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 33,
      });
    } else if (t < S6.s35_warehouse_low_push) {
      // #34 Tight Macro on Empty Velvet Pedestal ("599 €" tag, zero console!)
      const p = clamp01((t - S6.s34_empty_pedestal_tag) / (S6.s35_warehouse_low_push - S6.s34_empty_pedestal_tag));
      camX = lerp(-53.2, -53.6, p);
      camY = 1.65;
      camZ = lerp(2.0, 1.35, p);
      lookX = -53.8;
      lookY = 1.02;
      lookZ = -0.6;
      fov = 34;
      mood = "cold_shock";
      b1 = { pos: [-53.8, 2.4, -0.6], col: "#4ff6ff", int: 2.2 };
    } else if (t < S6.s36_corridor_pink_crack) {
      // #35 Low-angle push-in through towering empty warehouse racks!
      const p = clamp01((t - S6.s35_warehouse_low_push) / (S6.s36_corridor_pink_crack - S6.s35_warehouse_low_push));
      camX = -55.0;
      camY = 1.15;
      camZ = lerp(-7.2, -10.8, p);
      lookX = -55.0;
      lookY = 2.0;
      lookZ = -17.0;
      fov = 46;
      mood = "pipe_dark";
      b1 = { pos: [-55.0, 3.8, -12.0], col: "#6eb5ff", int: 2.2 };
      placeChar("benMasked", -55.4, 0, lerp(-9.5, -12.5, p), {
        view: "back",
        walkPhase: (t * 2.8) % 1,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 35,
      });
    } else if (t < S6.s37_ben_gunfire_shock) {
      // #36 Staff Corridor Profile — Neon pink muzzle-flash light pulsing under "ПЕРСОНАЛ" steel door!
      const p = clamp01((t - S6.s36_corridor_pink_crack) / (S6.s37_ben_gunfire_shock - S6.s36_corridor_pink_crack));
      const flash = 1.5 + 2.8 * Math.abs(Math.sin(t * 22));
      camX = lerp(-49.2, -47.6, p);
      camY = 1.45;
      camZ = -11.6;
      lookX = -44.2;
      lookY = 1.5;
      lookZ = -12.0;
      fov = 38;
      mood = "pipe_dark";
      b1 = { pos: [-45.2, 0.35, -12.0], col: "#ff3bd4", int: flash };
      placeChar("benMasked", -47.2, 0, -12.0, {
        view: "profile",
        facing: 1,
        expr: "shock",
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 36,
      });
    } else if (t < S6.s38_door_handle_macro) {
      // #37 Tight Shock CU on Ben as gunfire & sirens roar behind the steel door!
      const p = clamp01((t - S6.s37_ben_gunfire_shock) / (S6.s38_door_handle_macro - S6.s37_ben_gunfire_shock));
      const flash = 1.2 + 2.6 * Math.abs(Math.sin(t * 24));
      camX = -45.6;
      camY = 1.48;
      camZ = -12.0;
      lookX = -47.2;
      lookY = 1.42;
      lookZ = -12.0;
      fov = 31;
      roll = Math.sin(t * 32) * 0.015;
      mood = "neon_city";
      b1 = { pos: [-45.8, 1.6, -12.0], col: "#ff3bd4", int: flash };
      placeChar("benMasked", -47.2, 0, -12.0, {
        view: "front",
        expr: "shock",
        sweat: true,
        headTilt: lerp(0, -0.05, p),
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 37,
      });

    // =========================================================================
    // ACT 4: BACKROOM TWIST & 0.95s SILENCE DROP (67.80 - 86.14s)
    // =========================================================================
    } else if (t < S6.s39_bright_room_ots) {
      // #38 Macro Steel Door Handle pushing open -> blinding cinema light spills out!
      const p = clamp01((t - S6.s38_door_handle_macro) / (S6.s39_bright_room_ots - S6.s38_door_handle_macro));
      staffDoorRot = lerp(0, 1.15, smoothstep(0.25, 0.95, p));
      camX = lerp(-46.8, -45.6, p);
      camY = 1.32;
      camZ = -11.4;
      lookX = -44.2;
      lookY = 1.25;
      lookZ = -12.0;
      fov = 36;
      mood = "projector_room";
      b1 = { pos: [-43.0, 2.0, -12.0], col: "#ff9b54", int: 2.0 + p * 2.5 };
    } else if (t < S6.s40_sofa_wide_cast) {
      // #39 MASSIVE DARK->BRIGHT OTS REVEAL into blazing backroom cinema!
      const p = clamp01((t - S6.s39_bright_room_ots) / (S6.s40_sofa_wide_cast - S6.s39_bright_room_ots));
      staffDoorRot = 1.35;
      camX = lerp(-45.8, -44.6, p);
      camY = 1.65;
      camZ = -11.6;
      lookX = -38.8;
      lookY = 1.45;
      lookZ = -12.0;
      fov = 44;
      mood = "projector_room";
      fogCol = "#261838";
      fogDens = 0.010;
      keyPos = [-37, 6, -9];
      keyCol = "#ffe2b8";
      keyInt = 1.75;
      b1 = { pos: [-40.0, 2.8, -14.2], col: "#ff6be6", int: 3.0 };
      b2 = { pos: [-39.5, 2.5, -9.8], col: "#ffaa5c", int: 2.6 };
      // Ben frozen in doorway foreground
      placeChar("benMasked", -44.2, 0, -12.1, {
        view: "back",
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 39,
      });
      // Cast seated on the L-sofa facing the giant projector wall!
      placeChar("manager", -41.0, 0.12, -9.8, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 401 });
      placeChar("copLead", -39.6, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 402 });
      placeChar("guard", -38.2, 0.12, -9.8, { view: "front", seated: true, expr: "amazed_smile", armPose: "hold_gamepad", liveTime: t, liveSeed: 403 });
      placeChar("cop2", -37.2, 0.12, -11.1, { view: "profile", facing: -1, seated: true, expr: "happy_relief", armPose: "hold_gamepad", liveTime: t, liveSeed: 404 });
      placeChar("cop3", -37.2, 0.12, -12.6, { view: "profile", facing: -1, seated: true, expr: "eager_grin", armPose: "idle", liveTime: t, liveSeed: 405 });
    } else if (t < S6.s41_cops_uniform_mid) {
      // #40 Wide Reverse Sofa Shot — Manager, Clerks, Guard & 3 Uniformed Cops!
      const p = clamp01((t - S6.s40_sofa_wide_cast) / (S6.s41_cops_uniform_mid - S6.s40_sofa_wide_cast));
      camX = lerp(-41.2, -38.6, p);
      camY = 1.62;
      camZ = -13.9;
      lookX = -39.6;
      lookY = 1.25;
      lookZ = -9.6;
      fov = 44;
      mood = "projector_room";
      fogDens = 0.008;
      keyInt = 1.8;
      b1 = { pos: [-40.0, 2.4, -13.5], col: "#ff6be6", int: 2.8 };
      b2 = { pos: [-39.0, 2.6, -10.5], col: "#ffbe7a", int: 2.4 };
      placeChar("clerk1", -42.1, 0.12, -9.8, { view: "front", seated: true, expr: "amazed_smile", armPose: "idle", liveTime: t, liveSeed: 410 });
      placeChar("manager", -40.9, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 411 });
      placeChar("guard", -39.6, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 412 });
      placeChar("copLead", -38.3, 0.12, -9.7, { view: "front", seated: true, expr: "happy_relief", armPose: "hold_gamepad", liveTime: t, liveSeed: 413 });
      placeChar("clerk2", -37.2, 0.12, -9.9, { view: "front", seated: true, expr: "amazed_smile", armPose: "idle", liveTime: t, liveSeed: 414 });
    } else if (t < S6.s42_projector_hero) {
      // #41 Medium on the 3 uniformed German police officers shouting at the screen!
      const p = clamp01((t - S6.s41_cops_uniform_mid) / (S6.s42_projector_hero - S6.s41_cops_uniform_mid));
      camX = lerp(-38.6, -38.1, p);
      camY = 1.48;
      camZ = -12.6;
      lookX = -38.4;
      lookY = 1.32;
      lookZ = -9.7;
      fov = 36;
      mood = "projector_room";
      keyInt = 1.8;
      b1 = { pos: [-38.4, 2.2, -12.5], col: "#5ef2ff", int: 2.4 };
      placeChar("cop2", -39.5, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", mouthOpen: 0.6, armPose: "hold_gamepad", liveTime: t, liveSeed: 421 });
      placeChar("copLead", -38.4, 0.12, -9.7, { view: "front", seated: true, expr: "amazed_smile", mouthOpen: 0.35, armPose: "hold_gamepad", liveTime: t, liveSeed: 422 });
      placeChar("cop3", -37.3, 0.12, -9.7, { view: "front", seated: true, expr: "happy_relief", mouthOpen: 0.5, armPose: "idle", liveTime: t, liveSeed: 423 });
    } else if (t < S6.s43_cop_turn_cu) {
      // #42 Hero Shot on 100" Wall Projector ("МИССИЯ: ОГРАБЛЕНИЕ БАНКА · КОМАНДА 3/4")
      const p = clamp01((t - S6.s42_projector_hero) / (S6.s43_cop_turn_cu - S6.s42_projector_hero));
      camX = -39.6;
      camY = 1.88;
      camZ = lerp(-10.8, -11.4, p);
      lookX = -39.6;
      lookY = 1.95;
      lookZ = -14.8;
      fov = 38;
      mood = "projector_room";
      b1 = { pos: [-39.6, 2.2, -13.5], col: "#ff6be6", int: 2.6 };
    } else if (t < S6.s44_ben_mask_rev_cu) {
      // #43 [0.95s HARD SILENCE DROP!] Tight CU Lead Cop slowly turning head toward Ben!
      const p = clamp01((t - S6.s43_cop_turn_cu) / (S6.s44_ben_mask_rev_cu - S6.s43_cop_turn_cu));
      camX = -38.4;
      camY = 1.52;
      camZ = lerp(-11.45, -11.20, p);
      lookX = -38.4;
      lookY = 1.44;
      lookZ = -9.7;
      fov = 30;
      mood = "projector_room";
      keyInt = 1.6;
      b1 = { pos: [-39.2, 2.0, -11.5], col: "#5ef2ff", int: 2.2 };
      placeChar("copLead", -38.4, 0.12, -9.7, {
        view: "front",
        seated: true,
        expr: "deadpan",
        lookX: lerp(0.55, 0.0, smoothstep(0.15, 0.75, p)),
        headTilt: lerp(0.04, -0.02, p),
        armPose: "hold_gamepad",
        liveTime: t,
        liveSeed: 430,
      });
    } else if (t < S6.s45_crowbar_awkward_cu) {
      // #44 Reverse Tight CU on Ben in black balaclava blinking awkwardly!
      const p = clamp01((t - S6.s44_ben_mask_rev_cu) / (S6.s45_crowbar_awkward_cu - S6.s44_ben_mask_rev_cu));
      camX = -42.5;
      camY = 1.48;
      camZ = -12.0;
      lookX = -44.0;
      lookY = 1.42;
      lookZ = -12.0;
      fov = 31;
      mood = "projector_room";
      placeChar("benMasked", -44.0, 0, -12.0, {
        view: "front",
        expr: "nervous",
        sweat: true,
        blink: p > 0.45 && p < 0.58,
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 440,
      });
    } else if (t < S6.s46_cop_deadpan_line) {
      // #45 Tight Low-Tilt Macro on Ben's red-steel crowbar hanging awkwardly at his side!
      const p = clamp01((t - S6.s45_crowbar_awkward_cu) / (S6.s46_cop_deadpan_line - S6.s45_crowbar_awkward_cu));
      camX = -42.4;
      camY = 0.92;
      camZ = -11.9;
      lookX = -44.0;
      lookY = 0.88;
      lookZ = -12.0;
      fov = 30;
      mood = "projector_room";
      placeChar("benMasked", -44.0, 0, -12.0, {
        view: "front",
        expr: "nervous",
        armPose: "hold_crowbar",
        armOffsetL: [0, lerp(0, 12, p)],
        liveTime: t,
        liveSeed: 450,
      });
    } else if (t < S6.s47_ben_turn_leave) {
      // #46 Tight Deadpan CU Lead Cop: "Брат, приходи завтра. У нас сейчас ограбление банка."
      const p = clamp01((t - S6.s46_cop_deadpan_line) / (S6.s47_ben_turn_leave - S6.s46_cop_deadpan_line));
      camX = -38.4;
      camY = 1.52;
      camZ = lerp(-11.20, -11.08, p);
      lookX = -38.4;
      lookY = 1.44;
      lookZ = -9.7;
      fov = 29;
      mood = "projector_room";
      b1 = { pos: [-39.2, 2.0, -11.5], col: "#5ef2ff", int: 2.2 };
      placeChar("copLead", -38.4, 0.12, -9.7, {
        view: "front",
        seated: true,
        expr: "talking",
        mouthOpen: 0.25 + 0.35 * Math.abs(Math.sin(t * 11)),
        headTilt: lerp(-0.02, 0.03, p),
        armPose: "hold_gamepad",
        liveTime: t,
        liveSeed: 460,
      });

    // =========================================================================
    // ACT 5: CONTROLLER TOSS, CO-OP PAYOFF & VIRAL COMMENT HOOK (86.14 - 107.90s)
    // =========================================================================
    } else if (t < S6.s48_guard_toss_action) {
      // #47 Ben awkwardly turns toward exit door — Guard shouts from behind!
      const p = clamp01((t - S6.s47_ben_turn_leave) / (S6.s48_guard_toss_action - S6.s47_ben_turn_leave));
      staffDoorRot = 1.3;
      camX = -41.5;
      camY = 1.48;
      camZ = -13.2;
      lookX = -43.4;
      lookY = 1.30;
      lookZ = -11.8;
      fov = 38;
      mood = "projector_room";
      placeChar("benMasked", lerp(-43.6, -44.2, p), 0, -12.0, {
        view: "profile",
        facing: -1,
        walkPhase: p < 0.7 ? (t * 1.4) % 1 : 0,
        expr: "nervous",
        armPose: "hold_crowbar",
        liveTime: t,
        liveSeed: 470,
      });
    } else if (t < S6.s49_guard_invite_cu) {
      // #48 Slow-Mo Action Arc: Guard tosses glowing cyan 3D gamepad across the breakroom to Ben!
      const p = clamp01((t - S6.s48_guard_toss_action) / (S6.s49_guard_invite_cu - S6.s48_guard_toss_action));
      showThrownPad = true;
      if (thrownPadRef.current) {
        const px = lerp(-39.6, -43.4, p);
        const py = 1.25 + Math.sin(p * Math.PI) * 0.95;
        const pz = lerp(-10.1, -11.8, p);
        thrownPadRef.current.position.set(px, py, pz);
        thrownPadRef.current.rotation.set(p * 4.5, p * 6.0, 0.3);
      }
      camX = lerp(-40.2, -41.8, p);
      camY = 1.62;
      camZ = -14.2;
      lookX = lerp(-40.5, -42.4, p);
      lookY = 1.55;
      lookZ = -11.0;
      fov = 42;
      mood = "projector_room";
      placeChar("guard", -39.6, 0.12, -9.8, {
        view: "profile",
        facing: -1,
        seated: true,
        expr: "eager_grin",
        armPose: "raise_right",
        liveTime: t,
        liveSeed: 480,
      });
      placeChar("benMasked", -43.8, 0, -12.0, {
        view: "profile",
        facing: 1,
        expr: p > 0.65 ? "amazed_smile" : "awe_gasp",
        armPose: "hold_both",
        liveTime: t,
        liveSeed: 481,
      });
    } else if (t < S6.s50_lobby_join_hud) {
      // #49 Tight Warm CU Guard: "Садись! Наш четвёртый вылетел — ты ведёшь машину для побега!"
      const p = clamp01((t - S6.s49_guard_invite_cu) / (S6.s50_lobby_join_hud - S6.s49_guard_invite_cu));
      camX = -39.6;
      camY = 1.52;
      camZ = lerp(-11.4, -11.15, p);
      lookX = -39.6;
      lookY = 1.44;
      lookZ = -9.7;
      fov = 31;
      mood = "projector_room";
      placeChar("guard", -39.6, 0.12, -9.7, {
        view: "front",
        seated: true,
        expr: "eager_grin",
        mouthOpen: 0.3 + 0.35 * Math.abs(Math.sin(t * 12)),
        headTilt: 0.04,
        armPose: "point",
        liveTime: t,
        liveSeed: 490,
      });
    } else if (t < S6.s51_sofa_coop_joy) {
      // #50 Diegetic Lobby Join HUD ("ИГРОК 4: «ВЗЛОМЩИК» ✓ · 4/4") (subTop active!)
      camX = -39.6;
      camY = 1.9;
      camZ = -11.2;
      lookX = -39.6;
      lookY = 1.9;
      lookZ = -14.8;
      fov = 40;
      mood = "projector_room";
    } else if (t < S6.s52_projector_store_heist) {
      // #51 Joyful Sofa Mid — Masked Ben grinning wildly between two uniformed cops, mashing gamepad!
      const p = clamp01((t - S6.s51_sofa_coop_joy) / (S6.s52_projector_store_heist - S6.s51_sofa_coop_joy));
      camX = lerp(-39.6, -39.2, p);
      camY = 1.48;
      camZ = -12.55;
      lookX = -39.5;
      lookY = 1.32;
      lookZ = -9.7;
      fov = 36;
      mood = "projector_room";
      keyInt = 1.85;
      b1 = { pos: [-39.6, 2.2, -12.6], col: "#ff6be6", int: 2.8 };
      b2 = { pos: [-39.0, 2.0, -11.5], col: "#42f59b", int: 2.0 };
      placeChar("copLead", -40.75, 0.12, -9.7, { view: "front", seated: true, expr: "happy_relief", armPose: "hold_gamepad", headTilt: Math.sin(t * 6) * 0.04, liveTime: t, liveSeed: 511 });
      placeChar("benMasked", -39.55, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", headTilt: Math.sin(t * 7 + 1) * 0.05, liveTime: t, liveSeed: 512 });
      placeChar("cop2", -38.35, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", headTilt: Math.sin(t * 6.5 + 2) * 0.04, liveTime: t, liveSeed: 513 });
    } else if (t < S6.s53_exterior_open_door) {
      // #52 Projector Macro: "МИССИЯ: ОГРАБЛЕНИЕ МАГАЗИНА ★★★★ · КОМАНДА 4/4"
      const p = clamp01((t - S6.s52_projector_store_heist) / (S6.s53_exterior_open_door - S6.s52_projector_store_heist));
      camX = -39.6;
      camY = 1.90;
      camZ = lerp(-11.1, -11.75, p);
      lookX = -39.6;
      lookY = 1.94;
      lookZ = -14.8;
      fov = 34;
      mood = "projector_room";
    } else if (t < S6.s54_manager_clueless_cu) {
      // #53 Crisp Hard Cut Outside — Blue midnight alley wind swinging pried-open steel door next to flashing cruiser!
      const p = clamp01((t - S6.s53_exterior_open_door) / (S6.s54_manager_clueless_cu - S6.s53_exterior_open_door));
      backDoorRot = -1.05 + Math.sin(t * 2.4) * 0.14;
      camX = lerp(-62.2, -63.2, p);
      camY = 1.72;
      camZ = lerp(15.2, 16.0, p);
      lookX = -59.5;
      lookY = 1.45;
      lookZ = 10.6;
      fov = 42;
      mood = "cold_shock";
      fogCol = "#0c1428";
      fogDens = 0.018;
      b1 = { pos: [-61.8, 2.2, 12.8], col: "#299bff", int: Math.sin(t * 14) > 0 ? 3.2 : 0.4 };
      b2 = { pos: [-60.5, 2.2, 12.8], col: "#ff2442", int: Math.sin(t * 14) <= 0 ? 2.6 : 0.4 };
    } else if (t < S6.s55_final_choice_card) {
      // #54 Clueless grinning Manager still gaming hard inside!
      const p = clamp01((t - S6.s54_manager_clueless_cu) / (S6.s55_final_choice_card - S6.s54_manager_clueless_cu));
      camX = -40.9;
      camY = 1.52;
      camZ = lerp(-11.35, -11.1, p);
      lookX = -40.9;
      lookY = 1.42;
      lookZ = -9.7;
      fov = 30;
      mood = "projector_room";
      placeChar("manager", -40.9, 0.12, -9.7, {
        view: "front",
        seated: true,
        expr: "happy_relief",
        mouthOpen: 0.45,
        headTilt: Math.sin(t * 6) * 0.05,
        armPose: "hold_gamepad",
        liveTime: t,
        liveSeed: 540,
      });
    } else {
      // #55 Final Viral Split-Choice Card backdrop — Joyful couch crew + glowing GTA VI room (subTop active, 1.75s hold!)
      const p = clamp01((t - S6.s55_final_choice_card) / (S6.end - S6.s55_final_choice_card));
      camX = lerp(-39.6, -39.6, p);
      camY = 1.85;
      camZ = lerp(-13.6, -14.2, p);
      lookX = -39.6;
      lookY = 1.25;
      lookZ = -9.7;
      fov = 44;
      mood = "projector_room";
      b1 = { pos: [-39.6, 2.4, -12.8], col: "#ff6be6", int: 3.0 };
      b2 = { pos: [-39.6, 2.2, -10.4], col: "#4ff6ff", int: 2.2 };
      placeChar("manager", -41.4, 0.12, -9.7, { view: "front", seated: true, expr: "happy_relief", armPose: "hold_gamepad", liveTime: t, liveSeed: 551 });
      placeChar("copLead", -40.2, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 552 });
      placeChar("benMasked", -39.0, 0.12, -9.7, { view: "front", seated: true, expr: "eager_grin", armPose: "hold_gamepad", liveTime: t, liveSeed: 553 });
      placeChar("guard", -37.8, 0.12, -9.7, { view: "front", seated: true, expr: "amazed_smile", armPose: "hold_gamepad", liveTime: t, liveSeed: 554 });
    }

    // Apply camera & Klaus mood synchronously
    setKlausMood(mood);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.set(fogCol);
      scene.fog.density = fogDens;
    }
    scene.background = new THREE.Color(fogCol);

    const persp = camera as THREE.PerspectiveCamera;
    persp.position.set(camX, camY, camZ);
    persp.lookAt(lookX, lookY, lookZ);
    if (roll !== 0) persp.rotateZ(roll);
    if (persp.fov !== fov) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }

    if (dirLightRef.current) {
      dirLightRef.current.position.set(...keyPos);
      dirLightRef.current.color.set(keyCol);
      dirLightRef.current.intensity = keyInt;
    }
    if (hemiLightRef.current) hemiLightRef.current.intensity = hemiInt;
    if (bounce1Ref.current) {
      bounce1Ref.current.position.set(...b1.pos);
      bounce1Ref.current.color.set(b1.col);
      bounce1Ref.current.intensity = b1.int;
    }
    if (bounce2Ref.current) {
      bounce2Ref.current.position.set(...b2.pos);
      bounce2Ref.current.color.set(b2.col);
      bounce2Ref.current.intensity = b2.int;
    }

    // Apply animated doors/shutter/controller
    if (shutterRef.current) shutterRef.current.position.y = 3.55 + shutterY;
    if (backDoorRef.current) backDoorRef.current.rotation.y = backDoorRot;
    if (staffDoorRef.current) staffDoorRef.current.rotation.y = staffDoorRot;
    if (thrownPadRef.current) thrownPadRef.current.visible = showThrownPad;

    // Deterministic floating dust around active camera zone
    if (dustGeoRef.current) {
      const attr = dustGeoRef.current.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        const s = DUST_SEEDS[i];
        const dx = camX + s.x + Math.sin(t * s.sp + s.ph) * 0.4;
        const dy = ((s.y + t * s.sp * 0.22) % 7.5) + 0.3;
        const dz = camZ - 4 + s.z * 0.5 + Math.cos(t * s.sp * 0.8 + s.ph) * 0.35;
        attr.setXYZ(i, dx, dy, dz);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      {/* Single GPU-safe 2048x2048 shadow caster + Hemisphere + 2 non-shadow fake-GI bounce lights */}
      <directionalLight
        ref={dirLightRef}
        position={[8, 14, 10]}
        intensity={1.45}
        color="#ffd6f0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={48}
      />
      <hemisphereLight ref={hemiLightRef} args={["#6b8cff", "#ff7ac8", 0.85]} />
      <pointLight ref={bounce1Ref} position={[-4, 4, -8]} color="#ff4fd8" intensity={2.2} distance={22} decay={2} />
      <pointLight ref={bounce2Ref} position={[4, 3.5, 4]} color="#38e8ff" intensity={1.8} distance={22} decay={2} />

      {/* Deterministic floating dust */}
      <points>
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[dustPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#ffd6ff"
          size={0.075}
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* =====================================================================
          ZONE A: NEON CITY AVENUE, SPÄTI, TRAM & 3 POLICE CRUISERS (x: -14..14)
         ===================================================================== */}
      <group>
        {/* Mid-slate nocturnal asphalt road + elevated sidewalks */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} material={mats.asphalt} receiveShadow>
          <planeGeometry args={[18, 46]} />
        </mesh>
        <mesh position={[-7.6, 0.12, -2]} material={mats.sidewalk} receiveShadow>
          <boxGeometry args={[4.2, 0.24, 46]} />
        </mesh>
        <mesh position={[7.6, 0.12, -2]} material={mats.sidewalk} receiveShadow>
          <boxGeometry args={[4.2, 0.24, 46]} />
        </mesh>
        {/* Crisp crosswalk & lane dashes */}
        {[-12, -8, -4, 0, 4, 8].map((z) => (
          <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, z]}>
            <planeGeometry args={[0.24, 1.8]} />
            <meshBasicMaterial color="#9eb4d6" />
          </mesh>
        ))}

        {/* Left & Right Apartment Towers */}
        <mesh position={[-11.2, 6.5, -5.5]} material={mats.buildingPlum} castShadow receiveShadow>
          <boxGeometry args={[7.2, 13.0, 22]} />
        </mesh>
        <mesh position={[11.2, 6.5, -5.5]} material={mats.buildingDark} castShadow receiveShadow>
          <boxGeometry args={[7.2, 13.0, 22]} />
        </mesh>

        {/* 36 Animated Vice-City Pink/Cyan Apartment Windows! */}
        {APARTMENT_WINDOWS.map((w, idx) => {
          const neonActive = t >= S6.s12_aerial_pink_blocks || t < 3.0;
          const flick = 0.72 + 0.28 * Math.sin(t * 7.5 + w.phase);
          const col = w.pink ? "#ff4fd8" : "#38e8ff";
          return (
            <mesh key={idx} position={[w.x, w.y, w.z]} rotation={[0, w.rotY, 0]}>
              <planeGeometry args={[1.35, 1.05]} />
              <meshStandardMaterial
                color={neonActive ? col : "#242c44"}
                emissive={neonActive ? col : "#1a243d"}
                emissiveIntensity={neonActive ? 1.25 * flick : 0.25}
              />
            </mesh>
          );
        })}

        {/* Giant Rooftop Neon Countdown Billboard (center horizon z = -15.6) */}
        <group position={[0, 7.3, -15.6]}>
          <mesh position={[0, 0, -0.25]} material={mats.darkMetal}>
            <boxGeometry args={[8.4, 4.4, 0.35]} />
          </mesh>
          <mesh position={[-3.2, -3.5, -0.3]} material={mats.darkMetal}>
            <boxGeometry args={[0.35, 4.2, 0.35]} />
          </mesh>
          <mesh position={[3.2, -3.5, -0.3]} material={mats.darkMetal}>
            <boxGeometry args={[0.35, 4.2, 0.35]} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[8.0, 4.0]} />
            <meshBasicMaterial map={screens.rooftop.tex} />
          </mesh>
        </group>

        {/* 24/7 Späti Storefront on Left Sidewalk (x = -7.5, z = 2.6) */}
        <group position={[-7.5, 0, 2.6]}>
          {/* Storefront recessed glowing interior */}
          <mesh position={[-0.4, 1.6, 0]} material={mats.buildingDark}>
            <boxGeometry args={[1.4, 3.2, 4.8]} />
          </mesh>
          <mesh position={[0.32, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[3.6, 2.5]} />
            <meshStandardMaterial color="#ffe4b5" emissive="#ffd080" emissiveIntensity={0.8} />
          </mesh>
          {/* Glowing Späti header sign */}
          <mesh position={[0.45, 3.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[3.8, 0.92]} />
            <meshBasicMaterial map={screens.spatiSign} />
          </mesh>
          {/* Animated metal rolling shutter + cardboard "ИЗВИНИТЕ, GTA VI!" */}
          <group ref={shutterRef} position={[0.38, 3.55, 0]}>
            <mesh material={mats.steel} castShadow>
              <boxGeometry args={[0.12, 2.5, 3.7]} />
            </mesh>
            <mesh position={[0.08, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[1.45, 0.92]} />
              <meshBasicMaterial map={screens.spatiCardboard} />
            </mesh>
          </group>
        </group>

        {/* Stopped City Tram on right lane (x = 1.6, z = -10.8) */}
        <group position={[1.6, 0, -10.8]}>
          <mesh position={[0, 1.65, 0]} material={mats.tramYellow} castShadow receiveShadow>
            <boxGeometry args={[2.55, 2.9, 7.6]} />
          </mesh>
          {/* Front windshield */}
          <mesh position={[0, 1.9, 3.82]} material={mats.glassDark}>
            <planeGeometry args={[2.2, 1.25]} />
          </mesh>
          {/* Orange dot-matrix LED ("УШЁЛ ИГРАТЬ!" / "BIN ZOCKEN!") */}
          <mesh position={[0, 2.82, 3.83]}>
            <planeGeometry args={[2.25, 0.56]} />
            <meshBasicMaterial map={screens.tramLed} />
          </mesh>
          {/* Headlights */}
          <mesh position={[-0.8, 0.72, 3.82]}>
            <boxGeometry args={[0.36, 0.2, 0.06]} />
            <meshStandardMaterial color="#fff6d0" emissive="#ffe599" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0.8, 0.72, 3.82]}>
            <boxGeometry args={[0.36, 0.2, 0.06]} />
            <meshStandardMaterial color="#fff6d0" emissive="#ffe599" emissiveIntensity={1.5} />
          </mesh>
        </group>

        {/* Lonely Traffic Light on Right Sidewalk (x = 5.1, z = 1.2) */}
        <group position={[5.1, 0, 1.2]}>
          <mesh position={[0, 2.3, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 4.6, 10]} />
          </mesh>
          <mesh position={[0, 3.9, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.42, 1.2, 0.36]} />
          </mesh>
          <mesh position={[0, 3.55, 0.2]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color="#22ff88" emissive="#1eff7a" emissiveIntensity={1.65} />
          </mesh>
        </group>

        {/* 3 German/Russian Police Cruisers abandoned crookedly in the intersection! */}
        <PoliceCruiser
          position={[-0.4, 0, 0.2]}
          rotationY={0.34}
          policeTex={screens.policeDecal}
          bodyMat={mats.carWhite}
          blueMat={mats.carBlue}
          darkMat={mats.darkMetal}
          glassMat={mats.glassDark}
          flashOn={true}
          t={t}
          withCoffee={true}
          doorOpen={true}
        />
        <PoliceCruiser
          position={[2.8, 0, -2.6]}
          rotationY={-0.42}
          policeTex={screens.policeDecal}
          bodyMat={mats.carWhite}
          blueMat={mats.carBlue}
          darkMat={mats.darkMetal}
          glassMat={mats.glassDark}
          flashOn={t < S6.s04_ben_shock_street}
          t={t}
          doorOpen={true}
        />
        <PoliceCruiser
          position={[-2.4, 0, -5.8]}
          rotationY={0.18}
          policeTex={screens.policeDecal}
          bodyMat={mats.carWhite}
          blueMat={mats.carBlue}
          darkMat={mats.darkMetal}
          glassMat={mats.glassDark}
          flashOn={t < S6.s04_ben_shock_street}
          t={t}
        />
      </group>

      {/* =====================================================================
          ZONE B: BEN'S INDUSTRIAL LOFT BEDROOM (x = 50, z = 0)
         ===================================================================== */}
      <group position={[50, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mats.loftWood} receiveShadow>
          <planeGeometry args={[10, 10]} />
        </mesh>
        <mesh position={[0, 2.5, -2.4]} material={mats.loftWall} receiveShadow>
          <boxGeometry args={[10, 5.2, 0.3]} />
        </mesh>
        <mesh position={[3.6, 2.5, 0]} material={mats.loftWall} receiveShadow>
          <boxGeometry args={[0.3, 5.2, 10]} />
        </mesh>
        {/* Glowing neon-pink window on back wall */}
        <mesh position={[-1.4, 2.4, -2.22]}>
          <planeGeometry args={[2.6, 2.1]} />
          <meshStandardMaterial color="#ff59d6" emissive="#ff3bc4" emissiveIntensity={1.15} />
        </mesh>
        {/* Wooden TV Stand + Broken Smoking Old Console! */}
        <mesh position={[1.0, 0.45, -1.65]} material={mats.loftWood} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.9, 0.85]} />
        </mesh>
        {/* Old Console box + red glowing error display */}
        <mesh position={[1.0, 1.04, -1.6]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[0.92, 0.26, 0.56]} />
        </mesh>
        <mesh position={[1.0, 1.56, -1.85]}>
          <planeGeometry args={[1.65, 0.82]} />
          <meshBasicMaterial map={screens.consoleLed} />
        </mesh>
        {/* Animated grey smoke puffs curling from broken console! */}
        {[0, 1, 2, 3].map((si) => {
          const ph = (t * 0.7 + si * 0.25) % 1;
          return (
            <mesh
              key={si}
              position={[1.0 + Math.sin(t * 3 + si * 2) * 0.14, 1.2 + ph * 0.85, -1.5]}
              scale={[0.5 + ph * 0.9, 0.5 + ph * 0.9, 0.5 + ph * 0.9]}
            >
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshBasicMaterial color="#9aa4b8" transparent opacity={(1 - ph) * 0.45} depthWrite={false} />
            </mesh>
          );
        })}
      </group>

      {/* =====================================================================
          ZONE C: TECH-ARENA ALLEY, SHOWROOM, WAREHOUSE & BACKROOM (x: -66..-34)
         ===================================================================== */}
      <group>
        {/* Exterior Storefront & Rear Alley Ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-58, 0, 12]} material={mats.asphalt} receiveShadow>
          <planeGeometry args={[24, 18]} />
        </mesh>
        {/* Exterior TECH-ARENA Neon Facade (z = 7.4) */}
        <mesh position={[-55.0, 3.2, 7.4]} material={mats.buildingDark} castShadow receiveShadow>
          <boxGeometry args={[12, 6.4, 0.5]} />
        </mesh>
        <mesh position={[-55.0, 4.4, 7.7]}>
          <planeGeometry args={[7.4, 1.5]} />
          <meshBasicMaterial map={screens.techArenaSign} />
        </mesh>

        {/* Rear Alley Brick Wall & Animated Pivoting Steel Backdoor (x = -59.5, z = 10.6) */}
        <mesh position={[-59.5, 2.4, 10.2]} material={mats.buildingBrick} castShadow receiveShadow>
          <boxGeometry args={[6.4, 4.8, 0.4]} />
        </mesh>
        <group ref={backDoorRef} position={[-60.2, 0, 10.42]}>
          <mesh position={[0.62, 1.15, 0]} material={mats.steel} castShadow>
            <boxGeometry args={[1.24, 2.3, 0.12]} />
          </mesh>
        </group>
        {/* Alarm Panel + Yellow Sticky Note right inside backdoor */}
        <mesh position={[-59.8, 1.5, 6.2]} material={mats.darkMetal}>
          <boxGeometry args={[0.12, 0.65, 0.52]} />
        </mesh>
        <mesh position={[-59.72, 1.5, 6.2]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.38, 0.38]} />
          <meshBasicMaterial map={screens.alarmSticky} />
        </mesh>
        {/* Flashing Police Cruiser parked outside rear alley for Shot #53 irony! */}
        <PoliceCruiser
          position={[-63.0, 0, 12.2]}
          rotationY={0.52}
          policeTex={screens.policeDecal}
          bodyMat={mats.carWhite}
          blueMat={mats.carBlue}
          darkMat={mats.darkMetal}
          glassMat={mats.glassDark}
          flashOn={true}
          t={t}
        />

        {/* Showroom Floor & 4 Empty Glass Console Pedestals (x = -55, z = 0) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-55, 0, 0]} material={mats.showroomFloor} receiveShadow>
          <planeGeometry args={[14, 14]} />
        </mesh>
        <mesh position={[-61.5, 2.5, 0]} material={mats.showroomWall} receiveShadow>
          <boxGeometry args={[0.4, 5.0, 14]} />
        </mesh>
        {[
          [-56.4, -0.6],
          [-53.8, -0.6],
          [-56.4, -3.2],
          [-53.8, -3.2],
        ].map(([px, pz], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            <mesh position={[0, 0.5, 0]} material={mats.darkMetal} castShadow receiveShadow>
              <boxGeometry args={[1.15, 1.0, 1.15]} />
            </mesh>
            {/* Empty velvet pad with glowing blue rim — zero console! */}
            <mesh position={[0, 1.02, 0]}>
              <boxGeometry args={[0.92, 0.04, 0.92]} />
              <meshStandardMaterial color="#18325e" emissive="#2563eb" emissiveIntensity={0.45} />
            </mesh>
            {/* Hollow transparent glass display hood */}
            <mesh position={[0, 1.38, 0]}>
              <boxGeometry args={[1.05, 0.72, 1.05]} />
              <meshStandardMaterial color="#80d8ff" transparent opacity={0.18} roughness={0.15} />
            </mesh>
          </group>
        ))}

        {/* High-Bay Empty Warehouse Racks (x = -55, z = -12) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-55, 0, -12]} material={mats.warehouseFloor} receiveShadow>
          <planeGeometry args={[14, 14]} />
        </mesh>
        {[-58.2, -51.8].map((rx, ri) => (
          <group key={ri} position={[rx, 0, -12]}>
            {[-4, 0, 4].map((rz) => (
              <mesh key={rz} position={[0, 2.4, rz]} material={mats.steel} castShadow>
                <boxGeometry args={[0.2, 4.8, 0.2]} />
              </mesh>
            ))}
            {[1.2, 2.5, 3.8].map((ry) => (
              <mesh key={ry} position={[0, ry, 0]} material={mats.steel} castShadow>
                <boxGeometry args={[1.2, 0.14, 9.2]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Staff Corridor Wall + Pivoting "ПЕРСОНАЛ" Steel Door + Neon Under-Crack (x = -44.5, z = -12) */}
        <mesh position={[-44.5, 2.4, -15.4]} material={mats.showroomWall}>
          <boxGeometry args={[0.35, 4.8, 4.8]} />
        </mesh>
        <mesh position={[-44.5, 2.4, -8.6]} material={mats.showroomWall}>
          <boxGeometry args={[0.35, 4.8, 4.8]} />
        </mesh>
        <group ref={staffDoorRef} position={[-44.5, 0, -12.75]}>
          <mesh position={[0, 1.25, 0.75]} material={mats.steel} castShadow>
            <boxGeometry args={[0.14, 2.5, 1.5]} />
          </mesh>
          <mesh position={[-0.09, 1.78, 0.75]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.92, 0.28]} />
            <meshBasicMaterial map={screens.personalDoorSign} />
          </mesh>
        </group>
        {/* Glowing neon-pink crack strip spilling under staff door! */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-45.0, 0.02, -12.0]}>
          <planeGeometry args={[1.1, 1.45]} />
          <meshStandardMaterial
            color="#ff4fd8"
            emissive="#ff3bc4"
            emissiveIntensity={1.65}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Bright Cinema Backroom: L-Sofa, Pizza Table & 100" Wall Projector (x = -39.6, z = -12) */}
        <group position={[-39.6, 0, -12.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mats.backroomFloor} receiveShadow>
            <planeGeometry args={[10, 8.5]} />
          </mesh>
          <mesh position={[0, 2.4, -3.1]} material={mats.backroomWall} receiveShadow>
            <boxGeometry args={[10, 4.8, 0.3]} />
          </mesh>
          <mesh position={[0, 2.4, 3.4]} material={mats.backroomWall} receiveShadow>
            <boxGeometry args={[10, 4.8, 0.3]} />
          </mesh>
          <mesh position={[4.2, 2.4, 0]} material={mats.backroomWall} receiveShadow>
            <boxGeometry args={[0.3, 4.8, 8.5]} />
          </mesh>
          {/* Giant 100-inch Wall Projector Screen on North Wall (z = -2.9) */}
          <mesh position={[0, 1.95, -2.92]}>
            <planeGeometry args={[4.4, 2.48]} />
            <meshBasicMaterial map={screens.projector.tex} />
          </mesh>
          {/* Plush L-Shaped Breakroom Sofa (z = +2.3) */}
          <mesh position={[0, 0.42, 2.35]} material={mats.sofaFabric} castShadow receiveShadow>
            <boxGeometry args={[6.2, 0.72, 1.25]} />
          </mesh>
          <mesh position={[0, 0.95, 2.88]} material={mats.sofaFabric} castShadow>
            <boxGeometry args={[6.2, 0.85, 0.28]} />
          </mesh>
          <mesh position={[2.6, 0.42, 0.6]} material={mats.sofaFabric} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.72, 2.6]} />
          </mesh>
          {/* Coffee Table + Stacked Pizza Boxes & Neon Energy Cans */}
          <mesh position={[0, 0.32, 0.4]} material={mats.loftWood} castShadow receiveShadow>
            <boxGeometry args={[2.8, 0.44, 1.1]} />
          </mesh>
          <mesh position={[-0.6, 0.60, 0.4]} rotation={[0, 0.14, 0]} material={mats.pizzaBox} castShadow>
            <boxGeometry args={[0.68, 0.10, 0.68]} />
          </mesh>
          <mesh position={[-0.55, 0.70, 0.38]} rotation={[0, -0.08, 0]} material={mats.pizzaBox} castShadow>
            <boxGeometry args={[0.68, 0.10, 0.68]} />
          </mesh>
          {[0.35, 0.62, 0.88].map((cx, ci) => (
            <mesh key={ci} position={[cx, 0.64, 0.45 + (ci % 2) * 0.16]} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.20, 10]} />
              <meshStandardMaterial
                color={ci === 1 ? "#ff4fd8" : "#38e8ff"}
                emissive={ci === 1 ? "#ff4fd8" : "#38e8ff"}
                emissiveIntensity={0.6}
              />
            </mesh>
          ))}
        </group>

        {/* Animated 3D Flying Cyan Controller tossed from Guard -> Ben in Shot #48! */}
        <group ref={thrownPadRef} visible={false}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.14, 0.24]} />
            <meshStandardMaterial color="#1f2738" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.06, 0.11]}>
            <boxGeometry args={[0.26, 0.05, 0.04]} />
            <meshStandardMaterial color="#4ff6ff" emissive="#4ff6ff" emissiveIntensity={1.9} />
          </mesh>
        </group>
      </group>

      {/* =====================================================================
          2D BÉZIER CHARACTER CARDS + SOFT RADIAL CONTACT SHADOW BLOBS
         ===================================================================== */}
      {(Object.keys(chars) as Array<keyof typeof chars>).map((k) => {
        const { card, height } = chars[k];
        return (
          <group
            key={k}
            ref={(el) => {
              charRefs.current[k] = el;
            }}
            visible={false}
          >
            <mesh
              ref={(el) => {
                charPlaneRefs.current[k] = el;
              }}
              position={[0, height * 0.46, 0]}
              material={card.mat}
            >
              <planeGeometry args={[height * 0.6, height]} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} material={mats.shadowMat}>
              <planeGeometry args={[1.12, 0.74]} />
            </mesh>
          </group>
        );
      })}

      {/* Klaus / HD-2D Filmic Post-Processing Stack */}
      <PostStack
        ink={{ widthNear: 3.4, widthFar: 2.0 }}
        bloomIntensity={0.38}
        grade="day"
        chromaticAberration={0.0014}
        filmGrain={0.016}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep06Gta6Raub: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Shift subtitles to TOP safe-zone during all macro props & diegetic UI cards so key info is 100% clear!
  const isSubTop =
    (t >= S6.s07_spati_cardboard && t < S6.s10_tram_braking) ||
    (t >= S6.s11_tram_led_macro && t < S6.s12_aerial_pink_blocks) ||
    (t >= S6.s16_console_smoke_macro && t < S6.s17_ben_idea_cu) ||
    (t >= S6.s19_plan_map_hud && t < S6.s20_store_horizon_view) ||
    (t >= S6.s26_coffee_steam_macro && t < S6.s27_alley_ots_approach) ||
    (t >= S6.s31_alarm_sticky_hud && t < S6.s32_ben_puzzled_mask) ||
    (t >= S6.s34_empty_pedestal_tag && t < S6.s35_warehouse_low_push) ||
    (t >= S6.s42_projector_hero && t < S6.s43_cop_turn_cu) ||
    (t >= S6.s50_lobby_join_hud && t < S6.s51_sofa_coop_joy) ||
    (t >= S6.s52_projector_store_heist && t < S6.s53_exterior_open_door) ||
    t >= S6.s55_final_choice_card;

  return (
    <AbsoluteFill style={{ background: "#0b0818" }}>
      <Audio src={staticFile("episodes/ep06-gta6-raub/mix.wav")} />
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
        <Ep06Scene t={t} frame={frame} />
      </ThreeCanvas>

      <Ep06HudOverlays t={t} />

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
