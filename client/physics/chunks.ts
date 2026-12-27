/**
 * Крупные куски разбитой мебели. Все куски одного предмета — одна сетка: каждый привязан к своей «кости», а кость ведёт
 * твёрдое тело. Поэтому десяток летящих обломков стоит одного вызова отрисовки, а не десяти.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import { asleep, calmOf, DEBRIS_BIT, groups } from './groups';

/** Костей в общей текстуре и сколько кусков держим одновременно: старые уходят первыми. */
const SLOTS = 128, MAX = 120;
const SHRINK = 0.5;
/** Куски меньше этого катаются коробочками, м от середины до края. */
const SMALL = 0.13;

export interface ChunkPiece {
  /** Середина куска в мире: вершины и точки оболочки лежат относительно неё. */
  at: V3; hull: Float32Array; mass: number; v: V3; spin: V3;
}
export interface ChunkBurst {
  /** Вершины всех кусков; skinIndex.x — номер куска в pieces. Геометрию освобождаем сами, материалы — общие. */
  geometry: THREE.BufferGeometry; materials: THREE.Material[];
  pieces: ChunkPiece[]; bounce: number; friction: number;
  /** Сколько секунд лежать. */
  life: number;
}
interface Piece { slot: number; body: RAPIER.RigidBody | null; pose: Float32Array; age: number; life: number; moving: boolean; calm: number; /** Собирается обратно: домой за столько секунд. */ home: number; wait: number; set: Set }
interface Set { mesh: THREE.SkinnedMesh; left: number; done?: () => void }

/** Матрицы пишем сами, без дерева костей. */
class Slots extends THREE.Skeleton {
  constructor() { super(Array.from({ length: SLOTS }, () => new THREE.Bone())); this.computeBoneTexture(); }
  override update() {}
}
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const rv = { x: 0, y: 0, z: 0 }, rq = { x: 0, y: 0, z: 0, w: 1 };
const sym = (k: number) => (Math.random() * 2 - 1) * k;

export class Chunks {
  private readonly skeleton = new Slots();
  private readonly free = Array.from({ length: SLOTS }, (_, i) => i);
  private pieces: Piece[] = [];
  private readonly group = new THREE.Group();

  constructor(private readonly world: RAPIER.World, scene: THREE.Scene, public floorY: number) { this.group.name = 'chunks'; scene.add(this.group); }

  get busy(): boolean { return this.pieces.some((p) => p.body); }

  /** Кость для пробной сетки: по ней видеокарта соберёт программу заранее, под экраном загрузки. */
  get bones(): THREE.Skeleton { return this.skeleton; }

  private take(b: ChunkBurst, done?: () => void): Set {
    while (this.pieces.length && this.pieces.length + b.pieces.length > MAX) this.dropOldest();
    const slots = b.pieces.map(() => this.free.pop()!), idx = b.geometry.getAttribute('skinIndex') as THREE.BufferAttribute;
    for (let i = 0; i < idx.count; i++) idx.setX(i, slots[idx.getX(i)]);
    const mesh = new THREE.SkinnedMesh(b.geometry, b.materials);
    mesh.bind(this.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    // Свою сферу three считал бы по каждой вершине с костями; для порядка отрисовки хватит грубой.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...b.pieces[0].at), 2);
    this.group.add(mesh);
    const set: Set = { mesh, left: slots.length, done };
    for (const [i, p] of b.pieces.entries()) this.pieces.push({ slot: slots[i], body: null, pose: Float32Array.from([...p.at, 0, 0, 0, 1, ...p.at, 0, 0, 0, 1]), age: 0, life: b.life * (0.7 + Math.random() * 0.6), moving: true, calm: 0, home: 0, wait: 0, set });
    return set;
  }

  /** Предмет разлетается: куски стартуют со своих мест. */
  scatter(b: ChunkBurst): void {
    if (!b.pieces.length) { b.geometry.dispose(); return; }
    const set = this.take(b), mine = this.pieces.filter((p) => p.set === set);
    for (const [i, p] of b.pieces.entries()) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.at[0], p.at[1], p.at[2]).setLinvel(p.v[0], p.v[1], p.v[2])
        .setAngvel({ x: p.spin[0], y: p.spin[1], z: p.spin[2] }).setLinearDamping(0.2).setAngularDamping(1.1));
      // Мелкие друг друга не замечают: куча из сотни кусков иначе считалась бы дольше, чем рисуется весь кадр.
      // Плоская щепка оболочки не даёт, а у книжки или ручки её не разглядеть: им хватает коробки по габариту, она в разы дешевле.
      const large = sizeOf(p.hull) > SMALL, shape = (large ? RAPIER.ColliderDesc.convexHull(p.hull) : null) ?? boxOf(p.hull);
      this.world.createCollider(shape.setMass(p.mass).setFriction(b.friction).setRestitution(b.bounce).setCollisionGroups(groups(DEBRIS_BIT, large ? 0xffff : 0xffff & ~DEBRIS_BIT)), body);
      mine[i].body = body;
    }
  }

  /** Обратная перемотка: куски слетаются с пола на свои места, потом done. */
  gather(b: ChunkBurst, seconds: number, done: () => void): void {
    if (!b.pieces.length) { b.geometry.dispose(); done(); return; }
    const set = this.take(b, done), floor = Math.min(...b.pieces.map((p) => p.at[1]));
    for (const p of this.pieces) if (p.set === set) {
      const a = Math.random() * 6.28, r = 0.5 + Math.random() * 1.1, o = p.pose;
      // Ползут с пола: выше самого нижнего куска никто не начинает.
      o[0] += Math.cos(a) * r; o[1] = floor + Math.random() * 0.1; o[2] += Math.sin(a) * r;
      Q.setFromEuler(E.set(sym(3), sym(3), sym(3))); o[3] = Q.x; o[4] = Q.y; o[5] = Q.z; o[6] = Q.w;
      p.wait = Math.random() * seconds * 0.35; p.home = seconds - p.wait; p.life = seconds;
    }
  }

  private drop(p: Piece): void {
    if (p.body) { this.world.removeRigidBody(p.body); p.body = null; }
    this.hide(p.slot); this.free.push(p.slot);
    if (--p.set.left === 0) { p.set.mesh.removeFromParent(); p.set.mesh.geometry.dispose(); p.set.done?.(); }
  }
  /** Место освобождаем за счёт тех, кому и так осталось меньше всего. */
  private dropOldest(): void {
    let k = 0;
    for (let i = 1; i < this.pieces.length; i++) if (this.pieces[i].life - this.pieces[i].age < this.pieces[k].life - this.pieces[k].age) k = i;
    this.drop(this.pieces.splice(k, 1)[0]);
  }
  private hide(slot: number): void { this.skeleton.boneMatrices!.fill(0, slot * 16, slot * 16 + 16); this.skeleton.boneTexture!.needsUpdate = true; }

  after(): void {
    for (const p of this.pieces) {
      if (!p.body) continue;
      p.pose.copyWithin(0, 7, 14);
      if (p.body.isSleeping()) continue;
      p.body.translation(rv); p.body.rotation(rq);
      const o = p.pose; o[7] = rv.x; o[8] = rv.y; o[9] = rv.z; o[10] = rq.x; o[11] = rq.y; o[12] = rq.z; o[13] = rq.w;
      p.moving = true; p.calm = calmOf(o, p.calm);
      if (asleep(p.calm)) { p.calm = 0; p.body.sleep(); }
      if (rv.y < this.floorY) p.age = p.life;
    }
  }

  draw(k: number, dt: number): void {
    if (!this.pieces.length) return;
    let gone = false;
    for (const p of this.pieces) {
      p.age += dt;
      const left = p.life - p.age, o = p.pose;
      if (left <= 0) { gone = true; continue; }
      if (p.home > 0) {
        const t = Math.min(1, Math.max(0, (p.age - p.wait) / (p.home * 0.92))), e = t * t * (3 - 2 * t), f = Math.min(1, 0.15 + p.age / (p.life * 0.4));
        P.set(o[0] + (o[7] - o[0]) * e, o[1] + (o[8] - o[1]) * e + Math.sin(e * Math.PI) * 0.3, o[2] + (o[9] - o[2]) * e);
        Q.set(o[3], o[4], o[5], o[6]).slerp(Q2.set(o[10], o[11], o[12], o[13]), e); S.setScalar(f);
      } else {
        if (!p.moving && left > SHRINK) continue;
        P.set(o[0] + (o[7] - o[0]) * k, o[1] + (o[8] - o[1]) * k, o[2] + (o[9] - o[2]) * k);
        Q.set(o[3], o[4], o[5], o[6]).slerp(Q2.set(o[10], o[11], o[12], o[13]), k); S.setScalar(left < SHRINK ? left / SHRINK : 1);
        if (p.body?.isSleeping()) p.moving = false;
      }
      M.compose(P, Q, S).toArray(this.skeleton.boneMatrices!, p.slot * 16);
      this.skeleton.boneTexture!.needsUpdate = true;
    }
    if (gone) this.pieces = this.pieces.filter((p) => { if (p.age < p.life) return true; this.drop(p); return false; });
  }

  push(x: number, y: number, z: number, radius: number, power: number): void {
    for (const p of this.pieces) {
      if (!p.body) continue;
      const dx = p.pose[7] - x, dy = p.pose[8] - y, dz = p.pose[9] - z, d = Math.hypot(dx, dy, dz);
      if (d > radius) continue;
      const f = 1 - d / radius, q = (power * 0.7 * f) / Math.max(d, 0.3);
      p.body.linvel(rv); rv.x += dx * q; rv.y += dy * q + power * 0.5 * f; rv.z += dz * q; p.body.setLinvel(rv, true);
      rv.x = sym(9 * f); rv.y = sym(9 * f); rv.z = sym(9 * f); p.body.setAngvel(rv, true);
    }
  }

  clear(): void { for (const p of this.pieces.splice(0)) this.drop(p); }
}

function sizeOf(p: Float32Array): number { let m = 0; for (let i = 0; i < p.length; i++) m = Math.max(m, Math.abs(p[i])); return m; }
function boxOf(p: Float32Array): RAPIER.ColliderDesc {
  const h = [0.01, 0.01, 0.01];
  for (let i = 0; i < p.length; i++) h[i % 3] = Math.max(h[i % 3], Math.abs(p[i]));
  return RAPIER.ColliderDesc.cuboid(h[0], h[1], h[2]);
}
