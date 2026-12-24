import type { MapDef } from './types';
import { DUST } from './dust';
import { FACTORY } from './factory';
import { OFFICE } from './office';
import { storyMaps } from '../story';

/** Порядок — как в выборе карты. */
export const MAPS: Record<string, MapDef> = { [OFFICE.id]: OFFICE, [FACTORY.id]: FACTORY, [DUST.id]: DUST };

/** Карта дедматча или уровня прохождения. */
export function getMap(id: string): MapDef {
  if (Object.hasOwn(storyMaps, id)) return storyMaps[id];
  if (!Object.hasOwn(MAPS, id)) throw new Error(`MAP_UNKNOWN: карты «${id}» нет, есть: ${Object.keys(MAPS).join(', ')}`);
  return MAPS[id];
}
