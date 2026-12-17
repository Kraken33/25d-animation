import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import {
  makeBlueRanksBlurTex,
  makeBlueShieldTex,
  makeForgeStoneTex,
  makeMeadowGrassTex,
  makeNightBackdropTex,
  makeOakWoodTex,
  makeRawStoneTex,
  makeSkyPanoramaTex,
  makeWarBannerTex,
  makeWaxLetterTex,
} from "./screens";

function makeKlausMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

// ============================================================================
// 1. CHARACTER 3D ACCESSORIES (Crowns, Helmets, Apron, Spear, Shield, Letters)
// ============================================================================

/**
 * Red King's Pointed 3-Peak Jewelled Gold Crown — mounted directly inside `rig.headGroup`
 * with shallow Z-depth (`scale.z = 0.20`) at `z = +0.044` so the ENTIRE crown sits cleanly
 * IN FRONT of the 2D `headCardMesh` (`z = 0`) — ZERO texture slicing/clipping AND ZERO floating!
 */
export const RedCrown3D: React.FC<{
  position?: [number, number, number];
  headTilt?: number;
  headShiftX?: number;
}> = ({ position = [0, 0.272, 0.044], headTilt = 0, headShiftX = 0 }) => {
  const goldMat = useMemo(
    () => makeKlausMat({ color: "#f8cd3e", emissive: "#5c4208", emissiveIntensity: 0.26, roughness: 0.34, metalness: 0.24 }),
    []
  );
  const inkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1126" }), []);
  const peaks = useMemo(
    () => [
      { ang: 0, h: 0.148, r: 0.056 },
      { ang: Math.PI * 0.38, h: 0.128, r: 0.050 },
      { ang: -Math.PI * 0.38, h: 0.128, r: 0.050 },
    ],
    []
  );
  const gems = useMemo(
    () => [
      { ang: 0, col: "#e02424" },
      { ang: 0.56, col: "#2563eb" },
      { ang: -0.56, col: "#16a34a" },
      { ang: 1.08, col: "#e02424" },
      { ang: -1.08, col: "#2563eb" },
    ],
    []
  );
  return (
    <group position={[headShiftX * 0.025, 0, 0]} rotation={[0, 0, -headTilt]}>
      <group position={position} scale={[0.92, 0.92, 0.20]}>
        {/* Dark-ink snug base band sitting cleanly on the top contour of the dark hair */}
        <mesh position={[0, 0.006, 0]} material={inkMat}>
          <cylinderGeometry args={[0.178, 0.174, 0.024, 22]} />
        </mesh>
        {/* Main gold circlet band */}
        <mesh position={[0, 0.056, 0]} material={goldMat}>
          <cylinderGeometry args={[0.184, 0.168, 0.088, 22]} />
        </mesh>
        {/* Pointed front/side peaks + top gold pearls */}
        {peaks.map((pk, i) => {
          const px = Math.sin(pk.ang) * 0.165;
          const pz = Math.cos(pk.ang) * 0.165;
          return (
            <group key={i} position={[px, 0.096, pz]}>
              <mesh position={[0, pk.h * 0.45, 0]} material={goldMat}>
                <coneGeometry args={[pk.r, pk.h, 6]} />
              </mesh>
              <mesh position={[0, pk.h * 0.92, 0]} material={goldMat}>
                <sphereGeometry args={[0.026, 10, 8]} />
              </mesh>
            </group>
          );
        })}
        {/* Crown jewels around front band */}
        {gems.map((gm, i) => (
          <mesh
            key={i}
            position={[Math.sin(gm.ang) * 0.178, 0.052, Math.cos(gm.ang) * 0.178]}
            layers={NOINK}
          >
            <sphereGeometry args={[0.024, 10, 8]} />
            <meshStandardMaterial color={gm.col} emissive={gm.col} emissiveIntensity={0.5} roughness={0.22} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * Blue King's Tall Crenellated Castle Gold Crown — shallow Z-depth (`scale.z = 0.20`)
 * at `z = +0.044` inside `rig.headGroup`: ZERO slicing through hair card, ZERO floating!
 */
export const BlueCrown3D: React.FC<{
  position?: [number, number, number];
  headTilt?: number;
  headShiftX?: number;
}> = ({ position = [0, 0.268, 0.044], headTilt = 0, headShiftX = 0 }) => {
  const goldMat = useMemo(
    () => makeKlausMat({ color: "#f8ce40", emissive: "#5c4208", emissiveIntensity: 0.26, roughness: 0.34, metalness: 0.24 }),
    []
  );
  const inkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1126" }), []);
  const merlons = useMemo(() => [-1.15, -0.58, 0, 0.58, 1.15], []);
  const gems = useMemo(
    () => [
      { ang: 0, col: "#e02424" },
      { ang: 0.46, col: "#16a34a" },
      { ang: -0.46, col: "#2563eb" },
      { ang: 0.94, col: "#2563eb" },
      { ang: -0.94, col: "#e02424" },
    ],
    []
  );
  return (
    <group position={[headShiftX * 0.025, 0, 0]} rotation={[0, 0, -headTilt]}>
      <group position={position} scale={[0.90, 0.90, 0.20]}>
        <mesh position={[0, 0.006, 0]} material={inkMat}>
          <cylinderGeometry args={[0.176, 0.172, 0.024, 22]} />
        </mesh>
        {/* Tall cylindrical gold body */}
        <mesh position={[0, 0.092, 0]} material={goldMat}>
          <cylinderGeometry args={[0.178, 0.168, 0.155, 22]} />
        </mesh>
        {/* Castle battlement merlons */}
        {merlons.map((ang, i) => (
          <mesh
            key={i}
            position={[Math.sin(ang) * 0.158, 0.195, Math.cos(ang) * 0.158]}
            rotation={[0, ang, 0]}
            material={goldMat}
          >
            <boxGeometry args={[0.068, 0.065, 0.036]} />
          </mesh>
        ))}
        {/* Base jewels */}
        {gems.map((gm, i) => (
          <mesh
            key={i}
            position={[Math.sin(gm.ang) * 0.176, 0.052, Math.cos(gm.ang) * 0.176]}
            layers={NOINK}
          >
            <sphereGeometry args={[0.024, 10, 8]} />
            <meshStandardMaterial color={gm.col} emissive={gm.col} emissiveIntensity={0.5} roughness={0.22} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Medieval Soldier Brushed-Steel Kettle Helmet — shallow Z-depth (`scale.z = 0.20`) at `z = +0.050` inside `headGroup`! */
export const KettleHelmet3D: React.FC<{
  position?: [number, number, number];
  faction: "red" | "blue";
  headTilt?: number;
  headShiftX?: number;
}> = ({ position = [0, 0.240, 0.050], faction, headTilt = 0, headShiftX = 0 }) => {
  const steelMat = useMemo(
    () => makeKlausMat({ color: "#b6bfce", emissive: "#283040", emissiveIntensity: 0.20, roughness: 0.38, metalness: 0.28 }),
    []
  );
  const trimMat = useMemo(
    () =>
      makeKlausMat({
        color: faction === "red" ? "#e2b53b" : "#dce2ee",
        roughness: 0.38,
        metalness: 0.32,
      }),
    [faction]
  );
  const plumeMat = useMemo(
    () => makeKlausMat({ color: faction === "red" ? "#bf1e2a" : "#2454ba", roughness: 0.72 }),
    [faction]
  );
  const inkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1126" }), []);
  return (
    <group position={[headShiftX * 0.025, 0, 0]} rotation={[0, 0, -headTilt]}>
      <group position={position} scale={[1.0, 1.0, 0.20]}>
        {/* Snug dark inner rim */}
        <mesh position={[0, 0.002, 0]} material={inkMat}>
          <cylinderGeometry args={[0.205, 0.205, 0.020, 20]} />
        </mesh>
        {/* Wide kettle brim */}
        <mesh position={[0, 0.014, 0]} material={steelMat}>
          <cylinderGeometry args={[0.218, 0.248, 0.028, 22]} />
        </mesh>
        {/* Trim ring */}
        <mesh position={[0, 0.032, 0]} material={trimMat}>
          <cylinderGeometry args={[0.194, 0.208, 0.024, 22]} />
        </mesh>
        {/* Domed steel crown */}
        <mesh position={[0, 0.030, 0]} material={steelMat}>
          <sphereGeometry args={[0.190, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
        </mesh>
        {/* Small faction crest/plume */}
        <mesh position={[0, 0.236, 0]} material={plumeMat}>
          <coneGeometry args={[0.038, 0.088, 8]} />
        </mesh>
      </group>
    </group>
  );
};

/** Heavy Brown Leather Blacksmith Apron mounted over torso front (zero z-fight). */
export const BlacksmithApron3D: React.FC = () => {
  const leatherMat = useMemo(
    () => makeKlausMat({ color: "#5c3e29", roughness: 0.85, metalness: 0.05 }),
    []
  );
  const rivetMat = useMemo(
    () => makeKlausMat({ color: "#c9b38c", roughness: 0.55 }),
    []
  );
  return (
    <group position={[0, 0.72, 0.165]}>
      {/* Main apron bib & skirt */}
      <mesh position={[0, -0.02, 0]} material={leatherMat}>
        <boxGeometry args={[0.29, 0.52, 0.035]} />
      </mesh>
      {/* Waist belt strap */}
      <mesh position={[0, 0.06, 0.01]} material={leatherMat}>
        <boxGeometry args={[0.35, 0.045, 0.04]} />
      </mesh>
      {/* 3 subtle pale rivets/sparks on lower apron matching reference */}
      <mesh position={[-0.06, -0.18, 0.022]} material={rivetMat} layers={NOINK}>
        <sphereGeometry args={[0.012, 8, 8]} />
      </mesh>
      <mesh position={[0.02, -0.21, 0.022]} material={rivetMat} layers={NOINK}>
        <sphereGeometry args={[0.014, 8, 8]} />
      </mesh>
      <mesh position={[0.07, -0.16, 0.022]} material={rivetMat} layers={NOINK}>
        <sphereGeometry args={[0.010, 8, 8]} />
      </mesh>
    </group>
  );
};

/** Royal Iron-Tipped Spear (bold crisp shaft + luminous steel leaf blade so it ALWAYS reads cleanly in hand!). */
export const HeldSpear3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  length?: number;
  scale?: number;
}> = ({ position = [0.28, 0.92, 0.18], rotation = [0, 0, 0], length = 2.45, scale = 1 }) => {
  const shaftMat = useMemo(
    () => makeKlausMat({ color: "#7d4f27", emissive: "#261408", emissiveIntensity: 0.18, roughness: 0.80 }),
    []
  );
  const steelMat = useMemo(
    () => makeKlausMat({ color: "#edf2fa", emissive: "#5a6478", emissiveIntensity: 0.30, roughness: 0.28, metalness: 0.24 }),
    []
  );
  const collarMat = useMemo(
    () => makeKlausMat({ color: "#4e5561", roughness: 0.45, metalness: 0.5 }),
    []
  );
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Bold oak shaft */}
      <mesh position={[0, 0, 0]} material={shaftMat} castShadow>
        <cylinderGeometry args={[0.028, 0.032, length, 10]} />
      </mesh>
      {/* Metal ferrule socket */}
      <mesh position={[0, length * 0.5 + 0.04, 0]} material={collarMat}>
        <cylinderGeometry args={[0.034, 0.030, 0.09, 10]} />
      </mesh>
      {/* Faceted leaf spearhead blade */}
      <mesh position={[0, length * 0.5 + 0.26, 0]} scale={[1.0, 1.0, 0.36]} material={steelMat} castShadow>
        <coneGeometry args={[0.088, 0.42, 4]} />
      </mesh>
      <mesh position={[0, length * 0.5 + 0.09, 0]} scale={[1.0, 1.0, 0.36]} rotation={[Math.PI, 0, 0]} material={steelMat}>
        <coneGeometry args={[0.088, 0.10, 4]} />
      </mesh>
    </group>
  );
};

/** Iconic Silver & Cobalt Concentric Target Shield (held by Blue King). */
export const HeldShield3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
}> = ({ position = [-0.18, 0.86, 0.26], rotation = [0, 0, 0], radius = 0.44 }) => {
  const shieldTex = useMemo(() => makeBlueShieldTex(), []);
  const rimMat = useMemo(
    () => makeKlausMat({ color: "#788292", roughness: 0.42, metalness: 0.5 }),
    []
  );
  const bossMat = useMemo(
    () => makeKlausMat({ color: "#ecf1f9", emissive: "#505c70", emissiveIntensity: 0.28, roughness: 0.24, metalness: 0.42 }),
    []
  );
  const backMat = useMemo(
    () => makeKlausMat({ color: "#4d3522", roughness: 0.85 }),
    []
  );
  return (
    <group position={position} rotation={rotation}>
      {/* Structural shield rim cylinder */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={rimMat} castShadow>
        <cylinderGeometry args={[radius, radius, 0.048, 28]} />
      </mesh>
      {/* Front painted silver-cobalt target face (luminous subtle emissiveMap so it never goes muddy in shadow!) */}
      <mesh position={[0, 0, 0.028]} layers={NOINK}>
        <circleGeometry args={[radius * 0.99, 32]} />
        <meshStandardMaterial
          map={shieldTex}
          emissiveMap={shieldTex}
          emissive="#ffffff"
          emissiveIntensity={0.28}
          roughness={0.38}
          metalness={0.18}
        />
      </mesh>
      {/* Wooden backing */}
      <mesh position={[0, 0, -0.028]} rotation={[0, Math.PI, 0]} material={backMat}>
        <circleGeometry args={[radius * 0.97, 24]} />
      </mesh>
      {/* 3D protruding central steel boss dome */}
      <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={bossMat}>
        <sphereGeometry args={[radius * 0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      </mesh>
    </group>
  );
};

/** Wax-Sealed Cream Parchment Envelope held by messengers or blacksmith. */
export const HeldLetter3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  sealColor?: string;
  scale?: number;
}> = ({ position = [0.0, 0.88, 0.24], rotation = [0, 0, 0], sealColor = "#c41e28", scale = 1 }) => {
  const tex = useMemo(() => makeWaxLetterTex(sealColor, false), [sealColor]);
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.18, 0.016]} />
        <meshStandardMaterial map={tex} roughness={0.78} />
      </mesh>
    </group>
  );
};

/** Comic Blue-White Sweat Drop beside anxious king's temple. */
export const SweatDrop3D: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 0.45,
}) => (
  <group position={position} scale={[scale, scale, scale]} layers={NOINK}>
    <mesh position={[0, -0.04, 0]}>
      <sphereGeometry args={[0.075, 12, 10]} />
      <meshStandardMaterial color="#b8e8ff" emissive="#6cd4ff" emissiveIntensity={0.45} roughness={0.18} />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <coneGeometry args={[0.072, 0.16, 12]} />
      <meshStandardMaterial color="#b8e8ff" emissive="#6cd4ff" emissiveIntensity={0.45} roughness={0.18} />
    </mesh>
  </group>
);

// ============================================================================
// 2. INSTANCED 10,000-SOLDIER BATTALIONS (GPU-FAST, ZERO LAG!)
// ============================================================================

const InstancedBattalion: React.FC<{
  faction: "red" | "blue";
  origin: [number, number, number];
  rows: number;
  cols: number;
  spacingX: number;
  spacingZ: number;
  facingDir: 1 | -1;
}> = ({ faction, origin, rows, cols, spacingX, spacingZ, facingDir }) => {
  const meshes = useMemo(() => {
    const count = rows * cols;
    const bodyMat = makeKlausMat({ color: faction === "red" ? "#991a24" : "#1c48ab", roughness: 0.78 });
    const skinMat = makeKlausMat({ color: "#f2c6a0", roughness: 0.8 });
    const helmMat = makeKlausMat({ color: "#adb6c7", roughness: 0.42, metalness: 0.28 });
    const spearMat = makeKlausMat({ color: "#4d3624", roughness: 0.85 });
    const shieldMat = makeKlausMat({ color: "#b8c6db", roughness: 0.72, metalness: 0.08 });

    const bodyGeo = new THREE.CylinderGeometry(0.19, 0.23, 0.92, 8);
    const headGeo = new THREE.SphereGeometry(0.165, 8, 8);
    const helmGeo = new THREE.ConeGeometry(0.24, 0.18, 8);
    const spearGeo = new THREE.CylinderGeometry(0.022, 0.026, 2.75, 6);
    const shieldGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12);

    const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    const headMesh = new THREE.InstancedMesh(headGeo, skinMat, count);
    const helmMesh = new THREE.InstancedMesh(helmGeo, helmMat, count);
    const spearMesh = new THREE.InstancedMesh(spearGeo, spearMat, count);
    const shieldMesh = faction === "blue" ? new THREE.InstancedMesh(shieldGeo, shieldMat, count) : null;

    [bodyMesh, headMesh, helmMesh, spearMesh, shieldMesh].forEach((m) => {
      if (m) m.frustumCulled = false;
    });

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = Math.sin(r * 73.1 + c * 19.7) * 43758.5453;
        const jx = ((hash - Math.floor(hash)) - 0.5) * 0.24;
        const hash2 = Math.sin(r * 31.3 + c * 91.1) * 24634.6345;
        const jz = ((hash2 - Math.floor(hash2)) - 0.5) * 0.24;

        const x = origin[0] + c * spacingX * -facingDir + jx;
        const z = origin[2] + (r - (rows - 1) * 0.5) * spacingZ + jz;
        const y = origin[1];

        dummy.rotation.set(0, facingDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
        dummy.scale.set(1, 1, 1);

        dummy.position.set(x, y + 0.56, z);
        dummy.updateMatrix();
        bodyMesh.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, y + 1.12, z);
        dummy.updateMatrix();
        headMesh.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, y + 1.26, z);
        dummy.updateMatrix();
        helmMesh.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x + facingDir * 0.20, y + 1.42, z + 0.16);
        dummy.updateMatrix();
        spearMesh.setMatrixAt(idx, dummy.matrix);

        if (shieldMesh) {
          dummy.position.set(x + facingDir * 0.24, y + 0.74, z - 0.10);
          dummy.rotation.set(0, -Math.PI * 0.5, 0);
          dummy.updateMatrix();
          shieldMesh.setMatrixAt(idx, dummy.matrix);
        }

        idx++;
      }
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    helmMesh.instanceMatrix.needsUpdate = true;
    spearMesh.instanceMatrix.needsUpdate = true;
    if (shieldMesh) shieldMesh.instanceMatrix.needsUpdate = true;

    return { bodyMesh, headMesh, helmMesh, spearMesh, shieldMesh };
  }, [faction, origin[0], origin[1], origin[2], rows, cols, spacingX, spacingZ, facingDir]);

  useEffect(() => {
    return () => {
      [meshes.bodyMesh, meshes.headMesh, meshes.helmMesh, meshes.spearMesh, meshes.shieldMesh].forEach((m) => {
        if (m) {
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        }
      });
    };
  }, [meshes]);

  return (
    <group>
      <primitive object={meshes.bodyMesh} />
      <primitive object={meshes.headMesh} />
      <primitive object={meshes.helmMesh} />
      <primitive object={meshes.spearMesh} />
      {meshes.shieldMesh && <primitive object={meshes.shieldMesh} />}
    </group>
  );
};

// ============================================================================
// 3. MAIN WORLD COMPONENT (4 Spatially Separated Stages)
// ============================================================================

export type MacroMode15 =
  | "none"
  | "spear_forge"
  | "shield_forge"
  | "spear_clash"
  | "shield_clash"
  | "two_letters"
  | "iron_anvil"
  | "iron_disc"
  | "iron_bars"
  | "iron_bench";

export type BattlefieldSkyMode = "mist" | "dawn" | "day" | "sunset" | "overcast";

export interface ForgeAndFieldWorldProps {
  t: number;
  skyMode: BattlefieldSkyMode;
  macroMode: MacroMode15;
  macroP: number;
  /** Whether the spear in `spear_clash` stops millimeters from the shield (s37) vs quick thrust (s13). */
  clashShowShield?: boolean;
}

export const ForgeAndFieldWorld: React.FC<ForgeAndFieldWorldProps> = ({
  t,
  skyMode,
  macroMode,
  macroP,
  clashShowShield = false,
}) => {
  const mats = useMemo(() => {
    const forgeStone = makeForgeStoneTex("#7c4722");
    forgeStone.repeat.set(2.5, 2);
    const rawStone = makeRawStoneTex();
    rawStone.repeat.set(2, 2);
    const oak = makeOakWoodTex("#84552c");
    const darkOak = makeOakWoodTex("#4d2f18");
    const grass = makeMeadowGrassTex();
    const hillGrass = makeMeadowGrassTex();
    hillGrass.repeat.set(10, 6);
    const skyPanoramas = {
      mist: makeSkyPanoramaTex("mist"),
      dawn: makeSkyPanoramaTex("dawn"),
      day: makeSkyPanoramaTex("day"),
      sunset: makeSkyPanoramaTex("sunset"),
      overcast: makeSkyPanoramaTex("overcast"),
    };
    const blueRanksBlur = makeBlueRanksBlurTex();
    const nightBackdrop = makeNightBackdropTex();
    nightBackdrop.repeat.set(3, 1);
    const redBanner = makeWarBannerTex("red");
    const blueBanner = makeWarBannerTex("blue");
    const replyLetterTex = makeWaxLetterTex("#7d1c1c", true);
    const shieldTex = makeBlueShieldTex();

    return {
      forgeWall: makeKlausMat({ map: forgeStone, roughness: 0.92 }),
      rawStoneWall: makeKlausMat({ map: rawStone, roughness: 0.94 }),
      oakWood: makeKlausMat({ map: oak, roughness: 0.85 }),
      darkWood: makeKlausMat({ map: darkOak, roughness: 0.88 }),
      brickHood: makeKlausMat({ color: "#8c4228", roughness: 0.88 }),
      anvilIron: makeKlausMat({ color: "#444c59", roughness: 0.48, metalness: 0.42 }),
      plainIron: makeKlausMat({ color: "#b8bfcc", emissive: "#262a33", emissiveIntensity: 0.16, roughness: 0.40, metalness: 0.30 }),
      brightSteel: makeKlausMat({ color: "#eef3fa", emissive: "#485266", emissiveIntensity: 0.22, roughness: 0.28, metalness: 0.24 }),
      grassFloor: makeKlausMat({ map: grass, roughness: 0.92 }),
      distantHill: makeKlausMat({ map: hillGrass, color: "#adb876", roughness: 0.94 }),
      redBannerMat: makeKlausMat({ map: redBanner, side: THREE.DoubleSide, roughness: 0.78 }),
      blueBannerMat: makeKlausMat({ map: blueBanner, side: THREE.DoubleSide, roughness: 0.78 }),
      nightGround: makeKlausMat({ color: "#214494", emissive: "#10245e", emissiveIntensity: 0.45, roughness: 0.88 }),
      nightPine: makeKlausMat({ color: "#0d1d4a", roughness: 0.92 }),
      nightPineMid: makeKlausMat({ color: "#193270", roughness: 0.90 }),
      skyPanoramas,
      blueRanksBlur,
      nightBackdrop,
      replyLetterTex,
      shieldTex,
    };
  }, []);

  // Deterministic fire flicker (zero Math.random!)
  const firePulse = 1.0 + 0.16 * Math.sin(t * 11.4) + 0.08 * Math.sin(t * 19.2);

  // Deterministic night forest trees around [40, 0, 0]
  const nightTrees = useMemo(() => {
    const arr: { x: number; z: number; h: number; r: number; mid: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const a = Math.sin(i * 41.7) * 43758.5453;
      const fx = a - Math.floor(a);
      const b = Math.sin(i * 19.3) * 19384.213;
      const fz = b - Math.floor(b);
      arr.push({
        x: 31 + fx * 18,
        z: -2.2 - fz * 9.5,
        h: 3.4 + (i % 5) * 0.65,
        r: 0.55 + (i % 3) * 0.16,
        mid: i % 3 === 0,
      });
    }
    return arr;
  }, []);

  // Deterministic war banners right along BOTH flanks so they tower visibly behind both armies!
  const redBanners = useMemo(
    () => [
      [-4.2, -58], [-6.2, -55], [-5.2, -64], [-8.4, -60], [-10.5, -54], [-11.5, -66], [-4.8, -72],
    ],
    []
  );
  const blueBanners = useMemo(
    () => [
      [4.2, -58], [6.2, -55], [5.2, -64], [8.4, -60], [10.5, -54], [11.5, -66], [4.8, -72], [13.5, -62],
    ],
    []
  );

  return (
    <group>
      {/* ===================================================================== */}
      {/* STAGE A: BLACKSMITH'S FORGE INTERIOR (origin [0, 0, 0])               */}
      {/* ===================================================================== */}
      <group position={[0, 0, 0]}>
        {/* Timber Floor */}
        <mesh position={[0, 0, -0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.darkWood}>
          <planeGeometry args={[8.5, 7.5]} />
        </mesh>
        {/* Back, Left, Right Stone Walls */}
        <mesh position={[0, 2.1, -3.4]} receiveShadow material={mats.forgeWall}>
          <boxGeometry args={[8.6, 4.2, 0.25]} />
        </mesh>
        <mesh position={[-3.6, 2.1, -0.4]} receiveShadow material={mats.forgeWall}>
          <boxGeometry args={[0.25, 4.2, 7.2]} />
        </mesh>
        <mesh position={[3.6, 2.1, -0.4]} receiveShadow material={mats.forgeWall}>
          <boxGeometry args={[0.25, 4.2, 7.2]} />
        </mesh>
        {/* Dark Timber Ceiling */}
        <mesh position={[0, 4.15, -0.4]} material={mats.darkWood}>
          <boxGeometry args={[8.6, 0.2, 7.4]} />
        </mesh>
        {/* Exposed Rustic Vertical Timber Posts & Cross Beams */}
        {[-3.35, -0.1, 2.85].map((px, i) => (
          <mesh key={i} position={[px, 2.05, -3.22]} material={mats.darkWood} castShadow>
            <boxGeometry args={[0.22, 4.1, 0.22]} />
          </mesh>
        ))}
        <mesh position={[0, 3.65, -3.15]} material={mats.darkWood}>
          <boxGeometry args={[8.4, 0.24, 0.24]} />
        </mesh>
        {/* Rustic Wooden Workshop Door on Back-Right (visible behind Red & Blue Kings in s02/s05!) */}
        <group position={[1.45, 0, -3.23]}>
          <mesh position={[0, 1.12, 0]} material={mats.darkWood}>
            <boxGeometry args={[1.38, 2.28, 0.14]} />
          </mesh>
          <mesh position={[0, 1.10, 0.05]} material={mats.oakWood}>
            <boxGeometry args={[1.18, 2.14, 0.08]} />
          </mesh>
          {/* Iron door handle ring */}
          <mesh position={[-0.42, 1.02, 0.11]} material={mats.anvilIron}>
            <sphereGeometry args={[0.045, 10, 8]} />
          </mesh>
        </group>

        {/* Stone Forge Hearth & Flared Brick Chimney Hood (Back-Left, visible in s03, s28, s41!) */}
        <group position={[-1.75, 0, -2.35]}>
          {/* Heavy Stone Hearth Base */}
          <mesh position={[0, 0.48, 0]} material={mats.forgeWall} castShadow receiveShadow>
            <boxGeometry args={[1.75, 0.96, 1.15]} />
          </mesh>
          {/* Glowing Ember Coal Bed */}
          <mesh position={[0, 0.98, 0.08]} layers={NOINK}>
            <boxGeometry args={[1.28, 0.14, 0.72]} />
            <meshStandardMaterial
              color="#ff5514"
              emissive="#ff4208"
              emissiveIntensity={1.45 * firePulse}
              roughness={0.6}
            />
          </mesh>
          {/* Flickering Stylized Painterly Flame Tongues */}
          {[
            [-0.32, 1.16, 0.05, 0.16, 0.38],
            [0.0, 1.24, 0.12, 0.20, 0.48],
            [0.30, 1.14, 0.04, 0.15, 0.34],
          ].map(([fx, fy, fz, fr, fh], i) => (
            <mesh
              key={i}
              position={[fx, fy + Math.sin(t * 9 + i * 2.1) * 0.04, fz]}
              scale={[1, 0.92 + 0.18 * Math.sin(t * 13 + i * 1.7), 1]}
              layers={NOINK}
            >
              <coneGeometry args={[fr, fh, 7]} />
              <meshStandardMaterial
                color="#ffae24"
                emissive="#ff8814"
                emissiveIntensity={1.55 * firePulse}
                roughness={0.4}
              />
            </mesh>
          ))}
          {/* Flared Terracotta-Brick Chimney Hood */}
          <mesh position={[0, 2.38, -0.04]} material={mats.brickHood} castShadow>
            <cylinderGeometry args={[0.42, 1.05, 1.38, 4]} />
          </mesh>
          <mesh position={[0, 3.45, -0.04]} material={mats.brickHood}>
            <boxGeometry args={[0.72, 1.2, 0.72]} />
          </mesh>
        </group>

        {/* Heavy Blacksmith Anvil on Thick Timber Tree Stump (left-center, prominent in s41!) */}
        <group position={[-1.05, 0, -0.82]}>
          {/* Timber stump */}
          <mesh position={[0, 0.34, 0]} material={mats.oakWood} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.36, 0.68, 14]} />
          </mesh>
          {/* Anvil base & waist */}
          <mesh position={[0, 0.74, 0]} material={mats.anvilIron} castShadow>
            <boxGeometry args={[0.52, 0.14, 0.32]} />
          </mesh>
          <mesh position={[0, 0.87, 0]} material={mats.anvilIron} castShadow>
            <boxGeometry args={[0.36, 0.16, 0.24]} />
          </mesh>
          {/* Anvil top face */}
          <mesh position={[0.04, 1.01, 0]} material={mats.anvilIron} castShadow receiveShadow>
            <boxGeometry args={[0.68, 0.14, 0.30]} />
          </mesh>
          {/* Tapered anvil horn pointing left */}
          <mesh position={[-0.44, 1.01, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.anvilIron} castShadow>
            <coneGeometry args={[0.08, 0.34, 8]} />
          </mesh>
          {/* Unfinished iron blade resting on anvil */}
          <mesh position={[0.05, 1.09, 0.02]} rotation={[0, 0.25, 0]} material={mats.plainIron}>
            <boxGeometry args={[0.34, 0.02, 0.08]} />
          </mesh>
        </group>

        {/* Wooden Workbench & Water Quench Barrel */}
        <group position={[1.95, 0, -1.75]}>
          <mesh position={[0, 0.82, 0]} material={mats.oakWood} castShadow receiveShadow>
            <boxGeometry args={[1.55, 0.10, 0.76]} />
          </mesh>
          {[
            [-0.66, 0.40, -0.28], [0.66, 0.40, -0.28], [-0.66, 0.40, 0.28], [0.66, 0.40, 0.28],
          ].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} material={mats.darkWood} castShadow>
              <boxGeometry args={[0.10, 0.80, 0.10]} />
            </mesh>
          ))}
        </group>
        {/* Quench barrel */}
        <mesh position={[-2.65, 0.38, -0.65]} material={mats.darkWood} castShadow>
          <cylinderGeometry args={[0.30, 0.26, 0.76, 14]} />
        </mesh>
      </group>

      {/* ===================================================================== */}
      {/* STAGE B: OPEN MEDIEVAL BATTLEFIELD & 10,000 SOLDIERS (origin [0,0,-60]) */}
      {/* ===================================================================== */}
      <group position={[0, 0, -60]}>
        {/* High-Res 2048×1024 Illustrated Sky Panorama Dome — luminance-calibrated to ORIG sky luma (no overbright washout!) */}
        <mesh position={[0, 0, 0]} rotation={[0, t * 0.004, 0]} layers={NOINK}>
          <sphereGeometry args={[92, 36, 24]} />
          <meshBasicMaterial
            map={mats.skyPanoramas[skyMode]}
            color={
              skyMode === "dawn"
                ? "#a89da2"
                : skyMode === "mist"
                ? "#9ea4aa"
                : skyMode === "overcast"
                ? "#b8bec6"
                : skyMode === "day"
                ? "#9dbbe0"
                : "#baa8a2"
            }
            side={THREE.BackSide}
            fog={false}
          />
        </mesh>

        {/* Main Flat Battlefield Grass Meadow (y = 0, ZERO overlapping planes!) */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.grassFloor}>
          <planeGeometry args={[140, 96]} />
        </mesh>

        {/* Gentle Low Rolling Distant Hills (textured olive-moss grass blending cleanly into sky horizon!) */}
        <mesh position={[-34, -2.2, -36]} scale={[1.6, 0.24, 0.85]} material={mats.distantHill}>
          <sphereGeometry args={[24, 18, 12]} />
        </mesh>
        <mesh position={[34, -1.8, -36]} scale={[1.7, 0.26, 0.85]} material={mats.distantHill}>
          <sphereGeometry args={[25, 18, 12]} />
        </mesh>
        <mesh position={[0, -2.8, -42]} scale={[2.3, 0.20, 0.85]} material={mats.distantHill}>
          <sphereGeometry args={[26, 18, 12]} />
        </mesh>
        <mesh position={[0, -2.8, 40]} scale={[2.3, 0.20, 0.85]} material={mats.distantHill}>
          <sphereGeometry args={[26, 18, 12]} />
        </mesh>

        {/* MASSIVE RED ARMY BATTALION (768 soldiers! Flanks start right at x = -3.2 and sweep deep into valley!) */}
        <InstancedBattalion
          faction="red"
          origin={[-3.2, 0, -5]}
          rows={32}
          cols={24}
          spacingX={0.85}
          spacingZ={0.96}
          facingDir={1}
        />

        {/* MASSIVE BLUE ARMY BATTALION (768 soldiers! Flanks start right at x = +3.2 and sweep deep into valley!) */}
        <InstancedBattalion
          faction="blue"
          origin={[3.2, 0, -5]}
          rows={32}
          cols={24}
          spacingX={0.85}
          spacingZ={0.96}
          facingDir={-1}
        />

        {/* Fluttering Red Kingdom War Banners */}
        {redBanners.map(([bx, bz], i) => (
          <group key={i} position={[bx, 0, bz + 60]}>
            <mesh position={[0, 2.1, 0]} material={mats.darkWood}>
              <cylinderGeometry args={[0.04, 0.045, 4.2, 8]} />
            </mesh>
            <mesh
              position={[0.52, 3.42, 0]}
              rotation={[0, Math.sin(t * 3.4 + i) * 0.14, 0]}
              material={mats.redBannerMat}
            >
              <planeGeometry args={[1.02, 1.38]} />
            </mesh>
          </group>
        ))}

        {/* Fluttering Blue Kingdom War Banners */}
        {blueBanners.map(([bx, bz], i) => (
          <group key={i} position={[bx, 0, bz + 60]}>
            <mesh position={[0, 2.1, 0]} material={mats.darkWood}>
              <cylinderGeometry args={[0.04, 0.045, 4.2, 8]} />
            </mesh>
            <mesh
              position={[-0.52, 3.42, 0]}
              rotation={[0, Math.sin(t * 3.2 + i * 1.4) * 0.14, 0]}
              material={mats.blueBannerMat}
            >
              <planeGeometry args={[1.02, 1.38]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================================================================== */}
      {/* STAGE C1: MIDNIGHT BLUE FOREST FOR SECRET MESSENGERS ([40, 0, 0])     */}
      {/* ===================================================================== */}
      <group position={[40, 0, 0]}>
        <mesh position={[0, 0, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.nightGround}>
          <planeGeometry args={[30, 18]} />
        </mesh>
        {/* Layered Midnight Village/Forest Silhouette Backdrop Wall */}
        <mesh position={[0, 4.6, -10.5]} layers={NOINK}>
          <planeGeometry args={[36, 13]} />
          <meshBasicMaterial map={mats.nightBackdrop} fog={false} />
        </mesh>
        {/* Layered Silhouette Pine Trunks & Canopy Cones */}
        {nightTrees.map((tr, i) => (
          <group key={i} position={[tr.x - 40, 0, tr.z]}>
            <mesh position={[0, tr.h * 0.45, 0]} material={tr.mid ? mats.nightPineMid : mats.nightPine}>
              <cylinderGeometry args={[0.14, 0.22, tr.h * 0.9, 7]} />
            </mesh>
            <mesh position={[0, tr.h * 0.72, 0]} material={tr.mid ? mats.nightPineMid : mats.nightPine}>
              <coneGeometry args={[tr.r * 1.15, tr.h * 0.65, 7]} />
            </mesh>
            <mesh position={[0, tr.h * 1.02, 0]} material={tr.mid ? mats.nightPineMid : mats.nightPine}>
              <coneGeometry args={[tr.r * 0.85, tr.h * 0.52, 7]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================================================================== */}
      {/* STAGE C2: NIGHT WORKSHOP EXTERIOR & LIT DOORWAY ([40, 0, -25])        */}
      {/* ===================================================================== */}
      <group position={[40, 0, -25]}>
        {/* Dark night ground outside workshop */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.nightGround}>
          <planeGeometry args={[18, 14]} />
        </mesh>
        {/* Warm Amber Light Pool Spilling out of Open Door onto Night Dirt (matches ORIG s28c & s30!) */}
        <mesh position={[0, 0.02, -0.55]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <circleGeometry args={[1.65, 24]} />
          <meshBasicMaterial color="#eb9f40" transparent opacity={0.56} />
        </mesh>
        <mesh position={[0, 0.025, -0.95]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <circleGeometry args={[1.00, 24]} />
          <meshBasicMaterial color="#ffd885" transparent opacity={0.70} />
        </mesh>

        {/* Workshop Stone Facade Left & Right of Open Doorway */}
        <mesh position={[-2.45, 1.55, -2.0]} material={mats.forgeWall}>
          <boxGeometry args={[3.4, 3.1, 0.35]} />
        </mesh>
        <mesh position={[2.45, 1.55, -2.0]} material={mats.forgeWall}>
          <boxGeometry args={[3.4, 3.1, 0.35]} />
        </mesh>
        {/* Lintel Beam & Pitched Dark Timber Roof above Doorway */}
        <mesh position={[0, 2.75, -2.0]} material={mats.darkWood}>
          <boxGeometry args={[8.4, 0.72, 0.42]} />
        </mesh>
        <mesh position={[0, 3.45, -1.8]} material={mats.darkWood}>
          <boxGeometry args={[8.8, 0.85, 1.2]} />
        </mesh>
        {/* Door Frame Jambs & Open Wooden Door swung left */}
        <mesh position={[-0.78, 1.2, -1.96]} material={mats.darkWood}>
          <boxGeometry args={[0.14, 2.4, 0.42]} />
        </mesh>
        <mesh position={[0.78, 1.2, -1.96]} material={mats.darkWood}>
          <boxGeometry args={[0.14, 2.4, 0.42]} />
        </mesh>
        <mesh position={[-1.32, 1.18, -1.78]} rotation={[0, 0.25, 0]} material={mats.oakWood}>
          <boxGeometry args={[1.05, 2.28, 0.08]} />
        </mesh>

        {/* Warm Lit Interior Chamber visible directly through open doorway */}
        <mesh position={[0, 1.4, -4.6]} material={mats.forgeWall}>
          <boxGeometry args={[4.4, 3.2, 0.2]} />
        </mesh>
        <mesh position={[0, 0.01, -3.3]} rotation={[-Math.PI / 2, 0, 0]} material={mats.oakWood}>
          <planeGeometry args={[4.2, 2.6]} />
        </mesh>
        {/* Small interior anvil silhouette visible inside doorway */}
        <mesh position={[-0.48, 0.65, -3.1]} material={mats.anvilIron}>
          <boxGeometry args={[0.55, 0.25, 0.26]} />
        </mesh>
        <mesh position={[-0.48, 0.3, -3.1]} material={mats.darkWood}>
          <cylinderGeometry args={[0.20, 0.22, 0.6, 10]} />
        </mesh>
      </group>

      {/* ===================================================================== */}
      {/* STAGE D: DEDICATED MACRO STAGE (origin [0, 22, 0])                    */}
      {/* ===================================================================== */}
      {macroMode !== "none" && (
        <group position={[0, 22, 0]}>
          {/* MACRO 1: Vertical Gleaming Spear Blade in Warm Forge Glow (s01) */}
          {macroMode === "spear_forge" && (
            <group>
              <mesh position={[0, 0, -2.4]} layers={NOINK}>
                <planeGeometry args={[7, 9]} />
                <meshBasicMaterial color="#421a0c" />
              </mesh>
              <mesh position={[0, 0.2, -2.2]} layers={NOINK}>
                <circleGeometry args={[1.65, 28]} />
                <meshBasicMaterial color="#7d3614" transparent opacity={0.62} />
              </mesh>
              <group position={[0, -0.18, 0]} rotation={[0, 0.14 * Math.sin(macroP * Math.PI), 0]}>
                <mesh position={[0, -1.25, 0]} material={mats.oakWood} castShadow>
                  <cylinderGeometry args={[0.072, 0.082, 2.0, 14]} />
                </mesh>
                <mesh position={[0, -0.22, 0]} material={mats.anvilIron}>
                  <cylinderGeometry args={[0.09, 0.082, 0.24, 14]} />
                </mesh>
                {/* Crisp Sleek Leaf-Shaped Polished Steel Blade */}
                <mesh position={[0, 0.42, 0]} scale={[1.0, 1.0, 0.22]} material={mats.brightSteel} castShadow>
                  <coneGeometry args={[0.19, 1.02, 4]} />
                </mesh>
                <mesh position={[0, -0.12, 0]} scale={[1.0, 1.0, 0.22]} rotation={[Math.PI, 0, 0]} material={mats.brightSteel}>
                  <coneGeometry args={[0.19, 0.24, 4]} />
                </mesh>
              </group>
            </group>
          )}

          {/* MACRO 2: Tilted Blue-Silver Round Target Shield in Forge (s04) */}
          {macroMode === "shield_forge" && (
            <group>
              <mesh position={[0, 0, -2.5]} material={mats.forgeWall}>
                <planeGeometry args={[6, 8]} />
              </mesh>
              <HeldShield3D
                position={[-0.22, 0.08, 0]}
                rotation={[0.06, 0.46 - macroP * 0.08, -0.05]}
                radius={1.12}
              />
            </group>
          )}

          {/* MACRO 3: Horizontal Spear Tip Sliding Toward Shield (s13 & s37) */}
          {macroMode === "spear_clash" && (
            <group>
              {clashShowShield ? (
                <>
                  <mesh position={[0, -1.2, -3.5]} material={mats.grassFloor}>
                    <planeGeometry args={[10, 4.5]} />
                  </mesh>
                  <mesh position={[0, 1.6, -3.6]} layers={NOINK}>
                    <planeGeometry args={[10, 4.2]} />
                    <meshBasicMaterial color="#d9b4a8" />
                  </mesh>
                </>
              ) : (
                /* Blurred distant Blue Army soldier horizon matching ORIG #13! */
                <mesh position={[0, 0.2, -3.4]} layers={NOINK}>
                  <planeGeometry args={[7.2, 4.8]} />
                  <meshBasicMaterial map={mats.blueRanksBlur} />
                </mesh>
              )}
              {/* Sliding Horizontal Spear Tip from Left */}
              <group
                position={[
                  clashShowShield
                    ? -1.12 + Math.min(1, macroP * 1.18) * 0.62 + (macroP > 0.80 ? Math.sin(t * 42) * 0.006 : 0)
                    : -1.15 + macroP * 0.85,
                  -0.02,
                  0.05,
                ]}
                scale={clashShowShield ? [1.22, 1.22, 1.22] : [1, 1, 1]}
                rotation={[0, 0, -Math.PI / 2]}
              >
                <mesh position={[0, -0.85, 0]} material={mats.oakWood}>
                  <cylinderGeometry args={[0.055, 0.06, 1.4, 12]} />
                </mesh>
                <mesh position={[0, -0.14, 0]} material={mats.anvilIron}>
                  <cylinderGeometry args={[0.068, 0.062, 0.16, 12]} />
                </mesh>
                <mesh position={[0, 0.32, 0]} scale={[1.0, 1.0, 0.25]} material={mats.brightSteel}>
                  <coneGeometry args={[0.17, 0.78, 4]} />
                </mesh>
              </group>
              {/* Giant Round Blue Shield on Right (for s37 millimeter standoff!) */}
              {clashShowShield && (
                <HeldShield3D position={[0.72, 0.04, 0]} rotation={[0, -0.58, 0]} radius={1.08} />
              )}
            </group>
          )}

          {/* MACRO 4: Giant Round Blue-Silver Shield Punch-In (s14) */}
          {macroMode === "shield_clash" && (
            <group>
              <mesh position={[0, -1.2, -3.4]} material={mats.grassFloor}>
                <planeGeometry args={[10, 5]} />
              </mesh>
              <mesh position={[0, 1.6, -3.5]} layers={NOINK}>
                <planeGeometry args={[10, 4]} />
                <meshBasicMaterial color="#d8b5a9" />
              </mesh>
              <HeldShield3D position={[0.02, 0.04, 0]} rotation={[0.02, -0.14, 0]} radius={1.15} />
            </group>
          )}

          {/* MACRO 5: Two Identical Wax-Sealed Reply Letters on Dark Oak Table (s29) */}
          {macroMode === "two_letters" && (
            <group>
              <mesh position={[0, 0, -0.12]} material={mats.oakWood} receiveShadow>
                <planeGeometry args={[5.2, 7.6]} />
              </mesh>
              {/* Left Reply Letter */}
              <mesh
                position={[-0.45, 0.06, 0.02]}
                rotation={[0, 0, 0.04]}
                castShadow
              >
                <boxGeometry args={[0.64, 0.43, 0.02]} />
                <meshStandardMaterial map={mats.replyLetterTex} roughness={0.82} />
              </mesh>
              {/* Right Reply Letter */}
              <mesh
                position={[0.45, 0.02, 0.02]}
                rotation={[0, 0, -0.03]}
                castShadow
              >
                <boxGeometry args={[0.64, 0.43, 0.02]} />
                <meshStandardMaterial map={mats.replyLetterTex} roughness={0.82} />
              </mesh>
            </group>
          )}

          {/* MACRO 6: Plain Dull Iron Spearhead on Dark Matte Anvil (s42a & s43) */}
          {macroMode === "iron_anvil" && (
            <group>
              <mesh position={[0, 0, -1.2]} material={mats.forgeWall}>
                <planeGeometry args={[6, 8]} />
              </mesh>
              {/* Dark angled anvil slab */}
              <mesh position={[0, -0.25, -0.18]} rotation={[0.18, 0.05, -0.22]} material={mats.anvilIron}>
                <boxGeometry args={[3.4, 2.2, 0.45]} />
              </mesh>
              {/* Completely ordinary dull matte grey iron spearhead angled diagonally down-right (matching ORIG #42a!) */}
              <group position={[-0.08, 0.05, 0.14]} rotation={[0.16, 0.08, -2.02]}>
                <mesh position={[0, -0.58, 0]} material={mats.plainIron}>
                  <cylinderGeometry args={[0.09, 0.10, 0.72, 12]} />
                </mesh>
                <mesh position={[0, 0.22, 0]} scale={[1.0, 1.0, 0.22]} material={mats.plainIron}>
                  <coneGeometry args={[0.24, 1.15, 4]} />
                </mesh>
              </group>
            </group>
          )}

          {/* MACRO 7: Unpainted Plain Grey Round Iron Disc under Workbench (s42b) */}
          {macroMode === "iron_disc" && (
            <group>
              <mesh position={[0, 0, -0.8]} material={mats.rawStoneWall}>
                <planeGeometry args={[6, 8]} />
              </mesh>
              {/* Wooden workbench top overhanging above */}
              <mesh position={[0, 1.18, 0.15]} material={mats.oakWood} castShadow>
                <boxGeometry args={[3.8, 0.26, 0.85]} />
              </mesh>
              <mesh position={[-1.45, -0.15, -0.1]} material={mats.darkWood}>
                <boxGeometry args={[0.24, 2.6, 0.24]} />
              </mesh>
              {/* Plain raw unpainted dull-grey circular iron blank */}
              <mesh position={[0, -0.05, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mats.plainIron} castShadow>
                <cylinderGeometry args={[1.02, 1.02, 0.09, 32]} />
              </mesh>
            </group>
          )}

          {/* MACRO 8: Ordinary Plain Raw Iron Bars against Rough Stone Wall (s42c) */}
          {macroMode === "iron_bars" && (
            <group>
              <mesh position={[0, 0, -0.45]} material={mats.rawStoneWall}>
                <planeGeometry args={[6, 8]} />
              </mesh>
              {/* Horizontal wooden rack rail */}
              <mesh position={[0, 0.25, -0.22]} material={mats.darkWood}>
                <boxGeometry args={[3.8, 0.18, 0.18]} />
              </mesh>
              {/* 6 plain ordinary raw grey iron stock rods */}
              {[-1.05, -0.63, -0.21, 0.21, 0.63, 1.05].map((bx, i) => (
                <mesh key={i} position={[bx, 0, 0]} rotation={[0.04, 0, 0]} material={mats.plainIron} castShadow>
                  <cylinderGeometry args={[0.045, 0.045, 3.8, 10]} />
                </mesh>
              ))}
            </group>
          )}

          {/* MACRO 9: Plain Iron Spearhead & Unpainted Iron Shield Blank Side-by-Side on Workbench (s44) */}
          {macroMode === "iron_bench" && (
            <group>
              <mesh position={[0, 0, -0.22]} rotation={[0, 0, -0.24]} material={mats.oakWood} receiveShadow>
                <planeGeometry args={[5.8, 7.6]} />
              </mesh>
              {/* Plain dull iron spearhead left — shifted inward so 100% unclipped inside 9:16 frame! */}
              <group position={[-0.56, 0.26, 0.06]} rotation={[0, 0, -0.78]}>
                <mesh position={[0, -0.34, 0]} material={mats.plainIron}>
                  <cylinderGeometry args={[0.055, 0.06, 0.36, 10]} />
                </mesh>
                <mesh position={[0, 0.14, 0]} scale={[1.0, 1.0, 0.24]} material={mats.plainIron}>
                  <coneGeometry args={[0.14, 0.62, 4]} />
                </mesh>
              </group>
              {/* Plain dull grey circular iron shield blank right */}
              <mesh position={[0.48, -0.18, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mats.plainIron} castShadow>
                <cylinderGeometry args={[0.84, 0.84, 0.06, 32]} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
};
