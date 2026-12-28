/** Предметы «Релиз-трейна»: габариты, прочность и расстановка. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { AnyProp, PropDef } from '../../../props';
import { CARS, HALF, LAND, PX, ROOF } from './layout';

type Box = readonly [number, number, number, number, number, number];
const p = (w: number, h: number, d: number, solid = true, boxes?: readonly Box[]): PropDef => ({ size: [w, h, d], solid, boxes });
const air = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false });
const wall = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false, wall: true });

/** Цистерна: мостик 3.2 с горловиной посередине, плечи 2.6 и 1.75 по бокам, площадки на торцах. */
const TANK: readonly Box[] = [
  [-2.6, -0.3, -4.2, 2.6, 1.75, 4.2], [-2.1, 1.75, -4.2, 2.1, LAND, 4.2], [-1.5, LAND, -3.6, 1.5, ROOF, 3.6], [-0.6, ROOF, -0.6, 0.6, 4.05, 0.6],
  [-1.5, LAND, -4, 1.5, LAND + 0.3, -3.6], [-1.5, LAND, 3.6, 1.5, LAND + 0.3, 4],
  [-2.5, -0.3, -6.4, 2.5, LAND, -4.2], [-2.5, -0.3, 4.2, 2.5, LAND, 6.4],
  // Поручни по углам площадок: без них с угла шагали мимо плеча прямо в сугроб.
  ...([[-1, -1], [-1, 1], [1, -1], [1, 1]] as const).map(([x, z]): Box => [Math.min(x * 2.08, x * 2.5), LAND, z * 4.26 - 0.05, Math.max(x * 2.08, x * 2.5), LAND + 1, z * 4.26 + 0.05]),
];
const BOOTH: readonly Box[] = [[-0.75, 0, -1.15, 0.75, 0.5, -0.6], [-0.75, 0.5, -1.15, 0.75, 1.2, -0.97], [-0.75, 0, 0.6, 0.75, 0.5, 1.15], [-0.75, 0.5, 0.97, 0.75, 1.2, 1.15], [-0.75, 0, -0.33, 0.75, 0.77, 0.33]];

export const TRAIN_PROPS = {
  // подвижной состав
  tankCar: p(5.2, 4.4, 12.8, true, TANK),
  ourLoco: p(6.2, 5.4, 18.4, true, [[-3, -1, -9.2, 3, 3.4, 9.2]]),
  tallCar: air(5.2, 5.4, 12), bogie: air(4.4, 1.35, 3.2), buffer: air(4.6, 0.7, 0.7), decal: wall(5, 1.5, 0.03),
  // груз
  logPile: p(2, 1.4, 3), rackBlock: p(1.5, 2.15, 2.4), cargo: p(1.5, 1.2, 1.5), luggage: p(1.5, 1.15, 1), coalBin: p(1.3, 1.1, 1.3),
  cannon: p(2.4, 2.4, 2.2, true, [[-1.1, 0, -1, 1.1, 1.5, 1]]),
  // вагоны изнутри
  booth: p(1.5, 1.25, 2.3, true, BOOTH), bar: p(0.75, 1.1, 5.2), samovar: air(0.7, 0.95, 0.6), menuBoard: wall(2.2, 1.1, 0.06), cabinLamp: air(0.6, 0.4, 0.6),
  qaDesk: p(1.6, 1.35, 0.8), bugTank: p(0.8, 1.7, 0.8, true, [[-0.4, 0, -0.4, 0.4, 1.56, 0.4]]), ceilDesk: air(1.7, 1.3, 0.9), popup: air(1.3, 0.9, 0.12), kanban: wall(2.6, 1.3, 0.06), note: wall(1.1, 0.7, 0.03),
  vipSofa: p(2.3, 0.95, 1), champagne: p(0.9, 1.9, 0.9), goldBoss: p(0.95, 2.3, 0.95, true, [[-0.47, 0, -0.47, 0.47, 0.53, 0.47], [-0.22, 0.53, -0.17, 0.22, 2.1, 0.17]]), vipTable: p(1.5, 0.8, 1.5),
  // снаружи
  roofVent: p(0.9, 0.55, 0.9), roofFan: p(1.3, 0.5, 1.3), snowdrift: air(2.4, 0.4, 1.8), icicles: air(2.4, 0.6, 0.1), tree: p(1.6, 2.9, 1.6, true, [[-0.3, 0, -0.3, 0.3, 2, 0.3]]),
  arrow: air(1.3, 2.3, 0.4), lantern: air(0.4, 2.1, 0.4), doshikSign: air(5, 2.6, 0.5), poster: wall(1, 1.4, 0.03), banner: wall(3, 0.75, 0.04), garland: air(5.2, 0.5, 0.1),
} satisfies Record<string, PropDef>;
export type TrainProp = keyof typeof TRAIN_PROPS;

/** По цистернам идут, на них вентили и припасы; пушка — механизм; локомотив, тележки и высокий контейнер — сам поезд. Ларь с «фичами» — опора арены. */
const BREAK: Record<TrainProp, Breakable> = {
  // подвижной состав: только крошка
  tankCar: proof('metal'), ourLoco: proof('metal'), tallCar: proof('metal'), bogie: proof('metal'), buffer: proof('metal'), decal: proof('metal'), cannon: proof('metal'),
  // груз
  logPile: movable('wood', 260, 0.7, 0.7), rackBlock: movable('electronics', 240, 1.65), cargo: movable('wood', 150, 0.8), luggage: movable('cloth', 130, 0.5, 0.65), coalBin: fixed('metal', 350),
  // вагоны изнутри
  booth: movable('soft', 160, 0.4), bar: movable('wood', 310), samovar: movable('metal', 40), menuBoard: movable('wood', 60), cabinLamp: movable('glass', 40),
  qaDesk: movable('electronics', 130, 0.75, 0.8), bugTank: movable('glass', 78, 0.45, 0.5), ceilDesk: movable('electronics', 90), popup: movable('electronics', 20), kanban: movable('paper', 80), note: movable('paper', 20),
  vipSofa: movable('soft', 210, 0.65), champagne: movable('glass', 78, 0.7, 0.75), goldBoss: fixed('metal', 450, 1.1), vipTable: movable('wood', 130),
  // снаружи
  roofVent: movable('metal', 120), roofFan: movable('metal', 130), snowdrift: movable('glass', 40), icicles: movable('glass', 40), tree: movable('plant', 150, 0.65, 0.65),
  arrow: movable('electronics', 80), lantern: movable('glass', 40), doshikSign: fixed('electronics', 260), poster: movable('paper', 26), banner: movable('cloth', 39), garland: movable('glass', 40),
};
registerBreakables('train', BREAK);

export const TRAIN_PLACED: PropPlacement[] = [];
type Turn = 0 | 1 | 2 | 3;
const put = (kind: TrainProp, x: number, y: number, z: number, rot: Turn = 0, variant = 0, yaw?: number) => { TRAIN_PLACED.push({ kind: `train:${kind}` as AnyProp, x, y, z, rot, variant, ...(yaw === undefined ? {} : { yaw }) }); };
const mid = ([a, b]: readonly [number, number]) => (a + b) / 2;

// ───────────── подвижной состав ─────────────
put('tankCar', 0, 0, mid(CARS.tankA), 0, 0); put('tankCar', 0, 0, mid(CARS.tankB), 0, 1);
put('ourLoco', 0, 0, mid(CARS.loco)); put('tallCar', 0, 0, mid(CARS.tall));
for (const [name, [z0, z1]] of Object.entries(CARS)) {
  if (name === 'loco' || name === 'spare') continue;
  const x = name === 'servers' || name === 'fork' || name === 'vip' ? PX : 0;
  put('bogie', x, -1.35, z0 + 2.3); put('bogie', x, -1.35, z1 - 2.3);
  put('buffer', x, -0.72, z1 - 0.1); put('buffer', x, -0.72, z0 + 0.1, 2);
}
/** Надписи на бортах: их видно с соседнего состава и в пролётах камеры. */
for (const [x, z, y, v] of [[HALF, 83, 1.5, 0], [HALF, 4.5, 0.55, 1], [HALF, -13.4, 0.55, 2], [HALF, 20.3, 1.4, 3], [-2.45, 96.8, 1.4, 4], [2.45, 96.8, 1.4, 5]] as const) { put('decal', x > 0 ? x : x, y, z, x > 0 ? 1 : 3, v); if (x === HALF) put('decal', -x, y, z, 3, v); }
put('decal', PX - 3, 0.55, -76, 3, 6);

// ───────────── хвост ─────────────
put('luggage', -1.9, 0, 106.6, 1, 0); put('cargo', 1.8, 0, 104.6, 0, 0); put('arrow', -1.6, 0, 101.4, 0, 0); put('lantern', -2.4, 0, 107.6); put('lantern', 2.4, 0, 107.6);
put('banner', 0, 0.35, 107.86, 2, 0); put('poster', -1.35, 0.7, 100.02, 0, 0); put('snowdrift', -1.7, LAND, 98.2, 0, 0); put('snowdrift', 1.6, LAND, 95.6, 1, 1);
put('arrow', -2.0, LAND, 94, 0, 1);
// ───────────── рефрижератор ─────────────
put('roofVent', -1.9, ROOF, 85.4); put('roofFan', 1.7, ROOF, 82.6); put('roofVent', 1.95, ROOF, 79.2, 1, 1); put('snowdrift', -1.8, ROOF, 80.4, 1, 0); put('snowdrift', 1.9, ROOF, 86.8, 0, 1);
put('lantern', -2.45, LAND, 90.2); put('lantern', 2.45, LAND, 75.6); put('arrow', -2.1, LAND, 76, 0, 2);
for (const s of [-1, 1] as const) for (const z of [79.4, 83, 86.4]) put('icicles', s * (HALF + 0.05), ROOF - 0.6, z, 1);
// ───────────── логи ─────────────
put('logPile', -1.35, 0, 68.8, 0, 0); put('logPile', 1.35, 0, 65.4, 0, 1); put('logPile', -1.5, 0, 63.1, 0, 2); put('arrow', 2.2, 0, 59.4, 0, 3); put('tree', 2.0, 0, 71.6, 0, 0);
// ───────────── цистерны ─────────────
for (const [z, v] of [[54.9, 0], [44, 1], [39.7, 2]] as const) put('lantern', -2.35, LAND, z, 0, v);
// У клапана ничего не ставим: с ящика промахивались мимо решётки в дыру.
put('arrow', 2.1, LAND, 28.6, 0, 1);
// ───────────── тамбур ─────────────
put('luggage', -1.85, LAND, 21.6, 1, 1); put('snowdrift', 1.7, LAND, 19.4, 0, 0); put('arrow', 2.1, 0, 14.6, 0, 4); put('doshikSign', 0, 3.35, 12.1);
// ───────────── ресторан ─────────────
for (const [z, v] of [[10.0, 0], [6.6, 1], [3.2, 2], [-0.2, 3]] as const) put('booth', -1.75, 0, z, 0, v);
put('bar', 2.05, 0, 5.2, 0, 0); put('samovar', 2.05, 1.1, 6.9, 3, 0); put('samovar', 2.05, 1.1, 3.6, 3, 1); put('menuBoard', 2.54, 1.45, 5.2, 3, 0);
put('tree', -1.95, 0, -3.4, 0, 1);
for (const z of [9.2, 4, -1.2]) put('cabinLamp', 0, 2.6, z, 0, 0);
put('poster', 2.54, 0.9, -2.0, 3, 1); put('poster', 2.54, 0.9, 9.8, 3, 2); put('garland', 0, 2.48, 7, 0, 0); put('garland', 0, 2.48, 1, 0, 1);
// ───────────── вагон QA ─────────────
put('qaDesk', 1.75, 0, -7.9, 3, 0); put('qaDesk', 1.75, 0, -11.7, 3, 1); put('ceilDesk', -0.6, 1.68, -10.6, 1, 0); put('popup', -1.6, 1.4, -11.9, 0, 0, 0.3); put('popup', 0.9, 1.75, -16.4, 0, 1, -0.25); put('popup', -1.2, 1.5, -19.3, 0, 2, 0.2);
put('bugTank', -2.0, 0, -14.6, 0, 0); put('qaDesk', -1.8, 0, -17.4, 1, 2); put('bugTank', 2.0, 0, -18.4, 0, 1); put('kanban', -2.54, 1.0, -7.6 - 1, 1, 0); put('kanban', 2.54, 1.0, -13.9 - 0.6, 3, 1);
for (const z of [-9.4, -17]) put('cabinLamp', 0, 2.6, z, 0, 1);
put('poster', -1.75, 0.75, -12.9, 0, 3); put('poster', 1.75, 0.75, -12.9, 0, 4);
put('note', -2.54, 1.35, -13.85, 1, 0); put('note', 2.54, 1.3, -6.95, 3, 1); put('note', -2.54, 1.3, -6.95, 1, 2);
// ───────────── двор ─────────────
put('cargo', -1.8, 0, -26.6, 0, 1); put('lantern', -2.4, 0, -22.9); put('lantern', 2.4, 0, -32.6); put('arrow', 1.4, 0, -31.4, 0, 5); put('tree', -1.5, 1.15, -31.9, 0, 2);
// ───────────── прицеп с серверами ─────────────
put('rackBlock', PX - 1.5, 0, -43.6, 0, 0); put('rackBlock', PX + 1.9, 0, -40.8, 0, 1); put('rackBlock', PX + 0.6, 0, -46.0, 1, 2); put('lantern', PX - 2.7, 0, -35.5); put('arrow', PX + 2.1, 0, -48.1, 0, 0);
// ───────────── стрелка ─────────────
put('logPile', PX - 1.8, 0, -61.8, 0, 1); put('cargo', PX + 1.9, 0, -55.4, 0, 2); put('cargo', PX - 1.9, 0, -55.0, 0, 0); put('logPile', PX + 1.8, 0, -61.2, 0, 2); put('lantern', PX - 2.7, 0, -64.6); put('lantern', PX + 2.7, 0, -51.6);
// ───────────── VIP ─────────────
put('vipSofa', PX - 2.2, 0, -72.2, 1, 0); put('vipSofa', PX + 2.2, 0, -76.4, 3, 1); put('champagne', PX + 2.2, 0, -71.0, 0, 0); put('goldBoss', PX - 2.2, 0, -81.4, 0, 0); put('vipTable', PX - 1.9, 0, -76.6, 0, 0); put('goldBoss', PX + 2.2, 0, -81.8 + 0.3, 0, 1);
for (const z of [-72, -76, -80]) put('cabinLamp', PX, 2.95, z, 0, 2);
put('poster', PX - 2.84, 0.9, -78.5, 1, 5); put('poster', PX + 2.84, 0.9, -78.4, 3, 6); put('arrow', PX + 2.2, 0, -83.6, 0, 1);
// ───────────── арена ─────────────
put('cannon', 3.0, 0, -77.4, 3, 0); put('coalBin', 3.7, 0, -66.2, 0, 0); put('coalBin', 3.7, 0, -97.8, 0, 0);
put('cargo', -1.2, 0, -70.6, 0, 1); put('cargo', 1.9, 0, -73.2, 0, 2); put('cargo', -2.6, 0, -92.4, 0, 0); put('cargo', 0.6, 0, -94.2, 0, 3); put('logPile', 0.4, 0, -84.8 - 1.6, 1, 0);
put('lantern', 4.2, 0, -63.6); put('lantern', 4.2, 0, -100.6); put('banner', 0, 1.9, -102.18, 0, 1); put('poster', -2.4, 0.9, -102.18, 0, 7); put('poster', 2.4, 0.9, -102.18, 0, 8);
