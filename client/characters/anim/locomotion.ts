/**
 * Ноги и таз. Стопы стоят в мировых точках и переставляются шагами, поэтому не скользят ни на бегу,
 * ни при повороте на месте, ни при отбрасывании. Сюда же — наклоны от ускорения, прыжок, приземление, скольжение.
 */
import { WEAPONS } from '../../../shared/weapons';
import { MOVE } from '../../../shared/config';
import type { CharacterFrame } from '../../contracts';
import { Spring } from '../../gfx/kit';
import { C, type Pose } from './pose';
import { LEG } from './skeleton';
import { damp, sat, seg, TAU, wobble, wrap } from './keys';

/** С этой скорости взмах ног и рук полный: тяжёлый ствол притормаживает героя, но трусца остаётся трусцой. */
const FULL_RUN = MOVE.run * 0.88;
const SPRINT_GAP = MOVE.sprint - MOVE.run;

/** Где стоят стопы в покое: левая и правая, смещение вбок, вперёд (минус) и разворот носка. */
export interface Stance { lx: number; lz: number; lw: number; rx: number; rz: number; rw: number }

class Foot {
  /** Мировая точка и разворот, где стопа стоит или откуда оторвалась. */
  x = 0; z = 0; yaw = 0;
  fx = 0; fz = 0; fyaw = 0;
  swing = false;
  u = 0; u0 = 0;
  lift = 0; pitch = 0;
}

export class Locomotion {
  private readonly feet = [new Foot(), new Foot()] as const;
  private phase = 0;
  private px = 0; private pz = 0;
  private hipYaw = 0;
  private back = false;
  private moving = false;
  private stepping = false;
  private lastVx = 0; private lastVz = 0;
  private airT = 0; private crouchW = 0; private airW = 0; private fresh = true;
  private readonly leanF = new Spring(0, 95, 11);
  private readonly leanR = new Spring(0, 95, 11);
  private readonly drop = new Spring(0, 210, 17);
  private readonly fold = new Spring(0, 120, 11);
  private readonly hipH = new Spring(0, 420, 34);
  private jumpT = 9;
  private airSide = 1;

  /** Скорость по земле, м/с, и доли режимов 0..1 — ими пользуются остальные слои. haste — сверхскорость под энергетиком. */
  speed = 0; run = 0; sprint = 0; haste = 0; slip = 0; air = 0; crouch = 0;
  /** Проекции скорости на взгляд: вперёд и вправо. */
  vf = 0; vr = 0;
  /** −1..1: какая нога впереди (плюс — левая). Руки качаются в противофазе. */
  swingLR = 0;
  /** Удар стопы о пол, 0..1 затухающий: встряхивает корпус и оружие. */
  beat = 0;
  yawRate = 0;
  private lastYaw = 0;

  constructor(private readonly legK: number, private readonly restX: number) {}

  reset(): void {
    this.fresh = true; this.airT = 0; this.airW = 0; this.jumpT = 9; this.phase = 0; this.moving = this.stepping = false;
    for (const s of [this.leanF, this.leanR, this.drop, this.fold, this.hipH]) { s.x = 0; s.v = 0; }
    for (const f of this.feet) { f.swing = false; f.lift = f.pitch = 0; }
    this.lastVx = this.lastVz = 0;
  }
  jump(): void { this.jumpT = 0; this.airSide = -this.airSide; this.drop.kick(0.9); }
  land(speed: number): void {
    const k = Math.min(1.6, Math.max(0, speed - 1.5) / 6);
    this.drop.kick(-3.6 * k); this.fold.kick(3.4 * k);
  }
  /** Толчок от попадания: корпус уводит, ноги потом догоняют. */
  shove(forward: number, right: number): void { this.leanF.kick(forward); this.leanR.kick(right); }

  private home(i: number, x: number, z: number, yaw: number, st: Stance, out: { x: number; z: number }): void {
    const side = i === 0 ? -1 : 1, sx = (side * this.restX + (i === 0 ? st.lx : st.rx) * this.legK), sz = (i === 0 ? st.lz : st.rz) * this.legK;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    out.x = x + sx * c + sz * s; out.z = z - sx * s + sz * c;
  }

  update(dt: number, f: CharacterFrame, st: Stance): void {
    const { feet } = this;
    const dx = f.x - this.px, dz = f.z - this.pz;
    if (this.fresh || dx * dx + dz * dz > 2.2) {
      this.fresh = false; this.hipYaw = f.yaw; this.lastYaw = f.yaw;
      for (let i = 0; i < 2; i++) { const q = feet[i]; this.home(i, f.x, f.z, f.yaw, st, q); q.yaw = f.yaw + (i === 0 ? st.lw : st.rw); q.swing = false; }
    }
    this.px = f.x; this.pz = f.z;
    this.yawRate = damp(this.yawRate, dt > 0 ? wrap(f.yaw - this.lastYaw) / dt : 0, 14, dt);
    this.lastYaw = f.yaw;

    const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw);
    const speed = Math.hypot(f.vx, f.vz);
    this.speed = speed;
    this.vr = f.vx * cy - f.vz * sy; this.vf = -f.vx * sy - f.vz * cy;
    this.run = damp(this.run, sat(speed / FULL_RUN), 14, dt);
    const mult = WEAPONS[f.weapon].moveMult * (f.boost ? MOVE.boost : 1);
    const wantSprint = f.grounded && !f.crouch && this.vf > speed * 0.75 ? seg(speed / mult, MOVE.run + SPRINT_GAP * 0.22, MOVE.sprint - SPRINT_GAP * 0.16) : 0;
    this.sprint = damp(this.sprint, wantSprint, 9, dt);
    this.haste = damp(this.haste, f.grounded ? seg(speed, MOVE.sprint * 1.05, MOVE.run * MOVE.boost) : 0, 9, dt);
    this.crouchW = damp(this.crouchW, f.crouch ? 1 : 0, 13, dt);
    this.crouch = this.crouchW;

    // Ускорение в системе взгляда → наклон с перелётом: разгон валит вперёд, торможение — назад.
    const ax = dt > 0 ? (f.vx - this.lastVx) / dt : 0, az = dt > 0 ? (f.vz - this.lastVz) / dt : 0;
    this.lastVx = f.vx; this.lastVz = f.vz;
    const lim = f.grounded ? 0.011 : 0.004;
    const af = Math.max(-45, Math.min(45, -ax * sy - az * cy)), ar = Math.max(-45, Math.min(45, ax * cy - az * sy));
    this.leanF.update(af * lim, dt); this.leanR.update(ar * lim, dt);

    // Мокрый пол: на торможении едем, как по льду.
    const along = speed > 0.1 ? (ax * f.vx + az * f.vz) / speed : 0;
    const wantSlip = f.wet > 0.02 && f.grounded && speed > MOVE.run * 0.26 ? (along < -0.4 && !this.back ? 1 : 0.3) : 0;
    this.slip = damp(this.slip, wantSlip, wantSlip > this.slip ? 7 : 5, dt);

    this.airT = f.grounded ? 0 : this.airT + dt;
    this.airW = damp(this.airW, f.grounded ? 0 : 1, f.grounded ? 24 : 16, dt);
    this.air = this.airW;
    this.jumpT += dt;
    this.drop.update(0, dt); this.fold.update(0, dt);
    this.beat = damp(this.beat, 0, 13, dt);

    if (this.moving ? speed < 0.45 : speed > 0.75) { this.moving = !this.moving; if (this.moving) this.startRun(); }
    this.direct(dt, f, speed);
    if (f.grounded) this.gait(dt, f, speed, st);
    else for (let i = 0; i < 2; i++) { // В воздухе стопы летят вместе с телом и сходятся к своему месту
      const q = feet[i], k = 1 - Math.exp(-14 * dt);
      this.home(i, f.x, f.z, f.yaw, st, spot);
      q.x += dx + (spot.x - q.x - dx) * k; q.z += dz + (spot.z - q.z - dz) * k; q.yaw += wrap(this.hipYaw - q.yaw) * k; q.lift *= 1 - k; q.pitch *= 1 - k; q.swing = false;
    }
  }

  /** Таз доворачивается туда, куда бежим; назад — бежим спиной. */
  private direct(dt: number, f: CharacterFrame, speed: number): void {
    if (this.moving || !f.grounded) {
      const a = speed > 0.4 ? Math.atan2(-this.vr, this.vf) : 0, abs = Math.abs(a);
      if (abs > 1.85) this.back = true; else if (abs < 1.65) this.back = false;
      const turn = this.back ? wrap(a - Math.PI) * 0.75 : a * 0.66;
      const want = f.yaw + Math.max(-1, Math.min(1, turn)) * (this.crouchW > 0.5 ? 0.7 : 1);
      this.hipYaw += wrap(want - this.hipYaw) * (1 - Math.exp(-13 * dt));
    } else {
      this.back = false;
      const mean = f.yaw + (wrap(this.feet[0].yaw - f.yaw) + wrap(this.feet[1].yaw - f.yaw)) * 0.5;
      this.hipYaw += wrap(mean - this.hipYaw) * (1 - Math.exp(-11 * dt));
    }
    const off = wrap(this.hipYaw - f.yaw);
    if (Math.abs(off) > 1.15) this.hipYaw = f.yaw + Math.sign(off) * 1.15;
  }

  /** Первый шаг делает та нога, что оказалась позади по ходу движения. */
  private startRun(): void {
    const [l, r] = this.feet, d = (l.x - r.x) * this.lastVx + (l.z - r.z) * this.lastVz;
    this.phase = this.duty() + (d <= 0 ? 0 : 0.5);
  }
  private stride(): number {
    // Шаг удлиняется до спринта, дальше растёт только частота: под энергетиком ноги мелькают, но дотягиваются до пола.
    const base = 0.6 + 1.4 * Math.min(this.speed, MOVE.sprint) / MOVE.run;
    return (base * (1 - this.crouchW * 0.2) + this.slip * 0.6) * Math.min(1.1, legScale(this.legK));
  }
  private duty(): number { return Math.max(0.33, 0.66 - 0.28 * this.speed / MOVE.run) + this.crouchW * 0.05; }

  private gait(dt: number, f: CharacterFrame, speed: number, st: Stance): void {
    const S = this.stride(), d = this.moving ? this.duty() : 0.5, { feet } = this;
    let rate = speed / S;
    if (!this.moving) {
      let far = 0;
      for (let i = 0; i < 2; i++) {
        const q = feet[i];
        this.home(i, f.x, f.z, f.yaw, st, spot);
        const want = f.yaw + (i === 0 ? st.lw : st.rw);
        far = Math.max(far, Math.hypot(q.x - spot.x, q.z - spot.z) / 0.11, Math.abs(wrap(q.yaw - want)) / 0.62);
      }
      if (far > 1) this.stepping = true;
      else if (far < 0.35 && !feet[0].swing && !feet[1].swing) this.stepping = false;
      rate = this.stepping || feet[0].swing || feet[1].swing ? 2.1 : 0;
    }
    this.phase = (this.phase + rate * dt) % 1;
    const reach = d * S * 0.5 * 0.92, dirx = speed > 0.01 ? f.vx / speed : 0, dirz = speed > 0.01 ? f.vz / speed : 0;
    const legYaw = this.moving ? this.hipYaw : f.yaw;
    for (let i = 0; i < 2; i++) {
      const q = feet[i], psi = (this.phase + i * 0.5) % 1;
      const want = legYaw + (i === 0 ? st.lw : st.rw) * (this.moving ? 0.25 : 1);
      this.home(i, f.x, f.z, legYaw, this.moving ? RUN : st, spot);
      const inSwing = psi >= d, u = (psi - d) / (1 - d);
      if (inSwing && !q.swing) {
        // В покое ногу поднимаем только если ей есть куда идти.
        const need = this.moving || Math.hypot(q.x - spot.x, q.z - spot.z) > 0.025 || Math.abs(wrap(q.yaw - want)) > 0.1;
        if (need) { q.swing = true; q.u0 = Math.min(0.85, u); q.fx = q.x; q.fz = q.z; q.fyaw = q.yaw; }
      } else if (!inSwing && q.swing) {
        q.swing = false; q.lift = 0; this.beat = Math.max(this.beat, 0.25 + 0.75 * this.run);
      }
      // Как стопа смотрит относительно движения: вперёд перекатываемся с пятки, назад — с носка.
      const rel = this.moving ? Math.cos(wrap(q.yaw - Math.atan2(-dirx, -dirz))) : 0, fw = Math.max(0, rel), bw = Math.max(0, -rel);
      if (q.swing) {
        const k = sat((u - q.u0) / (1 - q.u0)), e = k * k * (3 - 2 * k);
        const ahead = this.moving ? (1 - Math.max(u, 0)) * (1 - d) * S + reach : 0;
        const lx = spot.x + dirx * ahead, lz = spot.z + dirz * ahead;
        q.x = q.fx + (lx - q.fx) * e; q.z = q.fz + (lz - q.fz) * e;
        q.yaw = q.fyaw + wrap(want - q.fyaw) * e;
        const high = this.moving ? 0.07 + (0.24 * this.run * (0.45 + 0.55 * fw) + 0.05 * this.sprint + 0.04 * this.haste) * (1 - this.crouchW * 0.8) : 0.085;
        q.lift = high * Math.sin(Math.PI * k ** 0.72) * (1 - this.slip * 0.85);
        const r = this.run * (1 - this.crouchW * 0.4);
        q.pitch = fw * ((-0.55 - 0.75 * r) * (1 - seg(k, 0.25, 0.75)) + 0.32 * r * seg(k, 0.5, 0.92)) + bw * -0.45 * Math.sin(Math.PI * k) - (1 - fw - bw) * 0.25 * Math.sin(Math.PI * k);
      } else if (this.moving) {
        const s = psi / d, r = this.run * (1 - this.crouchW * 0.4);
        q.pitch = fw * (0.32 * r * (1 - seg(s, 0, 0.22)) - (0.55 + 0.75 * r) * seg(s, 0.5, 1)) + bw * (-0.4 * r * (1 - seg(s, 0, 0.35)));
        // Скользим: стопа едет вместе с телом, а не держится за пол.
        if (this.slip > 0.01) { q.x += f.vx * dt * this.slip; q.z += f.vz * dt * this.slip; }
        // Резко сменили направление — нога не должна тянуться резинкой.
        const ox = q.x - spot.x, oz = q.z - spot.z, far = Math.hypot(ox, oz), max = Math.max(0.3, reach * 1.45) + 0.08;
        if (far > max) { q.x = spot.x + (ox / far) * max; q.z = spot.z + (oz / far) * max; }
      } else q.pitch = damp(q.pitch, 0, 20, dt);
    }
    const [l, r] = feet;
    const span = Math.max(0.25, reach * 2);
    const lead = ((l.x - r.x) * dirx + (l.z - r.z) * dirz) / span;
    this.swingLR = damp(this.swingLR, this.moving ? Math.max(-1.2, Math.min(1.2, lead)) * (this.back ? -1 : 1) : 0, 30 * this.tempo, dt);
  }

  /** Во сколько раз ноги частят сильнее спринта: сглаживание взмахов не должно съедать их размах. */
  get tempo(): number { return Math.max(1, this.speed / MOVE.sprint); }

  /** Записать ноги и таз в позу. idle — покачивание в покое задают другие слои. */
  write(p: Pose, dt: number, t: number, f: CharacterFrame): void {
    const { feet, legK, run, sprint, haste, crouchW: cr, slip } = this;
    const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), hw = wrap(this.hipYaw - f.yaw);
    const grounded = 1 - this.airW;
    for (let i = 0; i < 2; i++) {
      const q = feet[i], o = i === 0 ? C.lx : C.rx, wx = q.x - f.x, wz = q.z - f.z, side = i === 0 ? -1 : 1;
      p[o] = (wx * cy - wz * sy - side * this.restX) / legK; p[o + 1] = q.lift; p[o + 2] = (wx * sy + wz * cy) / legK;
      p[o + 3] = q.pitch; p[o + 4] = wrap(q.yaw - f.yaw); p[o + 5] = 0; p[o + 6] = 0.1 + cr * 0.45 * (1 - run * 0.6);
    }
    if (slip > 0.01) this.slide(p, t, slip);
    if (this.airW > 0.005) this.airborne(p, t, f, hw);

    // Подпрыгивание: на бегу ниже всего в середине опоры, на шаге — наоборот.
    const S = this.duty(), cyc = Math.cos(2 * TAU * (this.phase - S / 2)), runny = seg(this.speed, MOVE.run * 0.32, MOVE.run * 0.73);
    const bob = this.moving ? -cyc * (0.05 * runny * (1 + sprint * 0.35) * (1 - cr * 0.7) - 0.022 * (1 - runny)) : 0;
    // Приседаем ровно настолько, чтобы опорная нога дотягивалась до своей стопы.
    let top = 0;
    const max = 0.985 * LEG;
    for (let i = 0; i < 2; i++) {
      const o = i === 0 ? C.lx : C.rx;
      const r2 = p[o] * p[o] + p[o + 2] * p[o + 2], rise = p[o + 1] + Math.max(0, -Math.sin(p[o + 3])) * 0.15;
      top = Math.min(top, Math.sqrt(Math.max(0.1, max * max - r2)) + rise - max);
    }
    const base = -0.02 - 0.035 * run - 0.04 * sprint - 0.03 * haste - (0.47 - 0.07 * run) * cr - 0.14 * slip;
    const hy = this.hipH.update(Math.max(-0.54, Math.min(base + bob, top)), dt) * grounded - this.airW * 0.02;
    p[C.hy] += hy + Math.max(-0.42, Math.min(0.08, this.drop.x)) * (0.35 + 0.65 * grounded);
    p[C.sq] += Math.max(-0.1, Math.min(0.12, this.drop.x * 0.42 + Math.max(-0.05, Math.min(0.07, f.vy * 0.012)) * this.airW));

    const lead = this.swingLR, fw = this.back ? 0.6 : 1;
    p[C.hx] += 0.02 * lead * (1 - run) * (this.moving ? 1 : 0);
    p[C.hw] += hw - 0.2 * lead * fw * (0.4 + 0.6 * run);
    p[C.hr] += 0.055 * lead * run;
    p[C.sw] += -hw * 0.42 + 0.14 * lead * fw; p[C.cw] += -hw * 0.58 + 0.2 * lead * fw * run;
    p[C.sr] -= 0.05 * lead * run;
    p[C.hz] += 0.05 * cr;

    // Наклон корпуса: постоянный от скорости и пружинный от ускорения; раскладываем по повёрнутым суставам.
    const v = Math.max(1, this.speed), nf = this.vf / v, nr = this.vr / v, dirK = this.back ? 0.4 : 1;
    const steady = (0.15 * run + 0.42 * sprint + 0.3 * haste) * dirK * (1 - 0.5 * cr) * grounded;
    const F = nf * steady + this.leanF.x - 0.22 * slip * nf, R = nr * steady * 0.8 + this.leanR.x;
    this.tilt(p, C.hp, p[C.hw], F * 0.5, R * 0.5);
    this.tilt(p, C.sp, p[C.hw] + p[C.sw], F * 0.3 + cr * 0.34, R * 0.28);
    this.tilt(p, C.cp, 0, F * 0.2 + cr * 0.3 + this.fold.x * 0.55, R * 0.2);
    p[C.hp] -= 0.12 * cr + this.fold.x * 0.3;
    p[C.cp] -= 0.035 * this.beat * run;
    // Ноги не должны отставать от уехавшего вперёд корпуса: таз сдвигаем назад-вперёд против наклона.
    p[C.hz] += F * 0.12; p[C.hx] -= R * 0.12;
  }

  private tilt(p: Pose, ch: number, yaw: number, fwd: number, right: number): void {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    p[ch] -= fwd * c - right * s; p[ch + 2] -= right * c + fwd * s;
  }

  /** «Корова на льду»: ноги врозь, руки ищут баланс, корпус болтает. */
  private slide(p: Pose, t: number, w: number): void {
    const a = wobble(t * 2.2, 1), b = wobble(t * 2.6, 4), full = seg(w, 0.45, 0.95);
    p[C.lx] -= (0.06 + 0.05 * a) * full; p[C.rx] += (0.09 + 0.05 * b) * full;
    p[C.lz] += (-0.2 + 0.12 * a) * full; p[C.rz] += (0.2 + 0.1 * b) * full;
    p[C.lp] += 0.25 * full; p[C.rr] += 0.15 * full * b;
    p[C.lk] += 0.35 * full; p[C.rk] += 0.35 * full;
    p[C.hr] += 0.16 * a * w; p[C.sr] -= 0.24 * b * w; p[C.sw] += 0.25 * a * w; p[C.cr] += 0.14 * a * w;
    p[C.hx] += 0.05 * b * w;
  }

  /** Прыжок: толчок с вытягиванием, поджатые ноги в верхней точке, на спуске ноги тянутся к полу. */
  private airborne(p: Pose, t: number, f: CharacterFrame, hw: number): void {
    const w = this.airW, push = 1 - seg(this.jumpT, 0.05, 0.2), tuck = seg(f.vy, 6.2, 3) * seg(f.vy, -8, -1.2);
    const go = sat(this.speed / (MOVE.run * 0.8)), s = this.airSide, c = Math.cos(hw), sn = Math.sin(hw), sgn = this.back ? -1 : 1;
    const flail = seg(this.airT, 0.75, 1.2);
    for (let i = 0; i < 2; i++) {
      const o = i === 0 ? C.lx : C.rx, lead = (i === 0 ? 1 : -1) * s, side = i === 0 ? -1 : 1;
      const run = Math.sin(t * 17 + (i ? Math.PI : 0)) * flail;
      const fore = (lead > 0 ? -0.3 : 0.34) * go * sgn * (0.35 + 0.65 * tuck) - 0.12 * tuck * (1 - go) + run * 0.25;
      const y = push * 0.02 + tuck * (lead > 0 ? 0.36 : 0.25) + (1 - tuck) * (1 - push) * 0.05 + run * 0.08;
      const x = side * (0.03 + 0.05 * tuck), z = fore + push * 0.12 * go;
      const pitch = -0.95 * push - (lead > 0 ? 0.15 : 0.95) * tuck * (0.5 + 0.5 * go) - 0.25 * (1 - tuck) * (1 - push);
      p[o] += (x * c + z * sn - p[o]) * w; p[o + 1] += (y - p[o + 1]) * w; p[o + 2] += (z * c - x * sn - p[o + 2]) * w;
      p[o + 3] += (pitch - p[o + 3]) * w; p[o + 4] += (hw - side * 0.15 - p[o + 4]) * w; p[o + 6] += (0.18 + 0.2 * tuck - p[o + 6]) * w;
    }
    p[C.hp] -= (0.1 * tuck + 0.06 * push * go) * w;
    p[C.cp] -= 0.16 * tuck * w; p[C.sp] += 0.12 * push * w;
    p[C.hw] += 0.16 * s * go * tuck * w; p[C.cw] -= 0.22 * s * go * tuck * w;
    p[C.sr] += 0.12 * Math.sin(t * 13) * flail * w;
  }
}
const RUN: Stance = { lx: 0.045, lz: 0, lw: 0.05, rx: -0.045, rz: 0, rw: -0.05 };
const spot = { x: 0, z: 0 };
const legScale = (k: number) => 0.35 + 0.65 * k;
