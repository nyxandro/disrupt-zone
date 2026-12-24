/**
 * Части Боевого кулера: белый корпус с нишей для краников, решётка холодильника с тыла, ворот под бутыль,
 * манометр, помпа-гармошка, гибкая подводка и латунный пожарный ствол.
 * fp — вид из глаз: подробны тыл, верх и левый бок.
 */
import * as THREE from 'three';
import { FONT, rr, text } from './atlas';
import { ANOD, fillet, type Forge, FX, GOLD, type Opt, roundRect, RUBBER, SOFT, STEEL, VOID } from './forge';
import { screw, slots } from './hardware';
import { defineArt, onArt, sticker } from './officeArt';

export const BOT = { x: 0, y: 0.158, z: -0.13, tiltX: -0.2, tiltZ: -0.16 } as const;
export const DIAL = { x: -0.024, y: 0.1745, z: 0.034, rx: -0.3, r: 0.0288 } as const;
export const PUMP = { x: 0.0435, y: 0.148, z: -0.021 } as const;
const WHITE = '#b8bfc7', BLUE = '#1a58bd', NAVY = '#123a80', INK = '#14161d', GRAPH = '#2b2f3b', CHROME = '#aab2c0', BRASS = '#c4923a', COPPER = '#c9743f';
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
const GLOSS: Opt = { rough: 0.2, tex: 'grain', texK: 0.18, wear: 0.15 }, PLASTIC: Opt = { rough: 0.34, texK: 0.6, wear: 0.25 };
const SHINE: Opt = { rough: 0.24, metal: 0.95, tex: 'none', wear: 0 }, YELLOW: Opt = { ...GOLD, rough: 0.26, tex: 'brushed', texK: 0.45 };

const FACE = defineArt('cooler/dial', 112, 112, (g, w) => {
  const c = w / 2; g.fillStyle = '#c9ccc8'; g.beginPath(); g.arc(c, c, 55, 0, 7); g.fill(); g.lineCap = 'butt';
  for (const [col, a, b] of [['#c3202c', 0.75, 1.05], ['#dba800', 1.05, 1.4], ['#2f9e44', 1.4, 2.25]] as const) { g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 49, a * Math.PI, b * Math.PI); g.stroke(); }
  g.strokeStyle = '#15171f'; for (let i = 0; i <= 30; i++) { const a = (0.75 + (1.5 * i) / 30) * Math.PI, big = i % 5 === 0; g.lineWidth = big ? 2.4 : 1.1; g.beginPath(); g.moveTo(c + Math.cos(a) * 45, c + Math.sin(a) * 45); g.lineTo(c + Math.cos(a) * (big ? 37 : 41), c + Math.sin(a) * (big ? 37 : 41)); g.stroke(); }
  ['0', '20', '40', '60', '80', '100'].forEach((t, i) => { const a = (0.75 + 0.3 * i) * Math.PI; text(g, t, c + Math.cos(a) * 28.5, c + Math.sin(a) * 28.5, 10.5, '#15171f'); });
  text(g, 'Н₂О', c, c - 11, 10, '#1a58bd'); text(g, 'ГОСТ 0000-НЕТ', c, c + 31, 6.2, '#15171f', 52, 700); text(g, 'кгс/слёз²', c, c + 39, 6.2, '#15171f', 46, 700);
});
const NOTE = defineArt('cooler/note', 96, 96, (g, w, h) => {
  const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#d9b92e'); b.addColorStop(0.2, '#e3c741'); b.addColorStop(1, '#dcbd36'); g.fillStyle = b; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.05); const line = (t: string, y: number, px: number, c = '#1c2a6b') => { g.font = `italic 900 ${px}px "Comic Sans MS", "Segoe Script", ${FONT}`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, y, 86); };
  line('КТО ДОПИЛ —', -30, 14); line('ТОТ И', -11, 17); line('МЕНЯЕТ!!!', 10, 17, '#b3202b'); g.strokeStyle = '#b3202b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-38, 21); g.quadraticCurveTo(0, 17, 39, 22); g.stroke(); line('(Олег, это тебе)', 34, 9.5); g.restore();
});
const SIGN = defineArt('cooler/sign', 230, 92, (g, w, h) => { rr(g, 0, 0, w, h, 8, '#154fa8'); g.strokeStyle = '#c9d3dc'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 5); g.stroke(); text(g, 'ВОДА', w / 2, 30, 37, '#d3dbe2', w - 14); text(g, 'ДЛЯ ТЕХНИЧЕСКИХ НУЖД', w / 2, 59, 14.5, '#e3bb2e', w - 20); text(g, 'и моральной поддержки', w / 2, 77, 11.5, '#a9c8e6', w - 16, 700); });
const LEDS = defineArt('cooler/leds', 150, 40, (g, _w, h) => { text(g, '98°', 36, h / 2 + 1, 33, '#fff', 66); text(g, '+5°', 112, h / 2 + 1, 33, '#fff', 66); });
const TAGS = defineArt('cooler/tags', 200, 96, (g, w) => {
  // Инвентарный номер, график санобработки и подписи к краникам — три полосы
  rr(g, 1, 1, w - 2, 27, 4, '#c5c0b0'); text(g, 'ИНВ. № 000042 · СПИСАТЬ В 1998', w / 2, 15, 11, '#15171f', w - 14);
  rr(g, 1, 33, 96, 29, 4, '#a51f29'); text(g, 'КИПЯТОК', 49, 43, 13.5, '#e6e2d8', 88); text(g, 'НЕ ПИТЬ. ОН ОБИДЧИВЫЙ', 49, 55, 6.6, '#e6e2d8', 88); rr(g, 103, 33, 96, 29, 4, '#154fa8'); text(g, 'ПОЧТИ ЛЁД', 151, 43, 13.5, '#dfe6ec', 88); text(g, 'ЗУБЫ СДАТЬ В КАДРЫ', 151, 55, 6.6, '#dfe6ec', 88);
  rr(g, 1, 67, w - 2, 28, 4, '#c9ced4'); text(g, 'САНОБРАБОТКА:', 48, 76, 9, '#15171f', 88); text(g, 'мысленно', 48, 87, 8.5, '#a51f29', 88); for (let i = 0; i < 6; i++) { g.strokeStyle = '#15171f'; g.lineWidth = 1; g.strokeRect(98 + i * 16.4, 71, 14, 20); if (i !== 2) { g.strokeStyle = '#1c3fae'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(101 + i * 16.4, 81); g.lineTo(104 + i * 16.4, 87 - (i % 2) * 2); g.lineTo(110 + i * 16.4, 74); g.stroke(); } }
});

const section = (g: number, seg: number, r = 0) => fillet([[0.061 + g, 0.054 - g, 0.012 + r], [0.061 + g, 0.147 + g, 0.03 + r], [-0.061 - g, 0.147 + g, 0.03 + r], [-0.061 - g, 0.054 - g, 0.012 + r]], seg);

/** Корпус: глянцевая скорлупа, синий цоколь, а сзади — рама с решёткой конденсатора и живым компрессором. */
export function casing(f: Forge, tc: string, fp: boolean) {
  const s = fp ? 3 : 2;
  f.at(0, 0, -0.1135, { ry: Math.PI }, () => f.prism(section(0, s), 0.235, WHITE, 0, 0, 0, { ...GLOSS, bevel: 0.0135, seg: fp ? 3 : 1, back: false }));
  // Стык скорлупы с рамой: резиновый шов
  f.prism(section(-0.0016, s), 0.004, INK, 0, 0, 0.0052, { ...RUBBER, tex: 'none', back: false });
  if (fp) {
    f.prism(section(0.0008, 5), 0.029, WHITE, 0, 0, 0.0215, { ...GLOSS, bevel: 0.0042, holeBevel: 0.0022, seg: 2, back: false, holes: [section(-0.0125, 4, -0.006)] });
    f.prism(section(-0.012, 1, -0.006), 0.002, '#101218', 0, 0, 0.0088, { ...VOID, back: false });
    condenser(f, tc);
  } else {
    f.prism(section(0.0008, s), 0.029, WHITE, 0, 0, 0.0215, { ...GLOSS, bevel: 0.0042, back: false });
    f.prism(section(-0.0125, 1, -0.006), 0.001, '#101218', 0, 0, 0.0362, { ...VOID, back: false });
  }
  // Цоколь и командная полоса вдоль бортов
  f.prism(roundRect(0.1275, 0.0165, 0.005, fp ? 2 : 1, 0, 0.0585), 0.268, BLUE, 0, 0, -0.0985, { ...PLASTIC, bevel: fp ? 0.0022 : 0 });
  for (const x of [-1, 1]) f.box(0.0026, 0.0078, 0.196, fp ? 0.0011 : 0, tc, x * 0.0614, 0.1335 - 0.0005, -0.1055, { rough: 0.3, glow: 0.12 });
  // Правый бок виден со стороны: вывеска и график санобработки
  if (!fp) f.at(0.0612, 0, 0, { ry: RIGHT }, () => { sticker(f, SIGN, 0.105, 0.042, '#154fa8', 0.137, 0.1025, 0.0006, { rough: 0.4, tex: 'none', ao: 0 }); sticker(f, TAGS, 0.05, 0.0072, WHITE, 0.022, 0.0745, 0.0007, { rough: 0.45, tex: 'none', ao: 0, sub: [0, 0, 1, 3.34] }); });
}

/** Тыл холодильника: змеевик на проволоке, компрессор-бочонок, медная трубка, инвентарный номер. */
function condenser(f: Forge, tc: string) {
  const path: number[][] = [], rows = 6, y0 = 0.1255, dy = 0.0094, X = 0.0375, Z = 0.0235;
  // Змейка: ход вправо, полукруг, ход влево; ниже третьего ряда она короче — там стоит компрессор
  for (let i = 0; i < rows; i++) {
    const y = y0 - i * dy, d = i & 1 ? -1 : 1, right = i > 2 ? 0.0005 : X, a = d > 0 ? -X : right, b = d > 0 ? (i > 1 ? 0.0005 : X) : -X; path.push([a, y, Z], [(a + b) / 2, y, Z], [b, y, Z]);
    if (i < rows - 1) for (const k of [-0.5, 0, 0.5]) path.push([b + d * dy * 0.5 * Math.cos(k * RIGHT * 1.33), y - dy / 2 - (dy / 2) * Math.sin(k * RIGHT * 1.33), Z]);
  }
  f.hose([[-0.0375, 0.1255, 0.006], [-0.0405, 0.1255, 0.0165], ...path, [-0.0405, y0 - 5 * dy - 0.004, 0.012]], 0.0019, '#23262f', { rough: 0.3, tex: 'none', rad: 4, caps: false }, 78);
  for (let i = 0; i < 13; i++) { const x = -0.038 + i * 0.00635, low = i > 6 ? 0.1 : 0.0745; f.box(0.0011, 0.131 - low, 0.0011, 0, '#3a3e4a', x, (0.131 + low) / 2, 0.0217, { rough: 0.35, tex: 'none', ao: 0.1 }); }
  // Компрессор
  f.at(0.0235, 0.0815, 0.0185, { rx: LEFT }, () => {
    f.turned(fillet([[0, 0.0155], [0.0105, 0.0145, 0.006], [0.0175, 0.0065, 0.005], [0.0178, 0.0012, 0.001], [0.0194, 0.0012, 0.0006], [0.0194, -0.0014, 0.0006], [0.0178, -0.0014, 0.001], [0.0172, -0.011]], 1, false), '#191b22', 0, 0, 0, { rough: 0.26, tex: 'cast', texK: 0.4 }, 20);
  });
  f.hose([[0.0235, 0.0965, 0.0185], [0.0235, 0.1005, 0.0215], [0.0165, 0.1035, 0.0245], [0.009, 0.0975, 0.026], [0.0075, 0.086, 0.0245], [0.0035, 0.0785, 0.0235], [-0.004, 0.0785, 0.0235]], 0.0017, COPPER, { ...SHINE, rough: 0.28, rad: 6 }, 16);
  f.hose([[0.0345, 0.0945, 0.0165], [0.0375, 0.1005, 0.0175], [0.0415, 0.103, 0.0125], [0.043, 0.103, 0.004]], 0.0021, COPPER, { ...SHINE, rough: 0.28, rad: 6 }, 7);
  f.box(0.0135, 0.0115, 0.006, 0.0012, '#d8dade', 0.0235, 0.0795, 0.036, { rough: 0.5, tex: 'none' }); f.box(0.0105, 0.0022, 0.0005, 0, tc, 0.0235, 0.0815, 0.0392, { ao: 0 }); f.box(0.0105, 0.0016, 0.0005, 0, INK, 0.0235, 0.0776, 0.0392, { ao: 0 });
  // Бирка на нижней губе рамы и винты по углам
  sticker(f, TAGS, 0.0525, 0.0075, '#c5c0b0', -0.012, 0.0607, 0.0362, { sub: [0, 0, 1, 3.34], rough: 0.5, tex: 'none', ao: 0 });
  for (const [x, y] of [[-0.0525, 0.129], [0.0525, 0.129]]) screw(f, 0.0032, x, y, 0.0358, { kind: 'cross', seg: 8 });
}

/** Ниша раздачи на левом боку: стальной фартук, подписи, лоток с решёткой. */
export function niche(f: Forge, fp: boolean) {
  const s = fp ? 3 : 2;
  f.at(-0.0612, 0, 0, { ry: LEFT }, () => {
    f.prism(roundRect(0.139, 0.0555, 0.011, s, -0.11, 0.0985), 0.0085, NAVY, 0, 0, 0.0032, { ...PLASTIC, bevel: fp ? 0.0024 : 0, holeBevel: fp ? 0.0012 : 0, back: false, holes: [roundRect(0.123, 0.0405, 0.006, fp ? 2 : 0, -0.11, 0.0975)] });
    f.box(0.123, 0.0405, 0.0006, 0, '#8d95a5', -0.11, 0.0975, 0.0007, { ...STEEL, rough: 0.42, metal: 0.6, ao: 0.1 });
    if (fp) for (const i of [0, 1]) sticker(f, TAGS, 0.0385, 0.0116, WHITE, -0.11, 0.108 - i * 0.0145, 0.0012, { sub: [i, 1.13, 2, 3.2], rough: 0.4, tex: 'none', ao: 0 });
  });
  // Лоток: решётка над тёмной ванночкой
  f.at(-0.0815, 0.0645, -0.11, { rx: LEFT }, () => {
    f.prism(roundRect(0.0405, 0.126, 0.007, s), 0.011, GRAPH, 0, 0, -0.0035, { ...PLASTIC, bevel: fp ? 0.0018 : 0 });
    if (fp) { f.prism(roundRect(0.035, 0.1205, 0.005, 2), 0.0016, CHROME, 0, 0, 0.0028, { ...STEEL, rough: 0.3, bevel: 0.0005, back: false, holes: slots(10, 0.026, 0.0062, 0.0114, { vertical: true, seg: 1 }) }); f.add(new THREE.PlaneGeometry(0.03, 0.116), '#07090d', 0, 0, 0.0022, VOID); }
    else for (let i = 0; i < 6; i++) f.box(0.03, 0.006, 0.001, 0, CHROME, 0, (i - 2.5) * 0.0185, 0.0024, STEEL);
  });
}

/** Краник: хромированный носик и цветная лапка. Начало координат — у стенки, вода течёт вниз. */
export function tap(f: Forge, color: string, fp: boolean) {
  const n = fp ? 12 : 8;
  f.at(0, 0, 0, { ry: LEFT }, () => {
    f.turned([[0.0092, 0], [0.0092, 0.0022], [0.0066, 0.0036], [0.0062, 0.0185]].reverse(), CHROME, 0, 0, 0, SHINE, n);
    if (fp) f.turned([[0.0074, 0.0098], [0.0082, 0.0088], [0.0082, 0.0058], [0.0074, 0.0048]], color, 0, 0, 0, { rough: 0.25, tex: 'none' }, n);
  });
  f.at(-0.0225, 0, 0, { rx: LEFT }, () => {
    f.turned(fp ? [[0, 0.0098], [0.0062, 0.0094], [0.0086, 0.0066], [0.0088, 0.001], [0.0078, -0.0065], [0.0058, -0.0115], [0.0055, -0.0262], [0.0066, -0.0275], [0.0066, -0.0308], [0.0042, -0.0308], [0.004, -0.024]] : [[0, 0.0098], [0.0085, 0.008], [0.0056, -0.0125], [0.006, -0.031], [0, -0.031]], CHROME, 0, 0, 0, SHINE, n);
  });
  // Лапка: широкая, с выемкой под палец, стоит на штоке
  f.rod(0.0028, 0.008, CHROME, -0.0225, 0.0125, 0, { ...SHINE, rx: RIGHT }, fp ? 8 : 5);
  f.slab(fillet([[-0.0095, 0], [0.0095, 0, 0.002], [0.0105, 0.0045, 0.002], [0.004, 0.0058, 0.008], [-0.004, 0.0058, 0.008], [-0.0105, 0.0045, 0.002]], fp ? 2 : 0), 0.0275, fp ? 0.0017 : 0, color, -0.0275, 0.0155, 0, { rough: 0.22, tex: 'none', rz: 0.16 });
}

/** Ворот под бутыль: воронка, прокладка, светящееся кольцо. */
export function collar(f: Forge, fp: boolean) {
  const n = fp ? 30 : 20;
  f.at(BOT.x, 0.1435, BOT.z, { rx: LEFT }, () => {
    f.turned(fp ? [[0.0285, 0.0115], [0.0318, 0.0165], [0.0345, 0.0176], [0.0458, 0.0168], [0.0492, 0.0145], [0.0535, 0.008], [0.0548, 0]] : [[0.0285, 0.0115], [0.034, 0.0174], [0.0465, 0.0165], [0.0548, 0]], BLUE, 0, 0, 0, PLASTIC, n);
    f.torus(0.0545, 0.0021, INK, 0, 0, 0.0036, { ...RUBBER, tex: 'none' }, n, 3); f.torus(0.0288, 0.0034, INK, 0, 0, 0.0118, { ...RUBBER, tex: 'none' }, fp ? 20 : 10, 3);
    f.turned([[0.0418, 0.0176], [0.0442, 0.0173]], '#6fe0ff', 0, 0, 0, { glow: 0.9, ao: 0 }, n); f.add(new THREE.CircleGeometry(0.031, fp ? 18 : 8), '#0a0c12', 0, 0, 0.0062, VOID);
  });
}

/** Манометр лицом к стрелку: латунный корпус, тройник, циферблат. */
export function gauge(f: Forge, fp: boolean) {
  const n = fp ? 30 : 16, R = DIAL.r;
  f.at(DIAL.x, DIAL.y, DIAL.z, { rx: DIAL.rx }, () => {
    f.turned(fp ? [[R - 0.0042, 0.009], [R - 0.0036, 0.0132], [R - 0.0022, 0.0148], [R - 0.0004, 0.0142], [R, 0.0122], [R, 0.0072], [R - 0.0012, 0.0064], [R - 0.0012, -0.0022], [R - 0.0042, -0.0062], [0.012, -0.0082], [0, -0.0082]] : [[R - 0.0042, 0.009], [R - 0.0022, 0.0148], [R, 0.0122], [R - 0.0012, -0.0022], [0, -0.0082]], BRASS, 0, 0, 0, YELLOW, n);
    f.add(onArt(new THREE.CircleGeometry(R - 0.0038, n), FACE), '#c9ccc8', 0, 0, 0.0094, { rawUv: true, rough: 0.5, tex: 'none', ao: 0.08 });
  });
  // Ножка с гайкой врастает в крышку
  f.at(DIAL.x, 0.1435, DIAL.z - 0.0085, { rx: LEFT }, () => { f.rod(0.005, 0.014, BRASS, 0, 0, 0.0055, YELLOW, fp ? 10 : 6); f.prism(Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.0472) * 0.0088, Math.sin(i * 1.0472) * 0.0088]), 0.0062, BRASS, 0, 0, 0.0036, { ...YELLOW, bevel: fp ? 0.0008 : 0, crease: 20, back: false }); });
}
export function needle(f: Forge) {
  f.prism([[0.0011, -0.0065], [0.0011, 0.004], [0.0003, 0.0175], [-0.0003, 0.0175], [-0.0011, 0.004], [-0.0011, -0.0065]], 0.0008, '#c3202c', 0, 0, 0, { rough: 0.3, tex: 'none', ao: 0 });
  f.turned([[0, 0.0022], [0.0022, 0.0018], [0.0032, 0.0004]], BRASS, 0, 0, 0, { ...GOLD, tex: 'none', ao: 0 }, 10);
}

/** Табло температуры рядом с манометром. */
export function display(f: Forge, fp: boolean) {
  f.at(0.0335, 0.1545, 0.0215, { rx: -0.42 }, () => {
    f.box(0.0475, 0.0205, 0.0165, fp ? 0.0045 : 0.002, WHITE, 0, 0, -0.0055, { ...GLOSS, seg: fp ? 2 : 1 }); f.prism(roundRect(0.0415, 0.0148, 0.0025, fp ? 2 : 0), 0.0012, '#07080c', 0, 0, 0.003, { rough: 0.1, tex: 'none', back: false, ao: 0 });
    for (const i of [0, 1]) sticker(f, LEDS, 0.0204, 0.0116, i ? '#5cc8ff' : '#ff4a3d', i ? 0.0102 : -0.0098, 0, 0.0038, { sub: [i, 0, 2, 1], glow: FX.mask + 1.5, ao: 0 });
  });
}

/** Помпа-гармошка: стоит на месте, а при стрельбе её плющит по вертикали. Начало координат — у крышки корпуса. */
export function pump(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 18 : 9, folds = fp ? 5 : 3, H = 0.031, prof: number[][] = [];
  f.at(0, 0, 0, { rx: LEFT }, () => {
    for (let i = 0; i <= folds; i++) { const z = 0.006 + H * (1 - i / folds); prof.push([0.0118, z]); if (i < folds) prof.push([0.0172, z - H / folds / 2]); }
    f.turned(prof, '#1f63cf', 0, 0, 0, { rough: 0.36, tex: 'none', tint: (p, c) => { const r = Math.hypot(p.x, p.z); c.multiplyScalar(0.55 + 0.45 * Math.min(1, Math.max(0, (r - 0.0118) / 0.0054))); } }, n);
    f.turned(fp ? [[0, 0.0475], [0.0115, 0.0466], [0.0148, 0.045], [0.0165, 0.0418], [0.0165, 0.0378], [0.0115, 0.0362]] : [[0, 0.0475], [0.0145, 0.0455], [0.0165, 0.0375], [0.0115, 0.0362]], tc, 0, 0, 0, { rough: 0.24, tex: 'none' }, n);
  });
}
/** Основание помпы и гибкая подводка в стальной оплётке: от помпы вокруг правого борта к стволу. */
export function plumbing(f: Forge, fp: boolean) {
  f.at(PUMP.x, PUMP.y - 0.0045, PUMP.z, { rx: LEFT }, () => { f.turned([[0.0122, 0.0108], [0.0178, 0.0104], [0.0196, 0.0085], [0.0196, 0.0018], [0.0215, 0.0008], [0.0215, -0.004]], CHROME, 0, 0, 0, STEEL, fp ? 22 : 9); });
  const path = [[0.058, 0.121, -0.018], [0.077, 0.1255, -0.022], [0.101, 0.108, -0.045], [0.111, 0.062, -0.115], [0.101, 0.026, -0.2], [0.07, 0.032, -0.272], [0.045, 0.068, -0.29], [0.0265, 0.09, -0.29]], a = path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  // Красная и синяя нить в оплётке — без них подводка не настоящая
  f.hose(path, 0.0078, '#9aa2af', { rough: 0.34, metal: 0.8, tex: 'braid', texS: 0.62, texK: 0.9, rad: fp ? 9 : 5 }, fp ? 24 : 9);
  const ends: [THREE.Vector3, THREE.Vector3][] = [[a[0], a[1].clone().sub(a[0])], [a[7], a[6].clone().sub(a[7])]];
  for (const [p, d] of ends) f.at(p.x, p.y, p.z, { dir: [d.x, d.y, d.z] }, () => { f.turned([[0.0085, 0.0225], [0.0094, 0.0205], [0.0094, 0.0115]], CHROME, 0, 0, 0, SHINE, fp ? 14 : 7); f.prism(Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.0472) * 0.0122, Math.sin(i * 1.0472) * 0.0122]), 0.0115, BRASS, 0, 0, 0.0058, { ...YELLOW, bevel: fp ? 0.0012 : 0, crease: 20 }); });
}

/** Пожарный ствол: фланец, кран, накатная муфта, латунный наконечник в резине. */
export function barrel(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 22 : 16, y = 0.1;
  f.turned(fp ? [[0.0385, -0.2275], [0.0385, -0.2365], [0.036, -0.2385], [0.0235, -0.2385]] : [[0.0385, -0.2275], [0.0385, -0.2385], [0.0235, -0.2385]], CHROME, 0, y, 0, STEEL, n);
  f.turned([[0.0232, -0.2385], [0.0232, -0.296]], CHROME, 0, y, 0, SHINE, n);
  f.turned(fp ? [[0.0232, -0.25], [0.0266, -0.251], [0.0266, -0.256], [0.0232, -0.257]] : [[0.0268, -0.25], [0.0268, -0.257]], tc, 0, y, 0, { rough: 0.25, glow: 0.15 }, n);
  // Муфта: накатка между двумя буртами
  f.turned(fp ? [[0.0232, -0.291], [0.0312, -0.294], [0.0312, -0.299], [0.0296, -0.3005]] : [[0.0232, -0.291], [0.0312, -0.2945], [0.0296, -0.3005]], BRASS, 0, y, 0, YELLOW, n); f.turned([[0.0296, -0.3005], [0.0296, -0.3245]], BRASS, 0, y, 0, { ...YELLOW, tex: 'knurl', texS: 1.15 }, n);
  f.turned(fp ? [[0.0296, -0.3245], [0.0312, -0.326], [0.0312, -0.3305], [0.0245, -0.336], [0.0205, -0.39]] : [[0.0296, -0.3245], [0.0312, -0.329], [0.0245, -0.336], [0.0205, -0.39]], BRASS, 0, y, 0, YELLOW, n);
  // Синий резиновый отбойник и раструб
  f.turned(fp ? [[0.0205, -0.379], [0.0258, -0.3812], [0.0286, -0.39], [0.0292, -0.398], [0.0275, -0.406], [0.0215, -0.41]] : [[0.0205, -0.379], [0.0292, -0.394], [0.0292, -0.402], [0.0215, -0.41]], BLUE, 0, y, 0, { ...RUBBER, rough: 0.6, tex: 'none' }, n);
  f.turned(fp ? [[0.0208, -0.41], [0.0215, -0.42], [0.0268, -0.4375], [0.0282, -0.4435], [0.0256, -0.4465], [0.0178, -0.42]] : [[0.0208, -0.41], [0.0282, -0.4415], [0.0256, -0.4465], [0.0178, -0.42]], BRASS, 0, y, 0, YELLOW, n);
  f.add(new THREE.CircleGeometry(0.0185, 14), '#07222e', 0, y, -0.42, { ...VOID, ry: Math.PI });
  // Рычаг крана сверху ствола
  if (fp) { f.at(0, y + 0.0232, -0.272, { rx: LEFT }, () => f.turned([[0, 0.0078], [0.005, 0.0074], [0.0062, 0.0055], [0.0062, -0.002]], CHROME, 0, 0, 0, SHINE, 12)); f.box(0.0075, 0.0042, 0.0375, 0.0016, '#c3202c', 0, y + 0.0325, -0.2855, { rough: 0.25, tex: 'none', rx: -0.12 }); }
}

/** Передняя рукоять под стволом. */
export function foregripBody(f: Forge, tc: string, fp: boolean) {
  f.slab(fillet([[-0.232, 0.076], [-0.232, 0.057, 0.004], [-0.292, 0.0535, 0.006], [-0.349, 0.0535, 0.005], [-0.349, 0.072, 0.004], [-0.3, 0.079]], fp ? 2 : 1), 0.0335, fp ? 0.0025 : 0, GRAPH, 0, 0, 0, ANOD);
  f.at(0, 0.0545, -0.3185, { rx: LEFT + 0.12 }, () => {
    const n = fp ? 7 : 3, wave = (t: number) => (fp ? 0.0026 * Math.sin(Math.min(1, Math.max(0, (t - 0.08) / 0.84)) * Math.PI * 3) ** 2 : 0);
    f.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return { z: -t * 0.084, w: 0.0315 + 0.0035 * Math.sin(t * Math.PI), h: 0.0375 + 0.004 * Math.sin(t * Math.PI) - wave(t), p: 3 }; }), BLUE, 0, 0, 0, { ...SOFT, tex: 'stipple', texK: 0.7 }, fp ? 11 : 7);
    f.loft([{ z: -0.0835, w: 0.034, h: 0.0405, p: 3 }, { z: -0.0845, w: 0.0375, h: 0.0445, p: 3 }, { z: -0.0905, w: 0.0375, h: 0.0445, p: 3 }, { z: -0.0935, w: 0.032, h: 0.038, p: 3 }], tc, 0, 0, 0, { rough: 0.35 }, fp ? 12 : 7);
  });
}

/** Приклад из водопроводной трубы, стопка стаканчиков и поручень под левую руку: только у модели в чужих руках. */
export function stock(f: Forge) {
  // Персонаж несёт кулер в обнимку: его ладонь ложится на нижнее левое ребро, без поручня она сжимала бы воздух
  f.at(-0.071, 0.05, 0, {}, () => {
    f.turned([[0, -0.156], [0.0195, -0.156], [0.0195, -0.163]], CHROME, 0, 0, 0, SHINE, 9); f.turned([[0.0165, -0.163], [0.0188, -0.185], [0.0188, -0.268], [0.0165, -0.29]], BLUE, 0, 0, 0, { ...SOFT, tex: 'ribs', texK: 0.8 }, 9);
    f.turned([[0.0195, -0.29], [0.0195, -0.299], [0.012, -0.304], [0, -0.304]], CHROME, 0, 0, 0, SHINE, 9); f.box(0.062, 0.011, 0.014, 0, GRAPH, 0.035, 0.013, -0.2915, ANOD);
  });
  f.tube([[0, 0.118, 0.03], [0, 0.128, 0.12], [0, 0.124, 0.232], [0, 0.085, 0.262], [0, 0.04, 0.245], [0, 0.052, 0.12], [0, 0.066, 0.03]], 0.0112, CHROME, SHINE, 16, 7);
  f.slab(fillet([[0.248, 0.142], [0.274, 0.14, 0.01], [0.278, 0.085], [0.272, 0.024, 0.01], [0.248, 0.022]], 1), 0.042, 0.005, INK, 0, 0, 0, { ...RUBBER, tex: 'stipple' });
  f.at(0.079, 0.075, -0.045, { rx: LEFT }, () => { f.turned([[0.0195, 0], [0.0195, 0.07]].reverse(), '#7fa9c4', 0, 0, 0, { rough: 0.12, tex: 'none' }, 10); for (let i = 0; i < 3; i++) f.turned([[0.0175 - i * 0.0004, 0.082 + i * 0.008], [0.0165 - i * 0.0004, 0.074 + i * 0.008]], '#c9c5b8', 0, 0, 0, { rough: 0.8 }, 10); f.add(new THREE.CircleGeometry(0.0165, 10), '#8f8b80', 0, 0, 0.0965, { rough: 0.8 }); });
}

/** То, что снимают вместе с бутылью: крышка с язычком и записка от коллектива на боку. Начало — низ горлышка. */
export function bottleTrim(f: Forge, fp: boolean) {
  f.at(0, 0, 0, { rx: LEFT }, () => { f.turned(fp ? fillet([[0.0172, 0.0175], [0.0212, 0.0172, 0.001], [0.0222, 0.0145], [0.0222, -0.0035, 0.0016], [0.019, -0.006, 0.0012], [0, -0.006]], 1, false) : [[0.0172, 0.0175], [0.0222, 0.0145], [0.0222, -0.0035], [0, -0.006]], BLUE, 0, 0, 0, { rough: 0.3, tex: fp ? 'ribs' : 'none', texS: 0.32, texK: 0.6 }, fp ? 22 : 10); });
  // Записка держится верхним краем, низ отстал и загнулся
  const g = new THREE.PlaneGeometry(1, 1, fp ? 6 : 2, fp ? 5 : 1), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), a = 1.62 - u * 0.44 + (v - 0.5) * 0.02, r = 0.0774 + 0.0085 * (0.5 - v) ** 3 + 0.0006; p.setXYZ(i, Math.cos(a) * r, 0.1675 + v * 0.0335 + u * 0.0012, Math.sin(a) * r); }
  g.computeVertexNormals(); f.add(onArt(g, NOTE), '#d9b92e', 0, 0, 0, { rawUv: true, rough: 0.8, texK: 0.4, wear: 0, ao: 0 });
}
