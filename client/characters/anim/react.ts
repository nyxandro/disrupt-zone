/** Реакции: попадания, отлёт, облит, тильт, капча на глазах, вялость, бодрость, радость от убийства, появление. */
import type { V3 } from '../../../shared/protocol';
import { Spring } from '../../gfx/kit';
import { hand, hands, type Ctx } from './ctx';
import type { Locomotion } from './locomotion';
import { at, damp, hump, plateau, seg, track, wobble } from './keys';
import { C } from './pose';
import { LEFT, RIGHT } from './skeleton';

const SOAK = 1.9, KILL = 1.15;
const POP = track(0, 0.28, 0.12, -0.24, 0.26, 0.1, 0.38, -0.04, 0.5, 0);

export class Reactions {
  private readonly bend = new Spring(0, 150, 10);
  private readonly side = new Spring(0, 150, 10);
  private readonly twist = new Spring(0, 130, 10);
  private readonly nod = new Spring(0, 210, 10);
  private readonly tip = new Spring(0, 210, 10);
  pain = 0;
  private stagger = 9; private stagF = 0; private stagR = 0;
  private soakT = 9; private killT = 9; private spawnT = 9;
  private tilt = 0; private blind = 0; private slow = 0; private boost = 0;
  private bounce = 0;
  release = 0;
  get disgust(): number { return this.soakT < SOAK ? 1 : 0; }
  get gloat(): number { return this.killT < KILL ? 1 : 0; }

  reset(): void {
    for (const s of [this.bend, this.side, this.twist, this.nod, this.tip]) { s.x = 0; s.v = 0; }
    this.pain = 0; this.stagger = this.soakT = this.killT = this.spawnT = 9; this.tilt = this.blind = this.slow = this.boost = 0; this.release = 0;
  }
  hurt(dir: V3, head: boolean, strong: boolean, yaw: number, loco: Locomotion): void {
    const l = Math.hypot(dir[0], dir[2]) || 1, x = dir[0] / l, z = dir[2] / l;
    // Куда толкает: вперёд и вправо относительно взгляда.
    const f = -x * Math.sin(yaw) - z * Math.cos(yaw), r = x * Math.cos(yaw) - z * Math.sin(yaw), k = strong ? 1.6 : 1, flip = Math.random() < 0.5 ? -1 : 1;
    this.bend.kick(-f * 5.4 * k * (head ? 0.75 : 1)); this.side.kick(-r * 5 * k); this.twist.kick((Math.abs(f) > 0.5 ? flip * 3.6 : r * 4) * k);
    this.nod.kick(-f * (head ? 15 : -4.5) * k); this.tip.kick(-r * (head ? 13 : -4) * k + (head ? flip * 2.5 : 0));
    this.pain = 1;
    loco.shove(f * 1.1 * k, r * 1.1 * k);
    if (strong) { this.stagger = 0; this.stagF = f; this.stagR = r; }
  }
  soaked(): void { this.soakT = 0; }
  kill(): void { this.killT = 0; }
  spawn(): void { this.spawnT = 0; }

  step(c: Ctx): void {
    const { f, dt } = c;
    for (const s of [this.bend, this.side, this.twist, this.nod, this.tip]) s.update(0, dt);
    this.pain = Math.max(0, this.pain - dt / 0.5);
    this.stagger += dt; this.soakT += dt; this.killT += dt; this.spawnT += dt;
    this.tilt = damp(this.tilt, f.tilt ? 1 : 0, 8, dt); this.blind = damp(this.blind, f.blind ? 1 : 0, 7, dt);
    this.slow = damp(this.slow, f.slow ? 1 : 0, 6, dt); this.boost = damp(this.boost, f.boost ? 1 : 0, 6, dt);
    this.bounce += dt * (9 + 6 * c.loco.run);
    this.release = Math.max(this.stag(), this.soakW(c), this.grope(c), this.cheer(c), this.skid(c));
  }
  private stag(): number { return plateau(this.stagger, 0, 0.07, 0.3, 0.75); }
  private busy(c: Ctx): number { return Math.max(c.f.firing || c.f.zoom ? 0.8 : 0, c.f.taunt > 0 || c.f.peeing ? 1 : 0); }
  private soakW(c: Ctx): number { return plateau(this.soakT, 0, 0.08, SOAK - 0.35, SOAK) * (1 - this.busy(c)); }
  /** Потерял опору на мокром: левая рука машет в воздухе. */
  private skid(c: Ctx): number { return Math.max(seg(c.loco.slip, 0.5, 0.9), 0.9 * seg(c.loco.air * -c.f.vy, 8, 11)) * (1 - this.busy(c)) * (c.f.reload >= 0 ? 0 : 1); }
  private grope(c: Ctx): number { return this.blind * (1 - this.busy(c)) * (c.f.reload >= 0 ? 0 : 1); }
  private cheer(c: Ctx): number { return plateau(this.killT, 0, 0.1, KILL - 0.3, KILL) * (1 - this.busy(c)) * (c.f.reload >= 0 ? 0 : 1); }

  body(c: Ctx): void {
    const { p, t, loco } = c, still = 1 - loco.run;
    p[C.sp] += this.bend.x * 0.5; p[C.cp] += this.bend.x * 0.6; p[C.hp] += this.bend.x * 0.3; p[C.hz] += this.bend.x * 0.12;
    p[C.sr] += this.side.x * 0.5; p[C.cr] += this.side.x * 0.6; p[C.cw] += this.twist.x * 0.8; p[C.sw] += this.twist.x * 0.4;
    p[C.dp] += this.nod.x; p[C.dr] += this.tip.x; p[C.hy] -= Math.min(0.08, Math.abs(this.bend.x) * 0.12);

    const g = this.stag();
    if (g > 0) { // Сильный отлёт: корпус складывает, одна нога в воздухе
      const wave = Math.sin(this.stagger * 24) * g;
      p[C.sp] -= this.stagF * 0.3 * g; p[C.cp] -= this.stagF * 0.25 * g; p[C.sr] -= this.stagR * 0.35 * g; p[C.hy] -= 0.13 * g; p[C.hz] += 0.08 * this.stagF * g;
      p[C.ry] += 0.2 * hump(this.stagger, 0, 0.32); p[C.rz] += 0.22 * -this.stagF * hump(this.stagger, 0, 0.4); p[C.rp] -= 0.5 * hump(this.stagger, 0, 0.3);
      p[C.cr] += 0.1 * wave; p[C.dr] -= 0.14 * wave; c.mouth = Math.max(c.mouth, g);
    }

    const s = this.soakW(c);
    if (this.soakT < SOAK) {
      const w = Math.max(s, 0.25), jolt = hump(this.soakT, 0, 0.36), dog = plateau(this.soakT, 0.34, 0.5, 1.15, 1.35), a = Math.sin(this.soakT * 40), look = plateau(this.soakT, 0.12, 0.25, 0.32, 0.45);
      p[C.cp] += (0.24 * jolt - 0.28 * dog - 0.18 * look) * w; p[C.hy] -= (0.05 * jolt + 0.09 * dog) * w; p[C.sq] += 0.06 * jolt * w;
      p[C.hw] += 0.24 * a * dog * w * still; p[C.sw] -= 0.3 * a * dog * w; p[C.cw] += 0.36 * Math.sin(this.soakT * 40 - 0.9) * dog * w; p[C.dw] += 0.5 * Math.sin(this.soakT * 40 - 1.9) * dog * w; p[C.dr] += 0.2 * a * dog * w;
      p[C.dp] -= (0.55 * look + 0.2 * dog) * w; p[C.look] -= 0.5 * dog * w;
      const flick = plateau(this.soakT, 1.3, 1.42, 1.65, 1.85); p[C.dr] += 0.16 * flick * w; p[C.dw] -= 0.3 * flick * w; p[C.dp] += 0.1 * flick * w;
    }

    if (this.tilt > 0.01) { // Трясёт от злости: плечи к ушам, голова вперёд, топает
      const w = this.tilt, r = Math.sin(t * 64) * 0.6 + Math.sin(t * 47 + 1) * 0.4, st = (t * 1.9) % 1, up = hump(st, 0, 0.45) * still * w, bang = hump(st, 0.42, 0.62) * still * w;
      p[C.sp] -= 0.12 * w; p[C.cp] -= 0.13 * w + 0.05 * bang; p[C.hy] -= 0.05 * w + 0.035 * bang; p[C.cr] += 0.035 * r * w; p[C.cw] += 0.03 * r * w; p[C.dr] += 0.06 * Math.sin(t * 58 + 2) * w; p[C.dw] += 0.09 * Math.sin(t * 13) * w; p[C.dp] += 0.12 * w;
      p[C.ry] += 0.17 * up; p[C.rp] -= 0.25 * up; p[C.hx] -= 0.03 * up; p[C.hr] -= 0.06 * up; p[C.sq] -= 0.035 * bang;
      p[C.Lr] -= 0.25 * w; p[C.Le] += 0.7 * w; p[C.gx] += 0.006 * r * w; p[C.gr] += 0.06 * r * w; p[C.gy] += 0.006 * Math.sin(t * 71) * w;
      c.mouth = Math.max(c.mouth, 0.3 * w * bang);
    }
    if (this.blind > 0.01) { // Капча на глазах: ссутулился и крутит головой, как локатором
      const w = this.blind, q = wobble(t * 1.6, 3), b = this.grope(c);
      p[C.look] -= 0.55 * w; p[C.dw] += 0.65 * q * w; p[C.dp] += (0.18 + 0.12 * Math.sin(t * 2.3)) * w; p[C.dr] += 0.16 * wobble(t * 1.9, 7) * w;
      p[C.sp] -= 0.16 * b; p[C.cw] += 0.28 * q * b; p[C.hy] -= 0.08 * b; p[C.lk] += 0.2 * b; p[C.rk] += 0.2 * b;
      p[C.gw] += 0.45 * wobble(t * 1.3, 5) * b; p[C.gp] += 0.2 * wobble(t * 1.7, 8) * b; p[C.gx] += 0.06 * q * b;
    }
    if (this.slow > 0.01) { const w = this.slow, a = Math.sin(t * 2.1); p[C.sp] -= 0.2 * w; p[C.cp] -= 0.22 * w; p[C.dp] += 0.02 * w; p[C.dr] += 0.15 * a * w; p[C.cr] += 0.05 * a * w; p[C.hy] -= 0.05 * w; p[C.gy] -= 0.03 * w; }
    if (this.boost > 0.01) { // Бодрость: пружинит и трясёт головой в такт
      const w = this.boost, b = Math.abs(Math.sin(this.bounce)); const s2 = Math.sin(this.bounce); p[C.hy] -= (0.085 - 0.085 * b) * w * still; p[C.cp] += 0.06 * w; p[C.dp] -= 0.24 * (b - 0.5) * w; p[C.dr] += 0.1 * s2 * w; p[C.cr] += 0.08 * s2 * w; p[C.hr] -= 0.09 * s2 * w * still; p[C.hx] += 0.035 * s2 * w * still; p[C.sq] += 0.04 * (b - 0.5) * w; p[C.gy] += 0.02 * b * w; p[C.lp] -= 0.35 * Math.max(0, s2) * w * still; p[C.rp] -= 0.35 * Math.max(0, -s2) * w * still;
    }
    const k = this.cheer(c);
    if (k > 0) { const yes = hump(this.killT, 0.05, 0.3), yank = hump(this.killT, 0.24, 0.6); p[C.hy] -= 0.09 * yank * k; p[C.cp] += (0.16 * yes - 0.2 * yank) * k; p[C.cw] += 0.25 * yank * k; p[C.sq] += (0.05 * yes - 0.05 * yank) * k; p[C.dp] += 0.12 * k; p[C.dr] += 0.1 * Math.sin(t * 17) * k; c.mouth = Math.max(c.mouth, k * (0.4 + 0.4 * Math.abs(Math.sin(t * 14)))); }

    if (this.spawnT < 0.5) { const w = 1 - seg(this.spawnT, 0.35, 0.5); p[C.sq] += at(POP, this.spawnT); p[C.hy] -= 0.16 * hump(this.spawnT, 0.05, 0.3) * w; p[C.cp] -= 0.2 * hump(this.spawnT, 0.05, 0.32) * w; p[C.Lr] -= 0.9 * hump(this.spawnT, 0, 0.45); }
  }

  hands(c: Ctx): void {
    const { t } = c, g = this.stag();
    if (g > 0) {
      const a = Math.sin(this.stagger * 21), b = Math.cos(this.stagger * 21);
      hand(c, LEFT, 'chest', -0.52, 0.18 + 0.16 * a, -0.05 + 0.14 * b, g).aimElbow(-0.4, -0.8, 0.3, g).wrist(0, 0, 0, 0, g);
      hand(c, RIGHT, 'chest', 0.5, 0.08 - 0.14 * a, -0.12 + 0.12 * b, g * 0.75).aimElbow(0.4, -0.8, 0.3, g * 0.75);
    }
    const s = this.soakW(c);
    if (s > 0) { // Развёл руки, встряхнулся, стряхнул капли с кистей
      const T = this.soakT, dog = plateau(T, 0.34, 0.5, 1.15, 1.35), fl = plateau(T, 1.25, 1.4, 1.7, 1.88), a = Math.sin(T * 40 - 1), w = Math.sin(T * 34);
      hand(c, LEFT, 'chest', -0.44 - 0.04 * a * dog + 0.14 * fl, -0.18 + 0.05 * a * dog + (0.02 + 0.07 * w) * fl, -0.18 - 0.14 * fl, s).aimElbow(-0.8, -0.5, 0.35, s).wrist(-0.6, 0.35 + 0.8 * w * fl, 0, 0.4 * a * dog, s);
      hand(c, RIGHT, 'chest', 0.42 + 0.04 * a * dog, -0.2 - 0.05 * a * dog, -0.2, s * 0.7).aimElbow(0.8, -0.5, 0.35, s * 0.7);
    }
    const sk = this.skid(c);
    if (sk > 0.01) { const a = t * 13; hand(c, LEFT, 'chest', -0.46, 0.12 + 0.24 * Math.sin(a), -0.06 + 0.24 * Math.cos(a), sk).aimElbow(-0.5, -0.7, 0.3, sk).wrist(0, 0, 0, 0, sk); }
    const b = this.grope(c);
    if (b > 0.01) {
      const reach = 0.5 + 0.5 * Math.sin(t * 3.4), sw = Math.sin(t * 2.3);
      hand(c, LEFT, 'chest', -0.16 + 0.26 * sw, 0.03 + 0.1 * Math.sin(t * 3.1 + 1), -0.36 - 0.18 * reach, b).aimElbow(-0.7, -0.8, 0.1, b).wrist(0.4 * sw, 1 + 0.25 * Math.sin(t * 7), 0, 0, b);
    }
    const k = this.cheer(c);
    if (k > 0) { const yank = seg(this.killT, 0.24, 0.4), pump = Math.sin(Math.max(0, this.killT - 0.4) * 16) * 0.04 * yank; hand(c, LEFT, 'chest', -0.24 - 0.05 * yank, 0.32 - 0.42 * yank + pump, -0.3 + 0.12 * yank, k).aimElbow(-0.6, -0.7, 0.5, k).wrist(1.2, 0.3, 0, 0, k); }
    if (this.tilt > 0.3 && c.f.taunt === 0 && this.release < 0.2 && !c.f.firing && c.f.reload < 0 && c.loco.run < 0.2) {
      // Кулак в такт топоту.
      const w = this.tilt * (1 - c.loco.run) * 0.8, st = (t * 1.9) % 1, up = hump(st, 0, 0.5); if (c.f.weapon === 5) hands(c, 'chest', 0.36, -0.28 + 0.16 * up, -0.2, w, 0.7, -0.6, 0.4);
    }
  }
}
