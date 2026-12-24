/**
 * Скелет Шестипалого: где у руки ладонь, суставы и кончики пальцев в каждой позе. Позу ведёт сервер числами p0..p7,
 * по этим же формулам клиент крутит кости, поэтому пули попадают туда, где палец нарисован.
 *
 * Ладонь в своей системе: начало — запястье, +Y — к пальцам, ладонная сторона смотрит в -Z.
 * p0 — наклон вперёд, рад (0 — торчит вверх, π/2 — лежит); p1 — высота запястья над ареной; p2 — сжатие кулака 0..1;
 * p3 — маска загнутых пальцев (бит 0 — большой); p4 — насколько вылез шестой, 0..1; p5 — поворот вокруг своей оси, рад;
 * p6 — крен вбок, рад, а на ходу — фаза шага; p7 — номер горящего кольца 1..5, плюс GAIT, если рука идёт на пальцах.
 */
import { MOB, type HitPart, type MobPose } from '../../mobs';

type V = readonly [number, number, number];
/** Во сколько раз рука больше чисел ниже: суставы и позы p0..p7 — в её собственной мерке, в метры переводят здесь и у клиента. */
export const SIZE = 1.5;
/** Прибавка к p7: рука ходит на пальцах. */
export const GAIT = 10;
export interface Finger { base: V; /** Растопырен вбок и довёрнут внутрь, рад. */ splay: number; turn: number; len: V; r: V }
/** Большой, указательный, средний, безымянный, мизинец и лишний. */
export const FINGERS: readonly Finger[] = [
  { base: [2.15, 1.5, -0.25], splay: -0.85, turn: 0.95, len: [2.1, 1.8, 1.4], r: [0.95, 0.72, 0.6] },
  { base: [1.75, 4.9, 0], splay: -0.16, turn: 0.05, len: [2.2, 1.6, 1.3], r: [0.74, 0.6, 0.5] },
  { base: [0.58, 5.2, 0], splay: -0.04, turn: 0, len: [2.5, 1.8, 1.4], r: [0.78, 0.63, 0.52] },
  { base: [-0.62, 5.0, 0], splay: 0.08, turn: 0, len: [2.3, 1.7, 1.3], r: [0.74, 0.6, 0.5] },
  { base: [-1.75, 4.5, 0], splay: 0.24, turn: -0.06, len: [1.8, 1.3, 1.1], r: [0.64, 0.52, 0.44] },
  { base: [-2.3, 2.4, 0], splay: 0.95, turn: -0.5, len: [1.9, 1.5, 1.3], r: [0.72, 0.58, 0.5] },
];
export const SIXTH = 5;
/** Доли сгиба по суставам в кулаке. */
const FIST: V = [1.3, 1.55, 1.05];

/** Углы трёх суставов пальца n в позе m. */
export function bends(m: MobPose, n: number, out: [number, number, number]): [number, number, number] {
  if (m.p7 >= GAIT && n !== SIXTH) {
    // Шаг: пальцы переступают по очереди, большой помогает сбоку.
    const a = m.p6 + n * 2.1, lift = Math.max(0, Math.sin(a));
    out[0] = (n === 0 ? 0.55 : 0.98) + Math.cos(a) * 0.26 - lift * 0.12; out[1] = (n === 0 ? 0.3 : 0.42) + lift * 0.55; out[2] = 0.22 + lift * 0.3;
    return out;
  }
  const folded = n < SIXTH && ((Math.round(m.p3) >> n) & 1) === 1, c = n === SIXTH ? 1 - m.p4 : folded ? 1 : m.p2;
  out[0] = FIST[0] * c; out[1] = FIST[1] * c; out[2] = FIST[2] * c;
  if (n === SIXTH) { out[0] = 0.15 + c * 1.2; out[1] = 0.12 + c * 1.7; }
  return out;
}

/** Точка из системы ладони — в систему моба: Rz(крен)·Rx(-наклон)·Ry(поворот) и подъём запястья. */
export function fromPalm(m: MobPose, x: number, y: number, z: number, out: [number, number, number]): [number, number, number] {
  const cw = Math.cos(m.p5), sw = Math.sin(m.p5), x1 = x * cw + z * sw, z1 = -x * sw + z * cw;
  const ct = Math.cos(m.p0), st = Math.sin(m.p0), y2 = y * ct + z1 * st, z2 = -y * st + z1 * ct;
  const roll = m.p7 >= GAIT ? 0 : m.p6, cr = Math.cos(roll), sr = Math.sin(roll);
  out[0] = x1 * cr - y2 * sr; out[1] = x1 * sr + y2 * cr + m.p1; out[2] = z2;
  return out;
}

const bend: [number, number, number] = [0, 0, 0], at: [number, number, number] = [0, 0, 0];
/** Суставы пальца n в системе ладони: основание, два сгиба, кончик — двенадцать чисел. */
export function joints(m: MobPose, n: number, out: number[]): number[] {
  const f = FINGERS[n], [b0, b1, b2] = bends(m, n, bend), ct = Math.cos(f.turn), st = Math.sin(f.turn), cs = Math.cos(f.splay), ss = Math.sin(f.splay);
  let [x, y, z] = f.base, a = 0;
  // Спрятанный шестой втянут в ладонь.
  if (n === SIXTH) { const k = 1.5 * (1 - m.p4); x += k * 0.8; y += k * 0.3; }
  out[0] = x; out[1] = y; out[2] = z;
  for (let j = 0; j < 3; j++) {
    a += j === 0 ? b0 : j === 1 ? b1 : b2;
    const vy = Math.cos(a), vz = -Math.sin(a), x1 = vz * st, z1 = vz * ct, l = f.len[j] * (n === SIXTH ? 0.35 + 0.65 * m.p4 : 1);
    x += (x1 * cs - vy * ss) * l; y += (x1 * ss + vy * cs) * l; z += z1 * l;
    out[3 + j * 3] = x; out[4 + j * 3] = y; out[5 + j * 3] = z;
  }
  return out;
}

const J: number[] = [];
const RINGS = ['ring1', 'ring2', 'ring3', 'ring4', 'ring5'] as const;
/** Зоны попадания: ладонь и предплечье почти не чувствуют, кольцо на очереди — да, ногти — немного, шестой палец — слабое место. */
export function handParts(m: MobPose, out: HitPart[]): void {
  const open = (m.flags & MOB.OPEN) !== 0, walk = m.p7 >= GAIT, ring = Math.round(m.p7) % GAIT;
  const put = (x: number, y: number, z: number, r: number, mult: number, name: string, crit?: boolean) => { fromPalm(m, x, y, z, at); out.push({ x: at[0] * SIZE, y: at[1] * SIZE, z: at[2] * SIZE, r: r * SIZE, mult, name, crit }); };
  put(0, 1.5, 0, 2.05, 0.3, 'palm'); put(0, 3.6, 0, 2.15, 0.3, 'palm');
  if (!walk) { fromPalm(m, 0, 0, 0, at); out.push({ x: at[0] * 0.6 * SIZE, y: Math.max(0.6, at[1] - 1.6) * SIZE, z: (at[2] * 0.6 + 0.2) * SIZE, r: 1.5 * SIZE, mult: 0.2, name: 'arm' }); }
  for (let n = 0; n < 5; n++) {
    joints(m, n, J);
    const f = FINGERS[n], hot = ring === n + 1;
    put((J[0] + J[3]) / 2, (J[1] + J[4]) / 2, (J[2] + J[5]) / 2, hot ? f.r[0] + 0.42 : f.r[0] + 0.1, hot ? 1.25 : 0.35, RINGS[n], hot || undefined);
    put((J[3] + J[6]) / 2, (J[4] + J[7]) / 2, (J[5] + J[8]) / 2, f.r[1] + 0.12, 0.35, 'finger');
    put(J[9], J[10], J[11], f.r[2] + 0.12, 0.7, 'nail');
  }
  if (m.p4 < 0.35) return;
  joints(m, SIXTH, J);
  const k = open ? 2.4 : 0.8;
  for (let j = 0; j < 3; j++) put((J[j * 3] + J[j * 3 + 3]) / 2, (J[j * 3 + 1] + J[j * 3 + 4]) / 2, (J[j * 3 + 2] + J[j * 3 + 5]) / 2, 0.92, k, 'six', open || undefined);
}
