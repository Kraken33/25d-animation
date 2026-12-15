import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import { makeArenaFloorTexture } from "./screens";

export interface ArenaChair3DProps {
  position?: [number, number, number];
  rotationY?: number;
  theme?: "arena_blue" | "spotlight_white";
  micsRed?: boolean;
}

/**
 * Shared Klaus-shaded materials for the sculpted 3D theater chairs so all 100+ seats
 * share one tiny set of GPU materials (zero allocation overhead!).
 */
export function useArenaChairMaterials() {
  const mats = useMemo(() => {
    const blueShell = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#223b75",
        emissive: new THREE.Color("#102252"),
        emissiveIntensity: 0.36,
        roughness: 0.56,
        metalness: 0.24,
      })
    );
    const blueCushion = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#385ba6",
        emissive: new THREE.Color("#193066"),
        emissiveIntensity: 0.32,
        roughness: 0.78,
        metalness: 0.06,
      })
    );
    const blueHeadrest = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#6b95db",
        emissive: new THREE.Color("#254380"),
        emissiveIntensity: 0.28,
        roughness: 0.65,
        metalness: 0.14,
      })
    );
    const blueFrame = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#172342",
        roughness: 0.45,
        metalness: 0.52,
      })
    );

    const whiteShell = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#e6ecf7",
        emissive: new THREE.Color("#94a4bf"),
        emissiveIntensity: 0.14,
        roughness: 0.52,
        metalness: 0.15,
      })
    );
    const whiteCushion = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#cfd8e8",
        roughness: 0.74,
        metalness: 0.05,
      })
    );
    const whiteFrame = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#7b8ba3",
        roughness: 0.38,
        metalness: 0.55,
      })
    );

    const ledGreen = new THREE.MeshStandardMaterial({
      color: "#45ff84",
      emissive: new THREE.Color("#24ff68"),
      emissiveIntensity: 1.55,
      roughness: 0.2,
    });
    const ledRed = new THREE.MeshStandardMaterial({
      color: "#ff3333",
      emissive: new THREE.Color("#ff1818"),
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });

    // Stylized matte ink-black 3D legs + charcoal sneakers + crisp sole trim (matches 2D Bézier ink!)
    const legBlack = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#181d2b",
        emissive: new THREE.Color("#0c101c"),
        emissiveIntensity: 0.22,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const shoeUpper = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#222838",
        emissive: new THREE.Color("#0e1320"),
        emissiveIntensity: 0.22,
        roughness: 0.78,
        metalness: 0.08,
      })
    );
    const shoeSole = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#9aa5b8",
        roughness: 0.72,
        metalness: 0.05,
      })
    );

    return {
      blueShell,
      blueCushion,
      blueHeadrest,
      blueFrame,
      whiteShell,
      whiteCushion,
      whiteFrame,
      ledGreen,
      ledRed,
      legBlack,
      shoeUpper,
      shoeSole,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return mats;
}

export type ArenaChairMatSet = ReturnType<typeof useArenaChairMaterials>;

/**
 * True 3D Sculpted Arena Chair built specifically for 2.5D "Chair Sandwich" seating:
 *  - Rear pedestal legs (z = -0.12) keep floor open for seated character's shins & feet.
 *  - Cushion (y = 0.38..0.44, z = -0.22..+0.09) sits flush under hips & stops cleanly BEHIND
 *    the 2D character plane (z = +0.16) — ZERO waist/leg slicing!
 *  - Sculpted curved backrest + headrest bolster (z = -0.25..-0.14, y = 0.44..1.34) with
 *    glowing rear LED status bar occludes torsos naturally from behind while heads peek above!
 *  - Wide-set sculpted 3D armrests (x = ±0.46, y = 0.72) extend forward to z = +0.30,
 *    wrapping 14 cm IN FRONT of the character card for genuine 3D depth & parallax!
 */
export const ArenaChair3D: React.FC<ArenaChair3DProps & { mats: ArenaChairMatSet }> = ({
  position = [0, 0, 0],
  rotationY = 0,
  theme = "arena_blue",
  micsRed = false,
  mats,
}) => {
  const isWhite = theme === "spotlight_white";
  const shell = isWhite ? mats.whiteShell : mats.blueShell;
  const cushion = isWhite ? mats.whiteCushion : mats.blueCushion;
  const headrest = isWhite ? mats.whiteShell : mats.blueHeadrest;
  const frame = isWhite ? mats.whiteFrame : mats.blueFrame;
  const led = micsRed ? mats.ledRed : mats.ledGreen;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lower cartoon-proportioned pedestal base & column (seat top at y = 0.34m!) */}
      <mesh position={[0, 0.02, -0.04]} receiveShadow material={frame}>
        <cylinderGeometry args={[0.26, 0.30, 0.04, 16]} />
      </mesh>
      <mesh position={[0, 0.145, -0.05]} castShadow material={frame}>
        <cylinderGeometry args={[0.07, 0.088, 0.24, 12]} />
      </mesh>
      {/* Under-seat structural cradle */}
      <mesh position={[0, 0.255, 0.0]} material={frame}>
        <boxGeometry args={[0.72, 0.045, 0.40]} />
      </mesh>

      {/* Full-Depth 3D Seat Cushion (z = -0.21 .. +0.21, top surface at y = 0.345!) */}
      <mesh position={[0, 0.305, 0.0]} castShadow receiveShadow material={cushion}>
        <boxGeometry args={[0.80, 0.08, 0.42]} />
      </mesh>
      {/* Rounded upholstered front cushion bolster at z = +0.21 */}
      <mesh
        position={[0, 0.305, 0.21]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
        material={cushion}
      >
        <cylinderGeometry args={[0.042, 0.042, 0.80, 14]} />
      </mesh>

      {/* Reclined 3D Molded Backrest Assembly (z = -0.25..-0.14, y = 0.34..1.24) */}
      <group position={[0, 0.34, -0.18]} rotation={[-0.10, 0, 0]}>
        {/* Outer sculpted shell */}
        <mesh position={[0, 0.44, -0.05]} castShadow receiveShadow material={shell}>
          <boxGeometry args={[0.84, 0.86, 0.07]} />
        </mesh>
        {/* Front upholstered lumbar cushion */}
        <mesh position={[0, 0.43, 0.005]} castShadow receiveShadow material={cushion}>
          <boxGeometry args={[0.74, 0.76, 0.065]} />
        </mesh>
        {/* Side contoured wing bolsters */}
        <mesh position={[-0.39, 0.44, -0.01]} material={shell}>
          <cylinderGeometry args={[0.045, 0.045, 0.84, 10]} />
        </mesh>
        <mesh position={[0.39, 0.44, -0.01]} material={shell}>
          <cylinderGeometry args={[0.045, 0.045, 0.84, 10]} />
        </mesh>
        {/* Sculpted rounded top headrest bolster */}
        <mesh position={[0, 0.89, -0.02]} rotation={[0, 0, Math.PI / 2]} castShadow material={headrest}>
          <cylinderGeometry args={[0.065, 0.065, 0.78, 14]} />
        </mesh>
        {/* Iconic Rear LED Status Bar on back of chair (matches ref crane-up!) */}
        {!isWhite && (
          <mesh position={[0, 0.74, -0.092]} material={led} layers={NOINK}>
            <boxGeometry args={[0.56, 0.065, 0.025]} />
          </mesh>
        )}
      </group>

      {/* Wide-Set Sculpted 3D Armrests wrapping FORWARD past the recessed torso! */}
      {([-0.46, 0.46] as const).map((ax) => (
        <group key={ax} position={[ax, 0, 0]}>
          {/* Curved structural side bracket connecting seat base to armrest */}
          <mesh position={[0, 0.41, 0.02]} castShadow material={frame}>
            <boxGeometry args={[0.06, 0.26, 0.26]} />
          </mesh>
          {/* Main forward-extending padded armrest bolster (z = -0.18 .. +0.28) */}
          <mesh position={[0, 0.55, 0.05]} castShadow receiveShadow material={headrest}>
            <boxGeometry args={[0.10, 0.062, 0.46]} />
          </mesh>
          {/* Smooth rounded front cap */}
          <mesh position={[0, 0.55, 0.28]} rotation={[0, 0, Math.PI / 2]} material={headrest}>
            <cylinderGeometry args={[0.031, 0.031, 0.10, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Simplified Stylized 3D Matte-Black Seated Legs matching our 2D Big-Medium-Small proportions:
 * Slim, crisp tapered-rectangular thighs + short tapered rectangular shins (wider at knee,
 * slightly narrower at ankle — exact match to our 2D character legs!) + small minimal feet.
 */
export const SeatedLegs3D: React.FC<{ mats: ArenaChairMatSet; scaleX?: number }> = ({
  mats,
  scaleX = 1.0,
}) => {
  return (
    <group scale={[scaleX, 1, 1]}>
      {/* Slim hip bridge tucked neatly under the cropped 2D hoodie hem */}
      <mesh position={[0, 0.375, -0.02]} material={mats.legBlack}>
        <boxGeometry args={[0.38, 0.08, 0.12]} />
      </mesh>

      {([-0.125, 0.125] as const).map((lx) => (
        <group key={lx}>
          {/* 1. Slim rectangular thigh resting cleanly ON TOP of lower 3D cushion (y = 0.378, z = -0.03 -> +0.23) */}
          <mesh
            position={[lx, 0.378, 0.10]}
            castShadow
            receiveShadow
            material={mats.legBlack}
          >
            <boxGeometry args={[0.088, 0.062, 0.26]} />
          </mesh>

          {/* 2. Short, slim tapered rectangular shin (4-sided prism rotated 45° -> crisp rectangle slightly narrower at bottom!) */}
          <mesh
            position={[lx, 0.215, 0.228]}
            rotation={[0.03, Math.PI / 4, 0]}
            castShadow
            receiveShadow
            material={mats.legBlack}
          >
            <cylinderGeometry args={[0.062, 0.044, 0.30, 4]} />
          </mesh>

          {/* 3. Small minimal stylized foot wedge (clean silhouette matching 2D sneakers) */}
          <group position={[lx, 0.042, 0.265]}>
            <mesh position={[0, 0.012, 0]} castShadow material={mats.shoeUpper}>
              <boxGeometry args={[0.076, 0.040, 0.125]} />
            </mesh>
            <mesh position={[0, -0.012, 0.005]} material={mats.shoeSole}>
              <boxGeometry args={[0.080, 0.014, 0.132]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

export interface SilenceWorldProps {
  t: number;
  megaTex: THREE.CanvasTexture;
  ribbonTex: THREE.CanvasTexture;
  ruleTex: THREE.CanvasTexture;
  doorOpen: number; // 1 = open bright slit, 0 = slammed shut
  micsRed: boolean;
  showSpotlight: boolean;
  isCrimson: boolean;
  showMacroMic: boolean;
  showCrowdMic?: boolean;
  /** Hide 3D box chairs near active 2D-chair character slots (or show empty seats only after 18h) */
  showEmptyBgChairs?: boolean;
  /** Tight 3-tier amphitheater risers & upper TEILNEHMER: 101 banner for wide crane/overhead shots */
  packedAmphitheater?: boolean;
}

export interface ArenaSeatSlot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  tier: number;
  sector: number;
  idx: number;
}

/**
 * Generates curved tiered theater seating around the central white ring (radius ~2.3m),
 * leaving clean front/aisle sightlines for the mega-wall, Lukas's corner, and center circle!
 */
export function buildArenaSeats(): ArenaSeatSlot[] {
  const slots: ArenaSeatSlot[] = [];
  const tiers = [
    { r: 4.5, y: 0.0, count: 16 },
    { r: 6.1, y: 0.42, count: 22 },
    { r: 7.7, y: 0.88, count: 26 },
  ];
  let idx = 0;
  for (let ti = 0; ti < tiers.length; ti++) {
    const { r, y, count } = tiers[ti];
    for (let i = 0; i < count; i++) {
      // Leave gap directly in front of the Mega LED wall (-PI/2 ± 0.42 rad)
      // and directly in front of the blast doors (+PI/2 ± 0.25 rad)
      const angle = (i / count) * Math.PI * 2;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      // Skip directly behind Mega Wall (z < -6.2) or blast door entry
      if (dz < -0.78) continue;
      if (dz > 0.90 && Math.abs(dx) < 0.26) continue;
      const x = dx * r;
      const z = dz * r;
      // Face inward toward (0, 0)
      const yaw = Math.atan2(-x, -z);
      const sector = angle < Math.PI * 0.5 ? 0 : angle < Math.PI ? 1 : angle < Math.PI * 1.5 ? 2 : 3;
      slots.push({ x, y, z, yaw, tier: ti, sector, idx: idx++ });
    }
  }
  return slots;
}

export const ARENA_SEATS: ArenaSeatSlot[] = buildArenaSeats();

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const DUST_COUNT = 80;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => ({
  x: (seeded(i, 1) - 0.5) * 15.0,
  y: 0.6 + seeded(i, 2) * 6.8,
  z: (seeded(i, 3) - 0.5) * 15.0,
  sp: 0.14 + seeded(i, 4) * 0.28,
  ph: seeded(i, 5) * Math.PI * 2,
}));

const MIC_POSITIONS: [number, number, number][] = [
  [-2.9, 4.4, -2.2],
  [2.9, 4.4, -2.2],
  [-4.1, 4.5, 1.4],
  [4.1, 4.5, 1.4],
  [-2.3, 4.3, 4.0],
  [2.3, 4.3, 4.0],
  [0.0, 5.2, 1.4],
];

/** Sleek hanging studio condenser microphone with glowing green/red ring LED */
const HangingMic: React.FC<{
  position: [number, number, number];
  scale?: number;
  bodyMat: THREE.Material;
  meshMat: THREE.Material;
  ledMat: THREE.Material;
  haloMat: THREE.Material;
  cordLen?: number;
}> = ({ position, scale = 1, bodyMat, meshMat, ledMat, haloMat, cordLen = 4.2 }) => (
  <group position={position} scale={scale}>
    {/* Suspension cable */}
    <mesh position={[0, cordLen * 0.5 + 0.28, 0]} material={bodyMat}>
      <cylinderGeometry args={[0.014, 0.014, cordLen, 8]} />
    </mesh>
    {/* Top mount collar */}
    <mesh position={[0, 0.24, 0]} material={bodyMat}>
      <cylinderGeometry args={[0.055, 0.08, 0.12, 12]} />
    </mesh>
    {/* Dark cylindrical studio body */}
    <mesh position={[0, 0.06, 0]} material={bodyMat}>
      <cylinderGeometry args={[0.11, 0.11, 0.26, 18]} />
    </mesh>
    {/* Glowing LED status ring (green #2eff6a / crimson #ff1818) */}
    <mesh position={[0, -0.02, 0]} material={ledMat} layers={NOINK}>
      <cylinderGeometry args={[0.122, 0.122, 0.065, 20]} />
    </mesh>
    {/* Soft emissive glow halo around ring */}
    <mesh position={[0, -0.02, 0]} material={haloMat} layers={NOINK}>
      <cylinderGeometry args={[0.165, 0.165, 0.095, 20]} />
    </mesh>
    {/* Lower acoustic capsule grille */}
    <mesh position={[0, -0.14, 0]} material={meshMat}>
      <cylinderGeometry args={[0.105, 0.095, 0.14, 18]} />
    </mesh>
    <mesh position={[0, -0.21, 0]} material={meshMat}>
      <sphereGeometry args={[0.095, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5]} />
    </mesh>
  </group>
);

export const SilenceWorld: React.FC<SilenceWorldProps> = ({
  t,
  megaTex,
  ribbonTex,
  ruleTex,
  doorOpen,
  micsRed,
  showSpotlight,
  isCrimson,
  showMacroMic,
  showCrowdMic = false,
  showEmptyBgChairs = false,
  packedAmphitheater = false,
}) => {
  const floorTex = useMemo(() => makeArenaFloorTexture(), []);

  const mats = useMemo(() => {
    const floorMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        emissiveMap: floorTex,
        emissive: new THREE.Color("#2b4fa8"),
        emissiveIntensity: 0.32,
        roughness: 0.78,
        metalness: 0.10,
      })
    );
    const wallMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1a3578",
        emissive: new THREE.Color("#102459"),
        emissiveIntensity: 0.45,
        roughness: 0.82,
        metalness: 0.14,
      })
    );
    const pillarMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#254799",
        emissive: new THREE.Color("#142b66"),
        emissiveIntensity: 0.35,
        roughness: 0.70,
        metalness: 0.25,
      })
    );
    const riserMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#172f6b",
        emissive: new THREE.Color("#0e1f4d"),
        emissiveIntensity: 0.38,
        roughness: 0.80,
        metalness: 0.12,
      })
    );
    const chairBackMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#365694",
        emissive: new THREE.Color("#192e5e"),
        emissiveIntensity: 0.30,
        roughness: 0.74,
        metalness: 0.08,
      })
    );
    const chairTrimMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#6b92d4",
        roughness: 0.62,
        metalness: 0.20,
      })
    );
    const chairFrameMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1d2a4d",
        roughness: 0.65,
        metalness: 0.35,
      })
    );
    const blastDoorMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1e3c82",
        emissive: new THREE.Color("#11265c"),
        emissiveIntensity: 0.45,
        roughness: 0.46,
        metalness: 0.28,
      })
    );
    const blastDoorFrameMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#142754",
        roughness: 0.60,
        metalness: 0.38,
      })
    );
    const micBodyMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#2b3d63",
        emissive: new THREE.Color("#142240"),
        emissiveIntensity: 0.42,
        roughness: 0.42,
        metalness: 0.48,
      })
    );
    const micGrilleMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#3f5582",
        emissive: new THREE.Color("#1a2b4f"),
        emissiveIntensity: 0.38,
        roughness: 0.50,
        metalness: 0.42,
      })
    );
    const neonBlueMat = new THREE.MeshStandardMaterial({
      color: "#3a8dff",
      emissive: new THREE.Color("#267aff"),
      emissiveIntensity: 1.35,
      roughness: 0.3,
    });
    const neonRedMat = new THREE.MeshStandardMaterial({
      color: "#ff2a2a",
      emissive: new THREE.Color("#ff1818"),
      emissiveIntensity: 1.45,
      roughness: 0.3,
    });
    const micGreenMat = new THREE.MeshStandardMaterial({
      color: "#3cff7a",
      emissive: new THREE.Color("#22ff66"),
      emissiveIntensity: 1.65,
      roughness: 0.2,
    });
    const micRedMat = new THREE.MeshStandardMaterial({
      color: "#ff2a2a",
      emissive: new THREE.Color("#ff1414"),
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const haloGreenMat = new THREE.MeshBasicMaterial({
      color: "#2eff6a",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloRedMat = new THREE.MeshBasicMaterial({
      color: "#ff2020",
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spotlightConeMat = new THREE.MeshBasicMaterial({
      color: "#fff0c4",
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brightCorridorMat = new THREE.MeshBasicMaterial({
      color: "#f2f7ff",
      side: THREE.DoubleSide,
    });

    // Soft radial dust texture
    const dc = document.createElement("canvas");
    dc.width = 64;
    dc.height = 64;
    const dctx = dc.getContext("2d")!;
    const dg = dctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    dg.addColorStop(0, "rgba(210, 232, 255, 0.9)");
    dg.addColorStop(0.5, "rgba(130, 175, 255, 0.35)");
    dg.addColorStop(1, "rgba(100, 140, 255, 0)");
    dctx.fillStyle = dg;
    dctx.fillRect(0, 0, 64, 64);
    const dustTex = new THREE.CanvasTexture(dc);
    const dustMat = new THREE.PointsMaterial({
      map: dustTex,
      size: 0.14,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      floorMat,
      wallMat,
      pillarMat,
      riserMat,
      chairBackMat,
      chairTrimMat,
      chairFrameMat,
      blastDoorMat,
      blastDoorFrameMat,
      micBodyMat,
      micGrilleMat,
      neonBlueMat,
      neonRedMat,
      micGreenMat,
      micRedMat,
      haloGreenMat,
      haloRedMat,
      spotlightConeMat,
      brightCorridorMat,
      dustTex,
      dustMat,
    };
  }, [floorTex]);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [floorTex, mats]);

  // Deterministic floating dust geometry
  const dustGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_COUNT * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => dustGeo.dispose();
  }, [dustGeo]);

  // Update deterministic dust positions every frame (zero Math.random!)
  const attr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < DUST_COUNT; i++) {
    const s = DUST_SEEDS[i];
    attr.setXYZ(
      i,
      s.x + Math.sin(t * s.sp + s.ph) * 0.35,
      0.5 + ((s.y + t * s.sp * 0.25) % 6.8),
      s.z + Math.cos(t * s.sp * 0.8 + s.ph) * 0.35
    );
  }
  attr.needsUpdate = true;

  const stripMat = isCrimson ? mats.neonRedMat : mats.neonBlueMat;
  const activeMicLed = micsRed ? mats.micRedMat : mats.micGreenMat;
  const activeMicHalo = micsRed ? mats.haloRedMat : mats.haloGreenMat;
  const doorSlide = doorOpen * 1.45;

  return (
    <group>
      {/* === CIRCULAR EXPERIMENT HALL FLOOR (A/B/C/D + Glowing Center Ring) === */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        material={mats.floorMat}
      >
        <circleGeometry args={[12.5, 64]} />
      </mesh>

      {/* Tiered circular floor risers for rows 2 & 3 */}
      {packedAmphitheater ? (
        <>
          <mesh position={[0, 0.29, 0]} receiveShadow material={mats.riserMat}>
            <cylinderGeometry args={[3.82, 3.82, 0.58, 48, 1, true]} />
          </mesh>
          <mesh position={[0, 0.58, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.riserMat}>
            <ringGeometry args={[3.82, 5.05, 48]} />
          </mesh>
          <mesh position={[0, 0.90, 0]} receiveShadow material={mats.riserMat}>
            <cylinderGeometry args={[5.05, 5.05, 0.64, 48, 1, true]} />
          </mesh>
          <mesh position={[0, 1.22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.riserMat}>
            <ringGeometry args={[5.05, 7.4, 48]} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.21, 0]} receiveShadow material={mats.riserMat}>
            <cylinderGeometry args={[7.2, 7.2, 0.42, 48, 1, true]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.riserMat}>
            <ringGeometry args={[5.35, 7.2, 48]} />
          </mesh>
          <mesh position={[0, 0.88, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.riserMat}>
            <ringGeometry args={[7.0, 9.6, 48]} />
          </mesh>
        </>
      )}

      {/* === OCTAGONAL / CYLINDRICAL MIDNIGHT-NAVY ARENA WALLS === */}
      <mesh position={[0, 5.5, 0]} material={mats.wallMat}>
        <cylinderGeometry args={[11.2, 11.2, 11.5, 16, 1, true]} />
      </mesh>
      {/* Dark ceiling disc */}
      <mesh position={[0, 10.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.wallMat}>
        <circleGeometry args={[11.4, 24]} />
      </mesh>

      {/* Architectural vertical wall ribs + glowing perimeter strip lights */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const x = Math.cos(a) * 10.85;
        const z = Math.sin(a) * 10.85;
        return (
          <group key={i} position={[x, 5.2, z]} rotation={[0, -a + Math.PI / 2, 0]}>
            <mesh material={mats.pillarMat}>
              <boxGeometry args={[0.42, 10.6, 0.45]} />
            </mesh>
            {/* Glowing ceiling-edge accent bar */}
            <mesh position={[0, 3.8, 0.24]} material={stripMat} layers={NOINK}>
              <boxGeometry args={[0.14, 1.4, 0.04]} />
            </mesh>
          </group>
        );
      })}
      {/* Continuous glowing perimeter ceiling & baseboard light rings */}
      <mesh position={[0, 8.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={stripMat} layers={NOINK}>
        <torusGeometry args={[10.65, 0.05, 8, 48]} />
      </mesh>
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} material={stripMat} layers={NOINK}>
        <torusGeometry args={[10.7, 0.04, 8, 48]} />
      </mesh>

      {/* === MASSIVE STEEL BLAST DOORS (Shot #01a slamming shut at z = 9.4!) === */}
      <group position={[0, 0, 9.4]}>
        {/* Bright outside white corridor backlight (visible only while door slit is open) */}
        {doorOpen > 0.01 && (
          <mesh position={[0, 2.4, 0.35]} material={mats.brightCorridorMat} layers={NOINK}>
            <planeGeometry args={[4.2, 5.2]} />
          </mesh>
        )}
        {/* Outer heavy steel doorframe */}
        <mesh position={[-2.15, 2.4, 0]} material={mats.blastDoorFrameMat}>
          <boxGeometry args={[0.6, 5.2, 0.55]} />
        </mesh>
        <mesh position={[2.15, 2.4, 0]} material={mats.blastDoorFrameMat}>
          <boxGeometry args={[0.6, 5.2, 0.55]} />
        </mesh>
        <mesh position={[0, 4.95, 0]} material={mats.blastDoorFrameMat}>
          <boxGeometry args={[5.0, 0.65, 0.6]} />
        </mesh>
        {/* Left sliding steel door leaf */}
        <group position={[-0.96 - doorSlide, 2.35, 0]}>
          <mesh material={mats.blastDoorMat}>
            <boxGeometry args={[1.90, 4.7, 0.22]} />
          </mesh>
          <mesh position={[0.76, -0.1, -0.14]} material={mats.blastDoorFrameMat}>
            <boxGeometry args={[0.08, 0.85, 0.08]} />
          </mesh>
          <mesh position={[0, 1.3, -0.12]} material={stripMat} layers={NOINK}>
            <boxGeometry args={[1.65, 0.06, 0.03]} />
          </mesh>
        </group>
        {/* Right sliding steel door leaf */}
        <group position={[0.96 + doorSlide, 2.35, 0]}>
          <mesh material={mats.blastDoorMat}>
            <boxGeometry args={[1.90, 4.7, 0.22]} />
          </mesh>
          <mesh position={[-0.76, -0.1, -0.14]} material={mats.blastDoorFrameMat}>
            <boxGeometry args={[0.08, 0.85, 0.08]} />
          </mesh>
          <mesh position={[0, 1.3, -0.12]} material={stripMat} layers={NOINK}>
            <boxGeometry args={[1.65, 0.06, 0.03]} />
          </mesh>
        </group>
      </group>

      {/* === GIANT FRONT MEGA LED DISPLAY WALL (z = -7.6) === */}
      {/* Keep mounted & toggle `visible` so dynamic CanvasTextures (`megaTex`/`ribbonTex`) NEVER lose WebGL binding! */}
      <group position={[0, 3.65, -7.6]} visible={!packedAmphitheater}>
        {/* Sleek dark housing frame */}
        <mesh position={[0, 0, -0.18]} material={mats.pillarMat}>
          <boxGeometry args={[6.9, 6.9, 0.28]} />
        </mesh>
        {/* Crisp emissive LED screen */}
        <mesh position={[0, 0, 0]} layers={NOINK}>
          <planeGeometry args={[6.4, 6.4]} />
          <meshBasicMaterial map={megaTex} toneMapped={false} />
        </mesh>
        {/* Overhead Ribbon Header above Mega Wall (high enough to stay clear of tight Mega-Wall shots) */}
        <mesh position={[0, 4.75, 0.15]} layers={NOINK}>
          <planeGeometry args={[7.4, 1.38]} />
          <meshBasicMaterial map={ribbonTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Sleek architectural upper balcony & floating gold TEILNEHMER: 101 matching ORIG 1.5s & 2.0s! */}
      <group position={[0, 5.25, -7.2]} visible={packedAmphitheater}>
        <mesh position={[0, 0.15, -0.14]}>
          <boxGeometry args={[14.5, 2.2, 0.22]} />
          <meshBasicMaterial color="#071026" />
        </mesh>
        {/* Single crisp horizontal blue balcony rail trim below banner (matches original!) */}
        <mesh position={[0, -0.85, 0.04]} material={stripMat} layers={NOINK}>
          <boxGeometry args={[14.5, 0.055, 0.04]} />
        </mesh>
        <mesh position={[0, 0.12, 0.06]} layers={NOINK}>
          <planeGeometry args={[5.8, 1.05]} />
          <meshBasicMaterial map={ribbonTex} toneMapped={false} />
        </mesh>
      </group>

      {/* === ILLUMINATED WHITE RULE BOARD WALL (Lukas's corner x = -8.6, z = 1.8) === */}
      <group position={[-8.6, 2.25, 1.8]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.10]} material={mats.pillarMat}>
          <boxGeometry args={[2.12, 2.65, 0.16]} />
        </mesh>
        <mesh position={[0, 0, 0.01]} layers={NOINK}>
          <planeGeometry args={[1.96, 2.45]} />
          <meshBasicMaterial map={ruleTex} toneMapped={false} />
        </mesh>
      </group>

      {/* === EMPTY 3D BACKGROUND CHAIRS ONLY WHEN NEEDED (Occupied seats use 2D painted chairs!) === */}
      {showEmptyBgChairs &&
        ARENA_SEATS.filter((s) => s.tier === 2 && Math.abs(s.x) > 3.2).map((s) => (
          <group key={s.idx} position={[s.x, s.y, s.z]} rotation={[0, s.yaw, 0]}>
            <mesh position={[0, 0.24, 0]} material={mats.chairFrameMat}>
              <boxGeometry args={[0.18, 0.48, 0.24]} />
            </mesh>
            <mesh position={[0, 0.48, 0.04]} castShadow receiveShadow material={mats.chairBackMat}>
              <boxGeometry args={[0.72, 0.10, 0.56]} />
            </mesh>
            <mesh position={[0, 1.02, -0.22]} rotation={[-0.1, 0, 0]} castShadow receiveShadow material={mats.chairBackMat}>
              <boxGeometry args={[0.72, 1.02, 0.11]} />
            </mesh>
            <mesh position={[0, 1.50, -0.26]} material={mats.chairTrimMat}>
              <boxGeometry args={[0.68, 0.08, 0.12]} />
            </mesh>
          </group>
        ))}

      {/* === HANGING OVERHEAD STUDIO MICROPHONES (Green LED / Crimson Alarm!) === */}
      {(packedAmphitheater ? MIC_POSITIONS.slice(0, 6) : MIC_POSITIONS).map((pos, i) => (
        <HangingMic
          key={i}
          position={pos}
          scale={packedAmphitheater ? 0.72 : 1.0}
          bodyMat={mats.micBodyMat}
          meshMat={mats.micGrilleMat}
          ledMat={activeMicLed}
          haloMat={activeMicHalo}
        />
      ))}

      {/* Dedicated Hanging Mic right above foreground seated crowd in Shot #04a (08s) */}
      {showCrowdMic && (
        <HangingMic
          position={[0.0, 2.78, 3.05]}
          scale={0.85}
          bodyMat={mats.micBodyMat}
          meshMat={mats.micGrilleMat}
          ledMat={activeMicLed}
          haloMat={activeMicHalo}
          cordLen={3.8}
        />
      )}

      {/* Dedicated Hero High-Detail Hanging Mic for Shot #04b & Shot #35a macro close-ups */}
      {showMacroMic && (
        <HangingMic
          position={[0.0, 2.72, 1.85]}
          scale={1.35}
          bodyMat={mats.micBodyMat}
          meshMat={mats.micGrilleMat}
          ledMat={activeMicLed}
          haloMat={activeMicHalo}
          cordLen={3.8}
        />
      )}

      {/* === DRAMATIC CONE SPOTLIGHT ON LONE CONTESTANT #74 (Shot #04c) === */}
      {showSpotlight && (
        <group position={[0.0, 0.0, -2.1]}>
          <mesh position={[0, 3.0, 0]} material={mats.spotlightConeMat} layers={NOINK}>
            <cylinderGeometry args={[0.14, 0.78, 6.0, 28, 1, true]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} layers={NOINK}>
            <circleGeometry args={[0.78, 28]} />
            <meshBasicMaterial
              color="#ffe9b5"
              transparent
              opacity={0.32}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* === DETERMINISTIC FLOATING ARENA DUST MOTES === */}
      <points geometry={dustGeo} material={mats.dustMat} layers={NOINK} />
    </group>
  );
};
