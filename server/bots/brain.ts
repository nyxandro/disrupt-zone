import { CAPTCHA_DIM, PLAYER, sec } from '../../shared/config';
import type { PickupKind } from '../../shared/maps/types';
import type { Player } from '../../shared/schema';
import { clamp } from '../../shared/sim/math';
import { BTN, eyeHeight, getAmmo, getSpare, type Cmd } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import { W, WEAPONS } from '../../shared/weapons';
import { MODES } from '../modes';
import { Aim, pitchTo, yawTo } from './aim';
import { ammoLeft, carryWeapon } from './arsenal';
import { safeStep, type Body } from './body';
import { directorFor } from './director';
import { Fight, headY, pickFoe } from './fight';
import { Leisure } from './leisure';
import { Mover } from './mover';
import { Senses, type Contact } from './senses';
import { chance, newPersona, rint, rnd, rollTaste, skillOf } from './skill';
import type { BotBrain, BotContext, BotLevel, CreateBotBrain } from './types';
import { Vandal } from './vandal';

/** Чем бот занят, когда его не отвлекают: гуляет, идёт по следу, бежит за дошираком, прячется, глумится. */
type Mode = 'roam' | 'hunt' | 'heal' | 'cover' | 'gloat';

const DECIDE = 6;
const HEAL_KINDS = new Set(['doshik', 'shawarma']), AMMO_KINDS = new Set(['ammo']);
/** Запас ниже этой доли — пора завернуть к ящику с токенами, если он по дороге; ниже этой доли всех патронов — идти к нему нарочно. */
const LOW = 0.4, DRY = 0.3;

class Brain implements BotBrain {
  private readonly b: Body;
  private readonly fight: Fight;
  private readonly leisure: Leisure;
  private readonly vandal: Vandal;
  /** Ответ переиспользуется: сервер читает его сразу. */
  private readonly cmd: Cmd = { buttons: 0, yaw: 0, pitch: 0, slot: 0, taunt: 0 };

  private mode: Mode = 'roam';
  private modeSince = 0;
  private foe: Contact | null = null;
  /** Кого последнего терял из виду: по его следу идём в режиме hunt. */
  private trail: Contact | null = null;
  private fresh = false;
  private spawnYaw = 0;
  private kills = 0;
  private hurtBy = ''; private hurtTick = -1e9; private hurtNews = false;
  private pickup = -1;
  private noRetreatUntil = 0;
  private noHealUntil = 0;
  private nextLapse = 0; private lapseUntil = 0;
  private panicUntil = 0; private panicX = 0; private panicZ = 0; private panicPee = false;
  private quietSince = 0;
  /** В укрытии: виден ли край, из-за которого придут. */
  private edge = false;

  constructor(level: BotLevel, world: World) {
    const skill = skillOf(level), dir = directorFor(world), phase = dir.phase();
    this.b = {
      skill, who: newPersona(skill), world, dir, nav: dir.nav, phase,
      senses: new Senses(world, dir, skill, phase), mover: new Mover(world, dir, phase), aim: new Aim(),
      keys: 0, slot: W.TOKEN, taunt: 0, moveX: 0, moveZ: 0, sprint: false,
      yaw: 0, pitch: 0, rateYaw: 0, calm: 1, sigma: 0,
    };
    this.fight = new Fight(this.b);
    this.leisure = new Leisure(this.b);
    this.vandal = new Vandal(this.b, this.leisure);
  }

  /** Для отладки: сколько раз бот застревал. */
  get stuck(): number { return this.b.mover.stuckTotal; }

  onSpawn(self: Player): void {
    const b = this.b;
    b.aim.reset(self.yaw);
    this.spawnYaw = self.yaw;
    b.senses.reset(); b.mover.reset(); this.fight.reset(); this.leisure.reset(); this.vandal.reset();
    rollTaste(b.who, b.skill);
    b.slot = carryWeapon(self, b.who, false, b.world.kit);
    this.mode = 'roam'; this.foe = null; this.trail = null; this.pickup = -1;
    this.kills = self.score.kills; this.hurtNews = false; this.hurtTick = -1e9;
    this.noRetreatUntil = 0; this.noHealUntil = 0; this.lapseUntil = 0; this.nextLapse = 0; this.panicUntil = 0; this.quietSince = 0;
    this.fresh = true;
  }

  onHurt(by: string, tick: number): void {
    this.hurtBy = by; this.hurtTick = tick; this.hurtNews = true;
  }

  think(self: Player, ctx: BotContext): Cmd {
    const b = this.b, t = ctx.tick, cmd = this.cmd;
    b.dir.begin(ctx);
    cmd.buttons = 0; cmd.taunt = 0; cmd.yaw = b.aim.yaw; cmd.pitch = b.aim.pitch; cmd.slot = b.slot;
    if (!self.alive) { this.fresh = false; return cmd; }
    if (!this.fresh) this.onSpawn(self);

    b.keys = 0; b.taunt = 0; b.moveX = b.moveZ = 0; b.sprint = false;
    b.yaw = b.aim.yaw; b.pitch = 0; b.rateYaw = 0; b.calm = 0.6; b.sigma = 0.012;

    if (ctx.state.phase === 'ended') {
      this.leisure.party(self, ctx.state.winner === self.team, t);
      return this.finish(self, t);
    }
    if (self.frozen) {
      this.leisure.gaze(t, this.spawnYaw);
      return this.finish(self, t);
    }
    const peace = ctx.state.phase !== 'playing';
    b.senses.update(self, b.aim.yaw, this.foe, t);
    if (!peace) { this.news(self, t); this.startle(self); }

    if (self.blindT > CAPTCHA_DIM && !peace) this.blinded(self, t);
    else {
      if ((t + b.phase) % DECIDE === 0 || (this.foe && !this.foe.p.alive)) this.decide(self, ctx, peace);
      if (this.stupor(self, t)) return this.finish(self, t);
      this.act(self, ctx);
    }
    return this.finish(self, t);
  }

  /** Новости с прошлого тика: попали в меня, убил я. */
  private news(self: Player, t: number): void {
    const b = this.b;
    if (this.hurtNews) {
      this.hurtNews = false;
      this.vandal.drop();
      const by = b.dir.players.find((p) => p.id === this.hurtBy);
      if (by && by.alive && by.team !== self.team && by.id !== self.id) {
        const known = b.senses.find(by.id);
        if (!known?.seen) {
          // Спину прострелили — понятно, с какой стороны, но не откуда именно; обернуться всё равно надо успеть.
          this.trail = b.senses.hear(self, by, by.x, by.y, by.z, t);
          if (this.mode === 'roam' || this.mode === 'gloat') { this.leisure.dropPlans(); this.to('hunt', t); }
        }
      }
    }
    if (self.score.kills < this.kills) this.kills = self.score.kills;
    if (self.score.kills > this.kills) {
      this.kills = self.score.kills;
      const corpse = this.foe ?? this.trail;
      let danger = false;
      for (const c of b.senses.contacts) if (c.seen && c !== corpse) danger = true;
      if (corpse && !corpse.p.alive && !danger && self.hp > 24 && this.leisure.victory(self, corpse, t)) { this.foe = null; this.trail = null; this.to('gloat', t); }
    }
  }

  /** Столкнулся нос к носу: стажёр подпрыгивает, и сразу видно, что он только что заметил. */
  private startle(self: Player): void {
    const { b } = this, c = b.senses.spotted;
    if (!c || Math.hypot(c.p.x - self.x, c.p.z - self.z) > 4.5 || !chance(b.skill.startle)) return;
    b.keys |= BTN.JUMP;
    b.aim.flick(rnd(-3, 3), rnd(1, 3));
  }

  private to(mode: Mode, t: number): void {
    if (mode === this.mode) return;
    this.b.mover.stuckRow = 0;
    this.vandal.drop();
    // Из глумления в погоню путь к трупу больше не нужен; на gloat путь уже проложен в victory.
    if (mode !== 'gloat') this.b.mover.stop();
    this.mode = mode; this.modeSince = t;
  }

  // ---- решения ----

  private decide(self: Player, ctx: BotContext, peace: boolean): void {
    const b = this.b, t = ctx.tick, k = b.skill;
    const before = this.foe;
    this.foe = peace ? null : pickFoe(b, self, before, t - this.hurtTick < 120 ? this.hurtBy : '', t);
    if (this.foe) {
      this.quietSince = t;
      this.vandal.drop();
      if (this.foe !== before) this.fight.engage();
      this.trail = this.foe;
      // Планы на прогулку после драки уже неактуальны: точка осталась в другом месте.
      this.leisure.dropPlans();
      if (this.mode === 'gloat') this.to('roam', t);
    }
    if (this.trail && !this.trail.p.alive) this.trail = null;

    // Пора лечиться?
    const angry = self.tiltT > 0;
    const hurt = self.hp < k.retreatHp && !angry && t > this.noRetreatUntil;
    if (this.mode !== 'heal' && !peace && t > this.noHealUntil && (hurt || (!this.foe && self.hp < 70))) {
      const i = this.findPickup(self, ctx, HEAL_KINDS, hurt ? 60 : 16);
      if (i >= 0) { this.pickup = i; this.leisure.dropPlans(); this.to('heal', t); } else if (hurt && this.foe && k.sense > 0.6 && this.mode !== 'cover') this.hide(self, this.foe, t);
      if (hurt) this.noRetreatUntil = t + sec(5);
    } else if (this.mode !== 'heal' && !peace && !this.foe && t > this.noHealUntil && ammoLeft(self, MODES[ctx.state.mode], b.world.kit).all < DRY) {
      const i = this.findPickup(self, ctx, AMMO_KINDS, 45);
      if (i >= 0) { this.pickup = i; this.leisure.dropPlans(); this.to('heal', t); }
    }

    switch (this.mode) {
      case 'heal': {
        const p = ctx.state.pickups[this.pickup];
        if (!p || !p.active || !this.needs(self, ctx, p.kind as PickupKind)) { this.pickup = -1; this.to('roam', t); break; }
        // Не добрался или пришёл, а взять не вышло: на время забываем о еде.
        if (b.mover.stuckRow > 2 || (b.mover.arrived && t - this.modeSince > 40)) { this.pickup = -1; this.noHealUntil = t + sec(6); this.to('roam', t); break; }
        b.mover.go(b.nav.nodeAt(p.x, p.y, p.z, 4), t);
        break;
      }
      case 'cover':
        if ((self.reloadT === 0 && t - this.modeSince > 30 && self.hp >= k.retreatHp) || t - this.modeSince > sec(3.5) || b.mover.stuckRow > 1) this.to(this.trail ? 'hunt' : 'roam', t);
        break;
      case 'gloat':
        if (!this.leisure.gloating) this.to('roam', t);
        break;
      case 'hunt': {
        const c = this.trail;
        if (!c || t - c.last > sec(6.5) || b.mover.stuckRow > 2 || (b.mover.arrived && !this.foe)) { this.trail = null; this.to('roam', t); break; }
        if (this.foe) { this.reloadInCover(self, this.foe, t); break; }
        if (this.vandal.busy || this.vandal.flush(self, c, t)) break;
        // Чуть дальше по ходу: беглец не стоит там, где пропал.
        const run = Math.min(1.2, (t - c.lastSeen) / 60);
        let n = b.nav.nodeAt(c.x + c.vx * run, c.y, c.z + c.vz * run, 3);
        if (n < 0) n = b.nav.nodeAt(c.x, c.y, c.z, 6);
        if (n < 0) { this.trail = null; this.to('roam', t); break; }
        b.mover.go(n, t, 3);
        break;
      }
      case 'roam':
        if (this.foe) { this.reloadInCover(self, this.foe, t); break; }
        if (this.vandal.busy || (this.trail && this.vandal.flush(self, this.trail, t))) break;
        if (this.trail && t - this.trail.last < sec(5) && chance(0.15 + b.who.aggression * 0.3)) { this.leisure.dropPlans(); this.to('hunt', t); break; }
        if (this.leisure.lingering) break;
        if (!peace && t - this.quietSince > sec(1.5) && (!this.trail || t - this.trail.last > sec(3)) && this.vandal.tempt(self, ctx.state.props, t)) break;
        if (b.mover.stuckRow > 2) { b.mover.reset(); this.leisure.choose(self, t); } else if (!b.mover.moving) {
          if (!(b.mover.arrived && this.leisure.arrive(self, t, t - this.quietSince > sec(4)))) this.leisure.choose(self, t);
          else b.mover.stop();
        } else this.detour(self, ctx, t);
        break;
    }
    // Врага не видно: достать и зарядить то, с чем пойдём дальше.
    if (!this.foe && t - this.quietSince > 40 && self.swingT === 0) {
      const calm = t - this.quietSince > sec(4) && this.mode === 'roam' && !this.trail;
      b.slot = carryWeapon(self, b.who, calm && this.leisure.rush && b.mover.moving, b.world.kit);
    }
  }

  /** Пригодится ли сейчас то, что лежит. */
  private needs(self: Player, ctx: BotContext, kind: PickupKind): boolean {
    switch (kind) {
      case 'doshik': case 'shawarma': return self.hp < PLAYER.maxHp;
      case 'energy': return self.boostT < 60;
      case 'coffee': return self.bladder < 55;
      case 'ammo': { const a = ammoLeft(self, MODES[ctx.state.mode], this.b.world.kit); return a.hand < LOW || a.spare < LOW; }
      case 'jet': return false;
    }
  }

  /** По дороге попалось полезное: напиток или патроны. */
  private detour(self: Player, ctx: BotContext, t: number): void {
    if (this.pickup >= 0 || !chance(0.05)) return;
    const { pickups } = ctx.state;
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      if (!p || !p.active || HEAL_KINDS.has(p.kind)) continue;
      const near = Math.hypot(p.x - self.x, (p.y - self.y) * 3, p.z - self.z) < 11;
      if (near && t > this.noHealUntil && this.needs(self, ctx, p.kind as PickupKind) && this.b.nav.nodeAt(p.x, p.y, p.z, 4) >= 0) { this.pickup = i; this.leisure.dropPlans(); this.to('heal', t); return; }
    }
  }

  private findPickup(self: Player, ctx: BotContext, kinds: ReadonlySet<string>, reach: number): number {
    const { pickups } = ctx.state;
    let best = -1, bd = reach;
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      if (!p || !p.active || !kinds.has(p.kind)) continue;
      let d = Math.hypot(p.x - self.x, (p.y - self.y) * 3, p.z - self.z);
      // Не бежать за едой сквозь врага.
      for (const c of this.b.senses.contacts) if (Math.hypot(p.x - c.x, p.z - c.z) < d * 0.7) d += 14;
      if (d < bd && this.b.nav.nodeAt(p.x, p.y, p.z, 4) >= 0) { bd = d; best = i; }
    }
    return best;
  }

  private hide(self: Player, from: Contact, t: number): void {
    const b = this.b, start = b.nav.nodeAt(self.x, self.y, self.z, 3, false);
    if (start < 0) return;
    const n = b.nav.cover(b.world, start, from.x, headY(from.p), from.z);
    if (n < 0) return;
    this.to('cover', t);
    b.mover.go(n, t);
  }

  /** Перезарядка под огнём — за угол, если враг не вплотную. */
  private reloadInCover(self: Player, foe: Contact, t: number): void {
    const b = this.b;
    if (self.reloadT < 45 || !foe.seen || b.skill.sense < 0.6 || t < this.noRetreatUntil - sec(3)) return;
    if (Math.hypot(foe.x - self.x, foe.z - self.z) > 6 && chance(0.6)) this.hide(self, foe, t);
  }

  // ---- действия ----

  private act(self: Player, ctx: BotContext): void {
    const b = this.b, t = ctx.tick, foe = this.foe;
    const retreat = this.mode === 'heal' || this.mode === 'cover';
    if (foe) {
      // Стажёр в панике бежит не оглядываясь; остальные отстреливаются на ходу.
      const d = Math.hypot(foe.x - self.x, foe.z - self.z);
      if (retreat && b.skill.sense < 0.6 && d > 5) { this.leisure.travel(self, t, null); return; }
      this.fight.plan(self, foe, t, !retreat);
      if (retreat) this.walk(self, t);
      this.turn(t);
      this.fight.trigger(self, foe, t);
      return;
    }
    if (this.mode === 'gloat') { this.leisure.gloat(self, t); return; }
    if (this.leisure.lingering) { this.leisure.linger(self, t); return; }
    if (this.vandal.busy && this.vandal.act(self, t)) return;
    if (this.mode === 'cover' && b.mover.arrived) {
      // Спрятался: смотрит туда, откуда придут.
      const c = this.trail;
      if (!c) { this.leisure.gaze(t, b.aim.yaw); return; }
      const open = this.leisure.exposed(self, c, t);
      if (!open && (t + b.phase) % 10 === 0) this.edge = b.mover.back(self);
      if (open) b.yaw = yawTo(c.x - self.x, c.z - self.z); else if (this.edge) b.yaw = yawTo(b.mover.lookX - self.x, b.mover.lookZ - self.z);
      b.pitch = 0; b.calm = 0.8; b.keys |= BTN.CROUCH;
      return;
    }
    this.leisure.travel(self, t, this.trail);
    if (b.mover.glass >= 0) this.smash(self, b.mover.glass);
  }

  /** Ноги идут по пути, взгляд занят врагом. */
  private walk(self: Player, t: number): void {
    const b = this.b, m = b.mover;
    m.update(self, t);
    b.moveX = m.dx; b.moveZ = m.dz; b.sprint = true;
    if (m.jump) b.keys |= BTN.JUMP;
  }

  /** Стекло на дороге: выстрел в середину. */
  private smash(self: Player, glass: number): void {
    const b = this.b, w = b.world, o = w.glassBoxes[glass] * 6;
    const eye = self.y + eyeHeight(self);
    const x = clamp(self.x, w.b[o] + 0.1, Math.max(w.b[o] + 0.1, w.b[o + 3] - 0.1));
    const y = clamp(eye - 0.2, w.b[o + 1] + 0.1, w.b[o + 4] - 0.05);
    const z = clamp(self.z, w.b[o + 2] + 0.1, Math.max(w.b[o + 2] + 0.1, w.b[o + 5] - 0.1));
    b.yaw = yawTo(x - self.x, z - self.z); b.pitch = pitchTo(x - self.x, y - eye, z - self.z); b.calm = 1;
    b.slot = getAmmo(self, W.TOKEN) > 0 ? W.TOKEN : getAmmo(self, W.HALLU) > 0 ? W.HALLU : W.KEYBOARD;
    if (b.aim.off < 0.25 && self.weapon === b.slot && self.drawT === 0) b.keys |= BTN.FIRE;
  }

  /** Стажёр временами зависает посреди коридора и смотрит в потолок. */
  private stupor(self: Player, t: number): boolean {
    const b = this.b, k = b.skill;
    if (k.lapse === 0) return false;
    if (this.nextLapse === 0) this.nextLapse = t + Math.round(rnd(0.5, 1.5) * k.lapse);
    if (t < this.lapseUntil) {
      if (t - this.hurtTick < 10) { this.lapseUntil = 0; return false; }
      b.pitch = Math.sin(t * 0.05) * 0.2 + 0.7; b.yaw = b.aim.yaw + 0.25; b.calm = 0.35;
      return true;
    }
    if (t < this.nextLapse || self.taunt) return false;
    this.nextLapse = t + Math.round(rnd(0.5, 1.5) * k.lapse);
    if (this.foe && chance(0.6)) return false;
    this.lapseUntil = t + rint(35, 95);
    return true;
  }

  /** Капча на весь экран: мечется, палит и поливает наугад. */
  private blinded(self: Player, t: number): void {
    const b = this.b, k = b.skill;
    this.foe = null;
    if (t >= this.panicUntil) {
      this.panicUntil = t + rint(12, 38);
      const a = rnd(-Math.PI, Math.PI);
      this.panicX = Math.sin(a); this.panicZ = Math.cos(a);
      if (!safeStep(b, self, this.panicX, this.panicZ, 1.6)) { this.panicX = -this.panicX; this.panicZ = -this.panicZ; if (!safeStep(b, self, this.panicX, this.panicZ, 1.2)) this.panicX = this.panicZ = 0; }
      this.panicPee = self.bladder > 40 && chance(b.who.peeLove * 0.35);
      b.aim.flick(rnd(-7, 7) * (k.sense > 0.9 ? 0.4 : 1), rnd(-1.5, 1.5));
      if (WEAPONS[b.slot].melee || b.slot === W.DIFFUSER || getAmmo(self, b.slot) === 0) b.slot = getAmmo(self, W.TOKEN) > 0 ? W.TOKEN : W.KEYBOARD;
      if (chance(0.3)) b.keys |= BTN.JUMP;
      if (self.mugT === 0 && chance(0.25) && !(self.btn & BTN.MUG)) b.keys |= BTN.MUG;
    }
    b.yaw = b.aim.yaw + (this.panicPee ? 0.6 : Math.sin(t * 0.21 + b.phase) * 0.35);
    b.pitch = Math.sin(t * 0.13) * 0.2;
    b.calm = 0.9;
    b.moveX = this.panicX; b.moveZ = this.panicZ;
    if ((t + b.phase) % 12 === 0 && !safeStep(b, self, this.panicX, this.panicZ, 1)) this.panicUntil = t;
    if (this.panicPee) b.keys |= BTN.PEE;
    // Опытный бережёт патроны и ждёт, остальные поливают от бедра.
    else if (k.sense < 0.9 || t - this.hurtTick < 40) b.keys |= BTN.FIRE;
  }

  // ---- сборка ввода ----

  private turned = -1;
  private turn(t: number): void {
    const b = this.b;
    if (this.turned === t) return;
    this.turned = t;
    b.aim.sway(b.sigma, t);
    b.aim.turn(b.yaw, clamp(b.pitch, -1.45, 1.45), b.skill, b.rateYaw, 0, b.calm);
  }

  private finish(self: Player, t: number): Cmd {
    const b = this.b, cmd = this.cmd;
    this.turn(t);
    cmd.yaw = b.aim.yaw; cmd.pitch = b.aim.pitch; cmd.slot = b.slot; cmd.taunt = b.taunt;
    // Насмешку обрывает любая кнопка, поэтому без угрозы руки по швам.
    if (self.taunt && (!this.foe || t < this.fight.mockUntil) && t - this.hurtTick > 15) { cmd.buttons = 0; cmd.taunt = 0; cmd.slot = self.weapon; return cmd; }
    let mx = b.moveX, mz = b.moveZ;
    const near = b.senses.ally;
    if (near && near.alive && (mx !== 0 || mz !== 0)) {
      const ax = self.x - near.x, az = self.z - near.z, d = Math.hypot(ax, az);
      if (d < 0.95 && Math.abs(near.y - self.y) < 1.5) {
        const l = Math.hypot(mx, mz), push = 0.75 * (1 - d / 0.95);
        if (d > 0.02) { mx = mx / l + ax / d * push; mz = mz / l + az / d * push; } else { mx += (b.phase % 3 - 1) * 0.4; mz += (b.phase % 2 - 0.5) * 0.6; }
      }
    }
    let buttons = b.keys | b.mover.keys(mx, mz, b.aim.yaw, Math.hypot(self.vx, self.vz));
    if (b.sprint && buttons & BTN.FWD && !(buttons & BTN.ALT)) buttons |= BTN.SPRINT;
    const def = WEAPONS[self.weapon];
    if (!this.foe && !this.vandal.busy && def.mag > 0 && self.reloadT === 0 && getSpare(self, self.weapon) > 0 && getAmmo(self, self.weapon) < def.mag * 0.7 && !(self.btn & BTN.RELOAD) && t - this.quietSince > 30) buttons |= BTN.RELOAD;
    cmd.buttons = buttons;
    return cmd;
  }
}

export const createBotBrain: CreateBotBrain = (_id, level, world) => new Brain(level, world);
