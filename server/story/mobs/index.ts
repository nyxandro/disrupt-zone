/** Мозги общих мобов прохождения по ключу. */
import type { MobBrain } from '../api';

export const COMMON_BRAINS: Record<string, () => MobBrain> = {};
