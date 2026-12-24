/** Отрисовка рецепта в буфер: громкость приводится к заданной, хвост тишины обрезается. */
import { Rng, SR, Synth } from './synth';

/** Дать кадру игры пройти между кусками долгой работы. Канал, а не таймер: таймеры в свёрнутой вкладке ходят раз в секунду. */
export const breathe = () => new Promise<void>((done) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });

export interface Recipe {
  /** Секунды с запасом на хвост; лишняя тишина отрежется. */
  dur: number;
  /** Большой рецепт собирается с передышками: сотни узлов разом останавливают кадр. */
  make(s: Synth): void | Promise<void>;
}
export interface LoopDef extends Recipe { db: number; ref: number; channels: 1 | 2 }

/**
 * Громкость самого громкого отрезка в 100 мс, дБ. Взвешивание по слуху — ITU-R BS.1770, коэффициенты для 48 кГц:
 * басы ухо слышит тише, чем показывает пик. Фильтр и сумма идут одним проходом: круги по двадцать секунд считаются в главном потоке.
 */
export function loudness(b: AudioBuffer): number {
  const win = Math.round(b.sampleRate * 0.1), hop = win >> 2;
  let best = 0;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const src = b.getChannelData(c), n = src.length;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0;
    // энергия последних четырёх четвертей окна
    let q0 = 0, q1 = 0, q2 = 0, sum = 0;
    for (let i = 0, left = hop; i < n; i++) {
      const x = src[i];
      const y = 1.53512485958697 * x - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      const v = y - 2 * u1 + u2 + 1.99004745483398 * v1 - 0.99007225036621 * v2;
      u2 = u1; u1 = y; v2 = v1; v1 = v;
      sum += v * v;
      if (--left === 0 || i === n - 1) { best = Math.max(best, (q0 + q1 + q2 + sum) / win); q0 = q1; q1 = q2; q2 = sum; sum = 0; left = hop; }
    }
  }
  return best > 0 ? -0.691 + 10 * Math.log10(best) : -Infinity;
}

/** Пик отрезка from..to, не ниже p; NaN внутри даёт NaN. */
function peakIn(d: Float32Array, from: number, to: number, p: number): number {
  for (let i = from; i < to; i++) { const a = Math.abs(d[i]); if (!(a <= p)) p = a; }
  return p;
}
export function peakOf(b: AudioBuffer): number {
  let p = 0;
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); p = peakIn(d, 0, d.length, p); }
  return p;
}
/** Сколько отсчётов длинной записи просматривать за раз: музыка сочиняется прямо во время боя, и кадр ждать не должен. */
const GULP = 600_000;
async function calmPeak(b: AudioBuffer): Promise<number> {
  let p = 0;
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += GULP) { p = peakIn(d, i, Math.min(d.length, i + GULP), p); await breathe(); } }
  return p;
}

const PEAK_LIMIT = 0.96, KNEE = 0.62;
/** Мягкий потолок: короткие пики щелчков и хлопков прижимаются, а не тянут вниз громкость всего звука. */
const soft = (x: number) => {
  const a = Math.abs(x);
  return a <= KNEE ? x : Math.sign(x) * (KNEE + (PEAK_LIMIT - KNEE) * Math.tanh((a - KNEE) / (PEAK_LIMIT - KNEE)));
};

/** Длиннее этого звук обрабатывается с передышками, с. */
const LONG = 4;

async function finish(raw: AudioBuffer, db: number, id: string, trim: boolean): Promise<AudioBuffer> {
  const long = raw.duration > LONG, peak = long ? await calmPeak(raw) : peakOf(raw);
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
    len = Math.min(raw.length, last + 1 + Math.round(raw.sampleRate * 0.004));
  }
  const out = new AudioBuffer({ length: len, sampleRate: raw.sampleRate, numberOfChannels: raw.numberOfChannels });
  const fade = trim ? Math.min(len, Math.round(raw.sampleRate * 0.004)) : 0;
  for (let c = 0; c < raw.numberOfChannels; c++) {
    if (long) await breathe();
    const s = raw.getChannelData(c), d = out.getChannelData(c), calm = peak * gain <= KNEE, body = len - fade;
    if (calm) for (let i = 0; i < body; i++) d[i] = s[i] * gain; else for (let i = 0; i < body; i++) d[i] = soft(s[i] * gain);
    for (let i = body; i < len; i++) d[i] = soft(s[i] * gain) * (len - i) / fade;
  }
  return out;
}

async function offline(r: Recipe, seed: number, channels: number, extra = 0, variant = 0, rate = SR): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(channels, Math.ceil((r.dur + extra) * rate), rate);
  await r.make(new Synth(ctx, new Rng(seed), variant));
  return ctx.startRendering();
}

export async function renderShot(id: string, r: Recipe, seed: number, db: number, variant = 0): Promise<AudioBuffer> {
  return finish(await offline(r, seed, 1, 0, variant), db, id, true);
}

/** Речи верх не нужен, а готовится она вдвое быстрее. */
const SPEECH_RATE = 24000;
/** Реплика говорилки: собирается под каждый текст заново. */
export async function renderSpoken(id: string, dur: number, make: (s: Synth) => void, db: number): Promise<AudioBuffer> {
  return finish(await offline({ dur, make }, id.length, 1, 0, 0, SPEECH_RATE), db, id, true);
}

const LOOP_FADE = 0.25;
/** Рецепт кольца обязан звучать и за пределами dur: из этого хвоста делается шов. */
export const TAIL = 0.3;
/** Бесшовное кольцо: хвост перетекает в начало с равной мощностью. */
export async function renderLoop(id: string, r: Recipe, seed: number, db: number, channels: number): Promise<AudioBuffer> {
  const raw = await offline(r, seed, channels, LOOP_FADE);
  await breathe();
  const len = Math.round(r.dur * SR), fade = Math.round(LOOP_FADE * SR);
  const out = new AudioBuffer({ length: len, sampleRate: SR, numberOfChannels: channels });
  for (let c = 0; c < channels; c++) {
    const s = raw.getChannelData(c), d = out.getChannelData(c);
    d.set(s.subarray(fade, len), fade);
    for (let i = 0; i < fade; i++) {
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
