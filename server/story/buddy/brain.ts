/** Голова напарника: что сейчас важнее всего и какие кнопки для этого нажать. */
import { CAPTCHA_DIM, MOVE, PLAYER, REACH, sec, TICK_RATE } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Pickup, Player } from '../../../shared/schema';
import { clamp, wrapAngle } from '../../../shared/sim/math';
import { BTN, eyeHeight, GEAR, getAmmo, getSpare, type Cmd } from '../../../shared/sim/step';
import { MOB } from '../../../shared/story/mobs';
import { W, WEAPONS } from '../../../shared/weapons';
import { Aim, peePitch, pitchTo, yawTo } from '../../bots/aim';
import { snapYaw } from '../../bots/mover';
import { chance, rint, rnd, type Skill } from '../../bots/skill';
import type { Mobs, Orders, StoryHost } from '../host';
import type { Atlas } from './atlas';
import type { Dangers } from './danger';
import { anyTaunt, Gunner, stock } from './fight';
import type { Ground } from './ground';
import type { Job, Jobs } from './jobs';
import type { BuddyLine } from './lines';
import type { Hop } from './links';
import { aside, follow, Prank } from './manners';
import { buddySkill } from './skill';
import { Walker, type Turns } from './walker';

/** Общее на весь отряд: одни глаза на приказы, опасности и товарищей. */
export interface Team extends Turns {
  readonly host: StoryHost; readonly mobs: Mobs;
  readonly atlas: Atlas; readonly ground: Ground; readonly dangers: Dangers; readonly jobs: Jobs;
  readonly order: Orders | null;
  /** Живые люди на ногах; одни ли боты в отряде. */
  readonly humans: readonly Player[]; readonly alone: boolean;
  /** Свежие трупы мобов: над ними можно поглумиться. */
  readonly corpses: readonly { p: V3; until: number }[];
  say(p: Player, kind: BuddyLine | 'kill' | 'death'): void;
}
type Task = 'revive' | 'use' | 'food' | 'fight' | 'go' | 'ride' | 'follow' | 'fun' | 'rest';

const DECIDE = 6;
/** Насколько можно убежать вперёд живого человека по приказу. */
const LEAD = 9;
const LEASH = 20;
/** Столько ищем дорогу к своей точке, прежде чем отступиться. */
const NO_WAY = sec(5);

export class BuddyBrain {
  readonly walker: Walker;
  readonly gun: Gunner;
  task: Task = 'rest';
  /** С какого тика рядом нет ни одного живого человека. */
  lostAt = 0;

  private readonly aim = new Aim();
  private readonly skill: Skill;
  /** Насколько охотно глумится: у каждого своё. */
  private readonly toxicity = rnd(0.35, 1);
  private readonly cmd: Cmd = { buttons: 0, yaw: 0, pitch: 0, slot: 0, taunt: 0 };
  private fresh = false;
  private lx = 0; private ly = 0; private lz = 0;
  private job: Job | null = null;
  private patient: Player | null = null;
  private meal: Pickup | null = null; private noMealUntil = 0; private mealUntil = 0;
  /** Припасы, до которых не дошли: до какого тика о них не думаем. */
  private readonly inedible = new Map<Pickup, number>();
  /** С какого тика не найти дороги к своей точке. */
  private strandedAt = 0;
  private fightFrom = 0; private pushUntil = 0;
  private hop: Hop | null = null;
  /** Приказ ехать, который уже выполнен: дважды одним тросом не катаемся. */
  private rode = '';
  private direct = true;
  private readonly prank = new Prank();
  /** Кривляется под огнём до этого тика: насмешка действует не сразу, её надо достоять. */
  private lureUntil = 0; private nextLure = 0;
  private lookYaw = 0; private lookPitch = 0; private lookUntil = 0;
  /** До этого тика идём, глядя строго вдоль дороги: иначе клавиши уводят за край. */
  private strictUntil = 0;
  private react: number;
  private lowAt = -1e9;

  constructor(private readonly t: Team, private readonly n: number) {
    this.skill = buddySkill(t.host.hard);
    this.react = rint(this.skill.reactMin, this.skill.reactMax);
    this.walker = new Walker(t.atlas, t.ground, t, n);
    this.gun = new Gunner(t.ground, t.mobs, this.aim, this.skill, n * 2, () => !t.alone, (text) => t.trouble(text));
  }

  /** Уже держит рычаг или стоит на плите: такого не переносят. */
  get holding(): boolean { return this.task === 'use' && !!this.job && this.walker.state === 'here'; }

  reset(self: Player): void {
    this.aim.reset(self.yaw); this.lookYaw = self.yaw; this.walker.reset(); this.gun.reset();
    this.task = 'rest'; this.job = null; this.patient = null; this.meal = null; this.prank.drop(); this.hop = null; this.rode = ''; this.fightFrom = 0; this.lostAt = 0;
    this.lx = self.x; this.ly = self.y; this.lz = self.z; this.fresh = true;
  }

  think(self: Player): Cmd {
    const { cmd, aim, walker, gun } = this, t = this.t.host.tick;
    cmd.buttons = 0; cmd.taunt = 0; cmd.yaw = aim.yaw; cmd.pitch = aim.pitch; cmd.slot = gun.slot;
    if (!self.alive) { this.fresh = false; return cmd; }
    if (!this.fresh) this.reset(self);
    // Перенесли (упал в пропасть, подтянули к отряду): прежняя дорога уже ни при чём.
    if (Math.hypot(self.x - this.lx, self.y - this.ly, self.z - this.lz) > 2.5) walker.reset();
    else { this.sx = (self.x - this.lx) * TICK_RATE; this.sz = (self.z - this.lz) * TICK_RATE; }
    this.lx = self.x; this.ly = self.y; this.lz = self.z;
    walker.aim = aim.yaw;
    if (self.frozen || this.t.host.paused) { this.gaze(t, this.lookYaw); this.turn(t, 0.4); cmd.yaw = aim.yaw; cmd.pitch = aim.pitch; return cmd; }
    if (self.downT > 0) return this.wounded(self);

    gun.look(self, t, this.patient);
    if ((t + this.n * 2) % DECIDE === 0 || !this.valid()) this.decide(self, t);
    this.legs(self, t);
    return this.hands(self, t);
  }

  // ───────────── что важнее ─────────────

  private valid(): boolean {
    if (this.task === 'fight') return !!this.gun.foe;
    if (this.task === 'revive') return !!this.patient && this.patient.alive && this.patient.downT > 0;
    return this.task !== 'food' || !!this.meal?.active;
  }

  private decide(self: Player, t: number): void {
    const { t: team, walker, gun } = this, { order, humans, alone, jobs } = team, foe = gun.foe, was = this.task;
    this.patient = null;
    for (const [id, medic] of jobs.medic) if (medic === self.id) this.patient = team.host.state.players.get(id) ?? null;
    const job = jobs.of.get(self.id) ?? null;
    if (job?.spot !== this.job?.spot && job?.held && chance(0.1) && humans.length) team.say(self, 'hold');
    this.job = job;
    this.stranded(self, t);
    const next = this.pick(self, t);
    if (next === 'fight' && was !== 'fight') { this.fightFrom = this.fightFrom || t; }
    if (!foe && t - gun.sawAt > sec(2)) this.fightFrom = 0;
    if (next !== was) {
      if (!walker.busy) walker.stop();
      this.task = next;
    }
    if (next === 'fight' && foe) { const { s } = foe.m; this.direct = foe.gap < 2 || team.ground.trace(self.x, self.y, self.z, self.x + (s.x - self.x) * Math.min(1, 8 / (foe.gap + 1)), self.z + (s.z - self.z) * Math.min(1, 8 / (foe.gap + 1)), 1.2); }
    if (alone && order?.go && next === 'rest') this.task = 'go';
  }

  /** Дороги к точке нет и нет: отдаём её другому, а сами возвращаемся к отряду. */
  private stranded(self: Player, t: number): void {
    // Одному отдавать некому: ищет дорогу, пока не откроется.
    if (!this.job || this.task !== 'use' || this.walker.state !== 'lost' || this.t.host.squad.length < 2) { this.strandedAt = 0; return; }
    this.strandedAt ||= t;
    if (t - this.strandedAt < NO_WAY) return;
    this.strandedAt = 0;
    this.t.jobs.decline(self.id, this.job.spot, t + sec(8));
    this.job = null;
  }

  private pick(self: Player, t: number): Task {
    const { t: team, gun, walker } = this, { order, humans, alone } = team, foe = gun.foe;
    // Посреди перехода не передумывают.
    if (walker.busy && (this.task === 'go' || this.task === 'ride' || this.task === 'follow' || (this.task === 'revive' && this.patient) || (this.task === 'use' && this.job) || (this.task === 'food' && this.meal))) return this.task;
    const near = this.nearest(self, humans), far = near ? dist(self, near) : Infinity;
    if (this.patient) {
      const p = this.patient, mess = this.around(p, 5) >= 4 && p.downT > sec(9) && this.around(self, 7) > 0;
      if (!mess) return 'revive';
    }
    const seen = !!foe && (foe.seen || t - foe.lastSeen < 90), engaged = seen && t - this.fightFrom < sec(14);
    if (this.fightFrom && seen && !engaged && t > this.pushUntil + sec(14)) { this.pushUntil = t + sec(8); }
    const pushing = t < this.pushUntil;
    if (this.job) {
      const swarm = seen && !pushing && (foe!.gap < 7 || gun.count(11) > 1) && !this.holding && (this.job.held ? gun.count(8) > 1 : true);
      if (!swarm || self.gear & GEAR.CARRY) return 'use';
      return 'fight';
    }
    if (this.hungry(self, t, seen, near)) return 'food';
    // Далеко от людей не воюем: сначала догнать.
    if (!alone && near && far > LEASH && !(order && this.may(self, near, far))) return 'follow';
    const point = this.orderPoint(), hunt = !!point && this.t.mobs.list.some((m) => Math.hypot(m.s.x - point[0], m.s.z - point[2]) < 5);
    if (seen && !(self.gear & GEAR.CARRY)) {
      const lim = foe!.m.def.boss ? 90 : point && !hunt ? 12 : alone ? 45 : 28;
      if (foe!.gap < lim && (hunt || !point || !pushing)) return 'fight';
    }
    if (!order?.ride && !order?.pad) { this.rode = ''; this.hop = null; } else if ((alone || (near && far < LEASH)) && this.ordered()) return 'ride';
    if (point && (alone || (near && this.may(self, near, far)))) return 'go';
    // Убежал вперёд: стоит, оглядывается и ждёт, а не бегает туда-сюда.
    if (point && near && !alone && far < LEASH && this.lead(self, near, point) < LEAD * 1.8) return 'rest';
    if (this.prank.on(t)) return 'fun';
    if (!seen && t - gun.sawAt > 50 && this.prank.tempted(self, t, alone ? 0.12 : 0.4 * this.toxicity, team.corpses)) return 'fun';
    if (!point && this.scout(self, t, near)) return 'go';
    if (alone) return this.goalless(self) ? 'go' : 'rest';
    return near ? 'follow' : 'rest';
  }

  /** Куда зовут: приказ или, когда сценарий молчит, метка цели. */
  private orderPoint(): V3 | null { return this.t.order?.go ?? null; }
  /** Можно ли идти к цели самому: человек рядом и мы не убегаем вперёд него. */
  private may(self: Player, h: Player, far: number): boolean {
    const p = this.orderPoint();
    if (!p) return far < LEASH;
    // Уже ждёт — подпустит поближе, прежде чем бежать дальше.
    return Math.hypot(h.x - p[0], h.y - p[1], h.z - p[2]) < 10 || this.lead(self, h, p) < (this.task === 'rest' ? LEAD * 0.6 : LEAD);
  }
  /** На сколько метров бот ближе к цели, чем человек. */
  private lead(self: Player, h: Player, p: V3): number { return Math.hypot(h.x - p[0], h.y - p[1], h.z - p[2]) - Math.hypot(self.x - p[0], self.y - p[1], self.z - p[2]); }
  private goal: V3 | null = null;
  /** Приказа нет, людей нет: идём к ближайшей метке, а нет меток — к ближайшему врагу. */
  private goalless(self: Player): boolean {
    this.goal = null;
    let bd = Infinity;
    const take = (x: number, y: number, z: number) => { const d = Math.hypot(x - self.x, y - self.y, z - self.z); if (d < bd) { bd = d; this.goal = [x, y, z]; } };
    this.t.host.state.story.marks.forEach((m) => take(m.x, m.y, m.z));
    if (!this.goal) for (const m of this.t.mobs.list) if (m.def.move !== 'script' && !(m.s.flags & (MOB.ALLY | MOB.SAFE))) take(m.s.x, m.s.y, m.s.z);
    return this.goal !== null;
  }
  private scoutAt = 0; private scoutOn = false;
  /** Босс есть, а не видно: ищем место, откуда видно. Подойти к великану за краем арены нельзя, а стоять за колонной — глупо. */
  private scout(self: Player, t: number, h: Player | null): boolean {
    const boss = this.t.mobs.list.find((m) => m.def.boss && m.def.move === 'script' && !(m.s.flags & MOB.SAFE));
    if (!boss || t - this.gun.sawAt < 90) return this.scoutOn = false;
    if (t < this.scoutAt) return this.scoutOn;
    this.scoutAt = t + sec(2.5);
    const { atlas, ground } = this.t, { nav } = atlas, { s, def } = boss, list = atlas.around(self.x, self.y, self.z, 16, []), y = s.y + def.height * 0.6;
    for (let i = 0; i < 14 && list.length; i++) {
      const n = list[rint(0, list.length - 1)];
      if (atlas.rim[n] > 0 || (h && Math.hypot(nav.x[n] - h.x, nav.z[n] - h.z) > 14) || !ground.world.sees(nav.x[n], nav.y[n] + PLAYER.eye, nav.z[n], s.x, y, s.z)) continue;
      this.goal = [nav.x[n], nav.y[n], nav.z[n]];
      return this.scoutOn = true;
    }
    return this.scoutOn = false;
  }
  /** Полуживой не лезет на врага первым: держится того, кто поздоровее. */
  private behind(self: Player): V3 | null {
    const p = this.orderPoint();
    if (self.hp >= 35 || !p || !this.t.mobs.list.some((m) => Math.hypot(m.s.x - p[0], m.s.z - p[2]) < 5)) return null;
    const m = this.nearest(self, this.t.host.squad.filter((x) => x.hp > 50));
    return m ? [m.x, m.y, m.z] : null;
  }
  private nearest(self: Player, list: readonly Player[]): Player | null {
    let best: Player | null = null, bd = Infinity;
    for (const p of list) if (p !== self) { const d = dist(self, p); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  private around(p: Player, r: number): number { let n = 0; for (const m of this.t.mobs.list) if (!(m.s.flags & MOB.ALLY) && Math.hypot(m.s.x - p.x, m.s.y - p.y, m.s.z - p.z) < r) n++; return n; }

  private ordered(): boolean {
    const { order, atlas, ground } = this.t, key = `${order?.ride ?? ''}|${order?.pad ?? ''}`;
    if (this.rode === key) return false;
    if (this.hop) return true;
    const { world } = ground, k = order?.ride ? world.rails.findIndex((r) => r.def.id === order.ride) : world.pads.findIndex((p) => p.def.id === order?.pad);
    if (k < 0) throw new Error(`GUIDE_UNKNOWN: ботам велено ехать на «${order?.ride ?? order?.pad}», а на карте такого нет`);
    this.hop = atlas.hops.find((h) => (order?.ride ? h.rail : h.pad) === k) ?? null;
    return this.hop !== null;
  }

  /** Поесть и подобрать патроны, если близко и есть нужда. */
  private hungry(self: Player, t: number, seen: boolean, near: Player | null): boolean {
    const { meal } = this;
    // Дошёл, а взять не вышло или уже не нужно — хватит топтаться. Не дошёл за положенное время — и подавно.
    if (meal?.active && this.task === 'food' && t < this.mealUntil && this.walker.state !== 'lost' && this.walker.state !== 'here' && this.walker.stuckRow < 4 && (meal.kind === 'ammo' || self.hp < PLAYER.maxHp)) return true;
    if (this.task === 'food') { this.noMealUntil = t + sec(4); if (meal?.active) this.inedible.set(meal, t + sec(30)); }
    this.meal = null;
    if (t < this.noMealUntil || self.gear & GEAR.CARRY) return false;
    const hurt = self.hp < (seen ? 38 : 72), dry = (stock(self, W.TOKEN) + stock(self, W.HALLU) + stock(self, W.RAIL)) / 3 < 0.4;
    if (dry && t - this.lowAt > sec(60)) { this.lowAt = t; if (!this.t.alone && chance(0.2)) this.t.say(self, 'low'); }
    if (!hurt && !dry) return false;
    let bd = near ? 16 : 26;
    // Здоровому живому соседу еда не нужна, а раненому — нужнее: не вырываем изо рта.
    this.t.host.state.pickups.forEach((k: Pickup) => {
      const heals = k.kind === 'doshik' || k.kind === 'shawarma' || k.kind === 'coffee';
      if (!k.active || !(hurt && heals) && !(dry && k.kind === 'ammo') || t < (this.inedible.get(k) ?? 0)) return;
      const d = Math.hypot(k.x - self.x, (k.y - self.y) * 3, k.z - self.z), rival = heals && near && near.hp < self.hp && Math.hypot(k.x - near.x, k.z - near.z) < 10;
      if (d < bd && !rival) { bd = d; this.meal = k; }
    });
    if (!this.meal) return false;
    // Близко — не значит, что туда можно дойти: за щелью и на неотправленной площадке припасы не для нас. Очередь на поиск занята — спросим в другой раз.
    const { x, y, z } = this.meal, road = this.t.take() ? this.walker.stroll(self, x, y, z) : NaN;
    if (road < Infinity) { this.mealUntil = t + sec(3 + road / 3); return true; }
    if (road === Infinity) this.inedible.set(this.meal, t + sec(15));
    this.meal = null;
    return false;
  }

  // ───────────── ноги ─────────────

  private mx = 0; private mz = 0; private jump = false; private crouch = false; private sprint = false; private use = false; private taunt = 0; private pee = false;

  private legs(self: Player, t: number): void {
    const { walker, gun, t: team } = this;
    this.mx = this.mz = 0; this.jump = this.crouch = this.sprint = this.use = this.pee = false; this.taunt = 0;
    switch (this.task) {
      case 'revive': {
        const p = this.patient!, d = dist(self, p);
        walker.go(p.x, p.y, p.z, 1); walker.update(self, t);
        this.use = d < 1.9 && Math.abs(p.y - self.y) < 1.4;
        this.sprint = d > 3;
        break;
      }
      case 'use': this.work(self, t); break;
      case 'food': { const k = this.meal!; walker.go(k.x, k.y, k.z, 0.3, true); walker.update(self, t); this.sprint = true; break; }
      case 'go': {
        const p = this.behind(self) ?? this.orderPoint() ?? this.goal;
        if (!p) { this.task = 'rest'; break; }
        // Встаём вокруг точки, а не друг в друге; постояли, а дело не идёт — место тесное, жмёмся к середине.
        const a = this.n * 2.1, key = p.join();
        if (key !== this.hereKey) { this.hereKey = key; this.hereAt = 0; } else if (!this.hereAt && walker.state === 'here') this.hereAt = t;
        const r = this.hereAt && t - this.hereAt > 100 ? 0.2 : 0.85, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r;
        const free = this.t.ground.firm(x, p[1] + 0.1, z);
        walker.go(free ? x : p[0], p[1], free ? z : p[2], 0.4); walker.update(self, t);
        this.sprint = true;
        break;
      }
      case 'ride': this.ride(self, t); break;
      case 'follow': { const h = this.nearest(self, team.humans); if (h) this.sprint = follow(self, h, t, this.n, walker, team.ground, team.atlas); else walker.update(self, t); break; }
      case 'fight': this.battle(self, t); break;
      case 'fun': {
        const { prank } = this;
        if (!prank.on(t)) { this.task = 'rest'; break; }
        prank.run(self, t, walker, this.aim.off < 0.35);
        this.crouch = prank.crouch; this.pee = prank.pee; this.taunt = prank.taunt;
        break;
      }
      case 'rest': {
        walker.update(self, t);
        const h = this.nearest(self, team.humans);
        if (h && t >= this.lookUntil && chance(0.6)) { this.lookUntil = t + rint(50, 120); this.lookYaw = yawTo(h.x - self.x, h.z - self.z); this.lookPitch = 0; }
        break;
      }
    }
    // В бою ноги слушаются стрелка: его прошлое желание и проверяем на опасность.
    const free = this.task === 'fight' && this.gunFeet;
    if (!free) { this.mx = walker.dx; this.mz = walker.dz; this.jump ||= walker.jump; }
    if (self.ride > 0) this.sprint = false;
    const dodge = team.dangers.advise(self, t, this.react, free ? gun.wx : this.mx, free ? gun.wz : this.mz, this.sprint ? MOVE.sprint : MOVE.run);
    this.dodging = !!dodge && !dodge.own; this.alert = !!dodge?.big;
    if (this.dodging && dodge!.hurry) this.hurryUntil = t + 12;
    if (dodge && !(walker.busy && self.ride === 0)) {
      if (!dodge.own) { this.mx = dodge.dx; this.mz = dodge.dz; this.sprint = true; this.jump = self.taunt > 0; walker.bide(t); }
      if (dodge.jump) this.jump = true;
      if (dodge.crouch) this.crouch = true;
    } else if (dodge?.crouch) this.crouch = true;
  }
  private gunFeet = false; private dodging = false; private alert = false;
  /** До этого тика не до стрельбы: уносим ноги лицом вперёд, так быстрее. */
  private hurryUntil = 0;
  private hereAt = 0; private hereKey = '';
  /** Настоящая скорость по земле: её меняют ветер, ленты и мокрый пол. */
  private sx = 0; private sz = 0;
  /** Последнее место, где твёрдо стоял: туда тянет, если сбросили. */
  private foot: V3 = [0, 0, 0];
  /** Сносит к краю — упираемся; сбросили в пропасть — тянем обратно. */
  private brace(self: Player): void {
    const v = Math.hypot(this.sx, this.sz);
    if (!self.grounded && self.ride === 0 && !this.walker.busy) {
      const { ground } = this.t, t = 0.45, x = self.x + self.vx * t, z = self.z + self.vz * t;
      if (ground.floor(x, z, self.y + 0.2) > self.y - 5) return;
      const dx = this.foot[0] - self.x, dz = this.foot[2] - self.z, l = Math.hypot(dx, dz) || 1;
      this.mx = dx / l; this.mz = dz / l; this.sprint = true;
      if (self.gear & GEAR.JET && self.y < this.foot[1] + 1.5) this.jump = true;
      return;
    }
    if (self.grounded && this.walker.ground.world.standingOn(self.x, self.y, self.z, self.clock) < 0 && this.t.host.tick % 6 === 0) this.foot = [self.x, self.y, self.z];
    if (!self.grounded || v < 0.5 || this.mx !== 0 || this.mz !== 0 || this.walker.busy) return;
    const k = Math.max(0.45, v * 0.2) / v, { ground } = this.t;
    if (ground.world.standingOn(self.x, self.y, self.z, self.clock) >= 0 || ground.firm(self.x + this.sx * k, self.y, self.z + this.sz * k, 1.6)) return;
    this.mx = -this.sx / v; this.mz = -this.sz / v;
  }

  private battle(self: Player, t: number): void {
    const { gun, walker } = this, f = gun.foe;
    this.gunFeet = true;
    if (!f) return;
    // Видно и пора стрелять — дорога подождёт.
    if (gun.still && !walker.busy) { walker.bide(t); return; }
    // По прямой не подойти — по дорогам.
    if ((!f.seen || (!this.direct && f.gap > 7)) && f.m.def.move !== 'script') {
      // К летающему идём по полу под ним.
      const { s } = f.m, floor = f.m.def.move === 'fly' ? this.t.ground.floor(s.x, s.z, s.y) : s.y;
      walker.go(s.x, floor === -Infinity ? self.y : floor, s.z, 2.5); walker.update(self, t);
      if (walker.state === 'go') { this.gunFeet = false; this.sprint = f.gap > 14; }
    } else if (walker.busy) { walker.update(self, t); this.gunFeet = false; } else if (walker.moving) walker.stop();
  }

  private work(self: Player, t: number): void {
    const { walker } = this, { spot, at } = this.job!, plate = spot.kind === 'plate', r = plate ? 0.25 : spot.kind === 'item' || spot.kind === 'socket' ? 0.8 : 0.4;
    walker.go(at[0], at[1], at[2], Math.min(r, (spot.reach ?? 2) * 0.6)); walker.update(self, t);
    const d = Math.hypot(self.x - (spot.kind === 'item' ? at[0] : spot.x), self.z - (spot.kind === 'item' ? at[2] : spot.z));
    this.sprint = d > 2.5;
    if (plate || spot.kind === 'socket' || d > (spot.reach ?? REACH.use) - 0.1) return;
    // Кнопку и груз берут нажатием, рычаг и шкалу — держат.
    this.use = spot.kind === 'lever' || spot.kind === 'hold' ? true : (t + this.n * 3) % 24 < 10;
    if (spot.kind === 'item' && self.gear & GEAR.CARRY) this.use = false;
  }

  private ride(self: Player, t: number): void {
    const { walker } = this, h = this.hop;
    this.sprint = true;
    if (!h) { this.task = 'rest'; return; }
    if (walker.run.hop === h) { walker.update(self, t); return; }
    // Доехал: приказ выполнен, ждём следующего.
    if (Math.hypot(self.x - h.to[0], self.y - h.to[1], self.z - h.to[2]) < 4) { this.rode = `${this.t.order?.ride ?? ''}|${this.t.order?.pad ?? ''}`; this.hop = null; this.task = 'rest'; return; }
    walker.go(h.to[0], h.to[1], h.to[2], 1.5); walker.update(self, t);
    if (walker.state === 'lost' || walker.state === 'idle') { walker.go(h.from[0], h.from[1], h.from[2], 1); if (dist(self, { x: h.from[0], y: h.from[1], z: h.from[2] }) < 1.8 && !walker.busy) walker.take(h, t); }
  }

  /** Лежит: ползёт к своим, ругается струёй. */
  private wounded(self: Player): Cmd {
    const { cmd, aim, t: team } = this, mates = [...team.host.state.players.values()].filter((p) => p !== self && p.alive && p.downT === 0), m = this.nearest(self, mates);
    this.walker.stop(); this.task = 'rest';
    let buttons = 0, yaw = m ? yawTo(m.x - self.x, m.z - self.z) : aim.yaw, pitch = 0.35;
    let foe: { x: number; y: number; z: number } | null = null, bd = 4;
    for (const o of team.mobs.list) { const d = Math.hypot(o.s.x - self.x, o.s.z - self.z); if (!(o.s.flags & MOB.ALLY) && d < bd && Math.abs(o.s.y - self.y) < 1.5) { bd = d; foe = o.s; } }
    if (foe) { yaw = yawTo(foe.x - self.x, foe.z - self.z); pitch = peePitch(bd, 0.8); if (self.bladder > 3) buttons |= BTN.PEE; }
    aim.turn(yaw, pitch, this.skill, 0, 0, 0.7);
    if (m && dist(self, m) > 1.6) {
      const dx = m.x - self.x, dz = m.z - self.z, l = Math.hypot(dx, dz) || 1;
      if (team.ground.firm(self.x + dx / l * 0.5, self.y, self.z + dz / l * 0.5)) buttons |= this.walker.keys(dx, dz, aim.yaw, 9);
    }
    cmd.buttons = buttons; cmd.yaw = aim.yaw; cmd.pitch = aim.pitch; cmd.slot = self.weapon;
    return cmd;
  }

  // ───────────── руки и взгляд ─────────────

  private hands(self: Player, t: number): Cmd {
    const { cmd, aim, walker, gun, t: team } = this, foe = gun.foe, forced = !Number.isNaN(walker.face), strict = t < this.strictUntil || forced, hurry = this.dodging && t < this.hurryUntil && !forced;
    const shoot = !!foe && !(self.gear & GEAR.CARRY) && !forced && !hurry && this.task !== 'fun' && walker.glass < 0;
    let yaw = aim.yaw, pitch = 0, calm = 0.6, rate = 0, sigma = 0.012;
    gun.keys = 0;
    if (shoot) {
      gun.plan(self, t, this.task === 'fight' && this.gunFeet && !walker.busy);
      if (this.task === 'fight' && this.gunFeet && !this.dodging) {
        const move = { x: gun.wx, z: gun.wz };
        aside(self, team.humans, team.ground, move);
        this.mx = move.x; this.mz = move.z; this.sprint ||= gun.sprint;
        if (gun.hop && !this.alert && chance(0.2) && self.grounded) this.jump = true;
      }
      yaw = gun.yaw; pitch = gun.pitch; calm = 1; rate = gun.rate; sigma = gun.sigma;
      this.lure(self, t);
    } else if (hurry) { yaw = yawTo(this.mx, this.mz); calm = 1.3; } else {
      gun.rest(self);
      if (walker.glass >= 0) { this.smash(self, walker.glass); yaw = this.lookYaw; pitch = this.lookPitch; calm = 1; }
      else if (this.task === 'use' && walker.state === 'here' && this.job!.spot.kind !== 'plate') { const { spot } = this.job!; yaw = yawTo(spot.x - self.x, spot.z - self.z); pitch = pitchTo(spot.x - self.x, spot.y + 0.4 - self.y - eyeHeight(self), spot.z - self.z); }
      else if (this.task === 'revive' && this.use) { const p = this.patient!; yaw = yawTo(p.x - self.x, p.z - self.z); pitch = -0.8; }
      else if (this.task === 'fun') { yaw = yawTo(this.prank.at[0] - self.x, this.prank.at[2] - self.z); pitch = this.prank.what === 'bow' ? -1 : -0.5; calm = 0.8; }
      else if ((this.mx !== 0 || this.mz !== 0) && walker.looking) { yaw = yawTo(walker.lookX - self.x, walker.lookZ - self.z); pitch = clamp(pitchTo(walker.lookX - self.x, walker.lookY - self.y - eyeHeight(self), walker.lookZ - self.z), -0.5, 0.5); calm = 0.85; }
      else if (walker.looking && walker.why) { yaw = yawTo(walker.lookX - self.x, walker.lookZ - self.z); calm = 0.6; }
      else { this.gaze(t, this.lookYaw); yaw = this.lookYaw; pitch = this.lookPitch; calm = 0.4; }
    }
    this.brace(self);
    const moving = this.mx !== 0 || this.mz !== 0;
    if (forced) { yaw = walker.face; pitch = 0; calm = 1.3; rate = 0; }
    else if (moving && (strict || !shoot)) yaw = snapYaw(yawTo(this.mx, this.mz), yaw);
    // Капча на глазах: целится по памяти и мажет.
    if (self.blindT > CAPTCHA_DIM) { sigma += 0.09; if (shoot) yaw += Math.sin(t * 0.15 + this.n) * 0.12; }
    aim.sway(sigma, t);
    aim.turn(yaw, clamp(pitch, -1.45, 1.45), this.skill, rate, 0, calm);
    if (shoot && foe) gun.trigger(self, t);

    let buttons = gun.keys;
    // Разбег начинаем, только развернувшись: прыжок вбок — верная смерть.
    const turned = !forced || self.ride > 0 || !self.grounded || Math.abs(wrapAngle(walker.face - aim.yaw)) < 0.22;
    if (turned && moving) buttons |= this.steer(self, t);
    if (this.jump && turned) buttons |= BTN.JUMP;
    if (walker.side) buttons |= walker.side > 0 ? BTN.RIGHT : BTN.LEFT;
    if (this.crouch) buttons |= BTN.CROUCH;
    if (this.use) buttons |= BTN.USE;
    if (this.pee) buttons |= BTN.PEE;
    if (this.sprint || forced || (walker.busy && self.ride === 0)) { if (buttons & BTN.FWD && !(buttons & (BTN.ALT | BTN.CROUCH))) buttons |= BTN.SPRINT; }
    // Любая кнопка обрывает насмешку: пока кривляемся, руки по швам.
    if (self.taunt && !this.jump && !this.dodging && (t - gun.sawAt > 30 || t < this.lureUntil)) buttons = 0;
    const def = WEAPONS[self.weapon];
    if (!foe && def.mag > 0 && self.reloadT === 0 && getSpare(self, self.weapon) > 0 && getAmmo(self, self.weapon) < def.mag * 0.7 && !(self.btn & BTN.RELOAD) && t - gun.sawAt > 30) buttons |= BTN.RELOAD;
    cmd.buttons = buttons; cmd.yaw = aim.yaw; cmd.pitch = aim.pitch; cmd.slot = gun.slot; cmd.taunt = this.taunt;
    return cmd;
  }

  /** Клавиши хода. Они ведут лишь в восемь сторон от взгляда: у края сверяемся, что под ногой будет пол. */
  private steer(self: Player, t: number): number {
    const { walker, aim } = this, keys = walker.keys(this.mx, this.mz, aim.yaw, Math.hypot(self.vx, self.vz));
    if (!self.grounded || walker.reckless) return keys;
    const f = (keys & BTN.FWD ? 1 : 0) - (keys & BTN.BACK ? 1 : 0), r = (keys & BTN.RIGHT ? 1 : 0) - (keys & BTN.LEFT ? 1 : 0);
    const x = -Math.sin(aim.yaw) * f + Math.cos(aim.yaw) * r, z = -Math.cos(aim.yaw) * f - Math.sin(aim.yaw) * r, l = Math.hypot(x, z) || 1;
    // На бегу тормозной путь длиннее.
    const far = Math.max(0.5, (self.vx * x + self.vz * z) / l * 0.15);
    if (this.t.ground.firm(self.x + x / l * far, self.y, self.z + z / l * far, 1.6)) return keys;
    this.strictUntil = t + 24;
    return 0;
  }

  /** Товарища поднимают под огнём — перетянуть мобов на себя. */
  private lure(self: Player, t: number): void {
    if (this.patient || t < this.nextLure || self.hp < 55 || !self.grounded || this.t.jobs.medic.size === 0 || this.gun.count(12) < 2) return;
    this.nextLure = t + sec(10);
    if (chance(0.5)) { this.taunt = anyTaunt(); this.lureUntil = t + sec(0.75); }
  }
  private smash(self: Player, glass: number): void {
    const { world } = this.t.ground, o = world.glassBoxes[glass] * 6, b = world.b, eye = self.y + eyeHeight(self), mid = (v: number, a: number, c: number) => clamp(v, a + 0.1, Math.max(a + 0.1, c - 0.1));
    const x = mid(self.x, b[o], b[o + 3]), y = clamp(eye - 0.2, b[o + 1] + 0.1, b[o + 4] - 0.05), z = mid(self.z, b[o + 2], b[o + 5]);
    this.lookYaw = yawTo(x - self.x, z - self.z); this.lookPitch = pitchTo(x - self.x, y - eye, z - self.z); this.lookUntil = this.t.host.tick + 10;
    this.gun.slot = getAmmo(self, W.TOKEN) > 0 ? W.TOKEN : W.KEYBOARD;
    if (this.aim.off < 0.25 && self.weapon === this.gun.slot && self.drawT === 0) this.gun.keys |= BTN.FIRE;
    if (this.gun.slot === W.KEYBOARD) { this.mx = x - self.x; this.mz = z - self.z; }
  }

  /** Стоит и вертит головой. */
  private gaze(t: number, around: number): void {
    if (t < this.lookUntil) return;
    this.lookUntil = t + rint(40, 110); this.lookYaw = wrapAngle(around + rnd(-1.2, 1.2)); this.lookPitch = rnd(-0.2, 0.15);
  }
  private turn(t: number, calm: number): void { this.aim.sway(0.01, t); this.aim.turn(this.lookYaw, this.lookPitch, this.skill, 0, 0, calm); }
}

const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
