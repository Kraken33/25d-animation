import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CAM_CURVES } from "./camCraft";

/**
 * Warm-white optical flash cut over a hard cut or revelation beat (from `video-shotcraft`, Apache-2.0).
 */
export const FlashCut: React.FC<{
  triggerFrame: number;
  duration?: number;
  color?: string;
  peakOpacity?: number;
}> = ({ triggerFrame, duration = 8, color = "rgba(255,248,235,0.96)", peakOpacity = 0.82 }) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  if (local < 0 || local > duration) return null;
  const o = interpolate(local, [0, duration * 0.28, duration], [0, peakOpacity, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: o,
        background: `radial-gradient(ellipse at 50% 45%, ${color}, rgba(255,244,224,0.45) 58%, transparent 86%)`,
      }}
    />
  );
};

/**
 * Subtle 2-frame brightness dip pulse locked to `jumpCutPunchIn` transitions
 * so hard zoom steps read as crisp Godard ticks rather than dropped frames.
 */
export const JumpCutTick: React.FC<{ pulse: number }> = ({ pulse }) => {
  if (pulse <= 0.01) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        backgroundColor: "#090c14",
        opacity: pulse * 0.14,
      }}
    />
  );
};

/**
 * Climax Impact Frame (from `video-shotcraft/impact-feedback.md`):
 * 2–3 frames of crisp radial speed-lines + high-contrast edge flash right on a crash-zoom slam.
 * Rule of restraint: use at most ONCE per episode on the single climax punch, locked to a `plinkfx` impact!
 */
export const ImpactFlash: React.FC<{
  triggerFrame: number;
  duration?: number;
  accent?: string;
}> = ({ triggerFrame, duration = 3, accent = "#ff5a52" }) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  if (local < 0 || local >= duration) return null;

  const lines = 28;
  const rotOffset = local * 7.5;
  const opacity = 1 - local / duration;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="none">
        <defs>
          <radialGradient id="impactMask" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="black" stopOpacity="0" />
            <stop offset="48%" stopColor="black" stopOpacity="0" />
            <stop offset="100%" stopColor="white" stopOpacity="1" />
          </radialGradient>
        </defs>
        {/* Subtle edge strobe ring */}
        <rect width="1080" height="1920" fill={accent} fillOpacity={0.18 * opacity} />
        <g transform={`translate(540 880) rotate(${rotOffset})`}>
          {Array.from({ length: lines }).map((_, i) => {
            const ang = (i / lines) * 360;
            const len = i % 2 === 0 ? 480 : 340;
            const w = i % 3 === 0 ? 18 : 9;
            return (
              <polygon
                key={i}
                points={`0,-${960} -${w},-${960 + len} ${w},-${960 + len}`}
                transform={`rotate(${ang}) translate(0 460)`}
                fill={i % 2 === 0 ? "#ffffff" : accent}
                fillOpacity={0.78}
              />
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const DIGITS = "0123456789";

/**
 * Remotion React Mechanical Odometer Digit Roller (from `video-shotcraft/DigitRoll.tsx`, Apache-2.0).
 * Great for diegetic HUD overlays, countdowns, and twist number reveals.
 */
export const DigitRoll: React.FC<{
  value: string;
  startFrame?: number;
  durationFrames?: number;
  fontSize?: number;
  color?: string;
}> = ({ value, startFrame = 0, durationFrames = 22, fontSize = 64, color = "#3ef5a3" }) => {
  const frame = useCurrentFrame();
  const lineH = Math.round(fontSize * 1.12);

  return (
    <span style={{ display: "inline-flex", overflow: "hidden", height: lineH, verticalAlign: "bottom" }}>
      {value.split("").map((ch, i) => {
        const target = DIGITS.indexOf(ch);
        if (target < 0) {
          return (
            <span key={i} style={{ fontSize, lineHeight: `${lineH}px`, color, fontWeight: 900 }}>
              {ch}
            </span>
          );
        }
        const local = frame - (startFrame + i * 3);
        const p = CAM_CURVES.land(Math.max(0, Math.min(1, local / Math.max(1, durationFrames))));
        const offset = (10 + target) * p * lineH;
        return (
          <span key={i} style={{ display: "inline-block", height: lineH }}>
            <span style={{ display: "block", transform: `translateY(${-offset}px)` }}>
              {(DIGITS + DIGITS).split("").map((d, j) => (
                <span
                  key={j}
                  style={{
                    display: "block",
                    fontSize,
                    lineHeight: `${lineH}px`,
                    color,
                    fontWeight: 900,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/**
 * Canvas2D Mechanical Odometer Digit Roller for 3D IN-WORLD Diegetic Screens (`screens.ts`)!
 * Smoothly rolls each digit column from `fromStr` (e.g. "50") to `toStr` (e.g. "49")
 * with crisp clipping inside a 3D Three.js CanvasTexture monitor.
 */
export function drawDigitRollCanvas(
  ctx: CanvasRenderingContext2D,
  fromStr: string,
  toStr: string,
  progress: number,
  centerX: number,
  centerY: number,
  fontSize: number,
  color: string,
  fontFamily = "Menlo, Monaco, Consolas, monospace"
): void {
  const len = Math.max(fromStr.length, toStr.length);
  const a = fromStr.padStart(len, " ");
  const b = toStr.padStart(len, " ");
  const charW = fontSize * 0.64;
  const lineH = fontSize * 1.15;
  const totalW = len * charW;
  const startX = centerX - totalW * 0.5;

  ctx.save();
  ctx.font = `900 ${fontSize}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;

  for (let i = 0; i < len; i++) {
    const cx = startX + (i + 0.5) * charW;
    const chA = a[i];
    const chB = b[i];
    const dA = DIGITS.indexOf(chA);
    const dB = DIGITS.indexOf(chB);

    if (dA < 0 || dB < 0 || chA === chB) {
      ctx.fillText(progress >= 0.5 ? chB : chA, cx, centerY);
      continue;
    }

    // Uneven slight column lag so right digit spins slightly after left digit
    const colP = Math.max(0, Math.min(1, (progress - i * 0.08) / Math.max(0.25, 1 - i * 0.08)));
    const eased = CAM_CURVES.whip(colP);

    // Shortest mechanical odometer path (e.g. "0" -> "9" is a crisp -1 roll instead of spinning +9!)
    let delta = dB - dA;
    if (delta > 5) delta -= 10;
    if (delta < -5) delta += 10;
    const drumVal = dA + delta * eased;
    const baseDigit = Math.floor(drumVal);
    const frac = drumVal - baseDigit;

    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - charW * 0.56, centerY - lineH * 0.52, charW * 1.12, lineH * 1.04);
    ctx.clip();

    const dCur = ((baseDigit % 10) + 10) % 10;
    const dNext = ((baseDigit + 1) % 10 + 10) % 10;
    ctx.fillText(String(dCur), cx, centerY - frac * lineH);
    ctx.fillText(String(dNext), cx, centerY + (1 - frac) * lineH);
    ctx.restore();
  }

  ctx.restore();
}
