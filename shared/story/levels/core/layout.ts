/**
 * Разметка ядра: где какой обломок мира висит в бездне. Общая для карты, сценария и вида.
 * Север — -Z. Дорога идёт к кабинету директора; сам он виден с первого шага: торчит за клавиатурой.
 */
import type { V3 } from '../../../protocol';

/** Прямоугольник пола: [x0, z0, x1, z1]. */
export type Rect = readonly [number, number, number, number];

// ───────────── высоты ─────────────
export const Y = {
  boot: 0, slop: 0.6, slopB: 3.6, slopC: 6.4, roof: 8, cloudA: 9.4, cloudB: 11, cloudC: 7,
  /** Файрвол, его балконы, планёрка. */
  wall: 4, balcony: 7.2, meet: 4,
  /** Рабочий стол и клавиатура перед монитором. */
  desk: 8, keys: 0,
  /** Откуда растёт сам директор. */
  boss: -6,
} as const;

// ───────────── 1. Загрузка ─────────────
export const BRIDGE = { half: 2.4, z0: 82, z1: 58 } as const;
/** Полоса загрузки: где стоят её фронты и сколько на них процентов. */
export const LOADS = [{ id: 'load0', z: 81.8, pct: 0 }, { id: 'load1', z: 76, pct: 25 }, { id: 'load2', z: 70, pct: 50 }, { id: 'load3', z: 64, pct: 75 }] as const;
export const ANY = { x: 0, z: 87.4, half: 1.5 } as const;

// ───────────── 2. Воспоминания ─────────────
/** Рамки-окна, в которых живут воспоминания: середина проёма, куда повёрнута, подпись. */
export const FRAMES = [
  { x: 17, y: Y.boot, z: 42, rot: 1, n: 0 }, { x: 36.9, y: Y.boot, z: 42, rot: 1, n: 1 }, { x: 28.6, y: Y.slop, z: 4.4, rot: 0, n: 2 }, { x: 21.6, y: Y.roof, z: -24, rot: 1, n: 3 }, { x: 2.7, y: Y.roof, z: -24, rot: 1, n: 4 },
] as const;
export const HR = { x0: 17, x1: 37, z0: 37.5, z1: 46.5 } as const;
/** Штампы по двум дорожкам: пока в одной бьёт, в другой можно проскочить. */
export const STAMPS = [21.4, 26, 30.6].flatMap((x, i) => [{ x, z: 39.9, phase: i * 0.9 }, { x, z: 44.1, phase: i * 0.9 + 1.35 }]);
export const TRAIN = { x0: 2, x1: 24.4, z: -24, half: 2.6 } as const;
/** Балки летят навстречу и гаснут у рамки воспоминания: за ней приземляются с гриба, там бить нечестно. Между балками столько секунд. */
export const BEAMS = { speed: 13, from: -20, to: 20.4, gap: 1.2 } as const;

// ───────────── 3. Файрвол ─────────────
export const WALL = { x0: -43, x1: -17, z0: -21.4, z1: -60, curtain: -46 } as const;
/** Рубильники-правила: два балкона и островок посередине. */
export const RULES = [
  { id: 'rule1', x: -41.2, y: Y.balcony, z: -36.6, rot: 1 as const }, { id: 'rule2', x: -18.8, y: Y.balcony, z: -36.6, rot: 3 as const }, { id: 'rule3', x: -30, y: Y.wall, z: -42.2, rot: 0 as const },
] as const;
/** Огненные полосы: первая тройка — до островка, вторая — за завесой. Огонь бежит волной на север. */
export const FIRES = [
  { id: 'fireA0', z: -31.4, phase: 0 }, { id: 'fireA1', z: -34.4, phase: -0.75 }, { id: 'fireA2', z: -37.4, phase: -1.5 },
  { id: 'fireB0', z: -48.2, phase: 0 }, { id: 'fireB1', z: -51.2, phase: -0.75 }, { id: 'fireB2', z: -54.2, phase: -1.5 },
] as const;
export const FIRE = { deep: 1.05, warn: 0.9, on: 0.7, rest: 1.5 } as const;
export const CAGE: V3 = [-30, Y.wall, -44.4];
export const PORT: V3 = [-30, Y.wall, -58.2];

// ───────────── 4. Планёрка ─────────────
export const MEET = { x: 4, z: -54, r: 16.4 } as const;
export const TABLE = { x0: -3.5, x1: 11.5, z0: -56, z1: -52, top: 0.92 } as const;
export const VOTES = [
  { id: 'vote0', x: -6.4, z: -44.8 }, { id: 'vote1', x: 13.6, z: -45.4 }, { id: 'vote2', x: 8.4, z: -66.2 },
] as const;
/** Голограммы прошлых боссов: на своих постаментах за перилами. */
export const HOLOS = [
  { n: 0, x: -11.6, z: -37.4 }, { n: 1, x: 4, z: -33.6 }, { n: 2, x: 19.6, z: -37.4 }, { n: 3, x: 24.6, z: -58 }, { n: 4, x: 16.8, z: -72.4 }, { n: 5, x: -10.4, z: -71.6 },
] as const;
export const LIFT = { x: 0, z0: -73.7, z1: -75.8, hx: 2.2, hz: 1.6 } as const;

// ───────────── 5. Рабочий стол и клавиатура ─────────────
export const DESK = { x0: -17, x1: 17, z0: -97, z1: -78 } as const;
/** Файлы на столе: их директор удаляет вместе с теми, кто на них стоит. */
export const TILES: readonly { id: string; x0: number; x1: number; z0: number; z1: number }[] = [0, 1, 2, 3, 4, 5].map((i) => { const c = (i % 3) - 1, x = c * 10.5, z = i < 3 ? -83.6 : -91.6; return { id: `tile${i}`, x0: x - 3, x1: x + 3, z0: z - 2.4, z1: z + 2.4 }; });
export const PROMPTS = [{ id: 'promptL', x: -15.4, z: -87.6, rot: 1 as const }, { id: 'promptR', x: 15.4, z: -87.6, rot: 3 as const }] as const;

/** Шаг клавиш и размер самой клавиши. */
export const PITCH = { x: 3.7, z: 3.8, key: 3.42 } as const;
export const ROWS: readonly (readonly string[])[] = [
  ['Esc', '1', '2', '₽', '4', '0', '4', '-', '+', '⌫', 'Del'],
  ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Enter'],
  ['Shift', '<', '>', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '?'],
  ['Fn', 'Win', 'Alt', ' ', ' ', ' ', ' ', 'Alt', 'Menu', 'ОК', 'Ctrl'],
];
export const KEYS = { x0: -5.5 * PITCH.x, x1: 5.5 * PITCH.x, z0: -119.6, z1: -119.6 + 5 * PITCH.z } as const;
/** Середина клавиши: ряд 0 — у монитора, 4 — у рабочего стола. */
export const keyAt = (row: number, col: number): V3 => [(col - 5) * PITCH.x, Y.keys, KEYS.z0 + (row + 0.5) * PITCH.z];
export const CTRL = keyAt(4, 10), ZKEY = keyAt(3, 3), WKEY = keyAt(1, 2);
/** Клавиши, которые директор удаляет: ряд и место. Между ними всегда остаётся дорога. */
export const HOLES: readonly { id: string; row: number; col: number }[] = [[1, 4], [1, 8], [2, 1], [2, 6], [3, 5], [3, 8], [2, 9], [1, 6]].map(([row, col], i) => ({ id: `gone${i}`, row, col }));
export const isHole = (row: number, col: number): boolean => HOLES.some((h) => h.row === row && h.col === col);

/** Где стоит основание директора и куда он обращён лицом: к отряду, на юг. */
export const HOME: V3 = [0, Y.boss, -128];
export const BOSS_YAW = Math.PI;
