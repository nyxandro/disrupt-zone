/** Ключевые кадры без выделений памяти: таблицы строятся один раз при загрузке, в кадре только читаются. */
import { C, type Channel, type Pose } from './pose';

export const TAU = Math.PI * 2;
export const sat = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Плавный ход 0→1 внутри отрезка [a, b]. */
export const seg = (t: number, a: number, b: number) => { const k = sat((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Линейный ход 0→1 внутри отрезка. */
export const lin = (t: number, a: number, b: number) => sat((t - a) / (b - a));
/** Плато: поднимается на [a,b], держится, опускается на [c,d]. */
export const plateau = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) * (1 - seg(t, c, d));
/** Горбик 0→1→0 на [a, b]. */
export const hump = (t: number, a: number, b: number) => { const k = sat((t - a) / (b - a)); return Math.sin(k * Math.PI); };
export const wrap = (a: number) => { const t = (a + Math.PI) % TAU; return (t < 0 ? t + TAU : t) - Math.PI; };
/** Гладкий псевдошум из несоизмеримых синусов, примерно −1..1. */
export const wobble = (t: number, seed: number) => Math.sin(t * 1.7 + seed * 5.1) * 0.5 + Math.sin(t * 2.9 + seed * 9.7) * 0.3 + Math.sin(t * 4.3 + seed * 2.3) * 0.2;
export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

/**
 * Дорожка: пары «время, значение». Сплайн с нулевой скоростью в экстремумах: движение плавное,
 * через промежуточные кадры проходит без остановки и не выскакивает за заданные значения.
 */
export type Track = Float64Array;
export const track = (...pairs: number[]): Track => {
  if (pairs.length < 4 || pairs.length % 2) throw new Error('ANIM_TRACK_SHAPE: дорожке нужны пары «время, значение», минимум две');
  const n = pairs.length / 2, out = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) { out[i * 3] = pairs[i * 2]; out[i * 3 + 1] = pairs[i * 2 + 1]; }
  tangents(out, n, 3, 1, 2);
  return out;
};
function tangents(d: Float64Array, n: number, stride: number, v: number, m: number) {
  for (let i = 1; i < n - 1; i++) {
    const o = i * stride, h0 = d[o] - d[o - stride], h1 = d[o + stride] - d[o];
    if (h0 <= 0 || h1 <= 0) throw new Error('ANIM_TRACK_ORDER: времена ключевых кадров должны возрастать');
    const s0 = (d[o + v] - d[o - stride + v]) / h0, s1 = (d[o + stride + v] - d[o + v]) / h1;
    d[o + m] = s0 * s1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / s0 + (h1 + 2 * h0) / s1);
  }
}
const hermite = (v0: number, m0: number, v1: number, m1: number, h: number, k: number) => {
  const k2 = k * k, k3 = k2 * k;
  return v0 * (2 * k3 - 3 * k2 + 1) + m0 * h * (k3 - 2 * k2 + k) + v1 * (3 * k2 - 2 * k3) + m1 * h * (k3 - k2);
};
export function at(tr: Track, t: number): number {
  const n = tr.length / 3;
  if (t <= tr[0]) return tr[1];
  if (t >= tr[(n - 1) * 3]) return tr[(n - 1) * 3 + 1];
  let i = 0;
  while (t >= tr[(i + 1) * 3]) i++;
  const o = i * 3, h = tr[o + 3] - tr[o];
  return hermite(tr[o + 1], tr[o + 2], tr[o + 4], tr[o + 5], h, (t - tr[o]) / h);
}

/** Клип: строка — ключевая поза, столбец — канал. */
export class Clip {
  private readonly ch: Int16Array;
  private readonly d: Float64Array;
  private readonly n: number;
  private readonly stride: number;
  readonly end: number;
  constructor(channels: readonly Channel[], rows: readonly (readonly number[])[]) {
    this.ch = Int16Array.from(channels, (c) => C[c]);
    this.n = rows.length;
    this.stride = 1 + channels.length * 2;
    this.d = new Float64Array(this.n * this.stride);
    rows.forEach((r, i) => {
      if (r.length !== channels.length + 1) throw new Error(`ANIM_CLIP_SHAPE: в строке ${i} клипа ${r.length} чисел вместо ${channels.length + 1}`);
      this.d[i * this.stride] = r[0];
      for (let c = 0; c < channels.length; c++) this.d[i * this.stride + 1 + c * 2] = r[c + 1];
    });
    for (let c = 0; c < channels.length; c++) tangents(this.d, this.n, this.stride, 1 + c * 2, 2 + c * 2);
    this.end = this.d[(this.n - 1) * this.stride];
  }
  /** Прибавляет клип к позе с весом w. */
  add(p: Pose, t: number, w = 1): void {
    const { d, n, stride, ch } = this;
    let i = 0;
    while (i < n - 2 && t >= d[(i + 1) * stride]) i++;
    const o = i * stride, q = o + stride, h = d[q] - d[o], k = sat((t - d[o]) / h);
    for (let c = 0; c < ch.length; c++) {
      const a = 1 + c * 2;
      p[ch[c]] += w * hermite(d[o + a], d[o + a + 1], d[q + a], d[q + a + 1], h, k);
    }
  }
}
