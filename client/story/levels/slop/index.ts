/** Клиентская половина «Леса галлюцинаций»: свет, покрытия, предметы, мобы, свои механизмы и живые декорации. */
import * as THREE from 'three';
import type { LevelClient } from '../../contracts';
import { handView } from './boss/view';
import { slopDecor } from './decor';
import { slopLife } from './life';
import { SLOP_MACHINES } from './machines';
import { bunView, catView } from './mobs/cat';
import { shrimpView } from './mobs/shrimp';
import { SLOP_SPECS } from './props';
import { SLOP_SIDES, SLOP_SKINS } from './skins';
import { SLOP_SUN, slopEnvironment, slopSky } from './sky';

export const level: LevelClient = {
  key: 'slop',
  look: {
    sunDir: SLOP_SUN, sun: { color: '#fff0d2', intensity: 3.6 }, hemi: { sky: '#c8e4ff', ground: '#e07ab0', intensity: 1.5 },
    background: '#e0608a', envIntensity: 0.6,
    bake: { sky: new THREE.Color('#ffe2f2').multiplyScalar(0.62), base: new THREE.Color('#ffe0ea'), openSky: 1, min: 0.18, open: 0.34 },
    sky: slopSky, environment: slopEnvironment, air: { shafts: null, dust: '#ffd8a0' },
    decor: slopDecor, cuts: { x: [-6], z: [44, 6, -27, -48, -74] }, liveRange: 34, bakeStep: 1.6, ambience: 'story:slop',
  },
  skins: SLOP_SKINS, sides: SLOP_SIDES, props: SLOP_SPECS, machines: SLOP_MACHINES, life: slopLife,
  mobs: { 'slop:cat': catView, 'slop:bun': bunView, 'slop:shrimp': shrimpView, 'slop:hand': handView },
  ambience: 'story:slop',
};
