import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import type { Ep21ScreenPack } from "./screens";

export type HeistMats = {
  corridorFloor: THREE.MeshStandardMaterial;
  corridorWall: THREE.MeshStandardMaterial;
  woodSlat: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  cabinFloor: THREE.MeshStandardMaterial;
  cabinWalnut: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  lobbyMarble: THREE.MeshStandardMaterial;
  lobbyWall: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  fireRed: THREE.MeshStandardMaterial;
  silverCase: THREE.MeshStandardMaterial;
  leadGray: THREE.MeshStandardMaterial;
  inhalerBlue: THREE.MeshStandardMaterial;
  inhalerWhite: THREE.MeshStandardMaterial;
  inkPaw: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshStandardMaterial;
  ceilingLampWarm: THREE.MeshStandardMaterial;
  ceilingLampRed: THREE.MeshStandardMaterial;
  ceilingLampCool: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  beaconBlue: THREE.MeshStandardMaterial;
  chipGlow: THREE.MeshStandardMaterial;
  smokeMat: THREE.MeshBasicMaterial;
  bgSmokeMat: THREE.MeshBasicMaterial;
  leatherBag: THREE.MeshStandardMaterial;
  woolCoat: THREE.MeshStandardMaterial;
  burgundyCoat: THREE.MeshStandardMaterial;
  sneakerUpper: THREE.MeshStandardMaterial;
  dispose: () => void;
};

/** Synchronous procedural marble/slate tile texture (drawn inside useMemo -> never black in stills!) */
function makeTileTex(base: string, grout: string, grid = 4, accent = "rgba(255,255,255,0.04)"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const step = 512 / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      if ((gx + gy) % 2 === 0) {
        ctx.fillStyle = accent;
        ctx.fillRect(gx * step, gy * step, step, step);
      }
    }
  }
  ctx.strokeStyle = grout;
  ctx.lineWidth = 6;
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
  tex.anisotropy = 8;
  return tex;
}

/** Synchronous procedural luxury ribbed architectural wall texture (never bare flat gray!). */
function makeArchWallTex(topCol: string, dadoCol: string, trimCol: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = topCol;
  ctx.fillRect(0, 0, 1024, 1024);

  // Vertical recessed architectural wall panels
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = x % 256 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.055)";
    ctx.fillRect(x, 0, 128, 720);
    ctx.fillStyle = "rgba(15, 18, 28, 0.42)";
    ctx.fillRect(x, 0, 5, 720);
  }
  // Horizontal frieze seam
  ctx.fillStyle = trimCol;
  ctx.fillRect(0, 165, 1024, 14);
  ctx.fillRect(0, 710, 1024, 24);

  // Lower dark architectural dado/wainscot
  ctx.fillStyle = dadoCol;
  ctx.fillRect(0, 734, 1024, 290);
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(x + 12, 756, 104, 236);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Synchronous procedural elevator door panel with hazard stripe & stenciled digit ("0" / "7" / "L" / "A"). */
function makeDoorTex(label: string, side: "left" | "right", industrial = false): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  if (industrial) {
    grad.addColorStop(0, "#3b424d");
    grad.addColorStop(0.5, "#4d5664");
    grad.addColorStop(1, "#2c313b");
  } else {
    grad.addColorStop(0, "#4f5868");
    grad.addColorStop(0.5, "#6b7688");
    grad.addColorStop(1, "#3f4654");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Smooth brushed metallic sheen (NO 2px horizontal stripes that cause moiré shimmer on moving cameras!)
  const sheen = ctx.createLinearGradient(0, 0, 512, 0);
  sheen.addColorStop(0.0, "rgba(255,255,255,0.0)");
  sheen.addColorStop(0.35, "rgba(255,255,255,0.06)");
  sheen.addColorStop(0.55, "rgba(0,0,0,0.04)");
  sheen.addColorStop(1.0, "rgba(255,255,255,0.02)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 1024);

  // Recessed frame
  ctx.strokeStyle = "rgba(12,16,24,0.68)";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 96, 464, 832);

  // Clean wide solid-gold / hazard trim bands (wider stripes + anti-aliased -> ZERO diagonal moiré shimmer!)
  for (const sy of [12, 944]) {
    ctx.fillStyle = industrial ? "#e5a024" : "#cfa048";
    ctx.fillRect(0, sy, 512, 66);
    if (industrial) {
      ctx.fillStyle = "#1c202a";
      for (let x = -120; x < 640; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, sy + 66);
        ctx.lineTo(x + 56, sy + 66);
        ctx.lineTo(x + 96, sy);
        ctx.lineTo(x + 40, sy);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Elegant brushed-brass horizontal accent bar on passenger Elevator 07 (zero thin-stripe shimmer!)
      ctx.fillStyle = "#222733";
      ctx.fillRect(0, sy, 512, 10);
      ctx.fillRect(0, sy + 56, 512, 10);
    }
  }

  // Giant stenciled number/code
  ctx.fillStyle = industrial ? "rgba(245, 190, 68, 0.85)" : "rgba(240, 206, 120, 0.85)";
  ctx.font = `900 ${industrial ? 220 : 330}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, side === "left" ? 320 : 192, 520);

  // Rubber door edge bumper
  ctx.fillStyle = "#12151e";
  ctx.fillRect(side === "left" ? 494 : 0, 0, 18, 1024);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

/** Stamped lead bar texture: "BLEI · 15 KG" */
function makeLeadBarTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#48505e";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#2b303a";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = "#1b2029";
  ctx.font = "900 72px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BLEI · 5 KG", 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Radial soft smoke puff alpha texture (drawn synchronously inside useMemo). */
function makeSmokePuffTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  g.addColorStop(0, "rgba(235, 226, 220, 0.92)");
  g.addColorStop(0.45, "rgba(205, 194, 188, 0.56)");
  g.addColorStop(0.78, "rgba(165, 155, 152, 0.18)");
  g.addColorStop(1, "rgba(140, 130, 130, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural stitched cognac leather handbag texture. */
function makeLeatherBagTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, "#9c633c");
  g.addColorStop(0.5, "#7c4b2b");
  g.addColorStop(1, "#5c341c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle leather grain pebbles (deterministic!)
  ctx.fillStyle = "rgba(35, 16, 8, 0.14)";
  for (let i = 0; i < 420; i++) {
    const px = ((i * 73) % 500) + 6;
    const py = ((i * 137) % 500) + 6;
    ctx.fillRect(px, py, 5, 3);
  }
  // Upper flap shadow & seam
  ctx.fillStyle = "rgba(24, 10, 4, 0.28)";
  ctx.fillRect(0, 196, 512, 22);
  ctx.fillStyle = "#8d5633";
  ctx.fillRect(0, 0, 512, 196);

  // Golden-tan perimeter stitching + vertical straps
  ctx.strokeStyle = "#e4b97c";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 9]);
  ctx.strokeRect(22, 22, 468, 468);
  ctx.beginPath();
  ctx.moveTo(24, 184);
  ctx.lineTo(488, 184);
  ctx.stroke();
  ctx.setLineDash([]);

  // Vertical accent leather straps
  ctx.fillStyle = "#5b321a";
  ctx.fillRect(110, 0, 32, 512);
  ctx.fillRect(370, 0, 32, 512);
  ctx.strokeStyle = "#d9ad6c";
  ctx.lineWidth = 3;
  ctx.strokeRect(112, 0, 28, 512);
  ctx.strokeRect(372, 0, 28, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural woven wool / cashmere coat fabric texture with seams & buttons. */
function makeFabricTex(base: string, light: string, dark: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal twill weave
  ctx.strokeStyle = light;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 4;
  for (let i = -512; i < 1024; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  // Soft fold shadows & center lapel seam
  const fg = ctx.createLinearGradient(0, 0, 512, 0);
  fg.addColorStop(0.0, "rgba(0,0,0,0.22)");
  fg.addColorStop(0.32, "rgba(255,255,255,0.06)");
  fg.addColorStop(0.50, "rgba(0,0,0,0.26)");
  fg.addColorStop(0.75, "rgba(255,255,255,0.05)");
  fg.addColorStop(1.0, "rgba(0,0,0,0.22)");
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, 512, 512);

  // Tailored seam & pocket flap
  ctx.strokeStyle = dark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  ctx.strokeRect(54, 290, 148, 122);
  ctx.strokeRect(310, 290, 148, 122);

  // Coat buttons
  for (const by of [135, 225, 315]) {
    ctx.fillStyle = "#181d26";
    ctx.beginPath();
    ctx.arc(228, by, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b8c4d6";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural sneaker upper texture with mesh, side stripes & crisp white laces. */
function makeSneakerTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#262f42";
  ctx.fillRect(0, 0, 512, 512);

  // Breathable mesh dots
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let y = 12; y < 512; y += 16) {
    for (let x = 12; x < 512; x += 16) {
      ctx.fillRect(x, y, 5, 5);
    }
  }
  // Sporty diagonal side stripes
  ctx.strokeStyle = "#e8eef7";
  ctx.lineWidth = 22;
  for (const ox of [150, 210, 270]) {
    ctx.beginPath();
    ctx.moveTo(ox, 440);
    ctx.lineTo(ox + 95, 190);
    ctx.stroke();
  }
  // White crisscross laces across tongue area
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  for (let ly = 70; ly <= 230; ly += 40) {
    ctx.beginPath();
    ctx.moveTo(155, ly);
    ctx.lineTo(357, ly + 22);
    ctx.moveTo(357, ly);
    ctx.lineTo(155, ly + 22);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function useHeistMaterials(): HeistMats {
  return useMemo(() => {
    const corrTile = makeTileTex("#525a6c", "#323846", 4);
    const cabTile = makeTileTex("#3e4554", "#232833", 6);
    const lobbyTile = makeTileTex("#e4e9f2", "#aeb9cc", 4, "rgba(42,60,92,0.06)");
    const corrWallTex = makeArchWallTex("#6c625b", "#394052", "#dfa94e");
    const cabinWallTex = makeArchWallTex("#7d5942", "#3e2e24", "#e6b858");
    const lobbyWallTex = makeArchWallTex("#485878", "#2a354d", "#f0c869");
    const leadTex = makeLeadBarTex();
    const smokeTex = makeSmokePuffTex();
    const leatherBagTex = makeLeatherBagTex();
    const woolCoatTex = makeFabricTex("#2d374c", "#4c5c7d", "#181e2c");
    const burgundyCoatTex = makeFabricTex("#962630", "#c2404a", "#581218");
    const sneakerTex = makeSneakerTex();

    const mkWorld = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      applyKlausWorldShader(m);
      return m;
    };

    const corridorFloor = mkWorld({ map: corrTile, roughness: 0.68, metalness: 0.1 });
    const corridorWall = mkWorld({ map: corrWallTex, roughness: 0.8, metalness: 0.06 });
    const woodSlat = mkWorld({ color: "#6e4b32", roughness: 0.76, metalness: 0.06 });
    const brushedSteel = mkWorld({ color: "#909bab", roughness: 0.38, metalness: 0.58 });
    const darkSteel = mkWorld({ color: "#363e4f", roughness: 0.48, metalness: 0.44 });
    const cabinFloor = mkWorld({ map: cabTile, roughness: 0.74, metalness: 0.12 });
    const cabinWalnut = mkWorld({ map: cabinWallTex, roughness: 0.74, metalness: 0.08 });
    const brass = mkWorld({ color: "#deb152", roughness: 0.32, metalness: 0.68 });
    const lobbyMarble = mkWorld({ map: lobbyTile, roughness: 0.45, metalness: 0.14 });
    const lobbyWall = mkWorld({ map: lobbyWallTex, roughness: 0.72, metalness: 0.1 });
    const asphalt = mkWorld({ color: "#323a4d", roughness: 0.82, metalness: 0.08 });
    const hazardYellow = mkWorld({ color: "#e5a92a", roughness: 0.52, metalness: 0.22 });
    const fireRed = mkWorld({ color: "#c92228", roughness: 0.45, metalness: 0.28 });
    const silverCase = mkWorld({ color: "#c9d4e3", roughness: 0.28, metalness: 0.72 });
    const leadGray = mkWorld({ map: leadTex, roughness: 0.65, metalness: 0.45 });
    const inhalerBlue = mkWorld({ color: "#2898ff", roughness: 0.34, metalness: 0.1 });
    const inhalerWhite = mkWorld({ color: "#f0f5fc", roughness: 0.38, metalness: 0.08 });
    const inkPaw = new THREE.MeshStandardMaterial({ color: "#1d1126", roughness: 0.85, metalness: 0.02 });

    const glassPanel = new THREE.MeshStandardMaterial({
      color: "#1c4a6e",
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const ceilingLampWarm = new THREE.MeshStandardMaterial({
      color: "#fff4dc",
      emissive: "#ffe0a3",
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const ceilingLampRed = new THREE.MeshStandardMaterial({
      color: "#ff5a5a",
      emissive: "#ff1414",
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const ceilingLampCool = new THREE.MeshStandardMaterial({
      color: "#e8f6ff",
      emissive: "#b8e4ff",
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const beaconRed = new THREE.MeshStandardMaterial({
      color: "#ff2a2a",
      emissive: "#ff1414",
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const beaconBlue = new THREE.MeshStandardMaterial({
      color: "#3898ff",
      emissive: "#1a75ff",
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const chipGlow = new THREE.MeshStandardMaterial({
      color: "#6ef0ff",
      emissive: "#2cd4ff",
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.4,
    });
    const smokeMat = new THREE.MeshBasicMaterial({
      map: smokeTex,
      color: "#dfd4ce",
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bgSmokeMat = new THREE.MeshBasicMaterial({
      map: smokeTex,
      color: "#dfd6d2",
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const leatherBag = mkWorld({ map: leatherBagTex, roughness: 0.52, metalness: 0.12 });
    const woolCoat = mkWorld({ map: woolCoatTex, roughness: 0.86, metalness: 0.04 });
    const burgundyCoat = mkWorld({ map: burgundyCoatTex, roughness: 0.84, metalness: 0.04 });
    const sneakerUpper = mkWorld({ map: sneakerTex, roughness: 0.72, metalness: 0.06 });

    return {
      corridorFloor, corridorWall, woodSlat, brushedSteel, darkSteel,
      cabinFloor, cabinWalnut, brass, lobbyMarble, lobbyWall, asphalt,
      hazardYellow, fireRed, silverCase, leadGray, inhalerBlue, inhalerWhite,
      inkPaw, glassPanel, ceilingLampWarm, ceilingLampRed, ceilingLampCool,
      beaconRed, beaconBlue, chipGlow, smokeMat, bgSmokeMat,
      leatherBag, woolCoat, burgundyCoat, sneakerUpper,
      dispose: () => {
        [
          corrTile, cabTile, lobbyTile, corrWallTex, cabinWallTex, lobbyWallTex,
          leadTex, smokeTex, leatherBagTex, woolCoatTex, burgundyCoatTex, sneakerTex,
        ].forEach((x) => x.dispose());
        [
          corridorFloor, corridorWall, woodSlat, brushedSteel, darkSteel,
          cabinFloor, cabinWalnut, brass, lobbyMarble, lobbyWall, asphalt,
          hazardYellow, fireRed, silverCase, leadGray, inhalerBlue, inhalerWhite,
          inkPaw, glassPanel, ceilingLampWarm, ceilingLampRed, ceilingLampCool,
          beaconRed, beaconBlue, chipGlow, smokeMat, bgSmokeMat,
          leatherBag, woolCoat, burgundyCoat, sneakerUpper,
        ].forEach((m) => m.dispose());
      },
    };
  }, []);
}

/** Deterministic billowing smoke puff cluster (zero Math.random -> zero Remotion worker flicker!). */
export const SmokeCloudCluster: React.FC<{
  position: [number, number, number];
  t: number;
  mats: HeistMats;
  count?: number;
  spreadX?: number;
  spreadY?: number;
  spreadZ?: number;
  scaleBase?: number;
  tint?: string;
  dense?: boolean;
}> = ({
  position,
  t,
  mats,
  count = 14,
  spreadX = 1.4,
  spreadY = 1.6,
  spreadZ = 1.2,
  scaleBase = 1.15,
  dense = false,
}) => {
  const puffs = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const h = (k: number) => {
        const v = Math.sin((i + 1) * 91.7 + k * 217.3) * 43758.5453;
        return v - Math.floor(v);
      };
      return {
        ox: (h(1) - 0.5) * spreadX,
        oy: h(2) * spreadY,
        oz: (h(3) - 0.5) * spreadZ,
        sp: 0.35 + h(4) * 0.55,
        ph: h(5) * Math.PI * 2,
        sc: scaleBase * (0.72 + h(6) * 0.65),
      };
    });
  }, [count, spreadX, spreadY, spreadZ, scaleBase]);

  return (
    <group position={position}>
      {puffs.map((pf, i) => {
        const driftY = ((pf.oy + t * pf.sp * 0.42) % Math.max(0.5, spreadY + 0.45));
        const swayX = pf.ox + Math.sin(t * 0.9 + pf.ph) * 0.24;
        const swayZ = pf.oz + Math.cos(t * 0.75 + pf.ph) * 0.18;
        const breathe = pf.sc * (0.88 + 0.16 * Math.sin(t * 1.4 + pf.ph));
        return (
          <mesh
            key={i}
            position={[swayX, driftY, swayZ]}
            rotation={[0, (i % 2 === 0 ? 0.18 : -0.18) + Math.sin(t * 0.3 + pf.ph) * 0.25, t * 0.12 * (i % 2 === 0 ? 1 : -1)]}
            material={dense ? mats.bgSmokeMat : mats.smokeMat}
            layers={NOINK}
          >
            <planeGeometry args={[breathe, breathe]} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * 40th-Floor Tech-Summit Corridor + Elevator 07 (Jammed Gap!) + Neighboring LASTENAUFZUG (Right).
 * Supports Act 1 (hook + smoke pouring into jammed door gap), Act 2 (clothes tossed into hallway),
 * Act 3 (gas-masked thief grabs ONLY silver briefcase and enters LASTENAUFZUG), and Act 4 (s31 smoke canister flash).
 */
export const Corridor40HeistSet: React.FC<{
  visible: boolean;
  mats: HeistMats;
  screens: Ep21ScreenPack;
  elev07DoorOpen: number;   // 0 = shut, 0.16 = jammed briefcase-wide gap (~32cm), 1 = full open
  freightDoorOpen: number;  // 0 = shut, 1 = wide open (neighboring LASTENAUFZUG at x = +3.35)
  beaconPulse: number;
  t: number;
  smokeIntensity?: number;
}> = ({
  visible,
  mats,
  screens,
  elev07DoorOpen,
  freightDoorOpen,
  beaconPulse,
  t,
  smokeIntensity = 1.0,
}) => {
  const doorMats = useMemo(() => {
    const tex0 = makeDoorTex("0", "left", false);
    const tex7 = makeDoorTex("7", "right", false);
    const texL = makeDoorTex("L", "left", true);
    const texA = makeDoorTex("A", "right", true);
    const mk = (map: THREE.CanvasTexture) => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.48 });
      applyKlausWorldShader(m);
      return m;
    };
    return {
      tex0, tex7, texL, texA,
      mat0: mk(tex0), mat7: mk(tex7), matL: mk(texL), matA: mk(texA),
    };
  }, []);

  useEffect(() => {
    return () => {
      doorMats.tex0.dispose();
      doorMats.tex7.dispose();
      doorMats.texL.dispose();
      doorMats.texA.dispose();
      doorMats.mat0.dispose();
      doorMats.mat7.dispose();
      doorMats.matL.dispose();
      doorMats.matA.dispose();
    };
  }, [doorMats]);

  if (!visible) return null;

  const slide07 = elev07DoorOpen * 1.12;
  const slideFr = freightDoorOpen * 1.02;
  const bScale = 1.0 + beaconPulse * 0.16;

  return (
    <group>
      {/* === 1. INTERIOR ELEVATOR 07 VESTIBULE (z = 0.0 to +4.2, clean threshold!) === */}
      <mesh position={[0, 0, 2.10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[4.4, 4.2]} />
      </mesh>
      <mesh position={[0, 3.60, 2.10]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[4.4, 4.2]} />
      </mesh>
      <mesh position={[-2.14, 1.80, 2.10]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.60, 4.2]} />
      </mesh>
      <mesh position={[2.14, 1.80, 2.10]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.60, 4.2]} />
      </mesh>
      <mesh position={[-1.96, 0.96, 2.10]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.0, 12]} />
      </mesh>
      <mesh position={[1.96, 0.96, 2.10]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.0, 12]} />
      </mesh>

      {/* === 2. MAIN ELEVATOR BANK BULKHEAD AT z = 0.0 (Spans Elevator 07 @ x=0 AND LASTENAUFZUG @ x=+3.40) === */}
      {/* Left pier of Elevator 07 */}
      <mesh position={[-1.78, 1.80, 0.0]} receiveShadow material={mats.corridorWall} layers={NOINK}>
        <boxGeometry args={[1.48, 3.60, 0.24]} />
      </mesh>
      {/* Center pier between Elevator 07 (x=+1.04) and LASTENAUFZUG (x=+2.44) */}
      <mesh position={[1.74, 1.80, 0.0]} receiveShadow material={mats.corridorWall} layers={NOINK}>
        <boxGeometry args={[1.40, 3.60, 0.24]} />
      </mesh>
      {/* Right pier of LASTENAUFZUG (x=+4.36 to +5.6) */}
      <mesh position={[5.02, 1.80, 0.0]} receiveShadow material={mats.corridorWall} layers={NOINK}>
        <boxGeometry args={[1.32, 3.60, 0.24]} />
      </mesh>
      {/* Overhead lintel above Elevator 07 (trimmed strictly between x=-1.038..+1.038 -> ZERO coplanar Z-fighting with side piers!) */}
      <mesh position={[0, 3.01, 0.0]} receiveShadow material={mats.darkSteel} layers={NOINK}>
        <boxGeometry args={[2.076, 1.18, 0.24]} />
      </mesh>
      {/* Overhead lintel above LASTENAUFZUG (trimmed strictly between x=2.442..4.358 -> ZERO coplanar Z-fighting with piers!) */}
      <mesh position={[3.40, 3.01, 0.0]} receiveShadow material={mats.darkSteel} layers={NOINK}>
        <boxGeometry args={[1.916, 1.18, 0.24]} />
      </mesh>

      {/* Brushed-brass frame around Elevator 07 (clean non-overlapping jambs & proud lintel + NOINK -> ZERO shimmering sawtooth corners!) */}
      {[-0.165, 0.165].map((fz, fi) => {
        const outSign = fz > 0 ? 1 : -1;
        return (
          <React.Fragment key={`ef-${fi}`}>
            <mesh position={[-1.06, 1.18, fz]} material={mats.brass} layers={NOINK}>
              <boxGeometry args={[0.09, 2.36, 0.06]} />
            </mesh>
            <mesh position={[1.06, 1.18, fz]} material={mats.brass} layers={NOINK}>
              <boxGeometry args={[0.09, 2.36, 0.06]} />
            </mesh>
            <mesh position={[0, 2.41, fz + outSign * 0.008]} material={mats.brass} layers={NOINK}>
              <boxGeometry args={[2.22, 0.10, 0.065]} />
            </mesh>
          </React.Fragment>
        );
      })}
      {/* Header sign + flanking red fire-alarm strobes on BOTH sides of Elevator 07 lintel (cleanly proud of z=±0.12 bulkhead!) */}
      {[
        { z: 0.17, ry: 0 },
        { z: -0.17, ry: Math.PI },
      ].map((s, si) => (
        <group key={`hdr-${si}`} position={[0, 0, s.z]} rotation={[0, s.ry, 0]}>
          <mesh position={[0, 2.98, 0]} layers={NOINK}>
            <planeGeometry args={[1.96, 0.46]} />
            <meshBasicMaterial map={screens.corridorSign.tex} />
          </mesh>
          <mesh position={[0, 2.60, 0]} layers={NOINK}>
            <planeGeometry args={[0.50, 0.22]} />
            <meshBasicMaterial map={screens.floorStrip.tex} />
          </mesh>
          <mesh position={[-1.14, 2.98, 0.03]} scale={[bScale, bScale, bScale]} material={mats.beaconRed} layers={NOINK}>
            <sphereGeometry args={[0.09, 14, 12]} />
          </mesh>
          <mesh position={[1.14, 2.98, 0.03]} scale={[bScale, bScale, bScale]} material={mats.beaconRed} layers={NOINK}>
            <sphereGeometry args={[0.09, 14, 12]} />
          </mesh>
        </group>
      ))}

      {/* Twin Sliding Doors of AUFZUG 07 (y=1.18, height=2.36 -> cleanly below y=2.42 lintel, ZERO ink-edge shimmer!) */}
      <mesh position={[-0.525 - slide07, 1.18, -0.02]} castShadow receiveShadow material={doorMats.mat0} layers={NOINK}>
        <boxGeometry args={[1.05, 2.36, 0.065]} />
      </mesh>
      <mesh position={[0.525 + slide07, 1.18, -0.02]} castShadow receiveShadow material={doorMats.mat7} layers={NOINK}>
        <boxGeometry args={[1.05, 2.36, 0.065]} />
      </mesh>
      {/* Jammed steel safety wedge bolt mounted cleanly on outer top track (z=-0.095, NEVER clipping sliding door faces!) */}
      {elev07DoorOpen > 0.04 && elev07DoorOpen < 0.45 && (
        <mesh position={[0, 2.34, -0.095]} material={mats.hazardYellow} layers={NOINK}>
          <boxGeometry args={[0.24, 0.075, 0.055]} />
        </mesh>
      )}

      {/* === 3. NEIGHBORING LASTENAUFZUG (Freight Elevator at x = +3.40, z = 0.0) === */}
      {/* Interior freight cabin backing behind doors (z = +0.1 to +2.4) */}
      <mesh position={[3.40, 0, 1.25]} rotation={[-Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[2.1, 2.5]} />
      </mesh>
      <mesh position={[3.40, 1.4, 2.45]} material={mats.darkSteel}>
        <planeGeometry args={[2.2, 2.9]} />
      </mesh>
      <mesh position={[3.40, 2.65, 1.25]} material={mats.ceilingLampWarm}>
        <boxGeometry args={[1.4, 0.06, 0.3]} />
      </mesh>
      {/* Non-shadow fake-GI warm interior bounce inside LASTENAUFZUG (GPU-safe, zero castShadow!) */}
      <pointLight position={[3.40, 2.25, 0.95]} intensity={2.6} color="#ffdfa8" distance={7} decay={2} />
      {/* Industrial yellow-black frame around LASTENAUFZUG facing corridor (-z) — non-overlapping corners! */}
      <mesh position={[2.42, 1.18, -0.165]} material={mats.hazardYellow}>
        <boxGeometry args={[0.09, 2.36, 0.06]} />
      </mesh>
      <mesh position={[4.38, 1.18, -0.165]} material={mats.hazardYellow}>
        <boxGeometry args={[0.09, 2.36, 0.06]} />
      </mesh>
      <mesh position={[3.40, 2.41, -0.175]} material={mats.hazardYellow}>
        <boxGeometry args={[2.06, 0.10, 0.065]} />
      </mesh>
      <mesh position={[3.40, 2.98, -0.17]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.88, 0.44]} />
        <meshBasicMaterial map={screens.freightSign.tex} />
      </mesh>
      {/* Twin sliding industrial doors of LASTENAUFZUG */}
      <mesh position={[2.91 - slideFr, 1.18, -0.02]} castShadow receiveShadow material={doorMats.matL}>
        <boxGeometry args={[0.98, 2.36, 0.065]} />
      </mesh>
      <mesh position={[3.89 + slideFr, 1.18, -0.02]} castShadow receiveShadow material={doorMats.matA}>
        <boxGeometry args={[0.98, 2.36, 0.065]} />
      </mesh>

      {/* Red FEUERALARM pull-station & fire extinguisher cabinet on center pier (x=+1.74, z=-0.16) */}
      <group position={[1.74, 1.38, -0.16]} rotation={[0, Math.PI, 0]}>
        <mesh material={mats.fireRed}>
          <boxGeometry args={[0.38, 0.44, 0.10]} />
        </mesh>
        <mesh position={[0, 0.34, 0.02]}>
          <planeGeometry args={[0.52, 0.22]} />
          <meshBasicMaterial map={screens.fireBoxSign.tex} />
        </mesh>
        <mesh position={[0, 0.56, 0.04]} scale={[bScale, bScale, bScale]} material={mats.beaconRed}>
          <sphereGeometry args={[0.075, 12, 10]} />
        </mesh>
      </group>

      {/* === 4. DENSE 40TH-FLOOR TECH-SUMMIT CORRIDOR (z = 0.0 back to -11.5, x = -2.6 to +5.6) === */}
      <mesh position={[1.50, 0, -5.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.corridorFloor} layers={NOINK}>
        <planeGeometry args={[8.4, 11.5]} />
      </mesh>
      <mesh position={[1.50, 3.60, -5.75]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel} layers={NOINK}>
        <planeGeometry args={[8.4, 11.5]} />
      </mesh>
      {/* Ceiling steel beams, HVAC pipes & red emergency ceiling light bars (ALL layers={NOINK} -> ZERO dashed black ceiling shimmer!) */}
      {[-1.4, -3.6, -5.8, -8.0, -10.0].map((lz, i) => (
        <React.Fragment key={`cl-${i}`}>
          <mesh position={[1.50, 3.50, lz]} material={mats.darkSteel} layers={NOINK}>
            <boxGeometry args={[8.2, 0.16, 0.24]} />
          </mesh>
          <mesh position={[0.0, 3.41, lz]} material={i % 2 === 0 ? mats.ceilingLampRed : mats.ceilingLampWarm} layers={NOINK}>
            <boxGeometry args={[2.1, 0.06, 0.22]} />
          </mesh>
          <mesh position={[3.4, 3.41, lz]} material={mats.ceilingLampWarm} layers={NOINK}>
            <boxGeometry args={[1.6, 0.06, 0.20]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Overhead red fire sprinkler pipe running full length of corridor */}
      <mesh position={[-1.95, 3.30, -5.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.fireRed} layers={NOINK}>
        <cylinderGeometry args={[0.055, 0.055, 11.0, 10]} />
      </mesh>
      <mesh position={[4.85, 3.30, -5.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.fireRed} layers={NOINK}>
        <cylinderGeometry args={[0.055, 0.055, 11.0, 10]} />
      </mesh>

      {/* Left & Right corridor walls with vertical walnut/steel columns & glowing TECH-GIPFEL banners! */}
      <mesh position={[-2.55, 1.80, -5.75]} receiveShadow material={mats.corridorWall} layers={NOINK}>
        <boxGeometry args={[0.16, 3.60, 11.5]} />
      </mesh>
      <mesh position={[5.62, 1.80, -5.75]} receiveShadow material={mats.corridorWall} layers={NOINK}>
        <boxGeometry args={[0.16, 3.60, 11.5]} />
      </mesh>
      {[-1.5, -3.5, -5.5, -7.5, -9.5].map((wz, i) => (
        <React.Fragment key={`col-${i}`}>
          <mesh position={[-2.40, 1.80, wz]} castShadow material={mats.woodSlat} layers={NOINK}>
            <boxGeometry args={[0.16, 3.55, 0.26]} />
          </mesh>
          <mesh position={[5.46, 1.80, wz]} castShadow material={mats.woodSlat} layers={NOINK}>
            <boxGeometry args={[0.16, 3.55, 0.26]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Tall vertical TECH-GIPFEL ETAGE 40 summit banners mounted on corridor walls */}
      {[-2.5, -6.5].map((bz, i) => (
        <mesh key={`bnL-${i}`} position={[-2.43, 1.88, bz]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.02, 2.04]} />
          <meshBasicMaterial map={screens.summitBanner.tex} />
        </mesh>
      ))}
      {[-2.5, -6.5].map((bz, i) => (
        <mesh key={`bnR-${i}`} position={[5.49, 1.88, bz]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.02, 2.04]} />
          <meshBasicMaterial map={screens.summitBanner.tex} />
        </mesh>
      ))}
      {/* Grounded corridor benches & architectural planters */}
      <mesh position={[-1.98, 0.34, -4.4]} castShadow receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[0.64, 0.68, 1.95]} />
      </mesh>
      <mesh position={[4.95, 0.34, -4.4]} castShadow receiveShadow material={mats.darkSteel}>
        <boxGeometry args={[0.64, 0.68, 1.95]} />
      </mesh>

      {/* Back corridor fire-lit glass atrium wall at z = -11.45 (layers={NOINK} + thick non-intersecting mullions -> ZERO shimmer/Z-fighting!) */}
      <mesh position={[1.50, 1.80, -11.45]} layers={NOINK}>
        <planeGeometry args={[8.2, 3.55]} />
        <meshBasicMaterial color="#d85b48" />
      </mesh>
      {/* Chunky non-coplanar horizontal transoms (z=-11.12) & vertical mullions (z=-11.26) — zero intersection flicker! */}
      {[1.15, 2.45].map((my, i) => (
        <mesh key={`wm-${i}`} position={[1.50, my, -11.12]} material={mats.darkSteel} layers={NOINK}>
          <boxGeometry args={[8.2, 0.18, 0.10]} />
        </mesh>
      ))}
      {[-1.5, 0.5, 2.5, 4.5].map((mx, i) => (
        <mesh key={`wv-${i}`} position={[mx, 1.8, -11.26]} material={mats.darkSteel} layers={NOINK}>
          <boxGeometry args={[0.18, 3.6, 0.14]} />
        </mesh>
      ))}

      {/* Dense fire-alarm smoke billowing strictly in the BACKGROUND of the corridor & along ceiling (NEVER obscuring foreground characters!) */}
      {smokeIntensity > 0.05 && (
        <>
          {/* Rich billowing background smoke bank behind the fleeing crowd & approaching thief (z = -5.8..-10.6) */}
          <SmokeCloudCluster position={[0.2, 0.35, -6.0]} t={t + 0.4} mats={mats} count={14} spreadX={5.6} spreadY={2.4} spreadZ={1.4} scaleBase={2.25 * Math.max(0.75, smokeIntensity)} dense />
          <SmokeCloudCluster position={[0.6, 0.55, -7.6]} t={t} mats={mats} count={16} spreadX={6.2} spreadY={2.6} spreadZ={1.8} scaleBase={2.55 * Math.max(0.75, smokeIntensity)} dense />
          <SmokeCloudCluster position={[1.4, 0.70, -9.6]} t={t + 1.9} mats={mats} count={16} spreadX={6.8} spreadY={2.7} spreadZ={2.0} scaleBase={2.75 * Math.max(0.8, smokeIntensity)} dense />
          {/* Upper ceiling smoke canopy drifting high above characters' heads (y = 2.45..3.35) */}
          <SmokeCloudCluster position={[1.0, 2.55, -4.4]} t={t + 0.8} mats={mats} count={12} spreadX={5.4} spreadY={0.75} spreadZ={3.8} scaleBase={1.85 * Math.max(0.7, smokeIntensity)} dense />
          {/* Gentle translucent wisps right at jammed doorway crack */}
          <SmokeCloudCluster position={[0.0, 0.35, 0.15]} t={t + 1.1} mats={mats} count={5} spreadX={0.42} spreadY={1.55} spreadZ={0.55} scaleBase={0.62 * smokeIntensity} />
        </>
      )}
    </group>
  );
};

/**
 * Elevator 07 Cabin Interior (Acts 1–4).
 * Luxury walnut + brushed-steel + brass architectural trim, giant overhead LED weight display,
 * brass plaque "AUFZUG 07 · MAX. 600 KG", rotating red beacon, control console,
 * AND controllable twin front doors at z = +2.25 so we can shoot BOTH inward (toward LED) and outward (toward jammed smoky gap)!
 */
export const HeistCabinSet: React.FC<{
  visible: boolean;
  mats: HeistMats;
  screens: Ep21ScreenPack;
  lightMode: "red" | "warm" | "cool";
  lightFlicker: number;
  beaconAngle: number;
  frontDoorOpen: number; // 0 = slammed shut, 0.16 = jammed narrow gap
  smokeAmt: number;
  t: number;
}> = ({
  visible,
  mats,
  screens,
  lightMode,
  lightFlicker,
  beaconAngle,
  frontDoorOpen,
  smokeAmt,
  t,
}) => {
  const doorMats = useMemo(() => {
    const tex0 = makeDoorTex("0", "left", false);
    const tex7 = makeDoorTex("7", "right", false);
    const mat0 = new THREE.MeshStandardMaterial({ map: tex0, roughness: 0.42, metalness: 0.48 });
    const mat7 = new THREE.MeshStandardMaterial({ map: tex7, roughness: 0.42, metalness: 0.48 });
    applyKlausWorldShader(mat0);
    applyKlausWorldShader(mat7);
    return { tex0, tex7, mat0, mat7 };
  }, []);

  useEffect(() => {
    return () => {
      doorMats.tex0.dispose();
      doorMats.tex7.dispose();
      doorMats.mat0.dispose();
      doorMats.mat7.dispose();
    };
  }, [doorMats]);

  if (!visible) return null;

  const lampMat =
    lightMode === "red"
      ? mats.ceilingLampRed
      : lightMode === "cool"
        ? mats.ceilingLampCool
        : mats.ceilingLampWarm;
  const slide = frontDoorOpen * 1.02;

  return (
    <group>
      {/* Cabin Floor & Ceiling (4.6m × 4.5m, height 3.65m) */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.cabinFloor}>
        <planeGeometry args={[4.6, 4.5]} />
      </mesh>
      <mesh position={[0, 3.65, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[4.6, 4.5]} />
      </mesh>

      {/* Recessed Ceiling Light Grid & Rotating Emergency Beacon */}
      {[-1.1, 0, 1.1].map((lx, i) => (
        <mesh key={`clg-${i}`} position={[lx, 3.59, -0.35]} material={lampMat} scale={[1, 1, Math.max(0.2, lightFlicker)]}>
          <boxGeometry args={[0.72, 0.05, 2.8]} />
        </mesh>
      ))}
      <group position={[0, 3.56, -0.55]} rotation={[0, beaconAngle, 0]}>
        <mesh material={mats.darkSteel}>
          <cylinderGeometry args={[0.16, 0.19, 0.14, 14]} />
        </mesh>
        <mesh position={[0, -0.10, 0]} material={lightMode === "red" ? mats.beaconRed : mats.brushedSteel}>
          <cylinderGeometry args={[0.11, 0.12, 0.14, 14]} />
        </mesh>
      </group>

      {/* Back Wall (z = -2.25) & Side Walls (x = ±2.30) — Walnut Architectural Panels + Steel Mullions + Brass Rails */}
      <mesh position={[0, 1.825, -2.25]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[4.6, 3.65, 0.14]} />
      </mesh>
      <mesh position={[-2.30, 1.825, 0]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.65, 4.5]} />
      </mesh>
      <mesh position={[2.30, 1.825, 0]} receiveShadow material={mats.cabinWalnut}>
        <boxGeometry args={[0.14, 3.65, 4.5]} />
      </mesh>

      {/* Vertical brushed-steel architectural mullions on all 3 interior walls (zero flat wall expanse!) */}
      {[-1.65, -0.82, 0.82, 1.65].map((mx, i) => (
        <mesh key={`bm-${i}`} position={[mx, 1.82, -2.16]} material={mats.brushedSteel}>
          <boxGeometry args={[0.07, 3.58, 0.06]} />
        </mesh>
      ))}
      {[-1.4, -0.45, 0.50, 1.45].map((mz, i) => (
        <React.Fragment key={`sm-${i}`}>
          <mesh position={[-2.20, 1.82, mz]} material={mats.brushedSteel}>
            <boxGeometry args={[0.06, 3.58, 0.07]} />
          </mesh>
          <mesh position={[2.20, 1.82, mz]} material={mats.brushedSteel}>
            <boxGeometry args={[0.06, 3.58, 0.07]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Brass handrails around back and side walls */}
      <mesh position={[0, 0.96, -2.08]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.3, 12]} />
      </mesh>
      <mesh position={[-2.12, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.1, 12]} />
      </mesh>
      <mesh position={[2.12, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.032, 0.032, 4.1, 12]} />
      </mesh>

      {/* Right-Wall Control Panel & Emergency Speaker Console (x = +2.18, y = 1.68 cleanly ABOVE y=0.96 handrail!) */}
      <group position={[2.18, 1.68, 1.15]}>
        <mesh material={mats.darkSteel}>
          <boxGeometry args={[0.08, 1.18, 0.46]} />
        </mesh>
        {/* Glowing floor number strip on console */}
        <mesh position={[-0.05, 0.42, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.34, 0.16]} />
          <meshBasicMaterial map={screens.floorStrip.tex} />
        </mesh>
        {/* Illuminated button matrix */}
        {[-0.10, 0.0, 0.10].map((bz, bi) =>
          [0.14, 0.02, -0.10, -0.22].map((by, bj) => (
            <mesh key={`btn-${bi}-${bj}`} position={[-0.05, by, bz]} material={bi === 1 && bj === 3 ? mats.beaconRed : mats.brass}>
              <cylinderGeometry args={[0.024, 0.024, 0.03, 10]} />
            </mesh>
          )),
        )}
        {/* Radio / Intercom speaker panel */}
        <mesh position={[-0.05, -0.40, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.34, 0.24]} />
          <meshBasicMaterial map={screens.radioScreen.tex} />
        </mesh>
      </group>

      {/* === GIANT DIEGETIC OVERHEAD LED SCREEN + BRASS PLAQUE ON BACK WALL (z = -2.11) === */}
      {/* Steel housing behind LED */}
      <mesh position={[0, 2.74, -2.14]} material={mats.darkSteel}>
        <boxGeometry args={[2.06, 1.24, 0.12]} />
      </mesh>
      {/* Main Weight / Status LED Display */}
      <mesh position={[0, 2.74, -2.07]}>
        <planeGeometry args={[1.92, 1.14]} />
        <meshBasicMaterial map={screens.mainLed.tex} />
      </mesh>
      {/* Brass Plaque directly beneath LED ("AUFZUG 07 · MAX. 600 KG") */}
      <mesh position={[0, 1.96, -2.12]} material={mats.brass}>
        <boxGeometry args={[1.44, 0.44, 0.05]} />
      </mesh>
      <mesh position={[0, 1.96, -2.085]}>
        <planeGeometry args={[1.38, 0.39]} />
        <meshBasicMaterial map={screens.brassPlaque.tex} />
      </mesh>

      {/* === FRONT DOORWAY BULKHEAD AT z = +2.25 (trimmed flush between x=-1.018..+1.018 -> ZERO Z-fighting!) === */}
      <mesh position={[-1.66, 1.825, 2.25]} material={mats.darkSteel}>
        <boxGeometry args={[1.28, 3.65, 0.20]} />
      </mesh>
      <mesh position={[1.66, 1.825, 2.25]} material={mats.darkSteel}>
        <boxGeometry args={[1.28, 3.65, 0.20]} />
      </mesh>
      <mesh position={[0, 3.04, 2.25]} material={mats.darkSteel}>
        <boxGeometry args={[2.036, 1.22, 0.20]} />
      </mesh>
      {/* Brass front doorframe (non-overlapping corners!) */}
      <mesh position={[-1.04, 1.19, 2.12]} material={mats.brass}>
        <boxGeometry args={[0.08, 2.38, 0.06]} />
      </mesh>
      <mesh position={[1.04, 1.19, 2.12]} material={mats.brass}>
        <boxGeometry args={[0.08, 2.38, 0.06]} />
      </mesh>
      <mesh position={[0, 2.43, 2.112]} material={mats.brass}>
        <boxGeometry args={[2.16, 0.09, 0.065]} />
      </mesh>
      {/* Floor strip above front door inside cabin */}
      <mesh position={[0, 2.74, 2.13]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.62, 0.28]} />
        <meshBasicMaterial map={screens.floorStrip.tex} />
      </mesh>
      {/* Front sliding brushed-steel doors (z = +2.28) */}
      <mesh position={[-0.515 - slide, 1.21, 2.28]} material={doorMats.mat0}>
        <boxGeometry args={[1.03, 2.40, 0.07]} />
      </mesh>
      <mesh position={[0.515 + slide, 1.21, 2.28]} material={doorMats.mat7}>
        <boxGeometry args={[1.03, 2.40, 0.07]} />
      </mesh>
      {/* Glowing fire-lit smoky corridor backdrop visible THROUGH the jammed narrow door gap! */}
      {frontDoorOpen > 0.02 && (
        <group position={[0, 1.4, 3.45]}>
          <mesh rotation={[0, Math.PI, 0]} material={mats.ceilingLampRed}>
            <planeGeometry args={[3.4, 3.2]} />
          </mesh>
          <SmokeCloudCluster position={[0, -0.9, -0.75]} t={t} mats={mats} count={10} spreadX={1.2} spreadY={2.0} spreadZ={0.9} scaleBase={1.15} />
        </group>
      )}

      {/* Light smoke wisps drifting overhead inside cabin without obscuring faces */}
      {smokeAmt > 0.05 && (
        <SmokeCloudCluster position={[0, 2.20, 0.85]} t={t * 0.9} mats={mats} count={5} spreadX={2.6} spreadY={0.9} spreadZ={2.0} scaleBase={0.75 * smokeAmt} />
      )}
    </group>
  );
};

/**
 * Grand Ground-Floor Glass-Front Skyscraper Lobby (Act 5: s32–s43).
 * Soaring marble floor, architectural columns, glowing reception desk, Elevator 07 bank at back (z=+4.2),
 * towering steel-mullioned glass curtain wall at z=-4.2 looking onto wet night street plaza
 * lit by alternating German Police BLUE/RED emergency strobes!
 */
export const GrandLobbySet: React.FC<{
  visible: boolean;
  mats: HeistMats;
  screens: Ep21ScreenPack;
  elevDoorOpen: number;
  policeFlashPhase: number;
}> = ({ visible, mats, screens, elevDoorOpen, policeFlashPhase }) => {
  if (!visible) return null;

  const slide = elevDoorOpen * 1.02;
  const blueOn = Math.sin(policeFlashPhase * 9.0) > 0;

  return (
    <group>
      {/* Grand Marble Lobby Floor (z = -4.2 to +4.8, cleanly trimmed before exterior asphalt!) */}
      <mesh position={[0, 0, 0.30]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.lobbyMarble}>
        <planeGeometry args={[12.0, 9.0]} />
      </mesh>
      {/* Exterior Night Wet Asphalt Plaza beyond glass front (z = -4.2 to -16.0, ZERO overlap!) */}
      <mesh position={[0, -0.02, -10.10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.asphalt}>
        <planeGeometry args={[20.0, 11.8]} />
      </mesh>
      {/* Double-height coffered ceiling */}
      <mesh position={[0, 5.20, 0.30]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel}>
        <planeGeometry args={[12.0, 9.0]} />
      </mesh>
      {/* Warm architectural chandelier light bars */}
      {[-2.2, 0, 2.2].map((lx, i) => (
        <mesh key={`lc-${i}`} position={[lx, 5.10, 0.2]} material={mats.ceilingLampWarm}>
          <boxGeometry args={[0.38, 0.08, 6.4]} />
        </mesh>
      ))}

      {/* Side Lobby Walls & Tall Architectural Marble/Brass Columns */}
      <mesh position={[-5.9, 2.6, 0.3]} receiveShadow material={mats.lobbyWall}>
        <boxGeometry args={[0.2, 5.2, 9.0]} />
      </mesh>
      <mesh position={[5.9, 2.6, 0.3]} receiveShadow material={mats.lobbyWall}>
        <boxGeometry args={[0.2, 5.2, 9.0]} />
      </mesh>
      {[-3.4, 3.4].map((cx, ci) =>
        [-2.2, 1.4].map((cz, cj) => (
          <group key={`lcol-${ci}-${cj}`} position={[cx, 2.6, cz]}>
            <mesh castShadow receiveShadow material={mats.lobbyWall}>
              <boxGeometry args={[0.62, 5.2, 0.62]} />
            </mesh>
            <mesh position={[0, -2.4, 0]} material={mats.brass}>
              <boxGeometry args={[0.72, 0.36, 0.72]} />
            </mesh>
            <mesh position={[0, 2.4, 0]} material={mats.brass}>
              <boxGeometry args={[0.72, 0.36, 0.72]} />
            </mesh>
          </group>
        )),
      )}

      {/* Back Lobby Wall with Elevator 07 Opening (z = +4.40) */}
      <mesh position={[-3.5, 2.6, 4.40]} receiveShadow material={mats.lobbyWall}>
        <boxGeometry args={[4.9, 5.2, 0.25]} />
      </mesh>
      <mesh position={[3.5, 2.6, 4.40]} receiveShadow material={mats.lobbyWall}>
        <boxGeometry args={[4.9, 5.2, 0.25]} />
      </mesh>
      <mesh position={[0, 3.85, 4.40]} receiveShadow material={mats.lobbyWall}>
        <boxGeometry args={[2.2, 2.7, 0.25]} />
      </mesh>
      {/* Brass Elevator 07 frame & doors in Lobby */}
      <mesh position={[-1.08, 1.24, 4.24]} material={mats.brass}>
        <boxGeometry args={[0.10, 2.50, 0.08]} />
      </mesh>
      <mesh position={[1.08, 1.24, 4.24]} material={mats.brass}>
        <boxGeometry args={[0.10, 2.50, 0.08]} />
      </mesh>
      <mesh position={[0, 2.52, 4.24]} material={mats.brass}>
        <boxGeometry args={[2.26, 0.12, 0.08]} />
      </mesh>
      <mesh position={[0, 3.12, 4.23]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.10, 0.50]} />
        <meshBasicMaterial map={screens.lobbySign.tex} />
      </mesh>
      <mesh position={[-0.52 - slide, 1.24, 4.38]} material={mats.brushedSteel}>
        <boxGeometry args={[1.04, 2.46, 0.08]} />
      </mesh>
      <mesh position={[0.52 + slide, 1.24, 4.38]} material={mats.brushedSteel}>
        <boxGeometry args={[1.04, 2.46, 0.08]} />
      </mesh>

      {/* Sleek Reception Desk on Right Midground (x = +2.65, z = -0.6) */}
      <group position={[2.65, 0, -0.6]}>
        <mesh position={[0, 0.54, 0]} castShadow receiveShadow material={mats.darkSteel}>
          <boxGeometry args={[1.9, 1.08, 0.82]} />
        </mesh>
        <mesh position={[0, 1.09, 0]} material={mats.brass}>
          <boxGeometry args={[1.96, 0.06, 0.88]} />
        </mesh>
        <mesh position={[0, 1.34, 0.05]} material={mats.ceilingLampCool}>
          <boxGeometry args={[0.58, 0.36, 0.04]} />
        </mesh>
      </group>

      {/* === TOWERING GLASS CURTAIN WALL FRONT AT z = -4.20 === */}
      <mesh position={[0, 2.6, -4.20]} material={mats.glassPanel}>
        <planeGeometry args={[11.6, 5.1]} />
      </mesh>
      {/* Steel mullions across glass front */}
      {[-4.2, -2.1, 0, 2.1, 4.2].map((mx, i) => (
        <mesh key={`gm-${i}`} position={[mx, 2.6, -4.16]} material={mats.darkSteel}>
          <boxGeometry args={[0.11, 5.2, 0.12]} />
        </mesh>
      ))}
      {[1.3, 2.75, 4.15].map((my, i) => (
        <mesh key={`gh-${i}`} position={[0, my, -4.16]} material={mats.darkSteel}>
          <boxGeometry args={[11.8, 0.10, 0.12]} />
        </mesh>
      ))}

      {/* === EXTERIOR NIGHT CITY SKYLINE & FLASHING GERMAN POLICE PATROL CARS (z = -7.8..-14.5) === */}
      {/* Dark dusk-navy sky backdrop (readable architectural silhouettes, never pitch-black!) */}
      <mesh position={[0, 5.5, -15.8]}>
        <planeGeometry args={[28, 15]} />
        <meshBasicMaterial color="#16223b" />
      </mesh>
      {/* Distant illuminated skyscraper silhouettes */}
      {[
        { x: -6.5, h: 9.5, w: 2.8, z: -14.2 },
        { x: -2.4, h: 11.2, w: 3.0, z: -14.5 },
        { x: 2.6, h: 10.4, w: 2.8, z: -14.3 },
        { x: 6.8, h: 8.8, w: 2.6, z: -14.0 },
      ].map((b, i) => (
        <mesh key={`sky-${i}`} position={[b.x, b.h / 2, b.z]} material={mats.darkSteel}>
          <boxGeometry args={[b.w, b.h, 1.2]} />
        </mesh>
      ))}

      {/* Stylized German POLIZEI Patrol Cars parked diagonally outside glass front with flashing lightbars! */}
      {[
        { x: -2.4, z: -8.6, ry: 0.34 },
        { x: 2.8, z: -9.0, ry: -0.42 },
      ].map((car, ci) => (
        <group key={`pcar-${ci}`} position={[car.x, 0, car.z]} rotation={[0, car.ry, 0]}>
          {/* Lower silver-blue body */}
          <mesh position={[0, 0.56, 0]} castShadow material={mats.brushedSteel}>
            <boxGeometry args={[3.4, 0.72, 1.56]} />
          </mesh>
          {/* Upper cabin */}
          <mesh position={[0.1, 1.12, 0]} material={mats.darkSteel}>
            <boxGeometry args={[1.85, 0.56, 1.42]} />
          </mesh>
          {/* Neon blue POLIZEI side stripe */}
          <mesh position={[0, 0.62, 0.79]} material={mats.beaconBlue}>
            <boxGeometry args={[3.2, 0.14, 0.03]} />
          </mesh>
          {/* Flashing Blue/Red Roof Lightbar */}
          <mesh position={[0.1, 1.48, -0.34]} material={blueOn ? mats.beaconBlue : mats.beaconRed}>
            <boxGeometry args={[0.26, 0.16, 0.44]} />
          </mesh>
          <mesh position={[0.1, 1.48, 0.34]} material={blueOn ? mats.beaconRed : mats.beaconBlue}>
            <boxGeometry args={[0.26, 0.16, 0.44]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Hero Prop #1: Heavy Sealed 15 KG Silver Briefcase.
 * Supports closed state (Acts 1-3, red tamper-seal LED) AND open lid reveal (Act 5 s40:
 * stacked stamped "BLEI · 5 KG" lead bars + blinking emerald "GPS AKTIV" tracker module!).
 */
export const SilverBriefcase3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
  screens?: Ep21ScreenPack;
  openAmt?: number; // 0 = sealed shut, 1 = wide open revealing lead bars + GPS
}> = ({ position, rotation = [0, 0, 0], scale = 1, mats, screens, openAmt = 0 }) => {
  const lidAngle = -openAmt * 1.65;
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Lower aluminum-titanium shell */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow material={mats.silverCase}>
        <boxGeometry args={[0.64, 0.16, 0.44]} />
      </mesh>
      {/* Dark metallic reinforced corner guards */}
      {[-0.31, 0.31].map((cx, i) =>
        [-0.21, 0.21].map((cz, j) => (
          <mesh key={`cg-${i}-${j}`} position={[cx, 0.09, cz]} material={mats.darkSteel}>
            <boxGeometry args={[0.06, 0.18, 0.06]} />
          </mesh>
        )),
      )}
      {/* Chrome carry handle */}
      <mesh position={[0, 0.11, 0.25]} material={mats.darkSteel}>
        <boxGeometry args={[0.22, 0.04, 0.07]} />
      </mesh>
      {/* Dual chrome security latches + glowing red tamper-seal LED */}
      <mesh position={[-0.18, 0.16, 0.225]} material={mats.brass}>
        <boxGeometry args={[0.07, 0.06, 0.03]} />
      </mesh>
      <mesh position={[0.18, 0.16, 0.225]} material={mats.brass}>
        <boxGeometry args={[0.07, 0.06, 0.03]} />
      </mesh>
      <mesh position={[0, 0.16, 0.228]} material={openAmt > 0.2 ? mats.chipGlow : mats.beaconRed}>
        <sphereGeometry args={[0.018, 10, 10]} />
      </mesh>

      {/* Interior Payload (visible when openAmt > 0.05): 3 heavy gray BLEI 5 KG lead bars + blinking GPS module! */}
      {openAmt > 0.05 && (
        <group position={[0, 0.12, 0]}>
          {/* Dark foam tray */}
          <mesh position={[0, -0.02, 0]} material={mats.darkSteel}>
            <boxGeometry args={[0.58, 0.06, 0.38]} />
          </mesh>
          {/* 3 stamped Lead Bars (3 × 5 KG = 15 KG!) */}
          {[-0.17, 0.0, 0.17].map((bx, i) => (
            <mesh key={`lead-${i}`} position={[bx, 0.035, -0.05]} castShadow material={mats.leadGray}>
              <boxGeometry args={[0.145, 0.085, 0.22]} />
            </mesh>
          ))}
          {/* Blinking GPS-PEILSENDER module front-right */}
          <group position={[0.10, 0.045, 0.11]}>
            <mesh material={mats.darkSteel}>
              <boxGeometry args={[0.24, 0.06, 0.11]} />
            </mesh>
            {screens && (
              <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.21, 0.095]} />
                <meshBasicMaterial map={screens.gpsModule.tex} />
              </mesh>
            )}
          </group>
        </group>
      )}

      {/* Hinged Upper Lid (pivots cleanly at z = -0.22) */}
      <group position={[0, 0.16, -0.22]} rotation={[lidAngle, 0, 0]}>
        <mesh position={[0, 0.04, 0.22]} castShadow material={mats.silverCase}>
          <boxGeometry args={[0.64, 0.08, 0.44]} />
        </mesh>
        {/* Decorative ribs on lid */}
        {[-0.18, 0, 0.18].map((rx, i) => (
          <mesh key={`rib-${i}`} position={[rx, 0.084, 0.22]} material={mats.brushedSteel}>
            <boxGeometry args={[0.045, 0.015, 0.36]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * Hero Prop #2: Signature Twist Prop — Blue & White Medical Asthma-Spray!
 * Uses rig-native round black-ink circle paw (#1d1126, zero realistic fingers/wrists per AGENTS.md!).
 * Supports unscrewing cap (`capOpen`: 0..1) and dropping the gleaming 3g microchip (`chipDrop`: 0..1).
 */
export const AsthmaInhaler3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
  capOpen?: number;
  chipDrop?: number;
  showPaw?: boolean;
}> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  mats,
  capOpen = 0,
  chipDrop = 0,
  showPaw = false,
}) => {
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Vertical blue plastic inhaler body */}
      <mesh position={[0, 0.12, 0]} castShadow material={mats.inhalerBlue}>
        <cylinderGeometry args={[0.075, 0.078, 0.34, 18]} />
      </mesh>
      {/* Metallic silver pressurized canister sticking slightly out top */}
      <mesh position={[0, 0.32, 0]} material={mats.silverCase}>
        <cylinderGeometry args={[0.058, 0.058, 0.12, 16]} />
      </mesh>
      {/* White angled mouthpiece boot at bottom-front */}
      <mesh position={[0, -0.02, 0.075]} rotation={[0.35, 0, 0]} castShadow material={mats.inhalerWhite}>
        <boxGeometry args={[0.135, 0.12, 0.18]} />
      </mesh>
      {/* Twist-off concealed compartment cap on bottom/front (rotates & pulls away cleanly on capOpen!) */}
      <group
        position={[0, -0.055 - capOpen * 0.16, 0.165 + capOpen * 0.14]}
        rotation={[0.35, capOpen * Math.PI * 2.2, capOpen * 0.4]}
      >
        <mesh castShadow material={mats.inhalerBlue}>
          <boxGeometry args={[0.148, 0.13, 0.075]} />
        </mesh>
        <mesh position={[0, 0, 0.04]} material={mats.brass}>
          <boxGeometry args={[0.09, 0.025, 0.015]} />
        </mesh>
      </group>

      {/* Hidden Glowing 3g Quantum Microchip emerging from the hollow cap! */}
      {(capOpen > 0.25 || chipDrop > 0.01) && (
        <group
          position={[0, -0.06 - chipDrop * 0.34, 0.15 + chipDrop * 0.06]}
          rotation={[chipDrop * 1.4, chipDrop * 2.8, 0.3]}
        >
          <mesh material={mats.darkSteel}>
            <boxGeometry args={[0.075, 0.014, 0.075]} />
          </mesh>
          <mesh position={[0, 0.009, 0]} material={mats.chipGlow}>
            <boxGeometry args={[0.048, 0.008, 0.048]} />
          </mesh>
          {/* Gold connector pins around chip */}
          {[-0.028, 0, 0.028].map((px, i) => (
            <React.Fragment key={`pin-${i}`}>
              <mesh position={[px, 0, 0.042]} material={mats.brass}>
                <boxGeometry args={[0.010, 0.008, 0.016]} />
              </mesh>
              <mesh position={[px, 0, -0.042]} material={mats.brass}>
                <boxGeometry args={[0.010, 0.008, 0.016]} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      )}

      {/* Legacy showPaw flag intentionally disabled — macro shots use RigMatched2DHand matching our 2D Bézier character! */}
      {showPaw && null}
    </group>
  );
};

/**
 * Rig-Matched 2D Bézier Hand + Suit Sleeve Card for Macro Shots (`s35`, `s36`):
 * Drawn synchronously with the EXACT same skin tone (`#f5cca6`), bespoke navy suit sleeve (`#28416b`),
 * crisp white shirt cuff, and `#1d1126` ink outline weight as `drawArmNode` in `modernChar.ts`!
 */
export const RigMatched2DHand: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  variant: "grip" | "palm_up";
  sleeveColor?: string;
  skinColor?: string;
  flipX?: boolean;
}> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  variant,
  sleeveColor = "#28416b",
  skinColor = "#f5cca6",
  flipX = false,
}) => {
  const { tex, mat } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    if (flipX) {
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const INK = "#1d1126";

    if (variant === "palm_up") {
      // Forearm in bespoke navy suit sleeve entering cleanly from left edge -> white cuff -> open cupped 2D hand!
      // 1. Suit sleeve
      ctx.fillStyle = sleeveColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(8, 224);
      ctx.lineTo(192, 238);
      ctx.lineTo(188, 342);
      ctx.bezierCurveTo(118, 356, 52, 354, 8, 344);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White dress shirt cuff strip
      ctx.fillStyle = "#eef2f8";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(184, 240);
      ctx.lineTo(222, 244);
      ctx.lineTo(218, 336);
      ctx.lineTo(180, 338);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold cufflink button
      ctx.fillStyle = "#deb152";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(154, 314, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2. Sculpted open cupped 2D hand (identical silhouette vocabulary to `drawArmNode`!)
      ctx.fillStyle = skinColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(216, 250);
      // Slight upward thumb curve on top
      ctx.bezierCurveTo(246, 232, 286, 224, 304, 238);
      ctx.bezierCurveTo(314, 248, 304, 268, 282, 272);
      // Open flat/cupped palm extending cleanly to the right to catch the 3g chip
      ctx.lineTo(424, 266);
      ctx.bezierCurveTo(458, 268, 464, 304, 434, 322);
      ctx.bezierCurveTo(392, 344, 306, 354, 214, 334);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle inner palm crease (same INNER_INK feel as modernChar.ts)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(276, 276);
      ctx.bezierCurveTo(318, 294, 368, 296, 404, 290);
      ctx.stroke();
    } else {
      // Gripping 2D hand + bespoke suit sleeve (matches `drawArmNode` 1:1!)
      // 1. Suit sleeve entering from left
      ctx.fillStyle = sleeveColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(8, 206);
      ctx.lineTo(206, 214);
      ctx.lineTo(202, 324);
      ctx.bezierCurveTo(132, 338, 62, 338, 8, 326);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White shirt cuff
      ctx.fillStyle = "#eef2f8";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(198, 218);
      ctx.lineTo(234, 220);
      ctx.lineTo(230, 318);
      ctx.lineTo(194, 320);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Sculpted 2D gripping mitten/hand (exact `drawArmNode` Bézier shape scaled up!)
      ctx.fillStyle = skinColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(228, 224);
      ctx.lineTo(356, 228);
      ctx.bezierCurveTo(408, 242, 408, 308, 356, 322);
      ctx.lineTo(298, 322);
      ctx.bezierCurveTo(294, 356, 250, 356, 234, 328);
      ctx.lineTo(228, 308);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle inner thumb/knuckle crease
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(296, 318);
      ctx.bezierCurveTo(298, 294, 314, 282, 338, 282);
      ctx.stroke();
    }

    ctx.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    return { tex: t, mat: m };
  }, [variant, sleeveColor, skinColor, flipX]);

  useEffect(() => {
    return () => {
      tex.dispose();
      mat.dispose();
    };
  }, [tex, mat]);

  return (
    <mesh position={position} rotation={rotation} scale={[scale, scale, scale]} material={mat} layers={NOINK}>
      <planeGeometry args={[0.72, 0.72]} />
    </mesh>
  );
};

/** Detailed 3D leather handbag with stitched flap, brass turn-lock, D-rings & twin curved handle. */
export const DetailedHandbag3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, mats }) => (
  <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
    {/* Main stitched leather body */}
    <mesh position={[0, 0.13, 0]} castShadow receiveShadow material={mats.leatherBag}>
      <boxGeometry args={[0.38, 0.25, 0.16]} />
    </mesh>
    {/* Sculpted top flap overhang */}
    <mesh position={[0, 0.21, 0.012]} castShadow material={mats.leatherBag}>
      <boxGeometry args={[0.39, 0.11, 0.175]} />
    </mesh>
    {/* Leather base bumper */}
    <mesh position={[0, 0.015, 0]} material={mats.darkSteel}>
      <boxGeometry args={[0.39, 0.03, 0.17]} />
    </mesh>
    {/* Brass turn-lock clasp + strap D-rings */}
    <mesh position={[0, 0.155, 0.098]} material={mats.brass}>
      <boxGeometry args={[0.075, 0.055, 0.025]} />
    </mesh>
    {[-0.12, 0.12].map((rx, i) => (
      <mesh key={`dr-${i}`} position={[rx, 0.265, 0]} material={mats.brass}>
        <torusGeometry args={[0.024, 0.008, 8, 14]} />
      </mesh>
    ))}
    {/* Curved structured leather top handle */}
    <mesh position={[0, 0.275, 0]} material={mats.leatherBag}>
      <torusGeometry args={[0.105, 0.020, 10, 18, Math.PI]} />
    </mesh>
  </group>
);

/** Detailed folded tailored wool/cashmere coat with collar, folded sleeve & buttons. */
export const DetailedCoat3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
  burgundy?: boolean;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, mats, burgundy = false }) => {
  const mat = burgundy ? mats.burgundyCoat : mats.woolCoat;
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Main draped coat body */}
      <mesh position={[0, 0.052, 0]} castShadow receiveShadow material={mat}>
        <boxGeometry args={[0.56, 0.095, 0.40]} />
      </mesh>
      {/* Draped sleeve tossed across top */}
      <mesh position={[0.06, 0.105, -0.05]} rotation={[0.04, 0.32, -0.05]} castShadow material={mat}>
        <boxGeometry args={[0.42, 0.065, 0.17]} />
      </mesh>
      {/* Sculpted collar lapel */}
      <mesh position={[-0.14, 0.105, 0.08]} rotation={[0, -0.25, 0.08]} castShadow material={mats.darkSteel}>
        <boxGeometry args={[0.24, 0.042, 0.18]} />
      </mesh>
      {/* Coat buttons */}
      {[-0.08, 0.04, 0.16].map((bx, i) => (
        <mesh key={`cb-${i}`} position={[bx, 0.102, 0.09]} material={mats.brass}>
          <cylinderGeometry args={[0.016, 0.016, 0.012, 10]} />
        </mesh>
      ))}
    </group>
  );
};

/** Detailed sneaker with sculpted white rubber sole, rounded toe cap, meshed upper & heel collar. */
export const DetailedSneaker3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, mats }) => (
  <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
    {/* Thick white rubber outsole */}
    <mesh position={[0, 0.022, 0]} castShadow receiveShadow material={mats.inhalerWhite}>
      <boxGeometry args={[0.13, 0.044, 0.30]} />
    </mesh>
    {/* Rounded front toe bumper */}
    <mesh position={[0, 0.032, 0.14]} material={mats.inhalerWhite}>
      <cylinderGeometry args={[0.064, 0.065, 0.044, 14]} />
    </mesh>
    {/* Textured sneaker upper with white laces */}
    <mesh position={[0, 0.072, -0.01]} castShadow material={mats.sneakerUpper}>
      <boxGeometry args={[0.118, 0.074, 0.24]} />
    </mesh>
    {/* Rounded toe box */}
    <mesh position={[0, 0.062, 0.105]} material={mats.sneakerUpper}>
      <sphereGeometry args={[0.056, 12, 10]} />
    </mesh>
    {/* High ankle collar & tongue */}
    <mesh position={[0, 0.112, -0.09]} material={mats.darkSteel}>
      <boxGeometry args={[0.108, 0.052, 0.095]} />
    </mesh>
    <mesh position={[0, 0.115, 0.01]} rotation={[-0.35, 0, 0]} material={mats.inhalerWhite}>
      <boxGeometry args={[0.075, 0.045, 0.055]} />
    </mesh>
  </group>
);

/** Discarded coats, leather handbag & sneakers piled on the smoky corridor floor (ZERO scale-grow from floor!). */
export const DiscardedClothesPile3D: React.FC<{
  position: [number, number, number];
  mats: HeistMats;
  showBag?: boolean;
  showCoat?: boolean;
  showBlazer?: boolean;
  showShoe1?: boolean;
  showShoe2?: boolean;
}> = ({
  position,
  mats,
  showBag = true,
  showCoat = true,
  showBlazer = true,
  showShoe1 = true,
  showShoe2 = true,
}) => {
  return (
    <group position={position}>
      {showCoat && (
        <DetailedCoat3D position={[-0.58, 0.0, -0.28]} rotation={[0, 0.42, 0]} mats={mats} burgundy={false} />
      )}
      {showBag && (
        <DetailedHandbag3D position={[0.46, 0.0, -0.44]} rotation={[0.08, -0.52, 0.05]} mats={mats} />
      )}
      {showBlazer && (
        <DetailedCoat3D position={[0.68, 0.0, -0.06]} rotation={[0, -0.55, 0]} mats={mats} burgundy={true} />
      )}
      {showShoe1 && (
        <DetailedSneaker3D position={[-0.18, 0.0, -0.62]} rotation={[0, 0.85, 0]} mats={mats} />
      )}
      {showShoe2 && (
        <DetailedSneaker3D position={[0.08, 0.0, -0.74]} rotation={[0, -0.35, 0.14]} mats={mats} />
      )}
    </group>
  );
};

/** Dual-filter tactical Gas Mask mounted cleanly onto the masked accomplice's head (Act 3 & Act 5). */
export const GasMaskProp3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: HeistMats;
}> = ({ position, rotation = [0, 0, 0], scale = 1, mats }) => (
  <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
    {/* Snout canister housing */}
    <mesh position={[0, -0.02, 0.05]} material={mats.darkSteel}>
      <cylinderGeometry args={[0.065, 0.075, 0.11, 14]} />
    </mesh>
    {/* Twin side filter cartridges */}
    <mesh position={[-0.11, -0.03, 0.03]} rotation={[0, 0, Math.PI / 2]} material={mats.hazardYellow}>
      <cylinderGeometry args={[0.045, 0.045, 0.08, 12]} />
    </mesh>
    <mesh position={[0.11, -0.03, 0.03]} rotation={[0, 0, Math.PI / 2]} material={mats.hazardYellow}>
      <cylinderGeometry args={[0.045, 0.045, 0.08, 12]} />
    </mesh>
    {/* Twin glowing tactical goggle lenses */}
    <mesh position={[-0.065, 0.065, 0.06]} material={mats.ceilingLampCool}>
      <cylinderGeometry args={[0.042, 0.042, 0.02, 14]} />
    </mesh>
    <mesh position={[0.065, 0.065, 0.06]} material={mats.ceilingLampCool}>
      <cylinderGeometry args={[0.042, 0.042, 0.02, 14]} />
    </mesh>
  </group>
);

/** Harmless fizzing Smoke Canisters on empty 40th-floor carpet (Act 4 s31 flash-cut: "nur Rauchpatronen!"). */
export const SmokeCanister3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  mats: HeistMats;
  t: number;
}> = ({ position, rotation = [0, 0, Math.PI / 2], mats, t }) => (
  <group position={position}>
    <group rotation={rotation}>
      <mesh castShadow material={mats.darkSteel}>
        <cylinderGeometry args={[0.055, 0.055, 0.24, 14]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} material={mats.hazardYellow}>
        <cylinderGeometry args={[0.057, 0.057, 0.055, 14]} />
      </mesh>
      <mesh position={[0, 0.13, 0]} material={mats.fireRed}>
        <cylinderGeometry args={[0.024, 0.024, 0.04, 10]} />
      </mesh>
    </group>
    <SmokeCloudCluster position={[0.14, 0.12, 0]} t={t * 1.4} mats={mats} count={6} spreadX={0.5} spreadY={0.8} spreadZ={0.4} scaleBase={0.55} />
  </group>
);

/** Gleaming Steel Handcuffs snapping shut in Act 5 s43 finale. */
export const Handcuffs3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  mats: HeistMats;
  snapProgress: number; // 0 = open, 1 = locked shut
}> = ({ position, scale = 1, mats, snapProgress }) => {
  const spread = (1 - snapProgress) * 0.09;
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[-0.14 - spread, 0, 0]} material={mats.silverCase}>
        <torusGeometry args={[0.095, 0.018, 12, 24]} />
      </mesh>
      <mesh position={[0.14 + spread, 0, 0]} material={mats.silverCase}>
        <torusGeometry args={[0.095, 0.018, 12, 24]} />
      </mesh>
      {/* Center chain links */}
      <mesh position={[0, 0, 0]} material={mats.brushedSteel}>
        <boxGeometry args={[0.10 + spread * 2, 0.024, 0.024]} />
      </mesh>
    </group>
  );
};
