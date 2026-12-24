import { PLAYER } from '../../shared/config';
import type { World } from '../../shared/sim/world';

/** Ответы block(): место свободно, занято намертво, либо номер целого стекла (>= 0). */
export const FREE = -1;
export const WALL = -2;

const EPS = 1e-4;
const HALF = PLAYER.half;
const H = PLAYER.height;
/** Чуть меньше настоящей ступеньки, чтобы не планировать подъём на грани возможного. */
const STEP_UP = PLAYER.step - 0.01;

/**
 * Геометрические вопросы о стоящем игроке: на чём он стоит, влезает ли, дойдёт ли по прямой.
 * Своя метровая сетка поверх блоков мира: World.near не отдаёт разбитые стёкла,
 * а карте переходов нужно знать обо всех, целых и разбитых.
 */
export class Probe {
  /** Итог последнего trace: высота ног в конце, был ли обрыв, какое стекло пересекли. */
  endY = 0;
  fell = false;
  glass = FREE;

  private readonly b: Float64Array;
  private readonly glassOf: Int16Array;
  private readonly x0: number;
  private readonly z0: number;
  private readonly nx: number;
  private readonly nz: number;
  private readonly start: Int32Array;
  private readonly items: Int32Array;

  constructor(world: World) {
    this.b = world.b;
    this.glassOf = world.glassOf;
    const { min, max } = world.map.bounds;
    this.x0 = Math.floor(min[0]); this.z0 = Math.floor(min[2]);
    this.nx = Math.max(1, Math.ceil(max[0]) - this.x0);
    this.nz = Math.max(1, Math.ceil(max[2]) - this.z0);
    const cells = this.nx * this.nz;
    const count = new Int32Array(cells + 1);
    const each = (fn: (cell: number, box: number) => void) => {
      for (let i = 0; i < world.count; i++) {
        const o = i * 6;
        const cx1 = this.cx(this.b[o + 3]), cz1 = this.cz(this.b[o + 5]);
        for (let cz = this.cz(this.b[o + 2]); cz <= cz1; cz++) {
          for (let cx = this.cx(this.b[o]); cx <= cx1; cx++) fn(cz * this.nx + cx, i);
        }
      }
    };
    each((cell) => { count[cell + 1]++; });
    for (let i = 0; i < cells; i++) count[i + 1] += count[i];
    this.start = count;
    this.items = new Int32Array(count[cells]);
    const fill = count.slice(0, cells);
    each((cell, box) => { this.items[fill[cell]++] = box; });
  }

  private cx(x: number) { const c = Math.floor(x) - this.x0; return c < 0 ? 0 : c >= this.nx ? this.nx - 1 : c; }
  private cz(z: number) { const c = Math.floor(z) - this.z0; return c < 0 ? 0 : c >= this.nz ? this.nz - 1 : c; }

  /** Высота опоры под игроком не выше yMax; -Infinity, если под ним пусто. Стекло опорой не считаем. */
  support(x: number, z: number, yMax: number, half: number = HALF - 1e-5): number {
    const b = this.b;
    let best = -Infinity;
    const cx1 = this.cx(x + half), cz1 = this.cz(z + half);
    for (let cz = this.cz(z - half); cz <= cz1; cz++) for (let cx = this.cx(x - half); cx <= cx1; cx++) {
      const c = cz * this.nx + cx;
      for (let k = this.start[c]; k < this.start[c + 1]; k++) {
        const i = this.items[k], o = i * 6, top = b[o + 4];
        if (top <= best || top > yMax || this.glassOf[i] >= 0) continue;
        if (x + half <= b[o] || x - half >= b[o + 3] || z + half <= b[o + 2] || z - half >= b[o + 5]) continue;
        best = top;
      }
    }
    return best;
  }

  /** Все высоты, на которых под игроком есть чем опереться. */
  tops(x: number, z: number, out: number[]): void {
    const b = this.b, half = HALF - 1e-5;
    out.length = 0;
    const cx1 = this.cx(x + half), cz1 = this.cz(z + half);
    for (let cz = this.cz(z - half); cz <= cz1; cz++) for (let cx = this.cx(x - half); cx <= cx1; cx++) {
      const c = cz * this.nx + cx;
      for (let k = this.start[c]; k < this.start[c + 1]; k++) {
        const i = this.items[k], o = i * 6;
        if (this.glassOf[i] >= 0 || out.includes(b[o + 4])) continue;
        if (x + half <= b[o] || x - half >= b[o + 3] || z + half <= b[o + 2] || z - half >= b[o + 5]) continue;
        out.push(b[o + 4]);
      }
    }
  }

  /** Что мешает стоять в точке. broken = null — считать целыми все стёкла. */
  block(x: number, y: number, z: number, height: number, broken: ReadonlySet<number> | null, half: number = HALF): number {
    const b = this.b;
    let glass = FREE;
    const cx1 = this.cx(x + half), cz1 = this.cz(z + half);
    for (let cz = this.cz(z - half); cz <= cz1; cz++) for (let cx = this.cx(x - half); cx <= cx1; cx++) {
      const c = cz * this.nx + cx;
      for (let k = this.start[c]; k < this.start[c + 1]; k++) {
        const i = this.items[k], o = i * 6;
        if (y + height <= b[o + 1] + EPS || y >= b[o + 4] - EPS || x + half <= b[o] + EPS || x - half >= b[o + 3] - EPS
          || z + half <= b[o + 2] + EPS || z - half >= b[o + 5] - EPS) continue;
        const g = this.glassOf[i];
        if (g < 0) return WALL;
        if (broken === null || !broken.has(g)) glass = g;
      }
    }
    return glass;
  }

  /**
   * Дойдёт ли человек ногами из A по прямой до B, перешагивая ступеньки.
   * С broken = null стёкла не мешают, а запоминаются в glass; иначе целое стекло — стена.
   */
  trace(ax: number, ay: number, az: number, bx: number, bz: number, broken: ReadonlySet<number> | null, ds: number): boolean {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(len / ds));
    let cur = ay, px = ax, pz = az;
    this.fell = false; this.glass = FREE;
    for (let i = 1; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (!this.fell) {
        const up = this.support(x, z, cur + STEP_UP);
        if (up > cur + 0.002) {
          if (this.block(px, cur, pz, H + up - cur, broken) === WALL) return false;
          cur = up;
        } else if (up < cur - PLAYER.step) this.fell = true;
        else cur = up;
      }
      const hit = this.block(x, cur, z, H, broken);
      if (hit === WALL) return false;
      if (hit >= 0) {
        if (broken !== null || (this.glass >= 0 && this.glass !== hit)) return false;
        this.glass = hit;
      }
      px = x; pz = z;
    }
    if (this.fell) {
      const low = this.support(bx, bz, cur);
      if (low === -Infinity || this.block(bx, low, bz, H + cur - low, broken) === WALL) return false;
      this.endY = low;
    } else this.endY = cur;
    return true;
  }
}
