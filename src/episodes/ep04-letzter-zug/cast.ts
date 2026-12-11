import { HERO_VARIANTS, type ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 4 Protagonist: Channel Variant C (warm ochre zip-hoodie + crossbody bag).
 * High-contrast warm ochre silhouette pops crisply against cool steel/midnight subway tones.
 */
export const HERO_CFG: ModernCharConfig = {
  ...HERO_VARIANTS.C.cfg,
  outfitStyle: "zip_hoodie",
  topColor: "#dba029",
  collarColor: "#a87314",
  pantsColor: "#222733",
  accentColor: "#f7d469",
  bag: "crossbody",
  stubble: "none",
  underEyes: false,
  wristband: null,
};

/**
 * 6 seated subway passengers who stare calmly at their phones —
 * all visible in the dark window reflection while the Hero is MISSING.
 */
export const PASSENGERS_CFG: ModernCharConfig[] = [
  // 0: Woman hero waves in front of (unblinking!)
  {
    skin: "#f4ccb0",
    hairColor: "#2d1d1a",
    hairStyle: "bob",
    outfitStyle: "sweater",
    topColor: "#8f3b52",
    collarColor: "#632537",
    pantsColor: "#1f2530",
    stubble: "none",
    underEyes: false,
    glasses: false,
    wristband: null,
  },
  // 1: Commuter next to hero holding the phone with the 23:14 BREAKING NEWS!
  {
    skin: "#e9be9b",
    hairColor: "#242126",
    hairStyle: "side_part",
    outfitStyle: "zip_hoodie",
    topColor: "#385778",
    collarColor: "#243b54",
    pantsColor: "#1d222c",
    stubble: "light",
    underEyes: false,
    glasses: true,
    wristband: null,
  },
  // 2: Young woman with long hair in teal coat
  {
    skin: "#f2c8aa",
    hairColor: "#5c3422",
    hairStyle: "long_hair",
    outfitStyle: "hoodie",
    topColor: "#2d6e68",
    collarColor: "#1d4d48",
    pantsColor: "#202530",
    stubble: "none",
    underEyes: false,
    wristband: null,
  },
  // 3: Commuter in olive sweater
  {
    skin: "#c99672",
    hairColor: "#1a181c",
    hairStyle: "messy_crop",
    outfitStyle: "sweater",
    topColor: "#4f6642",
    collarColor: "#374a2d",
    pantsColor: "#1e232d",
    stubble: "none",
    underEyes: false,
    wristband: null,
  },
  // 4: Woman with bun & glasses
  {
    skin: "#f0c4a3",
    hairColor: "#3d2a20",
    hairStyle: "bun",
    outfitStyle: "sweater",
    topColor: "#614975",
    collarColor: "#433152",
    pantsColor: "#1f232e",
    stubble: "none",
    underEyes: false,
    glasses: true,
    wristband: null,
  },
  // 5: Young man in dark slate hoodie
  {
    skin: "#e8bb97",
    hairColor: "#2b201b",
    hairStyle: "spiky_crown",
    outfitStyle: "hoodie",
    topColor: "#3c4657",
    collarColor: "#272f3b",
    pantsColor: "#1a1f29",
    stubble: "none",
    underEyes: false,
    wristband: null,
  },
];
