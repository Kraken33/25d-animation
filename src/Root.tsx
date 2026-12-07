import React from "react";
import { Composition } from "remotion";
import { VIDEO_SPEC } from "../config/channel";
import { PilotDemo, PILOT_DEMO_FRAMES } from "./episodes/pilot-demo/PilotDemo";
import { CharacterSheet, MascotCReference } from "./episodes/pilot-demo/CharacterSheet";
import { Ep01Bunker, EP01_BUNKER_FRAMES } from "./episodes/ep01-bunker/Ep01Bunker";
import { Ep02HundertSchritte, EP02_FRAMES } from "./episodes/ep02-hundert-schritte/Ep02HundertSchritte";
import { Ep03BunkerFalle, EP03_FRAMES } from "./episodes/ep03-bunker-falle/Ep03BunkerFalle";
import { Ep04ZweihundertJahre, EP04ZWEIHUNDERTJAHRE_FRAMES } from "./episodes/ep04-zweihundert-jahre/Ep04ZweihundertJahre";
import { Ep04HeroSprites } from "./episodes/ep04-zweihundert-jahre/HeroSprites";
import { UpgradeTest, UPGRADE_TEST_FRAMES } from "./episodes/upgrade-test/UpgradeTest";
import type { EpisodeRenderProps } from "./engine/types";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="UpgradeTest"
        component={UpgradeTest}
        durationInFrames={UPGRADE_TEST_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep01Bunker"
        component={Ep01Bunker}
        durationInFrames={EP01_BUNKER_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep02HundertSchritte"
        component={Ep02HundertSchritte}
        durationInFrames={EP02_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep03BunkerFalle"
        component={Ep03BunkerFalle}
        durationInFrames={EP03_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep04ZweihundertJahre"
        component={Ep04ZweihundertJahre}
        durationInFrames={EP04ZWEIHUNDERTJAHRE_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep04HeroSprites"
        component={Ep04HeroSprites}
        durationInFrames={516}
        fps={VIDEO_SPEC.fps}
        width={600}
        height={1000}
      />
      <Composition
        id="PilotDemo"
        component={PilotDemo}
        durationInFrames={PILOT_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="CharacterSheet"
        component={CharacterSheet}
        durationInFrames={1}
        fps={VIDEO_SPEC.fps}
        width={1920}
        height={1080}
      />
      <Composition
        id="MascotC"
        component={MascotCReference}
        durationInFrames={1}
        fps={VIDEO_SPEC.fps}
        width={1200}
        height={1600}
      />
    </>
  );
};
