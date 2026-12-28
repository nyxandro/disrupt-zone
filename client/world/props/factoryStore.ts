/** Склад: стеллажи, паллеты, контейнер, погрузчик, бочки, ящики, катушка. Всё неподвижно и экономно. */
import * as THREE from 'three';
import { seeded, type Builder } from './build';
import { displayArt, tag, tagArt, type TagName } from './factoryArt';
import { C, bar, botHand, botHead, raw, rod, rodForm } from './factoryKit';
import * as F from './forms';
import type { PropSpec } from './spec';

const BACK = [0, Math.PI, 0] as const, X90 = [0, 0, Math.PI / 2] as const, Z90 = [Math.PI / 2, 0, 0] as const;
const CRATES: readonly TagName[] = ['crateHeads', 'crateSwap', 'crateHands', 'crateSoul', 'crateOld', 'crateBrain', 'crateCoffee', 'crateDoshik'];

function pallet(b: Builder, w: number, y = 0) {
  for (const z of [-0.45, 0, 0.45]) raw(b, w, 0.08, 0.1, C.cardDark, 0, y + 0.04, z * (w / 1.1));
  for (let i = 0; i < 5; i++) raw(b, 0.18, 0.035, w, C.wood, (i - 2) * ((w - 0.18) / 4), y + 0.098, 0);
}
/** Картонная коробка со скотчем; sides — на каких боках надпись: 1 спереди, 2 сзади, 4 справа, 8 слева. */
function carton(b: Builder, w: number, h: number, d: number, x: number, y: number, z: number, name: TagName | null, sides = 3, color: string = C.card) {
  b.box(w, h, d, color, x, y + h / 2, z, { c: 0.015 }); raw(b, 0.07, 0.004, d * 0.98, '#f0c98f', x, y + h + 0.001, z);
  if (!name) return;
  const k = Math.min(w * 0.82, h * 0.78 * (300 / 130)), kd = Math.min(d * 0.82, h * 0.78 * (300 / 130)), m = y + h * 0.52;
  if (sides & 1) tag(b, name, k, x, m, z + d / 2 + 0.0015); if (sides & 2) tag(b, name, k, x, m, z - d / 2 - 0.0015, BACK);
  if (sides & 4) tag(b, name, kd, x + w / 2 + 0.0015, m, z, [0, Math.PI / 2, 0]); if (sides & 8) tag(b, name, kd, x - w / 2 - 0.0015, m, z, [0, -Math.PI / 2, 0]);
}

const LEVELS = [0.18, 1.5, 2.82] as const;
const rackTall: PropSpec = { variants: 4, base: 0.6, make(b, v) {
  const post = v === 3 ? C.petrol : C.frame, rnd = seeded(v * 7 + 5);
  // Железо стоит вечно: по нему лазают. Слетает груз, на каждом этапе своя часть.
  b.as('frame', () => {
  for (const s of [-1, 1]) { for (const z of [-0.49, 0.49]) { raw(b, 0.1, 4.2, 0.1, post, s * 1.35, 2.1, z); raw(b, 0.11, 0.5, 0.11, C.yellow, s * 1.345, 0.25, z * 0.99); } for (let i = 0; i < 4; i++) raw(b, 0.05, 0.05, 1.18, post, s * 1.35, 0.75 + i * 0.95, 0, { r: [i % 2 ? 0.72 : -0.72, 0, 0] }); }
  for (const y of LEVELS) { for (const z of [-0.5, 0.5]) raw(b, 2.62, 0.13, 0.07, C.orange, 0, y - 0.05, z); raw(b, 2.62, 0.03, 0.95, C.deep, 0, y, 0); }
  // Глухая перегородка посередине: стеллаж не простреливается — пусть и не просвечивает.
  for (const y of LEVELS) for (const s of [-1, 1]) b.pic(2.6, 1.3, tagArt('louver'), 0, y + 0.65, s * 0.012, s > 0 ? {} : { r: BACK });
  raw(b, 2.62, 0.08, 0.06, C.orange, 0, 4.14, -0.49); raw(b, 2.62, 0.08, 0.06, C.orange, 0, 4.14, 0.49);
  }, { whole: true });
  LEVELS.forEach((y0, l) => {
    const y = y0 + 0.016, kind = (l + v) % 4, name = (k: number) => CRATES[(v * 3 + l * 2 + k) % CRATES.length]!;
    const load = (i: number, fn: () => void) => b.as('part', fn, { at: ([1, 3, 2] as const)[(i + l) % 3]! });
    if (kind === 0) for (let i = 0; i < 4; i++) load(i, () => botHead(b, -0.96 + i * 0.64, y, (i % 2) * 0.1 - 0.05, 1.25, [C.aqua, C.amber, C.alarm, C.lime][(i + v) % 4]!, (rnd() - 0.5) * 0.7));
    else if (kind === 1) { load(0, () => carton(b, 1.12, 0.92, 0.86, -0.62, y, 0, name(0))); load(1, () => carton(b, 0.9, 0.66, 0.8, 0.52, y, 0, name(1), 3, C.cardDark)); load(2, () => carton(b, 0.5, 0.3, 0.5, 0.45, y + 0.66, 0.02, null)); }
    else if (kind === 2) for (let i = 0; i < 3; i++) load(i, () => { const c = [C.petrol, C.violet, C.rust][(i + v) % 3]!, x = -0.85 + i * 0.85; b.box(0.74, 0.58, 0.8, c, x, y + 0.29, 0, { c: 0.04 }); b.box(0.78, 0.07, 0.84, C.shade, x, y + 0.6, 0, { c: 0.02 }); if (i === 1) tag(b, name(1), 0.6, x, y + 0.3, -0.4015, BACK); else tag(b, name(i / 2), 0.6, x, y + 0.3, 0.4015); });
    else { load(0, () => carton(b, 0.72, 0.52, 0.8, -0.85, y, 0, name(2))); load(2, () => carton(b, 0.72, 0.52, 0.8, -0.83, y + 0.525, 0.02, null, 0, C.cardDark)); load(1, () => { b.add(F.cyl(0.33, 0.33, 0.9, 14), C.blue, 0.12, y + 0.45, 0, { f: 'gloss' }); b.add(rodForm(0.335, 0.335, 0.05, 14), C.white, 0.12, y + 0.6, 0); }); load(2, () => carton(b, 0.62, 0.86, 0.8, 0.86, y, 0, name(3))); }
  });
  for (const s of [-1, 1]) b.pic(1.6, 0.09, tagArt('hazard'), 0, LEVELS[1] - 0.05, s * 0.5365, s > 0 ? {} : { r: BACK });
} };

const palletBoxes: PropSpec = { variants: 4, base: 0.64, make(b, v) {
  // Коробки слетают по одной, сверху вниз; нижняя левая держится вместе с поддоном.
  const n = (k: number) => CRATES[(v * 2 + k) % CRATES.length]!, y = 0.117, box = (at: 1 | 2 | 3, ...a: Parameters<typeof carton> extends [Builder, ...infer R] ? R : never) => b.as('part', () => carton(b, ...a), { at });
  b.as('frame', () => { pallet(b, 1.3); carton(b, 0.72, 0.68, 1.16, -0.25, y, 0, n(0), 11); });
  box(3, 0.48, 0.68, 1.12, 0.37, y, 0.01, n(1), 7, C.cardDark); box(2, 1.14, 0.38, 0.6, 0.01, y + 0.684, 0.27, n(2), 13); box(2, 0.62, 0.62, 0.52, -0.24, y + 0.684, -0.31, n(3), 10, C.cardDark); box(1, 0.46, 0.44, 0.5, 0.33, y + 0.684, -0.31, null);
  if (v % 2) { b.as('part', () => botHead(b, 0.28, y + 1.066, 0.25, 0.86, C.amber, 0.5), { at: 1 }); b.as('loose', () => raw(b, 0.4, 0.2, 0.35, C.teal, -0.28, y + 1.17, 0.27)); } else box(1, 0.6, 0.3, 0.45, 0.08, y + 1.066, 0.27, null, 0, C.cardDark);
  for (const x of [-0.585, 0.585]) b.as('part', () => raw(b, 0.035, 0.7, 1.19, C.blue, x, y + 0.35, 0));
} };

const palletLow: PropSpec = { variants: 3, base: 0.66, make(b, v) {
  const y = 0.117, some = (at: 1 | 2 | 3, fn: () => void) => b.as('part', fn, { at });
  b.as('frame', () => { pallet(b, 1.3); if (v === 0) carton(b, 0.6, 0.42, 0.58, -0.31, y, -0.3, 'crateDoshik', 10, C.cardDark); });
  if (v === 0) { some(2, () => carton(b, 0.6, 0.42, 0.58, -0.31, y, 0.3, 'crateCoffee', 9)); some(3, () => carton(b, 0.6, 0.42, 0.58, 0.31, y, 0.3, 'crateDoshik', 5, C.cardDark)); some(2, () => carton(b, 0.6, 0.42, 0.58, 0.31, y, -0.3, 'crateCoffee', 6)); some(1, () => carton(b, 0.52, 0.2, 0.42, 0.05, y + 0.424, 0.02, null)); }
  else if (v === 1) { const rnd = seeded(9); for (let i = 0; i < 6; i++) b.as(i ? 'part' : 'frame', () => { if (i === 4) tag(b, 'crateSoul', 0.42, 0, y + 0.4205, 0.27, [-Math.PI / 2, 0, 0.1]); b.puff(0.62, 0.24, 0.42, i % 2 ? C.shade : C.white, i < 4 ? (i % 2 ? 0.31 : -0.31) : 0.0, y + 0.11 + (i < 4 ? 0 : 0.19), i < 4 ? (i < 2 ? 0.3 : -0.3) : (i - 4.5) * 0.52, { p: 4, seg: 2, f: 'soft', r: [0, (rnd() - 0.5) * 0.24, 0] }); }, i ? { at: ([1, 3, 2, 3, 1, 2] as const)[i]! } : {}); }
  else { b.box(1.1, 0.2, 1.1, C.frame, 0, y + 0.1, 0, { c: 0.03 }); b.pic(1, 0.08, tagArt('hazard'), 0, y + 0.1, 0.5515); b.pic(1, 0.08, tagArt('hazard'), 0, y + 0.1, -0.5515, { r: BACK }); some(1, () => botHead(b, -0.28, y + 0.2, 0.22, 1.15, C.alarm, 0.3)); some(2, () => botHead(b, 0.27, y + 0.2, 0.26, 1.15, C.aqua, -0.3)); some(2, () => botHead(b, -0.26, y + 0.2, -0.27, 1.15, C.lime, 2.7)); some(3, () => botHead(b, 0.29, y + 0.2, -0.25, 1.15, C.amber, 3.4)); }
} };

/** Рифлёный лист лицом в +Z: n трапециевидных волн, 8 треугольников на волну. */
const waves = (w: number, h: number, n: number, d: number) => F.form(`waves${w},${h},${n}`, () => {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], step = w / n, pts: [number, number][] = [[-w / 2, 0]];
  for (let i = 0; i < n; i++) { const x = -w / 2 + i * step; pts.push([x + step * 0.16, 0], [x + step * 0.3, d], [x + step * 0.7, d], [x + step * 0.84, 0]); } pts.push([w / 2, 0]);
  for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1]!, [x1, z1] = pts[i]!, l = Math.hypot(x1 - x0, z1 - z0), nx = (z0 - z1) / l, nz = (x1 - x0) / l, o = pos.length / 3; pos.push(x0, -h / 2, z0, x1, -h / 2, z1, x1, h / 2, z1, x0, h / 2, z0); for (let k = 0; k < 4; k++) nor.push(nx, 0, nz); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
});
const containerBlue: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const [c, d] = ([['#2f6fe0', '#234fae'], [C.rust, '#a83f12'], [C.petrol, '#0a586a']] as const)[v]!;
  // Короб и рёбра стоят всегда: на крыше бегают. Рифлёные листы по бокам отваливаются секциями, за ними груз.
  b.as('frame', () => raw(b, 5.88, 2.4, 2.26, d, 0, 1.3, 0), { whole: true });
  b.as('frame', () => {
    raw(b, 5.96, 0.14, 2.36, C.ink, 0, 0.08, 0); for (let i = 0; i < 9; i++) raw(b, 0.3, 0.03, 2.1, c, -2.6 + i * 0.65, 2.505, 0);
    for (const y of [0.17, 2.52]) for (const s of [-1, 1]) { b.box(6, 0.16, 0.12, c, 0, y, s * 1.14, { c: 0.02 }); raw(b, 0.12, 0.16, 2.1, c, s * 2.94, y, 0); }
    for (const x of [-1, 1]) for (const s of [-1, 1]) b.box(0.16, 2.6, 0.16, c, x * 2.92, 1.3, s * 1.12, { c: 0.025 });
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.as('door', () => b.add(waves(1.14, 2.3, 3, 0.055), c, (i - 2) * 1.14, 1.33, s * 1.13, s > 0 ? {} : { r: BACK }), { at: i === 1 || i === 3 ? 2 : 3, inside: 'shelves' });
    b.as('part', () => { raw(b, 3.5, 0.78, 0.03, C.shade, 0, 1.44, s * 1.183); b.pic(3.4, 0.7512, tagArt('container'), 0, 1.44, s * 1.1995, s > 0 ? {} : { r: BACK }); }, { at: 1 });
  }
  // Двери с засовами на торце +X, глухая стенка на −X.
  for (const z of [-0.52, 0.52]) {
    b.as('door', () => { b.box(0.05, 2.12, 1.0, c, 2.945, 1.33, z, { c: 0.02 }); if (z > 0) tag(b, 'containerDoor', 0.62, 2.9715, 1.78, z, [0, Math.PI / 2, 0]); }, { inside: 'shelves' });
    for (const k of [-0.22, 0.22]) b.as('loose', () => { rod(b, 0.025, 0.025, 2.1, C.chrome, 2.974, 1.33, z + k, { seg: 6, f: 'metal' }); raw(b, 0.03, 0.05, 0.22, C.steel, 2.982, 1.05, z + k); });
  }
  for (let i = 0; i < 6; i++) b.as('glued', () => raw(b, 0.05, 2.1, 0.2, c, -2.95, 1.33, -0.9 + i * 0.36)); tag(b, 'crateOld', 1.0, -2.9765, 1.5, 0, [0, -Math.PI / 2, 0]);
} };

const forklift: PropSpec = { variants: 2, base: 0.62, shared: true, make(b, v) {
  const [c, d] = ([[C.yellow, '#d99a10'], [C.orange, C.rust]] as const)[v]!;
  for (const s of [-1, 1]) { for (const [z, r, w] of [[0.42, 0.27, 0.2], [-0.72, 0.22, 0.17]] as const) { b.cyl(r, r, w, C.ink, s * 0.53, r, z, { r: X90, seg: 14, c: 0.04 }); b.cyl(r * 0.55, r * 0.55, w + 0.02, C.steel, s * 0.53, r, z, { r: X90, seg: 10, c: 0.01 }); } b.box(0.18, 0.12, 0.8, d, s * 0.5, 0.59, 0.36, { c: 0.04 }); }
  b.box(0.92, 0.42, 1.5, d, 0, 0.42, -0.1, { c: 0.05 }); b.box(1.12, 0.62, 0.62, c, 0, 0.72, -0.77, { c: 0.1 }); b.box(0.8, 0.1, 0.4, C.ink, 0, 1.05, -0.76, { c: 0.02 }); b.box(0.5, 0.12, 0.45, C.ink, 0, 0.7, -0.22, { c: 0.04 }); b.box(0.5, 0.5, 0.12, C.ink, 0, 0.98, -0.45, { c: 0.04, r: [-0.12, 0, 0] });
  // Кабина без водителя: вместо него экран, которому всё равно.
  b.as('part', () => { for (const s of [-1, 1]) { b.box(0.055, 1.42, 0.055, C.ink, s * 0.47, 1.44, -0.53, { c: 0.01 }); b.box(0.055, 1.3, 0.055, C.ink, s * 0.47, 1.52, 0.33, { c: 0.01, r: [0.05, 0, 0] }); raw(b, 0.05, 0.05, 0.86, C.ink, s * 0.47, 2.14, -0.1); } b.box(1.04, 0.05, 0.98, c, 0, 2.165, -0.1, { c: 0.015 }); for (const z of [-0.3, -0.05, 0.2]) raw(b, 0.9, 0.03, 0.05, C.ink, 0, 2.12, z); }, { at: 3 });
  b.box(0.7, 0.3, 0.12, d, 0, 0.88, 0.36, { c: 0.03 }); b.in(0, 1.16, 0.2, [0.2, 0, 0], () => { b.box(0.42, 0.29, 0.05, C.ink, 0, 0, 0, { c: 0.02 }); b.pic(0.37, 0.2405, displayArt('lift'), 0, 0, -0.0265, { r: BACK }); b.pic(0.37, 0.2405, displayArt('lift'), 0, 0, 0.0265); }); rod(b, 0.02, 0.02, 0.2, C.ink, 0, 1.0, 0.24, { seg: 6 });
  // Мачта и вилы
  for (const s of [-1, 1]) b.as('part', () => { b.box(0.12, 0.05, 0.66, C.chrome, s * 0.25, 0.09, 0.9, { c: 0.015, f: 'metal' }); b.box(0.12, 0.5, 0.05, C.chrome, s * 0.25, 0.32, 0.79, { c: 0.012, f: 'metal' }); }, { at: s > 0 ? 1 : 2 });
  b.as('part', () => { for (const s of [-1, 1]) b.box(0.09, 1.95, 0.09, C.steel, s * 0.33, 1.02, 0.7, { c: 0.015, f: 'metal' }); for (const y of [0.3, 0.55, 1.1, 1.9]) raw(b, 0.74, 0.07, 0.05, y < 1 ? C.ink : C.steel, 0, y, 0.755); rod(b, 0.045, 0.045, 1.4, C.chrome, 0, 0.9, 0.69, { seg: 8, f: 'metal' }); });
  for (const s of [-1, 1]) { b.lamp(rodForm(0.05, 0.05, 0.03, 8), C.ice, 2.4, s * 0.4, 1.98, 0.37, { r: Z90 }); bar(b, 0.12, 0.06, 0.01, C.alarm, 1.7, s * 0.4, 0.86, -1.083); tag(b, v ? 'liftB' : 'lift', 0.5, s * 0.5615, 0.76, -0.77, [0, s * Math.PI / 2, 0]); }
  b.pic(1.0, 0.08, tagArt('hazard'), 0, 0.55, -1.0815, { r: BACK }); b.lamp(rodForm(0.05, 0.06, 0.03, 8), C.amber, 2.4, -0.3, 2.186, -0.4);
} };

const BARRELS = [['#22b4d8', 'barrelCool'], ['#3f74ff', 'barrelTears'], ['#f0b41c', 'barrelOil'], ['#ef4596', 'barrelHype']] as const;
/** Бочка с двумя рёбрами; надпись огибает бок. */
function drum(b: Builder, x: number, z: number, i: number, yaw: number, seg = 14, y = 0) {
  const [c, name] = BARRELS[i % BARRELS.length]!;
  b.in(x, y, z, [0, yaw, 0], () => {
    b.add(F.turn([[0.3, 0], [0.31, 0.03], [0.292, 0.07], [0.292, 0.26], [0.308, 0.295], [0.292, 0.33], [0.292, 0.59], [0.308, 0.625], [0.292, 0.66], [0.292, 0.85], [0.31, 0.89], [0.29, 0.92], [0.28, 0.895], [0, 0.895]], seg), c, 0, 0, 0, { f: 'gloss' });
    b.cyl(0.045, 0.045, 0.02, C.ink, 0.13, 0.902, 0.08, { seg: 7, c: 0.003 });
    for (const t of [0, Math.PI]) b.art(F.form('drumTag', () => new THREE.CylinderGeometry(0.2965, 0.2965, 0.24, 5, 1, true, -0.68, 1.36)), tagArt(name), 0, 0.46, 0, { r: [0, t, 0] });
  });
}
const barrel: PropSpec = { variants: 4, base: 0.62, make(b, v) { drum(b, 0, 0, v, 0, 16); } };
const barrelGroup: PropSpec = { variants: 3, base: 0.62, make(b, v) {
  // Вылетают целыми и катятся: их распирает припрятанная посередине коробка. Последняя рвётся на месте.
  b.as('frame', () => carton(b, 0.42, 0.5, 0.42, 0, 0, 0, 'crateDoshik', 15));
  for (let i = 0; i < 4; i++) b.as(i === 3 ? 'frame' : 'part', () => drum(b, i % 2 ? 0.335 : -0.335, i < 2 ? 0.335 : -0.335, i + v, [0.3, -0.35, 2.6, 0.6][i]!, 12), i === 3 ? {} : { at: ([1, 2, 3] as const)[i]! });
} };

const crateMetal: PropSpec = { variants: 4, base: 0.62, make(b, v) {
  const [c, d, name] = ([[C.petrol, '#0b5f73', 'crateBrain'], [C.frame, '#414e8c', 'crateHeads'], [C.rust, '#a83f12', 'crateSwap'], ['#d99a10', '#ab7509', 'crateHands']] as const)[v]!;
  // Внутри то, что обещано на наклейке: мозги, головы, запчасти, руки.
  b.as('frame', () => { raw(b, 1.04, 0.56, 1.04, C.ink, 0, 0.34, 0); for (const s of [-1, 1]) raw(b, 0.04, 1.08, 1.02, d, s * 0.53, 0.6, 0); });
  for (const s of [-1, 1]) b.as('part', () => { raw(b, 1.1, 1.08, 0.04, d, 0, 0.6, s * 0.53); tag(b, name, 0.84, 0, 0.62, s * 0.5515, s > 0 ? undefined : BACK); }, { at: s > 0 ? 2 : 3 });
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? 0.25 : -0.25, z = i < 2 ? 0.25 : -0.25, yaw = (i * 2.1) % 3 - 1;
    b.as('part', () => {
      if (v === 0) { for (const s of [-1, 1]) b.puff(0.22, 0.24, 0.34, '#ff9ec4', x + s * 0.09, 0.76, z, { p: 2.6, seg: 3, f: 'gloss', r: [0, 0, s * 0.15] }); b.box(0.14, 0.12, 0.16, '#e87fae', x, 0.67, z, { c: 0.03 }); }
      else if (v === 1) botHead(b, x, 0.63, z, 0.95, [C.aqua, C.alarm, C.lime, C.amber][i]!, yaw);
      else if (v === 2) { if (i % 2) b.add(F.turn([[0.05, 0], [0.19, 0.02], [0.19, 0.13], [0.05, 0.15]], 9), C.yellow, x, 0.63, z, { f: 'metal' }); else { b.box(0.34, 0.24, 0.24, C.teal, x, 0.75, z, { c: 0.04, r: [0, yaw, 0] }); rod(b, 0.05, 0.05, 0.42, C.steel, x, 0.76, z, { r: X90, seg: 8, f: 'metal' }); } }
      else botHand(b, x, 0.62, z, 1.25, i % 2 ? C.orange : C.teal, [0.15, yaw, 0.12]);
    }, { at: i < 2 ? 2 : 3 });
  }
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) b.box(0.15, 1.2, 0.15, c, s * 0.525, 0.6, z * 0.525, { c: 0.03 });
    for (const y of [0.075, 1.125]) { const o = { c: y > 1 ? 0.025 : 0 }; b.box(0.92, 0.15, 0.12, c, 0, y, s * 0.54, o); b.box(0.12, 0.15, 0.92, c, s * 0.54, y, 0, o); }
    tag(b, name, 0.84, s * 0.5515, 0.62, 0, [0, s * Math.PI / 2, 0]);
    for (const a of [0, Math.PI / 2]) b.in(0, 0, 0, [0, a, 0], () => raw(b, 0.26, 0.05, 0.05, C.ink, 0, 0.94, s * 0.565));
  }
  b.as('part', () => { raw(b, 0.94, 0.03, 0.94, d, 0, 1.155, 0); for (const z of [-0.3, 0, 0.3]) raw(b, 0.8, 0.02, 0.09, c, 0, 1.175, z); }, { at: 1 }); for (const x of [-1, 1]) for (const z of [-1, 1]) bar(b, 0.05, 0.006, 0.05, C.aqua, 1.4, x * 0.525, 1.1965, z * 0.525);
} };

const cableReel: PropSpec = { variants: 3, base: 0.62, make(b, v) {
  const cable = [C.orange, C.teal, C.violet][v]!;
  b.in(0, 0.625, 0, Z90, () => {
    for (const s of [-1, 1]) b.as('part', () => { tag(b, 'reel', 0.6, 0, s * 0.3735, -0.305, [-Math.PI / 2, s > 0 ? 0 : Math.PI, 0]); b.cyl(0.622, 0.622, 0.075, C.wood, 0, s * 0.335, 0, { seg: 20, c: 0.015 }); b.cyl(0.13, 0.13, 0.02, C.ink, 0, s * 0.3648, 0, { seg: 10, c: 0.003 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; raw(b, 0.05, 0.012, 0.05, C.steel, Math.cos(a) * 0.47, s * 0.3685, Math.sin(a) * 0.47); } }, { at: s > 0 ? 2 : 3 });
    // Намотка — тело вращения с буграми витков.
    const coil: [number, number][] = [[0.3, -0.3]]; for (let i = 0; i < 6; i++) { const y = -0.3 + i * 0.1; coil.push([0.44, y + 0.012], [0.475, y + 0.05], [0.44, y + 0.088]); } coil.push([0.3, 0.3]); b.add(F.turn(coil, 18), cable, 0, 0, 0, { f: 'gloss' });
  });
  b.tube([[0.36, 0.95, 0.2], [0.5, 0.7, 0.22], [0.52, 0.3, 0.2], [0.56, 0.06, 0.1], [0.45, 0.04, -0.15]], 0.024, cable, { seg: 10, rad: 5, f: 'gloss' });
  for (const s of [-1, 1]) b.box(0.18, 0.1, 0.6, C.cardDark, s * 0.36, 0.079, 0, { c: 0.02, r: [0, 0, s * 0.32] });
} };

export const STORE = { rackTall, palletBoxes, palletLow, containerBlue, forklift, barrel, barrelGroup, crateMetal, cableReel };
