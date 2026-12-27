/** Общее для дедматча и прохождения: вход людей, их нажатия, чат, рассылка событий и состояния. Правила — у наследников. */
import { Room, ServerError, matchMaker, type Client, type RewindView, type StepContext } from '@colyseus/core';
import { BUILD } from '../../shared/build';
import { MAX_CHAT_LEN, MAX_NAME_LEN, MAX_REWIND_MS, MAX_ROOMS, ROOM_NAME, STORY_ROOM, TICK_RATE } from '../../shared/config';
import { HEROES } from '../../shared/heroes';
import type { MapDef } from '../../shared/maps/types';
import { BOT_NAMES, botChat, type BotChatKind } from '../../shared/phrases';
import type { ChatMsg, ClientMessages, FxEvent, JoinOptions, RoomMeta } from '../../shared/protocol';
import { ArenaState, CmdSchema, Player, type Phase } from '../../shared/schema';
import { retime, stepPlayer, type Cmd, type SimEvent } from '../../shared/sim/step';
import { World } from '../../shared/sim/world';
import { VOICE_MSG } from '../../shared/voice';
import { loadout } from '../../shared/weapons';
import type { ModeRules } from '../modes';
import { Body } from './body';
import { PropBreaker } from './breakables';
import { Combat } from './combat';
import type { CombatHost, MobTargets } from './host';
import { VoiceRelay } from './voice';

const RECONNECT_SEC = 20;
/** Сколько накопленных нажатий можно догнать за раз после сетевой заминки. */
const MAX_CATCHUP = 12;

/** Строго целое число: HEROES['2'] и HEROES['length'] для JavaScript тоже «существуют». */
export const isHero = (v: unknown): v is number => Number.isInteger(v) && !!HEROES[v as number];
export const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, max) : '');

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export abstract class BattleRoom extends Room<{ state: ArenaState; metadata: RoomMeta; input: CmdSchema }> implements CombatHost {
  state = new ArenaState();
  /** Слабый компьютер может надолго задуматься над первой отрисовкой: место за ним держим подольше. */
  seatReservationTimeout = 40;
  inputs = this.defineInput(CmdSchema, { bufferMaxSize: 64 });
  rewind = this.allowRewindState({ maxRewindMs: MAX_REWIND_MS });

  world!: World;
  rules!: ModeRules;
  tick = 0;
  props!: PropBreaker;
  mobs: MobTargets | null = null;
  combat!: Combat;
  protected readonly bodies = new Map<string, Body>();
  protected queue: FxEvent[] = [];
  private readonly voice = new VoiceRelay(this);
  private metaKey = '';
  private crashed = false;
  private botSeq = 0;
  /** До какого мига боты в чат не пишут. */
  private hushUntil = 0;
  private readonly idle: Cmd = { buttons: 0, yaw: 0, pitch: 0, slot: 0, taunt: 0 };

  /**
   * Проверяет, что сервер потянет ещё одну комнату, и готовит мир. Зовётся первым делом в onCreate наследника.
   * from — комната, которую эта сменит: место на сервере у них одно на двоих.
   */
  protected async prepare(map: MapDef, rules: ModeRules, title: string, from = '') {
    const open = [...await matchMaker.query({ name: ROOM_NAME }), ...await matchMaker.query({ name: STORY_ROOM })];
    if (open.filter((r) => r.roomId !== this.roomId && r.roomId !== from).length >= MAX_ROOMS) throw new ServerError(503, 'SERVER_FULL: Свободных комнат больше нет. Заходи в одну из открытых или подожди, пока кто-нибудь доиграет.');
    this.rules = rules;
    this.world = new World(map); this.world.kit = loadout(rules.id);
    this.state.title = title; this.state.map = map.id; this.state.mode = rules.id;
    this.props = new PropBreaker(this);
    this.combat = new Combat(this);
    this.rewind.attachAll(this.state.players, { fields: ['x', 'y', 'z'] });
    this.listenCommon();
  }
  /** Запуск часов симуляции: последним делом в onCreate наследника. */
  protected run() {
    this.setFixedTimestep((ctx) => this.step(ctx), TICK_RATE);
    // Обновления рассылаем сами сразу после тика: так меньше задержка и нет дрожания.
    // Строго после setFixedTimestep: иначе Colyseus заводит запасной таймер часов, и тот крадёт время у симуляции.
    this.patchRate = null;
    this.publishMeta();
  }

  // ───────────── люди ─────────────

  onAuth(_client: Client, o: JoinOptions) {
    if (BUILD && o?.build !== BUILD) throw new ServerError(400, 'GAME_OUTDATED: Вышла новая версия игры. Обнови страницу.');
    if (clean(o?.name, MAX_NAME_LEN).length < 2) throw new ServerError(400, 'NAME_TOO_SHORT: Нужен ник хотя бы из двух букв.');
    if (!isHero(o.hero)) throw new ServerError(400, 'HERO_UNKNOWN: Выбери героя из списка.');
    return true;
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

  protected on<K extends keyof ClientMessages>(k: K, f: (p: Player, m: ClientMessages[K], b: Body) => void) {
    this.onMessage(k, (client: Client, m: ClientMessages[K]) => {
      const p = this.state.players.get(client.sessionId);
      if (p) f(p, m, this.body(p.id));
    });
  }
  private listenCommon() {
    this.on('chat', (p, m, b) => {
      const text = clean(m, MAX_CHAT_LEN);
      if (!text || this.now() - b.chatAt < 600) return;
      b.chatAt = this.now();
      this.say({ id: p.id, name: p.name, team: p.team, text, dead: !p.alive });
    });
    this.on('ping', (p, m) => { if (Number.isFinite(m)) p.ping = Math.max(0, Math.min(999, Math.round(m))); });
    this.on('hear', (p, m) => this.voice.listen(p, m !== false));
    this.onMessageBytes(VOICE_MSG, (client: Client, bytes: unknown) => {
      const p = this.state.players.get(client.sessionId);
      if (p) this.voice.take(p, bytes);
    });
  }

  protected newPlayer(id: string, name: string, hero: number, team: number, bot: boolean): Player {
    const p = new Player();
    p.id = id; p.name = name; p.hero = hero; p.team = team; p.bot = bot;
    if (bot) p.ping = 3 + Math.floor(Math.random() * 20);
    this.bodies.set(id, new Body());
    this.state.players.set(id, p);
    return p;
  }

  protected count(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team) n++; return n; }
  protected humans(team: number) { let n = 0; for (const p of this.state.players.values()) if (p.team === team && !p.bot) n++; return n; }

  /** Бот с именем, которого в комнате ещё нет, и героем, которого нет в его команде. Мозги ему даёт наследник. */
  protected newBot(team: number): Player {
    const all = [...this.state.players.values()];
    const names = BOT_NAMES.filter((n) => !all.some((p) => p.name === n));
    const heroes = HEROES.map((h) => h.id).filter((h) => !all.some((p) => p.team === team && p.hero === h));
    return this.newPlayer(`bot-${++this.botSeq}`, pick(names), pick(heroes), team, true);
  }

  /**
   * Единственный путь ботов в чат: после реплики любого из них остальные молчат rules.botHushMs. Пишет не сразу, будто печатает.
   * last — прощание в конце боя: одна реплика, паузу она не ждёт.
   */
  botSays(p: Player, text: string, last = false) {
    const now = this.now(), typing = 500 + Math.random() * 1400;
    if (now < this.hushUntil && !last) return;
    this.hushUntil = now + typing + this.rules.botHushMs;
    this.clock.setTimeout(() => {
      if (this.state.players.has(p.id)) this.say({ id: p.id, name: p.name, team: p.team, text, dead: !p.alive });
    }, typing);
  }
  protected botChats(p: Player, kind: BotChatKind, last = false) { this.botSays(p, botChat(kind, p.hero, this.world.map.id), last); }

  /** Вошедшему посреди боя: снаряды, которые уже летят. */
  protected showFlying(client: Client) {
    for (const pr of this.combat.flying) {
      client.send('fx', [{ k: 'proj', id: pr.id, kind: pr.kind, owner: pr.owner, p: [pr.x, pr.y, pr.z], v: [pr.vx, pr.vy, pr.vz] }] satisfies FxEvent[]);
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
  abstract onKill(victim: Player, killer: Player | null, weapon: number): void;
  abstract onHurt(victim: Player, by: string): void;
  abstract onSoaked(victim: Player, by: Player): void;
  onDown(_victim: Player, _by: string, _weapon: number, _line: string): boolean { return false; }
  onFell(_p: Player): boolean { return false; }

  say(m: ChatMsg) { this.broadcast('chat', m); }
  protected system(text: string) { this.say({ id: '', name: '', team: 2, text, system: true }); }
  protected tell(p: Player, text: string, sub: string) { this.clients.getById(p.id)?.send('announce', { text, sub, kind: 'warn' }); }

  // ───────────── ход ─────────────

  protected setPhase(phase: Phase, ms: number) {
    this.state.phase = phase;
    this.state.phaseEndsAt = ms > 0 ? this.now() + ms : 0;
    this.publishMeta();
  }

  /** Один тик комнаты; в конце наследник зовёт flush(). */
  protected abstract step(ctx: StepContext): void;

  /**
   * События раньше состояния: кукла должна узнать силу удара до того, как увидит смерть. Голос последним: игра важнее.
   * Всё за тик уходит каждому одной записью в сеть, поэтому голос не дробит обновления игры на лишние пакеты.
   */
  protected flush() {
    this.batchMessages(() => {
      if (this.queue.length) { this.broadcast('fx', this.queue); this.queue = []; }
      this.broadcastPatch();
      this.voice.flush();
    });
  }

  /**
   * Нажатия человека, по одному на шаг симуляции. Запас budget копится, только пока шагов не было,
   * поэтому после заминки игрок догоняет время, но никогда его не обгоняет.
   */
  protected human(p: Player, b: Body, dt: number) {
    b.budget = Math.min(MAX_CATCHUP, b.budget + 1);
    const input = this.inputs.get(p.id);
    // Безнадёжно старое не проигрываем: иначе все действия навсегда запаздывали бы на длину очереди.
    while (input.size > MAX_CATCHUP) input.next();
    let got = false;
    while (b.budget >= 1) {
      const cmd = input.next();
      if (!cmd) break;
      b.budget--; got = true;
      this.apply(p, cmd, dt, b.budget);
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

  /**
   * Один шаг игрока; owed — сколько его шагов сервер ещё должен доиграть. Площадки едут по номеру тика (шаг сам прибавит единицу),
   * поэтому часы игрока отстают ровно на этот долг: в каждом шаге площадка стоит там же, где была у него на экране.
   */
  protected apply(p: Player, cmd: Cmd, dt: number, owed = 0) {
    p.yaw = cmd.yaw; p.pitch = cmd.pitch;
    retime(p, this.tick - 1 - owed, this.world);
    stepPlayer(p, cmd, this.world, dt, (e) => { this.combat.handle(p, e); this.onSim(p, e); });
    this.world.setClock(this.tick);
  }
  /** Наследнику: что игрок сделал в этот тик. */
  protected onSim(_p: Player, _e: SimEvent): void {}

  // ───────────── витрина комнат ─────────────

  protected abstract meta(): RoomMeta;
  protected publishMeta() {
    const meta = this.meta(), key = JSON.stringify(meta);
    if (key === this.metaKey) return;
    this.metaKey = key;
    void this.setMetadata(meta);
  }
}
