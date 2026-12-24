/** Обувь: подошва с протектором, верх из одного поля, накладки с кромкой, язычок и настоящая шнуровка с бантом. */
import * as THREE from 'three';
import type { Body, Look, Side } from './body';
import { suf, teamLook } from './body';
import { panel, patchOn, settle, tape } from './cloth';
import type { Field } from './field';
import { Profile, blob, bone, column, join, shifted } from './field';
import type { P3, Ring } from './shapes';
import { loft, tube } from './shapes';

export interface ShoeOptions { upper: Look; sole: Look; toe?: Look; lace?: Look; trim?: Look; tongue?: Look; heel?: Look; scale?: number; /** Развязанный шнурок волочится по полу. */ loose?: boolean; /** Полоски на наружном боку. */ bars?: Look }

const UPPER: Ring[] = [
  { y: 0.03, rx: 0.071, zf: 0.163, zb: 0.09, p: 2.5 }, { y: 0.055, rx: 0.074, zf: 0.166, zb: 0.092, p: 2.4 }, { y: 0.08, rx: 0.07, zf: 0.145, zb: 0.088, p: 2.2 },
  { y: 0.1, rx: 0.065, zf: 0.1, zb: 0.083, p: 2.1 }, { y: 0.12, rx: 0.06, zf: 0.066, zb: 0.074 }, { y: 0.15, rx: 0.06, zf: 0.06, zb: 0.072 },
];
const pr = new Profile(UPPER);
/** Поле верха: носок, подъём и пятка слиты. */
const last: Field = join(0.022, column(new Profile([{ y: 0.02, rx: 0.056, zf: 0.05, zb: 0.074, z: 0.01 }, { y: 0.09, rx: 0.055, zf: 0.055, zb: 0.071, z: 0.006 }, { y: 0.16, rx: 0.055, zf: 0.056, zb: 0.064, z: 0.004 }])), blob([0, 0.034, -0.082], [0.069, 0.055, 0.082]), bone([0, 0.05, -0.075], [0, 0.088, -0.012], 0.052, 0.054));
const waist = (a: number) => 1 - 0.075 * Math.exp(-(((Math.cos(a) ** 2 - 0.92) / 0.09) ** 2));
/** Мысок сходит к бокам на нет дугой. */
function sweep(g: THREE.BufferGeometry): THREE.BufferGeometry { const p = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) p.setY(i, 0.04 + (p.getY(i) - 0.04) * (1.12 - 0.95 * Math.abs(uv.getX(i) * 2 - 1) ** 2.6)); return g; }
let set: { upper: THREE.BufferGeometry; toe: THREE.BufferGeometry; lip: THREE.BufferGeometry; heel: THREE.BufferGeometry; stay: THREE.BufferGeometry[]; laces: THREE.BufferGeometry[]; tongue: THREE.BufferGeometry; sole: THREE.BufferGeometry; stripe: THREE.BufferGeometry; tail: THREE.BufferGeometry; bars: THREE.BufferGeometry[] } | null = null;

function parts() {
  if (set) return set;
  // Подъём: высота и вынос точки шнуровки, t — от носка к щиколотке.
  const vamp = (t: number, x: number): P3 => [x, 0.098 + t * 0.052, -0.108 + t * 0.052], pin = (t: number) => 0.02 + t * 0.005;
  set = {
    upper: settle(panel(pr, [0.034, 0.055, 0.07, 0.082, 0.093, 0.105, 0.125, 0.15], { seg: 20, from: -Math.PI / 2, seam: (_u, y) => Math.max(0.001, 0.15 - y) }), { field: last }),
    lip: loft([{ y: 0.13, rx: 0.048, zf: 0.049, zb: 0.057, z: 0.004 }, { y: 0.15, rx: 0.049, zf: 0.05, zb: 0.058, z: 0.004 }, { y: 0.156, rx: 0.0535, zf: 0.0545, zb: 0.0625, z: 0.004 }, { y: 0.146, rx: 0.0592, zf: 0.0602, zb: 0.0682, z: 0.004 }, { y: 0.136, rx: 0.053, zf: 0.054, zb: 0.062, z: 0.004 }].reverse(), { seg: 16, sub: 1, top: false, bottom: false }),
    toe: settle(sweep(panel(pr, [0.042, 0.056, 0.069, 0.079, 0.082], { seg: 16, from: 0.08 * Math.PI, to: 0.92 * Math.PI, seam: (_u, y) => Math.max(0.0005, 0.079 - y) })), { field: last, lift: (u, w) => (w > 0.97 || u < 0.02 || u > 0.98 ? -0.003 : 0.0042) }),
    heel: patchOn(last, [0, 0.095, 0.2], [0, 0, -1], 0.05, 0.1, 0.0038, { nx: 3, ny: 3, corner: 4, shape: (x, y) => [x * (0.75 - y * 0.25), y] }),
    stay: [-1, 1].map((k) => tape(last, [0, 0.33, 0.66, 1].map((t) => vamp(t, k * (pin(t) + 0.004))), 0.017, 0.0032, { steps: 5, across: 1 })),
    laces: [0.02, 0.24, 0.46, 0.66].flatMap((t, i) => (i < 3 ? [-1, 1] : [1]).map((k) => tape(last, [vamp(t, -k * pin(t)), vamp(t + (i < 3 ? 0.11 : 0), 0), vamp(t + (i < 3 ? 0.22 : 0), k * pin(t))], 0.0088, 0.0056 + (k > 0 ? 0.0012 : 0), { steps: 4, across: 1 }))),
    tail: tube([[0.004, 0.13, -0.087], [0.028, 0.12, -0.1], [0.05, 0.09, -0.108], [0.078, 0.03, -0.11], [0.105, 0.005, -0.14], [0.13, 0.005, -0.12]], 0.0038, { seg: 4, steps: 10, flat: 0.7 }),
    bars: [0, 1, 2, 3].map((i) => tape(last, [[0.075, 0.05, -0.052 + i * 0.019], [0.07, 0.072, -0.044 + i * 0.019], [0.06, 0.098, -0.034 + i * 0.019]], 0.0085, 0.0026, { steps: 3, across: 1 })),
    tongue: loft([{ y: 0.11, rx: 0.03, zf: 0.007, z: -0.048, p: 3 }, { y: 0.145, rx: 0.033, zf: 0.0075, z: -0.053, p: 3 }, { y: 0.166, rx: 0.029, zf: 0.006, z: -0.059, p: 2.8 }], { seg: 8, sub: 1, top: 0.004, bottom: false }),
    sole: loft([{ y: 0.0, rx: 0.072, zf: 0.166, zb: 0.09, p: 2.5 }, { y: 0.006, rx: 0.081, zf: 0.179, zb: 0.099, p: 2.5 }, { y: 0.016, rx: 0.0825, zf: 0.182, zb: 0.101, p: 2.5 }, { y: 0.019, rx: 0.0805, zf: 0.179, zb: 0.099, p: 2.5 }, { y: 0.0325, rx: 0.0825, zf: 0.181, zb: 0.1005, p: 2.5 }], { seg: 24, sub: 1, top: false, bottom: 0, mod: (a) => waist(a) }),
    // Рант заходит внутрь до самого верха: сзади и с боков между ними не видно щели.
    stripe: loft([{ y: 0.0325, rx: 0.083, zf: 0.1815, zb: 0.1012, p: 2.5 }, { y: 0.045, rx: 0.083, zf: 0.181, zb: 0.1012, p: 2.5 }, { y: 0.0488, rx: 0.0795, zf: 0.175, zb: 0.0975, p: 2.5 }, { y: 0.0475, rx: 0.052, zf: 0.14, zb: 0.074, p: 2.4 }], { seg: 24, sub: 1, top: false, bottom: false, mod: (a) => waist(a) }),
  };
  return set;
}

export function sneaker(b: Body, side: Side, o: ShoeOptions): void {
  const { s } = b, name = `foot${suf(side)}`, k = o.scale ?? 1, at: P3 = [side * 0.008, -b.f.footY, 0], rot: P3 = [0, -side * 0.12, 0], place = { bone: name, at, rot, scale: k }, p = parts();
  s.add(p.upper, o.upper, place); s.add(p.lip, { ...(o.trim ?? o.upper), crumple: 0.3 }, place);
  s.add(p.sole, o.sole, place); s.add(p.stripe, teamLook, place);
  if (o.toe) s.add(p.toe, o.toe, place);
  if (o.heel ?? o.trim) s.add(p.heel, (o.heel ?? o.trim)!, { ...place, seam: (u, w, W, H) => Math.min(Math.min(u, 1 - u) * W, Math.min(w, 1 - w) * H) });
  if (o.trim) for (const g of p.stay) s.add(g, o.trim, { ...place, seam: (u, _v, W) => Math.min(u, 1 - u) * W });
  if (o.bars) for (const g of p.bars) s.add(g, o.bars, { ...place, scale: [side * k, k, k] });
  s.add(p.tongue, o.tongue ?? o.upper, place);
  if (o.lace) { const lace: Look = { kind: 'jersey', ...o.lace }; for (const g of p.laces) s.add(g, lace, place); if (o.loose) s.add(p.tail, lace, { ...place, scale: [side * k, k, k] }); }
  footSolid(b, side, at, rot, k, last);
}
/** Ступня отбрасывает угловую тень на штанину. */
export function footSolid(b: Body, side: Side, at: P3, rot: P3, k: number, field: Field): void {
  const name = `foot${suf(side)}`, w = b.s.world(name), m = b.s.toBind(name).multiply(new THREE.Matrix4().makeTranslation(w.x, w.y, w.z)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(k, k, k))), e = m.clone().invert().elements;
  b.s.solid(Object.assign((x: number, y: number, z: number) => k * field(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]), { ball: shifted(field.ball, m, k) }), new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, 0.08, -0.04).applyMatrix4(m), new THREE.Vector3(0.26, 0.26, 0.36)));
}
