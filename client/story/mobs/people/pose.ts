/**
 * Поза моба: куда тянутся суставы (сглаживается) и мгновенные добавки (шаг, дрожь, вздрагивание).
 * Ноги и, если нужно, руки ставятся в точку: стопа не едет по полу, ладонь не отстаёт от рукояти.
 */
import * as THREE from 'three';
import type { Frame } from './figure';

export const J = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, shoulderL: 5, elbowL: 6, handL: 7, shoulderR: 8, elbowR: 9, handR: 10 } as const;
export const JOINT_NAMES = Object.keys(J) as (keyof typeof J)[];
const N = JOINT_NAMES.length, HIPS = N * 3, FEET = HIPS + 3, SIZE = FEET + 10;

export type Vec = { x: number; y: number; z: number };
export type Side01 = 0 | 1;

const a = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), pole = new THREE.Vector3(), el = new THREE.Vector3();
const q = new THREE.Quaternion(), tw = new THREE.Quaternion(), hq = new THREE.Quaternion(), inv = new THREE.Quaternion(), eu = new THREE.Euler();

export class Pose {
  private readonly to = new Float32Array(SIZE); private readonly now = new Float32Array(SIZE); private readonly plus = new Float32Array(SIZE);
  private readonly joints: THREE.Object3D[]; private readonly legs: THREE.Object3D[][]; private readonly hipAt: THREE.Vector3[]; private readonly shoulderAt: THREE.Vector3[];
  private readonly hipsAt: THREE.Vector3; private readonly spineAt: THREE.Vector3; private readonly chestAt: THREE.Vector3;
  private readonly thigh: number; private readonly shin: number; private readonly upper: number; private readonly fore: number; private readonly ankle: number;
  /** Куда тянется ладонь (в системе модели), насколько строго и куда смотрит локоть. */
  readonly grab = [0, 1].map(() => ({ at: new THREE.Vector3(), w: 0, pole: new THREE.Vector3(0, -1, 0.4) }));
  /** Где грудь в системе модели: пригодится деталям, которые живут отдельно. */
  readonly chestPos = new THREE.Vector3(); readonly chestQ = new THREE.Quaternion();
  private fresh = true;

  constructor(bone: (n: string) => THREE.Object3D, f: Frame) {
    this.joints = JOINT_NAMES.map(bone);
    for (const j of this.joints) j.rotation.order = 'YXZ';
    this.legs = ['L', 'R'].map((k) => [bone(`hip${k}`), bone(`knee${k}`), bone(`foot${k}`)]);
    for (const l of this.legs) l[0].rotation.order = 'ZXY';
    this.hipAt = this.legs.map((l) => l[0].position.clone());
    this.shoulderAt = [J.shoulderL, J.shoulderR].map((i) => this.joints[i].position.clone());
    this.hipsAt = this.joints[J.hips].position.clone(); this.spineAt = this.joints[J.spine].position.clone(); this.chestAt = this.joints[J.chest].position.clone();
    this.thigh = f.hipY - f.kneeY; this.shin = f.kneeY - f.footY; this.upper = f.shoulderY - f.elbowY; this.fore = f.elbowY - f.handY + 0.1; this.ankle = f.footY;
  }
  begin(): void { this.to.fill(0); this.plus.fill(0); this.grab[0].w = this.grab[1].w = 0; }
  /** Поза сустава: x — вперёд-назад (плюс поднимает руку вперёд, корпус отклоняет назад), y — разворот влево, z — крен. */
  j(i: number, x: number, y = 0, z = 0): this { const o = this.to, k = i * 3; o[k] = x; o[k + 1] = y; o[k + 2] = z; return this; }
  /** Сдвинуть уже заданную позу. */
  m(i: number, x: number, y = 0, z = 0): this { const o = this.to, k = i * 3; o[k] += x; o[k + 1] += y; o[k + 2] += z; return this; }
  /** Мгновенная добавка поверх сглаживания. */
  add(i: number, x: number, y = 0, z = 0): this { const o = this.plus, k = i * 3; o[k] += x; o[k + 1] += y; o[k + 2] += z; return this; }
  /** Обе руки зеркально: raise — вперёд, out — в стороны, twist — внутрь, bend — локоть. */
  arms(raise: number, out: number, bend: number, twist = 0): this { this.arm(0, raise, out, bend, twist); return this.arm(1, raise, out, bend, twist); }
  arm(side: Side01, raise: number, out: number, bend: number, twist = 0): this {
    const s = side ? 1 : -1, i = side ? J.shoulderR : J.shoulderL;
    this.j(i, raise, s * twist, s * out); return this.j(i + 1, bend);
  }
  hips(x: number, y: number, z: number): this { const o = this.to; o[HIPS] = x; o[HIPS + 1] = y; o[HIPS + 2] = z; return this; }
  hipsAdd(x: number, y: number, z: number): this { const o = this.plus; o[HIPS] += x; o[HIPS + 1] += y; o[HIPS + 2] += z; return this; }
  /** Стопа: место на полу, подъём, наклон носка (плюс — вверх), разворот. */
  foot(side: Side01, x: number, y: number, z: number, pitch = 0, yaw = 0): this { return this.feet(this.to, side, x, y, z, pitch, yaw, false); }
  footAdd(side: Side01, x: number, y: number, z: number, pitch = 0, yaw = 0): this { return this.feet(this.plus, side, x, y, z, pitch, yaw, true); }
  private feet(o: Float32Array, side: number, x: number, y: number, z: number, p: number, w: number, sum: boolean): this {
    const k = FEET + side * 5, b = sum ? 1 : 0;
    o[k] = o[k] * b + x; o[k + 1] = o[k + 1] * b + y; o[k + 2] = o[k + 2] * b + z; o[k + 3] = o[k + 3] * b + p; o[k + 4] = o[k + 4] * b + w;
    return this;
  }

  apply(dt: number, rate: number): void {
    const { now, to, plus, joints } = this, k = this.fresh ? 1 : 1 - Math.exp(-rate * dt);
    this.fresh = false;
    for (let i = 0; i < SIZE; i++) now[i] += (to[i] - now[i]) * k;
    for (let i = 0; i < N; i++) { const o = i * 3; joints[i].rotation.set(now[o] + plus[o], now[o + 1] + plus[o + 1], now[o + 2] + plus[o + 2]); }
    const hips = joints[J.hips];
    hips.position.set(this.hipsAt.x + now[HIPS] + plus[HIPS], this.hipsAt.y + now[HIPS + 1] + plus[HIPS + 1], this.hipsAt.z + now[HIPS + 2] + plus[HIPS + 2]);
    // Где оказалась грудь.
    this.chestQ.copy(hips.quaternion);
    this.chestPos.copy(this.spineAt).applyQuaternion(this.chestQ).add(hips.position);
    this.chestQ.multiply(joints[J.spine].quaternion);
    this.chestPos.add(a.copy(this.chestAt).applyQuaternion(this.chestQ));
    this.chestQ.multiply(joints[J.chest].quaternion);
    for (let s = 0; s < 2; s++) { this.leg(s); if (this.grab[s].w > 0.001) this.reach(s); }
  }

  /** Как повёрнута кисть в системе модели. */
  hand(side: Side01, out: THREE.Quaternion): THREE.Quaternion {
    const i = side ? J.shoulderR : J.shoulderL, { joints } = this;
    return out.copy(this.chestQ).multiply(joints[i].quaternion).multiply(joints[i + 1].quaternion).multiply(joints[i + 2].quaternion);
  }
  private leg(s: number): void {
    const { now, plus } = this, k = FEET + s * 5, [hip, knee, foot] = this.legs[s], hips = this.joints[J.hips], L1 = this.thigh, L2 = this.shin;
    const at = this.hipAt[s];
    d.set(at.x + now[k] + plus[k], this.ankle + Math.max(0, now[k + 1] + plus[k + 1]), now[k + 2] + plus[k + 2]);
    d.sub(hips.position).applyQuaternion(inv.copy(hips.quaternion).invert()).sub(at);
    const len = Math.min(L1 + L2 - 0.004, Math.max(Math.abs(L1 - L2) + 0.03, d.length()));
    const bend = Math.PI - Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2), -1, 1));
    hip.rotation.set(Math.atan2(-d.z, Math.hypot(d.x, d.y)) + Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend)), 0, Math.atan2(d.x, -d.y));
    knee.rotation.set(-bend, 0, 0);
    // Подошва держит свой наклон, что бы ни делала нога.
    q.copy(hips.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert();
    foot.quaternion.copy(q).multiply(tw.setFromEuler(eu.set(now[k + 3] + plus[k + 3], now[k + 4] + plus[k + 4], 0, 'YXZ')));
  }

  /** Плечо и локоть так, чтобы ладонь легла в точку. */
  private reach(s: number): void {
    const g = this.grab[s], i = s ? J.shoulderR : J.shoulderL, sh = this.joints[i], elbow = this.joints[i + 1], L1 = this.upper, L2 = this.fore;
    inv.copy(this.chestQ).invert();
    d.copy(g.at).sub(this.chestPos).applyQuaternion(inv).sub(this.shoulderAt[s]);
    const len = Math.min(L1 + L2 - 0.004, Math.max(Math.abs(L1 - L2) + 0.04, d.length()));
    const bend = Math.PI - Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2), -1, 1));
    d.normalize();
    e.set(0, -L1 - L2 * Math.cos(bend), -L2 * Math.sin(bend)).normalize();
    hq.setFromUnitVectors(e, d);
    // Докручиваем вокруг линии плечо — ладонь, чтобы локоть смотрел куда велено.
    el.set(0, -1, 0).applyQuaternion(hq); el.addScaledVector(d, -el.dot(d));
    pole.copy(g.pole); if (s === 0) pole.x = -pole.x; pole.applyQuaternion(inv); pole.addScaledVector(d, -pole.dot(d));
    if (el.lengthSq() > 1e-6 && pole.lengthSq() > 1e-6) {
      el.normalize(); pole.normalize();
      const angle = Math.atan2(a.crossVectors(el, pole).dot(d), el.dot(pole));
      hq.premultiply(tw.setFromAxisAngle(d, angle));
    }
    sh.quaternion.slerp(hq, g.w);
    const w = g.w, ex = elbow.rotation.x + (bend - elbow.rotation.x) * w;
    elbow.rotation.set(ex, elbow.rotation.y * (1 - w), elbow.rotation.z * (1 - w));
  }
}
