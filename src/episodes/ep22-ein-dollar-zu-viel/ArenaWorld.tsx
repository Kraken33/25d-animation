import React, { useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { makeStationPlaqueTex } from "./screens";

/**
 * Circular High-Stakes Arena ("DIE MILLIONEN-ARENA") for ep22-ein-dollar-zu-viel.
 *
 * Geometry layout:
 *   - Circular arena centered at (0, 0, 0), outer perimeter wall R = 8.4m, height 8.6m
 *   - 10 numbered podium stations at R_PODIUM = 3.55m; contestants stand behind them at R_CHAR = 4.38m
 *   - Towering North Scoreboard Monolith at (0, 3.65, -7.25), size 4.1m x 6.15m
 *   - Illuminated green AUSGANG door at North-East perimeter, warm fluted wood acoustic slats,
 *     12 steel I-beam columns + glowing vertical LED light pillars, overhead mezzanine truss ring
 *     with dynamic mood halo, floor brass inlays & recessed glowing radial cables.
 *   - Dedicated Macro Terminal Studio stage at (24, 0, 0) for razor-sharp keypad macro shots.
 *
 * GPU Safety (AGENTS.md §3):
 *   - ZERO `castShadow` on `pointLight`s (only 1 directional key light casts shadows)
 *   - Every static procedural Canvas2D texture drawn synchronously inside `useMemo`
 *   - Every non-emissive 3D material receives `applyKlausWorldShader`
 */

export const R_PODIUM = 3.55;
export const R_CHAR = 4.38;

/**
 * Station angles (in degrees from +Z South, positive = East/+X, negative = West/-X).
 * Carefully arranged so every 2-shot, OTS confrontation, and Monolith backdrop works geometrically:
 *   01 (Lukas) & 03 (Clara) & 04 (Laura) sit along the South-West/West arc
 *   02 (Viktor) sits across on the East/South-East arc with direct North Scoreboard sightline behind him!
 *   06 (Tobias) & 07 (Jonas) flank the North vista right next to each other.
 */
export const STATION_ANGLES_DEG: readonly number[] = [
  -20,  // 01: Lukas (DU)
  54,   // 02: Viktor (Der Gierige)
  -56,  // 03: Clara (OP)
  -92,  // 04: Laura (Mustard)
  -128, // 05: Dr. Weber (Olive, glasses)
  -160, // 06: Tobias (Orange parka)
  160,  // 07: Jonas (White coat)
  128,  // 08: Hannah (Navy)
  92,   // 09: Katrin (Plum)
  20,   // 10: Markus (Charcoal)
];

export type StationPose = {
  id: number;
  angleRad: number;
  podiumPos: [number, number, number];
  charPos: [number, number, number];
  /** Yaw facing inward toward arena center (0, 0, 0). */
  inwardYaw: number;
};

export const STATIONS: readonly StationPose[] = STATION_ANGLES_DEG.map((deg, idx) => {
  const rad = (deg * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  return {
    id: idx + 1,
    angleRad: rad,
    podiumPos: [R_PODIUM * sin, 0, R_PODIUM * cos],
    charPos: [R_CHAR * sin, 0, R_CHAR * cos],
    inwardYaw: Math.atan2(-sin, -cos),
  };
});

export type ArenaMoodTheme = "cool" | "gold" | "red" | "emerald";

export type ArenaMats = {
  floorMat: THREE.MeshStandardMaterial;
  wallWoodMat: THREE.MeshStandardMaterial;
  steelDarkMat: THREE.MeshStandardMaterial;
  steelTrimMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  podiumBodyMat: THREE.MeshStandardMaterial;
  exitDoorMat: THREE.MeshStandardMaterial;
  plaqueMats: THREE.MeshStandardMaterial[];
  dispose: () => void;
};

function makeArenaFloorTexture(): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  // Vibrant ep05/ep10 Royal-Blue TV-Show Studio Floor!
  const rad = ctx.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.52);
  rad.addColorStop(0, "#244894");
  rad.addColorStop(0.55, "#193572");
  rad.addColorStop(1, "#112452");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, S, S);

  const cx = S / 2;
  const cy = S / 2;

  // Subtle architectural radial seams in luminous ice-blue
  ctx.strokeStyle = "rgba(155,210,255,0.18)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 55, cy + Math.sin(a) * 55);
    ctx.lineTo(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500);
    ctx.stroke();
  }

  // Iconic ep05/ep10 brushed-gold & glowing ice-cyan concentric studio rings
  const rings: Array<[number, string, number]> = [
    [54, "#f4c94e", 7],
    [140, "rgba(145,220,255,0.42)", 4],
    [224, "#f0c248", 8],
    [320, "rgba(145,220,255,0.45)", 5],
    [418, "#f5ca4c", 9],
    [486, "rgba(160,228,255,0.50)", 6],
  ];
  for (const [r, col, lw] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bright golden station pads around the podium circle
  for (const deg of STATION_ANGLES_DEG) {
    const a = (deg * Math.PI) / 180;
    const px = cx + Math.sin(a) * 248;
    const py = cy + Math.cos(a) * 248;
    ctx.strokeStyle = "rgba(248,204,76,0.68)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, py, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeFlutedWoodWallTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  // Vibrant ep05/ep10 Royal-Blue Studio Stadium Architectural Wall!
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#102559");
  bg.addColorStop(0.5, "#193982");
  bg.addColorStop(1, "#122a63");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural royal-blue acoustic paneling & fluted steel ribs
  const slatW = 28;
  const gap = 8;
  for (let x = 0; x < W; x += slatW + gap) {
    const g = ctx.createLinearGradient(x, 0, x + slatW, 0);
    g.addColorStop(0, "#163273");
    g.addColorStop(0.45, "#234a9e");
    g.addColorStop(0.85, "#19387d");
    g.addColorStop(1, "#102454");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, slatW, H);
  }

  // Lower studio dado & brushed-gold trim moldings (ep05 signature!)
  ctx.fillStyle = "#162d66";
  ctx.fillRect(0, H - 96, W, 96);
  ctx.fillStyle = "#f2c64b";
  ctx.fillRect(0, H - 104, W, 8);
  ctx.fillStyle = "#1c387a";
  ctx.fillRect(0, 0, W, 42);
  ctx.fillStyle = "#f2c64b";
  ctx.fillRect(0, 42, W, 6);

  // Luminous horizontal ice-blue stadium light bands (exact ep05/ep10 backdrop energy!)
  const drawLightBand = (y: number, h: number) => {
    const glow = ctx.createLinearGradient(0, y - 22, 0, y + h + 22);
    glow.addColorStop(0, "rgba(120,215,255,0)");
    glow.addColorStop(0.4, "rgba(140,225,255,0.45)");
    glow.addColorStop(0.5, "rgba(235,250,255,0.95)");
    glow.addColorStop(0.6, "rgba(140,225,255,0.45)");
    glow.addColorStop(1, "rgba(120,215,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, y - 22, W, h + 44);
    ctx.fillStyle = "#e8f8ff";
    ctx.fillRect(0, y, W, h);
  };
  drawLightBand(148, 12);
  drawLightBand(288, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

function makeExitDoorTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1a2333";
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = "#3a4a66";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 488);
  // Push bar
  ctx.fillStyle = "#798aa6";
  ctx.fillRect(36, 260, 184, 22);
  // Green AUSGANG sign at top
  ctx.fillStyle = "#139c4e";
  ctx.fillRect(38, 34, 180, 52);
  ctx.fillStyle = "#e8fff0";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AUSGANG", 128, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function useArenaMaterials(): ArenaMats {
  return useMemo(() => {
    const floorTex = makeArenaFloorTexture();
    const wallTex = makeFlutedWoodWallTexture();
    const exitTex = makeExitDoorTexture();

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      emissiveMap: floorTex,
      emissive: new THREE.Color("#2652a8"),
      emissiveIntensity: 0.34,
      roughness: 0.46,
      metalness: 0.22,
    });
    applyKlausWorldShader(floorMat);

    const wallWoodMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      emissiveMap: wallTex,
      emissive: new THREE.Color("#3b6fd4"),
      emissiveIntensity: 0.62,
      roughness: 0.58,
      metalness: 0.14,
      side: THREE.DoubleSide,
    });
    applyKlausWorldShader(wallWoodMat);

    const steelDarkMat = new THREE.MeshStandardMaterial({
      color: "#1c3670",
      roughness: 0.46,
      metalness: 0.32,
    });
    applyKlausWorldShader(steelDarkMat);

    const steelTrimMat = new THREE.MeshStandardMaterial({
      color: "#2b4d96",
      roughness: 0.40,
      metalness: 0.42,
    });
    applyKlausWorldShader(steelTrimMat);

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#f2c549",
      roughness: 0.26,
      metalness: 0.76,
    });
    applyKlausWorldShader(brassMat);

    const podiumBodyMat = new THREE.MeshStandardMaterial({
      color: "#1b346b",
      roughness: 0.38,
      metalness: 0.34,
    });
    applyKlausWorldShader(podiumBodyMat);

    const exitDoorMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      roughness: 0.65,
      metalness: 0.2,
    });
    applyKlausWorldShader(exitDoorMat);

    const plaqueTexes = Array.from({ length: 10 }, (_, i) => makeStationPlaqueTex(i + 1));
    const plaqueMats = plaqueTexes.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color("#b8d4ff"),
          emissiveIntensity: 0.38,
          roughness: 0.4,
          metalness: 0.1,
        }),
    );

    return {
      floorMat,
      wallWoodMat,
      steelDarkMat,
      steelTrimMat,
      brassMat,
      podiumBodyMat,
      exitDoorMat,
      plaqueMats,
      dispose: () => {
        floorTex.dispose();
        wallTex.dispose();
        exitTex.dispose();
        plaqueTexes.forEach((t) => t.dispose());
        floorMat.dispose();
        wallWoodMat.dispose();
        steelDarkMat.dispose();
        steelTrimMat.dispose();
        brassMat.dispose();
        podiumBodyMat.dispose();
        exitDoorMat.dispose();
        plaqueMats.forEach((m) => m.dispose());
      },
    };
  }, []);
}

/** Deterministic floating atmospheric dust particles (zero Math.random per render!). */
export const ArenaDustMotes: React.FC<{ t: number; tint: string }> = ({ t, tint }) => {
  const { geo, mat } = useMemo(() => {
    const count = 110;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = ((i * 137.508) % 360) * (Math.PI / 180);
      const r = 0.6 + ((i * 29.3) % 6.8);
      const y = 0.5 + ((i * 1.73) % 5.6);
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.3)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const sprite = new THREE.CanvasTexture(c);

    const m = new THREE.PointsMaterial({
      size: 0.08,
      map: sprite,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, []);

  mat.color.set(tint);

  return (
    <points
      geometry={geo}
      material={mat}
      position={[0, Math.sin(t * 0.35) * 0.08, 0]}
      rotation={[0, t * 0.025, 0]}
    />
  );
};

export const CircularArenaSet: React.FC<{
  mats: ArenaMats;
  boardTex: THREE.CanvasTexture;
  podiumTex: THREE.CanvasTexture;
  moodTheme: ArenaMoodTheme;
  accentPulse: number;
  t: number;
}> = ({ mats, boardTex, podiumTex, moodTheme, accentPulse, t }) => {
  const accentHex =
    moodTheme === "red"
      ? "#ff2230"
      : moodTheme === "emerald"
        ? "#1ee374"
        : moodTheme === "gold"
          ? "#ffc936"
          : "#4cb4ff";
  const accentEmissive = moodTheme === "red" ? 1.42 : 1.25;

  // 12 perimeter steel I-beam columns + glowing vertical LED pillars (iconic reference look!)
  const columns = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
        return {
          x: Math.sin(a) * 8.12,
          z: Math.cos(a) * 8.12,
          rotY: Math.atan2(-Math.sin(a), -Math.cos(a)),
        };
      }),
    [],
  );

  // 8 overhead truss spotlight housings
  const spotlights = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return {
          x: Math.sin(a) * 5.8,
          z: Math.cos(a) * 5.8,
          rotY: Math.atan2(-Math.sin(a), -Math.cos(a)),
        };
      }),
    [],
  );

  return (
    <group>
      {/* 1. Circular Slate & Brass Arena Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={mats.floorMat}
        receiveShadow
      >
        <circleGeometry args={[8.6, 64]} />
      </mesh>

      {/* Recessed glowing center ring & outer status ring (raised +0.015m to guarantee zero z-fighting!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[0.78, 0.86, 48]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={accentEmissive * (0.85 + 0.15 * accentPulse)}
          roughness={0.3}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[6.95, 7.05, 64]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={accentEmissive * 0.72}
          roughness={0.3}
        />
      </mesh>

      {/* 2. Fluted Warm-Wood Circular Perimeter Rotunda Wall */}
      <mesh position={[0, 4.3, 0]} material={mats.wallWoodMat} receiveShadow>
        <cylinderGeometry args={[8.4, 8.4, 8.6, 36, 1, true]} />
      </mesh>
      {/* Make inner side of cylinder visible by adding BackSide shell (inverted normals) */}
      <mesh position={[0, 4.3, 0]} scale={[-1, 1, 1]} material={mats.wallWoodMat} receiveShadow>
        <cylinderGeometry args={[8.38, 8.38, 8.6, 36, 1, true]} />
      </mesh>

      {/* Architectural Dark Steel Ceiling Dome/Disk */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.5, 0]} material={mats.steelDarkMat}>
        <circleGeometry args={[8.6, 36]} />
      </mesh>

      {/* 3. 12 Structural Steel Columns + Crisp Vertical LED Light Pillars */}
      {columns.map((col, idx) => (
        <group key={idx} position={[col.x, 0, col.z]} rotation={[0, col.rotY, 0]}>
          {/* Heavy structural I-beam */}
          <mesh position={[0, 4.25, -0.05]} material={mats.steelDarkMat} castShadow receiveShadow>
            <boxGeometry args={[0.42, 8.5, 0.34]} />
          </mesh>
          <mesh position={[0, 4.25, 0.12]} material={mats.steelTrimMat}>
            <boxGeometry args={[0.24, 8.4, 0.06]} />
          </mesh>
          {/* Iconic Vertical Crisp Cool-White LED Pillar Strip (proud +0.18m) */}
          <mesh position={[0, 3.35, 0.19]}>
            <boxGeometry args={[0.075, 4.9, 0.04]} />
            <meshStandardMaterial
              color="#eaf4ff"
              emissive="#cce6ff"
              emissiveIntensity={1.15}
              roughness={0.2}
            />
          </mesh>
          {/* Top & bottom brass brackets */}
          <mesh position={[0, 0.9, 0.18]} material={mats.brassMat}>
            <boxGeometry args={[0.26, 0.12, 0.09]} />
          </mesh>
          <mesh position={[0, 5.82, 0.18]} material={mats.brassMat}>
            <boxGeometry args={[0.26, 0.12, 0.09]} />
          </mesh>
        </group>
      ))}

      {/* 4. Overhead Circular Steel Truss Mezzanine + Glowing Mood Status Halo (raised to y=7.65m cleanly ABOVE Scoreboard!) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7.75, 0]} material={mats.steelDarkMat}>
        <torusGeometry args={[6.35, 0.22, 12, 64]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7.50, 0]}>
        <torusGeometry args={[6.28, 0.075, 10, 64]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={accentEmissive * (0.85 + 0.15 * accentPulse)}
          roughness={0.2}
        />
      </mesh>
      {/* Upper balcony handrail ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 6.95, 0]} material={mats.steelTrimMat}>
        <torusGeometry args={[7.85, 0.06, 8, 48]} />
      </mesh>

      {/* Overhead spotlight cans (high above monolith sightline) */}
      {spotlights.map((sp, i) => (
        <group key={i} position={[sp.x, 7.36, sp.z]} rotation={[0, sp.rotY, 0]}>
          <mesh rotation={[0.45, 0, 0]} material={mats.steelTrimMat}>
            <cylinderGeometry args={[0.14, 0.19, 0.36, 12]} />
          </mesh>
          <mesh position={[0, -0.14, 0.09]} rotation={[0.45, 0, 0]}>
            <circleGeometry args={[0.14, 12]} />
            <meshStandardMaterial
              color="#fff6e0"
              emissive="#ffe2a8"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}

      {/* 5. Illuminated Green AUSGANG Exit Door on North-East Wall */}
      <group position={[3.65, 0, -7.35]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 1.35, 0]} material={mats.steelTrimMat}>
          <boxGeometry args={[1.45, 2.75, 0.22]} />
        </mesh>
        <mesh position={[0, 1.32, 0.12]} material={mats.exitDoorMat}>
          <planeGeometry args={[1.22, 2.55]} />
        </mesh>
        {/* Glowing green exit header strip */}
        <mesh position={[0, 2.58, 0.15]}>
          <boxGeometry args={[0.72, 0.18, 0.04]} />
          <meshStandardMaterial
            color="#26ff88"
            emissive="#18e06d"
            emissiveIntensity={1.35}
          />
        </mesh>
      </group>

      {/* 6. Towering North Central Scoreboard Monolith (z = -6.95, cleanly below y=7.5 truss!) */}
      <group position={[0, 0, -6.95]}>
        {/* Pedestal legs */}
        <mesh position={[-1.45, 0.75, -0.15]} material={mats.steelDarkMat} castShadow>
          <boxGeometry args={[0.38, 1.5, 0.45]} />
        </mesh>
        <mesh position={[1.45, 0.75, -0.15]} material={mats.steelDarkMat} castShadow>
          <boxGeometry args={[0.38, 1.5, 0.45]} />
        </mesh>
        {/* Monolith brushed-gold & royal-blue frame (signature ep05/ep10 TV-show prestige!) */}
        <mesh position={[0, 3.65, -0.18]} material={mats.steelDarkMat} castShadow>
          <boxGeometry args={[4.02, 5.88, 0.34]} />
        </mesh>
        <mesh position={[0, 3.65, -0.02]} material={mats.brassMat}>
          <boxGeometry args={[3.90, 5.76, 0.07]} />
        </mesh>
        {/* Live High-Res Scoreboard OLED Plane (proud +0.04m to prevent z-fighting) */}
        <mesh position={[0, 3.65, 0.04]}>
          <planeGeometry args={[3.64, 5.46]} />
          <meshStandardMaterial
            map={boardTex}
            emissiveMap={boardTex}
            emissive={new THREE.Color("#ffffff")}
            emissiveIntensity={0.96}
            roughness={0.35}
            metalness={0.05}
          />
        </mesh>
      </group>

      {/* 7. 10 Numbered Angled Touchscreen Podium Terminals (screen tilted TOWARD player at -Z, clean front plaque at +Z!) */}
      {STATIONS.map((st, idx) => (
        <group
          key={st.id}
          position={st.podiumPos}
          rotation={[0, st.inwardYaw, 0]}
        >
          {/* Floor base flange + brushed-gold podium collar */}
          <mesh position={[0, 0.04, 0]} material={mats.brassMat} receiveShadow>
            <boxGeometry args={[0.76, 0.08, 0.58]} />
          </mesh>
          {/* Main tapered royal-blue pedestal column (waist height 0.88m so character torso & face stay 100% unobstructed!) */}
          <mesh position={[0, 0.48, 0]} material={mats.podiumBodyMat} castShadow receiveShadow>
            <boxGeometry args={[0.60, 0.88, 0.44]} />
          </mesh>
          <mesh position={[0, 0.90, 0]} material={mats.brassMat}>
            <boxGeometry args={[0.66, 0.05, 0.49]} />
          </mesh>
          {/* Side accent LED bars */}
          <mesh position={[-0.31, 0.48, 0.14]}>
            <boxGeometry args={[0.025, 0.78, 0.04]} />
            <meshStandardMaterial
              color={accentHex}
              emissive={accentHex}
              emissiveIntensity={accentEmissive * 0.8}
            />
          </mesh>
          <mesh position={[0.31, 0.48, 0.14]}>
            <boxGeometry args={[0.025, 0.78, 0.04]} />
            <meshStandardMaterial
              color={accentHex}
              emissive={accentHex}
              emissiveIntensity={accentEmissive * 0.8}
            />
          </mesh>
          {/* Crisp Station Number Plaque ("01".."10") prominently facing arena center / camera */}
          <mesh position={[0, 0.62, 0.24]} material={mats.plaqueMats[idx]}>
            <planeGeometry args={[0.42, 0.26]} />
          </mesh>
          <mesh position={[0, 0.62, -0.24]} rotation={[0, Math.PI, 0]} material={mats.plaqueMats[idx]}>
            <planeGeometry args={[0.42, 0.26]} />
          </mesh>
          {/* Angled Touchscreen Console Head tilted TOWARD player standing behind podium (-0.52 rad around X!) */}
          <group position={[0, 0.96, -0.02]} rotation={[-0.48, 0, 0]}>
            <mesh material={mats.steelDarkMat} castShadow>
              <boxGeometry args={[0.78, 0.08, 0.56]} />
            </mesh>
            <mesh position={[0, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.70, 0.48]} />
              <meshStandardMaterial
                map={podiumTex}
                emissiveMap={podiumTex}
                emissive={new THREE.Color("#ffffff")}
                emissiveIntensity={0.85}
                roughness={0.32}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* Floating painterly dust motes */}
      <ArenaDustMotes t={t} tint={accentHex} />
    </group>
  );
};

/**
 * Dedicated Macro Terminal Studio Stage at X = 24.0 so all 7 tilted keypad macro shots
 * (`s01, s09, s13, s16, s24, s38, s45`) render crisp 1024x768 UI + rig-native black-ink paw
 * over a textured dark steel console desk with architectural fluted slats in background.
 */
export const MacroTerminalStage: React.FC<{
  mats: ArenaMats;
  macroTex: THREE.CanvasTexture;
  moodTheme: ArenaMoodTheme;
}> = ({ mats, macroTex, moodTheme }) => {
  const accentHex =
    moodTheme === "red"
      ? "#ff2230"
      : moodTheme === "emerald"
        ? "#1ee374"
        : moodTheme === "gold"
          ? "#ffc936"
          : "#4cb4ff";

  return (
    <group position={[24, 0, 0]}>
      {/* Dark architectural backdrop wall + vertical LED strips */}
      <mesh position={[0, 2.0, -2.4]} material={mats.wallWoodMat}>
        <planeGeometry args={[7.0, 5.0]} />
      </mesh>
      <mesh position={[-1.4, 2.0, -2.25]}>
        <boxGeometry args={[0.08, 4.2, 0.04]} />
        <meshStandardMaterial color="#d8ecff" emissive="#b8dcff" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[1.4, 2.0, -2.25]}>
        <boxGeometry args={[0.08, 4.2, 0.04]} />
        <meshStandardMaterial color="#d8ecff" emissive="#b8dcff" emissiveIntensity={1.1} />
      </mesh>

      {/* Heavy steel podium deck (kept cleanly below console head so ZERO keypad clipping occurs!) */}
      <mesh position={[0, 0.48, -0.15]} material={mats.podiumBodyMat}>
        <boxGeometry args={[1.55, 0.96, 1.05]} />
      </mesh>
      {/* Angled high-res Macro Console Head raised cleanly proud at y = 1.48 */}
      <group position={[0, 1.48, 0]} rotation={[0.52, 0, 0]}>
        <mesh material={mats.steelDarkMat}>
          <boxGeometry args={[1.48, 0.14, 1.14]} />
        </mesh>
        {/* Glowing console edge trim */}
        <mesh position={[0, 0.02, -0.58]}>
          <boxGeometry args={[1.44, 0.05, 0.03]} />
          <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.35} />
        </mesh>
        {/* Crisp 1024x768 Live Touchscreen Plane (anti-glare matte OLED -> ZERO white specular hotspot!) */}
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.38, 1.04]} />
          <meshStandardMaterial
            map={macroTex}
            emissiveMap={macroTex}
            emissive={new THREE.Color("#ffffff")}
            emissiveIntensity={0.94}
            roughness={0.88}
            metalness={0.0}
          />
        </mesh>
      </group>
    </group>
  );
};
