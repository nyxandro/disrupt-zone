/** Живое тело червя: хребет ложится на любую дорогу, челюсти, глаза, крышки и антенны двигаются поверх. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { BULK } from '../../../../../shared/story/levels/cables/worm';
import { SPINE } from './forge';
import { wormModel, type WormModel } from './parts';
import { wormSkin, type WormUniforms } from './skin';

/** Дорога: где середина тела на d метрах от носа и куда там смотрит брюхо. Всё в осях корня. */
export interface WormPath { point(d: number, out: V3): V3; belly(d: number, at: V3, out: V3): V3 }

const HEADS = SPINE.length, A: V3 = [0, 0, 0], B: V3 = [0, 0, 0], O: V3 = [0, 0, 0], U: V3 = [0, 0, 0];
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
interface Limb { bone: THREE.Bone; rest: THREE.Quaternion }

export class WormBody {
  readonly root = new THREE.Group();
  readonly mesh: THREE.SkinnedMesh;
  readonly u: WormUniforms;
  readonly spine: readonly THREE.Bone[];
  private readonly model: WormModel = wormModel();
  private readonly bones: THREE.Bone[];
  private readonly limbs = new Map<string, Limb>();
  private readonly paint = wormSkin();

  constructor() {
    const { geometry, bones } = this.model;
    this.u = this.paint.u;
    this.mesh = new THREE.SkinnedMesh(geometry, this.paint.m); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.name = 'cables-worm';
    this.bones = bones.map(() => new THREE.Bone());
    bones.forEach((b, i) => {
      const o = this.bones[i];
      if (b.up < 0) { o.matrixAutoUpdate = false; o.matrix.copy(b.at); this.mesh.add(o); return; }
      M.copy(bones[b.up].at).invert().multiply(b.at).decompose(o.position, o.quaternion, o.scale); this.bones[b.up].add(o); this.limbs.set(b.name, { bone: o, rest: o.quaternion.clone() });
    });
    this.spine = this.bones.slice(0, HEADS);
    this.mesh.bind(new THREE.Skeleton(this.bones, bones.map((b) => b.at.clone().invert())), new THREE.Matrix4());
    this.root.add(this.mesh);
  }

  /** Уложить хребет во весь рост (BULK). swell — насколько раздувается каждое звено; until — звенья дальше не трогать (их уже оторвало). */
  lay(path: WormPath, swell: (i: number, d: number) => number, until = HEADS): void {
    for (let i = 0; i < Math.min(until, HEADS); i++) {
      const d = SPINE[i], k = swell(i, d); path.point(d, O); path.point(d - 0.8, A); path.point(d + 0.8, B); path.belly(d, O, U);
      Z.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); Y.set(-U[0], -U[1], -U[2]); X.crossVectors(Y, Z);
      if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
      const b = this.spine[i]; b.matrix.makeBasis(X.multiplyScalar(k * BULK), Y.multiplyScalar(k * BULK), Z.multiplyScalar(BULK)).setPosition(O[0], O[1], O[2]); b.matrixWorldNeedsUpdate = true;
    }
  }
  limb(name: string): THREE.Bone { const l = this.limbs.get(name); if (!l) throw new Error(`WORM_LIMB_UNKNOWN: у червя нет детали «${name}»`); return l.bone; }
  /** Повернуть подвижную деталь от её покоя. */
  turn(name: string, x: number, y: number, z: number): void { const l = this.limbs.get(name)!; E.set(x, y, z); l.bone.quaternion.copy(l.rest).multiply(Q.setFromEuler(E)); }
  /** Где деталь или звено в мире; общая переменная, читать сразу. */
  where(o: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Vector3 { o.updateWorldMatrix(true, false); return P.set(x, y, z).applyMatrix4(o.matrixWorld); }
  dispose(): void { this.mesh.skeleton.dispose(); this.paint.m.dispose(); }
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3();
export const JAWS = 5, EYES = 5;
