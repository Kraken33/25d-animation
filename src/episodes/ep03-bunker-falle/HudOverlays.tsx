import React from "react";
import { AbsoluteFill } from "remotion";
import { SAFE_ZONES } from "../../../config/channel";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export type Ep03OverlayProps = {
  t: number;
  glitchTimes: number[];
  dilemmaStart: number;
};

/**
 * Crisp 1080x1920 diegetic HUD & retention overlays for Episode 03:
 * - Zero opening text badges (opening 0-3s hook is 100% pure physical 3D action: heavy hatch slam + shake + dust!)
 * - Brief 0.11s phosphor CRT flash pulses on hard crow-archive timestamp jumps (40-55s mid-anomaly)
 * - Closing 2.41s binary dilemma & comment-driver card ("WAS WÜRDEST DU TUN?" + A/B choices)
 */
export const Ep03HudOverlays: React.FC<Ep03OverlayProps> = ({
  t,
  glitchTimes,
  dilemmaStart,
}) => {
  // 1. Brief 0.11s CRT phosphor flash pulse on crow day-jump cuts (40-55s mid-anomaly punch)
  for (const gt of glitchTimes) {
    if (t >= gt && t < gt + 0.11) {
      const dt = t - gt;
      const op = dt < 0.035 ? (dt / 0.035) * 0.62 : (1 - (dt - 0.035) / 0.075) * 0.62;
      return (
        <AbsoluteFill
          style={{
            background: "linear-gradient(180deg, rgba(226,255,220,0.92), rgba(140,210,165,0.75))",
            opacity: clamp01(op),
            pointerEvents: "none",
          }}
        />
      );
    }
  }

  // 2. Closing Binary Dilemma Card during final 2.41s visual tail (cleanly over dark sky of cutaway!)
  if (t >= dilemmaStart) {
    const dt = t - dilemmaStart;
    const op = clamp01(dt / 0.34);
    const scale = 0.93 + 0.07 * op;
    return (
      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: SAFE_ZONES.combined.top + 26,
          paddingLeft: 64,
          paddingRight: 64,
          pointerEvents: "none",
          opacity: op,
        }}
      >
        <div
          style={{
            transform: `scale(${scale.toFixed(4)})`,
            width: "100%",
            maxWidth: 920,
            padding: "28px 34px 30px 34px",
            borderRadius: 30,
            background: "linear-gradient(165deg, rgba(12, 18, 34, 0.90), rgba(26, 20, 26, 0.92))",
            border: "4px solid rgba(255, 214, 92, 0.88)",
            boxShadow: "0 22px 64px rgba(0,0,0,0.78), 0 0 42px rgba(255, 194, 68, 0.28)",
            textAlign: "center",
            fontFamily: '"Arial Black", "Montserrat", system-ui, sans-serif',
          }}
        >
          <div
            style={{
              fontSize: 54,
              lineHeight: 1.12,
              fontWeight: 900,
              color: "#fff6d6",
              textShadow: "0 4px 18px rgba(255, 190, 56, 0.55)",
              letterSpacing: "0.02em",
              marginBottom: 22,
            }}
          >
            WAS WÜRDEST DU TUN?
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 18,
            }}
          >
            <div
              style={{
                flex: 1,
                padding: "16px 18px",
                borderRadius: 18,
                background: "rgba(186, 30, 36, 0.28)",
                border: "3px solid rgba(255, 86, 82, 0.85)",
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 900, color: "#ff7a75", letterSpacing: "0.03em" }}>
                A · KURBELN
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#ffe3e2", marginTop: 4 }}>
                → SIE FINDEN DICH
              </div>
            </div>
            <div
              style={{
                flex: 1,
                padding: "16px 18px",
                borderRadius: 18,
                background: "rgba(32, 128, 196, 0.26)",
                border: "3px solid rgba(102, 204, 255, 0.85)",
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 900, color: "#7ad6ff", letterSpacing: "0.03em" }}>
                B · STOPPEN
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#dff5ff", marginTop: 4 }}>
                → KEINE LUFT MEHR
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
