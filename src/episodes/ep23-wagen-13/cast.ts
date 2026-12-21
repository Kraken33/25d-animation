import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 23 — „Steig NIE in den leeren ICE-Wagen 13!“
 * 100% localized German 2D Bézier cast (`modernChar.ts`).
 *
 *   - JONAS_CFG  : DU / Protagonist (canonical spiky dark-brown hair, slate-blue zip hoodie)
 *   - CLARA_CFG  : Platz 41 across aisle (olive-green parka/sweater, chestnut bob, camera tablet)
 *   - FELIX_CFG  : Seat behind Jonas (gray hoodie, red backpack accent, vanishes after s19 blackout)
 *   - BRANDT_CFG : Threat #1 outside frosted Glastür (dark-navy suit, glasses, panicking)
 *   - WEBER_CFG  : Zugbegleiterin / False Savior (dark-blue crew vest, crimson neck scarf, bun, green keycard)
 */

export const JONAS_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#3a2419",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#366094",
  collarColor: "#1d3556",
  pantsColor: "#172030",
  accentColor: "#6cb5f5",
  bag: "crossbody",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

export const CLARA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#5a301e",
  hairStyle: "bob",
  outfitStyle: "hoodie",
  topColor: "#3d6a4c",
  collarColor: "#213d2a",
  pantsColor: "#1c2228",
  accentColor: "#85c79b",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};

export const FELIX_CFG: ModernCharConfig = {
  skin: "#f1c7a8",
  hairColor: "#462b1d",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#6c7684",
  collarColor: "#3c434d",
  pantsColor: "#1d222a",
  accentColor: "#e6483e", // matches his iconic red backpack left behind!
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};

export const BRANDT_CFG: ModernCharConfig = {
  skin: "#edc19e",
  hairColor: "#2b2528",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#22304a",
  collarColor: "#131b2b",
  pantsColor: "#151922",
  accentColor: "#8fa8cc",
  bag: "none",
  stubble: "full",
  underEyes: true,
  glasses: true,
};

export const WEBER_CFG: ModernCharConfig = {
  skin: "#f5ceb0",
  hairColor: "#3b2219",
  hairStyle: "bun",
  outfitStyle: "commander",
  topColor: "#1f3e6e",
  collarColor: "#d6293d", // signature DB-style crimson crew neck scarf!
  pantsColor: "#141d2e",
  accentColor: "#38d97c", // emerald keycard glow echo
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
};
