import type { ModernCharConfig } from "../../engine/modernChar";

/**
 * Episode 13 Protagonist — Lukas („Der Geist“).
 * Signature channel ochre/amber zip-hoodie (#e2a21e) + charcoal pants (#181d2c)
 * + spiky_crown hair + subtle stubble so he is unmistakably our channel hero
 * while popping cleanly against deep navy FBI / night-hacker interiors!
 */
export const LUKAS_CFG: ModernCharConfig = {
  skin: "#f6cfb0",
  hairColor: "#2d1d15",
  hairStyle: "spiky_crown",
  outfitStyle: "zip_hoodie",
  topColor: "#e2a21e",
  collarColor: "#1b2236",
  pantsColor: "#181d2c",
  accentColor: "#ffe066",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/**
 * Agentin Nora — FBI Cyber-Ermittlerin (8 Jahre Jagd auf den Geist).
 * Dark auburn-espresso hair in high bun, sharp dark FBI navy suit blazer,
 * crisp white shirt collar & cobalt badge trim.
 */
export const NORA_CFG: ModernCharConfig = {
  skin: "#f7d4b8",
  hairColor: "#462319",
  hairStyle: "bun",
  outfitStyle: "commander",
  topColor: "#142347",
  collarColor: "#f3f6fc",
  pantsColor: "#0f172b",
  accentColor: "#3b82f6",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Stern Lead FBI Agent (Interrogation Room Shot #01 & Apartment Raid Shots #13–#15). */
export const FBI_AGENT_LEAD_CFG: ModernCharConfig = {
  skin: "#f0c7a5",
  hairColor: "#171822",
  hairStyle: "side_part",
  outfitStyle: "commander",
  topColor: "#111932",
  collarColor: "#f0f4fa",
  pantsColor: "#0c1124",
  accentColor: "#9c2235",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** Second FBI Agent (Apartment Raid Shot #14–#15 & War Room Shot #25). */
export const FBI_AGENT_PARTNER_CFG: ModernCharConfig = {
  skin: "#e5b893",
  hairColor: "#221d1c",
  hairStyle: "messy_crop",
  outfitStyle: "commander",
  topColor: "#141d38",
  collarColor: "#edf2fa",
  pantsColor: "#0d1224",
  accentColor: "#2d4c8a",
  bag: "none",
  stubble: "light",
  underEyes: false,
  glasses: false,
  wristband: null,
};

/** FBI Director / Boss (Act 2 Shot #28 — bald, round glasses, grey-navy suit). */
export const FBI_DIRECTOR_CFG: ModernCharConfig = {
  skin: "#f2cbb0",
  hairColor: "#6d7484",
  hairStyle: "scientist_bald",
  outfitStyle: "commander",
  topColor: "#26314c",
  collarColor: "#f4f6fb",
  pantsColor: "#161d30",
  accentColor: "#6882b8",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: true,
  wristband: null,
};
