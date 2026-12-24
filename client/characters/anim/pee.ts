/** Полив: ноги врозь, таз вперёд, руки на поясе, корпус лениво водит струёй; в конце — довольное встряхивание. */
import { hand, type Ctx } from './ctx';
import { C } from './pose';
import { hump, seg } from './keys';
import { LEFT, RIGHT } from './skeleton';

export class Pee {
  weight = 0;
  private on = 0; private off = 9;
  reset(): void { this.weight = 0; this.on = 0; this.off = 9; }
  step(c: Ctx): void {
    if (c.f.peeing) { this.on = this.weight < 0.05 ? 0 : this.on + c.dt; this.off = 0; } else this.off += c.dt;
    // После струи полсекунды встряхиваемся, если не заняты.
    const linger = !c.f.peeing && this.off < 0.5 && c.f.draw < 0 && !c.f.firing;
    this.weight = c.f.peeing || linger ? Math.min(1, this.weight + c.dt / 0.2) : Math.max(0, this.weight - c.dt / 0.2);
  }
  body(c: Ctx): void {
    const w = this.weight; if (w <= 0) return;
    const { p, t, loco } = c, still = 1 - loco.run, a = Math.sin(t * 2.7), b = Math.sin(t * 5.4 + 0.7), shake = this.off > 0 ? hump(this.off, 0.04, 0.46) : 0;
    const settle = Math.sin(seg(this.on, 0, 0.45) * Math.PI) * 0.12;
    p[C.lx] -= 0.13 * w * still; p[C.rx] += 0.13 * w * still; p[C.lw] += 0.4 * w * still; p[C.rw] -= 0.4 * w * still; p[C.lz] += (0 - p[C.lz]) * 0.7 * w * still; p[C.rz] += (0 - p[C.rz]) * 0.7 * w * still;
    p[C.lk] += 0.3 * w; p[C.rk] += 0.3 * w;
    p[C.hz] -= (0.13 + settle * 0.4) * w * still; p[C.hy] -= (0.05 + 0.012 * b) * w; p[C.hp] += (0.34 + settle - c.f.pitch * 0.15) * w; p[C.sp] += (0.05 + settle) * w; p[C.cp] -= 0.2 * w;
    p[C.hw] += 0.16 * a * w; p[C.hx] += 0.035 * a * w; p[C.hr] += 0.05 * b * w; p[C.sw] -= 0.08 * a * w; p[C.cw] -= 0.1 * a * w; p[C.cr] -= 0.06 * a * w;
    // Сначала проверил прицел, потом блаженно закинул голову.
    const bliss = seg(this.on, 0.9, 1.5) * (0.65 + 0.35 * Math.sin(t * 1.1));
    p[C.dp] += (-0.25 * (1 - seg(this.on, 0.5, 1)) + 0.32 * bliss) * w; p[C.dr] += 0.14 * Math.sin(t * 1.35) * w; p[C.dw] += 0.12 * Math.sin(t * 0.9 + 1) * w;
    if (shake > 0) { const s = Math.sin(this.off * 52) * shake * w; p[C.hw] += 0.28 * s; p[C.hr] += 0.1 * s; p[C.hy] += 0.03 * shake * w * Math.abs(s); p[C.cw] -= 0.3 * s; p[C.ly] += 0; }
    c.face = 'smug';
  }
  hands(c: Ctx): void {
    const w = this.weight; if (w <= 0) return;
    const { m } = c, x = m.waist + 0.035;
    hand(c, RIGHT, 'hips', x, 0.07, 0.03, w).aimElbow(1, 0.05, 0.55, w).wrist(0.9, 0.5, 0, 0, w);
    // Через пару секунд левая рука уходит за голову: спешить некуда.
    const lazy = seg(this.on, 1.7, 2.3) * w;
    hand(c, LEFT, 'hips', -x, 0.07, 0.03, w).aimElbow(-1, 0.05, 0.55, w).wrist(-0.9, 0.5, 0, 0, w);
    hand(c, LEFT, 'head', -m.side * 0.55, m.eyeY + 0.06, 0.17, lazy).aimElbow(-1, 0.5, -0.1, lazy).wrist(0, 0.3, 0, 0, lazy);
  }
}
