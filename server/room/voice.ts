/** Голос на сервере: проверяет, кто и сколько шлёт, и раздаёт остальным вместе с очередным обновлением игры. */
import { ClientState, type Client } from '@colyseus/core';
import type { ArenaState, Player } from '../../shared/schema';
import { VOICE_ACK_EVERY, VOICE_LIMIT, VOICE_MSG, canTalk, readVoice, signVoice } from '../../shared/voice';

/** Что голосу нужно от комнаты. */
interface VoiceHost {
  readonly state: ArenaState;
  readonly clients: Iterable<Client> & { get(id: string): Client | undefined };
  now(): number;
  broadcastBytes(type: string, bytes: Uint8Array, o: { except: Client[] }): void;
}
/** Линия одного игрока. */
interface Line { left: number; at: number; passed: number; hears: boolean }

/** Сколько байт этому клиенту ещё не ушло в сеть: у сокета ws это готовое число. */
const backlog = (c: Client) => (c.ref as unknown as { bufferedAmount: number }).bufferedAmount;

export class VoiceRelay {
  /** Живёт ровно столько, сколько игрок в комнате: переживает обрыв связи и сама исчезает вместе с ним. */
  private readonly lines = new WeakMap<Player, Line>();
  private queue: { from: Player; bytes: Uint8Array }[] = [];

  constructor(private readonly host: VoiceHost) {}

  private line(p: Player): Line {
    let l = this.lines.get(p);
    if (!l) { l = { left: VOICE_LIMIT.burst, at: this.host.now(), passed: 0, hears: true }; this.lines.set(p, l); }
    return l;
  }

  /** Игрок выключил или включил голосовую связь у себя: выключенному чужую речь не шлём. */
  listen(p: Player, on: boolean) { this.line(p).hears = on; }

  /** Лишнее и битое выбрасываем молча: игрок с плохой связью или сломанным браузером остаётся в игре. */
  take(p: Player, bytes: unknown) {
    const l = this.line(p), now = this.host.now();
    l.left = Math.min(VOICE_LIMIT.burst, l.left + (now - l.at) * VOICE_LIMIT.perSec / 1000); l.at = now;
    if (l.left < 1) return;
    l.left--;
    if (readVoice(bytes)) this.queue.push({ from: p, bytes: bytes as Uint8Array });
  }

  /** Зовётся в конце тика: погибший в этом же тике уже не слышен. */
  flush() {
    if (!this.queue.length) return;
    const { state, clients } = this.host, { queue } = this;
    this.queue = [];
    const closed: Client[] = [];
    for (const c of clients) {
      const p = state.players.get(c.sessionId);
      // Ещё не вошедшему Colyseus копил бы голос в очередь и вывалил бы потом старую речь.
      if (!p || !this.line(p).hears || c.state !== ClientState.JOINED || backlog(c) > VOICE_LIMIT.backlog) closed.push(c);
    }
    for (const { from, bytes } of queue) {
      if (state.players.get(from.id) !== from || !canTalk(from.alive, state.phase)) continue;
      const speaker = clients.get(from.id);
      this.host.broadcastBytes(VOICE_MSG, signVoice(from.id, bytes), { except: speaker ? [...closed, speaker] : closed });
      if (speaker && this.line(from).passed++ % VOICE_ACK_EVERY === 0) speaker.sendBytes(VOICE_MSG, signVoice(from.id));
    }
  }
}
