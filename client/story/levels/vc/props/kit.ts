/** Общее для предметов казино: краски, золото, бархат, лампочки. */
import * as THREE from 'three';
import type { Builder, PartOptions } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import { litArt, ratio, tagArt } from '../art';

export type R3 = readonly [number, number, number];
export const C = {
  ink: '#1c1018', black: '#33262e', gold: '#f3bf50', brass: '#cf9332', bronze: '#8a5424', cream: '#fff0d2', white: '#fffaf0', wine: '#a02844', rose: '#d8405e', dark: '#5c1428', emer: '#1f9a72', leaf: '#3fc48a', pine: '#0f5a44', walnut: '#7a3e24', oak: '#a5633a', steel: '#b9bccb', gun: '#5d6072', skin: '#ffd3b0', bone: '#f6e8c8', paper: '#fff8e4', glass: '#cfeee6',
  lamp: '#ffd488', red: '#ff3a4a', green: '#38f0a0', cyan: '#4fd8ff',
} as const;
export const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const;
const M: PartOptions = { f: 'metal' };
export const tag = (b: Builder, name: string, w: number, x: number, y: number, z: number, r?: R3) => b.pic(w, w * ratio(name), tagArt(name), x, y, z, r ? { r } : {});
export const lit = (b: Builder, name: string, w: number, x: number, y: number, z: number, r?: R3) => b.pic(w, w * ratio(name), litArt(name), x, y, z, r ? { r } : {});
export const raw = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, o: PartOptions = {}) => b.box(w, h, d, c, x, y, z, { ...o, c: 0 });
export const gold = (b: Builder, w: number, h: number, d: number, x: number, y: number, z: number, o: PartOptions = {}) => b.box(w, h, d, C.gold, x, y, z, { f: 'metal', c: Math.min(0.02, h * 0.3, w * 0.3, d * 0.3), ...o });
export const turn = (b: Builder, pts: readonly (readonly [number, number])[], c: string, x: number, y: number, z: number, o: PartOptions = {}) => b.add(F.turn(pts, o.seg ?? 16), c, x, y, z, o);
export const torus = (R: number, r: number, seg = 24, rad = 6) => F.form(`vc-tor${R},${r},${seg},${rad}`, () => new THREE.TorusGeometry(R, r, rad, seg));
export const hoop = (b: Builder, R: number, r: number, c: string, x: number, y: number, z: number, o: PartOptions = {}, seg = 24) => b.add(torus(R, r, seg), c, x, y, z, { f: 'metal', ...o });
export const bulb = (b: Builder, c: string, k: number, r: number, x: number, y: number, z: number) => b.lamp(F.puff(r * 2, r * 2, r * 2, 2.2, 1), c, k, x, y, z);
export const rod = (rt: number, rb: number, h: number, seg = 8) => F.form(`vc-rod${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
/** Монета лёжа. */
export const coin = (b: Builder, r: number, x: number, y: number, z: number, r3: R3 = [0, 0, 0], c: string = C.gold) => b.add(rod(r, r, r * 0.22, 8), c, x, y, z, { ...M, r: r3 });
/** Куча монет: конус, по нему россыпь. */
export function heap(b: Builder, R: number, h: number, n: number, seed: number, x = 0, y = 0, z = 0) {
  turn(b, [[R, 0], [R * 0.82, h * 0.22], [R * 0.5, h * 0.62], [R * 0.2, h * 0.92], [0.001, h]], C.brass, x, y, z, { ...M, seg: 14 });
  for (let i = 0; i < n; i++) { const q = Math.sin(i * 12.99 + seed * 7.7) * 43758.5, u = q - Math.floor(q), v = Math.sin(i * 4.7 + seed) * 0.5 + 0.5, a = i * 2.4, d = Math.sqrt(u) * R * 1.04, k = Math.max(0, 1 - d / R); coin(b, 0.1 + v * 0.06, x + Math.cos(a) * d, y + h * k ** 0.8 + 0.02, z + Math.sin(a) * d, [(v - 0.5) * 1.2, a, (u - 0.5) * 1.1], i % 3 ? C.gold : '#ffd97a'); }
}
/** Ар-деко веер из лучей в плоскости XY, основание в точке. */
export function sunburst(b: Builder, n: number, r0: number, r1: number, spread: number, x: number, y: number, z: number, c: string = C.gold, w = 0.05) { for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) - 0.5) * spread, L = (r1 - r0) * (i % 2 ? 0.82 : 1), m = r0 + L / 2; b.box(w, L, 0.04, c, x + Math.sin(a) * m, y + Math.cos(a) * m, z, { r: [0, 0, -a], c: 0, f: 'metal' }); } }
/** Кость-палка между точками. */
export const stick = (b: Builder, a: R3, c: R3, r: number, color: string, o: PartOptions = {}) => { const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.divideScalar(L))); b.add(rod(r, r, Math.round(L * 100) / 100, o.seg ?? 6), color, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, { ...o, r: [e.x, e.y, e.z] }); };
/** Скелет вкладчика, который всё ещё ждёт возврата: сидит, ноги вперёд (+Z). hat — цилиндр, prop — что в руке. */
export function skeleton(b: Builder, hat: boolean, tie: string, seat = 0.62) {
  const B = C.bone, y = seat; b.puff(0.25, 0.28, 0.26, B, 0, y + 0.78, 0.04, { p: 2.5, seg: 4 }); b.box(0.16, 0.08, 0.14, B, 0, y + 0.65, 0.09, { c: 0.02 }); for (const s of [-1, 1]) b.puff(0.075, 0.085, 0.05, C.ink, s * 0.055, y + 0.79, 0.155, { p: 2.2, seg: 2 }); for (let i = -2; i < 3; i++) raw(b, 0.008, 0.04, 0.01, C.ink, i * 0.024, y + 0.655, 0.165);
  b.cyl(0.026, 0.03, 0.55, B, 0, y + 0.34, -0.05, { seg: 7 }); for (let i = 0; i < 5; i++) b.add(torus(0.14 - Math.abs(i - 1.5) * 0.014, 0.014, 14, 5), B, 0, y + 0.24 + i * 0.07, 0, { r: X90, s: [1, 0.7, 1] }); b.puff(0.28, 0.12, 0.2, B, 0, y + 0.03, 0, { p: 2.6, seg: 2 });
  for (const s of [-1, 1]) { b.tube([[s * 0.17, y + 0.52, -0.02], [s * 0.27, y + 0.28, 0.1], [s * 0.16, y + 0.2, 0.36]], 0.02, B, { seg: 8, rad: 5 }); b.tube([[s * 0.09, y, 0.02], [s * 0.13, y + 0.03, 0.4], [s * 0.13, y * 0.5, 0.44], [s * 0.13, 0.05, 0.4]], 0.024, B, { seg: 10, rad: 5 }); b.box(0.08, 0.05, 0.2, C.ink, s * 0.13, 0.03, 0.46, { c: 0.02, f: 'gloss' }); }
  b.box(0.07, 0.24, 0.014, tie, 0, y + 0.42, 0.12, { c: 0.004 }); b.box(0.06, 0.06, 0.03, tie, 0, y + 0.55, 0.11, { c: 0.01 }); if (hat) { b.cyl(0.13, 0.14, 0.2, C.black, 0.02, y + 1.02, 0.02, { seg: 14, f: 'gloss' }); b.cyl(0.22, 0.22, 0.025, C.black, 0.02, y + 0.92, 0.02, { seg: 18, f: 'gloss' }); b.cyl(0.142, 0.142, 0.04, C.wine, 0.02, y + 0.95, 0.02, { seg: 14 }); }
}
