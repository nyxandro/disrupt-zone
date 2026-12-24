/**
 * Формы кузницы: скруглённые ящики, пластины с вырезами, тела вращения, шланги, лофты, лопасти.
 * Нормали везде настоящие: гладкие на скруглениях, резкие на рёбрах.
 * Необязательный атрибут loc — развёртка под фактуру: [вокруг, вдоль, 0] у точёных тел, [вдоль, вокруг, 0] у шлангов.
 */
import * as THREE from 'three';

type Pt = readonly number[];
export type Contour = number[][];
const V = new THREE.Vector3();
const TAU = Math.PI * 2;

class Buf {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; idx: number[] = []; loc: number[] = [];
  get n() { return this.pos.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, w = 0) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, w); return this.n - 1; }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d); }
  /** around — длина окружности под фактурой: шов сходится, если плиток целое число. */
  geo(around = 0, axis: 0 | 1 = 0): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.loc.length) { g.setAttribute('loc', new THREE.Float32BufferAttribute(this.loc, 3)); g.userData = { around, axis }; }
    g.setIndex(this.idx);
    return g;
  }
}

// ───────── Плоские контуры ─────────

/**
 * Скругляет углы ломаной: третье число точки — радиус её угла. Точки дуг несут с собой точную нормаль [x, y, nx, ny],
 * поэтому даже один-два сегмента выглядят гладким скруглением, а плоские стороны остаются плоскими.
 */
export function fillet(pts: readonly Pt[], seg = 3, closed = true): Contour {
  if (seg < 1) return pts.map((p) => [p[0], p[1]]);
  const out: Contour = [], n = pts.length;
  pts.forEach((p, i) => {
    const r = p[2] ?? 0;
    if (r <= 0 || (!closed && (i === 0 || i === n - 1))) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ax = (a[0] - p[0]) / la, ay = (a[1] - p[1]) / la, bx = (b[0] - p[0]) / lb, by = (b[1] - p[1]) / lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, t = Math.min(r / Math.tan(half), la * 0.49, lb * 0.49), rr = t * Math.tan(half);
    const ml = Math.hypot(ax + bx, ay + by) || 1, k = rr / Math.sin(half) / ml, cx = p[0] + (ax + bx) * k, cy = p[1] + (ay + by) * k;
    const s0 = Math.atan2(p[1] + ay * t - cy, p[0] + ax * t - cx); let d = Math.atan2(p[1] + by * t - cy, p[0] + bx * t - cx) - s0;
    if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    for (let j = 0; j <= seg; j++) { const w = s0 + (d * j) / seg, c = Math.cos(w), q = Math.sin(w); out.push([cx + c * rr, cy + q * rr, c, q]); }
  });
  return out;
}
export const circle = (r: number, seg = 20, cx = 0, cy = 0, a0 = 0): Contour => Array.from({ length: seg }, (_, i) => { const a = a0 + (i / seg) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
export const roundRect = (w: number, h: number, r: number, seg = 3, cx = 0, cy = 0): Contour => fillet([[cx + w / 2, cy - h / 2, r], [cx + w / 2, cy + h / 2, r], [cx - w / 2, cy + h / 2, r], [cx - w / 2, cy - h / 2, r]], seg);
/** Шестерёнка: накатные головки, барашки, зубчатые кольца. */
export const gear = (r: number, n: number, depth: number, cx = 0, cy = 0): Contour => Array.from({ length: n * 4 }, (_, i) => { const a = ((i + 0.5) / (n * 4)) * TAU, q = i % 4 < 2 ? r : r - depth; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
const area = (c: readonly Pt[]) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

export interface PrismOpt {
  /** Вырезы насквозь. */
  holes?: Contour[];
  /** Скругление кромок и его сегменты. */
  bevel?: number; seg?: number;
  /** Скругление кромок у вырезов, если оно мельче: перемычка между вырезами должна быть шире двух скруглений. */
  holeBevel?: number;
  /** false — без задней стенки: её никто не увидит. */
  back?: boolean;
  /** Угол, круче которого ребро остаётся резким, градусы. */
  crease?: number;
}
/** Пластина по контуру в плоскости XY толщиной depth по Z: вырезы, скруглённые кромки, гладкие дуги. */
export function prism(contour: Contour, depth: number, o: PrismOpt = {}): THREE.BufferGeometry {
  const f = new Buf(), hz = depth / 2, cos = Math.cos(((o.crease ?? 38) * Math.PI) / 180);
  const rings = [area(contour) >= 0 ? contour : [...contour].reverse(), ...(o.holes ?? []).map((h) => (area(h) <= 0 ? h : [...h].reverse()))];
  // Ряды сечения кромки от лица к тылу: [отступ внутрь, z, вес боковой нормали, nz]
  const section = (want: number) => {
    const b = Math.min(want, depth * 0.49), seg = b > 0 ? o.seg ?? 1 : 0, rows: number[][] = [];
    if (seg) for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI / 2; rows.push([b * (1 - Math.sin(a)), hz - b * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); } else rows.push([0, hz, 1, 0]);
    if (o.back === false || !seg) rows.push([0, -hz, 1, 0]); else for (let k = seg; k >= 0; k--) { const a = (k / seg) * Math.PI / 2; rows.push([b * (1 - Math.sin(a)), -hz + b * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]); }
    return { b, rows };
  };
  const rim = section(o.bevel ?? 0), cut = section(o.holeBevel ?? o.bevel ?? 0);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const uvx = (x: number) => (x - x0) / (x1 - x0), uvy = (y: number) => (y - y0) / (y1 - y0);
  const caps: THREE.Vector2[][] = [];
  for (const c of rings) {
    const { b, rows } = c === rings[0] ? rim : cut, n = c.length, en = c.map((p, i) => { const q = c[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const inCol: number[] = [], outCol: number[] = [], cap: THREE.Vector2[] = [];
    c.forEach((p, i) => {
      const a = en[(i + n - 1) % n], e = en[i], dot = a[0] * e[0] + a[1] * e[1], q = 1 / Math.max(0.3, 1 + dot), mx = (a[0] + e[0]) * q, my = (a[1] + e[1]) * q;
      cap.push(new THREE.Vector2(p[0] - mx * b, p[1] - my * b));
      const col = (nx: number, ny: number) => { const s = f.n; for (const [ins, z, w, nz] of rows) f.v(p[0] - mx * ins, p[1] - my * ins, z, nx * w, ny * w, nz, uvx(p[0]), uvy(p[1])); return s; };
      if (p.length > 3) { const k = p[2] * (a[0] + e[0]) + p[3] * (a[1] + e[1]) < 0 ? -1 : 1; inCol.push(col(p[2] * k, p[3] * k)); outCol.push(inCol[i]); }
      else if (dot > cos) { const l = Math.hypot(a[0] + e[0], a[1] + e[1]); inCol.push(col((a[0] + e[0]) / l, (a[1] + e[1]) / l)); outCol.push(inCol[i]); } else { inCol.push(col(a[0], a[1])); outCol.push(col(e[0], e[1])); }
    });
    for (let i = 0; i < n; i++) { const p = outCol[i], q = inCol[(i + 1) % n]; for (let k = 0; k < rows.length - 1; k++) f.quad(p + k, p + k + 1, q + k + 1, q + k); }
    caps.push(cap);
  }
  const all = caps.flat(), faces = THREE.ShapeUtils.triangulateShape(caps[0], caps.slice(1));
  for (const s of o.back === false ? [1] : [1, -1]) {
    const at = f.n;
    for (const p of all) f.v(p.x, p.y, hz * s, 0, 0, s, s > 0 ? uvx(p.x) : 1 - uvx(p.x), uvy(p.y));
    for (const [i, j, k] of faces) { const p = all[i], q = all[j], r = all[k], up = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; up === s > 0 ? f.idx.push(at + i, at + j, at + k) : f.idx.push(at + i, at + k, at + j); }
  }
  return f.geo();
}

// ───────── Ящики ─────────

/** Ящик со скруглением. seg=1 — 44 треугольника, 2 — 92, 3 — 156. UV граней — картинка целиком. */
export function bevelBox(w: number, h: number, d: number, r: number, seg = 1): THREE.BufferGeometry {
  const f = new Buf(), half = [w / 2, h / 2, d / 2], b = Math.max(0, Math.min(r, half[0] * 0.95, half[1] * 0.95, half[2] * 0.95)), n = b > 0 ? Math.max(1, seg) : 0;
  const put = (s: number[], nx: number, ny: number, nz: number, a: number) => {
    const nn = [nx, ny, nz], p = s.map((v, i) => v * (half[i] - b) + nn[i] * b);
    const u = a === 0 ? (-s[0] * p[2]) / d : p[0] / w, v = a === 1 ? (-s[1] * p[2]) / d : p[1] / h;
    return f.v(p[0], p[1], p[2], nx, ny, nz, (a === 2 ? s[2] * u : u) + 0.5, v + 0.5);
  };
  // Обход выбираем по нормали: так проще, чем держать в голове все зеркальные случаи.
  const tri = (i: number, j: number, k: number) => {
    const P = f.pos, N = f.nor, q = (m: number, a: number) => P[m * 3 + a], ax = q(j, 0) - q(i, 0), ay = q(j, 1) - q(i, 1), az = q(j, 2) - q(i, 2), bx = q(k, 0) - q(i, 0), by = q(k, 1) - q(i, 1), bz = q(k, 2) - q(i, 2);
    const s = (a: number) => N[i * 3 + a] + N[j * 3 + a] + N[k * 3 + a];
    (ay * bz - az * by) * s(0) + (az * bx - ax * bz) * s(1) + (ax * by - ay * bx) * s(2) >= 0 ? f.idx.push(i, j, k) : f.idx.push(i, k, j);
  };
  const S2 = [-1, 1], ax3 = (a: number, v: number) => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
  for (let a = 0; a < 3; a++) for (const s of S2) {
    const e = (a + 1) % 3, g = (a + 2) % 3, nn = ax3(a, s), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const q = [0, 0, 0]; q[a] = s; q[e] = i; q[g] = j; return put(q, nn[0], nn[1], nn[2], a); });
    tri(c[0], c[1], c[2]); tri(c[0], c[2], c[3]);
  }
  if (!n) return f.geo();
  for (let a = 0; a < 3; a++) { const e = (a + 1) % 3, g = (a + 2) % 3; for (const s of S2) for (const t of S2) {
    let prev: number[] | null = null;
    for (let k = 0; k <= n; k++) {
      const q = [0, 0, 0]; q[e] = (n - k) * s; q[g] = k * t; const l = Math.hypot(q[e], q[g]);
      const cur = S2.map((x) => { const c = [0, 0, 0]; c[a] = x; c[e] = s; c[g] = t; return put(c, q[0] / l, q[1] / l, q[2] / l, k * 2 > n ? g : e); });
      if (prev) { tri(prev[0], prev[1], cur[1]); tri(prev[0], cur[1], cur[0]); }
      prev = cur;
    }
  } }
  for (const x of S2) for (const y of S2) for (const z of S2) {
    const id: number[][] = [];
    for (let i = 0; i <= n; i++) { id.push([]); for (let j = 0; j <= n - i; j++) { const k = n - i - j, l = Math.hypot(i, j, k); id[i].push(put([x, y, z], (x * i) / l, (y * j) / l, (z * k) / l, i >= j && i >= k ? 0 : j >= k ? 1 : 2)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { tri(id[i][j], id[i + 1][j], id[i][j + 1]); if (j < n - i - 1) tri(id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]); }
  }
  return f.geo();
}

// ───────── Тела вращения ─────────

/**
 * Точёная деталь вокруг Z: профиль [радиус, z] от заднего конца (+Z) к переднему — тогда видна наружная сторона.
 * Рёбра круче crease остаются резкими, пологие сглаживаются; скруглить угол можно через fillet(profile, seg, false).
 */
export function turned(profile: readonly Pt[], seg = 24, crease = 38): THREE.BufferGeometry {
  const f = new Buf(), P = profile.map((p) => [Math.max(p[0], 0), ...p.slice(1)]), cos = Math.cos((crease * Math.PI) / 180), rMax = Math.max(...P.map((p) => p[0]));
  const en = P.slice(1).map((q, i) => { const p = P[i], dr = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dr, dz) || 1; return [-dz / l, dr / l]; });
  let len = 0; const cols: [number[], number[], number][] = [];
  P.forEach((p, i) => {
    if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    const a = en[i - 1] ?? en[i], b = en[i] ?? a, dot = a[0] * b[0] + a[1] * b[1];
    const own = p.length > 3, k = own && p[2] * (a[0] + b[0]) + p[3] * (a[1] + b[1]) < 0 ? -1 : 1;
    if (own || dot > cos) { const l = Math.hypot(a[0] + b[0], a[1] + b[1]); cols.push([p, own ? [p[2] * k, p[3] * k] : [(a[0] + b[0]) / l, (a[1] + b[1]) / l], len]); if (i && i < P.length - 1) cols.push(cols[cols.length - 1]); } else { cols.push([p, a, len]); cols.push([p, b, len]); }
  });
  // Кольца вершин: соседние ряды одного излома идут парой, поверхность тянется между парами.
  const base = new Map<unknown, number>();
  for (const c of cols) { if (base.has(c)) continue; base.set(c, f.n); const [[r, z], [nr, nz], l] = c;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, x = Math.cos(a), y = Math.sin(a), flat = Math.abs(nz) > 0.7; f.v(x * r, y * r, z, x * nr, y * nr, nz, flat ? 0.5 + ((nz > 0 ? x : -x) * r) / rMax / 2 : i / seg, flat ? 0.5 + (y * r) / rMax / 2 : 0); f.loc.push((i / seg) * TAU * rMax, l, 0); } }
  for (let k = 0; k + 1 < cols.length; k += 2) {
    const a = base.get(cols[k])!, b = base.get(cols[k + 1])!, r0 = cols[k][0][0], r1 = cols[k + 1][0][0];
    for (let i = 0; i < seg; i++) { if (r1 > 0) f.idx.push(a + i, b + i, b + i + 1); if (r0 > 0) f.idx.push(a + i, b + i + 1, a + i + 1); }
  }
  return f.geo(TAU * rMax);
}
/** Цилиндр вдоль Z с фаской. r0 — задний радиус (+Z), r1 — передний (−Z). UV торцов — круг в картинке. */
export function drum(r0: number, r1: number, h: number, bevel: number, seg: number): THREE.BufferGeometry {
  const f = new Buf(), hh = h / 2, slope = (r0 - r1) / h, sl = Math.hypot(1, slope), rm = Math.max(r0, r1);
  const rings: [number, number, number, number, number][] = [[r0 - bevel, hh, 0, 1, 0], [r0, hh - bevel, 1 / sl, -slope / sl, bevel], [r1, -hh + bevel, 1 / sl, -slope / sl, h], [r1 - bevel, -hh, 0, -1, h + bevel]];
  for (const [r, z, nr, nz, l] of rings) for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU, c = Math.cos(a), s = Math.sin(a), cap = nr === 0;
    f.v(c * r, s * r, z, c * nr, s * nr, nz, cap ? 0.5 + (z > 0 ? c : -c) * 0.5 : 0, cap ? 0.5 + s * 0.5 : 0); f.loc.push(a * rm, l, 0);
  }
  const w = seg + 1;
  for (let k = 0; k < 3; k++) for (let i = 0; i < seg; i++) { const a = k * w + i; f.idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  // Торцы — веером от собственной середины, чтобы точёные риски сходились в центр.
  for (const z of [hh, -hh]) { const s = Math.sign(z), row = z > 0 ? 0 : 3 * w, m = f.n; for (let i = 0; i < seg; i++) { f.v(0, 0, z, 0, 0, s, 0.5, 0.5); f.loc.push(((i + 0.5) / seg) * TAU * rm, z > 0 ? -r0 : h + r1, 0); z > 0 ? f.idx.push(m + i, row + i, row + i + 1) : f.idx.push(m + i, row + i + 1, row + i); } }
  return f.geo(TAU * rm);
}
/** Кольцо вокруг Z со скруглённым сечением. */
export function ring(ro: number, ri: number, h: number, seg: number, sides = 6): THREE.BufferGeometry {
  return torus((ro + ri) / 2, (ro - ri) / 2, seg, sides, h / 2);
}
/** Бублик вокруг Z: t — радиус сечения по радиусу, tz — по оси. */
export function torus(R: number, t: number, seg = 32, sides = 8, tz = t): THREE.BufferGeometry {
  const f = new Buf();
  for (let j = 0; j <= sides; j++) for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU, b = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), nr = Math.cos(b) / t, nz = Math.sin(b) / tz, l = Math.hypot(nr, nz);
    f.v(c * (R + Math.cos(b) * t), s * (R + Math.cos(b) * t), Math.sin(b) * tz, (c * nr) / l, (s * nr) / l, nz / l, i / seg, j / sides); f.loc.push(a * R, (b * (t + tz)) / 2, 0);
  }
  for (let j = 0; j < sides; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; f.idx.push(a, a + 1, b + 1, a, b + 1, b); }
  return f.geo(TAU * R);
}
/** Тело вращения со сплошь сглаженным профилем: для рук, стаканов, луковиц. Обход — как у turned. */
export function latheZ(profile: number[][], seg: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-5), -z)), seg);
  g.rotateX(-Math.PI / 2);
  return g;
}

// ───────── Протяжки ─────────

export interface HoseOpt {
  seg?: number; rad?: number; closed?: boolean; caps?: boolean; tension?: number;
  /** Где по длине 0..1 стоят сечения: сгустить их на изгибе и сэкономить на прямой. По умолчанию — поровну. */
  pace?: (t: number) => number;
}
/** Оси сечений при неровном шаге: переносим рамку вдоль кривой без закручивания. */
function paced(c: THREE.Curve<THREE.Vector3>, seg: number, pace: (t: number) => number) {
  const tangents = Array.from({ length: seg + 1 }, (_, i) => c.getTangentAt(pace(i / seg))), normals: THREE.Vector3[] = [], binormals: THREE.Vector3[] = [], a = new THREE.Vector3(Math.abs(tangents[0].x) < 0.8 ? 1 : 0, Math.abs(tangents[0].x) < 0.8 ? 0 : 1, 0);
  for (const t of tangents) { const n = (normals[normals.length - 1] ?? a).clone().addScaledVector(t, -(normals[normals.length - 1] ?? a).dot(t)).normalize(); normals.push(n); binormals.push(new THREE.Vector3().crossVectors(t, n)); }
  return { tangents, normals, binormals };
}
/** Шланг, провод, гнутая трубка по точкам. r — радиус или функция от доли длины 0..1 (гофра, сужение). */
export function hose(pts: readonly Pt[], r: number | ((t: number) => number), o: HoseOpt = {}): THREE.BufferGeometry {
  const f = new Buf(), seg = o.seg ?? 20, rad = o.rad ?? 8, c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])), o.closed ?? false, 'centripetal', o.tension);
  c.arcLengthDivisions = Math.max(60, seg * 3);
  const F = o.pace ? paced(c, seg, o.pace) : c.computeFrenetFrames(seg, o.closed ?? false), L = c.getLength(), R = typeof r === 'number' ? () => r : r, rm = Math.max(...Array.from({ length: seg + 1 }, (_, i) => R(i / seg)));
  for (let i = 0; i <= seg; i++) {
    const t = o.pace ? o.pace(i / seg) : i / seg, p = c.getPointAt(o.closed && i === seg ? 0 : t), n = F.normals[i], b = F.binormals[i], tg = F.tangents[i], q = R(t), dr = (R(Math.min(1, t + 0.5 / seg)) - R(Math.max(0, t - 0.5 / seg))) / (L / seg), l = Math.hypot(1, dr);
    for (let j = 0; j <= rad; j++) { const a = (j / rad) * TAU, x = Math.cos(a), y = Math.sin(a); V.set(n.x * x + b.x * y, n.y * x + b.y * y, n.z * x + b.z * y); f.v(p.x + V.x * q, p.y + V.y * q, p.z + V.z * q, (V.x - tg.x * dr) / l, (V.y - tg.y * dr) / l, (V.z - tg.z * dr) / l, t, j / rad); f.loc.push(t * L, a * rm, 0); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; f.idx.push(a, a + 1, b + 1, a, b + 1, b); }
  if (o.caps && !o.closed) for (const i of [0, seg]) { const p = c.getPointAt(i / seg), s = i ? 1 : -1, tg = F.tangents[i], m = f.n, row = i * (rad + 1); f.v(p.x, p.y, p.z, tg.x * s, tg.y * s, tg.z * s); f.loc.push(0, 0, 0); for (let j = 0; j <= rad; j++) { const k = (row + j) * 3; f.v(f.pos[k], f.pos[k + 1], f.pos[k + 2], tg.x * s, tg.y * s, tg.z * s); f.loc.push(0, 0, 0); } for (let j = 0; j < rad; j++) i ? f.idx.push(m, m + 1 + j, m + 2 + j) : f.idx.push(m, m + 2 + j, m + 1 + j); }
  return f.geo(TAU * rm, 1);
}

/**
 * Пучок проводов вдоль общего пути: offsets — место каждого в сечении [поперёк, вверх], across — куда смотрит «поперёк» в начале.
 * spread — во сколько раз пучок раздаётся по ходу, twist — на сколько доворачивается, slack — вольность отдельных жил.
 */
export function bundle(path: readonly Pt[], offsets: readonly Pt[], across: Pt, o: { n?: number; spread?: (t: number) => number; twist?: number; slack?: number } = {}): number[][][] {
  const n = o.n ?? 12, c = new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal'), F = c.computeFrenetFrames(n, false);
  const a0 = new THREE.Vector3(across[0], across[1], across[2]), turn = Math.atan2(a0.dot(F.binormals[0]), a0.dot(F.normals[0]));
  const p = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n));
  return offsets.map(([u, v], k) => p.map((q, i) => {
    const t = i / n, a = turn + (o.twist ?? 0) * t, s = o.spread?.(t) ?? 1, e = Math.sin(t * Math.PI) * (o.slack ?? 0), U = u * s + Math.sin(k * 2.4 + t * 5) * e, W = v * s + Math.cos(k * 3.7 + t * 4) * e, N = F.normals[i], B = F.binormals[i], x = U * Math.cos(a) - W * Math.sin(a), y = U * Math.sin(a) + W * Math.cos(a);
    return [q.x + N.x * x + B.x * y, q.y + N.y * x + B.y * y, q.z + N.z * x + B.z * y];
  }));
}

/** Сечение лофта: место на оси Z, ширина, высота, показатель (2 — эллипс, 4 — мягкий ящик, 8 — почти ящик), сдвиг, доворот. */
export interface Section { z: number; w: number; h: number; p?: number; x?: number; y?: number; rot?: number }
/** Литая форма через сечения вдоль Z (от +Z к −Z): рукояти, приклады, корпуса без единого плоского места. */
export function loft(sec: readonly Section[], seg = 16, caps = true): THREE.BufferGeometry {
  const f = new Buf(), n = sec.length, grid: number[][][] = sec.map((s) => { const c = Math.cos(s.rot ?? 0), q = Math.sin(s.rot ?? 0), e = 2 / (s.p ?? 3); return Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * TAU, x = (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * s.w) / 2, y = (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * s.h) / 2; return [(s.x ?? 0) + x * c - y * q, (s.y ?? 0) + x * q + y * c, s.z]; }); });
  const round = Math.max(...sec.map((s) => s.w + s.h)) * 1.6; let len = 0;
  sec.forEach((s, k) => {
    if (k) len += Math.hypot(s.z - sec[k - 1].z, (s.y ?? 0) - (sec[k - 1].y ?? 0), (s.x ?? 0) - (sec[k - 1].x ?? 0)) + Math.abs(s.w - sec[k - 1].w) * 0.3;
    for (let i = 0; i <= seg; i++) {
      const p = grid[k][i], a = grid[k][(i + 1) % seg], b = grid[k][(i - 1 + seg) % seg], c = grid[Math.min(n - 1, k + 1)][i], d = grid[Math.max(0, k - 1)][i];
      // Нормаль — поперёк двух касательных: вокруг сечения и вдоль оси.
      const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      V.set(uz * vy - uy * vz, ux * vz - uz * vx, uy * vx - ux * vy).normalize();
      f.v(p[0], p[1], p[2], V.x, V.y, V.z, i / seg, k / (n - 1)); f.loc.push((i / seg) * round, len, 0);
    }
  });
  for (let k = 0; k < n - 1; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; f.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  if (caps) for (const k of [0, n - 1]) { const s = k ? -1 : 1, m = f.n; f.v(sec[k].x ?? 0, sec[k].y ?? 0, sec[k].z, 0, 0, s, 0.5, 0.5); f.loc.push(0, 0, 0); for (let i = 0; i <= seg; i++) { const p = grid[k][i]; f.v(p[0], p[1], p[2], 0, 0, s, 0.5 + (p[0] - (sec[k].x ?? 0)) / sec[k].w, 0.5 + (p[1] - (sec[k].y ?? 0)) / sec[k].h); f.loc.push(p[0], p[1], 0); } for (let i = 0; i < seg; i++) s > 0 ? f.idx.push(m, m + 1 + i, m + 2 + i) : f.idx.push(m, m + 2 + i, m + 1 + i); }
  return f.geo(round);
}

export interface BladeOpt {
  n: number; r0: number; r1: number;
  /** Хорда, наклон к плоскости вращения (рад) у втулки и на конце. */
  chord: readonly [number, number]; pitch: readonly [number, number];
  /** Закрутка по ходу вращения (рад), прогиб и толщина профиля (доли хорды). */
  sweep?: number; camber?: number; thick?: number;
  /** Сечений вдоль лопасти и отрезков хорды. */
  sec?: number; seg?: number;
}
/** Лопасти вентилятора или турбины вокруг Z, лицом в +Z: крыловидный профиль с подкруткой и саблевидным изгибом. */
export function blades(o: BladeOpt): THREE.BufferGeometry {
  const f = new Buf(), J = o.sec ?? 4, M = o.seg ?? 4, sweep = o.sweep ?? 0.5, camber = o.camber ?? 0.1, thick = o.thick ?? 0.08;
  const at = (a0: number, j: number, m: number, side: number) => {
    const t = j / J, r = o.r0 + (o.r1 - o.r0) * t, ch = o.chord[0] + (o.chord[1] - o.chord[0]) * t, p = o.pitch[0] + (o.pitch[1] - o.pitch[0]) * t, s = m / M - 0.5;
    const q = camber * ch * (1 - 4 * s * s) + side * thick * ch * Math.sqrt(Math.max(0, m / M)) * (1 - m / M) * 1.3, tang = s * ch * Math.cos(p) - q * Math.sin(p), z = s * ch * Math.sin(p) + q * Math.cos(p), a = a0 + sweep * t * t + tang / r;
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  };
  for (let i = 0; i < o.n; i++) for (const side of [1, -1]) {
    const a0 = (i / o.n) * TAU, base = f.n;
    for (let j = 0; j <= J; j++) for (let m = 0; m <= M; m++) {
      const p = at(a0, j, m, side), a = at(a0, j, Math.min(M, m + 1), side), b = at(a0, j, Math.max(0, m - 1), side), c = at(a0, Math.min(J, j + 1), m, side), d = at(a0, Math.max(0, j - 1), m, side);
      const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      V.set(uz * vy - uy * vz, ux * vz - uz * vx, uy * vx - ux * vy).normalize().multiplyScalar(side);
      f.v(p[0], p[1], p[2], V.x, V.y, V.z, j / J, m / M);
    }
    for (let j = 0; j < J; j++) for (let m = 0; m < M; m++) { const a = base + j * (M + 1) + m, b = a + M + 1; side > 0 ? f.quad(a, b, b + 1, a + 1) : f.quad(a, a + 1, b + 1, b); }
  }
  return f.geo();
}

/** Плоская фигура в плоскости YZ, выдавленная по X; точки и вырезы — [z, y]. */
export function slab(pts: number[][], depth: number, bevel: number, seg = 1, holes: number[][][] = []): THREE.BufferGeometry {
  const turn = (c: number[][]) => c.map(([z, y, nz, ny]) => (ny === undefined ? [-z, y] : [-z, y, -nz, ny]));
  return prism(turn(pts), depth, { bevel, seg, holes: holes.map(turn) }).rotateY(Math.PI / 2);
}

/** Сверхэллипсоид: округлая «мыльная» форма. p=1 — шар, меньше — ближе к ящику. */
export function blob(w: number, h: number, d: number, p = 0.6, seg = 12): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)));
  const a = g.getAttribute('position');
  const f = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** p * k * 0.5;
  const nrm = g.getAttribute('normal');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    a.setXYZ(i, f(x, w), f(y, h), f(z, d));
    V.set(Math.sign(x) * Math.abs(x) ** (2 - p) / w, Math.sign(y) * Math.abs(y) ** (2 - p) / h, Math.sign(z) * Math.abs(z) ** (2 - p) / d).normalize();
    nrm.setXYZ(i, V.x, V.y, V.z);
  }
  return g;
}
