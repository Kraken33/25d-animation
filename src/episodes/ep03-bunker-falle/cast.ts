import { HERO_VARIANTS, type ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 3 Protagonist: Channel Variant C survivor look
 * Warm olive-ochre zip hoodie, messy spiky crop, clean character continuity.
 */
export const HERO_CFG: ModernCharConfig = {
  ...HERO_VARIANTS.C.cfg,
  outfitStyle: "zip_hoodie",
  topColor: "#637a46",
  collarColor: "#465930",
  pantsColor: "#232833",
  accentColor: "#dba029",
  bag: "none",
  stubble: "light",
  underEyes: false,
  wristband: null,
};

/** Same protagonist after weeks in bunker isolation (clean face matching ORIG; tension carried by real 3D lighting & brows!) */
export const HERO_TIRED_CFG: ModernCharConfig = {
  ...HERO_CFG,
  underEyes: false,
};

/** Shot #02: Laughing suburban neighbor over the garden fence */
export const NEIGHBOR_CFG: ModernCharConfig = {
  skin: "#f2c6a2",
  hairColor: "#4b3222",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#9c6d42",
  collarColor: "#754f2e",
  pantsColor: "#2a2f3a",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Infected figures: cold ashen-grey pallor, sunken under-eyes, muted dark clothing */
export const INFECTED_CFGS: ModernCharConfig[] = [
  {
    skin: "#9ba8ad",
    hairColor: "#1d222b",
    hairStyle: "spiky_crown",
    outfitStyle: "hoodie",
    topColor: "#2c3442",
    collarColor: "#1d232e",
    pantsColor: "#171c26",
    stubble: "none",
    underEyes: true,
    wristband: null,
  },
  {
    skin: "#8f9ca3",
    hairColor: "#1a1e26",
    hairStyle: "messy_crop",
    outfitStyle: "sweater",
    topColor: "#353d4a",
    collarColor: "#232933",
    pantsColor: "#181d26",
    stubble: "light",
    underEyes: true,
    wristband: null,
  },
  {
    skin: "#96a2a6",
    hairColor: "#222630",
    hairStyle: "bob",
    outfitStyle: "hoodie",
    topColor: "#28323d",
    collarColor: "#1b222b",
    pantsColor: "#151a22",
    stubble: "none",
    underEyes: true,
    wristband: null,
  },
  {
    skin: "#8a969e",
    hairColor: "#171b24",
    hairStyle: "side_part",
    outfitStyle: "zip_hoodie",
    topColor: "#313745",
    collarColor: "#1e232e",
    pantsColor: "#161a24",
    stubble: "none",
    underEyes: true,
    wristband: null,
  },
  {
    skin: "#93a0a6",
    hairColor: "#1e2129",
    hairStyle: "long_hair",
    outfitStyle: "sweater",
    topColor: "#2a303b",
    collarColor: "#1b2029",
    pantsColor: "#151921",
    stubble: "none",
    underEyes: true,
    wristband: null,
  },
];
