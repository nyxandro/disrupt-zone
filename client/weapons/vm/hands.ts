/**
 * Руки от первого лица: один скелетный меш на руку. Система кисти: начало — запястье, пальцы вытянуты в −Z,
 * большой палец сверху (+Y), ладонь правой руки смотрит в −X, левой — в +X («рукопожатие»).
 */
import * as THREE from 'three';
import { HEROES, type HeroId } from '../../../shared/heroes';
import { TEAMS, type TeamId } from '../../../shared/config';
import { damp } from '../../gfx/kit';
import { Forge, type Opt, type UberMaterial } from '../models/forge';
import { dressArm, type ArmPlan } from './heroArms';

export const FORE = 0.33, UPPER = 0.32;
/** Где в кисти проходит ось зажатой рукояти. */
export const GRIP_AT = new THREE.Vector3(-0.037, 0, -0.07);

/**
 * Позы пальцев, радианы: [указательный, средний, безымянный, мизинец] по два сустава,
 * большой: сгиб у основания, сгиб кончика, прижатие к ладони; последнее — растопыренность.
 */
const POSES = {
  rest: [0.28, 0.35, 0.36, 0.45, 0.42, 0.5, 0.48, 0.55, 0.15, 0.2, 0.1, 0.05],
  flat: [0.02, 0.04, 0, 0.03, 0, 0.03, 0.02, 0.04, 0.0, 0.05, 0.0, 0.0],
  spread: [0.05, 0.12, 0.0, 0.1, 0.0, 0.1, 0.05, 0.12, -0.25, 0.0, -0.5, 0.2],
  fist: [1.5, 1.65, 1.52, 1.65, 1.52, 1.65, 1.5, 1.65, 0.5, 0.95, 1.0, 0],
  grip: [0.98, 1.25, 0.98, 1.25, 1.0, 1.25, 1.02, 1.25, 0.35, 0.6, 0.55, 0],
  trigger: [0.3, 0.75, 0.98, 1.25, 1.0, 1.25, 1.02, 1.25, 0.3, 0.55, 0.5, 0],
  wide: [0.72, 0.85, 0.72, 0.85, 0.74, 0.85, 0.76, 0.88, 0.2, 0.35, 0.1, 0.03],
  ball: [0.42, 0.55, 0.4, 0.52, 0.42, 0.55, 0.45, 0.6, 0.15, 0.35, -0.1, 0.12],
  point: [0.02, 0.06, 1.5, 1.6, 1.52, 1.6, 1.5, 1.6, 0.5, 0.9, 0.95, 0],
  loser: [0.0, 0.03, 1.5, 1.6, 1.52, 1.6, 1.5, 1.6, -0.35, -0.1, -0.75, 0],
  thumb: [1.5, 1.65, 1.52, 1.65, 1.52, 1.65, 1.5, 1.65, -0.45, -0.25, -0.35, 0],
  pinch: [0.75, 0.95, 0.5, 0.6, 0.35, 0.5, 0.25, 0.4, 0.35, 0.5, 0.75, 0.04],
  flick: [1.35, 1.7, 0.4, 0.5, 0.3, 0.45, 0.25, 0.4, 0.5, 0.75, 0.9, 0.05],
  claw: [0.5, 1.0, 0.45, 1.0, 0.45, 1.0, 0.5, 1.0, 0.1, 0.6, -0.2, 0.16],
  hook: [1.15, 1.35, 1.15, 1.35, 1.15, 1.35, 1.15, 1.35, 0.1, 0.2, -0.05, 0],
} as const satisfies Record<string, readonly number[]>;
export type FingerPose = keyof typeof POSES;

const UP = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3(), elbow = new THREE.Vector3(), pole = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
const basis = new THREE.Matrix4();

function aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, upHint: THREE.Vector3) {
  a.subVectors(from, to).normalize();
  b.crossVectors(upHint, a);
  if (b.lengthSq() < 1e-5) b.crossVectors(UP, a).x += 1e-3;
  b.normalize(); up.crossVectors(a, b);
  basis.makeBasis(b, up, a);
  o.position.copy(from); o.quaternion.setFromRotationMatrix(basis);
}

/** Рука: куда поставить кисть, решает анимация; локоть и плечо подстраиваются сами. */
export class Arm {
  readonly group = new THREE.Group();
  readonly pos = new THREE.Vector3(); readonly quat = new THREE.Quaternion();
  readonly side: 1 | -1;
  /** Точка хвата в ладони — сюда кладём то, что рука несёт. */
  readonly palm = new THREE.Object3D();
  readonly shoulder = new THREE.Vector3();
  /** Палец на спуске и барабанящие пальцы, 0..1. */
  curl = 0; tap = 0;
  private bones: THREE.Bone[] = []; private skin: THREE.SkinnedMesh | null = null;
  private pose = Float32Array.from(POSES.rest); private target: readonly number[] = POSES.rest;
  private plan!: ArmPlan;
  constructor(left: boolean, private material: UberMaterial) {
    this.side = left ? -1 : 1;
    if (left) this.shoulder.set(-0.2, -0.52, -0.16); else this.shoulder.set(0.27, -0.42, -0.04);
    this.palm.position.set(GRIP_AT.x * this.side, GRIP_AT.y, GRIP_AT.z);
  }

  dress(hero: HeroId, team: TeamId) {
    if (this.skin) { this.group.remove(this.skin); this.skin.geometry.dispose(); this.skin.skeleton.dispose(); }
    const s = this.side, def = HEROES[hero];
    const plan = this.plan = dressArm(def, TEAMS[team].color, s);
    const mk = (parent: THREE.Object3D | null, x: number, y: number, z: number) => { const o = new THREE.Bone(); o.position.set(x, y, z); parent?.add(o); return o; };
    const upper = mk(null, 0, 0, FORE + UPPER), fore = mk(null, 0, 0, FORE), hand = mk(null, 0, 0, 0);
    this.bones = [upper, fore, hand];
    const f = new Forge();
    for (const fg of plan.fingers) {
      const b0 = mk(hand, fg.x * s, fg.y, fg.z), b1 = mk(b0, 0, 0, -fg.len[0]), b2 = mk(b1, 0, 0, -fg.len[1]);
      if (fg.thumb) b0.quaternion.copy(thumbRest(s));
      b0.userData.rest = b0.quaternion.clone();
      this.bones.push(b0, b1, b2);
    }
    const holder = new THREE.Group(); holder.add(upper, fore, hand); holder.updateMatrixWorld(true);
    // Пальцы — гнутые трубки: у суставов вершины делят вес между соседними костями.
    plan.fingers.forEach((fg, i) => {
      const k = 3 + i * 3, [l0, l1, l2] = fg.len, L = l0 + l1 + l2, inv = new THREE.Matrix4().copy(this.bones[k].matrixWorld).invert(), v = new THREE.Vector3();
      f.pre = this.bones[k].matrixWorld;
      const j = 0.011, w = (z: number, at: number) => Math.max(0, Math.min(1, (z - at + j) / (2 * j)));
      const skin = (p: THREE.Vector3): [number, number, number] => {
        const z = -v.copy(p).applyMatrix4(inv).z;
        if (z < l0 - j) { const t = Math.max(0, Math.min(1, (0.004 - z) / 0.014)); return [k, 2, t * 0.6]; }
        if (z < l0 + l1 - j) return [k, k + 1, w(z, l0)];
        return [k + 1, k + 2, w(z, l0 + l1)];
      };
      const r = fg.r, tip = fg.tip ?? 0.9;
      const prof: number[][] = [[r * 0.75, 0.012], [r, 0], [r * 0.98, -l0 + j], [r * 1.04, -l0], [r * 0.98, -l0 - j], [r * 0.95, -l0 - l1 + j * 0.8], [r * 0.99, -l0 - l1], [r * 0.95, -l0 - l1 - j * 0.8], [r * tip, -L + r * 0.75], [r * tip * 0.78, -L + r * 0.25], [r * tip * 0.4, -L], [0.0004, -L - r * 0.08]];
      const o: Opt = { skin, rough: plan.rough, sx: fg.flat ?? 1, sy: fg.wide ?? 1 };
      f.lathe(prof, fg.color, 0, 0, 0, o, 9);
      plan.finger?.(f, i, fg, skin, s);
    });
    f.pre = null;
    plan.build(f, { hand: () => [2, 2, 0], fore: () => [1, 1, 0], upper: () => [0, 0, 0], wrist: (p) => [2, 1, Math.max(0, Math.min(1, p.z / 0.035))] }, s);
    const g = f.build();
    const m = this.skin = new THREE.SkinnedMesh(g, this.material);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    holder.updateMatrixWorld(true);
    // Кости лежат рядом с мешем в группе руки, а не внутри него: матрицы привязки уже в её координатах.
    this.group.clear(); this.group.add(upper, fore, hand, m);
    m.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4());
    hand.add(this.palm);
  }

  fingers(p: FingerPose) { this.target = POSES[p]; }

  update(dt: number, t = 0) {
    const [upper, fore, hand] = this.bones;
    hand.position.copy(this.pos); hand.quaternion.copy(this.quat);
    // Локоть вниз и наружу; плечо подтягивается, если до цели не достать.
    dir.subVectors(this.pos, this.shoulder);
    const max = (FORE + UPPER) * 0.985;
    let d = dir.length();
    if (d > max) { this.tmpShoulder.copy(this.shoulder).addScaledVector(dir, (d - max) / d); d = max; } else this.tmpShoulder.copy(this.shoulder);
    d = Math.max(d, 0.08);
    dir.normalize();
    const x = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d), h = Math.sqrt(Math.max(0, UPPER * UPPER - x * x));
    pole.set(0.3 * this.side, -1, -0.25).addScaledVector(dir, -(0.3 * this.side * dir.x - dir.y - 0.25 * dir.z)).normalize();
    elbow.copy(this.tmpShoulder).addScaledVector(dir, x).addScaledVector(pole, h);
    pole.set(0, 1, 0).applyQuaternion(this.quat);
    aim(fore, elbow, this.pos, pole);
    aim(upper, this.tmpShoulder, elbow, pole);
    const P = this.pose, T = this.target, s = this.side;
    for (let i = 0; i < 12; i++) P[i] = damp(P[i], T[i], 20, dt);
    const n = this.plan.fingers.length;
    for (let i = 0; i < n; i++) {
      const fg = this.plan.fingers[i], b0 = this.bones[3 + i * 3], b1 = this.bones[4 + i * 3], b2 = this.bones[5 + i * 3];
      if (fg.thumb) {
        E.set(-P[8], 0, P[10] * 0.35 * s); q1.setFromEuler(E);
        b0.quaternion.copy(b0.userData.rest as THREE.Quaternion);
        // Прижатие: большой палец обходит ладонь вокруг оси предплечья.
        q2.setFromAxisAngle(Z, P[10] * 0.75 * s); b0.quaternion.premultiply(q2).multiply(q1);
        b1.rotation.set(-P[9] * 0.6, 0, 0); b2.rotation.set(-P[9], 0, 0);
      } else {
        const k = fg.pose, c0 = P[k * 2], c1 = P[k * 2 + 1], trig = k === 0 ? this.curl : 0, stiff = this.plan.curl;
        const tap = this.tap ? this.tap * 0.22 * Math.max(0, Math.sin(t * 13 - i * 0.8)) : 0;
        b0.rotation.set((1.5 - i) * P[11] * 1.1 + fg.lean, (c0 + trig * 0.25 - tap) * stiff * s, 0, 'YXZ');
        b1.rotation.set(0, (c1 + trig * 0.5) * stiff * s, 0); b2.rotation.set(0, c1 * 0.62 * stiff * s, 0);
      }
    }
  }
  private tmpShoulder = new THREE.Vector3();
}
const E = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);

/** Большой палец смотрит вверх-вперёд, ноготь — наружу от ладони. */
function thumbRest(s: number): THREE.Quaternion {
  const z = new THREE.Vector3(0.3 * s, -0.66, 0.69).normalize(), y = new THREE.Vector3(0.75 * s, 0.6, 0.25);
  y.addScaledVector(z, -y.dot(z)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
