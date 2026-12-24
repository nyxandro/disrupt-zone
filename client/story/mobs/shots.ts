/** Модели снарядов мобов и боссов. */
import * as THREE from 'three';
import type { MobShot } from '../../../shared/sim/projectile';
import { glow, gSphere } from '../../gfx/kit';

export function buildMobShot(_kind: MobShot): { object: THREE.Object3D; update?(dt: number, t: number): void } {
  return { object: new THREE.Mesh(gSphere(0.15, 10), glow('#ff4fa3', 2)) };
}
