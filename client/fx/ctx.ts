import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import type { Blasts } from './blasts';
import type { Rubble } from '../contracts';
import type { Craters } from './craters';
import type { Decals } from './decals';
import type { Flights } from './flights';
import type { FlashLights } from './lights';
import type { Particles } from './particles';
import type { Streams } from './streams';

/** Всё, из чего собираются эффекты. */
export interface Ctx {
  p: Particles; decals: Decals; streams: Streams; blasts: Blasts; lights: FlashLights; flights: Flights; world: World;
  craters: Craters;
  /** Настоящие куски стены и грохот: летят только от сильных ударов. */
  rubble(r: Rubble): void;
  /** Доля частиц по качеству графики. */
  amount: number;
  cam: THREE.Vector3;
}

export const R = (k = 1) => (Math.random() * 2 - 1) * k;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Количество с учётом качества; дробная часть превращается в вероятность. */
export const many = (c: Ctx, n: number) => Math.floor(n * c.amount + Math.random());

/** Запомнить пол под точкой: на нём будут прыгать частицы следующего выброса. */
export function ground(c: Ctx, x: number, y: number, z: number): number {
  const h = c.world.ray(x, y, z, 0, -1, 0, 12);
  c.p.floor = h ? y - h.t + 0.02 : -1e6;
  return c.p.floor;
}

/** Случайное направление в полусфере вокруг нормали; результат в общей переменной — читать сразу. */
export const D = new THREE.Vector3();
export function hemi(nx: number, ny: number, nz: number, along: number, side: number): THREE.Vector3 {
  return D.set(R(), R(), R()).normalize().multiplyScalar(side).addScaledVector(V.set(nx, ny, nz), along);
}
const V = new THREE.Vector3();
export const WHITE = new THREE.Color('#ffffff');
