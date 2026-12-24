import type { TeamId } from '../../../shared/config';
import type { HeroId } from '../../../shared/heroes';
import type { HeroPlan } from '../model/body';
import { ilon } from './ilon';
import { altush } from './altush';
import { valera } from './valera';
import { palych } from './palych';
import { snezhana } from './snezhana';
import { zhpt } from './zhpt';
import { klod } from './klod';
import { dipsik } from './dipsik';

export type MakePlan = (hero: HeroId, team: TeamId) => HeroPlan;
export const HERO_PLANS: Record<HeroId, MakePlan> = { 0: ilon, 1: altush, 2: valera, 3: palych, 4: snezhana, 5: zhpt, 6: klod, 7: dipsik };
