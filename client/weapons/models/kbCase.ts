/**
 * Корпус Механической клавиатуры: две половины фрезерованного алюминия со светящейся прокладкой, крутилка, экранчик,
 * ручка от сейфа под синей изолентой, витой провод. Лицом в −X, торцом к руке; лепится лежащей: x — вдоль, y — вверх, +z — к клавишам.
 */
import * as THREE from 'three';
import { FONT, rr, text } from './atlas';
import { dress, ink, stick } from './deskArt';
import { ANOD, type Forge, FX, fillet, METAL, type Opt, prism, roundRect, RUBBER, STEEL, VOID } from './forge';
import { screw, rivet, slots } from './hardware';
import { coffee, KB, keyAt, LOST, MID } from './keycaps';
import { band, chamfer, coil, type Knot, rows, wrap } from './rings';

const { h: H, len: LEN, PLATE, YC } = KB;
const OLED = ink('kb/oled', 1344, 0, 3, 232, 34, (g, w, h) => {
  g.fillStyle = '#fff'; g.font = `900 21px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('240', 5, h / 2 + 1, 46);
  g.font = `700 10px ${FONT}`; g.fillText('УДАРОВ', 54, 11, 52); g.fillText('В МИНУТУ', 54, 24, 52);
  // Осциллограмма нервов соседа
  g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 44; i++) { const k = i / 44, a = Math.sin(k * 40) * Math.exp(-(((k * 3) % 1) * 4)) * 13; g.lineTo(114 + k * 74, h / 2 - a); } g.stroke();
  g.strokeRect(196.5, 5, 30, 24); g.fillRect(200, 22, 5, 4); g.fillRect(207, 17, 5, 9); g.fillRect(214, 12, 5, 14); g.fillRect(221, 8, 3, 18);
});
const BRAND = ink('kb/brand', 1344, 104, 3, 190, 34, (g, w, h) => {
  g.save(); g.transform(1, 0, -0.18, 1, 6, 0); text(g, 'КЛАЦ', 46, h / 2 + 1, 28, '#fff', 82); text(g, '9000', 130, h / 2 + 1, 28, '#fff', 70); g.restore();
  g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) g.fillRect(178 + i * 5 - 6, 8 + i * 3, 2.4, h - 14);
});
/** Рамка с жизненным опытом: те же следы кружки, что на клавишах, и потёки через край. */
const GRIME = ink('kb/grime', 1344, 208, 2.98, 236, 94, (g, w, h) => {
  const u = (w / LEN) * KB.U;
  g.save(); g.translate(w / 2 - 7.5 * u, h / 2 - (YC / KB.U + 2.5) * u); g.scale(u, u); coffee(g); g.restore();
  for (const [x, l, q] of [[60, 7, 1.5], [71, 10, 1.1], [163, 6, 1.4]]) { rr(g, x, h - 11, q, l + 4, q / 2, 'rgba(84,44,14,.62)'); }
});

const MOTTO = ink('kb/motto', 0, 532, 2, 330, 110, (g, w) => {
  // Протравлено лазером: рыхлая тёмная надпись с блестящим краем
  const line = (s: string, y: number, px: number, k = 900) => { text(g, s, w / 2 + 0.7, y + 0.8, px, 'rgba(255,255,255,.75)', w - 12, k); text(g, s, w / 2, y, px, '#20232c', w - 12, k); };
  line('НЕ БИТЬ ПО ЛИЦУ', 24, 31); line('(по остальному — гарантия 14 дней)', 50, 14, 700); line('СВИТЧИ: СИНИЕ · СОСЕДИ: ТОЖЕ', 71, 14, 700);
  g.fillStyle = '#20232c'; for (let i = 0, x = 60; x < 268; i++) { const b = ((i * 7919) % 5) * 0.6 + 0.8; g.fillRect(x, 86, b, 14); x += b + ((i * 104729) % 3) * 0.8 + 1; } line('S/N 0xDEADBEEF', 105, 6.5, 700);
});

const SHELL = '#4c5265', RAW = '#8b92a1', INK = '#14161e', TAPE = '#1f4fc4', CRUMB = '#cf9f5c';
/** Уровни по толщине: верх рамки, стык половин, дно. */
const TOP = 0.0092, SPLIT = -0.0022, GLOWT = -0.0054, BOTTOM = -0.0185;
const wave = (p: THREE.Vector3) => p.z * 2.2 + p.y * 1.5;
const RAWALU: Opt = { rough: 0.46, metal: 0.92, tex: 'cast', texK: 0.22, texS: 0.4, wear: 0.4 }, CUT: Opt = { rough: 0.14, metal: 1, tex: 'none', wear: 0, ao: 0 };

export function chassis(f: Forge, tc: string, fp: boolean) {
  const q = fp ? 4 : 2, rim = roundRect(LEN, H, 0.012, q), field = roundRect(15 * KB.U + 0.0034, 5 * KB.U + 0.0034, 0.0032, fp ? 2 : 1, 0, YC), strip = (KB.YC + 2.5 * KB.U + 0.0017 + H / 2) / 2;
  f.at(0, 0, MID, { ry: -Math.PI / 2 }, () => {
    // Верхняя половина: анодированная рамка с алмазной фаской снаружи и вокруг клавиш
    f.add(dress(prism(rim, TOP - SPLIT, { bevel: 0.0018, holeBevel: 0.0009, back: false, holes: [field] }), GRIME), SHELL, 0, 0, (TOP + SPLIT) / 2, { ...STEEL, rough: 0.46, metal: 0.82, wear: 0.1, rawUv: true, texK: 0.42, shade: (p) => (Math.abs(p.y - YC) < 2.5 * KB.U + 0.0012 && Math.abs(p.z - MID) < 7.5 * KB.U + 0.0012 && -p.x < TOP - 0.001 ? 0.75 : 0) });
    f.add(chamfer(rim, 0.0018, TOP + 0.00014), '#dfe5f0', 0, 0, 0, CUT);
    f.add(chamfer(field, 0.0009, TOP + 0.00012, true), '#dfe5f0', 0, 0, 0, CUT);
    // Прокладка из матового акрила: свет сочится по всему периметру
    f.add(band(rim, GLOWT, SPLIT, 0.0011), '#fff', 0, 0, 0, { glow: FX.rainbow + 0.95, phase: wave });
    // Нижняя половина: голый алюминий, тяжёлая, с глубокой фаской
    f.prism(rim, GLOWT - BOTTOM, RAW, 0, 0, (GLOWT + BOTTOM) / 2, { ...RAWALU, bevel: 0.0042, seg: fp ? 2 : 1, shade: () => 0.05 });
    f.add(chamfer(rim, 0.0007, GLOWT + 0.00004), '#eef2f8', 0, 0, 0, CUT);
    // Пластина под клавишами светится тускло: основное делает свет на боках колпачков
    f.add(new THREE.PlaneGeometry(15 * KB.U + 0.003, 5 * KB.U + 0.003), '#fff', 0, YC, PLATE, { glow: FX.rainbow + 0.32, phase: wave });
    f.add(band(field, PLATE, TOP - 0.0008, 0.0002, true), '#fff', 0, 0, 0, { glow: FX.rainbow + 0.16, phase: wave });
    panel(f, tc, strip, fp);
    lostKey(f, fp);
    const bolt = (x: number, y: number) => (fp ? screw(f, 0.0032, x, y, TOP - 0.0006, { kind: 'hex', seg: 10, h: 0.0014, color: '#79818f', mat: { rough: 0.42 } }) : rivet(f, 0.0032, x, y, TOP - 0.0004, '#c5ccd8'));
    for (const s of [-1, 1]) { bolt(s * (LEN / 2 - 0.0085), -H / 2 + 0.0085); bolt(s * (LEN / 2 - 0.0085), H / 2 - 0.0085); }
    back(f, tc, fp);
  });
}

/** Полка над цифрами: гравировка, экранчик, лампочки, крутилка. */
function panel(f: Forge, tc: string, y: number, fp: boolean) {
  stick(f, BRAND, 0.092, 0.0165, SHELL, -0.148, y + 0.0002, TOP + 0.0002, { ...STEEL, rough: 0.3, texK: 0.4, ao: 0 });
  // Экран утоплен в рамку: чёрное стекло, под ним пиксели
  const w = 0.128, h = 0.0186, x = 0.012;
  f.prism(roundRect(w + 0.004, h + 0.004, 0.0036, 2), 0.0012, INK, x, y, TOP + 0.0002, { rough: 0.3, metal: 0.5, tex: 'none', bevel: 0.0004, back: false, holes: [roundRect(w, h, 0.0022, 1)], ao: 0 });
  f.add(new THREE.PlaneGeometry(w + 0.001, h + 0.001), '#04050a', x, y, TOP + 0.0002, { rough: 0.05, metal: 0.2, tex: 'none', ao: 0 });
  stick(f, OLED, 0.119, 0.0174, '#9fe8ff', x, y, TOP + 0.0004, { glow: FX.mask + 1.05, ao: 0 });
  for (let i = 0; i < 3; i++) f.prism(roundRect(0.0062, 0.0026, 0.00125, 1), 0.0009, ['#8dff4a', '#ffd23f', tc][i], 0.104, y + 0.0062 - i * 0.0062, TOP + 0.0004, { glow: i === 1 ? 0.12 : 1, rough: 0.3, back: false, bevel: 0 });
  knob(f, tc, 0.171, y, fp);
}
function knob(f: Forge, tc: string, x: number, y: number, fp: boolean) {
  const n = fp ? 28 : 12, r = 0.0122, z = TOP, t = 0.0128;
  f.at(x, y, z, {}, () => {
    f.turned([[r + 0.0021, 0.0001], [r + 0.0015, 0.0011], [r + 0.0002, 0.0011]], '#0b0c12', 0, 0, 0, { rough: 0.4, tex: 'none' }, n);
    f.turned([[r + 0.0007, 0.0024], [r + 0.0007, 0.001]], '#fff', 0, 0, 0, { glow: FX.rainbow + 0.9, phase: wave }, n);
    f.turned([[r, t * 0.82], [r, 0.0024]], '#8d95a4', 0, 0, 0, { ...METAL, tex: 'knurl', texK: 0.9, wear: 0 }, n);
    f.turned(fillet([[0, t - 0.0006], [r * 0.7, t - 0.0006], [r * 0.76, t], [r - 0.001, t], [r, t - 0.001], [r, t * 0.82]], 0, false), '#454a58', 0, 0, 0, { ...STEEL, rough: 0.48 }, n);
    f.box(0.0016, r * 0.5, 0.0006, 0, tc, r * 0.32, r * 0.32, t - 0.0004, { glow: 0.5, rz: -Math.PI / 4 });
  });
}

/** Гнездо выбитой клавиши: синий свитч во всей красе, вокруг — крошки. */
function lostKey(f: Forge, fp: boolean) {
  const { x, y } = keyAt(LOST), z = PLATE;
  f.at(x, y, z, {}, () => {
    // Клочок пластины с вырезом: по нему видно, что она стальная
    f.prism(roundRect(KB.U * 1.02, KB.U * 1.02, 0.001, 1), 0.0012, '#596072', 0, 0, 0.0006, { ...STEEL, rough: 0.4, back: false, holes: [roundRect(0.0214, 0.0214, 0.001, 1)], ao: 0.25 });
    f.prism(roundRect(0.0226, 0.0226, 0.0016, 1), 0.0022, '#15171f', 0, 0, 0.0021, { rough: 0.5, back: false, bevel: 0.0003, ao: 0.2 });
    // Прозрачная крышка сужается к штоку
    f.at(0, 0, 0.0032, {}, () => f.add(rows([roundRect(0.0212, 0.0212, 0.0016, 1).map(([a, b, c, d]): Knot => [a, b, 0, c, d, 0.25]), roundRect(0.0184, 0.0176, 0.0022, 1).map(([a, b, c, d]): Knot => [a, b, 0.0058, c, d, 0.35])]), '#8fa3bd', 0, 0, 0, { rough: 0.12, tex: 'none', glow: 0.12, ao: 0.1, wear: 0 }));
    f.prism(roundRect(0.0184, 0.0176, 0.0022, 1), 0.0006, '#a9bbd2', 0, 0, 0.0089, { rough: 0.1, tex: 'none', back: false, glow: 0.1, ao: 0, holes: [roundRect(0.0106, 0.0088, 0.0012, 1, 0, 0.0008)] });
    f.box(0.0104, 0.0086, 0.0032, 0.0006, '#1d63e8', 0, 0.0008, 0.0082, { rough: 0.3, glow: 0.1, tex: 'none', ao: 0 });
    // Крестовина штока
    const c = 0.0037, t = 0.00115;
    f.prism([[t, -c], [t, -t], [c, -t], [c, t], [t, t], [t, c], [-t, c], [-t, t], [-c, t], [-c, -t], [-t, -t], [-t, -c]], 0.0062, '#2b7bff', 0, 0.0008, 0.0126, { rough: 0.28, glow: 0.14, tex: 'none', back: false, bevel: 0.0003, ao: 0 });
    f.box(0.0056, 0.0026, 0.001, 0.0004, '#fff', 0, -0.0062, 0.0093, { glow: FX.rainbow + 1.1, phase: wave });
    if (fp) for (const s of [-1, 1]) f.box(0.0022, 0.0008, 0.0008, 0, '#d9b04a', s * 0.0062, 0.0066, 0.0094, { ...METAL, tex: 'none' });
  });
  crumbs(f, x, y, fp);
}
/** Крошки в щелях и семечка: археология рабочего места. */
function crumbs(f: Forge, x: number, y: number, fp: boolean) {
  const rand = (i: number) => { const s = Math.sin(i * 53.17 + 4.1) * 9871.13; return s - Math.floor(s); }, U = KB.U;
  const bit = (i: number, a: number, b: number, z: number, s: number) => { const g = new THREE.IcosahedronGeometry(s, 0), p = g.getAttribute('position') as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { const w = 0.62 + 0.5 * Math.abs(Math.sin(p.getX(k) * 9e3 + p.getY(k) * 7e3 + i)); p.setXYZ(k, p.getX(k) * w * 1.25, p.getY(k) * w, p.getZ(k) * w * 0.75); } g.computeVertexNormals(); f.add(g, ['#dcb27a', CRUMB, '#ead0a0', '#b07a3e'][i % 4], a, b, z, { rough: 0.9, tex: 'cast', wear: 0, ao: 0.1, rx: i, rz: i * 2.3 }); };
  for (let i = 0; i < 4; i++) bit(i, x + (rand(i) - 0.5) * U * 0.9, y - U * 0.42 + rand(i + 9) * 0.004, PLATE + 0.0024, 0.0011 + rand(i + 5) * 0.0011);
  if (!fp) return;
  // На перекрёстках клавиш, где пальцами не достать
  for (let i = 4; i < 17; i++) { const row = 1 + Math.floor(rand(i) * 4), a = (rand(i + 20) - 0.5) * 14 * U; bit(i, a, YC + (2.5 - row) * U + (rand(i + 40) - 0.5) * 0.002, KB.BASE + 0.0018 + rand(i + 3) * 0.003, 0.0011 + rand(i + 60) * 0.0013); }
  for (let i = 17; i < 21; i++) bit(i, -0.02 + rand(i) * 0.1, YC - 2.5 * U - 0.0048 + rand(i + 1) * 0.003, TOP + 0.0006, 0.0009 + rand(i + 2) * 0.0009);
  // Семечка
  const s = rows([[[0, 0.0068, 0, 0, 1, 0]], ...[0.4, 0.9, 1, 0.62].map((r, i) => Array.from({ length: 8 }, (_, j): Knot => { const a = (j / 8) * 6.2832; return [Math.cos(a) * r * 0.0034, 0.0046 - i * 0.0032, Math.sin(a) * r * 0.0016, Math.cos(a) * 0.5, 0.2 - i * 0.15, Math.sin(a)]; })), [[0, -0.0062, 0, 0, -1, 0]]]);
  f.add(s, '#23222a', -2.52 * U, YC + 0.45 * U, KB.BASE + 0.0062, { rough: 0.45, wear: 0, tex: 'none', rx: 0.5, rz: 0.35, ao: 0, tint: (p, c) => { if (Math.sin(p.z * 5200) > 0.35) c.set('#e9e2d2'); } });
}

/** Изнанка: стальной груз с гравировкой, ножки, винты. */
function back(f: Forge, tc: string, fp: boolean) {
  f.at(0, 0, BOTTOM, { ry: Math.PI }, () => {
    const plate = roundRect(0.286, 0.104, 0.016, fp ? 3 : 2, 0, -0.006);
    f.prism(plate, 0.0016, '#c2c8d3', 0, 0, 0.0004, { ...STEEL, rough: 0.24, bevel: 0.0007, back: false }); f.add(chamfer(plate, 0.0007, 0.0013), '#f1f4fa', 0, 0, 0, CUT);
    stick(f, MOTTO, 0.262, 0.087, '#c2c8d3', 0, -0.006, 0.0014, { ...STEEL, rough: 0.24, ao: 0 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * 0.194, y = t * 0.062; f.prism(roundRect(0.046, 0.017, 0.0084, fp ? 3 : 1), 0.004, '#17181f', x, y, 0.0016, { ...RUBBER, bevel: 0.0012, back: false, tex: 'stipple', texK: 0.5 }); rivet(f, 0.0036, s * 0.212, t * 0.028, 0, '#d5dbe5'); }
    f.prism(slots(6, 0.0022, 0.03, 0.0062, { skew: 0.012 })[0], 0.0004, tc, 0, 0, 0, { back: false });
    for (const c of slots(5, 0.0026, 0.017, 0.0068, { x: 0.186, skew: 0.008 })) f.prism(c, 0.0005, tc, 0, 0, 0.0002, { rough: 0.4, back: false, tex: 'none' });
  });
}

/** Ручка: стальная дуга на фрезерованных проушинах, посередине — синяя изолента. Вертикальный участок проходит через начало координат. */
export function handle(f: Forge, fp: boolean) {
  const h = 0.0595, z = KB.z0, x = 0.0045;
  f.hose([[x, h, z - 0.002], [x, h, z + 0.018], [x * 0.7, h - 0.001, -0.024], [x * 0.2, h - 0.0075, -0.0065], [0, h - 0.02, 0], [0, 0, 0.0014], [0, -h + 0.02, 0], [x * 0.2, -h + 0.0075, -0.0065], [x * 0.7, -h + 0.001, -0.024], [x, -h, z + 0.018], [x, -h, z - 0.002]], 0.0098, '#7f8798', { ...STEEL, rough: 0.34, wear: 0, rad: fp ? 10 : 7 }, fp ? 30 : 18);
  // Изолента: намотана внахлёст, на концах съехала
  f.rod(0.015, 0.084, TAPE, 0, -0.001, 0.0008, { rx: Math.PI / 2, rough: 0.4 }, fp ? 14 : 8);
  f.add(wrap(0.0151, -0.0435, 0.0415, fp ? 8 : 4, 0.0005, fp ? 14 : 8), TAPE, 0, 0, 0.0008, { rough: 0.34, tex: 'grain', texK: 0.35, wear: 0.2, texS: 0.7 });
  for (const s of [-1, 1]) f.at(0, s * 0.0418 - 0.001, 0.0008, { rx: -s * Math.PI / 2 }, () => f.turned([[0.0097, 0.0021], [0.0148, 0.0016], [0.0152, -0.002]], s > 0 ? '#1a43a8' : TAPE, 0, 0, 0, { rough: 0.4, tex: 'none' }, fp ? 14 : 8));
  // Проушины с винтами
  for (const s of [-1, 1]) {
    f.at(x, s * h, z + 0.0005, {}, () => {
      f.prism(roundRect(0.0225, 0.026, 0.0055, fp ? 3 : 1), 0.009, RAW, 0, 0, 0.0042, { ...RAWALU, bevel: 0.0014, back: false });
      f.turned([[0.0099, 0.0135], [0.0122, 0.0128], [0.0128, 0.0116], [0.0128, 0.008]], '#8d95a4', 0, 0, 0, STEEL, fp ? 18 : 9);
    });
    if (fp) for (const t of [-1, 1]) screw(f, 0.0024, x - 0.0112, s * h + t * 0.0082, z + 0.005, { ry: -Math.PI / 2, kind: 'hex', seg: 8, h: 0.0012 });
  }
}

export const CORD = { link: 0.02, R: 0.0066, r: 0.0026, at: [0.0045, -0.0815, KB.z0 + 0.0135] as const };
/** Гнездо на торце, куда ввинчен провод. */
export function socket(f: Forge, tc: string, fp: boolean) {
  const [x, y, z] = CORD.at, n = fp ? 14 : 8;
  f.at(x, y, z, {}, () => { f.turned([[0.0036, 0.001], [0.0056, 0.0006], [0.0062, -0.0008], [0.0062, -0.0035]], tc, 0, 0, 0, { rough: 0.5 }, n); f.turned([[0.0068, -0.0032], [0.0082, -0.0038], [0.0082, -0.0105]], '#cfd6e1', 0, 0, 0, { ...METAL, tex: 'knurl' }, n); f.turned([[0.0092, -0.0102], [0.0092, -0.014]], '#aeb6c4', 0, 0, 0, STEEL, 6); });
}
export const cordLink = (tc: string, fp: boolean) => (f: Forge) => { f.add(coil(CORD.R, CORD.r, CORD.link, 3, fp ? 8 : 6, fp ? 4 : 3), tc, 0, 0, 0, { rough: 0.42, tex: 'none', wear: 0, ao: 0, tint: (p, c) => c.multiplyScalar(0.62 + 0.38 * Math.min(1, (Math.hypot(p.x, p.y) / CORD.R) ** 2 * 0.8)) }); };
/** Конец провода: авиационный разъём, короткий хвост и USB-C, который не помешало бы почистить. */
export const cordTip = (tc: string, fp: boolean) => (f: Forge) => {
  const n = fp ? 14 : 8;
  f.turned([[0.0034, 0.004], [0.0058, 0.0016], [0.0064, -0.004]], tc, 0, 0, 0, { rough: 0.5 }, n);
  f.turned([[0.0064, -0.004], [0.0084, -0.0046], [0.0084, -0.0128]], '#cfd6e1', 0, 0, 0, { ...METAL, tex: 'knurl' }, n);
  f.turned([[0.0084, -0.0128], [0.0074, -0.0142], [0.0074, -0.0186], [0.0088, -0.0194], [0.0088, -0.0262], [0.0052, -0.0278]], '#dfe5ee', 0, 0, 0, { ...STEEL, rough: 0.18 }, n);
  f.hose([[0, 0, -0.026], [0, 0.0006, -0.036], [0.0012, -0.0004, -0.046], [0, 0, -0.056]], 0.0031, '#262a36', { tex: 'braid', rad: fp ? 7 : 5, rough: 0.7 }, fp ? 8 : 4);
  f.turned([[0.0032, -0.05], [0.0046, -0.0515], [0.005, -0.058]], '#1b1d26', 0, 0, 0, { rough: 0.6 }, n);
  f.prism(roundRect(0.0165, 0.0098, 0.0046, fp ? 3 : 1), 0.021, '#cfd6e1', 0, 0, -0.067, { ...RAWALU, rough: 0.3, bevel: 0.0012 });
  f.prism(roundRect(0.0106, 0.0042, 0.0021, fp ? 3 : 1), 0.0105, '#d9dee7', 0, 0, -0.0818, { ...METAL, tex: 'none', bevel: 0.0004 });
  f.add(new THREE.PlaneGeometry(0.0078, 0.0016), '#0a0b10', 0, 0, -0.0872, { ...VOID, ry: Math.PI });
};
