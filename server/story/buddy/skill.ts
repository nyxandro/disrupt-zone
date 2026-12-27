/** Руки и голова напарника. Таблица своя: боты дедматча настраиваются отдельно, и прохождение от этого меняться не должно. */
import type { Skill } from '../../bots/skill';

const MIDDLE: Skill = {
  reactMin: 17, reactMax: 29, fov: Math.cos(1.05), hearing: 0.85,
  gain: 10, turnMax: 7.5, turnAccel: 60, follow: 0.75,
  errStart: 0.1, errEnd: 0.031, settle: 55, headChance: 0.14, retreatHp: 36,
  strafe: 0.8, hop: 0.22, throwChance: 0.45, sense: 0.8, lapse: 0, burst: 9, craze: 0.42,
};
const SENIOR: Skill = {
  reactMin: 10, reactMax: 17, fov: Math.cos(1.2), hearing: 1.1,
  gain: 15, turnMax: 11, turnAccel: 120, follow: 0.92,
  errStart: 0.06, errEnd: 0.015, settle: 34, headChance: 0.34, retreatHp: 44,
  strafe: 0.95, hop: 0.16, throwChance: 0.6, sense: 1, lapse: 0, burst: 7, craze: 0.26,
};

/** hard — сложность прохождения: на верхней враги злее, и напарник стреляет лучше. */
export const buddySkill = (hard: number): Skill => (hard === 2 ? SENIOR : MIDDLE);
