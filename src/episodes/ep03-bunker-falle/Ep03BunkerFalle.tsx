import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO_SPEC } from "../../../config/channel";
import { NOINK } from "../../engine/ink";
import { PostStack } from "../../engine/PostStack";
import {
  createBunkerFloorPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
} from "../../engine/pbrTextures";
import { BeveledBox, createBeveledBoxGeometry } from "../../engine/diorama";
import { createLiveCharCard } from "../../engine/liveChar";
import { applyKlausWorldShader, setKlausMood } from "../../engine/klausShade";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep03-bunker-falle/voice/words.json";
import { HERO_CFG, HERO_TIRED_CFG, NEIGHBOR_CFG } from "./cast";
import { B3, createEp03Textures, paintDeskMonitorHud, paintTvAlert } from "./screens";
import { CctvHudOverlay, type CctvHudProps } from "./CctvHudOverlay";
import { Ep03HudOverlays } from "./HudOverlays";
import { createCrowCard } from "./crowCard";
import { createZombieCard, ZOMBIE_VARIANTS, zombieLurchProgress } from "./zombieChar";

export const EP03_FRAMES = B3.total_frames; // 2825 frames = 94.18s @ 30fps

const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / Math.max(b - a, 1e-6));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// Exact shot boundaries locked 100% dynamically to German timeline.json beats (v2 benchmark pacing funnel!)
// Funnel target: 0-3s ~40 cpm | 0-10s 36-42 cpm | 10-40s ~32 cpm | 40-55s 36-44 cpm | 70-90s ~27 cpm + 2.41s tail!
const S = {
  // Act 1 (0.00 -> air_filter): Stop-scroll 0-3s = 2 shots (40 cpm), 0-10s = 7 shots (42 cpm)!
  s01a_bunker_cu: 0.0,                           // 0.00 - 1.55s: Bright warm tight 3/4 Hero inside bunker + "3 JAHRE · GEHEIMER BUNKER" pill
  s01b_bunker_cutaway: 1.55,                     // 1.55 - 3.15s: Crisp cutaway reveal of hidden stocked bunker beneath quiet house!
  s02_neighbor: B3.neighbors_laugh - 0.08,       // 3.15 - 4.73s: Neighbor laughing over wooden fence (day)
  s02b_hero_resolve: B3.neighbors_laugh + 1.50,  // 4.73 - 5.60s: Snappy Hero determined reaction CU inside bunker ("nennen dich verrückt")
  s03a_tv_ots: B3.tv_news - 0.08,                // 5.60 - 7.50s: Living room OTS blue newsroom alert ("Doch heute meldet das Fernsehen:")
  s03b_tv_alarm: B3.tv_outbreak - 0.06,          // 7.50 - 9.13s: Hard punch-in macro on blazing red/yellow SEUCHENALARM biohazard screen!
  s04_empty_yard: B3.nobody_laughs - 0.06,       // 9.13 - 10.80s: Brightened moonlit cobalt yard/fence deserted at night
  s05_hatch_slam: B3.hatch_slam - 0.13,          // 10.80 - 12.40s: Low-angle hatch slamming shut + Hero below
  s06_three_locks: B3.three_locks - 0.10,        // 12.40 - 14.26s: 3 steel deadbolts sliding shut on hazard hatch
  s07_food_cans: B3.supplies_intro - 0.10,       // 14.26 - 16.63s: Macro tracking across red food cans (VORRAT 60 TAGE) [subTop]
  s08_water_jugs: B3.supplies_food_water + 1.55, // 16.63 - 18.42s: Macro on blue 20L water canisters (WASSER 400 L) [subTop]
  s09_generator: B3.generator_off - 0.10,        // 18.42 - 20.04s: Dormant yellow diesel generator in corner
  s10_gen_sign: B3.too_loud - 0.08,              // 20.04 - 21.24s: Extreme macro on NICHT EINSCHALTEN / ZU LAUT [subTop]
  act1_end: B3.air_filter - 0.08,

  // Act 2 (air_filter -> relief_smile)
  s11_vent_ext: B3.air_filter - 0.08,            // 21.24 - 22.80s: Cutaway horizontal vent pipe + airflow pulses
  s12_hand_crank: B3.hand_crank - 0.08,          // 22.80 - 25.03s: Round green blower drum + fluttering red ribbon + 360° hand crank
  s13_cam_ext: B3.camera_yard - 0.12,            // 25.03 - 26.60s: Exterior security camera under house eaves, blinking red LED
  s14_desk_ots: B3.camera_yard + 1.45,           // 26.60 - 28.01s: OTS Hero watching CCTV desk monitor
  s15_cctv_day03: B3.infected_unaware - 0.08,    // 28.01 - 29.84s: Full-screen CCTV TAG 03 — 1 infected shambling across yard
  s16a_cross_sec: B3.infected_unaware + 1.75,    // 29.84 - 31.95s: Iconic subterranean cross-section (infected above, hero below!) [subTop]
  s16b_roam_pipe: B3.week_one_roam - 0.12,       // 31.95 - 34.29s: Brightened cobalt night yard beside vent mushroom pipe — 2 infected prowling
  s16c_vigil_cu: B3.silent_vigil - 0.12,         // 34.29 - 37.18s: Tight front close-up weary Hero sitting in silence before screen
  s17_cctv_ff: B3.two_weeks_empty - 0.15,        // 37.18 - 38.73s: CCTV fast-forward >> x2000 TAG 14 — 3 infected darting across yard
  s18_cctv_empty: B3.two_weeks_empty + 1.40,     // 38.73 - 39.93s: CCTV TAG 21 morning — deserted yard + motionless crow on fence!
  s19_desk_empty: B3.no_infected - 0.08,         // 39.93 - 41.88s: OTS Hero watching empty morning CCTV monitor on desk
  act2_end: B3.relief_smile - 0.12,

  // Act 3 (relief_smile -> pipe_scratch) — 40-55s Mid-Anomaly Re-Acceleration (40.0 cpm!)
  s20_relief: B3.relief_smile - 0.12,            // 41.88 - 43.79s: Warm relieved closed-eye smile in bunker corner
  s21a_notice_push: B3.notice_detail - 0.10,     // 43.79 - 45.25s: OTS smooth 3D push-in right into CRT monitor glass
  s21b_crow_zoom: B3.crow_fence - 0.08,          // 45.25 - 47.31s: CCTV digital ZOOM x1.8->x4.4 on motionless crow TAG 21
  s21b_yesterday: B3.crow_yesterday - 0.08,      // 47.31 - 48.85s: Hard glitch jump TAG 20 ◀ GESTERN (x5.4, slate-dusk sky!)
  s21c_hero_squint: B3.crow_yesterday + 1.46,    // 48.85 - 49.90s: Snappy reaction cut! Tight puzzled Hero leaning & squinting at screen!
  s21b_two_days: B3.crow_two_days - 0.08,        // 49.90 - 51.00s: Hard jump TAG 19 ◀ VORGESTERN (x6.2, warm amber dusk sky!)
  s21b_seven_days: B3.crow_seven_days - 0.08,    // 51.00 - 52.96s: Hard glitch jump TAG 14 ◀ VOR 7 TAGEN (x7.2 + IDENTISCHES BILD stamp!)
  s22_archive_ots: B3.open_archive - 0.08,       // 52.96 - 53.95s: Tight 3/4 OTS on desk monitor opening archive scrub bar
  s23_archive_cu: B3.open_archive + 0.91,        // 53.95 - 54.82s: Tight angled 3D macro on monitor ARCHIV ◀◀ RÜCKLAUF [subTop]
  s24_blood_shock: B3.blood_freezes - 0.08,      // 54.82 - 56.52s: Icy cold-blue lighting whip! Hero wide-eyed horror shock CU
  s25_frozen_reveal: B3.frozen_feed - 0.10,      // 56.52 - 59.14s: Monitor ARCHIV scrubs 21->16 (frozen) -> 14 (UNFREEZES WITH ZOMBIES!) [subTop]
  s26a_filter_tense: B3.no_idea - 0.10,          // 59.14 - 60.79s: Hero uneasy in front of green vertical FILTER ceiling pipe
  s26b_ceiling_tilt: B3.no_idea + 1.55,          // 60.79 - 61.84s: Steep upward tilt to bunker ceiling & hanging bare bulb
  act3_end: B3.pipe_scratch - 0.15,

  // Act 4 (pipe_scratch -> no_fresh_air) — Pipe scratch, Live reveal & 1.02s PURE DIGITAL SILENCE DROP!
  s27a_pipe_scratch: B3.pipe_scratch - 0.15,     // 61.84 - 63.94s: Brightened steel upward shot on vibrating green FILTER pipe + falling dust
  s27a2_hero_up: B3.pipe_scratch + 1.95,         // 63.94 - 64.92s: Tense upward-glance Hero reaction hearing scraping overhead!
  s27b_listen_profile: B3.listen_profile - 0.08, // 64.92 - 66.03s: Tight side profile Hero listening beside pipe/blower
  s27c_pipe_macro: B3.someone_there - 0.08,      // 66.03 - 67.24s: Tighter steep upward macro on ceiling pipe collar + falling dust
  s28_shock_cu: B3.not_just_one - 0.08,          // 67.24 - 68.75s: Warm front Hero CU: worried -> SNAPS to wide-eyed shock
  s29a_cctv_live: B3.never_left - 0.08,          // 68.75 - 70.27s: CCTV glitching REC -> HARD SNAP TO LIVE ● JETZT (4 zombies around pipe!)
  s29b_huddled_pipe: B3.huddled_pipe - 0.08,     // 70.27 - 72.33s: Brightened cobalt night yard: 6 zombies huddled around mushroom pipe!
  s29c_cross_listen: B3.listening_week - 0.08,   // 72.33 - 74.46s: Subterranean 3D cutaway: zombies listening above + acoustic pulses [subTop]
  s30_zombie_ear_cu: B3.listening_week + 2.05,   // 74.46 - 76.80s: Chilling tight CU of 2 zombies leaning right over cobalt mushroom vent cap
  s31a_freeze_cu: B3.freeze_still - 0.12,        // 76.80 - 79.05s: Hero SNAPS TO STATUE FREEZE into exact 1.02s pure digital silence drop!
  s31b_dead_silence: B3.dead_silence - 0.15,     // 79.05 - 80.85s: Slow pullback wide bunker shot: Hero rigidly frozen ("Totenstille")
  act4_end: B3.no_fresh_air - 0.12,

  // Act 5 (no_fresh_air -> total_dur) — Intentional deceleration + 2.41s closing Binary Dilemma visual tail!
  s32_ribbon_limp: B3.no_fresh_air - 0.12,       // 80.85 - 83.42s: Tight macro on steel air-vent nozzle — red cloth ribbon hangs DEAD LIMP
  s33a_crank_dilemma: B3.keep_cranking - 0.10,   // 83.42 - 84.67s: Hero peeking 3/4 from left hesitating beside green hand-crank blower
  s33b_zombies_snap: B3.keep_cranking + 1.15,    // 84.67 - 85.67s: Exterior cobalt night yard: 6 huddled zombies snap heads sharply alert
  s34_hatch_echo: B3.keep_cranking + 2.15,       // 85.67 - 86.76s: Steep low-angle locked hazard-striped steel ceiling hatch
  s35_suffocate_cu: B3.stop_cranking - 0.08,     // 86.76 - 88.94s: Tight front Hero CU gritting teeth / suffocating strain + sweat
  s36_cctv_stare_up: B3.worst_part - 0.08,       // 88.94 - 92.62s: Brightened Live CCTV ● JETZT — zombies slowly stare straight UP into lens!
  s37_final_pullback: B3.final_question - 0.08,  // 92.62 - 96.32s: Grand subterranean cutaway pullback + 2.41s Binary Dilemma Card (0 black frames!)
};

type WorldId =
  | "bunker_interior"
  | "yard_day"
  | "living_room_tv"
  | "yard_night"
  | "bunker_hatch"
  | "camera_eaves"
  | "cctv_yard"
  | "yard_roam"
  | "bunker_desk"
  | "cross_section";

function worldAt(t: number): WorldId {
  // Act 1
  if (t < S.s02_neighbor) return "bunker_interior";     // 0.00-3.15s: Single-take cold open — close-up 2-hand hatch SLAM -> pullback revealing entire bunker as Hero climbs down ladder!
  if (t < S.s02b_hero_resolve) return "yard_day";
  if (t < S.s03a_tv_ots) return "bunker_interior";    // Snappy Hero determined reaction CU!
  if (t < S.s04_empty_yard) return "living_room_tv";
  if (t < S.s05_hatch_slam) return "yard_night";
  if (t < S.s07_food_cans) return "bunker_hatch";
  if (t < S.act1_end) return "bunker_interior";
  // Act 2
  if (t < S.s12_hand_crank) return "cross_section";
  if (t < S.s13_cam_ext) return "bunker_desk";
  if (t < S.s14_desk_ots) return "camera_eaves";
  if (t < S.s15_cctv_day03) return "bunker_desk";
  if (t < S.s16a_cross_sec) return "cctv_yard";
  if (t < S.s16b_roam_pipe) return "cross_section";
  if (t < S.s16c_vigil_cu) return "yard_roam";
  if (t < S.s17_cctv_ff) return "bunker_desk";
  if (t < S.s19_desk_empty) return "cctv_yard";
  if (t < S.act2_end) return "bunker_desk";
  // Act 3 (40-55s Mid-Anomaly Re-Acceleration!)
  if (t < S.s21b_crow_zoom) return "bunker_desk";
  if (t < S.s21c_hero_squint) return "cctv_yard";     // TAG 21 & TAG 20 crow zoom
  if (t < S.s21b_two_days) return "bunker_desk";      // Reaction cut: puzzled Hero squinting at monitor!
  if (t < S.s22_archive_ots) return "cctv_yard";      // TAG 19 & TAG 14 crow freeze!
  if (t < S.act3_end) return "bunker_desk";
  // Act 4
  if (t < S.s29a_cctv_live) return "bunker_desk";
  if (t < S.s29b_huddled_pipe) return "cctv_yard";
  if (t < S.s29c_cross_listen) return "yard_roam";
  if (t < S.s30_zombie_ear_cu) return "cross_section";
  if (t < S.s31a_freeze_cu) return "yard_roam";
  if (t < S.act4_end) return "bunker_desk";
  // Act 5
  if (t < S.s33b_zombies_snap) return "bunker_desk";
  if (t < S.s34_hatch_echo) return "yard_roam";
  if (t < S.s35_suffocate_cu) return "bunker_hatch";
  if (t < S.s36_cctv_stare_up) return "bunker_desk";
  if (t < S.s37_final_pullback) return "cctv_yard";
  return "cross_section";
}

function getCctvHudState(t: number): CctvHudProps | null {
  if (t >= S.s15_cctv_day03 && t < S.s16a_cross_sec) {
    const sec = 24 + Math.floor(t - S.s15_cctv_day03);
    return {
      timestamp: `TAG 03  16:14:${String(sec).padStart(2, "0")}`,
      badgeText: "REC",
      t,
    };
  }
  if (t >= S.s17_cctv_ff && t < S.s18_cctv_empty) {
    const p = clamp01((t - S.s17_cctv_ff) / (S.s18_cctv_empty - S.s17_cctv_ff));
    const day = Math.min(20, 14 + Math.floor(p * 6.5));
    const hr = Math.floor((p * 95) % 24);
    const mn = Math.floor((p * 1430) % 60);
    const sc = Math.floor((p * 8600) % 60);
    return {
      timestamp: `TAG ${String(day).padStart(2, "0")}  ${String(hr).padStart(2, "0")}:${String(mn).padStart(2, "0")}:${String(sc).padStart(2, "0")}`,
      badgeText: "REC",
      fastForward: "▶▶ x2000",
      glitch: true,
      t,
    };
  }
  if (t >= S.s18_cctv_empty && t < S.s19_desk_empty) {
    const sec = Math.floor(t - S.s18_cctv_empty);
    return {
      timestamp: `TAG 21  07:40:${String(sec).padStart(2, "0")}`,
      badgeText: "REC",
      morning: true,
      t,
    };
  }
  // Act 3 Shot #21b: Digital ZOOM onto motionless crow across 4 days with distinct visual day-jump shifts!
  if (t >= S.s21b_crow_zoom && t < S.s21b_yesterday) {
    const p = clamp01((t - S.s21b_crow_zoom) / (S.s21b_yesterday - S.s21b_crow_zoom));
    const zVal = lerp(1.8, 4.4, smoothstep(0.0, 0.80, p));
    return {
      timestamp: "TAG 21  07:40:07",
      badgeText: "REC",
      zoomLabel: `ZOOM x${zVal.toFixed(1)}`,
      morning: true,
      t,
    };
  }
  if (t >= S.s21b_yesterday && t < S.s21c_hero_squint) {
    return {
      timestamp: "TAG 20  18:05:00",
      badgeText: "ARCHIV",
      badgeColor: "#ffe047",
      zoomLabel: "ZOOM x5.4",
      subTag: "◀ GESTERN",
      tintCss: "linear-gradient(180deg, rgba(110, 152, 206, 0.16) 0%, rgba(34, 48, 72, 0.24) 100%)",
      morning: false,
      glitch: t - S.s21b_yesterday < 0.18,
      t,
    };
  }
  if (t >= S.s21b_two_days && t < S.s21b_seven_days) {
    return {
      timestamp: "TAG 19  12:31:00",
      badgeText: "ARCHIV",
      badgeColor: "#ffe047",
      zoomLabel: "ZOOM x6.2",
      subTag: "◀ VORGESTERN",
      tintCss: "linear-gradient(180deg, rgba(226, 182, 114, 0.18) 0%, rgba(74, 54, 34, 0.22) 100%)",
      morning: true,
      glitch: t - S.s21b_two_days < 0.18,
      t,
    };
  }
  if (t >= S.s21b_seven_days && t < S.s22_archive_ots) {
    return {
      timestamp: "TAG 14  09:48:00",
      badgeText: "ARCHIV",
      badgeColor: "#ff3830",
      zoomLabel: "ZOOM x7.2",
      subTag: "◀ VOR 7 TAGEN",
      alertStamp: "⚠ IDENTISCHES BILD · 7 TAGE",
      tintCss: "linear-gradient(180deg, rgba(140, 198, 210, 0.16) 0%, rgba(46, 28, 32, 0.28) 100%)",
      morning: false,
      glitch: t - S.s21b_seven_days < 0.22,
      t,
    };
  }
  // Act 4 Shot #29a: Frozen archive glitches -> HARD SNAP TO LIVE ● JETZT revealing zombies around vent pipe!
  if (t >= S.s29a_cctv_live && t < S.s29b_huddled_pipe) {
    const isNowLive = t >= S.s29a_cctv_live + 0.52;
    return {
      timestamp: isNowLive ? "TAG 21  10:10:26" : "TAG 21  10:10:25",
      badgeText: isNowLive ? "JETZT" : "REC",
      badgeColor: "#ff2e2e",
      morning: false,
      glitch: !isNowLive || t - (S.s29a_cctv_live + 0.52) < 0.16,
      t,
    };
  }
  // Act 5 Shot #36: LIVE ● JETZT TAG 21 10:15:44..46 — zombies staring straight UP into the camera lens!
  if (t >= S.s36_cctv_stare_up && t < S.s37_final_pullback) {
    const sec = Math.min(46, 44 + Math.floor(t - S.s36_cctv_stare_up));
    return {
      timestamp: `TAG 21  10:15:${String(sec).padStart(2, "0")}`,
      badgeText: "JETZT",
      badgeColor: "#ff2e2e",
      morning: false,
      glitch: t - S.s36_cctv_stare_up < 0.14,
      t,
    };
  }
  return null;
}

const DUST_MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: (((i * 59) % 100) / 100 - 0.5) * 3.4,
  y: 0.5 + (((i * 41) % 100) / 100) * 2.5,
  z: -0.6 + (((i * 29) % 100) / 100) * 1.8,
  s: 0.016 + (i % 3) * 0.008,
  sp: 0.22 + (i % 4) * 0.09,
}));

/** Stylized 2D Bézier illustrated crow perched flush on the wooden fence (planted clue in #18 & hero prop at 6× zoom in Act 3!) */
const PerchedCrow: React.FC<{
  position: [number, number, number];
  scale?: number;
  material: THREE.Material;
}> = ({ position, scale = 1, material }) => {
  const cardSize = 0.34;
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Foot contact baseline is at 16.8% from bottom of 1024×1024 canvas -> center at +0.332 * cardSize seats talons flush on fence top! */}
      <mesh
        position={[0.015, cardSize * 0.332, 0]}
        rotation={[0, 0.04, 0]}
        material={material}
        onUpdate={(m) => m.layers.set(NOINK)}
      >
        <planeGeometry args={[cardSize, cardSize]} />
      </mesh>
    </group>
  );
};

const Ep03World: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera, gl } = useThree();
  const t = frame / fps;
  const world = worldAt(t);

  const pbr = useMemo(() => {
    const bunkerFloor = createBunkerFloorPBR(5, 5);
    const shadowTex = createContactShadowTexture();
    const glowWarm = createGlowSpriteTexture(
      "rgba(255, 214, 118, 0.94)",
      "rgba(255, 148, 36, 0.38)",
      "rgba(255, 108, 18, 0.05)"
    );
    const glowRed = createGlowSpriteTexture(
      "rgba(255, 80, 68, 0.95)",
      "rgba(235, 32, 28, 0.42)",
      "rgba(180, 12, 12, 0.05)"
    );
    const glowBlue = createGlowSpriteTexture(
      "rgba(140, 210, 255, 0.85)",
      "rgba(60, 145, 235, 0.28)",
      "rgba(20, 75, 165, 0.04)"
    );
    return { bunkerFloor, shadowTex, glowWarm, glowRed, glowBlue };
  }, []);

  const epTex = useMemo(() => createEp03Textures(), []);
  useEffect(() => () => epTex.dispose(), [epTex]);

  const crowCard = useMemo(() => createCrowCard(), []);
  useEffect(() => () => crowCard.dispose(), [crowCard]);

  // Update dynamic TV broadcast texture (used in Act 1 #03 living room AND Act 4 #29b / Act 5 #33b glowing background house window!)
  if (
    world === "living_room_tv" ||
    (t >= S.s29b_huddled_pipe && t < S.s29c_cross_listen) ||
    (t >= S.s33b_zombies_snap && t < S.s34_hatch_echo)
  ) {
    paintTvAlert(epTex.tvScreen, t >= S.s03b_tv_alarm, t);
  }

  // Materials (Klaus / HD-2D painterly 3D world shading — zero high-frequency bump noise, smooth height gradients + hue-shifted indigo shadows!)
  const mats = useMemo(() => {
    const all = {
      bunkerWall: new THREE.MeshStandardMaterial({
        map: epTex.bunkerBlock,
        roughness: 0.88,
        metalness: 0.02,
      }),
      bunkerFloor: new THREE.MeshStandardMaterial({
        map: pbr.bunkerFloor.map,
        roughness: 0.86,
        metalness: 0.08,
        color: "#6b737d",
      }),
      bunkerCeiling: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#444a54", roughness: 0.92, metalness: 0.06 }),
      steelDark: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#323945", roughness: 0.55, metalness: 0.55 }),
      steelMid: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#626d7d", roughness: 0.45, metalness: 0.62 }),
      steelBolt: new THREE.MeshStandardMaterial({ color: "#d5dde8", roughness: 0.3, metalness: 0.85 }),
      boltLatchRed: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#cf3730", roughness: 0.48, metalness: 0.32 }),
      shelfMetal: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#3f4855", roughness: 0.58, metalness: 0.52 }),
      hazardStripe: new THREE.MeshStandardMaterial({ map: epTex.hazardStripe, roughness: 0.72, metalness: 0.12 }),
      canRed: new THREE.MeshStandardMaterial({ map: epTex.canLabel, roughness: 0.42, metalness: 0.38 }),
      canLid: new THREE.MeshStandardMaterial({ color: "#a4acb8", roughness: 0.36, metalness: 0.78 }),
      waterBlue: new THREE.MeshStandardMaterial({
        map: epTex.paintedMetal,
        color: "#328ae0",
        emissive: "#0c3566",
        emissiveIntensity: 0.20,
        roughness: 0.30,
        metalness: 0.06,
      }),
      waterCap: new THREE.MeshStandardMaterial({ color: "#eef4fa", roughness: 0.5, metalness: 0.05 }),
      foodSign: new THREE.MeshStandardMaterial({ map: epTex.foodSign, roughness: 0.68 }),
      waterSign: new THREE.MeshStandardMaterial({ map: epTex.waterSign, roughness: 0.68 }),
      genYellow: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#d49c28", roughness: 0.52, metalness: 0.24 }),
      genRedTank: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#962729", roughness: 0.48, metalness: 0.28 }),
      genDark: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#222732", roughness: 0.75, metalness: 0.36 }),
      genWarning: new THREE.MeshStandardMaterial({ map: epTex.genWarning, roughness: 0.62 }),
      filterGreen: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#43744d", roughness: 0.56, metalness: 0.24 }),
      filterSign: new THREE.MeshStandardMaterial({ map: epTex.filterSign, roughness: 0.66 }),
      ventSteel: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#65798e", roughness: 0.48, metalness: 0.52 }),
      ventCapSteel: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#54697f", roughness: 0.44, metalness: 0.56 }),
      camHousing: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#d2dce8", roughness: 0.46, metalness: 0.20 }),
      camLens: new THREE.MeshStandardMaterial({ color: "#101620", roughness: 0.15, metalness: 0.8 }),
      crankSleeve: new THREE.MeshStandardMaterial({ color: "#5c7242", roughness: 0.85 }),
      crankSkin: new THREE.MeshStandardMaterial({ color: "#f6cda6", roughness: 0.78 }),
      crankHandleRed: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#d4382f", roughness: 0.42, metalness: 0.22 }),
      ribbonRed: new THREE.MeshStandardMaterial({ color: "#d62929", roughness: 0.62, side: THREE.DoubleSide }),
      deskWood: new THREE.MeshStandardMaterial({ map: epTex.deskWood, color: "#f5ebe0", roughness: 0.82 }),
      eavesConcrete: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#b8c0c9", roughness: 0.78 }),
      eavesWall: new THREE.MeshStandardMaterial({ map: epTex.woodClapboard, color: "#8894a2", roughness: 0.86 }),
      cctvFenceMat: new THREE.MeshStandardMaterial({ map: epTex.fenceWood, color: "#363e32", roughness: 0.94 }),
      cctvBenchMat: new THREE.MeshStandardMaterial({ map: epTex.fenceWood, color: "#525c4c", roughness: 0.9 }),
      puddleMat: new THREE.MeshStandardMaterial({ color: "#191f1a", roughness: 0.14, metalness: 0.35 }),
      cobaltHouse: new THREE.MeshStandardMaterial({ map: epTex.woodClapboard, color: "#4072ba", roughness: 0.86 }),
      cobaltFence: new THREE.MeshStandardMaterial({ map: epTex.fenceWood, color: "#3664a6", roughness: 0.88 }),
      cobaltPipe: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#4676b8", roughness: 0.42, metalness: 0.44 }),
      cobaltCap: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#578ed6", roughness: 0.38, metalness: 0.46 }),
      litWindowWarm: new THREE.MeshBasicMaterial({ color: "#c2b48e" }),
      woodSidingDay: new THREE.MeshStandardMaterial({ map: epTex.woodClapboard, roughness: 0.86 }),
      woodSidingNight: new THREE.MeshStandardMaterial({
        map: epTex.woodClapboard,
        color: "#607ea8",
        roughness: 0.88,
      }),
      fenceDay: new THREE.MeshStandardMaterial({ map: epTex.fenceWood, roughness: 0.86 }),
      fenceNight: new THREE.MeshStandardMaterial({
        map: epTex.fenceWood,
        color: "#547299",
        roughness: 0.88,
      }),
      grassDay: new THREE.MeshStandardMaterial({ map: epTex.grassDay, roughness: 0.94 }),
      grassNight: new THREE.MeshStandardMaterial({ map: epTex.grassNight, roughness: 0.94 }),
      yardDirt: new THREE.MeshStandardMaterial({ map: epTex.yardDirt, roughness: 0.92 }),
      soilStrata: new THREE.MeshStandardMaterial({ map: epTex.soilStrata, roughness: 0.96 }),
      windowDark: new THREE.MeshStandardMaterial({ color: "#080f1c", roughness: 0.3, metalness: 0.2 }),
      roomWallNight: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#223c68", roughness: 0.92 }),
      tvFrame: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#1c222e", roughness: 0.45, metalness: 0.38 }),
      tvScreen: new THREE.MeshStandardMaterial({
        map: epTex.tvScreen.tex,
        emissiveMap: epTex.tvScreen.tex,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.85,
        roughness: 0.22,
      }),
      deskMonitor: new THREE.MeshBasicMaterial({
        map: epTex.deskMonitor.tex,
        transparent: true,
        depthWrite: false,
      }),
      crateYellow: new THREE.MeshStandardMaterial({ map: epTex.paintedMetal, color: "#deb034", roughness: 0.72 }),
      bulbGlow: new THREE.MeshStandardMaterial({
        color: "#ffefc2",
        emissive: "#ffaa33",
        emissiveIntensity: 2.1,
        roughness: 0.2,
      }),
      redLampOn: new THREE.MeshStandardMaterial({
        color: "#ff2a24",
        emissive: "#ff1414",
        emissiveIntensity: 1.45,
        roughness: 0.2,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: pbr.shadowTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
      airWispMat: new THREE.MeshBasicMaterial({
        color: "#a8d2ff",
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    };
    // Apply Klaus painterly shading to all opaque 3D world StandardMaterials (skip emissive screens & glowing bulbs!)
    const skip = new Set(["tvScreen", "bulbGlow", "redLampOn"]);
    for (const [k, mt] of Object.entries(all)) {
      if (!skip.has(k) && mt instanceof THREE.MeshStandardMaterial) {
        applyKlausWorldShader(mt);
      }
    }
    return all;
  }, [epTex, pbr]);

  // Deterministic floating atmospheric dust geometry for light beams (Three.js Points + AdditiveBlending!)
  const dustGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_MOTES.length * 3);
    DUST_MOTES.forEach((d, i) => {
      pos[i * 3] = d.x;
      pos[i * 3 + 1] = d.y;
      pos[i * 3 + 2] = d.z;
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  // Update deterministic dust drift smoothly per frame
  {
    const attr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < DUST_MOTES.length; i++) {
      const d = DUST_MOTES[i];
      attr.setXYZ(
        i,
        d.x + Math.sin(t * d.sp + i * 1.3) * 0.14,
        0.35 + ((d.y + t * (0.06 + d.sp * 0.08)) % 2.65),
        d.z + Math.cos(t * d.sp * 0.8 + i) * 0.10
      );
    }
    attr.needsUpdate = true;
  }

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((mt) => mt.dispose());
    };
  }, [mats]);

  // Live animated 2D character cards (real 3D normal-mapped lighting + animated alpha-cutout cast shadows!)
  const cards = useMemo(() => {
    const hero = createLiveCharCard(HERO_CFG, 0.13);
    const heroTired = createLiveCharCard(HERO_TIRED_CFG, 0.13);
    const neighbor = createLiveCharCard(NEIGHBOR_CFG, 0.14);
    const infected = ZOMBIE_VARIANTS.map((v) => createZombieCard(v, 0.15));
    return { hero, heroTired, neighbor, infected };
  }, []);

  useEffect(() => {
    return () => {
      cards.hero.dispose();
      cards.heroTired.dispose();
      cards.neighbor.dispose();
      cards.infected.forEach((c) => c.dispose());
    };
  }, [cards]);

  // REAL 3D RENDER-TO-TEXTURE CCTV DESK MONITOR (768x768 with 4x WebGL2 MSAA + real shadows!)
  const cctvRt = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(768, 768, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      colorSpace: THREE.SRGBColorSpace,
      samples: 4,
    });
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#b8c4ae");
    const cam = new THREE.PerspectiveCamera(48, 1.0, 0.2, 40);
    cam.position.set(1.55, 3.05, 3.35);
    cam.lookAt(-0.35, 0.58, -1.55);

    scene.add(new THREE.HemisphereLight("#e2ecd8", "#3a4236", 0.95));
    const dir = new THREE.DirectionalLight("#f2f8ea", 1.25);
    dir.position.set(2.2, 6.2, 3.4);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.bias = -0.0004;
    dir.shadow.normalBias = 0.02;
    dir.shadow.radius = 3.0;
    dir.shadow.camera.left = -5;
    dir.shadow.camera.right = 5;
    dir.shadow.camera.top = 5;
    dir.shadow.camera.bottom = -5;
    scene.add(dir);

    // 3D yard dirt floor (receives real cast shadows!)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 12),
      new THREE.MeshStandardMaterial({ map: epTex.yardDirt, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -0.5);
    floor.receiveShadow = true;
    scene.add(floor);

    // 4 real 3D glossy puddle discs
    const pMat = new THREE.MeshStandardMaterial({ color: "#191f1a", roughness: 0.14, metalness: 0.35 });
    for (const [px, pz, sx, sy, rot] of [
      [-1.45, -1.65, 0.68, 0.42, 0.0],
      [0.75, -2.25, 0.82, 0.48, 0.25],
      [0.42, 0.15, 0.95, 0.56, 0.5],
      [-1.65, 0.65, 0.72, 0.44, 0.75],
    ]) {
      const pd = new THREE.Mesh(new THREE.CircleGeometry(1, 24), pMat);
      pd.rotation.set(-Math.PI / 2, 0, rot);
      pd.scale.set(sx, sy, 1);
      pd.position.set(px, 0.015, pz);
      scene.add(pd);
    }

    // Two intersecting 3D dark wooden fences
    const fMat = new THREE.MeshStandardMaterial({ color: "#232820", roughness: 0.94 });
    const backFence = new THREE.Mesh(new THREE.BoxGeometry(10, 1.65, 0.08), fMat);
    backFence.position.set(0, 0.82, -3.35);
    scene.add(backFence);
    for (let i = 0; i < 30; i++) {
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.72, 0.07), fMat);
      pk.position.set(-4.5 + i * 0.31, 0.85, -3.31);
      scene.add(pk);
    }
    const leftFence = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.65, 0.08), fMat);
    leftFence.rotation.y = Math.PI / 2;
    leftFence.position.set(-2.95, 0.82, -0.45);
    scene.add(leftFence);

    // 3D oblique wooden bench (beveled diorama geometry!)
    const bMat = new THREE.MeshStandardMaterial({ map: epTex.fenceWood, color: "#4e5848", roughness: 0.9 });
    const bench = new THREE.Group();
    bench.position.set(-1.32, 0, -2.18);
    bench.rotation.y = 0.35;
    const bTop = new THREE.Mesh(createBeveledBoxGeometry(0.96, 0.09, 0.38, 0.018), bMat);
    bTop.position.y = 0.44;
    bTop.castShadow = true;
    const bL = new THREE.Mesh(createBeveledBoxGeometry(0.09, 0.44, 0.32, 0.014), bMat);
    bL.position.set(-0.38, 0.22, 0);
    bL.castShadow = true;
    const bR = new THREE.Mesh(createBeveledBoxGeometry(0.09, 0.44, 0.32, 0.014), bMat);
    bR.position.set(0.38, 0.22, 0);
    bR.castShadow = true;
    bench.add(bTop, bL, bR);
    scene.add(bench);

    // 3D steel mushroom vent pipe foreground-left
    const pipeG = new THREE.Group();
    pipeG.position.set(-1.12, 0, 1.05);
    const pShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.92, 16),
      new THREE.MeshStandardMaterial({ color: "#5c6f82", roughness: 0.48, metalness: 0.58 })
    );
    pShaft.position.y = 0.46;
    pShaft.castShadow = true;
    const pCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.20, 18),
      new THREE.MeshStandardMaterial({ color: "#4c5f73", roughness: 0.44, metalness: 0.62 })
    );
    pCap.position.y = 0.96;
    pCap.castShadow = true;
    pipeG.add(pShaft, pCap);
    scene.add(pipeG);

    // Stylized 2D Bézier motionless crow perched on fence (shown in #19 empty morning feed!)
    const crowG = new THREE.Group();
    crowG.position.set(-1.42, 1.71, -3.28);
    const rtCrowSize = 0.72;
    const crowMesh = new THREE.Mesh(new THREE.PlaneGeometry(rtCrowSize, rtCrowSize), crowCard.mat);
    crowMesh.position.set(0.03, rtCrowSize * 0.332, 0);
    crowMesh.rotation.y = 0.08;
    crowG.add(crowMesh);
    scene.add(crowG);

    // Live animated 3D zombies walking inside yard (with soft blurred contact shadow blobs beneath their feet!)
    const zBlobMat = new THREE.MeshBasicMaterial({ map: pbr.shadowTex, transparent: true, opacity: 0.84, depthWrite: false });
    const zombieMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.60), cards.infected[0].mat);
    zombieMesh.position.set(-0.6, 0.80, -1.35);
    scene.add(zombieMesh);
    const zombieBlob1 = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.48), zBlobMat);
    zombieBlob1.rotation.x = -Math.PI / 2;
    zombieBlob1.position.set(-0.6, 0.02, -1.35);
    scene.add(zombieBlob1);

    const zombieMesh2 = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 1.50), cards.infected[1].mat);
    zombieMesh2.position.set(0.45, 0.75, -1.95);
    zombieMesh2.visible = false;
    scene.add(zombieMesh2);
    const zombieBlob2 = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.44), zBlobMat);
    zombieBlob2.rotation.x = -Math.PI / 2;
    zombieBlob2.position.set(0.45, 0.02, -1.95);
    zombieBlob2.visible = false;
    scene.add(zombieBlob2);

    const screenMat = new THREE.MeshBasicMaterial({ map: rt.texture });
    return { rt, scene, cam, crowG, zombieMesh, zombieMesh2, zombieBlob1, zombieBlob2, screenMat };
  }, [epTex.yardDirt, epTex.fenceWood, cards.infected, pbr.shadowTex, crowCard.mat]);

  useEffect(() => {
    return () => {
      cctvRt.rt.dispose();
      cctvRt.screenMat.dispose();
    };
  }, [cctvRt]);

  // Render LIVE 3D yard scene into desk CRT monitor RenderTarget whenever in bunker_desk!
  if (world === "bunker_desk") {
    const isArchiveShot =
      (t >= S.s22_archive_ots && t < S.s24_blood_shock) ||
      (t >= S.s25_frozen_reveal && t < S.s26a_filter_tense);

    let isEmptyMorning = t >= S.s19_desk_empty;
    let dayText = isEmptyMorning ? "TAG 21  07:40:02" : "TAG 03  16:14:24";
    let archiveDay = 21.0;
    let showArchiveZombies = false;

    if (t >= S.s21a_notice_push && t < S.s21b_crow_zoom) {
      dayText = "TAG 21  07:40:05";
    } else if (t >= S.s22_archive_ots && t < S.s23_archive_cu) {
      archiveDay = 21.0;
      dayText = "TAG 21  07:40:12";
    } else if (t >= S.s23_archive_cu && t < S.s24_blood_shock) {
      const p23 = clamp01((t - S.s23_archive_cu) / (S.s24_blood_shock - S.s23_archive_cu));
      archiveDay = lerp(21.0, 18.2, p23);
      dayText = `TAG ${Math.round(archiveDay)}  07:40:12`;
    } else if (t >= S.s25_frozen_reveal && t < S.s26a_filter_tense) {
      // Exact ORIG #17 -> #20: scrubs 21 -> 16 (frozen empty + crow!), then UNFREEZES at TAG 14 with LIVE 3D ZOMBIES!
      const p25 = clamp01((t - S.s25_frozen_reveal) / (S.s26a_filter_tense - S.s25_frozen_reveal));
      if (p25 < 0.48) {
        archiveDay = lerp(21.0, 15.2, p25 / 0.48);
        dayText = `TAG ${String(Math.round(archiveDay)).padStart(2, "0")}  07:40:14`;
      } else {
        archiveDay = 14.0;
        const sec = 27 + Math.floor((p25 - 0.48) * 4);
        dayText = `TAG 14  06:11:${String(sec).padStart(2, "0")}`;
        showArchiveZombies = true;
        isEmptyMorning = false;
      }
    }

    paintDeskMonitorHud(epTex.deskMonitor, {
      dayText,
      t,
      isArchive: isArchiveShot,
      archiveDay,
    });

    if (showArchiveZombies) {
      // Unfrozen TAG 14 playback: 2 live shambling zombies appear in the 3D monitor yard!
      const pz = clamp01((t - (S.s25_frozen_reveal + 1.25)) / 1.35);
      const z0 = (pz * 1.4) % 1 || 0.001;
      const z1 = (pz * 1.15 + 0.45) % 1 || 0.001;
      cards.infected[0].update({ view: "profile", facing: 1, walkPhase: z0, mouthOpen: 0.36, liveTime: t, liveSeed: 7.2 });
      cards.infected[1].update({ view: "profile", facing: -1, walkPhase: z1, mouthOpen: 0.30, liveTime: t, liveSeed: 9.4 });
      cctvRt.zombieMesh.position.set(lerp(-0.95, -0.35, zombieLurchProgress(pz, 1.4)), 0.80, -1.25);
      cctvRt.zombieMesh2.position.set(lerp(0.85, 0.30, zombieLurchProgress(pz, 1.15)), 0.75, -2.10);
      cctvRt.zombieBlob1.position.set(cctvRt.zombieMesh.position.x, 0.02, -1.25);
      cctvRt.zombieBlob2.position.set(cctvRt.zombieMesh2.position.x, 0.02, -2.10);
      cctvRt.zombieMesh.visible = true;
      cctvRt.zombieMesh2.visible = true;
      cctvRt.zombieBlob1.visible = true;
      cctvRt.zombieBlob2.visible = true;
      cctvRt.crowG.visible = false;
    } else if (!isEmptyMorning) {
      const p14 = clamp01((t - S.s14_desk_ots) / (S.s15_cctv_day03 - S.s14_desk_ots));
      const zStep = (p14 * 1.1) % 1;
      cards.infected[0].update({
        view: "profile",
        facing: 1,
        walkPhase: zStep > 0 ? zStep : 0.001,
        mouthOpen: 0.35,
        liveTime: t,
        liveSeed: 7.2,
      });
      cctvRt.zombieMesh.position.set(lerp(-1.05, -0.58, zombieLurchProgress(p14, 1.1)), 0.80, -1.35);
      cctvRt.zombieBlob1.position.set(cctvRt.zombieMesh.position.x, 0.02, -1.35);
      cctvRt.zombieMesh.visible = true;
      cctvRt.zombieMesh2.visible = false;
      cctvRt.zombieBlob1.visible = true;
      cctvRt.zombieBlob2.visible = false;
      cctvRt.crowG.visible = false;
    } else {
      cctvRt.zombieMesh.visible = false;
      cctvRt.zombieMesh2.visible = false;
      cctvRt.zombieBlob1.visible = false;
      cctvRt.zombieBlob2.visible = false;
      cctvRt.crowG.visible = true;
    }

    (cctvRt.scene.background as THREE.Color).set(isEmptyMorning ? "#c7d1ba" : "#b4bfa8");
    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(cctvRt.rt);
    gl.clear();
    gl.render(cctvRt.scene, cctvRt.cam);
    gl.setRenderTarget(prevTarget);
  }

  // =========================================================================
  // Character choreography & Camera framing per shot (Act 1 + Act 2)
  // =========================================================================
  let camPos: [number, number, number] = [0, 1.5, 4.2];
  let camLook: [number, number, number] = [0, 1.35, 0];
  let camFov = 42;
  let camRoll = 0;
  let dofFocus = 4.2;
  let dofCInf = 2.0;

  // Opening 0.00-3.15s Single-Take Cold Open: Close-Up Two-Handed Hatch SLAM (0.40s) -> Continuous Pullback + Ladder Descent!
  const isOpeningTake = t < S.s02_neighbor;
  const openSlamT = 0.40;
  const openPullP = clamp01(t / openSlamT);
  const openSlamEase = openPullP * openPullP; // accelerating downward yank!
  const openPost = Math.max(0, t - openSlamT);
  const openRebound = t >= openSlamT && t < openSlamT + 0.14 ? -Math.sin(((t - openSlamT) / 0.14) * Math.PI) * 0.045 : 0;
  const openHatchAngle = t < openSlamT ? lerp(-0.62, 0, openSlamEase) : openRebound;
  const openShakeDecay = t >= openSlamT ? Math.exp(-openPost * 6.5) : 0;
  const openShakeX = isOpeningTake ? Math.sin(openPost * 96) * 0.095 * openShakeDecay : 0;
  const openShakeY = isOpeningTake ? Math.cos(openPost * 124) * 0.075 * openShakeDecay : 0;
  const openShakeRoll = isOpeningTake ? Math.sin(openPost * 78) * 0.042 * openShakeDecay : 0;
  const openBulbSwing = isOpeningTake && t >= openSlamT ? Math.sin(openPost * 11.5) * Math.exp(-openPost * 1.45) * 0.36 : 0;

  // Hero ladder descent kinematics (perched high at hatch x=-0.92, y=1.82 -> rung-by-rung descent 0.72..2.52s -> floor y=0.0!)
  const hatchX = -0.92;
  const climbStart = 0.72;
  const climbEnd = 2.52;
  const climbU = clamp01((t - climbStart) / (climbEnd - climbStart));
  const rungSteps = 4;
  const steppedClimb = Math.min(1, climbU + Math.sin(climbU * rungSteps * Math.PI * 2) * 0.024);
  const openHeroY = isOpeningTake ? lerp(1.82, 0.0, steppedClimb) : 0.0;
  const openHeroX = isOpeningTake
    ? lerp(hatchX, -0.52, smoothstep(climbEnd, S.s02_neighbor - 0.10, t))
    : -0.36;
  const openHeroZ = isOpeningTake
    ? lerp(0.40, 0.56, smoothstep(climbEnd, S.s02_neighbor - 0.10, t))
    : 0.45;

  // Act 1 outbreak hatch & bolt kinematics (s05/s06)
  const p05 = clamp01((t - S.s05_hatch_slam) / (S.s06_three_locks - S.s05_hatch_slam));
  const hatchCloseP = smoothstep(0.08, 0.56, p05);
  const hatchSlamShake =
    t >= S.s05_hatch_slam && t < S.s06_three_locks && p05 >= 0.54 && p05 <= 0.72
      ? Math.sin((p05 - 0.54) * 95) * (1 - (p05 - 0.54) / 0.18) * 0.045
      : 0;

  const p06 = clamp01((t - S.s06_three_locks) / (S.s07_food_cans - S.s06_three_locks));
  const bolt1 = smoothstep(0.05, 0.20, p06);
  const bolt2 = smoothstep(0.32, 0.48, p06);
  const bolt3 = smoothstep(0.58, 0.74, p06);
  const boltShake =
    t >= S.s06_three_locks && t < S.s07_food_cans
      ? (p06 > 0.17 && p06 < 0.25 ? Math.sin(p06 * 220) * 0.025 : 0) +
        (p06 > 0.45 && p06 < 0.53 ? Math.sin(p06 * 220) * 0.025 : 0) +
        (p06 > 0.71 && p06 < 0.80 ? Math.sin(p06 * 220) * 0.03 : 0)
      : 0;

  // Act 2 hand crank rotation (continuous smooth 360° circular cranking in #12)
  const crankAngle = (t - S.s12_hand_crank) * 6.4;

  // Act 2 infected positions (ONLY set walkPhase > 0 while translating!)
  const p15 = clamp01((t - S.s15_cctv_day03) / (S.s16a_cross_sec - S.s15_cctv_day03));
  const p16a = clamp01((t - S.s16a_cross_sec) / (S.s16b_roam_pipe - S.s16a_cross_sec));
  const p16b = clamp01((t - S.s16b_roam_pipe) / (S.s16c_vigil_cu - S.s16b_roam_pipe));
  const p17 = clamp01((t - S.s17_cctv_ff) / (S.s18_cctv_empty - S.s17_cctv_ff));

  if (t < S.s02_neighbor) {
    // Shot #01 (0.00 - 3.15s): SINGLE-TAKE COLD OPEN!
    // 0.00-0.40s: Tight close-up — Hero grips overhead hatch handle with BOTH hands & yanks it shut!
    // 0.40-0.72s: Violent impact shake, dust burst, swinging bulb, flinch!
    // 0.72-2.52s: Smooth diagonal crane pullback revealing ENTIRE stocked bunker as Hero turns onto ladder (back view) & climbs rung-by-rung!
    // 2.52-3.15s: Hero lands on floor, steps right & turns around proudly facing camera with shelves 100% unobstructed!
    const impactKick = t >= openSlamT ? Math.exp(-openPost * 7.2) : 0;
    const pullBack = smoothstep(0.62, S.s02_neighbor - 0.10, t);
    camPos = [
      lerp(hatchX + 0.24, 0.24, pullBack) + openShakeX,
      lerp(2.86, 1.58, pullBack) + openShakeY,
      lerp(2.42, 5.55, pullBack) - impactKick * 0.16,
    ];
    camLook = [
      lerp(hatchX + 0.02, 0.04, pullBack) + openShakeX * 0.35,
      lerp(3.12, 1.54, pullBack) + openShakeY * 0.45,
      lerp(0.18, -1.25, pullBack),
    ];
    camFov = lerp(49, 48, pullBack) - impactKick * 3.2;
    camRoll = openShakeRoll;
    dofFocus = lerp(2.2, 5.2, pullBack);
    dofCInf = lerp(1.4, 0.7, pullBack);

    const isPulling = t < openSlamT + 0.18;
    const isFlinch = t >= openSlamT && t < openSlamT + 0.26;
    const isClimbing = t >= climbStart && t < climbEnd;
    const isLanded = t >= climbEnd;
    const climbPhase = (t - climbStart) * 1.25;

    cards.hero.update({
      view: isClimbing ? "back" : "front",
      expr: isFlinch ? "relieved_squeeze" : isLanded ? "happy_relief" : "deadpan",
      armPose: isPulling
        ? "pull_overhead"
        : isClimbing
        ? "climb_ladder"
        : isLanded
        ? "hips"
        : "pull_overhead",
      actionPhase: isPulling ? openSlamEase : isClimbing ? climbPhase : 1.0,
      lookY: t < openSlamT + 0.24 ? -0.82 : 0.0,
      headTilt: isFlinch ? 0.08 : isClimbing ? Math.sin(climbPhase * Math.PI * 2) * 0.04 : isLanded ? -0.025 : -0.05,
      squash: t < openSlamT ? lerp(0.03, -0.04, openSlamEase) : isFlinch ? -0.05 : 0,
      mouthOpen: isLanded ? lerp(0.22, 0.50, smoothstep(climbEnd, S.s02_neighbor - 0.15, t)) : 0.10,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s02b_hero_resolve) {
    // Shot #02: Neighbor laughing over wooden picket fence
    const p = clamp01((t - S.s02_neighbor) / (S.s02b_hero_resolve - S.s02_neighbor));
    camPos = [0.06, 1.62, lerp(2.85, 2.52, p)];
    camLook = [0, 1.52, -0.8];
    camFov = 42;
    dofFocus = 3.1;
    dofCInf = 4.0;
    const chuckle = Math.sin(t * 14.5) * 0.5 + 0.5;
    cards.neighbor.update({
      view: "front",
      expr: "happy_relief",
      armPose: "hips",
      mouthOpen: 0.52 + chuckle * 0.44,
      headTilt: -0.04 - chuckle * 0.045,
      breath: chuckle * 0.45,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 4.3,
    });
  } else if (t < S.s03a_tv_ots) {
    // Shot #02b (0.87s snappy reaction cut!): Tight Hero determined CU framed upper-mid cleanly above bottom captions!
    const p = clamp01((t - S.s02b_hero_resolve) / (S.s03a_tv_ots - S.s02b_hero_resolve));
    camPos = [lerp(-0.40, -0.34, p), 1.34, lerp(2.38, 2.14, p)];
    camLook = [-0.36, 1.20, 0.25];
    camFov = 40;
    dofFocus = 2.1;
    dofCInf = 3.2;
    cards.hero.update({
      view: "front",
      expr: "deadpan",
      armPose: "hips",
      headTilt: lerp(0.02, -0.025, p),
      lookY: -0.1,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.4,
    });
  } else if (t < S.s03b_tv_alarm) {
    // Shot #03a: Living room OTS blue newsroom alert ("Doch heute meldet das Fernsehen:")
    const p = clamp01((t - S.s03a_tv_ots) / (S.s03b_tv_alarm - S.s03a_tv_ots));
    camPos = [lerp(-0.18, -0.08, p), 1.48, lerp(3.42, 3.02, p)];
    camLook = [lerp(0.10, 0.18, p), 1.48, -1.55];
    camFov = 43;
    dofFocus = 3.8;
    dofCInf = 3.0;
    cards.hero.update({
      view: "back",
      expr: "neutral",
      armPose: "idle",
      headTilt: lerp(0.01, -0.02, p),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s04_empty_yard) {
    // Shot #03b: Hard punch-in framing ENTIRE blazing red/yellow SEUCHENALARM TV screen cleanly with bezel margin!
    const p = clamp01((t - S.s03b_tv_alarm) / (S.s04_empty_yard - S.s03b_tv_alarm));
    const jitter = Math.sin(t * 48) * 0.004 * (1 - p);
    camPos = [0.36 + jitter, 1.66, lerp(1.36, 1.06, p)];
    camLook = [0.36, 1.66, -1.52];
    camFov = lerp(44, 41, p);
    dofFocus = 2.6;
    dofCInf = 0.0;
  } else if (t < S.s05_hatch_slam) {
    // Shot #04: Brightened moonlit cobalt deserted yard match cut (active push-out, zero pitch-black STILL!)
    const p = clamp01((t - S.s04_empty_yard) / (S.s05_hatch_slam - S.s04_empty_yard));
    camPos = [lerp(0.14, -0.10, p), lerp(1.56, 1.68, p), lerp(2.55, 3.12, p)];
    camLook = [0, 1.52, -0.8];
    camFov = 44;
    dofFocus = 3.2;
    dofCInf = 1.8;
  } else if (t < S.s06_three_locks) {
    // Shot #05: Steep low-angle hatch slam
    camPos = [0.22 + hatchSlamShake, lerp(0.95, 1.02, p05) + hatchSlamShake * 0.6, 2.28];
    camLook = [-0.08, lerp(2.15, 2.28, p05), -0.45];
    camFov = 50;
    dofFocus = 2.3;
    dofCInf = 2.2;
    cards.hero.update({
      view: "front",
      expr: "deadpan",
      armPose: p05 < 0.52 ? "raise_right" : "idle",
      lookY: -0.82,
      headTilt: lerp(-0.04, 0.02, hatchCloseP),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s07_food_cans) {
    // Shot #06: 3 sequential steel deadbolts
    camPos = [0.24 + boltShake, 1.24 + boltShake * 0.5, lerp(1.78, 1.56, p06)];
    camLook = [0, 2.96, -0.32];
    camFov = 46;
    dofFocus = 2.4;
    dofCInf = 2.6;
  } else if (t < S.s08_water_jugs) {
    // Shot #07: Food cans macro
    const p = clamp01((t - S.s07_food_cans) / (S.s08_water_jugs - S.s07_food_cans));
    camPos = [lerp(-0.24, 0.24, p), 2.12, 1.62];
    camLook = [lerp(-0.08, 0.08, p), 2.04, -1.55];
    camFov = 40;
    dofFocus = 3.15;
    dofCInf = 3.4;
  } else if (t < S.s09_generator) {
    // Shot #08: Water canisters macro
    const p = clamp01((t - S.s08_water_jugs) / (S.s09_generator - S.s08_water_jugs));
    camPos = [lerp(-0.15, 0.14, p), lerp(1.38, 1.26, p), lerp(1.78, 1.54, p)];
    camLook = [0, 1.20, -1.55];
    camFov = 40;
    dofFocus = 3.15;
    dofCInf = 3.2;
  } else if (t < S.s10_gen_sign) {
    // Shot #09: Dormant diesel generator
    const p = clamp01((t - S.s09_generator) / (S.s10_gen_sign - S.s09_generator));
    camPos = [lerp(2.78, 3.05, p), 1.48, lerp(2.25, 1.92, p)];
    camLook = [4.45, 0.76, -0.38];
    camFov = 44;
    dofFocus = 2.9;
    dofCInf = 3.0;
  } else if (t < S.act1_end) {
    // Shot #10: Generator warning sign macro
    const p = clamp01((t - S.s10_gen_sign) / (S.act1_end - S.s10_gen_sign));
    camPos = [4.55, 0.74, lerp(1.58, 1.38, p)];
    camLook = [4.55, 0.72, -0.35];
    camFov = 38;
    dofFocus = 1.65;
    dofCInf = 4.2;
  } else if (t < S.s12_hand_crank) {
    // Shot #11 (ORIG #02 @ 18.22s): Tight cutaway panning along horizontal underground vent pipe with airflow pulses!
    const p = clamp01((t - S.s11_vent_ext) / (S.s12_hand_crank - S.s11_vent_ext));
    camPos = [lerp(-0.55, 0.28, p), 0.72, 3.85];
    camLook = [lerp(-0.45, 0.32, p), 0.66, 0.0];
    camFov = 44;
    dofFocus = 3.85;
    dofCInf = 0.0;
  } else if (t < S.s13_cam_ext) {
    // Shot #12 (ORIG #03-#05): 3/4 oblique angle showing 3D cylindrical blower depth + fluttering red ribbon + 360° crank!
    const p = clamp01((t - S.s12_hand_crank) / (S.s13_cam_ext - S.s12_hand_crank));
    camPos = [lerp(1.12, 1.24, p), 1.30, lerp(2.38, 2.22, p)];
    camLook = [1.66, 1.22, -0.78];
    camFov = 42;
    dofFocus = 3.15;
    dofCInf = 2.4;
  } else if (t < S.s14_desk_ots) {
    // Shot #13 (ORIG #06-#07): Low-angle 3/4 architectural corner looking UP at house eaves + L-bracket CCTV camera!
    const p = clamp01((t - S.s13_cam_ext) / (S.s14_desk_ots - S.s13_cam_ext));
    camPos = [lerp(0.62, 0.50, p), 1.34, lerp(3.25, 2.75, p)];
    camLook = [-0.08, 2.08, -0.55];
    camFov = 42;
    dofFocus = 3.65;
    dofCInf = 2.0;
  } else if (t < S.s15_cctv_day03) {
    // Shot #14 (ORIG #08): Strong 3/4 diagonal bunker corner OTS — receding wooden desk & deep 3D CRT monitor!
    const p = clamp01((t - S.s14_desk_ots) / (S.s15_cctv_day03 - S.s14_desk_ots));
    camPos = [lerp(-0.92, -0.78, p), 1.56, lerp(1.58, 1.38, p)];
    camLook = [0.36, 1.34, -0.96];
    camFov = 45;
    dofFocus = 2.75;
    dofCInf = 2.2;
    cards.hero.update({
      view: "back",
      expr: "neutral",
      armPose: "idle",
      headTilt: lerp(0.0, -0.02, p),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s16a_cross_sec) {
    // Shot #15 (ORIG #09-#10): High corner-mounted 3D CCTV — SLOW asymmetric limping zombie shamble (~0.55 Hz)!
    camPos = [1.55, 3.05, 3.35];
    camLook = [-0.35, 0.58, -1.55];
    camFov = 48;
    dofFocus = 5.0;
    dofCInf = 0.0;
    const z15Phase = (p15 * 1.35) % 1;
    cards.infected[0].update({
      view: "profile",
      facing: 1,
      walkPhase: z15Phase > 0 ? z15Phase : 0.001,
      mouthOpen: 0.38,
      liveTime: t,
      liveSeed: 7.2,
    });
  } else if (t < S.s16b_roam_pipe) {
    // Shot #16a (ORIG #11-#12): Subterranean 3D cutaway — eerie swaying crooked-neck zombies above, brightly lit bunker below!
    camPos = [0.06, 0.42, lerp(6.35, 5.88, p16a)];
    camLook = [0.06, 0.32, 0];
    camFov = 46;
    dofFocus = 6.2;
    dofCInf = 0.0;
    cards.hero.update({
      view: "front",
      expr: "deadpan",
      armPose: "idle",
      lookY: -0.35,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
    cards.infected[0].update({
      view: "front",
      lookY: 0.35,
      mouthOpen: 0.36,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 7.2,
    });
    cards.infected[1].update({
      view: "profile",
      facing: -1,
      mouthOpen: 0.28,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 9.4,
    });
  } else if (t < S.s16c_vigil_cu) {
    // Shot #16b (ORIG #13-#15): Dramatic 3/4 cobalt-blue yard — SLOW halting limp-drag zombie shamble (~0.5 Hz)!
    camPos = [lerp(-0.18, -0.05, p16b), 1.34, lerp(2.22, 1.98, p16b)];
    camLook = [0.16, 1.24, -0.85];
    camFov = 46;
    dofFocus = 2.6;
    dofCInf = 2.4;
    const z0Phase = (p16b * 1.45) % 1;
    const z1Phase = (p16b * 1.25 + 0.45) % 1;
    cards.infected[0].update({
      view: "profile",
      facing: 1,
      walkPhase: z0Phase > 0 ? z0Phase : 0.001,
      mouthOpen: 0.42,
      liveTime: t,
      liveSeed: 7.2,
    });
    cards.infected[1].update({
      view: "profile",
      facing: 1,
      walkPhase: z1Phase > 0 ? z1Phase : 0.001,
      mouthOpen: 0.30,
      liveTime: t,
      liveSeed: 9.4,
    });
  } else if (t < S.s17_cctv_ff) {
    // Shot #16c (ORIG #16-#18): True 3/4 bunker corner with ceiling beams + foreground blower & fluttering red ribbon!
    const p = clamp01((t - S.s16c_vigil_cu) / (S.s17_cctv_ff - S.s16c_vigil_cu));
    camPos = [lerp(-0.32, -0.22, p), 1.48, lerp(2.26, 2.08, p)];
    camLook = [0.14, 1.44, -0.35];
    camFov = 42;
    dofFocus = 2.45;
    dofCInf = 3.2;
    cards.heroTired.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      headTilt: lerp(0.014, -0.014, smoothstep(0.2, 0.85, p)),
      lookX: lerp(-0.08, 0.08, p),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    });
  } else if (t < S.s18_cctv_empty) {
    // Shot #17 (ORIG #19): High corner-mounted 3D CCTV Fast-Forward >> x2000 — 3 clean non-colliding shambling lanes!
    camPos = [1.55, 3.05, 3.35];
    camLook = [-0.35, 0.58, -1.55];
    camFov = 48;
    dofFocus = 5.0;
    dofCInf = 0.0;
    cards.infected[0].update({
      view: "profile",
      facing: 1,
      walkPhase: (p17 * 3.8) % 1 || 0.001,
      mouthOpen: 0.4,
      liveTime: t,
      liveSeed: 1.5,
    });
    cards.infected[1].update({
      view: "profile",
      facing: -1,
      walkPhase: (p17 * 3.4 + 0.35) % 1 || 0.001,
      mouthOpen: 0.32,
      liveTime: t,
      liveSeed: 3.1,
    });
    cards.infected[2].update({
      view: "profile",
      facing: 1,
      walkPhase: (p17 * 3.2 + 0.7) % 1 || 0.001,
      mouthOpen: 0.35,
      liveTime: t,
      liveSeed: 5.7,
    });
  } else if (t < S.s19_desk_empty) {
    // Shot #18 (ORIG #20-#21): Exact same high corner-mounted 3D CCTV camera — empty yard + crisp motionless crow on fence!
    camPos = [1.55, 3.05, 3.35];
    camLook = [-0.35, 0.58, -1.55];
    camFov = 48;
    dofFocus = 5.0;
    dofCInf = 0.0;
  } else if (t < S.act2_end) {
    // Shot #19 (ORIG #22-#23): Strong 3/4 diagonal bunker corner OTS — watching empty morning CRT monitor!
    const p = clamp01((t - S.s19_desk_empty) / (S.act2_end - S.s19_desk_empty));
    camPos = [lerp(-0.92, -0.78, p), 1.56, lerp(1.58, 1.40, p)];
    camLook = [0.36, 1.34, -0.96];
    camFov = 45;
    dofFocus = 2.75;
    dofCInf = 2.2;
    cards.hero.update({
      view: "back",
      expr: "neutral",
      armPose: "idle",
      headTilt: lerp(-0.015, 0.025, smoothstep(0.2, 0.8, p)),
      breath: lerp(-0.2, 0.25, p),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s21a_notice_push) {
    // Shot #20 (ORIG #02-#03): Warm relieved closed-eye smile blooming in 3D bunker corner!
    const p = clamp01((t - S.s20_relief) / (S.s21a_notice_push - S.s20_relief));
    camPos = [lerp(-0.30, -0.22, p), 1.48, lerp(2.24, 2.08, p)];
    camLook = [0.12, 1.44, -0.35];
    camFov = 42;
    dofFocus = 2.45;
    dofCInf = 3.2;
    cards.hero.update({
      view: "front",
      expr: p < 0.16 ? "neutral" : "happy_relief",
      armPose: "idle",
      mouthOpen: lerp(0.18, 0.72, smoothstep(0.15, 0.80, p)),
      headTilt: lerp(-0.02, 0.032, smoothstep(0.15, 0.85, p)),
      breath: lerp(-0.2, 0.35, p),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s21b_crow_zoom) {
    // Shot #21a (ORIG #04-#06): Smooth continuous 3D push-in from OTS right into the live 3D CRT monitor glass!
    const p = clamp01((t - S.s21a_notice_push) / (S.s21b_crow_zoom - S.s21a_notice_push));
    const zIn = smoothstep(0.15, 1.0, p);
    camPos = [lerp(-0.82, 0.14, zIn), lerp(1.54, 1.48, zIn), lerp(1.42, 0.02, zIn)];
    camLook = [lerp(0.36, 0.42, zIn), lerp(1.38, 1.46, zIn), -1.02];
    camFov = lerp(45, 34, zIn);
    dofFocus = 2.0;
    dofCInf = lerp(2.2, 0.0, zIn);
    cards.hero.update({
      view: "back",
      expr: "neutral",
      armPose: "idle",
      headTilt: lerp(0.0, -0.04, zIn),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s21b_yesterday) {
    // Shot #21b (TAG 21): CCTV Digital ZOOM x1.8 -> x4.4 onto motionless black crow on fence!
    const pZoom = clamp01((t - S.s21b_crow_zoom) / (S.s21b_yesterday - S.s21b_crow_zoom));
    const zoomCurve = smoothstep(0.0, 0.85, pZoom);
    camPos = [
      lerp(-0.42, -1.18, zoomCurve),
      lerp(2.42, 1.98, zoomCurve),
      lerp(0.85, -0.45, zoomCurve),
    ];
    camLook = [lerp(-1.12, -1.36, zoomCurve), lerp(1.56, 1.82, zoomCurve), -3.31];
    camFov = lerp(44, 36, zoomCurve);
    dofFocus = 2.8;
    dofCInf = 0.0;
  } else if (t < S.s21c_hero_squint) {
    // Shot #21b_yesterday (TAG 20 ◀ GESTERN): Hard stepped jump to x5.4 + slate-dusk angle shift!
    const p = clamp01((t - S.s21b_yesterday) / (S.s21c_hero_squint - S.s21b_yesterday));
    camPos = [-1.26, 1.92, lerp(-0.68, -0.84, p)];
    camLook = [-1.37, 1.84, -3.31];
    camFov = 34;
    dofFocus = 2.5;
    dofCInf = 0.0;
  } else if (t < S.s21b_two_days) {
    // Shot #21c (40-55s Mid-Anomaly Reaction Cut!): Tight puzzled Hero leaning & squinting closely at CRT monitor!
    const p = clamp01((t - S.s21c_hero_squint) / (S.s21b_two_days - S.s21c_hero_squint));
    camPos = [lerp(-0.28, -0.18, p), 1.49, lerp(2.08, 1.84, p)];
    camLook = [0.08, 1.47, -0.26];
    camFov = 39;
    dofFocus = 2.15;
    dofCInf = 3.4;
    cards.heroTired.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      headTilt: lerp(0.02, -0.05, p),
      lookX: -0.18,
      lookY: 0.05,
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.7,
    });
  } else if (t < S.s21b_seven_days) {
    // Shot #21b_two_days (TAG 19 ◀ VORGESTERN): Hard stepped jump to x6.2 + warm amber evening sky!
    const p = clamp01((t - S.s21b_two_days) / (S.s21b_seven_days - S.s21b_two_days));
    camPos = [-1.32, 1.89, lerp(-0.92, -1.06, p)];
    camLook = [-1.38, 1.85, -3.31];
    camFov = 32;
    dofFocus = 2.3;
    dofCInf = 0.0;
  } else if (t < S.s22_archive_ots) {
    // Shot #21b_seven_days (TAG 14 ◀ VOR 7 TAGEN): Hard jump to extreme macro x7.2 + stark IDENTISCHES BILD warning stamp!
    const p = clamp01((t - S.s21b_seven_days) / (S.s22_archive_ots - S.s21b_seven_days));
    camPos = [-1.36, 1.87, lerp(-1.12, -1.32, p)];
    camLook = [-1.38, 1.86, -3.31];
    camFov = lerp(31, 27, p);
    dofFocus = 2.1;
    dofCInf = 0.0;
  } else if (t < S.s23_archive_cu) {
    // Shot #22 (ORIG #14): Tight 3/4 OTS angled slightly down at CRT monitor revealing bottom archive scrub bar!
    const p = clamp01((t - S.s22_archive_ots) / (S.s23_archive_cu - S.s22_archive_ots));
    camPos = [lerp(-0.78, -0.66, p), 1.46, lerp(1.24, 1.08, p)];
    camLook = [0.36, 1.34, -0.98];
    camFov = 42;
    dofFocus = 2.25;
    dofCInf = 2.2;
    cards.hero.update({
      view: "back",
      expr: "neutral",
      armPose: "idle",
      headTilt: -0.03,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
  } else if (t < S.s24_blood_shock) {
    // Shot #23 (ORIG #15): Full 3D CRT monitor framed cleanly showing KAM 1 · HOF, ● ARCHIV, 3D yard & complete 14..21 scrub bar!
    const p = clamp01((t - S.s23_archive_cu) / (S.s24_blood_shock - S.s23_archive_cu));
    camPos = [lerp(0.06, 0.14, p), 1.46, lerp(0.84, 0.72, p)];
    camLook = [0.42, 1.44, -1.02];
    camFov = 42;
    dofFocus = 1.9;
    dofCInf = 0.0;
  } else if (t < S.s25_frozen_reveal) {
    // Shot #24 (ORIG #16): ICY COLD-BLUE SHOCK LIGHTING WHIP! Tight front horror close-up (~62% width)!
    const p = clamp01((t - S.s24_blood_shock) / (S.s25_frozen_reveal - S.s24_blood_shock));
    camPos = [lerp(-0.24, -0.18, p), 1.50, lerp(2.04, 1.82, p)];
    camLook = [0.08, 1.48, -0.25];
    camFov = 39;
    dofFocus = 2.15;
    dofCInf = 4.2;
    cards.heroTired.update({
      view: "front",
      expr: "shock",
      armPose: "idle",
      mouthOpen: lerp(0.75, 0.96, smoothstep(0.0, 0.35, p)),
      headTilt: lerp(0.0, -0.028, smoothstep(0.0, 0.4, p)),
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    });
  } else if (t < S.s26a_filter_tense) {
    // Shot #25 (ORIG #17-#20): Full 3D CRT monitor pushing gently in — complete ● ARCHIV HUD + 14..21 bar + TAG 14 zombie unfreeze!
    const p = clamp01((t - S.s25_frozen_reveal) / (S.s26a_filter_tense - S.s25_frozen_reveal));
    camPos = [lerp(0.10, 0.22, p), 1.48, lerp(0.86, 0.56, p)];
    camLook = [0.42, 1.46, -1.02];
    camFov = lerp(42, 37, p);
    dofFocus = 1.8;
    dofCInf = 0.0;
  } else if (t < S.s26b_ceiling_tilt) {
    // Shot #26a (ORIG #21-#22): Hero tense in front of looming green FILTER cylinder & vertical ceiling pipe!
    const p = clamp01((t - S.s26a_filter_tense) / (S.s26b_ceiling_tilt - S.s26a_filter_tense));
    camPos = [lerp(0.76, 0.86, p), 1.38, lerp(2.08, 1.90, p)];
    camLook = [1.14, 1.46, -0.55];
    camFov = 42;
    dofFocus = 2.25;
    dofCInf = 2.8;
    cards.heroTired.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      lookY: lerp(-0.15, -0.78, smoothstep(0.15, 0.85, p)),
      headTilt: lerp(0.02, -0.03, p),
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    });
  } else if (t < S.act3_end) {
    // Shot #26b (ORIG #23): Steep upward tilt to concrete ceiling beams & glowing bare hanging tungsten bulb!
    const p = clamp01((t - S.s26b_ceiling_tilt) / (S.act3_end - S.s26b_ceiling_tilt));
    camPos = [0.15, 1.62, 1.15];
    camLook = [-0.36, lerp(2.55, 2.88, p), -0.65];
    camFov = 46;
    dofFocus = 2.4;
    dofCInf = 1.6;
  } else if (t < S.s27a2_hero_up) {
    // Shot #27a: Brightened steel upward shot on green FILTER drum + vibrating ceiling pipe + fine falling dust!
    const p = clamp01((t - S.s27a_pipe_scratch) / (S.s27a2_hero_up - S.s27a_pipe_scratch));
    const vib = Math.sin(t * 54) * 0.006 * smoothstep(0.10, 0.35, p);
    camPos = [lerp(0.95, 1.12, p) + vib, lerp(1.52, 1.86, p), lerp(1.75, 1.20, p)];
    camLook = [1.30, lerp(1.98, 2.38, p), -0.78];
    camFov = 43;
    dofFocus = 2.2;
    dofCInf = 1.2;
  } else if (t < S.s27b_listen_profile) {
    // Shot #27a2: Tense Hero upward-glance reaction CU hearing scraping from overhead pipe!
    const p = clamp01((t - S.s27a2_hero_up) / (S.s27b_listen_profile - S.s27a2_hero_up));
    camPos = [lerp(-0.26, -0.18, p), 1.48, lerp(2.08, 1.88, p)];
    camLook = [0.08, 1.48, -0.26];
    camFov = 40;
    dofFocus = 2.15;
    dofCInf = 3.0;
    cards.heroTired.update({
      view: "front",
      expr: "nervous",
      armPose: "idle",
      lookY: lerp(-0.45, -0.82, p),
      headTilt: lerp(0.02, -0.05, p),
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.5,
    });
  } else if (t < S.s27c_pipe_macro) {
    // Shot #27b (ORIG #07): Tight side profile Hero listening intently beside the ventilation pipe (entire head cleanly framed!)
    const p = clamp01((t - S.s27b_listen_profile) / (S.s27c_pipe_macro - S.s27b_listen_profile));
    camPos = [lerp(0.58, 0.68, p), 1.52, lerp(1.98, 1.78, p)];
    camLook = [0.84, 1.48, -0.35];
    camFov = 42;
    dofFocus = 2.15;
    dofCInf = 2.2;
    cards.heroTired.update({
      view: "profile",
      facing: -1,
      expr: "nervous",
      armPose: "idle",
      headTilt: lerp(-0.04, -0.10, p),
      lookX: -0.35,
      lookY: -0.25,
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.4,
    });
  } else if (t < S.s28_shock_cu) {
    // Shot #27c (ORIG #08): Tighter dark steep upward macro on silver ceiling pipe flange + shaking fine dust!
    const p = clamp01((t - S.s27c_pipe_macro) / (S.s28_shock_cu - S.s27c_pipe_macro));
    const vib = Math.sin(t * 58) * 0.007;
    camPos = [1.14 + vib, lerp(1.86, 2.02, p), lerp(1.18, 0.88, p)];
    camLook = [1.30, lerp(2.36, 2.60, p), -0.78];
    camFov = 40;
    dofFocus = 1.85;
    dofCInf = 1.0;
  } else if (t < S.s29a_cctv_live) {
    // Shot #28 (ORIG #09-#10): Warm front Hero CU in bunker corner — worried -> SNAPS to wide-eyed shock on "nicht nur einer"!
    const p = clamp01((t - S.s28_shock_cu) / (S.s29a_cctv_live - S.s28_shock_cu));
    const isShock28 = t >= S.s28_shock_cu + 0.56;
    const snap = smoothstep(0.36, 0.65, p);
    camPos = [lerp(-0.26, -0.18, snap), 1.48, lerp(2.16, 1.88, snap)];
    camLook = [0.08, 1.46, -0.28];
    camFov = lerp(42, 39, snap);
    dofFocus = 2.25;
    dofCInf = 3.2;
    cards.heroTired.update({
      view: "front",
      expr: isShock28 ? "shock" : "nervous",
      armPose: "idle",
      mouthOpen: isShock28 ? 0.90 : 0.32,
      lookY: isShock28 ? 0 : -0.35,
      headTilt: isShock28 ? -0.025 : 0.015,
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    });
  } else if (t < S.s29b_huddled_pipe) {
    // Shot #29a (ORIG #11-#12): Frozen CCTV glitches -> HARD SNAP TO LIVE ● JETZT showing 4 zombies clustered around vent pipe!
    const isNowLive = t >= S.s29a_cctv_live + 0.52;
    if (!isNowLive) {
      camPos = [1.55, 3.05, 3.35];
      camLook = [-0.35, 0.58, -1.55];
      camFov = 48;
    } else {
      const pL = clamp01((t - (S.s29a_cctv_live + 0.52)) / (S.s29b_huddled_pipe - (S.s29a_cctv_live + 0.52)));
      camPos = [-1.12, lerp(2.68, 2.52, pL), lerp(3.12, 2.86, pL)];
      camLook = [-1.12, 0.72, 0.88];
      camFov = 42;
      cards.infected[0].update({ view: "front", walkPhase: 0, lookY: 0.50, lookX: 0.25, mouthOpen: 0.34, liveTime: t, liveSeed: 1.2 });
      cards.infected[1].update({ view: "front", walkPhase: 0, lookY: 0.50, lookX: -0.25, mouthOpen: 0.30, liveTime: t, liveSeed: 2.8 });
      cards.infected[2].update({ view: "profile", facing: 1, walkPhase: 0, lookY: 0.40, mouthOpen: 0.36, liveTime: t, liveSeed: 4.5 });
      cards.infected[3].update({ view: "profile", facing: -1, walkPhase: 0, lookY: 0.40, mouthOpen: 0.28, liveTime: t, liveSeed: 6.1 });
    }
    dofFocus = 3.2;
    dofCInf = 0.0;
  } else if (t < S.s29c_cross_listen) {
    // Shot #29b (ORIG #13-#15): Exterior cobalt night yard — ALL 6 zombies huddled in a tight 3D ring around mushroom pipe + glowing biohazard TV in house window!
    const p = clamp01((t - S.s29b_huddled_pipe) / (S.s29c_cross_listen - S.s29b_huddled_pipe));
    camPos = [lerp(0.38, -0.18, p), lerp(1.78, 1.94, p), lerp(4.25, 4.65, p)];
    camLook = [0.02, 1.22, -0.05];
    camFov = 48;
    dofFocus = 4.3;
    dofCInf = 1.2;
    cards.infected[0].update({ view: "front", walkPhase: 0, lookX: 0.38, lookY: 0.48, mouthOpen: 0.36, liveTime: t, liveSeed: 1.1 });
    cards.infected[1].update({ view: "front", walkPhase: 0, lookX: 0.0, lookY: 0.58, mouthOpen: 0.32, liveTime: t, liveSeed: 2.7 });
    cards.infected[2].update({ view: "front", walkPhase: 0, lookX: -0.38, lookY: 0.48, mouthOpen: 0.38, liveTime: t, liveSeed: 4.3 });
    cards.infected[3].update({ view: "profile", facing: 1, walkPhase: 0, lookY: 0.42, mouthOpen: 0.30, liveTime: t, liveSeed: 5.9 });
    cards.infected[4].update({ view: "back", walkPhase: 0, headTilt: 0.08, liveTime: t, liveSeed: 7.4 });
    cards.infected[5].update({ view: "back", walkPhase: 0, headTilt: -0.09, liveTime: t, liveSeed: 8.8 });
  } else if (t < S.s30_zombie_ear_cu) {
    // Shot #29c (ORIG #16-#17): Subterranean 3D cross-section — wide frame showing house + 3 huddled zombies above + horizontal pipe + full stocked bunker below!
    const p = clamp01((t - S.s29c_cross_listen) / (S.s30_zombie_ear_cu - S.s29c_cross_listen));
    camPos = [lerp(0.08, -0.08, p), 0.42, lerp(6.05, 5.75, p)];
    camLook = [-0.08, 0.25, 0.0];
    camFov = 48;
    dofFocus = 5.9;
    dofCInf = 0.0;
    cards.hero.update({
      view: "front",
      expr: "nervous",
      armPose: "hips",
      headTilt: -0.03,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    });
    cards.infected[0].update({ view: "front", walkPhase: 0, lookY: 0.55, mouthOpen: 0.34, liveTime: t, liveSeed: 1.4 });
    cards.infected[1].update({ view: "profile", facing: -1, walkPhase: 0, lookY: 0.45, mouthOpen: 0.30, liveTime: t, liveSeed: 3.6 });
    cards.infected[2].update({ view: "profile", facing: 1, walkPhase: 0, lookY: 0.45, mouthOpen: 0.32, liveTime: t, liveSeed: 5.2 });
  } else if (t < S.s31a_freeze_cu) {
    // Shot #30 (ORIG #18): Chilling tight close-up of 2 pale zombies leaning directly over the cobalt mushroom vent cap (entire head + cap framed cleanly!)
    const p = clamp01((t - S.s30_zombie_ear_cu) / (S.s31a_freeze_cu - S.s30_zombie_ear_cu));
    camPos = [lerp(-0.14, -0.08, p), 1.98, lerp(2.24, 1.98, p)];
    camLook = [-0.08, 1.66, -0.05];
    camFov = 42;
    dofFocus = 2.25;
    dofCInf = 1.8;
    cards.infected[0].update({
      view: "front",
      walkPhase: 0,
      headTilt: lerp(0.10, 0.16, p),
      lookX: -0.25,
      lookY: 0.48,
      mouthOpen: 0.38,
      liveTime: t,
      liveSeed: 2.1,
    });
    cards.infected[1].update({
      view: "front",
      walkPhase: 0,
      headTilt: -0.12,
      lookX: 0.45,
      lookY: 0.40,
      mouthOpen: 0.30,
      liveTime: t,
      liveSeed: 4.9,
    });
  } else if (t < S.s31b_dead_silence) {
    // Shot #31a: Hero uneasy -> SNAPS INTO RIGID STATUE FREEZE into the 1.02s pure digital silence drop!
    const freezeAt = B3.silence_drop_start - 0.12;
    const isFrozen = t >= freezeAt;
    const snap = smoothstep(freezeAt - 0.08, freezeAt + 0.25, t);
    camPos = [lerp(-0.28, -0.20, snap), 1.48, lerp(2.14, 1.94, snap)];
    camLook = [0.08, 1.46, -0.28];
    camFov = lerp(42, 40, snap);
    dofFocus = 2.2;
    dofCInf = 3.2;
    cards.heroTired.update({
      view: "front",
      expr: isFrozen ? "shock" : "nervous",
      armPose: "idle",
      mouthOpen: isFrozen ? 0.82 : 0.30,
      headTilt: isFrozen ? 0 : 0.02,
      sweat: true,
      walkPhase: 0,
      ...(isFrozen ? {} : { liveTime: t, liveSeed: 2.3 }),
    });
  } else if (t < S.act4_end) {
    // Shot #31b (ORIG #21-#23): Slow dramatic pullback wide bunker shot — Hero 100% rigidly frozen in dead silence!
    const p = clamp01((t - S.s31b_dead_silence) / (S.act4_end - S.s31b_dead_silence));
    camPos = [lerp(-0.22, -0.34, p), lerp(1.50, 1.62, p), lerp(2.26, 3.16, p)];
    camLook = [0.04, lerp(1.44, 1.48, p), -0.35];
    camFov = lerp(42, 48, p);
    dofFocus = 2.8;
    dofCInf = 1.8;
    cards.heroTired.update({
      view: "front",
      expr: p > 0.56 ? "deadpan" : "nervous",
      armPose: "idle",
      headTilt: 0,
      sweat: p < 0.7,
      walkPhase: 0,
      // STRICT AGENTS.md RULE: Omit liveTime so Hero remains 100% statue-still during dead silence!
    });
  } else if (t < S.s33a_crank_dilemma) {
    // Shot #32 (ORIG #01-#04): Tight macro on steel exhaust nozzle — red cloth ribbon hangs DEAD LIMP straight down!
    const p = clamp01((t - S.s32_ribbon_limp) / (S.s33a_crank_dilemma - S.s32_ribbon_limp));
    camPos = [lerp(2.28, 2.20, p), lerp(1.16, 1.12, p), lerp(0.56, 0.24, p)];
    camLook = [2.14, lerp(1.06, 1.00, p), -0.76];
    camFov = 38;
    dofFocus = 1.15;
    dofCInf = 2.6;
  } else if (t < S.s33b_zombies_snap) {
    // Shot #33a (ORIG #05-#06): Hero peeking 3/4 from left edge hesitating beside the green hand-crank blower drum!
    const p = clamp01((t - S.s33a_crank_dilemma) / (S.s33b_zombies_snap - S.s33a_crank_dilemma));
    camPos = [lerp(0.84, 0.92, p), 1.42, lerp(1.42, 1.24, p)];
    camLook = [1.14, 1.32, -0.62];
    camFov = 42;
    dofFocus = 1.8;
    dofCInf = 2.2;
    cards.heroTired.update({
      view: "three_quarter",
      facing: 1,
      expr: "nervous",
      armPose: "idle",
      lookX: 0.55,
      lookY: 0.22,
      headTilt: lerp(0.02, 0.06, p),
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 3.1,
    });
  } else if (t < S.s34_hatch_echo) {
    // Shot #33b (ORIG #07-#08): Exterior night yard — 6 huddled zombies snap heads alert toward the pipe & house!
    const p = clamp01((t - S.s33b_zombies_snap) / (S.s34_hatch_echo - S.s33b_zombies_snap));
    const snapA = smoothstep(0.15, 0.55, p);
    camPos = [lerp(-0.14, 0.08, p), lerp(1.86, 1.76, p), lerp(4.45, 3.92, p)];
    camLook = [0.02, 1.22, -0.05];
    camFov = 47;
    dofFocus = 4.0;
    dofCInf = 1.2;
    cards.infected[0].update({ view: "front", walkPhase: 0, headTilt: lerp(0.14, -0.06, snapA), lookX: 0.25, lookY: lerp(0.45, -0.15, snapA), mouthOpen: 0.45, liveTime: t, liveSeed: 1.1 });
    cards.infected[1].update({ view: "front", walkPhase: 0, headTilt: lerp(-0.15, 0.04, snapA), lookX: 0.0, lookY: lerp(0.55, -0.25, snapA), mouthOpen: 0.48, liveTime: t, liveSeed: 2.7 });
    cards.infected[2].update({ view: "front", walkPhase: 0, headTilt: lerp(0.10, -0.08, snapA), lookX: -0.25, lookY: lerp(0.45, -0.15, snapA), mouthOpen: 0.44, liveTime: t, liveSeed: 4.3 });
    cards.infected[3].update({ view: "profile", facing: 1, walkPhase: 0, lookY: lerp(0.40, -0.20, snapA), mouthOpen: 0.40, liveTime: t, liveSeed: 5.9 });
    cards.infected[4].update({ view: "back", walkPhase: 0, headTilt: lerp(0.08, -0.05, snapA), liveTime: t, liveSeed: 7.4 });
    cards.infected[5].update({ view: "back", walkPhase: 0, headTilt: lerp(-0.09, 0.06, snapA), liveTime: t, liveSeed: 8.8 });
  } else if (t < S.s35_suffocate_cu) {
    // Shot #34 (ORIG #09-#10): Steep low-angle echo showing ENTIRE locked yellow/black hazard ceiling hatch + 3 deadbolts + bare bulb!
    const p = clamp01((t - S.s34_hatch_echo) / (S.s35_suffocate_cu - S.s34_hatch_echo));
    const thud = Math.sin(t * 42) * 0.008 * smoothstep(0.35, 0.55, p) * (1 - smoothstep(0.65, 0.92, p));
    camPos = [lerp(0.36, 0.22, p) + thud, lerp(0.86, 1.12, p), lerp(1.72, 1.32, p)];
    camLook = [-0.04, 2.94, -0.35];
    camFov = 50;
    dofFocus = 2.4;
    dofCInf = 1.2;
  } else if (t < S.s36_cctv_stare_up) {
    // Shot #35 (ORIG #11-#14): Tight front Hero CU gritting teeth & squeezing eyes shut in suffocating strain!
    const p = clamp01((t - S.s35_suffocate_cu) / (S.s36_cctv_stare_up - S.s35_suffocate_cu));
    camPos = [lerp(-0.26, -0.16, p), 1.48, lerp(2.14, 1.82, p)];
    camLook = [0.08, 1.46, -0.28];
    camFov = lerp(42, 38, p);
    dofFocus = 2.15;
    dofCInf = 3.6;
    cards.heroTired.update({
      view: "front",
      expr: "relieved_squeeze",
      armPose: "idle",
      breath: Math.sin(t * 7.5) * 0.55,
      headTilt: Math.sin(t * 14) * 0.012,
      sweat: true,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 4.1,
    });
  } else if (t < S.s37_final_pullback) {
    // Shot #36 (ORIG #15-#19): LIVE CCTV ● JETZT — BOTH central pale zombies cleanly framed lifting heads to STARE DEAD STRAIGHT UP INTO THE CAMERA LENS!
    const p = clamp01((t - S.s36_cctv_stare_up) / (S.s37_final_pullback - S.s36_cctv_stare_up));
    const stareU = smoothstep(0.26, 0.68, p);
    camPos = [-1.12, lerp(2.64, 2.42, stareU), lerp(3.08, 2.74, stareU)];
    camLook = [-1.12, lerp(0.76, 0.92, stareU), lerp(0.84, 0.68, stareU)];
    camFov = lerp(43, 41, stareU);
    dofFocus = 2.6;
    dofCInf = 0.0;
    cards.infected[0].update({
      view: "front",
      walkPhase: 0,
      headTilt: lerp(0.14, -0.04, stareU),
      lookX: lerp(0.22, 0.0, stareU),
      lookY: lerp(0.45, -0.82, stareU),
      mouthOpen: lerp(0.32, 0.54, stareU),
      liveTime: t,
      liveSeed: 1.2,
    });
    cards.infected[1].update({
      view: "front",
      walkPhase: 0,
      headTilt: lerp(-0.16, 0.03, stareU),
      lookX: lerp(-0.22, 0.0, stareU),
      lookY: lerp(0.45, -0.82, stareU),
      mouthOpen: lerp(0.30, 0.52, stareU),
      liveTime: t,
      liveSeed: 2.8,
    });
    cards.infected[2].update({ view: "profile", facing: 1, walkPhase: 0, lookY: lerp(0.38, -0.55, stareU), mouthOpen: 0.36, liveTime: t, liveSeed: 4.5 });
    cards.infected[3].update({ view: "profile", facing: -1, walkPhase: 0, lookY: lerp(0.38, -0.55, stareU), mouthOpen: 0.34, liveTime: t, liveSeed: 6.1 });
  } else {
    // Shot #37: Grand final subterranean cross-section pullback + 2.41s visual tail hold (zombies & bunker cleanly below Dilemma Card!)
    const p = clamp01((t - S.s37_final_pullback) / (B3.total_dur - S.s37_final_pullback));
    const pull = smoothstep(0.0, 0.72, p);
    camPos = [lerp(0.32, -0.06, pull), lerp(-0.32, 0.92, pull), lerp(2.85, 6.85, pull)];
    camLook = [lerp(0.22, -0.06, pull), lerp(-0.32, 0.88, pull), 0.0];
    camFov = lerp(44, 50, pull);
    dofFocus = lerp(2.8, 6.8, pull);
    dofCInf = 0.0;
    cards.heroTired.update({
      view: "front",
      expr: "deadpan",
      armPose: "idle",
      walkPhase: 0,
    });
    cards.infected[0].update({ view: "front", walkPhase: 0, lookY: 0.55, mouthOpen: 0.36, liveTime: t, liveSeed: 1.4 });
    cards.infected[1].update({ view: "front", walkPhase: 0, lookY: 0.50, mouthOpen: 0.32, liveTime: t, liveSeed: 3.6 });
    cards.infected[2].update({ view: "profile", facing: 1, walkPhase: 0, lookY: 0.48, mouthOpen: 0.34, liveTime: t, liveSeed: 5.2 });
  }

  // Deterministic camera update (including physical impact roll during opening hatch slam!)
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  if ((camera as THREE.PerspectiveCamera).fov !== camFov) {
    (camera as THREE.PerspectiveCamera).fov = camFov;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  if (camRoll !== 0) {
    camera.rotateZ(camRoll);
  }

  const canRows = [2.26, 1.72];
  const canCols = [-1.45, -1.16, -0.87, -0.58, -0.29, 0.0, 0.29, 0.58, 0.87, 1.16, 1.45];
  const jugCols = [-1.22, -0.73, -0.24, 0.25, 0.74, 1.23];

  const isDayYard = world === "yard_day";
  const isNightYard = world === "yard_night";
  const isHookCutaway = false;
  const showHeroInBunker =
    world === "bunker_interior" &&
    (t < S.s02_neighbor || (t >= S.s02b_hero_resolve && t < S.s03a_tv_ots));

  const isCctvYesterday = t >= S.s21b_yesterday && t < S.s21c_hero_squint;
  const isCctvTwoDays = t >= S.s21b_two_days && t < S.s21b_seven_days;
  const isCctvSevenDays = t >= S.s21b_seven_days && t < S.s22_archive_ots;
  const isCctvMorning =
    (t >= S.s18_cctv_empty && t < S.s19_desk_empty) ||
    (t >= S.s21b_crow_zoom && t < S.s21b_yesterday);
  const isCctvLive29a = t >= S.s29a_cctv_live && t < S.s29b_huddled_pipe;
  const isCctvStare36 = t >= S.s36_cctv_stare_up && t < S.s37_final_pullback;
  const isCctvLiveNow = (t >= S.s29a_cctv_live + 0.52 && t < S.s29b_huddled_pipe) || isCctvStare36;
  const isHuddledPipe29b =
    (t >= S.s29b_huddled_pipe && t < S.s29c_cross_listen) ||
    (t >= S.s33b_zombies_snap && t < S.s34_hatch_echo);
  const isCrossListen29c =
    (t >= S.s29c_cross_listen && t < S.s30_zombie_ear_cu) ||
    t >= S.s37_final_pullback;
  const isZombieEarCu30 = t >= S.s30_zombie_ear_cu && t < S.s31a_freeze_cu;

  const isHeroSquint21c = t >= S.s21c_hero_squint && t < S.s21b_two_days;
  const isColdShock = t >= S.s24_blood_shock && t < S.s25_frozen_reveal;
  const isFilterTension = t >= S.s26a_filter_tense && t < S.s26b_ceiling_tilt;
  const isPipeScratch27a = t >= S.s27a_pipe_scratch && t < S.s27a2_hero_up;
  const isHeroUp27a2 = t >= S.s27a2_hero_up && t < S.s27b_listen_profile;
  const isListenProfile27b = t >= S.s27b_listen_profile && t < S.s27c_pipe_macro;
  const isPipeMacro27c = t >= S.s27c_pipe_macro && t < S.s28_shock_cu;
  const isPipeDarkMood = isFilterTension || isPipeScratch27a || isListenProfile27b || isPipeMacro27c;
  const isShockCu28 = t >= S.s28_shock_cu && t < S.s29a_cctv_live;
  const isFreezeCu31a = t >= S.s31a_freeze_cu && t < S.s31b_dead_silence;
  const isDeadSilence31b = t >= S.s31b_dead_silence && t < S.act4_end;
  const isRibbonMacro32 = t >= S.s32_ribbon_limp && t < S.s33a_crank_dilemma;
  const isCrankDilemma33a = t >= S.s33a_crank_dilemma && t < S.s33b_zombies_snap;
  const isSuffocate35 = t >= S.s35_suffocate_cu && t < S.s36_cctv_stare_up;

  const isBunkerFrontHero =
    (t >= S.s16c_vigil_cu && t < S.s17_cctv_ff) ||
    (t >= S.s20_relief && t < S.s21a_notice_push) ||
    isHeroSquint21c ||
    isColdShock ||
    isHeroUp27a2 ||
    isShockCu28 ||
    isFreezeCu31a ||
    isDeadSilence31b ||
    isSuffocate35;
  const isBunkerDeskOts =
    (t >= S.s14_desk_ots && t < S.s15_cctv_day03) ||
    (t >= S.s19_desk_empty && t < S.s20_relief) ||
    (t >= S.s21a_notice_push && t < S.s21b_crow_zoom) ||
    (t >= S.s22_archive_ots && t < S.s23_archive_cu);
  // Ribbon loses airflow & droops limp right as Hero freezes into the 1.02s silence drop!
  const freezeTrigger = B3.silence_drop_start - 0.12;
  const ribbonDroop = t >= freezeTrigger ? smoothstep(freezeTrigger, freezeTrigger + 0.65, t) : 0;
  const camLedBlink = Math.floor(t * 2.8) % 2 === 0;

  // Synchronize Klaus / HD-2D painterly shader uniforms for the active scene mood!
  setKlausMood(
    isDayYard
      ? "day_yard"
      : world === "cctv_yard"
      ? "cctv_yard"
      : world === "living_room_tv"
      ? "living_room"
      : world === "yard_roam" || isNightYard || world === "cross_section"
      ? "night_yard"
      : isColdShock
      ? "cold_shock"
      : isPipeDarkMood
      ? "pipe_dark"
      : "warm_bunker"
  );

  return (
    <>
      <color
        attach="background"
        args={[
          isDayYard
            ? "#9ac5e8"
            : world === "camera_eaves"
            ? "#8c9dae"
            : world === "cctv_yard"
            ? isCctvLiveNow
              ? "#465448"
              : isCctvYesterday
              ? "#8ea4bf"
              : isCctvTwoDays
              ? "#d8c49e"
              : isCctvSevenDays
              ? "#a4bcc2"
              : isCctvMorning
              ? "#c7d1ba"
              : "#b4bfa8"
            : world === "yard_roam"
            ? "#173870"
            : isHookCutaway
            ? "#34598c"
            : isNightYard || world === "cross_section"
            ? "#16305e"
            : world === "living_room_tv"
            ? t >= S.s03b_tv_alarm
              ? "#1c0e1c"
              : "#0f1c36"
            : isColdShock
            ? "#0b1a36"
            : isPipeDarkMood
            ? "#142236"
            : "#1c1e26",
        ]}
      />

      {/* ===================================================================== */}
      {/* WORLD 1: BUNKER INTERIOR (0.00-3.15s Single-Take Hook + #02b, #07-#10) */}
      {/* ===================================================================== */}
      {world === "bunker_interior" && (
        <>
          <hemisphereLight
            args={[
              isOpeningTake && t < openSlamT ? "#b8dcff" : "#d8ba92",
              "#402d1d",
              isOpeningTake && t < openSlamT ? 0.96 : t >= S.s09_generator ? 0.56 : 0.78,
            ]}
          />
          <directionalLight
            position={[2.2, 4.4, 3.0]}
            intensity={t >= S.s09_generator ? 1.15 : isOpeningTake ? 1.25 : 1.72}
            color={isOpeningTake && t < openSlamT ? "#d6ecff" : "#ffd796"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <pointLight
            position={[0.65 + openBulbSwing * 0.45, 3.05, 0.45]}
            intensity={t >= S.s09_generator ? 2.4 : isOpeningTake ? 3.2 : 4.8}
            distance={10.5}
            color="#ffc25c"
          />
          {showHeroInBunker && (
            <pointLight
              position={[openHeroX + 0.25, openHeroY + 1.35, 1.95]}
              intensity={isOpeningTake ? (t < openSlamT ? 1.05 : 0.72) : 2.1}
              distance={6.0}
              decay={2}
              color={isOpeningTake && t < openSlamT ? "#b8deff" : "#ffdfa8"}
            />
          )}
          {t >= S.s09_generator && (
            <pointLight position={[4.1, 1.85, 1.15]} intensity={2.9} distance={6.0} color="#ffc266" />
          )}

          <mesh position={[1.6, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.bunkerFloor} receiveShadow>
            <planeGeometry args={[12, 10]} />
          </mesh>
          <mesh position={[1.6, 1.9, -2.05]} material={mats.bunkerWall} receiveShadow>
            <boxGeometry args={[12, 4.2, 0.24]} />
          </mesh>
          <mesh position={[-2.6, 1.9, 0.5]} rotation={[0, Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow>
            <boxGeometry args={[6.5, 4.2, 0.24]} />
          </mesh>
          <mesh position={[6.1, 1.9, 0.5]} rotation={[0, -Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow>
            <boxGeometry args={[6.5, 4.2, 0.24]} />
          </mesh>
          <mesh position={[1.6, 3.65, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.bunkerCeiling}>
            <planeGeometry args={[12, 8]} />
          </mesh>

          {/* Overhead Tungsten Pendant Lamp (swings physically on 0.40s hatch-slam shockwave!) */}
          <group position={isOpeningTake ? [-1.72, 3.64, 0.65] : [0, 3.64, 0.35]} rotation={[0, 0, openBulbSwing]}>
            <mesh position={[0, -0.24, 0]} material={mats.steelDark}>
              <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
            </mesh>
            <mesh position={[0, -0.46, 0]} material={mats.steelDark}>
              <coneGeometry args={[0.24, 0.14, 16]} />
            </mesh>
            <mesh position={[0, -0.54, 0]} material={mats.bulbGlow} onUpdate={(m) => m.layers.set(NOINK)}>
              <sphereGeometry args={[0.075, 16, 16]} />
            </mesh>
            <sprite position={[0, -0.54, 0]} scale={[1.18, 1.18, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
              <spriteMaterial map={pbr.glowWarm} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.62} />
            </sprite>
          </group>

          {/* Second warm ceiling lamp on right side of bunker so wide pullback looks lush & fully lit! */}
          {isOpeningTake && (
            <group position={[1.25, 3.64, -0.15]} rotation={[0, 0, openBulbSwing * 0.65]}>
              <mesh position={[0, -0.24, 0]} material={mats.steelDark}><cylinderGeometry args={[0.016, 0.016, 0.48, 8]} /></mesh>
              <mesh position={[0, -0.46, 0]} material={mats.steelDark}><coneGeometry args={[0.22, 0.12, 16]} /></mesh>
              <mesh position={[0, -0.54, 0]} material={mats.bulbGlow} onUpdate={(m) => m.layers.set(NOINK)}><sphereGeometry args={[0.07, 14, 14]} /></mesh>
              <sprite position={[0, -0.54, 0]} scale={[1.05, 1.05, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
                <spriteMaterial map={pbr.glowWarm} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.55} />
              </sprite>
            </group>
          )}

          {/* SINGLE-TAKE OPENING: 3D Hazard-Striped Ceiling Hatch + Vertical Steel Bunker Ladder + Filter Drum (left-framed at x=-0.92 so shelves stay 100% unobstructed!) */}
          {isOpeningTake && (
            <>
              {/* Ceiling Hatch Assembly directly above ladder at [hatchX, 3.55, 0.35] */}
              <group position={[hatchX, 3.55, 0.35]}>
                <mesh position={[0, 0, 0.62]} material={mats.hazardStripe} castShadow><boxGeometry args={[1.54, 0.20, 0.20]} /></mesh>
                <mesh position={[0, 0, -0.62]} material={mats.hazardStripe} castShadow><boxGeometry args={[1.54, 0.20, 0.20]} /></mesh>
                <mesh position={[-0.67, 0, 0]} material={mats.hazardStripe} castShadow><boxGeometry args={[0.20, 0.20, 1.08]} /></mesh>
                <mesh position={[0.67, 0, 0]} material={mats.hazardStripe} castShadow><boxGeometry args={[0.20, 0.20, 1.08]} /></mesh>
                {/* Bright blue daylight sky visible through the open ceiling hatch! */}
                <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.22, 1.12]} />
                  <meshBasicMaterial color="#a6dcff" />
                </mesh>

                {/* Hinged heavy steel hatch lid with extended 2-hand pull handle bar that physically meets Hero's hands! */}
                <group position={[0, -0.03, -0.52]} rotation={[openHatchAngle, 0, 0]}>
                  <group position={[0, 0, 0.52]}>
                    <mesh material={mats.steelDark} castShadow receiveShadow><boxGeometry args={[1.18, 0.11, 1.08]} /></mesh>
                    <mesh position={[0, -0.07, 0]} material={mats.steelMid} castShadow><boxGeometry args={[0.86, 0.045, 0.78]} /></mesh>
                    {/* Extended steel pull-handle bar cleanly gripped by Hero's two hands from open -> closed! */}
                    <mesh position={[0, -0.22, 0.22]} material={mats.steelBolt} castShadow><boxGeometry args={[0.56, 0.052, 0.052]} /></mesh>
                    <mesh position={[-0.24, -0.13, 0.22]} material={mats.steelDark}><boxGeometry args={[0.048, 0.16, 0.048]} /></mesh>
                    <mesh position={[0.24, -0.13, 0.22]} material={mats.steelDark}><boxGeometry args={[0.048, 0.16, 0.048]} /></mesh>
                    {/* 3 red bolt latches */}
                    <mesh position={[-0.38, -0.09, 0.0]} material={mats.boltLatchRed}><boxGeometry args={[0.20, 0.07, 0.16]} /></mesh>
                    <mesh position={[0.38, -0.09, 0.0]} material={mats.boltLatchRed}><boxGeometry args={[0.20, 0.07, 0.16]} /></mesh>
                    <mesh position={[0, -0.09, 0.36]} material={mats.boltLatchRed}><boxGeometry args={[0.16, 0.07, 0.20]} /></mesh>
                  </group>
                </group>

                {/* Explosive 16-puff backlit dust burst erupting on 0.40s hatch slam! */}
                {t >= openSlamT && t < openSlamT + 0.95 &&
                  DUST_MOTES.slice(0, 16).map((_, i) => {
                    const age = clamp01((t - openSlamT) / 0.92);
                    const ang = (i / 16) * Math.PI * 2 + 0.3;
                    const rad = 0.52 + age * (0.76 + (i % 3) * 0.18);
                    const sz = 0.32 + age * 0.48;
                    return (
                      <sprite
                        key={i}
                        position={[Math.cos(ang) * rad, -0.14 - age * 0.65, Math.sin(ang) * rad * 0.55]}
                        scale={[sz, sz, 1]}
                        onUpdate={(m) => m.layers.set(NOINK)}
                      >
                        <spriteMaterial map={pbr.glowWarm} transparent opacity={(1 - age) * 0.54} depthWrite={false} />
                      </sprite>
                    );
                  })}
              </group>

              {/* Vertical Steel Bunker Ladder (wider rail spacing ±0.29 matching Hero's climbing hand grip!) */}
              <group position={[hatchX, 0, 0.24]}>
                <mesh position={[-0.29, 1.79, 0]} material={mats.steelDark} castShadow>
                  <cylinderGeometry args={[0.030, 0.030, 3.58, 10]} />
                </mesh>
                <mesh position={[0.29, 1.79, 0]} material={mats.steelDark} castShadow>
                  <cylinderGeometry args={[0.030, 0.030, 3.58, 10]} />
                </mesh>
                {Array.from({ length: 10 }, (_, i) => (
                  <mesh key={i} position={[0, 0.30 + i * 0.34, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steelMid} castShadow>
                    <cylinderGeometry args={[0.020, 0.020, 0.58, 8]} />
                  </mesh>
                ))}
              </group>

              {/* Green Air-Filter Blower & Vertical Vent Pipe on far left wall */}
              <group position={[-2.12, 0, -0.85]} rotation={[0, 0.35, 0]}>
                <mesh position={[0, 2.35, 0]} material={mats.steelMid} castShadow><cylinderGeometry args={[0.16, 0.16, 2.6, 16]} /></mesh>
                <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.filterGreen} castShadow><cylinderGeometry args={[0.42, 0.42, 0.34, 22]} /></mesh>
                <mesh position={[0, 0.45, 0]} material={mats.filterGreen} castShadow><boxGeometry args={[0.34, 0.85, 0.30]} /></mesh>
              </group>
            </>
          )}

          {/* Storage Rack Assembly (beveled diorama shelves, signs & molded 20L water jugs!) */}
          <group position={[0, 0, -1.55]}>
            {[-1.72, -0.58, 0.58, 1.72].map((x, idx) => (
              <mesh key={idx} position={[x, 1.5, 0]} material={mats.shelfMetal} castShadow receiveShadow>
                <BeveledBox args={[0.075, 3.0, 0.58]} radius={0.014} />
              </mesh>
            ))}
            {[0.42, 1.02, 1.56, 2.1, 2.64].map((y, idx) => (
              <mesh key={idx} position={[0, y, 0]} material={mats.shelfMetal} castShadow receiveShadow>
                <BeveledBox args={[3.56, 0.06, 0.62]} radius={0.014} />
              </mesh>
            ))}

            {canRows.map((ry, rIdx) =>
              canCols.map((cx, cIdx) => (
                <group key={`${rIdx}-${cIdx}`} position={[cx, ry, 0.06]}>
                  <mesh material={mats.canRed} castShadow receiveShadow>
                    <cylinderGeometry args={[0.105, 0.105, 0.25, 16]} />
                  </mesh>
                  <mesh position={[0, 0.128, 0]} material={mats.canLid}>
                    <cylinderGeometry args={[0.108, 0.108, 0.016, 16]} />
                  </mesh>
                </group>
              ))
            )}

            <mesh position={[0, 2.02, 0.34]} material={mats.foodSign} castShadow>
              <BeveledBox args={[1.32, 0.30, 0.04]} radius={0.01} />
            </mesh>

            {[0.72, 1.28].map((wy, rIdx) =>
              jugCols.map((jx, cIdx) => (
                <group key={`w-${rIdx}-${cIdx}`} position={[jx, wy, 0.04]}>
                  <mesh material={mats.waterBlue} castShadow receiveShadow>
                    <BeveledBox args={[0.36, 0.44, 0.34]} radius={0.055} />
                  </mesh>
                  <mesh position={[0.09, 0.25, 0.05]} material={mats.waterCap}>
                    <cylinderGeometry args={[0.045, 0.045, 0.06, 12]} />
                  </mesh>
                  <mesh position={[-0.07, 0.24, 0]} material={mats.waterBlue}>
                    <BeveledBox args={[0.14, 0.05, 0.09]} radius={0.014} />
                  </mesh>
                </group>
              ))
            )}

            <mesh position={[0, 1.54, 0.34]} material={mats.waterSign} castShadow>
              <BeveledBox args={[1.28, 0.29, 0.04]} radius={0.01} />
            </mesh>
          </group>

          {showHeroInBunker && (
            <group position={[openHeroX, openHeroY, openHeroZ]}>
              {/* Floor contact shadow appears cleanly as Hero lands at bottom of ladder! */}
              {openHeroY < 0.25 && (
                <mesh position={[0, 0.015 - openHeroY, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.05, 0.5]} />
                </mesh>
              )}
              <mesh position={[0, 0.88, 0]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.06, 1.76]} />
              </mesh>
            </group>
          )}

          {/* Dormant Yellow Diesel Generator (beveled industrial casings catch warm rim light!) */}
          <group position={[4.55, 0, -0.38]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.95, 1.45]} />
            </mesh>
            <mesh position={[0, 0.09, 0]} material={mats.genDark} castShadow receiveShadow>
              <BeveledBox args={[1.38, 0.18, 0.88]} radius={0.03} />
            </mesh>
            <mesh position={[0, 0.68, 0]} material={mats.genYellow} castShadow receiveShadow>
              <BeveledBox args={[1.22, 1.02, 0.78]} radius={0.045} />
            </mesh>
            <mesh position={[-0.78, 0.44, 0.02]} material={mats.genYellow} castShadow receiveShadow>
              <BeveledBox args={[0.38, 0.54, 0.68]} radius={0.035} />
            </mesh>
            <mesh position={[0.04, 1.32, -0.02]} material={mats.genRedTank} castShadow receiveShadow>
              <BeveledBox args={[0.96, 0.28, 0.56]} radius={0.05} />
            </mesh>
            <mesh position={[0, 0.96, 0.40]} rotation={[Math.PI / 2, 0, 0]} material={mats.genDark}>
              <cylinderGeometry args={[0.145, 0.145, 0.05, 20]} />
            </mesh>
            <mesh position={[0, 0.55, 0.405]} material={mats.genWarning} castShadow>
              <BeveledBox args={[0.64, 0.48, 0.025]} radius={0.008} />
            </mesh>
          </group>
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 2 & 4: SUBURBAN GARDEN YARD & FENCE (Shot #02 Day / #04 Night)  */}
      {/* ===================================================================== */}
      {(isDayYard || isNightYard) && (
        <>
          <hemisphereLight
            args={[
              isDayYard ? "#7fb4ff" : "#7cb0f2",
              isDayYard ? "#d9a968" : "#262856",
              isDayYard ? 0.88 : 1.18,
            ]}
          />
          <directionalLight
            position={isDayYard ? [3.5, 5.5, 4.2] : [-2.8, 5.2, 3.2]}
            intensity={isDayYard ? 2.15 : 2.55}
            color={isDayYard ? "#ffdfb0" : "#a8d0ff"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-5.5}
            shadow-camera-right={5.5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          {!isDayYard && (
            <pointLight position={[0.0, 2.3, 1.4]} intensity={2.4} distance={8.0} decay={2} color="#78b4ff" />
          )}
          {isDayYard ? (
            <fogExp2 attach="fog" args={["#a6ccf0", 0.014]} />
          ) : (
            <fogExp2 attach="fog" args={["#1f3a6e", 0.026]} />
          )}

          <mesh position={[0, 0, -1]} rotation={[-Math.PI / 2, 0, 0]} material={isDayYard ? mats.grassDay : mats.grassNight} receiveShadow>
            <planeGeometry args={[16, 14]} />
          </mesh>

          <group position={[0.22, 0, -2.65]}>
            <mesh position={[0, 1.75, 0]} material={isDayYard ? mats.woodSidingDay : mats.woodSidingNight} castShadow receiveShadow>
              <boxGeometry args={[7.2, 3.5, 1.2]} />
            </mesh>
            <mesh position={[0, 3.62, 0.45]} rotation={[0.22, 0, 0]} material={mats.steelDark} castShadow>
              <boxGeometry args={[7.8, 0.24, 1.85]} />
            </mesh>
            <mesh position={[0, 3.45, 0.72]} material={isDayYard ? mats.waterCap : mats.steelMid}>
              <boxGeometry args={[7.6, 0.1, 0.14]} />
            </mesh>
            <mesh position={[-1.08, 2.05, 0.62]} material={mats.windowDark}>
              <boxGeometry args={[0.92, 0.96, 0.06]} />
            </mesh>
            <mesh position={[0.72, 1.48, 0.62]} material={mats.windowDark}>
              <boxGeometry args={[0.82, 1.88, 0.06]} />
            </mesh>
          </group>

          <group position={[0, 0, 0.22]}>
            <mesh position={[0, 0.34, -0.05]} material={isDayYard ? mats.fenceDay : mats.fenceNight} castShadow>
              <BeveledBox args={[6.4, 0.08, 0.05]} radius={0.012} />
            </mesh>
            <mesh position={[0, 0.84, -0.05]} material={isDayYard ? mats.fenceDay : mats.fenceNight} castShadow>
              <BeveledBox args={[6.4, 0.08, 0.05]} radius={0.012} />
            </mesh>
            {Array.from({ length: 23 }, (_, i) => (
              <mesh
                key={i}
                position={[-2.42 + i * 0.22, 0.56, 0.0]}
                material={isDayYard ? mats.fenceDay : mats.fenceNight}
                castShadow
                receiveShadow
              >
                <BeveledBox args={[0.155, 1.12, 0.045]} radius={0.012} />
              </mesh>
            ))}
          </group>

          {isDayYard && (
            <group position={[0.04, 0.22, -0.58]}>
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.1, 0.5]} />
              </mesh>
              <mesh position={[0, 1.06, 0]} material={cards.neighbor.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.28, 2.14]} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 3: DARK BLUE LIVING ROOM TV OUTBREAK (Shot #03)                 */}
      {/* ===================================================================== */}
      {world === "living_room_tv" && (
        <>
          <hemisphereLight args={["#4a7bc4", "#0e1526", 0.48]} />
          <directionalLight
            position={[-1.5, 3.2, 2.5]}
            intensity={0.95}
            color="#6ca2f0"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0003}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
          />
          <pointLight position={[0.35, 1.62, -0.78]} intensity={t >= S.s03b_tv_alarm ? 5.6 : 4.2} distance={6.8} color={t >= S.s03b_tv_alarm ? "#ff9848" : "#68b4ff"} />

          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.roomWallNight} receiveShadow>
            <planeGeometry args={[10, 10]} />
          </mesh>
          <mesh position={[0, 2.0, -1.72]} material={mats.roomWallNight} receiveShadow>
            <boxGeometry args={[8.5, 4.4, 0.25]} />
          </mesh>
          {[-1.8, -0.9, 0, 0.9, 1.8].map((x, i) => (
            <mesh key={i} position={[x, 2.0, -1.58]} material={mats.steelDark}>
              <boxGeometry args={[0.03, 4.2, 0.03]} />
            </mesh>
          ))}

          <group position={[0.36, 1.68, -1.52]}>
            <mesh material={mats.tvFrame} castShadow>
              <boxGeometry args={[1.48, 0.94, 0.09]} />
            </mesh>
            <mesh position={[0, 0, 0.055]} material={mats.tvScreen} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.38, 0.84]} />
            </mesh>
            <mesh position={[0, -0.96, 0.16]} material={mats.steelDark} castShadow>
              <boxGeometry args={[1.95, 0.42, 0.48]} />
            </mesh>
          </group>

          <group position={[-0.44, 0.16, 0.72]}>
            <mesh position={[0, 0.94, 0]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.14, 1.90]} />
            </mesh>
          </group>
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 5: CEILING HATCH SLAM & 3 DEADBOLTS (Shots #05, #06 & #34)      */}
      {/* ===================================================================== */}
      {world === "bunker_hatch" && (
        <>
          <hemisphereLight args={["#b8c8dc", "#463422", 0.56]} />
          <directionalLight
            position={[-1.4, 1.8, 2.4]}
            intensity={1.25}
            color="#ffd898"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
          />
          <pointLight position={[-0.78, 2.65, 0.38]} intensity={4.2} distance={8.5} decay={2} color="#ffc462" />

          <mesh position={[0, 1.5, -1.8]} material={mats.bunkerWall} receiveShadow><boxGeometry args={[8.5, 4.5, 0.25]} /></mesh>
          <mesh position={[-2.2, 1.5, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow><boxGeometry args={[6.5, 4.5, 0.25]} /></mesh>
          <mesh position={[2.2, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow><boxGeometry args={[6.5, 4.5, 0.25]} /></mesh>
          <mesh position={[0, 3.12, -0.25]} rotation={[Math.PI / 2, 0, 0]} material={mats.bunkerCeiling}><planeGeometry args={[8.5, 6.5]} /></mesh>

          <group position={[-0.58, 3.08, 0.52]}>
            <mesh position={[0, -0.22, 0]} material={mats.steelDark}><cylinderGeometry args={[0.016, 0.016, 0.52, 8]} /></mesh>
            <mesh position={[0, -0.44, 0]} material={mats.bulbGlow} onUpdate={(m) => m.layers.set(NOINK)}><sphereGeometry args={[0.10, 16, 16]} /></mesh>
            <sprite position={[0, -0.44, 0]} scale={[1.25, 1.25, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
              <spriteMaterial map={pbr.glowWarm} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.64} />
            </sprite>
          </group>

          <group position={[0, 3.02, -0.35]}>
            <mesh position={[0, 0, 0.68]} material={mats.hazardStripe} castShadow><boxGeometry args={[1.66, 0.22, 0.22]} /></mesh>
            <mesh position={[0, 0, -0.68]} material={mats.hazardStripe} castShadow><boxGeometry args={[1.66, 0.22, 0.22]} /></mesh>
            <mesh position={[-0.72, 0, 0]} material={mats.hazardStripe} castShadow><boxGeometry args={[0.22, 0.22, 1.18]} /></mesh>
            <mesh position={[0.72, 0, 0]} material={mats.hazardStripe} castShadow><boxGeometry args={[0.22, 0.22, 1.18]} /></mesh>
            <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[1.3, 1.2]} />
              <meshBasicMaterial color="#0b172c" />
            </mesh>

            <group position={[0, -0.04, -0.56]} rotation={[t < S.s06_three_locks ? lerp(-0.82, 0, hatchCloseP) : 0, 0, 0]}>
              <group position={[0, 0, 0.56]}>
                <mesh material={mats.steelDark} castShadow receiveShadow><boxGeometry args={[1.26, 0.12, 1.16]} /></mesh>
                <mesh position={[0, -0.075, 0]} material={mats.steelMid} castShadow><boxGeometry args={[0.92, 0.05, 0.84]} /></mesh>
                <mesh position={[0, -0.14, 0.22]} material={mats.steelBolt} castShadow><boxGeometry args={[0.42, 0.045, 0.045]} /></mesh>

                <group position={[-0.40, -0.095, 0.0]}>
                  <mesh material={mats.boltLatchRed}><boxGeometry args={[0.22, 0.08, 0.18]} /></mesh>
                  <mesh position={[lerp(0.04, -0.26, t < S.s06_three_locks ? 0 : bolt1), 0, 0]} material={mats.steelBolt} castShadow><boxGeometry args={[0.42, 0.065, 0.095]} /></mesh>
                </group>
                <group position={[0.40, -0.095, 0.0]}>
                  <mesh material={mats.boltLatchRed}><boxGeometry args={[0.22, 0.08, 0.18]} /></mesh>
                  <mesh position={[lerp(-0.04, 0.26, t < S.s06_three_locks ? 0 : bolt2), 0, 0]} material={mats.steelBolt} castShadow><boxGeometry args={[0.42, 0.065, 0.095]} /></mesh>
                </group>
                <group position={[0, -0.095, 0.38]}>
                  <mesh material={mats.boltLatchRed}><boxGeometry args={[0.18, 0.08, 0.22]} /></mesh>
                  <mesh position={[0, 0, lerp(-0.04, 0.24, t < S.s06_three_locks ? 0 : bolt3)]} material={mats.steelBolt} castShadow><boxGeometry args={[0.095, 0.065, 0.40]} /></mesh>
                </group>
              </group>
            </group>

            {t < S.s06_three_locks && p05 > 0.52 && (
              <>
                {DUST_MOTES.slice(0, 10).map((_, i) => {
                  const age = clamp01((p05 - 0.52) / 0.45);
                  const ang = (i / 10) * Math.PI * 2 + 0.35;
                  const rad = 0.50 + age * (0.45 + (i % 3) * 0.14);
                  const sz = 0.24 + age * 0.36;
                  return (
                    <sprite
                      key={i}
                      position={[Math.cos(ang) * rad, -0.14 - age * 0.38, Math.sin(ang) * rad * 0.55]}
                      scale={[sz, sz, 1]}
                      onUpdate={(m) => m.layers.set(NOINK)}
                    >
                      <spriteMaterial map={pbr.glowWarm} transparent opacity={(1 - age) * 0.34} depthWrite={false} />
                    </sprite>
                  );
                })}
              </>
            )}
          </group>

          {t < S.s06_three_locks && (
            <group position={[0, 0.15, 0.18]}>
              <mesh position={[0, 0.96, 0]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.18, 1.96]} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 6A: BRIGHT MISTY CAMERA UNDER HOUSE EAVES (Shot #13 ORIG match) */}
      {/* ===================================================================== */}
      {world === "camera_eaves" && (
        <>
          <hemisphereLight args={["#e4edf8", "#485668", 0.92]} />
          <directionalLight
            position={[2.2, 4.5, 3.2]}
            intensity={1.32}
            color="#eef5ff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0003}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <fog attach="fog" args={["#8c9dae", 5.5, 16]} />

          {/* Subtle diagonal overhead utility wire matching ORIG #06-#07 */}
          <mesh position={[0.4, 2.75, -1.6]} rotation={[0, 0, -0.22]} material={mats.steelDark}>
            <boxGeometry args={[4.8, 0.018, 0.018]} />
          </mesh>

          {/* Angled 3/4 3D house corner (two visible walls + concrete eaves converging in true 3D perspective!) */}
          <group position={[-0.75, 0, -0.72]} rotation={[0, 0.42, 0]}>
            <mesh position={[-0.58, 1.0, 0]} material={mats.eavesWall} castShadow receiveShadow>
              <boxGeometry args={[1.65, 4.2, 1.55]} />
            </mesh>
            {/* Bold 3D concrete roof eaves overhang wrapping corner */}
            <mesh position={[0.16, 2.38, 0.22]} rotation={[0, 0, -0.12]} material={mats.eavesConcrete} castShadow>
              <boxGeometry args={[2.15, 0.26, 1.85]} />
            </mesh>
            <mesh position={[0.14, 2.24, 0.22]} rotation={[0, 0, -0.12]} material={mats.steelDark}>
              <boxGeometry args={[2.05, 0.06, 1.72]} />
            </mesh>

            {/* Compact silver-grey 3D CCTV security camera mounted on black L-bracket right under eaves! */}
            <group position={[0.84, 2.04, 0.48]}>
              <mesh position={[-0.64, -0.10, -0.02]} material={mats.steelDark}>
                <boxGeometry args={[0.12, 0.26, 0.14]} />
              </mesh>
              <mesh position={[-0.36, -0.02, -0.02]} rotation={[0, 0, 0.28]} material={mats.steelDark}>
                <boxGeometry args={[0.52, 0.065, 0.065]} />
              </mesh>
              <group position={[0.04, 0.06, 0.05]} rotation={[0.16, 0.12, -0.1]}>
                <mesh material={mats.camHousing} castShadow>
                  <boxGeometry args={[0.26, 0.20, 0.38]} />
                </mesh>
                <mesh position={[0, 0.11, 0.05]} material={mats.eavesConcrete}>
                  <boxGeometry args={[0.30, 0.035, 0.48]} />
                </mesh>
                <mesh position={[0, -0.01, 0.195]} material={mats.camLens}>
                  <boxGeometry args={[0.21, 0.14, 0.02]} />
                </mesh>
                <mesh position={[0, -0.01, 0.21]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelDark}>
                  <cylinderGeometry args={[0.058, 0.058, 0.03, 16]} />
                </mesh>
                <mesh position={[0.065, -0.055, 0.215]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <sphereGeometry args={[0.022, 10, 10]} />
                  <meshBasicMaterial color={camLedBlink ? "#ff2c24" : "#5e1512"} />
                </mesh>
                {camLedBlink && (
                  <sprite position={[0.065, -0.055, 0.24]} scale={[0.34, 0.34, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <spriteMaterial map={pbr.glowRed} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.9} />
                  </sprite>
                )}
              </group>
            </group>
          </group>
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 6B: HIGH CORNER 3D CCTV YARD (Shots #15, #17, #18)              */}
      {/* Two intersecting 3D fence walls + real 3D glossy puddle meshes + crow */}
      {/* ===================================================================== */}
      {world === "cctv_yard" && (
        <>
          <hemisphereLight
            args={[
              isCctvLiveNow ? "#9ab09c" : isCctvMorning ? "#e4eedc" : "#cad8c2",
              isCctvLiveNow ? "#2d382f" : "#3a4236",
              isCctvLiveNow ? 1.05 : isCctvMorning ? 0.95 : 0.88,
            ]}
          />
          <directionalLight
            position={[2.2, 6.2, 3.4]}
            intensity={isCctvLiveNow ? 1.48 : 1.32}
            color={isCctvLiveNow ? "#d2e8d2" : "#f2f8ea"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0003}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />

          {/* Clean non-repeating dusty olive-grey yard floor */}
          <mesh position={[0, 0, -0.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yardDirt} receiveShadow>
            <planeGeometry args={[14, 12]} />
          </mesh>

          {/* 4 REAL 3D WORLD-SPACE GLOSSY DARK PUDDLE DISCS (foreshortened naturally by 3D corner camera!) */}
          {[
            { pos: [-1.45, 0.012, -1.65] as [number, number, number], s: [0.68, 0.42] as [number, number] },
            { pos: [0.75, 0.012, -2.25] as [number, number, number], s: [0.82, 0.48] as [number, number] },
            { pos: [0.42, 0.012, 0.15] as [number, number, number], s: [0.95, 0.56] as [number, number] },
            { pos: [-1.65, 0.012, 0.65] as [number, number, number], s: [0.72, 0.44] as [number, number] },
          ].map((pd, i) => (
            <mesh key={i} position={pd.pos} rotation={[-Math.PI / 2, 0, 0.25 * i]} scale={[pd.s[0], pd.s[1], 1]} material={mats.puddleMat} receiveShadow>
              <circleGeometry args={[1, 24]} />
            </mesh>
          ))}

          {/* TWO INTERSECTING 3D WOODEN FENCES meeting in a real corner (back wall + left side wall!) */}
          <group position={[0, 0, -3.35]}>
            <mesh position={[0, 0.82, -0.08]} material={mats.cctvFenceMat} receiveShadow>
              <boxGeometry args={[10, 1.65, 0.08]} />
            </mesh>
            {Array.from({ length: 30 }, (_, i) => (
              <mesh key={i} position={[-4.5 + i * 0.31, 0.85, 0]} material={mats.cctvFenceMat} castShadow>
                <BeveledBox args={[0.24, 1.72, 0.07]} radius={0.016} />
              </mesh>
            ))}
            {/* MOTIONLESS STYLIZED BÉZIER CROW silhouetted cleanly against bright hazy morning sky in Shot #18 & #21b (ZOOM x6.0)! */}
            {((t >= S.s18_cctv_empty && t < S.s19_desk_empty) || (t >= S.s21b_crow_zoom && t < S.s22_archive_ots)) && (
              <PerchedCrow position={[-1.42, 1.71, 0.042]} scale={2.05} material={crowCard.mat} />
            )}
          </group>
          {/* Left receding side fence creating strong 3D yard enclosure perspective! */}
          <group position={[-2.95, 0, -0.45]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0.82, -0.08]} material={mats.cctvFenceMat}><boxGeometry args={[6.2, 1.65, 0.08]} /></mesh>
            {Array.from({ length: 18 }, (_, i) => (
              <mesh key={i} position={[-2.8 + i * 0.32, 0.85, 0]} material={mats.cctvFenceMat} castShadow>
                <BeveledBox args={[0.24, 1.72, 0.07]} radius={0.016} />
              </mesh>
            ))}
          </group>

          {/* 3D Oblique-Angled Wooden Yard Bench (beveled diorama geometry!) */}
          <group position={[-1.32, 0, -2.18]} rotation={[0, 0.35, 0]}>
            <mesh position={[0, 0.44, 0]} material={mats.cctvBenchMat} castShadow receiveShadow>
              <BeveledBox args={[0.96, 0.09, 0.38]} radius={0.018} />
            </mesh>
            <mesh position={[-0.38, 0.22, 0]} material={mats.cctvBenchMat} castShadow><BeveledBox args={[0.09, 0.44, 0.32]} radius={0.014} /></mesh>
            <mesh position={[0.38, 0.22, 0]} material={mats.cctvBenchMat} castShadow><BeveledBox args={[0.09, 0.44, 0.32]} radius={0.014} /></mesh>
          </group>

          {/* 3D Steel Mushroom Ventilation Pipe in lower-left foreground */}
          <group position={[-1.12, 0, 1.05]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
              <planeGeometry args={[0.85, 0.85]} />
            </mesh>
            <mesh position={[0, 0.46, 0]} material={mats.ventSteel} castShadow><cylinderGeometry args={[0.11, 0.11, 0.92, 16]} /></mesh>
            <mesh position={[0, 0.96, 0]} material={mats.ventCapSteel} castShadow><coneGeometry args={[0.32, 0.20, 18]} /></mesh>
          </group>

          {/* Shot #15: Single SLOW halting-lurch zombie shambling LEFT->RIGHT across yard (with soft blurred contact blob!) */}
          {t >= S.s15_cctv_day03 && t < S.s16a_cross_sec && (
            <group position={[lerp(-1.12, -0.36, zombieLurchProgress(p15, 1.35)), 0, -1.35]}>
              <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.96, 0.50]} /></mesh>
              <mesh position={[0, 0.78, 0]} material={cards.infected[0].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.94, 1.56]} /></mesh>
            </group>
          )}

          {/* Shot #17 (ORIG #19): Fast-forward >> x2000 — 3 SEPARATE NON-COLLIDING LURCHING ZOMBIE LANES! */}
          {t >= S.s17_cctv_ff && t < S.s18_cctv_empty && p17 < 0.88 && (
            <>
              <group position={[lerp(-1.65, 1.15, zombieLurchProgress(p17, 3.8)), 0, 0.55]}>
                <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.02, 0.52]} /></mesh>
                <mesh position={[0, 0.88, 0]} material={cards.infected[0].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.04, 1.74]} /></mesh>
              </group>
              <group position={[lerp(1.15, -1.45, zombieLurchProgress(p17, 3.4)), 0, -1.15]}>
                <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 0.48]} /></mesh>
                <mesh position={[0, 0.78, 0]} material={cards.infected[1].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.92, 1.54]} /></mesh>
              </group>
              <group position={[lerp(-1.45, 0.95, zombieLurchProgress(p17, 3.2)), 0, -2.45]}>
                <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.84, 0.42]} /></mesh>
                <mesh position={[0, 0.72, 0]} material={cards.infected[2].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.86, 1.44]} /></mesh>
              </group>
            </>
          )}

          {/* Shot #29a & #36: LIVE ● JETZT reveal — 4 pale zombies clustered tightly around the foreground mushroom vent pipe (soft blurred floor blobs!) */}
          {isCctvLiveNow && (
            <>
              {[
                { pos: [-1.56, 0, 0.36] as [number, number, number], idx: 0, s: [0.92, 1.54] as [number, number] },
                { pos: [-0.62, 0, 0.40] as [number, number, number], idx: 1, s: [0.90, 1.50] as [number, number] },
                { pos: [-1.86, 0, 1.12] as [number, number, number], idx: 2, s: [0.94, 1.56] as [number, number] },
                { pos: [-0.42, 0, 1.16] as [number, number, number], idx: 3, s: [0.94, 1.56] as [number, number] },
              ].map((z) => (
                <group key={z.idx} position={z.pos}>
                  <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.96, 0.50]} />
                  </mesh>
                  <mesh
                    position={[0, z.s[1] * 0.5, 0]}
                    material={cards.infected[z.idx].mat}
                    onUpdate={(m) => m.layers.set(NOINK)}
                  >
                    <planeGeometry args={z.s} />
                  </mesh>
                </group>
              ))}
            </>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 6C: 3/4 DIAGONAL COBALT-BLUE NIGHT YARD (Shot #16b ORIG match!) */}
      {/* Steeply receding house wall + foreground pipe + non-colliding lanes!  */}
      {/* ===================================================================== */}
      {world === "yard_roam" && (
        <>
          <hemisphereLight args={["#78b0ff", "#2a2458", 1.18]} />
          <directionalLight
            position={[-2.4, 5.2, 3.8]}
            intensity={2.65}
            color="#a4d4ff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          {/* Local colored moonlight & ground bounce lights */}
          <pointLight position={[0.0, 2.3, 1.6]} intensity={3.8} distance={7.5} decay={2} color="#74b2ff" />
          <pointLight position={[0.1, 0.55, 1.15]} intensity={1.45} distance={5.2} decay={2} color="#5474e0" />
          <fogExp2 attach="fog" args={["#1e366b", 0.026]} />

          <mesh position={[0, 0, -1]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grassNight} receiveShadow>
            <planeGeometry args={[14, 12]} />
          </mesh>

          {/* STEEPLY RECEDING 3D HOUSE WALL (rotationY = -0.58 rad creates exact ORIG 3D vanishing point!) */}
          <group position={[1.15, 0, -2.25]} rotation={[0, -0.58, 0]}>
            <mesh position={[0, 1.9, 0]} material={mats.cobaltHouse} castShadow receiveShadow>
              <boxGeometry args={[5.8, 3.8, 1.2]} />
            </mesh>
            {/* 3D Roof eaves overhang converging steeply into depth */}
            <mesh position={[0, 3.85, 0.45]} rotation={[0.18, 0, 0]} material={mats.steelDark} castShadow>
              <BeveledBox args={[6.2, 0.24, 1.85]} radius={0.03} />
            </mesh>
            {/* Recessed 3D dark doorway + 3D beveled doorframe trim */}
            <mesh position={[0.25, 1.22, 0.62]} material={mats.windowDark}><boxGeometry args={[0.88, 2.02, 0.08]} /></mesh>
            <mesh position={[0.25, 2.26, 0.66]} material={mats.cobaltCap}><BeveledBox args={[0.98, 0.09, 0.12]} radius={0.018} /></mesh>
            {/* Recessed 3D window + beveled sill (with glowing biohazard TV broadcast visible inside during #29b, exact ORIG #15 callback!) */}
            <mesh position={[-1.25, 1.98, 0.62]} material={mats.windowDark}><boxGeometry args={[0.92, 0.96, 0.08]} /></mesh>
            {isHuddledPipe29b && (
              <>
                <mesh position={[-1.25, 2.02, 0.675]} material={mats.tvScreen} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[0.68, 0.44]} />
                </mesh>
                <pointLight position={[-1.25, 2.0, 0.95]} intensity={1.8} distance={3.5} color="#68b8ff" />
              </>
            )}
            <mesh position={[-1.25, 1.48, 0.66]} material={mats.cobaltCap}><BeveledBox args={[1.02, 0.08, 0.14]} radius={0.018} /></mesh>
            {/* Exterior CCTV security camera mounted under upper-right eaves (visible in ORIG #13-#15!) */}
            {isHuddledPipe29b && (
              <group position={[1.15, 3.45, 0.72]} rotation={[0.18, -0.35, 0]}>
                <mesh material={mats.steelMid} castShadow><BeveledBox args={[0.24, 0.16, 0.36]} radius={0.025} /></mesh>
                <mesh position={[0.04, -0.02, 0.19]} material={camLedBlink ? mats.redLampOn : mats.steelDark} onUpdate={(m) => m.layers.set(NOINK)}>
                  <sphereGeometry args={[0.024, 8, 8]} />
                </mesh>
              </group>
            )}
          </group>

          {/* Angled receding left picket fence */}
          <group position={[-1.55, 0, -2.05]} rotation={[0, 0.42, 0]}>
            {Array.from({ length: 12 }, (_, i) => (
              <mesh key={i} position={[-1.2 + i * 0.24, 0.62, 0]} material={mats.cobaltFence} castShadow>
                <BeveledBox args={[0.17, 1.24, 0.05]} radius={0.012} />
              </mesh>
            ))}
          </group>

          {/* PROMINENT 3D COBALT-BLUE MUSHROOM VENT PIPE CENTER FOREGROUND (z = +0.25) */}
          <group position={[0.02, 0, 0.25]}>
            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.0, 1.0]} /></mesh>
            <mesh position={[0, 0.72, 0]} material={mats.cobaltPipe} castShadow><cylinderGeometry args={[0.155, 0.155, 1.44, 20]} /></mesh>
            <mesh position={[0, 1.44, 0]} material={mats.steelDark}><cylinderGeometry args={[0.18, 0.16, 0.12, 16]} /></mesh>
            <mesh position={[0, 1.60, 0]} material={mats.cobaltCap} castShadow><coneGeometry args={[0.42, 0.26, 20]} /></mesh>
          </group>

          {/* Shot #16b ONLY (Act 2): Two roaming zombies in separate non-colliding lanes */}
          {t < S.act2_end && (
            <>
              <group position={[lerp(-1.22, -0.42, zombieLurchProgress(p16b, 1.45)), 0.12, -0.52]}>
                <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.08, 0.54]} /></mesh>
                <mesh position={[0, 0.98, 0]} material={cards.infected[0].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.18, 1.96]} /></mesh>
              </group>
              <group position={[lerp(-0.48, 0.18, zombieLurchProgress(p16b, 1.25)), 0.0, -1.78]}>
                <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.96, 0.48]} /></mesh>
                <mesh position={[0, 0.88, 0]} material={cards.infected[1].mat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[1.02, 1.72]} /></mesh>
              </group>
            </>
          )}

          {/* Shot #29b & #33b: 6 ZOMBIES HUDDLED TIGHTLY IN A 3D RING AROUND THE COBALT MUSHROOM VENT PIPE! */}
          {isHuddledPipe29b && (
            <>
              {[
                { pos: [-0.68, 0.14, -0.34] as [number, number, number], idx: 0, s: [1.08, 1.80] as [number, number] },
                { pos: [0.02, 0.16, -0.52] as [number, number, number], idx: 1, s: [1.06, 1.76] as [number, number] },
                { pos: [0.72, 0.14, -0.32] as [number, number, number], idx: 2, s: [1.08, 1.80] as [number, number] },
                { pos: [-1.02, 0.06, 0.24] as [number, number, number], idx: 3, s: [1.08, 1.80] as [number, number] },
                { pos: [-0.46, 0.0, 0.88] as [number, number, number], idx: 4, s: [1.10, 1.84] as [number, number] },
                { pos: [0.48, 0.0, 0.90] as [number, number, number], idx: 5, s: [1.10, 1.84] as [number, number] },
              ].map((z) => (
                <group key={z.idx} position={z.pos}>
                  <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[1.02, 0.52]} />
                  </mesh>
                  <mesh
                    position={[0, z.s[1] * 0.5, 0]}
                    material={cards.infected[z.idx].mat}
                    onUpdate={(m) => m.layers.set(NOINK)}
                  >
                    <planeGeometry args={z.s} />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {/* Shot #30 (ORIG #18): CHILLING TIGHT CU OF 2 PALE ZOMBIES LEANING DIRECTLY OVER MUSHROOM VENT CAP! */}
          {isZombieEarCu30 && (
            <>
              <group position={[0.06, 0.54, -0.24]}>
                <mesh
                  position={[0, 1.02, 0]}
                  material={cards.infected[0].mat}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <planeGeometry args={[1.24, 2.06]} />
                </mesh>
              </group>
              <group position={[-0.68, 0.48, -0.14]}>
                <mesh
                  position={[0, 1.00, 0]}
                  material={cards.infected[1].mat}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <planeGeometry args={[1.20, 1.98]} />
                </mesh>
              </group>
            </>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 7: 3D CORNER BUNKER DESK, DEEP CRT MONITOR & 3D BLOWER          */}
      {/* (Act 2 Shots #12, #14, #16c, #19 — true 3/4 3D room corner & beams!)  */}
      {/* ===================================================================== */}
      {world === "bunker_desk" && (
        <>
          {/* Klaus Three-Point + Fake GI Sky/Ground Bounce & Exponential Atmospheric Fog! */}
          <hemisphereLight
            args={[
              isColdShock ? "#7ec0ff" : isPipeDarkMood ? "#86aee8" : "#7a9aff",
              isColdShock ? "#263b72" : isPipeDarkMood ? "#3e3a66" : "#ffaa68",
              isColdShock ? 0.85 : isPipeDarkMood ? 0.92 : 0.86,
            ]}
          />
          {/* Primary Warm/Cold Key Light (2048x2048 PCFSoftShadowMap, shadow.bias = -0.0005) */}
          <directionalLight
            position={isColdShock ? [-2.2, 3.1, 2.4] : [-1.5, 3.7, 2.6]}
            intensity={isColdShock ? 1.25 : isPipeDarkMood ? 1.65 : 1.38}
            color={isColdShock ? "#a6dcff" : isPipeDarkMood ? "#bcd8f5" : "#ffe3b8"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.03}
            shadow-radius={3.8}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
          />
          {/* Focused overhead tungsten bulb radial falloff */}
          <pointLight
            position={[-0.46, 2.40, -0.35]}
            intensity={isColdShock ? 1.95 : isPipeDarkMood ? 2.35 : 2.65}
            distance={8.5}
            decay={2}
            color={isColdShock || isPipeDarkMood ? "#8cc4ff" : "#ffd68c"}
          />
          {/* Dedicated cool steel rim light on ventilation pipe & limp ribbon so dark macro shots stay crisp on mobile! */}
          {(isPipeDarkMood || isRibbonMacro32 || isCrankDilemma33a) && (
            <pointLight position={[1.25, 2.05, 0.72]} intensity={3.2} distance={5.8} decay={2} color={isRibbonMacro32 ? "#ffd498" : "#96c8ff"} />
          )}
          {/* Local Fake-GI Bounce PointLights (decay = 2) casting warm desk/floor & cool rim reflexes onto 2D Hero! */}
          <pointLight
            position={[0.38, 0.58, 0.45]}
            intensity={isColdShock ? 0.75 : 0.65}
            distance={4.5}
            decay={2}
            color={isColdShock ? "#4ca8ff" : "#ff964d"}
          />
          <pointLight
            position={[-1.15, 1.45, -0.55]}
            intensity={isColdShock ? 0.85 : 0.52}
            distance={5.0}
            decay={2}
            color={isColdShock ? "#74c8ff" : "#7e68d9"}
          />
          {/* Exponential atmospheric haze + floating light-beam dust motes (Points + AdditiveBlending!) */}
          <fogExp2 attach="fog" args={[isColdShock ? "#121736" : "#221933", 0.032]} />
          <points geometry={dustGeo} onUpdate={(m) => m.layers.set(NOINK)}>
            <pointsMaterial
              map={isColdShock || isPipeDarkMood ? pbr.glowBlue : pbr.glowWarm}
              size={0.075}
              transparent
              opacity={0.42}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              sizeAttenuation
            />
          </points>
          {/* Subtle restrained red indicator bounce (never over-saturates walls!) */}
          {!isColdShock && !isPipeDarkMood && (
            <pointLight
              position={[0.32, 2.42, -1.25]}
              intensity={1.15}
              distance={3.6}
              color="#ff483e"
            />
          )}
          {/* Real directional monitor glow in #24 Cold Shock so normal-mapped Hero face gets icy side key + soft falloff! */}
          {isColdShock && (
            <pointLight
              position={[-0.78, 1.32, 0.92]}
              intensity={2.6}
              distance={5.5}
              decay={2}
              color="#7ecaff"
            />
          )}

          {/* 3D Bunker Room Corner + Concrete Ceiling Beams for strong architectural depth! */}
          <mesh position={[0.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.bunkerFloor} receiveShadow><planeGeometry args={[10, 9]} /></mesh>
          <mesh position={[0.5, 1.8, -1.72]} material={mats.bunkerWall} receiveShadow><boxGeometry args={[10, 4.2, 0.24]} /></mesh>
          <mesh position={[-2.2, 1.8, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow><boxGeometry args={[6.5, 4.2, 0.24]} /></mesh>
          {/* Closer right 3D bunker corner wall (x = 1.65) hidden during #12 blower, FILTER pipe, #32 limp ribbon & #33a crank shots */}
          {!(t >= S.s12_hand_crank && t < S.s13_cam_ext) && !isPipeDarkMood && !isRibbonMacro32 && !isCrankDilemma33a && (
            <mesh position={[1.65, 1.8, 0.1]} rotation={[0, -Math.PI / 2, 0]} material={mats.bunkerWall} receiveShadow>
              <boxGeometry args={[5.5, 4.2, 0.24]} />
            </mesh>
          )}
          <mesh position={[0.5, 3.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.bunkerCeiling}><planeGeometry args={[10, 7]} /></mesh>
          {/* Heavy 3D Concrete Ceiling Support Beams & Steel Corner Column (beveled edges catch rim light!) */}
          <mesh position={[0.5, 2.95, -1.45]} material={mats.steelDark} castShadow><BeveledBox args={[6.0, 0.34, 0.38]} radius={0.032} /></mesh>
          <mesh position={[0.5, 2.95, -0.25]} material={mats.steelDark} castShadow><BeveledBox args={[6.0, 0.28, 0.28]} radius={0.028} /></mesh>
          {!(t >= S.s12_hand_crank && t < S.s13_cam_ext) && !isPipeDarkMood && !isRibbonMacro32 && !isCrankDilemma33a && (
            <mesh position={[1.52, 1.65, -1.55]} material={mats.steelDark} castShadow><BeveledBox args={[0.24, 3.5, 0.24]} radius={0.024} /></mesh>
          )}

          {/* Overhead Tungsten Bulb (top-left) + Wall-Mounted Red Status Beacon (top-center-right) */}
          <group position={[-0.46, 2.48, -0.55]}>
            <mesh position={[0, 0.42, 0]} material={mats.steelDark}><cylinderGeometry args={[0.016, 0.016, 0.85, 8]} /></mesh>
            <mesh position={[0, 0.04, 0]} material={mats.steelDark}><coneGeometry args={[0.20, 0.12, 16]} /></mesh>
            <mesh position={[0, -0.04, 0]} material={mats.bulbGlow} onUpdate={(m) => m.layers.set(NOINK)}><sphereGeometry args={[0.072, 14, 14]} /></mesh>
            <sprite position={[0, -0.04, 0]} scale={[0.92, 0.92, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
              <spriteMaterial map={isColdShock ? pbr.glowBlue : pbr.glowWarm} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.58} />
            </sprite>
          </group>
          {!isColdShock && (
            <group position={[0.32, 2.42, -1.45]}>
              <mesh material={mats.redLampOn} onUpdate={(m) => m.layers.set(NOINK)}><sphereGeometry args={[0.062, 12, 12]} /></mesh>
              <sprite scale={[0.72, 0.72, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
                <spriteMaterial map={pbr.glowRed} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.72} />
              </sprite>
            </group>
          )}

          {/* 3D Warm Wooden Bunker Desk + Deep 3D Beveled CRT Monitor Box + Keyboard + 3-prop cluster */}
          {!isBunkerFrontHero && !isPipeDarkMood && !isRibbonMacro32 && !isCrankDilemma33a && (
            <group position={[0.42, 0, -1.05]} rotation={[0, -0.28, 0]}>
              <mesh position={[0, 0.84, 0.22]} material={mats.deskWood} castShadow receiveShadow>
                <BeveledBox args={[1.95, 0.10, 0.96]} radius={0.022} />
              </mesh>
              <mesh position={[-0.82, 0.42, 0.22]} material={mats.deskWood} castShadow><BeveledBox args={[0.10, 0.84, 0.82]} radius={0.018} /></mesh>
              <mesh position={[0.82, 0.42, 0.22]} material={mats.deskWood} castShadow><BeveledBox args={[0.10, 0.84, 0.82]} radius={0.018} /></mesh>
              <mesh position={[0.02, 0.91, 0.48]} rotation={[0.08, 0, 0]} material={mats.steelDark} castShadow>
                <BeveledBox args={[0.74, 0.045, 0.28]} radius={0.012} />
              </mesh>
              <mesh position={[0, 0.96, 0.04]} material={mats.steelDark}><BeveledBox args={[0.30, 0.16, 0.24]} radius={0.022} /></mesh>
              <mesh position={[0, 1.46, 0.02]} material={mats.tvFrame} castShadow><BeveledBox args={[1.02, 0.98, 0.34]} radius={0.048} /></mesh>
              <mesh position={[0, 1.46, -0.24]} material={mats.steelDark} castShadow><BeveledBox args={[0.74, 0.70, 0.32]} radius={0.045} /></mesh>
              <mesh position={[0, 1.46, 0.194]} material={cctvRt.screenMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.88, 0.84]} />
              </mesh>
              <mesh position={[0, 1.46, 0.199]} material={mats.deskMonitor} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[0.88, 0.84]} />
              </mesh>
              {/* Small lived-in 3-prop cluster (Big thermos + Medium mug + Small logbook) on right desk corner */}
              <group position={[0.48, 0.89, 0.46]}>
                <mesh position={[0.09, 0.11, -0.08]} material={mats.steelMid} castShadow>
                  <cylinderGeometry args={[0.040, 0.042, 0.21, 16]} />
                </mesh>
                <mesh position={[0.09, 0.225, -0.08]} material={mats.boltLatchRed} castShadow>
                  <cylinderGeometry args={[0.042, 0.042, 0.040, 16]} />
                </mesh>
                <mesh position={[-0.02, 0.046, 0.05]} material={mats.crateYellow} castShadow>
                  <cylinderGeometry args={[0.036, 0.034, 0.092, 16]} />
                </mesh>
                <mesh position={[0.02, 0.012, 0.03]} rotation={[0, 0.22, 0]} material={mats.genDark} castShadow>
                  <BeveledBox args={[0.15, 0.020, 0.20]} radius={0.005} />
                </mesh>
              </group>
            </group>
          )}

          {/* ROUND GREEN CENTRIFUGAL BLOWER DRUM + VERTICAL FILTER PIPE (Shots #12, #26a, #27a-#27c!) */}
          <group position={[1.38 + ((isPipeScratch27a || isPipeMacro27c) ? Math.sin(t * 58) * 0.008 : 0), 0, -0.78]}>
            <mesh position={[-0.08, 2.38, 0]} material={mats.steelMid} castShadow>
              <cylinderGeometry args={[0.19, 0.19, 1.85, 20]} />
            </mesh>
            <mesh position={[-0.08, 1.86, 0]} material={mats.steelDark}>
              <cylinderGeometry args={[0.26, 0.26, 0.09, 18]} />
            </mesh>
            {/* Ceiling pipe flange collar + shaking dust sparks during #27a & #27c scratching! */}
            <mesh position={[-0.08, 2.86, 0]} material={mats.steelDark}>
              <cylinderGeometry args={[0.28, 0.28, 0.12, 18]} />
            </mesh>
            {(isPipeScratch27a || isPipeMacro27c) &&
              Array.from({ length: 14 }, (_, i) => {
                const cycle = (t * (0.45 + (i % 4) * 0.12) + i * 0.17) % 1;
                const dx = -0.08 + Math.sin(i * 2.7 + t * 2.2) * 0.38;
                const dy = 2.82 - cycle * 1.15;
                const dz = 0.22 + (i % 3) * 0.08;
                return (
                  <mesh key={i} position={[dx, dy, dz]} onUpdate={(m) => m.layers.set(NOINK)}>
                    <sphereGeometry args={[0.0045 + (i % 2) * 0.0025, 6, 6]} />
                    <meshBasicMaterial color="#dce8f5" transparent opacity={0.68 * (1 - cycle)} />
                  </mesh>
                );
              })}
            {/* Vertical FILTER drum cylinder + yellow FILTER placard behind Hero in #26a & #27a-#27c! */}
            {isPipeDarkMood ? (
              <>
                <mesh position={[-0.08, 1.38, 0]} material={mats.filterGreen} castShadow receiveShadow>
                  <cylinderGeometry args={[0.34, 0.34, 1.05, 22]} />
                </mesh>
                <mesh position={[-0.08, 1.72, 0.34]} material={mats.filterSign}>
                  <boxGeometry args={[0.42, 0.17, 0.025]} />
                </mesh>
              </>
            ) : (
              <>
                <mesh position={[-0.06, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.filterGreen} castShadow receiveShadow>
                  <cylinderGeometry args={[0.56, 0.56, 0.44, 28]} />
                </mesh>
                <mesh position={[-0.06, 1.24, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={mats.steelDark}>
                  <torusGeometry args={[0.54, 0.032, 10, 28]} />
                </mesh>
                <mesh position={[-0.06, 0.46, 0]} material={mats.filterGreen} castShadow>
                  <boxGeometry args={[0.42, 0.86, 0.38]} />
                </mesh>
              </>
            )}
            <mesh position={[0.52, 1.18, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steelMid} castShadow>
              <cylinderGeometry args={[0.13, 0.13, 0.44, 16]} />
            </mesh>
            {/* Dark nozzle lip opening */}
            <mesh position={[0.742, 1.18, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.115, 18]} />
              <meshBasicMaterial color="#1a2028" />
            </mesh>
            {/* Red tape anchor at top rim of exhaust nozzle + 10-segment ribbon (flutters in Act 2 #12, hangs DEAD LIMP straight down in Act 5 #32!) */}
            <mesh position={[0.74, 1.29, 0.02]} material={mats.ribbonRed} onUpdate={(m) => m.layers.set(NOINK)}>
              <boxGeometry args={[0.055, 0.032, 0.065]} />
            </mesh>
            <group position={[0.74, 1.28, 0.025]}>
              {isRibbonMacro32
                ? (() => {
                    const p32 = clamp01((t - S.s32_ribbon_limp) / (S.s33a_crank_dilemma - S.s32_ribbon_limp));
                    const decaySway = Math.sin(t * 4.8) * Math.exp(-p32 * 3.2) * 0.055;
                    return Array.from({ length: 10 }, (_, i) => {
                      const segH = 0.052;
                      const swayX = decaySway * (i * 0.14);
                      return (
                        <mesh
                          key={i}
                          position={[0.01 + swayX, -i * segH - 0.025, 0.02]}
                          rotation={[0, 0, swayX * 0.6]}
                          material={mats.ribbonRed}
                          onUpdate={(m) => m.layers.set(NOINK)}
                        >
                          <planeGeometry args={[0.058, segH * 1.15]} />
                        </mesh>
                      );
                    });
                  })()
                : Array.from({ length: 8 }, (_, i) => {
                    const wave = Math.sin(t * 18 - i * 0.65) * (0.022 + i * 0.008);
                    return (
                      <mesh key={i} position={[i * 0.085, wave, 0]} rotation={[0, 0, Math.cos(t * 18 - i * 0.65) * 0.16]} material={mats.ribbonRed} onUpdate={(m) => m.layers.set(NOINK)}>
                        <planeGeometry args={[0.098, 0.048]} />
                      </mesh>
                    );
                  })}
            </group>

            <group position={[-0.06, 1.24, 0.24]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.steelDark} castShadow>
                <cylinderGeometry args={[0.125, 0.125, 0.12, 16]} />
              </mesh>
              <group rotation={[0, 0, t >= S.s12_hand_crank && t < S.s13_cam_ext ? -crankAngle : -0.5]}>
                <mesh position={[0.20, 0, 0.06]} material={mats.steelBolt} castShadow>
                  <boxGeometry args={[0.44, 0.085, 0.05]} />
                </mesh>
                <mesh position={[0.38, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={mats.crankHandleRed} castShadow>
                  <cylinderGeometry args={[0.046, 0.046, 0.16, 12]} />
                </mesh>
                {t >= S.s12_hand_crank && t < S.s13_cam_ext && (
                  <group position={[0.38, 0, 0.20]} rotation={[0, 0, crankAngle]}>
                    <mesh material={mats.crankSkin} castShadow>
                      <sphereGeometry args={[0.088, 14, 14]} />
                    </mesh>
                    <mesh position={[0.28, -0.06, 0.02]} rotation={[0, 0, -0.22]} material={mats.crankSleeve} castShadow>
                      <boxGeometry args={[0.48, 0.165, 0.14]} />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          </group>

          {/* OTS Hero Back tucked cleanly left-35% in true 3D foreground depth (Shots #14, #19, #21a, #22!) */}
          {isBunkerDeskOts && (
            <group position={[-0.64, 0.24, 0.34]} rotation={[0, -0.42, 0]}>
              <mesh position={[0, 0.94, 0]} material={cards.hero.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.18, 1.96]} />
              </mesh>
            </group>
          )}

          {/* Front Hero Close-Ups in 3D bunker corner (#16c, #20, #24, #28, #31a, #31b, #35) with soft blurred floor shadow blob! */}
          {isBunkerFrontHero && (
            <>
              <group position={[0.06, 0.16, -0.24]} rotation={[0, -0.18, 0]}>
                <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.12, 0.56]} />
                </mesh>
                <mesh
                  position={[0, 0.96, 0]}
                  material={t >= S.s20_relief && t < S.s21a_notice_push ? cards.hero.mat : cards.heroTired.mat}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <planeGeometry args={[1.18, 1.96]} />
                </mesh>
              </group>
              <group position={[0.56, 0.78, 0.56]} rotation={[0, -0.25, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.filterGreen} castShadow>
                  <cylinderGeometry args={[0.34, 0.34, 0.28, 22]} />
                </mesh>
                <mesh position={[-0.24, 0.12, 0.02]} rotation={[0, 0, Math.PI / 2]} material={mats.steelDark}>
                  <cylinderGeometry args={[0.07, 0.07, 0.24, 12]} />
                </mesh>
                {/* Smooth 10-segment red cloth ribbon: flutters horizontally while cranking -> gracefully droops straight down on freeze (#31a/#31b)! */}
                <group position={[-0.36, 0.14, 0.04]} rotation={[0, 0, ribbonDroop * 1.32]}>
                  {Array.from({ length: 10 }, (_, i) => {
                    const segLen = 0.072;
                    const flutterAmp = (1 - ribbonDroop) * (0.012 + i * 0.0022);
                    const wy = Math.sin(t * 15 - i * 0.55) * flutterAmp;
                    const rotZ = Math.cos(t * 15 - i * 0.55) * 0.12 * (1 - ribbonDroop) + ribbonDroop * (i * 0.035);
                    return (
                      <mesh
                        key={i}
                        position={[-i * segLen, wy, 0]}
                        rotation={[0, 0, rotZ]}
                        material={mats.ribbonRed}
                        onUpdate={(m) => m.layers.set(NOINK)}
                      >
                        <planeGeometry args={[segLen * 1.18, 0.028]} />
                      </mesh>
                    );
                  })}
                </group>
              </group>
              {/* Shot #31b (ORIG #21-#23): Dark CRT desk monitor silhouette on left framing Hero in dead-silence pullback! */}
              {isDeadSilence31b && (
                <group position={[-0.78, 0.22, 0.42]} rotation={[0, 0.32, 0]}>
                  <mesh position={[0, 0.58, 0]} material={mats.deskWood} castShadow><boxGeometry args={[0.72, 0.08, 0.52]} /></mesh>
                  <mesh position={[0, 0.96, 0]} material={mats.tvFrame} castShadow><boxGeometry args={[0.62, 0.68, 0.28]} /></mesh>
                  <mesh position={[0, 0.62, 0]} material={mats.steelDark}><boxGeometry args={[0.20, 0.12, 0.20]} /></mesh>
                </group>
              )}
            </>
          )}

          {/* Shot #26a (ORIG #21-#22): Hero seated uneasy directly in front of the green vertical FILTER cylinder & pipe! */}
          {isFilterTension && (
            <group position={[1.18, 0.08, -0.12]} rotation={[0, -0.16, 0]}>
              <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.08, 0.54]} />
              </mesh>
              <mesh position={[0, 0.96, 0]} material={cards.heroTired.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.18, 1.96]} />
              </mesh>
            </group>
          )}

          {/* Shot #27b (ORIG #07): Tight side-profile Hero listening intently beside the ventilation pipe! */}
          {isListenProfile27b && (
            <>
              <group position={[0.72, 0.14, -0.18]}>
                <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.05, 0.52]} />
                </mesh>
                <mesh position={[0, 0.96, 0]} material={cards.heroTired.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[1.18, 1.96]} />
                </mesh>
              </group>
              {/* Warm blurred supply shelf peeking in upper-left corner just like ORIG #07! */}
              <group position={[0.18, 1.55, -1.22]}>
                <mesh material={mats.shelfMetal}><boxGeometry args={[0.62, 0.04, 0.26]} /></mesh>
                <mesh position={[-0.14, 0.14, 0]} material={mats.crateYellow}><boxGeometry args={[0.22, 0.22, 0.20]} /></mesh>
                <mesh position={[0.14, 0.14, 0]} material={mats.canRed}><cylinderGeometry args={[0.07, 0.07, 0.20, 12]} /></mesh>
              </group>
            </>
          )}

          {/* Shot #33a (ORIG #05-#06): Hero peeking 3/4 from left edge hesitating beside the green blower crank! */}
          {isCrankDilemma33a && (
            <group position={[0.62, 0.16, -0.22]}>
              <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.05, 0.52]} />
              </mesh>
              <mesh position={[0, 0.96, 0]} material={cards.heroTired.mat} onUpdate={(m) => m.layers.set(NOINK)}>
                <planeGeometry args={[1.18, 1.96]} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* WORLD 8: 3D SUBTERRANEAN CUTAWAY (Shot #11 tight pipe + #16a full!)   */}
      {/* ===================================================================== */}
      {world === "cross_section" && (
        <>
          <hemisphereLight args={[isHookCutaway ? "#b8d6ff" : "#8ebbf2", "#282016", isHookCutaway ? 0.98 : 0.82]} />
          <directionalLight
            position={[-2.5, 5.5, 4.5]}
            intensity={isHookCutaway ? 1.85 : 1.55}
            color={isHookCutaway ? "#ffe6bc" : "#b8d8ff"}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.025}
            shadow-radius={3.5}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
          />
          <pointLight position={[0.62, -0.58, 1.15]} intensity={2.45} distance={4.8} decay={2} color="#ffb64d" />

          {/* ---- ABOVE GROUND: NOCTURNAL YARD & 2-STORY HOUSE (y >= 1.15) ---- */}
          <group position={[0, 1.15, 0]}>
            <mesh position={[1.48, 1.15, -0.45]} material={mats.cobaltHouse} castShadow>
              <boxGeometry args={[2.15, 2.35, 0.9]} />
            </mesh>
            <mesh position={[1.48, 2.48, -0.25]} rotation={[0.18, 0, 0]} material={mats.steelDark}>
              <boxGeometry args={[2.5, 0.2, 1.3]} />
            </mesh>
            <mesh position={[0.92, 1.12, 0.02]} material={t < S.s12_hand_crank ? mats.litWindowWarm : mats.windowDark}>
              <boxGeometry args={[0.56, 0.62, 0.06]} />
            </mesh>
            <mesh position={[1.65, 1.12, 0.02]} material={mats.windowDark}>
              <boxGeometry args={[0.56, 0.62, 0.06]} />
            </mesh>

            <group position={[-0.7, 0, -0.42]}>
              <mesh position={[0, 0.24, -0.04]} material={mats.cobaltFence}><boxGeometry args={[3.4, 0.06, 0.04]} /></mesh>
              <mesh position={[0, 0.64, -0.04]} material={mats.cobaltFence}><boxGeometry args={[3.4, 0.06, 0.04]} /></mesh>
              {Array.from({ length: 14 }, (_, i) => (
                <mesh key={i} position={[-1.6 + i * 0.24, 0.44, 0]} material={mats.cobaltFence}>
                  <boxGeometry args={[0.16, 0.88, 0.04]} />
                </mesh>
              ))}
            </group>

            <group position={[-1.42, 0, 0.16]}>
              <mesh position={[0, 0.38, 0]} material={mats.ventSteel}><cylinderGeometry args={[0.09, 0.09, 0.76, 14]} /></mesh>
              <mesh position={[0, 0.80, 0]} material={mats.ventCapSteel}><coneGeometry args={[0.25, 0.16, 16]} /></mesh>
            </group>

            {/* Shot #16a ONLY: 2 stationary infected cleanly separated in X and Z (with soft blurred contact blobs!) */}
            {t >= S.s16a_cross_sec && t < S.act2_end && (
              <>
                <group position={[-0.78, 0.12, -0.22]}>
                  <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.72, 0.36]} /></mesh>
                  <mesh position={[0, 0.62, 0]} material={cards.infected[0].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.72, 1.20]} />
                  </mesh>
                </group>
                <group position={[0.08, 0.08, -0.06]}>
                  <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}><planeGeometry args={[0.70, 0.35]} /></mesh>
                  <mesh position={[0, 0.60, 0]} material={cards.infected[1].mat} onUpdate={(m) => m.layers.set(NOINK)}>
                    <planeGeometry args={[0.70, 1.16]} />
                  </mesh>
                </group>
              </>
            )}

            {/* Shot #29c & #37: 3 zombies huddled closely right beside the mushroom vent pipe listening (soft blurred contact blobs!) */}
            {isCrossListen29c && (
              <>
                {[
                  { pos: [-1.42, 0.08, -0.14] as [number, number, number], idx: 2, s: [0.68, 1.14] as [number, number] },
                  { pos: [-0.94, 0.10, -0.22] as [number, number, number], idx: 0, s: [0.72, 1.20] as [number, number] },
                  { pos: [-0.52, 0.08, -0.04] as [number, number, number], idx: 1, s: [0.70, 1.16] as [number, number] },
                ].map((z) => (
                  <group key={z.idx} position={z.pos}>
                    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                      <planeGeometry args={[0.68, 0.34]} />
                    </mesh>
                    <mesh
                      position={[0, z.s[1] * 0.5, 0]}
                      material={cards.infected[z.idx].mat}
                      onUpdate={(m) => m.layers.set(NOINK)}
                    >
                      <planeGeometry args={z.s} />
                    </mesh>
                  </group>
                ))}
              </>
            )}
          </group>

          {/* ---- SUBTERRANEAN EARTH CUTAWAY (4 cleanly framed slabs around bunker cavity — ZERO Z-fighting inside bunker!) ---- */}
          {/* Bunker outer frame in world space: x in [-0.84, +1.88], y in [-1.76, +0.40] */}
          <mesh position={[-2.12, -0.85, -0.54]} material={mats.soilStrata}>
            <boxGeometry args={[2.56, 4.0, 0.90]} />
          </mesh>
          <mesh position={[2.64, -0.85, -0.54]} material={mats.soilStrata}>
            <boxGeometry args={[1.52, 4.0, 0.90]} />
          </mesh>
          <mesh position={[0.52, 0.775, -0.54]} material={mats.soilStrata}>
            <boxGeometry args={[2.72, 0.75, 0.90]} />
          </mesh>
          <mesh position={[0.52, -2.305, -0.54]} material={mats.soilStrata}>
            <boxGeometry args={[2.72, 1.09, 0.90]} />
          </mesh>
          <mesh position={[0, 1.15, -0.02]} material={mats.grassNight}>
            <boxGeometry args={[6.8, 0.14, 0.82]} />
          </mesh>

          {/* ---- CONTINUOUS HORIZONTAL STEEL VENTILATION CONDUIT + ANIMATED AIRFLOW DOTS ---- */}
          <mesh position={[-1.42, 0.85, 0.16]} material={mats.ventSteel}><cylinderGeometry args={[0.095, 0.095, 0.65, 14]} /></mesh>
          <mesh position={[-0.38, 0.56, 0.16]} rotation={[0, 0, Math.PI / 2]} material={mats.ventSteel}>
            <cylinderGeometry args={[0.095, 0.095, 2.18, 14]} />
          </mesh>
          <mesh position={[0.66, 0.12, 0.16]} material={mats.ventSteel}><cylinderGeometry args={[0.095, 0.095, 0.95, 14]} /></mesh>

          {t >= S.s11_vent_ext && t < S.s12_hand_crank &&
            Array.from({ length: 6 }, (_, i) => {
              const u = (t * 0.72 + i / 6) % 1;
              const px = lerp(-1.35, 0.62, u);
              return (
                <mesh key={i} position={[px, 0.56, 0.27]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <sphereGeometry args={[0.045, 10, 10]} />
                  <meshBasicMaterial color="#c8e8ff" />
                </mesh>
              );
            })}

          {/* Shot #29c ONLY: Subtle translucent acoustic sound rings traveling UP the pipe while Hero is cranking! */}
          {t >= S.s29c_cross_listen && t < S.s30_zombie_ear_cu &&
            Array.from({ length: 3 }, (_, i) => {
              const u = (t * 0.85 + i / 3) % 1;
              const r = 0.12 + u * 0.52;
              return (
                <mesh
                  key={i}
                  position={[-1.42, 1.88 + u * 0.22, 0.28]}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <ringGeometry args={[r, r + 0.025, 28]} />
                  <meshBasicMaterial color="#9ad6ff" transparent opacity={(1 - u) * 0.45} side={THREE.DoubleSide} />
                </mesh>
              );
            })}

          {/* ---- DEEP RECESSED, BRIGHTLY LIT & FULLY STOCKED 3D UNDERGROUND BUNKER ROOM (ZERO coplanar Z-fighting!) ---- */}
          <group position={[0.52, -0.68, -0.06]}>
            {/* Warm golden-amber tungsten bunker bulbs matching thumbnail palette! */}
            <pointLight position={[-0.35, 0.62, 0.55]} intensity={2.15} distance={3.8} decay={2} color="#ffb342" />
            <pointLight position={[0.62, 0.45, 0.65]} intensity={2.45} distance={3.8} decay={2} color="#ffbf59" />

            {/* Outer concrete cross-section frame (non-overlapping corners + 2.5cm clearance outside interior planes!) */}
            <mesh position={[0, 1.00, 0.24]} material={mats.steelDark}><boxGeometry args={[2.72, 0.16, 0.64]} /></mesh>
            <mesh position={[0, -1.00, 0.24]} material={mats.steelDark}><boxGeometry args={[2.72, 0.16, 0.64]} /></mesh>
            <mesh position={[-1.28, 0, 0.24]} material={mats.steelDark}><boxGeometry args={[0.16, 1.84, 0.64]} /></mesh>
            <mesh position={[1.28, 0, 0.24]} material={mats.steelDark}><boxGeometry args={[0.16, 1.84, 0.64]} /></mesh>

            {/* True recessed 3D interior walls, floor & ceiling (cleanly inset 2.5cm inside frame — zero coplanar overlap!) */}
            <mesh position={[0, 0, -0.45]} material={mats.bunkerWall} receiveShadow><planeGeometry args={[2.35, 1.80]} /></mesh>
            <mesh position={[-1.175, 0, 0.02]} rotation={[0, Math.PI / 2, 0]} material={mats.bunkerWall}><planeGeometry args={[0.94, 1.80]} /></mesh>
            <mesh position={[1.175, 0, 0.02]} rotation={[0, -Math.PI / 2, 0]} material={mats.bunkerWall}><planeGeometry args={[0.94, 1.80]} /></mesh>
            <mesh position={[0, -0.895, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={mats.bunkerFloor}><planeGeometry args={[2.35, 0.94]} /></mesh>
            <mesh position={[0, 0.895, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={mats.bunkerCeiling}><planeGeometry args={[2.35, 0.94]} /></mesh>

            {/* Dual overhead warm tungsten lamps */}
            {[-0.45, 0.52].map((lx, i) => (
              <group key={i} position={[lx, 0.78, 0.04]}>
                <mesh material={mats.bulbGlow} onUpdate={(m) => m.layers.set(NOINK)}>
                  <sphereGeometry args={[0.055, 12, 12]} />
                </mesh>
                <sprite scale={[0.68, 0.68, 1]} onUpdate={(m) => m.layers.set(NOINK)}>
                  <spriteMaterial map={pbr.glowWarm} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.55} />
                </sprite>
              </group>
            ))}

            {/* FULL 4-TIER WALL-TO-WALL STEEL STORAGE RACK (beveled yellow crates + 2 rows red cans + beveled blue water jugs!) */}
            <group position={[0.18, 0, -0.14]}>
              {/* Vertical rack uprights */}
              {[-0.86, -0.22, 0.42, 0.96].map((rx, i) => (
                <mesh key={i} position={[rx, -0.05, 0]} material={mats.shelfMetal}>
                  <BeveledBox args={[0.045, 1.66, 0.32]} radius={0.008} />
                </mesh>
              ))}
              {/* 4 Horizontal steel shelf decks */}
              {[-0.78, -0.24, 0.16, 0.54].map((sy, i) => (
                <mesh key={i} position={[0.05, sy, 0]} material={mats.shelfMetal}>
                  <BeveledBox args={[1.90, 0.04, 0.34]} radius={0.008} />
                </mesh>
              ))}

              {/* TOP SHELF: 6 Bright Yellow Supply Crates (beveled!) */}
              {[-0.72, -0.44, -0.16, 0.12, 0.40, 0.68].map((bx, i) => (
                <mesh key={`c-${i}`} position={[bx, 0.67, 0.02]} material={mats.crateYellow} castShadow>
                  <BeveledBox args={[0.23, 0.21, 0.22]} radius={0.024} />
                </mesh>
              ))}

              {/* SHELF 2 & 3: 2 Full Rows of Gleaming Red Food Cans (16 cans!) */}
              {[0.28, -0.12].map((ry, rIdx) =>
                [-0.74, -0.54, -0.34, -0.14, 0.06, 0.26, 0.46, 0.66, 0.84].map((cx, cIdx) => (
                  <group key={`can-${rIdx}-${cIdx}`} position={[cx, ry, 0.04]}>
                    <mesh material={mats.canRed}><cylinderGeometry args={[0.068, 0.068, 0.18, 12]} /></mesh>
                    <mesh position={[0, 0.092, 0]} material={mats.canLid}><cylinderGeometry args={[0.070, 0.070, 0.012, 12]} /></mesh>
                  </group>
                ))
              )}

              {/* BOTTOM SHELF: Full Row of Bright Cobalt-Blue 20L Water Canisters (beveled molded jugs!) */}
              {[-0.68, -0.38, -0.08, 0.22, 0.52, 0.82].map((jx, i) => (
                <group key={`jug-${i}`} position={[jx, -0.52, 0.04]}>
                  <mesh material={mats.waterBlue}><BeveledBox args={[0.24, 0.44, 0.24]} radius={0.036} /></mesh>
                  <mesh position={[0.06, 0.24, 0.03]} material={mats.waterCap}><cylinderGeometry args={[0.032, 0.032, 0.045, 10]} /></mesh>
                </group>
              ))}

              {/* Crisp German Signage Placards (VORRAT · 60 TAGE & WASSER · 400 L) */}
              <mesh position={[0.36, 0.16, 0.19]} material={mats.foodSign}><boxGeometry args={[0.88, 0.19, 0.02]} /></mesh>
              <mesh position={[0.36, -0.25, 0.19]} material={mats.waterSign}><boxGeometry args={[0.84, 0.18, 0.02]} /></mesh>
            </group>

            {/* Mini Green Air Filter Blower on far-left wall of bunker cavity */}
            <mesh position={[-0.95, -0.22, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={mats.filterGreen}>
              <cylinderGeometry args={[0.22, 0.22, 0.16, 18]} />
            </mesh>

            {/* Hero inside the brightly lit, fully stocked bunker (0-3s hook cutaway + Act 2 #16a + Act 4 #29c + Finale #37!) */}
            {(isHookCutaway || t >= S.s16a_cross_sec) && (
              <>
                <mesh position={[-0.52, -0.885, 0.14]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadowMat} onUpdate={(m) => m.layers.set(NOINK)}>
                  <planeGeometry args={[0.72, 0.36]} />
                </mesh>
                <mesh
                  position={[-0.52, -0.24, 0.18]}
                  material={t >= S.s37_final_pullback ? cards.heroTired.mat : cards.hero.mat}
                  onUpdate={(m) => m.layers.set(NOINK)}
                >
                  <planeGeometry args={[0.74, 1.24]} />
                </mesh>
              </>
            )}
          </group>
        </>
      )}

      <PostStack
        focus={dofFocus}
        cInf={dofCInf}
        ink={{ widthNear: isDayYard ? 2.8 : 2.3, widthFar: 1.3, strength: isDayYard ? 0.74 : 0.66 }}
        bloomIntensity={world === "living_room_tv" ? 0.45 : isDayYard ? 0.28 : 0.35}
        grade={
          isDayYard
            ? "day"
            : world === "bunker_interior" || world === "bunker_hatch" || (world === "bunker_desk" && !isColdShock && !isPipeDarkMood)
            ? "golden"
            : "thriller"
        }
        chromaticAberration={0.0014}
        filmGrain={0.018}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep03BunkerFalle: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const cctvHud = getCctvHudState(t);

  // Move captions to top safe-zone on macro prop / signage / cutaway / archive scrub bar shots so ZERO text overlaps 3D props!
  const subTop =
    (t >= S.s03b_tv_alarm && t < S.s04_empty_yard) ||
    (t >= S.s06_three_locks && t < S.s09_generator) ||
    (t >= S.s10_gen_sign && t < S.act1_end) ||
    (t >= S.s16a_cross_sec && t < S.s16b_roam_pipe) ||
    (t >= S.s23_archive_cu && t < S.s24_blood_shock) ||
    (t >= S.s25_frozen_reveal && t < S.s26a_filter_tense) ||
    (t >= S.s29c_cross_listen && t < S.s30_zombie_ear_cu);

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <Audio src={staticFile("episodes/ep03-bunker-falle/mix.wav")} />

      <ThreeCanvas
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.15,
        }}
        camera={{ fov: 44, near: 0.2, far: 140 }}
      >
        <Ep03World />
      </ThreeCanvas>

      {cctvHud && <CctvHudOverlay {...cctvHud} />}
      <Ep03HudOverlays
        t={t}
        glitchTimes={[S.s21b_yesterday, S.s21b_two_days, S.s21b_seven_days]}
        dilemmaStart={B3.final_question + 0.55}
      />
      {subtitles ? (
        <Subtitles words={WORDS} position={subTop ? "top" : "bottom"} />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
