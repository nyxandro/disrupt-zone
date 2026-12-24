/** Лампы «Релиз-трейна»: натриевые фонари на площадках, тёплые вагоны, больничный свет QA, красное на арене. */
import type { MapLight } from '../../../maps/types';
import { PX } from './layout';

const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const SODIUM = '#ffab4a', CYAN = '#35d6ff', PINK = '#ff5fb0', WARM = '#ffd59a', SICK = '#b8ffd0', RED = '#ff4a3c', GOLD = '#ffcf6a';
export const TRAIN_LIGHTS: MapLight[] = [
  L(-2.2, 2.6, 106.6, SODIUM, 30, 11), L(1.6, 3.2, 101.5, SODIUM, 26, 10), L(-1.8, 5, 95.4, CYAN, 22, 10),
  L(2.2, 4.8, 89.6, SODIUM, 26, 10), L(-1.6, 5.4, 83, CYAN, 26, 12), L(2.2, 4.8, 76.2, SODIUM, 26, 10),
  L(-1.6, 3.4, 69.8, SODIUM, 32, 12), L(1.6, 3.4, 62, PINK, 30, 12),
  L(-2, 4.9, 54.6, CYAN, 26, 11), L(1.4, 5.6, 47.4, SODIUM, 26, 12), L(-2, 4.9, 42.2, PINK, 26, 11), L(1.4, 5.6, 34.4, SODIUM, 26, 12), L(0, 4.9, 28.4, CYAN, 28, 11),
  L(1.4, 4.9, 20.6, SODIUM, 24, 10), L(0, 3.6, 14.8, RED, 28, 11),
  L(0, 2.5, 9.2, WARM, 34, 9), L(0, 2.5, 4, WARM, 34, 9), L(0, 2.5, -1.2, WARM, 34, 9),
  L(0, 2.5, -9.4, SICK, 32, 9), L(0, 2.5, -17, SICK, 32, 9), L(-1.6, 1.4, -14.4, PINK, 14, 6),
  L(-1.6, 3.2, -24.6, SODIUM, 32, 12), L(1.2, 3.4, -31, CYAN, 28, 11),
  L(PX - 1, 3.4, -37.6, CYAN, 34, 13), L(PX + 1, 3.4, -46, PINK, 32, 13), L(PX, 3.6, -58, SODIUM, 40, 14), L(PX - 1, 3, -67.6, GOLD, 30, 11),
  L(PX, 2.8, -72, GOLD, 34, 10), L(PX, 2.8, -76, GOLD, 34, 10), L(PX, 2.8, -80, GOLD, 34, 10), L(PX, 3, -84.4, RED, 28, 10),
  L(2.6, 4, -65.4, SODIUM, 40, 15), L(-2.6, 4.4, -74, RED, 40, 16), L(2.6, 4.4, -82, CYAN, 40, 16), L(-2.6, 4.4, -90, RED, 40, 16), L(2.6, 4, -99, SODIUM, 40, 15),
];
