import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { BillionGlassCube, createBillionTextures } from "../../engine/BillionArenaProps";
import { B10 } from "./screens";

export interface VaultWorldProps {
  t: number;
  overheadTex: THREE.CanvasTexture;
  wallTex: THREE.CanvasTexture;
  leftPodiumTex: THREE.CanvasTexture;
  rightPodiumTex: THREE.CanvasTexture;
  showHookBills?: boolean;
  hideDuelPodiums?: boolean;
  hideStandSide?: "left" | "right" | null;
  fireIntensity: number; // 0..1 when Doppel-Rot cash burns via ep05 flamethrower
  greenSmashed: boolean; // true after Jonas smashes his green button
  sparksIntensity: number; // 0..1 electric sparks on broken green switch
  jonasRedLocked: boolean; // true after Jonas slams RED
  viktorGreenPressed: boolean; // true after Viktor slams GREEN
  chairSwing: number; // 0 = resting behind Jonas, 0..0.5 = raised overhead, 0.5..1 = slammed onto green button!
  jackpotBurst: number; // 0..1 blinding gold explosion + cascading $100 bills
  isAlarm: boolean;
}

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates crisp, stylized painterly Euro banknote top & stacked-edge Canvas2D textures
 * (100€ emerald-green & 500€ regal-violet/gold) with guilloché borders, corner numerals,
 * holographic foil strip, and a central bank wrapper strap!
 */
function makeEuroBundleTextures(denom: "100" | "500"): {
  topTex: THREE.CanvasTexture;
  sideTex: THREE.CanvasTexture;
} {
  const is500 = denom === "500";
  const baseBg = is500 ? "#d9c2e8" : "#c7e6c9";
  const midTint = is500 ? "#9c6db8" : "#4b9e62";
  const deepInk = is500 ? "#3f1c57" : "#154d2a";
  const strapBg = is500 ? "#fff6dc" : "#fff9e6";
  const strapBorder = is500 ? "#c98b24" : "#d49b24";

  // --- TOP FACE (512x256): Detailed Euro banknote + central paper bank strap ---
  const tc = document.createElement("canvas");
  tc.width = 512;
  tc.height = 256;
  const ctx = tc.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, baseBg);
  g.addColorStop(0.5, is500 ? "#c39cd9" : "#9bd4a2");
  g.addColorStop(1, baseBg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle paper fibers & horizontal guilloché micro-lines
  ctx.strokeStyle = is500 ? "rgba(63,28,87,0.14)" : "rgba(21,77,42,0.14)";
  ctx.lineWidth = 2;
  for (let y = 18; y < 240; y += 12) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.bezierCurveTo(150, y - 6, 360, y + 6, 494, y);
    ctx.stroke();
  }

  // Crisp ornate outer banknote frame
  ctx.strokeStyle = deepInk;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = midTint;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 212);

  // Architectural Euro arch motif on left side
  ctx.strokeStyle = deepInk;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(120, 178, 54, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(120, 178, 36, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = midTint;
  ctx.fillRect(62, 176, 116, 10);

  // Holographic gold foil security strip on right
  const holo = ctx.createLinearGradient(392, 0, 424, 256);
  holo.addColorStop(0, "#f5d76e");
  holo.addColorStop(0.35, "#fff8d6");
  holo.addColorStop(0.65, "#d4a12a");
  holo.addColorStop(1, "#ffea99");
  ctx.fillStyle = holo;
  ctx.fillRect(392, 20, 26, 216);

  // Bold corner denominations (100 € / 500 €)
  ctx.fillStyle = deepInk;
  ctx.font = "900 46px 'Arial Black', Impact, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(denom, 32, 28);
  ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
  ctx.fillText("€", 128, 34);

  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.font = "900 48px 'Arial Black', Impact, sans-serif";
  ctx.fillText(`${denom}€`, 480, 226);

  // EU stars arc top-left
  ctx.fillStyle = "#e6b830";
  for (let i = 0; i < 6; i++) {
    const sx = 178 + i * 16;
    ctx.beginPath();
    ctx.arc(sx, 48, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tight white-and-gold paper bank wrapper band around center of stack
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(216, 0, 88, 256);
  ctx.fillStyle = strapBg;
  ctx.fillRect(220, 0, 76, 256);
  ctx.fillStyle = strapBorder;
  ctx.fillRect(220, 0, 7, 256);
  ctx.fillRect(289, 0, 7, 256);

  ctx.save();
  ctx.translate(258, 128);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#1c1608";
  ctx.font = "900 26px 'Arial Black', Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(is500 ? "50.000 €" : "10.000 €", 0, 0);
  ctx.restore();

  const topTex = new THREE.CanvasTexture(tc);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 4;

  // --- SIDE FACE (512x128): Dense stacked paper sheet striations + continuing bank band ---
  const sc = document.createElement("canvas");
  sc.width = 512;
  sc.height = 128;
  const sctx = sc.getContext("2d")!;
  sctx.fillStyle = is500 ? "#e8dfee" : "#e3efe2";
  sctx.fillRect(0, 0, 512, 128);

  // 26 crisp individual banknote paper edges!
  for (let i = 0; i < 26; i++) {
    const y = i * 5;
    sctx.fillStyle = i % 2 === 0 ? (is500 ? "#d2c1de" : "#c4dec5") : "#f4f7f2";
    sctx.fillRect(0, y, 512, 2.5);
    sctx.fillStyle = is500 ? "rgba(63,28,87,0.38)" : "rgba(21,77,42,0.36)";
    sctx.fillRect(0, y + 2.5, 512, 1.4);
  }
  // Continuing bank strap wrapping down the side
  sctx.fillStyle = "rgba(0,0,0,0.2)";
  sctx.fillRect(216, 0, 88, 128);
  sctx.fillStyle = strapBg;
  sctx.fillRect(220, 0, 76, 128);
  sctx.fillStyle = strapBorder;
  sctx.fillRect(220, 0, 7, 128);
  sctx.fillRect(289, 0, 7, 128);

  const sideTex = new THREE.CanvasTexture(sc);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = 4;

  return { topTex, sideTex };
}

/** Brushed metallic embossed "999.9 FINE GOLD" ingot texture */
function makeGoldIngotTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, "#ffe47a");
  g.addColorStop(0.45, "#f5be32");
  g.addColorStop(0.75, "#fff1a8");
  g.addColorStop(1, "#c98e18");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Engraved recessed border
  ctx.strokeStyle = "#8a5a08";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 228, 100);
  ctx.strokeStyle = "#fff4bd";
  ctx.lineWidth = 2;
  ctx.strokeRect(19, 19, 218, 90);

  ctx.fillStyle = "#6e4404";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 30px 'Arial Black', Impact, sans-serif";
  ctx.fillText("999.9 GOLD", 128, 52);
  ctx.font = "900 20px 'Arial Black', Impact, sans-serif";
  ctx.fillText("1000 g · FINE", 128, 86);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Painterly multi-layered Bezier flame sprite texture (zero pointy cones!) */
function makeFlameSpriteTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 384);

  // Soft outer crimson-orange heat glow
  const glow = ctx.createRadialGradient(128, 250, 12, 128, 230, 130);
  glow.addColorStop(0, "rgba(255, 130, 20, 0.85)");
  glow.addColorStop(0.55, "rgba(255, 55, 10, 0.42)");
  glow.addColorStop(1, "rgba(255, 20, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 384);

  const drawLobe = (cx: number, by: number, w: number, h: number, tilt: number, col0: string, col1: string) => {
    const grad = ctx.createLinearGradient(cx, by, cx + tilt, by - h);
    grad.addColorStop(0, col0);
    grad.addColorStop(0.65, col1);
    grad.addColorStop(1, "rgba(255, 40, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, by);
    ctx.bezierCurveTo(cx - w, by - h * 0.28, cx - w * 0.65 + tilt * 0.5, by - h * 0.72, cx + tilt, by - h);
    ctx.bezierCurveTo(cx + w * 0.65 + tilt * 0.5, by - h * 0.70, cx + w, by - h * 0.25, cx, by);
    ctx.closePath();
    ctx.fill();
  };

  // Outer red-orange tongues
  drawLobe(92, 345, 56, 225, -24, "#ff5100", "#ff1a00");
  drawLobe(166, 345, 56, 215, 28, "#ff5100", "#ff1a00");
  drawLobe(128, 355, 76, 300, 10, "#ff7b00", "#ff2600");
  // Mid bright amber-gold tongues
  drawLobe(116, 350, 52, 220, -14, "#ffd43b", "#ff7a00");
  drawLobe(142, 350, 48, 205, 18, "#ffd43b", "#ff7a00");
  // White-hot inner core
  drawLobe(128, 348, 34, 145, 4, "#fffbe0", "#ffe066");

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Pedestal front plaque: "100.000.000 €" engraved in brushed gold on obsidian */
function makePedestalPlaqueTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0c1018";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#f0be42";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#ffd659";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 54px 'Arial Black', Impact, sans-serif";
  ctx.fillText("100.000.000 €", 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const VaultWorld: React.FC<VaultWorldProps> = ({
  t,
  overheadTex,
  wallTex,
  leftPodiumTex,
  rightPodiumTex,
  showHookBills = false,
  hideDuelPodiums = false,
  hideStandSide = null,
  fireIntensity,
  greenSmashed,
  sparksIntensity,
  jonasRedLocked,
  viktorGreenPressed,
  chairSwing,
  jackpotBurst,
  isAlarm,
}) => {
  // Painterly Klaus-shaded ep05 Royal-Blue Stadium Arena + crisp $100 Dollar & Gold textures!
  const assets = useMemo(() => {
    const mk = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      applyKlausWorldShader(m);
      return m;
    };
    const billionTex = createBillionTextures("$1.000.000.000");

    const fallingDollarMat = new THREE.MeshStandardMaterial({
      map: billionTex.billTex,
      color: "#ffffff",
      emissive: new THREE.Color("#7acc80"),
      emissiveIntensity: 0.22,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const bannerMat = new THREE.MeshBasicMaterial({
      map: billionTex.bannerTex,
      side: THREE.BackSide,
    });

    return {
      mats: {
        // ep05 vibrant Royal-Blue & Gold TV-Show Stadium Palette!
        floor: mk({ color: "#152850", roughness: 0.44, metalness: 0.20 }),
        floorRing: mk({ color: "#e5b842", roughness: 0.32, metalness: 0.65 }),
        wall: mk({ color: "#122656", roughness: 0.62, metalness: 0.14 }),
        balcony: mk({ color: "#1c3670", roughness: 0.48, metalness: 0.26 }),
        pillar: mk({ color: "#203b78", roughness: 0.48, metalness: 0.28 }),
        goldTrim: mk({ color: "#f0c248", roughness: 0.26, metalness: 0.78 }),
        podiumBody: mk({ color: "#182b54", roughness: 0.36, metalness: 0.38 }),
        steelChair: mk({ color: "#98a4b8", roughness: 0.32, metalness: 0.72 }),
        darkSteel: mk({ color: "#263656", roughness: 0.45, metalness: 0.50 }),
        fallingDollarMat,
        bannerMat,
      },
      dispose: () => {
        billionTex.dispose();
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.dispose();
    };
  }, [assets]);

  const { mats } = assets;

  // Deterministic floating gold dust / sparks geometry
  const dustGeo = useMemo(() => {
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (seeded(i, 1) - 0.5) * 14;
      pos[i * 3 + 1] = 0.4 + seeded(i, 2) * 5.6;
      pos[i * 3 + 2] = -6.0 + seeded(i, 3) * 11.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // Lush, densely hand-stacked 100.000.000 € Euro banknote bundles & gleaming gold bullion pyramid!
  const cashHoard = useMemo(() => {
    const items: {
      pos: [number, number, number];
      rotY: number;
      kind: "100" | "500" | "gold";
    }[] = [];

    // 6 criss-cross layers of crisp 100€ & 500€ strapped bundles (64 stacks!)
    const layerConfigs = [
      { cols: 4, rows: 4, y: 0.765, rotBase: 0 },
      { cols: 4, rows: 3, y: 0.875, rotBase: Math.PI / 2 },
      { cols: 3, rows: 3, y: 0.985, rotBase: 0 },
      { cols: 3, rows: 2, y: 1.095, rotBase: Math.PI / 2 },
      { cols: 2, rows: 2, y: 1.205, rotBase: 0 },
      { cols: 2, rows: 1, y: 1.315, rotBase: 0 },
    ];

    let idx = 0;
    for (const lc of layerConfigs) {
      for (let ix = 0; ix < lc.cols; ix++) {
        for (let iz = 0; iz < lc.rows; iz++) {
          const jitterX = (seeded(idx, 41) - 0.5) * 0.025;
          const jitterZ = (seeded(idx, 42) - 0.5) * 0.025;
          const jitterRot = (seeded(idx, 43) - 0.5) * 0.12;
          const stepX = lc.rotBase === 0 ? 0.34 : 0.24;
          const stepZ = lc.rotBase === 0 ? 0.23 : 0.34;
          const x = (ix - (lc.cols - 1) * 0.5) * stepX + jitterX;
          const z = (iz - (lc.rows - 1) * 0.5) * stepZ + jitterZ;
          // Crown the top with gleaming 999.9 Gold Ingots + mix 100€ and 500€ bundles below!
          const kind: "100" | "500" | "gold" =
            lc.y > 1.25
              ? "gold"
              : (idx + ix) % 4 === 0
              ? "500"
              : "100";
          items.push({
            pos: [x, lc.y, z],
            rotY: lc.rotBase + jitterRot,
            kind,
          });
          idx++;
        }
      }
    }
    // Single hero gold ingot crowning the very peak!
    items.push({ pos: [0, 1.41, 0], rotY: 0.12, kind: "gold" });
    return items;
  }, []);

  // Circular vault columns around the sides & back (skip front +Z camera corridor so no pillar ever blocks wide shots!)
  const pillars = useMemo(() => {
    const arr: { x: number; z: number; rotY: number }[] = [];
    const R = 7.6;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.18;
      const x = Math.cos(ang) * R;
      const z = Math.sin(ang) * R - 0.8;
      if (z > 3.0) continue;
      arr.push({ x, z, rotY: -ang });
    }
    return arr;
  }, []);

  // Deterministic 28-bill Euro banknote burst erupting outward from the 0:00.30 monolith slam (ep05 hook!)
  const slamBills = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      ang: (i / 28) * Math.PI * 2 + seeded(i, 61) * 0.35,
      r0: 0.35 + seeded(i, 62) * 0.45,
      rSpd: 1.15 + seeded(i, 63) * 1.45,
      y0: 0.95 + seeded(i, 64) * 0.55,
      ySpd: 0.85 + seeded(i, 65) * 1.35,
      spinX: 3.0 + seeded(i, 66) * 4.0,
      spinY: 2.2 + seeded(i, 67) * 3.5,
      phase: seeded(i, 68) * Math.PI * 2,
      is500: i % 3 === 0,
    }));
  }, []);

  // Opening 0:00 -> 0:00.30 gravity drop-slam offset for the 100M Euro cash & gold hoard!
  const dropDur = 0.30;
  const hoardDropY =
    t < dropDur
      ? (1 - (t / dropDur) * (t / dropDur)) * 4.4
      : t < dropDur + 0.22
      ? Math.abs(Math.sin(((t - dropDur) / 0.22) * Math.PI)) * 0.08 * (1 - (t - dropDur) / 0.22)
      : 0;
  const slamBurstElapsed = t >= dropDur && t < 2.4 ? t - dropDur : -1;

  // Deterministic falling crisp Euro banknotes during Act 5 jackpot explosion!
  const jackpotBills = useMemo(() => {
    return Array.from({ length: 48 }, (_, i) => ({
      x0: (seeded(i, 11) - 0.5) * 7.4,
      y0: 5.8 + seeded(i, 12) * 3.8,
      z0: -2.2 + seeded(i, 13) * 4.8,
      spd: 1.5 + seeded(i, 14) * 1.4,
      spin: 2.2 + seeded(i, 15) * 3.5,
      phase: seeded(i, 16) * Math.PI * 2,
      is500: i % 3 === 0,
    }));
  }, []);

  // Shattered green glass shards around Jonas's right podium
  const glassShards = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => ({
      dx: (seeded(i, 21) - 0.5) * 0.62,
      dz: (seeded(i, 22) - 0.5) * 0.44,
      rotY: seeded(i, 23) * Math.PI * 2,
      sx: 0.04 + seeded(i, 24) * 0.055,
      sz: 0.03 + seeded(i, 25) * 0.045,
    }));
  }, []);

  // Chair kinematic transform (resting behind Jonas -> lifted cleanly beside/above podium -> slammed onto green button, never blocking Jonas's face!)
  const chairTransform = useMemo(() => {
    if (chairSwing <= 0.001) {
      return { pos: [2.25, 0, 0.55] as [number, number, number], rot: [0, -0.55, 0] as [number, number, number] };
    }
    if (chairSwing < 0.5) {
      const p = chairSwing / 0.5;
      const ease = 1 - Math.pow(1 - p, 2);
      return {
        pos: [
          2.25 - ease * 1.15,
          0.35 + ease * 1.35,
          0.55 - ease * 0.12,
        ] as [number, number, number],
        rot: [ease * 0.25, -0.55 - ease * 0.55, ease * 1.65] as [number, number, number],
      };
    }
    const p = Math.min(1, (chairSwing - 0.5) / 0.5);
    const slam = Math.min(1, p * 2.2);
    const bounce = p > 0.45 ? Math.sin((p - 0.45) * 14) * Math.exp(-(p - 0.45) * 5) * 0.14 : 0;
    return {
      pos: [
        1.10 - slam * 0.08,
        1.70 - slam * 0.68 + bounce,
        0.43 - slam * 0.12,
      ] as [number, number, number],
      rot: [0.25 + slam * 0.35, -1.10, 1.65 - slam * 1.05] as [number, number, number],
    };
  }, [chairSwing]);

  const alarmPulse = isAlarm ? 0.55 + 0.45 * Math.sin(t * 14) : 0;
  const ringEmissive = jackpotBurst > 0.1
    ? "#ffd95e"
    : isAlarm
    ? "#ff1e2e"
    : "#5ecbff";
  const ringEmissiveInt = jackpotBurst > 0.1 ? 1.85 : isAlarm ? 1.15 + alarmPulse * 0.4 : 0.95;
  const stripCol = jackpotBurst > 0.1 ? "#fff4c2" : isAlarm ? "#ff3848" : "#d6f2ff";

  return (
    <group>
      {/* === FLOOR & CONCENTRIC GOLD VAULT RINGS === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={mats.floor}>
        <circleGeometry args={[12.5, 48]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={mats.floorRing}>
        <ringGeometry args={[1.65, 1.76, 48]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[3.45, 3.55, 64]} />
        <meshStandardMaterial
          color={ringEmissive}
          emissive={ringEmissive}
          emissiveIntensity={ringEmissiveInt}
          roughness={0.3}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={mats.floorRing}>
        <ringGeometry args={[5.8, 5.95, 64]} />
      </mesh>

      {/* === CIRCULAR ROYAL-BLUE STADIUM ARENA & ICONIC HORIZONTAL LIGHT STRIPS (r=10.8 so wide cameras stay cleanly inside!) === */}
      <mesh position={[0, 4.4, -0.6]} material={mats.wall}>
        <cylinderGeometry args={[10.8, 10.8, 9.2, 40, 1, true]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.9, -0.6]} material={mats.wall}>
        <circleGeometry args={[10.9, 40]} />
      </mesh>
      {/* Signature ep05 bright white-cyan horizontal stadium light bands */}
      {[1.55, 3.85, 6.45].map((sy, idx) => (
        <mesh key={idx} rotation={[Math.PI / 2, 0, 0]} position={[0, sy, -0.6]}>
          <torusGeometry args={[10.62, 0.095, 10, 64]} />
          <meshStandardMaterial
            color={stripCol}
            emissive={stripCol}
            emissiveIntensity={jackpotBurst > 0.1 ? 1.7 : isAlarm ? 1.25 : 1.35}
          />
        </mesh>
      ))}
      {/* === LEFT & RIGHT FENCED STADIUM SPECTATOR STANDS (keep background stand visible behind $1B cube!) === */}
      {([-1, 1] as const)
        .filter((side) => (side === -1 ? hideStandSide !== "left" : hideStandSide !== "right"))
        .map((side) => {
        const fenceX = side * 2.52;
        return (
          <group key={side}>
            {/* Raised Tier-2 Bleacher Step (y = 0..0.78, x = ±3.42..±4.95, z = -3.4..+2.8) */}
            <mesh position={[side * 4.18, 0.39, -0.35]} receiveShadow material={mats.balcony}>
              <boxGeometry args={[1.65, 0.78, 6.4]} />
            </mesh>
            <mesh position={[side * 3.36, 0.78, -0.35]} material={mats.goldTrim}>
              <boxGeometry args={[0.06, 0.06, 6.42]} />
            </mesh>

            {/* Front Stadium Fence / Barrier separating crowd from players (x = ±2.52, z = -3.4..+2.8) */}
            <group position={[fenceX, 0, -0.35]}>
              {/* Heavy base curb */}
              <mesh position={[0, 0.08, 0]} receiveShadow material={mats.darkSteel}>
                <boxGeometry args={[0.16, 0.16, 6.3]} />
              </mesh>
              {/* Translucent tinted safety-glass barrier panel */}
              <mesh position={[0, 0.56, 0]}>
                <boxGeometry args={[0.04, 0.84, 6.2]} />
                <meshStandardMaterial
                  color="#6bbcff"
                  emissive="#1e4d8c"
                  emissiveIntensity={0.35}
                  transparent
                  opacity={0.22}
                  roughness={0.18}
                />
              </mesh>
              {/* Mid horizontal steel guardrail */}
              <mesh position={[0, 0.54, 0]} material={mats.steelChair}>
                <boxGeometry args={[0.07, 0.055, 6.26]} />
              </mesh>
              {/* Glowing neon top rail */}
              <mesh position={[0, 1.00, 0]}>
                <boxGeometry args={[0.09, 0.075, 6.30]} />
                <meshStandardMaterial
                  color={ringEmissive}
                  emissive={ringEmissive}
                  emissiveIntensity={ringEmissiveInt}
                />
              </mesh>
              {/* 7 vertical steel fence posts along the barrier */}
              {[-3.0, -2.0, -1.0, 0.0, 1.0, 2.0, 3.0].map((pz, pi) => (
                <mesh key={pi} position={[0, 0.52, pz]} castShadow material={mats.darkSteel}>
                  <boxGeometry args={[0.10, 1.02, 0.10]} />
                </mesh>
              ))}
            </group>

            {/* Tier-2 upper guardrail behind front row (x = ±3.38, y = 0.78..1.72) */}
            <group position={[side * 3.38, 0.78, -0.35]}>
              <mesh position={[0, 0.86, 0]}>
                <boxGeometry args={[0.06, 0.06, 6.3]} />
                <meshStandardMaterial
                  color={ringEmissive}
                  emissive={ringEmissive}
                  emissiveIntensity={ringEmissiveInt * 0.8}
                />
              </mesh>
              {[-3.0, -1.5, 0.0, 1.5, 3.0].map((pz, pi) => (
                <mesh key={pi} position={[0, 0.44, pz]} material={mats.darkSteel}>
                  <boxGeometry args={[0.08, 0.88, 0.08]} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
      {/* Overhead glowing halo ring tucked high near ceiling (y=8.45 — never clips overhead timer cameras!) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.45, -0.4]}>
        <torusGeometry args={[4.4, 0.08, 12, 64]} />
        <meshStandardMaterial
          color={ringEmissive}
          emissive={ringEmissive}
          emissiveIntensity={ringEmissiveInt * 1.15}
        />
      </mesh>
      <mesh position={[0, 8.25, -0.6]} material={mats.bannerMat}>
        <cylinderGeometry args={[9.4, 9.4, 0.85, 48, 1, true]} />
      </mesh>

      {pillars.map((p, idx) => (
        <group key={idx} position={[p.x, 0, p.z]} rotation={[0, p.rotY, 0]}>
          <mesh position={[0, 4.0, 0]} castShadow receiveShadow material={mats.pillar}>
            <boxGeometry args={[0.72, 8.0, 0.72]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={mats.goldTrim}>
            <boxGeometry args={[0.88, 0.44, 0.88]} />
          </mesh>
          <mesh position={[0, 5.4, 0]} material={mats.goldTrim}>
            <boxGeometry args={[0.84, 0.16, 0.84]} />
          </mesh>
          {/* Vertical accent LED strip on each pillar */}
          <mesh position={[-0.37, 2.8, 0]}>
            <boxGeometry args={[0.04, 4.6, 0.08]} />
            <meshStandardMaterial
              color={ringEmissive}
              emissive={ringEmissive}
              emissiveIntensity={ringEmissiveInt * 0.9}
            />
          </mesh>
        </group>
      ))}

      {/* === MONUMENTAL BACK RULE & SPLIT-PROOF WALL (z = -4.15, elevated y=4.30 so bottom y=2.40 clears 2.17m $1B cube 100%!) === */}
      <group position={[0, 4.30, -4.15]}>
        {/* Brushed gold outer frame */}
        <mesh position={[0, 0, -0.09]} castShadow material={mats.goldTrim}>
          <boxGeometry args={[3.95, 4.02, 0.14]} />
        </mesh>
        {/* Live Canvas2D Rule / Proof Screen */}
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[3.72, 3.80]} />
          <meshStandardMaterial
            map={wallTex}
            emissiveMap={wallTex}
            emissive="#ffffff"
            emissiveIntensity={jackpotBurst > 0.1 ? 1.15 : 0.88}
            roughness={0.28}
          />
        </mesh>
      </group>

      {/* === GIANT OVERHEAD TIMER / TICKER BANNER (y = 6.95, z = -2.85, cleanly above lifted monitor!) === */}
      <group position={[0, 6.95, -2.85]} rotation={[0.12, 0, 0]}>
        <mesh position={[0, 0, -0.09]} material={mats.goldTrim}>
          <boxGeometry args={[4.55, 1.48, 0.14]} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[4.35, 1.32]} />
          <meshStandardMaterial
            map={overheadTex}
            emissiveMap={overheadTex}
            emissive="#ffffff"
            emissiveIntensity={0.95}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* === EXACT EP05 CENTRAL $1.000.000.000 GLASS CASH CUBE + OVERHEAD FLAMETHROWER === */}
      <BillionGlassCube
        t={t}
        position={[0, 0, -1.60]}
        scale={0.62}
        showBills={showHookBills}
        fireIntensity={fireIntensity}
        jackpotGlow={jackpotBurst}
        showFlamethrower={fireIntensity > 0.02}
        flamethrowerY={5.35}
      />

      {/* === LEFT PODIUM (VIKTOR / PLAYER A · x = -1.22, z = 0.28, waist-high 0.86m) === */}
      {!hideDuelPodiums && (
      <group>
      <group position={[-1.22, 0, 0.28]} rotation={[0, 0.26, 0]} scale={[0.88, 0.78, 0.88]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow material={mats.podiumBody}>
          <boxGeometry args={[1.18, 1.12, 0.72]} />
        </mesh>
        <mesh position={[0, 1.14, 0]} material={mats.goldTrim}>
          <boxGeometry args={[1.26, 0.06, 0.80]} />
        </mesh>
        {/* Front HUD screen */}
        <mesh position={[0, 0.58, 0.37]}>
          <planeGeometry args={[1.06, 0.54]} />
          <meshStandardMaterial
            map={leftPodiumTex}
            emissiveMap={leftPodiumTex}
            emissive="#ffffff"
            emissiveIntensity={0.85}
          />
        </mesh>
        {/* Emerald GRÜN · TEILEN Button (left on deck) */}
        <group position={[-0.28, 1.18, 0.02]}>
          <mesh material={mats.darkSteel}>
            <cylinderGeometry args={[0.17, 0.19, 0.06, 20]} />
          </mesh>
          <mesh position={[0, viktorGreenPressed ? 0.02 : 0.055, 0]}>
            <cylinderGeometry args={[0.135, 0.145, 0.07, 20]} />
            <meshStandardMaterial
              color="#1fe37b"
              emissive="#14d66d"
              emissiveIntensity={viktorGreenPressed ? 2.1 : 1.15}
              roughness={0.22}
            />
          </mesh>
        </group>
        {/* Crimson ROT · STEHLEN Button (right on deck) */}
        <group position={[0.28, 1.18, 0.02]}>
          <mesh material={mats.darkSteel}>
            <cylinderGeometry args={[0.17, 0.19, 0.06, 20]} />
          </mesh>
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.135, 0.145, 0.07, 20]} />
            <meshStandardMaterial
              color="#ff2638"
              emissive="#e61428"
              emissiveIntensity={isAlarm ? 1.55 : 1.15}
              roughness={0.22}
            />
          </mesh>
        </group>
      </group>

      {/* === RIGHT PODIUM (JONAS / PLAYER B · x = +1.22, z = 0.28, waist-high 0.86m) === */}
      <group position={[1.22, 0, 0.28]} rotation={[0, -0.26, 0]} scale={[0.88, 0.78, 0.88]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow material={mats.podiumBody}>
          <boxGeometry args={[1.18, 1.12, 0.72]} />
        </mesh>
        <mesh position={[0, 1.14, 0]} material={mats.goldTrim}>
          <boxGeometry args={[1.26, 0.06, 0.80]} />
        </mesh>
        {/* Front HUD screen */}
        <mesh position={[0, 0.58, 0.37]}>
          <planeGeometry args={[1.06, 0.54]} />
          <meshStandardMaterial
            map={rightPodiumTex}
            emissiveMap={rightPodiumTex}
            emissive="#ffffff"
            emissiveIntensity={0.85}
          />
        </mesh>

        {/* Emerald GRÜN · TEILEN Button — INTACT or SHATTERED + SPARKING! */}
        <group position={[-0.28, 1.18, 0.02]}>
          <mesh material={mats.darkSteel}>
            <cylinderGeometry args={[0.17, 0.19, 0.06, 20]} />
          </mesh>
          {!greenSmashed ? (
            <mesh position={[0, 0.055, 0]}>
              <cylinderGeometry args={[0.135, 0.145, 0.07, 20]} />
              <meshStandardMaterial
                color="#1fe37b"
                emissive="#14d66d"
                emissiveIntensity={1.15}
                roughness={0.22}
              />
            </mesh>
          ) : (
            <group>
              {/* Scorched crater + dead cracked socket */}
              <mesh position={[0, 0.025, 0]}>
                <cylinderGeometry args={[0.13, 0.14, 0.02, 16]} />
                <meshStandardMaterial color="#0b0d12" roughness={0.95} />
              </mesh>
              {/* Scattered shattered emerald shards */}
              {glassShards.map((sh, idx) => (
                <mesh
                  key={idx}
                  position={[sh.dx, 0.02, sh.dz]}
                  rotation={[0.2, sh.rotY, 0.15]}
                >
                  <boxGeometry args={[sh.sx, 0.018, sh.sz]} />
                  <meshStandardMaterial
                    color="#25d97a"
                    emissive="#0f8044"
                    emissiveIntensity={0.45}
                    roughness={0.18}
                  />
                </mesh>
              ))}
              {/* Live crackling electric sparks! */}
              {sparksIntensity > 0.05 &&
                [0, 1, 2, 3, 4].map((si) => {
                  const phase = (t * 18 + si * 1.9) % 1;
                  const ang = si * 1.35 + Math.floor(t * 14) * 0.7;
                  const rad = phase * 0.42;
                  const sy = 0.04 + Math.sin(phase * Math.PI) * 0.34;
                  return (
                    <mesh
                      key={si}
                      position={[Math.cos(ang) * rad, sy, Math.sin(ang) * rad]}
                    >
                      <boxGeometry args={[0.025, 0.025, 0.09]} />
                      <meshStandardMaterial
                        color="#9ef8ff"
                        emissive="#4ee6ff"
                        emissiveIntensity={2.2 * sparksIntensity}
                      />
                    </mesh>
                  );
                })}
            </group>
          )}
        </group>

        {/* Crimson ROT · STEHLEN Button (locked & depressed once Jonas slams it!) */}
        <group position={[0.28, 1.18, 0.02]}>
          <mesh material={mats.darkSteel}>
            <cylinderGeometry args={[0.17, 0.19, 0.06, 20]} />
          </mesh>
          <mesh position={[0, jonasRedLocked ? 0.018 : 0.055, 0]}>
            <cylinderGeometry args={[0.135, 0.145, 0.07, 20]} />
            <meshStandardMaterial
              color="#ff2638"
              emissive="#ff1428"
              emissiveIntensity={jonasRedLocked ? 1.85 : 1.15}
              roughness={0.22}
            />
          </mesh>
          {jonasRedLocked && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
              <ringGeometry args={[0.18, 0.23, 24]} />
              <meshStandardMaterial
                color="#ff3848"
                emissive="#ff2436"
                emissiveIntensity={1.6}
              />
            </mesh>
          )}
        </group>
      </group>

      {/* === ANIMATED 3D HEAVY STEEL CHAIR (Act 3 WTF Smash!) === */}
      <group position={chairTransform.pos} rotation={chairTransform.rot}>
        {/* Seat */}
        <mesh position={[0, 0.48, 0]} castShadow material={mats.steelChair}>
          <boxGeometry args={[0.46, 0.06, 0.44]} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, 0.78, -0.20]} castShadow material={mats.steelChair}>
          <boxGeometry args={[0.46, 0.54, 0.05]} />
        </mesh>
        {/* 4 Steel legs */}
        {[
          [-0.19, 0.24, -0.18],
          [0.19, 0.24, -0.18],
          [-0.19, 0.24, 0.18],
          [0.19, 0.24, 0.18],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow material={mats.darkSteel}>
            <cylinderGeometry args={[0.022, 0.022, 0.48, 8]} />
          </mesh>
        ))}
      </group>
      </group>
      )}

      {/* === ACT 5 CASCADING CRISP $100 DOLLAR BANKNOTE RAIN === */}
      {jackpotBurst > 0.01 && (
        <group>
          {jackpotBills.map((b, idx) => {
            const elapsed = Math.max(0, t - B10.gold_explosion);
            const y = ((b.y0 - elapsed * b.spd) % 6.2 + 6.2) % 6.2 + 0.15;
            const x = b.x0 + Math.sin(elapsed * 2.4 + b.phase) * 0.45;
            return (
              <mesh
                key={idx}
                position={[x, y, b.z0]}
                rotation={[elapsed * b.spin + b.phase, elapsed * 1.9, b.phase]}
                material={mats.fallingDollarMat}
              >
                <planeGeometry args={[0.30, 0.15]} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* === DETERMINISTIC FLOATING GOLD DUST PARTICLES === */}
      <points geometry={dustGeo} position={[0, Math.sin(t * 0.45) * 0.12, 0]}>
        <pointsMaterial
          color={isAlarm ? "#ff5260" : "#ffe082"}
          size={0.055}
          transparent
          opacity={jackpotBurst > 0.1 ? 0.72 : 0.36}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
