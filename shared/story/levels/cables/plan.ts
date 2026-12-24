/**
 * Уровень 2, «Кабель-менеджмент»: бездонная шахта серверной, 188×92 м. -Z — север, +X — восток, y — высота пола.
 *
 *  x: -100      -76          -52         -14       4                52    62  72    83
 *  z -46
 *            ╭────── АРЕНА y=12 ──────╮          ┌─────── ХОЛОДНЫЙ ЗАЛ y=18 ───────┬──────┐
 *            │  [5]═мостик═[4]        │ ◄═ r5 ═══│ балкон │ ядро, батареи, антресоль │ ШЛЮЗ │
 *            │ [3]  колонна  [0] ◄────│          └────────┴──────────────────────────┴──╪───┘
 *   -1       ╰──[2]          [1]──────╯                                                 ║ мост y=18
 *                                                                              ┌────────╨─────────┐
 *   8  ┌ РАЗВЯЗКА ┐◄ r0 ┐                                                      │ БАШНЯ ВЕНТИЛЯТОРОВ│
 *      │  y=10    │  [башня]   ▓▓▓      ▓▓▓▓     ▓▓▓▓                          │ шахта 10×10:      │
 *  28  ├──ворота──┼─────┐                       ┌─ ОСТРОВ ─┐                   │ y=2 → 11 → 18     │
 *      │ ▓▓▓▓▓▓▓▓ │ пуск═══ КАНЬОН: три троса ══│ ТЕХПОДД. │═══ три троса ════►│ уступы 3.6 5.6 7.6│
 *  42  └ труба y=22, приёмник y=18 ┘            │   y=5    │                   └───────────────────┘
 *  46
 *
 * Дорога идёт буквой «П»: сверху вниз по шахте, на восток по каньону, вверх потоками, на запад через холод — и к червю,
 * который всё это время виден на другом берегу. Под всеми полами пропасть: упавшего возвращают на твёрдое.
 */
import { Plan, type Hole, type Rect } from '../../../maps/factoryKit';
import type { LevelMat, MapBox, SurfaceMat } from '../../../maps/types';
import { ARENA, DECKS, Y } from './spots';

type Mat = 'floor' | 'plum' | 'coal' | 'grate' | 'rack' | 'panel' | 'beam' | 'trim' | 'duct' | 'ice' | 'frost' | 'rubber' | 'core' | 'plate';
const M = (m: Mat): LevelMat => `cables:${m}`;
/** Дно мира: башни уходят в туман. */
const DEEP = -26;

const p = new Plan();
const box = (m: Mat | 'clip' | 'window' | 'glass', x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => p.box(m === 'clip' || m === 'window' || m === 'glass' ? m : M(m), x0, y0, z0, x1, y1, z1);
type Side = 'n' | 's' | 'e' | 'w';
/** Настил: плита со светящейся полосой по открытым краям, чтобы кромку было видно на бегу. */
function deck(m: Mat, x0: number, z0: number, x1: number, z1: number, y: number, open: string, more: Rect[] = [], thick = 0.5) {
  const t = 0.35, edge: Rect[] = [];
  for (const s of open as Iterable<Side>) edge.push(s === 'n' ? [M('trim'), x0, z0, x1, z0 + t] : s === 's' ? [M('trim'), x0, z1 - t, x1, z1] : s === 'w' ? [M('trim'), x0, z0, x0 + t, z1] : [M('trim'), x1 - t, z0, x1, z1]);
  p.slab([M(m), x0, z0, x1, z1], y - thick, y, [...edge, ...more]);
}
/** Башня стоек. Невидимая крышка сверху: на крышу не залезть, и карте путей там делать нечего. */
const tower = (x0: number, z0: number, x1: number, z1: number, top: number, bare = false) => { box('rack', x0, DEEP, z0, x1, top, z1); if (!bare) box('clip', x0, top, z0, x1, top + 2, z1); };
const hole = (a: number, b: number, y0: number, y1: number, as: Hole['as'] = 'door', o: Partial<Hole> = {}): Hole => ({ a, b, y0, y1, as, ...o });

// ───────────────────────── А. Труба, приёмник, развязка ─────────────────────────
// Вентиляция лежит на башне и обрывается над приёмником.
box('duct', -98.4, 21.7, 32, -87.4, Y.duct, 36);
box('duct', -98.4, Y.duct, 32, -87.4, 24.7, 32.3); box('duct', -98.4, Y.duct, 35.7, -87.4, 24.7, 36);
box('duct', -98.4, 24.7, 32, -87.4, 25, 36); box('duct', -98.8, 21.7, 32, -98.4, 25, 36);
tower(-100, 28, -89, 46, 21.7, true); box('clip', -100, 25, 28, -89, 27, 46); box('clip', -100, 21.7, 28, -89, 25, 32); box('clip', -100, 21.7, 36, -89, 25, 46);
tower(-89, 42, -75, 46, 27);
deck('plum', -89, 26, -75, 42, Y.plaza, 'ne', [[M('grate'), -86.5, 31.5, -80, 36.5]]);
p.rail('z', -75, 1, Y.plaza, 26.06, [['panel', 28.4], ['bars', 32.4], ['panel', 34.6], ['bars', 41.94]]);
p.rail('x', 26, -1, Y.plaza, -88.94, [['bars', -85], ['panel', -82], ['bars', -78.4]]);
p.rail('z', -89, -1, Y.plaza, 26.06, [['bars', 27.94]]);
box('clip', -89, Y.plaza + 0.98, 25.9, -78.4, 25, 26); box('clip', -89.1, Y.plaza + 0.98, 26, -89, 25, 28);
box('clip', -75, Y.plaza + 0.98, 28.4, -74.9, 25, 42);
// Башня, вокруг которой закручен первый трос.
tower(-81, 17, -75, 23, 24.5);
// Развязка: пол, балкон с лестницей, стена с воротами в каньон.
tower(-100, 6, -98, 28, 24);
deck('floor', -98, 8, -83, 28, Y.fork, 'ne', [[M('grate'), -93.4, 12, -87.4, 24]]);
box('grate', -98, 13.05, 13, -94.5, 13.4, 28);
p.stairs('z', 13, -1, -97.9, -95.2, 13.4, { to: Y.fork, rise: 0.34, rails: ['hi'] });
p.rail('z', -94.5, 1, 13.4, 13.06, [['bars', 17], ['panel', 19.4], ['bars', 23], ['panel', 27.94]]);
p.rail('x', 13, -1, 13.4, -95.1, [['bars', -94.56]]);
for (const z of [14, 20.5, 27.2]) box('beam', -95, Y.fork, z - 0.2, -94.6, 13.05, z + 0.2);
p.rail('x', 8, -1, Y.fork, -97.94, [['bars', -92], ['panel', -89.6], ['bars', -83.06]]);
p.rail('z', -83, 1, Y.fork, 14.6, [['bars', 19], ['panel', 21.4], ['bars', 27.9]]);
p.wall('x', 28.2, -89, -75, { mat: M('panel'), y0: Y.fork, y1: 17.5, lo: -0.2, hi: 0.2, holes: [hole(-88.4, -84.8, Y.fork, 13.3)] });
box('panel', -95, Y.fork, 27.6, -89, 12.9, 28);
// Укрытия на развязке.
box('panel', -91.6, Y.fork, 15.4, -89.2, 11.15, 15.8); box('panel', -87.6, Y.fork, 20.6, -87.2, 11.15, 23);
// Пусковая площадка под приёмником: стена с широким проёмом, его держит поле.
deck('coal', -89, 28.4, -75, 42, Y.fork, 'e', [[M('plate'), -79, 30.6, -75.35, 40.2]]);
p.wall('z', -75.2, 28.4, 42, { mat: M('panel'), y0: Y.fork, y1: 17.5, lo: -0.2, hi: 0.2, holes: [hole(30.2, 40.2, Y.fork, 14)] });

// ───────────────────────── Б. Каньон и остров техподдержки ─────────────────────────
tower(-71, 19.5, -62, 25, 27); tower(-51, 18, -41, 24, 20); tower(-31, 19.5, -21, 25.4, 25); tower(12, 19, 21, 25.6, 22); tower(33, 18, 42, 24.6, 30);
tower(-75, 42.4, -60, 46, 30); tower(-60, 43.4, -46, 46, 22); tower(-46, 42.2, -30, 46, 33); tower(-30, 43.4, -14, 46, 24);
tower(-14, 42, 4, 46, 19); tower(4, 43.2, 20, 46, 28); tower(20, 42.4, 36, 46, 21); tower(36, 43.6, 50, 46, 31);
deck('floor', -14, 26, 4, 42, Y.desk, 'nwe', [[M('plate'), -14, 30, -9.6, 40.2], [M('plate'), 0.6, 29, 4, 39], [M('rubber'), -8, 33, -2, 37.4]], 0.7);
p.rail('x', 26, -1, Y.desk, -13.94, [['bars', -10], ['panel', -7], ['bars', -2], ['panel', 0], ['bars', 3.94]]);
p.rail('z', -14, -1, Y.desk, 26.06, [['panel', 28.4], ['bars', 30]]); p.rail('z', 4, 1, Y.desk, 26.06, [['bars', 29]]); p.rail('z', 4, 1, Y.desk, 39.2, [['bars', 41.94]]);
// Ларёк со вторым этажом: забраться по ящикам, сверху видно весь каньон.
box('panel', -8.4, Y.desk, 26.3, -4, 7.8, 29.4); box('plate', -8.6, 7.8, 26.1, -3.8, 8, 29.6);
box('panel', -3.9, Y.desk, 27, -2.5, 5.9, 29.2); box('panel', -9.8, Y.desk, 27, -8.5, 6.8, 28.6); box('panel', -11, Y.desk, 27, -9.8, 5.9, 28.6);
box('panel', -11.4, Y.desk, 39.8, -8.8, 6.1, 40.2); box('panel', -1, Y.desk, 40.2, 0.6, 6.1, 40.6);

// ───────────────────────── В. Башня вентиляторов ─────────────────────────
tower(50, 42, 84, 46, 27); tower(83, 4, 88, 42, 32); tower(50, 2, 58, 8, 17.5, true); box('clip', 50, 17.5, 2, 55.94, 24, 8); box('clip', 50, 17.5, 2, 58, 24, 3.94);
// Нижний ярус y=2.
deck('coal', 52, 28, 66, 42, Y.base, 'we', [[M('plate'), 52, 29.4, 56.4, 39]]);
deck('coal', 52, 17, 61, 28, Y.base, 'wne', [[M('grate'), 54, 18.4, 58, 22.4]]);
p.rail('z', 52, -1, Y.base, 17.06, [['bars', 22], ['panel', 25], ['bars', 28.6]]); p.rail('x', 17, -1, Y.base, 52.06, [['bars', 60.94]]); p.rail('z', 61, 1, Y.base, 17.06, [['bars', 21], ['panel', 24]]);
box('panel', 59.6, Y.base, 34, 60, 3.15, 37); box('panel', 62.4, Y.base, 30.6, 64.8, 3.15, 31);
// Плавучая стойка и южный уступ y=3.6.
box('rack', 67.9, 0.6, 33.2, 69.7, 2.8, 36.4);
deck('plum', 71.7, 28, 83, 42, Y.south, 'w'); deck('plum', 72.2, 23, 83, 28, Y.south, 'wn');
// Западный уступ y=7.6: на него дует малый вентилятор.
deck('floor', 52, 8, 62, 18.7, Y.ledge, 'wse'); p.rail('z', 52, -1, Y.ledge, 8.06, [['bars', 18.6]]); p.rail('z', 62, 1, Y.ledge, 14.4, [['bars', 18.6]]);
// Восточный уступ y=5.6: сюда ведёт короткий трос.
deck('floor', 72.2, 8, 83, 20, Y.east, 'wns'); p.rail('x', 8, -1, Y.east, 74, [['bars', 82.94]]);
// Кольцо y=11 вокруг шахты 10×10.
deck('grate', 58, 8, 76, 18, Y.ring, 'nsw', [[M('plum'), 58.35, 10, 75.6, 15.6]], 0.4);
deck('grate', 72, 18, 78, 28, Y.ring, 'we', [], 0.4);
deck('grate', 58, 28, 76, 34, Y.ring, 'nsw', [[M('plum'), 58.35, 29.6, 75.6, 32.6]], 0.4);
p.rail('x', 8, -1, Y.ring, 58.06, [['bars', 66], ['panel', 69], ['bars', 75.94]]); p.rail('z', 78, 1, Y.ring, 18.06, [['bars', 27.94]]);
p.rail('x', 34, 1, Y.ring, 58.06, [['bars', 63], ['panel', 66], ['bars', 75.94]]); p.rail('z', 58, -1, Y.ring, 8.06, [['bars', 17.94]]); p.rail('z', 58, -1, Y.ring, 28.06, [['bars', 33.94]]);
p.rail('z', 76, 1, Y.ring, 8.06, [['bars', 17.94]]); p.rail('z', 76, 1, Y.ring, 28.06, [['bars', 33.94]]);
box('panel', 63.4, Y.ring, 11.4, 66, 12.1, 11.8); box('panel', 70, Y.ring, 31.4, 72.4, 12.1, 31.8);
for (const [x, z] of [[58.4, 8.6], [75.4, 8.6], [58.4, 33.2], [75.4, 33.2]] as const) box('beam', x - 0.3, DEEP, z - 0.3, x + 0.3, Y.top - 0.5, z + 0.3);
// Верх y=18 и мост к холоду.
deck('floor', 56, 4, 80, 18, Y.top, 'wsen', [[M('plate'), 62, 14.6, 72, 17.65]]);
p.rail('z', 56, -1, Y.top, 4.06, [['bars', 17.94]]); p.rail('z', 80, 1, Y.top, 4.06, [['panel', 8], ['bars', 17.94]]);
p.rail('x', 4, -1, Y.top, 56.06, [['bars', 64.6]]); p.rail('x', 4, -1, Y.top, 69.4, [['bars', 79.94]]);
p.rail('x', 18, 1, Y.top, 56.06, [['bars', 61.8]]); p.rail('x', 18, 1, Y.top, 72.2, [['bars', 79.94]]);
deck('grate', 64.6, -8, 69.4, 4, Y.top, 'ew');
p.rail('z', 64.6, -1, Y.top, -7.94, [['bars', -4], ['panel', -1], ['bars', 3.94]]); p.rail('z', 69.4, 1, Y.top, -7.94, [['bars', 0], ['panel', 3.94]]);

// ───────────────────────── Г. Шлюз и холодный зал ─────────────────────────
const LID = 27;
deck('frost', 57, -24, 74, -8, Y.cold, '', [[M('ice'), 60, -21, 71, -11]], 0.9);
p.wall('x', -8, 57, 74.4, { mat: M('frost'), y0: Y.cold, y1: 23, lo: -0.4, hi: 0, holes: [hole(64.9, 69.1, Y.cold, 21.4)] });
p.wall('x', -24, 57, 74.4, { mat: M('frost'), y0: Y.cold, y1: 23, lo: 0, hi: 0.4 });
p.wall('z', 74, -23.6, -8.4, { mat: M('frost'), y0: Y.cold, y1: 23, lo: 0, hi: 0.4, holes: [hole(-19, -13, 19.2, 21.6, 'window', { panes: 3 })] });
box('panel', 57.4, 23, -24, 74.4, 23.5, -8);
// Зал 42×28: пол изо льда, утеплённые стены, ядро посередине.
deck('ice', 15, -36, 57, -8, Y.cold, '', [[M('frost'), 32, -26, 40, -18], [M('frost'), 15, -14.5, 22, -8]], 0.9);
p.wall('x', -36, 15, 57.4, { mat: M('frost'), y0: Y.cold, y1: LID, lo: -0.4, hi: 0 });
p.wall('x', -8, 15, 57, { mat: M('frost'), y0: Y.cold, y1: LID, lo: 0, hi: 0.4, holes: [hole(37.6, 42.4, Y.cold, 21.6), hole(24.6, 33.6, 21, 24.4, 'window', { panes: 4 }), hole(45, 54, 21, 24.4, 'window', { panes: 4 })] });
p.wall('z', 57, -36, -8, { mat: M('frost'), y0: Y.cold, y1: LID, lo: 0, hi: 0.4, holes: [hole(-18.2, -14, Y.cold, 21.2)] });
p.wall('z', 15, -36, -7.6, { mat: M('frost'), y0: Y.cold, y1: LID, lo: -0.4, hi: 0, holes: [hole(-24.6, -20, Y.cold, 21.4)] });
box('panel', 14.6, LID, -36.4, 57.4, LID + 0.6, -7.6);
for (const x of [22, 29, 43, 50]) for (const z of [-27.4, -16.4]) box('beam', x - 0.45, Y.cold, z - 0.45, x + 0.45, LID, z + 0.45);
for (const z of [-27.4, -16.4]) box('beam', 15, 26, z - 0.35, 57, LID, z + 0.35);
// Ядро: ступень, тело, вокруг три гнезда.
box('plate', 33, Y.cold, -25, 39, 18.35, -19); box('core', 34.4, 18.35, -23.6, 37.6, LID, -20.4);
// Антресоль с двумя лестницами.
box('grate', 20, 21.05, -36, 52, Y.mezz, -31.8);
p.stairs('x', 52, 1, -35.6, -32.4, Y.mezz, { to: Y.cold, rise: 0.34, rails: ['hi'] }); p.stairs('x', 20, -1, -35.6, -32.4, Y.mezz, { to: Y.cold, rise: 0.34, rails: ['hi'] });
p.rail('x', -31.8, 1, Y.mezz, 20.06, [['bars', 25], ['panel', 28], ['bars', 34], ['panel', 38], ['bars', 44], ['panel', 47], ['bars', 51.94]]);
for (const x of [21, 28.5, 36, 43.5, 51]) box('beam', x - 0.2, Y.cold, -32.3, x + 0.2, 21.05, -31.9);
// Морозилка с третьей батареей: дверь держит плита.
p.wall('x', -14.5, 15, 22.2, { mat: M('frost'), y0: Y.cold, y1: 21.6, lo: -0.2, hi: 0, holes: [hole(16.8, 20.2, Y.cold, 20.8)] });
p.wall('z', 22, -14.5, -8, { mat: M('frost'), y0: Y.cold, y1: 21.6, lo: 0, hi: 0.2, holes: [hole(-13, -9.4, 19, 20.8, 'window', { panes: 2 })] });
box('panel', 15, 21.6, -14.7, 22.2, 21.9, -8);
// Приёмка подарков: ниша за воротами в южной стене.
deck('plate', 37, -8, 43, -2, Y.cold, '', [], 0.9);
box('panel', 36.6, Y.cold, -7.6, 37, 22.4, -1.6); box('panel', 43, Y.cold, -7.6, 43.4, 22.4, -1.6); box('panel', 37, Y.cold, -2, 43, 22.4, -1.6); box('panel', 36.6, 22.4, -7.6, 43.4, 22.8, -1.6);
// Балкон: отсюда уходит трос к червю.
deck('coal', 5, -29, 14.6, -15, Y.cold, 'wns', [[M('plate'), 5.35, -24.4, 9, -19.6]]);
p.rail('x', -29, -1, Y.cold, 5.06, [['bars', 14.54]]); p.rail('x', -15, 1, Y.cold, 5.06, [['bars', 10], ['panel', 12], ['bars', 14.54]]);
p.rail('z', 5, -1, Y.cold, -28.94, [['panel', -26], ['bars', -24.4]]); p.rail('z', 5, -1, Y.cold, -19.6, [['bars', -15.06]]);
// На крыши не забраться и сверху зал не обойти.
box('clip', 14, LID + 0.6, -37, 75, 34, -1);

// ───────────────────────── Д. Арена червя ─────────────────────────
box('core', ARENA.x - ARENA.core, DEEP, ARENA.z - ARENA.core, ARENA.x + ARENA.core, 24, ARENA.z + ARENA.core);
for (const d of DECKS) {
  const [x0, z0, x1, z1] = [d.x - 4, d.z - 4, d.x + 4, d.z + 4], t = 0.3, m = d.mat;
  p.slab([M('floor'), x0, z0, x1, z1], Y.arena - 0.6, Y.arena, [[M('rubber'), ...m], [M('trim'), x0, z0, x1, z0 + t], [M('trim'), x0, z1 - t, x1, z1], [M('trim'), x0, z0, x0 + t, z1], [M('trim'), x1 - t, z0, x1, z1]]);
}
// Три мостика: площадки соединены попарно, между парами — тросы.
box('grate', -42.5, Y.arena - 0.35, -14, -38.5, Y.arena, -9); box('grate', -65.5, Y.arena - 0.35, -14, -61.5, Y.arena, -9); box('grate', -55.5, Y.arena - 0.35, -33, -48.5, Y.arena, -30);
p.merge();

/** Стойки, перила и ступени чертёжника перекрашены в цвета шахты. */
const PAINT: Partial<Record<SurfaceMat, Mat>> = { steelBeam: 'beam', hazard: 'trim', corrugated: 'panel', grate: 'grate' };
export const BOXES: MapBox[] = p.boxes.map((b) => { const m = PAINT[b.mat]; return m ? { ...b, mat: M(m) } : b; });
