/** Даль и украшения: островки с деревьями-руками вокруг дороги, исполинский кран, из которого течёт река, крокодил-бомбардировщик. */
import * as THREE from 'three';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import type { Decor } from '../../../world/looks/types';
import { ISLES, TEMPLE, fenceAt } from '../../../../shared/story/levels/slop/land';
import { ARENA, H } from '../../../../shared/story/levels/slop/spots';
import { C, TONES, bark, blend, muralArt, words } from './art';
import { flesh, sculpt, seeded } from './flesh';
import { crown } from './props/trees';
import { eye, shroom } from './props/plants';
import { softClock } from './props/things';

/** Собрать модель сразу в группу: для декораций и своих механизмов. */
export function build(height: number, base: number, make: (b: Builder) => void): THREE.Group { const b = new Builder(height, base); make(b); return instantiate(b.bake()); }

/** Дальнее дерево-рука: в десять раз легче ближнего, издали не отличить. */
function farTree(b: Builder, x: number, y: number, z: number, h: number, tone: number, r: () => number): void {
  const art = bark(tone), lean = (r() - 0.5) * 0.3 * h, R = h * 0.075, top: [number, number, number] = [x + lean, y + h * 0.55, z];
  b.art(F.tube([[x, y - 0.3, z], [x - lean * 0.3, y + h * 0.3, z], top], R, 5, 7), art); b.puff(R * 3.4, R * 2.8, R * 2.4, TONES[tone % 5].high, top[0], top[1] + R * 0.8, top[2], { p: 2.4, seg: 3, f: 'soft' });
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.9, l = h * (0.36 + r() * 0.12), q = (r() - 0.5) * h * 0.2, tip: [number, number, number] = [top[0] + Math.sin(a) * l * 1.05, top[1] + R + Math.cos(a) * l, z + q]; b.tube([[top[0] + Math.sin(a) * R, top[1] + R, z], [top[0] + Math.sin(a) * l * 0.62, top[1] + R + Math.cos(a) * l * 0.55, z + q * 0.6], tip], R * 0.42, TONES[tone % 5].high, { seg: 4, rad: 5, f: 'soft' }); b.puff(R * 0.8, R * 1.1, R * 0.5, TONES[tone % 5].nail, tip[0], tip[1], tip[2] + R * 0.3, { p: 2.2, seg: 1, f: 'gloss' }); if (i % 2 === 0) crown(b, new THREE.Vector3(tip[0], tip[1] - h * 0.05, tip[2] - 0.2), h * 0.15, 2, tone, r, true); }
}
/** Парящий островок: шляпка мха и слоёный корень. */
function islet(b: Builder, x: number, y: number, z: number, R: number, r: () => number, n: number): void {
  const deep = R * (1.3 + r() * 0.9);
  b.art(F.form(`slop-islet${n % 5}`, () => { const g = new THREE.LatheGeometry([[0.001, -1], [0.2, -0.82], [0.34, -0.55], [0.72, -0.3], [0.86, -0.12], [1, 0]].map(([p, q]) => new THREE.Vector2(p, q)), 11), P = g.getAttribute('position'); for (let i = 0; i < P.count; i++) { const k = 1 + 0.13 * Math.sin(P.getY(i) * 9 + Math.atan2(P.getX(i), P.getZ(i)) * (2 + n % 3)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); return g; }), blend('soil', '#5a248a', '#e0558a', '#ffb45a', 6), x, y, z, { s: [R, deep, R], r: [0, r() * 6, 0] });
  b.puff(R * 2.12, R * 0.42, R * 2.12, ['#8fdc3a', '#5fcf6a', '#b6e83a'][n % 3], x, y - 0.03 * R, z, { p: 3, seg: 4, f: 'soft' });
}

export function slopDecor(): Decor {
  const r = seeded(2024), solid: [number, number, number][] = [...ISLES.flatMap((o) => o.blobs.map((q): [number, number, number] => [q[0], q[1], Math.max(q[2], q[3])])), [9, -60.5, 19], [ARENA.x, ARENA.z, 21]];
  const statics = build(60, 1, (b) => {
    // Высота островка — примерно как у ближайшей части дороги, чтобы чаща окружала, а не лежала под ногами.
    const level = (z: number) => (z > 66 ? H.edge : z > 42 ? H.shelf : z > 4 ? H.houses : z > -30 ? H.rockA : z > -48 ? H.far : z > -80 ? H.temple : H.arena);
    const done: [number, number, number][] = [];
    for (let i = 0, n = 0; i < 900 && n < 54; i++) {
      const z = 108 - r() * 246, side = r() < 0.5 ? -1 : 1, x = side * (4 + r() * 58), R = 2 + r() * 3.4;
      if (solid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R + 3.6) || done.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R + 2.2) || (z < -6 && z > -31) || Math.abs(x - 9) < 9 && z < -40 && z > -52) continue;
      const y = level(z) + (r() - 0.62) * 9; done.push([x, z, R]); n++;
      islet(b, x, y, z, R, r, n);
      const kind = r();
      if (kind < 0.7) farTree(b, x, y, z, 7 + r() * 7, n, r); else if (kind < 0.86) shroom(b, x, y, z, 3.5 + r() * 4, 1.7 + r() * 1.4, n, (r() - 0.5) * 0.5, 12); else if (kind < 0.93) { b.cyl(0.16, 0.22, 3.6, '#a5573a', x, y + 1.8, z, { seg: 7 }); b.in(x, y + 3.7, z + 0.2, [0, z > 0 ? 0.4 : 0, 0.1], () => softClock(b, 'far', 1.5, 13, 1.1)); } else { hut(b, x, y, z, n); }
      if (r() > 0.4) shroom(b, x + R * 0.5, y, z + R * 0.4, 0.9 + r(), 0.5 + r() * 0.3, n + 1, 0.2, 8);
    }
    // Дальние исполины по краям мира.
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + 0.15, d = 118 + (i % 3) * 16, x = Math.cos(a) * d * 0.72, z = Math.sin(a) * d - 12, y = -2 + (i % 4) * 5; islet(b, x, y + 6, z, 9, r, i); farTree(b, x, y + 6, z, 26 + (i % 3) * 9, i * 2 + 1, r); }
    tap(b); fence(b); mural(b); tower(b);
  });
  return { statics, extra: [new THREE.Object3D()] };
}
/** Забор арены из пальцев, связанных лианой: здесь стоит невидимая стена, и это должно быть видно. */
function fence(b: Builder): void {
  const n = 44, y = H.arena, r = seeded(61), tops: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, d = fenceAt(a) + 0.3, x = ARENA.x + Math.cos(a) * d, z = ARENA.z + Math.sin(a) * d, h = 1.15 + r() * 0.35, q = (r() - 0.5) * 0.3, t = TONES[i % 5], ox = Math.cos(a) * 0.16, oz = Math.sin(a) * 0.16;
    b.tube([[x, y - 0.1, z], [x + ox + q * 0.4, y + h * 0.5, z + oz], [x + ox * 0.2 + q, y + h, z + oz * 0.2]], 0.15, t.high, { seg: 4, rad: 6, f: 'soft' }); b.puff(0.24, 0.32, 0.2, t.nail, x - ox * 0.4 + q, y + h - 0.06, z - oz * 0.4, { p: 2.2, seg: 2, f: 'gloss' }); tops.push([x + q * 0.7, y + h * 0.72, z]);
  }
  tops.forEach((p, i) => { const q = tops[(i + 1) % n], mid = (k: number, sag: number): [number, number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - sag, p[2] + (q[2] - p[2]) * k]; b.tube([p, mid(0.5, 0.28), q], 0.045, '#3f8f3a', { seg: 5, rad: 4, f: 'soft' }); if (i % 3 === 0) b.puff(0.2, 0.2, 0.2, [C.pink, C.sun, C.sky][(i / 3) % 3], ...mid(0.5, 0.3), { p: 2.2, seg: 2, f: 'gloss' }); });
  for (const a of [-1.57, 0.4, 2.8]) { const d = fenceAt(a) + 0.1; b.in(ARENA.x + Math.cos(a) * d, y, ARENA.z + Math.sin(a) * d, [0, -a - Math.PI / 2, 0.04], () => { b.cyl(0.07, 0.09, 1.9, '#a5573a', 0, 0.95, 0, { seg: 7 }); b.box(2.1, 0.78, 0.1, '#7a3f22', 0, 1.75, 0.06, { c: 0.04 }); b.pic(1.96, 0.66, words('fence', 448, 152, ['ЗАБОРР', 'дальше не дорисовано'], '#ffe9c0', '#a01f6a'), 0, 1.75, 0.12); }); }
}
/** Пень-башня, на которой сидит тролль: у пня своё мнение и корни. Блок под ней — 3×3 м, в land.ts. */
function tower(b: Builder): void {
  const x = 17.5, y = H.far + 0.8, z = -37.5, top = H.far + 3;
  b.plate(3.24, 0.2, 3.24, 0.5, '#ffcf9a', x, top - 0.09, z, { c: 0.04, f: 'soft' }); for (const k of [1.3, 0.9, 0.5]) b.add(new THREE.TorusGeometry(k, 0.035, 5, 26), '#c9643f', x, top + 0.012, z, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.4], f: 'soft' });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, c = Math.cos(a), n = Math.sin(a), k = 1.62 / Math.max(Math.abs(c), Math.abs(n)); b.tube([[x + c * k * 0.98, y + 1.5, z + n * k * 0.98], [x + c * k * 1.02, y + 0.5, z + n * k * 1.02], [x + c * (k + 0.55), y - 0.02, z + n * (k + 0.55)], [x + c * (k + 1.0), y - 0.5, z + n * (k + 1.0)]], 0.17 + (i % 3) * 0.05, ['#b8543a', '#d8744a', '#a5453a'][i % 3], { seg: 7, rad: 6, f: 'soft' }); }
  for (const q of [-1, 1]) { eye(b, x + q * 0.62, y + 1.5, z + 1.55, 0.36, C.lime, [q * 0.1, 0]); b.box(0.85, 0.18, 0.3, '#5a1f2f', x + q * 0.62, y + 1.93, z + 1.66, { c: 0.05, r: [0.1, 0, q * 0.28] }); }
  b.tube([[x - 0.7, y + 0.66, z + 1.68], [x, y + 0.86, z + 1.72], [x + 0.7, y + 0.6, z + 1.68]], 0.09, '#2a1040', { seg: 10, rad: 6 });
  b.box(0.12, 0.9, 1.9, '#7a3f22', x - 1.6, y + 1.35, z + 0.1, { c: 0.03, r: [0.05, 0, 0] }); b.pic(1.76, 0.78, words('tower', 448, 200, ['Я НЕ ТРОЛЛЬ', 'я пень с мнением'], '#ffd23f', '#5a1f8f'), x - 1.665, y + 1.35, z + 0.1, { r: [0.05, -Math.PI / 2, 0] });
  for (let i = 0; i < 3; i++) shroom(b, x + 1.75, y + 0.3 + i * 0.55, z - 0.8 + i * 0.7, 0.3, 0.26, i, 0.8, 9);
}
/** Задняя стена храма: фрески, плющ и кусты по верху. Она смотрит на арену. */
function mural(b: Builder): void {
  const z = TEMPLE.z0 - 1.6, y = H.temple, r = seeded(8), top = (x: number) => { const d = Math.abs(x - 9); return y + (d < 7 ? 12 : d < 12 ? 10.6 : 9); };
  for (const [n, x] of [[0, 0.2], [1, 17.8]] as const) { b.box(8.6, 7, 0.3, '#ffd23f', x, y + 4.6, z - 0.08, { c: 0.1, f: 'metal' }); b.pic(8.2, 6.6, muralArt(n), x, y + 4.6, z - 0.24, { r: [0, Math.PI, 0] }); }
  // Над проёмом — глаз, который не спит.
  eye(b, 9, y + 5.8, z - 0.1, 1.25, C.lime, [Math.PI, 0]); b.box(3.6, 0.5, 0.6, '#54458f', 9, y + 7.35, z - 0.35, { c: 0.1, r: [0.2, 0, 0.06] });
  for (let i = 0; i < 13; i++) { const x = TEMPLE.x0 + 0.8 + (i / 12) * (TEMPLE.x1 - TEMPLE.x0 - 1.6), l = 2 + r() * 4.5, t = top(x), s = r() - 0.5; if (Math.abs(x - 9) < 2.2) continue; b.tube([[x, t + 0.05, z + 0.3], [x + 0.1, t - 0.1, z - 0.22], [x + s * 0.8, t - l * 0.5, z - 0.3], [x + s * 0.4, t - l, z - 0.26]], 0.07, '#2f8f4a', { seg: 7, rad: 5, f: 'soft' }); for (let k = 0; k < 5; k++) b.puff(0.4, 0.3, 0.16, ['#6fd03a', '#3fb86a', '#b6f23a'][k % 3], x + s * 0.7 + (k % 2 ? 0.2 : -0.2), t - (k + 0.6) * l * 0.18, z - 0.36, { p: 2.2, seg: 2, f: 'soft' }); if (i % 2) crown(b, new THREE.Vector3(x, t + 0.35, z + 0.7), 1.0, 2, i, r, true); }
}
/** Копия домика, который копировали слишком много раз. */
function hut(b: Builder, x: number, y: number, z: number, n: number): void {
  b.box(3.4, 2.6, 3.4, '#ffe2b8', x, y + 1.3, z, { c: 0.05, r: [0, n, 0] }); b.in(x, y + 2.6, z, [0, n, 0.06], () => { b.add(F.turn([[0.001, 0], [2.6, -0.1], [2.4, 0.6], [1.2, 1.8], [0.001, 2.5]], 12), '#ff4f7a', 0, 0, 0, { f: 'gloss' }); b.box(1, 1.7, 0.1, '#8a3a5a', 0.3, -1.7, 1.72); b.box(0.9, 0.9, 0.12, '#9fe4f4', 2.3, -0.8, 0.8, { r: [0, 0, 0.5] }); });
}
/** Кран на краю неба: из него всё это и течёт. */
function tap(b: Builder): void {
  const x = 60, y = 40, z = -18.6;
  b.art(sculpt('slop-tap', () => flesh([{ a: [14, 0, 0], b: [3, 0, 0], ra: 2.4 }, { a: [3, 0, 0], b: [-1, -1.4, 0], ra: 2.4, rb: 2.2 }, { a: [-1, -1.4, 0], b: [-1.4, -5, 0], ra: 2.2, rb: 2.5 }, { a: [4, 2, 0], b: [4, 5, 0], ra: 1, rb: 0.9 }, { a: [4, 5.4, -4], b: [4, 5.4, 4], ra: 0.75 }, { a: [0.4, 5.4, 0], b: [7.6, 5.4, 0], ra: 0.75 }, { a: [-1.5, -6.4, 0], ra: 1.9, cut: true }], { cell: 0.55, k: 1 })), blend('chrome', '#6a7ad0', '#e8f0ff', '#ffc0e0'), x, y, z);
  for (const q of [-1, 1]) eye(b, x - 1.6, y + 0.9, z + q * 1.3, 0.8, '#ff4fa8', [-1.2, 0]); b.pic(5, 1.4, words('tap', 512, 144, ['ГОРЯЧИЙ КОНТЕНТ'], '#e0245e', '#fff0c0'), x + 7, y + 0.4, z + 2.5);
}

/** Крокодил-бомбардировщик: облетает лес кругами. Зачем — не помнит. */
export function croc(): THREE.Group {
  const g = build(8, 0.9, (b) => {
    b.art(sculpt('slop-croc', () => flesh([{ a: [0, 0, 4], b: [0, 0.2, -2.6], ra: 0.6, rb: 1.15 }, { a: [0, 0.1, -2.6], b: [0, -0.15, -6.2], ra: 1.0, rb: 0.5, s: [1, 0.62, 1] }, { a: [0, -0.75, -2.8], b: [0, -1.05, -5.8], ra: 0.7, rb: 0.36, s: [1, 0.5, 1] }, { a: [-0.5, 0.95, -2.7], ra: 0.42 }, { a: [0.5, 0.95, -2.7], ra: 0.42 }, { a: [0, 0, 4], b: [0, 1.9, 5.4], ra: 0.5, rb: 0.2 }], { cell: 0.32, k: 0.5 })), blend('croc', '#c8d86a', '#5a9a4a', '#3a6a3a', 9));
    for (const q of [-1, 1]) { b.box(5.4, 0.16, 1.7, '#7a8a5a', q * 3.4, 0.2, 0.1, { c: 0.06, r: [0, q * -0.08, 0] }); b.box(1.8, 0.12, 0.8, '#7a8a5a', q * 1.1, 0.3, 4.1, { c: 0.04 }); for (const x of [2.4, 4.4]) { b.cyl(0.36, 0.28, 1.2, '#4a5a4a', q * x, 0, -0.7, { r: [Math.PI / 2, 0, 0], seg: 10 }); b.cyl(0.1, 0.14, 0.2, '#ffd23f', q * x, 0, -1.4, { r: [Math.PI / 2, 0, 0], seg: 8 }); } b.pic(1.2, 1.2, words('croc', 128, 128, ['Б'], '#5a9a4a', '#fff0c0'), q * 4.2, 0.29, 0.3, { r: [-Math.PI / 2, 0, 0] }); eye(b, q * 0.5, 1.1, -3.02, 0.26, '#ffd23f', [Math.PI, 0]); for (let i = 0; i < 6; i++) b.cyl(0.001, 0.09, 0.22, '#ffffff', q * (0.52 - i * 0.03), -0.42, -3.6 - i * 0.42, { r: [Math.PI, 0, 0], seg: 5 }); }
  });
  for (const x of [-4.4, -2.4, 2.4, 4.4]) { const p = build(3, 1, (b) => { b.box(2, 0.05, 0.16, '#2a3a2a', 0, 0, 0); b.box(0.16, 0.05, 2, '#2a3a2a', 0, 0, 0); }); p.rotation.x = Math.PI / 2; p.position.set(x, 0, -1.45); p.name = 'prop'; g.add(p); }
  g.name = 'croc'; return g;
}
