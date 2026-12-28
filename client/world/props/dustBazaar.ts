/** Базар: прилавки с видеокартами, горшки, ковры, колодец, навесы. */
import * as THREE from 'three';
import { seeded, type Builder, type Region } from './build';
import { boardsArt, chip, plaque, post, timber, type Tone } from './dustArt';
import { FAT, HAND, block, dot, dusty, fill, icon, line, mix, paperMat, picture, rr, text, whole } from './dustPaint';
import * as F from './forms';
import type { PropSpec } from './spec';

const Q = Math.PI / 2, INK = '#1b1a2b', CREAM = '#fff3df', RED = '#c4392c';
type R3 = [number, number, number];

// ───────────── Товар ─────────────

const CARDS = [['#23263a', '#39d353', 'RTX 9090'], ['#e9eaf2', '#3d7bff', 'RTX 5090'], ['#c4392c', '#1b1a2b', 'RX 9999 XT'], ['#3b2f5c', '#ff4fa3', 'GT 1030 Ti'], ['#ffd23f', '#1b1a2b', 'ВИДЯХА']] as const;
const cardArt = (i: number): Region => whole(paperMat(picture(`dust-gpu${i}`, 256, 112, (g, w, h) => {
  const [body, acc, name] = CARDS[i]!; fill(g, body, 0, 0, w, h); fill(g, acc, 0, 0, w, 8); fill(g, acc, 0, h - 26, w, 26); text(g, name, w / 2, h - 12, { size: 22, color: body, max: 220 });
  for (const x of [46, 128, 210]) { dot(g, x, 46, 35, acc); dot(g, x, 46, 31, '#11131d'); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283 + x; line(g, [[x + Math.cos(a) * 9, 46 + Math.sin(a) * 9], [x + Math.cos(a + 0.55) * 27, 46 + Math.sin(a + 0.55) * 27]], '#6b7390', 8); } dot(g, x, 46, 10, acc); }
}), 0.4));
/** Видеокарта 0.44×0.19×0.07 лицом в +Z, низ на y=0. */
export function gpuCard(b: Builder, i: number, x: number, y: number, z: number, r: R3 = [0, 0, 0], s = 1): void {
  b.in(x, y, z, r, () => { b.box(0.44, 0.19, 0.06, CARDS[i]![0], 0, 0.095, -0.03, { c: 0.012 }); b.pic(0.425, 0.178, cardArt(i), 0, 0.095, 0.0012); b.box(0.014, 0.2, 0.075, '#c9d2e0', -0.226, 0.09, -0.03, { c: 0, f: 'metal' }); b.box(0.2, 0.018, 0.012, '#e0b040', 0.04, -0.006, -0.035, { c: 0, f: 'metal' }); }, s);
}
const tag = (key: string, big: string, small: string, bg = '#fff3df'): Region => whole(paperMat(picture(`dust-tag-${key}`, 256, 144, (g, w, h) => {
  fill(g, bg, 0, 0, w, h); g.strokeStyle = '#7a4a22'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8);
  text(g, big, w / 2, 40, { size: 50, color: RED, max: 226 }); block(g, small.split('|'), 12, 64, w - 24, 74, { color: INK, font: HAND, weight: 800, lead: 1.05 });
}), 0.7));
/** Ценник на палочке. */
const priceTag = (b: Builder, reg: Region, x: number, y: number, z: number, turn = 0, w = 0.36) => b.in(x, y, z, [-0.16, turn, 0], () => { b.box(0.014, 0.16, 0.012, '#8a5a2c', 0, 0.07, -0.008, { c: 0 }); b.box(w, w * 0.5625, 0.01, '#8a5a2c', 0, 0.12 + w * 0.28, -0.006, { c: 0 }); b.pic(w * 0.97, w * 0.545, reg, 0, 0.12 + w * 0.28, 0); });

// ───────────── Навес ─────────────

interface CanopyDef { w: number; back: [number, number]; front: [number, number]; n: number; a: string; c: string; drop: number; flat?: boolean }
/** Полосатое полотно от (y,z) сзади до (y,z) спереди: провисает посередине, спереди фестоны. */
function canopy(b: Builder, { w, back, front, n, a, c, drop, flat }: CanopyDef): void {
  const sw = w / n, len = Math.hypot(front[0] - back[0], front[1] - back[1]);
  const stripe = F.form(`dust-canopy${[sw, len, drop, back[0] - front[0]].map((v) => v.toFixed(3))}${!!flat}`, () => {
    const pos: number[] = [], idx: number[] = [], ny = back[0] - front[0], nz = front[1] - back[1];
    for (let i = 0; i <= 4; i++) { const t = i / 4, sag = Math.sin(t * Math.PI) * 0.045; for (const x of [-sw / 2, sw / 2]) pos.push(x, -ny * t - sag, nz * t); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    // Фестон отдельными вершинами: у него своя нормаль, вперёд
    const o = pos.length / 3; pos.push(0, -ny, nz + 0.004); const m = flat ? 1 : 6;
    if (flat) { pos.push(-sw / 2, -ny, nz + 0.004, -sw / 2, -ny - drop, nz + 0.004, sw / 2, -ny - drop, nz + 0.004, sw / 2, -ny, nz + 0.004); idx.push(o + 1, o + 2, o + 3, o + 1, o + 3, o + 4); }
    else { for (let i = 0; i <= m; i++) { const q = i / m, k = Math.sin(q * Math.PI); pos.push(-sw / 2 + sw * q, -ny - drop * (0.45 + 0.55 * k), nz + 0.004); } pos.push(-sw / 2, -ny, nz + 0.004, sw / 2, -ny, nz + 0.004); const L = o + m + 2; idx.push(L, o + 1, o); for (let i = 1; i <= m; i++) idx.push(o, o + i, o + i + 1); idx.push(o, o + m + 1, L + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  for (let i = 0; i < n; i++) b.as('part', () => b.add(stripe, i % 2 ? a : c, -w / 2 + sw * (i + 0.5), back[0], back[1], { f: 'leaf' }), { at: ([2, 1, 3, 2] as const)[(i * 3) % 4]! });
}

// ───────────── Прилавок ─────────────

interface Stall { a: string; c: string; wood: Tone; name: string[]; front: string[]; bg: string; ink: string; goods(b: Builder): void }
const heap = (b: Builder, x: number, z: number, c: string) => {
  b.add(F.turn([[0.05, 0], [0.19, 0.09], [0.2, 0.13], [0.17, 0.12]], 10), '#b8733f', x, 0.95, z, { f: 'gloss' });
  b.add(F.turn([[0.18, 0], [0.09, 0.13], [0, 0.23]], 10), c, x, 1.07, z, { f: 'soft' });
};
const coil = (b: Builder, x: number, y: number, z: number, r: number, c: string, n = 3) => { for (let i = 0; i < n; i++) b.add(F.form(`dust-coil${r}`, () => new THREE.TorusGeometry(r, 0.03, 4, 10)), c, x + (i % 2) * 0.012, y + 0.01 + i * 0.044, z, { r: [Q, 0, 0] }); };
const STALLS: Stall[] = [
  { a: '#d8402f', c: CREAM, wood: 'worn', name: ['ВИДЯХИ ПОЧТИ НОВЫЕ'], front: ['ТОРГ УМЕСТЕН,', 'ГАРАНТИИ НЕТ'], bg: '#ffd23f', ink: INK, goods(b) {
    // Карты на приступке, чтобы ценники у края их не закрывали
    timber(b, 'dark', 2.44, 0.2, 0.3, 0, 1.05, -0.02); for (let i = 0; i < 4; i++) gpuCard(b, i, -0.9 + i * 0.6, 1.155, 0.06, [-0.24, 0, 0], 1.32);
    gpuCard(b, 4, -0.1, 0.985, 0.62, [-Q + 0.02, 0.0, 0.35], 1.1); gpuCard(b, 0, -0.98, 0.985, 0.4, [-Q + 0.02, 0, -0.2], 1.1);
    priceTag(b, tag('9090', '9090', 'почти не|майнила'), -0.62, 0.9, 0.7, 0.05, 0.52); priceTag(b, tag('5090', '−1 ПОЧКА', 'за две скидка'), 0.55, 0.9, 0.7, -0.07, 0.52);
  } },
  { a: '#2a94a8', c: '#ffe2a0', wood: 'fresh', name: ['ТОКЕНЫ НА РАЗВЕС'], front: ['СВЕЖИЕ, С УТРА', 'СГЕНЕРИЛИ'], bg: '#2f7f5a', ink: CREAM, goods(b) {
    const S = ['#e8892b', '#d13a2c', '#f0c62e', '#6aa84f', '#8e4fc0'];
    timber(b, 'worn', 2.5, 0.16, 0.42, 0, 1.03, 0.02); b.in(0, 0.16, 0, [0, 0, 0], () => { for (let i = 0; i < 5; i++) heap(b, -1.0 + i * 0.5, 0.02, S[i]!); }); heap(b, -1.0, 0.5, S[2]!); heap(b, 1.02, 0.5, S[1]!);
    priceTag(b, tag('tok', '300₽/кг', 'токены|крупного помола'), -0.5, 0.9, 0.7, 0.06, 0.52); priceTag(b, tag('gal', 'ОСТРО!', 'галлюцинации|домашние'), 0.12, 0.9, 0.7, -0.05, 0.52);
    // Весы
    b.box(0.26, 0.07, 0.2, '#e9eaf2', 0.58, 0.985, 0.56, { c: 0.014 }); b.plate(0.28, 0.014, 0.22, 0.04, '#c9d2e0', 0.58, 1.04, 0.56, { f: 'metal' }); b.pic(0.17, 0.05, plaque('scale', 170, 50, '#0c1a16', ['0.00 кг'], '#7cff5b'), 0.58, 0.985, 0.6612);
  } },
  { a: '#6a8f3c', c: '#fff0c9', wood: 'dark', name: ['ПАМЯТЬ. ПРОВОДА. СОВЕСТЬ'], front: ['СОВЕСТИ', 'НЕТ В НАЛИЧИИ'], bg: '#1f49b8', ink: '#ffffff', goods(b) {
    coil(b, -1.02, 0.97, 0.14, 0.19, '#ff6b35', 3); coil(b, -0.58, 0.97, 0.08, 0.17, '#22b8c9', 2); coil(b, -0.98, 0.97, 0.56, 0.15, '#7b5fc9', 2);
    // Плашки памяти веером в ящике
    b.box(0.72, 0.16, 0.34, '#a8703a', 0.02, 1.03, 0.1, { c: 0.01 }); for (let i = 0; i < 7; i++) b.box(0.022, 0.26, 0.28, ['#23803f', '#1f49b8', '#2a2745'][i % 3]!, -0.26 + i * 0.09, 1.19, 0.1, { r: [0, 0, 0.14 - i * 0.03], c: 0 });
    b.box(0.44, 0.035, 0.17, '#e9e6f2', 0.72, 0.97, 0.1, { c: 0.01, r: [0, 0.2, 0] }); for (let r = 0; r < 3; r++) b.box(0.4, 0.014, 0.035, '#8d93ad', 0.71 + r * 0.01, 0.99, 0.05 + r * 0.05, { c: 0.003, r: [0, 0.2, 0] });
    for (let i = 0; i < 4; i++) b.box(0.17, 0.028, 0.12, i % 2 ? '#c9ccd6' : '#3a3d4d', 0.92 + (i % 2) * 0.012, 0.966 + i * 0.029, 0.5, { c: 0.005, r: [0, i * 0.12, 0] });
    priceTag(b, tag('ddr', 'DDR5', 'граммами,|как шафран'), -0.45, 0.9, 0.7, 0.07, 0.52); priceTag(b, tag('ssd', 'SSD 1 ТБ', 'с чужими|секретами'), 0.22, 0.9, 0.7, -0.06, 0.52);
  } },
];
const gpuStall: PropSpec = { variants: STALLS.length, base: 0.5, make(b, v) {
  const s = STALLS[v]!, y = 0.9;
  for (let i = 0; i < 4; i++) timber(b, s.wood, 2.6, 0.05, 0.245, 0, y + 0.025, -0.075 + i * 0.25);
  for (const x of [-1.2, 1.2]) for (const z of [-0.12, 0.72]) post(b, s.wood, 0.9, 0.09, 0.09, x, 0.45, z, { ends: false });
  b.pic(2.4, 0.84, boardsArt(s.wood, 4, 31 + v, 512, 180), 0, 0.45, 0.7); b.pic(2.4, 0.84, boardsArt(s.wood, 4, 35 + v, 512, 180), 0, 0.45, -0.12, { r: [0, Math.PI, 0] }); for (const x of [-1, 1]) b.pic(0.86, 0.84, boardsArt(s.wood, 4, 38 + v, 192, 180), x * 1.21, 0.45, 0.3, { r: [0, x * Q, 0] });
  b.in(0, 0.47, 0.712, [0, 0, v === 1 ? 0.012 : -0.012], () => { b.box(1.9, 0.56, 0.022, '#6b4420', 0, 0, 0, { c: 0.005 }); b.pic(1.85, 0.53, plaque(`stall${v}`, 512, 146, s.bg, s.front, s.ink, s.ink), 0, 0, 0.0125); });
  // Задние стойки, поперечины и подкосы навеса
  for (const x of [-1, 1]) {
    post(b, s.wood, 2.5, 0.1, 0.1, x * 1.25, 1.25, -0.75); b.in(x * 1.25, 0, 0, [0, -Q, 0], () => { timber(b, s.wood, 1.5, 0.07, 0.06, 0.025, 2.31, 0, { r: [0, 0, -0.17], ends: false }); timber(b, s.wood, 0.9, 0.05, 0.045, -0.4, 2.03, 0, { r: [0, 0, 0.5], ends: false }); });
  }
  timber(b, s.wood, 2.5, 0.07, 0.06, 0, 2.44, -0.75); timber(b, s.wood, 2.5, 0.07, 0.06, 0, 2.17, 0.74);
  canopy(b, { w: 2.6, back: [2.585, -0.775], front: [2.27, 0.78], n: 10, a: s.a, c: s.c, drop: 0.3 });
  b.as('part', () => { b.box(2.1, 0.27, 0.016, '#6b4420', 0, 2.17, 0.782, { c: 0 }); b.pic(2.08, 0.25, plaque(`stallname${v}`, 768, 92, INK, s.name, '#ffd23f', '#ffd23f'), 0, 2.17, 0.7912); });
  // Видеокарты сушатся на верёвке, как вобла
  b.tube([[-1.22, 2.24, -0.72], [0, 2.1, -0.72], [1.22, 2.24, -0.72]], 0.008, '#f0dcb0', { seg: 6, rad: 4 });
  for (let i = 0; i < 4; i++) { const x = -0.84 + i * 0.56, yy = 2.125 + Math.abs(x) * 0.06; b.as('part', () => { b.box(0.02, 0.06, 0.02, '#d8a860', x, yy, -0.72, { c: 0 }); gpuCard(b, (i + v * 2) % 5, x + 0.095, yy - 0.05, -0.7, [0, 0, -Q + (i % 2 ? 0.08 : -0.06)], 0.95); }, { at: i % 2 ? 1 : 2 }); }
  s.goods(b);
} };

// ───────────── Горшки ─────────────

const CLAY = [['#c9683a', '#8f3f1f', '#f3d3a0'], ['#d98b52', '#7a3a20', '#2a94a8'], ['#e6c79a', '#a8542c', '#1f5f7a'], ['#a94f30', '#5e2616', '#ffd98a']] as const;
/** Роспись: дорожки печатной платы вместо меандра. */
const clayArt = (v: number): Region => whole(paperMat(picture(`dust-clay${v}`, 256, 256, (g, w, h) => {
  const [a, dark, band] = CLAY[v]!; const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a); l.addColorStop(1, mix(a, dark, 0.55)); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.globalAlpha = 0.14; fill(g, i % 2 ? '#fff' : dark, 0, (i * 19 + 4) % h, w, 3); } g.globalAlpha = 1;
  fill(g, band, 0, 78, w, 62); fill(g, dark, 0, 74, w, 5); fill(g, dark, 0, 139, w, 5);
  for (let i = 0; i < 4; i++) { const x = i * 64; line(g, [[x + 4, 96], [x + 22, 96], [x + 34, 122], [x + 60, 122]], dark, 6); dot(g, x + 46, 98, 8, dark); dot(g, x + 46, 98, 3, band); line(g, [[x + 46, 98], [x + 58, 98]], dark, 5); dot(g, x + 14, 121, 6, dark); }
  for (let i = 0; i < 16; i++) line(g, [[i * 16, 160], [i * 16 + 8, 172], [i * 16 + 16, 160]], band, 4);
}), 0.7));
type Profile = readonly (readonly [number, number])[];
const JARS: Profile[] = [
  [[0, 0], [0.15, 0], [0.24, 0.12], [0.305, 0.34], [0.27, 0.55], [0.15, 0.68], [0.125, 0.75], [0.175, 0.83], [0.16, 0.845], [0.1, 0.75]],
  [[0, 0], [0.17, 0], [0.29, 0.14], [0.305, 0.3], [0.25, 0.46], [0.19, 0.53], [0.225, 0.59], [0.205, 0.605], [0.15, 0.5]],
  [[0, 0], [0.12, 0], [0.19, 0.18], [0.245, 0.45], [0.2, 0.66], [0.11, 0.74], [0.1, 0.8], [0.14, 0.845], [0.12, 0.85], [0.08, 0.76]],
];
function jar(b: Builder, shape: number, skin: number, x: number, z: number, s = 1, r: R3 = [0, 0, 0], y = 0): void {
  const p = JARS[shape]!, top = p.at(-3)![1];
  b.in(x, y, z, r, () => {
    // Развёртку кладём по высоте: роспись не растягивается на горле
    b.art(F.form(`dust-jar${shape}`, () => { const g = F.turn(p, 14).clone(), P = g.attributes.position!, U = g.attributes.uv!; for (let i = 0; i < P.count; i++) U.setY(i, Math.min(1, P.getY(i) / 0.86)); return g; }), clayArt(skin), 0, 0, 0);
    b.add(F.form(`dust-jarhole${shape}`, () => new THREE.CircleGeometry(p.at(-1)![0] * 1.04, 12)), '#3a1c10', 0, p.at(-1)![1] + 0.01, 0, { r: [-Q, 0, 0], f: 'soft' });
    if (shape !== 1) for (const k of [-1, 1]) b.tube([[k * 0.115, top - 0.04, 0], [k * 0.26, top - 0.06, 0], [k * 0.225, top - 0.26, 0]], 0.018, CLAY[skin]![1], { seg: 6, rad: 5 });
  }, s);
}
const clayPot: PropSpec = { variants: 4, base: 0.55, make(b, v) {
  jar(b, [0, 1, 2, 0][v]!, v, 0, 0, 1, [0, v * 1.3, 0]);
  if (v === 1) for (let i = 0; i < 5; i++) b.in(0, 0.5, 0, [0, i * 1.257 + 0.4, 0], () => b.box(0.016, 0.3, 0.075, ['#23803f', '#1f49b8', '#d8402f'][i % 3]!, 0.05, 0.17, 0, { r: [0, 0, -0.32], c: 0 }));
} };
const clayPots: PropSpec = { variants: 2, base: 0.55, make(b, v) {
  // Мелкие вылетают целыми, большие бьются на месте.
  b.as('frame', () => { jar(b, v ? 2 : 0, v ? 2 : 3, -0.33, -0.12, 1.0, [0, 0.5, 0]); jar(b, 1, v ? 3 : 1, 0.3, -0.12, 0.98, [0, 1.1, 0]); }); b.as('part', () => jar(b, v ? 1 : 2, v ? 0 : 2, 0.02, 0.22, 0.62, [0, 0.2, 0]), { at: 1 });
  // Разбитый: собирают уже третий спринт
  b.as('part', () => jar(b, 1, v ? 1 : 0, 0.32, 0.27, 0.5, [0.1, 0, -1.25], 0.146)); for (const [x, z, r] of [[0.6, 0.3, 0.4], [0.52, 0.38, 1.7], [-0.3, 0.34, 2.4]] as const) b.box(0.1, 0.018, 0.07, CLAY[v ? 1 : 0]![0], x * 0.95, 0.012, z, { r: [0.1, r, 0.08], c: 0.005 });
} };

// ───────────── Ковры ─────────────

const RUGS = [['#a62b2b', '#1f3a6b', '#f3d08a', '#e9efe0'], ['#1f4f7a', '#c4552c', '#ffe0a0', '#3fb4c4'], ['#2f6b4a', '#7a2436', '#f0c46a', '#fff3df'], ['#6b2f6f', '#d89a2e', '#ffe6b8', '#22a0a8']] as const;
/** Персидский узор, где медальон — процессор, а завитки — дорожки платы. */
const rugArt = (v: number): Region => whole(paperMat(picture(`dust-rug${v}`, 320, 448, (g, w, h) => {
  const [bg, edge, gold, pale] = RUGS[v]!; fill(g, edge, 0, 0, w, h); g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.strokeRect(44, 44, w - 88, h - 88); fill(g, bg, 47, 47, w - 94, h - 94);
  const zig = (x: number, y: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) { const X = x + dx * i, Y = y + dy * i; line(g, [[X, Y - 9], [X + 9, Y], [X, Y + 9], [X - 9, Y]], gold, 3, true, i % 2 ? pale : bg); } };
  zig(28, 28, 26.4, 0, 11); zig(28, h - 28, 26.4, 0, 11); zig(28, 54, 0, 26.2, 14); zig(w - 28, 54, 0, 26.2, 14);
  const trace = (sx: number, sy: number) => { g.save(); g.translate(w / 2, h / 2); g.scale(sx, sy); line(g, [[20, 62], [20, 92], [62, 124], [62, 160]], gold, 7); dot(g, 62, 160, 10, gold); dot(g, 62, 160, 4, bg); line(g, [[62, 24], [84, 24], [98, 48], [98, 96]], pale, 7); dot(g, 98, 96, 9, pale); line(g, [[0, 100], [0, 142]], pale, 7); dot(g, 0, 148, 11, pale); dot(g, 0, 148, 5, bg); g.restore(); };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) trace(sx, sy);
  icon(g, w / 2, h / 2, 74, chip(edge, gold, pale)); icon(g, w / 2, h / 2, 22, chip(bg, bg, gold));
  for (const x of [84, w - 84]) for (const y of [84, h - 84]) icon(g, x, y, 25, chip(edge, pale, gold));
  for (let i = 0; i < h; i += 4) { g.globalAlpha = 0.07; fill(g, i % 8 ? '#000' : '#fff', 0, i, w, 2); } g.globalAlpha = 1;
}), 0.95));
const wallRug: PropSpec = { variants: 4, base: 0.95, make(b, v) {
  const [, edge, gold] = RUGS[v]!;
  b.cyl(0.018, 0.018, 1.5, '#7a4a22', 0, 2.07, 0.034, { r: [0, 0, Q], seg: 7 }); for (const x of [-0.73, 0.73]) b.puff(0.04, 0.06, 0.05, gold, x, 2.07, 0.034, { p: 2, seg: 1 });
  b.box(1.36, 1.92, 0.02, edge, 0, 1.09, 0.03, { c: 0.004, f: 'soft' }); b.pic(1.36, 1.92, rugArt(v), 0, 1.09, 0.0408);
  for (let i = 0; i < 14; i++) b.box(0.03, 0.12, 0.01, gold, -0.63 + i * 0.097, 0.07 + (i % 2) * 0.008, 0.03, { c: 0, f: 'soft', r: [0, 0, ((i * 7) % 5 - 2) * 0.05] });
} };
const rollEnd = (v: number): Region => whole(paperMat(picture(`dust-roll${v}`, 96, 96, (g) => { const [bg, , gold] = RUGS[v]!; dot(g, 48, 48, 48, bg); for (let r = 42; r > 4; r -= 9) dot(g, 48, 48, r, 'rgba(0,0,0,0)', gold, 4); }), 0.95));
const rugStack: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  for (let i = 0; i < 4; i++) {
    const k = (i + v) % 4, [bg, edge, gold] = RUGS[k]!, h = 0.095, y = 0.05 + i * h, w = 1.4 - (i % 2) * 0.05, dx = (i % 2 ? -1 : 1) * 0.012;
    b.box(w, h, 0.8, bg, dx, y, 0, { c: 0.03, f: 'soft' }); for (const z of [-0.401, 0.401]) b.box(w * 0.96, 0.018, 0.012, gold, dx, y, z, { c: 0, f: 'soft' }); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) b.box(0.05, 0.02, 0.1, edge, dx + s * (w / 2 + 0.012), y, -0.28 + j * 0.187, { c: 0, f: 'soft' });
  }
  b.pic(0.78, 1.32, rugArt((3 + v) % 4), -0.012, 0.3855, 0, { r: [-Q, 0, Q] });
  // Два рулона сверху
  for (const [i, z] of [[0, -0.2], [1, 0.12]] as const) b.as('part', () => { const k = (i + v * 2 + 1) % 4, [bg, , gold] = RUGS[k]!; b.cyl(0.145, 0.145, 1.3, bg, 0, 0.53, z, { r: [0, 0, Q], seg: 12, f: 'soft' }); for (const x of [-0.42, 0.42]) b.cyl(0.149, 0.149, 0.035, gold, x, 0.53, z, { r: [0, 0, Q], seg: 12, f: 'soft', c: 0.002 }); for (const s of [-1, 1]) b.art(F.form('dust-rollend', () => new THREE.CircleGeometry(0.135, 12)), rollEnd(k), s * 0.6515, 0.53, z, { r: [0, s * Q, 0] }); }, { at: i ? 1 : 2 });
  b.as('loose', () => b.in(v ? -0.32 : 0.3, 0.2, 0.43, [0, 0, v ? 0.05 : -0.05], () => { b.box(0.62, 0.3, 0.012, '#6b4420', 0, 0, 0, { c: 0 }); b.pic(0.6, 0.28, v ? plaque('rug1', 300, 140, CREAM, ['ФОН ДЛЯ', 'СОЗВОНА'], RED, RED) : plaque('rug0', 300, 140, '#ffd23f', ['КОВЁР-', 'САМОДЕПЛОЙ'], INK, INK), 0, 0, 0.0068); }));
} };

// ───────────── Колодец ─────────────

const wellStones = (): Region => whole(paperMat(picture('dust-well', 1024, 192, (g, w, h) => {
  fill(g, '#8a6a42', 0, 0, w, h); const rnd = seeded(77);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const x = i * (w / 12) + (r % 2 ? 42 : 0), y = r * 48; for (const ox of [0, -w]) { const c = mix('#e2c48c', '#b48f5a', rnd()); rr(g, x + ox + 3, y + 3, w / 12 - 6, 42, 12, c); rr(g, x + ox + 8, y + 5, w / 12 - 18, 8, 4, 'rgba(255,245,215,.45)'); rr(g, x + ox + 6, y + 36, w / 12 - 12, 8, 4, 'rgba(90,55,20,.25)'); } }
  dusty(g, w, h, 0.55, 0.55);
}), 0.85));
const wellFloor = (): Region => whole(paperMat(picture('dust-wellfloor', 256, 256, (g) => {
  dot(g, 128, 128, 128, '#3a2a1c'); dot(g, 128, 128, 104, '#5a4227'); text(g, 'ДНО', 128, 92, { size: 74, color: '#ffd98a', max: 190 }); block(g, ['снизу', 'постучали'], 40, 124, 176, 84, { color: '#e9b45e', font: HAND, weight: 800 });
}), 0.9));
const stoneWell: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  b.art(F.turn([[0.84, 0], [0.8, 0.08], [0.78, 0.86]], 20), wellStones());
  // Камни венца; внутри — тёмный ствол
  for (let i = 0; i < 12; i++) b.as('part', () => b.in(0, 0, 0, [0, (i / 12) * Math.PI * 2, 0], () => b.box(0.4, 0.17, 0.27, ['#e6cb96', '#d3b077', '#c49d63'][(i * 5) % 3]!, 0, 0.935 + (i % 3) * 0.006, 0.7, { c: 0.035, r: [0, 0, ((i * 7) % 3 - 1) * 0.02] })), { at: ([2, 1, 3] as const)[i % 3]! });
  b.add(F.turn([[0.6, 1.0], [0.59, 0.12]], 16), '#5a4227', 0, 0, 0, { f: 'soft' }); b.art(F.form('dust-wellfloor', () => new THREE.CircleGeometry(0.6, 18)), wellFloor(), 0, 0.13, 0, { r: [-Q, 0, 0] });
  // Ворот с верёвкой и ведром
  b.as('part', () => { timber(b, 'worn', 1.66, 0.08, 0.12, 0, 1.045, -0.05); for (let i = 0; i < 4; i++) b.cyl(0.066, 0.066, 0.03, '#efd9ac', -0.05 + i * 0.032, 1.033, -0.05, { r: [0, 0, Q], seg: 9, c: 0.008, f: 'soft', s: [0.85, 1, 1.15] });
  b.tube([[0, 1.0, 0.02], [0, 0.78, 0.03]], 0.011, '#efd9ac', { seg: 1, rad: 5 }); b.add(F.turn([[0, 0], [0.1, 0], [0.135, 0.2], [0.142, 0.205], [0.125, 0.2], [0.1, 0.03], [0, 0.03]], 12), '#8d97ad', 0, 0.48, 0.03, { f: 'metal' }); b.tube([[-0.13, 0.67, 0.03], [0, 0.79, 0.03], [0.13, 0.67, 0.03]], 0.007, '#6b7288', { seg: 6, rad: 4 }); });
  for (const s of [0, 1]) b.as('loose', () => b.in(0, 0.47, 0, [0, s * Math.PI, 0], () => b.in(0, 0, 0.824, [0.03, 0, s ? 0.03 : -0.03], () => { b.box(0.98, 0.4, 0.022, '#6b4420', 0, 0, 0, { c: 0.004 }); b.pic(0.95, 0.375, s ? plaque('well1', 360, 142, CREAM, ['НЕ ПЛЕВАТЬ', 'В ДАТАСЕТ'], '#1f49b8', '#1f49b8') : v ? plaque('well2', 360, 142, '#b3241c', ['ЛИМИТ', 'ИСЧЕРПАН'], '#ffffff', '#ffffff') : plaque('well0', 360, 142, '#ffd23f', ['ТОКЕНОВ', 'НЕТ'], INK, INK), 0, 0, 0.0125); })));
} };

// ───────────── Навес над входом ─────────────

const awning: PropSpec = { variants: 4, base: 0.9, make(b, v) {
  const [a, c] = ([['#d8402f', CREAM], ['#2a94a8', '#ffe2a0'], ['#e0952b', '#fff3df'], ['#6b2f6f', '#ffd98a']] as const)[v]!;
  // Брус и дуги держатся до конца: полотно срывает с них по полосе.
  b.as('frame', () => {
  timber(b, 'worn', 2.76, 0.08, 0.07, 0, 0.84, 0.04);
  for (const x of [-1.3, 1.3]) { b.tube([[x, 0.12, 0.03], [x, 0.4, 1.42]], 0.02, '#5a4632', { seg: 1, rad: 6 }); b.box(0.09, 0.14, 0.04, '#5a4632', x, 0.12, 0.02, { c: 0.008 }); }
  b.cyl(0.022, 0.022, 2.72, '#5a4632', 0, 0.42, 1.44, { r: [0, 0, Q], seg: 6 });
  });
  canopy(b, { w: 2.78, back: [0.89, 0.02], front: [0.45, 1.475], n: 10, a, c, drop: v === 3 ? 0.32 : 0.36, flat: v === 3 });
  if (v === 3) b.pic(2.775, 0.325, whole(paperMat(picture('dust-vibe', 768, 90, (g, w, h) => { fill(g, a, 0, 0, w, h); text(g, 'ВАЙБ-КАФЕ «ДВА ТОКЕНА»', w / 2, h / 2 + 3, { size: 62, max: w - 44, color: '#ffd98a', font: FAT }); }), 0.8)), 0, 0.289, 1.486);
} };

export const DUST_BAZAAR = { gpuStall, clayPot, clayPots, rugStack, stoneWell, awning, wallRug };
