/**
 * Арена «Dark Factory»: завод без людей, 84×60 м. -Z — север, +X — восток. Цех 11 м в высоту, мостки на 4.2 м.
 *
 *      -42        -28                                                28        42
 *  -30  ┌──────────┬──────────────────────────────────────────────────┬──────────┐
 *       │ КОМНАТА  ╪   СКЛАД: стеллажи, над ними мостки, контейнеры   ╪ ПОГРУЗКА │
 *       │ ДЛЯ ЛЮДЕЙ╪   ◣═══════ верхний ярус ═══════◢               ╪ (рампа)  │
 *  -14  ├────╪─────┼───╪────────═╪═────╪───────────────────╪──────────┼───╪──────┤
 *       │ ПРОХОДНАЯ│═══════ северные мостки ═══════◢  линия C        │          │
 *       │ база     ╪  линия A        ║  ◢крыша                       ╪ ЗАРЯДНАЯ │
 *       │ кожаных  │              ┌ПУЛЬТ┐ (второй ярус, под ним шахта)│ база     │
 *       │          ╪               крыша◣ ║        линия B           ╪ нейронок │
 *       │          │       линия C'  ◣═══════ южные мостки ═══════════│          │
 *   14  ├──────╪───┼──────────╪───────────────────╪────═╪═────────╪───┼─────╪────┤
 *       │ ИНЖЕНЕРКА╪ КОТЕЛЬНАЯ: топки, баки ╪ насосы, трубы           ╪ ЧИСТАЯ   │
 *       │ (помост) ╪     ◣═══════ верхний ярус ═══════◢              ╪ КОМНАТА  │
 *   30  └──────────┴──────────────────────────────────────────────────┴──────────┘
 *
 * Стены, мостки и лестницы переходят сами в себя при повороте на 180° (Plan.both), поэтому базы равноценны;
 * различаются отделка и обстановка. Между базами четыре дороги: север, пол цеха (две стороны от шахты), юг и мостки.
 */
import type { MapDef, MapLight, PickupSpot, SpawnPoint } from './types';
import { Plan, RUN, type Hole } from './factoryKit';
import { FACTORY_MAP_PROPS } from './factoryProps';

const X = 42, Z = 30;
/** Оси внутренних стен: базы за x=±28, цех между z=±14. */
const BX = 28, HZ = 14, T = 0.15;
/** Настил мостков и его низ. */
const UP = 4.2, DECK = 4;
/** Потолки: угловые комнаты, базы и боковые корпуса, цех. */
const LOW = 4.4, MID = 8.4, HALL = 11;
/** Крыша пульта — самая высокая точка, куда можно забраться. */
const TOP = 7.45;

const plan = new Plan();
const { boxes } = plan;
const box = plan.box.bind(plan), both = plan.both.bind(plan), wall = plan.wall.bind(plan), slab = plan.slab.bind(plan), stairs = plan.stairs.bind(plan), rail = plan.rail.bind(plan);

const door = (a: number, b: number, y1 = 2.7): Hole => ({ a, b, y0: 0, y1, as: 'door' });
/** Ворота: шире и выше двери, рама в жёлто-чёрную полоску. */
const gate = (a: number, b: number, y1 = 2.9): Hole => ({ a, b, y0: 0, y1, as: 'door', frame: 'hazard' });
const hatch = (a: number, b: number): Hole => ({ a, b, y0: UP, y1: UP + 2.6, as: 'door', frame: 'hazard' });

// ───────────────────────── Полы ─────────────────────────
const FL = -0.3, S = 0.16;
/** Щель между лестницей и стеной: вплотную каждая ступень резала бы стену на полосы. */
const GAP = 0.02;
/** Контур дорожки жёлтой краской. */
const lane = (x0: number, z0: number, x1: number, z1: number): ['epoxyLane', number, number, number, number] => ['epoxyLane', x0, z0, x1, z1];
slab(['epoxy', -BX, -HZ, BX, HZ], FL, 0, [
  lane(-27.2, -4.4, 5.2, -4.4 + S), lane(-5.2, 4.4 - S, 27.2, 4.4),
  lane(-27.2, 7.6, -15.4, 7.6 + S), lane(15.4, -7.6 - S, 27.2, -7.6),
  lane(9.2, -11, 9.2 + S, -1), lane(-9.2 - S, 1, -9.2, 11),
  ['hazard', -5, -4, 5, -3.7], ['hazard', -5, 3.7, 5, 4], ['hazard', -5, -3.7, -4.7, 3.7], ['hazard', 4.7, -3.7, 5, 3.7],
]);
slab(['concrete', -BX, -Z, BX, -HZ], FL, 0, [lane(-27.4, -19.9, 26.6, -19.9 + S), lane(12.6, -29, 12.6 + S, -19.9)]);
slab(['concrete', -BX, HZ, BX, Z], FL, 0, [lane(-26.6, 19.9 - S, 27.4, 19.9), ['grate', -26, 23.6, -13, 25.6], ['grate', -5, 26, 20, 27.4]]);
slab(['tileDark', -X, -HZ, -BX, HZ], FL, 0, [['carpetAccent', -40.6, -2.2, -36, 2.2], lane(-33.4, -10.4, -33.4 + S, 10.4)]);
slab(['epoxy', BX, -HZ, X, HZ], FL, 0, [['serverFloor', 34.4, -11, 40.4, 11], lane(33.2, -10.4, 33.2 + S, 10.4)]);
slab(['parquet', -X, -Z, -BX, -HZ], FL, 0, [['carpet', -40.6, -27.6, -34.6, -21.4], ['tile', -33, -30, -28, -23.2]]);
slab(['cleanWhite', BX, HZ, X, Z], FL, 0, [['metal', 31.6, 17.92, X, 18.08], ['metal', 31.6, 18.08, 31.76, 26.92], ['metal', 31.6, 26.92, X, 27.08]]);
slab(['concrete', -X, HZ, -BX, Z], FL, 0, [['grate', -34.4, 18.4, -31.4, 28]]);
slab(['concrete', BX, -Z, X, -HZ], FL, 0, [lane(30.4, -28, 30.4 + S, -17)]);

// ───────────────────────── Потолки ─────────────────────────
// Над низкими комнатами плита идёт до уровня цеховой крыши: верх у всех общий и снаружи не рисуется.
// Плиты кончаются у внутренних граней стен: касание дробило бы потолок на сотни лишних кусочков.
const ROOF = HALL + 0.25;
both((far) => {
  box(far ? 'cleanWhite' : 'ceiling', -X, LOW, -Z, -BX - T, ROOF, -HZ - T);
  box('factoryCeil', -X, LOW, HZ + T, -BX - T, ROOF, Z);
  box('factoryCeil', -X, MID, -HZ + T, -BX - T, ROOF, HZ - T);
  box('factoryCeil', -BX + T, MID, -Z, BX - T, ROOF, -HZ - T);
});
// Световые фонари в крыше цеха: сквозь них падают длинные лучи.
const sky: ['window', number, number, number, number][] = [];
for (const x of [-20, -12, -4, 4, 12, 20]) for (const z of [-7.5, 7.5]) sky.push(['window', x - 2.6, z - 1.7, x + 2.6, z + 1.7]);
slab(['factoryCeil', -BX + T, -HZ + T, BX - T, HZ - T], HALL, ROOF, sky);
// Фермы и подкрановые пути.
for (const x of [-24, -16, -8, 0, 8, 16, 24]) box('steelBeam', x - 0.18, 10.35, -HZ + T, x + 0.18, 10.85, HZ - T);
both(() => {
  box('steelBeam', -BX + T, 8.7, -HZ + T, BX - T, 9.1, -HZ + T + 0.5);
  // Невидимый заслон над балками и краном: ракетой под ноги туда запрыгивали и простреливали весь цех.
  box('clip', -BX + T, 9.1, -HZ + T, BX - T, HALL, -HZ + T + 0.9); box('clip', 17.9, 9.1, -HZ + T + 0.9, 21.1, HALL, HZ - T - 0.9);
  // Кран с кабиной: балки, тележка и подвешенный груз ставит factoryProps.
  box('hazard', 18, 9.1, -HZ + 0.4, 18.5, 9.8, HZ - 0.4); box('hazard', 20.5, 9.1, -HZ + 0.4, 21, 9.8, HZ - 0.4);
  box('steelBeam', 18.5, 9.2, 2.6, 20.5, 9.9, 5);
  box('hazard', 18.5, 7.2, -6.2, 20.5, 7.6, -4.2); box('window', 18.56, 7.6, -6.14, 20.44, 8.7, -4.26); box('steelBeam', 18.5, 8.7, -6.2, 20.5, 9.1, -4.2);
});

// ───────────────────────── Внешние стены ─────────────────────────
const out = { lo: -0.3, hi: 0 };
both((far) => {
  wall('x', -Z, -X - 0.3, -BX - T, { mat: far ? 'cleanWhite' : 'wall', y1: LOW, ...out });
  wall('x', -Z, -BX - T, BX + T, { mat: far ? 'concrete' : 'corrugatedDark', y1: MID, ...out });
  wall('x', -Z, BX + T, X + 0.3, { mat: far ? 'concrete' : 'corrugated', y1: LOW, ...out });
  wall('z', -X, -Z, -HZ - T, { mat: far ? 'cleanWhite' : 'wall', y1: LOW, ...out });
  wall('z', -X, -HZ - T, HZ + T, { mat: far ? 'corrugatedDark' : 'corrugated', y1: MID, ...out });
  wall('z', -X, HZ + T, Z, { mat: far ? 'corrugated' : 'concrete', y1: LOW, ...out, holes: far ? [{ a: 18.8, b: 22.3, y0: 1.2, y1: 4, as: 'door', frame: 'hazard' }] : [] });
  // Опущенные ворота для фур на краю рампы.
  if (far) box('metal', -X - 0.3, 1.2, 18.92, -X - 0.12, 3.88, 22.18);
});

// ───────────────────────── Внутренние стены ─────────────────────────
both((far) => {
  const base = far ? 'corrugatedDark' : 'corrugated', side = far ? 'concrete' : 'corrugatedDark', nook = far ? 'cleanWhite' : 'wall';
  // База | цех: дверь под галереей, ворота, наверху выход на мостки.
  wall('z', -BX, -HZ + T, HZ - T, { mat: [base, 'corrugated'], y1: 3.8, holes: [door(-10.6, -8.2), gate(3.2, 6.8, 2.7)] });
  wall('z', -BX, -HZ + T, HZ - T, { mat: [base, 'corrugated'], y0: 3.8, y1: ROOF, holes: [hatch(-13.4, -11.4)] });
  // База | северная комната и база | южная.
  wall('x', -HZ, -X, -BX - T, { mat: [nook, base], y1: MID, holes: [door(-34.6, -32)] });
  wall('x', HZ, -X, -BX - T, { mat: [base, far ? 'corrugated' : 'concrete'], y1: MID, holes: [door(-40, -37.4)] });
  // Боковой корпус | северная комната: две двери, между ними стекло.
  wall('z', -BX, -Z, -HZ - T, { mat: [nook, side], y1: MID, holes: [door(-27.8, -25.4), { a: -24.2, b: -19.8, y0: 0.9, y1: 2.7, as: 'glass', panes: 2 }, door(-18.6, -16.2)] });
  // Боковой корпус | южная комната: ворота и дверь.
  wall('z', -BX, HZ + T, Z, { mat: [far ? 'corrugated' : 'concrete', far ? 'corrugated' : 'concrete'], y1: MID, holes: [door(16.4, 19), gate(24.4, 28)] });
  // Боковой корпус | цех.
  wall('x', -HZ, -BX - T, BX + T, { mat: [side, 'corrugatedDark'], y1: 3.8, holes: [door(-23.6, -21), gate(2.6, 6.2), door(20.4, 23)] });
  wall('x', -HZ, -BX - T, BX + T, { mat: [side, 'corrugatedDark'], y0: 3.8, y1: ROOF, holes: [hatch(-9.4, -7.4)] });
});

// ───────────────────────── Мостки цеха ─────────────────────────
const NE = -11.25, BR = 1.4, CX = 5, CZ = 4;
both(() => {
  box('grate', -BX + T, DECK, -HZ + T, 14, UP, NE);
  // Западный сход: площадка сбоку от мостков и марш вдоль них.
  box('grate', -16.6, DECK, NE, -14.6, UP, -9.2);
  stairs('x', -14.6, 1, NE + 0.08, -9.2, UP, { rails: ['hi'] });
  rail('z', -16.6, -1, UP, NE, [['panel', -9.2]]); rail('x', -9.2, 1, UP, -16.54, [['bars', -14.6]]);
  // Восточный конец: марш до пола цеха.
  stairs('x', 14, 1, -HZ + T + GAP, -11.75, UP, { rails: ['hi'] }); rail('z', 14, 1, UP, -11.69, [['panel', NE]]);
  // Кромка мостков: щиты-укрытия чередуются с трубами.
  rail('x', NE, 1, UP, -BX + T, [['bars', -23.4], ['panel', -21], ['bars', -16.6]]);
  rail('x', NE, 1, UP, -14.6, [['bars', -9.8], ['panel', -7], ['bars', -4], ['panel', -BR]]);
  rail('x', NE, 1, UP, BR, [['panel', 3.8], ['bars', 8], ['panel', 10.4], ['bars', 13.94]]);
  for (const x of [-24.5, -19, -6, 5, 11.6]) box('steelBeam', x - 0.2, 0, NE - 0.45, x + 0.2, DECK, NE - 0.05);

  // Мостик к пульту; сбоку марш на его крышу.
  box('grate', -BR, DECK, NE, BR, UP, -CZ);
  rail('z', -BR, -1, UP, NE, [['bars', -9.4], ['glass', -7.6], ['glass', -5.8], ['bars', -CZ]]);
  box('grate', BR, DECK, -10.2, 3.4, UP, -CZ - RUN * 12);
  rail('z', BR, 1, UP, NE, [['bars', -10.28]]);
  rail('x', -10.2, -1, UP, BR + 0.08, [['bars', 3.4]]); rail('z', 3.4, 1, UP, -10.14, [['panel', -CZ - RUN * 12]]);
  stairs('z', -CZ, -1, BR + 0.1, 3.34, TOP, { to: UP, rise: 0.25, rails: ['hi'] });
});

// ───────────────────────── Пульт ─────────────────────────
slab(['metal', -CX, -CZ, CX, CZ], DECK, UP, [['hazard', -CX, -CZ, CX, -CZ + 0.2], ['hazard', -CX, CZ - 0.2, CX, CZ]]);
slab(['steelBeam', -CX, -CZ, CX, CZ], TOP - 0.25, TOP, [['grate', -CX + 0.4, -CZ + 0.4, CX - 0.4, CZ - 0.4]]);
/** Шахта: снизу рвёт прострел от базы до базы, в пульте держит экраны. */
const CORE = 1.5;
box('corrugatedDark', -CORE, 0, -CORE, CORE, DECK, CORE); box('wallDark', -CORE, UP, -CORE, CORE, TOP - 0.25, CORE);
both(() => {
  const pane = (a: number, b: number, panes: number): Hole => ({ a, b, y0: UP, y1: TOP - 0.55, as: 'glass', panes });
  wall('x', -CZ + 0.1, -CX, CX, { mat: 'steelBeam', y0: UP, y1: TOP - 0.25, lo: -0.1, hi: 0.1, holes: [pane(-4.8, -1.6, 2), { a: -1.4, b: 1.4, y1: TOP - 0.55, as: 'gap' }, pane(1.6, 4.8, 2)] });
  wall('z', -CX + 0.1, -CZ + 0.2, CZ - 0.2, { mat: 'steelBeam', y0: UP, y1: TOP - 0.25, lo: -0.1, hi: 0.1, holes: [pane(-3.8, 3.8, 4)] });
  for (const x of [-CX + 0.45, CX - 0.45]) box('steelBeam', x - 0.25, 0, -CZ + 0.2, x + 0.25, DECK, -CZ + 0.7);
  // Несущая стенка под пультом: вместе с шахтой закрывает косые прострелы через цех.
  box('concrete', -2.2, 0, -CZ + 0.1, 2.2, DECK, -CZ + 0.7);
  // Борт крыши.
  rail('x', -CZ, -1, TOP, -CX, [['bars', -2.4], ['panel', BR + 0.04]]); rail('x', -CZ, -1, TOP, 3.34, [['panel', CX]]);
  rail('z', -CX, -1, TOP, -CZ + 0.06, [['bars', -1.4], ['panel', 1.4], ['bars', CZ - 0.06]]);
});

// ───────────────────────── База: галерея ─────────────────────────
const GX = -31, GZ = -3.4;
both(() => {
  box('grate', GX, DECK, -HZ + T, -BX - T, UP, GZ);
  stairs('z', GZ, 1, GX + 0.06, -BX - T - GAP, UP, { rails: ['lo'] });
  rail('z', GX, -1, UP, -HZ + T, [['bars', -10.2], ['panel', -7.4], ['bars', GZ]]);
  for (const z of [-13.4, -8, -3.8]) box('steelBeam', GX + 0.08, 0, z - 0.18, GX + 0.44, DECK, z + 0.18);
  // Два простенка: с порога ворот не видно всю базу.
  box('concrete', -36.4, 0, 6.4, -33.2, 2.6, 6.7); box('concrete', -35.2, 0, -8.6, -34.9, 2.6, -5.4);
});

// ───────────────────────── Боковые корпуса: верхний ярус ─────────────────────────
const WN = -22.4, WS = -20.2;
both(() => {
  box('grate', -9.6, DECK, WS, -7.2, UP, -HZ - T);
  box('grate', -16, DECK, WN, 8, UP, WS);
  stairs('x', -16, -1, WN, WS - 0.2, UP, { rails: ['hi'] }); stairs('x', 8, 1, WN, WS - 0.2, UP, { rails: ['hi'] });
  rail('z', -9.6, -1, UP, WS, [['bars', -HZ - T]]); rail('z', -7.2, 1, UP, WS, [['panel', -17.8], ['bars', -HZ - T]]);
  rail('x', WS, 1, UP, -16, [['bars', -12.4], ['panel', -9.6]]); rail('x', WS, 1, UP, -7.2, [['bars', -2], ['panel', 0.6], ['bars', 8]]);
  rail('x', WN, -1, UP, -7, [['bars', -1.4]]);
  for (const x of [-15.4, -5, 1.4, 7.4]) box('steelBeam', x - 0.18, 0, WS - 0.5, x + 0.18, DECK, WS - 0.14);
});

// ───────────────────────── Южная комната: помост ─────────────────────────
// На востоке это погрузочная рампа высотой с кузов, на западе — помост с генераторами.
const PH = 1.2, PX = -36, PZ = 18.4;
both(() => {
  slab(['concrete', -X, PZ, PX, Z], 0, PH, [['hazard', PX - 0.3, PZ, PX, Z], ['hazard', -X, PZ, PX - 0.3, PZ + 0.3]]);
  stairs('z', PZ, -1, -40.4, -37.2, PH, { solid: true, mat: 'steelBeam' }); stairs('x', PX, 1, 25, 28, PH, { solid: true, mat: 'steelBeam' });
  box('concrete', -31.6, 0, 20.2, -31.3, 2.6, 23.2);
});

// ───────────────────────── Комната для людей и чистая комната ─────────────────────────
// Перегородки зеркальны, но у людей это крашеный гипсокартон, а у агентов стекло.
wall('x', -20, -X, -37.2, { mat: 'wallAccent', y1: LOW, lo: -0.08, hi: 0.08 });
wall('z', -33.6, -Z, -19, { mat: 'wallAccent', y1: LOW, lo: -0.08, hi: 0.08, holes: [{ a: -28.6, b: -26.2, y1: 2.7, as: 'gap' }, { a: -22.6, b: -19.6, y0: 1.05, y1: 2.5, as: 'gap' }] });
const cell = { mat: 'cleanWhite' as const, y1: LOW, lo: -0.08, hi: 0.08 };
wall('x', 18, 31.6, X, { ...cell, holes: [{ a: 31.76, b: 37.4, y0: 0, y1: 3, as: 'glass', frame: 'metal', panes: 3 }, { a: 37.6, b: 40, y1: 3, as: 'gap' }] });
wall('z', 31.68, 18.08, 26.92, { ...cell, holes: [{ a: 18.16, b: 20, y0: 0, y1: 3, as: 'glass', frame: 'metal', panes: 1 }, { a: 20.2, b: 22.4, y1: 3, as: 'gap' }, { a: 22.6, b: 26.84, y0: 0, y1: 3, as: 'glass', frame: 'metal', panes: 2 }] });
wall('x', 27, 31.6, X, { ...cell, holes: [{ a: 31.76, b: 33.6, y0: 0, y1: 3, as: 'glass', frame: 'metal', panes: 1 }, { a: 33.8, b: 36.2, y1: 3, as: 'gap' }, { a: 36.4, b: 40.2, y0: 0, y1: 3, as: 'glass', frame: 'metal', panes: 2 }] });

// ───────────────────────── Крупные тела боковых корпусов ─────────────────────────
// Сквозной контейнер напротив ворот погрузки: через него бегут, вокруг него дерутся.
box('corrugated', 19, 0, -27.5, 25, 2.5, -27.4); box('corrugated', 19, 0, -25, 25, 2.5, -24.9); box('corrugated', 19, 2.5, -27.5, 25, 2.6, -24.9);
// Топки котлов: без них ворота инженерки простреливались бы до чистой комнаты.
for (const [x, z] of [[-14.8, 25.4], [20.6, 26.6]] as const) {
  box('brick', x - 1.8, 0.3, z - 1.9, x + 1.8, 4.4, z + 1.9); box('hazard', x - 1.8, 0, z - 1.9, x + 1.8, 0.3, z + 1.9);
  box('steelBeam', x - 0.7, 4.4, z - 0.7, x + 0.7, MID, z + 0.7);
}
box('brick', -20.1, 0.3, 16.9, -18.7, MID, 18.3); box('hazard', -20.1, 0, 16.9, -18.7, 0.3, 18.3);
// Поперечная стена котельной: отделяет насосы от баков, мостки проходят сквозь неё.
wall('z', 3, HZ + T, Z, { mat: 'concrete', y1: MID, holes: [{ ...door(16.2, 18.6), frame: 'hazard' }, { a: 20.1, b: 22.5, y0: DECK, y1: 7.2, as: 'gap' }, gate(25.4, 28.2)] });
plan.merge();

// ───────────────────────── Точки ─────────────────────────
/** Взгляд из точки в сторону цели: yaw=0 смотрит в -Z. */
const face = (x: number, z: number, tx: number, tz: number, y = 0): SpawnPoint => ({ x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)) });
const start = ([[-40.6, -7.6, -28, -9.4], [-40.6, -3.4, -28, 5], [-40.6, 3.4, -28, 5], [-40.6, 9.4, -28, 5], [-37.6, -11.6, -28, -9.4], [-37.4, -4.6, -28, 5], [-37.4, 4.6, -28, 5], [-37.2, 11.4, -28, 5]] as const);
const spawnsA = start.map(([x, z, tx, tz]) => face(x, z, tx, tz)), spawnsB = start.map(([x, z, tx, tz]) => face(-x, -z, -tx, -tz));

const twice = (a: PickupSpot['kind'], b: PickupSpot['kind'], x: number, y: number, z: number): PickupSpot[] => [{ kind: a, x, y, z }, { kind: b, x: -x, y, z: -z }];
const pickups: PickupSpot[] = [
  ...twice('energy', 'energy', 3.6, TOP, -0.4), ...twice('coffee', 'coffee', -3.2, UP, 0),
  ...twice('shawarma', 'shawarma', -18, 0, -3), ...twice('doshik', 'doshik', 24.6, 0, -11.4),
  ...twice('doshik', 'coffee', -37.6, 0, -24.6), ...twice('energy', 'energy', -39, PH, 27.4),
  ...twice('shawarma', 'doshik', -4.2, 0, -28.6), { kind: 'coffee', x: 22, y: 0, z: -26.2 }, { kind: 'shawarma', x: -19.4, y: 0, z: 26.2 },
  ...twice('ammo', 'ammo', -12.3, UP, 12.3), ...twice('ammo', 'ammo', 9.5, 0, 3.3),
];

const COLD = '#dbe8ff', CYAN = '#2fd4f0', ORANGE = '#ff9a45', WARM = '#ffd9a0';
const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const lights: MapLight[] = [];
/** Пара ламп, симметричных относительно центра: у каждой стороны свой цвет. */
const lamp = (a: string, b: string, x: number, y: number, z: number, intensity: number, distance: number) => { lights.push(L(x, y, z, a, intensity, distance), L(-x, y, -z, b, intensity, distance)); };
// цех: верхний свет и подсветка под мостками
lamp(COLD, COLD, -20, 8.6, -5, 95, 20); lamp(COLD, COLD, -8.5, 8.6, -7, 80, 18); lamp(CYAN, ORANGE, 9, 8.6, -7, 85, 18); lamp(COLD, COLD, 21, 8, -8.5, 80, 17);
lamp(ORANGE, CYAN, -22, 3.5, -12.4, 14, 8); lamp(CYAN, ORANGE, -7, 3.5, -12.4, 14, 8); lamp(ORANGE, CYAN, 7, 3.5, -12.4, 14, 8);
lamp(CYAN, CYAN, -3.2, 3.4, 0, 18, 9); lamp(COLD, COLD, 0, 6.8, -2.8, 14, 8);
// базы
lamp(WARM, CYAN, -36.6, 7, -6, 60, 15); lamp(WARM, CYAN, -36.6, 7, 6.4, 60, 15); lamp(ORANGE, COLD, -29.6, 3.4, -9, 13, 8);
// боковые корпуса
lamp(COLD, ORANGE, -20.5, 7.4, -24.6, 55, 15); lamp(ORANGE, CYAN, -4, 7.4, -25.4, 55, 15); lamp(COLD, ORANGE, 11, 7.4, -25, 55, 15); lamp(CYAN, COLD, 22, 7.4, -19.5, 50, 15);
lamp(COLD, ORANGE, -14, 6.6, -16.8, 40, 13); lamp(ORANGE, CYAN, 5, 3.6, -17.4, 16, 9);
// угловые комнаты
lamp(WARM, COLD, -38, 3.9, -25, 24, 12); lamp(WARM, COLD, -31, 3.9, -21, 22, 11); lamp(ORANGE, COLD, -36.4, 3.9, 16.6, 22, 11); lamp(CYAN, ORANGE, -38, 3.9, 24.6, 26, 12); lamp(COLD, COLD, -30.6, 3.9, 25.6, 18, 10);

export const FACTORY: MapDef = {
  id: 'factory',
  name: 'Dark Factory',
  desc: 'Тёмный завод: агенты собирают агентов, свет выключен, людей сократили. Смену сдал — смену принял ChatGPT.',
  bounds: { min: [-X - 0.5, -3, -Z - 0.5], max: [X + 0.5, HALL + 0.5, Z + 0.5] },
  boxes,
  props: FACTORY_MAP_PROPS,
  spawns: [spawnsA, spawnsB],
  pickups,
  lights,
  menuPath: [[-25, 7.4, 8], [-10, 6.6, 8.8], [1, 8.8, 9.4], [25.2, 6.6, 8.4], [24, 6.4, -8.6], [10, 7.8, -9.2], [-10, 7, -8.8], [-24.6, 7.6, -8]],
};
