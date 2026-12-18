import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import type { Ep18ScreenPack } from "./screens";

export type ElevatorMats = {
  corridorFloor: THREE.MeshStandardMaterial;
  corridorWall: THREE.MeshStandardMaterial;
  woodSlat: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  cabinFloor: THREE.MeshStandardMaterial;
  cabinWalnut: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  shaftConcrete: THREE.MeshStandardMaterial;
  hallConcrete: THREE.MeshStandardMaterial;
  safetyMatBlue: THREE.MeshStandardMaterial;
  labWall: THREE.MeshStandardMaterial;
  warehouseWall: THREE.MeshStandardMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  pipeRed: THREE.MeshStandardMaterial;
  slateNavy: THREE.MeshStandardMaterial;
  tintedGlass: THREE.MeshStandardMaterial;
  ceilingLampOn: THREE.MeshStandardMaterial;
  ceilingLampRed: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  dispose: () => void;
};

/** Synchronous procedural floor tile texture (drawn inside useMemo so never black in stills!) */
function makeTileTex(base: string, grout: string, grid = 4): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = grout;
  ctx.lineWidth = 6;
  const step = 512 / grid;
  for (let i = 0; i <= grid; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(512, i * step);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural industrial warehouse wall texture (ribbed panels, navy dado, hazard stripe — never flat gray!). */
function makeWarehouseWallTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  // Upper cool industrial concrete-steel wall
  ctx.fillStyle = "#6c7a8c";
  ctx.fillRect(0, 0, 1024, 1024);
  // Subtle vertical steel wall panel seams & rivets
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = x % 256 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(x, 0, 128, 1024);
    ctx.fillStyle = "rgba(24, 32, 46, 0.35)";
    ctx.fillRect(x, 0, 4, 1024);
  }
  // Horizontal concrete slab joints
  ctx.fillStyle = "rgba(22, 30, 44, 0.28)";
  for (let y = 160; y < 740; y += 190) ctx.fillRect(0, y, 1024, 5);
  // Lower dark slate-navy industrial wainscot (bottom 26%)
  ctx.fillStyle = "#2b3648";
  ctx.fillRect(0, 760, 1024, 264);
  // Bold yellow-and-black diagonal hazard safety stripe at wainscot top!
  ctx.fillStyle = "#e0a932";
  ctx.fillRect(0, 722, 1024, 40);
  ctx.fillStyle = "#1a202c";
  for (let x = -60; x < 1084; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 762);
    ctx.lineTo(x + 28, 762);
    ctx.lineTo(x + 52, 722);
    ctx.lineTo(x + 24, 722);
    ctx.closePath();
    ctx.fill();
  }
  // Crisp stenciled industrial sector mark
  ctx.fillStyle = "rgba(225, 238, 250, 0.34)";
  ctx.font = "900 84px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HALLE 07  ·  ETAGE 00", 512, 430);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural server/telemetry rack face texture with crisp glowing LEDs & waveforms! */
function makeServerRackTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#141b26";
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = "#364459";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 504);
  for (let row = 0; row < 10; row++) {
    const y = 18 + row * 47;
    ctx.fillStyle = "#1f2a3a";
    ctx.fillRect(16, y, 224, 38);
    // Vent slots
    ctx.fillStyle = "#0c1118";
    for (let vx = 24; vx < 140; vx += 14) ctx.fillRect(vx, y + 10, 8, 18);
    // Crisp glowing status LEDs (cyan, emerald, amber, red)
    const cols = ["#3ef5a3", "#4cc9f0", "#f7b538", "#ff3b45"];
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = cols[(row + k) % 4];
      ctx.fillRect(158 + k * 18, y + 13, 10, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function useElevatorMaterials(): ElevatorMats {
  return useMemo(() => {
    const corrTile = makeTileTex("#3d424e", "#252933", 4);
    const cabTile = makeTileTex("#2c303a", "#181b22", 6);
    const hallTile = makeTileTex("#525c6b", "#3a4350", 4);
    const whWallTex = makeWarehouseWallTex();
    const rackTex = makeServerRackTex();

    const mkWorld = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      applyKlausWorldShader(m);
      return m;
    };

    const corridorFloor = mkWorld({ map: corrTile, roughness: 0.72, metalness: 0.08 });
    const corridorWall = mkWorld({ color: "#4e4742", roughness: 0.85, metalness: 0.04 });
    const woodSlat = mkWorld({ color: "#6e4b32", roughness: 0.78, metalness: 0.05 });
    const brushedSteel = mkWorld({ color: "#8c96a6", roughness: 0.42, metalness: 0.55 });
    const darkSteel = mkWorld({ color: "#3b4354", roughness: 0.52, metalness: 0.42 });
    const cabinFloor = mkWorld({ map: cabTile, roughness: 0.78, metalness: 0.12 });
    const cabinWalnut = mkWorld({ color: "#5d4332", roughness: 0.76, metalness: 0.06 });
    const brass = mkWorld({ color: "#d4a64a", roughness: 0.35, metalness: 0.65 });
    const shaftConcrete = mkWorld({ color: "#262b35", roughness: 0.92, metalness: 0.04 });
    const hallConcrete = mkWorld({ map: hallTile, roughness: 0.84, metalness: 0.06 });
    const safetyMatBlue = mkWorld({ color: "#2265c8", roughness: 0.82, metalness: 0.02 });
    const labWall = mkWorld({ color: "#c2cfde", roughness: 0.78, metalness: 0.05 });
    const warehouseWall = mkWorld({ map: whWallTex, roughness: 0.80, metalness: 0.12 });
    const hazardYellow = mkWorld({ color: "#e0a52c", roughness: 0.55, metalness: 0.22 });
    const pipeRed = mkWorld({ color: "#b83032", roughness: 0.48, metalness: 0.35 });
    const slateNavy = mkWorld({ map: rackTex, roughness: 0.48, metalness: 0.35 });

    const tintedGlass = new THREE.MeshStandardMaterial({
      color: "#1b4e73",
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const ceilingLampOn = new THREE.MeshStandardMaterial({
      color: "#fff5df",
      emissive: "#ffe4b0",
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const ceilingLampRed = new THREE.MeshStandardMaterial({
      color: "#ff5555",
      emissive: "#ff1414",
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const beaconRed = new THREE.MeshStandardMaterial({
      color: "#ff2a2a",
      emissive: "#ff1414",
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });

    return {
      corridorFloor,
      corridorWall,
      woodSlat,
      brushedSteel,
      darkSteel,
      cabinFloor,
      cabinWalnut,
      brass,
      shaftConcrete,
      hallConcrete,
      safetyMatBlue,
      labWall,
      warehouseWall,
      hazardYellow,
      pipeRed,
      slateNavy,
      tintedGlass,
      ceilingLampOn,
      ceilingLampRed,
      beaconRed,
      dispose: () => {
        corrTile.dispose();
        cabTile.dispose();
        hallTile.dispose();
        whWallTex.dispose();
        rackTex.dispose();
        [
          corridorFloor, corridorWall, woodSlat, brushedSteel, darkSteel,
          cabinFloor, cabinWalnut, brass, shaftConcrete, hallConcrete,
          safetyMatBlue, labWall, warehouseWall, hazardYellow, pipeRed, slateNavy,
          tintedGlass, ceilingLampOn, ceilingLampRed, beaconRed,
        ].forEach((m) => m.dispose());
      },
    };
  }, []);
}

/** Synchronous procedural brushed-steel elevator door panel with hazard bottom stripe & bold half-number ("0" / "7"). */
function makeElevatorDoorTex(digit: string, side: "left" | "right"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  // Rich brushed dark-steel / bronze-tinted industrial elevator door surface
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  grad.addColorStop(0, "#4c5464");
  grad.addColorStop(0.5, "#636d7e");
  grad.addColorStop(1, "#3d4452");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);
  // Subtle horizontal brushed-metal lines
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 1024; y += 8) ctx.fillRect(0, y, 512, 2);
  // Recessed panel seam
  ctx.strokeStyle = "rgba(14,18,28,0.65)";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 92, 464, 836);
  // Rivets along outer edge
  ctx.fillStyle = "#202634";
  for (let y = 140; y <= 880; y += 148) {
    ctx.beginPath();
    ctx.arc(46, y, 7, 0, Math.PI * 2);
    ctx.arc(466, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Top & bottom bold yellow-and-black industrial hazard stripes (exact Oh-ChyvMdpI punch!)
  for (const sy of [12, 944]) {
    ctx.fillStyle = "#e0a52c";
    ctx.fillRect(0, sy, 512, 66);
    ctx.fillStyle = "#161922";
    for (let x = -80; x < 600; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, sy + 66);
      ctx.lineTo(x + 28, sy + 66);
      ctx.lineTo(x + 56, sy);
      ctx.lineTo(x + 28, sy);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Giant stenciled "0" / "7" joining cleanly across the twin doors when closed!
  ctx.fillStyle = "rgba(240, 200, 102, 0.82)";
  ctx.font = "900 340px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(digit, side === "left" ? 330 : 182, 520);
  // Crisp dark vertical center meeting bumper
  ctx.fillStyle = "#12151e";
  ctx.fillRect(side === "left" ? 496 : 0, 0, 16, 1024);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 40th-Floor Office Tower Elevator Vestibule & Corridor (Act 1 Hook: s01–s02).
 * Iconic viral closing-door framing (inspired by Oh-ChyvMdpI):
 * Camera sits INSIDE AUFZUG 07 (z > 0) looking straight OUT along -Z through the wide-open
 * sliding brushed-steel "07" doors into the warm amber 40th-floor office corridor as Lukas
 * sprints straight toward the camera and squeezes in a split second before the doors SLAM shut!
 */
export const Corridor40Set: React.FC<{
  visible: boolean;
  mats: ElevatorMats;
  screens: Ep18ScreenPack;
  doorOpen: number; // 0 = slammed shut, 1 = wide open
  beaconPulse?: number;
}> = ({ visible, mats, screens, doorOpen, beaconPulse = 0.5 }) => {
  const doorMats = useMemo(() => {
    const texL = makeElevatorDoorTex("0", "left");
    const texR = makeElevatorDoorTex("7", "right");
    const matL = new THREE.MeshStandardMaterial({ map: texL, roughness: 0.44, metalness: 0.45 });
    const matR = new THREE.MeshStandardMaterial({ map: texR, roughness: 0.44, metalness: 0.45 });
    applyKlausWorldShader(matL);
    applyKlausWorldShader(matR);
    return { texL, texR, matL, matR };
  }, []);

  useEffect(() => {
    return () => {
      doorMats.texL.dispose();
      doorMats.texR.dispose();
      doorMats.matL.dispose();
      doorMats.matR.dispose();
    };
  }, [doorMats]);

  if (!visible) return null;
  // Opening width = 2.08m (x in [-1.04, +1.04]); each door = 1.05m wide
  const slide = doorOpen * 1.04;
  const beaconScale = 1.0 + beaconPulse * 0.14;

  return (
    <group>
      {/* === 1. INTERIOR ELEVATOR VESTIBULE (Camera side: z = 0.0 to +4.6, ZERO Z-fighting!) === */}
      <mesh position={[0, 0, 2.30]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[4.2, 4.6]} />
      </mesh>
      <mesh position={[0, 3.60, 2.30]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[4.2, 4.6]} />
      </mesh>
      {/* Left & Right framing cabin side walls (x = ±2.02) with brass trim & handrails */}
      <mesh position={[-2.02, 1.80, 2.30]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.60, 4.6]} />
      </mesh>
      <mesh position={[2.02, 1.80, 2.30]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.60, 4.6]} />
      </mesh>
      {[0.75, 2.05, 3.35].map((mz, i) => (
        <React.Fragment key={`vm-${i}`}>
          <mesh position={[-1.93, 1.80, mz]} material={mats.darkSteel}>
            <boxGeometry args={[0.05, 3.55, 0.09]} />
          </mesh>
          <mesh position={[1.93, 1.80, mz]} material={mats.darkSteel}>
            <boxGeometry args={[0.05, 3.55, 0.09]} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[-1.85, 0.98, 2.30]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.3, 12]} />
      </mesh>
      <mesh position={[1.85, 0.98, 2.30]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.3, 12]} />
      </mesh>
      {/* Interior floor-call console box on right side wall */}
      <mesh position={[1.91, 1.32, 0.62]} material={mats.darkSteel}>
        <boxGeometry args={[0.06, 0.56, 0.28]} />
      </mesh>
      <mesh position={[1.87, 1.44, 0.62]} material={mats.beaconRed}>
        <boxGeometry args={[0.02, 0.08, 0.14]} />
      </mesh>

      {/* === 2. ELEVATOR DOORWAY BULKHEAD AT z = 0.0 (Opening: width 2.08m, height 2.38m) === */}
      <mesh position={[-1.56, 1.80, 0.0]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[1.04, 3.60, 0.22]} />
      </mesh>
      <mesh position={[1.56, 1.80, 0.0]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[1.04, 3.60, 0.22]} />
      </mesh>
      <mesh position={[0, 3.00, 0.0]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[2.16, 1.24, 0.22]} />
      </mesh>
      {/* Bold brushed-brass elevator doorframe */}
      <mesh position={[-1.06, 1.19, 0.12]} material={mats.brass}>
        <boxGeometry args={[0.08, 2.40, 0.08]} />
      </mesh>
      <mesh position={[1.06, 1.19, 0.12]} material={mats.brass}>
        <boxGeometry args={[0.08, 2.40, 0.08]} />
      </mesh>
      <mesh position={[0, 2.41, 0.12]} material={mats.brass}>
        <boxGeometry args={[2.20, 0.09, 0.08]} />
      </mesh>
      {/* Overhead sconce housing right above sign */}
      <mesh position={[0, 3.36, 0.22]} material={mats.darkSteel}>
        <cylinderGeometry args={[0.14, 0.16, 0.16, 14]} />
      </mesh>
      <mesh position={[0, 3.27, 0.22]} material={mats.ceilingLampOn}>
        <sphereGeometry args={[0.10, 12, 10]} />
      </mesh>
      {/* Illuminated header sign: ETAGE 40 · AUFZUG 07 + flanking glowing crimson door-closing beacons! */}
      <mesh position={[0, 2.94, 0.15]}>
        <planeGeometry args={[1.92, 0.44]} />
        <meshBasicMaterial map={screens.corridorSign.tex} />
      </mesh>
      <mesh position={[-1.12, 2.94, 0.17]} scale={[beaconScale, beaconScale, beaconScale]} material={mats.beaconRed}>
        <sphereGeometry args={[0.085, 14, 12]} />
      </mesh>
      <mesh position={[1.12, 2.94, 0.17]} scale={[beaconScale, beaconScale, beaconScale]} material={mats.beaconRed}>
        <sphereGeometry args={[0.085, 14, 12]} />
      </mesh>
      {/* Crisp floor strip "40" right above doorway */}
      <mesh position={[0, 2.58, 0.15]}>
        <planeGeometry args={[0.52, 0.23]} />
        <meshBasicMaterial map={screens.floorStrip.tex} />
      </mesh>

      {/* === 3. TWIN SLIDING BRUSHED-STEEL "07" ELEVATOR DOORS (z = -0.02) === */}
      <mesh position={[-0.525 - slide, 1.19, -0.02]} castShadow receiveShadow material={doorMats.matL}>
        <boxGeometry args={[1.05, 2.38, 0.07]} />
      </mesh>
      <mesh position={[0.525 + slide, 1.19, -0.02]} castShadow receiveShadow material={doorMats.matR}>
        <boxGeometry args={[1.05, 2.38, 0.07]} />
      </mesh>

      {/* === 4. GLOWING 40TH-FLOOR OFFICE CORRIDOR BEYOND DOORS (z = 0.0 back to -11.5) === */}
      <mesh position={[0, 0, -5.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.corridorFloor}>
        <planeGeometry args={[5.2, 11.5]} />
      </mesh>
      <mesh position={[0, 3.60, -5.75]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[5.2, 11.5]} />
      </mesh>
      {/* Warm receding ceiling light strips */}
      {[-1.5, -3.8, -6.2, -8.6].map((lz, i) => (
        <mesh key={`cl-${i}`} position={[0, 3.55, lz]} material={mats.ceilingLampOn}>
          <boxGeometry args={[1.85, 0.05, 0.24]} />
        </mesh>
      ))}
      {/* Corridor side walls with warm walnut architectural columns & office benches/planters */}
      <mesh position={[-2.55, 1.80, -5.75]} receiveShadow material={mats.corridorWall}>
        <boxGeometry args={[0.14, 3.60, 11.5]} />
      </mesh>
      <mesh position={[2.55, 1.80, -5.75]} receiveShadow material={mats.corridorWall}>
        <boxGeometry args={[0.14, 3.60, 11.5]} />
      </mesh>
      {[-1.2, -2.8, -4.4, -6.0, -7.6, -9.2].map((wz, i) => (
        <React.Fragment key={`sl-${i}`}>
          <mesh position={[-2.44, 1.80, wz]} castShadow material={mats.woodSlat}>
            <boxGeometry args={[0.09, 3.5, 0.24]} />
          </mesh>
          <mesh position={[2.44, 1.80, wz]} castShadow material={mats.woodSlat}>
            <boxGeometry args={[0.09, 3.5, 0.24]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Grounded lobby console benches & steel stanchions along corridor edges for depth cues */}
      <mesh position={[-1.95, 0.34, -3.6]} castShadow receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[0.68, 0.68, 1.85]} />
      </mesh>
      <mesh position={[1.95, 0.34, -6.4]} castShadow receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[0.68, 0.68, 1.85]} />
      </mesh>
      {/* Back lobby sunset-amber glass atrium wall at z = -11.4 -> dramatic golden backlight halo! */}
      <mesh position={[0, 1.80, -11.45]} material={mats.ceilingLampOn}>
        <planeGeometry args={[5.1, 3.5]} />
      </mesh>
      {/* Horizontal architectural window mullions across glowing back wall */}
      {[0.7, 1.65, 2.6].map((my, i) => (
        <mesh key={`wm-${i}`} position={[0, my, -11.35]} material={mats.darkSteel}>
          <boxGeometry args={[5.1, 0.08, 0.08]} />
        </mesh>
      ))}
      {[-1.3, 0, 1.3].map((mx, i) => (
        <mesh key={`wv-${i}`} position={[mx, 1.8, -11.35]} material={mats.darkSteel}>
          <boxGeometry args={[0.08, 3.6, 0.08]} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Main Elevator 07 Cabin Interior (Acts 1–4).
 * Generous 4.6m × 4.4m × 3.7m stage so 10 stylized 2D Bézier passengers stand cleanly
 * in depth layers without clipping, beneath the massive diegetic LED screen & brass plaque.
 */
export const ElevatorCabinSet: React.FC<{
  visible: boolean;
  mats: ElevatorMats;
  screens: Ep18ScreenPack;
  alarmOn: boolean;
  lightFlicker: number; // 0..1 brightness
  beaconAngle: number;
  hatchOpen?: number; // 0..1 floor hatch
  hideHatchLid?: boolean;
}> = ({ visible, mats, screens, alarmOn, lightFlicker, beaconAngle, hatchOpen = 0, hideHatchLid = false }) => {
  if (!visible) return null;
  const lampMat = alarmOn ? mats.ceilingLampRed : mats.ceilingLampOn;

  return (
    <group>
      {/* Cabin Floor with REAL 0.84×0.84m cutout around center hatch (x∈[-0.42,0.42], z∈[0.23,1.07]) — ZERO Z-fighting! */}
      {/* Back floor strip: z from -2.30 to +0.23 (len 2.53, center z = -1.035) */}
      <mesh position={[0, 0, -1.035]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[4.8, 2.53]} />
      </mesh>
      {/* Front floor strip: z from +1.07 to +2.30 (len 1.23, center z = 1.685) */}
      <mesh position={[0, 0, 1.685]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[4.8, 1.23]} />
      </mesh>
      {/* Left hatch flank: x from -2.40 to -0.42 (w 1.98, cx -1.41), z from 0.23 to 1.07 (len 0.84, cz 0.65) */}
      <mesh position={[-1.41, 0, 0.65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[1.98, 0.84]} />
      </mesh>
      {/* Right hatch flank: x from +0.42 to +2.40 (w 1.98, cx +1.41), z from 0.23 to 1.07 */}
      <mesh position={[1.41, 0, 0.65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[1.98, 0.84]} />
      </mesh>

      {/* Recessed Dark Elevator Shaft Pit directly beneath the open hatch (y: 0 down to -8.5m!) */}
      <group position={[0, 0, 0.65]}>
        <mesh position={[0, -4.25, -0.46]} material={mats.shaftConcrete}>
          <boxGeometry args={[1.15, 8.5, 0.08]} />
        </mesh>
        <mesh position={[0, -4.25, 0.46]} material={mats.shaftConcrete}>
          <boxGeometry args={[1.15, 8.5, 0.08]} />
        </mesh>
        <mesh position={[-0.46, -4.25, 0]} material={mats.shaftConcrete}>
          <boxGeometry args={[0.08, 8.5, 0.96]} />
        </mesh>
        <mesh position={[0.46, -4.25, 0]} material={mats.shaftConcrete}>
          <boxGeometry args={[0.08, 8.5, 0.96]} />
        </mesh>
        {/* Vertical brushed-steel guide rails receding deep down the shaft */}
        <mesh position={[-0.36, -4.25, -0.36]} material={mats.brushedSteel}>
          <boxGeometry args={[0.06, 8.5, 0.06]} />
        </mesh>
        <mesh position={[0.36, -4.25, -0.36]} material={mats.brushedSteel}>
          <boxGeometry args={[0.06, 8.5, 0.06]} />
        </mesh>
        <mesh position={[-0.36, -4.25, 0.36]} material={mats.brushedSteel}>
          <boxGeometry args={[0.06, 8.5, 0.06]} />
        </mesh>
        <mesh position={[0.36, -4.25, 0.36]} material={mats.brushedSteel}>
          <boxGeometry args={[0.06, 8.5, 0.06]} />
        </mesh>
        {/* Pitch-dark bottom cap at y = -8.5 */}
        <mesh position={[0, -8.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.2, 1.2]} />
          <meshBasicMaterial color="#040407" />
        </mesh>

        {/* Hatch Frame Trim (4 clean bevel bars around opening, y = 0.015) */}
        <mesh position={[0, 0.015, -0.44]} material={mats.brass}>
          <boxGeometry args={[0.92, 0.028, 0.05]} />
        </mesh>
        <mesh position={[0, 0.015, 0.44]} material={mats.brass}>
          <boxGeometry args={[0.92, 0.028, 0.05]} />
        </mesh>
        <mesh position={[-0.44, 0.015, 0]} material={mats.brass}>
          <boxGeometry args={[0.05, 0.028, 0.84]} />
        </mesh>
        <mesh position={[0.44, 0.015, 0]} material={mats.brass}>
          <boxGeometry args={[0.05, 0.028, 0.84]} />
        </mesh>

        {/* Hinged Steel Hatch Lid (swings UP & back toward -Z when open; hidden in upward POV s33!) */}
        {!hideHatchLid && (
          <group position={[0, 0.02, -0.42]} rotation={[-hatchOpen * 1.48, 0, 0]}>
            <mesh position={[0, 0.008, 0.42]} castShadow receiveShadow material={mats.brushedSteel}>
              <boxGeometry args={[0.82, 0.032, 0.82]} />
            </mesh>
            {/* Recessed handle bar on lid */}
            <mesh position={[0, 0.032, 0.72]} material={mats.darkSteel}>
              <boxGeometry args={[0.26, 0.022, 0.05]} />
            </mesh>
          </group>
        )}
      </group>

      {/* Back Wall (z = -2.25) — holds Giant LED Display + Brass Plaque AUFZUG 07 · MAX 600 KG */}
      <mesh position={[0, 1.88, -2.25]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[4.8, 3.76, 0.16]} />
      </mesh>
      {/* Warm walnut side panels flanking the steel center column on back wall */}
      <mesh position={[-1.65, 1.72, -2.14]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[1.25, 3.25, 0.05]} />
      </mesh>
      <mesh position={[1.65, 1.72, -2.14]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[1.25, 3.25, 0.05]} />
      </mesh>
      {/* Brushed brass trim strips on back wall */}
      <mesh position={[-0.98, 1.72, -2.12]} material={mats.brass}>
        <boxGeometry args={[0.05, 3.28, 0.06]} />
      </mesh>
      <mesh position={[0.98, 1.72, -2.12]} material={mats.brass}>
        <boxGeometry args={[0.05, 3.28, 0.06]} />
      </mesh>

      {/* Giant Overhead Diegetic LED Display (proud at z = -2.11, y = 2.66) */}
      <mesh position={[0, 2.66, -2.14]} material={mats.darkSteel}>
        <boxGeometry args={[1.92, 1.18, 0.06]} />
      </mesh>
      <mesh position={[0, 2.66, -2.10]}>
        <planeGeometry args={[1.82, 1.08]} />
        <meshBasicMaterial map={screens.mainLed.tex} />
      </mesh>

      {/* Signature Brushed-Brass Plaque: AUFZUG 07 · MAX. 600 KG (proud at z = -2.10, y = 1.78) */}
      <mesh position={[0, 1.78, -2.10]}>
        <planeGeometry args={[1.18, 0.44]} />
        <meshBasicMaterial map={screens.brassPlaque.tex} />
      </mesh>

      {/* Left & Right Cabin Walls (x = ±2.35) with brass handrails */}
      <mesh position={[-2.35, 1.88, 0]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.76, 4.6]} />
      </mesh>
      <mesh position={[2.35, 1.88, 0]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.76, 4.6]} />
      </mesh>
      {/* Vertical steel mullions on side walls for 3D perspective depth cues */}
      {[-1.2, 0.0, 1.2].map((mz, i) => (
        <React.Fragment key={i}>
          <mesh position={[-2.26, 1.88, mz]} material={mats.darkSteel}>
            <boxGeometry args={[0.05, 3.7, 0.09]} />
          </mesh>
          <mesh position={[2.26, 1.88, mz]} material={mats.darkSteel}>
            <boxGeometry args={[0.05, 3.7, 0.09]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Brass handrails (y = 0.98) */}
      <mesh position={[-2.18, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 3.9, 12]} />
      </mesh>
      <mesh position={[2.18, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 3.9, 12]} />
      </mesh>
      <mesh position={[0, 0.98, -2.06]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.1, 12]} />
      </mesh>

      {/* Right-Wall Emergency Intercom Panel (NOTRUF / VERBINDUNG BLOCKIERT) */}
      <mesh position={[2.24, 1.38, -0.55]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.52, 0.52]} />
        <meshBasicMaterial map={screens.intercom.tex} />
      </mesh>

      {/* Front Wall with Closed Twin Brushed-Steel Doors (z = +2.25) */}
      <mesh position={[-1.65, 1.88, 2.25]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[1.5, 3.76, 0.14]} />
      </mesh>
      <mesh position={[1.65, 1.88, 2.25]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[1.5, 3.76, 0.14]} />
      </mesh>
      <mesh position={[0, 3.16, 2.25]} receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[1.8, 1.2, 0.14]} />
      </mesh>
      <mesh position={[-0.44, 1.28, 2.22]} material={mats.brushedSteel}>
        <boxGeometry args={[0.86, 2.56, 0.06]} />
      </mesh>
      <mesh position={[0.44, 1.28, 2.22]} material={mats.brushedSteel}>
        <boxGeometry args={[0.86, 2.56, 0.06]} />
      </mesh>
      {/* Front Floor Strip Indicator above doors */}
      <mesh position={[0, 2.86, 2.15]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.84, 0.40]} />
        <meshBasicMaterial map={screens.floorStrip.tex} />
      </mesh>

      {/* Ceiling Grid + Recessed Fluorescent Panels + Rotating Red Emergency Beacon */}
      <mesh position={[0, 3.72, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[4.8, 4.6]} />
      </mesh>
      {lightFlicker > 0.18 && (
        <>
          <mesh position={[-1.1, 3.68, -0.2]} material={lampMat}>
            <boxGeometry args={[0.68, 0.05, 2.6]} />
          </mesh>
          <mesh position={[1.1, 3.68, -0.2]} material={lampMat}>
            <boxGeometry args={[0.68, 0.05, 2.6]} />
          </mesh>
        </>
      )}

      {/* Ceiling Crimson Alarm Beacon (center ceiling, y = 3.58) */}
      <group position={[0, 3.62, -0.45]}>
        <mesh material={mats.darkSteel}>
          <cylinderGeometry args={[0.18, 0.22, 0.10, 16]} />
        </mesh>
        <mesh position={[0, -0.11, 0]} material={alarmOn ? mats.beaconRed : mats.darkSteel}>
          <cylinderGeometry args={[0.11, 0.13, 0.16, 16]} />
        </mesh>
        {alarmOn && (
          <group rotation={[0, beaconAngle, 0]}>
            <mesh position={[0.65, -0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.38, 1.35, 16, 1, true]} />
              <meshBasicMaterial
                color="#ff2020"
                transparent
                opacity={0.18}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            <mesh position={[-0.65, -0.12, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.38, 1.35, 16, 1, true]} />
              <meshBasicMaterial
                color="#ff2020"
                transparent
                opacity={0.18}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

/** 3D Dark Crossbody / Messenger Bag tossed by Lukas down the open hatch (Act 2: s12–s13). */
export const MessengerBag3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <boxGeometry args={[0.36, 0.42, 0.16]} />
      <meshStandardMaterial color="#1f2533" roughness={0.82} />
    </mesh>
    {/* Flap pocket + brass buckle */}
    <mesh position={[0, 0.06, 0.088]}>
      <boxGeometry args={[0.34, 0.22, 0.03]} />
      <meshStandardMaterial color="#2a3244" roughness={0.78} />
    </mesh>
    <mesh position={[0, -0.04, 0.108]}>
      <boxGeometry args={[0.07, 0.05, 0.02]} />
      <meshStandardMaterial color="#d8a84a" roughness={0.35} metalness={0.65} />
    </mesh>
    {/* Trailing crossbody strap */}
    <mesh position={[0.14, 0.25, 0]} rotation={[0, 0, -0.35]}>
      <boxGeometry args={[0.045, 0.28, 0.02]} />
      <meshStandardMaterial color="#151822" roughness={0.88} />
    </mesh>
  </group>
);

/** 3D Folded Coat + Leather Briefcase tossed by Brandt & Hannah (Act 2: s14). */
export const Briefcase3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  color?: string;
}> = ({ position, rotation, color = "#4a2c1d" }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <boxGeometry args={[0.46, 0.32, 0.12]} />
      <meshStandardMaterial color={color} roughness={0.62} />
    </mesh>
    {/* Top handle */}
    <mesh position={[0, 0.19, 0]}>
      <boxGeometry args={[0.14, 0.04, 0.04]} />
      <meshStandardMaterial color="#1f1816" roughness={0.7} />
    </mesh>
    {/* Dual brass clasps */}
    <mesh position={[-0.12, 0.14, 0.065]}>
      <boxGeometry args={[0.04, 0.04, 0.02]} />
      <meshStandardMaterial color="#d9aa4c" roughness={0.32} metalness={0.7} />
    </mesh>
    <mesh position={[0.12, 0.14, 0.065]}>
      <boxGeometry args={[0.04, 0.04, 0.02]} />
      <meshStandardMaterial color="#d9aa4c" roughness={0.32} metalness={0.7} />
    </mesh>
  </group>
);

/** 3D Heavy Crimson-and-Steel Mechanic's Toolbox heaved by Markus (Act 2: s15). */
export const HeavyToolbox3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => (
  <group position={position} rotation={rotation}>
    {/* Main heavy crimson metal body */}
    <mesh castShadow>
      <boxGeometry args={[0.56, 0.30, 0.28]} />
      <meshStandardMaterial color="#b82428" roughness={0.44} metalness={0.45} />
    </mesh>
    {/* Steel top lid ridge */}
    <mesh position={[0, 0.16, 0]}>
      <boxGeometry args={[0.58, 0.05, 0.30]} />
      <meshStandardMaterial color="#8f9aa8" roughness={0.38} metalness={0.62} />
    </mesh>
    {/* Chunky steel carry handle */}
    <mesh position={[0, 0.24, 0]}>
      <boxGeometry args={[0.24, 0.04, 0.04]} />
      <meshStandardMaterial color="#2a303c" roughness={0.5} metalness={0.5} />
    </mesh>
    {/* Twin silver latches */}
    <mesh position={[-0.17, 0.12, 0.148]}>
      <boxGeometry args={[0.05, 0.08, 0.025]} />
      <meshStandardMaterial color="#d8e0ec" roughness={0.28} metalness={0.78} />
    </mesh>
    <mesh position={[0.17, 0.12, 0.148]}>
      <boxGeometry args={[0.05, 0.08, 0.025]} />
      <meshStandardMaterial color="#d8e0ec" roughness={0.28} metalness={0.78} />
    </mesh>
  </group>
);

/**
 * Deep Vertical Elevator Shaft Beneath AUFZUG 07 (Act 4: s32, s36, s37, s38).
 * Features concrete shaft walls, vertical brushed-steel guide rails, riveted steel I-beam
 * at y = -2.20m where Lukas balances, overhead cabin underside with slamming steel hatch,
 * and crimson shaft warning beacons so dark shots stay velvety & readable (zero pitch voids!).
 */
export const ShaftSet: React.FC<{
  visible: boolean;
  mats: ElevatorMats;
  hatchOpen: number; // 1 = open glowing red from cabin above, 0 = slammed shut
  beaconAngle: number;
}> = ({ visible, mats, hatchOpen, beaconAngle }) => {
  if (!visible) return null;
  return (
    <group>
      {/* Shaft perimeter walls (4.4m × 4.4m vertical chute spanning y = +1.5 down to y = -14m) */}
      <mesh position={[0, -6.2, -2.25]} receiveShadow material={mats.shaftConcrete}>
        <boxGeometry args={[4.6, 16.0, 0.18]} />
      </mesh>
      <mesh position={[0, -6.2, 2.25]} receiveShadow material={mats.shaftConcrete}>
        <boxGeometry args={[4.6, 16.0, 0.18]} />
      </mesh>
      <mesh position={[-2.25, -6.2, 0]} receiveShadow material={mats.shaftConcrete}>
        <boxGeometry args={[0.18, 16.0, 4.6]} />
      </mesh>
      <mesh position={[2.25, -6.2, 0]} receiveShadow material={mats.shaftConcrete}>
        <boxGeometry args={[0.18, 16.0, 4.6]} />
      </mesh>

      {/* Horizontal concrete floor-level ledges every 2.4m for strong falling speed cues! */}
      {[-1.2, -3.6, -6.0, -8.4, -10.8].map((ly, i) => (
        <React.Fragment key={i}>
          <mesh position={[0, ly, -2.08]} material={mats.darkSteel}>
            <boxGeometry args={[4.2, 0.18, 0.22]} />
          </mesh>
          <mesh position={[-2.08, ly, 0]} material={mats.darkSteel}>
            <boxGeometry args={[0.22, 0.18, 4.2]} />
          </mesh>
          <mesh position={[2.08, ly, 0]} material={mats.darkSteel}>
            <boxGeometry args={[0.22, 0.18, 4.2]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Vertical brushed-steel guide rails + counterweight cables */}
      {[-1.85, 1.85].map((rx, i) => (
        <React.Fragment key={i}>
          <mesh position={[rx, -6.2, -1.65]} material={mats.brushedSteel}>
            <boxGeometry args={[0.12, 16.0, 0.12]} />
          </mesh>
          <mesh position={[rx, -6.2, 1.15]} material={mats.brushedSteel}>
            <boxGeometry args={[0.12, 16.0, 0.12]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Narrow Riveted Steel I-Beam spanning shaft at y = -2.20m (top surface at y = -2.05m!) */}
      <group position={[0, -2.20, 0]}>
        {/* Top flange (Lukas stands on y = -2.05) */}
        <mesh position={[0, 0.13, 0]} castShadow receiveShadow material={mats.brushedSteel}>
          <boxGeometry args={[4.4, 0.04, 0.42]} />
        </mesh>
        {/* Center web */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow material={mats.darkSteel}>
          <boxGeometry args={[4.4, 0.24, 0.08]} />
        </mesh>
        {/* Bottom flange */}
        <mesh position={[0, -0.13, 0]} castShadow receiveShadow material={mats.brushedSteel}>
          <boxGeometry args={[4.4, 0.04, 0.42]} />
        </mesh>
      </group>

      {/* Overhead Underside of Elevator 07 Cabin (at y = +1.10m — well clear of Lukas's drop path!) */}
      <group position={[0, 1.10, 0]}>
        {/* Left/Right/Front/Back steel belly plates surrounding open 1.24×1.24m hatch chute */}
        <mesh position={[-1.48, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[1.72, 0.14, 4.2]} />
        </mesh>
        <mesh position={[1.48, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[1.72, 0.14, 4.2]} />
        </mesh>
        <mesh position={[0, 0, -1.42]} material={mats.darkSteel}>
          <boxGeometry args={[1.28, 0.14, 1.56]} />
        </mesh>
        <mesh position={[0, 0, 1.42]} material={mats.darkSteel}>
          <boxGeometry args={[1.28, 0.14, 1.56]} />
        </mesh>
        {/* Glowing crimson spill panel inside open hatch (vanishes when hatch slams shut!) */}
        {hatchOpen > 0.05 && (
          <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.24, 1.24]} />
            <meshBasicMaterial color="#ff3038" transparent opacity={0.85 * hatchOpen} />
          </mesh>
        )}
        {/* Heavy steel hatch lid slamming shut horizontally across the opening! */}
        <group position={[0, -0.05, -0.62]} rotation={[hatchOpen * 1.48, 0, 0]}>
          <mesh position={[0, 0, 0.62]} material={mats.brushedSteel}>
            <boxGeometry args={[1.22, 0.05, 1.22]} />
          </mesh>
        </group>
      </group>

      {/* Crimson shaft warning lamp mounted on back wall (y = -1.1m) */}
      <group position={[-1.45, -1.15, -2.02]}>
        <mesh material={mats.beaconRed}>
          <cylinderGeometry args={[0.10, 0.12, 0.22, 14]} />
        </mesh>
        <group rotation={[0, beaconAngle, 0]}>
          <mesh position={[0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.32, 1.15, 14, 1, true]} />
            <meshBasicMaterial
              color="#ff2028"
              transparent
              opacity={0.14}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * Cavernous Ground-Floor Hydraulic Soundstage (Act 5: s40–s43, s51).
 * Dramatic color-shock reveal: AUFZUG 07 hangs harmlessly 2.2m above a thick blue safety mat
 * on giant steel hydraulic columns inside an enormous studio warehouse (ETAGE 0), overlooked
 * by the elevated tinted-glass observation booth (TEST 07)!
 */
export const SoundstageSet: React.FC<{
  visible: boolean;
  mats: ElevatorMats;
  screens: Ep18ScreenPack;
  floodlightsOn: number; // 0 = dim cool pre-reveal (s40), 1 = blinding studio daylight (s41–s43, s51)
  cabinDropY?: number; // 0 = hanging 2.2m above mat; -3.2 = descending into ETAGE -1 floor pit (s51!)
  matSquash?: number; // 0..1 compression dip when Lukas impacts the blue mat in s40
}> = ({ visible, mats, screens, floodlightsOn, cabinDropY = 0, matSquash = 0 }) => {
  if (!visible) return null;
  const lampEmissive = 0.15 + floodlightsOn * 1.45;
  return (
    <group>
      {/* Massive ground-floor concrete warehouse floor (trimmed cleanly around central sub-floor pit when cabin drops!) */}
      <mesh position={[0, 0, -5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
        <planeGeometry args={[20, 7.6]} />
      </mesh>
      <mesh position={[0, 0, 5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
        <planeGeometry args={[20, 7.6]} />
      </mesh>
      <mesh position={[-5.7, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
        <planeGeometry args={[8.6, 2.8]} />
      </mesh>
      <mesh position={[5.7, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
        <planeGeometry args={[8.6, 2.8]} />
      </mesh>
      {/* Central floor pad (recedes/opens when cabinDropY < -0.1 in s51 revealing dark ETAGE -1 pit!) */}
      {cabinDropY > -0.1 ? (
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
          <planeGeometry args={[2.8, 2.8]} />
        </mesh>
      ) : (
        <group>
          <mesh position={[0, -2.5, -1.42]} material={mats.shaftConcrete}><boxGeometry args={[2.9, 5.0, 0.12]} /></mesh>
          <mesh position={[0, -2.5, 1.42]} material={mats.shaftConcrete}><boxGeometry args={[2.9, 5.0, 0.12]} /></mesh>
          <mesh position={[-1.42, -2.5, 0]} material={mats.shaftConcrete}><boxGeometry args={[0.12, 5.0, 2.9]} /></mesh>
          <mesh position={[1.42, -2.5, 0]} material={mats.shaftConcrete}><boxGeometry args={[0.12, 5.0, 2.9]} /></mesh>
          <mesh position={[0, -4.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.0, 3.0]} />
            <meshBasicMaterial color="#050204" />
          </mesh>
        </group>
      )}

      {/* Yellow-and-black hazard safety border around the test rig */}
      <mesh position={[0, 0.014, 1.55]} rotation={[-Math.PI / 2, 0, 0]} material={mats.brass}>
        <planeGeometry args={[3.4, 0.14]} />
      </mesh>
      <mesh position={[0, 0.014, -1.55]} rotation={[-Math.PI / 2, 0, 0]} material={mats.brass}>
        <planeGeometry args={[3.4, 0.14]} />
      </mesh>

      {/* Clean Padded Cobalt-Blue Safety Crash Mat (ZERO geometric blocks on top; smoothly squashes on impact!) */}
      {cabinDropY > -0.1 && (
        <group position={[0, 0.18 * (1 - matSquash * 0.24), 0]} scale={[1 + matSquash * 0.04, 1 - matSquash * 0.24, 1 + matSquash * 0.04]}>
          <mesh castShadow receiveShadow material={mats.safetyMatBlue}>
            <boxGeometry args={[2.95, 0.36, 2.95]} />
          </mesh>
          {/* Sleek darker blue vinyl side bumper trim around outer rim only */}
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[3.01, 0.09, 3.01]} />
            <meshStandardMaterial color="#15438a" roughness={0.78} />
          </mesh>
        </group>
      )}

      {/* Suspended Hydraulic Test Elevator Rig (AUFZUG 07 hanging just 2.2m above the blue mat!) */}
      <group position={[0, cabinDropY, 0]}>
        {/* Exterior steel elevator cabin box (y = 2.25 .. 4.75) */}
        <mesh position={[0, 3.45, 0]} castShadow receiveShadow material={mats.brushedSteel}>
          <boxGeometry args={[2.45, 2.45, 2.45]} />
        </mesh>
        {/* Dark steel corner ribs */}
        {[-1.22, 1.22].map((cx, i) =>
          [-1.22, 1.22].map((cz, j) => (
            <mesh key={`${i}-${j}`} position={[cx, 3.45, cz]} material={mats.darkSteel}>
              <boxGeometry args={[0.14, 2.52, 0.14]} />
            </mesh>
          ))
        )}
        {/* Brass plaque proud on front exterior of suspended box */}
        <mesh position={[0, 3.45, 1.26]}>
          <planeGeometry args={[1.65, 0.62]} />
          <meshBasicMaterial map={screens.brassPlaque.tex} />
        </mesh>
        {/* Glowing crimson/green floor indicator on top front of rig */}
        <mesh position={[0, 4.25, 1.26]}>
          <planeGeometry args={[0.88, 0.42]} />
          <meshBasicMaterial map={screens.floorStrip.tex} />
        </mesh>
        {/* 4 Heavy Steel Suspension Cables rising to roof crane gantry */}
        {[-0.85, 0.85].map((cx, i) =>
          [-0.85, 0.85].map((cz, j) => (
            <mesh key={`c-${i}-${j}`} position={[cx, 7.2, cz]} material={mats.darkSteel}>
              <cylinderGeometry args={[0.04, 0.04, 5.4, 8]} />
            </mesh>
          ))
        )}
      </group>

      {/* Twin Vertical Hydraulic Gantry Support Towers flanking the suspended elevator */}
      {[-1.95, 1.95].map((tx, i) => (
        <group key={i} position={[tx, 0, 0]}>
          <mesh position={[0, 4.4, 0]} castShadow material={mats.darkSteel}>
            <boxGeometry args={[0.32, 8.8, 0.36]} />
          </mesh>
          <mesh position={[0, 0.25, 0]} material={mats.brass}>
            <boxGeometry args={[0.56, 0.5, 0.62]} />
          </mesh>
        </group>
      ))}
      {/* Overhead horizontal steel gantry beam */}
      <mesh position={[0, 8.7, 0]} material={mats.darkSteel}>
        <boxGeometry args={[5.2, 0.42, 0.55]} />
      </mesh>

      {/* Cavernous Industrial Warehouse Back & Side Walls (textured ribbed steel + navy wainscot + hazard stripe!) */}
      <mesh position={[0, 4.8, -7.2]} receiveShadow material={mats.warehouseWall}>
        <boxGeometry args={[20, 9.6, 0.3]} />
      </mesh>
      <mesh position={[-8.8, 4.8, 0]} receiveShadow material={mats.warehouseWall}>
        <boxGeometry args={[0.3, 9.6, 16]} />
      </mesh>
      <mesh position={[8.8, 4.8, 0]} receiveShadow material={mats.warehouseWall}>
        <boxGeometry args={[0.3, 9.6, 16]} />
      </mesh>

      {/* Repeating Structural Vertical Steel I-Beam Columns & Overhead Pipe Runs (zero flat gray expanses!) */}
      {[-6.4, -3.4, 3.4, 6.4].map((bx, i) => (
        <mesh key={`col-b-${i}`} position={[bx, 4.8, -6.96]} castShadow material={mats.darkSteel}>
          <boxGeometry args={[0.36, 9.6, 0.36]} />
        </mesh>
      ))}
      {[-4.8, -1.6, 1.6, 4.8].map((sz, i) => (
        <React.Fragment key={`col-s-${i}`}>
          <mesh position={[-8.55, 4.8, sz]} castShadow material={mats.darkSteel}>
            <boxGeometry args={[0.36, 9.6, 0.36]} />
          </mesh>
          <mesh position={[8.55, 4.8, sz]} castShadow material={mats.darkSteel}>
            <boxGeometry args={[0.36, 9.6, 0.36]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Horizontal Red Fire-Main Pipe & Brushed-Steel Ventilation Ducts along Back & Side Walls */}
      <mesh position={[0, 6.45, -6.86]} rotation={[0, 0, Math.PI / 2]} material={mats.pipeRed}>
        <cylinderGeometry args={[0.10, 0.10, 18.0, 12]} />
      </mesh>
      <mesh position={[0, 7.15, -6.78]} material={mats.brushedSteel}>
        <boxGeometry args={[18.0, 0.44, 0.42]} />
      </mesh>
      <mesh position={[-8.48, 3.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipeRed}>
        <cylinderGeometry args={[0.09, 0.09, 15.0, 12]} />
      </mesh>
      <mesh position={[8.48, 3.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipeRed}>
        <cylinderGeometry args={[0.09, 0.09, 15.0, 12]} />
      </mesh>

      {/* Industrial Floor Props Flanking the Test Rig (Hydraulic Pump Unit, Crates, Cable Trays, Safety Cones!) */}
      {/* Left Hydraulic Pump & Yellow-Steel Power Unit */}
      <group position={[-3.75, 0, -1.45]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow material={mats.hazardYellow}>
          <boxGeometry args={[1.35, 1.30, 1.10]} />
        </mesh>
        <mesh position={[0, 1.38, 0]} material={mats.darkSteel}>
          <boxGeometry args={[1.42, 0.16, 1.18]} />
        </mesh>
        {/* Pressure tank cylinder */}
        <mesh position={[0.42, 0.85, 0.72]} castShadow material={mats.pipeRed}>
          <cylinderGeometry args={[0.24, 0.24, 1.35, 14]} />
        </mesh>
        {/* Floor cable conduit connecting pump to elevator gantry */}
        <mesh position={[1.1, 0.04, 0.8]} rotation={[0, -0.35, 0]} material={mats.darkSteel}>
          <boxGeometry args={[1.65, 0.07, 0.22]} />
        </mesh>
      </group>
      {/* Right Stacked Equipment Crates & Telemetry Rack beside Right Wall */}
      <group position={[3.85, 0, -2.15]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow material={mats.darkSteel}>
          <boxGeometry args={[1.35, 1.04, 1.05]} />
        </mesh>
        <mesh position={[-0.15, 1.34, 0.05]} rotation={[0, 0.18, 0]} castShadow material={mats.cabinWalnut}>
          <boxGeometry args={[0.88, 0.62, 0.78]} />
        </mesh>
        <mesh position={[1.15, 1.05, -0.45]} castShadow material={mats.slateNavy}>
          <boxGeometry args={[0.82, 2.1, 0.65]} />
        </mesh>
      </group>
      {/* Safety Cones around the blue crash mat perimeter */}
      {[[-2.45, 2.15], [2.45, 2.15], [-2.55, -2.15], [2.55, -2.15]].map(([cx, cz], i) => (
        <group key={`cone-${i}`} position={[cx, 0, cz]}>
          <mesh position={[0, 0.03, 0]} material={mats.darkSteel}>
            <boxGeometry args={[0.34, 0.06, 0.34]} />
          </mesh>
          <mesh position={[0, 0.30, 0]} castShadow material={mats.hazardYellow}>
            <coneGeometry args={[0.14, 0.52, 12]} />
          </mesh>
        </group>
      ))}

      {/* Steel Observation Catwalk, Safety Railings & Lower Telemetry Server Cabinets DIRECTLY beneath Booth (fills s43 lower 60% richly!) */}
      <group position={[0, 0, -6.25]}>
        {/* Catwalk steel deck & yellow safety kick-plate at y = 2.28 */}
        <mesh position={[0, 2.28, 0.22]} castShadow material={mats.darkSteel}>
          <boxGeometry args={[6.4, 0.16, 1.15]} />
        </mesh>
        <mesh position={[0, 2.40, 0.78]} material={mats.hazardYellow}>
          <boxGeometry args={[6.4, 0.12, 0.05]} />
        </mesh>
        {/* Catwalk vertical steel posts & twin horizontal handrails (kept at y=2.92 cleanly BELOW scientists' faces!) */}
        {[-3.0, -1.8, -0.6, 0.6, 1.8, 3.0].map((rx, i) => (
          <mesh key={`rp-${i}`} position={[rx, 2.62, 0.76]} material={mats.brushedSteel}>
            <cylinderGeometry args={[0.03, 0.03, 0.64, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 2.92, 0.76]} rotation={[0, 0, Math.PI / 2]} material={mats.hazardYellow}>
          <cylinderGeometry args={[0.035, 0.035, 6.1, 10]} />
        </mesh>
        <mesh position={[0, 2.64, 0.76]} rotation={[0, 0, Math.PI / 2]} material={mats.brushedSteel}>
          <cylinderGeometry args={[0.025, 0.025, 6.1, 10]} />
        </mesh>
        {/* Heavy Support Columns holding up the elevated observation gallery */}
        <mesh position={[-2.65, 1.14, 0.45]} castShadow material={mats.darkSteel}>
          <boxGeometry args={[0.30, 2.28, 0.30]} />
        </mesh>
        <mesh position={[2.65, 1.14, 0.45]} castShadow material={mats.darkSteel}>
          <boxGeometry args={[0.30, 2.28, 0.30]} />
        </mesh>
        {/* Bank of 3 Illuminated Telemetry Server Racks & Control Cabinets beneath the booth (y = 0..2.15m!) */}
        {[-1.55, 0.0, 1.55].map((sx, i) => (
          <mesh key={`rack-${i}`} position={[sx, 1.08, -0.35]} castShadow receiveShadow material={mats.slateNavy}>
            <boxGeometry args={[1.18, 2.14, 0.65]} />
          </mesh>
        ))}
        {/* Thick Vertical Red & Steel Power Conduits feeding UP into the observation booth */}
        <mesh position={[-2.35, 1.15, -0.58]} material={mats.pipeRed}>
          <cylinderGeometry args={[0.075, 0.075, 2.3, 10]} />
        </mesh>
        <mesh position={[2.35, 1.15, -0.58]} material={mats.pipeRed}>
          <cylinderGeometry args={[0.075, 0.075, 2.3, 10]} />
        </mesh>
      </group>

      {/* Roof ceiling & industrial steel roof trusses */}
      <mesh position={[0, 9.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[20, 16]} />
      </mesh>
      {[-3.2, 0, 3.2].map((tz, i) => (
        <mesh key={`truss-${i}`} position={[0, 9.25, tz]} material={mats.darkSteel}>
          <boxGeometry args={[18, 0.35, 0.28]} />
        </mesh>
      ))}

      {/* Giant Overhead Studio Floodlight Banks (blazing bright when floodlightsOn = 1!) */}
      {[-3.4, 0, 3.4].map((fx, i) =>
        [-2.2, 2.2].map((fz, j) => (
          <group key={`fl-${i}-${j}`} position={[fx, 8.95, fz]}>
            <mesh material={mats.darkSteel}>
              <boxGeometry args={[1.65, 0.16, 0.85]} />
            </mesh>
            <mesh position={[0, -0.10, 0]}>
              <boxGeometry args={[1.48, 0.06, 0.72]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#dff4ff"
                emissiveIntensity={lampEmissive}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))
      )}

      {/* Elevated Tinted-Glass Observation Booth built into the back wall (y = 2.4..5.2, z = -6.8) */}
      <group position={[0, 3.65, -6.8]}>
        {/* Recessed rich clinical room behind tinted glass (dark control-room paneling + glowing CCTV wall screens + server racks!) */}
        <mesh position={[0, 0, -0.9]} material={mats.darkSteel}>
          <boxGeometry args={[5.6, 2.5, 0.15]} />
        </mesh>
        {/* Glowing CCTV Wall Monitors inside elevated booth behind the two seated scientists! */}
        <mesh position={[-0.95, 0.52, -0.78]}>
          <planeGeometry args={[1.45, 0.92]} />
          <meshBasicMaterial map={screens.mainLed.tex} />
        </mesh>
        <mesh position={[0.95, 0.52, -0.78]}>
          <planeGeometry args={[1.45, 0.92]} />
          <meshBasicMaterial map={screens.brassPlaque.tex} />
        </mesh>
        {/* Blinking Server Racks flanking left & right inside elevated booth */}
        <mesh position={[-2.25, 0.0, -0.62]} material={mats.slateNavy}>
          <boxGeometry args={[0.78, 2.25, 0.42]} />
        </mesh>
        <mesh position={[2.25, 0.0, -0.62]} material={mats.slateNavy}>
          <boxGeometry args={[0.78, 2.25, 0.42]} />
        </mesh>
        {/* Interior Console Desk + Two Lab Swivel Chairs inside elevated booth so scientists genuinely SIT! */}
        <mesh position={[0, -0.86, 0.0]} material={mats.darkSteel}>
          <boxGeometry args={[4.4, 0.72, 0.42]} />
        </mesh>
        <mesh position={[0, -0.49, 0.0]} material={mats.brushedSteel}>
          <boxGeometry args={[4.5, 0.06, 0.46]} />
        </mesh>
        {[-0.78, 0.78].map((cx, i) => (
          <group key={i} position={[cx, -1.22, -0.35]}>
            <mesh position={[0, 0.78, -0.16]} material={mats.darkSteel}>
              <boxGeometry args={[0.58, 0.68, 0.10]} />
            </mesh>
            <mesh position={[0, 0.42, 0]} material={mats.darkSteel}>
              <boxGeometry args={[0.56, 0.10, 0.50]} />
            </mesh>
          </group>
        ))}
        {/* Observation booth steel frame */}
        <mesh position={[0, 1.32, 0.12]} material={mats.darkSteel}>
          <boxGeometry args={[5.8, 0.24, 0.3]} />
        </mesh>
        <mesh position={[0, -1.32, 0.12]} material={mats.darkSteel}>
          <boxGeometry args={[5.8, 0.28, 0.3]} />
        </mesh>
        <mesh position={[-2.82, 0, 0.12]} material={mats.darkSteel}>
          <boxGeometry args={[0.24, 2.75, 0.3]} />
        </mesh>
        <mesh position={[2.82, 0, 0.12]} material={mats.darkSteel}>
          <boxGeometry args={[0.24, 2.75, 0.3]} />
        </mesh>
        {/* Tinted observation window pane (offset proud to avoid Z-fighting!) */}
        <mesh position={[0, 0, 0.16]} material={mats.tintedGlass}>
          <planeGeometry args={[5.4, 2.38]} />
        </mesh>
        {/* Illuminated TEST 07 · BEOBACHTUNG sign mounted above gallery */}
        <mesh position={[0, 1.82, 0.22]}>
          <planeGeometry args={[2.55, 0.58]} />
          <meshBasicMaterial map={screens.boothSign.tex} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Sterile Clinical Observation Lab Behind Tinted Glass (Act 5: s44–s46, s49–s50).
 * Houses Dr. Kästner & Dr. Voigt behind the multi-monitor control console, glowing red
 * Phase-2 start button, macro clipboard plane, and front glass window where Lukas pounds!
 */
export const ObservationLabSet: React.FC<{
  visible: boolean;
  mats: ElevatorMats;
  screens: Ep18ScreenPack;
  redBtnPress: number; // 0 = raised, 1 = depressed
  showClipboardMacro?: boolean;
  showCctvMinusOneMacro?: boolean;
  glassImpact?: number; // 0..1 white-cyan impact ripple ring on glass pane during s46 fist pounding!
  hideChairs?: boolean;
}> = ({ visible, mats, screens, redBtnPress, showClipboardMacro = false, showCctvMinusOneMacro = false, glassImpact = 0, hideChairs = false }) => {
  if (!visible) return null;
  return (
    <group>
      {/* Clinical lab floor & detailed architectural walls (navy lower wainscot + vertical acoustic frames + flanking server racks!) */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.hallConcrete}>
        <planeGeometry args={[7.5, 6.5]} />
      </mesh>
      <mesh position={[0, 2.1, -2.6]} receiveShadow material={mats.labWall}>
        <boxGeometry args={[7.5, 4.2, 0.16]} />
      </mesh>
      {/* Lower dark slate wainscot & cyan accent stripe along back clinical wall */}
      <mesh position={[0, 0.62, -2.50]} material={mats.darkSteel}>
        <boxGeometry args={[7.4, 1.24, 0.05]} />
      </mesh>
      <mesh position={[0, 1.26, -2.49]}>
        <boxGeometry args={[7.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#38b6d9" emissive="#2592b5" emissiveIntensity={0.65} />
      </mesh>
      {/* Flanking Blinking Telemetry Server Racks in Clinical Lab (left & right of scientists!) */}
      <mesh position={[-2.42, 1.25, -2.18]} castShadow material={mats.slateNavy}>
        <boxGeometry args={[0.92, 2.48, 0.56]} />
      </mesh>
      <mesh position={[2.42, 1.25, -2.18]} castShadow material={mats.slateNavy}>
        <boxGeometry args={[0.92, 2.48, 0.56]} />
      </mesh>
      <mesh position={[-3.6, 2.1, 0]} receiveShadow material={mats.labWall}>
        <boxGeometry args={[0.16, 4.2, 6.5]} />
      </mesh>
      <mesh position={[3.6, 2.1, 0]} receiveShadow material={mats.labWall}>
        <boxGeometry args={[0.16, 4.2, 6.5]} />
      </mesh>
      <mesh position={[0, 4.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[7.5, 6.5]} />
      </mesh>
      {/* Crisp sterile ceiling light panels */}
      <mesh position={[0, 4.05, -0.6]}>
        <boxGeometry args={[3.6, 0.06, 0.8]} />
        <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={1.25} />
      </mesh>

      {/* Back-Wall Giant CCTV Monitor Bank (visible behind scientists in s44, s49, s50!) */}
      <group position={[0, 2.55, -2.44]}>
        <mesh material={mats.darkSteel}>
          <boxGeometry args={[3.8, 1.38, 0.08]} />
        </mesh>
        {/* Left live monitor: AUFZUG 07 LED feed */}
        <mesh position={[-0.92, 0, 0.06]}>
          <planeGeometry args={[1.65, 1.04]} />
          <meshBasicMaterial map={screens.mainLed.tex} />
        </mesh>
        {/* Right live monitor: Brass plaque / Phase status */}
        <mesh position={[0.92, 0, 0.06]}>
          <planeGeometry args={[1.65, 1.04]} />
          <meshBasicMaterial map={screens.brassPlaque.tex} />
        </mesh>
      </group>

      {/* Control Console Desk (front edge z = +0.10, back edge z = -0.50; scientists stand cleanly at z = -0.92 >= 0.42m clear!) */}
      <group position={[0, 0, -0.20]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow material={mats.darkSteel}>
          <boxGeometry args={[3.6, 0.92, 0.62]} />
        </mesh>
        {/* Brushed steel desktop */}
        <mesh position={[0, 0.94, 0]} receiveShadow material={mats.brushedSteel}>
          <boxGeometry args={[3.7, 0.06, 0.68]} />
        </mesh>
        {/* Stacked Red TEST 07 Dossier Folders & Coffee Mug on Console Desk */}
        <mesh position={[-0.08, 0.99, 0.12]} rotation={[0, 0.14, 0]} material={mats.pipeRed}>
          <boxGeometry args={[0.36, 0.04, 0.26]} />
        </mesh>
        <mesh position={[-0.10, 1.03, 0.11]} rotation={[0, -0.08, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[0.34, 0.035, 0.24]} />
        </mesh>
        <mesh position={[1.18, 1.04, 0.10]} material={mats.labWall}>
          <cylinderGeometry args={[0.055, 0.05, 0.14, 12]} />
        </mesh>

        {/* Glowing Crimson Phase-2 Start Button Box on right side of console (x = +0.52, y = 0.98) */}
        <group position={[0.52, 0.98, 0.05]}>
          <mesh material={mats.darkSteel}>
            <boxGeometry args={[0.38, 0.12, 0.38]} />
          </mesh>
          <mesh position={[0, 0.075, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.145, 0.155, 0.04, 20]} />
          </mesh>
          {/* Red dome button depresses smoothly on redBtnPress (0 -> 1)! */}
          <mesh position={[0, 0.115 - redBtnPress * 0.045, 0]} material={mats.beaconRed}>
            <cylinderGeometry args={[0.115, 0.122, 0.09, 20]} />
          </mesh>
        </group>

        {/* Angled Monitor 2 on left side of console (pushed cleanly left to x=-1.18 so s46 glass-pounding stays 100% clear!) */}
        <group position={[-1.18, 1.18, -0.08]} rotation={[-0.22, 0.22, 0]}>
          <mesh material={mats.darkSteel}>
            <boxGeometry args={[0.88, 0.56, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.80, 0.48]} />
            <meshBasicMaterial map={screens.mainLed.tex} />
          </mesh>
        </group>
      </group>

      {/* Two Sleek Ergonomic Lab Swivel Chairs behind the desk (hidden during s46 window-pounding shot so Lukas is 100% unobstructed!) */}
      {!hideChairs && [-0.52, 0.56].map((cx, i) => (
        <group key={i} position={[cx, 0, -1.04]}>
          {/* Chrome pedestal & 4-star base */}
          <mesh position={[0, 0.22, 0]} material={mats.brushedSteel}>
            <cylinderGeometry args={[0.045, 0.055, 0.44, 12]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} material={mats.darkSteel}>
            <cylinderGeometry args={[0.30, 0.34, 0.06, 12]} />
          </mesh>
          {/* Padded dark seat cushion */}
          <mesh position={[0, 0.46, 0.04]} castShadow material={mats.darkSteel}>
            <boxGeometry args={[0.58, 0.10, 0.52]} />
          </mesh>
          {/* Tall ergonomic backrest clearly visible behind each scientist's shoulders! */}
          <mesh position={[0, 0.92, -0.18]} castShadow material={mats.darkSteel}>
            <boxGeometry args={[0.58, 0.84, 0.10]} />
          </mesh>
        </group>
      ))}

      {/* Large Tinted Observation Window Frame behind desk for s46 (Lukas pounding outside the glass!) */}
      <group position={[0, 1.55, -1.25]}>
        <mesh position={[-1.85, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[0.16, 3.1, 0.14]} />
        </mesh>
        <mesh position={[1.85, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[0.16, 3.1, 0.14]} />
        </mesh>
        <mesh position={[0, 0, 0.02]} material={mats.tintedGlass}>
          <planeGeometry args={[3.55, 2.95]} />
        </mesh>
        {/* Crisp expanding glass-impact shock rings when Lukas slams his fists against the window in s46! */}
        {glassImpact > 0.02 && (
          <>
            <mesh position={[-0.24, -0.12, 0.04]}>
              <ringGeometry args={[0.06 + glassImpact * 0.26, 0.095 + glassImpact * 0.28, 28]} />
              <meshBasicMaterial color="#e6f8ff" transparent opacity={(1 - glassImpact) * 0.85} depthWrite={false} />
            </mesh>
            <mesh position={[0.24, -0.06, 0.04]}>
              <ringGeometry args={[0.05 + glassImpact * 0.22, 0.08 + glassImpact * 0.24, 28]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={(1 - glassImpact) * 0.78} depthWrite={false} />
            </mesh>
          </>
        )}
      </group>

      {/* Crisp Dedicated Clipboard Macro Plane for s45 (proud in front of desk monitors at z = +0.18!) */}
      {showClipboardMacro && (
        <mesh position={[0, 1.56, 0.18]} rotation={[0, 0, -0.03]}>
          <planeGeometry args={[1.18, 1.56]} />
          <meshBasicMaterial map={screens.clipboard.tex} />
        </mesh>
      )}
      {/* EPISODE 2 LORE-DOOR MACRO MONITOR (s52): Stark white ETAGE -1 hall with 8 chairs! */}
      {showCctvMinusOneMacro && (
        <group position={[0, 1.54, 0.22]}>
          <mesh position={[0, 0, -0.04]} material={mats.darkSteel}>
            <boxGeometry args={[1.44, 1.62, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[1.34, 1.51]} />
            <meshBasicMaterial map={screens.cctvMinusOne.tex} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/**
 * EPISODE 3 PREQUEL CHEKHOV SEED:
 * Unmarked matte-black magnetic keycard with subtle gold chip glint peeking slightly
 * out of Lukas's ochre hoodie pocket in Act 2 s12 (pays off in Ep 3: he built Elevator 07!).
 */
export const KeycardSeed3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={[0.11, 0.072, 0.008]} />
      <meshStandardMaterial color="#12141a" roughness={0.32} metalness={0.55} />
    </mesh>
    {/* Subtle gold contact chip glint */}
    <mesh position={[-0.024, 0.006, 0.006]}>
      <planeGeometry args={[0.024, 0.022]} />
      <meshStandardMaterial color="#f5c851" emissive="#d9a126" emissiveIntensity={0.65} roughness={0.25} metalness={0.85} />
    </mesh>
  </group>
);
