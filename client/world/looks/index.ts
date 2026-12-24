import { DUST_LOOK } from './dust';
import { FACTORY_LOOK } from './factory';
import { OFFICE_LOOK } from './office';
import type { MapLook } from './types';

const LOOKS: Record<string, MapLook> = { office: OFFICE_LOOK, factory: FACTORY_LOOK, dust: DUST_LOOK };

export function lookOf(mapId: string): MapLook {
  if (!Object.hasOwn(LOOKS, mapId)) throw new Error(`MAP_LOOK_UNKNOWN: для карты «${mapId}» не описаны свет и небо, есть: ${Object.keys(LOOKS).join(', ')}`);
  return LOOKS[mapId];
}
