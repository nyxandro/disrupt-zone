/** Сценарий уровня «Релиз-трейн»: крыши, вагоны, соседний состав и Дедлайн. */
import type { LevelScript } from '../api';
import { Conductor, Freeze } from './train/crew';
import { Deadline } from './train/deadline';
import { FINALE } from './train/finale';
import { ROOFS } from './train/roofs';
import { WAGONS } from './train/wagons';

export const script: LevelScript = {
  // Вагоны узкие и короткие: семи метров в них часто просто нет.
  near: 4,
  sections: [...ROOFS, ...WAGONS, FINALE],
  brains: { 'train:freeze': () => new Freeze(), 'train:conductor': () => new Conductor(), 'train:deadline': () => new Deadline() },
};
