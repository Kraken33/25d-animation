import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE_ZONES } from "../../config/channel";
import type { WordTiming } from "./types";

type Props = {
  words: WordTiming[];
  /** Max words per subtitle chunk (2-4 works best for German compound words) */
  maxWordsPerLine?: number;
  /** Max characters per chunk before forcing a split */
  maxChars?: number;
  /** Position inside the safe zone */
  position?: "bottom" | "top" | "center";
  /** Force uppercase lettering (default true for German thriller style; false for WeBuild edutainment style) */
  uppercase?: boolean;
  /** Optional font size override in px */
  fontSize?: number;
};

type Chunk = {
  words: WordTiming[];
  start: number;
  end: number;
};

function groupWords(words: WordTiming[], maxWords: number, maxChars: number): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: WordTiming[] = [];
  let charCount = 0;

  const flush = () => {
    if (!cur.length) return;
    chunks.push({
      words: cur,
      start: cur[0].s,
      end: cur[cur.length - 1].e,
    });
    cur = [];
    charCount = 0;
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const gap = cur.length > 0 ? w.s - cur[cur.length - 1].e : 0;
    const nextChars = charCount + (cur.length ? 1 : 0) + w.w.length;
    const prevEndedSentence =
      cur.length > 0 && /[.!?…:]$/.test(cur[cur.length - 1].w);

    if (
      cur.length >= maxWords ||
      (cur.length > 0 && nextChars > maxChars) ||
      gap > 0.45 ||
      prevEndedSentence
    ) {
      flush();
    }

    cur.push(w);
    charCount += (cur.length > 1 ? 1 : 0) + w.w.length;
  }
  flush();
  return chunks;
}

/**
 * High-contrast German kinetic captions inspired by story-driven Shorts.
 * Automatically respects the combined YouTube Shorts + TikTok + Reels safe zone.
 */
export const Subtitles: React.FC<Props> = ({
  words,
  maxWordsPerLine,
  maxChars,
  position = "bottom",
  uppercase,
  fontSize,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const isLandscape = width > height;

  const effMaxWords = maxWordsPerLine ?? (isLandscape ? 8 : 3);
  const effMaxChars = maxChars ?? (isLandscape ? 58 : 24);
  const effUppercase = uppercase ?? !isLandscape;
  const effFontSize = fontSize ?? (isLandscape ? 42 : 62);

  const chunks = useMemo(
    () => groupWords(words, effMaxWords, effMaxChars),
    [words, effMaxWords, effMaxChars]
  );

  const activeChunk = chunks.find((c) => t >= c.start - 0.04 && t <= c.end + 0.14);
  if (!activeChunk) return null;

  const popProgress = Math.min(1, Math.max(0, (t - activeChunk.start) / 0.08));
  const scale = isLandscape ? 1 : 0.94 + 0.06 * popProgress;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent:
          position === "bottom"
            ? "flex-end"
            : position === "top"
            ? "flex-start"
            : "center",
        alignItems: "center",
        paddingTop:
          position === "top"
            ? isLandscape
              ? 48
              : SAFE_ZONES.combined.top + 24
            : position === "center"
            ? 84
            : 0,
        paddingBottom:
          position === "bottom"
            ? isLandscape
              ? 56
              : SAFE_ZONES.combined.bottom + 36
            : 0,
        paddingLeft: isLandscape ? 140 : SAFE_ZONES.combined.left + 12,
        paddingRight: isLandscape ? 140 : SAFE_ZONES.combined.right + 12,
      }}
    >
      <div
        style={{
          maxWidth: isLandscape ? 1520 : 880,
          textAlign: "center",
          transform: `scale(${scale.toFixed(4)})`,
          lineHeight: 1.18,
          fontFamily: '"Arial Black", "Montserrat", "Inter", system-ui, sans-serif',
          ...(isLandscape
            ? {
                background: "rgba(9, 13, 24, 0.62)",
                padding: "10px 24px",
                borderRadius: 12,
                backdropFilter: "blur(4px)",
              }
            : {}),
          fontWeight: 900,
          fontSize: effFontSize,
          letterSpacing: "0.01em",
          textTransform: effUppercase ? "uppercase" : "none",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: isLandscape ? "2px 12px" : "0px 14px",
        }}
      >
        {activeChunk.words.map((item, idx) => {
          const isSpoken = t >= item.s - 0.02 && t <= item.e + 0.06;
          const color = isSpoken || item.accent ? "#FFE047" : "#FFFFFF";
          return (
            <span
              key={`${item.s}-${idx}`}
              style={{
                color,
                WebkitTextStroke: isLandscape ? "2.4px #0b0a0e" : "4px #0b0a0e",
                paintOrder: "stroke fill",
                textShadow: isLandscape
                  ? "0 3px 8px rgba(0, 0, 0, 0.85)"
                  : "0 6px 0 #0b0a0e, 0 10px 24px rgba(0, 0, 0, 0.72)",
              }}
            >
              {item.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
