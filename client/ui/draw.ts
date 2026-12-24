/** Общие приёмы рисованных наклеек: портретов говорящих и открыток с аренами. */
import { PALETTE as P } from '../gfx/kit';

export const INK = P.ink;
/** Жирная линия с обводкой: труба, рука робота, кабель. */
export const tube = (d: string, color: string, w: number): string => `<path fill="none" stroke="${INK}" stroke-width="${w + 5.5}" d="${d}"/><path fill="none" stroke="${color}" stroke-width="${w}" d="${d}"/>`;
/** Одинаковые детали по кругу: зубья, заклёпки, лучи. a — градусы, 0 — вверх. */
export const around = (n: number, make: (a: number, i: number) => string): string => Array.from({ length: n }, (_, i) => make((i * 360) / n, i)).join('');
/** Детерминированная россыпь: одинакова при каждой отрисовке. */
export const scatter = (n: number, seed: number, make: (x: number, y: number, i: number) => string): string =>
  Array.from({ length: n }, (_, i) => make(((i * 0.6180339 + seed * 0.37) % 1), ((i * 0.7548777 + seed * 0.61) % 1), i)).join('');
