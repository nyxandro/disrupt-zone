/**
 * Форма кисти: пальцы — гладкие трубки с суставами и подушечками, ладонь — поверхность гладко слитых мышц и костей.
 * Всё сшито в одну сетку без швов: пальцы вырастают из ладони, большой палец — из её края, запястье уходит в предплечье.
 */
import * as THREE from 'three';
import { ArmBuilder, SKIN } from './builder';

type V3 = readonly [number, number, number];
export interface DigitPlan {
  /** Сустав у ладони в системе кисти: тыл, поперёк, вдоль. */
  at: V3; r: number; len: V3; lean: number;
  /** Из какой четвёрки позы берёт сгиб: 0 указательный … 3 мизинец, 4 — лишний палец робота. */
  pose: number;
  thumb?: boolean;
}
export interface HandPlan {
  /** Пальцы от указательного к мизинцу, последним — большой. */
  digits: DigitPlan[];
  /** Где начинается свободный палец, метры от сустава. */
  web: number;
  /** Множители толщины ладони, выраженности костяшек и косточек. */
  thick: number; bony: number;
  /** Полутолщина и полуширина запястья. */
  wrist: readonly [number, number];
  /** Профиль пальца: человеческий, литой глиняный или плавник. */
  shape: 'flesh' | 'clay' | 'fin';
}

export const BONE = { upper: 0, fore: 1, wrist: 2, hand: 3, elbow: 4, digit: 5, per: 6 } as const;
/** Кости пальца i: полусустав и фаланга, трижды. */
export const boneOf = (digit: number, phalanx: number, half = false) => BONE.digit + digit * BONE.per + phalanx * 2 + (half ? 0 : 1);

/** Текстура руки: 2048×1024, 3200 точек на метр. Слева тыл и ладонь, под ними большой палец; справа — рукав. */
export const TEX = { w: 2048, h: 1024, ppm: 3200, palm: 384, thumbY: 832, cx: 192, top: 144 } as const;

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
/** Плавная кривая по ключам [место, значение]. */
export function curve(keys: readonly (readonly [number, number])[]) {
  return (q: number) => {
    let i = 0; while (i < keys.length - 2 && q > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], t = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0])));
    const m0 = i ? (b[1] - keys[i - 1][1]) / (b[0] - keys[i - 1][0]) : 0, m1 = i < keys.length - 2 ? (keys[i + 2][1] - a[1]) / (keys[i + 2][0] - a[0]) : 0;
    const h = b[0] - a[0], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m1;
  };
}
/** [ширина, тыл, подушечка] в долях радиуса; место — номер сустава, 3 — кончик. */
const PROFILES = {
  finger: { w: curve([[0, 1.02], [0.5, 0.97], [0.8, 0.98], [1, 1.05], [1.22, 0.95], [1.5, 0.9], [1.8, 0.93], [2, 0.98], [2.25, 0.92], [2.6, 0.93], [3, 0.84]]),
    d: curve([[0, 1.02], [0.3, 0.92], [0.65, 0.86], [1, 1.02], [1.25, 0.86], [1.6, 0.79], [2, 0.88], [2.3, 0.78], [3, 0.6]]),
    p: curve([[0, 1.0], [0.35, 1.06], [0.65, 1.12], [1, 0.9], [1.45, 1.03], [1.75, 0.98], [2, 0.84], [2.5, 1.02], [3, 0.88]]) },
  thumb: { w: curve([[0, 1.2], [0.5, 1.2], [1, 1.1], [1.4, 0.97], [1.7, 0.98], [2, 1.08], [2.35, 1.1], [2.7, 1.06], [3, 0.9]]),
    d: curve([[0, 1.15], [0.6, 1.08], [1, 1.08], [1.45, 0.88], [2, 0.98], [2.3, 0.8], [3, 0.6]]),
    p: curve([[0, 1.3], [0.6, 1.3], [1, 1.12], [1.5, 1.04], [2, 0.92], [2.5, 1.06], [3, 0.88]]) },
  clay: { w: curve([[0, 1.05], [0.85, 1.08], [0.97, 0.9], [1.03, 0.9], [1.15, 1.06], [1.85, 1.02], [1.97, 0.86], [2.03, 0.86], [2.15, 1.03], [2.6, 1.05], [3, 0.95]]),
    d: curve([[0, 1.0], [0.85, 0.98], [0.97, 0.84], [1.03, 0.84], [1.15, 0.98], [1.85, 0.94], [1.97, 0.8], [2.03, 0.8], [2.15, 0.96], [3, 0.88]]),
    p: curve([[0, 1.05], [0.85, 1.06], [0.97, 0.86], [1.03, 0.86], [1.15, 1.04], [1.85, 1.0], [1.97, 0.82], [2.03, 0.82], [2.15, 1.02], [3, 0.95]]) },
  fin: { w: curve([[0, 1.04], [1, 1.08], [2, 1.04], [2.6, 0.92], [3, 0.7]]), d: curve([[0, 0.95], [1, 0.78], [2, 0.66], [3, 0.5]]), p: curve([[0, 0.95], [1, 0.82], [2, 0.7], [3, 0.5]]) },
};

const pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
const SEG = 12;

/** Палец в позе привязки: ось, тыл и поперечник. */
export class Digit {
  readonly o: THREE.Vector3; readonly A: THREE.Vector3; readonly D: THREE.Vector3; readonly W: THREE.Vector3;
  readonly L: number; readonly J: V3;
  private prof: (typeof PROFILES)['finger']; private cap: number;
  constructor(readonly plan: DigitPlan, readonly index: number, shape: HandPlan['shape']) {
    this.o = new THREE.Vector3(...plan.at);
    if (plan.thumb) {
      this.A = new THREE.Vector3(-0.3, 0.66, -0.69).normalize();
      this.D = new THREE.Vector3(0.52, 0.72, 0.46); this.D.addScaledVector(this.A, -this.D.dot(this.A)).normalize();
    } else { this.A = new THREE.Vector3(0, Math.sin(plan.lean), -Math.cos(plan.lean)); this.D = new THREE.Vector3(1, 0, 0); }
    this.W = new THREE.Vector3().crossVectors(this.D, this.A);
    const [a, b, c] = plan.len; this.L = a + b + c; this.J = [0, a, a + b];
    this.prof = shape === 'clay' ? PROFILES.clay : shape === 'fin' ? PROFILES.fin : plan.thumb ? PROFILES.thumb : PROFILES.finger;
    this.cap = plan.r * (shape === 'fin' ? 1.5 : 1.05);
  }
  /** Номер сустава с дробью по расстоянию вдоль пальца. */
  q(t: number) { const [a, b, c] = this.plan.len; return t < a ? t / a : t < a + b ? 1 + (t - a) / b : 2 + (t - a - b) / c; }
  t(q: number) { const [a, b, c] = this.plan.len; return q < 1 ? q * a : q < 2 ? a + (q - 1) * b : a + b + (q - 2) * c; }
  /** Полуразмеры сечения: ширина, тыл, подушечка. */
  size(t: number): [number, number, number] {
    const q = Math.max(0, Math.min(3, this.q(t))), r = this.plan.r, k = Math.min(1, Math.max(0, (t - (this.L - this.cap)) / this.cap)), e = Math.sqrt(1 - k * k), full = (1 - k ** 2.7) ** 0.38;
    return [this.prof.w(q) * r * (e + full) / 2, this.prof.d(q) * r * full, this.prof.p(q) * r * e];
  }
  at(t: number, w: number, d: number, out = new THREE.Vector3()) { return out.copy(this.o).addScaledVector(this.A, t).addScaledVector(this.W, w).addScaledVector(this.D, d); }
  /** Точка сечения: k = 0 — сторона большого пальца, четверть круга — тыл. */
  ring(t: number, k: number, out = new THREE.Vector3()) {
    const a = (k / SEG) * Math.PI * 2, [w, d, p] = this.size(t), c = Math.cos(a), s = Math.sin(a);
    // Кончик чуть смотрит вниз: подушечка мягче ногтя.
    const drop = Math.max(0, t - (this.L - this.cap)) * -0.16;
    return this.at(t, w * pw(c, 0.9), (s > 0 ? d : p) * pw(s, 0.9) + drop, out);
  }
  local(p: THREE.Vector3): V3 { const x = p.x - this.o.x, y = p.y - this.o.y, z = p.z - this.o.z, d = (v: THREE.Vector3) => x * v.x + y * v.y + z * v.z; return [d(this.A), d(this.W), d(this.D)]; }
  /** Примерное расстояние до пальца на куске [from, to]. */
  dist(p: THREE.Vector3, from: number, to: number) {
    const [t, w, d] = this.local(p), c = Math.max(from, Math.min(to, t)), [a, up, dn] = this.size(c), b = d > 0 ? up : dn, r = (a + b) / 2;
    return Math.hypot((w * r) / a, (d * r) / b, t - c) - r;
  }
  /** Веса костей вдоль пальца: сустав гнётся в два приёма через полусустав, поэтому не сплющивается. */
  chain(t: number, parent: number = BONE.hand): number[] {
    const h = this.plan.thumb ? [0.016, 0.0115, 0.009] : [0.0125, 0.0088, 0.0075];
    for (let j = 0; j < 3; j++) {
      const prev = j ? boneOf(this.index, j - 1) : parent, half = boneOf(this.index, j, true), at = this.J[j];
      if (t < at - h[j]) return [prev, 1];
      if (t < at) { const u = smooth(at - h[j], at, t); return [prev, 1 - u, half, u]; }
      if (t < at + h[j]) { const u = smooth(at, at + h[j], t); return [half, 1 - u, boneOf(this.index, j), u]; }
    }
    return [boneOf(this.index, 2), 1];
  }
  /** Место на текстуре руки, точки. */
  px(t: number, w: number): [number, number] {
    if (this.plan.thumb) return [18 + t * TEX.ppm, TEX.thumbY + 96 - w * TEX.ppm];
    const y = this.o.y + this.A.y * t + this.W.y * w, z = this.o.z + this.A.z * t + this.W.z * w;
    return planar(y, z);
  }
}
export const planar = (y: number, z: number): [number, number] => [TEX.cx + y * TEX.ppm, TEX.top - z * TEX.ppm];
export const digitsOf = (h: HandPlan) => h.digits.map((d, i) => new Digit(d, i, h.shape));

const smin = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Расстояние до поверхности ладони с основаниями пальцев. */
export function palmField(h: HandPlan, digits: Digit[]) {
  const fingers = digits.filter((d) => !d.plan.thumb), thumb = digits.find((d) => d.plan.thumb)!, n = fingers.length, T = h.thick;
  const cone = (p: THREE.Vector3, a: V3, b: V3, ra: number, rb: number) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p.x - a[0], py = p.y - a[1], pz = p.z - a[2];
    const k = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
    return Math.hypot(px - bx * k, py - by * k, pz - bz * k) - mixN(ra, rb, k);
  };
  const egg = (p: THREE.Vector3, c: V3, r: V3) => { const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], l = Math.hypot(x, y, z); return l < 1e-4 ? -Math.min(...r) : ((l - 1) * l) / Math.hypot(x / r[0], y / r[1], z / r[2]); };
  const edge = fingers[0].plan.at[1], far = fingers[n - 1].plan.at[1], front = fingers[0].plan.at[2], [wt, ww] = h.wrist;
  const bones = fingers.map((f) => { const [x, y, z] = f.plan.at; return { a: [0.0005, y * 0.55, -0.01] as V3, b: [x - 0.0004, y, z] as V3, r: f.plan.r }; });
  // Межкостная мякоть: между соседними косточками ладонь тоньше, но никогда не насквозь
  const core = bones.slice(1).map((b, i) => { const a = bones[i], m = (u: V3, v: V3, k: number): V3 => [0, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2 + k]; return { a: m(a.a, b.a, 0), b: m(a.b, b.b, -0.004) }; });
  return (p: THREE.Vector3, withThumb = true) => {
    let d = 1;
    for (const b of bones) d = smin(d, cone(p, b.a, b.b, 0.0118 * T, b.r * (0.94 + 0.08 * h.bony)), 0.0105);
    // Мякоть под пальцами, бугор мизинца, тело ладони и запястье
    d = smin(d, cone(p, [-0.0062 * T, far + 0.002, front + 0.015], [-0.0062 * T, edge - 0.003, front + 0.011], 0.0098 * T, 0.0105 * T), 0.012);
    d = smin(d, egg(p, [-0.0065 * T, far * 0.78, front * 0.46], [0.0125 * T, 0.0155, 0.036]), 0.012);
    d = smin(d, egg(p, [-0.001, (edge + far) * 0.5, front * 0.5], [0.0112 * T, (edge - far) * 0.52, 0.05]), 0.01);
    const z = p.z, cl = Math.max(-0.008, z), wr = Math.hypot(p.x / wt, p.y / ww), rm = (wt + ww) / 2;
    d = smin(d, Math.hypot(wr * rm, z - cl) - rm * (1 + 0.04 * smooth(0, 0.05, z)), 0.02);
    // Ямка ладони
    const dip = Math.hypot(p.x + 0.041 * T, (p.y - 0.001) * 0.72, (p.z - front * 0.54) * 0.62) - 0.0275;
    { const k = 0.01, q = Math.max(0, k - Math.abs(-dip - d)) / k; d = Math.max(d, -dip) + q * q * k * 0.25; }
    for (const c of core) d = smin(d, cone(p, c.a, c.b, 0.0082 * T, 0.0078 * T), 0.008);
    for (const f of fingers) d = smin(d, f.dist(p, -0.004, f.plan.len[0] * 0.8), 0.0045);
    if (withThumb) {
      d = smin(d, egg(p, [-0.0085 * T, thumb.plan.at[1] - 0.007, thumb.plan.at[2] - 0.014], [0.0115 * T, 0.0165, 0.03]), 0.012);
      d = smin(d, thumb.dist(p, 0.002, thumb.plan.len[0]), 0.013);
    }
    return d;
  };
}

const T0 = new THREE.Vector3();
type Field = (p: THREE.Vector3) => number;
/** Направление от поверхности; d0 — уже известное расстояние в самой точке. */
const gradient = (f: Field, p: THREE.Vector3, out: THREE.Vector3, d0 = f(p)) => {
  const e = 3e-4; T0.copy(p);
  T0.x = p.x + e; out.x = f(T0) - d0; T0.x = p.x;
  T0.y = p.y + e; out.y = f(T0) - d0; T0.y = p.y;
  T0.z = p.z + e; out.z = f(T0) - d0;
  return out.normalize();
};

export interface HandBuild { digits: Digit[]; field: Field; /** Номер первой вершины последнего кольца запястья и сколько их. */ cuff: { from: number; n: number; z: number; v0: number; tri0: number } }

/** Готовые кисти: правая и левая одного героя отличаются только зеркалом, второй раз не считаем. */
const made = new WeakMap<HandPlan, { b: ArmBuilder; hb: HandBuild }>();
/** Строит кисть до запястья z = end включительно. Возвращает последнее кольцо, чтобы к нему пришить предплечье. Вызывать первой. */
export function buildHand(b: ArmBuilder, h: HandPlan): HandBuild {
  let m = made.get(h); if (!m) { const own = new ArmBuilder(1); made.set(h, m = { b: own, hb: sculpt(own, h, 0.044) }); }
  b.copy(m.b); return m.hb;
}
function sculpt(b: ArmBuilder, h: HandPlan, end: number): HandBuild {
  const digits = digitsOf(h), fingers = digits.filter((d) => !d.plan.thumb), thumb = digits.find((d) => d.plan.thumb)!, n = fingers.length;
  const full = palmField(h, digits), field: Field = (p) => full(p);
  const v0 = b.count, tri0 = b.triangles;
  const pts: THREE.Vector3[] = [], own: number[] = [];
  const p = new THREE.Vector3(), g = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const project = (q: THREE.Vector3, steps = 4) => { for (let i = 0; i < steps; i++) { const d = field(q); if (Math.abs(d) < 1e-6) break; gradient(field, q, g, d); q.addScaledVector(g, -d * 0.9); } return q; };
  /** Влияние большого пальца на ладонь рядом с ним. */
  const thumbPull = (q: THREE.Vector3) => { const [t, w, d] = thumb.local(q); return smooth(0.03, 0.0135, Math.hypot(w, d)) * smooth(-0.004, 0.014, t); };
  const blend = (a: number[], c: number[], k: number) => { const m = new Map<number, number>(); for (let i = 0; i < a.length; i += 2) m.set(a[i], (m.get(a[i]) ?? 0) + a[i + 1] * (1 - k)); for (let i = 0; i < c.length; i += 2) m.set(c[i], (m.get(c[i]) ?? 0) + c[i + 1] * k); return [...m].filter((e) => e[1] > 0.004).sort((x, y) => y[1] - x[1]).slice(0, 4).flat(); };
  const wristW = (z: number) => { const k = 1 - smooth(-0.012, 0.026, z); return k > 0.995 ? [BONE.hand, 1] : k < 0.005 ? [BONE.fore, 1] : k > 0.5 ? [BONE.hand, k * 2 - 1, BONE.wrist, 2 - k * 2] : [BONE.wrist, k * 2, BONE.fore, 1 - k * 2]; };
  const main = (q: THREE.Vector3, bones: number[]) => { const [x, y] = planar(q.y, q.z); pts.push(q.clone()); own.push(0); return b.vertex(q, Y, 1, x / TEX.w, y / TEX.h, SKIN, bones); };
  const palmV = (q: THREE.Vector3, f: Digit) => { const t = f.local(q)[0]; let w = t > -0.02 ? f.chain(t) : wristW(q.z); const k = thumbPull(q); if (k > 0.004) w = blend(w, thumb.chain(thumb.local(q)[0]), k); return main(q, w); };
  const tris = (a: number, c: number, d: number, out: THREE.Vector3) => { // обход выбираем по направлению наружу
    const P0 = pts[a - v0], P1 = pts[c - v0], P2 = pts[d - v0], nx = T0.subVectors(P1, P0).cross(g.subVectors(P2, P0));
    nx.dot(out) >= 0 ? b.idx.push(a, c, d) : b.idx.push(a, d, c);
  };
  const G = new THREE.Vector3(), mid = new THREE.Vector3();
  const tri = (a: number, c: number, d: number) => { mid.copy(pts[a - v0]).add(pts[c - v0]).add(pts[d - v0]).multiplyScalar(1 / 3); gradient(field, mid, G); const o = G.clone(); tris(a, c, d, o); };
  const quad = (a: number, c: number, d: number, e: number, out?: THREE.Vector3) => { // режем по короткой диагонали
    const f = out ? (x: number, y: number, z: number) => tris(x, y, z, out) : tri;
    pts[a - v0].distanceToSquared(pts[d - v0]) <= pts[c - v0].distanceToSquared(pts[e - v0]) ? (f(a, c, d), f(a, d, e)) : (f(a, c, e), f(c, d, e)); };

  // ── Трубки пальцев. rings[палец][кольцо][k]
  const flesh = h.shape === 'flesh', webQ = (f: Digit) => f.q(h.web);
  const QS = flesh ? [0.62, 0.84, 0.93, 1, 1.07, 1.2, 1.52, 1.86, 2, 2.1, 2.5] : h.shape === 'clay' ? [0.65, 0.84, 0.93, 0.98, 1.02, 1.07, 1.17, 1.5, 1.83, 1.93, 1.98, 2.02, 2.07, 2.18, 2.5] : [0.7, 0.88, 1, 1.12, 1.4, 1.75, 1.9, 2, 2.1, 2.3, 2.6];
  const CAP = [0.35, 0.68, 0.9];
  const tube = (f: Digit, first: number[], qs: number[], put: (t: number, k: number) => number) => {
    let prev = first; const outTri = (a: number, c: number, d: number) => { mid.copy(pts[a - v0]).add(pts[c - v0]).add(pts[d - v0]).multiplyScalar(1 / 3); const [t] = f.local(mid); f.at(Math.min(t, f.L - f.plan.r), 0, 0, G); const o = mid.clone().sub(G); tris(a, c, d, o); };
    const cap = f.L - f.plan.r * (h.shape === 'fin' ? 1.5 : 1.05), ts = [...qs.map((q) => f.t(q)).filter((t) => t < cap - 0.0015), cap, ...CAP.map((k) => cap + (f.L - cap) * k)];
    for (const t of ts) {
      const cur = Array.from({ length: SEG }, (_, k) => put(t, k));
      for (let k = 0; k < SEG; k++) { const j = (k + 1) % SEG; outTri(prev[k], cur[k], cur[j]); outTri(prev[k], cur[j], prev[j]); }
      prev = cur;
    }
    const tip = put(f.L, 3);
    for (let k = 0; k < SEG; k++) outTri(prev[k], tip, prev[(k + 1) % SEG]);
  };
  const fingerV = (f: Digit, t: number, k: number) => { f.ring(t, k, p); if (t < f.L * 0.99 || k !== 3) { /* обычная точка */ } else f.at(f.L, 0, f.plan.r * -0.1, p); return main(p, f.chain(t)); };
  const base: number[][] = [];
  fingers.forEach((f, i) => {
    const ring: number[] = [];
    for (let k = 0; k < SEG; k++) {
      if (k === 0 && i > 0) { ring.push(base[i - 1][6]); continue; }
      const a = (k / SEG) * Math.PI * 2, t = h.web - Math.max(0, Math.sin(a)) * 0.0035;
      f.ring(t, k, p);
      if (k === 6 && i < n - 1) { const q = fingers[i + 1].ring(h.web, 0, new THREE.Vector3()); p.add(q).multiplyScalar(0.5).addScaledVector(f.A, -0.0035); p.x -= 0.001; }
      ring.push(main(p, f.chain(t)));
    }
    base.push(ring);
  });
  fingers.forEach((f, i) => tube(f, base[i], QS.filter((q) => q > webQ(f) + 0.1), (t, k) => fingerV(f, t, k)));

  // ── Ладонь: столбцы продолжают кольца пальцев, строки идут к запястью
  const cols: { f: number; k: number }[] = [{ f: 0, k: 0 }];
  for (let i = 0; i < n; i++) for (let k = 1; k <= 5; k++) cols.push({ f: i, k });
  cols.push({ f: n - 1, k: 6 });
  for (let i = n - 1; i >= 0; i--) for (let k = 7; k <= 11; k++) cols.push({ f: i, k });
  const NC = cols.length, fan = (f: number, k: number) => (f === 0 && (k <= 2 || k >= 10)) || (f === n - 1 && k >= 4 && k <= 8);
  const rowT = [0.0085, 0, -0.0095, -0.023], front = fingers[0].plan.at[2], rowZ = [front * 0.56, front * 0.38, front * 0.19, 0.002];
  const grid: number[][] = [cols.map((c) => base[c.f][c.k])];
  /** Куда смотрит поверхность в столбце: тыл, ладонь или веер на ребре. */
  const facing = (c: { f: number; k: number }, out: THREE.Vector3) => { const a = (c.k / SEG) * Math.PI * 2; return fan(c.f, c.k) ? out.set(Math.sin(a) * 1.15, Math.cos(a), 0).normalize() : out.set(c.k < 6 ? 1 : -1, 0, 0); };
  const place = (c: { f: number; k: number }, z: number, soft: boolean) => {
    const f = fingers[c.f], k = 1 - smooth(front * 0.85, 0, z), s = mixN(h.wrist[1] / (Math.abs(fingers[0].plan.at[1]) + 0.012) * 0.96, 1, k), D = facing(c, new THREE.Vector3());
    const axis = (o: Digit) => (o.plan.at[1] + Math.sin(o.plan.lean) * Math.max(-0.012, Math.min(h.web, o.plan.at[2] - z))) * (0.9 + 0.1 * k);
    // Столбцы соседних пальцев не должны обгонять друг друга: до середины просвета и не дальше
    const mid = axis(f), off = f.ring(h.web, c.k, p).y - f.at(h.web, 0, 0, p).y, next = fingers[c.f + (off > 0 ? -1 : 1)], cos = Math.abs(Math.cos((c.k / SEG) * Math.PI * 2));
    const row = next ? Math.sign(off) * Math.min(Math.abs(off), Math.abs(axis(next) - mid) * 0.5 * cos) : off, y = (fan(c.f, c.k) ? mid : mid + row) * s;
    p.set(-0.001, y, z);
    for (let i = 0; i < 40; i++) { const d = soft ? full(p, false) : field(p); p.addScaledVector(D, -d * 0.85); if (Math.abs(d) < 2e-6) break; }
    return p;
  };
  const HOLE = { c0: NC - 2, c1: 1, r0: 4, r1: 7 }; // дыра под большой палец: три столбца на три строки
  for (let r = 0; r < rowT.length + rowZ.length; r++) grid.push(cols.map((c, ci) => { if (r + 1 > HOLE.r0 && r + 1 < HOLE.r1 && (ci === 0 || ci === NC - 1)) return -1; const f = fingers[c.f], z = r < rowT.length ? f.plan.at[2] - rowT[r] : rowZ[r - rowT.length]; place(c, z, false); return palmV(p, f); }));
  const inHole = (r: number, c: number) => r >= HOLE.r0 && r < HOLE.r1 && (c >= HOLE.c0 || c < HOLE.c1);
  for (let r = 0; r + 1 < grid.length; r++) for (let c = 0; c < NC; c++) { if (inHole(r, c)) continue; const e = (c + 1) % NC; quad(grid[r][c], grid[r][e], grid[r + 1][e], grid[r + 1][c], facing(cols[c], new THREE.Vector3()).add(facing(cols[e], new THREE.Vector3()))); }
  for (let i = 0; i + 1 < n; i++) { const w = base[i][6]; tri(base[i][5], w, base[i + 1][1]); tri(base[i][7], base[i + 1][11], w); }

  // ── Большой палец: край дыры → переходное кольцо → трубка со своей раскладкой
  const cl = [HOLE.c0, HOLE.c0 + 1, 0, HOLE.c1], loop: number[] = [];
  for (let i = 0; i < 3; i++) loop.push(grid[HOLE.r0][cl[i]]);
  for (let r = HOLE.r0; r < HOLE.r1; r++) loop.push(grid[r][cl[3]]);
  for (let i = 3; i > 0; i--) loop.push(grid[HOLE.r1][cl[i]]);
  for (let r = HOLE.r1; r > HOLE.r0; r--) loop.push(grid[r][cl[0]]);
  const t0 = thumb.t(flesh ? 0.74 : 0.7), root = Array.from({ length: SEG }, (_, k) => project(thumb.ring(t0, k)));
  let best = Infinity, shift = 0, turn = 1;
  for (const d of [1, -1]) for (let s = 0; s < SEG; s++) { let sum = 0; for (let k = 0; k < SEG; k++) sum += pts[loop[k] - v0].distanceTo(root[(((s + d * k) % SEG) + SEG) % SEG]); if (sum < best) { best = sum; shift = s; turn = d; } }
  const order = loop.map((_, k) => (((shift + turn * k) % SEG) + SEG) % SEG);
  const thumbBones = (q: THREE.Vector3) => blend([BONE.hand, 1], thumb.chain(thumb.local(q)[0]), Math.max(0.0, thumbPull(q)));
  const rows = [0.36, 0.74].map((k) => loop.map((v, i) => { p.copy(pts[v - v0]).lerp(root[order[i]], k); project(p); return main(p, thumbBones(p)); }));
  const seam = loop.map((_, i) => main(root[order[i]], thumbBones(root[order[i]])));
  let ringA = loop;
  for (const ringB of [...rows, seam]) { for (let k = 0; k < SEG; k++) { const j = (k + 1) % SEG; quad(ringA[k], ringA[j], ringB[j], ringB[k]); } ringA = ringB; }
  const thumbV = (t: number, k: number, at?: THREE.Vector3) => {
    if (at) p.copy(at); else if (t > thumb.L * 0.99 && k === 3) thumb.at(thumb.L, 0, thumb.plan.r * -0.1, p); else { thumb.ring(t, k, p); if (thumb.q(t) < 1.1) project(p, 2); }
    const [tt, w] = thumb.local(p), [x, y] = thumb.px(tt, w); pts.push(p.clone()); own.push(1);
    return b.vertex(p, thumb.A, 1, x / TEX.w, y / TEX.h, SKIN, at ? thumbBones(p) : thumb.chain(tt));
  };
  const firstT = Array.from({ length: SEG }, (_, k) => thumbV(t0, k, root[k]));
  tube(thumb, firstT, (flesh ? [0.88, 1, 1.12, 1.34, 1.65, 1.86, 1.95, 2.03, 2.14, 2.5] : QS.filter((q) => q > 0.8)), (t, k) => thumbV(t, k));

  // ── Запястье: столбцов вдвое меньше, дальше ровная труба до конца
  let last = grid[grid.length - 1];
  const half = NC / 2, zs = [0.016, 0.031, end]; let cuffFrom = 0;
  zs.forEach((z, i) => {
    const from = b.count;
    const ring = Array.from({ length: half }, (_, k) => { const c = cols[(k * 2) % NC]; place(c, z, true); return main(p, wristW(z)); });
    for (let k = 0; k < half; k++) {
      const j = (k + 1) % half;
      if (i) quad(last[k], last[j], ring[j], ring[k]); else { const a = last[k * 2], m = last[k * 2 + 1], c = last[(k * 2 + 2) % NC]; tri(a, m, ring[k]); tri(m, ring[j], ring[k]); tri(m, c, ring[j]); }
    }
    last = ring; cuffFrom = from;
  });

  // ── Разгладить место, где большой палец вырастает из ладони
  relax(b, v0, tri0, pts, own, project, thumb);
  orient(b, tri0);
  b.smooth(v0, tri0);
  for (let i = v0; i < b.count; i++) {
    const k = i * 3, N = g.set(b.nor[k], b.nor[k + 1], b.nor[k + 2]);
    b.surf[k + 2] = own[i - v0] ? N.dot(thumb.D) : N.x;
    b.tan[i * 4 + 3] = handed(b, i, own[i - v0] ? thumb : null);
    // Затенение в складках: насколько близко соседние формы вокруг точки
    let occ = 0; p.copy(pts[i - v0]);
    for (const s of [0.004, 0.009, 0.016]) { T0.copy(p).addScaledVector(N, s); const q = T0.clone(); let d = field(q); for (const f of digits) d = Math.min(d, f.dist(q, 0, f.L - f.plan.r)); occ += Math.max(0, 0.66 * s - d) / s * (0.02 / (s + 0.012)); }
    b.surf[k + 1] = Math.max(0.42, 1 - occ * 0.5);
  }
  return { digits, field, cuff: { from: cuffFrom, n: half, z: end, v0, tri0 } };
}
/** Согласовать обход граней по соседству: направление «наружу» по одной грани угадывается не всегда, а по всей поверхности — всегда. */
function orient(b: ArmBuilder, tri0: number) {
  const ids = new Map<string, number>(), id = (i: number) => { const k = `${Math.round(b.pos[i * 3] * 1e6)},${Math.round(b.pos[i * 3 + 1] * 1e6)},${Math.round(b.pos[i * 3 + 2] * 1e6)}`; let n = ids.get(k); if (n === undefined) ids.set(k, n = ids.size); return n; };
  const n = b.triangles - tri0, v = new Int32Array(n * 3); for (let i = 0; i < n * 3; i++) v[i] = id(b.idx[tri0 * 3 + i]);
  const edges = new Map<number, number[]>(), key = (a: number, c: number) => (a < c ? a * 65536 + c : c * 65536 + a);
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const e = key(v[t * 3 + k], v[t * 3 + (k + 1) % 3]), l = edges.get(e); l ? l.push(t) : edges.set(e, [t]); }
  const flip = new Int8Array(n), seen = new Uint8Array(n), queue = [0]; seen[0] = 1;
  const forward = (t: number, a: number, c: number) => { for (let k = 0; k < 3; k++) if (v[t * 3 + k] === a && v[t * 3 + (k + 1) % 3] === c) return true; return false; };
  for (let q = 0; q < queue.length; q++) { const t = queue[q]; for (let k = 0; k < 3; k++) { const a = v[t * 3 + k], c = v[t * 3 + (k + 1) % 3]; for (const o of edges.get(key(a, c))!) if (!seen[o]) { seen[o] = 1; flip[o] = forward(o, a, c) ? 1 - flip[t] : flip[t]; queue.push(o); } } }
  // Объём со знаком решает, не вывернута ли вся перчатка наизнанку
  let vol = 0; const P = (i: number, k: number) => b.pos[b.idx[i] * 3 + k];
  for (let t = 0; t < n; t++) { const i = (tri0 + t) * 3, s = flip[t] ? -1 : 1; vol += s * (P(i, 0) * (P(i + 1, 1) * P(i + 2, 2) - P(i + 1, 2) * P(i + 2, 1)) - P(i, 1) * (P(i + 1, 0) * P(i + 2, 2) - P(i + 1, 2) * P(i + 2, 0)) + P(i, 2) * (P(i + 1, 0) * P(i + 2, 1) - P(i + 1, 1) * P(i + 2, 0))); }
  for (let t = 0; t < n; t++) if ((flip[t] === 1) !== vol < 0) { const i = (tri0 + t) * 3, c = b.idx[i + 1]; b.idx[i + 1] = b.idx[i + 2]; b.idx[i + 2] = c; }
}
/** Вторая ось раскладки должна смотреть туда, куда растёт v: к кончикам пальцев или поперёк большого. */
function handed(b: ArmBuilder, i: number, thumb: Digit | null): number {
  const N = new THREE.Vector3(b.nor[i * 3], b.nor[i * 3 + 1], b.nor[i * 3 + 2]), T = new THREE.Vector3(b.tan[i * 4], b.tan[i * 4 + 1], b.tan[i * 4 + 2]);
  const B = N.cross(T); return (thumb ? -B.dot(thumb.W) : -B.z) >= 0 ? 1 : -1;
}
/** Где разглаживать: вокруг корня большого пальца, на ладони и на первых кольцах самого пальца. */
const relaxMask = (q: THREE.Vector3, thumb: Digit) => { const [t, w, d] = thumb.local(q), J = thumb.J[1]; return smooth(0.036, 0.018, Math.hypot(w, d)) * smooth(-0.012, 0.004, t) * smooth(J * 1.12, J * 0.92, t); };
function relax(b: ArmBuilder, v0: number, tri0: number, pts: THREE.Vector3[], own: number[], project: (q: THREE.Vector3, n?: number) => THREE.Vector3, thumb: Digit) {
  // Двойники на границе раскладок двигаются вместе: соседи считаются по местам, а не по вершинам
  const ids = new Map<string, number>(), gid = pts.map((q) => { const k = `${Math.round(q.x * 1e6)},${Math.round(q.y * 1e6)},${Math.round(q.z * 1e6)}`; let n = ids.get(k); if (n === undefined) ids.set(k, n = ids.size); return n; });
  const at: THREE.Vector3[] = [], near: Set<number>[] = Array.from({ length: ids.size }, () => new Set()); gid.forEach((g, i) => (at[g] = pts[i].clone()));
  for (let i = tri0 * 3; i < b.idx.length; i += 3) for (let k = 0; k < 3; k++) { const g = gid[b.idx[i + k] - v0]; near[g].add(gid[b.idx[i + (k + 1) % 3] - v0]).add(gid[b.idx[i + (k + 2) % 3] - v0]); }
  const avg = new THREE.Vector3(), hot = at.map((q) => relaxMask(q, thumb)).map((m, g) => [g, m] as const).filter((e) => e[1] > 0.02);
  for (let step = 0; step < 7; step++) for (const [g, m] of hot) { avg.set(0, 0, 0); for (const j of near[g]) avg.add(at[j]); at[g].lerp(avg.multiplyScalar(1 / near[g].size), 0.5 * m); project(at[g], 2); }
  const moved = new Set(hot.map((e) => e[0]));
  pts.forEach((q, i) => {
    if (!moved.has(gid[i])) return; q.copy(at[gid[i]]); const k = v0 + i; b.pos[k * 3] = q.x; b.pos[k * 3 + 1] = q.y; b.pos[k * 3 + 2] = q.z;
    const [t, w] = thumb.local(q), [x, y] = own[i] ? thumb.px(t, w) : planar(q.y, q.z); b.uv[k * 2] = x / TEX.w; b.uv[k * 2 + 1] = y / TEX.h;
  });
}
