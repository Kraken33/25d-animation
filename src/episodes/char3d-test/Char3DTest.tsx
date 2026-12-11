import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostStack } from "../../engine/PostStack";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { HERO_VARIANTS, type ModernExpr } from "../../engine/modernChar";
import { createLiveCharCard } from "../../engine/liveChar";
import {
  beatDoubleBlink,
  beatHeadShake,
  beatNod,
  beatSigh,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import { createContactShadowTexture } from "../../engine/pbrTextures";

export const CHAR3D_TEST_FRAMES = 210; // 7.0 s @ 30 fps: Acting Beats & Micro-Expressions Demo

const HERO_CFG = {
  ...HERO_VARIANTS.A.cfg,
  stubble: "none" as const,
};

function getActingBeatInfo(t: number): { label: string; expr: ModernExpr; sweat?: boolean } {
  if (t < 1.3) return { label: "1 · EYE SACCADES (живой взгляд)", expr: "neutral" };
  if (t < 3.3) return { label: "2 · DEEP SIGH (глубокий вздох)", expr: "nervous" };
  if (t < 4.1) return { label: "3 · DOUBLE BLINK (растерянность)", expr: "suspicious" };
  if (t < 5.0) return { label: "4 · STARTLE FLINCH (испуг + пружина)", expr: "shock", sweat: true };
  if (t < 6.0) return { label: "5 · HEAD SHAKE (недоверчиво «нет»)", expr: "suspicious" };
  return { label: "6 · ANTICIPATION NOD (кивок)", expr: "warm_smirk" };
}

const SceneInner: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();
  const t = frame / fps;
  const info = getActingBeatInfo(t);

  setKlausMood("golden_street");

  const card = useMemo(() => createLiveCharCard(HERO_CFG, 0.08, false), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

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

  const wallMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color("#6e84a8"),
          roughness: 0.95,
          metalness: 0.0,
        })
      ),
    []
  );

  useEffect(() => {
    return () => {
      card.dispose();
      shadowTex.dispose();
      floorMat.dispose();
      wallMat.dispose();
    };
  }, [card, shadowTex, floorMat, wallMat]);

  // Compose restrained personality baseline + crisp story-motivated acting beats!
  const saccade =
    t < 1.3
      ? eyeSaccade(t, [
          { t: 0.0, x: 0, y: 0 },
          { t: 0.35, x: -0.65, y: -0.05 },
          { t: 0.78, x: 0.55, y: 0.08 },
          { t: 1.12, x: 0, y: 0 },
        ])
      : {};

  card.update(
    composeCharMotion(
      {
        view: "three_quarter",
        expr: info.expr,
        sweat: info.sweat ?? false,
        armPose: "hips",
      },
      idlePersonality(t, "calm", 2),
      saccade,
      beatSigh(t - 1.35, 1.9, 1.05),
      beatDoubleBlink(t - 3.45),
      beatStartle(t - 4.15, 0.78, 1.1),
      beatHeadShake(t - 5.05, 0.88, 1.0),
      beatNod(t - 6.05, 2, 0.85, 1.0)
    )
  );

  camera.position.set(0.0, 1.28, 2.05);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = 36;
    pCam.updateProjectionMatrix();
  }
  camera.lookAt(0, 1.22, 0);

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

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[20, 20]} />
      </mesh>
      <mesh position={[0, 3.5, -2.8]} receiveShadow material={wallMat}>
        <planeGeometry args={[18, 9]} />
      </mesh>

      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.92, 0]} material={card.mat}>
          <planeGeometry args={[1.15, 1.92]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <planeGeometry args={[0.92, 0.58]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
      </group>

      <PostStack bloomIntensity={0.26} cInf={0} grainSeed={frame} />
    </>
  );
};

export const Char3DTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const info = getActingBeatInfo(t);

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
        camera={{ position: [0, 1.28, 2.05], fov: 36, near: 0.08, far: 45 }}
      >
        <SceneInner frame={frame} fps={fps} />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          top: 96,
          left: 56,
          right: 56,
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
            padding: "16px 28px",
            borderRadius: 18,
            border: "2px solid rgba(255,255,255,0.18)",
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 0.4,
          }}
        >
          {info.label}
        </div>
      </div>
    </AbsoluteFill>
  );
};
