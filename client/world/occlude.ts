/**
 * Те же блоки, что у World, но разложенные для сотен тысяч лучей запекания света: трёхмерная сетка в плоских массивах,
 * без стёкол и поиска по таблице. Ответ совпадает с World.ray по целому миру, а счёт вдвое-втрое быстрее.
 */
import type { World } from '../../shared/sim/world';

/** Преграды, вынутые из мира: простые массивы, их можно отдать в фоновый поток. b — по шесть чисел на блок, ids — номера блоков в World. */
export interface Solids { b: Float64Array; ids: Int32Array }
export function solidsOf(world: World): Solids {
  const ids: number[] = [];
  for (let i = 0; i < world.count; i++) if (!world.clip[i] && world.solid(i) && world.glassOf[i] < 0) ids.push(i);
  const b = new Float64Array(ids.length * 6);
  ids.forEach((id, i) => b.set(world.b.subarray(id * 6, id * 6 + 6), i * 6));
  return { b, ids: Int32Array.from(ids) };
}

/** Сторона клетки по горизонтали и по высоте, м. Мельче — короче списки, но больше шагов луча. */
const CELL = 2, TALL = 1.6;
/** Запас сетки вокруг крайних блоков, м. */
const EDGE = 1;

export class Occluders {
  /** Расстояние до ближайшей преграды и номер блока World; −1 — ничего. */
  t = 0;
  box = -1;
  private readonly b: Float64Array;
  private readonly ids: Int32Array;
  private readonly start: Int32Array;
  private readonly items: Int32Array;
  private readonly mark: Uint32Array;
  private readonly nx: number;
  private readonly ny: number;
  private readonly nz: number;
  private readonly x0: number;
  private readonly y0: number;
  private readonly z0: number;
  private stamp = 0;

  constructor({ b, ids }: Solids) {
    const n = ids.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[i * 6 + a]); hi[a] = Math.max(hi[a], b[i * 6 + 3 + a]); }
    this.b = b; this.ids = ids; this.mark = new Uint32Array(n);
    this.x0 = lo[0] - EDGE; this.y0 = lo[1] - EDGE; this.z0 = lo[2] - EDGE;
    const nx = (this.nx = Math.ceil((hi[0] + EDGE - this.x0) / CELL)), ny = (this.ny = Math.ceil((hi[1] + EDGE - this.y0) / TALL)), nz = (this.nz = Math.ceil((hi[2] + EDGE - this.z0) / CELL));
    const count = new Int32Array(nx * ny * nz + 1), each = (i: number, f: (cell: number) => void) => {
      const o = i * 6, X0 = Math.floor((b[o] - this.x0) / CELL), X1 = Math.floor((b[o + 3] - this.x0) / CELL), Y0 = Math.floor((b[o + 1] - this.y0) / TALL), Y1 = Math.floor((b[o + 4] - this.y0) / TALL), Z0 = Math.floor((b[o + 2] - this.z0) / CELL), Z1 = Math.floor((b[o + 5] - this.z0) / CELL);
      for (let y = Y0; y <= Y1; y++) for (let z = Z0; z <= Z1; z++) for (let x = X0; x <= X1; x++) f(x + (z + y * nz) * nx);
    };
    for (let i = 0; i < n; i++) each(i, (c) => { count[c + 1]++; });
    for (let c = 1; c < count.length; c++) count[c] += count[c - 1];
    this.start = count;
    const fill = count.slice(), items = (this.items = new Int32Array(count[count.length - 1]));
    for (let i = 0; i < n; i++) each(i, (c) => { items[fill[c]++] = i; });
  }

  /** Встретит ли луч преграду ближе max; что и где — в box и t. Направление единичное. */
  hit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): boolean {
    const { b, start, items, mark, nx, ny, nz } = this, stamp = ++this.stamp;
    // Нулевая ось: огромная, но конечная обратная величина не даёт NaN в проверке граней.
    const ix = dx === 0 ? 1e30 : 1 / dx, iy = dy === 0 ? 1e30 : 1 / dy, iz = dz === 0 ? 1e30 : 1 / dz;
    let cx = Math.floor((ox - this.x0) / CELL), cy = Math.floor((oy - this.y0) / TALL), cz = Math.floor((oz - this.z0) / CELL);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tx = dx === 0 ? Infinity : ((cx + (dx > 0 ? 1 : 0)) * CELL + this.x0 - ox) * ix;
    let ty = dy === 0 ? Infinity : ((cy + (dy > 0 ? 1 : 0)) * TALL + this.y0 - oy) * iy;
    let tz = dz === 0 ? Infinity : ((cz + (dz > 0 ? 1 : 0)) * CELL + this.z0 - oz) * iz;
    const wx = dx === 0 ? Infinity : CELL * Math.abs(ix), wy = dy === 0 ? Infinity : TALL * Math.abs(iy), wz = dz === 0 ? Infinity : CELL * Math.abs(iz);
    let best = max, found = -1, entered = 0;
    while (entered <= best) {
      if (cx >= 0 && cy >= 0 && cz >= 0 && cx < nx && cy < ny && cz < nz) {
        const c = cx + (cz + cy * nz) * nx;
        for (let k = start[c], end = start[c + 1]; k < end; k++) {
          const i = items[k];
          if (mark[i] === stamp) continue;
          mark[i] = stamp;
          const o = i * 6;
          let t0 = (b[o] - ox) * ix, t1 = (b[o + 3] - ox) * ix, a = (b[o + 1] - oy) * iy, e = (b[o + 4] - oy) * iy;
          if (t0 > t1) { const s = t0; t0 = t1; t1 = s; }
          if (a > e) { const s = a; a = e; e = s; }
          if (a > t0) t0 = a; if (e < t1) t1 = e;
          if (t0 > t1) continue;
          a = (b[o + 2] - oz) * iz; e = (b[o + 5] - oz) * iz;
          if (a > e) { const s = a; a = e; e = s; }
          if (a > t0) t0 = a; if (e < t1) t1 = e;
          if (t0 > t1 || t0 < 0 || t0 >= best) continue;
          best = t0; found = i;
        }
      } else if ((cx < 0 && sx < 0) || (cx >= nx && sx > 0) || (cy < 0 && sy < 0) || (cy >= ny && sy > 0) || (cz < 0 && sz < 0) || (cz >= nz && sz > 0)) break;
      if (tx < ty) { if (tx < tz) { entered = tx; tx += wx; cx += sx; } else { entered = tz; tz += wz; cz += sz; } }
      else if (ty < tz) { entered = ty; ty += wy; cy += sy; } else { entered = tz; tz += wz; cz += sz; }
    }
    if (found < 0) { this.box = -1; return false; }
    this.t = best; this.box = this.ids[found];
    return true;
  }
}
