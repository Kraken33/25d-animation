import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostStack } from "../../engine/PostStack";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { HERO_VARIANTS, type ArmPose, type ModernCharConfig, type ModernExpr } from "../../engine/modernChar";
import { createHybridChar3D } from "../../engine/hybridChar3d";
import {
  beatNod,
  beatStartle,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";

export const HYBRID_CHAR_DEMO_FRAMES = 240; // 8.0 s @ 30 fps

const LUKAS_PETROL_CFG: ModernCharConfig = {
  ...HERO_VARIANTS.A.cfg,
  stubble: "none",
};

const LUKAS_101_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#2d1d15",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#e2a21e",
  collarColor: "#20273b",
  pantsColor: "#181d2c",
  accentColor: "#ffe066",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

function getPhaseInfo(t: number): {
  badge: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  armPose: ArmPose;
  expr: ModernExpr;
  walkPhase: number;
  wavePhase: number;
  sweat: boolean;
  showSecond: boolean;
} {
  // 1. Smooth 360° horizontal turntable orbit (0.0 .. 3.5 s)
  if (t < 3.5) {
    const p = t / 3.5;
    const angle = p * Math.PI * 2;
    const r = 3.25;
    return {
      badge: `3D BODY · 2D PARTS · ORBIT ${Math.round(p * 360)}°`,
      camPos: [Math.sin(angle) * r, 1.12, Math.cos(angle) * r],
      lookAt: [0, 0.94, 0],
      fov: 36,
      armPose: "hips",
      expr: p > 0.72 && p < 0.92 ? "warm_smirk" : "happy_relief",
      walkPhase: 0,
      wavePhase: 0,
      sweat: false,
      showSecond: false,
    };
  }

  // 2. Vertical crane sweep: +48° top-down -> -22° worm's-eye (3.5 .. 5.0 s)
  if (t < 5.0) {
    const p = (t - 3.5) / 1.5;
    const isHigh = p < 0.52;
    const sub = isHigh ? p / 0.52 : (p - 0.52) / 0.48;
    const elevDeg = isHigh ? 14 + Math.sin(sub * Math.PI) * 38 : 6 - Math.sin(sub * Math.PI) * 26;
    const elevRad = (elevDeg * Math.PI) / 180;
    const yawRad = isHigh ? 0.36 * Math.sin(sub * Math.PI) : -0.32 * Math.sin(sub * Math.PI);
    const dist = isHigh ? 3.45 : 2.95;
    const horiz = Math.cos(elevRad) * dist;
    return {
      badge: isHigh
        ? `3D BODY · TOP-DOWN +${Math.round(elevDeg)}°`
        : `3D BODY · LOW ANGLE ${Math.round(elevDeg)}°`,
      camPos: [
        Math.sin(yawRad) * horiz,
        Math.max(0.18, 0.96 + Math.sin(elevRad) * dist),
        Math.cos(yawRad) * horiz,
      ],
      lookAt: [0, 0.94, 0],
      fov: 36,
      armPose: "hips",
      expr: isHigh ? "suspicious" : "warm_smirk",
      walkPhase: 0,
      wavePhase: 0,
      sweat: false,
      showSecond: false,
    };
  }

  // 3. Walking & waving in 3/4 orbit (5.0 .. 6.5 s)
  if (t < 6.5) {
    const p = (t - 5.0) / 1.5;
    const walking = p < 0.55;
    const yawRad = walking ? 0.68 - p * 0.45 : -0.25 + (p - 0.55) * 0.6;
    const r = 3.1;
    return {
      badge: walking ? "3D BODY · WALKING 3/4" : "3D BODY · RAISE HAND GESTURE",
      camPos: [Math.sin(yawRad) * r, 1.08, Math.cos(yawRad) * r],
      lookAt: [0, 0.94, 0],
      fov: 36,
      armPose: walking ? "idle" : "raise_right",
      expr: "happy_relief",
      walkPhase: walking ? p * 2.2 : 0,
      wavePhase: 0,
      sweat: false,
      showSecond: false,
    };
  }

  // 4. Close-up acting + dual outfit showcase (6.5 .. 8.0 s)
  const p = (t - 6.5) / 1.5;
  const isShock = p < 0.45;
  return {
    badge: isShock ? "CLOSE-UP · STARTLE ACTING" : "DUAL OUTFIT · 3D ZIP-HOODIE #101",
    camPos: isShock ? [0.28, 1.24, 1.85] : [0.38, 1.12, 3.15],
    lookAt: isShock ? [0.0, 1.18, 0.0] : [0.34, 0.96, 0.0],
    fov: 35,
    armPose: isShock ? "plead" : "hips",
    expr: isShock ? "shock" : "warm_smirk",
    walkPhase: 0,
    wavePhase: 0,
    sweat: isShock,
    showSecond: !isShock,
  };
}

const SceneInner: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();
  const t = frame / fps;
  const info = getPhaseInfo(t);

  setKlausMood("golden_street");

  const heroRig = useMemo(
    () => createHybridChar3D(LUKAS_PETROL_CFG, { emissiveIntensity: 0.08, flat2D: false }),
    []
  );
  const secondRig = useMemo(
    () =>
      createHybridChar3D(LUKAS_101_CFG, {
        emissiveIntensity: 0.08,
        flat2D: false,
        chestBadge: "101",
      }),
    []
  );

  const floorMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color("#cfd6e2"),
          roughness: 0.92,
          metalness: 0.0,
        })
      ),
    []
  );

  const ringMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color("#b4c0d4"),
          roughness: 0.94,
          metalness: 0.0,
        })
      ),
    []
  );

  const propMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color("#526482"),
          roughness: 0.88,
          metalness: 0.05,
        })
      ),
    []
  );

  useEffect(() => {
    return () => {
      heroRig.dispose();
      secondRig.dispose();
      floorMat.dispose();
      ringMat.dispose();
      propMat.dispose();
    };
  }, [heroRig, secondRig, floorMat, ringMat, propMat]);

  // Configure camera
  camera.position.set(...info.camPos);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = info.fov;
    pCam.updateProjectionMatrix();
  }
  camera.lookAt(...info.lookAt);

  // Update primary hero hybrid rig (with live charMotion beats!)
  heroRig.root.position.set(0, 0, 0);
  heroRig.root.rotation.set(0, 0, 0);
  heroRig.update(
    composeCharMotion(
      {
        expr: info.expr,
        armPose: info.armPose,
        walkPhase: info.walkPhase,
        wavePhase: info.wavePhase,
        sweat: info.sweat,
        liveTime: t,
      },
      idlePersonality(t, "calm", 1),
      t >= 6.5 && t < 7.2 ? beatStartle(t - 6.55, 0.65, 1.0) : {},
      t >= 7.2 ? beatNod(t - 7.25, 1, 0.55, 0.9) : {}
    ),
    info.camPos,
    [0, 0, 0],
    0
  );

  // Update second outfit character (#101 ochre zip-hoodie) when visible
  secondRig.root.visible = info.showSecond;
  if (info.showSecond) {
    const pos2: [number, number, number] = [0.76, 0, -0.18];
    const yaw2 = -0.35;
    secondRig.root.position.set(...pos2);
    secondRig.root.rotation.set(0, yaw2, 0);
    secondRig.update(
      composeCharMotion(
        {
          expr: "happy_relief",
          armPose: "point",
          liveTime: t,
          liveSeed: 7,
        },
        idlePersonality(t, "calm", 7)
      ),
      info.camPos,
      pos2,
      yaw2
    );
  }

  return (
    <>
      <color attach="background" args={["#9bb1ce"]} />
      <fogExp2 attach="fog" args={["#9bb1ce", 0.036]} />

      <hemisphereLight args={["#eef4ff", "#6e5548", 0.95]} />
      <directionalLight
        position={[3.4, 5.6, 3.6]}
        intensity={2.45}
        color="#fff0d4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-2.6, 2.2, -2.2]} intensity={4.2} decay={2} color="#82c6ff" />
      <pointLight position={[2.2, 0.6, 2.0]} intensity={1.8} decay={2} color="#ffb878" />

      {/* Ground & turntable studio floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[28, 28]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow material={ringMat}>
        <circleGeometry args={[1.35, 48]} />
      </mesh>

      {/* Spatial reference blocks outside camera orbit radius so 360° turn is 100% unobstructed */}
      <mesh position={[-3.8, 0.75, -3.5]} castShadow receiveShadow material={propMat}>
        <boxGeometry args={[0.75, 1.5, 0.75]} />
      </mesh>
      <mesh position={[3.6, 0.45, -3.6]} castShadow receiveShadow material={propMat}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
      </mesh>

      {/* Hybrid 3D-Body + 2D-Parts Characters */}
      <primitive object={heroRig.root} />
      <primitive object={secondRig.root} />

      <PostStack bloomIntensity={0.24} cInf={0} grainSeed={frame} />
    </>
  );
};

export const HybridCharDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const info = getPhaseInfo(t);

  return (
    <AbsoluteFill style={{ backgroundColor: "#9bb1ce" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ position: [0, 1.12, 3.25], fov: 36, near: 0.08, far: 45 }}
      >
        <SceneInner frame={frame} fps={fps} />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          top: 84,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#f4f7fb",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "rgba(18, 22, 34, 0.78)",
            padding: "14px 26px",
            borderRadius: 16,
            border: "2px solid rgba(255,255,255,0.18)",
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 0.6,
          }}
        >
          {info.badge}
        </div>
      </div>
    </AbsoluteFill>
  );
};
