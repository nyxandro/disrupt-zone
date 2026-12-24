/** Клиентская половина «Ctrl+Z»: свет, покрытия, предметы, стража, свои механизмы, директор и живая бездна. */
import type { LevelClient } from '../../contracts';
import { DirectorView } from './boss/view';
import { coreLife } from './life';
import { LOOK } from './look';
import { CORE_MACHINES } from './machines';
import { CORE_VIEWS } from './mobs/guards';
import { CORE_SPECS } from './props';
import { CORE_SIDES, CORE_SKINS } from './skins';

export const level: LevelClient = {
  key: 'core', look: LOOK, skins: CORE_SKINS, sides: CORE_SIDES, props: CORE_SPECS, machines: CORE_MACHINES, life: coreLife,
  mobs: { ...CORE_VIEWS, 'core:director': (s) => new DirectorView(s) }, ambience: 'story:core',
};
