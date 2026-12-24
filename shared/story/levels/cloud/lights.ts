/** Лампы «Счёта за облако»: снаружи хватает заката, поэтому фонари только подкрашивают; в туче и в биллинге — всерьёз. */
import type { MapLight } from '../../../maps/types';
import { BILL } from './spots';

const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const GOLD = '#ffd28a', TEAL = '#7fe9ff', PINK = '#ff9ac0', VOLT = '#9fb4ff', VIOLET = '#b48cff', RED = '#ff6a50';
const { f, f2 } = BILL;
export const CLOUD_LIGHTS: MapLight[] = [
  L(-7.5, 3.4, 89.4, GOLD, 16, 9), L(7.6, 3.4, 87, GOLD, 16, 9), L(-15.4, 8, 66.4, TEAL, 22, 11), L(28.5, 14.4, 53.2, PINK, 26, 11), L(4, 18, 27, GOLD, 16, 10),
  L(-28.6, 12, 33, GOLD, 18, 9), L(-26, 25, 7.4, TEAL, 18, 9), L(32.6, 20, 14.6, PINK, 18, 9),
  L(4, 18.6, -11, VOLT, 40, 13), L(8.2, 20, -11, VOLT, 26, 9), L(-11, 20.6, -19, VIOLET, 38, 12), L(-7.4, 23.4, -32, VOLT, 40, 13), L(0, 23.4, -32, VIOLET, 34, 12), L(-4, 23.6, -40, TEAL, 40, 13), L(11.5, 25.4, -44, VOLT, 34, 12),
  L(0, f + 3, -59.4, GOLD, 30, 11), L(0, f + 6.5, -63, GOLD, 40, 15), L(0, f + 6.5, -70, TEAL, 40, 15), L(0, f + 2.6, -74, RED, 26, 9),
  L(-14, f + 3.2, -60.4, GOLD, 32, 10), L(-14.4, f + 3.2, -67, PINK, 30, 10), L(-14.4, f + 3.2, -74, TEAL, 30, 10), L(14.4, f + 3.2, -60, GOLD, 32, 10), L(14.4, f + 3.2, -67, TEAL, 30, 10), L(14.4, f + 3.2, -74, PINK, 30, 10),
  L(-14, f2 + 3.4, -60.4, GOLD, 34, 11), L(-14, f2 + 3.4, -67, GOLD, 34, 11), L(-14, f2 + 3.4, -74, PINK, 34, 11), L(14.4, f2 + 3.4, -60.4, TEAL, 34, 11), L(14.4, f2 + 3.4, -67, GOLD, 34, 11), L(14.4, f2 + 3.4, -74, GOLD, 34, 11),
  L(-14, 29, -117, RED, 22, 9), L(14, 29, -117, RED, 22, 9),
];
