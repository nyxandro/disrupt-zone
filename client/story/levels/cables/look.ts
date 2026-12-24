/** Характер шахты: чернота и туман вокруг, но сами площадки, герои и мобы освещены ярко. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { cablesDecor } from './decor';
import { cablesEnvironment, cablesSky, CABLES_SUN } from './shaft';

export const CABLES_LOOK: MapLook = {
  sunDir: CABLES_SUN,
  sun: { color: '#a8dcff', intensity: 2 },
  hemi: { sky: '#b4d4ff', ground: '#c04ab8', intensity: 1.3 },
  background: '#0a1030',
  envIntensity: 0.62,
  bake: { sky: new THREE.Color('#7fa8ff').multiplyScalar(1.1), base: new THREE.Color('#b9c6f2'), openSky: 0.24, min: 0.17, open: 0.24 },
  sky: cablesSky,
  environment: cablesEnvironment,
  air: { shafts: null, dust: '#8fe9ff' },
  cuts: { x: [-74, -30, 8, 48], z: [6] },
  decor: cablesDecor,
  liveRange: 46, bakeStep: 1.6,
  ambience: 'story:cables',
};
