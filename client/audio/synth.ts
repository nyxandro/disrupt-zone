/** Маленький конструктор звуков поверх WebAudio: рецепты описывают голоса, а не провода. */

export const SR = 48000;

/** Число или ломаная [секунды от начала голоса, значение]. */
export type Pts = number | readonly (readonly [number, number])[];
export type Vowel = 'a' | 'o' | 'u' | 'e' | 'i' | 'y';

/** Случайность с зерном: вариации звука получаются одинаковыми при каждом запуске. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = (seed * 2654435761) >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]; }
  chance(p: number) { return this.next() < p; }
}

export type NoiseColor = 'white' | 'pink' | 'brown';
const noises = new Map<NoiseColor, AudioBuffer>();
const NOISE_SEC = 3;
function noiseBuffer(color: NoiseColor): AudioBuffer {
  let b = noises.get(color);
  if (b) return b;
  const len = NOISE_SEC * SR;
  b = new AudioBuffer({ length: len, sampleRate: SR, numberOfChannels: 1 });
  const d = b.getChannelData(0);
  const r = new Rng(color.length * 97 + color.charCodeAt(0));
  let p0 = 0, p1 = 0, p2 = 0, br = 0;
  for (let i = 0; i < len; i++) {
    const w = r.next() * 2 - 1;
    if (color === 'white') d[i] = w;
    else if (color === 'pink') {
      p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913;
      d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.25;
    } else { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.5; }
  }
  noises.set(color, b);
  return b;
}

const curves = new Map<number, Float32Array<ArrayBuffer>>();
/** Мягкое насыщение: чем больше k, тем плотнее и злее. */
export function driveCurve(k: number): Float32Array<ArrayBuffer> {
  let c = curves.get(k);
  if (!c) {
    c = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh(k * (i / 512 - 1)) / Math.tanh(k);
    curves.set(k, c);
  }
  return c;
}

/** Форманты: по ним ухо и узнаёт гласную. */
const FORMANTS: Record<Vowel, readonly [number, number, number]> = {
  a: [760, 1250, 2600], o: [520, 860, 2500], u: [320, 680, 2350], e: [530, 1800, 2600], i: [290, 2250, 3050], y: [320, 1500, 2450],
};

interface Chain { lp?: Pts; hp?: Pts; bp?: Pts; q?: number; drive?: number; to?: AudioNode }
interface Env { t?: number; d: number; a?: number; hold?: number; g?: number; amp?: Pts; trem?: readonly [rate: number, depth: number] }
export interface ToneOpt extends Chain, Env {
  f: Pts; type?: OscillatorType; det?: number;
  vib?: readonly [rate: number, cents: number];
  fm?: { ratio: number; index: Pts };
}
export interface NoiseOpt extends Chain, Env { color?: NoiseColor; rate?: Pts }
export interface VoiceOpt extends Env {
  f0: Pts; vowels: readonly (readonly [number, Vowel])[];
  /** Сдвиг формант: больше 1 — маленький и писклявый, меньше 1 — здоровый. */
  shift?: number; breath?: number; src?: OscillatorType; rough?: number;
  vib?: readonly [rate: number, cents: number]; to?: AudioNode;
}

export class Synth {
  readonly out: GainNode;
  /** variant — номер вариации: по нему рецепт выбирает характер, случайность отвечает только за мелочи. */
  constructor(readonly ctx: BaseAudioContext, readonly r: Rng, readonly variant = 0) {
    this.out = ctx.createGain();
    const dc = ctx.createBiquadFilter();
    dc.type = 'highpass'; dc.frequency.value = 24; dc.Q.value = 0.5;
    this.out.connect(dc).connect(ctx.destination);
  }

  private points(p: AudioParam, v: Pts, t: number, exp: boolean) {
    if (typeof v === 'number') { p.setValueAtTime(v, t); return; }
    v.forEach(([dt, val], i) => {
      if (i === 0) p.setValueAtTime(val, t + dt);
      else if (exp) p.exponentialRampToValueAtTime(Math.max(val, 1e-4), t + dt);
      else p.linearRampToValueAtTime(val, t + dt);
    });
  }

  private filter(type: BiquadFilterType, f: Pts, q: number, t: number): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type; b.Q.value = q;
    this.points(b.frequency, f, t, true);
    return b;
  }

  private chain(src: AudioNode, o: Chain, t: number): AudioNode {
    let n = src;
    if (o.hp !== undefined) n = n.connect(this.filter('highpass', o.hp, 0.7, t));
    if (o.bp !== undefined) n = n.connect(this.filter('bandpass', o.bp, o.q ?? 1, t));
    if (o.lp !== undefined) n = n.connect(this.filter('lowpass', o.lp, o.bp === undefined ? o.q ?? 0.7 : 0.7, t));
    if (o.drive) n = n.connect(this.shaper(o.drive));
    return n;
  }

  private shaper(k: number): WaveShaperNode {
    const w = this.ctx.createWaveShaper();
    w.curve = driveCurve(k); w.oversample = '2x';
    return w;
  }

  private amp(n: AudioNode, o: Env, to: AudioNode | undefined) {
    const t = o.t ?? 0, g = this.ctx.createGain(), peak = o.g ?? 1;
    if (o.amp !== undefined) {
      g.gain.setValueAtTime(0, 0);
      const pts = typeof o.amp === 'number' ? [[0, o.amp], [o.d, 0]] as const : o.amp;
      pts.forEach(([dt, v], i) => (i === 0 ? g.gain.setValueAtTime(v * peak, t + dt) : g.gain.linearRampToValueAtTime(v * peak, t + dt)));
    } else {
      const a = o.a ?? 0.0015, hold = o.hold ?? 0;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      if (hold > 0) g.gain.setValueAtTime(peak, t + a + hold);
      g.gain.exponentialRampToValueAtTime(Math.max(peak * 0.001, 1e-5), Math.max(t + o.d, t + a + hold + 0.002));
    }
    let last: AudioNode = n.connect(g);
    if (o.trem) {
      const tr = this.ctx.createGain(), l = this.ctx.createOscillator(), k = this.ctx.createGain();
      tr.gain.value = 1 - o.trem[1] / 2; k.gain.value = o.trem[1] / 2; l.frequency.value = o.trem[0];
      l.connect(k).connect(tr.gain); l.start(t); l.stop(t + o.d + 0.05);
      last = last.connect(tr);
    }
    last.connect(to ?? this.out);
  }

  private vibrato(param: AudioParam, vib: readonly [number, number], t: number, d: number) {
    const l = this.ctx.createOscillator(), k = this.ctx.createGain();
    l.frequency.value = vib[0]; k.gain.value = vib[1];
    l.connect(k).connect(param); l.start(t); l.stop(t + d + 0.05);
  }

  tone(o: ToneOpt) {
    const t = o.t ?? 0, osc = this.ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    if (o.det) osc.detune.value = o.det;
    this.points(osc.frequency, o.f, t, true);
    if (o.vib) this.vibrato(osc.detune, o.vib, t, o.d);
    if (o.fm) {
      const base = typeof o.f === 'number' ? o.f : o.f[0][1], ratio = o.fm.ratio;
      const m = this.ctx.createOscillator(), k = this.ctx.createGain();
      this.points(m.frequency, typeof o.f === 'number' ? o.f * ratio : o.f.map(([x, v]) => [x, v * ratio] as const), t, true);
      this.points(k.gain, typeof o.fm.index === 'number' ? o.fm.index * base : o.fm.index.map(([x, v]) => [x, v * base] as const), t, false);
      m.connect(k).connect(osc.frequency); m.start(t); m.stop(t + o.d + 0.05);
    }
    osc.start(t); osc.stop(t + o.d + 0.05);
    this.amp(this.chain(osc, o, t), o, o.to);
  }

  noise(o: NoiseOpt) {
    const t = o.t ?? 0, s = this.ctx.createBufferSource();
    s.buffer = noiseBuffer(o.color ?? 'white'); s.loop = true;
    if (o.rate !== undefined) this.points(s.playbackRate, o.rate, t, true);
    s.start(t, this.r.range(0, NOISE_SEC - 0.1)); s.stop(t + o.d + 0.05);
    this.amp(this.chain(s, o, t), o, o.to);
  }

  /** Звон тела: набор затухающих частот [Гц, секунды, громкость] — дерево, пластик, стекло, металл. */
  modes(t: number, list: readonly (readonly [number, number, number])[], o: { mul?: number; g?: number; to?: AudioNode } = {}) {
    for (const [f, d, g] of list) this.tone({ f: f * (o.mul ?? 1), t, d, g: g * (o.g ?? 1), a: 0.0006, to: o.to });
  }

  /** Щелчок контакта: короткий шум с яркой серединой. */
  click(t: number, f: number, g: number, d = 0.012, to?: AudioNode) {
    this.noise({ t, d, a: 0.0004, g, bp: f, q: 1.6, to });
  }

  /** Пузырь или капля: синус, быстро уезжающий вверх. */
  drop(t: number, f: number, g: number, d = 0.05, up = 1.9, to?: AudioNode) {
    this.tone({ f: [[0, f], [d, f * up]], t, d, a: 0.003, g, to });
  }

  /** Общая шина для группы голосов: насыщение, фильтры, короткое эхо. */
  bus(o: Chain & { g?: number; echo?: readonly [time: number, feedback: number, mix: number]; trem?: readonly [number, number] } = {}): AudioNode {
    const inp = this.ctx.createGain(), out = this.ctx.createGain();
    out.gain.value = o.g ?? 1;
    let n = this.chain(inp, { ...o, to: undefined }, 0);
    if (o.trem) {
      const tr = this.ctx.createGain(), l = this.ctx.createOscillator(), k = this.ctx.createGain();
      tr.gain.value = 1 - o.trem[1] / 2; k.gain.value = o.trem[1] / 2; l.frequency.value = o.trem[0];
      l.connect(k).connect(tr.gain); l.start(0);
      n = n.connect(tr);
    }
    n.connect(out);
    if (o.echo) {
      const dl = this.ctx.createDelay(1), fb = this.ctx.createGain(), mix = this.ctx.createGain();
      dl.delayTime.value = o.echo[0]; fb.gain.value = o.echo[1]; mix.gain.value = o.echo[2];
      n.connect(dl); dl.connect(fb).connect(dl); dl.connect(mix).connect(out);
    }
    out.connect(o.to ?? this.out);
    return inp;
  }

  /** Голос: «связки» через три форманты. Мультяшный, но гласные различимы. */
  voice(o: VoiceOpt) {
    const t = o.t ?? 0, ctx = this.ctx, shift = o.shift ?? 1;
    const src = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = o.src ?? 'sawtooth';
    this.points(osc.frequency, o.f0, t, true);
    if (o.vib) this.vibrato(osc.detune, o.vib, t, o.d);
    if (o.rough) this.vibrato(osc.detune, [71, o.rough * 160], t, o.d);
    osc.start(t); osc.stop(t + o.d + 0.05);
    const og = ctx.createGain(); og.gain.value = 1 - (o.breath ?? 0.12) * 0.6;
    osc.connect(og).connect(src);
    const nz = ctx.createBufferSource(), ng = ctx.createGain();
    nz.buffer = noiseBuffer('white'); nz.loop = true; ng.gain.value = (o.breath ?? 0.12) * 0.9;
    nz.start(t, this.r.range(0, 2)); nz.stop(t + o.d + 0.05);
    nz.connect(ng).connect(src);
    const sum = ctx.createGain();
    for (let i = 0; i < 3; i++) {
      const f = this.filter('bandpass', o.vowels.map(([x, v]) => [x, FORMANTS[v][i] * shift] as const), [6, 9, 10][i], t);
      const g = ctx.createGain(); g.gain.value = [1.5, 1.25, 0.7][i];
      src.connect(f).connect(g).connect(sum);
    }
    // немного прямого низа — чтобы голос не звучал как из телефонной трубки
    const body = this.filter('lowpass', 320 * shift, 0.7, t), bg = ctx.createGain();
    bg.gain.value = 0.35; src.connect(body).connect(bg).connect(sum);
    this.amp(sum, { a: 0.012, hold: o.d * 0.42, ...o }, o.to);
  }
}
