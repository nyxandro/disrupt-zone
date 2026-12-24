/** Голова человека одним полем: череп, надбровья, скулы, глазницы, нос с крыльями; уши и шея. */
import * as THREE from 'three';
import type { Region } from './atlas';
import type { Body, Look } from './body';
import { SIDES, skinned } from './body';
import { panel, settle } from './cloth';
import type { FaceSpec } from './face';
import { jawSkin } from './face';
import type { Field } from './field';
import { Profile, blob, bone, carve, cast, column, join, moved, slope } from './field';
import { smooth } from './sculpt';
import type { HeadShape, P3 } from './shapes';
import { ball, grid } from './shapes';

export interface NoseSpec { y: number; w: number; h: number; d: number; droop?: number; wings?: boolean; bridge?: number; color?: string }
export interface HeadSpec {
  shape: HeadShape; skin: string; blush?: string; mouthY: number;
  eye: FaceSpec['eye'];
  stubble?: { color: string; top: number; k: number };
  nose?: NoseSpec;
  /** Сила рельефа: надбровье, скулы, подбородок, глазницы (1 — обычные). */
  brow?: number; cheeks?: number; chin?: number; sockets?: number;
  extra?: Field[];
  region?: Region; look?: Partial<Look>;
  /** Веснушки, синяки под глазами, грим — поверх общей раскраски; p от сустава головы. */
  paint?: (p: THREE.Vector3, out: THREE.Color) => void;
  seg?: number;
}

const a = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3(), n = new THREE.Vector3();
const GOLD = 0.36;

export function skull(b: Body, o: HeadSpec): Field {
  const { shape, eye: e } = o, { s } = b, head = s.world('head'), ez = shape.raw(e.x, e.y) + e.sink, brow = o.brow ?? 1, cheeks = o.cheeks ?? 1, chin = o.chin ?? 1, dip = o.sockets ?? 1;
  const base = column(new Profile(shape.rings)), bumps: Field[] = [], y1 = shape.rings[shape.rings.length - 1].y, y0 = shape.rings[0].y;
  const by = e.y + e.r * (e.sy ?? 1) * 1.12, m = o.mouthY;
  if (brow) for (const k of SIDES) bumps.push(bone([k * 0.022, by - 0.004, shape.raw(0.022, by) + 0.012], [k * (e.x + 0.045), by + 0.004, shape.raw(e.x + 0.045, by) + 0.016], 0.017 * brow, 0.014 * brow));
  if (cheeks) for (const k of SIDES) bumps.push(blob([k * 0.112, e.y - e.r - 0.03, shape.raw(0.112, e.y - e.r - 0.03) + 0.026], [0.05, 0.036, 0.034 * cheeks]));
  if (chin) bumps.push(blob([0, y0 + 0.028, shape.raw(0, y0 + 0.028) + 0.022], [0.052, 0.03, 0.029 * chin]), blob([0, m, shape.raw(0, m) + 0.052], [0.075, 0.045, 0.057]));
  let face = join(0.045, base, ...bumps, ...(o.extra ?? []));
  if (dip) for (const k of SIDES) face = carve(face, blob([k * e.x, e.y, ez], [e.r * 1.1 * (e.sx ?? 1), e.r * 1.1 * (e.sy ?? 1), e.r * 1.1 * dip]), 0.026);
  shape.bake((x, y, near) => {
    const z = shape.raw(x, y); a.set(x, y, z - 0.09); c.set(x, y, z + 0.09);
    // Соседняя точка подсказывает глубину: начинаем чуть перед ней, а не издалека.
    if (near !== undefined && near - 0.014 > a.z && face(x, y, near - 0.014) > 0) a.z = near - 0.014;
    return cast(face, a, c, hit)?.z ?? z;
  });
  let all = face;
  if (o.nose) {
    const q = o.nose, z = shape.raw(0, q.y), parts = [blob([0, q.y, z - q.d * 0.42], [q.w, q.h * 0.86, q.d * 1.02], [q.droop ?? 0.25, 0, 0]), bone([0, e.y + 0.012, shape.raw(0, e.y) + 0.008], [0, q.y + q.h * 0.25, z - q.d * 0.55], 0.0125, q.w * (q.bridge ?? 0.58))];
    if (q.wings !== false) for (const k of SIDES) parts.push(blob([k * q.w * 0.78, q.y - q.h * 0.4, z - q.d * 0.18], [q.w * 0.5, q.h * 0.42, q.d * 0.58]));
    all = join(0.016, face, join(0.01, parts[0], ...parts.slice(1)));
    for (const k of SIDES) s.add(ball(6), { color: '#4a1f1c', rough: 0.9 }, { bone: 'head', at: [k * q.w * 0.42, q.y - q.h * 0.74, z - q.d * 0.5], scale: [q.w * 0.22, q.h * 0.09, q.d * 0.17], rot: [0.35, 0, k * -0.4] });
  }
  // Столбцы гуще к лицу, ряды — к носу.
  const seg = o.seg ?? 30, angles = Array.from({ length: seg }, (_, i) => { const t = (i / seg) * 2 - 1, q = Math.PI / 2 + Math.PI * (GOLD * t + (1 - GOLD) * t ** 3); return q < 0 ? q + Math.PI * 2 : q; }).filter((q) => q > 0.05 && q < Math.PI * 2 - 0.05).sort((x, y) => x - y);
  angles.unshift(0); angles.push(Math.PI * 2);
  const ys: number[] = [], ny = o.nose?.y ?? e.y; for (let y = y0 + 0.002; y < y1; y += 0.009 + 0.011 * smooth(0.035, 0.07, Math.abs(y - ny + 0.006)) + 0.012 * smooth(e.y + e.r, e.y + e.r + 0.05, y)) ys.push(y);
  ys.push(y1); const pr = new Profile(shape.rings), cols = angles.length, ends = [0.5, 0.05], count = ys.length + ends.length * 2, pos = new Float32Array(cols * count * 3), uv = new Float32Array(cols * count * 2);
  for (let j = 0; j < count; j++) for (let i = 0; i < cols; i++) {
    const low = j < ends.length, top = j >= ys.length + ends.length, shrink = low ? ends[ends.length - 1 - j] : top ? ends[j - ys.length - ends.length] : 1, y = low ? y0 : top ? y1 : ys[j - ends.length], at = j * cols + i, q = angles[i]; pr.at(y);
    const co = Math.cos(q), si = Math.sin(q), k = (Math.abs(co) ** pr.p + Math.abs(si) ** pr.p) ** (-1 / pr.p) * shrink, x = pr.x + co * k * pr.rx, z = pr.z - si * k * (si >= 0 ? pr.zf : pr.zb);
    hit.set(x, y + (low ? -0.01 : top ? 0.008 : 0) * (1 - shrink), z);
    if (!low && !top) { const l = Math.hypot(x, z) || 1; a.set((x / l) * 0.36, y, (z / l) * 0.36); c.set(0, y, 0); if (!cast(all, a, c, hit)) hit.set(x, y, z); }
    hit.toArray(pos, at * 3); uv.set([q / (Math.PI * 2), THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1)], at * 2);
  }
  const g = grid(pos, uv, cols, count, true), p = g.getAttribute('position'), nr = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = cols * ends.length; i < cols * (ys.length + ends.length); i++) { slope(all, p.getX(i), p.getY(i), p.getZ(i), n, 0.004); if (n.lengthSq() > 0.5) nr.setXYZ(i, n.x, n.y, n.z); }
  s.add(g, { ...skinned(paint(o, head)), ...o.look }, { bone: 'head', skin: jawSkin(head.y, o.mouthY), region: o.region });
  const world = moved(all, new THREE.Matrix4().makeTranslation(head.x, head.y, head.z));
  s.solid(world, new THREE.Box3(new THREE.Vector3(-0.3, head.y + y0 - 0.01, -0.33), new THREE.Vector3(0.3, head.y + y1 + 0.01, 0.3)));
  return world;
}

/** Румянец, красный нос, тени в глазницах, щетина. */
function paint(o: HeadSpec, head: THREE.Vector3): (p: THREE.Vector3, out: THREE.Color) => void {
  const base = new THREE.Color(o.skin), blush = new THREE.Color(o.blush ?? '#ff7d6b'), beard = new THREE.Color(o.stubble?.color ?? o.skin), dusk = new THREE.Color(o.skin).multiply(new THREE.Color('#c98a80')), q = o.nose, e = o.eye, q3 = new THREE.Vector3(), tip = new THREE.Color(q?.color ?? o.blush ?? '#ff7d6b');
  return (p, out) => {
    const x = Math.abs(p.x), y = p.y - head.y, front = smooth(0.02, -0.12 + 0.02, p.z);
    out.copy(base);
    out.lerp(blush, 0.4 * front * Math.exp(-(((x - 0.118) / 0.042) ** 2) - ((y - e.y + e.r + 0.028) / 0.034) ** 2));
    out.lerp(dusk, 0.55 * front * Math.exp(-(((Math.hypot(x - e.x, (y - e.y) * 0.95) - e.r * 1.16) / (e.r * 0.22)) ** 2)));
    if (q) out.lerp(tip, 0.34 * Math.exp(-((x / (q.w * 1.5)) ** 2) - ((y - q.y + q.h * 0.1) / (q.h * 1.1)) ** 2) * smooth(-0.12, -0.2, p.z));
    if (o.stubble) out.lerp(beard, o.stubble.k * smooth(o.stubble.top + 0.03, o.stubble.top - 0.02, y) * smooth(0.06, -0.04, p.z));
    o.paint?.(q3.copy(p).sub(head), out);
  };
}

/** Шея сливается с черепом и уходит под ворот; низ едет за грудью, верх — за головой. */
export function neck(b: Body, look: Look, r: number, skullField: Field, flare = 1.35): void {
  const f = b.f, pr = new Profile([{ y: f.neck - 0.075, rx: r * flare * 1.15, zf: r * flare }, { y: f.neck - 0.03, rx: r * flare * 0.92, zf: r * 1.08 }, { y: f.neck + 0.01, rx: r, zf: r, z: 0.004 }, { y: f.head + 0.03, rx: r * 1.02, zf: r, z: 0.006 }, { y: f.head + 0.09, rx: r * 1.02, zf: r * 0.9, z: 0.01 }]);
  const own: Field = join(0.03, column(pr), skullField), g = settle(panel(pr, [f.neck - 0.065, f.neck - 0.025, f.neck + 0.01, f.neck + 0.04, f.head + 0.02], { seg: 14, from: -Math.PI / 2 }), { field: own });
  b.s.add(g, look, { bone: 'neck', placed: true, weigh: (p) => { const u = smooth(f.neck - 0.05, f.neck + 0.01, p.y), w = smooth(f.neck + 0.015, f.head + 0.01, p.y); return ['chest', 1 - u, 'neck', u * (1 - w), 'head', u * w]; } });
  b.s.solid(column(pr), new THREE.Box3(new THREE.Vector3(-0.14, f.neck - 0.07, -0.14), new THREE.Vector3(0.14, f.head + 0.06, 0.14)));
}

const earField = join(0.006, carve(blob([0, 0, 0], [0.019, 0.047, 0.033]), blob([0.02, 0.003, -0.004], [0.014, 0.031, 0.02]), 0.008), blob([0.005, -0.036, -0.006], [0.0115, 0.0145, 0.013]), blob([0.012, -0.002, -0.021], [0.006, 0.011, 0.007]), bone([0.011, 0.012, 0.012], [0.0105, -0.016, 0.014], 0.0042));
let earGrid: THREE.BufferGeometry | null = null;
export function ears(b: Body, x: number, y: number, z: number, look: Look, k = 1, inner = '#d8705c'): void {
  const w = b.s.world('head'), base = new THREE.Color(look.color as string), red = new THREE.Color(inner), q = new THREE.Vector3();
  earGrid ??= settle(new THREE.SphereGeometry(1, 11, 7).scale(0.019, 0.047, 0.033), { field: earField, deep: 0.06 });
  for (const side of SIDES) {
    const at: P3 = [side * x, y, z];
    b.s.add(earGrid, { ...look, color: (p, out) => { q.copy(p).sub(w); const d = Math.hypot(q.y - y - 0.004 * k, (q.z - z + 0.004) * 1.4) / k; out.copy(base).lerp(red, 0.62 * smooth(0.03, 0.008, d) + 0.25 * smooth(0.03, 0.05, d)); } }, { bone: 'head', at, rot: [-0.12, side * -0.42, side * -0.1], scale: [side * k, k, k] });
  }
}
