/**
 * Раскол модели на куски. Пространство делится между зёрнами: каждая точка принадлежит ближайшему, поэтому куски
 * выпуклые и точно прилегают друг к другу. Треугольники на границе режутся по ней, а срез закрывается крышкой —
 * кусок получается сплошным, с видимой древесиной, поролоном или потрохами внутри.
 */
import * as THREE from 'three';
import { bodies, facet, inside, mouths, seal, type Facet, type Loop } from './caps';

/** Чисел на вершину: место 3, нормаль 3, цвет 3, шероховатость и металл 2, развёртка 2. */
export const STRIDE = 13;

/** Модель предмета россыпью треугольников в мировых координатах. */
export interface Soup {
  verts: Float32Array; tris: Uint32Array;
  /** Номер материала каждого треугольника: 0 — крашеное без картинки, дальше — с картинками. skins — сколько их всего. */
  skin: Uint8Array;
  skins: number;
  box: THREE.Box3;
}
export interface Shard {
  /** Середина куска в мире; вершины лежат относительно неё. */
  x: number; y: number; z: number;
  hx: number; hy: number; hz: number;
  verts: Float32Array;
  /** Треугольники по материалам: [0] — крашеное и срезы. */
  tris: number[][];
}
export interface Cap { r: number; g: number; b: number; rough: number; metal: number; /** Предмет цельный: сердцевину закрываем всю, а не только кромку. */ full: boolean; /** Свет на срезе по нормали; пишет в out с места o. */ light(nx: number, ny: number, nz: number, out: Float32Array, o: number): void }

/** Насколько близко к границе точка считается лежащей на ней (в квадратах расстояний). */
const EPS = 1e-7;
/** Части одной модели ближе этого держатся вместе. */
const GLUE = 0.012;

/** Растущий буфер вершин одной части куска; used — сколько чисел занято. */
interface Buf { verts: Float32Array; used: number; tris: number[][]; box: number[] }
const newBuf = (skins: number): Buf => ({ verts: new Float32Array(28 * STRIDE), used: 0, tris: Array.from({ length: skins }, () => []), box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] });
/** Место ещё под n вершин: возвращает, с какого числа писать. */
const room = (b: Buf, n: number): number => {
  const at = b.used; b.used += n * STRIDE;
  if (b.used > b.verts.length) { const more = new Float32Array(Math.max(b.used, b.verts.length * 2)); more.set(b.verts); b.verts = more; }
  return at;
};
const grow = (b: number[], x: number, y: number, z: number) => {
  if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z;
  if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z;
};

/** Рабочие многоугольники резки: треугольник, срезанный десятком плоскостей, больше шестнадцати вершин не набирает. */
const ROOM = 24;
let cur = new Float64Array(ROOM * STRIDE), alt = new Float64Array(ROOM * STRIDE);
const sides = new Float64Array(ROOM);

/** Дольше этого без передышки не считаем, мс: раскол большого предмета растягивается на несколько кадров. */
const SLICE = 1.2;
/** Пора ли прерваться. Прерываться можно только там, где общие рабочие переменные модулей никому не нужны. */
export class Pace {
  private from = performance.now();
  get due(): boolean { return performance.now() - this.from > SLICE; }
  /** Работа продолжена в новом кадре. */
  go(): void { this.from = performance.now(); }
}

/** seeds — по три числа; w — растяжение осей: доска колется вдоль волокон, если вдоль них расстояния короче. cap = null — предмет полый. Каждый yield — место, где можно прерваться до следующего кадра. */
export function* fracture(s: Soup, seeds: readonly number[], w: readonly [number, number, number], cap: Cap | null, pace: Pace): Generator<void, Shard[]> {
  const shell = yield* components(s, pace), { solid, box, s: full, part, seat } = cap?.full ? stop(s, shell, cap) : { solid: null, box: null, s, ...shell };
  const { verts: V, tris: T, skins, skin: paint } = full, n = seeds.length / 3, nv = V.length / STRIDE, nt = T.length / 3;
  const wx = w[0] * w[0], wy = w[1] * w[1], wz = w[2] * w[2];
  // Граница ячеек k и j — плоскость: f(x) = разность квадратов расстояний, внутри k она положительна.
  const planes = new Float64Array(n * n * 4);
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) {
    const a = k * 3, b = j * 3, o = (k * n + j) * 4;
    planes[o] = 2 * wx * (seeds[a] - seeds[b]); planes[o + 1] = 2 * wy * (seeds[a + 1] - seeds[b + 1]); planes[o + 2] = 2 * wz * (seeds[a + 2] - seeds[b + 2]);
    planes[o + 3] = wx * (seeds[b] ** 2 - seeds[a] ** 2) + wy * (seeds[b + 1] ** 2 - seeds[a + 1] ** 2) + wz * (seeds[b + 2] ** 2 - seeds[a + 2] ** 2);
  }
  const cell = new Uint8Array(nv), local = new Int32Array(nv).fill(-1);
  for (let i = 0; i < nv; i++) {
    if ((i & 511) === 511 && pace.due) { yield; pace.go(); }
    const x = V[i * STRIDE], y = V[i * STRIDE + 1], z = V[i * STRIDE + 2]; let best = Infinity;
    for (let k = 0; k < n; k++) { const a = x - seeds[k * 3], b = y - seeds[k * 3 + 1], c = z - seeds[k * 3 + 2], d = a * a * wx + b * b * wy + c * c * wz; if (d < best) { best = d; cell[i] = k; } }
  }

  // У каждой ячейки свои части исходной модели: столешница, ножка, клавиша.
  const cells: Map<number, Buf>[] = Array.from({ length: n }, () => new Map());
  const bufOf = (k: number, p: number) => { let b = cells[k].get(p); if (!b) cells[k].set(p, (b = newBuf(skins))); return b; };
  /** Отрезки срезов: ячейка, соседка, часть. */
  const cuts = new Map<number, number[]>();

  /** Часть треугольника, доставшаяся ячейке k; whole — вершины треугольника в общем массиве. */
  const carve = (k: number, whole: readonly number[], p: number, skin: number) => {
    let m = 3, touched = 0, cut = 0;
    const A0 = whole[0] * STRIDE, B0 = whole[1] * STRIDE, C0 = whole[2] * STRIDE;
    // Чужих ячеек у треугольника почти всегда больше, чем своих: отсеиваем их раньше, чем копировать вершины.
    for (let j = 0; j < n; j++) {
      if (j === k) continue;
      const o = (k * n + j) * 4, px = planes[o], py = planes[o + 1], pz = planes[o + 2], pd = planes[o + 3];
      const f = px * V[A0] + py * V[A0 + 1] + pz * V[A0 + 2] + pd, g = px * V[B0] + py * V[B0 + 1] + pz * V[B0 + 2] + pd, h = px * V[C0] + py * V[C0 + 1] + pz * V[C0 + 2] + pd;
      if (f <= EPS && g <= EPS && h <= EPS) return;
      if (f < -EPS || g < -EPS || h < -EPS) cut |= 1 << j;
    }
    for (let i = 0; i < STRIDE; i++) { cur[i] = V[A0 + i]; cur[STRIDE + i] = V[B0 + i]; cur[2 * STRIDE + i] = V[C0 + i]; }
    for (let j = 0; j < n; j++) {
      if (!(cut & (1 << j))) continue;
      const o = (k * n + j) * 4, px = planes[o], py = planes[o + 1], pz = planes[o + 2], pd = planes[o + 3];
      let inside = 0, outside = 0;
      for (let v = 0; v < m; v++) { const f = (sides[v] = px * cur[v * STRIDE] + py * cur[v * STRIDE + 1] + pz * cur[v * STRIDE + 2] + pd); if (f > EPS) inside++; else if (f < -EPS) outside++; }
      if (!inside) return;
      if (!outside) continue;
      let q = 0;
      for (let v = 0; v < m; v++) {
        const u = v + 1 === m ? 0 : v + 1, f = sides[v], g = sides[u];
        if (f >= -EPS) { for (let i = 0; i < STRIDE; i++) alt[q * STRIDE + i] = cur[v * STRIDE + i]; q++; }
        if ((f > EPS && g < -EPS) || (f < -EPS && g > EPS)) { const t = f / (f - g); for (let i = 0; i < STRIDE; i++) { const a = cur[v * STRIDE + i]; alt[q * STRIDE + i] = a + (cur[u * STRIDE + i] - a) * t; } q++; }
      }
      const swap = cur; cur = alt; alt = swap; m = q; touched |= 1 << j;
    }
    const b = bufOf(k, p), from = room(b, m), base = from / STRIDE, list = b.tris[skin], out = b.verts;
    for (let i = 0; i < m * STRIDE; i++) out[from + i] = cur[i];
    for (let o = 0; o < m * STRIDE; o += STRIDE) grow(b.box, cur[o], cur[o + 1], cur[o + 2]);
    for (let i = 1; i < m - 1; i++) list.push(base, base + i, base + i + 1);
    // Рёбра, лёгшие на границу, — контур будущей крышки.
    for (let j = 0; j < n; j++) {
      if (!(touched & (1 << j))) continue;
      const o = (k * n + j) * 4, on = (v: number) => Math.abs(planes[o] * cur[v * STRIDE] + planes[o + 1] * cur[v * STRIDE + 1] + planes[o + 2] * cur[v * STRIDE + 2] + planes[o + 3]) <= EPS;
      for (let v = 0; v < m; v++) {
        const u = v + 1 === m ? 0 : v + 1;
        if (!on(v) || !on(u)) continue;
        const key = (k * 64 + j) * 65536 + p; let l = cuts.get(key); if (!l) cuts.set(key, (l = []));
        // Направление — для крышки: у неё общее с поверхностью ребро обходится навстречу.
        l.push(cur[u * STRIDE], cur[u * STRIDE + 1], cur[u * STRIDE + 2], cur[v * STRIDE], cur[v * STRIDE + 1], cur[v * STRIDE + 2]);
      }
    }
  };

  const tri = [0, 0, 0];
  for (let t = 0; t < nt; t++) {
    if ((t & 63) === 63 && pace.due) { yield; pace.go(); }
    const a = (tri[0] = T[t * 3]), b = (tri[1] = T[t * 3 + 1]), c = (tri[2] = T[t * 3 + 2]), k = cell[a], p = part[a], skin = paint[t];
    if (cell[b] !== k || cell[c] !== k) { for (let j = 0; j < n; j++) carve(j, tri, p, skin); continue; }
    const buf = bufOf(k, p), list = buf.tris[skin];
    for (let r = 0; r < 3; r++) {
      const i = tri[r];
      if (local[i] < 0) { const o = i * STRIDE, to = room(buf, 1), out = buf.verts; local[i] = to / STRIDE; for (let q = 0; q < STRIDE; q++) out[to + q] = V[o + q]; grow(buf.box, V[o], V[o + 1], V[o + 2]); }
      list.push(local[i]);
    }
  }
  if (cap) {
    const toward = (k: number, j: number) => [0, 1, 2].map((q) => (seeds[j * 3 + q] - seeds[k * 3 + q]) * w[q] * w[q]) as [number, number, number];
    const mid = s.box.getCenter(new THREE.Vector3()), reach = s.box.getSize(new THREE.Vector3()).length() / 2 + 0.05, facets = new Map<number, Facet | null>(), own = new Map<number, number[]>();
    /** Треугольники сплошного тела: нужны, только если какая-то грань целиком ушла внутрь него. */
    const bulk = (p: number) => { let l = own.get(p); if (!l) { own.set(p, (l = [])); for (let t = 0; t < nt; t++) if (part[T[t * 3]] === p) l.push(t * 3); } return l; };
    for (let k = 0; k < n; k++) for (const [p, buf] of cells[k]) for (let j = 0; j < n; j++) {
      if (j === k) continue;
      const seg = cuts.get((k * 64 + j) * 65536 + p);
      if (!seg && !solid?.[p]) continue;
      if (pace.due) { yield; pace.go(); }
      let loops: Loop[] | null = null, f: Facet | null | undefined = null;
      if (solid?.[p]) {
        f = facets.get(k * 64 + j); if (f === undefined) facets.set(k * 64 + j, (f = facet(planes, n, k, j, mid, reach)));
        const e = p * 6; if (f) loops = seal(f, seg, (x, y, z) => x > box[e] && x < box[e + 3] && y > box[e + 1] && y < box[e + 4] && z > box[e + 2] && z < box[e + 5] && inside(V, STRIDE, T, bulk(p), x, y, z));
      }
      if (f && loops) for (const l of loops) lid(buf, f.o, f.N, f.A, f.B, [...l.outer, ...l.holes.flat()], THREE.ShapeUtils.triangulateShape(l.outer, l.holes), cap);
      else if (seg) plug(buf, seg, ...toward(k, j), cap);
    }
  }

  const out: Shard[] = [];
  for (const parts of cells) out.push(...join([...parts.values()], skins));
  return out;
}

/** Заткнуть открытые торцы труб и ножек цветом скола: без них тело не сплошное, и крышки его срезов обрывались бы у края. */
function stop(s: Soup, { part, seat, count }: Shell, cap: Cap): Shell & { s: Soup; solid: Uint8Array; box: Float64Array } {
  const was = bodies(s.verts, STRIDE, s.tris, part, seat, count), rings = mouths(s.verts, STRIDE, s.tris, part, seat, was.solid);
  if (!rings.length) return { s, part, seat, count, ...was };
  const nv = s.verts.length / STRIDE, more = rings.reduce((k, l) => k + l.length, 0), verts = new Float32Array(s.verts.length + (more + rings.length) * STRIDE), tris = new Uint32Array(s.tris.length + more * 3), skin = new Uint8Array(s.skin.length + more), parts = new Uint16Array(nv + more + rings.length), seats = new Int32Array(nv + more + rings.length);
  verts.set(s.verts); tris.set(s.tris); skin.set(s.skin); parts.set(part); seats.set(seat);
  let v = nv, t = s.tris.length;
  for (const l of rings) {
    const mid = v + l.length, at = (i: number) => N.fromArray(s.verts, l[i % l.length] * STRIDE);
    C.set(0, 0, 0); l.forEach((_, i) => C.add(at(i))); C.divideScalar(l.length); A.set(0, 0, 0);
    // Наружу от тела: контур обходит его слева, заглушка — навстречу.
    l.forEach((_, i) => { B.copy(at(i + 1)).sub(C); A.add(B.cross(at(i).sub(C))); }); A.normalize();
    for (let i = 0; i <= l.length; i++) { const p = i < l.length ? at(i) : C; verts.set([p.x, p.y, p.z, A.x, A.y, A.z, cap.r, cap.g, cap.b, cap.rough, cap.metal, 0, 0], (v + i) * STRIDE); parts[v + i] = part[l[0]]; seats[v + i] = i < l.length ? l[i] : mid; }
    for (let i = 0; i < l.length; i++) { tris[t++] = v + ((i + 1) % l.length); tris[t++] = v + i; tris[t++] = mid; }
    v = mid + 1;
  }
  return { s: { ...s, verts, tris, skin }, part: parts, seat: seats, count, ...bodies(verts, STRIDE, tris, parts, seats, count) };
}

/** Из частей, которые друг друга касаются, — один кусок; ножка отдельно от ножки — два. */
function join(parts: Buf[], skins: number): Shard[] {
  const out: Shard[] = [], left = parts.filter((b) => b.used > 0);
  while (left.length) {
    const group = [left.pop()!];
    for (let g = 0; g < group.length; g++) for (let i = left.length - 1; i >= 0; i--) {
      const a = group[g].box, b = left[i].box;
      if (a[0] - GLUE < b[3] && b[0] - GLUE < a[3] && a[1] - GLUE < b[4] && b[1] - GLUE < a[4] && a[2] - GLUE < b[5] && b[2] - GLUE < a[5]) group.push(...left.splice(i, 1));
    }
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], verts = new Float32Array(group.reduce((n, b) => n + b.used, 0)), tris: number[][] = Array.from({ length: skins }, () => []);
    for (const b of group) { grow(box, b.box[0], b.box[1], b.box[2]); grow(box, b.box[3], b.box[4], b.box[5]); }
    const x = (box[0] + box[3]) / 2, y = (box[1] + box[4]) / 2, z = (box[2] + box[5]) / 2;
    let at = 0;
    for (const b of group) {
      const base = at / STRIDE;
      verts.set(b.used === b.verts.length ? b.verts : b.verts.subarray(0, b.used), at);
      for (const end = at + b.used; at < end; at += STRIDE) { verts[at] -= x; verts[at + 1] -= y; verts[at + 2] -= z; }
      for (let k = 0; k < skins; k++) { const to = tris[k]; for (const i of b.tris[k]) to.push(base + i); }
    }
    out.push({ x, y, z, hx: (box[3] - box[0]) / 2, hy: (box[4] - box[1]) / 2, hz: (box[5] - box[2]) / 2, verts, tris });
  }
  return out;
}

/** Связные части модели: вершины в одной точке считаются одной, seat — её номер. part — номер части для каждой вершины. */
interface Shell { part: Uint16Array; seat: Int32Array; count: number }
function* components(s: Soup, pace: Pace): Generator<void, Shell> {
  const { verts: V, tris: T, box } = s, n = V.length / STRIDE, up = new Int32Array(n), first = new Map<number, number>();
  const q = 4000 / Math.max(0.05, box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
  for (let i = 0; i < n; i++) {
    if ((i & 511) === 511 && pace.due) { yield; pace.go(); }
    const o = i * STRIDE, key = Math.round((V[o] - box.min.x) * q) + 4096 * (Math.round((V[o + 1] - box.min.y) * q) + 4096 * Math.round((V[o + 2] - box.min.z) * q));
    const was = first.get(key);
    if (was === undefined) { first.set(key, i); up[i] = i; } else up[i] = was;
  }
  const seat = up.slice(), root = (i: number) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let t = 0; t < T.length; t += 3) { const a = root(T[t]); up[root(T[t + 1])] = a; up[root(T[t + 2])] = a; }
  const id = new Map<number, number>(), out = new Uint16Array(n);
  for (let i = 0; i < n; i++) { const r = root(i); let k = id.get(r); if (k === undefined) id.set(r, (k = id.size)); out[i] = k; }
  return { part: out, seat, count: id.size };
}

const N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), tint = new Float32Array(3);
/** Плоский многоугольник крышки: точки в осях a × b = n от места at. */
function lid(b: Buf, at: THREE.Vector3, n: THREE.Vector3, a: THREE.Vector3, c: THREE.Vector3, loop: readonly THREE.Vector2[], tris: readonly number[][], cap: Cap): void {
  cap.light(n.x, n.y, n.z, tint, 0);
  let o = room(b, loop.length); const base = o / STRIDE, V = b.verts;
  for (const p of loop) {
    const x = at.x + a.x * p.x + c.x * p.y, y = at.y + a.y * p.x + c.y * p.y, z = at.z + a.z * p.x + c.z * p.y;
    // Развёртка среза остаётся нулевой: рисунок на нём считается по месту.
    V[o] = x; V[o + 1] = y; V[o + 2] = z; V[o + 3] = n.x; V[o + 4] = n.y; V[o + 5] = n.z; V[o + 6] = cap.r * tint[0]; V[o + 7] = cap.g * tint[1]; V[o + 8] = cap.b * tint[2]; V[o + 9] = cap.rough; V[o + 10] = cap.metal;
    o += STRIDE; grow(b.box, x, y, z);
  }
  for (const [i, j, k] of tris) {
    // a × b = n: обход против часовой в этих осях смотрит наружу.
    const p = loop[i], q = loop[j], r = loop[k], ccw = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0;
    b.tris[0].push(base + i, base + (ccw ? j : k), base + (ccw ? k : j));
  }
}
/**
 * Крышка среза части, которая не сплошное тело: миски с открытым дном, вывески, лоскута. Замкнутый контур закрываем как есть; если контур обрывается на границе с третьим куском,
 * берём выпуклую оболочку концов: части моделей почти все выпуклые, а граница ячеек прямая.
 */
function plug(b: Buf, seg: number[], nx: number, ny: number, nz: number, cap: Cap): void {
  N.set(nx, ny, nz).normalize();
  A.set(Math.abs(N.y) > 0.9 ? 1 : 0, Math.abs(N.y) > 0.9 ? 0 : 1, 0).cross(N).normalize(); B.crossVectors(N, A);
  const ox = seg[0], oy = seg[1], oz = seg[2], pts: THREE.Vector2[] = [], ids = new Map<string, number>(), next = new Map<number, number[]>();
  const point = (o: number) => {
    const x = seg[o] - ox, y = seg[o + 1] - oy, z = seg[o + 2] - oz, u = x * A.x + y * A.y + z * A.z, v = x * B.x + y * B.y + z * B.z, key = `${Math.round(u * 2e4)},${Math.round(v * 2e4)}`;
    let i = ids.get(key); if (i === undefined) { i = pts.length; pts.push(new THREE.Vector2(u, v)); ids.set(key, i); next.set(i, []); }
    return i;
  };
  for (let o = 0; o < seg.length; o += 6) { const i = point(o), j = point(o + 3); if (i !== j && !next.get(i)!.includes(j)) { next.get(i)!.push(j); next.get(j)!.push(i); } }
  const loose: THREE.Vector2[] = [], seen = new Uint8Array(pts.length);
  const at = new THREE.Vector3(ox, oy, oz), face = (loop: THREE.Vector2[], tris: number[][]) => lid(b, at, N, A, B, loop, tris, cap);
  for (let i = 0; i < pts.length; i++) {
    if (seen[i]) continue;
    const chain = [i]; seen[i] = 1;
    let closed = next.get(i)!.length === 2;
    for (let q = 0; q < chain.length; q++) for (const j of next.get(chain[q])!) { if (next.get(j)!.length !== 2) closed = false; if (!seen[j]) { seen[j] = 1; chain.push(j); } }
    if (!closed || chain.length < 3) { for (const j of chain) loose.push(pts[j]); continue; }
    const loop = [pts[i]];
    for (let prev = -1, at = i; ;) { const [p, q] = next.get(at)!, to = p === prev ? q : p; if (to === i || loop.length > chain.length) break; loop.push(pts[to]); prev = at; at = to; }
    if (loop.length > 2) face(loop, THREE.ShapeUtils.triangulateShape(loop, []));
  }
  const h = hull(loose);
  if (h.length > 2) face(h, h.slice(2).map((_, i) => [0, i + 1, i + 2]));
}

function hull(p: THREE.Vector2[]): THREE.Vector2[] {
  if (p.length < 3) return [];
  p.sort((a, b) => a.x - b.x || a.y - b.y);
  const turn = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), half = (l: THREE.Vector2[]) => {
    const o: THREE.Vector2[] = [];
    for (const c of l) { while (o.length > 1 && turn(o[o.length - 2], o[o.length - 1], c) <= 1e-9) o.pop(); o.push(c); }
    o.pop(); return o;
  };
  return [...half(p), ...half([...p].reverse())];
}

/**
 * Зёрна: точки на поверхности, разнесённые как можно дальше друг от друга, плюс несколько рядом с местом удара,
 * чтобы там раскрошилось мельче. rnd — своя случайность предмета: побитый и потом разбитый, он колется одинаково.
 */
export function sow(s: Soup, count: number, near: number, hit: readonly [number, number, number], w: readonly [number, number, number], rnd: () => number): number[] {
  const { verts: V, tris: T } = s, nt = T.length / 3, area = new Float32Array(nt), out: number[] = [];
  let sum = 0;
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3] * STRIDE, b = T[t * 3 + 1] * STRIDE, c = T[t * 3 + 2] * STRIDE;
    A.set(V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]); B.set(V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]);
    area[t] = sum += N.crossVectors(A, B).length();
  }
  const size = s.box.getSize(new THREE.Vector3()), reach = Math.max(0.05, Math.min(0.3, size.length() * 0.16));
  const drop = () => {
    const x = rnd() * sum; let lo = 0, hi = nt - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < x) lo = m + 1; else hi = m; }
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const a = T[lo * 3] * STRIDE, b = T[lo * 3 + 1] * STRIDE, c = T[lo * 3 + 2] * STRIDE;
    return [0, 1, 2].map((q) => V[a + q] + (V[b + q] - V[a + q]) * u + (V[c + q] - V[a + q]) * v);
  };
  for (let i = 0; i < near; i++) for (let q = 0; q < 3; q++) {
    // Рядом с ударом, но не вылезая из предмета.
    const lo = s.box.min.getComponent(q), hi = s.box.max.getComponent(q), k = i === 0 ? 0 : reach;
    out.push(Math.min(hi, Math.max(lo, hit[q] + (rnd() * 2 - 1) * k)));
  }
  while (out.length / 3 < count) {
    let best = drop(), far = -1;
    for (let i = 0; i < 14; i++) {
      const p = drop(); let d = Infinity;
      for (let k = 0; k < out.length; k += 3) d = Math.min(d, ((p[0] - out[k]) * w[0]) ** 2 + ((p[1] - out[k + 1]) * w[1]) ** 2 + ((p[2] - out[k + 2]) * w[2]) ** 2);
      if (d > far) { far = d; best = p; }
    }
    out.push(...best);
  }
  return out;
}
