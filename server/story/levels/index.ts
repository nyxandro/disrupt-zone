import type { LevelKey } from '../../../shared/maps/types';
import type { LevelScript } from '../api';
import { script as cables } from './cables';
import { script as cloud } from './cloud';
import { script as core } from './core';
import { script as hr } from './hr';
import { script as slop } from './slop';
import { script as train } from './train';
import { script as vc } from './vc';

export const SCRIPTS: Record<LevelKey, LevelScript> = { hr, cables, slop, train, vc, cloud, core };
