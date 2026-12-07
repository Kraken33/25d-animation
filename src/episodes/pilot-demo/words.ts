import type { WordTiming } from "../../engine/types";

/**
 * Sample German narration timings for the 5-second platform verification demo.
 * Real episodes read this from `episodes/<slug>/voice/words.json`.
 */
export const DEMO_WORDS: WordTiming[] = [
  { w: "Stell", s: 0.15, e: 0.42 },
  { w: "dir", s: 0.42, e: 0.62 },
  { w: "vor:", s: 0.62, e: 0.95 },
  { w: "100", s: 1.05, e: 1.4, accent: true },
  { w: "Plätze.", s: 1.4, e: 1.85 },
  { w: "Doch", s: 2.0, e: 2.3 },
  { w: "der", s: 2.3, e: 2.48 },
  { w: "Computer", s: 2.48, e: 2.95 },
  { w: "zählt", s: 2.95, e: 3.35 },
  { w: "101", s: 3.35, e: 3.9, accent: true },
  { w: "Menschen.", s: 3.9, e: 4.7 },
];
