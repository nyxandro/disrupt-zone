/** Все предметы этажей HR. */
import type { PropSpec } from '../../../../world/props/spec';
import { REAR } from './back';
import { FRONT } from './front';

export const HR_PROP_SPECS: Record<string, PropSpec> = { ...FRONT, ...REAR };
