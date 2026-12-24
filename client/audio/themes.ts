/** Чем звучит каждый уровень прохождения. */
import type { LevelKey } from '../../shared/maps/types';
import type { Score } from './score';
import { cloud, core, vc } from './themes-high';
import { cables, hr, slop, train } from './themes-low';

export const THEMES: Record<LevelKey, Score> = { hr, cables, slop, train, vc, cloud, core };
