/**
 * Крышки срезов у расколотого каркаса. Граница двух кусков — плоский многоугольник, грань ячейки; сплошное тело занимает его
 * целиком или частью. Контур среза на поверхности тела бывает незамкнутым: дальше кусок граничит уже с третьим, и край уходит внутрь.
 * Поэтому обход продолжается по самой грани, и у крупного цельного предмета закрывается вся сердцевина, а не полоска у края.
 */
import * as THREE from 'three';

/** Грань ячейки: точка на плоскости, оси A × B = N (наружу из ячейки) и её многоугольник в этих осях, против часовой. */
export interface Facet { o: THREE.Vector3; N: THREE.Vector3; A: THREE.Vector3; B: THREE.Vector3; ring: THREE.Vector2[] }
export interface Loop { outer: THREE.Vector2[]; holes: THREE.Vector2[][] }

/** Ближе этого точки считаются одной, м; насколько точка контура может не лечь на край грани, м; меньше этого лоскут не рисуем, м². */
const WELD = 5e-5, OFF = 2e-4, SCRAP = 2e-6;

/** Грань между ячейками k и j: плоскость, обрезанная остальными соседями ячейки k. planes — по четыре числа на пару, внутри ячейки значение положительно. */
export function facet(planes: Float64Array, n: number, k: number, j: number, mid: THREE.Vector3, reach: number): Facet | null {
  const q = (k * n + j) * 4, a = planes[q], b = planes[q + 1], c = planes[q + 2], l2 = a * a + b * b + c * c;
  if (l2 < 1e-12) return null;
  const t = (a * mid.x + b * mid.y + c * mid.z + planes[q + 3]) / l2;
  if (Math.abs(t) * Math.sqrt(l2) > reach) return null;
  const o = new THREE.Vector3(mid.x - a * t, mid.y - b * t, mid.z - c * t), N = new THREE.Vector3(-a, -b, -c).normalize(), up = Math.abs(N.y) > 0.9;
  const A = new THREE.Vector3(up ? 1 : 0, up ? 0 : 1, 0).cross(N).normalize(), B = new THREE.Vector3().crossVectors(N, A);
  let ring = [-reach, -reach, reach, -reach, reach, reach, -reach, reach].map((v) => v * 1.5);
  for (let m = 0; m < n && ring.length > 5; m++) {
    if (m === k || m === j) continue;
    const p = (k * n + m) * 4, x = planes[p], y = planes[p + 1], z = planes[p + 2], g0 = x * o.x + y * o.y + z * o.z + planes[p + 3], gu = x * A.x + y * A.y + z * A.z, gv = x * B.x + y * B.y + z * B.z, out: number[] = [];
    for (let i = 0; i < ring.length; i += 2) {
      const w = (i + 2) % ring.length, f = g0 + gu * ring[i] + gv * ring[i + 1], g = g0 + gu * ring[w] + gv * ring[w + 1];
      if (f >= 0) out.push(ring[i], ring[i + 1]);
      if (f >= 0 !== g >= 0) { const s = f / (f - g); out.push(ring[i] + (ring[w] - ring[i]) * s, ring[i + 1] + (ring[w + 1] - ring[i + 1]) * s); }
    }
    ring = out;
  }
  if (ring.length < 6) return null;
  const pts: THREE.Vector2[] = []; for (let i = 0; i < ring.length; i += 2) pts.push(new THREE.Vector2(ring[i], ring[i + 1]));
  return { o, N, A, B, ring: pts };
}

const area = (l: readonly THREE.Vector2[]) => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += l[j].x * l[i].y - l[i].x * l[j].y; return s / 2; };
const within = (p: THREE.Vector2, l: readonly THREE.Vector2[]) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i].y > p.y !== l[j].y > p.y && p.x < ((l[j].x - l[i].x) * (p.y - l[i].y)) / (l[j].y - l[i].y) + l[i].x) on = !on; return on; };

/**
 * Какую часть грани закрыть. seg — направленные отрезки контура: по шесть чисел, тело от них слева; без них грань либо вся внутри тела, либо вся снаружи.
 * null — контур не сошёлся: модель в этом месте с дырой.
 */
export function seal({ o, A, B, ring }: Facet, seg: readonly number[] | undefined, inside: (x: number, y: number, z: number) => boolean): Loop[] | null {
  if (!seg) {
    let u = 0, v = 0; for (const p of ring) { u += p.x / ring.length; v += p.y / ring.length; }
    return inside(o.x + A.x * u + B.x * v, o.y + A.y * u + B.y * v, o.z + A.z * u + B.z * v) ? [{ outer: ring, holes: [] }] : [];
  }
  const pts: THREE.Vector2[] = [], ids = new Map<number, number>(), next: number[] = [], prev: number[] = [];
  const point = (i: number) => {
    const x = seg[i] - o.x, y = seg[i + 1] - o.y, z = seg[i + 2] - o.z, u = (x * A.x + y * A.y + z * A.z) / WELD, v = (x * B.x + y * B.y + z * B.z) / WELD, key = (a: number, b: number) => Math.round(a) * 67108864 + Math.round(b);
    // Одна и та же точка с соседних треугольников отличается в последних знаках и может округлиться в разные клетки.
    const own = key(u, v), id = ids.get(own) ?? ids.get(key(u - 0.05, v - 0.05)) ?? ids.get(key(u + 0.05, v + 0.05)) ?? ids.get(key(u - 0.05, v + 0.05)) ?? ids.get(key(u + 0.05, v - 0.05));
    if (id !== undefined) return id;
    ids.set(own, pts.length); pts.push(new THREE.Vector2(u * WELD, v * WELD)); next.push(-1); prev.push(-1);
    return pts.length - 1;
  };
  for (let i = 0; i < seg.length; i += 6) { const a = point(i), b = point(i + 3); if (a === b || next[a] === b) continue; if (next[a] >= 0 || prev[b] >= 0) return null; next[a] = b; prev[b] = a; }

  /** Место на краю грани: номер стороны и доля вдоль неё. */
  const rim = (p: THREE.Vector2) => {
    let best = -1, near = OFF;
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, t = l2 > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0, d = Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); if (d < near) { near = d; best = i + t; } });
    return best;
  };
  const walk = (from: number) => { const l = [from]; for (let i = next[from]; i >= 0 && i !== from; i = next[i]) l.push(i); return l; };
  const chains = pts.flatMap((_, i) => { if (prev[i] >= 0 || next[i] < 0) return []; const l = walk(i); return [{ l, from: rim(pts[i]), to: rim(pts[l.at(-1)!]), used: false }]; }), size = ring.length, loops: Loop[] = [], holes: THREE.Vector2[][] = [];
  if (chains.some((c) => c.from < 0 || c.to < 0)) return null;
  for (const first of chains) {
    if (first.used) continue;
    const outer: THREE.Vector2[] = [];
    for (let c = first; ;) {
      c.used = true; for (const i of c.l) outer.push(pts[i]);
      let to = first, far = Infinity;
      for (const q of chains) { let d = q.from - c.to; if (d < -1e-6) d += size; if (d < far) { far = d; to = q; } }
      for (let i = Math.floor(c.to) + 1; i < c.to + far; i++) outer.push(ring[i % size]);
      if (to === first) break;
      if (to.used) return null;
      c = to;
    }
    const a = area(outer); if (a < -SCRAP) return null; if (a > SCRAP) loops.push({ outer, holes: [] });
  }
  const seen = new Uint8Array(pts.length); for (const c of chains) for (const i of c.l) seen[i] = 1;
  for (let i = 0; i < pts.length; i++) {
    if (seen[i] || next[i] < 0) continue;
    const l = walk(i); for (const k of l) seen[k] = 1;
    const line = l.map((k) => pts[k]), a = area(line); if (a > SCRAP) loops.push({ outer: line, holes: [] }); else if (a < -SCRAP) holes.push(line);
  }
  if (holes.length && !loops.length) loops.push({ outer: ring, holes: [] });
  for (const h of holes) loops.find((l) => within(h[0], l.outer))?.holes.push(h);
  return loops;
}

/** Какие связные части модели — сплошные тела: у каждого ребра два треугольника, обойдённые навстречу. Лоскут, вывеска и открытая миска крышек не получают. seat — номер вершины после сшивки совпадающих. */
export function bodies(verts: Float32Array, stride: number, tris: Uint32Array, part: Uint16Array, seat: Int32Array, count: number): { solid: Uint8Array; box: Float64Array } {
  const odd = new Int32Array(count), vol = new Float64Array(count), solid = new Uint8Array(count), box = new Float64Array(count * 6);
  for (let p = 0; p < count; p++) box.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], p * 6);
  const mix = (a: number, b: number) => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35); return h ^ (h >>> 13); }, ox = verts[0], oy = verts[1], oz = verts[2];
  for (let t = 0; t < tris.length; t += 3) {
    const p = part[tris[t]];
    for (let r = 0; r < 3; r++) {
      const a = seat[tris[t + r]], b = seat[tris[t + (r + 1) % 3]], v = tris[t + r] * stride;
      if (a !== b) odd[p] += a < b ? mix(a, b) : -mix(b, a);
      for (let q = 0; q < 3; q++) { const x = verts[v + q]; if (x < box[p * 6 + q]) box[p * 6 + q] = x; if (x > box[p * 6 + q + 3]) box[p * 6 + q + 3] = x; }
    }
    const a = tris[t] * stride, b = tris[t + 1] * stride, c = tris[t + 2] * stride, ax = verts[a] - ox, ay = verts[a + 1] - oy, az = verts[a + 2] - oz, bx = verts[b] - ox, by = verts[b + 1] - oy, bz = verts[b + 2] - oz, cx = verts[c] - ox, cy = verts[c + 1] - oy, cz = verts[c + 2] - oz;
    vol[p] += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  for (let p = 0; p < count; p++) solid[p] = odd[p] === 0 && vol[p] > 1e-6 ? 1 : 0;
  return { solid, box };
}

/** Дырка крупнее этой доли поверхности — уже не торец, а горло миски. */
const MOUTH = 0.18;
/**
 * Открытые торцы: у трубы их два, у гриба — низ ножки. Возвращает контуры таких дырок, номерами вершин по кругу: тело слева.
 * Миски, вывески и лоскуты остаются как есть.
 */
export function mouths(verts: Float32Array, stride: number, tris: Uint32Array, part: Uint16Array, seat: Int32Array, solid: Uint8Array): number[][] {
  const next = new Map<number, number>(), pair = new Set<number>(), skin = new Map<number, number>(), bad = new Set<number>(), N = seat.length, at = (i: number, q: number) => verts[i * stride + q];
  const cross = (a: number, b: number, c: readonly number[]) => { const u = [0, 1, 2].map((q) => at(a, q) - c[q]), w = [0, 1, 2].map((q) => at(b, q) - c[q]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  for (let t = 0; t < tris.length; t += 3) if (!solid[part[tris[t]]]) for (let r = 0; r < 3; r++) pair.add(seat[tris[t + r]] * N + seat[tris[t + (r + 1) % 3]]);
  if (!pair.size) return [];
  for (let t = 0; t < tris.length; t += 3) {
    const p = part[tris[t]]; if (solid[p]) continue;
    skin.set(p, (skin.get(p) ?? 0) + Math.hypot(...cross(tris[t + 1], tris[t + 2], [0, 1, 2].map((q) => at(tris[t], q)))) / 2);
    for (let r = 0; r < 3; r++) { const a = seat[tris[t + r]], b = seat[tris[t + (r + 1) % 3]]; if (a === b || pair.has(b * N + a)) continue; if (next.has(a)) bad.add(p); next.set(a, b); }
  }
  const out = new Map<number, number[][]>(), seen = new Set<number>(), open = new Map<number, number>();
  for (const from of next.keys()) {
    const p = part[from]; if (seen.has(from) || bad.has(p)) continue;
    const l: number[] = []; let i: number | undefined = from;
    for (; i !== undefined && !seen.has(i); i = next.get(i)) { seen.add(i); l.push(i); }
    if (i !== from || l.length < 3) { bad.add(p); continue; }
    const c = [0, 1, 2].map((q) => l.reduce((s, v) => s + at(v, q), 0) / l.length); let hole = 0;
    l.forEach((v, k) => { hole += Math.hypot(...cross(v, l[(k + 1) % l.length], c)) / 2; });
    open.set(p, (open.get(p) ?? 0) + hole); out.set(p, [...(out.get(p) ?? []), l]);
  }
  return [...out].flatMap(([p, l]) => (bad.has(p) || open.get(p)! > skin.get(p)! * MOUTH ? [] : l));
}

/** Внутри ли сплошного тела точка: сколько раз луч из неё пересёк поверхность. list — номера его треугольников. */
export function inside(verts: Float32Array, stride: number, tris: Uint32Array, list: readonly number[], x: number, y: number, z: number): boolean {
  // Косой луч: вдоль осей он ложился бы ровно на рёбра коробок.
  const dx = 0.5317, dy = 0.7313, dz = 0.4271; let hits = 0;
  for (const t of list) {
    const a = tris[t] * stride, b = tris[t + 1] * stride, c = tris[t + 2] * stride, ax = verts[a], ay = verts[a + 1], az = verts[a + 2];
    const ux = verts[b] - ax, uy = verts[b + 1] - ay, uz = verts[b + 2] - az, wx = verts[c] - ax, wy = verts[c + 1] - ay, wz = verts[c + 2] - az;
    const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-14) continue;
    const sx = x - ax, sy = y - ay, sz = z - az, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
    if ((wx * qx + wy * qy + wz * qz) / det > 0) hits++;
  }
  return (hits & 1) === 1;
}
