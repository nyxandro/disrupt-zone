/**
 * Уровень 3: «Лес галлюцинаций». Чаща, где нейросети смотрят сны: острова парят над морем пикселей, дорога идёт на север (-Z).
 * Цифры справа — высота земли. Упал — море возвращает на берег.
 *
 *   z  94 ┌───────────────────────────────────────────────┐
 *      84 │        ( ОПУШКА ) старт, арка                 │ 12   1. Опушка: грибы-батуты, коты-батоны;
 *      71 │            ⊙ p1 ↑                             │         цепочка грибов над пропастью;
 *      59 │   ( ПОЛКА )······⊙ p2 →                       │ 16      кот-пробка: погладить под натиском
 *      50 │                      (камень)⊙ p3 ~~ (бонус)  │ 18
 *      39 │                         (камень)⊙ p4          │ 20
 *      26 │ ( ПОЛЯНА: пять домиков )═кот═( КОТОВ ОСТРОВ ) │ 18   2. Найди лишнее: какой домик настоящий,
 *      22 │        ⊛ грядка: сюда сид                     │         вынести сид и посадить
 *      -5 │ ( БЕРЕГ )                                     │ 23
 *     -19 │ ≈≈≈≈≈≈≈≈(скала А ⊙)≈≈(скала Б)≈≈≈≈ река ≈≈≈≈  │ 23/26  3. Река пикселей: листья, гейзер на рычаге
 *     -35 │              ( ДАЛЬНИЙ БЕРЕГ ) тролль         │ 24     4. Гриб-лифт: полить под осадой
 *     -46 │                  [гриб-лифт]                  │ ↑
 *     -60 │          [ КАПЧА-ХРАМ: 3×3 плиты ]            │ 30     5. Капча-храм: встать на верные картинки
 *     -77 │                 ⊙ с языка                     │
 *    -103 │           ( ЛАДОНЬ: кольцо у колодца )        │ 26     6. Шестипалый
 *    -128 └───────────────────────────────────────────────┘
 *         -46                    0                       46
 */
import type { MapDef, MapLight, PickupSpot, SpawnPoint } from '../../maps/types';
import type { Link, StoryLevel, UseSpot } from '../types';
import { drawLand, KEEP } from './slop/land';
import { SLOP_MOBS } from './slop/mobs';
import { Plan } from './slop/plan';
import { SLOP_PROPS, slopPlacements } from './slop/props';
import { ARENA, BED, H, HOPS, HOUSE, HOUSES, LAIRS, PALM, PLATES, PLATE_HALF, RIP, atHouse } from './slop/spots';

const plan = new Plan();
drawLand(plan);

const mushroom = (id: string, x: number, y: number, z: number, to: readonly [number, number, number], apex: number, off?: boolean) => ({ id, x, y, z, hx: 0.95, hz: 0.95, to, apex, look: 'mushroom', off });
const gate = (id: string, look: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => ({ id, look, boxes: [{ min: [x0, y0, z0] as const, max: [x1, y1, z1] as const, mat: 'metal' as const }] });
const doors = HOUSES.map((_, i) => { const [ax, az] = atHouse(i, HOUSE.half - HOUSE.wall, -HOUSE.door), [bx, bz] = atHouse(i, HOUSE.half, HOUSE.door), y = H.houses; return gate(`door${i}`, 'door', Math.min(ax, bx), y, Math.min(az, bz), Math.max(ax, bx), y + HOUSE.doorHigh, Math.max(az, bz)); });

const pads = [
  mushroom('p1', 0, H.edge, 70.8, [-1, H.shelf, 62.5], 1.8), mushroom('p2', 13.2, H.shelf, 56, [22.2, H.stoneA, 51], 2.4, true),
  mushroom('p3', 24.8, H.stoneA, 48.2, [29.2, H.stoneB, 41], 2.4), mushroom('p4', 29, H.stoneB, 36.9, [20.5, H.cat, 29.6], 2),
  { id: 'mega', x: BED[0], y: H.houses, z: BED[2], hx: 1.2, hz: 1.2, to: [-27, H.bank, -3.6] as const, apex: 5, look: 'mega', off: true },
  { id: 'geyser', x: -5, y: H.rockA, z: -18, hx: 0.95, hz: 0.95, to: [4.6, H.rockB, -17] as const, apex: 2.6, look: 'geyser', off: true },
  mushroom('gulp', 9, H.temple, -79.2, [ARENA.x + 1, H.arena, ARENA.z + 15.6], 3),
  ...HOPS.map((h) => mushroom(h.id, h.x, H.arena, h.z, [ARENA.x + Math.sign(h.x - ARENA.x) * 0.9, H.arena + PALM.y, ARENA.z + Math.sign(h.z - ARENA.z) * 0.9], 2.6, true)),
];

const uses: UseSpot[] = [
  { id: 'pet', x: 1.2, y: H.cat, z: 24, rot: 1, prompt: 'Чесать кота за ухом', kind: 'hold', seconds: 9, reach: 2.6, look: 'pet' },
  ...HOUSES.flatMap((h, i): UseSpot[] => {
    const [kx, kz] = atHouse(i, HOUSE.half + 0.06, 1.35), [sx, sz] = atHouse(i, -0.7);
    return [{ id: `knock${i}`, x: kx, y: H.houses + 1.25, z: kz, rot: h.rot, prompt: 'Постучать', kind: 'button', reach: 1.9, look: 'bell' }, { id: `seed${i}`, x: sx, y: H.houses, z: sz, rot: h.rot, prompt: 'Взять сид', kind: 'item', reach: 2, look: 'seed' }];
  }),
  { id: 'bed', x: BED[0], y: BED[1], z: BED[2], prompt: 'Посадить сид', kind: 'socket', reach: 2.7, look: 'bed' },
  { id: 'valveA', x: -9.4, y: H.rockA, z: -21.4, prompt: 'Держать кран гейзера', kind: 'lever', look: 'tap' },
  { id: 'valveB', x: 7.8, y: H.rockB, z: -20.4, rot: 3, prompt: 'Держать кран гейзера', kind: 'lever', look: 'tap' },
  { id: 'water', x: 5.6, y: H.far, z: -41, rot: 1, prompt: 'Поливать гриб чем есть', kind: 'hold', seconds: 14, reach: 2.4, look: 'can' },
  ...PLATES.map((q): UseSpot => ({ id: q.id, x: q.x, y: H.temple, z: q.z, prompt: 'Это светофор', kind: 'plate', reach: PLATE_HALF, look: 'captcha' })),
  { id: 'tickle', x: ARENA.x, y: H.arena + PALM.y, z: ARENA.z, prompt: 'Щекотать ладонь', kind: 'hold', seconds: 4, reach: 2.6, look: 'tickle' },
  { id: 'rip', x: RIP.x, y: H.arena, z: RIP.z, rot: 0, prompt: 'Оторвать лишний палец', kind: 'hold', seconds: 6, reach: 3, look: 'rip' },
];
const links: Link[] = [{ from: [9, H.far, -41.6], to: [9, H.temple, -51], by: 'mover', id: 'lift' }];

const food = (kind: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot => ({ kind, x, y, z });
const pickups: PickupSpot[] = [
  food('ammo', 5.5, H.shelf, 60.4), food('doshik', 12, H.shelf, 59.4), food('shawarma', 36.6, H.stoneA, 53.4), food('energy', 35, H.stoneA, 52), food('ammo', 12.2, H.cat, 25), food('coffee', 7.4, H.cat, 21.6),
  food('doshik', -7, H.houses, 21.6), food('ammo', -19, H.houses, 25.4), food('coffee', -30.4, H.houses, 27.4), food('shawarma', -28.6, H.houses, 14.6),
  food('ammo', -25, H.bank, -5), food('doshik', -29.6, H.bank, -3), food('ammo', 8.6, H.rockB, -17.8), food('ammo', 9.5, H.far, -33), food('doshik', 15.4, H.far, -31.6), food('coffee', 0.4, H.far, -35.4),
  food('ammo', 9, H.temple, -52), food('doshik', -3, H.temple + 0.42, -52.6), food('shawarma', 21.4, H.temple + 0.42, -52.6), food('ammo', 7.4, H.temple, -75.4), food('doshik', 10.8, H.temple, -75),
  food('ammo', ARENA.x + 13.6, H.arena, ARENA.z), food('ammo', ARENA.x - 13.6, H.arena, ARENA.z), food('doshik', ARENA.x, H.arena, ARENA.z - 14.4), food('shawarma', ARENA.x + 13, H.arena, ARENA.z + 6), food('coffee', ARENA.x - 13, H.arena, ARENA.z + 6), food('energy', ARENA.x - 12.4, H.arena, ARENA.z - 7),
];
// Грядки света под лампами-цветами и там, где важно: у грибов, на плитах, у колодца.
const glowAt = (x: number, y: number, z: number, color: string, intensity = 16, distance = 9): MapLight => ({ x, y, z, color, intensity, distance });
const lights: MapLight[] = [
  glowAt(2.7, H.edge + 2.6, 77.2, '#ff5fd2'), glowAt(-2.8, H.edge + 2.6, 72.6, '#5ff2ff'), glowAt(0, H.edge + 2.4, 70.8, '#ffb04a', 12), glowAt(13.2, H.shelf + 2.4, 56, '#ffb04a', 12), glowAt(3, H.cat + 2.6, 21, '#c8ff5a'),
  glowAt(-24.5, H.houses + 2.6, 25.2, '#ff5fd2'), glowAt(-17.6, H.houses + 2.6, 18.8, '#5ff2ff'), glowAt(BED[0], H.houses + 2.6, BED[2], '#ffd25a', 18), ...HOUSES.map((_, i) => { const [x, z] = atHouse(i, 0); return glowAt(x, H.houses + 2.4, z, '#ffc06a', 14, 7); }),
  glowAt(-21.6, H.bank + 2.6, -9.8, '#c8ff5a'), glowAt(-10.6, H.rockA + 2.6, -16.4, '#ff5fd2'), glowAt(-5, H.rockA + 2, -18, '#5ff2ff', 16), glowAt(11, H.rockB + 2.6, -17.4, '#5ff2ff'),
  glowAt(9, H.temple + 4, -60.5, '#5ff2ff', 26, 14), glowAt(9, H.temple + 3, -70, '#ff6a4a', 22, 10), glowAt(-3, H.temple + 4, -60, '#c36bff', 18, 11), glowAt(21, H.temple + 4, -60, '#c36bff', 18, 11),
  glowAt(ARENA.x, H.arena + 1.2, ARENA.z, '#ff4fc3', 34, 15),
];

// Механизмы и места появления должны остаться свободными от зарослей.
for (const q of pads) { KEEP.push([q.x, q.z, 2.4], [q.to[0], q.to[2], 2.4]); }
for (const u of uses) KEEP.push([u.x, u.z, 1.8]);
for (const k of pickups) KEEP.push([k.x, k.z, 1.2]);
for (const list of Object.values(LAIRS)) for (const q of list) KEEP.push([q[0], q[2], 1.3]);
KEEP.push([0, 84, 3], [-18.5, -10.5, 2.4], [-12, -18.6, 2.6], [5, -21.6, 3], [9.5, -29, 3.2], [9, -42, 4], [26.6, 50.8, 1.8], [33.4, 52.6, 1.8], [-10, 57, 4], [19.5, 22.4, 4], [17.4, -37.2, 4], [9, -73.5, 2.4], [ARENA.x, ARENA.z, 9]);

const start: SpawnPoint[] = [{ x: 0, y: H.edge, z: 84, yaw: 0 }, { x: 1.8, y: H.edge, z: 85.2, yaw: 0 }, { x: -1.8, y: H.edge, z: 85.2, yaw: 0 }];
const map: MapDef = {
  id: 'story-slop', name: 'Лес галлюцинаций', desc: 'Тут всё сгенерировано, и ничего не проверено.',
  bounds: { min: [-46, -8, -128], max: [46, 62, 94] },
  boxes: plan.boxes, props: slopPlacements(), spawns: [[], []], pickups, lights,
  menuPath: [[-6, 17, 88], [6, 20, 66], [20, 26, 40], [-14, 27, 24], [-20, 30, -8], [6, 34, -30], [9, 38, -52], [-4, 36, -78]],
  gates: [
    gate('cat', 'fatcat', -2.3, H.cat, 21.4, -0.7, H.cat + 5, 26.6), ...doors, gate('mouth', 'teeth', 7.2, H.temple, -73.2, 10.8, H.temple + 3.2, -72.4),
    // Плети у гриб-лифта: внизу пускают, когда гриб полит, наверху закрываются за отрядом. На шляпке нельзя застрять до срока.
    gate('vineLow', 'vines', 5.8, H.far, -43.5, 12.2, H.far + 3.4, -43.15), gate('vineTop', 'vines', 5.8, H.temple, -48.75, 12.2, H.temple + 3.4, -48.4),
  ],
  pads,
  movers: [
    { id: 'stone', look: 'boulder', mode: 'swing', speed: 1.5, wait: 1.6, path: [[28.4, H.stoneA, 51.2], [31.5, H.stoneA, 52.4]], boxes: [[-1.4, -0.6, -1.4, 1.4, 0, 1.4]] },
    { id: 'leafA', look: 'leaf', mode: 'swing', speed: 2.4, wait: 2, path: [[-18.4, H.rockA, -13.9], [-15.3, H.rockA, -18.6]], boxes: [[-1.7, -0.25, -1.7, 1.7, 0, 1.7]] },
    { id: 'leafB', look: 'leaf', mode: 'swing', speed: 2.4, wait: 2, path: [[4, H.rockB, -24.4], [9, H.far + 0.02, -26]], boxes: [[-1.7, -0.25, -1.7, 1.7, 0, 1.7]] },
    { id: 'lift', look: 'cap', mode: 'call', speed: 1.1, path: [[9, H.far, -46], [9, H.temple, -46]], boxes: [[-2.9, -0.5, -2.9, 2.9, 0, 2.9]] },
  ],
  // Колодец дышит: упавшего выдувает обратно, на бортик.
  flows: [{ id: 'breath', look: 'updraft', kind: 'lift', min: [ARENA.x - ARENA.hole, 10, ARENA.z - ARENA.hole], max: [ARENA.x + ARENA.hole, H.arena - 0.1, ARENA.z + ARENA.hole], v: [0, 6.6, 0] }],
  hazards: [
    { id: 'puff0', look: 'puffball', box: [-1.5, 0, -1.5, 1.5, 1.6, 1.5], at: [8.2, H.far, -36.6], dmg: 9, push: [0, 5, 0], warn: 1.2, on: 0.35, rest: 2.2 },
    { id: 'puff1', look: 'puffball', box: [-1.5, 0, -1.5, 1.5, 1.6, 1.5], at: [11.6, H.far, -37.8], dmg: 9, push: [0, 5, 0], warn: 1.2, on: 0.35, rest: 2.2, phase: 1.9 },
  ],
};

export const SLOP: StoryLevel = {
  key: 'slop', no: 3, title: 'Лес галлюцинаций', tagline: 'Здесь нейросети видят сны. У снов по шесть пальцев',
  intro: 'Директор держит нейросети на свежем воздухе: в этом лесу они учатся, спят и галлюцинируют. Деревья растут пальцами вверх, коты из теста, а вывески лучше не читать. Прыгайте по грибам, не верьте глазам и ни в коем случае не здоровайтесь за руку.',
  boss: { name: 'Шестипалый', title: 'Да нормально всё с пальцами' },
  perks: ['Грибы-батуты', 'Капча под огнём', 'Рука высотой с дом'],
  map, uses, links, start, props: SLOP_PROPS, mobs: SLOP_MOBS,
};
