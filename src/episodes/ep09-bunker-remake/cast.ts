import type { HairStyle, ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 09 Remake Protagonist ("Du" / Finn — upgraded Ochre Zip-Hoodie hero).
 * Built for the latest flat2D 3x-supersampled Bezier rig: clean youthful face
 * (zero stubble / zero under-eye bags), rich warm ochre zip-hoodie + crossbody strap
 * for maximum silhouette & color contrast against cold bunker steel, crimson alarms,
 * and bright blue daylight sky.
 */
export const HERO_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#3a2419",
  hairStyle: "messy_crop",
  outfitStyle: "zip_hoodie",
  topColor: "#d89226",
  collarColor: "#505a70",
  pantsColor: "#1f2434",
  accentColor: "#e85f2c",
  bag: "crossbody",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: "#3ef5a3",
};

/** Bunker Commander — olive tactical uniform, peaked cap, emerald biometric wristband */
export const COMMANDER_CFG: ModernCharConfig = {
  skin: "#efc29e",
  hairColor: "#2d2420",
  hairStyle: "commander_cap",
  outfitStyle: "commander",
  topColor: "#485d3c",
  collarColor: "#2b3923",
  pantsColor: "#212722",
  accentColor: "#d6a84a",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: "#3ef5a3",
};

/** Security Guard #1 (Left / Scanner) */
export const GUARD_1_CFG: ModernCharConfig = {
  skin: "#ecc09b",
  hairColor: "#1a1c24",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#25334f",
  collarColor: "#141d30",
  pantsColor: "#171d2b",
  accentColor: "#4fb4ff",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: "#3ef5a3",
};

/** Security Guard #2 (Right / Airlock) */
export const GUARD_2_CFG: ModernCharConfig = {
  skin: "#dfa983",
  hairColor: "#261f1c",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#222f4a",
  collarColor: "#131b2c",
  pantsColor: "#161c28",
  accentColor: "#4fb4ff",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: "#3ef5a3",
};

/** Observation Lab Lead Scientist (writes clipboard note: "Testperson 1 nach 9 Min.") */
export const SCIENTIST_1_CFG: ModernCharConfig = {
  skin: "#f2d1b8",
  hairColor: "#8e8882",
  hairStyle: "scientist_part",
  outfitStyle: "lab_coat",
  topColor: "#f3f6fa",
  collarColor: "#c5d1e0",
  pantsColor: "#1d2330",
  accentColor: "#2e74a8",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/** Observation Lab Researcher #2 (presses the red reset button -> 49 PLÄTZE / 50 MENSCHEN) */
export const SCIENTIST_2_CFG: ModernCharConfig = {
  skin: "#ecc4a5",
  hairColor: "#281915",
  hairStyle: "side_part",
  outfitStyle: "lab_coat",
  topColor: "#eef2f8",
  collarColor: "#c3cfe0",
  pantsColor: "#1d222e",
  accentColor: "#c83b3b",
  bag: "none",
  stubble: "beard",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Diverse bunker resident generator (all wearing glowing emerald #3ef5a3 wristbands) */
export function makeDiverseCrowdMember(seed: number): ModernCharConfig {
  const s = Math.abs(seed);
  const isFemale = s % 3 === 0;
  const isSenior = s % 5 === 2;
  const tops = [
    "#44677e",
    "#7c4962",
    "#536e4f",
    "#82573e",
    "#475375",
    "#684e78",
    "#39696b",
    "#7f5050",
    "#60664d",
    "#4c5e7d",
  ];
  const skins = ["#f5cba7", "#ecbe99", "#f8d8be", "#e0af8a", "#c8936e"];
  const hairMale: HairStyle[] = [
    "side_part",
    "spiky_crown",
    "messy_crop",
    "spiky_sweep",
    "scientist_bald",
  ];
  const hairFemale: HairStyle[] = ["long_hair", "bob"];
  const hairColors = isSenior
    ? ["#aeb4bf", "#c5cad4"]
    : ["#2b1e18", "#4d3424", "#6e4728", "#8f6d4a", "#1e1a20"];

  return {
    skin: skins[s % skins.length],
    hairColor: hairColors[(s * 3) % hairColors.length],
    hairStyle: isFemale
      ? hairFemale[s % hairFemale.length]
      : hairMale[s % hairMale.length],
    outfitStyle:
      isFemale && s % 2 === 0
        ? "dress"
        : s % 3 === 1
        ? "sweater"
        : s % 2 === 0
        ? "hoodie"
        : "zip_hoodie",
    topColor: tops[(s * 5 + 1) % tops.length],
    collarColor: "#3a4252",
    pantsColor: "#1e2330",
    bag: "none",
    stubble:
      !isFemale && !isSenior && s % 3 === 1
        ? "beard"
        : !isFemale && s % 4 === 0
        ? "light"
        : "none",
    underEyes: isSenior,
    glasses: isSenior || s % 7 === 3,
    wristband: "#3ef5a3",
  };
}
