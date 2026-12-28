/** Бой напарника с мобами: кого бить, куда целиться, из чего и как при этом двигаться. */
import { CAPTCHA_DIM, PLAYER, sec } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { clamp } from '../../../shared/sim/math';
import { PROJECTILES } from '../../../shared/sim/projectile';
import { BTN, currentSpread, eyeHeight, GEAR, getAmmo, getSpare, hasRounds } from '../../../shared/sim/step';
import { MOB, mobPoint, nearMob, rayMob, type HitPart } from '../../../shared/story/mobs';
import { TAUNTS } from '../../../shared/taunts';
import { W, WEAPONS } from '../../../shared/weapons';
import { Aim, arcClear, flightTime, peePitch, pitchTo, throwPitch, yawTo } from '../../bots/aim';
import { chance, rint, type Skill } from '../../bots/skill';
import type { MobBody } from '../api';
import type { Mobs } from '../host';
import type { Ground } from './ground';

/** Что напарник знает об одном мобе. */
export interface Foe {
  readonly m: MobBody;
  seen: boolean;
  /** Когда заметил и сколько тиков соображает. */
  since: number; react: number; lastSeen: number;
  /** До ближайшей поверхности тела, м. */
  gap: number;
  /** Куда целимся, насколько велика цель и во сколько раз там больнее. */
  x: number; y: number; z: number; size: number; mult: number; part: number;
  /** Между нами щит. */
  shield: boolean;
}

/** Кого убирать первым: начальник бодрит остальных, спамер слепит, тролль бьёт издалека. */
const URGENT: Record<string, number> = { chief: 1.3, troll: 1.2, spammer: 0.9, turret: 0.5, drone: 0.4, top: 0.3 };
/** Дальности: [начало, полная сила с, полная сила до, конец]. */
const REACH: readonly (readonly [number, number, number, number])[] = [[0, 2.5, 22, 60], [-1, 0, 6.5, 15], [6, 14, 80, 180], [6.2, 8, 24, 42], [0, 1.5, 8, 11.5], [-1, 0, 2.3, 4], [1.5, 5, 18, 36]];
/** Какую дистанцию держать с этим оружием. */
const KEEP: readonly (readonly [number, number])[] = [[6, 17], [2.2, 5.5], [12, 40], [8.5, 20], [3, 7.5], [0, 1.1], [5, 18]];
const SCAN = 6;
/** Ближе этого базука калечит и хозяина. */
const ROCKET_SAFE = 5.9;
const SIGHT = 75;
/** Ближе этого поливают и на бегу. Дальше — встал, дал очередь, перебежал: на ходу пули летят мимо. */
const STAND = 7;
/** За сколько тиков до выстрела бросать клавиши: столько гаснет полный ход. */
const BRAKE = 8;
/** Столько стоит без единого выстрела, прежде чем поискать место получше. */
const STUCK = sec(1.3);

const pool: HitPart[] = [];
/** О ком уже сказали, что скорость сломана: одного раза на моба хватит. */
const told = new WeakSet<MobBody>();
const fit = (w: number, d: number) => { const [a, b, c, e] = REACH[w]; return d <= a || d >= e ? 0 : d < b ? (d - a) / (b - a) : d > c ? (e - d) / (e - c) : 1; };
/** Разброс сжался до цели такой полуширины. Осмеянный палит не глядя, а на тросе и в полёте не остановиться. */
const steady = (p: Player, d: number, half: number) => p.tiltT > 0 || p.ride > 0 || (!p.grounded && (p.gear & GEAR.JET) > 0) || currentSpread(p) < Math.max(WEAPONS[p.weapon].spread + 0.014, half / d);
/** Сколько выстрелов осталось из полного боекомплекта, 0..1. */
export const stock = (p: Player, w: number) => (getAmmo(p, w) + getSpare(p, w)) / (WEAPONS[w].mag * WEAPONS[w].mags);

export class Gunner {
  readonly foes = new Map<string, Foe>();
  foe: Foe | null = null;
  /** Чем занять руки. */
  slot: number = W.TOKEN;
  /** Куда хочет двигаться в бою. */
  wx = 0; wz = 0; sprint = false; hop = false;
  // заказ прицелу
  yaw = 0; pitch = 0; rate = 0; sigma = 0.02;
  keys = 0;
  /** Последний раз видел врага. */
  sawAt = -1e9;
  /** Враг далеко, а ствол вот-вот выстрелит: стоим, ноги никуда не несут. */
  still = false;
  private stillFrom = 0; private stillShots = 0; private roamUntil = 0;

  private weaponUntil = 0;
  private strafe = 1; private strafing = true; private strafeUntil = 0;
  private headFirst = false;
  private burst = 0; private burstMax = 9; private burstRest = 0; private lastShots = 0;
  private peeUntil = 0;
  private throwing: 'mug' | 'captcha' | null = null; private throwUntil = 0; private throwRest = 0;
  /** Своя капча слепит и хозяина: пока не рванула, вперёд не лезем. */
  private flashUntil = 0;
  private crowd = 0;

  constructor(private readonly ground: Ground, private readonly mobs: Mobs, private readonly aim: Aim, private readonly skill: Skill, private readonly phase: number,
    /** Рядом живые люди: стреляем с ленцой, чтобы подвиги доставались им. */ private readonly shy: () => boolean,
    private readonly trouble: (text: string) => void) {}

  reset(): void { this.foes.clear(); this.foe = null; this.peeUntil = 0; this.throwing = null; this.weaponUntil = 0; this.flashUntil = 0; this.still = false; }

  // ───────────── глаза ─────────────

  look(self: Player, t: number, guard: Player | null): void {
    this.scan(self, t, guard);
    const still = !!this.foe && this.halt(self, this.foe, t);
    if (!still || !this.still || self.shots !== this.stillShots) { this.stillFrom = t; this.stillShots = self.shots; }
    // Цель вроде видна, а выстрелить не выходит: косяк, край ящика. Отойдём и попробуем снова.
    if (still && t - this.stillFrom > STUCK) { this.roamUntil = t + rint(30, 60); this.still = false; return; }
    this.still = still;
  }
  private scan(self: Player, t: number, guard: Player | null): void {
    if ((t + this.phase) % SCAN === 0) {
      const eye = self.y + eyeHeight(self), blind = self.blindT > CAPTCHA_DIM;
      for (const m of this.mobs.list) {
        if (!m.alive || m.s.flags & (MOB.ALLY | MOB.SAFE) || this.lame(m)) { this.foes.delete(m.id); continue; }
        const flat = Math.hypot(m.s.x - self.x, m.s.z - self.z);
        let f = this.foes.get(m.id);
        if ((blind && (!f || t - f.lastSeen > sec(2.5))) || (flat > SIGHT && !m.def.boss)) { if (f) f.seen = false; continue; }
        if (!f) { f = { m, seen: false, since: 0, react: 0, lastSeen: -1e9, gap: flat, x: 0, y: 0, z: 0, size: 0.3, mult: 1, part: -1, shield: false }; this.foes.set(m.id, f); }
        f.gap = m.def.boss || m.def.half > 0.7 ? nearMob(m.def, m.s, self.x, self.y + 1, self.z).dist : Math.max(0, Math.hypot(flat, m.s.y - self.y) - m.def.half);
        const seen = this.pickPart(self, eye, f);
        if (seen && !f.seen && t - f.lastSeen > sec(1.2)) { f.since = t; f.react = Math.round(rint(this.skill.reactMin, this.skill.reactMax) * (1 + Math.min(0.5, flat / 80))); }
        f.seen = seen;
        // С рекламой на пол-экрана бьёт туда, где только что был враг, и новых не замечает.
        if (seen && !blind) f.lastSeen = t;
      }
      for (const [id, f] of this.foes) if (!f.m.alive || t - f.lastSeen > sec(8)) this.foes.delete(id);
      this.choose(self, t, guard);
    }
    const f = this.foe;
    if (!f) return;
    if (!f.m.alive || f.m.s.flags & (MOB.ALLY | MOB.SAFE) || this.lame(f.m)) { this.foes.delete(f.m.id); this.foe = null; return; }
    if (f.seen) { this.sawAt = t; this.track(f); }
  }

  /** Скорость моба «не число» — ошибка в его ходьбе. Возьмёшь такую в упреждение, и взгляд бота станет «не числом» навсегда: он больше не сделает ни шагу. Не целимся, но и не молчим. */
  private lame(m: MobBody): boolean {
    if (!Number.isNaN(m.vx + m.vy + m.vz)) return false;
    if (!told.has(m)) {
      told.add(m);
      this.trouble(`MOB_SPEED_NAN: у моба «${m.def.key}» скорость не число`);
      console.error(`MOB_SPEED_NAN: моб ${m.def.key} (${m.id}) в (${m.s.x.toFixed(2)}, ${m.s.y.toFixed(2)}, ${m.s.z.toFixed(2)}): скорость не число, напарники в него не целятся`);
    }
    return true;
  }
  /** Самая больная из видимых зон. Щит поверх неё — повод зайти сбоку. */
  private pickPart(self: Player, eye: number, f: Foe): boolean {
    const { world } = this.ground, { def, s } = f.m;
    pool.length = 0;
    def.parts(s, pool);
    const n = pool.length, first = f === this.foe && f.part >= 0 && f.part < n ? f.part : -1;
    let best = -1, bs = 0, shield = false, tries = 0;
    const list = pool.slice();
    // Больших боссов осматриваем не целиком: лучи недёшевы, а зон у них десятки.
    const order = list.map((_, i) => i).filter((i) => list[i].mult > 0 && !list[i].shield).sort((a, b) => this.worth(list[b], b === first, def.boss) - this.worth(list[a], a === first, def.boss));
    for (const i of order) {
      if (++tries > (def.boss ? 9 : 3)) break;
      const h = list[i], [x, y, z] = mobPoint(s, h.x, h.y, h.z), dx = x - self.x, dy = y - eye, dz = z - self.z, d = Math.hypot(dx, dy, dz);
      if (d > SIGHT * 2 || !world.sees(self.x, eye, self.z, x, y, z)) continue;
      const hit = d > 0.1 ? rayMob(def, s, self.x, eye, self.z, dx / d, dy / d, dz / d, d + 1) : null, front = hit ? list[hit.part] : h;
      const covered = !!front?.shield && !!(s.flags & MOB.SHIELD);
      if (covered) { shield = true; if (best < 0) { best = i; } continue; }
      const v = this.worth(front.mult < h.mult ? front : h, i === first, def.boss);
      if (v <= bs) continue;
      best = i; bs = v;
    }
    if (best < 0) return false;
    f.part = best; f.shield = shield && bs === 0;
    this.place(f, list[best]);
    return true;
  }
  private worth(h: HitPart, same: boolean, boss?: boolean): number {
    const size = h.r ?? Math.min(h.hx!, h.hy!);
    return h.mult * (h.crit ? (boss ? 1.8 : this.headFirst ? 1.6 : 0.5) : 1) * Math.min(1, 0.35 + size) * (same ? 1.25 : 1);
  }
  private place(f: Foe, h: HitPart): void {
    [f.x, f.y, f.z] = mobPoint(f.m.s, h.x, h.y, h.z);
    f.size = h.r ?? Math.min(h.hx!, h.hy!); f.mult = h.mult;
  }
  /** Между осмотрами ведём ту же зону: моб поворачивается и бежит. */
  private track(f: Foe): void {
    pool.length = 0;
    f.m.def.parts(f.m.s, pool);
    const h = pool[f.part];
    if (h) this.place(f, h);
  }

  private choose(self: Player, t: number, guard: Player | null): void {
    let best: Foe | null = null, bs = -Infinity;
    this.crowd = 0;
    for (const f of this.foes.values()) {
      if (f.gap < 9 && f.seen) this.crowd++;
      if ((!f.seen && !(f === this.foe && t - f.lastSeen < 40)) || t - f.since < f.react) continue;
      const { m } = f, hurt = m.s.hp / m.s.maxHp;
      let s = 34 / (f.gap + 5) + (URGENT[m.def.key] ?? 0) + (f === this.foe ? 1.3 : 0) + (m.foe === self ? 0.7 : 0) + (1 - hurt) * 0.8 + (m.s.flags & MOB.STUN ? 0.9 : 0) - (f.shield ? 1.6 : 0) - (f.seen ? 0 : 1);
      if (m.def.boss) s += f.mult > 1.2 ? 3 : -0.6;
      if (guard && m.foe === guard) s += 1;
      if (guard && Math.hypot(m.s.x - guard.x, m.s.z - guard.z) < 5) s += 1;
      if (s > bs) { bs = s; best = f; }
    }
    if (best !== this.foe) { this.foe = best; this.weaponUntil = 0; this.headFirst = chance(this.skill.headChance + 0.12); this.throwing = null; this.peeUntil = 0; }
  }

  /** Сколько видимых врагов ближе r. */
  count(r: number): number { let n = 0; for (const f of this.foes.values()) if (f.seen && f.gap < r) n++; return n; }

  // ───────────── оружие ─────────────

  private pickWeapon(self: Player, f: Foe): number {
    const { def, s } = f.m, d = f.gap, electric = !!def.traits?.includes('electric'), armored = !!def.traits?.includes('armored'), stunned = !!(s.flags & MOB.STUN), tough = s.hp > 160;
    let near = 0;
    for (const o of this.foes.values()) if (o !== f && o.seen && Math.hypot(o.m.s.x - s.x, o.m.s.z - s.z) < 4) near++;
    let best = W.KEYBOARD as number, bs = 0.05;
    for (let w = 0; w < WEAPONS.length; w++) {
      const melee = !!WEAPONS[w].melee;
      if (!melee && !hasRounds(self, w)) continue;
      let v = fit(w, d);
      if (v <= 0) continue;
      switch (w) {
        case W.TOKEN: v *= armored && f.mult <= 1 ? 0.45 : 0.85; break;
        case W.HALLU: v *= armored && f.mult <= 1 ? 0.5 : 1.05; break;
        case W.RAIL: v *= tough ? 0.95 : s.hp > 60 ? 0.7 : 0.25; break;
        case W.DIFFUSER: v *= 0.25 + near * 0.35 + (f.shield ? 0.9 : 0) + (tough ? 0.5 : 0) + (armored ? 0.35 : 0); break;
        case W.COOLER: v *= electric && !stunned ? 1.25 : 0.3; break;
        // Семь тяжёлых пуль — на крепкую цель; мелочь дешевле выкосить очередью.
        case W.DARIOLET: v *= armored && f.mult <= 1 ? 0.5 : tough ? 0.95 : s.hp > 45 ? 0.85 : 0.5; break;
        // Пластиком с размаху щит ломается с одного удара, мелочь под ногами давим им же.
        case W.KEYBOARD: v *= f.shield ? 1.1 : s.hp < 60 && this.crowd < 4 ? 0.75 : def.boss ? 0.15 : 0.4; break;
      }
      if (f.shield && w !== W.DIFFUSER && !melee) v *= 0.35;
      if (!melee) {
        // Чем меньше осталось, тем охотнее берём другое; пустой ствол под носом у врага не перезаряжают.
        v *= 0.4 + 0.6 * Math.min(1, stock(self, w) * 1.6);
        if (getAmmo(self, w) === 0) v *= d < 7 && !def.boss ? 0.15 : 0.45;
      }
      if (w === this.slot) v *= 1.25;
      if (v > bs) { bs = v; best = w; }
    }
    // Щит впереди, до него шага три: подойти и врезать.
    if (f.shield && d < 5 && best !== W.DIFFUSER) best = W.KEYBOARD;
    return best;
  }
  /** Что нести, пока тихо: сперва то, что пора дозарядить. */
  rest(self: Player): void {
    if (self.reloadT > 0) return;
    for (const w of [W.TOKEN, W.HALLU, W.RAIL, W.DARIOLET, W.DIFFUSER]) if (getSpare(self, w) > 0 && getAmmo(self, w) < WEAPONS[w].mag * (w === self.weapon ? 0.75 : 0.4)) { this.slot = w; return; }
    this.slot = hasRounds(self, W.TOKEN) ? W.TOKEN : hasRounds(self, W.HALLU) ? W.HALLU : hasRounds(self, W.DARIOLET) ? W.DARIOLET : hasRounds(self, W.RAIL) ? W.RAIL : W.KEYBOARD;
  }

  // ───────────── ход боя ─────────────

  private halt(self: Player, f: Foe, t: number): boolean {
    const w = this.slot, def = WEAPONS[w];
    if (!f.seen || (f.shield && w !== W.DIFFUSER) || !self.grounded || self.weapon !== w || self.drawT > BRAKE || self.reloadT > 0 || t < Math.max(this.flashUntil, this.peeUntil, this.roamUntil)) return false;
    // Между выстрелами и очередями бегаем, к следующим успеваем встать.
    if (!(w === W.TOKEN ? t >= this.burstRest - BRAKE : w === W.RAIL ? self.cdT < BRAKE * 2 : w === W.DARIOLET ? self.cdT < BRAKE && self.bloom < 0.05 : (w === W.HALLU || w === W.DIFFUSER) && self.cdT < BRAKE)) return false;
    const [near, far] = KEEP[w];
    if (f.gap <= STAND) return w === W.DARIOLET && f.gap > Math.max(4, near);
    // Совсем далеко — сперва подбежать; в исполина попадёшь и на бегу.
    return f.gap < far * 1.6 && this.width(f) / f.gap < def.spread + def.spreadMove;
  }
  /** Какой разброс цель ещё прощает: полуширина с запасом, м. */
  private width(f: Foe): number { return f.size * 1.3; }

  /** free — ногами распоряжается бой; иначе только целимся. */
  plan(self: Player, t: number, free: boolean): void {
    const f = this.foe!;
    this.wx = this.wz = 0; this.sprint = this.hop = false; this.keys = 0;
    if ((t + this.phase) % 8 === 0) this.tricks(self, f, t);
    // Начал перезаряжать — дозаряди, если не прижали вплотную. До исполина то два метра, то тридцать: бот метался между пустыми стволами минутами.
    const dry = WEAPONS[this.slot].mag > 0 && getAmmo(self, this.slot) === 0 && self.reloadT === 0, loading = self.reloadT > 0 && self.weapon === this.slot && (!!f.m.def.boss || f.gap > 5);
    if (!loading && (t >= this.weaponUntil || dry)) {
      const w = this.pickWeapon(self, f), empty = WEAPONS[w].mag > 0 && getAmmo(self, w) === 0;
      // Менять пустой на пустой незачем, пока до врага достаёт и этот.
      if (!(dry && empty && getSpare(self, this.slot) > 0 && fit(this.slot, f.gap) > 0)) this.slot = w;
      this.weaponUntil = t + rint(40, 90);
    }
    this.point(self, f, t);
    if (free) this.feet(self, f, t);
  }

  /** Вода на электрику, капча в нейронок, кружка — просто так, от души. */
  private tricks(self: Player, f: Foe, t: number): void {
    const { def, s } = f.m, electric = !!def.traits?.includes('electric'), stunned = !!(s.flags & MOB.STUN);
    if (!f.seen || this.throwing || t < this.peeUntil) return;
    if (f.gap < 3.6 && self.bladder > 30 && !stunned && Math.abs(s.y - self.y) < 1.6 && self.hp > 25 && chance(electric ? 0.35 : 0.02)) { this.peeUntil = t + rint(45, 90); return; }
    if (t < this.throwRest) return;
    const busy = self.reloadT > 25 || self.cdT > 25;
    if (self.capT === 0 && f.gap > 8.3 && f.gap < 16) {
      let ai = 0;
      for (const o of this.foes.values()) if (o.seen && o.m.def.traits?.includes('ai') && !(o.m.s.flags & MOB.STUN) && Math.hypot(o.m.s.x - s.x, o.m.s.z - s.z) < 5.5) ai += o.m.def.key === 'turret' || o.m.def.boss ? 2 : 1;
      if (ai > 0 && chance(0.08 + ai * 0.16)) { this.wind(self, f, 'captcha', t); return; }
    }
    if (self.mugT === 0 && f.gap > 3.5 && f.gap < 15 && !f.shield && chance(busy ? 0.4 : 0.12)) this.wind(self, f, 'mug', t);
  }
  private wind(self: Player, f: Foe, what: 'mug' | 'captcha', t: number): void {
    const eye = self.y + eyeHeight(self), d = Math.hypot(f.x - self.x, f.z - self.z), y = what === 'captcha' ? f.m.s.y + 0.3 : f.y, pitch = throwPitch(what, d, y - eye);
    this.throwRest = t + 80;
    if (Number.isNaN(pitch) || !arcClear(this.ground.world, what, self.x, eye, self.z, yawTo(f.x - self.x, f.z - self.z), pitch, d)) return;
    this.throwing = what; this.throwUntil = t + 45;
  }

  private point(self: Player, f: Foe, t: number): void {
    const k = this.skill, def = WEAPONS[this.slot], eye = self.y + eyeHeight(self), { m } = f;
    let { x, y, z } = f;
    let dx = x - self.x, dz = z - self.z, flat = Math.hypot(dx, dz);
    const settle = Math.max(0, t - f.since - f.react);
    this.sigma = k.errEnd + (k.errStart - k.errEnd) * Math.exp(-settle / k.settle);
    if (this.throwing) {
      const what = this.throwing, ty = (what === 'captcha' ? m.s.y + 0.3 : y) - eye;
      let pitch = throwPitch(what, flat, ty);
      if (!Number.isNaN(pitch)) {
        const time = flightTime(what, flat, pitch) * k.follow;
        dx += m.vx * time; dz += m.vz * time; flat = Math.hypot(dx, dz); pitch = throwPitch(what, flat, ty);
      }
      if (Number.isNaN(pitch) || t > this.throwUntil) this.throwing = null;
      else { this.yaw = yawTo(dx, dz); this.pitch = pitch; this.rate = 0; this.sigma = k.errEnd; return; }
    }
    if (def.kind === 'projectile') {
      const time = flat / PROJECTILES.rocket.speed * k.follow;
      dx += m.vx * time; dz += m.vz * time;
      // Под ноги: промах рядом всё равно накроет взрывом. По великанам — прямо в тело.
      if (!m.def.boss && m.def.move !== 'fly' && f.gap > 6 && m.s.y < self.y + 0.8) y = m.s.y + 0.15;
    }
    if (def.melee) { y = Math.min(y, m.s.y + m.def.height * 0.75); y = clamp(y, self.y + 0.2, self.y + 2.6); }
    const d2 = Math.max(0.6, dx * dx + dz * dz);
    this.yaw = yawTo(dx, dz); this.pitch = pitchTo(dx, y - eye, dz);
    if (t < this.peeUntil) this.pitch = peePitch(Math.max(0.8, flat - m.def.half), m.s.y - self.y + Math.min(0.9, m.def.height * 0.6));
    this.rate = f.seen ? ((m.vx - self.vx) * dz - dx * (m.vz - self.vz)) / d2 : 0;
    this.sigma *= 1 + Math.min(1.2, Math.abs(this.rate)) * 0.5;
    if (self.tiltT > 0) this.sigma *= 1.7;
    if (!self.grounded && self.ride === 0) this.sigma *= 1.3;
    if (self.zoom) this.sigma *= 0.4;
  }

  private feet(self: Player, f: Foe, t: number): void {
    const { m } = f, melee = !!WEAPONS[this.slot].melee, boss = !!m.def.boss;
    let [near, far] = KEEP[this.slot] as [number, number];
    if (boss) { near = Math.max(near, 6); far = Math.max(far, 12); }
    if (t < this.peeUntil) { near = 0.8; far = 2; }
    if (f.shield && melee) { near = 0; far = 1.2; }
    // Раненый держится подальше, окружённый — отступает.
    if (self.hp < 40 && !melee) { near += 3; far += 4; }
    if (this.crowd > 2) near += 2;
    let ax = f.x - self.x, az = f.z - self.z;
    const d = Math.hypot(ax, az) || 1;
    ax /= d; az /= d;
    if (t >= this.strafeUntil) {
      this.strafeUntil = t + rint(20, 56);
      if (!f.shield && chance(0.65)) this.strafe = -this.strafe;
      this.strafing = chance(melee ? 0.2 : this.skill.strafe);
      this.hop = !melee && f.gap < STAND && this.slot !== W.RAIL && this.slot !== W.DARIOLET && chance(this.skill.hop * 0.6);
    }
    const appr = t < this.flashUntil ? (f.gap < 10 ? -1 : 0) : f.gap > far ? 1 : f.gap < near ? -1 : 0;
    // Щит: обходим по кругу, не меняя стороны, пока не увидим бок.
    const round = f.shield && !melee;
    if (this.still) return;
    let mx = ax * appr, mz = az * appr;
    if (this.strafing || round) { const k = round ? 1.6 : 1; mx += -az * this.strafe * k; mz += ax * this.strafe * k; }
    const l = Math.hypot(mx, mz);
    if (l < 0.01) return;
    if (!this.step(self, mx / l, mz / l)) {
      this.strafe = -this.strafe; this.strafeUntil = t + rint(16, 34);
      mx = -az * this.strafe; mz = ax * this.strafe;
      if (!this.step(self, mx, mz)) return;
      this.wx = mx; this.wz = mz;
      return;
    }
    this.wx = mx / l; this.wz = mz / l; this.sprint = appr > 0 && f.gap > far * 1.3;
  }
  private step(self: Player, x: number, z: number): boolean { return !self.grounded || this.ground.trace(self.x, self.y, self.z, self.x + x * 1.1, self.z + z * 1.1, 0.6); }

  /** После доворота прицела: жать ли на спуск. */
  trigger(self: Player, t: number): void {
    const f = this.foe!, off = this.aim.off, { m } = f;
    if (this.throwing) {
      const bit = this.throwing === 'mug' ? BTN.MUG : BTN.CAPTCHA;
      if (off < 0.05 + this.skill.errEnd && !(self.btn & bit) && self.swingT === 0) { this.keys |= bit; if (this.throwing === 'captcha') this.flashUntil = t + 85; this.throwing = null; }
      return;
    }
    if (t < this.peeUntil) {
      if (!f.seen || f.gap > 4.6 || self.bladder <= 0.5 || m.s.flags & MOB.STUN) this.peeUntil = 0;
      else if (off < 0.4) this.keys |= BTN.PEE;
      return;
    }
    if (self.weapon !== this.slot || self.drawT > 0) return;
    const def = WEAPONS[self.weapon], d = Math.max(0.5, Math.hypot(f.x - self.x, f.y - self.y - PLAYER.eye, f.z - self.z));
    if (def.melee) {
      const heavy = f.shield || m.s.hp > 60;
      if (f.gap < def.range - 0.15 && off < 0.6) this.keys |= heavy ? BTN.ALT : BTN.FIRE;
      return;
    }
    if (self.reloadT > 0 || !f.seen || d > def.range * (def.kind === 'stream' ? 0.9 : 1)) return;
    // В щит палить бессмысленно, разве что взрывом.
    if (f.shield && self.weapon !== W.DIFFUSER && f.gap > 3) return;
    if (def.kind !== 'stream' && (d > STAND || self.weapon === W.DARIOLET) && !steady(self, d, this.width(f))) return;
    let tol = Math.max(0.026, f.size / d);
    switch (self.weapon) {
      case W.RAIL:
        if (d > 9) { this.keys |= BTN.ALT; if (!self.zoom || Math.hypot(self.vx, self.vz) > 1.4) return; }
        tol = Math.max(0.008, f.size * 0.6 / d);
        break;
      case W.HALLU: if (f.gap > 14) return; tol = Math.max(0.06, f.size * 1.2 / d); break;
      case W.DIFFUSER: if (f.gap < ROCKET_SAFE || !this.muzzle(self)) return; tol = Math.max(0.05, f.size * 0.6 / d); break;
      case W.COOLER: tol = Math.max(0.08, f.size * 1.4 / d); break;
      case W.DARIOLET: tol = Math.max(0.018, f.size * 0.8 / d); break;
      case W.TOKEN:
        if (d > 24) this.keys |= BTN.ALT;
        if (self.shots !== this.lastShots) { this.lastShots = self.shots; this.burst++; }
        if (t < this.burstRest) return;
        // Палец устаёт: очередь, вдох, очередь. Вплотную жмут дольше.
        if (this.burst >= this.burstMax) { this.burst = 0; this.burstMax = this.skill.burst + rint(-2, 4) + (d < 7 ? 6 : 0); this.burstRest = t + (d > STAND ? rint(16, 28) : rint(8, 18)) * (this.shy() ? 2 : 1); return; }
        break;
    }
    if (off < tol) this.keys |= BTN.FIRE;
  }
  /** Перед базукой ничего близкого. */
  private muzzle(self: Player): boolean {
    const c = Math.cos(this.aim.pitch), dir: V3 = [-Math.sin(this.aim.yaw) * c, Math.sin(this.aim.pitch), -Math.cos(this.aim.yaw) * c];
    return !this.ground.world.ray(self.x, self.y + eyeHeight(self), self.z, dir[0], dir[1], dir[2], ROCKET_SAFE);
  }
}
export const anyTaunt = () => TAUNTS[rint(0, TAUNTS.length - 1)].id;
