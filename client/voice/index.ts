/**
 * Голосовая связь: держишь B — говоришь, слышат все в комнате. Здесь решается, когда эфир открыт и когда обрывается.
 * Живёт дольше одного боя: при переезде на следующий уровень микрофон и разрешение остаются.
 */
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { canTalk, openVoice } from '../../shared/voice';
import type { AudioEngine, VoiceHud } from '../contracts';
import { micFault, voiceSupport, type VoiceFault } from './fault';
import { Mic, micPermission } from './mic';
import { Ear } from './play';
import workletUrl from './worklet?worker&url';

/** Непрерывно говорить можно столько, мс; микрофон без дела закрывается через столько. */
const TALK_MS = 60_000, IDLE_MS = 120_000;
/** Говорящим считаем, пока с последнего звука не прошло столько, мс. */
const FRESH_MS = 250;
/** Подтверждения сервера идут пять раз в секунду; дольше без них — нас не пересылают. */
const HEARD_MS = 700;
/** Музыка возвращается не сразу: в паузах между словами она бы дёргалась. */
const MUSIC_BACK_MS = 600;
/** Громкость, ниже которой микрофон, считай, молчит. */
const SILENT = 0.06;
/** Столько ждём молчаливого разрешения, если браузер уже пускал: дольше — значит, снова спрашивает игрока. */
const SILENT_GRANT_MS = 400;
/** Доля голоса, которую слышит и дальнее ухо: в наушниках сосед справа иначе орал бы строго в одно ухо. */
const FAR_EAR = 0.3;
/** Подсказку «нельзя» не повторяем чаще: по B мёртвым долбят со злости. */
const NAG_MS = 3000;
/** Звук идёт изо рта, а место игрока — это его ноги. */
const MOUTH = 1.5;

/** Как у остальных ползунков громкости (client/audio): ухо слышит её логарифмически. */
const taper = (v: number) => v * v;

/** Комната, в которой говорим: её половину знает бой (client/game/arena.ts). */
export interface VoiceRoom {
  readonly session: {
    readonly id: string; readonly self: Player; readonly state: { phase: string; players: { get(id: string): Player | undefined } };
    sendVoice(bytes: Uint8Array): boolean; send(k: 'hear', on: boolean): void;
  };
  where(id: string): V3 | undefined;
}
export interface VoiceHooks {
  /** Браузер сейчас спросит про микрофон: отпустить мышь и объяснить; false — вопрос закрыт, granted — чем кончилось. */
  ask(on: boolean, granted: boolean): void;
  fail(f: VoiceFault): void;
  /** B нажали, а говорить нельзя; limit — минута эфира вышла. */
  refuse(why: 'dead' | 'off' | 'limit'): void;
}
/** mic — усиление своего микрофона 0..2, people — громкость чужих голосов 0..1. */
export interface VoiceSettings { on: boolean; mic: number; people: number }
/** Для «Ты в эфире»: silent — сколько секунд микрофон ничего не ловит, heard — сервер подтверждает, что нас пересылает. */
export interface SelfVoice { onAir: boolean; level: number; silent: number; heard: boolean }

export class Voice {
  /** Кто говорит прямо сейчас, кроме нас: id → громкость 0..1. Обновляется раз в кадр. */
  readonly talkers: ReadonlyMap<string, number>;
  readonly self: SelfVoice = { onAir: false, level: 0, silent: 0, heard: false };
  /** То же для интерфейса, вместе с нами. */
  readonly hud: VoiceHud = { talkers: [], self: this.self };
  private readonly heard = new Map<string, number>();
  private readonly ears = new Map<string, Ear>();
  private prefs: VoiceSettings = { on: true, mic: 1, people: 1 };
  private room: VoiceRoom | null = null;
  private mic: Mic | null = null;
  /** Кнопка зажата: пока нельзя говорить (убит), ждёт, когда станет можно. */
  private held = false;
  /** Нажал мёртвым, а микрофон ещё не открыт: откроем, когда оживёт. */
  private wait = false;
  private asking = false;
  /** Браузер уже пускал к микрофону, пока открыта эта страница. */
  private granted = false;
  private opening: Promise<VoiceFault | null> | null = null;
  private out: GainNode | null = null;
  private ready = false;
  private loading: Promise<void> | null = null;
  private limit = 0;
  private idle = 0;
  private loudAt = 0;
  private ackAt = -Infinity;
  private musicAt = -Infinity;
  private nagAt = -Infinity;
  private probe: ((level: number) => void) | null = null;

  constructor(private readonly audio: AudioEngine, private readonly hooks: VoiceHooks) { this.talkers = this.heard; }

  // ───────────── настройки и проверка микрофона ─────────────

  /** Выключено — не говорим, не слышим, микрофон закрыт, сервер чужую речь не шлёт. */
  configure(s: VoiceSettings) {
    const was = this.prefs.on;
    this.prefs = { ...s };
    if (this.mic) this.mic.gain = s.mic;
    if (this.out) this.out.gain.value = taper(s.people);
    if (was === s.on) return;
    this.room?.session.send('hear', s.on);
    if (!s.on) { this.cut(); this.shut(); this.deafen(); }
  }
  /** Почему голоса не будет в этом браузере; null — всё умеет. */
  support(): Promise<VoiceFault | null> { return voiceSupport(); }
  /**
   * Проверить микрофон, никому ничего не отправляя: onLevel получает громкость 50 раз в секунду, null — закончить.
   * Браузер может спросить разрешение. Ответ — почему микрофона не будет; показывает его тот, кто проверял.
   */
  async test(onLevel: ((level: number) => void) | null): Promise<VoiceFault | null> {
    // Проверку мог уже закончить бой: нажали B, и закрывать надо было бы чужой эфир.
    if (!onLevel && !this.probe) return null;
    this.cut();
    // Знак конца фразы тоже не должен уйти в комнату: сперва закрываем эфир, потом забываем о проверке.
    this.mic?.cut();
    this.probe = onLevel;
    if (!onLevel) { if (this.room) this.rest(); else this.shut(); return null; }
    const bad = await this.open();
    if (bad) this.probe = null; else if (this.probe) this.mic?.start();
    return bad;
  }

  // ───────────── бой ─────────────

  join(room: VoiceRoom) {
    this.room = room;
    if (!this.prefs.on) room.session.send('hear', false);
    // Готовимся слушать заранее: раскодировщику и звуковому потоку нужно несколько мгновений.
    void this.prepare();
  }
  /** Бой кончился или отряд едет дальше. Микрофон остаётся: закрывает его shut(). */
  leave() { this.cut(); this.deafen(); this.room = null; }
  forget(id: string) { this.ears.get(id)?.dispose(); this.ears.delete(id); this.heard.delete(id); }

  press() {
    if (!this.room) return;
    if (!this.prefs.on) { this.refuse('off'); return; }
    if (this.probe) void this.test(null);
    this.held = true; this.wait = !this.allowed;
    if (this.wait) { this.refuse('dead'); return; }
    if (this.mic) { this.begin(); return; }
    // Вопрос браузера уже висит: напоминаем о нём, а не задаём второй.
    if (this.asking) { this.hooks.ask(true, false); return; }
    void this.open().then((bad) => { if (bad) this.hooks.fail(bad); });
  }
  /** Кнопку отпустили: последний слог договариваем. */
  release() { this.held = false; this.mic?.stop(); }
  /** Потеря фокуса, пауза, чат, обрыв связи: тишина сразу, и сам эфир не возобновится. */
  cut() { this.held = false; this.end(); }
  /** Связь моргнула: ни своей, ни чужой старой речи после возвращения быть не должно. */
  lost() { this.cut(); for (const e of this.ears.values()) e.drop(); }

  /** Закрыть микрофон: огонёк записи в браузере гаснет. */
  shut() {
    this.end(); this.probe = null;
    clearTimeout(this.idle);
    this.mic?.close(); this.mic = null;
  }

  /** Байты от сервера: чужая речь или подтверждение, что нашу пересылают. */
  receive(bytes: Uint8Array) {
    const { room } = this, bus = this.audio.people();
    if (!room || !this.prefs.on) return;
    const { id, body } = openVoice(bytes);
    if (id === room.session.id) { this.ackAt = performance.now(); return; }
    const p = room.session.state.players.get(id);
    // Свёрнутая вкладка звук играет; до первого щелчка браузер его не даёт, и копить речь незачем.
    if (!p || !canTalk(p.alive, room.session.state.phase) || !this.ready || !bus || bus.ctx.state !== 'running') return;
    let ear = this.ears.get(id);
    if (!ear) { ear = new Ear(bus.ctx, this.out!, id); this.ears.set(id, ear); }
    this.place(id, ear);
    ear.take(body);
  }

  /** Раз в кадр, после того как бойцы расставлены. */
  frame(dt: number) {
    const { room, self } = this;
    if (!room) return;
    const now = performance.now(), { state } = room.session;
    this.hud.talkers.length = 0;
    for (const [id, ear] of this.ears) {
      const p = state.players.get(id), can = !!p && canTalk(p.alive, state.phase);
      if (!can) ear.hush();
      if (!can || now - ear.heardAt > FRESH_MS) { this.heard.delete(id); continue; }
      // Уже говорящий остаётся в Map на своём месте, новый встаёт в конец: строки списка не прыгают.
      this.heard.set(id, ear.level);
      this.place(id, ear);
    }
    for (const [id, level] of this.heard) { const p = state.players.get(id)!; this.hud.talkers.push({ id, name: p.name, hero: p.hero, team: p.team, level }); }
    if (self.onAir && !this.allowed) this.end();
    else if (this.held && !self.onAir && this.allowed) { if (this.mic) this.begin(); else if (this.wait) this.press(); }
    self.silent = self.onAir ? (now - this.loudAt) / 1000 : 0;
    self.heard = self.onAir && now - this.ackAt < HEARD_MS;
    if (!self.onAir) self.level = Math.max(0, self.level - dt * 4);
    // Людей убрали в ноль — ради тишины музыку не приглушаем.
    if ((this.heard.size && this.prefs.people > 0) || self.onAir) this.musicAt = now;
    this.audio.yieldMusic(now - this.musicAt < MUSIC_BACK_MS);
  }

  // ───────────── внутри ─────────────

  private get allowed(): boolean { const s = this.room?.session; return !!s && canTalk(s.self.alive, s.state.phase); }

  private place(id: string, ear: Ear) {
    const at = this.room?.where(id);
    if (at) ear.place([at[0], at[1] + MOUTH, at[2]]);
  }

  private refuse(why: 'dead' | 'off') {
    const now = performance.now();
    if (now - this.nagAt < NAG_MS) return;
    this.nagAt = now;
    this.hooks.refuse(why);
  }
  private begin() {
    const { self, mic } = this;
    if (!mic) return;
    clearTimeout(this.idle);
    if (!self.onAir) {
      self.onAir = true; this.loudAt = performance.now(); this.ackAt = -Infinity;
      this.limit = window.setTimeout(() => { this.cut(); this.hooks.refuse('limit'); }, TALK_MS);
    }
    mic.start();
  }
  private end() {
    if (!this.self.onAir) return;
    this.mic?.cut();
    this.aired();
  }
  private aired() { this.self.onAir = this.self.heard = false; this.self.silent = 0; clearTimeout(this.limit); this.rest(); }
  /** Микрофон без дела: через две минуты закроется сам, и наушники выйдут из телефонного режима. */
  private rest() { clearTimeout(this.idle); if (this.mic) this.idle = window.setTimeout(() => this.shut(), IDLE_MS); }

  private deafen() { for (const id of [...this.ears.keys()]) this.forget(id); this.audio.yieldMusic(false); }

  /** Подготовить звуковой поток и общий регулятор чужих голосов. Нет звука или голоса в браузере — слушать нечем. */
  private prepare(): Promise<void> {
    const bus = this.audio.people();
    if (!bus) return Promise.resolve();
    return this.loading ??= (async () => {
      if (await voiceSupport()) return;
      await bus.ctx.audioWorklet.addModule(workletUrl);
      this.out = bus.ctx.createGain();
      this.out.gain.value = taper(this.prefs.people);
      const split = bus.ctx.createChannelSplitter(2), swap = bus.ctx.createChannelMerger(2), far = bus.ctx.createGain();
      far.gain.value = FAR_EAR;
      this.out.connect(bus.out);
      this.out.connect(split);
      split.connect(swap, 0, 1); split.connect(swap, 1, 0);
      swap.connect(far).connect(bus.out);
      this.ready = true;
    })().catch((e: unknown) => {
      this.loading = null;
      console.error('VOICE_SETUP_FAILED: обработчик голоса не загрузился', e);
    });
  }

  /** Открыть микрофон; вторая просьба дожидается первой. Ответ — почему не вышло. */
  private open(): Promise<VoiceFault | null> {
    if (this.mic) return Promise.resolve(null);
    return this.opening ??= this.request().finally(() => { this.opening = null; });
  }
  private async request(): Promise<VoiceFault | null> {
    const bad = await voiceSupport();
    if (bad) return bad;
    // Проверка в настройках спрашивает на месте; в бою сперва надо освободить мышь, иначе по запросу нечем щёлкнуть.
    const ask = () => { this.asking = true; this.hooks.ask(true, false); };
    const asks = !this.probe && await micPermission() === 'prompt';
    // Без галочки «запомнить» браузер может отвечать «спрошу» и там, где потом пускает молча: второй раз мышь отбираем, только если он и правда задумался.
    const timer = asks && this.granted ? window.setTimeout(ask, SILENT_GRANT_MS) : 0;
    if (asks && !this.granted) ask();
    let mic: Mic | null = null;
    try {
      await this.prepare();
      const bus = this.audio.people();
      if (!bus || !this.ready) throw new Error('VOICE_NOT_READY: звуковой поток не готов');
      mic = await Mic.open(bus.ctx, {
        packet: (bytes) => { if (!this.probe) this.room?.session.sendVoice(bytes); },
        level: (v) => this.meter(v),
        done: () => this.aired(),
        lost: (f) => { this.cut(); this.shut(); this.hooks.fail(f); },
      });
      this.granted = true;
      return null;
    } catch (e) {
      console.warn('MIC_OPEN_FAILED: микрофон не открылся', e);
      return micFault(e);
    } finally {
      clearTimeout(timer);
      if (this.asking) { this.asking = false; this.hooks.ask(false, mic !== null); }
      // Пока браузер спрашивал, могли уйти в меню или выключить голос: огонёк записи гореть не должен.
      if (mic && !this.probe && (!this.room || !this.prefs.on)) mic.close();
      else if (mic) { this.mic = mic; mic.gain = this.prefs.mic; this.rest(); }
    }
  }

  private meter(v: number) {
    this.self.level = v;
    if (v > SILENT) this.loudAt = performance.now();
    this.probe?.(v);
  }
}
