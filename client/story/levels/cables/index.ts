/** Клиентская половина уровня «Кабель-менеджмент». */
import type { LevelClient } from '../../contracts';
import { createLife } from './life';
import { CABLES_LOOK } from './look';
import { CABLES_SPECS } from './props';
import { CABLES_SKINS } from './skins';
import { TRAPS } from './traps';
import { cord } from './cord';
import { WormView } from './worm/view';

export const level: LevelClient = {
  key: 'cables', look: CABLES_LOOK, skins: CABLES_SKINS, props: CABLES_SPECS, sides: { rack: { top: 'cables:plate' }, frost: { top: 'cables:frost' } }, machines: TRAPS, mobs: { 'cables:worm': (s) => new WormView(s), 'cables:cord': cord }, life: createLife, ambience: 'story:cables',
};
