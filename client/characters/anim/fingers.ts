/** Вытянутые пальцы: кисть у моделей всегда сжата, а показать пальцем, сделать «L» на лбу и погладить лошадь надо. */
import * as THREE from 'three';
import type { HeroRig } from '../../contracts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gCapsule, mat, mesh } from '../../gfx/kit';

/** Четыре пальца раскрытой ладони, чуть согнуты к ладони: [вдоль ряда, вниз, длина]. */
const ROW = [[-0.052, -0.178, 0.1], [-0.018, -0.188, 0.115], [0.016, -0.184, 0.11], [0.049, -0.17, 0.085]] as const;
const flats = new Map<number, THREE.BufferGeometry>();
function flat(s: number): THREE.BufferGeometry {
  let g = flats.get(s);
  if (!g) { g = mergeGeometries(ROW.map(([z, y, l]) => gCapsule(0.021, l).clone().rotateZ(-0.24 * s).translate(s * 0.014, y, z))); flats.set(s, g); }
  return g;
}

export class Fingers {
  private readonly index: THREE.Mesh[] = [];
  private readonly thumb: THREE.Mesh[] = [];
  private readonly open: THREE.Mesh[] = [];
  constructor(rig: HeroRig, color: string) {
    const m = mat(color, { rough: 0.45 });
    for (const [i, k] of (['handL', 'handR'] as const).entries()) {
      const s = i === 0 ? -1 : 1, a = mesh(gCapsule(0.024, 0.13), m, s * 0.02, -0.185, -0.045), b = mesh(gCapsule(0.024, 0.085), m, -s * 0.012, -0.095, -0.1, Math.PI / 2);
      const o = mesh(flat(s), m);
      a.visible = b.visible = o.visible = false; a.receiveShadow = b.receiveShadow = o.receiveShadow = false;
      rig.joints[k].add(a, b, o); this.index.push(a); this.thumb.push(b); this.open.push(o);
    }
  }
  show(point: readonly number[], thumb: readonly number[], open: readonly number[]): void {
    for (let i = 0; i < 2; i++) { put(this.index[i], point[i]); put(this.thumb[i], thumb[i]); put(this.open[i], open[i]); }
  }
  hide(): void { for (const m of [...this.index, ...this.thumb, ...this.open]) m.visible = false; }
}
function put(m: THREE.Mesh, k: number): void {
  const on = k > 0.03;
  if (m.visible !== on) m.visible = on;
  if (on) m.scale.set(0.5 + 0.5 * k, k, 0.5 + 0.5 * k);
}
