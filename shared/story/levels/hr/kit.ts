/** Чертёжные инструменты этажей HR: стены в два яруса, стеклянные ограждения, полы с проёмами, лестницы. */
import { Plan, RUN, type Hole, type Rect } from '../../../maps/factoryKit';
import type { SurfaceMat } from '../../../maps/types';

type Axis = 'x' | 'z';
type Mat = SurfaceMat | readonly [SurfaceMat, SurfaceMat];
const T = 0.15;
/** Отделка нижнего яруса нарисована на высоту 5 м, дальше идут ребристые панели. */
export const STOREY = 5;

export class Floors extends Plan {
  /** Стена комнаты: до STOREY — отделка с плинтусом и неоном, выше — панели. Проёмы, пересекающие границу, режутся сами. */
  room(along: Axis, at: number, from: number, to: number, y0: number, y1: number, mat: Mat, holes: readonly Hole[] = [], upper: Mat = 'hr:panel') {
    const cut = y0 + STOREY;
    const part = (m: Mat, a: number, b: number) => {
      const own = holes.map((h) => ({ frame: 'hr:white' as SurfaceMat, ...h, y0: Math.max(a, h.y0 ?? y0), y1: Math.min(b, h.y1 ?? y1) })).filter((h) => h.y1 - h.y0 > 0.01);
      this.wall(along, at, from, to, { mat: m, y0: a, y1: b, lo: -T, hi: T, holes: own });
    };
    if (y1 <= cut + 0.01) { part(mat, y0, y1); return; }
    part(mat, y0, cut); part(upper, cut, y1);
  }

  /** Пол со сквозными проёмами: прямоугольники holes остаются пустыми. */
  deck(base: Rect, y0: number, y1: number, inlays: Rect[] = [], holes: readonly (readonly [number, number, number, number])[] = []) {
    const from = this.boxes.length;
    this.slab(base, y0, y1, [...holes.map((h): Rect => ['clip', ...h]), ...inlays]);
    for (let i = this.boxes.length - 1; i >= from; i--) if (this.boxes[i].mat === 'clip') this.boxes.splice(i, 1);
  }

  /** Стеклянное ограждение: бортик, панели, белый поручень. Стекло бьётся, поручень остаётся. */
  guard(along: Axis, at: number, y: number, from: number, to: number, gaps: readonly (readonly [number, number])[] = []) {
    let a = from;
    for (const [g0, g1] of [...[...gaps].sort((p, q) => p[0] - q[0]), [to, to] as const]) {
      const b = Math.min(g0, to), n = Math.max(1, Math.round((b - a) / 3)), w = (b - a) / n;
      if (b - a > 0.3) {
        this.bar('hr:white', along, a, b, y, y + 0.14, at - 0.07, at + 0.07);
        this.bar('hr:pink', along, a, b, y + 0.94, y + 1.02, at - 0.06, at + 0.06);
        for (let i = 0; i < n; i++) this.bar('glass', along, a + i * w + 0.05, a + (i + 1) * w - 0.05, y + 0.14, y + 0.94, at - 0.02, at + 0.02);
        for (let i = 0; i <= n; i++) { const c = Math.min(b - 0.05, Math.max(a + 0.05, a + i * w)); this.bar('hr:white', along, c - 0.05, c + 0.05, y + 0.14, y + 0.94, at - 0.05, at + 0.05); }
      }
      a = g1;
    }
  }

  /** Марш с глухими ступенями и бортом. */
  flight(along: Axis, edge: number, dir: 1 | -1, lo: number, hi: number, y: number, to: number, sides: readonly ('lo' | 'hi')[]) {
    this.stairs(along, edge, dir, lo, hi, y, { to, mat: 'hr:white', solid: false });
    const n = Math.round((y - to) / 0.3);
    // Борт повторяет ступени; сверху белый поручень, как у ограждений.
    for (const s of sides) for (let i = 0; i < n - 1; i++) {
      const p = edge + dir * RUN * i, q = edge + dir * RUN * (i + 1), a = Math.min(p, q), b = Math.max(p, q), top = y - 0.3 * (i + 1), [l, h] = s === 'lo' ? [lo - 0.08, lo] : [hi, hi + 0.08];
      this.bar('hr:pink', along, a, b, Math.max(to, top - 0.4), top + 0.82, l, h); this.bar('hr:white', along, a, b, top + 0.82, top + 0.92, l - 0.03, h + 0.03);
    }
  }

  /** Ленты очереди: сквозь них стреляют, но перепрыгнуть нельзя. */
  ribbon(along: Axis, at: number, from: number, to: number) { this.bar('hr:ribbon', along, from, to, 0.93, 1.15, at - 0.025, at + 0.025); }

  /** Колонна с цоколем и капителью. */
  pillar(x: number, z: number, y0: number, y1: number, r = 0.45, mat: SurfaceMat = 'hr:white') {
    this.box(mat, x - r, y0 + 0.3, z - r, x + r, y1, z + r); this.box('hr:plum', x - r - 0.08, y0, z - r - 0.08, x + r + 0.08, y0 + 0.3, z + r + 0.08);
  }
}
