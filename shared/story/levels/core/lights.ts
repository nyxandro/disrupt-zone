/** Лампы: в бездне светит только то, на что стоит смотреть. */
import type { MapLight } from '../../../maps/types';
import { CTRL, KEYS, MEET, PORT, RULES, VOTES, WKEY, Y, ZKEY } from './layout';

const RED = '#ff2a3c', WHITE = '#eaf2ff';
const at = (x: number, y: number, z: number, color: string, intensity = 18, distance = 11): MapLight => ({ x, y, z, color, intensity, distance });
export const CORE_LIGHTS: MapLight[] = [
  at(0, 3, 87.4, WHITE, 16), at(0, 3.4, 40, RED, 16), at(-6, 3.4, 46, WHITE, 14), at(7, 3.4, 44, WHITE, 14),
  // Воспоминания светят своими красками.
  at(23, 3.2, 42, '#ff8fc4', 22), at(31, 3.2, 42, '#7df5cf', 22), at(39.6, 3, 42, '#22e2f5', 16), at(30, 3.4, 0, '#b6f23a', 22), at(35.4, 4, -5, '#ff5fd2', 18), at(21, 6.4, -10.6, '#ffb04a', 16), at(29.6, 9.4, -16.6, '#c36bff', 16),
  at(20, 11, -24, '#8fb8ff', 18), at(8, 11, -24, '#ffb45a', 18), at(-9, 12.4, -19, '#ffd9a0', 18), at(-19.2, 14, -11, '#ffc2e0', 18), at(-31, 10.4, -13.6, '#ffe2b0', 20),
  at(-30, 8, -26, RED, 20, 14), at(-30, 7, -42.6, RED, 22), at(PORT[0], 7, PORT[2] + 1.6, WHITE, 18), ...RULES.slice(0, 2).map((r) => at(r.x, r.y + 2.4, r.z, WHITE, 14, 8)),
  at(MEET.x, 9.6, MEET.z, WHITE, 40, 22), ...VOTES.map((v) => at(v.x, Y.meet + 2.6, v.z, RED, 14, 8)), at(0, 7.6, -71.6, RED, 14),
  at(-10.5, 12, -87, WHITE, 28, 16), at(10.5, 12, -87, WHITE, 28, 16), at(0, 11.4, -94, RED, 26, 15),
  at(CTRL[0], 3, CTRL[2], WHITE, 18), at(ZKEY[0], 3, ZKEY[2], WHITE, 18), at(WKEY[0], 2.6, WKEY[2], RED, 18), at(0, 4, (KEYS.z0 + KEYS.z1) / 2, WHITE, 30, 18), at(12, 4, KEYS.z0 + 5, WHITE, 24, 15),
];
