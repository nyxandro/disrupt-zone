/**
 * Живая лепка Дариолета. Тело задано расстоянием до поверхности: эллипсоиды, слитые как глина, поэтому щека плавно
 * переходит в шею, а ноздря — настоящая ямка. Сетка — кольца лучей от оси наружу: где нужно, кольца стоят гуще.
 * Все размеры здесь — в миллиметрах, в кузницу уходят метры.
 */
import * as THREE from 'three';
import { Forge } from './forge';

export type V3 = readonly [number, number, number];
/** Расстояние до поверхности в точке: внутри — меньше нуля. */
export type Clay = (x: number, y: number, z: number) => number;
export const MM = 0.001;
const TAU = Math.PI * 2;
export const ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const bell = (d2: number, r: number) => Math.exp(-d2 / (r * r));

// ───────── Глина ─────────

/** Слить с наплывом k и вырезать с мягкой кромкой k. */
export const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const carve = (a: number, b: number, k: number) => -melt(-a, b, k);
/** Эллипсоид; cx > 0 — пара, зеркальная относительно середины. tilt — наклон в плоскости YZ. */
export function egg(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, tilt = 0): number {
  const px = cx ? Math.abs(x) - cx : x; let py = y - cy, pz = z - cz;
  if (tilt) { const c = Math.cos(tilt), s = Math.sin(tilt), q = py * c - pz * s; pz = py * s + pz * c; py = q; }
  const a = Math.hypot(px / rx, py / ry, pz / rz), b = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return b < 1e-6 ? -Math.min(rx, ry, rz) : (a * (a - 1)) / b;
}
/** Конус с круглыми концами в плоскости YZ; flat — во сколько раз он уже, чем высок. */
export function limb(x: number, y: number, z: number, y0: number, z0: number, r0: number, y1: number, z1: number, r1: number, flat: number): number {
  const ay = y1 - y0, az = z1 - z0, t = Math.max(0, Math.min(1, ((y - y0) * ay + (z - z0) * az) / (ay * ay + az * az)));
  return (Math.hypot(x / flat, y - y0 - ay * t, z - z0 - az * t) - r0 - (r1 - r0) * t) * (0.5 + flat * 0.5);
}
const G = [0, 0, 0];
/** Куда смотрит поверхность. */
export function lean(c: Clay, x: number, y: number, z: number, e = 0.35): number[] {
  const a = c(x + e, y, z) - c(x - e, y, z), b = c(x, y + e, z) - c(x, y - e, z), d = c(x, y, z + e) - c(x, y, z - e), l = Math.hypot(a, b, d) || 1;
  G[0] = a / l; G[1] = b / l; G[2] = d / l; return G;
}
/** Прижать точку к поверхности с зазором lift. */
export function stick(c: Clay, p: number[], lift = 0): number[] {
  for (let i = 0; i < 5; i++) { const d = c(p[0], p[1], p[2]) - lift, n = lean(c, p[0], p[1], p[2]); p[0] -= n[0] * d * 0.9; p[1] -= n[1] * d * 0.9; p[2] -= n[2] * d * 0.9; }
  return p;
}

// ───────── Сетки ─────────

const kept = new Map<string, THREE.BufferGeometry>();
/** Тяжёлая лепка считается один раз: у второй команды та же форма, другие только краски. */
export function once(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry { let g = kept.get(key); if (!g) kept.set(key, (g = make())); return g; }

interface Grid { pos: number[]; nor: number[]; loc: number[]; idx: number[] }
const grid = (): Grid => ({ pos: [], nor: [], loc: [], idx: [] });
function sew(g: Grid, around: number, axis: 0 | 1): THREE.BufferGeometry {
  const b = new THREE.BufferGeometry(), n = g.pos.length / 3;
  b.setAttribute('position', new THREE.Float32BufferAttribute(g.pos.map((v) => v * MM), 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); b.setAttribute('loc', new THREE.Float32BufferAttribute(g.loc.map((v) => v * MM), 3));
  b.userData = { around: around * MM, axis }; b.setIndex(g.idx); return b;
}
/** Сшить ряды по cols точек; обход выбирают нормали. */
function weave(g: Grid, from: number, rows: number, cols: number) {
  const p = g.pos, n = g.nor, tri = (a: number, b: number, c: number) => {
    a *= 3; b *= 3; c *= 3; const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    if (x * x + y * y + z * z < 1e-6) return;
    x * (n[a] + n[b] + n[c]) + y * (n[a + 1] + n[b + 1] + n[c + 1]) + z * (n[a + 2] + n[b + 2] + n[c + 2]) >= 0 ? g.idx.push(a / 3, b / 3, c / 3) : g.idx.push(a / 3, c / 3, b / 3);
  };
  for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) { const a = from + i * cols + j, b = a + cols; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
}

/** Сечение: центр в плоскости YZ и угол, под которым из него смотрит «верх» (0° — назад, 90° — вверх). */
export interface Slice { a: number; y: number; z: number }
const spline = (v: readonly number[], t: number) => { const n = v.length - 1, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(n, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
export function sliceAt(s: readonly Slice[], u: number): Slice { return { a: spline(s.map((k) => k.a), u), y: spline(s.map((k) => k.y), u), z: spline(s.map((k) => k.z), u) }; }
/**
 * Кожа по глине: из центра каждого сечения во все стороны идут лучи до поверхности. us — где стоят кольца (номер сечения с долей),
 * dome — углы купола на переднем конце, градусы; turns — углы вокруг оси, градусы от «верха», полный круг.
 */
export function hide(c: Clay, s: readonly Slice[], us: readonly number[], dome: readonly number[], turns: readonly number[]): THREE.BufferGeometry {
  const g = grid(), rings = [...us.map((u) => [u, 0]), ...dome.map((d) => [us[us.length - 1], d])]; let along = 0, last: Slice | null = null;
  for (const [u, d] of rings) {
    const k = sliceAt(s, u), a = (k.a * Math.PI) / 180, uy = Math.sin(a), uz = Math.cos(a), e = (d * Math.PI) / 180, ce = Math.cos(e), se = Math.sin(e);
    along += last ? Math.hypot(k.y - last.y, k.z - last.z) + (d ? 6 : 0) : 0; last = k;
    for (const deg of turns) {
      const q = (deg * Math.PI) / 180, w = Math.cos(q) * ce, dx = Math.sin(q) * ce, dy = uy * w + uz * se, dz = uz * w - uy * se;
      let r = 0, was = 0; for (let i = 0; i < 60; i++) { const v = c(dx * r, k.y + dy * r, k.z + dz * r); if (v >= 0) break; was = r; r += Math.max(0.12, -v * 0.75); }
      for (let i = 0; i < 9; i++) { const m = (was + r) / 2; if (c(dx * m, k.y + dy * m, k.z + dz * m) < 0) was = m; else r = m; }
      const x = dx * r, y = k.y + dy * r, z = k.z + dz * r, n = lean(c, x, y, z);
      g.pos.push(x, y, z); g.nor.push(n[0], n[1], n[2]); g.loc.push(along, (deg / 360) * 240, 0);
    }
  }
  weave(g, 0, rings.length, turns.length); return sew(g, 240, 1);
}

/** Поверхность по формуле u, v ∈ 0..1; нормали считаются сами, turn меняет сторону. */
export function sheet(at: (u: number, v: number) => V3, nu: number, nv: number, turn = false): THREE.BufferGeometry {
  const g = grid(), h = 1e-3, k = turn ? -1 : 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, p = at(u, v), u0 = Math.max(0, u - h), u1 = Math.min(1, u + h), v0 = Math.max(0, v - h), v1 = Math.min(1, v + h);
    const a = at(u1, v), b = at(u0, v), c = at(u, v1), d = at(u, v0), ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = c[0] - d[0], by = c[1] - d[1], bz = c[2] - d[2];
    const x = (ay * bz - az * by) * k, y = (az * bx - ax * bz) * k, z = (ax * by - ay * bx) * k, l = Math.hypot(x, y, z) || 1;
    g.pos.push(p[0], p[1], p[2]); g.nor.push(x / l, y / l, z / l); g.loc.push(u * 60, v * 20, 0);
  }
  weave(g, 0, nu + 1, nv + 1); return sew(g, 20, 1);
}
/** Прядь, язык: плоская «сосиска» вдоль кривой. wide и thick — полуширина и полутолщина от доли длины, side — куда смотрит ширина. */
export function lock(pts: readonly V3[], wide: (t: number) => number, thick: (t: number) => number, side: V3, nu: number, nv: number): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), n = new THREE.Vector3(); let was = -1;
  return sheet((u, v) => {
    if (u !== was) { c.getPoint(u, p); c.getTangent(Math.min(0.999, u), d); s.set(...side).addScaledVector(d, -s.set(...side).dot(d)).normalize(); n.crossVectors(d, s); was = u; }
    const a = v * TAU, x = Math.cos(a) * wide(u), y = Math.sin(a) * thick(u);
    return [p.x + s.x * x + n.x * y, p.y + s.y * x + n.y * y, p.z + s.z * x + n.z * y];
  }, nu, nv, true);
}
/** Ремень, прижатый к глине: лежит по поверхности всей шириной. w — ширина, h — толщина; closed — кольцом. */
export function strap(c: Clay, pts: readonly V3[], w: number, h: number, seg: number, closed = false): THREE.BufferGeometry {
  const g = grid(), path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...stick(c, [...p]) as [number, number, number])), closed), mid = Array.from({ length: seg + 1 }, (_, i) => { const p = path.getPointAt(closed && i === seg ? 0 : i / seg); return stick(c, [p.x, p.y, p.z]); });
  // Поперёк: край под кожей, лицо со скруглённым светом, другой край
  const row = [[-0.52, -1, -1, 0.35], [-0.43, h, -0.42, 1], [0.43, h, 0.42, 1], [0.52, -1, 1, 0.35]]; let along = 0;
  mid.forEach((p, i) => {
    const a = mid[i ? i - 1 : closed ? seg - 1 : 0], b = mid[i < seg ? i + 1 : closed ? 1 : seg], n = [...lean(c, p[0], p[1], p[2], 2)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], l = Math.hypot(s[0], s[1], s[2]) || 1;
    if (i) along += Math.hypot(p[0] - mid[i - 1][0], p[1] - mid[i - 1][1], p[2] - mid[i - 1][2]);
    for (const [o, lift, ns, nn] of row) {
      const q = stick(c, [p[0] + (s[0] / l) * o * w, p[1] + (s[1] / l) * o * w, p[2] + (s[2] / l) * o * w], lift), m = lean(c, q[0], q[1], q[2], 2), x = m[0] * nn + (s[0] / l) * ns, y = m[1] * nn + (s[1] / l) * ns, z = m[2] * nn + (s[2] / l) * ns, k = Math.hypot(x, y, z);
      g.pos.push(q[0], q[1], q[2]); g.nor.push(x / k, y / k, z / k); g.loc.push(along, o * w, 0);
    }
  });
  weave(g, 0, seg + 1, row.length); return sew(g, 40, 1);
}

/** Заплатка с картинкой, прижатая к глине: клеймо. at — середина, across и up — куда смотрят её стороны. */
export function patch(c: Clay, at: V3, across: V3, up: V3, w: number, h: number, n: number, lift = 0.35): THREE.BufferGeometry {
  const g = grid(), uv: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const a = (i / n - 0.5) * w, b = (j / n - 0.5) * h, p = stick(c, [0, 1, 2].map((k) => at[k] + across[k] * a + up[k] * b), lift), m = lean(c, p[0], p[1], p[2]);
    g.pos.push(p[0], p[1], p[2]); g.nor.push(m[0], m[1], m[2]); g.loc.push(b, a, 0); uv.push(i / n, j / n);
  }
  weave(g, 0, n + 1, n + 1); const out = sew(g, 40, 1); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return out;
}

// ───────── Кости ─────────

/** Какие косточки и с какой силой ведут точку (место — в миллиметрах). */
export type Pull = (x: number, y: number, z: number) => readonly (readonly [bone: number, k: number])[];
/** Кузница, которая помнит, за какой косточкой едет каждая деталь: вся голова — одна живая оболочка. */
export class Beast extends Forge {
  private runs: [number, Pull][] = []; private pull: Pull = () => [[0, 1]];
  override add(...a: Parameters<Forge['add']>): this { super.add(...a); this.runs.push([a[0].getAttribute('position').count, this.pull]); return this; }
  on(bone: number | Pull, make: () => void): this {
    const was = this.pull; this.pull = typeof bone === 'number' ? () => [[bone, 1]] : bone;
    try { make(); } finally { this.pull = was; }
    return this;
  }
  /** back — из места в готовой модели обратно в миллиметры лепки. */
  dress(g: THREE.BufferGeometry, back: (p: THREE.Vector3) => THREE.Vector3): THREE.BufferGeometry {
    const p = g.getAttribute('position'), si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4), v = new THREE.Vector3(); let i = 0;
    for (const [n, pull] of this.runs) for (const end = i + n; i < end; i++) {
      back(v.fromBufferAttribute(p, i)); const k = [...pull(v.x, v.y, v.z)].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = k.reduce((s, q) => s + q[1], 0);
      k.forEach(([b, w], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = w / sum; });
    }
    if (i !== p.count) throw new Error(`DARIOLET_SKIN_UNEVEN: косточки розданы ${i} точкам из ${p.count}`);
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
  }
}
