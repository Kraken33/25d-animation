import React from "react";
import { AbsoluteFill } from "remotion";
import { EP07_LANG, S7 } from "./screens";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Crisp 1080x1920 diegetic UI & emotional story cards for Episode 07.
 * Strictly positioned inside SAFE_ZONES.combined so subtitles never collide.
 */
export const Ep07HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  const ru = EP07_LANG === "ru";

  // Act 2 subtle logic equation pill during "если оба говорят так уверенно — почему не ДВОЙКА?"
  if (t >= S7.s17_math_two_vs_one && t < S7.s18_hero_doubt_cu) {
    const dt = t - S7.s17_math_two_vs_one;
    const op = clamp01(dt / 0.22);
    return (
      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: 280,
          pointerEvents: "none",
          opacity: op,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "22px 40px",
            borderRadius: 28,
            background: "rgba(18, 16, 30, 0.84)",
            border: "3px solid rgba(255, 206, 98, 0.65)",
            boxShadow: "0 18px 50px rgba(0,0,0,0.65)",
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <span style={{ color: "#ffd875", fontSize: 44, fontWeight: 900 }}>
            {ru ? "МИЯ + ТИМ" : "MIA + TIM"}
          </span>
          <span style={{ color: "#9eb4d4", fontSize: 44, fontWeight: 900 }}>=</span>
          <span style={{ color: "#ff5c6c", fontSize: 54, fontWeight: 900 }}>2 ?</span>
        </div>
      </AbsoluteFill>
    );
  }

  // Act 4 brief visceral headlight impact flash at the moment of the truck crash (S32, 0.32s)
  if (t >= S7.s32_crash_aftermath && t < S7.s32_crash_aftermath + 0.36) {
    const dt = t - S7.s32_crash_aftermath;
    const flashOp = dt < 0.08 ? clamp01(dt / 0.08) * 0.92 : clamp01(1 - (dt - 0.08) / 0.28) * 0.92;
    return (
      <AbsoluteFill
        style={{
          background: "#f2f7ff",
          opacity: flashOp,
          pointerEvents: "none",
        }}
      />
    );
  }

  // Act 5 final 2.05s visual tail: «КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»
  if (t >= S7.s51_end_question_tail) {
    const dt = t - S7.s51_end_question_tail;
    const op = clamp01(dt / 0.45);
    const scale = 0.94 + 0.06 * clamp01(dt / 0.45);
    return (
      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          padding: "240px 80px 0 80px",
          pointerEvents: "none",
          opacity: op,
        }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            padding: "36px 46px",
            borderRadius: 34,
            background: "linear-gradient(165deg, rgba(20, 18, 34, 0.88), rgba(44, 28, 14, 0.92))",
            border: "4px solid rgba(255, 214, 96, 0.90)",
            boxShadow: "0 24px 70px rgba(0,0,0,0.72), 0 0 54px rgba(255, 198, 72, 0.34)",
            textAlign: "center",
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <div
            style={{
              fontSize: 60,
              lineHeight: 1.16,
              fontWeight: 900,
              color: "#fff7db",
              textShadow: "0 4px 20px rgba(255, 188, 52, 0.55)",
              letterSpacing: 1,
            }}
          >
            {ru ? "КАКОЕ ЧИСЛО\nСТОИТ НАД ТОБОЙ?" : "WELCHE ZAHL\nSCHWEBT ÜBER DIR?"}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
