/** Точки действий, припасы, лампы и места появления в казино-банке. */
import type { MapLight, PickupSpot, SpawnPoint } from '../../../maps/types';
import type { Link, UseSpot } from '../../types';
import { BOARD, HALL, HARPOONS, PIT, PITCH, SAFE, SIGNS, SIGN_NAMES, WHEEL } from './layout';

const at = (x: number, y: number, z: number, yaw: number): SpawnPoint => ({ x, y, z, yaw });
const E = -Math.PI / 2;
/** Где появляется отряд на каждом отрезке. */
export const SPAWNS: readonly (readonly SpawnPoint[])[] = [
  [at(-46, HALL.up, 41.6, 0), at(-44.6, HALL.up, 42.2, 0), at(-47.4, HALL.up, 42.2, 0)],
  [at(-46, 0, 1.4, 0), at(-44.6, 0, 2, 0), at(-47.4, 0, 2, 0)],
  [at(-24, 0, -34, E), at(-24.6, 0, -32.9, E), at(-24.6, 0, -35.1, E)],
  [at(20.4, 0, 9.6, Math.PI), at(21.6, 0, 9.4, Math.PI), at(19.4, 0, 9.4, Math.PI)],
  [at(38.4, SAFE.y, 37, E), at(37.8, SAFE.y, 35.8, E), at(37.8, SAFE.y, 38.2, E)],
];

const WY = WHEEL.y;
export const USES: UseSpot[] = [
  { id: 'a_vip0', kind: 'plate', x: -55, y: 0, z: 18.6, prompt: 'Встать на VIP-коврик', reach: 1.1, look: 'plate:VIP' },
  { id: 'a_vip1', kind: 'plate', x: -37, y: 0, z: 18.6, prompt: 'Встать на VIP-коврик', reach: 1.1, look: 'plate:VIP' },
  { id: 'a_tie', kind: 'item', x: -46, y: 1, z: 26.2, rot: 0, prompt: 'Взять галстук основателя', look: 'tie' },
  { id: 'a_scan', kind: 'socket', x: -41.4, y: 0, z: 7.6, rot: 0, prompt: 'Предъявить галстук', reach: 2.4, look: 'facecontrol' },
  { id: 'b_click', kind: 'hold', x: -46, y: PITCH.stage, z: -28.6, rot: 2, prompt: 'Следующий слайд', seconds: 3, look: 'lectern' },
  { id: 'c_fuse', kind: 'hold', x: WHEEL.x, y: WY + 0.7, z: WHEEL.z - 2.3, rot: 2, prompt: 'Снять тормоза с предохранителя', seconds: 3, look: 'terminal:ПРЕДОХРАНИТЕЛЬ' },
  { id: 'c_brake0', kind: 'lever', x: WHEEL.x, y: WY, z: WHEEL.z - 21.4, rot: 0, prompt: 'Держать тормоз', look: 'brake' },
  { id: 'c_brake1', kind: 'lever', x: WHEEL.x + 21.4, y: WY, z: WHEEL.z, rot: 3, prompt: 'Держать тормоз', look: 'brake' },
  { id: 'c_brake2', kind: 'lever', x: WHEEL.x, y: WY, z: WHEEL.z + 21.4, rot: 2, prompt: 'Держать тормоз', look: 'brake' },
  { id: 'd_read', kind: 'plate', x: BOARD.x, y: SAFE.y, z: 19.7, prompt: 'Стоять и читать код', reach: 1.1, look: 'plate:ЧИТАЙ' },
  ...SIGNS.map((s, i): UseSpot => ({ id: `d_key${i}`, kind: 'button', x: 34.7, y: SAFE.y, z: 23.7 + i * 1.7, rot: 3, prompt: `Нажать: ${SIGN_NAMES[i]}`, look: `sign:${s}` })),
  ...HARPOONS.map((h): UseSpot => ({ id: h.id, kind: 'lever', x: h.x, y: PIT.y, z: h.z, rot: h.rot, prompt: 'Держать гарпун', look: 'harpoon' })),
];

export const LINKS: Link[] = [];

const food = (kind: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot => ({ kind, x, y, z });
export const PICKUPS: PickupSpot[] = [
  food('ammo', -62.6, 0, 37.6), food('coffee', -29.4, 0, 37.6), food('energy', -28.6, 5, 9), food('doshik', -63.6, 5, 38),
  food('ammo', -36.4, 0, 0.6), food('shawarma', -56, 0, 0.6), food('ammo', -61, PITCH.stage, -31), food('doshik', -31.4, PITCH.stage, -40.6),
  food('ammo', -22.8, 0, -39.6), food('coffee', WHEEL.x - 21.2, WY, WHEEL.z + 1.6), food('ammo', WHEEL.x - 21.2, WY, WHEEL.z - 1.6), food('shawarma', 15.4, 0, 4.6), food('ammo', 23.8, 0, 1.4),
  food('energy', 24.6, 0, 15.4), food('ammo', -24.4, 0, 20), food('doshik', -24.4, 0, 41), food('coffee', -3.2, 1.4, 22.4),
  food('ammo', 20.2, SAFE.y, 42.4), food('shawarma', 20.2, SAFE.y, 18.6),
  food('ammo', 37.6, SAFE.y, 42.6), food('doshik', 37.6, SAFE.y, 31.4), food('ammo', 44, PIT.y, -5.6), food('ammo', 85.6, PIT.y, 40.6), food('shawarma', 85.6, PIT.y, -5), food('coffee', 45, PIT.y, 41.6),
];

const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const GOLD = '#ffcf7a', AMBER = '#ffa84a', EMER = '#3fe0a0', ROSE = '#ff5a78', RED = '#ff3a48', WARM = '#ffe6c0', AQUA = '#4fd8ff', VIO = '#c08aff';
export const LIGHTS: MapLight[] = [
  // парадный зал
  L(-46, 11, 18.6, GOLD, 170, 27), L(-46, 4.4, 18.6, AMBER, 46, 12), L(-46, 10.6, 39, GOLD, 60, 17), L(-61, 6, 14, AQUA, 60, 15), L(-61, 6, 27, AQUA, 60, 15), L(-28.6, 3.6, 12, ROSE, 26, 10), L(-28.6, 3.6, 24, ROSE, 26, 10), L(-28.6, 9, 18, GOLD, 40, 14), L(-46, 7, 7, EMER, 44, 14), L(-58, 3.2, 37.6, AMBER, 24, 10), L(-33, 3.2, 37.6, EMER, 24, 10), L(-57, 11, 8, ROSE, 40, 14), L(-35, 11, 8, ROSE, 40, 14),
  // питч-зал
  L(-46, 9, -1, GOLD, 60, 17), L(-58, 7, -12, AMBER, 46, 15), L(-34, 7, -12, AMBER, 46, 15), L(-46, 6, -21, ROSE, 44, 16), L(-51, 6.4, -31, WARM, 70, 16), L(-41, 6.4, -31, WARM, 70, 16), L(-46, 5.4, -39, VIO, 40, 14), L(-61.4, 4, -36, AMBER, 26, 11), L(-30.4, 4, -36, AMBER, 26, 11), L(-64, 5.8, -15, ROSE, 16, 7), L(-28, 5.8, -15, ROSE, 16, 7),
  // рулетка
  L(0, 14, -18, GOLD, 200, 30), L(-20.6, 4.6, -38, AMBER, 46, 14), L(21, 4.6, 2, AMBER, 46, 14), L(0, 1.8, -39, RED, 30, 10), L(21, 1.8, -18, RED, 30, 10), L(0, 1.8, 3, RED, 30, 10), L(-21, 1.8, -18, EMER, 26, 10), L(-14, 8, -4, ROSE, 60, 18), L(14, 8, -32, ROSE, 60, 18),
  // лазеры
  L(22, 4.4, 12.5, AMBER, 30, 11), L(12, 4.6, 12.5, RED, 26, 11), L(1, 4.6, 12.5, RED, 26, 11), L(-9, 4.6, 12.5, RED, 26, 11), L(-19, 4.4, 12.5, EMER, 32, 11),
  // шахта
  L(-22, 5, 24, AMBER, 44, 14), L(-22, 5, 37, AMBER, 44, 14), L(-3.2, 7, 24, GOLD, 50, 15), L(-3.2, 7, 37, GOLD, 50, 15), L(-3, -11, 30, GOLD, 200, 26), L(8, -11, 24, AMBER, 120, 20), L(-11, -11, 38, AMBER, 120, 20), L(15.4, 9, 24, EMER, 40, 14), L(15.4, 9, 37, EMER, 40, 14),
  // сейф
  L(27, 11, 38, GOLD, 80, 18), L(27, 10, 27, WARM, 60, 16), L(30, 8.4, 19.6, EMER, 30, 10), L(33, 8, 33, AMBER, 30, 11),
  // яма
  L(63, 16, 18, GOLD, 260, 38), L(44, 4, -2, EMER, 80, 20), L(82, 4, -2, ROSE, 80, 20), L(82, 4, 38, EMER, 80, 20), L(47, 3, 39, ROSE, 70, 18), L(39, 9, 37, GOLD, 40, 13), L(63, 3, -5, RED, 40, 14), L(85, 3, 18, RED, 40, 14), L(64, 3, 41, RED, 40, 14),
];
