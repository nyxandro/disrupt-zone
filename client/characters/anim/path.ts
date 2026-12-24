/** Путь ладони по точкам в разных системах: карман, магазин, голова. Между точками — дуга, а не прямая. */
import * as THREE from 'three';
import { point, type Ctx, type Space } from './ctx';
import { sat } from './keys';

/** время, система, x, y, z, выгиб дуги вверх на пути СЮДА. */
export type Key = readonly [number, Space, number, number, number, number?];
const a = new THREE.Vector3(), b = new THREE.Vector3();

export function follow(c: Ctx, side: 0 | 1, keys: readonly Key[], t: number, w: number): void {
  if (w <= 0) return;
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const k0 = keys[i], k1 = keys[i + 1], k = sat((t - k0[0]) / (k1[0] - k0[0])), e = k * k * (3 - 2 * k);
  // Бок и живот у героев разные: точки у пояса отмеряются от тела.
  place(c, k0, side, a); place(c, k1, side, b);
  a.lerp(b, e); a.y += (k1[5] ?? 0) * Math.sin(k * Math.PI);
  c.sk.goals[side].mix(a, w);
}
function place(c: Ctx, k: Key, side: 0 | 1, out: THREE.Vector3): void {
  const s = side === 0 ? -1 : 1;
  if (k[1] === 'hips') point(c, 'hips', s * (c.m.waist + k[2]), k[3], k[4], out); else point(c, k[1], k[2], k[3], k[4], out);
}
