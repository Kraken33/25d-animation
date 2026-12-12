import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PostStack } from "../../engine/PostStack";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { HERO_VARIANTS, type DrawCharOpts } from "../../engine/modernChar";
import { createLiveCharCard } from "../../engine/liveChar";
import {
  beatDoubleTake,
  beatHeadTurnArc,
  beatPointGesture,
  beatSigh,
  beatWeightShift,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";
import { createContactShadowTexture } from "../../engine/pbrTextures";

export const PRINCIPLES_DEMO_FRAMES = 240; // 8.0 s @ 30 fps (4 beats x 2.0 s)

const HERO_CFG = {
  ...HERO_VARIANTS.A.cfg,
  stubble: "none" as const,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

type BeatMeta = {
  idx: number;
  title: string;
  subtitle: string;
  pills: string[];
  curveLabel: string;
  localStart: number;
  localDur: number;
};

const BEATS: BeatMeta[] = [
  {
    idx: 0,
    title: "1 · ПОВОРОТ ГОЛОВЫ ПО ДУГЕ",
    subtitle: "Глаза опережают на 3 кадра · дуга шеи + моргание · захлёст корпуса",
    pills: ["Arc", "Eyes Lead", "Anticipation", "Overlap"],
    curveLabel: "Поворот головы (X) + дуга (Y)",
    localStart: 0.0,
    localDur: 2.0,
  },
  {
    idx: 1,
    title: "2 · ДВОЙНОЙ ВЗГЛЯД (DOUBLE-TAKE)",
    subtitle: "Колени сгибаются в замахе · шаг назад на испуге · передняя стопа на полу",
    pills: ["2-Bone IK", "Brace Step", "Anticipation", "Follow-Through"],
    curveLabel: "Наклон + шаг-упор (стопы на полу)",
    localStart: 2.0,
    localDur: 2.0,
  },
  {
    idx: 2,
    title: "3 · ЖЕСТ УКАЗАНИЯ + ОПОРА НОГ",
    subtitle: "Замах назад · дуга плеча · перенос веса и подъём задней пятки на носке",
    pills: ["Anticipation", "Arc", "Toe-Pinned Heel", "Follow-Through"],
    curveLabel: "Вынос руки (X) + опора ног",
    localStart: 4.0,
    localDur: 2.0,
  },
  {
    idx: 3,
    title: "4 · ТЯЖЁЛЫЙ ВЗДОХ + ПЕРЕНОС ВЕСА",
    subtitle: "Вдох → пауза → выдох со смягчением колен и переносом веса без отрыва стоп",
    pills: ["Weight", "Knee IK", "Secondary Action", "Appeal"],
    curveLabel: "Дыхание + вес в коленях",
    localStart: 6.0,
    localDur: 2.0,
  },
];

function getBeatMeta(t: number): BeatMeta {
  if (t < 2.0) return BEATS[0];
  if (t < 4.0) return BEATS[1];
  if (t < 6.0) return BEATS[2];
  return BEATS[3];
}

/**
 * BEFORE: Naive linear / unison animation (what typical AI/code scenes look like without Disney principles).
 */
function evalBeforeOpts(t: number): { opts: DrawCharOpts; metric: number } {
  if (t < 2.0) {
    // Beat 1: Straight linear horizontal head slide, eyes & head locked in unison, no dip, no blink
    const p = clamp01((t - 0.25) / 0.58);
    const dir = -1 + 2 * p;
    return {
      opts: {
        view: "three_quarter",
        expr: "neutral",
        armPose: "hips",
        headShiftX: dir * 0.78,
        lookX: dir * 0.72,
        headTilt: 0,
        bodyLean: 0,
      },
      metric: dir,
    };
  }
  if (t < 4.0) {
    // Beat 2: Instant linear switch to shock, everything starts & stops on the exact same frame
    const localT = t - 2.0;
    const p = clamp01((localT - 0.50) / 0.30);
    const out = 1 - clamp01((localT - 1.35) / 0.35);
    const k = p * out;
    return {
      opts: {
        view: "three_quarter",
        expr: localT >= 0.50 ? "shock" : "neutral",
        sweat: localT >= 0.55,
        armPose: "hips",
        lookX: 0.75 * k,
        bodyLean: -0.075 * k,
        headShiftX: 0.45 * k,
        headTilt: -0.05 * k,
        armOffsetL: [-14 * k, -20 * k],
        armOffsetR: [14 * k, -20 * k],
      },
      metric: k,
    };
  }
  if (t < 6.0) {
    // Beat 3: Linear arm push on a flat diagonal, frozen head and torso
    const localT = t - 4.0;
    const inP = clamp01((localT - 0.25) / 0.40);
    const outP = 1 - clamp01((localT - 1.35) / 0.35);
    const k = inP * outP;
    return {
      opts: {
        view: "three_quarter",
        expr: "neutral",
        armPose: "point",
        lookX: 0.65 * k,
        armOffsetR: [38 * k, -24 * k],
      },
      metric: k,
    };
  }
  // Beat 4: Mechanical symmetric sine-wave bobbing (floaty, weightless)
  const localT = t - 6.0;
  const s = Math.sin(localT * Math.PI * 2.2);
  return {
    opts: {
      view: "three_quarter",
      expr: "nervous",
      armPose: "hips",
      breath: s * 0.85,
      headTilt: s * 0.06,
      armOffsetL: [0, -s * 10],
      armOffsetR: [0, -s * 10],
      blink: Math.floor(localT * 1.4) % 2 === 1 && (localT * 1.4) % 1 < 0.14,
    },
    metric: s,
  };
}

/**
 * AFTER: Disney 12 Principles via `charMotion.ts` (Anticipation, Arc, Follow-Through, Holds, Weight).
 */
function evalAfterOpts(t: number): { opts: DrawCharOpts; metric: number } {
  if (t < 2.0) {
    const turn = beatHeadTurnArc(t - 0.25, -1, 1, 0.58, true, 1.12);
    const opts = composeCharMotion(
      { view: "three_quarter", expr: "neutral", armPose: "hips" },
      idlePersonality(t, "calm", 2),
      t < 0.25 ? { headShiftX: -0.78 * 1.12, lookX: -0.72 * 1.12, bodyLean: -0.045 * 1.12 } : turn
    );
    return { opts, metric: (opts.headShiftX ?? 0) / (0.78 * 1.12) };
  }
  if (t < 4.0) {
    const localT = t - 2.0;
    const dtBeat = beatDoubleTake(localT - 0.18, 1, 1.62, 1.15);
    const opts = composeCharMotion(
      {
        view: "three_quarter",
        expr: localT >= 0.76 ? "shock" : localT >= 0.42 ? "suspicious" : "neutral",
        sweat: localT >= 0.78,
        armPose: "hips",
      },
      idlePersonality(t, "calm", 2),
      dtBeat
    );
    return { opts, metric: -(opts.bodyLean ?? 0) / 0.095 };
  }
  if (t < 6.0) {
    const localT = t - 4.0;
    const ptBeat = beatPointGesture(localT - 0.20, 1, 1.60, 1.15);
    const opts = composeCharMotion(
      { view: "three_quarter", expr: localT > 0.35 && localT < 1.55 ? "eager_grin" : "neutral", armPose: "point" },
      idlePersonality(t, "calm", 2),
      ptBeat
    );
    return { opts, metric: (opts.armOffsetR?.[0] ?? 0) / 42 };
  }
  const localT = t - 6.0;
  const sigh = beatSigh(localT - 0.08, 1.85, 1.15);
  const weight = beatWeightShift(localT - 0.18, -1, 1.65, 1.0);
  const opts = composeCharMotion(
    { view: "three_quarter", expr: localT > 1.05 ? "relieved_squeeze" : "nervous", armPose: "hips" },
    idlePersonality(t, "calm", 2),
    sigh,
    weight
  );
  return { opts, metric: (opts.breath ?? 0) / 1.2 };
}

const StudioScene: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();
  const t = frame / fps;

  setKlausMood("golden_street");

  const cardBefore = useMemo(() => createLiveCharCard(HERO_CFG, 0.08, false), []);
  const cardAfter = useMemo(() => createLiveCharCard(HERO_CFG, 0.08, false), []);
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
          color: new THREE.Color("#637a9f"),
          roughness: 0.95,
          metalness: 0.0,
        })
      ),
    []
  );

  useEffect(() => {
    return () => {
      cardBefore.dispose();
      cardAfter.dispose();
      shadowTex.dispose();
      floorMat.dispose();
      wallMat.dispose();
    };
  }, [cardBefore, cardAfter, shadowTex, floorMat, wallMat]);

  const beforeRes = evalBeforeOpts(t);
  const afterRes = evalAfterOpts(t);
  // Left (BEFORE) reproduces the old rigid-plank lean bug where bodyLean rotated the whole card off the floor
  const legacyTiltZ = -(beforeRes.opts.bodyLean ?? 0);
  cardBefore.update({ ...beforeRes.opts, bodyLean: 0 });
  cardAfter.update(afterRes.opts);

  camera.position.set(0.0, 1.00, 3.95);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = 38;
    pCam.updateProjectionMatrix();
  }
  camera.lookAt(0, 0.90, 0);

  return (
    <>
      <color attach="background" args={["#9bb1ce"]} />
      <fogExp2 attach="fog" args={["#9bb1ce", 0.028]} />

      <hemisphereLight args={["#eef4ff", "#6e5548", 0.95]} />
      <directionalLight
        position={[3.4, 5.6, 3.6]}
        intensity={2.4}
        color="#fff0d4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-2.8, 2.2, -2.0]} intensity={4.0} decay={2} color="#82c6ff" />
      <pointLight position={[2.6, 0.8, 2.0]} intensity={1.8} decay={2} color="#ffb878" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[20, 20]} />
      </mesh>
      <mesh position={[0, 3.5, -2.8]} receiveShadow material={wallMat}>
        <planeGeometry args={[18, 9]} />
      </mesh>

      {/* LEFT: BEFORE (Old rigid plank tilt — front foot lifts off floor, shadow stays flat) */}
      <group position={[-0.36, 0, 0]}>
        <group rotation={[0, 0, legacyTiltZ]}>
          <mesh position={[0, 0.82, 0]} material={cardBefore.mat}>
            <planeGeometry args={[0.96, 1.60]} />
          </mesh>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <planeGeometry args={[0.74, 0.46]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
      </group>

      {/* Subtle floor reference line directly under sneakers so planted soles are 100% verifiable */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.02]}>
        <planeGeometry args={[3.2, 0.012]} />
        <meshBasicMaterial color="#3b4860" transparent opacity={0.55} />
      </mesh>

      {/* RIGHT: AFTER (Disney 12 Principles + Grounded 2-Bone IK Legs & Planted Feet) */}
      <group position={[0.36, 0, 0]}>
        <mesh position={[0, 0.82, 0]} material={cardAfter.mat}>
          <planeGeometry args={[0.96, 1.60]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <planeGeometry args={[0.74, 0.46]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
      </group>

      <PostStack bloomIntensity={0.24} cInf={0} grainSeed={frame} />
    </>
  );
};

/**
 * Real-time SVG motion curve comparator showing BEFORE (flat/linear/sine) vs AFTER (anticipation/arc/overshoot)
 */
const CurveComparator: React.FC<{ beat: BeatMeta; t: number }> = ({ beat, t }) => {
  const W = 940;
  const H = 156;
  const padX = 24;
  const padY = 22;
  const samples = 60;

  const { beforePath, afterPath, curX, curBeforeY, curAfterY } = useMemo(() => {
    const toX = (p: number) => padX + p * (W - padX * 2);
    const toY = (v: number) => H * 0.5 - Math.max(-1.25, Math.min(1.25, v)) * (H * 0.36);

    const bPts: string[] = [];
    const aPts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const p = i / samples;
      const st = beat.localStart + p * beat.localDur;
      const bv = evalBeforeOpts(st).metric;
      const av = evalAfterOpts(st).metric;
      bPts.push(`${i === 0 ? "M" : "L"} ${toX(p).toFixed(1)} ${toY(bv).toFixed(1)}`);
      aPts.push(`${i === 0 ? "M" : "L"} ${toX(p).toFixed(1)} ${toY(av).toFixed(1)}`);
    }

    const curP = clamp01((t - beat.localStart) / beat.localDur);
    return {
      beforePath: bPts.join(" "),
      afterPath: aPts.join(" "),
      curX: toX(curP),
      curBeforeY: toY(evalBeforeOpts(t).metric),
      curAfterY: toY(evalAfterOpts(t).metric),
    };
  }, [beat, t]);

  return (
    <div
      style={{
        background: "rgba(14, 19, 30, 0.88)",
        borderRadius: 20,
        border: "2px solid rgba(255,255,255,0.16)",
        padding: "16px 24px 12px",
        width: 988,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
          fontSize: 22,
          fontWeight: 700,
          color: "#dce6f5",
        }}
      >
        <span>{beat.curveLabel}</span>
        <span style={{ display: "flex", gap: 22, fontSize: 20 }}>
          <span style={{ color: "#ff7b7b" }}>● ДО (линейно)</span>
          <span style={{ color: "#3ef5a3" }}>● ПОСЛЕ (Disney 12)</span>
        </span>
      </div>

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
        {/* Zero axis */}
        <line
          x1={padX}
          y1={H * 0.5}
          x2={W - padX}
          y2={H * 0.5}
          stroke="rgba(255,255,255,0.16)"
          strokeDasharray="6 6"
          strokeWidth={2}
        />
        {/* Playhead vertical line */}
        <line x1={curX} y1={padY - 10} x2={curX} y2={H - 10} stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
        {/* BEFORE curve */}
        <path d={beforePath} fill="none" stroke="#ff6b6b" strokeWidth={4} strokeOpacity={0.85} />
        {/* AFTER curve */}
        <path d={afterPath} fill="none" stroke="#3ef5a3" strokeWidth={5} />
        {/* Playhead markers */}
        <circle cx={curX} cy={curBeforeY} r={8} fill="#ff6b6b" stroke="#0e131e" strokeWidth={3} />
        <circle cx={curX} cy={curAfterY} r={9} fill="#3ef5a3" stroke="#0e131e" strokeWidth={3} />
      </svg>
    </div>
  );
};

export const PrinciplesDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const beat = getBeatMeta(t);

  return (
    <AbsoluteFill style={{ backgroundColor: "#9bb1ce", fontFamily: "system-ui, -apple-system, sans-serif" }}>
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
        camera={{ position: [0, 1.00, 3.95], fov: 38, near: 0.08, far: 45 }}
      >
        <StudioScene frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Center vertical split line */}
      <div
        style={{
          position: "absolute",
          top: 320,
          bottom: 300,
          left: "50%",
          width: 3,
          marginLeft: -1.5,
          background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.55) 12%, rgba(255,255,255,0.55) 88%, transparent)",
          pointerEvents: "none",
        }}
      />

      {/* Top Header: Beat Title + Active Principles */}
      <div
        style={{
          position: "absolute",
          top: 64,
          left: 44,
          right: 44,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "rgba(14, 19, 30, 0.86)",
            border: "2px solid rgba(255,255,255,0.18)",
            borderRadius: 20,
            padding: "16px 28px",
            textAlign: "center",
            width: "100%",
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 800, color: "#ffffff", letterSpacing: 0.4 }}>
            {beat.title}
          </div>
          <div style={{ fontSize: 22, fontWeight: 500, color: "#c4d5ee", marginTop: 6 }}>
            {beat.subtitle}
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            {beat.pills.map((p) => (
              <span
                key={p}
                style={{
                  background: "rgba(62, 245, 163, 0.16)",
                  border: "1.5px solid rgba(62, 245, 163, 0.55)",
                  color: "#6effbc",
                  padding: "4px 14px",
                  borderRadius: 999,
                  fontSize: 19,
                  fontWeight: 700,
                }}
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        {/* Left vs Right column badges */}
        <div style={{ display: "flex", width: "100%", justifyContent: "space-between", padding: "4px 18px 0" }}>
          <div
            style={{
              background: "rgba(180, 38, 46, 0.88)",
              border: "2px solid rgba(255, 160, 160, 0.65)",
              color: "#ffffff",
              padding: "10px 24px",
              borderRadius: 14,
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            ДО · Линейно / В унисон
          </div>
          <div
            style={{
              background: "rgba(18, 128, 86, 0.90)",
              border: "2px solid rgba(110, 255, 188, 0.75)",
              color: "#ffffff",
              padding: "10px 24px",
              borderRadius: 14,
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            ПОСЛЕ · 12 Принципов
          </div>
        </div>
      </div>

      {/* Bottom Live Motion-Curve HUD */}
      <div
        style={{
          position: "absolute",
          bottom: 72,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <CurveComparator beat={beat} t={t} />
      </div>
    </AbsoluteFill>
  );
};
