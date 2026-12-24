/** Свет «Релиз-трейна»: холодная луна спереди, синий рассеянный снег, а тепло — только от фонарей и окон. */
import * as THREE from 'three';
import type { MapLook } from '../../../world/looks/types';
import { createTrainSky, MOON, trainEnvironment } from './sky';

export const LOOK: MapLook = {
  sunDir: MOON, sun: { color: '#dde6ff', intensity: 2.0 },
  hemi: { sky: '#ccd4f6', ground: '#a48bb4', intensity: 1.8 },
  background: '#0b1034', envIntensity: 0.7,
  bake: { sky: new THREE.Color('#a9b4ea'), base: new THREE.Color('#d6d6e6'), openSky: 0.5, min: 0.2, open: 0.3 },
  sky: createTrainSky, environment: trainEnvironment,
  air: { shafts: null, dust: null },
  cuts: { x: [6.5], z: [-62, -34, -5, 42, 74] },
  liveRange: 46, bakeStep: 1.2, ambience: 'story:train',
};
