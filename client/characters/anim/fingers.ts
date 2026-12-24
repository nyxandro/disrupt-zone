/** Вытянутые пальцы: кисть у моделей всегда сжата, а показать пальцем и сделать «L» на лбу надо. */
import * as THREE from 'three';
import type { HeroRig } from '../../contracts';
import { gCapsule, mat, mesh } from '../../gfx/kit';

export class Fingers {
  private readonly index: THREE.Mesh[] = [];
  private readonly thumb: THREE.Mesh[] = [];
  constructor(rig: HeroRig, color: string) {
    const m = mat(color, { rough: 0.45 });
    for (const [i, k] of (['handL', 'handR'] as const).entries()) {
      const s = i === 0 ? -1 : 1, a = mesh(gCapsule(0.024, 0.13), m, s * 0.02, -0.185, -0.045), b = mesh(gCapsule(0.024, 0.085), m, -s * 0.012, -0.095, -0.1, Math.PI / 2);
      a.visible = b.visible = false; a.receiveShadow = b.receiveShadow = false;
      rig.joints[k].add(a, b); this.index.push(a); this.thumb.push(b);
    }
  }
  show(point: readonly number[], thumb: readonly number[]): void {
    for (let i = 0; i < 2; i++) { put(this.index[i], point[i]); put(this.thumb[i], thumb[i]); }
  }
  hide(): void { for (const m of [...this.index, ...this.thumb]) m.visible = false; }
}
function put(m: THREE.Mesh, k: number): void {
  const on = k > 0.03;
  if (m.visible !== on) m.visible = on;
  if (on) m.scale.set(0.5 + 0.5 * k, k, 0.5 + 0.5 * k);
}
