/**
 * Скелет в координатах героя (корень — точка ног, −Z вперёд): прямая кинематика корпуса и двухкостная инверсная
 * для ног и рук. Матрицы сцены не нужны: всё считается своими кватернионами и пишется в суставы один раз за кадр.
 */
import * as THREE from 'three';
import type { HeroRig, JointName } from '../../contracts';
import { C, type Pose } from './pose';

const V = THREE.Vector3, Q = THREE.Quaternion;
type Vec = THREE.Vector3;
type Quat = THREE.Quaternion;

const AX = new V(1, 0, 0), AY = new V(0, 1, 0);
const tx = new V(), ty = new V(), tz = new V(), td = new V(), tp = new V(), tt = new V(), tend = new V();
const ga = new V(), gb = new V();
const qa = new Q(), qb = new Q(), qc = new Q(), ID = new Q(), basis = new THREE.Matrix4();

/** Кватернион из наклона, разворота и крена в порядке YXZ. */
export function quat(out: Quat, p: number, w: number, r: number): Quat {
  const c1 = Math.cos(p / 2), s1 = Math.sin(p / 2), c2 = Math.cos(w / 2), s2 = Math.sin(w / 2), c3 = Math.cos(r / 2), s3 = Math.sin(r / 2);
  return out.set(s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3);
}

/** Поворот, у которого ось Y смотрит против dir, а X — вдоль hinge (он обязан быть перпендикулярен dir). */
function frame(out: Quat, dir: Vec, hinge: Vec): Quat {
  ty.copy(dir).negate(); tx.copy(hinge); tz.crossVectors(tx, ty);
  return out.setFromRotationMatrix(basis.makeBasis(tx, ty, tz));
}
function restInverse(offset: Vec): Quat {
  const dir = offset.clone().normalize();
  const hinge = AX.clone().addScaledVector(dir, -dir.x).normalize();
  return frame(new Q(), dir, hinge).invert();
}

/** Цель для ладони: точка, куда смотрит локоть, скрутка предплечья и изгиб кисти. Всё в координатах героя. */
export class HandGoal {
  readonly p = new V();
  readonly pole = new V(0, 0, 1);
  twist = 0; hp = 0; hw = 0; hr = 0;
  /** Желаемый поворот кисти (например, по рукояти) и его вес; лишнее сверх гибкости запястья отбрасывается. */
  readonly q = new Q();
  qw = 0;
  constructor(private readonly root: Vec, private readonly side: number) {}
  /** Плавно увести цель к новой точке — по дуге вокруг плеча, а не напрямик сквозь него. */
  mix(p: Vec, w: number): this {
    if (w >= 0.999) { this.p.copy(p); return this; }
    if (w <= 0) return this;
    const { root } = this, a = ga.subVectors(this.p, root), b = gb.subVectors(p, root), ra = a.length(), rb = b.length();
    if (ra < 0.02 || rb < 0.02) { this.p.lerp(p, w); return this; }
    a.divideScalar(ra); b.divideScalar(rb);
    // Почти встречные направления: обходим плечо снаружи и чуть спереди.
    const apart = Math.max(0, 0.35 - a.dot(b)) * w * (1 - w) * 2.2;
    a.multiplyScalar(1 - w).addScaledVector(b, w);
    a.x += this.side * 0.8 * apart; a.y -= 0.15 * apart; a.z -= 0.6 * apart;
    this.p.copy(root).addScaledVector(a.normalize(), ra + (rb - ra) * w);
    return this;
  }
  aimElbow(x: number, y: number, z: number, w: number): this {
    this.pole.lerp(tp.set(x, y, z).normalize(), w); return this;
  }
  wrist(twist: number, hp: number, hw: number, hr: number, w: number): this {
    this.qw *= 1 - w;
    this.twist += (twist - this.twist) * w; this.hp += (hp - this.hp) * w; this.hw += (hw - this.hw) * w; this.hr += (hr - this.hr) * w;
    return this;
  }
  orient(q: Quat, w: number): this {
    if (this.qw < 0.01) this.q.copy(q); else this.q.slerp(q, w);
    this.qw += (1 - this.qw) * w;
    return this;
  }
}

class Limb {
  readonly a: number;
  b: number;
  readonly restUp: Quat;
  readonly restLow: Quat;
  readonly qUp = new Q();
  readonly qLow = new Q();
  /** Сустав крепления, середина (локоть, колено) и конец. */
  readonly root = new V();
  readonly mid = new V();
  readonly end = new V();
  /** Куда смотрел локоть или колено в прошлом кадре и в этом: сустав не перескакивает на другую сторону за один кадр. */
  private readonly bend = new V();
  private readonly was = new V();
  private known = false;
  constructor(up: Vec, low: Vec) {
    this.a = up.length(); this.b = low.length();
    if (this.a < 0.02 || this.b < 0.02) throw new Error(`ANIM_RIG_LIMB: слишком короткая кость (${this.a.toFixed(3)} и ${this.b.toFixed(3)} м)`);
    this.restUp = restInverse(up); this.restLow = restInverse(low);
  }
  commit(): void { this.was.copy(this.bend); this.known = true; }
  forget(): void { this.known = false; }
  /**
   * sign: +1 — рука (сгиб вперёд), −1 — нога (сгиб назад). turn — на сколько радиан сустав может провернуться за кадр.
   * floor — ниже этой высоты колено не опускать, а отводить в сторону out (−1 влево, +1 вправо).
   */
  solve(target: Vec, pole: Vec, sign: number, turn: number, floor = -9, out = 0): void {
    const { a, b, root } = this;
    td.subVectors(target, root);
    let len = td.length();
    if (len < 1e-4) { td.set(0, -1, 0); len = 1e-4; } else td.divideScalar(len);
    const L = Math.min(Math.max(len, Math.abs(a - b) + 0.06), (a + b) * 0.9985);
    const cos = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L)));
    tp.copy(pole).addScaledVector(td, -pole.dot(td));
    if (tp.lengthSq() < 1e-6) tp.set(0, 0, sign).addScaledVector(td, -td.z * sign);
    tp.normalize();
    if (this.known) {
      tz.copy(this.was).addScaledVector(td, -this.was.dot(td));
      if (tz.lengthSq() > 0.01) {
        tz.normalize(); tx.crossVectors(td, tz);
        const a1 = Math.atan2(tp.dot(tx), tp.dot(tz));
        if (Math.abs(a1) > turn) { const a2 = Math.sign(a1) * turn; tp.copy(tz).multiplyScalar(Math.cos(a2)).addScaledVector(tx, Math.sin(a2)); }
      }
    }
    if (floor > -9) {
      // Окружность колена вокруг оси «бедро — щиколотка»: сдвигаемся по ней вбок, пока не поднимемся над полом.
      const sin = Math.sqrt(1 - cos * cos) * a, up = Math.sqrt(Math.max(0, 1 - td.y * td.y)), need = up > 0.05 && sin > 0.01 ? (floor - root.y - td.y * a * cos) / (sin * up) : -1, c = tp.y / Math.max(0.05, up);
      if (need > c) {
        const k = Math.min(1, need), s2 = Math.sqrt(1 - k * k);
        ty.set(0, 1, 0).addScaledVector(td, -td.y).normalize(); tx.crossVectors(td, ty);
        tp.copy(ty).multiplyScalar(k).addScaledVector(tx, s2 * (Math.sign(tx.x * out) || 1));
      }
    }
    this.bend.copy(tp);
    this.end.copy(root).addScaledVector(td, L);
    this.mid.copy(root).addScaledVector(td, a * cos).addScaledVector(tp, a * Math.sqrt(1 - cos * cos));
    // Ось сгиба: у руки pole × dir, у ноги наоборот.
    tend.crossVectors(tp, td).multiplyScalar(sign);
    tt.subVectors(this.mid, root).normalize(); frame(this.qUp, tt, tend).multiply(this.restUp);
    tt.subVectors(this.end, this.mid).normalize(); frame(this.qLow, tt, tend).multiply(this.restLow);
  }
}

export interface Side { shoulder: JointName; elbow: JointName; hand: JointName; hip: JointName; knee: JointName; foot: JointName }
const SIDES: readonly [Side, Side] = [
  { shoulder: 'shoulderL', elbow: 'elbowL', hand: 'handL', hip: 'hipL', knee: 'kneeL', foot: 'footL' },
  { shoulder: 'shoulderR', elbow: 'elbowR', hand: 'handR', hip: 'hipR', knee: 'kneeR', foot: 'footR' },
];
export const LEFT = 0, RIGHT = 1;
const ALL: readonly JointName[] = ['hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'handL', 'shoulderR', 'elbowR', 'handR', 'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR'];

/** Длина стопы от щиколотки до носка и до пятки: нужны, чтобы при перекате подошва не уходила в пол. */
const TOE = 0.15, HEEL = 0.07;
/** Ниже этого колено не опускается: радиус штанины. */
const KNEE = 0.085;
/** Предел изгиба кисти, радианы. */
const WRIST = 0.95;
/** Предел вытягивания носка, радианы. */
const ANKLE = 0.95;
/** Длины ноги и руки «среднего» героя: в них заданы все позы. */
export const LEG = 0.72, ARM = 0.51;

export class Skeleton {
  readonly qHips = new Q(); readonly qSpine = new Q(); readonly qChest = new Q(); readonly qNeck = new Q(); readonly qHead = new Q();
  readonly pHips = new V(); readonly pSpine = new V(); readonly pChest = new V(); readonly pNeck = new V(); readonly pHead = new V();
  /** Середина между плечами — начало координат прицельной системы. */
  readonly pMid = new V();
  readonly arms: readonly [Limb, Limb];
  readonly legs: readonly [Limb, Limb];
  readonly goals: readonly [HandGoal, HandGoal];
  readonly qHand: readonly [Quat, Quat] = [new Q(), new Q()];
  readonly palm: readonly [Vec, Vec] = [new V(), new V()];
  /** Во сколько раз ноги и руки длиннее «средних». */
  readonly legK: number;
  readonly armK: number;
  readonly ankleH: number;
  readonly hipH: number;
  readonly legLen: number;
  /** Стопы в исходной позе. */
  readonly restFoot: readonly [Vec, Vec];
  private readonly palmOff: readonly [Vec, Vec];
  private readonly qLook = new Q();
  private turn = 9;
  private readonly twistNow = [0, 0];
  private readonly wristWas: readonly [Quat, Quat] = [new Q(), new Q()];
  /** 9 — «ещё не было кадра». */
  private readonly twistWas = [9, 9];

  constructor(readonly rig: HeroRig) {
    const r = rig.rest;
    this.arms = [new Limb(r.elbowL, r.handL), new Limb(r.elbowR, r.handR)];
    this.goals = [new HandGoal(this.arms[0].root, -1), new HandGoal(this.arms[1].root, 1)];
    this.legs = [new Limb(r.kneeL, r.footL), new Limb(r.kneeR, r.footR)];
    // Ладонь: предплечье удлиняем до точки хвата, иначе запястье сидело бы внутри рукояти.
    this.palmOff = [rig.gripL.position.clone(), rig.gripR.position.clone()];
    this.legLen = this.legs[0].a + this.legs[0].b;
    this.legK = this.legLen / LEG;
    this.armK = (this.arms[1].a + this.arms[1].b) / ARM;
    this.restFoot = [LEFT, RIGHT].map((i) => {
      const s = SIDES[i];
      return new V().add(r.hips).add(r[s.hip]).add(r[s.knee]).add(r[s.foot]);
    }) as unknown as [Vec, Vec];
    this.ankleH = this.restFoot[0].y;
    this.hipH = r.hips.y + r.hipL.y;
  }

  /** Начало и конец кадра: между ними суставы могут решаться несколько раз. */
  begin(dt: number): void { this.turn = dt * 26; }
  commit(): void {
    for (let i = 0; i < 2; i++) { this.twistWas[i] = this.twistNow[i]; this.wristWas[i].copy(this.rig.joints[SIDES[i].hand].quaternion); }
    for (const l of this.arms) l.commit(); for (const l of this.legs) l.commit();
  }

  reset(): void {
    this.twistWas.fill(9); for (const l of this.arms) l.forget(); for (const l of this.legs) l.forget();
    for (const n of ALL) { const j = this.rig.joints[n]; j.position.copy(this.rig.rest[n]); j.quaternion.identity(); j.scale.set(1, 1, 1); }
  }

  /** Корпус и голова. lookP — куда смотреть по вертикали. */
  torso(p: Pose, lookP: number): void {
    const { joints: j, rest: r } = this.rig, k = this.legK;
    j.hips.position.set(r.hips.x + p[C.hx] * k, r.hips.y + p[C.hy] * k, r.hips.z + p[C.hz] * k);
    quat(this.qHips, p[C.hp], p[C.hw], p[C.hr]); j.hips.quaternion.copy(this.qHips); this.pHips.copy(j.hips.position);
    quat(j.spine.quaternion, p[C.sp], p[C.sw], p[C.sr]);
    this.pSpine.copy(r.spine).applyQuaternion(this.qHips).add(this.pHips); this.qSpine.multiplyQuaternions(this.qHips, j.spine.quaternion);
    quat(j.chest.quaternion, p[C.cp], p[C.cw], p[C.cr]);
    this.pChest.copy(r.chest).applyQuaternion(this.qSpine).add(this.pSpine); this.qChest.multiplyQuaternions(this.qSpine, j.chest.quaternion);

    // Голова: своя поза на шее, но при look=1 держит направление взгляда, как бы ни крутился корпус.
    quat(j.neck.quaternion, p[C.np], p[C.nw], p[C.nr]); quat(j.head.quaternion, p[C.dp], p[C.dw], p[C.dr]);
    this.qNeck.multiplyQuaternions(this.qChest, j.neck.quaternion); this.qHead.multiplyQuaternions(this.qNeck, j.head.quaternion);
    const look = p[C.look];
    if (look > 0.001) {
      quat(this.qLook, lookP, 0, 0).multiply(j.neck.quaternion).multiply(j.head.quaternion);
      this.qHead.slerp(this.qLook, look);
      qa.copy(this.qChest).slerp(this.qHead, 0.45); this.qNeck.slerp(qa, look);
      j.neck.quaternion.copy(qb.copy(this.qChest).invert()).multiply(this.qNeck);
      j.head.quaternion.copy(qb.copy(this.qNeck).invert()).multiply(this.qHead);
    }
    this.pNeck.copy(r.neck).applyQuaternion(this.qChest).add(this.pChest);
    this.pHead.copy(r.head).applyQuaternion(this.qNeck).add(this.pNeck);
    this.arms[0].root.copy(r.shoulderL).applyQuaternion(this.qChest).add(this.pChest);
    this.arms[1].root.copy(r.shoulderR).applyQuaternion(this.qChest).add(this.pChest);
    this.pMid.addVectors(this.arms[0].root, this.arms[1].root).multiplyScalar(0.5);
    for (let i = 0; i < 2; i++) this.legs[i].root.copy(r[SIDES[i].hip]).applyQuaternion(this.qHips).add(this.pHips);
  }

  /** Ноги: стопы стоят там, где велит поза; при наклоне стопа перекатывается через носок или пятку. */
  leg(i: 0 | 1, p: Pose): void {
    const o = i === LEFT ? C.lx : C.rx, k = this.legK, leg = this.legs[i], s = SIDES[i], j = this.rig.joints, f = this.restFoot[i];
    const pitch = p[o + 3], yaw = p[o + 4], sin = Math.sin(pitch), cos = Math.cos(pitch), ah = this.ankleH;
    const low = Math.min(-ah * cos + TOE * k * sin, -ah * cos - HEEL * k * sin);
    const roll = pitch < 0 ? -TOE * k + ah * sin + TOE * k * cos : 0;
    tt.set(f.x + p[o] * k + Math.sin(yaw) * roll, p[o + 1] * k - low, f.z + p[o + 2] * k + Math.cos(yaw) * roll);
    tt.y = Math.min(tt.y, Math.max(-low, leg.root.y - 0.25 * k + Math.hypot(tt.x - leg.root.x, tt.z - leg.root.z)));
    const out = (i === LEFT ? 1 : -1) * p[o + 6], dir = yaw * 0.7 + p[C.hw] * 0.3 + out;
    new0.set(-Math.sin(dir), 0.3, -Math.cos(dir));
    leg.solve(tt, new0, -1, this.turn, KNEE, i === LEFT ? -1 : 1);
    quat(qa, pitch, yaw, p[o + 5]);
    j[s.hip].quaternion.copy(qb.copy(this.qHips).invert()).multiply(leg.qUp);
    j[s.knee].quaternion.copy(qb.copy(leg.qUp).invert()).multiply(leg.qLow);
    const foot = j[s.foot].quaternion.copy(qb.copy(leg.qLow).invert()).multiply(qa);
    // Носок тянется, но не складывается к икре: иначе на махе назад подошва прошивает штанину.
    const bend = 2 * Math.atan2(foot.x, foot.w), over = (bend > Math.PI ? bend - Math.PI * 2 : bend) + ANKLE;
    if (over < 0) foot.premultiply(qa.setFromAxisAngle(AX, -over));
  }

  /** Руки из прямых углов позы → цели для ладоней: дальше слои двигают уже точки. */
  armGoal(i: 0 | 1, p: Pose): void {
    const o = i === LEFT ? C.Lp : C.Rp, arm = this.arms[i], g = this.goals[i], r = this.rig.rest, s = SIDES[i];
    quat(qa, p[o], p[o + 1], p[o + 2]); qa.premultiply(this.qChest);
    tt.copy(r[s.elbow]).applyQuaternion(qa).add(arm.root);
    qb.setFromAxisAngle(AX, Math.max(0.02, p[o + 3])).premultiply(qa);
    g.p.copy(r[s.hand]).add(this.palmOff[i]).applyQuaternion(qb).add(tt);
    // Локоть там, куда его ставят углы; небольшой запас назад спасает почти прямую руку.
    g.pole.addVectors(arm.root, g.p).multiplyScalar(-0.5).add(tt).multiplyScalar(8).add(tz.set(0, 0, 0.25).applyQuaternion(qa)).normalize();
    g.twist = p[o + 4]; g.hp = p[o + 5]; g.hw = p[o + 6]; g.hr = p[o + 7];
  }

  /** Предплечье докручивается с конечной скоростью: иначе на границе оборота кисть мигает. */
  private ease(i: 0 | 1, twist: number): number { const from = this.twistWas[i], d = twist - from; return from > 8 || Math.abs(d) < this.turn ? twist : from + Math.sign(d) * this.turn; }

  arm(i: 0 | 1): void {
    const arm = this.arms[i], g = this.goals[i], s = SIDES[i], j = this.rig.joints, off = this.palmOff[i];
    const wrist = j[s.hand].quaternion;
    quat(wrist, g.hp, g.hw, g.hr);
    // Две итерации: положение ладони зависит от направления предплечья, а оно — от положения ладони.
    tend2.copy(g.p);
    // Ладонь не проходит сквозь собственное плечо: на полпути между двумя позами обводим её спереди.
    td.subVectors(tend2, arm.root);
    const near = 0.24 * this.armK - td.length();
    if (near > 0) { td.add(tp.set(0, -0.35, -1).applyQuaternion(this.qChest).multiplyScalar(near * 1.4)).setLength(0.24 * this.armK); tend2.addVectors(arm.root, td); }
    tend3.copy(tend2);
    for (let n = 0; n < 3; n++) {
      arm.solve(tend2, g.pole, 1, this.turn);
      let twist = g.twist;
      if (g.qw > 0.001) {
        // Скрутку вокруг предплечья отдаём предплечью, остаток — запястью в пределах его гибкости.
        qb.copy(arm.qLow).invert().multiply(g.q);
        if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
        const tw = 2 * Math.atan2(qb.y, qb.w), lim = Math.max(-1.9, Math.min(1.9, tw));
        twist += (lim - twist) * g.qw;
        qc.setFromAxisAngle(AY, -tw).premultiply(qb);
        const bend = 2 * Math.acos(Math.min(1, Math.abs(qc.w)));
        if (bend > WRIST) qc.slerp(ID, 1 - WRIST / bend);
        // Порядок «скрутка, потом сгиб»: сгиб переносим в скрученную систему.
        twist = this.ease(i, twist);
        qa.setFromAxisAngle(AY, lim); qb.copy(qa).invert().multiply(qc).multiply(qa);
        quat(wrist, g.hp, g.hw, g.hr).slerp(qb, g.qw);
      } else twist = this.ease(i, twist);
      this.twistNow[i] = twist;
      if (this.twistWas[i] < 8) { const was = this.wristWas[i], jump = 2 * Math.acos(Math.min(1, Math.abs(was.dot(wrist)))); if (jump > this.turn) wrist.copy(qb.copy(was).slerp(wrist, this.turn / jump)); }
      qa.setFromAxisAngle(AY, twist).premultiply(arm.qLow);
      this.qHand[i].multiplyQuaternions(qa, wrist);
      this.palm[i].copy(off).applyQuaternion(this.qHand[i]).add(arm.end);
      if (n < 2) tend2.add(tend3).sub(this.palm[i]);
    }
    j[s.shoulder].quaternion.copy(qb.copy(this.qChest).invert()).multiply(arm.qUp);
    j[s.elbow].quaternion.copy(qb.copy(arm.qUp).invert()).multiply(qa);
  }

  /** Точки в системах отдельных частей тела; единицы — метры, руки у всех примерно одинаковые. */
  fromChest(out: Vec, x: number, y: number, z: number): Vec { return out.set(x, y, z).applyQuaternion(this.qChest).add(this.pMid); }
  fromHips(out: Vec, x: number, y: number, z: number): Vec { return out.set(x, y, z).applyQuaternion(this.qHips).add(this.pHips); }
  fromHead(out: Vec, x: number, y: number, z: number): Vec { return out.set(x, y, z).applyQuaternion(this.qHead).add(this.pHead); }
}
const new0 = new V(), tend2 = new V(), tend3 = new V();
