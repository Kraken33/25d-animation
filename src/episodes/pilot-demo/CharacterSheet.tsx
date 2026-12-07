import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import {
  drawModernChar,
  HERO_VARIANTS,
  type ArmPose,
  type ModernCharConfig,
  type ModernExpr,
} from "../../engine/modernChar";

const CharCanvas: React.FC<{
  cfg: ModernCharConfig;
  expr: ModernExpr;
  armPose: ArmPose;
  sweat?: boolean;
  width: number;
  height: number;
  zoomHead?: boolean;
}> = ({ cfg, expr, armPose, sweat, width, height, zoomHead }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (zoomHead) {
      const s = canvas.width / 520;
      ctx.scale(s, s);
      ctx.translate(-40, -145);
    } else {
      const s = Math.min(canvas.width / 600, canvas.height / 940);
      ctx.translate((canvas.width - 600 * s) / 2, (canvas.height - 940 * s) / 2 - 20);
      ctx.scale(s, s);
    }
    drawModernChar(ctx, cfg, { expr, armPose, sweat });
    ctx.restore();
  }, [cfg, expr, armPose, sweat, zoomHead]);

  return <canvas ref={ref} width={width} height={height} style={{ width, height }} />;
};

const EXPR_SHOWCASE: {
  expr: ModernExpr;
  armPose: ArmPose;
  sweat?: boolean;
  label: string;
}[] = [
  { expr: "relieved_squeeze", armPose: "hips", label: "Geschafft (>_<)" },
  { expr: "happy_relief", armPose: "hips", label: "Erleichtert (^ ^)" },
  { expr: "nervous", armPose: "hips", sweat: true, label: "Nervös + Schweiß" },
  { expr: "talking", armPose: "hold_pass", label: "Ausweis zeigen" },
  { expr: "shock", armPose: "plead", label: "Schock (101!)" },
  { expr: "angry_panic", armPose: "grabbed", sweat: true, label: "Panik / Schock" },
];

export const MascotCReference: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#edf0f5",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CharCanvas
        cfg={HERO_VARIANTS.C.cfg}
        expr="neutral"
        armPose="hips"
        width={1080}
        height={1520}
      />
    </AbsoluteFill>
  );
};

export const CharacterSheet: React.FC = () => {
  const variants = [HERO_VARIANTS.A, HERO_VARIANTS.B, HERO_VARIANTS.C];

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #16141e 0%, #231924 100%)",
        padding: "36px 48px",
        fontFamily: '"SF Pro Display", "Inter", system-ui, sans-serif',
        color: "#f5f5f7",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: "0.02em" }}>
          HERO CANDIDATES · 2.5D MODERN ENGINE
        </div>
        <div style={{ fontSize: 20, color: "#9da7ba", fontWeight: 600 }}>
          100 % Canvas2D Code · Animation-Ready (Remotion + Three.js)
        </div>
      </div>

      {/* Top row: 3 full-body protagonist candidates */}
      <div style={{ display: "flex", gap: 28, justifyContent: "space-between" }}>
        {variants.map((v, idx) => (
          <div
            key={v.name}
            style={{
              flex: 1,
              background: "radial-gradient(circle at 50% 44%, #3c3a4d 0%, #24222f 75%)",
              border: "2px solid rgba(255, 255, 255, 0.16)",
              borderRadius: 20,
              padding: "16px 20px 18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: idx === 0 ? "#4be1e8" : idx === 1 ? "#ff8a5c" : "#ffd84d",
                marginBottom: 4,
              }}
            >
              {v.label}
            </div>
            <CharCanvas
              cfg={v.cfg}
              expr="nervous"
              armPose="hips"
              sweat={idx === 0}
              width={360}
              height={490}
            />
          </div>
        ))}
      </div>

      {/* Bottom row: 6 expressions showcase using Variant A */}
      <div>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#b7c2d6", marginBottom: 12 }}>
          EMOTIONEN & POSEN (Beispiel an Variante A · gilt für alle Varianten):
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {EXPR_SHOWCASE.map((item) => (
            <div
              key={item.label}
              style={{
                flex: 1,
                background: "radial-gradient(circle at 50% 45%, #39374a 0%, #23212e 80%)",
                border: "1.5px solid rgba(255, 255, 255, 0.14)",
                borderRadius: 16,
                padding: "10px 8px 12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <CharCanvas
                cfg={HERO_VARIANTS.A.cfg}
                expr={item.expr}
                armPose={item.armPose}
                sweat={item.sweat}
                width={250}
                height={250}
                zoomHead={true}
              />
              <div style={{ fontSize: 16, fontWeight: 700, color: "#e6ecf7", marginTop: 6 }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
