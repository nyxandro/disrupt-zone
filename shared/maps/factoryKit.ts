/** Чертёжные инструменты завода: стены с проёмами, плиты со вставками, лестницы, перила. Всё — осевые блоки. */
import type { MapBox, SurfaceMat } from './types';

export interface Hole {
  a: number; b: number; y0?: number; y1?: number;
  /** door — проём с рамой, gap — голый проём, glass — бьющиеся панели, window — небьющиеся с переплётом. */
  as: 'door' | 'gap' | 'glass' | 'window';
  panes?: number; frame?: SurfaceMat;
}
export interface WallOpt {
  /** Один материал или [сторона −оси, сторона +оси]: комнаты по разные стороны стены отделаны по-своему. */
  mat: SurfaceMat | readonly [SurfaceMat, SurfaceMat];
  y0?: number; y1: number; lo?: number; hi?: number; holes?: Hole[];
}
export type Rect = [mat: SurfaceMat, x0: number, z0: number, x1: number, z1: number];
type Axis = 'x' | 'z';

export const RISE = 0.3, RUN = 0.34, RAIL = 0.98;
const T = 0.15;
const round = (v: number) => Math.round(v * 1e4) / 1e4 + 0;

export class Plan {
  readonly boxes: MapBox[] = [];
  private k: 1 | -1 = 1;

  /** Выполняет чертёж дважды: как есть и повёрнутым на 180° вокруг центра арены. Отсюда равноценность сторон. */
  both(draw: (far: boolean) => void) {
    draw(false); this.k = -1;
    try { draw(true); } finally { this.k = 1; }
  }

  box(mat: SurfaceMat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const k = this.k, X0 = round(x0 * k), X1 = round(x1 * k), Z0 = round(z0 * k), Z1 = round(z1 * k);
    if (Math.abs(X1 - X0) < 1e-3 || y1 - y0 < 1e-3 || Math.abs(Z1 - Z0) < 1e-3) throw new Error(`FACTORY_BOX_EMPTY: у блока ${mat} нет объёма: ${[x0, y0, z0, x1, y1, z1].join(', ')}`);
    this.boxes.push({ mat, min: [Math.min(X0, X1), round(y0), Math.min(Z0, Z1)], max: [Math.max(X0, X1), round(y1), Math.max(Z0, Z1)] });
  }
  /** Срастить блоки одного материала, которые вместе дают ровный параллелепипед: рисунок в мировых метрах, шва не видно. */
  merge() {
    const list = this.boxes, solid = (m: SurfaceMat) => m !== 'glass' && m !== 'window';
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < list.length; i++) for (let j = list.length - 1; j > i; j--) {
        const a = list[i], b = list[j];
        if (a.mat !== b.mat || !solid(a.mat)) continue;
        const off = [0, 1, 2].filter((k) => a.min[k] !== b.min[k] || a.max[k] !== b.max[k]);
        if (off.length !== 1) continue;
        const k = off[0];
        if (a.max[k] !== b.min[k] && b.max[k] !== a.min[k]) continue;
        const min = [...a.min] as [number, number, number], max = [...a.max] as [number, number, number];
        min[k] = Math.min(a.min[k], b.min[k]); max[k] = Math.max(a.max[k], b.max[k]);
        list[i] = { mat: a.mat, min, max }; list.splice(j, 1); again = true;
      }
    }
  }
  /** Блок вдоль оси: a..b — вдоль, l..h — поперёк. */
  bar(mat: SurfaceMat, along: Axis, a: number, b: number, y0: number, y1: number, l: number, h: number) {
    if (along === 'x') this.box(mat, a, y0, l, b, y1, h); else this.box(mat, l, y0, a, h, y1, b);
  }

  /** Стена вдоль оси с проёмами. Рамы вровень со стеной: выступ цеплял бы бегущего вдоль неё. */
  wall(along: Axis, at: number, from: number, to: number, o: WallOpt) {
    const lo = at + (o.lo ?? -T), hi = at + (o.hi ?? T), mid = (lo + hi) / 2;
    let y0 = o.y0 ?? 0, y1 = o.y1;
    const put = (mat: WallOpt['mat'], a: number, b: number, h0: number, h1: number, l = lo, h = hi) => {
      if (b - a < 1e-3 || h1 - h0 < 1e-3) return;
      if (typeof mat === 'string') this.bar(mat, along, a, b, h0, h1, l, h);
      else if (mat[0] === mat[1]) this.bar(mat[0], along, a, b, h0, h1, l, h);
      else { this.bar(mat[0], along, a, b, h0, h1, l, mid); this.bar(mat[1], along, a, b, h0, h1, mid, h); }
    };
    const holes = (o.holes ?? []).map((h) => ({ ...h, y0: h.y0 ?? y0, y1: h.y1 ?? y1 })).sort((p, q) => p.a - q.a);
    // Над и под проёмами стена идёт сплошной полосой: простенки до потолка плодили бы блоки и дробили его грань.
    if (holes.length) {
      const top = Math.max(...holes.map((h) => h.y1)), low = Math.min(...holes.map((h) => h.y0));
      put(o.mat, from, to, top, y1); put(o.mat, from, to, y0, low);
      y0 = low; y1 = top;
    }
    let cur = from;
    for (const h of holes) {
      const h0 = h.y0, h1 = h.y1, frame = h.frame ?? 'steelBeam';
      if (h.a < cur - 1e-6 || h.b > to + 1e-6) throw new Error(`FACTORY_HOLE_BAD: проём ${h.a}…${h.b} не помещается в стену ${from}…${to}`);
      put(o.mat, cur, h.a, y0, y1);
      put(o.mat, h.a, h.b, y0, h0);
      put(o.mat, h.a, h.b, h1, y1);
      if (h.as === 'door') {
        const f = 0.12;
        put(frame, h.a, h.a + f, h0, h1); put(frame, h.b - f, h.b, h0, h1); put(frame, h.a + f, h.b - f, h1 - f, h1);
      } else if (h.as !== 'gap') {
        const n = h.panes ?? Math.max(1, Math.round((h.b - h.a) / 1.9)), m = 0.08, w = (h.b - h.a - m) / n, t = h.as === 'glass' ? 0.03 : 0.02;
        for (let i = 0; i <= n; i++) put(frame, h.a + i * w, h.a + i * w + m, h0, h1, mid - 0.06, mid + 0.06);
        for (let i = 0; i < n; i++) put(h.as, h.a + i * w + m, h.a + (i + 1) * w, h0, h1, mid - t, mid + t);
      }
      cur = h.b;
    }
    put(o.mat, cur, to, y0, y1);
  }

  /** Плита, у которой внутри другого материала вставки: разметка лежит вровень с полом, без ступенек под ногами. */
  slab(base: Rect, y0: number, y1: number, inlays: Rect[] = []) {
    const [mat, x0, z0, x1, z1] = base;
    const cuts = (lo: number, hi: number, k: 1 | 2) => [...new Set([lo, hi, ...inlays.flatMap((r) => [r[k], r[k + 2] as number])])].filter((v) => v >= lo && v <= hi).sort((a, b) => a - b);
    const xs = cuts(x0, x1, 1), zs = cuts(z0, z1, 2);
    const at = (i: number, j: number) => {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
      return inlays.find((r) => cx > r[1] && cx < r[3] && cz > r[2] && cz < r[4])?.[0] ?? mat;
    };
    // Жадно растим прямоугольники одного материала сначала вдоль X, потом вдоль Z: блоков выходит в разы меньше.
    const nx = xs.length - 1, nz = zs.length - 1, done = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (done[i + j * nx]) continue;
      const m = at(i, j);
      const free = (a: number, b: number) => !done[a + b * nx] && at(a, b) === m;
      let i1 = i + 1; while (i1 < nx && free(i1, j)) i1++;
      let j1 = j + 1;
      grow: while (j1 < nz) { for (let a = i; a < i1; a++) if (!free(a, j1)) break grow; j1++; }
      for (let b = j; b < j1; b++) for (let a = i; a < i1; a++) done[a + b * nx] = 1;
      this.box(m, xs[i], y0, zs[j], xs[i1], y1, zs[j1]);
    }
  }

  /**
   * Лестница от площадки высотой y вниз. edge — кромка площадки, dir — куда спускаемся, lo..hi — ширина марша.
   * Ступени висят плитами: под маршем видно и можно спрятаться. rails — с каких сторон борт.
   */
  stairs(along: Axis, edge: number, dir: 1 | -1, lo: number, hi: number, y: number, o: { to?: number; rise?: number; rails?: readonly ('lo' | 'hi')[]; mat?: SurfaceMat; solid?: boolean } = {}) {
    const rise = o.rise ?? RISE, floor = o.to ?? 0, n = Math.round((y - floor) / rise);
    const span = (i: number, j: number) => { const p = edge + dir * RUN * i, q = edge + dir * RUN * j; return [Math.min(p, q), Math.max(p, q)] as const; };
    for (let i = 0; i < n - 1; i++) {
      const top = y - rise * (i + 1), [a, b] = span(i, i + 1);
      this.bar(o.mat ?? 'grate', along, a, b, o.solid ? floor : top - rise, top, lo, hi);
    }
    // Борт ступенчатый, один блок на две ступени; низом он закрывает торцы плит.
    for (const side of o.rails ?? []) for (let i = 0; i < n - 1; i += 2) {
      const j = Math.min(n - 1, i + 2), [a, b] = span(i, j);
      const [l, h] = side === 'lo' ? [lo - 0.06, lo] : [hi, hi + 0.06];
      this.bar('steelBeam', along, a, b, Math.max(floor, y - rise * (j + 1)), y - rise * (i + 1) + RAIL - 0.1, l, h);
    }
  }

  /**
   * Перила по кромке настила. out — с какой стороны пустота: стойки висят снаружи и не цепляют бегущего.
   * bars — трубы, сквозь которые стреляют; panel — глухой щит-укрытие; glass — бьющееся стекло.
   */
  rail(along: Axis, at: number, out: 1 | -1, y: number, from: number, parts: readonly (readonly [kind: 'bars' | 'panel' | 'glass', to: number])[]) {
    const [l, h] = out > 0 ? [at - 0.06, at] : [at, at + 0.06], [pl, ph] = out > 0 ? [at, at + 0.07] : [at - 0.07, at];
    let a = from, shared = false;
    for (const [kind, b] of parts) {
      if (b - a < 0.05) throw new Error(`FACTORY_RAIL_BAD: пролёт перил ${a}…${b} пуст`);
      const solid = kind === 'panel';
      this.bar(solid ? 'corrugated' : 'hazard', along, a, b, y, y + (solid ? RAIL : 0.14), l, h);
      if (kind === 'bars') for (const v of [0.5, RAIL - 0.07]) this.bar('steelBeam', along, a, b, y + v, y + v + 0.07, l, h);
      if (kind === 'glass') this.bar('glass', along, a + 0.02, b - 0.02, y + 0.14, y + RAIL, l + 0.01, h - 0.01);
      // Соседние пролёты делят одну стойку на стыке.
      const n = Math.max(1, Math.round((b - a) / 4)), step = (b - a - 0.08) / n;
      if (!solid) for (let i = shared ? 1 : 0; i <= n; i++) this.bar('steelBeam', along, a + i * step, a + i * step + 0.08, y - 0.2, y + RAIL, pl, ph);
      shared = !solid; a = b;
    }
  }
}
