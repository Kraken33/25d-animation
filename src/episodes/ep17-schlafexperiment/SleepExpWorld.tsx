import React, { useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import {
  drawCalendarTex,
  drawEcgMonitorTex,
  drawEegChartTex,
  drawMicConsoleTex,
  drawNoContactSignTex,
  drawO2MeterTex,
  drawPodPlaqueTex,
  drawWatchDialTex,
  makeCanvasTex,
} from "./screens";

export const ZONE_ROULETTE_X = 0;
export const ZONE_EXTERIOR_X = -40;
export const ZONE_BUNKER_X = 40;
export const ZONE_INFIRMARY_X = 90;
export const ZONE_ARMY_X = -90;
export const ZONE_MACRO_Y = 30;

export type MacroMode17 =
  | "none"
  | "blackout_eye"
  | "gas_valve"
  | "calendar"
  | "no_contact"
  | "mic_console"
  | "watch"
  | "o2_meter"
  | "intercom_grille"
  | "morphine_tray"
  | "ecg_monitor"
  | "eeg_chart"
  | "strap_unbuckle";

export type SleepExpWorldProps = {
  t: number;
  shotIndex: number;
  shotP: number;
  // Zone A Roulette
  rouletteOffset: number; // slides carousel pods along X
  roulettePaperCount: number; // 0..10 pages slapping onto Akte 015 pod
  rouletteEyePeek: boolean;
  // Zone C Bunker & Chamber
  portholePaperCount: number; // 0..14 pages pasted onto chamber porthole
  portholeEyeVisible: boolean;
  doorOpen: number; // 0 closed .. 1 open
  gasOpacity: number; // 0 .. 0.6
  waterVisible: boolean;
  flashlightAngle: number;
  droppedFlashlightVisible: boolean;
  restraintChairVisible: boolean;
  capOnFloorVisible: boolean;
  muzzleFlash: number; // 0 .. 1
  // Zone D Macro Stage
  macroMode: MacroMode17;
  calendarDay: number;
  calendarFlipP: number;
  valveTurns: number;
  valvePressure: number; // 0..1
  vuLevels: [number, number, number, number, number];
  activeToggle: number;
  intercomPressed: boolean;
  intercomPulse: number; // 0..1
  watchHour: number;
  watchMin: number;
  morphineCount: number; // 1..10
  ecgFlatline: boolean;
  ecgFlatP: number;
  eegMode: "normal_to_flat" | "deep_sleep_to_flat";
  strapUnbuckleP: number; // 0..1
  // Zone E Infirmary
  surgicalLampOn: boolean;
};

function makeKlausMat(
  color: string,
  roughness = 0.88,
  metalness = 0.06,
  extra?: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
  applyKlausWorldShader(m);
  return m;
}

/** Deterministic concrete/riveted bunker wall texture (drawn synchronously in useMemo). */
function createBunkerWallTex(baseHex: string, panelLineHex: string, rivetHex: string) {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    // Subtle vertical grime gradient
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0.22)");
    g.addColorStop(0.45, "rgba(255,255,235,0.04)");
    g.addColorStop(1, "rgba(0,0,0,0.34)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Steel panel seams
    ctx.strokeStyle = panelLineHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    // Rivets along seams
    ctx.fillStyle = rivetHex;
    for (let x = 22; x < w; x += 48) {
      for (const y of [18, h * 0.5 - 16, h * 0.5 + 16, h - 18]) {
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }).tex;
}

/** Torn book page texture with printed Russian/German dense text lines & grime stain. */
function createBookPageTex() {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = "#dfd7bc";
    ctx.fillRect(0, 0, w, h);
    // Stain smudge
    const g = ctx.createRadialGradient(w * 0.65, h * 0.72, 12, w * 0.65, h * 0.72, 120);
    g.addColorStop(0, "rgba(74, 58, 36, 0.42)");
    g.addColorStop(1, "rgba(74, 58, 36, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Dense printed lines
    ctx.fillStyle = "rgba(38, 34, 28, 0.52)";
    for (let y = 26; y < h - 22; y += 16) {
      const len = y % 64 === 0 ? w * 0.58 : w * 0.78;
      ctx.fillRect(22, y, len, 4);
    }
    ctx.strokeStyle = "#26211c";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  }).tex;
}

/** Single staring eye texture for blackout (#04) and porthole slit (#03, #45, #47). */
function createStaringEyeTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    // Outer dark hollow socket shadow
    const sg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 220);
    sg.addColorStop(0, "rgba(22,18,20,0.92)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);

    // Almond sclera
    ctx.beginPath();
    ctx.moveTo(cx - 170, cy);
    ctx.quadraticCurveTo(cx, cy - 115, cx + 170, cy);
    ctx.quadraticCurveTo(cx, cy + 115, cx - 170, cy);
    ctx.closePath();
    ctx.fillStyle = "#e8e3d2";
    ctx.fill();
    ctx.strokeStyle = "#141016";
    ctx.lineWidth = 14;
    ctx.stroke();

    // Subtle bloodshot veins
    ctx.strokeStyle = "rgba(155, 38, 32, 0.45)";
    ctx.lineWidth = 3;
    for (const [x0, y0, x1, y1] of [
      [cx - 145, cy - 4, cx - 80, cy - 18],
      [cx - 135, cy + 16, cx - 75, cy + 20],
      [cx + 145, cy - 6, cx + 82, cy - 14],
      [cx + 130, cy + 20, cx + 78, cy + 12],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Pale haunted iris + pinhole pupil
    ctx.fillStyle = "#5c685e";
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#161419";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = "#0e0c10";
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();

    // Pinprick specular glint
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 16, cy - 18, 9, 0, Math.PI * 2);
    ctx.fill();
  }).tex;
}

/** Sterile tiled infirmary wall texture. */
function createInfirmaryTileTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#cdd8ce";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8a998c";
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Lower sage dado rail
    ctx.fillStyle = "#95a899";
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = "#536356";
    ctx.fillRect(0, h * 0.61, w, 10);
  }).tex;
}

// ============================================================================
// WEARABLE 3D CHARACTER PROPS (mounted into rig.headGroup / rig.torsoGroup)
// ============================================================================

/** Vintage Soviet over-ear studio headphones for Hero Operator ("Du"). */
export const Headphones3D: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  if (!visible) return null;
  return (
    <group position={[0, 0.21, 0.01]} layers={NOINK}>
      {/* Steel headband arc */}
      <mesh rotation={[0, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[0.215, 0.022, 10, 28, Math.PI]} />
        <meshStandardMaterial color="#2b3036" roughness={0.55} metalness={0.4} />
      </mesh>
      {/* Left & right chunky ear cups */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.215, -0.02, 0.01]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.072, 0.072, 0.055, 16]} />
            <meshStandardMaterial color="#1d2024" roughness={0.65} metalness={0.25} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[side * 0.032, 0, 0]}>
            <cylinderGeometry args={[0.052, 0.056, 0.018, 16]} />
            <meshStandardMaterial color="#464d54" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** 5 Forehead EEG electrodes + taut red/black wires rising to ceiling conduit (Acts 7–9). */
export const EegElectrodes3D: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  if (!visible) return null;
  const pts: [number, number, number, string][] = [
    [-0.085, 0.265, 0.145, "#b52820"],
    [-0.032, 0.295, 0.155, "#202226"],
    [0.032, 0.295, 0.155, "#b52820"],
    [0.085, 0.265, 0.145, "#202226"],
    [0.0, 0.245, 0.16, "#b52820"],
  ];
  return (
    <group layers={NOINK}>
      {pts.map(([x, y, z, col], i) => (
        <group key={i} position={[x, y, z]}>
          {/* Silver electrode disc */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.008, 12]} />
            <meshStandardMaterial color="#dce2de" roughness={0.35} metalness={0.65} />
          </mesh>
          {/* Thin wire rising up */}
          <mesh position={[x * 0.55, 0.34, -0.02]} rotation={[0.06, 0, -x * 1.6]}>
            <cylinderGeometry args={[0.0045, 0.0045, 0.68, 6]} />
            <meshStandardMaterial color={col} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Gas mask cylindrical snout + cheek goggles for Soviet guards. */
export const GasMaskFilter3D: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  if (!visible) return null;
  return (
    <group position={[0, 0.14, 0.14]} layers={NOINK}>
      {/* Snout */}
      <mesh rotation={[Math.PI * 0.58, 0, 0]} position={[0, -0.02, 0.04]}>
        <cylinderGeometry args={[0.042, 0.056, 0.11, 14]} />
        <meshStandardMaterial color="#2b3328" roughness={0.75} metalness={0.2} />
      </mesh>
      {/* Green canister */}
      <mesh position={[0, -0.09, 0.075]} rotation={[0.25, 0, 0]}>
        <cylinderGeometry args={[0.048, 0.048, 0.07, 14]} />
        <meshStandardMaterial color="#3c4932" roughness={0.7} metalness={0.25} />
      </mesh>
      {/* Twin circular dark eyepieces */}
      {[-0.062, 0.062].map((ex, i) => (
        <mesh key={i} position={[ex, 0.055, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.022, 14]} />
          <meshStandardMaterial color="#18201d" roughness={0.25} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/** 3D Matte-steel pistol held by panicked scientist (#83–#88). */
export const Pistol3D: React.FC<{ visible?: boolean; flash?: number }> = ({
  visible = true,
  flash = 0,
}) => {
  if (!visible) return null;
  return (
    <group position={[0, 0.92, 0.42]} layers={NOINK}>
      {/* Slide & barrel */}
      <mesh position={[0, 0.04, 0.08]}>
        <boxGeometry args={[0.045, 0.065, 0.28]} />
        <meshStandardMaterial color="#20242a" roughness={0.45} metalness={0.65} />
      </mesh>
      {/* Barrel bore facing forward */}
      <mesh position={[0, 0.045, 0.225]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.02, 10]} />
        <meshStandardMaterial color="#090a0c" roughness={0.9} />
      </mesh>
      {/* Grip */}
      <mesh position={[0, -0.045, -0.02]} rotation={[0.22, 0, 0]}>
        <boxGeometry args={[0.04, 0.13, 0.075]} />
        <meshStandardMaterial color="#362820" roughness={0.85} />
      </mesh>
      {/* Muzzle flash star */}
      {flash > 0.05 && (
        <mesh position={[0, 0.045, 0.30]} scale={0.4 + flash * 1.4}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial
            color="#fff2b0"
            emissive="#ff8a1f"
            emissiveIntensity={1.65}
            transparent
            opacity={flash}
          />
        </mesh>
      )}
    </group>
  );
};

/** Glossy cyan cartoon sweat drop beside temple on stress close-ups. */
export const SweatDrop3D: React.FC<{ visible?: boolean; side?: 1 | -1 }> = ({
  visible = true,
  side = 1,
}) => {
  if (!visible) return null;
  return (
    <group position={[side * 0.19, 0.26, 0.14]} layers={NOINK}>
      <mesh>
        <coneGeometry args={[0.026, 0.065, 10]} />
        <meshStandardMaterial
          color="#7be8ff"
          emissive="#2fbce0"
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, -0.026, 0]}>
        <sphereGeometry args={[0.026, 10, 10]} />
        <meshStandardMaterial
          color="#7be8ff"
          emissive="#2fbce0"
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// MAIN 6-ZONE 3D WORLD COMPONENT
// ============================================================================

export const SleepExpWorld: React.FC<SleepExpWorldProps> = (props) => {
  const {
    t,
    rouletteOffset,
    roulettePaperCount,
    rouletteEyePeek,
    portholePaperCount,
    portholeEyeVisible,
    doorOpen,
    gasOpacity,
    waterVisible,
    flashlightAngle,
    droppedFlashlightVisible,
    restraintChairVisible,
    capOnFloorVisible,
    muzzleFlash,
    macroMode,
    calendarDay,
    calendarFlipP,
    valveTurns,
    valvePressure,
    vuLevels,
    activeToggle,
    intercomPressed,
    intercomPulse,
    watchHour,
    watchMin,
    morphineCount,
    ecgFlatline,
    ecgFlatP,
    eegMode,
    strapUnbuckleP,
    surgicalLampOn,
    shotP,
  } = props;

  // Synchronous static textures & Klaus materials (useMemo, never useEffect!)
  const assets = useMemo(() => {
    const bunkerWallTex = createBunkerWallTex("#4b5548", "#232922", "#2d342b");
    bunkerWallTex.wrapS = bunkerWallTex.wrapT = THREE.RepeatWrapping;
    bunkerWallTex.repeat.set(3, 2);

    const boothWallTex = createBunkerWallTex("#3b443b", "#1e241e", "#282e27");
    boothWallTex.wrapS = boothWallTex.wrapT = THREE.RepeatWrapping;
    boothWallTex.repeat.set(3, 2);

    const infirmaryTileTex = createInfirmaryTileTex();
    infirmaryTileTex.wrapS = infirmaryTileTex.wrapT = THREE.RepeatWrapping;
    infirmaryTileTex.repeat.set(4, 2);

    const bookPageTex = createBookPageTex();
    const eyeTex = createStaringEyeTex();

    const noContactObj = makeCanvasTex(1024, 512, drawNoContactSignTex);
    const podPlaque1 = makeCanvasTex(512, 160, (c, w, h) => drawPodPlaqueTex(c, w, h, "AKTE 069", "BUNKER-69", "#2cc4cc")).tex;
    const podPlaque2 = makeCanvasTex(512, 160, (c, w, h) => drawPodPlaqueTex(c, w, h, "AKTE 016", "DER SCHATTEN", "#98a4b8")).tex;
    const podPlaque3 = makeCanvasTex(512, 160, (c, w, h) => drawPodPlaqueTex(c, w, h, "AKTE 015", "SCHLAFEXPERIMENT", "#e69d2c")).tex;
    const podPlaque4 = makeCanvasTex(512, 160, (c, w, h) => drawPodPlaqueTex(c, w, h, "AKTE 042", "DER WÄCHTER", "#68b86a")).tex;

    // Dynamic canvases (updated synchronously during render)
    const calObj = makeCanvasTex(512, 640, (c, w, h) => drawCalendarTex(c, w, h, 30, 0));
    const micObj = makeCanvasTex(1024, 640, (c, w, h) => drawMicConsoleTex(c, w, h, [0.1, 0.1, 0.1, 0.1, 0.1], -1));
    const o2Obj = makeCanvasTex(768, 1024, (c, w, h) => drawO2MeterTex(c, w, h, 0, 0.85));
    const eegObj = makeCanvasTex(768, 960, (c, w, h) => drawEegChartTex(c, w, h, 0, "normal_to_flat", 0));
    const ecgObj = makeCanvasTex(768, 576, (c, w, h) => drawEcgMonitorTex(c, w, h, 0, false, 0));
    const watchObj = makeCanvasTex(512, 512, (c, w, h) => drawWatchDialTex(c, w, h, -Math.PI / 2, -Math.PI / 2));

    // Klaus-shaded world materials
    const mVaultWall = makeKlausMat("#252d36", 0.9, 0.08);
    const mVaultFloor = makeKlausMat("#1a2026", 0.85, 0.12);
    const mSteelDark = makeKlausMat("#282f2d", 0.62, 0.42);
    const mSteelMid = makeKlausMat("#47514b", 0.65, 0.35);
    const mBunkerWall = makeKlausMat("#626e5e", 0.9, 0.05, { map: bunkerWallTex });
    const mBoothWall = makeKlausMat("#4c564b", 0.9, 0.05, { map: boothWallTex });
    const mChamberFloor = makeKlausMat("#353c34", 0.92, 0.04);
    const mBoothFloor = makeKlausMat("#2d332d", 0.88, 0.06);
    const mRedValve = makeKlausMat("#b63024", 0.55, 0.3);
    const mWoodDesk = makeKlausMat("#684d34", 0.84, 0.04);
    const mSnow = makeKlausMat("#dce6f2", 0.95, 0.0);
    const mConcreteExt = makeKlausMat("#565e5c", 0.94, 0.02);
    const mInfirmaryWall = makeKlausMat("#d8e3d9", 0.82, 0.04, { map: infirmaryTileTex });
    const mInfirmaryFloor = makeKlausMat("#8c998e", 0.8, 0.05);
    const mBedWhite = makeKlausMat("#e7ece6", 0.9, 0.0);
    const mLeatherStrap = makeKlausMat("#5a3b22", 0.78, 0.1);
    const mBrass = makeKlausMat("#c99d3e", 0.42, 0.65);

    return {
      bookPageTex,
      eyeTex,
      noContactTex: noContactObj.tex,
      podPlaques: [podPlaque1, podPlaque2, podPlaque3, podPlaque4],
      calObj,
      micObj,
      o2Obj,
      eegObj,
      ecgObj,
      watchObj,
      mVaultWall,
      mVaultFloor,
      mSteelDark,
      mSteelMid,
      mBunkerWall,
      mBoothWall,
      mChamberFloor,
      mBoothFloor,
      mRedValve,
      mWoodDesk,
      mSnow,
      mConcreteExt,
      mInfirmaryWall,
      mInfirmaryFloor,
      mBedWhite,
      mLeatherStrap,
      mBrass,
    };
  }, []);

  // Synchronously update dynamic CanvasTextures for current frame (safe for headless still & Remotion!)
  useMemo(() => {
    drawCalendarTex(assets.calObj.ctx, assets.calObj.canvas.width, assets.calObj.canvas.height, calendarDay, calendarFlipP);
    assets.calObj.tex.needsUpdate = true;
  }, [assets, calendarDay, calendarFlipP]);

  useMemo(() => {
    drawMicConsoleTex(assets.micObj.ctx, assets.micObj.canvas.width, assets.micObj.canvas.height, vuLevels, activeToggle);
    assets.micObj.tex.needsUpdate = true;
  }, [assets, vuLevels[0], vuLevels[1], vuLevels[2], vuLevels[3], vuLevels[4], activeToggle]);

  useMemo(() => {
    drawO2MeterTex(assets.o2Obj.ctx, assets.o2Obj.canvas.width, assets.o2Obj.canvas.height, t, 0.84);
    assets.o2Obj.tex.needsUpdate = true;
  }, [assets, t]);

  useMemo(() => {
    drawEegChartTex(assets.eegObj.ctx, assets.eegObj.canvas.width, assets.eegObj.canvas.height, t, eegMode, shotP);
    assets.eegObj.tex.needsUpdate = true;
  }, [assets, t, eegMode, shotP]);

  useMemo(() => {
    drawEcgMonitorTex(assets.ecgObj.ctx, assets.ecgObj.canvas.width, assets.ecgObj.canvas.height, t, ecgFlatline, ecgFlatP);
    assets.ecgObj.tex.needsUpdate = true;
  }, [assets, t, ecgFlatline, ecgFlatP]);

  useMemo(() => {
    drawWatchDialTex(assets.watchObj.ctx, assets.watchObj.canvas.width, assets.watchObj.canvas.height, watchHour, watchMin);
    assets.watchObj.tex.needsUpdate = true;
  }, [assets, watchHour, watchMin]);

  // Deterministic falling snow particles for Zone B (#06)
  const snowPositions = useMemo(() => {
    const count = 160;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.234;
      const s3 = Math.sin(i * 39.425) * 61234.91;
      const rx = s1 - Math.floor(s1);
      const ry = s2 - Math.floor(s2);
      const rz = s3 - Math.floor(s3);
      arr[i * 3] = (rx - 0.5) * 16;
      arr[i * 3 + 1] = ((ry * 9 - t * 0.95) % 9 + 9) % 9;
      arr[i * 3 + 2] = (rz - 0.5) * 12 + 1.5;
    }
    return arr;
  }, [t]);

  // Deterministic floating bunker dust particles in Zone C
  const dustPositions = useMemo(() => {
    const count = 110;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 23.14 + 1.2) * 43758.5453;
      const s2 = Math.sin(i * 51.73 + 2.7) * 19341.234;
      const s3 = Math.sin(i * 88.19 + 4.1) * 61234.91;
      const rx = s1 - Math.floor(s1);
      const ry = s2 - Math.floor(s2);
      const rz = s3 - Math.floor(s3);
      arr[i * 3] = (rx - 0.5) * 9.5 + Math.sin(t * 0.35 + i) * 0.14;
      arr[i * 3 + 1] = 0.25 + ry * 3.1 + Math.cos(t * 0.28 + i) * 0.08;
      arr[i * 3 + 2] = (rz - 0.5) * 9.0;
    }
    return arr;
  }, [t]);

  // Precomputed stained book page placements covering the circular porthole (leaving small slit at center!)
  const portholePages: [number, number, number][] = useMemo(
    () => [
      [-0.36, 0.32, 0.08],
      [0.34, 0.35, -0.09],
      [-0.42, -0.08, -0.05],
      [0.40, -0.04, 0.11],
      [-0.28, -0.38, 0.12],
      [0.30, -0.36, -0.07],
      [0.0, 0.44, 0.03],
      [0.02, -0.44, -0.04],
      [-0.18, 0.24, -0.10],
      [0.20, 0.22, 0.09],
      [-0.20, -0.22, 0.06],
      [0.19, -0.20, -0.08],
      [0.0, 0.20, 0.02], // above eye slit
      [0.0, -0.20, -0.03], // below eye slit
    ],
    []
  );

  // Crimson sleepless army rows for Zone F (#73)
  const armySoldiers = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let row = 0; row < 4; row++) {
      const z = -2.2 - row * 1.9;
      const count = 7 + row * 2;
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.92 + (row % 2) * 0.42;
        out.push([x, 0, z]);
      }
    }
    return out;
  }, []);

  return (
    <group>
      {/* ====================================================================
          ZONE A: ROULETTE CONTAINMENT VAULT (0, 0, 0) — Shots #01..#05
         ==================================================================== */}
      <group position={[ZONE_ROULETTE_X, 0, 0]}>
        {/* Floor & back containment wall */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={assets.mVaultFloor}>
          <planeGeometry args={[28, 14]} />
        </mesh>
        <mesh position={[0, 2.8, -2.8]} receiveShadow material={assets.mVaultWall}>
          <boxGeometry args={[28, 5.8, 0.35]} />
        </mesh>
        {/* Overhead steel beam & spotlight fixture */}
        <mesh position={[0, 4.1, -0.6]} material={assets.mSteelDark}>
          <boxGeometry args={[28, 0.32, 0.45]} />
        </mesh>
        <mesh position={[0, 3.65, -0.45]} material={assets.mSteelDark}>
          <coneGeometry args={[0.38, 0.42, 16]} />
        </mesh>
        <mesh position={[0, 3.44, -0.45]}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffc45c" emissiveIntensity={1.55} />
        </mesh>
        {/* Volumetric translucent warm spotlight beam (centered cleanly behind front glass) */}
        <mesh position={[0, 1.85, -0.68]}>
          <coneGeometry args={[1.95, 3.85, 24, 1, true]} />
          <meshBasicMaterial
            color="#ffe5aa"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Sliding carousel of 4 original channel containment pods */}
        <group position={[rouletteOffset, 0, -0.5]}>
          {[
            { x: -6.2, accent: "#2cc4cc", plaque: assets.podPlaques[0], type: "bunker69" },
            { x: -3.1, accent: "#8c9cb8", plaque: assets.podPlaques[1], type: "shadow" },
            { x: 0.0, accent: "#e89d2e", plaque: assets.podPlaques[2], type: "sleepexp" },
            { x: 3.1, accent: "#5cb86a", plaque: assets.podPlaques[3], type: "watcher" },
          ].map((pod, idx) => (
            <group key={idx} position={[pod.x, 0, 0]}>
              {/* Heavy steel pedestal */}
              <mesh position={[0, 0.22, 0]} castShadow receiveShadow material={assets.mSteelDark}>
                <cylinderGeometry args={[0.92, 1.05, 0.44, 24]} />
              </mesh>
              {/* Glass/steel containment chamber backdrop */}
              <mesh position={[0, 1.65, -0.35]} material={assets.mSteelMid}>
                <boxGeometry args={[1.95, 2.55, 0.2]} />
              </mesh>
              {/* Side prison bars */}
              {[-0.88, 0.88].map((bx, bi) => (
                <mesh key={bi} position={[bx, 1.65, 0.15]} material={assets.mSteelDark}>
                  <cylinderGeometry args={[0.045, 0.045, 2.55, 10]} />
                </mesh>
              ))}
              {/* Nameplate plaque at pedestal front */}
              <mesh position={[0, 0.30, 0.96]}>
                <planeGeometry args={[1.14, 0.32]} />
                <meshBasicMaterial map={pod.plaque} />
              </mesh>

              {/* Pod interior silhouette / porthole */}
              {pod.type === "sleepexp" ? (
                <group position={[0, 1.65, 0.22]}>
                  {/* Heavy bolted circular porthole frame */}
                  <mesh material={assets.mSteelMid}>
                    <torusGeometry args={[0.84, 0.11, 14, 32]} />
                  </mesh>
                  {/* Interior olive backing */}
                  <mesh position={[0, 0, -0.32]} material={assets.mBunkerWall}>
                    <circleGeometry args={[0.82, 28]} />
                  </mesh>
                  {/* Glass sheen */}
                  <mesh position={[0, 0, 0.04]}>
                    <circleGeometry args={[0.80, 28]} />
                    <meshStandardMaterial
                      color="#b6d0be"
                      transparent
                      opacity={0.14}
                      roughness={0.15}
                      metalness={0.3}
                    />
                  </mesh>
                  {/* Pages slamming onto pod glass on #03 */}
                  {portholePages.slice(0, roulettePaperCount).map(([px, py, rot], pi) => (
                    <mesh key={pi} position={[px * 0.85, py * 0.85, 0.07 + pi * 0.004]} rotation={[0, 0, rot]}>
                      <planeGeometry args={[0.38, 0.46]} />
                      <meshStandardMaterial map={assets.bookPageTex} roughness={0.92} />
                    </mesh>
                  ))}
                  {/* Staring eye peeking through gap on #03 */}
                  {rouletteEyePeek && (
                    <mesh position={[0, 0, 0.05]}>
                      <planeGeometry args={[0.42, 0.42]} />
                      <meshBasicMaterial map={assets.eyeTex} transparent />
                    </mesh>
                  )}
                </group>
              ) : (
                <group position={[0, 1.48, 0.05]}>
                  {/* Stylized glowing containment capsule for sibling original files */}
                  <mesh>
                    <cylinderGeometry args={[0.72, 0.72, 2.15, 20, 1, true]} />
                    <meshStandardMaterial
                      color={pod.accent}
                      emissive={pod.accent}
                      emissiveIntensity={0.28}
                      transparent
                      opacity={0.22}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  {/* Mysterious dark silhouette inside sibling pod */}
                  <mesh position={[0, -0.22, -0.05]}>
                    <capsuleGeometry args={[0.24, 0.65, 8, 12]} />
                    <meshStandardMaterial color="#14181e" roughness={0.9} />
                  </mesh>
                  <mesh position={[0, 0.46, -0.05]}>
                    <sphereGeometry args={[0.21, 14, 14]} />
                    <meshStandardMaterial color="#14181e" roughness={0.9} />
                  </mesh>
                  {/* Glowing twin eyes inside sibling pod */}
                  {[-0.07, 0.07].map((ex, ei) => (
                    <mesh key={ei} position={[ex, 0.48, 0.16]}>
                      <sphereGeometry args={[0.028, 8, 8]} />
                      <meshStandardMaterial color="#ffffff" emissive={pod.accent} emissiveIntensity={1.5} />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          ))}
        </group>
      </group>

      {/* ====================================================================
          ZONE B: 1940s SNOWY SOVIET BUNKER EXTERIOR (-40, 0, 0) — Shot #06
         ==================================================================== */}
      <group position={[ZONE_EXTERIOR_X, 0, 0]}>
        {/* Night snow ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={assets.mSnow}>
          <planeGeometry args={[34, 24]} />
        </mesh>
        {/* Deep midnight winter sky dome backdrop */}
        <mesh position={[0, 6.5, -9.5]}>
          <planeGeometry args={[36, 18]} />
          <meshBasicMaterial color="#0b1220" />
        </mesh>
        {/* Main concrete bunker building */}
        <mesh position={[0.4, 1.55, -2.6]} castShadow receiveShadow material={assets.mConcreteExt}>
          <boxGeometry args={[5.6, 3.1, 3.2]} />
        </mesh>
        {/* Thick snow blanket on roof */}
        <mesh position={[0.4, 3.22, -2.58]} material={assets.mSnow}>
          <boxGeometry args={[5.76, 0.28, 3.36]} />
        </mesh>
        {/* Warm glowing observation window */}
        <mesh position={[0.1, 1.58, -0.96]}>
          <planeGeometry args={[1.32, 0.68]} />
          <meshStandardMaterial color="#fff1c4" emissive="#ffb94a" emissiveIntensity={1.4} />
        </mesh>
        {/* Heavy bunker blast door right */}
        <mesh position={[2.05, 1.05, -0.97]} material={assets.mSteelDark}>
          <boxGeometry args={[0.92, 2.05, 0.08]} />
        </mesh>
        {/* Perimeter barbed-wire fence posts */}
        {[-3.2, -1.6, 0, 1.6, 3.2].map((fx, i) => (
          <mesh key={i} position={[fx, 0.65, 1.6]} material={assets.mSteelDark}>
            <cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />
          </mesh>
        ))}
        {[0.45, 0.85, 1.2].map((fy, i) => (
          <mesh key={i} position={[0, fy, 1.6]} material={assets.mSteelMid}>
            <boxGeometry args={[7.2, 0.02, 0.02]} />
          </mesh>
        ))}
        {/* Watchtower left + sweeping searchlight */}
        <group position={[-3.2, 0, -4.4]}>
          <mesh position={[0, 2.3, 0]} material={assets.mSteelDark}>
            <boxGeometry args={[0.85, 4.6, 0.85]} />
          </mesh>
          <mesh position={[0, 4.8, 0]} material={assets.mConcreteExt}>
            <boxGeometry args={[1.3, 0.9, 1.3]} />
          </mesh>
          <group position={[0.45, 4.7, 0.55]} rotation={[0.45, Math.sin(t * 0.85) * 0.42 - 0.3, 0]}>
            <mesh>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffe599" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0, -2.8, 2.1]} rotation={[0.62, 0, 0]}>
              <coneGeometry args={[1.45, 6.2, 20, 1, true]} />
              <meshBasicMaterial
                color="#fff1c4"
                transparent
                opacity={0.14}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
        {/* Falling snow particles */}
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[snowPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#eef6ff" size={0.075} transparent opacity={0.85} sizeAttenuation />
        </points>
      </group>

      {/* ====================================================================
          ZONE C: OBSERVATION BOOTH (z > 0) & TEST CHAMBER (z < 0) at (40, 0, 0)
         ==================================================================== */}
      <group position={[ZONE_BUNKER_X, 0, 0]}>
        {/* TRIMMED NON-OVERLAPPING FLOORS (zero Z-fighting at z = 0!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3.6]} receiveShadow material={assets.mBoothFloor}>
          <planeGeometry args={[12, 6.8]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4.0]} receiveShadow material={assets.mChamberFloor}>
          <planeGeometry args={[12, 7.6]} />
        </mesh>

        {/* Ceiling */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.6, -0.2]} material={assets.mSteelDark}>
          <planeGeometry args={[12, 14.5]} />
        </mesh>

        {/* Chamber back, left & right walls */}
        <mesh position={[0, 1.8, -7.6]} receiveShadow material={assets.mBunkerWall}>
          <boxGeometry args={[12, 3.6, 0.25]} />
        </mesh>
        <mesh position={[-5.6, 1.8, -0.2]} receiveShadow material={assets.mBunkerWall}>
          <boxGeometry args={[0.25, 3.6, 15.0]} />
        </mesh>
        <mesh position={[5.6, 1.8, -0.2]} receiveShadow material={assets.mBunkerWall}>
          <boxGeometry args={[0.25, 3.6, 15.0]} />
        </mesh>
        {/* Booth back wall */}
        <mesh position={[0, 1.8, 6.8]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[12, 3.6, 0.25]} />
        </mesh>

        {/* RIVETED STEEL BULKHEAD DIVIDER AT z = 0 (with circular porthole + steel vault door!) */}
        {/* Left & top/bottom wall segments framing porthole at x=0, y=1.48 and door at x=2.2 */}
        <mesh position={[-3.35, 1.8, 0]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[4.6, 3.6, 0.28]} />
        </mesh>
        <mesh position={[0, 2.98, 0]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[2.2, 1.24, 0.28]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[2.2, 0.68, 0.28]} />
        </mesh>
        {/* Pillar between porthole & door */}
        <mesh position={[1.18, 1.8, 0]} receiveShadow material={assets.mSteelMid}>
          <boxGeometry args={[0.52, 3.6, 0.32]} />
        </mesh>
        {/* Above door */}
        <mesh position={[2.2, 3.05, 0]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[1.6, 1.1, 0.28]} />
        </mesh>
        {/* Far right wall beside door */}
        <mesh position={[4.25, 1.8, 0]} receiveShadow material={assets.mBoothWall}>
          <boxGeometry args={[2.6, 3.6, 0.28]} />
        </mesh>

        {/* Circular 13 cm Mirrored Porthole Window at (0, 1.48, 0) */}
        <group position={[0, 1.48, 0]}>
          {/* Outer steel bolted bezel both sides */}
          <mesh position={[0, 0, 0.14]} material={assets.mSteelMid}>
            <torusGeometry args={[0.82, 0.11, 14, 32]} />
          </mesh>
          <mesh position={[0, 0, -0.14]} material={assets.mSteelMid}>
            <torusGeometry args={[0.82, 0.11, 14, 32]} />
          </mesh>
          {/* 12 Bolts around porthole bezel */}
          {Array.from({ length: 12 }).map((_, bi) => {
            const a = (bi / 12) * Math.PI * 2;
            return (
              <mesh key={bi} position={[Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.22]} material={assets.mSteelDark}>
                <cylinderGeometry args={[0.025, 0.025, 0.05, 8]} />
              </mesh>
            );
          })}
          {/* Thick translucent glass pane */}
          <mesh position={[0, 0, 0]}>
            <circleGeometry args={[0.78, 32]} />
            <meshStandardMaterial
              color="#9cb5a4"
              transparent
              opacity={0.15}
              roughness={0.18}
              metalness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Stained torn book pages pasted across porthole (#30..#102) */}
          {portholePages.slice(0, portholePaperCount).map(([px, py, rot], pi) => (
            <group key={pi}>
              <mesh position={[px, py, 0.05 + pi * 0.003]} rotation={[0, 0, rot]}>
                <planeGeometry args={[0.38, 0.46]} />
                <meshStandardMaterial map={assets.bookPageTex} roughness={0.92} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[px, py, -0.05 - pi * 0.003]} rotation={[0, Math.PI, -rot]}>
                <planeGeometry args={[0.38, 0.46]} />
                <meshStandardMaterial map={assets.bookPageTex} roughness={0.92} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
          {/* Calm staring eye peeking through tiny center gap (#45, #47) */}
          {portholeEyeVisible && (
            <mesh position={[0, 0, 0.03]}>
              <planeGeometry args={[0.38, 0.38]} />
              <meshBasicMaterial map={assets.eyeTex} transparent />
            </mesh>
          )}
        </group>

        {/* HEAVY STEEL VAULT DOOR at x = 2.2, pivoting cleanly INTO chamber (+doorOpen) so booth side is never blocked! */}
        <group position={[1.48, 0, 0]} rotation={[0, doorOpen * 1.42, 0]}>
          <mesh position={[0.72, 1.25, 0]} castShadow receiveShadow material={assets.mSteelMid}>
            <boxGeometry args={[1.42, 2.48, 0.22]} />
          </mesh>
          {/* Red 5-spoke vault locking wheel on both sides */}
          {[0.16, -0.16].map((dz, sideI) => (
            <group key={sideI} position={[0.78, 1.25, dz]}>
              <mesh material={assets.mRedValve}>
                <torusGeometry args={[0.26, 0.032, 10, 24]} />
              </mesh>
              {[0, 1, 2, 3, 4].map((sp) => (
                <mesh key={sp} rotation={[0, 0, (sp / 5) * Math.PI * 2]} material={assets.mRedValve}>
                  <boxGeometry args={[0.032, 0.5, 0.028]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* OBSERVATION BOOTH PROPS (z > 0) */}
        {/* Monitoring Desk */}
        <mesh position={[-0.2, 0.78, 1.25]} castShadow receiveShadow material={assets.mWoodDesk}>
          <boxGeometry args={[3.4, 0.1, 1.05]} />
        </mesh>
        {[-1.7, 1.3].map((lx, i) => (
          <mesh key={i} position={[lx, 0.39, 1.25]} material={assets.mSteelDark}>
            <boxGeometry args={[0.14, 0.78, 0.92]} />
          </mesh>
        ))}
        {/* Reel-to-Reel Tape Deck + Mic Console on Desk right */}
        <group position={[0.78, 1.15, 0.95]} rotation={[0, -0.18, 0]}>
          <mesh castShadow material={assets.mSteelDark}>
            <boxGeometry args={[0.78, 0.66, 0.34]} />
          </mesh>
          {/* Spinning twin reels */}
          {[-0.2, 0.2].map((rx, ri) => (
            <mesh key={ri} position={[rx, 0.16, 0.18]} rotation={[Math.PI / 2, t * 2.2, 0]} material={assets.mSteelMid}>
              <cylinderGeometry args={[0.14, 0.14, 0.03, 16]} />
            </mesh>
          ))}
          {/* Live VU meter screen on lower half */}
          <mesh position={[0, -0.14, 0.18]}>
            <planeGeometry args={[0.68, 0.32]} />
            <meshBasicMaterial map={assets.micObj.tex} />
          </mesh>
        </group>
        {/* Wall warning sign "KEIN KONTAKT" + intercom box on left booth bulkhead */}
        <mesh position={[-1.95, 1.85, 0.18]}>
          <planeGeometry args={[1.18, 0.58]} />
          <meshStandardMaterial map={assets.noContactTex} roughness={0.85} />
        </mesh>
        <mesh position={[-1.95, 1.28, 0.22]} material={assets.mSteelDark}>
          <boxGeometry args={[0.68, 0.32, 0.14]} />
        </mesh>
        <mesh position={[-1.74, 1.32, 0.30]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial
            color="#ff3020"
            emissive="#ff2418"
            emissiveIntensity={intercomPressed ? 1.55 : 0.4}
          />
        </mesh>
        {/* Booth practical overhead lamp */}
        <mesh position={[0, 3.25, 1.6]} material={assets.mSteelDark}>
          <coneGeometry args={[0.28, 0.24, 14]} />
        </mesh>
        <mesh position={[0, 3.12, 1.6]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#fff1c4" emissive="#ffb84d" emissiveIntensity={1.45} />
        </mesh>

        {/* TEST CHAMBER PROPS (z < 0) */}
        {/* 3 Metal cots without blankets along left/back wall */}
        {[-3.6, -1.6, 0.4].map((cx, i) => (
          <group key={i} position={[cx, 0, -6.4]}>
            <mesh position={[0, 0.36, 0]} castShadow receiveShadow material={assets.mSteelDark}>
              <boxGeometry args={[1.45, 0.1, 0.78]} />
            </mesh>
            <mesh position={[0, 0.45, 0]} material={assets.mSteelMid}>
              <boxGeometry args={[1.38, 0.12, 0.72]} />
            </mesh>
          </group>
        ))}
        {/* Stacked dried-food ration crates & books on chamber right-back */}
        <group position={[2.6, 0, -5.6]}>
          <mesh position={[0, 0.32, 0]} castShadow material={assets.mWoodDesk}>
            <boxGeometry args={[1.15, 0.64, 0.85]} />
          </mesh>
          <mesh position={[0.1, 0.92, -0.05]} castShadow material={assets.mWoodDesk}>
            <boxGeometry args={[0.92, 0.56, 0.72]} />
          </mesh>
          {/* Book stacks */}
          <mesh position={[-1.05, 0.22, 0.2]} material={assets.mRedValve}>
            <boxGeometry args={[0.38, 0.44, 0.32]} />
          </mesh>
        </group>
        {/* Wall microphone grille on left chamber wall (for #15, #22, #25) */}
        <group position={[-2.45, 1.48, -2.0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={assets.mSteelDark}>
            <cylinderGeometry args={[0.26, 0.26, 0.08, 20]} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <circleGeometry args={[0.22, 20]} />
            <meshStandardMaterial color="#181c18" roughness={0.8} />
          </mesh>
        </group>

        {/* Volumetric Gas Haze inside Chamber (#17..#49) */}
        {gasOpacity > 0.01 && (
          <group position={[0, 1.6, -3.5]}>
            {[-1.8, 0, 1.8].map((gz, gi) => (
              <mesh key={gi} position={[Math.sin(t * 0.4 + gi) * 0.35, 0, gz]}>
                <planeGeometry args={[10.5, 3.4]} />
                <meshBasicMaterial
                  color="#9eb88c"
                  transparent
                  opacity={gasOpacity * 0.32}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Flooded 10 cm Dark Water Pool on Chamber Floor (Act 5: #57..#62) */}
        {waterVisible && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, -3.8]}>
            <planeGeometry args={[11.4, 7.2]} />
            <meshStandardMaterial
              color="#141e18"
              roughness={0.14}
              metalness={0.55}
              transparent
              opacity={0.86}
            />
          </mesh>
        )}

        {/* Dropped Spinning Flashlight in Flooded Chamber (#62) */}
        {droppedFlashlightVisible && (
          <group position={[0.45, 0.07, -3.2]} rotation={[0, flashlightAngle, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={assets.mSteelMid}>
              <cylinderGeometry args={[0.045, 0.058, 0.34, 14]} />
            </mesh>
            <mesh position={[0.18, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.052, 0.052, 0.02, 14]} />
              <meshStandardMaterial color="#ffffff" emissive="#fff3c4" emissiveIntensity={1.6} />
            </mesh>
            {/* Volumetric flashlight beam sweeping across dark water */}
            <mesh position={[1.45, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.72, 2.55, 18, 1, true]} />
              <meshBasicMaterial
                color="#fff4ce"
                transparent
                opacity={0.22}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        {/* Upright Medical Restraint Frame + White Pillow + EEG Machine (Acts 7–9: #75..#102) */}
        {restraintChairVisible && (
          <group position={[0, 0, -3.55]}>
            {/* Tall stainless restraint table tilted upright */}
            <mesh position={[0, 1.08, -0.22]} castShadow receiveShadow material={assets.mSteelMid}>
              <boxGeometry args={[0.88, 2.08, 0.14]} />
            </mesh>
            {/* White pillow behind Jonas's head */}
            <mesh position={[0, 1.38, -0.11]} material={assets.mBedWhite}>
              <boxGeometry args={[0.62, 0.44, 0.12]} />
            </mesh>
            {/* Twin leather restraint belts + brass buckles across chest/waist */}
            {[0.95, 0.65].map((sy, si) => (
              <group key={si} position={[0, sy, 0.18]}>
                <mesh material={assets.mLeatherStrap}>
                  <boxGeometry args={[0.92, 0.11, 0.05]} />
                </mesh>
                <mesh position={[0, 0, 0.032]} material={assets.mBrass}>
                  <boxGeometry args={[0.14, 0.13, 0.03]} />
                </mesh>
              </group>
            ))}
            {/* EEG Monitor Cart on right */}
            <group position={[1.12, 0, -0.15]} rotation={[0, -0.22, 0]}>
              <mesh position={[0, 0.85, 0]} castShadow material={assets.mSteelDark}>
                <boxGeometry args={[0.78, 1.65, 0.48]} />
              </mesh>
              <mesh position={[0, 1.25, 0.26]}>
                <planeGeometry args={[0.66, 0.74]} />
                <meshBasicMaterial map={assets.eegObj.tex} />
              </mesh>
            </group>
            {/* Second empty restraint frame on left (Prisoner 02, for #86) */}
            <group position={[-1.85, 0, -0.25]}>
              <mesh position={[0, 1.08, -0.22]} material={assets.mSteelDark}>
                <boxGeometry args={[0.82, 2.04, 0.14]} />
              </mesh>
              <mesh position={[0, 1.38, -0.11]} material={assets.mBedWhite}>
                <boxGeometry args={[0.56, 0.40, 0.10]} />
              </mesh>
              <mesh position={[0, 0.85, -0.05]} material={assets.mLeatherStrap}>
                <boxGeometry args={[0.86, 0.10, 0.05]} />
              </mesh>
            </group>
          </group>
        )}

        {/* Commander's dropped officer cap on dark floor (#85) */}
        {capOnFloorVisible && (
          <group position={[1.4, 0.09, -1.6]} rotation={[0.15, 0.5, 0.18]}>
            <mesh material={assets.mBunkerWall}>
              <cylinderGeometry args={[0.22, 0.18, 0.12, 16]} />
            </mesh>
            <mesh position={[0, -0.04, 0.18]} rotation={[0.12, 0, 0]} material={assets.mSteelDark}>
              <boxGeometry args={[0.24, 0.025, 0.16]} />
            </mesh>
            <mesh position={[0, 0.02, 0.19]} material={assets.mBrass}>
              <sphereGeometry args={[0.032, 8, 8]} />
            </mesh>
          </group>
        )}

        {/* Muzzle Flash Strobe Bounce Light (non-shadow-casting!) on #84 */}
        {muzzleFlash > 0.05 && (
          <pointLight
            position={[0.4, 1.4, -2.1]}
            color="#ffaa40"
            intensity={muzzleFlash * 14.0}
            distance={12}
            decay={2}
          />
        )}

        {/* Deterministic Floating Dust Motes in Bunker */}
        <points position={[0, 0, -1.2]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color="#d8e2c8"
            size={0.045}
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* ====================================================================
          ZONE D: MACRO PROP STAGE (0, 30, 0)
         ==================================================================== */}
      <group position={[0, ZONE_MACRO_Y, 0]}>
        {/* Clean riveted olive-slate backdrop wall (except blackout_eye which is pitch black!) */}
        <mesh position={[0, 0, -0.8]} receiveShadow>
          <planeGeometry args={[10, 12]} />
          {macroMode === "blackout_eye" ? (
            <meshBasicMaterial color="#030304" />
          ) : (
            <meshStandardMaterial
              color={macroMode === "morphine_tray" || macroMode === "strap_unbuckle" ? "#cdd6cc" : "#3a4339"}
              roughness={0.9}
            />
          )}
        </mesh>

        {/* 1. BLACKOUT STARING EYE (#04) */}
        {macroMode === "blackout_eye" && (
          <mesh position={[0, 0, 0.1]}>
            <planeGeometry args={[1.15, 1.15]} />
            <meshBasicMaterial map={assets.eyeTex} transparent />
          </mesh>
        )}

        {/* 2. RED GAS VALVE WHEEL & PRESSURE GAUGE (#07, #49) */}
        {macroMode === "gas_valve" && (
          <group position={[0, 0.22, 0]}>
            {/* Vertical iron gas pipe */}
            <mesh position={[0, -0.1, -0.35]} material={assets.mSteelMid}>
              <cylinderGeometry args={[0.18, 0.18, 4.6, 16]} />
            </mesh>
            {/* Spinning red 5-spoke valve wheel */}
            <group position={[0, 0.35, 0.12]} rotation={[0, 0, valveTurns * Math.PI * 2]}>
              <mesh castShadow material={assets.mRedValve}>
                <torusGeometry args={[0.78, 0.088, 16, 36]} />
              </mesh>
              {[0, 1, 2, 3, 4].map((i) => (
                <mesh key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]} material={assets.mRedValve}>
                  <boxGeometry args={[0.085, 1.52, 0.065]} />
                </mesh>
              ))}
              <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.mSteelDark}>
                <cylinderGeometry args={[0.16, 0.16, 0.16, 14]} />
              </mesh>
            </group>
            {/* Bottom-right pressure gauge */}
            <group position={[0.68, -1.08, 0.08]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.mSteelDark}>
                <cylinderGeometry args={[0.36, 0.36, 0.12, 24]} />
              </mesh>
              <mesh position={[0, 0, 0.07]}>
                <circleGeometry args={[0.31, 24]} />
                <meshStandardMaterial color="#ece7d2" roughness={0.8} />
              </mesh>
              {/* Pressure needle */}
              <group position={[0, 0, 0.09]} rotation={[0, 0, 2.2 - valvePressure * 3.8]}>
                <mesh position={[0, 0.1, 0]}>
                  <boxGeometry args={[0.025, 0.24, 0.01]} />
                  <meshStandardMaterial color="#be281e" />
                </mesh>
              </group>
            </group>
          </group>
        )}

        {/* 3. VINTAGE TEAR-OFF WALL CALENDAR (#09, #18, #26, #38) */}
        {macroMode === "calendar" && (
          <group position={[0, -0.18, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.82, 2.26, 0.12]} />
              <meshStandardMaterial map={assets.calObj.tex} roughness={0.86} />
            </mesh>
          </group>
        )}

        {/* 4. "KEIN KONTAKT" SIGN & INTERCOM BUTTON (#16, #40, #41) */}
        {macroMode === "no_contact" && (
          <group position={[0, 0.05, 0]}>
            <mesh position={[0, 0.65, 0.04]} rotation={[0, 0, -0.015]}>
              <planeGeometry args={[2.18, 1.08]} />
              <meshStandardMaterial map={assets.noContactTex} roughness={0.85} />
            </mesh>
            {/* Masking tape strips */}
            {[-0.85, 0.85].map((tx, i) => (
              <mesh key={i} position={[tx, 1.18, 0.07]} rotation={[0, 0, i === 0 ? 0.22 : -0.18]}>
                <planeGeometry args={[0.26, 0.14]} />
                <meshStandardMaterial color="#d8cfad" roughness={0.9} />
              </mesh>
            ))}
            {/* Intercom steel box below */}
            <group position={[0, -0.68, 0.08]}>
              <mesh castShadow material={assets.mSteelDark}>
                <boxGeometry args={[1.65, 0.82, 0.22]} />
              </mesh>
              {/* Left speaker slats */}
              {[-0.18, -0.06, 0.06, 0.18].map((sy, i) => (
                <mesh key={i} position={[-0.32, sy, 0.13]}>
                  <boxGeometry args={[0.72, 0.045, 0.02]} />
                  <meshStandardMaterial color="#111412" />
                </mesh>
              ))}
              {/* Glowing red SPRECHEN button */}
              <mesh position={[0.46, 0.06, intercomPressed ? 0.11 : 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.14, 0.15, 0.09, 20]} />
                <meshStandardMaterial
                  color="#d92b20"
                  emissive="#ff2a1a"
                  emissiveIntensity={intercomPressed ? 1.55 : 0.35}
                  roughness={0.35}
                />
              </mesh>
              {/* Rig-native round black-ink paw pressing button on #41 (NO realistic fingers!) */}
              {intercomPressed && (
                <mesh position={[0.46, -0.04, 0.24]}>
                  <sphereGeometry args={[0.13, 16, 16]} />
                  <meshStandardMaterial color="#1d1126" roughness={0.85} />
                </mesh>
              )}
            </group>
          </group>
        )}

        {/* 5. 5-CHANNEL KAMMER-MIKROFONE CONSOLE (#23, #28, #29, #31, #34, #50) */}
        {macroMode === "mic_console" && (
          <group position={[0, 0.05, 0]}>
            {/* Top spinning reel-to-reel tape deck */}
            <group position={[0, 1.05, 0]}>
              <mesh material={assets.mSteelDark}>
                <boxGeometry args={[2.35, 0.85, 0.25]} />
              </mesh>
              {[-0.55, 0.55].map((rx, i) => (
                <group key={i} position={[rx, 0, 0.16]} rotation={[0, 0, -t * 1.9]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.mSteelMid}>
                    <cylinderGeometry args={[0.34, 0.34, 0.05, 24]} />
                  </mesh>
                  <mesh position={[0, 0, 0.03]}>
                    <boxGeometry args={[0.52, 0.05, 0.02]} />
                    <meshStandardMaterial color="#181c18" />
                  </mesh>
                </group>
              ))}
            </group>
            {/* 5-channel VU meter panel */}
            <mesh position={[0, -0.26, 0.08]}>
              <planeGeometry args={[2.38, 1.54]} />
              <meshBasicMaterial map={assets.micObj.tex} />
            </mesh>
          </group>
        )}

        {/* 6. DAD'S GOLD WRISTWATCH (#33, #48) */}
        {macroMode === "watch" && (
          <group position={[0, 0.08, 0]} rotation={[0, 0, 0.09]}>
            {/* Dark leather watch strap */}
            <mesh position={[0, 0, -0.04]} material={assets.mLeatherStrap}>
              <boxGeometry args={[3.4, 0.48, 0.08]} />
            </mesh>
            {/* Watch dial */}
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[1.18, 1.18]} />
              <meshBasicMaterial map={assets.watchObj.tex} transparent />
            </mesh>
          </group>
        )}

        {/* 7. O2 OXYGEN DIAL & SEISMOGRAPH (#36, #37) */}
        {macroMode === "o2_meter" && (
          <mesh position={[0, 0.02, 0.08]}>
            <planeGeometry args={[2.22, 2.95]} />
            <meshBasicMaterial map={assets.o2Obj.tex} />
          </mesh>
        )}

        {/* 8. INTERCOM SPEAKER GRILLE (#44, #52) */}
        {macroMode === "intercom_grille" && (
          <group position={[0, 0.1, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={assets.mSteelDark}>
              <cylinderGeometry args={[0.92, 0.96, 0.18, 32]} />
            </mesh>
            <mesh position={[0, 0, 0.10]}>
              <circleGeometry args={[0.82, 32]} />
              <meshStandardMaterial color="#171a17" roughness={0.85} />
            </mesh>
            {/* Slatted grille bars */}
            {[-0.56, -0.38, -0.19, 0, 0.19, 0.38, 0.56].map((gy, i) => (
              <mesh key={i} position={[0, gy, 0.13]} material={assets.mSteelMid}>
                <boxGeometry args={[1.38, 0.06, 0.03]} />
              </mesh>
            ))}
            {/* Active transmission LED bottom-right */}
            <mesh position={[0.78, -0.82, 0.12]}>
              <sphereGeometry args={[0.095, 14, 14]} />
              <meshStandardMaterial
                color="#ff4824"
                emissive="#ff3218"
                emissiveIntensity={0.7 + intercomPulse * 0.9}
              />
            </mesh>
          </group>
        )}

        {/* 9. INFIRMARY 10× MORPHINE VIALS & SYRINGE (#63) */}
        {macroMode === "morphine_tray" && (
          <group position={[0, 0.1, 0]}>
            {/* Overhead steel syringe */}
            <group position={[0, 0.85, 0.1]} rotation={[0, 0, 0.08]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={assets.mBedWhite}>
                <cylinderGeometry args={[0.085, 0.085, 1.05, 14]} />
              </mesh>
              <mesh position={[-0.78, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.mSteelDark}>
                <cylinderGeometry args={[0.012, 0.012, 0.56, 8]} />
              </mesh>
              <mesh position={[0.72, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.mSteelMid}>
                <cylinderGeometry args={[0.035, 0.035, 0.45, 10]} />
              </mesh>
            </group>
            {/* Stainless kidney tray */}
            <mesh position={[0, -0.22, -0.05]} material={assets.mSteelMid}>
              <boxGeometry args={[2.25, 0.85, 0.14]} />
            </mesh>
            {/* 1..10 Glass morphine ampoules appearing sequentially */}
            {Array.from({ length: Math.min(10, Math.max(1, morphineCount)) }).map((_, vi) => {
              const vx = -0.92 + vi * 0.205;
              return (
                <group key={vi} position={[vx, -0.18, 0.08]}>
                  <mesh>
                    <cylinderGeometry args={[0.052, 0.052, 0.46, 12]} />
                    <meshStandardMaterial color="#e8f6f0" roughness={0.2} metalness={0.25} />
                  </mesh>
                  <mesh position={[0, 0.27, 0]} material={assets.mRedValve}>
                    <cylinderGeometry args={[0.032, 0.042, 0.09, 10]} />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}

        {/* 10. GREEN PHOSPHOR CRT HEART MONITOR ("HF" — #68, #98) */}
        {macroMode === "ecg_monitor" && (
          <group position={[0, 0.12, 0]}>
            <mesh position={[0, 0, -0.04]} material={assets.mSteelDark}>
              <boxGeometry args={[2.34, 1.82, 0.22]} />
            </mesh>
            <mesh position={[0, 0, 0.09]}>
              <planeGeometry args={[2.08, 1.56]} />
              <meshBasicMaterial map={assets.ecgObj.tex} />
            </mesh>
          </group>
        )}

        {/* 11. 4-CHANNEL EEG BRAINWAVE RECORDER (#78, #97) */}
        {macroMode === "eeg_chart" && (
          <mesh position={[0, 0.06, 0.08]}>
            <planeGeometry args={[2.28, 2.84]} />
            <meshBasicMaterial map={assets.eegObj.tex} />
          </mesh>
        )}

        {/* 12. LEATHER RESTRAINT STRAP UNBUCKLING (#101) */}
        {macroMode === "strap_unbuckle" && (
          <group position={[0, 0.05, 0]} rotation={[0, 0, -0.12]}>
            {/* Left leather strap pulling free */}
            <mesh position={[-0.75 - strapUnbuckleP * 0.48, 0.22 + strapUnbuckleP * 0.18, 0.08]} rotation={[0, 0, -0.35]} material={assets.mLeatherStrap}>
              <boxGeometry args={[1.45, 0.28, 0.08]} />
            </mesh>
            {/* Brass buckle frame */}
            <mesh position={[0.05, 0, 0.12]} material={assets.mBrass}>
              <boxGeometry args={[0.32, 0.36, 0.1]} />
            </mesh>
            {/* Right fixed strap */}
            <mesh position={[0.85, -0.02, 0.08]} material={assets.mLeatherStrap}>
              <boxGeometry args={[1.38, 0.28, 0.08]} />
            </mesh>
            {/* Rig-native round black-ink paw releasing clasp (NO realistic fingers!) */}
            <mesh position={[0.18 + strapUnbuckleP * 0.25, -0.18, 0.22]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color="#1d1126" roughness={0.85} />
            </mesh>
          </group>
        )}
      </group>

      {/* ====================================================================
          ZONE E: COLD INFIRMARY / OPERATING ROOM (90, 0, 0) — Shots #64..#71
         ==================================================================== */}
      <group position={[ZONE_INFIRMARY_X, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={assets.mInfirmaryFloor}>
          <planeGeometry args={[12, 12]} />
        </mesh>
        <mesh position={[0, 2.1, -3.2]} receiveShadow material={assets.mInfirmaryWall}>
          <boxGeometry args={[12, 4.2, 0.24]} />
        </mesh>
        <mesh position={[-4.8, 2.1, 0]} receiveShadow material={assets.mInfirmaryWall}>
          <boxGeometry args={[0.24, 4.2, 12]} />
        </mesh>
        <mesh position={[4.8, 2.1, 0]} receiveShadow material={assets.mInfirmaryWall}>
          <boxGeometry args={[0.24, 4.2, 12]} />
        </mesh>

        {/* Two strapped medical operating beds (tilted slightly upright for dramatic 2.5D readability) */}
        {[-0.85, 0.85].map((bx, bi) => (
          <group key={bi} position={[bx, 0, -1.65]}>
            <mesh position={[0, 1.02, -0.22]} castShadow material={assets.mSteelMid}>
              <boxGeometry args={[0.92, 2.04, 0.14]} />
            </mesh>
            <mesh position={[0, 1.38, -0.10]} material={assets.mBedWhite}>
              <boxGeometry args={[0.64, 0.44, 0.12]} />
            </mesh>
            {[0.95, 0.65].map((sy, si) => (
              <mesh key={si} position={[0, sy, 0.18]} material={assets.mLeatherStrap}>
                <boxGeometry args={[0.96, 0.11, 0.05]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Wall green ECG monitor inside Infirmary */}
        <mesh position={[2.25, 1.85, -3.02]}>
          <planeGeometry args={[1.05, 0.78]} />
          <meshBasicMaterial map={assets.ecgObj.tex} />
        </mesh>

        {/* Overhead 6-bulb Circular Surgical Lamp (#65 dark -> #66 blinding bloom!) */}
        <group position={[0, 3.05, -0.8]}>
          <mesh material={assets.mSteelMid}>
            <cylinderGeometry args={[0.78, 0.85, 0.16, 28]} />
          </mesh>
          {[
            [0, 0],
            [0.42, 0],
            [-0.42, 0],
            [0.21, 0.36],
            [-0.21, 0.36],
            [0.21, -0.36],
            [-0.21, -0.36],
          ].map(([lx, lz], li) => (
            <mesh key={li} position={[lx, -0.09, lz]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.16, 16]} />
              <meshStandardMaterial
                color={surgicalLampOn ? "#ffffff" : "#444c47"}
                emissive={surgicalLampOn ? "#f4fff8" : "#000000"}
                emissiveIntensity={surgicalLampOn ? 1.8 : 0}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ====================================================================
          ZONE F: CRIMSON SLEEPLESS ARMY NIGHTMARE (-90, 0, 0) — Shot #73
         ==================================================================== */}
      <group position={[ZONE_ARMY_X, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
          <planeGeometry args={[28, 22]} />
          <meshBasicMaterial color="#180506" />
        </mesh>
        {/* Crimson nightmare horizon glow backdrop */}
        <mesh position={[0, 4.2, -12.5]}>
          <planeGeometry args={[28, 12]} />
          <meshBasicMaterial color="#580e0c" />
        </mesh>
        {/* Marching rows of helmeted silhouettes with glowing wide eyes */}
        {armySoldiers.map(([sx, sy, sz], si) => (
          <group key={si} position={[sx, sy, sz]}>
            {/* Dark greatcoat silhouette */}
            <mesh position={[0, 0.72, 0]}>
              <cylinderGeometry args={[0.24, 0.32, 1.38, 10]} />
              <meshBasicMaterial color="#0b0405" />
            </mesh>
            {/* Helmet dome */}
            <mesh position={[0, 1.56, 0]}>
              <sphereGeometry args={[0.24, 12, 10]} />
              <meshBasicMaterial color="#120607" />
            </mesh>
            {/* Pair of eerie glowing sleepless white eyes */}
            {[-0.075, 0.075].map((ex, ei) => (
              <mesh key={ei} position={[ex, 1.48, 0.22]}>
                <sphereGeometry args={[0.036, 8, 8]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffe599" emissiveIntensity={1.6} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};
