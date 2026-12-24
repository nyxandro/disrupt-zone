/**
 * Этажи HR небоскрёба «ГигаЧё»: 136×78 м. -Z — север, +X — восток. Полы на 0, балконы атриума на 5 и 10, кабинет на 15.
 *
 *      -68            -30                        12    18                      62
 *  -38  ┌──────┬───────┬──────────────────────────┴─────┐
 *       │АРХИВ ╪ коридор╪ ═══ лента 1 ═══►  пропасть     │
 *       │лица  ├───────┤ запад  ◄═══ лента 2 ═══  восток │
 *       │      │  вход │        ═══ лента 3 ═══► (дело) │            (под кабинетом — ночной город)
 *  -16  ├──окна┴──╪────┤ сканер                         │
 *       │ БЕСКОНЕЧНАЯ  ├──╪──────────────────────┬──────┴─────────────────────┐ -11
 *       │ ПРИЁМНАЯ     │ АТРИУМ, 30 м в высоту    │ КАБИНЕТ ГЕНЕРАЛЬНОЙ         │
 *    7  ├──────╪───────┤  труба 1 → балкон 5 м    │ колонны, три телефона      │
 *       │ турникеты    │  труба 2 → балкон 10 м   ╪ на полу                    │
 *       │ ВЕСТИБЮЛЬ    │  лифт-папка → мостик ────╪─► дверь    [стол] БОСС  окна│
 *       │ стойка, пост │  на 15 м                 │                            │
 *   38  └──вход────────┴──────────────────────────┴────────────────────────────┘ 33
 *
 * Дорога: вестибюль → приёмная → архив → конвейер (на восток и обратно) → атриум снизу вверх → кабинет.
 * Стены отделаны ярусами по 5 м, поэтому все полы стоят на высотах, кратных пяти.
 */
import type { Hole, Rect } from '../../../maps/factoryKit';
import type { SurfaceMat } from '../../../maps/types';
import type { FlowDef, GateDef, HazardDef, MoverDef, PadDef } from '../../../sim/machines';
import { Floors } from './kit';

const plan = new Floors();
const box = plan.box.bind(plan), room = plan.room.bind(plan), deck = plan.deck.bind(plan), guard = plan.guard.bind(plan), pillar = plan.pillar.bind(plan), ribbon = plan.ribbon.bind(plan);
const T = 0.15, F = -0.3;
const door = (a: number, b: number, y0 = 0, h = 3.4): Hole => ({ a, b, y0, y1: y0 + h, as: 'door', frame: 'hr:pink' });
const gap = (a: number, b: number, y0: number, y1: number): Hole => ({ a, b, y0, y1, as: 'gap' });
const view = (a: number, b: number, y0: number, y1: number, panes?: number): Hole => ({ a, b, y0, y1, as: 'window', panes });

// ───────────────────────── А. Вестибюль: x −66…−32, z 7…38, потолок 10 ─────────────────────────
export const LOBBY = { x0: -66, x1: -32, z0: 7, z1: 38, h: 10 } as const;
/** Невидимая стенка над поручнем: перелезть или пройтись по нему нельзя, а пули летают. */
const rail = (along: 'x' | 'z', at: number, y: number, from: number, to: number) => { if (along === 'x') box('clip', from, y + 1.02, at - 0.06, to, y + 3, at + 0.06); else box('clip', at - 0.06, y + 1.02, from, at + 0.06, y + 3, to); };
/** Стеклянная перегородка с турникетами и пост охраны на втором ярусе. */
const TURN = 15, MEZZ = -40;
deck(['hr:check', -66, 7, -32, 38], F, 0, [['hr:runner', -51, 17, -47, 38], ['hr:runner', -56, 15.4, -42, 17], ['hr:runner', -51, 7, -47, 14.6], ['hr:gold', -51.2, 17, -51, 38], ['hr:gold', -47, 17, -46.8, 38]]);
box('hr:ceil', -66, 10, 7, -32, 10.3, 38);
room('x', 38, -66, -32, 0, 10, 'hr:wall', [view(-64, -53.4, 0.6, 8.8, 5), view(-52.6, -45.4, 0, 8.8, 4), view(-44.6, -34, 0.6, 8.8, 5)]);
room('z', -66, 7 + T, 38 - T, 0, 10, 'hr:wall');
room('z', -32, 7 + T, 38 - T, 0, 10, 'hr:wall');
// Перегородка: турникеты на 14 м в ширину, выше — небьющееся стекло до потолка.
plan.wall('x', TURN, -66 + T, -32 - T, { mat: 'hr:white', y0: 0, y1: 3.4, holes: [view(-65, -57.2, 0.4, 2.9, 4), gap(-56, -42, 0, 2.7)] });
plan.wall('x', TURN, -66 + T, -32 - T, { mat: 'hr:white', y0: 3.4, y1: 10, lo: -0.1, hi: 0.1, holes: [view(-65.6, -32.4, 3.7, 9.7, 11)] });
// Над турникетами не пролезть: ни ступеньки, ни карниза.
box('clip', -66 + T, 3.4, TURN - 0.55, MEZZ - 0.05, 10, TURN + 0.55);
// Пост охраны: помост вдоль восточной стены, лестница с юга.
deck(['hr:mint', MEZZ, TURN + T, -32 - T, 29], 4.6, 5, [['hr:runner', -37, 17, -34.6, 29]]);
plan.flight('z', 29, 1, -35.4, -32.2, 5, 0, ['lo']);
guard('z', MEZZ, 5, TURN + T, 29, [[20.1, 22.9]]); guard('x', 29, 5, MEZZ, -35.5);
// Спуск с поста — через разрыв, на кадку; по поручням не ходят.
rail('z', MEZZ, 5, TURN + T, 20.1); rail('z', MEZZ, 5, 22.9, 29); rail('x', 29, 5, MEZZ, -35.5);
export const LOBBY_TUB = [MEZZ - 1.2, 21.5, 1.8] as const;
box('hr:white', LOBBY_TUB[0] - 1.1, 0, LOBBY_TUB[1] - LOBBY_TUB[2], LOBBY_TUB[0] + 1.1, 2.5, LOBBY_TUB[1] + LOBBY_TUB[2]); box('hr:moss', LOBBY_TUB[0] - 0.95, 2.5, LOBBY_TUB[1] - LOBBY_TUB[2] + 0.15, LOBBY_TUB[0] + 0.95, 2.62, LOBBY_TUB[1] + LOBBY_TUB[2] - 0.15);
for (const z of [18, 23.4, 28.6]) pillar(MEZZ + 0.6, z, 0, 4.6, 0.3);
room('x', 7, -66, -30, 0, 10, ['hr:mintwall', 'hr:wall'], [door(-51, -47)]);

// ───────────────────────── Б. Бесконечная приёмная: x −66…−30, z −16…7, потолок 7 ─────────────────────────
export const HALL = { x0: -66, x1: -30, z0: -16, z1: 7, h: 7 } as const;
deck(['hr:terrazzo', -66, -16, -30, 7], F, 0, [['hr:runner', -58, -11, -38, 3.5], ['hr:gold', -58.2, -11.2, -37.8, -11], ['hr:gold', -58.2, 3.5, -37.8, 3.7]]);
box('hr:ceil', -66, 7, -16, -30, 7.3, 7 - T);
// Западная стена — стекло: за ним приёмная тянется до горизонта.
room('z', -66, -16, 7, 0, 7, 'hr:mintwall', [view(-15, 6, 0.3, 6.6, 7)]);
room('z', -30, -16, 7, 0, 7, 'hr:mintwall');
// Лабиринт из лент: вход с юга посередине, три колена, выход на север.
ribbon('x', 3.5, -66 + T, -50.6); ribbon('x', 3.5, -47.4, -30 - T);
ribbon('z', -58, -11, 3.5); ribbon('z', -38, -11, 3.5);
ribbon('x', 0, -58, -41.6); ribbon('x', -3.7, -54.4, -38); ribbon('x', -7.4, -58, -41.6);
ribbon('x', -11, -58, -50.6); ribbon('x', -11, -47.4, -38);
/** Столбики стоят на концах лент и через каждые два метра. */
export const POSTS: [number, number][] = [];
for (const [ax, z, a, b] of [['x', 3.5, -65.6, -50.6], ['x', 3.5, -47.4, -30.4], ['x', 0, -58, -41.6], ['x', -3.7, -54.4, -38], ['x', -7.4, -58, -41.6], ['x', -11, -58, -50.6], ['x', -11, -47.4, -38], ['z', -58, -9, 1.6], ['z', -38, -9, 1.6]] as const) {
  const n = Math.round((b - a) / 2.2);
  for (let i = 0; i <= n; i++) { const v = a + ((b - a) * i) / n; POSTS.push(ax === 'x' ? [v, z] : [z, v]); }
}
// Окна обслуживания и дверь во внутренние помещения.
const wicket = (a: number): Hole => ({ a, b: a + 4, y0: 1.1, y1: 2.7, as: 'glass', panes: 2, frame: 'hr:white' });
room('x', -16, -66, -30, 0, 7, ['hr:wall', 'hr:mintwall'], [wicket(-64), wicket(-58), wicket(-51), wicket(-44), door(-37.4, -33.6, 0, 3)]);

// ───────────────────────── Б2. Архив и коридор: z −38…−16, потолок 5 ─────────────────────────
deck(['hr:terrazzo', -66, -38, -30, -16], F, 0, [['hr:runner', -45.8, -35, -30, -31], ['hr:runner', -45.8, -22.6, -34, -19.4]]);
box('hr:ceil', -66, 5, -38, -30, 5.3, -16 - T);
room('x', -38, -66, -30, 0, 5, 'hr:wall'); room('z', -66, -38, -16, 0, 5, 'hr:mintwall');
room('z', -46, -38, -16 - T, 0, 5, ['hr:mintwall', 'hr:wall'], [door(-35, -31.2, 0, 3), { a: -29.6, b: -26.4, y0: 1, y1: 2.6, as: 'glass', panes: 2, frame: 'hr:white' }, gap(-24, -18.4, 0, 3.6)]);
room('x', -27, -46 + T, -30 - T, 0, 5, ['hr:mintwall', 'hr:wall']);
// Кадровые шкафы рядами: укрытия и поворот дороги.
for (const [x0, x1, z] of [[-63, -57.4, -23.4], [-54.6, -49.4, -23.4], [-60.4, -54.2, -29], [-63, -57.4, -34.2], [-54.4, -49.8, -34.2]] as const) box('hr:archive', x0, 0, z - 0.6, x1, 3.6, z + 0.6);

// ───────────────────────── В. Конвейер резюме: x −30…18, z −38…−10, потолок 10 ─────────────────────────
export const BELT = { x0: -30, x1: 18, z0: -38, z1: -10, h: 10, pit0: -17, pit1: 5, bottom: -9 } as const;
const PIT = -12;
deck(['hr:terrazzo', -30, -38, BELT.pit0, -10], F, 0, [['hr:hazard', -17.35, -38, -17, -10], ['hr:runner', -30, -34.4, -20, -31.8], ['hr:runner', -26.6, -20, -22, -10]]);
deck(['hr:terrazzo', BELT.pit1, -38, 18, -10], F, 0, [['hr:hazard', 5, -38, 5.35, -10], ['hr:runner', 11.6, -27, 17.4, -21]]);
box('hr:shaft', -30, PIT, -38, BELT.pit0, F, -10); box('hr:shaft', BELT.pit1, PIT, -38, 18, F, -10);
box('hr:shaft', BELT.pit0, PIT, -38.3, BELT.pit1, 0, -38); box('hr:shaft', BELT.pit0, PIT, -10, BELT.pit1, 0, -9.7);
box('hr:ceil', -30, 10, -38, 18, 10.3, -10);
room('z', -30, -38, -10, 0, 10, ['hr:mintwall', 'hr:wall'], [door(-35, -31.2, 0, 3)]);
room('z', 18, -38, -10, 0, 10, 'hr:mintwall');
room('x', -38, -30, 18, 0, 10, 'hr:wall', [view(-15, 3, 2, 8.6, 6)]);
/** Ленты над пропастью: z середины, куда везут (+1 — на восток), метров в секунду. */
export const LANES = [{ z: -33.2, v: 1.5 }, { z: -24, v: -1.5 }, { z: -14, v: 1.15 }] as const;
const LANE = 1.3;
for (const l of LANES) { box('hr:lane', BELT.pit0 - 0.4, -0.75, l.z - LANE, BELT.pit1 + 0.4, 0.02, l.z + LANE); for (const s of [-1, 1]) box('hr:pink', BELT.pit0 - 0.4, -0.5, l.z + s * (LANE + 0.09) - 0.09, BELT.pit1 + 0.4, 0.16, l.z + s * (LANE + 0.09) + 0.09); }
// Островок посреди второй ленты.
box('hr:mint', -8.4, F, -27.6, -4, 0.02, -24 - LANE - 0.18); box('hr:shaft', -8.4, PIT, -27.6, -4, F, -24 - LANE - 0.18);
for (const [x0, z0, x1, z1] of [[13.4, -36.6, 17, -35.4], [8.4, -29.6, 12, -28.4], [8.4, -19.6, 12, -18.4], [13.4, -12.8, 17, -11.6]] as const) box('hr:archive', x0, 0, z0, x1, 5, z1);
box('hr:archive', -29, 0, -26, -27.8, 5, -20); box('hr:archive', -29, 0, -18.6, -27.8, 5, -14);

// ───────────────────────── Г. Атриум: x −30…12, z −10…32, потолок 30 ─────────────────────────
export const ATRIUM = { x0: -30, x1: 12, z0: -10, z1: 32, h: 30, cx: -9, cz: 11, ring: 4 } as const;
const LIFT = 3, R = ATRIUM.ring;
deck(['hr:check', -30, -10, 12, 32], F, 0, [['hr:runner', -26.6, -10, -22, 8.6], ['hr:runner', -26.6, 8.6, -12.2, 13.4], ['hr:mint', -14, 6, -4, 16]], [[-9 - LIFT - 0.05, 11 - LIFT - 0.05, -9 + LIFT + 0.05, 11 + LIFT + 0.05]]);
box('hr:plum', -9 - LIFT - 0.05, -0.75, 11 - LIFT - 0.05, -9 + LIFT + 0.05, -0.36, 11 + LIFT + 0.05);
room('x', -10, -30, 18, 0, 10, ['hr:wall', 'hr:mintwall'], [door(-26.6, -22, 0, 3.6)]);
room('z', 12, -10, 32, 0, 15, 'hr:mintwall');
room('x', -10, -30, 12, 10, 30, ['hr:panel', 'hr:wall']);
room('z', -30, -10, 32, 0, 10, 'hr:mintwall'); room('z', -30, -10, 32, 10, 30, 'hr:mintwall');
room('x', 32, -30, 12, 0, 10, 'hr:mintwall', [view(-27, 9, 0.6, 9.4, 12)]);
room('x', 32, -30, 12, 10, 30, 'hr:mintwall', [view(-27, 9, 10.6, 28, 12)]);
// Крыша со стеклянным фонарём: сквозь него виден салют.
deck(['hr:ceil', -30, -10, 12, 32], 30, 30.3, [['window', -24, -4, -10, 10], ['window', -8, -4, 6, 10], ['window', -24, 12, -10, 26], ['window', -8, 12, 6, 26]]);
/** Балконы кольцом: 5 и 10 м. На нижнем разрывы в ограждении — над цветниками, на которые можно спрыгнуть. */
for (const y of [5, 10]) {
  const [x0, x1, z0, z1] = [-30, 12, -10, 32];
  deck([y === 5 ? 'hr:mint' : 'hr:terrazzo', x0, z0, x1, z1], y - 0.4, y, [['hr:runner', x0 + 1.2, z0 + 1.2, x0 + 2.8, z1 - 1.2], ['hr:runner', x1 - 2.8, z0 + 1.2, x1 - 1.2, z1 - 1.2]], [[x0 + R, z0 + R, x1 - R, z1 - R]]);
  // Там, где влетают и вылетают из труб, ограждения тоже нет: иначе пассажир бьётся о поручень.
  const lowW = y === 5 ? [[-3, 7], [12, 20]] as const : [], lowE = y === 5 ? [[17, 20]] as const : [[12, 16], [22.4, 27]] as const;
  guard('z', x0 + R, y, z0 + R, z1 - R, lowW); guard('z', x1 - R, y, z0 + R, z1 - R, lowE);
  guard('x', z0 + R, y, x0 + R, x1 - R); guard('x', z1 - R, y, x0 + R, x1 - R);
}
/** Цветники под разрывами: ступень вниз, а обратно на них не запрыгнуть. */
export const TUBS = [[-24.8, 16, 4.3], [-24.8, 2, 5.3], [6.8, 18.5, 1.8]] as const;
for (const [x, z, l] of TUBS) { box('hr:white', x - 1.1, 0, z - l, x + 1.1, 2.5, z + l); box('hr:moss', x - 0.95, 2.5, z - l + 0.15, x + 0.95, 2.62, z + l - 0.15); }
for (const x of [-26.4, 8.4]) for (const z of [-6.4, 28.4]) pillar(x, z, 0, 30, 0.45, 'hr:pink');
for (const x of [-15, -3]) for (const z of [-6.4, 28.4]) pillar(x, z, 0, 10, 0.3);
// Верхняя площадка и мостик к лифту.
deck(['hr:royal', 4, 4, 12, 18], 14.6, 15, [['hr:royalrun', 4, 9.4, 12, 12.6]]); deck(['hr:royal', -6 + 0.05, 9, 4, 13], 14.6, 15, [['hr:royalrun', -5.95, 9.4, 4, 12.6]]);
guard('x', 9, 15, -5.95, 4); guard('x', 13, 15, -5.95, 4); guard('z', 4, 15, 4, 9); guard('z', 4, 15, 13, 18); guard('x', 4, 15, 4, 12 - T); guard('x', 18, 15, 4, 12 - T);
// Через северный поручень (z = 4) влетает четвёртая труба — она проходит на 17 м, поэтому там стенка низкая.
box('clip', 4, 16.02, 3.94, 12 - T, 16.55, 4.06); rail('x', 18, 15, 4, 12 - T); rail('z', 4, 15, 4, 9); rail('z', 4, 15, 13, 18); for (const z of [9, 13]) rail('x', z, 15, -5.95, 4);

// ───────────────────────── Д. Кабинет: x 12…62, z −11…33, пол 15, потолок 43 ─────────────────────────
export const OFFICE = { x0: 12, x1: 62, z0: -11, z1: 33, y: 15, h: 43, cx: 37, cz: 11 } as const;
const Y = OFFICE.y;
/** Плиты пола, которые проваливаются в третьей фазе: середина. */
export const SLABS = [[28.5, 2.5], [28.5, 19.5], [39, -1], [39, 23]] as const;
export const SLAB = 3.5;
const holes = SLABS.map(([x, z]) => [x - SLAB, z - SLAB, x + SLAB, z + SLAB] as const);
deck(['hr:parquet', 12, -11, 62, 33], Y - 0.5, Y, [['hr:royalrun', 12, 8.4, 43, 13.6], ['hr:gold', 12, 8.2, 43, 8.4], ['hr:gold', 12, 13.6, 43, 13.8], ['hr:royal', 43, -4.6, 62, 26.6]], holes);
box('hr:royalceil', 12, OFFICE.h, -11, 62, OFFICE.h + 0.3, 33);
room('z', 12, -11, 33, Y, 30, ['hr:mintwall', 'hr:royalwall'], [door(8.8, 13.2, Y, 4), view(-8, 5, 20.6, 28, 4), view(17, 30, 20.6, 28, 4)], ['hr:mintwall', 'hr:royalwall']);
plan.wall('z', 12, -11, 33, { mat: 'hr:royalwall', y0: 30, y1: OFFICE.h });
for (const z of [-11, 33]) room('x', z, 12, 62, Y, OFFICE.h, 'hr:royalwall', [view(17, 57, 21.4, OFFICE.h - 2.4, 12)], 'hr:royalwall');
room('z', 62, -11, 33, Y, OFFICE.h, 'hr:royalwall', [view(-6, 28, 16.4, OFFICE.h - 2, 10)], 'hr:royalwall');
for (const [x, z] of [[23, -4.4], [23, 26.4], [34.2, -7], [34.2, 29]] as const) pillar(x, z, Y, OFFICE.h, 0.8, 'hr:royalpillar');
/** Тумбы исполинского стола: столешница между ними — ворота desk, она улетает. */
export const DESK = { x0: 43.9, x1: 50.5, z0: -3.6, z1: 25.6, y: Y + 5.9, leg: 5.2 } as const;
/** Где сидит хозяйка и стоит её кресло. */
export const SEAT_X = 53.6;
box('hr:deskwood', DESK.x0, Y, DESK.z0, DESK.x1, DESK.y - 0.5, DESK.z0 + DESK.leg); box('hr:deskwood', DESK.x0, Y, DESK.z1 - DESK.leg, DESK.x1, DESK.y - 0.5, DESK.z1);
// Невидимый потолок над залом: взрывом под ноги не вылететь за люстры и на карнизы.
box('clip', 12 + T, OFFICE.h - 6, -11 + T, 62 - T, OFFICE.h - 5.7, 33 - T);
// Крыши соседних корпусов: их видно из кабинета сверху.
box('hr:snow', -30, 10.3, -38, 18, 10.5, -10.2);
// Над потолками никто не ходит: невидимые блоки до самого неба избавляют карту путей от чердаков.
const SKY = 37.6;
for (const [x0, y0, z0, x1, z1] of [[-67, 10.31, 6.8, -31, 39], [-67, 7.31, -16.2, -30.2, 6.8], [-67, 5.31, -39, -30.2, -16.2], [-30.2, 10.51, -39, 18.4, -11.4], [-31, 30.31, -11.4, 11.8, 33]] as const) box('clip', x0, y0, z0, x1, SKY, z1);
plan.merge();
export const BOXES = plan.boxes;

// ───────────────────────── Механизмы ─────────────────────────
const g = (id: string, look: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: SurfaceMat = 'hr:pink'): GateDef => ({ id, look, boxes: [{ min: [x0, y0, z0], max: [x1, y1, z1], mat }] });
export const GATES: GateDef[] = [
  g('a_turn', 'laser', -56, 0, 14.88, -42, 2.7, 15.12),
  g('a_exit', 'slide:ПРИЁМНАЯ', -50.88, 0, 6.88, -47.12, 3.28, 7.12),
  g('b_wicket', 'slide:СЛУЖЕБНЫЙ ХОД', -37.28, 0, -16.12, -33.72, 2.88, -15.88),
  g('b_door', 'slide:ДЕРЖИ ДВЕРЬ', -46.12, 0, -34.88, -45.88, 2.88, -31.32),
  g('c_exit', 'roll', -26.48, 0, -10.12, -22.12, 3.48, -9.88),
  g('e_door', 'slide:ГЕНЕРАЛЬНАЯ', 11.88, 15, 8.92, 12.12, 18.88, 13.08),
  g('desk', 'desk', DESK.x0 - 0.6, DESK.y - 0.5, DESK.z0 - 0.4, DESK.x1 + 0.6, DESK.y, DESK.z1 + 0.4),
];
export const MOVERS: MoverDef[] = [
  { id: 'd_lift', look: 'book:ЛИЧНОЕ ДЕЛО:на повышение', mode: 'call', speed: 1.15, path: [[-9, 0, 11], [-9, 5, 11], [-9, 10, 11], [-9, 15, 11]], boxes: [[-3, -0.35, -3, 3, 0, 3], [-3, 0, -3, -1.6, 0.9, -2.75], [1.6, 0, -3, 3, 0.9, -2.75], [-3, 0, 2.75, -1.6, 0.9, 3], [1.6, 0, 2.75, 3, 0.9, 3]] },
  ...SLABS.map(([x, z], i): MoverDef => ({ id: `e_slab${i}`, look: 'slab', mode: 'call', speed: 9, path: [[x, 15, z], [x, 14.6, z], [x, -14, z]], boxes: [[-SLAB, -0.5, -SLAB, SLAB, 0, SLAB]] })),
];
/** Пневмопочта. Точки стоят так, чтобы дуга не задевала балконы и мостик. */
export const PADS: PadDef[] = [
  { id: 'd_tube1', look: 'tube', x: -1, y: 0, z: 25, hx: 0.85, hz: 0.85, to: [-28, 5, 14], apex: 3, off: true },
  { id: 'd_tube2', look: 'tube', x: -28, y: 5, z: 4, hx: 0.85, hz: 0.85, to: [10, 10, 14], apex: 2.4, off: true },
  { id: 'd_tube3', look: 'tube', x: 10, y: 10, z: 25, hx: 0.85, hz: 0.85, to: [-9, 0, 19.5], apex: 3 },
  { id: 'd_tube4', look: 'tube', x: 10, y: 10, z: -2, hx: 0.85, hz: 0.85, to: [8, 15, 7], apex: 2, off: true },
];
export const FLOWS: FlowDef[] = LANES.map((l, i) => ({ id: `c_belt${i}`, kind: 'belt', look: 'belt', min: [BELT.pit0 - 0.4, 0.02, l.z - LANE], max: [BELT.pit1 + 0.4, 1.4, l.z + LANE], v: [l.v, 0, 0] }));
/** Штампы: на первой ленте редкие, на второй частые, на третьей два против хода. */
const stamp = (id: string, x: number, z: number, phase: number, rest: number, warn = 0.85): HazardDef => ({ id, look: 'stamp:ОТКАЗ', at: [x, 0.02, z], box: [-1.15, 0, -LANE + 0.1, 1.15, 2, LANE - 0.1], dmg: 20, warn, on: 0.45, rest, phase });
export const STAMPS: HazardDef[] = [
  stamp('c_st0', -11.6, LANES[0].z, 0, 1.9), stamp('c_st1', -0.6, LANES[0].z, 1.6, 1.9),
  stamp('c_st2', -13, LANES[1].z, 0, 1.5), stamp('c_st3', -1, LANES[1].z, 0.8, 1.5), stamp('c_st4', 2.4, LANES[1].z, 2.2, 1.5),
  stamp('c_st5', -12, LANES[2].z, 0.6, 1.7), stamp('c_st6', -5.6, LANES[2].z, 2, 1.7), stamp('c_st7', 0.8, LANES[2].z, 1, 1.7),
];
