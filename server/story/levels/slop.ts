/** Сценарий уровня «Лес галлюцинаций»: отрезки лежат рядом, в папке slop. */
import type { LevelScript } from '../api';
import { edge } from './slop/edge';
import { HandBrain } from './slop/hand';
import { houses } from './slop/houses';
import { Bun, Cat, Shrimp } from './slop/mobs';
import { palm } from './slop/palm';
import { lift, river } from './slop/river';
import { temple } from './slop/temple';

export const script: LevelScript = {
  sections: [edge, houses, river, lift, temple, palm],
  brains: { 'slop:cat': () => new Cat(), 'slop:bun': () => new Bun(), 'slop:shrimp': () => new Shrimp(), 'slop:hand': () => new HandBrain() },
};
