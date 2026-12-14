import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { createBillionTextures } from "../../engine/BillionArenaProps";
import { NOINK } from "../../engine/ink";
import { makePaddleTexture, makePropBillTextures } from "./screens";

export interface AuctionWorldProps {
  t: number;
  boardTex: THREE.CanvasTexture;
  ribbonTex: THREE.CanvasTexture;
  creditTex: THREE.CanvasTexture;
  showHookBills: boolean;
  vaultDropP: number; // 0..1 opening drop slam
  gavelLift: number; // 0 = resting on block, 1 = raised high in air
  gavelSlamP: number; // 0..1 post-impact shockwave ring
  markusPaddleUp: number; // 0..1 paddle lift height
  heinrichPaddleUp: number; // 0..1 paddle lift height
  crowdPaddlesUp: number; // 0..1 VIP crowd bidding wave
  vaultDoorOpen: number; // 0..1 Act 5 glass door swinging open cleanly to right!
  showPropBill: boolean;
  billFlipP: number; // 0 = front ($100), 1 = flipped 180deg (SPIELGELD!)
  jackpotBurst: number; // 0..1 Act 5 cascading gold $100 rain
  isCrimson: boolean;
  showRibbon?: boolean;
}

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const HOOK_BILLS = Array.from({ length: 26 }, (_, i) => ({
  angle: (i / 26) * Math.PI * 2 + seeded(i, 1) * 0.45,
  r0: 1.15 + seeded(i, 2) * 0.55,
  rSpeed: 0.85 + seeded(i, 3) * 1.1,
  y0: 0.7 + seeded(i, 4) * 2.4,
  ySpeed: 0.35 + seeded(i, 5) * 0.65,
  spinX: 2.1 + seeded(i, 6) * 3.0,
  spinY: 1.9 + seeded(i, 7) * 2.8,
  ph: seeded(i, 8) * Math.PI * 2,
}));

const RAIN_BILLS = Array.from({ length: 42 }, (_, i) => ({
  x: (seeded(i, 11) - 0.5) * 7.8,
  z: -4.2 + seeded(i, 12) * 6.8,
  y0: 6.4 + seeded(i, 13) * 4.5,
  speed: 1.85 + seeded(i, 14) * 1.35,
  sway: 0.35 + seeded(i, 15) * 0.5,
  ph: seeded(i, 16) * Math.PI * 2,
}));

const DUST_COUNT = 95;
const VIP_PADDLE_NUMS = ["#12", "#28", "#35", "#41", "#19", "#49"];

/** Reusable warm 3-candle gilded wall sconce matching cover.png */
const WallSconce: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  brassMat: THREE.Material;
  bulbMat: THREE.Material;
  haloMat: THREE.Material;
}> = ({ position, rotation = [0, 0, 0], brassMat, bulbMat, haloMat }) => (
  <group position={position} rotation={rotation}>
    {/* Ornate brass backplate */}
    <mesh material={brassMat}>
      <boxGeometry args={[0.24, 0.42, 0.06]} />
    </mesh>
    {/* Curved brass bracket bar */}
    <mesh position={[0, -0.08, 0.14]} material={brassMat}>
      <boxGeometry args={[0.48, 0.05, 0.06]} />
    </mesh>
    {/* 3 glowing warm candle sconces */}
    {[-0.20, 0, 0.20].map((bx, i) => (
      <group key={i} position={[bx, i === 1 ? 0.08 : 0.02, 0.18]}>
        <mesh position={[0, -0.05, 0]} material={brassMat}>
          <cylinderGeometry args={[0.045, 0.03, 0.06, 8]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} material={bulbMat} layers={NOINK}>
          <cylinderGeometry args={[0.035, 0.05, 0.14, 10]} />
        </mesh>
      </group>
    ))}
    {/* Soft warm golden halo glow */}
    <mesh position={[0, 0.06, 0.22]} material={haloMat} layers={NOINK}>
      <planeGeometry args={[1.65, 1.45]} />
    </mesh>
  </group>
);

export const AuctionWorld: React.FC<AuctionWorldProps> = ({
  t,
  boardTex,
  ribbonTex,
  creditTex,
  showHookBills,
  vaultDropP,
  gavelLift,
  gavelSlamP,
  markusPaddleUp,
  heinrichPaddleUp,
  crowdPaddlesUp,
  vaultDoorOpen,
  showPropBill,
  billFlipP,
  jackpotBurst,
  isCrimson,
  showRibbon = true,
}) => {
  const billionTex = useMemo(() => createBillionTextures("$1.000.000.000"), []);
  const propBillTex = useMemo(() => makePropBillTextures(), []);
  const paddle07 = useMemo(() => makePaddleTexture("#07", "#38b6ff"), []);
  const paddle14 = useMemo(() => makePaddleTexture("#14", "#ff9b3d"), []);
  const vipPaddleTexs = useMemo(
    () => VIP_PADDLE_NUMS.map((n) => makePaddleTexture(n, "#e8b93e")),
    []
  );

  useEffect(() => {
    return () => {
      billionTex.dispose();
      propBillTex.dispose();
      paddle07.dispose();
      paddle14.dispose();
      vipPaddleTexs.forEach((tx) => tx.dispose());
    };
  }, [billionTex, propBillTex, paddle07, paddle14, vipPaddleTexs]);

  // Cover-matched warm mahogany, luminous emerald-teal paneling & gilded brass materials!
  const mats = useMemo(() => {
    const mk = (params: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(params);
      applyKlausWorldShader(m);
      return m;
    };
    const floorMarble = mk({ color: "#2d1d16", roughness: 0.44, metalness: 0.12 });
    const carpetEmerald = mk({ color: "#155442", roughness: 0.90, metalness: 0.02 });
    const mahoganyWall = mk({ color: "#5e331c", roughness: 0.64, metalness: 0.06 });
    const mahoganyDark = mk({ color: "#3d2012", roughness: 0.58, metalness: 0.08 });
    const mahoganyTrim = mk({ color: "#7c4524", roughness: 0.52, metalness: 0.10 });
    const emeraldPanel = mk({ color: "#1d574a", roughness: 0.68, metalness: 0.06 });
    const emeraldCurtain = mk({ color: "#144237", roughness: 0.88, metalness: 0.02 });
    const brassGold = mk({ color: "#e5b443", roughness: 0.26, metalness: 0.72 });
    const darkMarble = mk({ color: "#241918", roughness: 0.36, metalness: 0.18 });
    const deskWood = mk({ color: "#5c301b", roughness: 0.54, metalness: 0.08 });
    const gavelWood = mk({ color: "#803b1d", roughness: 0.42, metalness: 0.08 });
    const cashBlock = mk({ map: billionTex.cashTex, roughness: 0.72, metalness: 0.02 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#fff8e8",
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const goldStripEmissive = new THREE.MeshStandardMaterial({
      color: "#ffe07d",
      emissive: "#ffc23b",
      emissiveIntensity: 1.25,
      roughness: 0.3,
    });
    const crimsonStripEmissive = new THREE.MeshStandardMaterial({
      color: "#ff2e3d",
      emissive: "#ff1424",
      emissiveIntensity: 1.42, // Calibrated under ACES_FILMIC
      roughness: 0.3,
    });
    const sconceBulbMat = new THREE.MeshBasicMaterial({
      color: "#fff3c4",
      toneMapped: false,
    });
    const billFlyMat = new THREE.MeshStandardMaterial({
      map: billionTex.billTex,
      roughness: 0.68,
      side: THREE.DoubleSide,
    });

    // Soft radial golden sconce glow halo
    const hc = document.createElement("canvas");
    hc.width = 128;
    hc.height = 128;
    const hctx = hc.getContext("2d")!;
    const hgrd = hctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    hgrd.addColorStop(0, "rgba(255, 224, 128, 0.72)");
    hgrd.addColorStop(0.4, "rgba(255, 185, 72, 0.25)");
    hgrd.addColorStop(1, "rgba(255, 160, 40, 0)");
    hctx.fillStyle = hgrd;
    hctx.fillRect(0, 0, 128, 128);
    const haloTex = new THREE.CanvasTexture(hc);
    const sconceHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Soft volumetric golden spotlight cone shining down on the $1B vault (exact cover.png mood!)
    const sc = document.createElement("canvas");
    sc.width = 128;
    sc.height = 256;
    const sctx = sc.getContext("2d")!;
    const sgrd = sctx.createLinearGradient(0, 0, 0, 256);
    sgrd.addColorStop(0, "rgba(255, 225, 130, 0.28)");
    sgrd.addColorStop(0.55, "rgba(255, 200, 95, 0.14)");
    sgrd.addColorStop(1, "rgba(255, 190, 80, 0.0)");
    sctx.fillStyle = sgrd;
    sctx.fillRect(0, 0, 128, 256);
    const spotTex = new THREE.CanvasTexture(sc);
    const spotBeamMat = new THREE.MeshBasicMaterial({
      map: spotTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      floorMarble,
      carpetEmerald,
      mahoganyWall,
      mahoganyDark,
      mahoganyTrim,
      emeraldPanel,
      emeraldCurtain,
      brassGold,
      darkMarble,
      deskWood,
      gavelWood,
      cashBlock,
      glassMat,
      goldStripEmissive,
      crimsonStripEmissive,
      sconceBulbMat,
      sconceHaloMat,
      spotBeamMat,
      billFlyMat,
    };
  }, [billionTex]);

  useEffect(() => {
    return () => {
      mats.sconceHaloMat.map?.dispose();
      mats.spotBeamMat.map?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Deterministic floating golden dust motes
  const dustGeo = useMemo(() => {
    const arr = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      arr[i * 3] = (seeded(i, 31) - 0.5) * 10.5;
      arr[i * 3 + 1] = 0.5 + seeded(i, 32) * 5.8;
      arr[i * 3 + 2] = -5.5 + seeded(i, 33) * 11.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  const dustMat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const grd = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, "rgba(255,235,168,0.95)");
    grd.addColorStop(0.45, "rgba(255,205,100,0.35)");
    grd.addColorStop(1, "rgba(255,205,100,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return new THREE.PointsMaterial({
      map: tex,
      size: 0.14,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      dustGeo.dispose();
      dustMat.map?.dispose();
      dustMat.dispose();
    };
  }, [dustGeo, dustMat]);

  const accentStripMat = isCrimson ? mats.crimsonStripEmissive : mats.goldStripEmissive;

  // Vault drop bounce easing for Hook (0 -> 0.55s)
  const dropY = vaultDropP < 1 ? Math.pow(1 - vaultDropP, 2.2) * 3.8 : 0;

  // FIXED GAVEL ROTATION: negative Z rotation swings hammer head (at -X) cleanly UPWARD into the air!
  // At gavelLift=0, gavelRotZ=0 -> bottom of hammer head kisses top of brass block cleanly with ZERO clipping!
  const gavelRotZ = -gavelLift * 1.05;

  // FIXED VAULT GLASS DOOR: Hinged on RIGHT corner (+0.90, +0.92), swings cleanly +2.25 rad (+129°) wide open to the RIGHT
  // completely clear of both the camera and the mahogany auctioneer podium on the left!
  const doorAngle = vaultDoorOpen * 2.25;

  return (
    <group>
      {/* === 1. FLOOR, EMERALD CARPET AISLE & STAGE DAIS === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow material={mats.floorMarble}>
        <planeGeometry args={[18, 22]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 2.6]} receiveShadow material={mats.carpetEmerald}>
        <planeGeometry args={[2.3, 12.6]} />
      </mesh>
      {[-1.18, 1.18].map((x) => (
        <mesh key={x} position={[x, 0.015, 2.6]} material={accentStripMat} layers={NOINK}>
          <boxGeometry args={[0.07, 0.02, 12.6]} />
        </mesh>
      ))}

      {/* Raised Mahogany Auction Stage Dais */}
      <mesh position={[0, 0.21, -3.55]} receiveShadow castShadow material={mats.mahoganyDark}>
        <boxGeometry args={[10.4, 0.42, 4.9]} />
      </mesh>
      <mesh position={[0, 0.425, -1.12]} material={accentStripMat} layers={NOINK}>
        <boxGeometry args={[10.4, 0.05, 0.08]} />
      </mesh>
      <mesh position={[0, 0.105, -0.82]} receiveShadow castShadow material={mats.darkMarble}>
        <boxGeometry args={[3.4, 0.21, 0.58]} />
      </mesh>

      {/* === 2. COVER-MATCHED LUXURY ARCHITECTURE: MAHOGANY + EMERALD PANELS + SCONCES + COFFERED CEILING === */}
      {/* Back Stage Wall (z = -6.25) */}
      <mesh position={[0, 4.2, -6.25]} receiveShadow material={mats.mahoganyWall}>
        <boxGeometry args={[15.0, 9.2, 0.35]} />
      </mesh>
      {/* Emerald-teal inset luxury panels & gold molding across back wall */}
      {[-4.35, -2.25, 0, 2.25, 4.35].map((x) => (
        <group key={`bw_${x}`} position={[x, 0, -6.04]}>
          {/* Lower mahogany wainscoting panel */}
          <mesh position={[0, 1.25, 0]} material={mats.mahoganyDark}>
            <boxGeometry args={[1.76, 1.95, 0.07]} />
          </mesh>
          <mesh position={[0, 2.28, 0.02]} material={mats.brassGold}>
            <boxGeometry args={[1.95, 0.07, 0.08]} />
          </mesh>
          {/* Upper luminous emerald-teal panel with gold inner frame */}
          <mesh position={[0, 4.45, 0]} material={mats.emeraldPanel}>
            <boxGeometry args={[1.72, 3.85, 0.06]} />
          </mesh>
          <mesh position={[0, 6.45, 0.03]} material={mats.brassGold}>
            <boxGeometry args={[1.95, 0.09, 0.09]} />
          </mesh>
        </group>
      ))}
      {/* Back Wall Warm 3-Candle Sconces flanking the stage LED board */}
      {[-3.45, 3.45].map((sx) => (
        <WallSconce
          key={`bs_${sx}`}
          position={[sx, 3.65, -5.98]}
          brassMat={mats.brassGold}
          bulbMat={mats.sconceBulbMat}
          haloMat={mats.sconceHaloMat}
        />
      ))}

      {/* Side Walls (x = ±5.9) with emerald-teal panels, draped curtains & glowing sconces */}
      {[-5.9, 5.9].map((wx) => {
        const inward = wx < 0 ? 1 : -1;
        const rotY = wx < 0 ? Math.PI / 2 : -Math.PI / 2;
        return (
          <group key={`sw_${wx}`}>
            <mesh position={[wx, 4.2, 1.0]} receiveShadow material={mats.mahoganyWall}>
              <boxGeometry args={[0.35, 9.2, 15.8]} />
            </mesh>
            {/* Horizontal chair rail & crown brass trim */}
            <mesh position={[wx + inward * 0.20, 2.28, 1.0]} material={mats.brassGold}>
              <boxGeometry args={[0.08, 0.08, 15.2]} />
            </mesh>
            <mesh position={[wx + inward * 0.20, 6.65, 1.0]} material={mats.brassGold}>
              <boxGeometry args={[0.10, 0.12, 15.2]} />
            </mesh>
            {[-4.0, -1.0, 2.0, 5.0].map((pz) => (
              <group key={`sp_${wx}_${pz}`} position={[wx + inward * 0.19, 0, pz]} rotation={[0, rotY, 0]}>
                {/* Luminous emerald-teal wall panel */}
                <mesh position={[0, 4.42, 0]} material={mats.emeraldPanel}>
                  <boxGeometry args={[2.15, 3.85, 0.06]} />
                </mesh>
                {/* Gold picture-frame trim */}
                <mesh position={[0, 6.32, 0.02]} material={mats.brassGold}>
                  <boxGeometry args={[2.22, 0.07, 0.07]} />
                </mesh>
                <mesh position={[0, 2.52, 0.02]} material={mats.brassGold}>
                  <boxGeometry args={[2.22, 0.07, 0.07]} />
                </mesh>
                {/* Draped emerald velvet curtains on panel edges */}
                {[-1.08, 1.08].map((cx) => (
                  <mesh key={cx} position={[cx, 4.45, 0.08]} material={mats.emeraldCurtain}>
                    <boxGeometry args={[0.26, 4.1, 0.14]} />
                  </mesh>
                ))}
                {/* Glowing 3-candle gold wall sconce */}
                <WallSconce
                  position={[0, 3.85, 0.06]}
                  brassMat={mats.brassGold}
                  bulbMat={mats.sconceBulbMat}
                  haloMat={mats.sconceHaloMat}
                />
              </group>
            ))}
          </group>
        );
      })}

      {/* REAR GALLERY WALL BEHIND VIP AUDIENCE (z = 8.2) — Rich emerald panels, mahogany pilasters & sconces so reverse crowd shots glow! */}
      <group position={[0, 0, 8.2]}>
        <mesh position={[0, 4.2, 0]} material={mats.mahoganyWall}>
          <boxGeometry args={[15.0, 9.2, 0.35]} />
        </mesh>
        {/* Horizontal brass molding across rear wall */}
        <mesh position={[0, 2.45, -0.22]} material={mats.brassGold}>
          <boxGeometry args={[13.6, 0.09, 0.08]} />
        </mesh>
        <mesh position={[0, 6.35, -0.22]} material={mats.brassGold}>
          <boxGeometry args={[13.6, 0.11, 0.09]} />
        </mesh>
        {/* 5 Emerald-teal framed luxury alcoves + warm sconces behind the VIP gallery! */}
        {[-4.2, -2.1, 0, 2.1, 4.2].map((rx, idx) => (
          <group key={`rw_${rx}`} position={[rx, 0, -0.20]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 4.35, 0]} material={mats.emeraldPanel}>
              <boxGeometry args={[1.66, 3.55, 0.06]} />
            </mesh>
            {/* Gold frame border */}
            <mesh position={[0, 6.12, 0.02]} material={mats.brassGold}>
              <boxGeometry args={[1.74, 0.07, 0.07]} />
            </mesh>
            <mesh position={[0, 2.58, 0.02]} material={mats.brassGold}>
              <boxGeometry args={[1.74, 0.07, 0.07]} />
            </mesh>
            {/* Mahogany pilaster dividers */}
            <mesh position={[1.05, 4.2, 0.06]} material={mats.mahoganyTrim}>
              <boxGeometry args={[0.34, 7.2, 0.18]} />
            </mesh>
            {/* Glowing 3-candle gold sconces on alternating bays */}
            {idx % 2 === 1 && (
              <WallSconce
                position={[0, 3.85, 0.06]}
                brassMat={mats.brassGold}
                bulbMat={mats.sconceBulbMat}
                haloMat={mats.sconceHaloMat}
              />
            )}
          </group>
        ))}
        {/* Center chandelier-style twin sconce over the aisle */}
        <WallSconce
          position={[0, 4.15, -0.24]}
          rotation={[0, Math.PI, 0]}
          brassMat={mats.brassGold}
          bulbMat={mats.sconceBulbMat}
          haloMat={mats.sconceHaloMat}
        />
      </group>

      {/* ORNATE COFFERED MAHOGANY CEILING (y = 7.4) matching cover.png! */}
      <mesh position={[0, 7.55, 1.0]} material={mats.mahoganyDark}>
        <boxGeometry args={[15.0, 0.35, 16.0]} />
      </mesh>
      {/* Cross mahogany coffer beams with brass edging */}
      {[-4.5, -1.8, 0.9, 3.6, 6.3].map((cz) => (
        <group key={`cbz_${cz}`} position={[0, 7.24, cz]}>
          <mesh material={mats.mahoganyTrim}>
            <boxGeometry args={[12.8, 0.28, 0.34]} />
          </mesh>
          <mesh position={[0, -0.15, 0]} material={mats.brassGold}>
            <boxGeometry args={[12.8, 0.04, 0.36]} />
          </mesh>
        </group>
      ))}
      {[-3.6, -1.2, 1.2, 3.6].map((cx) => (
        <group key={`cbx_${cx}`} position={[cx, 7.24, 1.0]}>
          <mesh material={mats.mahoganyTrim}>
            <boxGeometry args={[0.32, 0.28, 15.2]} />
          </mesh>
        </group>
      ))}

      {/* Grand Fluted Brass & Mahogany Columns along both aisles */}
      {[-4.95, 4.95].map((x) =>
        [-5.2, -2.0, 1.2, 4.4].map((z) => (
          <group key={`${x}_${z}`} position={[x, 0, z]}>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={mats.darkMarble}>
              <boxGeometry args={[0.78, 0.9, 0.78]} />
            </mesh>
            <mesh position={[0, 3.9, 0]} castShadow material={mats.mahoganyTrim}>
              <cylinderGeometry args={[0.28, 0.32, 6.2, 12]} />
            </mesh>
            <mesh position={[0, 6.95, 0]} material={mats.brassGold}>
              <boxGeometry args={[0.78, 0.35, 0.78]} />
            </mesh>
            <mesh position={[0, 3.65, 0]} material={accentStripMat} layers={NOINK}>
              <cylinderGeometry args={[0.34, 0.34, 0.14, 16]} />
            </mesh>
          </group>
        ))
      )}

      {/* Vault spotlight glow handled via warm directional key + sconces (no hard-edged cone over LED board!) */}

      {/* === 3. GRAND AUCTION LED BOARD (4:3 portrait-friendly 3.60x2.70m, 100% readable in 9:16!) === */}
      <group position={[0, 4.35, -5.96]}>
        <mesh material={mats.brassGold} castShadow>
          <boxGeometry args={[3.86, 2.94, 0.16]} />
        </mesh>
        <mesh position={[0, 0, 0.095]} layers={NOINK}>
          <planeGeometry args={[3.60, 2.70]} />
          <meshBasicMaterial map={boardTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Overhead Gold Ribbon Ticker — mounted cleanly above Grand LED Board, hidden on tight board close-ups so top frame stays 100% spotless! */}
      {showRibbon && (
        <group position={[0, 6.72, -5.85]}>
          <mesh material={mats.darkMarble}>
            <boxGeometry args={[5.8, 0.62, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} layers={NOINK}>
            <planeGeometry args={[5.6, 0.54]} />
            <meshBasicMaterial map={ribbonTex} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* === 4. $1.000.000.000 GOLD-FRAMED GLASS VAULT (Right-Center Stage, x=0.95, z=-2.75) === */}
      <group position={[0.95, 0.42, -2.75]} rotation={[0, -0.34, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow material={mats.darkMarble}>
          <boxGeometry args={[2.16, 0.56, 2.16]} />
        </mesh>
        <mesh position={[0, 0.56, 0]} material={accentStripMat} layers={NOINK}>
          <boxGeometry args={[2.22, 0.06, 2.22]} />
        </mesh>

        <group position={[0, 0.59 + dropY, 0]}>
          {/* Dense $1,000,000,000 stacked cash core */}
          <mesh position={[0, 0.88, 0]} castShadow receiveShadow material={mats.cashBlock}>
            <boxGeometry args={[1.64, 1.72, 1.64]} />
          </mesh>

          {/* Gold-brass outer corner frame posts */}
          {[
            [-0.92, -0.92],
            [0.92, -0.92],
            [-0.92, 0.92],
            [0.92, 0.92],
          ].map(([cx, cz], idx) => (
            <mesh key={idx} position={[cx, 0.98, cz]} castShadow material={mats.brassGold}>
              <boxGeometry args={[0.09, 1.96, 0.09]} />
            </mesh>
          ))}
          {[0.03, 1.95].map((ry) => (
            <group key={ry} position={[0, ry, 0]}>
              <mesh position={[0, 0, -0.92]} material={mats.brassGold}>
                <boxGeometry args={[1.92, 0.08, 0.08]} />
              </mesh>
              <mesh position={[0, 0, 0.92]} material={mats.brassGold}>
                <boxGeometry args={[1.92, 0.08, 0.08]} />
              </mesh>
              <mesh position={[-0.92, 0, 0]} material={mats.brassGold}>
                <boxGeometry args={[0.08, 0.08, 1.92]} />
              </mesh>
              <mesh position={[0.92, 0, 0]} material={mats.brassGold}>
                <boxGeometry args={[0.08, 0.08, 1.92]} />
              </mesh>
            </group>
          ))}

          {/* Static glass walls (back, left, right, top) */}
          <mesh position={[0, 0.98, -0.92]} material={mats.glassMat} layers={NOINK}>
            <planeGeometry args={[1.82, 1.88]} />
          </mesh>
          <mesh position={[-0.92, 0.98, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glassMat} layers={NOINK}>
            <planeGeometry args={[1.82, 1.88]} />
          </mesh>
          <mesh position={[0.92, 0.98, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glassMat} layers={NOINK}>
            <planeGeometry args={[1.82, 1.88]} />
          </mesh>
          <mesh position={[0, 1.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glassMat} layers={NOINK}>
            <planeGeometry args={[1.82, 1.82]} />
          </mesh>

          {/* FIXED HINGED FRONT GLASS DOOR: Hinged on RIGHT corner (+0.90, +0.92), swings cleanly OUTWARD TO THE RIGHT!
              Zero intersection with the mahogany podium on the left! */}
          <group position={[0.90, 0.98, 0.92]} rotation={[0, doorAngle, 0]}>
            <mesh position={[-0.90, 0, 0]} material={mats.glassMat} layers={NOINK}>
              <planeGeometry args={[1.80, 1.86]} />
            </mesh>
            {/* Brass vertical edge trim & handle on left opening side of door */}
            <mesh position={[-1.76, 0, 0]} material={mats.brassGold}>
              <boxGeometry args={[0.05, 1.86, 0.05]} />
            </mesh>
            <mesh position={[-1.66, 0, 0.05]} material={mats.brassGold}>
              <boxGeometry args={[0.06, 0.34, 0.06]} />
            </mesh>
          </group>
        </group>

        {/* Hook Burst Flying $100 Bills around vault */}
        {showHookBills &&
          HOOK_BILLS.map((b, i) => {
            const p = Math.max(0, Math.min(1, t * 0.65));
            const r = b.r0 + p * b.rSpeed * 1.15;
            const y = b.y0 + Math.sin(t * 2.8 + b.ph) * 0.28 + p * b.ySpeed * 0.65;
            return (
              <mesh
                key={i}
                position={[Math.cos(b.angle) * r, y, Math.sin(b.angle) * r]}
                rotation={[t * b.spinX + b.ph, t * b.spinY, b.ph]}
                material={mats.billFlyMat}
                layers={NOINK}
              >
                <planeGeometry args={[0.36, 0.17]} />
              </mesh>
            );
          })}
      </group>

      {/* === 5. AUCTIONEER PODIUM & FIXED ANIMATED 3D GAVEL (Left-Center Stage, x=-1.15, z=-2.25) === */}
      <group position={[-1.15, 0.42, -2.25]}>
        <mesh position={[0, 0.50, 0]} castShadow receiveShadow material={mats.deskWood}>
          <boxGeometry args={[1.15, 1.00, 0.72]} />
        </mesh>
        <mesh position={[0, 0.52, 0.368]} material={mats.brassGold}>
          <boxGeometry args={[0.92, 0.74, 0.03]} />
        </mesh>
        <mesh position={[0, 0.52, 0.386]} material={mats.mahoganyDark}>
          <boxGeometry args={[0.78, 0.60, 0.02]} />
        </mesh>
        <mesh position={[0, 1.02, 0.02]} castShadow material={mats.mahoganyDark}>
          <boxGeometry args={[1.28, 0.08, 0.84]} />
        </mesh>

        {/* FIXED Brass Sounding Block + Properly Pivoted Mahogany Gavel (zero desk/block penetration!) */}
        <group position={[0.38, 1.06, 0.16]}>
          {/* Sounding block: y=0..0.08 */}
          <mesh position={[0, 0.04, 0]} castShadow material={mats.brassGold}>
            <cylinderGeometry args={[0.14, 0.16, 0.08, 16]} />
          </mesh>
          {/* Impact shockwave ring on VERKAUFT! */}
          {gavelSlamP > 0 && gavelSlamP < 1 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]} layers={NOINK}>
              <ringGeometry args={[0.14 + gavelSlamP * 0.9, 0.24 + gavelSlamP * 0.95, 24]} />
              <meshBasicMaterial
                color="#ff4858"
                transparent
                opacity={(1 - gavelSlamP) * 0.9}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          )}
          {/* Pivoted Gavel Handle & Hammer Head:
              Pivot sits at y=0.185 (0.08 block top + 0.10 half-head + 0.005 clearance).
              Negative Z rotation swings hammer head (x=-0.28) cleanly UPWARD into the air! */}
          <group position={[0.28, 0.185, 0]} rotation={[0, 0, gavelRotZ]}>
            <mesh position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.gavelWood}>
              <cylinderGeometry args={[0.022, 0.026, 0.34, 10]} />
            </mesh>
            <mesh position={[-0.28, 0, 0]} castShadow material={mats.gavelWood}>
              <cylinderGeometry args={[0.062, 0.062, 0.20, 12]} />
            </mesh>
            <mesh position={[-0.28, 0.072, 0]} material={mats.brassGold}>
              <cylinderGeometry args={[0.066, 0.066, 0.026, 12]} />
            </mesh>
            <mesh position={[-0.28, -0.072, 0]} material={mats.brassGold}>
              <cylinderGeometry args={[0.066, 0.066, 0.026, 12]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* === 6. FRONT-ROW RIVAL VIP DESKS (FIXED PADDLES: behind desk & handle strictly below frame, ZERO clipping!) === */}
      {/* Markus Desk (#07) */}
      <group position={[-0.92, 0, 2.65]}>
        <mesh position={[0, 0.44, -0.45]} castShadow receiveShadow material={mats.deskWood}>
          <boxGeometry args={[1.28, 0.88, 0.56]} />
        </mesh>
        <mesh position={[0, 0.90, -0.45]} material={mats.brassGold}>
          <boxGeometry args={[1.34, 0.05, 0.60]} />
        </mesh>
        {/* FIXED Auction Paddle #07: tucked close beside Markus's raised hand (x=-0.35, world x=-1.27) so it fits cleanly in 9:16 two-shots AND close-ups! */}
        <group
          position={[-0.35, 1.12 + markusPaddleUp * 0.52, 0.02]}
          rotation={[0, 0.12, 0.05 - markusPaddleUp * 0.05]}
        >
          {/* Wooden handle strictly BELOW the gold card frame (top at -0.20, bottom at -0.52) */}
          <mesh position={[0, -0.36, 0]} material={mats.gavelWood}>
            <cylinderGeometry args={[0.022, 0.024, 0.32, 8]} />
          </mesh>
          <mesh material={mats.brassGold}>
            <boxGeometry args={[0.36, 0.40, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} layers={NOINK}>
            <planeGeometry args={[0.32, 0.36]} />
            <meshBasicMaterial map={paddle07} />
          </mesh>
          <mesh position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]} layers={NOINK}>
            <planeGeometry args={[0.32, 0.36]} />
            <meshBasicMaterial map={paddle07} />
          </mesh>
        </group>
      </group>

      {/* Heinrich Desk (#14) + Live Credit Limit Terminal */}
      <group position={[0.92, 0, 2.65]}>
        <mesh position={[0, 0.44, -0.45]} castShadow receiveShadow material={mats.deskWood}>
          <boxGeometry args={[1.28, 0.88, 0.56]} />
        </mesh>
        <mesh position={[0, 0.90, -0.45]} material={mats.brassGold}>
          <boxGeometry args={[1.34, 0.05, 0.60]} />
        </mesh>
        {/* FIXED Auction Paddle #14: tucked close beside Heinrich's raised hand (x=+0.35, world x=+1.27) so it fits cleanly in 9:16 two-shots AND close-ups! */}
        <group
          position={[0.35, 1.12 + heinrichPaddleUp * 0.52, 0.02]}
          rotation={[0, -0.12, -0.05 + heinrichPaddleUp * 0.05]}
        >
          <mesh position={[0, -0.36, 0]} material={mats.gavelWood}>
            <cylinderGeometry args={[0.022, 0.024, 0.32, 8]} />
          </mesh>
          <mesh material={mats.brassGold}>
            <boxGeometry args={[0.36, 0.40, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} layers={NOINK}>
            <planeGeometry args={[0.32, 0.36]} />
            <meshBasicMaterial map={paddle14} />
          </mesh>
          <mesh position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]} layers={NOINK}>
            <planeGeometry args={[0.32, 0.36]} />
            <meshBasicMaterial map={paddle14} />
          </mesh>
        </group>

        {/* Heinrich's VIP Credit Limit Terminal on dedicated outer side pedestal (zero foreground clash with #14 paddle or subtitles!) */}
        <group position={[0.98, 0, -0.50]}>
          {/* Brass pedestal column & base (stops cleanly below tilted screen at y=0.90) */}
          <mesh position={[0, 0.45, 0.04]} castShadow material={mats.mahoganyDark}>
            <cylinderGeometry args={[0.07, 0.11, 0.90, 12]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} receiveShadow material={mats.brassGold}>
            <cylinderGeometry args={[0.20, 0.22, 0.08, 14]} />
          </mesh>
          <group position={[0, 1.18, 0]} rotation={[0.14, Math.PI - 0.14, 0]}>
            <mesh material={mats.darkMarble}>
              <boxGeometry args={[0.78, 0.50, 0.06]} />
            </mesh>
            <mesh position={[0, 0, 0.036]} layers={NOINK}>
              <planeGeometry args={[0.72, 0.44]} />
              <meshBasicMaterial map={creditTex} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>

      {/* === 7. TIERED VIP AUDIENCE ROWS (z=4.55 & z=6.15) + FIXED SOLID MULTI-NUMBER PADDLES === */}
      {[4.55, 6.15].map((rz, rowIdx) => (
        <group key={rz} position={[0, rowIdx * 0.46, rz]}>
          {rowIdx > 0 && (
            <mesh position={[0, -0.23, 0.35]} receiveShadow material={mats.mahoganyDark}>
              <boxGeometry args={[10.8, 0.46, 2.2]} />
            </mesh>
          )}
          <group position={[0, 0, -0.42]}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={mats.deskWood}>
              <boxGeometry args={[7.2, 0.84, 0.36]} />
            </mesh>
            <mesh position={[0, 0.86, 0]} material={mats.brassGold}>
              <boxGeometry args={[7.25, 0.05, 0.40]} />
            </mesh>
            {/* FIXED VIP Crowd Paddles: positioned cleanly behind the rail (z=+0.28),
                solid brass-framed cards with diverse numbers, handle strictly BELOW card bottom (y=-0.34)! */}
            {crowdPaddlesUp > 0.02 &&
              [-2.15, -1.15, -0.08, 0.96, 1.95, 2.82].map((px, pi) => {
                const wave = Math.sin(t * 7.5 + pi * 1.9 + rowIdx * 2.4) * 0.16;
                const lift = Math.max(0, crowdPaddlesUp * (0.85 + wave));
                const pTex = vipPaddleTexs[(pi + rowIdx * 3) % vipPaddleTexs.length];
                return (
                  <group key={pi} position={[px, 1.24 + lift * 0.78, 0.28]}>
                    {/* Wooden handle strictly below the card bottom edge (-0.19 -> -0.51) */}
                    <mesh position={[0, -0.35, 0]} material={mats.gavelWood}>
                      <cylinderGeometry args={[0.018, 0.020, 0.32, 6]} />
                    </mesh>
                    {/* Solid thin brass paddle backing */}
                    <mesh material={mats.brassGold}>
                      <boxGeometry args={[0.34, 0.38, 0.024]} />
                    </mesh>
                    {/* Forward-facing number face (-Z toward stage camera) */}
                    <mesh position={[0, 0, -0.016]} rotation={[0, Math.PI, 0]} layers={NOINK}>
                      <planeGeometry args={[0.30, 0.34]} />
                      <meshBasicMaterial map={pTex} />
                    </mesh>
                    {/* Rear number face (+Z) */}
                    <mesh position={[0, 0, 0.016]} layers={NOINK}>
                      <planeGeometry args={[0.30, 0.34]} />
                      <meshBasicMaterial map={pTex} />
                    </mesh>
                  </group>
                );
              })}
          </group>
        </group>
      ))}

      {/* === 8. ACT 5 MACRO 3D FLIPPING $100 BILL -> RED "SPIELGELD" STAMP === */}
      {showPropBill && (
        <group
          position={[0.82, 2.15, -0.85]}
          rotation={[0.04, billFlipP * Math.PI, -0.05]}
        >
          <mesh position={[0, 0, 0.004]} layers={NOINK}>
            <planeGeometry args={[1.22, 0.57]} />
            <meshBasicMaterial map={propBillTex.front} />
          </mesh>
          <mesh position={[0, 0, -0.004]} rotation={[0, Math.PI, 0]} layers={NOINK}>
            <planeGeometry args={[1.22, 0.57]} />
            <meshBasicMaterial map={propBillTex.back} />
          </mesh>
        </group>
      )}

      {/* === 9. ACT 5 GOLD JACKPOT CASCADING $100 CASH RAIN (+$8.9B!) === */}
      {jackpotBurst > 0.01 &&
        RAIN_BILLS.map((b, i) => {
          const y = ((b.y0 - t * b.speed) % 7.4 + 7.4) % 7.4 + 0.1;
          const x = b.x + Math.sin(t * 2.4 + b.ph) * b.sway;
          return (
            <mesh
              key={i}
              position={[x, y, b.z]}
              rotation={[t * 2.2 + b.ph, t * 2.8 + b.ph, Math.sin(t * 3 + b.ph) * 0.6]}
              material={mats.billFlyMat}
              layers={NOINK}
            >
              <planeGeometry args={[0.34, 0.16]} />
            </mesh>
          );
        })}

      {/* === 10. DETERMINISTIC FLOATING GOLDEN DUST === */}
      <points
        geometry={dustGeo}
        material={dustMat}
        position={[Math.sin(t * 0.25) * 0.22, Math.cos(t * 0.18) * 0.15, 0]}
        layers={NOINK}
      />
    </group>
  );
};
