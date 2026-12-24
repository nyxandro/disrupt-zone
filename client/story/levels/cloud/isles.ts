/**
 * Вид островов: гладкая плита с кольцевой мостовой, под ней — перевёрнутый датацентр, сужающийся к золотому шпилю, а вокруг облачная пена.
 * Верх мостовой лежит ровно на высоте столкновений, сами полосы столкновений прячет живость уровня.
 */
import * as THREE from 'three';
import type { Decor } from '../../../world/looks/types';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { FIXED, isleOf, type Isle, type IsleKind } from '../../../../shared/story/levels/cloud/isles';
import { BAND, COURSE, GOLD, courseV, paving, roseUv, sideV } from './art';
import { dice, puffCloud, type Puff } from './puffs';

interface Rim { x: number; z: number; nx: number; nz: number; /** Доля длины края. */ u: number }
/** Точки края через равные промежутки; последняя совпадает с первой. */
function rim(i: Isle, seg: number): { pts: Rim[]; len: number } {
  const raw: [number, number][] = [], N = 360, e = 2 / i.n, sgn = (v: number) => Math.sign(v) * Math.abs(v) ** e;
  for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2; raw.push([i.rx * sgn(Math.cos(a)), i.rz * sgn(Math.sin(a))]); }
  const at = [0]; for (let k = 1; k <= N; k++) at.push(at[k - 1] + Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1]));
  const len = at[N], pts: Rim[] = [];
  for (let s = 0, k = 1; s <= seg; s++) {
    const d = (s / seg) * len; while (k < N && at[k] < d) k++;
    const t = (d - at[k - 1]) / Math.max(1e-6, at[k] - at[k - 1]), x = raw[k - 1][0] + (raw[k][0] - raw[k - 1][0]) * t, z = raw[k - 1][1] + (raw[k][1] - raw[k - 1][1]) * t;
    // Нормаль овала — по градиенту, а не по отрезку: край блестит ровно.
    const gx = Math.sign(x) * (Math.abs(x) / i.rx) ** (i.n - 1) / i.rx, gz = Math.sign(z) * (Math.abs(z) / i.rz) ** (i.n - 1) / i.rz, l = Math.hypot(gx, gz) || 1;
    pts.push({ x, z, nx: gx / l, nz: gz / l, u: s / seg });
  }
  return { pts, len };
}
const geometry = (pos: number[], nor: number[], uv: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };

/** Рисунок мостовой от края к середине: [пояс, ширина, м]; дальше повторяются последние два. */
const PATTERN: Record<IsleKind, readonly (readonly [number, number])[]> = {
  marble: [[COURSE.inlay, 0.5], [COURSE.marble, 1.25], [COURSE.lilac, 1.1], [COURSE.marble, 1.25], [COURSE.led, 0.42], [COURSE.lilac, 1.2], [COURSE.marble, 1.25]],
  garden: [[COURSE.inlay, 0.5], [COURSE.grass, 1.2], [COURSE.grass, 1.1], [COURSE.marble, 0.9], [COURSE.lilac, 1.1], [COURSE.marble, 1.2]],
  islet: [[COURSE.inlay, 0.42], [COURSE.marble, 0.95], [COURSE.led, 0.36], [COURSE.lilac, 0.9], [COURSE.marble, 0.9]],
  storm: [[COURSE.slate, 0.9], [COURSE.crack, 1.15], [COURSE.slate, 1.1], [COURSE.crack, 1.2]],
  office: [[COURSE.inlay, 0.5], [COURSE.marble, 1.3], [COURSE.lilac, 1.2], [COURSE.marble, 1.3]],
  arena: [[COURSE.inlay, 0.5], [COURSE.arena, 1.35], [COURSE.led, 0.42], [COURSE.lilac, 1.2], [COURSE.arena, 1.3], [COURSE.marble, 1.2]],
};
function top(i: Isle, r: { pts: Rim[]; len: number }): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], R = Math.min(i.rx, i.rz), list = PATTERN[i.kind], n = r.pts.length;
  for (let d = 0, k = 0; d < R - 0.01; k++) {
    const [row, w] = list[k < list.length ? k : list.length - 2 + ((k - list.length) % 2)], next = R - (d + w) < 0.5 ? R : d + w, s0 = 1 - d / R, s1 = 1 - next / R, [v0, v1] = courseV(row);
    const blocks = Math.max(3, Math.round((r.len * (s0 + s1)) / 2 / 2.1)), o = pos.length / 3;
    for (const [s, v] of [[s0, v1], [s1, v0]] as const) for (const p of r.pts) { pos.push(p.x * s, 0, p.z * s); nor.push(0, 1, 0); uv.push((p.u * blocks) / 4 + k * 0.37, v); }
    for (let q = 0; q < n - 1; q++) { idx.push(o + q, o + n + q, o + q + 1); if (s1 > 1e-3) idx.push(o + q + 1, o + n + q, o + n + q + 1); }
    d = next;
  }
  return geometry(pos, nor, uv, idx);
}
/** Борт сверху вниз: [насколько ужат внутрь, м; глубина, м; строка листа, px]. */
const profile = (R: number, k: number): (readonly [number, number, number])[] => [
  [0, 0, 0], [-0.13, -0.05, 6], [-0.17, -0.3, 40], [-0.02, -0.42, BAND.lip], [0.04, -1.2, BAND.text], [-0.05, -1.24, BAND.text + 2], [-0.05, -1.36, BAND.sill], [0.24, -1.4, BAND.sill + 6], [0.3, -1.4 - 1.5 * k, BAND.glass],
  [0.02, -1.44 - 1.5 * k, BAND.glass + 4], [0.02, -1.7 - 1.5 * k, BAND.ring], [R * 0.2, -1.95 - 1.6 * k, BAND.ring + 30], [R * 0.3, -1.95 - 3.8 * k, BAND.racks], [R * 0.24, -2 - 3.8 * k, BAND.racks + 4], [R * 0.24, -2.2 - 3.8 * k, BAND.ring2],
  [R * 0.5, -2.4 - 4.2 * k, BAND.ring2 + 60], [R * 0.66, -2.4 - 6.2 * k, BAND.core - 60], [R * 0.95, -2.4 - 7.2 * k, BAND.core],
];
/** Чёрный камень: та же воронка, но рваная. */
const crag = (R: number, k: number): (readonly [number, number, number])[] => [[0, 0, 0], [-0.1, -0.12, 20], [-0.24, -0.6, 110], [0.05, -1.3, 240], [R * 0.16, -2.2 * k - 0.3, 390], [R * 0.2, -3.4 * k - 0.4, 520], [R * 0.44, -4.6 * k - 0.5, 660], [R * 0.52, -6 * k - 0.6, 800], [R * 0.78, -7.6 * k - 0.7, 920], [R * 0.98, -9 * k - 0.8, 1000]];
function side(i: Isle, r: { pts: Rim[]; len: number }): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], R = Math.min(i.rx, i.rz), dark = i.kind === 'storm', k = Math.min(1, Math.max(0.42, R / 8.5)), prof = dark ? crag(R, k) : profile(R, k), n = r.pts.length, reps = Math.max(1, Math.round(r.len / 9));
  const rough = (q: number, j: number) => (dark && j > 0 ? 1 + 0.16 * Math.sin(q * 1.9 + j * 2.7 + i.x) * Math.min(1, j / 3) + 0.08 * Math.sin(q * 4.3 + j) : 1);
  for (let j = 1; j < prof.length; j++) {
    const a = prof[j - 1], b = prof[j], o = pos.length / 3, dr = b[0] - a[0], dy = a[1] - b[1], l = Math.hypot(dr, dy) || 1, ny = -dr / l, nh = dy / l;
    for (const [e, m] of [[a, j - 1], [b, j]] as const) r.pts.forEach((p, q) => {
      const s = Math.max(0.02, 1 - e[0] / R) * rough(q % (n - 1), m); pos.push(p.x * s, e[1], p.z * s); nor.push(p.nx * nh, ny, p.nz * nh); uv.push(p.u * reps, sideV(e[2], dark));
    });
    for (let q = 0; q < n - 1; q++) idx.push(o + q, o + q + 1, o + n + q, o + q + 1, o + n + q + 1, o + n + q);
  }
  const g = geometry(pos, nor, uv, idx);
  if (dark) g.computeVertexNormals();
  return g;
}
const DEEP = (i: Isle) => { const R = Math.min(i.rx, i.rz), k = Math.min(1, Math.max(0.42, R / 8.5)); return i.kind === 'storm' ? -9 * k - 0.8 : -2.4 - 7.2 * k; };

export interface IsleMesh { top: THREE.BufferGeometry; side: THREE.BufferGeometry }
export function isleMesh(i: Isle): IsleMesh { const seg = Math.min(76, Math.max(26, Math.round((i.rx + i.rz) * 3.6))), r = rim(i, seg); return { top: top(i, r), side: side(i, r) }; }

/** Облачная пена вокруг острова: валы вдоль края, ниже настила, чтобы кромка читалась. */
export function collar(i: Isle, seed: number): Puff[] {
  const dark = i.kind === 'storm' ? 1 : 0, R = Math.min(i.rx, i.rz), big = R > 4.5, { pts, len } = rim(i, 96), rnd = dice(seed), out: Puff[] = [], step = big ? 2.9 : 1.9, n = Math.max(6, Math.round(len / step));
  for (let k = 0; k < n; k++) {
    const p = pts[Math.floor(((k + rnd() * 0.5) / n) * 96) % 96], s = (len / n) * (0.62 + rnd() * 0.22), o = 0.1 + rnd() * 0.35, yaw = Math.atan2(p.nx, p.nz);
    out.push({ kind: 'foam', x: i.x + p.x + p.nx * o, y: i.y - 0.62 - s * 0.24, z: i.z + p.z + p.nz * o, s, yaw, dark });
    if (k % 2 === 0) { const s2 = s * 1.35; out.push({ kind: 'foam', x: i.x + p.x * 0.94 + p.nx * 0.55, y: i.y - 1.5 - s2 * 0.42, z: i.z + p.z * 0.94 + p.nz * 0.55, s: s2, yaw: yaw + (rnd() - 0.5) * 0.5, dark, lod: 1 }); }
  }
  return out;
}

/** Медальоны: остров → рисунок и радиус. */
const ROSES: Record<string, readonly [number, number, number?, number?]> = { pier: [1, 3, 0, 2.6], hall: [2, 4.4, -0.4, 0.4], terrace: [0, 3.2, 0, 0.6], hub: [0, 5.2], google: [2, 2.8, -1.6, 2.4], amazon: [1, 2.4, 1.8, 2.6], a0: [3, 4.6] };
function rose(i: Isle): THREE.Mesh | null {
  const d = ROSES[i.id]; if (!d) return null;
  const [n, r, dx = 0, dz = 0] = d, g = new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), uv = g.getAttribute('uv'), [u0, v0, u1, v1] = roseUv(n);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + (u1 - u0) * uv.getX(k), v0 + (v1 - v0) * uv.getY(k));
  const m = new THREE.Mesh(g, paving().rose); m.position.set(i.x + dx, i.y + 0.005, i.z + dz);
  return m;
}
/** Шпиль с маячком под островом и провисшие кабели сети. */
function rigging(): THREE.Group {
  const all = new THREE.Group();
  for (const i of FIXED) {
    if (i.kind === 'storm') continue;
    const b = new Builder(1, 1), y = DEEP(i), k = Math.min(1, i.rx / 8);
    b.cyl(0.34 * k + 0.12, 0.1, 0.7, GOLD, 0, y - 0.2, 0, { seg: 12, f: 'metal' }); b.cyl(0.05, 0.03, 2.6 * k + 0.6, GOLD, 0, y - 1.3 * k - 0.6, 0, { seg: 6, f: 'metal' }); b.lamp(F.puff(0.34, 0.34, 0.34, 2, 3), '#7ff0ff', 3.2, 0, y - 2.6 * k - 1, 0);
    for (const h of [0.6, 1.3]) b.add(F.form(`cloudRing${(0.5 * k + 0.14).toFixed(2)}`, () => new THREE.TorusGeometry(0.5 * k + 0.14, 0.035, 5, 18).rotateX(Math.PI / 2)), GOLD, 0, y - h * k - 0.3, 0, { f: 'metal' });
    const g = instantiate(b.bake()); g.position.set(i.x, i.y, i.z); all.add(g);
  }
  const LINES: readonly (readonly [string, string, string])[] = [['pier', 'hall', '#f2bd5a'], ['hall', 'i1', '#7ad4ff'], ['i1', 'i2', '#ff9a7a'], ['i2', 'terrace', '#7ad4ff'], ['terrace', 'i3', '#f2bd5a'], ['i3', 'hub', '#ff9a7a'], ['hub', 'm1', '#f2bd5a'], ['m1', 'amazon', '#ff9a3a'], ['hub', 'm2', '#7ad4ff'], ['m2', 'azure', '#5a9cff'], ['hub', 'google', '#8fe0a8'], ['hub', 'm3', '#c8a8f0'], ['amazon', 's1', '#f2bd5a'], ['a0', 'a3', '#f2bd5a'], ['a0', 'a4', '#7ad4ff'], ['office', 'a0', '#ff9a7a']];
  for (const [p, q, c] of LINES) {
    const A = isleOf(p), B = isleOf(q), dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, a: [number, number, number] = [A.x + ux * A.rx * 0.72, A.y - 1.9, A.z + uz * A.rz * 0.72], z: [number, number, number] = [B.x - ux * B.rx * 0.72, B.y - 1.9, B.z - uz * B.rz * 0.72], b = new Builder(1, 1);
    for (const o of [-0.16, 0.16]) b.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [a[0] + (z[0] - a[0]) * t - a[0] - uz * o, a[1] + (z[1] - a[1]) * t - a[1] - Math.sin(t * Math.PI) * (l * 0.13 + 1.2) + (o > 0 ? 0 : -0.25), a[2] + (z[2] - a[2]) * t - a[2] + ux * o] as const), 0.075, o > 0 ? c : '#43508c', { seg: 22, rad: 6 });
    for (let t = 0.1; t < 0.95; t += 0.13) b.lamp(F.puff(0.2, 0.2, 0.2, 2, 2), c, 2.6, (z[0] - a[0]) * t - uz * 0.16, (z[1] - a[1]) * t - Math.sin(t * Math.PI) * (l * 0.13 + 1.2), (z[2] - a[2]) * t + ux * 0.16);
    const g = instantiate(b.bake()); g.position.set(a[0], a[1], a[2]); all.add(g);
  }
  return all;
}

/** Облака вокруг маршрута: обрамляют, но не закрывают ни пути, ни вида вперёд. */
function weather(): Puff[] {
  const out: Puff[] = [], r = dice(77);
  const free = (x: number, z: number, y: number, s: number) => !FIXED.some((i) => Math.abs(i.y - y) < 12 && Math.hypot(x - i.x, z - i.z) < i.rx + s * 1.2 + 4);
  for (const [k, i] of FIXED.entries()) out.push(...collar(i, 100 + k * 7));
  for (let k = 0; k < 180; k++) {
    const x = (r() - 0.5) * 190, z = 118 - r() * 270, side = Math.abs(x) > 52, s = (side ? 8 : 4) + r() * (side ? 11 : 6), y = -10 + r() * (side ? 40 : 14) + Math.max(0, (60 - z) * 0.09);
    if (z < 8 && z > -58 && Math.abs(x) < 50) continue;
    if (z < -84 && Math.abs(x) < 50 && y > 4) continue;
    if (free(x, z, y, s)) out.push({ kind: 'heap', x, y, z, s, yaw: r() * 6.28, sy: 0.8 + r() * 0.5, lod: side || y < 2 ? 2 : 1 });
  }
  // Туча: рыхлая скорлупа вокруг пути; внутри пусто, спереди пролом, сзади выход к биллингу.
  const N = 190, C = [2, 18, -25.5], rad = [36, 31, 24];
  for (let k = 0; k < N; k++) {
    const u = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996, q = Math.sqrt(1 - u * u), sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72, nx = sq(Math.cos(a) * q), ny = sq(u), nz = sq(Math.sin(a) * q);
    const x = C[0] + nx * rad[0] + (r() - 0.5) * 3, y = C[1] + ny * rad[1] + (r() - 0.5) * 3, z = C[2] + nz * rad[2] + (r() - 0.5) * 2;
    if (nz > 0.5 && Math.hypot(x - 4, (y - 18.5) * 0.92) < 15.5) continue;
    if (nz < -0.5 && x > -15 && x < 27 && y > 15 && y < 39) continue;
    out.push({ kind: 'bulk', x, y, z, s: 7.4 + r() * 4.2, yaw: r() * 6.28, sy: 0.8 + r() * 0.35, dark: 1, lod: Math.abs(nx) < 0.75 && ny > -0.5 && ny < 0.8 ? 1 : 2 });
  }
  // Наковальня наверху и рваный подол: силуэт не должен быть яйцом.
  for (let k = 0; k < 26; k++) { const a = r() * 6.28, d = 16 + r() * 34; out.push({ kind: 'heap', x: 2 + Math.cos(a) * d, y: 47 + r() * 7, z: -26 + Math.sin(a) * d * 0.6, s: 10 + r() * 9, yaw: r() * 6.28, sy: 0.7, dark: 1, lod: 2 }); }
  for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.28; out.push({ kind: 'bulk', x: 4 + Math.cos(a) * 14.6, y: 18.5 + Math.sin(a) * 15.6, z: -2.6 + r() * 1.4, s: 3.4 + r() * 1.6, yaw: r() * 6.28, dark: 0.92, lod: 1 }); }
  return out;
}

export function cloudDecor(): Decor {
  const statics = new THREE.Group(), m = paving();
  for (const i of FIXED) {
    const g = isleMesh(i);
    for (const [geo, mat] of [[g.top, m.top], [g.side, m.side]] as const) { const o = new THREE.Mesh(geo, mat); o.position.set(i.x, i.y, i.z); statics.add(o); }
    const d = rose(i); if (d) statics.add(d);
  }
  statics.add(rigging());
  return { statics, extra: [puffCloud(weather(), [46, 2, -50, -84])] };
}
