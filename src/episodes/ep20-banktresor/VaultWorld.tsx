import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import type { Ep20ScreenPack } from "./screens";
import { GermanPoliceCruiser3D, SportsCoupe3D } from "./GarageCars";

/**
 * Episode 20 ("DER BANKTRESOR: 10 Millionen — 1 Million fehlt") — Densely Detailed 2.5D Sets.
 *
 * ZERO empty gray walls:
 *   1. VaultRoomSet (centered at x=0, z=0):
 *      - Massive 40-ton steel vault door (`z = -5.65`) with spoked golden locking wheel & animated slam
 *      - All 4 walls lined floor-to-ceiling with hundreds of numbered brushed-steel & brass safe-deposit
 *        boxes, structural steel I-beams, yellow-black hazard trim, conduits, CCTV cameras & alarm strobes
 *      - Giant wall LED display (`z = +5.62`) + loose wire up to cheap blinking radio receiver (`RX-01`)
 *      - Heavy steel heist table (`z = +0.55`) with 10 numbered aluminum suitcases (`#01-#10`, #10 empty!),
 *        €500 bill stacks, overhead electric-blue UV inspection lamp, and Nina's scanner terminal
 *      - Recessed steel floor money-drop chute hatch (`GELDSCHACHT`) at `(2.85, 0, -1.65)`
 *   2. ChuteSet (isolated at x=+30, z=0):
 *      - Claustrophobic ribbed steel shaft, dual smoke nozzles, swirling white smoke puffs, red 00:10 LED,
 *        slamming top hatch & unbolting bottom floor doors
 *   3. SunlitGarageSet (isolated at x=-30, z=0):
 *      - Golden-hour sunlit concrete parking garage (`EBENE P1 · AUSFAHRT`), stenciled concrete columns,
 *        yellow bay markings, overhead conduits, open exit arches w/ flashing red-blue police reflections,
 *        and a sleek black 3D getaway sports coupe with animated open trunk packed with 10M real €500 cash!
 */

export const CHUTE_ORIGIN_X = 30;
export const GARAGE_ORIGIN_X = -30;

function mkMat(opts: THREE.MeshStandardMaterialParameters, klaus = true) {
  const m = new THREE.MeshStandardMaterial(opts);
  if (klaus) applyKlausWorldShader(m);
  return m;
}

/** Synchronous procedural safe-deposit box wall texture (brushed steel & brass numbered lockers + dado). */
function makeSafeBoxWallTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  // Base deep steel vault paneling
  ctx.fillStyle = "#263042";
  ctx.fillRect(0, 0, 1024, 1024);

  // Upper header frieze
  ctx.fillStyle = "#18202e";
  ctx.fillRect(0, 0, 1024, 118);
  ctx.fillStyle = "#d4a33a";
  ctx.fillRect(0, 112, 1024, 8);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "900 32px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SCHLIESSFACH-SEKTOR · HOCHSICHERHEIT · ZENTRALBANK", 512, 58);

  // Dense grid of numbered brushed-steel & brass safe-deposit boxes (y = 132..790)
  const cols = 8;
  const rows = 9;
  const padX = 28;
  const startY = 136;
  const cellW = (1024 - padX * 2) / cols;
  const cellH = 72;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = padX + col * cellW + 4;
      const y = startY + r * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;

      const isBrass = (r + col) % 5 === 0;
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      if (isBrass) {
        g.addColorStop(0, "#b8903c");
        g.addColorStop(0.5, "#9c752b");
        g.addColorStop(1, "#70531c");
      } else {
        g.addColorStop(0, "#5e6c82");
        g.addColorStop(0.5, "#465266");
        g.addColorStop(1, "#333d4f");
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = "#141a26";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Tiny recessed handle + twin keyholes
      ctx.fillStyle = "#1e2636";
      ctx.fillRect(x + w - 22, y + h * 0.34, 10, h * 0.32);
      ctx.fillStyle = isBrass ? "#fde68a" : "#cbd5e1";
      ctx.beginPath();
      ctx.arc(x + 18, y + h * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Box number stencil
      ctx.fillStyle = isBrass ? "#1c1508" : "#dce5f2";
      ctx.font = "800 18px monospace";
      ctx.textAlign = "left";
      const boxNo = r * cols + col + 101;
      ctx.fillText(`#${boxNo}`, x + 30, y + h * 0.52);
    }
  }

  // Lower dark armored wainscot dado + yellow-black hazard stripe band (y = 796..1024)
  ctx.fillStyle = "#161d29";
  ctx.fillRect(0, 796, 1024, 228);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 804, 1024, 34);
  ctx.fillStyle = "#111827";
  for (let x = -40; x < 1080; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 804);
    ctx.lineTo(x + 24, 804);
    ctx.lineTo(x + 4, 838);
    ctx.lineTo(x - 20, 838);
    ctx.closePath();
    ctx.fill();
  }

  // Industrial vents & bolts in lower dado
  ctx.fillStyle = "#263144";
  for (let vx = 80; vx < 960; vx += 280) {
    ctx.fillRect(vx, 872, 160, 102);
    ctx.strokeStyle = "#0e131d";
    ctx.lineWidth = 4;
    ctx.strokeRect(vx, 872, 160, 102);
    for (let sy = 888; sy < 964; sy += 16) {
      ctx.fillStyle = "#0f1624";
      ctx.fillRect(vx + 14, sy, 132, 6);
    }
    ctx.fillStyle = "#263144";
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural steel vault floor texture with tile seams and subtle metallic grit. */
function makeVaultFloorTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#2b3545";
  ctx.fillRect(0, 0, 1024, 1024);

  const step = 128;
  for (let y = 0; y < 1024; y += step) {
    for (let x = 0; x < 1024; x += step) {
      const shade = ((x / step + y / step) % 2 === 0) ? "#313c4e" : "#283242";
      ctx.fillStyle = shade;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      ctx.strokeStyle = "#19212e";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
      // Corner steel rivets
      ctx.fillStyle = "#4b5a73";
      ctx.fillRect(x + 10, y + 10, 6, 6);
      ctx.fillRect(x + step - 16, y + 10, 6, 6);
      ctx.fillRect(x + 10, y + step - 16, 6, 6);
      ctx.fillRect(x + step - 16, y + step - 16, 6, 6);
    }
  }

  // Subtle golden perimeter safety lane
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 10;
  ctx.strokeRect(86, 86, 852, 852);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural hazard hatch / steel chute texture. */
function makeHazardHatchTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#262f3d";
  ctx.fillRect(0, 0, 512, 512);

  // Yellow-black hazard border
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#111827";
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i - 480, 512);
    ctx.lineTo(i - 512, 512);
    ctx.closePath();
    ctx.fill();
  }

  // Inner riveted steel plate
  ctx.fillStyle = "#334054";
  ctx.fillRect(46, 46, 420, 420);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 10;
  ctx.strokeRect(46, 46, 420, 420);

  ctx.fillStyle = "#facc15";
  ctx.font = "900 44px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GELDSCHACHT", 256, 218);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "800 30px monospace";
  ctx.fillText("NUR SERVICE", 256, 286);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural sunlit concrete garage floor texture (EBENE P1 + yellow parking bay lines). */
function makeGarageFloorTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#9da5b0";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concrete expansion joints
  ctx.strokeStyle = "#7c8591";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Bold yellow parking bay lines
  ctx.fillStyle = "#facc15";
  ctx.fillRect(140, 120, 22, 780);
  ctx.fillRect(862, 120, 22, 780);
  ctx.fillRect(140, 120, 744, 22);

  // Stenciled P1 bay label
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "900 110px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("P1 · VIP", 512, 860);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural sunlit garage wall/column texture (concrete panels + EBENE P1 yellow stripe). */
function makeGarageWallTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#c4cbd4";
  ctx.fillRect(0, 0, 1024, 1024);

  // Concrete formwork panel seams
  ctx.strokeStyle = "#9aa3b0";
  ctx.lineWidth = 4;
  for (let y = 0; y < 1024; y += 170) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  for (let x = 0; x < 1024; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }

  // Warm amber/yellow parking deck orientation stripe
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 520, 1024, 120);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 640, 1024, 26);

  ctx.fillStyle = "#111827";
  ctx.font = "900 66px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EBENE P1  ·  AUSFAHRT  →", 512, 582);

  // Lower charcoal bumper dado
  ctx.fillStyle = "#5b6472";
  ctx.fillRect(0, 740, 1024, 284);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Synchronous procedural €500 banknote bundle top texture. */
function makeCashStackTex(isReal: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = isReal ? "#b879cc" : "#9c6cb0";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#581c87";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);

  // Crisp Euro bank wrapper band in center
  ctx.fillStyle = isReal ? "#fde68a" : "#e2e8f0";
  ctx.fillRect(102, 0, 52, 128);
  ctx.fillStyle = "#1e293b";
  ctx.font = "900 22px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("500€", 128, 64);

  ctx.fillStyle = "#3b0764";
  ctx.font = "900 32px sans-serif";
  ctx.fillText("500", 52, 64);
  ctx.fillText("500", 204, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural cheap radio receiver front label (`FUNK-MODUL RX-01 · 433 MHz`). */
function makeRadioLabelTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#161a24";
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = "#eab308";
  ctx.fillRect(28, 224, 456, 62);
  ctx.fillStyle = "#111827";
  ctx.font = "900 34px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FUNK-RX · 433 MHz", 256, 255);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 26px monospace";
  ctx.fillText("TIMER-TRIGGER · CH-01", 256, 52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural glowing green AUSFAHRT exit sign texture. */
function makeGarageExitSignTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#bbf7d0";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 58px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AUSFAHRT  →", 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type VaultMaterials = ReturnType<typeof useVaultMaterials>;

export function useVaultMaterials() {
  const mats = useMemo(() => {
    const safeWallTex = makeSafeBoxWallTex();
    const vaultFloorTex = makeVaultFloorTex();
    const hazardHatchTex = makeHazardHatchTex();
    const garageFloorTex = makeGarageFloorTex();
    const garageWallTex = makeGarageWallTex();
    const cashRealTex = makeCashStackTex(true);
    const cashFakeTex = makeCashStackTex(false);
    const radioLabelTex = makeRadioLabelTex();
    const garageExitSignTex = makeGarageExitSignTex();

    return {
      safeWall: mkMat({ map: safeWallTex, roughness: 0.48, metalness: 0.35 }),
      vaultFloor: mkMat({ map: vaultFloorTex, roughness: 0.45, metalness: 0.38 }),
      hazardHatch: mkMat({ map: hazardHatchTex, roughness: 0.48, metalness: 0.42 }),
      garageFloor: mkMat({ map: garageFloorTex, roughness: 0.72, metalness: 0.08 }),
      garageWall: mkMat({ map: garageWallTex, roughness: 0.76, metalness: 0.06 }),
      cashReal: mkMat({ map: cashRealTex, roughness: 0.52, metalness: 0.05 }),
      cashFake: mkMat({ map: cashFakeTex, roughness: 0.58, metalness: 0.02 }),
      radioLabel: new THREE.MeshBasicMaterial({ map: radioLabelTex }),
      garageExitSign: new THREE.MeshBasicMaterial({ map: garageExitSignTex }),

      steelDark: mkMat({ color: "#1c2433", roughness: 0.42, metalness: 0.65 }),
      steelMid: mkMat({ color: "#3b475c", roughness: 0.38, metalness: 0.62 }),
      steelBright: mkMat({ color: "#8c9bb0", roughness: 0.28, metalness: 0.78 }),
      aluminumCase: mkMat({ color: "#aeb8c7", roughness: 0.28, metalness: 0.76 }),
      caseFoam: mkMat({ color: "#131720", roughness: 0.92, metalness: 0.05 }),
      brassGold: mkMat({ color: "#d4a33a", roughness: 0.26, metalness: 0.82 }),
      hazardYellow: mkMat({ color: "#eab308", roughness: 0.45, metalness: 0.22 }),
      pipeCopper: mkMat({ color: "#785038", roughness: 0.42, metalness: 0.58 }),
      concreteDark: mkMat({ color: "#4a5363", roughness: 0.80, metalness: 0.06 }),
      carBody: mkMat({ color: "#283142", roughness: 0.28, metalness: 0.52 }),
      carGlass: mkMat({ color: "#3b5678", roughness: 0.16, metalness: 0.55 }),
      carTire: mkMat({ color: "#14161a", roughness: 0.88, metalness: 0.08 }),
      carRim: mkMat({ color: "#cbd5e1", roughness: 0.24, metalness: 0.85 }),
      backpackMat: mkMat({ color: "#1b202b", roughness: 0.82, metalness: 0.08 }),

      // Emissives calibrated for ACESFilmic (reds <= 1.45 so they stay vivid crimson!)
      alarmRedGlow: new THREE.MeshStandardMaterial({
        color: "#ff2424",
        emissive: "#ff1414",
        emissiveIntensity: 1.42,
        roughness: 0.25,
      }),
      uvBlueGlow: new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        emissive: "#2563eb",
        emissiveIntensity: 1.65,
        roughness: 0.2,
      }),
      warmLampGlow: new THREE.MeshStandardMaterial({
        color: "#fff4d6",
        emissive: "#ffcf70",
        emissiveIntensity: 1.35,
        roughness: 0.2,
      }),
      greenLedGlow: new THREE.MeshStandardMaterial({
        color: "#4ade80",
        emissive: "#22c55e",
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
      policeBlueGlow: new THREE.MeshStandardMaterial({
        color: "#60a5fa",
        emissive: "#2563eb",
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),

      dispose: () => {
        safeWallTex.dispose();
        vaultFloorTex.dispose();
        hazardHatchTex.dispose();
        garageFloorTex.dispose();
        garageWallTex.dispose();
        cashRealTex.dispose();
        cashFakeTex.dispose();
        radioLabelTex.dispose();
        garageExitSignTex.dispose();
      },
    };
  }, []);

  useEffect(() => () => mats.dispose(), [mats]);
  return mats;
}

/** Exact coordinates of all 10 numbered aluminum suitcases on the central steel heist table (y = 0.92). */
export const CASE_SLOTS: { id: number; x: number; z: number; rotY: number }[] = [
  // Back row (z = +0.84, facing -Z toward door/camera)
  { id: 1, x: -1.45, z: 0.84, rotY: 0 },
  { id: 2, x: -0.78, z: 0.84, rotY: 0.03 },
  { id: 3, x: -0.10, z: 0.84, rotY: -0.02 },
  { id: 4, x: 0.58, z: 0.84, rotY: 0.02 },
  { id: 5, x: 1.26, z: 0.84, rotY: -0.03 },
  // Front row (z = +0.24, facing -Z)
  { id: 6, x: -1.45, z: 0.24, rotY: -0.02 },
  { id: 7, x: -0.78, z: 0.24, rotY: 0.02 },
  { id: 8, x: -0.10, z: 0.24, rotY: 0 },
  { id: 9, x: 0.58, z: 0.24, rotY: -0.03 },
  { id: 10, x: 1.26, z: 0.24, rotY: 0.04 }, // Suitcase #10 -> COMPLETELY EMPTY!
];

/** Single detailed aluminum cash suitcase with animated lid, tag, and €500 stacks (empty for #10!). */
const AluminumSuitcase: React.FC<{
  id: number;
  pos: [number, number, number];
  rotY: number;
  openAmt: number;
  isEmpty: boolean;
  isReal?: boolean;
  mats: VaultMaterials;
  tagTex: THREE.CanvasTexture;
}> = ({ pos, rotY, openAmt, isEmpty, isReal = false, mats, tagTex }) => {
  const lidAngle = -openAmt * 1.72; // Opens cleanly backward around +Z hinge
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Lower aluminum shell */}
      <mesh position={[0, 0.065, 0]} material={mats.aluminumCase} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.13, 0.38]} />
      </mesh>
      {/* Inner recessed black foam lining (with subtle stenciled #10 · LEER floor badge if empty!) */}
      <mesh position={[0, 0.122, 0]} material={mats.caseFoam}>
        <boxGeometry args={[0.50, 0.025, 0.32]} />
      </mesh>
      {isEmpty && (
        <mesh position={[0, 0.136, 0]} rotation={[-Math.PI / 2, 0, Math.PI]}>
          <planeGeometry args={[0.34, 0.17]} />
          <meshBasicMaterial map={tagTex} />
        </mesh>
      )}
      {/* Packed €500 cash stacks (ONLY if not empty!) */}
      {!isEmpty && (
        <group position={[0, 0.145, 0]}>
          {[-0.14, 0.0, 0.14].map((bx, i) => (
            <React.Fragment key={i}>
              <mesh position={[bx, 0, -0.075]} material={isReal ? mats.cashReal : mats.cashFake} castShadow>
                <boxGeometry args={[0.12, 0.048, 0.13]} />
              </mesh>
              <mesh position={[bx, 0, 0.075]} material={isReal ? mats.cashReal : mats.cashFake} castShadow>
                <boxGeometry args={[0.12, 0.048, 0.13]} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      )}
      {/* Front handle (lower center) & brass latches */}
      <mesh position={[0, 0.042, -0.204]} material={mats.steelDark}>
        <boxGeometry args={[0.14, 0.026, 0.028]} />
      </mesh>
      <mesh position={[-0.21, 0.11, -0.195]} material={mats.brassGold}>
        <boxGeometry args={[0.044, 0.038, 0.024]} />
      </mesh>
      <mesh position={[0.21, 0.11, -0.195]} material={mats.brassGold}>
        <boxGeometry args={[0.044, 0.038, 0.024]} />
      </mesh>
      {/* Front case number stencil plate (#01..#10), cleanly ABOVE handle & offset proud! */}
      <mesh position={[0, 0.095, -0.198]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.16, 0.072]} />
        <meshBasicMaterial map={tagTex} />
      </mesh>

      {/* Hinged upper aluminum lid */}
      <group position={[0, 0.132, 0.19]} rotation={[lidAngle, 0, 0]}>
        <mesh position={[0, 0.028, -0.19]} material={mats.aluminumCase} castShadow>
          <boxGeometry args={[0.56, 0.052, 0.38]} />
        </mesh>
        {/* Reinforced aluminum ribs on lid */}
        {[-0.16, 0, 0.16].map((rx, i) => (
          <mesh key={i} position={[rx, 0.056, -0.19]} material={mats.steelBright}>
            <boxGeometry args={[0.035, 0.014, 0.36]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * SET 1: High-Security Central Bank Vault (`VaultRoomSet`)
 */
export const VaultRoomSet: React.FC<{
  mats: VaultMaterials;
  screens: Ep20ScreenPack;
  /** 0 = completely closed & locked, 1 = wide open (for the 1-second hook door slam!). */
  doorOpen: number;
  alarmRed: boolean;
  uvActive: boolean;
  strobePulse: number;
  /** Open amount [0..1] for each of the 10 suitcases (#01..#10). */
  caseOpenAmts: number[];
  /** Floor money-drop hatch open amount [0..1] (Act 4). */
  hatchOpen: number;
  /** Show dumped black backpack on table (Act 2 s12+). */
  showDumpedBag: boolean;
  /** Show scattered €500 fake stacks under UV lamp (Act 3). */
  showUvScatter: boolean;
  /** Show hero UV banknote held directly beneath UV inspection lamp (Act 3 s20–s23). */
  showUvHeroBill: boolean;
  /** Blinking radio receiver pulse on top of main LED (Act 3 s26–s27). */
  radioBlink: boolean;
}> = ({
  mats,
  screens,
  doorOpen,
  alarmRed,
  uvActive,
  strobePulse,
  caseOpenAmts,
  hatchOpen,
  showDumpedBag,
  showUvScatter,
  showUvHeroBill,
  radioBlink,
}) => {
  // Swing outward into corridor (+Z -> -Z) so the doorway opens cleanly away from Lukas with ZERO clipping!
  const doorAngle = doorOpen * 1.32;
  const wheelSpin = (1 - doorOpen) * Math.PI * 1.35;

  return (
    <group>
      {/* Main Vault Steel Floor (trimmed cleanly at doorway z = -5.75 so zero Z-fighting with hallway!) */}
      <mesh position={[0, 0, 0.05]} rotation={[-Math.PI / 2, 0, 0]} material={mats.vaultFloor} receiveShadow>
        <planeGeometry args={[12.8, 11.6]} />
      </mesh>

      {/* Bank Corridor Vestibule OUTSIDE the 40-ton Vault Door (z = -5.75..-10.5) so s01 has rich depth! */}
      <group position={[0, 0, -8.15]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.concreteDark} receiveShadow>
          <planeGeometry args={[7.2, 4.8]} />
        </mesh>
        <mesh position={[0, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelDark}>
          <planeGeometry args={[7.2, 4.8]} />
        </mesh>
        <mesh position={[0, 2.3, -2.4]} material={mats.safeWall}>
          <planeGeometry args={[7.2, 4.6]} />
        </mesh>
        <mesh position={[-3.6, 2.3, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.safeWall}>
          <planeGeometry args={[4.8, 4.6]} />
        </mesh>
        <mesh position={[3.6, 2.3, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.safeWall}>
          <planeGeometry args={[4.8, 4.6]} />
        </mesh>
        {/* Corridor warm overhead light bar */}
        <mesh position={[0, 4.45, 0.4]} material={mats.warmLampGlow}>
          <boxGeometry args={[2.8, 0.1, 0.28]} />
        </mesh>
      </group>

      {/* Vault Ceiling with heavy steel cross-trusses & recessed light panels */}
      <mesh position={[0, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelDark}>
        <planeGeometry args={[12.8, 11.8]} />
      </mesh>
      {[-3.6, -1.2, 1.2, 3.6].map((tz, i) => (
        <group key={i} position={[0, 4.98, tz]}>
          <mesh material={mats.steelMid}>
            <boxGeometry args={[12.6, 0.36, 0.28]} />
          </mesh>
          {/* Twin ceiling light tubes */}
          <mesh
            position={[-2.6, -0.2, 0]}
            material={alarmRed && strobePulse > 0.35 ? mats.alarmRedGlow : mats.warmLampGlow}
          >
            <boxGeometry args={[2.4, 0.06, 0.18]} />
          </mesh>
          <mesh
            position={[2.6, -0.2, 0]}
            material={alarmRed && strobePulse > 0.35 ? mats.alarmRedGlow : mats.warmLampGlow}
          >
            <boxGeometry args={[2.4, 0.06, 0.18]} />
          </mesh>
        </group>
      ))}

      {/* Back Wall (z = +5.8): Safe-Deposit Box Panels + Structural I-Beams + Giant LED Display */}
      <mesh position={[0, 2.6, 5.8]} rotation={[0, Math.PI, 0]} material={mats.safeWall} receiveShadow>
        <planeGeometry args={[12.8, 5.2]} />
      </mesh>
      {/* Left Wall (x = -6.4) */}
      <mesh position={[-6.4, 2.6, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.safeWall} receiveShadow>
        <planeGeometry args={[11.6, 5.2]} />
      </mesh>
      {/* Right Wall (x = +6.4) */}
      <mesh position={[6.4, 2.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.safeWall} receiveShadow>
        <planeGeometry args={[11.6, 5.2]} />
      </mesh>
      {/* Front Vault Door Wall flanks (z = -5.75, leaving 2.8m wide x 3.2m tall doorway at center) */}
      <mesh position={[-3.9, 2.6, -5.75]} material={mats.safeWall} receiveShadow>
        <planeGeometry args={[5.0, 5.2]} />
      </mesh>
      <mesh position={[3.9, 2.6, -5.75]} material={mats.safeWall} receiveShadow>
        <planeGeometry args={[5.0, 5.2]} />
      </mesh>
      <mesh position={[0, 4.2, -5.75]} material={mats.steelDark} receiveShadow>
        <planeGeometry args={[2.8, 2.0]} />
      </mesh>

      {/* Structural Steel I-Beam Columns & Vertical Conduits around all 4 walls (zero flat wall expanse!) */}
      {[-5.6, -2.8, 2.8, 5.6].map((cx, i) => (
        <React.Fragment key={`backcol-${i}`}>
          <mesh position={[cx, 2.6, 5.62]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.38, 5.2, 0.34]} />
          </mesh>
          <mesh position={[cx, 2.6, -5.58]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.38, 5.2, 0.34]} />
          </mesh>
        </React.Fragment>
      ))}
      {[-3.4, 0.0, 3.4].map((cz, i) => (
        <React.Fragment key={`sidecol-${i}`}>
          <mesh position={[-6.22, 2.6, cz]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.34, 5.2, 0.38]} />
          </mesh>
          <mesh position={[6.22, 2.6, cz]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.34, 5.2, 0.38]} />
          </mesh>
          {/* Horizontal copper/steel cable conduits along side walls */}
          <mesh position={[-6.24, 4.18, cz]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipeCopper}>
            <cylinderGeometry args={[0.055, 0.055, 3.4, 10]} />
          </mesh>
          <mesh position={[6.24, 4.18, cz]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipeCopper}>
            <cylinderGeometry args={[0.055, 0.055, 3.4, 10]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Corner Rotating Red Alarm Beacons & CCTV Cameras */}
      {[
        [-5.6, 4.55, 5.3],
        [5.6, 4.55, 5.3],
        [-5.6, 4.55, -5.2],
        [5.6, 4.55, -5.2],
      ].map(([bx, by, bz], i) => (
        <group key={`beacon-${i}`} position={[bx, by, bz]}>
          <mesh material={mats.steelDark}>
            <cylinderGeometry args={[0.14, 0.16, 0.12, 12]} />
          </mesh>
          <mesh
            position={[0, -0.14, 0]}
            material={alarmRed ? mats.alarmRedGlow : mats.steelBright}
          >
            <cylinderGeometry args={[0.11, 0.11, 0.22, 14]} />
          </mesh>
        </group>
      ))}

      {/* === 40-TON MASSIVE STEEL VAULT DOOR (z = -5.65) === */}
      {/* Armored door header & TRESOR 01 sign */}
      <mesh position={[0, 3.68, -5.56]} material={mats.steelMid} castShadow>
        <boxGeometry args={[3.35, 0.88, 0.28]} />
      </mesh>
      <mesh position={[0, 3.68, -5.39]}>
        <planeGeometry args={[2.95, 0.68]} />
        <meshBasicMaterial map={screens.vaultHeader.tex} />
      </mesh>
      {/* Massive door jamb pillars */}
      <mesh position={[-1.52, 1.65, -5.62]} material={mats.steelMid} castShadow>
        <boxGeometry args={[0.32, 3.3, 0.56]} />
      </mesh>
      <mesh position={[1.52, 1.65, -5.62]} material={mats.steelMid} castShadow>
        <boxGeometry args={[0.32, 3.3, 0.56]} />
      </mesh>

      {/* Hinged 40-ton Vault Door Leaf (pivots at x = -1.36, z = -5.62, swinging OUTWARD into corridor!) */}
      <group position={[-1.36, 0, -5.62]} rotation={[0, doorAngle, 0]}>
        {/* Main thick steel slab */}
        <mesh position={[1.36, 1.62, 0]} material={mats.steelMid} castShadow receiveShadow>
          <boxGeometry args={[2.72, 3.22, 0.42]} />
        </mesh>
        {/* Outer bevel steel frame & recessed armor plate */}
        <mesh position={[1.36, 1.62, 0.22]} material={mats.steelDark}>
          <boxGeometry args={[2.32, 2.82, 0.04]} />
        </mesh>
        {/* Yellow-black lower hazard trim on vault door */}
        <mesh position={[1.36, 0.28, 0.24]} material={mats.hazardYellow}>
          <boxGeometry args={[2.28, 0.16, 0.03]} />
        </mesh>
        {/* 8 massive chrome locking bolts along door edge */}
        {[0.55, 1.05, 1.55, 2.05, 2.55].map((by, i) => (
          <mesh key={i} position={[2.72, by, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steelBright}>
            <cylinderGeometry args={[0.065, 0.065, 0.22, 12]} />
          </mesh>
        ))}
        {/* Giant Spoked Golden Locking Wheel (interior face, spins tightly as door locks!) */}
        <group position={[1.42, 1.68, 0.32]} rotation={[0, 0, wheelSpin]}>
          {/* Outer brass torus rim */}
          <mesh material={mats.brassGold} castShadow>
            <torusGeometry args={[0.62, 0.068, 12, 28]} />
          </mesh>
          {/* Central hub */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.steelBright}>
            <cylinderGeometry args={[0.16, 0.18, 0.16, 16]} />
          </mesh>
          {/* 6 spokes */}
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <mesh key={s} rotation={[0, 0, (s * Math.PI) / 3]} material={mats.brassGold}>
              <boxGeometry args={[1.2, 0.072, 0.06]} />
            </mesh>
          ))}
        </group>
        {/* Giant brass hinge barrels on left pivot */}
        {[0.65, 2.55].map((hy, i) => (
          <mesh key={i} position={[0, hy, 0.22]} material={mats.brassGold}>
            <cylinderGeometry args={[0.11, 0.11, 0.42, 12]} />
          </mesh>
        ))}
      </group>

      {/* === GIANT WALL LED DISPLAY + CHEAP BLINKING RADIO TRANSMITTER (z = +5.62) === */}
      <group position={[0, 3.05, 5.56]}>
        {/* Heavy armored bezel */}
        <mesh material={mats.steelDark} castShadow>
          <boxGeometry args={[3.42, 1.98, 0.26]} />
        </mesh>
        {/* Glowing LED display face (facing -Z toward vault interior, proud of bezel) */}
        <mesh position={[0, 0, -0.15]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.16, 1.76]} />
          <meshBasicMaterial map={screens.vaultMainLed.tex} />
        </mesh>
        {/* Top warning light strip */}
        <mesh position={[0, 1.05, -0.05]} material={alarmRed ? mats.alarmRedGlow : mats.greenLedGlow}>
          <boxGeometry args={[3.22, 0.08, 0.12]} />
        </mesh>
      </group>

      {/* Flanking Server / Telemetry Racks on Back Wall (dense background behind close-ups!) */}
      {[-3.9, 3.9].map((rx, idx) => (
        <group key={`rack-${idx}`} position={[rx, 1.45, 5.32]}>
          <mesh material={mats.steelDark} castShadow receiveShadow>
            <boxGeometry args={[1.35, 2.9, 0.72]} />
          </mesh>
          <mesh position={[0, 0.35, -0.37]} material={mats.steelMid}>
            <boxGeometry args={[1.12, 2.0, 0.04]} />
          </mesh>
          {[0.95, 0.55, 0.15, -0.25, -0.65].map((ly, j) => (
            <mesh
              key={j}
              position={[-0.35 + (j % 2) * 0.25, ly, -0.40]}
              material={(j + idx) % 2 === 0 ? (alarmRed ? mats.alarmRedGlow : mats.greenLedGlow) : mats.uvBlueGlow}
            >
              <boxGeometry args={[0.14, 0.045, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ACT 3 ANOMALY PROP: Thin Loose Cable + Cheap Blinking Radio Receiver Box (FUNK-MODUL RX-01)! */}
      <group position={[1.42, 4.18, 5.52]}>
        {/* Cable dropping down into LED top housing */}
        <mesh position={[0, -0.22, 0.02]} material={mats.steelDark}>
          <cylinderGeometry args={[0.018, 0.018, 0.45, 8]} />
        </mesh>
        {/* Cheap matte-black plastic radio receiver box slapped onto wall conduit */}
        <mesh material={mats.backpackMat} castShadow>
          <boxGeometry args={[0.38, 0.24, 0.16]} />
        </mesh>
        {/* Front printed receiver label plate (`FUNK-RX · 433 MHz`, facing -Z toward camera) */}
        <mesh position={[0, 0, -0.083]} rotation={[0, Math.PI, 0]} material={mats.radioLabel}>
          <planeGeometry args={[0.34, 0.21]} />
        </mesh>
        {/* Yellow hazard tape strips holding it crudely on the steel beam */}
        <mesh position={[-0.14, 0, -0.085]} material={mats.hazardYellow}>
          <boxGeometry args={[0.045, 0.28, 0.015]} />
        </mesh>
        <mesh position={[0.14, 0, -0.085]} material={mats.hazardYellow}>
          <boxGeometry args={[0.045, 0.28, 0.015]} />
        </mesh>
        {/* Whip antenna sticking up */}
        <mesh position={[0.11, 0.28, 0]} material={mats.steelBright}>
          <cylinderGeometry args={[0.008, 0.01, 0.36, 8]} />
        </mesh>
        {/* Blinking red/cyan RF LED indicator */}
        <mesh position={[-0.04, 0.03, -0.09]} material={radioBlink ? mats.alarmRedGlow : mats.steelDark}>
          <sphereGeometry args={[0.036, 12, 12]} />
        </mesh>
        <mesh position={[0.06, 0.03, -0.09]} material={mats.uvBlueGlow}>
          <sphereGeometry args={[0.024, 10, 10]} />
        </mesh>
      </group>

      {/* === CENTRAL HEAVY STEEL HEIST TABLE + 10 ALUMINUM SUITCASES (z = +0.55) === */}
      <group position={[0, 0, 0.55]}>
        {/* Heavy riveted steel tabletop (4.3m wide x 1.38m deep, top at y = 0.90) */}
        <mesh position={[0, 0.85, 0]} material={mats.steelMid} castShadow receiveShadow>
          <boxGeometry args={[4.35, 0.10, 1.38]} />
        </mesh>
        <mesh position={[0, 0.85, -0.70]} material={mats.hazardYellow}>
          <boxGeometry args={[4.35, 0.035, 0.02]} />
        </mesh>
        {/* 4 sturdy I-beam table legs + lower stretcher shelf */}
        {[
          [-1.95, 0.42, -0.52],
          [1.95, 0.42, -0.52],
          [-1.95, 0.42, 0.52],
          [1.95, 0.42, 0.52],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.14, 0.84, 0.14]} />
          </mesh>
        ))}
        <mesh position={[0, 0.22, 0]} material={mats.steelDark} receiveShadow>
          <boxGeometry args={[3.8, 0.05, 0.95]} />
        </mesh>

        {/* Overhead Suspended Blue UV Inspection Lamp Gantry (y = 4.38 so it NEVER obstructs the wall LED!) */}
        <group position={[0, 4.38, 0]}>
          {/* Twin steel hanger rods to ceiling */}
          <mesh position={[-1.4, 0.42, 0]} material={mats.steelDark}>
            <cylinderGeometry args={[0.025, 0.025, 0.85, 8]} />
          </mesh>
          <mesh position={[1.4, 0.42, 0]} material={mats.steelDark}>
            <cylinderGeometry args={[0.025, 0.025, 0.85, 8]} />
          </mesh>
          {/* Lamp hood */}
          <mesh material={mats.steelDark} castShadow>
            <boxGeometry args={[3.35, 0.14, 0.36]} />
          </mesh>
          {/* Glowing electric-blue UV tube (or cool white before Act 3) */}
          <mesh position={[0, -0.08, 0]} material={uvActive ? mats.uvBlueGlow : mats.warmLampGlow}>
            <boxGeometry args={[3.05, 0.06, 0.18]} />
          </mesh>
        </group>

        {/* Money-Scanner Console at right end of table (x = +1.85) */}
        <group position={[1.86, 0.90, 0.02]} rotation={[0, -0.35, 0]}>
          <mesh position={[0, 0.12, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.42, 0.24, 0.34]} />
          </mesh>
          {/* Tilted scanner screen */}
          <mesh position={[-0.02, 0.32, -0.04]} rotation={[-0.38, Math.PI, 0]}>
            <planeGeometry args={[0.38, 0.28]} />
            <meshBasicMaterial map={screens.scannerTablet.tex} />
          </mesh>
        </group>

        {/* Dumped empty black backpack (Act 2 s12+, detailed open zipper mouth + straps + buckles!) */}
        {showDumpedBag && (
          <group position={[-1.72, 0.99, -0.44]} rotation={[0.14, 0.55, 1.48]}>
            {/* Main backpack body */}
            <mesh material={mats.backpackMat} castShadow>
              <boxGeometry args={[0.32, 0.46, 0.18]} />
            </mesh>
            {/* Open empty zippered front flap & grey interior lining */}
            <mesh position={[0, 0.24, 0.02]} material={mats.steelMid}>
              <boxGeometry args={[0.26, 0.04, 0.14]} />
            </mesh>
            <mesh position={[0, -0.14, 0.10]} material={mats.steelDark}>
              <boxGeometry args={[0.24, 0.16, 0.04]} />
            </mesh>
            {/* Shoulder straps & gleaming chrome buckles */}
            <mesh position={[-0.10, 0.02, -0.11]} material={mats.steelDark}>
              <boxGeometry args={[0.06, 0.36, 0.03]} />
            </mesh>
            <mesh position={[0.10, 0.02, -0.11]} material={mats.steelDark}>
              <boxGeometry args={[0.06, 0.36, 0.03]} />
            </mesh>
            <mesh position={[-0.10, -0.10, -0.125]} material={mats.steelBright}>
              <boxGeometry args={[0.065, 0.04, 0.02]} />
            </mesh>
            <mesh position={[0.10, -0.10, -0.125]} material={mats.steelBright}>
              <boxGeometry args={[0.065, 0.04, 0.02]} />
            </mesh>
          </group>
        )}

        {/* Scattered fake €500 stacks under UV lamp (Act 3 s24–s28) */}
        {showUvScatter && (
          <group position={[0, 0.92, -0.34]}>
            {[
              [-0.95, 0.02, 0.04, 0.35],
              [-0.45, 0.03, -0.06, -0.52],
              [0.12, 0.02, 0.08, 0.78],
              [0.52, 0.04, -0.05, -0.24],
              [-0.18, 0.05, -0.02, 1.1],
            ].map(([sx, sy, sz, rot], i) => (
              <mesh key={i} position={[sx, sy, sz]} rotation={[0, rot, 0]} material={mats.cashFake} castShadow>
                <boxGeometry args={[0.16, 0.035, 0.09]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Hero UV Banknote held aloft by rig-native black-ink paw directly beneath UV lamp (s20–s23)! */}
        {showUvHeroBill && (
          <group position={[-0.35, 1.78, -0.12]} rotation={[0.06, Math.PI - 0.10, 0.04]}>
            <mesh>
              <planeGeometry args={[0.64, 0.32]} />
              <meshBasicMaterial map={screens.uvBanknote.tex} side={THREE.DoubleSide} />
            </mesh>
            {/* Rig-native round black-ink paw (#1d1126, zero wrist/fingers!) gripping lower edge */}
            <mesh position={[0.22, -0.15, 0.025]}>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#1d1126" roughness={0.9} />
            </mesh>
          </group>
        )}
      </group>

      {/* ALL 10 NUMBERED ALUMINUM SUITCASES ON TABLE (y = 0.90) */}
      {CASE_SLOTS.map((slot, idx) => (
        <AluminumSuitcase
          key={slot.id}
          id={slot.id}
          pos={[slot.x, 0.90, slot.z]}
          rotY={slot.rotY}
          openAmt={caseOpenAmts[idx] ?? 0}
          isEmpty={slot.id === 10}
          mats={mats}
          tagTex={screens.caseTags[idx].tex}
        />
      ))}

      {/* Floor Gold-Bar Cart & Armored Crates along Left Wall (grounded foreground/midground depth!) */}
      <group position={[-4.85, 0, 2.2]} rotation={[0, 0.22, 0]}>
        <mesh position={[0, 0.38, 0]} material={mats.steelMid} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.76, 0.82]} />
        </mesh>
        <mesh position={[0, 0.79, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[1.26, 0.06, 0.83]} />
        </mesh>
        {/* Gold bullion bars stacked neatly on vault cart */}
        {[-0.32, 0, 0.32].map((gx, i) => (
          <mesh key={i} position={[gx, 0.90, 0]} material={mats.brassGold} castShadow>
            <boxGeometry args={[0.24, 0.14, 0.44]} />
          </mesh>
        ))}
      </group>

      {/* === FLOOR MONEY-DROP CHUTE HATCH (`GELDSCHACHT` at x = +2.85, z = -1.65) === */}
      <group position={[2.85, 0.025, -1.65]}>
        {/* Outer hazard frame with glowing interior rim */}
        <mesh material={mats.steelDark} receiveShadow>
          <boxGeometry args={[1.52, 0.05, 1.52]} />
        </mesh>
        <mesh position={[0, 0.028, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[1.34, 0.015, 1.34]} />
        </mesh>
        {/* Deep ribbed chute pit interior visible when lid opens */}
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[1.18, 0.05, 1.18]} />
          <meshBasicMaterial color="#07090f" />
        </mesh>
        {/* Hinged heavy steel lid (pivots at z = +0.62, rotated so GELDSCHACHT reads right-side up when open!) */}
        <group position={[0, 0.03, 0.62]} rotation={[hatchOpen * 1.55, 0, 0]}>
          <mesh position={[0, 0.025, -0.62]} rotation={[0, Math.PI, 0]} material={mats.hazardHatch} castShadow>
            <boxGeometry args={[1.26, 0.05, 1.26]} />
          </mesh>
          <mesh position={[0, 0.065, -1.10]} material={mats.steelBright}>
            <boxGeometry args={[0.32, 0.04, 0.05]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * SET 2: Armored Money Chute (`ChuteSet`, isolated at x = +30, z = 0) — Act 4 Finale (s34–s38)
 */
export const ChuteSet: React.FC<{
  mats: VaultMaterials;
  screens: Ep20ScreenPack;
  topHatchOpen: number;
  bottomHatchOpen: number;
  smokeAmt: number;
  t: number;
}> = ({ mats, screens, topHatchOpen, bottomHatchOpen, smokeAmt, t }) => {
  return (
    <group position={[CHUTE_ORIGIN_X, 0, 0]}>
      {/* Ribbed 1.9m x 1.9m vertical steel chute walls (y = 0..4.8) */}
      <mesh position={[0, 2.4, 0.96]} rotation={[0, Math.PI, 0]} material={mats.steelMid} receiveShadow>
        <planeGeometry args={[1.92, 4.8]} />
      </mesh>
      <mesh position={[0, 2.4, -0.96]} material={mats.steelMid} receiveShadow>
        <planeGeometry args={[1.92, 4.8]} />
      </mesh>
      <mesh position={[-0.96, 2.4, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.steelMid} receiveShadow>
        <planeGeometry args={[1.92, 4.8]} />
      </mesh>
      <mesh position={[0.96, 2.4, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.steelMid} receiveShadow>
        <planeGeometry args={[1.92, 4.8]} />
      </mesh>

      {/* Horizontal heavy steel reinforcement ribs & yellow hazard bands */}
      {[0.65, 1.55, 2.45, 3.35, 4.25].map((ry, i) => (
        <React.Fragment key={i}>
          <mesh position={[0, ry, 0.92]} material={i % 2 === 0 ? mats.steelDark : mats.hazardYellow}>
            <boxGeometry args={[1.92, 0.10, 0.08]} />
          </mesh>
          <mesh position={[-0.92, ry, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.08, 0.10, 1.92]} />
          </mesh>
          <mesh position={[0.92, ry, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.08, 0.10, 1.92]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Glowing red bank-vault ceiling cap visible ABOVE open top hatch in s34 (zero dark void!) */}
      <mesh position={[0, 6.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.5, 5.5]} />
        <meshBasicMaterial color="#5c1018" />
      </mesh>
      <mesh position={[0, 6.1, 0]} material={mats.alarmRedGlow}>
        <boxGeometry args={[1.8, 0.08, 0.25]} />
      </mesh>

      {/* Dual side smoke injection nozzles + soft NOINK billowing white smoke plumes (clear of camera & timer!) */}
      {[-0.86, 0.86].map((nx, idx) => (
        <group key={`noz-${idx}`} position={[nx, 1.48, 0.28]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.steelBright}>
            <cylinderGeometry args={[0.075, 0.10, 0.22, 12]} />
          </mesh>
          {smokeAmt > 0.02 &&
            [0, 1, 2, 3, 4].map((k) => {
              const drift = ((t * 1.35 + k * 0.20) % 1.0);
              const dir = idx === 0 ? 1 : -1;
              const sx = dir * (0.14 + drift * 0.56);
              const sy = -0.18 + Math.sin(t * 2.8 + k * 1.4) * 0.14 + drift * 0.28;
              const sz = 0.08 + Math.cos(t * 2.1 + k * 1.1) * 0.18;
              const sc = (0.28 + drift * 0.48) * smokeAmt;
              return (
                <mesh key={k} position={[sx, sy, sz]} scale={[sc, sc, sc]} layers={NOINK}>
                  <sphereGeometry args={[0.36, 14, 14]} />
                  <meshStandardMaterial
                    color="#eef6ff"
                    transparent
                    opacity={Math.max(0.04, (1 - drift * 0.78) * 0.34 * smokeAmt)}
                    roughness={1}
                    depthWrite={false}
                  />
                </mesh>
              );
            })}
        </group>
      ))}

      {/* Red Industrial Chute Countdown Panel on Back Wall (z = +0.88, y = 2.02) */}
      <group position={[0, 2.02, 0.88]}>
        <mesh material={mats.steelDark}>
          <boxGeometry args={[0.92, 0.50, 0.08]} />
        </mesh>
        <mesh position={[0, 0, -0.05]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.84, 0.42]} />
          <meshBasicMaterial map={screens.chuteTimer.tex} />
        </mesh>
      </group>

      {/* Hinged Top Steel Door (y = 4.65, slams shut in s34!) */}
      <group position={[0, 4.65, 0.92]} rotation={[-topHatchOpen * 1.45, 0, 0]}>
        <mesh position={[0, 0, -0.92]} material={mats.hazardHatch}>
          <boxGeometry args={[1.92, 0.12, 1.92]} />
        </mesh>
      </group>

      {/* Split Hydraulic Bottom Trapdoors (y = 0, swing downward into golden light at s38!) */}
      <group position={[-0.94, 0, 0]} rotation={[0, 0, -bottomHatchOpen * 1.35]}>
        <mesh position={[0.47, -0.04, 0]} material={mats.steelDark} receiveShadow>
          <boxGeometry args={[0.94, 0.08, 1.92]} />
        </mesh>
      </group>
      <group position={[0.94, 0, 0]} rotation={[0, 0, bottomHatchOpen * 1.35]}>
        <mesh position={[-0.47, -0.04, 0]} material={mats.steelDark} receiveShadow>
          <boxGeometry args={[0.94, 0.08, 1.92]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * SET 3: Sunlit Underground Parking Garage + Black 3D Sports Getaway Car (`SunlitGarageSet`)
 * Isolated cleanly at x = -30, z = 0 for Act 5 Color-Shock!
 */
export const SunlitGarageSet: React.FC<{
  mats: VaultMaterials;
  screens: Ep20ScreenPack;
  /** Getaway sports car trunk lid open amount [0..1] (swings open in s43 revealing 10M real cash!). */
  trunkOpen: number;
  /** Flashing red-blue police strobe pulse outside the open sunlit garage arches (s46–s50). */
  policePulse: number;
  /** Ceiling escape-chute trapdoor open amount [0..1] (swings wide open as Lukas drops in s39!). */
  chuteDoorOpen?: number;
  /** Landing pad compression [0..1] on impact in s39. */
  padSquash?: number;
  /** Impact dust ring progress [0..1] in s39 (0 = none). */
  landDustP?: number;
}> = ({
  mats,
  trunkOpen,
  policePulse,
  chuteDoorOpen = 1,
  padSquash = 0,
  landDustP = 0,
}) => {
  const redOn = Math.sin(policePulse * Math.PI * 2) > 0;

  return (
    <group position={[GARAGE_ORIGIN_X, 0, 0]}>
      {/* Warm Sunlit Garage Concrete Floor (y = 0) */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.garageFloor} receiveShadow>
        <planeGeometry args={[16.0, 18.0]} />
      </mesh>
      {/* Concrete Garage Ceiling & Structural Beams */}
      <mesh position={[0, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.concreteDark}>
        <planeGeometry args={[16.0, 18.0]} />
      </mesh>
      {[-5.2, -1.6, 2.0, 5.6].map((bz, i) => (
        <mesh key={i} position={[0, 4.35, bz]} material={mats.concreteDark}>
          <boxGeometry args={[16.0, 0.42, 0.36]} />
        </mesh>
      ))}

      {/* Back Concrete Wall (z = -6.8) & Side Walls with EBENE P1 · AUSFAHRT Signage */}
      <mesh position={[0, 2.3, -6.8]} material={mats.garageWall} receiveShadow>
        <planeGeometry args={[16.0, 4.6]} />
      </mesh>
      <mesh position={[-7.8, 2.3, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.garageWall} receiveShadow>
        <planeGeometry args={[18.0, 4.6]} />
      </mesh>
      <mesh position={[7.8, 2.3, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.garageWall} receiveShadow>
        <planeGeometry args={[18.0, 4.6]} />
      </mesh>

      {/* Open Sunlit Exit Arches along Front/Exit Side (z = +7.4) -> Warm Golden Sky & Street Backdrop! */}
      <mesh position={[0, 3.2, 13.8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[26, 12]} />
        <meshBasicMaterial color="#ffe8b0" />
      </mesh>
      {/* Sunlit exterior street asphalt outside the garage exit arches (z = +7.5..14.0) */}
      <mesh position={[0, -0.02, 10.6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.concreteDark} receiveShadow>
        <planeGeometry args={[22, 6.8]} />
      </mesh>

      {/* Heavy Concrete Exit Arch Pillars */}
      {[-5.4, -2.0, 2.0, 5.4].map((px, i) => (
        <group key={`arch-${i}`} position={[px, 2.3, 7.2]}>
          <mesh material={mats.garageWall} castShadow receiveShadow>
            <boxGeometry args={[0.85, 4.6, 0.85]} />
          </mesh>
          <mesh position={[0, -1.25, -0.44]} material={mats.hazardYellow}>
            <boxGeometry args={[0.86, 0.45, 0.04]} />
          </mesh>
        </group>
      ))}
      {/* Glowing Green AUSFAHRT Exit Sign above center exit arch (with crisp readable text!) */}
      <group position={[0, 3.88, 6.8]}>
        <mesh material={mats.steelDark}>
          <boxGeometry args={[2.08, 0.52, 0.14]} />
        </mesh>
        <mesh position={[0, 0, -0.09]} rotation={[0, Math.PI, 0]} material={mats.garageExitSign}>
          <planeGeometry args={[1.96, 0.44]} />
        </mesh>
      </group>

      {/* Overhead Money-Chute Drop Pipe + Animated Open Twin Steel Trapdoors right above Lukas (x = -1.55, z = -1.85) */}
      <group position={[-1.55, 3.85, -1.85]}>
        <mesh material={mats.steelMid} castShadow>
          <boxGeometry args={[1.48, 1.5, 1.48]} />
        </mesh>
        <mesh position={[0, -0.74, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[1.58, 0.12, 1.58]} />
        </mesh>
        {/* Dark chute interior throat */}
        <mesh position={[0, -0.76, 0]}>
          <boxGeometry args={[1.28, 0.06, 1.28]} />
          <meshBasicMaterial color="#090c14" />
        </mesh>
        {/* Swinging left & right hydraulic steel trapdoors */}
        <group position={[-0.68, -0.78, 0]} rotation={[0, 0, -chuteDoorOpen * 1.48]}>
          <mesh position={[0.34, -0.03, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.68, 0.06, 1.36]} />
          </mesh>
        </group>
        <group position={[0.68, -0.78, 0]} rotation={[0, 0, chuteDoorOpen * 1.48]}>
          <mesh position={[-0.34, -0.03, 0]} material={mats.steelDark} castShadow>
            <boxGeometry args={[0.68, 0.06, 1.36]} />
          </mesh>
        </group>
      </group>

      {/* Low-Profile Pre-Staged Tactical Landing Crash Mat beneath Chute Pipe (foreshadows Lukas's escape plan!) */}
      <group position={[-1.55, 0, -1.85]} scale={[1 + padSquash * 0.06, 1 - padSquash * 0.35, 1 + padSquash * 0.06]}>
        <mesh position={[0, 0.09, 0]} material={mats.steelDark} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.18, 1.68]} />
        </mesh>
        <mesh position={[0, 0.185, 0]} material={mats.hazardYellow}>
          <boxGeometry args={[1.58, 0.02, 1.58]} />
        </mesh>
        <mesh position={[0, 0.192, 0]} material={mats.caseFoam} receiveShadow>
          <boxGeometry args={[1.38, 0.02, 1.38]} />
        </mesh>
      </group>

      {/* Soft Expanding NOINK Dust-Burst Ring on Landing Impact (s39) */}
      {landDustP > 0.01 && landDustP < 0.99 && (
        <group position={[-1.55, 0.24, -1.85]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2 + 0.3;
            const r = 0.28 + landDustP * 1.05;
            const sc = (0.24 + landDustP * 0.32) * (1 - landDustP * 0.45);
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * r, 0.06 + landDustP * 0.28, Math.sin(ang) * r]}
                scale={[sc, sc * 0.65, sc]}
                layers={NOINK}
              >
                <sphereGeometry args={[0.35, 10, 10]} />
                <meshBasicMaterial
                  color="#fff8e6"
                  transparent
                  opacity={(1 - landDustP) * 0.28}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Unmistakable Modern German POLIZEI Patrol Sedans Blocking the Sunlit Exit Arches (s46–s50)! */}
      {policePulse > 0.001 && (
        <>
          <GermanPoliceCruiser3D pos={[0.05, 0, 9.65]} rotY={Math.PI * 0.42} redOn={redOn} />
          <GermanPoliceCruiser3D pos={[4.45, 0, 10.65]} rotY={Math.PI * 0.62} redOn={!redOn} />
        </>
      )}

      {/* === SLEEK SCULPTED BLACK/GRAPHITE 3D GETAWAY SPORTS COUPE === */}
      <SportsCoupe3D
        pos={[1.55, 0, -0.45]}
        rotY={-0.34}
        trunkOpen={trunkOpen}
        cashRealMat={mats.cashReal}
        aluminumMat={mats.aluminumCase}
      />
    </group>
  );
};
