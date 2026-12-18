import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 20 ("DER BANKTRESOR: 10 Millionen — 1 Million fehlt") — 2D Bézier Cast (modernChar.ts).
 *
 * Canonical Channel Protagonist (Lukas / "Du"):
 *   - Warm ochre zip-hoodie (#d89226) + spiky dark-brown hair (#3a2419) + subtle chin stubble
 *   - Enters the vault wearing his black backpack (HERO_BAG_CFG); after dumping it empty on the
 *     steel table in Act 2, switches cleanly to HERO_CFG (bag: "none") for Acts 2–5.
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
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Lukas entering the bank vault wearing his backpack (Act 1 – Act 2 s12). */
export const HERO_BAG_CFG: ModernCharConfig = {
  ...HERO_CFG,
  bag: "backpack",
};

/** Viktor — ruthless heist boss (dark tailored coat/sweater, crimson collar, full stubble). */
export const VIKTOR_CFG: ModernCharConfig = {
  skin: "#efc29e",
  hairColor: "#252932",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#1d2432",
  collarColor: "#b91c1c",
  pantsColor: "#141822",
  accentColor: "#dc2626",
  bag: "none",
  stubble: "full",
  underEyes: false,
  glasses: false,
};

/** Marco — heavy muscle enforcer (dark beanie, olive tactical zip-hoodie, full stubble). */
export const MARCO_CFG: ModernCharConfig = {
  skin: "#e9bc97",
  hairColor: "#28221e",
  hairStyle: "beanie",
  outfitStyle: "zip_hoodie",
  topColor: "#3f5236",
  collarColor: "#24301e",
  pantsColor: "#1e221c",
  accentColor: "#c89b44",
  bag: "none",
  stubble: "full",
  underEyes: false,
  glasses: false,
};

/** Nina — crew hacker operating the money-scanner tablet (chestnut bob, burgundy hoodie). */
export const NINA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#4b2419",
  hairStyle: "bob",
  outfitStyle: "hoodie",
  topColor: "#7e243a",
  collarColor: "#471320",
  pantsColor: "#1b1926",
  accentColor: "#f472b6",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};

/** Tobias — demolitions & safecracker opening the 10 aluminum suitcases (messy dark-blonde, slate jacket). */
export const TOBIAS_CFG: ModernCharConfig = {
  skin: "#f2c8a6",
  hairColor: "#8c6b3a",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#3b4e6b",
  collarColor: "#212c3e",
  pantsColor: "#1b212c",
  accentColor: "#60a5fa",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
};

export const EP20_CAST: readonly ModernCharConfig[] = [
  HERO_BAG_CFG, // 0: Lukas (with backpack in Act 1–2)
  HERO_CFG,     // 1: Lukas (no bag after dumping backpack in Act 2–5)
  VIKTOR_CFG,   // 2: Viktor (Boss)
  MARCO_CFG,    // 3: Marco (Muscle)
  NINA_CFG,     // 4: Nina (Hacker)
  TOBIAS_CFG,   // 5: Tobias (Safecracker)
];
