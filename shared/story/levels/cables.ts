/** Уровень 2: «Кабель-менеджмент» — спуск в бездонную шахту серверной и встреча с червём Легаси. */
import type { MapDef, MapLight, PickupSpot } from '../../maps/types';
import type { StoryLevel } from '../types';
import { FLOWS, GATES, HAZARDS, LINKS, RAILS, USES } from './cables/machines';
import { BOXES } from './cables/plan';
import { CABLES_PROPS, PLACED } from './cables/props';
import { SPAWNS, Y } from './cables/spots';
import { CABLES_MOBS } from './cables/worm';

const CYAN = '#22e2f5', PINK = '#ff3fa0', LIME = '#8dff4a', ICE = '#bfeaff', AMBER = '#ffb04a', WHITE = '#dfe9ff';
/** Лампы неоновые: цвет густой, поэтому сила с запасом — пятна света должны спорить с чернотой вокруг. */
const GAIN = 1.9;
const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity: intensity * GAIN, distance });
const lights: MapLight[] = [
  // труба, приёмник
  L(-94, 24.2, 34, AMBER, 26, 11), L(-88.5, 24.4, 34, CYAN, 26, 10), L(-82, 24, 34, WHITE, 85, 20), L(-77, 21.5, 38.5, PINK, 40, 13), L(-86.5, 21.5, 28.5, CYAN, 36, 13),
  // первый трос и развязка
  L(-71.5, 17, 18, LIME, 45, 15), L(-90, 16, 11, CYAN, 60, 18), L(-92, 16, 22, WHITE, 60, 17), L(-86, 13.5, 25, PINK, 30, 11), L(-96, 12.4, 18, LIME, 16, 9),
  // пуск
  L(-83, 15.8, 35, WHITE, 70, 17), L(-76.5, 15, 31, PINK, 30, 11), L(-76.5, 15, 39, CYAN, 30, 11),
  // каньон
  L(-64, 13, 33, CYAN, 70, 18), L(-49, 11, 30, PINK, 70, 18), L(-35, 11, 34, LIME, 60, 17), L(-21, 12, 32, CYAN, 70, 18), L(14, 12, 33, PINK, 70, 18), L(29, 12, 31, CYAN, 70, 18), L(43, 10, 35, LIME, 65, 17),
  // остров
  L(-5, 11, 35, WHITE, 80, 18), L(-11, 8.4, 29, PINK, 26, 10), L(1, 8.6, 31, CYAN, 26, 10), L(-6, 7.4, 28, AMBER, 12, 6),
  // башня
  L(58, 7.4, 37, WHITE, 60, 16), L(56, 6, 24, CYAN, 40, 12), L(57, 10.2, 12, LIME, 30, 11), L(67, 8.4, 23, CYAN, 90, 20), L(78, 8, 36, PINK, 50, 14), L(78, 9.8, 13, AMBER, 34, 12),
  L(67, 15.4, 12.5, WHITE, 55, 15), L(67, 15.4, 31, PINK, 50, 14), L(68, 22.5, 11, WHITE, 80, 19), L(60, 21, 14, LIME, 28, 11), L(67, 21.4, -2, CYAN, 40, 12),
  // холод
  L(65, 22, -16, ICE, 39, 16), L(50, 25.4, -14, ICE, 42, 19), L(50, 25.4, -27, ICE, 36, 18), L(36, 25, -30, CYAN, 60, 17), L(36, 25, -13, WHITE, 36, 18), L(22, 25.4, -27, ICE, 36, 18), L(24, 25.4, -14, ICE, 29, 16), L(18.5, 20.8, -11, CYAN, 14, 7), L(40, 21.6, -5, AMBER, 22, 9), L(10, 22, -22, PINK, 45, 14),
  // арена
  L(-37, 18, -18, CYAN, 60, 17), L(-44.5, 18, -5, LIME, 55, 16), L(-59.5, 18, -5, PINK, 55, 16), L(-67, 18, -18, CYAN, 60, 17), L(-59.5, 18, -31, LIME, 55, 16), L(-44.5, 18, -31, PINK, 55, 16), L(-52, 21, -11, WHITE, 40, 16), L(-52, 21, -25, WHITE, 40, 16),
];
const pickups: PickupSpot[] = [
  { kind: 'ammo', x: -87.4, y: Y.fork, z: 18.4 }, { kind: 'doshik', x: -96.4, y: 13.4, z: 26.6 }, { kind: 'coffee', x: -80, y: Y.fork, z: 40.4 },
  { kind: 'ammo', x: -11.6, y: Y.desk, z: 38.2 }, { kind: 'shawarma', x: -6.2, y: 8, z: 28 }, { kind: 'doshik', x: -9.2, y: Y.desk, z: 38.6 }, { kind: 'energy', x: 2.6, y: Y.desk, z: 27.6 },
  { kind: 'ammo', x: 63.6, y: Y.base, z: 40.4 }, { kind: 'doshik', x: 81.4, y: Y.south, z: 40.6 }, { kind: 'coffee', x: 58, y: Y.top, z: 15.6 }, { kind: 'ammo', x: 74.6, y: Y.ring, z: 23 }, { kind: 'doshik', x: 59.6, y: Y.ring, z: 9.4 }, { kind: 'doshik', x: 60, y: Y.base, z: 23.6 }, { kind: 'shawarma', x: 72.8, y: Y.ring, z: 32.8 },
  { kind: 'ammo', x: 72.6, y: Y.cold, z: -22.4 }, { kind: 'shawarma', x: 58.6, y: Y.cold, z: -22.6 }, { kind: 'doshik', x: 22, y: Y.mezz, z: -34.6 }, { kind: 'ammo', x: 46.6, y: Y.cold, z: -10 }, { kind: 'doshik', x: 48.2, y: Y.cold, z: -10 }, { kind: 'doshik', x: 24, y: Y.cold, z: -24.6 }, { kind: 'energy', x: 11.4, y: Y.cold, z: -16.8 },
  { kind: 'ammo', x: -41.6, y: Y.arena, z: -2.4 }, { kind: 'ammo', x: -62.4, y: Y.arena, z: -34 }, { kind: 'doshik', x: -69.8, y: Y.arena, z: -20.8 }, { kind: 'shawarma', x: -47.4, y: Y.arena, z: -34.2 }, { kind: 'coffee', x: -34, y: Y.arena, z: -15 },
];

const map: MapDef = {
  id: 'story-cables', name: 'Кабель-менеджмент', desc: 'Шахта серверной без дна. Кто-то обещал, что тут будет порядок.',
  bounds: { min: [-100, -26, -46], max: [88, 34, 46] },
  boxes: BOXES, props: PLACED, spawns: [[], []], pickups, lights,
  menuPath: [[-73, 21, 34], [-40, 14, 33], [-4, 10, 30], [40, 14, 33], [62, 15, 24], [66, 23, 8], [20, 22, 2], [-24, 19, -8]],
  gates: GATES, rails: RAILS, flows: FLOWS, hazards: HAZARDS,
};

export const CABLES: StoryLevel = {
  key: 'cables', no: 2, title: 'Кабель-менеджмент', tagline: 'Порядка в проводах нет. Зато есть червь.',
  intro: 'Лифт до бухгалтерии отключили, остаётся путь админов: вентиляция, бездонная шахта серверной и тросы под напряжением. Держитесь за кабели, не трогайте красный и не будите того, кто живёт в старом коде.',
  boss: { name: 'Червь Легаси', title: 'Написан в 1987-м. Документации нет' },
  perks: ['Сёрфинг по кабелям', 'Полёты на вентиляторах', 'Червь в сорок метров'],
  map, uses: USES, links: LINKS, start: SPAWNS.start, props: CABLES_PROPS, mobs: CABLES_MOBS,
};
