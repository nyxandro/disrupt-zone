/** Земля леса: острова, тропинки, стены храма и всё, на чём стоят. */
import type { SurfaceMat } from '../../../maps/types';
import { Plan, ragged, toPath, type Blob, type IsleOpt } from './plan';
import { ARENA, BED, H, HOUSE, HOUSES, PALM, PLATES, PLATE_HALF, atHouse } from './spots';

type Way = readonly (readonly [number, number])[];
export interface Isle extends IsleOpt { id: string; ways: readonly Way[]; seed: number }

const DIRT: SurfaceMat = 'slop:path';
/** Острова уровня снизу вверх по маршруту. ways — тропинки: по ним ведёт взгляд и на них ничего не растёт. */
export const ISLES: readonly Isle[] = [
  { id: 'edge', y: H.edge, seed: 1, blobs: [[0, 78, 10.5, 9], [-6.5, 84, 7, 6], [7, 83.5, 6.5, 5.5]], ways: [[[0, 88], [0.5, 80], [0, 71]]] },
  { id: 'shelf', y: H.shelf, seed: 2, blobs: [[-3, 59, 12.5, 7.6], [8.5, 57, 7.5, 5.8]], ways: [[[-1, 62.5], [2, 59], [8, 57.5], [13, 56]]] },
  { id: 'stoneA', y: H.stoneA, seed: 3, blobs: [[23, 50, 3.8, 3.7]], ways: [[[22, 51], [24.6, 48.4]]], rough: 1.6 },
  { id: 'bonus', y: H.stoneA, seed: 9, blobs: [[36.5, 53, 3.6, 3.4]], ways: [], rough: 1.6 },
  { id: 'stoneB', y: H.stoneB, seed: 4, blobs: [[29.5, 39.5, 3.9, 3.9]], ways: [[[29, 41], [29, 37]]], rough: 1.6 },
  { id: 'cat', y: H.cat, seed: 5, blobs: [[15.5, 27, 12, 8.6], [6, 24, 6, 6.2]], ways: [[[20, 29.5], [14, 27], [8, 24.5], [0, 24]]] },
  { id: 'houses', y: H.houses, seed: 6, blobs: [[-21, 22, 18.4, 14.8], [-10, 24, 7, 7]], ways: [[[-3, 24], [-12, 23], [-21, 22]], ...HOUSES.map((_, i): Way => [[BED[0], BED[2]], atHouse(i, 3.4), atHouse(i, 2)])] },
  { id: 'bank', y: H.bank, seed: 7, blobs: [[-27, -5, 9.5, 6.8]], ways: [[[-27, -3.5], [-22, -7], [-19, -10.5]]] },
  { id: 'rockA', y: H.rockA, seed: 8, blobs: [[-8, -19, 4.7, 4.4]], ways: [[[-12, -19], [-5, -18]]], rough: 1.5 },
  { id: 'rockB', y: H.rockB, seed: 10, blobs: [[7, -17.5, 5.8, 4.8]], ways: [[[5, -17], [6, -21]]], rough: 1.5 },
  { id: 'far', y: H.far, seed: 11, blobs: [[9, -35.5, 13.4, 7.4]], ways: [[[9.5, -29], [8, -35], [9, -42]]] },
  { id: 'lip', y: H.temple, seed: 12, blobs: [[9, -76.5, 5.2, 4.2]], ways: [[[9, -73], [9, -79]]], rough: 1.2 },
];
/** Куда нельзя ставить растения: механизмы, точки появления мобов и людей. Круг: x, z, радиус. */
export const KEEP: (readonly [number, number, number])[] = [];

const near = (ways: readonly Way[], w: number) => (x: number, z: number): SurfaceMat => (ways.some((p) => toPath(x, z, p) < w + 0.35 * Math.sin(x * 1.7 + z * 2.3)) ? DIRT : 'slop:moss');

export function drawLand(p: Plan): void {
  for (const o of ISLES) p.isle({ ...o, paint: o.id === 'houses' ? beds(near(o.ways, 1.25)) : near(o.ways, 1.35) });

  // Мостик к поляне и невидимые стены по бокам кота: обойти его по воздуху нельзя.
  p.box('slop:bark', -4, H.cat - 0.6, 22, 1, H.cat, 26);
  p.clip(-2.2, H.cat - 1, 4, -1.4, H.cat + 14, 21.4); p.clip(-2.2, H.cat - 1, 26.6, -1.4, H.cat + 14, 44); p.clip(-2.2, H.cat + 5, 21.4, -1.4, H.cat + 14, 26.6);
  // Пригорки: лес не бывает плоским, а мобам есть откуда прыгать.
  hump(p, H.shelf, [[-9, 57, 4.4, 3.6]], 0.4); hump(p, H.shelf + 0.4, [[-10, 56.4, 3, 2.4]], 0.4);
  hump(p, H.cat, [[19, 22.5, 4.6, 3]], 0.4); hump(p, H.cat + 0.4, [[20, 21.6, 3, 2]], 0.4);
  hump(p, H.far, [[17, -37, 4.4, 4]], 0.4); hump(p, H.far + 0.4, [[17.5, -37.4, 3.2, 3]], 0.4);
  // Причалы для листьев.
  p.box('slop:bark', -20, H.bank - 0.5, -12.1, -16.8, H.bank, -7.6); p.box('slop:bark', -13.5, H.rockA - 0.5, -20.2, -11.4, H.rockA, -17); p.box('slop:bark', 2.4, H.rockB - 0.5, -22.6, 5.6, H.rockB, -19.6);
  // Башня-пень на том берегу: с неё простреливают реку.
  p.box('slop:bark', 16, H.far + 0.8, -39, 19, H.far + 3, -36);

  for (let i = 0; i < HOUSES.length; i++) house(p, i);
  temple(p); arena(p);
}

/** Земля грядки посреди поляны. */
const beds = (rest: (x: number, z: number) => SurfaceMat) => (x: number, z: number): SurfaceMat => (Math.hypot(x - BED[0], z - BED[2]) < 1.75 ? 'slop:bed' : rest(x, z));
function hump(p: Plan, y: number, blobs: readonly Blob[], h: number): void {
  p.isle({ y: y + h, blobs, seed: 3, layers: [[h, 0]] });
}

/** Крыльцо домика. Стены — у самого предмета, дверь — ворота. */
function house(p: Plan, i: number): void {
  const [ax, az] = atHouse(i, HOUSE.half + 0.75, -0.95), [bx, bz] = atHouse(i, HOUSE.half, 0.95);
  p.box('slop:bark', Math.min(ax, bx), H.houses, Math.min(az, bz), Math.max(ax, bx), H.houses + 0.14, Math.max(az, bz));
}

/** Капча-храм: открытый двор с плитами, галереи по бокам, стена-идол на севере. */
export const TEMPLE = { x0: -7, x1: 25, z0: -72, z1: -49, mouth: 1.8, mouthHigh: 3.2 } as const;
function temple(p: Plan): void {
  const y = H.temple, { x0, x1, z0, z1, mouth, mouthHigh } = TEMPLE, tile: SurfaceMat = 'slop:tile', stone: SurfaceMat = 'slop:stone';
  // Пол: дорожки между плитами светлее самих плит, под плитами — ямки не нужны, плита лежит сверху.
  p.raster([[(x0 + x1) / 2, (z0 + z1) / 2, 16, 11.5]], 1, y - 1, y, (x, z) => (x < x0 || x > x1 || z < z0 || z > z1 ? null : PLATES.some((q) => Math.abs(x - q.x) < PLATE_HALF + 0.6 && Math.abs(z - q.z) < PLATE_HALF + 0.6) || Math.abs(x - 9) < 1.6 ? tile : stone));
  // Земля под полом уже самого пола: на уступе снаружи застревали бы мобы.
  p.isle({ y: y - 1, seed: 13, rough: 0.4, blobs: [[9, -60.5, 14.6, 10.4]], paint: () => 'slop:soil', layers: [[2, 0], [3, 2.4], [3, 5.4], [2.4, 8.4]] });
  // Галереи в две ступени.
  for (const [a, b] of [[x0, x0 + 4.6], [x1 - 4.6, x1]] as const) {
    p.box(stone, a, y, z0 + 1.5, b, y + 0.42, z1 - 2);
    const [c, d] = a === x0 ? [a, b - 1] : [a + 1, b];
    p.box(stone, c, y + 0.42, z0 + 1.5, d, y + 0.84, z1 - 3);
    const [e, f] = a === x0 ? [a, b - 2] : [a + 2, b];
    p.box(tile, e, y + 0.84, z0 + 1.5, f, y + 1.26, z1 - 4);
  }
  // Стена-идол с проёмом-ртом.
  p.box(stone, x0, y, z0 - 1.6, 9 - mouth, y + 9, z0); p.box(stone, 9 + mouth, y, z0 - 1.6, x1, y + 9, z0);
  p.box(stone, 9 - mouth, y + mouthHigh, z0 - 1.6, 9 + mouth, y + 9, z0);
  p.box('slop:tongue', 9 - mouth, y - 0.8, z0 - 2.4, 9 + mouth, y, z0);
  // Ступенчатый верх стены.
  p.box(stone, x0 + 4, y + 9, z0 - 1.6, x1 - 4, y + 10.6, z0 - 0.2); p.box(stone, x0 + 9, y + 10.6, z0 - 1.6, x1 - 9, y + 12, z0 - 0.4);
  // Остатки боковых стен.
  for (const x of [x0 - 1.2, x1]) { p.box(stone, x, y, z0 - 1.6, x + 1.2, y + 6, z0 + 5); p.box(stone, x, y, z0 + 5, x + 1.2, y + 2.6, z0 + 10); p.box(stone, x, y, z0 + 10, x + 1.2, y + 4.4, z0 + 15); p.box(stone, x, y, z0 + 15, x + 1.2, y + 1.4, z1); }
}

/** Где у арены забор: метров от середины в сторону a. Рука расшвыривает так, что без забора полбоя уходило бы на падения. */
export const fenceAt = (a: number): number => ARENA.out * ragged(a, ARENA_SEED, 1) - 1.1;
const ARENA_SEED = 14;
/** Кольцо вокруг колодца, из которого лезет рука. */
function arena(p: Plan): void {
  const { x, z, y, out, hole } = ARENA, ring: readonly Blob[] = [[x, z, out, out]], well: readonly Blob[] = [[x, z, hole, hole]];
  // Бортик колодца: об него тормозят, а не падают внутрь.
  p.raster(ring, 1, y, y + 0.55, (px, pz) => { const d = Math.hypot(px - x, pz - z); return d > hole - 0.2 && d < hole + 1 ? 'slop:stone' : null; });
  // Стенки колодца отвесные: под нависшим бортиком упавшего прижимало бы потоком снизу, и выбраться он уже не мог.
  p.raster(ring, 1, y - 12, y, (px, pz) => { const d = Math.hypot(px - x, pz - z); return d < hole + 3 && (d > hole - 0.2 || d > hole * ragged(Math.atan2(pz - z, px - x), ARENA_SEED + 5, 0.6)) ? 'clip' : null; });
  p.clip(x - PALM.half, y + PALM.y - 0.6, z - PALM.half, x + PALM.half, y + PALM.y, z + PALM.half);
  p.raster([[x, z, out * 1.15, out * 1.15]], 1, y, y + 3.4, (px, pz) => { const d = Math.hypot(px - x, pz - z), r = fenceAt(Math.atan2(pz - z, px - x)); return d > r - 0.35 && d < r + 1.1 ? 'clip' : null; });
  p.isle({ y, seed: ARENA_SEED, blobs: ring, cut: well, paint: (px, pz) => { const d = Math.hypot(px - x, pz - z); return d < hole + 1.5 ? 'slop:stone' : d > 12.6 && d < 14.6 ? DIRT : Math.abs(px - x) < 1.6 && pz > z ? DIRT : 'slop:moss'; }, layers: [[1, 0], [2.4, 1.2], [3, 3.6], [3, 6.2]] });
}
