import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import {
  createBunkerFloorPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
} from "../ep01-bunker/pbrLocal";
import { createLiveCharCard } from "../../engine/liveChar";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep04-zweihundert-jahre/voice/words.json";
import { HERO_CRYO_CFG } from "./cast";
import {
  createEp04Act1Textures,
  paintSystemWarningScreen,
  paintTimerScreen,
} from "./screens";

export const EP04ZWEIHUNDERTJAHRE_FRAMES = 3042; // 101.40s @ 30fps (reference master length)

const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / Math.max(b - a, 1e-6));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// Exact frame-accurate (@30fps) Act 1 shot boundaries from rhythm_and_sound.md
const S = {
  s01_wake: 0 / 30,          // 0.000s (@0)   - Cryo pod wake-up CU
  s02_empty_pods: 96 / 30,   // 3.200s (@96)  - High-angle cryo hall + Hero back lower-left
  s03_pod_sign: 157 / 30,    // 5.233s (@157) - KAPSEL 118 / NICHT WECKEN macro
  s04_alarm_shock: 226 / 30, // 7.533s (@226) - Profile -> snap to front shock (red alarm)
  s05a_timer_door: 274 / 30, // 9.133s (@274) - Doorway red LED timer 08:00 -> 07:59
  s05b_corridor: 366 / 30,   // 12.200s (@366)- Red bunker corridor sprint under 07:57 sign
  s06_sys_cyan: 415 / 30,    // 13.833s (@415)- Angled cyan BUNKERSYSTEM warning screen
  s07_sys_red: 452 / 30,     // 15.067s (@452)- Angled red OBERFLÄCHE TÖDLICH alert screen
  s08_hero_warn: 470 / 30,   // 15.667s (@470)- Tight CU Hero looking up worried
  act1_end: 515 / 30,        // 17.167s (@515)
};

type Act1World =
  | "cryo_pod_cu"
  | "cryo_hall"
  | "pod_door_sign"
  | "alarm_cu"
  | "timer_door"
  | "red_corridor"
  | "wall_screen";

function worldAt(t: number): Act1World {
  if (t < S.s02_empty_pods) return "cryo_pod_cu";
  if (t < S.s03_pod_sign) return "cryo_hall";
  if (t < S.s04_alarm_shock) return "pod_door_sign";
  if (t < S.s05a_timer_door) return "alarm_cu";
  if (t < S.s05b_corridor) return "timer_door";
  if (t < S.s06_sys_cyan) return "red_corridor";
  if (t < S.s08_hero_warn) return "wall_screen";
  return "alarm_cu";
}

const POD_ROWS = [-1.5, -3.5, -5.5, -7.5, -9.5, -11.5, -13.5, -15.5];
const CORRIDOR_RIBS = [-0.5, -2.5, -4.5, -6.5, -8.5, -10.5, -12.5];

const Ep04World: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera, gl } = useThree();
  const t = frame / fps;
  const world = worldAt(t);

  const pbr = useMemo(() => {
    const floor = createBunkerFloorPBR(4, 12);
    const shadowTex = createContactShadowTexture();
    const glowCyan = createGlowSpriteTexture(
      "rgba(130, 228, 255, 0.92)",
      "rgba(42, 152, 225, 0.36)",
      "rgba(12, 65, 130, 0.04)"
    );
    const glowRed = createGlowSpriteTexture(
      "rgba(255, 88, 68, 0.95)",
      "rgba(225, 30, 24, 0.42)",
      "rgba(140, 12, 12, 0.04)"
    );
    return { floor, shadowTex, glowCyan, glowRed };
  }, []);

  const tex = useMemo(() => createEp04Act1Textures(), []);
  useEffect(() => () => tex.dispose(), [tex]);

  // Persistent live hero character card (tuned emissive so skin/overall stay crisp in dark bunker lighting)
  const hero = useMemo(() => createLiveCharCard(HERO_CRYO_CFG, 0.44), []);
  useEffect(() => () => hero.dispose(), [hero]);

  // Update dynamic LED timer & warning screens synchronously each frame
  if (world === "timer_door") {
    const ticked = t >= S.s05a_timer_door + 1.25;
    paintTimerScreen(tex.timerScreen, ticked ? "07:59" : "08:00", t);
  } else if (world === "red_corridor") {
    paintTimerScreen(tex.timerScreen, "07:57", t);
  } else if (world === "wall_screen") {
    if (t < S.s07_sys_red) {
      paintSystemWarningScreen(tex.sysCyanScreen, "cyan_shutdown", t);
    } else {
      paintSystemWarningScreen(tex.sysRedScreen, "red_deadly", t);
    }
  }

  // Materials tuned to reference hex telemetry from rhythm_and_sound.md
  const mats = useMemo(() => {
    return {
      podSteel: new THREE.MeshStandardMaterial({
        map: tex.podMetal,
        color: "#3b6790",
        roughness: 0.46,
        metalness: 0.45,
      }),
      podSteelDark: new THREE.MeshStandardMaterial({
        map: tex.podMetal,
        color: "#1e3758",
        roughness: 0.54,
        metalness: 0.44,
      }),
      podHeaderBlue: new THREE.MeshStandardMaterial({
        color: "#123058",
        roughness: 0.62,
        metalness: 0.32,
      }),
      corridorFloor: new THREE.MeshStandardMaterial({
        map: pbr.floor.map,
        color: "#22385c",
        roughness: 0.72,
        metalness: 0.22,
      }),
      corridorFloorRed: new THREE.MeshStandardMaterial({
        map: pbr.floor.map,
        color: "#22182c",
        roughness: 0.68,
        metalness: 0.26,
      }),
      corridorWallRed: new THREE.MeshStandardMaterial({
        color: "#2d1626",
        roughness: 0.72,
        metalness: 0.32,
      }),
      ribDark: new THREE.MeshStandardMaterial({
        color: "#0c0a14",
        roughness: 0.6,
        metalness: 0.55,
      }),
      doorFrameWarm: new THREE.MeshStandardMaterial({
        color: "#7a3b20",
        emissive: "#260f06",
        emissiveIntensity: 0.45,
        roughness: 0.52,
        metalness: 0.35,
      }),
      cyanSlit: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.4, 2.5, 3.2),
        toneMapped: false,
      }),
      cyanSlitSoft: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.55, 1.35, 1.85),
        toneMapped: false,
      }),
      redBeacon: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.6, 0.38, 0.28),
        toneMapped: false,
      }),
      yellowGuide: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.85, 0.72, 0.26),
      }),
      podSignMat: new THREE.MeshStandardMaterial({
        map: tex.podSign,
        roughness: 0.62,
        metalness: 0.22,
      }),
      timerScreenMat: new THREE.MeshBasicMaterial({
        map: tex.timerScreen.tex,
      }),
      sysCyanMat: new THREE.MeshBasicMaterial({
        map: tex.sysCyanScreen.tex,
      }),
      sysRedMat: new THREE.MeshBasicMaterial({
        map: tex.sysRedScreen.tex,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: pbr.shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    };
  }, [pbr, tex]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Set deep background color matched to measured per-shot palette
  const bgHex = useMemo(() => {
    if (world === "cryo_pod_cu") return "#0d2542";
    if (world === "cryo_hall") return "#060c20";
    if (world === "pod_door_sign") return "#081730";
    if (world === "alarm_cu") return t >= S.s08_hero_warn ? "#090d22" : "#110915";
    if (world === "timer_door") return "#0a070f";
    if (world === "red_corridor") return "#0b0710";
    if (world === "wall_screen") return t < S.s07_sys_red ? "#060e20" : "#0b060a";
    return "#081224";
  }, [world, t]);

  useEffect(() => {
    gl.setClearColor(new THREE.Color(bgHex), 1);
  }, [gl, bgHex]);

  // Update Hero expression, view, and restrained living animation per shot
  let heroPos: [number, number, number] = [0, 0, 0];
  let heroScale = 1.0;
  let showHero = false;

  if (world === "cryo_pod_cu") {
    // Shot #01: Tight CU inside cryo chamber — grimacing awake -> worried + sweat + subtle tilt
    showHero = true;
    heroPos = [0, 0, 0];
    const p = clamp01((t - S.s01_wake) / (S.s02_empty_pods - S.s01_wake));
    const waking = t < 0.92;
    hero.update({
      view: "front",
      expr: waking ? "angry_panic" : "nervous",
      armPose: "idle",
      mouthOpen: waking ? 0.28 : 0.14,
      sweat: t >= 1.35,
      headTilt: waking ? lerp(-0.045, -0.015, p * 3) : lerp(-0.015, 0.025, smoothstep(0.3, 0.95, p)),
      lookX: lerp(-0.18, 0.12, smoothstep(0.32, 0.9, p)),
      lookY: waking ? 0.1 : -0.06,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (world === "cryo_hall") {
    // Shot #02: Back view lower-left scanning hundreds of empty pods (full torso + legs cleanly visible!)
    showHero = true;
    heroPos = [-0.56, 0, -0.35];
    heroScale = 0.82;
    const p = clamp01((t - S.s02_empty_pods) / (S.s03_pod_sign - S.s02_empty_pods));
    hero.update({
      view: "back",
      armPose: "idle",
      headTilt: lerp(-0.04, 0.045, smoothstep(0.15, 0.88, p)),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    });
  } else if (world === "alarm_cu" && t < S.s05a_timer_door) {
    // Shot #04: Starts profile facing right (7.53-8.05s) -> snaps to front shock (8.05-9.13s)!
    showHero = true;
    heroPos = [0, 0, 0];
    const isProfile = t < S.s04_alarm_shock + 0.52;
    const snapP = smoothstep(S.s04_alarm_shock + 0.52, S.s04_alarm_shock + 0.72, t);
    hero.update({
      view: isProfile ? "profile" : "front",
      facing: 1,
      expr: isProfile ? "nervous" : "shock",
      armPose: "idle",
      mouthOpen: isProfile ? 0.15 : lerp(0.55, 0.92, snapP),
      headTilt: isProfile ? -0.02 : lerp(0.035, -0.015, snapP),
      bodyLean: isProfile ? 0.02 : lerp(-0.04, 0, snapP),
      lookY: isProfile ? -0.1 : -0.18,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 4.0,
    });
  } else if (world === "red_corridor") {
    // Shot #05b: Sprinting forward down red-lit bunker corridor!
    showHero = true;
    const p = clamp01((t - S.s05b_corridor) / (S.s06_sys_cyan - S.s05b_corridor));
    const runZ = lerp(-4.4, -0.95, p);
    const bobY = Math.abs(Math.sin(p * Math.PI * 6.5)) * 0.065;
    heroPos = [0, bobY, runZ];
    heroScale = 0.88;
    const armPump = Math.sin(p * Math.PI * 6.5) * 26;
    hero.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      sweat: true,
      walkPhase: (p * 3.4) % 1,
      bodyLean: 0.04,
      headTilt: Math.sin(p * Math.PI * 6.5) * 0.035,
      armOffsetL: [10, armPump],
      armOffsetR: [-10, -armPump],
      liveTime: t,
      liveSeed: 5.2,
    });
  } else if (world === "alarm_cu" && t >= S.s08_hero_warn) {
    // Shot #08: Tight CU looking up worried at PA warning speaker
    showHero = true;
    heroPos = [0, 0, 0];
    const p = clamp01((t - S.s08_hero_warn) / (S.act1_end - S.s08_hero_warn));
    hero.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      lookY: lerp(-0.22, -0.62, smoothstep(0.15, 0.85, p)),
      lookX: lerp(0.0, 0.14, smoothstep(0.25, 0.9, p)),
      headTilt: lerp(0.0, -0.04, smoothstep(0.2, 0.85, p)),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 8.1,
    });
  }

  // Camera choreography per shot (exact framing & subtle motion from 3-frame strips)
  const cam = camera as THREE.PerspectiveCamera;
  let dofFocus = 3.0;
  let dofCInf = 6.5;
  let bloomIntensity = 0.55;

  if (world === "cryo_pod_cu") {
    const p = clamp01((t - S.s01_wake) / (S.s02_empty_pods - S.s01_wake));
    cam.fov = 39;
    cam.position.set(0, 1.38, lerp(2.26, 2.12, p));
    cam.lookAt(0, 1.36, 0);
    dofFocus = cam.position.z;
    dofCInf = 6.5;
    bloomIntensity = 0.62;
  } else if (world === "cryo_hall") {
    const p = clamp01((t - S.s02_empty_pods) / (S.s03_pod_sign - S.s02_empty_pods));
    cam.fov = 48;
    cam.position.set(lerp(-0.14, -0.05, p), 2.15, lerp(3.45, 3.15, p));
    cam.lookAt(0.12, 1.05, -5.5);
    dofFocus = 3.2;
    dofCInf = 2.4;
    bloomIntensity = 0.62;
  } else if (world === "pod_door_sign") {
    const p = clamp01((t - S.s03_pod_sign) / (S.s04_alarm_shock - S.s03_pod_sign));
    cam.fov = 40;
    cam.position.set(0, 1.48, lerp(3.75, 3.62, p));
    cam.lookAt(0, 1.44, 0);
    dofFocus = cam.position.z;
    dofCInf = 1.2;
    bloomIntensity = 0.58;
  } else if (world === "alarm_cu") {
    const isS08 = t >= S.s08_hero_warn;
    const p = isS08
      ? clamp01((t - S.s08_hero_warn) / (S.act1_end - S.s08_hero_warn))
      : clamp01((t - S.s04_alarm_shock) / (S.s05a_timer_door - S.s04_alarm_shock));
    cam.fov = 39;
    cam.position.set(0, 1.38, lerp(2.24, 2.10, p));
    cam.lookAt(0, 1.36, 0);
    dofFocus = cam.position.z;
    dofCInf = 6.5;
    bloomIntensity = 0.58;
  } else if (world === "timer_door") {
    const p = clamp01((t - S.s05a_timer_door) / (S.s05b_corridor - S.s05a_timer_door));
    cam.fov = 42;
    cam.position.set(0, 1.66, lerp(4.45, 4.10, p));
    cam.lookAt(0, 1.62, 0);
    dofFocus = cam.position.z;
    dofCInf = 1.6;
    bloomIntensity = 0.68;
  } else if (world === "red_corridor") {
    const p = clamp01((t - S.s05b_corridor) / (S.s06_sys_cyan - S.s05b_corridor));
    cam.fov = 46;
    cam.position.set(0.06, 1.52, lerp(2.05, 1.65, p));
    cam.lookAt(0, 1.38, -5.0);
    dofFocus = 3.2;
    dofCInf = 3.0;
    bloomIntensity = 0.72;
  } else if (world === "wall_screen") {
    const isRed = t >= S.s07_sys_red;
    const p = isRed
      ? clamp01((t - S.s07_sys_red) / (S.s08_hero_warn - S.s07_sys_red))
      : clamp01((t - S.s06_sys_cyan) / (S.s07_sys_red - S.s06_sys_cyan));
    cam.fov = 40;
    cam.position.set(lerp(-0.18, -0.06, p), 1.48, isRed ? lerp(3.25, 3.08, p) : lerp(3.38, 3.22, p));
    cam.lookAt(0.02, 1.52, 0);
    dofFocus = cam.position.z;
    dofCInf = 0.0;
    bloomIntensity = 0.6;
  }
  cam.updateProjectionMatrix();

  const alarmPulse = 0.65 + 0.35 * Math.sin(t * 9.5);

  return (
    <>
      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: 4.2, widthFar: 2.5 }}
        bloomIntensity={bloomIntensity}
        grade="off"
      />

      {/* === SHOT #01: CRYO POD CHAMBER CLOSE-UP === */}
      {world === "cryo_pod_cu" && (
        <group>
          <ambientLight intensity={0.78} color="#78b8e6" />
          <directionalLight
            position={[0.8, 3.2, 2.8]}
            intensity={1.55}
            color="#e2f2ff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
          />
          <pointLight position={[0, 1.85, -0.45]} intensity={4.8} distance={6.5} color="#5cd4ff" />

          {/* Recessed cryo chamber walls & arched alcove behind Hero */}
          <mesh position={[0, 1.6, -1.25]} material={mats.podSteel} receiveShadow>
            <boxGeometry args={[3.8, 4.8, 0.2]} />
          </mesh>
          <mesh position={[-1.18, 1.6, -0.65]} material={mats.podSteelDark}>
            <boxGeometry args={[0.52, 4.8, 1.2]} />
          </mesh>
          <mesh position={[1.18, 1.6, -0.65]} material={mats.podSteelDark}>
            <boxGeometry args={[0.52, 4.8, 1.2]} />
          </mesh>
          {/* Iconic vertical glowing cyan light slit centered directly behind head */}
          <mesh position={[0, 1.95, -1.12]} material={mats.cyanSlit} layers={NOINK}>
            <boxGeometry args={[0.16, 2.45, 0.04]} />
          </mesh>
          <sprite position={[0, 1.75, -1.06]} scale={[2.8, 3.3, 1]} layers={NOINK}>
            <spriteMaterial
              map={pbr.glowCyan}
              transparent
              opacity={0.56}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      )}

      {/* === SHOT #02: HIGH-ANGLE CRYO HALL (HUNDREDS OF EMPTY PODS) === */}
      {world === "cryo_hall" && (
        <group>
          <ambientLight intensity={0.44} color="#4676b8" />
          <directionalLight
            position={[-2, 6, 3]}
            intensity={0.95}
            color="#8bc2f5"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
          />
          <pointLight position={[0, 3.2, -5.5]} intensity={3.2} distance={16} color="#4698e8" />

          {/* Floor + ceiling + back wall */}
          <mesh position={[0, 0, -7]} rotation={[-Math.PI / 2, 0, 0]} material={mats.corridorFloor} receiveShadow>
            <planeGeometry args={[5.8, 22]} />
          </mesh>
          <mesh position={[0, 4.4, -7]} rotation={[Math.PI / 2, 0, 0]} material={mats.podHeaderBlue}>
            <planeGeometry args={[5.8, 22]} />
          </mesh>
          <mesh position={[0, 2.2, -17.5]} material={mats.podHeaderBlue}>
            <boxGeometry args={[6, 4.6, 0.4]} />
          </mesh>

          {/* Yellow/gold floor walkway guide stripes */}
          <mesh position={[-0.75, 0.012, -7]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yellowGuide} layers={NOINK}>
            <planeGeometry args={[0.06, 20]} />
          </mesh>
          <mesh position={[0.75, 0.012, -7]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yellowGuide} layers={NOINK}>
            <planeGeometry args={[0.06, 20]} />
          </mesh>

          {/* Two endless rows of cryo pods lining left & right walls */}
          {POD_ROWS.map((z, idx) => (
            <group key={idx} position={[0, 0, z]}>
              {/* Left pod */}
              <mesh position={[-1.95, 1.55, 0]} material={mats.podSteelDark} castShadow receiveShadow>
                <boxGeometry args={[1.15, 3.1, 1.45]} />
              </mesh>
              <mesh position={[-1.36, 1.55, 0]} material={mats.cyanSlitSoft} layers={NOINK}>
                <boxGeometry args={[0.04, 1.65, 0.08]} />
              </mesh>
              {/* Right pod */}
              <mesh position={[1.95, 1.55, 0]} material={mats.podSteelDark} castShadow receiveShadow>
                <boxGeometry args={[1.15, 3.1, 1.45]} />
              </mesh>
              <mesh position={[1.36, 1.55, 0]} material={mats.cyanSlitSoft} layers={NOINK}>
                <boxGeometry args={[0.04, 1.65, 0.08]} />
              </mesh>
              {/* Overhead ceiling structural beam */}
              <mesh position={[0, 4.15, 0]} material={mats.ribDark}>
                <boxGeometry args={[5.6, 0.28, 0.25]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === SHOT #03: POD 118 "NICHT WECKEN" MACRO === */}
      {world === "pod_door_sign" && (
        <group>
          <ambientLight intensity={0.34} color="#5882b0" />
          <directionalLight position={[0.4, 2.8, 3.5]} intensity={1.05} color="#cce0f8" />
          <pointLight position={[0, 1.15, 0.8]} intensity={2.2} distance={4.5} color="#48c4f5" />

          {/* Upper dark-blue cryo pod bulkhead */}
          <mesh position={[0, 2.85, -0.18]} material={mats.podHeaderBlue}>
            <boxGeometry args={[4.0, 2.2, 0.3]} />
          </mesh>
          {/* Steel door leaf below sign */}
          <mesh position={[0, 0.85, -0.05]} material={mats.podSteel} receiveShadow>
            <boxGeometry args={[2.1, 2.25, 0.22]} />
          </mesh>
          {/* Side dark framing columns */}
          <mesh position={[-1.38, 1.5, 0.02]} material={mats.podSteelDark}>
            <boxGeometry args={[0.68, 4.2, 0.26]} />
          </mesh>
          <mesh position={[1.38, 1.5, 0.02]} material={mats.podSteelDark}>
            <boxGeometry args={[0.68, 4.2, 0.26]} />
          </mesh>
          {/* Horizontal ledge above sign */}
          <mesh position={[0, 2.18, 0.06]} material={mats.ribDark}>
            <boxGeometry args={[3.4, 0.14, 0.22]} />
          </mesh>
          {/* Red-white hazard sign "KAPSEL 118 / NICHT WECKEN" */}
          <mesh position={[0, 1.82, 0.09]} material={mats.podSignMat}>
            <planeGeometry args={[1.44, 0.54]} />
          </mesh>
          {/* Vertical glowing cyan slit on pod door below sign */}
          <mesh position={[0, 0.78, 0.08]} material={mats.cyanSlit} layers={NOINK}>
            <boxGeometry args={[0.09, 0.96, 0.03]} />
          </mesh>
          <sprite position={[0, 0.75, 0.14]} scale={[1.25, 1.55, 1]} layers={NOINK}>
            <spriteMaterial
              map={pbr.glowCyan}
              transparent
              opacity={0.48}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      )}

      {/* === SHOTS #04 & #08: DARK RED-LIT CORRIDOR HERO CLOSE-UPS === */}
      {world === "alarm_cu" && (
        <group>
          <ambientLight intensity={0.56} color={t >= S.s08_hero_warn ? "#5472b2" : "#78485e"} />
          <directionalLight
            position={[0.6, 2.6, 2.8]}
            intensity={1.45}
            color="#e6eeff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
          />
          <pointLight
            position={[-1.4, 2.1, -0.9]}
            intensity={3.6 * alarmPulse}
            distance={6}
            color="#ff2e22"
          />
          <pointLight
            position={[1.4, 1.8, -1.0]}
            intensity={2.4 * alarmPulse}
            distance={6}
            color={t >= S.s08_hero_warn ? "#3b65b8" : "#ff3b28"}
          />

          {/* Dark cryo/corridor pillars receding behind Hero */}
          <mesh position={[0, 1.6, -2.8]} material={mats.corridorWallRed}>
            <boxGeometry args={[5.5, 4.6, 0.2]} />
          </mesh>
          <mesh position={[-1.35, 1.6, -1.4]} material={mats.podSteelDark}>
            <boxGeometry args={[0.75, 4.4, 1.1]} />
          </mesh>
          <mesh position={[1.35, 1.6, -1.4]} material={mats.podSteelDark}>
            <boxGeometry args={[0.75, 4.4, 1.1]} />
          </mesh>
          {/* Red vertical emergency light strips in background */}
          <mesh position={[-0.95, 1.9, -1.2]} material={mats.redBeacon} layers={NOINK}>
            <boxGeometry args={[0.07, 1.8, 0.05]} />
          </mesh>
          <mesh position={[0.95, 1.9, -1.2]} material={mats.redBeacon} layers={NOINK}>
            <boxGeometry args={[0.07, 1.8, 0.05]} />
          </mesh>
        </group>
      )}

      {/* === SHOT #05a: RED LED COUNTDOWN TIMER ABOVE DOORWAY (08:00 -> 07:59) === */}
      {world === "timer_door" && (
        <group>
          <ambientLight intensity={0.18} color="#442028" />
          <pointLight position={[0, 2.4, 0.9]} intensity={2.4 * alarmPulse} distance={6} color="#ff3a28" />

          {/* Dark bulkhead wall */}
          <mesh position={[0, 2.0, -0.2]} material={mats.corridorWallRed}>
            <boxGeometry args={[5.2, 5.2, 0.3]} />
          </mesh>
          {/* Warm dark-rust doorway frame below timer */}
          <mesh position={[0, 0.85, -0.02]} material={mats.doorFrameWarm}>
            <boxGeometry args={[1.92, 1.95, 0.14]} />
          </mesh>
          <mesh position={[0, 0.82, 0.06]} material={mats.ribDark}>
            <boxGeometry args={[1.64, 1.76, 0.04]} />
          </mesh>
          {/* LED display bezel + glowing red countdown screen */}
          <mesh position={[0, 2.42, -0.01]} material={mats.ribDark}>
            <boxGeometry args={[2.16, 0.88, 0.14]} />
          </mesh>
          <mesh position={[0, 2.42, 0.07]} material={mats.timerScreenMat} layers={NOINK}>
            <planeGeometry args={[2.02, 0.76]} />
          </mesh>
        </group>
      )}

      {/* === SHOT #05b: LONG RED CORRIDOR SPRINT UNDER 07:57 TIMER === */}
      {world === "red_corridor" && (
        <group>
          <ambientLight intensity={0.26} color="#4a2434" />
          <directionalLight
            position={[0.4, 3.6, 2.2]}
            intensity={1.05}
            color="#ffd2be"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
          />
          <pointLight position={[1.25, 2.5, -2.5]} intensity={3.2 * alarmPulse} distance={9} color="#ff2a1f" />
          <pointLight position={[1.25, 2.5, -6.5]} intensity={2.8 * alarmPulse} distance={9} color="#ff2a1f" />

          {/* Floor, walls, ceiling */}
          <mesh position={[0, 0, -6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.corridorFloorRed} receiveShadow>
            <planeGeometry args={[3.4, 18]} />
          </mesh>
          <mesh position={[-1.65, 2.0, -6]} rotation={[0, Math.PI / 2, 0]} material={mats.corridorWallRed}>
            <planeGeometry args={[18, 4.2]} />
          </mesh>
          <mesh position={[1.65, 2.0, -6]} rotation={[0, -Math.PI / 2, 0]} material={mats.corridorWallRed}>
            <planeGeometry args={[18, 4.2]} />
          </mesh>
          <mesh position={[0, 3.9, -6]} rotation={[Math.PI / 2, 0, 0]} material={mats.ribDark}>
            <planeGeometry args={[3.4, 18]} />
          </mesh>
          <mesh position={[0, 2.0, -14]} material={mats.ribDark}>
            <boxGeometry args={[3.6, 4.2, 0.3]} />
          </mesh>

          {/* Yellow floor guide lines */}
          <mesh position={[-0.95, 0.012, -6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yellowGuide} layers={NOINK}>
            <planeGeometry args={[0.06, 16]} />
          </mesh>
          <mesh position={[0.95, 0.012, -6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yellowGuide} layers={NOINK}>
            <planeGeometry args={[0.06, 16]} />
          </mesh>

          {/* Structural corridor ribs + glowing red wall dome beacons */}
          {CORRIDOR_RIBS.map((z, idx) => (
            <group key={idx} position={[0, 0, z]}>
              <mesh position={[-1.55, 1.95, 0]} material={mats.ribDark}>
                <boxGeometry args={[0.24, 3.9, 0.24]} />
              </mesh>
              <mesh position={[1.55, 1.95, 0]} material={mats.ribDark}>
                <boxGeometry args={[0.24, 3.9, 0.24]} />
              </mesh>
              <mesh position={[0, 3.75, 0]} material={mats.ribDark}>
                <boxGeometry args={[3.3, 0.26, 0.24]} />
              </mesh>
              {idx % 2 === 1 && (
                <group position={[1.45, 2.55, 0.18]}>
                  <mesh material={mats.redBeacon} layers={NOINK}>
                    <sphereGeometry args={[0.14, 12, 10]} />
                  </mesh>
                  <sprite scale={[1.1, 1.1, 1]} layers={NOINK}>
                    <spriteMaterial
                      map={pbr.glowRed}
                      transparent
                      opacity={0.55 * alarmPulse}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </sprite>
                </group>
              )}
            </group>
          ))}

          {/* Overhead distant 07:57 timer */}
          <mesh position={[0, 2.95, -5.6]} material={mats.timerScreenMat} layers={NOINK}>
            <planeGeometry args={[1.05, 0.38]} />
          </mesh>
        </group>
      )}

      {/* === SHOTS #06 & #07: ANGLED SYSTEM WARNING SCREENS (CYAN -> RED) === */}
      {world === "wall_screen" && (
        <group rotation={[0, -0.10, 0.02]}>
          <ambientLight intensity={0.28} color="#3a4c70" />
          <mesh position={[0, 1.55, -0.18]} material={mats.ribDark}>
            <boxGeometry args={[3.8, 4.4, 0.25]} />
          </mesh>
          <mesh position={[0, 1.55, -0.02]} material={mats.ribDark}>
            <boxGeometry args={[1.66, 2.08, 0.12]} />
          </mesh>
          <mesh
            position={[0, 1.55, 0.06]}
            material={t < S.s07_sys_red ? mats.sysCyanMat : mats.sysRedMat}
            layers={NOINK}
          >
            <planeGeometry args={[1.56, 1.96]} />
          </mesh>
        </group>
      )}

      {/* === HERO 2.5D CHARACTER CARD + GROUNDED CONTACT SHADOW === */}
      {showHero && (
        <group position={heroPos} scale={[heroScale, heroScale, heroScale]}>
          <mesh position={[0, 1.21, 0]} material={hero.mat} layers={NOINK}>
            <planeGeometry args={[1.45, 2.42]} />
          </mesh>
          {(world === "cryo_hall" || world === "red_corridor") && (
            <mesh
              position={[0, 0.015 - heroPos[1], 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={mats.shadowMat}
              layers={NOINK}
            >
              <planeGeometry args={[1.15, 0.58]} />
            </mesh>
          )}
        </group>
      )}
    </>
  );
};

export const Ep04ZweihundertJahre: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Match ORIG top-caption placement on Shot #02 (cryo hall) and Shot #08 (warning CU)
  const subTop =
    (t >= S.s02_empty_pods && t < S.s03_pod_sign) ||
    (t >= S.s08_hero_warn && t < S.act1_end);

  return (
    <AbsoluteFill style={{ background: "#081224" }}>
      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        shadows="percentage"
        dpr={1}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        }}
        camera={{ fov: 40, near: 0.1, far: 80, position: [0, 1.5, 2.2] }}
      >
        <Ep04World />
      </ThreeCanvas>

      {subtitles ? (
        <Subtitles words={WORDS} position={subTop ? "top" : "bottom"} />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
