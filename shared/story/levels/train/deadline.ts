/**
 * Дедлайн: локомотив-чудовище. Чистая геометрия позы: по одним и тем же числам p0..p7 сервер считает попадания, а клиент ставит модель.
 * Система моба: лицо в -Z (к поезду), рельсы вдоль X, y = 0 — головка рельса. В мире стоит с yaw = -PI/2, поэтому своё +X — это мировое +Z, то есть хвост состава.
 */
import { MOB, type HitPart, type MobDef, type MobPose } from '../../mobs';

/** Что делает. */
export const DL = { IDLE: 0, ARRIVE: 1, SWEEP: 2, SLAM: 3, RAIN: 4, PRESSURE: 5, BLAST: 6, BROKEN: 7, RAM: 8, ROAR: 9, FINAL: 10, SHOT: 11 } as const;
/**
 * p0 — поворот головы, рад (плюс — налево); p1 — наклон к поезду 0..1; p2 — минутная стрелка выдвинута 0..1 (метёт высоко);
 * p3 — часовая 0..1 (метёт низко); p4 — куда бьёт кулаком, м вдоль своего X; p5 — секунд на циферблате; p6 — давление пара 0..1; p7 — какие клапаны торчат (биты).
 */
export const YAW = -Math.PI / 2;
/** Во сколько раз гигант больше своего чертежа: все размеры ниже и в модели — в метрах чертежа. С ним он 20 метров ростом. */
export const BIG = 1.8;
/** Высота лучей-стрелок над настилом арены: под верхней приседают, нижнюю перепрыгивают. */
export const HAND_HIGH = 1.52, HAND_LOW = 0.3, HAND_R = 0.13;
/** Где на своём X держит выставленные стрелки: пара идёт с разрывом, чтобы хватило времени на оба приёма. */
export const HAND_AT = [-3.4, 3.4] as const;
/** Сколько метров до дальнего борта арены. */
export const HAND_REACH = 19.6;

export interface Spot3 { x: number; y: number; z: number }
const at = (o: Spot3, x: number, y: number, z: number) => { o.x = x; o.y = y; o.z = z; return o; };
/** Центр циферблата на чертеже: прямо — над котлом, оглушённый — лежит подбородком на борту поезда. */
export function headAt(p1: number, p0: number, out: Spot3): Spot3 {
  const k = p1 * p1 * (3 - 2 * p1), fwd = 1.5 + 3.4 * k, y = 8.7 - 5 * k;
  return at(out, -Math.sin(p0) * fwd, y, -Math.cos(p0) * fwd);
}
/** Клапаны на чертеже: два на плечах, один на груди. */
export const VALVES: readonly (readonly [number, number, number])[] = [[-3.0, 6.6, -1.6], [0, 4.5, -2.6], [3.0, 6.6, -1.6]];
export function valveAt(n: number, p1: number, out: Spot3): Spot3 { const v = VALVES[n]; return at(out, v[0], v[1] - 0.9 * p1, v[2] - 1.3 * p1); }

const h: Spot3 = { x: 0, y: 0, z: 0 };
/** Зона в метрах чертежа → в метрах мира. */
const big = (p: HitPart): HitPart => { p.x *= BIG; p.y *= BIG; p.z *= BIG; if (p.r !== undefined) p.r *= BIG; else { p.hx! *= BIG; p.hy! *= BIG; p.hz! *= BIG; } return p; };
function parts(m: MobPose, out: HitPart[]): void {
  headAt(m.p1, m.p0, h);
  const open = (m.flags & MOB.OPEN) !== 0, fx = -Math.sin(m.p0), fz = -Math.cos(m.p0);
  if (!open) out.push(big({ x: h.x + fx * 0.7, y: h.y, z: h.z + fz * 0.7, r: 2.35, mult: 0, shield: true, name: 'glass' }));
  out.push(big({ x: h.x, y: h.y, z: h.z, r: 2.1, mult: open ? 1.7 : 0.8, crit: true, name: 'face' }));
  const bits = Math.round(m.p7);
  for (let n = 0; n < 3; n++) if (bits & (1 << n)) { valveAt(n, m.p1, h); out.push(big({ x: h.x, y: h.y, z: h.z, r: 0.9, mult: 1.2, crit: true, name: `valve${n}` })); }
  out.push(big({ x: 0, y: 5.2 - 0.4 * m.p1, z: -0.3 - 1.2 * m.p1, hx: 2, hy: 2, hz: 1.7, mult: 0.35, name: 'boiler' }), big({ x: 0, y: 1.9, z: 0, hx: 7.4, hy: 1.3, hz: 1.8, mult: 0.12, name: 'frame' }));
}

export const DEADLINE: MobDef = {
  key: 'train:deadline', name: 'Дедлайн', title: 'Он всегда ближе, чем кажется', boss: true, hp: 5200, half: 3.6, height: 20.4, move: 'script', speed: 9,
  traits: ['electric'], parts, loot: 0, top: 22.8,
  lines: { attack: ['Это надо было вчера!', 'Тик-так, кожаные!', 'Кто оценивал в два дня?!'], death: ['Перенос… в следующий… квартал…'] },
};
