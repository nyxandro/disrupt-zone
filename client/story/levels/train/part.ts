/** Расцепка на глаз: готовые сетки мира не трогаем, а сдвигаем их вершины шейдером — хвост отстаёт, соседний состав уходит вперёд. */
import * as THREE from 'three';
import { PICKUP_PLACES } from '../../../../shared/config';
import { CUT_Z } from '../../../../shared/story/levels/train/layout';

/** Насколько уехали хвост (в +Z) и соседний состав (в -Z), м. */
export const GONE = { tail: { value: 0 }, side: { value: 0 } };
/** x, правее которого стоит соседний состав. */
export const SIDE_X = 7.2;
const done = new WeakSet<THREE.Material>();

/** Где в мире стоит вершина: у склеенных сеток, у экземпляров (подборы) и у деталей механизмов, чьё место уже посчитано костью. */
type How = 'still' | 'copy' | 'bone';
const go = (at: string) => `(${at}.x > ${SIDE_X.toFixed(1)} ? -uSide : ${at}.z > ${CUT_Z.toFixed(2)} ? uTail : 0.)`;
function teach(m: THREE.Material, how: How): void {
  if (done.has(m)) return;
  done.add(m);
  if ((m as THREE.ShaderMaterial).isShaderMaterial) {
    // Световые листы механизмов: место листа — его середина.
    const q = m as THREE.ShaderMaterial, from = 'vec3 to = cameraPosition - p;';
    if (!q.vertexShader.includes(from)) throw new Error('TRAIN_PART_SHADER: шейдер световых листов изменился, хвост поезда не отцепить');
    Object.assign(q.uniforms, { uTail: GONE.tail, uSide: GONE.side });
    q.vertexShader = `uniform float uTail, uSide;\n${q.vertexShader.replace(from, `p.z += ${go('aO')}; ${from}`)}`; q.needsUpdate = true;
    return;
  }
  const hook = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    hook.call(m, s, r);
    s.uniforms.uTail = GONE.tail; s.uniforms.uSide = GONE.side;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTail, uSide;');
    s.vertexShader = how === 'still'
      ? s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 wp = (modelMatrix * vec4(position, 1.)).xyz; transformed.z += ${go('wp')}; }`)
      : s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec3 wp = ${how === 'copy' ? 'instanceMatrix[3].xyz' : 'transformed'}; mvPosition.xyz += ${go('wp')} * viewMatrix[2].xyz; gl_Position = projectionMatrix * mvPosition; }`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|train-${how}`;
  m.needsUpdate = true;
}
/** Обучить склеенные сетки карты; отдельные узлы сдвигаются целиком. */
export class Parting {
  private readonly nodes: { o: THREE.Object3D; z: number; side: boolean }[] = [];
  constructor(view: THREE.Group, scene: THREE.Scene, panes: number) {
    // Двери, рычаги и припасы хвоста уезжают вместе с ним, иначе повисли бы над голыми рельсами.
    for (const o of scene.children) { if (o.name === 'machine-light') teach((o as THREE.Mesh).material as THREE.Material, 'bone'); for (const c of o.children) if (c.name === 'machines') teach((c as THREE.Mesh).material as THREE.Material, 'bone'); }
    view.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      const mt = m.material as THREE.Material;
      if ((m as THREE.InstancedMesh).isInstancedMesh) {
        // Своих имён у них нет, но припасов и оконных стёкол на карте известное число.
        const n = (m as THREE.InstancedMesh).instanceMatrix.count;
        if (n === PICKUP_PLACES || n === panes) teach(mt, 'copy');
        return;
      }
      if (mt.name.startsWith('skin:') || m.geometry.hasAttribute('surf') || m.name === 'contact') teach(mt, 'still');
    });
    for (const o of view.children) if (o.name.startsWith('prop:train')) { const side = o.position.x > SIDE_X; if (side || o.position.z > CUT_Z) this.nodes.push({ o, z: o.position.z, side }); }
  }
  update(tail: number, side: number): void {
    if (GONE.tail.value === tail && GONE.side.value === side) return;
    GONE.tail.value = tail; GONE.side.value = side;
    for (const n of this.nodes) n.o.position.z = n.z + (n.side ? -side : tail);
  }
}
