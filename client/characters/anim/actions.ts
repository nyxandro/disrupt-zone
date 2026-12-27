/** Удары, бросок и то, что бывает сразу после выстрела: передёрнуть затвор, остудить рельсу, поправить базуку. */
import { WEAPONS } from '../../../shared/weapons';
import { edgeInPalm, gunPose, hand, type Ctx } from './ctx';
import { at, Clip, hump, plateau, seg, track, type Track } from './keys';
import { addPose, C, CHANNELS, makePose } from './pose';
import { LEFT } from './skeleton';

/** Удар: клип корпуса, дорожка оружия в системе груди; both — насколько левая ладонь держит дальнее ребро. Времена в секундах, контакт совпадает с тиком урона. */
interface Swing { body: Clip; gun: Clip; end: number; both?: Track }
const GUN = ['gx', 'gy', 'gz', 'gp', 'gw', 'gr'] as const;
const T = 1 / 60;

const KEY_HIT = 7 * T, KEY_HEAVY = 19 * T;

const SLASH_LEFT: Swing = {
  body: new Clip(['cw', 'sw', 'hw', 'cp', 'cr', 'hz', 'hy', 'dw', 'rz', 'ry', 'rp', 'Lp', 'Lr'], [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.045, -0.55, -0.3, -0.25, 0.08, -0.12, 0.05, 0.02, 0.1, 0, 0, 0, 0.5, -0.5],
    [KEY_HIT, 0.35, 0.22, 0.2, -0.16, 0.1, -0.12, -0.06, -0.05, -0.2, 0.04, -0.2, -0.3, -0.7],
    [0.2, 0.75, 0.35, 0.32, -0.2, 0.16, -0.13, -0.08, -0.12, -0.26, 0, -0.3, -0.7, -0.5],
    [0.32, 0.62, 0.28, 0.25, -0.14, 0.1, -0.1, -0.06, -0.08, -0.2, 0, -0.2, -0.5, -0.3],
    [0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]),
  gun: new Clip(GUN, [
    [0, 0.3, 0, -0.1, 1, -0.8, 0], [0.045, 0.4, 0.06, 0.02, 0.45, -1.8, -0.2], [KEY_HIT, 0.2, 0.17, -0.4, 0.16, -0.4, 0],
    [0.2, -0.22, 0.08, -0.32, -0.1, 1.5, 0.15], [0.32, -0.2, -0.04, -0.26, -0.05, 1.7, 0.1], [0.5, 0.1, -0.14, -0.26, 0.9, 0.5, 0]]),
  end: 0.5,
};
const SLASH_RIGHT: Swing = {
  body: new Clip(['cw', 'sw', 'hw', 'cp', 'cr', 'hz', 'hy', 'dw', 'lz', 'ly', 'lp', 'Lp', 'Lr'], [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.045, 0.75, 0.35, 0.25, -0.05, 0.12, 0.03, -0.02, -0.12, 0, 0, 0, 0.3, -0.2],
    [KEY_HIT, -0.05, -0.05, -0.05, -0.12, -0.08, -0.12, -0.05, 0.02, -0.18, 0.05, -0.1, 0.1, -0.9],
    [0.2, -0.6, -0.35, -0.3, -0.08, -0.2, -0.12, -0.05, 0.12, -0.24, 0, 0, -0.2, -1.1],
    [0.32, -0.5, -0.28, -0.22, -0.05, -0.12, -0.08, -0.04, 0.08, -0.18, 0, 0, -0.1, -0.7],
    [0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]),
  gun: new Clip(GUN, [
    [0, 0, -0.05, -0.26, 0.5, 1, 0], [0.045, -0.22, 0.04, -0.22, 0.35, 1.8, 0.3], [KEY_HIT, 0.12, 0.17, -0.42, 0.14, 0.05, 0],
    [0.2, 0.46, 0.14, -0.16, 0.15, -1.6, -0.2], [0.32, 0.42, 0.04, -0.14, 0.3, -1.45, -0.1], [0.5, 0.28, -0.12, -0.2, 1.1, -0.1, 0]]),
  end: 0.5,
};
/** Полотно лицом к врагу, поперёк груди: turn — куда смотрит дальний край (0 — влево, вверх растёт), lean — клавиши вверх (+) или вниз (−). */
const flat = (t: number, x: number, y: number, z: number, turn: number, lean: number) => [t, x, y, z, turn, Math.PI / 2, lean - Math.PI];
/** Двумя руками за оба ребра: занёс над головой и плашмя клавишами в лицо. Те же времена, что и из глаз. */
const SLAM: Swing = {
  body: new Clip(['cp', 'sp', 'hp', 'hy', 'hz', 'dp', 'sq', 'rz', 'ry', 'rp', 'lz'], [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.1, -0.08, -0.05, 0, -0.07, 0.03, 0, -0.05, 0, 0, 0, 0],
    [0.24, 0.2, 0.12, 0.04, 0.07, 0.04, 0.16, 0.08, -0.06, 0.08, -0.2, 0.02],
    [KEY_HEAVY, -0.26, -0.2, -0.08, -0.1, -0.15, 0.12, -0.07, -0.24, 0, 0, 0.05],
    [0.42, -0.42, -0.28, -0.14, -0.16, -0.18, 0.2, -0.03, -0.28, 0, 0, 0.06],
    [0.6, -0.3, -0.2, -0.1, -0.1, -0.12, 0.1, 0.02, -0.18, 0, 0, 0.04],
    [0.92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]),
  gun: new Clip(GUN, [
    flat(0, 0.24, -0.16, -0.3, 0.3, 0), flat(0.1, 0.2, -0.08, -0.38, 0, 0), flat(0.17, 0.2, 0.22, -0.42, 0, -0.2), flat(0.24, 0.2, 0.47, -0.3, 0, -0.8), flat(KEY_HEAVY, 0.2, 0.4, -0.32, 0, 0.35),
    flat(0.42, 0.2, 0.28, -0.3, 0, 0.4), flat(0.6, 0.2, 0.08, -0.34, 0, 0.3), [0.92, 0.28, -0.17, -0.18, 1.2, 0.2, 0]]),
  both: track(0, 0, 0.1, 1, 0.55, 1, 0.74, 0),
  end: 0.92,
};

const LIGHT = [SLASH_LEFT, SLASH_RIGHT] as const;
const THROW = new Clip(['cw', 'sw', 'hw', 'cp', 'cr', 'hz', 'dp', 'rp', 'lz', 'ly'], [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.055, 0.6, 0.3, 0.2, 0.2, 0.2, 0.05, 0, 0, 0, 0],
  [0.12, -0.35, -0.25, -0.15, -0.28, -0.12, -0.1, 0.1, -0.4, -0.12, 0.05],
  [0.22, -0.6, -0.35, -0.25, -0.34, -0.2, -0.12, 0.15, -0.5, -0.18, 0],
  [0.55, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]);
const ARM_X = track(0, -0.3, 0.055, -0.42, 0.12, -0.2, 0.24, 0.16, 0.4, 0.05), ARM_Y = track(0, 0, 0.055, 0.34, 0.12, 0.3, 0.24, -0.3, 0.4, -0.35), ARM_Z = track(0, -0.1, 0.055, 0.16, 0.12, -0.5, 0.24, -0.36, 0.4, -0.25);

export class Actions {
  private readonly d = makePose();
  private readonly from = makePose();
  private readonly toss = makePose();
  private cur: Swing | null = null;
  private time = 9; private fromW = 0;
  private combo = 0;
  /** Клавиатура уже была в руке; сколько от удара осталось, когда её сменил ствол. */
  private armed = false; private keep = 1;
  private throwT = 9;
  sinceShot = 9;
  private shotW = 0;
  /** Насколько тело занято ударом: гасит качание руки и жесты покоя. */
  busy = 0;
  /** Насколько левая рука отнята от оружия. */
  release = 0;

  reset(): void { this.cur = null; this.time = this.throwT = this.sinceShot = 9; this.busy = this.release = 0; this.combo = 0; this.armed = false; this.keep = 1; }
  shot(w: number): void { this.sinceShot = 0; this.shotW = w; }
  throwIt(): void { this.throwT = 0; }
  /** quick — прямо из-под ствола: такой удар всегда справа налево. */
  swing(heavy: boolean, quick: boolean): void {
    // Серия продолжается, если бить подряд; после паузы снова первый удар.
    this.combo = quick || this.time > 0.95 ? 0 : this.combo + 1;
    this.from.set(this.d); this.fromW = this.busy;
    this.cur = heavy ? SLAM : LIGHT[this.combo % LIGHT.length];
    this.time = 0; this.armed = false; this.keep = 1;
  }
  /** Идёт удар: клавиатура обязана быть в руке целиком, доставать её некогда. */
  get striking(): boolean { return this.cur !== null && this.keep === 1; }
  step(c: Ctx): void {
    this.time += c.dt; this.throwT += c.dt; this.sinceShot += c.dt;
    if (this.cur && this.time > this.cur.end) this.cur = null;
    // После удара по V возвращается ствол: им не машем, корпус спокойно доводит движение
    if (WEAPONS[c.f.weapon].melee) this.armed = true; else if (this.armed) this.keep = Math.max(0, this.keep - c.dt / 0.14);
    if (this.keep === 0) this.cur = null;
    const { cur, time } = this;
    this.busy = this.striking && cur ? Math.max(this.fromW * (1 - seg(time, 0, 0.05)), seg(time, 0, 0.045)) * (1 - seg(time, cur.end - 0.2, cur.end)) : 0;
    this.release = plateau(this.throwT, 0, 0.05, 0.36, 0.55);
    if (c.f.weapon === 2 && this.shotW === 2 && !c.f.zoom) this.release = Math.max(this.release, plateau(this.sinceShot, 0.3, 0.42, 0.95, 1.15));
  }

  body(c: Ctx): void {
    const { p } = c, { cur, d, time } = this;
    if (cur) {
      d.fill(0); cur.body.add(d, time); cur.gun.add(d, time);
      const k = seg(time, 0, 0.05);
      if (k < 1 && this.fromW > 0.01) for (let i = 0; i < CHANNELS; i++) d[i] = this.from[i] + (d[i] - this.from[i]) * k;
      gunPose(c, d[C.gx], d[C.gy], d[C.gz], d[C.gp], d[C.gw], d[C.gr], this.busy);
      // На бегу ноги бегут сами: выпад и подскок только сверху.
      const legs = 1 - c.loco.run * 0.85;
      for (let i = 0; i < C.gx; i++) p[i] += d[i] * (i >= C.lx && i <= C.rk ? legs : 1) * this.keep;
      p[C.sq] += d[C.sq] * this.keep;
      // Удар догоняет взгляд по вертикали.
      const aim = c.f.pitch * 0.35 * this.busy; p[C.cp] += aim;
    }
    if (this.throwT < 0.6) { this.toss.fill(0); THROW.add(this.toss, this.throwT); addPose(p, this.toss, 1); }
    const s = this.sinceShot;
    if (s > 1.4 || c.f.weapon !== this.shotW) return;
    if (this.shotW === 1) { // Передёрнул: ствол вверх на себя, потом резко вперёд
      const pull = plateau(s, 0.17, 0.27, 0.34, 0.48), push = hump(s, 0.36, 0.6);
      p[C.gp] += 0.3 * pull - 0.1 * push; p[C.gz] += 0.05 * pull - 0.05 * push; p[C.gr] += 0.28 * pull; p[C.gy] -= 0.03 * pull;
      p[C.cr] += 0.09 * pull; p[C.cw] -= 0.12 * pull - 0.08 * push; p[C.hy] -= 0.03 * pull;
    } else if (this.shotW === 2) { // Рельса раскалилась: опустил, помахал, подул
      const k = plateau(s, 0.32, 0.5, 0.95, 1.2) * (c.f.zoom ? 0 : 1);
      p[C.gp] -= 0.25 * k; p[C.gw] += 0.55 * k; p[C.gy] -= 0.06 * k; p[C.gr] -= 0.35 * k;
      p[C.dp] -= 0.35 * k; p[C.dw] += 0.25 * k; p[C.cp] -= 0.1 * k; c.mouth = Math.max(c.mouth, 0.35 * k);
    } else if (this.shotW === 3) { // Базука подпрыгнула — подкинул и поймал плечом
      const back = hump(s, 0, 0.42), hop = hump(s, 0.45, 0.72);
      p[C.hz] += 0.09 * back; p[C.sp] += 0.1 * back; p[C.gy] += 0.07 * hop; p[C.hy] -= 0.07 * hump(s, 0.42, 0.55) + 0.05 * hump(s, 0.66, 0.85); p[C.cr] += 0.1 * hop;
    }
  }

  hands(c: Ctx): void {
    if (this.cur?.both && this.striking) edgeInPalm(c, at(this.cur.both, this.time));
    if (this.throwT < 0.55) {
      const t = this.throwT, w = this.release;
      hand(c, LEFT, 'chest', at(ARM_X, t), at(ARM_Y, t), at(ARM_Z, t), w).aimElbow(-0.9, -0.3 + 0.8 * hump(t, 0, 0.16), 0.2, w).wrist(0, -0.5 * hump(t, 0, 0.1) + 0.7 * hump(t, 0.09, 0.3), 0, 0, w);
    } else if (this.shotW === 2 && c.f.weapon === 2 && this.release > 0.01) {
      const s = Math.sin(this.sinceShot * 26);
      hand(c, LEFT, 'gun', -0.12 + 0.05 * s, 0.3 + 0.03 * s, -0.42, this.release).aimElbow(-0.9, -0.2, 0.2, this.release).wrist(0.8, 0, 0, 0.5 * s, this.release);
    }
  }
}
