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
  maxWordsPerLine = 3,
  maxChars = 24,
  position = "bottom",
  uppercase = true,
  fontSize = 62,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const chunks = useMemo(
    () => groupWords(words, maxWordsPerLine, maxChars),
    [words, maxWordsPerLine, maxChars]
  );

  const activeChunk = chunks.find((c) => t >= c.start - 0.04 && t <= c.end + 0.14);
  if (!activeChunk) return null;

  const popProgress = Math.min(1, Math.max(0, (t - activeChunk.start) / 0.08));
  const scale = 0.94 + 0.06 * popProgress;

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
            ? SAFE_ZONES.combined.top + 24
            : position === "center"
            ? 84
            : 0,
        paddingBottom: position === "bottom" ? SAFE_ZONES.combined.bottom + 36 : 0,
        paddingLeft: SAFE_ZONES.combined.left + 12,
        paddingRight: SAFE_ZONES.combined.right + 12,
      }}
    >
      <div
        style={{
          maxWidth: 880,
          textAlign: "center",
          transform: `scale(${scale.toFixed(4)})`,
          lineHeight: 1.15,
          fontFamily: '"Arial Black", "Montserrat", "Inter", system-ui, sans-serif',
          fontWeight: 900,
          fontSize,
          letterSpacing: "0.01em",
          textTransform: uppercase ? "uppercase" : "none",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0px 14px",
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
                WebkitTextStroke: "4px #0b0a0e",
                paintOrder: "stroke fill",
                textShadow:
                  "0 6px 0 #0b0a0e, 0 10px 24px rgba(0, 0, 0, 0.72)",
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
