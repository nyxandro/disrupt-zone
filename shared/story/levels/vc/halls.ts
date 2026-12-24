/** Парадный зал и питч-зал: стены, балконы, лестница, ярусы кресел, сцена. */
import type { SurfaceMat } from '../../../maps/types';
import { HALL, BOXSEAT, PITCH, TANK } from './layout';
import { door, gap, T, view, type Palace } from './kit';

const F = -0.4;
const DECO: readonly SurfaceMat[] = ['vc:deco', 'vc:decoup'];

export function hall(p: Palace): void {
  const { x0, x1, z0, z1, h, up, land, gallery, stairs: [sa, sb], door: [da, db] } = HALL;
  // Пол: шахматный мрамор, по оси — изумрудная дорожка от лестницы к порталу, вокруг фонтана ковёр.
  p.deck(['vc:parq', x0, z0, x1, z1], F, 0, [
    ['vc:runner', -48, 23.4, -44, 31], ['vc:gold', -48.2, 23.4, -48, 31], ['vc:gold', -44, 23.4, -43.8, 31], ['vc:runner', -48, 4, -44, 13.8], ['vc:gold', -48.2, 4, -48, 13.8], ['vc:gold', -44, 4, -43.8, 13.8],
    ['vc:velvet', -52.4, 13.8, -39.6, 23.4],
  ]);
  // Стены. Западная — аквариум, северная — портал в питч-зал, южная — вход и окна в пещеру.
  p.hall('z', x0, z0 + T, z1 - T, 0, h, 0, DECO, [view(TANK.z0, TANK.z1, TANK.y0, TANK.y1, 6)]);
  p.hall('z', x1, z0 + T, 8, 0, h, 0, [['vc:deco', 'vc:feltwall'], 'vc:decoup']);
  p.hall('z', x1, 8, z1 - T, 0, h, 0, [['vc:deco', 'vc:cells'], ['vc:decoup', 'vc:cells']]);
  p.hall('x', z0, x0, x1, 0, h, 0, [['vc:drape', 'vc:deco'], ['vc:drape', 'vc:decoup']], [door(da, db, 0, 5)]);
  p.hall('x', z1, x0, x1, 0, h, 0, DECO, [view(-64, -53, 6, 13.6, 4), door(-49, -43, up, 4.6), view(-39, -28, 6, 13.6, 4)]);
  p.box('vc:walnut', -49, up, z1 - 0.05, -43, up + 4.6, z1 + 0.15);
  // Балкон у входа, парадная лестница, восточная галерея.
  p.deck(['vc:marble', x0 + T, land, x1 - T, z1 - T], up - 0.4, up, [['vc:runner', -48, land, -44, z1 - T], ['vc:gold', -48.2, land, -48, z1 - T], ['vc:gold', -44, land, -43.8, z1 - T]]);
  p.deck(['vc:marble', gallery, z0 + T, x1 - T, land], up - 0.4, up, [['vc:velvet', gallery + 1.2, 7, x1 - 1.4, land]]);
  p.flight('z', land, -1, up, 0, [[sa, -48.2, 'vc:cream'], [-48.2, -48, 'vc:gold'], [-48, -44, 'vc:runner'], [-44, -43.8, 'vc:gold'], [-43.8, sb, 'vc:cream']], 0.3125);
  for (const x of [sa - 0.1, sb + 0.1]) p.banister('z', land, -1, up, 0, x, 0.3125);
  p.fence('x', land, up, x0 + T, sa - 0.2); p.fence('x', land, up, sb + 0.2, gallery); p.fence('z', gallery, up, z0 + T, land);
  // Под балконом — глухая стена с двумя нишами: гардероб и банкоматы.
  p.wall('x', land + 5, x0 + T, x1 - T, { mat: 'vc:deco', y0: 0, y1: up - 0.4, lo: -T, hi: T });
  for (const x of [sa - 0.35, sb + 0.35]) p.box('vc:green', x - 0.35, 0, land - 0.1, x + 0.35, up - 0.4, land + 5 - T);
  p.box('vc:green', sa, 0, land, sb, up - 0.4, land + 0.4);
  for (const x of [-62, -57]) p.column(x, land + 0.5, 0, up - 0.4, 0.35);
  for (const [x, z] of [[-35.4, land + 0.5], [gallery + 0.45, 29.4], [gallery + 0.45, 22.4], [gallery + 0.45, 15.4], [gallery + 0.45, 8.4]] as const) p.column(x, z, 0, up - 0.4, 0.35);
  // Большие колонны держат свод и обрамляют портал.
  for (const x of [-52.6, -39.4]) p.column(x, z0 + 1.1, 0, h, 0.65);
  for (const [x, z] of [[-59.4, 9.4], [-59.4, 30.6]] as const) p.column(x, z, 0, h, 0.7);
  // Чаша аквариума: дно, спинка и бока.
  p.box('vc:green', TANK.x0, -0.4, TANK.z0 - 0.4, x0, TANK.y0, TANK.z1 + 0.4);
  p.box('vc:shaft', TANK.x0 - 0.3, TANK.y0, TANK.z0 - 0.4, TANK.x0, TANK.y1 + 1, TANK.z1 + 0.4);
}

export function pitch(p: Palace): void {
  const { x0, x1, z0, z1, h, foyer, tiers, deep, drop, floor, stage, front, sx0, sx1, arch, exit: [ea, eb] } = PITCH;
  const back = foyer - tiers * deep;
  p.deck(['vc:marble', x0, foyer, x1, z1], F, 0, [['vc:velvet', x0 + T, foyer, x1 - T, -2.6], ['vc:gold', x0 + T, -2.6, x1 - T, -2.4], ['vc:runner', -48, -2.4, -44, z1]]);
  for (let i = 0; i < tiers; i++) p.box('vc:riser', x0, floor - 0.6, foyer - (i + 1) * deep, x1, -drop * (i + 1), foyer - i * deep);
  p.deck(['vc:velvet', x0, front, x1, back], floor - 0.6, floor, [['vc:gold', x0 + T, back - 0.35, x1 - T, back - 0.2]]);
  // Сцена во всю ширину с двумя ступенями к партеру и кулисы на той же высоте.
  p.box('vc:walnut', sx0, floor - 0.6, front, sx1, floor + 0.4, front + 1.6); p.box('vc:walnut', sx0, floor - 0.6, front, sx1, floor + 0.8, front + 0.8);
  p.deck(['vc:boards', x0, z0, x1, front], floor - 0.6, stage, [['vc:gold', sx0, front - 0.3, sx1, front]]);
  // Просцениум: пилоны, арка, занавес сбоку.
  for (const [a, b] of [[x0 + T, sx0], [sx1, x1 - T]] as const) p.box('vc:drape', a, floor, front - 0.4, b, h, front);
  p.box('vc:drape', sx0, arch, front - 0.4, sx1, h, front); p.box('vc:gold', sx0, arch - 0.3, front - 0.5, sx1, arch, front + 0.12);
  for (const x of [sx0 - 0.7, sx1 + 0.7]) p.column(x, front + 0.75, floor, h, 0.7);
  for (const x of [sx0, sx1]) p.wall('z', x, z0 + T, front - 0.4, { mat: 'vc:drape', y0: stage, y1: arch + 1.4, lo: -0.12, hi: 0.12, holes: [gap(-41, -34, stage, stage + 4), gap(-31, -27.4, stage, stage + 4)] });
  p.hall('z', x0, z0 + T, z1 - T, floor, h, 0, ['vc:walnut', 'vc:drape']);
  p.hall('z', x1, z0 + T, z1 - T, floor, h, 0, [['vc:walnut', 'vc:feltwall'], ['vc:drape', 'vc:feltwall']], [door(ea, eb, 0, 4)]);
  p.hall('x', z0, x0, x1, floor, h, 0, ['vc:drape']);
  // Выход направо: ступени из кулис к двери рулетки.
  p.box('vc:cream', -29.4, floor, ea - 2, x1 - T, 0, eb + 2);
  p.flight('x', -29.4, -1, 0, stage, [[ea - 2, eb + 2, 'vc:cream']], 0.3);
  // Ложи.
  const { y, z0: b0, z1: b1, deep: d } = BOXSEAT;
  for (const [a, b, edge] of [[x0 + T, x0 + d, x0 + d], [x1 - d, x1 - T, x1 - d]] as const) {
    p.box('vc:walnut', a, y - 0.4, b0, b, y, b1); p.box('vc:gold', a, y - 0.55, b0, b, y - 0.4, b1);
    p.box('vc:walnut', edge - 0.1, y, b0, edge + 0.1, y + 0.8, b1); p.box('vc:gold', edge - 0.14, y + 0.8, b0, edge + 0.14, y + 0.92, b1);
    for (const z of [b0, b1]) { p.box('vc:walnut', a, y, z - 0.1, b, y + 0.8, z + 0.1); p.box('vc:gold', a, y + 0.8, z - 0.14, b, y + 0.92, z + 0.14); }
  }
}
