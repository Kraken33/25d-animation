import { HERO_VARIANTS, type HairStyle, type ModernCharConfig } from "../../engine/modernChar";

/** Approved Protagonist: Variant C (Ocker-Zip-Hoodie + Crossbody) */
export const HERO_CFG: ModernCharConfig = HERO_VARIANTS.C.cfg;

export const COMMANDER_CFG: ModernCharConfig = {
  skin: "#f2c6a0",
  hairColor: "#2d2420",
  hairStyle: "commander_cap",
  outfitStyle: "commander",
  topColor: "#4f643e",
  collarColor: "#334227",
  pantsColor: "#252b24",
  stubble: "light",
  underEyes: false,
  wristband: "#3ef5a3",
};

export const GUARD_CFG: ModernCharConfig = {
  skin: "#edc29c",
  hairColor: "#1b1d24",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#27334d",
  collarColor: "#171f30",
  pantsColor: "#181d29",
  stubble: "none",
  underEyes: false,
  wristband: "#3ef5a3",
};

export const SCIENTIST_1_CFG: ModernCharConfig = {
  skin: "#f2d0b6",
  hairColor: "#8c8279",
  hairStyle: "scientist_part",
  outfitStyle: "lab_coat",
  topColor: "#f0f3f7",
  collarColor: "#cfd7e3",
  pantsColor: "#1d222e",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};

export const SCIENTIST_2_CFG: ModernCharConfig = {
  skin: "#f0cbb0",
  hairColor: "#261614",
  hairStyle: "side_part",
  outfitStyle: "lab_coat",
  topColor: "#eef2f7",
  collarColor: "#cfd7e3",
  pantsColor: "#1d222e",
  stubble: "beard",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Diverse bunker resident generator (women with long hair/bobs & dresses, seniors, glasses, beards) */
export function makeDiverseCrowdMember(seed: number): ModernCharConfig {
  const s = Math.abs(seed);
  const isFemale = s % 3 === 0;
  const isSenior = s % 5 === 2;
  const tops = [
    "#4b6b82", "#7c4d66", "#587052", "#8a6042", "#4c5678",
    "#6b527a", "#3d6e70", "#825454", "#666b52", "#516180",
  ];
  const skins = ["#f6cda8", "#eec09a", "#f9dac0", "#e3b28c", "#c99570"];
  const hairMale: HairStyle[] = ["side_part", "spiky_crown", "messy_crop", "spiky_sweep", "scientist_bald"];
  const hairFemale: HairStyle[] = ["long_hair", "bob"];
  const hairColors = isSenior
    ? ["#aeb4bf", "#c5cad4"]
    : ["#2b1e18", "#4d3424", "#6e4728", "#8f6d4a", "#1e1a20"];

  return {
    skin: skins[s % skins.length],
    hairColor: hairColors[(s * 3) % hairColors.length],
    hairStyle: isFemale ? hairFemale[s % hairFemale.length] : hairMale[s % hairMale.length],
    outfitStyle: isFemale && s % 2 === 0 ? "dress" : s % 2 === 0 ? "hoodie" : "zip_hoodie",
    topColor: tops[(s * 5 + 1) % tops.length],
    collarColor: "#3f4756",
    pantsColor: "#1f2430",
    bag: "none",
    stubble: !isFemale && !isSenior && s % 3 === 1 ? "beard" : !isFemale && s % 4 === 0 ? "light" : "none",
    underEyes: isSenior,
    glasses: isSenior || s % 7 === 3,
    wristband: "#3ef5a3",
  };
}
