import { ServerError, type Client, type StepContext } from '@colyseus/core';
import { MAX_NAME_LEN, PEE, TEAMS, TEAM_SIZE, sec, type TeamId } from '../../shared/config';
import { HEROES } from '../../shared/heroes';
import { MAPS, getMap } from '../../shared/maps';
import type { PickupKind, SpawnPoint } from '../../shared/maps/types';
import { BOT_NAMES, botChat } from '../../shared/phrases';
import type { FxEvent, JoinOptions, RoomMeta } from '../../shared/protocol';
import { Pickup, Player, type Phase } from '../../shared/schema';
import { eyeHeight } from '../../shared/sim/step';
import { createBotBrain } from '../bots/brain';
import type { BotBrain, BotContext, BotLevel } from '../bots/types';
import { MODES } from '../modes';
import { awards } from './awards';
import { BattleRoom, clean, isHero } from './BattleRoom';
import { resetForSpawn } from './body';

const COUNTDOWN_MS = 5000;
const ENDED_MS = 16_000;
const PICKUP_RESPAWN: Record<PickupKind, number> = { doshik: sec(14), shawarma: sec(35), energy: sec(25), coffee: sec(18), ammo: sec(30), jet: sec(30) };
/** Командный дедматч. */
export class ArenaRoom extends BattleRoom {
  maxClients = TEAM_SIZE * 2;
  private readonly brains = new Map<string, BotBrain>();
  private readonly pickupAt: number[] = [];
  private botSeq = 0;
  /** 0 — команды на своих базах, 1 — поменялись. */
  private sides = 0;
  private rounds = 0;
  private chatterAt = 0;

  async onCreate(o: JoinOptions) {
    const rules = MODES[o.mode ?? ''];
    if (!rules || rules === MODES.story) throw new ServerError(400, 'ROOM_MODE_UNKNOWN: Такого режима нет. Обнови страницу и попробуй ещё раз.');
    if (!Object.hasOwn(MAPS, o.map ?? '')) throw new ServerError(400, 'ROOM_MAP_UNKNOWN: Такой карты больше нет. Обнови страницу и попробуй ещё раз.');
    const map = getMap(o.map!);
    await this.prepare(map, rules, clean(o.title, 28) || `Опенспейс №${100 + Math.floor(Math.random() * 900)}`);
    const s = this.state;
    s.scoreLimit = rules.scorePerPlayer * TEAM_SIZE;
    // Боты только по явной просьбе того, кто открыл комнату.
    s.bots = o.bots === true;
    s.botLevel = o.botLevel === 0 || o.botLevel === 2 ? o.botLevel : 1;
    for (const spot of map.pickups) {
      const p = new Pickup();
      p.kind = spot.kind; p.x = spot.x; p.y = spot.y; p.z = spot.z; p.active = true;
      s.pickups.push(p); this.pickupAt.push(0);
    }
    this.listen();
    this.balanceBots();
    this.run();
  }

  // ───────────── люди ─────────────

  onJoin(client: Client, o: JoinOptions) {
    const humans = [this.humans(0), this.humans(1)];
    const team: TeamId = humans[0] <= humans[1] ? 0 : 1;
    this.dropBot(team);
    const p = this.newPlayer(client.sessionId, clean(o.name, MAX_NAME_LEN), o.hero, team, false);
    if (!this.state.hostId) this.state.hostId = client.sessionId;
    this.system(`${p.name} ворвался в бой, команда «${TEAMS[team].name}»`);
    this.balanceBots();
    this.spawn(p);
    for (const pr of this.combat.flying) {
      client.send('fx', [{ k: 'proj', id: pr.id, kind: pr.kind, owner: pr.owner, p: [pr.x, pr.y, pr.z], v: [pr.vx, pr.vy, pr.vz] }] satisfies FxEvent[]);
    }
    this.publishMeta();
  }

  onLeave(client: Client) {
    const p = this.state.players.get(client.sessionId);
    if (p) this.system(`${p.name} уволился по собственному`);
    this.removePlayer(client.sessionId);
    if (this.state.hostId === client.sessionId) this.state.hostId = [...this.state.players.values()].find((x) => !x.bot)?.id ?? '';
    this.balanceBots();
    this.publishMeta();
  }

  private listen() {
    this.on('hero', (p, m, b) => {
      if (!isHero(m)) return;
      // Посреди боя герой меняется при следующем появлении, иначе Палыч на бегу превратится в кита.
      if (this.state.phase === 'playing') b.nextHero = m; else { b.nextHero = -1; p.hero = m; }
    });
    this.on('team', (p, m, b) => {
      if ((m !== 0 && m !== 1) || m === p.team) return;
      if (this.now() - b.lastTeamSwitch < 3000) { this.tell(p, 'Не мельтеши', 'Менять команду можно раз в три секунды'); return; }
      if (this.humans(m) >= TEAM_SIZE) { this.tell(p, 'Там битком', 'В команде соперника уже пять живых людей'); return; }
      b.lastTeamSwitch = this.now();
      this.dropBot(m);
      p.team = m; Object.assign(p.score, { kills: 0, deaths: 0, assists: 0, streak: 0 });
      this.system(`${p.name} переобулся в «${TEAMS[m].name}»`);
      this.balanceBots();
      b.dealt = 0; p.score.damage = 0;
      // В бою перебежчик выходит через возрождение: иначе смена команды лечила бы и уносила из-под огня.
      if (this.state.phase !== 'playing') this.spawn(p);
      else if (p.alive) { p.alive = false; p.hp = 0; p.respawnAt = this.now() + this.rules.respawnMs; }
      this.publishMeta();
    });
    this.on('bots', (p, m) => {
      if (p.id !== this.state.hostId || !m) return;
      const level = m.level === 0 || m.level === 2 ? m.level : 1;
      if (level !== this.state.botLevel) { this.state.botLevel = level; for (const id of [...this.brains.keys()]) this.brains.set(id, createBotBrain(id, level, this.world)); }
      this.state.bots = !!m.on;
      this.balanceBots();
      this.publishMeta();
    });
    this.on('start', (p) => {
      if (p.id === this.state.hostId && this.state.phase === 'countdown') this.state.phaseEndsAt = this.now() + 800;
    });
  }

  // ───────────── состав ─────────────

  private count(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team) n++; return n; }
  private humans(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team && !p.bot) n++; return n; }

  private removePlayer(id: string) {
    this.state.players.delete(id);
    this.bodies.delete(id);
    this.brains.delete(id);
  }

  private dropBot(team: number) {
    if (this.count(team) < TEAM_SIZE) return;
    for (const p of this.state.players.values()) if (p.bot && p.team === team) { this.removePlayer(p.id); return; }
  }

  /** Боты добирают обе команды до пяти, люди занимают их места. */
  private balanceBots() {
    for (const team of [0, 1]) {
      if (!this.state.bots) {
        for (const p of [...this.state.players.values()]) if (p.bot && p.team === team) this.removePlayer(p.id);
        continue;
      }
      while (this.count(team) < TEAM_SIZE) {
        const used = new Set([...this.state.players.values()].map((p) => p.name));
        const names = BOT_NAMES.filter((n) => !used.has(n));
        const heroes = HEROES.map((h) => h.id).filter((h) => ![...this.state.players.values()].some((p) => p.team === team && p.hero === h));
        const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
        const id = `bot-${++this.botSeq}`;
        const p = this.newPlayer(id, pick(names), pick(heroes), team, true);
        this.brains.set(id, createBotBrain(id, this.state.botLevel as BotLevel, this.world));
        this.spawn(p);
      }
    }
  }

  // ───────────── CombatHost ─────────────

  onHurt(victim: Player, by: string) { this.brains.get(victim.id)?.onHurt(by, this.tick); }

  onSoaked(victim: Player, by: Player) {
    if (victim.bot && Math.random() < 0.7) this.botSays(victim, 'soaked');
    else if (by.bot && Math.random() < 0.2) this.botSays(by, 'kill');
  }

  onKill(victim: Player, killer: Player | null, _weapon: number) {
    if (killer) {
      if (killer.bot && Math.random() < 0.18) this.botSays(killer, 'kill');
    }
    if (victim.bot && Math.random() < 0.15) this.botSays(victim, 'death');
    this.publishMeta();
    if (this.state.phase === 'playing' && Math.max(this.state.scoreA, this.state.scoreB) >= this.state.scoreLimit) this.finish();
  }

  private botSays(p: Player, kind: Parameters<typeof botChat>[0]) {
    this.clock.setTimeout(() => {
      if (this.state.players.has(p.id)) this.say({ id: p.id, name: p.name, team: p.team, text: botChat(kind, p.hero, this.world.map.id), dead: !p.alive });
    }, 500 + Math.random() * 1400);
  }
  // ───────────── возрождение ─────────────

  private spawn(p: Player) {
    const phase = this.state.phase as Phase, b = this.body(p.id);
    if (b.nextHero >= 0) { p.hero = b.nextHero; b.nextHero = -1; }
    const point = this.pickSpawn(p, phase === 'playing');
    resetForSpawn(p, b, point, phase === 'playing' ? this.rules.spawnShieldTicks : 0, phase === 'countdown');
    this.brains.get(p.id)?.onSpawn(p);
    if (p.bot && phase === 'playing' && Math.random() < 0.07) this.botSays(p, 'spawn');
    this.fx({ k: 'spawn', id: p.id, p: [point.x, point.y, point.z], yaw: point.yaw });
  }

  /** В бою — подальше от врагов и вне их взгляда, на старте — у своей базы. */
  private pickSpawn(p: Player, fighting: boolean): SpawnPoint {
    const own = this.world.map.spawns[(p.team ^ this.sides) as TeamId];
    const pool = fighting ? [...this.world.map.spawns[0], ...this.world.map.spawns[1]] : own;
    let best = pool[0], bestScore = -Infinity;
    for (const s of pool) {
      let score = Math.random() * 6 + (own.includes(s) ? 5 : 0);
      for (const o of this.state.players.values()) {
        if (o === p || !o.alive) continue;
        const d = Math.hypot(o.x - s.x, (o.y - s.y) * 2, o.z - s.z);
        if (d < 1.4) score -= 60;
        if (o.team === p.team) continue;
        score -= Math.max(0, 22 - d) * 1.6;
        if (d < 40 && this.world.sees(o.x, o.y + eyeHeight(o), o.z, s.x, s.y + 1.5, s.z)) score -= 14;
      }
      if (score > bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  // ───────────── ход боя ─────────────

  private startCountdown() {
    const s = this.state;
    s.scoreA = s.scoreB = 0; s.winner = 2;
    // Стороны карты не бывают совсем равны: каждый бой команды меняются базами.
    this.sides = this.rounds++ % 2;
    this.combat.clear();
    this.world.broken.clear(); s.broken.clear();
    this.props.reset();
    this.fx({ k: 'glassReset' });
    s.pickups.forEach((p: Pickup, i: number) => { p.active = true; this.pickupAt[i] = 0; });
    s.scoreLimit = this.rules.scorePerPlayer * Math.max(this.count(0), this.count(1));
    this.setPhase('countdown', COUNTDOWN_MS);
    for (const p of s.players.values()) {
      Object.assign(p.score, { kills: 0, deaths: 0, assists: 0, streak: 0, peed: 0, mocked: 0, damage: 0, revived: 0 });
      this.body(p.id).dealt = 0;
      this.spawn(p);
    }
  }

  private finish() {
    const s = this.state;
    s.winner = s.scoreA === s.scoreB ? 2 : s.scoreA > s.scoreB ? 0 : 1;
    this.setPhase('ended', ENDED_MS);
    // После состояния: клиент берёт из него победителя и счёт.
    this.broadcast('awards', awards([...s.players.values()]), { afterNextPatch: true });
    const bots = [...s.players.values()].filter((p) => p.bot);
    const talker = bots[Math.floor(Math.random() * bots.length)];
    if (talker) this.botSays(talker, talker.team === s.winner ? 'win' : 'lose');
  }

  private flow() {
    const s = this.state, now = this.now();
    // Считаем по составу, а не по соединениям: пока у человека моргает связь, бой продолжается.
    const ready = this.humans(0) + this.humans(1) > 0 && this.count(0) > 0 && this.count(1) > 0;
    switch (s.phase as Phase) {
      case 'waiting': if (ready) this.startCountdown(); break;
      case 'countdown':
        if (!ready) { this.setPhase('waiting', 0); for (const p of s.players.values()) p.frozen = false; }
        else if (now >= s.phaseEndsAt) {
          this.setPhase('playing', this.rules.roundMs);
          for (const p of s.players.values()) { p.frozen = false; p.shieldT = this.rules.spawnShieldTicks; }
        }
        break;
      case 'playing':
        if (!ready) { this.setPhase('waiting', 0); this.system('Соперники кончились. Ждём новых.'); }
        else if (now >= s.phaseEndsAt) this.finish();
        break;
      case 'ended': if (now >= s.phaseEndsAt) { if (ready) this.startCountdown(); else this.setPhase('waiting', 0); } break;
    }
  }

  protected step(ctx: StepContext) {
    this.tick = ctx.tick;
    this.flow();
    const s = this.state, dt = ctx.dt, now = this.now();
    this.world.setClock(this.tick);
    const bots: BotContext = { state: s, world: this.world, tick: this.tick };
    for (const p of s.players.values()) {
      const b = this.body(p.id);
      if (!p.alive && now >= p.respawnAt) this.spawn(p);
      const brain = this.brains.get(p.id);
      if (brain) this.apply(p, brain.think(p, bots), dt);
      else this.human(p, b, dt);
      if (p.alive) { this.combat.decay(p); this.takePickups(p); }
    }
    this.combat.tick();
    this.props.tick();
    this.restorePickups();
    this.chatter();
    this.flush();
  }

  /** Время от времени кто-нибудь из ботов несёт чушь. */
  private chatter() {
    if (this.state.phase !== 'playing' || this.tick < this.chatterAt) return;
    this.chatterAt = this.tick + sec(25 + Math.random() * 15);
    const bots = [...this.state.players.values()].filter((p) => p.bot && p.alive);
    const p = bots[Math.floor(Math.random() * bots.length)];
    if (p) this.botSays(p, 'idle');
  }

  // ───────────── подборы ─────────────

  private takePickups(p: Player) {
    this.state.pickups.forEach((k: Pickup, i: number) => {
      if (!k.active || Math.abs(p.x - k.x) > 0.95 || Math.abs(p.z - k.z) > 0.95 || Math.abs(p.y - k.y) > 1.3) return;
      const kind = k.kind as PickupKind;
      if (kind === 'doshik') { if (p.hp >= 100) return; this.combat.heal(p, 35); }
      else if (kind === 'shawarma') { if (p.hp >= 100) return; this.combat.heal(p, 100); }
      else if (kind === 'ammo' || kind === 'jet') return; // встречаются только в прохождении
      else if (kind === 'energy') { if (p.boostT > 60) return; p.boostT = sec(8); p.tiltT = 0; }
      else { if (p.bladder > PEE.max - 20 && p.hp >= 100) return; p.bladder = PEE.max; this.combat.heal(p, 15); p.mugT = 0; }
      k.active = false;
      this.pickupAt[i] = this.tick + PICKUP_RESPAWN[kind];
      this.fx({ k: 'pickup', id: p.id, i, kind });
    });
  }

  private restorePickups() {
    this.state.pickups.forEach((k: Pickup, i: number) => {
      if (k.active || this.tick < this.pickupAt[i]) return;
      k.active = true;
      this.fx({ k: 'pickupUp', i });
    });
  }

  // ───────────── витрина комнат ─────────────

  protected meta(): RoomMeta {
    const s = this.state;
    return {
      title: s.title, map: s.map, mode: s.mode, phase: s.phase, teamA: this.humans(0), teamB: this.humans(1),
      bots: this.brains.size, score: `${s.scoreA}:${s.scoreB}`,
    };
  }
}
