/**
 * Арена «de_bug2»: песчаный городок-дата-центр, 70×75 м. -Z — север, +X — восток. В скобках высота пола.
 *
 *   x -33        -18      -10       0         13         27     34
 *   ┌────────────┬────────────────┬──────────┬───────────┬──────┐ z -37
 *   │ B: помост  │                │ БАЗА CT  ╱ пандус    ГУСЬ   │
 *   │  (0.6)     │ двор у окна    │ (-1.5)   │  ТОЧКА А  (1.5)  │
 *   │ ТОЧКА Б    ╪окно   ─ переулок ─       │  помост (1.8)    │
 *   │  (0)       ╪двери Б ─ CT MID ─────────┤  ┌───────┬ рампа ┤ z -17
 *   ├──┐ ┌───────┴────────╥ двери мида ┐ КОРОТКАЯ (0.6→1.5)    │
 *   │  │ │  нижний тоннель╠═ ящик      │ ┌┘  │       │ ДЛИНА  │ z -5
 *   │ верхние тоннели (0.6)│ МИД       │ │   ├синий ─┴─  (0)  │
 *   │  └─┐ ┌──┘            │ (0→-1.5)  └─┘   ╪ двери 2 ├ ЯМА   │ z 7
 *   ├────┘ └───┐           ├ верх мида ──────╪ двери 1 │ (-1.2)│
 *   │ двор у   │           │суицид│  базар   улица к   ├───────┘
 *   │ тоннелей └ пандус ┐  │      └──┐       длине (0) │ z 25
 *   └──────────┘        │ БАЗА T (1.5)└ пандус ┘      │
 *                       └──────────────┴──────────────┘ z 35
 *
 * Улицы вырезаются из кварталов в DustPlan; ниже сначала дома, потом улицы, потом отдельные детали.
 */
import type { MapDef, MapLight, PickupSpot, SpawnPoint } from './types';
import { DustPlan } from './dustPlan';
import { DUST_PROP_LIST } from './dustProps';

const T = 1.5, A = 1.5, CT = -1.5, CAT = 0.6, TUN = 0.6, PIT = -1.2;
const X = 35.5, N = -38.5, S = 37;
const p = new DustPlan();

// ───────────────────────── Кварталы ─────────────────────────
p.house(-X, N, X, S, 5, 'sandstone');
// Запад: точка Б и тоннели.
p.house(-X, N, -33, -16, 6.4, 'sandstone', 'sandDark', 0.9);
p.house(-33, N, -18, -37, 7, 'sandPlaster', 'sandDark', 1.5);
p.house(-X, -16, -17.4, 8, 5.4, 'tunnelStone');
p.house(-33, -16, -17.4, -15.2, 5.4, 'sandPlaster', 'sandDark', 0.9);
p.house(-X, 6.8, -17.4, 8, 5.4, 'sandstone', 'sandDark', 0.9);
p.house(-X, 8, -32, 21, 5.6, 'sandPlaster', 'sandDark', 0.8);
p.house(-X, 21, -32, S, 6.6, 'sandstone');
p.house(-32, 35, -17, S, 5.8, 'sandPlaster', 'sandDark', 0.8);
p.house(-22, 24, -17, 30.4, 4.8, 'sandstone');
// Между тоннелями и мидом.
p.house(-17.4, -15.2, -5, 8, 5.6, 'tunnelStone');
p.house(-5.6, -15, -5, -4, 5.6, 'sandstone');
p.house(-5.6, -4, -5, 7, 5, 'sandPlaster', 'sandDark', 0.9);
p.house(-17.5, 8, -10, 25, 5.2, 'sandPlaster', 'sandDark', 0.8);
p.house(-10, 7, -5, 14, 5, 'sandstone');
p.house(-10, 14, -4.5, 25, 6.6, 'sandstone');
// Север: Б — мид — база CT.
p.house(-18, N, -17.4, -16, 4.7, 'sandstone', 'sandDark', 0.9);
p.house(-17.4, N, -10.5, -30, 6, 'sandPlaster', 'sandDark', 0.9);
p.house(-10.5, N, -1, -30, 5, 'sandstone');
p.house(-9.5, -35, -5.5, -30, 8.6, 'sandstone');
p.house(-10.5, -26.5, -1, -21.4, 4.8, 'sandPlaster');
p.house(-17.4, -17, -7, -15.2, 5, 'sandstone');
p.house(-7, -15.6, 3, -15, 4.8, 'sandstone');
p.house(-1, N, 13, -37, 5.2, 'sandPlaster');
p.house(0.5, -15, 7.5, -11, 5.8, 'sandPlaster');
p.house(3, -20, 7.5, -13, 6.4, 'sandstone');
// Восток: точка А и длина.
p.house(13, N, 24, -37, 7.4, 'sandstone', 'sandDark', 2.4);
p.house(24, N, X, -33, 6.8, 'sandPlaster', 'sandDark', 2.4);
p.house(34, -33, X, -12, 7.2, 'sandstone', 'sandDark', 2.4);
p.house(12, -17, 19, -4.5, 6.8, 'sandPlaster');
p.house(19, -17, 27, -4.5, 7.6, 'sandstone');
p.house(34, -12, X, 3, 5.6, 'sandPlaster', 'sandDark', 0.9);
p.house(34, 3, X, S, 4.8, 'sandstone');
p.house(27, 14.2, X, S, 5.4, 'sandPlaster');
p.house(17.4, 2, 27, 8, 5.2, 'sandstone', 'sandDark', 0.9);
p.house(11, 2, 17.4, 8, 6, 'sandstone', 'sandDark', 0.9);
p.house(5.5, -7.5, 11, 7, 5.2, 'sandPlaster');
// Юг: базар и база T.
p.house(18, 8, X, 20, 5, 'sandPlaster', 'sandDark', 0.8);
p.house(18, 20, 27, S, 6.2, 'sandstone', 'sandDark', 0.8);
p.house(9, 33, 18, S, 5.4, 'sandPlaster', 'sandDark', 0.8);
p.house(-0.5, 14, 4, 25, 6, 'sandPlaster');
p.house(4, 14, 9, 26, 5.2, 'sandstone', 'sandDark', 0.8);
p.house(-17, 35, 4, S, 6.8, 'sandPlaster', 'sandDark', 2.4);
p.house(4, 31, 9, S, 6.4, 'sandstone');
p.house(-6, 29.6, 0.5, S, 6.2, 'sandstone', 'sandDark', 2.4);

// ───────────────────────── Улицы T ─────────────────────────
p.street(-17, 25, 4, 29.6, T, 'sandGround');
p.street(-17, 29.6, -6, 35, T, 'sandGround'); p.street(0.5, 29.6, 4, 35, T, 'sandGround');
p.street(-13.5, 27.5, -8.5, 32.5, T, 'cobble');
p.ramp('x', 4, 9, 26, 31, T, 0, 'cobble');
p.street(9, 8, 18, 33, 0, 'sandGround'); p.street(10.5, 14.5, 14.5, 26, 0, 'cobble');
p.ramp('x', -17, -22, 30.4, 35, T, 0, 'cobble');
p.street(-32, 24, -22, 35, 0, 'sandGround'); p.street(-32, 8, -17.5, 24, 0, 'sandGround'); p.street(-26.5, 8, -21.5, 20, 0, 'cobble');
// Суицид: быстрый спуск прямо на мид.
p.street(-4.5, 23.6, -0.5, 25, T, 'cobble'); p.ramp('z', 23.6, 18.8, -4.5, -0.5, T, 0, 'cobble'); p.street(-4.5, 14, -0.5, 18.8, 0, 'sandGround');
p.street(-5, 7, 9, 14, 0, 'sandGround');
// Витрина базара: за стеклом, но можно и внутрь.
p.street(5.2, 16.4, 9, 22, 0.3, 'oldWood', 2.9, 'oldWood');

// ───────────────────────── Мид и короткая ─────────────────────────
p.street(-5, 3, 0.5, 7, 0, 'sandGround');
p.ramp('z', 3, -3.3, -5, 0.5, 0, -1.2, 'sandGround'); p.street(-5, -11.4, 0.5, -3.3, -1.2, 'sandGround');
p.ramp('z', -11.4, -12.2, -5, 0.5, -1.2, CT, 'sandGround'); p.street(-5, -15, 0.5, -12.2, CT, 'sandGround');
// Ящик на миде утоплен в песок: с земли запрыгнуть можно, а с него — на короткую.
p.street(-0.75, -6.2, 0.45, -5, CT, 'sandDark');
p.street(-4.4, -15.6, -0.4, -15, CT, 'cobble', 1.4, 'oldWood');
p.street(0.5, 6.4, 5.5, 7, 0.3, 'stoneTrim'); p.street(0.5, -11, 5.5, 6.4, CAT, 'sandGround'); p.street(5.5, -11, 12, -7.5, CAT, 'sandGround');
p.street(0.5, -11, 0.85, 6.4, CAT, 'sandstone');
p.street(7.5, -11.5, 12, -11, 0.9, 'stoneTrim'); p.street(7.5, -12, 12, -11.5, 1.2, 'stoneTrim');
p.street(7.5, -20, 13, -12, A, 'sandGround'); p.street(12, -17, 13, -12, A, 'sandGround');

// ───────────────────────── Длина ─────────────────────────
p.street(13.8, 7.4, 17, 8, 0, 'cobble', 2.9, 'oldWood'); p.street(11.6, 2.6, 17.4, 7.4, 0, 'cobble', 3.3, 'oldWood'); p.street(12, 2, 15.2, 2.6, 0, 'cobble', 2.9, 'oldWood');
p.street(11, -4.5, 27, 2, 0, 'sandGround'); p.street(27, -12, 34, 3, 0, 'sandGround'); p.street(28.6, -12, 32, -1, 0, 'cobble');
p.ramp('z', 3, 6.6, 27, 34, 0, PIT, 'sandGround'); p.street(27, 6.6, 34, 14.2, PIT, 'sandGround');
p.ramp('z', -12, -17, 27, 34, 0, A, 'cobble');

// ───────────────────────── Точка А ─────────────────────────
p.street(13, -37, 27, -17, A, 'sandGround'); p.street(27, -33, 34, -17, A, 'sandGround'); p.street(29.6, -35.4, 34, -33, A, 'cobble');
p.street(13, -33, 13.35, -20, A, 'sandstone'); p.street(7.5, -20, 13.35, -19.65, A, 'sandstone');
p.street(17, -31.6, 24, -24.6, A + 0.3, 'stoneTrim'); p.street(17.35, -31.25, 23.65, -24.95, A + 0.3, 'cobble');

// ───────────────────────── База CT и CT mid ─────────────────────────
p.street(-1, -37, 13, -20, CT, 'sandGround'); p.street(2.5, -31, 9, -23.5, CT, 'cobble');
p.street(-1, -37, 3.6, -32.6, CT, 'serverFloor');
p.ramp('x', 5, 13, -37, -33, CT, A, 'cobble');
p.street(-7, -21.4, 3, -15.6, CT, 'cobble');
p.ramp('x', -7, -10.5, -21.4, -17, CT, 0, 'cobble'); p.street(-7, -30, -1, -26.5, CT, 'sandGround'); p.ramp('x', -7, -10.5, -30, -26.5, CT, 0, 'cobble');
p.street(-17.4, -30, -10.5, -17, 0, 'sandGround');

// ───────────────────────── Точка Б ─────────────────────────
p.street(-33, -37, -18, -16, 0, 'sandGround'); p.street(-29.5, -31, -22.5, -23, 0, 'cobble');
p.street(-33, -37, -21, -33.4, 0.6, 'oldWood'); p.street(-26, -33.4, -22.4, -32.9, 0.3, 'stoneTrim');
p.street(-18, -21.3, -17.4, -18, 0, 'cobble', 2.9, 'oldWood');
p.street(-18, -28.8, -17.4, -26, 0.75, 'sandstone', 2.95, 'oldWood');

// ───────────────────────── Тоннели ─────────────────────────
const UP = 3.6;
p.street(-25.5, 7.4, -21.5, 8, 0.3, 'stoneTrim', UP, 'tunnelStone'); p.street(-25.5, -1, -21.5, 7.4, TUN, 'tunnelStone', UP, 'tunnelStone');
p.street(-32, -6.5, -17, -1, TUN, 'tunnelStone', UP, 'tunnelStone');
p.street(-32, -15.4, -28, -6.5, TUN, 'tunnelStone', UP, 'tunnelStone'); p.street(-32, -16, -28, -15.4, 0.3, 'stoneTrim', UP, 'tunnelStone');
p.ramp('x', -17, -13.6, -5.4, -2.4, TUN, CT, 'stoneTrim', 0.3, UP, 'tunnelStone');
p.street(-13.6, -10.6, -9.4, -2.4, CT, 'tunnelStone', 1.6, 'tunnelStone'); p.street(-9.4, -10.6, -5.5, -7.2, CT, 'tunnelStone', 1.6, 'tunnelStone');
p.street(-5.5, -10.6, -5, -7.2, CT, 'tunnelStone', 1.6, 'tunnelStone');

// ───────────────────────── Двери: распахнуты и приколочены ─────────────────────────
const leaf = (x0: number, z0: number, x1: number, z1: number, y0: number, h: number) => p.box('blueDoor', x0, y0, z0, x1, y0 + h, z1);
// Мид: щель 1.2 м, створки в разных плоскостях.
leaf(-4.4, -15.2, -2.9, -15.08, CT, 2.8); leaf(-1.7, -15.52, -0.4, -15.4, CT, 2.8);
// Длина, первые и вторые двери.
leaf(13.8, 7.9, 13.92, 9.4, 0, 2.8); leaf(15.7, 7.5, 17, 7.62, 0, 2.8);
leaf(12, 2.1, 13.1, 2.22, 0, 2.8); leaf(15.08, 0.6, 15.2, 2.1, 0, 2.8);
// Б: одна створка прикрыта, вторая внутрь двора.
leaf(-17.9, -21.3, -17.78, -20, 0, 2.8); leaf(-19.4, -18.12, -17.9, -18, 0, 2.8);

// ───────────────────────── Арки, мостики, парапеты ─────────────────────────
p.arch(-21.9, 30.4, -21.3, 35, 3.1, 4.4, 'sandstone'); p.arch(8.3, 26, 8.9, 31, 3.2, 4.5, 'sandstone');
p.arch(-4.5, 24.2, -0.5, 24.8, 4.3, 5.6, 'sandstone');
p.arch(-7.7, -21.4, -7.1, -17, 1.5, 2.9, 'sandstone'); p.arch(-7.7, -30, -7.1, -26.5, 1.5, 2.9, 'sandPlaster');
p.arch(7.5, -12.9, 13, -12.3, 4.3, 5.4, 'sandstone');
// Аркада между верхом мида и улицей к длине.
for (const z of [9.3, 11.7]) p.box('sandstone', 8.2, 0, z - 0.32, 8.84, 3, z + 0.32);
p.box('sandstone', 8.2, 3, 7, 8.84, 4.1, 14); p.box('stoneTrim', 8.2, 4.1, 7, 8.84, 4.3, 14); p.box('clip', 8.2, 4.3, 7, 8.84, 12.9, 14);
// Мостик над длиной.
p.box('oldWood', 27, 3.5, -9.6, 34, 3.75, -7.8); p.box('sandPlaster', 27, 3.75, -9.6, 34, 4.55, -9.35); p.box('sandPlaster', 27, 3.75, -8.05, 34, 4.55, -7.8); p.box('clip', 27, 3.75, -9.6, 34, 12.9, -7.8);
for (const x of [27.6, 30.35, 33.1]) p.box('oldWood', x, 3.2, -9.4, x + 0.3, 3.5, -8);
// Парапет короткой над мидом: дальше к ящику край открыт.
p.box('sandstone', 0.5, CAT, -0.4, 0.85, CAT + 0.85, 5.2); p.box('stoneTrim', 0.5, CAT + 0.85, -0.4, 0.85, CAT + 1, 5.2);
// Край точки А над базой CT, с разрывом для спрыгивания.
for (const [a, b] of [[-32.6, -27.6], [-25.4, -20.4]] as const) { p.box('sandstone', 13, A, a, 13.35, A + 0.7, b); p.box('stoneTrim', 13, A + 0.7, a, 13.35, A + 0.85, b); }
p.box('sandstone', 7.5, A, -20, 11, A + 0.7, -19.65); p.box('stoneTrim', 7.5, A + 0.7, -20, 11, A + 0.85, -19.65);
// Перила пандуса CT → А.
for (let i = 0; i < 4; i++) { const x = 5 + i * 2, y = CT + 0.75 * (i + 1); p.box('sandstone', x, CT, -33, x + 2, y + 0.75, -32.7); }
// Балки верхних тоннелей.
for (const z of [5.4, 2.2]) p.box('oldWood', -25.5, UP - 0.28, z, -21.5, UP, z + 0.26);
for (const z of [-9, -12.4]) p.box('oldWood', -32, UP - 0.28, z, -28, UP, z + 0.26);
for (const x of [-27, -21.2, -17.5]) p.box('oldWood', x, UP - 0.28, -6.5, x + 0.26, UP, -1);

// ───────────────────────── Стеклянная серверная у базы CT ─────────────────────────
const gx = 3.6, gz = -32.6, gy = CT + 2.7;
p.box('stoneTrim', -1, gy, -37, gx + 0.1, gy + 0.22, gz + 0.1);
const post = (x: number, z: number) => p.box('metal', x - 0.06, CT, z - 0.06, x + 0.06, gy, z + 0.06);
for (const x of [-0.94, 0.55, 2.04, gx]) post(x, gz);
for (const z of [-34.1, -35.56]) post(gx, z);
for (const [a, b] of [[-0.88, 0.49], [0.61, 1.98]]) p.box('glass', a!, CT, gz - 0.03, b!, gy, gz + 0.03);
p.box('glass', gx - 0.03, CT, -34.04, gx + 0.03, gy, gz - 0.06); p.box('glass', gx - 0.03, CT, -35.5, gx + 0.03, gy, -34.16); p.box('glass', gx - 0.03, CT, -37, gx + 0.03, gy, -35.62);

// Витрина базара: три стекла в деревянной раме.
for (const z of [16.4, 18.23, 20.06, 21.88]) p.box('oldWood', 8.82, 0.3, z, 8.94, 2.9, z + 0.12);
for (const [a, b] of [[16.52, 18.23], [18.35, 20.06], [20.18, 21.88]]) p.box('glass', 8.85, 0.3, a!, 8.91, 2.9, b!);
// Окно Б: левая половина заколочена, в правую можно запрыгнуть, выбив стекло.
p.box('oldWood', -17.76, 0.75, -27.46, -17.64, 2.95, -27.34);
p.box('glass', -17.73, 0.75, -28.8, -17.67, 2.95, -27.46); p.box('glass', -17.73, 0.75, -27.34, -17.67, 2.95, -26);
for (const y of [1, 1.55, 2.1]) p.box('oldWood', -17.58, y, -28.8, -17.5, y + 0.26, y === 1.55 ? -27.3 : -27.42);

// ───────────────────────── Точки ─────────────────────────
/** Взгляд из точки в сторону цели: yaw=0 смотрит в -Z. */
const face = (x: number, y: number, z: number, tx: number, tz: number): SpawnPoint => ({ x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)) });
const spawnsT = [
  face(-13.6, T, 32.4, -2.5, 25), face(-14.5, T, 28, -20, 33), face(-7.4, T, 27.4, -2.5, 24), face(3.1, T, 29.2, 8, 28.5),
  face(-27.6, 0, 33.4, -24, 12), face(-20, 0, 12, -24, 6), face(13.4, 0, 32, 14, 10), face(10.4, 0, 10.4, 0, 11),
];
const spawnsCT = [
  face(5, CT, -29, -5, -28), face(10.6, CT, -22, 4, -26), face(8.4, CT, -31.4, 5, -25), face(3.6, CT, -31.2, 5, -25),
  face(24.6, A, -35.4, 28, -18), face(14.6, A, -18.6, 20, -26), face(-26.4, 0.6, -35.6, -26, -20), face(-12, 0, -28.6, -17, -20),
];

const pickups: PickupSpot[] = [
  { kind: 'energy', x: 31, y: PIT, z: 12.6 },
  { kind: 'energy', x: -11.5, y: CT, z: -9.2 },
  { kind: 'energy', x: 32.2, y: A, z: -34.4 },
  { kind: 'coffee', x: 1, y: CT, z: -34.6 },
  { kind: 'coffee', x: 16.4, y: 0, z: 5 },
  { kind: 'coffee', x: -30.4, y: TUN, z: -3.6 },
  { kind: 'shawarma', x: 5, y: 0, z: 10.4 },
  { kind: 'shawarma', x: 20.6, y: A + 0.3, z: -25.6 },
  { kind: 'shawarma', x: -24.6, y: 0, z: 22 },
  { kind: 'doshik', x: 10.6, y: CAT, z: -9 },
  { kind: 'doshik', x: -31.4, y: 0, z: -20 },
  { kind: 'doshik', x: 1.6, y: CT, z: -17 },
  { kind: 'doshik', x: 7, y: 0.3, z: 19.2 },
  { kind: 'ammo', x: -2.2, y: -1.2, z: -4.4 },
  { kind: 'ammo', x: -18.3, y: 0, z: -19.6 },
  { kind: 'ammo', x: 13, y: A, z: -34 },
  { kind: 'ammo', x: -0.9, y: 0, z: 13.4 },
];

const WARM = '#ffcf8a', LAMP = '#ffb45e', CYAN = '#3fe0ff', VIOLET = '#a076ff', PINK = '#ff5fa8', LIME = '#a6ff6b';
const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const lights: MapLight[] = [
  // верхние тоннели
  L(-24, 3.2, 3.8, LAMP, 20, 9), L(-24, 3.2, -3.6, WARM, 20, 9), L(-30, 3.2, -3.8, LAMP, 18, 8), L(-29.8, 3.2, -10.8, LAMP, 18, 8), L(-18.4, 3.2, -3.8, WARM, 18, 8),
  // нижние
  L(-11.6, 1.2, -4, LAMP, 17, 8), L(-11.4, 1.2, -9, CYAN, 15, 8), L(-7, 1.2, -8.9, LAMP, 14, 7),
  // двери длины, витрина, серверная
  L(14.5, 2.9, 5, LAMP, 20, 9), L(7, 2.6, 17.8, PINK, 13, 6), L(7, 2.6, 20.8, LIME, 12, 6), L(1.2, 0.8, -35.4, CYAN, 18, 8), L(-0.2, 0.8, -33.6, VIOLET, 13, 6),
  // фонари в тени стен
  L(-2.4, 0.9, -16.4, WARM, 9, 6), L(-16, 2.4, -16.8, LAMP, 9, 6), L(-9, 2.2, -25.8, LAMP, 8, 6), L(30.5, 2.8, -8.7, LAMP, 10, 7), L(10.2, 3.6, -13.6, LAMP, 10, 7), L(-19.4, 3, 32.5, LAMP, 9, 6), L(31, 1.6, 13.6, LAMP, 9, 7),
];

export const DUST: MapDef = {
  id: 'dust',
  name: 'de_bug2',
  desc: 'Стартап развернул дата-центр в пустыне. Серверы в ящиках, верблюд с видеокартой, все идут на Б.',
  bounds: { min: [-X, -5, N], max: [X, 13, S] },
  boxes: p.build(),
  props: DUST_PROP_LIST,
  spawns: [spawnsT, spawnsCT],
  pickups,
  lights,
  // Круг: точка А → база CT → щель дверей мида → мид → короткая → снова А.
  menuPath: [[18.5, 4.4, -21.8], [7, 2, -27], [-1.7, 0.4, -17.4], [-2.4, 0.6, -9], [0.6, 2.3, -2], [4.2, 2.4, -8.8], [9.9, 3, -12], [11, 3.6, -18.2]],
};
