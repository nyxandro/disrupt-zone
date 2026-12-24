/** Механизмы «cables»: ворота, тросы, потоки, ловушки, точки действий и подсказки дорог ботам. */
import type { FlowDef, GateDef, HazardDef, LocalBox, RailDef } from '../../../sim/machines';
import type { Link, UseSpot } from '../../types';
import { ARENA, DECKS, Y } from './spots';

type P3 = readonly [number, number, number];
const gate = (id: string, look: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): GateDef => ({ id, look, boxes: [{ min: [x0, y0, z0], max: [x1, y1, z1], mat: 'metal' }] });

export const GATES: GateDef[] = [
  gate('grille', 'bars', -89.6, Y.duct, 32.3, -89.4, 24.7, 35.7),
  gate('fork', 'blast:КАНЬОН', -88.28, Y.fork, 28.08, -84.92, 13.18, 28.32),
  gate('launch', 'field', -75.32, Y.fork, 30.32, -75.08, 13.88, 40.08),
  gate('hall', 'glass', 57.06, Y.cold, -18.08, 57.3, 21.08, -14.12),
  gate('gift', 'roll:ПОДАРОК', 37.72, Y.cold, -7.94, 42.28, 21.48, -7.7),
  gate('freezer', 'slide:МОРОЗИЛКА', 16.92, Y.cold, -14.66, 20.08, 20.68, -14.54),
  gate('exit', 'blast:К ЧЕРВЮ', 14.68, Y.cold, -24.48, 14.92, 21.28, -20.12),
];

/** Средняя линия каньона: крайние тросы идут параллельно в трёх метрах. */
const shift = (pts: readonly P3[], dz: number): P3[] => pts.map(([x, y, z]) => [x, y, z + dz]);
const WEST: readonly P3[] = [[-76.6, 10.4, 35.2], [-68, 10.3, 35.1], [-60, 9.2, 33.8], [-50, 7.7, 31.9], [-40, 6.9, 31.6], [-30, 7.1, 33], [-21, 7, 34.8], [-12.2, 6.1, 35.2]];
const EAST: readonly P3[] = [[2.4, 5.4, 34], [10, 5.7, 33.8], [18, 7.1, 32.6], [24, 7.5, 31.8], [31, 6.7, 32], [39, 4.8, 33.4], [46, 3.6, 34.2], [54, 3.1, 34.2]];
export const GAP = 3.2;
const cable = (id: string, pts: readonly P3[], look = 'cable', speed = 8.5, off = true): RailDef => ({ id, pts, speed, pose: 'stand', look, off });

/** Два полукруга над пропастью вокруг червя: север и юг. */
function halfRing(south: boolean): P3[] {
  const s = south ? 1 : -1, out: P3[] = [], a0 = 0.2, a1 = Math.PI - 0.2, n = 14, { x, z, ring, y } = ARENA;
  // Южная дуга едет с востока на запад, северная — обратно.
  const head: P3 = south ? [-34.4, y + 0.4, -15.4] : [-69.6, y + 0.4, -20.6], tail: P3 = south ? [-69.4, y + 1.1, -15.6] : [-34.6, y + 1.1, -20.4];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, t = south ? a : Math.PI - a; out.push([x + Math.cos(t) * ring, y + 2.1 + Math.sin((i / n) * Math.PI) * 1.2, z + Math.sin(t) * ring * s]); }
  return [head, ...out, tail];
}
export const RAILS: RailDef[] = [
  cable('first', [[-76.7, 18.35, 28.2], [-75.6, 18.1, 25.4], [-73.4, 17, 22], [-73, 15.5, 17.4], [-75.4, 14.1, 14], [-79.6, 12.8, 12.5], [-86.4, 11.2, 12.2]], 'cable', 8),
  cable('west0', shift(WEST, -GAP)), cable('west1', WEST), cable('west2', shift(WEST, GAP)),
  cable('east0', shift(EAST, -GAP)),
  // Средний трос оборван: доехать можно, если перескочить обрыв или соседний трос.
  cable('east1', [[2.4, 5.4, 34], [10, 5.7, 33.8], [18, 7.1, 32.6], [23, 7.5, 31.9]]), cable('east1b', [[29.6, 6.6, 31.9], [31, 6.7, 32], [39, 4.8, 33.4], [46, 3.6, 34.2], [54, 3.1, 34.2]]),
  cable('east2', shift(EAST, GAP)),
  cable('hop', [[60.4, 8, 12.5], [66, 7.7, 11.4], [74.8, 6.7, 12.6]], 'neon', 7.5, false),
  cable('cold', [[6.2, 18.4, -22], [-4, 17.7, -22.4], [-18, 15.2, -20.4], [-34.6, 13.1, -18]], 'cable', 9.5),
  // Арена: между парами площадок в обе стороны.
  cable('k12', [[-46.8, 12.4, -2.2], [-52, 13.8, -1.2], [-57.6, 13, -2.2]], 'neon', 7.5, false), cable('k21', [[-57.2, 12.4, -6.6], [-52, 13.6, -7.4], [-46.6, 13, -6.6]], 'neon', 7.5, false),
  cable('k34', [[-68.2, 12.4, -21], [-68.8, 13.5, -25.4], [-66.6, 13.9, -29.6], [-61.4, 13, -33]], 'neon', 7.5, false), cable('k43', [[-61.6, 12.4, -28.2], [-65, 13.4, -25.2], [-66.4, 13, -19.6]], 'neon', 7.5, false),
  cable('k05', [[-35.8, 12.4, -21], [-35.2, 13.5, -25.4], [-37.4, 13.9, -29.6], [-42.6, 13, -33]], 'neon', 7.5, false), cable('k50', [[-42.4, 12.4, -28.2], [-39, 13.4, -25.2], [-37.6, 13, -19.6]], 'neon', 7.5, false),
  cable('ringS', halfRing(true), 'cable', 10.5), cable('ringN', halfRing(false), 'cable', 10.5),
];

/** Шахта большого вентилятора в плане. */
export const SHAFT = [62, 18, 72, 28] as const;
export const FLOWS: FlowDef[] = [
  // Невысоко: с уступа до кольца над ним должно остаться не допрыгнуть, иначе фазы можно не включать.
  { id: 'fanSmall', min: [54.4, Y.base, 18.8], max: [57.6, 8.2, 22], v: [0, 6.8, 0], kind: 'lift', look: 'updraft' },
  { id: 'fanLow', min: [SHAFT[0], -10, SHAFT[1]], max: [SHAFT[2], 13.4, SHAFT[3]], v: [0, 8, 0], kind: 'lift', look: 'updraft', off: true },
  { id: 'fanHigh', min: [SHAFT[0], 11, SHAFT[1]], max: [SHAFT[2], 20.6, SHAFT[3]], v: [0, 8, 0], kind: 'lift', look: 'updraft', off: true },
];

/** Точка на тросе по x: ловушки висят ровно на нём. */
function on(pts: readonly P3[], x: number): P3 {
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (x <= b[0]) { const k = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } }
  throw new Error(`CABLES_TRAP_OFF: ловушка на x=${x} стоит за концом троса`);
}
/** Искрящий разрыв: перепрыгнуть. Свисающий пучок: пригнуться. Дуга: переждать или уйти на соседний трос. */
const LOW: LocalBox = [-0.45, -0.3, -0.7, 0.45, 0.55, 0.7], HIGH: LocalBox = [-0.35, 1.42, -1.1, 0.35, 2.6, 1.1], FULL: LocalBox = [-0.4, -0.3, -0.8, 0.4, 2.4, 0.8];
const trap = (id: string, pts: readonly P3[], dz: number, x: number, kind: 'low' | 'high' | 'full', phase = 0): HazardDef => {
  const [ax, ay, az] = on(pts, x), at: P3 = [ax, ay, az + dz];
  if (kind === 'low') return { id, at, box: LOW, look: 'spark', dmg: 11 };
  if (kind === 'high') return { id, at, box: HIGH, look: 'bundle', dmg: 12 };
  return { id, at, box: FULL, look: 'arc', dmg: 14, warn: 0.9, on: 1.3, rest: 2, phase };
};
export const HAZARDS: HazardDef[] = [
  trap('w0a', WEST, -GAP, -61, 'low'), trap('w1a', WEST, 0, -59, 'low'), trap('w2a', WEST, GAP, -61, 'low'),
  trap('w0b', WEST, -GAP, -45, 'high'), trap('w1b', WEST, 0, -43.5, 'high'), trap('w2b', WEST, GAP, -45, 'low'),
  trap('w0c', WEST, -GAP, -30, 'full'), trap('w2c', WEST, GAP, -30, 'full', 2.1), trap('w1c', WEST, 0, -25, 'low'),
  trap('e0a', EAST, -GAP, 14, 'full', 1), trap('e1a', EAST, 0, 15.5, 'low'), trap('e2a', EAST, GAP, 13, 'high'),
  trap('e0b', EAST, -GAP, 27, 'high'), trap('e2b', EAST, GAP, 25, 'low'),
  trap('e0c', EAST, -GAP, 40, 'low'), trap('e1c', EAST, 0, 41.5, 'high'), trap('e2c', EAST, GAP, 40, 'full', 0.6),
  // Железная часть площадок арены: ток включает червь.
  ...DECKS.map((d, i): HazardDef => { const [x0, z0, x1, z1] = d.iron, x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { id: `zap${i}`, at: [x, Y.arena, z], box: [x0 - x, 0, z0 - z, x1 - x, 0.32, z1 - z], look: 'shock', dmg: 10, off: true }; }),
];

const use = (id: string, kind: UseSpot['kind'], x: number, y: number, z: number, rot: UseSpot['rot'], prompt: string, look: string, o: Partial<UseSpot> = {}): UseSpot => ({ id, kind, x, y, z, rot, prompt, look, ...o });
export const USES: UseSpot[] = [
  use('grilleKick', 'button', -91, 23.1, 35.68, 2, 'Выбить решётку', 'button:ОСТОРОЖНО ДЫРА'),
  use('firstOn', 'button', -80, Y.plaza, 28.4, 0, 'Подать питание на кабель', 'button:КАБЕЛЬ'),
  use('leverA', 'lever', -84.2, Y.fork, 10.4, 3, 'Держать рубильник', 'lever:ПОЛОВИНА 1'),
  use('leverB', 'lever', -97.3, 13.4, 20.4, 1, 'Держать рубильник', 'lever:ПОЛОВИНА 2'),
  use('ping', 'hold', -5, Y.desk, 38.6, 2, 'Пинговать тот берег', 'terminal:PING', { seconds: 7 }),
  use('phase1', 'hold', 53.1, Y.ledge, 13.4, 1, 'Подключить фазу', 'terminal:ФАЗА 1', { seconds: 3.2 }),
  use('phase2', 'hold', 81.6, Y.south, 35, 3, 'Подключить фазу', 'terminal:ФАЗА 2', { seconds: 3.2 }),
  use('phase3', 'hold', 81.6, Y.east, 13.4, 3, 'Подключить фазу', 'terminal:ФАЗА 3', { seconds: 3.2 }),
  use('spinN', 'plate', 67, Y.ring, 13, 0, 'Встать на плиту', 'plate:РАСКРУТКА', { reach: 1.2 }),
  use('spinS', 'plate', 67, Y.ring, 31, 0, 'Встать на плиту', 'plate:РАСКРУТКА', { reach: 1.2 }),
  use('bat1', 'item', 53.6, Y.cold, -28.6, 0, 'Взять батарею', 'battery'), use('bat2', 'item', 40, Y.mezz, -34.4, 0, 'Взять батарею', 'battery'), use('bat3', 'item', 18.6, Y.cold, -10.2, 0, 'Взять батарею', 'battery'),
  use('slot1', 'socket', 33.4, 18.35, -22, 3, 'Вставить батарею', 'socket:battery'), use('slot2', 'socket', 36, 18.35, -19.4, 0, 'Вставить батарею', 'socket:battery'), use('slot3', 'socket', 38.6, 18.35, -22, 1, 'Вставить батарею', 'socket:battery'),
  use('thaw', 'plate', 25.6, Y.cold, -12, 0, 'Держать дверь', 'plate:ДВЕРЬ', { reach: 1.2 }),
  use('cool0', 'lever', -42.6, Y.arena, -1.5, 2, 'Держать рубильник охлаждения', 'lever:ХОЛОД'),
  use('cool1', 'lever', -70.4, Y.arena, -16.4, 1, 'Держать рубильник охлаждения', 'lever:ХОЛОД'),
  use('cool2', 'lever', -46.4, Y.arena, -34.5, 0, 'Держать рубильник охлаждения', 'lever:ХОЛОД'),
];

/** Подъёмы: сетка путей не знает, что в шахту можно шагнуть с любого уступа. */
export const LINKS: Link[] = [
  { from: [55.8, Y.base, 24], to: [57, Y.ledge, 16.6], by: 'jump' },
  { from: [64, Y.base, 29.4], to: [66, Y.ring, 30.4], by: 'jump' },
  { from: [60.8, Y.ledge, 17.6], to: [64, Y.ring, 16.2], by: 'jump' },
  { from: [73.4, Y.south, 25.4], to: [70, Y.ring, 30.4], by: 'jump' },
  { from: [73.4, Y.east, 18.8], to: [69, Y.ring, 16.2], by: 'jump' },
  { from: [66, Y.ring, 16.6], to: [66, Y.top, 15.6], by: 'jump' }, { from: [68, Y.ring, 29.6], to: [68, Y.top, 15.6], by: 'jump' },
];
