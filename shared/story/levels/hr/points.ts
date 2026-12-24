/** Точки действий, переходы для ботов, припасы, лампы и места появления на этажах HR. */
import type { MapLight, PickupSpot, SpawnPoint } from '../../../maps/types';
import type { Link, UseSpot } from '../../types';

const at = (x: number, z: number, yaw: number, y = 0): SpawnPoint => ({ x, y, z, yaw });
const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI;
/** Где появляется отряд на каждом отрезке. */
export const SPAWNS: readonly (readonly SpawnPoint[])[] = [
  [at(-49, 34, 0), at(-47.6, 34.6, 0), at(-50.4, 34.6, 0)],
  [at(-49, 5.4, 0), at(-47.8, 5.8, 0), at(-50.2, 5.8, 0)],
  [at(-28, -33.1, E), at(-28.6, -32.2, E), at(-28.6, -34, E)],
  [at(-24.3, -8, S), at(-25.4, -8.6, S), at(-23.2, -8.6, S)],
  [at(15.4, 11, E, 15), at(14.8, 9.8, E, 15), at(14.8, 12.2, E, 15)],
];

export const USES: UseSpot[] = [
  { id: 'a_bell', kind: 'button', x: -49, y: 0, z: 26.6, rot: 0, prompt: 'Позвонить на ресепшен', look: 'button:ЗВОНИТЬ 1 РАЗ' },
  { id: 'a_open', kind: 'button', x: -38.6, y: 5, z: 17.2, rot: 3, prompt: 'Отключить турникеты', look: 'button:ТУРНИКЕТЫ' },
  { id: 'b_next', kind: 'hold', x: -49, y: 0, z: -14.2, rot: 0, prompt: 'Листать очередь', seconds: 24, look: 'terminal:СЛЕДУЮЩИЙ!' },
  { id: 'b_lever', kind: 'lever', x: -60.2, y: 0, z: -36.4, rot: 0, prompt: 'Держать дверь', look: 'lever:ДВЕРЬ' },
  { id: 'b_lock', kind: 'button', x: -41, y: 0, z: -36.8, rot: 0, prompt: 'Подпереть дверь стулом', look: 'button:ЗАКЛИНИТЬ' },
  { id: 'c_stop', kind: 'lever', x: -18.8, y: 0, z: -19, rot: 3, prompt: 'Придержать штампы', look: 'lever:СТОП-ШТАМП' },
  { id: 'c_file', kind: 'item', x: 14.6, y: 0.8, z: -24, rot: 3, prompt: 'Взять личное дело', look: 'dossier' },
  { id: 'c_scan', kind: 'socket', x: -20.4, y: 0, z: -11.6, rot: 2, prompt: 'Вставить личное дело', reach: 2.4, look: 'scanner' },
  { id: 'd_left', kind: 'lever', x: -29.2, y: 5, z: 8.4, rot: 1, prompt: 'Держать давление', look: 'lever:ДАВЛЕНИЕ' },
  { id: 'd_right', kind: 'lever', x: 11.2, y: 10, z: 17.8, rot: 3, prompt: 'Держать давление', look: 'lever:ДАВЛЕНИЕ' },
  { id: 'e_phone0', kind: 'lever', x: 34, y: 15, z: -9.4, rot: 0, prompt: 'Звонить Генеральной', look: 'phone' },
  { id: 'e_phone1', kind: 'lever', x: 34, y: 15, z: 31.4, rot: 2, prompt: 'Звонить Генеральной', look: 'phone' },
  { id: 'e_phone2', kind: 'lever', x: 21.4, y: 15, z: 11, rot: 3, prompt: 'Звонить Генеральной', look: 'phone' },
];

/** Начало перехода нарочно в воздухе: сойти с лифта боты умеют, а вызывать его ради рычагов на балконах не должны. */
export const LINKS: Link[] = [{ from: [-14, 15, 11], to: [-3, 15, 11], by: 'mover', id: 'd_lift' }];

export const PICKUPS: PickupSpot[] = [
  { kind: 'coffee', x: -36, y: 5, z: 26 }, { kind: 'ammo', x: -46.6, y: 0, z: 12 },
  { kind: 'ammo', x: -53.2, y: 0, z: -13.2 }, { kind: 'doshik', x: -33.4, y: 0, z: 1.2 }, { kind: 'coffee', x: -64, y: 0, z: -26 }, { kind: 'ammo', x: -38, y: 0, z: -20 },
  { kind: 'ammo', x: -23.6, y: 0, z: -29.4 }, { kind: 'shawarma', x: 10.2, y: 0, z: -32 }, { kind: 'ammo', x: 7.6, y: 0, z: -20.6 },
  { kind: 'ammo', x: -20, y: 0, z: -5 }, { kind: 'shawarma', x: -28, y: 5, z: 24 }, { kind: 'ammo', x: -28, y: 5, z: -2 }, { kind: 'energy', x: 10, y: 10, z: 5 }, { kind: 'ammo', x: 10, y: 10, z: 21 },
  { kind: 'ammo', x: 10.2, y: 15, z: 16.4 }, { kind: 'shawarma', x: 6, y: 15, z: 16.4 }, { kind: 'ammo', x: 15, y: 15, z: 25 }, { kind: 'doshik', x: 15, y: 15, z: -3 }, { kind: 'energy', x: 21, y: 15, z: 27.6 },
];

const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const WARM = '#ffe2c8', PINK = '#ff7db8', MINT = '#7ff0d2', LILAC = '#c9a8ff', GOLD = '#ffc27a', HOT = '#ff4f9a';
export const LIGHTS: MapLight[] = [
  // вестибюль
  L(-60, 8.4, 33, WARM, 70, 16), L(-49, 8.4, 33, WARM, 70, 16), L(-38, 8.4, 33, WARM, 60, 15), L(-60, 8.4, 20.5, PINK, 55, 15), L(-49, 8.4, 21, WARM, 65, 16), L(-36, 9, 20, MINT, 32, 11), L(-36, 4, 22, PINK, 14, 8), L(-49, 6, 9.4, PINK, 34, 13), L(-62, 7, 11, MINT, 30, 12), L(-36, 7, 11, MINT, 30, 12),
  // приёмная
  L(-55, 5.6, -7, WARM, 40, 12), L(-43, 5.6, -7, WARM, 40, 12), L(-55, 5.6, 1, WARM, 40, 12), L(-43, 5.6, 1, WARM, 40, 12), L(-62.8, 5.2, -3, MINT, 28, 11), L(-33.4, 5.2, -3, PINK, 28, 11), L(-49, 4.6, -13.8, HOT, 26, 10),
  // архив
  L(-60, 4.5, -21, WARM, 24, 11), L(-52, 4.5, -26, MINT, 24, 11), L(-60, 4.5, -33, LILAC, 24, 11), L(-38, 4.5, -21, WARM, 24, 10), L(-38, 4.5, -33, PINK, 24, 10),
  // конвейер
  L(-23.5, 8.2, -31, WARM, 55, 15), L(-23.5, 8.2, -17, WARM, 55, 15), L(11.5, 8.2, -31, WARM, 55, 15), L(11.5, 8.2, -17, PINK, 55, 15), L(-6, 8.4, -33, MINT, 60, 16), L(-6, 8.4, -24, HOT, 55, 16), L(-6, 8.4, -14, MINT, 55, 16), L(-6, -5, -30, HOT, 60, 15), L(-6, -5, -18, HOT, 60, 15),
  // атриум
  L(-20, 4, -7, PINK, 20, 9), L(-27.6, 4, 12, MINT, 20, 10), L(-20, 4, 29.6, PINK, 20, 9), L(2, 4, 29.6, MINT, 20, 9), L(9.6, 4, 12, PINK, 22, 10), L(-9, 9, 2, WARM, 70, 19), L(-9, 9, 20, WARM, 70, 19), L(-28, 8.6, 6, PINK, 24, 10), L(10, 8.6, 14, MINT, 24, 10), L(-28, 13, 18, MINT, 30, 12), L(10, 13.4, 14, PINK, 26, 11), L(-20.6, 21, 21, WARM, 110, 24), L(1.4, 21, -1.6, WARM, 110, 24), L(8, 18.6, 11, GOLD, 34, 12), L(-24, 20, 2, LILAC, 60, 18), L(4, 20, 26, LILAC, 60, 18),
  // кабинет
  L(27, 27, 11, GOLD, 150, 30), L(16, 19, 11, GOLD, 34, 12), L(23, 21, -8, HOT, 44, 14), L(23, 21, 30, HOT, 44, 14), L(42, 22, -8, GOLD, 60, 17), L(42, 22, 30, GOLD, 60, 17), L(45, 29, 11, PINK, 85, 28), L(57, 24, -4, HOT, 70, 18), L(57, 24, 26, HOT, 70, 18),
];
export { E as EAST, S as SOUTH, W as WEST };
