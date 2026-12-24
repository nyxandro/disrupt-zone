/**
 * ДИРЕКТОР.EXE: геометрия позы. По одним и тем же числам p0..p7 сервер считает попадания, а клиент ставит модель.
 * Система моба: лицо в -Z, начало — основание башни. В мире стоит с yaw = PI, поэтому своё -Z — это мировой юг, к отряду.
 *
 * p0, p1, p2 — середина экрана-лица: вбок, вверх, вперёд; p3, p4, p5 — так же рука, которой он сейчас бьёт;
 * p6 — какая это рука: -1 левая, 1 правая, 0 — обе отдыхают; p7 — какие «процессы» висят вокруг головы (биты 0..2).
 */
import { MOB, type HitPart, type MobDef, type MobPose } from '../../mobs';

/** Что делает. */
export const DIR = {
  IDLE: 0, BOOT: 1, SELECT: 2, FIST: 3, ERRORS: 4, UNDERLINE: 5, HANG: 6, CRASH: 7, STAMP: 8, CLOCK: 9, FINGERS: 10, COINS: 11, SWIPE: 12, TYPE: 13, WIPE: 14, ROAR: 15, UNDONE: 16, SHUT: 17,
} as const;
/** Где держит голову: нависая над столом, повиснув, над клавиатурой, упав на клавиатуру. */
export const HEAD = { desk: [0, 21.5, 19.5], hang: [0, 18.2, 22], keys: [0, 16.5, 3.5], undone: [0, 12.6, 6.5] } as const;
/** Полуразмеры экрана-лица и радиус попадания. */
export const FACE = { w: 4.5, h: 3.3, r: 3.5 } as const;
/** Окна процессов вокруг головы: вбок и вверх от её середины. */
export const PROCS = [[-7.2, 1.2], [0, 5.9], [7.2, 1.2]] as const;

function parts(m: MobPose, out: HitPart[]): void {
  const open = (m.flags & MOB.OPEN) !== 0, bits = Math.round(m.p7);
  for (let i = 0; i < 3; i++) if ((bits >> i) & 1) out.push({ x: m.p0 + PROCS[i][0], y: m.p1 + PROCS[i][1], z: -m.p2 - 0.6, hx: 1.9, hy: 1.45, hz: 0.5, mult: 0.65, crit: true, name: `proc${i}` });
  out.push({ x: m.p0, y: m.p1, z: -m.p2, r: FACE.r, mult: open ? 1.5 : 0.28, crit: open || undefined, name: 'face' });
  if (Math.abs(m.p6) > 0.5) out.push({ x: m.p3, y: m.p4, z: -m.p5, r: 1.7, mult: 0.3, name: 'hand' });
  out.push({ x: 0, y: 8, z: 0, hx: 3.6, hy: 8, hz: 2.6, mult: 0.1, name: 'tower' });
}

export const DIRECTOR: MobDef = {
  key: 'core:director', name: 'ДИРЕКТОР.EXE', title: 'Отменить нельзя', boss: true, hp: 4400, half: 3.4, height: 25, move: 'script', speed: 6,
  traits: ['ai'], parts, loot: 0, top: 27,
  lines: { attack: ['Оптимизирую вас.', 'Это не баг, это решение.', 'Возражения отправлены в корзину.', 'Вы — технический долг.', 'Согласовано со мной.'], death: ['Отменить… отмену…'] },
};
