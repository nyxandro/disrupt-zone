/** Сценарий уровня «Кабель-менеджмент». */
import type { LevelScript } from '../api';
import { boss } from './cables/boss';
import { canyon } from './cables/canyon';
import { cold } from './cables/cold';
import { Cord } from './cables/cord';
import { descent } from './cables/descent';
import { fans } from './cables/fans';
import { Worm } from './cables/worm';

export const script: LevelScript = {
  sections: [descent, canyon, fans, cold, boss],
  brains: { 'cables:cord': () => new Cord(), 'cables:worm': () => new Worm() },
};
