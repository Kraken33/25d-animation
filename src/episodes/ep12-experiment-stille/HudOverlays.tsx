import React from "react";
import { AbsoluteFill } from "remotion";
import { inRange, rangeProgress, S12 } from "./screens";

export interface Ep12HudProps {
  t: number;
  isCrimson: boolean;
}

export const Ep12HudOverlays: React.FC<Ep12HudProps> = ({ t, isCrimson }) => {
  // Shot #16: Sleek amber-bordered corner intro badge ("LUKAS / 23 JAHRE · NR. 101")
  const showLukasCard = inRange(t, S12.s16_lukas_corner);
  const lukasP = showLukasCard ? rangeProgress(t, S12.s16_lukas_corner) : 0;
  const lukasVis =
    lukasP > 0.24 && lukasP < 0.86
      ? Math.min(1, (lukasP - 0.24) / 0.10, (0.86 - lukasP) / 0.10)
      : 0;

  // Crimson alarm vignette pulse in Act 5 (extra punchy flood on Shot #34!)
  const isCrimsonShock = inRange(t, S12.s34_crimson_shock);
  const alarmPulse = isCrimson ? 0.55 + 0.45 * Math.sin(t * 11.5) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Crimson alarm flood wash during Shot #34 shock moment */}
      {isCrimsonShock && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(215, 16, 22, ${0.22 + alarmPulse * 0.12})`,
            mixBlendMode: "multiply",
          }}
        />
      )}
      {/* Subtle crimson alarm vignette border during Act 5 */}
      {isCrimson && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: `inset 0 0 ${110 + alarmPulse * 60}px rgba(255, 28, 28, ${0.28 + alarmPulse * 0.22})`,
            border: `4px solid rgba(255, 42, 42, ${0.25 + alarmPulse * 0.35})`,
          }}
        />
      )}

      {/* Shot #16: Iconic Lukas Character Intro Card (matching ref Artyom badge, clear of chin!) */}
      {lukasVis > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 190,
            opacity: lukasVis,
            transform: `translateX(${(1 - lukasVis) * -32}px)`,
            background: "rgba(10, 14, 28, 0.90)",
            borderLeft: "7px solid #ffd23f",
            borderTop: "2px solid rgba(255, 210, 63, 0.45)",
            borderRight: "2px solid rgba(255, 210, 63, 0.45)",
            borderBottom: "2px solid rgba(255, 210, 63, 0.45)",
            borderRadius: "6px 14px 14px 6px",
            padding: "16px 26px",
            boxShadow: "0 12px 32px rgba(0,0,0,0.65)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
              fontSize: 42,
              fontWeight: 900,
              color: "#ffffff",
              letterSpacing: 1.5,
              lineHeight: 1.05,
            }}
          >
            LUKAS
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
              fontSize: 22,
              fontWeight: 800,
              color: "#ffd23f",
              letterSpacing: 1.2,
              marginTop: 4,
            }}
          >
            23 JAHRE · NR. 101
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
