/**
 * Геометрия блоков карты: только видимые грани, рисунок в мировых метрах, свет в цвете вершин.
 * Грань режется по соседям (закрытое выбрасывается) и по общей мировой сетке, поэтому у соседних кусков
 * совпадают вершины и не бывает щелей.
 */
import { Color } from 'three';
import type { SurfaceMat } from '../../shared/maps/types';
import type { ExtraSkin, Sides } from './skins/types';
import type { BakeMap, Baker } from './bake';
import type { MapLook } from './looks/types';

/** Внешний вид грани: у пола, стены и верха один и тот же материал карты выглядит по-разному. */
export type SkinId = SurfaceMat | 'tileWall' | 'darkCeiling' | 'roof' | ExtraSkin;
export interface SkinScale { u: number; v: number }

const EPS = 1e-4;
const see = (m: SurfaceMat) => m !== 'glass' && m !== 'window' && m !== 'clip';

export type SidesOf = (m: SurfaceMat) => Sides[SurfaceMat];
/** Все виды грани, какие может дать материал карты: их размеры узнаём до счёта. */
export function skinsOf(mat: SurfaceMat, own: Sides[SurfaceMat]): SkinId[] {
  return see(mat) ? [mat, 'trim', 'roof', 'darkCeiling', 'tileWall', ...(own?.top ? [own.top] : []), ...(own?.bottom ? [own.bottom] : [])] : [];
}
/** Каким покрытием рисуется грань блока. */
export function skinFor(own: Sides[SurfaceMat], mat: SurfaceMat, axis: number, sign: number, y: number): SkinId {
  if (own) return (axis === 1 ? (sign > 0 ? own.top : own.bottom) : undefined) ?? mat;
  if (axis === 1) {
    if (sign > 0 && y > 3 && (mat === 'ceiling' || mat === 'wallDark')) return 'roof';
    if (mat === 'wallDark') return 'darkCeiling';
    if (mat === 'wall' || mat === 'wallAccent' || mat === 'brick') return 'trim';
    if (mat === 'tile' && sign > 0 && y > 0.5) return 'trim';
    return mat;
  }
  return mat === 'tile' ? 'tileWall' : mat;
}

class Bucket {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
}

/** Покрытия с большой площадью режем на куски карты, остальные рисуются целиком. */
const CHUNKED = new Set<SkinId>(['wall', 'ceiling', 'parquet', 'carpet', 'concrete', 'tile']);
/** Номер куска карты: невидимые куски не рисуются. Линии разреза идут по основным стенам. */
export type ChunkOf = (x: number, z: number) => number;
export const chunker = (cuts: MapLook['cuts']): ChunkOf => {
  const band = (v: number, lines: readonly number[]) => { let i = 0; while (i < lines.length && v > lines[i]) i++; return i; };
  return (x, z) => band(x, cuts.x) + band(z, cuts.z) * (cuts.x.length + 1);
};

interface Face { axis: number; A: number; B: number; p: number; n: number[]; us: number[]; vs: number[]; open: Uint8Array; at(i: number, j: number): number }
const tint = new Color();
/** Свет в узлах грани; после замера соседние узлы одного открытого куска усредняются, чтобы убрать крап от малого числа лучей. */
function bakeGrid(baker: Baker, { axis, A, B, p, n, us, vs, open, at }: Face): Float32Array {
  const nu = us.length, nv = vs.length, used = new Uint8Array(nu * nv);
  let raw = new Float32Array(nu * nv * 3), out = new Float32Array(raw.length);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    // Пробу отодвигаем внутрь открытой части, иначе вершина в углу меряет свет внутри соседней стены.
    const a = open[at(i, j)], b = open[at(i - 1, j)], c = open[at(i, j - 1)], d = open[at(i - 1, j - 1)];
    if (!(a || b || c || d)) continue;
    const S = [0, 0, 0]; S[axis] = p; S[A] = us[i] + Math.sign(a - b + c - d) * 0.04; S[B] = vs[j] + Math.sign(a + b - c - d) * 0.04;
    baker.sample(S[0], S[1], S[2], n[0], n[1], n[2], tint).toArray(raw, (i + j * nu) * 3); used[i + j * nu] = 1;
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = i + j * nu; if (!used[k]) continue;
      let w = 2, r = raw[k * 3] * 2, g = raw[k * 3 + 1] * 2, b = raw[k * 3 + 2] * 2;
      // Чем дальше соседний узел, тем меньше он знает о свете здесь.
      const mix = (ii: number, jj: number, ok: number, dist: number) => { const q = ii + jj * nu; if (!ok || !used[q]) return; const f = 1 / (1 + dist * 1.6); w += f; r += raw[q * 3] * f; g += raw[q * 3 + 1] * f; b += raw[q * 3 + 2] * f; };
      if (i > 0) mix(i - 1, j, open[at(i - 1, j)] | open[at(i - 1, j - 1)], us[i] - us[i - 1]);
      if (i < nu - 1) mix(i + 1, j, open[at(i, j)] | open[at(i, j - 1)], us[i + 1] - us[i]);
      if (j > 0) mix(i, j - 1, open[at(i, j - 1)] | open[at(i - 1, j - 1)], vs[j] - vs[j - 1]);
      if (j < nv - 1) mix(i, j + 1, open[at(i, j)] | open[at(i - 1, j)], vs[j + 1] - vs[j]);
      out[k * 3] = r / w; out[k * 3 + 1] = g / w; out[k * 3 + 2] = b / w;
    }
    [raw, out] = [out, raw];
  }
  return raw;
}

/** Готовая сетка одного покрытия простыми массивами: считается и в фоновом потоке. */
export interface BlockMesh { skin: SkinId; pos: Float32Array; nor: Float32Array; uv: Float32Array; col: Float32Array; idx: Uint32Array }

export function buildBlocks(map: BakeMap, baker: Baker, sidesOf: SidesOf, scaleOf: (s: SkinId) => SkinScale, step: number, chunkOf: ChunkOf): BlockMesh[] {
  const buckets = new Map<string, { skin: SkinId; b: Bucket }>();
  const { min: lo, max: hi } = map.bounds;
  const boxes = map.boxes;
  const cover: number[][] = [];

  for (const box of boxes) {
    if (!see(box.mat)) continue;
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
      const p = sign > 0 ? box.max[axis] : box.min[axis];
      // Наружные стороны здания изнутри не увидеть.
      if (axis === 1 ? (sign < 0 && p < 0) || p > hi[1] - 0.6 && sign > 0 : sign > 0 ? p > hi[axis] - 0.25 : p < lo[axis] + 0.25) continue;
      const A = axis === 0 ? 2 : 0, B = axis === 1 ? 2 : 1;
      const a0 = box.min[A], a1 = box.max[A], b0 = box.min[B], b1 = box.max[B];
      cover.length = 0;
      const as = new Set([a0, a1]), bs = new Set([b0, b1]);
      for (const c of boxes) {
        if (c === box || !see(c.mat)) continue;
        if (sign > 0 ? c.min[axis] > p + EPS || c.max[axis] < p + 10 * EPS : c.max[axis] < p - EPS || c.min[axis] > p - 10 * EPS) continue;
        if (c.min[A] >= a1 - EPS || c.max[A] <= a0 + EPS || c.min[B] >= b1 - EPS || c.max[B] <= b0 + EPS) continue;
        cover.push([c.min[A], c.max[A], c.min[B], c.max[B]]);
        for (const v of [c.min[A], c.max[A]]) if (v > a0 + EPS && v < a1 - EPS) as.add(v);
        for (const v of [c.min[B], c.max[B]]) if (v > b0 + EPS && v < b1 - EPS) bs.add(v);
      }
      const grid = (s: Set<number>, from: number, to: number) => {
        for (let v = Math.ceil((from + EPS) / step) * step; v < to - EPS; v += step) s.add(v);
        const list = [...s].sort((x, y) => x - y);
        return list.filter((v, i) => i === 0 || v - list[i - 1] > 2e-3);
      };
      const us = grid(as, a0, a1), vs = grid(bs, b0, b1);
      const nu = us.length, nv = vs.length;
      const open = new Uint8Array((nu + 1) * (nv + 1));
      const at = (i: number, j: number) => (i + 1) + (j + 1) * (nu + 1);
      for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) {
        const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2;
        if (!cover.some((c) => cu > c[0] && cu < c[1] && cv > c[2] && cv < c[3])) open[at(i, j)] = 1;
      }
      const skin = skinFor(sidesOf(box.mat), box.mat, axis, sign, p), sc = scaleOf(skin);
      const n = [0, 0, 0]; n[axis] = sign;
      const light = bakeGrid(baker, { axis, A, B, p, n, us, vs, open, at });
      const ids = new Map<string, Map<number, number>>();
      const vert = (key: string, b: Bucket, i: number, j: number) => {
        let m = ids.get(key); if (!m) { m = new Map(); ids.set(key, m); }
        const k = i + j * nu; const known = m.get(k); if (known !== undefined) return known;
        const P = [0, 0, 0]; P[axis] = p; P[A] = us[i]; P[B] = vs[j];
        const id = b.pos.length / 3;
        b.pos.push(P[0], P[1], P[2]); b.nor.push(n[0], n[1], n[2]); b.col.push(light[k * 3], light[k * 3 + 1], light[k * 3 + 2]);
        b.uv.push(P[A] / sc.u, P[B] / sc.v);
        m.set(k, id); return id;
      };
      // Для осей (z,y), (x,z), (x,y) поворот тройки разный — отсюда выбор обхода.
      const flip = (axis === 2 ? sign > 0 : sign < 0);
      for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) {
        if (!open[at(i, j)]) continue;
        const C = [0, 0, 0]; C[axis] = p; C[A] = (us[i] + us[i + 1]) / 2; C[B] = (vs[j] + vs[j + 1]) / 2;
        const key = CHUNKED.has(skin) ? `${skin}|${chunkOf(C[0], C[2])}` : skin;
        let e = buckets.get(key); if (!e) { e = { skin, b: new Bucket() }; buckets.set(key, e); }
        const v00 = vert(key, e.b, i, j), v10 = vert(key, e.b, i + 1, j), v11 = vert(key, e.b, i + 1, j + 1), v01 = vert(key, e.b, i, j + 1);
        // Диагональ проводим по более ровной паре яркостей: тени в углах без зубцов.
        const l = (v: number) => e.b.col[v * 3 + 1];
        const cross = Math.abs(l(v00) - l(v11)) > Math.abs(l(v10) - l(v01));
        if (flip) { if (cross) e.b.idx.push(v00, v10, v01, v10, v11, v01); else e.b.idx.push(v00, v10, v11, v00, v11, v01); }
        else if (cross) e.b.idx.push(v00, v01, v10, v10, v01, v11); else e.b.idx.push(v00, v11, v10, v00, v01, v11);
      }
    }
  }
  return [...buckets.values()].map(({ skin, b }) => ({
    skin, pos: Float32Array.from(b.pos), nor: Float32Array.from(b.nor), uv: Float32Array.from(b.uv), col: Float32Array.from(b.col), idx: Uint32Array.from(b.idx),
  }));
}
