import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import type { Ep19ScreenPack } from "./screens";

/**
 * Episode 19 ("AUFZUG 07 · Etage -1: 9 Gäste, 8 Stühle") — Densely Detailed 2.5D Sets.
 *
 * ZERO empty gray walls:
 *   1. Seamless AUFZUG 07 Cabin Alcove (z = -11.4..-8.4) opening directly into the arena
 *      via animated riveted `0 | 7` steel hazard doors (matches Ep 18 pixel-for-pixel!).
 *   2. Circular High-Security Test Arena (`r = 8.4m`, centered at `(0, 0, 0)`):
 *      - Radial industrial white/slate floor panels + glowing power cable trenches to all 8 chairs
 *      - 8 structural steel I-beam columns (`SEKTOR B-01..08`) with stenciled paneled walls,
 *        contrasting dark charcoal wainscot dado + yellow/red hazard stripes, wall conduits,
 *        recessed observation gallery windows, security cameras, and studio floodlights
 *      - 8 numbered Steel Trap Chairs (`r = 3.35m`) with animated recessed steel wrist clamps,
 *        under-seat `FIXIERUNG AKTIV` titanium plate, glowing floor status rings, and
 *        8 massive bulletproof glass cylinders suspended on overhead hydraulic pistons
 *      - Giant crimson/white overhead LED board (`9 GÄSTE · 8 STÜHLE`) + 360° gantry ring
 *      - Golden Exit Vault (`z = +8.4m`) that opens into a warm sunlit threshold at Act 5
 *   3. Control Corridor Set (`z = +26m` clean isolated stage for Act 5 `s46–s50`):
 *      - Steel ceiling ribs, hanging LED light bars, dual blinking server racks, 4 CCTV monitors,
 *        stenciled slate walls (`SEKTOR K-07`), and the glass/steel director desk with Lukas's
 *        red `AUFZUG 07 — ERBAUER` dossier!
 */

export const ARENA_RADIUS = 8.4;
export const CHAIR_RING_R = 3.35;

/** Exact world coordinates & inward facing yaw of all 8 chairs (Chair 1..8). */
export const CHAIR_SPECS: {
  id: number;
  x: number;
  z: number;
  yaw: number;
  angle: number;
}[] = Array.from({ length: 8 }, (_, idx) => {
  // Place Chair 1 at front-left (-112 deg), Chair 8 at front-right (+68 deg -> clearly spotlighted near center-right!)
  // Even 45-degree spacing around center (0, 0)
  const angle = -Math.PI * 0.75 + idx * (Math.PI / 4);
  const x = Math.cos(angle) * CHAIR_RING_R;
  const z = Math.sin(angle) * CHAIR_RING_R;
  // Face inward toward (0, 0)
  const yaw = Math.atan2(-x, -z);
  return { id: idx + 1, x, z, yaw, angle };
});

function mkMat(opts: THREE.MeshStandardMaterialParameters, klaus = true) {
  const m = new THREE.MeshStandardMaterial(opts);
  if (klaus) applyKlausWorldShader(m);
  return m;
}

/** Synchronous procedural riveted `0 | 7` steel elevator door texture (matches Ep 18!). */
function makeDoorTex(digit: "0" | "7"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 512, 1024);
  g.addColorStop(0, "#4a5568");
  g.addColorStop(0.5, "#3a4454");
  g.addColorStop(1, "#27303f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 1024);

  // Recessed steel door panels
  ctx.strokeStyle = "#1a2230";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 34, 464, 420);
  ctx.strokeRect(24, 490, 464, 380);

  // Diagonal yellow/black hazard stripe band near bottom
  ctx.fillStyle = "#eab308";
  ctx.fillRect(14, 886, 484, 96);
  ctx.fillStyle = "#111827";
  for (let x = -80; x < 580; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 886);
    ctx.lineTo(x + 32, 886);
    ctx.lineTo(x - 8, 982);
    ctx.lineTo(x - 40, 982);
    ctx.closePath();
    ctx.fill();
  }

  // Bold stenciled "0" or "7" near center seam
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "900 220px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = digit === "0" ? "right" : "left";
  ctx.textBaseline = "middle";
  ctx.fillText(digit, digit === "0" ? 462 : 50, 320);

  // Industrial rivets
  ctx.fillStyle = "#94a3b8";
  for (let ry = 60; ry <= 840; ry += 130) {
    ctx.beginPath();
    ctx.arc(46, ry, 7, 0, Math.PI * 2);
    ctx.arc(466, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural radial arena floor texture (white/light-slate industrial panels + warning ring). */
function makeArenaFloorTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const cx = 512;
  const cy = 512;

  ctx.fillStyle = "#d8e0ea";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric architectural tiles
  const radii = [110, 210, 320, 420, 490];
  for (const r of radii) {
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dark inner chair-ring track
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Hazard yellow inner & outer trim on chair track
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8 radial dark conduit spokes
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.75 + i * (Math.PI / 4);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
    ctx.lineTo(cx + Math.cos(a) * 495, cy + Math.sin(a) * 495);
    ctx.stroke();
  }

  // Center clinical emblem: ETAGE -1
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 42px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ETAGE -1", cx, cy - 16);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 22px monospace";
  ctx.fillText("AUFZUG 07", cx, cy + 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural arena perimeter wall panel with sector stencil, dado & hazard stripe. */
function makeSectorWallTex(label: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  // Upper bright clinical concrete-steel panels
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 0, 512, 315);

  // Lower contrasting dark charcoal wainscot dado
  ctx.fillStyle = "#263142";
  ctx.fillRect(0, 315, 512, 197);

  // Panel vertical & horizontal seams
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 236, 290);
  ctx.strokeRect(264, 12, 236, 290);

  // Hazard stripe dividing upper & lower dado
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 304, 512, 24);
  ctx.fillStyle = "#0f172a";
  for (let x = -24; x < 540; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 304);
    ctx.lineTo(x + 20, 304);
    ctx.lineTo(x + 8, 328);
    ctx.lineTo(x - 12, 328);
    ctx.closePath();
    ctx.fill();
  }

  // Stenciled sector code
  ctx.fillStyle = "#1e293b";
  ctx.font = "900 46px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 140);

  ctx.fillStyle = "#475569";
  ctx.font = "700 22px monospace";
  ctx.fillText("HOCHSICHERHEITS-SEKTOR · TEST 07", 256, 200);

  // Lower louvered vent grille
  ctx.fillStyle = "#141c28";
  ctx.fillRect(72, 360, 368, 112);
  ctx.fillStyle = "#334155";
  for (let vy = 374; vy < 464; vy += 16) {
    ctx.fillRect(86, vy, 340, 7);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural dark slate ribbed corridor wall texture (Set 3). */
function makeCorridorWallTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#141d2b";
  ctx.fillRect(0, 340, 512, 172);

  // Clean structural wall seams
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 14, 240, 310);
  ctx.strokeRect(262, 14, 240, 310);

  // Cyan telemetry trim stripe
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(0, 330, 512, 12);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "900 34px monospace";
  ctx.textAlign = "center";
  ctx.fillText("SEKTOR K-07 · KONTROLLGANG", 256, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function useArenaMaterials() {
  const pack = useMemo(() => {
    const door0Tex = makeDoorTex("0");
    const door7Tex = makeDoorTex("7");
    const floorTex = makeArenaFloorTex();
    const sectorTexs = Array.from({ length: 8 }, (_, i) => makeSectorWallTex(`SEKTOR B-0${i + 1}`));
    const corrWallTex = makeCorridorWallTex();

    const mats = {
      // Elevator cabin continuity materials (matching Ep 18)
      woodWall: mkMat({ color: "#6e4e38", roughness: 0.78, metalness: 0.05 }),
      steelTrim: mkMat({ color: "#4c586b", roughness: 0.42, metalness: 0.65 }),
      darkSteel: mkMat({ color: "#222b3a", roughness: 0.48, metalness: 0.58 }),
      brass: mkMat({ color: "#c99b44", roughness: 0.35, metalness: 0.72 }),
      door0: mkMat({ map: door0Tex, roughness: 0.45, metalness: 0.55 }),
      door7: mkMat({ map: door7Tex, roughness: 0.45, metalness: 0.55 }),

      // Circular arena materials
      arenaFloor: mkMat({ map: floorTex, roughness: 0.68, metalness: 0.12 }),
      sectorWalls: sectorTexs.map((t) => mkMat({ map: t, roughness: 0.72, metalness: 0.12 })),
      whitePanel: mkMat({ color: "#dce4ee", roughness: 0.70, metalness: 0.08 }),
      ceilingSlate: mkMat({ color: "#1c2432", roughness: 0.82, metalness: 0.2 }),
      steelColumn: mkMat({ color: "#364152", roughness: 0.44, metalness: 0.62 }),
      chromePiston: mkMat({ color: "#cbd5e1", roughness: 0.22, metalness: 0.86 }),

      // Steel trap chair materials
      chairFrame: mkMat({ color: "#2d3748", roughness: 0.42, metalness: 0.65 }),
      chairPad: mkMat({ color: "#1e293b", roughness: 0.82, metalness: 0.08 }),
      clampSteel: mkMat({ color: "#e2e8f0", roughness: 0.20, metalness: 0.88 }),

      // Bulletproof glass cylinder (translucent, never occludes trapped characters!)
      cageGlass: new THREE.MeshStandardMaterial({
        color: "#b8e6ff",
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),

      // Observation gallery tinted glass
      obsGlass: new THREE.MeshStandardMaterial({
        color: "#0b1929",
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.62,
      }),

      // Emissives (calibrated <= 1.45 for ACES Filmic so reds stay deep crimson!)
      emissiveRed: new THREE.MeshStandardMaterial({
        color: "#3d0909",
        emissive: "#ff1616",
        emissiveIntensity: 1.45,
        roughness: 0.3,
      }),
      emissiveCyan: new THREE.MeshStandardMaterial({
        color: "#092a3d",
        emissive: "#22d3ee",
        emissiveIntensity: 1.35,
        roughness: 0.3,
      }),
      emissiveGold: new THREE.MeshStandardMaterial({
        color: "#4a3309",
        emissive: "#fbbf24",
        emissiveIntensity: 1.45,
        roughness: 0.3,
      }),
      emissiveWhite: new THREE.MeshStandardMaterial({
        color: "#e2e8f0",
        emissive: "#f1f5f9",
        emissiveIntensity: 1.2,
        roughness: 0.25,
      }),

      // Set 3 Control Corridor materials
      corrWall: mkMat({ map: corrWallTex, roughness: 0.68, metalness: 0.18 }),
      corrFloor: mkMat({ color: "#1b2434", roughness: 0.62, metalness: 0.22 }),
      deskTop: mkMat({ color: "#334155", roughness: 0.38, metalness: 0.35 }),
      redFolder: mkMat({ color: "#991b1b", roughness: 0.74, metalness: 0.05 }),
      coffeeMug: mkMat({ color: "#f8fafc", roughness: 0.35, metalness: 0.08 }),
    };

    return {
      mats,
      dispose: () => {
        door0Tex.dispose();
        door7Tex.dispose();
        floorTex.dispose();
        sectorTexs.forEach((t) => t.dispose());
        corrWallTex.dispose();
        Object.values(mats).forEach((v) => {
          if (Array.isArray(v)) v.forEach((m) => m.dispose());
          else v.dispose();
        });
      },
    };
  }, []);

  useEffect(() => () => pack.dispose(), [pack]);
  return pack.mats;
}

export type ArenaMats = ReturnType<typeof useArenaMaterials>;

/** Single numbered Steel Trap Chair + overhead suspended Glass Cylinder + Floor Conduit Cable. */
const SteelTrapChair: React.FC<{
  spec: (typeof CHAIR_SPECS)[number];
  mats: ArenaMats;
  screens: Ep19ScreenPack;
  cylinderDrop: number; // 0 = suspended at ceiling, 1 = slammed down to y=0!
  clampClose: number;   // 0 = recessed open, 0.35 = peeking seam (Act 3), 1 = snapped shut!
  alarmRed: boolean;
  goldMode: boolean;
  occupied: boolean;
  locked: boolean;
}> = ({
  spec,
  mats,
  screens,
  cylinderDrop,
  clampClose,
  alarmRed,
  goldMode,
  occupied,
  locked,
}) => {
  const numTex = screens.chairNumbers[spec.id - 1].tex;
  const cableMat = goldMode ? mats.emissiveGold : alarmRed ? mats.emissiveRed : mats.emissiveCyan;
  const ringMat = locked
    ? mats.emissiveRed
    : occupied
    ? mats.emissiveGold
    : goldMode
    ? mats.emissiveGold
    : mats.emissiveCyan;

  // Cylinder vertical position: retracted at y=4.65 -> slammed down to y=0.0
  const cylY = (1 - cylinderDrop) * 4.55;
  // Armrest clamp jaw reveal & close
  const jawPop = clampClose > 0.01 ? Math.min(1, clampClose * 2.5) : 0;
  const jawAngle = (1 - clampClose) * 0.95;

  return (
    <group position={[spec.x, 0, spec.z]} rotation={[0, spec.yaw, 0]}>
      {/* Bolted octagonal floor base & illuminated ring */}
      <mesh position={[0, 0.03, 0]} material={mats.darkSteel} receiveShadow>
        <cylinderGeometry args={[0.78, 0.84, 0.06, 8]} />
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
        <ringGeometry args={[0.76, 0.85, 24]} />
      </mesh>

      {/* Heavy steel pedestal */}
      <mesh position={[0, 0.25, 0]} material={mats.chairFrame} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.44, 12]} />
      </mesh>

      {/* Under-seat hydraulic box + hidden FIXIERUNG AKTIV plate (revealed cleanly from Act 3 s22 onward!) */}
      <mesh position={[0, 0.38, 0.04]} material={mats.darkSteel} castShadow>
        <boxGeometry args={[0.56, 0.18, 0.52]} />
      </mesh>
      {spec.id === 8 && clampClose > 0.01 && (
        <mesh position={[0, 0.36, 0.315]} rotation={[0.24, 0, 0]}>
          <planeGeometry args={[0.52, 0.25]} />
          <meshBasicMaterial map={screens.underSeatPlate.tex} />
        </mesh>
      )}

      {/* Seat cushion & steel shell */}
      <mesh position={[0, 0.50, 0.02]} material={mats.chairFrame} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.09, 0.68]} />
      </mesh>
      <mesh position={[0, 0.56, 0.03]} material={mats.chairPad} castShadow>
        <boxGeometry args={[0.66, 0.07, 0.60]} />
      </mesh>

      {/* Tall ergonomic steel backrest */}
      <mesh position={[0, 1.06, -0.30]} material={mats.chairFrame} castShadow receiveShadow>
        <boxGeometry args={[0.72, 1.04, 0.11]} />
      </mesh>
      <mesh position={[0, 1.08, -0.23]} material={mats.chairPad}>
        <boxGeometry args={[0.62, 0.88, 0.06]} />
      </mesh>

      {/* Crisp Number Plate on BOTH front top-crest & back of chair (readable from every camera!) */}
      <mesh position={[0, 1.44, -0.195]}>
        <planeGeometry args={[0.34, 0.34]} />
        <meshBasicMaterial map={numTex} />
      </mesh>
      <mesh position={[0, 1.24, -0.365]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.42, 0.42]} />
        <meshBasicMaterial map={numTex} />
      </mesh>

      {/* Left & Right Armrests + Hidden Steel Wrist Clamps! */}
      {[-0.38, 0.38].map((ax, idx) => (
        <group key={idx} position={[ax, 0.72, 0.06]}>
          {/* Support post */}
          <mesh position={[0, -0.12, -0.02]} material={mats.chairFrame} castShadow>
            <boxGeometry args={[0.08, 0.26, 0.10]} />
          </mesh>
          {/* Padded armrest body */}
          <mesh material={mats.chairPad} castShadow>
            <boxGeometry args={[0.13, 0.09, 0.54]} />
          </mesh>
          {/* Recessed brushed-steel wrist clamp jaw: 100% concealed inside armrest pad until Act 3 reveal (`clampClose > 0.01`)! */}
          {clampClose > 0.01 && (
            <group
              position={[0, 0.035 + jawPop * 0.06, 0.08]}
              rotation={[0, 0, idx === 0 ? -jawAngle : jawAngle]}
            >
              <mesh material={mats.clampSteel} castShadow>
                <torusGeometry args={[0.085, 0.022, 8, 18, Math.PI * 1.15]} />
              </mesh>
              {/* Glowing clamp status LED */}
              <mesh position={[0, 0.02, 0.09]} material={alarmRed || locked ? mats.emissiveRed : mats.emissiveCyan}>
                <boxGeometry args={[0.04, 0.02, 0.02]} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Armored power conduit cable running from chair pedestal outward to perimeter column */}
      <mesh position={[0, 0.025, -2.35]} material={mats.darkSteel}>
        <boxGeometry args={[0.16, 0.05, 4.4]} />
      </mesh>
      <mesh position={[0, 0.055, -2.35]} material={cableMat}>
        <boxGeometry args={[0.045, 0.015, 4.35]} />
      </mesh>

      {/* === OVERHEAD HYDRAULIC PISTONS + RETRACTABLE BULLETPROOF GLASS CYLINDER === */}
      {/* Upper ceiling mount ring (always at y=7.1m) */}
      <mesh position={[0, 7.05, 0]} material={mats.darkSteel}>
        <cylinderGeometry args={[0.98, 0.98, 0.24, 24]} />
      </mesh>
      {/* Twin telescoping chrome hydraulic rods connecting ceiling mount to cylinder top collar */}
      {[-0.78, 0.78].map((px, i) => {
        const topY = 7.0;
        const botY = cylY + 2.68;
        const len = Math.max(0.25, topY - botY);
        return (
          <mesh key={i} position={[px, botY + len / 2, 0]} material={mats.chromePiston}>
            <cylinderGeometry args={[0.045, 0.045, len, 10]} />
          </mesh>
        );
      })}

      {/* Animated Bulletproof Glass Cylinder Cage (drops from y=4.55 -> y=0.0!) */}
      <group position={[0, cylY, 0]}>
        {/* Heavy top steel collar */}
        <mesh position={[0, 2.66, 0]} material={mats.steelColumn}>
          <cylinderGeometry args={[0.94, 0.94, 0.18, 24]} />
        </mesh>
        {/* Top illuminated status ring */}
        <mesh position={[0, 2.56, 0]} material={locked ? mats.emissiveRed : cableMat}>
          <torusGeometry args={[0.92, 0.028, 8, 28]} />
        </mesh>
        {/* Translucent reinforced bulletproof glass tube */}
        <mesh position={[0, 1.35, 0]} material={mats.cageGlass}>
          <cylinderGeometry args={[0.88, 0.88, 2.48, 28, 1, true]} />
        </mesh>
        {/* 4 thin vertical titanium reinforcement ribs around glass */}
        {[0, 1, 2, 3].map((rIdx) => {
          const ra = (rIdx * Math.PI) / 2 + Math.PI / 4;
          return (
            <mesh
              key={rIdx}
              position={[Math.cos(ra) * 0.89, 1.35, Math.sin(ra) * 0.89]}
              material={mats.steelTrim}
            >
              <boxGeometry args={[0.04, 2.48, 0.04]} />
            </mesh>
          );
        })}
        {/* Heavy bottom impact locking rim */}
        <mesh position={[0, 0.11, 0]} material={mats.darkSteel}>
          <torusGeometry args={[0.89, 0.055, 10, 28]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Main Set 1 + Set 2 Seamless Stage:
 *   AUFZUG 07 Cabin Alcove (`z = -11.4..-8.4`) + Circular ETAGE -1 Arena (`r = 8.4m`) + Golden Exit Vault (`z = +8.4m`).
 */
export const EtageMinusOneArena: React.FC<{
  mats: ArenaMats;
  screens: Ep19ScreenPack;
  doorOpen: number;       // 0 = closed riveted 0|7 doors, 1 = blasted wide open!
  exitOpen: number;       // 0 = locked, 1 = golden exit vault open!
  cylinderDrop: number;   // 0 = ceiling retracted, 1 = slammed down!
  clampClose: number;     // 0..1 wrist clamps
  alarmRed: boolean;
  goldMode: boolean;
  occupiedFlags: boolean[];
  lockedFlags: boolean[];
  strobePulse: number;
}> = ({
  mats,
  screens,
  doorOpen,
  exitOpen,
  cylinderDrop,
  clampClose,
  alarmRed,
  goldMode,
  occupiedFlags,
  lockedFlags,
  strobePulse,
}) => {
  const accentMat = goldMode ? mats.emissiveGold : alarmRed ? mats.emissiveRed : mats.emissiveCyan;
  const doorSlide = doorOpen * 1.18;
  const exitSlide = exitOpen * 1.85;

  return (
    <group>
      {/* ===================== CIRCULAR ARENA FLOOR & CEILING ===================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mats.arenaFloor} receiveShadow>
        <circleGeometry args={[ARENA_RADIUS + 0.25, 48]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7.25, 0]} material={mats.ceilingSlate}>
        <circleGeometry args={[ARENA_RADIUS + 0.3, 48]} />
      </mesh>

      {/* Overhead 360° structural steel gantry ring + glowing LED light ring */}
      <mesh position={[0, 6.85, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <torusGeometry args={[CHAIR_RING_R + 0.1, 0.24, 12, 48]} />
      </mesh>
      <mesh position={[0, 6.58, 0]} rotation={[Math.PI / 2, 0, 0]} material={accentMat}>
        <torusGeometry args={[CHAIR_RING_R + 0.1, 0.06, 8, 48]} />
      </mesh>

      {/* Outer perimeter recessed ceiling halo light ring */}
      <mesh position={[0, 6.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMode ? mats.emissiveGold : mats.emissiveWhite}>
        <torusGeometry args={[7.4, 0.08, 8, 48]} />
      </mesh>

      {/* ===================== 8-FACETED PERIMETER WALLS, COLUMNS, GALLERY & CONDUITS ===================== */}
      {Array.from({ length: 8 }, (_, idx) => {
        // idx=0 -> +X, idx=2 -> +Z (Exit Vault), idx=4 -> -X, idx=6 -> -Z (AUFZUG 07 Portal)
        const faceAngle = idx * (Math.PI / 4);
        const rWall = ARENA_RADIUS;
        const fx = Math.cos(faceAngle) * rWall;
        const fz = Math.sin(faceAngle) * rWall;
        const fYaw = Math.atan2(-fx, -fz);

        const pAngle = faceAngle + Math.PI / 8;
        const px = Math.cos(pAngle) * (rWall - 0.14);
        const pz = Math.sin(pAngle) * (rWall - 0.14);
        const pYaw = Math.atan2(-px, -pz);

        const isExitFace = idx === 2;      // +Z
        const isElevatorFace = idx === 6;  // -Z
        const segW = 6.95;

        return (
          <group key={idx}>
            {/* Structural Steel I-Beam Column + Vertical Cable Conduit + Pulsing Beacon */}
            <group position={[px, 0, pz]} rotation={[0, pYaw, 0]}>
              <mesh position={[0, 3.62, 0]} material={mats.steelColumn} castShadow receiveShadow>
                <boxGeometry args={[0.56, 7.24, 0.56]} />
              </mesh>
              {/* Raised steel flanges */}
              <mesh position={[-0.24, 3.62, 0.24]} material={mats.darkSteel}>
                <boxGeometry args={[0.12, 7.24, 0.16]} />
              </mesh>
              <mesh position={[0.24, 3.62, 0.24]} material={mats.darkSteel}>
                <boxGeometry args={[0.12, 7.24, 0.16]} />
              </mesh>
              {/* Glowing vertical power conduit climbing to ceiling ring */}
              <mesh position={[0, 3.6, 0.30]} material={accentMat}>
                <boxGeometry args={[0.07, 7.0, 0.05]} />
              </mesh>
              {/* Mounted alarm strobe housing at y=4.6m */}
              <mesh position={[0, 4.6, 0.34]} material={mats.darkSteel}>
                <boxGeometry args={[0.26, 0.26, 0.16]} />
              </mesh>
              <mesh
                position={[0, 4.6, 0.43]}
                material={alarmRed && strobePulse > 0.45 ? mats.emissiveRed : goldMode ? mats.emissiveGold : mats.emissiveCyan}
              >
                <sphereGeometry args={[0.08, 12, 10]} />
              </mesh>
            </group>

            {/* Perimeter Wall Segment */}
            {!isElevatorFace && !isExitFace && (
              <group position={[fx, 0, fz]} rotation={[0, fYaw, 0]}>
                {/* Lower stenciled sector wall (y=0..4.3m) */}
                <mesh position={[0, 2.15, 0]} material={mats.sectorWalls[idx]} receiveShadow>
                  <boxGeometry args={[segW, 4.3, 0.24]} />
                </mesh>
                {/* Horizontal safety handrail along dado */}
                <mesh position={[0, 1.05, 0.24]} material={mats.steelTrim}>
                  <boxGeometry args={[segW - 0.6, 0.06, 0.06]} />
                </mesh>
                {/* Upper tinted observation gallery window (y=4.3..6.5m) */}
                <mesh position={[0, 5.4, 0.04]} material={mats.obsGlass}>
                  <boxGeometry args={[segW - 0.4, 2.1, 0.12]} />
                </mesh>
                {/* Structural gallery mullions & top beam */}
                <mesh position={[0, 4.32, 0.12]} material={mats.darkSteel}>
                  <boxGeometry args={[segW, 0.22, 0.28]} />
                </mesh>
                <mesh position={[0, 6.55, 0.12]} material={mats.darkSteel}>
                  <boxGeometry args={[segW, 0.35, 0.28]} />
                </mesh>
                {/* Grounded perimeter lab console / telemetry crate (breaks lower monotony!) */}
                <mesh position={[0, 0.58, 0.48]} material={mats.darkSteel} castShadow receiveShadow>
                  <boxGeometry args={[1.5, 1.16, 0.62]} />
                </mesh>
                <mesh position={[0, 1.02, 0.80]} material={accentMat}>
                  <boxGeometry args={[1.1, 0.12, 0.04]} />
                </mesh>
              </group>
            )}

            {/* === GIANT HERO ARENA MAIN LED BOARD (mounted high on +Z Exit wall AND -X/+X flanks for 360° readability!) === */}
            {idx === 0 && (
              <group position={[fx, 5.15, fz]} rotation={[0, fYaw, 0]}>
                <mesh position={[0, 0, 0.18]} material={mats.darkSteel}>
                  <boxGeometry args={[4.4, 2.25, 0.18]} />
                </mesh>
                <mesh position={[0, 0, 0.29]}>
                  <planeGeometry args={[4.15, 2.04]} />
                  <meshBasicMaterial map={screens.arenaMainLed.tex} />
                </mesh>
              </group>
            )}
            {idx === 4 && (
              <group position={[fx, 5.15, fz]} rotation={[0, fYaw, 0]}>
                <mesh position={[0, 0, 0.18]} material={mats.darkSteel}>
                  <boxGeometry args={[4.4, 2.25, 0.18]} />
                </mesh>
                <mesh position={[0, 0, 0.29]}>
                  <planeGeometry args={[4.15, 2.04]} />
                  <meshBasicMaterial map={screens.arenaMainLed.tex} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}

      {/* ===================== HERO OVERHEAD LED DISPLAY (facing center & elevator on +Z wall, y=5.45m) ===================== */}
      <group position={[0, 5.48, ARENA_RADIUS - 0.26]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0, 0.05]} material={mats.darkSteel}>
          <boxGeometry args={[3.95, 2.25, 0.22]} />
        </mesh>
        <mesh position={[0, 0, 0.18]}>
          <planeGeometry args={[3.72, 2.04]} />
          <meshBasicMaterial map={screens.arenaMainLed.tex} />
        </mesh>
      </group>

      {/* ===================== SET 1 SEAMLESS AUFZUG 07 PORTAL & CABIN ALCOVE (z = -8.4..-11.6) ===================== */}
      <group position={[0, 0, -ARENA_RADIUS]}>
        {/* Flanking bulkhead walls around the 2.3m × 2.85m elevator doorway */}
        <mesh position={[-2.35, 3.62, 0]} material={mats.sectorWalls[6]} receiveShadow>
          <boxGeometry args={[2.45, 7.24, 0.36]} />
        </mesh>
        <mesh position={[2.35, 3.62, 0]} material={mats.sectorWalls[6]} receiveShadow>
          <boxGeometry args={[2.45, 7.24, 0.36]} />
        </mesh>
        {/* Header bulkhead above elevator door */}
        <mesh position={[0, 5.05, 0]} material={mats.darkSteel} receiveShadow>
          <boxGeometry args={[2.45, 4.38, 0.38]} />
        </mesh>
        {/* Heavy steel door frame surround */}
        <mesh position={[-1.24, 1.45, 0.20]} material={mats.steelTrim}>
          <boxGeometry args={[0.18, 2.95, 0.24]} />
        </mesh>
        <mesh position={[1.24, 1.45, 0.20]} material={mats.steelTrim}>
          <boxGeometry args={[0.18, 2.95, 0.24]} />
        </mesh>
        <mesh position={[0, 2.96, 0.20]} material={mats.steelTrim}>
          <boxGeometry args={[2.66, 0.20, 0.26]} />
        </mesh>

        {/* Illuminated AUFZUG 07 · ETAGE -1 Portal Header (outside facing +Z into arena!) */}
        <mesh position={[0, 3.55, 0.24]}>
          <planeGeometry args={[2.85, 0.72]} />
          <meshBasicMaterial map={screens.elevatorHeader.tex} />
        </mesh>
        {/* Twin crimson beacons flanking header */}
        {[-1.62, 1.62].map((bx, i) => (
          <mesh key={i} position={[bx, 3.55, 0.24]} material={alarmRed ? mats.emissiveRed : mats.emissiveCyan}>
            <cylinderGeometry args={[0.11, 0.11, 0.16, 12]} />
          </mesh>
        ))}

        {/* Animated Riveted Steel `0 | 7` Sliding Doors (blast open in 1.0s in s01!) */}
        <mesh position={[-0.58 - doorSlide, 1.43, 0.04]} material={mats.door0} castShadow>
          <boxGeometry args={[1.15, 2.86, 0.10]} />
        </mesh>
        <mesh position={[0.58 + doorSlide, 1.43, 0.04]} material={mats.door7} castShadow>
          <boxGeometry args={[1.15, 2.86, 0.10]} />
        </mesh>

        {/* === INSIDE AUFZUG 07 CABIN ALCOVE (z = -0.15 .. -3.35 relative to portal, trims cleanly at doorway!) === */}
        <group position={[0, 0, -1.72]}>
          {/* Cabin Floor (trimmed cleanly at z=+1.60 so zero Z-fighting with arena floor!) */}
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.darkSteel} receiveShadow>
            <planeGeometry args={[3.6, 3.16]} />
          </mesh>
          {/* Closed floor maintenance hatch grate (Ep 1 Chekhov callback!) */}
          <mesh position={[0, 0.025, 0.2]} material={mats.steelTrim}>
            <boxGeometry args={[1.25, 0.03, 0.95]} />
          </mesh>
          {/* Cabin warm wood/steel walls (Ep 1 continuity) */}
          <mesh position={[0, 1.65, -1.58]} material={mats.woodWall}>
            <boxGeometry args={[3.6, 3.3, 0.12]} />
          </mesh>
          <mesh position={[-1.78, 1.65, 0]} material={mats.woodWall}>
            <boxGeometry args={[0.12, 3.3, 3.2]} />
          </mesh>
          <mesh position={[1.78, 1.65, 0]} material={mats.woodWall}>
            <boxGeometry args={[0.12, 3.3, 3.2]} />
          </mesh>
          {/* Cabin brass handrails */}
          <mesh position={[-1.65, 0.96, 0]} material={mats.brass}>
            <boxGeometry args={[0.06, 0.06, 2.8]} />
          </mesh>
          <mesh position={[1.65, 0.96, 0]} material={mats.brass}>
            <boxGeometry args={[0.06, 0.06, 2.8]} />
          </mesh>
          {/* Cabin ceiling + recessed crimson strip light */}
          <mesh position={[0, 3.28, 0]} material={mats.ceilingSlate}>
            <boxGeometry args={[3.6, 0.12, 3.2]} />
          </mesh>
          <mesh position={[0, 3.18, 0.4]} material={mats.emissiveRed}>
            <boxGeometry args={[1.8, 0.06, 0.24]} />
          </mesh>
          {/* Inner header strip above door facing -Z (visible inside cabin in s01!) */}
          <mesh position={[0, 2.98, 1.50]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[2.1, 0.52]} />
            <meshBasicMaterial map={screens.elevatorHeader.tex} />
          </mesh>
        </group>
      </group>

      {/* ===================== GOLDEN EXIT VAULT GATE (z = +8.4m, opens in Act 5!) ===================== */}
      <group position={[0, 0, ARENA_RADIUS]} rotation={[0, Math.PI, 0]}>
        {/* Flanking bulkhead walls around 3.2m × 3.2m vault opening */}
        <mesh position={[-2.62, 3.62, 0]} material={mats.sectorWalls[2]} receiveShadow>
          <boxGeometry args={[2.0, 7.24, 0.38]} />
        </mesh>
        <mesh position={[2.62, 3.62, 0]} material={mats.sectorWalls[2]} receiveShadow>
          <boxGeometry args={[2.0, 7.24, 0.38]} />
        </mesh>
        <mesh position={[0, 5.3, 0]} material={mats.darkSteel}>
          <boxGeometry args={[3.4, 3.9, 0.38]} />
        </mesh>

        {/* Illuminated AUSGANG sign right above vault door */}
        <mesh position={[0, 3.55, 0.24]}>
          <planeGeometry args={[3.2, 0.84]} />
          <meshBasicMaterial map={screens.exitSign.tex} />
        </mesh>

        {/* Heavy sliding vault doors */}
        <mesh position={[-0.82 - exitSlide, 1.56, 0.05]} material={mats.steelColumn} castShadow>
          <boxGeometry args={[1.64, 3.12, 0.18]} />
        </mesh>
        <mesh position={[0.82 + exitSlide, 1.56, 0.05]} material={mats.steelColumn} castShadow>
          <boxGeometry args={[1.64, 3.12, 0.18]} />
        </mesh>

        {/* Luminous Golden Exit Vestibule right behind the vault doors! */}
        <group position={[0, 0, -2.5]}>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.whitePanel}>
            <planeGeometry args={[4.2, 4.8]} />
          </mesh>
          <mesh position={[0, 1.85, -2.35]} material={goldMode ? mats.emissiveGold : mats.whitePanel}>
            <planeGeometry args={[4.2, 3.8]} />
          </mesh>
          <mesh position={[-2.05, 1.85, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.whitePanel}>
            <planeGeometry args={[4.8, 3.8]} />
          </mesh>
          <mesh position={[2.05, 1.85, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.whitePanel}>
            <planeGeometry args={[4.8, 3.8]} />
          </mesh>
        </group>
      </group>

      {/* ===================== ALL 8 NUMBERED STEEL TRAP CHAIRS + OVERHEAD GLASS CYLINDERS ===================== */}
      {CHAIR_SPECS.map((spec, idx) => (
        <SteelTrapChair
          key={spec.id}
          spec={spec}
          mats={mats}
          screens={screens}
          cylinderDrop={cylinderDrop}
          clampClose={idx === 7 && !lockedFlags[7] ? clampClose : lockedFlags[idx] ? 1.0 : 0.0}
          alarmRed={alarmRed}
          goldMode={goldMode}
          occupied={occupiedFlags[idx]}
          locked={lockedFlags[idx]}
        />
      ))}
    </group>
  );
};

/**
 * Set 3 — Deserted Observation Control Corridor (Act 5 `s46–s50`, offset at `x = 30m` for clean isolation).
 * Packed with blinking server racks, CCTV wall bank, structural steel ribs, hanging LED bars,
 * and the hero director desk holding Lukas's red `AUFZUG 07 — ERBAUER` dossier!
 */
export const ControlCorridorSet: React.FC<{
  mats: ArenaMats;
  screens: Ep19ScreenPack;
  dossierOpenAmt: number; // 0 = closed red cover visible, 1 = open Lukas photo spread!
}> = ({ mats, screens, dossierOpenAmt }) => {
  return (
    <group position={[30, 0, 0]}>
      {/* Floor & Ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mats.corrFloor} receiveShadow>
        <planeGeometry args={[7.4, 14.0]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.85, 0]} material={mats.ceilingSlate}>
        <planeGeometry args={[7.4, 14.0]} />
      </mesh>

      {/* Stenciled Left, Right & Back Walls */}
      <mesh position={[-3.65, 1.92, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.corrWall} receiveShadow>
        <planeGeometry args={[14.0, 3.85]} />
      </mesh>
      <mesh position={[3.65, 1.92, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.corrWall} receiveShadow>
        <planeGeometry args={[14.0, 3.85]} />
      </mesh>
      <mesh position={[0, 1.92, -6.95]} material={mats.corrWall} receiveShadow>
        <planeGeometry args={[7.4, 3.85]} />
      </mesh>

      {/* Structural steel ceiling ribs + hanging LED light bars */}
      {[-4.8, -2.4, 0.0, 2.4, 4.8].map((rz, idx) => (
        <group key={idx} position={[0, 0, rz]}>
          <mesh position={[-3.48, 1.92, 0]} material={mats.steelColumn}>
            <boxGeometry args={[0.32, 3.85, 0.28]} />
          </mesh>
          <mesh position={[3.48, 1.92, 0]} material={mats.steelColumn}>
            <boxGeometry args={[0.32, 3.85, 0.28]} />
          </mesh>
          <mesh position={[0, 3.68, 0]} material={mats.darkSteel}>
            <boxGeometry args={[7.2, 0.28, 0.28]} />
          </mesh>
          <mesh position={[0, 3.48, 0]} material={mats.emissiveCyan}>
            <boxGeometry args={[3.4, 0.06, 0.14]} />
          </mesh>
        </group>
      ))}

      {/* Dual Blinking Telemetry Server Racks on left & right walls */}
      {[-3.1, 3.1].map((sx, side) =>
        [-4.2, -1.5, 1.4].map((sz, r) => (
          <group key={`${side}-${r}`} position={[sx, 1.25, sz]}>
            <mesh material={mats.darkSteel} castShadow receiveShadow>
              <boxGeometry args={[0.78, 2.5, 1.25]} />
            </mesh>
            {[0.8, 0.4, 0.0, -0.4, -0.8].map((ly, li) => (
              <mesh
                key={li}
                position={[side === 0 ? 0.40 : -0.40, ly, 0]}
                material={(li + r) % 3 === 0 ? mats.emissiveRed : mats.emissiveCyan}
              >
                <boxGeometry args={[0.03, 0.05, 0.92]} />
              </mesh>
            ))}
          </group>
        ))
      )}

      {/* Glowing Back-Wall CCTV Monitor Bank */}
      <group position={[0, 2.25, -6.78]}>
        <mesh position={[-1.45, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[2.55, 1.65, 0.12]} />
        </mesh>
        <mesh position={[-1.45, 0, 0.08]}>
          <planeGeometry args={[2.36, 1.48]} />
          <meshBasicMaterial map={screens.corridorMonA.tex} />
        </mesh>

        <mesh position={[1.45, 0, 0]} material={mats.darkSteel}>
          <boxGeometry args={[2.55, 1.65, 0.12]} />
        </mesh>
        <mesh position={[1.45, 0, 0.08]}>
          <planeGeometry args={[2.36, 1.48]} />
          <meshBasicMaterial map={screens.corridorMonB.tex} />
        </mesh>
      </group>

      {/* ===================== HERO DIRECTOR DESK & RED ERBAUER DOSSIER (z = -2.2m) ===================== */}
      <group position={[0, 0, -2.2]}>
        {/* Steel desk legs & modesty panel */}
        <mesh position={[-1.18, 0.42, 0]} material={mats.steelColumn} castShadow>
          <boxGeometry args={[0.12, 0.84, 1.1]} />
        </mesh>
        <mesh position={[1.18, 0.42, 0]} material={mats.steelColumn} castShadow>
          <boxGeometry args={[0.12, 0.84, 1.1]} />
        </mesh>
        <mesh position={[0, 0.48, -0.42]} material={mats.darkSteel}>
          <boxGeometry args={[2.28, 0.68, 0.08]} />
        </mesh>
        {/* Tabletop (y = 0.86m) */}
        <mesh position={[0, 0.86, 0]} material={mats.deskTop} castShadow receiveShadow>
          <boxGeometry args={[2.65, 0.08, 1.24]} />
        </mesh>
        {/* Glowing desk edge accent */}
        <mesh position={[0, 0.86, 0.63]} material={mats.emissiveCyan}>
          <boxGeometry args={[2.60, 0.03, 0.02]} />
        </mesh>

        {/* Left coffee mug + glowing desk tablet */}
        <mesh position={[-0.95, 0.99, 0.22]} material={mats.coffeeMug} castShadow>
          <cylinderGeometry args={[0.065, 0.06, 0.17, 16]} />
        </mesh>
        <mesh position={[0.96, 0.92, -0.18]} rotation={[-Math.PI / 2, 0, -0.22]} material={mats.darkSteel}>
          <boxGeometry args={[0.42, 0.32, 0.03]} />
        </mesh>
        <mesh position={[0.96, 0.94, -0.18]} rotation={[-Math.PI / 2, 0, -0.22]}>
          <planeGeometry args={[0.36, 0.26]} />
          <meshBasicMaterial map={screens.corridorMonB.tex} />
        </mesh>

        {/* Closed Red Dossier Cover (s46–s48) */}
        {dossierOpenAmt < 0.5 && (
          <group position={[0.0, 0.92, 0.06]} rotation={[0, 0.10, 0]}>
            <mesh material={mats.redFolder} castShadow>
              <boxGeometry args={[0.56, 0.04, 0.72]} />
            </mesh>
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.54, 0.70]} />
              <meshBasicMaterial map={screens.dossierCover.tex} />
            </mesh>
          </group>
        )}

        {/* Open Red Dossier Spread — Lukas Yellow-Hoodie Photo + ER WEISS ES SELBST NICHT MEHR! (s49–s50) */}
        {dossierOpenAmt >= 0.5 && (
          <group position={[0.0, 0.92, 0.06]} rotation={[0, 0.04, 0]}>
            <mesh material={mats.redFolder} castShadow>
              <boxGeometry args={[1.18, 0.03, 0.80]} />
            </mesh>
            <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.14, 0.78]} />
              <meshBasicMaterial map={screens.dossierOpen.tex} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
