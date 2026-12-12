import type { ModernCharConfig } from "../../engine/modernChar";
import {
  JONAS_CFG,
  JONAS_PALE_CFG,
  JONAS_REAL_CFG,
  PASSERBY_1_CFG,
  PASSERBY_2_CFG,
  WAITER_CFG,
} from "../ep08-drei-sekunden/cast";

export {
  JONAS_CFG,
  JONAS_PALE_CFG,
  JONAS_REAL_CFG,
  PASSERBY_1_CFG,
  PASSERBY_2_CFG,
  WAITER_CFG,
};

/**
 * Mara ("Шаттенлойфер" / Shadow-Walker inside the Mirror World).
 * Introduced subtly as Chekhov Clue #2 in Chapter 1B (frozen inside the bus window reflection,
 * finger to lips) and formally at the climax of Chapter 1D when she yanks Jonas through the
 * chrome bathroom faucet into the indigo Mirror World.
 *
 * Distinct visual silhouette & palette vs. Jonas (emerald sweater + auburn spiky hair):
 *   - Cool silver-platinum asymmetric bob hair (#d0dce8)
 *   - Deep plum-burgundy zip jacket (#5c1f3d) with obsidian collar (#1a1426)
 *   - Ice-cyan accent (#6ee2ea) & dark slate trousers (#191e2c)
 *   - Clean porcelain skin, zero under-eye bags, strong contrast against both warm street light
 *     and icy blue-silver Mirror World tiles.
 */
export const MARA_CFG: ModernCharConfig = {
  skin: "#f3d8c7",
  hairColor: "#241d36",
  hairStyle: "long_hair",
  outfitStyle: "zip_hoodie",
  topColor: "#7c264a",
  collarColor: "#dfd4e3",
  pantsColor: "#1b2030",
  accentColor: "#6ee2ea",
  bag: "none",
  stubble: "none",
  underEyes: false,
  glasses: false,
  wristband: "#6ee2ea",
};

/**
 * Reflection #47 inside the Infinite Double-Mirror Elevator (Chapter 2D Climax).
 * Darker weathered teal sweater, pale sleepless complexion, harsh under-eyes & light stubble
 * (the previous Jonas trapped behind the glass for a full year, hunting for his place back!).
 */
export const JONAS_47_CFG: ModernCharConfig = {
  ...JONAS_REAL_CFG,
  skin: "#e3cfc3",
  topColor: "#1a4d46",
  collarColor: "#cbd3dc",
  stubble: "light",
  underEyes: true,
};
