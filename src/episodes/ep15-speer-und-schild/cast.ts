import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 15 — „Der Speer und der Schild“ (`ep15-speer-und-schild`)
 * Master Character Cast built on our stylized `fullChar3d` cartoon rig,
 * faithfully matching every silhouette & palette of wBjro0wrHpI.
 */

/** The Blacksmith (Meister Heinrich) — grey medieval tunic + leather apron (3D), scruffy chin stubble. */
export const BLACKSMITH_CFG: ModernCharConfig = {
  skin: "#efc29e",
  hairColor: "#3d2518",
  hairStyle: "messy_crop",
  outfitStyle: "sweater",
  topColor: "#a29c92",
  collarColor: "#615b52",
  pantsColor: "#2a231e",
  accentColor: "#573924",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** The Red King (König Konrad — Spear Owner) — royal crimson robe, dark beard, gold accents + 3D jewelled peak crown. */
export const RED_KING_CFG: ModernCharConfig = {
  skin: "#f4c9a4",
  hairColor: "#331b11",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#94141d",
  collarColor: "#5e0b12",
  pantsColor: "#3d0a0f",
  accentColor: "#eab932",
  bag: "none",
  stubble: "beard",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** The Blue King (König Albrecht — Shield Owner) — cobalt royal tunic, silver-grey hair & stubble + 3D castle crown. */
export const BLUE_KING_CFG: ModernCharConfig = {
  skin: "#f0c3a0",
  hairColor: "#7c8594",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#1b45a3",
  collarColor: "#102b69",
  pantsColor: "#0e2252",
  accentColor: "#dce1ec",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Foreground Red Army Soldiers (Hero close-ups in s15, s22, s24) — crimson belted tunics + 3D kettle helmets. */
export const RED_SOLDIER_CFGS: ModernCharConfig[] = [
  {
    skin: "#f0c39e",
    hairColor: "#2c1a12",
    hairStyle: "messy_crop",
    outfitStyle: "guard",
    topColor: "#8c1a22",
    collarColor: "#540f15",
    pantsColor: "#2e1216",
    accentColor: "#c8962e",
    stubble: "beard",
  },
  {
    skin: "#f5cfb0",
    hairColor: "#4a2c1a",
    hairStyle: "side_part",
    outfitStyle: "guard",
    topColor: "#961e26",
    collarColor: "#540f15",
    pantsColor: "#2e1216",
    accentColor: "#c8962e",
    stubble: "light",
  },
  {
    skin: "#e3b38d",
    hairColor: "#1f1512",
    hairStyle: "messy_crop",
    outfitStyle: "guard",
    topColor: "#851820",
    collarColor: "#4f0d13",
    pantsColor: "#2c1114",
    accentColor: "#c8962e",
    stubble: "none",
  },
];

/** Foreground Blue Army Soldiers (Hero close-ups in s22, s23) — cobalt belted tunics + 3D kettle helmets. */
export const BLUE_SOLDIER_CFGS: ModernCharConfig[] = [
  {
    skin: "#f3cba8",
    hairColor: "#2a2320",
    hairStyle: "messy_crop",
    outfitStyle: "guard",
    topColor: "#1e4aa8",
    collarColor: "#102a63",
    pantsColor: "#102047",
    accentColor: "#c4cbd9",
    stubble: "none",
  },
  {
    skin: "#e8b994",
    hairColor: "#4a382c",
    hairStyle: "side_part",
    outfitStyle: "guard",
    topColor: "#1a4296",
    collarColor: "#0e2559",
    pantsColor: "#0e1d42",
    accentColor: "#c4cbd9",
    stubble: "light",
  },
  {
    skin: "#f6d4b8",
    hairColor: "#201b1a",
    hairStyle: "messy_crop",
    outfitStyle: "guard",
    topColor: "#2352b5",
    collarColor: "#122d6b",
    pantsColor: "#102047",
    accentColor: "#c4cbd9",
    stubble: "beard",
  },
];

/** Secret Night Messenger — Red Kingdom (s28, s30). */
export const RED_MESSENGER_CFG: ModernCharConfig = {
  skin: "#f2c9a6",
  hairColor: "#75141c",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#8c1a24",
  collarColor: "#540f15",
  pantsColor: "#291216",
  accentColor: "#e6b83c",
  stubble: "none",
};

/** Secret Night Messenger — Blue Kingdom (s28, s30). */
export const BLUE_MESSENGER_CFG: ModernCharConfig = {
  skin: "#f0c6a2",
  hairColor: "#14357d",
  hairStyle: "guard_cap",
  outfitStyle: "guard",
  topColor: "#1e4ba8",
  collarColor: "#112b66",
  pantsColor: "#0f1e45",
  accentColor: "#d6dce8",
  stubble: "none",
};
