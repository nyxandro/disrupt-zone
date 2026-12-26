/**
 * Дариолет в руках: крутануть на пальце, трижды погладить вместо перезарядки, почесать под подбородком.
 * Ладонь держится за деталь palm: модель сама ведёт её ото лба к холке вместе с головой, поэтому рука не отстаёт.
 */
import * as THREE from 'three';
import { STROKE } from '../models/dariolet';
import { clip, type Clip, type Grab, type HandKey, type P6, rel, setDeg, Track } from './anim';
import type { Puffs } from './puffs';
import { home } from './reloads';

/** Чуть довёрнут мордой к центру: видно глаз, щёку и бирку, а прицел чистый. */
export const DARIO: P6 = [0.235, -0.25, -0.49, 4, 19, 6];
const Z6 = [0, 0, 0, 0, 0, 0] as const;
const off = new THREE.Vector3();

// ───────── Доставание: ковбойский оборот на указательном ─────────

/** Середина спусковой скобы: через неё продет палец. */
const RING = new THREE.Vector3(0, 0.03, -0.055);
/** Доля доставания, когда оборот закончен и рукоять ложится в ладонь; сколько градусов до неё. */
const SPUN = 0.66, TURN = 430;
const drawn = (() => {
  // Откуда выныривает и куда перелетает вся связка «кисть и пистолет»
  const way = new Track([[0, 0.03, -0.36, 0.05], [0.3, -0.03, 0.02, -0.03], [0.62, -0.012, 0.035, -0.02], [0.84, 0.002, -0.008, 0.004], [1, 0, 0, 0]]);
  const angle = (t: number) => (t < SPUN ? -TURN * (1 - t / SPUN) ** 1.2 : 11 * Math.sin(((t - SPUN) / (1 - SPUN)) * Math.PI) * (1 - (t - SPUN) / (1 - SPUN)));
  const base = setDeg(new THREE.Quaternion(), DARIO[3], DARIO[4], DARIO[5]), back = base.clone().invert(), q = new THREE.Quaternion(), p = new THREE.Vector3(), gun: number[][] = [], R: HandKey[] = [], n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = angle(t), o = way.at(t), dx = o[0], dy = o[1], dz = o[2];
    // Крутится вокруг скобы, а не вокруг рукояти
    setDeg(q, DARIO[3] + a, DARIO[4], DARIO[5]); p.copy(RING).applyQuaternion(base).sub(off.copy(RING).applyQuaternion(q));
    gun.push([t, p.x + dx, p.y + dy, p.z + dz, a, 0, 0]);
    if (t < SPUN) { off.set(dx, dy, dz).applyQuaternion(back); R.push({ t, on: 'base', e: 'lin', p: [RING.x + 0.07 + off.x, RING.y - 0.034 + off.y, RING.z + 0.034 + off.z], r: [0, 90, 4 + Math.sin(t * 30) * 5], f: 'twirl' }); }
  }
  return clip({ gun, R: [...R, home(0.8, 'io'), home(1)], reachR: { shoulder: [0.2, 0.05, -0.16], pole: [1, -0.6, 0], until: 0.6 } });
})();

// ───────── Ласка ─────────

/**
 * Ладонь лежит на гребне наискосок: пальцы уходят за дальнюю сторону и назад вдоль шеи, запястье — со стороны хозяина.
 * Мерки сняты с лошади, какой она бывает под рукой: уши уже разошлись, голова подана навстречу.
 */
const pat = (share: number, lay: number, tip: number, f: Grab['f'] = 'pet', p: Grab['p'] = [0, -0.017, 0]): Grab => ({ p, r: [tip, -90 - lay, -90], f, live: share });
const at = (n: number, u: number) => STROKE.start + STROKE.each * (n + STROKE.from + (STROKE.to - STROKE.from) * u);
const BROW = pat(at(1, 0.02), 40, 4), POLL = pat(at(1, 0.4), 52, 0), NAPE = pat(at(1, 0.65), 62, -4), WITHERS = pat(at(1, 0.98), 70, -6);
const stroke = (n: number): HandKey[] => [
  { t: at(n, 0), on: 'part:palm', grab: BROW, e: 'in' }, { t: at(n, 0.4), on: 'part:palm', grab: POLL, e: 'lin' }, { t: at(n, 0.65), on: 'part:palm', grab: NAPE, e: 'lin' }, { t: at(n, 1), on: 'part:palm', grab: WITHERS, e: 'lin' },
  // Отрывается и плывёт обратно ко лбу по дуге: сама дуга — в движении palm, но ниже, чтобы ладонь не взлетала на прицел
  ...(n < STROKE.count - 1 ? [{ t: at(n, 1.18), on: 'part:palm', p: [0, -0.022, 0], grab: WITHERS, slack: 0.012, e: 'out' } as const, { t: at(n + 1, -0.12), on: 'part:palm', p: [0, -0.012, 0], grab: BROW, slack: 0.012 } as const] : []),
];
const PET: P6 = [0.06, -0.315, -0.5, -8, 78, 2];
/** Подаётся навстречу ладони и уходит за ней: опускается под рукой, на возврате всплывает. */
const nod = (n: number): number[][] => [[at(n, 0), 0.07, -0.318, -0.5, -9, 77, 2], [at(n, 0.8), -0.004, -0.327, -0.482, -14, 80, -1], [at(n, 1.25), 0.06, -0.316, -0.5, -9, 78, 2]];
/** Локоть всё время за левым краем экрана, на обороте к хлопку — за нижним левым углом: в кадре одна кисть и предплечье. */
const BROW_AT = [-0.355, 0.004, -0.24, 1], WITHERS_AT = [-0.28, 0.013, -0.195, 1];
const elbow = (n: number): number[][] => [[at(n, 0), ...BROW_AT], [at(n, 1), ...WITHERS_AT]];
/** Хлопок по шее: «хороший, хороший». */
const CLAP: Grab = { p: [-0.02, 0.1, 0.01], r: [127, 0, 0], f: 'flat', live: -1 };
const petted = clip({
  gun: rel(DARIO, [[0, ...DARIO], [0.1, ...PET], ...[0, 1, 2].flatMap(nod), [0.87, 0.08, -0.31, -0.5, 2, 74, 2], [1, ...DARIO]]),
  L: [home(0), { t: 0.09, on: 'part:palm', p: [0, -0.045, 0], grab: BROW, slack: 0.03, arc: [-0.05, -0.03, 0.03] }, ...[0, 1, 2].flatMap(stroke),
    { t: 0.85, on: 'gun', grab: CLAP, slack: 0.07, e: 'out' }, { t: 0.885, on: 'gun', grab: CLAP, e: 'in' }, { t: 0.915, on: 'gun', grab: CLAP, slack: 0.04, e: 'out' }, home(1)],
  elbowL: [[0.02, ...BROW_AT.slice(0, 3), 0], [0.09, ...BROW_AT], ...[0, 1, 2].flatMap(elbow), [0.812, -0.33, -0.25, -0.22, 1], [0.835, -0.3, -0.42, -0.28, 1], [0.88, -0.26, -0.5, -0.4, 0]],
});

// ───────── Осмотр ─────────

/** Чешет снизу под челюстью: пальцы к горлу, ладонь вверх. */
const CHIN: Grab = { p: [0, -0.052, -0.084], r: [0, 180, 90], f: 'pet', live: -1 };
export const SCRATCH = { from: 0.24, to: 0.8 } as const;
/** Развернулась в три четверти: видно глаз, зубы и руку под челюстью. */
const LOOK: P6 = [0.17, -0.225, -0.5, 10, 116, -2];
const chin = (t: number, dz: number, roll = 0): HandKey => ({ t, on: 'part:head', p: [0, 0, dz], r: [0, 0, roll], grab: CHIN });
const inspect = clip({ dur: 3.6,
  gun: rel(DARIO, [[0, ...DARIO], [0.2, ...LOOK], [0.36, 0.17, -0.22, -0.5, 14, 119, 4], [0.52, 0.17, -0.226, -0.5, 9, 113, -6], [0.68, 0.17, -0.22, -0.5, 15, 119, 4], [0.8, ...LOOK], [1, ...DARIO]]),
  L: [home(0), { t: 0.18, on: 'part:head', grab: CHIN, slack: 0.05 }, chin(0.24, 0), ...[0, 1, 2, 3, 4].flatMap((i) => [chin(0.3 + i * 0.1, 0.02, 5), chin(0.35 + i * 0.1, -0.012, -5)]), chin(0.8, 0), { t: 0.86, on: 'part:head', grab: CHIN, slack: 0.05 }, home(1)],
  reachR: { shoulder: [0.2, 0.05, -0.32], pole: [1, -0.6, -0.4], until: 0.8 },
});

/** Пусто: лошадь мотает головой — «нету». */
const NOPE = clip({ dur: 0.42, fade: 0.04, gun: [[0, ...Z6], [0.18, 0, -0.004, 0.004, -2, 11, 3], [0.42, 0, 0.002, 0, 0, -10, -3], [0.66, 0, -0.002, 0, -1, 7, 2], [0.84, 0, 0, 0, 0, -3, -1], [1, ...Z6]] });

export const HORSE_CLIPS: { draw: Clip; reload: Clip; inspect: Clip; dry: Clip } = { draw: drawn, reload: petted, inspect, dry: NOPE };

// ───────── Пар, волоски, сердечко ─────────

const NOSTRIL = [0.026, 0.124, -0.256] as const, HEAD = [0, 0.134, -0.026] as const;
export interface HorseStage {
  readonly puffs: Puffs;
  /** Точка на детали оружия в системе вида; ход клипа перешёл через эту долю. */
  spot(part: string, x: number, y: number, z: number): THREE.Vector3; passed(share: number): boolean;
}
const rnd = (k: number) => (Math.random() - 0.5) * k;
/** Из обеих ноздрей: вниз и в стороны, чтобы облачко не висело на прицеле. */
export function snort(s: HorseStage, size: number, k = 1) {
  for (const u of [-1, 1]) s.puffs.puff(s.spot('head', NOSTRIL[0] * u, NOSTRIL[1] - HEAD[1], NOSTRIL[2] - HEAD[2]), (0.04 + rnd(0.08) - 0.12 * (k - 1)) * k, -0.13 * k + rnd(0.05), rnd(0.12), size, 0.42, '#f4f7fb');
}
/** Каждый кадр перезарядки. */
export function petEffects(s: HorseStage) {
  for (let n = 0; n < STROKE.count; n++) if (s.passed(at(n, 0.7))) for (let i = 0; i < 2 + n; i++) s.puffs.hair(s.spot('palm', rnd(0.05), 0.02, rnd(0.05)), rnd(0.25) + 0.12, 0.18 + Math.random() * 0.2, rnd(0.15), 0.028 + Math.random() * 0.014, 0.9, i ? '#2b181b' : '#9c5a2e');
  if (s.passed(at(2, 0.55))) s.puffs.heart(s.spot('head', 0, 0.1, 0.02), 0.1, 0.12, 0, 0.05, 0.85);
  if (s.passed(0.852) || s.passed(0.876) || s.passed(0.9)) snort(s, 0.06, 1.4);
}
