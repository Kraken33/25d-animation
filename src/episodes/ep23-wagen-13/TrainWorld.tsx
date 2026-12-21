import React, { useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import type { ScreenBundle23 } from "./screens";

/**
 * Episode 23 — „Steig NIE in den leeren ICE-Wagen 13!“
 * Two cleanly abutting 3D architectural zones (ZERO coplanar floor overlap!):
 *   - Zone A: `Wagen 13` (ICE interior car, z = -5.40 → +3.60, w = 3.30, h = 2.82)
 *   - Zone B: `Übergang` (Corrugated vestibule + sliding Glastür, z = -9.20 → -5.40)
 * Plus moving midnight tunnel exterior walls & cables outside the panoramic windows.
 */

function makeCanvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeatX = 1, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export type TrainWorldMaterials = {
  floorMain: THREE.MeshStandardMaterial;
  floorVestibule: THREE.MeshStandardMaterial;
  wallPanel: THREE.MeshStandardMaterial;
  wallWainscot: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  seatFabric: THREE.MeshStandardMaterial;
  headrest: THREE.MeshStandardMaterial;
  woodTrim: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelBright: THREE.MeshStandardMaterial;
  redBolt: THREE.MeshStandardMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  backpackRed: THREE.MeshStandardMaterial;
  backpackStrap: THREE.MeshStandardMaterial;
  tunnelWall: THREE.MeshStandardMaterial;
  bellows: THREE.MeshStandardMaterial;
  glassPane: THREE.MeshPhysicalMaterial;
  dispose: () => void;
};

export function useTrainMaterials(): TrainWorldMaterials {
  return useMemo(() => {
    const texFloor = makeCanvasTex(512, 512, (ctx) => {
      // Classic ICE dark-slate ribbed carpet with crisp aisle flecks
      ctx.fillStyle = "#1b2433";
      ctx.fillRect(0, 0, 512, 512);
      // Center aisle strip highlight
      ctx.fillStyle = "#25334a";
      ctx.fillRect(156, 0, 200, 512);
      ctx.fillStyle = "#3f577d";
      ctx.fillRect(150, 0, 6, 512);
      ctx.fillRect(356, 0, 6, 512);
      // Subtle carpet speckles & cross-seams
      for (let i = 0; i < 1600; i++) {
        const x = (i * 197) % 512;
        const y = (i * 313) % 512;
        ctx.fillStyle = i % 3 === 0 ? "rgba(150,185,235,0.08)" : "rgba(0,0,0,0.16)";
        ctx.fillRect(x, y, 3, 2);
      }
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 512, 3);
    }, 1, 2.2);

    const texVestFloor = makeCanvasTex(256, 256, (ctx) => {
      ctx.fillStyle = "#20242c";
      ctx.fillRect(0, 0, 256, 256);
      // Diamond tread plate pattern
      ctx.strokeStyle = "rgba(180,195,220,0.16)";
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + 24, y + 22);
          ctx.stroke();
        }
      }
    }, 2, 2);

    const texWall = makeCanvasTex(512, 512, (ctx) => {
      // Cream-slate ICE interior wall panels with seams, rivets & subtle horizontal dado line
      ctx.fillStyle = "#48566b";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#3c485c";
      ctx.fillRect(0, 340, 512, 172);
      // Brushed horizontal grain
      for (let y = 0; y < 512; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.03)";
        ctx.fillRect(0, y, 512, 2);
      }
      // Vertical panel joints
      ctx.fillStyle = "#1d2533";
      for (let x = 0; x < 512; x += 128) ctx.fillRect(x, 0, 4, 512);
      // Crimson ICE pinstripe accent along wainscot
      ctx.fillStyle = "#b82839";
      ctx.fillRect(0, 332, 512, 12);
      ctx.fillStyle = "#dce6f5";
      ctx.fillRect(0, 326, 512, 6);
    }, 2, 1);

    const texSeat = makeCanvasTex(256, 256, (ctx) => {
      ctx.fillStyle = "#1f4785";
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        for (let x = 0; x < 256; x += 16) {
          ctx.fillStyle = (x + y) % 32 === 0 ? "rgba(130,185,255,0.14)" : "rgba(10,20,45,0.16)";
          ctx.fillRect(x, y, 10, 6);
        }
      }
    }, 1, 1);

    const texTunnel = makeCanvasTex(512, 256, (ctx) => {
      ctx.fillStyle = "#080c14";
      ctx.fillRect(0, 0, 512, 256);
      // Concrete tunnel ribs & passing cyan cable conduits
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = "#151f30";
        ctx.fillRect(x, 0, 14, 256);
        ctx.fillStyle = "#0e1522";
        ctx.fillRect(x + 14, 0, 6, 256);
      }
      // Horizontal cable trays + faint marker lights
      ctx.fillStyle = "#1f324d";
      ctx.fillRect(0, 82, 512, 8);
      ctx.fillRect(0, 164, 512, 6);
      ctx.fillStyle = "#3ca8ff";
      ctx.fillRect(34, 72, 28, 7);
      ctx.fillRect(290, 72, 28, 7);
      ctx.fillStyle = "#ff8547";
      ctx.fillRect(162, 152, 16, 6);
    }, 4, 1);

    const texHazard = makeCanvasTex(256, 64, (ctx) => {
      ctx.fillStyle = "#f2b824";
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = "#14181f";
      for (let x = -64; x < 320; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 4, 64); ctx.lineTo(x - 20, 64);
        ctx.closePath();
        ctx.fill();
      }
    }, 3, 1);

    const texBellows = makeCanvasTex(256, 256, (ctx) => {
      for (let y = 0; y < 256; y += 32) {
        const g = ctx.createLinearGradient(0, y, 0, y + 32);
        g.addColorStop(0, "#10141c");
        g.addColorStop(0.5, "#323a48");
        g.addColorStop(1, "#0b0e14");
        ctx.fillStyle = g;
        ctx.fillRect(0, y, 256, 32);
      }
    }, 3, 1);

    const makeStd = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      applyKlausWorldShader(m);
      return m;
    };

    const mats: TrainWorldMaterials = {
      floorMain: makeStd({ map: texFloor, roughness: 0.92, metalness: 0.05 }),
      floorVestibule: makeStd({ map: texVestFloor, roughness: 0.65, metalness: 0.35 }),
      wallPanel: makeStd({ map: texWall, roughness: 0.72, metalness: 0.14 }),
      wallWainscot: makeStd({ color: "#2d3747", roughness: 0.78, metalness: 0.2 }),
      ceiling: makeStd({ color: "#3d4859", roughness: 0.85, metalness: 0.1 }),
      seatFabric: makeStd({ map: texSeat, roughness: 0.94, metalness: 0.02 }),
      headrest: makeStd({ color: "#cfd8e6", roughness: 0.9, metalness: 0.0 }),
      woodTrim: makeStd({ color: "#6c4b36", roughness: 0.7, metalness: 0.05 }),
      steelDark: makeStd({ color: "#1c2430", roughness: 0.48, metalness: 0.55 }),
      steelBright: makeStd({ color: "#79889e", roughness: 0.38, metalness: 0.68 }),
      redBolt: makeStd({ color: "#d62936", roughness: 0.45, metalness: 0.25, emissive: "#520a10", emissiveIntensity: 0.35 }),
      hazardYellow: makeStd({ map: texHazard, roughness: 0.72, metalness: 0.05 }),
      backpackRed: makeStd({ color: "#cf342e", roughness: 0.82, metalness: 0.04 }),
      backpackStrap: makeStd({ color: "#1f242d", roughness: 0.9, metalness: 0.0 }),
      tunnelWall: makeStd({ map: texTunnel, roughness: 0.95, metalness: 0.05, emissive: "#0d1b30", emissiveIntensity: 0.65 }),
      bellows: makeStd({ map: texBellows, roughness: 0.85, metalness: 0.15 }),
      glassPane: new THREE.MeshPhysicalMaterial({
        color: "#a8cceb",
        transparent: true,
        opacity: 0.28,
        roughness: 0.18,
        metalness: 0.05,
        depthWrite: false,
      }),
      dispose: () => {
        texFloor.dispose();
        texVestFloor.dispose();
        texWall.dispose();
        texSeat.dispose();
        texTunnel.dispose();
        texHazard.dispose();
        texBellows.dispose();
        Object.values(mats).forEach((v) => {
          if (v && typeof (v as THREE.Material).dispose === "function") {
            (v as THREE.Material).dispose();
          }
        });
      },
    };
    return mats;
  }, []);
}

/** One stylized German ICE double-seat unit with white headrest & wood tray trim. */
const IceSeatPair: React.FC<{
  x: number;
  z: number;
  side: -1 | 1; // -1 left side, +1 right side
  mats: TrainWorldMaterials;
}> = ({ x, z, side, mats }) => {
  return (
    <group position={[x, 0, z]}>
      {/* Base pedestal */}
      <mesh position={[0, 0.20, 0]} material={mats.steelDark} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.40, 0.56]} />
      </mesh>
      {/* Cushion */}
      <mesh position={[0, 0.45, 0.04]} material={mats.seatFabric} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.14, 0.58]} />
      </mesh>
      {/* High backrest */}
      <mesh position={[0, 0.86, -0.20]} rotation={[-0.10, 0, 0]} material={mats.seatFabric} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.86, 0.16]} />
      </mesh>
      {/* Crisp white ICE headrest antimacassar (proud +0.025m) */}
      <mesh position={[0, 1.18, -0.10]} rotation={[-0.10, 0, 0]} material={mats.headrest} castShadow>
        <boxGeometry args={[0.88, 0.24, 0.04]} />
      </mesh>
      {/* Outer & aisle armrests */}
      <mesh position={[-side * 0.50, 0.62, 0.02]} material={mats.woodTrim} castShadow>
        <boxGeometry args={[0.08, 0.07, 0.50]} />
      </mesh>
      {/* Wood side seat number wing */}
      <mesh position={[-side * 0.53, 0.92, -0.16]} material={mats.woodTrim}>
        <boxGeometry args={[0.04, 0.52, 0.18]} />
      </mesh>
      {/* Seatback folded table facing rear passengers */}
      <mesh position={[0, 0.72, -0.30]} material={mats.woodTrim}>
        <boxGeometry args={[0.74, 0.36, 0.035]} />
      </mesh>
    </group>
  );
};

/** Iconic slumped red backpack belonging to Felix (stays alone on his empty seat after blackout!). */
const RedBackpackProp: React.FC<{
  position: [number, number, number];
  mats: TrainWorldMaterials;
}> = ({ position, mats }) => {
  return (
    <group position={position} rotation={[0.08, 0.22, -0.06]}>
      <mesh position={[0, 0.23, 0]} material={mats.backpackRed} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.46, 0.22]} />
      </mesh>
      {/* Rounded top cap */}
      <mesh position={[0, 0.47, 0]} material={mats.backpackRed} castShadow>
        <boxGeometry args={[0.32, 0.09, 0.18]} />
      </mesh>
      {/* Front zipper pocket */}
      <mesh position={[0, 0.17, 0.125]} material={mats.backpackRed} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.05]} />
      </mesh>
      {/* Black zipper & handle accents */}
      <mesh position={[0, 0.29, 0.14]} material={mats.backpackStrap}>
        <boxGeometry args={[0.26, 0.025, 0.025]} />
      </mesh>
      <mesh position={[0, 0.54, 0]} material={mats.backpackStrap}>
        <boxGeometry args={[0.14, 0.04, 0.04]} />
      </mesh>
    </group>
  );
};

export const IceTrainSet: React.FC<{
  t: number;
  mats: TrainWorldMaterials;
  screens: ScreenBundle23;
  doorOpen: number;      // 0 = closed, 1 = slid open
  boltUp: number;        // 0 = down/unlocked, 1 = raised/locked
  handleRattle: number;  // 0..1 intensity
  stripColor: string;    // ceiling LED strip color ("#ffe7c4" | "#ff2436" | "#ffffff" | "#181d26")
  stripIntensity: number;
  lockLedColor: string;  // "#ff2838" | "#ffbc2e" | "#2ee87f"
  showSparks: boolean;
  showEchoWave: boolean;
  showBackpack: boolean;
  cardTap: number;       // 0..1 green keycard gliding onto reader
  showCard: boolean;
}> = ({
  t,
  mats,
  screens,
  doorOpen,
  boltUp,
  handleRattle,
  stripColor,
  stripIntensity,
  lockLedColor,
  showSparks,
  showEchoWave,
  showBackpack,
  cardTap,
  showCard,
}) => {
  // Deterministic rushing tunnel offset along Z
  const tunnelOffset = ((t * 15.0) % 8.0);
  const rattleRot = handleRattle > 0 ? Math.sin(t * 58.0) * 0.28 * handleRattle : 0;
  const rattleX = handleRattle > 0 ? Math.sin(t * 47.0 + 1.1) * 0.014 * handleRattle : 0;

  // Deterministic spark particles for s34–s40
  const sparks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        seed: i * 19.7 + 1.3,
        xBase: ((i % 7) - 3) * 0.24,
        speed: 4.5 + (i % 4) * 1.4,
      })),
    [],
  );

  // Seat row Z positions (3 rows facing toward door at -5.4)
  const seatRows = [-2.9, -0.7, 1.5];

  return (
    <group>
      {/* === MOVING EXTERIOR TUNNEL (left & right outside windows) === */}
      <mesh position={[-2.95, 1.35, -3.2 + tunnelOffset * 0.5]} material={mats.tunnelWall}>
        <boxGeometry args={[0.25, 3.8, 22]} />
      </mesh>
      <mesh position={[2.95, 1.35, -3.2 + tunnelOffset * 0.5]} material={mats.tunnelWall}>
        <boxGeometry args={[0.25, 3.8, 22]} />
      </mesh>

      {/* === ZONE A: WAGEN 13 (z: -5.40 → +3.60) === */}
      {/* Floor trimmed strictly at z = -5.40 (ZERO overlap with Zone B!) */}
      <mesh position={[0, 0, -0.90]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMain} receiveShadow>
        <planeGeometry args={[3.30, 9.00]} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 2.82, -0.90]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceiling}>
        <planeGeometry args={[3.30, 9.00]} />
      </mesh>

      {/* Glowing central ceiling strip lamp */}
      <mesh position={[0, 2.79, -0.90]}>
        <boxGeometry args={[0.38, 0.05, 8.40]} />
        <meshStandardMaterial
          color={stripColor}
          emissive={stripColor}
          emissiveIntensity={stripIntensity}
          roughness={0.3}
        />
      </mesh>
      {/* Side warm accent cove strips */}
      <mesh position={[-1.46, 2.48, -0.90]}>
        <boxGeometry args={[0.06, 0.04, 8.50]} />
        <meshStandardMaterial color={stripColor} emissive={stripColor} emissiveIntensity={stripIntensity * 0.45} />
      </mesh>
      <mesh position={[1.46, 2.48, -0.90]}>
        <boxGeometry args={[0.06, 0.04, 8.50]} />
        <meshStandardMaterial color={stripColor} emissive={stripColor} emissiveIntensity={stripIntensity * 0.45} />
      </mesh>

      {/* Left & right panoramic windowed walls */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 1.65, 0, -0.90]}>
          {/* Lower wainscot dado wall */}
          <mesh position={[0, 0.46, 0]} material={mats.wallPanel} receiveShadow castShadow>
            <boxGeometry args={[0.14, 0.92, 9.00]} />
          </mesh>
          {/* Upper header wall above windows */}
          <mesh position={[0, 2.44, 0]} material={mats.wallPanel}>
            <boxGeometry args={[0.14, 0.76, 9.00]} />
          </mesh>
          {/* Structural steel window mullions (dense rhythmic framing!) */}
          {[-4.2, -2.1, 0.0, 2.1, 4.2].map((mz) => (
            <mesh key={mz} position={[-side * 0.03, 1.50, mz]} material={mats.steelDark} castShadow>
              <boxGeometry args={[0.18, 1.24, 0.24]} />
            </mesh>
          ))}
          {/* Tinted glass windows (proud inside mullions, NO z-fighting) */}
          <mesh position={[side * 0.04, 1.50, 0]} material={mats.glassPane}>
            <boxGeometry args={[0.03, 1.12, 8.40]} />
          </mesh>
          {/* Overhead aluminum luggage rack */}
          <mesh position={[-side * 0.34, 2.22, 0]} material={mats.steelBright} castShadow>
            <boxGeometry args={[0.62, 0.05, 8.40]} />
          </mesh>
          <mesh position={[-side * 0.62, 2.27, 0]} material={mats.steelBright}>
            <boxGeometry args={[0.04, 0.06, 8.40]} />
          </mesh>
          {/* Subtle wood side trim below windows */}
          <mesh position={[-side * 0.09, 0.93, 0]} material={mats.woodTrim}>
            <boxGeometry args={[0.06, 0.05, 8.80]} />
          </mesh>
        </group>
      ))}

      {/* Decorative suitcase resting on overhead rack (left side) */}
      <mesh position={[-1.28, 2.38, -2.2]} material={mats.steelDark} castShadow>
        <boxGeometry args={[0.42, 0.28, 0.62]} />
      </mesh>
      <mesh position={[1.28, 2.37, 0.8]} material={mats.woodTrim} castShadow>
        <boxGeometry args={[0.38, 0.25, 0.56]} />
      </mesh>

      {/* Rear bulkhead wall behind camera so reverse angles stay solid */}
      <mesh position={[0, 1.41, 3.60]} material={mats.wallPanel}>
        <boxGeometry args={[3.30, 2.82, 0.16]} />
      </mesh>

      {/* 3 rows of German ICE cobalt-blue seat pairs */}
      {seatRows.map((rz) => (
        <React.Fragment key={rz}>
          <IceSeatPair x={-1.02} z={rz} side={-1} mats={mats} />
          <IceSeatPair x={1.02} z={rz} side={1} mats={mats} />
        </React.Fragment>
      ))}

      {/* Felix's iconic red backpack sitting slumped on row -0.7 left seat! */}
      {showBackpack && <RedBackpackProp position={[-0.95, 0.52, -0.66]} mats={mats} />}

      {/* === PARTITION WALL AT z = -5.40 (Between Wagen 13 & Übergang) === */}
      <group position={[0, 0, -5.40]}>
        {/* Left structural bulkhead */}
        <mesh position={[-1.12, 1.41, 0]} material={mats.wallPanel} castShadow receiveShadow>
          <boxGeometry args={[1.06, 2.82, 0.18]} />
        </mesh>
        {/* Right structural bulkhead */}
        <mesh position={[1.12, 1.41, 0]} material={mats.wallPanel} castShadow receiveShadow>
          <boxGeometry args={[1.06, 2.82, 0.18]} />
        </mesh>
        {/* Header lintel above Glastür */}
        <mesh position={[0, 2.48, 0]} material={mats.wallPanel} castShadow>
          <boxGeometry args={[1.22, 0.68, 0.18]} />
        </mesh>
        {/* Yellow floor hazard stripe at threshold (proud +0.015m above floor) */}
        <mesh position={[0, 0.015, 0.10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazardYellow}>
          <planeGeometry args={[1.48, 0.24]} />
        </mesh>
        {/* Brushed steel door frame surround */}
        <mesh position={[-0.60, 1.07, 0.02]} material={mats.steelDark}>
          <boxGeometry args={[0.08, 2.16, 0.22]} />
        </mesh>
        <mesh position={[0.60, 1.07, 0.02]} material={mats.steelDark}>
          <boxGeometry args={[0.08, 2.16, 0.22]} />
        </mesh>

        {/* Overhead giant red LED Zuguhr display (`02:14` → `02:19`, proud +0.12m, matte basic = zero glare!) */}
        <mesh position={[0, 2.42, 0.12]} material={mats.steelDark}>
          <boxGeometry args={[1.46, 0.54, 0.06]} />
        </mesh>
        <mesh position={[0, 2.42, 0.16]}>
          <planeGeometry args={[1.38, 0.48]} />
          <meshBasicMaterial map={screens.clockTex} />
        </mesh>

        {/* Door Lock Status Sign right above glass (zero glare!) */}
        <mesh position={[0, 2.02, 0.14]}>
          <planeGeometry args={[0.72, 0.22]} />
          <meshBasicMaterial map={screens.doorSignTex} />
        </mesh>

        {/* Sliding Glastür Twin Leaves — TRUE HOLLOW GLASS FRAME (Brandt clearly visible behind!) */}
        {([-1, 1] as const).map((side) => {
          const slide = doorOpen * 0.56;
          return (
            <group key={side} position={[side * (0.29 + slide) + rattleX * 0.4, 0, -0.02]}>
              {/* Bottom solid kickplate */}
              <mesh position={[0, 0.34, 0]} material={mats.steelDark} castShadow>
                <boxGeometry args={[0.56, 0.68, 0.05]} />
              </mesh>
              {/* Top rail bar */}
              <mesh position={[0, 1.94, 0]} material={mats.steelBright} castShadow>
                <boxGeometry args={[0.56, 0.20, 0.05]} />
              </mesh>
              {/* Left slim stile */}
              <mesh position={[-0.24, 1.26, 0]} material={mats.steelBright} castShadow>
                <boxGeometry args={[0.08, 1.16, 0.05]} />
              </mesh>
              {/* Right slim stile */}
              <mesh position={[0.24, 1.26, 0]} material={mats.steelBright} castShadow>
                <boxGeometry args={[0.08, 1.16, 0.05]} />
              </mesh>
              {/* True translucent lightly frosted glass pane */}
              <mesh position={[0, 1.26, 0]}>
                <planeGeometry args={[0.42, 1.16]} />
                <meshBasicMaterial
                  color="#98c8f5"
                  transparent
                  opacity={0.18}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              {/* Crimson safety stripe across glass */}
              <mesh position={[0, 1.02, 0.032]}>
                <planeGeometry args={[0.46, 0.045]} />
                <meshBasicMaterial color="#e02c3d" />
              </mesh>
            </group>
          );
        })}

        {/* Rattling stainless door handle (right side of right panel edge) */}
        <group position={[0.42 + doorOpen * 0.54, 1.02, 0.07]} rotation={[0, 0, rattleRot]}>
          <mesh material={mats.steelBright}>
            <boxGeometry args={[0.16, 0.045, 0.04]} />
          </mesh>
        </group>

        {/* Eerie crimson soundwave echo rings on frosted glass (s10 Felix mimic!) */}
        {showEchoWave &&
          [0, 1, 2].map((ri) => {
            const ph = ((t * 1.8 + ri * 0.33) % 1);
            return (
              <mesh key={ri} position={[0, 1.38, 0.05]}>
                <ringGeometry args={[0.08 + ph * 0.52, 0.11 + ph * 0.52, 32]} />
                <meshBasicMaterial
                  color="#ff2e43"
                  transparent
                  opacity={(1 - ph) * 0.78}
                  depthWrite={false}
                />
              </mesh>
            );
          })}

        {/* === RIGHT BULKHEAD: RED MANUAL BOLT (`Bolzen`) + CARD READER === */}
        <group position={[0.78, 1.24, 0.13]}>
          {/* Steel housing box */}
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[0.26, 0.42, 0.06]} />
          </mesh>
          {/* Red sliding bolt bar (`boltUp` 0 = low/unlocked, 1 = raised/locked) */}
          <mesh position={[-0.02, -0.07 + boltUp * 0.14, 0.055]} material={mats.redBolt} castShadow>
            <boxGeometry args={[0.08, 0.22, 0.055]} />
          </mesh>
          {/* Lock LED indicator dot */}
          <mesh position={[0.07, 0.14, 0.04]}>
            <circleGeometry args={[0.028, 18]} />
            <meshStandardMaterial
              color={lockLedColor}
              emissive={lockLedColor}
              emissiveIntensity={1.45}
            />
          </mesh>
        </group>

        {/* Card reader right of bolt (`NUR DIENSTKARTE`) */}
        <group position={[1.14, 1.24, 0.13]}>
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[0.22, 0.30, 0.05]} />
          </mesh>
          <mesh position={[0, 0.06, 0.032]}>
            <boxGeometry args={[0.16, 0.06, 0.015]} />
            <meshStandardMaterial
              color={lockLedColor}
              emissive={lockLedColor}
              emissiveIntensity={1.35}
            />
          </mesh>
          {/* Animated green Dienstkarte tapping reader in s31! */}
          {showCard && (
            <mesh
              position={[0.18 * (1 - cardTap), -0.02 + 0.08 * (1 - cardTap), 0.065]}
              rotation={[0, 0, -0.18 * (1 - cardTap)]}
            >
              <boxGeometry args={[0.18, 0.11, 0.012]} />
              <meshStandardMaterial color="#2ee87f" emissive="#128043" emissiveIntensity={0.95} />
            </mesh>
          )}
        </group>
      </group>

      {/* === ZONE B: ÜBERGANG / VESTIBULE (z: -9.20 → -5.40, ZERO overlap!) === */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0, -7.30]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorVestibule} receiveShadow>
          <planeGeometry args={[2.90, 3.80]} />
        </mesh>
        {/* Corrugated rubber bellows walls left/right/ceiling */}
        <mesh position={[-1.42, 1.38, -7.30]} material={mats.bellows} receiveShadow>
          <boxGeometry args={[0.16, 2.76, 3.80]} />
        </mesh>
        <mesh position={[1.42, 1.38, -7.30]} material={mats.bellows} receiveShadow>
          <boxGeometry args={[0.16, 2.76, 3.80]} />
        </mesh>
        <mesh position={[0, 2.76, -7.30]} material={mats.bellows}>
          <boxGeometry args={[2.90, 0.12, 3.80]} />
        </mesh>
        {/* Dark back door beyond vestibule */}
        <mesh position={[0, 1.38, -9.18]} material={mats.steelDark}>
          <boxGeometry args={[2.90, 2.76, 0.14]} />
        </mesh>
        {/* Handrails inside vestibule */}
        <mesh position={[-1.18, 1.05, -7.30]} material={mats.steelBright}>
          <boxGeometry args={[0.05, 0.05, 3.20]} />
        </mesh>
        <mesh position={[1.18, 1.05, -7.30]} material={mats.steelBright}>
          <boxGeometry args={[0.05, 0.05, 3.20]} />
        </mesh>
        {/* Warm amber vestibule bulkhead lamp */}
        <mesh position={[0, 2.66, -7.20]}>
          <boxGeometry args={[0.92, 0.06, 0.24]} />
          <meshStandardMaterial color="#ffbc6b" emissive="#ff9233" emissiveIntensity={1.25} />
        </mesh>

        {/* Deterministic orange/gold sparks bursting past doorway (s34–s40)! */}
        {showSparks &&
          sparks.map((sp, idx) => {
            const ph = (t * sp.speed + sp.seed) % 1;
            const sx = sp.xBase + Math.sin(ph * 6.0 + sp.seed) * 0.55;
            const sy = 0.25 + ph * 1.95;
            const sz = -6.05 + (Math.cos(sp.seed) * 0.35);
            return (
              <mesh key={idx} position={[sx, sy, sz]}>
                <boxGeometry args={[0.04, 0.04, 0.14]} />
                <meshBasicMaterial color={idx % 2 === 0 ? "#ffbe3b" : "#ff681a"} />
              </mesh>
            );
          })}
      </group>
    </group>
  );
};
