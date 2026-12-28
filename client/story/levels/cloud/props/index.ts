/** Все предметы облака по ключам из shared/story/levels/cloud/props.ts. */
import type { PropSpec } from '../../../../world/props/spec';
import { FRONT } from './front';
import { ISLE } from './isle';
import { OFFICE } from './office';
import './spill';

export const PROPS: Record<string, PropSpec> = { ...FRONT, ...ISLE, ...OFFICE };
