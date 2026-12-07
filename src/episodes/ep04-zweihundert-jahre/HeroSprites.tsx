import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { drawModernChar, type DrawCharOpts } from "../../engine/modernChar";
import { HERO_CRYO_CFG } from "./cast";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / Math.max(b - a, 1e-6));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * Pure 2D transparent-background Canvas2D exporter of our exact Ep04 Act 1 Hero
 * (600x1000 RGBA PNG sequence) so Blender 5.3 EEVEE can composite our razor-sharp
 * 2.5D character directly inside rich 3D-lit, reflective Blender worlds!
 */
export function getEp04Act1HeroOpts(t: number): DrawCharOpts | null {
  if (t < 96 / 30) {
    // Shot #01: Cryo wake-up grimace -> worried + sweat + subtle tilt
    const p = clamp01(t / (96 / 30));
    const waking = t < 0.92;
    return {
      view: "front",
      expr: waking ? "angry_panic" : "nervous",
      armPose: "idle",
      mouthOpen: waking ? 0.28 : 0.14,
      sweat: t >= 1.35,
      headTilt: waking ? lerp(-0.045, -0.015, p * 3) : lerp(-0.015, 0.025, smoothstep(0.3, 0.95, p)),
      lookX: lerp(-0.18, 0.12, smoothstep(0.32, 0.9, p)),
      lookY: waking ? 0.1 : -0.06,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 1.1,
    };
  }
  if (t < 157 / 30) {
    // Shot #02: Back view lower-left scanning cryo hall
    const p = clamp01((t - 96 / 30) / ((157 - 96) / 30));
    return {
      view: "back",
      armPose: "idle",
      headTilt: lerp(-0.04, 0.045, smoothstep(0.15, 0.88, p)),
      walkPhase: 0,
      liveTime: t,
      liveSeed: 2.3,
    };
  }
  if (t < 226 / 30) return null; // Shot #03: Pod 118 sign macro (no hero)
  if (t < 274 / 30) {
    // Shot #04: Profile facing right -> snap to front shock
    const s04 = 226 / 30;
    const isProfile = t < s04 + 0.52;
    const snapP = smoothstep(s04 + 0.52, s04 + 0.72, t);
    return {
      view: isProfile ? "profile" : "front",
      facing: 1,
      expr: isProfile ? "nervous" : "shock",
      armPose: "idle",
      mouthOpen: isProfile ? 0.15 : lerp(0.55, 0.92, snapP),
      headTilt: isProfile ? -0.02 : lerp(0.035, -0.015, snapP),
      bodyLean: isProfile ? 0.02 : lerp(-0.04, 0, snapP),
      lookY: isProfile ? -0.1 : -0.18,
      walkPhase: 0,
      liveTime: t,
      liveSeed: 4.0,
    };
  }
  if (t < 366 / 30) return null; // Shot #05a: Timer door (no hero)
  if (t < 415 / 30) {
    // Shot #05b: Sprinting forward down red corridor!
    const p = clamp01((t - 366 / 30) / ((415 - 366) / 30));
    const armPump = Math.sin(p * Math.PI * 6.5) * 26;
    return {
      view: "front",
      expr: "nervous",
      armPose: "idle",
      sweat: true,
      walkPhase: (p * 3.4) % 1,
      bodyLean: 0.04,
      headTilt: Math.sin(p * Math.PI * 6.5) * 0.035,
      armOffsetL: [10, armPump],
      armOffsetR: [-10, -armPump],
      liveTime: t,
      liveSeed: 5.2,
    };
  }
  if (t < 470 / 30) return null; // Shots #06 & #07: Wall warning screens
  // Shot #08: Hero CU looking up worried
  const p = clamp01((t - 470 / 30) / ((515 - 470) / 30));
  return {
    view: "front",
    expr: "nervous",
    armPose: "idle",
    lookY: lerp(-0.22, -0.62, smoothstep(0.15, 0.85, p)),
    lookX: lerp(0.0, 0.14, smoothstep(0.25, 0.9, p)),
    headTilt: lerp(0.0, -0.04, smoothstep(0.2, 0.85, p)),
    walkPhase: 0,
    liveTime: t,
    liveSeed: 8.1,
  };
}

export const Ep04HeroSprites: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t = frame / fps;
  const opts = getEp04Act1HeroOpts(t);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 600, 1000);
    if (opts) {
      drawModernChar(ctx, HERO_CRYO_CFG, opts);
    }
  }, [frame, opts]);

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <canvas ref={canvasRef} width={600} height={1000} style={{ width: 600, height: 1000 }} />
    </AbsoluteFill>
  );
};
