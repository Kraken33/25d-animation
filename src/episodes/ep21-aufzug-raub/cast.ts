import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 21 ("AUFZUG 07: Der Milliarden-Koffer") — 2D Bézier Cast (modernChar.ts).
 * 100% German localized cast, 7 total passengers in Elevator 07:
 *   1. Viktor Falk (Der reichste Mann der Welt / Protagonist — canonical hero face in bespoke suit)
 *   2. Henrik Vogt (Sicherheitschef — mole)
 *   3–7. 5 Tech-Summit guests (Elena, Dr. Weber, Hannah, Jonas, Laura)
 * Plus: Gas-masked accomplice (Act 3 & Act 5) and 2 German POLIZEI officers (Act 5).
 */

/** Canonical channel protagonist as the richest man on Earth (Viktor Falk) in bespoke summit suit. */
export const HERO_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#3a2419",
  hairStyle: "spiky_crown",
  outfitStyle: "commander",
  topColor: "#28416b",
  collarColor: "#f7f8fc",
  pantsColor: "#141c2c",
  accentColor: "#f2c44e",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: "#f2c44e",
};

/** Sicherheitschef (Henrik Vogt) — loyal-looking head of security & secret mastermind mole. */
export const CHIEF_CFG: ModernCharConfig = {
  skin: "#efc3a0",
  hairColor: "#2e3542",
  hairStyle: "side_part",
  outfitStyle: "guard",
  topColor: "#3d4758",
  collarColor: "#dce3ee",
  pantsColor: "#191f2a",
  accentColor: "#d94e4e",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
};

/** Guest #1: Elena — fierce tech-summit exec ("Was bringt uns dein Chip, wenn wir hier ersticken?!"). */
export const ELENA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#5b2c1d",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#1d7c86",
  collarColor: "#124c54",
  pantsColor: "#1f2633",
  accentColor: "#79dbe4",
  bag: "none",
  stubble: "none",
};

/** Guest #2: Dr. Weber — silver-haired summit investor with glasses. */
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
  glasses: true,
};

/** Guest #3: Hannah — burgundy dress/blazer, long dark hair. */
export const HANNAH_CFG: ModernCharConfig = {
  skin: "#f5cdb0",
  hairColor: "#271916",
  hairStyle: "long_hair",
  outfitStyle: "dress",
  topColor: "#8f2942",
  collarColor: "#521625",
  pantsColor: "#1e1b26",
  accentColor: "#e6738e",
  bag: "none",
  stubble: "none",
};

/** Guest #4: Jonas — young startup founder in slate zip-hoodie. */
export const JONAS_CFG: ModernCharConfig = {
  skin: "#f0c5a3",
  hairColor: "#3c2b1f",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#4c5b73",
  collarColor: "#2c3647",
  pantsColor: "#1d222c",
  accentColor: "#89a3c9",
  bag: "none",
  stubble: "light",
};

/** Guest #5: Laura — amber-rust blazer/sweater, blonde bun, glasses. */
export const LAURA_CFG: ModernCharConfig = {
  skin: "#f6d1b5",
  hairColor: "#c79444",
  hairStyle: "bun",
  outfitStyle: "sweater",
  topColor: "#b85835",
  collarColor: "#73341d",
  pantsColor: "#291e1a",
  accentColor: "#f0a584",
  bag: "none",
  stubble: "none",
  glasses: true,
};

/** All 5 summit guests (together with Hero + Sicherheitschef = 7 trapped people in Elevator 07). */
export const CABIN_GUESTS: readonly ModernCharConfig[] = [
  ELENA_CFG,
  WEBER_CFG,
  HANNAH_CFG,
  JONAS_CFG,
  LAURA_CFG,
];

/** Masked accomplice in dark slate tactical hoodie + balaclava + 2D Bézier tactical gas mask. */
export const THIEF_CFG: ModernCharConfig = {
  skin: "#e0b898",
  hairColor: "#141822",
  hairStyle: "beanie",
  outfitStyle: "hoodie",
  topColor: "#222a3a",
  collarColor: "#131822",
  pantsColor: "#141924",
  accentColor: "#63738f",
  bag: "none",
  stubble: "none",
  balaclava: true,
  gasMask: true,
};

/** German Police Officer #1 (Act 5 lobby arrest & outside takedown). */
export const POLICE_1_CFG: ModernCharConfig = {
  skin: "#f0c6a4",
  hairColor: "#252932",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#152b4f",
  collarColor: "#9cc5ff",
  pantsColor: "#101c33",
  accentColor: "#4ea3ff",
  chestText: "POLIZEI",
  bag: "none",
  stubble: "light",
};

/** German Police Officer #2 (Act 5). */
export const POLICE_2_CFG: ModernCharConfig = {
  skin: "#f5cfb4",
  hairColor: "#473222",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#152b4f",
  collarColor: "#9cc5ff",
  pantsColor: "#101c33",
  accentColor: "#4ea3ff",
  chestText: "POLIZEI",
  bag: "none",
  stubble: "none",
};
