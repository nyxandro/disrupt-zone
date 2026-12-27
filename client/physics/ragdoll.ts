/**
 * Тряпичная кукла. Тела привязаны к суставам героя: оси тела совпадают с осями сустава, поэтому в исходной
 * позе (все повороты нулевые) взаимный поворот соседних тел тоже нулевой — от него и считаются ограничения.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { HeroRig, JointName } from '../contracts';
import type { V3 } from '../../shared/protocol';
import { DOLL_BIT, STATIC_BITS, groups } from './groups';

type Side = 'L' | 'R';
interface BoneDef {
  joint: JointName;
  parent: number;
  mass: number;
  /** Локоть и колено — петли с пределами [min, max]; остальные — шаровые с пределами по трём осям. */
  hinge?: readonly [number, number];
  limits?: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
}
const HIPS = 0, TORSO = 1, HEAD = 2;
const limb = (s: Side): BoneDef[] => {
  const k = s === 'L' ? -1 : 1;
  const out = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
  const n = s === 'L' ? 3 : 7;
  return [
    { joint: `shoulder${s}`, parent: TORSO, mass: 2.4, limits: [[-1.1, 2.9], [-0.9, 0.9], out(-0.15, 1.7)] },
    { joint: `elbow${s}`, parent: n, mass: 1.8, hinge: [0.05, 2.3] },
    { joint: `hip${s}`, parent: HIPS, mass: 6, limits: [[-0.7, 1.9], [-0.4, 0.4], out(-0.1, 0.8)] },
    { joint: `knee${s}`, parent: n + 2, mass: 4.2, hinge: [-2.2, -0.04] },
  ];
};
/** Порядок важен: родитель всегда раньше ребёнка. Торс берёт поворот груди, голова — поворот головы. */
const BONES: readonly BoneDef[] = [
  { joint: 'hips', parent: -1, mass: 11 },
  { joint: 'chest', parent: HIPS, mass: 17, limits: [[-0.85, 0.5], [-0.5, 0.5], [-0.45, 0.45]] },
  { joint: 'head', parent: TORSO, mass: 4.5, limits: [[-0.75, 0.6], [-0.9, 0.9], [-0.55, 0.55]] },
  ...limb('L'), ...limb('R'),
];
const NB = BONES.length;
const LIMBS = [3, 4, 5, 6, 7, 8, 9, 10];
/** Суставы, которых физика не касается: плавно возвращаем их к прямому положению. */
const LOOSE: readonly JointName[] = ['handL', 'handR', 'footL', 'footR'];
const TOUCHED: readonly JointName[] = ['hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'handL', 'shoulderR', 'elbowR', 'handR', 'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR'];

const MAX_SPEED = 17;
const FLAIL = 0.9;
const IDENT = new THREE.Quaternion();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qp = new THREE.Quaternion();
const va = new THREE.Vector3(), vb = new THREE.Vector3();
const rv = { x: 0, y: 0, z: 0 }, rq = { x: 0, y: 0, z: 0, w: 1 };
const rand = (k: number) => (Math.random() * 2 - 1) * k;

export class Ragdoll {
  private bodies: RAPIER.RigidBody[] = [];
  /** Поза прошлого и текущего шага: по 7 чисел на тело, между ними сглаживаем. */
  private readonly prev = new Float32Array(NB * 7);
  private readonly cur = new Float32Array(NB * 7);
  private readonly saved: { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion }[];
  private readonly pos: THREE.Vector3[] = [];
  private readonly rot: THREE.Quaternion[] = [];
  private age = 0;
  private settled = 0;
  private calm = 0;
  private readonly posedAt = new THREE.Vector4(NaN, 0, 0, 0);
  private readonly phase = Math.random() * 6;

  constructor(private readonly world: RAPIER.World, readonly rig: HeroRig, slot: number, velocity: V3, impulse: V3) {
    this.saved = TOUCHED.map((j) => { const o = rig.joints[j]; return { o, p: o.position.clone(), q: o.quaternion.clone() }; });
    for (let i = 0; i < NB; i++) { this.pos.push(new THREE.Vector3()); this.rot.push(new THREE.Quaternion()); }
    rig.root.updateWorldMatrix(true, true);
    this.measure();
    this.build(slot);
    this.launch(velocity, impulse);
    this.record(); this.prev.set(this.cur);
  }

  /** Мировая поза костей. Дети ставятся от родителей по исходным длинам: тогда суставы не дёрнутся в первый же миг. */
  private measure(): void {
    const j = this.rig.joints;
    j.hips.getWorldPosition(this.pos[HIPS]);
    for (let i = 0; i < NB; i++) {
      const b = BONES[i];
      j[b.joint].getWorldQuaternion(this.rot[i]);
      if (b.hinge) {
        // Петля знает только сгиб: боковой доворот из анимации отбрасываем.
        const rel = qa.copy(this.rot[b.parent]).invert().multiply(this.rot[i]);
        const a = 2 * Math.atan2(rel.x, rel.w);
        this.rot[i].copy(this.rot[b.parent]).multiply(qb.setFromAxisAngle(va.set(1, 0, 0), Math.min(b.hinge[1], Math.max(b.hinge[0], a > Math.PI ? a - 2 * Math.PI : a))));
      }
      if (i > 0) this.pos[i].copy(this.anchor(i, va)).applyQuaternion(this.rot[b.parent]).add(this.pos[b.parent]);
    }
  }

  /** Точка крепления кости i в осях родителя. Начало тела торса — сустав поясницы, головы — сустав шеи. */
  private anchor(i: number, out: THREE.Vector3): THREE.Vector3 {
    const r = this.rig.rest, b = BONES[i];
    if (i === TORSO) return out.copy(r.spine);
    if (i === HEAD) return out.copy(r.chest).add(r.neck);
    if (b.parent === TORSO) return out.copy(r.chest).add(r[b.joint]);
    return out.copy(r[b.joint]);
  }

  private build(slot: number): void {
    const w = this.world, r = this.rig.rest, bit = DOLL_BIT << slot;
    // Куклы сталкиваются с миром и друг с другом, но не сами с собой: лежащие в обнимку руки не трясутся.
    const g = groups(bit, STATIC_BITS | (0xffff & ~bit));
    for (let i = 0; i < NB; i++) {
      const p = this.pos[i], q = this.rot[i];
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinearDamping(0.12).setAngularDamping(1.1).setCcdEnabled(i <= HEAD).setAdditionalSolverIterations(4));
      w.createCollider(this.shape(i).setMass(BONES[i].mass).setFriction(0.85).setRestitution(i === HEAD ? 0.45 : 0.15).setCollisionGroups(g), body);
      if (BONES[i].joint.startsWith('knee')) {
        const f = r[`foot${BONES[i].joint.at(-1) as Side}`];
        w.createCollider(RAPIER.ColliderDesc.ball(0.055).setTranslation(f.x, f.y - 0.02, f.z - 0.08).setMass(0.4).setFriction(0.9).setCollisionGroups(g), body);
      }
      this.bodies.push(body);
    }
    for (let i = 1; i < NB; i++) {
      const b = BONES[i], a = this.anchor(i, va), at = { x: a.x, y: a.y, z: a.z }, zero = { x: 0, y: 0, z: 0 };
      const data = b.hinge ? RAPIER.JointData.revolute(at, zero, { x: 1, y: 0, z: 0 }) : RAPIER.JointData.spherical(at, zero);
      const joint = w.createImpulseJoint(data, this.bodies[b.parent], this.bodies[i], true);
      joint.setContactsEnabled(false);
      // У шарового сустава обёртка библиотеки не даёт пределов, хотя сам движок их умеет: ставим через набор суставов.
      const raw = w.impulseJoints.raw;
      if (b.hinge) (joint as RAPIER.RevoluteImpulseJoint).setLimits(b.hinge[0], b.hinge[1]);
      else if (b.limits) b.limits.forEach((l, k) => raw.jointSetLimits(joint.handle, RAPIER.JointAxis.AngX + k, l[0], l[1]));
    }
  }

  private shape(i: number): RAPIER.ColliderDesc {
    const r = this.rig.rest, C = RAPIER.ColliderDesc;
    const down = (len: number, rad: number, extra = 0) => { const h = Math.max(0.01, (len + extra) / 2 - rad); return C.capsule(h, rad).setTranslation(0, -(len + extra) / 2, 0); };
    if (i === HIPS) return C.roundCuboid(0.1, 0.06, 0.07, 0.06).setTranslation(0, 0.02, 0);
    if (i === TORSO) { const h = r.chest.y + r.neck.y; return C.roundCuboid(0.11, h / 2 - 0.05, 0.07, 0.07).setTranslation(0, h / 2, 0); }
    if (i === HEAD) return C.ball(0.18).setTranslation(0, r.head.y + 0.16, 0);
    const s = BONES[i].joint.at(-1) as Side;
    switch (BONES[i].joint) {
      case `shoulder${s}`: return down(-r[`elbow${s}`].y, 0.055);
      case `elbow${s}`: return down(-r[`hand${s}`].y, 0.05, 0.1);
      case `hip${s}`: return down(-r[`knee${s}`].y, 0.075);
      case `knee${s}`: return down(-r[`foot${s}`].y, 0.06, 0.03);
      default: throw new Error(`RAGDOLL_BONE_UNKNOWN: нет формы для кости «${BONES[i].joint}»`);
    }
  }

  /** impulse — прибавка к скорости, м/с. Слабый удар всё равно роняет, сильный отправляет в полёт через офис. */
  private launch(v: V3, impulse: V3): void {
    const flat = Math.hypot(impulse[0], impulse[2]), a = flat > 0.05 ? Math.atan2(impulse[2], impulse[0]) : Math.random() * 6.28;
    const push = Math.min(13, 2.2 + flat * 0.85), up = Math.min(8, 2 + Math.max(0, impulse[1]) * 0.75);
    const x = v[0] * 0.8 + Math.cos(a) * push, y = Math.max(-4, v[1] * 0.6) + up, z = v[2] * 0.8 + Math.sin(a) * push;
    // Кувырок вокруг оси поперёк удара плюс немного винта: каждая смерть падает по-своему.
    const spin = (2.5 + push * 0.6) * (Math.random() < 0.75 ? 1 : -1), twist = rand(5);
    const wx = Math.sin(a) * spin, wz = -Math.cos(a) * spin, c = this.pos[TORSO];
    this.bodies.forEach((b, i) => {
      const p = this.pos[i], rx = p.x - c.x, ry = p.y - c.y, rz = p.z - c.z;
      // Скорость каждой кости согласована с общим вращением, иначе суставы съедят половину импульса.
      const k = i >= 3 ? 1 : 0;
      b.setLinvel({ x: x + twist * rz - wz * ry + rand(1.5) * k, y: y + wz * rx - wx * rz + rand(1.5) * k, z: z + wx * ry - twist * rx + rand(1.5) * k }, true);
      b.setAngvel({ x: wx + rand(6) * k, y: twist + rand(3) * k, z: wz + rand(6) * k }, true);
    });
  }

  get resting(): boolean { return this.settled > 1; }

  /** Перед шагом: в полёте кукла машет конечностями, на полу — вязнет, чтобы не дрожать. */
  before(dt: number): void {
    if (this.resting || !this.bodies.length) return;
    this.age += dt;
    if (this.age < FLAIL) {
      const k = (1 - this.age / FLAIL) * 26 * dt;
      for (const i of LIMBS) {
        const s = Math.sin(this.age * 21 + this.phase + i * 1.9);
        va.set(1, 0, 0).applyQuaternion(this.rot[i]);
        rv.x = va.x * s * k; rv.y = va.y * s * k; rv.z = va.z * s * k;
        this.bodies[i].applyTorqueImpulse(rv, true);
      }
    }
    if (this.age > 1.6) { const d = Math.min(8, 1.1 + (this.age - 1.6) * 4); for (const b of this.bodies) { b.setAngularDamping(d); b.setLinearDamping(0.12 + d * 0.12); } }
    for (const b of this.bodies) {
      b.linvel(rv);
      const s = Math.hypot(rv.x, rv.y, rv.z);
      if (s > MAX_SPEED) { const k = MAX_SPEED / s; rv.x *= k; rv.y *= k; rv.z *= k; b.setLinvel(rv, true); }
    }
  }

  after(): void {
    if (this.resting || !this.bodies.length) return;
    this.prev.set(this.cur);
    this.record();
    let still = true, asleep = true;
    for (const b of this.bodies) {
      if (b.isSleeping()) continue;
      asleep = false;
      b.linvel(rv);
      if (rv.x * rv.x + rv.y * rv.y + rv.z * rv.z > 0.05) { still = false; break; }
    }
    this.calm = still ? this.calm + 1 : 0;
    // Суставы не дают движку уснуть самому из-за микродрожи: улеглась — усыпляем вручную.
    if (this.calm > 25 && !asleep) for (const b of this.bodies) b.sleep();
    this.settled = asleep ? this.settled + 1 : 0;
  }

  private record(): void {
    const c = this.cur;
    for (let i = 0; i < this.bodies.length; i++) {
      const o = i * 7;
      this.bodies[i].translation(rv); this.bodies[i].rotation(rq);
      c[o] = rv.x; c[o + 1] = rv.y; c[o + 2] = rv.z; c[o + 3] = rq.x; c[o + 4] = rq.y; c[o + 5] = rq.z; c[o + 6] = rq.w;
      this.rot[i].set(rq.x, rq.y, rq.z, rq.w);
    }
  }

  private worldRot(i: number, k: number, out: THREE.Quaternion): THREE.Quaternion {
    const o = i * 7;
    return out.fromArray(this.prev, o + 3).slerp(qc.fromArray(this.cur, o + 3), k);
  }

  /** Мировые повороты тел — в локальные повороты суставов. k — доля пути между шагами физики. */
  pose(k: number, dt: number): void {
    const root = this.rig.root;
    // Лежит неподвижно и корень героя никто не переставил — поза уже верная.
    if (this.resting && this.posedAt.x === root.position.x && this.posedAt.y === root.position.y && this.posedAt.z === root.position.z && this.posedAt.w === root.rotation.y) return;
    this.posedAt.set(root.position.x, root.position.y, root.position.z, this.resting ? root.rotation.y : NaN);
    const j = this.rig.joints, hips = j.hips, parent = hips.parent;
    if (!parent) throw new Error('RAGDOLL_ROOT_MISSING: таз героя не прикреплён к корню');
    parent.updateWorldMatrix(true, false);
    va.fromArray(this.prev, 0).lerp(vb.fromArray(this.cur, 0), k);
    hips.position.copy(parent.worldToLocal(va));
    parent.getWorldQuaternion(qp).invert();
    this.worldRot(HIPS, k, qa);
    hips.quaternion.copy(qp).multiply(qa);
    // Поясница и шея берут на себя половину сгиба: сетка гнётся плавно.
    this.worldRot(TORSO, k, qb);
    this.split(j.spine, j.chest, qa, qb);
    this.worldRot(HEAD, k, qa);
    this.split(j.neck, j.head, qb, qa);
    for (let i = HEAD + 1; i < NB; i++) {
      this.worldRot(BONES[i].parent, k, qa).invert();
      j[BONES[i].joint].quaternion.copy(qa).multiply(this.worldRot(i, k, qb));
    }
    const back = 1 - Math.exp(-6 * dt);
    for (const n of LOOSE) j[n].quaternion.slerp(IDENT, back);
  }

  private split(first: THREE.Object3D, second: THREE.Object3D, parent: THREE.Quaternion, target: THREE.Quaternion): void {
    qc.copy(parent).invert().multiply(target);
    first.quaternion.copy(IDENT).slerp(qc, 0.5);
    second.quaternion.copy(first.quaternion);
  }

  push(x: number, y: number, z: number, radius: number, power: number): void {
    let near = false;
    for (const b of this.bodies) {
      b.translation(rv);
      const dx = rv.x - x, dy = rv.y - y, dz = rv.z - z, d = Math.hypot(dx, dy, dz);
      if (d > radius) continue;
      near = true;
      const f = (power * (1 - d / radius)) / Math.max(d, 0.35);
      b.linvel(rv);
      rv.x += dx * f; rv.y += dy * f + power * 0.45 * (1 - d / radius); rv.z += dz * f;
      b.setLinvel(rv, true);
    }
    if (near) { this.settled = this.calm = 0; this.age = Math.min(this.age, 0.4); for (const b of this.bodies) { b.wakeUp(); b.setAngularDamping(1.1); b.setLinearDamping(0.12); } }
  }

  /** Убрать тела, оставив позу: место нужно свежим куклам. */
  freeze(): void { for (const b of this.bodies) this.world.removeRigidBody(b); this.bodies = []; }

  /** Вернуть суставам то, что было до падения. */
  dispose(): void {
    this.freeze();
    for (const s of this.saved) { s.o.position.copy(s.p); s.o.quaternion.copy(s.q); }
  }
}
