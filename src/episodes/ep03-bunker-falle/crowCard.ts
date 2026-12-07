import * as THREE from "three";
import { createSeededRng, paintPaperGrain } from "../../engine/diorama";

export type CrowCardAsset = {
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  dispose: () => void;
};

/**
 * Draws a high-resolution (1024×1024) stylized 2D Bézier crow perched in crisp side profile
 * (facing right) with layered iridescent blue-black plumage, scalloped primary/secondary wing
 * feathers, fanned tail, hooked raven beak, eerie unblinking eye glint, and talons gripping
 * the fence top at baseline y = 852 / 1024.
 *
 * Built 100% with asymmetric cubic Bézier curves + variable-weight ink + subtle gouache sheen
 * so it holds up razor-sharp even under Act 3's 6× digital CCTV zoom!
 */
export function createCrowCard(): CrowCardAsset {
  const S = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, S, S);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const INK = "#07080e";
  const INK_SOFT = "rgba(9, 11, 18, 0.85)";
  const rng = createSeededRng(7713);

  // Helper: draw gripping avian leg + scaly toes around fence lip (baseline y ≈ 852)
  const drawLeg = (
    hipX: number,
    hipY: number,
    kneeX: number,
    kneeY: number,
    footX: number,
    footY: number,
    isFar: boolean
  ) => {
    const legCol = isFar ? "#161922" : "#222733";
    const hiCol = isFar ? "#2a3040" : "#3a4354";

    // Feathered thigh tuft (asymmetric Bézier)
    ctx.beginPath();
    ctx.moveTo(hipX - 28, hipY - 12);
    ctx.bezierCurveTo(hipX - 24, hipY + 32, hipX - 8, hipY + 54, kneeX - 10, kneeY - 6);
    ctx.lineTo(kneeX + 16, kneeY - 10);
    ctx.bezierCurveTo(hipX + 26, hipY + 34, hipX + 34, hipY + 6, hipX + 26, hipY - 18);
    ctx.closePath();
    ctx.fillStyle = isFar ? "#0d0f17" : "#141824";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Tarsus shaft
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY - 8);
    ctx.quadraticCurveTo((kneeX + footX) * 0.5 - 8, (kneeY + footY) * 0.5, footX, footY);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 24;
    ctx.stroke();
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 13;
    ctx.stroke();

    // Subtle front scale highlight on tarsus
    ctx.beginPath();
    ctx.moveTo(kneeX + 3, kneeY - 4);
    ctx.quadraticCurveTo((kneeX + footX) * 0.5 - 4, (kneeY + footY) * 0.5, footX + 3, footY - 2);
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Back gripping hallux toe (hooks behind fence lip)
    ctx.beginPath();
    ctx.moveTo(footX - 4, footY - 2);
    ctx.bezierCurveTo(footX - 24, footY + 4, footX - 42, footY + 14, footX - 50, footY + 30);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Two curled front toes clutching over the fence edge
    const toes = [
      { cx1: 24, cy1: -3, cx2: 46, cy2: 10, ex: 54, ey: 34, w: 15 },
      { cx1: 16, cy1: 4, cx2: 34, cy2: 18, ex: 36, ey: 42, w: 13 },
    ];
    for (const t of toes) {
      ctx.beginPath();
      ctx.moveTo(footX + 2, footY - 2);
      ctx.bezierCurveTo(
        footX + t.cx1,
        footY + t.cy1,
        footX + t.cx2,
        footY + t.cy2,
        footX + t.ex,
        footY + t.ey
      );
      ctx.strokeStyle = INK;
      ctx.lineWidth = t.w;
      ctx.stroke();
      ctx.strokeStyle = legCol;
      ctx.lineWidth = t.w * 0.48;
      ctx.stroke();
    }
  };

  // -------------------------------------------------------------------------
  // 1. FAR LEG (behind torso, adds subtle 3/4 stance depth)
  // -------------------------------------------------------------------------
  drawLeg(560, 695, 558, 765, 594, 846, true);

  // -------------------------------------------------------------------------
  // 2. FANNED MULTI-FEATHER TAIL (3 distinct staggered asymmetric Bézier blades)
  // -------------------------------------------------------------------------
  const tailFeathers = [
    // Lower/outermost tail feather
    {
      pts: [388, 634, 290, 725, 198, 814, 128, 872, 166, 892, 266, 832, 360, 742, 434, 672],
      c0: "#141926",
      c1: "#0a0c13",
    },
    // Middle tail feather
    {
      pts: [368, 608, 258, 692, 166, 774, 88, 828, 124, 858, 224, 796, 330, 712, 412, 646],
      c0: "#1c2436",
      c1: "#0c0f17",
    },
    // Upper/primary tail feather catching misty sky sheen
    {
      pts: [358, 584, 246, 654, 152, 722, 68, 770, 98, 804, 206, 746, 318, 674, 404, 616],
      c0: "#242f46",
      c1: "#10141f",
    },
  ];
  for (const tf of tailFeathers) {
    const [x0, y0, c1x, c1y, c2x, c2y, tipX, tipY, tip2X, tip2Y, b1x, b1y, b2x, b2y, ex, ey] = tf.pts;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
    ctx.quadraticCurveTo((tipX + tip2X) * 0.5 - 6, (tipY + tip2Y) * 0.5 + 8, tip2X, tip2Y);
    ctx.bezierCurveTo(b1x, b1y, b2x, b2y, ex, ey);
    ctx.closePath();
    const tg = ctx.createLinearGradient(x0, y0, tipX, tipY);
    tg.addColorStop(0, tf.c0);
    tg.addColorStop(1, tf.c1);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.stroke();

    // Subtle quill shaft line
    ctx.beginPath();
    ctx.moveTo((x0 + ex) * 0.5, (y0 + ey) * 0.5);
    ctx.quadraticCurveTo(
      (c2x + b1x) * 0.5,
      (c2y + b1y) * 0.5,
      (tipX + tip2X) * 0.5,
      (tipY + tip2Y) * 0.5
    );
    ctx.strokeStyle = "rgba(110, 132, 168, 0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // -------------------------------------------------------------------------
  // 3. MAIN CROW TORSO + NECK + ALERT HEAD SILHOUETTE (100% asymmetric Bézier!)
  // -------------------------------------------------------------------------
  const traceBody = () => {
    ctx.beginPath();
    // Start at base of upper beak / forehead
    ctx.moveTo(770, 272);
    // Sleek slightly flattened crow crown sloping back to nape
    ctx.bezierCurveTo(746, 206, 672, 178, 608, 204);
    // Subtle nape feather tuft (silhouette breaker!)
    ctx.bezierCurveTo(582, 214, 566, 232, 550, 250);
    ctx.lineTo(532, 258);
    ctx.lineTo(544, 276);
    // Muscular sloped back descending toward rump
    ctx.bezierCurveTo(494, 326, 424, 396, 360, 492);
    ctx.bezierCurveTo(334, 532, 322, 578, 336, 622);
    // Under-tail / lower belly curve
    ctx.bezierCurveTo(374, 678, 456, 728, 548, 726);
    // Proud puffed crow chest rising smoothly to throat
    ctx.bezierCurveTo(646, 724, 722, 646, 738, 544);
    ctx.bezierCurveTo(750, 472, 742, 412, 726, 370);
    // Ruffed throat hackle tufts (2 subtle jagged feathers = signature raven silhouette!)
    ctx.lineTo(746, 360);
    ctx.lineTo(732, 344);
    ctx.lineTo(754, 336);
    ctx.bezierCurveTo(762, 322, 768, 302, 770, 272);
    ctx.closePath();
  };

  traceBody();
  const bodyGrad = ctx.createLinearGradient(560, 185, 520, 730);
  bodyGrad.addColorStop(0.0, "#2b364d"); // Iridescent misty-sky shoulder/crown sheen
  bodyGrad.addColorStop(0.28, "#1b2233");
  bodyGrad.addColorStop(0.68, "#11141e");
  bodyGrad.addColorStop(1.0, "#090b11");
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Clip inside torso for painterly gouache plumage washes & chest highlights
  ctx.save();
  traceBody();
  ctx.clip();

  // Soft cool-blue iridescent chest/neck wash
  const chestGlow = ctx.createRadialGradient(668, 468, 18, 650, 490, 195);
  chestGlow.addColorStop(0, "rgba(74, 96, 134, 0.34)");
  chestGlow.addColorStop(0.55, "rgba(42, 54, 80, 0.16)");
  chestGlow.addColorStop(1, "rgba(10, 12, 18, 0)");
  ctx.fillStyle = chestGlow;
  ctx.fillRect(300, 170, 500, 580);

  // Misty sky rim-light highlight along crown & upper back contour
  ctx.beginPath();
  ctx.moveTo(758, 250);
  ctx.bezierCurveTo(726, 198, 656, 188, 594, 218);
  ctx.bezierCurveTo(532, 266, 454, 362, 386, 466);
  ctx.strokeStyle = "rgba(155, 176, 198, 0.34)";
  ctx.lineWidth = 18;
  ctx.stroke();

  // Subtle gouache feather dabs along chest & throat
  for (let i = 0; i < 18; i++) {
    const fx = 550 + rng() * 175;
    const fy = 330 + rng() * 340;
    const rx = 24 + rng() * 34;
    const ry = 10 + rng() * 16;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-0.45 + (rng() - 0.5) * 0.4);
    const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    fg.addColorStop(0, i % 2 === 0 ? "rgba(72, 92, 128, 0.18)" : "rgba(6, 7, 12, 0.24)");
    fg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = fg;
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle feather grain tooth inside body
  paintPaperGrain(ctx, S, S, rng, 0.032, false);
  ctx.restore();

  // Variable-weight bold outer body ink outline
  traceBody();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.stroke();

  // -------------------------------------------------------------------------
  // 4. LAYERED FOLDED WING (Iridescent shoulder + scalloped secondaries + sleek primaries!)
  // -------------------------------------------------------------------------
  // 4a. Long tapered primary wingtip feathers extending back over tail base
  const primaries = [
    [455, 500, 362, 575, 290, 646, 224, 704, 254, 720, 344, 654, 434, 580, 502, 530],
    [474, 480, 392, 558, 326, 626, 266, 678, 298, 692, 382, 628, 466, 554, 526, 506],
    [496, 462, 424, 536, 366, 602, 314, 650, 346, 660, 422, 598, 496, 528, 552, 484],
  ];
  for (let i = 0; i < primaries.length; i++) {
    const [x0, y0, c1x, c1y, c2x, c2y, tipX, tipY, tip2X, tip2Y, b1x, b1y, b2x, b2y, ex, ey] = primaries[i];
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
    ctx.quadraticCurveTo((tipX + tip2X) * 0.5 - 4, (tipY + tip2Y) * 0.5 + 8, tip2X, tip2Y);
    ctx.bezierCurveTo(b1x, b1y, b2x, b2y, ex, ey);
    ctx.closePath();
    const pg = ctx.createLinearGradient(x0, y0, tipX, tipY);
    pg.addColorStop(0, i === 2 ? "#28354e" : "#1d263a");
    pg.addColorStop(1, "#0d1018");
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.stroke();

    // Subtle silvery-blue feather edge catchlight
    ctx.beginPath();
    ctx.moveTo(x0 - 8, y0 + 8);
    ctx.bezierCurveTo(c1x, c1y + 4, c2x, c2y + 4, tipX + 8, tipY - 4);
    ctx.strokeStyle = "rgba(130, 156, 196, 0.24)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // 4b. Sculpted main folded wing shell with scalloped covert edge
  const traceWing = () => {
    ctx.beginPath();
    ctx.moveTo(616, 374);
    // Upper shoulder sweep (clean curve contrasting straighter primary tips)
    ctx.bezierCurveTo(558, 356, 476, 390, 412, 466);
    ctx.bezierCurveTo(372, 514, 348, 566, 336, 616);
    // 3 scalloped overlapping feather lobes along lower wing margin
    ctx.bezierCurveTo(372, 622, 404, 608, 424, 586);
    ctx.bezierCurveTo(458, 594, 492, 578, 514, 552);
    ctx.bezierCurveTo(556, 556, 598, 530, 622, 492);
    ctx.bezierCurveTo(648, 452, 646, 396, 616, 374);
    ctx.closePath();
  };

  traceWing();
  const wingGrad = ctx.createLinearGradient(580, 355, 360, 620);
  wingGrad.addColorStop(0.0, "#31415e"); // Rich raven iridescent sheen on wing shoulder
  wingGrad.addColorStop(0.38, "#202a40");
  wingGrad.addColorStop(0.78, "#141926");
  wingGrad.addColorStop(1.0, "#0c0f18");
  ctx.fillStyle = wingGrad;
  ctx.fill();

  // Internal covert tier feather scallops (delicate fine ink + pale slate highlight)
  ctx.save();
  traceWing();
  ctx.clip();
  // Specular shoulder band
  ctx.beginPath();
  ctx.moveTo(614, 384);
  ctx.bezierCurveTo(558, 372, 488, 404, 434, 468);
  ctx.strokeStyle = "rgba(164, 188, 222, 0.34)";
  ctx.lineWidth = 14;
  ctx.stroke();

  // Mid-wing covert scallop curve
  ctx.beginPath();
  ctx.moveTo(626, 444);
  ctx.quadraticCurveTo(582, 482, 540, 474);
  ctx.quadraticCurveTo(498, 514, 452, 506);
  ctx.quadraticCurveTo(412, 546, 368, 544);
  ctx.strokeStyle = INK_SOFT;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(622, 439);
  ctx.quadraticCurveTo(580, 476, 540, 468);
  ctx.quadraticCurveTo(498, 508, 452, 500);
  ctx.quadraticCurveTo(412, 540, 370, 538);
  ctx.strokeStyle = "rgba(128, 152, 190, 0.24)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  traceWing();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.stroke();

  // -------------------------------------------------------------------------
  // 5. NEAR LEG & GRIPPING TALONS (in foreground of lower belly)
  // -------------------------------------------------------------------------
  drawLeg(506, 706, 496, 774, 524, 852, false);

  // -------------------------------------------------------------------------
  // 6. HOOKED RAVEN BEAK (Upper curved culmen + lower mandible + specular ridge)
  // -------------------------------------------------------------------------
  // Upper mandible
  ctx.beginPath();
  ctx.moveTo(758, 258);
  ctx.bezierCurveTo(818, 252, 878, 266, 926, 304); // strong slightly hooked tip!
  ctx.bezierCurveTo(880, 302, 822, 302, 760, 300);
  ctx.closePath();
  const ubGrad = ctx.createLinearGradient(760, 255, 920, 304);
  ubGrad.addColorStop(0.0, "#414b5c");
  ubGrad.addColorStop(0.45, "#2b3240");
  ubGrad.addColorStop(1.0, "#151922");
  ctx.fillStyle = ubGrad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.stroke();

  // Crisp cool-sky specular ridge along upper beak culmen
  ctx.beginPath();
  ctx.moveTo(776, 266);
  ctx.bezierCurveTo(822, 264, 868, 274, 904, 294);
  ctx.strokeStyle = "rgba(182, 200, 222, 0.48)";
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Lower mandible (straighter contrast!)
  ctx.beginPath();
  ctx.moveTo(758, 298);
  ctx.lineTo(900, 303);
  ctx.bezierCurveTo(856, 322, 804, 326, 756, 322);
  ctx.closePath();
  ctx.fillStyle = "#1c212b";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Characteristic raven nasal bristles overlapping beak base
  ctx.beginPath();
  ctx.moveTo(748, 260);
  ctx.bezierCurveTo(772, 256, 796, 264, 808, 276);
  ctx.bezierCurveTo(790, 282, 768, 282, 750, 284);
  ctx.closePath();
  ctx.fillStyle = "#171c28";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();

  // -------------------------------------------------------------------------
  // 7. HAUNTING UNBLINKING CROW EYE (dark obsidian bead + subtle rim + eerie sky catchlight)
  // -------------------------------------------------------------------------
  const eyeX = 710;
  const eyeY = 266;

  // Faint slate-grey orbital eyelid ring (gives crisp readability against black head at 6x zoom!)
  ctx.beginPath();
  ctx.ellipse(eyeX, eyeY, 21, 18.5, -0.08, 0, Math.PI * 2);
  ctx.fillStyle = "#2b3547";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Deep glossy dark-amber/obsidian iris
  ctx.beginPath();
  ctx.ellipse(eyeX + 1, eyeY, 15, 14, 0, 0, Math.PI * 2);
  const eyeGrad = ctx.createRadialGradient(eyeX - 3, eyeY - 3, 2, eyeX, eyeY, 16);
  eyeGrad.addColorStop(0, "#1c222e");
  eyeGrad.addColorStop(0.55, "#090b10");
  eyeGrad.addColorStop(1, "#040508");
  ctx.fillStyle = eyeGrad;
  ctx.fill();

  // Subtle lower warm-amber iris crescent (barely perceptible glint of life — makes stillness chilling!)
  ctx.beginPath();
  ctx.arc(eyeX + 2, eyeY + 2, 10, 0.25, 2.35);
  ctx.strokeStyle = "rgba(135, 158, 178, 0.42)";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Sharp pale-sky upper-right catchlight + tiny secondary pinpoint
  ctx.beginPath();
  ctx.ellipse(eyeX + 5.5, eyeY - 5, 4.8, 3.6, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = "#e6efe2";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(eyeX - 4, eyeY + 5, 2.0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(210, 224, 212, 0.65)";
  ctx.fill();

  // Subtle sharp brow ridge above eye (alert intense expression)
  ctx.beginPath();
  ctx.moveTo(eyeX - 24, eyeY - 12);
  ctx.quadraticCurveTo(eyeX + 2, eyeY - 24, eyeX + 24, eyeY - 11);
  ctx.strokeStyle = "rgba(116, 138, 172, 0.36)";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.45,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.06,
    emissive: new THREE.Color("#11161f"),
    emissiveIntensity: 0.28,
  });

  return {
    tex,
    mat,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}
