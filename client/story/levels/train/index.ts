/** Клиентская половина «Релиз-трейна»: свет, покрытия, предметы, мобы, механизмы и летящий мимо мир. */
import type { LevelClient } from '../../contracts';
import { DeadlineView } from './deadline/view';
import { FOLK } from './folk';
import { GEAR } from './gear';
import { createLife } from './life';
import { LOOK } from './look';
import { PROPS } from './props';
import './props/spill';
import { SIDES, SKINS } from './skins';

export const level: LevelClient = {
  key: 'train', look: LOOK, skins: SKINS, sides: SIDES, props: PROPS,
  mobs: { ...FOLK, 'train:deadline': (s) => new DeadlineView(s) },
  machines: GEAR, life: createLife, ambience: 'story:train',
};
