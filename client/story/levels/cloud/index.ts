/** Клиентская половина «Счёта за облако»: свет, покрытия, предметы, мобы, механизмы и живое небо. */
import type { LevelClient } from '../../contracts';
import { FOLK } from './folk';
import { GEAR } from './gear';
import { createLife } from './life';
import { LOOK } from './look';
import { PROPS } from './props';
import { SIDES, SKINS } from './skins';
import { WhaleView } from './whale/view';

export const level: LevelClient = {
  key: 'cloud', look: LOOK, skins: SKINS, sides: SIDES, props: PROPS,
  mobs: { ...FOLK, 'cloud:bill': (s) => new WhaleView(s) },
  machines: GEAR, life: createLife, ambience: 'story:cloud',
};
