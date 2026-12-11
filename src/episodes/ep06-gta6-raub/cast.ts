import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 06 Protagonist: Ben — completely original silhouette vs reference #06!
 * Petrol/teal zip bomber jacket + golden-ochre folded knit beanie + charcoal backpack.
 * Pops cleanly against Vice-City magenta/indigo streets and cool blue showroom floors.
 */
export const BEN_CFG: ModernCharConfig = {
  skin: "#f3ccb0",
  hairColor: "#261c18",
  hairStyle: "beanie",
  outfitStyle: "zip_hoodie",
  topColor: "#148c8a",
  collarColor: "#0c5c5c",
  pantsColor: "#1a2030",
  accentColor: "#e6a825",
  bag: "backpack",
  stubble: "none",
  underEyes: false,
  glasses: false,
  balaclava: false,
  wristband: null,
};

/** Ben in heist mode (Act 2..5): matte charcoal balaclava over his petrol bomber + backpack */
export const BEN_MASKED_CFG: ModernCharConfig = {
  ...BEN_CFG,
  balaclava: true,
};

/** Lead German Police Officer (deep navy POLIZEI uniform, peaked guard cap, light stubble) */
export const COP_LEAD_CFG: ModernCharConfig = {
  skin: "#e9bc99",
  hairColor: "#221d1b",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#182d52",
  collarColor: "#0e1b33",
  pantsColor: "#111b2e",
  accentColor: "#4fc3ff",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Second & Third Police Officers (caps off on the couch during co-op!) */
export const COP_2_CFG: ModernCharConfig = {
  skin: "#f0c5a4",
  hairColor: "#b8893a",
  hairStyle: "side_part",
  outfitStyle: "guard",
  topColor: "#182d52",
  collarColor: "#0e1b33",
  pantsColor: "#111b2e",
  accentColor: "#4fc3ff",
  bag: "none",
  stubble: "none",
  glasses: false,
  wristband: null,
};

export const COP_3_CFG: ModernCharConfig = {
  skin: "#dfa984",
  hairColor: "#1d1816",
  hairStyle: "messy_crop",
  outfitStyle: "guard",
  topColor: "#182d52",
  collarColor: "#0e1b33",
  pantsColor: "#111b2e",
  accentColor: "#4fc3ff",
  bag: "none",
  stubble: "full",
  glasses: false,
  wristband: null,
};

/** Tech-Arena Store Manager (older bald/grey-haired suit, glasses, crimson tie) */
export const MANAGER_CFG: ModernCharConfig = {
  skin: "#efc7a8",
  hairColor: "#8b92a0",
  hairStyle: "scientist_bald",
  outfitStyle: "commander",
  topColor: "#2e3447",
  collarColor: "#e8edf5",
  pantsColor: "#1a1e2c",
  accentColor: "#d93848",
  bag: "none",
  stubble: "light",
  glasses: true,
  wristband: null,
};

/** Tech-Arena Security Guard who tosses the controller to Ben (dark slate vest, messy crop) */
export const GUARD_CFG: ModernCharConfig = {
  skin: "#e3b28e",
  hairColor: "#1b1a20",
  hairStyle: "messy_crop",
  outfitStyle: "guard",
  topColor: "#262b38",
  collarColor: "#171a24",
  pantsColor: "#151822",
  accentColor: "#f2b830",
  bag: "none",
  stubble: "full",
  glasses: false,
  wristband: null,
};

/** Tech-Arena Sales Clerks in electric-blue retail polos */
export const CLERK_1_CFG: ModernCharConfig = {
  skin: "#f4ceb2",
  hairColor: "#382419",
  hairStyle: "spiky_sweep",
  outfitStyle: "sweater",
  topColor: "#1e5ec9",
  collarColor: "#11387d",
  pantsColor: "#1b202e",
  accentColor: "#5ef2ff",
  bag: "none",
  stubble: "none",
  glasses: false,
  wristband: null,
};

export const CLERK_2_CFG: ModernCharConfig = {
  skin: "#e8bda0",
  hairColor: "#2b1c18",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#1e5ec9",
  collarColor: "#11387d",
  pantsColor: "#1b202e",
  accentColor: "#5ef2ff",
  bag: "none",
  stubble: "none",
  glasses: true,
  wristband: null,
};
