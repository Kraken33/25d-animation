import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 10 Protagonist — Jonas (20, broke student, KONTOSTAND: 0 €).
 * Crisp electric cyan/teal zip-hoodie pops cleanly against obsidian-gold vault,
 * crimson alarm light, and blinding white-gold jackpot explosion.
 */
export const JONAS_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#2a1d17",
  hairStyle: "spiky_sweep",
  outfitStyle: "zip_hoodie",
  topColor: "#1498a8",
  collarColor: "#0e303e",
  pantsColor: "#1c2230",
  accentColor: "#ffd23f",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Episode 10 Antagonist — Viktor (48, billionaire shark, VERMÖGEN: 2.000.000.000 €).
 * Tailored dark charcoal coat over crisp white shirt collar & crimson tie accent,
 * silver-slate swept hair, sharp glasses.
 */
export const VIKTOR_CFG: ModernCharConfig = {
  skin: "#efc4a2",
  hairColor: "#6d727c",
  hairStyle: "scientist_part",
  outfitStyle: "lab_coat",
  topColor: "#2c354a",
  collarColor: "#edf1f7",
  pantsColor: "#141822",
  accentColor: "#d42636",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/** Montage Pair 1 — Crying manipulator (left) & gullible partner (right) */
export const PAIR1_A_CFG: ModernCharConfig = {
  skin: "#f4ccb0",
  hairColor: "#3c231c",
  hairStyle: "long_hair",
  outfitStyle: "dress",
  topColor: "#8b4b7a",
  collarColor: "#5b2d50",
  pantsColor: "#2a1e2e",
  accentColor: "#e6b8d9",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

export const PAIR1_B_CFG: ModernCharConfig = {
  skin: "#e9bc98",
  hairColor: "#483022",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#a65b36",
  collarColor: "#6e381f",
  pantsColor: "#232632",
  accentColor: "#f0c878",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Montage Pair 2 — Fake-handshake friends (B smiles and betrays!) */
export const PAIR2_A_CFG: ModernCharConfig = {
  skin: "#f1c7a6",
  hairColor: "#221a18",
  hairStyle: "bob",
  outfitStyle: "hoodie",
  topColor: "#2f7d57",
  collarColor: "#1d5238",
  pantsColor: "#1f2530",
  accentColor: "#8be0b0",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

export const PAIR2_B_CFG: ModernCharConfig = {
  skin: "#e8b791",
  hairColor: "#2d201a",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#3a5a8c",
  collarColor: "#21375a",
  pantsColor: "#1b202b",
  accentColor: "#ffd23f",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Montage Pair 3 — Raging bully (left) & intimidated opponent (right) */
export const PAIR3_BULLY_CFG: ModernCharConfig = {
  skin: "#e4b28c",
  hairColor: "#1c1817",
  hairStyle: "spiky_crown",
  outfitStyle: "hoodie",
  topColor: "#7e2531",
  collarColor: "#4c141c",
  pantsColor: "#1a1b24",
  accentColor: "#e86452",
  bag: "none",
  stubble: "beard",
  underEyes: false,
  glasses: false,
  wristband: null,
};

export const PAIR3_OPP_CFG: ModernCharConfig = {
  skin: "#f3cdb1",
  hairColor: "#543b2a",
  hairStyle: "beanie",
  outfitStyle: "sweater",
  topColor: "#586842",
  collarColor: "#39442b",
  pantsColor: "#222630",
  accentColor: "#d9c27a",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/**
 * Diverse live spectator crowd watching the 100M Split-or-Steal arena duel
 * (inspired by ep05's high-retention 458K stadium crowd!).
 */
export const SPECTATOR_CFGS: ModernCharConfig[] = [
  {
    skin: "#f3ccb0",
    hairColor: "#d6a449",
    hairStyle: "long_hair",
    outfitStyle: "sweater",
    topColor: "#9c2d42",
    collarColor: "#691929",
    pantsColor: "#1b2234",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#e9bc98",
    hairColor: "#1e1a1b",
    hairStyle: "messy_crop",
    outfitStyle: "hoodie",
    topColor: "#28436e",
    collarColor: "#192c4a",
    pantsColor: "#151d2e",
    stubble: "light",
    glasses: false,
  },
  {
    skin: "#f1c9aa",
    hairColor: "#3b231c",
    hairStyle: "bob",
    outfitStyle: "dress",
    topColor: "#6e3d7a",
    collarColor: "#482452",
    pantsColor: "#1d1b2c",
    stubble: "none",
    glasses: true,
  },
  {
    skin: "#e2b08b",
    hairColor: "#261d19",
    hairStyle: "side_part",
    outfitStyle: "sweater",
    topColor: "#2e5e54",
    collarColor: "#1c3d36",
    pantsColor: "#18222a",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#f5d2b8",
    hairColor: "#757880",
    hairStyle: "scientist_bald",
    outfitStyle: "commander",
    topColor: "#2b3854",
    collarColor: "#1b2438",
    pantsColor: "#151c2c",
    stubble: "none",
    glasses: true,
  },
  {
    skin: "#eab994",
    hairColor: "#4a2c1d",
    hairStyle: "bun",
    outfitStyle: "sweater",
    topColor: "#b86b32",
    collarColor: "#7d451c",
    pantsColor: "#202430",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#f0c7a8",
    hairColor: "#1f1d24",
    hairStyle: "spiky_crown",
    outfitStyle: "zip_hoodie",
    topColor: "#394b75",
    collarColor: "#222f4d",
    pantsColor: "#171d2c",
    stubble: "light",
    glasses: false,
  },
  {
    skin: "#e6b48e",
    hairColor: "#63412c",
    hairStyle: "beanie",
    outfitStyle: "hoodie",
    topColor: "#4e6140",
    collarColor: "#324028",
    pantsColor: "#1b2128",
    stubble: "none",
    glasses: true,
  },
];
