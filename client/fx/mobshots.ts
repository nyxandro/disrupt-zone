/** Хвосты и вспышки снарядов, которыми стреляют мобы и боссы. */
import type * as THREE from 'three';
import type { MobShot } from '../../shared/sim/projectile';
import type { Ctx } from './ctx';
import { S } from './styles';

export function mobBlast(c: Ctx, _kind: MobShot, x: number, y: number, z: number): void {
  c.p.emit(S.glow, x, y, z, 0, 0, 0, 1.2, 0.6);
}
export function mobTrail(c: Ctx, _kind: MobShot, v: THREE.Vector3, _dt: number): void {
  c.p.emit(S.glow, v.x, v.y, v.z, 0, 0, 0, 0.4, 0.35);
}
