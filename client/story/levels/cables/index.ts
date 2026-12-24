/** Клиентская половина уровня «Кабель-менеджмент». */
import type { LevelClient } from '../../contracts';
import { CABLES_LOOK } from './look';
import { CABLES_SKINS } from './skins';
import { TRAPS } from './traps';

export const level: LevelClient = {
  key: 'cables', look: CABLES_LOOK, skins: CABLES_SKINS, sides: { rack: { top: 'cables:plate' }, frost: { top: 'cables:frost' } }, machines: TRAPS, ambience: 'story:cables',
};
