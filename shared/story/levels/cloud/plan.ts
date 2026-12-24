/** Неподвижные блоки «Счёта за облако»: острова, Центр выставления счетов, палуба кита и невидимые границы неба. Схема — в isles.ts. */
import type { MapBox, SurfaceMat } from '../../../maps/types';
import { Plan, type Hole } from '../../../maps/factoryKit';
import { FIXED, strips } from './isles';
import { ARC, ARC_Z, BIG, BILL, DECK, DOCK, DOOR_IN, DOOR_OUT, HOLE, STORM_Z } from './spots';

const plan = new Plan();
const box = plan.box.bind(plan), wall = plan.wall.bind(plan);
const m = (name: string): SurfaceMat => `cloud:${name}`;
/** Дальше этого по X не долететь ни на каком баке, ниже и выше — тоже. */
const WIDE = 150, LOW = -30, SKY = 75;
/** Толщина стен неба: тоньше боты проглядели бы их, прокладывая перелёт. */
const THICK = 3;

// ───────────────────────── Острова ─────────────────────────
for (const i of FIXED) plan.boxes.push(...strips(i, m('isle')));

// ───────────────────────── Границы неба ─────────────────────────
/** Стена поперёк всего неба с дырой: сквозь дыру ходят, всё остальное закрыто. */
function sky(z0: number, x0: number, x1: number, y0: number, y1: number) {
  const z1 = z0 + THICK;
  box('clip', -WIDE, LOW, z0, x0, SKY, z1); box('clip', x1, LOW, z0, WIDE, SKY, z1);
  if (y0 > LOW) box('clip', x0, LOW, z0, x1, y0, z1); box('clip', x0, y1, z0, x1, SKY, z1);
}
sky(STORM_Z - 1.6, HOLE.x0, HOLE.x1, HOLE.y0, HOLE.y1);
sky(ARC_Z - THICK / 2, ARC.x0, ARC.x1, 18.9, ARC.y1);

// ───────────────────────── Центр выставления счетов ─────────────────────────
{
  const { x0, x1, z0, z1, f, f2, top, wing } = BILL, t = 0.25;
  // Мимо здания не пролететь ни сбоку, ни снизу, ни над куполом.
  sky(z1 - THICK + 0.4, x0 - t, x1 + t, 22.9, top); sky(z0 - 1.2, x0 - t, x1 + t, 22.9, top);
  box('clip', x0 - t, top + 0.1, z0 - t, x1 + t, SKY, z1 + t);

  box(m('floor'), x0 - 1.1, 24, z0 - 1.1, x1 + 1.1, f, z1 + 1.4);
  const pane = (a: number, b: number): Hole => ({ a, b, y0: f + 1, y1: f + 7.6, as: 'window', panes: 2, frame: m('gold') });
  const door = (o: { x: number; high: number }): Hole => ({ a: -o.x, b: o.x, y0: f, y1: f + o.high, as: 'gap' });
  const skin = (out: 'lo' | 'hi'): [SurfaceMat, SurfaceMat] => (out === 'lo' ? [m('facade'), m('inner')] : [m('inner'), m('facade')]);
  wall('x', z1, x0 - t, x1 + t, { mat: skin('hi'), y0: f, y1: top, lo: -t, hi: t, holes: [pane(-16.4, -12.4), pane(-9.6, -5.2), door(DOOR_IN), pane(5.2, 9.6), pane(12.4, 16.4)] });
  wall('x', z0, x0 - t, x1 + t, { mat: skin('lo'), y0: f, y1: top, lo: -t, hi: t, holes: [pane(-16, -12), door(DOOR_OUT), pane(12, 16)] });
  const side = [pane(-75, -71), pane(-69.4, -65.4), pane(-63.4, -59.4)];
  wall('z', x0, z0 + t, z1 - t, { mat: skin('lo'), y0: f, y1: top, lo: -t, hi: t, holes: side });
  wall('z', x1, z0 + t, z1 - t, { mat: skin('hi'), y0: f, y1: top, lo: -t, hi: t, holes: side });

  // Второй ярус: крылья и балкон над входом. Дыра в западном крыле — лестница, на восточное бросает облако-батут.
  const X0 = x0 + t, X1 = x1 - t, Z0 = z0 + t, Z1 = z1 - t, slab = (a: number, z: number, b: number, zz: number) => box(m('floor'), a, f2 - 0.35, z, b, f2, zz);
  slab(X0, Z0, -12.3, Z1); slab(-12.3, -63, -wing, Z1); slab(-12.3, Z0, -wing, -69);
  slab(wing, Z0, X1, Z1);
  slab(-wing, -60.4, wing, Z1);
  plan.stairs('z', -63, -1, -12.3, -wing - 0.1, f2, { to: f, mat: m('step'), solid: true });
  for (const s of [-1, 1]) { box(m('ceil'), s < 0 ? x0 - t : wing, top - 0.3, z0 - t, s < 0 ? -wing : x1 + t, top, z1 + t); }
  box(m('gold'), -wing, top - 0.6, Z1 - 0.5, wing, top, z1 + t); box(m('gold'), -wing, top - 0.6, z0 - t, wing, top, Z0 + 0.5);

  /** Низкий парапет: край видно и ногой чувствуется, а перешагнуть можно — у всех джетпаки. */
  const curb = (along: 'x' | 'z', at: number, a: number, b: number) => { plan.bar(m('step'), along, a, b, f2, f2 + 0.33, at - 0.13, at + 0.13); plan.bar(m('gold'), along, a, b, f2 + 0.33, f2 + 0.4, at - 0.17, at + 0.17); };
  curb('z', -wing + 0.17, -63, -60.4); curb('z', -wing + 0.17, Z0, -69); curb('z', -12.47, -69, -63); curb('x', -69.17, -12.3, -wing + 0.34);
  curb('z', wing - 0.17, Z0, -60.4); curb('x', -60.57, -wing, wing);

  // Выходной коридор с тремя засовами: поверх него не перелететь.
  for (const s of [-1, 1]) box(m('inner'), s < 0 ? -2.5 : DOOR_OUT.x, f, Z0, s < 0 ? -DOOR_OUT.x : 2.5, f + DOOR_OUT.high + 0.5, -74.8);
  box(m('gold'), -DOOR_OUT.x, f + DOOR_OUT.high, Z0, DOOR_OUT.x, f + DOOR_OUT.high + 0.5, -74.8);
}

// ───────────────────────── Кит у стоянки ─────────────────────────
// Невидимые полы и бока: сам кит — моб, столкновений у него нет. Палуба закрыта заслоном «deck», пока он не причален.
box('clip', DECK.x0, DECK.y - 0.6, DOCK.z - DECK.half, DECK.x1, DECK.y, DOCK.z + DECK.half);
box('clip', DECK.x0 - 2, DOCK.y + 4 * BIG, DOCK.z - 3.2 * BIG, DECK.x1 + 2, DECK.y - 0.4, DOCK.z + 3.2 * BIG);
box('clip', DECK.x0 - 2, DECK.y + 5, DOCK.z - 3.4 * BIG, DECK.x1 + 2, SKY, DOCK.z + 3.4 * BIG);

plan.merge();
export const CLOUD_BOXES: MapBox[] = plan.boxes;
