/** Мелочь, которая разлетается и валяется: общий предел тел, старые исчезают с уменьшением. */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import { asleep, calmOf, DEBRIS_BIT, groups } from './groups';
import { debrisDefs, type AnyDebris, type DebrisDef } from './shapes';

const MAX_BODIES = 240;
/** Сколько из них могут быть кусками стен: длинная очередь в стену не должна стирать обломки шкафа. */
const MAX_WALL = 70;
const SHRINK = 0.45;
const POINT: V3 = [0.05, 0.05, 0.05];
const NONE = {};

interface Piece {
  body: RAPIER.RigidBody | null;
  /** Прошлая и текущая поза: по 7 чисел. */
  pose: Float32Array;
  sx: number; sy: number; sz: number;
  age: number; life: number; phase: number;
  /** Сколько шагов подряд лист почти не падает: пора перестать его качать. */
  calm: number;
  /** Сколько шагов подряд лежит неподвижно. */
  still: number;
  moving: boolean;
  /** Кусок стены, а не мебели. */
  wall: boolean;
}
export interface Sprinkle { /** Свои цвета вместо обычных для этого вида. */ colors?: readonly string[]; /** Кусок стены: у них отдельный, меньший предел. */ wall?: boolean }
interface Kind { def: DebrisDef; mesh: THREE.InstancedMesh; cell: THREE.InstancedBufferAttribute | null; pieces: Piece[]; next: number; top: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const sym = (k: number) => (Math.random() * 2 - 1) * k;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), color = new THREE.Color(), euler = new THREE.Euler();
const rv = { x: 0, y: 0, z: 0 }, rq = { x: 0, y: 0, z: 0, w: 1 };

export class Debris {
  private readonly kinds: Record<AnyDebris, Kind>;
  private readonly list: Kind[];
  private bodies = 0;
  private walls = 0;
  private t = 0;

  get busy(): boolean { return this.bodies > 0; }

  constructor(private readonly world: RAPIER.World, scene: THREE.Scene, public floorY: number) {
    const group = new THREE.Group(); group.name = 'debris';
    this.kinds = Object.fromEntries(Object.entries(debrisDefs()).map(([k, def]) => {
      const mesh = new THREE.InstancedMesh(def.geometry, def.material, def.capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(def.capacity * 3).fill(1), 3);
      mesh.frustumCulled = false; mesh.castShadow = def.shadow; mesh.receiveShadow = true; mesh.visible = false; mesh.count = 0; mesh.name = `debris-${k}`;
      let cell: THREE.InstancedBufferAttribute | null = null;
      const [cx, cy] = def.cells;
      if (cx * cy > 1) {
        cell = new THREE.InstancedBufferAttribute(new Float32Array(def.capacity * 2), 2);
        def.geometry.setAttribute('aCell', cell);
        def.material.onBeforeCompile = (s) => {
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;')
            .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (uv + aCell) / vec2(${cx.toFixed(1)}, ${cy.toFixed(1)});`);
        };
      }
      group.add(mesh);
      const pieces = Array.from({ length: def.capacity }, (): Piece => ({ body: null, pose: new Float32Array(14), sx: 1, sy: 1, sz: 1, age: 0, life: 0, phase: 0, calm: 0, still: 0, moving: false, wall: false }));
      return [k, { def, mesh, cell, pieces, next: 0, top: 0 } satisfies Kind];
    })) as unknown as Record<AnyDebris, Kind>;
    this.list = Object.values(this.kinds);
    scene.add(group);
  }

  /** size — полуразмеры того, что рассыпалось: крошка летит из всего объёма, а не из точки. */
  spawn(kind: AnyDebris, p: V3, v: V3, count: number, size: V3 = POINT, o: Sprinkle = NONE): void {
    const k = this.kinds[kind];
    if (!k) throw new Error(`DEBRIS_KIND_UNKNOWN: неизвестный вид обломка «${String(kind)}»`);
    const h = Math.hypot(v[0], v[2]) || 1, ax = -v[2] / h, az = v[0] / h;
    for (let i = 0; i < count; i++) {
      if (kind === 'glass') {
        // Стекло высыпается всей плоскостью рамы, а не из одной точки.
        const a = sym(0.75), y = rnd(-0.7, 0.8);
        this.one(k, p[0] + ax * a, p[1] + y, p[2] + az * a, v, o);
      } else this.one(k, p[0] + sym(size[0]), p[1] + sym(size[1]), p[2] + sym(size[2]), v, o);
    }
  }

  private one(k: Kind, x: number, y: number, z: number, v: V3, o: Sprinkle): void {
    const d = k.def, wall = o.wall === true, colors = o.colors ?? d.colors;
    if (wall && this.walls >= MAX_WALL) this.dropOldest(true); else if (this.bodies >= MAX_BODIES) this.dropOldest(false);
    const i = k.next; k.next = (k.next + 1) % d.capacity; k.top = Math.max(k.top, i + 1);
    const c = k.pieces[i];
    this.kill(c);
    const s = rnd(d.scale[0], d.scale[1]);
    c.sx = s * (1 - Math.random() * d.warp); c.sy = s; c.sz = s * (1 - Math.random() * d.warp);
    c.age = 0; c.life = d.life * rnd(0.75, 1.2); c.phase = Math.random() * 6.28; c.calm = 0; c.still = 0; c.moving = true;
    Q.setFromEuler(euler.set(sym(3.1), sym(3.1), sym(3.1)));
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w })
      .setLinvel(v[0] + sym(d.spread), v[1] + rnd(-0.3, 1) * d.spread, v[2] + sym(d.spread)).setAngvel({ x: sym(d.spin), y: sym(d.spin), z: sym(d.spin) })
      .setGravityScale(d.gravity).setLinearDamping(d.drag).setAngularDamping(d.flutter ? 2.2 : 0.4));
    this.world.createCollider(d.collider(s).setMass(d.mass).setFriction(d.friction).setRestitution(d.bounce).setCollisionGroups(groups(DEBRIS_BIT, 0xffff & ~DEBRIS_BIT)), body);
    c.body = body; c.wall = wall; this.bodies++; if (wall) this.walls++;
    this.read(c); c.pose.copyWithin(0, 7, 14);
    k.mesh.setColorAt(i, color.set(colors[(Math.random() * colors.length) | 0])); k.mesh.instanceColor!.needsUpdate = true;
    if (k.cell) { k.cell.setXY(i, (Math.random() * d.cells[0]) | 0, (Math.random() * d.cells[1]) | 0); k.cell.needsUpdate = true; }
  }

  private kill(c: Piece): void {
    if (!c.body) return;
    this.world.removeRigidBody(c.body); c.body = null; this.bodies--; if (c.wall) this.walls--;
  }

  /** Освобождаем место за счёт того, что лежит дольше всех; wall — только из кусков стен. */
  private dropOldest(wall: boolean): void {
    let best: Piece | null = null, bk = -1;
    for (const k of this.list) for (let i = 0; i < k.top; i++) { const c = k.pieces[i]; if (c.body && (!wall || c.wall) && c.age / c.life > bk) { bk = c.age / c.life; best = c; } }
    if (best) { this.kill(best); best.age = Math.max(best.age, best.life - SHRINK); best.moving = true; }
  }

  /** Бумага, перья и листья не падают камнем: раскачиваются и планируют, пока не лягут. */
  before(dt: number): void {
    this.t += dt;
    this.flop(this.kinds.fish, dt);
    for (const k of this.list) if (k.def.flutter) for (let i = 0; i < k.top; i++) {
      const c = k.pieces[i], b = c.body;
      if (!b || b.isSleeping()) continue;
      b.linvel(rv);
      c.calm = Math.abs(rv.y) < 0.12 ? c.calm + 1 : 0;
      if (c.calm > 12) continue;
      const w = this.t * 3.4 + c.phase;
      rv.x += Math.cos(w) * 5.5 * dt; rv.z += Math.sin(w * 0.8 + 1) * 5.5 * dt; rv.y = Math.max(rv.y, -1.15) + Math.abs(Math.sin(w)) * 1.2 * dt;
      b.setLinvel(rv, true);
      if (rv.y < 0) {
        // Лист тянет к горизонтали и покачивает вокруг неё — классическое «листопадное» движение.
        b.rotation(rq); Q.set(rq.x, rq.y, rq.z, rq.w); P.set(0, 1, 0).applyQuaternion(Q); const sgn = P.y < 0 ? -1 : 1;
        rv.x = P.z * sgn * -4 + Math.sin(w) * 2.6; rv.z = P.x * sgn * 4 - Math.cos(w * 0.8 + 1) * 2.6; rv.y = Math.sin(c.phase * 5) * 2.2;
        b.setAngvel(rv, true);
      }
    }
  }

  /** Рыбка на полу подпрыгивает всё реже и слабее; у каждой свой ритм. */
  private flop(k: Kind, dt: number): void {
    for (let i = 0; i < k.top; i++) {
      const c = k.pieces[i], left = c.life - c.age;
      if (!c.body || left < 2 || Math.random() > dt * 2.6 * (left / c.life)) continue;
      c.body.linvel(rv); if (Math.abs(rv.y) > 0.5) continue;
      rv.x += sym(0.9); rv.y = rnd(1.4, 3) * (0.4 + 0.6 * (left / c.life)); rv.z += sym(0.9); c.body.setLinvel(rv, true);
      rv.x = sym(9); rv.y = sym(9); rv.z = sym(9); c.body.setAngvel(rv, true); c.moving = true;
    }
  }

  after(): void {
    for (const k of this.list) for (let i = 0; i < k.top; i++) {
      const c = k.pieces[i];
      if (!c.body) continue;
      c.pose.copyWithin(0, 7, 14);
      if (c.body.isSleeping()) continue;
      this.read(c); c.moving = true; c.still = calmOf(c.pose, c.still);
      if (asleep(c.still)) { c.still = 0; c.body.sleep(); }
      if (c.pose[8] < this.floorY) { this.kill(c); c.age = c.life; }
    }
  }

  private read(c: Piece): void {
    const b = c.body!, p = c.pose;
    b.translation(rv); b.rotation(rq);
    p[7] = rv.x; p[8] = rv.y; p[9] = rv.z; p[10] = rq.x; p[11] = rq.y; p[12] = rq.z; p[13] = rq.w;
  }

  draw(k: number, dt: number): void {
    for (const kind of this.list) {
      let dirty = false, live = 0;
      for (let i = 0; i < kind.top; i++) {
        const c = kind.pieces[i];
        if (c.life === 0) continue;
        c.age += dt;
        const left = c.life - c.age;
        if (left <= 0) { this.kill(c); c.life = 0; M.makeScale(0, 0, 0); kind.mesh.setMatrixAt(i, M); dirty = true; continue; }
        live = i + 1;
        if (!c.moving && left > SHRINK) continue;
        const f = left < SHRINK ? left / SHRINK : Math.min(1, c.age / 0.06 + 0.3), p = c.pose;
        P.set(p[0] + (p[7] - p[0]) * k, p[1] + (p[8] - p[1]) * k, p[2] + (p[9] - p[2]) * k);
        Q.set(p[3], p[4], p[5], p[6]).slerp(Q2.set(p[10], p[11], p[12], p[13]), k);
        kind.mesh.setMatrixAt(i, M.compose(P, Q, S.set(c.sx * f, c.sy * f, c.sz * f)));
        dirty = true;
        if (c.body?.isSleeping() && c.age > 0.1) c.moving = false;
      }
      kind.top = live;
      if (live === 0) kind.next = 0;
      kind.mesh.count = live; kind.mesh.visible = live > 0;
      if (dirty) kind.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  push(x: number, y: number, z: number, radius: number, power: number): void {
    for (const k of this.list) for (let i = 0; i < k.top; i++) {
      const c = k.pieces[i];
      if (!c.body) continue;
      const dx = c.pose[7] - x, dy = c.pose[8] - y, dz = c.pose[9] - z, d = Math.hypot(dx, dy, dz);
      if (d > radius) continue;
      const f = 1 - d / radius, q = (power * f) / Math.max(d, 0.3);
      c.body.linvel(rv);
      rv.x += dx * q + sym(1); rv.y += dy * q + power * 0.6 * f + Math.random() * 1.5; rv.z += dz * q + sym(1);
      c.body.setLinvel(rv, true);
      rv.x = sym(14); rv.y = sym(14); rv.z = sym(14); c.body.setAngvel(rv, true);
      c.calm = 0; c.still = 0; c.moving = true;
    }
  }

  clear(): void {
    for (const k of this.list) { for (const c of k.pieces) { this.kill(c); c.life = 0; } k.top = k.next = 0; k.mesh.count = 0; k.mesh.visible = false; }
  }
}
