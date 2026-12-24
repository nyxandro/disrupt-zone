import { Room, ServerError, matchMaker, type Client, type RewindView, type StepContext } from '@colyseus/core';
import {
  MAX_CHAT_LEN, MAX_NAME_LEN, MAX_REWIND_MS, MAX_ROOMS, PEE, ROOM_NAME, TEAMS, TEAM_SIZE, TICK_RATE, sec, type TeamId,
} from '../../shared/config';
import { HEROES } from '../../shared/heroes';
import { MAPS, getMap } from '../../shared/maps';
import type { PickupKind, SpawnPoint } from '../../shared/maps/types';
import { BOT_NAMES, botChat } from '../../shared/phrases';
import type { ChatMsg, ClientMessages, FxEvent, JoinOptions, RoomMeta } from '../../shared/protocol';
import { ArenaState, CmdSchema, Pickup, Player, type Phase } from '../../shared/schema';
import { eyeHeight, stepPlayer, type Cmd } from '../../shared/sim/step';
import { World } from '../../shared/sim/world';
import { createBotBrain } from '../bots/brain';
import type { BotBrain, BotContext, BotLevel } from '../bots/types';
import { MODES, type ModeRules } from '../modes';
import { awards } from './awards';
import { Body, resetForSpawn } from './body';
import { Combat, type CombatHost } from './combat';

const RECONNECT_SEC = 20;
const COUNTDOWN_MS = 5000;
const ENDED_MS = 16_000;
const PICKUP_RESPAWN: Record<PickupKind, number> = { doshik: sec(14), shawarma: sec(35), energy: sec(25), coffee: sec(18) };
/** Сколько накопленных нажатий можно догнать за раз после сетевой заминки. */
const MAX_CATCHUP = 12;

/** Строго целое число: HEROES['2'] и HEROES['length'] для JavaScript тоже «существуют». */
const isHero = (v: unknown): v is number => Number.isInteger(v) && !!HEROES[v as number];
const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, max) : '');

export class ArenaRoom extends Room<{ state: ArenaState; metadata: RoomMeta; input: CmdSchema }> implements CombatHost {
  state = new ArenaState();
  maxClients = TEAM_SIZE * 2;
  /** Слабый компьютер может надолго задуматься над первой отрисовкой: место за ним держим подольше. */
  seatReservationTimeout = 40;
  inputs = this.defineInput(CmdSchema, { bufferMaxSize: 64 });
  rewind = this.allowRewindState({ maxRewindMs: MAX_REWIND_MS });

  world!: World;
  rules!: ModeRules;
  tick = 0;
  private combat!: Combat;
  private readonly bodies = new Map<string, Body>();
  private readonly brains = new Map<string, BotBrain>();
  private readonly pickupAt: number[] = [];
  private queue: FxEvent[] = [];
  private botSeq = 0;
  private metaKey = '';
  private crashed = false;
  /** 0 — команды на своих базах, 1 — поменялись. */
  private sides = 0;
  private rounds = 0;
  private chatterAt = 0;
  private readonly idle: Cmd = { buttons: 0, yaw: 0, pitch: 0, slot: 0, taunt: 0 };

  async onCreate(o: JoinOptions) {
    const open = await matchMaker.query({ name: ROOM_NAME });
    if (open.filter((r) => r.roomId !== this.roomId).length >= MAX_ROOMS) throw new ServerError(503, 'SERVER_FULL: Свободных комнат больше нет. Заходи в одну из открытых или подожди, пока кто-нибудь доиграет.');
    const rules = MODES[o.mode ?? ''];
    if (!rules) throw new ServerError(400, 'ROOM_MODE_UNKNOWN: Такого режима нет. Обнови страницу и попробуй ещё раз.');
    this.rules = rules;
    if (!Object.hasOwn(MAPS, o.map ?? '')) throw new ServerError(400, 'ROOM_MAP_UNKNOWN: Такой карты больше нет. Обнови страницу и попробуй ещё раз.');
    const map = getMap(o.map!);
    this.world = new World(map);
    const s = this.state;
    s.title = clean(o.title, 28) || `Опенспейс №${100 + Math.floor(Math.random() * 900)}`;
    s.map = map.id; s.mode = rules.id; s.scoreLimit = rules.scorePerPlayer * TEAM_SIZE;
    // Боты только по явной просьбе того, кто открыл комнату.
    s.bots = o.bots === true;
    s.botLevel = o.botLevel === 0 || o.botLevel === 2 ? o.botLevel : 1;
    for (const spot of map.pickups) {
      const p = new Pickup();
      p.kind = spot.kind; p.x = spot.x; p.y = spot.y; p.z = spot.z; p.active = true;
      s.pickups.push(p); this.pickupAt.push(0);
    }
    this.combat = new Combat(this);
    this.rewind.attachAll(s.players, { fields: ['x', 'y', 'z'] });
    this.listen();
    this.balanceBots();
    this.setFixedTimestep((ctx) => this.step(ctx), TICK_RATE);
    // Обновления рассылаем сами сразу после тика: так меньше задержка и нет дрожания.
    // Строго после setFixedTimestep: иначе Colyseus заводит запасной таймер часов, и тот крадёт время у симуляции.
    this.patchRate = null;
    this.publishMeta();
  }

  // ───────────── люди ─────────────

  onAuth(_client: Client, o: JoinOptions) {
    if (clean(o?.name, MAX_NAME_LEN).length < 2) throw new ServerError(400, 'NAME_TOO_SHORT: Нужен ник хотя бы из двух букв.');
    if (!isHero(o.hero)) throw new ServerError(400, 'HERO_UNKNOWN: Выбери героя из списка.');
    return true;
  }

  onJoin(client: Client, o: JoinOptions) {
    const humans = [this.humans(0), this.humans(1)];
    const team: TeamId = humans[0] <= humans[1] ? 0 : 1;
    this.dropBot(team);
    const p = this.addPlayer(client.sessionId, clean(o.name, MAX_NAME_LEN), o.hero, team, false);
    if (!this.state.hostId) this.state.hostId = client.sessionId;
    this.system(`${p.name} ворвался в бой, команда «${TEAMS[team].name}»`);
    this.balanceBots();
    this.spawn(p);
    for (const pr of this.combat.flying) {
      client.send('fx', [{ k: 'proj', id: pr.id, kind: pr.kind, owner: pr.owner, p: [pr.x, pr.y, pr.z], v: [pr.vx, pr.vy, pr.vz] }] satisfies FxEvent[]);
    }
    this.publishMeta();
  }

  onDrop(client: Client) {
    // Отказ (клиент оборвался, не успев войти) обрабатывать нечем: уборку сделает onLeave.
    // Но оставить его без внимания нельзя — необработанный отказ гасит весь процесс.
    this.allowReconnection(client, RECONNECT_SEC).catch(() => {});
  }

  /**
   * Сбой в одной комнате не должен ронять остальные. Симуляция после ошибки ненадёжна, поэтому такую комнату закрываем.
   * Ошибки входа и сообщений касаются одного гостя: ему уже отказано, остальные играют дальше.
   */
  onUncaughtException(e: Error, method: string) {
    if (e.cause instanceof ServerError) return; // наш же понятный отказ: он уже ушёл игроку
    console.error(`ROOM_FAILED: комната ${this.roomId}, ${method}`, e.cause ?? e);
    if (method !== 'setFixedTimestep' || this.crashed) return;
    this.crashed = true;
    void this.disconnect();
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
    const on = <K extends keyof ClientMessages>(k: K, f: (p: Player, m: ClientMessages[K], b: Body) => void) =>
      this.onMessage(k, (client: Client, m: ClientMessages[K]) => {
        const p = this.state.players.get(client.sessionId);
        if (p) f(p, m, this.body(p.id));
      });
    on('chat', (p, m, b) => {
      const text = clean(m, MAX_CHAT_LEN);
      if (!text || this.now() - b.chatAt < 600) return;
      b.chatAt = this.now();
      this.say({ id: p.id, name: p.name, team: p.team, text, dead: !p.alive });
    });
    on('ping', (p, m) => { if (Number.isFinite(m)) p.ping = Math.max(0, Math.min(999, Math.round(m))); });
    on('hero', (p, m, b) => {
      if (!isHero(m)) return;
      // Посреди боя герой меняется при следующем появлении, иначе Палыч на бегу превратится в кита.
      if (this.state.phase === 'playing') b.nextHero = m; else { b.nextHero = -1; p.hero = m; }
    });
    on('team', (p, m, b) => {
      if ((m !== 0 && m !== 1) || m === p.team) return;
      if (this.now() - b.lastTeamSwitch < 3000) { this.tell(p, 'Не мельтеши', 'Менять команду можно раз в три секунды'); return; }
      if (this.humans(m) >= TEAM_SIZE) { this.tell(p, 'Там битком', 'В команде соперника уже пять живых людей'); return; }
      b.lastTeamSwitch = this.now();
      this.dropBot(m);
      p.team = m; p.kills = p.deaths = p.assists = p.streak = 0;
      this.system(`${p.name} переобулся в «${TEAMS[m].name}»`);
      this.balanceBots();
      b.dealt = 0; p.damage = 0;
      // В бою перебежчик выходит через возрождение: иначе смена команды лечила бы и уносила из-под огня.
      if (this.state.phase !== 'playing') this.spawn(p);
      else if (p.alive) { p.alive = false; p.hp = 0; p.respawnAt = this.now() + this.rules.respawnMs; }
      this.publishMeta();
    });
    on('bots', (p, m) => {
      if (p.id !== this.state.hostId || !m) return;
      const level = m.level === 0 || m.level === 2 ? m.level : 1;
      if (level !== this.state.botLevel) { this.state.botLevel = level; for (const id of [...this.brains.keys()]) this.brains.set(id, createBotBrain(id, level, this.world)); }
      this.state.bots = !!m.on;
      this.balanceBots();
      this.publishMeta();
    });
    on('start', (p) => {
      if (p.id === this.state.hostId && this.state.phase === 'countdown') this.state.phaseEndsAt = this.now() + 800;
    });
  }

  // ───────────── состав ─────────────

  private count(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team) n++; return n; }
  private humans(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team && !p.bot) n++; return n; }

  private addPlayer(id: string, name: string, hero: number, team: number, bot: boolean): Player {
    const p = new Player();
    p.id = id; p.name = name; p.hero = hero; p.team = team; p.bot = bot;
    if (bot) p.ping = 3 + Math.floor(Math.random() * 20);
    this.bodies.set(id, new Body());
    this.state.players.set(id, p);
    return p;
  }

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
        const p = this.addPlayer(id, pick(names), pick(heroes), team, true);
        this.brains.set(id, createBotBrain(id, this.state.botLevel as BotLevel, this.world));
        this.spawn(p);
      }
    }
  }

  // ───────────── CombatHost ─────────────

  now() { return this.clock.elapsedTime; }
  body(id: string): Body {
    const b = this.bodies.get(id);
    if (!b) throw new Error(`PLAYER_BODY_MISSING: нет серверных данных игрока ${id}`);
    return b;
  }
  viewOf(p: Player): RewindView | null { return p.bot ? null : this.rewind.lastSeenBy(p.id); }
  fx(e: FxEvent) { this.queue.push(e); }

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
  private say(m: ChatMsg) { this.broadcast('chat', m); }
  private system(text: string) { this.say({ id: '', name: '', team: 2, text, system: true }); }
  private tell(p: Player, text: string, sub: string) { this.clients.getById(p.id)?.send('announce', { text, sub, kind: 'warn' }); }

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

  private setPhase(phase: Phase, ms: number) {
    this.state.phase = phase;
    this.state.phaseEndsAt = ms > 0 ? this.now() + ms : 0;
    this.publishMeta();
  }

  private startCountdown() {
    const s = this.state;
    s.scoreA = s.scoreB = 0; s.winner = 2;
    // Стороны карты не бывают совсем равны: каждый бой команды меняются базами.
    this.sides = this.rounds++ % 2;
    this.combat.clear();
    this.world.broken.clear(); s.broken.clear();
    this.fx({ k: 'glassReset' });
    s.pickups.forEach((p: Pickup, i: number) => { p.active = true; this.pickupAt[i] = 0; });
    s.scoreLimit = this.rules.scorePerPlayer * Math.max(this.count(0), this.count(1));
    this.setPhase('countdown', COUNTDOWN_MS);
    for (const p of s.players.values()) {
      p.kills = p.deaths = p.assists = p.streak = p.peed = p.mocked = p.damage = 0;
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

  private step(ctx: StepContext) {
    this.tick = ctx.tick;
    this.flow();
    const s = this.state, dt = ctx.dt, now = this.now();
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
    this.restorePickups();
    this.chatter();
    // События раньше состояния: кукла должна узнать силу удара до того, как увидит смерть.
    if (this.queue.length) { this.broadcast('fx', this.queue); this.queue = []; }
    this.broadcastPatch();
  }

  /**
   * Нажатия человека, по одному на шаг симуляции. Запас budget копится, только пока шагов не было,
   * поэтому после заминки игрок догоняет время, но никогда его не обгоняет.
   */
  private human(p: Player, b: Body, dt: number) {
    b.budget = Math.min(MAX_CATCHUP, b.budget + 1);
    const input = this.inputs.get(p.id);
    // Безнадёжно старое не проигрываем: иначе все действия навсегда запаздывали бы на длину очереди.
    while (input.size > MAX_CATCHUP) input.next();
    let got = false;
    while (b.budget >= 1) {
      const cmd = input.next();
      if (!cmd) break;
      b.budget--; got = true;
      this.apply(p, cmd, dt);
    }
    // Остаток очереди сливаем понемногу, выбрасывая повторы: нажатия и отпускания кнопок не теряются.
    b.lagging = input.size >= 2 ? b.lagging + 1 : 0;
    if (b.lagging > 20 && b.lagging % 6 === 0) {
      const next = input.peek()[0];
      if (next && next.buttons === p.btn && next.taunt === 0 && next.slot === p.weapon) input.next();
    }
    if (got) { b.silent = 0; return; }
    // Вкладка свёрнута или связь пропала: тело не должно висеть в воздухе и стрелять.
    if (++b.silent > 15) {
      b.budget--;
      this.idle.yaw = p.yaw; this.idle.pitch = p.pitch; this.idle.slot = p.weapon;
      this.apply(p, this.idle, dt);
    }
  }

  /** Время от времени кто-нибудь из ботов несёт чушь. */
  private chatter() {
    if (this.state.phase !== 'playing' || this.tick < this.chatterAt) return;
    this.chatterAt = this.tick + sec(25 + Math.random() * 15);
    const bots = [...this.state.players.values()].filter((p) => p.bot && p.alive);
    const p = bots[Math.floor(Math.random() * bots.length)];
    if (p) this.botSays(p, 'idle');
  }

  private apply(p: Player, cmd: Cmd, dt: number) {
    p.yaw = cmd.yaw; p.pitch = cmd.pitch;
    stepPlayer(p, cmd, this.world, dt, (e) => this.combat.handle(p, e));
  }

  // ───────────── подборы ─────────────

  private takePickups(p: Player) {
    this.state.pickups.forEach((k: Pickup, i: number) => {
      if (!k.active || Math.abs(p.x - k.x) > 0.95 || Math.abs(p.z - k.z) > 0.95 || Math.abs(p.y - k.y) > 1.3) return;
      const kind = k.kind as PickupKind;
      if (kind === 'doshik') { if (p.hp >= 100) return; this.combat.heal(p, 35); }
      else if (kind === 'shawarma') { if (p.hp >= 100) return; this.combat.heal(p, 100); }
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

  private publishMeta() {
    const s = this.state;
    const meta: RoomMeta = {
      title: s.title, map: s.map, mode: s.mode, phase: s.phase, teamA: this.humans(0), teamB: this.humans(1),
      bots: this.brains.size, score: `${s.scoreA}:${s.scoreB}`,
    };
    const key = JSON.stringify(meta);
    if (key === this.metaKey) return;
    this.metaKey = key;
    void this.setMetadata(meta);
  }
}

