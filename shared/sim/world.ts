import { PLAYER } from '../config';
import { PROPS, type PropDef } from '../props';
import type { MapDef } from '../maps/types';

export interface RayHit { t: number; nx: number; ny: number; nz: number; box: number }

const CELL = 2;
const EPS = 1e-4;

/**
 * Неподвижный мир из осевых блоков. Один и тот же код у сервера и клиента,
 * поэтому предсказание движения совпадает с сервером до ошибки округления.
 */
export class World {
  readonly map: MapDef;
  /** Подряд по шесть чисел: minX,minY,minZ,maxX,maxY,maxZ. */
  readonly b: Float64Array;
  readonly count: number;
  /** Номер стекла для блока или -1. */
  readonly glassOf: Int16Array;
  /** Блоки, которые держат только игроков: пули их не замечают. */
  readonly clip: Uint8Array;
  readonly glassBoxes: number[] = [];
  readonly broken = new Set<number>();

  private readonly cells = new Map<number, number[]>();
  private readonly mark: Uint32Array;
  private stamp = 0;
  private readonly found: number[] = [];

  constructor(map: MapDef) {
    this.map = map;
    const flat: number[] = [];
    const glass: number[] = [];
    const clip: number[] = [];
    const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, g: number, c: number) => {
      flat.push(x0, y0, z0, x1, y1, z1); glass.push(g); clip.push(c);
    };
    for (const box of map.boxes) {
      let g = -1;
      if (box.mat === 'glass') { g = this.glassBoxes.length; this.glassBoxes.push(glass.length); }
      add(box.min[0], box.min[1], box.min[2], box.max[0], box.max[1], box.max[2], g, box.mat === 'clip' ? 1 : 0);
    }
    for (const pl of map.props) {
      const def: PropDef = PROPS[pl.kind];
      if (!def.solid) continue;
      const [w, h, d] = def.size;
      const local = def.boxes ?? [[-w / 2, 0, -d / 2, w / 2, h, d / 2] as const];
      for (const l of local) {
        const r = rotateBox(l, pl.rot ?? 0);
        add(pl.x + r[0], pl.y + l[1], pl.z + r[1], pl.x + r[2], pl.y + l[4], pl.z + r[3], -1, 0);
      }
    }
    this.b = Float64Array.from(flat);
    this.count = glass.length;
    this.glassOf = Int16Array.from(glass);
    this.clip = Uint8Array.from(clip);
    this.mark = new Uint32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      const o = i * 6;
      for (let cx = Math.floor(this.b[o] / CELL); cx <= Math.floor(this.b[o + 3] / CELL); cx++) {
        for (let cz = Math.floor(this.b[o + 2] / CELL); cz <= Math.floor(this.b[o + 5] / CELL); cz++) {
          const k = cellKey(cx, cz);
          const list = this.cells.get(k);
          if (list) list.push(i); else this.cells.set(k, [i]);
        }
      }
    }
  }

  solid(i: number): boolean {
    const g = this.glassOf[i];
    return g < 0 || !this.broken.has(g);
  }

  /** Блоки рядом с прямоугольником. Массив переиспользуется: читать сразу. */
  near(x0: number, z0: number, x1: number, z1: number): number[] {
    this.found.length = 0;
    this.stamp++;
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) {
      for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
        const list = this.cells.get(cellKey(cx, cz));
        if (!list) continue;
        for (const i of list) {
          if (this.mark[i] === this.stamp) continue;
          this.mark[i] = this.stamp;
          if (this.solid(i)) this.found.push(i);
        }
      }
    }
    return this.found;
  }

  /** Свободен ли объём стоящего/сидящего игрока с ногами в точке. */
  free(x: number, y: number, z: number, height: number, half: number = PLAYER.half): boolean {
    const b = this.b;
    for (const i of this.near(x - half, z - half, x + half, z + half)) {
      const o = i * 6;
      if (x + half > b[o] + EPS && x - half < b[o + 3] - EPS && y + height > b[o + 1] + EPS && y < b[o + 4] - EPS
        && z + half > b[o + 2] + EPS && z - half < b[o + 5] - EPS) return false;
    }
    return true;
  }

  /** Луч по клеткам сетки. Направление обязано быть единичным. ignoreGlass: пройти стекло насквозь. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, ignoreGlass = false): RayHit | null {
    const b = this.b;
    this.stamp++;
    let best = max, bi = -1, axis = 0;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let cx = Math.floor(ox / CELL), cz = Math.floor(oz / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tx = dx === 0 ? Infinity : ((cx + (dx > 0 ? 1 : 0)) * CELL - ox) * ix;
    let tz = dz === 0 ? Infinity : ((cz + (dz > 0 ? 1 : 0)) * CELL - oz) * iz;
    const stepX = dx === 0 ? Infinity : CELL * Math.abs(ix), stepZ = dz === 0 ? Infinity : CELL * Math.abs(iz);
    let entered = 0;
    while (entered <= best) {
      const list = this.cells.get(cellKey(cx, cz));
      if (list) for (const i of list) {
        if (this.mark[i] === this.stamp) continue;
        this.mark[i] = this.stamp;
        if (this.clip[i] || !this.solid(i) || (ignoreGlass && this.glassOf[i] >= 0)) continue;
        const o = i * 6;
        let t0 = -Infinity, t1 = Infinity, ax = 0;
        // Луч строго вдоль грани даёт 0 * Infinity = NaN; такие оси проверяем отдельно.
        if (dx === 0) { if (ox < b[o] || ox > b[o + 3]) continue; }
        else { const a = (b[o] - ox) * ix, c = (b[o + 3] - ox) * ix; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 0; } t1 = Math.min(t1, Math.max(a, c)); }
        if (dy === 0) { if (oy < b[o + 1] || oy > b[o + 4]) continue; }
        else { const a = (b[o + 1] - oy) * iy, c = (b[o + 4] - oy) * iy; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 1; } t1 = Math.min(t1, Math.max(a, c)); }
        if (dz === 0) { if (oz < b[o + 2] || oz > b[o + 5]) continue; }
        else { const a = (b[o + 2] - oz) * iz, c = (b[o + 5] - oz) * iz; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 2; } t1 = Math.min(t1, Math.max(a, c)); }
        if (t0 > t1 || t1 < 0 || t0 < 0 || t0 >= best) continue;
        best = t0; bi = i; axis = ax;
      }
      if (tx < tz) { entered = tx; tx += stepX; cx += sx; } else { entered = tz; tz += stepZ; cz += sz; }
      if (entered === Infinity) break;
    }
    if (bi < 0) return null;
    return { t: best, nx: axis === 0 ? -sx : 0, ny: axis === 1 ? (dy > 0 ? -1 : 1) : 0, nz: axis === 2 ? -sz : 0, box: bi };
  }

  /** Видна ли точка из точки (стекло видимости не мешает). */
  sees(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-3) return true;
    return !this.ray(ax, ay, az, dx / len, dy / len, dz / len, len - 0.02, true);
  }
}

const cellKey = (cx: number, cz: number) => (cx + 2048) * 4096 + (cz + 2048);

/** Поворот блока четвертями оборота (как rotation.y = rot * PI/2 в three.js) → [minX,minZ,maxX,maxZ]. */
export function rotateBox(l: readonly number[], rot: number): [number, number, number, number] {
  const x0 = l[0], z0 = l[2], x1 = l[3], z1 = l[5];
  switch (rot & 3) {
    case 1: return [z0, -x1, z1, -x0];
    case 2: return [-x1, -z1, -x0, -z0];
    case 3: return [-z1, x0, -z0, x1];
    default: return [x0, z0, x1, z1];
  }
}

/** Пересечение луча с игроком: голова — шар, туловище — блок. */
export function rayPlayer(
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number,
  px: number, py: number, pz: number, crouch: boolean, fat = 0,
): { t: number; head: boolean } | null {
  const eye = crouch ? PLAYER.crouchEye : PLAYER.eye;
  const r = PLAYER.headRadius + fat * 0.5;
  let tHead = Infinity, tBody = Infinity;
  const lx = px - ox, ly = py + eye + 0.02 - oy, lz = pz - oz;
  const proj = lx * dx + ly * dy + lz * dz;
  const d2 = lx * lx + ly * ly + lz * lz - proj * proj;
  if (d2 < r * r) { const h = proj - Math.sqrt(r * r - d2); if (h >= 0) tHead = h; else if (proj > 0) tHead = 0; }
  const w = 0.31 + fat;
  const y0 = py, y1 = py + eye - 0.2 + fat;
  let t0 = 0, t1 = max;
  const slab = (o: number, d: number, lo: number, hi: number) => {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t1 = -1; return; }
    const a = (lo - o) / d, c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  };
  slab(ox, dx, px - w, px + w); slab(oy, dy, y0, y1); slab(oz, dz, pz - w, pz + w);
  if (t0 <= t1) tBody = t0;
  const t = Math.min(tHead, tBody);
  return t <= max ? { t, head: tHead <= tBody } : null;
}
