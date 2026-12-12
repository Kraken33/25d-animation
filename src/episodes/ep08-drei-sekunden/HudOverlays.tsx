import React from "react";
import { AbsoluteFill } from "remotion";
import { CAM_CURVES, jumpCutPunchIn } from "../../engine/camCraft";
import { FlashCut, ImpactFlash, JumpCutTick } from "../../engine/CamOverlays";
import { B8, S8, inSpan } from "./screens";

/**
 * Deterministic multi-layered shattered-mirror geometry (20 jagged radial rays,
 * branching sub-cracks, concentric fracture rings, angled reflective glass facets,
 * and impact-crater micro-splinters). Impact point sits at (635, 1185) so Jonas's
 * eyes in the final delayed-blink tail remain framed inside a clean central shard!
 */
const SHATTER_DATA = (() => {
  // Position impact crater in lower-right quadrant so Jonas's face & eyes stay 100% unobstructed inside a clean central shard!
  const cx = 815;
  const cy = 1445;
  const h = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const rayCount = 20;
  const ringRads = [78, 185, 345, 580, 920];
  const rayAngles: number[] = [];
  for (let i = 0; i < rayCount; i++) {
    rayAngles.push((i / rayCount) * Math.PI * 2 + (h(i + 1) - 0.5) * 0.20);
  }

  // Compute jagged ring vertices along each ray
  const ringPts: Array<Array<[number, number]>> = ringRads.map((baseR, ri) =>
    rayAngles.map((ang, i) => {
      const rJitter = baseR * (0.84 + h(ri * 37 + i * 13 + 5) * 0.34);
      const aJitter = (h(ri * 53 + i * 17 + 9) - 0.5) * 0.08;
      return [
        Math.round(cx + Math.cos(ang + aJitter) * rJitter),
        Math.round(cy + Math.sin(ang + aJitter) * rJitter),
      ];
    })
  );

  // Outer terminal points extending well past 1080x1920 edges
  const outerPts: Array<[number, number]> = rayAngles.map((ang, i) => {
    const len = 1480 + h(i * 29 + 7) * 280;
    return [Math.round(cx + Math.cos(ang) * len), Math.round(cy + Math.sin(ang) * len)];
  });

  // Main jagged radial crack paths
  const mainPaths: string[] = [];
  const subPaths: string[] = [];
  for (let i = 0; i < rayCount; i++) {
    const pts: Array<[number, number]> = [[cx, cy]];
    for (let ri = 0; ri < ringPts.length; ri++) {
      pts.push(ringPts[ri][i]);
    }
    pts.push(outerPts[i]);
    mainPaths.push("M" + pts.map(([x, y]) => `${x},${y}`).join(" L"));

    // Secondary organic branching cracks splitting off rings 1 & 2
    if (i % 2 === 0) {
      const [bx, by] = ringPts[1][i];
      const bAng = rayAngles[i] + (i % 4 === 0 ? 0.28 : -0.28);
      const bLen = 190 + h(i * 41 + 3) * 240;
      const mx = Math.round(bx + Math.cos(bAng) * bLen * 0.52);
      const my = Math.round(by + Math.sin(bAng) * bLen * 0.52);
      const ex = Math.round(bx + Math.cos(bAng + 0.14) * bLen);
      const ey = Math.round(by + Math.sin(bAng + 0.14) * bLen);
      subPaths.push(`M${bx},${by} L${mx},${my} L${ex},${ey}`);
    }
    if (i % 3 === 1) {
      const [bx, by] = ringPts[2][i];
      const bAng = rayAngles[i] + (i % 2 === 0 ? -0.34 : 0.34);
      const bLen = 220 + h(i * 67 + 2) * 260;
      const ex = Math.round(bx + Math.cos(bAng) * bLen);
      const ey = Math.round(by + Math.sin(bAng) * bLen);
      subPaths.push(`M${bx},${by} L${ex},${ey}`);
    }
  }

  // Concentric jagged ring segments (skipping some arcs organically so it feels like real tempered glass!)
  const ringPaths: string[] = [];
  for (let ri = 0; ri < 4; ri++) {
    for (let i = 0; i < rayCount; i++) {
      if (ri >= 2 && h(ri * 89 + i * 23) < 0.22) continue;
      const [x1, y1] = ringPts[ri][i];
      const [x2, y2] = ringPts[ri][(i + 1) % rayCount];
      ringPaths.push(`M${x1},${y1} L${x2},${y2}`);
    }
  }

  // Translucent angled reflective glass facets between cracks (gives real broken-mirror depth!)
  const facets: Array<{ points: string; fill: string; opacity: number }> = [];
  const fills = ["url(#facetLight)", "url(#facetCool)", "url(#facetDark)"];
  for (let ri = 0; ri < 4; ri++) {
    for (let i = 0; i < rayCount; i++) {
      const seed = h(ri * 101 + i * 31 + 11);
      if (seed < 0.54) continue;
      const p1 = ringPts[ri][i];
      const p2 = ringPts[ri][(i + 1) % rayCount];
      const p3 = ringPts[ri + 1][(i + 1) % rayCount];
      const p4 = ringPts[ri + 1][i];
      // Keep the central upper-left eye window (x: 340..720, y: 660..1040) mostly clear for Jonas's gaze!
      const avgX = (p1[0] + p2[0] + p3[0] + p4[0]) * 0.25;
      const avgY = (p1[1] + p2[1] + p3[1] + p4[1]) * 0.25;
      if (avgX > 310 && avgX < 760 && avgY > 620 && avgY < 1060) continue;
      facets.push({
        points: `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`,
        fill: fills[Math.floor(seed * 9) % fills.length],
        opacity: 0.16 + (seed - 0.54) * 0.42,
      });
    }
  }

  // Impact-crater micro glass splinters
  const splinters: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + h(i * 19) * 0.25;
    const r0 = 10 + h(i * 23) * 34;
    const r1 = r0 + 18 + h(i * 37) * 36;
    const x0 = Math.round(cx + Math.cos(a) * r0);
    const y0 = Math.round(cy + Math.sin(a) * r0);
    const x1 = Math.round(cx + Math.cos(a + 0.16) * r1);
    const y1 = Math.round(cy + Math.sin(a + 0.16) * r1);
    const x2 = Math.round(cx + Math.cos(a - 0.14) * (r1 * 0.85));
    const y2 = Math.round(cy + Math.sin(a - 0.14) * (r1 * 0.85));
    splinters.push(`${x0},${y0} ${x1},${y1} ${x2},${y2}`);
  }

  return { cx, cy, mainPaths, subPaths, ringPaths, facets, splinters };
})();

/**
 * Diegetic glass-HUD overlays & optical camera ticks for ep08-drei-sekunden.
 * Strictly keeps text inside SAFE_ZONES.combined (never overlapping subtitles).
 */
export const Ep08HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // Act 1 Shot 1 & Act 3 Shot 26: 3-step Jump-Cut Tick pulses!
  const jcHook = jumpCutPunchIn(t - S8.a1_hook_punch[0], [0.50, 0.98], [1.0, 1.24, 1.48]);
  const jcAct3 = jumpCutPunchIn(t - S8.a3_count_321[0], [0.55, 1.10], [1.0, 1.18, 1.38]);

  // Sleek "+3.0 СЕК" glass pill during Act 1 Hook & Act 2 reflection warnings (cafe window & bus window!)
  const showHookBadge =
    (t >= 0.04 && t < S8.a1_ots_lag[1]) ||
    inSpan(t, S8.a2_cafe_refl) ||
    inSpan(t, S8.a2_bus_refl);
  const badgeStart = inSpan(t, S8.a2_bus_refl)
    ? S8.a2_bus_refl[0]
    : inSpan(t, S8.a2_cafe_refl)
      ? S8.a2_cafe_refl[0]
      : 0.04;
  const hookIn = CAM_CURVES.land(Math.max(0, Math.min(1, (t - badgeStart) / 0.24)));

  // Diegetic 3-2-1 countdown: Act 1 mug_reach, Act 2 cafe_coffee, AND Act 3 rule-break (3 · 2 · 1 · 0 ❌)!
  let countNum: string | null = null;
  let countLocal = 0;
  let countRed = false;
  const tMug = B8.mug_reach;
  const tCof = B8.cafe_coffee;
  const tCnt = B8.countdown_zero;
  if (t >= tMug + 1.80 && t < tMug + 2.40) {
    countNum = "3";
    countLocal = (t - (tMug + 1.80)) / 0.60;
  } else if (t >= tMug + 2.40 && t < tMug + 3.05) {
    countNum = "2";
    countLocal = (t - (tMug + 2.40)) / 0.65;
  } else if (t >= tMug + 3.05 && t < tMug + 3.65) {
    countNum = "1";
    countLocal = (t - (tMug + 3.05)) / 0.60;
  } else if (t >= tCof + 1.25 && t < tCof + 1.88) {
    countNum = "3";
    countLocal = (t - (tCof + 1.25)) / 0.63;
  } else if (t >= tCof + 1.88 && t < tCof + 2.55) {
    countNum = "2";
    countLocal = (t - (tCof + 1.88)) / 0.67;
  } else if (t >= tCof + 2.55 && t < tCof + 3.15) {
    countNum = "1";
    countLocal = (t - (tCof + 2.55)) / 0.60;
  } else if (t >= tCnt && t < tCnt + 0.66) {
    countNum = "3";
    countLocal = (t - tCnt) / 0.66;
  } else if (t >= tCnt + 0.66 && t < tCnt + 1.40) {
    countNum = "2";
    countLocal = (t - (tCnt + 0.66)) / 0.74;
  } else if (t >= tCnt + 1.40 && t < tCnt + 2.18) {
    countNum = "1";
    countLocal = (t - (tCnt + 1.40)) / 0.78;
  } else if (t >= tCnt + 2.18 && t < tCnt + 3.25) {
    countNum = "0 ✕";
    countLocal = (t - (tCnt + 2.18)) / 1.07;
    countRed = true;
  }
  const countScale = countNum ? 1.28 - 0.28 * CAM_CURVES.land(Math.min(1, countLocal * 2.2)) : 1;
  const countOpacity = countNum ? Math.min(1, countLocal * 5) * Math.max(0, 1 - Math.max(0, countLocal - 0.72) / 0.28) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Crisp 2-frame Jump-Cut Ticks during Act 1 Hook & Act 3 Rule-Break Countdown */}
      {inSpan(t, S8.a1_hook_punch) && <JumpCutTick pulse={jcHook.tickPulse} />}
      {inSpan(t, S8.a3_count_321) && <JumpCutTick pulse={jcAct3.tickPulse} />}

      {/* Warm optical insight flash on Act 2 Eureka beat ("ты видишь будущее!") */}
      <FlashCut triggerFrame={Math.round(B8.future_flash * 30)} duration={9} peakOpacity={0.58} />

      {/* 4 Rapid Clue-Rewind Flash Cuts in Act 5 (sweater, café, STOP, morning clock!) */}
      <FlashCut triggerFrame={Math.round(S8.a5_flash_sweater[0] * 30)} duration={6} peakOpacity={0.52} />
      <FlashCut triggerFrame={Math.round(S8.a5_flash_cafe[0] * 30)} duration={6} peakOpacity={0.52} />
      <FlashCut triggerFrame={Math.round(S8.a5_flash_stop[0] * 30)} duration={6} peakOpacity={0.52} />
      <FlashCut triggerFrame={Math.round(S8.a5_flash_morning[0] * 30)} duration={6} peakOpacity={0.52} />

      {/* SINGLE CLIMAX IMPACT FRAME + BLINDING WHITE HAMMER SHATTER SHOCK (97.08s)! */}
      <ImpactFlash triggerFrame={Math.round(B8.hammer_crash * 30)} duration={4} accent="#8ce8ff" />
      <FlashCut
        triggerFrame={Math.round(B8.hammer_crash * 30)}
        duration={12}
        color="rgba(255,255,255,0.98)"
        peakOpacity={0.96}
      />

      {/* Multi-Layered Procedural Shattered-Mirror Fracture Overlay (97.10s .. end) */}
      {t >= B8.hammer_crash + 0.04 && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{
              opacity: Math.min(1, (t - B8.hammer_crash) / 0.14) * (t >= B8.loop_whisper ? 0.88 : 0.96),
            }}
          >
            <defs>
              <radialGradient id="shardVig" cx="50%" cy="46%" r="58%">
                <stop offset="0%" stopColor="rgba(0,0,0,0)" />
                <stop offset="52%" stopColor="rgba(4,8,16,0.38)" />
                <stop offset="100%" stopColor="rgba(2,4,10,0.92)" />
              </radialGradient>
              <radialGradient id="impactGlow" cx={SHATTER_DATA.cx} cy={SHATTER_DATA.cy} r="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="rgba(230, 248, 255, 0.78)" />
                <stop offset="22%" stopColor="rgba(140, 215, 255, 0.28)" />
                <stop offset="100%" stopColor="rgba(10, 20, 36, 0)" />
              </radialGradient>
              <linearGradient id="facetLight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(225, 245, 255, 0.65)" />
                <stop offset="50%" stopColor="rgba(145, 200, 238, 0.14)" />
                <stop offset="100%" stopColor="rgba(8, 16, 30, 0.55)" />
              </linearGradient>
              <linearGradient id="facetCool" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(175, 232, 255, 0.52)" />
                <stop offset="100%" stopColor="rgba(24, 52, 92, 0.35)" />
              </linearGradient>
              <linearGradient id="facetDark" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(3, 6, 14, 0.72)" />
                <stop offset="100%" stopColor="rgba(120, 175, 220, 0.22)" />
              </linearGradient>
            </defs>

            {/* Dark atmospheric edge vignette framing the central broken mirror */}
            {t >= B8.loop_whisper && <rect width="1080" height="1920" fill="url(#shardVig)" />}

            {/* Angled reflective mirror shard facets catching cold light at distinct tilts */}
            <g>
              {SHATTER_DATA.facets.map((f, idx) => (
                <polygon key={idx} points={f.points} fill={f.fill} opacity={f.opacity} />
              ))}
            </g>

            {/* Subtle chromatic cyan dispersion fringe offset along primary fracture lines */}
            <g transform="translate(-3, -2)" stroke="rgba(88, 224, 255, 0.42)" strokeWidth="4.2" strokeLinecap="round" fill="none">
              {SHATTER_DATA.mainPaths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>

            {/* Deep obsidian fracture fissures */}
            <g stroke="#04070e" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {SHATTER_DATA.mainPaths.map((d, i) => (
                <path key={`m${i}`} d={d} strokeWidth={i % 3 === 0 ? 7.5 : 4.8} />
              ))}
              {SHATTER_DATA.ringPaths.map((d, i) => (
                <path key={`r${i}`} d={d} strokeWidth={i < 40 ? 4.2 : 2.8} />
              ))}
              {SHATTER_DATA.subPaths.map((d, i) => (
                <path key={`s${i}`} d={d} strokeWidth="2.6" />
              ))}
            </g>

            {/* Razor silver-white optical specular bevel highlights along fracture edges */}
            <g transform="translate(2.5, 1.5)" stroke="rgba(225, 246, 255, 0.82)" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {SHATTER_DATA.mainPaths.map((d, i) => (
                <path key={`hm${i}`} d={d} strokeWidth={i % 3 === 0 ? 2.4 : 1.5} />
              ))}
              {SHATTER_DATA.ringPaths.map((d, i) => (
                <path key={`hr${i}`} d={d} strokeWidth="1.4" opacity="0.72" />
              ))}
              {SHATTER_DATA.subPaths.map((d, i) => (
                <path key={`hs${i}`} d={d} strokeWidth="1.2" opacity="0.65" />
              ))}
            </g>

            {/* Hammer impact crater frost glow & crushed glass micro-splinters */}
            <circle cx={SHATTER_DATA.cx} cy={SHATTER_DATA.cy} r="220" fill="url(#impactGlow)" />
            <g fill="rgba(235, 248, 255, 0.72)" stroke="#070c16" strokeWidth="1.8">
              {SHATTER_DATA.splinters.map((pts, i) => (
                <polygon key={i} points={pts} opacity={i % 2 === 0 ? 0.85 : 0.52} />
              ))}
            </g>
            <circle cx={SHATTER_DATA.cx} cy={SHATTER_DATA.cy} r="14" fill="#eef9ff" opacity="0.88" />
          </svg>
        </AbsoluteFill>
      )}

      {/* Subtle Eerie Closing Loop Question in upper safe zone during 2.05s visual tail */}
      {t >= B8.total_dur - 2.15 && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 88,
            right: 88,
            textAlign: "center",
            opacity: CAM_CURVES.reveal(Math.max(0, Math.min(1, (t - (B8.total_dur - 2.15)) / 0.55))),
          }}
        >
          <div
            style={{
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              fontWeight: 900,
              fontSize: 44,
              lineHeight: 1.22,
              letterSpacing: 1.2,
              color: "#e6f5ff",
              textShadow: "0 4px 24px rgba(0, 0, 0, 0.92), 0 0 18px rgba(130, 220, 255, 0.35)",
            }}
          >
            BLINZELT ES WIRKLICH GLEICHZEITIG?
          </div>
        </div>
      )}

      {/* Top-right sleek frosted glass mirror-lag pill during Hook (0–2.95s) */}
      {showHookBadge && (
        <div
          style={{
            position: "absolute",
            top: 215,
            right: 76,
            transform: `translateY(${(1 - hookIn) * -18}px) scale(${0.92 + 0.08 * hookIn})`,
            opacity: hookIn,
            background: "rgba(12, 22, 34, 0.76)",
            border: "2px solid rgba(130, 232, 255, 0.65)",
            borderRadius: 18,
            padding: "12px 22px",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.42)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: "#45e6ff",
              boxShadow: "0 0 12px #45e6ff",
            }}
          />
          <span
            style={{
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              fontWeight: 900,
              fontSize: 34,
              letterSpacing: 1.5,
              color: "#e9fbff",
            }}
          >
            +3,0 SEK
          </span>
        </div>
      )}

      {/* Giant translucent diegetic 3-2-1 / 0 ✕ counter */}
      {countNum && (
        <div
          style={{
            position: "absolute",
            top: countRed || t >= B8.night_bath ? 158 : 430,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            opacity: countOpacity,
            transform: `scale(${countScale})`,
          }}
        >
          <div
            style={{
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              fontWeight: 900,
              fontSize: countRed ? 176 : 196,
              lineHeight: 1,
              color: countRed ? "#ff3b47" : countNum === "1" ? "#6cf2ff" : "#f4fbff",
              textShadow: countRed
                ? "0 8px 36px rgba(40, 4, 10, 0.88), 0 0 34px rgba(255, 50, 65, 0.72)"
                : "0 8px 34px rgba(10, 24, 42, 0.78), 0 0 28px rgba(96, 235, 255, 0.55)",
              WebkitTextStroke: "4px rgba(17, 29, 46, 0.75)",
            }}
          >
            {countNum}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
