import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 17 — "Das russische Schlafexperiment" (`ep17-schlafexperiment`)
 * 100% German-localized cast built on the channel's canonical `modernChar.ts` + `fullChar3d.ts` rig.
 */

/** Recurring Channel Protagonist ("Du" — Night-Shift Microphone Operator) */
export const HERO_OP_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#331e14",
  hairStyle: "spiky_crown",
  outfitStyle: "sweater",
  topColor: "#4d5c66",
  collarColor: "#a7b6bf",
  pantsColor: "#232a30",
  accentColor: "#d6ad4a",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: "#d6ad4a", // Dad's vintage gold wristwatch
};

/** Prisoner 04 — Jonas (Your Little Brother, Day 0 Healthy & Hopeful) */
export const JONAS_DAY0_CFG: ModernCharConfig = {
  skin: "#f5ceb0",
  hairColor: "#4a3323",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#6b756c",
  collarColor: "#3a423b",
  pantsColor: "#313832",
  accentColor: "#b8bfb0",
  stubble: "none",
  underEyes: false,
  chestText: "04",
};

/** Prisoner 04 — Jonas (Day 5–15 Gaunt, Sleepless, Dark Hollow Eye Bags) */
export const JONAS_GAUNT_CFG: ModernCharConfig = {
  skin: "#dcd0ba",
  hairColor: "#422d1f",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#636d65",
  collarColor: "#353d36",
  pantsColor: "#2d342e",
  accentColor: "#adb5a6",
  stubble: "light",
  underEyes: true,
  chestText: "04",
};

/** Prisoner 01 — Older Bearded Political Prisoner */
export const PRISONER_01_CFG: ModernCharConfig = {
  skin: "#ebd0b6",
  hairColor: "#c8ccd0",
  hairStyle: "scientist_bald",
  outfitStyle: "sweater",
  topColor: "#5e6860",
  collarColor: "#343b36",
  pantsColor: "#2d332f",
  accentColor: "#aeb5a8",
  stubble: "beard",
  underEyes: false,
  chestText: "01",
};

/** Prisoner 01 — Gaunt Day 15 variant */
export const PRISONER_01_GAUNT_CFG: ModernCharConfig = {
  ...PRISONER_01_CFG,
  skin: "#d8cbb5",
  underEyes: true,
};

/** Prisoner 02 — Intense Dark-Haired Prisoner (The Screamer) */
export const PRISONER_02_CFG: ModernCharConfig = {
  skin: "#e8c5a6",
  hairColor: "#1b1a1f",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#59645f",
  collarColor: "#313936",
  pantsColor: "#2b312f",
  accentColor: "#a8b0a6",
  stubble: "full",
  underEyes: true,
  chestText: "02",
};

/** Prisoner 03 — Silver-Haired Intellectual with Round Glasses */
export const PRISONER_03_CFG: ModernCharConfig = {
  skin: "#ecc9ac",
  hairColor: "#989ca3",
  hairStyle: "scientist_part",
  outfitStyle: "sweater",
  topColor: "#616b66",
  collarColor: "#39423e",
  pantsColor: "#2e3532",
  accentColor: "#b5bdb4",
  stubble: "none",
  glasses: true,
  chestText: "03",
};

/** Prisoner 05 — Young Blond Prisoner */
export const PRISONER_05_CFG: ModernCharConfig = {
  skin: "#f1d2b6",
  hairColor: "#c9a85c",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#657068",
  collarColor: "#37403a",
  pantsColor: "#2f3631",
  accentColor: "#b4bcb0",
  stubble: "none",
  underEyes: true,
  chestText: "05",
};

/** Der Kommandant — Soviet-Era Base Commander */
export const COMMANDER_CFG: ModernCharConfig = {
  skin: "#ecc5a2",
  hairColor: "#3a322c",
  hairStyle: "commander_cap",
  outfitStyle: "commander",
  topColor: "#4f5c3a",
  collarColor: "#2c3520",
  pantsColor: "#2a3121",
  accentColor: "#d6b24c",
  stubble: "none",
};

/** Soviet Gas-Mask Guard / Soldier */
export const SOLDIER_CFG: ModernCharConfig = {
  skin: "#c9b39c",
  hairColor: "#2c3424",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#465239",
  collarColor: "#262e20",
  pantsColor: "#242b1f",
  accentColor: "#6f7c58",
  balaclava: true,
};

/** Infirmary Doctor / Nurse */
export const DOCTOR_CFG: ModernCharConfig = {
  skin: "#f3cdb0",
  hairColor: "#6e747e",
  hairStyle: "bun",
  outfitStyle: "lab_coat",
  topColor: "#e8eee9",
  collarColor: "#b7c6bd",
  pantsColor: "#323d38",
  accentColor: "#4e7a66",
  stubble: "none",
};

/** Panicked Scientist (Draws Pistol in Climax) */
export const SCIENTIST_PANIC_CFG: ModernCharConfig = {
  skin: "#ead0bc",
  hairColor: "#241b19",
  hairStyle: "spiky_sweep",
  outfitStyle: "lab_coat",
  topColor: "#e4e8e3",
  collarColor: "#2c3238",
  pantsColor: "#23272c",
  accentColor: "#4e565e",
  stubble: "full",
  underEyes: true,
};
