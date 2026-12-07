import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import {
  HERO_VARIANTS,
  type ArmPose,
  type CharView,
  type HairStyle,
  type ModernCharConfig,
  type ModernExpr,
} from "../../engine/modernChar";
import { createLiveCharCard, crowdLifeOpts } from "../../engine/liveChar";
import {
  createBlastDoorTexture,
  createBunkerFloorPBR,
  createBunkerWallPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createHazardStripeTexture,
} from "../../engine/pbrTextures";
import { createEp01Screens, paintMainBoard } from "../ep01-bunker/screens";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep01-bunker/voice/words.json";

export const UPGRADE_TEST_FRAMES = 378; // 12.6 s @ 30 fps (Shots 1, 2, 3)

const WORDS = (wordsData as WordTiming[]).filter((w) => w.s < 12.6);
const HERO_CFG = HERO_VARIANTS.C.cfg;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(b - a, 1e-6));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Diverse 22-person bunker crowd (women with long hair/dresses, seniors, glasses, varied outfits) */
function makeDiverseResident(seed: number): ModernCharConfig {
  const isFemale = seed % 3 === 0;
  const isSenior = seed % 5 === 2;
  const tops = [
    "#4b6b82", "#7c4d66", "#587052", "#8a6042", "#4c5678",
    "#6b527a", "#3d6e70", "#825454", "#666b52", "#516180",
  ];
  const skins = ["#f6cda8", "#eec09a", "#f9dac0", "#e3b28c", "#c99570"];
  const hairMale: HairStyle[] = ["side_part", "spiky_crown", "messy_crop", "spiky_sweep", "scientist_bald"];
  const hairFemale: HairStyle[] = ["long_hair", "bob"];
  const hairColors = isSenior
    ? ["#aeb4bf", "#c5cad4"]
    : ["#2b1e18", "#4d3424", "#6e4728", "#8f6d4a", "#1e1a20"];

  return {
    skin: skins[seed % skins.length],
    hairColor: hairColors[(seed * 3) % hairColors.length],
    hairStyle: isFemale ? hairFemale[seed % hairFemale.length] : hairMale[seed % hairMale.length],
    outfitStyle: isFemale && seed % 2 === 0 ? "dress" : seed % 2 === 0 ? "hoodie" : "zip_hoodie",
    topColor: tops[(seed * 5 + 1) % tops.length],
    collarColor: "#3f4756",
    pantsColor: "#1f2430",
    stubble: !isFemale && !isSenior && seed % 3 === 1 ? "beard" : !isFemale && seed % 4 === 0 ? "light" : "none",
    underEyes: isSenior,
    glasses: isSenior || seed % 7 === 3,
    wristband: "#3ef5a3",
  };
}

/** Deterministic delicate dust motes kept behind Hero (z <= 1.4) so none ever crowd the lens */
const DUST_MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: (((i * 73) % 100) / 100 - 0.5) * 3.4,
  y: 0.45 + (((i * 41) % 100) / 100) * 3.3,
  z: -0.2 + (((i * 29) % 100) / 100) * 1.6,
  s: 0.008 + (i % 3) * 0.005,
  sp: 0.25 + (i % 5) * 0.12,
}));

const HALL_CROWD: { x: number; z: number; seed: number; scale: number }[] = [
  { x: -1.85, z: -0.4, seed: 2, scale: 1.0 },
  { x: -0.95, z: -0.8, seed: 3, scale: 0.96 },
  { x: 0.9, z: -0.7, seed: 4, scale: 1.02 },
  { x: 1.85, z: -0.5, seed: 6, scale: 0.97 },
  { x: -2.4, z: -1.8, seed: 7, scale: 1.0 },
  { x: -1.45, z: -2.0, seed: 9, scale: 0.95 },
  { x: -0.45, z: -1.9, seed: 10, scale: 1.01 },
  { x: 0.48, z: -2.1, seed: 12, scale: 0.94 },
  { x: 1.45, z: -1.85, seed: 13, scale: 1.0 },
  { x: 2.35, z: -1.95, seed: 15, scale: 0.98 },
  { x: -2.2, z: -3.3, seed: 16, scale: 0.98 },
  { x: -1.15, z: -3.5, seed: 18, scale: 0.95 },
  { x: -0.1, z: -3.4, seed: 19, scale: 1.02 },
  { x: 0.95, z: -3.5, seed: 21, scale: 0.96 },
  { x: 2.05, z: -3.35, seed: 22, scale: 1.0 },
  { x: -1.7, z: -4.7, seed: 24, scale: 0.97 },
  { x: -0.65, z: -4.8, seed: 25, scale: 1.0 },
  { x: 0.55, z: -4.75, seed: 27, scale: 0.96 },
  { x: 1.65, z: -4.7, seed: 28, scale: 0.99 },
];

const UpgradedBunkerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const t = frame / fps;

  const isHall = t >= 8.4;

  // PBR texture pack
  const pbr = useMemo(() => {
    const wallCorridor = createBunkerWallPBR(3, 1.5);
    const wallHall = createBunkerWallPBR(6, 2);
    const floor = createBunkerFloorPBR(5, 10);
    const blastDoor = createBlastDoorTexture();
    const hazard = createHazardStripeTexture(3);
    const glowOrange = createGlowSpriteTexture("rgba(255, 170, 95, 0.95)", "rgba(255, 80, 24, 0.45)");
    const glowRed = createGlowSpriteTexture("rgba(255, 75, 55, 0.95)", "rgba(255, 20, 15, 0.35)");
    const glowWhite = createGlowSpriteTexture("rgba(255, 248, 232, 0.9)", "rgba(180, 220, 255, 0.25)");
    const shadowTex = createContactShadowTexture();
    return {
      wallCorridor,
      wallHall,
      floor,
      blastDoor,
      hazard,
      glowOrange,
      glowRed,
      glowWhite,
      shadowTex,
    };
  }, []);

  // Screens pack (BUNKER NR. 7 + 50 PLÄTZE main board)
  const screens = useMemo(() => createEp01Screens(), []);
  useEffect(() => () => screens.dispose(), [screens]);
  if (isHall) {
    paintMainBoard(screens, t);
  }

  // Real PBR materials (MeshStandardMaterial with roughness maps so lights reflect!)
  const mats = useMemo(() => {
    const corridorWall = new THREE.MeshStandardMaterial({
      map: pbr.wallCorridor.map,
      roughnessMap: pbr.wallCorridor.roughnessMap,
      roughness: 0.85,
      metalness: 0.22,
    });
    const hallWall = new THREE.MeshStandardMaterial({
      map: pbr.wallHall.map,
      roughnessMap: pbr.wallHall.roughnessMap,
      roughness: 0.82,
      metalness: 0.2,
      color: "#98a8a8", // cool industrial bunker teal-grey tint
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: pbr.floor.map,
      roughnessMap: pbr.floor.roughnessMap,
      roughness: 0.65,
      metalness: 0.32,
    });
    const blastDoorMat = new THREE.MeshStandardMaterial({
      map: pbr.blastDoor,
      roughness: 0.55,
      metalness: 0.48,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      map: pbr.hazard,
      roughness: 0.6,
      metalness: 0.15,
    });
    const pipeMat = new THREE.MeshStandardMaterial({
      color: "#4d3c3c",
      roughness: 0.45,
      metalness: 0.62,
    });
    const darkSteel = new THREE.MeshStandardMaterial({
      color: "#22252d",
      roughness: 0.5,
      metalness: 0.55,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      color: "#4b4a44",
      roughness: 0.88,
      metalness: 0.08,
    });
    const lampEmissive = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: new THREE.Color("#fff4dc"),
      emissiveIntensity: 2.6,
      roughness: 0.2,
    });
    const sirenRed = new THREE.MeshStandardMaterial({
      color: "#ff2c24",
      emissive: new THREE.Color("#ff241c"),
      emissiveIntensity: 3.4,
      roughness: 0.2,
    });
    const orangePortal = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.45, 0.52, 0.18),
      toneMapped: false,
    });
    const glowOrangeMat = new THREE.SpriteMaterial({
      map: pbr.glowOrange,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const glowRedMat = new THREE.SpriteMaterial({
      map: pbr.glowRed,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    const glowWhiteMat = new THREE.SpriteMaterial({
      map: pbr.glowWhite,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: pbr.shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const dustMat = new THREE.MeshBasicMaterial({
      color: "#ffd9b3",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    return {
      corridorWall,
      hallWall,
      floorMat,
      blastDoorMat,
      hazardMat,
      pipeMat,
      darkSteel,
      crateMat,
      lampEmissive,
      sirenRed,
      orangePortal,
      glowOrangeMat,
      glowRedMat,
      glowWhiteMat,
      shadowMat,
      dustMat,
    };
  }, [pbr]);

  // Persistent live character cards (Hero + 19 individually animated crowd residents!)
  const heroCard = useMemo(() => createLiveCharCard(HERO_CFG, 0.24), []);
  const crowdCards = useMemo(
    () => HALL_CROWD.map((c) => createLiveCharCard(makeDiverseResident(c.seed), 0.22)),
    []
  );
  useEffect(() => {
    return () => {
      heroCard.dispose();
      crowdCards.forEach((cc) => cc.dispose());
    };
  }, [heroCard, crowdCards]);

  // Hero C fluid multi-layer motion:
  //  - 0.7..3.45s: sprinting in with swinging arms, forward lean & bouncing squash-stretch
  //  - 3.45..4.85s: skidding stop squash -> heavy panting shoulders (`>_<`)
  //  - 4.85..6.40s: sigh of relief (`^ ^`), gentle head nod & relaxed breathing
  //  - 6.40..8.40s: startled recoil on sirens -> eyes glance up/right -> nervous shiver & sweat!
  //  - 8.40..12.6s: seen FROM BEHIND in hall, subtle breathing + looking left/right across the crowd
  const isRunning = t >= 0.7 && t < 3.45;
  const runProgress = smoothstep(0.7, 3.45, t);
  const walkPhase = isRunning ? (t * 2.8) % 1 : 0;

  let heroView: CharView = "front";
  let heroExpr: ModernExpr = "shock";
  let heroArm: ArmPose = "idle";
  let heroSweat = false;
  let heroBreath = Math.sin(t * 2.4) * 0.3;
  let heroSquash = 0;
  let heroHeadTilt = Math.sin(t * 1.5) * 0.03;
  let heroLookX = 0;
  let heroLookY = 0;
  let heroBodyLean = 0;
  let heroArmL: [number, number] = [0, 0];
  let heroArmR: [number, number] = [0, 0];

  if (isHall) {
    heroView = "back";
    heroArm = "hips";
    heroBreath = Math.sin(t * 2.2) * 0.35;
    heroHeadTilt = Math.sin((t - 8.4) * 1.4) * 0.07;
  } else if (isRunning) {
    heroExpr = "shock";
    heroArm = "idle";
    heroBodyLean = 0.09; // leaning forward into sprint!
    heroSquash = Math.sin(walkPhase * Math.PI * 4) * 0.045;
    heroHeadTilt = Math.sin(walkPhase * Math.PI * 2) * 0.06;
  } else if (t < 4.85) {
    // Skidding stop squash (3.45..3.75) + heavy panting shoulders!
    const stopBounce = t < 3.8 ? -Math.sin(clamp01((t - 3.45) / 0.35) * Math.PI) * 0.09 : 0;
    heroExpr = "relieved_squeeze";
    heroArm = "hips";
    heroBreath = Math.sin((t - 3.45) * 10.5) * 0.95; // panting fast!
    heroSquash = stopBounce + heroBreath * 0.025;
    heroHeadTilt = Math.sin((t - 3.45) * 5.2) * 0.04;
  } else if (t < 6.45) {
    // Big happy sigh of relief!
    const pop = t < 5.15 ? Math.sin(clamp01((t - 4.85) / 0.3) * Math.PI) * 0.06 : 0;
    heroExpr = "happy_relief";
    heroArm = "hips";
    heroBreath = Math.sin((t - 4.85) * 3.2) * 0.5;
    heroSquash = pop;
    heroHeadTilt = Math.sin((t - 4.85) * 2.2) * 0.055;
    heroArmL = [0, Math.sin(t * 3.2) * 8];
    heroArmR = [0, Math.sin(t * 3.2) * 8];
  } else {
    // Startled recoil when sirens wail at 6.45s -> nervous glancing + shivering!
    const recoil = t < 6.8 ? Math.sin(clamp01((t - 6.45) / 0.35) * Math.PI) * 0.08 : 0;
    heroExpr = "nervous";
    heroArm = "hips";
    heroSweat = true;
    heroBreath = Math.sin(t * 4.5) * 0.45;
    heroSquash = recoil;
    // Eyes glance right toward siren, then left, then up!
    heroLookX = t < 7.2 ? 0.85 : t < 7.85 ? -0.75 : 0.35;
    heroLookY = t < 7.2 ? -0.65 : -0.2;
    heroHeadTilt = (t < 7.2 ? 0.06 : -0.05) + Math.sin(t * 28) * 0.008;
    heroArmL = [Math.sin(t * 14) * 4, Math.cos(t * 12) * 5];
    heroArmR = [-Math.sin(t * 14) * 4, Math.cos(t * 12) * 5];
  }

  const heroBlink = heroExpr === "nervous" && frame % 54 >= 50;

  heroCard.update({
    view: heroView,
    expr: heroExpr,
    armPose: heroArm,
    walkPhase,
    blink: heroBlink,
    sweat: heroSweat,
    breath: heroBreath,
    squash: heroSquash,
    headTilt: heroHeadTilt,
    lookX: heroLookX,
    lookY: heroLookY,
    bodyLean: heroBodyLean,
    armOffsetL: heroArmL,
    armOffsetR: heroArmR,
  });

  // Update ALL 19 diverse crowd members independently (blinking, glancing, whispering, smiling, breathing!)
  if (isHall) {
    HALL_CROWD.forEach((c, idx) => {
      crowdCards[idx].update(crowdLifeOpts(c.seed, t, frame, "calm"));
    });
  }

  // ================================================================ Dynamic Motion & Lighting
  // Heavy blast door closes from open -> shut between 1.6s and 4.35s
  const doorClosed = smoothstep(1.6, 4.35, t);
  const doorSlideX = lerp(-1.85, 0.0, doorClosed);
  // Orange doorway spill intensity fades dramatically as door seals shut!
  const portalIntensity = Math.max(0.05, (1 - doorClosed) * 14.0);
  mats.glowOrangeMat.opacity = (1 - doorClosed) * 0.85;

  // Rotating red siren sweep!
  const sirenAngle = t * 5.2;
  const sirenPulse = 0.55 + 0.45 * Math.sin(sirenAngle * 2);
  mats.sirenRed.emissiveIntensity = isHall ? 0.3 : 2.4 + sirenPulse * 2.4;
  mats.glowRedMat.opacity = t >= 4.2 ? 0.55 + sirenPulse * 0.4 : 0.3 + sirenPulse * 0.25;

  // Impact shake when heavy steel door slams at 4.35s
  let sx = 0;
  let sy = 0;
  const slamDt = t - 4.35;
  if (slamDt >= 0 && slamDt < 0.3) {
    const amp = (1 - slamDt / 0.3) ** 2 * 0.11;
    sx = (frame % 2 === 0 ? 1 : -1) * amp;
    sy = ((frame % 3) - 1) * amp * 0.5;
  }

  // Hero position in Shot 1-2: sprints out of doorway into corridor!
  const heroZ = isRunning ? lerp(-0.8, 1.85, runProgress) : 1.85;
  const heroX = isRunning ? lerp(0.55, 0.0, runProgress) : 0.0;
  const heroBob = isRunning ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.12 : Math.sin(t * 2.5) * 0.015;

  // ================================================================ Camera Choreography
  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK);

  let pos: [number, number, number] = [0, 1.6, 7.2];
  let look: [number, number, number] = [0, 1.7, 0];
  let fov = 44;
  let dofFocus = 5.0;
  let dofCInf = 5.0;

  if (!isHall) {
    if (t < 4.7) {
      // Shot 1: Corridor glide from deep wide -> medium close-up as Hero sprints inside!
      const p = smoothstep(0.0, 4.7, t);
      pos = [lerp(-0.18, 0.05, p), lerp(1.75, 1.5, p), lerp(7.8, 4.55, p)];
      look = [lerp(0.0, 0.0, p), lerp(1.85, 1.52, p), lerp(-0.5, 1.0, p)];
      fov = lerp(46, 40, p);
      dofFocus = Math.max(0.8, pos[2] - heroZ);
      dofCInf = lerp(7.5, 6.0, p); // foreground crate blurs beautifully!
    } else {
      // Shot 2: Dramatic close-up on Hero C with red rotating siren washing over door & hoodie
      const p = clamp01((t - 4.7) / 3.7);
      pos = [lerp(0.05, -0.06, p), lerp(1.48, 1.44, p), lerp(4.25, 3.65, p)];
      look = [0, 1.46, 1.85];
      fov = 38;
      dofFocus = pos[2] - 1.85;
      dofCInf = 9.0;
    }
  } else {
    // Shot 3: Over-the-shoulder Main Hall (Hero C FROM BEHIND with hoodie/bag visible -> glide toward 50 PLÄTZE!)
    if (t < 10.3) {
      const q = smoothstep(8.4, 10.3, t);
      pos = [lerp(-0.18, 0.0, q), lerp(1.52, 1.68, q), lerp(4.15, 3.1, q)];
      look = [0, lerp(1.55, 2.05, q), -6.2];
      fov = 45;
      dofFocus = 4.6;
      dofCInf = 3.5;
    } else {
      const q = smoothstep(10.3, 12.6, t);
      pos = [0, lerp(2.45, 2.78, q), lerp(1.25, 0.35, q)];
      look = [0, 2.8, -6.2];
      fov = 42;
      dofFocus = pos[2] - -6.1;
      dofCInf = 2.5;
    }
  }

  cam.fov = fov;
  cam.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  cam.lookAt(look[0] + sx * 0.3, look[1] + sy * 0.3, look[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  return (
    <>
      {/* ============================================================ SHOTS 1 & 2: BUNKER ENTRY CORRIDOR */}
      {!isHall && (
        <>
          <color attach="background" args={["#1c0708"]} />
          <fog attach="fog" args={["#1c0708", 5.5, 19]} />

          <ambientLight intensity={0.28} color="#4d2626" />
          <hemisphereLight args={["#993d2b", "#140e12", 0.55]} />

          {/* Warm ceiling hallway fixture light */}
          <pointLight position={[0, 3.8, 2.5]} intensity={4.5} distance={10} decay={2} color="#ffdfb3" castShadow />
          {/* Blinding orange outside light pouring through closing doorway onto floor! */}
          <pointLight
            position={[0.4, 1.7, -0.4]}
            intensity={portalIntensity}
            distance={12}
            decay={1.8}
            color="#ff782b"
            castShadow
          />
          {/* Rotating Red Siren Light sweeping across Hero and Steel Door! */}
          <pointLight
            position={[Math.sin(sirenAngle) * 1.4, 3.55, 1.6 + Math.cos(sirenAngle) * 0.8]}
            intensity={t >= 4.2 ? 9.5 + sirenPulse * 7.0 : 4.5}
            distance={11}
            decay={1.8}
            color="#ff241c"
          />

          {/* Textured reflective tiled corridor floor */}
          <mesh position={[0, 0, 2.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMat} receiveShadow>
            <planeGeometry args={[5.4, 16]} />
          </mesh>
          {/* Ceiling */}
          <mesh position={[0, 4.4, 2.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.corridorWall}>
            <planeGeometry args={[5.4, 16]} />
          </mesh>

          {/* Corridor side walls with recessed industrial paneling */}
          <mesh position={[-2.5, 2.2, 2.5]} rotation={[0, Math.PI / 2, 0]} material={mats.corridorWall} receiveShadow>
            <planeGeometry args={[16, 4.5]} />
          </mesh>
          <mesh position={[2.5, 2.2, 2.5]} rotation={[0, -Math.PI / 2, 0]} material={mats.corridorWall} receiveShadow>
            <planeGeometry args={[16, 4.5]} />
          </mesh>

          {/* Overhead industrial ceiling pipes on right & left */}
          {[-2.25, 2.25].map((px) =>
            [3.65, 3.92].map((py) => (
              <mesh key={`${px}-${py}`} position={[px, py, 2.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.pipeMat}>
                <cylinderGeometry args={[0.07, 0.07, 14, 10]} />
              </mesh>
            ))
          )}

          {/* Corridor support ribs */}
          {[1.4, 4.2, 6.8].map((rz) => (
            <group key={rz} position={[0, 0, rz]}>
              <mesh position={[-2.35, 2.2, 0]} material={mats.darkSteel}>
                <boxGeometry args={[0.22, 4.4, 0.25]} />
              </mesh>
              <mesh position={[2.35, 2.2, 0]} material={mats.darkSteel}>
                <boxGeometry args={[0.22, 4.4, 0.25]} />
              </mesh>
              <mesh position={[0, 4.22, 0]} material={mats.darkSteel}>
                <boxGeometry args={[4.9, 0.26, 0.28]} />
              </mesh>
            </group>
          ))}

          {/* Foreground out-of-focus crate on right (depth framing just like the reference!) */}
          <mesh position={[1.75, 0.65, 5.4]} material={mats.crateMat} castShadow receiveShadow>
            <boxGeometry args={[1.1, 1.3, 1.1]} />
          </mesh>

          {/* ====== BUNKER BLAST DOOR FRAME (z = 0) ====== */}
          <group position={[0, 0, 0]}>
            {/* Surrounding concrete wall piers */}
            <mesh position={[-1.95, 2.2, 0]} material={mats.corridorWall}>
              <boxGeometry args={[1.5, 4.6, 0.5]} />
            </mesh>
            <mesh position={[1.95, 2.2, 0]} material={mats.corridorWall}>
              <boxGeometry args={[1.5, 4.6, 0.5]} />
            </mesh>
            <mesh position={[0, 3.85, 0]} material={mats.corridorWall}>
              <boxGeometry args={[5.4, 1.3, 0.5]} />
            </mesh>
            {/* Deep recessed doorframe */}
            <mesh position={[-1.24, 1.62, 0.08]} material={mats.darkSteel}>
              <boxGeometry args={[0.14, 3.25, 0.58]} />
            </mesh>
            <mesh position={[1.24, 1.62, 0.08]} material={mats.darkSteel}>
              <boxGeometry args={[0.14, 3.25, 0.58]} />
            </mesh>

            {/* Diagonal Yellow/Black Hazard Stripes on top & floor threshold! */}
            <mesh position={[0, 3.16, 0.28]} material={mats.hazardMat}>
              <boxGeometry args={[2.56, 0.24, 0.1]} />
            </mesh>
            <mesh position={[0, 0.05, 0.28]} material={mats.hazardMat}>
              <boxGeometry args={[2.56, 0.1, 0.24]} />
            </mesh>

            {/* Glowing BUNKER NR. 7 Sign flanked by two red strobe beacons + overhead warm lamp */}
            <mesh position={[0, 3.62, 0.29]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.1, 0.44]} />
              <meshBasicMaterial map={screens.bunkerSign.tex} toneMapped={false} />
            </mesh>
            {/* Overhead warm bunker lamp fixture */}
            <mesh position={[0, 4.08, 0.55]} material={mats.darkSteel}>
              <cylinderGeometry args={[0.16, 0.18, 0.22, 14]} />
            </mesh>
            <mesh position={[0, 3.94, 0.55]} material={mats.lampEmissive}>
              <sphereGeometry args={[0.13, 14, 14]} />
            </mesh>
            <sprite position={[0, 3.94, 0.55]} scale={[1.4, 1.4, 1]} material={mats.glowWhiteMat} onUpdate={(m) => m.layers.set(NOINK)} />

            {/* Red alarm beacon on right with volumetric red halo sprite */}
            <mesh position={[1.25, 3.62, 0.42]} material={mats.sirenRed}>
              <cylinderGeometry args={[0.12, 0.16, 0.24, 16]} />
            </mesh>
            <sprite
              position={[1.25, 3.62, 0.52]}
              scale={[1.8 + sirenPulse * 0.7, 1.8 + sirenPulse * 0.7, 1]}
              material={mats.glowRedMat}
              onUpdate={(m) => m.layers.set(NOINK)}
            />
            {/* Secondary left red accent glow */}
            <sprite
              position={[-1.18, 3.62, 0.48]}
              scale={[1.1, 1.1, 1]}
              material={mats.glowRedMat}
              onUpdate={(m) => m.layers.set(NOINK)}
            />

            {/* Blinding orange outside daylight/apocalypse glow behind doorway */}
            <mesh position={[0, 1.65, -0.55]} material={mats.orangePortal} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.6, 3.3]} />
            </mesh>
            <sprite
              position={[0.15, 1.6, 0.25]}
              scale={[3.8, 3.8, 1]}
              material={mats.glowOrangeMat}
              onUpdate={(m) => m.layers.set(NOINK)}
            />

            {/* Sliding Heavy Steel Blast Door with stenciled "7" */}
            <mesh position={[doorSlideX, 1.62, 0.12]} material={mats.blastDoorMat} castShadow receiveShadow>
              <boxGeometry args={[2.38, 3.18, 0.22]} />
            </mesh>
          </group>

          {/* Floating atmospheric dust motes catching light */}
          {DUST_MOTES.map((d, idx) => (
            <mesh
              key={idx}
              position={[d.x + Math.sin(t * d.sp + idx) * 0.15, d.y + Math.cos(t * d.sp * 0.8 + idx) * 0.12, d.z]}
              material={mats.dustMat}
              onUpdate={(m) => m.layers.set(NOINK)}
            >
              <circleGeometry args={[d.s, 8]} />
            </mesh>
          ))}

          {/* Soft contact shadow grounded right beneath Hero's feet */}
          <mesh
            position={[heroX, 0.015, heroZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mats.shadowMat}
            onUpdate={(m) => m.layers.set(NOINK)}
          >
            <planeGeometry args={[1.25, 0.55]} />
          </mesh>

          {/* Hero C sprinting in & catching breath (PBR-lit!) */}
          <mesh
            position={[heroX, 0.96 + heroBob, heroZ]}
            material={heroCard.mat}
            onUpdate={(m) => m.layers.set(NOINK)}
          >
            <planeGeometry args={[1.18, 1.96]} />
          </mesh>
        </>
      )}

      {/* ============================================================ SHOT 3: MAIN BUNKER HALL (OVER-THE-SHOULDER) */}
      {isHall && (
        <>
          <color attach="background" args={["#0a1518"]} />
          <fog attach="fog" args={["#0a1518", 8, 22]} />

          <ambientLight intensity={0.32} color="#3b5e66" />
          <hemisphereLight args={["#5e8a94", "#0f171a", 0.65]} />

          {/* Glowing cyan light spilling from giant 50 PLÄTZE monitor onto crowd & floor! */}
          <pointLight position={[0, 2.8, -4.6]} intensity={9.0} distance={14} decay={1.7} color="#58eaf0" />
          {/* Warm overhead hall fixtures lighting the crowd */}
          <pointLight position={[-1.6, 4.1, -1.0]} intensity={5.0} distance={11} decay={2} color="#e8f3ff" />
          <pointLight position={[1.6, 4.1, -2.5]} intensity={5.0} distance={11} decay={2} color="#e8f3ff" />
          <pointLight position={[0.0, 3.8, 1.8]} intensity={4.0} distance={10} decay={2} color="#dcebff" />

          {/* Reflective tiled floor */}
          <mesh position={[0, 0, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorMat} receiveShadow>
            <planeGeometry args={[11, 18]} />
          </mesh>
          {/* Ceiling & walls */}
          <mesh position={[0, 4.7, -1.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.hallWall}>
            <planeGeometry args={[11, 18]} />
          </mesh>
          <mesh position={[0, 2.4, -6.5]} material={mats.hallWall}>
            <boxGeometry args={[11, 5.2, 0.4]} />
          </mesh>
          <mesh position={[-4.6, 2.4, -1.5]} material={mats.hallWall}>
            <boxGeometry args={[0.4, 5.2, 16]} />
          </mesh>
          <mesh position={[4.6, 2.4, -1.5]} material={mats.hallWall}>
            <boxGeometry args={[0.4, 5.2, 16]} />
          </mesh>

          {/* Receding rows of glowing ceiling light fixtures (huge sense of 3D hall depth!) */}
          {[-4.6, -2.6, -0.6, 1.4].map((lz) =>
            [-2.4, 0.0, 2.4].map((lx) => (
              <group key={`${lx}-${lz}`} position={[lx, 4.55, lz]}>
                <mesh material={mats.darkSteel}>
                  <cylinderGeometry args={[0.14, 0.16, 0.14, 12]} />
                </mesh>
                <mesh position={[0, -0.09, 0]} material={mats.lampEmissive}>
                  <sphereGeometry args={[0.1, 12, 12]} />
                </mesh>
                <sprite position={[0, -0.1, 0]} scale={[0.9, 0.9, 1]} material={mats.glowWhiteMat} onUpdate={(m) => m.layers.set(NOINK)} />
              </group>
            ))
          )}

          {/* Giant 50 PLÄTZE Monitor on far back wall */}
          <group position={[0, 2.8, -6.18]}>
            <mesh position={[0, 0, -0.1]} material={mats.darkSteel}>
              <boxGeometry args={[2.95, 3.55, 0.16]} />
            </mesh>
            <mesh position={[0, -1.82, 0.02]} material={mats.hazardMat}>
              <boxGeometry args={[2.95, 0.16, 0.2]} />
            </mesh>
            <mesh position={[0, 0, 0.04]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[2.68, 3.3]} />
              <meshBasicMaterial map={screens.mainBoard.tex} toneMapped={false} />
            </mesh>
          </group>

          {/* Diverse 19-person bunker crowd with individual blinking, glancing, whispering & breathing! */}
          {HALL_CROWD.map((c, idx) => {
            const bob = Math.sin(t * 2.1 + c.seed) * 0.015;
            return (
              <group key={c.seed} position={[c.x, 0, c.z]}>
                <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.05 * c.scale, 0.45 * c.scale]} />
                </mesh>
                <mesh position={[0, 0.94 * c.scale + bob, 0]} material={crowdCards[idx].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.12 * c.scale, 1.88 * c.scale]} />
                </mesh>
              </group>
            );
          })}

          {/* Foreground Hero C seen FROM BEHIND (over-the-shoulder shot!) */}
          <mesh position={[0, 0.015, 1.7]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.3, 0.55]} />
          </mesh>
          <mesh position={[0, 0.96, 1.7]} material={heroCard.mat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.22, 2.02]} />
          </mesh>
        </>
      )}

      {/* Subtle world ink + thin-lens DOF + HDR Bloom + Neutral ToneMap */}
      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: 3.0, widthFar: 1.8, strength: 0.72 }}
        bloomIntensity={0.62}
        grade="off"
      />
    </>
  );
};

export const UpgradeTest: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Move captions to top safe-zone during close-up Shot 2 so they NEVER cover Hero's face!
  const subPos = t >= 4.7 && t < 8.4 ? "top" : "bottom";

  return (
    <AbsoluteFill style={{ background: "#0a1014" }}>
      <Audio src={staticFile("episodes/ep01-bunker/mix.wav")} endAt={UPGRADE_TEST_FRAMES} />
      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.05,
        }}
        camera={{ fov: 44, near: 0.2, far: 120 }}
      >
        <UpgradedBunkerScene />
      </ThreeCanvas>

      {subtitles ? <Subtitles words={WORDS} position={subPos} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
