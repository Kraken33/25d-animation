import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 18 ("AUFZUG 07: Übergewicht") — 2D Bézier Cast (modernChar.ts).
 * Part 1 (Main / Victim POV) of the standalone-first 3-part AUFZUG 07 trilogy.
 *
 * Canonical Channel Protagonist (Lukas / "Du"):
 *   - Warm ochre zip-hoodie (#d89226) + spiky dark-brown hair (#3a2419) + subtle chin stubble
 *   - Enters Elevator 07 wearing his backpack (HERO_CFG); after tossing it down the hatch
 *     in Act 2, switches cleanly to HERO_NO_BAG_CFG for Acts 2–5.
 */
export const HERO_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#3a2419",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#d89226",
  collarColor: "#3e475c",
  pantsColor: "#1f2434",
  accentColor: "#e85f2c",
  bag: "crossbody",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Lukas after throwing his backpack down the emergency shaft hatch (Acts 2–5). */
export const HERO_NO_BAG_CFG: ModernCharConfig = {
  ...HERO_CFG,
  bag: "none",
};

/** Clara — young woman who hesitates at the hatch in Act 4 (protagonist of Ep 2: ETAGE -1). */
export const CLARA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#5b2c1d",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#1d7c86",
  collarColor: "#124c54",
  pantsColor: "#202733",
  accentColor: "#79dbe4",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};

/** Herr Weber — elderly man who hits the blocked emergency call button (partner in Ep 2). */
export const WEBER_CFG: ModernCharConfig = {
  skin: "#f2c9aa",
  hairColor: "#c8ccd4",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#6e4e3a",
  collarColor: "#3e2b1f",
  pantsColor: "#282524",
  accentColor: "#d9b790",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
};

/** Herr Brandt — aggressive businessman who rallies the crowd against you. */
export const BRANDT_CFG: ModernCharConfig = {
  skin: "#efc29e",
  hairColor: "#2b303a",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#1f2c46",
  collarColor: "#dce2ec",
  pantsColor: "#161d2b",
  accentColor: "#c92a2a",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
};

/** Markus — sturdy commuter with the heavy toolbox who grabs you with Brandt. */
export const MARKUS_CFG: ModernCharConfig = {
  skin: "#ebc09b",
  hairColor: "#78582e",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#4b5e3c",
  collarColor: "#2b3622",
  pantsColor: "#222520",
  accentColor: "#c89b44",
  bag: "none",
  stubble: "full",
  underEyes: false,
  glasses: false,
};

/** Hannah — commuter #5 (burgundy sweater, long espresso hair). */
export const HANNAH_CFG: ModernCharConfig = {
  skin: "#f5cdb0",
  hairColor: "#271916",
  hairStyle: "long_hair",
  outfitStyle: "sweater",
  topColor: "#8f2942",
  collarColor: "#521625",
  pantsColor: "#1e1b26",
  accentColor: "#e6738e",
  bag: "none",
  stubble: "none",
};

/** Jonas — commuter #6 (slate hoodie, dark beanie). */
export const JONAS_CFG: ModernCharConfig = {
  skin: "#f0c5a3",
  hairColor: "#322620",
  hairStyle: "beanie",
  outfitStyle: "hoodie",
  topColor: "#4c5b73",
  collarColor: "#2c3647",
  pantsColor: "#1d222c",
  accentColor: "#89a3c9",
  bag: "none",
  stubble: "none",
};

/** Sophie — commuter #7 (warm plum sweater, auburn bun, glasses). */
export const SOPHIE_CFG: ModernCharConfig = {
  skin: "#f8d6bc",
  hairColor: "#a84922",
  hairStyle: "bun",
  outfitStyle: "sweater",
  topColor: "#6c3f7a",
  collarColor: "#3f234a",
  pantsColor: "#211c29",
  accentColor: "#c598d6",
  bag: "none",
  stubble: "none",
  glasses: true,
};

/** Tim — commuter #8 (forest sweater, dark spiky sweep). */
export const TIM_CFG: ModernCharConfig = {
  skin: "#e9bb94",
  hairColor: "#221a17",
  hairStyle: "spiky_sweep",
  outfitStyle: "sweater",
  topColor: "#2d6a4f",
  collarColor: "#1b4332",
  pantsColor: "#1b2421",
  accentColor: "#74c69d",
  bag: "none",
  stubble: "light",
};

/** Laura — commuter #9 (soft rust dress/coat, golden-blonde bob). */
export const LAURA_CFG: ModernCharConfig = {
  skin: "#f6d1b5",
  hairColor: "#c79444",
  hairStyle: "bob",
  outfitStyle: "dress",
  topColor: "#b85835",
  collarColor: "#73341d",
  pantsColor: "#291e1a",
  accentColor: "#f0a584",
  bag: "none",
  stubble: "none",
};

/** All 9 elevator strangers (excluding Lukas) in seating/standing order for Acts 1–4. */
export const ELEVATOR_STRANGERS: readonly ModernCharConfig[] = [
  CLARA_CFG,
  WEBER_CFG,
  BRANDT_CFG,
  MARKUS_CFG,
  HANNAH_CFG,
  JONAS_CFG,
  SOPHIE_CFG,
  TIM_CFG,
  LAURA_CFG,
];

/** Dr. Kästner — lead scientist behind the tinted glass (clipboard: TEST 07 · PHASE 1). */
export const DR_KAESTNER_CFG: ModernCharConfig = {
  skin: "#f2cbb0",
  hairColor: "#504a46",
  hairStyle: "scientist_part",
  outfitStyle: "lab_coat",
  topColor: "#eef2f6",
  collarColor: "#232c3d",
  pantsColor: "#212836",
  accentColor: "#2ca3c4",
  bag: "none",
  stubble: "none",
  glasses: true,
};

/** Dr. Voigt — assistant scientist who presses the red button for ETAGE -1. */
export const DR_VOIGT_CFG: ModernCharConfig = {
  skin: "#eec3a2",
  hairColor: "#383432",
  hairStyle: "scientist_bald",
  outfitStyle: "lab_coat",
  topColor: "#e6ecf2",
  collarColor: "#2b3242",
  pantsColor: "#1d2330",
  accentColor: "#d93838",
  bag: "none",
  stubble: "light",
  glasses: false,
};
