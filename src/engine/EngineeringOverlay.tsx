import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type EngineeringCallout = {
  id: string;
  label: string;
  start: number;
  end: number;
  /** Pill center in 0..1080 / 0..1920 pixel coordinates */
  pillX: number;
  pillY: number;
  /** Target dot on the 3D prop in 0..1080 / 0..1920 pixel coordinates */
  anchorX: number;
  anchorY: number;
  /** "white" for main engineering terms, "orange" for time/fun badges ("2 дня", "5 звёзд") */
  variant?: "white" | "orange";
};

export type ComicSfxPop = {
  id: string;
  text: string;
  start: number;
  end: number;
  x: number;
  y: number;
  rotate?: number;
  color?: string;
  size?: number;
};

export type ConfettiEvent = {
  start: number;
  end: number;
  originX: number;
  originY: number;
};

export type MeasureLine = {
  id: string;
  start: number;
  end: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashed?: boolean;
  label?: string;
};

type Props = {
  callouts?: EngineeringCallout[];
  sfxPops?: ComicSfxPop[];
  measures?: MeasureLine[];
  confetti?: ConfettiEvent | ConfettiEvent[] | null;
  /** Optional mapped animation time in seconds (defaults to frame / fps) */
  timeSec?: number;
};

const CONFETTI_COLORS = ["#ffd23f", "#ff5c77", "#4cc9f0", "#72efdd", "#ff9f1c", "#b5e48c"];

/**
 * Reusable WeBuild.3D-inspired edutainment overlay layer tuned for our Klaus HD-2D look:
 * - Crisp rounded callout pills with hairline pointer lines + target dots
 * - Snappy spring-popped comic SFX impact text ("ХОП!", "ЧВАК", "БРРР", "БУМ!", "ЩЁЛК")
 * - Deterministic celebration confetti burst
 */
export const EngineeringOverlay: React.FC<Props> = ({
  callouts = [],
  sfxPops = [],
  measures = [],
  confetti = null,
  timeSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = timeSec ?? frame / fps;

  const confettiList = Array.isArray(confetti) ? confetti : confetti ? [confetti] : [];
  const activeConfetti = confettiList.find((c) => t >= c.start && t <= c.end) ?? null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* 1. DETERMINISTIC CONFETTI BURST */}
      {activeConfetti ? (
        <svg
          width={1080}
          height={1920}
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0 }}
        >
          {Array.from({ length: 34 }, (_, i) => {
            const age = t - activeConfetti.start;
            const dur = activeConfetti.end - activeConfetti.start;
            const seed = (i * 2654435761) >>> 0;
            const r1 = (seed % 1000) / 1000;
            const r2 = ((seed >>> 10) % 1000) / 1000;
            const r3 = ((seed >>> 20) % 1000) / 1000;
            const ang = -Math.PI * 0.92 + r1 * Math.PI * 0.84;
            const spd = 290 + r2 * 440;
            const vx = Math.cos(ang) * spd;
            const vy = Math.sin(ang) * spd - 140;
            const gravity = 520;
            const px = activeConfetti.originX + vx * age;
            const py = activeConfetti.originY + vy * age + 0.5 * gravity * age * age;
            const rot = (r3 * 360 + age * (220 + r1 * 280)) % 360;
            const fade = interpolate(age, [dur - 0.35, dur], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
            const w = 14 + (i % 3) * 5;
            const h = 8 + (i % 2) * 4;
            return (
              <rect
                key={i}
                x={px - w * 0.5}
                y={py - h * 0.5}
                width={w}
                height={h}
                rx={2.5}
                fill={col}
                opacity={fade * 0.95}
                transform={`rotate(${rot.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)})`}
              />
            );
          })}
        </svg>
      ) : null}

      {/* 2. ENGINEERING CALLOUT PILLS + HAIRLINE POINTERS */}
      {callouts.map((c) => {
        if (t < c.start || t > c.end) return null;
        const localFrame = Math.max(0, Math.round((t - c.start) * fps));
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 240, mass: 0.6 },
        });
        const fadeOut = interpolate(t, [c.end - 0.16, c.end], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const op = Math.min(1, pop * 1.15) * fadeOut;
        const isOrange = c.variant === "orange";

        // Line draws smoothly from pill edge toward anchor dot
        const lineP = Math.min(1, pop * 1.1);
        const curX = c.pillX + (c.anchorX - c.pillX) * lineP;
        const curY = c.pillY + (c.anchorY - c.pillY) * lineP;

        return (
          <React.Fragment key={c.id}>
            <svg
              width={1080}
              height={1920}
              viewBox="0 0 1080 1920"
              style={{ position: "absolute", inset: 0, opacity: op }}
            >
              <line
                x1={c.pillX}
                y1={c.pillY + 26}
                x2={curX}
                y2={curY}
                stroke="#1d1126"
                strokeWidth={5.5}
                strokeLinecap="round"
                opacity={0.45}
              />
              <line
                x1={c.pillX}
                y1={c.pillY + 26}
                x2={curX}
                y2={curY}
                stroke={isOrange ? "#ffd8a8" : "#ffffff"}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
              <circle
                cx={curX}
                cy={curY}
                r={7}
                fill={isOrange ? "#ff922b" : "#ffffff"}
                stroke="#1d1126"
                strokeWidth={2.5}
              />
            </svg>
            <div
              style={{
                position: "absolute",
                left: c.pillX,
                top: c.pillY,
                transform: `translate(-50%, -50%) scale(${(0.76 + 0.24 * pop).toFixed(4)})`,
                opacity: op,
                background: isOrange
                  ? "linear-gradient(180deg, #ff9933 0%, #e06810 100%)"
                  : "rgba(252, 253, 255, 0.96)",
                color: isOrange ? "#ffffff" : "#181422",
                border: isOrange ? "3.5px solid #1d1126" : "3.5px solid #1d1126",
                borderRadius: 999,
                padding: isOrange ? "10px 26px" : "12px 30px",
                fontFamily: '"Montserrat", "Inter", system-ui, sans-serif',
                fontWeight: 800,
                fontSize: isOrange ? 30 : 32,
                letterSpacing: "0.01em",
                whiteSpace: "nowrap",
                boxShadow: "0 10px 26px rgba(14, 12, 26, 0.42)",
              }}
            >
              {c.label}
            </div>
          </React.Fragment>
        );
      })}

      {/* 2B. DIMENSION / CALIPER MEASURE LINES (e.g., thin plastic wall, 15 cm diameter) */}
      {measures.map((m) => {
        if (t < m.start || t > m.end) return null;
        const localFrame = Math.max(0, Math.round((t - m.start) * fps));
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 15, stiffness: 220, mass: 0.6 },
        });
        const fadeOut = interpolate(t, [m.end - 0.14, m.end], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const op = Math.min(1, pop * 1.2) * fadeOut;
        const mx = (m.x1 + m.x2) * 0.5;
        const my = (m.y1 + m.y2) * 0.5;
        const dx = m.x2 - m.x1;
        const dy = m.y2 - m.y1;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = (-dy / len) * 14;
        const ny = (dx / len) * 14;
        const curX1 = mx - dx * 0.5 * pop;
        const curY1 = my - dy * 0.5 * pop;
        const curX2 = mx + dx * 0.5 * pop;
        const curY2 = my + dy * 0.5 * pop;

        return (
          <React.Fragment key={m.id}>
            <svg
              width={1080}
              height={1920}
              viewBox="0 0 1080 1920"
              style={{ position: "absolute", inset: 0, opacity: op }}
            >
              <line
                x1={curX1}
                y1={curY1}
                x2={curX2}
                y2={curY2}
                stroke="#1d1126"
                strokeWidth={7}
                strokeDasharray={m.dashed ? "14 10" : undefined}
                strokeLinecap="round"
                opacity={0.55}
              />
              <line
                x1={curX1}
                y1={curY1}
                x2={curX2}
                y2={curY2}
                stroke="#ffffff"
                strokeWidth={3.5}
                strokeDasharray={m.dashed ? "14 10" : undefined}
                strokeLinecap="round"
              />
              {/* End ticks */}
              <line
                x1={curX1 - nx}
                y1={curY1 - ny}
                x2={curX1 + nx}
                y2={curY1 + ny}
                stroke="#ffffff"
                strokeWidth={4}
                strokeLinecap="round"
              />
              <line
                x1={curX2 - nx}
                y1={curY2 - ny}
                x2={curX2 + nx}
                y2={curY2 + ny}
                stroke="#ffffff"
                strokeWidth={4}
                strokeLinecap="round"
              />
            </svg>
            {m.label ? (
              <div
                style={{
                  position: "absolute",
                  left: mx,
                  top: my - 34,
                  transform: "translate(-50%, -50%)",
                  opacity: op,
                  fontFamily: '"Montserrat", "Inter", sans-serif',
                  fontWeight: 900,
                  fontSize: 34,
                  color: "#ffffff",
                  WebkitTextStroke: "6px #1d1126",
                  paintOrder: "stroke fill",
                  whiteSpace: "nowrap",
                }}
              >
                {m.label}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {/* 3. COMIC SFX IMPACT POPUPS ("ХОП!", "ЧВАК", "БРРР", "БУМ!", "ЩЁЛК") */}
      {sfxPops.map((p) => {
        if (t < p.start || t > p.end) return null;
        const localFrame = Math.max(0, Math.round((t - p.start) * fps));
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 10, stiffness: 320, mass: 0.55 },
        });
        const fadeOut = interpolate(t, [p.end - 0.14, p.end], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const rise = interpolate(t - p.start, [0, p.end - p.start], [0, -18], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const col = p.color ?? "#ffd466";
        const sz = p.size ?? 72;
        const rot = p.rotate ?? -5;

        return (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y + rise,
              transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${(0.35 + 0.65 * pop).toFixed(4)})`,
              opacity: Math.min(1, pop * 1.4) * fadeOut,
              fontFamily: '"Arial Black", "Montserrat", system-ui, sans-serif',
              fontWeight: 900,
              fontSize: sz,
              color: col,
              letterSpacing: "0.03em",
              WebkitTextStroke: "10px #1d1126",
              paintOrder: "stroke fill",
              textShadow: "0 8px 0 #1d1126, 0 14px 24px rgba(0,0,0,0.45)",
              whiteSpace: "nowrap",
            }}
          >
            {p.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
