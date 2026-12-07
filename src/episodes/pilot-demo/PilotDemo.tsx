import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import { twoTone } from "../../engine/shade";
import { cardShade } from "../../engine/cardshade";
import { Pen, bodyFront, type Expr, type Outfit } from "../../engine/toon";
import { createScreenTexture, updateScreenTexture } from "../../engine/screens";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps } from "../../engine/types";
import { DEMO_WORDS } from "./words";

export const PILOT_DEMO_FRAMES = 150; // 5 s @ 30 fps

const HERO_OUTFIT: Outfit = {
  jacket: "#d89235",
  pants: "#2d3442",
  boots: "#241726",
  hat: "hair",
  hair: "#433128",
  skin: "#ffe2c2",
};

function makeCharacterTexture(expr: Expr, blink: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 600, 1000);
  const pen = new Pen(ctx);
  bodyFront(pen, HERO_OUTFIT, {
    expr,
    mode: "stand",
    blink,
    seed: 7,
    light: -0.7,
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const BunkerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const t = frame / fps;

  const isAlert = t >= 2.0;

  const screenTex = useMemo(
    () =>
      createScreenTexture({
        header: "BUNKER NR. 7 · SYSTEM ARCHE",
        title: "KAPAZITÄT",
        bigValue: "100",
        subtitle: "ALLE PLÄTZE BELEGT",
        footer: "STATUS: GESCHLOSSEN",
        variant: "normal",
        progress: 1.0,
      }),
    []
  );

  // Update 3D monitor texture synchronously so Remotion captures the exact frame
  const remainingSec = Math.max(0, 600 - Math.floor(Math.max(0, t - 2.0) * 12));
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");
  if (isAlert) {
    updateScreenTexture(screenTex, {
      header: "BUNKER NR. 7 · SYSTEM ARCHE",
      title: "ACHTUNG!",
      bigValue: "101",
      subtitle: "PERSONEN ERKANNT",
      footer: `PLÄTZE: 100 · ${mm}:${ss}`,
      variant: "alert",
    });
  } else {
    updateScreenTexture(screenTex, {
      header: "BUNKER NR. 7 · SYSTEM ARCHE",
      title: "KAPAZITÄT",
      bigValue: "100",
      subtitle: "ALLE PLÄTZE BELEGT",
      footer: "STATUS: GESCHLOSSEN",
      variant: "normal",
      progress: Math.min(1, 0.72 + t * 0.16),
    });
  }

  const heroExpr: Expr = t < 2.0 ? "nervous" : "shock";
  const heroBlink = frame % 58 >= 54;

  const heroTex = useMemo(
    () => makeCharacterTexture(heroExpr, heroBlink),
    [heroExpr, heroBlink]
  );
  useEffect(() => () => heroTex.dispose(), [heroTex]);

  // Materials using the shared 2.5D twoTone & cardShade shaders
  const mats = useMemo(() => {
    const wall = twoTone(
      new THREE.MeshLambertMaterial({ color: "#3d2f33" })
    );
    const floor = twoTone(
      new THREE.MeshLambertMaterial({ color: "#282b34" })
    );
    const frameSteel = twoTone(
      new THREE.MeshLambertMaterial({ color: "#525866" })
    );
    const hazard = twoTone(
      new THREE.MeshLambertMaterial({ color: "#d69d2c" })
    );
    const siren = new THREE.MeshStandardMaterial({
      color: "#ff2e2e",
      emissive: new THREE.Color("#ff2424"),
      emissiveIntensity: 3.2,
      roughness: 0.2,
    });
    return { wall, floor, frameSteel, hazard, siren };
  }, []);

  const heroMat = useMemo(
    () =>
      cardShade(
        new THREE.MeshLambertMaterial({
          map: heroTex,
          transparent: true,
          alphaTest: 0.15,
          side: THREE.DoubleSide,
        })
      ),
    [heroTex]
  );

  // Enable NOINK layer on camera so 2D characters & 3D screens render cleanly
  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK);

  // Subtle creeping camera push-in (never static!)
  const push = t * 0.18;
  cam.position.set(Math.sin(t * 0.6) * 0.12, 1.55, 5.2 - push);
  cam.lookAt(0, 1.55, -2.5);
  cam.updateMatrixWorld();

  // Pulsing siren intensity
  mats.siren.emissiveIntensity = isAlert ? 2.8 + Math.sin(t * 14) * 1.4 : 0.4;

  return (
    <>
      <color attach="background" args={[isAlert ? "#1c0a0d" : "#111722"]} />
      <fog attach="fog" args={[isAlert ? "#220c10" : "#111722", 10, 32]} />

      <hemisphereLight args={["#6e7fa8", "#1c1619", 0.7]} />
      <directionalLight position={[4, 7, 6]} intensity={2.2} color="#fff0df" />
      <pointLight
        position={[0, 3.3, -1.6]}
        intensity={isAlert ? 6 + Math.sin(t * 14) * 3 : 1.0}
        distance={14}
        color={isAlert ? "#ff3b30" : "#4be1e8"}
      />

      {/* Bunker floor */}
      <mesh
        position={[0, 0, -2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={mats.floor}
      >
        <planeGeometry args={[12, 18]} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 2.8, -4.5]} material={mats.wall}>
        <boxGeometry args={[10, 6.2, 0.5]} />
      </mesh>

      {/* Side walls & structural ribs */}
      <mesh position={[-3.4, 2.8, -1]} material={mats.wall}>
        <boxGeometry args={[0.5, 6.2, 14]} />
      </mesh>
      <mesh position={[3.4, 2.8, -1]} material={mats.wall}>
        <boxGeometry args={[0.5, 6.2, 14]} />
      </mesh>
      {[-3.2, -0.8, 1.6].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-3.05, 2.6, 0]} material={mats.frameSteel}>
            <boxGeometry args={[0.35, 5.4, 0.35]} />
          </mesh>
          <mesh position={[3.05, 2.6, 0]} material={mats.frameSteel}>
            <boxGeometry args={[0.35, 5.4, 0.35]} />
          </mesh>
          <mesh position={[0, 4.9, 0]} material={mats.frameSteel}>
            <boxGeometry args={[6.5, 0.4, 0.4]} />
          </mesh>
        </group>
      ))}

      {/* Hazard trim under monitor */}
      <mesh position={[0, 1.38, -4.15]} material={mats.hazard}>
        <boxGeometry args={[2.55, 0.14, 0.25]} />
      </mesh>

      {/* Glowing 3D German status screen (NOINK so text stays razor sharp) */}
      <group position={[0, 2.85, -4.12]}>
        <mesh material={mats.frameSteel} position={[0, 0, -0.09]}>
          <boxGeometry args={[2.65, 3.15, 0.14]} />
        </mesh>
        <mesh position={[0, 0, 0.02]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[2.35, 2.88]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Overhead alarm siren */}
      <mesh position={[0, 4.55, -3.5]} material={mats.siren}>
        <cylinderGeometry args={[0.16, 0.2, 0.28, 16]} />
      </mesh>

      {/* 2D Hero character billboard (NOINK layer -> uses its own plum ink) */}
      <mesh
        position={[0, 0.96, 1.4]}
        material={heroMat}
        onUpdate={(m) => m.layers.set(NOINK)}
      >
        <planeGeometry args={[1.15, 1.92]} />
      </mesh>

      <PostStack
        focus={Math.max(0.5, cam.position.z - 1.4)}
        cInf={isAlert ? 4.5 : 2.5}
        bloomIntensity={isAlert ? 0.65 : 0.35}
      />
    </>
  );
};

export const PilotDemo: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  return (
    <AbsoluteFill style={{ background: "#111722" }}>
      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 42, near: 0.2, far: 120 }}
      >
        <BunkerScene />
      </ThreeCanvas>

      {subtitles ? <Subtitles words={DEMO_WORDS} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
