import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { SAFE_ZONES } from "../../config/channel";
import { applyKlausWorldShader } from "./klausShade";
import { NOINK } from "./ink";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = clamp01(x);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Deterministic 28 flying $100 dollar bills bursting from the $1B glass cube slam (exact ep05 seeds!) */
const BILL_COUNT = 28;
const BILL_SEEDS = Array.from({ length: BILL_COUNT }, (_, i) => {
  const h1 = Math.sin(i * 91.7 + 12.3) * 43758.5453;
  const h2 = Math.sin(i * 213.3 + 45.1) * 43758.5453;
  const h3 = Math.sin(i * 317.9 + 88.7) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const r2 = h2 - Math.floor(h2);
  const r3 = h3 - Math.floor(h3);
  const a = (i / BILL_COUNT) * Math.PI * 2 + r1 * 0.4;
  return {
    angle: a,
    r0: 1.45 + r1 * 0.60,
    rSpeed: 0.95 + r2 * 1.15,
    y0: 0.45 + r3 * 2.8,
    ySpeed: 0.4 + r1 * 0.7,
    spinX: 2.2 + r2 * 3.5,
    spinY: 1.8 + r3 * 3.2,
    ph: r1 * Math.PI * 2,
  };
});

/** Deterministic 24 glowing embers shooting from the overhead flamethrower jet (exact ep05 seeds!) */
const SPARK_COUNT = 24;
const SPARK_SEEDS = Array.from({ length: SPARK_COUNT }, (_, i) => {
  const h1 = Math.sin(i * 151.3 + 9.2) * 43758.5453;
  const h2 = Math.sin(i * 277.7 + 33.4) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const r2 = h2 - Math.floor(h2);
  return {
    a: (i / SPARK_COUNT) * Math.PI * 2 + r1 * 0.5,
    spread: 0.35 + r1 * 1.35,
    speed: 2.4 + r2 * 2.2,
    ph: r2,
  };
});

function makeCanvasTex(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return { canvas, ctx, tex };
}

export interface BillionTextures {
  cashTex: THREE.CanvasTexture;
  billTex: THREE.CanvasTexture;
  hazardTex: THREE.CanvasTexture;
  bannerTex: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Exact ep05 procedural Canvas2D textures shared across the "$1.000.000.000" series:
 *  - Bright cream-green $100 strapped cash-stack wall texture
 *  - Crisp emerald-green flying $100 dollar bill texture
 *  - Yellow/black diagonal hazard stripes for the ceiling flamethrower
 *  - Overhead arena LED banner ($1.000.000.000 • $1.000.000.000)
 */
export function createBillionTextures(label = "$1.000.000.000"): BillionTextures {
  // 1. Bright crisp cream-green $100 bill stacks texture (exact ep05 look!)
  const cash = makeCanvasTex(512, 512);
  {
    const { ctx } = cash;
    ctx.fillStyle = "#dce6d4";
    ctx.fillRect(0, 0, 512, 512);
    const cols = 8;
    const rows = 16;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const shade = ((r * 7 + c * 13) % 5) * 3;
        ctx.fillStyle = `rgb(${214 + shade}, ${226 + shade}, ${205 + shade})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        ctx.fillStyle = "#a3b89b";
        ctx.fillRect(x + 4, y + rh * 0.48, cw - 8, 2);
        // Bright gold currency strap
        ctx.fillStyle = (r + c) % 3 === 0 ? "#edd07e" : "#dfc580";
        ctx.fillRect(x + cw * 0.37, y + 2, cw * 0.26, rh - 4);
        ctx.strokeStyle = "#3c4a3e";
        ctx.lineWidth = 2.0;
        ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      }
    }
    cash.tex.wrapS = THREE.RepeatWrapping;
    cash.tex.wrapT = THREE.RepeatWrapping;
    cash.tex.repeat.set(2, 2);
    cash.tex.needsUpdate = true;
  }

  // 2. Crisp emerald-green flying $100 banknote texture
  const bill = makeCanvasTex(256, 128);
  {
    const { ctx } = bill;
    ctx.fillStyle = "#95cc90";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#184d25";
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 236, 108);
    ctx.fillStyle = "#5aa368";
    ctx.beginPath();
    ctx.ellipse(128, 64, 46, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#103819";
    ctx.font = '900 48px "Arial Black", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$100", 128, 66);
    bill.tex.needsUpdate = true;
  }

  // 3. Yellow/black hazard stripe texture for ceiling flamethrower
  const hazard = makeCanvasTex(512, 256);
  {
    const { ctx } = hazard;
    ctx.fillStyle = "#e8b923";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#181a24";
    for (let i = -256; i < 768; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i - 32, 256);
      ctx.lineTo(i - 64, 256);
      ctx.closePath();
      ctx.fill();
    }
    hazard.tex.wrapS = THREE.RepeatWrapping;
    hazard.tex.wrapT = THREE.RepeatWrapping;
    hazard.tex.needsUpdate = true;
  }

  // 4. Overhead circular arena LED banner
  const banner = makeCanvasTex(2048, 256);
  {
    const { ctx } = banner;
    ctx.fillStyle = "#080d1e";
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = "#1a3b7a";
    ctx.fillRect(0, 0, 2048, 14);
    ctx.fillRect(0, 242, 2048, 14);
    ctx.fillStyle = "#ffd644";
    ctx.font = '900 108px "Arial Black", "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${label}     •     ${label}`, 1024, 132);
    banner.tex.wrapS = THREE.RepeatWrapping;
    banner.tex.needsUpdate = true;
  }

  return {
    cashTex: cash.tex,
    billTex: bill.tex,
    hazardTex: hazard.tex,
    bannerTex: banner.tex,
    dispose: () => {
      cash.tex.dispose();
      bill.tex.dispose();
      hazard.tex.dispose();
      banner.tex.dispose();
    },
  };
}

export interface BillionGlassCubeProps {
  t: number;
  position?: [number, number, number];
  scale?: number;
  /** Show the 28 kinetic flying $100 dollar bills bursting around the cube */
  showBills?: boolean;
  /** 0..1 fire glow tint inside the glass cube when burning */
  fireIntensity?: number;
  /** 0..1 blinding gold jackpot glow inside the glass cube on win */
  jackpotGlow?: number;
  /** Show ceiling hazard-striped flamethrower directly above the cube */
  showFlamethrower?: boolean;
  /** Y height of the flamethrower nozzle in local cube coordinates (default 5.1, drops to 4.1 when firing) */
  flamethrowerY?: number;
}

/**
 * Exact ep05 hero centerpiece: Giant $1.000.000.000 square glass cube packed wall-to-wall
 * with crisp $100 bill bundles, drop-slam physics at t=0..0.30s, 28 flying $100 bills,
 * and optional ep05 overhead hazard flamethrower with volumetric 3-layer flame jet + sparks.
 */
export const BillionGlassCube: React.FC<BillionGlassCubeProps> = ({
  t,
  position = [0, 0, 0],
  scale = 1,
  showBills = false,
  fireIntensity = 0,
  jackpotGlow = 0,
  showFlamethrower = true,
  flamethrowerY,
}) => {
  const assets = useMemo(() => {
    const tex = createBillionTextures("$1.000.000.000");
    const cashMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: tex.cashTex,
        color: "#dfe8d8",
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    const billMat = new THREE.MeshStandardMaterial({
      map: tex.billTex,
      color: "#ffffff",
      emissive: new THREE.Color("#7acc80"),
      emissiveIntensity: 0.14,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const steelMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#7f96bd",
        roughness: 0.38,
        metalness: 0.48,
      })
    );
    const darkSteelMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#283959",
        roughness: 0.50,
        metalness: 0.38,
      })
    );
    const hazardMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        map: tex.hazardTex,
        roughness: 0.52,
        metalness: 0.18,
      })
    );
    const redGlowMat = new THREE.MeshStandardMaterial({
      color: "#ff2a38",
      emissive: new THREE.Color("#ff1414"),
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    const flameOuterMat = new THREE.MeshBasicMaterial({
      color: "#ff3314",
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flameMidMat = new THREE.MeshBasicMaterial({
      color: "#ff9924",
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const flameCoreMat = new THREE.MeshBasicMaterial({
      color: "#fff8c8",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const sparkMat = new THREE.MeshBasicMaterial({
      color: "#ffd859",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      tex,
      cashMat,
      billMat,
      steelMat,
      darkSteelMat,
      hazardMat,
      redGlowMat,
      flameOuterMat,
      flameMidMat,
      flameCoreMat,
      sparkMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.tex.dispose();
    };
  }, [assets]);

  // Exact ep05 gravity drop-slam + micro-bounce at t = 0..0.30s!
  const dropDur = 0.28;
  const cubeDropY =
    t < dropDur
      ? Math.pow(1 - t / dropDur, 2.2) * 4.2
      : t < dropDur + 0.18
      ? Math.abs(Math.sin(((t - dropDur) / 0.18) * Math.PI)) * 0.08 * (1 - (t - dropDur) / 0.18)
      : 0;

  const nozzleYNow =
    flamethrowerY !== undefined
      ? flamethrowerY
      : fireIntensity > 0.02
      ? 4.45
      : 5.55;

  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Steel base plinth */}
      <mesh position={[0, 0.14, 0]} material={assets.darkSteelMat} castShadow receiveShadow>
        <boxGeometry args={[3.55, 0.28, 3.55]} />
      </mesh>

      {/* Main giant square glass cube + $100 bill monolith */}
      <group position={[0, cubeDropY, 0]}>
        {/* Main massive stack of $100 bill bundles */}
        <mesh position={[0, 1.48, 0]} material={assets.cashMat} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.42, 2.76]} />
        </mesh>
        {/* Stepped top pallets of cash for rich silhouette */}
        <mesh position={[-0.32, 2.82, -0.25]} material={assets.cashMat} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.34, 1.75]} />
        </mesh>
        <mesh position={[0.45, 2.78, 0.38]} material={assets.cashMat} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.26, 1.35]} />
        </mesh>

        {/* Glass cube walls (tints crimson on fire, golden on jackpot!) */}
        <mesh position={[0, 1.88, 0]} layers={NOINK}>
          <boxGeometry args={[3.22, 3.22, 3.22]} />
          <meshStandardMaterial
            color={fireIntensity > 0.05 ? "#ff6622" : jackpotGlow > 0.1 ? "#fff4c2" : "#d4ecff"}
            emissive={fireIntensity > 0.05 ? "#ff3b0a" : jackpotGlow > 0.1 ? "#ffd24a" : "#000000"}
            emissiveIntensity={fireIntensity > 0.05 ? 1.15 : jackpotGlow > 0.1 ? 0.65 : 0}
            transparent
            opacity={fireIntensity > 0.05 ? 0.28 : 0.20}
            roughness={0.52}
            metalness={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 4 crisp corner steel frame posts */}
        {[
          [-1.62, -1.62],
          [1.62, -1.62],
          [-1.62, 1.62],
          [1.62, 1.62],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 1.88, pz]} material={assets.steelMat} castShadow>
            <boxGeometry args={[0.11, 3.3, 0.11]} />
          </mesh>
        ))}
        {/* Top horizontal glass frame rails */}
        {[
          { p: [0, 3.5, -1.62] as [number, number, number], s: [3.35, 0.11, 0.11] as [number, number, number] },
          { p: [0, 3.5, 1.62] as [number, number, number], s: [3.35, 0.11, 0.11] as [number, number, number] },
          { p: [-1.62, 3.5, 0] as [number, number, number], s: [0.11, 0.11, 3.35] as [number, number, number] },
          { p: [1.62, 3.5, 0] as [number, number, number], s: [0.11, 0.11, 3.35] as [number, number, number] },
        ].map((r, i) => (
          <mesh key={i} position={r.p} material={assets.steelMat} castShadow>
            <boxGeometry args={r.s} />
          </mesh>
        ))}
      </group>

      {/* === 28 FLYING 3D $100 DOLLAR BILLS (exact ep05 kinetic opening hook burst!) === */}
      {showBills &&
        BILL_SEEDS.map((b, idx) => {
          const bt = Math.max(0, t - 0.18);
          const r = b.r0 + Math.min(2.6, bt * b.rSpeed);
          const a = b.angle + bt * 0.45;
          const by = ((b.y0 + bt * b.ySpeed) % 4.4) + 0.4;
          return (
            <mesh
              key={idx}
              position={[Math.cos(a) * r, by, Math.sin(a) * r]}
              rotation={[
                bt * b.spinX + b.ph,
                bt * b.spinY + b.ph,
                Math.sin(bt * 2.5 + b.ph) * 0.6,
              ]}
              material={assets.billMat}
            >
              <planeGeometry args={[0.38, 0.19]} />
            </mesh>
          );
        })}

      {/* === EXACT EP05 OVERHEAD HAZARD FLAMETHROWER NOZZLE + VOLUMETRIC FLAME JET === */}
      {showFlamethrower && (
        <group position={[0, nozzleYNow, 0]}>
          <mesh position={[0, 1.2, 0]} material={assets.darkSteelMat}>
            <cylinderGeometry args={[0.38, 0.44, 1.4, 20]} />
          </mesh>
          <mesh position={[0, 0.15, 0]} material={assets.hazardMat}>
            <cylinderGeometry args={[0.42, 0.36, 0.95, 24]} />
          </mesh>
          <mesh position={[0, -0.52, 0]} material={assets.darkSteelMat}>
            <cylinderGeometry args={[0.34, 0.24, 0.46, 24]} />
          </mesh>
          <mesh position={[0, -0.76, 0]} material={assets.redGlowMat}>
            <torusGeometry args={[0.21, 0.055, 12, 24]} />
          </mesh>
          {fireIntensity > 0.02 && (
            <group position={[0, -0.78, 0]} layers={NOINK}>
              <mesh
                position={[0, -1.15 * fireIntensity, 0]}
                scale={[1.0 + 0.12 * Math.sin(t * 36), fireIntensity, 1.0 + 0.12 * Math.cos(t * 31)]}
                material={assets.flameOuterMat}
                layers={NOINK}
              >
                <coneGeometry args={[0.88, 2.45, 20, 1, true]} />
              </mesh>
              <mesh
                position={[0, -0.95 * fireIntensity, 0]}
                scale={[1.0 + 0.1 * Math.cos(t * 44), fireIntensity, 1.0 + 0.1 * Math.sin(t * 39)]}
                material={assets.flameMidMat}
                layers={NOINK}
              >
                <coneGeometry args={[0.58, 1.98, 20, 1, true]} />
              </mesh>
              <mesh
                position={[0, -0.68 * fireIntensity, 0]}
                scale={[1.0, fireIntensity, 1.0]}
                material={assets.flameCoreMat}
                layers={NOINK}
              >
                <coneGeometry args={[0.32, 1.40, 16, 1, true]} />
              </mesh>
              {SPARK_SEEDS.map((sp, k) => {
                const prog = (t * sp.speed + sp.ph) % 1.0;
                const sr = prog * sp.spread;
                const sy = -0.25 - prog * 2.25;
                return (
                  <mesh
                    key={k}
                    position={[Math.cos(sp.a) * sr, sy, Math.sin(sp.a) * sr]}
                    material={assets.sparkMat}
                    layers={NOINK}
                  >
                    <sphereGeometry args={[0.048 * (1 - prog * 0.65), 6, 6]} />
                  </mesh>
                );
              })}
            </group>
          )}
        </group>
      )}
    </group>
  );
};

/**
 * Exact ep05 Shot #01 Signature Series Opening HUD:
 * Kinetic rolling gold "$0 -> $1.000.000.000" counter with cube-impact slam bump & warm studio flash!
 */
export const BillionHookOverlay: React.FC<{
  t: number;
  finalLabel?: string;
  /** Optional series episode pill below $1.000.000.000 (prevents repost-swipes by returning ep05 viewers!) */
  seriesTag?: string;
}> = ({ t, finalLabel = "$1.000.000.000", seriesTag }) => {
  const rollP = clamp01((t - 0.04) / 0.42);
  const easedRoll = 1 - Math.pow(1 - rollP, 3);
  const pop = easeOutBack((t - 0.04) / 0.30);
  const tagPop = easeOutBack((t - 0.16) / 0.28);
  const slamBump =
    t >= 0.26 && t < 0.50
      ? 1 + 0.12 * Math.sin(((t - 0.26) / 0.24) * Math.PI)
      : 1.0;
  const val = Math.round(easedRoll * 1_000_000_000);
  const formatted =
    rollP >= 0.99
      ? finalLabel
      : "$" + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const flashOpacity =
    t >= 0.24 && t < 0.54 ? Math.max(0, 1 - Math.abs(t - 0.30) / 0.24) * 0.45 : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
      {flashOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(circle at 50% 45%, rgba(255, 232, 130, ${flashOpacity.toFixed(3)}), transparent 68%)`,
          }}
        />
      )}
      <div
        style={{
          marginTop: SAFE_ZONES.combined.top + 8,
          transform: `scale(${((0.76 + 0.24 * pop) * slamBump).toFixed(4)})`,
          opacity: clamp01(t / 0.12),
          fontFamily: '"Arial Black", "Montserrat", sans-serif',
          fontWeight: 900,
          fontSize: 96,
          letterSpacing: "0.02em",
          color: "#FFE85C",
          WebkitTextStroke: "5px #140f1c",
          paintOrder: "stroke fill",
          textShadow:
            "0 8px 0 #140f1c, 0 0 42px rgba(255, 220, 72, 0.72), 0 16px 34px rgba(0,0,0,0.7)",
          textAlign: "center",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {formatted}
      </div>
      {seriesTag && t >= 0.14 && (
        <div
          style={{
            marginTop: 10,
            transform: `scale(${(0.75 + 0.25 * tagPop).toFixed(4)})`,
            opacity: clamp01((t - 0.14) / 0.14),
            background: "rgba(11, 16, 30, 0.92)",
            border: "3px solid #ffd24a",
            borderRadius: 14,
            padding: "8px 26px",
            boxShadow: "0 8px 22px rgba(0,0,0,0.6), 0 0 18px rgba(255,210,74,0.35)",
            fontFamily: '"Arial Black", "Montserrat", sans-serif',
            fontWeight: 900,
            fontSize: 30,
            letterSpacing: "0.08em",
            color: "#ffffff",
          }}
        >
          {seriesTag}
        </div>
      )}
    </AbsoluteFill>
  );
};
