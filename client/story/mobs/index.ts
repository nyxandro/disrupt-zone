/** Модели общих мобов прохождения по ключу. */
import type { BuildMob } from '../contracts';
import { PEOPLE } from './people';
import { TECH } from './tech';

export const COMMON_VIEWS: Record<string, BuildMob> = { ...PEOPLE, ...TECH };
