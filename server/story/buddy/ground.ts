/**
 * Земля под ногами прямо сейчас: ворота, площадки и разбитые предметы — где они в этот тик.
 * Карта путей (nav) знает только неподвижный мир, поэтому последний шаг бот всегда сверяет здесь.
 */
import { MOVE, PLAYER } from '../../../shared/config';
import type { World } from '../../../shared/sim/world';

const HALF = PLAYER.half, H = PLAYER.height, EPS = 1e-4;
/** Чуть меньше настоящей ступеньки: не планируем подъём на грани возможного. */
const STEP_UP = PLAYER.step - 0.01;
/** Сколько секунд висят в воздухе, если приземлиться на rise метров выше места прыжка; NaN — не допрыгнуть. */
export const airTime = (rise: number) => (MOVE.jump + Math.sqrt(MOVE.jump * MOVE.jump - 2 * MOVE.gravity * rise)) / MOVE.gravity;

export class Ground {
  /** Высота ног в конце последнего trace. */
  endY = 0;

  constructor(readonly world: World) {}

  /** Высота опоры не выше yMax; -Infinity — под ногами пусто. */
  floor(x: number, z: number, yMax: number, half: number = HALF - 1e-5): number {
    const b = this.world.b;
    let best = -Infinity;
    for (const i of this.world.near(x - half, z - half, x + half, z + half)) {
      const o = i * 6, top = b[o + 4];
      if (top <= best || top > yMax || x + half <= b[o] || x - half >= b[o + 3] || z + half <= b[o + 2] || z - half >= b[o + 5]) continue;
      best = top;
    }
    return best;
  }

  /**
   * Дойдёт ли человек по прямой, перешагивая ступеньки. drop — с какой высоты согласен спрыгнуть по дороге,
   * foot — на что опирается: полной ступнёй можно пройти и по самой кромке, узкой — только там, где пол под серединой.
   */
  trace(ax: number, ay: number, az: number, bx: number, bz: number, drop = 0, foot: number = HALF - 1e-5): boolean {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 0.2)), b = this.world.b, height = H;
    let cur = ay;
    for (let i = 1; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, near = this.world.near(x - HALF, z - HALF, x + HALF, z + HALF);
      let up = -Infinity;
      for (const k of near) {
        const o = k * 6, top = b[o + 4];
        if (top <= up || top > cur + STEP_UP) continue;
        // Ступенька поднимает любым краем ступни, а держит — только серединой.
        const half = top > cur + 0.01 ? HALF - 1e-5 : foot;
        if (x + half <= b[o] || x - half >= b[o + 3] || z + half <= b[o + 2] || z - half >= b[o + 5]) continue;
        up = top;
      }
      if (cur - up > Math.max(PLAYER.step, drop)) return false;
      cur = up;
      for (const k of near) {
        const o = k * 6;
        if (cur + height > b[o + 1] + EPS && cur < b[o + 4] - EPS && x + HALF > b[o] + EPS && x - HALF < b[o + 3] - EPS && z + HALF > b[o + 2] + EPS && z - HALF < b[o + 5] - EPS) return false;
      }
    }
    this.endY = cur;
    return true;
  }

  /** Есть ли куда ступить: пол не глубже drop под точкой чуть впереди. */
  firm(x: number, y: number, z: number, drop: number = PLAYER.step): boolean { return this.floor(x, z, y + STEP_UP) >= y - drop; }

  /**
   * Куда приземлиться, прыгая по прямой к точке: первое твёрдое место за краем и чуть дальше, чтобы не сорваться.
   * Возвращает расстояние до него или Infinity; само место остаётся в at.
   */
  landing(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    const len = Math.hypot(bx - ax, bz - az), ux = len > 0 ? (bx - ax) / len : 0, uz = len > 0 ? (bz - az) / len : 0;
    let gone = false, first = -1;
    for (let d = 0.2; d <= len + 0.01; d += 0.2) {
      const x = ax + ux * d, z = az + uz * d, f = this.floor(x, z, by + 0.5, 0.12), ok = f > by - 0.8 && this.world.free(x, f + 0.01, z, H);
      if (!gone) { gone = !ok || Math.abs(f - ay) > PLAYER.step; if (!gone || !ok) continue; }
      if (!ok) { if (first >= 0) break; continue; }
      if (first < 0) first = d;
      this.at[0] = x; this.at[1] = f; this.at[2] = z;
      if (d - first >= 0.35) return d;
    }
    return first < 0 ? Infinity : first;
  }
  readonly at: [number, number, number] = [0, 0, 0];

  /** Сколько метров по прямой до края, с которого прыгают. */
  edge(ax: number, ay: number, az: number, bx: number, bz: number): number {
    const len = Math.max(0.01, Math.hypot(bx - ax, bz - az));
    let d = 0;
    while (d < len && this.floor(ax + (bx - ax) * (d + 0.15) / len, az + (bz - az) * (d + 0.15) / len, ay + STEP_UP, 0.1) > ay - PLAYER.step) d += 0.15;
    return d;
  }

  /** Свободна ли дуга прыжка с разбега из точки в точку. */
  leap(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const t = airTime(by - ay);
    if (Number.isNaN(t)) return false;
    // Прыгают с края: до него бегут по полу.
    const run = this.edge(ax, ay, az, bx, bz) / Math.max(0.01, Math.hypot(bx - ax, bz - az));
    ax += (bx - ax) * Math.min(0.95, run); az += (bz - az) * Math.min(0.95, run);
    for (let i = 1; i <= 7; i++) {
      const k = i / 8, s = t * k, y = ay + MOVE.jump * s - MOVE.gravity * s * s / 2;
      if (!this.world.free(ax + (bx - ax) * k, y + 0.02, az + (bz - az) * k, H, HALF - 0.04)) return false;
    }
    return true;
  }
}
