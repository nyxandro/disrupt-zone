/**
 * Рука от первого лица: один скелетный меш. Система кисти: начало — запястье, пальцы вытянуты в −Z,
 * большой палец сверху (+Y), ладонь правой руки смотрит в −X, левой — в +X («рукопожатие»).
 * Каждый сустав гнётся в два приёма: между фалангами стоит полусустав, который держит объём на сгибе.
 */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import { damp } from '../../gfx/kit';
import { ArmBuilder } from './builder';
import type { ArmMaterial } from './armMat';
import type { ArmPlan } from './heroArms';
import { BONE, Digit, type HandPlan } from './shape';
import { POSES, POSE_SIZE, THUMB, type Pose } from './poses';
import type { Reach } from './anim';

export const FORE = 0.33, UPPER = 0.32;
/** Где в кисти проходит ось зажатой рукояти. */
export const GRIP_AT = new THREE.Vector3(-0.037, 0, -0.07);

const UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const dir = new THREE.Vector3(), elbow = new THREE.Vector3(), pole = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), root = new THREE.Vector3();
const basis = new THREE.Matrix4(), E = new THREE.Euler(), q2 = new THREE.Quaternion();

function aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, upHint: THREE.Vector3) {
  a.subVectors(from, to).normalize(); b.crossVectors(upHint, a);
  if (b.lengthSq() < 1e-5) b.crossVectors(UP, a).x += 1e-3;
  b.normalize(); up.crossVectors(a, b); basis.makeBasis(b, up, a);
  o.position.copy(from); o.quaternion.setFromRotationMatrix(basis);
}

/** Добавка к сгибу трёх суставов: сжатие на отдаче, нажатый спуск, разжатие при перехвате. */
const CLENCH = [0.02, 0.035, 0.05], CLENCH_THUMB = [0, 0.05, 0.08], PULL = [0.05, 0.16, 0.2], LOOSEN = [0.2, 0.16, 0.1];
/** Сустав на изломе раздаётся вширь: сечение держит толщину. */
const crook = (o: THREE.Object3D, a: THREE.Object3D, b: THREE.Object3D, k: number) => o.scale.setScalar(1 + k * (1 - Math.abs(a.quaternion.dot(b.quaternion))));

/** Кинематика кисти без рисования: по ней же подбирается хват. */
export class HandRig {
  readonly digits: Digit[];
  readonly rest: THREE.Quaternion[]; readonly origin: THREE.Vector3[];
  constructor(readonly plan: HandPlan, readonly side: 1 | -1) {
    this.digits = plan.digits.map((d, i) => new Digit(d, i, plan.shape));
    this.origin = this.digits.map((d) => new THREE.Vector3(d.o.x * side, d.o.y, d.o.z));
    this.rest = this.digits.map((d) => { const y = d.D.clone(), z = d.A.clone().negate(); y.x *= side; z.x *= side; return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); });
  }
  /** Поворот сустава j пальца i в его кости-родителе; k — доля сгиба (полусустав берёт половину). */
  joint(i: number, j: number, P: Pose, k: number, out: THREE.Quaternion, extra = 0): THREE.Quaternion {
    const d = this.digits[i], s = this.side;
    if (d.plan.thumb) {
      if (j) return out.setFromEuler(E.set(-(P[THUMB + 2 + j] + extra) * k, 0, 0));
      const opp = P[THUMB] * k; out.setFromAxisAngle(Z, opp * s).multiply(this.rest[i]);
      return out.multiply(q2.setFromEuler(E.set(-P[THUMB + 2] * k, P[THUMB + 1] * k * s, opp * 0.55 * s, 'YXZ')));
    }
    const o = d.plan.pose * 4, c = -(P[o + j] + extra) * k;
    if (j) return out.setFromEuler(E.set(c, 0, 0));
    return out.copy(this.rest[i]).multiply(q2.setFromEuler(E.set(c, P[o + 3] * d.plan.lean * k * s, 0, 'YXZ')));
  }
}

/** Рука: куда поставить кисть, решает анимация; локоть и плечо подстраиваются сами. */
export class Arm {
  readonly group = new THREE.Group();
  readonly pos = new THREE.Vector3(); readonly quat = new THREE.Quaternion();
  readonly side: 1 | -1;
  readonly shoulder = new THREE.Vector3();
  /** Палец на спуске и барабанящие пальцы, 0..1; дыхание хвата — лёгкое перехватывание. */
  curl = 0; tap = 0; squeeze = 0;
  /** Перехват: 0 — держит, 1 — пальцы разжаты волной от мизинца. */
  loose = 0;
  /** Плечо отстаёт от поворота камеры, поэтому предплечье качается само по себе. */
  readonly drift = new THREE.Vector3();
  /** Откуда заходит рука: сдвиг плеча и сторона, куда смотрит локоть. Обычно — от бедра, локтем вниз и наружу. */
  private readonly from = new THREE.Vector3(); private readonly bow = new THREE.Vector3();
  /** Точка, где клип держит локоть, и насколько он ей подчинён. */
  private readonly pinned = new THREE.Vector3(); private pin = 0;
  rig!: HandRig;
  triangles = 0;
  private bones: THREE.Bone[] = []; private skin: THREE.SkinnedMesh | null = null;
  private pose: Pose = POSES.rest.slice(); private target: Pose = POSES.rest; private rate = 20;
  stiff = 1;
  private tmpShoulder = new THREE.Vector3();
  constructor(left: boolean, private material: ArmMaterial) {
    this.side = left ? -1 : 1;
    if (left) this.shoulder.set(-0.2, -0.52, -0.16); else this.shoulder.set(0.28, -0.42, 0.07);
    this.reach(null, 0, true);
  }

  /** Плавно увести плечо и локоть; null — обратно к бедру. */
  reach(r: Reach | null, dt: number, now = false) {
    const k = now ? 1 : 1 - Math.exp(-14 * dt);
    if (r) { this.from.lerp(a.fromArray(r.shoulder), k); this.bow.lerp(b.fromArray(r.pole), k); } else { this.from.lerp(a.set(0, 0, 0), k); this.bow.lerp(b.set(0.3 * this.side, -1, -0.25), k); }
  }

  /** Плавно увести локоть в точку to = [x, y, z, доля]; null — отпустить на обычное место. */
  hold(to: Float32Array | null, dt: number, now = false) {
    // Уводим не медленнее, чем движется сама кисть, иначе локоть отстанет и мелькнёт в кадре.
    if (to) { this.pinned.set(to[0], to[1], to[2]); this.pin = now ? to[3] : Math.min(to[3], this.pin + dt * 14); }
    else if (now || (this.pin *= Math.exp(-20 * dt)) < 0.002) this.pin = 0;
  }

  dress(plan: ArmPlan, team: TeamId) {
    if (this.skin) { this.skin.geometry.dispose(); this.skin.skeleton.dispose(); }
    const s = this.side;
    this.rig = new HandRig(plan.hand, s); this.stiff = plan.curl;
    const mk = (parent: THREE.Object3D | null, x: number, y: number, z: number) => { const o = new THREE.Bone(); o.position.set(x, y, z); parent?.add(o); return o; };
    const upper = mk(null, 0, 0, FORE + UPPER), fore = mk(null, 0, 0, FORE), wrist = mk(null, 0, 0, 0), hand = mk(null, 0, 0, 0), bend = mk(null, 0, 0, FORE);
    this.bones = [upper, fore, wrist, hand, bend];
    this.rig.digits.forEach((d, i) => {
      let parent: THREE.Object3D = hand;
      for (let j = 0; j < 3; j++) {
        const at = j ? new THREE.Vector3(0, 0, -d.plan.len[j - 1]) : this.rig.origin[i], h = mk(parent, at.x, at.y, at.z), f = mk(parent, at.x, at.y, at.z);
        if (!j) { h.quaternion.copy(this.rig.rest[i]); f.quaternion.copy(this.rig.rest[i]); }
        this.bones.push(h, f); parent = f;
      }
    });
    const out = new ArmBuilder(s); plan.build(out, this.rig.digits, TEAMS[team].color);
    this.triangles = out.triangles;
    const m = this.skin = new THREE.SkinnedMesh(out.build(), this.material);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    // Кости лежат рядом с мешем в группе руки, а не внутри него: матрицы привязки уже в её координатах.
    this.group.clear(); this.group.add(upper, fore, wrist, hand, bend, m);
    const parent = this.group.parent; parent?.remove(this.group); this.group.updateMatrixWorld(true);
    m.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4()); parent?.add(this.group);
  }

  /** Куда тянутся пальцы; rate — быстрота, 1/с. */
  fingers(p: Pose, rate = 20) { this.target = p; this.rate = rate; }
  snapFingers() { this.pose.set(this.target); }

  update(dt: number, t = 0) {
    const [upper, fore, wrist, hand, bend] = this.bones;
    hand.position.copy(this.pos); hand.quaternion.copy(this.quat);
    // Локоть отходит, куда велено; плечо подтягивается, если до цели не достать.
    root.copy(this.shoulder).add(this.drift).add(this.from); dir.subVectors(this.pos, root);
    const max = (FORE + UPPER) * 0.985; let d = dir.length();
    if (d > max) { this.tmpShoulder.copy(root).addScaledVector(dir, (d - max) / d); d = max; } else this.tmpShoulder.copy(root);
    d = Math.max(d, 0.08); dir.normalize();
    const x = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d), h = Math.sqrt(Math.max(0, UPPER * UPPER - x * x));
    pole.copy(this.bow).addScaledVector(dir, -this.bow.dot(dir)).normalize();
    elbow.copy(this.tmpShoulder).addScaledVector(dir, x).addScaledVector(pole, h);
    fore.scale.z = 1;
    if (this.pin) {
      // Удержанный локоть бывает дальше длины предплечья: оно немного вытягивается, но короче своего не становится.
      dir.copy(elbow).lerp(this.pinned, this.pin).sub(this.pos); const len = Math.max(FORE, dir.length());
      elbow.copy(this.pos).addScaledVector(dir.normalize(), len); fore.scale.z = len / FORE;
    }
    pole.set(0, 1, 0).applyQuaternion(this.quat);
    aim(fore, elbow, this.pos, pole); aim(upper, this.tmpShoulder, elbow, pole);
    wrist.position.copy(this.pos); wrist.quaternion.slerpQuaternions(fore.quaternion, hand.quaternion, 0.5);
    bend.position.copy(elbow); bend.quaternion.slerpQuaternions(fore.quaternion, upper.quaternion, 0.5);
    crook(bend, fore, upper, 0.9); crook(wrist, fore, hand, 0.5);
    const P = this.pose, T = this.target, rig = this.rig;
    for (let i = 0; i < POSE_SIZE; i++) P[i] = damp(P[i], T[i], this.rate, dt);
    for (let i = 0; i < rig.digits.length; i++) {
      const D = rig.digits[i], th = !!D.plan.thumb, first = i === 0 && !th;
      const tap = this.tap && !th ? this.tap * 0.22 * Math.max(0, Math.sin(t * 13 - i * 0.8)) : 0, trig = first ? this.curl : 0;
      const open = this.loose > 0.001 ? Math.sin(Math.max(0, Math.min(1, this.loose * 1.6 - (th ? 0.3 : (3 - i) * 0.2))) * Math.PI) : 0;
      for (let j = 0; j < 3; j++) {
        const o = BONE.digit + i * BONE.per + j * 2, half = this.bones[o], full = this.bones[o + 1];
        const extra = (th ? CLENCH_THUMB : CLENCH)[j] * this.squeeze + trig * PULL[j] - (j ? 0 : tap) - open * (th ? 0.12 : LOOSEN[j]);
        rig.joint(i, j, P, this.stiff, full.quaternion, extra); rig.joint(i, j, P, this.stiff * 0.5, half.quaternion, extra);
        // Сгиб держит толщину: в плоскости излома сечение длиннее, косточка чуть выступает.
        const bend = Math.abs(th ? P[THUMB + 2 + j] : P[D.plan.pose * 4 + j]) * this.stiff, swell = (1 / Math.cos(Math.min(1.7, bend) / 2) - 1) * (j ? 0.62 : 0.36);
        half.scale.set(1, 1 + swell, 1);
      }
    }
  }
}
