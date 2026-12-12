import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import { createLiveCharCard, type LiveCharCard } from "../../engine/liveChar";
import { applyKlausWorldShader, setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import { CAM_CURVES, handheld, jumpCutPunchIn } from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadTurnArc,
  beatLeanIn,
  beatStartle,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep08-long-drei-sekunden/voice/words.json";
import {
  JONAS_CFG,
  JONAS_PALE_CFG,
  JONAS_REAL_CFG,
  MARA_CFG,
  PASSERBY_1_CFG,
  PASSERBY_2_CFG,
  WAITER_CFG,
} from "./cast";
import { BL8, createEp08LongScreens, inSpan, SL8 } from "./screens";
import { Ep08LongHudOverlays } from "./HudOverlays";
import { Act2StreetWorld } from "../ep08-drei-sekunden/Act2StreetWorld";

export const EP08_LONG_FRAMES = BL8.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);
const spanP = (t: number, span: readonly [number, number]) =>
  clamp01((t - span[0]) / Math.max(1e-5, span[1] - span[0]));

function makeWorldMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

const DUST_COUNT = 60;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 6.4,
    y: 0.35 + h(2) * 3.0,
    z: (h(3) - 0.5) * 7.2,
    sp: 0.16 + h(4) * 0.28,
    ph: h(5) * Math.PI * 2,
  };
});

const SHARD_COUNT = 28;
const SHARD_SEEDS = Array.from({ length: SHARD_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 93.7 + k * 211.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const ang = (i / SHARD_COUNT) * Math.PI * 2 + (h(1) - 0.5) * 0.38;
  return {
    ang,
    rad: 0.55 + h(2) * 2.2,
    vy: (h(3) - 0.45) * 1.45,
    vz: (h(4) - 0.35) * 1.9,
    w: 0.12 + h(5) * 0.26,
    h: 0.16 + h(6) * 0.36,
    rx: h(7) * Math.PI * 2,
    ry: h(8) * Math.PI * 2,
    rz: h(9) * Math.PI * 2,
    spin: (h(10) - 0.5) * 5.2,
  };
});

/** Twin bathroom vanity & props (side=+1 Mirror World, side=-1 Real World behind glass) */
const BathroomSideProps: React.FC<{
  side: 1 | -1;
  mats: Record<string, THREE.Material>;
  clockTex: THREE.CanvasTexture;
  mugRef: React.RefObject<THREE.Group | null>;
  faucetPortalRef?: React.RefObject<THREE.Group | null>;
}> = ({ side, mats, clockTex, mugRef, faucetPortalRef }) => {
  const s = side;
  return (
    <group>
      {/* Marble vanity slab & walnut cabinet */}
      <mesh position={[0, 0.90, s * 0.45]} material={mats.marble} castShadow receiveShadow>
        <boxGeometry args={[2.85, 0.08, 0.78]} />
      </mesh>
      <mesh position={[0, 0.982, s * 0.065]} material={mats.marble} receiveShadow>
        <boxGeometry args={[2.85, 0.08, 0.04]} />
      </mesh>
      <mesh position={[0, 0.427, s * 0.44]} material={mats.walnut} castShadow receiveShadow>
        <boxGeometry args={[2.64, 0.854, 0.72]} />
      </mesh>
      {[-0.64, 0.64].map((dx, i) => (
        <group key={i}>
          <mesh position={[dx, 0.64, s * 0.815]} material={mats.brass}>
            <boxGeometry args={[0.26, 0.025, 0.03]} />
          </mesh>
          <mesh position={[dx, 0.34, s * 0.815]} material={mats.brass}>
            <boxGeometry args={[0.26, 0.025, 0.03]} />
          </mesh>
        </group>
      ))}
      {/* Ceramic basin */}
      <mesh position={[-0.14, 0.958, s * 0.46]} material={mats.porcelain} receiveShadow>
        <boxGeometry args={[0.84, 0.034, 0.48]} />
      </mesh>
      <mesh position={[-0.14, 0.977, s * 0.46]} rotation={[-Math.PI / 2, 0, 0]} material={mats.basinInner}>
        <planeGeometry args={[0.72, 0.36]} />
      </mesh>
      {/* Chrome arched faucet (doubles as Chapter 1D silver portal!) */}
      <group position={[-0.14, 0.94, s * 0.16]}>
        <mesh position={[0, 0.12, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[0.026, 0.034, 0.25, 12]} />
        </mesh>
        <mesh position={[0, 0.23, s * 0.095]} rotation={[s * 1.15, 0, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[0.020, 0.024, 0.22, 12]} />
        </mesh>
        <mesh position={[-0.15, 0.05, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.022, 0.026, 0.08, 8]} />
        </mesh>
        <mesh position={[0.15, 0.05, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.022, 0.026, 0.08, 8]} />
        </mesh>
        {/* Glowing silver-cyan chrome portal orb & ring (Chapter 1D rescue!) */}
        {faucetPortalRef && (
          <group ref={faucetPortalRef} visible={false} position={[0, 0.16, s * 0.14]}>
            <mesh
              ref={(el) => {
                if (el) el.layers.set(NOINK);
              }}
            >
              <sphereGeometry args={[0.095, 18, 18]} />
              <meshStandardMaterial
                color="#c8f6ff"
                emissive="#58d8e8"
                emissiveIntensity={1.65}
                transparent
                opacity={0.88}
                roughness={0.12}
              />
            </mesh>
            <mesh
              ref={(el) => {
                if (el) el.layers.set(NOINK);
              }}
              rotation={[0, 0, 0]}
            >
              <torusGeometry args={[0.165, 0.016, 12, 32]} />
              <meshStandardMaterial
                color="#e8fcff"
                emissive="#6ee2ea"
                emissiveIntensity={1.55}
                roughness={0.12}
              />
            </mesh>
          </group>
        )}
      </group>
      {/* Counter accessories */}
      <mesh position={[-0.90, 1.02, s * 0.36]} material={mats.sageCeramic} castShadow>
        <cylinderGeometry args={[0.052, 0.045, 0.15, 12]} />
      </mesh>
      <mesh position={[0.96, 0.96, s * 0.38]} material={mats.towelCream} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.06, 0.28]} />
      </mesh>
      {/* Countertop Ceramic Mug */}
      <group ref={mugRef} position={[0.50, 1.012, s * 0.44]}>
        <mesh castShadow material={mats.terracottaMug}>
          <cylinderGeometry args={[0.058, 0.048, 0.142, 16]} />
        </mesh>
        <mesh position={[0, 0.065, 0]} material={mats.coffeeDark}>
          <cylinderGeometry args={[0.050, 0.050, 0.012, 14]} />
        </mesh>
      </group>
      {/* Back Door & Glowing Digital Wall Clock (z = s * 3.15) */}
      <group position={[0, 0, s * 3.15]}>
        <mesh position={[0.42, 1.18, -s * 0.04]} material={mats.doorCream} castShadow receiveShadow>
          <boxGeometry args={[1.02, 2.34, 0.07]} />
        </mesh>
        <mesh position={[0.80, 1.08, -s * 0.09]} material={mats.brass}>
          <boxGeometry args={[0.12, 0.03, 0.06]} />
        </mesh>
        <group position={[-0.64, 2.02, -s * 0.05]}>
          <mesh material={mats.clockHousing} castShadow>
            <boxGeometry args={[0.84, 0.36, 0.08]} />
          </mesh>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 0, -s * 0.044]}
            rotation={[0, s > 0 ? Math.PI : 0, 0]}
          >
            <planeGeometry args={[0.76, 0.29]} />
            <meshStandardMaterial
              map={clockTex}
              emissiveMap={clockTex}
              emissive="#ff2a38"
              emissiveIntensity={1.45}
              roughness={0.25}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/** Brand-new Chapter 1D Set: Icy Indigo Mirror World Hallway ("Зазеркалье") */
const MirrorWorldSet: React.FC<{
  visible: boolean;
  mats: Record<string, THREE.Material>;
  signTex: THREE.CanvasTexture;
}> = ({ visible, mats, signTex }) => (
  <group visible={visible} position={[0, 0, 0]}>
    {/* Cold reflective indigo floor */}
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mwFloor} receiveShadow>
      <planeGeometry args={[14, 18]} />
    </mesh>
    {/* High vaulted indigo walls */}
    <mesh position={[-3.4, 2.2, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.mwWall} receiveShadow>
      <planeGeometry args={[18, 4.4]} />
    </mesh>
    <mesh position={[3.4, 2.2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.mwWall} receiveShadow>
      <planeGeometry args={[18, 4.4]} />
    </mesh>
    <mesh position={[0, 2.2, -7.2]} material={mats.mwWall} receiveShadow>
      <planeGeometry args={[8.0, 4.4]} />
    </mesh>
    {/* Ceiling */}
    <mesh position={[0, 4.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.mwCeiling}>
      <planeGeometry args={[14, 18]} />
    </mesh>
    {/* Towering silver-framed mirror monolith portals along both sides */}
    {[-4.4, -1.6, 1.2].map((mz, idx) => (
      <group key={idx}>
        {/* Left mirror portal */}
        <group position={[-3.32, 1.55, mz]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={mats.chrome}>
            <boxGeometry args={[1.65, 2.55, 0.08]} />
          </mesh>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 0, 0.05]}
          >
            <planeGeometry args={[1.45, 2.35]} />
            <meshStandardMaterial
              color="#78d4e8"
              emissive="#256d8a"
              emissiveIntensity={0.68}
              roughness={0.08}
              metalness={0.85}
            />
          </mesh>
        </group>
        {/* Right mirror portal */}
        <group position={[3.32, 1.55, mz]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh material={mats.chrome}>
            <boxGeometry args={[1.65, 2.55, 0.08]} />
          </mesh>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 0, 0.05]}
          >
            <planeGeometry args={[1.45, 2.35]} />
            <meshStandardMaterial
              color="#78d4e8"
              emissive="#256d8a"
              emissiveIntensity={0.68}
              roughness={0.08}
              metalness={0.85}
            />
          </mesh>
        </group>
      </group>
    ))}
    {/* Reversed glowing cyan EXIT sign hanging in the distant corridor */}
    <group position={[0, 3.05, -5.8]}>
      <mesh material={mats.clockHousing}>
        <boxGeometry args={[1.68, 0.54, 0.12]} />
      </mesh>
      <mesh
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
        position={[0, 0, 0.068]}
      >
        <planeGeometry args={[1.56, 0.46]} />
        <meshStandardMaterial
          map={signTex}
          emissiveMap={signTex}
          emissive="#6ee2ea"
          emissiveIntensity={1.55}
          roughness={0.2}
        />
      </mesh>
    </group>
    {/* Overhead cold silver tube lights */}
    {[-4.2, -1.2, 1.8].map((lz, i) => (
      <mesh key={i} position={[0, 4.24, lz]}>
        <boxGeometry args={[1.8, 0.06, 0.14]} />
        <meshStandardMaterial color="#d8f8ff" emissive="#8be8ff" emissiveIntensity={1.75} />
      </mesh>
    ))}
  </group>
);

const Ep08LongScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const screens = useMemo(() => createEp08LongScreens(), []);
  const contactTex = useMemo(() => createContactShadowTexture(), []);

  const mats = useMemo(() => {
    return {
      tileWall: makeWorldMat({ map: screens.bathTileMorning, roughness: 0.74, metalness: 0.02 }),
      floor: makeWorldMat({ map: screens.bathFloor, roughness: 0.65, metalness: 0.04 }),
      ceiling: makeWorldMat({ color: "#dde6ee", roughness: 0.92 }),
      marble: makeWorldMat({ map: screens.marbleTex, roughness: 0.42, metalness: 0.04 }),
      walnut: makeWorldMat({ color: "#5e3d28", roughness: 0.72 }),
      porcelain: makeWorldMat({ color: "#f6f8fa", roughness: 0.34 }),
      basinInner: makeWorldMat({ color: "#cedae4", roughness: 0.30 }),
      chrome: makeWorldMat({ color: "#cfd8e2", roughness: 0.20, metalness: 0.78 }),
      brass: makeWorldMat({ color: "#cfa250", roughness: 0.36, metalness: 0.65 }),
      sageCeramic: makeWorldMat({ color: "#769a8f", roughness: 0.50 }),
      towelCream: makeWorldMat({ color: "#efe8dc", roughness: 0.88 }),
      terracottaMug: makeWorldMat({ color: "#d65d3b", roughness: 0.42 }),
      coffeeDark: makeWorldMat({ color: "#26140c", roughness: 0.16 }),
      doorCream: makeWorldMat({ color: "#e3ded4", roughness: 0.76 }),
      clockHousing: makeWorldMat({ color: "#141822", roughness: 0.48 }),
      mirrorFrame: makeWorldMat({ color: "#1d222e", roughness: 0.40, metalness: 0.45 }),
      mirrorGlass: new THREE.MeshStandardMaterial({
        color: "#b8dcf2",
        transparent: true,
        opacity: 0.10,
        roughness: 0.08,
        metalness: 0.15,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      hairlineCrack: new THREE.MeshBasicMaterial({
        map: screens.hairlineCrackTex,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      sconceBulb: new THREE.MeshStandardMaterial({
        color: "#fff4d6",
        emissive: "#ffd591",
        emissiveIntensity: 1.5,
        roughness: 0.25,
      }),
      hammerWood: makeWorldMat({ color: "#8c5730", roughness: 0.68 }),
      hammerSteel: makeWorldMat({ color: "#a4b2c4", roughness: 0.25, metalness: 0.82 }),
      hammerSteelDark: makeWorldMat({ color: "#3d4654", roughness: 0.38, metalness: 0.75 }),
      // Street world materials
      sidewalk: makeWorldMat({ map: screens.sidewalkTex, roughness: 0.82 }),
      curb: makeWorldMat({ color: "#b6b0a4", roughness: 0.78 }),
      asphalt: makeWorldMat({ color: "#525c6b", roughness: 0.86 }),
      crosswalk: makeWorldMat({ map: screens.asphaltCrosswalkTex, roughness: 0.82 }),
      cafeWall: makeWorldMat({ color: "#ead9be", roughness: 0.80 }),
      cafeInterior: makeWorldMat({ color: "#3c2e28", roughness: 0.85 }),
      awningStripe: makeWorldMat({ color: "#b63c34", roughness: 0.78 }),
      brickWarm: makeWorldMat({ color: "#c26c50", roughness: 0.84 }),
      stuccoSage: makeWorldMat({ color: "#a4b8a8", roughness: 0.82 }),
      stuccoOchre: makeWorldMat({ color: "#d6ae6e", roughness: 0.82 }),
      windowBlue: makeWorldMat({ color: "#6889a8", roughness: 0.35 }),
      plantGreen: makeWorldMat({ color: "#4e8452", roughness: 0.82 }),
      treeAccent: makeWorldMat({ color: "#6aa25c", roughness: 0.82 }),
      busTeal: makeWorldMat({ color: "#2d6f82", roughness: 0.45 }),
      truckRed: makeWorldMat({ color: "#c9332b", roughness: 0.42 }),
      coffeeSplash: new THREE.MeshStandardMaterial({
        color: "#4a2414",
        roughness: 0.14,
        transparent: true,
        opacity: 0.90,
      }),
      // Mirror World (Chapter 1D)
      mwWall: makeWorldMat({ map: screens.mirrorWorldTileTex, roughness: 0.56, metalness: 0.12 }),
      mwFloor: makeWorldMat({ map: screens.mirrorWorldFloorTex, roughness: 0.34, metalness: 0.22 }),
      mwCeiling: makeWorldMat({ color: "#121b2c", roughness: 0.88 }),
      shardGlass: new THREE.MeshStandardMaterial({
        color: "#b9e4f8",
        emissive: "#386894",
        emissiveIntensity: 0.52,
        roughness: 0.08,
        metalness: 0.84,
        side: THREE.DoubleSide,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    };
  }, [screens, contactTex]);

  const chars = useMemo(() => {
    return {
      jonasCard: createLiveCharCard(JONAS_CFG, 1.0, true),
      reflCard: createLiveCharCard(JONAS_REAL_CFG, 1.0, true),
      reflPaleCard: createLiveCharCard(JONAS_PALE_CFG, 1.0, true),
      maraCard: createLiveCharCard(MARA_CFG, 1.0, true),
      waiterCard: createLiveCharCard(WAITER_CFG, 1.0, true),
      pass1Card: createLiveCharCard(PASSERBY_1_CFG, 1.0, true),
      pass2Card: createLiveCharCard(PASSERBY_2_CFG, 1.0, true),
    };
  }, []);

  const shardGeos = useMemo(() => {
    const mk = (pts: Array<[number, number]>) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      s.closePath();
      return new THREE.ShapeGeometry(s);
    };
    return [
      mk([[-0.18, -0.22], [0.22, -0.05], [0.02, 0.28]]),
      mk([[-0.22, 0.04], [0.16, -0.24], [0.24, 0.14], [-0.04, 0.24]]),
      mk([[-0.12, -0.28], [0.19, 0.02], [-0.14, 0.22]]),
    ];
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(chars).forEach((c) => c.dispose());
      shardGeos.forEach((g) => g.dispose());
      contactTex.dispose();
    };
  }, [mats, chars, shardGeos, contactTex]);

  // Refs
  const jonasGroupRef = useRef<THREE.Group>(null);
  const jonasBillboardRef = useRef<THREE.Group>(null);
  const jonasHeldMugRef = useRef<THREE.Group>(null);
  const reflGroupRef = useRef<THREE.Group>(null);
  const reflBillboardRef = useRef<THREE.Group>(null);
  const reflPlaneRef = useRef<THREE.Mesh>(null);
  const reflHeldMugRef = useRef<THREE.Group>(null);
  const reflHammerRef = useRef<THREE.Group>(null);
  const maraGroupRef = useRef<THREE.Group>(null);
  const maraPlaneRef = useRef<THREE.Mesh>(null);
  const waiterGroupRef = useRef<THREE.Group>(null);
  const waiterPlaneRef = useRef<THREE.Mesh>(null);
  const pass1GroupRef = useRef<THREE.Group>(null);
  const pass1PlaneRef = useRef<THREE.Mesh>(null);
  const pass2GroupRef = useRef<THREE.Group>(null);
  const pass2PlaneRef = useRef<THREE.Mesh>(null);

  const jonasMugRef = useRef<THREE.Group>(null);
  const reflMugRef = useRef<THREE.Group>(null);
  const faucetPortalRef = useRef<THREE.Group>(null);
  const maraHandRef = useRef<THREE.Group>(null);
  const truckRef = useRef<THREE.Group>(null);
  const busRef = useRef<THREE.Group>(null);
  const coffeeCupRef = useRef<THREE.Group>(null);
  const puddleRef = useRef<THREE.Mesh>(null);
  const splashGroupRef = useRef<THREE.Group>(null);
  const shardsGroupRef = useRef<THREE.Group>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const mirrorLightRef = useRef<THREE.PointLight>(null);
  const crimsonLightRef = useRef<THREE.PointLight>(null);

  // Scene visibility flags
  const isStreet =
    (t >= BL8.ch1_eureka && t < BL8.ch1_night) ||
    inSpan(t, SL8.c1_flash_cafe) ||
    inSpan(t, SL8.c1_flash_stop);
  const isMirrorWorld = t >= BL8.ch1_mirror_land;
  const isBathroom = !isStreet && !isMirrorWorld && !inSpan(t, SL8.co_chapter_card);
  const isNightBath =
    t < BL8.ch1_card_start ||
    (t >= BL8.ch1_night && t < BL8.ch1_mirror_land && !inSpan(t, SL8.c1_flash_morning));

  useFrame(() => {
    const pCam = camera as THREE.PerspectiveCamera;
    const CHAR_H = 1.72;
    const CHAR_Y = CHAR_H * 0.5;

    // 1. Lighting & Klaus Mood
    let bgHex = "#182234";
    let fogDens = 0.018;
    let klausMood: KlausMood = "day_yard";
    let keyCol = "#fff2dc";
    let keyInt = 2.05;
    let hemiSky = "#cde4f8";
    let hemiGnd = "#5c6a7a";
    let hemiInt = 0.85;
    let mirInt = 1.35;
    let mirCol = "#ffe8c2";
    let crimInt = 0.0;

    if (isMirrorWorld) {
      bgHex = "#101e36";
      fogDens = 0.028;
      klausMood = "neon_city";
      keyCol = "#bde6ff";
      keyInt = 1.28;
      hemiSky = "#7ab2e6";
      hemiGnd = "#243a5e";
      hemiInt = 0.96;
      mirCol = "#6ee2ea";
      mirInt = 1.15;
      crimInt = 0.0;
    } else if (isStreet) {
      bgHex = "#bfe0f8";
      fogDens = 0.008;
      klausMood = inSpan(t, SL8.c1_mara_window) ? "rain_storm" : "golden_street";
      keyCol = inSpan(t, SL8.c1_mara_window) ? "#dceeff" : "#ffe6ba";
      keyInt = inSpan(t, SL8.c1_mara_window) ? 1.8 : 2.35;
      hemiSky = "#b4dcf8";
      hemiGnd = "#a68a68";
      hemiInt = 0.95;
      mirInt = 0.0;
    } else if (isNightBath) {
      const isCrimson =
        t < BL8.ch1_card_start ||
        inSpan(t, SL8.c1_whip_spin) ||
        inSpan(t, SL8.c1_clock_silence) ||
        inSpan(t, SL8.c1_clock_reveal) ||
        inSpan(t, SL8.c1_grab_hammer) ||
        inSpan(t, SL8.c1_silent_scream);
      bgHex = isCrimson ? "#100a14" : "#0e1626";
      fogDens = 0.026;
      klausMood = isCrimson ? "cold_shock" : "night_yard";
      keyCol = "#9cc2e8";
      keyInt = 1.15;
      hemiSky = "#4e6d94";
      hemiGnd = "#182236";
      hemiInt = 0.56;
      mirCol = inSpan(t, SL8.c1_faucet_glow) || inSpan(t, SL8.c1_portal_pull) ? "#7ef4ff" : "#a8d8ff";
      mirInt = inSpan(t, SL8.c1_faucet_glow) || inSpan(t, SL8.c1_portal_pull) ? 3.8 : 1.15;
      crimInt = isCrimson ? 2.6 : 0.75;
    }

    setKlausMood(klausMood);
    screens.updateClocks(isNightBath ? "21:04" : "07:08", Math.floor(t * 2) % 2 === 0, isNightBath);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, fogDens);
    if (keyLightRef.current) {
      keyLightRef.current.color.set(keyCol);
      keyLightRef.current.intensity = keyInt;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.set(hemiSky);
      hemiLightRef.current.groundColor.set(hemiGnd);
      hemiLightRef.current.intensity = hemiInt;
    }
    if (mirrorLightRef.current) {
      mirrorLightRef.current.color.set(mirCol);
      mirrorLightRef.current.intensity = mirInt;
    }
    if (crimsonLightRef.current) {
      crimsonLightRef.current.intensity = crimInt;
    }

    mats.tileWall.map = isNightBath ? screens.bathTileNight : screens.bathTileMorning;
    mats.tileWall.needsUpdate = true;
    mats.sconceBulb.emissiveIntensity = isNightBath ? 0.55 : 1.55;

    // 2. Dust Particles
    if (dustGeoRef.current) {
      const pos = dustGeoRef.current.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = DUST_SEEDS[i];
        pos.setXYZ(
          i,
          d.x + Math.sin(t * d.sp + d.ph) * 0.25,
          d.y + Math.cos(t * d.sp * 0.8 + d.ph) * 0.16,
          d.z + Math.sin(t * d.sp * 0.6 + d.ph * 2) * 0.22
        );
      }
      pos.needsUpdate = true;
    }

    // 3. Default Camera & Visibility Setup (16:9 Cinema!)
    let camX = 0.0;
    let camY = 1.48;
    let camZ = 2.65;
    let lookX = 0.0;
    let lookY = 1.40;
    let lookZ = 0.0;
    let fov = 40;
    let rollZ = 0;

    let jonasVis = true;
    let reflVis = false;
    let maraVis = false;
    let waiterVis = false;
    let pass1Vis = false;
    let pass2Vis = false;
    let showShards = false;
    let showPortal = false;
    let showMaraHand = false;

    let jPos: [number, number, number] = [0.10, 0, 1.38];
    let rPos: [number, number, number] = [0.10, 0, -1.38];
    let mPos: [number, number, number] = [0.0, 0, -1.0];

    let jCfg = JONAS_CFG;
    let rCfg = JONAS_REAL_CFG;
    let jExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "neutral";
    let rExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "neutral";
    let mExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "warm_smirk";
    let jPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "idle";
    let rPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "idle";
    let mPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "hips";
    let jView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let rView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let mView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let jPosture: Parameters<LiveCharCard["update"]>[0]["posture"] = "standing";
    let jFacing: 1 | -1 = 1;
    let rFacing: 1 | -1 = 1;
    let jWalk = 0;
    let rWalk = 0;
    let jHoldMug = false;
    let rHoldMug = false;
    let rHoldHammer = false;
    let hammerSwingAng = 0;

    let jMotion = composeCharMotion(idlePersonality(t, "calm", 11));
    let rMotion = composeCharMotion(idlePersonality(t, "calm", 22));
    let mMotion = composeCharMotion(idlePersonality(t, "confident", 33));

    // Reset street props
    if (truckRef.current) truckRef.current.visible = false;
    if (coffeeCupRef.current) coffeeCupRef.current.visible = false;
    if (puddleRef.current) puddleRef.current.visible = false;
    if (splashGroupRef.current) splashGroupRef.current.visible = false;

    // =========================================================================
    // 4. SHOT-BY-SHOT 16:9 CINEMA CHOREOGRAPHY (COLD OPEN + CHAPTER 1)
    // =========================================================================

    // --- COLD OPEN (0.00 .. 18.73s) ---
    if (inSpan(t, SL8.co_hammer_raise)) {
      const p = spanP(t, SL8.co_hammer_raise);
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.05, 0, -1.25];
      rExpr = "angry_panic";
      rPose = "raise_right";
      rHoldHammer = true;
      hammerSwingAng = lerp(0.15, 0.55, CAM_CURVES.land(p));
      jPos = [-0.55, 0, 1.45];
      jView = "back_three_quarter";
      jPose = "plead";
      // Widescreen 16:9 dramatic low push-in across Jonas's shoulder onto hammer!
      camX = lerp(0.32, 0.14, p);
      camY = lerp(1.32, 1.44, p);
      camZ = lerp(2.15, 1.25, p);
      lookX = 0.05;
      lookY = 1.42;
      lookZ = -1.25;
      fov = 38;
      rollZ = -0.04;
    } else if (inSpan(t, SL8.co_face_cu)) {
      const p = spanP(t, SL8.co_face_cu);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.0, 0, -1.25];
      rExpr = "shock";
      rPose = "raise_right";
      rHoldHammer = true;
      rMotion = composeCharMotion(idlePersonality(t, "nervous", 5), beatStartle(t - (SL8.co_face_cu[0] + 0.3)));
      camX = 0.02;
      camY = 1.46;
      camZ = lerp(0.45, 0.18, p);
      lookX = 0.0;
      lookY = 1.46;
      lookZ = -1.25;
      fov = 30;
    } else if (inSpan(t, SL8.co_palms_glass)) {
      const p = spanP(t, SL8.co_palms_glass);
      reflVis = false;
      jPos = [0.0, 0, 0.95];
      jExpr = "angry_panic";
      jPose = "shove_both";
      jMotion = composeCharMotion(idlePersonality(t, "nervous", 9), beatLeanIn(t - (SL8.co_palms_glass[0] + 0.15), 1));
      camX = lerp(-0.18, 0.10, p);
      camY = 1.44;
      camZ = -0.22;
      lookX = 0.0;
      lookY = 1.44;
      lookZ = 0.95;
      fov = 34;
    } else if (inSpan(t, SL8.co_ots_standoff)) {
      const p = spanP(t, SL8.co_ots_standoff);
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      jPos = [-0.25, 0, 1.05];
      jView = "profile";
      jFacing = -1;
      jExpr = "sad_plead";
      jPose = "shove_both";
      rPos = [-0.25, 0, -1.05];
      rView = "profile";
      rFacing = 1;
      rExpr = "angry_panic";
      rPose = "raise_right";
      rHoldHammer = true;
      // Wide 16:9 side-angle mirror split showing BOTH rooms simultaneously!
      camX = lerp(2.15, 1.85, p);
      camY = 1.42;
      camZ = 0.05;
      lookX = -0.25;
      lookY = 1.38;
      lookZ = 0.0;
      fov = 44;
    } else if (inSpan(t, SL8.co_red_clock)) {
      const p = spanP(t, SL8.co_red_clock);
      jonasVis = false;
      camX = -0.64;
      camY = 2.02;
      camZ = lerp(1.95, 2.38, CAM_CURVES.land(p));
      lookX = -0.64;
      lookY = 2.02;
      lookZ = 3.15;
      fov = 30;
    } else if (inSpan(t, SL8.co_rewind_flash)) {
      const p = spanP(t, SL8.co_rewind_flash);
      jPos = [0.0, 0, 1.25];
      jExpr = "shock";
      jPose = "idle";
      camX = 0.0;
      camY = 1.48;
      camZ = lerp(0.15, 0.55, p);
      lookX = 0.0;
      lookY = 1.48;
      lookZ = 1.25;
      fov = lerp(34, 24, p);
    }

    // --- CHAPTER 1A: MORNING BATHROOM & CLUE #3 HAIRLINE CRACK (18.73 .. 37.42s) ---
    else if (inSpan(t, SL8.c1_bath_wide)) {
      const p = spanP(t, SL8.c1_bath_wide);
      reflVis = true;
      jPos = [0.18, 0, 1.32];
      jView = "back_three_quarter";
      rPos = [0.18, 0, -1.32];
      rView = "three_quarter";
      rExpr = "neutral";
      camX = lerp(1.55, 1.25, p);
      camY = 1.56;
      camZ = 2.35;
      lookX = 0.05;
      lookY = 1.42;
      lookZ = -0.20;
      fov = 44;
    } else if (inSpan(t, SL8.c1_crack_clue)) {
      // CLUE #3: Slow push-in onto the pre-existing hairline crack in the lower-left mirror corner!
      const p = spanP(t, SL8.c1_crack_clue);
      reflVis = true;
      jonasVis = false;
      rPos = [0.22, 0, -1.35];
      rExpr = "neutral";
      camX = lerp(-0.55, -0.78, CAM_CURVES.land(p));
      camY = lerp(1.36, 1.24, p);
      camZ = lerp(1.22, 0.72, CAM_CURVES.land(p));
      lookX = -0.88;
      lookY = 1.20;
      lookZ = 0.0;
      fov = 34;
    } else if (inSpan(t, SL8.c1_jonas_freeze)) {
      const p = spanP(t, SL8.c1_jonas_freeze);
      jPos = [0.15, 0, 1.32];
      jExpr = "shock";
      jMotion = composeCharMotion(idlePersonality(t, "nervous", 12), beatDoubleTake(t - (SL8.c1_jonas_freeze[0] + 0.25)));
      camX = 0.08;
      camY = 1.48;
      camZ = lerp(0.28, 0.44, p);
      lookX = 0.02;
      lookY = 1.48;
      lookZ = 1.65;
      fov = 34;
    } else if (inSpan(t, SL8.c1_ots_lag)) {
      const p = spanP(t, SL8.c1_ots_lag);
      reflVis = true;
      jPos = [-0.36, 0, 1.32];
      jView = "back_three_quarter";
      jPose = "idle";
      rPos = [0.18, 0, -1.28];
      rPose = "hold_mug";
      rHoldMug = true;
      rExpr = "warm_smirk";
      camX = lerp(-0.85, -0.68, p);
      camY = 1.54;
      camZ = 2.08;
      lookX = 0.14;
      lookY = 1.42;
      lookZ = -1.25;
      fov = 40;
    } else if (inSpan(t, SL8.c1_mirror_reach)) {
      const p = spanP(t, SL8.c1_mirror_reach);
      jonasVis = false;
      reflVis = true;
      rPos = [0.15, 0, -1.28];
      rPose = "hold_mug";
      rHoldMug = true;
      rExpr = "neutral";
      camX = 0.18;
      camY = 1.46;
      camZ = lerp(0.55, 0.22, p);
      lookX = 0.15;
      lookY = 1.42;
      lookZ = -1.28;
      fov = 32;
    } else if (inSpan(t, SL8.c1_mug_macro)) {
      const p = spanP(t, SL8.c1_mug_macro);
      reflVis = false;
      jonasVis = true;
      jPos = [0.42, 0, 1.15];
      jPose = p > 0.65 ? "hold_mug" : "idle";
      jHoldMug = p > 0.72;
      camX = lerp(0.95, 0.76, p);
      camY = 1.16;
      camZ = 1.18;
      lookX = 0.42;
      lookY = 1.06;
      lookZ = 0.44;
      fov = 36;
    } else if (inSpan(t, SL8.c1_jonas_blink)) {
      const p = spanP(t, SL8.c1_jonas_blink);
      jPos = [0.10, 0, 1.32];
      jExpr = "shock";
      jMotion = composeCharMotion(idlePersonality(t, "nervous", 18), beatDoubleBlink(t - (SL8.c1_jonas_blink[0] + 0.3)));
      camX = 0.08;
      camY = 1.48;
      camZ = lerp(0.28, 0.40, p);
      lookX = 0.10;
      lookY = 1.48;
      lookZ = 1.32;
      fov = 30;
    } else if (inSpan(t, SL8.c1_eerie_smile)) {
      const p = spanP(t, SL8.c1_eerie_smile);
      jonasVis = false;
      reflVis = true;
      rPos = [0.05, 0, -1.28];
      rExpr = "warm_smirk";
      rPose = "idle";
      rMotion = composeCharMotion(idlePersonality(t, "confident", 24), beatLeanIn(t - (SL8.c1_eerie_smile[0] + 0.35), 1));
      camX = 0.05;
      camY = 1.48;
      camZ = lerp(0.42, 0.12, p);
      lookX = 0.05;
      lookY = 1.48;
      lookZ = -1.28;
      fov = 30;
    }

    // --- CHAPTER 1B: GOLDEN STREET SUPERPOWER & CLUE #2 MARA (37.42 .. 65.98s) ---
    else if (inSpan(t, SL8.c1_street_walk)) {
      const p = spanP(t, SL8.c1_street_walk);
      const xW = lerp(-2.2, 0.1, p);
      jPos = [xW, 0.08, 0.88];
      jView = "profile";
      jFacing = 1;
      jWalk = p * 3.8;
      jExpr = "neutral";
      pass1Vis = true;
      if (pass1GroupRef.current) pass1GroupRef.current.position.set(lerp(4.2, 2.2, p), 0.08, 1.55);
      chars.pass1Card.update({ view: "profile", facing: -1, walkPhase: p * 3.5, expr: "neutral", liveTime: t, liveSeed: 51 });
      camX = xW + 0.4;
      camY = 1.42;
      camZ = 4.25;
      lookX = xW + 0.2;
      lookY = 1.36;
      lookZ = -0.6;
      fov = 42;
    } else if (inSpan(t, SL8.c1_eureka_cu)) {
      const p = spanP(t, SL8.c1_eureka_cu);
      jPos = [0.2, 0.08, 0.85];
      jView = "three_quarter";
      jExpr = "amazed_smile";
      jMotion = composeCharMotion(idlePersonality(t, "confident", 31), beatDoubleTake(t - (SL8.c1_eureka_cu[0] + 0.25)));
      camX = 0.35;
      camY = 1.54;
      camZ = lerp(2.25, 1.88, p);
      lookX = 0.20;
      lookY = 1.52;
      lookZ = 0.85;
      fov = 32;
    } else if (inSpan(t, SL8.c1_cafe_refl)) {
      const p = spanP(t, SL8.c1_cafe_refl);
      jonasVis = false;
      reflVis = true;
      const rx = lerp(0.15, -0.52, CAM_CURVES.reveal(p));
      rPos = [rx, 0.08, -2.05];
      rExpr = "shock";
      rPose = "yank_back";
      camX = -0.15;
      camY = 1.46;
      camZ = lerp(0.45, 0.15, p);
      lookX = -0.18;
      lookY = 1.42;
      lookZ = -2.05;
      fov = 36;
    } else if (inSpan(t, SL8.c1_cafe_jump)) {
      const p = spanP(t, SL8.c1_cafe_jump);
      const jx = lerp(0.55, -0.35, CAM_CURVES.land(p));
      jPos = [jx, 0.08, 0.82];
      jView = "profile";
      jFacing = 1;
      jExpr = "shock";
      jPose = "yank_back";
      waiterVis = true;
      if (waiterGroupRef.current) waiterGroupRef.current.position.set(1.55, 0.08, 0.55);
      chars.waiterCard.update({ view: "profile", facing: -1, expr: "shock", armPose: "tumble_back", liveTime: t, liveSeed: 61 });
      camX = 0.45;
      camY = 1.38;
      camZ = 3.55;
      lookX = 0.40;
      lookY = 1.32;
      lookZ = 0.55;
      fov = 42;
    } else if (inSpan(t, SL8.c1_coffee_smash)) {
      const p = spanP(t, SL8.c1_coffee_smash);
      jPos = [-0.55, 0.08, 0.82];
      jView = "profile";
      jFacing = 1;
      jExpr = "amazed_smile";
      waiterVis = true;
      if (waiterGroupRef.current) waiterGroupRef.current.position.set(1.65, 0.08, 0.55);
      chars.waiterCard.update({ view: "profile", facing: -1, expr: "shock", armPose: "tumble_back", liveTime: t, liveSeed: 62 });
      const impactP = 0.58;
      if (coffeeCupRef.current) {
        coffeeCupRef.current.visible = p < impactP + 0.06;
        const fp = clamp01(p / impactP);
        coffeeCupRef.current.position.set(
          lerp(1.42, 0.55, fp),
          lerp(1.22, 0.14, fp * fp),
          lerp(0.58, 0.72, fp)
        );
        coffeeCupRef.current.rotation.set(fp * 4.5, fp * 2.1, fp * 3.8);
      }
      if (puddleRef.current && p >= impactP) {
        puddleRef.current.visible = true;
        const sp = clamp01((p - impactP) / 0.28);
        puddleRef.current.scale.setScalar(0.18 + 1.05 * sp);
      }
      if (splashGroupRef.current && p >= impactP && p < impactP + 0.34) {
        splashGroupRef.current.visible = true;
        const sp = clamp01((p - impactP) / 0.34);
        splashGroupRef.current.position.y = 0.14 + Math.sin(sp * Math.PI) * 0.42;
        splashGroupRef.current.scale.setScalar(0.6 + sp * 0.8);
      }
      camX = 0.48;
      camY = 0.68;
      camZ = 2.65;
      lookX = 0.50;
      lookY = 0.58;
      lookZ = 0.72;
      fov = 40;
      rollZ = 0.06;
    } else if (inSpan(t, SL8.c1_cross_bus)) {
      const p = spanP(t, SL8.c1_cross_bus);
      jPos = [5.45, 0.08, 1.95];
      jView = "back_three_quarter";
      reflVis = true;
      rPos = [lerp(5.85, 5.15, CAM_CURVES.land(p)), 0.72, 6.22];
      rExpr = "angry_panic";
      rPose = "yank_back";
      // Mara already subtly standing inside the bus glass to the right!
      maraVis = true;
      mPos = [6.95, 0.44, 6.26];
      mView = "front";
      mExpr = "suspicious";
      mPose = "raise_right";
      mMotion = composeCharMotion(idlePersonality(t, "frozen", 77));
      camX = lerp(4.85, 5.45, p);
      camY = 1.66;
      camZ = lerp(0.55, 1.55, p);
      lookX = 5.85;
      lookY = 1.62;
      lookZ = 6.22;
      fov = 42;
    } else if (inSpan(t, SL8.c1_mara_window)) {
      // CLUE #2: Slow eerie 16:9 zoom onto FROZEN MARA inside the dark bus window reflection!
      const p = spanP(t, SL8.c1_mara_window);
      jonasVis = false;
      reflVis = true;
      rPos = [4.95, 0.44, 6.22];
      rExpr = "shock";
      rPose = "yank_back";
      // Mara's "real-world owner" passerby walks away left while Mara stays FROZEN in the glass!
      pass1Vis = true;
      if (pass1GroupRef.current) pass1GroupRef.current.position.set(lerp(6.8, 3.8, p), 0.08, 2.0);
      chars.pass1Card.update({ view: "profile", facing: -1, walkPhase: p * 4.2, expr: "neutral", liveTime: t, liveSeed: 81 });
      maraVis = true;
      mPos = [6.92, 0.44, 6.22];
      mView = "front";
      mExpr = "suspicious";
      mPose = "raise_right";
      mMotion = composeCharMotion(idlePersonality(t, "frozen", 77));
      camX = lerp(6.35, 6.92, CAM_CURVES.land(p));
      camY = 1.72;
      camZ = lerp(3.35, 4.18, CAM_CURVES.land(p));
      lookX = 6.92;
      lookY = 1.72;
      lookZ = 6.22;
      fov = lerp(38, 30, CAM_CURVES.land(p));
    } else if (inSpan(t, SL8.c1_truck_roar)) {
      const p = spanP(t, SL8.c1_truck_roar);
      jPos = [5.55, 0.08, lerp(2.15, 1.25, CAM_CURVES.land(clamp01(p * 2.5)))];
      jView = "profile";
      jFacing = 1;
      jExpr = "shock";
      jPose = "yank_back";
      if (truckRef.current) {
        truckRef.current.visible = true;
        truckRef.current.position.set(lerp(18.5, -5.5, p), 0.0, 3.65);
      }
      camX = 4.15;
      camY = 1.48;
      camZ = 1.35;
      lookX = 6.2;
      lookY = 1.42;
      lookZ = 3.55;
      fov = 46;
      rollZ = -0.04;
    } else if (inSpan(t, SL8.c1_euphoria_cu)) {
      const p = spanP(t, SL8.c1_euphoria_cu);
      jPos = [5.55, 0.08, 1.25];
      jView = "three_quarter";
      jExpr = "happy_relief";
      jPose = "hips";
      jMotion = composeCharMotion(idlePersonality(t, "confident", 41));
      camX = 5.65;
      camY = 1.54;
      camZ = lerp(2.55, 2.22, p);
      lookX = 5.55;
      lookY = 1.52;
      lookZ = 1.25;
      fov = 30;
    }

    // --- CHAPTER 1C: NIGHT RULE-BREAK, 1.18s SILENCE & TWIST #1 (65.98 .. 108.81s) ---
    else if (inSpan(t, SL8.c1_night_wide)) {
      const p = spanP(t, SL8.c1_night_wide);
      reflVis = true;
      jPos = [0.16, 0, 1.32];
      jView = "back_three_quarter";
      rPos = [0.16, 0, -1.32];
      rExpr = "neutral";
      camX = lerp(1.52, 1.18, p);
      camY = 1.54;
      camZ = 2.35;
      lookX = 0.05;
      lookY = 1.44;
      lookZ = -0.25;
      fov = 44;
    } else if (inSpan(t, SL8.c1_refl_raise)) {
      const p = spanP(t, SL8.c1_refl_raise);
      jonasVis = false;
      reflVis = true;
      rPos = [0.08, 0, -1.28];
      rPose = "raise_right";
      rExpr = "neutral";
      camX = 0.12;
      camY = 1.48;
      camZ = lerp(0.55, 0.25, p);
      lookX = 0.08;
      lookY = 1.46;
      lookZ = -1.28;
      fov = 34;
    } else if (inSpan(t, SL8.c1_clench_ots)) {
      const p = spanP(t, SL8.c1_clench_ots);
      reflVis = true;
      jPos = [-0.34, 0, 1.25];
      jView = "back_three_quarter";
      jPose = "idle";
      rPos = [0.22, 0, -1.25];
      rPose = "raise_right";
      rExpr = "neutral";
      camX = lerp(-0.88, -0.72, p);
      camY = 1.50;
      camZ = 2.15;
      lookX = 0.14;
      lookY = 1.42;
      lookZ = -1.25;
      fov = 42;
    } else if (inSpan(t, SL8.c1_count_321)) {
      const dt = t - SL8.c1_count_321[0];
      const dur = SL8.c1_count_321[1] - SL8.c1_count_321[0];
      const jc = jumpCutPunchIn(dt, [dur * 0.34, dur * 0.68], [1.0, 1.14, 1.30]);
      jPos = [0.0, 0, 1.25];
      jExpr = "angry_scowl";
      jPose = "idle";
      camX = 0.0;
      camY = 1.48;
      camZ = 0.12;
      lookX = 0.0;
      lookY = 1.48;
      lookZ = 1.25;
      fov = 34 / jc.zoom;
    } else if (inSpan(t, SL8.c1_zero_broken)) {
      const p = spanP(t, SL8.c1_zero_broken);
      jPos = [0.0, 0, 1.25];
      jExpr = "warm_smirk";
      jPose = "idle";
      camX = 0.05;
      camY = 1.46;
      camZ = lerp(0.18, 0.34, p);
      lookX = 0.0;
      lookY = 1.46;
      lookZ = 1.25;
      fov = 30;
    } else if (inSpan(t, SL8.c1_refl_pale)) {
      const p = spanP(t, SL8.c1_refl_pale);
      jonasVis = false;
      reflVis = true;
      rCfg = p > 0.35 ? JONAS_PALE_CFG : JONAS_REAL_CFG;
      rPos = [0.0, 0, lerp(-1.25, -1.68, CAM_CURVES.land(p))];
      rExpr = "shock";
      rPose = "yank_back";
      rMotion = composeCharMotion(idlePersonality(t, "nervous", 45), beatStartle(t - (SL8.c1_refl_pale[0] + 0.15)));
      camX = 0.04;
      camY = 1.48;
      camZ = 0.32;
      lookX = 0.0;
      lookY = 1.48;
      lookZ = -1.55;
      fov = 32;
    } else if (inSpan(t, SL8.c1_primal_stare)) {
      const p = spanP(t, SL8.c1_primal_stare);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.0, 0, -1.55];
      rExpr = "angry_panic";
      rPose = "yank_back";
      camX = 0.02;
      camY = 1.50;
      camZ = lerp(0.18, -0.22, p);
      lookX = 0.0;
      lookY = 1.50;
      lookZ = -1.55;
      fov = 28;
      rollZ = -0.07;
    } else if (inSpan(t, SL8.c1_grab_hammer)) {
      const p = spanP(t, SL8.c1_grab_hammer);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.05, 0, -1.42];
      rExpr = "angry_panic";
      rPose = "raise_right";
      rHoldHammer = true;
      hammerSwingAng = lerp(0.05, 0.35, p);
      camX = 0.25;
      camY = 1.40;
      camZ = 0.38;
      lookX = 0.05;
      lookY = 1.44;
      lookZ = -1.42;
      fov = 34;
    } else if (inSpan(t, SL8.c1_silent_scream)) {
      const p = spanP(t, SL8.c1_silent_scream);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.0, 0, -1.32];
      rExpr = "furious_shout";
      rPose = "raise_right";
      rHoldHammer = true;
      hammerSwingAng = 0.42 + Math.sin(t * 28) * 0.04;
      camX = 0.0;
      camY = 1.50;
      camZ = lerp(0.15, -0.08, p);
      lookX = 0.0;
      lookY = 1.50;
      lookZ = -1.32;
      fov = 28;
    } else if (inSpan(t, SL8.c1_whip_spin)) {
      const p = spanP(t, SL8.c1_whip_spin);
      jPos = [0.18, 0, 1.35];
      jExpr = "shock";
      jMotion = composeCharMotion(idlePersonality(t, "nervous", 52), beatHeadTurnArc(t - (SL8.c1_whip_spin[0] + 0.1), 1));
      const ang = lerp(0, Math.PI, CAM_CURVES.whip(p));
      camX = 0.10;
      camY = 1.62;
      camZ = 1.45;
      lookX = 0.10 - Math.sin(ang) * 0.85;
      lookY = lerp(1.52, 2.02, p);
      lookZ = 1.45 - Math.cos(ang) * 1.85;
      fov = 40;
    } else if (inSpan(t, SL8.c1_clock_silence) || inSpan(t, SL8.c1_clock_reveal)) {
      const p = inSpan(t, SL8.c1_clock_silence)
        ? spanP(t, SL8.c1_clock_silence)
        : 1;
      jonasVis = false;
      camX = -0.64;
      camY = 2.02;
      camZ = lerp(1.92, 2.38, p);
      lookX = -0.64;
      lookY = 2.02;
      lookZ = 3.15;
      fov = 28;
    } else if (inSpan(t, SL8.c1_flash_sweater)) {
      jPos = [0.0, 0, 1.25];
      jExpr = "shock";
      camX = 0.0;
      camY = 1.06;
      camZ = 0.22;
      lookX = 0.0;
      lookY = 1.06;
      lookZ = 1.25;
      fov = 26;
    } else if (inSpan(t, SL8.c1_flash_cafe)) {
      jonasVis = false;
      camX = -0.25;
      camY = 2.88;
      camZ = 2.05;
      lookX = -0.25;
      lookY = 2.88;
      lookZ = -1.45;
      fov = 34;
    } else if (inSpan(t, SL8.c1_flash_stop)) {
      jonasVis = false;
      camX = 3.25;
      camY = 2.18;
      camZ = 4.25;
      lookX = 3.25;
      lookY = 2.18;
      lookZ = 1.85;
      fov = 32;
    } else if (inSpan(t, SL8.c1_flash_morning)) {
      jonasVis = false;
      camX = -0.64;
      camY = 2.02;
      camZ = 2.28;
      lookX = -0.64;
      lookY = 2.02;
      lookZ = 3.15;
      fov = 28;
    } else if (inSpan(t, SL8.c1_mirror_2104)) {
      const p = spanP(t, SL8.c1_mirror_2104);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.35, 0, -1.42];
      rExpr = "angry_panic";
      rPose = "raise_right";
      rHoldHammer = true;
      camX = lerp(-0.10, -0.35, p);
      camY = 1.64;
      camZ = lerp(0.95, 0.25, p);
      lookX = -0.22;
      lookY = 1.72;
      lookZ = -2.85;
      fov = 38;
    } else if (inSpan(t, SL8.c1_split_truth)) {
      const p = spanP(t, SL8.c1_split_truth);
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      jPos = [-0.22, 0, 1.15];
      jView = "profile";
      jFacing = -1;
      jExpr = "shock";
      rPos = [-0.22, 0, -1.15];
      rView = "profile";
      rFacing = 1;
      rExpr = "angry_panic";
      rPose = "raise_right";
      rHoldHammer = true;
      camX = lerp(2.35, 2.05, p);
      camY = 1.44;
      camZ = 0.0;
      lookX = -0.22;
      lookY = 1.38;
      lookZ = 0.0;
      fov = 44;
    }

    // --- CHAPTER 1D: SHATTER, FAUCET RESCUE & MIRROR WORLD LANDING (108.81 .. 134.38s) ---
    else if (inSpan(t, SL8.c1_hammer_crash)) {
      const p = spanP(t, SL8.c1_hammer_crash);
      jonasVis = false;
      reflVis = true;
      rCfg = JONAS_PALE_CFG;
      rPos = [0.0, 0, -1.05];
      rExpr = "furious_shout";
      rPose = "raise_right";
      rHoldHammer = true;
      hammerSwingAng = lerp(-0.35, 1.65, CAM_CURVES.rushIn(clamp01(p / 0.44)));
      showShards = p > 0.42;
      camX = 0.0;
      camY = 1.46;
      camZ = lerp(0.45, 0.12, p);
      lookX = 0.0;
      lookY = 1.44;
      lookZ = -1.05;
      fov = lerp(38, 28, p);
    } else if (inSpan(t, SL8.c1_void_fall)) {
      const p = spanP(t, SL8.c1_void_fall);
      showShards = true;
      jPos = [0.0, lerp(0, -0.35, p), 1.35];
      jExpr = "angry_panic";
      jPose = "tumble_back";
      camX = lerp(0.65, -0.45, p);
      camY = lerp(1.55, 1.95, p);
      camZ = 2.45;
      lookX = 0.0;
      lookY = 1.15;
      lookZ = 1.15;
      fov = 46;
      rollZ = lerp(0.05, -0.10, p);
    } else if (inSpan(t, SL8.c1_faucet_glow)) {
      // Clean left-side 16:9 two-shot: chrome faucet portal (left) -> Mara's reaching plum arm (center) -> shocked Jonas (right)!
      const p = spanP(t, SL8.c1_faucet_glow);
      showPortal = true;
      showMaraHand = p > 0.22;
      showShards = true;
      jPos = [0.64, -0.06, 0.86];
      jView = "profile";
      jFacing = -1;
      jExpr = "shock";
      jPose = "grabbed";
      camX = lerp(-1.22, -0.98, CAM_CURVES.land(p));
      camY = 1.34;
      camZ = lerp(1.62, 1.44, CAM_CURVES.land(p));
      lookX = 0.16;
      lookY = 1.18;
      lookZ = 0.56;
      fov = 40;
    } else if (inSpan(t, SL8.c1_portal_pull)) {
      // Camera & Jonas violently pulled straight into the glowing chrome faucet portal!
      const p = spanP(t, SL8.c1_portal_pull);
      showPortal = true;
      showMaraHand = true;
      jPos = [lerp(0.62, -0.14, p), lerp(-0.06, 0.22, p), lerp(0.86, 0.24, p)];
      jExpr = "shock";
      jPose = "grabbed";
      camX = lerp(-0.98, -0.10, CAM_CURVES.rushIn(p));
      camY = lerp(1.34, 1.12, p);
      camZ = lerp(1.44, 0.36, CAM_CURVES.rushIn(p));
      lookX = -0.14;
      lookY = 1.10;
      lookZ = 0.18;
      fov = lerp(40, 62, CAM_CURVES.rushIn(p));
      rollZ = p * 0.22;
    } else if (inSpan(t, SL8.c1_mirror_land)) {
      // Clean 16:9 widescreen separation: Mara (left-midground) & kneeling Jonas (right-foreground), zero overlap!
      const p = spanP(t, SL8.c1_mirror_land);
      jPos = [0.68, 0.0, 0.72];
      jPosture = "kneeling";
      jView = "three_quarter";
      jExpr = "shock";
      jPose = "idle";
      maraVis = true;
      mPos = [-0.95, 0.0, -0.75];
      mView = "three_quarter";
      mExpr = "warm_smirk";
      mPose = "hips";
      camX = lerp(0.28, 0.05, p);
      camY = lerp(0.76, 0.98, p);
      camZ = 2.75;
      lookX = -0.10;
      lookY = 1.04;
      lookZ = -0.25;
      fov = 44;
    } else if (inSpan(t, SL8.c1_mara_reveal)) {
      // Low dramatic upward angle: Mara standing over Jonas with glowing corridor behind her!
      const p = spanP(t, SL8.c1_mara_reveal);
      jonasVis = false;
      maraVis = true;
      mPos = [0.0, 0.0, -0.95];
      mView = "three_quarter";
      mExpr = "warm_smirk";
      mPose = "hips";
      mMotion = composeCharMotion(idlePersonality(t, "confident", 91), beatLeanIn(t - (SL8.c1_mara_reveal[0] + 0.3), 1));
      camX = lerp(0.32, 0.18, p);
      camY = lerp(0.76, 1.08, CAM_CURVES.land(p));
      camZ = lerp(1.45, 1.08, p);
      lookX = -0.05;
      lookY = lerp(1.18, 1.28, p);
      lookZ = -1.10;
      fov = 38;
    } else if (inSpan(t, SL8.c1_mara_speech)) {
      // Tight 16:9 cinema CU on Mara with glowing cyan mirror monoliths & EXIT sign behind her!
      const p = spanP(t, SL8.c1_mara_speech);
      jonasVis = false;
      maraVis = true;
      mPos = [0.10, 0.0, -0.95];
      mView = "three_quarter";
      mExpr = p > 0.65 ? "warm_smirk" : "talking";
      mPose = p > 0.55 ? "hips" : "reach_down";
      mMotion = composeCharMotion(
        idlePersonality(t, "confident", 95),
        beatDoubleBlink(t - (SL8.c1_mara_speech[0] + 1.4))
      );
      camX = lerp(0.55, 0.42, p);
      camY = 1.32;
      camZ = lerp(0.95, 0.62, p);
      lookX = 0.02;
      lookY = 1.26;
      lookZ = -1.25;
      fov = 34;
    } else {
      // c1_ch1_outro: Wide Mirror World corridor hold (both Jonas & Mara framed by glowing mirror monoliths!)
      const p = spanP(t, SL8.c1_ch1_outro);
      jPos = [0.72, 0.0, 0.35];
      jPosture = "standing";
      jView = "back_three_quarter";
      jExpr = "shock";
      maraVis = true;
      mPos = [-0.65, 0.0, -0.75];
      mView = "three_quarter";
      mExpr = "warm_smirk";
      mPose = "hips";
      camX = 0.0;
      camY = 1.62;
      camZ = lerp(2.85, 3.35, p);
      lookX = 0.0;
      lookY = 1.42;
      lookZ = -2.2;
      fov = 44;
    }

    // Subtle deterministic handheld breathing
    const [hx, hy, hz] = handheld(t, isMirrorWorld ? 0.008 : 0.012, 0.85);
    pCam.position.set(camX + hx, camY + hy, camZ + hz);
    pCam.fov = fov;
    pCam.lookAt(lookX, lookY, lookZ);
    pCam.rotation.z += rollZ;
    pCam.updateProjectionMatrix();

    // Update Jonas card
    if (jonasGroupRef.current && jonasBillboardRef.current) {
      jonasGroupRef.current.visible = jonasVis && !inSpan(t, SL8.co_chapter_card);
      jonasGroupRef.current.position.set(jPos[0], jPos[1], jPos[2]);
      jonasBillboardRef.current.position.set(0, CHAR_Y, 0);
      jonasBillboardRef.current.rotation.y = Math.atan2(pCam.position.x - jPos[0], pCam.position.z - jPos[2]);
      chars.jonasCard.update({
        view: jView,
        facing: jFacing,
        walkPhase: jWalk,
        expr: jExpr,
        armPose: jPose,
        posture: jPosture,
        liveTime: t,
        liveSeed: 11,
        ...jMotion,
      });
      if (jonasHeldMugRef.current) {
        jonasHeldMugRef.current.visible = jHoldMug;
        jonasHeldMugRef.current.position.set(0.24, 0.06, 0.08);
      }
    }
    if (jonasMugRef.current) jonasMugRef.current.visible = !jHoldMug;

    // Update Reflection Jonas card
    if (reflGroupRef.current && reflBillboardRef.current) {
      reflGroupRef.current.visible = reflVis && !inSpan(t, SL8.co_chapter_card);
      reflGroupRef.current.position.set(rPos[0], rPos[1], rPos[2]);
      reflBillboardRef.current.position.set(0, CHAR_Y, 0);
      reflBillboardRef.current.rotation.y = Math.atan2(pCam.position.x - rPos[0], pCam.position.z - rPos[2]);
      const activeReflCard = rCfg === JONAS_PALE_CFG ? chars.reflPaleCard : chars.reflCard;
      if (reflPlaneRef.current) {
        reflPlaneRef.current.material = activeReflCard.mat;
      }
      activeReflCard.update({
        view: rView,
        facing: rFacing,
        walkPhase: rWalk,
        expr: rExpr,
        armPose: rPose,
        liveTime: t,
        liveSeed: 22,
        ...rMotion,
      });
      if (reflHeldMugRef.current) {
        reflHeldMugRef.current.visible = rHoldMug;
        reflHeldMugRef.current.position.set(0.24, 0.06, 0.08);
      }
      if (reflHammerRef.current) {
        reflHammerRef.current.visible = rHoldHammer;
        reflHammerRef.current.position.set(0.32, 0.16, 0.12);
        reflHammerRef.current.rotation.set(hammerSwingAng, 0.35, -0.25);
      }
    }
    if (reflMugRef.current) reflMugRef.current.visible = !rHoldMug;

    // Update Mara card
    if (maraGroupRef.current && maraPlaneRef.current) {
      maraGroupRef.current.visible = maraVis && !inSpan(t, SL8.co_chapter_card);
      maraGroupRef.current.position.set(mPos[0], mPos[1], mPos[2]);
      maraPlaneRef.current.position.set(0, CHAR_Y, 0);
      maraPlaneRef.current.rotation.y = Math.atan2(pCam.position.x - mPos[0], pCam.position.z - mPos[2]);
      chars.maraCard.update({
        view: mView,
        expr: mExpr,
        armPose: mPose,
        mouthOpen: mExpr === "talking" ? 0.35 + 0.3 * Math.abs(Math.sin(t * 9.0)) : 0,
        liveTime: inSpan(t, SL8.c1_mara_window) ? undefined : t,
        liveSeed: 77,
        ...mMotion,
      });
    }

    // Update supporting street cast
    if (waiterGroupRef.current && waiterPlaneRef.current) {
      waiterGroupRef.current.visible = waiterVis;
      waiterPlaneRef.current.position.set(0, CHAR_Y, 0);
      waiterPlaneRef.current.rotation.y = Math.atan2(
        pCam.position.x - waiterGroupRef.current.position.x,
        pCam.position.z - waiterGroupRef.current.position.z
      );
    }
    if (pass1GroupRef.current && pass1PlaneRef.current) {
      pass1GroupRef.current.visible = pass1Vis;
      pass1PlaneRef.current.position.set(0, CHAR_Y, 0);
      pass1PlaneRef.current.rotation.y = Math.atan2(
        pCam.position.x - pass1GroupRef.current.position.x,
        pCam.position.z - pass1GroupRef.current.position.z
      );
    }
    if (pass2GroupRef.current && pass2PlaneRef.current) {
      pass2GroupRef.current.visible = pass2Vis;
    }

    // Update Chrome Faucet Portal & Mara's reaching plum-sleeved arm!
    if (faucetPortalRef.current) {
      faucetPortalRef.current.visible = showPortal;
      if (showPortal) {
        const pulse = 1.0 + 0.14 * Math.sin(t * 14.0);
        faucetPortalRef.current.scale.setScalar(pulse);
        faucetPortalRef.current.rotation.z = t * 2.4;
      }
    }
    if (maraHandRef.current) {
      maraHandRef.current.visible = showMaraHand;
      if (showMaraHand) {
        const reach = inSpan(t, SL8.c1_faucet_glow)
          ? clamp01((spanP(t, SL8.c1_faucet_glow) - 0.22) / 0.48)
          : 1.0;
        maraHandRef.current.position.set(
          lerp(-0.14, 0.34, CAM_CURVES.reveal(reach)),
          1.14,
          lerp(0.28, 0.78, CAM_CURVES.reveal(reach))
        );
      }
    }

    // Update 3D flying obsidian mirror shards
    if (shardsGroupRef.current) {
      shardsGroupRef.current.visible = showShards;
      if (showShards) {
        const st = Math.max(0, t - (SL8.c1_hammer_crash[0] + 1.1));
        shardsGroupRef.current.children.forEach((ch, idx) => {
          const s = SHARD_SEEDS[idx];
          const rad = s.rad * (0.55 + Math.min(1.6, st * 0.65));
          ch.position.set(
            Math.cos(s.ang) * rad,
            1.45 + Math.sin(s.ang) * rad * 0.72 + s.vy * Math.min(1.4, st * 0.4),
            0.25 + s.vz * Math.min(1.8, st * 0.55)
          );
          ch.rotation.set(s.rx + st * s.spin, s.ry + st * s.spin * 0.7, s.rz);
        });
      }
    }
  });

  const frontClockTex = screens.clockMirroredTex;
  const backClockTex = screens.clockRealTex;

  return (
    <>
      <hemisphereLight ref={hemiLightRef} args={["#cde4f8", "#5c6a7a", 0.85]} />
      <directionalLight
        ref={keyLightRef}
        position={[3.5, 6.2, 4.5]}
        intensity={2.05}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-4}
      />
      <pointLight ref={mirrorLightRef} position={[0, 2.25, 0.65]} intensity={1.35} distance={7.5} decay={2} />
      <pointLight ref={crimsonLightRef} position={[-0.64, 2.02, 2.65]} color="#ff2a38" intensity={0} distance={6.5} decay={2} />

      {/* =====================================================================
          SET 1: DUAL-ROOM BATHROOM (with Hairline Crack Clue #3 & Faucet Portal)
         ===================================================================== */}
      <group visible={isBathroom}>
        {/* Floor & Ceiling spanning both rooms (z: -3.2..+3.2) */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow>
          <planeGeometry args={[5.6, 6.6]} />
        </mesh>
        <mesh position={[0, 3.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceiling}>
          <planeGeometry args={[5.6, 6.6]} />
        </mesh>
        {/* Left & Right tiled walls */}
        <mesh position={[-2.6, 1.55, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.tileWall} receiveShadow>
          <planeGeometry args={[6.6, 3.1]} />
        </mesh>
        <mesh position={[2.6, 1.55, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.tileWall} receiveShadow>
          <planeGeometry args={[6.6, 3.1]} />
        </mesh>
        {/* Front & Back end walls */}
        <mesh position={[0, 1.55, 3.22]} rotation={[0, Math.PI, 0]} material={mats.tileWall} receiveShadow>
          <planeGeometry args={[5.4, 3.1]} />
        </mesh>
        <mesh position={[0, 1.55, -3.22]} material={mats.tileWall} receiveShadow>
          <planeGeometry args={[5.4, 3.1]} />
        </mesh>

        {/* Central Mirror Divider Wall with large glass window cutout (x: -1.18..+1.18, y: 1.04..2.46) */}
        <mesh position={[0, 0.52, 0]} material={mats.tileWall} receiveShadow>
          <boxGeometry args={[5.4, 1.04, 0.08]} />
        </mesh>
        <mesh position={[0, 2.78, 0]} material={mats.tileWall}>
          <boxGeometry args={[5.4, 0.64, 0.08]} />
        </mesh>
        <mesh position={[-1.95, 1.75, 0]} material={mats.tileWall}>
          <boxGeometry args={[1.54, 1.46, 0.08]} />
        </mesh>
        <mesh position={[1.95, 1.75, 0]} material={mats.tileWall}>
          <boxGeometry args={[1.54, 1.46, 0.08]} />
        </mesh>

        {/* Sleek dark mirror frame + subtle warm sconces */}
        <mesh position={[0, 2.46, 0]} material={mats.mirrorFrame}>
          <boxGeometry args={[2.46, 0.08, 0.14]} />
        </mesh>
        <mesh position={[0, 1.04, 0]} material={mats.mirrorFrame}>
          <boxGeometry args={[2.46, 0.08, 0.14]} />
        </mesh>
        <mesh position={[-1.20, 1.75, 0]} material={mats.mirrorFrame}>
          <boxGeometry args={[0.08, 1.50, 0.14]} />
        </mesh>
        <mesh position={[1.20, 1.75, 0]} material={mats.mirrorFrame}>
          <boxGeometry args={[0.08, 1.50, 0.14]} />
        </mesh>
        {[-1.38, 1.38].map((sx, i) => (
          <mesh key={i} position={[sx, 2.02, 0.10]} material={mats.sconceBulb}>
            <cylinderGeometry args={[0.045, 0.045, 0.28, 10]} />
          </mesh>
        ))}

        {/* Mirror Glass Sheet + CHEKHOV CLUE #3 Pre-existing Hairline Crack in Bottom-Left Corner! */}
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 1.75, 0]}
          material={mats.mirrorGlass}
        >
          <planeGeometry args={[2.32, 1.38]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[-0.78, 1.42, 0.015]}
          material={mats.hairlineCrack}
        >
          <planeGeometry args={[0.76, 0.76]} />
        </mesh>

        {/* Both Bathroom Sides */}
        <BathroomSideProps
          side={1}
          mats={mats}
          clockTex={frontClockTex}
          mugRef={jonasMugRef}
          faucetPortalRef={faucetPortalRef}
        />
        <BathroomSideProps side={-1} mats={mats} clockTex={backClockTex} mugRef={reflMugRef} />

        {/* Mara's plum-sleeved hand & glowing cyan wristband shooting out of the chrome faucet (Ch 1D!) */}
        <group ref={maraHandRef} visible={false} position={[-0.14, 1.12, 0.28]} rotation={[0.15, 0.45, 0]}>
          {/* Plum jacket sleeve */}
          <mesh position={[0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.058, 0.42, 12]} />
            <meshStandardMaterial color="#7c264a" roughness={0.68} />
          </mesh>
          {/* Glowing cyan wristband (Mara's signature!) */}
          <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.046, 0.046, 0.045, 12]} />
            <meshStandardMaterial color="#6ee2ea" emissive="#6ee2ea" emissiveIntensity={1.65} />
          </mesh>
          {/* Stylized reaching hand */}
          <mesh position={[0, 0, 0.09]}>
            <boxGeometry args={[0.082, 0.045, 0.13]} />
            <meshStandardMaterial color="#f3d8c7" roughness={0.62} />
          </mesh>
        </group>
      </group>

      {/* =====================================================================
          SET 2: GOLDEN SUNLIT STREET WORLD (reused from ep08)
         ===================================================================== */}
      <Act2StreetWorld
        visible={isStreet}
        mats={mats}
        screens={screens}
        truckRef={truckRef}
        busRef={busRef}
        coffeeCupRef={coffeeCupRef}
        puddleRef={puddleRef}
        splashGroupRef={splashGroupRef}
      />

      {/* =====================================================================
          SET 3: ICY INDIGO MIRROR WORLD CORRIDOR (Brand-New Chapter 1D!)
         ===================================================================== */}
      <MirrorWorldSet visible={isMirrorWorld} mats={mats} signTex={screens.mirrorWorldSignTex} />

      {/* Floating Dust / Silver Mist Motes */}
      <points
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
      >
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(DUST_COUNT * 3), 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={isMirrorWorld ? "#a8f0ff" : "#fff4d6"}
          size={0.036}
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 3D Flying Shattered Mirror Glass Shards */}
      <group ref={shardsGroupRef} visible={false}>
        {SHARD_SEEDS.map((s, i) => (
          <mesh
            key={i}
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            geometry={shardGeos[i % shardGeos.length]}
            material={mats.shardGlass}
            scale={[s.w * 4.8, s.h * 4.2, 1]}
          />
        ))}
      </group>

      {/* =====================================================================
          CHARACTERS (Y-Axis Billboard PlaneGeometry + Soft Contact Shadows)
         ===================================================================== */}
      {/* Jonas */}
      <group ref={jonasGroupRef}>
        <group ref={jonasBillboardRef}>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            material={chars.jonasCard.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
          <group ref={jonasHeldMugRef} visible={false}>
            <mesh castShadow material={mats.terracottaMug}>
              <cylinderGeometry args={[0.060, 0.050, 0.146, 16]} />
            </mesh>
            <mesh position={[0, 0.067, 0]} material={mats.coffeeDark}>
              <cylinderGeometry args={[0.051, 0.051, 0.012, 14]} />
            </mesh>
          </group>
        </group>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Reflection / Real Jonas + 3D Forged Hammer */}
      <group ref={reflGroupRef}>
        <group ref={reflBillboardRef}>
          <mesh
            ref={(el) => {
              reflPlaneRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            material={chars.reflCard.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
          <group ref={reflHeldMugRef} visible={false}>
            <mesh castShadow material={mats.terracottaMug}>
              <cylinderGeometry args={[0.060, 0.050, 0.146, 16]} />
            </mesh>
            <mesh position={[0, 0.067, 0]} material={mats.coffeeDark}>
              <cylinderGeometry args={[0.051, 0.051, 0.012, 14]} />
            </mesh>
          </group>
          <group ref={reflHammerRef} visible={false}>
            <mesh position={[0, 0.14, 0]} castShadow material={mats.hammerWood}>
              <cylinderGeometry args={[0.020, 0.028, 0.44, 14]} />
            </mesh>
            <mesh position={[0, 0.398, 0]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.14, 0.072, 0.064]} />
            </mesh>
            <mesh position={[-0.09, 0.398, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.hammerSteel}>
              <cylinderGeometry args={[0.032, 0.038, 0.058, 14]} />
            </mesh>
            <mesh position={[0.095, 0.384, 0.015]} rotation={[0, 0, -0.44]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.092, 0.022, 0.020]} />
            </mesh>
            <mesh position={[0.095, 0.384, -0.015]} rotation={[0, 0, -0.44]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.092, 0.022, 0.020]} />
            </mesh>
          </group>
        </group>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Mara (Clue #2 in Bus Window + Chapter 1D Mirror World Reveal!) */}
      <group ref={maraGroupRef} visible={false}>
        <mesh
          ref={(el) => {
            maraPlaneRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          material={chars.maraCard.mat}
        >
          <planeGeometry args={[1.72 * 0.6, 1.72]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Street Supporting Cast */}
      {[
        { gRef: waiterGroupRef, pRef: waiterPlaneRef, card: chars.waiterCard, key: "waiter" },
        { gRef: pass1GroupRef, pRef: pass1PlaneRef, card: chars.pass1Card, key: "pass1" },
        { gRef: pass2GroupRef, pRef: pass2PlaneRef, card: chars.pass2Card, key: "pass2" },
      ].map(({ gRef, pRef, card, key }) => (
        <group key={key} ref={gRef} visible={false}>
          <mesh
            ref={(el) => {
              pRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            material={card.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.015, 0]}
            material={mats.shadowMat}
          >
            <planeGeometry args={[1.05, 0.68]} />
          </mesh>
        </group>
      ))}

      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={isMirrorWorld ? 0.30 : 0.34}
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

export const Ep08LongDreiSekunden: React.FC<EpisodeRenderProps> = ({
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Hide captions during full-screen title cards so typography stays clean!
  const showSubs = subtitles && !inSpan(t, SL8.co_chapter_card) && !inSpan(t, SL8.c1_ch1_outro);

  return (
    <AbsoluteFill style={{ background: "#090d16" }}>
      <Audio src={staticFile("episodes/ep08-long-drei-sekunden/mix.wav")} />
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        dpr={1}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ fov: 40, near: 0.08, far: 120 }}
      >
        <Ep08LongScene t={t} frame={frame} />
      </ThreeCanvas>
      <Ep08LongHudOverlays t={t} />
      {showSubs && <Subtitles words={WORDS} position="bottom" />}
    </AbsoluteFill>
  );
};
