import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import {
  autoViewFromCamera,
  createLiveCharCard,
  type LiveCharCard,
} from "../../engine/liveChar";
import type { ArmPose, DrawCharOpts, ModernExpr } from "../../engine/modernChar";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import {
  applyCamPose,
  CAM_CURVES,
  handheld,
  type CamPose,
} from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatHeadShake,
  beatHeadTurnArc,
  beatLeanIn,
  beatNod,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
  walkAlong,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep23-wagen-13/voice/words.json";
import { BRANDT_CFG, CLARA_CFG, FELIX_CFG, JONAS_CFG, WEBER_CFG } from "./cast";
import {
  activeShot23,
  B23,
  createEp23Screens,
  isSubTop23,
  paintClockDisplay,
  paintDoorSign,
  paintTabletScreen,
  shotProgress23,
  type ClockState,
  type ShotKey23,
} from "./screens";
import { IceTrainSet, useTrainMaterials } from "./TrainWorld";

export const EP23_FRAMES = B23.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/** Deterministic floating dust motes inside Wagen 13 */
const DUST_MOTES = Array.from({ length: 30 }, (_, i) => ({
  x: (((i * 67) % 100) / 100 - 0.5) * 2.6,
  y: 0.35 + (((i * 43) % 100) / 100) * 2.1,
  z: -5.0 + (((i * 31) % 100) / 100) * 7.2,
  sp: 0.25 + (i % 5) * 0.08,
}));

function getShotClock(shot: ShotKey23, p: number): ClockState {
  if (shot === "s16") {
    return {
      timeText: p > 0.34 ? "02:15" : "02:14",
      statusText: "GESPERRT",
      statusColor: "red",
    };
  }
  if (shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23" || shot === "s24" || shot === "s25") {
    return { timeText: "02:16", statusText: "GESPERRT", statusColor: "red" };
  }
  if (shot === "s26" || shot === "s27") {
    return { timeText: "02:17", statusText: "WARNUNG", statusColor: "amber" };
  }
  if (shot === "s28" || shot === "s29" || shot === "s30") {
    return { timeText: "02:18", statusText: "GESPERRT", statusColor: "red" };
  }
  if (shot === "s31" || shot === "s32") {
    return { timeText: "02:18", statusText: "FREI", statusColor: "green" };
  }
  if (shot === "s33" || shot === "s34" || shot === "s35" || shot === "s36") {
    return {
      timeText: "02:19",
      statusText: "NOTFALL",
      statusColor: "amber",
    };
  }
  if (shot === "s37" || shot === "s38" || shot === "s39" || shot === "s40") {
    const secs = shot === "s37" ? Math.max(8, 10 - Math.floor(p * 2.5)) : shot === "s38" ? 7 : 6;
    return {
      timeText: "02:19",
      statusText: "NOTFALL",
      statusColor: "red",
      countdownText: `00:${String(secs).padStart(2, "0")}`,
    };
  }
  return { timeText: "02:14", statusText: "GESPERRT", statusColor: "red" };
}

function getCameraPose(shot: ShotKey23, p: number, t: number): CamPose {
  const e = CAM_CURVES.reveal(p);
  const hh = handheld(t, 0.012, 1.3);

  switch (shot) {
    // === ACT 1 ===
    case "s01": // Pure unobstructed low-angle shot rushing into slamming Glastür + 02:14 + GESPERRT!
      return {
        pos: [lerp(-0.28, -0.14, e), 1.38, lerp(-2.72, -3.28, e)],
        look: [0.02, 1.62, -5.4],
        fov: 52,
        roll: hh[0] * 0.4,
      };
    case "s02": // Clean uncropped overhead LED Zuguhr: 02:14 (below top subtitle!)
      return {
        pos: [0.0, 2.24, lerp(-2.15, -2.35, e)],
        look: [0.0, 2.52, -5.28],
        fov: 48,
      };
    case "s03": // Oblique side view toward rushing tunnel window & blue seats
      return {
        pos: [0.78, 1.48, lerp(0.55, -0.85, e)],
        look: [-1.45, 1.35, -2.4],
        fov: 50,
      };
    case "s04": // Phone notification overlay over clean aisle (no clipped head!)
      return {
        pos: [-0.08, 1.48, lerp(-0.55, -0.85, e)],
        look: [0.02, 1.56, -5.4],
        fov: 48,
      };
    case "s05": // Rule 1 card over eerie aisle
      return {
        pos: [-0.36, 1.42, -0.65],
        look: [0.10, 1.30, -4.8],
        fov: 48,
      };
    case "s06": // OTS Jonas -> Clara across aisle (Platz 41)
      return {
        pos: [-0.62, 1.42, lerp(-1.25, -1.45, e)],
        look: [0.46, 1.32, -2.42],
        fov: 42,
      };
    case "s07": // Dedicated Macro Clara's tablet — FULL UNCROPPED 9:16 FIT!
      return {
        pos: [0.0, 1.46, lerp(26.85, 26.55, e)],
        look: [0.0, 1.46, 24.0],
        fov: 48,
      };
    case "s08": // Tight 3/4 CU on Felix yelling behind Jonas (red backpack!)
      return {
        pos: [0.34, 1.38, lerp(0.95, 0.72, e)],
        look: [-0.34, 1.36, -0.35],
        fov: 38,
      };
    case "s09": // Ceiling strip light flickers crimson! Wide aisle shudder
      return {
        pos: [-0.28 + Math.sin(t * 36) * 0.03, 1.32, -0.45],
        look: [0.04, 1.44, -5.4],
        fov: 52,
        roll: Math.sin(t * 28) * 0.02,
      };
    case "s10": // Frosted glass door CU: crimson echo soundwave outside!
      return {
        pos: [0.22, 1.40, lerp(-3.25, -3.65, e)],
        look: [0.0, 1.38, -5.4],
        fov: 42,
      };

    // === ACT 2 ===
    case "s11": // Rule 2 HUD card over pulsing corridor
      return {
        pos: [0.36, 1.38, -1.55],
        look: [-0.04, 1.32, -5.4],
        fov: 48,
      };
    case "s12": // Strobe blast on Übergang! Brandt slams glass
      return {
        pos: [-0.24 + Math.sin(t * 48) * 0.02, 1.36, -3.10],
        look: [0.02, 1.38, -5.8],
        fov: 44,
      };
    case "s13": // Tight glass shot on Herr Brandt cleanly centered inside RIGHT glass pane!
      return {
        pos: [0.22, 1.42, lerp(-3.45, -3.72, e)],
        look: [0.26, 1.42, -6.05],
        fov: 42,
      };
    case "s14": // Dedicated Macro Brandt's phone pressed to glass: 02:14 (full uncropped!)
      return {
        pos: [0.0, 1.46, lerp(26.85, 26.55, e)],
        look: [0.0, 1.46, 24.0],
        fov: 48,
      };
    case "s15": // Tight push-in on Jonas staring coldly down (refusing eye contact)
      return {
        pos: [0.30, 1.44, lerp(-1.12, -1.36, e)],
        look: [-0.30, 1.36, -2.35],
        fov: 36,
      };
    case "s16": // Tilt-up macro overhead LED Zuguhr: 02:14 -> 02:15 (full uncropped!)
      return {
        pos: [0.0, lerp(1.98, 2.24, e), -2.25],
        look: [0.0, lerp(2.24, 2.52, e), -5.28],
        fov: 48,
      };

    // === ACT 3 ===
    case "s17": // Rule 3 HUD over diagonal car
      return {
        pos: [-0.46, 1.56, 1.35],
        look: [0.04, 1.24, -2.6],
        fov: 50,
      };
    case "s18": // Wide diagonal aisle showing all 3 passengers (`1, 2, 3`)
      return {
        pos: [0.58, 1.62, lerp(1.75, 1.45, e)],
        look: [-0.08, 1.18, -2.15],
        fov: 52,
      };
    case "s19": // Pitch-black smash cut blackout!
      return { pos: [0, 1.4, -1.0], look: [0, 1.4, -5.0], fov: 46 };
    case "s20": // Light snaps back! LED Zuguhr 02:16 (full uncropped!)
      return {
        pos: [0.0, 2.24, lerp(-2.15, -2.35, e)],
        look: [0.0, 2.52, -5.28],
        fov: 48,
      };
    case "s21": // High-corner aisle view: only 2/3 left!
      return {
        pos: [0.78, 2.02, 1.65],
        look: [-0.08, 1.12, -2.15],
        fov: 52,
      };
    case "s22": // Push-in on Felix's empty seat — ONLY slumped red backpack left!
      return {
        pos: [0.25, 1.18, lerp(0.55, 0.22, e)],
        look: [-0.95, 0.72, -0.66],
        fov: 38,
      };
    case "s23": // Razor-tight CU Clara pressing lips in dread
      return {
        pos: [-0.14, 1.42, lerp(-1.38, -1.58, e)],
        look: [0.44, 1.42, -2.35],
        fov: 35,
      };

    // === ACT 4 ===
    case "s24": // Rule 4 HUD over steel bulkhead & bolt
      return {
        pos: [-0.30, 1.38, -2.45],
        look: [0.65, 1.24, -5.32],
        fov: 46,
      };
    case "s25": // Tight 3/4 view red bolt + card reader
      return {
        pos: [0.28, 1.34, lerp(-3.72, -4.02, e)],
        look: [0.88, 1.24, -5.30],
        fov: 38,
      };
    case "s26": // Macro rattling door handle!
      return {
        pos: [0.18 + Math.sin(t * 50) * 0.015, 1.10, -4.05],
        look: [0.42, 1.02, -5.35],
        fov: 34,
      };
    case "s27": // Status LED flips amber WARNING
      return {
        pos: [-0.12, 1.88, lerp(-3.55, -3.78, e)],
        look: [0.06, 1.94, -5.28],
        fov: 40,
      };
    case "s28": // Clean unobstructed view showing Clara lunging right onto the red bolt!
      return {
        pos: [-0.22, 1.44, -2.55],
        look: [0.68, 1.24, -4.95],
        fov: 50,
      };
    case "s29": // Tight bolt macro: KLICK! Solid red lock restored
      return {
        pos: [0.48, 1.26, lerp(-4.22, -4.42, e)],
        look: [0.78, 1.24, -5.26],
        fov: 34,
      };

    // === ACT 5 ===
    case "s30": // Rule 5 HUD card
      return {
        pos: [-0.36, 1.42, -1.9],
        look: [0.06, 1.34, -5.4],
        fov: 48,
      };
    case "s31": // Green Dienstkarte taps card reader -> PIEP! Emerald!
      return {
        pos: [0.62, 1.32, lerp(-3.82, -4.08, e)],
        look: [1.08, 1.24, -5.28],
        fov: 36,
      };
    case "s32": // Glastür glides open into warm amber light!
      return {
        pos: [-0.16, 1.38, lerp(-2.75, -3.15, e)],
        look: [0.0, 1.36, -6.1],
        fov: 46,
      };
    case "s33": // Hero reveal Zugbegleiterin Weber in warm amber doorway
      return {
        pos: [0.24, 1.44, lerp(-3.72, -3.98, e)],
        look: [0.02, 1.40, -6.12],
        fov: 40,
      };
    case "s34": // Sparks bursting past open doorframe!
      return {
        pos: [-0.46, 1.26, -3.25],
        look: [0.05, 1.18, -6.05],
        fov: 46,
      };
    case "s35": // Tight 3/4 Weber knocking doorframe Klopf. Klopf. Rumms.
      return {
        pos: [-0.26 + Math.sin(t * 42) * 0.015, 1.42, -4.05],
        look: [0.04, 1.40, -6.12],
        fov: 39,
      };
    case "s36": // Dedicated full-screen macro: Weber's tablet 02:14! (full uncropped!)
      return {
        pos: [0.0, 1.46, lerp(26.85, 26.55, e)],
        look: [0.0, 1.46, 24.0],
        fov: 48,
      };
    case "s37": // Snap cut overhead LED Zuguhr: 02:19 + 00:10 countdown! (full uncropped!)
      return {
        pos: [0.0, 2.24, lerp(-2.15, -2.35, e)],
        look: [0.0, 2.52, -5.28],
        fov: 48,
      };
    case "s38": // Tight dread CU Jonas glancing between Weber & Clara
      return {
        pos: [0.22, 1.42, lerp(-1.18, -1.42, e)],
        look: [-0.30, 1.42, -2.35],
        fov: 36,
      };
    case "s39": // Dramatic wide aisle framing Weber ahead vs Clara by bolt
      return {
        pos: [-0.48, 1.42, -1.75],
        look: [0.18, 1.32, -5.6],
        fov: 50,
      };
    case "s40": // Iconic final hold behind clean lower binary choice cards (Weber + 02:19 clean above!)
      return {
        pos: [0.08, 1.54, lerp(-2.15, -2.45, e)],
        look: [0.02, 1.46, -5.95],
        fov: 52,
      };
    default:
      return {
        pos: [-0.30, 1.38, -1.65],
        look: [0.02, 1.34, -5.4],
        fov: 48,
      };
  }
}

const SceneContent: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot23(t);
  const p = shotProgress23(t, shot);
  const mats = useTrainMaterials();
  const screens = useMemo(() => createEp23Screens(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    [shadowTex],
  );

  // Create 5 reusable live 2D Bézier character cards
  const cards = useMemo(() => {
    const jonas = createLiveCharCard(JONAS_CFG);
    const clara = createLiveCharCard(CLARA_CFG);
    const felix = createLiveCharCard(FELIX_CFG);
    const brandt = createLiveCharCard(BRANDT_CFG);
    const weber = createLiveCharCard(WEBER_CFG);
    return { jonas, clara, felix, brandt, weber };
  }, []);

  useEffect(() => {
    return () => {
      mats.dispose();
      screens.dispose();
      shadowTex.dispose();
      shadowMat.dispose();
      Object.values(cards).forEach((c) => c.dispose());
    };
  }, [mats, screens, shadowTex, shadowMat, cards]);

  // Mood, lighting, door & prop state driven strictly by shot
  const isBlackout = shot === "s19";
  const isStrobe = shot === "s12" || shot === "s13";
  const strobeOn = isStrobe ? frame % 6 < 4 : true;
  const isCrimson = shot === "s09" || shot === "s10";
  const isWarmRelief = shot === "s31" || shot === "s32" || shot === "s33";

  let klausMood: KlausMood = "cold_shock";
  if (isWarmRelief) klausMood = "warm_bunker";
  else if (isCrimson || shot === "s36" || shot === "s37" || shot === "s38") klausMood = "pipe_dark";
  setKlausMood(klausMood);

  const doorOpen =
    shot === "s32"
      ? CAM_CURVES.reveal(p)
      : shot === "s33" || shot === "s34" || shot === "s35" || shot === "s36" || shot === "s37" || shot === "s38" || shot === "s39" || shot === "s40"
        ? 1.0
        : 0.0;

  const boltUp =
    shot === "s26" || shot === "s27"
      ? 0.25
      : shot === "s28"
        ? lerp(0.25, 1.0, p)
        : shot === "s31" || shot === "s32" || doorOpen > 0.05
          ? 0.0
          : 1.0;

  const handleRattle = shot === "s26" ? 1.0 : shot === "s27" ? 0.5 : 0.0;
  const stripColor = isBlackout
    ? "#05070c"
    : isCrimson
      ? "#ff2436"
      : isStrobe
        ? strobeOn
          ? "#e0f0ff"
          : "#0c1220"
        : isWarmRelief
          ? "#ffd79c"
          : shot === "s37" || shot === "s38" || shot === "s39" || shot === "s40"
            ? "#ff3b4a"
            : "#d4e6ff";
  const stripIntensity = isBlackout ? 0.0 : isStrobe ? (strobeOn ? 1.45 : 0.05) : 1.05;

  const lockLedColor =
    shot === "s26" || shot === "s27"
      ? "#ffbc2e"
      : shot === "s31" || shot === "s32"
        ? "#2ee87f"
        : "#ff2838";

  // Paint dynamic canvases synchronously
  const clockSt = getShotClock(shot, p);
  paintClockDisplay(screens, clockSt);
  paintDoorSign(
    screens,
    doorOpen > 0.25
      ? "OFFEN"
      : clockSt.statusColor === "green"
        ? "FREI"
        : clockSt.statusColor === "amber"
          ? "WARNUNG"
          : "GESPERRT",
    doorOpen > 0.25 ? "amber" : clockSt.statusColor,
  );
  if (shot === "s07") paintTabletScreen(screens, "cctv", "02:14", t);
  else if (shot === "s14") paintTabletScreen(screens, "brandt_phone", "02:14", t);
  else if (shot === "s36") paintTabletScreen(screens, "weber_tablet", "02:14", t);

  // Camera — applied SYNCHRONOUSLY during render so Remotion stills capture the exact pose!
  const cam = getCameraPose(shot, p, t);
  applyCamPose(camera, cam);

  // === Character Positioning & Acting ===
  const yawToCam = (x: number, z: number) => Math.atan2(cam.pos[0] - x, cam.pos[2] - z);
  const talkMouth = 0.28 + 0.56 * Math.abs(Math.sin(t * 14.5) * Math.cos(t * 6.3));

  const jonasPos: [number, number, number] = [-0.30, 0, -2.35];
  let claraPos: [number, number, number] = [0.44, 0, -2.35];
  let claraWalk = 0;
  let claraYaw = 0;
  if (shot === "s28") {
    const w = walkAlong([0.48, 0, -3.55], [0.74, 0, -4.82], p, 0);
    claraPos = w.pos;
    claraWalk = w.walkPhase;
    claraYaw = w.yaw;
  } else if (shot === "s29" || shot === "s39" || shot === "s40") {
    claraPos = [0.68, 0, -4.65];
  }
  const felixPos: [number, number, number] = [-0.34, 0, -0.35];
  const felixVisible = shot === "s01" || shot === "s03" || shot === "s08" || shot === "s18";
  const brandtVisible = shot === "s10" || shot === "s12" || shot === "s13" || shot === "s16";
  const weberVisible = shot === "s32" || shot === "s33" || shot === "s34" || shot === "s35" || shot === "s39" || shot === "s40";

  const drawChar = (
    card: LiveCharCard,
    pos: [number, number, number],
    facingYaw: number,
    expr: ModernExpr,
    armPose: ArmPose = "idle",
    opts: Partial<DrawCharOpts> = {},
    seed = 1,
    speaking = false,
    drawShadow = true,
    scale = 1.0,
  ) => {
    const auto = autoViewFromCamera(pos, facingYaw, cam.pos);
    const localT = t - (B23[shot] ?? 0);
    const baseIdle = idlePersonality(t, speaking ? "nervous" : "calm", 230 + seed * 19);
    const motion = composeCharMotion(
      baseIdle,
      speaking ? beatNod(localT - 0.15) : {},
      shot === "s09" || shot === "s20" ? beatStartle(localT - 0.06) : {},
      shot === "s15" || shot === "s23" ? beatDoubleBlink(localT - 0.25) : {},
      shot === "s38" && seed === 1
        ? eyeSaccade(localT, [
            { t: 0.0, x: -0.65, y: 0 },
            { t: 0.65, x: 0.72, y: 0 },
            { t: 1.35, x: -0.45, y: 0 },
          ])
        : {},
    );
    card.update({
      view: opts.view ?? auto.view,
      facing: opts.facing ?? auto.facing,
      cameraPitch: opts.cameraPitch ?? auto.cameraPitch,
      expr: speaking ? "talking" : expr,
      mouthOpen: speaking ? talkMouth : opts.mouthOpen ?? 0,
      armPose,
      walkPhase: opts.walkPhase ?? 0,
      ...motion,
      ...opts,
    });
    return (
      <group position={[pos[0], pos[1], pos[2]]} scale={[scale, scale, scale]}>
        {drawShadow && (
          <mesh
            position={[0, 0.012, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={shadowMat}
            layers={NOINK}
          >
            <planeGeometry args={[0.88, 0.44]} />
          </mesh>
        )}
        <mesh
          position={[0, 0.96, 0]}
          rotation={[0, yawToCam(pos[0], pos[2]), 0]}
          material={card.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.18, 1.96]} />
        </mesh>
      </group>
    );
  };

  // Subtle ambient fog matching Klaus mood (applied synchronously!)
  const fogHex = isBlackout ? "#020308" : isCrimson ? "#260910" : isWarmRelief ? "#2b2019" : "#0e1930";
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, isBlackout ? 0.25 : 0.032);

  return (
    <>
      {/* GPU-Safe 3-Point Lighting (ONLY 1 shadow-casting directionalLight!) */}
      <hemisphereLight args={[isCrimson ? "#ff6677" : "#89b6ff", isWarmRelief ? "#ffb87a" : "#30446b", isBlackout ? 0.06 : 1.15]} />
      <directionalLight
        position={[1.8, 4.2, 2.5]}
        intensity={isBlackout ? 0.02 : isStrobe ? (strobeOn ? 2.4 : 0.2) : isWarmRelief ? 2.3 : 2.0}
        color={isWarmRelief ? "#ffd9ab" : isCrimson ? "#ff8892" : "#e3efff"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      {/* Bright non-shadow fake-GI bounce lights (`decay = 2` tuned for crisp visibility!) */}
      <pointLight position={[0, 2.25, -4.5]} color={isCrimson ? "#ff384d" : isWarmRelief ? "#44f08e" : "#7cb8ff"} intensity={isBlackout ? 0 : 8.5} distance={14} decay={2} />
      <pointLight position={[0, 2.25, -1.6]} color={isCrimson ? "#ff5260" : "#b8d6ff"} intensity={isBlackout ? 0 : 7.0} distance={12} decay={2} />
      <pointLight position={[0, 2.15, -6.9]} color="#ffac59" intensity={isBlackout ? 0 : doorOpen > 0.1 ? 12.5 : 5.5} distance={10} decay={2} />
      {(shot === "s07" || shot === "s14" || shot === "s36") && (
        <pointLight position={[0, 2.2, 25.5]} color="#d8ecff" intensity={8.0} distance={10} decay={2} />
      )}

      {/* 3D World */}
      <IceTrainSet
        t={t}
        mats={mats}
        screens={screens}
        doorOpen={doorOpen}
        boltUp={boltUp}
        handleRattle={handleRattle}
        stripColor={stripColor}
        stripIntensity={stripIntensity}
        lockLedColor={lockLedColor}
        showSparks={shot === "s34" || shot === "s35" || shot === "s39" || shot === "s40"}
        showEchoWave={shot === "s10"}
        showBackpack={true}
        cardTap={shot === "s31" ? CAM_CURVES.reveal(clamp01(p * 1.4)) : 0}
        showCard={shot === "s31"}
      />

      {/* Dedicated Macro Screen Stage at z = 24 (completely clean, zero hands/fingers!) */}
      {(shot === "s07" || shot === "s14" || shot === "s36") && (
        <group position={[0, 1.42, 24.0]}>
          {/* Dark subtle cabin backdrop */}
          <mesh position={[0, 0, -0.18]}>
            <planeGeometry args={[5.0, 7.0]} />
            <meshBasicMaterial color={shot === "s36" ? "#0b1a14" : "#0b101a"} />
          </mesh>
          {/* Tablet / Phone thick bezel frame */}
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[1.08, 0.74, 0.06]} />
            <meshStandardMaterial color="#1a2230" roughness={0.38} metalness={0.55} />
          </mesh>
          {/* Glowing Canvas Screen (matte basic = ZERO white glare hotspot!) */}
          <mesh position={[0, 0, 0.015]}>
            <planeGeometry args={[0.98, 0.65]} />
            <meshBasicMaterial map={screens.tabletTex} />
          </mesh>
        </group>
      )}

      {/* Characters (NO castShadow, soft contact shadows beneath feet!) */}
      {!isBlackout && (
        <>
          {drawChar(
            cards.jonas,
            jonasPos,
            0,
            shot === "s15" || shot === "s38" ? "nervous" : "shock",
            "idle",
            { sweat: shot === "s15" || shot === "s38" },
            1,
          )}
          {drawChar(
            cards.clara,
            claraPos,
            claraYaw,
            shot === "s23" ? "shock" : "suspicious",
            shot === "s28" ? "reach_button" : "idle",
            {
              walkPhase: claraWalk,
              view: shot === "s28" ? "profile" : undefined,
              sweat: shot === "s23",
            },
            2,
          )}
          {felixVisible &&
            drawChar(
              cards.felix,
              felixPos,
              0,
              "angry_panic",
              shot === "s08" ? "plead" : "idle",
              { sweat: shot === "s08" },
              3,
              shot === "s08",
            )}
          {brandtVisible &&
            drawChar(
              cards.brandt,
              [0.27, 0, -6.05],
              0,
              "angry_panic",
              "shove_both",
              {},
              4,
              shot === "s13",
              false,
            )}
          {weberVisible &&
            drawChar(
              cards.weber,
              [0.02, 0, -6.12],
              0,
              shot === "s33" ? "talking" : "suspicious",
              shot === "s33" ? "wave" : shot === "s35" ? "point" : "idle",
              {},
              5,
              shot === "s33",
            )}
        </>
      )}

      {/* Deterministic floating dust motes */}
      {!isBlackout &&
        DUST_MOTES.map((m, i) => (
          <mesh
            key={i}
            position={[
              m.x + Math.sin(t * m.sp + i) * 0.14,
              m.y + Math.cos(t * m.sp * 0.7 + i) * 0.09,
              m.z,
            ]}
          >
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color={isWarmRelief ? "#ffd7a6" : "#a8d2ff"} transparent opacity={0.45} />
          </mesh>
        ))}

      <PostStack grainSeed={frame} />
    </>
  );
};

// Rule Card Overlay Data
const RULE_CARDS: Partial<Record<ShotKey23, { num: string; title: string; sub: string; color: string }>> = {
  s05: { num: "REGEL 1", title: "KEIN WORT LAUT", sub: "Sie hören deine Stimme.", color: "#ff3346" },
  s11: { num: "REGEL 2", title: "NUR AUF DIE UHR", sub: "Schau draußen nie ins Gesicht.", color: "#ff9e24" },
  s17: { num: "REGEL 3", title: "MENSCHEN ZÄHLEN", sub: "Fehlt einer — halt den Riegel fest!", color: "#32c4ff" },
  s24: { num: "REGEL 4", title: "RIEGEL HÜTEN", sub: "Ohne echte Dienstkarte bleibt er zu.", color: "#ff3346" },
  s30: { num: "REGEL 5", title: "UHR PRÜFEN", sub: "Zählt jemand bis null — erst schauen!", color: "#38e882" },
};

export const Ep23Wagen13: React.FC<EpisodeRenderProps> = ({ safeZone = "off", subtitles = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot23(t);
  const subTop = isSubTop23(t);
  const rule = RULE_CARDS[shot];

  return (
    <AbsoluteFill style={{ backgroundColor: "#04060c" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows="percentage"
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      >
        <SceneContent t={t} frame={frame} />
      </ThreeCanvas>

      {/* Phone Notification Overlay (s04) */}
      {shot === "s04" && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", pointerEvents: "none" }}>
          <div
            style={{
              width: 820,
              background: "rgba(10, 15, 28, 0.94)",
              border: "5px solid #48aaff",
              borderRadius: 36,
              padding: "38px 46px",
              boxShadow: "0 20px 70px rgba(0, 120, 255, 0.35)",
              color: "#fff",
              fontFamily: "system-ui, -apple-system, sans-serif",
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 800, color: "#67c1ff", letterSpacing: 2, marginBottom: 14 }}>
              ● NACHTZUG-CHAT · PLATZ 41
            </div>
            <div style={{ fontSize: 48, fontWeight: 900, lineHeight: 1.18 }}>
              „Sprich kein Wort. Sie hören alles.“
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* Dramatic Rule Card Overlay (s05, s11, s17, s24, s30) */}
      {rule && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", pointerEvents: "none", paddingTop: 280 }}>
          <div
            style={{
              width: 860,
              background: "rgba(8, 11, 18, 0.93)",
              border: `6px solid ${rule.color}`,
              borderRadius: 30,
              padding: "34px 42px",
              textAlign: "center",
              boxShadow: `0 0 55px ${rule.color}55`,
              fontFamily: "system-ui, -apple-system, sans-serif",
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 900, color: rule.color, letterSpacing: 4 }}>{rule.num}</div>
            <div style={{ fontSize: 64, fontWeight: 900, color: "#ffffff", marginTop: 8, lineHeight: 1.05 }}>{rule.title}</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: "#c9d7ed", marginTop: 14 }}>{rule.sub}</div>
          </div>
        </AbsoluteFill>
      )}

      {/* Passenger Counter Badges (s18: 3/3, s21: 2/3) */}
      {(shot === "s18" || shot === "s21") && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: 90,
            right: 90,
            display: "flex",
            justifyContent: "space-between",
            fontFamily: "ui-monospace, Menlo, monospace",
            pointerEvents: "none",
          }}
        >
          <div style={{ background: "rgba(10,16,28,0.88)", border: `4px solid ${shot === "s18" ? "#32e882" : "#ff3346"}`, borderRadius: 18, padding: "14px 28px", fontSize: 40, fontWeight: 900, color: "#fff" }}>
            {shot === "s18" ? "PERSONEN: 3 / 3" : "⚠ PERSONEN: 2 / 3"}
          </div>
        </div>
      )}

      {/* Binary Choice Cards at Ending (s40 — clean middle-lower band: clear of BOTH 02:19 AND bottom subs!) */}
      {shot === "s40" && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            bottom: 470,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "rgba(18, 36, 26, 0.94)",
              border: "5px solid #38e882",
              borderRadius: 24,
              padding: "20px 32px",
              color: "#fff",
              fontFamily: "system-ui, -apple-system, sans-serif",
              boxShadow: "0 14px 40px rgba(0,0,0,0.65)",
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 900, color: "#52ff9b" }}>A · MIT WEBER RAUS</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#d7f5e4", marginTop: 4 }}>Bevor Wagen 13 abkoppelt!</div>
          </div>
          <div
            style={{
              background: "rgba(38, 14, 20, 0.94)",
              border: "5px solid #ff3346",
              borderRadius: 24,
              padding: "20px 32px",
              color: "#fff",
              fontFamily: "system-ui, -apple-system, sans-serif",
              boxShadow: "0 14px 40px rgba(0,0,0,0.65)",
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 900, color: "#ff5c6c" }}>B · BEI CLARA BLEIBEN</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#ffd8dc", marginTop: 4 }}>Webers Tablet steht bei 02:14!</div>
          </div>
        </div>
      )}

      {/* Audio mix is muxed externally via scripts/render.mjs --audio episodes/ep23-wagen-13/audio/mix.wav */}

      {/* German Subtitles */}
      {subtitles && (
        <Subtitles
          words={WORDS}
          position={subTop ? "top" : "bottom"}
        />
      )}

      {safeZone !== "off" && <SafeZones mode={safeZone} />}
    </AbsoluteFill>
  );
};
