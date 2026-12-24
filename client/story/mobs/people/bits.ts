/** Отлетающие части: кружка, осколки щита, купюры. Косточки той же сетки, живут в мировых координатах, пока моб уходит вперёд. */
import * as THREE from 'three';

export interface Throw { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; spin?: number; /** 0 — камень, 1 — лист бумаги. */ flutter?: number; size?: number; gravity?: number }

const inv = new THREE.Matrix4(), p = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion();
/** Косточка лежит на полу плашмя этой толщиной. */
const REST = 0.03;

export class Bits {
  /** x y z vx vy vz spin life flutter gravity size age */
  private readonly s: Float32Array; private readonly axes: Float32Array; private live = 0;
  constructor(private readonly bones: readonly THREE.Object3D[], private readonly root: THREE.Object3D) {
    this.s = new Float32Array(bones.length * 12); this.axes = new Float32Array(bones.length * 3);
    for (const b of bones) b.scale.setScalar(0.0001);
  }
  get count(): number { return this.bones.length; }
  busy(i: number): boolean { return this.s[i * 12 + 7] > 0; }
  /** Свободная косточка или -1. */
  free(): number { for (let i = 0; i < this.bones.length; i++) if (!this.busy(i)) return i; return -1; }
  /** Отпустить косточку i. Точка и скорость — в мире. */
  launch(i: number, t: Throw): void {
    const s = this.s, o = i * 12;
    s[o] = t.x; s[o + 1] = t.y; s[o + 2] = t.z; s[o + 3] = t.vx; s[o + 4] = t.vy; s[o + 5] = t.vz;
    s[o + 6] = t.spin ?? 6; s[o + 7] = t.life; s[o + 8] = t.flutter ?? 0; s[o + 9] = t.gravity ?? 14; s[o + 10] = t.size ?? 1; s[o + 11] = i * 1.7;
    axis.set(Math.sin(i * 12.9 + t.x), Math.sin(i * 7.3 + t.z) * 0.6, Math.cos(i * 4.1 + t.x)).normalize().toArray(this.axes, i * 3);
    this.live = Math.max(this.live, t.life);
  }
  update(dt: number): void {
    if (this.live <= 0) return;
    this.live -= dt;
    const { s, bones, root } = this;
    root.updateWorldMatrix(true, false); inv.copy(root.matrixWorld).invert();
    const floor = root.matrixWorld.elements[13] + REST;
    for (let i = 0; i < bones.length; i++) {
      const o = i * 12, b = bones[i];
      if (s[o + 7] <= 0) continue;
      s[o + 7] -= dt; s[o + 11] += dt;
      if (s[o + 7] <= 0) { b.scale.setScalar(0.0001); continue; }
      const fl = s[o + 8], drag = Math.exp(-(0.3 + fl * 3) * dt), down = s[o + 1] <= floor + 0.001;
      s[o + 3] *= drag; s[o + 5] *= drag; s[o + 4] = (s[o + 4] - s[o + 9] * (1 - fl * 0.72) * dt) * drag;
      if (!down && fl > 0) { s[o + 3] += Math.sin(s[o + 11] * 5.1) * fl * 5 * dt; s[o + 5] += Math.cos(s[o + 11] * 4.3) * fl * 5 * dt; }
      s[o] += s[o + 3] * dt; s[o + 1] += s[o + 4] * dt; s[o + 2] += s[o + 5] * dt;
      if (s[o + 1] < floor) {
        s[o + 1] = floor;
        if (s[o + 4] < -1.4 && fl < 0.5) { s[o + 4] *= -0.38; s[o + 6] *= 0.7; } else { s[o + 4] = 0; s[o + 6] = 0; }
        s[o + 3] *= 0.55; s[o + 5] *= 0.55;
      }
      b.position.copy(p.set(s[o], s[o + 1], s[o + 2]).applyMatrix4(inv));
      if (s[o + 6] !== 0) b.quaternion.premultiply(q.setFromAxisAngle(axis.fromArray(this.axes, i * 3), s[o + 6] * dt));
      b.scale.setScalar(Math.max(0.0001, s[o + 10] * Math.min(1, s[o + 7] * 3.5)));
    }
  }
}
