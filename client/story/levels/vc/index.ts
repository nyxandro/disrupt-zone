/** Клиентская половина уровня «Раунд инвестиций». */
import type { LevelClient } from '../../contracts';
import { BullView } from './bull/view';
import { vcLife } from './life';
import { VC_LOOK } from './look';
import { VC_MACHINES } from './machines';
import { banditView } from './mobs/bandit';
import { sharkView } from './mobs/shark';
import { VC_SPECS } from './props';
import './props/spill';
import { VC_SIDES, VC_SKINS } from './skins';

export const level: LevelClient = { key: 'vc', look: VC_LOOK, skins: VC_SKINS, sides: VC_SIDES, props: VC_SPECS, mobs: { 'vc:shark': sharkView, 'vc:bandit': banditView, 'vc:bull': (s) => new BullView(s) }, machines: VC_MACHINES, life: vcLife, ambience: 'story:vc' };
