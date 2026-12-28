import { CAPTCHA_DIM, PEE, PLAYER, sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { wrapAngle } from '../../shared/sim/math';
import { PROJECTILES } from '../../shared/sim/projectile';
import { BTN, eyeHeight, getAmmo } from '../../shared/sim/step';
import { TAUNTS } from '../../shared/taunts';
import { W, WEAPONS } from '../../shared/weapons';
import { arcClear, flightTime, peePitch, pitchTo, throwPitch, yawTo } from './aim';
import { KEEP, pickWeapon, settled, type FightView } from './arsenal';
import { safeStep, type Body } from './body';
import { ready, type Contact } from './senses';
import { chance, CRAZE_PEE, rint, rnd } from './skill';

/** Насмешка действует не сразу: столько надо простоять, чтобы она сработала. */
const MOCK_TICKS = sec(0.75);
/** Ближе этого базука калечит и хозяина. */
const ROCKET_SAFE = 5.7;
/** Ближе этого поливают и на бегу. Дальше — встал, дал очередь, перебежал: на ходу пули летят мимо. */
const STAND = 7;
/** За сколько тиков до выстрела бросать клавиши: столько гаснет полный ход. */
const BRAKE = 8;
/** Столько стоит без единого выстрела, прежде чем поискать место получше. */
const STUCK = sec(1.3);
/** Мокрый целится хуже, как и человек, которому залило экран: полностью облитый — в полтора раза. */
const soggy = (p: Player) => 1 + 0.5 * (p.wet / 100) ** 1.5;

/** Бой с одним врагом: куда целиться, как двигаться и когда жать на спуск. */
export class Fight {
  /** Обливает до этого тика. */
  peeUntil = 0;
  /** Кривляется перед живым врагом до этого тика. */
  mockUntil = 0;
  private strafe = 1;
  private strafing = true;
  private strafeUntil = 0;
  private hop = false;
  private crouchUntil = 0;
  private direct = false;
  private stepOk = true;
  private weaponUntil = 0;
  private aimHead = false;
  private friendAhead = false;
  private burstShots = 0; private burstMax = 8; private burstRest = 0; private lastShots = 0;
  private heavy = false;
  private throwing: 'mug' | 'captcha' | null = null;
  private throwUntil = 0;
  /** Бросить не вышло (потолок, косяк) — какое-то время не пробуем. */
  private throwRest = 0;
  /** Своя капча слепит и хозяина: пока не рванула, вперёд не лезем. */
  private flashUntil = 0;
  private hang = 12;
  /** Враг далеко, а ствол вот-вот выстрелит: стоим, ноги никуда не несут. */
  private still = false;
  private stillFrom = 0; private stillShots = 0; private roamUntil = 0;
  /** Невыдержанный временами поливает и на бегу, а отступающий огрызается не останавливаясь. */
  private poised = true; private fleeing = false;
  private readonly view: FightView = { dist: 0, back: false, weak: false, grounded: true, blind: false, glass: false, above: false };

  constructor(private readonly b: Body) {}

  reset(): void {
    this.peeUntil = 0; this.mockUntil = 0; this.flashUntil = 0; this.strafeUntil = 0; this.crouchUntil = 0; this.weaponUntil = 0; this.burstRest = 0;
    this.throwing = null; this.throwRest = 0; this.still = false; this.roamUntil = 0;
  }

  /** Новый враг: заново решаем, чем и куда бить. */
  engage(): void {
    this.weaponUntil = 0;
    this.aimHead = chance(this.b.skill.headChance);
    this.hang = rint(6, 24);
  }

  /** Дистанция, разворот врага и прочее, от чего зависят решения. */
  private look(self: Player, foe: Contact): FightView {
    const v = this.view, p = foe.p;
    const dx = self.x - foe.x, dz = self.z - foe.z;
    v.dist = Math.hypot(dx, dz);
    v.back = foe.seen && (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / Math.max(v.dist, 0.01) < -0.15;
    v.weak = p.hp < 32;
    v.grounded = p.grounded;
    v.blind = p.blindT > CAPTCHA_DIM || p.taunt > 0;
    v.above = foe.y - self.y > 1.5;
    return v;
  }

  /** ownFeet: идти самому; false — ногами распоряжается отступление, а бой только целится. */
  plan(self: Player, foe: Contact, t: number, ownFeet: boolean): void {
    const b = this.b, k = b.skill, v = this.look(self, foe);
    const slow = (t + b.phase) % 8 === 0;
    if (slow) {
      const probe = b.nav.probe;
      this.direct = v.dist < 14 && probe.trace(self.x, self.y, self.z, foe.x, foe.z, b.world.broken, 0.22) && !probe.fell && Math.abs(probe.endY - foe.y) < 0.7;
      this.friendAhead = this.friendBetween(self, foe, v.dist);
      v.glass = v.dist > 0.5 && this.glassAhead(self, foe);
      this.temptations(self, foe, v, t);
    }
    if (t >= this.weaponUntil || (WEAPONS[b.slot].mag > 0 && getAmmo(self, b.slot) === 0 && self.reloadT === 0)) {
      const w = pickWeapon(self, v, k, b.who, b.world.kit);
      if (w !== b.slot) this.aimHead = chance(k.headChance);
      b.slot = w;
      this.weaponUntil = t + rint(50, 110);
    }
    this.aimAt(self, foe, v, t);
    this.brake(self, foe, v, t, ownFeet);
    if (ownFeet) this.feet(self, foe, v, t);
  }

  /** Решить, стоять ли в этот тик. */
  private brake(self: Player, foe: Contact, v: FightView, t: number, ownFeet: boolean): void {
    this.fleeing = !ownFeet;
    const still = ownFeet && this.halt(self, foe, v, t);
    if (!still || !this.still || self.shots !== this.stillShots) { this.stillFrom = t; this.stillShots = self.shots; }
    this.still = still;
    // Цель вроде видна, а выстрелить не выходит: косяк, край стола. Отойдём и попробуем снова.
    if (still && t - this.stillFrom > STUCK) { this.roamUntil = t + rint(30, 60); this.still = false; }
  }
  private halt(self: Player, foe: Contact, v: FightView, t: number): boolean {
    const w = this.b.slot;
    // С Рельсой останавливается и невыдержанный: на бегу из неё не стреляют вовсе.
    if (!ready(foe, t) || !(this.poised || w === W.RAIL) || this.friendAhead || foe.p.shieldT > 0 || !self.grounded || self.weapon !== w || self.drawT > BRAKE || self.reloadT > 0 || self.tiltT > 0) return false;
    if (this.throwing || t < Math.max(this.flashUntil, this.peeUntil, this.roamUntil) || v.dist < KEEP[w][0] || v.dist > (w === W.HALLU ? 12 : KEEP[w][1] * 1.6)) return false;
    // Между выстрелами и очередями бегаем, к следующим успеваем встать.
    switch (w) {
      case W.TOKEN: return v.dist > STAND && t >= this.burstRest - BRAKE;
      case W.HALLU: return v.dist > STAND && self.cdT < BRAKE;
      case W.RAIL: return v.dist > STAND && self.cdT < BRAKE * 2;
      // Дариолет и вблизи мажет на ходу: шаг вбок сразу после выстрела, а к следующему пора замереть.
      case W.DARIOLET: return v.dist > 4 && self.cdT < BRAKE && self.bloom < 0.05;
      default: return false;
    }
  }

  /** Мелкие пакости: кружка, капча, струя. Проверяются несколько раз в секунду. */
  private temptations(self: Player, foe: Contact, v: FightView, t: number): void {
    const b = this.b, k = b.skill, p = foe.p;
    if (this.throwing || t < this.peeUntil || p.shieldT > 0) return;
    if (foe.seen && v.dist < 4.1 && Math.abs(foe.y - self.y) < 1.6 && self.bladder > PEE.minToStart + 20 && self.hp > 28) {
      const urge = b.who.peeLove * (0.03 + (v.back ? 0.35 : 0) + (v.weak ? 0.16 : 0) + (v.blind || p.tiltT > 0 ? 0.4 : 0) + (p.hp < 14 ? 0.2 : 0));
      if (chance(urge) || b.who.craze === CRAZE_PEE) { this.peeUntil = t + rint(60, 140); return; }
    }
    // Враг отвернулся, ослеп или возится с магазином: осмеять в упор, чтобы словил тильт.
    if (foe.seen && !v.weak && v.dist > 3.5 && v.dist < 10 && self.grounded && p.tiltT === 0 && t - foe.since > foe.react
      && (v.back || v.blind || p.reloadT > 50) && chance((b.who.toxicity - 0.3) * 0.16)) {
      b.taunt = TAUNTS[rint(0, TAUNTS.length - 1)].id;
      this.mockUntil = t + MOCK_TICKS;
      return;
    }
    if (t < this.throwRest) return;
    const idleHands = self.reloadT > 25 || self.cdT > 30 || !foe.seen;
    if (self.mugT === 0 && v.dist > 4.5 && v.dist < 16 && chance(k.throwChance * (idleHands ? 0.4 : 0.05))) { this.windUp(self, foe, 'mug', v.dist, t); return; }
    if (self.capT === 0 && v.dist > 8.8 && v.dist < 17) {
      let crowd = 0;
      for (const c of b.senses.contacts) if (Math.hypot(c.x - foe.x, c.z - foe.z) < 6) crowd++;
      if (chance(k.throwChance * (0.05 + (crowd - 1) * 0.12 + (idleHands ? 0.12 : 0)))) this.windUp(self, foe, 'captcha', v.dist, t);
    }
  }

  /** Замах: дуга должна быть свободна ещё до того, как бот отведёт прицел от врага. */
  private windUp(self: Player, foe: Contact, what: 'mug' | 'captcha', d: number, t: number): void {
    const eye = self.y + eyeHeight(self), pitch = throwPitch(what, d, foe.y + 0.6 - eye);
    this.throwRest = t + 100;
    if (Number.isNaN(pitch) || !arcClear(this.b.world, what, self.x, eye, self.z, yawTo(foe.x - self.x, foe.z - self.z), pitch, d)) return;
    this.throwing = what; this.throwUntil = t + 45;
  }

  private aimAt(self: Player, foe: Contact, v: FightView, t: number): void {
    const b = this.b, k = b.skill, def = WEAPONS[b.slot], p = foe.p;
    const eye = self.y + eyeHeight(self);
    let x = foe.x, z = foe.z, y = foe.y + (p.crouch ? 0.62 : 1.08);
    if (foe.head && (this.aimHead || !foe.chest) && def.kind !== 'melee') y = foe.y + eyeHeight(p) + (foe.chest ? 0 : 0.03);
    let settle = Math.max(0, t - foe.since - foe.react);
    if (this.throwing) {
      const what = this.throwing, dy = foe.y + 0.6 - eye;
      let d = v.dist, pitch = throwPitch(what, d, dy);
      if (!Number.isNaN(pitch)) {
        const time = flightTime(what, d, pitch) * k.follow;
        x += foe.vx * time; z += foe.vz * time;
        d = Math.hypot(x - self.x, z - self.z);
        pitch = throwPitch(what, d, dy);
      }
      if (Number.isNaN(pitch) || t > this.throwUntil) this.throwing = null;
      else {
        b.yaw = yawTo(x - self.x, z - self.z); b.pitch = pitch; b.rateYaw = 0; b.calm = 1; b.sigma = k.errEnd;
        return;
      }
    }
    if (def.kind === 'projectile') {
      const time = v.dist / PROJECTILES.rocket.speed * k.follow;
      x += foe.vx * time; z += foe.vz * time;
      // Под ноги: промах рядом всё равно накроет взрывом.
      if (p.grounded && foe.chest && foe.y < self.y + 0.6) y = foe.y + 0.12;
      settle += 20;
    }
    const dx = x - self.x, dz = z - self.z, d2 = Math.max(0.6, dx * dx + dz * dz);
    b.yaw = yawTo(dx, dz); b.pitch = pitchTo(dx, y - eye, dz); b.calm = 1;
    if (t < this.peeUntil) b.pitch = peePitch(v.dist, foe.y - self.y + 0.75);
    b.rateYaw = ready(foe, t) ? ((foe.vx - self.vx) * dz - dx * (foe.vz - self.vz)) / d2 : 0;
    let sigma = k.errEnd + (k.errStart - k.errEnd) * Math.exp(-settle / k.settle);
    sigma *= 1 + Math.min(1.2, Math.abs(b.rateYaw)) * 0.5;
    if (self.tiltT > 0) sigma *= 1.7;
    if (!self.grounded) sigma *= 1.35;
    if (self.zoom) sigma *= 0.4;
    if (p.crouch) sigma *= 0.95;
    b.sigma = sigma * soggy(self);
  }

  private feet(self: Player, foe: Contact, v: FightView, t: number): void {
    const b = this.b, k = b.skill, def = WEAPONS[b.slot], melee = def.kind === 'melee';
    let [near, far] = KEEP[b.slot] as [number, number];
    if (t < this.peeUntil) { near = 1.2; far = 2.4; }
    else if (b.who.craze === CRAZE_PEE && self.bladder > 45 && v.dist < 15) { near = 1.2; far = 3; }
    // Смелые давят, осторожные держатся на краю дальности.
    else if (!melee) far *= 1.25 - b.who.aggression * 0.55;
    if (self.tiltT > 0) { near *= 0.4; far *= 0.6; }
    const ax = (foe.x - self.x) / Math.max(v.dist, 0.01), az = (foe.z - self.z) / Math.max(v.dist, 0.01);
    if (t >= this.strafeUntil) {
      this.strafeUntil = t + rint(16, 52);
      if (chance(0.7)) this.strafe = -this.strafe;
      this.strafing = chance(melee ? (v.dist > 4 ? 0.5 : 0.15) : k.strafe);
      this.poised = chance(k.poise);
      this.hop = v.dist > 2 && v.dist < STAND && b.slot !== W.RAIL && b.slot !== W.DARIOLET && chance(k.hop);
      if (!melee && v.dist > 11 && k.burst > 0 && chance(0.16)) this.crouchUntil = t + rint(25, 60);
    }
    if (this.still) { if (t < this.crouchUntil) b.keys |= BTN.CROUCH; if (b.mover.goal >= 0) b.mover.stop(); return; }
    const appr = t < this.flashUntil ? (v.dist < 10 ? -1 : 0) : v.dist > far ? 1 : v.dist < near ? -1 : 0;
    if (appr > 0 && !this.direct) {
      if ((t + b.phase) % 10 === 0) b.mover.go(b.nav.nodeAt(foe.x, foe.y, foe.z, 4), t, 2.4);
      b.mover.update(self, t);
      b.moveX = b.mover.dx; b.moveZ = b.mover.dz;
      if (b.mover.jump) b.keys |= BTN.JUMP;
      b.sprint = v.dist > far * 1.4;
      return;
    }
    if (b.mover.goal >= 0) b.mover.stop();
    let mx = ax * appr, mz = az * appr;
    if (this.strafing) { mx += -az * this.strafe; mz += ax * this.strafe; }
    if ((t + b.phase) % 6 === 0) {
      this.stepOk = safeStep(b, self, mx, mz, 1.15);
      if (!this.stepOk) {
        this.strafe = -this.strafe; this.strafing = true;
        this.strafeUntil = t + rint(14, 30);
        this.stepOk = safeStep(b, self, -az * this.strafe, ax * this.strafe, 1.0);
      }
    }
    if (!this.stepOk && !melee) return;
    b.moveX = mx; b.moveZ = mz;
    b.sprint = appr > 0 && (melee || v.dist > far * 1.3);
    if (this.hop && self.grounded) { b.keys |= BTN.JUMP; this.hop = false; }
    if (t < this.crouchUntil) b.keys |= BTN.CROUCH;
  }

  /** После доворота прицела: жать ли на спуск. */
  trigger(self: Player, foe: Contact, t: number): void {
    const b = this.b, p = foe.p, v = this.view, off = b.aim.off;
    if (!p.alive || p.shieldT > 0 || t - foe.since < foe.react) return;
    if (this.throwing) {
      const bit = this.throwing === 'mug' ? BTN.MUG : BTN.CAPTCHA;
      if (off < 0.05 + b.skill.errEnd && !(self.btn & bit) && self.swingT === 0) {
        const what = this.throwing;
        this.throwing = null;
        if (arcClear(b.world, what, self.x, self.y + eyeHeight(self), self.z, b.aim.yaw, b.aim.pitch, v.dist)) {
          b.keys |= bit;
          if (what === 'captcha') this.flashUntil = t + 85;
        }
      }
      return;
    }
    if (t < this.peeUntil) {
      // Жертва обернулась и отстреливается — умный бот вспомнит, что у него есть оружие.
      const over = !foe.seen || v.dist > 5 || self.bladder <= 0.5 || (self.hp < b.skill.retreatHp && !v.back);
      if (over) this.peeUntil = 0;
      else if (off < 0.5) b.keys |= BTN.PEE;
      return;
    }
    if (self.weapon !== b.slot || self.drawT > 0) return;
    const def = WEAPONS[self.weapon], d = Math.max(0.5, v.dist);
    if (def.kind === 'melee') {
      if (self.shots !== this.lastShots) { this.lastShots = self.shots; this.heavy = chance(v.back || v.blind ? 0.6 : 0.25); }
      const reach = def.range - 0.1 + (foe.seen ? 0 : -9);
      if (d < reach && Math.abs(foe.y - self.y) < 1.7 && off < 0.7) b.keys |= this.heavy ? BTN.ALT : BTN.FIRE;
      return;
    }
    if (self.reloadT > 0 || this.friendAhead) return;
    // Враг только что нырнул за угол: ещё чуть-чуть поливаем вслед.
    if (!foe.seen && !(def.auto && t - foe.lastSeen < this.hang)) return;
    if (d > def.range) return;
    // Опытный ждёт, пока разброс сожмётся до ширины врага, стажёр частит.
    if (def.kind === 'hitscan' && (self.weapon === W.DARIOLET || (d > STAND && this.poised && !this.fleeing)) && !settled(self, d, 0.36 + (1 - b.skill.sense))) return;
    let tol = Math.max(0.028, 0.4 / d);
    switch (self.weapon) {
      case W.RAIL: {
        const far = d > 9;
        if (far) b.keys |= BTN.ALT;
        // Стажёр дёргает спуск, едва перекрестие задело врага, опытный доводит.
        tol = Math.max(0.007, 0.2 / d) * (2 - b.skill.sense);
        if (far && (!self.zoom || Math.hypot(self.vx, self.vz) > 1.3)) return;
        break;
      }
      case W.HALLU: if (d > 15) return; tol = Math.max(0.05, 0.5 / d); break;
      case W.DIFFUSER: if (d < ROCKET_SAFE || !this.muzzleClear(self)) return; tol = 0.05; break;
      case W.COOLER: tol = 0.7 / d; break;
      case W.DARIOLET: tol = Math.max(0.018, 0.28 / d); break;
      case W.TOKEN: {
        if (d > 24 && b.skill.sense > 0.7) b.keys |= BTN.ALT;
        if (self.shots !== this.lastShots) { this.lastShots = self.shots; this.burstShots++; }
        if (t < this.burstRest) return;
        if (b.skill.burst > 0 && d > 10 && this.burstShots >= this.burstMax) {
          this.burstShots = 0; this.burstMax = b.skill.burst + rint(-2, 4);
          // Вдох — и перебежка, если враг далеко.
          this.burstRest = t + (d > STAND ? rint(16, 28) : rint(8, 16));
          return;
        }
        break;
      }
    }
    if (off < tol) b.keys |= BTN.FIRE;
  }

  private friendBetween(self: Player, foe: Contact, d: number): boolean {
    if (d < 1) return false;
    const dx = (foe.x - self.x) / d, dz = (foe.z - self.z) / d, slope = (foe.y - self.y) / d;
    for (const p of this.b.dir.players) {
      if (!p.alive || p.team !== self.team || p.id === self.id) continue;
      const rx = p.x - self.x, rz = p.z - self.z, along = rx * dx + rz * dz;
      if (along < 0.7 || along > d - 0.4 || Math.abs(rx * dz - rz * dx) > 0.42) continue;
      if (Math.abs(p.y - self.y - slope * along) < 1.5) return true;
    }
    return false;
  }

  private glassAhead(self: Player, foe: Contact): boolean {
    const eye = self.y + eyeHeight(self);
    const dx = foe.x - self.x, dy = foe.y + 1 - eye, dz = foe.z - self.z, l = Math.hypot(dx, dy, dz);
    const hit = this.b.world.ray(self.x, eye, self.z, dx / l, dy / l, dz / l, l);
    return !!hit && this.b.world.glassOf[hit.box] >= 0;
  }

  /** Перед базукой ничего близкого: ни стены, ни стекла, ни своего. */
  private muzzleClear(self: Player): boolean {
    const b = this.b, c = Math.cos(b.aim.pitch), eye = self.y + eyeHeight(self);
    const dx = -Math.sin(b.aim.yaw) * c, dy = Math.sin(b.aim.pitch), dz = -Math.cos(b.aim.yaw) * c;
    if (b.world.ray(self.x, eye, self.z, dx, dy, dz, ROCKET_SAFE)) return false;
    return !(b.senses.ally && b.senses.allyDist < 3.5 && Math.abs(wrapAngle(yawTo(b.senses.ally.x - self.x, b.senses.ally.z - self.z) - b.aim.yaw)) < 0.6);
  }
}

/** Самый важный из видимых врагов. Щит возрождения — повод выбрать кого-нибудь другого. */
export function pickFoe(b: Body, self: Player, current: Contact | null, hurtBy: string, t: number): Contact | null {
  let best: Contact | null = null, bs = -Infinity;
  for (const c of b.senses.contacts) {
    if (!ready(c, t) && !(c === current && t - c.lastSeen < 26)) continue;
    const d = Math.hypot(c.x - self.x, (c.y - self.y) * 1.3, c.z - self.z);
    const s = 40 / (d + 6) + (c === current ? 1.3 : 0) + (c.id === hurtBy ? 1.4 : 0) + (c.p.hp < 35 ? 0.8 : 0)
      + (c.seen ? 1 : 0) - (c.p.shieldT > 0 ? 7 : 0) + rnd(0, 0.2);
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}

export const headY = (p: { y: number; crouch: boolean }) => p.y + (p.crouch ? PLAYER.crouchEye : PLAYER.eye);
