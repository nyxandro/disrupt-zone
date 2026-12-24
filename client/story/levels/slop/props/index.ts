import type { PropSpec } from '../../../../world/props/spec';
import type { SlopProp } from '../../../../../shared/story/levels/slop/props';
import { PLANTS } from './plants';
import { RUINS } from './ruins';
import { THINGS } from './things';
import { TREES } from './trees';

export const SLOP_SPECS: Record<SlopProp, PropSpec> = { ...TREES, ...PLANTS, ...THINGS, ...RUINS } as Record<SlopProp, PropSpec>;
