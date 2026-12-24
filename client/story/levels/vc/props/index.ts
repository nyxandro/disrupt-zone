/** Все предметы казино-банка. */
import type { PropSpec } from '../../../../world/props/spec';
import { HALL_SPECS } from './hall';
import { STAGE_SPECS } from './stage';
import { VAULT_SPECS } from './vault';

export const VC_SPECS: Record<string, PropSpec> = { ...HALL_SPECS, ...STAGE_SPECS, ...VAULT_SPECS };
