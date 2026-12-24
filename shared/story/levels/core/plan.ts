/**
 * Уровень 7: «Ctrl+Z». Ядро директора, вид сверху; всё висит в чёрно-белой бездне, упал — вернёшься на край.
 * Цветное здесь только краденое: воспоминания с прошлых этажей. Красное — опасно или принадлежит директору.
 *
 *   z  96          ┌ ЗАГРУЗКА ┐ (0)  старт, клавиша «ЛЮБАЯ»
 *      82          │ │ полоса загрузки 24 м, четыре фронта
 *      58          · щель «99 %»: прыжок
 *      55   ┌ СОГЛАШЕНИЕ ┐ (0)      терминал лицензии ─► │1 HR: штампы, лента навстречу│─► 41
 *      36   └────────────┘                                                        ╲ трос А
 *      24                                                                        ╱ пересадка на трос Б
 *       4                                              ( 3 ГРИБЫ (0.6) )   x 24…37
 *     -10                                                ⊙→( 3.6 )⊙→( 6.4 )⊙
 *     -14  (облако В 7)   (облако Б 11)
 *     -19  ▒лестница▒                 (облако А 9.4) ◄ джетпак ◄ [ 4 ПОЕЗД: крыша 8, балки ] x 2…24
 *     -21 ┌ ФАЙРВОЛ (4) x -43…-17 ┐
 *     -30 │ огонь ×3  балконы 7.2 │        ( ПЛАНЁРКА (4): круглый зал, стол, три «ПРОТИВ» )
 *     -46 │ завеса; клетка с «Z»  │             x -12…20, z -38…-70
 *     -56 └ порт ─────────────────┴── мостик ──►       │ лифт
 *     -78        [ РАБОЧИЙ СТОЛ (8) 34×19: шесть удаляемых файлов, два терминала с промптом ]
 *    -100        [ КЛАВИАТУРА (0) 41×19: Ctrl в одном углу, Z в другом, W — не трогать ]
 *    -128                              ДИРЕКТОР.EXE, 25 м
 */
import type { MapBox, SurfaceMat } from '../../../maps/types';
import { Plan } from '../../../maps/factoryKit';
import { BRIDGE, DESK, HR, KEYS, MEET, TABLE, TILES, TRAIN, WALL, Y, type Rect } from './layout';

const plan = new Plan();
const { boxes } = plan;
const box = plan.box.bind(plan);
const m = (name: string): SurfaceMat => `core:${name}`;

/** Острова из прямоугольников; вид подвешивает под них гроздья кубов. */
export const ISLES: { y: number; mat: string; deep: number; parts: readonly Rect[] }[] = [];
/** Плита острова: верх на y. */
function isle(mat: string, y: number, parts: readonly Rect[], deep = 0.6): void {
  ISLES.push({ y, mat, deep, parts });
  for (const [x0, z0, x1, z1] of parts) box(m(mat), x0, y - deep, z0, x1, y, z1);
}
/** Блок-укрытие или ступень. */
const block = (mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => box(m(mat), x0, y0, z0, x1, y1, z1);
/** Невидимая стена. */
const clip = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => box('clip', x0, y0, z0, x1, y1, z1);

// ───────────────────────── 1. Загрузка ─────────────────────────
isle('white', Y.boot, [[-7, 82, 7, 96], [-9.4, 86, -7, 92.6], [7, 84.6, 9, 90]]);
isle('unlit', Y.boot, [[-BRIDGE.half, BRIDGE.z1, BRIDGE.half, BRIDGE.z0]], 0.35);
isle('white', Y.boot, [[-6, 49, 6, 55.2], [-12, 36, 12, 49], [-9, 49, -6, 52.6]]);
// Полка-архив: второй ярус у западного края, с неё удобно держать терминал.
block('slab', -12, Y.boot, 36, -8.6, 1.5, 42.4); block('slab', -8.6, Y.boot, 36, -7.4, 1.12, 39.2); block('slab', -7.4, Y.boot, 36, -6.2, 0.75, 39.2); block('slab', -6.2, Y.boot, 36, -5, 0.38, 39.2);
block('slab', 8.6, Y.boot, 46, 11.4, 1.1, 48.4);
isle('grid', Y.boot, [[12, 40, HR.x0, 44]], 0.35);

// ───────────────────────── 2а. HR: штампы ─────────────────────────
{
  const { x0, x1, z0, z1 } = HR, mid = (z0 + z1) / 2;
  isle('mint', Y.boot, [[x0, z0, x1, z1]]);
  isle('grid', Y.boot, [[x1, 38.4, 42, 45.6]], 0.5);
  // Обломки стен: воспоминание уцелело кусками.
  block('pink', x0, Y.boot, z0 - 0.3, 24.6, 3.6, z0); block('pink', 27.4, Y.boot, z0 - 0.3, x1, 3.6, z0); block('pink', x0, Y.boot, z1, 29.4, 3.6, z1 + 0.3); block('pink', 32.6, Y.boot, z1, x1, 3.6, z1 + 0.3);
  block('pink', x0, Y.boot, z0, x0 + 0.3, 3.6, 40); block('pink', x0, Y.boot, 44, x0 + 0.3, 3.6, z1);
  // Отбойник между дорожками штампов: перейти можно в разрывах.
  for (const [a, b] of [[20.2, 22.6], [24.8, 27.2], [29.4, 31.8]] as const) block('pinkTrim', a, Y.boot, mid - 0.18, b, 0.5, mid + 0.18);
}
// ───────────────────────── 2в. Грибы ─────────────────────────
isle('moss', Y.slop, [[25, -7, 37, 5], [23.4, -4.6, 25, 2.6], [37, -5, 38.4, 1.4], [27, 5, 33, 7.4]], 0.9);
block('moss', 33, Y.slop, -7, 37, Y.slop + 0.4, -3.4); block('moss', 34.4, Y.slop + 0.4, -7, 37, Y.slop + 0.8, -5);
// Крыльцо и живая изгородь у края, куда съезжают с троса: в драке оттуда падали спиной вперёд.
block('moss', 33, Y.slop, 4.62, 37, Y.slop + 0.8, 5); block('moss', 25, Y.slop, 4.62, 27, Y.slop + 0.8, 5); block('moss', 27, Y.slopC, -14.35, 32, Y.slopC + 0.7, -14);
isle('moss', Y.slopB, [[18.4, -13.4, 23.4, -8.2]], 0.9);
isle('moss', Y.slopC, [[27, -19, 32, -14], [32, -17.6, 33.2, -15]], 0.9);
// ───────────────────────── 2г. Крыша вагона ─────────────────────────
{
  const { x0, x1, z, half } = TRAIN;
  isle('roof', Y.roof, [[x0, z - half, x1, z + half]], 0.4);
  block('hull', x0 + 0.2, Y.roof - 3.3, z - half + 0.1, x1 - 0.2, Y.roof - 0.4, z + half - 0.1);
  // Ниша у края: здесь балка не достаёт, можно отдышаться.
  isle('roof', Y.roof, [[10.6, z + half, 14.4, z + half + 1.9]], 0.4);
}
// ───────────────────────── 2д. Облака ─────────────────────────
isle('marble', Y.cloudA, [[-12, -21.6, -6, -16.4]], 0.7);
isle('marble', Y.cloudB, [[-22.4, -13.8, -16, -8]], 0.7);
isle('marble', Y.cloudC, [[-36, -18, -26, -9.6]], 0.7);
// Парадная лестница вниз, к файрволу.
plan.stairs('z', -18, -1, -33, -29, Y.cloudC, { to: Y.wall, mat: m('marble'), solid: true });

// ───────────────────────── 3. Файрвол ─────────────────────────
{
  const { x0, x1, z0, z1 } = WALL, y = Y.wall, b = Y.balcony;
  isle('dark', y, [[x0, z1, x1, z0]], 0.8);
  // Стены из горячего кирпича; в них бойницы в бездну: смотреть и стрелять можно, пролезть — нет.
  const wall = (x: number, from: number, to: number, holes: readonly (readonly [number, number])[]) => { const s = x < -30 ? -0.5 : 0; let cur = from; for (const [a, c] of holes) { block('brick', x + s, y, a, x + s + 0.5, y + 7, cur); block('brick', x + s, y, c, x + s + 0.5, y + 1, a); block('brick', x + s, y + 4.4, c, x + s + 0.5, y + 7, a); clip(x + s + 0.15, y + 1, c, x + s + 0.35, y + 4.4, a); cur = c; } block('brick', x + s, y, to, x + s + 0.5, y + 7, cur); };
  wall(x0, z0, z1, [[-25, -29.4], [-50, -56]]);
  wall(x1, z0, -54.6, [[-25, -29.4], [-47.6, -51]]);
  block('brick', x1, y + 3.4, -59.4, x1 + 0.5, y + 7, -54.6); block('brick', x1, y, z1, x1 + 0.5, y + 7, -59.4);
  block('brick', x0 - 0.5, y, z1 - 0.5, x1 + 0.5, y + 7, z1);
  // Портал с лестницы.
  block('brick', x0 - 0.5, y, z0, -34, y + 7, z0 + 0.5); block('brick', -28, y, z0, x1 + 0.5, y + 7, z0 + 0.5); block('brick', -34, y + 5.6, z0, -28, y + 7, z0 + 0.5);
  // Завеса держится на двух пилонах; сама она — ворота.
  block('brick', x0, y, WALL.curtain - 0.4, -36, y + 7, WALL.curtain + 0.4); block('brick', -24, y, WALL.curtain - 0.4, x1, y + 7, WALL.curtain + 0.4); block('brick', -36, y + 5, WALL.curtain - 0.4, -24, y + 7, WALL.curtain + 0.4);
  // Балконы: лестница у входа, настил вдоль стены.
  for (const s of [-1, 1]) {
    const wx = s < 0 ? x0 : x1, a = Math.min(wx, wx - s * 3.4), c = Math.max(wx, wx - s * 3.4);
    block('slab', a, b - 0.4, -40.4, c, b, -28.2);
    plan.stairs('z', -28.2, 1, a + 0.2, c - 0.2, b, { to: y, rise: 0.32, mat: m('slab'), solid: true });
    block('slab', s < 0 ? c - 0.4 : a, y, -40.4, s < 0 ? c : a + 0.4, b - 0.4, -39.8); block('slab', s < 0 ? c - 0.4 : a, y, -28.8, s < 0 ? c : a + 0.4, b - 0.4, -28.2);
  }
  // Укрытия на передышках.
  block('slab', -37.4, y, -27, -34.6, y + 1.1, -26); block('slab', -25.4, y, -27, -22.6, y + 1.1, -26);
  block('slab', -38.4, y, -43.6, -36.6, y + 1.1, -41.8); block('slab', -23.4, y, -43.6, -21.6, y + 1.1, -41.8);
  block('slab', -40, y, -58.4, -37.6, y + 1.1, -56.4);
  isle('grid', y, [[x1, -59.4, -11.8, -54.6]], 0.4);
}
// ───────────────────────── 4. Планёрка ─────────────────────────
{
  const y = Y.meet, { x, z } = MEET;
  // Восьмиугольник полосами: углы срезаны ступеньками, как у плохо сжатой картинки.
  const inlay: Rect[] = [[-12.4, -58.6, -6, -55.4], [-6, z - 4.6, x + 10, z + 4.6], [-1.6, -70, 1.6, z - 4.6]], floor: Rect[] = [[x - 16.4, z - 7, x + 16.4, z + 7], [x - 14.6, z - 10, x + 14.6, z - 7], [x - 14.6, z + 7, x + 14.6, z + 10], [x - 12, z - 13, x + 12, z - 10], [x - 12, z + 10, x + 12, z + 13], [x - 8, z - 16, x + 8, z - 13], [x - 8, z + 13, x + 8, z + 16]];
  ISLES.push({ y, mat: 'paper', deep: 0.8, parts: floor });
  // Красная дорожка от двери к столу и от стола к лифту, под столом — чёрный лак.
  for (const [x0, z0, x1, z1] of floor) plan.slab([m('paper'), x0, z0, x1, z1], y - 0.8, y, inlay.map(([a, b2, c, d], i) => [m(i === 1 ? 'dark' : 'carpet'), Math.max(a, x0), Math.max(b2, z0), Math.min(c, x1), Math.min(d, z1)] as const).filter((r) => r[3] - r[1] > 0.01 && r[4] - r[2] > 0.01).map((r) => [...r]));
  block('table', TABLE.x0, y + 0.62, TABLE.z0, TABLE.x1, y + TABLE.top, TABLE.z1); block('slab', TABLE.x0 + 1.2, y, z - 1, TABLE.x0 + 2.4, y + 0.62, z + 1); block('slab', TABLE.x1 - 2.4, y, z - 1, TABLE.x1 - 1.2, y + 0.62, z + 1); block('slab', x - 1.2, y, z - 1, x + 1.2, y + 0.62, z + 1);
  // Ступенька на стол с обеих сторон.
  block('slab', x - 1.6, y, TABLE.z1, x + 1.6, y + 0.46, TABLE.z1 + 0.9); block('slab', x - 1.6, y, TABLE.z0 - 0.9, x + 1.6, y + 0.46, TABLE.z0);
  isle('grid', y, [[-2.4, z - 18, 2.4, z - 16]], 0.4);
}
// ───────────────────────── 5а. Рабочий стол ─────────────────────────
{
  const y = Y.desk, { x0, x1, z0, z1 } = DESK, xs = [x0, ...TILES.slice(0, 3).flatMap((t) => [t.x0, t.x1]), x1];
  // Решётка дорожек вокруг файлов: файлы — ворота, пропадают вместе с полом.
  const rows: Rect[] = [[x0, TILES[0].z1, x1, z1], [x0, TILES[3].z1, x1, TILES[0].z0], [x0, z0, x1, TILES[3].z0]];
  for (const r of [TILES[0], TILES[3]]) for (let i = 0; i < xs.length; i += 2) rows.push([xs[i], r.z0, xs[i + 1], r.z1]);
  isle('desk', y, rows, 0.7);
  isle('grid', y, [[-2.6, z1, 2.6, z1 + 0.6]], 0.4);
  // Вниз, на клавиатуру, раньше времени нельзя; по бокам — бездна с возвратом.
  clip(x0 - 1, y, z0 - 0.4, x1 + 1, y + 14, z0);
  // Края стола — небьющееся стекло: сбросить может только дыра в самом столе.
  const pane = (a: number, b: number, c: number, d: number, base: number, high = 2.2) => box('window', a, base, b, c, base + high, d);
  pane(x0 - 0.06, z0, x0, z1, y); pane(x1, z0, x1 + 0.06, z1, y); pane(x0, z1, -2.6, z1 + 0.06, y); pane(2.6, z1, x1, z1 + 0.06, y);
  // Парапет-панель задач: в полроста, за ним прячутся от его взгляда.
  block('taskbar', -13.4, y, z0 + 0.1, -7.6, y + 1.05, z0 + 0.7); block('taskbar', -2.9, y, z0 + 0.1, 2.9, y + 1.05, z0 + 0.7); block('taskbar', 7.6, y, z0 + 0.1, 13.4, y + 1.05, z0 + 0.7);
}
// ───────────────────────── 5б. Клавиатура: рама; сами клавиши — предметы ─────────────────────────
{
  const { x0, x1, z0, z1 } = KEYS, y = Y.keys, t = 0.9;
  for (const [a, b, c, d] of [[x0 - t, z0 - t, x1 + t, z0], [x0 - t, z1, x1 + t, z1 + t], [x0 - t, z0, x0, z1], [x1, z0, x1 + t, z1]] as const) block('case', a, y - 0.7, b, c, y + 0.24, d);
  // Защитная плёнка по краям.
  box('window', x0 - 0.5, y + 0.24, z0 - 0.5, x0 - 0.44, y + 2.4, z1 + 0.5); box('window', x1 + 0.44, y + 0.24, z0 - 0.5, x1 + 0.5, y + 2.4, z1 + 0.5); box('window', x0 - 0.5, y + 0.24, z1 + 0.44, x1 + 0.5, y + 2.4, z1 + 0.5); box('window', x0 - 0.5, y + 0.24, z0 - 0.5, x1 + 0.5, y + 2.4, z0 - 0.44);
}
// ───────────────────────── Невидимые границы для любителей джетпака ─────────────────────────
// Толстые: боты проверяют дорогу по воздуху редкими точками и тонкую стенку не замечают.
clip(-17, -14, -34, 46, 32, -30.6);
clip(-16.5, 3, -54, -13.4, 32, -21.4); clip(-16.5, 9.2, -60, -13.4, 32, -54);
clip(-43.9, 3, -20.9, -34, 32, -18.3); clip(-28, 3, -20.9, -13.4, 32, -18.3); clip(-34, 9.8, -21.4, -28, 32, -18.3); clip(-43.4, 11.1, -21.4, -16.6, 32, -20.9);
clip(-43.9, 11.1, -60.5, -43.4, 32, -21.4); clip(-43.4, 11.1, -46.3, -16.6, 32, -45.7);
plan.merge();

export const CORE_BOXES: MapBox[] = boxes;
