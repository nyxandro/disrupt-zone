/** Расцепка на глаз: готовые сетки мира не трогаем, а сдвигаем их вершины шейдером — хвост отстаёт, соседний состав уходит вперёд. */
import * as THREE from 'three';
import { CUT_Z } from '../../../../shared/story/levels/train/layout';

/** Насколько уехали хвост (в +Z) и соседний состав (в -Z), м. */
export const GONE = { tail: { value: 0 }, side: { value: 0 } };
/** x, правее которого стоит соседний состав. */
const SIDE_X = 7.2;
const done = new WeakSet<THREE.Material>();

function teach(m: THREE.Material): void {
  if (done.has(m)) return;
  done.add(m);
  const hook = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    hook.call(m, s, r);
    s.uniforms.uTail = GONE.tail; s.uniforms.uSide = GONE.side;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTail, uSide;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 wp = (modelMatrix * vec4(position, 1.)).xyz; transformed.z += wp.x > ${SIDE_X.toFixed(1)} ? -uSide : wp.z > ${CUT_Z.toFixed(2)} ? uTail : 0.; }`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|train-part`;
  m.needsUpdate = true;
}
/** Обучить склеенные сетки карты; отдельные узлы сдвигаются целиком. */
export class Parting {
  private readonly nodes: { o: THREE.Object3D; z: number; side: boolean }[] = [];
  constructor(view: THREE.Group) {
    view.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      const mt = m.material as THREE.Material;
      if (mt.name.startsWith('skin:') || m.geometry.hasAttribute('surf') || m.name === 'contact') teach(mt);
    });
    for (const o of view.children) if (o.name.startsWith('prop:train')) { const side = o.position.x > SIDE_X; if (side || o.position.z > CUT_Z) this.nodes.push({ o, z: o.position.z, side }); }
  }
  update(tail: number, side: number): void {
    if (GONE.tail.value === tail && GONE.side.value === side) return;
    GONE.tail.value = tail; GONE.side.value = side;
    for (const n of this.nodes) n.o.position.z = n.z + (n.side ? -side : tail);
  }
}
