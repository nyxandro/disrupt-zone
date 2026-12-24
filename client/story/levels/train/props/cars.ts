/** Подвижной состав: цистерна, наш локомотив, высокий контейнер, тележки, буфера, надписи на бортах. */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import { bar, raw, rod } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { DECAL_COUNT, tag, tagArt } from '../art';

export const T = {
  red: '#d8483c', wine: '#8c2436', cream: '#f0dcc0', navy: '#2b3168', steel: '#a3b0da', dark: '#262b52', pipe: '#6a74b8', yellow: '#ffc928', snow: '#e6efff', ice: '#bcd6ff', brass: '#e2a63c', copper: '#c9743a', teal: '#1fa7a0', rust: '#b9502e',
  sodium: '#ffb04a', cyan: '#35d6ff', pink: '#ff5fb0', lime: '#7cff9b', alarm: '#ff2a30',
} as const;
export const X90 = [0, 0, Math.PI / 2] as const, Z90 = [Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, RIGHT = [0, Math.PI / 2, 0] as const, LEFT = [0, -Math.PI / 2, 0] as const, UP = [-Math.PI / 2, 0, 0] as const;
export const drum = (r: number, h: number, seg = 20) => F.form(`tdrum${r},${h},${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg));
/** Круглая сосулька остриём вниз. */
export const icicle = (b: Builder, x: number, y: number, z: number, l: number) => b.add(F.form('icicle', () => new THREE.ConeGeometry(0.055, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0)), T.ice, x, y, z, { s: [1, l, 1], f: 'gloss' });
export const drift = (b: Builder, w: number, h: number, d: number, x: number, y: number, z: number) => b.add(F.form('snowdome', () => new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), T.snow, x, y, z, { s: [w, h * 2, d], f: 'soft' });
/** Поручень из трубы на стойках. */
export function handrail(b: Builder, x: number, z0: number, z1: number, y: number, h = 0.95, c: string = T.yellow) {
  const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 1.6)); for (let i = 0; i <= n; i++) rod(b, 0.025, 0.025, h, T.pipe, x, y + h / 2, z0 + ((z1 - z0) * i) / n, { seg: 6 });
  rod(b, 0.032, 0.032, Math.abs(z1 - z0), c, x, y + h, (z0 + z1) / 2, { r: Z90, seg: 6 }); rod(b, 0.02, 0.02, Math.abs(z1 - z0), T.pipe, x, y + h * 0.5, (z0 + z1) / 2, { r: Z90, seg: 5 });
}

/** Цистерна: котёл с бандажами, горловина, решётчатый мостик, площадки на торцах. */
const tankCar: PropSpec = { variants: 2, base: 0.72, make(b, v) {
  const c = v ? '#e8743a' : '#3f74d8', c2 = v ? '#a8431c' : '#254a9c', R = 1.62;
  // Котёл чуть сплюснут: плечи идут на высоте, где по ним ходят.
  b.add(F.form('tankBody', () => { const g = new THREE.LatheGeometry([[0, -4.65], [0.9, -4.6], [1.35, -4.42], [1.62, -4.05], [1.62, 4.05], [1.35, 4.42], [0.9, 4.6], [0, 4.65]].map(([r, z]) => new THREE.Vector2(r, z)), 30); g.rotateX(Math.PI / 2); return g; }), c, 0, 1.12, 0, { s: [1.55, 0.95, 0.97], f: 'gloss' });
  for (const z of [-3.4, -1.7, 1.7, 3.4]) b.add(F.form('tankBand', () => new THREE.TorusGeometry(R + 0.015, 0.045, 6, 34)), T.steel, 0, 1.12, z, { s: [1.55, 0.95, 1.6], f: 'metal' });
  raw(b, 5.1, 0.34, 9.2, T.dark, 0, -0.14, 0); for (const s of [-1, 1]) { raw(b, 0.36, 0.7, 9, c2, s * 1.7, 0.2, 0); for (let i = 0; i < 5; i++) raw(b, 0.9, 0.12, 0.3, T.dark, s * 2.15, 0.1, -3.6 + i * 1.8, { r: [0, 0, s * 0.5] }); }
  // Плечи: рифлёные полки, по которым обходят горловину и на которые сдувает.
  for (const s of [-1, 1]) { raw(b, 0.62, 0.08, 8.4, T.pipe, s * 1.8, 2.56, 0); for (let i = 0; i < 17; i++) raw(b, 0.56, 0.02, 0.09, T.steel, s * 1.8, 2.608, -3.9 + i * 0.49); raw(b, 0.52, 0.08, 8.4, T.navy, s * 2.34, 1.71, 0); raw(b, 0.05, 0.08, 8.4, T.yellow, s * 2.58, 1.72, 0); raw(b, 0.05, 0.09, 8.4, T.yellow, s * 2.09, 2.57, 0); for (let i = 0; i < 5; i++) raw(b, 0.08, 0.85, 0.08, T.pipe, s * 2.1, 2.13, -4 + i * 2); }
  // Мостик.
  raw(b, 3, 0.1, 7.2, T.navy, 0, 3.12, 0); for (let i = 0; i < 24; i++) raw(b, 2.86, 0.035, 0.16, i % 6 ? T.steel : T.yellow, 0, 3.184, -3.48 + i * 0.303, { f: 'metal' }); for (const s of [-1, 1]) { raw(b, 0.09, 0.16, 7.2, T.yellow, s * 1.46, 3.12, 0); for (let i = 0; i < 6; i++) raw(b, 0.07, 0.6, 0.07, T.pipe, s * 1.36, 2.82, -3.4 + i * 1.36); }
  for (const s of [-1, 1]) { raw(b, 3, 0.3, 0.4, T.navy, 0, 2.75, s * 3.8); raw(b, 2.9, 0.03, 0.36, T.steel, 0, 2.905, s * 3.8, { f: 'metal' }); }
  // Торцевые площадки.
  for (const s of [-1, 1]) { b.box(5, 0.22, 2.2, T.navy, 0, 2.49, s * 5.3, { c: 0.03 }); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) raw(b, 0.34, 0.02, 0.12, T.steel, -2.05 + i * 0.512, 2.606, s * 5.3 - 0.75 + k * 0.5, { r: [0, (i + k) % 2 ? 0.7 : -0.7, 0], f: 'metal' }); raw(b, 5, 0.24, 0.06, T.yellow, 0, 2.48, s * 6.38); for (const q of [-1, 1]) { raw(b, 0.3, 2.6, 0.3, T.pipe, q * 2.2, 1.1, s * 5.9); raw(b, 0.2, 2.9, 0.2, T.pipe, q * 1.3, 1.1, s * 5.3, { r: [s * 0.4, 0, 0] }); for (let i = 0; i < 6; i++) raw(b, 0.6, 0.05, 0.08, T.steel, q * 2.2, 0.25 + i * 0.38, s * 6.1); } drift(b, 1.6, 0.16, 0.8, s * 1.4, 2.6, s * 5.7); for (let i = 0; i < 10; i++) icicle(b, -2.3 + i * 0.5, 2.36, s * 6.36, 0.2 + ((i * 7) % 5) * 0.09); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { for (const x of [2.11, 2.46]) raw(b, 0.07, 1, 0.07, T.pipe, q * x, 3.1, s * 4.26); raw(b, 0.44, 0.09, 0.09, T.yellow, q * 2.29, 3.56, s * 4.26); raw(b, 0.4, 0.05, 0.05, T.pipe, q * 2.29, 3.1, s * 4.26); }
  // Горловина с люком-барашком.
  b.cyl(0.62, 0.68, 0.72, c2, 0, 3.54, 0, { seg: 18, c: 0.04 }); b.cyl(0.7, 0.7, 0.12, T.steel, 0, 3.86, 0, { seg: 18, f: 'metal' }); b.add(F.form('dome', () => new THREE.SphereGeometry(0.62, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2)), c, 0, 3.9, 0, { s: [1, 0.42, 1], f: 'gloss' }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rod(b, 0.045, 0.045, 0.14, T.yellow, Math.cos(a) * 0.62, 3.95, Math.sin(a) * 0.62, { seg: 6 }); }
  b.add(new THREE.TorusGeometry(0.2, 0.03, 6, 16), T.alarm, 0, 4.26, 0, { r: Z90 }); rod(b, 0.03, 0.03, 0.2, T.steel, 0, 4.18, 0, { seg: 6 });
  const label = v ? 'tank1' : 'tank0'; for (const s of [-1, 1]) for (const z of [-0.2]) { b.in(s * 2.46, 1.05, z, [0, s * Math.PI / 2, 0], () => { tag(b, label, 5.2, 0, 0.02, 0.06); }); raw(b, 0.1, 1.42, 5.3, T.snow, s * 2.44, 1.05, z); }
  drift(b, 1.0, 0.12, 3, 1.75, 2.6, 2.4); drift(b, 0.8, 0.1, 2.2, -1.8, 2.6, -2.7);
} };

/** Наш локомотив: конечная цель, видная с самого хвоста. */
const ourLoco: PropSpec = { variants: 1, base: 0.8, make(b) {
  b.box(6, 0.8, 18.2, T.dark, 0, -0.1, 0, { c: 0.08 }); b.box(5.6, 2.7, 10.4, T.red, 0, 1.6, 3.6, { c: 0.16 }); b.box(5.2, 1.6, 6.6, T.wine, 0, 1.1, -5.2, { c: 0.2 });
  for (const s of [-1, 1]) { raw(b, 0.06, 0.34, 17.4, T.yellow, s * 2.86, 0.62, 0); raw(b, 0.05, 0.2, 10, T.cream, s * 2.83, 2.5, 3.6); b.pic(8, 1.78, tagArt('loco'), s * 2.86, 1.62, 3.4, { r: s > 0 ? RIGHT : LEFT }); for (let i = 0; i < 7; i++) raw(b, 0.12, 1.5, 0.5, T.navy, s * 2.62, 1.3, -7.6 + i * 0.85); }
  // Задняя стена, лицом к арене: шкала, решётка, красные глаза.
  b.box(5.2, 2.6, 0.2, T.navy, 0, 1.6, 8.86, { c: 0.05 }); for (let i = 0; i < 8; i++) raw(b, 4.2, 0.1, 0.12, T.pipe, 0, 0.6 + i * 0.16, 8.98); for (const s of [-1, 1]) { b.cyl(0.42, 0.46, 0.24, T.steel, s * 2, 2.42, 9.0, { r: Z90, seg: 16, f: 'metal' }); b.lamp(drum(0.34, 0.06, 16), T.alarm, 4, s * 2, 2.42, 9.14, { r: Z90 }); }
  // Кабина, труба, колокол.
  b.box(5, 1.8, 4, T.cream, 0, 3.7, 6.2, { c: 0.18 }); b.box(5.5, 0.3, 4.6, T.wine, 0, 4.72, 6.2, { c: 0.1 }); for (const s of [-1, 1]) for (const z of [5.2, 7.2]) bar(b, 0.06, 0.9, 1.3, '#ffd59a', 2.4, s * 2.5, 3.8, z); for (const x of [-1.3, 0, 1.3]) bar(b, 1, 0.8, 0.06, '#ffd59a', 2.4, x, 3.9, 8.22);
  b.cyl(0.95, 0.75, 2.2, T.dark, 0, 3.9, -6, { seg: 18 }); b.cyl(1.15, 1.0, 0.4, T.brass, 0, 5.0, -6, { seg: 18, f: 'metal' }); b.lamp(drum(0.8, 0.05, 16), '#ff8a3a', 4, 0, 5.18, -6);
  for (const z of [-3.4, -1.2, 1]) { b.cyl(0.55, 0.62, 0.7, T.brass, 0, 3.2, z, { seg: 16, f: 'metal' }); b.add(F.form('locoDome', () => new THREE.SphereGeometry(0.55, 14, 6, 0, 6.3, 0, 1.6)), T.brass, 0, 3.54, z, { f: 'metal' }); }
  drift(b, 4.6, 0.3, 3.6, 0, 4.86, 6.2); drift(b, 3, 0.2, 5, -0.8, 2.94, 1); for (let i = 0; i < 12; i++) icicle(b, -2.5 + i * 0.45, 4.58, 8.5, 0.25 + ((i * 5) % 4) * 0.13);
} };

/** Негабарит: по нему не залезть, поэтому на арену попадают только с соседнего состава. */
const tallCar: PropSpec = { variants: 1, base: 0.8, make(b) {
  b.box(5.4, 0.5, 12, T.dark, 0, -0.15, 0, { c: 0.05 }); b.box(4.9, 4.3, 11.2, T.teal, 0, 2.25, 0, { c: 0.05 });
  for (const s of [-1, 1]) { for (let i = 0; i < 16; i++) raw(b, 0.12, 3.9, 0.36, i % 2 ? '#178e88' : '#23bdb4', s * 2.45, 2.2, -5.25 + i * 0.7); b.pic(7, 3, tagArt('tall'), s * 2.53, 2.3, 0, { r: s > 0 ? RIGHT : LEFT }); for (const z of [-5.6, 5.6]) b.box(0.3, 4.5, 0.3, T.yellow, s * 2.35, 2.25, z, { c: 0.04 }); }
  for (const f of [-1, 1]) { for (const s of [-1, 1]) { b.box(2.2, 3.9, 0.1, '#1c9c95', s * 1.14, 2.2, f * 5.64, { c: 0.03 }); for (const q of [-0.5, 0.5]) rod(b, 0.045, 0.045, 3.9, T.steel, s * 1.14 + q, 2.2, f * 5.74, { seg: 6, f: 'metal' }); } tag(b, 'tall', 2.4, 0, 3.2, f * 5.8, f > 0 ? [0, 0, 0] : BACK); bar(b, 4.4, 0.1, 0.1, T.alarm, 4, 0, 4.42, f * 5.7); }
  drift(b, 4.8, 0.35, 11, 0, 4.4, 0); for (const z of [-3.6, 0, 3.6]) for (const s of [-1, 1]) raw(b, 0.1, 4.6, 0.3, T.yellow, s * 2.55, 2.2, z);
} };

/** Колёсная тележка: сквозь сцепку и сбоку видно, что состав правда едет. */
const bogie: PropSpec = { variants: 1, base: 0.8, make(b) {
  raw(b, 3.4, 0.35, 0.7, T.dark, 0, 0.75, 0);
  for (const s of [-1, 1]) {
    b.add(F.sideProfile([[-1.5, 0.45], [-1.2, 0.9], [-0.5, 1.05], [0.5, 1.05], [1.2, 0.9], [1.5, 0.45], [1, 0.4], [0.5, 0.62], [-0.5, 0.62], [-1, 0.4]], 0.2, 0), T.navy, s * 1.32, 0, 0);
    for (const z of [-0.95, 0.95]) { b.add(drum(0.5, 0.18, 20), '#8d98c8', s * 0.98, 0.5, z, { r: X90, f: 'metal' }); b.add(drum(0.36, 0.22, 16), T.dark, s * 0.98, 0.5, z, { r: X90 }); b.add(drum(0.12, 0.6, 10), T.brass, s * 1.24, 0.5, z, { r: X90, f: 'metal' }); }
    for (const z of [-0.3, 0, 0.3]) rod(b, 0.11, 0.11, 0.4, T.rust, s * 1.32, 0.75, z, { seg: 8 });
  }
} };
const buffer: PropSpec = { variants: 1, base: 0.8, make(b) {
  raw(b, 4.4, 0.4, 0.24, T.wine, 0, 0.3, -0.1); for (const s of [-1, 1]) { b.add(drum(0.12, 0.5, 10), T.steel, s * 1.5, 0.32, 0.2, { r: Z90, f: 'metal' }); b.cyl(0.32, 0.32, 0.09, T.dark, s * 1.5, 0.32, 0.46, { r: Z90, seg: 16 }); }
  b.box(0.34, 0.3, 0.7, T.rust, 0, 0.24, 0.24, { c: 0.05 }); b.tube([[-0.5, 0.35, 0.05], [-0.5, 0.05, 0.35], [-0.42, 0.1, 0.6]], 0.045, T.dark, { seg: 8 });
} };
const decal: PropSpec = { variants: DECAL_COUNT, base: 1, make(b, v) { b.pic(5, 1.5, tagArt(`decal${v}`), 0, 0.75, 0.012); } };

export const CAR_PROPS = { tankCar, ourLoco, tallCar, bogie, buffer, decal } satisfies Record<string, PropSpec>;
