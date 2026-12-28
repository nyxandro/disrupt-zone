/** Всё, что висит на стенах и верёвках: указатели, граффити, объявления, ставни, двери, фонари, бельё. */
import * as THREE from 'three';
import type { Region } from './build';
import { plaque, planks, post, timber, TONES, type Tone } from './dustArt';
import { GRAFFITI_COUNT, graffitiArt, markArt } from './dustGraffiti';
import { FAT, SANS, block, bug, dot, fill, heart, icon, mix, paperMat, picture, rr, text, whole, type G } from './dustPaint';
import { swayRegion, swayU } from './dustSway';
import { WANTED_COUNT, wantedArt } from './dustWanted';
import * as F from './forms';
import type { PropSpec } from './spec';

const Q = Math.PI / 2, INK = '#1b1a2b';

// ───────────── Указатели ─────────────

/** Куда смотрит стрелка (с точки зрения читающего) и что подписано. Порядок вариантов — часть договора с картами. */
const SIGNS = [
  { t: 'A', d: 'left', n: 'туда деплоим' }, { t: 'Б', d: 'right', n: 'и туда деплоим' }, { t: 'A', d: 'right', n: 'туда деплоим' }, { t: 'Б', d: 'left', n: 'и туда деплоим' },
  { t: 'A', d: 'up', n: 'прямо, не думай' }, { t: 'Б', d: 'up', n: 'прямо, не думай' }, { t: 'МИД', d: 'up', n: 'там рельса' }, { t: 'БАЗАР', d: 'right', n: 'видяхи, токены' }, { t: 'БАЗАР', d: 'left', n: 'видяхи, токены' }, { t: 'ДЛИНА', d: 'right', n: 'короче не стала' }, { t: 'ДЛИНА', d: 'left', n: 'короче не стала' },
] as const;
const signArt = (i: number): Region => whole(paperMat(picture(`dust-sign${i}`, 448, 256, (g, w, h) => {
  const { t, d, n } = SIGNS[i]!, wide = t.length > 1; planks(g, 0, 0, w, h, 3, 'fresh', 61 + i); g.globalAlpha = 0.9; fill(g, t === 'Б' ? '#1f6f9e' : t === 'A' ? '#c4321f' : '#2f7f4a', 10, 10, w - 20, h - 20); g.globalAlpha = 1;
  // Сквозь краску видно щели между досками
  for (const y of [h / 3, (h * 2) / 3]) fill(g, 'rgba(40,18,6,.55)', 0, y - 3, w, 6); g.strokeStyle = '#fff3df'; g.lineWidth = 8; g.strokeRect(20, 20, w - 40, h - 40);
  const L = d === 'left', cx = L ? 112 : w - 112, tip = (x: number, y: number, a: number, s: number) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); for (const [k, c] of [[14, INK], [0, '#ffd23f']] as const) { g.beginPath(); g.moveTo(-66, -21); g.lineTo(6, -21); g.lineTo(6, -56); g.lineTo(72, 0); g.lineTo(6, 56); g.lineTo(6, 21); g.lineTo(-66, 21); g.closePath(); g.fillStyle = c; g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = k || 2; g.stroke(); g.fill(); } g.restore(); };
  if (d === 'up') tip(w - 96, 108, -Q, 1.0); else tip(cx, 108, L ? Math.PI : 0, 1.05);
  text(g, t, d === 'up' ? 168 : L ? w - 148 : 148, 112, { size: wide ? 96 : 168, max: wide ? 210 : 190, color: '#fff3df', stroke: INK, strokeW: 14 });
  text(g, n, w / 2, 207, { size: 34, max: w - 70, color: '#fff3df', font: SANS, weight: 900 });
}), 0.7));
const siteArrow: PropSpec = { variants: SIGNS.length, base: 0.95, make(b, v) {
  b.box(1.38, 0.78, 0.022, '#7a4a22', 0, 0.4, 0.013, { c: 0.004, f: 'soft' }); b.pic(1.37, 0.77, signArt(v), 0, 0.4, 0.0246);
  for (const x of [-0.64, 0.64]) for (const y of [0.07, 0.73]) b.puff(0.036, 0.036, 0.014, '#3a3d4d', x, y, 0.023, { p: 2, seg: 1, f: 'metal' });
} };

const graffiti: PropSpec = { variants: GRAFFITI_COUNT, base: 1, make: (b, v) => { b.pic(2.6, 1.5, graffitiArt(v), 0, 0.75, 0.012); } };
const siteMark: PropSpec = { variants: 2, base: 1, make: (b, v) => { b.pic(3.4, 3.4, markArt(v), 0, 0.012, 0, { r: [-Q, 0, 0] }); } };
const wantedPoster: PropSpec = { variants: WANTED_COUNT, base: 0.95, make(b, v) {
  const t = ((v * 7) % 5 - 2) * 0.008;
  // Рваный край прозрачный, поэтому лист сам себе не каркас: называем его вместе с подложкой.
  b.in(0, 0.625, 0.004, [0, 0, t], () => { b.as('frame', () => { b.box(0.86, 1.194, 0.006, '#c9a467', 0, 0, 0, { c: 0, f: 'soft' }); b.pic(0.86, 1.194, wantedArt(v), 0, 0, 0.0042); }); for (const x of [-0.39, 0.39]) for (const y of [-0.55, 0.55]) b.puff(0.036, 0.036, 0.022, '#4a4d5e', x, y, 0.008, { p: 2, seg: 1, f: 'metal' }); });
} };

// ───────────── Ставни и двери ─────────────

const slatsArt = (tone: Tone): Region => whole(paperMat(picture(`dust-slats-${tone}`, 128, 256, (g, w, h) => {
  const [a, b, dark] = TONES[tone]; fill(g, dark, 0, 0, w, h);
  for (let i = 0; i < 11; i++) { const y = i * (h / 11) + 2; fill(g, mix(a, b, (i * 5 % 7) / 7), 0, y, w, 17); fill(g, 'rgba(255,250,225,.4)', 0, y, w, 4); fill(g, 'rgba(0,0,0,.28)', 0, y + 14, w, 5); }
}), 0.7));
const windowArt = (): Region => whole(paperMat(picture('dust-window', 128, 288, (g, w, h) => {
  fill(g, '#22304a', 0, 0, w, h); const l = g.createRadialGradient(64, 170, 10, 64, 170, 130); l.addColorStop(0, '#4fd8f0'); l.addColorStop(1, '#22304a'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  // Кто-то сидит за монитором с прошлого раунда
  rr(g, 22, 196, 84, 58, 6, '#10131f'); rr(g, 28, 202, 72, 44, 4, '#7cf0ff'); dot(g, 64, 160, 26, '#141826'); g.beginPath(); g.ellipse(64, 222, 40, 40, 0, Math.PI, 0); g.fillStyle = '#141826'; g.fill(); for (const s of [-1, 1]) rr(g, 64 + s * 28 - 7, 148, 14, 26, 6, '#ff4fa3'); g.beginPath(); g.arc(64, 158, 29, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = '#ff4fa3'; g.lineWidth = 7; g.stroke();
}), 0.3));
const shutters: PropSpec = { variants: 4, base: 0.9, make(b, v) {
  const tone = (['teal', 'green', 'teal', 'red'] as const)[v]!, gone = v === 1;
  timber(b, 'grey', 1.2, 0.07, 0.13, 0, 0.035, 0.067, { ends: true }); timber(b, 'grey', 1.18, 0.08, 0.09, 0, 1.46, 0.047, { ends: true }); b.box(1.12, 1.36, 0.02, '#2a2230', 0, 0.75, 0.012, { c: 0 });
  for (const s of [-1, 1]) {
    if (gone && s > 0) { b.pic(0.54, 1.34, windowArt(), 0.28, 0.75, 0.024); timber(b, 'grey', 1.34, 0.045, 0.03, 0.28, 0.75, 0.034, { r: [0, 0, Q], ends: false }); timber(b, 'grey', 0.54, 0.045, 0.03, 0.28, 0.86, 0.036, { ends: false }); continue; }
    // Створки падают по одной.
    b.as('part', () => b.in(s * 0.285, 0.75, 0.062, [0, 0, 0], () => {
      b.pic(0.48, 1.28, slatsArt(tone), 0, 0, 0.004); for (const x of [-0.245, 0.245]) post(b, tone, 1.35, 0.07, 0.05, x, 0, 0.004, { ends: true }); for (const y of [-0.64, 0, 0.64]) timber(b, tone, 0.46, 0.075, 0.05, 0, y, 0.002, { ends: false });
      for (const y of [-0.5, 0.5]) b.box(0.13, 0.03, 0.012, '#3a3d4d', s * 0.2, y, 0.034, { c: 0, f: 'metal' });
    }), { at: s > 0 ? 2 : 3 });
  }
  if (v === 2) { b.in(0, 0.8, 0.112, [0, 0, 0.28], () => timber(b, 'worn', 1.16, 0.13, 0.03, 0, 0, 0)); b.in(0.02, 0.8, 0.13, [0, 0, -0.04], () => b.pic(0.5, 0.26, plaque('shut2', 250, 130, '#fff3df', ['ЗАКРЫТО', 'НА РЕФАКТОР'], '#b3241c', '#b3241c'), 0, 0, 0.002)); }
  if (!gone && v !== 2) b.puff(0.05, 0.05, 0.03, '#ffc93c', 0.05, 0.72, 0.096, { p: 2, seg: 1, f: 'metal' });
} };

const DOORS = [
  { tone: 'teal', sign: undefined, bg: '', ink: '' }, { tone: 'worn', sign: ['ВХОД ЧЕРЕЗ', 'ПРОД'], bg: '#ffd23f', ink: INK }, { tone: 'red', sign: ['ВЫХОД', 'ИЗ VIM'], bg: '#fff3df', ink: '#1f49b8' }, { tone: 'green', sign: ['ЛИЧНЫЙ КАБИНЕТ', '(кладовка)'], bg: '#b3241c', ink: '#ffffff' },
] as const;
const oldDoor: PropSpec = { variants: DOORS.length, base: 0.7, make(b, v) {
  const { tone, sign, bg, ink } = DOORS[v]!, frame: Tone = v === 1 ? 'dark' : 'worn';
  for (const s of [-1, 1]) post(b, frame, 2.22, 0.12, 0.11, s * 0.56, 1.11, 0.056); timber(b, frame, 1.25, 0.14, 0.12, 0, 2.28, 0.06); b.box(1.0, 0.05, 0.12, '#c9a870', 0, 0.025, 0.06, { c: 0.01, f: 'soft' });
  // За дверью — ничего: доски отлетают по одной, и это становится видно.
  b.as('frame', () => { b.box(1.0, 2.17, 0.016, '#241c2c', 0, 1.125, 0.012, { c: 0 }); b.pic(0.72, 0.5, plaque('door404', 324, 225, '#241c2c', ['404', 'комната', 'не найдена'], '#7cf0ff'), 0, 1.35, 0.0208, { r: [0, 0, 0.05] }); });
  const leaf = whole(paperMat(picture(`dust-door-${tone}`, 256, 512, (g, w, h) => { planks(g, 0, 0, w, h, 5, tone, 51 + v, { vertical: true }); const l = g.createLinearGradient(0, h * 0.7, 0, h); l.addColorStop(0, 'rgba(214,170,104,0)'); l.addColorStop(1, 'rgba(214,170,104,.6)'); g.fillStyle = l; g.fillRect(0, h * 0.7, w, h * 0.3); }), 0.75)), plank = (leaf.u1 - leaf.u0) / 5;
  for (let i = 0; i < 5; i++) b.as('part', () => b.pic(0.2, 2.17, { ...leaf, u0: leaf.u0 + plank * i, u1: leaf.u0 + plank * (i + 1) }, -0.4 + i * 0.2, 1.125, 0.045), { at: ([2, 3, 1, 2, 3] as const)[i]! });
  // Кованые полосы с заклёпками, кольцо
  for (const y of [0.42, 1.86]) b.as('part', () => { b.box(0.98, 0.085, 0.022, '#4a4650', 0, y, 0.054, { c: 0.006, f: 'metal' }); for (let i = 0; i < 4; i++) b.puff(0.034, 0.034, 0.022, '#7a7684', -0.39 + i * 0.26, y, 0.067, { p: 2, seg: 1, f: 'metal' }); }, { at: y > 1 ? 3 : 2 });
  b.as('loose', () => { b.box(0.1, 0.16, 0.014, '#4a4650', 0.36, 1.06, 0.052, { c: 0.004, f: 'metal' }); b.add(F.form('dust-doorring', () => new THREE.TorusGeometry(0.062, 0.012, 5, 12)), '#ffc93c', 0.36, 1.0, 0.07, { f: 'metal' }); b.puff(0.04, 0.04, 0.04, '#ffc93c', 0.36, 1.07, 0.068, { p: 2, seg: 1, f: 'metal' }); });
  if (sign) b.as('loose', () => b.in(-0.03, 1.5, 0.06, [0, 0, v % 2 ? 0.04 : -0.05], () => { b.box(0.74, 0.34, 0.014, '#5a3a1c', 0, 0, 0, { c: 0 }); b.pic(0.72, 0.32, plaque(`door${v}`, 324, 144, bg, [...sign], ink, ink), 0, 0, 0.008); }));
  else b.as('loose', () => { b.box(0.3, 0.2, 0.02, '#4a4650', 0, 1.55, 0.05, { c: 0.006, f: 'metal' }); b.box(0.24, 0.14, 0.01, '#14101c', 0, 1.55, 0.061, { c: 0 }); for (const s of [-1, 1]) { b.puff(0.045, 0.04, 0.012, '#fffbea', s * 0.05, 1.555, 0.067, { p: 2, seg: 1, f: 'gloss' }); b.puff(0.018, 0.024, 0.008, INK, s * 0.05 + 0.006, 1.55, 0.074, { p: 2, seg: 1 }); } });
} };

const wallLantern: PropSpec = { variants: 2, base: 0.95, make(b, v) {
  const iron = '#4a4048', [glow, hue] = ([['#ffb84a', '#e8a03a'], ['#46d8f0', '#2a94a8']] as const)[v]!;
  b.box(0.1, 0.26, 0.024, iron, 0, 0.44, 0.013, { c: 0.006, f: 'metal' }); b.tube([[0, 0.38, 0.02], [0, 0.45, 0.12], [0, 0.565, 0.17], [0, 0.55, 0.235]], 0.014, iron, { seg: 8, rad: 5, f: 'metal' }); b.cyl(0.008, 0.008, 0.06, iron, 0, 0.53, 0.235, { seg: 5, c: 0, f: 'metal' });
  // Шестигранный фонарь с шатровой крышей
  b.cyl(0.02, 0.135, 0.12, iron, 0, 0.445, 0.235, { seg: 6, c: 0.006, f: 'metal' }); b.lamp(F.cyl(0.092, 0.07, 0.22, 6, 0.004), glow, 1.5, 0, 0.275, 0.235); b.cyl(0.085, 0.1, 0.035, iron, 0, 0.15, 0.235, { seg: 6, c: 0.006, f: 'metal' }); b.puff(0.05, 0.07, 0.05, hue, 0, 0.105, 0.235, { p: 2, seg: 1, f: 'metal' });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.tube([[Math.cos(a) * 0.073, 0.165, 0.235 + Math.sin(a) * 0.073], [Math.cos(a) * 0.097, 0.39, 0.235 + Math.sin(a) * 0.097]], 0.007, iron, { seg: 1, rad: 4, f: 'metal' }); }
} };

// ───────────── Бельё ─────────────

/** Лист тканей 1024×512: восемь клеток 256×256. */
const PRINTS: ((g: G) => void)[] = [
  (g) => { fill(g, '#fbfaf4', 0, 0, 256, 256); text(g, 'I', 74, 100, { size: 74, color: INK }); icon(g, 140, 100, 40, heart()); text(g, 'prod', 128, 176, { size: 70, max: 140, color: INK }); },
  (g) => { fill(g, '#2f3350', 0, 0, 256, 256); text(g, '404', 128, 96, { size: 70, max: 140, color: '#ffd23f' }); block(g, ['СОН', 'НЕ НАЙДЕН'], 62, 130, 132, 80, { color: '#ffffff' }); },
  (g) => { fill(g, '#e2553f', 0, 0, 256, 256); block(g, ['ТИМЛИД', '№1', '(из одного)'], 60, 70, 136, 130, { color: '#fff3df' }); },
  (g) => { fill(g, '#3fae6a', 0, 0, 256, 256); for (let i = 0; i < 9; i++) icon(g, 40 + (i % 3) * 86 + (Math.floor(i / 3) % 2) * 20 - 10, 50 + Math.floor(i / 3) * 78, 24, bug, i); },
  (g) => { for (let i = 0; i < 9; i++) fill(g, i % 2 ? '#ff8a3c' : '#7b3ff2', 0, i * 29, 256, 29); },
  (g) => { for (let i = 0; i < 9; i++) fill(g, i % 2 ? '#fbfaf4' : '#22a0b8', 0, i * 29, 256, 29); },
  (g) => { fill(g, '#f3cf5a', 0, 0, 256, 256); fill(g, '#d8402f', 0, 206, 256, 18); fill(g, '#d8402f', 0, 232, 256, 10); block(g, ['НЕ', 'ОТЖИМАТЬ,', 'это прод'], 46, 40, 164, 140, { color: INK }); },
  (g) => { fill(g, '#f59ac0', 0, 0, 256, 256); block(g, ['БЕЗ ШТАНОВ', 'НА СОЗВОНЕ'], 36, 34, 184, 84, { color: '#8a1f4f', font: FAT }); },
];
let clothReg: Region | undefined;
const cloth = (): Region => (clothReg ??= swayRegion(picture('dust-cloth', 1024, 512, (g) => PRINTS.forEach((d, i) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); d(g); g.restore(); })), 'cloth', { rough: 0.95, lift: 0.12, side: THREE.FrontSide }));
type P2 = readonly [number, number];
const SHIRT: P2[] = [[-0.16, 0], [-0.32, -0.05], [-0.41, -0.26], [-0.27, -0.32], [-0.24, -0.24], [-0.235, -0.46], [-0.24, -0.7], [0.24, -0.7], [0.235, -0.46], [0.24, -0.24], [0.27, -0.32], [0.41, -0.26], [0.32, -0.05], [0.16, 0], [0.08, -0.05], [-0.08, -0.05]];
const SHORTS: P2[] = [[-0.23, 0], [-0.25, -0.25], [-0.28, -0.5], [-0.03, -0.5], [0, -0.22], [0.03, -0.5], [0.28, -0.5], [0.25, -0.25], [0.23, 0]];
const SOCK: P2[] = [[-0.065, 0], [-0.065, -0.24], [-0.05, -0.36], [0.02, -0.41], [0.15, -0.41], [0.175, -0.34], [0.13, -0.28], [0.07, -0.25], [0.07, 0]];
const TOWEL: P2[] = [[-0.3, 0], [-0.3, -0.27], [-0.3, -0.54], [-0.3, -0.8], [0.3, -0.8], [0.3, -0.54], [0.3, -0.27], [0.3, 0]];
/** Вещь на верёвке: лицо и изнанка отдельными лицевыми гранями, чтобы надпись читалась с обеих сторон. */
const garment = (key: string, pts: readonly P2[], print: number, back: boolean) => F.form(`dust-cloth-${key}-${print}-${back}`, () => {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])))), P = g.attributes.position!, U = g.attributes.uv!;
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), S = Math.max(x1 - x0, -y0), cx = (x0 + x1) / 2, col = print % 4, row = Math.floor(print / 4);
  for (let i = 0; i < P.count; i++) { const u = 0.5 + (P.getX(i) - cx) / S * 0.97, v = 1 + (P.getY(i) / S) * 0.97 - 0.015; U.setXY(i, swayU((col + u) / 4, -P.getY(i) / 0.8), 1 - (row + 1 - v) / 2); }
  return g;
});
const HUNG: { k: string; p: readonly P2[]; print: number; x: number; tilt?: number }[][] = [
  [{ k: 'sock', p: SOCK, print: 4, x: -2.1 }, { k: 'sock', p: SOCK, print: 5, x: -1.78 }, { k: 'shirt', p: SHIRT, print: 0, x: -1.05 }, { k: 'shorts', p: SHORTS, print: 3, x: -0.12 }, { k: 'shirt', p: SHIRT, print: 1, x: 0.82 }, { k: 'towel', p: TOWEL, print: 6, x: 1.78 }],
  [{ k: 'shirt', p: SHIRT, print: 2, x: -1.92 }, { k: 'sock', p: SOCK, print: 5, x: -1.2 }, { k: 'shorts', p: SHORTS, print: 7, x: -0.6 }, { k: 'towel', p: TOWEL, print: 6, x: 0.28 }, { k: 'sock', p: SOCK, print: 4, x: 0.92 }, { k: 'shirt', p: SHIRT, print: 0, x: 1.72 }],
];
const laundryLine: PropSpec = { variants: HUNG.length, base: 0.95, shared: true, make(b, v) {
  const rope = (x: number) => 0.86 + 0.12 * (x / 2.5) ** 2;
  b.tube([-2.5, -1.6, -0.7, 0, 0.7, 1.6, 2.5].map((x) => [x, rope(x), 0] as [number, number, number]), 0.011, '#efe2c4', { seg: 12, rad: 4, f: 'soft' });
  for (const [i, h] of HUNG[v]!.entries()) b.as('part', () => {
    for (const s of [0, 1]) b.art(garment(h.k, s ? h.p.map(([x, y]) => [-x, y] as const).reverse() : h.p, h.print, s === 1), cloth(), h.x, rope(h.x) + 0.002, s ? -0.007 : 0.007, { r: [0, s * Math.PI, 0] });
    const w = Math.abs(h.p[0]![0]) * 0.8; for (const x of h.k === 'sock' ? [0] : [-w, w]) b.box(0.024, 0.085, 0.036, x > 0 ? '#e0a45a' : '#4aa8c0', h.x + x, rope(h.x) + 0.004, 0, { c: 0 });
  }, { at: ([2, 3, 1] as const)[i % 3]! });
} };

export const DUST_WALLS = { siteArrow, graffiti, siteMark, wantedPoster, shutters, oldDoor, wallLantern, laundryLine };
