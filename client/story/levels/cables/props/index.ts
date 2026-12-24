/** Предметы шахты: как выглядят. Габариты и места — shared/story/levels/cables/props.ts. */
import type { PropSpec } from '../../../../world/props/spec';
import { COLD } from './cold';
import { OLD } from './old';
import { WIRES } from './wires';

export const CABLES_SPECS: Record<string, PropSpec> = { ...OLD, ...WIRES, ...COLD };
