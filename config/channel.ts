/**
 * Global channel configuration for German 2.5D animated shorts.
 * Designed for cross-posting across YouTube Shorts, TikTok Creator Rewards (DE), and Instagram Reels.
 */

export const VIDEO_SPEC = {
  width: 1080,
  height: 1920,
  fps: 30,
  /** 2K export scale (--scale 1.3333 -> 1440x2560) for maximum YouTube/TikTok compression headroom */
  export2KScale: 1.3333,
  /** Target duration range in seconds: >60s required for TikTok Creator Rewards (DE) */
  targetMinSeconds: 65,
  targetIdealMaxSeconds: 95,
  hardMaxSeconds: 175,
} as const;

/**
 * 16:9 Widescreen Long-Form YouTube specification (8–12 min mid-roll monetization format).
 */
export const LONG_VIDEO_SPEC = {
  width: 1920,
  height: 1080,
  fps: 30,
  targetMinSeconds: 495,
  targetIdealMaxSeconds: 660,
} as const;

export const AUDIO_SPEC = {
  sampleRate: 48000,
  targetLufs: -15.0,
  truePeakCeilingDb: -1.2,
  /** Music ducking depth (dB) whenever voice is active */
  voiceDuckDb: -3.5,
} as const;

/**
 * UI safe-zone margins in pixels at 1080x1920 reference resolution.
 * Keep subtitles, 3D monitors, timers, and key character faces inside the combined safe box
 * so neither YouTube Shorts, TikTok, nor Reels UI covers critical storytelling elements.
 */
export const SAFE_ZONES = {
  youtubeShorts: {
    top: 200,
    bottom: 390,
    left: 60,
    right: 170,
  },
  tiktok: {
    top: 230,
    bottom: 440,
    left: 60,
    right: 185,
  },
  instagramReels: {
    top: 230,
    bottom: 430,
    left: 60,
    right: 170,
  },
  /** Strict union of all three platforms — safe everywhere */
  combined: {
    top: 230,
    bottom: 440,
    left: 70,
    right: 185,
  },
} as const;

export const CHANNEL_META = {
  language: "de-DE",
  locale: "DACH",
  style: "2.5D toon characters in inked 3D world",
} as const;
