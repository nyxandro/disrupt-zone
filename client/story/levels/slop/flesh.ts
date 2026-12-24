/**
 * Лепка: капли-капсулы сливаются в одну гладкую «живую» поверхность без швов — руки-деревья, коты, сама рука-босс.
 * Поле расстояний считается по сетке, поверхность натягивается методом surface nets: ровная сетка, мало лишних треугольников.
 */
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

await MeshoptSimplifier.ready;

type V = readonly [number, number, number];
/** Капля от a до b с радиусами на концах. cut — выемка вместо выпуклости; k — своё слияние с соседями; s — сплющивание по осям. */
export interface Bulb { a: V; b?: V; ra: number; rb?: number; cut?: boolean; k?: number; s?: V }
export interface FleshOpt {
  /** Шаг сетки, м: мельче — глаже и дороже. */
  cell: number;
  /** Ширина сплава между каплями, м. */
  k: number;
  /** Мелкий рельеф: прибавка к поверхности в точке, м. */
  bump?(x: number, y: number, z: number): number;
  /** Какую долю треугольников оставить: где ровно, они лишние. */
  keep?: number;
}

class Field {
  private readonly d: Float64Array; private readonly n: number; private readonly cut: Uint8Array;
  constructor(list: readonly Bulb[], private readonly o: FleshOpt) {
    // Сперва выпуклости, потом выемки: порядок важен.
    const sorted = [...list].sort((p, q) => Number(p.cut ?? false) - Number(q.cut ?? false));
    this.n = sorted.length; this.d = new Float64Array(this.n * 13); this.cut = new Uint8Array(this.n);
    sorted.forEach((q, i) => {
      const s = q.s ?? [1, 1, 1], b = q.b ?? q.a, e: V = [(b[0] - q.a[0]) / s[0], (b[1] - q.a[1]) / s[1], (b[2] - q.a[2]) / s[2]];
      this.d.set([q.a[0], q.a[1], q.a[2], e[0], e[1], e[2], 1 / Math.max(1e-9, e[0] ** 2 + e[1] ** 2 + e[2] ** 2), q.ra, q.rb ?? q.ra, q.k ?? o.k, 1 / s[0], 1 / s[1], 1 / s[2]], i * 13);
      this.cut[i] = q.cut ? 1 : 0;
    });
  }
  at(x: number, y: number, z: number): number {
    const { d, n, cut } = this;
    let r = 1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 13, px = (x - d[o]) * d[o + 10], py = (y - d[o + 1]) * d[o + 11], pz = (z - d[o + 2]) * d[o + 12], ex = d[o + 3], ey = d[o + 4], ez = d[o + 5];
      let t = (px * ex + py * ey + pz * ez) * d[o + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = px - ex * t, qy = py - ey * t, qz = pz - ez * t, big = Math.max(d[o + 10], d[o + 11], d[o + 12]), v = (Math.sqrt(qx * qx + qy * qy + qz * qz) - (d[o + 7] + (d[o + 8] - d[o + 7]) * t)) / big, k = d[o + 9];
      if (cut[i]) { const h = Math.max(k - Math.abs(-r - v), 0) / k; r = Math.max(r, -v) + h * h * k * 0.25; }
      else if (r > 1e8) r = v;
      else { const h = Math.max(k - Math.abs(r - v), 0) / k; r = Math.min(r, v) - h * h * k * 0.25; }
    }
    return this.o.bump ? r - this.o.bump(x, y, z) : r;
  }
}

/** Расстояние до той же поверхности: по нему считаются тени в складках. */
export function distance(list: readonly Bulb[], o: FleshOpt): (x: number, y: number, z: number) => number { const f = new Field(list, o); return (x, y, z) => f.at(x, y, z); }

/** Готовая поверхность: position, normal, uv (u — вокруг оси Y без шва, v — доля высоты), index. */
export function flesh(list: readonly Bulb[], o: FleshOpt): THREE.BufferGeometry {
  const { cell, k } = o, f = new Field(list, o), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of list) if (!q.cut) for (const p of [[q.a, q.ra], [q.b ?? q.a, q.rb ?? q.ra]] as const) for (let i = 0; i < 3; i++) { const r = p[1] * (q.s?.[i] ?? 1) + k * 0.3 + cell * 2; lo[i] = Math.min(lo[i], p[0][i] - r); hi[i] = Math.max(hi[i], p[0][i] + r); }
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, sy = nx, sz = nx * ny;
  if (nx * ny * nz > 3e6) throw new Error(`FLESH_TOO_FINE: сетка ${nx}×${ny}×${nz} слишком мелкая, увеличь cell`);
  const v = new Float32Array(nx * ny * nz);
  for (let z = 0, n = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx;) {
    const r = f.at(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell);
    // Далеко от поверхности соседние узлы не считаем: знак у них точно тот же.
    const skip = Math.max(1, Math.min(nx - x, Math.floor(Math.abs(r) / cell * 0.8)));
    for (let i = 0; i < skip; i++) v[n++] = r;
    x += skip;
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [], C = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const n = x + y * sy + z * sz;
    let mask = 0;
    for (let i = 0; i < 8; i++) if (v[n + C[i]] < 0) mask |= 1 << i;
    if (mask === 0 || mask === 255) continue;
    let px = 0, py = 0, pz = 0, c = 0;
    for (const [a, b] of E) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const va = v[n + C[a]], t = va / (va - v[n + C[b]]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++;
    }
    id[n] = pos.length / 3; pos.push(lo[0] + (x + px / c) * cell, lo[1] + (y + py / c) * cell, lo[2] + (z + pz / c) * cell);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const n = x + y * sy + z * sz, s = v[n] < 0;
    if (s !== v[n + 1] < 0) quad(id[n], id[n - sy], id[n - sy - sz], id[n - sz], !s);
    if (s !== v[n + sy] < 0) quad(id[n], id[n - sz], id[n - 1 - sz], id[n - 1], !s);
    if (s !== v[n + sz] < 0) quad(id[n], id[n - 1], id[n - 1 - sy], id[n - sy], !s);
  }
  const nor = new Float32Array(pos.length), uv = new Float32Array((pos.length / 3) * 2), e = cell * 0.35, top = Math.max(1e-6, hi[1] - lo[1]);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], gx = f.at(x + e, y, z) - f.at(x - e, y, z), gy = f.at(x, y + e, z) - f.at(x, y - e, z), gz = f.at(x, y, z + e) - f.at(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    nor[i] = gx / l; nor[i + 1] = gy / l; nor[i + 2] = gz / l;
    uv[(i / 3) * 2] = 0.5 + 0.46 * Math.sin(Math.atan2(gx, gz) * 2 + y * 0.9); uv[(i / 3) * 2 + 1] = 0.02 + 0.96 * Math.min(1, Math.max(0, (y - lo[1]) / top));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return (o.keep ?? 0.34) < 1 ? slim(g, o.keep ?? 0.34) : g;
}
/** Прореживание: убирает грани там, где поверхность ровная, и выбрасывает осиротевшие вершины. */
function slim(g: THREE.BufferGeometry, keep: number): THREE.BufferGeometry {
  const P = g.getAttribute('position').array as Float32Array, N = g.getAttribute('normal').array as Float32Array, U = g.getAttribute('uv').array as Float32Array, ix = Uint32Array.from(g.index!.array);
  const [out] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, N, 3, [0.35, 0.35, 0.35], null, Math.ceil((ix.length * keep) / 3) * 3, 0.06), at = new Map<number, number>(), pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const idx = Array.from(out, (i) => { let k = at.get(i); if (k === undefined) { k = at.size; at.set(i, k); pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); uv.push(U[i * 2], U[i * 2 + 1]); } return k; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); r.setIndex(idx);
  return r;
}

const ready = new Map<string, THREE.BufferGeometry>();
/** Лепим один раз на вид. */
export function sculpt(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry { let g = ready.get(key); if (!g) { g = make(); ready.set(key, g); } return g; }
export const seeded = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };

export interface FingerOpt { /** Куда сгибается. */ bend?: V; /** Сгиб на сустав, рад. */ curl?: number; /** Утолщение суставов. */ knuckle?: number }
/** Палец каплями: три фаланги от основания; возвращает и кончик с направлением — туда садится ноготь. */
export function fingerBulbs(base: V, dir: V, len: number, r: number, o: FingerOpt = {}): { list: Bulb[]; tip: THREE.Vector3; dir: THREE.Vector3; back: THREE.Vector3 } {
  const d = new THREE.Vector3(...dir).normalize(), b = new THREE.Vector3(...(o.bend ?? [0, -1, 0])), axis = d.clone().cross(b);
  if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0);
  axis.normalize();
  const p = new THREE.Vector3(...base), list: Bulb[] = [], kn = o.knuckle ?? 1.12, V3 = (q: THREE.Vector3): V => [q.x, q.y, q.z];
  [0.42, 0.33, 0.25].forEach((l, i) => {
    if (i) d.applyAxisAngle(axis, o.curl ?? 0.25);
    const a = p.clone(), r0 = r * (1 - i * 0.14), r1 = r * (0.93 - i * 0.14);
    p.addScaledVector(d, len * l);
    list.push({ a: V3(a), b: V3(p), ra: r0, rb: r1 });
    if (i < 2) list.push({ a: V3(p), ra: r1 * kn });
  });
  return { list, tip: p, dir: d.clone(), back: axis.clone().cross(d).normalize().negate() };
}
/** Ноготь: выпуклая пластинка на тыльной стороне кончика. */
export function nailAt(tip: THREE.Vector3, dir: THREE.Vector3, back: THREE.Vector3, r: number): THREE.Matrix4 {
  const x = new THREE.Vector3().crossVectors(dir, back).normalize(), m = new THREE.Matrix4().makeBasis(x, dir, back.clone().normalize());
  return m.setPosition(tip.clone().addScaledVector(back, r * 0.62).addScaledVector(dir, r * 0.12));
}
export const nailShape = (r: number) => sculpt(`nail${r.toFixed(3)}`, () => { const g = new THREE.SphereGeometry(1, 8, 5); g.scale(r * 0.66, r * 0.95, r * 0.42); return g; });
