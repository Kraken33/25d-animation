import React from "react";
import { AbsoluteFill } from "remotion";
import { SAFE_ZONES } from "../../../config/channel";
import { B5, EP05_LANG, S5, TXT } from "./screens";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = clamp01(x);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Stylized vector hand matching our Bézier toon ink language (clean tapered fingers + thumb).
 */
const ToonHand: React.FC<{
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
  flipX?: boolean;
}> = ({ x, y, rotate = 0, scale = 1, flipX = false }) => (
  <svg
    width="260"
    height="160"
    viewBox="0 0 260 160"
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-20%, -45%) scaleX(${flipX ? -scale : scale}) scaleY(${scale}) rotate(${rotate}deg)`,
      filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.45))",
      pointerEvents: "none",
    }}
  >
    {/* Extended pointing finger + curled palm in crisp Bézier ink */}
    <path
      d="M 18 68 C 18 52, 95 46, 138 50 C 165 52, 232 58, 250 68 L 250 112 C 215 118, 168 122, 128 118 C 96 115, 76 95, 68 86 L 26 86 C 14 86, 14 74, 18 68 Z"
      fill="#f4caa8"
      stroke="#1d1126"
      strokeWidth="9"
      strokeLinejoin="round"
    />
    {/* Curled fingers crease */}
    <path
      d="M 105 86 C 118 86, 126 98, 118 112 M 132 88 C 144 90, 150 102, 142 115"
      fill="none"
      stroke="#1d1126"
      strokeWidth="6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * High-contrast, sound-off-readable infographic overlays matching the viral architecture
 * of lLkP5r2gz4M — strictly inside SAFE_ZONES.combined and coordinated with subtitles.
 */
export const Ep05HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // === SHOT #01: Kinetic Rolling Gold Counter "$0 -> $1 000 000 000" + slam flash ===
  if (t >= S5.s01_cube_billion && t < S5.s02_crowd_pan) {
    const rollP = clamp01((t - 0.04) / 0.42);
    const easedRoll = 1 - Math.pow(1 - rollP, 3);
    const pop = easeOutBack((t - 0.04) / 0.30);
    const slamBump =
      t >= 0.28 && t < 0.52
        ? 1 + 0.12 * Math.sin(((t - 0.28) / 0.24) * Math.PI)
        : 1.0;
    const val = Math.round(easedRoll * 1_000_000_000);
    const formatted =
      rollP >= 0.99
        ? TXT.billion
        : "$" + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    const flashOpacity =
      t >= 0.26 && t < 0.56 ? Math.max(0, 1 - Math.abs(t - 0.32) / 0.24) * 0.45 : 0;

    return (
      <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
        {/* Brief warm golden studio flash on cube impact */}
        {flashOpacity > 0.01 ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(circle at 50% 45%, rgba(255, 232, 130, ${flashOpacity.toFixed(3)}), transparent 68%)`,
            }}
          />
        ) : null}
        <div
          style={{
            marginTop: SAFE_ZONES.combined.top + 14,
            transform: `scale(${((0.76 + 0.24 * pop) * slamBump).toFixed(4)})`,
            opacity: clamp01(t / 0.12),
            fontFamily: '"Arial Black", "Montserrat", sans-serif',
            fontWeight: 900,
            fontSize: 98,
            letterSpacing: "0.02em",
            color: "#FFE85C",
            WebkitTextStroke: "5px #140f1c",
            paintOrder: "stroke fill",
            textShadow:
              "0 8px 0 #140f1c, 0 0 42px rgba(255, 220, 72, 0.72), 0 16px 34px rgba(0,0,0,0.7)",
            textAlign: "center",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatted}
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #07 & #09: Interactive Voting Tablet Macro (with red "NO SELF VOTE" slam!) ===
  if (
    (t >= S5.s07_tablet_macro && t < S5.s08_voter_tap) ||
    (t >= S5.s09_no_self_vote && t < S5.s10_need_99_hud)
  ) {
    const isNoSelf = t >= S5.s09_no_self_vote;
    const localT = isNoSelf ? t - S5.s09_no_self_vote : t - S5.s07_tablet_macro;
    const pop = easeOutBack(localT / 0.22);
    const tapT = clamp01((localT - 0.16) / 0.26);
    const showError = isNoSelf && localT > 0.34;
    const shakeX = showError
      ? Math.sin((localT - 0.34) * 58) * 16 * Math.exp(-(localT - 0.34) * 6)
      : 0;

    const nums = [
      { n: 6, you: false },
      { n: 11, you: false },
      { n: 12, you: false },
      { n: 14, you: false },
      { n: 23, you: false },
      { n: 26, you: true },
      { n: 35, you: false },
      { n: 53, you: false },
      { n: 64, you: false },
    ];

    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background:
            "radial-gradient(circle at 50% 44%, rgba(16, 48, 92, 0.36), rgba(5, 10, 26, 0.80))",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 820,
            marginBottom: 230,
            transform: `translateX(${shakeX.toFixed(1)}px) rotate(${isNoSelf ? 0 : -3.5}deg) scale(${(0.90 + 0.10 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #0c1f42 0%, #071229 100%)",
            borderRadius: 44,
            border: "14px solid #355485",
            boxShadow:
              "0 30px 64px rgba(0,0,0,0.82), 0 0 48px rgba(45, 130, 255, 0.32)",
            overflow: "hidden",
            padding: "0 0 38px 0",
          }}
        >
          {/* Tablet top header */}
          <div
            style={{
              background: "linear-gradient(90deg, #1b4b9c, #2769d4)",
              padding: "28px 24px",
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#eef6ff",
              letterSpacing: "0.04em",
              borderBottom: "5px solid #599bff",
            }}
          >
            {TXT.secretVote}
          </div>

          {/* 3x3 candidate number grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 20,
              padding: "34px 36px 26px",
            }}
          >
            {nums.map((item) => {
              const isBlocked = showError && item.you;
              return (
                <div
                  key={item.n}
                  style={{
                    position: "relative",
                    height: 162,
                    borderRadius: 22,
                    background: isBlocked
                      ? "rgba(220, 38, 38, 0.28)"
                      : item.you
                      ? "#173569"
                      : "#102a59",
                    border: `4px solid ${
                      isBlocked ? "#ff3b4a" : item.you ? "#5998ff" : "#26529c"
                    }`,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    fontFamily: '"Arial Black", sans-serif',
                  }}
                >
                  <span
                    style={{
                      fontSize: 74,
                      color: isBlocked ? "#ff9ba3" : "#ffffff",
                      lineHeight: 1,
                    }}
                  >
                    {item.n}
                  </span>
                  {item.you ? (
                    <span
                      style={{
                        marginTop: 4,
                        fontSize: 24,
                        color: isBlocked ? "#ff4d5a" : "#7cb8ff",
                      }}
                    >
                      {TXT.youTag}
                    </span>
                  ) : null}
                  {isBlocked ? (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg width="124" height="124" viewBox="0 0 110 110">
                        <circle
                          cx="55"
                          cy="55"
                          r="42"
                          fill="none"
                          stroke="#ff293b"
                          strokeWidth="12"
                        />
                        <line
                          x1="25"
                          y1="25"
                          x2="85"
                          y2="85"
                          stroke="#ff293b"
                          strokeWidth="12"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Bottom status pill */}
          <div style={{ padding: "0 36px" }}>
            <div
              style={{
                borderRadius: 20,
                padding: "20px 22px",
                textAlign: "center",
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 40,
                letterSpacing: "0.03em",
                background: showError ? "#e02434" : "#153263",
                color: "#ffffff",
                boxShadow: showError
                  ? "0 0 32px rgba(255, 41, 59, 0.75)"
                  : "none",
              }}
            >
              {showError ? `✕  ${TXT.noSelfVote}` : TXT.pickCandidate}
            </div>
          </div>

          {/* Animated pointing toon hand tapping cell #26 ("YOU") */}
          {isNoSelf ? (
            <ToonHand
              x={680 - 90 * tapT + (showError ? 55 : 0)}
              y={400 + 28 * tapT}
              rotate={showError ? 10 : -4}
              scale={1.32}
            />
          ) : (
            <ToonHand x={690 - 40 * tapT} y={260 + 45 * tapT} rotate={-14} scale={1.24} />
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #10: Gold "99 / 99 ГОЛОСОВ" floating over high arena view ===
  if (t >= S5.s10_need_99_hud && t < S5.s11_no_sharing_card) {
    const p = easeOutBack((t - S5.s10_need_99_hud) / 0.25);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          paddingBottom: 220,
        }}
      >
        <div
          style={{
            transform: `scale(${(0.8 + 0.2 * p).toFixed(4)})`,
            background: "rgba(6, 12, 30, 0.78)",
            border: "5px solid #ffd54a",
            borderRadius: 30,
            padding: "26px 48px",
            textAlign: "center",
            boxShadow:
              "0 20px 50px rgba(0,0,0,0.75), 0 0 36px rgba(255, 213, 74, 0.35)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 34,
              color: "#dce8ff",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.forWin}
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 124,
              lineHeight: 1.02,
              color: "#FFD84D",
              WebkitTextStroke: "4px #140f1c",
              paintOrder: "stroke fill",
              textShadow: "0 8px 0 #140f1c",
            }}
          >
            99 / 99
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 38,
              color: "#ffffff",
              letterSpacing: "0.06em",
            }}
          >
            {TXT.votesWord}
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: '"Inter", sans-serif',
              fontWeight: 800,
              fontSize: 22,
              color: "#ff8c96",
              letterSpacing: "0.04em",
            }}
          >
            {TXT.noSelfSmall}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #11: Red Rule Card "ДЕЛИТЬСЯ ПРИЗОМ ЗАПРЕЩЕНО" + "$1 -> X" ===
  if (t >= S5.s11_no_sharing_card && t < S5.s12_confiscation) {
    const localT = t - S5.s11_no_sharing_card;
    const pop = easeOutBack(localT / 0.22);
    const showDollarX = localT > 1.05;
    const xPop = easeOutBack((localT - 1.05) / 0.20);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background: "rgba(5, 10, 26, 0.68)",
        }}
      >
        <div
          style={{
            width: 820,
            marginBottom: 230,
            transform: `scale(${(0.88 + 0.12 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #0d1f44 0%, #071024 100%)",
            borderRadius: 42,
            border: "14px solid #35568a",
            boxShadow: "0 30px 64px rgba(0,0,0,0.82)",
            overflow: "hidden",
            textAlign: "center",
            paddingBottom: 52,
          }}
        >
          <div
            style={{
              background: "#e02434",
              padding: "24px 28px",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 46,
              color: "#ffffff",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.ruleBadge}
          </div>
          <div
            style={{
              padding: "42px 32px 24px",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 56,
              lineHeight: 1.15,
              color: "#f4f8ff",
            }}
          >
            <div>{TXT.noShareTitle1}</div>
            <div style={{ color: "#ff4252", fontSize: 68, marginTop: 8 }}>
              {TXT.noShareTitle2}
            </div>
          </div>

          {showDollarX ? (
            <div
              style={{
                marginTop: 22,
                transform: `scale(${(0.7 + 0.3 * xPop).toFixed(4)})`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 20,
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 36,
                  padding: "16px 40px",
                  background: "rgba(255,255,255,0.06)",
                  borderRadius: 24,
                }}
              >
                <span
                  style={{
                    fontFamily: '"Arial Black", sans-serif',
                    fontSize: 78,
                    color: "#4ade80",
                  }}
                >
                  $1
                </span>
                <span style={{ fontSize: 64, color: "#dce8ff" }}>→</span>
                <span style={{ fontSize: 72 }}>👤</span>
                {/* Big red cross over the dollar transfer */}
                <svg
                  width="260"
                  height="110"
                  viewBox="0 0 260 110"
                  style={{ position: "absolute" }}
                >
                  <line
                    x1="28"
                    y1="14"
                    x2="232"
                    y2="96"
                    stroke="#ff293b"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  <line
                    x1="232"
                    y1="14"
                    x2="28"
                    y2="96"
                    stroke="#ff293b"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div
                style={{
                  background: "rgba(224, 36, 52, 0.25)",
                  border: "4px solid #ff3848",
                  borderRadius: 16,
                  padding: "10px 32px",
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 36,
                  color: "#ff6b78",
                }}
              >
                {TXT.prizeWord} {TXT.confiscatedSub}
              </div>
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #12: Giant "$1 000 000 000" slashed + slamming red "КОНФИСКАЦИЯ" stamp! ===
  if (t >= S5.s12_confiscation && t < S5.s13_nozzle_ceiling) {
    const localT = t - S5.s12_confiscation;
    const stampP = easeOutBack((localT - 0.14) / 0.20);
    const showStamp = localT >= 0.14;
    return (
      <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
        <div
          style={{
            marginTop: SAFE_ZONES.combined.top + 30,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              position: "relative",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 84,
              color: "#FFE14D",
              WebkitTextStroke: "4px #140f1c",
              paintOrder: "stroke fill",
              opacity: showStamp ? 0.65 : 1,
            }}
          >
            {TXT.billion}
            {showStamp ? (
              <div
                style={{
                  position: "absolute",
                  left: -14,
                  right: -14,
                  top: "48%",
                  height: 14,
                  background: "#ff2438",
                  borderRadius: 8,
                  transform: "rotate(-2deg)",
                  boxShadow: "0 0 18px rgba(255,36,56,0.9)",
                }}
              />
            ) : null}
          </div>

          {showStamp ? (
            <div
              style={{
                marginTop: 18,
                transform: `rotate(-7deg) scale(${(1.65 - 0.65 * stampP).toFixed(4)})`,
                background: "rgba(185, 16, 32, 0.92)",
                border: "7px solid #ff7a85",
                borderRadius: 18,
                padding: "14px 44px",
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 66,
                letterSpacing: "0.06em",
                color: "#fff5f6",
                boxShadow:
                  "0 18px 42px rgba(0,0,0,0.75), 0 0 36px rgba(255,36,56,0.7)",
              }}
            >
              {TXT.confiscated}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // ACT 2 OVERLAYS (Shots #18, #24, #27, #28, #29)
  // =========================================================================

  // === SHOT #18: Fighter #60 Vote Reveal Screen ("УЧАСТНИК № 60: ? -> 0 ГОЛОСОВ") ===
  if (t >= S5.s18_fighter_zero_screen && t < S5.s19_fighter_stunned) {
    const localT = t - S5.s18_fighter_zero_screen;
    const revealed = localT > 0.34;
    const pop = easeOutBack((localT - 0.34) / 0.22);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background: "rgba(6, 14, 34, 0.86)",
        }}
      >
        <div
          style={{
            width: 820,
            marginBottom: 220,
            background: "linear-gradient(180deg, #0d1f44 0%, #071128 100%)",
            border: `8px solid ${revealed ? "#ff3b4a" : "#3b6fc2"}`,
            borderRadius: 34,
            padding: "46px 36px 52px",
            textAlign: "center",
            boxShadow: revealed
              ? "0 26px 60px rgba(0,0,0,0.85), 0 0 48px rgba(255, 59, 74, 0.35)"
              : "0 26px 60px rgba(0,0,0,0.85)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#a8caff",
              letterSpacing: "0.06em",
            }}
          >
            {TXT.participant60}
          </div>
          <div
            style={{
              marginTop: 18,
              transform: revealed ? `scale(${(0.72 + 0.28 * pop).toFixed(4)})` : "scale(1)",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 210,
              lineHeight: 1.0,
              color: revealed ? "#ff3b4a" : "#6c8cc2",
              textShadow: revealed
                ? "0 0 42px rgba(255, 59, 74, 0.72), 0 10px 0 #1a060a"
                : "0 10px 0 #050a18",
            }}
          >
            {revealed ? "0" : "?"}
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 48,
              color: "#ffffff",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.votesWord}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #24: Businessman #18 "$10M EACH" Offer Card Macro + Toon Hand ===
  if (t >= S5.s24_biz_10m_card && t < S5.s25_biz_smug) {
    const localT = t - S5.s24_biz_10m_card;
    const pop = easeOutBack(localT / 0.24);
    const handSlide = clamp01(localT / 0.26);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background: "rgba(6, 15, 36, 0.56)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 740,
            marginBottom: 220,
            transform: `scale(${(0.84 + 0.16 * pop).toFixed(4)}) rotate(-1.5deg)`,
            background: "#f8fbf8",
            borderRadius: 34,
            border: "12px solid #1e3357",
            boxShadow: "0 30px 64px rgba(0,0,0,0.78)",
            overflow: "hidden",
            textAlign: "center",
            paddingBottom: 42,
          }}
        >
          <div
            style={{
              background: "#16804a",
              padding: "24px 28px",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#ffffff",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.offerHeader}
          </div>
          <div style={{ padding: "34px 24px 18px" }}>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 48,
                color: "#152238",
              }}
            >
              {TXT.offerLine1}
            </div>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 108,
                lineHeight: 1.05,
                color: "#15803d",
                margin: "6px 0",
              }}
            >
              {TXT.offerAmount}
            </div>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 54,
                color: "#152238",
                letterSpacing: "0.03em",
              }}
            >
              {TXT.offerLine2}
            </div>
          </div>
          <div style={{ padding: "12px 46px 0" }}>
            <div
              style={{
                background: "#16804a",
                borderRadius: 18,
                padding: "18px 24px",
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 38,
                color: "#ffffff",
              }}
            >
              {TXT.voteForMe}
            </div>
          </div>
          <ToonHand
            x={645 - 35 * handSlide}
            y={540}
            rotate={-12}
            scale={1.25}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #27: Businessman #18 Red Strike-Through Penalty Banner ===
  if (t >= S5.s27_biz_crossed_out && t < S5.s28_clock_18h) {
    const localT = t - S5.s27_biz_crossed_out;
    const slam = easeOutBack((localT - 0.12) / 0.22);
    const showPenalty = localT > 0.35;
    return (
      <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
        <div
          style={{
            marginTop: SAFE_ZONES.combined.top + 16,
            width: 900,
            transform: `scale(${(0.84 + 0.16 * slam).toFixed(4)})`,
            background: "rgba(10, 18, 38, 0.88)",
            border: "6px solid #ff3848",
            borderRadius: 24,
            padding: "20px 28px",
            textAlign: "center",
            boxShadow:
              "0 18px 42px rgba(0,0,0,0.75), 0 0 32px rgba(255,56,72,0.45)",
          }}
        >
          <div
            style={{
              position: "relative",
              display: "inline-block",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 52,
              color: "#FFE14D",
              opacity: 0.78,
            }}
          >
            {TXT.offerStrike}
            <div
              style={{
                position: "absolute",
                left: -12,
                right: -12,
                top: "48%",
                height: 11,
                background: "#ff293b",
                borderRadius: 6,
                boxShadow: "0 0 14px rgba(255,41,59,0.9)",
              }}
            />
          </div>
          {showPenalty ? (
            <div
              style={{
                marginTop: 12,
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 38,
                color: "#ff5c6a",
                letterSpacing: "0.02em",
              }}
            >
              ✕  {TXT.offerPenalty}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #28: Overhead Giant Dual Arena Clock ("ПРОШЛО 17:53 | ОСТАЛОСЬ 06:06") ===
  if (t >= S5.s28_clock_18h && t < S5.s29_leaderboard_max2) {
    const localT = t - S5.s28_clock_18h;
    const pop = easeOutBack(localT / 0.24);
    const show18 = localT > 0.72;
    return (
      <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
        <div
          style={{
            marginTop: SAFE_ZONES.combined.top + 12,
            width: 880,
            transform: `scale(${(0.88 + 0.12 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #0b1938 0%, #071026 100%)",
            border: "7px solid #3c78d8",
            borderRadius: 28,
            padding: "26px 32px 24px",
            boxShadow:
              "0 22px 54px rgba(0,0,0,0.82), 0 0 36px rgba(60,120,216,0.38)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 20,
              textAlign: "center",
            }}
          >
            <div style={{ borderRight: "3px solid rgba(110,165,255,0.3)" }}>
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 28,
                  color: "#8cc2ff",
                }}
              >
                {TXT.elapsedLabel}
              </div>
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 96,
                  color: "#ffffff",
                  lineHeight: 1.08,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {show18 ? "18:00" : "17:53"}
              </div>
            </div>
            <div>
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 28,
                  color: "#ff9aa3",
                }}
              >
                {TXT.remainingLabel}
              </div>
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 96,
                  color: "#FFE14D",
                  lineHeight: 1.08,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {show18 ? "06:00" : "06:06"}
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 24,
              color: "#7aa6e8",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.of24h}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #29: Full Arena Leaderboard ("ГОЛОСА · ЛИДЕРЫ -> МАКСИМУМ: 2 ГОЛОСА") ===
  if (t >= S5.s29_leaderboard_max2 && t < S5.s30_arena_deadlock) {
    const localT = t - S5.s29_leaderboard_max2;
    const pop = easeOutBack(localT / 0.22);
    const pulse = 0.94 + 0.06 * Math.sin(localT * 14);
    const np = EP05_LANG === "de" ? "#" : "№ ";
    const rows: [string, number, string, number][] = [
      [`${np}38`, 2, `${np}46`, 1],
      [`${np}9`, 2, `${np}29`, 1],
      [`${np}60`, 2, `${np}93`, 1],
    ];
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background: "rgba(6, 14, 34, 0.84)",
        }}
      >
        <div
          style={{
            width: 840,
            marginBottom: 220,
            transform: `scale(${(0.88 + 0.12 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #0d1f44 0%, #071128 100%)",
            border: "8px solid #355ea8",
            borderRadius: 34,
            padding: "36px 40px 42px",
            boxShadow: "0 28px 64px rgba(0,0,0,0.85)",
          }}
        >
          <div
            style={{
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#a8d2ff",
              letterSpacing: "0.06em",
              paddingBottom: 22,
              borderBottom: "4px solid rgba(110, 170, 255, 0.28)",
            }}
          >
            {TXT.leadersTitle}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18, margin: "28px 0 34px" }}>
            {rows.map(([lNum, lVal, rNum, rVal], idx) => (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 28,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "rgba(255,255,255,0.06)",
                    borderRadius: 18,
                    padding: "16px 28px",
                    fontFamily: '"Arial Black", sans-serif',
                  }}
                >
                  <span style={{ fontSize: 44, color: "#dceaff" }}>{lNum}</span>
                  <span style={{ fontSize: 56, color: "#FFE14D" }}>{lVal}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: 18,
                    padding: "16px 28px",
                    fontFamily: '"Arial Black", sans-serif',
                  }}
                >
                  <span style={{ fontSize: 44, color: "#9eb8e0" }}>{rNum}</span>
                  <span style={{ fontSize: 56, color: "#e8f2ff" }}>{rVal}</span>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              transform: `scale(${pulse.toFixed(4)})`,
              background: "#dc2638",
              borderRadius: 20,
              padding: "20px 24px",
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#ffffff",
              letterSpacing: "0.04em",
              boxShadow: "0 0 32px rgba(220, 38, 56, 0.65)",
            }}
          >
            {TXT.max2Votes}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // ACT 3 OVERLAYS — THE NUCLEAR MID RE-HOOK (Shots #33, #34, #36, #37)
  // =========================================================================

  // === SHOT #33: Hero Callout Tag ("КИРИЛЛ · 19 ЛЕТ · № 47") ===
  if (t >= S5.s33_hero_intro + 0.35 && t < S5.s34_rules_read) {
    const localT = t - (S5.s33_hero_intro + 0.35);
    const pop = easeOutBack(localT / 0.24);
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: SAFE_ZONES.combined.left + 12,
            top: 860,
            transform: `translateX(${((1 - pop) * -40).toFixed(1)}px) scale(${(0.86 + 0.14 * pop).toFixed(4)})`,
            background: "rgba(10, 18, 38, 0.90)",
            borderLeft: "10px solid #ff9429",
            borderRadius: "8px 20px 20px 8px",
            padding: "16px 30px",
            boxShadow:
              "0 16px 38px rgba(0,0,0,0.75), 0 0 28px rgba(255, 148, 41, 0.42)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 48,
              color: "#FFB347",
              lineHeight: 1.05,
              letterSpacing: "0.04em",
            }}
          >
            {TXT.heroName}
          </div>
          <div
            style={{
              marginTop: 4,
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: 28,
              color: "#e6f0ff",
              letterSpacing: "0.06em",
            }}
          >
            {TXT.heroMeta}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #34 & #36: The 5 Rules Tablet — WITH BRIGHT YELLOW LOOPHOLE HIGHLIGHT (#36)! ===
  if (
    (t >= S5.s34_rules_read && t < S5.s35_epiphany_face) ||
    (t >= S5.s36_loophole_yellow && t < S5.s37_timer_10min)
  ) {
    const isLoophole = t >= S5.s36_loophole_yellow;
    const localT = isLoophole
      ? t - S5.s36_loophole_yellow
      : t - S5.s34_rules_read;
    const pop = easeOutBack(localT / 0.20);
    const hlPulse = isLoophole ? 0.96 + 0.04 * Math.sin(localT * 24) : 1.0;

    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background: isLoophole
            ? "radial-gradient(circle at 50% 45%, rgba(255, 212, 48, 0.22), rgba(6, 12, 28, 0.84))"
            : "rgba(6, 14, 34, 0.78)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: isLoophole ? 860 : 810,
            marginBottom: 220,
            transform: `rotate(${isLoophole ? 0 : 2.5}deg) scale(${((isLoophole ? 0.94 : 0.88) + (isLoophole ? 0.08 : 0.12) * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #0d2047 0%, #07122a 100%)",
            borderRadius: 38,
            border: `12px solid ${isLoophole ? "#ffd83b" : "#385b96"}`,
            boxShadow: isLoophole
              ? "0 30px 70px rgba(0,0,0,0.88), 0 0 56px rgba(255, 216, 59, 0.45)"
              : "0 28px 64px rgba(0,0,0,0.82)",
            overflow: "hidden",
            paddingBottom: 34,
          }}
        >
          {/* Tablet header */}
          <div
            style={{
              background: isLoophole
                ? "linear-gradient(90deg, #2558b5, #3474e0)"
                : "linear-gradient(90deg, #1d4a9c, #2763cc)",
              padding: "22px 24px",
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 44,
              color: "#ffffff",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.rulesHeader}
          </div>

          {/* 5 Numbered Rules */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              padding: "26px 32px 10px",
            }}
          >
            {TXT.rulesList.map((ruleText, i) => {
              const num = i + 1;
              const isHighlighted = isLoophole && (num === 2 || num === 3);
              return (
                <div
                  key={num}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    padding: isHighlighted ? "18px 22px" : "12px 18px",
                    borderRadius: 18,
                    background: isHighlighted
                      ? "#FFE033"
                      : "rgba(255,255,255,0.04)",
                    border: isHighlighted
                      ? "4px solid #ffffff"
                      : "2px solid rgba(120, 175, 255, 0.14)",
                    transform: isHighlighted
                      ? `scale(${hlPulse.toFixed(4)})`
                      : "scale(1)",
                    opacity: isLoophole && !isHighlighted ? 0.42 : 1.0,
                    boxShadow: isHighlighted
                      ? "0 0 34px rgba(255, 224, 51, 0.72)"
                      : "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: '"Arial Black", sans-serif',
                      fontSize: isHighlighted ? 52 : 42,
                      color: isHighlighted ? "#14101c" : "#64a8ff",
                      minWidth: 44,
                      textAlign: "center",
                    }}
                  >
                    {num}
                  </span>
                  <span
                    style={{
                      fontFamily: '"Arial Black", sans-serif',
                      fontSize: isHighlighted ? 34 : 30,
                      lineHeight: 1.15,
                      color: isHighlighted ? "#14101c" : "#e8f2ff",
                    }}
                  >
                    {ruleText}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Two stylized hands gripping sides of rules tablet */}
          {!isLoophole ? (
            <>
              <ToonHand x={60} y={760} rotate={18} scale={1.1} flipX={true} />
              <ToonHand x={745} y={760} rotate={-18} scale={1.1} />
            </>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #37: Sudden Crimson Red Alarm Countdown ("ДО СОЖЖЕНИЯ · 10:00") ===
  if (t >= S5.s37_timer_10min && t < S5.s38_walk_to_cube) {
    const localT = t - S5.s37_timer_10min;
    const pop = easeOutBack(localT / 0.22);
    const pulse = 0.88 + 0.12 * Math.sin(localT * 18);
    const tickStr = localT > 1.05 ? "09:59" : "10:00";
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background:
            "radial-gradient(circle at 50% 42%, rgba(92, 10, 22, 0.96), rgba(14, 3, 7, 0.99))",
        }}
      >
        <div
          style={{
            width: 900,
            marginBottom: 220,
            transform: `scale(${(0.86 + 0.14 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #24070e 0%, #120408 100%)",
            borderTop: "10px solid #ff3044",
            borderBottom: "10px solid #ff3044",
            padding: "46px 32px 54px",
            textAlign: "center",
            boxShadow:
              "0 26px 64px rgba(0,0,0,0.85), 0 0 64px rgba(255, 40, 60, 0.45)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 48,
              color: "#ff8c96",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.burnIn}
          </div>
          <div
            style={{
              marginTop: 14,
              opacity: pulse,
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 218,
              lineHeight: 1.0,
              color: "#ffffff",
              textShadow:
                "0 0 44px rgba(255, 42, 64, 0.92), 0 10px 0 #2b060c",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {tickStr}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // ACT 4 OVERLAYS — THE GENIUS MATH REVEAL (Shots #44, #45, #47)
  // =========================================================================

  // === SHOT #44: Red Holographic Callout ("ПЛАНШЕТ № 47 · ❌ -1 ГОЛОС") ===
  if (t >= S5.s44_minus_one_vote && t < S5.s45_need_99_foreign) {
    const localT = t - S5.s44_minus_one_vote;
    const pop = easeOutBack((localT - 0.14) / 0.24);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 160,
        }}
      >
        <div
          style={{
            transform: `scale(${(0.75 + 0.25 * pop).toFixed(4)})`,
            opacity: clamp01((localT - 0.08) / 0.16),
            display: "flex",
            alignItems: "center",
            gap: 24,
            background: "rgba(12, 18, 38, 0.90)",
            border: "6px solid #ff3b4a",
            borderRadius: 28,
            padding: "24px 40px",
            boxShadow:
              "0 22px 54px rgba(0,0,0,0.82), 0 0 46px rgba(255, 59, 74, 0.45)",
          }}
        >
          <div
            style={{
              width: 86,
              height: 108,
              borderRadius: 14,
              background: "#1c0912",
              border: "5px solid #ff3b4a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 64,
              color: "#ff3b4a",
            }}
          >
            ✕
          </div>
          <div>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 30,
                color: "#9ac6ff",
                letterSpacing: "0.06em",
              }}
            >
              {TXT.tablet47}
            </div>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 78,
                lineHeight: 1.04,
                color: "#ff4252",
                textShadow: "0 6px 0 #1c0508",
              }}
            >
              {TXT.minusOneVote}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #45: Giant Gold "ПОБЕДИТЕЛЮ НУЖНЫ 99 ЧУЖИХ ГОЛОСОВ" ===
  if (t >= S5.s45_need_99_foreign && t < S5.s46_no_tablet_pulse) {
    const localT = t - S5.s45_need_99_foreign;
    const pop = easeOutBack(localT / 0.24);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          paddingTop: 120,
        }}
      >
        <div
          style={{
            transform: `scale(${(0.78 + 0.22 * pop).toFixed(4)})`,
            background: "rgba(8, 16, 38, 0.86)",
            border: "6px solid #ffd84d",
            borderRadius: 32,
            padding: "30px 56px",
            textAlign: "center",
            boxShadow:
              "0 24px 60px rgba(0,0,0,0.82), 0 0 46px rgba(255, 216, 77, 0.36)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 36,
              color: "#dbeaff",
              letterSpacing: "0.06em",
            }}
          >
            {TXT.winnerNeeds}
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 164,
              lineHeight: 1.0,
              color: "#FFE14D",
              WebkitTextStroke: "5px #140f1c",
              paintOrder: "stroke fill",
              textShadow: "0 10px 0 #140f1c",
            }}
          >
            99
          </div>
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 40,
              color: "#ffffff",
              letterSpacing: "0.05em",
            }}
          >
            {TXT.foreignVotes}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #47: Iconic 2-Card Split Math Comparison ("98/99 ✕  vs  99/99 ✓") ===
  if (t >= S5.s47_math_98_vs_99 && t < S5.act5_start) {
    const localT = t - S5.s47_math_98_vs_99;
    const redPop = easeOutBack(localT / 0.26);
    const showGreen = t >= S5.s47_green_reveal;
    const greenPop = showGreen
      ? easeOutBack((t - S5.s47_green_reveal) / 0.26)
      : 0;
    const greenGlow = showGreen
      ? 0.96 + 0.04 * Math.sin((t - S5.s47_green_reveal) * 12)
      : 1.0;

    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 500,
        }}
      >
        <div
          style={{
            width: 920,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            padding: "0 20px",
          }}
        >
          {/* LEFT CARD: ANYONE ELSE — MAX 98/99 ❌ */}
          <div
            style={{
              transform: `scale(${(0.82 + 0.18 * redPop).toFixed(4)})`,
              background: "linear-gradient(180deg, rgba(36, 10, 18, 0.94) 0%, rgba(16, 6, 12, 0.96) 100%)",
              border: "7px solid #ff3b4a",
              borderRadius: 28,
              padding: "26px 20px 28px",
              textAlign: "center",
              boxShadow:
                "0 20px 48px rgba(0,0,0,0.82), 0 0 36px rgba(255, 59, 74, 0.35)",
            }}
          >
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 34,
                color: "#ffb3ba",
                lineHeight: 1.12,
              }}
            >
              {TXT.anyoneElse}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: '"Inter", sans-serif',
                fontWeight: 800,
                fontSize: 22,
                color: "#9bb2d6",
              }}
            >
              {TXT.heroNoVote}
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 22,
                color: "#ff7a85",
                letterSpacing: "0.06em",
              }}
            >
              {TXT.maxLabel}
            </div>
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 96,
                lineHeight: 1.05,
                color: "#ff4252",
                textShadow: "0 6px 0 #1f0509",
              }}
            >
              98/99
            </div>
            <div
              style={{
                marginTop: 6,
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 64,
                lineHeight: 1,
                color: "#ff3b4a",
              }}
            >
              ✕
            </div>
          </div>

          {/* RIGHT CARD: KIRILL / LUKAS — CAN GET 99/99 ✅ */}
          {showGreen ? (
            <div
              style={{
                transform: `scale(${((0.76 + 0.24 * greenPop) * greenGlow).toFixed(4)})`,
                background: "linear-gradient(180deg, rgba(8, 42, 28, 0.94) 0%, rgba(6, 22, 16, 0.96) 100%)",
                border: "7px solid #34e888",
                borderRadius: 28,
                padding: "26px 20px 28px",
                textAlign: "center",
                boxShadow:
                  "0 22px 54px rgba(0,0,0,0.85), 0 0 48px rgba(52, 232, 136, 0.52)",
              }}
            >
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 38,
                  color: "#ffd84d",
                  lineHeight: 1.12,
                }}
              >
                {TXT.heroName}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 800,
                  fontSize: 22,
                  color: "#b8f5d4",
                }}
              >
                {TXT.all99HaveTablets}
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 22,
                  color: "#6ef7b0",
                  letterSpacing: "0.06em",
                }}
              >
                {TXT.canGetLabel}
              </div>
              <div
                style={{
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 96,
                  lineHeight: 1.05,
                  color: "#38f28e",
                  textShadow: "0 6px 0 #062114",
                }}
              >
                99/99
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontFamily: '"Arial Black", sans-serif',
                  fontSize: 64,
                  lineHeight: 1,
                  color: "#38f28e",
                }}
              >
                ✓
              </div>
            </div>
          ) : (
            <div />
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // ACT 5 OVERLAYS — 03:00 RED ALARM (#53a) & ANIMATED MARKER ON GLASS (#55)
  // =========================================================================

  // === SHOT #53a: Pulsing Crimson 03:00 Countdown ===
  if (t >= S5.s53_timer_3min && t < S5.s53b_nozzle_3min) {
    const localT = t - S5.s53_timer_3min;
    const pop = easeOutBack(localT / 0.18);
    const pulse = 0.86 + 0.14 * Math.sin(localT * 22);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background:
            "radial-gradient(circle at 50% 42%, rgba(112, 12, 24, 0.96), rgba(16, 3, 7, 0.99))",
        }}
      >
        <div
          style={{
            width: 900,
            marginBottom: 220,
            transform: `scale(${(0.86 + 0.14 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #2b0710 0%, #140408 100%)",
            borderTop: "10px solid #ff3044",
            borderBottom: "10px solid #ff3044",
            padding: "46px 32px 54px",
            textAlign: "center",
            boxShadow:
              "0 26px 64px rgba(0,0,0,0.85), 0 0 68px rgba(255, 40, 60, 0.55)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 48,
              color: "#ff949e",
              letterSpacing: "0.08em",
            }}
          >
            {TXT.burnIn}
          </div>
          <div
            style={{
              marginTop: 14,
              opacity: pulse,
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 222,
              lineHeight: 1.0,
              color: "#ffffff",
              textShadow:
                "0 0 48px rgba(255, 42, 64, 0.96), 0 10px 0 #2b060c",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            03:00
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #55: Animated Hand Writing ONE Secret Illegible Line on Glass Cube! ===
  if (t >= S5.s55_write_on_glass && t < S5.s56_crowd_reads) {
    const dur = S5.s56_crowd_reads - S5.s55_write_on_glass;
    const p = clamp01((t - S5.s55_write_on_glass) / Math.max(0.1, dur * 0.86));
    // Authentic cursive mystery handwriting keypoints (tall/short varied strokes, unreadable!)
    const pts: [number, number][] = [
      [168, 795], [198, 695], [224, 810], [252, 738], [282, 804],
      [318, 672], [344, 806], [374, 744], [408, 792], [448, 712],
      [482, 816], [516, 732], [548, 798], [588, 682], [616, 808],
      [652, 748], [686, 802], [728, 716], [762, 796], [804, 744],
      [856, 764],
    ];
    // Interpolate marker nib cleanly along the actual handwriting knots
    const segFloat = p * (pts.length - 1);
    const segIdx = Math.min(pts.length - 2, Math.floor(segFloat));
    const segFrac = segFloat - segIdx;
    const tipX = pts[segIdx][0] + (pts[segIdx + 1][0] - pts[segIdx][0]) * segFrac;
    const tipY = pts[segIdx][1] + (pts[segIdx + 1][1] - pts[segIdx][1]) * segFrac;

    // Build smooth quadratic cursive SVG path & exact progressive dash reveal
    let dPath = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      dPath += ` Q ${pts[i][0]} ${pts[i][1]}, ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    dPath += ` L ${last[0]} ${last[1]}`;
    const totalLen = 2150;
    const dashOffset = Math.max(0, totalLen * (1 - p));
    const tiltDeg = Math.sin(p * Math.PI * 16) * 4.2;

    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {/* Crisp translucent glass sheen streak */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(118deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 40%, rgba(220,240,255,0.20) 52%, rgba(255,255,255,0.0) 70%)",
          }}
        />
        {/* Live progressively drawn black marker cursive line across the glass! */}
        <svg
          width="1080"
          height="1920"
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0 }}
        >
          <path
            d={dPath}
            fill="none"
            stroke="#111420"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={totalLen}
            strokeDashoffset={dashOffset}
            style={{
              filter: "drop-shadow(0 5px 7px rgba(0,0,0,0.34))",
            }}
          />

          {/* Stylized Bézier hand + black felt-tip marker gliding along exact tipX/tipY! */}
          <g
            transform={`translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${tiltDeg.toFixed(1)})`}
          >
            {/* Felt nib touching glass at (0,0) */}
            <path
              d="M 0 0 L 22 -18 L 44 -2 L 18 16 Z"
              fill="#141724"
              stroke="#141724"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* White marker barrel */}
            <path
              d="M 20 -16 L 154 -116 L 186 -74 L 46 18 Z"
              fill="#f1f5f9"
              stroke="#1d1126"
              strokeWidth="8"
              strokeLinejoin="round"
            />
            {/* Black marker cap end */}
            <path
              d="M 134 -100 L 166 -124 L 198 -82 L 166 -58 Z"
              fill="#1b2234"
              stroke="#1d1126"
              strokeWidth="8"
              strokeLinejoin="round"
            />
            {/* Back fingers + palm gripping barrel */}
            <path
              d="M 52 -44 C 78 -70, 146 -64, 186 -20 C 222 18, 202 84, 142 92 C 94 98, 56 58, 44 24 C 36 0, 34 -26, 52 -44 Z"
              fill="#f6cfa8"
              stroke="#1d1126"
              strokeWidth="9"
              strokeLinejoin="round"
            />
            {/* Forefinger crease detail */}
            <path
              d="M 64 -16 C 92 -28, 124 -18, 136 8"
              fill="none"
              stroke="#1d1126"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Orange hoodie sleeve entering from bottom-right */}
            <path
              d="M 162 -28 L 410 132 L 352 246 L 128 82 Z"
              fill="#e27d1c"
              stroke="#1d1126"
              strokeWidth="10"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // ACT 6 OVERLAYS — TABLET VOTE #47 (#61), LIVE SCOREBOARD (#62–#63),
  // GIANT GOLDEN "?" (#66) & VIRAL OPEN-ENDING CTA (#67)!
  // =========================================================================

  // === SHOT #61: Interactive Voting Tablet Macro ("№ 47 КИРИЛЛ -> ✓ ГОЛОС ОТДАН") ===
  if (t >= S5.s61_tablet_vote_47 && t < S5.s62_counter_climb) {
    const dur = S5.s62_counter_climb - S5.s61_tablet_vote_47;
    const localT = t - S5.s61_tablet_vote_47;
    const pop = easeOutBack(localT / 0.16);
    const tapT = dur * 0.42;
    const tapped = localT >= tapT;
    const handIn = clamp01(localT / Math.max(0.12, tapT));
    const handX = 360 * (1 - Math.pow(1 - handIn, 2.4));
    const pressDip = tapped ? Math.exp(-(localT - tapT) * 14) * 16 : 0;

    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
          background:
            "radial-gradient(circle at 50% 44%, rgba(10, 48, 62, 0.88), rgba(4, 18, 28, 0.94))",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 720,
            marginBottom: 150,
            transform: `scale(${(0.88 + 0.12 * pop).toFixed(4)})`,
            background: "linear-gradient(180deg, #1b2844 0%, #0d1629 100%)",
            border: "12px solid #8fa8c8",
            borderRadius: 44,
            padding: "36px 38px 44px",
            boxShadow:
              "0 34px 76px rgba(0,0,0,0.82), 0 0 60px rgba(45, 212, 191, 0.25)",
          }}
        >
          {/* Tablet top header */}
          <div
            style={{
              background: "#264e8c",
              borderRadius: 16,
              padding: "16px 20px",
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 36,
              color: "#e8f4ff",
              letterSpacing: "0.06em",
            }}
          >
            {TXT.secretVote}
          </div>

          {/* Highlighted Orange Candidate Card: № 47 КИРИЛЛ */}
          <div
            style={{
              marginTop: 28,
              background: "linear-gradient(180deg, #ff9d1c 0%, #e0720c 100%)",
              border: "7px solid #ffd875",
              borderRadius: 28,
              padding: "36px 24px 40px",
              textAlign: "center",
              boxShadow: "0 14px 32px rgba(240, 120, 10, 0.42)",
            }}
          >
            <div
              style={{
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 138,
                lineHeight: 1.0,
                color: "#ffffff",
                textShadow: "0 7px 0 #7a3400",
              }}
            >
              {TXT.heroMeta.split("·")[1]?.trim() ?? "№ 47"}
            </div>
            <div
              style={{
                marginTop: 12,
                fontFamily: '"Arial Black", sans-serif',
                fontSize: 64,
                letterSpacing: "0.05em",
                color: "#1a120a",
              }}
            >
              {TXT.heroName}
            </div>
          </div>

          {/* Interactive Vote Button -> flips glowing emerald green on tap! */}
          <div
            style={{
              marginTop: 32,
              transform: `scale(${(tapped ? 0.96 + 0.04 * easeOutBack((localT - tapT) / 0.18) : 1).toFixed(4)})`,
              background: tapped
                ? "linear-gradient(180deg, #22c55e 0%, #15803d 100%)"
                : "linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)",
              border: tapped ? "6px solid #86efac" : "6px solid #93c5fd",
              borderRadius: 22,
              padding: "26px 20px",
              textAlign: "center",
              fontFamily: '"Arial Black", sans-serif',
              fontSize: 46,
              color: "#ffffff",
              letterSpacing: "0.05em",
              boxShadow: tapped
                ? "0 0 42px rgba(34, 197, 94, 0.78)"
                : "0 10px 24px rgba(0,0,0,0.45)",
            }}
          >
            {tapped ? TXT.voteCast : TXT.voteBtn}
          </div>

          {/* Animated stylized hand swooping in from right to press the Vote button! */}
          <svg
            width="420"
            height="240"
            viewBox="0 0 420 240"
            style={{
              position: "absolute",
              right: -20 - handX,
              bottom: -24 - pressDip,
              overflow: "visible",
              filter: "drop-shadow(0 12px 16px rgba(0,0,0,0.5))",
            }}
          >
            {/* Pointing finger + hand */}
            <path
              d="M 10 92 C 36 74, 110 74, 154 78 L 224 62 C 254 58, 280 96, 268 134 C 254 166, 194 174, 134 164 C 98 158, 76 144, 58 130 L 14 118 C -2 114, -4 100, 10 92 Z"
              fill="#f6cfa8"
              stroke="#1d1126"
              strokeWidth="9"
              strokeLinejoin="round"
            />
            {/* Sleeve cuff */}
            <path
              d="M 244 58 L 430 42 L 440 162 L 244 156 Z"
              fill="#2b4c7e"
              stroke="#1d1126"
              strokeWidth="10"
              strokeLinejoin="round"
            />
            {/* Tap impact ripple rings when pressed */}
            {tapped ? (
              <circle
                cx="14"
                cy="104"
                r={18 + clamp01((localT - tapT) / 0.25) * 52}
                fill="none"
                stroke="#86efac"
                strokeWidth="7"
                opacity={1 - clamp01((localT - tapT) / 0.25)}
              />
            ) : null}
          </svg>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOTS #62–#63: Giant Upper Arena Live Scoreboard (37 -> 50 -> 80 -> 98 -> 99/99 ПОБЕДА!) ===
  if (t >= S5.s62_counter_climb && t < S5.s64_hero_triumph_cu) {
    const isVictory = t >= S5.s63_victory_99;
    // Synchronize exact displayed vote number with spoken narration milestones!
    let votes = 99;
    if (!isVictory) {
      if (t < B5.count_80) {
        const p = clamp01((t - B5.count_50) / Math.max(0.1, B5.count_80 - B5.count_50));
        votes = Math.round(37 + 18 * Math.pow(p, 0.72)); // surges quickly past 50 -> 55
      } else if (t < B5.count_98) {
        const p = clamp01((t - B5.count_80) / Math.max(0.1, B5.count_98 - B5.count_80));
        votes = Math.round(74 + 14 * p); // climbs across 80 -> 88
      } else {
        const p = clamp01((t - B5.count_98) / Math.max(0.1, B5.count_99 - B5.count_98));
        votes = Math.round(92 + 6 * p); // rockets 92 -> 98 right before 99!
      }
    }
    const barPct = clamp01(votes / 99) * 100;
    const winPop = isVictory
      ? 0.92 + 0.08 * easeOutBack((t - S5.s63_victory_99) / 0.20)
      : 1.0;

    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 520,
        }}
      >
        <div
          style={{
            width: 880,
            transform: `scale(${winPop.toFixed(4)})`,
            background: isVictory
              ? "linear-gradient(180deg, rgba(8, 38, 28, 0.95) 0%, rgba(5, 22, 18, 0.96) 100%)"
              : "linear-gradient(180deg, rgba(10, 22, 48, 0.93) 0%, rgba(6, 14, 32, 0.95) 100%)",
            borderTop: isVictory ? "8px solid #38f28e" : "7px solid #4fa8ff",
            borderBottom: isVictory ? "8px solid #ffd84d" : "7px solid #4fa8ff",
            borderRadius: 28,
            padding: "28px 42px 34px",
            textAlign: "center",
            boxShadow: isVictory
              ? "0 24px 68px rgba(0,0,0,0.82), 0 0 68px rgba(56, 242, 142, 0.45)"
              : "0 22px 58px rgba(0,0,0,0.78)",
          }}
        >
          <div
            style={{
              fontFamily: '"Arial Black", sans-serif',
              fontSize: isVictory ? 48 : 34,
              letterSpacing: "0.08em",
              color: isVictory ? "#4df7a0" : "#ffd84d",
            }}
          >
            {isVictory ? TXT.victoryWord : TXT.votesForHero}
          </div>

          <div
            style={{
              marginTop: 6,
              fontFamily: '"Arial Black", sans-serif',
              fontSize: isVictory ? 168 : 178,
              lineHeight: 1.0,
              color: "#ffffff",
              fontVariantNumeric: "tabular-nums",
              textShadow: isVictory
                ? "0 0 42px rgba(56, 242, 142, 0.7), 0 9px 0 #072617"
                : "0 8px 0 #050b18",
            }}
          >
            {isVictory ? "99 / 99" : String(votes)}
          </div>

          {/* Golden / Emerald progress bar */}
          <div
            style={{
              marginTop: 18,
              height: 22,
              width: "100%",
              background: "rgba(255,255,255,0.12)",
              borderRadius: 999,
              overflow: "hidden",
              border: "2px solid rgba(255,255,255,0.18)",
            }}
          >
            <div
              style={{
                width: `${barPct.toFixed(1)}%`,
                height: "100%",
                background: isVictory
                  ? "linear-gradient(90deg, #38f28e 0%, #ffd84d 100%)"
                  : "linear-gradient(90deg, #f59e0b 0%, #ffe14d 100%)",
                boxShadow: "0 0 20px rgba(255, 225, 77, 0.85)",
              }}
            />
          </div>

          <div
            style={{
              marginTop: 14,
              fontFamily: '"Arial Black", sans-serif',
              fontSize: isVictory ? 42 : 34,
              letterSpacing: "0.06em",
              color: isVictory ? "#ffd84d" : "#9ec8ff",
            }}
          >
            {isVictory ? TXT.heroBadgeFull : TXT.outOf99}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #66: Giant Pulsing Golden "?" Over the Scribbled Glass Cube ===
  if (t >= S5.s66_glass_question && t < S5.s67_final_cta) {
    const localT = t - S5.s66_glass_question;
    const pop = easeOutBack(localT / 0.24);
    const breathe = 1.0 + 0.035 * Math.sin(localT * 5.2);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            marginBottom: 230,
            transform: `scale(${((0.68 + 0.32 * pop) * breathe).toFixed(4)})`,
            fontFamily: '"Arial Black", sans-serif',
            fontSize: 420,
            lineHeight: 0.9,
            color: "#ffd93b",
            WebkitTextStroke: "18px #1d1126",
            paintOrder: "stroke fill",
            filter:
              "drop-shadow(0 18px 28px rgba(0,0,0,0.65)) drop-shadow(0 0 42px rgba(255, 217, 59, 0.55))",
          }}
        >
          ?
        </div>
      </AbsoluteFill>
    );
  }

  // === SHOT #67: Viral Open-Ending Closing Frame ("?" + "ЧТО ОН НАПИСАЛ?") ===
  if (t >= S5.s67_final_cta) {
    const localT = t - S5.s67_final_cta;
    const qPop = easeOutBack(localT / 0.22);
    const breathe = 1.0 + 0.025 * Math.sin(localT * 4.0);
    const titleIn = clamp01((localT - 0.85) / 0.28);
    const titleScale = 0.85 + 0.15 * easeOutBack((localT - 0.85) / 0.28);
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 225,
        }}
      >
        {/* Top viral mystery question popping in cleanly during CTA */}
        <div
          style={{
            opacity: titleIn,
            transform: `scale(${titleScale.toFixed(4)})`,
            textAlign: "center",
            fontFamily: '"Arial Black", sans-serif',
            fontSize: 78,
            lineHeight: 1.08,
            letterSpacing: "0.03em",
            textShadow: "0 8px 20px rgba(0,0,0,0.85)",
            WebkitTextStroke: "10px #121524",
            paintOrder: "stroke fill",
          }}
        >
          <div style={{ color: "#ffffff" }}>{TXT.whatDidHeWrite1}</div>
          <div style={{ color: "#ffd93b" }}>{TXT.whatDidHeWrite2}</div>
        </div>

        {/* Giant golden "?" hovering cleanly above Kirill's head */}
        <div
          style={{
            marginTop: 18,
            marginRight: 165,
            transform: `scale(${((0.78 + 0.22 * qPop) * breathe).toFixed(4)})`,
            fontFamily: '"Arial Black", sans-serif',
            fontSize: 270,
            lineHeight: 0.9,
            color: "#ffd93b",
            WebkitTextStroke: "14px #1d1126",
            paintOrder: "stroke fill",
            filter:
              "drop-shadow(0 14px 24px rgba(0,0,0,0.72)) drop-shadow(0 0 36px rgba(255, 217, 59, 0.5))",
          }}
        >
          ?
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
