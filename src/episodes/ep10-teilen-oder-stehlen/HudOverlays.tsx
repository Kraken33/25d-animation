import React from "react";
import { AbsoluteFill } from "remotion";
import { BillionHookOverlay } from "../../engine/BillionArenaProps";
import { B10, inRange, S10 } from "./screens";

export const Ep10HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // 1. Opening 0-1.5s blazing gold 100.000.000 € stop-scroll top badge (only on monolith shot, never collides with subTop!)
  const showHookBadge = inRange(t, S10.a1_gold_monolith);

  // 2. Act 2b ep05-style floating REGEL card ("TEILEN DANACH VERBOTEN")
  const showNoShareCard = inRange(t, S10.a2_rule_noshare);

  // 3. Act 3 chair smash white impact flash (2-3 frames right on impact!)
  const impactT = S10.a3_chair_impact[0] + 0.14;
  const smashFlash =
    t >= impactT && t < impactT + 0.16
      ? Math.max(0, 1 - (t - impactT) / 0.16) * 0.72
      : 0;

  // 3. Act 4 RED LOCKED badge
  const showLockBadge = inRange(t, S10.a4_locked_hud);

  // 4. Act 5 Crimson 3..2..1 countdown pulse + 0.45s tension drop vignette
  const inCountdown = inRange(t, S10.a5_countdown_321);
  const cdElapsed = Math.max(0, t - S10.a5_countdown_321[0]);
  const cdNum = cdElapsed < 0.45 ? "3" : cdElapsed < 0.9 ? "2" : cdElapsed < 1.35 ? "1" : "";

  // 5. Act 5 TwJmp +170 ΔY blinding white-gold explosion flash cut!
  const goldFlash =
    t >= B10.gold_explosion && t < B10.gold_explosion + 0.42
      ? Math.pow(1 - (t - B10.gold_explosion) / 0.42, 1.8) * 0.92
      : 0;

  // 6. Final binary moral debate banner (top safe zone)
  const showDebate = t >= B10.final_debate;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Exact ep05 Shot #01 Signature Series Opening + SPIEL #02 Pill (prevents repost swipes!) */}
      {showHookBadge && (
        <BillionHookOverlay
          t={t}
          finalLabel="$1.000.000.000"
          seriesTag="SPIEL #02 · TEILEN ODER STEHLEN"
        />
      )}

      {/* Twist 2b: Blinking 🔴 LIVE TV Broadcast Bug when Jonas exposes Viktor to the Finanzamt! */}
      {t >= B10.ten_seconds + 2.2 && t < B10.gold_explosion && (
        <div
          style={{
            position: "absolute",
            top: 156,
            left: 58,
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "rgba(180, 12, 26, 0.94)",
            border: "3px solid #ffffff",
            borderRadius: 12,
            padding: "8px 20px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.6), 0 0 24px rgba(255,30,50,0.75)",
            fontFamily: "'Arial Black', Impact, sans-serif",
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: Math.sin(t * 14) > 0 ? "#ffffff" : "#ff6b78",
              boxShadow: "0 0 10px #ffffff",
            }}
          />
          <span style={{ color: "#ffffff", fontSize: 28, fontWeight: 900, letterSpacing: 2 }}>
            LIVE · 10.000.000 ZUSCHAUER
          </span>
        </div>
      )}

      {/* ep05-style floating REGEL · TEILEN DANACH VERBOTEN card */}
      {showNoShareCard && (
        <div
          style={{
            position: "absolute",
            top: 410,
            left: 110,
            right: 110,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "linear-gradient(180deg, #13254c 0%, #0b1630 100%)",
              border: "5px solid #ff3848",
              borderRadius: 24,
              overflow: "hidden",
              width: "100%",
              boxShadow: "0 18px 44px rgba(0,0,0,0.65), 0 0 32px rgba(255,56,72,0.45)",
              fontFamily: "'Arial Black', Impact, sans-serif",
            }}
          >
            <div
              style={{
                background: "#e62436",
                color: "#ffffff",
                fontSize: 34,
                fontWeight: 900,
                textAlign: "center",
                padding: "12px 0",
                letterSpacing: 3,
              }}
            >
              ❌ REGEL
            </div>
            <div style={{ padding: "26px 24px", textAlign: "center" }}>
              <div style={{ color: "#ffffff", fontSize: 42, fontWeight: 900 }}>
                TEILEN DANACH
              </div>
              <div style={{ color: "#ff4858", fontSize: 48, fontWeight: 900, marginTop: 6 }}>
                STRENG VERBOTEN
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Act 4 EINGELOGGT 🔒 stamp */}
      {showLockBadge && (
        <div
          style={{
            position: "absolute",
            top: 260,
            left: 110,
            right: 110,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "rgba(92, 8, 18, 0.92)",
              border: "5px solid #ff3848",
              borderRadius: 18,
              padding: "16px 36px",
              boxShadow: "0 0 36px rgba(255,40,60,0.65)",
              fontFamily: "'Arial Black', Impact, sans-serif",
              fontSize: 52,
              fontWeight: 900,
              color: "#ffffff",
              letterSpacing: 2,
            }}
          >
            🔒 ROT EINGELOGGT
          </div>
        </div>
      )}

      {/* Act 5 3..2..1 Crimson Countdown Pulse */}
      {inCountdown && cdNum && (
        <div
          style={{
            position: "absolute",
            top: 250,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontFamily: "'Arial Black', Impact, sans-serif",
              fontSize: 164,
              fontWeight: 900,
              color: "#ff3042",
              textShadow: "0 8px 0 #140206, 0 0 42px rgba(255,48,66,0.85)",
            }}
          >
            {cdNum}
          </div>
        </div>
      )}

      {/* Final Comment-Hook CTA Banner ("WAS KAUFST DU ZUERST?") */}
      {showDebate && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: 64,
            right: 64,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "rgba(11, 16, 30, 0.94)",
              border: "4px solid #ffd24a",
              borderRadius: 20,
              padding: "16px 28px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              alignItems: "center",
              boxShadow: "0 14px 34px rgba(0,0,0,0.6), 0 0 28px rgba(255,210,74,0.35)",
              fontFamily: "'Arial Black', Impact, sans-serif",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#ffd24a", fontSize: 36, fontWeight: 900, letterSpacing: 1 }}>
              💰 WAS KAUFST DU ALS ERSTES?
            </div>
            <div style={{ color: "#ffffff", fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
              👇 SCHREIB ES IN DIE KOMMENTARE
            </div>
          </div>
        </div>
      )}

      {/* Chair Smash Impact Flash */}
      {smashFlash > 0.005 && (
        <AbsoluteFill
          style={{
            background: `rgba(215, 252, 255, ${smashFlash})`,
          }}
        />
      )}

      {/* Act 5 Blinding Gold Explosion Flash Cut (TwJmp >= +165 ΔY!) */}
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
