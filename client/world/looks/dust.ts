/** Песчаный город в полдень: высокое тёплое солнце, голубое небо в тени, тёплый отсвет от земли. */
import { dustDecor } from '../dustDecor';
import { DUST_BAKE } from '../dustLight';
import { DUST_SUN, dustEnvironment, dustSky } from '../dustSky';
import type { MapLook } from './types';

export const DUST_LOOK: MapLook = {
  sunDir: DUST_SUN,
  sun: { color: '#ffeccd', intensity: 4.6 },
  hemi: { sky: '#93bcff', ground: '#c6ad9c', intensity: 1.35 },
  background: '#8fc4ec',
  envIntensity: 0.55,
  bake: DUST_BAKE,
  sky: dustSky,
  environment: dustEnvironment,
  air: { shafts: null, dust: '#ffdf9e' },
  cuts: { x: [-17.4, 10], z: [-15.5, 8] },
  decor: dustDecor,
  liveRange: 36, bakeStep: 1.0,
  ambience: 'dust',
};
