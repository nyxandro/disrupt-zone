/**
 * Заготовки форм для фигурок. Везде один порядок обхода: угол 0 — правый бок (+X), четверть круга — лицо (-Z),
 * половина — левый бок, три четверти — спина. Поэтому надпись на развёртке читается и спереди, и сзади.
 */
import * as THREE from 'three';
import { Profile } from './field';

export type P3 = readonly [number, number, number];

/** Поперечный срез: полуширина rx, глубина вперёд zf и назад zb, p — «квадратность» (2 — овал, 4 — почти коробка). */
export interface Ring { y: number; rx: number; zf: number; zb?: number; x?: number; z?: number; p?: number }
type FullRing = Required<Ring>;

const full = (r: Ring): FullRing => ({ x: 0, z: 0, p: 2, ...r, zb: r.zb ?? r.zf });
const FIELDS = ['y', 'rx', 'zf', 'zb', 'x', 'z', 'p'] as const;

function catmull(a: number, b: number, c: number, d: number, t: number): number {
  const t2 = t * t;
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t2 * t);
}

/** Плавно уплотняет редкие опорные срезы. */
export function smoothRings(rings: readonly Ring[], sub: number): FullRing[] {
  const src = rings.map(full);
  const out: FullRing[] = [];
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[Math.max(0, i - 1)], b = src[i], c = src[i + 1], d = src[Math.min(src.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) {
      const r = {} as FullRing;
      for (const f of FIELDS) r[f] = catmull(a[f], b[f], c[f], d[f], k / sub);
      r.rx = Math.max(r.rx, 0.0005); r.zf = Math.max(r.zf, 0.0005); r.zb = Math.max(r.zb, 0.0005);
      out.push(r);
    }
  }
  out.push(src[src.length - 1]);
  return out;
}

const superR = (c: number, s: number, p: number) => (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p);

export interface LoftOptions {
  seg?: number; sub?: number;
  /** Высота купола на концах; 0 — плоская крышка, false — открытый край. */
  top?: number | false; bottom?: number | false;
  /** Множитель радиуса: пряди, рёбра, складки. a — угол, v — 0 снизу, 1 сверху. */
  mod?: (a: number, v: number) => number;
}

/** Тело вращения по срезам снизу вверх: торс, руки, ноги, головы, ботинки. */
export function loft(rings: readonly Ring[], o: LoftOptions = {}): THREE.BufferGeometry {
  const seg = o.seg ?? 16;
  // Срезы можно давать и сверху вниз; обход граней требует снизу вверх.
  let rs = smoothRings(rings[0].y > rings[rings.length - 1].y ? [...rings].reverse() : rings, o.sub ?? 2);
  const y0 = rs[0].y, y1 = rs[rs.length - 1].y;
  const dome = (r: FullRing, h: number, sign: number): FullRing[] => {
    const steps = h === 0 ? [1] : h < 0.02 ? [0.65, 1] : h < 0.06 ? [0.4, 0.78, 1] : [0.28, 0.54, 0.78, 1];
    return steps.map((k) => {
      const w = h === 0 ? 0.001 : Math.max(0.001, Math.cos((k * Math.PI) / 2));
      return { ...r, y: r.y + sign * h * Math.sin((k * Math.PI) / 2), rx: r.rx * w, zf: r.zf * w, zb: r.zb * w };
    });
  };
  if (o.top !== false) rs = rs.concat(dome(rs[rs.length - 1], o.top ?? 0, 1));
  if (o.bottom !== false) rs = dome(rs[0], o.bottom ?? 0, -1).reverse().concat(rs);
  const cols = seg + 1, pos = new Float32Array(rs.length * cols * 3), uv = new Float32Array(rs.length * cols * 2);
  rs.forEach((r, j) => {
    const v = THREE.MathUtils.clamp((r.y - y0) / (y1 - y0 || 1), 0, 1);
    for (let i = 0; i < cols; i++) {
      const a = ((i % seg) / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const k = superR(c, s, r.p) * (o.mod ? o.mod(a, v) : 1), at = j * cols + i;
      pos[at * 3] = r.x + c * k * r.rx; pos[at * 3 + 1] = r.y; pos[at * 3 + 2] = r.z - s * k * (s >= 0 ? r.zf : r.zb);
      uv[at * 2] = i / seg; uv[at * 2 + 1] = v;
    }
  });
  return grid(pos, uv, cols, rs.length, true);
}

/** Гладкие нормали: у вершины — сумма нормалей соседних граней с весом их площади. */
export function relight(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position').array, ix = g.index?.array, n = new Float32Array(p.length); if (!ix) throw new Error('HERO_GRID_INDEX: у сетки нет списка граней');
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x = p[b], y = p[b + 1], z = p[b + 2], ax = p[c] - x, ay = p[c + 1] - y, az = p[c + 2] - z, bx = p[a] - x, by = p[a + 1] - y, bz = p[a + 2] - z, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    n[a] += nx; n[a + 1] += ny; n[a + 2] += nz; n[b] += nx; n[b + 1] += ny; n[b + 2] += nz; n[c] += nx; n[c + 1] += ny; n[c + 2] += nz;
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}
/** Собирает сетку cols×rows в геометрию с гладкими нормалями; wrap сшивает крайние столбцы. */
export function grid(pos: Float32Array, uv: Float32Array, cols: number, rows: number, wrap: boolean): THREE.BufferGeometry {
  const index = new Uint16Array((rows - 1) * (cols - 1) * 6); let o = 0;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    index[o++] = a; index[o++] = b; index[o++] = d; index[o++] = a; index[o++] = d; index[o++] = c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  relight(g);
  if (wrap) {
    const n = g.getAttribute('normal').array;
    for (let j = 0; j < rows; j++) {
      const a = j * cols * 3, b = a + (cols - 1) * 3, x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2], l = Math.sqrt(x * x + y * y + z * z) || 1;
      n[a] = n[b] = x / l; n[a + 1] = n[b + 1] = y / l; n[a + 2] = n[b + 2] = z / l;
    }
  }
  return g;
}

/** Вывернуть обход граней: зеркальную сетку — лицом наружу, а вместе с нормалями (whole) — любую наизнанку. */
export function evert(g: THREE.BufferGeometry, whole = false): THREE.BufferGeometry {
  const ix = g.index?.array, n = g.getAttribute('normal').array; if (ix) for (let i = 0; i < ix.length; i += 3) { const b = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = b; }
  if (whole) for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}
/** Плавная линия по точкам. Длину меряем в 48 местах вместо двухсот: на вещах в ладонь разницы нет. */
export function curveOf(points: readonly P3[], closed = false): THREE.CatmullRomCurve3 { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed); c.arcLengthDivisions = 48; return c; }

export interface TubeOptions { seg?: number; steps?: number; closed?: boolean; flat?: number; caps?: boolean | 'end' }
/** Трубка вдоль плавной линии: провода, пальцы, брови, пряди. r — толщина или функция от 0..1. flat сплющивает. */
export function tube(points: readonly P3[], r: number | ((t: number) => number), o: TubeOptions = {}): THREE.BufferGeometry {
  const seg = o.seg ?? 6, steps = o.steps ?? points.length * 2, closed = o.closed ?? false, flat = o.flat ?? 1;
  const curve = curveOf(points, closed);
  const fr = curve.computeFrenetFrames(steps, closed);
  const rad = typeof r === 'number' ? () => r : r;
  const rows: { c: THREE.Vector3; n: THREE.Vector3; b: THREE.Vector3; r: number }[] = [];
  for (let i = 0; i <= steps; i++) rows.push({ c: curve.getPointAt(i / steps), n: fr.normals[i], b: fr.binormals[i], r: rad(i / steps) });
  if (!closed && o.caps !== false) {
    const both = o.caps !== 'end';
    const cap = (row: typeof rows[0], t: THREE.Vector3, sign: number) => [0.62, 1].map((k) => ({
      ...row, c: row.c.clone().addScaledVector(t, sign * row.r * Math.sin((k * Math.PI) / 2) * 0.9), r: Math.max(0.0002, row.r * Math.cos((k * Math.PI) / 2)),
    }));
    if (both) rows.unshift(...cap(rows[0], fr.tangents[0], -1).reverse());
    rows.push(...cap(rows[rows.length - 1], fr.tangents[steps], 1));
  }
  const cols = seg + 1, pos = new Float32Array(rows.length * cols * 3), uv = new Float32Array(rows.length * cols * 2);
  rows.forEach((w, j) => {
    for (let i = 0; i < cols; i++) {
      const a = ((i % seg) / seg) * Math.PI * 2, c = Math.cos(a) * w.r, s = Math.sin(a) * w.r * flat, at = j * cols + i;
      pos[at * 3] = w.c.x + w.n.x * c + w.b.x * s; pos[at * 3 + 1] = w.c.y + w.n.y * c + w.b.y * s; pos[at * 3 + 2] = w.c.z + w.n.z * c + w.b.z * s;
      uv[at * 2] = i / seg; uv[at * 2 + 1] = j / (rows.length - 1);
    }
  });
  return grid(pos, uv, cols, rows.length, true);
}

const cache = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };
/** Единичный шар; размеры задаются масштабом при добавлении. */
export const ball = (seg = 12) => once(`b${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.6))));
/** Дешёвый шарик для кудрей и заклёпок. */
export const bead = (detail = 1) => once(`i${detail}`, () => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  g.setAttribute('normal', g.getAttribute('position').clone());
  return g;
});
/** Купол с полюсом вверх, theta — раствор от полюса. */
export const cap = (seg: number, theta: number) => once(`c${seg},${theta}`, () => new THREE.SphereGeometry(1, seg, Math.max(3, Math.round(seg * theta / 5)), 0, Math.PI * 2, 0, theta));
export const cyl = (rt: number, rb: number, h: number, seg = 14, open = false) => once(`y${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
export const ringGeo = (r: number, tubeR: number, seg = 16, tubeSeg = 5) => once(`t${r},${tubeR},${seg},${tubeSeg}`, () => new THREE.TorusGeometry(r, tubeR, tubeSeg, seg));

/** Плоская фигура с фаской: звезда, подвеска, значок. Лицом к -Z, середина толщины в нуле. */
export function plate(points: readonly (readonly [number, number])[], depth: number, bevel = 0.006, bevelSeg = 2): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: bevelSeg, curveSegments: 10 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

/**
 * Форма головы: рот и брови каждый кадр спрашивают, где кожа под точкой (x, y). raw — простые срезы, front — то же
 * с надбровьями, скулами и глазницами, когда голову уже вылепили (bake).
 */
export class HeadShape {
  private static readonly NX = 26; private static readonly NY = 46;
  private readonly pr: Profile;
  private skin: Float64Array | null = null; private w = 0; private y0 = 0; private h = 0;
  constructor(readonly rings: readonly Ring[]) { this.pr = new Profile(rings); }
  raw(x: number, y: number): number {
    const p = this.pr.at(y), k = Math.min(0.985, Math.abs(x) / p.rx);
    return p.z - p.zf * (1 - k ** p.p) ** (1 / p.p);
  }
  /** z кожи спереди. За краем лица прижимается к боку. */
  front(x: number, y: number): number {
    const t = this.skin; if (!t) return this.raw(x, y);
    const { NX, NY } = HeadShape, u = Math.min(NX - 1e-4, (Math.abs(x) / this.w) * NX), v = Math.min(NY - 1e-4, Math.max(0, ((y - this.y0) / this.h) * NY)), i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = j * (NX + 1) + i;
    const a = t[o] + (t[o + 1] - t[o]) * fx, b = t[o + NX + 1] + (t[o + NX + 2] - t[o + NX + 1]) * fx;
    return a + (b - a) * fy;
  }
  /** Полуширина на высоте y. */
  side(y: number): number { return this.pr.at(y).rx; }
  back(y: number): number { const p = this.pr.at(y); return p.z + p.zb; }
  /** Снять слепок с готового лица: поле симметрично, поэтому хватает половины. near — глубина у соседней точки. */
  bake(face: (x: number, y: number, near?: number) => number): void {
    const { NX, NY } = HeadShape, t = new Float64Array((NX + 1) * (NY + 1)); this.y0 = this.pr.y0; this.h = this.pr.y1 - this.pr.y0; this.w = Math.max(...this.rings.map((r) => r.rx));
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) t[j * (NX + 1) + i] = face((i / NX) * this.w, this.y0 + (j / NY) * this.h, i ? t[j * (NX + 1) + i - 1] : undefined);
    this.skin = t;
  }
}

/** Лоскут по поверхности: нашивка, нагрудный знак, пластырь. z(x,y) — глубина основы, lift — подъём над ней. */
export function patch(z: (x: number, y: number) => number, x: number, y: number, w: number, h: number, lift = 0.004, nx = 6, ny = 5): THREE.BufferGeometry {
  const cols = nx + 1, rows = ny + 1, pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = i / nx, v = j / ny, px = x + w / 2 - u * w, py = y - h / 2 + v * h, at = j * cols + i;
    pos[at * 3] = px; pos[at * 3 + 1] = py; pos[at * 3 + 2] = z(px, py) - lift;
    uv[at * 2] = u; uv[at * 2 + 1] = v;
  }
  return grid(pos, uv, cols, rows, false);
}
