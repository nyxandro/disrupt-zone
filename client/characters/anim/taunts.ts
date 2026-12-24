/** Насмешки: проигрыватель. Сами номера — в dances.ts; здесь вход, выход и выбор. */
import { TAUNTS } from '../../../shared/taunts';
import { TICK_RATE } from '../../../shared/config';
import type { Ctx } from './ctx';
import { DANCES, type Dance } from './dances';
import { seg } from './keys';
import { makePose, mixPose } from './pose';

export class Taunts {
  weight = 0;
  private id = 0; private time = 0;
  private dance: Dance | null = null;
  private dur = 0;
  private readonly own = makePose();

  reset(): void { this.weight = 0; this.id = 0; this.dance = null; }
  step(c: Ctx): void {
    const { f, dt } = c;
    if (f.taunt > 0) {
      if (f.taunt !== this.id) {
        const def = TAUNTS[f.taunt - 1], d = DANCES[f.taunt];
        if (!def || !d) throw new Error(`ANIM_TAUNT_UNKNOWN: нет хореографии для насмешки ${f.taunt}`);
        this.id = f.taunt; this.dance = d; this.dur = def.ticks / TICK_RATE;
      }
      this.time = f.tauntTime;
      this.weight = Math.min(1, this.weight + dt / 0.16);
      // Последние мгновения отдаём возврату в стойку, чтобы номер закончился сам, а не оборвался.
      const out = 1 - seg(this.time, this.dur - 0.14, this.dur + 0.12);
      this.weight = Math.min(this.weight, out);
    } else {
      this.time += dt; this.weight = Math.max(0, this.weight - dt / 0.14);
      if (this.weight === 0) { this.id = 0; this.dance = null; }
    }
  }
  body(c: Ctx): void {
    const w = this.weight;
    if (!this.dance || w <= 0) return;
    const { own } = this, was = c.p;
    own.fill(0);
    c.p = own; this.dance.body(c, this.time, this.dur); c.p = was;
    c.spin *= w; c.mouth *= w; for (let i = 0; i < 2; i++) { c.point[i] *= w; c.thumb[i] *= w; }
    mixPose(was, own, w * w * (3 - 2 * w));
  }
  hands(c: Ctx): void {
    const w = this.weight;
    if (this.dance && w > 0) this.dance.hands(c, this.time, w * w * (3 - 2 * w), this.dur);
  }
}
