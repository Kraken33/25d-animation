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
import { drawMacroMugReach } from "../../engine/modernChar";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import {
  CAM_CURVES,
  handheld,
  jumpCutPunchIn,
} from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatDoubleTake,
  beatHeadTurnArc,
  beatLeanIn,
  beatNod,
  beatStartle,
  beatWeightShift,
  composeCharMotion,
  dampedOvershoot,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep08-drei-sekunden/voice/words.json";
import { JONAS_CFG, JONAS_PALE_CFG, JONAS_REAL_CFG, PASSERBY_1_CFG, PASSERBY_2_CFG, WAITER_CFG } from "./cast";
import { B8, createEp08Screens, inSpan, S8 } from "./screens";
import { Ep08HudOverlays } from "./HudOverlays";
import { Act2StreetWorld } from "./Act2StreetWorld";

export const EP08_FRAMES = B8.total_frames;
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

/** Deterministic floating sunlit bathroom dust motes */
const DUST_COUNT = 55;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 4.2,
    y: 0.4 + h(2) * 2.8,
    z: (h(3) - 0.5) * 6.4,
    sp: 0.18 + h(4) * 0.30,
    ph: h(5) * Math.PI * 2,
  };
});

/** Deterministic 3D shattered mirror glass shards for Act 5 climax & obsidian void */
const SHARD_COUNT = 26;
const SHARD_SEEDS = Array.from({ length: SHARD_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 93.7 + k * 211.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const ang = (i / SHARD_COUNT) * Math.PI * 2 + (h(1) - 0.5) * 0.4;
  return {
    ang,
    rad: 0.45 + h(2) * 1.65,
    vy: (h(3) - 0.45) * 1.4,
    vz: (h(4) - 0.35) * 1.8,
    w: 0.10 + h(5) * 0.24,
    h: 0.14 + h(6) * 0.34,
    rx: h(7) * Math.PI * 2,
    ry: h(8) * Math.PI * 2,
    rz: h(9) * Math.PI * 2,
    spin: (h(10) - 0.5) * 5.5,
  };
});

/** Stylized 3D bathroom vanity & ceramic mug assembly (placed symmetrically on z>0 and z<0) */
const BathroomSideProps: React.FC<{
  side: 1 | -1; // +1 = Jonas's Mirror World (z > 0), -1 = Real World behind glass (z < 0)
  mats: Record<string, THREE.Material>;
  clockTex: THREE.CanvasTexture;
  mugRef: React.RefObject<THREE.Group | null>;
  dropRef?: React.RefObject<THREE.Mesh | null>;
  rippleRef?: React.RefObject<THREE.Mesh | null>;
  waterStreamRef?: React.RefObject<THREE.Group | null>;
}> = ({ side, mats, clockTex, mugRef, dropRef, rippleRef, waterStreamRef }) => {
  const s = side;
  return (
    <group>
      {/* Marble vanity counter slab (y: 0.86..0.94, z: 0.06..0.84 — zero z-fighting!) */}
      <mesh position={[0, 0.90, s * 0.45]} material={mats.marble} castShadow receiveShadow>
        <boxGeometry args={[2.75, 0.08, 0.78]} />
      </mesh>
      {/* Back splash strip (y: 0.942..1.022, z: 0.045..0.085) */}
      <mesh position={[0, 0.982, s * 0.065]} material={mats.marble} receiveShadow>
        <boxGeometry args={[2.75, 0.08, 0.04]} />
      </mesh>
      {/* Walnut vanity cabinet base (y: 0.0..0.855) */}
      <mesh position={[0, 0.427, s * 0.44]} material={mats.walnut} castShadow receiveShadow>
        <boxGeometry args={[2.56, 0.854, 0.72]} />
      </mesh>
      {/* Cabinet drawer seams & brass pulls */}
      {[-0.62, 0.62].map((dx, i) => (
        <group key={i}>
          <mesh position={[dx, 0.64, s * 0.815]} material={mats.brass}>
            <boxGeometry args={[0.26, 0.025, 0.03]} />
          </mesh>
          <mesh position={[dx, 0.34, s * 0.815]} material={mats.brass}>
            <boxGeometry args={[0.26, 0.025, 0.03]} />
          </mesh>
        </group>
      ))}

      {/* Recessed white ceramic basin rim (cleanly above y=0.94, zero coplanar faces!) */}
      <mesh position={[-0.14, 0.958, s * 0.46]} material={mats.porcelain} receiveShadow>
        <boxGeometry args={[0.84, 0.034, 0.48]} />
      </mesh>
      <mesh position={[-0.14, 0.977, s * 0.46]} rotation={[-Math.PI / 2, 0, 0]} material={mats.basinInner}>
        <planeGeometry args={[0.72, 0.36]} />
      </mesh>

      {/* Brushed-chrome arched faucet */}
      <group position={[-0.14, 0.94, s * 0.16]}>
        <mesh position={[0, 0.12, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[0.024, 0.032, 0.24, 10]} />
        </mesh>
        <mesh position={[0, 0.23, s * 0.09]} rotation={[s * 1.15, 0, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 0.20, 10]} />
        </mesh>
        {/* Hot/cold handles */}
        <mesh position={[-0.14, 0.05, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.02, 0.024, 0.08, 8]} />
        </mesh>
        <mesh position={[0.14, 0.05, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.02, 0.024, 0.08, 8]} />
        </mesh>
      </group>

      {/* Animated falling water droplet & ripple ring (Jonas's side Act 1 macro) */}
      {dropRef && (
        <mesh ref={dropRef} position={[-0.14, 1.14, s * 0.32]} material={mats.waterDrop}>
          <sphereGeometry args={[0.016, 10, 10]} />
        </mesh>
      )}
      {rippleRef && (
        <mesh
          ref={(el) => {
            if (rippleRef) (rippleRef as React.MutableRefObject<THREE.Mesh | null>).current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[-0.14, 0.980, s * 0.32]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.rippleMat}
        >
          <ringGeometry args={[0.03, 0.048, 20]} />
        </mesh>
      )}

      {/* Animated continuous flowing faucet water stream + aerated foam splash (Act 3 at 37s+!) */}
      {waterStreamRef && (
        <group ref={waterStreamRef} visible={false} position={[-0.14, 0, s * 0.285]}>
          {/* Outer translucent scrolling water column */}
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 1.072, 0]}
            material={mats.waterStream}
          >
            <cylinderGeometry args={[0.016, 0.022, 0.19, 14, 1, true]} />
          </mesh>
          {/* Bright inner specular water core */}
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 1.072, 0]}
            material={mats.waterCore}
          >
            <cylinderGeometry args={[0.007, 0.010, 0.19, 10, 1, true]} />
          </mesh>
          {/* Aerated foam impact pool at basin bottom */}
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 0.981, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mats.waterFoam}
          >
            <circleGeometry args={[0.068, 18]} />
          </mesh>
          {/* Expanding water ripple ring inside sink */}
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[0, 0.982, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mats.rippleMat}
          >
            <ringGeometry args={[0.055, 0.095, 22]} />
          </mesh>
        </group>
      )}

      {/* Ceramic toothbrush tumbler + sage folded hand towel on left of counter */}
      <mesh position={[-0.86, 1.02, s * 0.36]} material={mats.sageCeramic} castShadow>
        <cylinderGeometry args={[0.052, 0.045, 0.15, 12]} />
      </mesh>
      <mesh position={[-0.88, 1.12, s * 0.36]} rotation={[0, 0, 0.18]} material={mats.coralAccent}>
        <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
      </mesh>
      <mesh position={[0.92, 0.96, s * 0.38]} material={mats.towelCream} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.06, 0.28]} />
      </mesh>

      {/* Sleek handleless terracotta ceramic coffee cup (animated per-side to show 3-second lag!) */}
      <group ref={mugRef} position={[0.36, 1.00, s * 0.50]}>
        <mesh castShadow receiveShadow material={mats.terracottaMug}>
          <cylinderGeometry args={[0.058, 0.050, 0.125, 16]} />
        </mesh>
        {/* Coffee surface inside cup */}
        <mesh position={[0, 0.060, 0]} material={mats.coffeeDark}>
          <cylinderGeometry args={[0.052, 0.052, 0.010, 14]} />
        </mesh>
      </group>

      {/* Wall-mounted towel rail on left tiled wall */}
      <group position={[-2.18, 1.28, s * 1.85]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.016, 0.016, 0.72, 8]} />
        </mesh>
        <mesh position={[0.04, -0.26, 0]} material={mats.towelCream} castShadow>
          <boxGeometry args={[0.06, 0.56, 0.46]} />
        </mesh>
      </group>

      {/* Cozy wooden wall shelf + potted plant on right tiled wall */}
      <group position={[2.06, 1.68, s * 1.95]}>
        <mesh material={mats.walnut} castShadow>
          <boxGeometry args={[0.32, 0.05, 0.85]} />
        </mesh>
        <mesh position={[0, 0.11, 0.12]} material={mats.terracottaMug} castShadow>
          <cylinderGeometry args={[0.08, 0.06, 0.16, 10]} />
        </mesh>
        <mesh position={[0, 0.25, 0.12]} material={mats.plantGreen} castShadow>
          <dodecahedronGeometry args={[0.14, 0]} />
        </mesh>
      </group>

      {/* Back tiled wall (z = ±3.48) */}
      <mesh
        position={[0, 1.95, s * 3.48]}
        rotation={[0, s > 0 ? Math.PI : 0, 0]}
        material={mats.tileMorning}
        receiveShadow
      >
        <planeGeometry args={[4.6, 3.9]} />
      </mesh>

      {/* Bathroom door frame on right half of back wall */}
      <group position={[0.92, 1.15, s * 3.44]}>
        <mesh material={mats.walnut} receiveShadow>
          <boxGeometry args={[1.08, 2.30, 0.08]} />
        </mesh>
        <mesh position={[0, 0, -s * 0.02]} material={mats.doorCream} receiveShadow>
          <boxGeometry args={[0.94, 2.18, 0.06]} />
        </mesh>
        <mesh position={[-0.36, -0.05, -s * 0.07]} material={mats.brass}>
          <sphereGeometry args={[0.036, 10, 10]} />
        </mesh>
      </group>

      {/* CHEKHOV CLUE #1: Glowing Red Digital LED Wall Clock (clear above hair!) */}
      <group position={[-0.44, 2.22, s * 3.42]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
        <mesh material={mats.clockHousing} castShadow>
          <boxGeometry args={[0.66, 0.30, 0.08]} />
        </mesh>
        <mesh
          position={[0, 0, 0.043]}
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
        >
          <planeGeometry args={[0.60, 0.25]} />
          <meshStandardMaterial
            map={clockTex}
            emissiveMap={clockTex}
            emissive="#ffffff"
            emissiveIntensity={1.25}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Warm glowing frosted vanity light bar above mirror on each side */}
      <group position={[0, 2.86, s * 0.12]}>
        <mesh material={mats.brass}>
          <boxGeometry args={[2.15, 0.055, 0.06]} />
        </mesh>
        {[-0.82, -0.28, 0.28, 0.82].map((gx, i) => (
          <mesh key={i} position={[gx, -0.02, s * 0.07]}>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial
              color="#fff6dd"
              emissive="#ffd788"
              emissiveIntensity={1.55}
              roughness={0.22}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const Ep08Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();

  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const bounceWarmRef = useRef<THREE.PointLight>(null);
  const bounceCoolRef = useRef<THREE.PointLight>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  const jonasGroupRef = useRef<THREE.Group>(null);
  const jonasBillboardRef = useRef<THREE.Group>(null);
  const jonasPlaneRef = useRef<THREE.Mesh>(null);
  const jonasHeldMugRef = useRef<THREE.Group>(null);
  const reflGroupRef = useRef<THREE.Group>(null);
  const reflBillboardRef = useRef<THREE.Group>(null);
  const reflPlaneRef = useRef<THREE.Mesh>(null);
  const reflHeldMugRef = useRef<THREE.Group>(null);
  const reflHammerRef = useRef<THREE.Group>(null);
  const hammerTremorRef = useRef<THREE.Mesh>(null);

  const jonasMugRef = useRef<THREE.Group>(null);
  const reflMugRef = useRef<THREE.Group>(null);
  const macroHandGroupRef = useRef<THREE.Group>(null);
  const dropRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const waterStreamJonasRef = useRef<THREE.Group>(null);
  const waterStreamReflRef = useRef<THREE.Group>(null);
  const mirrorSheenRef = useRef<THREE.Mesh>(null);

  // Act 2 Golden Street refs
  const waiterGroupRef = useRef<THREE.Group>(null);
  const waiterPlaneRef = useRef<THREE.Mesh>(null);
  const pass1GroupRef = useRef<THREE.Group>(null);
  const pass1PlaneRef = useRef<THREE.Mesh>(null);
  const pass2GroupRef = useRef<THREE.Group>(null);
  const pass2PlaneRef = useRef<THREE.Mesh>(null);
  const truckRef = useRef<THREE.Group>(null);
  const busRef = useRef<THREE.Group>(null);
  const coffeeCupRef = useRef<THREE.Group>(null);
  const puddleRef = useRef<THREE.Mesh>(null);
  const splashGroupRef = useRef<THREE.Group>(null);
  const shardsGroupRef = useRef<THREE.Group>(null);

  const screens = useMemo(() => createEp08Screens(), []);
  const contactShadowTex = useMemo(() => createContactShadowTexture(), []);

  // Sharp irregular triangular & polygonal 3D mirror glass shard geometries (replaces boxy rectangles!)
  const shardGeos = useMemo(() => {
    const shapes = [
      // Jagged dagger shard
      [[-0.08, -0.14], [0.10, -0.06], [0.02, 0.18], [-0.05, 0.04]],
      // Sharp asymmetric triangle
      [[-0.11, -0.09], [0.12, -0.11], [0.03, 0.16]],
      // Wide broken pane polygon
      [[-0.12, -0.08], [0.06, -0.13], [0.14, 0.05], [-0.04, 0.14]],
      // Long needle splinter
      [[-0.04, -0.17], [0.05, -0.12], [0.03, 0.17], [-0.03, 0.09]],
    ];
    return shapes.map((pts) => {
      const sh = new THREE.Shape();
      pts.forEach(([x, y], idx) => (idx === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
      sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth: 0.010, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 });
    });
  }, []);

  const mats = useMemo(() => {
    return {
      tileMorning: makeWorldMat({ map: screens.bathTileMorning, color: "#e6f0f5", roughness: 0.78 }),
      floor: makeWorldMat({ map: screens.bathFloor, color: "#dce4ea", roughness: 0.82 }),
      ceiling: makeWorldMat({ color: "#eaf0f4", roughness: 0.92 }),
      marble: makeWorldMat({ map: screens.marbleTex, color: "#f3efe8", roughness: 0.45 }),
      walnut: makeWorldMat({ color: "#5c3d29", roughness: 0.78 }),
      doorCream: makeWorldMat({ color: "#dfd8cc", roughness: 0.86 }),
      brass: makeWorldMat({ color: "#c99b52", roughness: 0.38, metalness: 0.65 }),
      chrome: makeWorldMat({ color: "#d8e2ea", roughness: 0.22, metalness: 0.82 }),
      porcelain: makeWorldMat({ color: "#f7f8fa", roughness: 0.30 }),
      basinInner: makeWorldMat({ color: "#cfd8e0", roughness: 0.38 }),
      sageCeramic: makeWorldMat({ color: "#7ca39b", roughness: 0.50 }),
      coralAccent: makeWorldMat({ color: "#d65d46", roughness: 0.65 }),
      towelCream: makeWorldMat({ color: "#ebe3d5", roughness: 0.92 }),
      terracottaMug: makeWorldMat({ color: "#c96242", roughness: 0.55 }),
      coffeeDark: makeWorldMat({ color: "#3b2316", roughness: 0.25 }),
      plantGreen: makeWorldMat({ color: "#4e8058", roughness: 0.84 }),
      clockHousing: makeWorldMat({ color: "#1a1f2b", roughness: 0.62 }),
      sleeveEmerald: makeWorldMat({ color: "#267468", roughness: 0.85 }),
      skinWarm: makeWorldMat({ color: "#f3ccb0", roughness: 0.80 }),
      // Act 2 Golden Street materials (all Klaus painterly world shader, zero noisy wall bumpMaps!)
      sidewalk: makeWorldMat({ map: screens.sidewalkTex, color: "#ece3d2", roughness: 0.88 }),
      curb: makeWorldMat({ color: "#aba398", roughness: 0.86 }),
      asphalt: makeWorldMat({ color: "#586273", roughness: 0.88 }),
      crosswalk: makeWorldMat({ map: screens.asphaltCrosswalkTex, color: "#dfe3ea", roughness: 0.86 }),
      cafeWall: makeWorldMat({ color: "#e0b589", roughness: 0.86 }),
      cafeInterior: makeWorldMat({ color: "#4a3832", roughness: 0.90 }),
      awningRed: makeWorldMat({ color: "#a8383b", roughness: 0.82 }),
      wallOchre: makeWorldMat({ color: "#d9a96c", roughness: 0.88 }),
      wallSage: makeWorldMat({ color: "#8ba699", roughness: 0.88 }),
      treeAccent: makeWorldMat({ color: "#689960", roughness: 0.84 }),
      busTeal: makeWorldMat({ color: "#2d6f82", roughness: 0.52 }),
      truckRed: makeWorldMat({ color: "#c92e2e", roughness: 0.45 }),
      waterDrop: new THREE.MeshStandardMaterial({
        color: "#b8ecff",
        emissive: "#60c8f5",
        emissiveIntensity: 0.55,
        roughness: 0.12,
        transparent: true,
        opacity: 0.88,
      }),
      waterStream: new THREE.MeshBasicMaterial({
        map: screens.waterStreamTex,
        color: "#d4f4ff",
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      waterCore: new THREE.MeshBasicMaterial({
        color: "#eefbff",
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      waterFoam: new THREE.MeshBasicMaterial({
        color: "#dcf6ff",
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      hammerWood: makeWorldMat({ map: screens.hammerWoodTex, color: "#f6ebdf", roughness: 0.60 }),
      hammerSteel: makeWorldMat({ map: screens.hammerSteelTex, color: "#dce6f2", roughness: 0.28, metalness: 0.78 }),
      hammerSteelDark: makeWorldMat({ map: screens.hammerSteelTex, color: "#8c99a8", roughness: 0.42, metalness: 0.72 }),
      rippleMat: new THREE.MeshBasicMaterial({
        color: "#d6f6ff",
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      mirrorGlass: new THREE.MeshBasicMaterial({
        map: screens.mirrorGlassTex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
      shardGlass: new THREE.MeshStandardMaterial({
        color: "#e2f4ff",
        emissive: "#8ed4ff",
        emissiveIntensity: 0.92,
        roughness: 0.10,
        metalness: 0.88,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    };
  }, [screens, contactShadowTex]);

  const chars = useMemo(() => {
    // flat2D = true: removes 3D normal-map spherical shading so 2D characters stay crisp & graphic!
    const jonasCard: LiveCharCard = createLiveCharCard(JONAS_CFG, 0.24, true);
    const reflCard: LiveCharCard = createLiveCharCard(JONAS_REAL_CFG, 0.24, true);
    const reflPaleCard: LiveCharCard = createLiveCharCard(JONAS_PALE_CFG, 0.26, true);
    const waiterCard: LiveCharCard = createLiveCharCard(WAITER_CFG, 0.24, true);
    const pass1Card: LiveCharCard = createLiveCharCard(PASSERBY_1_CFG, 0.24, true);
    const pass2Card: LiveCharCard = createLiveCharCard(PASSERBY_2_CFG, 0.24, true);
    // Helper for crisp 2× supersampled flat2D overlay cards (zero 3D bump, smooth vector AA!)
    const makeOverlayCard = (w: number, h: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 8;
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.42,
        transparent: true,
        alphaTest: 0.005,
        side: THREE.DoubleSide,
        roughness: 1.0,
        metalness: 0.0,
      });
      return { canvas, ctx, tex, mat };
    };

    const macroBack = makeOverlayCard(600, 420);
    const hammerTremor = makeOverlayCard(320, 360);
    return { jonasCard, reflCard, reflPaleCard, waiterCard, pass1Card, pass2Card, macroBack, hammerTremor };
  }, []);

  useEffect(() => {
    return () => {
      chars.jonasCard.dispose();
      chars.reflCard.dispose();
      chars.reflPaleCard.dispose();
      chars.waiterCard.dispose();
      chars.pass1Card.dispose();
      chars.pass2Card.dispose();
      chars.macroBack.tex.dispose();
      chars.macroBack.mat.dispose();
      chars.hammerTremor.tex.dispose();
      chars.hammerTremor.mat.dispose();
    };
  }, [chars]);

  const CHAR_H = 2.04;
  const isAct2 = t >= B8.illusion_thought && t < B8.night_bath;
  const isAct3 = t >= B8.night_bath && t < B8.grabs_hammer;
  const isAct4 = t >= B8.grabs_hammer && t < B8.all_reversed;
  const isAct5 = t >= B8.all_reversed;
  const isStreetFlash = inSpan(t, S8.a5_flash_cafe) || inSpan(t, S8.a5_flash_stop);
  const isVoidShot = inSpan(t, S8.a5_world_shatter) || inSpan(t, S8.a5_loop_tail);
  const isStreetVisible = isAct2 || isStreetFlash;
  const isBath = !isStreetVisible && !isVoidShot;

  // Helper: draws crisp stylized 2D hand-drawn vibration/tremor arcs around the hammer head & grip (12fps stepped!)
  const updateHammerTremor = (active: boolean, intensity: number) => {
    if (!hammerTremorRef.current) return;
    hammerTremorRef.current.visible = active && intensity > 0.05;
    if (!active || intensity <= 0.05) return;
    const { ctx, tex } = chars.hammerTremor;
    const step = Math.floor(t * 12);
    ctx.save();
    ctx.clearRect(0, 0, 640, 720);
    ctx.scale(2, 2); // logical 320x360 space; hammer head ~ (160, 110), grip ~ (160, 255)
    ctx.lineCap = "round";

    const drawArcPair = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      spread: number,
      seed: number,
      alpha: number
    ) => {
      const jit = ((Math.sin(step * 19.7 + seed * 43.1) * 43758.5453) % 1);
      const rOff = Math.abs(jit) * 7 * intensity;
      const aOff = (jit - 0.5) * 0.14;
      for (const side of [-1, 1]) {
        const startA = side > 0 ? -spread + aOff : Math.PI - spread + aOff;
        const endA = side > 0 ? spread + aOff : Math.PI + spread + aOff;
        // Dark graphic backing for readability on both bright door & dark tile
        ctx.strokeStyle = `rgba(12, 22, 38, ${(alpha * 0.65).toFixed(2)})`;
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.ellipse(cx + side * rOff, cy, rx, ry, 0, startA, endA);
        ctx.stroke();
        // Crisp ice-white inner vibration line
        ctx.strokeStyle = `rgba(222, 246, 255, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(cx + side * rOff, cy, rx, ry, 0, startA, endA);
        ctx.stroke();
      }
    };

    // Inner & outer concentric tremor arcs flanking the forged steel hammer head
    drawArcPair(160, 112, 74, 48, 0.56, 1, 0.88 * intensity);
    if (intensity > 0.45) {
      drawArcPair(160, 112, 92, 62, 0.44, 2, 0.58 * intensity);
    }
    // Tighter nervous vibration ticks beside the gripping hand/handle
    drawArcPair(160, 244, 34, 46, 0.48, 3, 0.72 * intensity);
    if (intensity > 0.65) {
      drawArcPair(160, 244, 48, 56, 0.36, 4, 0.42 * intensity);
    }

    ctx.restore();
    tex.needsUpdate = true;
  };

  // Synchronous per-frame deterministic scene, camera & character update
  useFrame(() => {
    const pxToM = CHAR_H / 1000;
    updateHammerTremor(false, 0);
    // Animate flowing faucet water stream in Act 3 (visible clearly at 37s+ in a3_night_wide!)
    const showFlowingWater = isAct3;
    if (waterStreamJonasRef.current) waterStreamJonasRef.current.visible = showFlowingWater;
    if (waterStreamReflRef.current) waterStreamReflRef.current.visible = showFlowingWater;
    if (showFlowingWater) {
      // Scroll water texture swiftly downward every frame + subtle hydraulic pulse & expanding basin ripple
      screens.waterStreamTex.offset.y = (t * 4.2) % 1;
      const pulse = 1.0 + Math.sin(t * 28.0) * 0.07;
      const rippleP = (t * 2.4) % 1;
      for (const grp of [waterStreamJonasRef.current, waterStreamReflRef.current]) {
        if (!grp) continue;
        const outer = grp.children[0];
        const inner = grp.children[1];
        const foam = grp.children[2];
        const ring = grp.children[3];
        if (outer) outer.scale.set(pulse, 1, pulse);
        if (inner) inner.scale.set(1.0 + Math.cos(t * 34.0) * 0.12, 1, 1.0 + Math.cos(t * 34.0) * 0.12);
        if (foam) {
          const fs = 0.92 + Math.sin(t * 22.0) * 0.12;
          foam.scale.set(fs, fs, 1);
        }
        if (ring) {
          const rs = 0.65 + rippleP * 1.15;
          ring.scale.set(rs, rs, 1);
        }
      }
      if (dropRef.current) dropRef.current.visible = false;
      if (rippleRef.current) rippleRef.current.visible = false;
    } else if (isAct4 || isAct5) {
      if (dropRef.current) dropRef.current.visible = false;
      if (rippleRef.current) rippleRef.current.visible = false;
    }

    if (shardsGroupRef.current && !isVoidShot) {
      shardsGroupRef.current.visible = false;
    }

    // =========================================================================
    // ACT 5 BRANCH (74.55 .. 108.04s): PARADIGM-SHIFT TWIST, CLUE FLASHBACKS,
    // HAMMER STRIKE AT LENS, SHATTERING OBSIDIAN WORLD & DELAYED BLINK TAIL!
    // =========================================================================
    if (isAct5) {
      // Hide Act 1/2 helper props by default
      if (waiterGroupRef.current) waiterGroupRef.current.visible = false;
      if (pass1GroupRef.current) pass1GroupRef.current.visible = false;
      if (pass2GroupRef.current) pass2GroupRef.current.visible = false;
      if (truckRef.current) truckRef.current.visible = false;
      if (coffeeCupRef.current) coffeeCupRef.current.visible = false;
      if (puddleRef.current) puddleRef.current.visible = false;
      if (splashGroupRef.current) splashGroupRef.current.visible = false;
      if (jonasHeldMugRef.current) jonasHeldMugRef.current.visible = false;
      if (reflHeldMugRef.current) reflHeldMugRef.current.visible = false;
      if (macroHandGroupRef.current) macroHandGroupRef.current.visible = false;
      if (jonasMugRef.current) jonasMugRef.current.visible = true;
      if (reflMugRef.current) reflMugRef.current.visible = true;

      const isMorningFlash = inSpan(t, S8.a5_flash_morning);
      const isCrimsonClock = inSpan(t, S8.a5_clock_reveal);

      // 1. Lighting, Sky/Fog & Tile Mood per Act 5 shot
      if (isStreetFlash) {
        setKlausMood("golden_street");
        scene.background = new THREE.Color("#9ecdf2");
        if (!(scene.fog instanceof THREE.FogExp2)) {
          scene.fog = new THREE.FogExp2("#f5dfbe", 0.014);
        } else {
          scene.fog.color.set("#f5dfbe");
          scene.fog.density = 0.014;
        }
        if (dirLightRef.current) {
          dirLightRef.current.position.set(-6.0, 9.5, 8.5);
          dirLightRef.current.intensity = 2.15;
          dirLightRef.current.color.set("#ffe6b8");
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = 0.92;
          hemiLightRef.current.color.set("#9ed2ff");
          hemiLightRef.current.groundColor.set("#e6ad70");
        }
        if (bounceWarmRef.current) {
          bounceWarmRef.current.position.set(1.0, 2.2, 1.5);
          bounceWarmRef.current.intensity = 0.65;
          bounceWarmRef.current.color.set("#ffd794");
        }
        if (bounceCoolRef.current) {
          bounceCoolRef.current.position.set(5.0, 2.4, 2.5);
          bounceCoolRef.current.intensity = 0.55;
          bounceCoolRef.current.color.set("#bce4ff");
        }
      } else if (isMorningFlash) {
        setKlausMood("living_room");
        if (mats.tileMorning.map !== screens.bathTileMorning) {
          mats.tileMorning.map = screens.bathTileMorning;
          mats.tileMorning.color.set("#e6f0f5");
          mats.tileMorning.needsUpdate = true;
        }
        screens.updateClocks("07:08", true, false);
        scene.background = new THREE.Color("#263447");
        if (!(scene.fog instanceof THREE.FogExp2)) {
          scene.fog = new THREE.FogExp2("#c6dae6", 0.022);
        } else {
          scene.fog.color.set("#c6dae6");
          scene.fog.density = 0.022;
        }
        if (dirLightRef.current) {
          dirLightRef.current.position.set(3.2, 5.2, 2.8);
          dirLightRef.current.intensity = 1.65;
          dirLightRef.current.color.set("#fff4e0");
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = 0.82;
          hemiLightRef.current.color.set("#b6dcff");
          hemiLightRef.current.groundColor.set("#d9a97c");
        }
        if (bounceWarmRef.current) {
          bounceWarmRef.current.position.set(0, 2.55, 0.55);
          bounceWarmRef.current.intensity = 0.95;
          bounceWarmRef.current.color.set("#ffd99c");
        }
        if (bounceCoolRef.current) {
          bounceCoolRef.current.position.set(0, 2.55, -0.55);
          bounceCoolRef.current.intensity = 0.95;
          bounceCoolRef.current.color.set("#c8ecff");
        }
      } else if (isVoidShot) {
        // Obsidian void after mirror shatters — cold silver spotlight only!
        setKlausMood("cold_shock");
        scene.background = new THREE.Color("#04060d");
        if (!(scene.fog instanceof THREE.FogExp2)) {
          scene.fog = new THREE.FogExp2("#04060d", 0.085);
        } else {
          scene.fog.color.set("#04060d");
          scene.fog.density = 0.085;
        }
        if (dirLightRef.current) {
          dirLightRef.current.position.set(0.6, 4.5, 2.8);
          dirLightRef.current.intensity = 1.45;
          dirLightRef.current.color.set("#cde4ff");
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = 0.35;
          hemiLightRef.current.color.set("#6e9ad4");
          hemiLightRef.current.groundColor.set("#090d18");
        }
        if (bounceWarmRef.current) {
          bounceWarmRef.current.position.set(0, 2.0, 2.2);
          bounceWarmRef.current.intensity = 1.15;
          bounceWarmRef.current.color.set("#9ecaff");
        }
        if (bounceCoolRef.current) {
          bounceCoolRef.current.position.set(0, 1.5, -1.2);
          bounceCoolRef.current.intensity = 0.60;
          bounceCoolRef.current.color.set("#4272b8");
        }
      } else {
        // Cold horror night bathroom (clocks 40:12 / 21:04)
        setKlausMood("cold_shock");
        if (mats.tileMorning.map !== screens.bathTileNight) {
          mats.tileMorning.map = screens.bathTileNight;
          mats.tileMorning.color.set("#b8cfe0");
          mats.tileMorning.needsUpdate = true;
        }
        screens.updateClocks("21:04", true, true);
        scene.background = new THREE.Color(isCrimsonClock ? "#16070d" : "#0a1220");
        if (!(scene.fog instanceof THREE.FogExp2)) {
          scene.fog = new THREE.FogExp2(isCrimsonClock ? "#1d0a12" : "#0e1a2c", 0.036);
        } else {
          scene.fog.color.set(isCrimsonClock ? "#1d0a12" : "#0e1a2c");
          scene.fog.density = 0.036;
        }
        if (dirLightRef.current) {
          dirLightRef.current.position.set(1.8, 5.4, 2.2);
          dirLightRef.current.intensity = isCrimsonClock ? 0.45 : 1.05;
          dirLightRef.current.color.set(isCrimsonClock ? "#ffb8c0" : "#bcd8ff");
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = isCrimsonClock ? 0.38 : 0.65;
          hemiLightRef.current.color.set("#7ab0eb");
          hemiLightRef.current.groundColor.set(isCrimsonClock ? "#48141c" : "#1c283c");
        }
        if (bounceWarmRef.current) {
          bounceWarmRef.current.position.set(-0.35, 2.15, isCrimsonClock ? 2.65 : 0.55);
          bounceWarmRef.current.intensity = isCrimsonClock ? 1.75 : 0.85;
          bounceWarmRef.current.color.set(isCrimsonClock ? "#ff2430" : "#8ac8ff");
        }
        if (bounceCoolRef.current) {
          bounceCoolRef.current.position.set(0, 2.55, -0.55);
          bounceCoolRef.current.intensity = 0.90;
          bounceCoolRef.current.color.set("#74bcff");
        }
      }

      // Pale Real Jonas behind the glass throughout Act 5
      if (reflPlaneRef.current) {
        reflPlaneRef.current.material = chars.reflPaleCard.mat;
      }

      const camPos = new THREE.Vector3(0, 1.50, 1.4);
      const camLook = new THREE.Vector3(0, 1.46, -1.35);
      let camFov = 36;
      let camRoll = 0;

      let showJonas = false;
      let showRefl = false;
      let showHammer = false;
      let jonasX = 0.0;
      let jonasY = 0.0;
      let jonasZ = 1.42;
      let reflX = 0.0;
      let reflZ = -1.35;
      let hammerSwingP = 0;

      if (inSpan(t, S8.a5_clock_reveal)) {
        // SHOT 43 (74.55..77.01s): Crimson mirrored clock "40:12" realization slow pull-back!
        const p = CAM_CURVES.heavy(spanP(t, S8.a5_clock_reveal));
        const [dx, dy] = handheld(t, 0.005);
        camPos.set(-0.44 + dx, 2.22 + dy, lerp(1.56, 1.28, p));
        camLook.set(-0.44, 2.22, 3.42);
        camFov = 34;
      } else if (inSpan(t, S8.a5_flash_sweater)) {
        // SHOT 44 (77.01..78.35s): CLUE FLASHBACK #1 — Tight Chest CU on mirrored "AVON" sweater!
        showJonas = true;
        const p = CAM_CURVES.land(spanP(t, S8.a5_flash_sweater));
        const [dx, dy] = handheld(t, 0.008);
        jonasX = 0;
        jonasZ = 1.42;
        camPos.set(dx, 1.02 + dy, lerp(-0.28, 0.14, p));
        camLook.set(0, 1.02, jonasZ);
        camFov = 34;
        camRoll = -0.025;
      } else if (inSpan(t, S8.a5_flash_cafe)) {
        // SHOT 45 (78.35..79.60s): CLUE FLASHBACK #2 — Zoomed daylight shot on mirrored "ÉFAC" café sign!
        const p = CAM_CURVES.land(spanP(t, S8.a5_flash_cafe));
        const [dx, dy] = handheld(t, 0.008);
        camPos.set(0.15 + dx, 3.16 + dy, lerp(3.45, 2.95, p));
        camLook.set(0.15, 3.16, -1.28);
        camFov = 40;
        camRoll = 0.02;
      } else if (inSpan(t, S8.a5_flash_stop)) {
        // SHOT 46 (79.60..80.95s): CLUE FLASHBACK #3 — Zoomed daylight shot on mirrored "POTS" stop sign!
        const p = CAM_CURVES.land(spanP(t, S8.a5_flash_stop));
        const [dx, dy] = handheld(t, 0.008);
        const dist = lerp(2.05, 1.52, p);
        camPos.set(4.15 + 0.343 * dist + dx, 2.23 + dy, 1.92 - 0.939 * dist);
        camLook.set(4.15, 2.23, 1.92);
        camFov = 34;
        camRoll = -0.025;
      } else if (inSpan(t, S8.a5_flash_morning)) {
        // SHOT 47 (80.95..82.47s): CLUE FLASHBACK #4 — Bright morning bathroom zoomed on mirrored "80:Γ0" clock!
        const p = CAM_CURVES.land(spanP(t, S8.a5_flash_morning));
        const [dx, dy] = handheld(t, 0.006);
        camPos.set(-0.44 + dx, 2.22 + dy, lerp(1.32, 1.66, p));
        camLook.set(-0.44, 2.22, 3.42);
        camFov = 34;
      } else if (inSpan(t, S8.a5_devastated_cu)) {
        // SHOT 48 (82.47..85.18s): Devastated Jonas turns back toward the mirror ("Всё в твоём мире было отзеркалено...")
        showJonas = true;
        const p = CAM_CURVES.heavy(spanP(t, S8.a5_devastated_cu));
        const [dx, dy] = handheld(t, 0.008);
        jonasX = 0.0;
        jonasZ = 1.42;
        camPos.set(lerp(0.10, -0.04, p) + dx, 1.50 + dy, lerp(-0.55, -0.32, p));
        camLook.set(0.0, 1.46, jonasZ);
        camFov = 36;
      } else if (inSpan(t, S8.a5_mirror_2104)) {
        // SHOT 49 (85.18..90.23s): Hypnotic slow push-in inside the mirror — normal "21:04" clock & "NOVA" Real Jonas!
        showRefl = true;
        showHammer = true;
        const p = CAM_CURVES.heavy(spanP(t, S8.a5_mirror_2104));
        const [dx, dy] = handheld(t, 0.007);
        reflX = 0.24;
        reflZ = -1.42;
        camPos.set(lerp(0.18, 0.08, p) + dx, lerp(1.62, 1.54, p) + dy, lerp(1.08, 0.34, p));
        camLook.set(lerp(-0.08, 0.14, p), lerp(1.68, 1.52, p), -1.85);
        camFov = 38;
      } else if (inSpan(t, S8.a5_split_truth)) {
        // SHOT 50 (90.23..92.97s): Wide Angled Two-Room Split — Mirror Jonas (AVON) vs Real Jonas (NOVA + hammer)!
        showJonas = true;
        showRefl = true;
        showHammer = true;
        const p = CAM_CURVES.heavy(spanP(t, S8.a5_split_truth));
        const [dx, dy] = handheld(t, 0.009);
        jonasX = -0.52;
        jonasZ = 1.18;
        reflX = 0.04;
        reflZ = -1.28;
        camPos.set(lerp(-1.62, -1.42, p) + dx, 1.56 + dy, lerp(2.58, 2.28, p));
        camLook.set(-0.12, 1.40, -0.05);
        camFov = 48;
      } else if (inSpan(t, S8.a5_hammer_strike)) {
        // SHOT 51 (92.97..97.08s): Real Jonas approaches -> winds up high IN FRAME -> swings heavy 3D hammer STRAIGHT AT CAMERA!
        showRefl = true;
        showHammer = true;
        const localT = t - S8.a5_hammer_strike[0];
        const dur = S8.a5_hammer_strike[1] - S8.a5_hammer_strike[0];
        const creepP = CAM_CURVES.heavy(clamp01(localT / Math.max(0.1, dur - 0.95)));
        // 0..1 overall strike progress in final 0.95s (0..0.40 anticipation windup, 0.40..1.0 explosive arc strike!)
        hammerSwingP = clamp01((localT - (dur - 0.95)) / 0.95);
        const hitP = CAM_CURVES.rushIn(clamp01((hammerSwingP - 0.40) / 0.60));
        const [dx, dy] = handheld(t, 0.011 + hitP * 0.028);
        reflX = -0.06;
        reflZ = lerp(-1.42, -0.92, creepP * 0.60 + hitP * 0.40);
        camPos.set(0.18 + dx, 1.50 + dy, lerp(1.16, 0.68, creepP));
        camLook.set(0.08, 1.50, reflZ);
        camFov = lerp(44, 48, hitP);
        camRoll = lerp(0.0, 0.09, hitP);
      } else if (inSpan(t, S8.a5_world_shatter)) {
        // SHOT 52 (97.08..100.96s): Obsidian void — 3D mirror shards burst outward around recoiling Jonas!
        showJonas = true;
        const localT = t - S8.a5_world_shatter[0];
        const p = CAM_CURVES.land(clamp01(localT / 3.8));
        const shake = localT < 0.45 ? Math.sin(localT * 75) * 0.045 * Math.exp(-localT * 6.5) : 0;
        const [dx, dy] = handheld(t, 0.010);
        jonasX = 0;
        jonasZ = lerp(0.95, 1.45, p);
        camPos.set(dx + shake, 1.48 + dy + shake, lerp(-0.65, -1.15, p));
        camLook.set(0, 1.44, jonasZ);
        camFov = 42;
        camRoll = lerp(-0.06, 0.0, p);

        if (shardsGroupRef.current) {
          shardsGroupRef.current.visible = true;
          const burstP = CAM_CURVES.land(clamp01(localT / 2.2));
          shardsGroupRef.current.children.forEach((child, i) => {
            const s = SHARD_SEEDS[i];
            if (!s) return;
            const r = 0.14 + burstP * s.rad * 1.45;
            child.position.set(
              Math.cos(s.ang) * r,
              1.44 + Math.sin(s.ang) * r * 0.85 + s.vy * burstP * 0.40,
              0.05 + s.vz * burstP * 0.85
            );
            child.rotation.set(
              s.rx + localT * s.spin * 0.45,
              s.ry + localT * s.spin * 0.65,
              s.rz + localT * s.spin * 0.35
            );
            const sc = lerp(1.15, 0.72, burstP);
            child.scale.set(sc, sc, sc);
          });
        }
      } else {
        // SHOT 53 (100.96..108.04s): Pitch-black obsidian void CU — haunted Jonas staring dead at viewer
        // + CHILLING DELAYED SINGLE EYE-BLINK at 107.12..107.30s during the 2.05s visual tail!
        showJonas = true;
        const localT = t - S8.a5_loop_tail[0];
        const p = CAM_CURVES.heavy(clamp01(localT / 5.2));
        const inTail = t >= B8.total_dur - 2.15;
        const [dx, dy] = inTail ? [0, 0] : handheld(t, 0.004);
        jonasX = 0;
        jonasZ = 1.42;
        camPos.set(dx, 1.50 + dy, lerp(-0.52, -0.30, p));
        camLook.set(0, 1.48, jonasZ);
        camFov = 34;

        // Faint suspended silver shards drifting in deep background behind Jonas
        if (shardsGroupRef.current) {
          shardsGroupRef.current.visible = true;
          shardsGroupRef.current.children.forEach((child, i) => {
            const s = SHARD_SEEDS[i];
            if (!s) return;
            const drift = localT * 0.08;
            child.position.set(
              Math.cos(s.ang) * (0.95 + s.rad * 0.85),
              1.48 + Math.sin(s.ang + drift * 0.3) * (0.75 + s.rad * 0.45),
              2.35 + (i % 5) * 0.35
            );
            child.rotation.set(s.rx + drift, s.ry + drift * 1.2, s.rz);
            child.scale.set(0.55, 0.55, 0.55);
          });
        }
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);
      if (camRoll !== 0) camera.rotation.z += camRoll;
      if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
        (camera as THREE.PerspectiveCamera).fov = camFov;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }

      if (mirrorSheenRef.current) {
        const lookingIntoMirror = !isVoidShot && !isStreetFlash && showRefl;
        mirrorSheenRef.current.visible = lookingIntoMirror;
        (mirrorSheenRef.current.material as THREE.MeshBasicMaterial).opacity = lookingIntoMirror ? 0.68 : 0;
      }

      // Position & animate Jonas
      if (jonasGroupRef.current && jonasBillboardRef.current) {
        jonasGroupRef.current.visible = showJonas;
        jonasGroupRef.current.position.set(jonasX, jonasY, jonasZ);
        jonasBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        jonasBillboardRef.current.rotation.y = Math.atan2(camPos.x - jonasX, camPos.z - jonasZ);

        if (showJonas) {
          if (inSpan(t, S8.a5_flash_sweater)) {
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: "shock", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "frozen", 11)
              )
            );
          } else if (inSpan(t, S8.a5_devastated_cu)) {
            const lt = t - S8.a5_devastated_cu[0];
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: "sad_plead", mouthOpen: 0.38, armPose: "idle", tremble: 0.45, walkPhase: 0 },
                idlePersonality(t, "nervous", 11),
                beatHeadTurnArc(lt, 1, 0, 1.10, false, 0.65)
              )
            );
          } else if (inSpan(t, S8.a5_split_truth)) {
            const lt = t - S8.a5_split_truth[0];
            chars.jonasCard.update(
              composeCharMotion(
                { view: "back", expr: "sad_plead", mouthOpen: 0.45, armPose: "idle", tremble: 0.50, walkPhase: 0 },
                idlePersonality(t, "nervous", 11),
                beatWeightShift(lt, -1, 1.4, 0.55)
              )
            );
          } else if (inSpan(t, S8.a5_world_shatter)) {
            const lt = t - S8.a5_world_shatter[0];
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: "shock", mouthOpen: 0.85, armPose: "yank_back", actionPhase: clamp01(lt / 0.8), tremble: 0.85, walkPhase: 0 },
                idlePersonality(t, "nervous", 11),
                beatStartle(lt, 0.90, 1.0)
              )
            );
          } else {
            // a5_loop_tail: Dead-still haunted gaze straight into camera -> CHILLING SINGLE BLINK ~0.9s before end!
            const blinkStart = B8.total_dur - 0.92;
            const delayedBlink = t >= blinkStart && t <= blinkStart + 0.18;
            chars.jonasCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "shock",
                  mouthOpen: 0.14,
                  armPose: "idle",
                  blink: delayedBlink,
                  walkPhase: 0,
                },
                idlePersonality(t, "frozen", 11)
              )
            );
          }
        }
      }

      // Position & animate Pale Real Jonas + Physically Grip-Locked 3D Hammer Strike
      let a5Rx = -24;
      let a5Ry = -14;
      let a5WindP = 0;
      let a5HitP = 0;
      if (inSpan(t, S8.a5_hammer_strike)) {
        a5WindP = CAM_CURVES.heavy(clamp01(hammerSwingP / 0.40));
        a5HitP = CAM_CURVES.rushIn(clamp01((hammerSwingP - 0.40) / 0.60));
        if (a5HitP <= 0.001) {
          a5Rx = lerp(-24, -18, a5WindP);
          a5Ry = lerp(-14, -54, a5WindP);
        } else {
          a5Rx = lerp(-18, -110, a5HitP);
          a5Ry = lerp(-54, 18, a5HitP);
        }
      }

      if (reflGroupRef.current && reflBillboardRef.current) {
        reflGroupRef.current.visible = showRefl;
        reflGroupRef.current.position.set(reflX, 0, reflZ);
        reflBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        reflBillboardRef.current.rotation.y = Math.atan2(camPos.x - reflX, camPos.z - reflZ);

        if (showRefl) {
          const isStrike = inSpan(t, S8.a5_hammer_strike);
          chars.reflPaleCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: isStrike ? "furious_shout" : "angry_panic",
                mouthOpen: isStrike ? lerp(0.55, 0.98, a5HitP) : 0.45,
                armPose: "raise_right",
                armOffsetR: [a5Rx, a5Ry],
                tremble: isStrike ? 0.95 : 0.65,
                walkPhase: 0,
              },
              idlePersonality(t, "nervous", 29)
            )
          );
        }
      }

      if (reflHammerRef.current) {
        reflHammerRef.current.visible = showRefl && showHammer;
        if (showRefl && showHammer) {
          // Exact 2D right-hand palm coordinates on the 600x1000 card -> 3D billboard local coords (ZERO glitchy jitter!)
          const handX = 520 + a5Rx;
          const handY = 372 + a5Ry;
          const lx = (handX - 300) * pxToM - 0.022;
          const ly = (500 - handY) * pxToM - 0.015;
          // Pivot (0,0,0) of reflHammerRef IS the rubber grip center inside the fist!
          reflHammerRef.current.position.set(
            lerp(lx, 0.04, a5HitP * 0.90),
            lerp(ly, 0.22, a5HitP * 0.72),
            lerp(0.055, 1.05, a5HitP)
          );
          if (a5HitP <= 0.001) {
            updateHammerTremor(false, 0);
            // Aim striking face squarely toward the mirror glass (+Z -> rotY ~ 1.36) and wind back cleanly in X!
            reflHammerRef.current.rotation.set(
              lerp(0.14, -0.78, a5WindP),
              1.36,
              lerp(0.06, 0.14, a5WindP)
            );
          } else {
            // Explosive overhead forward arc driving the steel face straight into the glass/lens!
            reflHammerRef.current.rotation.set(
              lerp(-0.78, 1.38, a5HitP),
              lerp(1.36, 1.54, a5HitP),
              lerp(0.14, 0.0, a5HitP)
            );
            updateHammerTremor(false, 0);
          }
          const sc = lerp(1.0, 1.65, a5HitP);
          reflHammerRef.current.scale.set(sc, sc, sc);
        }
      }
      return;
    }

    // Reset hammer scale outside Act 5
    if (reflHammerRef.current) {
      reflHammerRef.current.scale.set(1, 1, 1);
    }
    // =========================================================================
    // ACT 2 BRANCH (12.36 .. 36.99s): GOLDEN STREET, CAFE COFFEE & CROSSWALK TRUCK!
    // =========================================================================
    if (isAct2) {
      setKlausMood("golden_street");
      scene.background = new THREE.Color("#9ecdf2");
      if (!(scene.fog instanceof THREE.FogExp2)) {
        scene.fog = new THREE.FogExp2("#f5dfbe", 0.014);
      } else {
        scene.fog.color.set("#f5dfbe");
        scene.fog.density = 0.014;
      }

      if (dirLightRef.current) {
        dirLightRef.current.position.set(-6.0, 9.5, 8.5);
        dirLightRef.current.intensity = 2.15;
        dirLightRef.current.color.set("#ffe6b8");
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.intensity = 0.92;
        hemiLightRef.current.color.set("#9ed2ff");
        hemiLightRef.current.groundColor.set("#e6ad70");
      }
      if (bounceWarmRef.current) {
        bounceWarmRef.current.position.set(1.0, 2.2, 1.5);
        bounceWarmRef.current.intensity = 0.65;
        bounceWarmRef.current.color.set("#ffd794");
      }
      if (bounceCoolRef.current) {
        bounceCoolRef.current.position.set(6.0, 2.4, 4.0);
        bounceCoolRef.current.intensity = 0.55;
        bounceCoolRef.current.color.set("#bce4ff");
      }

      // Deterministic golden street pollen / sunlit dust motes
      if (dustGeoRef.current) {
        const pos = dustGeoRef.current.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < DUST_COUNT; i++) {
          const s = DUST_SEEDS[i];
          pos.setXYZ(
            i,
            s.x * 2.2 + 2.5 + Math.sin(t * s.sp + s.ph) * 0.35,
            0.5 + ((s.y + t * 0.08) % 3.2),
            s.z * 0.9 + 1.8 + Math.cos(t * s.sp * 0.7 + s.ph) * 0.25
          );
        }
        pos.needsUpdate = true;
      }

      // Hide Act 1 held mugs & macro hand
      if (jonasHeldMugRef.current) jonasHeldMugRef.current.visible = false;
      if (reflHeldMugRef.current) reflHeldMugRef.current.visible = false;
      if (macroHandGroupRef.current) macroHandGroupRef.current.visible = false;

      const camPos = new THREE.Vector3(0, 1.55, 4.0);
      const camLook = new THREE.Vector3(0, 1.40, 0.5);
      let camFov = 42;
      let camRoll = 0;

      let showJonas = true;
      let showRefl = false;
      let showWaiter = false;
      let showPass1 = false;
      let showPass2 = false;

      let jPos: [number, number, number] = [0, 0.08, 0.85];
      let rPos: [number, number, number] = [-0.24, 0.08, -2.25];
      let wPos: [number, number, number] = [1.45, 0.08, -0.45];

      // Default hide dynamic Act 2 props
      if (truckRef.current) truckRef.current.visible = false;
      if (coffeeCupRef.current) coffeeCupRef.current.visible = false;
      if (puddleRef.current) puddleRef.current.visible = false;
      if (splashGroupRef.current) splashGroupRef.current.visible = false;

      if (inSpan(t, S8.a2_street_walk)) {
        // SHOT 9 (12.36..14.96s): Sunny Golden Street Walk (Profile) past mirrored "ÉFAC" café!
        const p = spanP(t, S8.a2_street_walk);
        const [dx, dy] = handheld(t, 0.008);
        const jx = lerp(-2.2, -0.2, p);
        jPos = [jx, 0.08, 0.85];
        showPass1 = true;
        camPos.set(jx + 0.55 + dx, 1.56 + dy, 5.25);
        camLook.set(jx + 0.45, 1.58, -0.5);
        camFov = 46;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "profile",
              facing: 1,
              expr: p < 0.55 ? "nervous" : "suspicious",
              armPose: "idle",
              walkPhase: (t * 1.45) % 1,
            },
            idlePersonality(t, "nervous", 11)
          )
        );
      } else if (inSpan(t, S8.a2_eureka_cu)) {
        // SHOT 10 (14.96..16.95s): Tight Eureka Close-Up — Jonas realizes he sees 3 seconds into the future!
        const localT = t - S8.a2_eureka_cu[0];
        const p = CAM_CURVES.heavy(spanP(t, S8.a2_eureka_cu));
        const [dx, dy] = handheld(t, 0.006);
        jPos = [-0.35, 0.08, 0.85];
        camPos.set(lerp(-0.28, -0.34, p) + dx, 1.54 + dy, lerp(2.72, 2.38, p));
        camLook.set(-0.35, 1.48, 0.85);
        camFov = 36;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "front",
              expr: localT < 0.32 ? "shock" : "amazed_smile",
              mouthOpen: localT < 0.32 ? 0.38 : lerp(0.25, 0.65, CAM_CURVES.land(clamp01((localT - 0.32) / 0.55))),
              armPose: "idle",
              walkPhase: 0,
            },
            idlePersonality(t, "confident", 11),
            beatDoubleTake(localT, 1, 1.15, 0.72),
            beatLeanIn(localT - 0.30, 1.25, 1, 0.65)
          )
        );
      } else if (inSpan(t, S8.a2_cafe_walk)) {
        // SHOT 11 (16.95..18.93s): Angled 3/4 walk past glossy café window (Reflection walks 3s ahead inside!)
        const p = spanP(t, S8.a2_cafe_walk);
        const [dx, dy] = handheld(t, 0.007);
        const jx = lerp(-1.35, 0.25, p);
        jPos = [jx, 0.08, 0.92];
        rPos = [jx + 0.35, 0.08, -2.35];
        showRefl = true;
        camPos.set(jx - 1.25 + dx, 1.58 + dy, 3.35);
        camLook.set(jx + 0.10, 1.42, -1.15);
        camFov = 44;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "three_quarter",
              facing: 1,
              expr: "warm_smirk",
              armPose: "idle",
              walkPhase: (t * 1.40) % 1,
            },
            idlePersonality(t, "confident", 11)
          )
        );
        chars.reflCard.update(
          composeCharMotion(
            {
              view: "front",
              expr: "neutral",
              armPose: "idle",
              walkPhase: (t * 1.40 + 0.35) % 1,
            },
            idlePersonality(t, "calm", 29)
          )
        );
      } else if (inSpan(t, S8.a2_cafe_refl)) {
        // SHOT 12 (18.93..20.60s): Glossy Café Window CU — Reflection JUMPS BACK in shock (3s early!)
        showJonas = false;
        showRefl = true;
        const localT = t - S8.a2_cafe_refl[0];
        const jumpP = CAM_CURVES.land(clamp01((localT - 0.32) / 0.42));
        const [dx, dy] = handheld(t, 0.008);
        rPos = [lerp(-0.10, -0.62, jumpP), 0.08 + Math.sin(jumpP * Math.PI) * 0.22, -2.35];
        camPos.set(-0.24 + dx, 1.54 + dy, 0.88);
        camLook.set(lerp(-0.18, -0.48, jumpP), 1.48, -2.35);
        camFov = 40;

        chars.reflCard.update(
          composeCharMotion(
            {
              view: "front",
              expr: localT > 0.22 ? "shock" : "neutral",
              mouthOpen: localT > 0.22 ? 0.52 : 0.0,
              armPose: localT > 0.28 ? "yank_back" : "idle",
              actionPhase: jumpP,
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 29),
            beatStartle(localT - 0.20, 0.85, 0.95)
          )
        );
      } else if (inSpan(t, S8.a2_cafe_jump)) {
        // SHOT 13 (20.60..21.84s): Jonas immediately leaps backward on sidewalk!
        const localT = t - S8.a2_cafe_jump[0];
        const jumpP = CAM_CURVES.land(clamp01((localT - 0.14) / 0.46));
        const [dx, dy] = handheld(t, 0.009);
        jPos = [lerp(0.55, -0.28, jumpP), 0.08 + Math.sin(jumpP * Math.PI) * 0.26, 0.82];
        camPos.set(lerp(0.55, 0.05, jumpP) + dx, 1.48 + dy, 3.45);
        camLook.set(jPos[0], 1.38, 0.82);
        camFov = 42;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "three_quarter",
              facing: 1,
              expr: "shock",
              mouthOpen: 0.46,
              armPose: "yank_back",
              actionPhase: jumpP,
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 11),
            beatStartle(localT - 0.08, 0.80, 0.95)
          )
        );
      } else if (inSpan(t, S8.a2_coffee_smash)) {
        // SHOT 14 (21.84..24.30s): Low Dutch-Tilt Macro — 3-2-1 + Waiter trips & scalding coffee SMASHES on sidewalk!
        const localT = t - S8.a2_coffee_smash[0];
        const [dx, dy] = handheld(t, 0.007);
        showJonas = true;
        showWaiter = true;
        jPos = [-0.42, 0.08, 0.82];
        // Waiter stumbles forward out of café doorway at localT = 1.25..2.4s
        const stumbleP = CAM_CURVES.land(clamp01((localT - 1.15) / 0.65));
        wPos = [lerp(1.45, 0.95, stumbleP), 0.08, lerp(-0.55, 0.42, stumbleP)];

        // Impact shake right at localT = 1.80s!
        const impactShake = localT > 1.78 && localT < 2.15 ? Math.sin(localT * 65) * 0.035 * Math.exp(-(localT - 1.78) * 9) : 0;
        camPos.set(0.18 + dx + impactShake, 0.72 + dy + impactShake, 2.55);
        camLook.set(0.42, 0.56, 0.68);
        camFov = 40;
        camRoll = -0.055;

        // Flying coffee cup arc (1.25s..1.80s) -> bounce & rest + expanding hot coffee puddle + splash droplets!
        if (coffeeCupRef.current) {
          coffeeCupRef.current.visible = localT >= 1.20;
          if (localT < 1.80) {
            const fp = clamp01((localT - 1.20) / 0.60);
            const arcY = 1.18 * (1 - fp) + 0.14 * fp + Math.sin(fp * Math.PI) * 0.42;
            coffeeCupRef.current.position.set(lerp(1.08, 0.55, fp), arcY, lerp(0.15, 0.72, fp));
            coffeeCupRef.current.rotation.set(fp * 2.4, 0, fp * 3.1);
          } else {
            const bp = clamp01((localT - 1.80) / 0.35);
            coffeeCupRef.current.position.set(0.55 - bp * 0.14, 0.14 + Math.sin(bp * Math.PI) * 0.10, 0.72 + bp * 0.06);
            coffeeCupRef.current.rotation.set(Math.PI * 0.48, 0.3, Math.PI * 0.52);
          }
        }
        if (puddleRef.current) {
          const pp = CAM_CURVES.land(clamp01((localT - 1.78) / 0.45));
          puddleRef.current.visible = pp > 0.01;
          puddleRef.current.scale.set(0.15 + pp * 1.15, 0.15 + pp * 1.05, 1);
        }
        if (splashGroupRef.current) {
          const sp = clamp01((localT - 1.78) / 0.42);
          splashGroupRef.current.visible = sp > 0.01 && sp < 0.98;
          splashGroupRef.current.children.forEach((child, idx) => {
            const ang = (idx / 8) * Math.PI * 2 + 0.3;
            const rad = 0.06 + sp * (0.42 + (idx % 3) * 0.14);
            const h = Math.sin(sp * Math.PI) * (0.28 + (idx % 2) * 0.16);
            child.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad);
            const sc = 1.0 - sp * 0.7;
            child.scale.set(sc, sc, sc);
          });
        }

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "three_quarter",
              facing: 1,
              expr: localT > 1.80 ? "amazed_smile" : "shock",
              mouthOpen: localT > 1.80 ? 0.45 : 0.25,
              armPose: "idle",
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 11),
            beatStartle(localT - 1.78, 0.65, 0.70)
          )
        );
        chars.waiterCard.update(
          composeCharMotion(
            {
              view: "profile",
              facing: -1,
              expr: "shock",
              mouthOpen: 0.60,
              armPose: "shove_both",
              actionPhase: stumbleP,
              walkPhase: stumbleP < 0.9 ? (t * 2.2) % 1 : 0,
            },
            idlePersonality(t, "nervous", 41)
          )
        );
      } else if (inSpan(t, S8.a2_cross_wide)) {
        // SHOT 15 (25.35..26.28s): Sunlit Crosswalk Establishing — Jonas + mirrored "POTS" sign + glossy city bus!
        const p = spanP(t, S8.a2_cross_wide);
        const [dx, dy] = handheld(t, 0.007);
        const jx = lerp(4.85, 5.65, p);
        jPos = [jx, 0.08, lerp(1.35, 1.85, p)];
        showPass2 = true;
        camPos.set(lerp(3.25, 3.55, p) + dx, lerp(2.15, 2.02, p) + dy, lerp(-0.15, 0.15, p));
        camLook.set(5.35, 1.48, 3.65);
        camFov = 50;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "three_quarter",
              facing: 1,
              expr: "warm_smirk",
              armPose: "idle",
              walkPhase: (t * 1.35) % 1,
            },
            idlePersonality(t, "confident", 11)
          )
        );
      } else if (inSpan(t, S8.a2_bus_refl)) {
        // SHOT 16 (26.28..28.45s): Glossy Bus Window CU — Reflection YANKS BACK in pure terror!
        showJonas = false;
        showRefl = true;
        const localT = t - S8.a2_bus_refl[0];
        const yankP = CAM_CURVES.land(clamp01((localT - 0.35) / 0.42));
        const [dx, dy] = handheld(t, 0.009);
        rPos = [lerp(6.0, 5.25, yankP), 0.38, 6.72];
        camPos.set(6.05 + dx, 1.80 + dy, 3.85);
        camLook.set(lerp(6.0, 5.50, yankP), 1.76, 6.72);
        camFov = 36;

        chars.reflCard.update(
          composeCharMotion(
            {
              view: "front",
              expr: localT > 0.22 ? "angry_panic" : "shock",
              mouthOpen: localT > 0.22 ? 0.68 : 0.25,
              armPose: "yank_back",
              actionPhase: yankP,
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 29),
            beatStartle(localT - 0.22, 0.85, 1.0)
          )
        );
      } else if (inSpan(t, S8.a2_curb_jump)) {
        // SHOT 17 (28.45..29.66s): Side-Profile Leap Back onto Curb!
        const localT = t - S8.a2_curb_jump[0];
        const jumpP = CAM_CURVES.land(clamp01((localT - 0.08) / 0.44));
        const [dx, dy] = handheld(t, 0.010);
        jPos = [5.85, 0.08 + Math.sin(jumpP * Math.PI) * 0.28, lerp(2.12, 1.02, jumpP)];
        camPos.set(3.45 + dx, 1.48 + dy, 1.95);
        camLook.set(5.85, 1.38, lerp(1.95, 1.25, jumpP));
        camFov = 42;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "profile",
              facing: 1,
              expr: "shock",
              mouthOpen: 0.55,
              armPose: "yank_back",
              actionPhase: jumpP,
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 11),
            beatStartle(localT, 0.75, 0.95)
          )
        );
      } else if (inSpan(t, S8.a2_truck_roar)) {
        // SHOT 18 (29.66..33.30s): MASSIVE CRIMSON TRUCK BLASTS THROUGH RED LIGHT!
        const localT = t - S8.a2_truck_roar[0];
        const truckP = clamp01((localT - 0.55) / 1.65);
        const roarShake =
          localT > 0.90 && localT < 2.15
            ? Math.sin(localT * 58) * 0.042 * Math.sin(clamp01((localT - 0.90) / 1.25) * Math.PI)
            : 0;
        const [dx, dy] = handheld(t, 0.010);
        jPos = [5.15, 0.08, 0.95];
        if (truckRef.current) {
          truckRef.current.visible = localT >= 0.40 && localT <= 2.45;
          truckRef.current.position.set(lerp(18.5, -9.5, truckP), 0.0, 3.85);
        }
        camPos.set(2.15 + dx + roarShake, 1.72 + dy + roarShake * 0.6, -0.75);
        camLook.set(lerp(5.8, 5.2, clamp01(localT / 2.2)), 1.46, 2.85);
        camFov = 52;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "three_quarter",
              facing: 1,
              expr: localT < 1.95 ? "shock" : "amazed_smile",
              mouthOpen: localT < 1.95 ? 0.58 : 0.42,
              armPose: "idle",
              walkPhase: 0,
            },
            idlePersonality(t, "nervous", 11),
            beatStartle(localT - 0.78, 0.90, 0.85)
          )
        );
      } else {
        // SHOT 19 (33.30..36.99s): Golden-Hour Euphoria Close-Up — Jonas laughs out loud!
        const localT = t - S8.a2_euphoria_cu[0];
        const p = CAM_CURVES.heavy(spanP(t, S8.a2_euphoria_cu));
        const [dx, dy] = handheld(t, 0.007);
        jPos = [5.55, 0.08, 0.95];
        camPos.set(lerp(5.65, 5.52, p) + dx, 1.54 + dy, lerp(2.78, 2.40, p));
        camLook.set(5.55, 1.50, 0.95);
        camFov = 36;

        chars.jonasCard.update(
          composeCharMotion(
            {
              view: "front",
              expr: localT > 0.65 ? "eager_grin" : "happy_relief",
              mouthOpen: 0.48 + Math.sin(localT * 9.5) * 0.22,
              armPose: "hips",
              walkPhase: 0,
            },
            idlePersonality(t, "confident", 11),
            beatNod(localT - 0.45, 0.90, 0.75),
            beatWeightShift(localT - 0.25, 1, 1.55, 0.65)
          )
        );
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);
      if (camRoll !== 0) camera.rotation.z += camRoll;
      if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
        (camera as THREE.PerspectiveCamera).fov = camFov;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }

      // Position Act 2 characters (Y-axis billboarded, soft radial contact shadow blobs!)
      if (jonasGroupRef.current && jonasBillboardRef.current) {
        jonasGroupRef.current.visible = showJonas;
        jonasGroupRef.current.position.set(jPos[0], jPos[1], jPos[2]);
        jonasBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        jonasBillboardRef.current.rotation.y = Math.atan2(camPos.x - jPos[0], camPos.z - jPos[2]);
      }
      if (reflGroupRef.current && reflBillboardRef.current) {
        reflGroupRef.current.visible = showRefl;
        reflGroupRef.current.position.set(rPos[0], rPos[1], rPos[2]);
        reflBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        reflBillboardRef.current.rotation.y = Math.atan2(camPos.x - rPos[0], camPos.z - rPos[2]);
      }
      if (waiterGroupRef.current && waiterPlaneRef.current) {
        waiterGroupRef.current.visible = showWaiter;
        waiterGroupRef.current.position.set(wPos[0], wPos[1], wPos[2]);
        waiterPlaneRef.current.position.set(0, CHAR_H * 0.46, 0);
        waiterPlaneRef.current.rotation.y = Math.atan2(camPos.x - wPos[0], camPos.z - wPos[2]);
      }
      if (pass1GroupRef.current && pass1PlaneRef.current) {
        pass1GroupRef.current.visible = showPass1;
        const p1x = lerp(2.2, -0.4, spanP(t, S8.a2_street_walk));
        pass1GroupRef.current.position.set(p1x, 0.08, -0.45);
        pass1PlaneRef.current.position.set(0, CHAR_H * 0.46, 0);
        pass1PlaneRef.current.rotation.y = Math.atan2(camPos.x - p1x, camPos.z - -0.45);
        if (showPass1) {
          chars.pass1Card.update({
            view: "profile",
            facing: -1,
            expr: "neutral",
            armPose: "idle",
            walkPhase: (t * 1.25) % 1,
          });
        }
      }
      if (pass2GroupRef.current && pass2PlaneRef.current) {
        pass2GroupRef.current.visible = showPass2;
        pass2GroupRef.current.position.set(7.4, 0.08, 0.65);
        pass2PlaneRef.current.position.set(0, CHAR_H * 0.46, 0);
        pass2PlaneRef.current.rotation.y = Math.atan2(camPos.x - 7.4, camPos.z - 0.65);
        if (showPass2) {
          chars.pass2Card.update(
            composeCharMotion({ view: "front", expr: "neutral", armPose: "idle", walkPhase: 0 }, idlePersonality(t, "calm", 53))
          );
        }
      }
      return;
    }

    // =========================================================================
    // ACT 3 BRANCH (36.99 .. 55.67s): COLD NIGHT BATHROOM, RULE BREAK & PANIC!
    // =========================================================================
    if (isAct3) {
      // Cold blue fluorescent night bathroom mood (stark whiplash from Act 2 golden sunlight!)
      setKlausMood("cold_shock");
      scene.background = new THREE.Color("#0e1829");
      if (!(scene.fog instanceof THREE.FogExp2)) {
        scene.fog = new THREE.FogExp2("#1d324d", 0.032);
      } else {
        scene.fog.color.set("#1d324d");
        scene.fog.density = 0.032;
      }

      // Switch bathroom wall tiles to cold slate-blue night palette
      if (mats.tileMorning.map !== screens.bathTileNight) {
        mats.tileMorning.map = screens.bathTileNight;
        mats.tileMorning.color.set("#a2c0da");
        mats.tileMorning.needsUpdate = true;
      }

      // Night clocks: vivid crimson "40:12" (mirrored) vs "21:04" (normal inside mirror!)
      const blinkColon = Math.floor(t * 2) % 2 === 0;
      screens.updateClocks("21:04", blinkColon, true);

      // Subtle cold fluorescent bulb flicker (deterministic!)
      const flk = Math.sin(t * 27.3) * Math.sin(t * 11.7) > 0.78 ? 0.78 : 1.0;
      if (dirLightRef.current) {
        dirLightRef.current.position.set(2.2, 4.8, 2.4);
        dirLightRef.current.intensity = 1.05 * flk;
        dirLightRef.current.color.set("#9ecaff");
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.intensity = 0.52 * flk;
        hemiLightRef.current.color.set("#6da8ff");
        hemiLightRef.current.groundColor.set("#283952");
      }
      if (bounceWarmRef.current) {
        bounceWarmRef.current.position.set(0, 2.65, 0.55);
        bounceWarmRef.current.intensity = 0.85 * flk;
        bounceWarmRef.current.color.set("#92d4ff");
      }
      if (bounceCoolRef.current) {
        bounceCoolRef.current.position.set(0, 2.65, -0.55);
        bounceCoolRef.current.intensity = 0.85 * flk;
        bounceCoolRef.current.color.set("#7cc2ff");
      }

      // Hide Act 1/2 side props & cast & Act 4 hammer
      if (reflHammerRef.current) reflHammerRef.current.visible = false;
      if (waiterGroupRef.current) waiterGroupRef.current.visible = false;
      if (pass1GroupRef.current) pass1GroupRef.current.visible = false;
      if (pass2GroupRef.current) pass2GroupRef.current.visible = false;
      if (jonasHeldMugRef.current) jonasHeldMugRef.current.visible = false;
      if (reflHeldMugRef.current) reflHeldMugRef.current.visible = false;
      if (macroHandGroupRef.current) macroHandGroupRef.current.visible = false;
      if (jonasMugRef.current) {
        jonasMugRef.current.visible = true;
        jonasMugRef.current.position.set(0.36, 1.0025, 0.50);
        jonasMugRef.current.rotation.set(0, 0, 0);
      }
      if (reflMugRef.current) {
        reflMugRef.current.visible = true;
        reflMugRef.current.position.set(0.36, 1.0025, -0.50);
        reflMugRef.current.rotation.set(0, 0, 0);
      }

      // Deterministic floating cold dust motes
      if (dustGeoRef.current) {
        const pos = dustGeoRef.current.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < DUST_COUNT; i++) {
          const s = DUST_SEEDS[i];
          pos.setXYZ(
            i,
            s.x + Math.sin(t * s.sp + s.ph) * 0.22,
            s.y + Math.cos(t * s.sp * 0.7 + s.ph) * 0.14,
            s.z + Math.sin(t * s.sp * 0.5 + s.ph * 1.4) * 0.18
          );
        }
        pos.needsUpdate = true;
      }

      const camPos = new THREE.Vector3(0, 1.50, 1.5);
      const camLook = new THREE.Vector3(0, 1.46, -1.35);
      let camFov = 36;
      let camRoll = 0;
      let showJonas = true;
      let showRefl = true;

      let jonasX = 0.0;
      let jonasY = 0.0;
      let jonasZ = 1.42;
      let reflX = 0.0;
      let reflZ = -1.35;

      // Swap Reflection to JONAS_PALE_CFG ("становится белым как мел") at t >= B8.turns_pale!
      const usePale = t >= B8.turns_pale;
      const activeReflCard = usePale ? chars.reflPaleCard : chars.reflCard;
      if (reflPlaneRef.current) {
        reflPlaneRef.current.material = activeReflCard.mat;
      }

      if (inSpan(t, S8.a3_night_wide)) {
        // SHOT 20 (36.99..38.65s): Cold Night Bathroom Establishing (Wide 3/4)
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_night_wide));
        const [dx, dy] = handheld(t, 0.007);
        jonasX = -0.50;
        reflX = -0.04;
        camPos.set(lerp(-1.55, -1.38, p) + dx, 1.58 + dy, lerp(2.80, 2.52, p));
        camLook.set(-0.06, 1.32, 0.05);
        camFov = 48;
      } else if (inSpan(t, S8.a3_jonas_intent)) {
        // SHOT 21 (38.65..40.33s): Tight Determined CU on Jonas (40:12 mirrored clock + AVON!)
        showRefl = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_jonas_intent));
        const [dx, dy] = handheld(t, 0.006);
        camPos.set(lerp(0.08, 0.02, p) + dx, 1.47 + dy, lerp(-0.38, -0.18, p));
        camLook.set(-0.03, 1.44, 1.42);
        camFov = 36;
      } else if (inSpan(t, S8.a3_refl_raise)) {
        // SHOT 22 (40.33..41.80s): Inside Mirror — Reflection slowly raises right hand (21:04 + NOVA!)
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_refl_raise));
        const [dx, dy] = handheld(t, 0.007);
        camPos.set(lerp(-0.10, 0.02, p) + dx, 1.48 + dy, lerp(1.18, 0.88, p));
        camLook.set(0.08, 1.42, -1.35);
        camFov = 38;
      } else if (inSpan(t, S8.a3_refl_hand_cu)) {
        // SHOT 23 (41.80..43.06s): Tight Mirror CU on Reflection's raised hand & tense eyes
        showJonas = false;
        const p = CAM_CURVES.land(spanP(t, S8.a3_refl_hand_cu));
        const [dx, dy] = handheld(t, 0.006);
        camPos.set(0.14 + dx, 1.46 + dy, lerp(0.84, 0.56, p));
        camLook.set(0.16, 1.42, -1.35);
        camFov = 35;
      } else if (inSpan(t, S8.a3_clench_cu)) {
        // SHOT 24 (43.06..44.30s): Tight Front Shot on Jonas clenching fists rigid at sides!
        showRefl = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_clench_cu));
        const [dx, dy] = handheld(t, 0.008);
        camPos.set(lerp(-0.06, 0.0, p) + dx, 1.40 + dy, lerp(-0.55, -0.32, p));
        camLook.set(0.0, 1.36, 1.42);
        camFov = 38;
      } else if (inSpan(t, S8.a3_ots_standoff)) {
        // SHOT 25 (44.30..45.27s): Fast OTS Standoff — Jonas's arms DOWN vs Reflection's hand UP!
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_ots_standoff));
        const [dx, dy] = handheld(t, 0.008);
        jonasX = -0.74;
        jonasY = -0.18;
        jonasZ = 1.54;
        camPos.set(lerp(-0.46, -0.38, p) + dx, 1.50 + dy, lerp(2.44, 2.26, p));
        camLook.set(0.20, 1.38, -1.35);
        camFov = 44;
      } else if (inSpan(t, S8.a3_count_321)) {
        // SHOT 26 (45.27..46.95s): 3-Step Jump-Cut Punch-In on Jonas during "3 · 2 · 1"!
        showRefl = false;
        const jc = jumpCutPunchIn(t - S8.a3_count_321[0], [0.55, 1.10], [1.0, 1.18, 1.38]);
        const [dx, dy] = handheld(t, 0.009);
        camPos.set(0.02 + dx, 1.46 + dy, -0.30);
        camLook.set(-0.02, 1.44, 1.42);
        camFov = 38 / jc.zoom;
      } else if (inSpan(t, S8.a3_zero_broken)) {
        // SHOT 27 (46.95..48.35s): "0 ✕" RULE BROKEN! Low hero angle on Jonas's arm staying down + smirk!
        showRefl = false;
        const p = CAM_CURVES.land(spanP(t, S8.a3_zero_broken));
        const [dx, dy] = handheld(t, 0.007);
        camPos.set(0.14 + dx, 1.24 + dy, lerp(-0.56, -0.36, p));
        camLook.set(0.0, 1.36, 1.42);
        camFov = 40;
      } else if (inSpan(t, S8.a3_refl_freeze)) {
        // SHOT 28 (48.35..49.72s): Inside Mirror — Reflection freezes in shock as raised hand drops!
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_refl_freeze));
        const [dx, dy] = handheld(t, 0.008);
        camPos.set(0.04 + dx, 1.48 + dy, lerp(0.86, 0.56, p));
        camLook.set(0.02, 1.45, -1.35);
        camFov = 36;
      } else if (inSpan(t, S8.a3_smile_dies)) {
        // SHOT 29 (49.72..50.80s): Fast Cut — Jonas's triumphant smile instantly dies!
        showRefl = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_smile_dies));
        const [dx, dy] = handheld(t, 0.007);
        camPos.set(-0.04 + dx, 1.48 + dy, lerp(-0.34, -0.18, p));
        camLook.set(-0.02, 1.46, 1.42);
        camFov = 36;
      } else if (inSpan(t, S8.a3_refl_backs)) {
        // SHOT 30 (50.80..51.85s): Inside Mirror — Reflection stumbles backward away from sink!
        showJonas = false;
        const p = CAM_CURVES.land(spanP(t, S8.a3_refl_backs));
        const [dx, dy] = handheld(t, 0.011);
        reflZ = lerp(-1.35, -1.92, p);
        camPos.set(0.06 + dx, 1.50 + dy, 0.85);
        camLook.set(0.0, 1.44, reflZ);
        camFov = 38;
      } else if (inSpan(t, S8.a3_turns_pale)) {
        // SHOT 31 (51.85..53.65s): TURNS WHITE AS CHALK (JONAS_PALE_CFG!) — eerie push-in!
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_turns_pale));
        const [dx, dy] = handheld(t, 0.010);
        reflZ = -1.92;
        camPos.set(lerp(0.06, -0.02, p) + dx, 1.48 + dy, lerp(0.18, -0.18, p));
        camLook.set(0.0, 1.46, reflZ);
        camFov = 36;
        camRoll = lerp(0, 0.028, p);
      } else {
        // SHOT 32 (53.65..55.67s): Extreme Staring Close-Up — Pure Primal Terror Behind the Glass!
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a3_primal_stare));
        const [dx, dy] = handheld(t, 0.012);
        reflZ = -1.92;
        camPos.set(-0.02 + dx, 1.48 + dy, lerp(-0.18, -0.44, p));
        camLook.set(0.0, 1.47, reflZ);
        camFov = 34;
        camRoll = lerp(0.028, 0.052, p);
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);
      if (camRoll !== 0) camera.rotation.z += camRoll;
      if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
        (camera as THREE.PerspectiveCamera).fov = camFov;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }

      // Mirror glass sheen visible when looking INTO the mirror (hide when looking back at Jonas)
      if (mirrorSheenRef.current) {
        const lookingAtJonas = !showRefl;
        mirrorSheenRef.current.visible = !lookingAtJonas;
        (mirrorSheenRef.current.material as THREE.MeshBasicMaterial).opacity = lookingAtJonas ? 0 : 0.72;
      }

      // Act 3 Character Placement & Living Thriller Acting
      if (jonasGroupRef.current && jonasBillboardRef.current) {
        jonasGroupRef.current.visible = showJonas;
        jonasGroupRef.current.position.set(jonasX, jonasY, jonasZ);
        jonasBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        jonasBillboardRef.current.rotation.y = Math.atan2(camPos.x - jonasX, camPos.z - jonasZ);

        if (showJonas) {
          if (inSpan(t, S8.a3_ots_standoff)) {
            chars.jonasCard.update(
              composeCharMotion(
                { view: "back_three_quarter", facing: 1, expr: "neutral", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "nervous", 11)
              )
            );
          } else if (inSpan(t, S8.a3_night_wide)) {
            chars.jonasCard.update(
              composeCharMotion(
                { view: "back", expr: "suspicious", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "confident", 11),
                beatWeightShift(t - S8.a3_night_wide[0], -1, 1.5, 0.55)
              )
            );
          } else if (inSpan(t, S8.a3_jonas_intent)) {
            const lt = t - S8.a3_jonas_intent[0];
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: lt > 0.5 ? "angry_scowl" : "suspicious", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "confident", 11),
                beatLeanIn(lt - 0.15, 1.35, 1, 0.72)
              )
            );
          } else if (inSpan(t, S8.a3_clench_cu) || inSpan(t, S8.a3_count_321)) {
            const lt = t - S8.a3_clench_cu[0];
            chars.jonasCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "angry_scowl",
                  armPose: "idle",
                  tremble: inSpan(t, S8.a3_count_321) ? 0.55 : 0.30,
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 11),
                beatLeanIn(lt - 0.20, 1.4, 1, 0.50)
              )
            );
          } else if (inSpan(t, S8.a3_zero_broken)) {
            const lt = t - S8.a3_zero_broken[0];
            chars.jonasCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: lt > 0.35 ? "eager_grin" : "warm_smirk",
                  mouthOpen: lt > 0.35 ? 0.45 : 0.18,
                  armPose: "idle",
                  walkPhase: 0,
                },
                idlePersonality(t, "confident", 11),
                beatNod(lt - 0.25, 0.80, 0.65),
                beatWeightShift(lt, 1, 1.2, 0.60)
              )
            );
          } else {
            // a3_smile_dies
            const lt = t - S8.a3_smile_dies[0];
            chars.jonasCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: lt < 0.22 ? "warm_smirk" : "nervous",
                  mouthOpen: lt < 0.22 ? 0.15 : 0.0,
                  armPose: "idle",
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 11),
                beatDoubleBlink(lt - 0.18)
              )
            );
          }
        }
      }

      if (reflGroupRef.current && reflBillboardRef.current) {
        reflGroupRef.current.visible = showRefl;
        reflGroupRef.current.position.set(reflX, 0, reflZ);
        reflBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        reflBillboardRef.current.rotation.y = Math.atan2(camPos.x - reflX, camPos.z - reflZ);

        if (showRefl) {
          if (inSpan(t, S8.a3_night_wide)) {
            chars.reflCard.update(
              composeCharMotion(
                { view: "front", expr: "nervous", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "nervous", 29)
              )
            );
          } else if (inSpan(t, S8.a3_refl_raise)) {
            const lt = t - S8.a3_refl_raise[0];
            const raiseP = CAM_CURVES.heavy(clamp01((lt - 0.15) / 0.85));
            chars.reflCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "nervous",
                  armPose: "raise_right",
                  armOffsetR: [lerp(-24, 0, raiseP), lerp(74, -4, raiseP)],
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 29),
                beatWeightShift(lt, 1, 1.25, 0.45)
              )
            );
          } else if (inSpan(t, S8.a3_refl_hand_cu) || inSpan(t, S8.a3_ots_standoff)) {
            chars.reflCard.update(
              composeCharMotion(
                { view: "front", expr: "nervous", armPose: "raise_right", armOffsetR: [0, -4], walkPhase: 0 },
                idlePersonality(t, "nervous", 29)
              )
            );
          } else if (inSpan(t, S8.a3_refl_freeze)) {
            const lt = t - S8.a3_refl_freeze[0];
            const dropP = CAM_CURVES.heavy(clamp01((lt - 0.35) / 0.65));
            chars.reflCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "shock",
                  mouthOpen: lerp(0.18, 0.46, dropP),
                  armPose: "raise_right",
                  armOffsetR: [lerp(0, -18, dropP), lerp(-4, 62, dropP)],
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 29),
                beatDoubleTake(lt - 0.10, -1, 1.15, 0.78)
              )
            );
          } else if (inSpan(t, S8.a3_refl_backs)) {
            const lt = t - S8.a3_refl_backs[0];
            chars.reflCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "shock",
                  mouthOpen: 0.56,
                  armPose: "yank_back",
                  actionPhase: clamp01(lt / 0.65),
                  tremble: 0.55,
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 29),
                beatStartle(lt, 0.85, 0.95)
              )
            );
          } else {
            // a3_turns_pale & a3_primal_stare -> JONAS_PALE_CFG ("белым как мел")!
            const isStare = inSpan(t, S8.a3_primal_stare);
            const lt = t - (isStare ? S8.a3_primal_stare[0] : S8.a3_turns_pale[0]);
            activeReflCard.update(
              composeCharMotion(
                {
                  view: "front",
                  expr: "shock",
                  mouthOpen: isStare ? 0.68 : 0.48,
                  armPose: "idle",
                  tremble: isStare ? 0.90 : 0.60,
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 29),
                beatStartle(lt, 0.90, isStare ? 0.65 : 0.85)
              )
            );
          }
        }
      }
      return;
    }

    // =========================================================================
    // ACT 4 BRANCH (55.67 .. 74.55s): CRISIS, 3D HAMMER, WHIP-PAN & 1.05s SILENCE DROP!
    // =========================================================================
    if (isAct4) {
      const inSilence = t >= B8.silence_drop_start;
      setKlausMood("cold_shock");
      scene.background = new THREE.Color("#0b1220");
      if (!(scene.fog instanceof THREE.FogExp2)) {
        scene.fog = new THREE.FogExp2("#16263d", 0.034);
      } else {
        scene.fog.color.set("#16263d");
        scene.fog.density = 0.034;
      }

      if (mats.tileMorning.map !== screens.bathTileNight) {
        mats.tileMorning.map = screens.bathTileNight;
        mats.tileMorning.color.set("#94b2ce");
        mats.tileMorning.needsUpdate = true;
      }

      // Freeze colon solid during the 1.05s hard silence drop!
      const blinkColon = inSilence ? true : Math.floor(t * 2) % 2 === 0;
      screens.updateClocks("21:04", blinkColon, true);

      // Flickering cold light during crisis -> shifts to aggressive crimson glow on Shots 41–42!
      const crimsonMode = inSpan(t, S8.a4_jonas_crimson) || inSpan(t, S8.a4_clock_silence);
      const flk = inSilence ? 1.0 : Math.sin(t * 31.1) * Math.sin(t * 13.7) > 0.74 ? 0.72 : 1.0;

      if (dirLightRef.current) {
        dirLightRef.current.position.set(2.0, 4.6, 2.2);
        dirLightRef.current.intensity = (crimsonMode ? 0.75 : 0.98) * flk;
        dirLightRef.current.color.set(crimsonMode ? "#ff9ca6" : "#96c4ff");
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.intensity = (crimsonMode ? 0.36 : 0.48) * flk;
        hemiLightRef.current.color.set(crimsonMode ? "#7088c8" : "#66a2ff");
        hemiLightRef.current.groundColor.set("#1d283d");
      }
      if (bounceWarmRef.current) {
        bounceWarmRef.current.position.set(-0.35, 2.15, crimsonMode ? 2.65 : 0.55);
        bounceWarmRef.current.intensity = (crimsonMode ? 1.65 : 0.80) * flk;
        bounceWarmRef.current.color.set(crimsonMode ? "#ff2430" : "#8ac8ff");
      }
      if (bounceCoolRef.current) {
        bounceCoolRef.current.position.set(0, 2.55, -0.55);
        bounceCoolRef.current.intensity = 0.85 * flk;
        bounceCoolRef.current.color.set("#74bcff");
      }

      // Hide Act 1/2 props
      if (waiterGroupRef.current) waiterGroupRef.current.visible = false;
      if (pass1GroupRef.current) pass1GroupRef.current.visible = false;
      if (pass2GroupRef.current) pass2GroupRef.current.visible = false;
      if (jonasHeldMugRef.current) jonasHeldMugRef.current.visible = false;
      if (reflHeldMugRef.current) reflHeldMugRef.current.visible = false;
      if (macroHandGroupRef.current) macroHandGroupRef.current.visible = false;
      if (jonasMugRef.current) jonasMugRef.current.visible = true;
      if (reflMugRef.current) reflMugRef.current.visible = true;

      // Always keep Reflection in chalk-white JONAS_PALE_CFG throughout Act 4!
      if (reflPlaneRef.current) {
        reflPlaneRef.current.material = chars.reflPaleCard.mat;
      }

      const camPos = new THREE.Vector3(0, 1.50, 1.4);
      const camLook = new THREE.Vector3(0, 1.46, -1.35);
      let camFov = 36;
      let camRoll = 0;
      let showJonas = true;
      let showRefl = true;
      let showHammer = true;
      let hammerWindup = 0;

      let jonasX = 0.0;
      let jonasZ = 1.42;
      let reflX = 0.0;
      let reflZ = -1.65;

      if (inSpan(t, S8.a4_grab_hammer)) {
        // SHOT 33 (55.67..57.35s): Pale Reflection stumbles back & snatches heavy 3D hammer!
        showJonas = false;
        const p = CAM_CURVES.land(spanP(t, S8.a4_grab_hammer));
        const [dx, dy] = handheld(t, 0.012);
        reflX = lerp(0.0, 0.22, p);
        reflZ = lerp(-1.85, -1.55, p);
        camPos.set(0.18 + dx, 1.48 + dy, lerp(1.05, 0.65, p));
        camLook.set(reflX + 0.14, 1.42, reflZ);
        camFov = 40;
      } else if (inSpan(t, S8.a4_hammer_cu)) {
        // SHOT 34 (57.35..58.91s): Low Dramatic CU on Trembling Raised 3D Hammer (100% unclipped!)
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a4_hammer_cu));
        const [dx, dy] = handheld(t, 0.014);
        reflX = 0.06;
        reflZ = -1.45;
        camPos.set(0.28 + dx, 1.28 + dy, lerp(0.82, 0.48, p));
        camLook.set(0.20, 1.48, reflZ);
        camFov = 38;
        camRoll = -0.04;
      } else if (inSpan(t, S8.a4_silent_scream)) {
        // SHOT 35 (58.91..61.62s): Silent Scream Behind Glass ("ЧТО ТЫ ТАКОЕ?!")
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a4_silent_scream));
        const [dx, dy] = handheld(t, 0.015);
        reflZ = -1.35;
        camPos.set(0.02 + dx, 1.50 + dy, lerp(0.48, 0.12, p));
        camLook.set(0.04, 1.47, reflZ);
        camFov = 35;
        camRoll = -0.045;
      } else if (inSpan(t, S8.a4_hands_glass)) {
        // SHOT 36 (61.62..63.35s): Reverse Cut — Jonas lunges toward glass cleanly BEHIND vanity counter (zero table/faucet clipping!)
        showRefl = false;
        showHammer = false;
        const p = CAM_CURVES.land(spanP(t, S8.a4_hands_glass));
        const [dx, dy] = handheld(t, 0.012);
        jonasZ = lerp(1.38, 1.12, p);
        camPos.set(0.02 + dx, 1.64 + dy, lerp(-0.42, -0.58, p));
        camLook.set(0.0, 1.56, jonasZ);
        camFov = 36;
      } else if (inSpan(t, S8.a4_side_standoff)) {
        // SHOT 37 (63.35..64.90s): Wide Angled 3/4 Split — Jonas FACING the mirror (back_three_quarter) & cleanly clear of counter (z=1.14, zero clipping!)
        const p = CAM_CURVES.heavy(spanP(t, S8.a4_side_standoff));
        const [dx, dy] = handheld(t, 0.010);
        jonasX = -0.42;
        jonasZ = 1.14;
        reflX = 0.04;
        reflZ = -1.28;
        camPos.set(lerp(-1.56, -1.40, p) + dx, 1.62 + dy, lerp(2.58, 2.34, p));
        camLook.set(-0.04, 1.38, -0.10);
        camFov = 48;
      } else if (inSpan(t, S8.a4_hammer_windup)) {
        // SHOT 38 (64.90..66.35s): Reflection winds heavy 3D hammer HIGH overhead IN FRAME!
        showJonas = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a4_hammer_windup));
        hammerWindup = p;
        const [dx, dy] = handheld(t, 0.015);
        reflX = -0.06;
        reflZ = lerp(-1.35, -1.10, p);
        camPos.set(0.32 + dx, 1.52 + dy, lerp(1.16, 0.88, p));
        camLook.set(0.16, 1.60, reflZ);
        camFov = 44;
        camRoll = lerp(0.0, 0.055, p);
      } else if (inSpan(t, S8.a4_jonas_flinch)) {
        // SHOT 39 (66.35..67.69s): Tight Panic CU on Jonas recoiling from the glass!
        showRefl = false;
        showHammer = false;
        const p = CAM_CURVES.land(spanP(t, S8.a4_jonas_flinch));
        const [dx, dy] = handheld(t, 0.016);
        jonasZ = lerp(0.88, 1.46, p);
        camPos.set(-0.04 + dx, 1.46 + dy, -0.45);
        camLook.set(0.0, 1.45, jonasZ);
        camFov = 38;
        camRoll = -0.04;
      } else if (inSpan(t, S8.a4_whip_door)) {
        // SHOT 40 (67.69..70.47s): Whip-Pan Spin Toward Bathroom Door -> Crimson Wall Clock Burns Out!
        showRefl = false;
        showHammer = false;
        const p = CAM_CURVES.whip(spanP(t, S8.a4_whip_door));
        const [dx, dy] = handheld(t, 0.012);
        jonasX = 0.25;
        jonasZ = 1.65;
        camPos.set(lerp(-0.45, -0.18, p) + dx, lerp(1.52, 1.66, p) + dy, lerp(0.45, 0.85, p));
        camLook.set(lerp(0.65, -0.30, p), lerp(1.38, 2.02, p), 3.42);
        camFov = 44;
      } else if (inSpan(t, S8.a4_jonas_crimson)) {
        // SHOT 41 (70.47..72.15s): Jonas freezes bathed in crimson clock glow staring up at the wall!
        showRefl = false;
        showHammer = false;
        const p = CAM_CURVES.heavy(spanP(t, S8.a4_jonas_crimson));
        const [dx, dy] = handheld(t, 0.006);
        jonasX = 0.0;
        jonasZ = 1.42;
        camPos.set(0.06 + dx, 1.54 + dy, lerp(3.05, 2.82, p));
        camLook.set(0.0, 1.48, jonasZ);
        camFov = 34;
      } else {
        // SHOT 42 (72.15..74.55s): CRIMSON MIRRORED CLOCK MACRO (ALL 4 DIGITS UNCLIPPED!) + 1.05s HARD TOTAL SILENCE FREEZE!
        showJonas = false;
        showRefl = false;
        showHammer = false;
        const pushP = CAM_CURVES.heavy(
          clamp01((t - S8.a4_clock_silence[0]) / Math.max(0.1, B8.silence_drop_start - S8.a4_clock_silence[0]))
        );
        const [dx, dy] = inSilence ? [0, 0] : handheld(t, 0.004);
        camPos.set(-0.44 + dx, 2.22 + dy, lerp(1.18, 1.56, pushP));
        camLook.set(-0.44, 2.22, 3.42);
        camFov = 34;
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);
      if (camRoll !== 0) camera.rotation.z += camRoll;
      if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
        (camera as THREE.PerspectiveCamera).fov = camFov;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }

      if (mirrorSheenRef.current) {
        const lookingIntoMirror = showRefl;
        mirrorSheenRef.current.visible = lookingIntoMirror;
        (mirrorSheenRef.current.material as THREE.MeshBasicMaterial).opacity = lookingIntoMirror ? 0.72 : 0;
      }

      // Position & animate Jonas
      if (jonasGroupRef.current && jonasBillboardRef.current) {
        jonasGroupRef.current.visible = showJonas;
        jonasGroupRef.current.position.set(jonasX, 0, jonasZ);
        jonasBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        jonasBillboardRef.current.rotation.y = Math.atan2(camPos.x - jonasX, camPos.z - jonasZ);

        if (showJonas) {
          if (inSpan(t, S8.a4_whip_door)) {
            chars.jonasCard.update(
              composeCharMotion(
                { view: "back_three_quarter", facing: -1, expr: "shock", armPose: "idle", walkPhase: 0 },
                idlePersonality(t, "nervous", 11)
              )
            );
          } else if (inSpan(t, S8.a4_hands_glass) || inSpan(t, S8.a4_side_standoff)) {
            const lt = t - S8.a4_hands_glass[0];
            const isSide = inSpan(t, S8.a4_side_standoff);
            chars.jonasCard.update(
              composeCharMotion(
                {
                  // When Reflection faces us in the mirror, foreground Jonas stands with his BACK directly to the viewer!
                  view: isSide ? "back" : "front",
                  facing: 1,
                  expr: "sad_plead",
                  mouthOpen: 0.65,
                  armPose: isSide ? "plead" : "shove_both",
                  actionPhase: isSide ? 0.55 : 0.78,
                  tremble: 0.50,
                  walkPhase: 0,
                },
                idlePersonality(t, "nervous", 11),
                beatLeanIn(lt, 1.2, isSide ? -1 : 1, 0.75)
              )
            );
          } else if (inSpan(t, S8.a4_jonas_flinch)) {
            const lt = t - S8.a4_jonas_flinch[0];
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: "shock", mouthOpen: 0.76, armPose: "yank_back", actionPhase: clamp01(lt / 0.5), tremble: 0.75, walkPhase: 0 },
                idlePersonality(t, "nervous", 11),
                beatStartle(lt, 0.85, 1.0)
              )
            );
          } else {
            // a4_jonas_crimson: frozen dead staring UP at the backwards red wall clock!
            const lt = t - S8.a4_jonas_crimson[0];
            const gaze = eyeSaccade(lt, [
              { t: 0.0, x: 0.15, y: -0.10 },
              { t: 0.25, x: -0.05, y: -0.35 },
            ]);
            chars.jonasCard.update(
              composeCharMotion(
                { view: "front", expr: "shock", mouthOpen: 0.34, armPose: "idle", walkPhase: 0, ...gaze },
                idlePersonality(t, "frozen", 11)
              )
            );
          }
        }
      }

      // Position & animate Pale Reflection Jonas + Grip-Locked 3D Forged Hammer!
      const isGrab = inSpan(t, S8.a4_grab_hammer);
      const isScream = inSpan(t, S8.a4_silent_scream);
      const isWind = inSpan(t, S8.a4_hammer_windup);
      const grabP = isGrab ? CAM_CURVES.land(spanP(t, S8.a4_grab_hammer)) : 1;
      const a4Rx = isGrab
        ? lerp(-34, -18, grabP)
        : isWind
          ? lerp(-18, -28, hammerWindup)
          : -18;
      const a4Ry = isGrab
        ? lerp(58, -4, grabP)
        : isWind
          ? lerp(-4, -56, hammerWindup)
          : -4;

      if (reflGroupRef.current && reflBillboardRef.current) {
        reflGroupRef.current.visible = showRefl;
        reflGroupRef.current.position.set(reflX, 0, reflZ);
        reflBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
        reflBillboardRef.current.rotation.y = Math.atan2(camPos.x - reflX, camPos.z - reflZ);

        if (showRefl) {
          chars.reflPaleCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: isScream || isWind ? "furious_shout" : "shock",
                mouthOpen: isScream ? 0.90 : isWind ? 0.82 : 0.58,
                armPose: "raise_right",
                armOffsetR: [a4Rx, a4Ry],
                tremble: isWind ? 0.95 : 0.75,
                walkPhase: 0,
              },
              idlePersonality(t, "nervous", 29)
            )
          );
        }
      }

      if (reflHammerRef.current) {
        reflHammerRef.current.visible = showRefl && showHammer;
        if (showRefl && showHammer) {
          // Lock hammer rubber grip pivot (0,0,0) solidly into Reflection's right fist;
          // aim striking face straight toward the mirror glass (+Z via rotY ~ 1.32), ZERO tremor lines!
          const handX = 520 + a4Rx;
          const handY = 372 + a4Ry;
          reflHammerRef.current.position.set(
            (handX - 300) * pxToM - 0.022,
            (500 - handY) * pxToM - 0.015,
            0.055
          );
          reflHammerRef.current.rotation.set(
            isWind ? lerp(0.14, -0.78, hammerWindup) : isGrab ? lerp(0.45, 0.14, grabP) : 0.14,
            1.32,
            isGrab ? lerp(-0.20, 0.06, grabP) : lerp(0.06, 0.14, hammerWindup)
          );
          updateHammerTremor(false, 0);
        }
      }
      return;
    }

    // Hide hammer outside Act 4–5
    if (reflHammerRef.current) reflHammerRef.current.visible = false;

    // 0-3s Scroll-Stopping Hook Pop: crisper directional sun key, deeper background tile contrast & luminous specular lift!
    const hookPop = 1 - clamp01((t - 2.85) / 0.45);
    if (mats.tileMorning.map !== screens.bathTileMorning) {
      mats.tileMorning.map = screens.bathTileMorning;
      mats.tileMorning.needsUpdate = true;
    }
    mats.tileMorning.color.set(hookPop > 0.01 ? "#cde0ec" : "#e6f0f5");
    if (reflPlaneRef.current && reflPlaneRef.current.material !== chars.reflCard.mat) {
      reflPlaneRef.current.material = chars.reflCard.mat;
    }

    // Hide Act 2 side cast during Act 1
    if (waiterGroupRef.current) waiterGroupRef.current.visible = false;
    if (pass1GroupRef.current) pass1GroupRef.current.visible = false;
    if (pass2GroupRef.current) pass2GroupRef.current.visible = false;

    // 1. Sync Klaus HD-2D morning bathroom lighting mood & atmospheric fog
    setKlausMood("living_room");
    scene.background = new THREE.Color("#263447");
    if (!(scene.fog instanceof THREE.FogExp2)) {
      scene.fog = new THREE.FogExp2("#c6dae6", 0.022);
    } else {
      scene.fog.color.set("#c6dae6");
      scene.fog.density = 0.022;
    }

    // Update digital LED clocks (blinking colon every 0.5s!)
    const blinkColon = Math.floor(t * 2) % 2 === 0;
    screens.updateClocks("07:08", blinkColon, false);

    // Deterministic floating morning dust motes
    if (dustGeoRef.current) {
      const pos = dustGeoRef.current.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        const s = DUST_SEEDS[i];
        pos.setXYZ(
          i,
          s.x + Math.sin(t * s.sp + s.ph) * 0.22,
          s.y + Math.cos(t * s.sp * 0.7 + s.ph) * 0.14,
          s.z + Math.sin(t * s.sp * 0.5 + s.ph * 1.4) * 0.18
        );
      }
      pos.needsUpdate = true;
    }

    // Light rig calibration (warm vanity glow + crisp morning window directional key + 0-3s Hook Pop boost!)
    if (dirLightRef.current) {
      dirLightRef.current.position.set(3.2, 5.2, 2.8);
      dirLightRef.current.intensity = lerp(1.65, 2.25, hookPop);
      dirLightRef.current.color.set(hookPop > 0.1 ? "#ffefd0" : "#fff4e0");
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = lerp(0.82, 0.60, hookPop);
      hemiLightRef.current.color.set("#b6dcff");
      hemiLightRef.current.groundColor.set("#d9a97c");
    }
    if (bounceWarmRef.current) {
      bounceWarmRef.current.position.set(0, 2.55, 0.55);
      bounceWarmRef.current.intensity = lerp(0.95, 1.38, hookPop);
      bounceWarmRef.current.color.set("#ffd99c");
    }
    if (bounceCoolRef.current) {
      bounceCoolRef.current.position.set(0, 2.55, -0.55);
      bounceCoolRef.current.intensity = lerp(0.95, 1.35, hookPop);
      bounceCoolRef.current.color.set("#d4f2ff");
    }

    // =========================================================================
    // 2. CAMERA CHOREOGRAPHY — ACT 1 (8 Crisp Shots, 0.00 .. 12.36s)
    // =========================================================================
    const camPos = new THREE.Vector3(0, 1.50, 1.6);
    const camLook = new THREE.Vector3(0, 1.48, -1.3);
    let camFov = 36;
    let camRoll = 0;

    // Default visibility
    let showJonas = true;
    let showRefl = true;
    let showMacroHand = false;

    if (inSpan(t, S8.a1_hook_punch)) {
      // SHOT 1 (0.00..1.45s): 3-Step Jump-Cut Punch-In on Reflection inside mirror!
      showJonas = false;
      const jc = jumpCutPunchIn(t - S8.a1_hook_punch[0], [0.50, 0.98], [1.0, 1.24, 1.48]);
      const [dx, dy] = handheld(t, 0.007);
      camPos.set(0.08 + dx, 1.50 + dy, 1.55);
      camLook.set(0.06, 1.46, -1.35);
      camFov = 46 / jc.zoom;
    } else if (inSpan(t, S8.a1_ots_lag)) {
      // SHOT 2 (1.45..2.95s): Angled 3/4 OTS — Jonas tucked cleanly in lower-left corner, Reflection + 07:08 + untouched mug 100% open!
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_ots_lag));
      const [dx, dy] = handheld(t, 0.006);
      camPos.set(lerp(-0.46, -0.38, p) + dx, lerp(1.52, 1.48, p) + dy, lerp(2.48, 2.28, p));
      camLook.set(lerp(0.24, 0.20, p), 1.36, -1.35);
      camFov = 44;
    } else if (inSpan(t, S8.a1_jonas_freeze)) {
      // SHOT 3 (2.95..4.89s): Tight Front CU on Jonas freezing + mirrored NOVA + mirrored 80:Γ0 clock cleanly above hair!
      showRefl = false;
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_jonas_freeze));
      const [dx, dy] = handheld(t, 0.006);
      camPos.set(lerp(0.10, 0.04, p) + dx, lerp(1.48, 1.46, p) + dy, lerp(-0.42, -0.24, p));
      camLook.set(-0.04, 1.42, 1.42);
      camFov = 38;
    } else if (inSpan(t, S8.a1_mirror_reach)) {
      // SHOT 4 (4.89..6.25s): Inside-Mirror Medium CU — Reflection calmly lifts mug!
      showJonas = false;
      const p = CAM_CURVES.land(spanP(t, S8.a1_mirror_reach));
      const [dx, dy] = handheld(t, 0.007);
      camPos.set(lerp(-0.14, 0.04, p) + dx, lerp(1.48, 1.44, p) + dy, lerp(1.24, 0.94, p));
      camLook.set(0.10, 1.40, -1.35);
      camFov = 41;
    } else if (inSpan(t, S8.a1_mug_macro)) {
      // SHOT 5 (6.25..7.55s): Low Marble Counter Macro — Centered on terracotta mug + stylized reaching hand!
      showJonas = false;
      showRefl = false;
      showMacroHand = true;
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_mug_macro));
      const [dx, dy] = handheld(t, 0.004);
      camPos.set(lerp(0.22, 0.28, p) + dx, lerp(1.24, 1.21, p) + dy, lerp(1.52, 1.36, p));
      camLook.set(0.36, 1.03, 0.48);
      camFov = 42;
      camRoll = -0.025;
    } else if (inSpan(t, S8.a1_bath_wide)) {
      // SHOT 6 (7.55..8.95s): Wide Angled 3/4 Bathroom — BOTH Reflection (left) & Jonas + full lifted terracotta mug (right) 100% in frame!
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_bath_wide));
      const [dx, dy] = handheld(t, 0.007);
      camPos.set(lerp(-1.68, -1.54, p) + dx, lerp(1.56, 1.52, p) + dy, lerp(3.52, 3.26, p));
      camLook.set(0.21, 1.26, 0.15);
      camFov = 50;
    } else if (inSpan(t, S8.a1_jonas_blink)) {
      // SHOT 7 (8.95..10.65s): Tight CU on Jonas double-blink shock + mirrored 80:Γ0 clock behind!
      showRefl = false;
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_jonas_blink));
      const [dx, dy] = handheld(t, 0.005);
      camPos.set(lerp(-0.04, 0.02, p) + dx, 1.48 + dy, lerp(-0.34, -0.18, p));
      camLook.set(-0.03, 1.44, 1.42);
      camFov = 37;
    } else {
      // SHOT 8 (10.65..12.36s): Tight Eerie Mirror CU — Reflection ALREADY calmly smiling (+ 07:08 clock)!
      showJonas = false;
      const p = CAM_CURVES.heavy(spanP(t, S8.a1_eerie_smile));
      const [dx, dy] = handheld(t, 0.005);
      camPos.set(lerp(0.06, -0.02, p) + dx, 1.50 + dy, lerp(0.76, 0.46, p));
      camLook.set(0.0, 1.45, -1.35);
      camFov = 37;
    }

    camera.position.copy(camPos);
    camera.lookAt(camLook);
    if (camRoll !== 0) camera.rotation.z += camRoll;
    if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
      (camera as THREE.PerspectiveCamera).fov = camFov;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }

    // Subtle specular sheen drift across mirror glass
    if (mirrorSheenRef.current) {
      mirrorSheenRef.current.visible = !inSpan(t, S8.a1_mug_macro);
      // Lower glass opacity slightly when camera looks FROM mirror toward Jonas (Shots 3 & 7)
      const mat = mirrorSheenRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = inSpan(t, S8.a1_jonas_freeze) || inSpan(t, S8.a1_jonas_blink) ? 0.0 : 0.72;
    }

    // =========================================================================
    // 3. ANIMATED PROPS — MUGS, DRIPPING WATER DROP & MACRO HAND
    // =========================================================================
    // Dripping water drop cycle (every 1.25s, synced cleanly in Shot 5!)
    if (dropRef.current && rippleRef.current) {
      const cyc = (t + 0.35) % 1.25;
      if (cyc < 0.38) {
        const dp = cyc / 0.38;
        dropRef.current.visible = true;
        dropRef.current.position.set(-0.14, lerp(1.14, 0.98, dp * dp), 0.32);
        dropRef.current.scale.set(0.85, 1.0 + dp * 0.55, 0.85);
        rippleRef.current.visible = false;
      } else if (cyc < 0.95) {
        const rp = (cyc - 0.38) / 0.57;
        dropRef.current.visible = false;
        rippleRef.current.visible = true;
        const sc = 0.6 + rp * 2.8;
        rippleRef.current.scale.set(sc, sc, 1);
        (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - rp) * 0.58;
      } else {
        dropRef.current.visible = false;
        rippleRef.current.visible = false;
      }
    }

    // Mug animation — Reflection is ALWAYS 3 seconds ahead of Jonas!
    // Held mugs are now drawn natively inside `reflCard` & `jonasCard` via our 2.5D Hand & Contact Contract (`armPose: "hold_mug"`)!
    const reflHoldsMug =
      t < S8.a1_jonas_freeze[0] ||
      (t >= 5.10 && t < 7.90);
    const jonasHoldsMug = t >= 7.38 && t < 9.05;

    if (reflMugRef.current) {
      reflMugRef.current.visible = !reflHoldsMug;
      if (t >= 7.80 && t < 8.40) {
        const sp = CAM_CURVES.land((t - 7.80) / 0.60);
        reflMugRef.current.visible = true;
        reflMugRef.current.position.set(0.36, lerp(1.22, 1.00, sp), -0.50);
      } else {
        reflMugRef.current.position.set(0.36, 1.00, -0.50);
      }
    }

    // Shot 5 Macro (6.25..7.55s): Clean 2D sleeve sliding BEHIND the handleless 3D cup -> cup attaches & lifts!
    const macroYaw = Math.atan2(camPos.x - 0.36, camPos.z - 0.50);
    const macroReachP = showMacroHand ? CAM_CURVES.heavy(clamp01((t - 6.84) / 0.34)) : 0;
    const macroLiftP = showMacroHand ? CAM_CURVES.land(clamp01((t - 7.22) / 0.32)) : 0;
    const macroTilt = macroLiftP * 0.08;

    if (jonasMugRef.current) {
      jonasMugRef.current.visible = showMacroHand || !jonasHoldsMug;
      if (showMacroHand) {
        const pxToM = 0.64 / 600;
        const liftDx = macroLiftP * 14 * pxToM;
        const liftDy = macroLiftP * 54 * pxToM;
        jonasMugRef.current.position.set(
          0.36 + Math.cos(macroYaw) * liftDx,
          1.0025 + liftDy,
          0.50 - Math.sin(macroYaw) * liftDx
        );
        jonasMugRef.current.rotation.set(0, macroYaw, -macroTilt);
      } else {
        jonasMugRef.current.position.set(0.36, 1.0025, 0.50);
        jonasMugRef.current.rotation.set(0, 0, 0);
      }
    }

    if (macroHandGroupRef.current) {
      macroHandGroupRef.current.visible = showMacroHand;
      if (showMacroHand) {
        macroHandGroupRef.current.position.set(0.36, 1.0025, 0.50);
        macroHandGroupRef.current.rotation.set(0, macroYaw, 0);
        // Draw ONLY the clean 2D sleeve + simple hand tucked BEHIND the 3D cup (zero fingers!)
        const b = chars.macroBack;
        b.ctx.setTransform(1, 0, 0, 1, 0, 0);
        b.ctx.clearRect(0, 0, b.canvas.width, b.canvas.height);
        b.ctx.setTransform(2, 0, 0, 2, 0, 0);
        drawMacroMugReach(b.ctx, {
          reachP: macroReachP,
          grip: 0,
          liftP: macroLiftP,
          steamPhase: t,
          sleeveColor: JONAS_CFG.topColor,
          skinColor: JONAS_CFG.skin,
          mugColor: "#c96242",
          layer: "back_hand",
        });
        b.tex.needsUpdate = true;
      }
    }

    // Helper: mounts the handleless 3D cup cleanly IN FRONT of the 2D sleeve/hand so the hand tucks invisibly behind it!
    const syncHeld3DMug = (
      mugGrp: THREE.Group | null,
      active: boolean,
      mugX: number,
      mugY: number,
      tilt: number
    ) => {
      if (!mugGrp) return;
      mugGrp.visible = active;
      if (!active) return;
      const pxToM = CHAR_H / 1000;
      // Shift cup slightly toward wrist (-32 px) so the 3D cup body cleanly hides the tucked hand behind it!
      mugGrp.position.set((mugX - 300 - 32) * pxToM, (500 - mugY) * pxToM, 0.045);
      mugGrp.rotation.set(0, 0, -tilt);
    };

    // =========================================================================
    // 4. CHARACTER PLACEMENT & RESTRAINED LIVING ACTING (Disney 12 Principles)
    // =========================================================================
    const jonasX = inSpan(t, S8.a1_ots_lag) ? -0.76 : inSpan(t, S8.a1_bath_wide) ? -0.48 : 0.0;
    const jonasY = inSpan(t, S8.a1_ots_lag) ? -0.18 : 0.0;
    const jonasZ = inSpan(t, S8.a1_ots_lag) ? 1.54 : 1.42;
    const reflX = inSpan(t, S8.a1_bath_wide) ? -0.04 : 0.0;
    const reflZ = -1.35;

    let jonas3DMug: { x: number; y: number; tilt: number; grip: number } | null = null;
    let refl3DMug: { x: number; y: number; tilt: number; grip: number } | null = null;

    if (jonasGroupRef.current && jonasBillboardRef.current) {
      jonasGroupRef.current.visible = showJonas;
      jonasGroupRef.current.position.set(jonasX, jonasY, jonasZ);
      jonasBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
      // Y-axis billboard facing active camera (moves both 2D character & child 3D mug together!)
      jonasBillboardRef.current.rotation.y = Math.atan2(camPos.x - jonasX, camPos.z - jonasZ);

      if (showJonas) {
        if (inSpan(t, S8.a1_ots_lag)) {
          // Shot 2 OTS: Jonas breathes nervously with subtle weight shift & shoulder micro-motion
          const localT = t - S8.a1_ots_lag[0];
          chars.jonasCard.update(
            composeCharMotion(
              {
                view: "back_three_quarter",
                facing: 1,
                expr: "neutral",
                armPose: "idle",
                walkPhase: 0,
              },
              idlePersonality(t, "nervous", 11),
              beatWeightShift(localT, -1, 1.4, 0.65)
            )
          );
        } else if (inSpan(t, S8.a1_jonas_freeze)) {
          // Shot 3: Tight CU — startle + double-take + crisp eye saccade down to counter and back up!
          const localT = t - S8.a1_jonas_freeze[0];
          const dtLayer = beatDoubleTake(localT - 0.10, 1, 1.35, 0.85);
          const wsLayer = beatWeightShift(localT - 0.35, 1, 1.45, 0.55);
          const gaze = eyeSaccade(localT, [
            { t: 0.0, x: 0.0, y: 0.0 },
            { t: 0.50, x: 0.22, y: 0.36 },
            { t: 1.05, x: -0.06, y: 0.0 },
            { t: 1.55, x: 0.0, y: 0.02 },
          ]);
          chars.jonasCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: localT < 0.22 ? "neutral" : "shock",
                mouthOpen: localT < 0.22 ? 0.0 : lerp(0.18, 0.40, CAM_CURVES.land(clamp01((localT - 0.22) / 0.35))),
                armPose: "idle",
                walkPhase: 0,
                ...gaze,
              },
              idlePersonality(t, "nervous", 11),
              dtLayer,
              wsLayer
            )
          );
        } else if (inSpan(t, S8.a1_bath_wide)) {
          // Shot 6: Wide 3/4 — Jonas lifts REAL 3D mug inside 2D IK hand 3s LATE (keeps AVON 100% open!)
          const localT = t - S8.a1_bath_wide[0];
          const liftP = CAM_CURVES.heavy(clamp01(localT / 0.58));
          const mugArcX = lerp(552, 548, liftP) + Math.sin(liftP * Math.PI) * 10;
          const mugArcY = lerp(496, 396, liftP);
          const mugTilt = lerp(0.04, -0.14, liftP);
          jonas3DMug = { x: mugArcX, y: mugArcY, tilt: mugTilt, grip: 1 };
          chars.jonasCard.update(
            composeCharMotion(
              {
                view: "three_quarter",
                facing: 1,
                expr: "shock",
                mouthOpen: lerp(0.18, 0.34, liftP),
                armPose: "hold_mug",
                mugState: {
                  x: mugArcX,
                  y: mugArcY,
                  tilt: mugTilt,
                  grip: 1,
                  attach: 1,
                  handSide: "far",
                  hideMug: true,
                },
                walkPhase: 0,
              },
              idlePersonality(t, "nervous", 11),
              beatStartle(localT, 0.85, 0.55),
              beatWeightShift(localT - 0.20, -1, 1.15, 0.45)
            )
          );
        } else {
          // Shot 7 (a1_jonas_blink): Tight CU — double-blink shock + lean-in toward mirror + nervous eye glance!
          const localT = t - S8.a1_jonas_blink[0];
          const dblBlink = beatDoubleBlink(localT - 0.22);
          const lean = beatLeanIn(localT - 0.15, 1.35, 1, 0.72);
          const gaze = eyeSaccade(localT, [
            { t: 0.0, x: 0.0, y: 0.0 },
            { t: 0.72, x: 0.14, y: -0.08 },
            { t: 1.22, x: 0.0, y: 0.0 },
          ]);
          chars.jonasCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: "shock",
                mouthOpen: lerp(0.16, 0.36, CAM_CURVES.heavy(clamp01((localT - 0.45) / 0.65))),
                armPose: "idle",
                walkPhase: 0,
                ...gaze,
              },
              idlePersonality(t, "nervous", 11),
              dblBlink,
              lean
            )
          );
        }
      }
    }

    if (reflGroupRef.current && reflBillboardRef.current) {
      reflGroupRef.current.visible = showRefl;
      reflGroupRef.current.position.set(reflX, 0, reflZ);
      reflBillboardRef.current.position.set(0, CHAR_H * 0.46, 0);
      reflBillboardRef.current.rotation.y = Math.atan2(camPos.x - reflX, camPos.z - reflZ);

      if (showRefl) {
        if (inSpan(t, S8.a1_hook_punch)) {
          // Shot 1 Hook: Reflection holds/sips REAL 3D terracotta mug inside 2D IK hand (NOVA 100% open!)
          const localT = t - S8.a1_hook_punch[0];
          const sipArc = Math.sin(clamp01(localT / 1.35) * Math.PI);
          const mugX = lerp(552, 546, sipArc);
          const mugY = lerp(408, 386, sipArc);
          const mugTilt = -0.08 - sipArc * 0.12;
          refl3DMug = { x: mugX, y: mugY, tilt: mugTilt, grip: 1 };
          const gaze = eyeSaccade(localT, [
            { t: 0.0, x: 0.12, y: 0.08 },
            { t: 0.35, x: 0.0, y: 0.0 },
          ]);
          chars.reflCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: "warm_smirk",
                mouthOpen: 0.18 + sipArc * 0.14,
                armPose: "hold_mug",
                mugState: {
                  x: mugX,
                  y: mugY,
                  tilt: mugTilt,
                  grip: 1,
                  attach: 1,
                  handSide: "far",
                  hideMug: true,
                },
                walkPhase: 0,
                ...gaze,
              },
              idlePersonality(t, "calm", 29),
              beatNod(localT - 0.25, 0.85, 0.65),
              beatWeightShift(localT, 1, 1.40, 0.45)
            )
          );
        } else if (inSpan(t, S8.a1_ots_lag)) {
          // Shot 2 OTS: Reflection gently lowers REAL 3D held mug inside 2D IK hand
          const localT = t - S8.a1_ots_lag[0];
          const lowerP = CAM_CURVES.heavy(clamp01(localT / 1.35));
          const mugX = lerp(548, 554, lowerP);
          const mugY = lerp(396, 476, lowerP);
          const mugTilt = lerp(-0.12, -0.02, lowerP);
          refl3DMug = { x: mugX, y: mugY, tilt: mugTilt, grip: 1 };
          chars.reflCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: "warm_smirk",
                mouthOpen: 0.16,
                armPose: "hold_mug",
                mugState: {
                  x: mugX,
                  y: mugY,
                  tilt: mugTilt,
                  grip: 1,
                  attach: 1,
                  handSide: "far",
                  hideMug: true,
                },
                walkPhase: 0,
              },
              idlePersonality(t, "calm", 29),
              beatHeadTurnArc(localT - 0.15, 0, -1, 0.90, true, 0.45),
              beatWeightShift(localT, -1, 1.40, 0.50)
            )
          );
        } else if (inSpan(t, S8.a1_mirror_reach)) {
          // Shot 4: Reflection reaches & lifts REAL 3D mug inside 2D IK hand + curled front fingers!
          const localT = t - S8.a1_mirror_reach[0];
          const gripP = CAM_CURVES.land(clamp01((localT - 0.06) / 0.18));
          const liftP = CAM_CURVES.heavy(clamp01((localT - 0.20) / 0.62));
          const mugX = lerp(554, 548, liftP) + Math.sin(liftP * Math.PI) * 8;
          const mugY = lerp(494, 396, liftP);
          const mugTilt = lerp(0.0, -0.14, liftP);
          refl3DMug = { x: mugX, y: mugY, tilt: mugTilt, grip: gripP };
          chars.reflCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: localT > 0.42 ? "warm_smirk" : "neutral",
                mouthOpen: localT > 0.42 ? 0.18 : 0.0,
                armPose: "hold_mug",
                mugState: {
                  x: mugX,
                  y: mugY,
                  tilt: mugTilt,
                  grip: gripP,
                  attach: 1,
                  handSide: "far",
                  hideMug: true,
                },
                walkPhase: 0,
              },
              idlePersonality(t, "calm", 29),
              beatNod(localT - 0.52, 0.72, 0.55),
              beatWeightShift(localT, 1, 1.30, 0.45)
            )
          );
        } else if (inSpan(t, S8.a1_bath_wide)) {
          // Shot 6: Wide 3/4 — Reflection already set mug down, calmly shifts weight & tilts head watching Jonas!
          const localT = t - S8.a1_bath_wide[0];
          chars.reflCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: "warm_smirk",
                mouthOpen: 0.14,
                armPose: "idle",
                walkPhase: 0,
              },
              idlePersonality(t, "calm", 29),
              beatHeadTurnArc(localT - 0.10, 0, 1, 0.85, false, 0.50),
              beatWeightShift(localT, 1, 1.35, 0.65)
            )
          );
        } else {
          // Shot 8 (a1_eerie_smile): Tight eerie mirror CU — deliberate head tilt + slow lean-in + blooming smile!
          const localT = t - S8.a1_eerie_smile[0];
          const tilt = beatHeadTurnArc(localT - 0.18, 0, 1, 0.75, true, 0.65);
          const lean = beatLeanIn(localT - 0.25, 1.35, 1, 0.62);
          chars.reflCard.update(
            composeCharMotion(
              {
                view: "front",
                expr: localT > 0.42 ? "happy_relief" : "warm_smirk",
                mouthOpen: lerp(0.15, 0.64, CAM_CURVES.heavy(clamp01((localT - 0.32) / 0.72))),
                armPose: "idle",
                walkPhase: 0,
              },
              idlePersonality(t, "calm", 29),
              tilt,
              lean
            )
          );
        }
      }
    }

    syncHeld3DMug(
      jonasHeldMugRef.current,
      showJonas && jonas3DMug !== null,
      jonas3DMug?.x ?? 550,
      jonas3DMug?.y ?? 420,
      jonas3DMug?.tilt ?? 0
    );
    syncHeld3DMug(
      reflHeldMugRef.current,
      showRefl && refl3DMug !== null,
      refl3DMug?.x ?? 550,
      refl3DMug?.y ?? 420,
      refl3DMug?.tilt ?? 0
    );
  });

  return (
    <>
      {/* GPU-Safe Klaus 3-Point + Fake-GI Lighting (ONLY directionalLight casts shadows!) */}
      <directionalLight
        ref={dirLightRef}
        position={[3.2, 5.2, 2.8]}
        intensity={1.65}
        color="#fff4e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-1.5}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
      />
      <hemisphereLight ref={hemiLightRef} args={["#b6dcff", "#d9a97c", 0.82]} />
      <pointLight ref={bounceWarmRef} position={[0, 2.55, 0.55]} intensity={0.95} distance={6.5} decay={2} color="#ffd99c" />
      <pointLight ref={bounceCoolRef} position={[0, 2.55, -0.55]} intensity={0.95} distance={6.5} decay={2} color="#c8ecff" />

      {/* =====================================================================
          ACT 1 & ACTS 3–5: PHYSICAL TWO-ROOM BATHROOM MIRROR ARCHITECTURE (z = 0)
         ===================================================================== */}
      <group visible={isBath}>
        {/* Shared checkerboard ceramic floor spanning both rooms */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow>
          <planeGeometry args={[4.6, 7.2]} />
        </mesh>
        {/* Shared ceiling */}
        <mesh position={[0, 3.85, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceiling}>
          <planeGeometry args={[4.6, 7.2]} />
        </mesh>
        {/* Left & Right tiled side walls spanning both rooms */}
        <mesh position={[-2.25, 1.95, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.tileMorning} receiveShadow>
          <planeGeometry args={[7.2, 3.9]} />
        </mesh>
        <mesh position={[2.25, 1.95, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.tileMorning} receiveShadow>
          <planeGeometry args={[7.2, 3.9]} />
        </mesh>

        {/* Center Partition Wall at z = 0 WITH TRUE CUTOUT FOR THE MIRROR (x=-1.22..+1.22, y=1.04..2.74) */}
        {/* Lower wall under mirror (y: 0..1.00, z: -0.04..+0.04 — zero overlap with counter!) */}
        <mesh position={[0, 0.50, 0]} material={mats.tileMorning} receiveShadow>
          <boxGeometry args={[4.55, 1.00, 0.08]} />
        </mesh>
        {/* Upper wall above mirror */}
        <mesh position={[0, 3.30, 0]} material={mats.tileMorning} receiveShadow>
          <boxGeometry args={[4.55, 1.12, 0.10]} />
        </mesh>
        {/* Left & Right wall pillars flanking mirror */}
        <mesh position={[-1.74, 1.89, 0]} material={mats.tileMorning} receiveShadow>
          <boxGeometry args={[1.04, 1.72, 0.10]} />
        </mesh>
        <mesh position={[1.74, 1.89, 0]} material={mats.tileMorning} receiveShadow>
          <boxGeometry args={[1.04, 1.72, 0.10]} />
        </mesh>

        {/* Sculpted Walnut & Brass Mirror Frame surrounding the z = 0 glass portal */}
        <mesh position={[0, 2.75, 0]} material={mats.walnut} castShadow>
          <boxGeometry args={[2.56, 0.08, 0.16]} />
        </mesh>
        <mesh position={[0, 1.03, 0]} material={mats.walnut} castShadow>
          <boxGeometry args={[2.56, 0.08, 0.16]} />
        </mesh>
        <mesh position={[-1.24, 1.89, 0]} material={mats.walnut} castShadow>
          <boxGeometry args={[0.08, 1.80, 0.16]} />
        </mesh>
        <mesh position={[1.24, 1.89, 0]} material={mats.walnut} castShadow>
          <boxGeometry args={[0.08, 1.80, 0.16]} />
        </mesh>
        {/* Inner brass bevel trim */}
        <mesh position={[0, 2.705, 0]} material={mats.brass}>
          <boxGeometry args={[2.42, 0.025, 0.17]} />
        </mesh>
        <mesh position={[0, 1.075, 0]} material={mats.brass}>
          <boxGeometry args={[2.42, 0.025, 0.17]} />
        </mesh>

        {/* Mirror Glass Specular Sheen Plane at z = 0 (NOINK layer -> zero black box!) */}
        <mesh
          ref={(el) => {
            mirrorSheenRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 1.89, 0]}
          material={mats.mirrorGlass}
        >
          <planeGeometry args={[2.40, 1.64]} />
        </mesh>

        {/* Jonas's Mirror World Side (z > 0) — MIRRORED CLOCK ("80:Γ0") */}
        <BathroomSideProps
          side={1}
          mats={mats}
          clockTex={screens.clockMirroredTex}
          mugRef={jonasMugRef}
          dropRef={dropRef}
          rippleRef={rippleRef}
          waterStreamRef={waterStreamJonasRef}
        />

        {/* Real World Side behind the Mirror (z < 0) — NORMAL CLOCK ("07:08") */}
        <BathroomSideProps
          side={-1}
          mats={mats}
          clockTex={screens.clockRealTex}
          mugRef={reflMugRef}
          waterStreamRef={waterStreamReflRef}
        />

        {/* Clean 2D Sleeve tucked BEHIND the handleless 3D Counter Cup for Shot 5 Macro (zero visible fingers!) */}
        <group ref={macroHandGroupRef} visible={false} position={[0.36, 1.0025, 0.50]}>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[-0.015, 0.0725, -0.068]}
            material={chars.macroBack.mat}
          >
            <planeGeometry args={[0.64, 0.448]} />
          </mesh>
        </group>
      </group>

      {/* Deterministic Floating Morning Dust Motes (NOINK layer) */}
      <points
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
      >
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(DUST_COUNT * 3), 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#fff4d6"
          size={0.032}
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* =====================================================================
          2D BÉZIER CHARACTERS (Y-Billboard PlaneGeometry + Soft Contact Shadows)
         ===================================================================== */}
      {/* Jonas (Mirror World, z > 0 — mirrored "NOVA" sweater clue! 2D Hand + Real 3D Held Mug Sandwich!) */}
      <group ref={jonasGroupRef}>
        <group ref={jonasBillboardRef}>
          <mesh
            ref={(el) => {
              jonasPlaneRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            material={chars.jonasCard.mat}
          >
            <planeGeometry args={[CHAR_H * 0.6, CHAR_H]} />
          </mesh>
          {/* Sleek handleless 3D Terracotta Cup cleanly hiding Jonas's tucked 2D hand behind it! */}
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

      {/* Reflection Jonas (Real World behind mirror, z < 0 — 2D Sleeve tucked cleanly behind handleless 3D Cup!) */}
      <group ref={reflGroupRef}>
        <group ref={reflBillboardRef}>
          <mesh
            ref={(el) => {
              reflPlaneRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            material={chars.reflCard.mat}
          >
            <planeGeometry args={[CHAR_H * 0.6, CHAR_H]} />
          </mesh>
          {/* Sleek handleless 3D Terracotta Cup cleanly hiding Reflection's tucked 2D hand behind it! */}
          <group ref={reflHeldMugRef} visible={false}>
            <mesh castShadow material={mats.terracottaMug}>
              <cylinderGeometry args={[0.060, 0.050, 0.146, 16]} />
            </mesh>
            <mesh position={[0, 0.067, 0]} material={mats.coffeeDark}>
              <cylinderGeometry args={[0.051, 0.051, 0.012, 14]} />
            </mesh>
          </group>
          {/* Detailed Forged Steel & Hickory Claw Hammer — pivot (0,0,0) IS the hand grip center! */}
          <group ref={reflHammerRef} visible={false}>
            {/* Ergonomic tapered hickory wood handle + ribbed rubberized lower grip */}
            <mesh position={[0, 0.14, 0]} castShadow material={mats.hammerWood}>
              <cylinderGeometry args={[0.020, 0.028, 0.44, 14]} />
            </mesh>
            {/* Butt cap at base of grip */}
            <mesh position={[0, -0.082, 0]} material={mats.hammerSteelDark}>
              <cylinderGeometry args={[0.029, 0.025, 0.022, 12]} />
            </mesh>
            {/* Steel overstrike collar neck below head */}
            <mesh position={[0, 0.355, 0]} material={mats.hammerSteelDark}>
              <cylinderGeometry args={[0.026, 0.023, 0.052, 12]} />
            </mesh>
            {/* Main forged steel hammer head block */}
            <mesh position={[0, 0.398, 0]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.135, 0.070, 0.062]} />
            </mesh>
            {/* Tapered striking neck + beveled circular steel face (left side, strikes toward viewer/mirror!) */}
            <mesh position={[-0.088, 0.398, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.hammerSteel}>
              <cylinderGeometry args={[0.032, 0.038, 0.056, 14]} />
            </mesh>
            <mesh position={[-0.122, 0.398, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.hammerSteelDark}>
              <cylinderGeometry args={[0.042, 0.038, 0.024, 14]} />
            </mesh>
            {/* Curved split steel nail-puller claw (right side) */}
            <mesh position={[0.095, 0.384, 0.015]} rotation={[0, 0, -0.44]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.092, 0.022, 0.020]} />
            </mesh>
            <mesh position={[0.095, 0.384, -0.015]} rotation={[0, 0, -0.44]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.092, 0.022, 0.020]} />
            </mesh>
            {/* Stylized 2D hand-drawn nervous tremor/vibration arcs flanking the hammer head & grip (NOINK!) */}
            <mesh
              ref={(el) => {
                hammerTremorRef.current = el;
                if (el) el.layers.set(NOINK);
              }}
              visible={false}
              position={[0, 0.22, 0.04]}
              material={chars.hammerTremor.mat}
            >
              <planeGeometry args={[0.56, 0.63]} />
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

      {/* =====================================================================
          ACT 2 & ACT 5 FLASHBACKS: GOLDEN SUNLIT STREET, CAFE, BUS & CROSSWALK
         ===================================================================== */}
      <Act2StreetWorld
        visible={isStreetVisible}
        mats={mats}
        screens={screens}
        truckRef={truckRef}
        busRef={busRef}
        coffeeCupRef={coffeeCupRef}
        puddleRef={puddleRef}
        splashGroupRef={splashGroupRef}
      />

      {/* =====================================================================
          ACT 5 CLIMAX: SHARP POLYGONAL 3D SHATTERED MIRROR GLASS SHARDS
         ===================================================================== */}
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

      {/* Act 2 Supporting Cast (Waiter + Passersby — flat2D, NOINK, soft contact shadows!) */}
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
            <planeGeometry args={[CHAR_H * 0.6, CHAR_H]} />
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

      {/* Klaus / HD-2D Post-Processing Stack */}
      <PostStack
        focus={2.2}
        cInf={0}
        ink={{ widthNear: 3.0, widthFar: 1.6 }}
        bloomIntensity={t < 3.1 ? 0.46 : 0.35}
        grade="day"
        chromaticAberration={0.0012}
        filmGrain={0.016}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep08DreiSekunden: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  // Move captions to TOP safe-zone on low macro & chest-clue shots so cups, hands, splashes & AVON stay 100% unobstructed!
  const isSubTop = inSpan(t, S8.a1_mug_macro) || inSpan(t, S8.a2_coffee_smash) || inSpan(t, S8.a5_flash_sweater);

  // Smooth 0-3s Hook Pop optical contrast/saturation lift (scroll-stopping opening punch!)
  const hookPopAmt = 1 - clamp01((t - 2.85) / 0.45);
  const hookFilter =
    hookPopAmt > 0.005
      ? `contrast(${(1 + 0.11 * hookPopAmt).toFixed(3)}) saturate(${(1 + 0.14 * hookPopAmt).toFixed(3)}) brightness(${(1 + 0.045 * hookPopAmt).toFixed(3)})`
      : undefined;

  return (
    <AbsoluteFill style={{ background: "#141a26" }}>
      <Audio src={staticFile("episodes/ep08-drei-sekunden/mix.wav")} />
      <AbsoluteFill style={{ filter: hookFilter }}>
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
          <Ep08Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      <Ep08HudOverlays t={t} />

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
