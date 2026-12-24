/**
 * Лист картинок одного ствола: общий атлас раскладывает по полкам и теряет место между ними,
 * поэтому мелочь укладываем вплотную сами и занимаем одну полку целиком.
 */
import { defineCell, type Draw } from './atlas';

/** Место на листе x, y; масштаб k; размеры, в которых рисует draw; turn — картинка лежит на боку, верхом влево. */
export type Pic = readonly [x: number, y: number, k: number, w: number, h: number, draw: Draw, turn?: boolean];
/** Кусок листа для поля sub у деталей: столбец, ряд, столбцов, рядов — дробные. */
export type Sub = readonly [number, number, number, number];

export function sheet<K extends string>(name: string, W: number, H: number, pics: Record<K, Pic>) {
  const list = Object.values(pics) as Pic[], size = ([, , k, w, h, , turn]: Pic) => (turn ? [h * k, w * k] : [w * k, h * k]);
  for (const p of list) { const [w, h] = size(p); if (p[0] + w > W + 0.01 || p[1] + h > H + 0.01) throw new Error(`WEAPON_SHEET_OVERFLOW: картинка ${w | 0}×${h | 0} не влезает в лист «${name}»`); }
  const cell = defineCell(name, W, H, (g) => {
    for (const p of list) {
      const [x, y, k, w, h, draw, turn] = p; g.save(); g.translate(x, y); if (turn) { g.translate(0, w * k); g.rotate(-Math.PI / 2); }
      g.scale(k, k); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    }
  });
  const sub = {} as Record<K, Sub>;
  for (const key of Object.keys(pics) as K[]) { const p = pics[key], [w, h] = size(p); sub[key] = [p[0] / w, p[1] / h, W / w, H / h]; }
  return { cell, sub };
}
