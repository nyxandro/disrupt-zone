/** Сцена для музыки: ноты из готовых сэмплов, панорама, эхо и «насос» от бочки. */
import { INSTRUMENTS, type InstrumentId, type Orchestra } from './instruments';

export interface NoteOpt {
  /** Нота MIDI; без неё сэмпл играет как записан. */
  n?: number;
  /** Обрезать через столько секунд. */
  d?: number;
  to?: AudioNode;
  /** Уплыть по высоте: [через сколько секунд, во сколько раз]. */
  bend?: readonly [number, number];
}

export class Band {
  readonly left: AudioNode;
  readonly right: AudioNode;
  /** Всё, что приседает под бочку. */
  readonly pump: GainNode;
  readonly echo: GainNode;
  /** Фильтр, который медленно открывает и закрывает арпеджио. */
  readonly sweep: BiquadFilterNode;

  constructor(readonly ctx: BaseAudioContext, private orch: Orchestra, readonly out: AudioNode, echoTime: number) {
    const side = (p: number) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(out); return n; };
    this.left = side(-0.42); this.right = side(0.42);
    this.pump = ctx.createGain(); this.pump.connect(out);
    const send = ctx.createGain(), dl = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wide = ctx.createStereoPanner(), wet = ctx.createGain();
    dl.delayTime.value = echoTime; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2600; wide.pan.value = -0.35; wet.gain.value = 0.4;
    send.connect(out);
    send.connect(dl).connect(lp); lp.connect(fb).connect(dl); lp.connect(wide).connect(wet).connect(out);
    this.echo = send;
    this.sweep = ctx.createBiquadFilter(); this.sweep.type = 'lowpass'; this.sweep.frequency.value = 1400; this.sweep.Q.value = 5;
    this.sweep.connect(this.echo);
  }

  hit(id: InstrumentId, t: number, g: number, o: NoteOpt = {}) {
    const src = this.ctx.createBufferSource(), amp = this.ctx.createGain(), buf = this.orch[id];
    if (!buf) throw new Error(`AUDIO_NO_INSTRUMENT: инструмент «${id}» не записан, а пьеса его просит`);
    const rate = o.n === undefined ? 1 : 2 ** ((o.n - INSTRUMENTS[id].base) / 12);
    src.buffer = buf; src.playbackRate.setValueAtTime(rate, t);
    amp.gain.setValueAtTime(g, t);
    let end = t + buf.duration / rate;
    if (o.d !== undefined && t + o.d + 0.05 < end) {
      amp.gain.setValueAtTime(g, t + o.d); amp.gain.linearRampToValueAtTime(0, t + o.d + 0.05);
      end = t + o.d + 0.05;
    }
    if (o.bend) src.playbackRate.exponentialRampToValueAtTime(rate * o.bend[1], t + o.bend[0]);
    src.connect(amp).connect(o.to ?? this.out);
    src.start(t); src.stop(end);
  }

  chord(id: InstrumentId, t: number, g: number, notes: readonly number[], o: NoteOpt = {}, strum = 0) {
    for (let i = 0; i < notes.length; i++) this.hit(id, t + i * strum, g, { ...o, n: notes[i] + (o.n ?? 0) });
  }

  duck(t: number, depth: number, sec: number) {
    this.pump.gain.setValueAtTime(depth, t); this.pump.gain.linearRampToValueAtTime(1, t + sec);
  }
}
