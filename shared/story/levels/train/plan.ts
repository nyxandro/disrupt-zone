/**
 * Состав «Релиз-трейн», вид сверху; едет вверх по листу (-Z), всё в метрах. Крыши на 3.2, площадки на 2.6, платформы на 0.
 *
 *    путь Дедлайна          наш состав (x 0)                       соседний состав (x 11)
 *      x -14.5      -121 ┌ ЛОКОМОТИВ ┐ -102
 *         ▲         -101 ┌───────────┐ -83   арена, нос: рычаги стрелки, пушка
 *         │          -81 ├───────────┤ -63   арена, корма: в третьей фазе горит   ┌ VIP-ВАГОН ┐ -67…-86, катапульта на арену
 *         │          -61 ┌ запасная ┐ -49    её Дедлайн отгрызёт                  ├ СТРЕЛКА   ┤ -51…-65
 *         │          -47 ┌ высокий контейнер ┐ -35  (не залезть)                  └ СЕРВЕРЫ   ┘ -35…-49
 *         │          -33 ┌ ДВОР ┐ -22        расцепка; отсюда дрон-такси ─────────►
 *         │          -21 ┌ ВАГОН QA ┐ -6     дверь на рычаге, второй рычаг за ней
 *         │          -5  ┌ РЕСТОРАН ┐ 12
 *         │           14 ┌ тамбур с лестницей ┐ 22   ◄ сюда бросает клапан цистерны (дыра 5.4 м)
 *         │           28 ┌ ЦИСТЕРНА Б ┐ 41   ветер, знаки справа, балки
 *         │           43 ┌ ЦИСТЕРНА А ┐ 56
 *         │           58 ┌ ЛОГИ ┐ 73         лебёдка поднимает на цистерны
 *         │           75 ┌ РЕФРИЖЕРАТОР ┐ 91 балки: пригибайся; площадки на торцах — ниши
 *         │           93 ┌ ХВОСТ ┐ 108       старт
 */
import type { MapBox, SurfaceMat } from '../../../maps/types';
import { Plan, type Hole } from '../../../maps/factoryKit';
import { CARS, CUT_Z, DECK, HALF, HALF_A, HALF_P, LAND, PX, ROOF, SKY } from './layout';

const plan = new Plan();
const { boxes } = plan;
const box = plan.box.bind(plan), wall = plan.wall.bind(plan);
const m = (name: string): SurfaceMat => `train:${name}`;

/** Рама под вагоном и сцепка вперёд. */
function frame(x: number, h: number, [z0, z1]: readonly [number, number]) {
  box(m('frame'), x - h + 0.25, -0.75, z0 + 0.3, x + h - 0.25, -0.3, z1 - 0.3);
}
/** Настил платформы. */
function deck(mat: string, x: number, h: number, [z0, z1]: readonly [number, number]) { box(m(mat), x - h, -0.3, z0, x + h, DECK, z1); frame(x, h, [z0, z1]); }
/** Ограда вдоль борта: стойки с трубами, сквозь неё стреляют. */
function fence(along: 'x' | 'z', at: number, a: number, b: number, y = DECK) {
  const n = Math.max(1, Math.round((b - a) / 2.4)), step = (b - a - 0.09) / n;
  for (let i = 0; i <= n; i++) plan.bar(m('frame'), along, a + i * step, a + i * step + 0.09, y, y + 1.02, at - 0.045, at + 0.045);
  plan.bar(m('warn'), along, a, b, y + 0.95, y + 1.03, at - 0.035, at + 0.035);
  plan.bar(m('frame'), along, a, b, y + 0.5, y + 0.56, at - 0.025, at + 0.025);
}
/** Низкий бортик: не держит, но ногой чувствуется. */
const curb = (x: number, z0: number, z1: number, y = DECK) => box(m('warn'), x - 0.05, y, z0, x + 0.05, y + 0.12, z1);

// ───────────────────────── Хвост: платформа и контейнер с лестницей ─────────────────────────
{
  const [z0, z1] = CARS.tail;
  deck('deck', 0, HALF, CARS.tail);
  fence('x', z1 - 0.1, -HALF, HALF); fence('z', -HALF + 0.08, 100, z1 - 0.15); fence('z', HALF - 0.08, 100, z1 - 0.15);
  box(m('boxTeal'), -2.45, DECK, z0 + 0.4, 2.45, LAND, 100);
  plan.stairs('z', 100, 1, 0.35, 2.25, LAND, { rise: 0.325, mat: m('step'), solid: true });
}
// ───────────────────────── Рефрижератор: первая крыша с балками ─────────────────────────
{
  const [z0, z1] = CARS.reefer;
  frame(0, HALF, CARS.reefer);
  box(m('hullIce'), -HALF, -0.3, z0 + 2.7, HALF, ROOF, z1 - 2.7);
  for (const [a, b] of [[z0, z0 + 2.2], [z1 - 2.2, z1]] as const) box(m('hullIce'), -HALF, -0.3, a, HALF, LAND, b);
  box(m('hullIce'), -HALF, -0.3, z0 + 2.2, HALF, LAND + 0.3, z0 + 2.7); box(m('hullIce'), -HALF, -0.3, z1 - 2.7, HALF, LAND + 0.3, z1 - 2.2);
}
// ───────────────────────── Платформа с логами ─────────────────────────
{
  const [z0, z1] = CARS.logs;
  deck('planks', 0, HALF, CARS.logs);
  fence('z', -HALF + 0.08, z0 + 0.1, z1 - 0.1); fence('z', HALF - 0.08, z0 + 0.1, z1 - 0.1);
  // По бокам от подъёмника вперёд не пройти: только через лебёдку.
  fence('x', z0 + 0.08, -HALF, -1.45); fence('x', z0 + 0.08, 1.45, HALF);
}
// Цистерны — предметы tankCar: круглые бока из блоков не сложить. Здесь только рамы.
frame(0, HALF, CARS.tankA); frame(0, HALF, CARS.tankB);
// ───────────────────────── Тамбур с лестницей вниз ─────────────────────────
{
  const [z0, z1] = CARS.step;
  deck('deck', 0, HALF, CARS.step);
  box(m('hullRed'), -HALF, DECK, 18.2, HALF, LAND, z1);
  plan.stairs('z', 18.2, -1, -1.3, 1.3, LAND, { rise: 0.325, mat: m('step'), solid: true });
  fence('z', -HALF + 0.08, z0, 18.1); fence('z', HALF - 0.08, z0, 18.1);
  fence('x', z0 + 0.06, -HALF, -1.2); fence('x', z0 + 0.06, 1.2, HALF);
  // Наверху — перила по бокам от лестницы: вниз ведут ступени, а не прыжок через борт.
  fence('x', 18.3, -HALF, -1.42, LAND); fence('x', 18.3, 1.42, HALF, LAND);
}

// ───────────────────────── Вагоны, внутри которых дерутся ─────────────────────────
interface Shell { x: number; h: number; z: readonly [number, number]; hull: string; in: string; floor: string; y: number; windows: readonly (readonly [number, number])[]; doors: readonly ['lo' | 'hi', ...('lo' | 'hi')[]] }
const DOOR = 1.0;
/** Коробка вагона: пол, стены с бьющимися окнами, торцы с дверями, потолок. */
function shell(o: Shell) {
  const { x, h, z: [z0, z1], y } = o, t = 0.075;
  box(m(o.floor), x - h, -0.3, z0, x + h, DECK, z1); frame(x, h, o.z);
  const panes: Hole[] = o.windows.map(([a, b]) => ({ a, b, y0: 1.05, y1: 2.25, as: 'glass', panes: 2, frame: m('frame') }));
  wall('z', x - h + t, z0, z1, { mat: [m(o.hull), m(o.in)], y1: y, lo: -t, hi: t, holes: panes });
  wall('z', x + h - t, z0, z1, { mat: [m(o.in), m(o.hull)], y1: y, lo: -t, hi: t, holes: panes });
  for (const [at, name] of [[z0 + t, 'lo'], [z1 - t, 'hi']] as const) {
    const holes: Hole[] = o.doors.includes(name) ? [{ a: x - DOOR, b: x + DOOR, y0: DECK, y1: 2.35, as: 'gap' }] : [];
    wall('x', at, x - h + t * 2, x + h - t * 2, { mat: name === 'lo' ? [m(o.hull), m(o.in)] : [m(o.in), m(o.hull)], y1: y, lo: -t, hi: t, holes });
  }
  box(m('ceil'), x - h, y, z0, x + h, y + 0.2, z1);
}
shell({ x: 0, h: HALF, z: CARS.diner, hull: 'hullRed', in: 'dinerWall', floor: 'lino', y: 3, windows: [[8.4, 11.2], [4.4, 7.2], [0.4, 3.2], [-3.4, -0.6]], doors: ['lo', 'hi'] });
shell({ x: 0, h: HALF, z: CARS.qa, hull: 'hullBlue', in: 'qaWall', floor: 'qaFloor', y: 3, windows: [[-10.6, -7.8], [-17, -14.6], [-20.2, -17.8]], doors: ['lo', 'hi'] });
// Перегородка вагона QA: дверь в ней держит рычаг.
wall('x', -13, -HALF + 0.15, HALF - 0.15, { mat: m('qaWall'), y1: 3, lo: -0.08, hi: 0.08, holes: [{ a: -DOOR, b: DOOR, y0: DECK, y1: 2.4, as: 'gap' }] });

/** Крытый переход между вагонами: пол, мехи по бокам, козырёк. */
function bellows(z0: number, z1: number) {
  box(m('deck'), -1.35, -0.3, z0, 1.35, DECK, z1);
  for (const s of [-1, 1]) box(m('bellows'), s > 0 ? 1.15 : -1.35, DECK, z0, s > 0 ? 1.35 : -1.15, 2.6, z1);
  box(m('bellows'), -1.35, 2.6, z0, 1.35, 2.8, z1);
}
box(m('deck'), -1.1, -0.2, 12.4, 1.1, DECK, 14);
bellows(-6, -4.6);
box(m('deck'), -1.1, -0.2, CUT_Z + 0.02, 1.1, DECK, -21);
// На крыши этих вагонов нельзя: обошли бы половину уровня. Снаружи это вывеска ресторана.
box('clip', -HALF - 0.3, 3.25, -21.2, HALF + 0.3, 10, 12.5);

// ───────────────────────── Двор: расцепка и дрон-такси ─────────────────────────
{
  const [z0, z1] = CARS.yard;
  deck('deck', 0, HALF, CARS.yard);
  fence('z', -HALF + 0.08, z0 + 0.1, z1 - 0.1); fence('z', HALF - 0.08, -26.4, z1 - 0.1); fence('z', HALF - 0.08, z0 + 0.1, -29.6);
  fence('x', z0 + 0.08, -HALF, HALF); fence('x', z1 - 0.08, -HALF, -1.2); fence('x', z1 - 0.08, 1.2, HALF);
  box(m('boxRust'), -2.55, DECK, -32.7, -0.5, 1.15, -31.1);
}
// Дальше по нашему составу до боя с Дедлайном хода нет.
box('clip', -6, -2, -34, 4.9, 14, -33.8);
box('clip', -6, -2, -48.7, 4.9, 14, -48.5);

// ───────────────────────── Соседний состав ─────────────────────────
{
  const L = PX - HALF_P, R = PX + HALF_P;
  deck('deck', PX, HALF_P, CARS.servers); deck('planks', PX, HALF_P, CARS.fork);
  fence('z', R - 0.08, CARS.servers[0] + 0.1, CARS.servers[1] - 0.1); fence('z', R - 0.08, CARS.fork[0] + 0.1, CARS.fork[1] - 0.1);
  fence('z', L + 0.08, CARS.servers[0] + 0.1, -40.4); fence('z', L + 0.08, -37.2, CARS.servers[1] - 0.1); fence('z', L + 0.08, CARS.fork[0] + 0.1, CARS.fork[1] - 0.1);
  fence('x', CARS.servers[1] - 0.08, L, R);
  const [z0, z1] = CARS.vip, a = z0 + 2.6, b = z1 - 1.8;
  shell({ x: PX, h: HALF_P, z: [a, b], hull: 'hullGold', in: 'vipWall', floor: 'vipFloor', y: 3.4, windows: [[-73.6, -70.6], [-77.8, -74.8], [-82, -79]], doors: ['lo', 'hi'] });
  box(m('deck'), L, -0.3, b, R, DECK, z1); box(m('deck'), L, -0.3, z0, R, DECK, a);
  fence('z', L + 0.08, b + 0.05, z1 - 0.05); fence('z', R - 0.08, b + 0.05, z1 - 0.05); fence('z', R - 0.08, z0 + 0.05, a - 0.05); fence('x', z0 + 0.08, L, R);
  box('clip', L - 0.2, 3.65, a, R + 0.2, 10, b);
}

// ───────────────────────── Воздух между составами ─────────────────────────
// Перепрыгнуть с поезда на поезд нельзя нигде, кроме двух окон: там летят такси и золотой парашют (ворота skyA и skyB в gear.ts).
for (const [y0, z0, y1, z1] of [[-2, SKY.a[1], 14, -18], [-2, -46, 14, SKY.a[0]], [-2, -110, SKY.floor, -46], [SKY.floor, SKY.b[1], 14, -46], [SKY.floor, -110, 14, SKY.b[0]]] as const) box('clip', SKY.x[0], y0, z0, SKY.x[1], y1, z1);

// ───────────────────────── Арена: две широкие платформы и упор локомотива ─────────────────────────
{
  const H = HALF_A;
  for (const c of [CARS.aft, CARS.fore]) { deck('armor', 0, H, c); curb(-H + 0.06, c[0], c[1]); fence('z', H - 0.08, c[0] + 0.05, c[1] - 0.05); }
  box(m('grate'), -3.4, -0.2, CARS.fore[1], 3.4, DECK, CARS.aft[0]);
  box(m('hullRed'), -3.3, -0.3, -103.2, 3.3, 3.4, -102.2); box('clip', -5, 3.4, -103.2, 5, 12, -101.6);
  box(m('deck'), -3.3, -0.2, -102.2, 3.3, DECK, -101);
}
plan.merge();

export const TRAIN_BOXES: MapBox[] = boxes;
