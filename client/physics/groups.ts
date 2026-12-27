/** Кто с кем сталкивается: мир, осколки и до десяти кукол, у каждой свой разряд. */
export const STATIC_BIT = 1;
export const DEBRIS_BIT = 2;
export const DOLL_BIT = 4;
export const STATIC_BITS = STATIC_BIT | DEBRIS_BIT;
export const MAX_DOLLS = 10;
export const groups = (member: number, filter: number): number => ((member & 0xffff) << 16) | (filter & 0xffff);

/** Столько шагов подряд почти без движения — и обломок засыпает. Своим ходом Rapier ждёт две секунды, и всё это время считает кучу. */
const CALM = 24;
/** Сколько шагов подряд обломок лежит: медленнее 5 см/с и четверти радиана в секунду. Пороги строгие, чтобы доска не застыла, едва начав падать. pose — прошлая и текущая поза, по 7 чисел. */
export function calmOf(pose: Float32Array, was: number): number {
  const d = Math.abs(pose[7] - pose[0]) + Math.abs(pose[8] - pose[1]) + Math.abs(pose[9] - pose[2]);
  const q = pose[3] * pose[10] + pose[4] * pose[11] + pose[5] * pose[12] + pose[6] * pose[13];
  return d < 0.0011 && 1 - Math.abs(q) < 2.2e-6 ? was + 1 : 0;
}
export const asleep = (calm: number): boolean => calm >= CALM;
