import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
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
import type { DrawCharOpts, ModernExpr } from "../../engine/modernChar";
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
  beatSigh,
  beatStartle,
  composeCharMotion,
  eyeSaccade,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep22-ein-dollar-zu-viel/voice/words.json";
import { ARENA_CAST } from "./cast";
import {
  activeShot22,
  B22,
  createEp22Screens,
  isSubTop22,
  paintScoreboard,
  paintTerminal,
  shotProgress22,
  type ScoreboardState,
  type ShotKey22,
  type TerminalState,
} from "./screens";
import {
  CircularArenaSet,
  MacroTerminalStage,
  STATIONS,
  useArenaMaterials,
  type ArenaMoodTheme,
} from "./ArenaWorld";

export const EP22_FRAMES = B22.total_frames;
const WORDS = wordsData as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/** Helper to place a camera relative to a station (looking inward/obliquely at player + station plaque). */
function stationCam(
  stationIdx: number,
  dist: number,
  sideOffset: number,
  yCam: number,
  yLook: number,
  fov: number,
  lookSideMul = 0.08,
): CamPose {
  const st = STATIONS[stationIdx];
  const [cx, , cz] = st.charPos;
  const inX = -Math.sin(st.angleRad);
  const inZ = -Math.cos(st.angleRad);
  const rtX = Math.cos(st.angleRad);
  const rtZ = -Math.sin(st.angleRad);
  return {
    pos: [cx + inX * dist + rtX * sideOffset, yCam, cz + inZ * dist + rtZ * sideOffset],
    look: [cx + rtX * sideOffset * lookSideMul, yLook, cz + rtZ * sideOffset * lookSideMul],
    fov,
  };
}

/** Helper to place a camera over the dedicated Macro Terminal Studio stage at X = 24 (console raised to y = 1.48). */
function macroCam(
  dist: number,
  sideX: number,
  roll: number,
  fov = 42,
  targetOffY = -0.04,
): CamPose {
  // Normal of tilted console (rotation.x = +0.52) is (0, cos(0.52), sin(0.52)) = (0, 0.8678, 0.4969)
  return {
    pos: [24 + sideX, 1.48 + dist * 0.8678, dist * 0.4969],
    look: [24 + sideX * 0.06, 1.48 + targetOffY, 0.02],
    fov,
    roll,
  };
}

/** Helper to frame the North Scoreboard Monolith (center y=3.65, z=-6.91) cleanly BELOW top subtitles! */
function boardCam(zDist: number, fov = 38): CamPose {
  return {
    pos: [0, 4.35, -6.91 + zDist],
    look: [0, 4.35, -6.91],
    fov,
  };
}

function getGameState(shot: ShotKey22, p: number): {
  board: ScoreboardState;
  macro: TerminalState;
  podiumMini: TerminalState;
  moodTheme: ArenaMoodTheme;
  klausMood: KlausMood;
} {
  const base100 = [100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const s500 = [100000, 500000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const s590 = [100000, 590000, 10000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const s2300 = [1000000, 590000, 10000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const s1810 = [1000000, 100000, 10000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const s1000001 = [100000, 100001, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000];
  const lockedEight = [3, 4, 5, 6, 7, 8, 9, 10];

  let moodTheme: ArenaMoodTheme = "cool";
  let klausMood: KlausMood = "cold_shock";

  // Default scoreboard
  let board: ScoreboardState = {
    mode: "roster",
    timerText: "02:59",
    total: 1000000,
    overLimit: false,
    amounts: base100,
  };

  // Default macro & mini podium screen
  let macro: TerminalState = {
    stationLabel: "TERMINAL 01",
    subHeader: "DEIN BETRAG",
    amountText: "$100.000",
    amountColor: "#ffffff",
    pillText: "LIMIT OK",
    pillRed: false,
  };

  if (shot === "s01") {
    const tapped = p > 0.36;
    moodTheme = tapped ? "red" : "cool";
    klausMood = tapped ? "warm_bunker" : "cold_shock";
    board = { mode: "roster", timerText: "03:00", total: tapped ? 1000001 : 1000000, overLimit: tapped, amounts: tapped ? s1000001 : base100 };
    macro = {
      stationLabel: "TERMINAL 01",
      subHeader: "REGEL · GESAMTSUMME",
      amountText: tapped ? "$1.000.001" : "$1.000.000",
      amountColor: tapped ? "#ff3844" : "#eef4ff",
      pillText: tapped ? "LIMIT ÜBERSCHRITTEN" : "LIMIT OK",
      pillRed: tapped,
      activeKey: "+1",
      keyPressed: p > 0.22 && p < 0.62 ? Math.sin(((p - 0.22) / 0.40) * Math.PI) : 0,
      showPaw: true,
      pawTargetKey: "+1",
      pawPress: p < 0.42 ? CAM_CURVES.rushIn(clamp01(p / 0.36)) : 1 - clamp01((p - 0.56) / 0.32) * 0.45,
    };
  } else if (shot === "s02") {
    moodTheme = "cool";
    klausMood = "cold_shock";
    board = { mode: "roster", timerText: p > 0.5 ? "02:58" : "02:59", total: 1000000, overLimit: false, amounts: base100 };
  } else if (shot === "s03") {
    const crossed = p > 0.56;
    moodTheme = crossed ? "red" : "emerald";
    klausMood = crossed ? "warm_bunker" : "cold_shock";
    board = {
      mode: "rule",
      timerText: "02:56",
      total: crossed ? 1000001 : 850000,
      overLimit: crossed,
      amounts: base100,
      ruleProgress: CAM_CURVES.heavy(p),
    };
  } else if (shot === "s04") {
    moodTheme = "red";
    klausMood = "warm_bunker";
    board = { mode: "roster", timerText: "02:54", total: 1000001, overLimit: true, amounts: s1000001, highlightRows: [2], highlightColor: "red" };
  } else if (shot === "s05") {
    moodTheme = "cool";
    klausMood = "cold_shock";
    board = { mode: "roster", timerText: "02:53", total: 1000000, overLimit: false, amounts: base100 };
  } else if (shot === "s06" || shot === "s07") {
    moodTheme = "gold";
    klausMood = "golden_miracle";
    board = {
      mode: "proposal",
      timerText: "02:52",
      total: 1000000,
      overLimit: false,
      amounts: base100,
      proposalCount: shot === "s06" ? Math.min(10, Math.floor(p * 12) + 1) : 10,
    };
  } else if (shot === "s08") {
    moodTheme = "red";
    klausMood = "warm_bunker";
    board = { mode: "roster", timerText: "02:50", total: 1000000, overLimit: false, amounts: base100 };
  } else if (shot === "s09") {
    const done = p > 0.45;
    moodTheme = done ? "red" : "gold";
    klausMood = "warm_bunker";
    board = { mode: "roster", timerText: "02:49", total: done ? 1400000 : 1000000, overLimit: done, amounts: done ? s500 : base100 };
    macro = {
      stationLabel: "TERMINAL 02",
      subHeader: "DEIN BETRAG",
      amountText: p > 0.24 ? "$500.000" : "$100.000",
      amountColor: done ? "#ff424e" : "#ffd94a",
      pillText: done ? "LIMIT ÜBERSCHRITTEN" : "LIMIT OK",
      pillRed: done,
      activeKey: p > 0.36 ? "OK" : "5",
      keyPressed: p > 0.44 && p < 0.78 ? Math.sin(((p - 0.44) / 0.34) * Math.PI) : p > 0.16 && p < 0.34 ? 0.7 : 0,
      showPaw: true,
      pawTargetKey: p > 0.35 ? "OK" : "5",
      pawPress: p > 0.35 ? CAM_CURVES.rushIn(clamp01((p - 0.35) / 0.24)) : CAM_CURVES.rushIn(clamp01(p / 0.24)),
    };
  } else if (shot === "s10" || shot === "s11" || shot === "s12") {
    moodTheme = "red";
    klausMood = "warm_bunker";
    board = {
      mode: "roster",
      timerText: shot === "s10" ? "02:49" : "02:46",
      total: 1400000,
      overLimit: true,
      amounts: s500,
      highlightRows: [2],
      highlightColor: "red",
    };
  } else if (shot === "s13") {
    const done = p > 0.50;
    moodTheme = "red";
    klausMood = "cold_shock";
    board = { mode: "roster", timerText: "02:43", total: 1310000, overLimit: true, amounts: [100000, 500000, 10000, 100000, 100000, 100000, 100000, 100000, 100000, 100000] };
    macro = {
      stationLabel: "TERMINAL 03",
      subHeader: "DEIN BETRAG",
      amountText: p > 0.28 ? "$10.000" : "$100.000",
      amountColor: p > 0.28 ? "#ffd94a" : "#ffffff",
      pillText: "LIMIT ÜBERSCHRITTEN",
      pillRed: true,
      activeKey: p > 0.42 ? "OK" : "1",
      keyPressed: p > 0.48 && p < 0.80 ? Math.sin(((p - 0.48) / 0.32) * Math.PI) : 0,
      showPaw: true,
      pawTargetKey: p > 0.42 ? "OK" : "1",
      pawPress: p > 0.42 ? CAM_CURVES.rushIn(clamp01((p - 0.42) / 0.22)) : CAM_CURVES.rushIn(clamp01(p / 0.28)),
    };
  } else if (shot === "s14" || shot === "s15") {
    moodTheme = "red";
    klausMood = shot === "s14" ? "cold_shock" : "warm_bunker";
    board = {
      mode: "roster",
      timerText: "02:41",
      total: 1310000,
      overLimit: true,
      amounts: [100000, 500000, 10000, 100000, 100000, 100000, 100000, 100000, 100000, 100000],
      highlightRows: [3],
      highlightColor: "gold",
    };
  } else if (shot === "s16") {
    const done = p > 0.46;
    moodTheme = "red";
    klausMood = "warm_bunker";
    board = { mode: "roster", timerText: "02:39", total: 1400000, overLimit: true, amounts: s590, highlightRows: [2], highlightColor: "red" };
    macro = {
      stationLabel: "TERMINAL 02",
      subHeader: "DEIN BETRAG",
      amountText: p > 0.26 ? "$590.000" : "$500.000",
      amountColor: done ? "#ff3844" : "#ffd94a",
      pillText: "LIMIT ÜBERSCHRITTEN",
      pillRed: true,
      activeKey: p > 0.40 ? "OK" : "9",
      keyPressed: p > 0.46 && p < 0.82 ? Math.sin(((p - 0.46) / 0.36) * Math.PI) : 0,
      showPaw: true,
      pawTargetKey: p > 0.40 ? "OK" : "9",
      pawPress: p > 0.40 ? CAM_CURVES.rushIn(clamp01((p - 0.40) / 0.20)) : CAM_CURVES.rushIn(clamp01(p / 0.24)),
    };
  } else if (
    shot === "s17" || shot === "s18" || shot === "s19" ||
    shot === "s20" || shot === "s21" || shot === "s22" || shot === "s23"
  ) {
    moodTheme = "red";
    klausMood = shot === "s19" || shot === "s23" ? "cold_shock" : "warm_bunker";
    board = {
      mode: "roster",
      timerText: shot === "s17" ? "02:39" : shot === "s20" ? "02:35" : "02:32",
      total: 1400000,
      overLimit: true,
      amounts: s590,
      highlightRows: [2],
      highlightColor: "red",
    };
  } else if (shot === "s24") {
    const slammed = p > 0.48;
    moodTheme = "red";
    klausMood = slammed ? "warm_bunker" : "cold_shock";
    board = { mode: "roster", timerText: "02:29", total: slammed ? 2300000 : 1400000, overLimit: true, amounts: slammed ? s2300 : s590, highlightRows: [1], highlightColor: "red" };
    macro = {
      stationLabel: "TERMINAL 01",
      subHeader: "DEIN BETRAG",
      amountText: p > 0.26 ? "$1.000.000" : "$100.000",
      amountColor: slammed ? "#ff3642" : "#ffffff",
      pillText: "LIMIT ÜBERSCHRITTEN",
      pillRed: true,
      activeKey: p > 0.42 ? "OK" : "1",
      keyPressed: p > 0.48 && p < 0.84 ? Math.sin(((p - 0.48) / 0.36) * Math.PI) : 0,
      showPaw: true,
      pawTargetKey: p > 0.42 ? "OK" : "1",
      pawPress: p > 0.42 ? CAM_CURVES.rushIn(clamp01((p - 0.42) / 0.16)) : CAM_CURVES.rushIn(clamp01(p / 0.24)),
    };
  } else if (
    shot === "s25" || shot === "s26" || shot === "s27" || shot === "s28" ||
    shot === "s29" || shot === "s30" || shot === "s31" || shot === "s32" || shot === "s33"
  ) {
    moodTheme = "red";
    klausMood = shot === "s28" ? "cold_shock" : "warm_bunker";
    board = {
      mode: "roster",
      timerText: shot === "s25" ? "02:29" : shot === "s29" ? "02:24" : "02:19",
      total: 2300000,
      overLimit: true,
      amounts: s2300,
      highlightRows: [1],
      highlightColor: "gold",
    };
  } else if (shot === "s34") {
    // Dramatic color flip: first 32% shows $1.810.000 RED (02 backed down), then SNAPS EMERALD GREEN $1.000.000!
    const green = p > 0.32;
    moodTheme = green ? "emerald" : "red";
    klausMood = green ? "day_yard" : "warm_bunker";
    board = {
      mode: "roster",
      timerText: green ? "02:16" : "02:17",
      total: green ? 1000000 : 1810000,
      overLimit: !green,
      amounts: green ? base100 : s1810,
      highlightRows: green ? [1, 2, 3] : [2],
      highlightColor: green ? "green" : "gold",
    };
  } else if (shot === "s35") {
    // Emerald relief — 8 others lock their terminals one by one (03..10)!
    moodTheme = "emerald";
    klausMood = "day_yard";
    const lockCount = Math.min(8, Math.floor(p * 11));
    board = {
      mode: "roster",
      timerText: "02:12",
      total: 1000000,
      overLimit: false,
      amounts: base100,
      lockedRows: lockedEight.slice(0, lockCount),
    };
  } else if (shot === "s36") {
    // Extreme macro red timer 00:09 -> 00:08 over emerald $1,000,000!
    moodTheme = "emerald";
    klausMood = "cold_shock";
    board = {
      mode: "timer_macro",
      timerText: p > 0.62 ? "00:08" : "00:09",
      timerRed: true,
      total: 1000000,
      overLimit: false,
      amounts: base100,
      lockedRows: lockedEight,
    };
  } else if (shot === "s37") {
    moodTheme = "cool";
    klausMood = "pipe_dark";
    board = {
      mode: "roster",
      timerText: "00:08",
      timerRed: true,
      total: 1000000,
      overLimit: false,
      amounts: base100,
      lockedRows: lockedEight,
    };
  } else if (shot === "s38") {
    // The +$1 betrayal on Terminal 02!
    const plusTapped = p > 0.36;
    const okTapped = p > 0.68;
    moodTheme = okTapped ? "red" : "emerald";
    klausMood = okTapped ? "warm_bunker" : "cold_shock";
    board = {
      mode: "roster",
      timerText: "00:07",
      timerRed: true,
      total: okTapped ? 1000001 : 1000000,
      overLimit: okTapped,
      amounts: okTapped ? s1000001 : base100,
      lockedRows: lockedEight,
    };
    macro = {
      stationLabel: "TERMINAL 02",
      subHeader: "DEIN BETRAG",
      amountText: plusTapped ? "$100.001" : "$100.000",
      amountColor: okTapped ? "#ff3844" : plusTapped ? "#ffd94a" : "#ffffff",
      pillText: okTapped ? "LIMIT ÜBERSCHRITTEN" : "LIMIT OK",
      pillRed: okTapped,
      activeKey: p > 0.56 ? "OK" : "+1",
      keyPressed:
        p > 0.34 && p < 0.52
          ? Math.sin(((p - 0.34) / 0.18) * Math.PI)
          : p > 0.66 && p < 0.90
            ? Math.sin(((p - 0.66) / 0.24) * Math.PI)
            : 0,
      showPaw: true,
      pawTargetKey: p > 0.56 ? "OK" : "+1",
      pawPress:
        p > 0.56
          ? CAM_CURVES.rushIn(clamp01((p - 0.56) / 0.16))
          : CAM_CURVES.rushIn(clamp01(p / 0.34)),
    };
  } else if (shot === "s44") {
    // Extreme macro blazing red timer 00:03 over BLOOD-RED $1.000.001!
    moodTheme = "red";
    klausMood = "warm_bunker";
    board = {
      mode: "timer_macro",
      timerText: "00:03",
      timerRed: true,
      total: 1000001,
      overLimit: true,
      amounts: s1000001,
      lockedRows: lockedEight,
    };
  } else if (shot === "s45") {
    // Terminal 01 dilemma: WENN DU NACHGIBST: $99.999 — paw trembling above -1!
    moodTheme = "red";
    klausMood = "cold_shock";
    board = {
      mode: "roster",
      timerText: "00:03",
      timerRed: true,
      total: 1000001,
      overLimit: true,
      amounts: s1000001,
      highlightRows: [2],
      highlightColor: "red",
      lockedRows: lockedEight,
    };
    macro = {
      stationLabel: "TERMINAL 01",
      subHeader: "DEIN BETRAG",
      amountText: "$100.000",
      amountColor: "#ffffff",
      pillText: "LIMIT ÜBERSCHRITTEN",
      pillRed: true,
      warningBanner: "WENN DU NACHGIBST: $99.999",
      activeKey: "-1",
      keyPressed: 0.22 + 0.15 * Math.sin(p * Math.PI * 6),
      showPaw: true,
      pawTargetKey: "-1",
      pawPress: 0.62 + 0.10 * Math.sin(p * Math.PI * 5),
      pawTremble: Math.sin(p * 42) * 7.5,
    };
  } else {
    // s39..s43, s46..s50: Blood-red $1.000.001 climax!
    moodTheme = "red";
    klausMood =
      shot === "s42" || shot === "s46" || shot === "s50"
        ? "cold_shock"
        : "warm_bunker";
    const tStr =
      shot === "s39" || shot === "s40"
        ? "00:07"
        : shot === "s41" || shot === "s42"
          ? "00:06"
          : shot === "s43"
            ? "00:04"
            : "00:03";
    board = {
      mode: "roster",
      timerText: tStr,
      timerRed: true,
      total: 1000001,
      overLimit: true,
      amounts: s1000001,
      highlightRows: [2],
      highlightColor: "red",
      lockedRows: lockedEight,
    };
  }

  // Mini screen texture mirrored on all 10 arena podium tops
  const podiumMini: TerminalState = {
    stationLabel: "ARENA TERMINAL",
    subHeader: board.overLimit ? "LIMIT ÜBERSCHRITTEN" : "IM LIMIT",
    amountText: board.overLimit ? "$1.000.001" : "$100.000",
    amountColor: board.overLimit ? "#ff404c" : moodTheme === "gold" ? "#ffd94a" : "#34e878",
    pillText: board.overLimit ? "ROT" : "OK",
    pillRed: board.overLimit,
  };

  return { board, macro, podiumMini, moodTheme, klausMood };
}

function addHandheld(base: CamPose, t: number, amp = 0.018, freqScale = 1.6): CamPose {
  const [hx, hy, hz] = handheld(t, amp, freqScale);
  return {
    ...base,
    pos: [base.pos[0] + hx, base.pos[1] + hy, base.pos[2] + hz],
  };
}

/**
 * Oblique foreground-to-midground chord two-shot camera helper.
 * Places the camera along the chord extension behind `fgIdx` looking toward `mgIdx` so BOTH
 * characters stay framed simultaneously inside the narrow 9:16 portrait view (ZERO empty-wall pans!).
 */
function twoShotChordCam(
  fgIdx: number,
  mgIdx: number,
  backDist: number,
  sideNudge: number,
  yCam: number,
  yLook: number,
  fov: number,
): CamPose {
  const fg = STATIONS[fgIdx].charPos;
  const mg = STATIONS[mgIdx].charPos;
  const dx = mg[0] - fg[0];
  const dz = mg[2] - fg[2];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const rx = -uz;
  const rz = ux;
  return {
    pos: [fg[0] - ux * backDist + rx * sideNudge, yCam, fg[2] - uz * backDist + rz * sideNudge],
    look: [mg[0] - rx * (sideNudge * 0.22), yLook, mg[2] - rz * (sideNudge * 0.22)],
    fov,
  };
}

function getCameraPose(shot: ShotKey22, p: number, t: number): CamPose {
  const ease = CAM_CURVES.drift(p);
  const s1 = STATIONS[0]; // #01 Lukas
  const s2 = STATIONS[1]; // #02 Viktor
  const s3 = STATIONS[2]; // #03 Clara
  const s4 = STATIONS[3]; // #04 Laura
  const s5 = STATIONS[4]; // #05 Dr. Weber
  const s6 = STATIONS[5]; // #06 Tobias
  const s7 = STATIONS[6]; // #07 Jonas
  const s8 = STATIONS[7]; // #08 Hannah

  switch (shot) {
    // === ACT 1 ===
    case "s01":
      return macroCam(lerp(3.55, 3.22, ease), lerp(-0.36, -0.18, ease), -0.10, 41);
    case "s02": {
      // High-corner sweeping crane orbit over circular 10-podium arena + towering scoreboard
      const ang = lerp(-0.38, 0.36, ease);
      const rad = lerp(6.8, 6.2, ease);
      return {
        pos: [Math.sin(ang) * rad, lerp(6.2, 5.4, ease), Math.cos(ang) * rad + 0.5],
        look: [0, 1.35, -1.6],
        fov: 46,
      };
    }
    case "s03":
      return boardCam(lerp(11.3, 10.6, ease), 38);
    case "s04":
      // Oblique foreground-to-midground two-shot: #06 (orange parka, FG left) & #07 (white coat, MG right)!
      return {
        pos: [lerp(-3.28, -3.05, ease), 1.48, lerp(-3.42, -3.55, ease)],
        look: [lerp(0.10, 0.25, ease), 1.34, -4.12],
        fov: 40,
      };
    case "s05":
      return stationCam(0, lerp(2.75, 2.52, ease), -0.32, 1.48, 1.24, 34);
    case "s06":
      return boardCam(lerp(11.2, 10.5, ease), 38);
    case "s07":
      // Chord-locked oblique two-shot: #03 Clara (FG left) & #01 Lukas (MG right) both nodding happily — ZERO empty gap!
      return twoShotChordCam(2, 0, lerp(2.15, 1.90, ease), -0.46, 1.50, 1.38, 40);

    // === ACT 2 ===
    case "s08":
      return stationCam(1, lerp(2.65, 2.38, ease), 0.36, 1.46, 1.38, 33);
    case "s09":
      return macroCam(lerp(3.52, 3.25, ease), lerp(0.32, 0.14, ease), 0.09, 41);
    case "s10":
      return boardCam(lerp(11.1, 10.5, ease), 38);
    case "s11":
      return stationCam(1, lerp(2.60, 2.35, ease), -0.24, 1.42, 1.38, 33);
    case "s12":
      return stationCam(2, lerp(2.68, 2.42, ease), 0.34, 1.48, 1.35, 34);
    case "s13":
      return macroCam(lerp(3.54, 3.28, ease), lerp(-0.30, -0.14, ease), -0.08, 41);
    case "s14":
      // OTS past #03 Clara's shoulder toward worried #01 Lukas
      return {
        pos: [s3.charPos[0] - 0.65, 1.56, s3.charPos[2] - 0.95],
        look: [lerp(s1.charPos[0] - 0.35, s1.charPos[0], ease), 1.38, s1.charPos[2]],
        fov: 38,
      };
    case "s15":
      return stationCam(1, lerp(2.58, 2.26, ease), 0.22, 1.36, 1.42, 32);
    case "s16":
      return macroCam(lerp(3.50, 3.22, ease), lerp(0.34, 0.16, ease), 0.10, 41);
    case "s17":
      return boardCam(lerp(11.1, 10.5, ease), 38);
    case "s18":
      return stationCam(1, lerp(2.38, 2.18, ease), -0.26, 1.50, 1.46, 31);
    case "s19":
      return stationCam(0, lerp(2.55, 2.32, ease), 0.34, 1.46, 1.38, 33);
    case "s20":
      // Chord-locked oblique crowd arguing: #07 Jonas (FG right) & #08 Hannah + #09 Katrin (MG center-left) — ZERO empty gap!
      return twoShotChordCam(6, 7, lerp(2.12, 1.84, ease), 0.44, 1.52, 1.40, 42);
    case "s21":
      // Chord-locked oblique crowd yelling: #05 Dr. Weber (FG left) & #04 Laura (MG center-right) — ZERO empty gap!
      return twoShotChordCam(4, 3, lerp(2.12, 1.84, ease), -0.44, 1.52, 1.40, 41);
    case "s22":
      // Chord-locked 3-layer confrontation: #04 Laura pointing (FG left) & #03 Clara -> #01 Lukas stone-faced (MG right)!
      return twoShotChordCam(3, 0, lerp(1.98, 1.72, ease), -0.50, 1.54, 1.40, 42);
    case "s23":
      // Razor-tight front CU #01 Lukas ice-cold decision
      return stationCam(0, lerp(2.32, 2.02, ease), 0.08, 1.50, 1.48, 30);

    // === ACT 3 ===
    case "s24": {
      const slamShake = p > 0.48 && p < 0.66 ? Math.sin(t * 72) * 0.045 : 0;
      const base = macroCam(lerp(3.52, 3.16, ease), lerp(-0.34, -0.14, ease), -0.09, 41);
      return { ...base, pos: [base.pos[0] + slamShake, base.pos[1] + slamShake * 0.6, base.pos[2]] };
    }
    case "s25":
      return boardCam(lerp(11.0, 10.4, ease), 38);
    case "s26":
      // Chord-locked oblique two-shot: #09 Katrin stunned (FG right) & #02 Viktor exploding in fury (MG center)!
      return twoShotChordCam(8, 1, lerp(2.12, 1.82, ease), 0.46, 1.50, 1.40, 40);
    case "s27": {
      // Furious screaming CU #02 Viktor with anger handheld tremor!
      const base = stationCam(1, lerp(2.32, 2.06, ease), -0.14, 1.46, 1.46, 30);
      return addHandheld(base, t, 0.022, 2.2);
    }
    case "s28":
      return stationCam(0, lerp(2.42, 2.18, ease), -0.22, 1.40, 1.46, 31);
    case "s29":
      // OTS behind #01 Lukas looking up at towering $2.300.000 scoreboard monolith (clean top-sub clearance)!
      return {
        pos: [s1.charPos[0] - 0.55, 1.62, s1.charPos[2] + 1.65],
        look: [lerp(-0.28, -0.08, ease), lerp(3.35, 3.65, ease), -6.5],
        fov: 44,
      };
    case "s30":
      // Chord-locked oblique realization arc: #05 Dr. Weber (FG left), #04 Laura & #03 Clara (MG right) — ZERO empty gap!
      return twoShotChordCam(4, 2, lerp(2.05, 1.80, ease), -0.48, 1.52, 1.40, 41);
    case "s31":
      // Chord-locked OTS behind #02 Viktor (FG right) facing angry crowd (#03 Clara, #04 Laura, #01 Lukas) shouting across!
      return twoShotChordCam(1, 2, lerp(1.68, 1.42, ease), 0.44, 1.56, 1.40, 42);
    case "s32":
      return stationCam(1, lerp(2.34, 2.16, ease), 0.72, 1.52, 1.46, 31);
    case "s33":
      return stationCam(1, lerp(2.58, 2.40, ease), -0.18, 1.82, 1.38, 33);
    case "s34":
      return boardCam(lerp(11.1, 10.5, ease), 38);

    // === ACT 4 ===
    case "s35": {
      // High-angle crane pullback over lush emerald-lit arena + green AUSGANG door
      const ang = lerp(0.18, -0.18, ease);
      return {
        pos: [Math.sin(ang) * 5.8, lerp(5.4, 6.4, ease), Math.cos(ang) * 5.8 + 0.8],
        look: [0, 1.1, -1.8],
        fov: 46,
      };
    }
    case "s36":
      // Extreme macro red countdown timer 00:09 -> 00:08!
      return {
        pos: [0, 4.05, lerp(1.65, 1.15, ease)],
        look: [0, 4.05, -6.91],
        fov: 35,
      };
    case "s37":
      return stationCam(1, lerp(2.44, 2.14, ease), 0.16, 1.56, 1.38, 31);
    case "s38":
      return macroCam(lerp(3.52, 3.18, ease), lerp(0.30, 0.12, ease), 0.08, 41);
    case "s39":
      return boardCam(lerp(10.9, 10.4, ease), 38);
    case "s40":
      // Quick horrified whip-cut on #03 Clara & #04 Laura
      return addHandheld(
        {
          pos: [lerp(-0.4, -0.65, ease), 1.56, lerp(1.15, 0.85, ease)],
          look: [s3.charPos[0], 1.42, s3.charPos[2]],
          fov: 36,
        },
        t,
        0.018,
        1.8,
      );
    case "s41":
      // ICONIC SHOT: #02 Viktor right-oblique foreground with giant blood-red $1.000.001 monolith behind him!
      return {
        pos: [4.55, 1.38, 4.65],
        look: [lerp(2.55, 2.35, ease), lerp(1.98, 2.08, ease), -0.55],
        fov: 38,
      };
    case "s42":
      return stationCam(0, lerp(2.38, 2.08, ease), -0.18, 1.48, 1.46, 31);

    // === ACT 5 ===
    case "s43":
      // Chord-locked OTS behind #01 Lukas (FG right) directly onto tearful pleading #03 Clara (dead-center MG) — ZERO empty wall!
      return twoShotChordCam(0, 2, lerp(1.75, 1.48, ease), 0.46, 1.48, 1.42, 38);
    case "s44":
      // Extreme macro blazing red 00:03 countdown!
      return addHandheld(
        {
          pos: [0, 4.05, lerp(1.55, 1.05, ease)],
          look: [0, 4.05, -6.91],
          fov: 34,
        },
        t,
        0.015,
        2.0,
      );
    case "s45":
      return macroCam(lerp(3.50, 3.20, ease), lerp(-0.26, -0.10, ease), -0.07, 41, -0.04);
    case "s46":
      return stationCam(0, lerp(2.22, 2.04, ease), 0.10, 1.50, 1.48, 30);
    case "s47":
      return stationCam(1, lerp(2.36, 2.08, ease), 0.22, 1.48, 1.46, 30);
    case "s48":
      return stationCam(2, lerp(2.32, 2.08, ease), -0.14, 1.48, 1.46, 30);
    case "s49":
      // High crane wide pullback: all 10 frozen beneath giant blood-red $1.000.001 monolith!
      return {
        pos: [0, lerp(5.8, 6.7, ease), lerp(5.6, 6.4, ease)],
        look: [0, 1.65, -2.3],
        fov: 47,
      };
    case "s50":
    default:
      // Iconic final portrait #01 Lukas with cyan sweat drop, station 01 plaque & vertical LED pillars!
      return stationCam(0, lerp(2.72, 2.38, ease), -0.14, 1.46, 1.24, 34);
  }
}

const Ep22Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const shot = activeShot22(t);
  const p = shotProgress22(t, shot);
  const isMacroShot =
    shot === "s01" || shot === "s09" || shot === "s13" ||
    shot === "s16" || shot === "s24" || shot === "s38" || shot === "s45";

  const mats = useArenaMaterials();
  const screens = useMemo(() => createEp22Screens(), []);
  const shadowMat = useMemo(() => {
    const tex = createContactShadowTexture();
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
  }, []);

  const cards = useMemo<LiveCharCard[]>(
    () => ARENA_CAST.map((cfg) => createLiveCharCard(cfg)),
    [],
  );

  useEffect(() => {
    return () => {
      mats.dispose();
      screens.dispose();
      shadowMat.map?.dispose();
      shadowMat.dispose();
      cards.forEach((c) => c.dispose());
    };
  }, [mats, screens, shadowMat, cards]);

  // Compute live game state + paint dynamic CanvasTextures synchronously
  const gs = getGameState(shot, p);
  paintScoreboard(screens, gs.board);
  paintTerminal(screens.macroCtx, screens.macroTex, 1024, 768, gs.macro);
  paintTerminal(screens.podiumCtx, screens.podiumTex, 512, 384, gs.podiumMini);

  // Sync Klaus painterly shader mood & bright Royal-Blue FogExp2 (ep05/ep10 viral game-show look!)
  const brightKlausMood: KlausMood =
    gs.moodTheme === "emerald"
      ? "day_yard"
      : gs.moodTheme === "gold"
        ? "golden_miracle"
        : "cold_shock";
  setKlausMood(brightKlausMood);
  const fogColor =
    gs.moodTheme === "red"
      ? "#1a183b"
      : gs.moodTheme === "emerald"
        ? "#103242"
        : gs.moodTheme === "gold"
          ? "#172b59"
          : "#11285c";
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(fogColor, isMacroShot ? 0.007 : 0.011);

  // Apply cinematic camera pose
  const camPose = getCameraPose(shot, p, t);
  applyCamPose(camera, camPose);
  const camPos = camPose.pos;

  const yawToCam = (x: number, z: number) => Math.atan2(camPos[0] - x, camPos[2] - z);

  // Rhythmic mouth open for speaking characters (AGENTS.md §3: always use expr:"talking" when speaking!)
  const talkMouth = 0.25 + 0.58 * Math.abs(Math.sin(t * 14.5) * Math.cos(t * 6.3));

  const drawCard = (
    card: LiveCharCard,
    x: number,
    z: number,
    facingYaw: number,
    opts: DrawCharOpts,
    scale = 1.0,
  ) => {
    const auto = autoViewFromCamera([x, 0, z], facingYaw, camPos);
    card.update({
      view: opts.view ?? auto.view,
      facing: opts.facing ?? auto.facing,
      cameraPitch: opts.cameraPitch ?? auto.cameraPitch,
      ...opts,
    });
    return (
      <group position={[x, 0, z]} scale={[scale, scale, scale]}>
        <mesh
          position={[0, 0.012, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={shadowMat}
          layers={NOINK}
        >
          <planeGeometry args={[0.92, 0.44]} />
        </mesh>
        <mesh
          position={[0, 0.96, 0]}
          rotation={[0, yawToCam(x, z), 0]}
          material={card.mat}
          layers={NOINK}
        >
          <planeGeometry args={[1.18, 1.96]} />
        </mesh>
      </group>
    );
  };

  // Bright ep05/ep10 Royal-Blue Studio Lighting (GPU-safe: 1 shadow directionalLight + hemisphere + bright decay=2 bounce pointLights!)
  const accentPulse = 0.5 + 0.5 * Math.sin(t * (gs.moodTheme === "red" ? 6.5 : 2.2));
  const keyCol =
    gs.moodTheme === "red"
      ? "#ffe2dc"
      : gs.moodTheme === "emerald"
        ? "#e6fff2"
        : gs.moodTheme === "gold"
          ? "#fff4d4"
          : "#eef6ff";
  const bounceCol =
    gs.moodTheme === "red"
      ? "#ff5260"
      : gs.moodTheme === "emerald"
        ? "#38f08a"
        : gs.moodTheme === "gold"
          ? "#ffd24d"
          : "#6ec4ff";

  return (
    <>
      {/* 1. Single Shadow-Casting Directional Key Light (2048px, GPU-safe, bright TV-studio key!) */}
      <directionalLight
        position={isMacroShot ? [26.5, 7.8, 4.8] : [5.5, 11.0, 6.5]}
        intensity={isMacroShot ? 2.85 : 2.95}
        color={keyCol}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={26}
      />

      {/* 2. Luminous ep05 Royal-Blue Studio Fill Hemisphere */}
      <hemisphereLight args={["#a8d4ff", "#344c8a", isMacroShot ? 1.35 : 1.45]} />

      {/* 3. Bright Non-Shadow-Casting ep05-Calibrated Studio Bounce PointLights (decay=2 needs 12–18 intensity!) */}
      <pointLight position={[0, 4.6, -2.5]} intensity={13.5 + 2.5 * accentPulse} distance={22} decay={2} color={bounceCol} />
      <pointLight position={[-4.8, 3.6, 4.0]} intensity={15.0} distance={22} decay={2} color="#76c4ff" />
      <pointLight position={[4.8, 3.6, 3.6]} intensity={15.0} distance={22} decay={2} color={gs.moodTheme === "red" ? "#ff7a84" : "#8fd0ff"} />
      <pointLight position={[0, 3.8, 6.0]} intensity={12.0} distance={20} decay={2} color="#cde6ff" />
      {isMacroShot && (
        <>
          <pointLight position={[24, 3.8, -1.6]} intensity={5.5} distance={14} decay={2} color="#cde8ff" />
          <pointLight position={[21.5, 2.8, 0.5]} intensity={6.5} distance={12} decay={2} color="#68beff" />
        </>
      )}

      {/* Main Circular High-Stakes Arena */}
      {!isMacroShot && (
        <CircularArenaSet
          mats={mats}
          boardTex={screens.boardTex}
          podiumTex={screens.podiumTex}
          moodTheme={gs.moodTheme}
          accentPulse={accentPulse}
          t={t}
        />
      )}

      {/* Dedicated Macro Terminal Studio Stage */}
      {isMacroShot && (
        <MacroTerminalStage mats={mats} macroTex={screens.macroTex} moodTheme={gs.moodTheme} />
      )}

      {/* All 10 Live 2D Bézier Contestants around the Circular Arena */}
      {!isMacroShot &&
        STATIONS.map((st, idx) => {
          const id = idx + 1;
          const isHero = id === 1;
          const isViktor = id === 2;
          const isClara = id === 3;
          const isFrozen = shot === "s49";

          // Character-specific acting, expressions, speaking mouth & story beats per shot!
          let expr: ModernExpr = "neutral";
          let armPose: DrawCharOpts["armPose"] = "idle";
          let mouthOpen: number | undefined = undefined;
          let sweat = false;
          let tears = false;
          let tremble = 0;
          let facingYaw = st.inwardYaw;
          let viewOverride: DrawCharOpts["view"] = undefined;
          let facingOverride: DrawCharOpts["facing"] = undefined;

          if (isHero) {
            if (shot === "s05") {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "raise_right";
            } else if (shot === "s07" || shot === "s35") {
              expr = "happy_relief";
              armPose = "idle";
            } else if (shot === "s14" || shot === "s19") {
              expr = "nervous";
              armPose = "idle";
            } else if (shot === "s22" || shot === "s23") {
              expr = "angry_scowl";
              armPose = "hips";
            } else if (shot === "s28") {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "point";
            } else if (shot === "s31") {
              expr = "angry_scowl";
              armPose = "point";
            } else if (shot === "s42") {
              expr = "angry_panic";
              sweat = true;
              tremble = 0.25;
            } else if (shot === "s43") {
              expr = "nervous";
              sweat = true;
            } else if (shot === "s46" || shot === "s49" || shot === "s50") {
              expr = "shock";
              sweat = true;
              tremble = shot === "s49" ? 0 : 0.35;
              armPose = "reach_button";
            } else {
              expr = gs.board.overLimit ? "suspicious" : "neutral";
            }
          } else if (isViktor) {
            if (shot === "s08" || shot === "s15" || shot === "s18" || shot === "s37" || shot === "s47") {
              expr = "sinister_grin";
              armPose = shot === "s15" ? "reach_button" : "hips";
            } else if (shot === "s11") {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "hips";
            } else if (shot === "s26") {
              expr = "furious_shout";
              armPose = "raise_right";
            } else if (shot === "s27") {
              expr = "talking";
              mouthOpen = 0.45 + 0.50 * Math.abs(Math.sin(t * 16));
              armPose = "point";
              tremble = 0.45;
            } else if (shot === "s32") {
              expr = "nervous";
              sweat = true;
              tremble = 0.35;
            } else if (shot === "s33") {
              expr = "angry_scowl";
              armPose = "reach_button";
            } else if (shot === "s35") {
              expr = "warm_smirk";
            } else if (shot === "s41") {
              // Iconic turn sideways looking smugly toward Lukas beneath $1.000.001!
              expr = "sinister_grin";
              viewOverride = "three_quarter";
              facingOverride = 1;
            } else {
              expr = "warm_smirk";
            }
          } else if (isClara) {
            if (shot === "s07" || shot === "s35") {
              expr = "happy_relief";
              if (shot === "s07") {
                viewOverride = "three_quarter";
                facingOverride = 1;
              }
            } else if (shot === "s12" || shot === "s14") {
              expr = "sad_plead";
              armPose = "plead";
            } else if (shot === "s30") {
              expr = "shock";
            } else if (shot === "s31") {
              expr = "angry_panic";
              armPose = "point";
            } else if (shot === "s40") {
              expr = "shock";
              armPose = "plead";
            } else if (shot === "s43") {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "plead";
              tears = true;
              // Face straight toward Lukas (#01) & camera so her crying face reads clearly!
              viewOverride = "front";
            } else if (shot === "s48") {
              expr = "sad_plead";
              armPose = "plead";
              tears = true;
              tremble = 0.3;
            } else if (shot === "s49") {
              expr = "shock";
              tears = true;
            } else {
              expr = gs.board.overLimit ? "nervous" : "neutral";
            }
          } else {
            // Contestants #04..#10
            if (shot === "s04" && (id === 6 || id === 7)) {
              expr = id === 7 ? "shock" : "angry_scowl";
            } else if (shot === "s07" || shot === "s35") {
              expr = "happy_relief";
              armPose = shot === "s35" ? "reach_button" : "idle";
            } else if (shot === "s20" && (id === 7 || id === 8 || id === 9)) {
              expr = id === 8 ? "talking" : "angry_panic";
              if (id === 8) mouthOpen = talkMouth;
              armPose = "point";
              if (id === 7) {
                viewOverride = "three_quarter";
                facingOverride = -1;
              }
            } else if (shot === "s21" && (id === 4 || id === 5)) {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "point";
              if (id === 5) {
                viewOverride = "three_quarter";
                facingOverride = 1;
              }
            } else if (shot === "s22" && id === 4) {
              expr = "talking";
              mouthOpen = talkMouth;
              armPose = "point";
              viewOverride = "three_quarter";
              facingOverride = 1;
            } else if (shot === "s26" && (id === 7 || id === 9)) {
              expr = "shock";
              if (id === 9) {
                viewOverride = "three_quarter";
                facingOverride = -1;
              }
            } else if (shot === "s30" && id === 5) {
              expr = "shock";
              viewOverride = "three_quarter";
              facingOverride = 1;
            } else if (shot === "s31") {
              expr = "angry_panic";
              armPose = "point";
            } else if (shot === "s40" || shot === "s49") {
              expr = "shock";
            } else {
              expr = gs.board.overLimit ? "nervous" : "neutral";
            }
          }

          // Purposeful grounded charMotion beats (never rubbery idle waving!)
          const baseIdle = idlePersonality(
            t,
            isFrozen
              ? "frozen"
              : gs.board.overLimit
                ? "nervous"
                : "calm",
            220 + id * 17,
          );
          const motion = isFrozen
            ? baseIdle
            : composeCharMotion(
                baseIdle,
                shot === "s05" || shot === "s07" ? beatNod(t - (B22[shot] + 0.15)) : {},
                shot === "s04" || shot === "s40" ? beatStartle(t - (B22[shot] + 0.08)) : {},
                shot === "s08" || shot === "s15" || shot === "s27" || shot === "s37"
                  ? beatLeanIn(t - (B22[shot] + 0.1), 1.4, 1, 0.75)
                  : {},
                shot === "s11" ? beatHeadShake(t - (B22.s11 + 0.35)) : {},
                shot === "s12" || shot === "s33" ? beatSigh(t - (B22[shot] + 0.2)) : {},
                shot === "s23" || shot === "s42" ? beatDoubleBlink(t - (B22[shot] + 0.2)) : {},
                shot === "s41" && isViktor ? beatHeadTurnArc(t - (B22.s41 + 0.15), -1, 1, 0.65) : {},
                shot === "s18" || shot === "s32"
                  ? eyeSaccade(t - B22[shot], [
                      { t: 0.0, x: -0.55, y: 0 },
                      { t: 0.45, x: 0.65, y: 0 },
                      { t: 0.95, x: -0.35, y: 0 },
                    ])
                  : {},
              );

          return (
            <React.Fragment key={id}>
              {drawCard(
                cards[idx],
                st.charPos[0],
                st.charPos[2],
                facingYaw,
                {
                  view: viewOverride,
                  facing: facingOverride,
                  expr,
                  armPose,
                  mouthOpen,
                  sweat,
                  tears,
                  tremble,
                  walkPhase: 0,
                  ...motion,
                },
                1.02,
              )}
            </React.Fragment>
          );
        })}

      {/* Klaus ACESFilmic + Bloom + SMAA + Deterministic Film Grain PostStack */}
      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 1.7, widthFar: 0.0 }}
        bloomIntensity={gs.moodTheme === "red" || gs.moodTheme === "emerald" ? 0.44 : 0.34}
        grade="off"
        chromaticAberration={0.0013}
        filmGrain={0.015}
        grainSeed={frame}
        multisampling={0}
        smaa={true}
      />
    </>
  );
};

export const Ep22EinDollarZuViel: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const subTop = isSubTop22(t);

  // Bright mobile-first retention grade matching ep05/ep10 vibrant Royal-Blue studio pop (rich peach skin, zero highlight clipping!)
  const hookPop = 1 - clamp01((t - 2.4) / 0.45);
  const filter = `contrast(${(1.04 + 0.04 * hookPop).toFixed(3)}) saturate(${(1.12 + 0.05 * hookPop).toFixed(3)}) brightness(${(1.12 + 0.03 * hookPop).toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f224d" }}>
      <Audio src={staticFile("episodes/ep22-ein-dollar-zu-viel/mix.wav")} />
      <AbsoluteFill style={{ filter }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          dpr={1}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
        >
          <Ep22Scene t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>

      {subtitles ? (
        <Subtitles
          words={WORDS}
          position={subTop ? "top" : "bottom"}
          fontSize={58}
        />
      ) : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
