import { MEMORY_SPECS } from './memory';
import { OFFICE_SPECS } from './office';
import { OS_SPECS } from './os';
import './spill';
import type { CoreProp } from '../../../../../shared/story/levels/core/props';
import type { PropSpec } from '../../../../world/props/spec';

export const CORE_SPECS: Record<CoreProp, PropSpec> = { ...OS_SPECS, ...MEMORY_SPECS, ...OFFICE_SPECS };
