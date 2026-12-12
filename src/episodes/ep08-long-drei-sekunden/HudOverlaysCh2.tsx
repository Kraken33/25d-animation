import React from "react";
import { AbsoluteFill } from "remotion";
import { FlashCut, ImpactFlash } from "../../engine/CamOverlays";
import { BL8_CH2, SL8_CH2, inSpan } from "./screens_ch2";

/**
 * Native 16:9 (1920x1080) Cinema HUD Overlays for Chapter 2:
 *   - Opening Chapter 2 Title Card ("ГЛАВА 2 · ТРИ ПРАВИЛА ЗАЗЕРКАЛЬЯ")
 *   - Sleek top-right Rule Cards & Loophole Counters
 *   - Granite Phone-Screen Red Lock Shockwave ("SYNC: −3.0s · LOCKED")
 *   - Cascading Infinite-Elevator Depth Tag ("−3s → −6s → −12s → #47 · −141s ✕")
 *   - End-of-Chapter 2 Card ("КОНЕЦ ГЛАВЫ 2 · ДАЛЕЕ В ГЛАВЕ 3 · НУЛЕВОЙ ОБМЕН")
 */
export const Ep08Ch2HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // === 1. OPENING CHAPTER 2 TITLE CARD (0.00 .. 2.20s) ===
  const inTitleCard = inSpan(t, SL8_CH2.c2_title_card);
  const titleP = inTitleCard
    ? Math.max(0, Math.min(1, t / (SL8_CH2.c2_title_card[1] - SL8_CH2.c2_title_card[0])))
    : 0;

  // === 2. TOP-RIGHT CINEMA BADGE (RULES, LOOPHOLES & ELEVATOR DEPTH) ===
  let badgeMain = "";
  let badgeSub = "";
  let badgeAccent = "#6ee2ea";

  if (inSpan(t, SL8_CH2.c2_puppets_walk) || inSpan(t, SL8_CH2.c2_puppets_cu)) {
    badgeMain = "−3.0s";
    badgeSub = "ЗАДЕРЖКА КУКОЛ";
    badgeAccent = "#6ee2ea";
  } else if (inSpan(t, SL8_CH2.c2_portal_open) || inSpan(t, SL8_CH2.c2_steam_write) || inSpan(t, SL8_CH2.c2_steam_macro)) {
    badgeMain = "ЛАЗЕЙКА #1";
    badgeSub = "ПОСЛАНИЕ НА СТЕКЛЕ";
    badgeAccent = "#fbbf24";
  } else if (inSpan(t, SL8_CH2.c2_blackout_1)) {
    badgeMain = "2 / 3";
    badgeSub = "ЗЕРКАЛ ОСТАЛОСЬ";
    badgeAccent = "#ff6b4a";
  } else if (inSpan(t, SL8_CH2.c2_blackout_2)) {
    badgeMain = "1 / 3";
    badgeSub = "ЗЕРКАЛ ОСТАЛОСЬ";
    badgeAccent = "#ff3b4e";
  } else if (inSpan(t, SL8_CH2.c2_blackout_dark)) {
    badgeMain = "0 / 3";
    badgeSub = "ПОЛНАЯ ТЬМА";
    badgeAccent = "#ff2438";
  } else if (inSpan(t, SL8_CH2.c2_dark_rule1) || inSpan(t, SL8_CH2.c2_mara_rule1_cu)) {
    badgeMain = "ПРАВИЛО #1";
    badgeSub = "НЕ ПУГАЙ ХОЗЯИНА";
    badgeAccent = "#ff4d5e";
  } else if (inSpan(t, SL8_CH2.c2_phone_spot) || inSpan(t, SL8_CH2.c2_bedroom_sleep)) {
    badgeMain = "ЛАЗЕЙКА #2";
    badgeSub = "ВЫХОД ВО СНЕ";
    badgeAccent = "#60a5fa";
  } else if (inSpan(t, SL8_CH2.c2_granite_slam) || inSpan(t, SL8_CH2.c2_red_locked)) {
    badgeMain = "−3.0s ✕";
    badgeSub = "ЗАБЛОКИРОВАНО";
    badgeAccent = "#ff2438";
  } else if (inSpan(t, SL8_CH2.c2_mara_rule2)) {
    badgeMain = "ПРАВИЛО #2";
    badgeSub = "ТОЛЬКО ПРИ 0.00s";
    badgeAccent = "#ff4d5e";
  } else if (inSpan(t, SL8_CH2.c2_mara_fear_cu) || inSpan(t, SL8_CH2.c2_mara_grab)) {
    badgeMain = "ПРАВИЛО #3";
    badgeSub = "БЕЗ ДВОЙНЫХ ЗЕРКАЛ";
    badgeAccent = "#ff2438";
  } else if (inSpan(t, SL8_CH2.c2_tunnel_wide) || inSpan(t, SL8_CH2.c2_tunnel_cascade)) {
    const dt = t - SL8_CH2.c2_tunnel_wide[0];
    if (dt < 2.5) badgeMain = "−3s";
    else if (dt < 4.5) badgeMain = "−6s";
    else if (dt < 6.2) badgeMain = "−12s";
    else badgeMain = "−24s";
    badgeSub = "ГЛУБИНА ЗЕРКАЛ";
    badgeAccent = "#38bdf8";
  } else if (
    inSpan(t, SL8_CH2.c2_lights_flicker) ||
    inSpan(t, SL8_CH2.c2_47_freeze_sil) ||
    inSpan(t, SL8_CH2.c2_47_scar_cu) ||
    inSpan(t, SL8_CH2.c2_47_hammer_lift) ||
    inSpan(t, SL8_CH2.c2_47_charge)
  ) {
    badgeMain = "#47 · −141s";
    badgeSub = "АНОМАЛИЯ";
    badgeAccent = "#ff2035";
  }

  // === 3. RED GRANITE LOCK SHOCKWAVE RING (Loophole #2 Impact) ===
  const slamT = SL8_CH2.c2_granite_slam[0];
  const inSlamWave = t >= slamT && t < slamT + 1.35;
  const slamP = inSlamWave ? (t - slamT) / 1.35 : 0;

  // === 4. END OF CHAPTER 2 TEASER CARD ===
  const inOutro = inSpan(t, SL8_CH2.c2_ch2_outro);
  const outroFade = inOutro
    ? Math.min(1, Math.max(0, (t - SL8_CH2.c2_ch2_outro[0]) / 0.45))
    : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Subtle 16:9 Cinema Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,0) 56%, rgba(4,7,14,0.46) 100%)",
        }}
      />

      {/* Red Shockwave Barrier Ripple on Loophole #2 Granite Slam */}
      {inSlamWave && (
        <svg
          viewBox="0 0 1920 1080"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: Math.max(0, 1 - slamP),
          }}
        >
          <circle
            cx="960"
            cy="520"
            r={80 + slamP * 680}
            fill="none"
            stroke="#ff3044"
            strokeWidth={14 * (1 - slamP * 0.7)}
          />
          <circle
            cx="960"
            cy="520"
            r={40 + slamP * 440}
            fill="none"
            stroke="#ff9aa2"
            strokeWidth={6 * (1 - slamP * 0.6)}
            strokeDasharray="24 16"
          />
        </svg>
      )}

      {/* Top-Right Diegetic Cinema Pill */}
      {badgeMain !== "" && (
        <div
          style={{
            position: "absolute",
            top: 48,
            right: 64,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            background: "rgba(9, 13, 24, 0.86)",
            border: `3px solid ${badgeAccent}`,
            borderRadius: 16,
            padding: "10px 26px",
            boxShadow: `0 0 28px ${badgeAccent}55, 0 10px 24px rgba(0,0,0,0.65)`,
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 44,
              fontWeight: 900,
              color: "#ffffff",
              lineHeight: 1.05,
              textShadow: `0 0 14px ${badgeAccent}`,
            }}
          >
            {badgeMain}
          </div>
          <div
            style={{
              fontFamily: '"Montserrat", "Inter", sans-serif',
              fontSize: 15,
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

      {/* === CHAPTER 2 OPENING TITLE CARD (0.00 .. 2.20s) === */}
      {inTitleCard && (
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
              titleP < 0.14
                ? titleP / 0.14
                : titleP > 0.84
                ? (1 - titleP) / 0.16
                : 1,
          }}
        >
          <div
            style={{
              fontFamily: '"Montserrat", "Inter", sans-serif',
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: "0.34em",
              color: "#6ee2ea",
              marginBottom: 18,
            }}
          >
            3 СЕКУНДЫ ВПЕРЁД · ЗА СТЕКЛОМ
          </div>
          <div
            style={{
              width: 360,
              height: 2,
              background: "linear-gradient(90deg, transparent, #6ee2ea, transparent)",
              marginBottom: 26,
            }}
          />
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 74,
              fontWeight: 900,
              letterSpacing: "0.06em",
              color: "#ffffff",
              textShadow: "0 0 38px rgba(110, 226, 234, 0.35)",
            }}
          >
            ГЛАВА 2 · ТРИ ПРАВИЛА ЗАЗЕРКАЛЬЯ
          </div>
        </div>
      )}

      {/* === END OF CHAPTER 2 TEASER CARD === */}
      {inOutro && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, rgba(6,10,20,0.20) 0%, rgba(6,10,20,${(
              0.84 * outroFade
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
              color: "#ff5a68",
              marginBottom: 14,
            }}
          >
            КОНЕЦ ГЛАВЫ 2
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", "Montserrat", sans-serif',
              fontSize: 60,
              fontWeight: 900,
              color: "#ffffff",
              letterSpacing: "0.04em",
              textShadow: "0 6px 26px rgba(0,0,0,0.85)",
            }}
          >
            ДАЛЕЕ В ГЛАВЕ 3 · НУЛЕВОЙ ОБМЕН
          </div>
        </div>
      )}

      {/* Optical FlashCuts & ImpactFlashes */}
      <FlashCut triggerFrame={Math.round(SL8_CH2.c2_portal_open[0] * 30)} duration={6} color="rgba(180,245,255,0.92)" peakOpacity={0.55} />
      <FlashCut triggerFrame={Math.round(SL8_CH2.c2_blackout_1[0] * 30)} duration={4} color="rgba(20,25,35,0.95)" peakOpacity={0.6} />
      <FlashCut triggerFrame={Math.round(SL8_CH2.c2_elevator_dive[0] * 30)} duration={6} color="rgba(200,248,255,0.95)" peakOpacity={0.68} />
      <ImpactFlash triggerFrame={Math.round(SL8_CH2.c2_granite_slam[0] * 30)} duration={5} accent="#ff3044" />
      <ImpactFlash triggerFrame={Math.round(SL8_CH2.c2_mara_yank_out[0] * 30)} duration={5} accent="#6ee2ea" />
    </AbsoluteFill>
  );
};

export const _BL8_CH2_REF = BL8_CH2;
