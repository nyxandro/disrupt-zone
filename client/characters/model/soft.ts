/**
 * Мягкие сгибы. Между двумя жёсткими костями вставлены косточки-посредники: половина сгиба в локте, предплечье без
 * скрутки, трети бедра. Их нет в сцене — матрицы считаются из суставов в последний миг перед отрисовкой, поэтому
 * одинаково верны и в анимации, и когда телом владеет физика падения.
 */
import * as THREE from 'three';
import type { Bones } from './body';
import type { BoneDef, HelperDef } from './sculpt';

const local = new THREE.Matrix4(), swing = new THREE.Quaternion(), twist = new THREE.Quaternion(), q = new THREE.Quaternion(), size = new THREE.Vector3(), ID = new THREE.Quaternion();

/** Доля поворота вокруг длинной оси кости отдельно от сгиба: иначе предплечье выжимается, как тряпка. */
function split(r: THREE.Quaternion): void {
  const l = Math.hypot(r.y, r.w);
  if (l < 1e-5) twist.identity(); else twist.set(0, r.y / l, 0, r.w / l);
  if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
  swing.copy(r).multiply(q.copy(twist).invert());
}

export class SoftSkeleton extends THREE.Skeleton {
  private readonly parts: { node: THREE.Bone; joint: THREE.Object3D; parent: THREE.Object3D; def: HelperDef; turn: THREE.Quaternion }[];
  constructor(list: THREE.Bone[], defs: readonly BoneDef[], helpers: readonly HelperDef[], bones: Bones) {
    const parts = helpers.map((def) => {
      const node = new THREE.Bone(), joint = bones(def.joint), parent = bones(def.parent), d = defs.find((x) => x.name === def.joint);
      if (!d) throw new Error(`HERO_HELPER_JOINT: у посредника «${def.name}» нет сустава`);
      // Родитель указан, но в детях посредник не числится: сцена его не обходит.
      node.name = def.name; node.parent = joint; node.matrixAutoUpdate = node.matrixWorldAutoUpdate = false;
      return { node, joint, parent, def, turn: d.turn };
    });
    super([...list, ...parts.map((p) => p.node)], [...defs, ...helpers].map((d) => d.bind.clone().invert()));
    this.parts = parts;
  }
  /** Вызывается, когда матрицы суставов уже свежие. */
  relax(): void {
    for (const { node, joint, parent, def, turn } of this.parts) {
      size.set(1, 1, 1);
      if (def.mode === 'part') q.copy(turn).slerp(joint.quaternion, def.k);
      else {
        split(joint.quaternion);
        if (def.mode === 'bend') {
          q.copy(ID).slerp(swing, def.k);
          // Сгиб съедает объём: чем острее угол, тем толще посредник.
          const s = 1 - swing.w * swing.w; size.set(1 + s * 0.1, 1 + s * 0.16, 1 + s * 0.16);
        } else if (def.mode === 'swing') q.copy(swing); else q.copy(ID).slerp(twist, def.k).premultiply(swing);
      }
      node.matrixWorld.multiplyMatrices(parent.matrixWorld, local.compose(joint.position, q, size));
    }
  }
}
/** Дальше этого (метры, поделённые на увеличение прицела) подробная сетка уже не читается. */
const FAR = 7.5;
const eye = new THREE.Vector3();
/** Тело обновляется в сцене после костей (оно добавлено последним) и тут же досчитывает посредников. */
export class SoftMesh extends THREE.SkinnedMesh {
  soft: SoftSkeleton | null = null;
  override updateMatrixWorld(force?: boolean): void { super.updateMatrixWorld(force); this.soft?.relax(); }
  /** Вдали берём прореженную сетку. Решение принимается при отрисовке, а в силу вступает со следующего кадра. */
  lod(near: () => THREE.BufferGeometry, distant: () => THREE.BufferGeometry | null): void {
    this.onBeforeRender = (_r, _s, camera) => {
      const e = this.matrixWorld.elements, d = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(center.set(e[12], e[13] + 1, e[14])) / camera.projectionMatrix.elements[5], far = distant();
      const want = far && d > (this.geometry === far ? FAR * 0.92 : FAR) ? far : near();
      if (want !== this.geometry) this.geometry = want;
    };
  }
}
const center = new THREE.Vector3();
