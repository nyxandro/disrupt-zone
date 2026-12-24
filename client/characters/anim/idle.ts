/** Покой и разминка: дыхание, перенос веса, случайные жесты под своё оружие, номера на отсчёте и витрине. */
import type { Ctx } from './ctx';
import { damp, plateau, seg, wobble } from './keys';
import type { Stance } from './locomotion';
import { C } from './pose';
import { COMMON, type Gesture, GUN_GESTURES, WARM } from './gestures';

const SHIFTS: readonly Stance[] = [
  { lx: 0, lz: 0, lw: 0, rx: 0, rz: 0, rw: 0 },
  { lx: -0.05, lz: 0.07, lw: 0.2, rx: 0.02, rz: -0.09, rw: 0.35 },
  { lx: -0.07, lz: 0.02, lw: 0.3, rx: 0.07, rz: -0.02, rw: -0.1 },
  { lx: 0.02, lz: -0.05, lw: -0.05, rx: 0.06, rz: 0.03, rw: -0.25 },
];
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export class Idle {
  /** Куда переставить ноги, чтобы не стоять столбом. */
  shift: Stance = SHIFTS[0];
  private g: Gesture | null = null;
  private time = 0; private cut = 0; private w = 0;
  private next = 2 + Math.random() * 3; private nextShift = 3 + Math.random() * 4;
  private last: Gesture | null = null;
  private still = 0; private exert = 0; private breath = Math.random() * 9; private readonly seed = Math.random() * 50;
  private frozen = false; private dead = 0;

  reset(): void { this.g = null; this.w = 0; this.next = 2 + Math.random() * 3; this.shift = SHIFTS[0]; this.still = 0; this.exert = 0; }
  /** Началось дело поважнее: жест сворачиваем. */
  wake(): void { this.cut = 1; this.next = Math.max(this.next, 3 + Math.random() * 3); }
  /** Насильно показать жест — для лаборатории. */
  force(name: string): void {
    const all = [...COMMON, ...WARM, ...GUN_GESTURES.flat()], g = all.find((x) => x.name === name);
    if (!g) throw new Error(`ANIM_GESTURE_UNKNOWN: нет жеста «${name}»`);
    this.g = g; this.time = 0; this.cut = 0; this.next = 99;
  }
  get stow(): boolean { return !!this.g?.stow && this.cut === 0 && this.time < this.g.dur - 0.25; }
  get release(): number { return this.g && !this.g.keepLeft ? this.w : 0; }

  step(c: Ctx, busy: number): void {
    const { f, dt, loco } = c;
    this.exert = damp(this.exert, loco.run * 0.7 + loco.sprint * 0.5, loco.run > this.exert ? 0.5 : 0.3, dt);
    this.breath += dt * (1.7 + 4.2 * this.exert);
    const calm = busy < 0.05 && loco.speed < 0.4 && f.grounded && !f.crouch && f.reload < 0 && f.draw < 0 && !f.firing && !f.zoom && !f.blind && !f.tilt && f.taunt === 0 && !f.peeing;
    this.still = calm ? this.still + dt : 0;
    if (f.frozen !== this.frozen) { this.frozen = f.frozen; this.next = f.frozen ? 0.3 + Math.random() * 1.1 : 3 + Math.random() * 4; if (!f.frozen) this.cut = 1; }
    if (this.g) {
      this.time += dt;
      if (!calm) this.cut = 1;
      this.dead = this.cut ? this.dead + dt : 0;
      const t = this.time, d = this.g.dur, want = this.cut ? 0 : plateau(t, 0, this.g.fade, d - this.g.fade, d);
      this.w = this.cut ? Math.max(0, this.w - dt / 0.12) : want;
      if (t >= d || (this.cut && this.w <= 0)) { this.last = this.g; this.g = null; this.w = 0; this.next = f.frozen ? 0.35 + Math.random() * 0.9 : 3.5 + Math.random() * 4.5; }
    } else if (calm) {
      this.cut = 0;
      if (this.still > 0.4) this.next -= dt;
      if (this.next <= 0) {
        const r = Math.random(), own = GUN_GESTURES[f.weapon];
        const list = f.frozen && r < 0.66 ? WARM : r > 0.45 && own.length ? own : COMMON;
        let g = pick(list);
        if (g === this.last) g = pick(list);
        this.g = g; this.time = 0; this.w = 0;
      }
    }
    this.nextShift -= calm && !this.g ? dt : 0;
    if (this.nextShift <= 0) { this.nextShift = 3.5 + Math.random() * 5; let s = pick(SHIFTS); if (s === this.shift) s = pick(SHIFTS); this.shift = s; }
    if (!calm) this.shift = SHIFTS[0];
  }

  /** Дыхание есть всегда, перенос веса — только стоя. */
  body(c: Ctx): void {
    const { p, t, loco } = c, still = 1 - loco.run, br = Math.sin(this.breath), deep = 0.018 + 0.05 * this.exert * still, s = this.seed;
    p[C.cp] += br * deep; p[C.sp] -= br * deep * 0.35; p[C.hy] += br * 0.003 * still; p[C.dp] -= br * deep * 0.6; p[C.gy] += br * (0.005 + 0.012 * this.exert * still); p[C.sq] += br * 0.004;
    // Запыхался: согнулся и дышит всем телом.
    p[C.sp] -= 0.16 * seg(this.exert, 0.35, 0.8) * still;
    const a = Math.sin(t * 0.62 + s), k = still * (1 - this.w) * (1 - loco.crouch * 0.5);
    p[C.hx] += 0.032 * a * k; p[C.hr] -= 0.05 * a * k; p[C.sr] += 0.06 * a * k; p[C.cr] += 0.02 * a * k; p[C.hw] += 0.05 * wobble(t * 0.4, s) * k; p[C.hy] -= 0.012 * a * a * k;
    const glance = seg(this.still, 1.2, 2.2) * (1 - this.w);
    if (glance > 0) { const q = wobble(t * 0.45, s + 3), l = Math.sign(q) * seg(Math.abs(q), 0.25, 0.6); p[C.dw] += 0.55 * l * glance; p[C.cw] += 0.1 * l * glance; p[C.dp] += 0.07 * wobble(t * 0.7, s) * glance; }
  }
  /** Жесты и разминка кладутся после ударов и перезарядки. */
  gesture(c: Ctx): void {
    if (!this.g || this.w <= 0) return;
    // Жест играет поверх обычной стойки: взгляд отпускаем ровно настолько, насколько жест его уводит.
    this.g.body(c, this.time, this.w);
    if (this.g.face) c.face = this.w > 0.4 ? this.g.face : c.face;
  }
  hands(c: Ctx): void { if (this.g?.hands && this.w > 0) this.g.hands(c, this.time, this.w); }
}
