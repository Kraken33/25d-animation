import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { NOINK } from "../../engine/ink";
import {
  drawArchiveBoxTex,
  drawFbiWallSignTex,
  drawNightSkylineTex,
  drawTableRedQuestionFile,
  makeScreenTex,
} from "./screens";

export interface HackerWorldProps {
  /** Apartment door opening angle in radians (0 = closed for #13, 1.35 = swung wide for #14). */
  aptDoorAngle: number;
  /** Whether pizza box & slice are visible on night apartment desk. */
  showPizzaDesk: boolean;
  /** Whether glowing smartphone sits on night apartment desk (Shot #26 & #46). */
  showNightPhone?: boolean;
  /** Whether Shot #27 night-office mocking laptop is shown on the night desk. */
  showMockLaptop?: boolean;
  /** Live texture for Shot #27 mocking laptop screen. */
  mockLaptopTex?: THREE.CanvasTexture;
  /** Live texture for Shot #04 Ghost billboard screen. */
  ghostBillboardTex: THREE.CanvasTexture;
  /** Live texture for Cork Investigation Board (Shots #21, #22 & Act 5 #59, #60, #62). */
  corkBoardTex: THREE.CanvasTexture;
  /** Cork board spin angle (0 = front cork facing +Z; Math.PI = back whiteboard facing +Z). */
  corkBoardYaw?: number;
  /** Live texture for Cyber War Room World Map (Shots #24, #25). */
  worldMapTex: THREE.CanvasTexture;
  /** Live texture for Electronic Door Lock Panel (Shots #57, #58). */
  doorLockTex: THREE.CanvasTexture;
  /** Live texture for Macro Stage card/screen/document. */
  macroTex: THREE.CanvasTexture;
  /** Macro plane configuration: either horizontal on a real 3D tabletop (`tabletop: true`) or vertical cyber screen! */
  macroPlane: {
    visible: boolean;
    tabletop?: boolean;
    w: number;
    h: number;
    pos: [number, number, number];
    rot: [number, number, number];
    backdropColor?: string;
    tableColor?: string;
    tableSize?: [number, number];
    tablePos?: [number, number, number];
    showDeskShadow?: boolean;
    /** Optional 3D hinging royal-blue folder cover flap progress (0 = open, 1 = slammed shut over sheet! Shot #39) */
    folderCloseP?: number;
    /** Optional second tabletop card/envelope layered on top (e.g. SEOUL card sliding out of GEHEIM envelope in #45 & #55!) */
    secondaryCard?: {
      tex: THREE.CanvasTexture;
      w: number;
      h: number;
      pos: [number, number, number];
      rotZ?: number;
    };
    /** Optional open 3D silver laptop resting on back of macro desk (Shot #55 smoking-gun two-element desk!) */
    deskLaptopTex?: THREE.CanvasTexture;
  };
}

/** Sealed Manila Envelope with Red Wax Dot held by Nora in Shot #41. */
export const Envelope3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={[0.32, 0.21, 0.018]} />
      <meshStandardMaterial color="#e6ce96" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.01, 0.011]} layers={NOINK}>
      <circleGeometry args={[0.024, 14]} />
      <meshBasicMaterial color="#d92626" />
    </mesh>
  </group>
);

/** Stylized bold-ink comic sweat drop for nervous slip-up & panic shots (#33, #37, #49, #56). */
export const SweatDrop3D: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.085);
    sh.bezierCurveTo(0.028, 0.03, 0.048, -0.01, 0.042, -0.042);
    sh.bezierCurveTo(0.036, -0.072, -0.036, -0.072, -0.042, -0.042);
    sh.bezierCurveTo(-0.048, -0.01, -0.028, 0.03, 0, 0.085);
    return new THREE.ShapeGeometry(sh, 16);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh geometry={geo} position={[0, 0, -0.002]} scale={[1.24, 1.18, 1]} layers={NOINK}>
        <meshBasicMaterial color="#1d1126" />
      </mesh>
      <mesh geometry={geo} layers={NOINK}>
        <meshBasicMaterial color="#78d4ff" />
      </mesh>
      <mesh position={[-0.012, -0.018, 0.002]} layers={NOINK}>
        <circleGeometry args={[0.012, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
};

/** Crisp 3D Blue Case Folder held by Agentin Nora (Shots #19, #20, #31). */
export const BlueFolder3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={[0.30, 0.36, 0.035]} />
      <meshStandardMaterial color="#1f53b5" roughness={0.62} />
    </mesh>
    {/* White label strip on folder cover */}
    <mesh position={[0, 0.06, 0.019]} layers={NOINK}>
      <planeGeometry args={[0.18, 0.06]} />
      <meshBasicMaterial color="#eef4ff" />
    </mesh>
  </group>
);

/** Crisp 3D FBI ID Badge held by Lukas in Shot #23. */
export const HeldFbiBadge3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={[0.20, 0.13, 0.012]} />
      <meshStandardMaterial color="#f5f7fc" roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.042, 0.007]} layers={NOINK}>
      <planeGeometry args={[0.19, 0.036]} />
      <meshBasicMaterial color="#163578" />
    </mesh>
    <mesh position={[-0.055, -0.014, 0.007]} layers={NOINK}>
      <planeGeometry args={[0.06, 0.065]} />
      <meshBasicMaterial color="#e2a21e" />
    </mesh>
  </group>
);

/**
 * Shared 3D Pizza Slice prop (crust + yellow cheese + red pepperoni discs)
 * so Lukas holds a clean bold-ink 3D slice in Shots #11 & #14!
 */
export const PizzaSlice3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ position, rotation = [0, 0, 0], scale = 1 }) => {
  const cheeseGeo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.24);
    sh.lineTo(-0.14, -0.08);
    sh.lineTo(0.14, -0.08);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {
      depth: 0.024,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => () => cheeseGeo.dispose(), [cheeseGeo]);

  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Melted cheese triangle */}
      <mesh geometry={cheeseGeo} position={[0, 0, -0.012]}>
        <meshStandardMaterial color="#ffd23f" emissive="#d99a16" emissiveIntensity={0.22} roughness={0.65} />
      </mesh>
      {/* Golden baked crust bar along bottom */}
      <mesh position={[0, -0.095, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.026, 0.27, 4, 10]} />
        <meshStandardMaterial color="#d48935" roughness={0.78} />
      </mesh>
      {/* Pepperoni slices */}
      {[
        [-0.045, 0.01],
        [0.052, 0.03],
        [0.0, 0.125],
      ].map(([px, py], i) => (
        <mesh key={i} position={[px, py, 0.019]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}>
          <cylinderGeometry args={[0.028, 0.028, 0.008, 14]} />
          <meshStandardMaterial color="#c92a2a" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Episode 13 Multi-Zone 3D World:
 *  - Zone A (x = 0):    FBI Interrogation Room (Shots #01, #03)
 *  - Zone B (x = 22):   Lukas's Night Hacker Apartment & Moody Hallway (Shots #08, #09, #11, #13, #14, #15, #26, #27, #46)
 *  - Zone C (x = -22):  Cyber Ghost Server Room (Shot #04)
 *  - Zone D (y = 16):   Clean 3D Macro Table / HUD Stage (Shots #02, #05–#07, #10, #12, #16, #17, ...)
 */
export const HackerWorld: React.FC<HackerWorldProps> = ({
  aptDoorAngle,
  showPizzaDesk,
  showNightPhone = false,
  showMockLaptop = false,
  mockLaptopTex,
  ghostBillboardTex,
  corkBoardTex,
  corkBoardYaw = 0,
  worldMapTex,
  doorLockTex,
  macroTex,
  macroPlane,
}) => {
  const skylineBundle = useMemo(() => {
    const b = makeScreenTex(1024, 640);
    drawNightSkylineTex(b);
    return b;
  }, []);

  const tableFileBundle = useMemo(() => {
    const b = makeScreenTex(512, 640);
    drawTableRedQuestionFile(b);
    return b;
  }, []);

  const fbiSignBundle = useMemo(() => {
    const b = makeScreenTex(512, 320);
    drawFbiWallSignTex(b);
    return b;
  }, []);

  const archiveBoxBundles = useMemo(() => {
    const years = ["2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2017"];
    return years.map((yr) => {
      const b = makeScreenTex(384, 288);
      drawArchiveBoxTex(b, yr);
      return b;
    });
  }, []);

  const mats = useMemo(() => {
    const navyWall = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#26447d",
        emissive: new THREE.Color("#142852"),
        emissiveIntensity: 0.44,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    const interWall = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#364b6b",
        emissive: new THREE.Color("#1b2a42"),
        emissiveIntensity: 0.40,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const interWainscot = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#263650",
        emissive: new THREE.Color("#131d30"),
        emissiveIntensity: 0.36,
        roughness: 0.84,
      })
    );
    const wallTrim = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#3c60a3",
        emissive: new THREE.Color("#1c3361"),
        emissiveIntensity: 0.38,
        roughness: 0.72,
      })
    );
    const cabinetMat = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#4d5e7a",
        emissive: new THREE.Color("#1e2a3d"),
        emissiveIntensity: 0.28,
        roughness: 0.56,
        metalness: 0.25,
      })
    );
    const mirrorGlass = new THREE.MeshStandardMaterial({
      color: "#152642",
      emissive: new THREE.Color("#1f3b66"),
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.55,
    });
    const darkNavyFloor = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1c2842",
        emissive: new THREE.Color("#0d1528"),
        emissiveIntensity: 0.25,
        roughness: 0.84,
        metalness: 0.08,
      })
    );
    const interTable = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#c8b99e",
        roughness: 0.68,
        metalness: 0.06,
      })
    );
    const darkMetal = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1b2338",
        roughness: 0.45,
        metalness: 0.48,
      })
    );
    const lampShade = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#1e293b",
        roughness: 0.42,
        metalness: 0.45,
      })
    );
    const warmWood = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#523724",
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    const brownDoor = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#5c3b23",
        roughness: 0.66,
        metalness: 0.08,
      })
    );
    const aptWall = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#23345e",
        emissive: new THREE.Color("#111c3a"),
        emissiveIntensity: 0.42,
        roughness: 0.86,
      })
    );
    const hallWall = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#2b3959",
        emissive: new THREE.Color("#141d33"),
        emissiveIntensity: 0.34,
        roughness: 0.82,
      })
    );
    const cardboard = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#cfa86e",
        roughness: 0.82,
      })
    );
    const macroDesk = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#b8a381",
        roughness: 0.76,
      })
    );
    const paleOfficeWall = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#c4cbd6",
        roughness: 0.84,
      })
    );
    const officeFloor = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#222b40",
        roughness: 0.80,
      })
    );
    const shelfMetal = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#6b7382",
        roughness: 0.48,
        metalness: 0.42,
      })
    );
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#b7d3f5",
      transparent: true,
      opacity: 0.24,
      roughness: 0.12,
      metalness: 0.2,
    });
    const whiteCeramic = applyKlausWorldShader(
      new THREE.MeshStandardMaterial({
        color: "#f2f5fa",
        roughness: 0.42,
      })
    );
    return {
      navyWall,
      interWall,
      interWainscot,
      wallTrim,
      cabinetMat,
      mirrorGlass,
      darkNavyFloor,
      interTable,
      darkMetal,
      lampShade,
      warmWood,
      brownDoor,
      aptWall,
      hallWall,
      cardboard,
      macroDesk,
      paleOfficeWall,
      officeFloor,
      shelfMetal,
      glassMat,
      whiteCeramic,
    };
  }, []);

  useEffect(() => {
    return () => {
      skylineBundle.tex.dispose();
      tableFileBundle.tex.dispose();
      fbiSignBundle.tex.dispose();
      archiveBoxBundles.forEach((b) => b.tex.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [skylineBundle, tableFileBundle, fbiSignBundle, archiveBoxBundles, mats]);

  return (
    <group>
      {/* =================================================================== */}
      {/* ZONE A (x = 0): FBI INTERROGATION ROOM (Shots #01, #03)             */}
      {/* =================================================================== */}
      <group position={[0, 0, 0]}>
        {/* Floor & Institutional Slate-Blue Walls with Lower Concrete Wainscoting */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.darkNavyFloor}>
          <planeGeometry args={[12, 12]} />
        </mesh>
        <mesh position={[0, 3.0, -3.2]} receiveShadow material={mats.interWall}>
          <planeGeometry args={[12, 6.2]} />
        </mesh>
        <mesh position={[-3.6, 3.0, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.interWall}>
          <planeGeometry args={[12, 6.2]} />
        </mesh>
        <mesh position={[3.6, 3.0, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.interWall}>
          <planeGeometry args={[12, 6.2]} />
        </mesh>
        {/* Lower Concrete Wainscoting + Horizontal Chair Rail + Baseboard */}
        <mesh position={[0, 0.56, -3.17]} material={mats.interWainscot}>
          <boxGeometry args={[7.4, 1.12, 0.04]} />
        </mesh>
        <mesh position={[0, 1.14, -3.14]} material={mats.darkMetal}>
          <boxGeometry args={[7.4, 0.06, 0.06]} />
        </mesh>
        <mesh position={[0, 0.07, -3.14]} material={mats.darkMetal}>
          <boxGeometry args={[7.4, 0.14, 0.06]} />
        </mesh>
        {/* Vertical Architectural Wall Pilasters */}
        {[-2.2, -1.1, 1.1, 2.2].map((px, i) => (
          <mesh key={i} position={[px, 2.0, -3.16]} material={mats.interWainscot}>
            <boxGeometry args={[0.10, 4.0, 0.05]} />
          </mesh>
        ))}
        {/* Classic One-Way Interrogation Mirror Window on Back Wall */}
        <group position={[0.15, 1.78, -3.13]}>
          <mesh material={mats.darkMetal}>
            <boxGeometry args={[2.35, 1.02, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.032]} material={mats.mirrorGlass} layers={NOINK}>
            <planeGeometry args={[2.18, 0.86]} />
          </mesh>
          {/* Subtle diagonal glass reflection streaks */}
          <mesh position={[-0.45, 0.04, 0.036]} rotation={[0, 0, 0.55]} layers={NOINK}>
            <planeGeometry args={[0.14, 0.92]} />
            <meshBasicMaterial color="#7da8e0" transparent opacity={0.14} />
          </mesh>
          <mesh position={[-0.22, -0.02, 0.036]} rotation={[0, 0, 0.55]} layers={NOINK}>
            <planeGeometry args={[0.06, 0.90]} />
            <meshBasicMaterial color="#9fc2f0" transparent opacity={0.10} />
          </mesh>
          {/* Center vertical mullion */}
          <mesh position={[0, 0, 0.035]} material={mats.darkMetal}>
            <boxGeometry args={[0.05, 0.92, 0.04]} />
          </mesh>
        </group>
        {/* Left Wall Filing Cabinet & Side Door Silhouette */}
        <mesh position={[-2.85, 0.72, -2.55]} material={mats.cabinetMat}>
          <boxGeometry args={[0.62, 1.44, 0.56]} />
        </mesh>
        <mesh position={[3.52, 1.18, -1.2]} rotation={[0, -Math.PI / 2, 0]} material={mats.cabinetMat}>
          <boxGeometry args={[1.05, 2.36, 0.08]} />
        </mesh>

        {/* Interrogation Table */}
        <mesh position={[0, 0.74, -0.05]} castShadow receiveShadow material={mats.interTable}>
          <boxGeometry args={[1.65, 0.08, 1.05]} />
        </mesh>
        {[
          [-0.72, -0.44],
          [0.72, -0.44],
          [-0.72, 0.34],
          [0.72, 0.34],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.36, lz]} material={mats.darkMetal}>
            <boxGeometry args={[0.07, 0.72, 0.07]} />
          </mesh>
        ))}

        {/* Red "?" GEIST case file resting on the interrogation table */}
        <mesh position={[0.02, 0.786, -0.04]} rotation={[-Math.PI / 2, 0, -0.08]} layers={NOINK}>
          <planeGeometry args={[0.38, 0.48]} />
          <meshBasicMaterial map={tableFileBundle.tex} toneMapped={false} />
        </mesh>

        {/* Chair back cleanly behind Lukas (z = -1.08) */}
        <mesh position={[0.08, 0.58, -1.08]} material={mats.darkMetal}>
          <boxGeometry args={[0.52, 0.54, 0.07]} />
        </mesh>

        {/* Overhead Hanging Cone Lamp (visible at top-left in Shot #01!) */}
        <group position={[-0.36, 1.98, 0.06]}>
          <mesh position={[0, 0.75, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
          </mesh>
          <mesh material={mats.lampShade}>
            <coneGeometry args={[0.32, 0.19, 20, 1, true]} />
          </mesh>
          <mesh position={[0, -0.05, 0]} layers={NOINK}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshBasicMaterial color="#fff1c4" />
          </mesh>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE C (x = -22): CYBER GHOST SERVER BILLBOARD (Shot #04)           */}
      {/* =================================================================== */}
      <group position={[-22, 0, 0]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.darkNavyFloor}>
          <planeGeometry args={[12, 12]} />
        </mesh>
        <mesh position={[0, 2.8, -3.5]} material={mats.navyWall}>
          <planeGeometry args={[12, 6.2]} />
        </mesh>
        {/* Tall freestanding cyber display housing — strongly angled 3/4 left-to-right matching ORIG #04! */}
        <group position={[0.24, 1.56, -0.78]} rotation={[0, -0.34, 0]}>
          <mesh material={mats.darkMetal} castShadow>
            <boxGeometry args={[1.48, 2.25, 0.16]} />
          </mesh>
          <mesh position={[0, 0, 0.088]} layers={NOINK}>
            <planeGeometry args={[1.34, 2.10]} />
            <meshBasicMaterial map={ghostBillboardTex} toneMapped={false} />
          </mesh>
          {/* Support pedestal */}
          <mesh position={[0, -1.32, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.62, 0.42, 0.42]} />
          </mesh>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE B (x = 22): LUKAS'S NIGHT APARTMENT & HALLWAY (#08–#15, #26)   */}
      {/* =================================================================== */}
      <group position={[22, 0, 0]}>
        {/* Floor */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.darkNavyFloor}>
          <planeGeometry args={[14, 12]} />
        </mesh>
        {/* Back bedroom wall with huge starry night city window */}
        <mesh position={[0.6, 2.9, -2.2]} receiveShadow material={mats.aptWall}>
          <planeGeometry args={[12, 6]} />
        </mesh>
        {/* Night Skyline Window Frame */}
        <group position={[0.35, 1.85, -2.14]}>
          <mesh layers={NOINK}>
            <planeGeometry args={[3.35, 2.10]} />
            <meshBasicMaterial map={skylineBundle.tex} toneMapped={false} />
          </mesh>
          {/* Window mullions */}
          <mesh position={[0, 0, 0.02]} material={mats.darkMetal}>
            <boxGeometry args={[0.07, 2.12, 0.06]} />
          </mesh>
          <mesh position={[0, 0.05, 0.02]} material={mats.darkMetal}>
            <boxGeometry args={[3.38, 0.07, 0.06]} />
          </mesh>
          {/* Outer frame */}
          <mesh position={[0, 1.07, 0.03]} material={mats.darkMetal}>
            <boxGeometry args={[3.48, 0.10, 0.08]} />
          </mesh>
          <mesh position={[0, -1.07, 0.03]} material={mats.darkMetal}>
            <boxGeometry args={[3.48, 0.10, 0.08]} />
          </mesh>
          <mesh position={[-1.70, 0, 0.03]} material={mats.darkMetal}>
            <boxGeometry args={[0.10, 2.22, 0.08]} />
          </mesh>
          <mesh position={[1.70, 0, 0.03]} material={mats.darkMetal}>
            <boxGeometry args={[0.10, 2.22, 0.08]} />
          </mesh>
        </group>

        {/* Apartment Baseboard, Side Wall & Floating Bookshelf beside Window */}
        <mesh position={[0.6, 0.07, -2.16]} material={mats.warmWood}>
          <boxGeometry args={[8.5, 0.14, 0.06]} />
        </mesh>
        <mesh position={[3.0, 2.9, 0.2]} rotation={[0, -Math.PI / 2, 0]} material={mats.aptWall}>
          <planeGeometry args={[8, 6]} />
        </mesh>
        {/* Wall Shelf + Colorful Book Spines on back-right wall */}
        <group position={[2.45, 1.88, -2.06]}>
          <mesh material={mats.warmWood}>
            <boxGeometry args={[0.88, 0.05, 0.22]} />
          </mesh>
          {[
            [-0.30, 0.14, "#3b82f6"],
            [-0.22, 0.12, "#eab308"],
            [-0.14, 0.15, "#ef4444"],
            [-0.05, 0.13, "#22c55e"],
            [0.04, 0.14, "#a855f7"],
          ].map(([bx, bh, col], i) => (
            <mesh key={i} position={[bx as number, (bh as number) + 0.02, 0]}>
              <boxGeometry args={[0.065, (bh as number) * 2, 0.16]} />
              <meshStandardMaterial color={col as string} roughness={0.75} />
            </mesh>
          ))}
        </group>
        {/* Lukas's Desk Chair Back cleanly behind seated Lukas (z = -1.48) */}
        <mesh position={[0.62, 0.62, -1.48]} material={mats.darkMetal}>
          <boxGeometry args={[0.52, 0.62, 0.07]} />
        </mesh>

        {/* Left divider wall with Doorway opening to Hallway (x = -1.65) */}
        <mesh position={[-1.65, 2.8, -1.6]} rotation={[0, Math.PI / 2, 0]} material={mats.aptWall}>
          <planeGeometry args={[1.6, 5.6]} />
        </mesh>
        <mesh position={[-1.65, 2.8, 2.3]} rotation={[0, Math.PI / 2, 0]} material={mats.aptWall}>
          <planeGeometry args={[3.2, 5.6]} />
        </mesh>
        <mesh position={[-1.65, 3.6, 0.12]} rotation={[0, Math.PI / 2, 0]} material={mats.aptWall}>
          <planeGeometry args={[1.9, 2.8]} />
        </mesh>

        {/* Hallway back wall behind door (visible in Shot #13 & #14!) */}
        <mesh position={[-3.4, 2.6, 0.1]} rotation={[0, Math.PI / 2, 0]} material={mats.hallWall}>
          <planeGeometry args={[9, 5.4]} />
        </mesh>
        <mesh position={[-2.5, 2.6, -2.0]} material={mats.hallWall}>
          <planeGeometry args={[3.2, 5.4]} />
        </mesh>

        {/* Hinged Brown Apartment Door at x = -1.62, z = -0.68 */}
        <group position={[-1.62, 0, -0.68]} rotation={[0, aptDoorAngle, 0]}>
          <mesh position={[0, 1.12, 0.62]} castShadow receiveShadow material={mats.brownDoor}>
            <boxGeometry args={[0.09, 2.24, 1.24]} />
          </mesh>
          {/* Brass doorknob both sides */}
          <mesh position={[0.07, 1.02, 1.06]} material={mats.interTable}>
            <sphereGeometry args={[0.042, 12, 10]} />
          </mesh>
          <mesh position={[-0.07, 1.02, 1.06]} material={mats.interTable}>
            <sphereGeometry args={[0.042, 12, 10]} />
          </mesh>
        </group>

        {/* Lukas's Wooden Hacker Desk (right/center of apartment) */}
        <group position={[0.55, 0, -0.58]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow material={mats.warmWood}>
            <boxGeometry args={[2.15, 0.08, 0.92]} />
          </mesh>
          {[
            [-0.96, -0.36],
            [0.96, -0.36],
            [-0.96, 0.36],
            [0.96, 0.36],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} material={mats.darkMetal}>
              <boxGeometry args={[0.07, 0.72, 0.07]} />
            </mesh>
          ))}

          {/* Glowing Laptop / Monitor on desk left */}
          <group position={[-0.64, 0.79, 0.14]} rotation={[0, 0.25, 0]}>
            <mesh position={[0, 0.015, 0]} material={mats.darkMetal}>
              <boxGeometry args={[0.46, 0.025, 0.32]} />
            </mesh>
            <mesh position={[0, 0.16, 0.14]} rotation={[-0.22, 0, 0]} material={mats.darkMetal}>
              <boxGeometry args={[0.46, 0.29, 0.022]} />
            </mesh>
            <mesh position={[0, 0.16, 0.126]} rotation={[-0.22, Math.PI, 0]} layers={NOINK}>
              <planeGeometry args={[0.41, 0.24]} />
              <meshBasicMaterial color="#4bb8ff" />
            </mesh>
          </group>

          {/* Warm Amber Desk Lamp on right side (clearly framed in Shot #09!) */}
          <group position={[0.58, 0.78, 0.12]}>
            <mesh position={[0, 0.02, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.09, 0.11, 0.04, 16]} />
            </mesh>
            <mesh position={[0, 0.22, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.018, 0.018, 0.40, 10]} />
            </mesh>
            <mesh position={[-0.03, 0.40, 0]} rotation={[0, 0, 0.22]} material={mats.lampShade}>
              <coneGeometry args={[0.17, 0.19, 18]} />
            </mesh>
            <mesh position={[-0.05, 0.34, 0]} layers={NOINK}>
              <sphereGeometry args={[0.075, 12, 10]} />
              <meshBasicMaterial color="#ffbe55" />
            </mesh>
          </group>

          {/* Open Cardboard Pizza Box flat on desk front-right (Shots #11 & #14) */}
          {showPizzaDesk && (
            <group position={[0.28, 0.78, 0.28]} rotation={[0, -0.18, 0]}>
              <mesh material={mats.cardboard}>
                <boxGeometry args={[0.44, 0.038, 0.44]} />
              </mesh>
              <mesh position={[0, 0.024, 0]} layers={NOINK}>
                <cylinderGeometry args={[0.18, 0.18, 0.012, 20]} />
                <meshStandardMaterial color="#ffd23f" roughness={0.65} />
              </mesh>
            </group>
          )}

          {/* Glowing Smartphone flat on desk (Shots #26 & #46) */}
          {showNightPhone && (
            <group position={[0.24, 0.79, 0.24]} rotation={[0, -0.22, 0]}>
              <mesh material={mats.darkMetal}>
                <boxGeometry args={[0.16, 0.016, 0.28]} />
              </mesh>
              <mesh position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
                <planeGeometry args={[0.14, 0.24]} />
                <meshBasicMaterial color="#4caeff" />
              </mesh>
            </group>
          )}

          {/* Large Hero Monitor/Laptop centered on night desk for Shot #27 ("Kalt, Agenten. Sehr kalt.") */}
          {showMockLaptop && mockLaptopTex && (
            <group position={[0.0, 0.79, 0.10]} rotation={[0, 0, 0]}>
              <mesh position={[0, 0.02, 0.22]} material={mats.shelfMetal}>
                <boxGeometry args={[0.92, 0.035, 0.56]} />
              </mesh>
              <mesh position={[0, 0.62, -0.02]} rotation={[-0.08, 0, 0]} material={mats.darkMetal}>
                <boxGeometry args={[0.92, 1.18, 0.04]} />
              </mesh>
              <mesh position={[0, 0.62, 0.005]} rotation={[-0.08, 0, 0]} layers={NOINK}>
                <planeGeometry args={[0.84, 1.10]} />
                <meshBasicMaterial map={mockLaptopTex} toneMapped={false} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE E (x = -46): FBI BULLPEN & GLASS-PARTITION OFFICE (#18–#48)    */}
      {/* =================================================================== */}
      <group position={[-46, 0, 0]}>
        {/* Office floor */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.officeFloor}>
          <planeGeometry args={[14, 14]} />
        </mesh>
        {/* Main rich royal-navy FBI back wall (Shots #18, #23, #28, #30, #31) */}
        <mesh position={[0, 2.8, -2.5]} receiveShadow material={mats.navyWall}>
          <planeGeometry args={[14, 6.0]} />
        </mesh>
        {/* Left side wall enclosing bullpen */}
        <mesh position={[-3.8, 2.8, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.navyWall}>
          <planeGeometry args={[12, 6.0]} />
        </mesh>
        {/* Architectural Wainscoting Rail, Baseboard, Pilasters & Upper Pale Office Fascia */}
        <mesh position={[0, 1.04, -2.46]} material={mats.wallTrim}>
          <boxGeometry args={[10.5, 0.08, 0.06]} />
        </mesh>
        <mesh position={[0, 0.08, -2.46]} material={mats.darkMetal}>
          <boxGeometry args={[10.5, 0.16, 0.06]} />
        </mesh>
        <mesh position={[0, 2.95, -2.45]} material={mats.paleOfficeWall}>
          <boxGeometry args={[10.5, 0.62, 0.05]} />
        </mesh>
        {[-2.4, -0.95, 0.25, 1.55].map((px, i) => (
          <mesh key={i} position={[px, 1.82, -2.47]} material={mats.wallTrim}>
            <boxGeometry args={[0.10, 3.6, 0.05]} />
          </mesh>
        ))}

        {/* Crisp pale office ceiling band + Glowing Recessed Ceiling LED Panels */}
        <mesh position={[0, 3.25, -0.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.paleOfficeWall}>
          <planeGeometry args={[14, 8]} />
        </mesh>
        {[-1.4, 0.5, 2.2].map((lx, i) => (
          <mesh key={i} position={[lx, 3.22, -1.1]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}>
            <planeGeometry args={[1.15, 0.42]} />
            <meshBasicMaterial color="#eef5ff" />
          </mesh>
        ))}

        {/* Glowing FBI Crest Wall Sign on back-right wall (visible in #18, #23!) */}
        <mesh position={[0.68, 2.02, -2.42]} layers={NOINK}>
          <planeGeometry args={[0.68, 0.44]} />
          <meshBasicMaterial map={fbiSignBundle.tex} toneMapped={false} />
        </mesh>

        {/* Framed Blue Cyber-Ops Status Board on back-left wall */}
        <group position={[-1.65, 1.94, -2.43]}>
          <mesh material={mats.shelfMetal}>
            <boxGeometry args={[1.05, 0.68, 0.04]} />
          </mesh>
          <mesh position={[0, 0, 0.025]} layers={NOINK}>
            <planeGeometry args={[0.96, 0.59]} />
            <meshBasicMaterial color="#183873" />
          </mesh>
          {[-0.16, 0.0, 0.16].map((by, i) => (
            <mesh key={i} position={[-0.08, by, 0.028]} layers={NOINK}>
              <planeGeometry args={[0.68 - i * 0.12, 0.06]} />
              <meshBasicMaterial color={i === 0 ? "#5cc8ff" : "#8fb3e8"} />
            </mesh>
          ))}
        </group>

        {/* Background Metal 4-Drawer Filing Cabinets along back wall */}
        {[1.18, -2.18].map((cx, ci) => (
          <group key={ci} position={[cx, 0.68, -2.14]}>
            <mesh material={mats.cabinetMat}>
              <boxGeometry args={[0.56, 1.36, 0.54]} />
            </mesh>
            {[-0.45, -0.15, 0.15, 0.45].map((dy, di) => (
              <mesh key={di} position={[0, dy, 0.28]} material={mats.shelfMetal}>
                <boxGeometry args={[0.16, 0.03, 0.03]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Background Coworker Workstation Desk & Glowing Monitor (behind-left depth!) */}
        <group position={[-1.55, 0, -1.68]}>
          <mesh position={[0, 0.74, 0]} material={mats.interTable}>
            <boxGeometry args={[1.35, 0.07, 0.72]} />
          </mesh>
          <mesh position={[-0.22, 0.98, 0.10]} rotation={[0, 0.18, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.46, 0.30, 0.04]} />
          </mesh>
          <mesh position={[-0.22, 0.98, 0.126]} rotation={[0, 0.18, 0]} layers={NOINK}>
            <planeGeometry args={[0.41, 0.25]} />
            <meshBasicMaterial color="#3c9bff" />
          </mesh>
        </group>

        {/* Bright pale office wall on RIGHT side (x = +3.2, architectural backdrop for Nora #19, #34, #38, #43, #52, #61!) */}
        <mesh position={[3.2, 2.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={mats.paleOfficeWall}>
          <planeGeometry args={[12, 5.6]} />
        </mesh>
        {/* Architectural Details on Nora's Right Office Wall: Wainscoting, Window Frame & Wooden Credenza */}
        <mesh position={[3.16, 0.96, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.shelfMetal}>
          <boxGeometry args={[6.4, 0.05, 0.04]} />
        </mesh>
        <mesh position={[3.16, 0.08, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.darkMetal}>
          <boxGeometry args={[6.4, 0.16, 0.04]} />
        </mesh>
        {/* Subtle vertical aluminum wall mullions & frosted office window behind Nora (visible in tight CUs!) */}
        {[-0.95, -0.32, 0.32, 0.95].map((mz, i) => (
          <mesh key={i} position={[3.15, 1.95, mz]} rotation={[0, -Math.PI / 2, 0]} material={mats.shelfMetal}>
            <boxGeometry args={[0.045, 2.5, 0.04]} />
          </mesh>
        ))}
        <mesh position={[3.17, 1.85, 0]} rotation={[0, -Math.PI / 2, 0]} layers={NOINK}>
          <planeGeometry args={[1.22, 1.45]} />
          <meshBasicMaterial color="#d4dfee" />
        </mesh>
        <mesh position={[3.14, 1.56, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.shelfMetal}>
          <boxGeometry args={[1.95, 0.04, 0.04]} />
        </mesh>
        <mesh position={[3.14, 2.15, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.shelfMetal}>
          <boxGeometry args={[1.95, 0.04, 0.04]} />
        </mesh>
        {/* Low wooden credenza cabinet along Nora's office wall */}
        <mesh position={[2.95, 0.42, 0.85]} material={mats.warmWood}>
          <boxGeometry args={[0.42, 0.84, 1.15]} />
        </mesh>

        {/* Glass Partition Wall framing right midground (Shots #28, #40, #48) */}
        <group position={[1.65, 0, -0.5]}>
          <mesh position={[0, 1.45, 0]} material={mats.glassMat} layers={NOINK}>
            <boxGeometry args={[0.04, 2.9, 3.8]} />
          </mesh>
          {[-1.8, -0.6, 0.6, 1.8].map((gz, i) => (
            <mesh key={i} position={[0, 1.45, gz]} material={mats.darkMetal}>
              <boxGeometry args={[0.07, 2.9, 0.07]} />
            </mesh>
          ))}
          <mesh position={[0, 2.86, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.08, 0.08, 3.85]} />
          </mesh>
        </group>

        {/* Lukas's FBI Office Desk (shifted cleanly left: x ∈ [-47.00, -45.46] so Nora/Director stand cleanly beside it in 2-shots!) */}
        <group position={[-0.23, 0, -0.10]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow material={mats.interTable}>
            <boxGeometry args={[1.54, 0.08, 0.96]} />
          </mesh>
          {[
            [-0.68, -0.38],
            [0.68, -0.38],
            [-0.68, 0.38],
            [0.68, 0.38],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} material={mats.darkMetal}>
              <boxGeometry args={[0.07, 0.72, 0.07]} />
            </mesh>
          ))}
          {/* Dark monitor on left corner of desk */}
          <mesh position={[-0.46, 0.96, 0.14]} rotation={[0, 0.28, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.52, 0.34, 0.04]} />
          </mesh>
          <mesh position={[-0.46, 0.80, 0.14]} material={mats.darkMetal}>
            <boxGeometry args={[0.12, 0.10, 0.12]} />
          </mesh>
          {/* Crisp white ceramic coffee mug on desk right */}
          <mesh position={[0.48, 0.85, 0.18]} material={mats.whiteCeramic}>
            <cylinderGeometry args={[0.06, 0.055, 0.14, 16]} />
          </mesh>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE F (x = -70): ARCHIVE CORRIDOR & CORK INVESTIGATION BOARD       */}
      {/* =================================================================== */}
      <group position={[-70, 0, 0]}>
        {/* Bright pale office / archive floor & walls */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.officeFloor}>
          <planeGeometry args={[16, 16]} />
        </mesh>
        <mesh position={[0, 2.8, -2.8]} receiveShadow material={mats.paleOfficeWall}>
          <planeGeometry args={[16, 6.2]} />
        </mesh>

        {/* --- Archive Shelves Packed with "GEIST 2018..2024" Boxes (left half, x = -2.2, Shot #20!) --- */}
        <group position={[-2.2, 0, -1.2]}>
          {/* Metal shelf uprights & planks */}
          {[-1.28, 0.0, 1.28].map((sx, i) => (
            <mesh key={i} position={[sx, 1.5, 0]} material={mats.shelfMetal}>
              <boxGeometry args={[0.06, 3.0, 0.52]} />
            </mesh>
          ))}
          {[0.58, 1.28, 1.98, 2.68].map((sy, i) => (
            <mesh key={i} position={[0, sy, 0]} material={mats.shelfMetal}>
              <boxGeometry args={[2.68, 0.05, 0.54]} />
            </mesh>
          ))}
          {/* 3x3 Grid of Cardboard Boxes with Year Labels */}
          {[
            [-0.84, 2.24, 0], [0.0, 2.24, 1], [0.84, 2.24, 2],
            [-0.84, 1.54, 3], [0.0, 1.54, 4], [0.84, 1.54, 5],
            [-0.84, 0.84, 6], [0.0, 0.84, 7], [0.84, 0.84, 8],
          ].map(([bx, by, idx], i) => (
            <group key={i} position={[bx, by, 0.04]}>
              <mesh material={mats.cardboard} castShadow>
                <boxGeometry args={[0.68, 0.48, 0.44]} />
              </mesh>
              <mesh position={[0, 0, 0.224]} layers={NOINK}>
                <planeGeometry args={[0.66, 0.46]} />
                <meshBasicMaterial map={archiveBoxBundles[idx].tex} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>

        {/* --- Wheeled Cork Investigation Board (right half, x = +2.4, Shots #21, #22 & Act 5 #59, #60, #62!) --- */}
        <group position={[2.4, 0, -1.0]}>
          {/* Rolling steel base legs */}
          <mesh position={[-1.08, 0.45, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.07, 0.90, 0.07]} />
          </mesh>
          <mesh position={[1.08, 0.45, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.07, 0.90, 0.07]} />
          </mesh>
          <mesh position={[-1.08, 0.04, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.08, 0.08, 0.68]} />
          </mesh>
          <mesh position={[1.08, 0.04, 0]} material={mats.darkMetal}>
            <boxGeometry args={[0.08, 0.08, 0.68]} />
          </mesh>
          {/* Pivoting Cork Board Panel (rotates smoothly 180° in Act 5!) */}
          <group position={[0, 1.62, 0]} rotation={[0, corkBoardYaw, 0]}>
            <mesh material={mats.warmWood} castShadow>
              <boxGeometry args={[2.32, 1.72, 0.07]} />
            </mesh>
            {/* Front Cork Investigation Face (+Z) */}
            <mesh position={[0, 0, 0.039]} layers={NOINK}>
              <planeGeometry args={[2.24, 1.64]} />
              <meshBasicMaterial map={corkBoardTex} toneMapped={false} />
            </mesh>
            {/* Clean White Reverse Whiteboard Face (-Z, visible at START of Act 5 Shot #59!) */}
            <mesh position={[0, 0, -0.039]} rotation={[0, Math.PI, 0]} layers={NOINK}>
              <planeGeometry args={[2.22, 1.62]} />
              <meshStandardMaterial color="#e8edf5" roughness={0.55} />
            </mesh>
          </group>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE G (x = -94): CYBER WAR ROOM WORLD MAP (Shots #24, #25)         */}
      {/* =================================================================== */}
      <group position={[-94, 0, 0]}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.darkNavyFloor}>
          <planeGeometry args={[16, 16]} />
        </mesh>
        <mesh position={[0, 2.8, -3.2]} material={mats.navyWall}>
          <planeGeometry args={[16, 6.2]} />
        </mesh>
        {/* Giant glowing wall-mounted world map display */}
        <group position={[0, 1.78, -2.4]}>
          <mesh material={mats.darkMetal}>
            <boxGeometry args={[4.45, 2.55, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.078]} layers={NOINK}>
            <planeGeometry args={[4.28, 2.40]} />
            <meshBasicMaterial map={worldMapTex} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE H (x = -118): NORA'S CLOSED OFFICE DOOR & ELECTRONIC LOCK      */}
      {/* =================================================================== */}
      <group position={[-118, 0, 0]}>
        {/* Cool grey-blue office wall surrounding door */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.officeFloor}>
          <planeGeometry args={[12, 12]} />
        </mesh>
        <mesh position={[0, 2.5, -1.0]} material={mats.paleOfficeWall}>
          <planeGeometry args={[10, 5.4]} />
        </mesh>
        {/* Dark door frame */}
        <mesh position={[0, 1.18, -0.95]} material={mats.darkMetal}>
          <boxGeometry args={[1.38, 2.38, 0.10]} />
        </mesh>
        {/* Warm rich brown wooden office door */}
        <mesh position={[0, 1.15, -0.90]} castShadow receiveShadow material={mats.brownDoor}>
          <boxGeometry args={[1.22, 2.30, 0.09]} />
        </mesh>
        {/* Sleek silver metallic horizontal door handle on right */}
        <mesh position={[0.42, 1.04, -0.82]} material={mats.shelfMetal}>
          <boxGeometry args={[0.20, 0.035, 0.06]} />
        </mesh>
        {/* Glowing Electronic Keycard Lock Panel mounted above handle (#57 & #58!) */}
        <group position={[0.44, 1.32, -0.84]}>
          <mesh material={mats.darkMetal}>
            <boxGeometry args={[0.17, 0.27, 0.025]} />
          </mesh>
          <mesh position={[0, 0, 0.015]} layers={NOINK}>
            <planeGeometry args={[0.155, 0.255]} />
            <meshBasicMaterial map={doorLockTex} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* =================================================================== */}
      {/* ZONE D (y = 16): REAL 3D HORIZONTAL MACRO TABLE & ANGLED HUD STAGE  */}
      {/* =================================================================== */}
      {macroPlane.visible && (
        <group position={[0, 16, 0]}>
          {macroPlane.tabletop ? (
            <>
              {/* Dark room floor/background visible beyond top or bottom edge of the real 3D table! */}
              <mesh position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
                <planeGeometry args={[18, 18]} />
                <meshBasicMaterial color={macroPlane.backdropColor ?? "#070f22"} />
              </mesh>
              <mesh position={[0, 1.8, -3.2]} layers={NOINK}>
                <planeGeometry args={[18, 8]} />
                <meshBasicMaterial color={macroPlane.backdropColor ?? "#070f22"} />
              </mesh>

              {/* Real 3D Horizontal Tabletop Surface (creates authentic perspective trapezoid & table edges!) */}
              <mesh
                position={macroPlane.tablePos ?? [0, -0.05, 0]}
                receiveShadow
                layers={NOINK}
              >
                <boxGeometry
                  args={[
                    macroPlane.tableSize?.[0] ?? 5.6,
                    0.09,
                    macroPlane.tableSize?.[1] ?? 2.6,
                  ]}
                />
                <meshStandardMaterial
                  color={macroPlane.tableColor ?? "#bda885"}
                  roughness={0.78}
                  metalness={0.04}
                />
              </mesh>

              {/* Soft drop shadow underneath elevated card/paper/badge lying flat on table */}
              {macroPlane.showDeskShadow && (
                <mesh
                  position={[
                    macroPlane.pos[0] + 0.035,
                    macroPlane.pos[1] - 0.004,
                    macroPlane.pos[2] + 0.045,
                  ]}
                  rotation={[-Math.PI / 2, 0, macroPlane.rot[2]]}
                  layers={NOINK}
                >
                  <planeGeometry args={[macroPlane.w * 1.02, macroPlane.h * 1.02]} />
                  <meshBasicMaterial color="#120e08" transparent opacity={0.32} depthWrite={false} />
                </mesh>
              )}

              {/* Crisp high-DPI macro document/poster/badge lying FLAT horizontally in XZ plane! */}
              <mesh
                position={macroPlane.pos}
                rotation={[-Math.PI / 2, 0, macroPlane.rot[2]]}
                layers={NOINK}
              >
                <planeGeometry args={[macroPlane.w, macroPlane.h]} />
                <meshBasicMaterial map={macroTex} toneMapped={false} />
              </mesh>

              {/* Optional secondary layered tabletop card (e.g., SEOUL card sliding out of envelope in #45!) */}
              {macroPlane.secondaryCard && (
                <>
                  <mesh
                    position={[
                      macroPlane.secondaryCard.pos[0] + 0.025,
                      macroPlane.secondaryCard.pos[1] - 0.003,
                      macroPlane.secondaryCard.pos[2] + 0.032,
                    ]}
                    rotation={[-Math.PI / 2, 0, macroPlane.secondaryCard.rotZ ?? 0]}
                    layers={NOINK}
                  >
                    <planeGeometry args={[macroPlane.secondaryCard.w * 1.02, macroPlane.secondaryCard.h * 1.02]} />
                    <meshBasicMaterial color="#120e08" transparent opacity={0.30} depthWrite={false} />
                  </mesh>
                  <mesh
                    position={macroPlane.secondaryCard.pos}
                    rotation={[-Math.PI / 2, 0, macroPlane.secondaryCard.rotZ ?? 0]}
                    layers={NOINK}
                  >
                    <planeGeometry args={[macroPlane.secondaryCard.w, macroPlane.secondaryCard.h]} />
                    <meshBasicMaterial map={macroPlane.secondaryCard.tex} toneMapped={false} />
                  </mesh>
                </>
              )}

              {/* Optional Open 3D Silver Laptop sitting at back of macro desk (Shot #55 smoking-gun composition!) */}
              {macroPlane.deskLaptopTex && (
                <group position={[0.04, 0.01, -0.58]}>
                  {/* Silver laptop keyboard deck */}
                  <mesh position={[0, 0.015, 0.24]} material={mats.shelfMetal}>
                    <boxGeometry args={[1.18, 0.03, 0.48]} />
                  </mesh>
                  {/* Angled screen lid */}
                  <mesh position={[0, 0.42, -0.02]} rotation={[-0.22, 0, 0]} material={mats.darkMetal}>
                    <boxGeometry args={[1.18, 0.78, 0.035]} />
                  </mesh>
                  <mesh position={[0, 0.42, 0.002]} rotation={[-0.22, 0, 0]} layers={NOINK}>
                    <planeGeometry args={[1.10, 0.70]} />
                    <meshBasicMaterial map={macroPlane.deskLaptopTex} toneMapped={false} />
                  </mesh>
                </group>
              )}

              {/* Optional Real 3D Hinging Royal-Blue Folder Cover Flap (Shot #39 slams smoothly 180° shut!) */}
              {typeof macroPlane.folderCloseP === "number" && macroPlane.folderCloseP > 0.001 && (
                <group
                  position={[
                    macroPlane.pos[0] - macroPlane.w * 0.5,
                    macroPlane.pos[1] + 0.014,
                    macroPlane.pos[2],
                  ]}
                  rotation={[0, 0, (1 - macroPlane.folderCloseP) * Math.PI]}
                >
                  <mesh position={[macroPlane.w * 0.5, 0.006, 0]} castShadow layers={NOINK}>
                    <boxGeometry args={[macroPlane.w * 1.01, 0.014, macroPlane.h * 1.01]} />
                    <meshStandardMaterial color="#1d56ba" roughness={0.62} />
                  </mesh>
                </group>
              )}
            </>
          ) : (
            <group key="macro_screen">
              {/* Vertical angled cyber/monitor screen backdrop */}
              <mesh position={[0, 0, -0.95]} layers={NOINK}>
                <planeGeometry args={[14, 14]} />
                <meshBasicMaterial color={macroPlane.backdropColor ?? "#05102b"} />
              </mesh>
              <mesh position={macroPlane.pos} rotation={macroPlane.rot} layers={NOINK}>
                <planeGeometry args={[macroPlane.w, macroPlane.h]} />
                <meshBasicMaterial key={macroTex.uuid} map={macroTex} toneMapped={false} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
};
