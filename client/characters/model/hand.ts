/**
 * Кисть-полукулак: пальцы обхватывают ось Z в точке хвата, большой палец смотрит вперёд, ладонь — к бедру.
 * Пальцы, ладонь и бугор большого пальца — одно поле, поэтому между ними кожа, а не щель.
 */
import * as THREE from 'three';
import type { Body, Look, Side } from './body';
import { GRIP, suf } from './body';
import { panel, settle } from './cloth';
import type { Field } from './field';
import { Profile, bone, column, join } from './field';
import { smooth } from './sculpt';
import type { P3 } from './shapes';
import { tube } from './shapes';

export interface HandOptions { scale?: number; nail?: Look; fingers?: 3 | 4; finger?: Look; /** Полнота пальцев. */ fat?: number; /** Кисть без румянца на костяшках. */ plain?: boolean; /** Голое предплечье: запястье сливается с ним. */ arm?: Field }

const PALM = new Profile([
  { y: 0.06, rx: 0.027, zf: 0.029 }, { y: 0.022, rx: 0.0335, zf: 0.036 }, { y: -0.004, rx: 0.0305, zf: 0.0375, x: 0.001 }, { y: -0.03, rx: 0.0275, zf: 0.047, x: 0.005, p: 2.3 },
  { y: -0.058, rx: 0.0265, zf: 0.0565, x: 0.01, p: 2.6 }, { y: -0.08, rx: 0.0225, zf: 0.0585, x: 0.015, p: 2.8 }, { y: -0.098, rx: 0.014, zf: 0.053, x: 0.019, p: 2.6 },
]);

interface Shape { palm: THREE.BufferGeometry; fingers: THREE.BufferGeometry[]; nails: { at: P3; rot: P3; size: P3 }[]; field: Field }
const ready = new Map<string, Shape>();
/** Правая кисть в своих осях, в единицах обычного размера; левая — зеркало. */
function shape(n: 3 | 4, fat: number): Shape {
  const key = `${n}/${fat}`, was = ready.get(key); if (was) return was;
  const gap = n === 4 ? 0.0302 : 0.0395, r0 = (n === 4 ? 0.0172 : 0.0222) * fat, paths: { pts: P3[]; r: (t: number) => number }[] = [];
  for (let i = 0; i < n; i++) {
    const m = i - (n - 1) / 2, z = m * gap, little = i === n - 1 ? 1 : 0, long = 1 - Math.abs(m - 0.3) * 0.035 - little * 0.05, r = r0 * (1 - little * 0.1 - (i === 0 ? 0.02 : 0)), lean = m * 0.0022;
    const at = (x: number, y: number, q: number): P3 => [x, -0.078 + (y + 0.078) * long, z * q + lean];
    paths.push({ pts: [at(0.012, -0.056, 1), at(0.0255, -0.082, 1), at(0.0325, -0.104, 1), at(0.0315, -0.126, 0.99), at(0.017, -0.146, 0.98), at(-0.006, -0.1515, 0.97), at(-0.026, -0.142, 0.95), at(-0.0355, -0.12, 0.94)], r: (t) => r * (1 + 0.13 * peak(t, 0.2, 0.08) + 0.13 * peak(t, 0.47, 0.07) + 0.07 * peak(t, 0.75, 0.06) - 0.02 - 0.12 * smooth(0.8, 1, t)) });
  }
  paths.push({ pts: [[0.004, -0.014, -0.022], [-0.003, -0.038, -0.047], [-0.015, -0.062, -0.064], [-0.03, -0.087, -0.0675], [-0.0425, -0.107, -0.059]], r: (t) => r0 * (1.2 - 0.12 * t + 0.1 * peak(t, 0.62, 0.1) - 0.1 * smooth(0.82, 1, t)) });
  const strands = paths.map(({ pts, r }): Field => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), k = 9, at = Array.from({ length: k + 1 }, (_, i) => c.getPointAt(i / k).toArray() as unknown as P3); return at.slice(1).map((p, i) => bone(at[i], p, r(i / k), r((i + 1) / k))).reduce((f, g) => (x, y, z) => Math.min(f(x, y, z), g(x, y, z))); }).map((f, i): Field => {
    // Палец лежит в своей полосе по Z: дальние точки не перебирают его косточки.
    const zs = paths[i].pts.map((p) => p[2]), lo = Math.min(...zs) - r0 * 1.3, hi = Math.max(...zs) + r0 * 1.3; return (x, y, z) => { const d = Math.max(lo - z, z - hi); return d > 0.02 ? d : f(x, y, z); };
  });
  const tendons = Array.from({ length: n }, (_, i) => bone([0.016, -0.012, (i - (n - 1) / 2) * 0.012], [0.027, -0.074, (i - (n - 1) / 2) * gap], 0.0085, 0.0135));
  const palm = join(0.012, column(PALM), ...tendons, bone([-0.006, -0.032, 0.026], [-0.002, -0.072, 0.034], 0.019, 0.0185), bone([-0.002, -0.026, -0.022], [-0.008, -0.05, -0.044], 0.02, 0.0215));
  const field = join(0.0095, palm, strands.slice(0, n).reduce((f, g) => join(0.0035, f, g)), strands[n]);
  const s: Shape = {
    field,
    palm: settle(panel(PALM, [-0.098, -0.088, -0.072, -0.055, -0.037, -0.018, 0.002, 0.026, 0.058], { seg: 14, from: -Math.PI / 2 }), { field, deep: 0.012 }),
    fingers: paths.map(({ pts, r }, i) => settle(tube(pts, r, { seg: 6, steps: i === n ? 7 : 9, caps: 'end' }), { field, deep: 0.007 })),
    nails: [...Array.from({ length: n }, (_, i) => { const m = i - (n - 1) / 2; return { at: [-0.0355 - r0 * 0.86, -0.1215, m * gap * 0.94 + m * 0.0022] as P3, rot: [0, 0, 0.16] as P3, size: [0.0042, 0.0118, r0 * 0.6] as P3 }; }), { at: [-0.0445, -0.099, -0.0745] as P3, rot: [0.42, 1.12, 0.2] as P3, size: [0.0045, 0.0135, r0 * 0.68] as P3 }],
  };
  ready.set(key, s); return s;
}
const peak = (t: number, at: number, w: number) => Math.exp(-(((t - at) / w) ** 2));

/** Зеркальная сетка вывернута: возвращаем обход лицом наружу. */
function mirror(g: THREE.BufferGeometry): void { const ix = g.index; if (!ix) return; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } }
const nailCap = new THREE.SphereGeometry(1, 6, 3, 0, Math.PI * 2, 0, 1.45).rotateZ(Math.PI / 2);
const red = new THREE.Color();
export function hand(b: Body, side: Side, look: Look, o: HandOptions = {}): Field {
  const k = o.scale ?? GRIP, name = `hand${suf(side)}`, elbow = `elbow${suf(side)}`, q = shape(o.fingers ?? 4, o.fat ?? 1), scale: P3 = [side * k, k, k], { s } = b, wrist = b.f.handY, at = s.world(name);
  const skin = (p: THREE.Vector3) => [name, elbow, smooth(wrist + 0.002, wrist + 0.05, p.y)] as const;
  // Костяшки розовее: чистый цвет кожи остаётся у большинства вершин — по нему делают вытянутый палец.
  const base = look.color, warm: Look = o.plain || typeof base !== 'string' ? look : { ...look, color: (p, out) => {
    const x = (p.x - at.x) * side / k, y = (p.y - at.y) / k, near = Math.max(peak(y, -0.082, 0.012) * smooth(0.024, 0.036, x), peak(y, -0.124, 0.012) * smooth(0.03, 0.044, x)); out.set(base); if (near > 0.08) out.lerp(red.set('#e0705a'), near * 0.4);
  } };
  for (const f of q.fingers) s.add(f, o.finger ?? warm, { bone: name, scale, skin });
  if (o.nail) for (const n of q.nails) s.add(nailCap, o.nail, { bone: name, at: [n.at[0] * side * k, n.at[1] * k, n.at[2] * k], rot: [n.rot[0], n.rot[1] * side, n.rot[2] * side], scale: [n.size[0] * k, n.size[1] * k, n.size[2] * k] });
  const inv = s.toBind(name).multiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z)).invert().elements;
  const c = new THREE.Vector3(at.x, at.y, at.z).applyMatrix4(s.toBind(name));
  let field: Field = (x, y, z) => k * q.field(((inv[0] * x + inv[4] * y + inv[8] * z + inv[12]) * side) / k, (inv[1] * x + inv[5] * y + inv[9] * z + inv[13]) / k, (inv[2] * x + inv[6] * y + inv[10] * z + inv[14]) / k);
  const axis = new THREE.Vector3(0, -1, 0).transformDirection(s.toBind(name)); s.solid(field, new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(0.5, 0.5, 0.2)));
  if (o.arm) {
    field = join(0.02, field, o.arm);
    const m = b.s.toBind(name).multiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z)).multiply(new THREE.Matrix4().makeScale(...scale)), g = q.palm.clone().applyMatrix4(m); if (side < 0) mirror(g);
    s.add(settle(g, { field, deep: 0.05 }), warm, { bone: name, placed: true, weigh: (p) => { const w = smooth(0.028, -0.022, (p.x - c.x) * axis.x + (p.y - c.y) * axis.y + 0.026); return [name, 1 - w, elbow, w]; } });
  } else s.add(q.palm, warm, { bone: name, scale, skin });
  return field;
}
