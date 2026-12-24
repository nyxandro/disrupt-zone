/** Свет ядра: холодный белый софтбокс сверху, чёрная бездна вокруг. Полы светлые, бока чёрные — край виден всегда. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { coreDecor } from './decor';
import { CORE_SUN, coreEnvironment, coreSky } from './sky';

export const LOOK: MapLook = {
  sunDir: CORE_SUN, sun: { color: '#f4f7ff', intensity: 2.5 }, hemi: { sky: '#dfe6f8', ground: '#53586c', intensity: 1.55 },
  background: '#050609', envIntensity: 0.75,
  bake: { sky: new THREE.Color('#dfe6f6').multiplyScalar(0.34), base: new THREE.Color('#dfe4f0'), openSky: 1, min: 0.16, open: 0.3 },
  sky: coreSky, environment: coreEnvironment, air: { shafts: null, dust: '#dfe8ff' }, decor: coreDecor,
  cuts: { x: [-15, 13], z: [56, 34, 8, -28.5, -48, -71, -98] }, liveRange: 48, bakeStep: 1.8, ambience: 'story:core',
};
