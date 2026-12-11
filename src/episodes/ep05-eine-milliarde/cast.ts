import { HERO_VARIANTS, type ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 5 Protagonist: Кирилл / Lukas (#47).
 * Vivid warm orange-ochre zip-hoodie pops sharply against the midnight-blue voting arena
 * (matching reference hero #47 orange silhouette + our channel Hero Variant C continuity).
 */
export const HERO_CFG: ModernCharConfig = {
  ...HERO_VARIANTS.C.cfg,
  hairStyle: "spiky_crown",
  hairColor: "#261b17",
  outfitStyle: "zip_hoodie",
  topColor: "#e27d1c",
  collarColor: "#a8520b",
  pantsColor: "#1d2436",
  accentColor: "#ffdc73",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Bulky intimidating Fighter (#60) who threatens the arena in Act 2 and rages in Act 5.
 */
export const FIGHTER_CFG: ModernCharConfig = {
  skin: "#e3b38f",
  hairColor: "#18161c",
  hairStyle: "messy_crop",
  outfitStyle: "hoodie",
  topColor: "#1c2333",
  collarColor: "#111622",
  pantsColor: "#141924",
  accentColor: "#9aa8be",
  bag: "none",
  stubble: "full",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Crying Woman in crimson cardigan who begs for pity in Act 2 and flips to ecstatic smile in Act 5.
 */
export const WOMAN_CFG: ModernCharConfig = {
  skin: "#f5cfb4",
  hairColor: "#d9a94c",
  hairStyle: "long_hair",
  outfitStyle: "sweater",
  topColor: "#9c2838",
  collarColor: "#6e1824",
  pantsColor: "#1e2433",
  accentColor: "#f0c878",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Slick Businessman (#18) in navy suit & glasses who promises $10M each in Act 2.
 */
export const BIZ_CFG: ModernCharConfig = {
  skin: "#f0c6a8",
  hairColor: "#1b1c24",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#1c2a4d",
  collarColor: "#e6ecf5",
  pantsColor: "#151d33",
  accentColor: "#63b3ed",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/**
 * Distinct greedy arena participants seated around the $1B glass cube.
 * Kept in cool navy/slate/plum/teal tones so Hero #47's orange hoodie hits like a beacon at 45s.
 */
export const CROWD_CFGS: ModernCharConfig[] = [
  // 0: Blonde smug rival
  {
    skin: "#f2c8a8",
    hairColor: "#cfa046",
    hairStyle: "side_part",
    outfitStyle: "sweater",
    topColor: "#2a3c5e",
    collarColor: "#1a2842",
    pantsColor: "#181f2e",
    stubble: "none",
    glasses: false,
  },
  // 1: Dark-haired scowling participant (front row)
  {
    skin: "#e8bb99",
    hairColor: "#221a18",
    hairStyle: "messy_crop",
    outfitStyle: "hoodie",
    topColor: "#25344f",
    collarColor: "#182338",
    pantsColor: "#161d2b",
    stubble: "light",
    glasses: false,
  },
  // 2: Glasses strategist
  {
    skin: "#efC5a6",
    hairColor: "#2e221d",
    hairStyle: "scientist_part",
    outfitStyle: "sweater",
    topColor: "#32445e",
    collarColor: "#212e42",
    pantsColor: "#1a202e",
    stubble: "none",
    glasses: true,
  },
  // 3: Woman with bob
  {
    skin: "#f3cbb0",
    hairColor: "#3a251c",
    hairStyle: "bob",
    outfitStyle: "sweater",
    topColor: "#423359",
    collarColor: "#2d2140",
    pantsColor: "#1a1f2d",
    stubble: "none",
    glasses: false,
  },
  // 4: Bearded cynic
  {
    skin: "#d8a682",
    hairColor: "#1f1c20",
    hairStyle: "spiky_sweep",
    outfitStyle: "zip_hoodie",
    topColor: "#274552",
    collarColor: "#19303b",
    pantsColor: "#171f2b",
    stubble: "full",
    glasses: false,
  },
  // 5: Woman with bun
  {
    skin: "#eabfa0",
    hairColor: "#261c1a",
    hairStyle: "bun",
    outfitStyle: "hoodie",
    topColor: "#304b4a",
    collarColor: "#1f3433",
    pantsColor: "#18202c",
    stubble: "none",
    glasses: true,
  },
  // 6: Older bald investor
  {
    skin: "#e6b895",
    hairColor: "#5a5c66",
    hairStyle: "scientist_bald",
    outfitStyle: "sweater",
    topColor: "#3b3e52",
    collarColor: "#272a38",
    pantsColor: "#1a1d29",
    stubble: "light",
    glasses: true,
  },
  // 7: Spiky youth in slate hoodie
  {
    skin: "#f1c7a8",
    hairColor: "#33221a",
    hairStyle: "spiky_crown",
    outfitStyle: "hoodie",
    topColor: "#2d3c59",
    collarColor: "#1d2940",
    pantsColor: "#171e2c",
    stubble: "none",
    glasses: false,
  },
];
