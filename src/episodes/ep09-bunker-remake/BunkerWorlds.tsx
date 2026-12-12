import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { applyKlausWorldShader } from "../../engine/klausShade";
import { drawModernChar } from "../../engine/modernChar";
import {
  createGlowSpriteTexture,
  createOfficeFacadeTexture,
  createSidewalkPBR,
  createWoodCladdingPBR,
} from "../../engine/pbrTextures";
import { SCIENTIST_1_CFG, SCIENTIST_2_CFG } from "./cast";
import type { Ep09Screens } from "./screens";

export function makeWorldMat(
  params: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

function makeHazardTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9a22b";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#191c22";
  for (let x = -128; x < 640; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 16, 128);
    ctx.lineTo(x - 48, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeFloorGridTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3a414d";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#292e38";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 504);
  ctx.strokeStyle = "#485161";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 7);
  return tex;
}

/**
 * Renders a 100% form-identical, featureless single-tone off-white silhouette directly from
 * `drawModernChar(SCIENTIST_1_CFG / SCIENTIST_2_CFG)` using Canvas2D `source-in` masking!
 * Matches our exact Big–Medium–Small character proportions, hair tuft, ear, collar & lab coat
 * while hiding all facial details behind the smoked Sector 51 observation glass.
 */
function makeObserverSilhouetteTex(variant: 0 | 1): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 700;
  const ctx = c.getContext("2d")!;

  const tmp = document.createElement("canvas");
  tmp.width = 600;
  tmp.height = 1000;
  const tctx = tmp.getContext("2d")!;
  drawModernChar(
    tctx,
    variant === 0 ? SCIENTIST_1_CFG : SCIENTIST_2_CFG,
    {
      view: "front",
      expr: "neutral",
      armPose: variant === 0 ? "hold_both" : "hips",
      headTilt: variant === 0 ? -0.05 : 0.05,
    }
  );
  // Crop upper 700px (head + full trapezoidal lab coat torso) onto silhouette canvas
  ctx.drawImage(tmp, 0, 40, 600, 700, 0, 0, 600, 700);
  // Fill exact character alpha silhouette in one clean featureless off-white tone
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#d8e9fa";
  ctx.fillRect(0, 0, 600, 700);
  ctx.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Exact 1:1 match to `modernChar.ts` (`drawArmNode`) tapered white lab-coat sleeve + compact
 * fingerless sculpted hand (tapers narrower toward the rounded tip, with subtle thumb contour!).
 */
function makePressHandTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const INK = "#181a24";
  const SKIN = "#f4c8a6";
  const COAT = "#f3f6fb";
  const COAT_SHADE = "#d6e0ee";

  // Pivot wrist at (270, 290), arm coming down-left from (490, 20) toward red button center (204, 444)
  const wrX = 276;
  const wrY = 304;
  const handAngle = Math.atan2(448 - wrY, 204 - wrX); // pointing straight down-left onto button

  // 1. Exact modernChar.ts sculpted fingerless hand (tapers narrower toward the rounded tip!)
  ctx.save();
  ctx.translate(wrX, wrY);
  ctx.rotate(handAngle);
  const sc = 5.4;
  ctx.scale(sc, sc);
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5 / sc;
  ctx.beginPath();
  ctx.moveTo(-4, -9.5); // wrist outer
  ctx.lineTo(18, -7.2); // tapers NARROWER toward tip!
  ctx.bezierCurveTo(28.5, -4.8, 28.5, 5.2, 18, 7.6); // neat narrow rounded tip
  ctx.lineTo(9.5, 8.6);
  ctx.bezierCurveTo(8.5, 14.5, 1.5, 14.8, -2.5, 9.8); // iconic subtle modernChar thumb contour
  ctx.lineTo(-4, 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Tapered white lab-coat sleeve (wider at top-right -> narrows cleanly to the wrist cuff!)
  const shX = 500, shY = -10;
  const dx = wrX - shX, dy = wrY - shY;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const shW = 92; // wide sleeve at top-right
  const wrW = 58; // narrower tapered cuff at wrist!

  const sOutX = shX + nx * shW, sOutY = shY + ny * shW;
  const sInX = shX - nx * shW, sInY = shY - ny * shW;
  const wOutX = wrX + nx * wrW, wOutY = wrY + ny * wrW;
  const wInX = wrX - nx * wrW, wInY = wrY - ny * wrW;

  ctx.beginPath();
  ctx.moveTo(sOutX, sOutY);
  ctx.lineTo(wOutX, wOutY); // decisive straight outer sleeve edge
  ctx.lineTo(wInX, wInY);   // crisp cuff rim
  ctx.quadraticCurveTo((sInX + wInX) * 0.5 - nx * 12, (sInY + wInY) * 0.5 - ny * 12, sInX, sInY); // soft curved inner drape
  ctx.closePath();
  ctx.fillStyle = COAT;
  ctx.fill();

  // Subtle lower sleeve shading fold
  ctx.beginPath();
  ctx.moveTo(wOutX, wOutY);
  ctx.lineTo(sOutX, sOutY);
  ctx.lineTo(sOutX - nx * 24, sOutY - ny * 24);
  ctx.lineTo(wOutX - nx * 16, wOutY - ny * 16);
  ctx.closePath();
  ctx.fillStyle = COAT_SHADE;
  ctx.fill();

  // Bold outer ink on sleeve & crisp cuff rim
  ctx.beginPath();
  ctx.moveTo(sOutX, sOutY);
  ctx.lineTo(wOutX, wOutY);
  ctx.lineTo(wInX, wInY);
  ctx.quadraticCurveTo((sInX + wInX) * 0.5 - nx * 12, (sInY + wInY) * 0.5 - ny * 12, sInX, sInY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Mid-slate speckled asphalt road texture (never pitch black!) */
function makeAsphaltTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#4c5462";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle wheel-wear streaks
  ctx.fillStyle = "rgba(32, 37, 46, 0.18)";
  ctx.fillRect(0, 120, 512, 68);
  ctx.fillRect(0, 320, 512, 68);
  // Fine deterministic aggregate speckles
  for (let i = 0; i < 2400; i++) {
    const x = (i * 137) % 512;
    const y = (i * 97 + Math.floor(i / 8) * 29) % 512;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.06)" : "rgba(18,22,28,0.09)";
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 3);
  return tex;
}

/** Warm sunlit European apartment/townhouse facade with framed windows, shutters & cornices */
function makeEuroFacadeTex(baseColor: string, trimColor: string, repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal stone stringcourses between floors
  const rows = 3;
  const cols = 4;
  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = trimColor;
    ctx.fillRect(0, r * ch, 512, 10);
    ctx.fillStyle = "rgba(45,35,28,0.14)";
    ctx.fillRect(0, r * ch + 10, 512, 4);

    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 24;
      const wy = r * ch + 28;
      const ww = cw - 48;
      const wh = ch - 52;
      // Cream stone surround + protruding sill
      ctx.fillStyle = trimColor;
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      ctx.fillRect(wx - 10, wy + wh + 4, ww + 20, 8);
      // Sky-reflecting sunlit glass pane
      const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, "#4c88c4");
      g.addColorStop(0.55, "#2b527c");
      g.addColorStop(1, "#1c334d");
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);
      // Crisp white French window mullions
      ctx.fillStyle = "#f2eee6";
      ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      ctx.fillRect(wx, wy + wh * 0.42, ww, 4);
      // Warm diagonal sky glint
      ctx.fillStyle = "rgba(255, 250, 235, 0.18)";
      ctx.beginPath();
      ctx.moveTo(wx + 4, wy + 4);
      ctx.lineTo(wx + ww * 0.55, wy + 4);
      ctx.lineTo(wx + 4, wy + wh * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/** Brushed aluminum Research Institute plaque mounted beside the exit door (inspired by ep01!) */
function makeInstituteSignTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 280;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#eef2f7";
  ctx.fillRect(0, 0, 512, 280);
  ctx.strokeStyle = "#26364d";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 260);
  ctx.fillStyle = "#1d3557";
  ctx.fillRect(20, 20, 472, 62);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("INSTITUT FÜR", 256, 52);
  ctx.fillStyle = "#1a2434";
  ctx.font = "800 30px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("VERHALTENSFORSCHUNG", 256, 138);
  ctx.fillStyle = "#486581";
  ctx.fillRect(96, 178, 320, 4);
  ctx.fillStyle = "#364f6b";
  ctx.font = "700 24px monospace";
  ctx.fillText("SEKTOR 51 · EINGANG B", 256, 220);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft feathered painterly cumulus cloud billboard texture (NOINK — zero harsh cartoon outlines!) */
function makePainterlyCloudTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const puffs = [
    { x: 135, y: 158, r: 74, col: "rgba(255,252,245,0.92)" },
    { x: 215, y: 118, r: 96, col: "rgba(255,254,250,0.96)" },
    { x: 305, y: 128, r: 88, col: "rgba(255,253,248,0.95)" },
    { x: 378, y: 162, r: 66, col: "rgba(248,251,255,0.90)" },
    { x: 255, y: 168, r: 82, col: "rgba(225,238,252,0.88)" },
  ];
  for (const pf of puffs) {
    const g = ctx.createRadialGradient(pf.x, pf.y - pf.r * 0.22, pf.r * 0.15, pf.x, pf.y, pf.r);
    g.addColorStop(0, pf.col);
    g.addColorStop(0.68, pf.col);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Luminous sunlit morning sky gradient backdrop (electric cobalt-azure zenith -> luminous horizon, ep01 vibrancy!) */
function makeSkyGradientTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, "#1064d8");
  g.addColorStop(0.38, "#2692f2");
  g.addColorStop(0.75, "#74c2ff");
  g.addColorStop(1.0, "#cdeaff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function useBunkerMaterials() {
  return useMemo(() => {
    const hazardTex = makeHazardTex();
    const floorTex = makeFloorGridTex();
    const obsSil0Tex = makeObserverSilhouetteTex(0);
    const obsSil1Tex = makeObserverSilhouetteTex(1);
    const pressHandTex = makePressHandTex();
    const asphaltTex = makeAsphaltTex();
    const sidewalkTex = createSidewalkPBR(14, 2);
    const woodCladPBR = createWoodCladdingPBR(6, 1);
    const officeWarmTex = createOfficeFacadeTexture(3, 2);
    const euroTerraTex = makeEuroFacadeTex("#d9a984", "#f3ebe0", 2, 2);
    const euroCreamTex = makeEuroFacadeTex("#dfd6c3", "#f6f2ea", 2, 2);
    const instituteSignTex = makeInstituteSignTex();
    const cloudTex = makePainterlyCloudTex();
    const skyGradTex = makeSkyGradientTex();
    const sunHaloTex = createGlowSpriteTexture("#fffbe6", "rgba(255,232,160,0.58)", "rgba(255,220,130,0)");
    const orangeGlowTex = createGlowSpriteTexture("#ffaa48", "rgba(255,112,36,0.65)", "rgba(255,70,20,0)");
    const whiteGlowTex = createGlowSpriteTexture("#ffffff", "rgba(255,244,220,0.55)", "rgba(255,240,210,0)");
    const redGlowTex = createGlowSpriteTexture("#ff5448", "rgba(255,34,28,0.62)", "rgba(255,20,20,0)");
    const blueGlowTex = createGlowSpriteTexture("#9ae0ff", "rgba(72,174,255,0.52)", "rgba(40,120,255,0)");

    const mats = {
      concreteWall: makeWorldMat({ color: "#545f70", roughness: 0.86, metalness: 0.05 }),
      concreteDark: makeWorldMat({ color: "#343d4c", roughness: 0.84, metalness: 0.08 }),
      concreteFloor: makeWorldMat({ map: floorTex, roughness: 0.80, metalness: 0.06 }),
      steelRib: makeWorldMat({ color: "#2a3240", roughness: 0.55, metalness: 0.35 }),
      blastDoor: makeWorldMat({ color: "#434e5e", roughness: 0.50, metalness: 0.42 }),
      hazard: makeWorldMat({ map: hazardTex, roughness: 0.72, metalness: 0.05 }),
      darkTrim: makeWorldMat({ color: "#1a202b", roughness: 0.5, metalness: 0.3 }),
      deskWood: makeWorldMat({ color: "#78573c", roughness: 0.72, metalness: 0.05 }),
      // Rich midnight-navy Observation Lab (matches ep01 electric blue CCTV contrast against bright white lab coats!)
      labWall: makeWorldMat({ color: "#192d48", roughness: 0.68, metalness: 0.08 }),
      labFloor: makeWorldMat({ color: "#132338", roughness: 0.45, metalness: 0.12 }),
      labDesk: makeWorldMat({ color: "#2d4059", roughness: 0.48, metalness: 0.16 }),
      labDeskTop: makeWorldMat({ color: "#c8d6e8", roughness: 0.52, metalness: 0.06 }),
      // Street world materials (rich textured Klaus HD-2D European boulevard!)
      asphalt: makeWorldMat({ map: asphaltTex, roughness: 0.88, metalness: 0.02 }),
      sidewalk: makeWorldMat({ map: sidewalkTex, roughness: 0.84, metalness: 0.02 }),
      curbStone: makeWorldMat({ color: "#c2beb5", roughness: 0.82, metalness: 0.04 }),
      woodClad: makeWorldMat({ map: woodCladPBR.map, roughness: 0.75, metalness: 0.04 }),
      officeWarm: makeWorldMat({ map: officeWarmTex, roughness: 0.70, metalness: 0.08 }),
      euroTerra: makeWorldMat({ map: euroTerraTex, roughness: 0.75, metalness: 0.04 }),
      euroCream: makeWorldMat({ map: euroCreamTex, roughness: 0.75, metalness: 0.04 }),
      buildingWarm: makeWorldMat({ color: "#e6d8c3", roughness: 0.80, metalness: 0.02 }),
      buildingSlate: makeWorldMat({ color: "#5e6f84", roughness: 0.76, metalness: 0.06 }),
      foliage: makeWorldMat({ color: "#429e4a", roughness: 0.82, metalness: 0.0 }),
      foliageLight: makeWorldMat({ color: "#6ac952", roughness: 0.78, metalness: 0.0 }),
      foliageDark: makeWorldMat({ color: "#266e38", roughness: 0.88, metalness: 0.0 }),
      trunk: makeWorldMat({ color: "#734e34", roughness: 0.88, metalness: 0.0 }),
      awningRed: makeWorldMat({ color: "#cf4036", roughness: 0.74, metalness: 0.02 }),
      awningBlue: makeWorldMat({ color: "#2e68a6", roughness: 0.74, metalness: 0.02 }),
      carRed: makeWorldMat({ color: "#d94136", roughness: 0.32, metalness: 0.25 }),
      carBlue: makeWorldMat({ color: "#2f78cc", roughness: 0.32, metalness: 0.25 }),
      carCream: makeWorldMat({ color: "#f0dca8", roughness: 0.36, metalness: 0.18 }),
      carGlass: new THREE.MeshStandardMaterial({ color: "#1d324a", roughness: 0.14, metalness: 0.55 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#e5ecf4", roughness: 0.22, metalness: 0.72 }),
      headlight: new THREE.MeshBasicMaterial({ color: "#fffbe2", toneMapped: false }),
      taillight: new THREE.MeshBasicMaterial({ color: "#ff363c", toneMapped: false }),
      instituteSign: new THREE.MeshBasicMaterial({ map: instituteSignTex }),
      cloudWhite: new THREE.MeshBasicMaterial({ color: "#fbfcff", fog: false, toneMapped: false }),
      cloudSprite: new THREE.MeshBasicMaterial({
        map: cloudTex,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
      skyGrad: new THREE.MeshBasicMaterial({ map: skyGradTex, side: THREE.DoubleSide, fog: false, toneMapped: false }),
      sunHalo: new THREE.SpriteMaterial({
        map: sunHaloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.92,
        fog: false,
        toneMapped: false,
      }),
      orangePortal: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.85, 0.72, 0.18),
        toneMapped: false,
        fog: false,
      }),
      orangeGlow: new THREE.SpriteMaterial({
        map: orangeGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
        toneMapped: false,
      }),
      lampBulb: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.9, 1.82, 1.62),
        toneMapped: false,
      }),
      glowWhite: new THREE.SpriteMaterial({
        map: whiteGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
        toneMapped: false,
      }),
      glowRed: new THREE.SpriteMaterial({
        map: redGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
        toneMapped: false,
      }),
      glowBlue: new THREE.SpriteMaterial({
        map: blueGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
        toneMapped: false,
      }),
      floorBluePool: new THREE.MeshBasicMaterial({
        map: blueGlowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        toneMapped: false,
      }),
      // ACES-calibrated saturated red emissives (never > 1.55 so they stay crimson!)
      redBeaconOn: new THREE.MeshStandardMaterial({
        color: "#ff2028",
        emissive: "#ff161e",
        emissiveIntensity: 1.45,
        roughness: 0.25,
      }),
      redBeaconOff: new THREE.MeshStandardMaterial({
        color: "#4a171c",
        emissive: "#220608",
        emissiveIntensity: 0.2,
        roughness: 0.4,
      }),
      greenLed: new THREE.MeshStandardMaterial({
        color: "#3ef5a3",
        emissive: "#2ee896",
        emissiveIntensity: 1.35,
        roughness: 0.2,
      }),
      ceilingStrip: new THREE.MeshStandardMaterial({
        color: "#dceeff",
        emissive: "#b8dcff",
        emissiveIntensity: 1.25,
        roughness: 0.2,
      }),
      tintedGlass: new THREE.MeshStandardMaterial({
        color: "#1b334f",
        emissive: "#0d1f36",
        emissiveIntensity: 0.35,
        roughness: 0.08,
        metalness: 0.45,
        transparent: true,
        opacity: 0.42,
      }),
      obsRoomWall: makeWorldMat({ color: "#4e6885", roughness: 0.72, metalness: 0.05 }),
      obsRoomDesk: makeWorldMat({ color: "#263245", roughness: 0.52, metalness: 0.2 }),
      obsScreenGlow: new THREE.MeshStandardMaterial({
        color: "#8ce2ff",
        emissive: "#5ec8ff",
        emissiveIntensity: 1.25,
        roughness: 0.2,
      }),
      glassGlare: new THREE.MeshBasicMaterial({
        color: "#cfe8ff",
        transparent: true,
        opacity: 0.14,
      }),
      clearGlass: new THREE.MeshStandardMaterial({
        color: "#a8d8f0",
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.24,
      }),
      whiteCoatGhost: new THREE.MeshBasicMaterial({
        map: obsSil0Tex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
      whiteCoatGhost2: new THREE.MeshBasicMaterial({
        map: obsSil1Tex,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
      sunGlow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.85, 1.78, 1.48),
        toneMapped: false,
        fog: false,
      }),
      pressHand: new THREE.MeshBasicMaterial({
        map: pressHandTex,
        transparent: true,
        alphaTest: 0.5,
        depthWrite: true,
      }),
    };

    return {
      mats,
      dispose: () => {
        hazardTex.dispose();
        floorTex.dispose();
        obsSil0Tex.dispose();
        obsSil1Tex.dispose();
        pressHandTex.dispose();
        asphaltTex.dispose();
        sidewalkTex.dispose();
        woodCladPBR.map.dispose();
        officeWarmTex.dispose();
        euroTerraTex.dispose();
        euroCreamTex.dispose();
        instituteSignTex.dispose();
        cloudTex.dispose();
        skyGradTex.dispose();
        sunHaloTex.dispose();
        orangeGlowTex.dispose();
        whiteGlowTex.dispose();
        redGlowTex.dispose();
        blueGlowTex.dispose();
        Object.values(mats).forEach((m) => m.dispose());
      },
    };
  }, []);
}

/** WORLD 1: Ribbed Steel Blast Corridor + Heavy Sliding Blast Door ("BUNKER 07") */
export const CorridorSet: React.FC<{
  visible: boolean;
  mats: ReturnType<typeof useBunkerMaterials>["mats"];
  screens: Ep09Screens;
  doorOpen: number; // 0 = closed, 1 = wide open
  alarmOn: boolean;
}> = ({ visible, mats, screens, doorOpen, alarmOn }) => {
  const leafOffset = 0.72 + doorOpen * 1.15;
  return (
    <group visible={visible}>
      {/* Floor & hazard threshold */}
      <mesh position={[0, -0.04, 0]} material={mats.concreteFloor} receiveShadow>
        <boxGeometry args={[7.6, 0.08, 12]} />
      </mesh>
      <mesh position={[0, 0.005, -2.55]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazard} receiveShadow>
        <planeGeometry args={[5.4, 0.52]} />
      </mesh>
      {/* Left visible wall & far-right camera-side wall (clear of x=3.35 side-tracking cam!) */}
      <mesh position={[-2.45, 2.2, 0]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[0.25, 4.4, 12]} />
      </mesh>
      <mesh position={[4.15, 2.2, 0]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[0.25, 4.4, 12]} />
      </mesh>
      <mesh position={[0.85, 4.3, 0]} material={mats.concreteDark}>
        <boxGeometry args={[7.6, 0.25, 12]} />
      </mesh>
      {/* Heavy industrial ribs along corridor */}
      {[-3.2, -1.4, 0.4, 2.2].map((rz, idx) => (
        <group key={idx} position={[0, 0, rz]}>
          <mesh position={[-2.22, 2.1, 0]} material={mats.steelRib} castShadow receiveShadow>
            <boxGeometry args={[0.28, 4.2, 0.26]} />
          </mesh>
          <mesh position={[3.92, 2.1, 0]} material={mats.steelRib} castShadow receiveShadow>
            <boxGeometry args={[0.28, 4.2, 0.26]} />
          </mesh>
          <mesh position={[0.85, 4.05, 0]} material={mats.steelRib} castShadow>
            <boxGeometry args={[6.4, 0.28, 0.28]} />
          </mesh>
          <mesh position={[0, 3.88, 0]} material={alarmOn ? mats.redBeaconOn : mats.ceilingStrip}>
            <boxGeometry args={[1.4, 0.07, 0.14]} />
          </mesh>
        </group>
      ))}

      {/* Back bulkhead wall & twin hydraulic steel blast door */}
      <mesh position={[-1.98, 2.1, -3.2]} material={mats.concreteDark}>
        <boxGeometry args={[1.55, 4.2, 0.45]} />
      </mesh>
      <mesh position={[1.98, 2.1, -3.2]} material={mats.concreteDark}>
        <boxGeometry args={[1.55, 4.2, 0.45]} />
      </mesh>
      <mesh position={[0, 3.55, -3.2]} material={mats.concreteDark}>
        <boxGeometry args={[5.4, 1.35, 0.45]} />
      </mesh>

      {/* Left & Right heavy sliding blast door leaves */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * leafOffset, 1.48, -2.96]}>
          <mesh material={mats.blastDoor} castShadow receiveShadow>
            <boxGeometry args={[1.42, 2.94, 0.24]} />
          </mesh>
          <mesh position={[0, 0, 0.13]} material={mats.steelRib}>
            <boxGeometry args={[1.12, 0.22, 0.05]} />
          </mesh>
          <mesh position={[-side * 0.62, 0, 0.13]} material={mats.hazard}>
            <boxGeometry args={[0.14, 2.7, 0.04]} />
          </mesh>
        </group>
      ))}

      {/* Blazing warm amber-orange bunker doorway light portal behind closing blast doors (ep01 scroll-stopper!) */}
      <mesh position={[0, 1.52, -3.55]} material={mats.orangePortal} layers={NOINK}>
        <planeGeometry args={[2.8, 3.2]} />
      </mesh>
      <sprite
        position={[0, 1.55, -2.65]}
        scale={[4.2 * Math.max(0.15, doorOpen + 0.15), 4.2 * Math.max(0.15, doorOpen + 0.15), 1]}
        material={mats.orangeGlow}
        layers={NOINK}
      />

      {/* Glowing BUNKER 07 sign above blast door (toneMapped={false} for electric neon clarity!) */}
      <mesh position={[0, 3.38, -2.92]}>
        <planeGeometry args={[2.05, 0.52]} />
        <meshBasicMaterial map={screens.doorSign.tex} toneMapped={false} />
      </mesh>
      {/* Door lock beacons */}
      <mesh position={[-1.25, 3.38, -2.90]} material={alarmOn ? mats.redBeaconOn : mats.greenLed}>
        <sphereGeometry args={[0.10, 14, 14]} />
      </mesh>
      <mesh position={[1.25, 3.38, -2.90]} material={alarmOn ? mats.redBeaconOn : mats.greenLed}>
        <sphereGeometry args={[0.10, 14, 14]} />
      </mesh>
    </group>
  );
};

/** WORLD 2: Vaulted Bunker Hall with Giant LED Board + Chekhov High Observation Window + Admin Terminal */
export const BunkerHallSet: React.FC<{
  visible: boolean;
  mats: ReturnType<typeof useBunkerMaterials>["mats"];
  screens: Ep09Screens;
  alarmOn: boolean;
  windowSilhouetteAlpha: number; // Subtle Chekhov white-coat glint behind dark upper window!
  doorLocked: boolean;
}> = ({ visible, mats, screens, alarmOn, windowSilhouetteAlpha, doorLocked }) => {
  return (
    <group visible={visible}>
      {/* Wide concrete hall floor */}
      <mesh position={[0, -0.04, -1.0]} material={mats.concreteFloor} receiveShadow>
        <boxGeometry args={[9.2, 0.08, 12.6]} />
      </mesh>
      {/* Back wall (z = -6.25) with true architectural CUTOUT opening for the high 3D Observation Room (y: 4.56..5.80, x: -2.35..+2.35)! */}
      <mesh position={[0, 2.28, -6.25]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[9.4, 4.56, 0.35]} />
      </mesh>
      <mesh position={[0, 6.26, -6.25]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[9.4, 0.92, 0.35]} />
      </mesh>
      <mesh position={[-3.52, 5.18, -6.25]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[2.36, 1.32, 0.35]} />
      </mesh>
      <mesh position={[3.52, 5.18, -6.25]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[2.36, 1.32, 0.35]} />
      </mesh>
      {/* Left & right bunker walls */}
      <mesh position={[-4.55, 3.3, -1.0]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[0.35, 6.8, 12.8]} />
      </mesh>
      <mesh position={[4.55, 3.3, -1.0]} material={mats.concreteWall} receiveShadow>
        <boxGeometry args={[0.35, 6.8, 12.8]} />
      </mesh>
      {/* Front bulkhead wall behind camera / airlock entrance (z = +5.1) */}
      <mesh position={[0, 3.3, 5.1]} material={mats.concreteDark} receiveShadow>
        <boxGeometry args={[9.4, 6.8, 0.35]} />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, 6.6, -1.0]} material={mats.concreteDark}>
        <boxGeometry args={[9.6, 0.3, 12.8]} />
      </mesh>

      {/* Architectural steel concrete pilasters & vaulted ceiling ribs */}
      {[-4.6, -2.0, 0.6, 3.2].map((rz, idx) => (
        <group key={idx} position={[0, 0, rz]}>
          <mesh position={[-4.25, 3.2, 0]} material={mats.steelRib} castShadow receiveShadow>
            <boxGeometry args={[0.38, 6.4, 0.38]} />
          </mesh>
          <mesh position={[4.25, 3.2, 0]} material={mats.steelRib} castShadow receiveShadow>
            <boxGeometry args={[0.38, 6.4, 0.38]} />
          </mesh>
          <mesh position={[0, 6.28, 0]} material={mats.steelRib}>
            <boxGeometry args={[8.9, 0.36, 0.36]} />
          </mesh>
          {/* Ceiling light bars */}
          <mesh position={[-1.8, 6.06, 0]} material={alarmOn ? mats.redBeaconOn : mats.ceilingStrip}>
            <boxGeometry args={[1.65, 0.08, 0.16]} />
          </mesh>
          <mesh position={[1.8, 6.06, 0]} material={alarmOn ? mats.redBeaconOn : mats.ceilingStrip}>
            <boxGeometry args={[1.65, 0.08, 0.16]} />
          </mesh>
        </group>
      ))}

      {/* === GIANT OVERHEAD DIEGETIC LED BOARD ("50 -> 51" / "49 -> 50") === */}
      <group position={[0, 3.18, -5.92]}>
        <mesh position={[0, 0, -0.08]} material={mats.darkTrim} castShadow>
          <boxGeometry args={[4.45, 2.28, 0.18]} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[4.16, 2.08]} />
          <meshBasicMaterial map={screens.mainBoard.tex} toneMapped={false} />
        </mesh>
        {/* Flanking crimson alarm beacons */}
        <mesh position={[-2.42, 0.72, 0.05]} material={alarmOn ? mats.redBeaconOn : mats.redBeaconOff}>
          <cylinderGeometry args={[0.14, 0.16, 0.24, 16]} />
        </mesh>
        <mesh position={[2.42, 0.72, 0.05]} material={alarmOn ? mats.redBeaconOn : mats.redBeaconOff}>
          <cylinderGeometry args={[0.14, 0.16, 0.24, 16]} />
        </mesh>
      </group>

      {/* === CHEKHOV CLUE: REAL 3D RECESSED OBSERVATION GALLERY ROOM ("SEKTOR 51 · LEITSTELLE") === */}
      <group position={[0, 5.18, -5.92]}>
        {/* Recessed 3D control-room chamber extending 2.2m behind the smoked glass! */}
        <mesh position={[0, 0, -2.25]} material={mats.obsRoomWall}>
          <boxGeometry args={[4.85, 1.48, 0.14]} />
        </mesh>
        <mesh position={[0, -0.66, -1.12]} material={mats.obsRoomDesk}>
          <boxGeometry args={[4.85, 0.16, 2.25]} />
        </mesh>
        <mesh position={[0, 0.68, -1.12]} material={mats.obsRoomWall}>
          <boxGeometry args={[4.85, 0.14, 2.25]} />
        </mesh>
        <mesh position={[-2.38, 0, -1.12]} material={mats.obsRoomWall}>
          <boxGeometry args={[0.14, 1.48, 2.25]} />
        </mesh>
        <mesh position={[2.38, 0, -1.12]} material={mats.obsRoomWall}>
          <boxGeometry args={[0.14, 1.48, 2.25]} />
        </mesh>
        {/* Recessed clinical ceiling light strip illuminating the secret room! */}
        <mesh position={[0, 0.58, -1.15]} material={mats.ceilingStrip}>
          <boxGeometry args={[3.4, 0.05, 0.24]} />
        </mesh>
        {/* Interior observation desk & 3 glowing blue surveillance monitors inside the room */}
        <mesh position={[0, -0.34, -0.78]} material={mats.obsRoomDesk}>
          <boxGeometry args={[3.6, 0.44, 0.56]} />
        </mesh>
        {[-1.05, 0.0, 1.05].map((mx, i) => (
          <group key={i} position={[mx, -0.02, -0.82]} rotation={[0.08, mx * -0.18, 0]}>
            <mesh material={mats.darkTrim}>
              <boxGeometry args={[0.72, 0.42, 0.06]} />
            </mesh>
            <mesh position={[0, 0, 0.036]} material={mats.obsScreenGlow}>
              <planeGeometry args={[0.64, 0.34]} />
            </mesh>
          </group>
        ))}
        {/* Featureless single-tone off-white silhouettes masked directly from drawModernChar (exact character form!) */}
        <mesh
          position={[0.68, -0.02, -1.42]}
          layers={NOINK}
        >
          <planeGeometry args={[1.05, 1.22]} />
          <meshBasicMaterial
            map={mats.whiteCoatGhost.map}
            transparent
            opacity={Math.max(0.36, windowSilhouetteAlpha + 0.30)}
            depthWrite={false}
          />
        </mesh>
        <mesh
          position={[-0.84, -0.04, -1.52]}
          layers={NOINK}
        >
          <planeGeometry args={[1.02, 1.18]} />
          <meshBasicMaterial
            map={mats.whiteCoatGhost2.map}
            transparent
            opacity={Math.max(0.30, windowSilhouetteAlpha + 0.24)}
            depthWrite={false}
          />
        </mesh>

        {/* Heavy outer steel window frame & protruding sill */}
        <mesh position={[0, -0.62, 0.06]} material={mats.steelRib}>
          <boxGeometry args={[5.05, 0.14, 0.32]} />
        </mesh>
        <mesh position={[0, 0.62, 0.06]} material={mats.steelRib}>
          <boxGeometry args={[5.05, 0.14, 0.32]} />
        </mesh>
        <mesh position={[-2.45, 0, 0.06]} material={mats.steelRib}>
          <boxGeometry args={[0.16, 1.38, 0.32]} />
        </mesh>
        <mesh position={[2.45, 0, 0.06]} material={mats.steelRib}>
          <boxGeometry args={[0.16, 1.38, 0.32]} />
        </mesh>

        {/* Semi-transparent smoked observation glass + diagonal glass specular reflection bands */}
        <mesh position={[0, 0, 0.06]} material={mats.tintedGlass}>
          <planeGeometry args={[4.74, 1.12]} />
        </mesh>
        <mesh position={[-1.15, 0.02, 0.075]} rotation={[0, 0, -0.45]} material={mats.glassGlare}>
          <planeGeometry args={[0.28, 1.45]} />
        </mesh>
        <mesh position={[0.95, 0.02, 0.075]} rotation={[0, 0, -0.45]} material={mats.glassGlare}>
          <planeGeometry args={[0.18, 1.45]} />
        </mesh>
        {/* Crisp vertical steel window mullions */}
        {[-1.55, 0, 1.55].map((mx, i) => (
          <mesh key={i} position={[mx, 0, 0.09]} material={mats.darkTrim}>
            <boxGeometry args={[0.08, 1.14, 0.08]} />
          </mesh>
        ))}
        {/* Tiny glowing green REC LED inside corner of observation window */}
        <mesh position={[2.16, 0.40, 0.12]} material={mats.greenLed}>
          <sphereGeometry args={[0.06, 12, 12]} />
        </mesh>
        {/* Plaque directly below observation window */}
        <mesh position={[0, -0.82, 0.10]}>
          <planeGeometry args={[2.35, 0.36]} />
          <meshBasicMaterial map={screens.windowPlaque.tex} />
        </mesh>
      </group>

      {/* === LEFT WALL: BIOMETRIC SCAN STATUS BOARD (Act 2 — centered cleanly between pilasters at z=-2.0 and z=+0.6!) === */}
      <group position={[-4.34, 2.35, -0.75]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.05]} material={mats.darkTrim}>
          <boxGeometry args={[2.15, 1.48, 0.12]} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.98, 1.32]} />
          <meshBasicMaterial map={screens.scanBoard.tex} toneMapped={false} />
        </mesh>
      </group>

      {/* === RIGHT SIDE: COMMANDER ADMIN TERMINAL DESK (Act 3 "ZUGRIFF VERWEIGERT") === */}
      <group position={[3.25, 0, -2.15]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.52, 0]} material={mats.steelRib} castShadow receiveShadow>
          <boxGeometry args={[1.55, 1.04, 0.72]} />
        </mesh>
        <mesh position={[0, 1.07, 0]} material={mats.darkTrim} castShadow>
          <boxGeometry args={[1.65, 0.08, 0.80]} />
        </mesh>
        {/* Backlit terminal monitor angled toward Commander */}
        <group position={[0, 1.56, -0.14]} rotation={[-0.14, 0, 0]}>
          <mesh position={[0, 0, -0.05]} material={mats.darkTrim} castShadow>
            <boxGeometry args={[1.18, 0.82, 0.10]} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.08, 0.72]} />
            <meshBasicMaterial map={screens.terminal.tex} toneMapped={false} />
          </mesh>
        </group>
        {/* Keyboard slab */}
        <mesh position={[0, 1.13, 0.18]} rotation={[0.12, 0, 0]} material={mats.concreteDark}>
          <boxGeometry args={[0.72, 0.04, 0.24]} />
        </mesh>
      </group>

      {/* === FRONT BULKHEAD BLAST DOOR + HEAVY LOCK BOLTS & INDICATOR (Act 2 Commander Lock) === */}
      <group position={[0, 1.55, 4.86]}>
        <mesh material={mats.blastDoor} receiveShadow>
          <boxGeometry args={[2.8, 3.1, 0.22]} />
        </mesh>
        {/* Center seam + twin heavy hazard-striped hydraulic lock bars */}
        <mesh position={[0, 0, -0.12]} material={mats.darkTrim}>
          <boxGeometry args={[0.08, 3.0, 0.06]} />
        </mesh>
        <mesh position={[0, 0.45, -0.14]} material={mats.steelRib}>
          <boxGeometry args={[2.55, 0.24, 0.10]} />
        </mesh>
        <mesh position={[0, -0.35, -0.14]} material={mats.steelRib}>
          <boxGeometry args={[2.55, 0.24, 0.10]} />
        </mesh>
        <mesh position={[-1.12, 0.05, -0.13]} material={mats.hazard}>
          <boxGeometry args={[0.20, 2.65, 0.06]} />
        </mesh>
        <mesh position={[1.12, 0.05, -0.13]} material={mats.hazard}>
          <boxGeometry args={[0.20, 2.65, 0.06]} />
        </mesh>
        {/* Lock status light strip & flanking beacons */}
        <mesh
          position={[0, 1.25, -0.14]}
          material={doorLocked ? mats.redBeaconOn : mats.greenLed}
        >
          <boxGeometry args={[1.65, 0.22, 0.08]} />
        </mesh>
        <mesh position={[-1.08, 1.25, -0.14]} material={doorLocked ? mats.redBeaconOn : mats.greenLed}>
          <sphereGeometry args={[0.11, 14, 14]} />
        </mesh>
        <mesh position={[1.08, 1.25, -0.14]} material={doorLocked ? mats.redBeaconOn : mats.greenLed}>
          <sphereGeometry args={[0.11, 14, 14]} />
        </mesh>
      </group>
    </group>
  );
};

/** WORLD 3: Biometric Airlock Chamber (Inner Glass to Crowd + Oxygen Board + Outer Sliding Exit Door) */
export const AirlockSet: React.FC<{
  visible: boolean;
  mats: ReturnType<typeof useBunkerMaterials>["mats"];
  screens: Ep09Screens;
  outerDoorOpen: number; // 0 = closed, 1 = wide open to golden daylight!
}> = ({ visible, mats, screens, outerDoorOpen }) => {
  const leafOff = 0.72 + outerDoorOpen * 0.88;
  return (
    <group visible={visible}>
      {/* Floor & hazard stripes */}
      <mesh position={[0, -0.04, 0]} material={mats.concreteFloor} receiveShadow>
        <boxGeometry args={[4.0, 0.08, 4.4]} />
      </mesh>
      <mesh position={[0, 0.005, -1.55]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hazard}>
        <planeGeometry args={[3.2, 0.42]} />
      </mesh>
      {/* Side steel walls & low claustrophobic ceiling */}
      <mesh position={[-1.95, 1.75, 0]} material={mats.concreteDark} receiveShadow>
        <boxGeometry args={[0.25, 3.5, 4.6]} />
      </mesh>
      <mesh position={[1.95, 1.75, 0]} material={mats.concreteDark} receiveShadow>
        <boxGeometry args={[0.25, 3.5, 4.6]} />
      </mesh>
      <mesh position={[0, 3.45, 0]} material={mats.steelRib}>
        <boxGeometry args={[4.2, 0.25, 4.6]} />
      </mesh>
      <mesh position={[0, 3.28, 0]} material={mats.redBeaconOn}>
        <boxGeometry args={[1.4, 0.08, 0.14]} />
      </mesh>

      {/* Inner glass bulkhead frame (z = +1.72 — looking back at the cold crowd!) */}
      <group position={[0, 1.65, 1.72]}>
        <mesh position={[0, -1.15, 0]} material={mats.steelRib}>
          <boxGeometry args={[3.8, 1.0, 0.22]} />
        </mesh>
        <mesh position={[0, 1.35, 0]} material={mats.steelRib}>
          <boxGeometry args={[3.8, 0.7, 0.22]} />
        </mesh>
        <mesh position={[-1.52, 0.15, 0]} material={mats.steelRib}>
          <boxGeometry args={[0.76, 1.75, 0.22]} />
        </mesh>
        <mesh position={[1.52, 0.15, 0]} material={mats.steelRib}>
          <boxGeometry args={[0.76, 1.75, 0.22]} />
        </mesh>
        {/* Reinforced glass pane + subtle diagonal glare streaks (NOINK so zero hard outline!) */}
        <mesh position={[0, 0.18, 0]} material={mats.clearGlass} layers={NOINK}>
          <planeGeometry args={[2.32, 1.68]} />
        </mesh>
        <mesh position={[-0.65, 0.22, -0.02]} rotation={[0, 0, -0.45]} material={mats.glassGlare} layers={NOINK}>
          <planeGeometry args={[0.24, 1.95]} />
        </mesh>
        <mesh position={[0.55, 0.14, -0.02]} rotation={[0, 0, -0.45]} material={mats.glassGlare} layers={NOINK}>
          <planeGeometry args={[0.14, 1.95]} />
        </mesh>
      </group>

      {/* Right wall: SAUERSTOFFSTOPP Countdown Panel (toneMapped={false} for bright neon clarity!) */}
      <group position={[1.79, 1.85, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.04]} material={mats.darkTrim}>
          <boxGeometry args={[1.48, 0.78, 0.10]} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.38, 0.69]} />
          <meshBasicMaterial map={screens.oxygenBoard.tex} toneMapped={false} />
        </mesh>
      </group>

      {/* Heavy outer bulkhead surround jambs & lintel so parting steel doors stay framed in 9:16! */}
      <mesh position={[-1.58, 1.72, -1.72]} material={mats.steelRib}>
        <boxGeometry args={[0.68, 3.45, 0.28]} />
      </mesh>
      <mesh position={[1.58, 1.72, -1.72]} material={mats.steelRib}>
        <boxGeometry args={[0.68, 3.45, 0.28]} />
      </mesh>
      <mesh position={[0, 3.12, -1.72]} material={mats.steelRib}>
        <boxGeometry args={[3.85, 0.62, 0.28]} />
      </mesh>

      {/* Outer heavy sliding steel door (z = -1.85 -> opens onto blinding golden sun!) */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * leafOff, 1.55, -1.85]}>
          <mesh material={mats.blastDoor} castShadow receiveShadow>
            <boxGeometry args={[1.42, 3.1, 0.24]} />
          </mesh>
          <mesh position={[-side * 0.60, 0, 0.13]} material={mats.hazard}>
            <boxGeometry args={[0.14, 2.8, 0.04]} />
          </mesh>
        </group>
      ))}

      {/* Blinding warm golden sky portal directly behind outer door seam */}
      <mesh position={[0, 1.65, -2.35]} material={mats.sunGlow}>
        <planeGeometry args={[4.4, 3.6]} />
      </mesh>
    </group>
  );
};

/** WORLD 4: Rich Sunlit European City Boulevard + Warm Timber Research Institute + Lush Trees + Detailed Cars */
export const SunlitStreetSet: React.FC<{
  visible: boolean;
  mats: ReturnType<typeof useBunkerMaterials>["mats"];
  t: number;
}> = ({ visible, mats, t }) => {
  // Deterministic calm cruising 3D cars along both lanes of the sunlit boulevard (timed so cream & blue cars cruise cleanly across a5_street_wide!)
  const car1X = ((t * 3.1 + 10.5) % 26) - 13;
  const car2X = 13 - ((t * 2.8 + 19.5) % 26);
  const car3X = ((t * 2.9 + 18.2) % 26) - 13;

  return (
    <group visible={visible}>
      {/* === LUMINOUS PAINTERLY SKY BACKDROP + GLOWING SUN HALO + SOFT FEATHERED CLOUDS (ALL NOINK!) === */}
      <mesh position={[0, 18.5, 22.0]} material={mats.skyGrad} layers={NOINK}>
        <planeGeometry args={[84, 48]} />
      </mesh>
      <mesh position={[0, 18.5, -22.0]} rotation={[0, Math.PI, 0]} material={mats.skyGrad} layers={NOINK}>
        <planeGeometry args={[84, 48]} />
      </mesh>
      {/* Glowing Morning Sun Orb + Big Soft Golden Additive Halo */}
      <mesh position={[3.2, 12.4, 17.5]} material={mats.sunGlow} layers={NOINK}>
        <sphereGeometry args={[1.45, 24, 24]} />
      </mesh>
      <sprite position={[3.2, 12.4, 17.1]} scale={[11.5, 11.5, 1]} material={mats.sunHalo} layers={NOINK} />
      {/* Soft feathered painterly cumulus cloud ribbons (NOINK — zero ugly black outlines!) */}
      {[
        { x: -6.5, y: 10.6, z: 17.2, sx: 6.4, sy: 3.1, sp: 0.14 },
        { x: -0.6, y: 12.0, z: 18.0, sx: 7.8, sy: 3.6, sp: 0.10 },
        { x: 6.8, y: 9.8, z: 16.5, sx: 6.0, sy: 2.8, sp: 0.16 },
        { x: -3.2, y: 11.2, z: -16.5, sx: 7.4, sy: 3.4, sp: 0.11 },
        { x: 4.6, y: 10.2, z: -15.8, sx: 6.2, sy: 2.9, sp: 0.13 },
      ].map((cl, idx) => (
        <mesh
          key={idx}
          position={[cl.x + Math.sin(t * cl.sp + idx * 1.4) * 0.85, cl.y, cl.z]}
          rotation={[0, cl.z < 0 ? 0 : Math.PI, 0]}
          material={mats.cloudSprite}
          layers={NOINK}
        >
          <planeGeometry args={[cl.sx, cl.sy]} />
        </mesh>
      ))}

      {/* === TEXTURED MID-SLATE ASPHALT BOULEVARD + ZEBRA CROSSWALK + TILED SIDEWALKS & GRANITE CURBS === */}
      <mesh position={[0, -0.05, 3.0]} material={mats.asphalt} receiveShadow>
        <boxGeometry args={[36, 0.1, 7.6]} />
      </mesh>
      {/* Crisp white dashed center road markings */}
      {[-11, -7.5, -4, 3.8, 7.3, 10.8].map((dx, i) => (
        <mesh key={i} position={[dx, 0.012, 3.0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <planeGeometry args={[1.7, 0.16]} />
          <meshBasicMaterial color="#f5f5f0" />
        </mesh>
      ))}
      {/* Crisp painted European pedestrian crosswalk near center-left */}
      {[-0.6, 0.4, 1.4, 2.4, 3.4, 4.4, 5.4].map((cz, ci) => (
        <mesh key={ci} position={[-1.4, 0.014, cz + 0.1]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK}>
          <planeGeometry args={[2.1, 0.46]} />
          <meshBasicMaterial color="#f2f1ea" />
        </mesh>
      ))}
      {/* Front tiled concrete sidewalk + raised granite curbstone */}
      <mesh position={[0, 0.04, -2.15]} material={mats.sidewalk} receiveShadow>
        <boxGeometry args={[34, 0.16, 3.1]} />
      </mesh>
      <mesh position={[0, 0.06, -0.62]} material={mats.curbStone} receiveShadow>
        <boxGeometry args={[34, 0.20, 0.22]} />
      </mesh>
      {/* Far tiled sidewalk + curbstone */}
      <mesh position={[0, 0.04, 8.25]} material={mats.sidewalk} receiveShadow>
        <boxGeometry args={[34, 0.16, 3.2]} />
      </mesh>
      <mesh position={[0, 0.06, 6.68]} material={mats.curbStone} receiveShadow>
        <boxGeometry args={[34, 0.20, 0.22]} />
      </mesh>

      {/* === HERO'S "BUNKER" RESEARCH INSTITUTE FACADE (z = -3.65 · WARM TIMBER + MODERN GLASS OFFICE + DARK OBS WINDOW!) === */}
      <group position={[0, 0, -3.65]}>
        {/* Ground floor warm vertical architectural wood cladding */}
        <mesh position={[0, 1.75, 0]} material={mats.woodClad} castShadow receiveShadow>
          <boxGeometry args={[12.8, 3.5, 2.2]} />
        </mesh>
        {/* Crisp architectural dark steel belt cornice separating ground timber & upper office floors */}
        <mesh position={[0, 3.56, 0.16]} material={mats.steelRib} castShadow>
          <boxGeometry args={[13.1, 0.22, 2.45]} />
        </mesh>
        {/* Upper multi-story sunlit office building wings flanking the recessed dark observation gallery */}
        <mesh position={[-4.55, 6.25, 0]} material={mats.officeWarm} castShadow receiveShadow>
          <boxGeometry args={[3.7, 5.2, 2.2]} />
        </mesh>
        <mesh position={[4.55, 6.25, 0]} material={mats.officeWarm} castShadow receiveShadow>
          <boxGeometry args={[3.7, 5.2, 2.2]} />
        </mesh>
        <mesh position={[0, 7.65, 0]} material={mats.officeWarm} castShadow receiveShadow>
          <boxGeometry args={[5.5, 2.4, 2.2]} />
        </mesh>
        {/* Roof parapet coping */}
        <mesh position={[0, 8.95, 0.05]} material={mats.curbStone}>
          <boxGeometry args={[13.2, 0.24, 2.4]} />
        </mesh>

        {/* Recessed Institute Exit Doorway + Open Heavy Steel Door Leaf (ajar onto sidewalk!) */}
        <mesh position={[0, 1.42, 1.08]} material={mats.steelRib}>
          <boxGeometry args={[1.95, 2.84, 0.18]} />
        </mesh>
        <mesh position={[0, 1.38, 1.18]} material={mats.concreteDark}>
          <boxGeometry args={[1.62, 2.66, 0.08]} />
        </mesh>
        {/* Heavy dark steel door leaf swung outward on left hinge */}
        <mesh position={[-0.96, 1.38, 1.62]} rotation={[0, 0.58, 0]} material={mats.blastDoor} castShadow>
          <boxGeometry args={[0.10, 2.62, 1.18]} />
        </mesh>
        {/* Small brushed-steel exterior door canopy */}
        <mesh position={[0, 2.95, 1.48]} material={mats.steelRib} castShadow>
          <boxGeometry args={[2.35, 0.12, 0.78]} />
        </mesh>
        {/* Crisp Brushed-Aluminum Institute Sign right beside the doorway! */}
        <mesh position={[-1.85, 1.72, 1.14]} material={mats.instituteSign} layers={NOINK}>
          <planeGeometry args={[1.28, 0.70]} />
        </mesh>

        {/* === GIANT RECESSED DARK TINTED OBSERVATION LAB WINDOW ABOVE (CHEKHOV VISUAL BRIDGE!) === */}
        <group position={[0, 5.05, 1.05]}>
          {/* Dark interior recessed room behind tinted glass + subtle silhouettes of the 2 scientists */}
          <mesh position={[0, 0, -0.75]} material={mats.concreteDark}>
            <boxGeometry args={[5.4, 2.65, 0.14]} />
          </mesh>
          <mesh position={[-0.85, -0.15, -0.45]} layers={NOINK}>
            <planeGeometry args={[1.15, 1.35]} />
            <meshBasicMaterial map={mats.whiteCoatGhost.map} transparent opacity={0.28} depthWrite={false} />
          </mesh>
          <mesh position={[0.92, -0.18, -0.42]} layers={NOINK}>
            <planeGeometry args={[1.12, 1.32]} />
            <meshBasicMaterial map={mats.whiteCoatGhost2.map} transparent opacity={0.25} depthWrite={false} />
          </mesh>
          {/* Heavy dark architectural outer frame & deep sill */}
          <mesh position={[0, -1.32, 0.12]} material={mats.darkTrim}>
            <boxGeometry args={[5.75, 0.18, 0.34]} />
          </mesh>
          <mesh position={[0, 1.32, 0.12]} material={mats.darkTrim}>
            <boxGeometry args={[5.75, 0.18, 0.34]} />
          </mesh>
          <mesh position={[-2.78, 0, 0.12]} material={mats.darkTrim}>
            <boxGeometry args={[0.18, 2.82, 0.34]} />
          </mesh>
          <mesh position={[2.78, 0, 0.12]} material={mats.darkTrim}>
            <boxGeometry args={[0.18, 2.82, 0.34]} />
          </mesh>
          {/* Smoked dark glass + diagonal sky-glint streaks (NOINK) + crisp architectural mullions */}
          <mesh position={[0, 0, 0.08]} material={mats.tintedGlass} layers={NOINK}>
            <planeGeometry args={[5.42, 2.48]} />
          </mesh>
          <mesh position={[-1.25, 0.05, 0.10]} rotation={[0, 0, -0.42]} material={mats.glassGlare} layers={NOINK}>
            <planeGeometry args={[0.36, 2.95]} />
          </mesh>
          <mesh position={[1.10, -0.05, 0.10]} rotation={[0, 0, -0.42]} material={mats.glassGlare} layers={NOINK}>
            <planeGeometry args={[0.20, 2.95]} />
          </mesh>
          {[-1.78, 0, 1.78].map((mx, i) => (
            <mesh key={i} position={[mx, 0, 0.12]} material={mats.darkTrim}>
              <boxGeometry args={[0.10, 2.54, 0.10]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* === SUNLIT EUROPEAN TOWN-BUILDINGS ACROSS THE BOULEVARD (WARM FACADES, WINDOWS, CORNICES & SHOP AWNINGS!) === */}
      {[
        { x: -7.4, w: 6.2, h: 5.4, z: 12.0, mat: mats.euroTerra, awning: mats.awningBlue },
        { x: -0.8, w: 6.0, h: 6.2, z: 12.2, mat: mats.euroCream, awning: mats.awningRed },
        { x: 5.8, w: 6.2, h: 5.0, z: 11.9, mat: mats.officeWarm, awning: mats.awningBlue },
      ].map((b, bi) => (
        <group key={bi} position={[b.x, 0, b.z]}>
          {/* Main architectural facade with crisp window grid texture */}
          <mesh position={[0, b.h / 2, 0]} material={b.mat} receiveShadow>
            <boxGeometry args={[b.w, b.h, 3.2]} />
          </mesh>
          {/* Molded stone roof cornice */}
          <mesh position={[0, b.h + 0.14, -0.08]} material={mats.curbStone}>
            <boxGeometry args={[b.w + 0.28, 0.28, 3.45]} />
          </mesh>
          {/* Ground-floor dark shopfront recess + cozy angled canvas shop awning */}
          <mesh position={[0, 1.05, -1.62]} material={mats.carGlass}>
            <planeGeometry args={[b.w * 0.72, 1.75]} />
          </mesh>
          <mesh position={[0, 2.08, -1.92]} rotation={[0.42, 0, 0]} material={b.awning} castShadow>
            <boxGeometry args={[b.w * 0.78, 0.10, 0.85]} />
          </mesh>
        </group>
      ))}

      {/* === LUSH MULTI-CLUSTER PAINTERLY STREET TREES (SUNLIT CROWN + MID EMERALD + SHADOW BASE + IRON GRATE!) === */}
      {[
        { x: -4.25, z: -1.65, sc: 1.05 },
        { x: 3.45, z: -1.65, sc: 1.0 },
        { x: -5.4, z: 7.7, sc: 1.12 },
        { x: 1.2, z: 7.7, sc: 0.96 },
        { x: 7.0, z: 7.7, sc: 1.08 },
      ].map((tr, i) => (
        <group key={i} position={[tr.x, 0.12, tr.z]} scale={tr.sc}>
          {/* Iron sidewalk tree grate */}
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.darkTrim}>
            <planeGeometry args={[1.05, 1.05]} />
          </mesh>
          {/* Tapered warm bark trunk + fork branches */}
          <mesh position={[0, 0.95, 0]} material={mats.trunk} castShadow>
            <cylinderGeometry args={[0.11, 0.18, 1.9, 10]} />
          </mesh>
          <mesh position={[-0.22, 1.65, 0.05]} rotation={[0, 0, 0.45]} material={mats.trunk}>
            <cylinderGeometry args={[0.05, 0.09, 0.75, 8]} />
          </mesh>
          <mesh position={[0.20, 1.72, -0.05]} rotation={[0, 0, -0.42]} material={mats.trunk}>
            <cylinderGeometry args={[0.05, 0.09, 0.7, 8]} />
          </mesh>
          {/* 4-cluster layered painterly foliage canopy (deep shadow base -> mid emerald -> sunlit golden-green crown!) */}
          <mesh position={[0, 2.05, 0]} material={mats.foliageDark} castShadow>
            <dodecahedronGeometry args={[0.88, 1]} />
          </mesh>
          <mesh position={[-0.52, 2.28, 0.22]} material={mats.foliage} castShadow>
            <dodecahedronGeometry args={[0.72, 1]} />
          </mesh>
          <mesh position={[0.48, 2.34, -0.18]} material={mats.foliage} castShadow>
            <dodecahedronGeometry args={[0.76, 1]} />
          </mesh>
          <mesh position={[0.08, 2.74, 0.12]} material={mats.foliageLight} castShadow>
            <dodecahedronGeometry args={[0.68, 1]} />
          </mesh>
        </group>
      ))}

      {/* === STREET FURNITURE: ARCHITECTURAL STREETLAMPS, WOODEN BENCH, BOLLARDS & PARK HEDGES === */}
      {[
        { x: -2.4, z: -0.92, dir: 1 },
        { x: 4.9, z: -0.92, dir: 1 },
        { x: -2.2, z: 7.05, dir: -1 },
        { x: 4.6, z: 7.05, dir: -1 },
      ].map((lp, li) => (
        <group key={li} position={[lp.x, 0.12, lp.z]}>
          <mesh position={[0, 0.22, 0]} material={mats.darkTrim}>
            <cylinderGeometry args={[0.09, 0.12, 0.44, 10]} />
          </mesh>
          <mesh position={[0, 2.15, 0]} material={mats.steelRib} castShadow>
            <cylinderGeometry args={[0.045, 0.065, 3.8, 10]} />
          </mesh>
          <mesh position={[0, 4.02, lp.dir * 0.36]} rotation={[lp.dir * 0.12, 0, 0]} material={mats.steelRib}>
            <boxGeometry args={[0.08, 0.08, 0.82]} />
          </mesh>
          <mesh position={[0, 3.94, lp.dir * 0.68]} material={mats.sunGlow}>
            <boxGeometry args={[0.24, 0.10, 0.34]} />
          </mesh>
        </group>
      ))}

      {/* Cozy wooden slat sidewalk bench near Institute right wing */}
      <group position={[2.15, 0.12, -2.25]}>
        <mesh position={[-0.58, 0.26, 0]} material={mats.darkTrim} castShadow>
          <boxGeometry args={[0.08, 0.52, 0.52]} />
        </mesh>
        <mesh position={[0.58, 0.26, 0]} material={mats.darkTrim} castShadow>
          <boxGeometry args={[0.08, 0.52, 0.52]} />
        </mesh>
        <mesh position={[0, 0.44, 0.02]} material={mats.deskWood} castShadow>
          <boxGeometry args={[1.42, 0.08, 0.48]} />
        </mesh>
        <mesh position={[0, 0.78, -0.20]} rotation={[-0.18, 0, 0]} material={mats.deskWood} castShadow>
          <boxGeometry args={[1.42, 0.42, 0.07]} />
        </mesh>
      </group>

      {/* Brushed steel sidewalk bollards & manicured green park hedges along far sidewalk */}
      {[-3.2, -0.95, 1.35, 3.1].map((bx, bi) => (
        <mesh key={bi} position={[bx, 0.48, -0.78]} material={mats.steelRib} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.72, 10]} />
        </mesh>
      ))}
      {[-3.2, 3.8].map((hx, hi) => (
        <mesh key={hi} position={[hx, 0.52, 9.05]} material={mats.foliage} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.78, 0.72]} />
        </mesh>
      ))}

      {/* === SLEEK MULTI-PART STYLIZED 3D CARS CRUISING ALONG BOTH LANES === */}
      {[
        { x: car1X, z: 1.55, mat: mats.carRed, dir: 1 },
        { x: car2X, z: 4.45, mat: mats.carBlue, dir: -1 },
        { x: car3X, z: 1.55, mat: mats.carCream, dir: 1 },
      ].map((car, i) => (
        <group key={i} position={[car.x, 0.36, car.z]} rotation={[0, car.dir > 0 ? 0 : Math.PI, 0]}>
          {/* Main lower contoured body */}
          <mesh position={[0, 0.24, 0]} material={car.mat} castShadow receiveShadow>
            <boxGeometry args={[2.85, 0.62, 1.32]} />
          </mesh>
          {/* Tapered upper cabin & roof */}
          <mesh position={[-0.14, 0.74, 0]} material={car.mat} castShadow>
            <boxGeometry args={[1.56, 0.48, 1.18]} />
          </mesh>
          {/* Front & rear tinted windshields + side glass windows */}
          <mesh position={[0.66, 0.73, 0]} rotation={[0, 0, -0.26]} material={mats.carGlass}>
            <boxGeometry args={[0.08, 0.42, 1.10]} />
          </mesh>
          <mesh position={[-0.92, 0.73, 0]} rotation={[0, 0, 0.22]} material={mats.carGlass}>
            <boxGeometry args={[0.08, 0.40, 1.10]} />
          </mesh>
          <mesh position={[-0.14, 0.74, 0.60]} material={mats.carGlass}>
            <boxGeometry args={[1.34, 0.34, 0.04]} />
          </mesh>
          <mesh position={[-0.14, 0.74, -0.60]} material={mats.carGlass}>
            <boxGeometry args={[1.34, 0.34, 0.04]} />
          </mesh>
          {/* Front & rear chrome bumpers + glowing headlights & crimson taillights */}
          <mesh position={[1.45, 0.08, 0]} material={mats.chrome}>
            <boxGeometry args={[0.10, 0.14, 1.34]} />
          </mesh>
          <mesh position={[-1.45, 0.08, 0]} material={mats.chrome}>
            <boxGeometry args={[0.10, 0.14, 1.34]} />
          </mesh>
          {[-0.44, 0.44].map((lz, li) => (
            <React.Fragment key={li}>
              <mesh position={[1.44, 0.32, lz]} material={mats.headlight}>
                <boxGeometry args={[0.06, 0.14, 0.22]} />
              </mesh>
              <mesh position={[-1.44, 0.32, lz]} material={mats.taillight}>
                <boxGeometry args={[0.06, 0.14, 0.22]} />
              </mesh>
            </React.Fragment>
          ))}
          {/* 4 Black rubber tires + bright silver alloy hubcaps */}
          {[
            [-0.86, -0.06, 0.66],
            [0.86, -0.06, 0.66],
            [-0.86, -0.06, -0.66],
            [0.86, -0.06, -0.66],
          ].map((wp, wi) => (
            <group key={wi} position={wp as [number, number, number]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.darkTrim}>
                <cylinderGeometry args={[0.28, 0.28, 0.18, 16]} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
                <cylinderGeometry args={[0.15, 0.15, 0.20, 12]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};

/** WORLD 5: Sterile Bright White-Coat Observation Lab ("STUDIE 51") with CCTV Wall, Clipboard & Red Button */
export const ObservationLabSet: React.FC<{
  visible: boolean;
  mats: ReturnType<typeof useBunkerMaterials>["mats"];
  screens: Ep09Screens;
  redBtnPress: number; // 0 = raised, 1 = slammed down!
}> = ({ visible, mats, screens, redBtnPress }) => {
  return (
    <group visible={visible}>
      {/* Clean clinical floor & bright off-white walls */}
      <mesh position={[0, -0.04, 0]} material={mats.labFloor} receiveShadow>
        <boxGeometry args={[8.4, 0.08, 7.4]} />
      </mesh>
      <mesh position={[0, 2.4, -3.5]} material={mats.labWall} receiveShadow>
        <boxGeometry args={[8.4, 4.8, 0.25]} />
      </mesh>
      <mesh position={[-4.1, 2.4, 0]} material={mats.labWall} receiveShadow>
        <boxGeometry args={[0.25, 4.8, 7.4]} />
      </mesh>
      <mesh position={[4.1, 2.4, 0]} material={mats.labWall} receiveShadow>
        <boxGeometry args={[0.25, 4.8, 7.4]} />
      </mesh>
      <mesh position={[0, 4.7, 0]} material={mats.labWall}>
        <boxGeometry args={[8.4, 0.25, 7.4]} />
      </mesh>
      {/* Clinical ceiling LED panels */}
      {[-1.8, 1.8].map((lx, i) => (
        <mesh key={i} position={[lx, 4.55, -0.6]} material={mats.ceilingStrip}>
          <boxGeometry args={[2.1, 0.06, 0.65]} />
        </mesh>
      ))}

      {/* Giant Observation Window frame behind scientists looking down into Bunker Hall + sunlit sky skylight ribbon above! */}
      <mesh position={[0, 4.18, -3.38]} material={mats.skyGrad} layers={NOINK}>
        <planeGeometry args={[6.8, 0.85]} />
      </mesh>
      <group position={[0, 2.55, -3.32]}>
        <mesh position={[0, 0, -0.04]} material={mats.darkTrim}>
          <boxGeometry args={[5.6, 2.25, 0.14]} />
        </mesh>
        {/* 3 crisp live bunker CCTV monitors mounted along the observation bank (toneMapped={false}!) */}
        <mesh position={[-1.78, 0, 0.05]}>
          <planeGeometry args={[1.65, 1.02]} />
          <meshBasicMaterial map={screens.labMonitor.tex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.82, 1.12]} />
          <meshBasicMaterial map={screens.mainBoard.tex} toneMapped={false} />
        </mesh>
        <mesh position={[1.78, 0, 0.05]}>
          <planeGeometry args={[1.65, 1.02]} />
          <meshBasicMaterial map={screens.labMonitor.tex} toneMapped={false} />
        </mesh>
      </group>

      {/* Main Observation Console Desk */}
      <group position={[0, 0, -0.85]}>
        <mesh position={[0, 0.48, 0]} material={mats.labDesk} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.96, 1.15]} />
        </mesh>
        <mesh position={[0, 0.99, 0]} material={mats.labDeskTop} castShadow receiveShadow>
          <boxGeometry args={[4.52, 0.07, 1.24]} />
        </mesh>

        {/* Left side of desk: Writable Clipboard ("STUDIE 51 · TESTPERSON 1...") */}
        <group position={[-0.95, 1.05, 0.12]} rotation={[-Math.PI / 2 + 0.18, 0, 0.08]}>
          <mesh position={[0, 0, -0.02]} material={mats.deskWood} castShadow>
            <boxGeometry args={[0.66, 0.88, 0.035]} />
          </mesh>
          <mesh position={[0, 0.40, 0.015]} material={mats.steelRib}>
            <boxGeometry args={[0.28, 0.08, 0.04]} />
          </mesh>
          <mesh position={[0, -0.02, 0.005]}>
            <planeGeometry args={[0.58, 0.78]} />
            <meshBasicMaterial map={screens.clipboard.tex} />
          </mesh>
        </group>

        {/* Right side of desk: Tactile Glossy RED RESET BUTTON pedestal + Scientist descending hand! */}
        <group position={[0.98, 1.03, 0.10]}>
          {/* Metal housing with yellow hazard rim */}
          <mesh position={[0, 0.08, 0]} material={mats.darkTrim} castShadow>
            <boxGeometry args={[0.56, 0.16, 0.56]} />
          </mesh>
          <mesh position={[0, 0.165, 0]} material={mats.hazard}>
            <boxGeometry args={[0.48, 0.02, 0.48]} />
          </mesh>
          {/* Red mushroom button plunger (presses smoothly down with redBtnPress!) */}
          <mesh
            position={[0, 0.25 - redBtnPress * 0.065, 0]}
            material={mats.redBeaconOn}
            castShadow
          >
            <cylinderGeometry args={[0.165, 0.185, 0.14, 24]} />
          </mesh>
          {/* Crisp inked flat2D Scientist white-coat sleeve & finger smoothly descending onto red button! */}
          <mesh
            position={[0.08, 0.65 - redBtnPress * 0.145, 0.13]}
            rotation={[-0.32, 0, 0]}
            material={mats.pressHand}
            layers={NOINK}
            renderOrder={10}
          >
            <planeGeometry args={[0.62, 0.62]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
