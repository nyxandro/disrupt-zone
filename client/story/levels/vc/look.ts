/** Свет казино: тёплый ливень от люстр сверху, изумруд и бордо в тенях. Окон на улицу нет: вместо солнца — свод из ламп. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { vcDecor } from './decor';
import { VC_SUN, vcEnvironment, vcSky } from './sky';

export const VC_LOOK: MapLook = {
  sunDir: VC_SUN,
  sun: { color: '#ffe0ae', intensity: 2.3 },
  hemi: { sky: '#ffe8cc', ground: '#b0647a', intensity: 1.7 },
  background: '#1a0c14',
  envIntensity: 0.75,
  bake: { sky: new THREE.Color('#ffd6a0').multiplyScalar(0.62), base: new THREE.Color('#ffe2cc'), openSky: 0.6, min: 0.2, open: 0.34 },
  sky: vcSky,
  environment: vcEnvironment,
  air: { shafts: null, dust: '#ffd98a' },
  cuts: { x: [-26, 36], z: [4, 8] },
  decor: vcDecor,
  liveRange: 42, bakeStep: 2,
  ambience: 'story:vc',
};
