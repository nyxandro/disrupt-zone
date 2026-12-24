/** Клиентская половина уровня «Мы вам перезвоним». */
import type { LevelClient } from '../../contracts';
import { general } from './boss/view';
import { hrLife } from './life';
import { HR_LOOK } from './look';
import { HR_MACHINES } from './machines';
import { stamper } from './mobs/stamper';
import { HR_PROP_SPECS } from './props';
import { HR_SIDES, HR_SKINS } from './skins';

export const level: LevelClient = {
  key: 'hr', look: HR_LOOK, skins: HR_SKINS, sides: HR_SIDES, props: HR_PROP_SPECS, machines: HR_MACHINES, mobs: { 'hr:boss': general, 'hr:stamper': stamper }, life: hrLife, ambience: 'story:hr',
};
