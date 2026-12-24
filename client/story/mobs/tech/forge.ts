/**
 * Кузница мобов: много мелких деталей — один меш. Цвет, блеск и свечение лежат в вершинах, картинки — в атласе мобов.
 * Своя, а не оружейная: мобов видно издали и сразу десятками, поэтому вершина здесь вдвое легче, а формы — грубее.
 */
import * as THREE from 'three';
import { BLANK, techRect, type TechCell } from './atlas';

/** Режимы свечения детали: сдвиг задаёт режим, остаток — силу. Просто число до 10 — своё ровное свечение. */
export const GLOW = {
  /** Огонёк: цвет берётся из материала (красный глаз зеленеет у союзника). */
  accent: 20,
  /** Панцирь жука: переливается от угла зрения. */
  shell: 30,
  /** Экран: картинка выбирается на ходу. */
  screen: 40,
  rainbow: 50,
  /** Трафарет: вокруг рисунка видно то, на чём он нарисован. */
  stencil: 60,
} as const;

export interface Opt {
  rx?: number; ry?: number; rz?: number;
  sx?: number; sy?: number; sz?: number;
  rough?: number; metal?: number; glow?: number;
  /** Картинка атласа, натянутая на развёртку детали. */
  pic?: TechCell;
  /** Картинку выбирает материал: лицо, табло, табличка. */
  live?: boolean;
  /** Фаза перелива по месту вершины. */
  phase?: (p: THREE.Vector3) => number;
}
export const METAL: Opt = { rough: 0.28, metal: 0.85 };
export const pic = (cell: TechCell, o: Opt = {}): Opt => ({ ...o, pic: cell });
export const live = (k: number, o: Opt = {}): Opt => ({ ...o, live: true, glow: GLOW.screen + k });
export const mix = (a: string, b: string, k: number): string => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();

export class TechForge {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly uv: number[] = []; private readonly col: number[] = []; private readonly mat: number[] = []; private readonly idx: number[] = [];

  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, o: Opt = {}): this {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); N.getNormalMatrix(M); C.set(color);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), base = this.pos.length / 3, r = o.pic ? techRect(o.pic) : null;
    if ((r || o.live) && !t) throw new Error('MOB_DETAIL_NO_UV: у детали с картинкой нет развёртки');
    const rough = o.rough ?? 0.5, metal = o.metal ?? 0, glow = o.glow ?? 0;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z); this.mat.push(o.phase ? o.phase(V) : rough, metal, glow);
      V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(V.x, V.y, V.z); this.col.push(C.r, C.g, C.b);
      if (r) this.uv.push(r.x + r.z * t.getX(i), r.y + r.w * t.getY(i)); else if (o.live) this.uv.push(t.getX(i), t.getY(i)); else this.uv.push(BLANK[0], BLANK[1]);
    }
    const flip = M.determinant() < 0, count = g.index ? g.index.count : p.count, at = (i: number) => base + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < count; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  /** Ящик; r — фаска, 0 — без неё (12 треугольников вместо 44). */
  box(w: number, h: number, d: number, r: number, color: string, x = 0, y = 0, z = 0, o?: Opt): this { return this.add(r > 0 ? bevelBox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), color, x, y, z, o); }
  /** Диск или труба вдоль Z с мягкими кромками. */
  drum(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 14): this { return this.add(drum(r, r, h, Math.min(r, h) * 0.18, seg), color, x, y, z, o); }
  /** То же с разными радиусами: r0 сзади (+Z), r1 спереди. */
  cone(r0: number, r1: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 12): this { return this.add(drum(r0, r1, h, Math.min(r0, r1, h) * 0.15, seg), color, x, y, z, o); }
  /** Простой цилиндр вдоль Z без фаски. */
  rod(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 7): this { return this.add(new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2), color, x, y, z, o); }
  /** Плоский обод вокруг оси Z. */
  ring(ro: number, ri: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 14): this { return this.add(ring(ro, ri, h, seg), color, x, y, z, o); }
  ball(r: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 10): this { return this.add(new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7))), color, x, y, z, o); }
  tube(pts: readonly (readonly number[])[], r: number, color: string, o?: Opt, seg = 8, rad = 6): this { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), seg, r, rad), color, 0, 0, 0, o); }
  /** Плоская фигура в плоскости YZ, выдавленная по X. Точки [z, y]. */
  slab(pts: readonly (readonly [number, number])[], depth: number, bevel: number, color: string, x = 0, y = 0, z = 0, o?: Opt): this {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(-a, b))), { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
    return this.add(g.translate(0, 0, bevel - depth / 2).rotateY(Math.PI / 2), color, x, y, z, o);
  }

  bake(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), put = (name: string, a: number[], k: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    put('position', this.pos, 3); put('normal', this.nor, 3); put('uv', this.uv, 2); put('color', this.col, 3); put('aMat', this.mat, 3);
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}

// ───────── Формы ─────────

/** Ящик с фаской: нормали у фаски переходные, поэтому выглядит скруглённым. Развёртка — вся картинка на каждой грани. */
export function bevelBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2], b = Math.min(r, half[0] * 0.95, half[1] * 0.95, half[2] * 0.95), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  // Номер вершины: угол (три бита знаков) и ось грани.
  const id = (x: number, y: number, z: number, a: number) => ((x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0)) * 3 + a;
  for (let c = 0; c < 8; c++) {
    const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1];
    for (let a = 0; a < 3; a++) {
      const p = s.map((v, i) => v * (i === a ? half[i] : half[i] - b));
      pos.push(...p); nor.push(a === 0 ? s[0] : 0, a === 1 ? s[1] : 0, a === 2 ? s[2] : 0);
      uv.push((a === 0 ? (-s[0] * p[2]) / d : a === 2 ? (s[2] * p[0]) / w : p[0] / w) + 0.5, (a === 1 ? (-s[1] * p[2]) / d : p[1] / h) + 0.5);
    }
  }
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), at = (v: THREE.Vector3, a: number[], i: number) => v.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), t = new THREE.Vector3(), o = new THREE.Vector3();
  // Обход вершин выбираем по нормали, чтобы не расписывать все грани руками.
  const tri = (i: number, j: number, k: number) => { at(o, pos, i); at(e1, pos, j).sub(o); at(e2, pos, k).sub(o); e1.cross(e2); const out = e1.dot(at(t, nor, i)) + e1.dot(at(t, nor, j)) + e1.dot(at(t, nor, k)); out >= 0 ? idx.push(i, j, k) : idx.push(i, k, j); };
  const quad = (a: number, c: number, e: number, f: number) => { tri(a, c, e); tri(a, e, f); }, two = [-1, 1];
  for (const s of two) { quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0)); quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1)); quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2)); }
  for (const s of two) for (const q of two) {
    quad(id(s, q, -1, 0), id(s, q, -1, 1), id(s, q, 1, 1), id(s, q, 1, 0)); quad(id(s, -1, q, 0), id(s, -1, q, 2), id(s, 1, q, 2), id(s, 1, q, 0)); quad(id(-1, s, q, 1), id(-1, s, q, 2), id(1, s, q, 2), id(1, s, q, 1));
    for (const v of two) tri(id(s, q, v, 0), id(s, q, v, 1), id(s, q, v, 2));
  }
  return raw(pos, nor, uv, idx);
}
function raw(pos: number[], nor: number[], uv: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** Цилиндр вдоль Z с фаской. Развёртка торцов — круг в картинке. */
export function drum(r0: number, r1: number, h: number, bevel: number, seg: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], hh = h / 2, k = (r0 - r1) / h, l = Math.hypot(1, k);
  // Четыре кольца: торец +Z, бок у +Z, бок у −Z, торец −Z.
  for (const [r, z, nr, nz, cap] of [[r0 - bevel, hh, 0, 1, 1], [r0, hh - bevel, 1 / l, -k / l, 0], [r1, bevel - hh, 1 / l, -k / l, 0], [r1 - bevel, -hh, 0, -1, 1]]) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r, s * r, z); nor.push(c * nr, s * nr, nz); cap ? uv.push(0.5 + (z > 0 ? c : -c) * 0.5, 0.5 + s * 0.5) : uv.push(0.5 + c * 0.5, 0.5 + s * 0.5);
  }
  for (let q = 0; q < 3; q++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = q * seg + i, b = q * seg + j; idx.push(a, a + seg, b, b, a + seg, b + seg); }
  for (let i = 1; i < seg - 1; i++) idx.push(0, i, i + 1, 3 * seg, 3 * seg + i + 1, 3 * seg + i);
  return raw(pos, nor, uv, idx);
}
/** Обод с ромбовидным сечением: мягкие нормали делают его круглым на вид. */
export function ring(ro: number, ri: number, h: number, seg: number): THREE.BufferGeometry {
  const m = (ro + ri) / 2;
  return new THREE.LatheGeometry([[ri, 0], [m, -h / 2], [ro, 0], [m, h / 2], [ri, 0]].map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(-Math.PI / 2);
}
/** Округлая «мыльная» форма: p = 1 — шар, меньше — ближе к ящику. */
export function blob(w: number, h: number, d: number, p = 0.6, seg = 12): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))), a = g.getAttribute('position'), n = g.getAttribute('normal');
  const f = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** p * k * 0.5, q = (v: number, k: number) => (Math.sign(v) * Math.abs(v) ** (2 - p)) / k;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, f(x, w), f(y, h), f(z, d)); V.set(q(x, w), q(y, h), q(z, d)).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
  return g;
}
