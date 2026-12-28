/** Деревья-руки: ствол — предплечье, ветки — пальцы, крона — пушистые клубы между ними. Пальцев всегда не столько, сколько надо. */
import type { Builder } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { TONES, bark, blend } from '../art';
import { fingerBulbs, flesh, nailAt, nailShape, sculpt, seeded, type Bulb } from '../flesh';
import * as THREE from 'three';

interface Arm { tall: number; r: number; fingers: number; len: number; spread: number; roots: number; cell: number; lean: number }
const Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();

/** Рука из земли; возвращает кончики пальцев — вокруг них растёт листва. */
export function armTree(b: Builder, key: string, a: Arm, tone: number, seed: number): THREE.Vector3[] {
  const r = seeded(seed), tips: THREE.Vector3[] = [], nails: THREE.Matrix4[] = [], bulbs: Bulb[] = [], loose: Bulb[][] = [];
  const top: [number, number, number] = [a.lean * a.tall * 0.3, a.tall, (r() - 0.5) * a.tall * 0.1], mid: [number, number, number] = [-a.lean * a.tall * 0.12, a.tall * 0.52, 0];
  bulbs.push({ a: [0, -0.3, 0], b: mid, ra: a.r * 1.25, rb: a.r * 0.86 }, { a: mid, b: top, ra: a.r * 0.86, rb: a.r * 0.95 });
  // Ладонь: широкая и чуть плоская.
  bulbs.push({ a: [top[0] - a.r * 0.7, top[1] + a.r * 0.9, top[2]], b: [top[0] + a.r * 0.7, top[1] + a.r * 1.1, top[2]], ra: a.r * 1.15, s: [1, 1, 0.8] });
  for (let i = 0; i < a.roots; i++) { const q = (i / a.roots) * 6.283 + r(), l = a.r * (2 + r()); const f = fingerBulbs([Math.cos(q) * a.r * 0.6, a.r * 0.45, Math.sin(q) * a.r * 0.6], [Math.cos(q), -0.05, Math.sin(q)], l, a.r * 0.42, { bend: [0, -1, 0], curl: 0.24 }); bulbs.push(...f.list); nails.push(nailAt(f.tip, f.dir, f.back, a.r * 0.36)); }
  for (let i = 0; i < a.fingers; i++) {
    const k = a.fingers === 1 ? 0 : (i / (a.fingers - 1)) * 2 - 1, q = k * a.spread, yaw = (r() - 0.5) * 1.5, l = a.len * (1 - Math.abs(k) * 0.22) * (0.88 + r() * 0.26);
    const dir: [number, number, number] = [Math.sin(q), Math.cos(q), Math.sin(yaw) * 0.55], f = fingerBulbs([top[0] + k * a.r * 1.5, top[1] + a.r * (1.5 - Math.abs(k) * 0.5), top[2] + Math.sin(yaw) * 0.2], dir, l, a.r * 0.44, { bend: [k * 0.5 || 0.2, 0.1, Math.sin(yaw * 2) > 0 ? 1 : -1], curl: 0.16 + r() * 0.22 });
    // Каждый второй палец приставной: на третьем этапе он отламывается целиком. Сам ствол цел, пока на нём хоть что-то держится.
    if (i % 2) loose.push(f.list); else bulbs.push(...f.list);
    tips.push(f.tip.clone()); nails.push(nailAt(f.tip, f.dir, f.back, a.r * 0.36));
  }
  // Перелив коры общий на всё дерево, иначе приставной палец начинался бы тёмным.
  const ends = [...bulbs, ...loose.flat()].flatMap((q) => [q.a[1] - q.ra, (q.b ?? q.a)[1] + (q.rb ?? q.ra)]), low = Math.min(...ends), high = Math.max(...ends);
  const limb = (list: readonly Bulb[]) => { const g = flesh(list, { cell: a.cell, k: a.r * 0.55, keep: 0.23 }), y = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < y.count; i++) uv.setY(i, 0.02 + 0.96 * THREE.MathUtils.clamp((y.getY(i) - low) / (high - low), 0, 1)); return g; };
  b.as('frame', () => { b.art(sculpt(key, () => limb(bulbs)), bark(tone)); }, { whole: true });
  for (const [i, f] of loose.entries()) b.as('part', () => { b.art(sculpt(`${key}-finger${i}`, () => limb(f)), bark(tone)); }, { at: 3 });
  const t = TONES[tone % TONES.length], shape = nailShape(a.r * 0.38);
  // Маникюр облезает первым: к тому времени, как обломятся пальцы, ногтей на них быть не должно.
  for (const [i, m] of nails.entries()) { m.decompose(P, Q, S); E.setFromQuaternion(Q); b.as('loose', () => b.add(shape, t.nail, P.x, P.y, P.z, { r: [E.x, E.y, E.z], f: 'gloss' }), { at: i % 2 ? 1 : 2 }); }
  return tips;
}
/** Клуб листвы: кудрявое облако, три формы на весь лес; far — для дальних островков, вдвое легче. */
const puffy = (n: number, far: boolean) => sculpt(`slop-crown${n}${far ? 'far' : ''}`, () => {
  const r = seeded(n * 71 + 5), l: Bulb[] = [{ a: [0, 0, 0], ra: 0.62 }];
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), y = (i / 8 - 0.45) * 0.8, d = 0.62 * Math.sqrt(Math.max(0.2, 1 - y * y)); l.push({ a: [Math.cos(a) * d, y, Math.sin(a) * d], ra: 0.3 + r() * 0.17 }); }
  return flesh(l, { cell: 0.215, k: 0.18, keep: far ? 0.18 : 0.36 });
});
/** Крона из одного-трёх клубов; осыпаются они по одному, самый большой — последним. */
export function crown(b: Builder, at: THREE.Vector3, size: number, n: number, tone: number, r: () => number, far = false): void {
  const { leaf } = TONES[tone % TONES.length], art = blend(`leaf${tone % TONES.length}`, leaf[1], leaf[0], leaf[2]), many = n > 5 ? 3 : n > 3 ? 2 : 1;
  for (let i = 0; i < many; i++) { const a = r() * 6.283, d = i ? size * 0.85 : 0, s = size * (i ? 0.72 : 1.05) * (0.9 + r() * 0.25); b.as(i === 1 ? 'loose' : 'part', () => { b.art(puffy(Math.floor(r() * 2.99), far), art, at.x + Math.cos(a) * d, at.y + (i ? (r() - 0.6) * size * 0.5 : 0), at.z + Math.sin(a) * d, { r: [0, r() * 6.283, 0], s: [s * 1.12, s * 0.86, s * 1.12] }); }, { at: ([3, 1, 2] as const)[i]! }); }
}

export const TREES: Record<string, PropSpec> = {
  tree: { variants: 5, base: 0.75, make(b, v) {
    const r = seeded(v * 17 + 5), tips = armTree(b, `slop-tree${v}`, { tall: 4.4 + v * 0.16, r: 0.42, fingers: 5 + (v % 3), len: 2.5, spread: 0.95, roots: 4, cell: 0.2, lean: v % 2 ? 0.35 : -0.3 }, v, v * 31 + 7);
    tips.forEach((t, i) => { if ((i + v) % 2 === 0) crown(b, t.clone().add(new THREE.Vector3(0, -0.45, 0)), 0.85, 5, v, r); });
    crown(b, new THREE.Vector3((tips[0].x + tips[tips.length - 1].x) / 2, 5.2, -0.2), 1, 5, v, r);
  } },
  treeBig: { variants: 3, base: 0.75, make(b, v) {
    const r = seeded(v * 23 + 9), tone = [0, 2, 3][v], tips = armTree(b, `slop-treebig${v}`, { tall: 7.2, r: 0.86, fingers: 6 + v, len: 4.6, spread: 1.05, roots: 6, cell: 0.32, lean: [0.25, -0.35, 0.1][v] }, tone, v * 57 + 3);
    tips.forEach((t, i) => { if ((i + v) % 3 !== 1) crown(b, t.clone().add(new THREE.Vector3(0, -0.8, 0)), 1.45, 7, tone, r); });
    crown(b, new THREE.Vector3(0, 8.6, -0.3), 1.9, 7, tone, r);
    // Перстень на ветке: кто-то сделал предложение лесу.
    b.as('loose', () => b.add(new THREE.TorusGeometry(0.52, 0.11, 8, 20), '#ffd23f', tips[2].x * 0.55, 9.6, tips[2].z * 0.4, { f: 'metal', r: [1.35, 0, -tips[2].x * 0.12] }), { at: 2 });
  } },
  treeSmall: { variants: 4, base: 0.75, make(b, v) {
    const r = seeded(v * 13 + 2), tone = [4, 1, 3, 0][v], tips = armTree(b, `slop-treesmall${v}`, { tall: 1.7, r: 0.24, fingers: 4 + v % 3, len: 1.5, spread: 1, roots: 3, cell: 0.115, lean: v % 2 ? 0.4 : -0.4 }, tone, v * 41 + 11);
    tips.forEach((t, i) => { if (i % 2 === v % 2) crown(b, t.clone().add(new THREE.Vector3(0, -0.25, 0)), 0.46, 4, tone, r); });
  } },
  sprouts: { variants: 3, base: 0.7, make(b, v) {
    // Ростки: пальцы из-под земли, у каждого свежий маникюр.
    const r = seeded(v * 7 + 3), tone = [2, 0, 1][v], t = TONES[tone], bulbs: Bulb[] = [], nails: THREE.Matrix4[] = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5, d = 0.18 + r() * 0.42, f = fingerBulbs([Math.cos(a) * d, -0.05, Math.sin(a) * d], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], 0.5 + r() * 0.55, 0.085 + r() * 0.03, { bend: [Math.cos(a), 0, Math.sin(a)], curl: 0.15 + r() * 0.3 }); bulbs.push(...f.list); nails.push(nailAt(f.tip, f.dir, f.back, 0.075)); }
    b.art(sculpt(`slop-sprouts${v}`, () => flesh(bulbs, { cell: 0.08, k: 0.07, keep: 0.2 })), bark(tone));
    for (const m of nails) { m.decompose(P, Q, S); E.setFromQuaternion(Q); b.add(nailShape(0.085), t.nail, P.x, P.y, P.z, { r: [E.x, E.y, E.z], f: 'gloss' }); }
    for (let i = 0; i < 5; i++) { const a = r() * 6.28; b.add(F.leaf(0.42, 0.13, 0.6), t.leaf[i % 3], Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, { r: [-0.75, -a + Math.PI / 2, 0], f: 'leaf' }); }
  } },
};
