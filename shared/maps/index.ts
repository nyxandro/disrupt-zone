import type { MapDef } from './types';
import { DUST } from './dust';
import { FACTORY } from './factory';
import { OFFICE } from './office';

/** Порядок — как в выборе карты. */
export const MAPS: Record<string, MapDef> = { [OFFICE.id]: OFFICE, [FACTORY.id]: FACTORY, [DUST.id]: DUST };

export function getMap(id: string): MapDef {
  if (!Object.hasOwn(MAPS, id)) throw new Error(`MAP_UNKNOWN: карты «${id}» нет, есть: ${Object.keys(MAPS).join(', ')}`);
  return MAPS[id];
}
