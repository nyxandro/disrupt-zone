/** Уровни прохождения по порядку. */
import type { LevelKey, MapDef } from '../maps/types';
import { registerProps } from '../props';
import { COMMON_MOBS } from './common';
import { registerMobs } from './mobs';
import type { StoryLevel } from './types';
import { CABLES } from './levels/cables';
import { CLOUD } from './levels/cloud';
import { CORE } from './levels/core';
import { HR } from './levels/hr';
import { SLOP } from './levels/slop';
import { TRAIN } from './levels/train';
import { VC } from './levels/vc';

export const LEVELS: readonly StoryLevel[] = [HR, CABLES, SLOP, TRAIN, VC, CLOUD, CORE];

registerMobs(COMMON_MOBS);
for (const l of LEVELS) {
  if (l.props) registerProps(l.key, l.props);
  if (l.mobs) registerMobs(l.mobs);
}

export const HARDNESS = [
  { v: 0, text: 'Стажёр', note: 'Испытательный срок: враги бьют вполсилы.' },
  { v: 1, text: 'Мидл', note: 'Обычный рабочий день.' },
  { v: 2, text: 'Сеньор', note: 'Переработки без оплаты: больно и много.' },
] as const;

export function levelOf(key: string): StoryLevel {
  const l = LEVELS.find((x) => x.key === key);
  if (!l) throw new Error(`LEVEL_UNKNOWN: уровня «${key}» нет, есть: ${LEVELS.map((x) => x.key).join(', ')}`);
  return l;
}
export const nextLevel = (key: LevelKey): StoryLevel | null => LEVELS[LEVELS.findIndex((l) => l.key === key) + 1] ?? null;
/** Карта уровня по id: id карты прохождения — «story-<ключ>». */
export const storyMaps: Record<string, MapDef> = Object.fromEntries(LEVELS.map((l) => [l.map.id, l.map]));
