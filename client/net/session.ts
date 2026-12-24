import { Callbacks, Client, ErrorCode, MatchMakeError, Predict, type Room } from '@colyseus/sdk';
import { INTERP_DELAY_MS, LOBBY_NAME, ROOM_NAME, SERVER_PORT } from '../../shared/config';
import type { ClientMessages, JoinOptions, RoomMeta, ServerMessages } from '../../shared/protocol';
import { CmdSchema, type ArenaState, type Player } from '../../shared/schema';
import { SIM_FIELDS, stepPlayer, type Cmd, type SimEvent, type SimPlayer } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import type { RoomRow } from '../contracts';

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

/** Живой список комнат для меню. */
export async function watchLobby(onRooms: (rooms: RoomRow[]) => void, onLost: () => void): Promise<() => void> {
  type Raw = { roomId: string; clients: number; maxClients: number; metadata?: RoomMeta };
  const lobby = await client.joinOrCreate(LOBBY_NAME, { filter: { name: ROOM_NAME } });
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
  onPlayerAdd(p: Player): void;
  onPlayerRemove(id: string): void;
  /** Действие нашего игрока, сыгранное сразу, не дожидаясь сервера. */
  onLocal(e: SimEvent): void;
  onDrop(): void;
  onReconnect(): void;
  onLeave(code: number): void;
}

type ArenaRoomClient = Room<any, ArenaState>;

const NOOP = () => {};

/** Одна игровая комната: ввод, предсказание своего игрока и сглаживание чужих. */
export class Session {
  private constructor(
    readonly room: ArenaRoomClient,
    readonly self: Player,
    readonly predict: Predict<ArenaState>,
    private readonly input: { data: Cmd; send(): void },
    private readonly me: { state: SimPlayer; reset(): void },
  ) {}

  get state(): ArenaState { return this.room.state; }
  get id(): string { return this.room.sessionId; }
  /** Точное предсказанное состояние своего игрока. */
  get sim(): SimPlayer { return this.me.state; }
  get serverNow(): number { return this.room.clock.serverNow(); }
  get ping(): number { return Math.round(this.room.clock.smoothedRtt()); }

  static async open(kind: 'quick' | 'create' | { join: string }, o: JoinOptions, prepare: (map: string) => Promise<World>, ev: SessionEvents): Promise<Session> {
    let raw: Room;
    try {
      // Быстрая игра только заходит к людям: новую комнату игрок открывает сам и сам решает про ботов.
      raw = kind === 'quick' ? await client.join(ROOM_NAME, o)
        : kind === 'create' ? await client.create(ROOM_NAME, o)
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
    const world = await prepare(room.state.map);
    if (gone) throw new GameError('ROOM_LOST', 'Связь с комнатой пропала, пока строилась арена. Попробуй зайти ещё раз.');

    const input = room.input({ type: CmdSchema });
    if (input.tickRate === undefined) throw new GameError('SERVER_NO_TICK_RATE', 'Версия сервера не подходит к игре. Обнови страницу.');
    const predict = Predict.get(room, { mode: 'lerp', delay: INTERP_DELAY_MS }) as unknown as Predict<ArenaState>;
    predict.attachAll('players', { mode: 'lerp', fields: ['x', 'y', 'z'], snap: 3 } as never);
    predict.attachAll('players', { mode: 'lerp', fields: ['yaw', 'pitch'], angle: true } as never);
    const me = predict.reconciler(self as object as SimPlayer, {
      input: input as never,
      fields: SIM_FIELDS as never,
      step: (ctx: { dt: number; isReplay: boolean }, s: SimPlayer, cmd: unknown) => stepPlayer(s, cmd as Cmd, world, ctx.dt, ctx.isReplay ? NOOP : ev.onLocal),
      smoothMs: 60,
      snap: 2.5,
      ...(import.meta.env.DEV ? { warnOnDivergence: 0.08 } : {}),
    } as never) as unknown as { state: SimPlayer; reset(): void };

    const session = new Session(room, self, predict, input as unknown as { data: Cmd; send(): void }, me);
    const cb = Callbacks.get(room as never) as unknown as {
      onAdd(k: string, f: (v: never, key: string) => void): void; onRemove(k: string, f: (v: never, key: string) => void): void;
    };
    cb.onAdd('broken', (_v, key) => { world.broken.add(Number(key)); });
    cb.onRemove('broken', (_v, key) => { world.broken.delete(Number(key)); });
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

  leave() { this.predict.dispose(); void this.room.leave(); }
}
