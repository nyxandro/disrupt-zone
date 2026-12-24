/** Отрисовка рецепта в буфер: громкость приводится к заданной, хвост тишины обрезается. */
import { Rng, SR, Synth } from './synth';

export interface Recipe {
  /** Секунды с запасом на хвост; лишняя тишина отрежется. */
  dur: number;
  make(s: Synth): void;
}
export interface LoopDef extends Recipe { db: number; ref: number; channels: 1 | 2 }

/** Взвешивание по слуху (ITU-R BS.1770, коэффициенты для 48 кГц): басы ухо слышит тише, чем показывает пик. */
function weighted(src: Float32Array): Float32Array {
  const out = new Float32Array(src.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0;
  for (let i = 0; i < src.length; i++) {
    const x = src[i];
    const y = 1.53512485958697 * x - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const v = y - 2 * u1 + u2 + 1.99004745483398 * v1 - 0.99007225036621 * v2;
    u2 = u1; u1 = y; v2 = v1; v1 = v;
    out[i] = v;
  }
  return out;
}

/** Громкость самого громкого отрезка в 100 мс, дБ. */
export function loudness(b: AudioBuffer): number {
  const win = Math.round(b.sampleRate * 0.1), hop = win >> 2;
  let best = 0;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const w = weighted(b.getChannelData(c));
    for (let i = 0; i === 0 || i + win <= w.length; i += hop) {
      let sum = 0;
      const end = Math.min(i + win, w.length);
      for (let j = i; j < end; j++) sum += w[j] * w[j];
      best = Math.max(best, sum / win);
    }
  }
  return best > 0 ? -0.691 + 10 * Math.log10(best) : -Infinity;
}

export function peakOf(b: AudioBuffer): number {
  let p = 0;
  for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) { const a = Math.abs(v); if (!(a <= p)) p = a; }
  return p;
}

const PEAK_LIMIT = 0.96, KNEE = 0.62;
/** Мягкий потолок: короткие пики щелчков и хлопков прижимаются, а не тянут вниз громкость всего звука. */
const soft = (x: number) => {
  const a = Math.abs(x);
  return a <= KNEE ? x : Math.sign(x) * (KNEE + (PEAK_LIMIT - KNEE) * Math.tanh((a - KNEE) / (PEAK_LIMIT - KNEE)));
};

function finish(raw: AudioBuffer, db: number, id: string, trim: boolean): AudioBuffer {
  const peak = peakOf(raw);
  if (!(peak > 1e-5) || !Number.isFinite(peak)) throw new Error(`AUDIO_BAD_RENDER: звук «${id}» получился пустым или с ошибкой расчёта (пик ${peak})`);
  const gain = 10 ** ((db - loudness(raw)) / 20);
  let len = raw.length;
  if (trim) {
    const floor = peak * 0.0012;
    let last = 0;
    for (let c = 0; c < raw.numberOfChannels; c++) {
      const d = raw.getChannelData(c);
      let i = d.length - 1;
      while (i > last && Math.abs(d[i]) < floor) i--;
      last = Math.max(last, i);
    }
    len = Math.min(raw.length, last + 1 + Math.round(SR * 0.004));
  }
  const out = new AudioBuffer({ length: len, sampleRate: raw.sampleRate, numberOfChannels: raw.numberOfChannels });
  const fade = trim ? Math.min(len, Math.round(SR * 0.004)) : 0;
  for (let c = 0; c < raw.numberOfChannels; c++) {
    const s = raw.getChannelData(c), d = out.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = soft(s[i] * gain) * (i >= len - fade ? (len - i) / fade : 1);
  }
  return out;
}

async function offline(r: Recipe, seed: number, channels: number, extra = 0, variant = 0): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(channels, Math.ceil((r.dur + extra) * SR), SR);
  r.make(new Synth(ctx, new Rng(seed), variant));
  return ctx.startRendering();
}

export async function renderShot(id: string, r: Recipe, seed: number, db: number, variant = 0): Promise<AudioBuffer> {
  return finish(await offline(r, seed, 1, 0, variant), db, id, true);
}

const LOOP_FADE = 0.25;
/** Рецепт кольца обязан звучать и за пределами dur: из этого хвоста делается шов. */
export const TAIL = 0.3;
/** Бесшовное кольцо: хвост перетекает в начало с равной мощностью. */
export async function renderLoop(id: string, r: Recipe, seed: number, db: number, channels: number): Promise<AudioBuffer> {
  const raw = await offline(r, seed, channels, LOOP_FADE);
  const len = Math.round(r.dur * SR), fade = Math.round(LOOP_FADE * SR);
  const out = new AudioBuffer({ length: len, sampleRate: SR, numberOfChannels: channels });
  for (let c = 0; c < channels; c++) {
    const s = raw.getChannelData(c), d = out.getChannelData(c);
    for (let i = 0; i < len; i++) {
      if (i >= fade) { d[i] = s[i]; continue; }
      const k = (i / fade) * (Math.PI / 2);
      d[i] = s[i] * Math.sin(k) + s[len + i] * Math.cos(k);
    }
  }
  return finish(out, db, id, false);
}

/** Короткий отклик офиса: гипсокартон, ковролин, стекло. Свёртка требует точного совпадения частоты с картой. */
export function officeImpulse(rate: number): AudioBuffer {
  const len = Math.round(rate * 0.5), b = new AudioBuffer({ length: len, sampleRate: rate, numberOfChannels: 2 });
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), r = new Rng(311 + c * 17);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      // верх гаснет раньше низа — фильтр закрывается по ходу хвоста
      const k = 0.55 * Math.exp(-t * 7) + 0.04;
      lp += ((r.next() * 2 - 1) - lp) * k;
      d[i] = lp * Math.exp(-t * 11) * Math.min(1, t / 0.006) * 0.8;
    }
    for (const [ms, g] of [[7.3, 0.7], [11.9, -0.5], [17.1, 0.42], [26.7, -0.3], [38.3, 0.2]] as const) {
      const at = Math.round((ms + c * 1.7) * rate / 1000);
      for (let j = 0; j < 24; j++) d[at + j] += g * Math.exp(-j / 6);
    }
  }
  return b;
}
