/**
 * «Dark Factory»: смена без людей, поэтому свет только сверху из зенитных фонарей да неон.
 * Темнота живёт в запечённом свете стен и вещей, а рассеянный свет, которым освещены герои, сильнее:
 * герой всегда светлее фона, в каком бы углу ни стоял.
 */
import * as THREE from 'three';
import { factoryDecor } from '../factoryDecor';
import { FACTORY_SUN, createFactorySky, factoryEnvironment } from '../factorySky';
import type { MapLook } from './types';

export const FACTORY_LOOK: MapLook = {
  sunDir: FACTORY_SUN,
  sun: { color: '#bcd8ff', intensity: 3.6 },
  hemi: { sky: '#e4ecfb', ground: '#a4a4c4', intensity: 2.1 },
  background: '#1f2f7c',
  envIntensity: 0.55,
  bake: { sky: new THREE.Color('#a4d2ff').multiplyScalar(2), base: new THREE.Color('#c2d2ec'), openSky: 0.3, min: 0.16, open: 0.27 },
  sky: createFactorySky,
  environment: factoryEnvironment,
  air: { shafts: null, dust: '#a8dcff' },
  cuts: { x: [-28, 0, 28], z: [-14, 14] },
  decor: factoryDecor,
  liveRange: 44, bakeStep: 1.3,
  ambience: 'factory',
};
