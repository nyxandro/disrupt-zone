import type { LevelClient } from '../../contracts';
import { FACTORY_LOOK } from '../../../world/looks/factory';

export const level: LevelClient = { key: 'cables', look: { ...FACTORY_LOOK, decor: undefined, cuts: { x: [], z: [] } } };
