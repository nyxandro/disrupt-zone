/**
 * Сборка города из плана: улицы (прямоугольники с высотой пола) вырезаются из кварталов (прямоугольники с высотой стен).
 * Всё режется по общей сетке, поэтому блоки не пересекаются, а под ступенями и у стен не остаётся ям.
 */
import type { MapBox, SurfaceMat } from './types';

interface Rect { x0: number; z0: number; x1: number; z1: number }
interface Street extends Rect { y: number; mat: SurfaceMat; ceil?: number; lining?: SurfaceMat }
/** foot — отделка низа стены до высоты footY. */
interface House extends Rect { h: number; mat: SurfaceMat; foot?: SurfaceMat; footY?: number }

/** Низ всех блоков: глубже самой низкой улицы. */
const BASE = -2.4;
/** Крыши накрыты невидимой крышкой: по домам не бегают ни игроки, ни боты. */
const LID = 4.45, SKY = 12.9;
/** Карниз по верху домов. */
const CORNICE = 0.32, OVER = 0.14;
/** Толщина отделки потолка в проёмах и тоннелях. */
const LINING = 0.18;

const mm = (v: number) => Math.round(v * 1000) / 1000;
const rect = (x0: number, z0: number, x1: number, z1: number): Rect => ({ x0: mm(Math.min(x0, x1)), z0: mm(Math.min(z0, z1)), x1: mm(Math.max(x0, x1)), z1: mm(Math.max(z0, z1)) });

export class DustPlan {
  readonly boxes: MapBox[] = [];
  private readonly streets: Street[] = [];
  private readonly houses: House[] = [];

  /** Улица или комната. Поздняя перекрывает раннюю. С ceil над ней остаётся дом. */
  street(x0: number, z0: number, x1: number, z1: number, y: number, mat: SurfaceMat, ceil?: number, lining?: SurfaceMat) {
    this.streets.push({ ...rect(x0, z0, x1, z1), y: mm(y), mat, ceil, lining });
  }
  /** Пандус тонкими плитами: от a до b вдоль оси, высота меняется от ya к yb; крайние плиты не повторяют площадки. */
  ramp(along: 'x' | 'z', a: number, b: number, lo: number, hi: number, ya: number, yb: number, mat: SurfaceMat, plate = 0.15, ceil?: number, lining?: SurfaceMat) {
    const n = Math.round(Math.abs(yb - ya) / plate) - 1, run = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const p = a + run * i, q = p + run, y = ya + ((yb - ya) * (i + 1)) / (n + 1);
      if (along === 'x') this.street(p, lo, q, hi, y, mat, ceil, lining); else this.street(lo, p, hi, q, y, mat, ceil, lining);
    }
  }
  /** Квартал. Поздний перекрывает ранний. */
  house(x0: number, z0: number, x1: number, z1: number, h: number, mat: SurfaceMat, foot?: SurfaceMat, footY?: number) {
    this.houses.push({ ...rect(x0, z0, x1, z1), h, mat, foot, footY });
  }
  /** Отдельный блок: колонна, створка, парапет. */
  box(mat: SurfaceMat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const r = rect(x0, z0, x1, z1);
    this.boxes.push({ mat, min: [r.x0, mm(y0), r.z0], max: [r.x1, mm(y1), r.z1] });
  }
  /** Арка поперёк прохода: перемычка от y до top и скруглённые уступами углы. Залезть сверху нельзя. */
  arch(x0: number, z0: number, x1: number, z1: number, y: number, top: number, mat: SurfaceMat, band: SurfaceMat = 'stoneTrim') {
    this.box(mat, x0, y, z0, x1, top - 0.22, z1); this.box(band, x0, top - 0.22, z0, x1, top, z1);
    this.box('clip', x0, top, z0, x1, SKY, z1);
    this.corbels(x0, z0, x1, z1, y, mat);
  }
  /** Уступы под перемычкой: проём читается аркой. */
  corbels(x0: number, z0: number, x1: number, z1: number, y: number, mat: SurfaceMat) {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (const [w, a, b] of [[0.62, 0, 0.16], [0.36, 0.16, 0.36], [0.16, 0.36, 0.66]] as const) {
      if (alongX) { this.box(mat, x0, y - b, z0, x0 + w, y - a, z1); this.box(mat, x1 - w, y - b, z0, x1, y - a, z1); }
      else { this.box(mat, x0, y - b, z0, x1, y - a, z0 + w); this.box(mat, x0, y - b, z1 - w, x1, y - a, z1); }
    }
  }

  build(): MapBox[] {
    const { streets, houses } = this;
    const cuts = (a: 'x0' | 'z0', b: 'x1' | 'z1') => [...new Set([...streets, ...houses].flatMap((r) => [r[a], r[b]]))].sort((p, q) => p - q);
    const xs = cuts('x0', 'x1'), zs = cuts('z0', 'z1'), nx = xs.length - 1, nz = zs.length - 1;
    const last = <T extends Rect>(list: T[], x: number, z: number) => { for (let i = list.length - 1; i >= 0; i--) { const r = list[i]!; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r; } return undefined; };
    const st: (Street | undefined)[] = [], ho: (House | undefined)[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = (xs[i]! + xs[i + 1]!) / 2, z = (zs[j]! + zs[j + 1]!) / 2, s = last(streets, x, z), h = last(houses, x, z);
      if (!s && !h || s?.ceil !== undefined && !h) throw new Error(`DUST_PLAN_HOLE: в точке ${x.toFixed(2)}, ${z.toFixed(2)} нет ни улицы, ни дома`);
      st.push(s); ho.push(h);
    }
    /** Склейка одинаковых клеток в прямоугольники: сначала в ту сторону, где кусок выходит больше. */
    const merge = (key: (c: number) => string | null, out: (c: number, r: Rect) => void) => {
      const done = new Uint8Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const c = i + j * nx, k = key(c);
        if (done[c] || k === null) continue;
        const ok = (a: number, b: number) => a < nx && b < nz && !done[a + b * nx] && key(a + b * nx) === k;
        const row = (a0: number, a1: number, b: number) => { for (let a = a0; a <= a1; a++) if (!ok(a, b)) return false; return true; };
        const col = (a: number, b0: number, b1: number) => { for (let b = b0; b <= b1; b++) if (!ok(a, b)) return false; return true; };
        let i1 = i, j1 = j, i2 = i, j2 = j;
        while (ok(i1 + 1, j)) i1++; while (row(i, i1, j1 + 1)) j1++;
        while (ok(i, j2 + 1)) j2++; while (col(i2 + 1, j, j2)) i2++;
        const area = (a: number, b: number) => (xs[a + 1]! - xs[i]!) * (zs[b + 1]! - zs[j]!);
        const [ie, je] = area(i1, j1) >= area(i2, j2) ? [i1, j1] : [i2, j2];
        for (let b = j; b <= je; b++) for (let a = i; a <= ie; a++) done[a + b * nx] = 1;
        out(c, { x0: xs[i]!, z0: zs[j]!, x1: xs[ie + 1]!, z1: zs[je + 1]! });
      }
    };
    const put = (mat: SurfaceMat, r: Rect, y0: number, y1: number) => this.box(mat, r.x0, y0, r.z0, r.x1, y1, r.z1);

    merge((c) => (st[c] ? `${st[c]!.mat}|${st[c]!.y}` : null), (c, r) => put(st[c]!.mat, r, BASE, st[c]!.y));
    const roofed = (c: number) => st[c]?.ceil !== undefined;
    merge((c) => (roofed(c) ? `${st[c]!.ceil}|${st[c]!.lining}|${houses.indexOf(ho[c]!)}` : null), (c, r) => {
      const { ceil, lining } = st[c]!, h = ho[c]!; let y = ceil!;
      if (lining) { put(lining, r, y, y + LINING); y += LINING; }
      put(h.mat, r, y, h.h);
    });
    merge((c) => (st[c] ? null : `${houses.indexOf(ho[c]!)}`), (c, r) => {
      const h = ho[c]!; let y = BASE;
      if (h.foot && h.footY !== undefined) { put(h.foot, r, BASE, h.footY); y = h.footY; }
      put(h.mat, r, y, h.h);
    });
    merge((c) => (!st[c] || roofed(c) ? '' : null), (_, r) => this.box('clip', r.x0, LID, r.z0, r.x1, SKY, r.z1));
    // Невидимый потолок над всем городом: иначе ракетой под ноги вылетают выше крыш и ходят по крышкам.
    this.box('clip', xs[0]! - 1, SKY, zs[0]! - 1, xs[nx]! + 1, SKY + 1.2, zs[nz]! + 1);

    /** Карниз и невидимая стенка над ним: на выступ в ладонь шириной нельзя встать. */
    const cornice = (x0: number, z0: number, x1: number, z1: number, h: number) => { this.box('stoneTrim', x0, h - CORNICE, z0, x1, h, z1); this.box('clip', x0, h, z0, x1, SKY, z1); };
    // Карнизы: вдоль каждой границы дома с открытой улицей. Во внутренних углах уступают соседу, на внешних смыкаются.
    const open = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && st[i + j * nx] !== undefined && !roofed(i + j * nx);
    const wall = (i: number, j: number) => (i >= 0 && j >= 0 && i < nx && j < nz && !open(i, j) ? ho[i + j * nx] : undefined);
    for (const side of [1, -1]) {
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz;) {
        const h = open(i, j) ? wall(i + side, j) : undefined;
        if (!h) { j++; continue; }
        const j0 = j; while (j < nz && open(i, j) && wall(i + side, j) === h) j++;
        const x = side > 0 ? xs[i + 1]! : xs[i]!;
        cornice(x - side * OVER, zs[j0]!, x, zs[j]!, h.h);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx;) {
        const h = open(i, j) ? wall(i, j + side) : undefined;
        if (!h) { i++; continue; }
        const i0 = i; while (i < nx && open(i, j) && wall(i, j + side) === h) i++;
        const z = side > 0 ? zs[j + 1]! : zs[j]!;
        const end = (inner: number, outer: number, sign: number) => {
          if (wall(outer, j)) return -OVER * sign;
          return open(outer, j) && !wall(outer, j + side) ? OVER * sign : 0;
        };
        const a = xs[i0]! + end(i0, i0 - 1, -1), b = xs[i]! + end(i - 1, i, 1);
        if (b - a > 0.02) cornice(a, z - side * OVER, b, z, h.h);
      }
    }
    return this.boxes;
  }
}
