/** Свет этажей HR: ровный тёплый верх, розовый и мятный неон по поясу, за окнами лиловая ночь. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { hrDecor } from './decor';
import { HR_SUN, hrEnvironment, hrSky } from './sky';

export const HR_LOOK: MapLook = {
  sunDir: HR_SUN,
  sun: { color: '#ffe9dc', intensity: 1.5 },
  hemi: { sky: '#fff4ec', ground: '#e8cfc4', intensity: 1.3 },
  background: '#3a2468',
  envIntensity: 0.5,
  bake: { sky: new THREE.Color('#b89ae8').multiplyScalar(0.9), base: new THREE.Color('#ffe6e6'), openSky: 0.25, min: 0.17, open: 0.34 },
  sky: hrSky,
  environment: hrEnvironment,
  air: { shafts: null, dust: '#ffe0ec' },
  cuts: { x: [-31, 12], z: [-16, 7] },
  decor: hrDecor,
  liveRange: 40, bakeStep: 2,
  ambience: 'story:hr',
};
