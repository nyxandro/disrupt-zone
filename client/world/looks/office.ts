/** Офис на закате: тёплое низкое солнце сквозь окна, прохладный отражённый свет. */
import * as THREE from 'three';
import { officeDecor } from '../officeDecor';
import { SUN_DIR, createSky, environmentMap } from '../sky';
import type { MapLook } from './types';

export const OFFICE_LOOK: MapLook = {
  sunDir: SUN_DIR,
  sun: { color: '#ffac66', intensity: 7.5 },
  hemi: { sky: '#f1ebff', ground: '#e9d8d6', intensity: 0.95 },
  background: '#b0569f',
  envIntensity: 0.62,
  bake: { sky: new THREE.Color('#ffc48a').multiplyScalar(1.7), base: new THREE.Color('#f4f1ff'), openSky: 0.4, min: 0.28, open: 0.5 },
  sky: createSky,
  environment: environmentMap,
  air: { shafts: '#ffb060', dust: '#ffe9c8' },
  cuts: { x: [-14, 14], z: [-10, 10] },
  decor: officeDecor,
  liveRange: 26, bakeStep: 0.8,
  ambience: 'office',
};
