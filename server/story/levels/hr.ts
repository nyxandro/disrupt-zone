/** Сценарий уровня «Мы вам перезвоним»: пять отрезков; первые два — в hr/start.ts, следующие — в hr/climb.ts, бой с боссом — в hr/final.ts. */
import type { LevelScript } from '../api';
import { BossBrain } from './hr/boss';
import { atrium, conveyor } from './hr/climb';
import { office } from './hr/final';
import { lobby, waiting } from './hr/start';
import { Stamper } from './hr/stamper';

export const script: LevelScript = {
  sections: [lobby, waiting, conveyor, atrium, office],
  brains: { 'hr:boss': () => new BossBrain(), 'hr:stamper': () => new Stamper() },
};
