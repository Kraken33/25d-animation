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
  arcDip,
  beatNod,
  beatSigh,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import { applyCamPose, CAM_CURVES, evalOrbitCamera } from "../../engine/camCraft";
import { createContactShadowTexture } from "../../engine/pbrTextures";

export const MUG_DEMO_FRAMES = 240; // 8.0 s @ 30 fps: Full 4-phase Hand & Contact Contract!

const HERO_CFG = {
  ...HERO_VARIANTS.A.cfg,
  stubble: "none" as const,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

type PhaseMeta = {
  phase: string;
  subtitle: string;
  pills: string[];
  accent: string;
};

function getPhaseMeta(t: number): PhaseMeta {
  if (t < 1.55) {
    return {
      phase: "1 · APPROACH (Подход по дуге · наша обычная кисть)",
      subtitle: "Глаза смотрят на кружку на 3 кадра раньше · кисть без лишних пальцев до хвата",
      pills: ["Eyes Lead", "Arc Approach", "Original Hand", "2-Bone IK"],
      accent: "#6ec6ff",
    };
  }
  if (t < 2.35) {
    return {
      phase: "2 · ESTABLISHMENT (Захват ручки · Контракт)",
      subtitle: "Якорь в локальной системе кружки · пальцы смыкаются · 0 px скольжения",
      pills: ["Prop-Frame Anchor", "Zero Overshoot", "Layered Fingers"],
      accent: "#3ef5a3",
    };
  }
  if (t < 5.65) {
    return {
      phase: "3 · HOLD & SIP (Фикс. длина костей + Глоток)",
      subtitle: "Локоть сгибается по 2-Bone IK · кружка наклоняется вместе с кистью",
      pills: ["Fixed Bone Lengths", "Curved Lift Arc", "Grounded Knees"],
      accent: "#ffd166",
    };
  }
  return {
    phase: "4 · RELEASE (Посадка на стол + Разжатие)",
    subtitle: "Точный контакт дна со столом · разжатие кисти · отвод руки по дуге",
    pills: ["Table Contact", "Finger Release", "Warm Smirk"],
    accent: "#ff9f68",
  };
}

/**
 * Computes exact deterministic 4-phase Hand & Contact Contract animation for Lukas + Ceramic Mug:
 *   - Table rest anchor: `(430, 568)` with exact table surface `tableY = 610` -> world `Y = 0.630`
 *   - 0.00..1.55 s: Approach (hand rises from resting hip along arc with open pre-shape toward handle)
 *   - 1.55..2.35 s: Establishment (wrist locks on prop-frame anchor, fingers wrap handle, subtle anticipation dip)
 *   - 2.35..5.65 s: Hold & Sip (curved lift arc -> cozy hold -> tilt to mouth for sip -> warm exhale -> chest hold)
 *   - 5.65..8.00 s: Release (smooth arc down onto table at `y=568` -> fingers open -> hand relaxes back)
 */
function evalMugTimeline(t: number) {
  const TABLE_Y = 610;
  const REST_X = 430;
  const REST_Y = 568; // base = 568 + 42 = 610 (dead flush on 3D table top!)
  const HOLD_X = 408;
  const HOLD_Y = 474;
  const SIP_X = 374;
  const SIP_Y = 324;

  let mugX = REST_X;
  let mugY = REST_Y;
  let tilt = 0;
  let grip = 0;
  let attach = 0;
  let handPos: [number, number] = [194, 622];
  let expr: ModernExpr = "neutral";
  let forceBlink = false;
  let headTiltExtra = 0;
  let bodyLeanExtra = 0;
  let kneeBendExtra = 0;

  if (t < 1.55) {
    // PHASE 1: APPROACH (hand lifts along curved arc with open pre-shape)
    const p = CAM_CURVES.heavy(clamp01((t - 0.35) / 1.15));
    const hx = 194 + (384 - 194) * p;
    const hy = 622 + (573 - 622) * p - arcDip(p, 58); // generous natural upward arc!
    handPos = [hx, hy];
    attach = CAM_CURVES.land(clamp01((t - 1.25) / 0.30));
    grip = 0;
    bodyLeanExtra = p * 0.035;
    kneeBendExtra = p * 0.08;
    expr = "neutral";
  } else if (t < 2.35) {
    // PHASE 2: ESTABLISHMENT (firm finger wrap around handle, zero overshoot on locked contact!)
    attach = 1;
    const gP = CAM_CURVES.land(clamp01((t - 1.55) / 0.32));
    grip = gP;
    // Tiny anticipation dip in torso/knees before lifting weighted ceramic mug
    const windP = Math.sin(clamp01((t - 1.98) / 0.34) * Math.PI);
    bodyLeanExtra = 0.035 + windP * 0.015;
    kneeBendExtra = 0.08 + windP * 0.14;
    expr = t > 1.9 ? "warm_smirk" : "neutral";
  } else if (t < 5.65) {
    // PHASE 3: HOLD & SIP (curved arc lift -> sip tilt -> cozy exhale -> settle to chest hold)
    attach = 1;
    grip = 1;

    if (t < 3.15) {
      // Lift from table (2.35..3.15) in a smooth outward-curving arc to chest hold -> sip approach
      const p = CAM_CURVES.heavy(clamp01((t - 2.35) / 0.78));
      mugX = REST_X + (SIP_X - REST_X) * p + arcDip(p, 24);
      mugY = REST_Y + (SIP_Y - REST_Y) * p - arcDip(p, 18);
      tilt = -0.06 * p;
      bodyLeanExtra = 0.035 * (1 - p * 0.8);
      headTiltExtra = 0.03 * p; // slight eager lean toward warm cup
      expr = "warm_smirk";
    } else if (t < 4.55) {
      // Sipping at mouth! Mug tilts smoothly -0.32 rad, wrist & fingers stay 100% locked to handle!
      const sipIn = CAM_CURVES.land(clamp01((t - 3.15) / 0.38));
      const sipOut = CAM_CURVES.heavy(clamp01((t - 4.15) / 0.40));
      const sipAmt = sipIn * (1 - sipOut);
      mugX = SIP_X - sipAmt * 14;
      mugY = SIP_Y - sipAmt * 12;
      tilt = -0.06 - sipAmt * 0.28;
      // Head tilts gently back to meet the warm coffee rim + peaceful closed eyelids!
      headTiltExtra = 0.03 - sipAmt * 0.09;
      bodyLeanExtra = -sipAmt * 0.02;
      expr = "warm_smirk";
      forceBlink = sipAmt > 0.22;
    } else {
      // Lower smoothly from mouth to cozy chest hold (4.55..5.65)
      const p = CAM_CURVES.heavy(clamp01((t - 4.55) / 0.65));
      mugX = SIP_X + (HOLD_X - SIP_X) * p + arcDip(p, 16);
      mugY = SIP_Y + (HOLD_Y - SIP_Y) * p;
      tilt = -0.06 * (1 - p);
      expr = "happy_relief";
    }
  } else {
    // PHASE 4: RELEASE (arc set-down onto wooden table -> exact contact -> finger release -> hand retreat)
    if (t < 6.55) {
      // Set mug cleanly back onto table surface (`REST_Y = 568`, zero table penetration!)
      attach = 1;
      grip = 1;
      const p = CAM_CURVES.heavy(clamp01((t - 5.65) / 0.82));
      mugX = HOLD_X + (REST_X - HOLD_X) * p + arcDip(p, 14);
      mugY = HOLD_Y + (REST_Y - HOLD_Y) * p - arcDip(p, 12);
      tilt = 0;
      bodyLeanExtra = p * 0.032;
      kneeBendExtra = p * 0.08;
      expr = "warm_smirk";
    } else {
      // Open fingers (`6.55..6.85`), then pull hand smoothly away along arc (`6.80..7.75`)
      mugX = REST_X;
      mugY = REST_Y;
      tilt = 0;
      grip = 1 - CAM_CURVES.land(clamp01((t - 6.55) / 0.28));
      const relP = CAM_CURVES.heavy(clamp01((t - 6.80) / 0.85));
      attach = 1 - CAM_CURVES.land(clamp01((t - 6.75) / 0.30));
      const hx = 384 + (194 - 384) * relP;
      const hy = 573 + (622 - 573) * relP - arcDip(relP, 42);
      handPos = [hx, hy];
      bodyLeanExtra = 0.032 * (1 - relP);
      kneeBendExtra = 0.08 * (1 - relP);
      expr = "warm_smirk";
    }
  }

  return {
    mugState: {
      x: mugX,
      y: mugY,
      tilt,
      grip,
      attach,
      handPos,
      steamPhase: t,
      color: "#f0e7d8",
      tableY: TABLE_Y,
    },
    expr,
    forceBlink,
    headTiltExtra,
    bodyLeanExtra,
    kneeBendExtra,
  };
}

function createWarmDust(count = 110): THREE.BufferGeometry {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin((i + 7) * 12.9898) * 43758.5453;
    const s2 = Math.sin((i + 7) * 78.233) * 43758.5453;
    const s3 = Math.sin((i + 7) * 37.719) * 43758.5453;
    pos[i * 3] = (s1 - Math.floor(s1) - 0.5) * 3.8;
    pos[i * 3 + 1] = 0.4 + (s2 - Math.floor(s2)) * 2.2;
    pos[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 2.8;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return g;
}

const CafeScene: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();
  const t = frame / fps;

  setKlausMood("cozy_cafe");

  const card = useMemo(() => createLiveCharCard(HERO_CFG, 0.08, false), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const dustGeo = useMemo(() => createWarmDust(110), []);

  const wallMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#7a5e4d", roughness: 0.94, metalness: 0.0 })
      ),
    []
  );
  const floorMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#5e463a", roughness: 0.9, metalness: 0.0 })
      ),
    []
  );
  const woodMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#8c5736", roughness: 0.78, metalness: 0.04 })
      ),
    []
  );
  const legMat = useMemo(
    () =>
      applyKlausWorldShader(
        new THREE.MeshStandardMaterial({ color: "#2d2a30", roughness: 0.6, metalness: 0.25 })
      ),
    []
  );

  useEffect(() => {
    return () => {
      card.dispose();
      shadowTex.dispose();
      dustGeo.dispose();
      wallMat.dispose();
      floorMat.dispose();
      woodMat.dispose();
      legMat.dispose();
    };
  }, [card, shadowTex, dustGeo, wallMat, floorMat, woodMat, legMat]);

  const mugAnim = evalMugTimeline(t);

  // Eyes lead the hand: glance down to the mug on table -> track it up -> close on sip -> glance to table on release!
  const gaze = eyeSaccade(t, [
    { t: 0.0, x: 0.15, y: 0.0 },
    { t: 0.22, x: 0.62, y: 0.55 }, // eyes spot mug on table BEFORE hand starts moving!
    { t: 2.35, x: 0.45, y: 0.25 },
    { t: 3.05, x: 0.35, y: 0.15 },
    { t: 4.70, x: 0.05, y: 0.0 },  // satisfied glance forward
    { t: 5.50, x: 0.58, y: 0.52 }, // eyes lead set-down to table!
    { t: 6.90, x: 0.0, y: 0.0 },   // warm look toward camera at end
  ]);

  card.update(
    composeCharMotion(
      {
        view: "three_quarter",
        facing: 1,
        expr: mugAnim.expr,
        armPose: "hold_mug",
        mugState: mugAnim.mugState,
        headTilt: mugAnim.headTiltExtra,
        bodyLean: mugAnim.bodyLeanExtra,
        kneeBend: mugAnim.kneeBendExtra,
      },
      idlePersonality(t, "calm", 5),
      gaze,
      // Cozy exhale right after sip (4.45..6.10 s) + subtle satisfied nod at end!
      beatSigh(t - 4.45, 1.55, 0.72),
      beatNod(t - 7.05, 1, 0.72, 0.85),
      mugAnim.forceBlink ? { blink: true } : {}
    )
  );

  // Gentle spherical camera push-in during sip & cozy pull-back on release (with alive handheld breath!)
  const camPose = evalOrbitCamera(
    t,
    [
      { t: 0.0, target: [0.08, 0.96, 0], distance: 2.85, azimuth: -0.06, elevation: 0.05, fov: 36 },
      { t: 2.4, target: [0.10, 1.04, 0], distance: 2.48, azimuth: 0.04, elevation: 0.04, fov: 35, curve: "heavy" },
      { t: 4.2, target: [0.06, 1.18, 0], distance: 2.15, azimuth: 0.10, elevation: 0.03, fov: 34, curve: "heavy" },
      { t: 6.8, target: [0.08, 0.98, 0], distance: 2.75, azimuth: -0.02, elevation: 0.05, fov: 36, curve: "land" },
    ],
    { handheldAmp: 0.008 }
  );
  applyCamPose(camera, camPose);

  return (
    <>
      <color attach="background" args={["#3c2b26"]} />
      <fogExp2 attach="fog" args={["#3c2b26", 0.055]} />

      <hemisphereLight args={["#ffe8cc", "#4c3228", 0.92]} />
      <directionalLight
        position={[3.2, 4.8, 3.4]}
        intensity={2.45}
        color="#ffdfb4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />
      {/* Warm cafe window glow + soft cool shadow rim */}
      <pointLight position={[1.8, 1.6, 1.4]} intensity={4.0} decay={2} color="#ffb974" />
      <pointLight position={[-2.2, 2.0, -1.6]} intensity={2.6} decay={2} color="#7ea8e8" />

      {/* Floor & cozy cafe wall + warm sunlit window frame */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[18, 18]} />
      </mesh>
      <mesh position={[0, 2.8, -1.8]} receiveShadow material={wallMat}>
        <planeGeometry args={[14, 7]} />
      </mesh>
      {/* Warm glowing cafe window behind right side */}
      <mesh position={[0.95, 1.65, -1.75]}>
        <planeGeometry args={[1.35, 1.65]} />
        <meshStandardMaterial
          color="#ffe6bd"
          emissive="#ffcf8a"
          emissiveIntensity={1.15}
          roughness={0.9}
        />
      </mesh>

      {/* 3D Wooden Cafe Side-Table aligned EXACTLY to mug rest height `worldY = 0.630` (canvasY = 610)! */}
      <group position={[0.45, 0, -0.05]}>
        {/* Tabletop: height 0.055 -> centered at Y = 0.630 - 0.0275 = 0.6025 -> top face DEAD ON 0.630! */}
        <mesh position={[0, 0.6025, 0]} castShadow receiveShadow material={woodMat}>
          <boxGeometry args={[0.62, 0.055, 0.56]} />
        </mesh>
        {/* Table pedestal leg + foot base */}
        <mesh position={[0, 0.29, 0]} castShadow receiveShadow material={legMat}>
          <cylinderGeometry args={[0.036, 0.042, 0.58, 16]} />
        </mesh>
        <mesh position={[0, 0.015, 0]} castShadow receiveShadow material={legMat}>
          <cylinderGeometry args={[0.20, 0.22, 0.03, 20]} />
        </mesh>
      </group>

      {/* Warm floating cafe dust motes */}
      <points geometry={dustGeo} position={[0, Math.sin(t * 0.7) * 0.08, 0]} rotation={[0, t * 0.12, 0]}>
        <pointsMaterial
          size={0.032}
          color="#ffe3b8"
          transparent
          opacity={0.62}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Lukas card: height=1.80, centerY=0.828 -> soles (canvasY=960) dead flush on floor Y=0.000! */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.828, 0]} material={card.mat}>
          <planeGeometry args={[1.08, 1.80]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <planeGeometry args={[0.84, 0.50]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
      </group>

      <PostStack bloomIntensity={0.28} cInf={0.0} grainSeed={frame} />
    </>
  );
};

export const MugContactDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const meta = getPhaseMeta(t);

  return (
    <AbsoluteFill style={{ backgroundColor: "#3c2b26", fontFamily: "system-ui, -apple-system, sans-serif" }}>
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
        camera={{ position: [0, 1.04, 2.85], fov: 36, near: 0.08, far: 45 }}
      >
        <CafeScene frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Top Contact-Contract Phase HUD */}
      <div
        style={{
          position: "absolute",
          top: 66,
          left: 44,
          right: 44,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "rgba(18, 14, 22, 0.84)",
            border: `2px solid ${meta.accent}88`,
            borderRadius: 20,
            padding: "16px 24px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: "#ffffff", letterSpacing: 0.3 }}>
            {meta.phase}
          </div>
          <div style={{ fontSize: 21, fontWeight: 500, color: "#e5d7c6", marginTop: 6 }}>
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
