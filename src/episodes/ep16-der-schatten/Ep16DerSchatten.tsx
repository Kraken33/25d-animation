import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import { PostStack } from "../../engine/PostStack";
import { setKlausMood, type KlausMood } from "../../engine/klausShade";
import { applyCamPose, type CamPose } from "../../engine/camCraft";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep16-der-schatten/voice/words.json";
import {
  BYSTANDER_CFGS,
  COP_LEAD_CFG,
  COP_PARTNER_CFG,
  HERO_UGLY_CFG,
  NURSE_CFG,
  SURGEON_CFG,
} from "./cast";
import { activeShot16, B16, createEp16Textures, shotProgress16 } from "./screens";
import { HOSPITAL_OFFSET_X, ShadowWorld } from "./ShadowWorld";
import { createUglyRicksRig, type UglyRigPose } from "./uglyRicksRig";

export const EP16_FRAMES = B16.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);
const smooth = (p: number) => {
  const c = clamp01(p);
  return c * c * (3 - 2 * c);
};
/** Snappy @outofthisworld_9 whip ease (fast exponential acceleration + crisp brake settle!). */
const whipEase = (p: number) => {
  const c = clamp01(p);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

type CamKeyframe = {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** "whip" uses fast cubic whip-ease + subtle dynamic FOV punch; "smooth" uses gentle drift. */
  mode?: "whip" | "smooth";
};

function evalCamTrack(t: number, keys: CamKeyframe[]): CamPose {
  if (t <= keys[0].t) {
    return { pos: keys[0].pos, look: keys[0].look, fov: keys[0].fov };
  }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b.t) {
      const dur = Math.max(0.001, b.t - a.t);
      const rawP = clamp01((t - a.t) / dur);
      const isWhip = (b.mode ?? "smooth") === "whip";
      const e = isWhip ? whipEase(rawP) : smooth(rawP);
      // Dynamic whip FOV punch peaks right in the middle of fast camera whips!
      const whipKick = isWhip ? Math.sin(rawP * Math.PI) * 4.5 : 0;
      return {
        pos: [lerp(a.pos[0], b.pos[0], e), lerp(a.pos[1], b.pos[1], e), lerp(a.pos[2], b.pos[2], e)],
        look: [lerp(a.look[0], b.look[0], e), lerp(a.look[1], b.look[1], e), lerp(a.look[2], b.look[2], e)],
        fov: lerp(a.fov, b.fov, e) + whipKick,
      };
    }
  }
  const last = keys[keys.length - 1];
  return { pos: last.pos, look: last.look, fov: last.fov };
}

/** Held Smartphone ("Anruf: POLIZEI") floating cleanly in Dietrich's hand during Sequence 1 end! */
const HeldPhoneProp: React.FC<{
  visible: boolean;
  pos: [number, number, number];
  rot: [number, number, number];
  tex: THREE.CanvasTexture;
}> = ({ visible, pos, rot, tex }) => {
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#121620", roughness: 0.4 }),
      screen: new THREE.MeshBasicMaterial({ map: tex }),
    }),
    [tex]
  );
  if (!visible) return null;
  return (
    <group position={pos} rotation={rot}>
      <mesh material={mats.body}>
        <boxGeometry args={[0.14, 0.24, 0.02]} />
      </mesh>
      <mesh position={[0, 0, 0.012]} material={mats.screen}>
        <planeGeometry args={[0.125, 0.215]} />
      </mesh>
    </group>
  );
};

/** Cop Notepad + Pencil (Sequence 2) & Nurse Clipboard (Sequence 4) */
const HeldNotepadProp: React.FC<{
  visible: boolean;
  pos: [number, number, number];
  rot: [number, number, number];
  scale?: number;
}> = ({ visible, pos, rot, scale = 1 }) => {
  const mats = useMemo(
    () => ({
      board: new THREE.MeshStandardMaterial({ color: "#8c653c", roughness: 0.85 }),
      paper: new THREE.MeshStandardMaterial({ color: "#f6f3e8", roughness: 0.9 }),
      pencil: new THREE.MeshStandardMaterial({ color: "#f2c029", roughness: 0.7 }),
    }),
    []
  );
  if (!visible) return null;
  return (
    <group position={pos} rotation={rot} scale={[scale, scale, scale]}>
      <mesh material={mats.board}>
        <boxGeometry args={[0.20, 0.26, 0.018]} />
      </mesh>
      <mesh position={[0, 0, 0.012]} material={mats.paper}>
        <planeGeometry args={[0.17, 0.22]} />
      </mesh>
      <mesh position={[0.06, 0.02, 0.035]} rotation={[0.4, 0, -0.5]} material={mats.pencil}>
        <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
      </mesh>
    </group>
  );
};

/**
 * TRUE 3-CUT / 4-CONTINUOUS-ONE-TAKE CAMERA ARCHITECTURE (matching @outofthisworld_9 frame-for-frame!):
 *   - Sequence 1 (0.000s -> s03=5.349s): UNBROKEN ONE-TAKE Street Opening (orbit -> fly-in MORD -> whip-orbit phone -> whip-orbit police car!)
 *   - [CUT #1 at s03=5.349s: Crime scene chalk/tape/cops appear]
 *   - Sequence 2 (5.349s -> s08=12.766s): UNBROKEN 7.4s CRIME SCENE ROLLERCOASTER
 *       (high 3/4 -> swoop to Cop Bernd -> whip-tilt down to shoes in chalk -> whip-tilt up to Dietrich's face ->
 *        orbit-pull-out right for step-back -> crane-rocket to 90° top-down -> crane-drop to wide cops shock ->
 *        whip-pan right onto rolling street gurney!)
 *   - [CUT #2 at s08=12.766s: Hospital ER doors]
 *   - Sequence 3 (12.766s -> s09=14.123s): UNBROKEN ER CORRIDOR REVERSE-DOLLY ("NOTAUFNAHME")
 *   - [CUT #3 at s09=14.123s: Operating Room]
 *   - Sequence 4 (14.123s -> 18.725s): UNBROKEN ONE-TAKE OPERATING ROOM FINALE
 *       (high 3/4 lamp OFF -> lamp CLICK shadow vanishes -> smooth orbit & pull-back to Cop patting Dietrich's shoulder!)
 */
function getContinuousCameraPose16(t: number): { pose: CamPose; seq: 1 | 2 | 3 | 4 } {
  const hx = HOSPITAL_OFFSET_X;

  // === SEQUENCE 1: UNBROKEN STREET OPENING (0.000s .. B16.s03) ===
  if (t < B16.s03) {
    const tMordIn = B16.p03_start - 0.04;
    const tPhoneWhipStart = B16.s02 - 0.14;
    const tPhoneHold = B16.s02 + 0.18;
    const tCarOrbitStart = B16.s02 + 0.68;
    const tCarOrbitMid = tCarOrbitStart + 0.24;
    const tCarOrbitEnd = tCarOrbitStart + 0.50;
    const keys: CamKeyframe[] = [
      // Establish Dietrich under the glowing streetlamp bulb + warm bright island surrounded by night!
      { t: 0.0, pos: [-0.35, 2.68, 4.72], look: [-0.02, 1.08, 0.15], fov: 49 },
      { t: B16.p01_end, pos: [-0.25, 2.60, 4.48], look: [0.02, 0.98, 0.28], fov: 47, mode: "smooth" },
      // Smooth wide sidewalk slide-orbit as he realizes "Auf dem Boden lag eine Leiche."
      { t: tMordIn - 0.42, pos: [-1.45, 2.25, 3.65], look: [0.18, 0.85, 0.35], fov: 44, mode: "smooth" },
      // FAST FLY-IN straight onto Dietrich's horrified face as "MORD" pops overhead!
      { t: tMordIn, pos: [0.22, 1.44, 2.18], look: [0.0, 1.38, 0.0], fov: 40, mode: "whip" },
      { t: tPhoneWhipStart, pos: [0.16, 1.44, 2.10], look: [0.0, 1.38, 0.0], fov: 40, mode: "smooth" },
      // FAST WHIP-ORBIT LEFT around Dietrich as he pulls out "POLIZEI 110" smartphone!
      { t: tPhoneHold, pos: [-1.25, 1.38, 1.82], look: [-0.16, 1.18, 0.12], fov: 40, mode: "whip" },
      { t: tCarOrbitStart, pos: [-1.32, 1.36, 1.78], look: [-0.16, 1.18, 0.12], fov: 40, mode: "smooth" },
      // FAST WHIP-ORBIT AROUND HIS LEFT SIDE (waypoint clears his body cleanly!) revealing police cruiser!
      { t: tCarOrbitMid, pos: [-2.15, 1.34, -0.45], look: [0.0, 1.15, 0.25], fov: 44, mode: "whip" },
      { t: tCarOrbitEnd, pos: [0.82, 1.24, -2.35], look: [0.08, 1.12, 0.35], fov: 40, mode: "whip" },
      { t: B16.s03, pos: [0.95, 1.24, -2.42], look: [0.10, 1.12, 0.35], fov: 40, mode: "smooth" },
    ];
    return { pose: evalCamTrack(t, keys), seq: 1 };
  }

  // === SEQUENCE 2: UNBROKEN CRIME SCENE ROLLERCOASTER (B16.s03 .. B16.s08) ===
  if (t < B16.s08) {
    const tCopSwoopStart = B16.s04 - 0.16;
    const tCopHoldStart = B16.s04 + 0.14;
    const tFeetWhipStart = B16.s05 - 0.08;
    const tFeetHoldStart = B16.s05 + 0.14;
    const tFaceWhipStart = B16.s05 + 0.36;
    const tFaceHoldStart = B16.s05 + 0.54;
    const tStepOrbitStart = B16.s06 - 0.02;
    const tStepHoldStart = B16.s06 + 0.26;
    const tTopCraneStart = B16.s07 - 0.08;
    const tTopHoldStart = B16.s07 + 0.24;
    const tDropStart = B16.p09_start - 0.28;
    const tDropHoldStart = B16.p09_start + 0.02;
    const tGurneyWhipStart = B16.p10_start - 0.36;
    const tGurneyHoldStart = B16.p10_start + 0.02;
    const keys: CamKeyframe[] = [
      // Start high oblique 3/4 crime scene ("Sir.")
      { t: B16.s03, pos: [-0.75, 3.05, 3.30], look: [0.05, 0.55, 0.50], fov: 44 },
      { t: tCopSwoopStart, pos: [-0.55, 2.92, 3.12], look: [0.05, 0.55, 0.50], fov: 44, mode: "smooth" },
      // FAST SWOOP-IN straight down into tight CU on Cop Bernd ("Sie stehen auf dem Opfer.")!
      { t: tCopHoldStart, pos: [-0.42, 1.36, 1.62], look: [-0.92, 1.22, 0.36], fov: 35, mode: "whip" },
      { t: tFeetWhipStart, pos: [-0.48, 1.34, 1.50], look: [-0.92, 1.22, 0.36], fov: 35, mode: "smooth" },
      // FAST WHIP-TILT DOWN & RIGHT straight onto Dietrich's shoes on shadow inside white chalk!
      { t: tFeetHoldStart, pos: [0.18, 1.18, 1.88], look: [0.06, 0.14, 0.48], fov: 38, mode: "whip" },
      { t: tFaceWhipStart, pos: [0.18, 1.18, 1.86], look: [0.06, 0.14, 0.48], fov: 38, mode: "smooth" },
      // FAST WHIP-TILT STRAIGHT UP Dietrich's suit to his horrified ugly face!
      { t: tFaceHoldStart, pos: [0.30, 1.32, 1.54], look: [0.0, 1.28, 0.0], fov: 36, mode: "whip" },
      { t: tStepOrbitStart, pos: [0.30, 1.32, 1.52], look: [0.0, 1.28, 0.0], fov: 36, mode: "smooth" },
      // FAST ORBIT-PULL-OUT RIGHT (90° sweep!) for Dietrich's dramatic step-back ("Er machte einen Schritt zurück.")!
      { t: tStepHoldStart, pos: [2.02, 1.22, 1.68], look: [0.0, 0.86, 0.05], fov: 40, mode: "whip" },
      { t: tTopCraneStart, pos: [2.14, 1.22, 1.18], look: [0.0, 0.86, -0.45], fov: 40, mode: "smooth" },
      // FAST CRANE-ROCKET UP TO 90° TOP-DOWN BIRD'S-EYE ("Die Leiche bewegte sich.")!
      { t: tTopHoldStart, pos: [0.08, 4.82, 0.92], look: [0.06, 0.0, 0.38], fov: 48, mode: "whip" },
      { t: tDropStart, pos: [0.06, 4.58, 0.68], look: [0.06, 0.0, 0.25], fov: 48, mode: "smooth" },
      // FAST CRANE-DROP BACK DOWN TO WIDE CRIME SCENE ("Heilige Scheiße, er lebt!")!
      { t: tDropHoldStart, pos: [0.28, 2.20, 4.05], look: [0.05, 0.78, 0.15], fov: 48, mode: "whip" },
      { t: tGurneyWhipStart, pos: [0.14, 2.04, 3.82], look: [0.05, 0.78, 0.15], fov: 48, mode: "smooth" },
      // FAST WHIP-PAN RIGHT directly onto the flat black shadow strapped to the rolling street gurney!
      { t: tGurneyHoldStart, pos: [1.72, 2.58, 2.68], look: [2.85, 0.86, 0.48], fov: 48, mode: "whip" },
      { t: B16.s08, pos: [1.88, 2.52, 2.48], look: [2.95, 0.86, 0.92], fov: 48, mode: "smooth" },
    ];
    return { pose: evalCamTrack(t, keys), seq: 2 };
  }

  // === SEQUENCE 3: UNBROKEN ER CORRIDOR TRACKING DOLLY (12.766s .. 14.123s) ===
  if (t < B16.s09) {
    const s = smooth(shotProgress16(t, "s08"));
    return {
      pose: {
        pos: [hx + 0.05, 1.85, lerp(12.2, 14.3, s)],
        look: [hx, 1.25, lerp(8.8, 10.6, s)],
        fov: 46,
      },
      seq: 3,
    };
  }

  // === SEQUENCE 4: UNBROKEN OPERATING ROOM FINALE (14.123s .. 18.725s) ===
  const keys: CamKeyframe[] = [
    // Start high oblique 3/4 OR: flat black shadow on white table, Dr. Knorr reaches up to surgical lamp!
    { t: B16.s09, pos: [hx - 0.55, 2.22, 2.75], look: [hx + 0.12, 1.18, -0.30], fov: 44 },
    { t: B16.s10, pos: [hx - 0.42, 2.18, 2.68], look: [hx + 0.15, 1.20, -0.25], fov: 44, mode: "smooth" },
    // Lamp CLICK -> shadow GONE! Smooth continuous arc & pull-back showing empty table + flatline 0 BPM + Dietrich & Cop clearly beside table!
    { t: B16.s10 + 0.35, pos: [hx - 0.10, 2.04, 3.85], look: [hx + 0.42, 1.22, -0.15], fov: 46, mode: "whip" },
    { t: B16.s10 + 1.15, pos: [hx + 0.02, 1.98, 3.98], look: [hx + 0.52, 1.22, -0.12], fov: 46, mode: "smooth" },
    // Smooth unbroken pull-back & side-angle glide to tragic wide shot as Cop Bernd pats Dietrich's shoulder!
    { t: B16.s10 + 1.55, pos: [hx + 0.06, 1.80, 4.42], look: [hx + 0.62, 1.15, -0.10], fov: 46, mode: "whip" },
    { t: B16.total_dur + 0.5, pos: [hx + 0.02, 1.78, 4.55], look: [hx + 0.64, 1.15, -0.10], fov: 46, mode: "smooth" },
  ];
  return { pose: evalCamTrack(t, keys), seq: 4 };
}

const Ep16Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot16(t);
  const hx = HOSPITAL_OFFSET_X;

  const tex = useMemo(() => createEp16Textures(), []);
  useEffect(() => () => tex.dispose(), [tex]);

  // Instantiate our brand-new standalone Ugly-Wonky Ricks cast!
  const rigs = useMemo(() => {
    return {
      hero: createUglyRicksRig(HERO_UGLY_CFG),
      copLead: createUglyRicksRig(COP_LEAD_CFG),
      copPartner: createUglyRicksRig(COP_PARTNER_CFG),
      surgeon: createUglyRicksRig(SURGEON_CFG),
      nurse: createUglyRicksRig(NURSE_CFG),
      bystanders: BYSTANDER_CFGS.map((c) => createUglyRicksRig(c)),
    };
  }, []);

  useEffect(() => {
    return () => {
      rigs.hero.dispose();
      rigs.copLead.dispose();
      rigs.copPartner.dispose();
      rigs.surgeon.dispose();
      rigs.nurse.dispose();
      rigs.bystanders.forEach((b) => b.dispose());
    };
  }, [rigs]);

  // Evaluate continuous 4-sequence camera FIRST!
  const { pose: camPose, seq } = getContinuousCameraPose16(t);
  const isHospital = seq === 3 || seq === 4;
  const surgicalLampOn = seq === 4 && t >= B16.s10;

  // Update dynamic EKG texture synchronously every frame (live pulse -> dead flatline right at lamp click!)
  tex.updateEkg(t, surgicalLampOn);

  // Golden sweet-spot Klaus lighting moods: crisp readable twilight night + clear dim-OR -> blazing bright OR jump!
  const isER = seq === 3;
  const isDimOR = seq === 4 && !surgicalLampOn;
  const mood: KlausMood = surgicalLampOn || isER ? "day_yard" : isDimOR ? "cold_shock" : "living_room";
  setKlausMood(mood);

  const bgHex = surgicalLampOn
    ? "#6ecfc6"
    : isER
      ? "#52a8a0"
      : isDimOR
        ? "#2d6060"
        : "#1d2b4f";
  useMemo(() => {
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, surgicalLampOn ? 0.008 : isHospital ? 0.012 : 0.015);
  }, [scene, bgHex, isHospital, surgicalLampOn]);

  applyCamPose(camera as THREE.PerspectiveCamera, camPose);
  const camPos = camera.position;

  // Deterministic lip-sync mouth driver & blinks
  const talkWave = Math.abs(Math.sin(t * 21.0) * 0.72 + Math.sin(t * 33.0) * 0.28);
  const blinkHero = (t % 3.1) > 2.98;
  const blinkCop = ((t + 1.2) % 2.8) > 2.68;

  // === CONTINUOUS WORLD & PROP STATE (100% DYNAMICALLY LOCKED TO B16!) ===
  const tCarAppear = B16.s02 + 0.38;
  const tGurneyMidWhip = B16.p10_start - 0.16;
  const policeCarVisible = seq === 2 || (seq === 1 && t >= tCarAppear);
  const policeCarX =
    seq === 1
      ? lerp(-7.2, 0.35, smooth((t - (tCarAppear + 0.12)) / 0.88))
      : 0.35;
  const crimeSceneVisible = seq === 2;

  // Continuous Dietrich step-back inside Sequence 2 -> shadow slides cleanly out of white chalk!
  const stepBackP = seq === 2 ? smooth((t - (B16.s06 + 0.22)) / 0.95) : 0;
  const heroStreetZ = -stepBackP * 0.84;
  const heroStreetX = seq === 2 ? lerp(0.0, 0.18, smooth((t - (B16.s07 + 0.15)) / 0.65)) : 0.0;

  // Street shadow stays glued to Dietrich's feet until mid-whip right onto the gurney!
  const gurneyPhaseP = seq === 2 ? smooth((t - tGurneyMidWhip) / Math.max(0.3, B16.s08 - tGurneyMidWhip)) : 0;
  const streetShadowVisible = seq === 1 || (seq === 2 && t < tGurneyMidWhip);

  // Floating "MORD" placard pops overhead in Sequence 1 then shrinks away smoothly on phone whip-orbit!
  const murderSignVisible = seq === 1 && t >= B16.p03_start - 0.08 && t < B16.s02 + 0.12;
  const murderSignScale = murderSignVisible
    ? t < B16.s02 - 0.14
      ? lerp(0.2, 1.0, smooth((t - (B16.p03_start - 0.08)) / 0.16))
      : lerp(1.0, 0.0, smooth((t - (B16.s02 - 0.14)) / 0.22))
    : 0;

  // Street gurney sits ready on the right during late Sequence 2 so the whip-pan sweeps straight onto it!
  const streetGurneyVisible = seq === 2 && t >= tGurneyMidWhip - 0.45;
  const streetGurneyPos: [number, number, number] = [2.90, 0, lerp(0.28, 1.25, gurneyPhaseP)];

  // ER Corridor gurney rushing forward under "NOTAUFNAHME" (Sequence 3)
  const erP = seq === 3 ? shotProgress16(t, "s08") : 0;
  const erGurneyZ = lerp(-2.1, 1.65, erP);
  const erDoorOpen = seq === 3 ? smooth(Math.min(1, erP * 2.4)) : 0;

  // Operating room shadow vanishes the exact instant surgical lamp clicks ON!
  const orShadowVisible = seq === 4 && !surgicalLampOn;

  // === CONTINUOUS CHARACTER POSES (ZERO TELEPORTING INSIDE ANY ONE-TAKE SEQUENCE!) ===
  let heroPose: UglyRigPose = { pos: [0, 0, 0], yaw: 0, visible: false };
  let copLeadPose: UglyRigPose = { pos: [-1, 0, 0], yaw: 0, visible: false };
  let copPartnerPose: UglyRigPose = { pos: [1, 0, 0], yaw: 0, visible: false };
  let surgeonPose: UglyRigPose = { pos: [hx, 0, 0], yaw: 0, visible: false };
  let nursePose: UglyRigPose = { pos: [hx - 1, 0, 0], yaw: 0, visible: false };

  let phoneVis = false;
  let phonePos: [number, number, number] = [0, 0, 0];
  let phoneRot: [number, number, number] = [0, 0, 0];
  let copNotepadVis = false;
  let copNotepadPos: [number, number, number] = [-0.82, 0.84, 0.56];
  let copNotepadRot: [number, number, number] = [-0.45, 0.45, 0.08];
  let nurseClipboardVis = false;

  if (seq === 1) {
    // Sequence 1: Dietrich stays continuously at (0,0,0), smoothly rotating from front -> phone look -> phone ear!
    const shocked = t >= B16.p02_end - 0.35;
    const isMurder = t >= B16.p03_start - 0.12 && t < B16.s02 - 0.02;
    const isPhoneLook = t >= B16.s02 - 0.02 && t < B16.s02 + 0.78;
    const isPhoneEar = t >= B16.s02 + 0.78;
    const turnToCar = smooth((t - (B16.s02 + 0.74)) / 0.32);

    heroPose = {
      pos: [0, 0, 0],
      yaw: lerp(0.08, Math.PI + 0.12, turnToCar),
      expr: isMurder ? "shock" : isPhoneLook ? "shock" : isPhoneEar ? "nervous" : shocked ? "awe_gasp" : "deadpan",
      lookX: isPhoneEar ? 0.35 : isPhoneLook ? -0.25 : 0,
      lookY: isMurder || isPhoneEar ? 0.0 : isPhoneLook ? -0.15 : -0.82,
      armPose: isMurder
        ? "shock_hands"
        : isPhoneLook
          ? "hold_phone_look"
          : isPhoneEar
            ? "hold_phone_ear"
            : shocked
              ? "hands_wide"
              : "idle",
      headTilt: isMurder ? -0.06 : 0.04,
      sweat: isMurder || isPhoneLook || isPhoneEar,
      blink: !isMurder && !isPhoneLook && blinkHero,
      showContactShadow: false,
      liveTime: t,
      visible: true,
    };

    if (isPhoneLook || isPhoneEar) {
      phoneVis = true;
      if (isPhoneLook) {
        phonePos = [-0.36, 1.22, 0.38];
        phoneRot = [0, -0.52, 0.04];
      } else {
        phonePos = [-0.18, 1.24, -0.08];
        phoneRot = [0, Math.PI + 0.3, 0.12];
      }
    }
  } else if (seq === 2) {
    // Sequence 2: Continuous Crime Scene (B16.s03 .. B16.s08)!
    const isCopTalk = t >= B16.s03 + 0.08 && t < B16.s05 - 0.04;
    const isFeetCheck = t >= B16.s05 - 0.04 && t < B16.s06;
    const isStepping = t >= B16.s06 && t < B16.s07;
    const isCopsShout = t >= B16.p09_start - 0.05 && t < tGurneyMidWhip;
    const isGurneyRush = t >= tGurneyMidWhip;

    const liftArc = isStepping ? Math.sin(stepBackP * Math.PI) : 0;
    // Cop Uwe smoothly stands up from kneeling while camera is tight on Cop Bernd/Dietrich!
    const uweKneel = 1.0 - smooth((t - (B16.s05 - 0.15)) / 0.85);

    if (!isGurneyRush) {
      heroPose = {
        pos: [heroStreetX, 0, heroStreetZ],
        yaw: isStepping ? 0.25 : 0.08,
        expr: isFeetCheck || t >= B16.s07 + 0.10 ? "shock" : isStepping ? "nervous" : "deadpan",
        lookX: t < B16.s04 ? -0.45 : 0,
        lookY: isFeetCheck || isStepping || t >= B16.s07 + 0.10 ? -0.68 : -0.35,
        armPose: isStepping || t >= B16.s07 + 0.10 ? "hands_wide" : "idle",
        stepLift: [liftArc * 0.28, 0],
        bodyLean: -liftArc * 0.08,
        sweat: isFeetCheck || t >= B16.s07 + 0.20,
        showContactShadow: false,
        liveTime: t,
        visible: true,
      };

      // Cop Bernd stays continuously at (-0.92, 0, 0.36), turning naturally from camera-facing CU to shocked reaction!
      copLeadPose = {
        pos: [-0.92, 0, 0.36],
        yaw: lerp(0.45, 0.65, smooth((t - B16.s07) / 0.6)),
        expr: isCopsShout ? "furious_shout" : t >= B16.s07 + 0.35 ? "shock" : isCopTalk ? "talking" : "deadpan",
        mouthOpen: isCopTalk || isCopsShout ? talkWave : 0,
        headTilt: isCopTalk ? -0.12 + Math.sin(t * 4.5) * 0.04 : 0,
        armPose: isCopsShout || t >= B16.s07 + 0.55 ? "hands_wide" : "hold_notepad",
        sweat: isCopsShout,
        blink: isCopTalk && blinkCop,
        liveTime: t,
        visible: true,
      };
      copNotepadVis = t < B16.s07 + 0.55;
      copNotepadPos = [-0.82, 0.84, 0.58];
      copNotepadRot = [-0.45, 0.45, 0.08];

      // Cop Uwe kneels drawing chalk, then steps back to (1.18, 0, -0.55) completely clear of the step-back camera sightline!
      copPartnerPose = {
        pos: [lerp(0.98, 1.18, 1 - uweKneel), 0, lerp(0.92, -0.55, 1 - uweKneel)],
        yaw: lerp(-1.35, -0.55, 1 - uweKneel),
        expr: isCopsShout ? "shock" : t >= B16.s07 + 0.55 ? "awe_gasp" : "deadpan",
        kneel: uweKneel * 0.92,
        armPose: uweKneel > 0.3 ? "kneel_chalk" : isCopsShout ? "shock_hands" : "point",
        liveTime: t,
        visible: true,
      };
    } else {
      // Final whip-pan right: Cops & Dietrich rushing the strapped flat shadow on the rolling street gurney!
      heroPose = {
        pos: [2.28, 0, streetGurneyPos[2] - 0.55],
        yaw: 0.45,
        expr: "shock",
        armPose: "hands_wide",
        walkPhase: gurneyPhaseP * 1.4,
        liveTime: t,
        visible: true,
      };
      copLeadPose = {
        pos: [2.22, 0, streetGurneyPos[2] + 0.16],
        yaw: 1.15,
        expr: "furious_shout",
        mouthOpen: talkWave,
        armPose: "push_gurney",
        walkPhase: gurneyPhaseP * 1.8,
        liveTime: t,
        visible: true,
      };
      copPartnerPose = {
        pos: [3.46, 0, streetGurneyPos[2] - 0.18],
        yaw: -1.1,
        expr: "angry_panic",
        armPose: "push_gurney",
        walkPhase: gurneyPhaseP * 1.8 + 0.4,
        liveTime: t,
        visible: true,
      };
    }
  } else if (seq === 3) {
    // Sequence 3: Rushing through Hospital "NOTAUFNAHME" swinging doors!
    const runPhase = erP * 3.2;
    const gWorldZ = 10.0 + erGurneyZ;
    copLeadPose = {
      pos: [hx - 0.68, 0, gWorldZ - 0.35],
      yaw: 0.08,
      expr: "furious_shout",
      mouthOpen: 0.7,
      armPose: "push_gurney",
      walkPhase: runPhase,
      liveTime: t,
      visible: true,
    };
    copPartnerPose = {
      pos: [hx + 0.68, 0, gWorldZ - 0.35],
      yaw: -0.08,
      expr: "angry_panic",
      armPose: "push_gurney",
      walkPhase: runPhase + 0.5,
      liveTime: t,
      visible: true,
    };
    heroPose = {
      pos: [hx, 0, gWorldZ - 1.18],
      yaw: 0,
      expr: "shock",
      armPose: "push_gurney",
      walkPhase: runPhase + 0.25,
      sweat: true,
      liveTime: t,
      visible: true,
    };
  } else {
    // Sequence 4: Unbroken Operating Room Finale (14.12s .. 18.73s) — smooth continuous transitions!
    const orP = shotProgress16(t, "s09");
    const reachUp = !surgicalLampOn && orP > 0.42;
    const postClick = smooth((t - B16.s10) / 0.45);
    const patMove = smooth((t - (B16.s10 + 1.15)) / 0.42);
    const patHand = t >= B16.s10 + 1.48;

    surgeonPose = {
      pos: [hx + lerp(0.18, -0.52, postClick), 0, lerp(-0.78, -0.95, postClick)],
      yaw: lerp(0.12, 0.28, postClick),
      expr: surgicalLampOn ? "sad_plead" : "deadpan",
      lookY: reachUp ? 0.55 : -0.45,
      armPose: reachUp ? "reach_lamp" : "idle",
      bodyLean: postClick * 0.08,
      liveTime: t,
      visible: true,
    };
    nursePose = {
      pos: [hx + lerp(-0.85, -1.32, postClick), 0, lerp(-1.05, -1.25, postClick)],
      yaw: 0.36,
      expr: surgicalLampOn ? "sad_plead" : "nervous",
      armPose: "hold_notepad",
      liveTime: t,
      visible: true,
    };
    // Keep Dietrich strictly OUTSIDE the operating table's right edge (x = hx + 0.99) with >= 0.25 m clearance!
    heroPose = {
      pos: [hx + 1.25, 0, 0.16],
      yaw: -1.48,
      expr: patHand ? "sad_plead" : surgicalLampOn ? "shock" : "nervous",
      lookY: -0.5,
      armPose: "idle",
      bodyLean: patMove * 0.08,
      headTilt: -patMove * 0.08,
      liveTime: t,
      visible: true,
    };
    copLeadPose = {
      pos: [hx + lerp(1.78, 1.62, patMove), 0, lerp(-0.10, 0.16, patMove)],
      yaw: lerp(-1.38, -1.55, patMove),
      expr: surgicalLampOn ? "sad_plead" : "deadpan",
      lookY: -0.35,
      armPose: patHand ? "pat_shoulder" : "idle",
      walkPhase: patMove > 0.05 && patMove < 0.95 ? patMove * 0.8 : 0,
      headTilt: patMove * 0.06,
      liveTime: t,
      visible: true,
    };
    nurseClipboardVis = true;
  }

  // Update main rigs synchronously!
  rigs.hero.update(heroPose, camPos);
  rigs.copLead.update(copLeadPose, camPos);
  rigs.copPartner.update(copPartnerPose, camPos);
  rigs.surgeon.update(surgeonPose, camPos);
  rigs.nurse.update(nursePose, camPos);

  // Bystanders behind police tape (Sequence 2)
  const bystanderSpots: Array<[number, number, number]> = [
    [-2.15, 0, -2.45],
    [1.35, 0, -2.35],
    [2.75, 0, -2.40],
  ];
  rigs.bystanders.forEach((b, i) => {
    const bp = bystanderSpots[i];
    b.update(
      {
        pos: bp,
        yaw: i === 0 ? 0.35 : -0.25,
        expr: t >= B16.s07 + 0.35 ? "shock" : "deadpan",
        armPose: t >= B16.p09_start - 0.1 && i === 1 ? "hands_wide" : "idle",
        liveTime: t + i * 0.7,
        visible: crimeSceneVisible,
      },
      camPos
    );
  });

  const nurseX = nursePose.pos[0];
  const nurseZ = nursePose.pos[2];

  return (
    <>
      {/* GOLDEN SWEET-SPOT LIGHTING: crisp twilight night with bright warm streetlamp island;
          clean readable dim-teal OR -> blazing sterile white flood when surgical lamp clicks ON! */}
      <hemisphereLight
        args={[
          surgicalLampOn ? "#f6fffd" : isER ? "#eafbf8" : isDimOR ? "#7abdb6" : "#6c8fe0",
          surgicalLampOn ? "#a4d0c6" : isER ? "#8eb8b0" : isDimOR ? "#486b68" : "#665648",
          surgicalLampOn ? 1.95 : isER ? 1.45 : isDimOR ? 0.82 : 0.80,
        ]}
      />
      <directionalLight
        position={isHospital ? [hx + 2.5, 6.5, 4.5] : [-3.5, 7.5, 4.2]}
        intensity={surgicalLampOn ? 2.55 : isER ? 1.52 : isDimOR ? 0.82 : 0.86}
        color={surgicalLampOn ? "#ffffff" : isER ? "#f8fffd" : isDimOR ? "#b6eae4" : "#acc6fa"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
      />

      {/* 3D Sets & Dynamic Gag Props */}
      <ShadowWorld
        tex={tex}
        t={t}
        policeCarX={policeCarX}
        policeCarVisible={policeCarVisible}
        crimeSceneVisible={crimeSceneVisible}
        streetShadowAnchor={[heroStreetX, heroStreetZ]}
        streetShadowVisible={streetShadowVisible}
        murderSignVisible={murderSignVisible}
        murderSignScale={murderSignScale}
        streetGurneyVisible={streetGurneyVisible}
        streetGurneyPos={streetGurneyPos}
        erGurneyZ={erGurneyZ}
        erDoorOpen={erDoorOpen}
        orShadowVisible={orShadowVisible}
        surgicalLampOn={surgicalLampOn}
      />

      {/* Brand-New Ugly-Wonky Ricks Characters */}
      <primitive object={rigs.hero.root} />
      <primitive object={rigs.copLead.root} />
      <primitive object={rigs.copPartner.root} />
      <primitive object={rigs.surgeon.root} />
      <primitive object={rigs.nurse.root} />
      {rigs.bystanders.map((b, i) => (
        <primitive key={i} object={b.root} />
      ))}

      {/* Held Props */}
      <HeldPhoneProp visible={phoneVis} pos={phonePos} rot={phoneRot} tex={tex.phonePolice} />
      <HeldNotepadProp visible={copNotepadVis} pos={copNotepadPos} rot={copNotepadRot} scale={0.85} />
      <HeldNotepadProp
        visible={nurseClipboardVis}
        pos={[nurseX + 0.11, 0.86, nurseZ + 0.21]}
        rot={[-0.45, 0.35, 0]}
        scale={0.95}
      />

      {/* ACES Filmic + Light Wrap Bloom + SMAA + Deterministic Grain (cInf=0 keeps tight close-ups razor-sharp!) */}
      <PostStack
        cInf={0}
        bloomIntensity={surgicalLampOn ? 0.28 : 0.30}
        grainSeed={frame}
      />
    </>
  );
};

export const Ep16DerSchatten: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shot = activeShot16(t);

  // Move German subtitles to top during foot/chalk macro tilt (s05) so shadow & shoes stay 100% clear!
  const subTop = shot === "s05";

  return (
    <AbsoluteFill style={{ backgroundColor: "#121526" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.26,
        }}
      >
        <Ep16Scene t={t} frame={frame} />
      </ThreeCanvas>

      {subtitles && (
        <Subtitles
          words={WORDS}
          maxWordsPerLine={3}
          maxChars={22}
          position={subTop ? "top" : "bottom"}
          uppercase={true}
        />
      )}

      <SafeZones mode={safeZone} />

      <Audio src={staticFile("audio/ep16-der-schatten.wav")} />
    </AbsoluteFill>
  );
};
