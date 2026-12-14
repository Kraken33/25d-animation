import React from "react";
import { AbsoluteFill } from "remotion";
import { BillionHookOverlay } from "../../engine/BillionArenaProps";
import { B11, inRange, S11 } from "./screens";

const FloatingPill: React.FC<{
  top: number;
  title: string;
  sub?: string;
  bg: string;
  border: string;
  titleColor?: string;
  subColor?: string;
  tilt?: number;
}> = ({
  top,
  title,
  sub,
  bg,
  border,
  titleColor = "#ffffff",
  subColor = "#ffd23f",
  tilt = -2,
}) => (
  <div
    style={{
      position: "absolute",
      top,
      left: 72,
      right: 72,
      display: "flex",
      justifyContent: "center",
    }}
  >
    <div
      style={{
        transform: `rotate(${tilt}deg)`,
        background: bg,
        border: `5px solid ${border}`,
        borderRadius: 22,
        padding: "14px 34px",
        boxShadow: "0 14px 34px rgba(0,0,0,0.72)",
        fontFamily: "'Arial Black', Impact, sans-serif",
        textAlign: "center",
      }}
    >
      <div style={{ color: titleColor, fontSize: 56, fontWeight: 900, letterSpacing: 1.5, lineHeight: 1.08 }}>
        {title}
      </div>
      {sub && (
        <div style={{ color: subColor, fontSize: 30, fontWeight: 900, marginTop: 4, letterSpacing: 1 }}>
          {sub}
        </div>
      )}
    </div>
  </div>
);

export const Ep11HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  const showHookBadge = inRange(t, S11.a1_vault_slam);
  const showMarkusIntro = inRange(t, S11.a2_markus_intro);
  const showHeinrichIntro = inRange(t, S11.a2_heinrich_intro);
  const showGavelCountdown = inRange(t, S11.a3_gavel_rise);
  const showMathPunch = inRange(t, S11.a3_math_h_punch);
  const showBid49 = inRange(t, S11.a4_bid_3b_49b);
  const showBid50 = inRange(t, S11.a4_markus_5b);
  const showSoldStamp = inRange(t, S11.a4_sold_slam);
  const showLossMarkus = inRange(t, S11.a4_loss_markus);
  const showLossHeinrich = inRange(t, S11.a4_loss_heinrich);
  const showCta = t >= B11.cta_end;

  // Countdown number 3 -> 2 synced exactly to German voice ("Der Hammer hebt sich: 3... 2...")
  const gcElapsed = Math.max(0, t - S11.a3_gavel_rise[0]);
  const gcDur = Math.max(0.1, S11.a3_gavel_rise[1] - S11.a3_gavel_rise[0]);
  const gcNum = gcElapsed < gcDur * 0.42 ? "" : gcElapsed < gcDur * 0.70 ? "3" : "2";

  // Crisp flash on $1,000,000,001 shock
  const shockFlash =
    t >= B11.bid_1b_plus_1 && t < B11.bid_1b_plus_1 + 0.18
      ? Math.max(0, 1 - (t - B11.bid_1b_plus_1) / 0.18) * 0.55
      : 0;

  // Thunderous crimson-white gavel slam flash on VERKAUFT!
  const soldFlash =
    t >= B11.sold_slam && t < B11.sold_slam + 0.22
      ? Math.max(0, 1 - (t - B11.sold_slam) / 0.22) * 0.72
      : 0;

  // Blinding gold explosion flash on +$8.9B!
  const goldFlash =
    t >= B11.profit_89 && t < B11.profit_89 + 0.44
      ? Math.pow(1 - (t - B11.profit_89) / 0.44, 1.8) * 0.90
      : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Opening $1B stop-scroll hook badge + AUKTION #03 series pill */}
      {showHookBadge && (
        <BillionHookOverlay
          t={t}
          finalLabel="$1.000.000.000"
          seriesTag="AUKTION #03 · STARTGEBOT: $1"
        />
      )}

      {/* Act 1: Crisp floating STARTGEBOT: $1 pill removed — 3D Grand LED Board behind Lukas & vault already displays it cleanly! */}

      {/* Act 2: Crisp rival net-worth pills during Markus & Heinrich portrait intros */}
      {showMarkusIntro && (
        <FloatingPill
          top={235}
          title="MARKUS (#07)"
          sub="TECH-MILLIARDÄR · $15 MRD"
          bg="rgba(18, 34, 62, 0.94)"
          border="#38b6ff"
          subColor="#93c5fd"
          tilt={-1.5}
        />
      )}
      {showHeinrichIntro && (
        <FloatingPill
          top={235}
          title="HEINRICH (#14)"
          sub="ÖLMAGNAT · $12 MRD"
          bg="rgba(78, 22, 30, 0.94)"
          border="#ff9b3d"
          subColor="#fed7aa"
          tilt={1.5}
        />
      )}

      {/* Act 3: Gavel 3..2.. Countdown (top-right clear of Lukas's face!) */}
      {showGavelCountdown && gcNum && (
        <div
          style={{
            position: "absolute",
            top: 210,
            right: 76,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <div
            style={{
              background: "rgba(24, 12, 6, 0.88)",
              border: "5px solid #ffd23f",
              borderRadius: 24,
              padding: "8px 34px",
              fontFamily: "'Arial Black', Impact, sans-serif",
              fontSize: 120,
              fontWeight: 900,
              color: "#ffd23f",
              textShadow: "0 6px 0 #1c0f06",
              boxShadow: "0 12px 32px rgba(0,0,0,0.65), 0 0 28px rgba(255,210,63,0.45)",
            }}
          >
            {gcNum}…
          </div>
        </div>
      )}

      {/* Act 3: Punchline badge over nodding Host Lukas ("und verliert nur 1 DOLLAR!") */}
      {showMathPunch && (
        <FloatingPill
          top={230}
          title="NUR -$1 VERLUST ✅"
          sub="STATT -$900 MILLIONEN!"
          bg="rgba(16, 118, 56, 0.94)"
          border="#86efac"
          subColor="#fef08a"
          tilt={-2}
        />
      )}

      {/* Act 4: Live Crimson Spiral Bid Pills synced to 4,9! & 5 MILLIARDEN! */}
      {showBid49 && (
        <FloatingPill
          top={225}
          title="$4,9 MILLIARDEN!"
          sub="HEINRICH (#14) · AM LIMIT"
          bg="rgba(170, 18, 28, 0.94)"
          border="#ffd23f"
          subColor="#ffd23f"
          tilt={2}
        />
      )}
      {showBid50 && (
        <FloatingPill
          top={225}
          title="$5,0 MILLIARDEN!"
          sub="MARKUS (#07) · PANIK-GEBOT"
          bg="rgba(185, 20, 32, 0.95)"
          border="#ffffff"
          subColor="#fef08a"
          tilt={-2.5}
        />
      )}

      {/* Act 4: VERKAUFT! Hammer Slam Stamp (positioned cleanly below subTop!) */}
      {showSoldStamp && (
        <div
          style={{
            position: "absolute",
            top: 410,
            left: 90,
            right: 90,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              transform: "rotate(-4deg)",
              background: "rgba(185, 20, 32, 0.94)",
              border: "6px solid #ffffff",
              borderRadius: 20,
              padding: "18px 42px",
              boxShadow: "0 16px 40px rgba(0,0,0,0.75), 0 0 44px rgba(255,40,60,0.8)",
              fontFamily: "'Arial Black', Impact, sans-serif",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#ffffff", fontSize: 78, fontWeight: 900, letterSpacing: 3 }}>
              🔨 VERKAUFT!
            </div>
            <div style={{ color: "#ffd23f", fontSize: 36, fontWeight: 900, marginTop: 4 }}>
              $5.000.000.000
            </div>
          </div>
        </div>
      )}

      {/* Act 4: Emotional Loss Stamps directly over devastated Markus & Heinrich portraits (NO 8s PowerPoint!) */}
      {showLossMarkus && (
        <FloatingPill
          top={235}
          title="MARKUS: -$4,0 MRD"
          sub="ZAHLT $5 MRD · KRIEGT $1 MRD"
          bg="rgba(150, 18, 28, 0.94)"
          border="#38b6ff"
          subColor="#e0f2fe"
          tilt={-2}
        />
      )}
      {showLossHeinrich && (
        <FloatingPill
          top={235}
          title="HEINRICH: -$4,9 MRD"
          sub="2. PLATZ · KRIEGT $0 ❌"
          bg="rgba(165, 14, 24, 0.95)"
          border="#ff4858"
          subColor="#fecaca"
          tilt={2}
        />
      )}

      {/* Act 5: Final Comment-Hook CTA Banner */}
      {showCta && (
        <div
          style={{
            position: "absolute",
            top: 226,
            left: 64,
            right: 64,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "rgba(18, 12, 8, 0.94)",
              border: "4px solid #ffd24a",
              borderRadius: 20,
              padding: "16px 26px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              alignItems: "center",
              boxShadow: "0 14px 34px rgba(0,0,0,0.65), 0 0 28px rgba(255,210,74,0.4)",
              fontFamily: "'Arial Black', Impact, sans-serif",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#ffd24a", fontSize: 34, fontWeight: 900, letterSpacing: 1 }}>
              💰 WAS KAUFST DU ALS ERSTES?
            </div>
            <div style={{ color: "#ffffff", fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
              👇 SCHREIB ES IN DIE KOMMENTARE
            </div>
          </div>
        </div>
      )}

      {/* Shock flash on $1B + $1 */}
      {shockFlash > 0.005 && (
        <AbsoluteFill style={{ background: `rgba(255, 226, 140, ${shockFlash})` }} />
      )}

      {/* Gavel slam flash on VERKAUFT! */}
      {soldFlash > 0.005 && (
        <AbsoluteFill style={{ background: `rgba(255, 210, 215, ${soldFlash})` }} />
      )}

      {/* Blinding Gold Explosion Flash on +$8.9B! */}
      {goldFlash > 0.005 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, rgba(255,252,224,${goldFlash}) 0%, rgba(255,210,74,${goldFlash * 0.85}) 65%, rgba(255,180,30,${goldFlash * 0.55}) 100%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
