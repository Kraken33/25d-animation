import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import {
  drawAirlockBoxTex,
  drawDoor68PlacardTex,
  drawDoorSignTex,
  drawIntercomPlateTex,
  drawPhoneHandTex,
  drawPointHandTex,
  drawVault68BoardTex,
  makeCheckerFloorTex,
  makeKitchenTileTex,
  makeScreenTex,
} from "./screens";

export interface Bunker69WorldProps {
  t: number;
  atriumBoardTex: THREE.CanvasTexture;
  supplyBoardTex: THREE.CanvasTexture;
  arcadeScreenTex: THREE.CanvasTexture;
  kitchenBoardTex: THREE.CanvasTexture;
  datePlanBoardTex: THREE.CanvasTexture;
  geneticsChartTex: THREE.CanvasTexture;
  phoneScreenTex: THREE.CanvasTexture;
  sundayBubbleTex: THREE.CanvasTexture;
  /** Genetics chart easel reveal progress (0 = dark chalkboard, 1 = white chart dropped down). */
  easelRevealP: number;
  /** Massive Vault 68 sliding bulkhead door opening progress (0 = shut, 1 = wide open). */
  door68OpenP: number;
  /** Conveyor belt scroll offset in meters. */
  conveyorPhase: number;
  /** Macro stage mode & progress (mounted at y = 18). */
  macroMode: "none" | "phone_week" | "phone_conflict" | "kitchen_board" | "intercom" | "airlock_btn";
  /** Macro hand press / interaction progress (0..1). */
  macroPressP: number;
}

/** Applies Klaus painterly world shader cleanly once to every standard material inside a reusable helper. */
function makeKlausMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

/** Stylized Potted Bunker Hydroponic Plant (ceramic planter + soil + radiating curved frond leaves). */
export const PottedPlant3D: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => {
  const leaves = useMemo(
    () => [
      { ry: 0.0, rx: 0.42, h: 0.34 },
      { ry: 1.05, rx: 0.52, h: 0.38 },
      { ry: 2.1, rx: 0.45, h: 0.32 },
      { ry: 3.15, rx: 0.50, h: 0.36 },
      { ry: 4.2, rx: 0.44, h: 0.34 },
      { ry: 5.25, rx: 0.48, h: 0.30 },
    ],
    []
  );
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.20, 0.14, 0.44, 14]} />
        <meshStandardMaterial color="#8f4f32" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.43, 0]}>
        <cylinderGeometry args={[0.215, 0.205, 0.05, 14]} />
        <meshStandardMaterial color="#a65d3b" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 12]} />
        <meshStandardMaterial color="#2b1e16" roughness={0.95} />
      </mesh>
      {leaves.map((lf, idx) => (
        <group key={idx} position={[0, 0.44, 0]} rotation={[0, lf.ry, 0]}>
          <mesh position={[0, lf.h * 0.5, 0.12]} rotation={[lf.rx, 0, 0]} castShadow>
            <coneGeometry args={[0.09, lf.h, 6]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#2d6e3f" : "#3a874c"} roughness={0.76} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Industrial Hanging Enamel Dome Lamp (cord, green/steel canopy, glowing bulb). */
export const HangingDomeLamp3D: React.FC<{
  position: [number, number, number];
  cordLen?: number;
  shadeColor?: string;
  bulbColor?: string;
}> = ({ position, cordLen = 0.72, shadeColor = "#1f5448", bulbColor = "#ffefc4" }) => (
  <group position={position}>
    <mesh position={[0, cordLen * 0.5, 0]}>
      <cylinderGeometry args={[0.014, 0.014, cordLen, 8]} />
      <meshStandardMaterial color="#1a1d22" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <coneGeometry args={[0.27, 0.18, 18, 1, false]} />
      <meshStandardMaterial color={shadeColor} roughness={0.55} metalness={0.25} />
    </mesh>
    <mesh position={[0, -0.02, 0]} layers={NOINK}>
      <sphereGeometry args={[0.075, 12, 10]} />
      <meshStandardMaterial color={bulbColor} emissive={bulbColor} emissiveIntensity={1.65} />
    </mesh>
  </group>
);

/** Ribbed Cobalt-Blue Industrial Water Storage Tank with manifold pipes, brass gauge & valve wheel. */
const WaterTank3D: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {/* Heavy dark steel plinth */}
    <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[0.58, 0.62, 0.18, 20]} />
      <meshStandardMaterial color="#27313d" roughness={0.75} metalness={0.4} />
    </mesh>
    {/* Main cobalt insulated tank cylinder */}
    <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.52, 0.52, 1.58, 22]} />
      <meshStandardMaterial color="#155d9c" roughness={0.48} metalness={0.18} />
    </mesh>
    {/* Top domed cap */}
    <mesh position={[0, 1.75, 0]} castShadow>
      <sphereGeometry args={[0.52, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      <meshStandardMaterial color="#1868ad" roughness={0.45} metalness={0.2} />
    </mesh>
    {/* 3 reinforcing steel bands */}
    {[0.46, 0.98, 1.48].map((y, i) => (
      <mesh key={i} position={[0, y, 0]}>
        <torusGeometry args={[0.528, 0.022, 8, 24]} />
        <meshStandardMaterial color="#0d3c66" roughness={0.55} metalness={0.35} />
      </mesh>
    ))}
    {/* Front circular pressure gauge + brass pipe */}
    <mesh position={[0, 1.24, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.09, 0.09, 0.04, 16]} />
      <meshStandardMaterial color="#c9a24b" roughness={0.4} metalness={0.6} />
    </mesh>
    <mesh position={[0, 1.24, 0.545]} layers={NOINK}>
      <circleGeometry args={[0.068, 16]} />
      <meshBasicMaterial color="#f2efe6" />
    </mesh>
    {/* Top riser pipe + red valve wheel */}
    <mesh position={[0, 2.08, 0]}>
      <cylinderGeometry args={[0.055, 0.055, 0.42, 12]} />
      <meshStandardMaterial color="#586778" roughness={0.5} metalness={0.55} />
    </mesh>
    <mesh position={[0.14, 1.98, 0.14]} rotation={[0.3, 0.6, 0]}>
      <torusGeometry args={[0.085, 0.018, 8, 16]} />
      <meshStandardMaterial color="#c92e2e" roughness={0.5} />
    </mesh>
  </group>
);

/** Heavy-Duty Steel Ration Storage Rack packed with varied 3D colorful cans, MRE boxes & supply crates! */
const PackedRationRack3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  seed?: number;
}> = ({ position, rotationY = 0, seed = 1 }) => {
  const items = useMemo(() => {
    const colors = ["#d9534f", "#f0ad4e", "#5cb85c", "#3b8ec2", "#e8c848", "#c96f32", "#8e62a8", "#d6d1c4"];
    const out: { x: number; y: number; z: number; w: number; h: number; d: number; col: string; isCan: boolean }[] = [];
    const shelfYs = [0.22, 0.72, 1.22, 1.72, 2.22];
    shelfYs.forEach((sy, si) => {
      for (let slot = 0; slot < 6; slot++) {
        const hsh = (seed * 37 + si * 19 + slot * 13) % 97;
        const isCan = hsh % 3 === 0;
        const w = isCan ? 0.16 : 0.22 + (hsh % 4) * 0.03;
        const h = isCan ? 0.24 + (hsh % 3) * 0.04 : 0.24 + (hsh % 4) * 0.045;
        const d = 0.24 + (hsh % 3) * 0.05;
        out.push({
          x: -0.92 + slot * 0.36 + ((hsh % 5) - 2) * 0.012,
          y: sy + h * 0.5 + 0.02,
          z: ((hsh % 3) - 1) * 0.05,
          w,
          h,
          d,
          col: colors[hsh % colors.length],
          isCan,
        });
      }
    });
    return out;
  }, [seed]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 steel corner uprights */}
      {[
        [-1.12, -0.26],
        [1.12, -0.26],
        [-1.12, 0.26],
        [1.12, 0.26],
      ].map(([ux, uz], i) => (
        <mesh key={i} position={[ux, 1.38, uz]} castShadow>
          <boxGeometry args={[0.055, 2.76, 0.055]} />
          <meshStandardMaterial color="#38414a" roughness={0.62} metalness={0.45} />
        </mesh>
      ))}
      {/* 5 steel shelves */}
      {[0.22, 0.72, 1.22, 1.72, 2.22, 2.70].map((sy, i) => (
        <mesh key={i} position={[0, sy, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.28, 0.04, 0.56]} />
          <meshStandardMaterial color="#58636e" roughness={0.65} metalness={0.35} />
        </mesh>
      ))}
      {/* Packed 3D ration boxes & cans */}
      {items.map((it, idx) =>
        it.isCan ? (
          <mesh key={idx} position={[it.x, it.y, it.z]} castShadow>
            <cylinderGeometry args={[it.w * 0.5, it.w * 0.5, it.h, 12]} />
            <meshStandardMaterial color={it.col} roughness={0.45} metalness={0.25} />
          </mesh>
        ) : (
          <mesh key={idx} position={[it.x, it.y, it.z]} castShadow>
            <boxGeometry args={[it.w, it.h, it.d]} />
            <meshStandardMaterial color={it.col} roughness={0.78} />
          </mesh>
        )
      )}
    </group>
  );
};

/** Detailed Plated Bunker Meal Tray (yellow tray, plate, golden omelet/patty, green peas, roll, milk carton & water cup). */
export const FoodTray3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  trayColor?: string;
}> = ({ position, rotationY = 0, trayColor = "#d9b43b" }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Tray base */}
    <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.42, 0.024, 0.28]} />
      <meshStandardMaterial color={trayColor} roughness={0.55} />
    </mesh>
    {/* White ceramic plate */}
    <mesh position={[-0.07, 0.032, 0.01]} castShadow>
      <cylinderGeometry args={[0.105, 0.088, 0.02, 16]} />
      <meshStandardMaterial color="#f5f4ef" roughness={0.4} />
    </mesh>
    {/* Main golden patty / omelet */}
    <mesh position={[-0.09, 0.052, 0.01]}>
      <sphereGeometry args={[0.055, 12, 8]} />
      <meshStandardMaterial color="#e09a24" roughness={0.68} />
    </mesh>
    {/* Steamed peas/greens side */}
    <mesh position={[-0.02, 0.048, -0.02]}>
      <sphereGeometry args={[0.035, 10, 8]} />
      <meshStandardMaterial color="#4da343" roughness={0.72} />
    </mesh>
    {/* Bread roll / ration bar */}
    <mesh position={[0.08, 0.045, 0.05]}>
      <boxGeometry args={[0.085, 0.042, 0.06]} />
      <meshStandardMaterial color="#c99a56" roughness={0.82} />
    </mesh>
    {/* Water / milk cup */}
    <mesh position={[0.13, 0.075, -0.06]}>
      <cylinderGeometry args={[0.032, 0.026, 0.11, 12]} />
      <meshStandardMaterial color="#e6eff7" roughness={0.35} />
    </mesh>
  </group>
);

/** Handheld White Plate with Meal (carried by hero in s09, s13, s15). */
export const HeldMealPlate3D: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.16, 0.13, 0.022, 18]} />
      <meshStandardMaterial color="#f6f5f0" roughness={0.38} />
    </mesh>
    <mesh position={[-0.03, 0.024, 0]}>
      <sphereGeometry args={[0.065, 12, 8]} />
      <meshStandardMaterial color="#e3a02b" roughness={0.65} />
    </mesh>
    <mesh position={[0.05, 0.02, -0.02]}>
      <sphereGeometry args={[0.04, 10, 8]} />
      <meshStandardMaterial color="#4fa844" roughness={0.7} />
    </mesh>
  </group>
);

/** Teal-Upholstered Steel Bunker Chair (s16–s24). */
export const BunkerChair3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}> = ({ position, rotationY = 0, color = "#1f6e73" }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Cushion seat */}
    <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.48, 0.07, 0.46]} />
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
    {/* Backrest */}
    <mesh position={[0, 0.78, -0.21]} castShadow receiveShadow>
      <boxGeometry args={[0.46, 0.48, 0.07]} />
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
    {/* 4 dark steel legs */}
    {[
      [-0.20, -0.19],
      [0.20, -0.19],
      [-0.20, 0.19],
      [0.20, 0.19],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.22, lz]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.44, 8]} />
        <meshStandardMaterial color="#232a30" roughness={0.6} metalness={0.45} />
      </mesh>
    ))}
  </group>
);

/** Puffy Pleated 3D Chef Toque mounted directly onto a Chef's headGroup! */
export const ChefToque3D: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {/* Crisp starched band */}
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.175, 0.165, 0.14, 18]} />
      <meshStandardMaterial color="#f6f7f9" roughness={0.78} />
    </mesh>
    {/* Puffy cloud-like crown puffs */}
    <mesh position={[0, 0.19, 0]}>
      <sphereGeometry args={[0.15, 14, 12]} />
      <meshStandardMaterial color="#ffffff" roughness={0.76} />
    </mesh>
    <mesh position={[-0.11, 0.17, 0.02]}>
      <sphereGeometry args={[0.115, 12, 10]} />
      <meshStandardMaterial color="#f5f6f8" roughness={0.76} />
    </mesh>
    <mesh position={[0.11, 0.17, 0.02]}>
      <sphereGeometry args={[0.115, 12, 10]} />
      <meshStandardMaterial color="#f5f6f8" roughness={0.76} />
    </mesh>
  </group>
);

/** Fluffy Compact Curly Hair Puffs for Vault 68's lone woman (clean silhouette matching ORIG s34–s37!). */
export const CurlyHairPuffs3D: React.FC<{ position: [number, number, number]; color?: string }> = ({
  position,
  color = "#1a151c",
}) => (
  <group position={position}>
    {[
      [-0.17, 0.06, -0.02, 0.068],
      [0.17, 0.06, -0.02, 0.068],
      [-0.14, 0.15, -0.02, 0.072],
      [0.14, 0.15, -0.02, 0.072],
      [-0.06, 0.19, -0.02, 0.072],
      [0.06, 0.19, -0.02, 0.072],
      [-0.18, -0.02, -0.02, 0.064],
      [0.18, -0.02, -0.02, 0.064],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} layers={NOINK}>
        <sphereGeometry args={[r, 10, 10]} />
        <meshStandardMaterial color={color} roughness={0.88} />
      </mesh>
    ))}
  </group>
);

/** Stylized Comic Sweat Drop for nervous/horrified beats (s09, s42). */
export const SweatDrop3D: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.085);
    sh.bezierCurveTo(0.028, 0.03, 0.048, -0.01, 0.042, -0.042);
    sh.bezierCurveTo(0.036, -0.072, -0.036, -0.072, -0.042, -0.042);
    sh.bezierCurveTo(-0.048, -0.01, -0.028, 0.03, 0, 0.085);
    return new THREE.ShapeGeometry(sh, 16);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh geometry={geo} position={[0, 0, -0.002]} scale={[1.25, 1.18, 1]} layers={NOINK}>
        <meshBasicMaterial color="#1d1126" />
      </mesh>
      <mesh geometry={geo} layers={NOINK}>
        <meshBasicMaterial color="#72d8ff" />
      </mesh>
    </group>
  );
};

/**
 * Spinning Comic Spiral Dizzy Eyes Overlay (Shot #21 exhausted hero!).
 */
export const DizzySpirals3D: React.FC<{
  position: [number, number, number];
  t: number;
}> = ({ position, t }) => {
  const spiralTex = useMemo(() => {
    const { ctx, tex } = makeScreenTex(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1d1126";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5.2; a += 0.16) {
      const r = a * 2.75;
      const px = 64 + Math.cos(a) * r;
      const py = 64 + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 8;
    ctx.stroke();
    return tex;
  }, []);
  useEffect(() => () => spiralTex.dispose(), [spiralTex]);

  return (
    <group position={position}>
      <mesh position={[-0.082, 0, 0]} rotation={[0, 0, -t * 5.2]} layers={NOINK}>
        <planeGeometry args={[0.125, 0.125]} />
        <meshBasicMaterial map={spiralTex} transparent depthTest={false} />
      </mesh>
      <mesh position={[0.082, 0, 0]} rotation={[0, 0, t * 5.2]} layers={NOINK}>
        <planeGeometry args={[0.125, 0.125]} />
        <meshBasicMaterial map={spiralTex} transparent depthTest={false} />
      </mesh>
    </group>
  );
};

/**
 * Stylized Sculpted 3D Hand + Pointing Finger (for Macro Phone s06/s08, Intercom s32, Airlock Button s36).
 */
const MacroPointingHand3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ position, rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
    {/* Teal Vault 69 sleeve cuff */}
    <mesh position={[0.42, -0.44, -0.02]} rotation={[0, 0, 0.72]}>
      <cylinderGeometry args={[0.14, 0.16, 0.44, 14]} />
      <meshStandardMaterial color="#14858b" roughness={0.78} />
    </mesh>
    {/* Palm */}
    <mesh position={[0.18, -0.22, 0]} rotation={[0, 0, 0.65]}>
      <boxGeometry args={[0.24, 0.28, 0.11]} />
      <meshStandardMaterial color="#f6cfb0" roughness={0.76} />
    </mesh>
    {/* Curled fingers */}
    {[-0.05, 0.03, 0.10].map((oy, i) => (
      <mesh key={i} position={[0.14 + i * 0.04, -0.24 - oy * 0.5, 0.05]} rotation={[0, 0, 0.65]}>
        <capsuleGeometry args={[0.034, 0.09, 6, 10]} />
        <meshStandardMaterial color="#e8bc99" roughness={0.78} />
      </mesh>
    ))}
    {/* Extended Index Finger pointing directly at [0, 0, 0] */}
    <mesh position={[0.06, -0.07, 0.03]} rotation={[0, 0, 0.74]}>
      <capsuleGeometry args={[0.036, 0.24, 8, 12]} />
      <meshStandardMaterial color="#f6cfb0" roughness={0.74} />
    </mesh>
  </group>
);

export const Bunker69World: React.FC<Bunker69WorldProps> = ({
  t,
  atriumBoardTex,
  supplyBoardTex,
  arcadeScreenTex,
  kitchenBoardTex,
  datePlanBoardTex,
  geneticsChartTex,
  phoneScreenTex,
  sundayBubbleTex,
  easelRevealP,
  door68OpenP,
  conveyorPhase,
  macroMode,
  macroPressP,
}) => {
  // Procedural static textures & Klaus-shaded architectural materials
  const mats = useMemo(() => {
    const checkerWarm = makeCheckerFloorTex("#4e4b40", "#5d5a4d", 9, 9);
    const checkerCool = makeCheckerFloorTex("#363d42", "#434c52", 9, 14);
    const checkerPlum = makeCheckerFloorTex("#5d4d73", "#6f5d87", 7, 7);
    const tileTex = makeKitchenTileTex(6, 3.5);

    const signKueche = makeScreenTex(512, 140);
    drawDoorSignTex(signKueche.ctx, 512, 140, "KÜCHE", "#212b22", "#f4eedc", "#8c9c78");
    const signVorrat = makeScreenTex(512, 140);
    drawDoorSignTex(signVorrat.ctx, 512, 140, "VORRAT", "#212622", "#e8e3d3", "#7b826d");
    const signClinic = makeScreenTex(512, 140);
    drawDoorSignTex(signClinic.ctx, 512, 140, "KRANKENSTATION", "#16383a", "#e8fbf8", "#48a6a8");
    const signTech = makeScreenTex(512, 140);
    drawDoorSignTex(signTech.ctx, 512, 140, "TECH. KORRIDOR", "#18242b", "#dff2f5", "#4c788a");
    const signBunker68 = makeScreenTex(512, 140);
    drawDoorSignTex(signBunker68.ctx, 512, 140, "BUNKER 68", "#241d2e", "#f0e6ff", "#8775a8");

    const placard68 = makeScreenTex(512, 260);
    drawDoor68PlacardTex(placard68.ctx, 512, 260);
    const vault68Board = makeScreenTex(768, 420);
    drawVault68BoardTex(vault68Board.ctx, 768, 420);
    const intercomIdle = makeScreenTex(512, 640);
    drawIntercomPlateTex(intercomIdle.ctx, 512, 640, false);
    const intercomActive = makeScreenTex(512, 640);
    drawIntercomPlateTex(intercomActive.ctx, 512, 640, true);
    const airlockPlate = makeScreenTex(512, 640);
    drawAirlockBoxTex(airlockPlate.ctx, 512, 640);
    const phoneHand = makeScreenTex(512, 512);
    drawPhoneHandTex(phoneHand.ctx, 512, 512);
    const pointHand = makeScreenTex(512, 512);
    drawPointHandTex(pointHand.ctx, 512, 512);

    return {
      // Floors
      floorWarm: makeKlausMat({ map: checkerWarm, roughness: 0.78 }),
      floorCool: makeKlausMat({ map: checkerCool, roughness: 0.72, metalness: 0.14 }),
      floorPlum: makeKlausMat({ map: checkerPlum, roughness: 0.76 }),
      // Walls
      wallOlive: makeKlausMat({ color: "#766b52", roughness: 0.86 }),
      wallOliveLower: makeKlausMat({ color: "#3d4642", roughness: 0.82 }),
      wallWoodLower: makeKlausMat({ color: "#52321b", roughness: 0.80 }),
      wallTile: makeKlausMat({ map: tileTex, roughness: 0.45 }),
      wallClinic: makeKlausMat({ color: "#4e6b68", roughness: 0.84 }),
      wallClinicLower: makeKlausMat({ color: "#27474a", roughness: 0.78 }),
      wallTech: makeKlausMat({ color: "#344147", roughness: 0.74, metalness: 0.2 }),
      wallPlum: makeKlausMat({ color: "#7d6896", roughness: 0.80 }),
      wallPlumLower: makeKlausMat({ color: "#4d3d63", roughness: 0.76 }),
      // Metals & Trims
      steelDark: makeKlausMat({ color: "#242c33", roughness: 0.56, metalness: 0.48 }),
      steelMid: makeKlausMat({ color: "#5f6c78", roughness: 0.45, metalness: 0.55 }),
      steelLight: makeKlausMat({ color: "#9da8b3", roughness: 0.36, metalness: 0.62 }),
      tealTrim: makeKlausMat({ color: "#1d7a8a", roughness: 0.65, metalness: 0.15 }),
      hazardYellow: makeKlausMat({ color: "#d6a424", roughness: 0.70 }),
      woodWarm: makeKlausMat({ color: "#784928", roughness: 0.74 }),
      ceilingDark: makeKlausMat({ color: "#2b2a24", roughness: 0.90 }),
      // Textures to dispose
      textures: [
        checkerWarm,
        checkerCool,
        checkerPlum,
        tileTex,
        signKueche.tex,
        signVorrat.tex,
        signClinic.tex,
        signTech.tex,
        signBunker68.tex,
        placard68.tex,
        vault68Board.tex,
        intercomIdle.tex,
        intercomActive.tex,
        airlockPlate.tex,
        phoneHand.tex,
        pointHand.tex,
      ],
      signKueche: signKueche.tex,
      signVorrat: signVorrat.tex,
      signClinic: signClinic.tex,
      signTech: signTech.tex,
      signBunker68: signBunker68.tex,
      placard68: placard68.tex,
      vault68Board: vault68Board.tex,
      intercomIdle: intercomIdle.tex,
      intercomActive: intercomActive.tex,
      airlockPlate: airlockPlate.tex,
      phoneHand: phoneHand.tex,
      pointHand: pointHand.tex,
    };
  }, []);

  useEffect(() => {
    return () => {
      mats.textures.forEach((tx) => tx.dispose());
    };
  }, [mats]);

  // Helper: Conveyor Belt moving trays (in Kitchen & Tech Corridor)
  const conveyorTrays = useMemo(() => [0, 1, 2, 3, 4], []);

  const doorSlide = door68OpenP * 0.92;
  const pressDepth = Math.sin(Math.min(1, Math.max(0, macroPressP)) * Math.PI) * 0.045;

  return (
    <group>
      {/* ====================================================================
          ZONE 1A — VAULT 69 MAIN ATRIUM (x = 0, z = 0) · Shots #01, #02
          ==================================================================== */}
      <group position={[0, 0, 0]}>
        {/* Floor + yellow safety corridor lines */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorWarm} receiveShadow>
          <planeGeometry args={[12, 10]} />
        </mesh>
        <mesh position={[-1.4, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazardYellow}>
          <planeGeometry args={[0.12, 8.6]} />
        </mesh>
        <mesh position={[1.4, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazardYellow}>
          <planeGeometry args={[0.12, 8.6]} />
        </mesh>

        {/* Back Wall + Wainscoting + Structural Steel Pilasters */}
        <mesh position={[0, 1.9, -3.5]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[12, 3.8, 0.24]} />
        </mesh>
        <mesh position={[0, 0.55, -3.37]} material={mats.wallOliveLower} receiveShadow>
          <boxGeometry args={[12, 1.1, 0.06]} />
        </mesh>
        <mesh position={[0, 1.12, -3.35]} material={mats.hazardYellow}>
          <boxGeometry args={[12, 0.07, 0.04]} />
        </mesh>
        {/* Left & Right side walls */}
        <mesh position={[-5.4, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[5.4, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        {/* Steel structural columns + horizontal pipes */}
        {[-3.2, -0.2, 1.6, 4.0].map((cx, i) => (
          <mesh key={i} position={[cx, 1.9, -3.32]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.22, 3.8, 0.16]} />
          </mesh>
        ))}
        {/* Exposed ceiling pipes & trusses */}
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[12, 0.22, 10]} />
        </mesh>
        {[-2.4, -0.8, 0.8, 2.4].map((tz, i) => (
          <mesh key={i} position={[0, 3.45, tz]} material={mats.steelDark}>
            <boxGeometry args={[11.6, 0.18, 0.16]} />
          </mesh>
        ))}
        {/* Ceiling overhead fluorescent light bars */}
        {[-1.5, 1.5].map((lx, i) => (
          <group key={i} position={[lx, 3.46, -0.8]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.65, 0.09, 0.34]} />
            </mesh>
            <mesh position={[0, -0.05, 0]} layers={NOINK}>
              <planeGeometry args={[1.52, 0.24]} />
              <meshStandardMaterial color="#fff8e0" emissive="#fff2c2" emissiveIntensity={1.55} />
            </mesh>
          </group>
        ))}

        {/* WALL LED BOARD: BUNKER 69 · BEWOHNER (MÄNNER: 1 / FRAUEN: 99) */}
        <group position={[-0.65, 2.50, -3.28]}>
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[2.06, 1.24, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.075]} layers={NOINK}>
            <planeGeometry args={[1.92, 1.10]} />
            <meshBasicMaterial map={atriumBoardTex} />
          </mesh>
        </group>

        {/* Right Recessed KÜCHE Corridor Archway + Lit Sign (True 3-piece hollow doorway frame!) */}
        <group position={[1.95, 0, -3.32]}>
          {/* Left jamb, right jamb, top lintel */}
          <mesh position={[-0.78, 1.16, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.34, 0.22]} />
          </mesh>
          <mesh position={[0.78, 1.16, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.34, 0.22]} />
          </mesh>
          <mesh position={[0, 2.26, 0]} material={mats.tealTrim}>
            <boxGeometry args={[1.72, 0.18, 0.22]} />
          </mesh>
          {/* Warm lit tiled hallway glimpse behind open archway */}
          <mesh position={[0, 1.16, -0.58]} material={mats.wallTile}>
            <boxGeometry args={[1.72, 2.34, 0.08]} />
          </mesh>
          <mesh position={[0, 0.92, -0.34]} material={mats.steelLight}>
            <boxGeometry args={[1.52, 0.10, 0.40]} />
          </mesh>
          {/* KÜCHE overhead lightbox */}
          <mesh position={[0, 2.58, 0.08]} material={mats.steelDark}>
            <boxGeometry args={[1.18, 0.34, 0.10]} />
          </mesh>
          <mesh position={[0, 2.58, 0.135]} layers={NOINK}>
            <planeGeometry args={[1.10, 0.28]} />
            <meshBasicMaterial map={mats.signKueche} />
          </mesh>
        </group>

        {/* Wall fire extinguisher + hydroponic potted plant */}
        <mesh position={[-3.0, 1.35, -3.22]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.44, 12]} />
          <meshStandardMaterial color="#c72828" roughness={0.4} />
        </mesh>
        <PottedPlant3D position={[-3.5, 0, -2.9]} scale={1.1} />
        <PottedPlant3D position={[4.1, 0, -2.9]} scale={1.05} />
      </group>

      {/* ====================================================================
          ZONE 1B — SUPPLY STORAGE & WATER RESERVE (x = 21, z = 0) · Shots #03, #04
          ==================================================================== */}
      <group position={[21, 0, 0]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorWarm} receiveShadow>
          <planeGeometry args={[10, 10]} />
        </mesh>
        {/* Diagonal yellow warehouse safety floor lanes */}
        <mesh position={[-0.7, 0.005, 0.5]} rotation={[-Math.PI / 2, 0, 0.35]} material={mats.hazardYellow}>
          <planeGeometry args={[0.14, 6.2]} />
        </mesh>
        <mesh position={[0.7, 0.005, 0.5]} rotation={[-Math.PI / 2, 0, -0.35]} material={mats.hazardYellow}>
          <planeGeometry args={[0.14, 6.2]} />
        </mesh>

        {/* Back & Side Walls */}
        <mesh position={[0, 1.9, -3.5]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[10, 3.8, 0.24]} />
        </mesh>
        <mesh position={[-4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[10, 0.22, 10]} />
        </mesh>

        {/* Overhead industrial fluorescent fixture */}
        <group position={[0, 3.46, -0.6]}>
          <mesh material={mats.steelDark}>
            <boxGeometry args={[2.1, 0.09, 0.36]} />
          </mesh>
          <mesh position={[0, -0.05, 0]} layers={NOINK}>
            <planeGeometry args={[1.95, 0.26]} />
            <meshStandardMaterial color="#fff9e6" emissive="#fff2c8" emissiveIntensity={1.6} />
          </mesh>
        </group>

        {/* Horizontal overhead water supply manifold pipe */}
        <mesh position={[0, 2.08, -2.75]} rotation={[0, 0, Math.PI / 2]} material={mats.steelMid}>
          <cylinderGeometry args={[0.05, 0.05, 4.2, 14]} />
        </mesh>

        {/* 4 MASSIVE RIBBED COBALT WATER STORAGE TANKS (cleanly below 100 JAHRE board so zero overlap!) */}
        <group scale={[0.64, 0.62, 0.64]} position={[0, 0, -0.95]}>
          <WaterTank3D position={[-1.65, 0, -2.85]} />
          <WaterTank3D position={[-0.55, 0, -2.85]} />
          <WaterTank3D position={[0.55, 0, -2.85]} />
          <WaterTank3D position={[1.65, 0, -2.85]} />
        </group>

        {/* PACKED INDUSTRIAL RATION SHELVES (framed visibly right beside the cobalt tanks in s03 & s04!) */}
        <PackedRationRack3D position={[-2.15, 0, -2.40]} rotationY={0.08} seed={3} />
        <PackedRationRack3D position={[2.15, 0, -2.40]} rotationY={-0.08} seed={7} />
        <PackedRationRack3D position={[-3.25, 0, 0.35]} rotationY={Math.PI / 2} seed={11} />
        <PackedRationRack3D position={[3.25, 0, 0.35]} rotationY={-Math.PI / 2} seed={17} />

        {/* GREEN-BEZEL LED BOARD: NAHRUNG & WASSER -> 100 JAHRE (100% unobstructed above tanks!) */}
        <group position={[0, 2.66, -3.28]}>
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[1.92, 0.90, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.075]} layers={NOINK}>
            <planeGeometry args={[1.78, 0.78]} />
            <meshBasicMaterial map={supplyBoardTex} />
          </mesh>
        </group>
      </group>

      {/* ====================================================================
          ZONE 1C — CANTEEN / MESS HALL (x = -17, z = 0) · Shots #05, #07, #09
          ==================================================================== */}
      <group position={[-17, 0, 0]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorWarm} receiveShadow>
          <planeGeometry args={[10, 10]} />
        </mesh>
        {/* Warm wooden canteen wainscoting + olive upper walls WITH TRUE OPEN CUTOUT FOR KÜCHE ARCHWAY! */}
        <mesh position={[-3.15, 1.9, -3.4]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[3.7, 3.8, 0.24]} />
        </mesh>
        <mesh position={[2.80, 1.9, -3.4]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[4.4, 3.8, 0.24]} />
        </mesh>
        <mesh position={[-0.35, 3.08, -3.4]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[2.1, 1.44, 0.24]} />
        </mesh>
        <mesh position={[-3.15, 0.58, -3.26]} material={mats.wallWoodLower} receiveShadow>
          <boxGeometry args={[3.7, 1.16, 0.06]} />
        </mesh>
        <mesh position={[2.80, 0.58, -3.26]} material={mats.wallWoodLower} receiveShadow>
          <boxGeometry args={[4.4, 1.16, 0.06]} />
        </mesh>
        <mesh position={[-4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[10, 0.22, 10]} />
        </mesh>

        {/* Illuminated KÜCHE Archway (True 3-piece hollow doorway showing bright tiled kitchen & serving bar!) */}
        <group position={[-0.35, 0, -3.28]}>
          <mesh position={[-0.96, 1.18, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.38, 0.22]} />
          </mesh>
          <mesh position={[0.96, 1.18, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.38, 0.22]} />
          </mesh>
          <mesh position={[0, 2.30, 0]} material={mats.tealTrim}>
            <boxGeometry args={[2.08, 0.18, 0.22]} />
          </mesh>
          {/* Bright tiled kitchen interior visible through TRUE open archway! */}
          <mesh position={[0, 1.18, -1.15]} material={mats.wallTile}>
            <boxGeometry args={[2.6, 2.6, 0.08]} />
          </mesh>
          <mesh position={[0, 2.25, -0.70]} layers={NOINK}>
            <planeGeometry args={[1.5, 0.24]} />
            <meshStandardMaterial color="#fff9e6" emissive="#fff2c8" emissiveIntensity={1.6} />
          </mesh>
          {/* Overhead steel exhaust strip + stainless serving counter + warm kitchen glow */}
          <mesh position={[0, 1.92, -0.82]} material={mats.steelMid}>
            <boxGeometry args={[1.86, 0.24, 0.42]} />
          </mesh>
          <mesh position={[0, 0.92, -0.58]} material={mats.steelLight}>
            <boxGeometry args={[1.82, 0.12, 0.45]} />
          </mesh>
          <mesh position={[0, 0.46, -0.62]} material={mats.steelMid}>
            <boxGeometry args={[1.78, 0.82, 0.38]} />
          </mesh>
          <FoodTray3D position={[-0.42, 0.99, -0.56]} />
          <FoodTray3D position={[0.42, 0.99, -0.56]} />
          {/* KÜCHE overhead lightbox */}
          <mesh position={[0, 2.58, 0.08]} material={mats.steelDark}>
            <boxGeometry args={[1.28, 0.34, 0.10]} />
          </mesh>
          <mesh position={[0, 2.58, 0.135]} layers={NOINK}>
            <planeGeometry args={[1.18, 0.28]} />
            <meshBasicMaterial map={mats.signKueche} />
          </mesh>
        </group>

        {/* Potted bunker plants flanking canteen */}
        <PottedPlant3D position={[-2.1, 0, -2.7]} scale={1.15} />
        <PottedPlant3D position={[1.9, 0, -2.7]} scale={1.08} />

        {/* Hanging warm canteen pendant lamps */}
        <HangingDomeLamp3D position={[-0.4, 2.86, -0.4]} shadeColor="#705a3b" />
        <HangingDomeLamp3D position={[2.2, 2.86, -0.8]} shadeColor="#705a3b" />

        {/* Foreground Wooden Cafeteria Dining Table (s05, s07, s09) */}
        <group position={[-0.35, 0, -0.35]}>
          <mesh position={[0, 0.78, 0]} material={mats.woodWarm} castShadow receiveShadow>
            <boxGeometry args={[2.20, 0.09, 0.92]} />
          </mesh>
          {/* Steel table frame legs */}
          {[-0.95, 0.95].map((lx, i) => (
            <group key={i} position={[lx, 0.38, 0]}>
              <mesh material={mats.steelDark} castShadow>
                <boxGeometry args={[0.07, 0.76, 0.76]} />
              </mesh>
            </group>
          ))}
          {/* Salt/pepper + napkin box prop on corner */}
          <mesh position={[-0.86, 0.87, 0.24]} material={mats.steelLight}>
            <boxGeometry args={[0.12, 0.09, 0.08]} />
          </mesh>
        </group>
        {/* Background second canteen table */}
        <group position={[2.2, 0, -1.65]}>
          <mesh position={[0, 0.78, 0]} material={mats.woodWarm} receiveShadow>
            <boxGeometry args={[1.7, 0.09, 0.82]} />
          </mesh>
          <mesh position={[-0.72, 0.38, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.06, 0.76, 0.65]} />
          </mesh>
          <mesh position={[0.72, 0.38, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.06, 0.76, 0.65]} />
          </mesh>
        </group>
      </group>

      {/* ====================================================================
          ZONE 2A — DORMITORY CORRIDOR (x = 0, z = -22) · Shots #10, #11
          ==================================================================== */}
      <group position={[0, 0, -22]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorCool} receiveShadow>
          <planeGeometry args={[4.4, 15]} />
        </mesh>
        {/* Corridor walls */}
        <mesh position={[-2.0, 1.75, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.5, 15]} />
        </mesh>
        <mesh position={[2.0, 1.75, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.5, 15]} />
        </mesh>
        {/* Lower teal wainscoting + yellow safety stripe */}
        <mesh position={[-1.87, 0.56, 0]} material={mats.wallOliveLower}>
          <boxGeometry args={[0.04, 1.12, 15]} />
        </mesh>
        <mesh position={[1.87, 0.56, 0]} material={mats.wallOliveLower}>
          <boxGeometry args={[0.04, 1.12, 15]} />
        </mesh>
        <mesh position={[-1.85, 1.12, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[0.03, 0.07, 15]} />
        </mesh>
        <mesh position={[1.85, 1.12, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[0.03, 0.07, 15]} />
        </mesh>

        {/* Ceiling + rhythmic fluorescent panels */}
        <mesh position={[0, 3.4, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[4.4, 0.22, 15]} />
        </mesh>
        {[-5.0, -2.0, 1.0, 4.0].map((lz, i) => (
          <group key={i} position={[0, 3.28, lz]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.25, 0.08, 0.42]} />
            </mesh>
            <mesh position={[0, -0.045, 0]} layers={NOINK}>
              <planeGeometry args={[1.12, 0.30]} />
              <meshStandardMaterial color="#f5f8ff" emissive="#dceeff" emissiveIntensity={1.55} />
            </mesh>
          </group>
        ))}

        {/* Teal-framed cabin doors lining right & left walls */}
        {[-3.4, -0.4, 2.6].map((dz, i) => (
          <React.Fragment key={i}>
            <group position={[1.84, 0, dz]}>
              <mesh position={[0, 1.14, 0]} material={mats.tealTrim}>
                <boxGeometry args={[0.14, 2.28, 1.18]} />
              </mesh>
              <mesh position={[-0.04, 1.12, 0]} material={mats.wallOliveLower}>
                <boxGeometry args={[0.09, 2.12, 0.98]} />
              </mesh>
              {/* Chrome handle */}
              <mesh position={[-0.10, 1.02, 0.36]} material={mats.steelLight}>
                <boxGeometry args={[0.06, 0.04, 0.14]} />
              </mesh>
            </group>
            <group position={[-1.84, 0, dz]}>
              <mesh position={[0, 1.14, 0]} material={mats.tealTrim}>
                <boxGeometry args={[0.14, 2.28, 1.18]} />
              </mesh>
              <mesh position={[0.04, 1.12, 0]} material={mats.wallOliveLower}>
                <boxGeometry args={[0.09, 2.12, 0.98]} />
              </mesh>
            </group>
          </React.Fragment>
        ))}

        {/* Far End Wall with VORRAT Doorway + Rich Corridor Background Details (visible Shots #10 & #11!) */}
        <mesh position={[0, 1.75, -7.2]} material={mats.wallOlive}>
          <boxGeometry args={[4.4, 3.5, 0.24]} />
        </mesh>
        <mesh position={[0, 0.56, -7.02]} material={mats.wallOliveLower}>
          <boxGeometry args={[4.4, 1.12, 0.06]} />
        </mesh>
        <mesh position={[0, 1.14, -6.97]} material={mats.hazardYellow}>
          <boxGeometry args={[4.4, 0.07, 0.04]} />
        </mesh>
        <group position={[0, 0, -7.00]}>
          <mesh position={[-0.74, 1.15, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.30, 0.18]} />
          </mesh>
          <mesh position={[0.74, 1.15, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.30, 0.18]} />
          </mesh>
          <mesh position={[0, 2.24, 0]} material={mats.tealTrim}>
            <boxGeometry args={[1.64, 0.16, 0.18]} />
          </mesh>
          <mesh position={[0, 1.12, 0.04]} material={mats.steelDark}>
            <boxGeometry args={[1.32, 2.16, 0.08]} />
          </mesh>
          {/* Illuminated vertical viewport strip on VORRAT door */}
          <mesh position={[0.32, 1.38, 0.10]} layers={NOINK}>
            <planeGeometry args={[0.26, 0.62]} />
            <meshStandardMaterial color="#8ebcd4" emissive="#4d8aa8" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, 2.52, 0.10]} material={mats.steelDark}>
            <boxGeometry args={[1.18, 0.32, 0.08]} />
          </mesh>
          <mesh position={[0, 2.52, 0.145]} layers={NOINK}>
            <planeGeometry args={[1.10, 0.26]} />
            <meshBasicMaterial map={mats.signVorrat} />
          </mesh>
        </group>
        {/* Corridor wall status panels with glowing LEDs, conduit pipes & potted plant */}
        <mesh position={[-1.82, 2.75, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelMid}>
          <cylinderGeometry args={[0.045, 0.045, 14, 10]} />
        </mesh>
        <mesh position={[1.82, 2.75, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelMid}>
          <cylinderGeometry args={[0.045, 0.045, 14, 10]} />
        </mesh>
        <group position={[-1.82, 1.62, -4.8]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={mats.steelDark}>
            <boxGeometry args={[0.68, 0.44, 0.08]} />
          </mesh>
          <mesh position={[-0.16, 0.06, 0.05]} layers={NOINK}>
            <circleGeometry args={[0.035, 12]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0.0, 0.06, 0.05]} layers={NOINK}>
            <circleGeometry args={[0.035, 12]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.5} />
          </mesh>
        </group>
        <PottedPlant3D position={[1.38, 0, -5.8]} scale={1.05} />
        {/* Corner crates */}
        <mesh position={[-1.45, 0.28, -4.6]} material={mats.woodWarm} castShadow>
          <boxGeometry args={[0.56, 0.56, 0.56]} />
        </mesh>
        <mesh position={[-1.42, 0.76, -4.65]} rotation={[0, 0.25, 0]} material={mats.woodWarm} castShadow>
          <boxGeometry args={[0.42, 0.40, 0.42]} />
        </mesh>
      </group>

      {/* ====================================================================
          ZONE 2B — DARK STORAGE GAMING HIDEOUT (x = 20, z = -22) · Shot #12
          ==================================================================== */}
      <group position={[20, 0, -22]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorCool} receiveShadow>
          <planeGeometry args={[7, 7]} />
        </mesh>
        <mesh position={[0, 1.75, -2.6]} material={mats.wallTech} receiveShadow>
          <boxGeometry args={[7, 3.5, 0.24]} />
        </mesh>
        <mesh position={[-2.8, 1.75, 0]} material={mats.wallTech} receiveShadow>
          <boxGeometry args={[0.24, 3.5, 7]} />
        </mesh>
        <mesh position={[2.8, 1.75, 0]} material={mats.wallTech} receiveShadow>
          <boxGeometry args={[0.24, 3.5, 7]} />
        </mesh>
        <mesh position={[0, 3.4, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[7, 0.22, 7]} />
        </mesh>

        {/* Packed dark storage shelf behind hero */}
        <PackedRationRack3D position={[-1.3, 0, -2.15]} seed={23} />
        {/* Stacked crates left */}
        <mesh position={[-1.55, 0.32, -0.5]} material={mats.woodWarm} castShadow>
          <boxGeometry args={[0.64, 0.64, 0.64]} />
        </mesh>
        <mesh position={[-1.50, 0.88, -0.55]} rotation={[0, 0.18, 0]} material={mats.woodWarm} castShadow>
          <boxGeometry args={[0.50, 0.48, 0.50]} />
        </mesh>

        {/* Gaming Desk + Glowing Retro Space-Shooter Computer Monitor (right foreground-mid) */}
        <group position={[1.05, 0, -0.85]}>
          <mesh position={[0, 0.78, 0]} material={mats.steelDark} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.08, 0.86]} />
          </mesh>
          <mesh position={[-0.60, 0.38, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.08, 0.76, 0.74]} />
          </mesh>
          <mesh position={[0.60, 0.38, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.08, 0.76, 0.74]} />
          </mesh>
          {/* Chunky monitor stand + screen rotated slightly toward camera & hero */}
          <group position={[0.14, 1.18, -0.10]} rotation={[0, -0.52, 0]}>
            <mesh position={[0, -0.32, 0]} material={mats.steelMid}>
              <boxGeometry args={[0.22, 0.18, 0.16]} />
            </mesh>
            <mesh material={mats.steelDark} castShadow>
              <boxGeometry args={[0.92, 0.64, 0.18]} />
            </mesh>
            <mesh position={[0, 0, 0.095]} layers={NOINK}>
              <planeGeometry args={[0.82, 0.54]} />
              <meshBasicMaterial map={arcadeScreenTex} />
            </mesh>
          </group>
          {/* Mechanical backlit keyboard */}
          <mesh position={[-0.24, 0.84, 0.12]} rotation={[0.06, -0.25, 0]} material={mats.steelMid}>
            <boxGeometry args={[0.46, 0.035, 0.18]} />
          </mesh>
        </group>
      </group>

      {/* ====================================================================
          ZONE 3 — INDUSTRIAL BUNKER KITCHEN & CONVEYOR HATCH (x = -22, z = -22)
          Shots #13, #15, #25, #27, #28
          ==================================================================== */}
      <group position={[-22, 0, -22]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorCool} receiveShadow>
          <planeGeometry args={[11, 10]} />
        </mesh>
        {/* Commercial Glazed Subway-Tile Kitchen Walls */}
        <mesh position={[0, 1.9, -3.5]} material={mats.wallTile} receiveShadow>
          <boxGeometry args={[11, 3.8, 0.24]} />
        </mesh>
        <mesh position={[-4.6, 1.9, 0]} material={mats.wallTile} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[4.6, 1.9, 0]} material={mats.wallTile} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[11, 0.22, 10]} />
        </mesh>

        {/* Overhead Fluorescent Strips */}
        {[-1.4, 1.6].map((lx, i) => (
          <group key={i} position={[lx, 3.46, -0.8]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.8, 0.08, 0.34]} />
            </mesh>
            <mesh position={[0, -0.045, 0]} layers={NOINK}>
              <planeGeometry args={[1.66, 0.24]} />
              <meshStandardMaterial color="#fff9eb" emissive="#fff3d1" emissiveIntensity={1.55} />
            </mesh>
          </group>
        ))}

        {/* Towering Stainless Exhaust Hood over Stove Line */}
        <mesh position={[0, 2.74, -2.55]} material={mats.steelMid} castShadow>
          <boxGeometry args={[5.4, 0.68, 1.15]} />
        </mesh>
        <mesh position={[0, 3.30, -2.55]} material={mats.steelDark}>
          <boxGeometry args={[1.4, 0.56, 0.85]} />
        </mesh>

        {/* Back Commercial Cooking Range + Simmering Orange Stew Pots */}
        <mesh position={[0, 0.48, -2.75]} material={mats.steelLight} receiveShadow castShadow>
          <boxGeometry args={[5.2, 0.96, 0.92]} />
        </mesh>
        {[-1.5, 0.1, 1.6].map((px, i) => (
          <group key={i} position={[px, 1.12, -2.72]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.22, 0.32, 16]} />
              <meshStandardMaterial color={i === 1 ? "#c76128" : "#8f9aa6"} roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.21, 0.21, 0.02, 16]} />
              <meshStandardMaterial color="#de7a2c" roughness={0.45} />
            </mesh>
          </group>
        ))}

        {/* Front Stainless Serving Counter Island (where chefs plate 200 meals) */}
        <group position={[-0.5, 0, -0.65]}>
          <mesh position={[0, 0.48, 0]} material={mats.steelMid} castShadow receiveShadow>
            <boxGeometry args={[4.4, 0.96, 0.92]} />
          </mesh>
          <mesh position={[0, 0.98, 0]} material={mats.steelLight} receiveShadow>
            <boxGeometry args={[4.5, 0.06, 0.98]} />
          </mesh>
          {/* Row of plated yellow food trays waiting on counter */}
          <FoodTray3D position={[-1.45, 1.01, 0.10]} />
          <FoodTray3D position={[-0.52, 1.01, 0.10]} />
          <FoodTray3D position={[0.42, 1.01, 0.10]} />
          <FoodTray3D position={[1.38, 1.01, 0.10]} />
        </group>

        {/* MOTORIZED CARGO CONVEYOR BELT running cleanly into Wall Pass-Through Hatch (clear of hero in s25!) */}
        <group position={[2.88, 0, 1.05]}>
          {/* Steel conveyor frame + legs */}
          <mesh position={[0, 0.88, 0]} material={mats.steelDark} castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.18, 0.68]} />
          </mesh>
          <mesh position={[0, 0.975, 0]}>
            <boxGeometry args={[3.35, 0.02, 0.56]} />
            <meshStandardMaterial color="#1d2228" roughness={0.92} />
          </mesh>
          {/* Side guide rails */}
          <mesh position={[0, 1.02, 0.32]} material={mats.steelLight}>
            <boxGeometry args={[3.4, 0.08, 0.04]} />
          </mesh>
          <mesh position={[0, 1.02, -0.32]} material={mats.steelLight}>
            <boxGeometry args={[3.4, 0.08, 0.04]} />
          </mesh>
          {[-1.3, 0, 1.3].map((lx, i) => (
            <mesh key={i} position={[lx, 0.42, 0]} material={mats.steelDark}>
              <boxGeometry args={[0.10, 0.84, 0.60]} />
            </mesh>
          ))}
          {/* Moving Food Trays gliding steadily rightward into wall hatch (clamped strictly inside belt!) */}
          {[0, 1, 2].map((idx) => {
            const localX = (((conveyorPhase + idx * 1.15) % 3.35) - 1.65);
            return <FoodTray3D key={idx} position={[localX, 0.99, 0]} />;
          })}

          {/* Wall Pass-Through Hatch Portal at right end (x = 1.62 relative -> wall x = 4.50) */}
          <group position={[1.60, 1.24, 0]}>
            <mesh material={mats.tealTrim}>
              <boxGeometry args={[0.18, 0.96, 1.02]} />
            </mesh>
            <mesh position={[-0.04, 0, 0]}>
              <boxGeometry args={[0.14, 0.78, 0.82]} />
              <meshBasicMaterial color="#0b1014" />
            </mesh>
          </group>
        </group>

        {/* Open Doorway to TECH. KORRIDOR right beside conveyor hatch (Shot #28 — clean dark recessed opening!) */}
        <group position={[4.45, 0, -0.95]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[-0.70, 1.15, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.14, 2.30, 0.20]} />
          </mesh>
          <mesh position={[0.70, 1.15, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.14, 2.30, 0.20]} />
          </mesh>
          <mesh position={[0, 2.24, 0]} material={mats.tealTrim}>
            <boxGeometry args={[1.54, 0.16, 0.20]} />
          </mesh>
          {/* Dark interior corridor recess sitting cleanly IN FRONT of the right wall */}
          <mesh position={[0, 1.12, -0.02]}>
            <boxGeometry args={[1.30, 2.18, 0.08]} />
            <meshBasicMaterial color="#0d161c" />
          </mesh>
          <mesh position={[0, 2.52, 0.08]} material={mats.steelDark}>
            <boxGeometry args={[1.42, 0.34, 0.10]} />
          </mesh>
          <mesh position={[0, 2.52, 0.135]} layers={NOINK}>
            <planeGeometry args={[1.32, 0.28]} />
            <meshBasicMaterial map={mats.signTech} />
          </mesh>
        </group>

        {/* Left Doorway back to Canteen (Shot #15 — bright open canteen hall vista matching ORIG #15!) */}
        <group position={[-4.45, 0, -0.75]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[-0.78, 1.16, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.34, 0.22]} />
          </mesh>
          <mesh position={[0.78, 1.16, 0]} material={mats.tealTrim}>
            <boxGeometry args={[0.16, 2.34, 0.22]} />
          </mesh>
          <mesh position={[0, 2.26, 0]} material={mats.tealTrim}>
            <boxGeometry args={[1.72, 0.18, 0.22]} />
          </mesh>
          {/* Warm lit canteen hallway glimpse cleanly recessed behind frame */}
          <mesh position={[0, 1.16, -0.02]}>
            <boxGeometry args={[1.42, 2.20, 0.06]} />
            <meshStandardMaterial color="#5c533c" roughness={0.85} />
          </mesh>
          {/* Lower teal wainscoting & floor strip visible inside canteen beyond */}
          <mesh position={[0, 0.56, 0.02]} material={mats.wallOliveLower}>
            <boxGeometry args={[1.40, 1.04, 0.04]} />
          </mesh>
          <mesh position={[0, 1.10, 0.03]} material={mats.hazardYellow}>
            <boxGeometry args={[1.40, 0.06, 0.03]} />
          </mesh>
          <mesh position={[0, 2.02, 0.03]} layers={NOINK}>
            <planeGeometry args={[1.0, 0.14]} />
            <meshStandardMaterial color="#fff8e0" emissive="#ffeec0" emissiveIntensity={1.4} />
          </mesh>
        </group>
      </group>

      {/* ====================================================================
          ZONE 4A — LOUNGE / DATE-PLAN MEETING ROOM (x = 0, z = -44) · Shots #16–#20
          ==================================================================== */}
      <group position={[0, 0, -44]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorWarm} receiveShadow>
          <planeGeometry args={[10, 10]} />
        </mesh>
        <mesh position={[0, 1.9, -3.4]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[10, 3.8, 0.24]} />
        </mesh>
        <mesh position={[0, 0.56, -3.26]} material={mats.wallOliveLower}>
          <boxGeometry args={[10, 1.12, 0.06]} />
        </mesh>
        <mesh position={[-4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[4.5, 1.9, 0]} material={mats.wallOlive} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[10, 0.22, 10]} />
        </mesh>

        {/* Hanging Green-Enamel Industrial Dome Lamps (signature visual of s16–s20!) */}
        <HangingDomeLamp3D position={[-1.05, 2.76, -1.2]} shadeColor="#1b5448" />
        <HangingDomeLamp3D position={[1.15, 2.76, -1.2]} shadeColor="#1b5448" />

        {/* LARGE ALUMINUM-FRAMED "DATE-PLAN" WHITEBOARD ON BACK WALL */}
        <group position={[0, 1.88, -3.22]}>
          <mesh material={mats.steelMid} castShadow>
            <boxGeometry args={[2.32, 1.56, 0.09]} />
          </mesh>
          <mesh position={[0, 0, 0.052]} layers={NOINK}>
            <planeGeometry args={[2.18, 1.42]} />
            <meshBasicMaterial map={datePlanBoardTex} />
          </mesh>
          {/* Marker tray + colored dry-erase pens */}
          <mesh position={[0, -0.80, 0.09]} material={mats.steelLight}>
            <boxGeometry args={[1.6, 0.05, 0.12]} />
          </mesh>
          <mesh position={[-0.35, -0.76, 0.11]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
            <meshStandardMaterial color="#d93848" />
          </mesh>
          <mesh position={[0.12, -0.76, 0.11]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
            <meshStandardMaterial color="#2563eb" />
          </mesh>
        </group>

        {/* Meeting table + Bunker chairs + corner plant */}
        <group position={[0, 0, -2.05]}>
          <mesh position={[0, 0.74, 0]} material={mats.woodWarm} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.07, 0.72]} />
          </mesh>
          <mesh position={[-0.72, 0.36, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.06, 0.72, 0.62]} />
          </mesh>
          <mesh position={[0.72, 0.36, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.06, 0.72, 0.62]} />
          </mesh>
        </group>
        <BunkerChair3D position={[0.55, 0, 0.45]} rotationY={Math.PI} />
        <BunkerChair3D position={[-1.35, 0, 0.30]} rotationY={2.7} />
        <PottedPlant3D position={[-3.2, 0, -2.6]} scale={1.15} />
      </group>

      {/* ====================================================================
          ZONE 4B — INFIRMARY / MEDBAY (x = 21, z = -44) · Shots #21–#24
          ==================================================================== */}
      <group position={[21, 0, -44]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorCool} receiveShadow>
          <planeGeometry args={[10, 10]} />
        </mesh>
        <mesh position={[0, 1.9, -3.4]} material={mats.wallClinic} receiveShadow>
          <boxGeometry args={[10, 3.8, 0.24]} />
        </mesh>
        <mesh position={[0, 0.56, -3.26]} material={mats.wallClinicLower}>
          <boxGeometry args={[10, 1.12, 0.06]} />
        </mesh>
        <mesh position={[-4.5, 1.9, 0]} material={mats.wallClinic} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[4.5, 1.9, 0]} material={mats.wallClinic} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[10, 0.22, 10]} />
        </mesh>

        {/* Overhead clinical light panel */}
        <group position={[0, 3.46, -0.8]}>
          <mesh material={mats.steelDark}>
            <boxGeometry args={[2.1, 0.08, 0.40]} />
          </mesh>
          <mesh position={[0, -0.045, 0]} layers={NOINK}>
            <planeGeometry args={[1.95, 0.30]} />
            <meshStandardMaterial color="#f2fffe" emissive="#dcfffc" emissiveIntensity={1.55} />
          </mesh>
        </group>

        {/* Illuminated KRANKENSTATION Double Frosted-Glass Doors (ZERO Z-fighting — glass panels cleanly proud!) */}
        <group position={[1.05, 0, -3.22]}>
          <mesh position={[0, 1.18, 0]} material={mats.tealTrim}>
            <boxGeometry args={[1.88, 2.38, 0.12]} />
          </mesh>
          <mesh position={[-0.42, 1.16, 0.09]}>
            <boxGeometry args={[0.78, 2.18, 0.05]} />
            <meshStandardMaterial color="#c4dede" roughness={0.38} />
          </mesh>
          <mesh position={[0.42, 1.16, 0.09]}>
            <boxGeometry args={[0.78, 2.18, 0.05]} />
            <meshStandardMaterial color="#c4dede" roughness={0.38} />
          </mesh>
          {/* Red medical cross decal cleanly proud of frosted glass */}
          <mesh position={[0.42, 1.48, 0.14]} layers={NOINK}>
            <boxGeometry args={[0.22, 0.06, 0.015]} />
            <meshBasicMaterial color="#d92b38" />
          </mesh>
          <mesh position={[0.42, 1.48, 0.14]} layers={NOINK}>
            <boxGeometry args={[0.06, 0.22, 0.015]} />
            <meshBasicMaterial color="#d92b38" />
          </mesh>
          {/* Illuminated KRANKENSTATION overhead sign */}
          <mesh position={[0, 2.58, 0.10]} material={mats.steelDark}>
            <boxGeometry args={[1.64, 0.34, 0.10]} />
          </mesh>
          <mesh position={[0, 2.58, 0.155]} layers={NOINK}>
            <planeGeometry args={[1.54, 0.28]} />
            <meshBasicMaterial map={mats.signClinic} />
          </mesh>
        </group>

        {/* Medical Supply Cabinet (left bg) */}
        <group position={[-2.35, 0, -2.95]}>
          <mesh position={[0, 1.05, 0]} material={mats.steelLight} castShadow>
            <boxGeometry args={[1.1, 2.1, 0.48]} />
          </mesh>
          <mesh position={[0, 1.45, 0.25]}>
            <boxGeometry args={[0.92, 0.92, 0.04]} />
            <meshStandardMaterial color="#96c9cf" roughness={0.22} />
          </mesh>
        </group>
        <PottedPlant3D position={[-1.4, 0, -1.6]} scale={1.1} />

        {/* WOODEN A-FRAME LECTURE EASEL WITH ANIMATED GENETICS CHART (Shots #22–#24) */}
        <group position={[0.92, 0, -1.55]} rotation={[0, -0.22, 0]}>
          {/* Left, right & rear easel wooden legs */}
          <mesh position={[-0.44, 0.92, 0.04]} rotation={[0.06, 0, -0.08]} material={mats.woodWarm} castShadow>
            <boxGeometry args={[0.065, 1.92, 0.065]} />
          </mesh>
          <mesh position={[0.44, 0.92, 0.04]} rotation={[0.06, 0, 0.08]} material={mats.woodWarm} castShadow>
            <boxGeometry args={[0.065, 1.92, 0.065]} />
          </mesh>
          <mesh position={[0, 0.90, -0.34]} rotation={[-0.36, 0, 0]} material={mats.woodWarm}>
            <boxGeometry args={[0.06, 1.90, 0.06]} />
          </mesh>
          {/* Dark green chalkboard backing */}
          <mesh position={[0, 1.42, 0.08]} material={mats.wallClinicLower} castShadow>
            <boxGeometry args={[1.18, 1.24, 0.05]} />
          </mesh>
          {/* Animated White Genetics Diagram Sheet (scales/flips smoothly from top bar via easelRevealP!) */}
          {easelRevealP > 0.02 && (
            <group position={[0, 2.00, 0.115]} scale={[1, Math.max(0.04, easelRevealP), 1]}>
              <mesh position={[0, -0.57, 0]} layers={NOINK}>
                <planeGeometry args={[1.08, 1.14]} />
                <meshBasicMaterial map={geneticsChartTex} />
              </mesh>
            </group>
          )}
        </group>

        {/* Patient Chair foreground left (where hero sits in s21–s24) */}
        <BunkerChair3D position={[-0.48, 0, 0.25]} rotationY={0.12} color="#176b6e" />

        {/* Floating Comic "SO / FREI" Sunday Thought Cloud (Shot #21) */}
        <mesh position={[0.16, 1.66, 0.28]} name="sunday_thought_cloud" visible={false} layers={NOINK}>
          <planeGeometry args={[0.62, 0.50]} />
          <meshBasicMaterial map={sundayBubbleTex} transparent />
        </mesh>
      </group>

      {/* ====================================================================
          ZONE 5A — TECHNICAL CORRIDOR & MASSIVE DOOR 68 (x = -22, z = -44)
          Shots #29, #30, #31, #33, #38, #39–#42
          ==================================================================== */}
      <group position={[-22, 0, -44]}>
        {/* Ends cleanly at Door 68 threshold (z = -9.6) so ZERO coplanar Z-fighting with Vault 68 floor beyond! */}
        <mesh position={[0, 0, -0.8]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorCool} receiveShadow>
          <planeGeometry args={[4.4, 17.6]} />
        </mesh>
        {/* Left & Right industrial steel corridor walls (extended cleanly to +8.0 for Shot #29 forward walk!) */}
        <mesh position={[-2.05, 1.85, -1.5]} material={mats.wallTech} receiveShadow>
          <boxGeometry args={[0.24, 3.7, 20]} />
        </mesh>
        <mesh position={[2.05, 1.85, -1.5]} material={mats.wallTech} receiveShadow>
          <boxGeometry args={[0.24, 3.7, 20]} />
        </mesh>
        {/* Far Kitchen-End Tiled Wall at local z = +7.8 (clean background behind hero in Shot #29 — zero Door 68 spoiler!) */}
        <mesh position={[0, 1.85, 7.8]} material={mats.wallTile} receiveShadow>
          <boxGeometry args={[4.4, 3.7, 0.24]} />
        </mesh>
        <mesh position={[0, 0.56, 7.66]} material={mats.wallTech}>
          <boxGeometry args={[4.2, 1.12, 0.06]} />
        </mesh>
        <mesh position={[-1.32, 1.18, 7.64]} material={mats.tealTrim}>
          <boxGeometry args={[1.05, 0.88, 0.12]} />
        </mesh>
        <mesh position={[-1.32, 1.18, 7.56]}>
          <boxGeometry args={[0.84, 0.68, 0.06]} />
          <meshBasicMaterial color="#0b1014" />
        </mesh>
        {/* Tiled wall section near kitchen conveyor exit (Shot #29) */}
        <mesh position={[1.91, 1.6, 3.2]} material={mats.wallTile} receiveShadow>
          <boxGeometry args={[0.06, 3.0, 8.8]} />
        </mesh>
        {/* Yellow waist hazard stripe */}
        <mesh position={[-1.91, 1.04, -5.8]} material={mats.hazardYellow}>
          <boxGeometry args={[0.04, 0.08, 9.6]} />
        </mesh>
        <mesh position={[1.91, 1.04, -5.8]} material={mats.hazardYellow}>
          <boxGeometry args={[0.04, 0.08, 9.6]} />
        </mesh>

        {/* Ceiling + Exposed HVAC Ductwork + Parallel Pipe Bundles */}
        <mesh position={[0, 3.6, -1.5]} material={mats.ceilingDark}>
          <boxGeometry args={[4.5, 0.22, 22]} />
        </mesh>
        <mesh position={[-1.25, 3.25, -1.5]} material={mats.steelMid}>
          <boxGeometry args={[0.55, 0.34, 20]} />
        </mesh>
        <mesh position={[1.35, 3.26, -1.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelLight}>
          <cylinderGeometry args={[0.075, 0.075, 20, 12]} />
        </mesh>
        <mesh position={[1.56, 3.16, -1.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.hazardYellow}>
          <cylinderGeometry args={[0.05, 0.05, 20, 10]} />
        </mesh>

        {/* Dramatic Overhead Ceiling Light Panels down the Tech Corridor */}
        {[5.6, 2.2, -1.4, -5.0, -8.4].map((lz, i) => (
          <group key={i} position={[0, 3.46, lz]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.18, 0.08, 0.42]} />
            </mesh>
            <mesh position={[0, -0.045, 0]} layers={NOINK}>
              <planeGeometry args={[1.06, 0.30]} />
              <meshStandardMaterial color="#fff3cf" emissive="#ffd98a" emissiveIntensity={1.65} />
            </mesh>
          </group>
        ))}

        {/* Long Cargo Conveyor Belt along screen-RIGHT wall in Shot #29 (local x = -1.32 when camera looks +Z!) */}
        <group position={[-1.32, 0, 3.6]}>
          <mesh position={[0, 0.86, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.72, 0.16, 7.8]} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[0.58, 0.02, 7.7]} />
            <meshStandardMaterial color="#191e24" roughness={0.92} />
          </mesh>
          {[-2.8, 0, 2.8].map((tz, i) => (
            <mesh key={i} position={[0, 0.42, tz]} material={mats.steelDark}>
              <boxGeometry args={[0.62, 0.84, 0.10]} />
            </mesh>
          ))}
          {conveyorTrays.map((idx) => {
            const localZ = 3.5 - ((conveyorPhase + idx * 1.45) % 7.0);
            return <FoodTray3D key={idx} position={[0, 0.97, localZ]} rotationY={Math.PI / 2} />;
          })}
        </group>

        {/* MONUMENTAL REINFORCED STEEL BULKHEAD DOOR "68" (at local z = -9.6 -> world z = -53.6) */}
        <group position={[0, 0, -9.6]}>
          {/* Thick recessed steel surround frame */}
          <mesh position={[-1.48, 1.80, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[1.05, 3.6, 0.46]} />
          </mesh>
          <mesh position={[1.48, 1.80, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[1.05, 3.6, 0.46]} />
          </mesh>
          <mesh position={[0, 3.06, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[4.1, 1.08, 0.46]} />
          </mesh>

          {/* Left Sliding Bulkhead Leaf */}
          <group position={[-0.49 - doorSlide, 1.28, 0.04]}>
            <mesh material={mats.steelLight} castShadow receiveShadow>
              <boxGeometry args={[0.96, 2.54, 0.18]} />
            </mesh>
            {/* Armored viewport window */}
            <mesh position={[0.04, 0.38, 0.10]}>
              <boxGeometry args={[0.38, 0.56, 0.04]} />
              <meshStandardMaterial color="#18222e" roughness={0.2} metalness={0.5} />
            </mesh>
            {/* Horizontal reinforcement rib */}
            <mesh position={[0, -0.36, 0.10]} material={mats.steelMid}>
              <boxGeometry args={[0.88, 0.14, 0.04]} />
            </mesh>
          </group>

          {/* Right Sliding Bulkhead Leaf */}
          <group position={[0.49 + doorSlide, 1.28, 0.04]}>
            <mesh material={mats.steelLight} castShadow receiveShadow>
              <boxGeometry args={[0.96, 2.54, 0.18]} />
            </mesh>
            <mesh position={[-0.04, 0.38, 0.10]}>
              <boxGeometry args={[0.38, 0.56, 0.04]} />
              <meshStandardMaterial color="#18222e" roughness={0.2} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.36, 0.10]} material={mats.steelMid}>
              <boxGeometry args={[0.88, 0.14, 0.04]} />
            </mesh>
          </group>

          {/* BOLD YELLOW/BLACK HAZARD PLACARD "68" ABOVE DOOR LINTEL */}
          <group position={[0, 2.90, 0.25]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.04, 0.56, 0.08]} />
            </mesh>
            <mesh position={[0, 0, 0.045]} layers={NOINK}>
              <planeGeometry args={[0.96, 0.48]} />
              <meshBasicMaterial map={mats.placard68} />
            </mesh>
          </group>

          {/* Left Jamb: Glowing Red Airlock Button Box */}
          <group position={[-1.24, 1.26, 0.25]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[0.24, 0.34, 0.08]} />
            </mesh>
            <mesh position={[0, 0, 0.05]} layers={NOINK}>
              <cylinderGeometry args={[0.048, 0.048, 0.03, 14]} />
              <meshStandardMaterial color="#e01e1e" emissive="#ff1414" emissiveIntensity={1.45} />
            </mesh>
          </group>

          {/* Right Jamb: Brushed-Steel Intercom Panel (Shot #33!) */}
          <group position={[1.24, 1.32, 0.25]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[0.26, 0.34, 0.07]} />
            </mesh>
            <mesh position={[0, 0, 0.04]} layers={NOINK}>
              <planeGeometry args={[0.22, 0.30]} />
              <meshBasicMaterial map={mats.intercomActive} />
            </mesh>
          </group>

          {/* BEYOND THE AIRLOCK: Vault 68 Entry Corridor with "BUNKER 68" Plaque (visible Shots #38–#42!) */}
          <group position={[0, 0, -2.6]}>
            <mesh position={[0, 0.002, -0.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorPlum} receiveShadow>
              <planeGeometry args={[4.4, 6.0]} />
            </mesh>
            <mesh position={[0, 1.8, -2.6]} material={mats.wallPlum}>
              <boxGeometry args={[4.4, 3.6, 0.24]} />
            </mesh>
            <mesh position={[-2.0, 1.8, 0]} material={mats.wallPlum}>
              <boxGeometry args={[0.24, 3.6, 6.0]} />
            </mesh>
            <mesh position={[2.0, 1.8, 0]} material={mats.wallPlum}>
              <boxGeometry args={[0.24, 3.6, 6.0]} />
            </mesh>
            {/* "BUNKER 68" wall header plaque right inside the open doorway! */}
            <mesh position={[0, 2.28, -0.35]} material={mats.steelDark}>
              <boxGeometry args={[1.38, 0.32, 0.08]} />
            </mesh>
            <mesh position={[0, 2.28, -0.30]} layers={NOINK}>
              <planeGeometry args={[1.28, 0.26]} />
              <meshBasicMaterial map={mats.signBunker68} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ====================================================================
          ZONE 5B — VAULT 68 INTERIOR SIDE (x = -34, z = -44) · Shots #34, #35, #37
          Distinct cool plum-violet bulkhead palette!
          ==================================================================== */}
      <group position={[-34, 0, -44]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorPlum} receiveShadow>
          <planeGeometry args={[9, 10]} />
        </mesh>
        <mesh position={[0, 1.9, -3.4]} material={mats.wallPlum} receiveShadow>
          <boxGeometry args={[9, 3.8, 0.24]} />
        </mesh>
        <mesh position={[0, 0.56, -3.26]} material={mats.wallPlumLower}>
          <boxGeometry args={[9, 1.12, 0.06]} />
        </mesh>
        <mesh position={[0, 1.14, -3.24]} material={mats.hazardYellow}>
          <boxGeometry args={[9, 0.07, 0.04]} />
        </mesh>
        <mesh position={[-3.8, 1.9, 0]} material={mats.wallPlum} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[3.8, 1.9, 0]} material={mats.wallPlum} receiveShadow>
          <boxGeometry args={[0.24, 3.8, 10]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} material={mats.ceilingDark}>
          <boxGeometry args={[9, 0.22, 10]} />
        </mesh>

        {/* Bright Overhead Ceiling Light Fixtures in Vault 68 so room & characters read crystal-clear (1:08!) */}
        {[-1.2, 1.4].map((lx, i) => (
          <group key={i} position={[lx, 3.46, -1.2]}>
            <mesh material={mats.steelDark}>
              <boxGeometry args={[1.65, 0.08, 0.36]} />
            </mesh>
            <mesh position={[0, -0.045, 0]} layers={NOINK}>
              <planeGeometry args={[1.52, 0.26]} />
              <meshStandardMaterial color="#f5eeff" emissive="#e4d6ff" emissiveIntensity={1.65} />
            </mesh>
          </group>
        ))}
        {/* Vertical steel wall pilasters flanking Vault 68 (cleanly outside the LED board!) */}
        {[-2.8, 2.8].map((px, i) => (
          <mesh key={i} position={[px, 1.9, -3.22]} material={mats.steelDark}>
            <boxGeometry args={[0.18, 3.8, 0.14]} />
          </mesh>
        ))}
        <mesh position={[0, 3.12, -3.14]} rotation={[0, 0, Math.PI / 2]} material={mats.steelMid}>
          <cylinderGeometry args={[0.055, 0.055, 8.2, 12]} />
        </mesh>

        {/* Vault 68 Steel Airlock Door aligned directly under LED Resident Board (matching ORIG #34 oblique!) */}
        <group position={[0.45, 0, -3.24]}>
          <mesh position={[0, 1.18, 0]} material={mats.steelDark}>
            <boxGeometry args={[1.92, 2.38, 0.16]} />
          </mesh>
          <mesh position={[-0.44, 1.16, 0.05]} material={mats.steelMid}>
            <boxGeometry args={[0.84, 2.24, 0.08]} />
          </mesh>
          <mesh position={[0.44, 1.16, 0.05]} material={mats.steelMid}>
            <boxGeometry args={[0.84, 2.24, 0.08]} />
          </mesh>
          {/* Twin armored viewport windows */}
          <mesh position={[-0.42, 1.54, 0.10]}>
            <boxGeometry args={[0.32, 0.44, 0.03]} />
            <meshStandardMaterial color="#1c1826" roughness={0.25} metalness={0.45} />
          </mesh>
          <mesh position={[0.42, 1.54, 0.10]}>
            <boxGeometry args={[0.32, 0.44, 0.03]} />
            <meshStandardMaterial color="#1c1826" roughness={0.25} metalness={0.45} />
          </mesh>
        </group>

        {/* Vault 68 Glowing LED Resident Board: MÄNNER: 99 / FRAUEN: 1 mounted high ABOVE steel door (ORIG #34!) */}
        <group position={[0.45, 2.94, -3.22]}>
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[1.96, 0.96, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.075]} layers={NOINK}>
            <planeGeometry args={[1.82, 0.84]} />
            <meshBasicMaterial map={mats.vault68Board} />
          </mesh>
        </group>

        {/* Vault 68 Wall Intercom + Red SCHLEUSE Button Box beside right door jamb (Shots #35, #37) */}
        <group position={[1.76, 1.24, -3.20]}>
          <mesh material={mats.steelDark}>
            <boxGeometry args={[0.28, 0.38, 0.08]} />
          </mesh>
          <mesh position={[0, 0.02, 0.05]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}>
            <cylinderGeometry args={[0.052, 0.052, 0.03, 14]} />
            <meshStandardMaterial color="#e01e1e" emissive="#ff1414" emissiveIntensity={1.45} />
          </mesh>
        </group>
        {/* Clean plum bulkhead intercom plate left of door for Shot #35 */}
        <group position={[-0.86, 1.32, -3.20]}>
          <mesh material={mats.steelDark}>
            <boxGeometry args={[0.24, 0.32, 0.07]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} layers={NOINK}>
            <planeGeometry args={[0.20, 0.28]} />
            <meshBasicMaterial map={mats.intercomActive} />
          </mesh>
        </group>
      </group>

      {/* ====================================================================
          STAGE 6 — DEDICATED 3D MACRO PROPS STAGE (x = 0, y = 18, z = 0)
          Shots #06 (Phone Week), #08 (Phone Conflict), #14/#26 (Kitchen Board),
          #32 (Intercom Button), #36 (Red Airlock Button)
          ==================================================================== */}
      {macroMode !== "none" && (
        <group position={[0, 18, 0]}>
          {/* Context-appropriate warm/moody blurred architectural backdrop */}
          <mesh position={[0, 0, -2.6]}>
            <planeGeometry args={[10, 14]} />
            <meshStandardMaterial
              color={
                macroMode === "phone_week"
                  ? "#7a643d"
                  : macroMode === "phone_conflict"
                  ? "#665535"
                  : macroMode === "kitchen_board"
                  ? "#123838"
                  : macroMode === "intercom"
                  ? "#232a2f"
                  : "#16202b"
              }
              roughness={0.9}
            />
          </mesh>

          {/* Rich architectural depth hints behind macro smartphones matching ORIG #06 & #08! */}
          {(macroMode === "phone_week" || macroMode === "phone_conflict") && (
            <group position={[0, 0, -2.2]}>
              {/* Wooden canteen table bottom */}
              <mesh position={[0, -1.65, 0.2]} material={mats.woodWarm}>
                <boxGeometry args={[4.8, 1.1, 0.4]} />
              </mesh>
              {/* Warm wall wainscoting band */}
              <mesh position={[0, -0.45, -0.1]} material={mats.wallWoodLower}>
                <boxGeometry args={[6.0, 1.4, 0.1]} />
              </mesh>
              {/* Teal doorway & shelves on sides */}
              <mesh position={[1.45, 0.35, -0.05]} material={mats.tealTrim}>
                <boxGeometry args={[1.6, 2.8, 0.15]} />
              </mesh>
              <mesh position={[-1.45, 0.15, -0.05]} material={mats.steelDark}>
                <boxGeometry args={[1.2, 2.2, 0.15]} />
              </mesh>
              {macroMode === "phone_conflict" && (
                <mesh position={[-1.12, 1.85, 0.1]} layers={NOINK}>
                  <planeGeometry args={[1.15, 0.28]} />
                  <meshBasicMaterial map={mats.signVorrat} />
                </mesh>
              )}
            </group>
          )}

          {/* MACRO A: 3D Smartphone held by black-circle rig paw with subtle organic handheld breathing sway! */}
          {(macroMode === "phone_week" || macroMode === "phone_conflict") && (
            <group
              position={[Math.sin(t * 2.1) * 0.015, 0.44 + Math.cos(t * 2.7) * 0.014, 0]}
              rotation={[0.018 * Math.sin(t * 1.9), -0.022 * Math.cos(t * 1.5), 0.016 * Math.sin(t * 2.3)]}
            >
              {/* Matte Obsidian Phone Chassis */}
              <mesh material={mats.steelDark} castShadow>
                <boxGeometry args={[1.02, 1.72, 0.09]} />
              </mesh>
              {/* Side metallic buttons */}
              <mesh position={[0.525, 0.24, 0]} material={mats.steelMid}>
                <boxGeometry args={[0.025, 0.24, 0.04]} />
              </mesh>
              {/* Glowing Crisp Canvas Screen */}
              <mesh position={[0, 0, 0.05]} layers={NOINK}>
                <planeGeometry args={[0.92, 1.56]} />
                <meshBasicMaterial map={phoneScreenTex} />
              </mesh>
              {/* Crisp 2D Bold-Ink Comic Hand gripping lower-right phone edge (matches ORIG #06/#08!) */}
              <mesh position={[0.64, -0.58, 0.085]} layers={NOINK}>
                <planeGeometry args={[0.88, 0.88]} />
                <meshBasicMaterial map={mats.phoneHand} transparent />
              </mesh>
            </group>
          )}

          {/* MACRO B: Wall-Mounted Kitchen LED Display (Shots #14 & #26 — clean clearance above bottom captions!) */}
          {macroMode === "kitchen_board" && (
            <group position={[0, 0.36, 0]}>
              <mesh material={mats.steelDark} castShadow>
                <boxGeometry args={[1.38, 1.88, 0.14]} />
              </mesh>
              <mesh position={[0, 0, 0.075]} layers={NOINK}>
                <planeGeometry args={[1.28, 1.78]} />
                <meshBasicMaterial map={kitchenBoardTex} />
              </mesh>
            </group>
          )}

          {/* MACRO C: Stainless Steel Intercom Panel — clean physical black-rimmed circular button press (NO hand!) */}
          {macroMode === "intercom" && (
            <group position={[0, 0.34, 0]}>
              <mesh material={mats.steelDark} castShadow>
                <boxGeometry args={[1.36, 1.66, 0.14]} />
              </mesh>
              <mesh position={[0, 0, 0.075]} layers={NOINK}>
                <planeGeometry args={[1.28, 1.58]} />
                <meshBasicMaterial map={macroPressP > 0.45 ? mats.intercomActive : mats.intercomIdle} />
              </mesh>
              {/* Bold dark-ink circular button bezel */}
              <mesh position={[0, -0.22, 0.082]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}>
                <cylinderGeometry args={[0.295, 0.295, 0.03, 28]} />
                <meshBasicMaterial color="#161920" />
              </mesh>
              {/* Physical 3D round backlit call button depressing cleanly when activated */}
              <mesh position={[0, -0.22, 0.115 - pressDepth]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.245, 0.255, 0.075, 28]} />
                <meshStandardMaterial
                  color={macroPressP > 0.45 ? "#eafff2" : "#f2f4f7"}
                  emissive={macroPressP > 0.45 ? "#4ade80" : "#dbeafe"}
                  emissiveIntensity={macroPressP > 0.45 ? 1.25 : 0.45}
                  roughness={0.3}
                />
              </mesh>
            </group>
          )}

          {/* MACRO D: Heavy Dark-Steel Airlock Control Box ("SCHLEUSE" + Red Button + 2D Bold-Ink Hand, Shot #36) */}
          {macroMode === "airlock_btn" && (
            <group position={[0, 0.34, 0]}>
              <mesh material={mats.steelDark} castShadow>
                <boxGeometry args={[1.44, 1.78, 0.18]} />
              </mesh>
              <mesh position={[0, 0, 0.095]} layers={NOINK}>
                <planeGeometry args={[1.36, 1.70]} />
                <meshBasicMaterial map={mats.airlockPlate} />
              </mesh>
              {/* Yellow armed indicator LED top-right */}
              <mesh position={[0.42, 0.34, 0.11]} layers={NOINK}>
                <sphereGeometry args={[0.055, 12, 12]} />
                <meshStandardMaterial color="#ffe066" emissive="#ffbe26" emissiveIntensity={1.55} />
              </mesh>
              {/* Heavy Physical 3D Red Airlock Push-Button (calibrated emissiveIntensity 1.45 under ACES!) */}
              <mesh position={[0, -0.02, 0.14 - pressDepth]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.26, 0.28, 0.12, 24]} />
                <meshStandardMaterial
                  color="#e01e1e"
                  emissive="#ff1414"
                  emissiveIntensity={1.45}
                  roughness={0.35}
                />
              </mesh>
              {/* Crisp 2D Bold-Ink Stylized Pointing Hand slamming the red button */}
              <mesh
                position={[
                  0.46 + (1 - Math.min(1, macroPressP * 1.55)) * 0.56,
                  -0.46 - (1 - Math.min(1, macroPressP * 1.55)) * 0.38,
                  0.26,
                ]}
                layers={NOINK}
              >
                <planeGeometry args={[1.28, 1.28]} />
                <meshBasicMaterial map={mats.pointHand} transparent />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
};
