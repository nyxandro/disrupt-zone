/** Сценарий уровня «Раунд инвестиций»: парадный зал, питч, рулетка, хранилище, биржевая яма. */
import type { LevelScript } from '../api';
import { Bull } from './vc/bull';
import { entrance } from './vc/entrance';
import { Bandit, Shark } from './vc/folk';
import { pit } from './vc/pit';
import { pitch } from './vc/pitch';
import { vault } from './vc/vault';
import { wheel } from './vc/wheel';

export const script: LevelScript = {
  sections: [entrance, pitch, wheel, vault, pit],
  brains: { 'vc:shark': () => new Shark(), 'vc:bandit': () => new Bandit(), 'vc:bull': () => new Bull() },
};
