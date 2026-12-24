/** Чертёжник леса: острова из эллипсов, нарезанные кубиками, — мир «недорисован», и по краям это видно. Всё — осевые блоки. */
import type { MapBox, SurfaceMat } from '../../../maps/types';

/** Пятно земли: центр и полуоси. */
export type Blob = readonly [cx: number, cz: number, rx: number, rz: number];
export interface IsleOpt {
  y: number; blobs: readonly Blob[]; cut?: readonly Blob[]; seed?: number;
  /** Чем покрыта клетка; по умолчанию трава. */
  paint?: (x: number, z: number) => SurfaceMat;
  /** Насколько рваный край, 0..1. */
  rough?: number;
  /** Толщина слоёв сверху вниз и на сколько метров каждый уже верхнего. */
  layers?: readonly (readonly [depth: number, inset: number])[];
}
const LAYERS = [[1, 0], [2.2, 1.1], [2.6, 3], [2.4, 5.4]] as const;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4 + 0;

/** Во сколько раз край острова в эту сторону дальше полуоси: край дышит, чтобы остров не выглядел циркульным. */
export const ragged = (a: number, seed: number, rough: number): number => 1 + rough * (0.055 * Math.sin(a * 3 + seed) + 0.045 * Math.sin(a * 5 + seed * 2.3) + 0.03 * Math.sin(a * 9 + seed * 4.1));
/** Внутри ли точка. */
function inside(b: Blob, x: number, z: number, inset: number, seed: number, rough: number): boolean {
  const rx = b[2] - inset, rz = b[3] - inset;
  if (rx < 0.8 || rz < 0.8) return false;
  const dx = (x - b[0]) / rx, dz = (z - b[1]) / rz, k = ragged(Math.atan2(dz, dx), seed, rough);
  return dx * dx + dz * dz < k * k;
}

export class Plan {
  readonly boxes: MapBox[] = [];

  box(mat: SurfaceMat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) throw new Error(`SLOP_BOX_EMPTY: у блока ${mat} нет объёма: ${[x0, y0, z0, x1, y1, z1].join(', ')}`);
    this.boxes.push({ mat, min: [r4(x0), r4(y0), r4(z0)], max: [r4(x1), r4(y1), r4(z1)] });
  }
  /** Невидимая стена. */
  clip(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { this.box('clip', x0, y0, z0, x1, y1, z1); }

  /** Парящий остров: верх травяной, ниже — слои земли, сходящиеся клином. */
  isle(o: IsleOpt): void {
    const seed = o.seed ?? 1, rough = o.rough ?? 1, paint = o.paint ?? (() => 'slop:moss' as SurfaceMat);
    let top = o.y;
    (o.layers ?? LAYERS).forEach(([depth, inset], n) => {
      const step = n === 0 ? 1 : 2;
      this.raster(o.blobs, step, top - depth, top, (x, z) => {
        if (!o.blobs.some((b) => inside(b, x, z, inset, seed, rough)) || o.cut?.some((b) => inside(b, x, z, -inset * 0.35, seed + 5, rough * 0.6))) return null;
        return n === 0 ? paint(x, z) : 'slop:soil';
      });
      top -= depth;
    });
  }

  /** Клетки → как можно меньше прямоугольников одного материала. */
  raster(area: readonly Blob[], step: number, y0: number, y1: number, at: (x: number, z: number) => SurfaceMat | null): void {
    const x0 = Math.floor(Math.min(...area.map((b) => b[0] - b[2])) / step - 1) * step, z0 = Math.floor(Math.min(...area.map((b) => b[1] - b[3])) / step - 1) * step;
    const nx = Math.ceil((Math.max(...area.map((b) => b[0] + b[2])) - x0) / step) + 1, nz = Math.ceil((Math.max(...area.map((b) => b[1] + b[3])) - z0) / step) + 1;
    const cell: (SurfaceMat | null)[] = [], done = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) cell.push(at(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const m = cell[i + j * nx];
      if (!m || done[i + j * nx]) continue;
      const free = (a: number, b: number) => a < nx && b < nz && !done[a + b * nx] && cell[a + b * nx] === m;
      // Из двух вариантов — сперва вдоль X или сперва вдоль Z — берём больший прямоугольник.
      const grow = (first: 'x' | 'z') => {
        let i1 = i + 1, j1 = j + 1;
        const row = (b: number) => { for (let a = i; a < i1; a++) if (!free(a, b)) return false; return true; }, col = (a: number) => { for (let b = j; b < j1; b++) if (!free(a, b)) return false; return true; };
        if (first === 'x') { while (free(i1, j)) i1++; while (row(j1)) j1++; } else { while (free(i, j1)) j1++; while (col(i1)) i1++; }
        return [i1, j1] as const;
      };
      const a = grow('x'), b = grow('z'), [i1, j1] = (a[0] - i) * (a[1] - j) >= (b[0] - i) * (b[1] - j) ? a : b;
      for (let q = j; q < j1; q++) for (let p = i; p < i1; p++) done[p + q * nx] = 1;
      this.box(m, x0 + i * step, y0, z0 + j * step, x0 + i1 * step, y1, z0 + j1 * step);
    }
  }
}

/** Расстояние от точки до ломаной: по нему ложатся тропинки. */
export function toPath(x: number, z: number, path: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
