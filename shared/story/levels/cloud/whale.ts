/**
 * Кит-дирижабль «Счёт за облако». Чистая геометрия позы: по одним и тем же числам p0..p7 сервер считает попадания, а клиент ставит модель.
 * Система моба: нос в -Z, y = 0 — брюхо; по выкройке длина 30 м, рост вместе с баком 19 м. На спине — палуба (y 9.5) под баком на стойках.
 * В мире всё это в BIG раз больше: увеличивает posed, а у картинки — масштаб корня.
 */
import { BIG } from './spots';
import { MOB, type HitPart, type MobDef, type MobPose } from '../../mobs';

/** Что делает. */
export const WH = { IDLE: 0, CRUISE: 1, DIVE: 2, RISE: 3, COINS: 4, JET: 5, GULP: 6, SLAM: 7, HURT: 8, MOORED: 9, BUCK: 10, SWOOP: 11, STUN: 12, ROAR: 13 } as const;
/**
 * p0 — пасть открыта 0..1; p1 — крен, рад (плюс — на свой левый борт); p2 — сломанные двигатели (биты); p3 — открытые клапаны (биты);
 * p4 — фонтан из дыхала 0..1; p5 — хвост: 0 — в покое, 1 — занесён вверх, -1 — ударил вниз; p6 — бак: 1 — целый … 0 — сдулся; p7 — горит 0..1.
 */
export interface Spot3 { x: number; y: number; z: number }
/** Ось, вокруг которой кит кренится и клюёт носом: середина туловища. */
export const AXIS_Y = 4.6;
/** Двигатели: левый борт, правый борт, на киле у хвоста. */
export const ENGINES: readonly (readonly [number, number, number])[] = [[-6.4, 4.6, 1.2], [6.4, 4.6, 1.2], [0, 9.4, 9.6]];
export const ENGINE_R = 1.55;
export const EYES: readonly (readonly [number, number, number])[] = [[-3.75, 5.5, -9.2], [3.75, 5.5, -9.2]];
export const BLOWHOLE: readonly [number, number, number] = [0, 9.1, -9.4], MOUTH: readonly [number, number, number] = [0, 3.4, -13.2];
/** Бак дирижабля: середина и полуоси. */
export const TANK = { y: 15.9, z: -0.4, rx: 3.5, ry: 3.2, rz: 9.4 } as const;
/** Верх палубы над брюхом. */
export const DECK_Y = 9.5;

/** Точку выкройки — через крен и тангаж в метры мира от корня моба. */
export function posed(m: { p1: number; pitch: number }, x: number, y: number, z: number, o: Spot3): Spot3 {
  const cr = Math.cos(m.p1), sr = Math.sin(m.p1), cp = Math.cos(m.pitch), sp = Math.sin(m.pitch), dy = y - AXIS_Y;
  const rx = x * cr - dy * sr, ry = x * sr + dy * cr;
  o.x = rx * BIG; o.y = (AXIS_Y + ry * cp - z * sp) * BIG; o.z = (ry * sp + z * cp) * BIG;
  return o;
}
const s: Spot3 = { x: 0, y: 0, z: 0 };
function parts(m: MobPose, out: HitPart[]): void {
  const dead = Math.round(m.p2), open = (m.flags & MOB.OPEN) !== 0;
  const ball = (x: number, y: number, z: number, r: number, mult: number, name: string, crit = false) => { posed(m, x, y, z, s); out.push({ x: s.x, y: s.y, z: s.z, r: r * BIG, mult, name, ...(crit ? { crit } : {}) }); };
  for (let n = 0; n < 3; n++) if (!(dead >> n & 1)) ball(ENGINES[n][0], ENGINES[n][1], ENGINES[n][2], ENGINE_R, 1.15, `engine${n}`, true);
  // Глаза закрыты броневеками, пока кита не оглушили; в открытую пасть тоже больно.
  for (let n = 0; n < 2; n++) ball(EYES[n][0], EYES[n][1], EYES[n][2], open ? 1.25 : 0.9, open ? 1.9 : 0.3, `eye${n}`, true);
  if (m.p0 > 0.5) ball(MOUTH[0], MOUTH[1], MOUTH[2] + 1.6, 1.9, 0.9, 'throat', true);
  if (m.p6 > 0.15) for (const k of [-0.55, 0, 0.55]) ball(0, TANK.y - (1 - m.p6) * 2.4, TANK.z + k * TANK.rz, TANK.ry * (k ? 0.82 : 1) * (0.55 + 0.45 * m.p6), 0.16, 'tank');
  for (const [z, r, y] of [[-9.6, 3.9, 4.4], [-4.4, 4.5, 4.6], [1, 4.3, 4.6], [5.8, 3.3, 5], [9.6, 2, 5.7], [12.8, 1.5, 6.4]] as const) ball(0, y, z, r, 0.1, 'body');
}

export const WHALE: MobDef = {
  key: 'cloud:bill', name: 'Счёт за облако', title: 'Списывается автоматически', boss: true, hp: 5400, half: 4.4 * BIG, height: 12 * BIG, move: 'script', speed: 9,
  traits: ['shy'], parts, loot: 0, top: 21 * BIG,
  lines: { attack: ['С вас причитается!', 'Перерасход трафика!', 'Вы дышали сверх лимита!', 'Тариф изменён задним числом!'], death: ['Недостаточно… средств…'] },
};
