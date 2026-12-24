/**
 * Поза — плоский массив чисел. Слои анимации пишут в каналы, потом поза одним проходом ложится на суставы.
 * Углы: p — наклон (rotation.x), w — разворот (rotation.y), r — крен (rotation.z), порядок YXZ.
 * Смещения — в метрах для «среднего» героя, на длину ног и рук масштабирует скелет.
 */
const NAMES = [
  // таз: смещение и поворот
  'hx', 'hy', 'hz', 'hp', 'hw', 'hr',
  // поясница, грудь, шея, голова
  'sp', 'sw', 'sr', 'cp', 'cw', 'cr', 'np', 'nw', 'nr', 'dp', 'dw', 'dr',
  // стопы: смещение от места под бедром, наклон, разворот, крен, колено наружу
  'lx', 'ly', 'lz', 'lp', 'lw', 'lr', 'lk',
  'rx', 'ry', 'rz', 'rp', 'rw', 'rr', 'rk',
  // правая рука напрямую: плечо, локоть, скрутка предплечья, кисть
  'Rp', 'Rw', 'Rr', 'Re', 'Rt', 'Rhp', 'Rhw', 'Rhr',
  // левая
  'Lp', 'Lw', 'Lr', 'Le', 'Lt', 'Lhp', 'Lhw', 'Lhr',
  // добавка к положению оружия: смещение и поворот
  'gx', 'gy', 'gz', 'gp', 'gw', 'gr',
  // сжатие-растяжение всего тела; насколько голова смотрит туда же, куда целится игрок
  'sq', 'look',
] as const;
export type Channel = (typeof NAMES)[number];
export const CHANNELS = NAMES.length;
export const C = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Channel, number>;

export type Pose = Float64Array;
export const makePose = (): Pose => new Float64Array(CHANNELS);

/** dst = lerp(dst, src, w) по всем каналам. */
export function mixPose(dst: Pose, src: Pose, w: number): void {
  if (w <= 0) return;
  for (let i = 0; i < CHANNELS; i++) dst[i] += (src[i] - dst[i]) * w;
}
/** То же, но только для каналов [from, to). */
export function mixRange(dst: Pose, src: Pose, w: number, from: number, to: number): void {
  for (let i = from; i < to; i++) dst[i] += (src[i] - dst[i]) * w;
}
export function addPose(dst: Pose, src: Pose, w: number): void {
  if (w === 0) return;
  for (let i = 0; i < CHANNELS; i++) dst[i] += src[i] * w;
}

/** Границы групп каналов для частичных смешиваний. */
export const LEGS_FROM = C.lx, LEGS_TO = C.rk + 1;
export const ARMS_FROM = C.Rp, ARMS_TO = C.Lhr + 1;
