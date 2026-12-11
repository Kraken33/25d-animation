import * as THREE from "three";
import timelineData from "../../../episodes/ep05-eine-milliarde/voice/timeline.json";

export type Ep05Lang = "ru" | "de";

/** Flip to "de" when swapping in the German ElevenLabs voiceover! */
export const EP05_LANG: Ep05Lang = "de";

export const B5 = timelineData as {
  hook_billion: number;
  hook_only_if: number;
  locked_24h: number;
  glass_cube: number;
  secret_vote: number;
  no_self_vote: number;
  need_99: number;
  no_sharing: number;
  flamethrower: number;
  war_greed: number;
  fighter_threat: number;
  woman_cries: number;
  businessman_offer: number;
  hours_18: number;
  let_it_burn: number;
  hero_intro: number;
  loophole: number;
  timer_10min: number;
  walk_to_cube: number;
  tablet_smash: number;
  crowd_idiot: number;
  no_chance: number;
  math_99: number;
  math_no_tablet: number;
  math_98_vs_99: number;
  crowd_fury: number;
  ready_burn: number;
  timer_3min: number;
  marker_write: number;
  faces_change: number;
  rush_vote: number;
  count_50: number;
  count_80: number;
  count_98: number;
  count_99: number;
  won_billion: number;
  final_mystery: number;
  total_dur: number;
  total_frames: number;
};

/** Exact Act 1–6 shot boundaries derived directly from timeline.json beats */
export const S5 = {
  // === ACT 1: HOOK & RULES (0.00 – 24.39s, 14 shots) ===
  s01_cube_billion: 0.0,
  s02_crowd_pan: B5.hook_only_if,
  s03_greedy_faces: B5.hook_only_if + (B5.locked_24h - B5.hook_only_if) * 0.42,
  s04_arena_wide: B5.hook_only_if + (B5.locked_24h - B5.hook_only_if) * 0.74,
  s05_doors_timer: B5.locked_24h,
  s06_cube_corner: B5.glass_cube,
  s07_tablet_macro: B5.secret_vote,
  s08_voter_tap: B5.secret_vote + (B5.no_self_vote - B5.secret_vote) * 0.50,
  s09_no_self_vote: B5.no_self_vote,
  s10_need_99_hud: B5.need_99,
  s11_no_sharing_card: B5.no_sharing,
  s12_confiscation: B5.no_sharing + (B5.flamethrower - B5.no_sharing) * 0.57,
  s13_nozzle_ceiling: B5.flamethrower,
  s14_flamethrower_aim: B5.flamethrower + (B5.war_greed - B5.flamethrower) * 0.50,

  // === ACT 2: WAR OF GREED & IMPASSE (24.39 – 46.08s, 18 fast shots #15–#32) ===
  act2_start: B5.war_greed,
  s15_greed_smirk: B5.war_greed,
  s16_greed_scowl: B5.war_greed + (B5.fighter_threat - B5.war_greed) * 0.50,
  s17_fighter_threat: B5.fighter_threat,
  s18_fighter_zero_screen: B5.fighter_threat + (B5.woman_cries - B5.fighter_threat) * 0.52,
  s19_fighter_stunned: B5.fighter_threat + (B5.woman_cries - B5.fighter_threat) * 0.76,
  s20_woman_cries: B5.woman_cries,
  s21_crowd_turn_1: B5.woman_cries + (B5.businessman_offer - B5.woman_cries) * 0.52,
  s22_crowd_turn_2: B5.woman_cries + (B5.businessman_offer - B5.woman_cries) * 0.76,
  s23_biz_intro: B5.businessman_offer,
  s24_biz_10m_card: B5.businessman_offer + (B5.hours_18 - B5.businessman_offer) * 0.14,
  s25_biz_smug: B5.businessman_offer + (B5.hours_18 - B5.businessman_offer) * 0.37,
  s26_crowd_skeptic: B5.businessman_offer + (B5.hours_18 - B5.businessman_offer) * 0.50,
  s27_biz_crossed_out: B5.businessman_offer + (B5.hours_18 - B5.businessman_offer) * 0.66,
  s28_clock_18h: B5.hours_18,
  s29_leaderboard_max2: B5.hours_18 + (B5.let_it_burn - B5.hours_18) * 0.46,
  s30_arena_deadlock: B5.let_it_burn,
  s31_bitter_glare: B5.let_it_burn + (B5.hero_intro - B5.let_it_burn) * 0.32,
  s32_fighter_burn: B5.let_it_burn + (B5.hero_intro - B5.let_it_burn) * 0.64,

  // === ACT 3: NUCLEAR MID RE-HOOK — HERO #47, LOOPHOLE & SMASH! (46.08 – 60.50s, 11 shots #33–#43) ===
  act3_start: B5.hero_intro,
  s33_hero_intro: B5.hero_intro,
  s34_rules_read: B5.hero_intro + (B5.loophole - B5.hero_intro) * 0.50,
  s35_epiphany_face: B5.loophole,
  s36_loophole_yellow: B5.loophole + (B5.timer_10min - B5.loophole) * 0.48,
  s37_timer_10min: B5.timer_10min,
  s38_walk_to_cube: B5.walk_to_cube,
  s39_lift_and_smash: B5.walk_to_cube + (B5.tablet_smash - B5.walk_to_cube) * 0.56,
  s40_shattered_tablet: B5.tablet_smash + (B5.crowd_idiot - B5.tablet_smash) * 0.52,
  s41_crowd_idiot_1: B5.crowd_idiot,
  s42_crowd_idiot_2: B5.crowd_idiot + (B5.no_chance - B5.crowd_idiot) * 0.28,
  s43_hero_calm_smile: B5.crowd_idiot + (B5.no_chance - B5.crowd_idiot) * 0.54,

  // === ACT 4: THE GENIUS MATH REVEAL (60.50 – 75.93s, 4 high-clarity infographic shots #44–#47) ===
  act4_start: B5.no_chance,
  s44_minus_one_vote: B5.no_chance,
  s45_need_99_foreign: B5.math_99,
  s46_no_tablet_pulse: B5.math_no_tablet,
  s47_math_98_vs_99: B5.math_98_vs_99,
  s47_green_reveal: B5.math_98_vs_99 + (B5.crowd_fury - B5.math_98_vs_99) * 0.46,

  // === ACT 5: CROWD FURY, 03:00 & MYSTERY MARKER LINE (75.93 – 89.35s, 12 shots #48–#59) ===
  act5_start: B5.crowd_fury,
  s48_fury_1: B5.crowd_fury,
  s49_fury_biz: B5.crowd_fury + (B5.ready_burn - B5.crowd_fury) * 0.24,
  s50_fury_crowd: B5.crowd_fury + (B5.ready_burn - B5.crowd_fury) * 0.50,
  s51_fury_fighter: B5.crowd_fury + (B5.ready_burn - B5.crowd_fury) * 0.74,
  s52_ready_burn: B5.ready_burn,
  s53_timer_3min: B5.timer_3min,
  s53b_nozzle_3min: B5.timer_3min + (B5.marker_write - B5.timer_3min) * 0.50,
  s54_marker_turn: B5.marker_write,
  s55_write_on_glass: B5.marker_write + (B5.faces_change - B5.marker_write) * 0.34,
  s56_crowd_reads: B5.faces_change,
  s57_flip_fighter: B5.faces_change + (B5.rush_vote - B5.faces_change) * 0.30,
  s58_flip_woman: B5.faces_change + (B5.rush_vote - B5.faces_change) * 0.52,
  s59_flip_biz: B5.faces_change + (B5.rush_vote - B5.faces_change) * 0.75,

  // === ACT 6: VICTORY CASCADE & VIRAL OPEN MYSTERY (89.35 – 102.52s, 8 shots #60–#67) ===
  act6_start: B5.rush_vote,
  s60_rush_vote: B5.rush_vote,
  s61_tablet_vote_47: B5.rush_vote + (B5.count_50 - B5.rush_vote) * 0.44,
  s62_counter_climb: B5.count_50,
  s63_victory_99: B5.count_99,
  s64_hero_triumph_cu: B5.count_99 + (B5.won_billion - B5.count_99) * 0.56,
  s65_hero_orbit_cube: B5.won_billion,
  s66_glass_question: B5.final_mystery,
  s67_final_cta: B5.final_mystery + (B5.total_dur - B5.final_mystery) * 0.40,
} as const;

export const TXT = {
  ru: {
    billion: "$1 000 000 000",
    leftLabel: "ОСТАЛОСЬ",
    hours24: "24 ЧАСА",
    secretVote: "ТАЙНОЕ ГОЛОСОВАНИЕ",
    youTag: "ВЫ",
    pickCandidate: "ВЫБЕРИТЕ КАНДИДАТА",
    noSelfVote: "ЗА СЕБЯ НЕЛЬЗЯ",
    forWin: "ДЛЯ ПОБЕДЫ",
    votesWord: "ГОЛОСОВ",
    noSelfSmall: "ЗА СЕБЯ ГОЛОСОВАТЬ НЕЛЬЗЯ",
    ruleBadge: "ПРАВИЛО",
    noShareTitle1: "ДЕЛИТЬСЯ ПРИЗОМ",
    noShareTitle2: "ЗАПРЕЩЕНО",
    prizeWord: "ПРИЗ",
    confiscated: "КОНФИСКАЦИЯ",
    confiscatedSub: "КОНФИСКУЮТ",
    heroName: "КИРИЛЛ",
    heroMeta: "19 ЛЕТ · № 47",
    burnIn: "ДО СОЖЖЕНИЯ",
    // Act 2 copy
    participant60: "УЧАСТНИК № 60",
    offerHeader: "ПРЕДЛОЖЕНИЕ",
    offerLine1: "ПО",
    offerAmount: "$10 МЛН",
    offerLine2: "КАЖДОМУ",
    voteForMe: "ГОЛОСУЙ ЗА МЕНЯ",
    offerStrike: "ПО $10 МЛН КАЖДОМУ",
    offerPenalty: "ПОДЕЛИЛСЯ — ПРИЗ КОНФИСКУЮТ",
    elapsedLabel: "ПРОШЛО",
    remainingLabel: "ОСТАЛОСЬ",
    of24h: "ИЗ 24 ЧАСОВ",
    leadersTitle: "ГОЛОСА · ЛИДЕРЫ",
    max2Votes: "МАКСИМУМ: 2 ГОЛОСА",
    // Act 3 copy
    rulesHeader: "ПРАВИЛА",
    rulesList: [
      "ГОЛОСОВАНИЕ ТАЙНОЕ",
      "ЗА СЕБЯ ГОЛОСОВАТЬ НЕЛЬЗЯ",
      "ДЛЯ ПОБЕДЫ НУЖНЫ ВСЕ 99 ГОЛОСОВ",
      "ДЕЛИТЬСЯ ПРИЗОМ ЗАПРЕЩЕНО",
      "НЕТ ПОБЕДИТЕЛЯ — ДЕНЬГИ СГОРЯТ",
    ],
    loopholeTag: "ЛАЗЕЙКА!",
    // Act 4 copy
    tablet47: "ПЛАНШЕТ № 47",
    minusOneVote: "-1 ГОЛОС",
    winnerNeeds: "ПОБЕДИТЕЛЮ НУЖНЫ",
    foreignVotes: "ЧУЖИХ ГОЛОСОВ",
    anyoneElse: "ЛЮБОЙ ДРУГОЙ",
    heroNoVote: "КИРИЛЛ НЕ ГОЛОСУЕТ",
    maxLabel: "МАКСИМУМ",
    all99HaveTablets: "У ВСЕХ 99 ПЛАНШЕТЫ",
    canGetLabel: "МОЖЕТ ПОЛУЧИТЬ",
    // Act 6 copy
    voteBtn: "ГОЛОСОВАТЬ",
    voteCast: "✓ ГОЛОС ОТДАН",
    votesForHero: "ГОЛОСА ЗА КИРИЛЛА",
    outOf99: "ИЗ 99",
    victoryWord: "ПОБЕДА",
    heroBadgeFull: "КИРИЛЛ · № 47",
    whatDidHeWrite1: "ЧТО ОН",
    whatDidHeWrite2: "НАПИСАЛ?",
  },
  de: {
    billion: "$1.000.000.000",
    leftLabel: "NOCH",
    hours24: "24 STUNDEN",
    secretVote: "GEHEIME WAHL",
    youTag: "DU",
    pickCandidate: "KANDIDAT WÄHLEN",
    noSelfVote: "SELBSTWAHL VERBOTEN",
    forWin: "FÜR DEN SIEG",
    votesWord: "STIMMEN",
    noSelfSmall: "FÜR SICH SELBST STIMMEN VERBOTEN",
    ruleBadge: "REGEL",
    noShareTitle1: "PREIS TEILEN",
    noShareTitle2: "VERBOTEN",
    prizeWord: "PREIS",
    confiscated: "BESCHLAGNAHMT",
    confiscatedSub: "WIRD BESCHLAGNAHMT",
    heroName: "LUKAS",
    heroMeta: "19 JAHRE · #47",
    burnIn: "BIS ZUM FEUER",
    // Act 2 copy
    participant60: "TEILNEHMER #60",
    offerHeader: "ANGEBOT",
    offerLine1: "JE",
    offerAmount: "$10 MIO",
    offerLine2: "FÜR JEDEN",
    voteForMe: "WÄHL MICH",
    offerStrike: "JE $10 MIO FÜR JEDEN",
    offerPenalty: "GETEILT = PREIS BESCHLAGNAHMT",
    elapsedLabel: "VERGANGEN",
    remainingLabel: "RESTZEIT",
    of24h: "VON 24 STUNDEN",
    leadersTitle: "STIMMEN · SPITZENREITER",
    max2Votes: "MAXIMAL: 2 STIMMEN",
    // Act 3 copy
    rulesHeader: "REGELN",
    rulesList: [
      "DIE WAHL IST GEHEIM",
      "SELBSTWAHL IST VERBOTEN",
      "ZUM SIEG BRAUCHT MAN ALLE 99 STIMMEN",
      "TEILEN IST STRENG VERBOTEN",
      "KEIN SIEGER — ALLES VERBRENNT",
    ],
    loopholeTag: "LÜCKE!",
    // Act 4 copy
    tablet47: "TABLET #47",
    minusOneVote: "-1 STIMME",
    winnerNeeds: "FÜR DEN SIEG NÖTIG",
    foreignVotes: "FREMDE STIMMEN",
    anyoneElse: "JEDER ANDERE",
    heroNoVote: "LUKAS WÄHLT NICHT",
    maxLabel: "MAXIMAL",
    all99HaveTablets: "ALLE 99 HABEN TABLETS",
    canGetLabel: "KANN BEKOMMEN",
    // Act 6 copy
    voteBtn: "ABSTIMMEN",
    voteCast: "✓ ABGESTIMMT",
    votesForHero: "STIMMEN FÜR LUKAS",
    outOf99: "VON 99",
    victoryWord: "SIEG!",
    heroBadgeFull: "LUKAS · #47",
    whatDidHeWrite1: "WAS HAT ER",
    whatDidHeWrite2: "GESCHRIEBEN?",
  },
}[EP05_LANG];

type CanvasTex = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
};

function makeCanvas(w: number, h: number): CanvasTex {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return { canvas, ctx, tex };
}

export type Ep05Screens = {
  cashTex: THREE.CanvasTexture;
  billTex: THREE.CanvasTexture;
  hazardTex: THREE.CanvasTexture;
  arenaBannerTex: THREE.CanvasTexture;
  brokenTabletTex: THREE.CanvasTexture;
  scribbleTex: THREE.CanvasTexture;
  wallTimer: CanvasTex;
  dispose: () => void;
};

/**
 * Generates crisp procedural Canvas2D textures for the $1B cash cube stacks,
 * flying $100 bills, overhead hazard flamethrower, arena ring signage, and dynamic countdown display.
 */
export function createEp05Screens(): Ep05Screens {
  // 1. Bright crisp cream-green $100 bill stacks texture (pops cleanly under studio lights!)
  const cash = makeCanvas(512, 512);
  {
    const { ctx } = cash;
    ctx.fillStyle = "#dce6d4";
    ctx.fillRect(0, 0, 512, 512);
    const cols = 8;
    const rows = 16;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const shade = ((r * 7 + c * 13) % 5) * 3;
        ctx.fillStyle = `rgb(${214 + shade}, ${226 + shade}, ${205 + shade})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        ctx.fillStyle = "#a3b89b";
        ctx.fillRect(x + 4, y + rh * 0.48, cw - 8, 2);
        // Bright gold currency strap
        ctx.fillStyle = (r + c) % 3 === 0 ? "#edd07e" : "#dfc580";
        ctx.fillRect(x + cw * 0.37, y + 2, cw * 0.26, rh - 4);
        ctx.strokeStyle = "#3c4a3e";
        ctx.lineWidth = 2.0;
        ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      }
    }
    cash.tex.wrapS = THREE.RepeatWrapping;
    cash.tex.wrapT = THREE.RepeatWrapping;
    cash.tex.repeat.set(2, 2);
    cash.tex.needsUpdate = true;
  }

  // 1b. Crisp emerald-green flying $100 banknote texture (pops clearly against blue & cream!)
  const bill = makeCanvas(256, 128);
  {
    const { ctx } = bill;
    ctx.fillStyle = "#95cc90";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#184d25";
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 236, 108);
    ctx.fillStyle = "#5aa368";
    ctx.beginPath();
    ctx.ellipse(128, 64, 46, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#103819";
    ctx.font = '900 48px "Arial Black", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$100", 128, 66);
    bill.tex.needsUpdate = true;
  }

  // 2. Yellow/black hazard stripe texture for the ceiling flamethrower
  const hazard = makeCanvas(512, 256);
  {
    const { ctx } = hazard;
    ctx.fillStyle = "#e8b923";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#181a24";
    for (let i = -256; i < 768; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i - 32, 256);
      ctx.lineTo(i - 64, 256);
      ctx.closePath();
      ctx.fill();
    }
    hazard.tex.wrapS = THREE.RepeatWrapping;
    hazard.tex.wrapT = THREE.RepeatWrapping;
    hazard.tex.needsUpdate = true;
  }

  // 3. Overhead circular arena ring LED banner ($1 000 000 000 repeated)
  const banner = makeCanvas(2048, 256);
  {
    const { ctx } = banner;
    ctx.fillStyle = "#080d1e";
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = "#1a3b7a";
    ctx.fillRect(0, 0, 2048, 14);
    ctx.fillRect(0, 242, 2048, 14);
    ctx.fillStyle = "#ffd644";
    ctx.font = '900 108px "Arial Black", "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${TXT.billion}     •     ${TXT.billion}`, 1024, 132);
    banner.tex.wrapS = THREE.RepeatWrapping;
    banner.tex.needsUpdate = true;
  }

  // 4. Giant dynamic wall timer (24:00:00, 06:00:00, 10:00, 03:00)
  const wallTimer = makeCanvas(1024, 640);

  // 5. High-res shattered spiderweb tablet texture for Act 3 #40 & Act 4 #46!
  const broken = makeCanvas(512, 720);
  {
    const { ctx } = broken;
    // Aluminum bevel frame
    ctx.fillStyle = "#52637d";
    ctx.fillRect(0, 0, 512, 720);
    ctx.fillStyle = "#0a1020";
    ctx.fillRect(22, 26, 468, 668);

    // Pulsing crimson dead-core glow behind impact center
    const grad = ctx.createRadialGradient(256, 370, 14, 256, 370, 210);
    grad.addColorStop(0, "rgba(255, 42, 64, 0.92)");
    grad.addColorStop(0.35, "rgba(180, 20, 42, 0.45)");
    grad.addColorStop(1, "rgba(10, 16, 32, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(22, 26, 468, 668);

    // Faint dead tablet UI #47 behind cracks
    ctx.fillStyle = "rgba(120, 160, 220, 0.22)";
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(`${EP05_LANG === "de" ? "#47" : "№ 47"} · ERROR`, 256, 120);

    // Crisp spiderweb radiating glass cracks!
    const cx = 256;
    const cy = 370;
    ctx.strokeStyle = "#e8f4ff";
    ctx.lineCap = "round";
    const rays = 15;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (i % 3) * 0.14;
      const len = 180 + ((i * 67) % 160);
      ctx.lineWidth = i % 3 === 0 ? 4.5 : 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const midX = cx + Math.cos(a + 0.08) * len * 0.48;
      const midY = cy + Math.sin(a + 0.08) * len * 0.48;
      ctx.lineTo(midX, midY);
      ctx.lineTo(cx + Math.cos(a - 0.05) * len, cy + Math.sin(a - 0.05) * len);
      ctx.stroke();
    }
    // Concentric fracture rings
    for (const rad of [46, 98, 162]) {
      ctx.lineWidth = rad < 60 ? 3.2 : 2.0;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rj = rad + ((i * 19) % 14) - 7;
        const px = cx + Math.cos(a) * rj;
        const py = cy + Math.sin(a) * rj;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    // White hot impact point
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    broken.tex.needsUpdate = true;
  }

  // 6. Deliberately illegible authentic cursive marker scribble on glass (matches Shot #55 100%!)
  const scribble = makeCanvas(512, 192);
  {
    const { ctx } = scribble;
    ctx.clearRect(0, 0, 512, 192);
    ctx.strokeStyle = "#141724";
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pts: [number, number][] = [
      [34, 108], [52, 62], [66, 114], [82, 82], [98, 112],
      [118, 52], [134, 114], [150, 84], [170, 106], [192, 70],
      [212, 118], [232, 78], [250, 108], [274, 56], [292, 114],
      [314, 86], [334, 110], [358, 72], [380, 108], [406, 84],
      [438, 94], [468, 88],
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
    scribble.tex.needsUpdate = true;
  }

  return {
    cashTex: cash.tex,
    billTex: bill.tex,
    hazardTex: hazard.tex,
    arenaBannerTex: banner.tex,
    brokenTabletTex: broken.tex,
    scribbleTex: scribble.tex,
    wallTimer,
    dispose: () => {
      cash.tex.dispose();
      bill.tex.dispose();
      hazard.tex.dispose();
      banner.tex.dispose();
      broken.tex.dispose();
      scribble.tex.dispose();
      wallTimer.tex.dispose();
    },
  };
}

export function updateWallTimer(
  screen: CanvasTex,
  mode: "24h" | "6h" | "10m" | "3m" | "victory",
  t: number
) {
  const { ctx, tex } = screen;
  if (mode === "victory") {
    ctx.fillStyle = "#08142e";
    ctx.fillRect(0, 0, 1024, 640);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(44, 48, 936, 10);
    ctx.fillRect(44, 580, 936, 10);
    tex.needsUpdate = true;
    return;
  }
  const isRed = mode === "10m" || mode === "3m";
  ctx.fillStyle = isRed ? "#1a070d" : "#0b1938";
  ctx.fillRect(0, 0, 1024, 640);

  // Top & bottom neon accent bars
  const accent = isRed ? "#ff3848" : "#4da6ff";
  ctx.fillStyle = accent;
  ctx.fillRect(44, 48, 936, 12);
  ctx.fillRect(44, 580, 936, 12);

  // Subtle horizontal scanlines
  ctx.fillStyle = isRed ? "rgba(255,50,70,0.06)" : "rgba(100,180,255,0.06)";
  for (let y = 64; y < 576; y += 16) {
    ctx.fillRect(44, y, 936, 4);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Header
  ctx.fillStyle = isRed ? "#ff828c" : "#a8d6ff";
  ctx.font = '900 54px "Arial Black", "Inter", sans-serif';
  ctx.fillText(isRed ? TXT.burnIn : TXT.leftLabel, 512, 162);

  // Live ticking digits: 24:00:00 -> 23:59:58 in Act 1, then 06:00:00 after 18h skip!
  let mainStr = "24:00:00";
  if (mode === "24h") {
    const elapsed = Math.max(0, t - (S5.s05_doors_timer + 0.95));
    const secDrop = Math.floor(elapsed);
    if (secDrop >= 2) mainStr = "23:59:58";
    else if (secDrop >= 1) mainStr = "23:59:59";
    else mainStr = "24:00:00";
  } else if (mode === "6h") {
    mainStr = "06:00:00";
  } else if (mode === "10m") {
    mainStr = "10:00";
  } else {
    mainStr = "03:00";
  }

  const pulse = isRed ? 0.88 + 0.12 * Math.sin(t * 14) : 1.0;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = accent;
  ctx.shadowBlur = 34;
  ctx.font = '900 172px "Arial Black", "Inter", sans-serif';
  ctx.fillText(mainStr, 512, 336);
  ctx.restore();

  // Sub-label
  ctx.fillStyle = isRed ? "#ff5260" : "#66b8ff";
  ctx.font = '800 44px "Arial Black", "Inter", sans-serif';
  ctx.fillText(
    mode === "24h" ? TXT.hours24 : mode === "6h" ? TXT.of24h : "00:00 = 🔥",
    512,
    486
  );

  tex.needsUpdate = true;
}
