import React from "react";
import { AbsoluteFill } from "remotion";

export type CctvHudProps = {
  camLabel?: string;
  timestamp: string;
  badgeText?: string; // "REC" | "JETZT" | "ARCHIV"
  badgeColor?: string;
  fastForward?: string; // e.g. "▶▶ x2000"
  zoomLabel?: string;   // e.g. "ZOOM x6.0"
  subTag?: string;      // e.g. "◀ GESTERN" | "◀ VOR 7 TAGEN"
  alertStamp?: string;  // e.g. "⚠ IDENTISCHES BILD · 7 TAGE"
  tintCss?: string;     // optional per-day lighting shift tint
  archiveProgress?: number | null; // 0..1 scrub bar along bottom
  morning?: boolean;
  glitch?: boolean;
  t: number;
};

/**
 * Full-screen 1080x1920 grainy phosphor-green CCTV overlay for POV security camera shots.
 * Respects vertical portrait framing while placing crisp HUD markers near the upper/lower viewfinder edges.
 */
export const CctvHudOverlay: React.FC<CctvHudProps> = ({
  camLabel = "KAM 1 · HOF",
  timestamp,
  badgeText = "REC",
  badgeColor = "#ff3830",
  fastForward,
  zoomLabel,
  subTag,
  alertStamp,
  tintCss,
  archiveProgress = null,
  morning = false,
  glitch = false,
  t,
}) => {
  const dotVisible = Math.floor(t * 2.4) % 2 === 0;
  const glitchY = ((Math.floor(t * 24) * 193) % 1400) + 220;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Subtle dusty olive CCTV lens wash (keeps bright misty sky & crow silhouette razor sharp!) */}
      <AbsoluteFill
        style={{
          background: tintCss
            ? tintCss
            : morning
            ? "linear-gradient(180deg, rgba(206, 218, 192, 0.10) 0%, rgba(72, 82, 66, 0.14) 100%)"
            : "linear-gradient(180deg, rgba(164, 182, 146, 0.08) 0%, rgba(48, 58, 42, 0.18) 100%)",
        }}
      />

      {/* Crisp CRT scanlines + radial dark lens vignette */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, transparent 2px, transparent 6px)",
          boxShadow: "inset 0 0 155px rgba(0, 0, 0, 0.62)",
        }}
      />

      {/* Optional VHS horizontal glitch tear during fast-forward / archive scrub */}
      {glitch && (
        <>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: glitchY,
              height: 18,
              background: "rgba(210, 240, 200, 0.22)",
              boxShadow: "0 0 12px rgba(255,255,255,0.28)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: (glitchY + 420) % 1600,
              height: 7,
              background: "rgba(180, 225, 175, 0.16)",
            }}
          />
        </>
      )}

      {/* Corner viewfinder L-brackets */}
      {[
        { top: 72, left: 48, borderTop: "5px solid rgba(232,245,226,0.72)", borderLeft: "5px solid rgba(232,245,226,0.72)" },
        { top: 72, right: 48, borderTop: "5px solid rgba(232,245,226,0.72)", borderRight: "5px solid rgba(232,245,226,0.72)" },
        { bottom: 112, left: 48, borderBottom: "5px solid rgba(232,245,226,0.72)", borderLeft: "5px solid rgba(232,245,226,0.72)" },
        { bottom: 112, right: 48, borderBottom: "5px solid rgba(232,245,226,0.72)", borderRight: "5px solid rgba(232,245,226,0.72)" },
      ].map((st, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            width: 58,
            height: 58,
            ...st,
          }}
        />
      ))}

      {/* Top-Left Camera ID & Timestamp */}
      <div
        style={{
          position: "absolute",
          top: 94,
          left: 78,
          fontFamily: '"Menlo", "SF Mono", monospace',
          color: "#edf7e8",
          textShadow: "0 2px 6px rgba(0,0,0,0.88)",
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "0.06em" }}>
          {camLabel}
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6, opacity: 0.94 }}>
          {timestamp}
        </div>
        {subTag && (
          <div
            style={{
              marginTop: 10,
              fontSize: 30,
              fontWeight: 900,
              color: "#ffe047",
              letterSpacing: "0.05em",
            }}
          >
            {subTag}
          </div>
        )}
      </div>

      {/* Top-Right Status Badge (REC / JETZT / ARCHIV + Fast-Forward / Zoom) */}
      <div
        style={{
          position: "absolute",
          top: 94,
          right: 80,
          textAlign: "right",
          fontFamily: '"Menlo", "SF Mono", monospace',
          textShadow: "0 2px 6px rgba(0,0,0,0.88)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            fontSize: 32,
            fontWeight: 900,
            color: badgeText === "ARCHIV" ? "#ffe047" : "#f2f8ef",
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: badgeColor,
              opacity: dotVisible ? 1 : 0.2,
              boxShadow: dotVisible ? `0 0 14px ${badgeColor}` : "none",
            }}
          />
          {badgeText}
        </div>

        {fastForward && (
          <div
            style={{
              marginTop: 10,
              fontSize: 32,
              fontWeight: 900,
              color: "#ffe047",
              letterSpacing: "0.04em",
            }}
          >
            {fastForward}
          </div>
        )}

        {zoomLabel && (
          <div
            style={{
              marginTop: 10,
              fontSize: 28,
              fontWeight: 800,
              color: "#d8f5d2",
              letterSpacing: "0.04em",
            }}
          >
            {zoomLabel}
          </div>
        )}
      </div>

      {/* Optional Bold Mid-Anomaly Warning Stamp (e.g., "⚠ IDENTISCHES BILD · 7 TAGE") */}
      {alertStamp && (
        <div
          style={{
            position: "absolute",
            top: 262,
            left: 84,
            right: 84,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              padding: "14px 30px",
              borderRadius: 14,
              background: "rgba(176, 20, 26, 0.88)",
              border: "3px solid #ffe047",
              boxShadow: "0 12px 32px rgba(0,0,0,0.65)",
              fontFamily: '"Arial Black", "Menlo", monospace',
              fontSize: 32,
              fontWeight: 900,
              color: "#fff8d6",
              letterSpacing: "0.05em",
            }}
          >
            {alertStamp}
          </div>
        </div>
      )}

      {/* Optional Bottom Archive Rewind Scrub Bar (Shots #23 & #25 in Act 3) */}
      {archiveProgress !== null && (
        <div
          style={{
            position: "absolute",
            left: 84,
            right: 84,
            bottom: 160,
            background: "rgba(10, 18, 28, 0.84)",
            border: "3px solid rgba(160, 210, 255, 0.5)",
            borderRadius: 12,
            padding: "16px 24px",
            fontFamily: '"Menlo", "SF Mono", monospace',
            color: "#e6f4ff",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 24,
              fontWeight: 800,
              marginBottom: 12,
              color: "#ffe047",
            }}
          >
            <span>◀◀ RÜCKLAUF</span>
            <span>TAG 14 — TAG 21</span>
          </div>
          <div
            style={{
              position: "relative",
              height: 14,
              background: "rgba(255,255,255,0.16)",
              borderRadius: 7,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: `${(archiveProgress * 100).toFixed(1)}%`,
                background: "#59c3ff",
                borderRadius: 7,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: -8,
                left: `calc(${(archiveProgress * 100).toFixed(1)}% - 10px)`,
                width: 20,
                height: 30,
                background: "#ffffff",
                borderRadius: 4,
                boxShadow: "0 0 10px rgba(89,195,255,0.9)",
              }}
            />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
