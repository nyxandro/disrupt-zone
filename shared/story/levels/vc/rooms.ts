/** Рулетка, лазерный коридор, шахта с люстрами, сейф и биржевая яма. */
import type { SurfaceMat } from '../../../maps/types';
import { HALL, LASERS, PIT, PITCH, SAFE, SHAFT, WHEEL } from './layout';
import { door, gap, T, type Area, type Palace } from './kit';

const inside = (x: number, z: number, [x0, z0, x1, z1]: Area) => x > x0 && x < x1 && z > z0 && z < z1;

/** Проходы сквозь кольцо лож на уровне колеса: сходы с террас и ниши тормозов. */
const { x: CX, z: CZ, r: R } = WHEEL;
export const NOTCHES: readonly Area[] = [
  [CX - 15.04, CZ - 15, CX - 6, CZ - 11], [CX + 6, CZ + 11, CX + 15.04, CZ + 15],
  [CX - 3, CZ - 22.5, CX + 3, CZ - 12], [CX + 12, CZ - 3, CX + 22.5, CZ + 3], [CX - 3, CZ + 12, CX + 3, CZ + 22.5], [CX - 22.5, CZ - 3, CX - 12, CZ + 3],
];
const STAIRS: readonly Area[] = [[CX - 16.4, CZ - 15, CX - 15.04, CZ - 11], [CX + 15.04, CZ + 11, CX + 16.4, CZ + 15]];
const terrace = (x: number, z: number) => (x < CX - 3.6 && z < CZ - 3.5) || (x > CX + 3.6 && z > CZ + 3.5);

export function wheel(p: Palace): void {
  const { x0, x1, z0, z1, h, y, rim } = WHEEL, low = -2.4;
  p.box('vc:bed', x0, low, z0, x1, y, z1);
  const any = [...NOTCHES, ...STAIRS], cuts = [...new Set([...any.flatMap((a) => [a[0], a[2]]), CX - 3.6, CX + 3.6])].sort((a, b) => a - b);
  p.bowl(CX, CZ, R + 0.12, [x0 + T, z0 + T, x1 - T, z1 - T], 0.5, cuts, (x, z) => (any.some((a) => inside(x, z, a)) ? null : terrace(x, z) ? ['vc:felt', 0] : ['vc:green', rim]), y);
  // Над ложами — невидимая глыба: туда только смотрят.
  p.bowl(CX, CZ, R + 0.6, [x0 + T, z0 + T, x1 - T, z1 - T], 2, cuts, (x, z) => (any.some((a) => inside(x, z, a)) || terrace(x, z) ? null : ['clip', h]), rim);
  p.flight('x', CX - 16.4, 1, 0, y, [[CZ - 15, CZ - 11, 'vc:cream']], 0.3); p.flight('x', CX + 16.4, -1, 0, y, [[CZ + 11, CZ + 15, 'vc:cream']], 0.3);
  // Западную стену до их потолков уже поставили соседние залы.
  p.wall('z', x0, z0, 4, { mat: 'vc:decoup', y0: PITCH.h, y1: h, lo: -T, hi: T }); p.wall('z', x0, 4, z1, { mat: 'vc:decoup', y0: HALL.h, y1: h, lo: -T, hi: T });
  p.hall('z', x1, z0 + T, z1, 0, h, 0, ['vc:feltwall', 'vc:decoup']);
  p.hall('x', z0, x0, x1, 0, h, 0, ['vc:feltwall', 'vc:decoup']);
  p.hall('x', z1, x0, x1, 0, h, 0, [['vc:feltwall', 'vc:steel'], 'vc:decoup'], [door(18.4, 22.4, 0, 4)]);
  // Ступица: две ступени и золотая башня.
  for (const [r, top] of [[4.6, 0.35], [3.3, 0.7]] as const) for (const [a, b] of [[r, r * 0.42], [r * 0.76, r * 0.76], [r * 0.42, r]] as const) p.box('vc:walnut', CX - a, y, CZ - b, CX + a, y + top, CZ + b);
  p.box('vc:gold', CX - 0.78, y, CZ - 0.78, CX + 0.78, 6, CZ + 0.78);
}

export function lasers(p: Palace): void {
  const { x0, x1, z0, z1, h } = LASERS;
  p.deck(['vc:grid', x0, z0 + T, x1, z1 - T], -0.4, 0, [['vc:hazard', 16.4, z0 + T, 16.8, z1 - T], ['vc:hazard', -16.6, z0 + T, -16.2, z1 - T]]);
  p.box('vc:ceil', x0, h, z0 + T, x1, h + 0.4, z1 - T);
  p.wall('z', x0, z0, z1, { mat: 'vc:steel', y0: 0, y1: h, lo: -T, hi: T });
  p.wall('z', x1, z0, z1, { mat: 'vc:steel', y0: 0, y1: h, lo: -T, hi: T });
  p.wall('x', z1, SHAFT.x1, x1, { mat: 'vc:steel', y0: 0, y1: SAFE.y, lo: -T, hi: T });
  // Рёбра жёсткости: за ними пережидают.
  for (const x of [12.6, 3.6, -5.6, -12.6]) for (const [a, b] of [[z0 + T, z0 + 1.1], [z1 - 1.1, z1 - T]] as const) { p.box('vc:steel', x - 0.35, 0, a, x + 0.35, h, b); p.box('vc:gold', x - 0.4, 0, a, x + 0.4, 0.3, b + (a < 12 ? 0.05 : 0)); }
}

export function shaft(p: Palace): void {
  const { x0, x1, z0, z1, h, west, east, up, bottom, isle: [ia, ib], islY, lines } = SHAFT, top = h - 0.4;
  p.deck(['vc:grid', x0 + T, z0 + T, west, z1 - T], -0.4, 0, [['vc:hazard', west - 0.35, z0 + T, west, z1 - T]]);
  p.box('vc:shaft', x0 + T, bottom, z0 + T, west, -0.4, z1 - T);
  p.deck(['vc:grid', east, z0 + T, x1, z1 - T], up - 0.4, up, [['vc:hazard', east, z0 + T, east + 0.35, z1 - T]]);
  p.box('vc:shaft', east, bottom, z0 + T, x1, up - 0.4, z1 - T);
  p.box('vc:goldsea', west, bottom - 1, z0 + T, east, bottom, z1 - T);
  for (const z of lines) { p.box('vc:gridtop', ia, islY - 0.4, z - 2.4, ib, islY, z + 2.4); p.box('vc:shaft', ia + 0.3, bottom, z - 2.1, ib - 0.3, islY - 0.4, z + 2.1); }
  p.wall('x', z0, x0, x1, { mat: ['vc:steel', 'vc:cells'], y0: 0, y1: h, lo: -T, hi: T, holes: [door(-21.6, -17.8, 0, 3.6)] });
  p.box('vc:shaft', x0, bottom, z0 - T, x1, 0, z0 + T); p.box('vc:shaft', x0, bottom, z1 - T, x1, 0, z1 + T);
  p.wall('x', z1, x0, x1, { mat: 'vc:cells', y0: 0, y1: h, lo: -T, hi: T });
  p.box('vc:ceil', x0, top, z0, x1, h, z1);
}

export function safe(p: Palace): void {
  const { x0, x1, z0, z1, y, h, wall, door: [da, db] } = SAFE;
  p.deck(['vc:marble', x0, z0 + T, x1, z1 - T], y - 0.4, y, [['vc:runner', x0, 35, x1, 39], ['vc:gold', x0, 34.8, x1, 35], ['vc:gold', x0, 39, x1, 39.2], ['vc:runner', 20, wall, 23, 35], ['vc:velvet', 27, 18, 33, 21]]);
  p.box('vc:ceil', x0, h, z0, x1, h + 0.4, z1);
  p.wall('z', x0, z0, z1, { mat: 'vc:steel', y0: y, y1: h + 1, lo: -T, hi: T, holes: [gap(23, 27.4, y, y + 4.4), gap(34.6, 39.4, y, y + 4.4)] });
  p.wall('x', z0, x0, x1, { mat: ['vc:steel', 'vc:cells'], y0: y, y1: h, lo: -T, hi: T });
  p.wall('x', z1, x0, x1, { mat: 'vc:cells', y0: y, y1: h, lo: -T, hi: T });
  p.wall('z', x1, z0, z1, { mat: ['vc:steel', 'vc:ticker'], y0: y, y1: h, lo: -0.5, hi: 0.5, holes: [gap(da, db, y, y + 7)] });
  // Перегородка: от кнопок доску с кодом не видно.
  p.wall('x', wall, 23.4, x1 - 0.5, { mat: 'vc:cells', y0: y, y1: h, lo: -T, hi: T });
  p.box('vc:gold', 23.2, y, wall - 0.28, 23.5, h, wall + 0.28);
}

export function pit(p: Palace): void {
  const { x0, x1, z0, z1, y, h, balcony, bz } = PIT, F = y - 0.6, up = SAFE.y;
  p.deck(['vc:pit', x0, z0, x1, z1], F, y, [['vc:gold', 48, 3.6, 79, 3.9], ['vc:gold', 48, 33.1, 79, 33.4], ['vc:gold', 48, 3.9, 48.3, 33.1], ['vc:gold', 78.7, 3.9, 79, 33.1]]);
  const mats: readonly SurfaceMat[] = ['vc:ticker', 'vc:ticker', 'vc:decoup'];
  p.hall('z', x0, z0, SAFE.z0, y, h, y, mats); p.wall('z', x0, SAFE.z0, z1, { mat: 'vc:ticker', y0: y, y1: up, lo: -T, hi: T }); p.wall('z', x0, SAFE.z0, z1, { mat: 'vc:decoup', y0: SAFE.h, y1: h, lo: -T, hi: T });
  p.hall('z', x1, z0, z1, y, h, y, mats); p.hall('x', z0, x0, x1, y, h, y, mats); p.hall('x', z1, x0, x1, y, h, y, mats);
  // Балкон брокеров и марш вдоль западной стены.
  p.deck(['vc:marble', x0 + T, bz, balcony, z1 - T], up - 0.4, up, [['vc:runner', x0 + T, 35, balcony, 39]]);
  p.fence('z', balcony, up, bz, z1 - T); p.fence('x', bz, up, 40.4, balcony);
  p.box('vc:walnut', x0 + T, y, bz + 0.6, balcony - 0.6, up - 0.4, z1 - T);
  p.flight('z', bz, -1, up, y, [[x0 + T, 37.6, 'vc:cream'], [37.6, 38.8, 'vc:runner'], [38.8, 40.2, 'vc:cream']], 0.3125);
  p.banister('z', bz, -1, up, y, 40.3, 0.3125);
}
