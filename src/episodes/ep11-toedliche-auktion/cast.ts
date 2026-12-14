import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 11 Organizer / Mastermind — Lukas (20, starts with $0, walks out with +$8.9B!).
 * Iconic signal amber-gold tailored jacket with obsidian collar & luminous gold trim —
 * echoes Ep05's high-contrast orange-gold Lukas silhouette so he pops off dark mahogany & emerald!
 */
export const HOST_LUKAS_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#261a14",
  hairStyle: "spiky_sweep",
  outfitStyle: "commander",
  topColor: "#d98218",
  collarColor: "#141824",
  pantsColor: "#121520",
  accentColor: "#ffe066",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Rival 1 — Markus (44, Tech Billionaire, $15B net worth, Paddle #07).
 * Sleek steel-navy executive coat, crisp ivory shirt collar, silver-swept hair, sharp glasses.
 */
export const MARKUS_CFG: ModernCharConfig = {
  skin: "#f0c6a4",
  hairColor: "#7c8391",
  hairStyle: "scientist_part",
  outfitStyle: "lab_coat",
  topColor: "#1f3252",
  collarColor: "#f4f6fa",
  pantsColor: "#131926",
  accentColor: "#38b6ff",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/**
 * Rival 2 — Heinrich (52, Oil Tycoon, $12B net worth, Paddle #14).
 * Heavy deep-burgundy executive coat, thick dark beard, amber-gold collar accent.
 */
export const HEINRICH_CFG: ModernCharConfig = {
  skin: "#e6b48c",
  hairColor: "#261f1d",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#6e1d29",
  collarColor: "#f7d469",
  pantsColor: "#1c1317",
  accentColor: "#ff9b3d",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * 8 Distinct Ultra-Rich VIP Auction Guests filling the mahogany tiered rows.
 */
export const VIP_GUEST_CFGS: ModernCharConfig[] = [
  {
    skin: "#f3ccb0",
    hairColor: "#d9a94e",
    hairStyle: "bun",
    outfitStyle: "dress",
    topColor: "#7e1d36",
    collarColor: "#f5d061",
    pantsColor: "#2b1019",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#e7b894",
    hairColor: "#1e1a1b",
    hairStyle: "side_part",
    outfitStyle: "commander",
    topColor: "#1d273b",
    collarColor: "#eef2f8",
    pantsColor: "#111622",
    stubble: "light",
    glasses: true,
  },
  {
    skin: "#f2cab0",
    hairColor: "#3c231c",
    hairStyle: "long_hair",
    outfitStyle: "dress",
    topColor: "#165c48",
    collarColor: "#e6c45a",
    pantsColor: "#0e2920",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#e0ad87",
    hairColor: "#8c8f96",
    hairStyle: "scientist_bald",
    outfitStyle: "lab_coat",
    topColor: "#2e2438",
    collarColor: "#f4f1ea",
    pantsColor: "#18131f",
    stubble: "beard",
    glasses: true,
  },
  {
    skin: "#f4ceb2",
    hairColor: "#241d20",
    hairStyle: "bob",
    outfitStyle: "dress",
    topColor: "#2a3568",
    collarColor: "#f0d47a",
    pantsColor: "#151a36",
    stubble: "none",
    glasses: false,
  },
  {
    skin: "#e9ba95",
    hairColor: "#543825",
    hairStyle: "messy_crop",
    outfitStyle: "sweater",
    topColor: "#633622",
    collarColor: "#e8d2a8",
    pantsColor: "#221814",
    stubble: "light",
    glasses: false,
  },
  {
    skin: "#f1c7a8",
    hairColor: "#b88a44",
    hairStyle: "long_hair",
    outfitStyle: "dress",
    topColor: "#5e2969",
    collarColor: "#f5d76e",
    pantsColor: "#241029",
    stubble: "none",
    glasses: true,
  },
  {
    skin: "#dfac86",
    hairColor: "#1d1b1e",
    hairStyle: "spiky_crown",
    outfitStyle: "commander",
    topColor: "#243b36",
    collarColor: "#f2e8cf",
    pantsColor: "#13211e",
    stubble: "none",
    glasses: false,
  },
];
