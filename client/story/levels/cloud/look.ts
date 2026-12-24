/** Свет «Счёта за облако»: низкое золотое солнце, лавандовые тени, отражённый от облаков тёплый свет снизу. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { SUN } from './air';
import { cloudDecor } from './isles';
import { cloudEnvironment, createCloudSky } from './sky';

export const LOOK: MapLook = {
  sunDir: SUN, sun: { color: '#ffcf94', intensity: 3.1 },
  hemi: { sky: '#cdd2ff', ground: '#ffb99c', intensity: 1.35 },
  background: '#c77d86', envIntensity: 0.6,
  bake: { sky: new THREE.Color('#ffeee6').multiplyScalar(0.62), base: new THREE.Color('#ece0ff'), openSky: 0.95, min: 0.24, open: 0.34 },
  sky: createCloudSky, environment: cloudEnvironment,
  air: { shafts: null, dust: '#ffe2b8' },
  decor: cloudDecor, cuts: { x: [], z: [-84, -50, -3, 46] },
  liveRange: 46, bakeStep: 1.6, ambience: 'story:cloud',
};
