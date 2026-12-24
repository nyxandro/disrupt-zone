/** Предметы арены «de_bug2»: песчаный городок, где стартап развернул дата-центр. */
import type { DustPropKind } from '../../../shared/propsets/dust';
import { DUST_BAZAAR } from './dustBazaar';
import { DUST_CRATES } from './dustCrates';
import { DUST_LIFE } from './dustLife';
import { DUST_TECH } from './dustTech';
import { DUST_WALLS } from './dustWalls';
import type { PropSpec } from './spec';

export const DUST: Record<DustPropKind, PropSpec> = { ...DUST_CRATES, ...DUST_TECH, ...DUST_BAZAAR, ...DUST_LIFE, ...DUST_WALLS };
