import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 08 Protagonist: Jonas ("Ты") — living 3 seconds behind inside the Mirror World.
 * Deep emerald-teal knit sweater with crisp cream collar, dark charcoal trousers,
 * swept auburn-brown spiky hair, clean face (no stubble / no under-eye bags).
 * Distinct silhouette & palette vs. ep07 Max (slate zip-hoodie), ep06 Ben (beanie), ep05 Lukas (ochre).
 * Pops strongly against cool morning/night bathroom tiles, warm golden cafe sunlight,
 * and crimson digital clock glow.
 */
export const JONAS_CFG: ModernCharConfig = {
  skin: "#f3ccb0",
  hairColor: "#4a271b",
  hairStyle: "spiky_sweep",
  outfitStyle: "sweater",
  topColor: "#267468",
  collarColor: "#f4ede1",
  pantsColor: "#1d2230",
  accentColor: "#e8a84a",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
  chestText: "NOVA",
  chestTextMirrored: true,
};

/**
 * Real-world Jonas on the OTHER side of the mirror (normal un-mirrored "NOVA" chest text!).
 */
export const JONAS_REAL_CFG: ModernCharConfig = {
  ...JONAS_CFG,
  chestTextMirrored: false,
};

/**
 * Real-world Jonas on the other side of the glass during Act 3–4 panic ("становится белым как мел").
 * Same exact silhouette & sweater, shifted to cold pale shock complexion, normal "NOVA" text.
 */
export const JONAS_PALE_CFG: ModernCharConfig = {
  ...JONAS_REAL_CFG,
  skin: "#e9d7cc",
};

/** Cafe waiter in Act 2 carrying steaming coffee tray before tripping */
export const WAITER_CFG: ModernCharConfig = {
  skin: "#ecc2a4",
  hairColor: "#231d1b",
  hairStyle: "side_part",
  outfitStyle: "lab_coat",
  topColor: "#f1ece4",
  collarColor: "#2b2528",
  pantsColor: "#1f2029",
  accentColor: "#9c4b32",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Street / crosswalk passersby for Act 2 city life */
export const PASSERBY_1_CFG: ModernCharConfig = {
  skin: "#f5d3ba",
  hairColor: "#6e3b23",
  hairStyle: "bob",
  outfitStyle: "hoodie",
  topColor: "#b85542",
  collarColor: "#7c3224",
  pantsColor: "#232634",
  accentColor: "#f0c665",
  bag: "crossbody",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

export const PASSERBY_2_CFG: ModernCharConfig = {
  skin: "#e3b594",
  hairColor: "#2b2421",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#545d82",
  collarColor: "#353c59",
  pantsColor: "#1c202c",
  accentColor: "#d99d43",
  bag: "backpack",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};
