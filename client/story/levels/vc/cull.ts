/** Какие залы рисовать: свой и те, куда ведёт открытая дверь в поле зрения. Между залами глухие стены, остального всё равно не видно. */
import * as THREE from 'three';
import type { World } from '../../../../shared/sim/world';
import { HALL, LASERS, PIT, PITCH, SAFE } from '../../../../shared/story/levels/vc/layout';

/** Номера залов — разряды маски «видно». */
export const enum Room { hall, pitch, wheel, bank, pit }
const Z = LASERS.z0, X = PIT.x0;
/** Границы залов по полу: x0, z0, x1, z1. */
const AREA: readonly (readonly [number, number, number, number])[] = [[-75, HALL.z0, HALL.x1, 46], [-68, -46, PITCH.x1, PITCH.z1], [HALL.x1, -46, 28, Z], [HALL.x1, Z, X, 46], [X, -10, 91, 46]];
export const roomAt = (x: number, z: number): Room => (x < HALL.x1 ? (z > HALL.z0 ? Room.hall : Room.pitch) : x > X ? Room.pit : z < Z ? Room.wheel : Room.bank);
const all = (1 << AREA.length) - 1;
export const seen = (mask: number, r: Room) => ((mask >> r) & 1) === 1;

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
/** Двери: что соединяют, каким затвором закрыты. Лазерная решётка фейсконтроля прозрачна, у неё затвора нет. */
const DOORS: readonly { a: Room; b: Room; gate: string | null; at: THREE.Box3 }[] = [
  { a: Room.hall, b: Room.pitch, gate: null, at: box(HALL.door[0], 0, HALL.z0 - 1, HALL.door[1], 5, HALL.z0 + 1) },
  { a: Room.pitch, b: Room.wheel, gate: 'b_exit', at: box(PITCH.x1 - 1, -1.5, PITCH.exit[0], PITCH.x1 + 1, 4, PITCH.exit[1]) },
  { a: Room.wheel, b: Room.bank, gate: 'c_exit', at: box(18.4, 0, Z - 1, 22.4, 4, Z + 1) },
  { a: Room.bank, b: Room.pit, gate: 'd_vault', at: box(X - 1, SAFE.y, SAFE.door[0], X + 1, SAFE.y + 7.2, SAFE.door[1]) },
];

export class Cull {
  mask = all;
  private readonly parts: { mesh: THREE.Object3D; room: Room }[] = [];
  private readonly view = new THREE.Frustum(); private readonly m = new THREE.Matrix4(); private readonly eye = new THREE.Vector3();
  constructor(world: THREE.Object3D, private readonly sim: World) {
    const c = new THREE.Vector3(), slack = 1.3;
    // Прячем только склейку мира, целиком лежащую в одном зале; живые предметы мир прячет сам.
    for (const group of world.children) for (const o of group.children) {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh || mesh.matrixAutoUpdate || !mesh.frustumCulled || (o as THREE.InstancedMesh).isInstancedMesh) continue;
      mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox!, room = roomAt(b.getCenter(c).x, c.z), [x0, z0, x1, z1] = AREA[room]!;
      if (b.min.x > x0 - slack && b.max.x < x1 + slack && b.min.z > z0 - slack && b.max.z < z1 + slack) this.parts.push({ mesh, room });
    }
  }
  update(camera: THREE.Camera): number {
    const here = roomAt(camera.getWorldPosition(this.eye).x, this.eye.z); this.view.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let mask = 1 << here;
    for (const d of DOORS) if ((d.a === here || d.b === here) && (d.gate === null || this.sim.switched.get(d.gate)) && (d.at.distanceToPoint(this.eye) < 2 || this.view.intersectsBox(d.at))) mask |= 1 << (d.a === here ? d.b : d.a);
    if (mask !== this.mask) { this.mask = mask; for (const p of this.parts) p.mesh.visible = seen(mask, p.room); }
    return mask;
  }
}
