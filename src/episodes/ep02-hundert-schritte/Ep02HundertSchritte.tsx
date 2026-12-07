import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import {
  createAsphaltTextureFallback,
  createBunkerFloorPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createSidewalkPBR,
} from "../ep01-bunker/pbrLocal";
import { createLiveCharCard } from "../../engine/liveChar";
import type { DrawCharOpts } from "../../engine/modernChar";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep02-hundert-schritte/voice/words.json";
import {
  ELDER_CFG,
  FINN_CFG,
  FROZEN_GIRL_CFG,
  FROZEN_MAN_CFG,
  MAMA_CFG,
  MIA_CFG,
  OPA_CFG,
  POSTMAN_CFG,
  SNEEZE_NEIGHBOR_CFG,
  TOWN_RESIDENTS,
} from "./cast";
import { B2, createEp02Textures, paintShoeCounter } from "./screens";
import { Sneaker3D } from "./Sneaker3D";

export const EP02_FRAMES = B2.total_frames; // 3295 frames = 109.84s @ 30fps

const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(b - a, 1e-6));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Animated cel-outlined diamond kite with cross-spars + 6-segment waving ribbon tail & fluttering bows! */
const AnimatedKite: React.FC<{
  position: [number, number, number];
  t: number;
  stuck?: boolean;
  storm?: boolean;
  scale?: number;
}> = ({ position, t, stuck = false, storm = false, scale = 1 }) => {
  const windFreq = storm ? 22 : stuck ? 11 : 7.5;
  const amp = storm ? 0.34 : stuck ? 0.16 : 0.11;
  // When snagged on the water tower strut, pivot around top corner so it tugs & snaps against the beam!
  const bodyRotZ = stuck
    ? -0.48 + Math.sin(t * windFreq) * amp + Math.sin(t * (windFreq * 1.73)) * (amp * 0.45)
    : -0.35 + Math.sin(t * 4.2) * 0.16;
  const bodyRotY = stuck ? Math.sin(t * (windFreq * 0.85)) * (storm ? 0.42 : 0.22) : Math.sin(t * 3.6) * 0.18;
  const bobX = stuck ? Math.sin(t * (windFreq * 1.3)) * (storm ? 0.045 : 0.015) : Math.sin(t * 3.1) * 0.14;
  const bobY = stuck ? Math.cos(t * (windFreq * 1.1)) * (storm ? 0.04 : 0.015) : Math.sin(t * 5.2) * 0.2;

  // Compute 6-segment travelling-wave ribbon tail
  const segs = Array.from({ length: 6 }, (_, i) => {
    const phase = t * (windFreq * 1.15) - i * 0.85;
    const xOff = Math.sin(phase) * (storm ? 0.16 : 0.085) * (0.45 + i * 0.22) + (storm ? -i * 0.065 : 0);
    const yOff = -0.34 - i * 0.185;
    const rot = Math.cos(phase) * (storm ? 0.55 : 0.32) + (storm ? -0.35 : 0);
    return { xOff, yOff, rot, hasBow: i === 1 || i === 3 || i === 5 };
  });

  return (
    <group position={[position[0] + bobX, position[1] + bobY, position[2]]} scale={[scale, scale, scale]}>
      {/* Pivot near upper-left corner when snagged so it whips realistically around the steel strut! */}
      <group rotation={[0, bodyRotY, bodyRotZ]}>
        {/* Dark ink diamond border */}
        <mesh position={[0, -0.04, -0.008]} rotation={[0, 0, Math.PI / 4]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[0.50, 0.50]} />
          <meshBasicMaterial color="#1d1126" side={THREE.DoubleSide} />
        </mesh>
        {/* Main bright red-orange diamond sail */}
        <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 4]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[0.43, 0.43]} />
          <meshBasicMaterial color="#ff4f33" side={THREE.DoubleSide} />
        </mesh>
        {/* Bright sunny yellow inner diamond accent */}
        <mesh position={[0, -0.04, 0.006]} rotation={[0, 0, Math.PI / 4]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[0.21, 0.21]} />
          <meshBasicMaterial color="#ffd84d" side={THREE.DoubleSide} />
        </mesh>
        {/* Crisp dark cross-spars across kite sail */}
        <mesh position={[0, -0.04, 0.012]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[0.024, 0.56]} />
          <meshBasicMaterial color="#1d1126" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.04, 0.012]} onUpdate={(m) => m.layers.set(NOINK)}>
          <planeGeometry args={[0.56, 0.024]} />
          <meshBasicMaterial color="#1d1126" side={THREE.DoubleSide} />
        </mesh>

        {/* Articulated 6-segment waving string tail + fluttering yellow/cyan bow ties! */}
        {segs.map((sg, i) => (
          <group key={i} position={[sg.xOff, sg.yOff, 0.004]} rotation={[0, 0, sg.rot]}>
            <mesh onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.028, 0.21]} />
              <meshBasicMaterial color="#f5f7fa" side={THREE.DoubleSide} />
            </mesh>
            {sg.hasBow && (
              <mesh position={[0, 0, 0.006]} rotation={[0, 0, Math.sin(t * windFreq * 1.4 - i) * 0.4]} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.17, 0.068]} />
                <meshBasicMaterial color={i === 3 ? "#5ce1e6" : "#ffd84d"} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
};

const RAIN_DROPS = Array.from({ length: 84 }, (_, i) => ({
  x: (((i * 73) % 100) / 100 - 0.5) * 11.0,
  y0: (((i * 41) % 100) / 100) * 7.2,
  z: -6.0 + (((i * 29) % 100) / 100) * 9.5,
  sp: 5.8 + (i % 4) * 1.4,
  len: 0.36 + (i % 3) * 0.14,
}));

const FROST_SPECKS = Array.from({ length: 26 }, (_, i) => ({
  x: (((i * 61) % 100) / 100 - 0.5) * 1.9,
  y: 0.35 + (((i * 37) % 100) / 100) * 1.7,
  z: 0.24 + (i % 3) * 0.08,
  s: 0.018 + (i % 3) * 0.013,
}));

type WorldId =
  | "suburb_day"
  | "classroom"
  | "night_suburb"
  | "living_room"
  | "flood_flashback"
  | "kitchen_window"
  | "candy_shop"
  | "hallway_shock"
  | "bridge_storm"
  | "opa_porch";

function worldAt(t: number): WorldId {
  if (t < B2.classroom) return "suburb_day";
  if (t < B2.wagon) return "classroom";
  if (t < B2.opa_story) return "night_suburb";
  // Act 3: Opa sofa (30.65..32.20) -> Flood flashback (32.20..34.48) -> Skeptical Finn & window POV (34.48..37.07)
  //        -> 3-Time-of-Day Postman + 100 shoe (37.07..41.35) -> Shocked Finn (41.35..42.57) -> Kitchen window (42.57..44.57)
  if (t < B2.opa_story + 1.55) return "living_room";
  if (t < B2.didnt_believe) return "flood_flashback";
  if (t < B2.postman) return "living_room";
  if (t < 41.35) return "suburb_day";
  if (t < B2.mom_special) return "living_room";
  if (t < B2.candy_shop) return "kitchen_window";
  // Act 4: Candy shop (#29-#33: 44.57..49.35) -> Carry home 3-shot & top-down 100 (#34-#37: 49.35..53.18)
  //        -> Hallway two-shot & WIE?! punch-in (#38-#39: 53.18..55.34) -> Extreme macro 100 (#40: 55.34..55.82)
  if (t < 49.35) return "candy_shop";
  if (t < 53.18) return "suburb_day";
  if (t < 55.34) return "hallway_shock";
  if (t < B2.mia_bridge) return "suburb_day";
  // Act 5: Mia sunny street kite chase & road crossing (#41-#42: 55.82..58.55) -> Bridge, Water Tower & Storm (#43-#49: 58.55..73.17)
  if (t < 58.55) return "suburb_day";
  // Act 6: Epiphany (#50: 73.17..74.05) -> 3 Sepia Flashbacks: Postman 100 (#51: 74.05..74.83), Mama Carry (#52: 74.83..75.52), Opa Sofa (#53: 75.52..76.50)
  if (t >= 74.05 && t < 75.52) return "suburb_day";
  if (t >= 75.52 && t < B2.run_start) return "living_room";
  if (t < B2.opa_door) return "bridge_storm";
  return "opa_porch";
}

const Ep02World: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const t = frame / fps;
  const world = worldAt(t);

  const pbr = useMemo(() => {
    const sidewalk = createSidewalkPBR(14, 2);
    const asphalt = createAsphaltTextureFallback();
    const wetFloor = createBunkerFloorPBR(6, 12);
    const glowWarm = createGlowSpriteTexture("rgba(255, 224, 150, 0.9)", "rgba(255, 165, 65, 0.35)", "rgba(255, 140, 40, 0.05)");
    const glowIce = createGlowSpriteTexture("rgba(180, 240, 255, 0.92)", "rgba(80, 195, 255, 0.38)", "rgba(50, 160, 240, 0.06)");
    const glowWhite = createGlowSpriteTexture("rgba(255, 255, 255, 0.95)", "rgba(210, 235, 255, 0.3)", "rgba(180, 220, 255, 0.04)");
    const shadowTex = createContactShadowTexture();
    return { sidewalk, asphalt, wetFloor, glowWarm, glowIce, glowWhite, shadowTex };
  }, []);

  const epTex = useMemo(() => createEp02Textures(), []);
  useEffect(() => () => epTex.dispose(), [epTex]);

  // Synchronize glowing LED sneaker counter value & color to exact spoken beat!
  if (t < 0.55) {
    paintShoeCounter(epTex.shoeCounter, "100", "#5af5b8");
  } else if (t < B2.freeze_rule) {
    paintShoeCounter(epTex.shoeCounter, "99", "#5af5b8");
  } else if (t < 5.05) {
    // Shot #04 mid-stride before hitting 0!
    paintShoeCounter(epTex.shoeCounter, "1", "#5af5b8");
  } else if (t < B2.school_walk) {
    paintShoeCounter(epTex.shoeCounter, "0", "#ff4742");
  } else if (t < 12.60) {
    paintShoeCounter(epTex.shoeCounter, "94", "#62f4ff");
  } else if (t < B2.count_92) {
    paintShoeCounter(epTex.shoeCounter, "93", "#62f4ff");
  } else if (t < B2.shoes_off) {
    paintShoeCounter(epTex.shoeCounter, "92", "#62f4ff");
  } else if (t < B2.opa_story) {
    paintShoeCounter(epTex.shoeCounter, "0", "#ff4742");
  } else if (t < B2.candy_shop) {
    paintShoeCounter(epTex.shoeCounter, "100", "#5af5b8");
  } else if (t < 48.03) {
    paintShoeCounter(epTex.shoeCounter, "0", "#ff4742");
  } else if (t < B2.mia_bridge) {
    paintShoeCounter(epTex.shoeCounter, "100", "#5af5b8");
  } else if (t < 64.60) {
    // Shot #46: Mia's sneaker ticks 1 -> 0!
    paintShoeCounter(epTex.shoeCounter, "1", "#5af5b8");
  } else if (t < B2.twelve_left) {
    paintShoeCounter(epTex.shoeCounter, "0", "#ff4742");
  } else if (t >= 74.05 && t < 74.83) {
    paintShoeCounter(epTex.shoeCounter, "100", "#5af5b8");
  } else {
    paintShoeCounter(epTex.shoeCounter, "12", "#4df5b0");
  }

  // Persistent live character cards
  const cards = useMemo(() => {
    const finn = createLiveCharCard(FINN_CFG, 0.24);
    const opa = createLiveCharCard(OPA_CFG, 0.24);
    const mama = createLiveCharCard(MAMA_CFG, 0.24);
    const mia = createLiveCharCard(MIA_CFG, 0.24);
    const postman = createLiveCharCard(POSTMAN_CFG, 0.24);
    const sneeze = createLiveCharCard(SNEEZE_NEIGHBOR_CFG, 0.24);
    const elder = createLiveCharCard(ELDER_CFG, 0.24);
    const frozenGirl = createLiveCharCard(FROZEN_GIRL_CFG, 0.24);
    const frozenMan = createLiveCharCard(FROZEN_MAN_CFG, 0.24);
    const puller = createLiveCharCard(TOWN_RESIDENTS[1], 0.24);
    const town = TOWN_RESIDENTS.map((cfg) => createLiveCharCard(cfg, 0.24));
    return { finn, opa, mama, mia, postman, sneeze, elder, frozenGirl, frozenMan, puller, town };
  }, []);

  useEffect(() => {
    return () => {
      cards.finn.dispose();
      cards.opa.dispose();
      cards.mama.dispose();
      cards.mia.dispose();
      cards.postman.dispose();
      cards.sneeze.dispose();
      cards.elder.dispose();
      cards.frozenGirl.dispose();
      cards.frozenMan.dispose();
      cards.puller.dispose();
      cards.town.forEach((c) => c.dispose());
    };
  }, [cards]);

  // ================================================================ Dynamic Character Animation
  const blink = frame % 64 >= 60;
  const walkSlow = (t * 1.55) % 1;
  const runFast = (t * 3.2) % 1;
  const isCarryMom = t >= 49.35 && t < B2.mom_counter;
  const isFlashbackPostman = t >= 74.05 && t < 74.83;
  const isFlashbackMom = t >= 74.83 && t < 75.52;
  const isFlashbackOpa = t >= 75.52 && t < B2.run_start;
  const isSepiaSuburb = isFlashbackPostman || isFlashbackMom;

  const finnOpts: DrawCharOpts = (() => {
    if (world === "suburb_day") {
      if (isCarryMom || isFlashbackMom) {
        return { view: "front", expr: "nervous", armPose: "hips", sweat: false, headTilt: -0.06, lookX: -0.3 };
      }
      if (t >= 1.15 && t < 2.00) {
        // Shot #02: Walking right in TRUE SIDE PROFILE past wooden park bench!
        return { view: "profile", facing: 1, expr: "nervous", armPose: "idle", walkPhase: walkSlow };
      }
      if (t < B2.school_walk) {
        // Shot #03: Standing cautiously conserving steps (NO walking in place!)
        return { view: "front", expr: "neutral", armPose: "hips", walkPhase: 0, blink, breath: Math.sin(t * 2.4) * 0.25 };
      }
      // Shots #07 & #09: Tight anxious close-ups counting every step (93..92) with sweat drop!
      return {
        view: "front", expr: "nervous", armPose: "hips", sweat: true,
        walkPhase: 0, lookY: 0.15, headTilt: Math.sin(t * 3.0) * 0.03, breath: Math.sin(t * 3.5) * 0.35,
      };
    }
    if (world === "classroom") {
      return { view: "front", expr: "nervous", armPose: "idle", blink };
    }
    if (world === "night_suburb") {
      if (t >= 29.25) {
        // Shot #18 ("Wir haben es probiert."): Finn grimacing > < with clenched teeth as Mama yanks his frozen feet!
        return {
          view: "front", expr: "relieved_squeeze", armPose: "hips",
          walkPhase: 0, sweat: true, headTilt: Math.sin(t * 28) * 0.04,
        };
      }
      // Shot #15: Finn standing in TRUE side profile facing LEFT watching the frozen sneezing neighbor!
      return {
        view: "profile", facing: -1, expr: t >= 24.85 ? "happy_relief" : "nervous",
        armPose: "hips", walkPhase: 0, blink,
      };
    }
    if (world === "living_room") {
      if (t < B2.didnt_believe) return { view: "back", armPose: "idle", breath: Math.sin(t * 2) * 0.25 };
      if (t >= 41.35) {
        // Shot #27 ("immer 100."): Giant wide-eyed O-mouth SHOCK reacting to Postman's 100!
        return { view: "front", expr: "shock", armPose: "hips", sweat: false, breath: Math.sin(t * 4) * 0.3 };
      }
      // Shot #21 ("Ich glaubte ihm nicht…"): Skeptical half-lidded squint!
      return { view: "front", expr: "suspicious", armPose: "hips", headTilt: 0.03 };
    }
    if (world === "candy_shop") {
      if (t < 46.85) {
        // Shot #29: Rear view looking at candy pedestal
        return { view: "back", armPose: "hips", breath: Math.sin(t * 2.5) * 0.3 };
      }
      if (t < B2.mom_carries) {
        // Shot #31: Tight anxious front close-up frozen in candy shop!
        return { view: "front", expr: "nervous", armPose: "hips", sweat: true, breath: Math.sin(t * 4) * 0.35 };
      }
      if (t < 48.72) {
        // Shot #32: Relieved happy Finn in foreground as Mama runs through doorway!
        return { view: "front", expr: "happy_relief", armPose: "hips", breath: Math.sin(t * 5) * 0.4 };
      }
      // Shot #33: Side two-shot — Finn facing LEFT as Mama reaches out to lift him!
      return { view: "profile", facing: -1, expr: "happy_relief", armPose: "idle", breath: Math.sin(t * 4) * 0.3 };
    }
    if (world === "hallway_shock") {
      // Shot #38 (medium bewildered) -> Shot #39 (ULTRA-TIGHT BUG-EYED SHOCK "Wie?!")
      return {
        view: "profile",
        facing: 1,
        expr: t >= 54.68 ? "shock" : "nervous",
        armPose: "idle",
        sweat: t >= 54.68,
      };
    }
    if (world === "bridge_storm") {
      if (t < B2.flashback) {
        // Shot #49b: Worried thinking Finn in rain
        return { view: "front", expr: "nervous", armPose: "hips", sweat: true, breath: Math.sin(t * 4) * 0.4 };
      }
      if (t < 74.05) {
        // Shot #50: EPIPHANY FACE! Eyes light up -> smile blooms warmly -> triumphant nod & hand lift!
        const p50 = clamp01((t - B2.flashback) / (74.05 - B2.flashback));
        const bloom = smoothstep(0.18, 0.85, p50);
        return {
          view: "front",
          expr: p50 < 0.22 ? "neutral" : "happy_relief",
          armPose: "raise_right",
          armOffsetR: [lerp(-24, 12, bloom), lerp(68, -14, bloom)],
          armOffsetL: [lerp(8, -10, p50), lerp(10, -8, p50)],
          mouthOpen: lerp(0.12, 0.96, bloom),
          headTilt: lerp(-0.07, 0.085, smoothstep(0.05, 0.85, p50)),
          headShiftX: lerp(-0.28, 0.24, p50),
          bodyLean: lerp(-0.03, 0.035, p50),
          squash: Math.sin(p50 * Math.PI) * 0.045,
          lookX: lerp(-0.22, 0.12, p50),
          lookY: lerp(-0.18, 0.04, p50),
          sweat: false,
          breath: Math.sin(t * 3.8) * 0.35,
        };
      }
      if (t < 80.15) {
        // Shot #55: Leaning forward sprinting right across rain-soaked wooden bridge!
        return { view: "profile", facing: 1, expr: "suspicious", armPose: "idle", walkPhase: runFast, bodyLean: 0.16 };
      }
      if (t < 84.85) {
        // Shot #58a: Tight front heroic determined sprint in pouring rain!
        return { view: "front", expr: "suspicious", armPose: "idle", walkPhase: runFast, breath: Math.sin(t * 7) * 0.45 };
      }
      if (t < B2.carry_mia) {
        // Shot #58b: Over-shoulder POV seeing tiny Mia waiting under water tower!
        return { view: "back", armPose: "idle", breath: Math.sin(t * 5) * 0.4 };
      }
      if (t < 88.85) {
        // Shot #59: Tight side-3/4 hoist — Finn bending forward gritting teeth as Mia climbs onto his back!
        const p59 = clamp01((t - B2.carry_mia) / (88.85 - B2.carry_mia));
        return {
          view: "profile",
          facing: 1,
          expr: "relieved_squeeze",
          armPose: "hips",
          bodyLean: lerp(0.26, 0.16, p59),
          squash: -0.04 + p59 * 0.06,
          headTilt: lerp(-0.05, 0.04, p59),
          sweat: true,
        };
      }
      // Shot #60: Wide rain sprint home carrying smiling Mia piggyback!
      return {
        view: "profile", facing: 1, expr: "suspicious", armPose: "idle",
        walkPhase: runFast, bodyLean: 0.18,
      };
    }
    // opa_porch (Act 7 Shots #61-#71 — restrained 1-2 purposeful movements per shot!)
    if (t < B2.opa_looks_12) return { view: "back", armPose: "hips", breath: Math.sin(t * 1.8) * 0.15 };
    if (t < B2.notice_opa) return { view: "back", armPose: "hips" };
    if (t < B2.opa_shoes) {
      // Shot #65 ("Doch plötzlich sehe ich es."): ONLY 2 subtle movements — eyes glancing down + tiny puzzled head tilt!
      const p65 = clamp01((t - B2.notice_opa) / (B2.opa_shoes - B2.notice_opa));
      return {
        view: "front",
        expr: "nervous",
        armPose: "hips",
        lookY: lerp(0.22, 0.65, smoothstep(0.1, 0.85, p65)),
        lookX: lerp(0.10, -0.08, p65),
        headTilt: lerp(0.0, -0.038, smoothstep(0.15, 0.9, p65)),
      };
    }
    if (t < 102.00) {
      return { view: "front", expr: "nervous", armPose: "hips", lookY: 0.62, headTilt: -0.035 };
    }
    if (t < B2.opa_leans) {
      // Shot #68 ("Und er hatte nie einen."): ONLY 1-2 subtle movements — tiny recoil settle + trembling shock eyes/gasp!
      const p68 = clamp01((t - 102.00) / (B2.opa_leans - 102.00));
      return {
        view: "front",
        expr: "shock",
        armPose: "idle",
        headTilt: lerp(-0.025, 0.015, smoothstep(0.0, 0.65, p68)),
        sweat: false,
      };
    }
    // Foreground back-of-head during #69 whisper
    return { view: "back", armPose: "idle" };
  })();
  cards.finn.update({ ...finnOpts, liveTime: t, liveSeed: 0 });

  // Opa animation (restrained & grounded: 1-2 purposeful subtle movements per shot, calm arms at sides in Act 7!)
  const pOpaFb = isFlashbackOpa ? clamp01((t - 75.52) / (B2.run_start - 75.52)) : 0;
  const opaFbBloom = smoothstep(0.14, 0.84, pOpaFb);
  const isShot63 = world === "opa_porch" && t >= 93.24 && t < B2.opa_10000;
  const p63 = isShot63 ? clamp01((t - 93.24) / (B2.opa_10000 - 93.24)) : 0;
  const isShot64 = world === "opa_porch" && t >= B2.opa_10000 && t < B2.notice_opa;
  const p64 = isShot64 ? clamp01((t - B2.opa_10000) / (B2.notice_opa - B2.opa_10000)) : 0;
  const isShot69 = world === "opa_porch" && t >= B2.opa_leans && t < B2.final_whisper;
  const p69 = isShot69 ? clamp01((t - B2.opa_leans) / (B2.final_whisper - B2.opa_leans)) : 0;
  const isShot70 = world === "opa_porch" && t >= B2.final_whisper;
  const p70 = isShot70 ? clamp01((t - B2.final_whisper) / (109.10 - B2.final_whisper)) : 0;

  cards.opa.update({
    view: world === "flood_flashback" ? "profile" : "front",
    facing: 1,
    expr:
      world === "flood_flashback"
        ? "nervous"
        : isFlashbackOpa
          ? pOpaFb < 0.14
            ? "neutral"
            : "happy_relief"
          : isShot70
            ? t < 108.82
              ? "talking"
              : "neutral"
            : isShot69
              ? "neutral"
              : isShot63
                ? p63 < 0.18
                  ? "neutral"
                  : "happy_relief"
                : t >= B2.opa_door
                  ? "happy_relief"
                  : "talking",
    armPose: isFlashbackOpa ? "plead" : world === "living_room" ? "hips" : "idle",
    armOffsetL: isFlashbackOpa ? [lerp(-14, 8, opaFbBloom), lerp(18, -12, opaFbBloom)] : [0, 0],
    armOffsetR: isFlashbackOpa ? [lerp(14, -8, opaFbBloom), lerp(16, -12, opaFbBloom)] : [0, 0],
    mouthOpen: isFlashbackOpa
      ? lerp(0.14, 0.92, opaFbBloom)
      : isShot63
        ? lerp(0.16, 0.80, smoothstep(0.18, 0.88, p63))
        : isShot64
          ? 0.28 + 0.44 * Math.abs(Math.sin(t * 7.5))
          : isShot70
            ? 0.18 + 0.42 * Math.abs(Math.sin(t * 9.5))
            : 0.48,
    blink: isFlashbackOpa ? pOpaFb < 0.10 : false,
    breath: 0,
    headTilt: isFlashbackOpa
      ? lerp(-0.045, 0.05, smoothstep(0.08, 0.85, pOpaFb))
      : isShot63
        ? lerp(-0.02, 0.032, smoothstep(0.1, 0.88, p63))
        : isShot64
          ? Math.sin(p64 * Math.PI) * 0.035
          : isShot69
            ? lerp(0.0, 0.035, p69)
            : isShot70
              ? lerp(0.0, 0.042, p70)
              : 0,
    headShiftX: 0,
    bodyLean: isShot69 ? lerp(0.0, 0.055, p69) : 0,
    squash: 0,
    // In #69 & #70 eerie stare: omit automatic blink by keeping calm liveTime ONLY outside the eerie locked stare, or keep ultra-calm liveTime everywhere!
    liveTime: isShot69 || isShot70 ? undefined : t,
    liveSeed: 1.4,
  });

  // Mama animation
  if (world === "night_suburb" && t >= 29.25) {
    // Shot #18 ("Wir haben es probiert."): Mama bent forward straining & yanking Finn's frozen legs!
    cards.mama.update({
      view: "profile",
      facing: 1,
      expr: "relieved_squeeze",
      armPose: "plead",
      bodyLean: 0.34,
      armOffsetL: [14, 72],
      armOffsetR: [18, 68],
      liveTime: t,
      liveSeed: 2.8,
    });
  } else if (world === "candy_shop" && t >= 48.72) {
    // Shot #33: Mama leaning forward in profile reaching BOTH arms out to pick Finn up!
    cards.mama.update({
      view: "profile",
      facing: 1,
      expr: "happy_relief",
      armPose: "plead",
      bodyLean: 0.14,
      armOffsetL: [24, 34],
      armOffsetR: [28, 30],
      liveTime: t,
      liveSeed: 2.8,
    });
  } else {
    cards.mama.update({
      view: world === "hallway_shock" || isCarryMom || isFlashbackMom ? "profile" : "front",
      facing: 1,
      expr: world === "candy_shop" ? "happy_relief" : world === "kitchen_window" ? "talking" : "happy_relief",
      armPose: isCarryMom || isFlashbackMom ? "plead" : world === "candy_shop" ? "plead" : "hips",
      walkPhase: isCarryMom || isFlashbackMom || (world === "candy_shop" && t >= B2.mom_carries && t < 48.72) ? runFast : 0,
      mouthOpen: 0.3 + 0.5 * Math.abs(Math.sin(t * 12)),
      blink: frame % 69 >= 65,
      liveTime: t,
      liveSeed: 2.8,
    });
  }

  // Mia animation (frozen rigidly in #47 while her terrified eyes dart; back-of-head in Act 7 #61/#64/#69; fully alive everywhere else!)
  const miaFrozenStatue = t >= B2.mia_zero && t < B2.carry_mia;
  const miaBackPorch = world === "opa_porch";
  cards.mia.update({
    view: miaBackPorch
      ? "back"
      : t >= B2.mia_bridge && t < 57.35
        ? "profile"
        : t >= 57.35 && t < 58.55
          ? "back"
          : t >= 58.55 && t < 59.70
            ? "profile"
            : t >= 59.70 && t < B2.storm_tower
              ? "back"
              : "front",
    facing: 1,
    expr:
      t >= B2.carry_mia
        ? "happy_relief"
        : t >= B2.mia_zero
          ? "shock"
          : t >= B2.storm_tower
            ? "nervous"
            : "happy_relief",
    armPose: miaFrozenStatue ? "hips" : t < 59.70 ? "raise_right" : "idle",
    walkPhase: t >= B2.mia_bridge && t < 59.70 ? runFast : 0,
    sweat: miaFrozenStatue,
    lookX: miaFrozenStatue ? Math.sin(t * 9.5) * 0.28 : 0,
    lookY: miaFrozenStatue ? Math.cos(t * 7.2) * 0.16 : 0,
    liveTime: miaFrozenStatue ? undefined : t,
    liveSeed: 4.1,
  });

  cards.postman.update({
    view: "profile", facing: 1, expr: "happy_relief", armPose: "idle",
    walkPhase: (t * 2.2) % 1, blink: frame % 73 >= 69, liveTime: t, liveSeed: 5.5,
  });
  cards.sneeze.update({ view: "front", expr: "relieved_squeeze", armPose: "hips", headTilt: -0.04 });
  cards.elder.update({ view: "front", expr: "happy_relief", armPose: "hips", blink: frame % 81 >= 77, liveTime: t, liveSeed: 6.9 });
  cards.frozenGirl.update({ view: "front", expr: "nervous", armPose: "idle", walkPhase: 0 });
  cards.frozenMan.update({ view: "front", expr: "nervous", armPose: "hips", sweat: true, walkPhase: 0 });
  cards.puller.update({
    view: "profile", facing: 1, expr: "neutral", armPose: "plead",
    walkPhase: walkSlow, bodyLean: 0.14, liveTime: t, liveSeed: 8.2,
  });
  cards.town.forEach((c, idx) => {
    const frozen = world === "night_suburb" && t >= B2.night_street;
    c.update({
      view: world === "bridge_storm" ? "profile" : "front",
      facing: 1,
      expr: world === "bridge_storm" ? "shock" : frozen ? "nervous" : idx % 2 === 0 ? "neutral" : "suspicious",
      armPose: frozen ? "hips" : "idle",
      blink: !frozen && (frame + idx * 17) % 72 >= 68,
      liveTime: frozen ? undefined : t,
      liveSeed: 10 + idx * 1.9,
    });
  });

  // ================================================================ Shared PBR Materials
  const mats = useMemo(() => {
    return {
      sidewalk: new THREE.MeshStandardMaterial({ map: pbr.sidewalk, roughness: 0.88, metalness: 0.04 }),
      asphalt: new THREE.MeshStandardMaterial({ map: pbr.asphalt, roughness: 0.9, metalness: 0.05 }),
      dayAsphalt: new THREE.MeshStandardMaterial({ map: epTex.dayAsphalt, roughness: 0.88, metalness: 0.04 }),
      wetAsphalt: new THREE.MeshStandardMaterial({ map: pbr.wetFloor.map, roughnessMap: pbr.wetFloor.roughnessMap, roughness: 0.25, metalness: 0.45, color: "#2b384a" }),
      grass: new THREE.MeshStandardMaterial({ map: epTex.grassTex, roughness: 0.92 }),
      stormGrass: new THREE.MeshStandardMaterial({ map: epTex.grassTex, roughness: 0.85, color: "#32663c" }),
      houseSiding: new THREE.MeshStandardMaterial({ map: epTex.houseSiding, roughness: 0.82 }),
      greySiding: new THREE.MeshStandardMaterial({ map: epTex.greySiding, roughness: 0.85 }),
      brickSchool: new THREE.MeshStandardMaterial({ map: epTex.brickSchool, roughness: 0.84 }),
      floating94: new THREE.MeshBasicMaterial({ map: epTex.floating94, transparent: true, alphaTest: 0.05, toneMapped: false }),
      terracottaWall: new THREE.MeshStandardMaterial({ color: "#9c472e", roughness: 0.86 }),
      porchWood: new THREE.MeshStandardMaterial({ map: epTex.porchWood, roughness: 0.68 }),
      hallwayPlanks: new THREE.MeshStandardMaterial({ map: epTex.hallwayPlanks, roughness: 0.62 }),
      hallwayWall: new THREE.MeshStandardMaterial({ color: "#685c4e", roughness: 0.86 }),
      doorTrim: new THREE.MeshStandardMaterial({ color: "#dbc8a6", roughness: 0.72 }),
      candyFloor: new THREE.MeshStandardMaterial({ map: epTex.candyFloor, roughness: 0.55 }),
      candyWall: new THREE.MeshStandardMaterial({ color: "#e8cbd6", roughness: 0.78 }),
      roof: new THREE.MeshStandardMaterial({ color: "#7a3b2e", roughness: 0.82 }),
      fenceWhite: new THREE.MeshStandardMaterial({ color: "#f0f2f5", roughness: 0.72 }),
      treeGreen: new THREE.MeshStandardMaterial({ color: "#358f42", roughness: 0.84 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#5e402b", roughness: 0.9 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: "#1c2430", roughness: 0.45, metalness: 0.58 }),
      towerTank: new THREE.MeshStandardMaterial({ color: "#1f4754", roughness: 0.52, metalness: 0.52 }),
      woodWarm: new THREE.MeshStandardMaterial({ color: "#9c6b3d", roughness: 0.75 }),
      woodDesk: new THREE.MeshStandardMaterial({ color: "#c29258", roughness: 0.72 }),
      wagonWood: new THREE.MeshStandardMaterial({ color: "#8f6124", roughness: 0.78 }),
      waterMat: new THREE.MeshStandardMaterial({ color: "#2c74b3", roughness: 0.18, metalness: 0.35 }),
      floodWater: new THREE.MeshStandardMaterial({ color: "#687078", roughness: 0.25, metalness: 0.35 }),
      roomWall: new THREE.MeshStandardMaterial({ color: "#a36e3b", roughness: 0.86 }),
      sofaRed: new THREE.MeshStandardMaterial({ color: "#7a2328", roughness: 0.86 }),
      counterMat: new THREE.MeshStandardMaterial({ color: "#b5a694", roughness: 0.75 }),
      windowGlow: new THREE.MeshBasicMaterial({ map: epTex.windowGlowTex, toneMapped: false }),
      windowDay: new THREE.MeshStandardMaterial({ map: epTex.windowDayTex, roughness: 0.22, metalness: 0.18 }),
      windowFlood: new THREE.MeshStandardMaterial({ map: epTex.windowFloodTex, roughness: 0.55 }),
      lampGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.8, 1.15), toneMapped: false }),
      kiteMat: new THREE.MeshBasicMaterial({ color: "#ff5c38" }),
      rainMat: new THREE.MeshBasicMaterial({ color: "#b5d6f5", transparent: true, opacity: 0.6, depthWrite: false }),
      lightningMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 3.2, 3.6), toneMapped: false }),
      frostMat: new THREE.MeshBasicMaterial({ color: "#dcf5ff", transparent: true, opacity: 0.85, depthWrite: false }),
      shadowMat: new THREE.MeshBasicMaterial({ map: pbr.shadowTex, transparent: true, depthWrite: false }),
      glowWarm: new THREE.SpriteMaterial({ map: pbr.glowWarm, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.65 }),
      glowIce: new THREE.SpriteMaterial({ map: pbr.glowIce, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }),
    };
  }, [pbr, epTex]);

  const isStorm = world === "bridge_storm" && t >= B2.storm_tower;
  const lightningPulse =
    isStorm &&
    ((t >= B2.storm_tower + 0.75 && t <= B2.storm_tower + 1.05) ||
      (t >= B2.mia_frozen + 0.35 && t <= B2.mia_frozen + 0.65) ||
      (t >= B2.run_100 - 0.1 && t <= B2.run_100 + 0.16))
      ? 1.0
      : 0.0;

  // ================================================================ Camera Choreography (ALL 44 REFERENCE SHOTS!)
  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK);

  let pos: [number, number, number] = [0, 1.6, 6];
  let look: [number, number, number] = [0, 1.5, 0];
  let fov = 44;
  let dofFocus = 4.5;
  let dofCInf = 2.5;

  if (world === "suburb_day") {
    if (t < 1.15) {
      // Shot #01 (0.00-1.15s): Ground-level macro on yellow sneaker ticking 100 -> 99!
      const p = clamp01(t / 1.15);
      pos = [6.28 + lerp(-0.1, 0.1, p), 0.72, lerp(2.42, 2.22, p)];
      look = [6.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.58;
      dofCInf = 2.4;
    } else if (t < 2.00) {
      // Shot #02 (1.15-2.00s): Eye-level tracking shot of Finn walking right in side profile past wooden park bench!
      const p = clamp01((t - 1.15) / 0.85);
      const bx = lerp(-6.1, -5.0, p);
      pos = [bx + 0.05, 1.24, 1.02];
      look = [bx + 0.08, 1.18, -1.5];
      fov = 41;
      dofFocus = 2.52;
      dofCInf = 3.0;
    } else if (t < B2.freeze_rule) {
      // Shot #03 (2.00-3.52s): Wide high-angle sunlit neighborhood street with house, porch, streetlight, fence & dashed road!
      const p = clamp01((t - 2.00) / (B2.freeze_rule - 2.00));
      pos = [lerp(-3.8, -3.0, p), 2.85, lerp(6.9, 6.2, p)];
      look = [lerp(0.6, 1.0, p), 1.45, -3.4];
      fov = 48;
      dofFocus = 8.4;
      dofCInf = 0.6;
    } else if (t < 5.48) {
      // Shot #04 (3.52-5.48s): Low close-up on purple/magenta sneaker MID-STRIDE floating above shadow & snapping down at 1 -> 0!
      const p = clamp01((t - B2.freeze_rule) / (5.48 - B2.freeze_rule));
      pos = [5.98 + lerp(0.08, -0.06, p), 0.72, lerp(2.72, 2.48, p)];
      look = [5.95, 0.42, -0.35];
      fov = 42;
      dofFocus = 2.85;
      dofCInf = 2.0;
    } else if (t < B2.school_walk) {
      // Shot #05 (5.48-8.23s): Medium-close front shot of FROZEN PURPLE GIRL rigid on sidewalk beneath hanging green tree canopy!
      const p = clamp01((t - 5.48) / (B2.school_walk - 5.48));
      pos = [12.0, 1.38, lerp(1.08, 0.78, p)];
      look = [12.0, 1.28, -1.5];
      fov = 40;
      dofFocus = pos[2] - -1.5;
      dofCInf = 4.5;
    } else if (t < B2.count_steps) {
      // Shot #06 (8.23-10.69s): Smooth descending isometric aerial glide over diagonal street, animated footprints & popping "94"!
      const p = clamp01((t - B2.school_walk) / (B2.count_steps - B2.school_walk));
      pos = [lerp(-5.8, -5.2, p), lerp(12.2, 6.8, p), lerp(-17.8, -20.8, p)];
      look = [lerp(0.1, 0.5, p), lerp(1.0, 1.8, p), -29.0];
      fov = 46;
      dofFocus = 14.5;
      dofCInf = 0.0;
    } else if (t < 12.60) {
      // Shot #07 (10.69-12.60s): TIGHT CHEST-UP CLOSE-UP (head ~58% width!) — anxious Finn counting steps!
      const p = clamp01((t - B2.count_steps) / (12.60 - B2.count_steps));
      pos = [0.02, 1.48, lerp(0.18, -0.04, p)];
      look = [0.0, 1.42, -1.5];
      fov = 40;
      dofFocus = pos[2] - -1.5;
      dofCInf = 6.0;
    } else if (t < 13.45) {
      // Shot #08 (12.60-13.45s): Ground-level yellow sneaker macro ticking 93!
      const p = clamp01((t - 12.60) / 0.85);
      pos = [6.28 + lerp(-0.08, 0.08, p), 0.72, lerp(2.38, 2.2, p)];
      look = [6.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < B2.count_92) {
      // Shot #09 (13.45-13.98s): TIGHTER CHEST-UP CLOSE-UP — Finn concentrating harder with house window behind!
      const p = clamp01((t - 13.45) / (B2.count_92 - 13.45));
      pos = [0.42, 1.48, lerp(0.06, -0.10, p)];
      look = [0.42, 1.44, -1.5];
      fov = 39;
      dofFocus = pos[2] - -1.5;
      dofCInf = 6.5;
    } else if (t < B2.classroom) {
      // Shot #10 (13.98-15.38s): Ground-level yellow sneaker macro ticking 92!
      const p = clamp01((t - B2.count_92) / (B2.classroom - B2.count_92));
      pos = [6.28 + lerp(0.08, -0.08, p), 0.72, lerp(2.38, 2.18, p)];
      look = [6.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t >= B2.postman && t < 39.55) {
      // Shots #23 (Morning 37.07-37.88), #24 (Afternoon 37.88-38.68), #25 (Deep Sunset 38.68-39.55): 3-Time-of-Day Postman Montage!
      const isAfternoon = t >= 37.88 && t < 38.68;
      const isSunset = t >= 38.68;
      const segStart = isSunset ? 38.68 : isAfternoon ? 37.88 : B2.postman;
      const segDur = isSunset ? 0.87 : 0.80;
      const p = clamp01((t - segStart) / segDur);
      const px = lerp(-1.2, 0.8, p);
      pos = [px - 0.1, 1.38, isSunset ? 2.15 : isAfternoon ? 2.28 : 2.42];
      look = [px + 0.08, 1.24, -1.5];
      fov = 43;
      dofFocus = pos[2] - -1.5;
      dofCInf = 2.4;
    } else if (t >= 39.55 && t < 41.35) {
      // Shot #26 (39.55-41.35s): Warm sunset Postman sneaker glowing cyan 100!
      const p = clamp01((t - 39.55) / (41.35 - 39.55));
      pos = [6.30 + lerp(-0.12, 0.12, p), 0.72, lerp(2.42, 2.15, p)];
      look = [6.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (isFlashbackPostman) {
      // Shot #51 (74.05-74.83s): Sepia Flashback 1 — Postman's 100 sneaker!
      const p = clamp01((t - 74.05) / 0.78);
      pos = [6.30 + lerp(-0.08, 0.08, p), 0.72, lerp(2.38, 2.15, p)];
      look = [6.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.0;
    } else if (isCarryMom || isFlashbackMom) {
      if (isFlashbackMom) {
        // Shot #52 (74.83-75.52s): Sepia Flashback 2 — Mama cradling Finn past white picket fence!
        const p = clamp01((t - 74.83) / 0.69);
        const mx = lerp(-2.6, -1.4, p);
        pos = [mx + 0.05, 1.38, 1.52];
        look = [mx + 0.16, 1.34, -1.5];
        fov = 42;
        dofFocus = 3.0;
        dofCInf = 3.0;
      } else if (t < 49.98) {
        // Shot #34 (49.35-49.98s): CLOSE tracking shot of Mama cradling worried Finn past picket fence!
        const p = clamp01((t - 49.35) / 0.63);
        const mx = lerp(-3.0, -1.6, p);
        pos = [mx + 0.05, 1.38, 1.42];
        look = [mx + 0.16, 1.34, -1.5];
        fov = 42;
        dofFocus = 2.92;
        dofCInf = 3.5;
      } else if (t < 50.52) {
        // Shot #35 (49.98-50.52s): MID tracking shot passing big green tree & fence!
        const p = clamp01((t - 49.98) / 0.54);
        const mx = lerp(-0.5, 0.7, p);
        pos = [mx, 1.46, 2.55];
        look = [mx + 0.12, 1.42, -1.5];
        fov = 45;
        dofFocus = 4.05;
        dofCInf = 2.5;
      } else {
        // Shot #36 (50.52-51.22s): WIDE street shot across asphalt road — tiny Mama carrying Finn home to porch!
        const p = clamp01((t - 50.52) / (B2.mom_counter - 50.52));
        const mx = lerp(1.2, 2.8, p);
        pos = [mx - 0.8, 2.15, 5.8];
        look = [mx + 0.4, 1.35, -2.5];
        fov = 48;
        dofFocus = 7.4;
        dofCInf = 1.0;
      }
    } else if (t >= 55.34 && t < B2.mia_bridge) {
      // Shot #40 (55.34-55.82s): EXTREME MACRO CLOSE-UP on Mama's green sneaker heel & glowing cyan 100!
      const p = clamp01((t - 55.34) / (B2.mia_bridge - 55.34));
      pos = [5.88, 0.56, lerp(1.62, 1.46, p)];
      look = [5.88, 0.36, -0.35];
      fov = 36;
      dofFocus = pos[2] - -0.35;
      dofCInf = 1.8;
    } else if (t >= B2.mia_bridge && t < 57.35) {
      // Shot #41 (55.82-57.35s): Low-angle sunny street — Mia running right chasing bright diamond kite high in blue sky!
      const p = clamp01((t - B2.mia_bridge) / (57.35 - B2.mia_bridge));
      const mx = lerp(-2.2, 0.4, p);
      pos = [mx + 0.5, 1.28, 3.65];
      look = [mx + 0.65, 2.25, -2.5];
      fov = 48;
      dofFocus = 5.4;
      dofCInf = 0.8;
    } else if (t >= 57.35 && t < 58.55) {
      // Shot #42 (57.35-58.55s): Wide sunlit asphalt road shot — tiny Mia sprinting straight across road toward green field!
      const p = clamp01((t - 57.35) / (58.55 - 57.35));
      pos = [-0.2, 2.25, lerp(7.6, 6.8, p)];
      look = [0.2, 0.85, -3.2];
      fov = 50;
      dofFocus = 8.2;
      dofCInf = 0.6;
    } else {
      // Shot #37 (51.22-53.18s): HIGH 60-DEGREE TOP-DOWN DIAGONAL close-up of Mama's white & green sneaker STILL glowing 100!
      const p = clamp01((t - B2.mom_counter) / (53.18 - B2.mom_counter));
      pos = [6.32 + lerp(-0.1, 0.1, p), 2.48, lerp(1.56, 1.38, p)];
      look = [5.95, 0.24, -0.35];
      fov = 40;
      dofFocus = 2.75;
      dofCInf = 2.0;
    }
  } else if (world === "classroom") {
    // Shot #11 (ref_part1 r2c1): Classroom with warm terracotta walls, open doorway alcove, chalkboard & 3 desks!
    const p = clamp01((t - B2.classroom) / (B2.wagon - B2.classroom));
    pos = [lerp(-0.14, 0.14, p), 1.44, lerp(4.25, 3.9, p)];
    look = [0, 1.26, -1.4];
    fov = 48;
    dofFocus = 5.1;
    dofCInf = 1.6;
  } else if (world === "night_suburb") {
    if (t < B2.night_street) {
      // Shot #12 (17.64-19.95s): Man pulling elderly woman in wooden spoked-wheel wagon (both clearly in frame!)
      const p = clamp01((t - B2.wagon) / (B2.night_street - B2.wagon));
      const wx = lerp(-1.8, 1.2, p);
      pos = [wx - 0.35, 1.42, 4.35];
      look = [wx - 0.35, 1.15, -1.2];
      fov = 46;
      dofFocus = 5.5;
      dofCInf = 2.0;
    } else if (t < 21.45) {
      // Shot #13 (19.95-21.45s): Wide night streetlamp establishing shot — glowing amber lamp, lit green tree, solitary frozen resident!
      const p = clamp01((t - B2.night_street) / (21.45 - B2.night_street));
      pos = [lerp(-0.2, 0.1, p), 1.72, lerp(5.1, 4.5, p)];
      look = [0.22, 1.78, -2.6];
      fov = 48;
      dofFocus = 6.8;
      dofCInf = 1.2;
    } else if (t < B2.sneeze_freeze) {
      // Shot #14 (21.45-23.66s): TIGHT close-up (head ~58% width!) on frozen purple-sweater man with glowing window behind right!
      const p = clamp01((t - 21.45) / (B2.sneeze_freeze - 21.45));
      pos = [1.58, 1.44, lerp(0.55, 0.34, p)];
      look = [1.62, 1.38, -1.2];
      fov = 39;
      dofFocus = pos[2] - -1.2;
      dofCInf = 6.5;
    } else if (t < 25.55) {
      // Shot #15 (23.66-25.55s): Two-shot! Finn on right facing LEFT staring at frozen sneezing blue neighbor on left!
      const p = clamp01((t - B2.sneeze_freeze) / (25.55 - B2.sneeze_freeze));
      pos = [lerp(4.02, 3.92, p), 1.42, lerp(2.15, 1.88, p)];
      look = [3.98, 1.35, -1.2];
      fov = 44;
      dofFocus = 3.2;
      dofCInf = 3.2;
    } else if (t < B2.shoes_off) {
      // Shot #16 (25.55-27.69s): TIGHT close-up (head ~58% width!) on frosty neighbor frozen mid-sneeze with droplets spraying right!
      const p = clamp01((t - 25.55) / (B2.shoes_off - 25.55));
      pos = [3.58, 1.44, lerp(0.72, 0.44, p)];
      look = [3.56, 1.38, -1.2];
      fov = 39;
      dofFocus = pos[2] - -1.2;
      dofCInf = 7.2;
    } else if (t < 29.25) {
      // Shot #17 (27.69-29.25s): Close-up on RED 0 sneaker with BOTH CARTOON HANDS tugging heel & toe clearly framed!
      const p = clamp01((t - B2.shoes_off) / (29.25 - B2.shoes_off));
      pos = [-3.35 + lerp(-0.08, 0.08, p), 0.85, lerp(3.42, 3.15, p)];
      look = [-3.38, 0.36, -0.35];
      fov = 44;
      dofFocus = 3.6;
      dofCInf = 2.2;
    } else {
      // Shot #18 (29.25-30.65s): COMEDY TWO-SHOT ("Wir haben es probiert.") — Mama leaning in yanking Finn's frozen legs on night street!
      const p = clamp01((t - 29.25) / (B2.opa_story - 29.25));
      pos = [-7.12 + Math.sin(t * 28) * 0.015, 1.32, lerp(1.88, 1.65, p)];
      look = [-7.15, 1.12, -1.2];
      fov = 42;
      dofFocus = pos[2] - -1.2;
      dofCInf = 4.2;
    }
  } else if (world === "living_room") {
    if (t < B2.didnt_believe) {
      // Shot #19 (30.65-32.20s): Over Finn's back-of-head (lower-right) at warm smiling Opa on crimson sofa!
      const p = clamp01((t - B2.opa_story) / 1.55);
      pos = [lerp(0.32, 0.22, p), 1.42, lerp(2.05, 1.72, p)];
      look = [-0.08, 1.36, -1.65];
      fov = 42;
      dofFocus = 3.5;
      dofCInf = 4.0;
    } else if (t < 35.71) {
      // Shot #21 (34.48-35.71s): TIGHT chest-up close-up (centered!) of skeptical squinting Finn!
      const p = clamp01((t - B2.didnt_believe) / (35.71 - B2.didnt_believe));
      pos = [3.6, 1.28, lerp(0.88, 0.66, p)];
      look = [3.6, 1.22, -1.2];
      fov = 39;
      dofFocus = pos[2] - -1.2;
      dofCInf = 7.5;
    } else if (t < B2.postman) {
      // Shot #22 (35.71-37.07s): Looking OUT the living room window seeing tiny Postman walk past across the street!
      const p = clamp01((t - 35.71) / (B2.postman - 35.71));
      pos = [7.45, 1.62, lerp(1.38, 0.88, p)];
      look = [7.68, 1.56, -2.8];
      fov = 44;
      dofFocus = 4.4;
      dofCInf = 2.2;
    } else if (isFlashbackOpa) {
      // Shot #53 (75.52-76.50s): Sepia Flashback 3 — Tight front close-up of smiling Opa on sofa with framed painting behind!
      const p = clamp01((t - 75.52) / (B2.run_start - 75.52));
      pos = [-0.18, 1.48, lerp(0.55, 0.32, p)];
      look = [-0.18, 1.44, -1.55];
      fov = 39;
      dofFocus = pos[2] - -1.55;
      dofCInf = 6.0;
    } else {
      // Shot #27 (41.35-42.57s): HUGE WIDE-EYED SHOCKED FINN CLOSE-UP ("immer 100.") centered inside warm living room!
      const p = clamp01((t - 41.35) / (B2.mom_special - 41.35));
      pos = [3.6, 1.28, lerp(0.86, 0.64, p)];
      look = [3.6, 1.22, -1.2];
      fov = 39;
      dofFocus = pos[2] - -1.2;
      dofCInf = 7.5;
    }
  } else if (world === "flood_flashback") {
    // Shot #20 & Flashback (32.20-34.48s): Sepia/grey FLOOD FLASHBACK — Opa wading chin-deep through floodwater!
    const p =
      t < B2.didnt_believe
        ? clamp01((t - (B2.opa_story + 1.55)) / (B2.didnt_believe - (B2.opa_story + 1.55)))
        : clamp01((t - (B2.flashback + 2.15)) / (B2.run_start - (B2.flashback + 2.15)));
    pos = [lerp(-0.6, 0.45, p), 1.38, lerp(3.15, 2.65, p)];
    look = [lerp(-0.3, 0.35, p), 1.18, -1.2];
    fov = 44;
    dofFocus = 4.0;
    dofCInf = 2.4;
  } else if (world === "kitchen_window") {
    // Shot #28 (42.57-44.57s): Angled 3/4 kitchen view — left doorway wall receding, counter with shadow, window to outside house, Mama on right!
    const p = clamp01((t - B2.mom_special) / (B2.candy_shop - B2.mom_special));
    pos = [lerp(0.84, 0.62, p), 1.46, lerp(2.58, 2.24, p)];
    look = [-0.14, 1.38, -1.65];
    fov = 45;
    dofFocus = 3.8;
    dofCInf = 3.0;
  } else if (world === "candy_shop") {
    if (t < 45.95) {
      // Shot #29 (44.57-45.95s): Pink checkered floor + dense pastel candy jar shelves + Finn from behind!
      const p = clamp01((t - B2.candy_shop) / (45.95 - B2.candy_shop));
      pos = [lerp(-0.42, -0.18, p), 1.48, lerp(2.75, 2.32, p)];
      look = [0.05, 1.32, -1.6];
      fov = 45;
      dofFocus = 4.0;
      dofCInf = 2.8;
    } else if (t < 46.85) {
      // Shot #30 (45.95-46.85s): Close-up on Finn's yellow sneaker pair on PINK CHECKERED FLOOR hitting RED 0!
      const p = clamp01((t - 45.95) / 0.9);
      pos = [5.30 + lerp(-0.08, 0.08, p), 0.72, lerp(2.42, 2.15, p)];
      look = [5.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < B2.mom_carries) {
      // Shot #31 (46.85-48.03s): TIGHT centered front close-up (head ~58%!) of anxious frozen Finn in candy shop!
      const p = clamp01((t - 46.85) / (B2.mom_carries - 46.85));
      pos = [-0.25, 1.28, lerp(0.82, 0.58, p)];
      look = [-0.25, 1.24, -1.1];
      fov = 39;
      dofFocus = pos[2] - -1.1;
      dofCInf = 6.5;
    } else if (t < 48.72) {
      // Shot #32 (48.03-48.72s): Looking toward open glass shop doorway — Mama running in from sunny yard, relieved Finn in foreground right!
      const p = clamp01((t - B2.mom_carries) / 0.69);
      pos = [-5.35, 1.38, lerp(2.15, 1.75, p)];
      look = [-5.45, 1.28, -2.0];
      fov = 44;
      dofFocus = 3.2;
      dofCInf = 2.8;
    } else {
      // Shot #33 (48.72-49.35s): Side two-shot — Mama on left leaning forward reaching BOTH arms out to pick Finn up!
      const p = clamp01((t - 48.72) / (49.35 - 48.72));
      pos = [lerp(-0.18, -0.08, p), 1.36, lerp(1.92, 1.68, p)];
      look = [-0.1, 1.22, -1.15];
      fov = 43;
      dofFocus = 3.0;
      dofCInf = 3.2;
    }
  } else if (world === "hallway_shock") {
    if (t < 54.68) {
      // Shot #38 (53.18-54.68s): Medium-close hallway two-shot — Mama happily setting Finn down ("Sie hat es nicht mal gemerkt.")!
      const p = clamp01((t - 53.18) / (54.68 - 53.18));
      pos = [lerp(0.28, 0.22, p), 1.36, lerp(1.75, 1.48, p)];
      look = [-0.02, 1.30, -1.15];
      fov = 41;
      dofFocus = pos[2] - -1.15;
      dofCInf = 5.5;
    } else {
      // Shot #39 (54.68-55.34s): ULTRA-TIGHT PUNCH-IN TWO-SHOT ("Wie?!") — BOTH full faces cleanly inside frame!
      const p = clamp01((t - 54.68) / (55.34 - 54.68));
      pos = [lerp(0.14, 0.08, p), 1.44, lerp(0.84, 0.68, p)];
      look = [-0.02, 1.40, -1.15];
      fov = 39;
      dofFocus = pos[2] - -1.15;
      dofCInf = 7.5;
    }
  } else if (world === "bridge_storm") {
    if (t < 59.70) {
      // Shot #43 (58.55-59.70s): Side medium-wide view of rustic wooden footbridge over blue river — Mia crossing left-to-right!
      const p = clamp01((t - 58.55) / (59.70 - 58.55));
      pos = [lerp(-1.6, 0.8, p), 1.65, 5.2];
      look = [lerp(-0.8, 0.8, p), 1.15, -1.4];
      fov = 46;
      dofFocus = 6.5;
      dofCInf = 0.8;
    } else if (t < B2.storm_tower) {
      // Shot #44 (59.70-61.21s): Dramatic low-angle towering X-braced Water Tower against bright blue sky + TANGLED KITE on right strut!
      const p = clamp01((t - 59.70) / (B2.storm_tower - 59.70));
      pos = [0, 1.65, lerp(8.6, 7.6, p)];
      look = [0, 4.55, -3.5];
      fov = 52;
      dofFocus = 11.2;
      dofCInf = 0.0;
    } else if (t < B2.mia_zero) {
      // Shot #45 (61.21-63.63s): Sudden dark storm hit — towering dark Water Tower in pouring rain + lightning!
      const p = clamp01((t - B2.storm_tower) / (B2.mia_zero - B2.storm_tower));
      pos = [0, 2.05, lerp(8.8, 7.8, p)];
      look = [0.0, 4.8, -3.5];
      fov = 54;
      dofFocus = 11.5;
      dofCInf = 0.3;
    } else if (t < B2.mia_frozen) {
      // Shot #46 (63.63-65.30s): Ground-level rain close-up on Mia's berry-red sneaker on wet grass dropping 1 -> RED 0!
      const p = clamp01((t - B2.mia_zero) / (B2.mia_frozen - B2.mia_zero));
      pos = [8.26 + lerp(-0.1, 0.08, p), 0.72, lerp(2.48, 2.22, p)];
      look = [8.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.6;
      dofCInf = 2.0;
    } else if (t < B2.twelve_left) {
      // Shot #47 (65.30-67.18s): Mia frozen terrified in front of crisscrossing diagonal dark-steel water tower beams in pouring rain!
      const p = clamp01((t - B2.mia_frozen) / (B2.twelve_left - B2.mia_frozen));
      pos = [lerp(-0.15, 0.10, p), 1.08, lerp(0.15, -0.25, p)];
      look = [0.12, 0.96, -2.15];
      fov = 44;
      dofFocus = pos[2] - -2.15;
      dofCInf = 3.2;
    } else if (t < B2.nobody_dares) {
      // Shot #48 (67.18-68.98s): Ground-level storm close-up on Finn's yellow sneaker on wet pavement showing 12!
      const p = clamp01((t - B2.twelve_left) / (B2.nobody_dares - B2.twelve_left));
      pos = [8.28 + lerp(0.08, -0.08, p), 0.72, lerp(2.42, 2.15, p)];
      look = [8.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < B2.nobody_dares + 2.4) {
      // Shot #49a (68.98-71.38s): Slow tracking pan across huddled scared townsfolk shrinking back in pouring rain!
      const p = clamp01((t - B2.nobody_dares) / 2.4);
      pos = [lerp(-4.35, -3.25, p), 1.44, lerp(2.45, 2.15, p)];
      look = [lerp(-3.9, -3.15, p), 1.32, -1.4];
      fov = 43;
      dofFocus = 3.8;
      dofCInf = 3.2;
    } else if (t < B2.flashback) {
      // Shot #49b (71.38-73.17s): Tight close-up on worried Finn thinking hard in pouring rain!
      const p = clamp01((t - (B2.nobody_dares + 2.4)) / (B2.flashback - (B2.nobody_dares + 2.4)));
      pos = [-3.2, 1.32, lerp(1.55, 1.15, p)];
      look = [-3.2, 1.28, -1.15];
      fov = 39;
      dofFocus = pos[2] - -1.15;
      dofCInf = 7.5;
    } else if (t < 74.05) {
      // Shot #50 (73.17-74.05s): EPIPHANY FACE — tight front close-up of smiling realization Finn in rain!
      const p = clamp01((t - B2.flashback) / (74.05 - B2.flashback));
      pos = [-3.2, 1.28, lerp(1.18, 0.92, p)];
      look = [-3.2, 1.24, -1.15];
      fov = 39;
      dofFocus = pos[2] - -1.15;
      dofCInf = 7.5;
    } else if (t < 78.95) {
      // Shot #54 (76.50-78.95s): Storm sneaker planted on wet storm road glowing cyan 12 as Finn launches!
      const p = clamp01((t - B2.run_start) / (78.95 - B2.run_start));
      pos = [8.28 + lerp(-0.08, 0.08, p), 0.72, lerp(2.45, 2.22, p)];
      look = [8.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.58;
      dofCInf = 2.2;
    } else if (t < 80.15) {
      // Shot #55 (78.95-80.15s): Side tracking sprint across rain-soaked wooden bridge behind dark railing posts!
      const p = clamp01((t - 78.95) / (80.15 - 78.95));
      const bx = lerp(-2.2, 2.2, p);
      pos = [bx - 0.1, 1.48, 3.35];
      look = [bx + 0.2, 1.18, -1.4];
      fov = 45;
      dofFocus = 4.75;
      dofCInf = 2.5;
    } else if (t < 81.75) {
      // Shot #56 (80.15-81.75s): DYNAMIC MID-STRIDE AIRBORNE TILTED RUNNING SNEAKER — STILL 12!
      const p = clamp01((t - 80.15) / (81.75 - 80.15));
      pos = [8.12 + Math.sin(t * 14) * 0.04, 0.78, lerp(2.52, 2.28, p)];
      look = [7.98, 0.44, -0.35];
      fov = 42;
      dofFocus = 2.65;
      dofCInf = 2.0;
    } else if (t < B2.epiphany) {
      // Shot #57 (81.75-83.08s): Level storm sneaker planting firmly down — STILL 12!
      const p = clamp01((t - 81.75) / (B2.epiphany - 81.75));
      pos = [8.28 + lerp(0.08, -0.06, p), 0.72, lerp(2.42, 2.18, p)];
      look = [8.02, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < 84.85) {
      // Shot #58a (83.08-84.85s): TIGHT FRONT HEROIC CLOSE-UP (head ~58%!) of determined Finn sprinting in pouring rain!
      const p = clamp01((t - B2.epiphany) / (84.85 - B2.epiphany));
      pos = [0, 1.32, lerp(2.65, 2.38, p)];
      look = [0, 1.26, 0.8];
      fov = 39;
      dofFocus = pos[2] - 0.8;
      dofCInf = 7.5;
    } else if (t < B2.carry_mia) {
      // Shot #58b (84.85-87.25s): Over-Finn's-shoulder POV (head lower-left!) seeing tiny Mia cleanly under the water tower!
      const p = clamp01((t - 84.85) / (B2.carry_mia - 84.85));
      pos = [-0.28, 1.38, lerp(2.38, 1.88, p)];
      look = [0.24, 0.98, -2.15];
      fov = 46;
      dofFocus = 4.2;
      dofCInf = 2.8;
    } else if (t < 88.85) {
      // Shot #59 (87.25-88.85s): Tight side-3/4 action close-up — Finn gritting teeth on right while Mia climbs onto his BACK on left!
      const p = clamp01((t - B2.carry_mia) / (88.85 - B2.carry_mia));
      pos = [-0.48, 1.18, lerp(-0.18, -0.52, p)];
      look = [-0.52, 1.08, -2.15];
      fov = 42;
      dofFocus = pos[2] - -2.15;
      dofCInf = 4.5;
    } else {
      // Shot #60 (88.85-90.53s): Wide rain sprint — Finn racing left-to-right carrying smiling Mia piggyback!
      const p = clamp01((t - 88.85) / (B2.opa_door - 88.85));
      const rx = lerp(-2.2, 2.2, p);
      pos = [rx - 0.2, 1.36, 3.45];
      look = [rx + 0.2, 1.18, 0.6];
      fov = 44;
      dofFocus = 2.85;
      dofCInf = 3.5;
    }
  } else {
    // world === "opa_porch" (ACT 7: ALL 11 ORIGINAL SHOTS #61-#71!)
    if (t < B2.opa_looks_12) {
      // Shot #61 (90.53-92.05s): Wide symmetrical golden porch — railings/steps, Finn+Mia arriving, Opa clearly ABOVE in doorway, glowing sconce + 2 house windows!
      const p = clamp01((t - B2.opa_door) / (B2.opa_looks_12 - B2.opa_door));
      pos = [0, 1.56, lerp(4.25, 3.68, p)];
      look = [0, 1.50, -1.6];
      fov = 48;
      dofFocus = 5.2;
      dofCInf = 2.2;
    } else if (t < 93.24) {
      // Shot #62 (92.05-93.24s): HIGH 60-DEGREE TOP-DOWN DIAGONAL close-up on Finn's yellow sneaker pair on porch wood — glowing 12!
      const p = clamp01((t - B2.opa_looks_12) / (93.24 - B2.opa_looks_12));
      pos = [4.32 + lerp(-0.08, 0.08, p), 2.48, lerp(1.56, 1.38, p)];
      look = [3.95, 0.24, -0.35];
      fov = 40;
      dofFocus = 2.75;
      dofCInf = 2.0;
    } else if (t < B2.opa_10000) {
      // Shot #63 (93.24-94.05s): TIGHT ANGLED 3/4 doorway close-up of warmly smiling Opa (cream header & right jamb, dim slate room behind!)
      const p = clamp01((t - 93.24) / (B2.opa_10000 - 93.24));
      pos = [lerp(-0.28, -0.20, p), 1.44, lerp(0.38, 0.20, p)];
      look = [0.06, 1.44, -1.48];
      fov = 38;
      dofFocus = 1.82;
      dofCInf = 6.5;
    } else if (t < B2.notice_opa) {
      // Shot #64 (94.05-96.42s): ANGLED OVER-MIA'S-HEAD two-shot — glowing golden sconce top-left, smiling Opa center-right, Mia back-of-head lower-left!
      const p = clamp01((t - B2.opa_10000) / (B2.notice_opa - B2.opa_10000));
      pos = [lerp(-0.18, -0.14, p), 1.58, lerp(1.26, 1.04, p)];
      look = [-0.30, 1.56, -1.48];
      fov = 44;
      dofFocus = 2.65;
      dofCInf = 4.2;
    } else if (t < B2.opa_shoes) {
      // Shot #65 (96.42-98.10s): Tight front close-up of puzzled Finn behind warm wooden porch railing + glowing 2x2 window right above his head!
      const p = clamp01((t - B2.notice_opa) / (B2.opa_shoes - B2.notice_opa));
      pos = [-3.6, 1.32, lerp(0.86, 0.66, p)];
      look = [-3.6, 1.34, -1.2];
      fov = 39;
      dofFocus = pos[2] - -1.2;
      dofCInf = 7.5;
    } else if (t < B2.no_number) {
      // Shot #66 (98.10-100.42s): Ground-level close-up on Opa's BLANK COUNTERLESS SNEAKER (LEFT PROFILE — toes pointing RIGHT!)
      const p = clamp01((t - B2.opa_shoes) / (B2.no_number - B2.opa_shoes));
      pos = [8.26 + lerp(-0.10, 0.10, p), lerp(0.76, 0.68, p), lerp(2.38, 2.08, p)];
      look = [8.0, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < 102.00) {
      // Shot #67 (100.42-102.00s): REVERSE-ANGLE close-up on Opa's OTHER BLANK SNEAKER (RIGHT PROFILE — toes pointing LEFT!)
      const p = clamp01((t - B2.no_number) / (102.00 - B2.no_number));
      pos = [7.74 + lerp(0.10, -0.10, p), lerp(0.76, 0.68, p), lerp(2.38, 2.08, p)];
      look = [8.0, 0.34, -0.35];
      fov = 40;
      dofFocus = 2.55;
      dofCInf = 2.2;
    } else if (t < B2.opa_leans) {
      // Shot #68 (102.00-103.69s): Back to Finn behind wooden porch railing — WIDE-EYED O-MOUTH SHOCK ("Und er hatte nie einen.")!
      const p = clamp01((t - 102.00) / (B2.opa_leans - 102.00));
      pos = [-3.6, 1.32, lerp(0.76, 0.56, p)];
      look = [-3.6, 1.34, -1.2];
      fov = 38;
      dofFocus = pos[2] - -1.2;
      dofCInf = 8.5;
    } else if (t < B2.final_whisper) {
      // Shot #69 (103.69-106.28s): ANGLED OVER-MIA'S-HEAD close-up — glowing sconce top-left, Opa leaning down close whispering!
      const p = clamp01((t - B2.opa_leans) / (B2.final_whisper - B2.opa_leans));
      pos = [lerp(-0.18, -0.14, p), 1.56, lerp(1.16, 0.94, p)];
      look = [-0.28, 1.52, -1.48];
      fov = 43;
      dofFocus = 2.55;
      dofCInf = 4.6;
    } else {
      // Shot #70 (106.28-109.10s -> hard cut to black #71 at 109.10s!): FINAL CHILLING TIGHT ANGLED DOORWAY CLOSE-UP of Opa!
      const p = smoothstep(B2.final_whisper, 109.10, t);
      pos = [lerp(-0.28, -0.20, p), lerp(1.44, 1.42, p), lerp(0.32, 0.10, p)];
      look = [0.06, 1.44, -1.48];
      fov = lerp(38, 36, p);
      dofFocus = 1.78;
      dofCInf = 6.5;
    }
  }

  cam.fov = fov;
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Dynamic motion variables
  const finnBenchX = t >= 1.15 && t < 2.00 ? lerp(-6.1, -5.0, clamp01((t - 1.15) / 0.85)) : -1.4;
  const finnCountX = t >= 13.45 && t < B2.classroom ? 0.42 : 0.0;
  const isAerialShot = world === "suburb_day" && t >= B2.school_walk && t < B2.count_steps;
  const aerialP = isAerialShot ? clamp01((t - B2.school_walk) / (B2.count_steps - B2.school_walk)) : 0;
  const aerial94Alpha = isAerialShot
    ? smoothstep(0.20, 0.34, aerialP) * (1 - smoothstep(0.86, 0.99, aerialP))
    : 0;
  const aerial94Scale = isAerialShot ? lerp(0.65, 1.0, smoothstep(0.20, 0.36, aerialP)) : 1;
  const purpleStepSnap = world === "suburb_day" && t >= B2.freeze_rule && t < 5.48 ? smoothstep(4.95, 5.18, t) : 1;
  const purpleStepLift = world === "suburb_day" && t >= B2.freeze_rule && t < 5.48 ? lerp(0.22, 0.0, purpleStepSnap) : 0;
  const purpleStepTilt = world === "suburb_day" && t >= B2.freeze_rule && t < 5.48 ? lerp(-0.11, 0.0, purpleStepSnap) : 0;
  const isPostmanMorning = world === "suburb_day" && t >= B2.postman && t < 37.88;
  const isPostmanAfternoon = world === "suburb_day" && t >= 37.88 && t < 38.68;
  const isPostmanSunset = world === "suburb_day" && t >= 38.68 && t < 41.35;
  const postmanX = (() => {
    if (t >= 38.68 && t < 39.55) return lerp(-1.2, 0.8, clamp01((t - 38.68) / 0.87));
    if (t >= 37.88 && t < 38.68) return lerp(-1.2, 0.8, clamp01((t - 37.88) / 0.80));
    if (t >= B2.postman && t < 37.88) return lerp(-1.2, 0.8, clamp01((t - B2.postman) / 0.81));
    return lerp(-0.85, 0.85, clamp01((t - 35.71) / (B2.postman - 35.71)));
  })();
  const momCarryX = (() => {
    if (isFlashbackMom) return lerp(-2.6, -1.4, clamp01((t - 74.83) / 0.69));
    if (!isCarryMom) return -12;
    if (t < 49.98) return lerp(-3.0, -1.6, clamp01((t - 49.35) / 0.63));
    if (t < 50.52) return lerp(-0.5, 0.7, clamp01((t - 49.98) / 0.54));
    return lerp(1.2, 2.8, clamp01((t - 50.52) / (B2.mom_counter - 50.52)));
  })();
  const wagonX = world === "night_suburb" && t < B2.night_street ? lerp(-1.8, 1.2, clamp01((t - B2.wagon) / (B2.night_street - B2.wagon))) : -10;
  const miaStreetX = t >= B2.mia_bridge && t < 57.35 ? lerp(-2.2, 0.4, clamp01((t - B2.mia_bridge) / (57.35 - B2.mia_bridge))) : 0;
  const miaRoadZ = t >= 57.35 && t < 58.55 ? lerp(3.4, -2.2, clamp01((t - 57.35) / (58.55 - 57.35))) : 0;
  const miaBridgeX = world === "bridge_storm" && t >= 58.55 && t < 59.70 ? lerp(-2.6, 2.2, clamp01((t - 58.55) / (59.70 - 58.55))) : 0;
  const finnBridgeSprintX = world === "bridge_storm" && t >= 78.95 && t < 80.15 ? lerp(-2.2, 2.2, clamp01((t - 78.95) / (80.15 - 78.95))) : 0;
  const carryRunX = t >= 88.85 && t < B2.opa_door ? lerp(-2.2, 2.2, clamp01((t - 88.85) / (B2.opa_door - 88.85))) : 0;
  const finnBob = Math.abs(Math.sin(runFast * Math.PI * 2)) * 0.11;
  const isStormAirShoe = world === "bridge_storm" && t >= 80.15 && t < 81.75;
  const stormShoeLift = isStormAirShoe ? 0.22 + Math.sin(t * 14) * 0.05 : 0;
  const stormShoeTilt = isStormAirShoe ? -0.22 : 0;

  return (
    <>
      {/* ============================================================ WORLD 1: SUNNY SUBURBAN STREET (+ 3-TIME-OF-DAY POSTMAN!) */}
      {world === "suburb_day" && (
        <>
          <color
            attach="background"
            args={[
              isSepiaSuburb
                ? "#9c8d78"
                : isPostmanSunset
                  ? "#a35b24"
                  : isPostmanAfternoon
                    ? "#e8c48e"
                    : isPostmanMorning
                      ? "#a6d8fa"
                      : "#96c9f2",
            ]}
          />
          <fog
            attach="fog"
            args={[
              isSepiaSuburb
                ? "#a89882"
                : isPostmanSunset
                  ? "#b86b2e"
                  : isPostmanAfternoon
                    ? "#f0d4a4"
                    : "#cfe6fa",
              26,
              78,
            ]}
          />
          <ambientLight
            intensity={isSepiaSuburb ? 0.56 : isPostmanSunset ? 0.36 : isPostmanAfternoon ? 0.48 : 0.44}
            color={isSepiaSuburb ? "#e8d3b3" : isPostmanSunset ? "#ff9d4a" : isPostmanAfternoon ? "#ffe4b5" : "#eef6ff"}
          />
          <hemisphereLight
            args={[
              isSepiaSuburb ? "#e8d4b5" : isPostmanSunset ? "#ff9842" : isPostmanAfternoon ? "#ffe3b0" : "#d8ecff",
              isSepiaSuburb ? "#6e5a44" : isPostmanSunset ? "#4a2a12" : "#5c7a48",
              isPostmanSunset ? 0.52 : 0.62,
            ]}
          />
          {!isAerialShot && (
            <directionalLight
              position={isPostmanSunset ? [-16, 7, 10] : isPostmanAfternoon ? [6, 15, 11] : [14, 18, 9]}
              intensity={isSepiaSuburb ? 1.85 : isPostmanSunset ? 2.8 : 2.65}
              color={isSepiaSuburb ? "#f0d7b4" : isPostmanSunset ? "#ff8e36" : isPostmanAfternoon ? "#ffdfa6" : "#fff6df"}
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0005}
              shadow-camera-left={-18}
              shadow-camera-right={18}
              shadow-camera-top={18}
              shadow-camera-bottom={-18}
              shadow-camera-near={1}
              shadow-camera-far={55}
            />
          )}
          {isAerialShot && (
            <directionalLight
              position={[12, 22, -16]}
              intensity={2.6}
              color="#fff6df"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0005}
              shadow-camera-left={-16}
              shadow-camera-right={16}
              shadow-camera-top={16}
              shadow-camera-bottom={-16}
              shadow-camera-near={1}
              shadow-camera-far={55}
            />
          )}

          {/* Sunlit mid-slate grey asphalt road + crisp white dashes so cast shadows POP! */}
          <mesh position={[2, 0, 2.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.dayAsphalt} receiveShadow><planeGeometry args={[44, 6.8]} /></mesh>
          {[-9, -6, -3, 0, 3, 6, 9, 12, 15].map((dx) => (
            <mesh key={dx} position={[dx, 0.02, 2.2]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.5, 0.16]} />
              <meshBasicMaterial color="#f5f5f5" />
            </mesh>
          ))}
          <mesh position={[2, 0.08, -1.8]} material={mats.sidewalk} receiveShadow><boxGeometry args={[44, 0.16, 3.2]} /></mesh>
          <mesh position={[2, 0.04, -6.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grass} receiveShadow><planeGeometry args={[44, 10]} /></mesh>

          {/* White Picket Fence */}
          <mesh position={[2, 0.52, -3.2]} material={mats.fenceWhite} castShadow><boxGeometry args={[38, 0.08, 0.06]} /></mesh>
          <mesh position={[2, 0.88, -3.2]} material={mats.fenceWhite} castShadow><boxGeometry args={[38, 0.08, 0.06]} /></mesh>
          {Array.from({ length: 62 }, (_, i) => -11.0 + i * 0.48).map((fx) => (
            <mesh key={fx} position={[fx, 0.62, -3.2]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.14, 1.05, 0.08]} /></mesh>
          ))}

          {/* Shot #02: Detailed 3D Wooden Park Bench & Garden Bushes behind Finn (x = -5.6) */}
          <group position={[-5.6, 0.16, -2.35]}>
            {/* Bench wooden seat & backrest slats + dark steel legs */}
            <mesh position={[0, 0.44, 0.12]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[2.1, 0.08, 0.48]} /></mesh>
            <mesh position={[0, 0.78, -0.10]} rotation={[-0.14, 0, 0]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[2.1, 0.18, 0.07]} /></mesh>
            <mesh position={[0, 1.02, -0.14]} rotation={[-0.14, 0, 0]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[2.1, 0.18, 0.07]} /></mesh>
            {[-0.86, 0.86].map((lx) => (
              <group key={lx} position={[lx, 0, 0]}>
                <mesh position={[0, 0.22, 0.24]} material={mats.darkSteel} castShadow><boxGeometry args={[0.08, 0.44, 0.08]} /></mesh>
                <mesh position={[0, 0.56, -0.10]} material={mats.darkSteel} castShadow><boxGeometry args={[0.08, 1.12, 0.08]} /></mesh>
              </group>
            ))}
            {/* Lush green garden hedge behind the park bench */}
            <mesh position={[-0.7, 1.55, -1.65]} material={mats.treeGreen} castShadow><sphereGeometry args={[1.2, 16, 16]} /></mesh>
            <mesh position={[0.7, 1.45, -1.75]} material={mats.treeGreen} castShadow><sphereGeometry args={[1.15, 16, 16]} /></mesh>
          </group>

          {/* Shot #03: Streetlight Pole framing the wide sunlit street */}
          <group position={[-1.95, 0.16, -2.75]}>
            <mesh position={[0, 1.95, 0]} material={mats.darkSteel} castShadow><cylinderGeometry args={[0.055, 0.075, 3.9, 10]} /></mesh>
            <mesh position={[0.28, 3.85, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkSteel} castShadow><cylinderGeometry args={[0.04, 0.04, 0.6, 8]} /></mesh>
            <mesh position={[0.56, 3.76, 0]} material={mats.fenceWhite}><boxGeometry args={[0.24, 0.1, 0.16]} /></mesh>
          </group>

          {/* Suburban Two-Story Houses with Crisp 4-Pane Windows & Porches */}
          {[-3.4, 3.6, 10.6].map((hx) => (
            <group key={hx} position={[hx, 0, -6.6]}>
              <mesh position={[0, 2.2, 0]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[5.4, 4.4, 4.2]} /></mesh>
              <mesh position={[0, 5.0, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.roof} castShadow><coneGeometry args={[4.4, 1.9, 4]} /></mesh>
              <mesh position={[-1.4, 2.6, 2.12]} material={mats.windowDay}><boxGeometry args={[1.1, 1.1, 0.08]} /></mesh>
              <mesh position={[1.4, 2.6, 2.12]} material={mats.windowDay}><boxGeometry args={[1.1, 1.1, 0.08]} /></mesh>
              <mesh position={[0, 1.2, 2.12]} material={mats.woodWarm}><boxGeometry args={[1.1, 2.2, 0.1]} /></mesh>
              {/* Porch canopy & pillars */}
              <mesh position={[0, 2.35, 2.75]} material={mats.fenceWhite} castShadow receiveShadow><boxGeometry args={[2.6, 0.14, 1.4]} /></mesh>
              <mesh position={[-1.15, 1.2, 3.35]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.12, 2.3, 0.12]} /></mesh>
              <mesh position={[1.15, 1.2, 3.35]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.12, 2.3, 0.12]} /></mesh>
            </group>
          ))}

          {/* Trees */}
          {[-6.2, 0.2, 6.8, 13.8].map((tx) => (
            <group key={tx} position={[tx, 0.08, -4.4]}>
              <mesh position={[0, 1.1, 0]} material={mats.trunk} castShadow><cylinderGeometry args={[0.15, 0.2, 2.2, 10]} /></mesh>
              <mesh position={[0, 2.7, 0]} material={mats.treeGreen} castShadow receiveShadow><sphereGeometry args={[1.15, 16, 16]} /></mesh>
            </group>
          ))}

          {/* Shot #05: Frozen Purple Girl standing rigid on sunlit sidewalk beneath overhanging green tree canopy (x = 12.0)! */}
          <group position={[12.0, 0.16, -1.5]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.2, 0.5]} /></mesh>
            <mesh position={[0, 0.96, 0]} material={cards.frozenGirl.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            {/* Large lush dark-green tree foliage draping overhead casting shadow on fence & upper frame */}
            <mesh position={[-0.75, 2.72, -0.55]} material={mats.treeGreen} castShadow><sphereGeometry args={[1.15, 16, 16]} /></mesh>
            <mesh position={[0.68, 2.68, -0.62]} material={mats.treeGreen} castShadow><sphereGeometry args={[1.25, 16, 16]} /></mesh>
            <mesh position={[0.05, 3.05, -0.85]} material={mats.treeGreen} castShadow><sphereGeometry args={[1.35, 16, 16]} /></mesh>
          </group>

          {/* Shot #06: DEDICATED ISOMETRIC DIAGONAL AERIAL NEIGHBORHOOD + ORANGE-BRICK SCHOOL + HUGE FLOATING "94"! */}
          {isAerialShot && (
            <group position={[0, 0, -29]}>
              {/* Diagonal ground base & green lawns */}
              <group rotation={[0, 0.52, 0]}>
                <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grass} receiveShadow><planeGeometry args={[36, 36]} /></mesh>
                {/* Straight dashed mid-grey road running diagonally across frame */}
                <mesh position={[0, 0.03, 2.0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.dayAsphalt} receiveShadow><planeGeometry args={[36, 4.6]} /></mesh>
                {Array.from({ length: 12 }, (_, i) => -14 + i * 2.6).map((rx) => (
                  <mesh key={rx} position={[rx, 0.05, 2.0]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[1.35, 0.14]} />
                    <meshBasicMaterial color="#f5f5f5" />
                  </mesh>
                ))}
                {/* Sidewalks on both sides of the road */}
                <mesh position={[0, 0.08, -1.0]} material={mats.sidewalk} receiveShadow><boxGeometry args={[36, 0.16, 1.6]} /></mesh>
                <mesh position={[0, 0.08, 5.0]} material={mats.sidewalk} receiveShadow><boxGeometry args={[36, 0.16, 1.6]} /></mesh>
                {/* Animated alternating left/right dark footprints marching along the pavement straight to the school! */}
                {Array.from({ length: 34 }, (_, fi) => {
                  const frac = fi / 33;
                  const reveal = smoothstep(0.04 + frac * 0.78, 0.08 + frac * 0.78, aerialP);
                  if (reveal <= 0.01) return null;
                  const fx = lerp(-9.4, 2.8, frac);
                  const fz = -1.0 + (fi % 2 === 0 ? -0.22 : 0.22);
                  return (
                    <mesh
                      key={fi}
                      position={[fx, 0.168, fz]}
                      rotation={[-Math.PI / 2, 0, 0]}
                      scale={[1.55 * reveal, 0.78 * reveal, 1]}
                      onUpdate={(m) => m.layers.set(NOINK)}
                    >
                      <circleGeometry args={[0.17, 14]} />
                      <meshBasicMaterial color="#252b36" transparent opacity={0.82 * reveal} />
                    </mesh>
                  );
                })}
                {/* White picket fence along upper sidewalk */}
                {Array.from({ length: 40 }, (_, i) => -10 + i * 0.5).map((fx) => (
                  <mesh key={fx} position={[fx, 0.38, -1.85]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.1, 0.55, 0.06]} /></mesh>
                ))}
                {/* Left suburban cream house with pitched terracotta roof & 4-pane windows */}
                <group position={[-4.8, 0, -4.4]}>
                  <mesh position={[0, 1.5, 0]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[3.4, 3.0, 2.8]} /></mesh>
                  <mesh position={[0, 3.65, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.roof} castShadow><coneGeometry args={[2.8, 1.4, 4]} /></mesh>
                  <mesh position={[-0.85, 1.75, 1.42]} material={mats.windowDay}><planeGeometry args={[0.72, 0.78]} /></mesh>
                  <mesh position={[0.85, 1.75, 1.42]} material={mats.windowDay}><planeGeometry args={[0.72, 0.78]} /></mesh>
                </group>
                {/* Center-Right 2-Story ORANGE-BRICK SCHOOL BUILDING with white flat roof cornice & dense 4-pane windows! */}
                <group position={[1.2, 0, -4.6]}>
                  <mesh position={[0, 1.85, 0]} material={mats.brickSchool} castShadow receiveShadow><boxGeometry args={[5.4, 3.7, 3.4]} /></mesh>
                  <mesh position={[0, 3.76, 0]} material={mats.fenceWhite} castShadow receiveShadow><boxGeometry args={[5.65, 0.22, 3.65]} /></mesh>
                  {[-1.7, 0, 1.7].map((wx) => (
                    <React.Fragment key={wx}>
                      <mesh position={[wx, 2.65, 1.72]} material={mats.windowDay}><planeGeometry args={[0.82, 0.86]} /></mesh>
                      <mesh position={[wx, 1.25, 1.72]} material={mats.windowDay}><planeGeometry args={[0.82, 0.86]} /></mesh>
                    </React.Fragment>
                  ))}
                  {/* School side windows */}
                  <mesh position={[-2.72, 2.65, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.windowDay}><planeGeometry args={[0.82, 0.86]} /></mesh>
                  <mesh position={[-2.72, 1.25, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.windowDay}><planeGeometry args={[0.82, 0.86]} /></mesh>
                </group>
                {/* Far-right cozy brown house */}
                <group position={[7.0, 0, -4.4]}>
                  <mesh position={[0, 1.45, 0]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[3.2, 2.9, 2.8]} /></mesh>
                  <mesh position={[0, 3.55, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.roof} castShadow><coneGeometry args={[2.7, 1.35, 4]} /></mesh>
                </group>
                {/* Round trees & slender black streetlights casting crisp parallel shadows! */}
                {[-7.2, -2.0, 4.6, -3.4].map((tx, idx) => (
                  <group key={idx} position={[tx, 0, idx === 3 ? 6.6 : -2.6]}>
                    <mesh position={[0, 0.75, 0]} material={mats.trunk} castShadow><cylinderGeometry args={[0.1, 0.14, 1.5, 8]} /></mesh>
                    <mesh position={[0, 1.85, 0]} material={mats.treeGreen} castShadow><sphereGeometry args={[0.85, 14, 14]} /></mesh>
                  </group>
                ))}
                {[-5.6, -0.6, 4.4].map((lx) => (
                  <mesh key={lx} position={[lx, 1.1, -0.45]} material={mats.darkSteel} castShadow><cylinderGeometry args={[0.04, 0.05, 2.2, 8]} /></mesh>
                ))}
              </group>
              {/* HUGE MINT-GREEN FLOATING "94" popping smoothly in above the brick school building! */}
              {aerial94Alpha > 0.01 && (
                <mesh
                  position={[-0.6, 5.45, 0.8]}
                  rotation={[-0.48, -0.42, -0.15]}
                  scale={[aerial94Scale, aerial94Scale, 1]}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <planeGeometry args={[3.4, 2.15]} />
                  <meshBasicMaterial map={epTex.floating94} transparent opacity={aerial94Alpha} depthWrite={false} toneMapped={false} />
                </mesh>
              )}
            </group>
          )}

          {/* Finn walking past bench (#02), on street (#03), or counting closely (#07/#09) */}
          {t < B2.classroom && (
            <group position={[t < B2.school_walk ? finnBenchX : finnCountX, 0.16, -1.5]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </group>
          )}
          {/* Neighbor on sidewalk */}
          {t < B2.school_walk && (
            <group position={[1.8, 0.16, -1.6]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.town[0].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </group>
          )}

          {/* Postman briskly walking (Morning #23 -> Afternoon #24 -> Deep Sunset #25 with wall silhouette shadow!) */}
          {t >= B2.postman && t < 39.55 && (
            <group position={[postmanX, 0.16, -1.5]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              {/* Deep Sunset Silhouette Shadow cast diagonally onto the sunlit house wall behind Postman (matches ORIG #25!) */}
              {isPostmanSunset && (
                <group position={[0.55, 0.96, -1.52]} rotation={[0, 0, -0.06]}>
                  <mesh position={[0, 0.42, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <circleGeometry args={[0.32, 18]} />
                    <meshBasicMaterial color="#2b1708" transparent opacity={0.42} depthWrite={false} />
                  </mesh>
                  <mesh position={[0.24, 0.48, 0]} rotation={[0, 0, -0.25]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.38, 0.14]} />
                    <meshBasicMaterial color="#2b1708" transparent opacity={0.42} depthWrite={false} />
                  </mesh>
                  <mesh position={[-0.02, -0.08, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.42, 0.72]} />
                    <meshBasicMaterial color="#2b1708" transparent opacity={0.38} depthWrite={false} />
                  </mesh>
                </group>
              )}
              <mesh position={[0, 0.96, 0]} material={cards.postman.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </group>
          )}

          {/* Mama carrying Finn along white picket fence (both main scene & sepia flashback!) */}
          {(isCarryMom || isFlashbackMom) && (
            <group position={[momCarryX, 0.16 + Math.abs(Math.sin(runFast * Math.PI * 2)) * 0.1, -1.5]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.4, 0.5]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
              <mesh position={[0.36, 1.14, 0.14]} rotation={[0, 0, -0.22]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.52]} /></mesh>
            </group>
          )}

          {/* Shot #41 (55.82-57.35s): Mia chasing bright red/yellow diamond kite down sunlit suburban street! */}
          {t >= B2.mia_bridge && t < 57.35 && (
            <>
              <group position={[miaStreetX, 0.16, -1.5]}>
                <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 0.4]} /></mesh>
                <mesh position={[0, 0.78, 0]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.94, 1.56]} /></mesh>
              </group>
              {/* Animated flying diamond kite soaring & waving in the blue sky top-right! */}
              <AnimatedKite position={[miaStreetX + 1.85, 4.15, -2.2]} t={t} stuck={false} storm={false} scale={1.12} />
            </>
          )}

          {/* Shot #42 (57.35-58.55s): Tiny Mia sprinting straight across wide mid-slate asphalt road toward green meadow! */}
          {t >= 57.35 && t < 58.55 && (
            <group position={[0.25, 0.04, miaRoadZ]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.85, 0.36]} /></mesh>
              <mesh position={[0, 0.78, 0]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
            </group>
          )}

          {/* Dedicated 3D Hero Sneaker Station (x = 6.0): Yellow Finn (99/93/92), Mid-Stride Purple Freeze (1->0), Golden Postman (100), Green Mama (100)! */}
          <group position={[6.0, 0.16, -0.35]}>
            <Sneaker3D
              rotation={[0, -0.22, 0]}
              upperColor={
                (t >= B2.postman && t < B2.mom_special) || isFlashbackPostman
                  ? "#d9ab64"
                  : "#eef2f6"
              }
              accentColor={
                t >= B2.freeze_rule && t < B2.school_walk
                  ? "#b83278"
                  : (t >= B2.postman && t < B2.mom_special) || isFlashbackPostman
                    ? "#23508a"
                    : t >= B2.mom_counter && !isSepiaSuburb
                      ? "#1f8a5b"
                      : "#dba029"
              }
              legColor={t >= B2.freeze_rule && t < B2.school_walk ? "#4d236b" : "#1d222e"}
              counterTex={epTex.shoeCounter.tex}
              showPair={!(t >= B2.freeze_rule && t < 5.48) && !(t >= B2.mom_counter && t < B2.mia_bridge)}
              stepLift={purpleStepLift}
              stepTilt={purpleStepTilt}
            />
          </group>
        </>
      )}

      {/* ============================================================ WORLD 2: CLASSROOM (Shot #11) */}
      {world === "classroom" && (
        <>
          <color attach="background" args={["#e8dcc4"]} />
          <ambientLight intensity={0.56} color="#fff5e4" />
          <directionalLight
            position={[4, 8, 6]}
            intensity={1.95}
            color="#fff3db"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-camera-left={-8}
            shadow-camera-right={8}
            shadow-camera-top={8}
            shadow-camera-bottom={-8}
          />

          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.sidewalk} receiveShadow><planeGeometry args={[12, 12]} /></mesh>
          <mesh position={[-3.15, 2.4, -3.2]} material={mats.terracottaWall} castShadow receiveShadow><boxGeometry args={[4.4, 5.2, 0.35]} /></mesh>
          <mesh position={[3.15, 2.4, -3.2]} material={mats.terracottaWall} castShadow receiveShadow><boxGeometry args={[4.4, 5.2, 0.35]} /></mesh>
          {/* Bright recessed open entrance alcove directly behind center desk + dark-green framed chalkboard above! */}
          <mesh position={[0, 2.4, -3.45]} receiveShadow><planeGeometry args={[2.1, 5.2]} /><meshStandardMaterial color="#e6e1d6" roughness={0.85} /></mesh>
          <mesh position={[0, 2.28, -3.34]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.95, 1.05]} />
            <meshBasicMaterial map={epTex.chalkboard.tex} />
          </mesh>

          {[-1.24, 0, 1.24].map((dx, idx) => (
            <group key={dx} position={[dx, 0, -0.85]}>
              <mesh position={[0, 0.62, 0.22]} material={mats.woodDesk} castShadow receiveShadow><boxGeometry args={[1.14, 0.56, 0.54]} /></mesh>
              <mesh position={[0, 0.92, 0.22]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[1.22, 0.06, 0.62]} /></mesh>
              <mesh position={[-0.48, 0.18, 0.22]} material={mats.darkSteel} castShadow><boxGeometry args={[0.06, 0.38, 0.06]} /></mesh>
              <mesh position={[0.48, 0.18, 0.22]} material={mats.darkSteel} castShadow><boxGeometry args={[0.06, 0.38, 0.06]} /></mesh>
              <mesh
                position={[0, 1.18, -0.14]}
                material={idx === 1 ? cards.finn.mat : idx === 0 ? cards.town[3].mat : cards.town[2].mat}
                onUpdate={(m) => m.layers.set(NOINK)}
              >
                <planeGeometry args={[1.08, 1.8]} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* ============================================================ WORLD 3: NIGHT SUBURB + WAGON + HANDS PULLING SHOES */}
      {world === "night_suburb" && (
        <>
          <color attach="background" args={[t < B2.night_street ? "#86b4e0" : "#0b1428"]} />
          <fog attach="fog" args={[t < B2.night_street ? "#bfd9f2" : "#0b1428", 12, 34]} />
          <ambientLight intensity={t < B2.night_street ? 0.56 : 0.28} color={t < B2.night_street ? "#e8f2ff" : "#4b6e9e"} />
          <hemisphereLight args={[t < B2.night_street ? "#cce5ff" : "#3a5c8a", "#141d2e", t < B2.night_street ? 0.85 : 0.58]} />
          <directionalLight
            position={[8, 14, 9]}
            intensity={t < B2.night_street ? 2.1 : 0.85}
            color={t < B2.night_street ? "#fff5e0" : "#89b2e8"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
          />
          <pointLight position={[0.2, 3.6, -1.6]} intensity={t < B2.night_street ? 2.0 : 12.0} distance={14} decay={1.7} color="#ffd082" />
          <pointLight position={[3.6, 2.2, 0.4]} intensity={t >= B2.sneeze_freeze && t < B2.shoes_off ? 6.5 : 2.0} distance={8} color="#82d8ff" />
          <pointLight position={[-3.3, 1.6, 1.4]} intensity={6.5} distance={8} color="#7eb8f5" />
          <pointLight position={[-7.1, 2.0, 0.8]} intensity={5.8} distance={8} color="#8bb8f2" />

          <mesh position={[-1, 0, 1.5]} rotation={[-Math.PI / 2, 0, 0]} material={t < B2.night_street ? mats.dayAsphalt : mats.asphalt} receiveShadow><planeGeometry args={[36, 8]} /></mesh>
          <mesh position={[-1, 0.08, -1.6]} material={mats.sidewalk} receiveShadow><boxGeometry args={[36, 0.16, 3.2]} /></mesh>
          <mesh position={[-1, 0.55, -3.1]} material={mats.fenceWhite} castShadow><boxGeometry args={[32, 0.07, 0.06]} /></mesh>
          {Array.from({ length: 48 }, (_, i) => -11.5 + i * 0.5).map((fx) => (
            <mesh key={fx} position={[fx, 0.58, -3.1]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.12, 0.96, 0.07]} /></mesh>
          ))}

          {[-8.4, -3.4, 1.6, 6.6].map((hx) => (
            <group key={hx} position={[hx, 0, -5.2]}>
              <mesh position={[0, 2.2, 0]} material={t < B2.night_street ? mats.greySiding : mats.darkSteel} castShadow receiveShadow><boxGeometry args={[4.4, 4.4, 3.2]} /></mesh>
              {/* Two-story crisp 4-pane house windows (matches Original Shots #12-#18!) */}
              <mesh position={[-1.0, 1.7, 1.63]} material={t < B2.night_street ? mats.windowDay : mats.windowGlow} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.98, 1.08]} /></mesh>
              <mesh position={[1.0, 1.7, 1.63]} material={t < B2.night_street ? mats.windowDay : mats.windowGlow} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.98, 1.08]} /></mesh>
              <mesh position={[-1.0, 3.35, 1.63]} material={t < B2.night_street ? mats.windowDay : mats.windowGlow} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.98, 1.08]} /></mesh>
              <mesh position={[1.0, 3.35, 1.63]} material={t < B2.night_street ? mats.windowDay : mats.windowGlow} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.98, 1.08]} /></mesh>
            </group>
          ))}

          {/* Shot #13: Glowing amber night lamppost + round illuminated green tree canopy right beside it! */}
          <group position={[0.2, 0.16, -2.75]}>
            <mesh position={[0, 2.0, 0]} material={mats.darkSteel} castShadow><cylinderGeometry args={[0.07, 0.09, 4.0, 10]} /></mesh>
            <mesh position={[0.25, 3.92, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkSteel}><cylinderGeometry args={[0.04, 0.04, 0.55, 8]} /></mesh>
            <mesh position={[0.5, 3.84, 0.1]} material={mats.lampGlow}><sphereGeometry args={[0.18, 12, 12]} /></mesh>
            <sprite position={[0.5, 3.84, 0.1]} scale={[2.6, 2.6, 1]} material={mats.glowWarm} onUpdate={(m) => m.layers.set(NOINK)} />
          </group>
          {t >= B2.night_street && (
            <group position={[0.95, 0.16, -3.55]}>
              <mesh position={[0, 1.25, 0]} material={mats.trunk} castShadow><cylinderGeometry args={[0.16, 0.2, 2.5, 10]} /></mesh>
              <mesh position={[0, 2.85, 0]} material={mats.treeGreen} castShadow receiveShadow><sphereGeometry args={[1.15, 16, 16]} /></mesh>
            </group>
          )}

          {/* Shot 7 (ref_part1 r2c2): Man pulling wooden spoked-wheel cart with elderly woman inside + ground shadows! */}
          {t < B2.night_street && (
            <group position={[wagonX, 0.16, -1.2]}>
              <mesh position={[-1.35, 0.015, 0.05]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[0.15, 0.015, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[2.0, 1.15]} /></mesh>
              <mesh position={[-1.35, 0.96, 0.05]} material={cards.puller.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.12, 1.88]} /></mesh>
              <mesh position={[-0.78, 0.62, 0.12]} rotation={[0, 0, 0.42]} material={mats.woodWarm} castShadow><boxGeometry args={[1.1, 0.07, 0.07]} /></mesh>
              <mesh position={[0.15, 0.62, 0]} material={mats.wagonWood} castShadow receiveShadow><boxGeometry args={[1.42, 0.48, 0.82]} /></mesh>
              {/* Detailed 3D spoked wooden wagon wheel (torus rim + hub + 8 spokes!) */}
              <group position={[0.15, 0.36, 0.46]} rotation={[0, 0, -wagonX * 2.2]}>
                <mesh material={mats.woodWarm} castShadow><torusGeometry args={[0.34, 0.04, 10, 24]} /></mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.darkSteel} castShadow><cylinderGeometry args={[0.07, 0.07, 0.09, 12]} /></mesh>
                {[0, 1, 2, 3].map((si) => (
                  <mesh key={si} rotation={[0, 0, (si * Math.PI) / 4]} material={mats.woodWarm} castShadow>
                    <boxGeometry args={[0.66, 0.035, 0.035]} />
                  </mesh>
                ))}
              </group>
              <mesh position={[0.15, 1.18, -0.05]} material={cards.elder.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.05, 1.74]} /></mesh>
            </group>
          )}

          {/* Shot #13 (19.95-21.45s): Solitary frozen resident standing rigidly beneath glowing night lamppost! */}
          {t >= B2.night_street && t < 21.45 && (
            <group position={[-0.25, 0.16, -1.55]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.town[3].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.12, 1.88]} /></mesh>
            </group>
          )}

          {/* Shot #14 (21.45-23.66s): Frozen purple-sweater man facing front with bright warm 4-pane house window behind his right shoulder! */}
          {t >= 21.45 && t < B2.sneeze_freeze && (
            <group position={[1.65, 0.16, -1.2]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 0.5]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.frozenMan.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
            </group>
          )}

          {/* Shots #15 & #16 (23.66-27.69s): Frozen sneezing blue neighbor + Finn facing LEFT watching him! */}
          <group position={[3.55, 0.16, -1.2]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 0.5]} /></mesh>
            <mesh position={[0, 0.96, 0]} material={cards.sneeze.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
            {/* Crisp tiny white sneeze droplets suspended mid-air spraying right from his mouth (zero glare over face!) */}
            {FROST_SPECKS.map((sp, i) => (
              <mesh key={i} position={[0.08 + Math.abs(sp.x) * 0.44, 0.92 + sp.y * 0.28, 0.08 + (i % 3) * 0.02]} material={mats.frostMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <circleGeometry args={[sp.s * 0.46, 8]} />
              </mesh>
            ))}
          </group>
          {t >= B2.sneeze_freeze && t < 25.55 && (
            <group position={[4.45, 0.16, -1.05]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.12, 0.46]} /></mesh>
              <mesh position={[0, 0.94, 0]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.14, 1.9]} /></mesh>
            </group>
          )}

          {/* Shot #17 (27.69-29.25s): RED 0 Sneaker with TWO CARTOON HANDS desperately tugging heel & toe! */}
          <group position={[-3.4, 0.16, -0.35]}>
            <Sneaker3D
              rotation={[0, -0.16, 0]}
              upperColor="#d2d9e3"
              accentColor="#4a7c59"
              counterTex={epTex.shoeCounter.tex}
              pullHands={true}
              pullTug={Math.sin(t * 28)}
            />
          </group>

          {/* Shot #18 (29.25-30.65s): COMEDY TWO-SHOT ("Wir haben es probiert.") — Mama bent forward straining & yanking Finn's frozen legs! */}
          {t >= 29.25 && (
            <group position={[-7.15, 0.16, -1.2]}>
              <mesh position={[0.02, 0.015, 0.04]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.75, 0.68]} /></mesh>
              {/* Frozen Finn standing right, shivering slightly from Mama's vigorous yanks (whole grimacing face visible above Mama!) */}
              <mesh position={[0.24 + Math.sin(t * 28) * 0.025, 1.0, -0.05]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
              {/* Mama on left crouched/leaning forward yanking Finn's legs! */}
              <mesh position={[-0.32 + Math.sin(t * 28) * 0.045, 0.72, 0.12]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.22, 2.02]} /></mesh>
            </group>
          )}
        </>
      )}

      {/* ============================================================ WORLD 4: OPA'S COZY LIVING ROOM + WINDOW POV + SHOCKED FINN (#19, #21, #22, #27) */}
      {world === "living_room" && (
        <>
          <color attach="background" args={[isFlashbackOpa ? "#756a5b" : "#362113"]} />
          <ambientLight intensity={isFlashbackOpa ? 0.62 : 0.42} color={isFlashbackOpa ? "#e0d4c2" : "#ffd9ad"} />
          <directionalLight
            position={[3.2, 6.2, 4.5]}
            intensity={1.45}
            color="#ffda9e"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-camera-left={-8}
            shadow-camera-right={10}
            shadow-camera-top={8}
            shadow-camera-bottom={-8}
          />
          <pointLight position={[1.1, 2.2, -0.6]} intensity={9.5} distance={10} decay={1.7} color="#ffbe6b" />
          <pointLight position={[3.6, 2.2, 0.8]} intensity={7.5} distance={10} decay={1.8} color="#ffcf8c" />
          <pointLight position={[7.6, 2.2, 0.8]} intensity={5.2} distance={10} color="#dceeff" />

          <mesh position={[3.0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.porchWood} receiveShadow><planeGeometry args={[20, 12]} /></mesh>
          <mesh position={[1.0, 2.4, -2.8]} material={mats.roomWall} receiveShadow><boxGeometry args={[10.5, 5.2, 0.3]} /></mesh>
          {/* Shot #19: Framed painting top-left + deep-red sofa + glowing table lamp on right (matches ORIG #19!) */}
          <mesh position={[-0.78, 2.22, -2.6]} material={mats.woodWarm} castShadow><boxGeometry args={[1.25, 0.88, 0.08]} /></mesh>
          <mesh position={[-0.78, 2.22, -2.54]} material={mats.houseSiding}><planeGeometry args={[1.05, 0.68]} /></mesh>

          <mesh position={[-0.18, 0.36, -1.85]} material={mats.sofaRed} castShadow receiveShadow><boxGeometry args={[1.95, 0.65, 1.0]} /></mesh>
          <mesh position={[-0.18, 0.95, -2.28]} material={mats.sofaRed} castShadow receiveShadow><boxGeometry args={[1.95, 1.25, 0.24]} /></mesh>
          <mesh position={[1.12, 0.5, -1.85]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[0.68, 1.0, 0.68]} /></mesh>
          <mesh position={[1.12, 1.32, -1.85]} material={mats.lampGlow}><cylinderGeometry args={[0.20, 0.34, 0.44, 16]} /></mesh>
          <sprite position={[1.12, 1.36, -1.72]} scale={[2.4, 2.4, 1]} material={mats.glowWarm} onUpdate={(m) => m.layers.set(NOINK)} />

          {/* Sunlit cream window peeking cleanly behind skeptical/shocked Finn at x = 3.6 (#21 & #27) */}
          <mesh position={[3.95, 2.05, -2.62]} material={mats.doorTrim} castShadow><boxGeometry args={[1.35, 1.85, 0.1]} /></mesh>
          <mesh position={[3.95, 2.05, -2.56]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.12, 1.62]} /></mesh>

          <mesh position={[-0.18, 1.08, -1.55]} material={cards.opa.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
          {t < B2.didnt_believe && (
            <mesh position={[0.42, 0.78, 0.62]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.28, 2.12]} /></mesh>
          )}
          {t >= B2.didnt_believe && !isFlashbackOpa && (
            <mesh position={[3.6, 0.96, -1.2]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
          )}

          {/* Shot #22 (35.71-37.07s): Open living-room window frame at x = 7.6 looking OUT at tiny Postman walking past across the street! */}
          <group position={[7.6, 0, -2.2]}>
            <mesh position={[0, 0.65, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[4.4, 1.3, 0.25]} /></mesh>
            <mesh position={[0, 3.25, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[4.4, 1.5, 0.25]} /></mesh>
            <mesh position={[-1.8, 2.0, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[1.0, 2.0, 0.25]} /></mesh>
            <mesh position={[1.8, 2.0, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[1.0, 2.0, 0.25]} /></mesh>
            {/* Warm crimson curtain / interior trim framing right edge + wooden window sill */}
            <mesh position={[1.18, 2.0, 0.16]} material={mats.sofaRed} castShadow><boxGeometry args={[0.38, 2.6, 0.14]} /></mesh>
            <mesh position={[0, 1.32, 0.14]} material={mats.doorTrim} castShadow><boxGeometry args={[2.55, 0.1, 0.2]} /></mesh>
            {/* Sunny street, white picket fence & across-street house WITH 4-pane windows visible OUTSIDE! */}
            <mesh position={[0, 2.2, -5.2]} material={mats.houseSiding}><boxGeometry args={[8.5, 6, 0.4]} /></mesh>
            <mesh position={[-1.0, 2.45, -4.95]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.0]} /></mesh>
            <mesh position={[0.45, 2.45, -4.95]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.0]} /></mesh>
            <mesh position={[0.45, 1.45, -4.95]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.0]} /></mesh>
            <mesh position={[0, 1.4, -3.5]} material={mats.fenceWhite}><boxGeometry args={[5.5, 0.08, 0.06]} /></mesh>
            {Array.from({ length: 14 }, (_, i) => -2.2 + i * 0.35).map((fx) => (
              <mesh key={fx} position={[fx, 1.3, -3.5]} material={mats.fenceWhite}><boxGeometry args={[0.07, 0.55, 0.05]} /></mesh>
            ))}
            {/* Tiny blue-capped Postman walking past right outside the window! */}
            <mesh position={[postmanX, 1.32, -2.9]} material={cards.postman.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.82, 1.36]} /></mesh>
          </group>
        </>
      )}

      {/* ============================================================ WORLD 5: SEPIA FLOOD FLASHBACK (ref_part1 r3c2!) */}
      {world === "flood_flashback" && (
        <>
          <color attach="background" args={["#9aa0a6"]} />
          <fog attach="fog" args={["#8d9399", 5, 22]} />
          <ambientLight intensity={0.68} color="#dce0e4" />
          <directionalLight
            position={[5, 10, 7]}
            intensity={1.45}
            color="#e8eaec"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-camera-left={-10}
            shadow-camera-right={10}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />

          {/* Rising grey floodwater surface covering waist-high! */}
          <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floodWater} receiveShadow>
            <planeGeometry args={[28, 24]} />
          </mesh>
          {/* Half-submerged grey house with crisp 4-pane mullioned windows & fence behind Opa */}
          <mesh position={[0, 2.0, -4.2]} castShadow receiveShadow><boxGeometry args={[7.5, 4.4, 2.0]} /><meshStandardMaterial color="#7d8288" roughness={0.88} /></mesh>
          <mesh position={[-1.4, 1.35, -3.15]}><boxGeometry args={[1.0, 2.0, 0.1]} /><meshStandardMaterial color="#594a3f" roughness={0.85} /></mesh>
          <mesh position={[-1.3, 2.95, -3.15]} material={mats.windowFlood}><planeGeometry args={[1.05, 1.1]} /></mesh>
          <mesh position={[0.4, 2.95, -3.15]} material={mats.windowFlood}><planeGeometry args={[1.05, 1.1]} /></mesh>
          <mesh position={[0.4, 1.65, -3.15]} material={mats.windowFlood}><planeGeometry args={[1.05, 1.1]} /></mesh>
          {Array.from({ length: 18 }, (_, i) => -4.2 + i * 0.5).map((fx) => (
            <mesh key={fx} position={[fx, 1.15, -2.4]} castShadow><boxGeometry args={[0.12, 0.95, 0.06]} /><meshStandardMaterial color="#8c9096" /></mesh>
          ))}

          {/* Opa wading waist-deep through floodwater (full head + glasses + white beard clearly above water + shadow & ripples!) */}
          <group position={[lerp(-0.7, 0.7, clamp01((t - (B2.opa_story + 1.55)) / 2.4)), 0, -1.2]}>
            <mesh position={[0, 0.93, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.15, 0.65]} />
            </mesh>
            <mesh position={[0, 0.98, 0]} material={cards.opa.mat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.18, 1.96]} />
            </mesh>
            {/* Concentric white water ripple rings around Opa as he wades! */}
            <mesh position={[-0.18, 0.94, 0.05]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <ringGeometry args={[0.42, 0.48, 28]} />
              <meshBasicMaterial color="#e8eef2" transparent opacity={0.55} />
            </mesh>
            <mesh position={[-0.45, 0.935, 0.05]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <ringGeometry args={[0.62, 0.67, 28]} />
              <meshBasicMaterial color="#e8eef2" transparent opacity={0.32} />
            </mesh>
          </group>
        </>
      )}

      {/* ============================================================ WORLD 6: ANGLED 3/4 KITCHEN WINDOW (MAMA + OUTSIDE HOUSE WITH WINDOWS, ref_part2 r1c1!) */}
      {world === "kitchen_window" && (
        <>
          <color attach="background" args={["#946b3e"]} />
          <ambientLight intensity={0.48} color="#ffe7c7" />
          <directionalLight
            position={[3.5, 6.0, 3.8]}
            intensity={1.75}
            color="#ffe5be"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
          />
          <pointLight position={[0.4, 2.6, 1.2]} intensity={5.2} distance={10} color="#ffd89e" />

          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.porchWood} receiveShadow><planeGeometry args={[12, 12]} /></mesh>
          {/* Left receding angled kitchen wall + dark-blue hallway doorframe on left edge (matches Original Part 1 Col 6!) */}
          <mesh position={[-2.15, 2.3, -0.4]} rotation={[0, Math.PI / 2, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[5.5, 4.8, 0.22]} /></mesh>
          <mesh position={[-2.02, 1.55, 0.35]} rotation={[0, Math.PI / 2, 0]} material={mats.darkSteel} castShadow><boxGeometry args={[0.95, 3.1, 0.1]} /></mesh>
          {/* Kitchen counter base + overhanging countertop lip casting crisp shadow! */}
          <mesh position={[-0.1, 0.56, -1.85]} material={mats.counterMat} castShadow receiveShadow><boxGeometry args={[4.4, 1.12, 0.92]} /></mesh>
          <mesh position={[-0.1, 1.14, -1.8]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[4.55, 0.08, 1.06]} /></mesh>
          {/* Wall with framed white kitchen window looking out at neighboring house WITH 4-pane windows! */}
          <mesh position={[0, 0.75, -2.5]} material={mats.roomWall} receiveShadow><boxGeometry args={[10, 1.5, 0.24]} /></mesh>
          <mesh position={[0, 3.35, -2.5]} material={mats.roomWall} receiveShadow><boxGeometry args={[10, 1.6, 0.24]} /></mesh>
          <mesh position={[-2.4, 2.0, -2.5]} material={mats.roomWall} receiveShadow><boxGeometry args={[2.8, 1.8, 0.24]} /></mesh>
          <mesh position={[2.4, 2.0, -2.5]} material={mats.roomWall} receiveShadow><boxGeometry args={[2.8, 1.8, 0.24]} /></mesh>
          {/* Crisp white window frame & sill casting subtle shadow */}
          <mesh position={[0, 2.52, -2.38]} material={mats.fenceWhite} castShadow><boxGeometry args={[2.1, 0.1, 0.14]} /></mesh>
          <mesh position={[0, 1.48, -2.38]} material={mats.fenceWhite} castShadow><boxGeometry args={[2.1, 0.1, 0.16]} /></mesh>
          <mesh position={[-1.02, 2.0, -2.38]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.1, 1.1, 0.14]} /></mesh>
          <mesh position={[1.02, 2.0, -2.38]} material={mats.fenceWhite} castShadow><boxGeometry args={[0.1, 1.1, 0.14]} /></mesh>
          <mesh position={[0, 2.0, -2.38]} material={mats.fenceWhite}><boxGeometry args={[0.06, 1.04, 0.08]} /></mesh>
          {/* Sunny blue sky + neighboring house WITH crisp 4-pane windows visible OUTSIDE the kitchen window! */}
          <mesh position={[0, 3.2, -6.4]}><planeGeometry args={[14, 8]} /><meshBasicMaterial color="#9bc7f0" /></mesh>
          <mesh position={[-0.25, 1.95, -5.2]} material={mats.houseSiding}><boxGeometry args={[5.2, 3.4, 0.4]} /></mesh>
          <mesh position={[-0.25, 3.9, -5.2]} material={mats.roof}><boxGeometry args={[5.6, 0.65, 0.6]} /></mesh>
          <mesh position={[-0.85, 2.05, -4.95]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.72, 0.78]} /></mesh>
          <mesh position={[0.15, 2.05, -4.95]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.72, 0.78]} /></mesh>
          <mesh position={[-0.35, 1.38, -3.4]} material={cards.postman.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
          {/* Mama standing on right side of kitchen with crisp floor contact shadow! */}
          <mesh position={[0.45, 0.015, -1.05]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.22, 0.5]} /></mesh>
          <mesh position={[0.45, 0.96, -1.05]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
        </>
      )}

      {/* ============================================================ WORLD 7: PINK CHECKERED CANDY SHOP (#29-#33!) */}
      {world === "candy_shop" && (
        <>
          <color attach="background" args={["#eed5e0"]} />
          <ambientLight intensity={0.68} color="#fff5fa" />
          <directionalLight
            position={[6, 10, 6]}
            intensity={1.65}
            color="#fff9f0"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-camera-left={-12}
            shadow-camera-right={10}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />

          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.candyFloor} receiveShadow><planeGeometry args={[22, 12]} /></mesh>
          {/* Main shelf wall (x = -2.8 .. +9.0) */}
          <mesh position={[3.0, 2.4, -2.6]} material={mats.candyWall} receiveShadow><boxGeometry args={[12.5, 5.2, 0.3]} /></mesh>
          <mesh position={[0, 3.05, -2.42]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[2.5, 0.68]} />
            <meshBasicMaterial map={epTex.candySign.tex} />
          </mesh>
          {/* 4 dense rows of clean white candy jars with colorful lids (matches ORIG #29, #31, #33!) */}
          {[0.82, 1.38, 1.94, 2.50].map((sy, ri) => (
            <group key={sy}>
              <mesh position={[0, sy, -2.28]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[5.8, 0.08, 0.45]} /></mesh>
              {[-2.2, -1.45, -0.7, 0.05, 0.8, 1.55, 2.25].map((jx, ji) => (
                <group key={jx} position={[jx, sy + 0.2, -2.24]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.145, 0.145, 0.31, 12]} />
                    <meshStandardMaterial color="#f5f0f2" roughness={0.42} />
                  </mesh>
                  <mesh position={[0, 0.175, 0]} castShadow>
                    <cylinderGeometry args={[0.155, 0.155, 0.06, 12]} />
                    <meshStandardMaterial color={["#ff5c7a", "#3db8d9", "#f5be3d", "#5bc972", "#9e7bf5", "#ff8730", "#ff6ea0"][(ji + ri * 2) % 7]} roughness={0.35} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          {/* Pink candy display pedestal with large red-lid jar */}
          {t < 48.72 && (
            <>
              <mesh position={[0.45, 0.45, -1.25]} material={mats.candyWall} castShadow receiveShadow><boxGeometry args={[0.75, 0.9, 0.75]} /></mesh>
              <mesh position={[0.45, 1.06, -1.25]} castShadow><cylinderGeometry args={[0.18, 0.18, 0.34, 14]} /><meshStandardMaterial color="#f7f2f4" roughness={0.35} /></mesh>
              <mesh position={[0.45, 1.25, -1.25]} castShadow><cylinderGeometry args={[0.19, 0.19, 0.07, 14]} /><meshStandardMaterial color="#e83b5c" roughness={0.3} /></mesh>
            </>
          )}

          {/* Shots #29 & #31 (44.57-48.03s): Finn in main candy shop aisle */}
          {t < B2.mom_carries && (
            <>
              <mesh position={[-0.25, 0.015, -1.1]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[-0.25, 0.96, -1.1]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </>
          )}

          {/* Shot #32 (48.03-48.72s): OPEN GLASS SHOP DOORWAY STATION (x = -5.4) — Mama running in from sunny yard toward smiling Finn! */}
          <group position={[-5.4, 0, 0]}>
            <mesh position={[-1.6, 2.4, -2.6]} material={mats.candyWall} receiveShadow><boxGeometry args={[1.8, 5.2, 0.3]} /></mesh>
            <mesh position={[1.6, 2.4, -2.6]} material={mats.candyWall} receiveShadow><boxGeometry args={[1.8, 5.2, 0.3]} /></mesh>
            <mesh position={[0, 3.65, -2.6]} material={mats.candyWall} receiveShadow><boxGeometry args={[1.8, 2.3, 0.3]} /></mesh>
            {/* Cream wooden shop doorway casing */}
            <mesh position={[0, 2.52, -2.45]} material={mats.doorTrim} castShadow><boxGeometry args={[1.64, 0.14, 0.24]} /></mesh>
            <mesh position={[-0.78, 1.26, -2.45]} material={mats.doorTrim} castShadow><boxGeometry args={[0.14, 2.54, 0.24]} /></mesh>
            <mesh position={[0.78, 1.26, -2.45]} material={mats.doorTrim} castShadow><boxGeometry args={[0.14, 2.54, 0.24]} /></mesh>
            {/* Sunny blue sky, green lawn & round green tree visible OUTSIDE the candy shop doorway! */}
            <mesh position={[0, 2.8, -6.5]}><planeGeometry args={[12, 8]} /><meshBasicMaterial color="#96c9f2" /></mesh>
            <mesh position={[0, 0.02, -4.6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grass}><planeGeometry args={[10, 4.5]} /></mesh>
            <mesh position={[-0.4, 1.9, -4.6]} material={mats.treeGreen}><sphereGeometry args={[0.95, 14, 14]} /></mesh>
            <mesh position={[-0.4, 0.9, -4.6]} material={mats.trunk}><cylinderGeometry args={[0.12, 0.16, 1.8, 8]} /></mesh>
            {/* Mama running in through doorway + smiling relieved Finn in foreground right! */}
            {t >= B2.mom_carries && t < 48.72 && (
              <>
                <mesh position={[-0.18, 0.015, lerp(-2.4, -1.65, clamp01((t - B2.mom_carries) / 0.69))]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.1, 0.45]} /></mesh>
                <mesh position={[-0.18, 0.96, lerp(-2.4, -1.65, clamp01((t - B2.mom_carries) / 0.69))]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.12, 1.86]} /></mesh>
                <mesh position={[0.42, 0.88, -0.35]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.14, 1.9]} /></mesh>
              </>
            )}
          </group>

          {/* Shot #33 (48.72-49.35s): Side two-shot — Mama on left leaning forward reaching BOTH arms out to pick Finn up! */}
          {t >= 48.72 && (
            <>
              <mesh position={[-0.55, 0.015, -1.15]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[-0.55, 0.96, -1.15]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
              <mesh position={[0.38, 0.015, -1.15]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.48]} /></mesh>
              <mesh position={[0.38, 0.96, -1.15]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </>
          )}

          {/* Shot #30 (45.95-46.85s): Finn's yellow sneaker PAIR on PINK CHECKERED FLOOR hitting RED 0! */}
          <group position={[5.0, 0.02, -0.35]}>
            <Sneaker3D rotation={[0, -0.22, 0]} upperColor="#eef2f6" accentColor="#dba029" counterTex={epTex.shoeCounter.tex} />
          </group>
        </>
      )}

      {/* ============================================================ WORLD 8: ANGLED WARM HALLWAY SHOCK ("Wie?!" ref_part2 r2c1!) */}
      {world === "hallway_shock" && (
        <>
          <color attach="background" args={["#d6bc98"]} />
          <ambientLight intensity={0.62} color="#fff4e0" />
          <directionalLight
            position={[-3.2, 6.0, 4.5]}
            intensity={1.55}
            color="#ffeed4"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
          />
          <pointLight position={[0, 2.6, 1.2]} intensity={4.8} distance={10} color="#ffe5b8" />

          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.porchWood} receiveShadow><planeGeometry args={[10, 10]} /></mesh>
          <mesh position={[0, 2.2, -2.4]} material={mats.houseSiding} receiveShadow><boxGeometry args={[10, 4.8, 0.3]} /></mesh>
          {/* Bright cream recessed hallway doorframes with real 3D casing depth & shadows (matches Original Part 2 Col 2!) */}
          <mesh position={[-0.78, 1.5, -2.18]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[1.18, 2.68, 0.16]} /></mesh>
          <mesh position={[-0.78, 1.5, -2.09]} material={mats.hallwayWall} receiveShadow><planeGeometry args={[0.96, 2.48]} /></mesh>
          <mesh position={[0.72, 1.5, -2.18]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[1.18, 2.68, 0.16]} /></mesh>
          <mesh position={[0.72, 1.5, -2.09]} material={mats.counterMat} receiveShadow><planeGeometry args={[0.96, 2.48]} /></mesh>
          {/* Receding right hallway wall creating subtle corner shadow */}
          <mesh position={[1.85, 2.2, -1.2]} rotation={[0, Math.PI / 2, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[3.5, 4.8, 0.2]} /></mesh>

          <mesh position={[-0.26, 0.96, -1.15]} material={cards.mama.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
          <mesh position={[0.24, 0.96, -1.15]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
        </>
      )}

      {/* ============================================================ WORLD 9: BRIDGE + X-BRACED WATER TOWER + STORM SPRINT */}
      {world === "bridge_storm" && (
        <>
          <color attach="background" args={[lightningPulse > 0.5 ? "#1b3354" : isStorm ? "#071222" : "#6bb5f2"]} />
          <fog attach="fog" args={[lightningPulse > 0.5 ? "#1b3354" : isStorm ? "#071222" : "#b8dcf8", 14, 48]} />

          <ambientLight intensity={lightningPulse > 0.5 ? 1.1 : isStorm ? 0.34 : 0.65} color={isStorm ? "#7fa6d4" : "#e8f3ff"} />
          <hemisphereLight args={[isStorm ? "#4d78ad" : "#cce8ff", isStorm ? "#0f1c2b" : "#5d9960", isStorm ? 0.65 : 0.95]} />
          <directionalLight
            position={[6, 14, 10]}
            intensity={lightningPulse > 0.5 ? 3.2 : isStorm ? 1.05 : 2.3}
            color={isStorm ? "#b8d6ff" : "#fff6e0"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-camera-left={-16}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
          />

          <mesh position={[0, -0.35, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.waterMat} receiveShadow><planeGeometry args={[36, 18]} /></mesh>
          <mesh position={[0, 0.0, 2.5]} rotation={[-Math.PI / 2, 0, 0]} material={isStorm ? mats.stormGrass : mats.grass} receiveShadow><planeGeometry args={[36, 16]} /></mesh>

          {/* Shot #43 (sunny Mia bridge) AND Shot #55 (storm Finn bridge sprint behind dark railing posts!) */}
          {(t < 59.70 || (t >= 78.95 && t < 80.15)) && (
            <group position={[0, 0.28, -1.4]}>
              <mesh position={[0, 0, 0]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[9.5, 0.22, 2.2]} /></mesh>
              <mesh position={[0, 0.85, 1.02]} material={isStorm ? mats.darkSteel : mats.woodWarm} castShadow><boxGeometry args={[9.5, 0.1, 0.1]} /></mesh>
              <mesh position={[0, 0.85, -1.02]} material={isStorm ? mats.darkSteel : mats.woodWarm} castShadow><boxGeometry args={[9.5, 0.1, 0.1]} /></mesh>
              {[-4, -2.5, -1, 0.5, 2, 3.5].map((px) => (
                <React.Fragment key={px}>
                  <mesh position={[px, 0.45, 1.02]} material={isStorm ? mats.darkSteel : mats.woodWarm} castShadow><boxGeometry args={[0.14, 0.9, 0.14]} /></mesh>
                  <mesh position={[px, 0.45, -1.02]} material={isStorm ? mats.darkSteel : mats.woodWarm} castShadow><boxGeometry args={[0.14, 0.9, 0.14]} /></mesh>
                </React.Fragment>
              ))}
              {t < 59.70 && (
                <>
                  <mesh position={[miaBridgeX, 0.125, 0.18]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.9, 0.38]} /></mesh>
                  <mesh position={[miaBridgeX, 0.88, 0.18]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
                </>
              )}
              {t >= 78.95 && t < 80.15 && (
                <>
                  <mesh position={[finnBridgeSprintX, 0.125, 0.12]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.1, 0.44]} /></mesh>
                  <mesh position={[finnBridgeSprintX, 0.98 + finnBob, 0.12]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.14, 1.9]} /></mesh>
                </>
              )}
            </group>
          )}

          {/* Towering Tall 4-Tier X-Braced Steel Lattice Water Tower (hidden during bridge shots #43 & #55!) */}
          {t >= 59.70 && !(t >= 78.95 && t < 80.15) && (
          <group position={[0, 0, -3.5]}>
            <mesh position={[0, 7.65, 0]} material={mats.towerTank} castShadow><cylinderGeometry args={[1.65, 1.65, 2.25, 22]} /></mesh>
            <mesh position={[0, 6.5, 0]} material={mats.darkSteel}><cylinderGeometry args={[1.85, 1.85, 0.16, 22]} /></mesh>
            <mesh position={[0, 9.25, 0]} material={mats.darkSteel}><coneGeometry args={[1.8, 1.05, 22]} /></mesh>
            {/* 4 tall slender angled steel lattice legs */}
            {[
              [-1.22, -1.22, 0.07, -0.07],
              [1.22, -1.22, 0.07, 0.07],
              [-1.22, 1.22, -0.07, -0.07],
              [1.22, 1.22, -0.07, 0.07],
            ].map(([lx, lz, rx, rz], i) => (
              <mesh key={i} position={[lx, 3.25, lz]} rotation={[rx, 0, rz]} material={mats.darkSteel} castShadow>
                <cylinderGeometry args={[0.075, 0.105, 6.7, 10]} />
              </mesh>
            ))}
            {/* 4-tier fine X-bracing crossbars + TANGLED KITE high on right strut (Shot #44!) + warm storm beacon */}
            {[1.2, 2.5, 3.8, 5.1].map((sy) => (
              <group key={sy} position={[0, sy, 0]}>
                <mesh position={[0, 0, 1.1]} material={mats.darkSteel}><boxGeometry args={[2.45, 0.06, 0.06]} /></mesh>
                <mesh position={[0, 0.65, 1.1]} rotation={[0, 0, 0.46]} material={mats.darkSteel}><boxGeometry args={[2.68, 0.048, 0.048]} /></mesh>
                <mesh position={[0, 0.65, 1.1]} rotation={[0, 0, -0.46]} material={mats.darkSteel}><boxGeometry args={[2.68, 0.048, 0.048]} /></mesh>
              </group>
            ))}
            {/* Shots #44-#45: Animated diamond kite TANGLED high up on right lattice strut — fluttering in breeze -> whipping wildly in storm gusts! */}
            <AnimatedKite position={[1.05, 4.55, 1.18]} t={t} stuck={true} storm={isStorm} scale={1.25} />
            {isStorm && (
              <>
                <mesh position={[0, 2.4, 0]} material={mats.lampGlow}><sphereGeometry args={[0.09, 10, 10]} /></mesh>
                <sprite position={[0, 2.4, 0.1]} scale={[0.9, 0.9, 1]} material={mats.glowWarm} onUpdate={(m) => m.layers.set(NOINK)} />
              </>
            )}

            {/* Crackling Jagged White Lightning Bolt behind Water Tower! */}
            {lightningPulse > 0.5 && (
              <group position={[1.55, 5.8, -2.5]}>
                <mesh position={[0, 1.8, 0]} rotation={[0, 0, 0.25]} material={mats.lightningMat} onUpdate={(m) => m.layers.set(NOINK)}><boxGeometry args={[0.16, 2.6, 0.05]} /></mesh>
                <mesh position={[0.45, -0.1, 0]} rotation={[0, 0, -0.35]} material={mats.lightningMat} onUpdate={(m) => m.layers.set(NOINK)}><boxGeometry args={[0.13, 2.4, 0.05]} /></mesh>
                <mesh position={[0.05, -2.0, 0]} rotation={[0, 0, 0.22]} material={mats.lightningMat} onUpdate={(m) => m.layers.set(NOINK)}><boxGeometry args={[0.1, 2.2, 0.05]} /></mesh>
              </group>
            )}

            {/* Mia standing cleanly in front of the crisscrossing X-braces -> climbing onto Finn's BACK on left in Shot #59! */}
            {t < 88.85 && (
              <group position={[t >= B2.carry_mia ? -0.78 : 0.15, t >= B2.carry_mia ? 0.34 : 0.02, 1.38]}>
                {t < B2.carry_mia && (
                  <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.95, 0.42]} /></mesh>
                )}
                <mesh position={[0, 0.78, 0]} rotation={[0, 0, t >= B2.carry_mia ? -0.18 : 0]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.96, 1.6]} /></mesh>
              </group>
            )}
            {/* Shot #59 (87.25-88.85s): Finn leaning forward right gritting teeth hoisting Mia onto his back! */}
            {t >= B2.carry_mia && t < 88.85 && (
              <group position={[-0.32, 0.02, 1.54]}>
                <mesh position={[-0.1, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.35, 0.5]} /></mesh>
                <mesh position={[0, 0.94, 0]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
              </group>
            )}
          </group>
          )}

          {/* Huddled scared townsfolk + thinking/epiphany Finn at x = -3.2 (Shots #49a, #49b & #50!) */}
          {isStorm && t >= B2.nobody_dares && t < 74.05 && (
            <group position={[-3.2, 0, -1.4]}>
              <mesh position={[-1.05, 0.015, -0.25]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.1, 0.44]} /></mesh>
              <mesh position={[-1.05, 0.96, -0.25]} material={cards.town[1].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.14, 1.9]} /></mesh>
              <mesh position={[0.92, 0.015, -0.22]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.1, 0.44]} /></mesh>
              <mesh position={[0.92, 0.96, -0.22]} material={cards.town[3].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.14, 1.9]} /></mesh>
              <mesh position={[0, 0.015, 0.25]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.15, 0.46]} /></mesh>
              <mesh position={[0, 0.96, 0.25]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.16, 1.92]} /></mesh>
            </group>
          )}

          {/* Shots #58a (heroic front sprint) & #58b (over-shoulder POV — head tucked cleanly lower-left!) */}
          {t >= B2.epiphany && t < B2.carry_mia && (
            <group position={[t >= 84.85 ? -0.68 : 0, t >= 84.85 ? -0.18 : finnBob, t >= 84.85 ? 0.95 : 0.8]}>
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.2, 0.5]} /></mesh>
              <mesh position={[0, 0.96, 0]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
            </group>
          )}

          {/* Shot #60 (88.85-90.53s): Finn carrying smiling Mia snugly piggyback racing home across wet storm grass! */}
          {t >= 88.85 && (
            <group position={[carryRunX, finnBob, 0.6]}>
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.35, 0.5]} /></mesh>
              <mesh position={[-0.14, 1.24, -0.06]} rotation={[0, 0, -0.16]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
              <mesh position={[0.14, 0.96, 0.08]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
            </group>
          )}

          {/* Storm Sneaker Station (x = 8.0): Mia's berry 1->0 (#46) -> Finn's yellow 12 (#48, #54, #56 airborne tilted!, #57)! */}
          <group position={[8.0, 0.02, -0.35]}>
            {t >= B2.mia_zero && t < B2.mia_frozen && (
              <>
                <mesh position={[0.65, 0.015, 0.32]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <ringGeometry args={[0.12, 0.16, 18]} />
                  <meshBasicMaterial color="#cde4f7" transparent opacity={0.55} />
                </mesh>
                <mesh position={[0.92, 0.015, 0.18]} rotation={[-Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <ringGeometry args={[0.08, 0.11, 18]} />
                  <meshBasicMaterial color="#cde4f7" transparent opacity={0.45} />
                </mesh>
              </>
            )}
            <Sneaker3D
              rotation={[0, -0.22, 0]}
              upperColor="#dce4ee"
              accentColor={t >= B2.mia_zero && t < B2.mia_frozen ? "#cf4858" : "#dba029"}
              counterTex={epTex.shoeCounter.tex}
              showPair={!isStormAirShoe}
              stepLift={stormShoeLift}
              stepTilt={stormShoeTilt}
            />
          </group>

          {isStorm &&
            RAIN_DROPS.map((r, i) => {
              const ry = ((r.y0 - t * r.sp) % 7.2 + 7.2) % 7.2;
              const xOff =
                (t >= B2.mia_zero && t < B2.mia_frozen) ||
                (t >= B2.twelve_left && t < B2.nobody_dares) ||
                (t >= B2.run_start && t < 78.95) ||
                (t >= 80.15 && t < B2.epiphany)
                  ? 8.0
                  : t >= B2.nobody_dares && t < 74.05
                    ? -3.2
                    : 0;
              return (
                <mesh key={i} position={[r.x + xOff, ry, r.z]} rotation={[0, 0, -0.14]} material={mats.rainMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[0.022, r.len]} />
                </mesh>
              );
            })}
        </>
      )}

      {/* ============================================================ WORLD 10: WARM AMBER PORCH + HOUSE WINDOWS + 3D RECESSED ROOM FINALE */}
      {world === "opa_porch" && (
        <>
          <color attach="background" args={["#0e1522"]} />
          <fog attach="fog" args={["#0e1522", 14, 30]} />

          {/* Warm golden porch + directional cast-shadow lighting across doorway, railings & Opa's sneakers! */}
          <ambientLight intensity={0.38} color="#ffd7a3" />
          <hemisphereLight args={["#ffcf94", "#1b130d", 0.62]} />
          <directionalLight
            position={[-5.5, 8.5, 6.5]}
            intensity={1.55}
            color="#ffd396"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-camera-left={-12}
            shadow-camera-right={14}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />
          <pointLight position={[-0.95, 2.3, -1.35]} intensity={10.5} distance={9} decay={1.6} color="#ffbe68" />
          <pointLight position={[0.15, 2.25, -2.55]} intensity={2.4} distance={6} decay={2.0} color="#ffd89e" />
          <pointLight position={[4.2, 1.6, 0.8]} intensity={6.5} distance={8} color="#ffe0b3" />
          <pointLight position={[7.4, 1.85, 1.3]} intensity={7.2} distance={8} decay={1.7} color="#ffd294" />
          <pointLight position={[-3.6, 2.1, 0.8]} intensity={6.8} distance={8} color="#ffdfb3" />

          {/* Warm Wooden Porch Floorboards (Porch & Doorway Zone) */}
          <mesh position={[-1.0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.porchWood} receiveShadow>
            <planeGeometry args={[14, 10]} />
          </mesh>

          {/* Foreground Wooden Porch Railing & Steps for Wide Porch Shot (matches orig_ending r1c4!) */}
          {t < B2.opa_looks_12 && (
            <group position={[0, 0, 0.72]}>
              {/* Left & right dark wooden porch railings framing the porch stairs */}
              <mesh position={[-1.25, 0.92, 0]} material={mats.darkSteel} castShadow receiveShadow><boxGeometry args={[1.6, 0.1, 0.12]} /></mesh>
              <mesh position={[1.25, 0.92, 0]} material={mats.darkSteel} castShadow receiveShadow><boxGeometry args={[1.6, 0.1, 0.12]} /></mesh>
              <mesh position={[-1.25, 0.28, 0]} material={mats.darkSteel} castShadow><boxGeometry args={[1.6, 0.08, 0.1]} /></mesh>
              <mesh position={[1.25, 0.28, 0]} material={mats.darkSteel} castShadow><boxGeometry args={[1.6, 0.08, 0.1]} /></mesh>
              {[-1.9, -1.45, -1.0, -0.52, 0.52, 1.0, 1.45, 1.9].map((px) => (
                <mesh key={px} position={[px, 0.5, 0]} material={mats.darkSteel} castShadow><boxGeometry args={[0.08, 1.0, 0.08]} /></mesh>
              ))}
              {/* Wooden front porch steps descending toward viewer */}
              <mesh position={[0, 0.08, 0.32]} material={mats.woodWarm} castShadow receiveShadow><boxGeometry args={[1.45, 0.16, 0.45]} /></mesh>
              <mesh position={[0, -0.06, 0.75]} material={mats.woodWarm} receiveShadow><boxGeometry args={[1.65, 0.16, 0.45]} /></mesh>
            </group>
          )}

          {/* Exterior Porch Wall with REAL OPEN DOORWAY CUTOUT + 3D Cream Doorframe + HOUSE WINDOWS ON BOTH SIDES! */}
          <mesh position={[-1.78, 2.4, -2.18]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[2.22, 5.2, 0.34]} /></mesh>
          <mesh position={[2.95, 2.4, -2.18]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[4.6, 5.2, 0.34]} /></mesh>
          <mesh position={[0, 3.85, -2.18]} material={mats.houseSiding} castShadow receiveShadow><boxGeometry args={[1.4, 2.3, 0.34]} /></mesh>
          {/* 3D Recessed Cream Doorframe Casing (Header + Left Jamb + Right Jamb visible in angled Opa close-ups!) */}
          <mesh position={[0, 2.72, -2.02]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[1.44, 0.14, 0.38]} /></mesh>
          <mesh position={[-0.68, 1.36, -2.02]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[0.14, 2.72, 0.38]} /></mesh>
          <mesh position={[0.68, 1.36, -2.02]} material={mats.doorTrim} castShadow receiveShadow><boxGeometry args={[0.14, 2.72, 0.38]} /></mesh>

          {/* REAL 3D RECESSED INTERIOR HALLWAY ROOM BEHIND THE OPEN DOORWAY (creates authentic angled room perspective!) */}
          <group position={[0, 0, -2.2]}>
            {/* Interior hallway wooden floor */}
            <mesh position={[0, 0.01, -1.6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hallwayPlanks} receiveShadow><planeGeometry args={[2.8, 3.6]} /></mesh>
            {/* Interior ceiling & back wall */}
            <mesh position={[0, 2.86, -1.6]} rotation={[Math.PI / 2, 0, 0]} material={mats.hallwayWall} receiveShadow><planeGeometry args={[2.8, 3.6]} /></mesh>
            <mesh position={[0, 1.45, -3.2]} material={mats.darkSteel} receiveShadow><planeGeometry args={[2.8, 3.0]} /></mesh>
            {/* Receding left & right interior hallway walls with cream trim baseboards! */}
            <mesh position={[-1.18, 1.45, -1.6]} rotation={[0, Math.PI / 2, 0]} material={mats.darkSteel} receiveShadow><planeGeometry args={[3.4, 3.0]} /></mesh>
            <mesh position={[1.18, 1.45, -1.6]} rotation={[0, -Math.PI / 2, 0]} material={mats.hallwayWall} receiveShadow><planeGeometry args={[3.4, 3.0]} /></mesh>
            <mesh position={[1.16, 0.18, -1.6]} rotation={[0, -Math.PI / 2, 0]} material={mats.doorTrim}><planeGeometry args={[3.4, 0.14]} /></mesh>
          </group>

          {/* Glowing Golden Porch Wall Sconce right beside doorway (clearly visible on LEFT in angled Opa close-ups!) */}
          <mesh position={[-0.95, 2.18, -1.96]} material={mats.darkSteel} castShadow><boxGeometry args={[0.2, 0.3, 0.14]} /></mesh>
          <mesh position={[-0.95, 2.18, -1.88]} material={mats.lampGlow}><sphereGeometry args={[0.095, 12, 12]} /></mesh>
          <sprite position={[-0.95, 2.18, -1.8]} scale={[2.0, 2.0, 1]} material={mats.glowWarm} onUpdate={(m) => m.layers.set(NOINK)} />

          {/* HOUSE WINDOWS CLEARLY VISIBLE ON BOTH SIDES OF THE PORCH HOUSE FACADE (matches orig_ending r1c4!) */}
          <group position={[-1.58, 1.82, -1.98]}>
            <mesh position={[0, 0, -0.02]} material={mats.doorTrim} castShadow><boxGeometry args={[0.96, 1.12, 0.08]} /></mesh>
            <mesh position={[0, 0, 0.03]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.84, 0.98]} /></mesh>
          </group>
          <group position={[1.48, 1.82, -1.98]}>
            <mesh position={[0, 0, -0.02]} material={mats.doorTrim} castShadow><boxGeometry args={[0.96, 1.12, 0.08]} /></mesh>
            <mesh position={[0, 0, 0.03]} material={mats.windowDay} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.84, 0.98]} /></mesh>
          </group>

          {/* Wooden Porch Railing in front of Finn's Reaction Station (x = -3.6, orig_ending r2c1, r2c3-c4!) */}
          <group position={[-3.6, 0, -0.78]}>
            <mesh position={[0, 0.92, 0]} material={mats.woodDesk} castShadow receiveShadow><boxGeometry args={[2.8, 0.12, 0.14]} /></mesh>
            {[-1.1, -0.55, 0, 0.55, 1.1].map((rx) => (
              <mesh key={rx} position={[rx, 0.46, 0]} material={mats.woodWarm} castShadow><boxGeometry args={[0.09, 0.9, 0.09]} /></mesh>
            ))}
          </group>
          {/* Dark evening neighboring house silhouette + glowing 4-pane 2x2 window clearly exposed right above Finn's head! */}
          <mesh position={[-3.6, 2.1, -2.55]} material={mats.darkSteel}><boxGeometry args={[2.4, 4.4, 0.3]} /></mesh>
          <mesh position={[-3.6, 2.02, -2.38]} material={mats.windowGlow} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.52, 0.62]} /></mesh>

          {/* Opa at the Warm Glowing Doorway (elevated cleanly ABOVE Finn+Mia in #61; centered upper-third in #63/#70; leaning down in #69!) */}
          <mesh position={[0.04, 0.015, -1.48]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.18, 0.48]} />
          </mesh>
          <mesh
            position={[
              isShot64 || isShot69 ? 0.04 : 0.04,
              t < B2.opa_looks_12 ? 1.54 : isShot69 ? lerp(1.38, 1.24, p69) : isShot64 ? 1.40 : 1.28,
              -1.48,
            ]}
            rotation={[0, t >= 93.24 ? -0.10 : 0, 0]}
            material={cards.opa.mat}
            onUpdate={(m) => m.layers.set(NOINK)}
          >
            <planeGeometry args={[1.22, 2.02]} />
          </mesh>
          {/* Shot #61: Finn & Mia arriving from behind at porch steps clearly BELOW Opa! */}
          {t < B2.opa_looks_12 && (
            <>
              <mesh position={[0.02, 0.015, 0.32]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.15, 0.46]} />
              </mesh>
              <mesh position={[0.02, 0.64, 0.32]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.96, 1.6]} />
              </mesh>
              <mesh position={[0.02, 0.96, 0.40]} material={cards.mia.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.68, 1.12]} />
              </mesh>
            </>
          )}
          {/* Shots #64 & #69: Mia's back-of-head cleanly tucked in lower-left foreground (glowing sconce top-left, Opa unobstructed center-right!) */}
          {(isShot64 || isShot69) && (
            <mesh
              position={[-0.56, 1.06, -0.32]}
              material={cards.mia.mat}
              onUpdate={(m) => m.layers.set(NOINK)}
            >
              <planeGeometry args={[0.94, 1.56]} />
            </mesh>
          )}

          {/* Finn Reaction Station behind wooden porch railing (x = -3.6, Shots #65 & #68!) */}
          <mesh position={[-3.6, 0.98, -1.2]} material={cards.finn.mat} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[1.18, 1.96]} />
          </mesh>

          {/* Shot #62: Finn's Sneaker Close-Up on Warm Porch Floorboards (x = 4.0) — high 60° top-down glowing 12! */}
          <Sneaker3D
            position={[4.0, 0.02, -0.35]}
            rotation={[0, -0.22, 0]}
            upperColor="#e6ebf2"
            accentColor="#dba029"
            counterTex={epTex.shoeCounter.tex}
          />

          {/* CHILLING TWIST STATION (x = 8.0, Shots #66 LEFT PROFILE -> #67 REVERSE RIGHT PROFILE!): Opa's BLANK COUNTERLESS SNEAKERS! */}
          <group position={[8.0, 0, 0]}>
            {/* Extra cool rim light on Shot #67 reverse angle for dramatic twist punch! */}
            {t >= B2.no_number && t < 102.00 && (
              <pointLight position={[1.4, 1.6, 1.2]} intensity={5.2} distance={7} color="#b8d4ff" />
            )}
            {/* Longitudinal wooden floorboards converging along -Z into the shadowed room! */}
            <mesh position={[0, 0.01, -0.6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hallwayPlanks} receiveShadow>
              <planeGeometry args={[4.4, 5.2]} />
            </mesh>
            {/* Shaded warm-cream interior back wall + angled right corner + wooden baseboard behind Opa's shoes! */}
            <mesh position={[0, 1.6, -2.35]} material={mats.hallwayWall} receiveShadow><boxGeometry args={[4.6, 3.4, 0.25]} /></mesh>
            <mesh position={[0, 0.14, -2.2]} material={mats.woodWarm} receiveShadow><boxGeometry args={[4.6, 0.24, 0.08]} /></mesh>
            <mesh position={[-1.45, 1.6, -1.1]} rotation={[0, Math.PI / 2, 0]} material={mats.roomWall} receiveShadow><boxGeometry args={[2.6, 3.4, 0.2]} /></mesh>
            <mesh position={[1.45, 1.6, -1.1]} rotation={[0, -Math.PI / 2, 0]} material={mats.hallwayWall} receiveShadow><boxGeometry args={[2.6, 3.4, 0.2]} /></mesh>
            <group position={[0, 0.02, -0.35]}>
              <Sneaker3D
                rotation={[0, t >= B2.no_number && t < 102.00 ? 0.14 : -0.14, 0]}
                faceLeft={t >= B2.no_number && t < 102.00}
                upperColor="#d6d0c8"
                accentColor="#63462f"
                soleColor="#b8b2aa"
                counterTex={null}
                legColor="#22252e"
                showPair={true}
              />
            </group>
          </group>
        </>
      )}

      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: world === "suburb_day" ? 3.2 : 2.6, widthFar: 1.5, strength: world === "suburb_day" ? 0.8 : 0.72 }}
        bloomIntensity={lightningPulse > 0.5 ? 0.9 : world === "suburb_day" ? 0.36 : 0.52}
        grade={world === "suburb_day" && !isSepiaSuburb ? "day" : "off"}
      />
    </>
  );
};

export const Ep02HundertSchritte: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Move subtitles to top safe-zone on ALL sneaker close-ups so LED numbers & Opa's blank shoes are 100% unobstructed!
  const subTop =
    t < 1.15 ||
    (t >= B2.freeze_rule && t < 5.48) ||
    (t >= 12.60 && t < 13.45) ||
    (t >= B2.count_92 && t < B2.classroom) ||
    (t >= B2.shoes_off && t < 29.25) ||
    (t >= 39.55 && t < 41.35) ||
    (t >= 45.95 && t < 46.85) ||
    (t >= B2.mom_counter && t < 53.18) ||
    (t >= 55.34 && t < B2.mia_bridge) ||
    (t >= B2.mia_zero && t < B2.mia_frozen) ||
    (t >= B2.twelve_left && t < B2.nobody_dares) ||
    (t >= 74.05 && t < 74.83) ||
    (t >= B2.run_start && t < 78.95) ||
    (t >= 80.15 && t < B2.epiphany) ||
    (t >= B2.opa_looks_12 && t < 93.24) ||
    (t >= B2.opa_shoes && t < 102.00);

  // Shot #71: Hard cut to SOLID PITCH BLACK right after Opa's chilling final question ("macht?")!
  const cutToBlack = t >= 109.10;

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <Audio src={staticFile("episodes/ep02-hundert-schritte/mix.wav")} />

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
        camera={{ fov: 44, near: 0.2, far: 140 }}
      >
        <Ep02World />
      </ThreeCanvas>

      {cutToBlack && <AbsoluteFill style={{ background: "#000000" }} />}
      {subtitles && !cutToBlack ? <Subtitles words={WORDS} position={subTop ? "top" : "bottom"} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
