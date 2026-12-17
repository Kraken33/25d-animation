import React from "react";
import { AbsoluteFill } from "remotion";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/ep17-schlafexperiment/voice/words.json";

export const EP17SCHLAFEXPERIMENT_FRAMES = 2250; // 75 s @ 30 fps (adjust to voice.wav duration)

const WORDS = wordsData as WordTiming[];

export const Ep17Schlafexperiment: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  return (
    <AbsoluteFill style={{ background: "#111722" }}>
      {/* TODO: Add ThreeCanvas scene for ep17-schlafexperiment */}
      {subtitles ? <Subtitles words={WORDS} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
