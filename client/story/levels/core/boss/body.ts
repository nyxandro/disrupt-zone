/**
 * Тело ДИРЕКТОРА.EXE по костям. Система моба: лицо в -Z, начало — основание башни. Башня сложена из чужих мониторов и делится
 * на глыбы, чтобы в конце рассыпаться; плечи — чёрный костюм; голова — один огромный экран на кронштейне; руки — курсоры-перчатки, парят сами.
 */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import { bar, raw, rod, type Bone } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { FACE } from '../../../../../shared/story/levels/core/director';
import { P, fill, paper, seeded, text } from '../pal';
import { lit } from '../screens';

export const CHUNKS = 14, NECK = 9;
/** Плечо башни, откуда растёт шея, и где отдыхают руки. */
export const COLLAR = [0, 15.6, -1.4] as const, REST = [9.6, 13.2, 14.5] as const;
const gloss = { f: 'gloss' as const }, metal = { f: 'metal' as const }, Z90 = [Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const;

export type Part = 'root' | 'torso' | 'head' | 'browL' | 'browR' | 'tie' | `t${number}` | `n${number}` | `s${number}` | `h${'L' | 'R'}` | `f${'L' | 'R'}${number}` | `g${'L' | 'R'}${number}`;
export interface Def { name: Part; up: Part | null; at: readonly [number, number, number]; make?(b: Builder): void }

/** Старый монитор: корпус, экран с жизнью внутри, решётка сзади. */
function tube(b: Builder, s: number, n: number): void {
  b.box(s * 1.24, s * 0.96, s * 0.74, [P.slate, P.coal, '#3a3e4e', P.steel][n % 4], 0, 0, 0, { c: 0.08 }); b.pic(s * 1.04, s * 0.72, lit(`junk${n % 4 as 0}`), 0, 0.03 * s, -s * 0.375, { r: BACK }); b.box(s * 0.84, s * 0.7, s * 0.5, P.ink, 0, 0, s * 0.5, { c: 0.1 }); raw(b, s * 0.16, 0.06, 0.05, P.red, s * 0.42, -s * 0.42, -s * 0.38);
}
/** Глыба башни: пять-семь мониторов под разными углами и пучок проводов. */
const chunk = (i: number) => (b: Builder): void => {
  const r = seeded(i * 97 + 13), low = i < 8, n = low ? 7 : 5;
  for (let k = 0; k < n; k++) { const s = 1.5 + r() * 1.2, a = (r() - 0.5) * 1.5, x = (r() - 0.5) * 3, y = (r() - 0.5) * 2.2, z = (r() - 0.5) * 1.8 - 0.4; b.in(x, y, z, [(r() - 0.5) * 0.24, a, (r() - 0.5) * 0.3], () => tube(b, s, Math.floor(r() * 7))); }
  for (let k = 0; k < 3; k++) { const x = (r() - 0.5) * 3; b.tube([[x, 1.6, -0.6], [x + (r() - 0.5) * 2, 0.4, -1.9], [x + (r() - 0.5) * 2, -1.2, -1.7], [x * 0.6, -2.4, -0.4]], 0.1 + r() * 0.1, k ? P.ink : P.blood, { seg: 12, rad: 6 }); }
};
const chunkAt = (i: number): readonly [number, number, number] => { const r = seeded(i * 31 + 5); if (i < 5) { const a = (i / 5) * 6.283 + 0.3; return [Math.sin(a) * 3.1, 1.4 + r() * 1.4, Math.cos(a) * 2]; } if (i < 9) { const a = ((i - 5) / 4) * 6.283; return [Math.sin(a) * 2.4, 5 + r() * 1.2, Math.cos(a) * 1.5]; } const a = ((i - 9) / 5) * 6.283 + 0.6; return [Math.sin(a) * 1.9, 8.6 + (i % 2) * 1.7, Math.cos(a) * 1.2]; };

/** Плечи и грудь: костюм из чёрных плит, рубашка — белые окна, значок лучшего сотрудника. */
function torso(b: Builder): void {
  const slab = (pts: readonly (readonly [number, number])[], d: number, key: string) => F.form(key, () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; });
  b.add(slab([[-2.6, -4.6], [2.6, -4.6], [3.6, -1], [5.4, 1.4], [5.1, 2.6], [1.6, 3.3], [-1.6, 3.3], [-5.1, 2.6], [-5.4, 1.4], [-3.6, -1]], 3, 'dirTorso'), P.ink, 0, 0, 0.2, gloss);
  b.add(slab([[-1.4, 3.2], [1.4, 3.2], [0.12, -3.6], [-0.12, -3.6]], 0.3, 'dirShirt'), P.white, 0, 0, -1.55); for (const s of [-1, 1]) { b.add(slab([[0, 3.5], [1.9, 3.1], [2.5, 0.7], [1.6, 0.9], [1.7, 0.2], [0.1, -3.8]], 0.36, 'dirLapel'), '#262935', 0, 0, -1.78, { s: [s, 1, 1] }); b.add(slab([[0.1, 3.4], [1.5, 3.5], [1.1, 2.1]], 0.3, 'dirCollar'), P.white, 0, 0, -2.0, { s: [s, 1, 1] });
    // Эполеты — блоки серверов с красными лампами.
    for (let i = 0; i < 4; i++) { b.box(3.1, 0.34, 2.9, i % 2 ? P.slate : P.coal, s * 4.4, 2.9 + i * 0.36 - 0.5, 0.2, { c: 0.05, r: [0, 0, -s * 0.12] }); for (let k = 0; k < 6; k++) if ((i * 3 + k) % 4) bar(b, 0.12, 0.08, 0.05, (i + k) % 3 ? P.red : P.white, 3, s * (3.3 + k * 0.4), 2.95 + i * 0.36 - 0.5 - k * 0.048, -1.29); } rod(b, 0.5, 0.7, 2.2, P.steel, s * 5.6, 0.6, 0.2, { r: [0, 0, s * 0.4], seg: 14, ...metal }); b.lamp(new THREE.TorusGeometry(0.62, 0.08, 6, 20), P.red, 3, s * 5.95, -0.34, 0.2, { r: [Math.PI / 2, s * 0.4, 0] }); }
  b.in(2.5, 0.9, -1.92, [0, Math.PI, 0.05], () => { b.box(1.5, 1, 0.12, P.gold, 0, 0, 0, { c: 0.04, ...metal }); b.pic(1.36, 0.86, paper('dirbadge', 320, 200, (g, w, h) => { fill(g, '#fff6dc', 0, 0, w, h); text(g, 'РАБОТНИК', w / 2, 44, { size: 44, color: '#15161e', max: w - 20 }); text(g, 'ВСЕХ МЕСЯЦЕВ', w / 2, 100, { size: 44, color: P.red, max: w - 20 }); text(g, 'других нет', w / 2, 160, { size: 34, color: '#15161e', max: w - 40 }); }), 0, 0, 0.065); });
  for (let i = 0; i < 4; i++) { b.puff(0.4, 0.4, 0.2, P.red, 0.0, -0.4 - i * 1.0, -1.98, { p: 2.4, seg: 3, ...gloss }); }
  b.add(F.turn([[1.5, 0], [1.7, 0.3], [1.3, 0.7], [1.1, 0.9]], 20), P.steel, 0, 3.1, -0.2, metal);
}
const neckRing = (i: number) => (b: Builder): void => { b.cyl(0.86, 0.86, 1.1, i % 2 ? P.slate : P.coal, 0, 0, 0, { r: Z90, seg: 14, c: 0.1 }); b.add(new THREE.TorusGeometry(0.92, 0.13, 7, 20), i % 3 === 0 ? P.blood : P.steel, 0, 0, 0, metal); for (const s of [-1, 1]) { b.add(F.cyl(0.13, 0.13, 1.5, 8, 0), P.ash, s * 0.95, 0.25, 0, { r: Z90, ...metal }); raw(b, 0.3, 0.3, 0.3, P.ink, s * 0.95, 0.25, 0.4); } if (i % 2) b.lamp(F.box(0.5, 0.08, 0.6, 0), P.red, 3, 0, 0.9, 0); };

/** Голова: безель, короб сзади с кулерами, рога-кронштейны, гирлянда проводов. Сам экран — отдельный меш. */
function head(b: Builder): void {
  const w = FACE.w, h = FACE.h;
  b.box(w * 2 + 0.9, h * 2 + 0.9, 0.7, P.ink, 0, 0, 0.45, { c: 0.16, ...gloss }); for (const s of [-1, 1]) { b.box(w * 2 + 1.1, 0.42, 0.9, P.coal, 0, s * (h + 0.28), 0.12, { c: 0.1 }); b.box(0.42, h * 2 + 1.1, 0.9, P.coal, s * (w + 0.28), 0, 0.12, { c: 0.1 }); bar(b, w * 2 + 0.2, 0.08, 0.08, P.red, 2.2, 0, s * (h + 0.05), -0.3); bar(b, 0.08, h * 2 + 0.2, 0.08, P.red, 2.2, s * (w + 0.05), 0, -0.3); }
  b.puff(w * 1.7, h * 1.7, 3.2, P.slate, 0, 0, 1.7, { p: 4, seg: 5 }); b.box(w * 1.1, h * 1.1, 1.2, P.coal, 0, 0, 3.0, { c: 0.2 }); for (const x of [-1, 1]) for (const y of [-1, 1]) { b.cyl(1.0, 1.0, 0.3, P.ink, x * 1.7, y * 1.2, 3.66, { r: Z90, seg: 20, c: 0.05 }); for (let i = 0; i < 7; i++) b.box(0.16, 0.8, 0.05, P.ash, x * 1.7 + Math.sin(i * 0.9) * 0.42, y * 1.2 + Math.cos(i * 0.9) * 0.42, 3.84, { r: [0.3, 0, -i * 0.9], c: 0 }); b.lamp(new THREE.TorusGeometry(0.98, 0.06, 5, 26), P.red, 3, x * 1.7, y * 1.2, 3.82); }
  // Рога: погнутые антенны с красными огнями — силуэт читается издали.
  for (const s of [-1, 1]) { b.tube([[s * 2.6, h + 0.3, 0.6], [s * 3.6, h + 1.7, 0.7], [s * 5.3, h + 2.1, 0.3], [s * 6.1, h + 3.5, -0.2]], 0.24, P.coal, { seg: 18, rad: 9, ...metal }); b.lamp(F.puff(0.6, 0.6, 0.6, 2.2, 3), P.red, 4, s * 6.1, h + 3.6, -0.2); for (const [x, y] of [[3.1, 1.0], [4.4, 1.95], [5.6, 2.6]] as const) b.add(new THREE.TorusGeometry(0.3, 0.07, 5, 14), P.steel, s * x, h + y, 0.6 - y * 0.12, { r: [0.4, s * 0.8, 0], ...metal }); }
  // Стикеры на безеле: он и сам себя не помнит.
  for (const [x, y, k, a] of [[-w + 1, -h - 0.34, 'hand', 0.12], [w - 1.2, -h - 0.36, 'big', -0.1]] as const) b.in(x, y, -0.36, [0, Math.PI, a], () => b.pic(1.3, k === 'big' ? 0.65 : 0.96, lit(k), 0, 0, 0));
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.3; b.tube([[x, -h - 0.4, 0.9], [x * 1.1, -h - 1.6 - (i % 3) * 0.7, 1.1], [x * 0.8, -h - 0.9 - (i % 2) * 1.1, 1.9], [x * 0.5, -h + 0.6, 2.8]], 0.12, i % 3 ? P.ink : P.blood, { seg: 12, rad: 6 }); }
}
const brow = (b: Builder): void => { b.box(3.5, 0.72, 0.9, P.ink, 0, 0, 0, { c: 0.14, ...gloss }); bar(b, 3.2, 0.09, 0.06, P.red, 3.2, 0, -0.32, -0.46); for (let i = 0; i < 4; i++) b.box(0.5, 0.5, 0.24, P.coal, (i - 1.5) * 0.76, 0.1, -0.5, { c: 0.05 }); };
/** Спутник: маленький монитор на кронштейне у головы. */
const satellite = (i: number) => (b: Builder): void => { b.tube([[0, 0, 1.6], [0.2, -0.4, 0.8], [0, 0, 0.2]], 0.12, P.steel, { seg: 8, rad: 6, ...metal }); b.box(2.1, 1.6, 0.4, P.coal, 0, 0, 0, { c: 0.1 }); b.pic(1.84, 1.36, lit((['bot', 'code', 'sad', 'stop', 'bug', 'cat'] as const)[i]), 0, 0, -0.21, { r: BACK }); };

/** Перчатка-курсор: ладонь с чёрной окантовкой и манжетой; пальцы смотрят вниз (-Y), ладонь — в -Z. */
function palm(s: number) { return (b: Builder): void => {
  b.puff(2.5, 2.4, 1.15, P.white, 0, 0, 0, { p: 4, seg: 6, ...gloss }); b.puff(2.7, 2.6, 0.9, P.ink, 0, 0, 0.22, { p: 4, seg: 6 }); for (let i = 0; i < 3; i++) b.box(0.13, 1.0, 0.08, P.ink, (i - 1) * 0.6, 0.15, -0.58, { c: 0.03 });
  b.cyl(1.35, 1.2, 0.7, P.white, 0, 1.5, 0, { seg: 20, c: 0.1 }); b.cyl(1.6, 1.45, 1.7, P.ink, 0, 2.6, 0, { seg: 20, c: 0.14, ...gloss }); b.lamp(new THREE.TorusGeometry(1.58, 0.08, 6, 26), P.red, 3, 0, 1.85, 0, { r: Z90 }); b.puff(0.4, 0.4, 0.24, P.red, s * 1.3, 2.4, -0.7, { p: 2.2, seg: 3, ...gloss }); for (let i = 0; i < 5; i++) b.box(0.3, 0.3, 0.3, i % 2 ? P.ink : P.slate, Math.sin(i * 1.3) * 0.8, 3.6 + (i % 3) * 0.3, Math.cos(i * 1.3) * 0.8, { r: [i, i, 0], c: 0.03 });
}; }
const phal = (len: number, r: number, tip: boolean) => (b: Builder): void => { b.puff(r * 2, len + r * 0.8, r * 1.9, P.white, 0, -len / 2, 0, { p: 3, seg: 4, ...gloss }); b.puff(r * 2.2, len + r * 0.95, r * 1.5, P.ink, 0, -len / 2, 0.16, { p: 3, seg: 4 }); if (tip) bar(b, r * 0.9, 0.06, 0.06, P.red, 2.6, 0, -len - r * 0.2, 0); };
/** Четыре пальца и большой: корень, длины двух фаланг, толщина. */
export const FINGER: readonly (readonly [number, number, number, number, number])[] = [[-0.86, -1.05, 1.1, 1.0, 0.33], [-0.29, -1.15, 1.2, 1.05, 0.35], [0.29, -1.12, 1.15, 1.0, 0.34], [0.86, -0.98, 0.95, 0.85, 0.3], [-1.25, 0.1, 0.95, 0.85, 0.36]];

export const PLAN: readonly Def[] = [
  { name: 'root', up: null, at: [0, 0, 0] },
  ...Array.from({ length: CHUNKS }, (_, i): Def => ({ name: `t${i}`, up: 'root', at: chunkAt(i), make: chunk(i) })),
  { name: 'torso', up: 'root', at: [0, 12.6, 0], make: torso },
  ...Array.from({ length: NECK }, (_, i): Def => ({ name: `n${i}`, up: 'root', at: [0, 16 + i, -i], make: neckRing(i) })),
  { name: 'head', up: 'root', at: [0, 21, -19], make: head },
  { name: 'browL', up: 'head', at: [-2.3, 21 + FACE.h - 0.4, -19.7], make: brow }, { name: 'browR', up: 'head', at: [2.3, 21 + FACE.h - 0.4, -19.7], make: brow },
  ...[[-6.7, -2.4], [6.7, -2.4], [-6.3, 4.2], [6.3, 4.2], [-3.4, -5.4], [3.4, -5.4]].map(([x, y], i): Def => ({ name: `s${i}`, up: 'head', at: [x, 21 + y, -18.4], make: satellite(i) })),
  ...(['L', 'R'] as const).flatMap((k): Def[] => { const s = k === 'L' ? -1 : 1, x = s * REST[0]; return [{ name: `h${k}`, up: 'root', at: [x, REST[1], -REST[2]], make: palm(s) }, ...FINGER.flatMap(([fx, fy, a, c, r], i): Def[] => [{ name: `f${k}${i}`, up: `h${k}`, at: [x + fx * -s, REST[1] + fy, -REST[2]], make: phal(a, r, false) }, { name: `g${k}${i}`, up: `f${k}${i}`, at: [x + fx * -s, REST[1] + fy - a, -REST[2]], make: phal(c, r * 0.94, true) }])]; }),
];
export function plan(): { bones: Bone[]; names: Part[] } { const names = PLAN.map((d) => d.name); return { names, bones: PLAN.map((d) => ({ at: d.at, up: d.up === null ? undefined : names.indexOf(d.up), make: d.make })) }; }
