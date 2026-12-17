import type { UglyCharConfig } from "./uglyHead";

/**
 * Episode 16 — „Der Schatten“ (`ep16-der-schatten`)
 * Dedicated Ugly-Wonky Ricks Cast — vibrant colorful outfits matching
 * @outofthisworld_9's crisp readable palette!
 */

/** Protagonist — Suit Man ("Dietrich"): rich teal-slate suit, crisp white shirt, bright crimson tie, receding ugly tufts. */
export const HERO_UGLY_CFG: UglyCharConfig = {
  name: "Dietrich",
  archetype: "wonky_hero",
  skin: "#f2c69c",
  hairColor: "#241914",
  hairStyle: "ugly_receding",
  outfitStyle: "suit",
  topColor: "#2e5a63",
  shirtColor: "#faf6ee",
  tieColor: "#e0282a",
  pantsColor: "#23444c",
  shoeColor: "#1d1a1f",
  stubble: "patchy",
  moleSide: "left",
  slouch: 0.045,
  headScale: 1.04,
};

/** Lead Police Officer ("Kommissar Bernd") — crisp khaki-sage uniform, bright gold badge, peaked cap, heavy scruff. */
export const COP_LEAD_CFG: UglyCharConfig = {
  name: "Bernd",
  archetype: "wonky_cop",
  skin: "#ebb98c",
  hairColor: "#2c1f17",
  hairStyle: "police_cap",
  capColor: "#2d4358",
  outfitStyle: "police",
  topColor: "#6e8470",
  shirtColor: "#33464c",
  tieColor: "#1f2a36",
  pantsColor: "#2c3d4d",
  shoeColor: "#18181f",
  badgeColor: "#ffd447",
  stubble: "heavy_scruff",
  moleSide: "right",
  slouch: -0.04,
  headScale: 1.05,
};

/** Partner Police Officer ("Wachtmeister Uwe") — rich cobalt-navy police uniform, gold badge, peaked cap. */
export const COP_PARTNER_CFG: UglyCharConfig = {
  name: "Uwe",
  archetype: "wonky_cop",
  skin: "#f4caa4",
  hairColor: "#4a301e",
  hairStyle: "police_cap",
  capColor: "#243c5e",
  outfitStyle: "police",
  topColor: "#385b8a",
  shirtColor: "#e8eff7",
  tieColor: "#1a2840",
  pantsColor: "#223654",
  shoeColor: "#171820",
  badgeColor: "#ffd447",
  stubble: "patchy",
  moleSide: "left",
  slouch: 0.05,
  headScale: 1.02,
};

/** Surgeon ("Dr. Knorr") — vibrant surgical emerald scrubs, scrub cap, mint pleated mask, gaunt wonky face. */
export const SURGEON_CFG: UglyCharConfig = {
  name: "Dr. Knorr",
  archetype: "wonky_doc",
  skin: "#f2c8a2",
  hairColor: "#332319",
  hairStyle: "scrub_cap",
  capColor: "#24ba7e",
  outfitStyle: "scrubs",
  topColor: "#24b57c",
  shirtColor: "#168258",
  pantsColor: "#1c9466",
  shoeColor: "#1e3230",
  stubble: "none",
  surgicalMask: true,
  moleSide: "none",
  slouch: -0.03,
  headScale: 1.04,
};

/** Hospital Nurse / Assistant ("Pfleger Klaus") — bright sky-aqua scrubs, cyan cap, bewildered ugly eyes. */
export const NURSE_CFG: UglyCharConfig = {
  name: "Klaus",
  archetype: "wonky_nurse",
  skin: "#f6cfa9",
  hairColor: "#5e4128",
  hairStyle: "scrub_cap",
  capColor: "#54c2de",
  outfitStyle: "scrubs",
  topColor: "#52bed9",
  shirtColor: "#3694ad",
  pantsColor: "#3a98b3",
  shoeColor: "#22323b",
  stubble: "patchy",
  moleSide: "right",
  slouch: 0.04,
  headScale: 1.02,
};

/** Colorful ugly bystanders behind police tape + ER waiting patient! */
export const BYSTANDER_CFGS: UglyCharConfig[] = [
  {
    name: "Nachbar A",
    archetype: "wonky_bystander",
    skin: "#f0c29a",
    hairColor: "#332118",
    hairStyle: "ugly_combover",
    outfitStyle: "casual",
    topColor: "#b56a42",
    shirtColor: "#f2e8dc",
    pantsColor: "#333140",
    stubble: "patchy",
    moleSide: "right",
    slouch: 0.05,
  },
  {
    name: "Nachbar B",
    archetype: "wonky_bystander",
    skin: "#f5cea9",
    hairColor: "#784f2b",
    hairStyle: "ugly_mop",
    outfitStyle: "casual",
    topColor: "#5e86b0",
    shirtColor: "#ebf2fa",
    pantsColor: "#2b3545",
    stubble: "none",
    moleSide: "left",
    slouch: -0.04,
  },
  {
    name: "Nachbar C",
    archetype: "wonky_bystander",
    skin: "#e9b68c",
    hairColor: "#1f1a1f",
    hairStyle: "ugly_receding",
    outfitStyle: "casual",
    topColor: "#c49a45",
    shirtColor: "#f7eedc",
    pantsColor: "#2e2b36",
    stubble: "heavy_scruff",
    moleSide: "none",
    slouch: 0.03,
  },
];
