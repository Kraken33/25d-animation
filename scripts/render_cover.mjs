#!/usr/bin/env node
/**
 * Unified Channel Cover / Preview Generator (1080x1920, TikTok 3:4 & Shorts 9:16 Grid-Safe!)
 * Implements Section 6 of AGENTS.md:
 *   - High-Contrast Spotlight Studio dark gradient (#090e18 -> #131d2f) + 1 colored radial rim spotlight
 *   - Signature Ochre Zip-Hoodie Hero (drawModernChar, 3x supersampled flat2D Bezier rig) in lower-center
 *   - Giant glowing diegetic number/prop card in mid-upper background behind Hero
 *   - Locked grid-safe bold uppercase typography (y: 15%..27%, white + 1 highlight keyword)
 *
 * Usage:
 *   node scripts/render_cover.mjs --out out/Ep09BunkerRemake/cover.png \
 *     --line1 "50 PLÄTZE." --line2 "51 MENSCHEN." --highlight "51" \
 *     --accent crimson --expr shock --boardLeft "50" --boardRight "51" \
 *     --boardLeftLbl "PLÄTZE" --boardRightLbl "PERSONEN" --boardHdr "⚠ BUNKER 07 · ALARM ⚠"
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import * as esbuild from "esbuild";

const args = process.argv.slice(2);
const getArg = (flag, def = "") => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : def;
};

const outPath = path.resolve(getArg("--out", "out/Ep09BunkerRemake/cover.png"));
const castPath = path.resolve(getArg("--cast", "src/episodes/ep09-bunker-remake/cast.ts"));
const castExport = getArg("--export", "HERO_CFG");
const line1 = getArg("--line1", "50 PLÄTZE.");
const line2 = getArg("--line2", "51 MENSCHEN.");
const highlight = getArg("--highlight", "51");
const accentKey = getArg("--accent", "crimson"); // crimson | cyan | amber
const expr = getArg("--expr", "shock");
const mouthOpen = Number(getArg("--mouthOpen", "0.52"));
const boardHdr = getArg("--boardHdr", "⚠ BUNKER 07 · ALARM ⚠");
const boardLeft = getArg("--boardLeft", "50");
const boardLeftLbl = getArg("--boardLeftLbl", "PLÄTZE");
const boardRight = getArg("--boardRight", "51");
const boardRightLbl = getArg("--boardRightLbl", "PERSONEN");
const boardFontSizeArg = Number(getArg("--boardFontSize", "0"));

const ACCENTS = {
  crimson: {
    glow: "#ff2a38", glowRgba: "rgba(255,42,56,", hiText: "#ff424e", hiYellow: "#ffe84d", border: "#ff3844",
    hdrBg: "#7a1019", boardBg: "#11080c", leftLbl: "#8cf5c8", leftNum: "#3ef5a3",
    rightLbl: "#ffb0b6", rightNum: "#ff3b47", rightGlow: "#ff2432",
  },
  cyan: {
    glow: "#2ee8c8", glowRgba: "rgba(46,232,200,", hiText: "#3ef5d4", hiYellow: "#ffe84d", border: "#3ef5c8",
    hdrBg: "#0c4854", boardBg: "#071217", leftLbl: "#b8d0e0", leftNum: "#e6f2fa",
    rightLbl: "#9af7e8", rightNum: "#3ef5d4", rightGlow: "#2ee8c8",
  },
  amber: {
    glow: "#ffba38", glowRgba: "rgba(255,186,56,", hiText: "#ffcf4d", hiYellow: "#ffe84d", border: "#ffba38",
    hdrBg: "#6b440c", boardBg: "#141008", leftLbl: "#b8d0e0", leftNum: "#e6f2fa",
    rightLbl: "#ffe09a", rightNum: "#ffcf4d", rightGlow: "#ffba38",
  },
};
const acc = ACCENTS[accentKey] ?? ACCENTS.crimson;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cover-"));
const entryJs = path.join(tmpDir, "entry.ts");
const bundleJs = path.join(tmpDir, "bundle.js");
const htmlFile = path.join(tmpDir, "index.html");

const cfgJson = JSON.stringify({
  line1, line2, highlight, acc, expr, mouthOpen,
  boardHdr, boardLeft, boardLeftLbl, boardRight, boardRightLbl, boardFontSizeArg,
});

fs.writeFileSync(
  entryJs,
  `
import { drawModernChar } from "${path.resolve("src/engine/modernChar.ts").replace(/\\/g, "/")}";
import { ${castExport} as HERO_CFG } from "${castPath.replace(/\\/g, "/")}";

const CFG = ${cfgJson};

function renderCover() {
  const W = 1080, H = 1920;
  const c = document.getElementById("cv") as HTMLCanvasElement;
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;

  // 1. Unified High-Contrast Spotlight Studio dark gradient backdrop
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.5, H * 0.68);
  bg.addColorStop(0.0, "#152035");
  bg.addColorStop(0.55, "#0d1423");
  bg.addColorStop(1.0, "#070b14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical architectural studio ribs (very low contrast so focus stays 100% on Hero + Prop!)
  ctx.fillStyle = "rgba(255,255,255,0.018)";
  for (let x = 90; x < W; x += 180) {
    ctx.fillRect(x, 0, 28, H);
  }

  // 2. Single Colored Radial Rim Spotlight behind Hero & diegetic board
  const spot1 = ctx.createRadialGradient(W * 0.5, H * 0.56, 40, W * 0.5, H * 0.54, 620);
  spot1.addColorStop(0.0, CFG.acc.glowRgba + "0.62)");
  spot1.addColorStop(0.42, CFG.acc.glowRgba + "0.24)");
  spot1.addColorStop(0.82, CFG.acc.glowRgba + "0.05)");
  spot1.addColorStop(1.0, CFG.acc.glowRgba + "0.0)");
  ctx.fillStyle = spot1;
  ctx.fillRect(0, 0, W, H);

  // Subtle volumetric light cone from top-center spotlight
  ctx.save();
  const cone = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  cone.addColorStop(0.0, CFG.acc.glowRgba + "0.22)");
  cone.addColorStop(1.0, CFG.acc.glowRgba + "0.0)");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(W * 0.30, 0);
  ctx.lineTo(W * 0.70, 0);
  ctx.lineTo(W * 0.96, H * 0.75);
  ctx.lineTo(W * 0.04, H * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Giant Glowing Diegetic Number / Prop Board (mid-upper background y: 555..995, cleanly behind Hero's head!)
  const bx = 110, by = 565, bw = 860, bh = 410;
  ctx.save();
  // Outer neon glow shadow
  ctx.shadowColor = CFG.acc.glow;
  ctx.shadowBlur = 46;
  ctx.fillStyle = "#0c1019";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 22);
  ctx.fill();
  ctx.restore();

  // Crisp dark metallic board body + glowing accent frame
  ctx.fillStyle = CFG.acc.boardBg;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 22);
  ctx.fill();
  ctx.strokeStyle = CFG.acc.border;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Header bar inside board
  ctx.fillStyle = CFG.acc.hdrBg;
  ctx.beginPath();
  ctx.roundRect(bx + 14, by + 14, bw - 28, 66, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px -apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(CFG.boardHdr, W / 2, by + 48);

  // Auto-size board numbers cleanly for both 2-digit counts and 5-6 char timestamps
  const maxLen = Math.max(CFG.boardLeft.length, CFG.boardRight.length);
  const autoLeftSize = maxLen >= 6 ? 104 : maxLen >= 4 ? 124 : 185;
  const autoRightSize = maxLen >= 6 ? 108 : maxLen >= 4 ? 128 : 198;
  const leftSize = CFG.boardFontSizeArg > 0 ? CFG.boardFontSizeArg : autoLeftSize;
  const rightSize = CFG.boardFontSizeArg > 0 ? Math.round(CFG.boardFontSizeArg * 1.04) : autoRightSize;

  // Left & Right giant contrasting diegetic numbers
  ctx.fillStyle = CFG.acc.leftLbl;
  ctx.font = "800 32px -apple-system, sans-serif";
  ctx.fillText(CFG.boardLeftLbl, bx + bw * 0.25, by + 132);
  ctx.fillStyle = CFG.acc.leftNum;
  ctx.font = \`900 \${leftSize}px -apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif\`;
  ctx.fillText(CFG.boardLeft, bx + bw * 0.25, by + 266);

  // Center vertical divider
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(W / 2 - 3, by + 106, 6, 260);

  // Right anomalous number with neon bloom
  ctx.fillStyle = CFG.acc.rightLbl;
  ctx.font = "800 32px -apple-system, sans-serif";
  ctx.fillText(CFG.boardRightLbl, bx + bw * 0.75, by + 132);
  ctx.save();
  ctx.shadowColor = CFG.acc.rightGlow;
  ctx.shadowBlur = 32;
  ctx.fillStyle = CFG.acc.rightNum;
  ctx.font = \`900 \${rightSize}px -apple-system, BlinkMacSystemFont, 'Arial Black', sans-serif\`;
  ctx.fillText(CFG.boardRight, bx + bw * 0.75, by + 266);
  ctx.restore();

  // Subtle CRT scanlines over board
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let sy = by + 16; sy < by + bh - 12; sy += 8) {
    ctx.fillRect(bx + 10, sy, bw - 20, 3);
  }

  // 4. Signature Ochre Zip-Hoodie Hero (3x supersampled drawModernChar in lower-center!)
  const hc = document.createElement("canvas");
  hc.width = 1800; hc.height = 3000;
  const hctx = hc.getContext("2d")!;
  hctx.scale(3, 3);
  drawModernChar(hctx, HERO_CFG, {
    view: "front",
    expr: CFG.expr,
    mouthOpen: CFG.mouthOpen,
    armPose: "idle",
    headTilt: -0.03,
    sweat: true,
    lookY: -0.15,
  });

  // Colored rim aura tightly hugging Hero's silhouette
  const heroDrawW = 1140;
  const heroDrawH = 1900;
  const heroX = (W - heroDrawW) / 2;
  const heroY = 820;
  ctx.save();
  ctx.shadowColor = CFG.acc.glow;
  ctx.shadowBlur = 55;
  ctx.drawImage(hc, heroX, heroY, heroDrawW, heroDrawH);
  ctx.restore();
  // Crisp second pass so ink contours stay 100% razor-sharp!
  ctx.drawImage(hc, heroX, heroY, heroDrawW, heroDrawH);

  // 5. Subtle dark bottom fade (y > 82%) so TikTok's bottom-left view counter sits cleanly
  const botGrad = ctx.createLinearGradient(0, H * 0.78, 0, H);
  botGrad.addColorStop(0.0, "rgba(7,11,20,0)");
  botGrad.addColorStop(1.0, "rgba(7,11,20,0.84)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);

  // 6. Locked Grid-Safe Upper-Center Bold Typography (y: 15%..27%, strictly inside 3:4 center crop!)
  function drawHeadlineLine(text: string, y: number, fontSize: number) {
    ctx.font = \`900 \${fontSize}px 'Arial Black', -apple-system, BlinkMacSystemFont, sans-serif\`;
    ctx.textBaseline = "middle";
    const words = text.split(" ");
    const spaceW = ctx.measureText(" ").width * 0.85;
    const widths = words.map((w) => ctx.measureText(w).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    let x = (W - totalW) / 2;

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const isHi = CFG.highlight && w.replace(/[^A-Za-z0-9ÄÖÜäöüß]/g, "").toUpperCase() === CFG.highlight.toUpperCase();
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#080b12";
      ctx.shadowColor = isHi ? CFG.acc.glow : "rgba(0,0,0,0.85)";
      ctx.shadowBlur = isHi ? 28 : 18;
      ctx.shadowOffsetY = 6;
      ctx.textAlign = "left";
      ctx.strokeText(w, x, y);
      ctx.fillStyle = isHi ? CFG.acc.hiYellow : "#ffffff";
      ctx.fillText(w, x, y);
      ctx.restore();
      x += widths[i] + spaceW;
    }
  }

  drawHeadlineLine(CFG.line1, 345, 104);
  if (CFG.line2) {
    drawHeadlineLine(CFG.line2, 462, 108);
  }

  // Subtle cinematic studio vignette around edges
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.35, W * 0.5, H * 0.5, H * 0.65);
  vig.addColorStop(0.0, "rgba(0,0,0,0)");
  vig.addColorStop(1.0, "rgba(4,6,12,0.45)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

renderCover();
`
);

await esbuild.build({
  entryPoints: [entryJs],
  bundle: true,
  outfile: bundleJs,
  format: "iife",
  platform: "browser",
});

fs.writeFileSync(
  htmlFile,
  `<!doctype html><html><body style="margin:0;overflow:hidden;background:#070b14"><canvas id="cv"></canvas><script src="bundle.js"></script></body></html>`
);

const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
execFileSync(chrome, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--window-size=1080,1920",
  `--screenshot=${outPath}`,
  `file://${htmlFile}`,
]);

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log("Rendered unified channel cover:", outPath);
