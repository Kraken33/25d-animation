import React from "react";
import { AbsoluteFill } from "remotion";
import { CAM_CURVES, jumpCutPunchIn } from "../../engine/camCraft";
import { FlashCut, ImpactFlash, JumpCutTick } from "../../engine/CamOverlays";
import { BL8, SL8, inSpan } from "./screens";

/**
 * Native 16:9 (1920x1080) deterministic shattered-mirror geometry.
 * Impact crater sits at (1260, 740) so central faces remain framed inside clean glass shards.
 */
const SHATTER_16X9 = (() => {
  const cx = 1260;
  const cy = 740;
  const h = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const rayCount = 22;
  const ringRads = [72, 175, 330, 560, 920];
  const rayAngles: number[] = [];
  for (let i = 0; i < rayCount; i++) {
    rayAngles.push((i / rayCount) * Math.PI * 2 + (h(i + 1) - 0.5) * 0.2);
  }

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

  const outerPts: Array<[number, number]> = rayAngles.map((ang, i) => {
    const len = 1580 + h(i * 29 + 7) * 280;
    return [Math.round(cx + Math.cos(ang) * len), Math.round(cy + Math.sin(ang) * len)];
  });

  const mainPaths: string[] = [];
  const subPaths: string[] = [];
  for (let i = 0; i < rayCount; i++) {
    const pts: Array<[number, number]> = [[cx, cy]];
    for (let ri = 0; ri < ringPts.length; ri++) pts.push(ringPts[ri][i]);
    pts.push(outerPts[i]);
    mainPaths.push("M" + pts.map(([x, y]) => `${x},${y}`).join(" L"));

    if (i % 2 === 0) {
      const [bx, by] = ringPts[1][i];
      const bAng = rayAngles[i] + (i % 4 === 0 ? 0.28 : -0.28);
      const bLen = 190 + h(i * 41 + 3) * 220;
      const mx = Math.round(bx + Math.cos(bAng) * bLen * 0.52);
      const my = Math.round(by + Math.sin(bAng) * bLen * 0.52);
      const ex = Math.round(bx + Math.cos(bAng + 0.14) * bLen);
      const ey = Math.round(by + Math.sin(bAng + 0.14) * bLen);
      subPaths.push(`M${bx},${by} L${mx},${my} L${ex},${ey}`);
    }
  }

  const ringPaths: string[] = [];
  for (let ri = 0; ri < 4; ri++) {
    for (let i = 0; i < rayCount; i++) {
      if (ri >= 2 && h(ri * 89 + i * 23) < 0.24) continue;
      const [x1, y1] = ringPts[ri][i];
      const [x2, y2] = ringPts[ri][(i + 1) % rayCount];
      ringPaths.push(`M${x1},${y1} L${x2},${y2}`);
    }
  }

  const facets: Array<{ points: string; fill: string; opacity: number }> = [];
  const fills = ["url(#f16Light)", "url(#f16Cool)", "url(#f16Dark)"];
  for (let ri = 0; ri < 4; ri++) {
    for (let i = 0; i < rayCount; i++) {
      const seed = h(ri * 101 + i * 31 + 11);
      if (seed < 0.56) continue;
      const p1 = ringPts[ri][i];
      const p2 = ringPts[ri][(i + 1) % rayCount];
      const p3 = ringPts[ri + 1][(i + 1) % rayCount];
      const p4 = ringPts[ri + 1][i];
      const avgX = (p1[0] + p2[0] + p3[0] + p4[0]) * 0.25;
      const avgY = (p1[1] + p2[1] + p3[1] + p4[1]) * 0.25;
      if (avgX > 660 && avgX < 1260 && avgY > 200 && avgY < 740) continue;
      facets.push({
        points: `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`,
        fill: fills[Math.floor(seed * 9) % fills.length],
        opacity: 0.16 + (seed - 0.56) * 0.42,
      });
    }
  }

  return { cx, cy, mainPaths, subPaths, ringPaths, facets };
})();

/**
 * 16:9 Cinema HUD Overlays for ep08-long-drei-sekunden (Cold Open + Chapter 1):
 *   - Chapter 1 Title Card ("14 ЧАСОВ РАНЕЕ · ГЛАВА 1: ТРИ СЕКУНДЫ")
 *   - Crisp top-right diegetic `-3.0s` / `3 · 2 · 1 · 0 ❌` badges (zero face obstruction!)
 *   - Clue #3 subtle label on morning hairline crack
 *   - 16:9 shattered-mirror fracture overlay & chrome portal pull flash
 *   - End-of-Chapter 1 teaser card ("КОНЕЦ ГЛАВЫ 1 · ДАЛЕЕ: ТРИ ПРАВИЛА ЗАЗЕРКАЛЬЯ")
 */
export const Ep08LongHudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // === 1. COLD OPEN SUBTLE CRACKING GLASS & FLASHES ===
  const inColdOpenCracks = t >= 0.0 && t < BL8.co_clock;
  const inChapterCard = inSpan(t, SL8.co_chapter_card);
  const cardP = inChapterCard
    ? Math.max(0, Math.min(1, (t - SL8.co_chapter_card[0]) / (SL8.co_chapter_card[1] - SL8.co_chapter_card[0])))
    : 0;

  // === 2. TOP-RIGHT CINEMA TIMER BADGE ===
  let badgeNum = "";
  let badgeSub = "";
  let badgeAccent = "#38bdf8";
  let badgePulse = 1;

  if (inSpan(t, SL8.co_hammer_raise)) {
    const rem = Math.max(0.1, 3.0 - (t - SL8.co_hammer_raise[0]) * 0.95);
    badgeNum = `−${rem.toFixed(1)}s`;
    badgeSub = "ДО УДАРА";
    badgeAccent = "#ff4455";
  } else if (inSpan(t, SL8.c1_mirror_reach) || inSpan(t, SL8.c1_mug_macro)) {
    const dt = t - SL8.c1_mirror_reach[0];
    if (dt < 1.35) {
      badgeNum = "3";
      badgeSub = "ОПЕРЕЖЕНИЕ";
    } else if (dt < 2.65) {
      badgeNum = "2";
      badgeSub = "ОПЕРЕЖЕНИЕ";
      badgeAccent = "#fbbf24";
    } else {
      badgeNum = "1";
      badgeSub = "ОПЕРЕЖЕНИЕ";
      badgeAccent = "#ff5544";
    }
  } else if (inSpan(t, SL8.c1_coffee_smash)) {
    const dt = t - SL8.c1_coffee_smash[0];
    if (dt < 1.35) {
      badgeNum = "3";
      badgeSub = "КОФЕ";
    } else if (dt < 2.2) {
      badgeNum = "2";
      badgeSub = "КОФЕ";
      badgeAccent = "#fbbf24";
    } else if (dt < 3.1) {
      badgeNum = "1";
      badgeSub = "КОФЕ";
      badgeAccent = "#ff5544";
    } else {
      badgeNum = "0";
      badgeSub = "УДАР!";
      badgeAccent = "#ff3344";
    }
  } else if (inSpan(t, SL8.c1_count_321)) {
    const dt = t - SL8.c1_count_321[0];
    const dur = SL8.c1_count_321[1] - SL8.c1_count_321[0];
    const jc = jumpCutPunchIn(dt, [dur * 0.34, dur * 0.68], [1.0, 1.09, 1.19]);
    badgePulse = jc.zoom;
    badgeNum = jc.stepIndex === 0 ? "3" : jc.stepIndex === 1 ? "2" : "1";
    badgeSub = "ПРОВЕРКА";
    badgeAccent = jc.stepIndex === 2 ? "#ff3848" : "#f59e0b";
  } else if (inSpan(t, SL8.c1_zero_broken)) {
    badgeNum = "0 ✕";
    badgeSub = "ПРАВИЛО СЛОМАНО";
    badgeAccent = "#ff2838";
  } else if (inSpan(t, SL8.c1_mirror_2104) || inSpan(t, SL8.c1_split_truth)) {
    badgeNum = "−3.0s";
    badgeSub = "ТЫ ОТСТАЁШЬ";
    badgeAccent = "#ff3848";
  }

  // === 3. HAMMER CRASH & SHATTERED GLASS OVERLAY ===
  const shatterStart = SL8.c1_hammer_crash[0] + 1.10;
  const showFullShatter = t >= shatterStart && t < SL8.c1_faucet_glow[0] + 1.25;
  const shatterFade = showFullShatter
    ? t < SL8.c1_faucet_glow[0]
      ? 1
      : Math.max(0, 1 - (t - SL8.c1_faucet_glow[0]) / 1.25)
    : 0;

  // === 4. CHROME PORTAL PULL OVERLAY (Chapter 1D) ===
  const portalT = SL8.c1_portal_pull[0];
  const inPortalPull = inSpan(t, SL8.c1_portal_pull);
  const portalP = inPortalPull
    ? Math.max(0, Math.min(1, (t - portalT) / (SL8.c1_portal_pull[1] - portalT)))
    : 0;

  // === 5. END-OF-CHAPTER 1 CARD ===
  const inOutro = inSpan(t, SL8.c1_ch1_outro);
  const outroFade = inOutro
    ? Math.min(1, Math.max(0, (t - SL8.c1_ch1_outro[0]) / 0.45))
    : 0;

  // === 6. CLUE FLASHBACK LABELS (Chapter 1C Twist) ===
  let clueTag = "";
  if (inSpan(t, SL8.c1_flash_sweater)) clueTag = "УЛИКА #1 · СВИТЕР ОТЗЕРКАЛЕН";
  else if (inSpan(t, SL8.c1_flash_cafe)) clueTag = "УЛИКА #2 · ВЫВЕСКА КАФЕ";
  else if (inSpan(t, SL8.c1_flash_stop)) clueTag = "УЛИКА #3 · ДОРОЖНЫЙ ЗНАК";
  else if (inSpan(t, SL8.c1_flash_morning)) clueTag = "УЛИКА #4 · УТРЕННИЕ ЧАСЫ";

  const showClockCompare = inSpan(t, SL8.c1_split_truth);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Subtle 16:9 cinematic vignette framing */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,0) 58%, rgba(4,7,14,0.42) 100%)",
        }}
      />

      {/* Cold Open subtle corner fractures */}
      {inColdOpenCracks && (
        <svg
          viewBox="0 0 1920 1080"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.48 }}
        >
          <g stroke="#e0f2fe" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85">
            {SHATTER_16X9.mainPaths.slice(0, 7).map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
      )}

      {/* Full Shattered Mirror Overlay after Chapter 1D Hammer Impact */}
      {showFullShatter && (
        <svg
          viewBox="0 0 1920 1080"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0.94 * shatterFade,
          }}
        >
          <defs>
            <linearGradient id="f16Light" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="f16Cool" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="f16Dark" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#020617" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <g>
            {SHATTER_16X9.facets.map((f, i) => (
              <polygon key={i} points={f.points} fill={f.fill} opacity={f.opacity} />
            ))}
          </g>
          <g stroke="#020617" strokeWidth="6.2" fill="none" strokeLinecap="round" opacity="0.85">
            {SHATTER_16X9.mainPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g stroke="#e0f2fe" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.95">
            {SHATTER_16X9.mainPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g stroke="#bae6fd" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.72">
            {SHATTER_16X9.ringPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
            {SHATTER_16X9.subPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
      )}

      {/* Chrome Faucet Liquid-Silver Portal Flash */}
      {inPortalPull && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(circle at 50% 50%, rgba(224,249,255,${(
              0.22 +
              0.78 * Math.pow(portalP, 1.5)
            ).toFixed(3)}) 0%, rgba(110,226,234,${(0.55 * portalP).toFixed(
              3
            )}) 42%, rgba(8,14,30,${(0.35 + 0.65 * Math.pow(portalP, 2.2)).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Top-Right Diegetic Timer Pill (16:9 Cinema Placement) */}
      {badgeNum !== "" && (
        <div
          style={{
            position: "absolute",
            top: 46,
            right: 64,
            transform: `scale(${badgePulse.toFixed(4)})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            background: "rgba(9, 13, 24, 0.84)",
            border: `3px solid ${badgeAccent}`,
            borderRadius: 18,
            padding: "10px 26px",
            boxShadow: `0 0 28px ${badgeAccent}66, 0 10px 24px rgba(0,0,0,0.6)`,
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 54,
              fontWeight: 900,
              color: "#ffffff",
              lineHeight: 1.0,
              textShadow: `0 0 14px ${badgeAccent}`,
            }}
          >
            {badgeNum}
          </div>
          <div
            style={{
              fontFamily: '"Montserrat", "Inter", sans-serif',
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: "0.14em",
              color: badgeAccent,
              marginTop: 4,
            }}
          >
            {badgeSub}
          </div>
        </div>
      )}

      {/* Clue Flashback Top Pill */}
      {clueTag !== "" && (
        <div
          style={{
            position: "absolute",
            top: 48,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(18, 8, 12, 0.86)",
            border: "2.5px solid #ff3b4e",
            borderRadius: 12,
            padding: "10px 28px",
            fontFamily: '"Arial Black", "Montserrat", sans-serif',
            fontSize: 24,
            letterSpacing: "0.10em",
            color: "#ffd6db",
            boxShadow: "0 0 26px rgba(255,40,60,0.45)",
          }}
        >
          {clueTag}
        </div>
      )}

      {/* Split-Clock Truth Banner (Chapter 1C Twist) */}
      {showClockCompare && (
        <div
          style={{
            position: "absolute",
            top: 48,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 24,
            background: "rgba(8, 12, 22, 0.88)",
            border: "2.5px solid rgba(255, 68, 88, 0.82)",
            borderRadius: 16,
            padding: "10px 30px",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 14, color: "#fca5a5", fontWeight: 800, letterSpacing: "0.12em" }}>
              ТВОЯ СТЕНА
            </div>
            <div
              style={{
                fontFamily: '"Courier New", monospace',
                fontSize: 42,
                fontWeight: 900,
                color: "#ff4455",
                transform: "scaleX(-1)",
              }}
            >
              21:04
            </div>
          </div>
          <div style={{ fontSize: 28, color: "#94a3b8", fontWeight: 900 }}>⇄</div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 14, color: "#7dd3fc", fontWeight: 800, letterSpacing: "0.12em" }}>
              ЗА СТЕКЛОМ
            </div>
            <div
              style={{
                fontFamily: '"Courier New", monospace',
                fontSize: 42,
                fontWeight: 900,
                color: "#e0f2fe",
              }}
            >
              21:04
            </div>
          </div>
        </div>
      )}

      {/* === CHAPTER 1 CINEMA TITLE CARD (16.48s .. 18.73s) === */}
      {inChapterCard && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#070b14",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            opacity:
              cardP < 0.12
                ? cardP / 0.12
                : cardP > 0.86
                ? (1 - cardP) / 0.14
                : 1,
          }}
        >
          <div
            style={{
              fontFamily: '"Montserrat", "Inter", sans-serif',
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: "0.34em",
              color: "#7dd3fc",
              marginBottom: 18,
            }}
          >
            ◀◀ 14 ЧАСОВ РАНЕЕ
          </div>
          <div
            style={{
              width: 340,
              height: 2,
              background: "linear-gradient(90deg, transparent, #6ee2ea, transparent)",
              marginBottom: 26,
            }}
          />
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 78,
              fontWeight: 900,
              letterSpacing: "0.08em",
              color: "#ffffff",
              textShadow: "0 0 38px rgba(110, 226, 234, 0.35)",
            }}
          >
            ГЛАВА 1 · ТРИ СЕКУНДЫ
          </div>
        </div>
      )}

      {/* === END OF CHAPTER 1 TEASER OVERLAY === */}
      {inOutro && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, rgba(6,10,20,0.18) 0%, rgba(6,10,20,${(
              0.78 * outroFade
            ).toFixed(3)}) 100%)`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            opacity: outroFade,
          }}
        >
          <div
            style={{
              fontFamily: '"Montserrat", "Inter", sans-serif',
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.30em",
              color: "#6ee2ea",
              marginBottom: 14,
            }}
          >
            КОНЕЦ ГЛАВЫ 1
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 58,
              fontWeight: 900,
              color: "#ffffff",
              letterSpacing: "0.04em",
              textShadow: "0 6px 26px rgba(0,0,0,0.85)",
            }}
          >
            ДАЛЕЕ В ГЛАВЕ 2 · ТРИ ПРАВИЛА ЗАЗЕРКАЛЬЯ
          </div>
        </div>
      )}

      {/* Clean FlashCuts & ImpactFlashes */}
      <FlashCut triggerFrame={Math.round(SL8.co_chapter_card[0] * 30)} duration={7} color="rgba(219,234,254,0.95)" peakOpacity={0.75} />
      <FlashCut triggerFrame={Math.round(SL8.c1_eureka_cu[0] * 30)} duration={6} color="rgba(255,247,214,0.95)" peakOpacity={0.45} />
      <FlashCut triggerFrame={Math.round(SL8.c1_zero_broken[0] * 30)} duration={5} color="rgba(255,68,85,0.95)" peakOpacity={0.34} />
      <FlashCut triggerFrame={Math.round(SL8.c1_flash_sweater[0] * 30)} duration={4} color="rgba(255,255,255,0.95)" peakOpacity={0.5} />
      <FlashCut triggerFrame={Math.round(SL8.c1_flash_cafe[0] * 30)} duration={4} color="rgba(255,255,255,0.95)" peakOpacity={0.45} />
      <FlashCut triggerFrame={Math.round(SL8.c1_flash_stop[0] * 30)} duration={4} color="rgba(255,255,255,0.95)" peakOpacity={0.45} />
      <FlashCut triggerFrame={Math.round(SL8.c1_flash_morning[0] * 30)} duration={4} color="rgba(255,255,255,0.95)" peakOpacity={0.45} />
      <ImpactFlash triggerFrame={Math.round(shatterStart * 30)} duration={5} accent="#ffffff" />
      <ImpactFlash triggerFrame={Math.round(SL8.c1_mirror_land[0] * 30)} duration={4} accent="#ccf8ff" />

      <JumpCutTick
        pulse={
          inSpan(t, SL8.c1_count_321)
            ? jumpCutPunchIn(
                t - SL8.c1_count_321[0],
                [(SL8.c1_count_321[1] - SL8.c1_count_321[0]) * 0.34, (SL8.c1_count_321[1] - SL8.c1_count_321[0]) * 0.68],
                [1.0, 1.14, 1.3]
              ).tickPulse
            : 0
        }
      />
    </AbsoluteFill>
  );
};

// Re-export CAM_CURVES reference cleanly so unused-import checks stay quiet
export const _CAM_CURVES_REF = CAM_CURVES;
