/** Мобы и боссы на сервере: появление, выбор цели, урон, состояния, гибель. Ноги — mobmove, снаряды — shots, удары — strikes. */
import type { RewindView } from '@colyseus/core';
import { PLAYER, sec } from '../../shared/config';
import type { EntryHow, V3 } from '../../shared/protocol';
import { Mob, type Player } from '../../shared/schema';
import { MOB, mobDef, mobPart, nearMob, rayMob, type HitPart, type MobDef, type MobPose } from '../../shared/story/mobs';
import { ACT } from '../../shared/story/common';
import type { MobShot } from '../../shared/sim/projectile';
import { CAUSE, W, WEAPONS } from '../../shared/weapons';
import type { MobHit } from '../room/host';
import type { MobBody, MobRef, ShotOpt, Stage, StrikeOpt } from './api';
import { Exits } from './entry';
import type { Harm } from './harm';
import type { BrainOf, Mobs, StoryHost } from './host';
import { SIGNAL } from './mobs/signals';
import { DT, Motion, Unit } from './mobmove';
import { Shots, chest } from './shots';
import { Strikes } from './strikes';

/** Урон и здоровье мобов по сложности: стажёр, мидл, сеньор. */
export const HARD_DMG = [0.5, 1, 1.4] as const;
export const HARD_HP = [0.75, 1, 1.3] as const;
const RAGE_DMG = 1.3;
/** Надбавка здоровья за каждого напарника: обычных врагов и так становится больше, а босс один на всех. */
const SQUAD_HP = 0.2, SQUAD_HP_BOSS = 0.8;
const STUN = sec(2.5), REST = sec(3.5), CAPTCHA_STUN = 4, ALLY = sec(12), TAUNTED = sec(5);
const SIGHT_EVERY = 6, THINK_EVERY = 24;
/** Против толпы: сколько урона подряд достаётся целиком; дальше каждый удар слабее. Забывается по MERCY_FADE в секунду. */
const MERCY = 38, MERCY_FADE = 45, MERCY_K = 0.45;
/** С какими битами считаем размах зон общего моба для грубой отсечки. */
const ALL_FLAGS = MOB.SHIELD | MOB.OPEN;
const POS = ['x', 'y', 'z'] as const;

const pose: MobPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0, act: 0, actAt: 0, p0: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0, p7: 0 };
function poseOf(s: Mob, x: number, y: number, z: number): MobPose {
  pose.x = x; pose.y = y; pose.z = z; pose.yaw = s.yaw; pose.pitch = s.pitch; pose.flags = s.flags; pose.act = s.act; pose.actAt = s.actAt;
  pose.p0 = s.p0; pose.p1 = s.p1; pose.p2 = s.p2; pose.p3 = s.p3; pose.p4 = s.p4; pose.p5 = s.p5; pose.p6 = s.p6; pose.p7 = s.p7;
  return pose;
}
/** Насколько далеко от точки ног достают зоны общего моба; у боссов и мобов уровня поза меняется, их проверяем всегда. */
const spans = new Map<MobDef, number>();
function span(def: MobDef): number {
  let r = spans.get(def);
  if (r !== undefined) return r;
  r = Infinity;
  if (!def.boss && !def.key.includes(':')) {
    const out: HitPart[] = [];
    def.parts({ ...pose, flags: ALL_FLAGS }, out);
    r = 0;
    for (const h of out) r = Math.max(r, h.r !== undefined ? Math.hypot(h.x, h.y, h.z) + h.r : Math.hypot(Math.abs(h.x) + h.hx!, Math.abs(h.y) + h.hy!, Math.abs(h.z) + h.hz!));
  }
  spans.set(def, r);
  return r;
}
/** Обычные пули: броня и щит их почти не чувствуют. */
const BULLETS: ReadonlySet<number> = new Set([W.TOKEN, W.HALLU, W.DARIOLET]);
/** Урон не в конкретную зону: замыкание. */
const BODY: HitPart = { x: 0, y: 0, z: 0, mult: 1 };
const spots = (at: V3 | readonly V3[]): readonly V3[] => (typeof at[0] === 'number' ? [at as V3] : at as readonly V3[]);
const pick = <T>(a: readonly T[], k: number): T => a[Math.min(a.length - 1, Math.floor(k * a.length))];

export class MobSystem implements Mobs, Harm {
  /** Добыча с погибшего: вероятность уже разыграна, осталось положить. Ставит сцена. */
  onLoot: ((at: V3, def: MobDef) => void) | null = null;
  /** Всегда нынешний состав: сценарий и мозги спрашивают его и между ходами мобов, когда кто-то уже мог уйти. */
  get squad(): readonly Player[] { return this.host.squad; }
  readonly shots: Shots;
  /** Люки, двери и всё, откуда вылезают. */
  readonly exits: Exits;
  private readonly strikes: Strikes;
  private readonly motion: Motion;
  private units: Unit[] = [];
  /** Те же без сидящих внутри; null — состав сменился, пересчитать. */
  private shown: Unit[] | null = null;
  private readonly byId = new Map<string, Unit>();
  private count = 0;
  private stage: Stage | null = null;
  private readonly mercy = new Map<string, { sum: number; at: number }>();

  constructor(readonly host: StoryHost, private readonly brains: BrainOf) {
    this.motion = new Motion(host); this.exits = new Exits(host, () => this.units, this.motion); this.shots = new Shots(this); this.strikes = new Strikes(this);
  }

  get list(): readonly Unit[] { return this.shown ??= this.units.filter((u) => !u.inside); }
  get all(): readonly MobBody[] { return this.units; }
  get(id: string): MobBody | undefined { return this.byId.get(id); }
  unit(id: string): Unit | undefined { return this.byId.get(id); }

  // ───────────── появление и уход ─────────────

  spawn(kind: string, where: V3 | readonly V3[], o: { yaw?: number; how?: EntryHow | 'none'; hp?: number; foe?: Player; warn?: number; close?: boolean }): MobRef {
    const { host } = this, def = mobDef(kind), s = new Mob(), asked = o.how ?? (def.boss ? 'none' : 'hatch'), how = asked === 'none' ? asked : Exits.how(def, asked), points = spots(where);
    const n = ++this.count, scale = HARD_HP[host.hard] * (1 + Math.max(0, host.size - 1) * (def.boss ? SQUAD_HP_BOSS : SQUAD_HP));
    s.id = `m${n}`; s.kind = kind;
    s.maxHp = Math.min(65535, Math.max(1, Math.round((o.hp ?? def.hp) * scale))); s.hp = s.maxHp;
    // Место уже выбрала волна — берём его, иначе выбираем сами.
    const place = how === 'none' || o.warn !== undefined ? { at: points[0], warn: o.warn ?? 0, close: o.close } : this.exits.choose(def, how, points, { turn: n })!;
    const at = def.move === 'script' ? place.at : this.unwall(kind, def, place.at);
    s.x = at[0]; s.y = at[1]; s.z = at[2];
    const foe = o.foe ?? this.closest(s.x, s.y, s.z);
    s.yaw = o.yaw ?? (foe ? Math.atan2(-(foe.x - s.x), -(foe.z - s.z)) : 0);
    s.actAt = host.tick;
    const u = new Unit(host, s, def, this.brains(kind), n, s.maxHp);
    u.foe = foe; if (foe) s.foe = foe.id;
    if (o.foe) u.tauntUntil = host.tick + TAUNTED;
    u.shieldMax = def.shield !== undefined ? def.shield * scale : def.boss ? Infinity : s.maxHp * 1.1;
    if (how !== 'none') this.exits.open(u, how, { ...place, at }, o.yaw);
    this.units.push(u); this.byId.set(s.id, u); this.shown = null;
    host.state.story.mobs.set(s.id, s);
    if (how === 'none') host.fx({ k: 'mobSpawn', id: s.id, how });
    return u;
  }
  /** Потерявшегося возвращаем в бой тем же порядком: исчезает там, где его никто не видит, и выходит из люка рядом с отрядом. */
  bring(m: MobBody, where: V3 | readonly V3[]): void {
    const u = m as Unit;
    if (!u.alive || u.gate || u.def.boss) return;
    const how = Exits.how(u.def);
    this.strikes.drop(u);
    this.exits.open(u, how, this.exits.choose(u.def, how, spots(where), { turn: u.n })!);
    this.shown = null;
  }
  /** Убрать без следа и наград: люк закрылся, никто не вышел. */
  recall(m: MobBody): void { const u = m as Unit; if (u.alive && u.inside) this.bury(u); }

  /** Ошибка карты: точка появления внутри стены или мебели. Оттуда моб был бы неуязвим, поэтому ставим на ближайший пол и говорим об этом. */
  private unwall(kind: string, def: MobDef, at: V3): V3 {
    const { world, nav } = this.host;
    if (world.free(at[0], at[1] + 0.05, at[2], Math.min(def.height, PLAYER.height), 0.2)) return at;
    const n = nav.nodeAt(at[0], at[1], at[2], 6, false);
    if (n < 0) return at;
    const to: V3 = [nav.x[n], nav.y[n], nav.z[n]];
    console.warn(`MOB_SPAWN_BLOCKED: «${kind}» должен появиться внутри преграды (${at.map((v) => v.toFixed(1)).join(', ')}), сдвинут в (${to.map((v) => v.toFixed(1)).join(', ')})`);
    return to;
  }

  /** Игрок ушёл из комнаты: ни мобы, ни их снаряды и удары его больше не помнят. Турель, которую он переманил, дослужит свой срок ничьей. */
  forget(p: Player): void {
    for (const u of this.units) {
      if (u.foe === p) { u.foe = null; u.s.foe = ''; }
      if (u.allyBy === p) u.allyBy = null;
      if (u.lastBy === p) u.lastBy = null;
      if (u.seenBy === p) u.seenBy = null;
    }
    this.mercy.delete(p.id);
    this.shots.forget(p); this.strikes.forget(p);
  }

  clear(): void {
    this.shots.clear(); this.strikes.clear(); this.mercy.clear();
    for (const u of this.units) u.alive = false;
    this.units = []; this.shown = null; this.byId.clear();
    this.host.state.story.mobs.clear();
  }

  private bury(u: Unit): void {
    u.alive = false;
    this.strikes.drop(u);
    this.byId.delete(u.id);
    this.host.state.story.mobs.delete(u.id);
  }

  // ───────────── ход ─────────────

  tick(stage: Stage): void {
    this.stage = stage;
    const { host } = this, { paused, tick } = host;
    // Погибших в этот тик от рук игроков убираем до хода; появившиеся по ходу дела начнут думать со следующего тика.
    if (this.units.some((u) => !u.alive)) { this.units = this.units.filter((u) => u.alive); this.shown = null; }
    const { units } = this, n = units.length;
    this.motion.begin();
    for (let i = 0; i < n; i++) {
      const u = units[i];
      if (!u.alive) continue;
      u.wx = u.wy = u.wz = u.want = 0; u.faced = false;
      if (paused) { u.held++; continue; }
      u.age++;
      this.conditions(u, tick);
      this.think(u, stage, tick);
      if (u.alive) this.sync(u);
    }
    this.motion.separate(units, this.squad);
    const abyss = host.world.map.bounds.min[1];
    for (let i = 0; i < n; i++) {
      const u = units[i];
      if (!u.alive) continue;
      this.motion.step(u);
      if (u.s.y < abyss && u.def.move !== 'script') this.fall(u);
    }
    this.shots.tick();
    this.strikes.tick();
  }

  private think(u: Unit, stage: Stage, tick: number): void {
    if (u.gate) {
      const hid = u.inside, busy = this.exits.tick(u);
      if (hid !== u.inside) this.shown = null;
      if (busy) return;
    }
    if (u.has(MOB.STUN) && !u.def.boss) return;
    if ((tick + u.n * 7) % THINK_EVERY === 0 || !u.foe || !this.squad.includes(u.foe)) this.choose(u, tick);
    const id = u.foe?.id ?? '';
    u.brain.tick(u, stage);
    const now = u.foe?.id ?? '';
    if (u.s.foe !== now || id !== now) u.s.foe = now;
  }

  /** Ближайший видимый; прежнюю цель меняем неохотно, насмешника не бросаем. */
  private choose(u: Unit, tick: number): void {
    if (u.foe && tick < u.tauntUntil && this.squad.includes(u.foe)) return;
    let best: Player | null = null, bs = Infinity;
    for (const p of this.squad) {
      const d = Math.hypot(p.x - u.s.x, (p.y - u.s.y) * 1.5, p.z - u.s.z);
      const score = d * (p === u.foe ? 0.7 : 1) + (this.sees(u, p) ? 0 : 14);
      if (score < bs) { bs = score; best = p; }
    }
    u.foe = best;
  }

  /** Сроки состояний. */
  private conditions(u: Unit, tick: number): void {
    const f = u.s.flags;
    if (f & MOB.STUN && !u.stunUntil && !u.def.boss) this.stun(u, STUN); // мозг сам себя оглушил: врезался в стену
    if (u.stunUntil && tick >= u.stunUntil) { u.stunUntil = 0; u.set(MOB.STUN, false); if (!u.def.boss) this.act(u, ACT.IDLE); }
    if (u.blindUntil && tick >= u.blindUntil) { u.blindUntil = 0; u.set(MOB.BLIND, false); }
    if (u.wetUntil && tick >= u.wetUntil) { u.wetUntil = 0; u.set(MOB.WET, false); }
    if (u.soakUntil && tick >= u.soakUntil) { u.soakUntil = 0; u.pee = 0; u.set(MOB.SOAKED, false); }
    if (u.allyUntil && tick >= u.allyUntil) { u.allyUntil = 0; u.set(MOB.ALLY, false); this.emote(u, 'back'); this.act(u, ACT.RECOVER); }
    if (u.volt > 0 && tick - u.soakedAt > 24) u.volt = Math.max(0, u.volt - 0.35 * DT);
    // Щит поднят заново: целый, если прошлый доломали.
    const up = u.has(MOB.SHIELD);
    if (up && !u.shieldUp && u.shield <= 0) u.shield = u.shieldMax;
    u.shieldUp = up;
    if (up && u.shieldMax < Infinity && !u.def.boss && !u.def.key.includes(':')) { const k = Math.ceil((u.shield / u.shieldMax) * 20) / 20; if (Math.abs(u.s.p0 - k) > 1e-3) u.s.p0 = k; }
  }
  private sync(u: Unit): void { const hp = Math.max(1, Math.min(65535, Math.ceil(u.hp))); if (u.s.hp !== hp) u.s.hp = hp; }

  private stun(u: Unit, ticks: number): void {
    u.stunUntil = Math.max(u.stunUntil, this.host.tick + ticks);
    u.set(MOB.STUN, true);
    if (u.s.act !== ACT.STUN) this.act(u, ACT.STUN);
    this.strikes.drop(u);
  }

  // ───────────── знаки ─────────────

  /** Без слов: рядовые враги молчат. Их реплика видна только на экране «кто тебя уложил» (hurt), вслух говорят одни боссы. */
  private emote(u: Unit, what: string): void { this.host.fx({ k: 'mobDo', id: u.id, what }); }

  // ───────────── просьбы сценария и мозгов ─────────────

  act(m: MobBody, act: number): void { const u = m as Unit; u.s.act = act; u.s.actAt = this.host.tick; u.held = 0; }
  walk(m: MobBody, to: V3, speed = m.def.speed): boolean { return this.motion.walk(m as Unit, to, speed); }
  glide(m: MobBody, to: V3, speed: number): boolean { return this.motion.glide(m as Unit, to, speed); }
  face(m: MobBody, x: number, z: number, rate: number): void { this.motion.face(m as Unit, x, z, rate); }

  sees(m: MobBody, p: Player): boolean {
    const u = m as Unit, { tick, world } = this.host;
    if (u.has(MOB.BLIND) && !u.def.boss) return false;
    if (u.seenBy === p && tick - u.seenAt < SIGHT_EVERY) return u.seenOk;
    u.seenBy = p; u.seenAt = tick - (u.n % 3);
    u.seenOk = world.sees(u.s.x, u.s.y + u.def.height * 0.85, u.s.z, p.x, chest(p) + 0.25, p.z);
    return u.seenOk;
  }

  swipe(m: MobBody, o: { reach: number; arc?: number; dmg: number; push?: number; up?: number }): number {
    const u = m as Unit, { s, def } = u, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), cos = Math.cos((o.arc ?? 1.7) / 2), push = o.push ?? 2;
    let n = 0;
    for (const p of this.squad) {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
      if (d > o.reach + PLAYER.half || p.y > s.y + def.height + 0.7 || p.y + PLAYER.height < s.y - 0.4) continue;
      if (d > 0.5 && (dx * fx + dz * fz) / d < cos) continue;
      if (!this.host.world.sees(s.x, s.y + def.height * 0.6, s.z, p.x, chest(p), p.z)) continue;
      n++;
      const ux = d > 0.05 ? dx / d : fx, uz = d > 0.05 ? dz / d : fz;
      this.hurt(p, o.dmg, [p.x - ux * 0.3, chest(p), p.z - uz * 0.3], [ux * push, o.up ?? push * 0.3, uz * push], u);
    }
    return n;
  }
  shoot(m: MobBody | null, kind: MobShot, from: V3, at: V3 | Player, o: ShotOpt): void { this.shots.shoot(m, kind, from, at, o); }
  strike(o: StrikeOpt): { readonly over: boolean; cancel(): void } { return this.strikes.strike(o); }
  beam(id: string, from: V3, to: V3, o: { r: number; dps: number; look: string; warn?: boolean }): void { this.strikes.beam(id, from, to, o); }

  // ───────────── урон игрокам ─────────────

  /** say — что написать в ленте вместо реплики моба. */
  hurt(p: Player, dmg: number, at: V3, v: V3, by: Unit | null, say?: string): boolean {
    const { host } = this;
    if (!p.alive || p.downT > 0 || p.shieldT > 0 || p.frozen || host.paused || host.state.phase !== 'playing') return false;
    let sum = dmg * HARD_DMG[host.hard] * (by?.has(MOB.RAGE) ? RAGE_DMG : 1);
    let m = this.mercy.get(p.id);
    if (!m) this.mercy.set(p.id, m = { sum: 0, at: host.tick });
    m.sum = Math.max(0, m.sum - (host.tick - m.at) * DT * MERCY_FADE); m.at = host.tick;
    if (m.sum > MERCY) sum *= MERCY_K;
    m.sum += sum;
    p.vx += v[0]; p.vz += v[2];
    if (v[1] > 0) { p.vy = Math.max(p.vy, v[1]); if (v[1] > 1) p.grounded = false; }
    if (p.ride && Math.hypot(v[0], v[1], v[2]) > 4) p.ride = 0;
    const lines = by?.def.lines?.attack;
    const line = say ?? (by ? (lines?.length ? `${by.def.name}: «${pick(lines, host.rnd())}»` : `${by.def.name}: без комментариев`) : 'Корпорация благодарит за участие');
    host.combat.damage(p, null, sum, CAUSE.MOB, false, at, [v[0] * 1.6, Math.max(2.5, v[1]), v[2] * 1.6], by?.id ?? '', line);
    if (by && (p.downT > 0 || !p.alive)) this.emote(by, 'laugh');
    return true;
  }
  also(p: Player, what: 'slow' | 'blind' | 'tilt' | 'wet', by: string): void {
    if (p.shieldT > 0 || p.downT > 0) return;
    if (what === 'slow') p.slowT = Math.max(p.slowT, sec(1.6));
    else if (what === 'tilt') p.tiltT = Math.max(p.tiltT, sec(3));
    else if (what === 'wet') { p.wetT = Math.max(p.wetT, sec(1.5)); const b = this.host.body(p.id); b.wet = Math.min(100, b.wet + 35); }
    else { p.blindT = Math.max(p.blindT, sec(2.2)); this.host.fx({ k: 'blind', id: p.id, by, seconds: 2.2 }); }
  }

  // ───────────── MobTargets: во что попадают игроки ─────────────

  ray(view: RewindView | null, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, fat: number): MobHit[] {
    const out: MobHit[] = [];
    for (const u of this.list) {
      if (!u.alive || u.has(MOB.ALLY)) continue;
      const { s, def } = u;
      const r = span(def) + fat;
      if (view) view.read(s, POS, pose); else { pose.x = s.x; pose.y = s.y; pose.z = s.z; }
      if (r < Infinity) {
        const px = pose.x - ox, py = pose.y - oy, pz = pose.z - oz, t = px * dx + py * dy + pz * dz;
        if (t < -r || t > max + r || px * px + py * py + pz * pz - t * t > r * r) continue;
      }
      const h = rayMob(def, poseOf(s, pose.x, pose.y, pose.z), ox, oy, oz, dx, dy, dz, max, fat);
      if (!h) continue;
      u.zones[h.part] = mobPart(def, pose, h.part);
      out.push({ id: u.id, t: h.t, crit: h.crit, part: h.part });
    }
    return out.length > 1 ? out.sort((a, b) => a.t - b.t) : out;
  }

  near(x: number, y: number, z: number, r: number): { id: string; dist: number; at: V3; part: number }[] {
    const out: { id: string; dist: number; at: V3; part: number }[] = [];
    for (const u of this.list) {
      if (!u.alive || u.has(MOB.ALLY)) continue;
      const { s, def } = u;
      if (Math.hypot(s.x - x, s.y - y, s.z - z) > r + span(def)) continue;
      const h = nearMob(def, poseOf(s, s.x, s.y, s.z), x, y, z);
      if (h.dist > r) continue;
      u.zones[h.part] = mobPart(def, pose, h.part);
      out.push({ id: u.id, ...h });
    }
    return out.sort((a, b) => a.dist - b.dist);
  }
  foeRay(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, fat: number): MobHit | null { return this.ray(null, x, y, z, dx, dy, dz, max, fat)[0] ?? null; }
  splash(x: number, y: number, z: number, r: number, dmg: number, by: Unit | null): void {
    for (const h of this.near(x, y, z, r)) {
      const u = this.byId.get(h.id)!;
      if (u === by || u.def.boss) continue;
      const d = Math.max(0.3, h.dist);
      this.damage(h.id, null, dmg * 0.6 * (1 - 0.5 * h.dist / r), CAUSE.MOB, { crit: false, part: h.part, at: h.at, dir: [(h.at[0] - x) / d, 0.4, (h.at[2] - z) / d], push: 4 });
    }
  }

  damage(id: string, by: Player | null, dmg: number, weapon: number, hit: { crit: boolean; part: number; at: V3; dir: V3; push: number }): void {
    const u = this.byId.get(id);
    if (!u || !u.alive || dmg <= 0) return;
    const { host } = this, { s, def } = u, zone = hit.part < 0 ? BODY : u.zones[hit.part] ?? mobPart(def, poseOf(s, s.x, s.y, s.z), hit.part);
    const told = by?.id ?? '', stream = weapon === W.COOLER || weapon === CAUSE.PEE;
    if (u.has(MOB.SAFE)) { if (!stream) host.fx({ k: 'mobHurt', id, by: told, dmg: 0, crit: false, shield: true, w: weapon, p: hit.at }); return; }
    if (zone.shield && u.has(MOB.SHIELD)) { this.dent(u, by, dmg, weapon, hit); return; }
    let k = zone.mult;
    // Дробью в голову пришлась только часть заряда: зона первой дробины — туловище.
    if (hit.crit && !zone.crit) k *= 1.25;
    if (def.traits?.includes('armored') && !zone.crit && BULLETS.has(weapon)) k *= 0.5;
    if (u.has(MOB.STUN)) k *= 1.5;
    const sum = dmg * k;
    if (sum <= 0) { if (!stream) host.fx({ k: 'mobHurt', id, by: told, dmg: 0, crit: false, shield: true, w: weapon, p: hit.at }); return; }
    const before = Math.ceil(u.hp), real = Math.min(sum, Math.max(0, u.hp));
    u.hp -= sum;
    if (by) {
      const b = host.body(by.id);
      b.dealt += real; by.score.damage = Math.round(b.dealt);
      u.lastBy = by; u.lastByAt = host.tick;
      u.hurtBy.set(by.id, (u.hurtBy.get(by.id) ?? 0) + real);
    }
    const shown = before - Math.max(0, Math.ceil(u.hp));
    if (shown > 0) host.fx({ k: 'mobHurt', id, by: told, dmg: shown, crit: !!zone.crit || hit.crit, w: weapon, p: hit.at });
    this.shove(u, hit.dir, hit.push, stream);
    if (u.hp <= 0) { this.die(u, by, weapon, hit); return; }
    this.sync(u);
    // Крепкая оплеуха сбивает замах.
    if (!def.boss && sum >= s.maxHp * 0.4 && (s.act === ACT.WINDUP || s.act === ACT.SPECIAL)) { this.strikes.drop(u); this.act(u, ACT.RECOVER); this.emote(u, 'flinch'); }
    if (this.stage) u.brain.onHurt?.(u, this.stage, { by, dmg: sum, weapon, part: zone.name });
  }

  /** Удар в щит: пули его царапают (полная обойма токеномёта), взрыв и клавиатура с размаху — крушат. */
  private dent(u: Unit, by: Player | null, dmg: number, weapon: number, hit: { at: V3; dir: V3; push: number }): void {
    const { host } = this, heavy = weapon === W.KEYBOARD && dmg >= WEAPONS[W.KEYBOARD].melee!.heavyDamage;
    u.shield -= dmg * (weapon === W.DIFFUSER || heavy ? 2.6 : BULLETS.has(weapon) || weapon === W.COOLER ? 0.42 : 1);
    if (weapon !== CAUSE.PEE) host.fx({ k: 'mobHurt', id: u.id, by: by?.id ?? '', dmg: Math.max(1, Math.round(dmg)), crit: false, shield: true, w: weapon, p: hit.at });
    this.shove(u, hit.dir, hit.push * 0.35, weapon === W.COOLER);
    if (u.shield > 0) return;
    u.shield = 0; u.shieldUp = false; u.set(MOB.SHIELD, false);
    this.emote(u, 'shieldBreak');
    if (!u.def.boss) this.stun(u, sec(1.3));
    this.signal(u, by, weapon, SIGNAL.SHIELD);
  }
  private signal(u: Unit, by: Player | null, weapon: number, part: string): void { if (this.stage) u.brain.onHurt?.(u, this.stage, { by, dmg: 0, weapon, part }); }

  private shove(u: Unit, dir: V3, push: number, stream: boolean): void {
    const { def } = u;
    if (push <= 0 || def.boss || def.move === 'script' || def.move === 'still') return;
    const k = push * Math.min(1, 0.1 + 45 / def.hp);
    u.vx += dir[0] * k; u.vz += dir[2] * k; u.loose = Math.max(u.loose, stream ? 6 : 14);
    if (!stream && k > 2.5) { u.vy = Math.max(u.vy, 0) + Math.min(5, k * 0.32); u.grounded = false; }
  }

  // ───────────── вода, моча, капча, насмешка ─────────────

  soak(id: string, by: Player, what: 'pee' | 'water', k: number, at: V3): void {
    const u = this.byId.get(id);
    if (!u || u.has(MOB.SAFE)) return;
    const { host } = this, { tick } = host, electric = !!u.def.traits?.includes('electric');
    // Уже мокрый проводит лучше: один поливает, второй добавляет.
    const wet = u.has(MOB.WET) || u.has(MOB.SOAKED) ? 1.3 : 1;
    u.soakedAt = tick;
    if (what === 'water') {
      u.wetUntil = tick + sec(4); u.set(MOB.WET, true);
      if (u.soakUntil) { u.pee -= k * 2; if (u.pee <= 0) { u.soakUntil = 0; u.pee = 0; u.set(MOB.SOAKED, false); } }
    } else {
      u.pee = Math.min(1.2, u.pee + k);
      if (u.pee > 0.45) {
        if (!u.soakUntil) { by.score.peed++; this.emote(u, 'soaked'); }
        u.soakUntil = tick + sec(9); u.set(MOB.SOAKED, true);
      }
    }
    if (!electric) return;
    u.volt += k * wet;
    const need = u.def.boss ? 2.4 : Math.min(1.3, 0.45 + u.def.hp / 350);
    if (u.volt < need || tick < u.shockFree) { u.volt = Math.min(u.volt, need); return; }
    this.shock(u, by, what === 'pee' ? CAUSE.PEE : W.COOLER, at);
  }
  private shock(u: Unit, by: Player, weapon: number, at: V3): void {
    const { host } = this, { tick } = host;
    u.volt = 0;
    this.emote(u, 'short');
    if (u.def.boss) {
      u.shockFree = tick + sec(9); u.dazeUntil = tick + STUN; u.wetUntil = tick + STUN; u.set(MOB.WET, true);
      this.signal(u, by, weapon, SIGNAL.SHORT);
      return;
    }
    u.shockFree = tick + STUN + REST;
    this.stun(u, STUN);
    this.signal(u, by, weapon, SIGNAL.SHORT);
    // Искра бежит по мокрым соседям.
    for (const o of this.list) {
      if (o === u || !o.alive || o.def.boss || tick < o.shockFree || !o.def.traits?.includes('electric') || !(o.has(MOB.WET) || o.has(MOB.SOAKED))) continue;
      if (Math.hypot(o.s.x - u.s.x, o.s.y - u.s.y, o.s.z - u.s.z) < 3.5) this.shock(o, by, weapon, [o.s.x, o.s.y + o.def.height / 2, o.s.z]);
    }
    this.damage(u.id, by, u.s.maxHp * 0.08, weapon, { crit: false, part: -1, at, dir: [0, 1, 0], push: 0 });
  }

  blind(id: string, by: Player | null, seconds: number): void {
    const u = this.byId.get(id);
    if (!u || u.has(MOB.SAFE) || seconds <= 0) return;
    const { tick } = this.host;
    this.emote(u, 'captcha');
    if (!u.def.traits?.includes('ai')) {
      // Живой капчу решает сам, но пока ищет светофоры — ничего не видит.
      if (!u.def.boss) { u.blindUntil = tick + sec(seconds * 0.6); u.set(MOB.BLIND, true); }
      return;
    }
    const t = sec(Math.min(CAPTCHA_STUN, seconds));
    u.blindUntil = tick + t; u.set(MOB.BLIND, true);
    if (u.def.boss) { u.dazeUntil = Math.max(u.dazeUntil, tick + t); this.signal(u, by, CAUSE.CAPTCHA, SIGNAL.SHORT); return; }
    if ('turns' in u.brain && by) {
      u.allyUntil = tick + ALLY; u.allyBy = by; u.set(MOB.ALLY, true);
      u.blindUntil = 0; u.set(MOB.BLIND, false);
      this.strikes.drop(u); this.act(u, ACT.RECOVER); this.emote(u, 'ally');
      return;
    }
    this.stun(u, t);
    this.signal(u, by, CAUSE.CAPTCHA, SIGNAL.SHORT);
  }

  taunt(id: string, by: Player): void {
    const u = this.byId.get(id);
    if (!u || !this.squad.includes(by)) return;
    const { tick } = this.host;
    u.foe = by; u.s.foe = by.id; u.tauntUntil = tick + TAUNTED;
    if (tick - u.mockedAt > sec(10)) { u.mockedAt = tick; by.score.mocked++; }
    if (u.def.traits?.includes('shy')) this.emote(u, 'offended');
    this.signal(u, by, -1, SIGNAL.TAUNT);
  }

  // ───────────── гибель ─────────────

  private die(u: Unit, by: Player | null, weapon: number, hit: { at: V3; dir: V3; push: number }): void {
    if (this.stage && u.brain.onDeath?.(u, this.stage, by)) { u.hp = Math.max(1, u.hp); this.sync(u); return; }
    if (!u.alive) return;
    const { host } = this, { s, def } = u, k = 2 + hit.push * 1.1, lines = def.boss ? def.lines?.death : undefined;
    let line = '';
    if (lines?.length && host.rnd() < 0.5) line = pick(lines, host.rnd());
    host.fx({ k: 'mobDie', id: u.id, by: by?.id ?? '', kind: s.kind, w: weapon, p: hit.at, impulse: [hit.dir[0] * k, 3 + Math.max(0, hit.dir[1]) * k * 0.5, hit.dir[2] * k], line });
    this.credit(u, by);
    this.bury(u);
    if (def.loot && this.onLoot && host.rnd() < def.loot) this.onLoot([s.x, s.y + 0.2, s.z], def);
  }
  /** Упал за край мира: ни фаз, ни добычи, но очко тому, кто столкнул. */
  private fall(u: Unit): void {
    const { host } = this, by = host.tick - u.lastByAt < sec(6) ? u.lastBy : null;
    host.fx({ k: 'mobDie', id: u.id, by: by?.id ?? '', kind: u.s.kind, w: CAUSE.FALL, p: [u.s.x, u.s.y, u.s.z], impulse: [0, 0, 0], line: '' });
    this.credit(u, by);
    this.bury(u);
  }
  private credit(u: Unit, by: Player | null): void {
    if (by) by.score.kills++;
    for (const [id, sum] of u.hurtBy) if (id !== by?.id && sum > u.s.maxHp * 0.3) { const p = this.host.state.players.get(id); if (p) p.score.assists++; }
  }

  private closest(x: number, y: number, z: number): Player | null {
    let best: Player | null = null, bd = Infinity;
    for (const p of this.host.squad) { const d = Math.hypot(p.x - x, p.y - y, p.z - z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
}
