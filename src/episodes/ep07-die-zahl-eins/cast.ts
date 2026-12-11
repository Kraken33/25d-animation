import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 07 Protagonist: Max ("Ты") — floating pale "1".
 * Slate-blue zip hoodie, dark indigo trousers, crossbody bag, warm chestnut messy crop.
 * Clean silhouette that contrasts against golden crowd numbers, warm cafe amber,
 * cold stormy blue rain, and the final golden sunbeam.
 */
export const HERO_CFG: ModernCharConfig = {
  skin: "#f3ccb0",
  hairColor: "#2d1f18",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#3b6998",
  collarColor: "#26486e",
  pantsColor: "#1d2438",
  accentColor: "#e5a64a",
  bag: "crossbody",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Hero 5 years ago on the rainy bridge (same face & hair, warmer charcoal coat without bag) */
export const HERO_PAST_CFG: ModernCharConfig = {
  ...HERO_CFG,
  topColor: "#314968",
  collarColor: "#1f324a",
  bag: "none",
};

/** Girlfriend Mia — glowing golden "38". Warm crimson knit sweater, flowing chestnut hair. */
export const MIA_CFG: ModernCharConfig = {
  skin: "#f6d4bc",
  hairColor: "#422319",
  hairStyle: "long_hair",
  outfitStyle: "sweater",
  topColor: "#b83a4b",
  collarColor: "#f2e6dc",
  pantsColor: "#242230",
  accentColor: "#f5c451",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Best friend Tim — warm golden "14". Mustard-ochre hoodie, spiky sandy-blond sweep. */
export const TIM_CFG: ModernCharConfig = {
  skin: "#efc2a0",
  hairColor: "#a67c37",
  hairStyle: "spiky_sweep",
  outfitStyle: "hoodie",
  topColor: "#c98a2c",
  collarColor: "#754b17",
  pantsColor: "#1e263b",
  accentColor: "#4ec5c1",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Grumpy corner baker — amber "5". Cream baker coat, brown apron trim, silver balding crown, full stubble. */
export const BAKER_CFG: ModernCharConfig = {
  skin: "#e9bc99",
  hairColor: "#7c828f",
  hairStyle: "scientist_bald",
  outfitStyle: "lab_coat",
  topColor: "#ebe4d8",
  collarColor: "#8c6239",
  pantsColor: "#2e2a28",
  accentColor: "#c97a36",
  bag: "none",
  stubble: "full",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/**
 * The Stranger (Easter egg in Act 1 near bakery & Act 2 outside rainy cafe window -> savior in Acts 4-5).
 * Worn olive-green parka, tired gentle eyes, light stubble, ash-brown side-part hair, cold dim "0".
 */
export const STRANGER_CFG: ModernCharConfig = {
  skin: "#e5bea1",
  hairColor: "#4a3e35",
  hairStyle: "side_part",
  outfitStyle: "zip_hoodie",
  topColor: "#4d613a",
  collarColor: "#334226",
  pantsColor: "#25292e",
  accentColor: "#8a9970",
  bag: "none",
  stubble: "light",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/** City crowd passersby with bright golden numbers (22, 19, 41, 27) */
export const CROWD_1_CFG: ModernCharConfig = {
  skin: "#f0c8ab",
  hairColor: "#251c1a",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#6d4c7a",
  collarColor: "#473052",
  pantsColor: "#1f202c",
  accentColor: "#e6b85c",
  bag: "crossbody",
  stubble: "none",
  underEyes: false,
  glasses: true,
};

export const CROWD_2_CFG: ModernCharConfig = {
  skin: "#e0ae8a",
  hairColor: "#1e1a18",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#8c6d4f",
  collarColor: "#e8dfd5",
  pantsColor: "#23252f",
  accentColor: "#d99e43",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
};

export const CROWD_3_CFG: ModernCharConfig = {
  skin: "#f5d1b7",
  hairColor: "#7a4424",
  hairStyle: "bun",
  outfitStyle: "hoodie",
  topColor: "#3f7a6c",
  collarColor: "#28544a",
  pantsColor: "#1d222e",
  accentColor: "#f2d27a",
  bag: "backpack",
  stubble: "none",
  underEyes: false,
  glasses: false,
};
