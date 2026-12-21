import React from "react";
import { Composition } from "remotion";
import { LONG_VIDEO_SPEC, VIDEO_SPEC } from "../config/channel";
import { PilotDemo, PILOT_DEMO_FRAMES } from "./episodes/pilot-demo/PilotDemo";
import { CharacterSheet, MascotCReference } from "./episodes/pilot-demo/CharacterSheet";
import { Ep01Bunker, EP01_BUNKER_FRAMES } from "./episodes/ep01-bunker/Ep01Bunker";
import { Ep02HundertSchritte, EP02_FRAMES } from "./episodes/ep02-hundert-schritte/Ep02HundertSchritte";
import { Ep03BunkerFalle, EP03_FRAMES } from "./episodes/ep03-bunker-falle/Ep03BunkerFalle";
import { Ep04LetzterZug, EP04_FRAMES } from "./episodes/ep04-letzter-zug/Ep04LetzterZug";
import { Ep05EineMilliarde, EP05_FRAMES } from "./episodes/ep05-eine-milliarde/Ep05EineMilliarde";
import { Ep06Gta6Raub, EP06_FRAMES } from "./episodes/ep06-gta6-raub/Ep06Gta6Raub";
import { Ep07DieZahlEins, EP07_FRAMES } from "./episodes/ep07-die-zahl-eins/Ep07DieZahlEins";
import { Ep08DreiSekunden, EP08_FRAMES } from "./episodes/ep08-drei-sekunden/Ep08DreiSekunden";
import { Ep08LongDreiSekunden, EP08_LONG_FRAMES } from "./episodes/ep08-long-drei-sekunden/Ep08LongDreiSekunden";
import { Ep08LongCh2, EP08_LONG_CH2_FRAMES } from "./episodes/ep08-long-drei-sekunden/Ep08LongCh2";
import { Ep09BunkerRemake, EP09_FRAMES } from "./episodes/ep09-bunker-remake/Ep09BunkerRemake";
import { Ep10TeilenOderStehlen, EP10_FRAMES } from "./episodes/ep10-teilen-oder-stehlen/Ep10TeilenOderStehlen";
import { Ep11ToedlicheAuktion, EP11_FRAMES } from "./episodes/ep11-toedliche-auktion/Ep11ToedlicheAuktion";
import { Ep12ExperimentStille, EP12_FRAMES } from "./episodes/ep12-experiment-stille/Ep12ExperimentStille";
import { Ep13HackerGeist, EP13_FRAMES } from "./episodes/ep13-hacker-geist/Ep13HackerGeist";
import { Ep14Bunker69, EP14_FRAMES } from "./episodes/ep14-bunker-69/Ep14Bunker69";
import { Ep15SpeerUndSchild, EP15_FRAMES } from "./episodes/ep15-speer-und-schild/Ep15SpeerUndSchild";
import { Ep16DerSchatten, EP16_FRAMES } from "./episodes/ep16-der-schatten/Ep16DerSchatten";
import { Ep17Schlafexperiment, EP17_FRAMES } from "./episodes/ep17-schlafexperiment/Ep17Schlafexperiment";
import { Ep18Aufzug07, EP18_FRAMES } from "./episodes/ep18-aufzug-07/Ep18Aufzug07";
import { Ep19EtageMinusEins, EP19_FRAMES } from "./episodes/ep19-etage-minus-eins/Ep19EtageMinusEins";
import { Ep20Banktresor, EP20_FRAMES } from "./episodes/ep20-banktresor/Ep20Banktresor";
import { Ep21AufzugRaub, EP21_FRAMES } from "./episodes/ep21-aufzug-raub/Ep21AufzugRaub";
import { Ep22EinDollarZuViel, EP22_FRAMES } from "./episodes/ep22-ein-dollar-zu-viel/Ep22EinDollarZuViel";
import { Ep23Wagen13, EP23_FRAMES } from "./episodes/ep23-wagen-13/Ep23Wagen13";
import { UpgradeTest, UPGRADE_TEST_FRAMES } from "./episodes/upgrade-test/UpgradeTest";
import { Char3DTest, CHAR3D_TEST_FRAMES } from "./episodes/char3d-test/Char3DTest";
import { PrinciplesDemo, PRINCIPLES_DEMO_FRAMES } from "./episodes/principles-demo/PrinciplesDemo";
import { CamCraftDemo, CAMCRAFT_DEMO_FRAMES } from "./episodes/camcraft-demo/CamCraftDemo";
import { MugContactDemo, MUG_DEMO_FRAMES } from "./episodes/mug-demo/MugContactDemo";
import { HybridCharDemo, HYBRID_CHAR_DEMO_FRAMES } from "./episodes/hybrid-char-demo/HybridCharDemo";
import { FullChar3DDemo, FULL_CHAR3D_DEMO_FRAMES } from "./episodes/hybrid-char-demo/FullChar3DDemo";
import type { EpisodeRenderProps } from "./engine/types";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FullChar3DDemo"
        component={FullChar3DDemo}
        durationInFrames={FULL_CHAR3D_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
      <Composition
        id="HybridCharDemo"
        component={HybridCharDemo}
        durationInFrames={HYBRID_CHAR_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
      <Composition
        id="MugContactDemo"
        component={MugContactDemo}
        durationInFrames={MUG_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
      <Composition
        id="CamCraftDemo"
        component={CamCraftDemo}
        durationInFrames={CAMCRAFT_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
      <Composition
        id="PrinciplesDemo"
        component={PrinciplesDemo}
        durationInFrames={PRINCIPLES_DEMO_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
      <Composition
        id="Char3DTest"
        component={Char3DTest}
        durationInFrames={CHAR3D_TEST_FRAMES}
        fps={VIDEO_SPEC.fps}
        width={VIDEO_SPEC.width}
        height={VIDEO_SPEC.height}
      />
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
        id="Ep04LetzterZug"
        component={Ep04LetzterZug}
        durationInFrames={EP04_FRAMES}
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
        id="Ep05EineMilliarde"
        component={Ep05EineMilliarde}
        durationInFrames={EP05_FRAMES}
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
        id="Ep06Gta6Raub"
        component={Ep06Gta6Raub}
        durationInFrames={EP06_FRAMES}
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
        id="Ep07DieZahlEins"
        component={Ep07DieZahlEins}
        durationInFrames={EP07_FRAMES}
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
        id="Ep08DreiSekunden"
        component={Ep08DreiSekunden}
        durationInFrames={EP08_FRAMES}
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
        id="Ep08LongDreiSekunden"
        component={Ep08LongDreiSekunden}
        durationInFrames={EP08_LONG_FRAMES}
        fps={LONG_VIDEO_SPEC.fps}
        width={LONG_VIDEO_SPEC.width}
        height={LONG_VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep08LongCh2"
        component={Ep08LongCh2}
        durationInFrames={EP08_LONG_CH2_FRAMES}
        fps={LONG_VIDEO_SPEC.fps}
        width={LONG_VIDEO_SPEC.width}
        height={LONG_VIDEO_SPEC.height}
        defaultProps={
          {
            safeZone: "off",
            subtitles: true,
          } satisfies EpisodeRenderProps
        }
      />
      <Composition
        id="Ep09BunkerRemake"
        component={Ep09BunkerRemake}
        durationInFrames={EP09_FRAMES}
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
        id="Ep10TeilenOderStehlen"
        component={Ep10TeilenOderStehlen}
        durationInFrames={EP10_FRAMES}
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
        id="Ep11ToedlicheAuktion"
        component={Ep11ToedlicheAuktion}
        durationInFrames={EP11_FRAMES}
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
        id="Ep12ExperimentStille"
        component={Ep12ExperimentStille}
        durationInFrames={EP12_FRAMES}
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
        id="Ep13HackerGeist"
        component={Ep13HackerGeist}
        durationInFrames={EP13_FRAMES}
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
        id="Ep14Bunker69"
        component={Ep14Bunker69}
        durationInFrames={EP14_FRAMES}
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
        id="Ep15SpeerUndSchild"
        component={Ep15SpeerUndSchild}
        durationInFrames={EP15_FRAMES}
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
        id="Ep16DerSchatten"
        component={Ep16DerSchatten}
        durationInFrames={EP16_FRAMES}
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
        id="Ep17Schlafexperiment"
        component={Ep17Schlafexperiment}
        durationInFrames={EP17_FRAMES}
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
        id="Ep18Aufzug07"
        component={Ep18Aufzug07}
        durationInFrames={EP18_FRAMES}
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
        id="Ep19EtageMinusEins"
        component={Ep19EtageMinusEins}
        durationInFrames={EP19_FRAMES}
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
        id="Ep20Banktresor"
        component={Ep20Banktresor}
        durationInFrames={EP20_FRAMES}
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
        id="Ep21AufzugRaub"
        component={Ep21AufzugRaub}
        durationInFrames={EP21_FRAMES}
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
        id="Ep22EinDollarZuViel"
        component={Ep22EinDollarZuViel}
        durationInFrames={EP22_FRAMES}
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
        id="Ep23Wagen13"
        component={Ep23Wagen13}
        durationInFrames={EP23_FRAMES}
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
