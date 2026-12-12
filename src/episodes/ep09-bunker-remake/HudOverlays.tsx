import React from "react";
import { AbsoluteFill } from "remotion";
import { FlashCut, JumpCutTick } from "../../engine/CamOverlays";
import { jumpCutPunchIn } from "../../engine/camCraft";
import { B9, inSpan, S9 } from "./screens";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const Ep09HudOverlays: React.FC<{ t: number }> = ({ t }) => {
  // Warm sunlit flash cut on the exact paradigm-shift opening of eyes (Act 4 silence -> Act 5 sky!)
  const skyFlashFrame = Math.round((B9.open_eyes_sky - 0.12) * 30);
  // Crisp flash cut back into dark bunker on red button click!
  const loopFlashFrame = Math.round(B9.bunker_loop * 30);

  const hookTick = inSpan(t, S9.a1_hook_board)
    ? jumpCutPunchIn(t - S9.a1_hook_board[0], [0.55, 1.15], [1.0, 1.44, 2.02]).tickPulse
    : 0;
  const mon51Tick = inSpan(t, S9.a3_monitor_51_punch)
    ? jumpCutPunchIn(t - S9.a3_monitor_51_punch[0], [0.42, 0.86], [1.0, 1.45, 2.05]).tickPulse
    : 0;

  // Act 3 manual-count floating diegetic tally pill ("1 · 2 · 3 ... 50 ✓")
  const showManualTally = inSpan(t, S9.a3_count_1) || inSpan(t, S9.a3_count_2) || inSpan(t, S9.a3_count_proof_50);
  const tallyVal = inSpan(t, S9.a3_count_proof_50)
    ? 50
    : Math.min(
        50,
        Math.max(
          1,
          Math.floor(
            1 +
              49 *
                clamp01(
                  (t - S9.a3_count_1[0]) /
                    Math.max(0.1, S9.a3_count_2[1] - S9.a3_count_1[0])
                )
          )
        )
      );

  // Closing comment-hook question appears cleanly right after final spoken word through the 2.05s visual tail!
  const tailStart = B9.total_dur - 2.08;
  const tailAlpha = clamp01((t - tailStart) / 0.35);

  // Subtle crimson alarm edge pulse during bunker alarms
  const inAlarm =
    (t >= B9.alarm_red && t < B9.silence_drop_start) ||
    t >= B9.bunker_loop;
  const alarmAlpha = inAlarm ? 0.10 + 0.08 * (0.5 + 0.5 * Math.sin(t * 7.5)) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Subtle crimson edge vignette pulse during active bunker alarms */}
      {alarmAlpha > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: `inset 0 0 140px rgba(255, 28, 38, ${alarmAlpha.toFixed(3)})`,
          }}
        />
      )}

      {/* 3-Step Jump-Cut brightness ticks on Act 1 Hook & Act 3 stubborn 51 punch-in */}
      <JumpCutTick pulse={Math.max(hookTick, mon51Tick)} />

      {/* Act 3 Mid-Anomaly Manual Recount Counter Pill (top safe zone) */}
      {showManualTally && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(9, 20, 28, 0.88)",
            border: "4px solid #3ef5a3",
            borderRadius: 18,
            padding: "14px 34px",
            display: "flex",
            alignItems: "center",
            gap: 18,
            boxShadow: "0 10px 32px rgba(0,0,0,0.45)",
          }}
        >
          <span
            style={{
              color: "#9fd6c4",
              fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
              fontWeight: 800,
              fontSize: 30,
              letterSpacing: 1.5,
            }}
          >
            HANDZÄHLUNG:
          </span>
          <span
            style={{
              color: "#3ef5a3",
              fontFamily: "monospace",
              fontWeight: 900,
              fontSize: 54,
            }}
          >
            {String(tallyVal).padStart(2, "0")} {tallyVal >= 50 ? "✓" : ""}
          </span>
        </div>
      )}

      {/* Warm blinding optical flash on Act 4 silence -> Act 5 sunlit blue sky twist! */}
      <FlashCut triggerFrame={skyFlashFrame} duration={13} color="rgba(255,248,224,0.98)" peakOpacity={0.95} />
      {/* Sharp crimson impact flash when Scientist presses the red button -> bunker alarm returns! */}
      <FlashCut triggerFrame={loopFlashFrame} duration={8} color="rgba(255,62,72,0.92)" peakOpacity={0.62} />

      {/* Closing comment-hook question card inside top safe zone during 2.05s tail */}
      {tailAlpha > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 250,
            left: "50%",
            transform: "translateX(-50%)",
            opacity: tailAlpha,
            background: "rgba(12, 14, 22, 0.86)",
            border: "3px solid rgba(255, 86, 96, 0.85)",
            borderRadius: 18,
            padding: "16px 32px",
            maxWidth: 820,
            textAlign: "center",
            boxShadow: "0 12px 36px rgba(0,0,0,0.55)",
          }}
        >
          <div
            style={{
              color: "#ffea70",
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif",
              fontWeight: 900,
              fontSize: 38,
              letterSpacing: 0.8,
              lineHeight: 1.2,
              textShadow: "0 3px 12px rgba(0,0,0,0.7)",
            }}
          >
            WER BLEIBT AM ENDE ALLEIN ÜBRIG?
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
