/** Чертёжные инструменты казино-банка: стены в ярусы, балюстрады, широкие марши, колонны, круглая чаша из прямых блоков. */
import { Plan, RUN, type Hole, type Rect } from '../../../maps/factoryKit';
import type { SurfaceMat } from '../../../maps/types';

type Axis = 'x' | 'z';
type Mat = SurfaceMat | readonly [SurfaceMat, SurfaceMat];
export type Area = readonly [x0: number, z0: number, x1: number, z1: number];
/** Полутолщина стен. */
export const T = 0.2;
/** Высота яруса, на которую нарисованы стены. */
export const STOREY = 5;

/** Перила для украшений: сами столбики рисует клиент, в столкновениях — цоколь, поручень и невидимый щит. */
export interface Fence { along: Axis; at: number; from: number; to: number; y: number }

export class Palace extends Plan {
  readonly fences: Fence[] = [];

  /** Стена зала: ярусы сменяют отделку через STOREY от base. Проёмы, пересекающие границу яруса, режутся сами. */
  hall(along: Axis, at: number, from: number, to: number, y0: number, y1: number, base: number, mats: readonly Mat[], holes: readonly Hole[] = []) {
    for (let k = 0, a = y0; a < y1 - 0.01; k++) {
      const b = Math.min(y1, k < mats.length - 1 ? base + STOREY * (k + 1) : y1);
      if (b - a < 0.01) continue;
      const own = holes.map((h) => ({ frame: 'vc:gold' as SurfaceMat, ...h, y0: Math.max(a, h.y0 ?? y0), y1: Math.min(b, h.y1 ?? y1) })).filter((h) => h.y1 - h.y0 > 0.01);
      this.wall(along, at, from, to, { mat: mats[Math.min(k, mats.length - 1)], y0: a, y1: b, lo: -T, hi: T, holes: own });
      a = b;
    }
  }

  /** Пол со сквозными проёмами. */
  deck(base: Rect, y0: number, y1: number, inlays: Rect[] = [], holes: readonly Area[] = []) {
    const from = this.boxes.length;
    this.slab(base, y0, y1, [...holes.map((h): Rect => ['clip', ...h]), ...inlays]);
    for (let i = this.boxes.length - 1; i >= from; i--) if (this.boxes[i].mat === 'clip') this.boxes.splice(i, 1);
  }

  /** Балюстрада: мраморный цоколь, золотой поручень, между ними не пролезть. */
  fence(along: Axis, at: number, y: number, from: number, to: number) {
    this.bar('vc:cream', along, from, to, y, y + 0.16, at - 0.13, at + 0.13);
    this.bar('vc:gold', along, from, to, y + 0.94, y + 1.06, at - 0.12, at + 0.12);
    this.bar('clip', along, from, to, y + 0.16, y + 0.94, at - 0.05, at + 0.05);
    this.fences.push({ along, at, from, to, y });
  }

  /** Марш с глухими ступенями; mats — отделка полосами поперёк: [от, до, материал]. */
  flight(along: Axis, edge: number, dir: 1 | -1, y: number, to: number, strips: readonly (readonly [number, number, SurfaceMat])[], rise: number, deep?: number) {
    const n = Math.round((y - to) / rise);
    if (Math.abs(n * rise - (y - to)) > 1e-6) throw new Error(`VC_STAIRS_BAD: подъём ${y - to} м не делится на ступени по ${rise} м`);
    for (let i = 0; i < n - 1; i++) {
      const p = edge + dir * RUN * i, q = edge + dir * RUN * (i + 1), top = y - rise * (i + 1);
      for (const [lo, hi, m] of strips) this.bar(m, along, Math.min(p, q), Math.max(p, q), deep ?? to, top, lo, hi);
    }
    return edge + dir * RUN * (n - 1);
  }
  /** Наклонный борт марша ступеньками: не упасть вбок. */
  banister(along: Axis, edge: number, dir: 1 | -1, y: number, to: number, at: number, rise: number) {
    const n = Math.round((y - to) / rise), k = 3;
    for (let i = 0; i < n - 1; i += k) {
      const j = Math.min(n - 1, i + k), p = edge + dir * RUN * i, q = edge + dir * RUN * j;
      this.bar('vc:gold', along, Math.min(p, q), Math.max(p, q), Math.max(to, y - rise * (j + 1)), y - rise * (i + 1) + 0.9, at - 0.1, at + 0.1);
    }
  }

  /** Колонна: база, ствол, капитель. */
  column(x: number, z: number, y0: number, y1: number, r: number, shaft: SurfaceMat = 'vc:flute', foot: SurfaceMat = 'vc:green') {
    this.box(foot, x - r - 0.16, y0, z - r - 0.16, x + r + 0.16, y0 + 0.5, z + r + 0.16);
    this.box(shaft, x - r, y0 + 0.5, z - r, x + r, y1 - 0.45, z + r);
    this.box('vc:gold', x - r - 0.16, y1 - 0.45, z - r - 0.16, x + r + 0.16, y1, z + r + 0.16);
  }

  /**
   * Всё вокруг круглой чаши внутри прямоугольника area: полосы по step метров, внутренний край каждой не заходит внутрь радиуса.
   * height — материал и верх для середины полоски; null — оставить пустой (проход, ступени, ниша).
   */
  bowl(cx: number, cz: number, r: number, area: Area, step: number, cuts: readonly number[], at: (x: number, z: number) => readonly [SurfaceMat, number] | null, low: number) {
    const [x0, z0, x1, z1] = area;
    for (let z = z0; z < z1 - 1e-6; z += step) {
      const b = Math.min(z1, z + step), d0 = Math.abs(z - cz), d1 = Math.abs(b - cz), near = z < cz && b > cz ? 0 : Math.min(d0, d1), half = near < r ? Math.sqrt(r * r - near * near) : 0;
      const spans: [number, number][] = half > 0 ? [[x0, cx - half], [cx + half, x1]] : [[x0, x1]];
      for (const [a, c] of spans) {
        const xs = [a, ...cuts.filter((v) => v > a + 1e-3 && v < c - 1e-3), c];
        for (let i = 0; i + 1 < xs.length; i++) {
          const m = at((xs[i] + xs[i + 1]) / 2, (z + b) / 2);
          if (m && xs[i + 1] - xs[i] > 1e-2) this.box(m[0], xs[i], low, z, xs[i + 1], m[1], b);
        }
      }
    }
  }
}

export const door = (a: number, b: number, y0: number, h: number): Hole => ({ a, b, y0, y1: y0 + h, as: 'door', frame: 'vc:gold' });
export const gap = (a: number, b: number, y0: number, y1: number): Hole => ({ a, b, y0, y1, as: 'gap' });
export const view = (a: number, b: number, y0: number, y1: number, panes?: number): Hole => ({ a, b, y0, y1, as: 'window', panes });
