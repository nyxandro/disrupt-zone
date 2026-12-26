import { sec } from '../../shared/config';
import { W, WEAPONS } from '../../shared/weapons';
import type { BotLevel } from './types';

/** Чем отличаются уровни. Физика и видимость у всех честные, разница только в руках и голове. */
export interface Skill {
  /** Тиков от появления врага в кадре до первого действия. */
  reactMin: number; reactMax: number;
  /** Косинус половины угла обзора. */
  fov: number;
  hearing: number;
  /** Доворот: жадность, предел скорости (рад/с) и ускорения (рад/с²), доля упреждения движения цели. */
  gain: number; turnMax: number; turnAccel: number; follow: number;
  /** Ошибка прицела в радианах при наведении и после пристрелки, время пристрелки в тиках. */
  errStart: number; errEnd: number; settle: number;
  headChance: number;
  retreatHp: number;
  /** Доля времени в бою, когда бот двигается вбок, и шанс прыжка при смене стороны. */
  strafe: number; hop: number;
  throwChance: number;
  /** Насколько выбор оружия зависит от дистанции, а не от настроения. */
  sense: number;
  /** Средний промежуток между приступами ступора в тиках; 0 — не бывает. */
  lapse: number;
  /** Длина очереди на дистанции; 0 — зажимает гашетку до упора. */
  burst: number;
  /** Шанс, что в этой жизни бот помешан на одном оружии. */
  craze: number;
}

export const SKILLS: Record<BotLevel, Skill> = {
  0: {
    reactMin: 32, reactMax: 56, fov: Math.cos(0.85), hearing: 0.55,
    gain: 6, turnMax: 4.2, turnAccel: 26, follow: 0.45,
    errStart: 0.17, errEnd: 0.062, settle: 85, headChance: 0.04, retreatHp: 22,
    strafe: 0.45, hop: 0.3, throwChance: 0.3, sense: 0.45, lapse: sec(13), burst: 0, craze: 0.5,
  },
  1: {
    reactMin: 17, reactMax: 29, fov: Math.cos(1.05), hearing: 0.85,
    gain: 10, turnMax: 7.5, turnAccel: 60, follow: 0.75,
    errStart: 0.1, errEnd: 0.031, settle: 55, headChance: 0.14, retreatHp: 36,
    strafe: 0.8, hop: 0.22, throwChance: 0.45, sense: 0.8, lapse: 0, burst: 9, craze: 0.42,
  },
  2: {
    reactMin: 10, reactMax: 17, fov: Math.cos(1.2), hearing: 1.1,
    gain: 15, turnMax: 11, turnAccel: 120, follow: 0.92,
    errStart: 0.06, errEnd: 0.015, settle: 34, headChance: 0.34, retreatHp: 44,
    strafe: 0.95, hop: 0.16, throwChance: 0.6, sense: 1, lapse: 0, burst: 7, craze: 0.26,
  },
};

export function skillOf(level: number): Skill {
  const s = SKILLS[level as BotLevel];
  if (!s) throw new Error(`BOT_UNKNOWN_LEVEL: нет сложности ботов ${level}, есть 0, 1 и 2`);
  return s;
}

/** Характер: у каждого бота свой, чтобы десять ботов не были одним ботом. */
export interface Persona {
  aggression: number;
  toxicity: number;
  peeLove: number;
  meleeLove: number;
  /** Любовь к оружию; перебрасывается на каждую жизнь. */
  fav: Float32Array;
  /** Блажь на эту жизнь: лезет в бой именно с этим (номер оружия или CRAZE_PEE), даже когда далековато. -1 — в своём уме. */
  craze: number;
}

/** Блажь «обоссать всех»: лезет вплотную не бить, а поливать. */
export const CRAZE_PEE = 100;
/** Что бывает блажью и как часто: ради смеха чаще ближний бой и вода. */
const CRAZES = [W.KEYBOARD, W.KEYBOARD, W.KEYBOARD, W.COOLER, W.COOLER, W.DARIOLET, W.HALLU, CRAZE_PEE, CRAZE_PEE];

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const rint = (a: number, b: number) => Math.floor(rnd(a, b + 1));
export const chance = (p: number) => Math.random() < p;
/** Примерно нормальное распределение с единичным отклонением. */
export const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.732;

export function newPersona(k: Skill): Persona {
  const p: Persona = {
    aggression: rnd(0.25, 1), toxicity: rnd(0.35, 1), peeLove: rnd(0.3, 1), meleeLove: rnd(0.2, 1),
    fav: new Float32Array(WEAPONS.length), craze: -1,
  };
  rollTaste(p, k);
  return p;
}

export function rollTaste(p: Persona, k: Skill): void {
  for (let i = 0; i < p.fav.length; i++) p.fav[i] = rnd(0.6, 1.45);
  p.craze = chance(k.craze) ? CRAZES[rint(0, CRAZES.length - 1)] : -1;
}
