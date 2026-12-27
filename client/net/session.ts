import { Callbacks, Client, ErrorCode, MatchMakeError, Predict, type Room } from '@colyseus/sdk';
import { BUILD } from '../../shared/build';
import { INTERP_DELAY_MS, LOBBY_NAME, ROOM_NAME, SERVER_PORT, STORY_ROOM, TICK_MS } from '../../shared/config';
import type { ClientMessages, JoinOptions, RoomMeta, ServerMessages } from '../../shared/protocol';
import { CmdSchema, type ArenaState, type Player } from '../../shared/schema';
import { SIM_FIELDS, stepPlayer, type Cmd, type SimEvent, type SimPlayer } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import { VOICE_MSG } from '../../shared/voice';
import { loadout } from '../../shared/weapons';
import type { RoomRow } from '../contracts';
import { gated, syncWorld, type Hooks, type PropStage } from './sync';

/** В разработке игра и сервер на соседних портах; собранную игру раздаёт сам сервер. */
const endpoint = import.meta.env.DEV ? `${location.protocol}//${location.hostname}:${SERVER_PORT}` : location.origin;
const client = new Client(endpoint);

/** Ошибка, которую можно показать игроку как есть. */
export class GameError extends Error {
  constructor(readonly code: string, text: string, cause?: unknown) { super(text, { cause }); }
}

/** Код отказа быстрой игры: заходить некуда. */
export const NO_ROOMS = 'NO_OPEN_ROOMS';

/** Наши серверные ошибки приходят как «КОД: текст»; остальное переводим на человеческий. */
export function explain(e: unknown): GameError {
  if (e instanceof GameError) return e;
  const msg = e instanceof Error ? e.message : String(e);
  const own = /^([A-Z][A-Z0-9_]+): ([\s\S]+)$/.exec(msg);
  if (own) return new GameError(own[1], own[2], e);
  if (/locked|not found|no rooms|seat|full/i.test(msg)) return new GameError('ROOM_GONE', 'Комната уже закрылась или забита под завязку. Выбери другую или создай свою.', e);
  return new GameError('SERVER_UNREACHABLE', 'Не удалось достучаться до сервера. Проверь, что он запущен, и попробуй ещё раз.', e);
}

/** Живой список комнат для меню: и дедматч, и прохождение (у него в описании есть story). */
export async function watchLobby(onRooms: (rooms: RoomRow[]) => void, onLost: () => void): Promise<() => void> {
  type Raw = { roomId: string; clients: number; maxClients: number; metadata?: RoomMeta };
  const lobby = await client.joinOrCreate(LOBBY_NAME);
  const rooms = new Map<string, Raw>();
  const push = () => onRooms([...rooms.values()].flatMap((r) => (r.metadata ? [{ ...r.metadata, roomId: r.roomId, clients: r.clients, maxClients: r.maxClients }] : [])));
  lobby.onMessage('rooms', (list: Raw[]) => { rooms.clear(); for (const r of list) rooms.set(r.roomId, r); push(); });
  lobby.onMessage('+', ([id, r]: [string, Raw]) => { rooms.set(id, r); push(); });
  lobby.onMessage('-', (id: string) => { rooms.delete(id); push(); });
  let stopped = false;
  // Список переподключаем сами и сразу: держать место в лобби незачем.
  lobby.reconnection.enabled = false;
  lobby.onLeave(() => { if (!stopped) onLost(); });
  return () => { stopped = true; void lobby.leave(); };
}

export interface SessionEvents {
  onFx(m: ServerMessages['fx']): void;
  onChat(m: ServerMessages['chat']): void;
  onAnnounce(m: ServerMessages['announce']): void;
  onAwards(m: ServerMessages['awards']): void;
  onFinish(m: ServerMessages['finish']): void;
  onTravel(m: ServerMessages['travel']): void;
  /** Чей-то голос или подтверждение, что наш слышно (shared/voice.ts). */
  onVoice(bytes: Uint8Array): void;
  onPlayerAdd(p: Player): void;
  onPlayerRemove(id: string): void;
  /** Предмет карты цел, побит или разбит; при входе приходит за каждый повреждённый. */
  onProp(i: number, stage: PropStage): void;
  /** Действие нашего игрока, сыгранное сразу, не дожидаясь сервера. */
  onLocal(e: SimEvent): void;
  onDrop(): void;
  onReconnect(): void;
  onLeave(code: number): void;
}

/** quick — к людям в дедматч; create и story — открыть свою комнату; join — в любую по номеру. */
export type OpenKind = 'quick' | 'create' | 'story' | { join: string };

type ArenaRoomClient = Room<any, ArenaState>;
/** Поза моба и босса: p0..p7 сглаживаются вместе с положением. */
const MOB_POSE = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];

const NOOP = () => {};
/** Столько байт ждёт отправки у говорящего — связь захлебнулась. */
const VOICE_JAM = 8 * 1024;

/** Одна игровая комната: ввод, предсказание своего игрока и сглаживание чужих. */
export class Session {
  /** Насколько номер тика сервера впереди часов комнаты, в тиках. */
  private tickLead = NaN;
  private lastTick = 0;
  private left = false;

  private constructor(
    readonly room: ArenaRoomClient,
    readonly self: Player,
    readonly predict: Predict<ArenaState>,
    private readonly input: { data: Cmd; send(): void },
    private readonly me: { state: SimPlayer; reset(): void },
    private readonly world: World,
  ) {
    if (room.state.mode === 'story') room.onStateChange(() => this.countTicks());
  }

  get state(): ArenaState { return this.room.state; }
  get id(): string { return this.room.sessionId; }
  /** Точное предсказанное состояние своего игрока. */
  get sim(): SimPlayer { return this.me.state; }
  get serverNow(): number { return this.room.clock.serverNow(); }
  get ping(): number { return Math.round(this.room.clock.smoothedRtt()); }

  /** Сервер подписывает номером тика каждый шаг игрока; запоминаем, как он соотносится с часами комнаты. */
  private countTicks() {
    let c = 0;
    for (const p of this.state.players.values()) if (p.clock > c) c = p.clock;
    if (c === this.lastTick) return;
    this.lastTick = c;
    // Без площадок шаг свой номер не прибавляет (см. stepPlayer), и он отстаёт на единицу.
    const lead = c + (this.world.movers.length ? 0 : 1) - this.room.clock.lastServerTime() / TICK_MS;
    this.tickLead = Math.abs(lead - this.tickLead) < 8 ? this.tickLead + (lead - this.tickLead) * 0.1 : lead;
  }
  private get serverTick(): number { return Number.isNaN(this.tickLead) ? this.lastTick : this.serverNow / TICK_MS + this.tickLead; }
  /** Тик (дробный), в котором сервер разберёт то, что игрок делает прямо сейчас: по нему едут площадки и бьют ловушки. */
  get ownTick(): number {
    return this.world.movers.length ? this.predict.value(this.self, 'clock') : this.serverTick + this.room.clock.smoothedRtt() / 2 / TICK_MS;
  }
  /** Тик (дробный), в котором нарисованы мобы и чужие игроки: они всегда немного в прошлом. */
  get farTick(): number { return this.serverTick - (INTERP_DELAY_MS + this.room.clock.smoothedRtt() / 2) / TICK_MS; }

  static async open(kind: OpenKind, entry: JoinOptions, prepare: (map: string) => Promise<World>, ev: SessionEvents): Promise<Session> {
    let raw: Room;
    const o: JoinOptions = { ...entry, build: BUILD };
    try {
      // Быстрая игра только заходит к людям: новую комнату игрок открывает сам и сам решает про ботов.
      raw = kind === 'quick' ? await client.join(ROOM_NAME, o)
        : kind === 'create' ? await client.create(ROOM_NAME, o)
        : kind === 'story' ? await client.create(STORY_ROOM, o)
        : await client.joinById(kind.join, o);
    } catch (e) {
      if (kind === 'quick' && e instanceof MatchMakeError && e.code === ErrorCode.MATCHMAKE_INVALID_CRITERIA) throw new GameError(NO_ROOMS, 'Открытых комнат сейчас нет. Создай свою.', e);
      throw explain(e);
    }
    const room = raw as unknown as ArenaRoomClient;
    // Сообщения подписываем до ожидания состояния, иначе первые события потеряются.
    room.onMessage('fx', (m) => ev.onFx(m));
    room.onMessage('chat', (m) => ev.onChat(m));
    room.onMessage('announce', (m) => ev.onAnnounce(m));
    room.onMessage('awards', (m) => ev.onAwards(m));
    room.onMessage('finish', (m) => ev.onFinish(m));
    room.onMessage('travel', (m) => ev.onTravel(m));
    room.onMessage(VOICE_MSG, (m) => ev.onVoice(m));

    const self = await new Promise<Player>((resolve, reject) => {
      const timer = setTimeout(() => { void room.leave(); reject(new GameError('JOIN_TIMEOUT', 'Сервер впустил, но молчит. Попробуй зайти ещё раз.')); }, 8000);
      const check = () => { const p = room.state?.players?.get(room.sessionId); if (p) { clearTimeout(timer); room.onStateChange.remove(check); resolve(p); } };
      room.onStateChange(check);
      check();
    });

    // Обрыв возможен и пока строится арена, поэтому слушаем связь уже сейчас. Место сервер держит 20 секунд.
    let gone = false;
    room.reconnection.maxRetries = 7; room.reconnection.maxDelay = 3000; room.reconnection.minUptime = 1000;
    room.onDrop(() => ev.onDrop());
    room.onReconnect(() => ev.onReconnect());
    room.onLeave((code) => { gone = true; ev.onLeave(code); });
    let world: World;
    try { world = await prepare(room.state.map); } catch (e) { void room.leave(); throw e; }
    world.kit = loadout(room.state.mode);
    if (gone) throw new GameError('ROOM_LOST', 'Связь с комнатой пропала, пока строилась арена. Попробуй зайти ещё раз.');

    const input = room.input({ type: CmdSchema });
    if (input.tickRate === undefined) throw new GameError('SERVER_NO_TICK_RATE', 'Версия сервера не подходит к игре. Обнови страницу.');
    const predict = Predict.get(room, { mode: 'lerp', delay: INTERP_DELAY_MS }) as unknown as Predict<ArenaState>;
    predict.attachAll('players', { mode: 'lerp', fields: ['x', 'y', 'z'], snap: 3 } as never);
    predict.attachAll('players', { mode: 'lerp', fields: ['yaw', 'pitch'], angle: true } as never);
    const story = room.state.mode === 'story';
    if (story) {
      const nest = predict as unknown as { attachAll(owner: object, key: string, o: object): void };
      nest.attachAll(room.state.story, 'mobs', { mode: 'lerp', fields: ['x', 'y', 'z'], snap: 3 });
      nest.attachAll(room.state.story, 'mobs', { mode: 'lerp', fields: ['yaw', 'pitch'], angle: true });
      nest.attachAll(room.state.story, 'mobs', { mode: 'lerp', fields: MOB_POSE });
      // Номер тика, в котором нарисован чужой игрок: по нему видно, где тогда была его площадка.
      predict.attachAll('players', { mode: 'lerp', fields: ['clock'], snap: 30 } as never);
    }
    const me = predict.reconciler(self as object as SimPlayer, {
      input: input as never,
      fields: SIM_FIELDS as never,
      step: (ctx: { dt: number; isReplay: boolean }, s: SimPlayer, cmd: unknown) => stepPlayer(s, cmd as Cmd, world, ctx.dt, ctx.isReplay ? NOOP : ev.onLocal),
      smoothMs: 60,
      snap: 2.5,
      ...(import.meta.env.DEV ? { warnOnDivergence: 0.08 } : {}),
    } as never) as unknown as { state: SimPlayer; reset(): void };

    const session = new Session(room, self, predict, input as unknown as { data: Cmd; send(): void }, me, world);
    const cb = gated(Callbacks.get(room as never) as unknown as Hooks, () => !session.left);
    syncWorld(cb, room.state, world, (i, stage) => ev.onProp(i, stage));
    cb.onAdd('players', (p) => ev.onPlayerAdd(p));
    cb.onRemove('players', (_p, key) => ev.onPlayerRemove(key));
    return session;
  }

  /** Сколько шагов симуляции пора отправить в этом кадре. */
  steps(now: number): number { return this.predict.tick(now); }

  sendCmd(c: Cmd) {
    const d = this.input.data;
    d.buttons = c.buttons; d.yaw = c.yaw; d.pitch = c.pitch; d.slot = c.slot; d.taunt = c.taunt;
    this.input.send();
  }

  send<K extends keyof ClientMessages>(k: K, m: ClientMessages[K]) { this.room.send(k, m); }

  /**
   * Кусочек голоса; false — не ушёл. Без связи не отправляем вовсе: Colyseus сложил бы речь в очередь и после возвращения выпалил старое.
   * Если сеть не успевает за игрой, голос тоже подождёт: нажатия важнее.
   */
  sendVoice(bytes: Uint8Array): boolean {
    const { connection, reconnection } = this.room;
    if (this.left || reconnection.isReconnecting || !connection.isOpen) return false;
    if ((connection.transport as unknown as { ws: WebSocket }).ws.bufferedAmount > VOICE_JAM) return false;
    this.room.sendBytes(VOICE_MSG, bytes);
    return true;
  }

  leave() { this.left = true; this.predict.dispose(); void this.room.leave(); }
}
