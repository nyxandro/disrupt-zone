/**
 * Обработчики звука в звуковом потоке браузера: тяжёлый кадр игры их не задерживает.
 * dz-mic режет микрофон на кусочки по 20 мс, dz-ear собирает чужой голос обратно и держит запас на неровность сети.
 */
import { VOICE_FRAME_MS, VOICE_RATE } from '../../shared/voice';
import { EAR, type EarIn, type MicIn, type MicOut } from './wire';

// Этих имён нет в типах страницы: они живут только в звуковом потоке.
declare const sampleRate: number;
declare const registerProcessor: (name: string, make: new () => AudioWorkletProcessor) => void;
declare class AudioWorkletProcessor { readonly port: MessagePort }

const FRAME = VOICE_RATE * VOICE_FRAME_MS / 1000;
/** Сколько кусочков до нажатия уходит вместе с фразой: первый звук не теряется, пока команда идёт в этот поток. */
const PREROLL = 3;
/** Хвост после отпускания кнопки: её отпускают чуть раньше, чем договорили. */
const TAIL = 6;
/** Выше этого микрофон не звучит, как его ни усиливай; отпускает ограничитель за десятые доли секунды. */
const CEIL = 0.89;
const LET_GO = Math.exp(-1 / (VOICE_RATE * 0.12));
/** Плавный вход и выход звука, чтобы он не щёлкал. */
const FADE = 192;

/** Значение между двумя средними из четырёх соседних отсчётов: перевод из одной частоты в другую без заметного песка. */
const between = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

class Mic extends AudioWorkletProcessor {
  private readonly step = sampleRate / VOICE_RATE;
  private a = 0; private b = 0; private c = 0; private d = 0;
  private t = 0;
  private gain = 1;
  private peak = 0;
  private chunk = new Float32Array(FRAME);
  private n = 0;
  private readonly before: Float32Array<ArrayBuffer>[] = [];
  /** -1 — эфир закрыт, 0 — открыт, больше нуля — столько кусочков хвоста осталось. */
  private tail = -1;
  /** Страница отпустила узел: пора умереть. */
  private gone = false;

  constructor() {
    super();
    this.port.onmessage = ({ data: m }: MessageEvent<MicIn>) => {
      if (m.bye) { this.gone = true; return; }
      if (m.gain !== undefined) this.gain = m.gain;
      if (m.air === 'on') { if (this.tail < 0) for (const c of this.before.splice(0)) this.send(c, false); this.tail = 0; }
      else if (m.air === 'tail') { if (this.tail === 0) this.tail = TAIL; }
      else if (m.air === 'off') this.tail = -1;
    };
  }

  process(inputs: Float32Array[][]): boolean {
    if (this.gone) return false;
    const x = inputs[0]?.[0];
    // Устройство отключилось или ещё не проснулось: звука нет, но время идёт.
    const n = x ? x.length : 128;
    for (let i = 0; i < n; i++) {
      this.a = this.b; this.b = this.c; this.c = this.d; this.d = x ? x[i] : 0;
      for (; this.t < 1; this.t += this.step) this.push(between(this.a, this.b, this.c, this.d, this.t));
      this.t -= 1;
    }
    return true;
  }

  private push(raw: number) {
    let v = raw * this.gain;
    this.peak = Math.max(Math.abs(v), this.peak * LET_GO);
    if (this.peak > CEIL) v *= CEIL / this.peak;
    this.chunk[this.n++] = v;
    if (this.n < FRAME) return;
    const full = this.chunk;
    this.chunk = new Float32Array(FRAME); this.n = 0;
    if (this.tail < 0) { this.before.push(full); if (this.before.length > PREROLL) this.before.shift(); return; }
    const end = this.tail === 1;
    if (this.tail > 0) this.tail = end ? -1 : this.tail - 1;
    this.send(full, end);
  }

  private send(pcm: Float32Array<ArrayBuffer>, end: boolean) { this.port.postMessage({ pcm, end } satisfies MicOut, [pcm.buffer]); }
}

class Ear extends AudioWorkletProcessor {
  private readonly ring = new Float32Array(VOICE_RATE * 2);
  /** Сколько отсчётов пришло и сколько сыграно с начала жизни; второе дробное. */
  private w = 0;
  private r = 0;
  private on = false;
  /** Фраза закончена: ждать запаса больше незачем. */
  private last = false;
  private gain = 0;
  /** Выбросить всё лишнее, как только звук плавно стихнет. */
  private skip = -1;
  /** Запас, который держим перед приходом очередной посылки: растёт, если сеть рваная, и понемногу возвращается. */
  private reserve = EAR.reserve;
  private low = Infinity;
  private rate = 1;
  private sum = 0;
  private count = 0;
  private gone = false;

  constructor() {
    super();
    this.port.onmessage = ({ data: m }: MessageEvent<EarIn>) => {
      if (m.bye) { this.gone = true; return; }
      if (m.hush) { this.cut(0); this.last = true; return; }
      if (m.pcm) this.take(m.pcm);
      if (m.end !== undefined) this.last = m.end;
    };
  }

  private get depth() { return this.w - this.r; }
  /** Оставить столько непроигранного; если сейчас звучит — сперва стихнуть. */
  private cut(keep: number) { if (this.on) this.skip = keep; else this.r = Math.max(this.r, this.w - keep); }

  private take(pcm: Float32Array) {
    if (this.on) this.steer();
    for (let i = 0; i < pcm.length; i++) this.ring[(this.w + i) % this.ring.length] = pcm[i];
    this.w += pcm.length;
    // Отстали: сеть замерла и выдала всё разом. Старую речь не доигрываем, продолжаем с самой свежей.
    if (this.depth > EAR.max) this.cut(this.reserve + EAR.packet);
  }

  /** Перед каждым кусочком видно настоящий запас: по нему едва заметно ускоряемся или замедляемся. */
  private steer() {
    this.low = Math.min(this.depth, this.low + 60);
    const extra = this.low - this.reserve;
    this.rate = Math.abs(extra) < EAR.slack ? 1 : 1 + Math.max(-0.02, Math.min(0.04, extra / VOICE_RATE));
    this.reserve = Math.max(EAR.reserve, this.reserve - 2);
  }

  process(_in: Float32Array[][], outputs: Float32Array[][]): boolean {
    if (this.gone) return false;
    const out = outputs[0][0], step = VOICE_RATE / sampleRate * this.rate, { ring } = this, size = ring.length;
    if (!this.on) {
      if (this.depth < (this.last ? 4 : this.reserve + EAR.packet)) return true;
      this.on = true; this.gain = 0; this.low = Infinity; this.rate = 1;
    }
    for (let i = 0; i < out.length; i++) {
      // К концу запаса звук уже тих: обрыв не щёлкнет.
      const room = Math.min(1, (this.depth - 4) / FADE);
      if (this.skip >= 0 && this.gain <= 0) { this.r = Math.max(this.r, this.w - this.skip); this.skip = -1; }
      this.gain = Math.min(room, this.skip >= 0 ? this.gain - 1 / FADE : Math.min(1, this.gain + 1 / FADE));
      if (this.depth <= 4) { this.dry(); break; }
      const at = Math.floor(this.r), v = between(ring[(at + size - 1) % size], ring[at % size], ring[(at + 1) % size], ring[(at + 2) % size], this.r - at) * Math.max(0, this.gain);
      out[i] = v; this.sum += v * v; this.r += step;
      if (++this.count === EAR.report) { this.port.postMessage(Math.sqrt(this.sum / this.count)); this.sum = 0; this.count = 0; }
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    return true;
  }

  private dry() {
    this.on = false; this.skip = -1; this.r = this.w;
    if (this.last) this.port.postMessage(EAR.over);
    // Посреди фразы кончиться нечему: значит, сеть рвётся сильнее, чем рассчитывали.
    else this.reserve = Math.min(EAR.reserveMax, this.reserve + EAR.packet / 2);
  }
}

registerProcessor('dz-mic', Mic);
registerProcessor('dz-ear', Ear);
