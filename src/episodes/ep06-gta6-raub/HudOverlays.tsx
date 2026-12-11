import React from "react";
import { AbsoluteFill } from "remotion";
import { EP06_LANG, S6 } from "./screens";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Crisp 1080x1920 diegetic UI & story cards for Episode 06.
 * Positioned strictly inside SAFE_ZONES.combined so subtitles (`subTop`) never collide.
 */
export const Ep06HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  const ru = EP06_LANG === "ru";

  // 1. Dark-Mode Delivery App Cascade (s08..s09)
  if (t >= S6.s08_delivery_phone && t < S6.s10_tram_braking) {
    const dt = t - S6.s08_delivery_phone;
    const cards = ru
      ? [
          { app: "Я.ЕДА / ДОСТАВКА", status: "ОТМЕНЕНО · Курьер ушёл в GTA 6", t0: 0.08 },
          { app: "ПИЦЦА-ЭКСПРЕСС", status: "ОТМЕНЕНО · Повар ушёл в GTA 6", t0: 0.58 },
          { app: "ТАКСИ-ГОРОД", status: "ОТМЕНЕНО · 0 машин на линии", t0: 1.08 },
          { app: "ПРОДУКТЫ 15 МИН", status: "0 КУРЬЕРОВ В РАДИУСЕ 12 КМ", t0: 1.65, big: true },
        ]
      : [
          { app: "LIEFERAPP", status: "STORNIERT · Fahrer zockt GTA 6", t0: 0.08 },
          { app: "PIZZA-BLITZ", status: "STORNIERT · Küche offline", t0: 0.58 },
          { app: "CITY-TAXI", status: "STORNIERT · 0 Fahrer online", t0: 1.08 },
          { app: "EXPRESS-MARKT", status: "0 FAHRER IM UMKREIS 12 KM", t0: 1.65, big: true },
        ];

    return (
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 220,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 780,
            borderRadius: 46,
            background: "linear-gradient(165deg, #101624 0%, #090d16 100%)",
            border: "8px solid #2b3854",
            boxShadow: "0 30px 90px rgba(0,0,0,0.85), 0 0 50px rgba(255,58,108,0.22)",
            padding: "34px 34px 40px",
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          {/* Phone notch & time */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#9db0d1",
              fontSize: 28,
              fontWeight: 800,
              marginBottom: 24,
            }}
          >
            <span>00:03</span>
            <div style={{ width: 160, height: 22, borderRadius: 12, background: "#05070c" }} />
            <span style={{ color: "#ff4f73" }}>5G · 12 km</span>
          </div>

          <div
            style={{
              color: "#ffffff",
              fontSize: 40,
              fontWeight: 900,
              marginBottom: 22,
              letterSpacing: 0.5,
            }}
          >
            {ru ? "СТАТУС ЗАКАЗОВ" : "BESTELLSTATUS"}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {cards.map((c, idx) => {
              const p = clamp01((dt - c.t0) / 0.24);
              const sc = 0.85 + 0.15 * easeOutBack(p);
              return (
                <div
                  key={idx}
                  style={{
                    opacity: p,
                    transform: `scale(${sc}) translateY(${(1 - p) * 18}px)`,
                    borderRadius: 22,
                    padding: c.big ? "24px 24px" : "18px 22px",
                    background: c.big
                      ? "linear-gradient(90deg, #6e1227 0%, #a31838 100%)"
                      : "rgba(31, 41, 64, 0.94)",
                    border: c.big ? "4px solid #ff5978" : "2px solid #36476b",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#dce7fa", fontSize: 26, fontWeight: 800 }}>{c.app}</span>
                    <span
                      style={{
                        background: "#ff3355",
                        color: "#fff",
                        fontSize: 22,
                        fontWeight: 900,
                        padding: "4px 14px",
                        borderRadius: 10,
                      }}
                    >
                      ✕
                    </span>
                  </div>
                  <div
                    style={{
                      color: c.big ? "#fff480" : "#ff859b",
                      fontSize: c.big ? 34 : 28,
                      fontWeight: 900,
                    }}
                  >
                    {c.status}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 2. Neon Heist Route Map Card (s19_plan_map_hud)
  if (t >= S6.s19_plan_map_hud && t < S6.s20_store_horizon_view) {
    const dt = t - S6.s19_plan_map_hud;
    const p = clamp01(dt / 0.35);
    const dashOff = (1 - clamp01(dt / 1.4)) * 420;
    return (
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 180,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 820,
            borderRadius: 36,
            background: "linear-gradient(160deg, #0d1526 0%, #15102b 100%)",
            border: "6px solid #38e8ff",
            boxShadow: "0 24px 80px rgba(0,0,0,0.82), 0 0 45px rgba(56,232,255,0.28)",
            padding: 34,
            opacity: p,
            transform: `scale(${0.9 + 0.1 * easeOutBack(p)})`,
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 22,
            }}
          >
            <span style={{ color: "#4ff6ff", fontSize: 34, fontWeight: 900 }}>
              {ru ? "МАРШРУТ · НОЧЬ" : "ROUTE · MITTERNACHT"}
            </span>
            <span
              style={{
                background: "#16a34a",
                color: "#fff",
                fontSize: 28,
                fontWeight: 900,
                padding: "8px 18px",
                borderRadius: 14,
              }}
            >
              {ru ? "0 ПОЛИЦИИ ✓" : "0 POLIZEI ✓"}
            </span>
          </div>

          <svg viewBox="0 0 740 340" style={{ width: "100%", borderRadius: 20, background: "#090f1d" }}>
            {/* Crisp grid streets */}
            {[60, 140, 220, 300].map((y) => (
              <line key={y} x1={0} y1={y} x2={740} y2={y} stroke="#1c2a48" strokeWidth={8} />
            ))}
            {[110, 270, 440, 610].map((x) => (
              <line key={x} x1={x} y1={0} x2={x} y2={340} stroke="#1c2a48" strokeWidth={8} />
            ))}
            {/* Animated neon path */}
            <path
              d="M 110 280 L 110 140 L 440 140 L 440 70 L 610 70"
              fill="none"
              stroke="#ff4fd8"
              strokeWidth={14}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="420"
              strokeDashoffset={dashOff}
            />
            {/* Start pin (YOU) */}
            <circle cx={110} cy={280} r={22} fill="#38e8ff" stroke="#090f1d" strokeWidth={6} />
            <text x={110} y={328} fill="#38e8ff" fontSize={28} fontWeight={900} textAnchor="middle">
              {ru ? "ТЫ" : "DU"}
            </text>
            {/* Target pin (TECH-ARENA) */}
            <rect x={545} y={32} width={150} height={62} rx={14} fill="#ff4fd8" />
            <text x={620} y={72} fill="#ffffff" fontSize={26} fontWeight={900} textAnchor="middle">
              {ru ? "ТЕХ-АРЕНА" : "TECH-ARENA"}
            </text>
          </svg>

          <div
            style={{
              marginTop: 22,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#ffffff",
              fontSize: 44,
              fontWeight: 900,
            }}
          >
            <span style={{ color: "#ffe047" }}>200 m</span>
            <span style={{ color: "#a5b8d9", fontSize: 32 }}>
              {ru ? "2 мин пешком · улицы пусты" : "2 Min. · leere Straßen"}
            </span>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 3. Macro Alarm Panel Sticky Note (s31_alarm_sticky_hud)
  if (t >= S6.s31_alarm_sticky_hud && t < S6.s32_ben_puzzled_mask) {
    const dt = t - S6.s31_alarm_sticky_hud;
    const p = clamp01(dt / 0.28);
    return (
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 200,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 720,
            borderRadius: 32,
            background: "linear-gradient(160deg, #1b2230 0%, #10151f 100%)",
            border: "8px solid #3c485e",
            boxShadow: "0 30px 90px rgba(0,0,0,0.88)",
            padding: 36,
            position: "relative",
            opacity: p,
            transform: `scale(${0.88 + 0.12 * easeOutBack(p)})`,
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <span style={{ color: "#9eb0cc", fontSize: 30, fontWeight: 800 }}>
              {ru ? "ОХРАННАЯ ПАНЕЛЬ · СЕКТОР B" : "ALARMANLAGE · SEKTOR B"}
            </span>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                background: "#38181f",
                border: "3px solid #6b2432",
              }}
            />
          </div>

          <div
            style={{
              background: "#090d14",
              borderRadius: 16,
              padding: "18px 24px",
              color: "#4a5975",
              fontFamily: "monospace",
              fontSize: 34,
              fontWeight: 800,
              marginBottom: 24,
            }}
          >
            STATUS: OFF [00:00]
          </div>

          {/* Slapped yellow sticky note tilted over the keypad! */}
          <div
            style={{
              background: "linear-gradient(180deg, #fff078 0%, #f5d842 100%)",
              color: "#1b1610",
              borderRadius: 8,
              padding: "36px 32px",
              transform: "rotate(-3.2deg)",
              boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
              borderTop: "16px solid #e6c229",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 900, lineHeight: 1.15 }}>
              {ru ? "СИГНАЛИЗАЦИЯ" : "ALARM AUS!"}
            </div>
            <div style={{ fontSize: 64, fontWeight: 900, color: "#c8182b", margin: "8px 0" }}>
              {ru ? "ВЫКЛЮЧЕНА" : "NICHT STÖREN"}
            </div>
            <div style={{ fontSize: 38, fontWeight: 800, color: "#2b2318" }}>
              {ru ? "НЕ МЕШАТЬ — МЫ В GTA 6!" : "WIR ZOCKEN GTA 6!"}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 4. Diegetic Lobby Join HUD ("SPIELER 4 BEIGETRETEN" / "ИГРОК 4 В ИГРЕ") (s50_lobby_join_hud)
  if (t >= S6.s50_lobby_join_hud && t < S6.s51_sofa_coop_joy) {
    const dt = t - S6.s50_lobby_join_hud;
    const p = clamp01(dt / 0.25);
    const p4 = clamp01((dt - 0.35) / 0.30);
    const rows = ru
      ? [
          { name: "1. КОП_АЛЕКС", role: "Штурм", ready: true },
          { name: "2. ДИРЕКТОР_СЕРГЕЙ", role: "Сейф", ready: true },
          { name: "3. ОХРАНА_МАКС", role: "Снайпер", ready: true },
          { name: "4. ВЗЛОМЩИК (ТЫ)", role: "Водитель", ready: p4 > 0.3, highlight: true },
        ]
      : [
          { name: "1. POLIZIST_ALEX", role: "Sturm", ready: true },
          { name: "2. FILIALLEITER", role: "Tresor", ready: true },
          { name: "3. WACHMANN_MAX", role: "Sniper", ready: true },
          { name: "4. EINBRECHER (DU)", role: "Fluchtwagen", ready: p4 > 0.3, highlight: true },
        ];

    return (
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 190,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 820,
            borderRadius: 34,
            background: "linear-gradient(160deg, rgba(14,18,36,0.96) 0%, rgba(28,12,48,0.96) 100%)",
            border: "6px solid #42f59b",
            boxShadow: "0 26px 90px rgba(0,0,0,0.85), 0 0 60px rgba(66,245,155,0.3)",
            padding: 36,
            opacity: p,
            transform: `scale(${0.9 + 0.1 * easeOutBack(p)})`,
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
            <span style={{ color: "#4ff6ff", fontSize: 34, fontWeight: 900 }}>
              {ru ? "GTA VI · ЛОББИ ОГРАБЛЕНИЯ" : "GTA VI · HEIST-LOBBY"}
            </span>
            <span
              style={{
                background: p4 > 0.3 ? "#16a34a" : "#e11d48",
                color: "#fff",
                fontSize: 32,
                fontWeight: 900,
                padding: "6px 18px",
                borderRadius: 12,
              }}
            >
              {p4 > 0.3 ? "4 / 4 ✓" : "3 / 4"}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {rows.map((r, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "18px 24px",
                  borderRadius: 18,
                  background: r.highlight
                    ? `rgba(66, 245, 155, ${0.18 + 0.12 * p4})`
                    : "rgba(255,255,255,0.07)",
                  border: r.highlight ? "4px solid #42f59b" : "2px solid rgba(255,255,255,0.12)",
                  opacity: r.highlight ? 0.25 + 0.75 * p4 : 1,
                  transform: r.highlight ? `scale(${0.92 + 0.08 * easeOutBack(p4)})` : "none",
                }}
              >
                <div>
                  <div style={{ color: r.highlight ? "#6effb8" : "#ffffff", fontSize: 32, fontWeight: 900 }}>
                    {r.name}
                  </div>
                  <div style={{ color: "#9eb5d9", fontSize: 24, fontWeight: 700 }}>{r.role}</div>
                </div>
                <span style={{ color: r.ready ? "#42f59b" : "#ff5c7a", fontSize: 36, fontWeight: 900 }}>
                  {r.ready ? "✓" : "…"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 5. Final Viral Comment-Choice Split Card (s55_final_choice_card..end, with 1.75s visual hold!)
  if (t >= S6.s55_final_choice_card) {
    const dt = t - S6.s55_final_choice_card;
    const p = clamp01(dt / 0.38);
    const pulse = 1 + 0.025 * Math.sin(dt * 6.5);
    return (
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 300,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 860,
            borderRadius: 36,
            background: "rgba(10, 14, 28, 0.90)",
            border: "5px solid rgba(79, 246, 255, 0.75)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.85), 0 0 50px rgba(255,79,216,0.28)",
            padding: "28px 30px 32px",
            opacity: p,
            transform: `scale(${(0.9 + 0.1 * easeOutBack(p)) * pulse})`,
            fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
            textAlign: "center",
          }}
        >
          <div style={{ color: "#ffe047", fontSize: 32, fontWeight: 900, marginBottom: 18, letterSpacing: 1 }}>
            {ru ? "ТВОЙ ВЫБОР В КОММЕНТАРИЯХ 👇" : "DEINE WAHL IN DIE KOMMENTARE 👇"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            <div
              style={{
                borderRadius: 22,
                padding: "22px 16px",
                background: "linear-gradient(135deg, #a61c3c 0%, #e11d48 100%)",
                border: "3px solid #ff859b",
                color: "#fff",
              }}
            >
              <div style={{ fontSize: 44, fontWeight: 900 }}>1</div>
              <div style={{ fontSize: 30, fontWeight: 900, marginTop: 4 }}>
                {ru ? "УКРАСТЬ КОНСОЛЬ" : "KONSOLE KLAUEN"}
              </div>
            </div>
            <div
              style={{
                borderRadius: 22,
                padding: "22px 16px",
                background: "linear-gradient(135deg, #0e7490 0%, #7c3aed 100%)",
                border: "3px solid #5ef2ff",
                color: "#fff",
              }}
            >
              <div style={{ fontSize: 44, fontWeight: 900 }}>2</div>
              <div style={{ fontSize: 30, fontWeight: 900, marginTop: 4 }}>
                {ru ? "ОСТАТЬСЯ В GTA 6" : "MITZOCKEN"}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
