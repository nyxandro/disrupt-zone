/** Сцена: всё, чем пользуется сценарий уровня. Ведёт отрезки между контрольными точками, остальное раздаёт своим частям. */
import { sec } from '../../shared/config';
import type { PickupKind, SpawnPoint } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { MobShot } from '../../shared/sim/projectile';
import { GEAR } from '../../shared/sim/step';
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import { CAUSE } from '../../shared/weapons';
import type { Flow, LevelScript, MobBody, MobRef, Section, ShotOpt, Stage, StrikeOpt, Wave, WaveItem, Zone } from './api';
import { Crew, type StageHost } from './crew';
import { Flows, together, until, wait, type Track } from './flow';
import { Guide, inZone, zoneCenter } from './guide';
import { Hands, type HandSnap } from './hands';
import type { BuddyMind, Orders } from './host';
import { TRAPPED, line } from './lines';
import { Machines, type MachineSnap } from './machines';
import { HARD_DMG, type MobSystem } from './mobsys';
import { Rescue } from './rescue';
import { Strays } from './strays';
import { Supplies, lootFor } from './supplies';
import { WaveRun } from './waves';

/** Сколько ждать отставших, прежде чем подтянуть их к остальным. */
const LAG_SEC = 12;
/** Дальше этого от отряда на новом отрезке делать нечего. */
const LOST_AT = 45;
type Mood = 'explore' | 'fight' | 'boss' | 'win';

export class StoryStage implements Stage {
  readonly crew = new Crew();
  readonly hands: Hands;
  readonly supplies: Supplies;
  readonly rescue: Rescue;
  /** Идёт пролёт камеры. */
  paused = false;
  /** Последний отрезок закончен. */
  finished = false;
  section = 0;
  mooded: Mood = 'explore';

  private readonly flows = new Flows();
  private readonly guides: Guide;
  private readonly strays: Strays;
  private readonly machines: Machines;
  private main!: Track;
  /** Кто показывает кино: пока оно идёт, остальные сценарии ждут. */
  private film: Track | null = null;
  private jets = false;
  private waves: WaveRun[] = [];
  /** Зоны, где сценарий сейчас ждёт отряд. */
  private readonly awaited: Zone[] = [];
  private chief: MobBody | null = null;
  private snap!: { machines: MachineSnap; hands: HandSnap; jets: boolean; owners: ReadonlySet<string> };
  private readonly sections: readonly Section[];

  constructor(private readonly h: StageHost, private readonly m: MobSystem, buddies: BuddyMind, script: LevelScript) {
    if (!script.sections.length) throw new Error(`LEVEL_NOT_READY: у уровня «${h.level.key}» нет ни одного отрезка`);
    this.sections = script.sections;
    if (script.near !== undefined) m.exits.near = script.near;
    this.hands = new Hands(h, this.crew);
    this.supplies = new Supplies(h, this.crew);
    this.machines = new Machines(h, (p, dmg, push) => {
      if (p.shieldT > 0) return;
      const { yaw } = p;
      this.hurt(p, dmg, { line: line(TRAPPED, p.name), from: push ? [p.x - push[0], p.y, p.z - push[2]] : [p.x + Math.sin(yaw), p.y, p.z + Math.cos(yaw)] });
      if (push) this.shove(p, push);
    });
    this.rescue = new Rescue(h, this.crew, { machines: this.machines, point: (p) => this.point(p), letGo: (p) => this.hands.letGo(p), jetpacks: () => this.jets });
    this.guides = new Guide(h, this.hands, buddies, {
      few: () => this.waves.flatMap((w) => w.few()),
      all: () => [...this.waves.flatMap((w) => w.seen()), ...(this.chief && this.chief.def.move !== 'script' && this.chief.def.move !== 'fly' ? [this.chief] : [])],
      seen: () => m.list.filter((x) => x.alive),
    });
    this.strays = new Strays(h, this.hands, this.rescue, { hint: (text) => this.say('clip', text), calls: () => this.chief ? [] : this.awaited, base: () => this.sections[this.section].spawn[0], bring: (x, at) => m.bring(x, at) });
    m.onLoot = (at, def) => this.supplies.drop(lootFor(h.squad, def.hp, h.rnd()), at);
    const { story } = h.state;
    story.level = h.level.key; story.hard = h.hard; story.sections = this.sections.length;
    this.enter(0);
  }

  get level() { return this.h.level; }
  get world() { return this.h.world; }
  get tick() { return this.h.tick; }
  get hard() { return this.h.hard; }
  get size() { return this.h.size; }
  get squad() { return this.h.squad; }
  get everyone(): readonly Player[] { return [...this.h.state.players.values()].filter((p) => p.alive); }
  get mobs() { return this.m.all; }
  rnd() { return this.h.rnd(); }
  private get story() { return this.h.state.story; }

  // ───────────── отрезки ─────────────

  /** Своя точка появления на этом отрезке. */
  private point(p: Player): SpawnPoint {
    const { spawn, title } = this.sections[this.section];
    if (!spawn.length) throw new Error(`SECTION_NO_SPAWN: отрезок «${title}» не сказал, где появляться`);
    const n = Math.max(0, [...this.h.state.players.keys()].indexOf(p.id));
    for (let i = 0; i < spawn.length; i++) { const at = spawn[(n + i) % spawn.length]; if (this.rescue.roomy(p, at.x, at.y, at.z)) return at; }
    return spawn[n % spawn.length];
  }

  /** Перейти к отрезку. Дошли сами — мир остаётся как есть, плюс то, что отрезок считает уже включённым. */
  enter(i: number) {
    this.quiet();
    this.section = this.story.section = i;
    const past = this.sections.slice(0, i + 1), from = this.sections[i].spawn[0];
    this.machines.enter(Object.assign({}, ...past.map((s) => s.on)), Object.assign({}, ...past.map((s) => s.movers)));
    const players = [...this.h.state.players.values()];
    this.snap = {
      machines: this.machines.snap(), hands: this.hands.settle([from.x, from.y, from.z]),
      jets: this.jets, owners: new Set(players.filter((p) => this.crew.of(p).jet).map((p) => p.id)),
    };
    this.rescue.newSection();
    for (const p of players) this.rescue.freshen(p);
    this.gather();
    if (i > 0) this.h.fx({ k: 'checkpoint', title: this.sections[i].title });
    this.main = this.flows.go(this.sections[i].run(this));
  }
  /** Кто остался далеко позади, догоняет переносом: дорога назад могла закрыться. */
  private gather() {
    const lead = this.squad.find((p) => !p.bot) ?? this.squad[0];
    if (lead) for (const p of this.squad) if (p !== lead && Math.hypot(p.x - lead.x, p.y - lead.y, p.z - lead.z) > LOST_AT) { const at = this.rescue.place(p); this.rescue.put(p, [at.x, at.y, at.z], at.yaw); }
  }

  /** Отряд погиб: всё, что было на отрезке, возвращается к его началу. */
  private retry() {
    const { h } = this, { state } = h;
    this.quiet();
    this.m.clear(); h.combat.clear();
    h.world.broken.clear(); state.broken.clear(); h.fx({ k: 'glassReset' });
    h.props.reset();
    this.machines.load(this.snap.machines);
    for (const p of state.players.values()) this.hands.letGo(p);
    this.hands.load(this.snap.hands);
    this.supplies.reset();
    this.jets = this.snap.jets;
    state.story.wipes++;
    this.rescue.newSection();
    for (const p of state.players.values()) { this.crew.of(p).jet = this.snap.owners.has(p.id); this.rescue.appear(p, this.point(p)); }
    h.fx({ k: 'retry' });
    this.mood('explore');
    this.main = this.flows.go(this.sections[this.section].run(this));
  }
  /** Остановить сценарий и убрать с экрана всё, что он показывал. */
  private quiet() {
    const { story } = this;
    this.flows.clear();
    this.waves = []; this.awaited.length = 0;
    this.guides.clear(); this.strays.reset();
    story.goal = story.hint = story.boss = ''; story.have = story.need = 0; story.until = 0;
  }
  /** Уровень пройден: врагов нет, все на ногах. */
  win() {
    this.quiet(); this.m.clear();
    for (const p of this.h.state.players.values()) this.rescue.freshen(p);
    this.mood('win');
  }

  // ───────────── раз в тик ─────────────

  /** После шага игроков, до мобов. */
  step() {
    if (this.paused) for (const p of this.h.state.players.values()) { if (this.crew.of(p).down) this.rescue.hold(p); }
    else {
      this.machines.tick(); this.hands.tick(); this.rescue.tick(); this.supplies.tick();
      if (this.rescue.lost) { this.retry(); return; }
      this.strays.tick(this.waves.flatMap((w) => w.few()));
    }
    this.run();
    this.guides.tick();
    if (!this.main.done) return;
    if (this.section + 1 < this.sections.length) this.enter(this.section + 1); else this.finished = true;
  }
  private run() {
    try { this.flows.step(this.film); } catch (cause) {
      throw new Error(`STORY_SCRIPT_FAILED: уровень «${this.level.key}», отрезок ${this.section + 1} «${this.sections[this.section].title}», тик ${this.tick}: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
    }
  }

  // ───────────── время ─────────────

  wait(seconds: number) { return wait(seconds); }
  until(cond: () => boolean, seconds?: number) { return until(cond, seconds); }
  all(...f: Flow[]) { return together(f, false); }
  race(...f: Flow[]) { return together(f, true); }
  go(f: Flow) { const t = this.flows.go(f); return () => this.flows.end(t); }

  // ───────────── рассказ ─────────────

  say(who: SpeakerKey, text: string) { this.h.fx({ k: 'say', who, text, seconds: speech(who, text) }); }
  *talk(who: SpeakerKey, text: string): Flow { this.say(who, text); yield* wait(speech(who, text) + 0.25); }
  announce(text: string, sub?: string, kind: 'info' | 'warn' | 'win' | 'lose' | 'streak' = 'info') { this.h.announce(text, sub, kind); }

  goal(text: string, o: Parameters<Stage['goal']>[1] = {}) {
    const { story } = this;
    story.goal = text; story.hint = o.hint ?? ''; story.need = o.need ?? 0; story.have = o.have ?? 0;
    story.until = o.seconds ? this.h.now() + o.seconds * 1000 : 0;
    this.guides.goal(!o.at ? [] : typeof o.at[0] === 'number' ? [o.at as V3] : o.at as readonly V3[], o.icon ?? 'goal', !o.foe ? [] : typeof o.foe === 'string' ? [o.foe] : o.foe);
  }
  progress(have: number) { if (this.story.have !== have) this.story.have = have; }

  *cinema(o: Parameters<Stage['cinema']>[0]): Flow {
    const { players } = this.h.state;
    this.paused = true; this.film = this.flows.now;
    if (this.story.until) this.story.until += o.seconds * 1000;
    this.h.fx({ k: 'cinema', ...o });
    try {
      for (let n = sec(o.seconds); n > 0; n--) { for (const p of players.values()) if (!p.frozen) p.frozen = true; yield; }
    } finally {
      this.paused = false; this.film = null;
      for (const p of players.values()) p.frozen = false;
    }
  }
  mood(m: Mood) { this.mooded = m; this.h.fx({ k: 'mood', mood: m }); }
  cue(what: string, o: { p?: V3; n?: number; s?: string } = {}) { this.h.fx({ k: 'level', what, ...o }); }

  // ───────────── механизмы ─────────────

  set(id: string, on: boolean) { this.machines.set(id, on); }
  *move(id: string, to: number): Flow { const at = this.machines.send(id, to); while (this.tick < at) yield; }
  moverAt(id: string) { return this.machines.at(id); }
  *use(id: string): Flow {
    this.hands.arm(id, true); this.hands.lure(id, true);
    const off = this.guides.want(() => ({ use: id }));
    try { while (!this.hands.used(id)) yield; } finally { off(); this.hands.served(id); }
  }
  arm(id: string, on: boolean) { this.hands.arm(id, on); this.hands.lure(id, on); }
  used(id: string) { return this.hands.ask(id); }
  reset(id: string) { this.hands.reset(id); }

  // ───────────── люди ─────────────

  inside(z: Zone): Player[] { return this.squad.filter((p) => inZone(z, p.x, p.y, p.z)); }
  *reach(z: Zone, who: 'all' | 'any' = 'all'): Flow {
    const go = zoneCenter(z), off = this.guides.want(() => ({ go }));
    this.awaited.push(z);
    try {
      for (let late = 0; ; yield) {
        const here = this.inside(z), { squad } = this;
        if (here.length && (who === 'any' || here.length === squad.length)) return;
        if (!here.length) { late = 0; continue; }
        if (++late < sec(LAG_SEC)) continue;
        for (const p of squad) if (!here.includes(p)) this.place(p, [here[0].x, here[0].y, here[0].z], here[0].yaw);
        return;
      }
    } finally { off(); const i = this.awaited.indexOf(z); if (i >= 0) this.awaited.splice(i, 1); }
  }
  hurt(p: Player, dmg: number, o: Parameters<Stage['hurt']>[2] = {}) {
    if (!p.alive || p.downT > 0 || p.shieldT > 0 || this.paused) return;
    const from = o.from ?? (o.by ? [o.by.s.x, o.by.s.y, o.by.s.z] : [p.x, p.y, p.z]), dx = p.x - from[0], dz = p.z - from[2], d = Math.hypot(dx, dz);
    const ux = d > 0.05 ? dx / d : 0, uz = d > 0.05 ? dz / d : 0, push = o.push ?? 0, up = o.up ?? 0, unit = o.by && this.m.unit(o.by.id);
    // От моба — его же путём: там ярость, пощада против толпы, его реплика и смех над упавшим.
    if (unit) { this.m.hurt(p, dmg, [p.x - ux * 0.3, p.y + 1, p.z - uz * 0.3], [ux * push, up, uz * push], unit, o.line); return; }
    if (push || up) this.shove(p, [ux * push, up, uz * push]);
    this.h.combat.damage(p, null, dmg * HARD_DMG[this.hard], CAUSE.MOB, false, [p.x - ux * 0.3, p.y + 1, p.z - uz * 0.3], [ux * (push + 2), Math.max(3, up), uz * (push + 2)], o.by?.id ?? '', o.line);
  }
  shove(p: Player, v: V3) {
    if (!p.alive || p.frozen) return;
    p.vx += v[0]; p.vz += v[2];
    if (v[1] > 0) { p.vy = Math.max(p.vy, v[1]); p.grounded = false; }
    if (p.ride > 0 && Math.hypot(v[0], v[1], v[2]) > 4) p.ride = 0;
  }
  place(p: Player, at: V3, yaw?: number) { this.rescue.put(p, at, yaw); this.crew.of(p).safe = [...at]; }
  jetpacks(on: boolean) {
    this.jets = on;
    for (const p of this.h.state.players.values()) {
      if (!on) this.crew.of(p).jet = false;
      p.gear = on ? p.gear | GEAR.JET : p.gear & ~GEAR.JET;
    }
  }
  drop(kind: PickupKind, at: V3) { this.supplies.drop(kind, at); }

  // ───────────── враги ─────────────

  spawn(kind: string, at: V3 | readonly V3[], o: Parameters<Stage['spawn']>[2] = {}): MobRef { return this.m.spawn(kind, at, o); }
  bring(m: MobBody, at: V3 | readonly V3[]) { this.m.bring(m, at); }
  recall(m: MobBody) { this.m.recall(m); }
  wave(items: readonly WaveItem[], o: { max?: number; every?: number; exact?: boolean } = {}): Wave {
    const w = new WaveRun(this.h, this.m, items, o);
    this.waves.push(w);
    this.flows.go(w.release());
    return w;
  }
  *boss(ref: MobRef): Flow {
    this.story.boss = ref.m.id; this.chief = ref.m;
    try { while (ref.alive) yield; } finally { if (this.chief === ref.m) { this.story.boss = ''; this.chief = null; } }
  }
  clearMobs() { for (const w of this.waves) w.forget(); this.m.clear(); }

  // ───────────── тело моба и удары ─────────────

  act(m: MobBody, act: number) { this.m.act(m, act); }
  flag(m: MobBody, bit: number, on: boolean) { const f = on ? m.s.flags | bit : m.s.flags & ~bit; if (f !== m.s.flags) m.s.flags = f; }
  emote(m: MobBody, what: string, o: { p?: V3; line?: string } = {}) { this.h.fx({ k: 'mobDo', id: m.id, what, ...o }); }
  walk(m: MobBody, to: V3, speed?: number) { return this.m.walk(m, to, speed); }
  glide(m: MobBody, to: V3, speed: number) { return this.m.glide(m, to, speed); }
  face(m: MobBody, x: number, z: number, rate: number) { this.m.face(m, x, z, rate); }
  sees(m: MobBody, p: Player) { return this.m.sees(m, p); }
  nearest(x: number, y: number, z: number): Player | null {
    let best: Player | null = null, bd = Infinity;
    for (const p of this.squad) { const d = Math.hypot(p.x - x, p.y - y, p.z - z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  swipe(m: MobBody, o: { reach: number; arc?: number; dmg: number; push?: number; up?: number }) { return this.m.swipe(m, o); }
  shoot(m: MobBody | null, kind: MobShot, from: V3, at: V3 | Player, o: ShotOpt) { this.m.shoot(m, kind, from, at, o); }
  strike(o: StrikeOpt) { return this.m.strike(o); }
  beam(id: string, from: V3, to: V3, o: { r: number; dps: number; look: string; warn?: boolean }) { this.m.beam(id, from, to, o); }

  guide(o: Orders | null) {
    // Опечатку в имени ловим сразу, даже если ботов в отряде нет.
    const { rails, pads } = this.world;
    if (o?.use) this.hands.spot(o.use);
    if (o?.ride && !rails.some((r) => r.def.id === o.ride)) throw new Error(`GUIDE_UNKNOWN: троса «${o.ride}» на карте нет, есть: ${rails.map((r) => r.def.id).join(', ')}`);
    if (o?.pad && !pads.some((x) => x.def.id === o.pad)) throw new Error(`GUIDE_UNKNOWN: катапульты «${o.pad}» на карте нет, есть: ${pads.map((x) => x.def.id).join(', ')}`);
    this.guides.order(o);
  }

  // ───────────── для комнаты ─────────────

  /** Новый человек или бот: рядом с товарищем, а пока не началось — на свою точку старта. */
  join(p: Player, early: boolean) { this.crew.of(p).seen = this.tick; this.rescue.appear(p, early ? this.point(p) : this.rescue.place(p)); }
  leave(p: Player) { this.hands.letGo(p); this.rescue.clean(p); this.crew.forget(p.id); }
  /** Здоровье кончилось. */
  downed(p: Player, by: string, said: string) { return this.rescue.down(p, by, said); }
  /** Умер насовсем, до возвращения. */
  died(p: Player) { this.hands.letGo(p); this.rescue.clean(p); }
}

/** Сколько звучит реплика: столько же висит портрет. */
function speech(who: SpeakerKey, text: string): number { return Math.min(11, Math.max(1.6, 0.9 + (text.length * 0.062) / SPEAKERS[who].rate)); }
