/** То, что летит на глазах у игрока: попадание показываем, когда рисунок долетел, а не раньше него. */
import type { V3 } from '../../shared/protocol';

/** Выстрел угадан у себя, а попадание присылает сервер: точки расходятся не больше чем на столько метров. */
const NEAR = 1.6;

export class Flights {
  private readonly air: { x: number; y: number; z: number; left: number }[] = [];
  private readonly jobs: { left: number; run: () => void }[] = [];

  add(x: number, y: number, z: number, seconds: number): void { this.air.push({ x, y, z, left: seconds }); }

  /** Выполнить run, когда летящее к точке pt долетит; не flying или никто не летит — сразу. */
  land(pt: V3, flying: boolean, run: () => void): void {
    let left = 0;
    if (flying) for (const f of this.air) if (Math.hypot(f.x - pt[0], f.y - pt[1], f.z - pt[2]) < NEAR) left = Math.max(left, f.left);
    if (left > 0) this.jobs.push({ left, run }); else run();
  }

  update(dt: number): void {
    for (let i = this.air.length - 1; i >= 0; i--) if ((this.air[i].left -= dt) <= 0) this.air.splice(i, 1);
    // По порядку: штамп «ЗАБАНЕН» обязан прийти после «БАН!»
    for (let i = 0; i < this.jobs.length;) {
      if ((this.jobs[i].left -= dt) > 0) { i++; continue; }
      this.jobs.splice(i, 1)[0].run();
    }
  }

  clear(): void { this.air.length = this.jobs.length = 0; }
}
