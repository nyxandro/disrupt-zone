/** Главные места уровня «cables»: одни и те же числа нужны карте, сценарию, червю и виду. */
import type { SpawnPoint } from '../../../maps/types';
import type { V3 } from '../../../protocol';

/** Высоты полов. */
export const Y = { duct: 22, plaza: 18, fork: 10, desk: 5, base: 2, ledge: 7.6, east: 5.6, south: 3.6, ring: 11, top: 18, cold: 18, mezz: 21.4, arena: 12 } as const;

/** Арена: колонна посередине и шесть площадок вокруг неё. */
export const ARENA = { x: -52, y: Y.arena, z: -18, core: 3, ring: 21.5 } as const;
export interface Deck { x: number; z: number; /** Резиновый коврик по внешнему краю: ток его не берёт. */ mat: readonly [number, number, number, number]; /** Железная часть, по которой пускают ток. */ iron: readonly [number, number, number, number] }
const deck = (x: number, z: number, out: 'e' | 'w' | 'n' | 's'): Deck => {
  const a = x - 4, b = z - 4, c = x + 4, d = z + 4, m = 2.4;
  return { x, z,
    mat: out === 'e' ? [c - m, b, c, d] : out === 'w' ? [a, b, a + m, d] : out === 'n' ? [a, b, c, b + m] : [a, d - m, c, d],
    iron: out === 'e' ? [a, b, c - m, d] : out === 'w' ? [a + m, b, c, d] : out === 'n' ? [a, b + m, c, d] : [a, b, c, d - m] };
};
/** По кругу от входа: восток, юго-восток, юго-запад, запад, северо-запад, северо-восток. */
export const DECKS: readonly Deck[] = [deck(-37, -18, 'e'), deck(-44.5, -5, 's'), deck(-59.5, -5, 's'), deck(-67, -18, 'w'), deck(-59.5, -31, 'n'), deck(-44.5, -31, 'n')];

const east = -Math.PI / 2, west = Math.PI / 2, north = 0;
const row = (x: number, y: number, z: number, yaw: number, dx: number, dz: number): SpawnPoint[] => [0, 1, 2].map((i) => ({ x: x + dx * i, y, z: z + dz * i, yaw }));
/** Где отряд появляется в начале каждого отрезка. */
export const SPAWNS = {
  start: row(-94, Y.duct, 34, east, -1.5, 0),
  canyon: row(-86, Y.fork, 32.2, east, 0, 2.8),
  fans: row(56.5, Y.base, 32.2, east, 0, 2.8),
  cold: row(69.5, Y.cold, -11.5, west, 0, -2.4),
  boss: row(-35, Y.arena, -20.4, west, 0, 2.4),
} as const;
export const FACING = { east, west, north } as const;
export const spot = (x: number, y: number, z: number): V3 => [x, y, z];
