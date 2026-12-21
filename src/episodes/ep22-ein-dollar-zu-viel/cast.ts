import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 22 ("Ein Dollar zu viel") — 2D Bézier Cast (modernChar.ts).
 * 100% German localized cast of 10 contestants arranged clockwise around the circular arena:
 *   01. Lukas (DU / Protagonist — canonical hero face in slate-blue jacket)
 *   02. Viktor (Der Gierige — crimson-burgundy jacket, full beard/stubble, arrogant smirk)
 *   03. Clara (Frau mit der OP — teal sweater, chestnut bob)
 *   04. Laura (Mustard-gold sweater, dark bun)
 *   05. Dr. Weber (Olive-sage sweater, silver hair, glasses)
 *   06. Tobias (Burnt-orange hoodie, brown beanie, beard)
 *   07. Jonas (Crisp white jacket, dark messy crop)
 *   08. Hannah (Deep indigo sweater, long chestnut hair)
 *   09. Katrin (Plum zip-hoodie, auburn bob, glasses)
 *   10. Markus (Charcoal sweater, spiky brown hair)
 */

/** #01 — DU / Lukas (Canonical Channel Protagonist in cool slate-blue jacket). */
export const HERO_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#3a2419",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#366094",
  collarColor: "#1d3556",
  pantsColor: "#172030",
  accentColor: "#6cb5f5",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** #02 — Viktor (Der Gierige — crimson jacket, bearded chin, smug predator). */
export const GREEDY_CFG: ModernCharConfig = {
  skin: "#efc19d",
  hairColor: "#341e15",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#9c193c",
  collarColor: "#4f0b1e",
  pantsColor: "#1d121a",
  accentColor: "#f05a78",
  bag: "none",
  stubble: "beard",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** #03 — Clara (Die Frau mit der Operation — warm teal sweater, chestnut bob). */
export const CLARA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#5a301e",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#21887f",
  collarColor: "#124e49",
  pantsColor: "#1c262b",
  accentColor: "#7be6dc",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};

/** #04 — Laura (Mustard-gold sweater, dark bun). */
export const P04_CFG: ModernCharConfig = {
  skin: "#f5ceb0",
  hairColor: "#2b1d18",
  hairStyle: "bun",
  outfitStyle: "sweater",
  topColor: "#cfa020",
  collarColor: "#75580d",
  pantsColor: "#231e18",
  accentColor: "#f5d76e",
  bag: "none",
  stubble: "none",
};

/** #05 — Dr. Weber (Olive-sage sweater, silver hair, glasses). */
export const P05_CFG: ModernCharConfig = {
  skin: "#f1c7a8",
  hairColor: "#cfd4dc",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#4f6d4c",
  collarColor: "#283b27",
  pantsColor: "#212622",
  accentColor: "#9ec49a",
  bag: "none",
  stubble: "none",
  glasses: true,
};

/** #06 — Tobias (Burnt-orange parka hoodie, warm brown beanie, full stubble). */
export const P06_CFG: ModernCharConfig = {
  skin: "#eab994",
  hairColor: "#6c3c1e",
  hairStyle: "beanie",
  outfitStyle: "hoodie",
  topColor: "#c45f20",
  collarColor: "#6e310c",
  pantsColor: "#241914",
  accentColor: "#f09958",
  bag: "none",
  stubble: "full",
};

/** #07 — Jonas (Crisp off-white jacket, dark messy crop). */
export const P07_CFG: ModernCharConfig = {
  skin: "#f3c9a8",
  hairColor: "#2a1e18",
  hairStyle: "messy_crop",
  outfitStyle: "lab_coat",
  topColor: "#dce2ec",
  collarColor: "#333d52",
  pantsColor: "#1f2430",
  accentColor: "#9ab2d6",
  bag: "none",
  stubble: "light",
};

/** #08 — Hannah (Deep indigo sweater, long chestnut hair). */
export const P08_CFG: ModernCharConfig = {
  skin: "#f6d0b4",
  hairColor: "#4d291c",
  hairStyle: "long_hair",
  outfitStyle: "sweater",
  topColor: "#314680",
  collarColor: "#1a264a",
  pantsColor: "#171c2b",
  accentColor: "#7e9be8",
  bag: "none",
  stubble: "none",
};

/** #09 — Katrin (Plum zip-hoodie, auburn bob, glasses). */
export const P09_CFG: ModernCharConfig = {
  skin: "#f4cbb0",
  hairColor: "#8b3d24",
  hairStyle: "bob",
  outfitStyle: "zip_hoodie",
  topColor: "#6e377a",
  collarColor: "#3c1c45",
  pantsColor: "#1e1726",
  accentColor: "#c98be0",
  bag: "none",
  stubble: "none",
  glasses: true,
};

/** #10 — Markus (Charcoal sweater, spiky brown hair). */
export const P10_CFG: ModernCharConfig = {
  skin: "#edc19e",
  hairColor: "#462b1d",
  hairStyle: "spiky_sweep",
  outfitStyle: "sweater",
  topColor: "#535d70",
  collarColor: "#29303d",
  pantsColor: "#1a1f29",
  accentColor: "#97a6c2",
  bag: "none",
  stubble: "light",
};

/** All 10 contestants ordered strictly by terminal index 0..9 (Stations 01..10). */
export const ARENA_CAST: readonly ModernCharConfig[] = [
  HERO_CFG,    // 0 -> Station 01 (Lukas / DU)
  GREEDY_CFG,  // 1 -> Station 02 (Viktor / Der Gierige)
  CLARA_CFG,   // 2 -> Station 03 (Clara / OP)
  P04_CFG,     // 3 -> Station 04 (Laura)
  P05_CFG,     // 4 -> Station 05 (Dr. Weber)
  P06_CFG,     // 5 -> Station 06 (Tobias)
  P07_CFG,     // 6 -> Station 07 (Jonas)
  P08_CFG,     // 7 -> Station 08 (Hannah)
  P09_CFG,     // 8 -> Station 09 (Katrin)
  P10_CFG,     // 9 -> Station 10 (Markus)
];
