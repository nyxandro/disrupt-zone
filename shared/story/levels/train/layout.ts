/**
 * Разметка «Релиз-трейна»: где какой вагон и как часто над крышами проносятся балки. Общая для карты, сценария и вида.
 * Состав стоит на месте вдоль оси Z и «едет» в -Z; мир летит ему навстречу со скоростью SPEED.
 */
import { TICK_RATE } from '../../../config';
import type { HazardDef } from '../../../sim/machines';

/** С какой скоростью мимо летит всё вокруг, м/с. */
export const SPEED = 20;
/** Полуширина обычного вагона, соседнего состава и платформ арены. */
export const HALF = 2.7, HALF_P = 3, HALF_A = 4.5;
/** Ось соседнего состава и пути, по которому догоняет Дедлайн. */
export const PX = 11, BX = -14.5;
/** Настил платформы, площадка на торце вагона, крыша, головка рельса. */
export const DECK = 0, LAND = 2.6, ROOF = 3.2, RAILTOP = -1.35;
/** Вагоны: [перед, хвост] по Z. */
export const CARS = {
  tail: [93, 108], reefer: [75, 90.8], logs: [58, 72.8], tankA: [43, 55.8], tankB: [27.8, 40.6], step: [14, 22.4],
  diner: [-4.6, 12.4], qa: [-21, -6], yard: [-33, -22.4], tall: [-47, -35], spare: [-61, -49], aft: [-81, -63], fore: [-101, -83], loco: [-121, -102.5],
  servers: [-49, -35], fork: [-65, -51.2], vip: [-85.6, -67.2],
} as const;
/** Невидимая стена между составами и окна в ней: a — для такси, b — для парашюта, он летит выше floor. */
export const SKY = { x: [5.7, 5.9], a: [-42.5, -28.2], b: [-92.5, -85.8], floor: 2 } as const;
/** За этой чертой всё, что сзади, после расцепки уезжает назад. */
export const CUT_Z = -22.36;

/** Балки над путями: весь набор повторяется раз в period секунд и проходит от from до to. low — нижняя кромка. */
export const BEAMS = { period: 16, from: -190, at: [0, 5.6, 8.6], low: 4.5, high: 5.2, deep: 0.35 } as const;
/** Знаки на кронштейнах справа от пути: бьют правый край крыш. */
export const SIGNS = { period: 16, from: -190, at: [3, 11.4], x0: 0.95, x1: 3.1, low: 3.0, high: 4.3, deep: 0.25 } as const;

type Series = { readonly period: number; readonly from: number; readonly at: readonly number[] };
/** Где сейчас n-я балка; sec — секунды по часам сервера. */
export const passZ = (s: Series, n: number, sec: number): number => { const t = sec - s.at[n], p = s.period; return s.from + (((t % p) + p) % p) * SPEED; };
/** Через сколько секунд до точки z долетит ближайшая балка ряда. */
export function passIn(s: Series, z: number, clock: number): number {
  let best = Infinity;
  for (let n = 0; n < s.at.length; n++) { const d = (z - passZ(s, n, clock / TICK_RATE)) / SPEED; best = Math.min(best, d < 0 ? d + s.period : d); }
  return best;
}
/** Ловушки из ряда на участке пути z0..z1: удар считается только здесь, а летит всё через весь состав. */
export function passHazards(id: string, s: Series & { low: number; high: number; deep: number }, look: string, x0: number, x1: number, z0: number, z1: number, dmg: number, push: readonly [number, number, number]): HazardDef[] {
  return s.at.map((at, n) => ({
    id: `${id}${n}`, look, dmg, push, at: [0, 0, z0], box: [x0, s.low, -s.deep, x1, s.high, s.deep],
    path: [[0, 0, 0], [0, 0, z1 - z0]], speed: SPEED, gap: s.period - (z1 - z0) / SPEED, phase: -(at + (z0 - s.from) / SPEED),
  }));
}
