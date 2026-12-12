import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostStack } from "../../engine/PostStack";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { HERO_VARIANTS } from "../../engine/modernChar";
import { autoViewFromCamera, createLiveCharCard } from "../../engine/liveChar";
import {
  beatDoubleTake,
  beatPointGesture,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";
import {
  applyCamPose,
  bulletTimeClock,
  CAM_CURVES,
  crashZoomPunch,
  evalOrbitCamera,
  handheld,
  hitStopClock,
  jumpCutPunchIn,
  orbitToPose,
  type CamPose,
} from "../../engine/camCraft";
import {
  drawDigitRollCanvas,
  FlashCut,
  ImpactFlash,
  JumpCutTick,
} from "../../engine/CamOverlays";
import { createContactShadowTexture } from "../../engine/pbrTextures";

export const CAMCRAFT_DEMO_FRAMES = 300; // 10.0 s @ 30 fps (4 cinematic camera techniques!)

const HERO_CFG = {
  ...HERO_VARIANTS.A.cfg,
  stubble: "none" as const,
};

type ActMeta = {
  title: string;
  subtitle: string;
  pills: string[];
  accent: string;
};

function getActMeta(t: number): ActMeta {
  if (t < 2.5) {
    return {
      title: "1 · 3-STEP JUMP-CUT PUNCH-IN + DIGIT ROLL",
      subtitle: "3 резких шага зума без интерполяции (1.0× → 1.48× → 2.12×) + одометр 50 → 49",
      pills: ["jumpCutPunchIn", "JumpCutTick", "drawDigitRollCanvas"],
      accent: "#3ef5a3",
    };
  }
  if (t < 5.0) {
    return {
      title: "2 · CRASH-ZOOM IMPACT + HIT-STOP",
      subtitle: "6f откат-замах → 6f рывок → 3f стоп-кадр + ImpactFlash + затухающая тряска",
      pills: ["crashZoomPunch", "hitStopClock", "ImpactFlash"],
      accent: "#ff6b6b",
    };
  }
  if (t < 7.8) {
    return {
      title: "3 · DUAL-CLOCK BULLET-TIME ORBIT",
      subtitle: "Мир и пыль плавно замирают в стоп-кадре, пока 3D-камера облетает на 75°",
      pills: ["bulletTimeClock", "evalOrbitCamera", "Spherical Arc"],
      accent: "#6ec6ff",
    };
  }
  return {
    title: "4 · PULL-BACK ISOLATION + ALIVE DRIFT",
    subtitle: "Геометрический отъезд (CAM_CURVES.heavy) + дыхание камеры + затемнение фона",
    pills: ["CAM_CURVES.heavy", "handheld", "Pull-Back Isolation"],
    accent: "#ffd166",
  };
}

/** Procedural 3D floating dust cloud (freezes cleanly during Bullet-Time!) */
function createDustGeometry(count = 160): THREE.BufferGeometry {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const s2 = Math.sin((i + 1) * 78.233) * 43758.5453;
    const s3 = Math.sin((i + 1) * 37.719) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    pos[i * 3] = (r1 - 0.5) * 4.4;
    pos[i * 3 + 1] = 0.25 + r2 * 2.5;
    pos[i * 3 + 2] = (r3 - 0.5) * 3.8;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return g;
}

const BunkerCamScene: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();
  const t = frame / fps;

  // Mood transitions cleanly across acts (cool tense bunker -> crimson alert -> dark isolation)
  setKlausMood(t >= 7.8 ? "pipe_dark" : t >= 1.06 ? "cold_shock" : "warm_bunker");

  const card = useMemo(() => createLiveCharCard(HERO_CFG, 0.08, false), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const dustGeo = useMemo(() => createDustGeometry(180), []);

  // 3D Diegetic Bunker Monitor CanvasTexture (uses `drawDigitRollCanvas`!)
  const screenObj = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }, []);

  const wallMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#4e5e78", roughness: 0.94, metalness: 0.0 })
      ),
    []
  );
  const floorMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#687285", roughness: 0.9, metalness: 0.0 })
      ),
    []
  );
  const pillarMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#364154", roughness: 0.88, metalness: 0.1 })
      ),
    []
  );

  useEffect(() => {
    return () => {
      card.dispose();
      shadowTex.dispose();
      dustGeo.dispose();
      screenObj.tex.dispose();
      wallMat.dispose();
      floorMat.dispose();
      pillarMat.dispose();
    };
  }, [card, shadowTex, dustGeo, screenObj, wallMat, floorMat, pillarMat]);

  // ------------------------------------------------------------------
  // Compute World Time (Dual-Clock Bullet-Time & Global Hit-Stop!)
  // ------------------------------------------------------------------
  let worldT = t;
  let freezeFactor = 0;

  if (t >= 2.5 && t < 5.0) {
    // Hit-stop 3-frame global freeze right on the Crash-Zoom slam frame (f = 105)
    const hs = hitStopClock(frame, [105], 3);
    worldT = hs.worldFrame / fps;
  } else if (t >= 5.0 && t < 7.8) {
    // Dual-clock bullet time: brakes smoothly at 5.45s, freezes 1.45s while camera orbits 75°!
    const bt = bulletTimeClock(t, 5.45, 1.35, 0.25);
    worldT = bt.worldTime;
    freezeFactor = bt.freezeFactor;
  }

  // ------------------------------------------------------------------
  // Compute 3D Camera Pose per Act using `camCraft.ts`
  // ------------------------------------------------------------------
  let camPose: CamPose;
  let bgLightMul = 1.0;

  if (t < 2.5) {
    // ACT 1: 3-Step Jump-Cut Punch-In onto centered Hero + Giant Counter Screen
    const jc = jumpCutPunchIn(t, [0.55, 1.08], [1.0, 1.38, 1.82]);
    const baseDist = 4.35 / jc.zoom;
    const targetY = jc.stepIndex === 0 ? 1.24 : jc.stepIndex === 1 ? 1.34 : 1.44;
    const [hx, hy] = handheld(t, 0.008);
    camPose = orbitToPose([hx * 0.5, targetY + hy * 0.5, -0.2], baseDist, 0.04, 0.03, 38, 0);
  } else if (t < 5.0) {
    // ACT 2: Crash-Zoom Impact Slam (6f pull-back -> 6f rush -> 3f hit-stop + decaying shake!)
    const localT = t - 2.5;
    const cz = crashZoomPunch(localT - 0.60, 4.35, 2.20, {
      mode: "impact",
      windupDur: 0.20,
      rushDur: 0.20,
      shakeAmp: 0.042,
    });
    const [hx, hy] = handheld(t, 0.011);
    camPose = orbitToPose(
      [cz.shake[0] + hx, 1.32 + cz.shake[1] + hy, 0.0],
      cz.distance,
      -0.04,
      0.02,
      37,
      cz.shake[0] * 0.85
    );
  } else if (t < 7.8) {
    // ACT 3: Dual-Clock Spherical Bullet-Time Orbit (-36° -> +40° around frozen Lukas & dust!)
    const localT = t - 5.0;
    camPose = evalOrbitCamera(
      localT,
      [
        { t: 0.0, target: [0, 1.15, 0], distance: 3.35, azimuth: -0.62, elevation: 0.08, fov: 37 },
        {
          t: 2.05,
          target: [0, 1.12, 0],
          distance: 2.85,
          azimuth: 0.68,
          elevation: 0.16,
          fov: 36,
          curve: "heavy",
        },
        {
          t: 2.8,
          target: [0, 1.15, 0],
          distance: 3.20,
          azimuth: 0.45,
          elevation: 0.08,
          fov: 37,
          curve: "land",
        },
      ],
      { handheldAmp: 0.008 }
    );
  } else {
    // ACT 4: Pull-Back Isolation + Alive Drift + cascading dim of ambient room lights
    const localT = t - 7.8;
    const dimP = CAM_CURVES.heavy(Math.max(0, Math.min(1, localT / 1.45)));
    bgLightMul = 1.0 - dimP * 0.82;
    camPose = evalOrbitCamera(
      localT,
      [
        { t: 0.0, target: [0, 1.24, -0.15], distance: 2.35, azimuth: 0.05, elevation: 0.04, fov: 37 },
        {
          t: 1.55,
          target: [0, 1.28, -0.35],
          distance: 4.85,
          azimuth: -0.14,
          elevation: 0.14,
          fov: 40,
          curve: "heavy",
        },
      ],
      { handheldAmp: 0.012, aliveDriftAz: -0.025 }
    );
  }

  applyCamPose(camera, camPose);

  // ------------------------------------------------------------------
  // Update 3D Diegetic Bunker Screen (`50 -> 49` mechanical odometer roll!)
  // ------------------------------------------------------------------
  {
    const { ctx, canvas, tex } = screenObj;
    const rollP = Math.max(0, Math.min(1, (t - 1.06) / 0.55));
    const isRed = t >= 1.06;

    ctx.fillStyle = isRed ? "#1c090d" : "#091815";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle scanlines
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let y = 0; y < canvas.height; y += 8) {
      ctx.fillRect(0, y, canvas.width, 2);
    }

    // Outer frame
    ctx.strokeStyle = isRed ? "#ff4c4c" : "#3ef5a3";
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    // Header label
    ctx.fillStyle = isRed ? "#ff8c8c" : "#8cffca";
    ctx.font = "800 28px Menlo, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isRed ? "ALERT · BUNKER CAP" : "STATUS · SAFE", canvas.width / 2, 58);

    // Rolling odometer number (`50` -> `49`) + `/50`
    drawDigitRollCanvas(
      ctx,
      "50",
      "49",
      rollP,
      canvas.width / 2 - 74,
      178,
      146,
      isRed ? "#ff4e4e" : "#45ffac"
    );
    ctx.fillStyle = isRed ? "rgba(255,140,140,0.72)" : "rgba(140,255,202,0.72)";
    ctx.font = "800 72px Menlo, Monaco, monospace";
    ctx.textAlign = "left";
    ctx.fillText("/50", canvas.width / 2 + 24, 198);

    tex.needsUpdate = true;
  }

  // ------------------------------------------------------------------
  // Update Hero (using `worldT` so Bullet-Time & Hit-Stop freeze Lukas naturally!)
  // ------------------------------------------------------------------
  const av = autoViewFromCamera([0, 0, 0], 0, camPose.pos, 1.72);
  let heroOpts = composeCharMotion(
    {
      view: av.view,
      facing: av.facing,
      cameraYaw: av.cameraYaw,
      cameraPitch: av.cameraPitch,
      expr: t >= 1.15 ? "shock" : "neutral",
      sweat: t >= 2.9,
      armPose: t >= 5.0 && t < 7.8 ? "point" : "hips",
    },
    idlePersonality(worldT, "calm", 3)
  );

  if (t >= 2.5 && t < 5.0) {
    heroOpts = composeCharMotion(
      heroOpts,
      beatDoubleTake(worldT - 2.90, 1, 1.85, 1.1)
    );
  } else if (t >= 5.0 && t < 7.8) {
    heroOpts = composeCharMotion(
      { ...heroOpts, expr: "suspicious", armPose: "point" },
      beatPointGesture(worldT - 5.15, 1, 1.8, 1.15)
    );
  } else if (t >= 7.8) {
    heroOpts = composeCharMotion(heroOpts, { expr: "nervous", sweat: true, lookX: 0, lookY: -0.1 });
  }

  card.update(heroOpts);

  // Dust moves with `worldT` -> completely suspended in mid-air during Bullet-Time!
  const dustY = Math.sin(worldT * 1.1) * 0.14;
  const dustRotY = worldT * 0.24;

  return (
    <>
      <color attach="background" args={[t >= 7.8 ? "#121722" : "#222b3c"]} />
      <fogExp2 attach="fog" args={[t >= 7.8 ? "#10141f" : "#243044", 0.085]} />

      <hemisphereLight args={["#dce8ff", "#4a3b34", 0.85 * bgLightMul + 0.15]} />
      <directionalLight
        position={[3.0, 5.4, 3.8]}
        intensity={2.2 * bgLightMul + 0.35}
        color={t >= 1.06 ? "#ffd9cc" : "#eef6ff"}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />
      {/* Rim & screen bounce lights (non-shadow, GPU-safe, zero specular glare on matte LED!) */}
      <pointLight
        position={[0, 1.9, -0.55]}
        intensity={t >= 1.06 ? 4.8 : 3.6}
        decay={2}
        color={t >= 1.06 ? "#ff4040" : "#3ef5a3"}
      />
      <pointLight
        position={[-2.2, 2.0, 1.5]}
        intensity={2.4 * bgLightMul}
        decay={2}
        color="#7ec4ff"
      />

      {/* Concrete bunker floor, back wall, side pillars */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[18, 18]} />
      </mesh>
      <mesh position={[0, 2.8, -1.65]} receiveShadow material={wallMat}>
        <planeGeometry args={[14, 7]} />
      </mesh>
      <mesh position={[-1.95, 2.2, -1.2]} castShadow receiveShadow material={pillarMat}>
        <boxGeometry args={[0.38, 4.4, 0.42]} />
      </mesh>
      <mesh position={[1.95, 2.2, -1.2]} castShadow receiveShadow material={pillarMat}>
        <boxGeometry args={[0.38, 4.4, 0.42]} />
      </mesh>

      {/* Giant 3D Diegetic Bunker Screen (`50 -> 49` odometer, centered cleanly above hero!) */}
      <group position={[0.0, 2.06, -1.52]}>
        <mesh castShadow>
          <boxGeometry args={[1.64, 1.06, 0.12]} />
          <meshStandardMaterial color="#181e2a" roughness={0.6} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.066]}>
          <planeGeometry args={[1.52, 0.94]} />
          <meshStandardMaterial
            map={screenObj.tex}
            emissiveMap={screenObj.tex}
            emissive={new THREE.Color("#ffffff")}
            emissiveIntensity={1.36}
            roughness={0.96}
            metalness={0.0}
          />
        </mesh>
      </group>

      {/* Floating 3D Dust Motes (freeze in mid-air during Dual-Clock Bullet-Time!) */}
      <points geometry={dustGeo} position={[0, dustY, 0]} rotation={[0, dustRotY, 0]}>
        <pointsMaterial
          size={0.042}
          color={freezeFactor > 0.4 ? "#8ee4ff" : "#ffe6c4"}
          transparent
          opacity={0.78}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Lukas Y-axis billboarded 2.5D card with grounded 2-bone IK feet + contact shadow */}
      <group position={[0.0, 0, 0]}>
        <mesh
          position={[0, 0.86, 0]}
          rotation={[av.cardPitchX, av.cardYawY, 0]}
          material={card.mat}
        >
          <planeGeometry args={[1.02, 1.72]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
          <planeGeometry args={[0.82, 0.50]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.86} depthWrite={false} />
        </mesh>
      </group>

      <PostStack bloomIntensity={0.34} cInf={t >= 1.06 ? 0.55 : 0.12} grainSeed={frame} />
    </>
  );
};

export const CamCraftDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const meta = getActMeta(t);

  // Synced overlay pulses
  const jc = t < 2.5 ? jumpCutPunchIn(t, [0.55, 1.08], [1.0, 1.48, 2.08]) : { tickPulse: 0, zoom: 1, stepIndex: 0 };
  const bt = t >= 5.0 && t < 7.8 ? bulletTimeClock(t, 5.45, 1.35, 0.25) : { freezeFactor: 0, worldTime: t };

  return (
    <AbsoluteFill style={{ backgroundColor: "#141926", fontFamily: "system-ui, -apple-system, sans-serif" }}>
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
        camera={{ position: [0, 1.24, 3.6], fov: 38, near: 0.08, far: 45 }}
      >
        <BunkerCamScene frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Jump-Cut 2-frame tick pulse (Act 1) */}
      <JumpCutTick pulse={jc.tickPulse} />

      {/* Climax 3-frame ImpactFlash on Crash-Zoom slam (Act 2, frame 105 = 3.50s) */}
      <ImpactFlash triggerFrame={105} duration={3} accent="#ff4e4e" />

      {/* Optical Warm FlashCut into Bullet-Time (frame 150) & into Pull-Back (frame 234) */}
      <FlashCut triggerFrame={150} duration={7} peakOpacity={0.68} />
      <FlashCut triggerFrame={234} duration={7} peakOpacity={0.55} />

      {/* Bullet-Time LIVE indicator badge when world is frozen */}
      {bt.freezeFactor > 0.35 && (
        <div
          style={{
            position: "absolute",
            bottom: 132,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "rgba(12, 24, 42, 0.86)",
              border: "2px solid rgba(110, 198, 255, 0.85)",
              color: "#9ae0ff",
              padding: "12px 28px",
              borderRadius: 999,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 1.2,
            }}
          >
            WORLD TIME: 0.00× FROZEN · CAMERA ORBIT: LIVE
          </div>
        </div>
      )}

      {/* Top HUD Banner */}
      <div
        style={{
          position: "absolute",
          top: 68,
          left: 44,
          right: 44,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "rgba(12, 16, 26, 0.86)",
            border: `2px solid ${meta.accent}88`,
            borderRadius: 20,
            padding: "16px 26px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: "#ffffff", letterSpacing: 0.4 }}>
            {meta.title}
          </div>
          <div style={{ fontSize: 21, fontWeight: 500, color: "#c9d7ec", marginTop: 6 }}>
            {meta.subtitle}
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            {meta.pills.map((p) => (
              <span
                key={p}
                style={{
                  background: `${meta.accent}22`,
                  border: `1.5px solid ${meta.accent}99`,
                  color: meta.accent,
                  padding: "4px 14px",
                  borderRadius: 999,
                  fontSize: 18,
                  fontWeight: 700,
                }}
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
