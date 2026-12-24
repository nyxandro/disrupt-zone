/** Общие кисти песчаного города поверх кистей офиса. */
import * as THREE from 'three';
import type { G } from './paint';

export * from './paint';

const A = new THREE.Color(), B = new THREE.Color();
/** Смесь двух цветов для холста. */
export const mix = (a: string, b: string, k: number): string => `#${A.set(a).lerp(B.set(b), k).getHexString()}`;

/** Песчаная пыль снизу: предметы стоят в песке, а не висят над ним. */
export function dusty(g: G, w: number, h: number, k = 0.4, from = 0.55): void {
  const l = g.createLinearGradient(0, h * from, 0, h);
  l.addColorStop(0, 'rgba(226,186,120,0)'); l.addColorStop(1, `rgba(226,186,120,${k})`);
  g.fillStyle = l; g.fillRect(0, h * from, w, h * (1 - from));
}
