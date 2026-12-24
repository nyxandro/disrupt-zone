/** Общее для предметов HR: краски, приёмы и живая улыбка. */
import * as THREE from 'three';
import type { Builder, PartOptions } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import { litArt, ratio, tagArt } from '../art';

export type R3 = readonly [number, number, number];
export const C = {
  ink: '#3a1846', plum: '#6a3c7c', cream: '#fff3e6', white: '#fffaf4', blush: '#ffd6e2', pink: '#ff8fb8', hot: '#ff4f92', rose: '#d93a78', mint: '#9fe6d1', teal: '#4fc9ae', pine: '#2a8a78', gold: '#ffc65a', brass: '#e09a3e', lilac: '#c6a8ee', steel: '#dfe0ee', skin: '#ffd3b0', leaf: '#5fc48e', leafDark: '#2f9a6c', paper: '#fffdf6',
  neon: '#ff4f96', neonMint: '#3cecc4', warm: '#ffe6bc',
} as const;
export const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const;

/** Картинка шириной w с верными пропорциями. */
export const tag = (b: Builder, name: string, w: number, x: number, y: number, z: number, r?: R3) => b.pic(w, w * ratio(name), tagArt(name), x, y, z, r ? { r } : {});
export const lit = (b: Builder, name: string, w: number, x: number, y: number, z: number, r?: R3) => b.pic(w, w * ratio(name), litArt(name), x, y, z, r ? { r } : {});
export const raw = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, o: PartOptions = {}) => b.box(w, h, d, c, x, y, z, { ...o, c: 0 });
/** Неоновая трубка по точкам. */
export const tubeLight = (b: Builder, pts: readonly R3[], r: number, c: string, k = 2, closed = false) => b.lamp(F.tube(pts, r, Math.max(8, pts.length * 3), 5, closed), c, k);
/** Дуга в плоскости XY. */
export const arc = (r: number, a0: number, a1: number, n: number, x = 0, y = 0, z = 0): R3[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z] as const; });
/** Лицо-улыбка из неона: глаза-точки и дуга, лицом в +Z. */
export function neonSmile(b: Builder, r: number, x: number, y: number, z: number, c: string, k = 2.2) {
  tubeLight(b, arc(r * 0.62, Math.PI + 0.42, Math.PI * 2 - 0.42, 10, x, y + r * 0.08, z), r * 0.07, c, k);
  for (const s of [-1, 1]) b.lamp(F.puff(r * 0.2, r * 0.3, r * 0.14, 2.2, 2), c, k, x + s * r * 0.34, y + r * 0.32, z);
}
export const ringForm = (R: number, r: number, seg = 20, tubeSeg = 5) => F.form(`hr-ring${R},${r},${seg},${tubeSeg}`, () => new THREE.TorusGeometry(R, r, tubeSeg, seg));
/** Бумаги веером, лежат на y. */
export function papers(b: Builder, n: number, y: number, spread: number, seed: number, kinds: readonly string[] = ['resume', 'refused']) {
  for (let i = 0; i < n; i++) { const q = Math.sin(i * 12.9 + seed * 7.1) * 43758.5, a = q - Math.floor(q), w = Math.sin(i * 4.1 + seed) * 0.5 + 0.5; tag(b, kinds[i % kinds.length]!, 0.21, (a - 0.5) * spread, y + i * 0.004, (w - 0.5) * spread, [-Math.PI / 2, 0, a * 6.28]); }
}
