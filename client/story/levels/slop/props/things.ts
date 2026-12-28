/** Вещи, которые нейросеть видела на картинках: вывески, часы, коты из теста, лестницы в никуда, автобус и домик. */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { HOUSE } from '../../../../../shared/story/levels/slop/spots';
import { C, INK, SIGNS, TONES, bark, blend, easelArt, signArt, words } from '../art';
import { flesh, sculpt, type Bulb } from '../flesh';
import { crown } from './trees';
import { eye, shroom } from './plants';

const X90 = [Math.PI / 2, 0, 0] as const;
const CRUST = [['#8a3f1a', '#e09a4a', '#ffd890'], ['#5a3a5a', '#c08a9a', '#ffe0d0'], ['#a04a10', '#ffb04a', '#ffe8a0'], ['#4a4a6a', '#9aa0c0', '#f0f0ff']] as const;
export const loafArt = (n: number) => { const [a, m, z] = CRUST[n % 4]; return blend(`loaf${n % 4}`, a, m, z, 5); };

/** Кот-буханка: корочка, надрезы, морда и лишние лапы. */
export function loafCat(b: Builder, n: number): void {
  b.as('frame', () => { b.art(sculpt(`slop-loaf`, () => { const l: Bulb[] = [{ a: [-0.42, 0.42, 0], b: [0.42, 0.42, 0], ra: 0.4, rb: 0.42, s: [1, 0.95, 1.08] }, { a: [0.62, 0.66, 0.16], ra: 0.3 }, { a: [0.58, 0.88, -0.02], b: [0.56, 1.06, -0.09], ra: 0.12, rb: 0.03, k: 0.05 }, { a: [0.6, 0.88, 0.34], b: [0.58, 1.06, 0.41], ra: 0.12, rb: 0.03, k: 0.05 }, { a: [-0.75, 0.3, 0.2], b: [-0.3, 0.16, 0.56], ra: 0.12, rb: 0.08 }]; for (let i = 0; i < 5; i++) l.push({ a: [-0.45 + i * 0.24, 0.12, 0.42], ra: 0.1 }); for (let i = 0; i < 3; i++) l.push({ a: [-0.42 + i * 0.3, 0.88, -0.24], b: [-0.3 + i * 0.3, 0.9, 0.24], ra: 0.05, cut: true, k: 0.06 }); return flesh(l, { cell: 0.075, k: 0.12 }); }), loafArt(n)); });
  // Внутри он нарезан: ломти видно только на сломе, на третьем этапе они вываливаются.
  for (let i = 0; i < 6; i++) b.as('part', () => b.cyl(0.31, 0.31, 0.11, i % 2 ? '#ffe2ac' : '#ffedc8', -0.52 + i * 0.2, 0.43, 0, { r: [0, 0, Math.PI / 2], seg: 12, c: 0.02, f: 'soft' }), { at: i % 2 ? 2 : 3 });
  for (const q of [-1, 1]) b.as('loose', () => b.tube([[0.905, 0.74, 0.1 + q * 0.13], [0.935, 0.7, 0.16 + q * 0.13], [0.9, 0.73, 0.22 + q * 0.13]], 0.018, INK, { seg: 5, rad: 4 }));
  b.as('loose', () => b.puff(0.07, 0.06, 0.09, '#ff6a8a', 0.93, 0.62, 0.16, { p: 2.2, seg: 2, f: 'gloss' }));
  for (const q of [-1, 1]) for (let i = 0; i < 2; i++) b.as('loose', () => b.tube([[0.88, 0.6 - i * 0.04, 0.16 + q * 0.12], [0.94, 0.62 - i * 0.08, 0.16 + q * 0.42]], 0.006, '#fff8ea', { seg: 2, rad: 3 }), { at: i ? 2 : 1 });
}
/** Циферблат по-далиевски: стекает через край. count — сколько делений. */
export function softClock(b: Builder, key: string, R: number, count: number, drip: number): void {
  const g = F.form(`slop-clock${key}`, () => {
    const q = new THREE.CircleGeometry(R, 36, 0, Math.PI * 2), rings = new THREE.RingGeometry(0.001, R, 36, 8); q.dispose();
    const p = rings.getAttribute('position'), uv = rings.getAttribute('uv');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x / R / 2 + 0.5, y / R / 2 + 0.5); const low = Math.max(0, -y / R - 0.1); p.setXYZ(i, x * (1 + low * 0.15), y - low * low * drip * R * (1 + 0.5 * Math.sin(x * 4 / R)), low * low * R * 0.35); }
    rings.computeVertexNormals(); return rings;
  });
  const face = words(`clock${count}`, 256, 256, [''], '#fff6da', INK);
  const t = (face.mat as THREE.MeshStandardMaterial).map as THREE.CanvasTexture, c = (t.image as HTMLCanvasElement).getContext('2d')!;
  c.fillStyle = '#fff6da'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#b8862a'; c.lineWidth = 16; c.beginPath(); c.arc(128, 128, 119, 0, 7); c.stroke(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${count > 12 ? 32 : 34}px Arial, sans-serif`;
  for (let i = 1; i <= count; i++) { const a = (i / count) * 6.283; c.fillText(String(i), 128 + Math.sin(a) * 92, 130 - Math.cos(a) * 92); }
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 - 36, 128 - 34); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 12, 128 - 74); c.stroke(); c.fillStyle = '#e0245e'; c.beginPath(); c.arc(128, 128, 11, 0, 7); c.fill(); t.needsUpdate = true;
  b.art(g, face, 0, 0, 0.03); b.add(g, '#c9922e', 0, 0, -0.03, { s: [1.05, 1.05, 1], f: 'leaf' });
}

export const THINGS: Record<string, PropSpec> = {
  arch: { variants: 1, base: 0.8, make(b) {
    // Две руки держат вывеску. Правая — тоже левая.
    for (const q of [-1, 1]) b.as('frame', () => { b.art(sculpt(`slop-arch${q}`, () => { const l: Bulb[] = [{ a: [q * 3.1, -0.3, 0], b: [q * 3.2, 2.4, 0], ra: 0.55, rb: 0.4 }, { a: [q * 3.2, 2.4, 0], b: [q * 3.2, 4.2, -0.1], ra: 0.4, rb: 0.46 }, { a: [q * 3.15, 4.6, -0.05], ra: 0.5, s: [1, 1, 0.8] }]; for (let i = 0; i < 6; i++) l.push({ a: [q * 3.05, 4.3 + i * 0.15, 0.1], b: [q * (2.42 - i * 0.02), 4.2 + i * 0.22, 0.42], ra: 0.15, rb: 0.12 }); return flesh(l, { cell: 0.19, k: 0.22 }); }), bark(q > 0 ? 0 : 2)); });
    b.as('part', () => { b.box(6.6, 1.8, 0.2, '#7a3a2a', 0, 4.75, 0.12, { c: 0.08, r: [0, 0, 0.03] });
    b.pic(4.6, 1.5, words('arch', 1024, 330, ['ДОБРРО ПОЖЖ', 'в лесс галлюцынаций'], '#fff0c0', '#b01f7a'), 0, 4.75, 0.235, { r: [0, 0, 0.03] }); b.pic(4.6, 1.5, words('archback', 1024, 330, ['НУ КУДА', 'обратно нельзя, там сгенерировано'], '#c8ffe8', '#5a1f8f'), 0, 4.75, 0.005, { r: [0, Math.PI, -0.03] }); }, { at: 3 });
    for (let i = 0; i < 9; i++) b.as('loose', () => shroom(b, -2.8 + i * 0.7, 5.62 + i * 0.02, 0.1, 0.16 + (i % 3) * 0.08, 0.12 + (i % 2) * 0.05, i, 0, 8), { at: i % 2 ? 1 : 2 });
    crown(b, new THREE.Vector3(-3.1, 5.3, -0.2), 0.7, 5, 0, () => 0.42); crown(b, new THREE.Vector3(3.1, 5.3, -0.2), 0.7, 5, 1, () => 0.6);
  } },
  sign: { variants: SIGNS.length, base: 0.85, make(b, v) {
    b.as('frame', () => { b.tube([[0, 0, 0], [0.05, 1, 0.03], [-0.03, 2.3, 0]], 0.075, C.wood, { seg: 8, rad: 7 }); b.box(1.8, 1.35, 0.1, '#7a3f22', 0, 1.65, 0.08, { c: 0.05, r: [0, 0, (v % 3 - 1) * 0.05] });
    b.pic(1.68, 1.24, signArt(v), 0, 1.65, 0.136, { r: [0, 0, (v % 3 - 1) * 0.05] }); }); for (const q of [-1, 1]) b.as('loose', () => b.cyl(0.05, 0.05, 0.04, C.sun, q * 0.78, 2.2, 0.14, { r: X90, seg: 8, f: 'metal' }));
    b.as('loose', () => shroom(b, 0.3, 0, 0.1, 0.24, 0.13, v, 0.3, 8)); b.as('loose', () => b.puff(0.5, 0.16, 0.3, C.lime, -0.4, 2.34, 0.08, { p: 2.4, seg: 2, f: 'soft' }));
  } },
  clock: { variants: 3, base: 0.8, make(b, v) {
    // Сухая ветка-палец, через неё перекинуты растаявшие часы.
    b.as('frame', () => { b.art(sculpt(`slop-clocktree`, () => flesh([{ a: [0, -0.1, 0], b: [0.05, 1.5, 0], ra: 0.17, rb: 0.12 }, { a: [0.05, 1.5, 0], b: [0.95, 1.95, 0], ra: 0.12, rb: 0.08 }, { a: [0.05, 1.45, 0], b: [-0.7, 2.25, 0.1], ra: 0.1, rb: 0.05 }, { a: [0, 0, 0], b: [0.4, 0, 0.3], ra: 0.12, rb: 0.04 }, { a: [0, 0, 0], b: [-0.4, 0, 0.25], ra: 0.12, rb: 0.04 }], { cell: 0.08, k: 0.12 })), bark(v + 2)); });
    b.as('part', () => b.in(0.62, 1.78, 0.16, [-0.12, 0.1, -0.1], () => softClock(b, `s${v}`, 0.6, 13 + v, 0.9)));
    b.as('loose', () => shroom(b, 0.3, 0, 0.34, 0.34, 0.2, v, 0.3, 9)); b.as('loose', () => shroom(b, -0.3, 0, 0.3, 0.22, 0.13, v + 1, -0.3, 8)); b.as('loose', () => shroom(b, 0.1, 1.5, 0.12, 0.16, 0.1, v + 2, 0.2, 8));
  } },
  loaf: { variants: 4, base: 0.8, make(b, v) { loafCat(b, v); } },
  easel: { variants: 3, base: 0.85, make(b, v) {
    for (const [x, z, t] of [[-0.6, 0.2, 0.06], [0.6, 0.2, -0.06], [0, -0.4, 0]] as const) b.as('frame', () => b.cyl(0.035, 0.045, 2.2, C.wood, x, 1.08, z * (z < 0 ? 0.6 : 1), { r: [z > 0 ? -0.12 : 0.24, 0, t], seg: 6 }), { whole: true });
    b.as('part', () => b.box(1.5, 0.08, 0.18, C.wood, 0, 0.62, 0.3), { at: 3 }); b.as('part', () => { b.box(1.36, 1.74, 0.06, '#4a2a18', 0, 1.45, 0.2, { r: [-0.12, 0, 0] }); b.pic(1.3, 1.68, easelArt(v), 0, 1.45, 0.236, { r: [-0.12, 0, 0] }); });
    for (let i = 0; i < 4; i++) b.as('loose', () => b.puff(0.16, 0.05, 0.16, [C.pink, C.teal, C.sun, C.violet][i], -0.45 + i * 0.3, 0.68, 0.34, { p: 2.4, seg: 2, f: 'gloss' }));
  } },
  stump: { variants: 1, base: 0.7, make(b) {
    b.as('frame', () => { b.art(sculpt('slop-stump', () => { const l: Bulb[] = [{ a: [0, -0.1, 0], b: [0, 0.62, 0], ra: 0.62, rb: 0.5 }]; for (let i = 0; i < 6; i++) { const a = i * 1.05; l.push({ a: [Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4], b: [Math.cos(a) * 0.66, -0.02, Math.sin(a) * 0.66], ra: 0.16, rb: 0.1 }); } l.push({ a: [0, 1.32, 0], ra: 0.62, cut: true, k: 0.05 }); return flesh(l, { cell: 0.1, k: 0.15 }); }), bark(0)); });
    b.as('part', () => { b.cyl(0.5, 0.5, 0.05, '#ffd9a0', 0, 0.76, 0, { seg: 20 }); for (const r of [0.4, 0.29, 0.18, 0.08]) b.add(F.turn([[r - 0.02, 0], [r, 0.012], [r + 0.02, 0]], 20), '#e08a4a', 0, 0.786, 0); });
    b.as('loose', () => { b.box(0.34, 0.03, 0.24, '#2f3350', 0.1, 0.8, 0.05, { r: [0, 0.5, 0] }); b.box(0.34, 0.22, 0.025, '#2f3350', 0.03, 0.9, -0.07, { r: [-0.3, 0.5, 0] }); b.lamp(F.box(0.3, 0.18, 0.01, 0), '#5ff2e0', 1.6, 0.037, 0.905, -0.055, { r: [-0.3, 0.5, 0] }); });
  } },
  stairs: { variants: 1, base: 0.75, make(b) {
    // Лестница в никуда: перила путают, где верх.
    for (let i = 0; i < 6; i++) { b.box(1.8, 0.4 * (i + 1), 0.64, i % 2 ? '#ff9ac8' : '#ffc46a', 0, 0.2 * (i + 1), 1.95 - i * 0.65 - 0.325, { c: 0.04 }); b.box(1.86, 0.07, 0.68, '#fff0d8', 0, 0.4 * (i + 1) - 0.034, 1.95 - i * 0.65 - 0.325, { c: 0.02 }); }
    for (const q of [-1, 1]) { b.tube([[q * 0.86, 0.4, 1.8], [q * 0.86, 1.5, 1.7], [q * 0.9, 2.1, 0.4], [q * 0.7, 3.0, -1], [q * 1.0, 3.1, -1.9], [q * 0.8, 2.3, -2]], 0.055, C.violet, { seg: 24, rad: 7, f: 'gloss' }); for (let i = 0; i < 4; i++) b.cyl(0.035, 0.035, 1.05, C.teal, q * 0.86, 0.9 + i * 0.5, 1.4 - i * 0.8, { seg: 6 }); }
    eye(b, 0, 2.75, -1.6, 0.22, C.teal, [0, 0.2]);
  } },
  bench: { variants: 1, base: 0.8, make(b) {
    // Доски слетают по одной, ноги в кроссовках остаются ни с чем.
    for (let i = 0; i < 3; i++) b.as('part', () => b.box(2.2, 0.06, 0.2, i % 2 ? '#ffb45a' : '#ff8a5a', 0, 0.5, -0.24 + i * 0.24, { c: 0.02 }), { at: i === 2 ? 2 : 3 }); for (let i = 0; i < 2; i++) b.as('part', () => b.box(2.1, 0.18, 0.05, '#ff9a5a', 0, 0.72 + i * 0.22, -0.36, { c: 0.02, r: [-0.16, 0, 0.02] }), { at: i ? 1 : 2 });
    for (let i = 0; i < 7; i++) { const x = -0.95 + i * 0.32; b.as(i % 3 === 1 ? 'loose' : 'frame', () => { b.tube([[x, 0.48, i % 2 ? 0.2 : -0.24], [x + 0.06, 0.24, i % 2 ? 0.34 : -0.32], [x + (i % 3 - 1) * 0.1, 0.02, i % 2 ? 0.22 : -0.26]], 0.035, C.plum, { seg: 6, rad: 5 }); b.puff(0.13, 0.08, 0.18, '#ffd23f', x + (i % 3 - 1) * 0.1, 0.04, i % 2 ? 0.26 : -0.22, { p: 2.4, seg: 2 }); }, i % 3 === 1 ? { at: 1 } : { whole: true }); }
  } },
  bus: { variants: 1, base: 0.7, make(b) {
    // Автобус №404 врос в мох. Колёс пять, дверей ноль.
    b.puff(7.2, 2.5, 2.5, '#ffb02e', 0, 1.62, 0, { p: 7, seg: 6, f: 'gloss' }); b.box(7.0, 0.3, 2.56, '#ff4fa8', 0, 1.05, 0, { c: 0.08 }); b.puff(6.4, 0.5, 2.2, '#ffd86a', 0, 2.8, 0, { p: 5, seg: 4 });
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { b.as('door', () => b.box(0.82, 0.8 + (i === 2 ? 0.3 : 0), 0.06, '#8fd8f0', -2.75 + i * 1.02, 2.0 - (i === 4 ? 0.24 : 0), s * 1.235, { c: 0.06, f: 'gloss', r: [0, 0, i === 3 ? 0.2 : 0] }), { inside: 'empty', at: i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3 }); } for (let i = 0; i < 5; i++) { const x = -2.7 + i * 1.32; b.as(i % 2 ? 'part' : 'glued', () => { b.cyl(0.42, 0.42, 0.3, INK, x, 0.4, s * 1.12, { r: X90, seg: 16, c: 0.06 }); b.cyl(0.2, 0.2, 0.34, '#c9d2e0', x, 0.4, s * 1.12, { r: X90, seg: 10, f: 'metal' }); }, { at: i === 1 ? 2 : 3 }); } b.pic(2.6, 0.42, words('bus', 512, 84, ['МАРШРУТ НЕ НАЙДДЕН'], '#2a1040', '#ffe08a'), 0.6, 1.36, s * 1.262, { r: [0, s > 0 ? 0 : Math.PI, 0] }); }
    b.box(0.08, 1.05, 2.0, '#8fd8f0', 3.52, 2.0, 0, { c: 0.05, f: 'gloss' }); b.box(0.1, 0.42, 1.7, INK, 3.52, 2.72, 0, { c: 0.04 }); b.pic(1.6, 0.36, words('route', 384, 86, ['404 · НИКУДА'], '#1c1030', '#ffb02e'), 3.58, 2.72, 0, { r: [0, Math.PI / 2, 0] });
    for (const z of [-0.8, 0.8]) b.as('loose', () => b.lamp(F.puff(0.14, 0.34, 0.34, 2.4, 3), '#fff0b0', 2.4, 3.56, 0.95, z)); for (const q of [-1, 1]) b.as('loose', () => eye(b, 3.62, 1.98, q * 0.45, 0.24, C.violet, [Math.PI / 2, 0]), { at: q > 0 ? 1 : 2 });
    b.as('part', () => b.puff(4.4, 0.4, 2.1, C.lime, -1, 3.0, 0, { p: 3, seg: 4, f: 'soft' }), { at: 3 }); for (let i = 0; i < 6; i++) b.as('loose', () => shroom(b, -2.8 + i * 0.8, 3.12, Math.sin(i * 2) * 0.6, 0.3 + (i % 3) * 0.12, 0.2, i, 0.2, 9), { at: i % 2 ? 1 : 2 }); crown(b, new THREE.Vector3(-3.3, 0.6, 0.9), 0.7, 5, 4, () => 0.5); crown(b, new THREE.Vector3(3.0, 0.4, -1.2), 0.6, 4, 1, () => 0.3);
  } },
  bridge: { variants: 1, base: 0.8, make(b) {
    // Перила мостика: сплетённые пальцы.
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const x = -2.1 + i * 0.84; b.tube([[x, 0, s * 2.25], [x + 0.05, 0.6, s * (2.25 + (i % 2) * 0.1)], [x + 0.3, 1.05, s * 2.3]], 0.1, TONES[i % 3].mid, { seg: 6, rad: 6 }); b.puff(0.13, 0.18, 0.1, TONES[i % 3].nail, x + 0.3, 1.1, s * 2.3, { p: 2.2, seg: 2, f: 'gloss' }); } b.tube([[-2.4, 0.72, s * 2.28], [-0.8, 0.82, s * 2.36], [0.9, 0.7, s * 2.24], [2.4, 0.8, s * 2.3]], 0.07, C.sun, { seg: 14, rad: 6 }); }
  } },
  house: { variants: 1, base: 0.75, make: house },
};

/** Домик: стены по блокам столкновений, крыша-гриб, труба, внутри — коврик, портрет и лампочка. */
function house(b: Builder): void {
  const { half: A, high: T, door: D, doorHigh: DH } = HOUSE, wall = '#ffe2b8', trim = '#d8487a', dark = '#8a3a5a';
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string, cut = 0.02) => b.box(x1 - x0, y1 - y0, z1 - z0, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { c: cut });
  const w = HOUSE.wall;
  box(-A, 0, -A, A, T, -A + w, wall); box(-A, 0, -A + w, -A + w, T, A, wall); box(A - w, 0, -A + w, A, T, A, wall);
  box(-A + w, 0, A - w, -D, T, A, wall); box(D, 0, A - w, A - w, T, A, wall); box(-D, DH, A - w, D, T, A, wall);
  // Наличник, цоколь, угловые балки.
  for (const q of [-1, 1]) { box(q > 0 ? D : -D - 0.16, 0, A - 0.02, q > 0 ? D + 0.16 : -D, DH + 0.1, A + 0.08, trim); for (const e of [-1, 1]) box(q * A - 0.14, 0, e * A - 0.14, q * A + 0.14, T, e * A + 0.14, dark, 0.05); }
  box(-D - 0.16, DH + 0.06, A - 0.02, D + 0.16, DH + 0.24, A + 0.08, trim);
  for (const [x0, z0, x1, z1] of [[-A - 0.06, -A - 0.06, A + 0.06, -A], [-A - 0.06, -A, -A, A], [A, -A, A + 0.06, A], [-A, A, -D - 0.16, A + 0.06], [D + 0.16, A, A, A + 0.06]] as const) box(x0, 0, z0, x1, 0.34, z1, '#b06aa0');
  // Крыша — мягкая шляпка, чуть набекрень.
  b.in(0, T, 0, [0, 0, 0.03], () => { b.add(F.turn([[0.001, 0.1], [2.5, 0.02], [3.25, -0.14], [3.4, 0.05], [3.0, 0.72], [2.1, 1.7], [1.0, 2.6], [0.35, 3.15], [0.001, 3.3]], 26), '#ff4f7a', 0, 0, 0, { f: 'gloss' }); for (let i = 0; i < 12; i++) { const a = i * 2.4, d = 0.9 + (i % 4) * 0.62, y = d > 2.4 ? 1.2 : d > 1.6 ? 1.95 : 2.55; b.puff(0.5, 0.16, 0.5, '#fff0d8', Math.cos(a) * d, y, Math.sin(a) * d, { p: 2.4, seg: 3, r: [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85] }); } });
  // Труба, дым рисует сам уровень.
  b.box(0.6, 1.5, 0.6, '#c86a4a', 1.5, T + 2.0, -0.7, { c: 0.05 }); b.box(0.76, 0.2, 0.76, dark, 1.5, T + 2.75, -0.7, { c: 0.05 });
  // Окна по бокам и внутри уют.
  for (const s of [-1, 1]) { box(s * A - 0.05, 1.1, -0.6, s * A + 0.05, 2.1, 0.6, '#9fe4f4'); box(s * A - 0.08, 1.02, -0.7, s * A + 0.08, 1.12, 0.7, trim); box(s * A - 0.08, 2.08, -0.7, s * A + 0.08, 2.18, 0.7, trim); box(s * A - 0.07, 1.1, -0.04, s * A + 0.07, 2.1, 0.04, trim); }
  b.cyl(1.2, 1.2, 0.03, '#8a3ff0', 0, 0.02, -0.4, { seg: 24 }); b.cyl(0.8, 0.8, 0.035, C.sun, 0, 0.022, -0.4, { seg: 24 }); b.box(1.7, 0.9, 0.5, '#c97a4a', -1.0, 0.45, -1.8, { c: 0.05 }); for (let i = 0; i < 4; i++) b.cyl(0.07, 0.08, 0.22, [C.pink, C.teal, C.sun, C.lime][i], -1.5 + i * 0.3, 1.0, -1.8, { seg: 8 });
  b.pic(0.9, 1.2, easelArt(0), 0.9, 1.8, -A + w + 0.02); b.lamp(F.puff(0.2, 0.26, 0.2, 2, 3), '#ffe0a0', 3, 0, 2.7, -0.3);
  crown(b, new THREE.Vector3(-A - 0.2, 0.3, A - 0.4), 0.5, 4, 1, () => 0.55); crown(b, new THREE.Vector3(A + 0.25, 0.25, A - 0.2), 0.45, 4, 4, () => 0.35);
}
