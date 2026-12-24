/**
 * Боты-напарники: каждый присылает те же нажатия, что и человек, поблажек в физике нет.
 * Здесь — общее на отряд: приказы сцены, кто за что берётся, что вокруг опасно и кого пора подтянуть к своим.
 * Кто как думает — buddy/brain.ts, дороги — buddy/atlas.ts и walker.ts, бой — buddy/fight.ts.
 */
import { PLAYER, sec } from '../../shared/config';
import { botChat } from '../../shared/phrases';
import type { ChatMsg, FxEvent, V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { Cmd } from '../../shared/sim/step';
import { MOB } from '../../shared/story/mobs';
import { chance } from '../bots/skill';
import type { Stage } from './api';
import { atlasFor, type Atlas } from './buddy/atlas';
import { BuddyBrain, type Team } from './buddy/brain';
import { Dangers } from './buddy/danger';
import { Ground } from './buddy/ground';
import { Jobs } from './buddy/jobs';
import { buddyLine, type BuddyLine } from './buddy/lines';
import type { BuddyMind, Mobs, Orders, StoryHost } from './host';

/** Дальше этого от людей (м и м по высоте) напарник считается отставшим. */
const FAR = 24, FAR_UP = 9;
const LATE = sec(10);
/** Без людей: сколько стоять столбом, прежде чем подтянуть к своим. */
const STALE = sec(12);
const CORPSE = sec(7);
/** Не чаще реплики в стольких тиках на весь отряд. */
const HUSH = sec(7);

export class Buddies implements BuddyMind, Team {
  rescues = 0;
  /** Что не получалось и сколько раз: читает автопроходчик. */
  readonly troubles = new Map<string, number>();
  readonly brains = new Map<string, BuddyBrain>();
  readonly ground: Ground;
  readonly dangers: Dangers;
  readonly jobs: Jobs;
  order: Orders | null = null;
  humans: Player[] = [];
  alone = true;
  readonly corpses: { p: V3; until: number }[] = [];

  private made: Atlas | null = null;
  private tick = -1;
  private searches = 0;
  private seq = 0;
  private hushUntil = 0;
  /** Где каждый последний раз твёрдо стоял: туда и подтягиваем отставших. */
  private readonly firm = new Map<string, V3>();

  constructor(readonly host: StoryHost, readonly mobs: Mobs, private readonly stage: () => Stage) {
    this.ground = new Ground(host.world);
    this.dangers = new Dangers(host.world, this.ground);
    this.jobs = new Jobs(host, () => this.atlas);
    // Глаза и уши напарников — те же события боя, что уходят людям: другого способа узнать об ударе по площади у них нет.
    const send = host.fx.bind(host);
    host.fx = (e) => { this.hear(e); send(e); };
  }

  /** Карта дорог строится при первой нужде: к созданию мозгов карта путей комнаты уже готова. */
  get atlas(): Atlas { return this.made ??= atlasFor(this.host.nav, this.host.world, this.host.level); }

  think(p: Player): Cmd {
    if (this.host.tick !== this.tick) this.begin();
    let b = this.brains.get(p.id);
    if (!b) { b = new BuddyBrain(this, this.seq++); this.brains.set(p.id, b); }
    return b.think(p);
  }
  orders(o: Orders | null): void { this.order = o; }
  forget(id: string): void { this.brains.delete(id); this.firm.delete(id); this.jobs.of.delete(id); }

  // ───────────── для мозгов ─────────────

  take(): boolean { if (this.searches <= 0) return false; this.searches--; return true; }
  trouble(text: string): void { this.troubles.set(text, (this.troubles.get(text) ?? 0) + 1); }
  say(p: Player, kind: BuddyLine | 'kill' | 'death'): void {
    const { tick, state } = this.host;
    if (this.alone || tick < this.hushUntil) return;
    this.hushUntil = tick + HUSH;
    const text = kind === 'kill' || kind === 'death' ? botChat(kind, p.hero, state.map) : buddyLine(kind);
    talker(this.host)?.say({ id: p.id, name: p.name, team: p.team, text, dead: !p.alive });
  }

  /** Чем занят бот: одной строкой, для автопроходчика. */
  describe(id: string): string {
    const b = this.brains.get(id);
    if (!b) return 'ещё не думал';
    const { walker: w, gun } = b;
    return `${TASKS[b.task]}${w.why ? `, ${w.why}` : ''}${w.stale > 120 ? `, без движения ${Math.round(w.stale / 60)} с` : ''}${gun.foe ? `, враг ${gun.foe.m.def.name} в ${Math.round(gun.foe.gap)} м` : ''}`;
  }

  // ───────────── раз в тик ─────────────

  /** Наш ли это подопечный; остальные в отряде — люди, за ними идут и им помогают. */
  protected mine(p: Player): boolean { return p.bot; }

  private begin(): void {
    const { tick, squad, paused, world, state: { players } } = this.host;
    this.tick = tick; this.searches = 1;
    this.dangers.begin(tick);
    this.alone = true; this.humans.length = 0;
    for (const p of players.values()) if (!this.mine(p)) { this.alone = false; if (p.alive && p.downT === 0) this.humans.push(p); }
    if (paused) { for (const b of this.brains.values()) b.lostAt = 0; return; }
    if (tick % 10 === 0) {
      while (this.corpses.length && this.corpses[0].until < tick) this.corpses.shift();
      for (const p of squad) if (p.grounded && p.ride === 0 && world.standingOn(p.x, p.y, p.z, world.clock) < 0) this.firm.set(p.id, [p.x, p.y, p.z]);
      this.jobs.assign(squad.filter((p) => this.mine(p)), this.humans, this.order);
    }
    if (tick % 30 === 0) for (const p of squad) this.check(p, tick);
  }

  /** Отстал, упал, застрял — догоняет на самокате. */
  private check(p: Player, tick: number): void {
    const b = this.brains.get(p.id);
    if (!b) return;
    const stuck = b.walker.state === 'lost' || b.walker.stale > 90;
    let to: Player | null = null;
    if (this.humans.length) {
      const near = this.humans.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < FAR && Math.abs(h.y - p.y) < FAR_UP);
      // Держит рычаг в дальнем углу — так и надо; ещё бежит к нему — тоже.
      const working = b.task === 'use' && (b.holding || !stuck);
      if ((near && !(stuck && b.task === 'follow')) || working || b.walker.busy) { b.lostAt = 0; return; }
      if (!b.lostAt) b.lostAt = tick;
      if (tick - b.lostAt < LATE) return;
      to = closest(p, this.humans.filter((h) => h.ride === 0));
    } else if (this.alone) {
      if (!stuck || b.holding || b.walker.busy) { b.lostAt = 0; return; }
      if (!b.lostAt) b.lostAt = tick;
      if (tick - b.lostAt < STALE) return;
      // К тому, кто заметно ближе к цели и сам не застрял. Ждать у закрытых ворот вдвоём — не повод.
      const go = this.order?.go, left = (x: Player) => Math.hypot(x.x - go![0], (x.y - go![1]) * 2, x.z - go![2]);
      if (go) to = closest(p, this.host.squad.filter((x) => { const o = this.brains.get(x.id); return x !== p && !!o && o.walker.state !== 'lost' && o.walker.stale < 90 && left(x) < left(p) - 8; }));
    }
    if (!to) return;
    const at = this.beside(to);
    if (!at) return;
    b.lostAt = 0;
    this.rescues++;
    this.trouble(`${b.walker.why || 'отстал'} — подтянут к отряду`);
    this.stage().place(p, at, to.yaw);
    p.shieldT = Math.max(p.shieldT, 60);
    b.reset(p);
    this.say(p, 'rescue');
  }
  /** Место за спиной у товарища; едет на площадке — прямо к нему. */
  private beside(to: Player): V3 | null {
    const { world } = this.ground;
    if (to.grounded && world.standingOn(to.x, to.y, to.z, to.clock) >= 0) return [to.x, to.y, to.z];
    const at = this.firm.get(to.id);
    if (!at) return null;
    for (let i = 0; i < 8; i++) {
      const a = to.yaw + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 4, x = at[0] + Math.sin(a) * 1.3, z = at[2] + Math.cos(a) * 1.3;
      if (this.ground.trace(at[0], at[1], at[2], x, z) && world.free(x, this.ground.endY + 0.02, z, PLAYER.height)) return [x, this.ground.endY, z];
    }
    return at;
  }

  // ───────────── события боя ─────────────

  private hear(e: FxEvent): void {
    const { tick, state: { players } } = this.host;
    // Свои снаряды и выстрелы перевербованной турели не страшны.
    if (e.k !== 'proj' || (!players.has(e.owner) && !((this.host.state.story.mobs.get(e.owner)?.flags ?? 0) & MOB.ALLY))) this.dangers.hear(e, tick);
    switch (e.k) {
      case 'mobDie': {
        this.corpses.push({ p: e.p, until: tick + CORPSE });
        const by = players.get(e.by);
        if (by?.bot && chance(0.07)) this.say(by, 'kill');
        break;
      }
      case 'down': { const p = players.get(e.id); if (p?.bot && chance(0.4)) this.say(p, 'death'); break; }
      case 'revived': {
        const p = players.get(e.id), by = players.get(e.by);
        if (by?.bot && chance(0.5)) this.say(by, 'revive'); else if (p?.bot && by && chance(0.5)) this.say(p, 'thanks');
        break;
      }
      case 'use': { const p = players.get(e.who); if (p?.bot && e.what === 'press' && chance(0.12) && this.host.level.uses.find((u) => u.id === e.id)?.kind === 'item') this.say(p, 'cargo'); break; }
      case 'mood': if (e.mood === 'boss') { const p = this.host.squad.find((x) => x.bot); if (p) this.say(p, 'boss'); } break;
      // Отрезок начался заново или закончился: прошлые удары и дороги больше ни при чём.
      case 'retry': case 'checkpoint': this.dangers.clear(); this.jobs.clear(); this.corpses.length = 0; for (const b of this.brains.values()) { b.walker.reset(); b.lostAt = 0; } break;
    }
  }
}

const TASKS: Record<BuddyBrain['task'], string> = { revive: 'поднимает раненого', use: 'занят механизмом', food: 'идёт за припасами', fight: 'воюет', go: 'идёт к цели', ride: 'едет по приказу', follow: 'идёт за человеком', fun: 'глумится', rest: 'ждёт' };

function closest(p: Player, list: readonly Player[]): Player | null {
  let best: Player | null = null, bd = Infinity;
  for (const x of list) { const d = Math.hypot(x.x - p.x, x.y - p.y, x.z - p.z); if (d < bd) { bd = d; best = x; } }
  return best;
}
/** Чат есть у комнаты, а в StoryHost его пока не описали: в прогоне без сети говорить некому. */
function talker(h: StoryHost): { say(m: ChatMsg): void } | null { return 'say' in h ? h as StoryHost & { say(m: ChatMsg): void } : null; }
