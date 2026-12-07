import { HERO_VARIANTS, type ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 2 Protagonist: Younger schoolboy adaptation of our channel hero style
 * (clean-shaven, no tired under-eye bags, no tactical crossbody shoulder bag —
 * fresh ochre-yellow hoodie matching the school/family story while keeping our exact face & hair style!)
 */
export const FINN_CFG: ModernCharConfig = {
  ...HERO_VARIANTS.C.cfg,
  outfitStyle: "hoodie",
  topColor: "#dba029",
  collarColor: "#b8821d",
  bag: "none",
  stubble: "none",
  underEyes: false,
  wristband: null,
};

/** Opa (Grandpa): white combed hair, neat white beard, round glasses, warm knit sweater */
export const OPA_CFG: ModernCharConfig = {
  skin: "#f2cbb0",
  hairColor: "#e6eaf0",
  hairStyle: "scientist_part",
  outfitStyle: "sweater",
  topColor: "#d8c7a8",
  collarColor: "#b8a382",
  pantsColor: "#2d323e",
  stubble: "beard",
  underEyes: false,
  glasses: true,
  wristband: null,
};

/** Mama: warm dark-brown bob, teal sweater */
export const MAMA_CFG: ModernCharConfig = {
  skin: "#f5cfb0",
  hairColor: "#3a251c",
  hairStyle: "bob",
  outfitStyle: "sweater",
  topColor: "#2d7c6b",
  collarColor: "#20594d",
  pantsColor: "#252b38",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Little sister Mia: warm ginger-blonde bob, bright coral-berry dress */
export const MIA_CFG: ModernCharConfig = {
  skin: "#f8d8bc",
  hairColor: "#d68232",
  hairStyle: "bob",
  outfitStyle: "dress",
  topColor: "#cf4858",
  collarColor: "#9c3240",
  pantsColor: "#2b2f3c",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
  headScale: 1.04,
};

/** Postman: crisp blue postal jacket, cap, crossbody mailbag */
export const POSTMAN_CFG: ModernCharConfig = {
  skin: "#eec19e",
  hairColor: "#2e221d",
  hairStyle: "guard_cap",
  outfitStyle: "zip_hoodie",
  topColor: "#2d6096",
  collarColor: "#1d3f66",
  pantsColor: "#1f2633",
  accentColor: "#f2c641",
  bag: "crossbody",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Neighbor frozen mid-sneeze (crisp warm face + powder-blue sweater so expression reads super clean!) */
export const SNEEZE_NEIGHBOR_CFG: ModernCharConfig = {
  skin: "#f0c8a8",
  hairColor: "#242b3d",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#6e9ec4",
  collarColor: "#4d789c",
  pantsColor: "#263750",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Elderly resident riding in the wooden wagon */
export const ELDER_CFG: ModernCharConfig = {
  skin: "#efc6a8",
  hairColor: "#cfd5df",
  hairStyle: "bun",
  outfitStyle: "sweater",
  topColor: "#7e5778",
  collarColor: "#5e3f5a",
  pantsColor: "#2d303d",
  stubble: "none",
  underEyes: true,
  glasses: true,
  wristband: null,
};

/** Shot #05: Purple-outfit dark-haired resident frozen rigid on sunlit sidewalk */
export const FROZEN_GIRL_CFG: ModernCharConfig = {
  skin: "#f6d2b4",
  hairColor: "#261a18",
  hairStyle: "long_hair",
  outfitStyle: "sweater",
  topColor: "#a83476",
  collarColor: "#752052",
  pantsColor: "#242230",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Shot #14: Frozen night resident in purple buttoned sweater with mustache/stubble */
export const FROZEN_MAN_CFG: ModernCharConfig = {
  skin: "#f0c6a6",
  hairColor: "#242230",
  hairStyle: "side_part",
  outfitStyle: "sweater",
  topColor: "#5e4e94",
  collarColor: "#3e3266",
  pantsColor: "#1d2233",
  stubble: "light",
  underEyes: true,
  glasses: false,
  wristband: null,
};

/** Diverse town residents / classmates */
export const TOWN_RESIDENTS: ModernCharConfig[] = [
  {
    skin: "#f4c8a4", hairColor: "#2b1d18", hairStyle: "side_part",
    outfitStyle: "hoodie", topColor: "#9e3e6e", collarColor: "#6b2648", pantsColor: "#222633",
    stubble: "beard", wristband: null,
  },
  {
    skin: "#eab994", hairColor: "#4d3222", hairStyle: "long_hair",
    outfitStyle: "sweater", topColor: "#4a6d8c", collarColor: "#334d66", pantsColor: "#232836",
    stubble: "none", wristband: null,
  },
  {
    skin: "#f6d2b2", hairColor: "#8c5b2b", hairStyle: "bob",
    outfitStyle: "dress", topColor: "#d48435", collarColor: "#9c5e20", pantsColor: "#232836",
    stubble: "none", wristband: null,
  },
  {
    skin: "#deb08a", hairColor: "#262024", hairStyle: "spiky_crown",
    outfitStyle: "hoodie", topColor: "#4f7a58", collarColor: "#36543d", pantsColor: "#1f2430",
    stubble: "light", glasses: true, wristband: null,
  },
  {
    skin: "#f2c6a2", hairColor: "#63412b", hairStyle: "side_part",
    outfitStyle: "zip_hoodie", topColor: "#6a528a", collarColor: "#493761", pantsColor: "#1f2430",
    stubble: "none", wristband: null,
  },
];
