import * as THREE from 'three';
import type { MapLook } from './looks/types';

/** Рассеянный свет улицы: им же освещаются украшения, поэтому он лежит отдельно от описания карты. */
export const DUST_BAKE: MapLook['bake'] = { sky: new THREE.Color('#cfe0ff').multiplyScalar(0.66), base: new THREE.Color('#fff0e0'), openSky: 1, min: 0.26, open: 0.34 };
