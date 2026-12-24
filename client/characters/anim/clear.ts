/** Оружие не входит в тело: приклад, рукоять и запястье сверяются со срезами туловища, и лишнее выносится вперёд. */
import * as THREE from 'three';
import type { WeaponModel } from '../../contracts';
import type { Trunk } from './measure';

/** Точки по пять чисел: x, y, z, запас. Замер один на вид оружия. */
const known = new Map<number, Float32Array>();
const v = new THREE.Vector3(), back = new THREE.Quaternion(), m = new THREE.Matrix4(), inv = new THREE.Matrix4();
/** Толщина среза, докуда вперёд от рукояти смотрим и предел выноса. */
const SLICE = 0.06, FRONT = -0.24, REACH = 0.22;

/** Приклад и корпус модели срезами: у каждого верх и низ. */
function tail(id: number, model: WeaponModel): Float32Array {
  const was = known.get(id); if (was) return was;
  model.root.updateMatrixWorld(true); inv.copy(model.root.matrixWorld).invert();
  const cuts = new Map<number, [number, number, number]>();
  model.root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    const p = mesh.geometry.getAttribute('position'); m.multiplyMatrices(inv, mesh.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); if (v.z < FRONT) continue;
      const k = Math.floor(v.z / SLICE), c = cuts.get(k) ?? [9, -9, -9];
      c[0] = Math.min(c[0], v.y); c[1] = Math.max(c[1], v.y); c[2] = Math.max(c[2], v.z); cuts.set(k, c);
    }
  });
  const out = [...cuts.values()].flatMap(([lo, hi, z]) => [0, lo, z, 0.014, 0, hi, z, 0.014]);
  // Запястье позади рукояти.
  out.push(0, -0.03, 0.12, 0.06);
  const list = Float32Array.from(out); known.set(id, list); return list;
}

/** На сколько вынести оружие вперёд от груди. q, p — поворот и рукоять в координатах героя. */
export function shove(id: number, model: WeaponModel, scale: number, trunk: Trunk, q: THREE.Quaternion, p: THREE.Vector3, qChest: THREE.Quaternion, mid: THREE.Vector3): number {
  const list = tail(id, model); let need = 0;
  back.copy(qChest).invert();
  for (let i = 0; i < list.length; i += 4) {
    v.set(list[i] * scale, list[i + 1] * scale, list[i + 2] * scale).applyQuaternion(q).add(p).sub(mid).applyQuaternion(back);
    const z = trunk.front(v.x, v.y); if (z > 0) need = Math.max(need, v.z + z + list[i + 3]);
  }
  return Math.min(REACH, need);
}
