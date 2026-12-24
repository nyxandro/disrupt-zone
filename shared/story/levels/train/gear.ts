/** Механизмы, точки действий, дороги ботов и припасы «Релиз-трейна». */
import type { MapBox, PickupSpot } from '../../../maps/types';
import type { Machines } from '../../../sim/machines';
import type { Link, UseSpot } from '../../types';
import { BEAMS, CARS, HALF, HALF_A, LAND, PX, SIGNS, SKY, passHazards } from './layout';

const b = (mat: MapBox['mat'], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): MapBox => ({ mat, min: [x0, y0, z0], max: [x1, y1, z1] });

/** Во сколько метрах от крайней крыши балка уже считается опасной: прыгать под ней тоже больно. */
const ROOM = 2;
export const TRAIN_GEAR: Machines = {
  gates: [
    { id: 'diner', look: 'slide:ДОШИРАК-ЭКСПРЕСС', boxes: [b('metal', -1, 0, 12.25, 1, 2.35, 12.4)] },
    { id: 'qaIn', look: 'slide:QA · НЕ СТУЧАТЬ', boxes: [b('metal', -1, 0, -6.15, 1, 2.35, -6)] },
    { id: 'qaMid', look: 'bars', boxes: [b('metal', -1, 0, -13.08, 1, 2.4, -12.92)] },
    { id: 'qaOut', look: 'slide:ВЫХОД (НАВЕРНОЕ)', boxes: [b('metal', -1, 0, -21, 1, 2.35, -20.85)] },
    // Невидимый заслон на месте хвоста: до расцепки снят, после неё за край двора не шагнуть.
    { id: 'tailShut', look: 'none', boxes: [b('clip', -3.4, -2, -22.5, 3.4, 9, -22.36)] },
    // Воздух между составами: через него перелетают только там и тогда, где положено.
    { id: 'skyA', look: 'none', boxes: [b('clip', SKY.x[0], -2, SKY.a[0], SKY.x[1], 14, SKY.a[1])] },
    { id: 'skyB', look: 'none', boxes: [b('clip', SKY.x[0], SKY.floor, SKY.b[0], SKY.x[1], 14, SKY.b[1])] },
    { id: 'vip', look: 'slide:VIP · ДЕНЬГИ ВПЕРЁД', boxes: [b('metal', PX - 1, 0, -69.15, PX + 1, 2.35, -69)] },
    { id: 'vipOut', look: 'slide:ЗОЛОТОЙ ПАРАШЮТ', boxes: [b('metal', PX - 1, 0, -83, PX + 1, 2.35, -82.85)] },
    // Запасная платформа за ареной: открыть — значит отгрызли.
    { id: 'spare', look: 'spare', boxes: [b('train:planks', -HALF, -0.3, CARS.spare[0], HALF, 0, CARS.spare[1]), b('train:boxRust', -2.4, 0, -57, -0.6, 1.2, -54.6), b('train:boxTeal', 0.7, 0, -53.6, 2.4, 1.2, -51.4)] },
  ],
  movers: [
    { id: 'winch', look: 'lift', mode: 'call', speed: 1.3, path: [[0, 0, 56.9], [0, LAND, 56.9]], boxes: [[-1.4, -0.3, -1.1, 1.4, 0, 1.1]] },
    { id: 'taxi', look: 'taxi', mode: 'call', speed: 2.6, path: [[4.2, 0, -28], [4.7, 2.4, -31], [6.0, 2.6, -36], [6.45, 0, -38.8]], boxes: [[-1.45, -0.3, -1.45, 1.45, 0, 1.45], [-1.45, 0, -1.45, 1.45, 0.5, -1.35], [-1.45, 0, 1.35, 1.45, 0.5, 1.45]] },
  ],
  pads: [
    { id: 'relief', look: 'fan', x: 0, y: LAND, z: 28.9, hx: 0.85, hz: 0.7, to: [0, LAND, 20.4], apex: 2.1, off: true },
    { id: 'eject', look: 'spring', x: PX, y: 0, z: -84.5, hx: 0.9, hz: 0.75, to: [1.4, 0, -90.2], apex: 4.2, off: true },
  ],
  flows: [{ id: 'gust', look: 'wind', kind: 'wind', min: [-3.1, 1.6, 26.6], max: [3.1, 7, 56.4], v: [5.2, 0, 1], off: true }],
  hazards: [
    ...passHazards('beamA', BEAMS, 'none', -3.1, 3.1, CARS.reefer[0] + 2.2 - ROOM, CARS.reefer[1] - 2.2 + ROOM, 16, [0, 1.5, 5]),
    ...passHazards('beamB', BEAMS, 'none', -3.1, 3.1, CARS.tankB[0] + 2.4, CARS.tankA[1] - 2.4, 16, [0, 1.5, 5]),
    // Знаки бьют везде, где их видно на уровне головы: от лестницы тамбура до лебёдки. Дальше щит откидывается вверх (client/story/levels/train/passing.ts).
    ...passHazards('sign', SIGNS, 'none', SIGNS.x0, SIGNS.x1, CARS.step[1] - 3.6, CARS.tankA[1] - 0.2, 16, [-3, 1.5, 3]),
    // Корма арены в третьей фазе: горит, пока сценарий не потушит.
    { id: 'burnA', look: 'blaze', at: [-2.3, 0, -66.2], box: [-2, 0, -2.9, 2, 1.8, 2.9], dmg: 14, push: [0, 3, -7], off: true },
    { id: 'burnB', look: 'blaze', at: [2.2, 0, -66.2], box: [-2, 0, -2.9, 2, 1.8, 2.9], dmg: 14, push: [0, 3, -7], off: true },
  ],
};

export const TRAIN_USES: readonly UseSpot[] = [
  { id: 'winch', look: 'lever:ЛЕБЁДКА', kind: 'hold', seconds: 4, x: -2.0, y: 0, z: 59.6, rot: 1, prompt: 'Крутить лебёдку' },
  // Вентили сдвинуты влево: знаки справа не достают, а под балкой крутят присев.
  { id: 'ventA', look: 'valve:ДАВЛЕНИЕ А', kind: 'hold', seconds: 3.5, x: -0.6, y: 3.2, z: 50.5, rot: 0, prompt: 'Стравить давление' },
  { id: 'ventB', look: 'valve:ДАВЛЕНИЕ Б', kind: 'hold', seconds: 3.5, x: -0.6, y: 3.2, z: 35.3, rot: 0, prompt: 'Стравить давление' },
  { id: 'qaLever', look: 'lever:ДЕРЖИ — ОТКРОЕТСЯ', kind: 'lever', x: -2.05, y: 0, z: -9.2, rot: 1, prompt: 'Держать дверь' },
  { id: 'qaBack', look: 'lever:ЗАКЛИНИТЬ ДВЕРЬ', kind: 'hold', seconds: 1.6, x: 2.05, y: 0, z: -15.6, rot: 3, prompt: 'Заклинить дверь костылём' },
  { id: 'unhook', look: 'lever:РАСЦЕПКА', kind: 'hold', seconds: 11, x: 1.9, y: 0, z: -23.6, rot: 2, prompt: 'Отцепить хвост' },
  { id: 'fork', look: 'lever:СТРЕЛКА', kind: 'hold', seconds: 9, x: PX, y: 0, z: -58, rot: 0, prompt: 'Держать стрелку' },
  { id: 'cellA', look: 'battery:ЖДУН', kind: 'item', x: PX - 0.3, y: 0, z: -43.9, rot: 0, prompt: 'Взять батарею' },
  { id: 'cellB', look: 'battery:ЖДУН', kind: 'item', x: PX, y: 0, z: -63.4, rot: 0, prompt: 'Взять батарею' },
  { id: 'cells', look: 'socket:battery', kind: 'socket', x: PX + 1.7, y: 0, z: -58, rot: 0, prompt: 'Вставить батарею' },
  { id: 'coalA', look: 'battery:ФИЧА', kind: 'item', x: 3.3, y: 0, z: -64.6, rot: 3, prompt: 'Взять фичу' },
  { id: 'coalB', look: 'battery:ФИЧА', kind: 'item', x: 3.3, y: 0, z: -99.2, rot: 3, prompt: 'Взять фичу' },
  { id: 'gun', look: 'socket:battery', kind: 'socket', x: 2.0, y: 0, z: -79.4, rot: 3, prompt: 'Зарядить пушку' },
  { id: 'railL', look: 'lever:СТРЕЛКА Л', kind: 'lever', x: -3.4, y: 0, z: -99.6, rot: 0, prompt: 'Держать стрелку' },
  { id: 'railR', look: 'lever:СТРЕЛКА П', kind: 'lever', x: 3.4, y: 0, z: -96.2, rot: 3, prompt: 'Держать стрелку' },
];

export const TRAIN_LINKS: readonly Link[] = [
  { from: [0, 0, 58.8], to: [0, LAND, 55.0], by: 'mover', id: 'winch' },
  { from: [2.1, 0, -28], to: [8.8, 0, -38.8], by: 'mover', id: 'taxi' },
];

const food = (kind: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot => ({ kind, x, y, z });
export const TRAIN_PICKUPS: PickupSpot[] = [
  food('ammo', -2, 0, 71.4), food('doshik', 2, 0, 70.6), food('coffee', 1.9, LAND, 54.7),
  food('ammo', -1.9, LAND, 39.4), food('shawarma', -1.9, 0, 16.6), food('ammo', 1.9, 0, 15.4),
  food('doshik', 1.9, 0, -1.6), food('energy', 1.9, 0, -4.0), food('ammo', -1.9, 0, -19.6), food('coffee', 1.9, 0, -19.6),
  food('ammo', -1.9, 0, -24.4), food('doshik', -1.9, 0, -29.2),
  // На прицепе с серверами еды нет: её сбрасывает сценарий, иначе голодные боты заранее ломятся туда со двора.
  food('ammo', 9, 0, -63.9), food('doshik', 13, 0, -63.9),
  food('ammo', 9, 0, -67.9), food('shawarma', 13.1, 0, -80.6), food('coffee', 8.9, 0, -80.6),
  food('ammo', 3.4, 0, -74.5), food('ammo', 3.4, 0, -90.4), food('doshik', -HALF_A + 1, 0, -100), food('shawarma', 3.4, 0, -86.4), food('coffee', 3.4, 0, -70.6),
];
