/** Шестипалый на экране: кости по серверной позе, мимика, жесты, кольца-мишени. Гибель — в death.ts. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { FINGERS, GAIT, SIXTH, SIZE, bends } from '../../../../../shared/story/levels/slop/hand';
import { HAND } from '../../../../../shared/story/levels/slop/mobs';
import { ARENA } from '../../../../../shared/story/levels/slop/spots';
import { MOB, type MobPose } from '../../../../../shared/story/mobs';
import type { SoundId } from '../../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../../gfx/kit';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { giveSkin, setTechTime, takeSkin, type TechMaterial } from '../../../mobs/tech/skin';
import { stateOf } from '../state';
import { bindInverses, handBody } from './body';
import { Farewell } from './death';
import { digits, handGear, ringShape } from './gear';
import { BONES, FACE, extra, joint, pushFinger, pushSleeve, setPalm, type Extra } from './rig';
import { handSkin, type HandSkin } from './skin';

const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), side = new THREE.Vector3(), PALE = new THREE.Color('#fff2c0');
type Tri = [number, number, number];
/** Чем занято лицо: веко 0..1, рот 0..1, бровь −1 хмурая … 1 удивлённая. */
interface Mood { lid: number; mouth: number; brow: number }
const MOODS: Partial<Record<number, Mood>> = {
  [HAND.REST]: { lid: 0.7, mouth: 0.1, brow: -0.1 }, [HAND.RISE]: { lid: 1, mouth: 1, brow: -0.6 }, [HAND.SLAM]: { lid: 0.62, mouth: 0.55, brow: -0.8 }, [HAND.SWEEP]: { lid: 0.55, mouth: 0.45, brow: -0.8 }, [HAND.SNAP]: { lid: 0.85, mouth: 0.2, brow: 0.3 },
  [HAND.POKE]: { lid: 0.5, mouth: 0.25, brow: -0.7 }, [HAND.PINCH]: { lid: 0.6, mouth: 0.5, brow: -0.5 }, [HAND.DRAW]: { lid: 0.45, mouth: 0.3, brow: 0.2 }, [HAND.COUNTED]: { lid: 1.08, mouth: 0.95, brow: 0.9 }, [HAND.STUCK]: { lid: 1.08, mouth: 0.8, brow: 0.9 },
  [HAND.TICKLED]: { lid: 0.06, mouth: 1.05, brow: 0.7 }, [HAND.PALM]: { lid: 0, mouth: 0.1, brow: 0.2 }, [HAND.FIST]: { lid: 0.4, mouth: 0.05, brow: -0.9 }, [HAND.TEAR]: { lid: 1, mouth: 1, brow: -0.9 }, [HAND.FALLEN]: { lid: 0.34, mouth: 0.4, brow: 0.6 },
};
const CALM: Mood = { lid: 0.6, mouth: 0.2, brow: -0.3 };
/** Третья фаза: рука оторвалась от рукава. */
const LOOSE: readonly number[] = [HAND.TEAR, HAND.WALK, HAND.LEAP, HAND.STUCK, HAND.FALLEN];
/** Звуки выходок; удары гремят сами, их озвучивает разметка. */
const SOUNDS: Record<string, readonly [SoundId, number, number]> = {
  windup: ['charge', 0.8, 0.7], rub: ['charge', 0.6, 1.1], snap: ['clap', 1, 0.45], poke: ['land', 0.9, 0.5], pinch: ['soaked', 0.7, 0.5], rude: ['laugh', 0.9, 0.5], draw: ['shock', 0.6, 1.4], sixth: ['alarm', 0.55, 1.3], hide: ['virusHop', 0.9, 0.5],
  offer: ['launch', 0.7, 0.5], roar: ['bossRoar', 1, 0.95], tear: ['propBreak', 1, 0.5], crouch: ['charge', 0.8, 0.55], step: ['step', 1, 0.4], fall: ['bossRoar', 1, 0.7],
};
const TALKS: Record<string, number> = { roar: 1.6, rude: 2.2, draw: 2.2, offer: 2.4, sixth: 2.2, tear: 2.4, fall: 3.2, count: 0.5, crouch: 1.2 };

export class HandView implements MobView {
  readonly root = new THREE.Group();
  readonly inner = new THREE.Group();
  readonly bones: THREE.Bone[] = Array.from({ length: BONES }, () => new THREE.Bone());
  readonly mats: THREE.Matrix4[];
  readonly skin: HandSkin = handSkin(); readonly sixSkin: HandSkin = handSkin(); readonly gear: TechMaterial = takeSkin();
  readonly six: THREE.SkinnedMesh; readonly rings: THREE.InstancedMesh; readonly tag: THREE.Mesh;
  readonly palm = new THREE.Matrix4();
  readonly well = new THREE.Vector3();
  /** Сгибы, уже сглаженные. */
  readonly curl: Tri[] = FINGERS.map(() => [0.2, 0.2, 0.15]);
  lid = 0.6; mouth = 0.1; brow = 0; talk = 0; stalk = 0; perk = 0; drop = 0; hide = 1;
  private readonly skeleton: THREE.Skeleton;
  private readonly glow = new THREE.InstancedBufferAttribute(new Float32Array(5), 1);
  private readonly pose: MobPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0, act: 0, actAt: 0, p0: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0, p7: 0 };
  private readonly tiltX = new Spring(0, 120, 9); private readonly tiltZ = new Spring(0, 120, 9); private readonly squash = new Spring(0, 160, 10);
  private act = -1; private at = 0; private blink = 2; private rage = 0; private bye: Farewell | null = null; private over = false;
  private readonly want: Tri = [0, 0, 0];

  /** far — та же рука вдалеке, до боя: молчит и не бросает теней. */
  constructor(readonly scene: LevelScene, readonly far = false) {
    const body = handBody(far), map = digits();
    this.mats = this.bones.map((b) => { b.matrixAutoUpdate = false; return b.matrix; });
    this.skeleton = new THREE.Skeleton(this.bones, bindInverses());
    const skin = (g: THREE.BufferGeometry, mat: THREE.Material) => { const o = new THREE.SkinnedMesh(g, mat); o.bind(this.skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = !far; o.receiveShadow = true; this.inner.add(o); return o; };
    skin(body.hand, this.skin); this.six = skin(body.six, this.sixSkin); skin(handGear(far), this.gear);
    const g = ringShape(far); g.setAttribute('aGlow', this.glow);
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.45 });
    rm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (vGlow + .12);'); };
    rm.customProgramCacheKey = () => 'dz-slop-ring';
    this.rings = new THREE.InstancedMesh(g, rm, 5); this.rings.frustumCulled = false; for (let i = 0; i < 5; i++) this.rings.setColorAt(i, c.set('#ffb83a')); this.inner.add(this.rings);
    this.tag = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.tag.renderOrder = 20; this.tag.visible = false; this.inner.add(this.tag);
    this.inner.add(...this.bones); this.inner.scale.setScalar(SIZE); this.root.add(this.inner); this.root.name = 'slop-hand';
    this.gear.u.uBlock.value = 3.2; this.gear.u.uAccent.value.set('#19d8c8');
  }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    setTechTime(t); for (const s of [this.skin, this.sixSkin]) s.u.uT.value = t;
    if (this.bye) { this.bye.update(dt, t, f); this.flush(); return; }
    if (f.act !== this.act) { if (f.act === HAND.LEAP) this.squash.kick(3); this.act = f.act; this.at = f.actTime; } else this.at = Math.abs(this.at + dt - f.actTime) > 0.12 ? f.actTime : this.at + dt;
    const p = this.pose, a = this.act, T = this.at, open = (f.flags & MOB.OPEN) !== 0;
    [p.p0, p.p1, p.p2, p.p3, p.p4, p.p5, p.p6, p.p7] = f.p; p.flags = f.flags; p.act = a;
    const gait = p.p7 >= GAIT - 0.5, loose = LOOSE.includes(a) || gait;
    this.well.set(ARENA.x - f.x, 0, ARENA.z - f.z).applyAxisAngle(v.set(0, 1, 0), -f.yaw).divideScalar(SIZE);
    this.rage = damp(this.rage, a === HAND.SLAM || a === HAND.SWEEP || a === HAND.TEAR || a === HAND.LEAP ? 1 : 0, 5, dt);
    this.drop = damp(this.drop, loose ? (a === HAND.TEAR ? clamp01((T - 0.25) / 0.6) : 1) : 0, loose ? 9 : 30, dt);

    // Ладонь: серверная поза плюс дыхание, крен на ходу и отдача от попаданий.
    const rise = a === HAND.RISE ? -17 * (1 - ease.back(clamp01(T / 1.15))) : 0, sq = this.squash.update(0, dt), tug = a === HAND.TEAR && T < 0.3 ? Math.sin(T * 60) * 0.12 : 0, laugh = a === HAND.TICKLED ? Math.sin(t * 24) * 0.05 : 0;
    const st = stateOf(this.scene), rip = a === HAND.FALLEN ? st.rip : 0;
    setPalm(this.palm, p.p0 + this.tiltX.update(0, dt) * 0.08 + laugh + Math.sin(t * 2.1) * 0.015, p.p1 + rise + (gait ? Math.abs(Math.sin(p.p6)) * 0.14 : 0), p.p5 + tug, (gait ? Math.sin(p.p6) * 0.07 : p.p6) + this.tiltZ.update(0, dt) * 0.08 + laugh * 0.6 + Math.sin(t * 38) * 0.02 * rip, Math.max(-0.25, Math.min(0.3, sq * 0.1)));
    this.mats[0].copy(this.palm);
    this.hide = 1 - p.p4;
    for (let n = 0; n < FINGERS.length; n++) {
      const b = bends(p, n, this.want), k = this.curl[n], fast = a === HAND.SNAP && T > 1 ? 40 : 16; this.gesture(n, b, a, T, t);
      for (let j = 0; j < 3; j++) k[j] = damp(k[j], b[j] + Math.sin(t * 1.9 + n * 0.7 + j * 0.5) * 0.035 + (n < 5 ? sq * 0.08 : 0), n === SIXTH ? 22 : fast, dt);
      pushFinger(this.palm, n, k, this.mats, n === SIXTH ? this.hide : 0, n === SIXTH ? rip * (0.55 + Math.sin(t * 30) * 0.04) : 0);
    }
    pushSleeve(this.palm, this.well, this.drop, t * 0.9, this.mats);
    this.face(dt, t, f, loose, open);
    this.targets(t, f, open);
    const six = this.sixSkin.u.uSix; six.value = damp(six.value, open || a === HAND.FALLEN ? 1 : 0.1, 8, dt);
    this.tint(dt, f, open);
    this.flush();
  }

  /** Жесты поверх серверной позы: указательный торчит, средний — тем более. */
  private gesture(n: number, b: Tri, a: number, T: number, t: number): void {
    const set = (x: number, y: number, z: number, k = 1) => { b[0] += (x - b[0]) * k; b[1] += (y - b[1]) * k; b[2] += (z - b[2]) * k; };
    if (n === SIXTH) { if (this.hide < 0.5) { b[0] += Math.sin(t * 7) * 0.16; b[1] += Math.sin(t * 7 + 1) * 0.2; b[2] += Math.sin(t * 7 + 2) * 0.24; } return; }
    switch (a) {
      case HAND.REST: { const k = Math.max(0, Math.sin(t * 2.6 - n * 0.55)) ** 3; b[0] += k * 0.24; b[1] += k * 0.34; return; }
      case HAND.RISE: set(0.1 + 0.9 * (1 - clamp01((T - 0.5) / 0.5)), 0.15 + (1 - clamp01((T - 0.5) / 0.5)), 0.1); return;
      case HAND.SLAM: if (T < 1.1) set(-0.12, 0.08, 0.05); else set(-0.05, 0.02, 0); return;
      case HAND.SNAP: { const done = T > 1; if (n === 0) done ? set(0.2, 0.2, 0.1) : set(0.95, 0.75, 0.35); else if (n === 2) done ? set(1.35, 1.5, 0.9) : set(1.0, 0.85, 0.45); else if (n === 1) set(0.35, 0.4, 0.25); else set(1.25, 1.4, 0.9); return; }
      case HAND.POKE: if (n === 1) set(0.02, 0.05, 0.04); else set(n === 0 ? 0.9 : 1.3, 1.45, 0.9); return;
      case HAND.PINCH: if (n === 0) set(0.75, 0.55, 0.3); else if (n === 1) set(0.95, 0.75, 0.35); else set(0.5 - n * 0.08, 0.5, 0.3); return;
      case HAND.RUDE: if (n === 2) set(0, 0.03, 0.02, clamp01((T - 0.45) / 0.12)); else set(n === 0 ? 1.0 : 1.35, n === 0 ? 1.2 : 1.6, 1.0); return;
      case HAND.DRAW: if (n === 1) set(0.1, 0.1, 0.1); else set(n === 0 ? 0.8 : 1.2, 1.1, 0.7); return;
      case HAND.PALM: { const k = Math.max(0, Math.sin(t * 3.4 - n * 0.5)); if (T < 5) b[0] += k * 0.22; return; }
      case HAND.TICKLED: b[0] += Math.sin(t * 19 + n) * 0.18 - 0.2; b[1] -= 0.3; return;
      case HAND.STUCK: b[0] = 0.5 + Math.sin(t * 9 + n * 1.3) * 0.5; b[1] = 0.6 + Math.sin(t * 9 + n * 1.3 + 0.8) * 0.4; b[2] = 0.4; return;
      case HAND.FALLEN: b[0] += Math.max(0, Math.sin(t * 5 - n)) * 0.12; return;
    }
  }

  /** Поставить кость лица: место на ладони, поворот, масштаб. */
  put(k: Extra, rx: number, ry: number, rz: number, sx = 1, sy = 1, sz = 1, dy = 0, dz = 0): THREE.Matrix4 {
    const at = FACE[k]; return this.mats[extra(k)].multiplyMatrices(this.palm, m.compose(v.set(at[0], at[1] + dy, at[2] + dz), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), w.set(sx, sy, sz)));
  }
  /** Лицо и глаза на ножках. panic — зрачки мечутся. */
  features(t: number, eye: THREE.Vector3, panic: number, sink: number): void {
    // Куда смотреть: игрок в системе ладони.
    u.copy(eye).applyMatrix4(m2.copy(this.palm).invert()); const [ex, ey, ez] = FACE.eye, dx = u.x - ex, dy = u.y - ey, dz = u.z - ez, front = dz < 0 ? 1 : 0.25;
    const jx = Math.sin(t * 31) * 0.22 * panic, jy = Math.sin(t * 23 + 1) * 0.18 * panic, yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(-dx, Math.abs(dz)))) * front + jx, pitch = Math.max(-0.45, Math.min(0.5, Math.atan2(dy, Math.hypot(dx, dz)))) * front + jy;
    const lid = Math.max(0, this.lid), z = 0.42 * sink;
    this.put('eye', pitch, yaw, 0, 1, 1, 1, 0, z); this.put('lidT', lid * 0.92 + pitch * 0.25 * lid, 0, 0, 1, 1, 1, 0, z); this.put('lidB', -lid * 0.7 + pitch * 0.2 * lid, 0, 0, 1, 1, 1, 0, z);
    this.put('brow', 0, 0, Math.sin(t * 1.3) * 0.04 - (this.brow < 0 ? this.brow * 0.18 : 0), 1, 1 + Math.max(0, this.brow) * 0.25, 1, this.brow * 0.42 - sink * 0.2, z * 0.6);
    const o = clamp01(this.mouth + (this.talk > 0 ? Math.abs(Math.sin(t * 15)) * 0.55 + Math.sin(t * 37) * 0.12 : 0)); this.put('mouth', 0, 0, Math.sin(t * 2.3) * 0.03, 1.12 - o * 0.2, 0.2 + o * 1.05, 1 - sink * 0.5, 0, z * 0.7);
    const loose = Math.max(0.001, this.drop); this.put('wires', Math.sin(t * 5) * 0.12, 0, Math.cos(t * 4.3) * 0.12, loose, loose, loose);
    for (const s of ['L', 'R'] as const) {
      const g = Math.max(0.001, this.stalk), base = this.put(`stalk${s}`, Math.sin(t * 2.2 + (s === 'L' ? 0 : 1.4)) * 0.14 - 0.15 - this.perk * 1.15, Math.sin(t * 1.7 + (s === 'L' ? 0 : 2)) * 0.12, 0, g, g, g, this.perk * 2, this.perk * 0.1);
      // Глаз всегда смотрит на игрока, «верх» у него — там, куда растёт ножка.
      u.copy(eye).applyMatrix4(m2.copy(base).invert()); u.z -= 1.5; u.normalize(); u.x += jx; u.y += jy; u.normalize();
      w.crossVectors(Z, u.multiplyScalar(-1)); if (w.lengthSq() < 1e-4) w.set(1, 0, 0); w.normalize(); v.crossVectors(u, w);
      const ball = this.mats[extra(`ball${s}`)].multiplyMatrices(base, m.makeBasis(w, v, u).setPosition(0, 0, 1.5));
      this.mats[extra(`cap${s}`)].copy(ball).multiply(m.makeRotationX(0.25 + clamp01(this.lid + 0.25) * 0.75));
    }
  }
  private face(dt: number, t: number, f: MobFrame, loose: boolean, open: boolean): void {
    const a = this.act, want = MOODS[a] ?? CALM; this.talk -= dt; this.blink -= dt; if (this.blink < -0.12) this.blink = 1.4 + Math.random() * 3.4;
    this.lid = damp(this.lid, this.blink < 0 && a !== HAND.COUNTED ? 0 : want.lid, this.blink < 0 ? 45 : 16, dt); this.mouth = damp(this.mouth, want.mouth, 12, dt); this.brow = damp(this.brow, want.brow, 10, dt);
    // Глаза на ножках: на бегу смотрят вперёд, а из кулака выглядывают поверх костяшек.
    const peek = !loose && (a === HAND.COUNTED || a === HAND.TICKLED || a === HAND.FIST && this.at < 0.3); this.perk = damp(this.perk, loose ? 0 : 1, 10, dt);
    this.stalk = damp(this.stalk, peek ? 1.25 : loose && a !== HAND.FALLEN ? (a === HAND.TEAR ? ease.back(clamp01((this.at - 0.4) / 0.5)) : a === HAND.STUCK ? 0 : 1) : loose ? 0.8 : 0, 12, dt);
    w.copy(f.eye); w.x -= f.x; w.y -= f.y; w.z -= f.z; w.applyAxisAngle(v.set(0, 1, 0), -f.yaw).divideScalar(SIZE);
    if (a === HAND.FALLEN) w.set(-4, 6, -4);
    this.features(t, w.clone(), open || a === HAND.STUCK ? 1 : 0, a === HAND.PALM ? clamp01(this.at / 0.8) : 0);
  }

  /** Кольца: погашенное, горящее, посчитанное; над горящим — его номер. */
  private targets(t: number, f: MobFrame, open: boolean): void {
    const lit = Math.round(f.p[7]) % GAIT, eye = w.copy(f.eye); eye.x -= f.x; eye.y -= f.y; eye.z -= f.z; eye.applyAxisAngle(v.set(0, 1, 0), -f.yaw).divideScalar(SIZE);
    for (let i = 0; i < 5; i++) {
      const hot = lit === i + 1, done = open || (lit > i + 1), pulse = hot ? 1.1 + Math.sin(t * 9) * 0.07 : 1; this.ring(i, pulse);
      this.rings.setColorAt(i, hot ? c.set('#ff2f8a').lerp(PALE, 0.5 + 0.5 * Math.sin(t * 12)) : c.set(done ? '#3fff86' : '#ffb02e')); this.glow.setX(i, hot ? 1.9 : done ? 0.7 : 0);
    }
    this.rings.instanceColor!.needsUpdate = true; this.glow.needsUpdate = true;
    const n = open ? SIXTH : lit - 1; this.tag.visible = n >= 0 && !this.far; if (!this.tag.visible) return;
    v.set(0, FINGERS[n].len[0] * (open ? 1.6 : 0.5), 0).applyMatrix4(this.mats[joint(n, 0)]); u.copy(eye).sub(v); const d = u.length(); u.divideScalar(d); v.addScaledVector(u, Math.min(1.7, d * 0.35));
    const s = Math.min(1.9, 0.62 + d * 0.05, d * 0.13) * (1 + Math.sin(t * 9) * 0.06); w.crossVectors(UP, u).normalize(); m.makeBasis(w, side.crossVectors(u, w), u).setPosition(v); this.tag.matrixAutoUpdate = false; this.tag.matrix.copy(m).scale(one.set(s, s, s)); one.set(1, 1, 1); this.tag.matrixWorldNeedsUpdate = true;
    const uv = this.tag.geometry.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < 4; i++) uv.setX(i, (n + (i % 2)) / 6); uv.needsUpdate = true;
  }
  ring(i: number, k: number): void { const f = FINGERS[i], r = f.r[0] * 1.17 * k; this.rings.setMatrixAt(i, m.copy(this.mats[joint(i, 0)]).multiply(m2.makeTranslation(0, f.len[0] * 0.5, 0)).scale(one.set(r, r, r))); one.set(1, 1, 1); this.rings.instanceMatrix.needsUpdate = true; }

  private tint(dt: number, f: MobFrame, open: boolean): void {
    const wet = f.flags & MOB.WET ? 1 : 0, pee = f.flags & MOB.SOAKED ? 1 : 0;
    for (const s of [this.skin, this.sixSkin]) { s.u.uWet.value = damp(s.u.uWet.value, wet, 5, dt); s.u.uPee.value = damp(s.u.uPee.value, pee, 5, dt); }
    this.gear.u.uWet.value = this.skin.u.uWet.value; this.gear.u.uPee.value = this.skin.u.uPee.value; this.skin.u.uAct.value = this.rage;
    this.gear.u.uAccent.value.set('#19d8c8').lerp(c.set(open ? '#ffe23a' : '#ff2f40'), open ? 1 : this.rage);
  }
  private flush(): void { for (const b of this.bones) b.matrixWorldNeedsUpdate = true; }

  // ───────────── события ─────────────

  /** Точка кости в мире. Общая переменная: читать сразу. */
  where(bone: number, x = 0, y = 0, z = 0): THREE.Vector3 { this.inner.updateWorldMatrix(true, false); return w.set(x, y, z).applyMatrix4(m.multiplyMatrices(this.inner.matrixWorld, this.mats[bone])); }
  heart(): V3 { const p = this.where(0, 0, 2.6, 0); return [p.x, p.y, p.z]; }

  play(what: string, p?: V3): void {
    if (this.far || this.bye) return;
    const { fx, audio, physics } = this.scene;
    if (what === 'hurt' || what === 'crit' || what === 'shield') { const k = what === 'crit' ? 2.2 : 0.8; this.tiltX.kick((Math.random() - 0.3) * 3 * k); this.tiltZ.kick((Math.random() - 0.5) * 4 * k); return; }
    if (TALKS[what]) this.talk = TALKS[what];
    const s = SOUNDS[what]; if (s) audio.play(s[0], { at: p ?? this.heart(), vol: s[1], pitch: s[2] });
    if (what === 'count') { const n = Math.max(0, Math.round(this.pose.p7) % GAIT - 1), at = this.where(joint(n, 0), 0, 1, 0); audio.play('useDone', { at: [at.x, at.y, at.z], vol: 1, pitch: 0.9 + n * 0.14 }); fx.burst('confetti', at); }
    if (what === 'sixth') { const at = this.where(joint(SIXTH, 1)); fx.burst('spawn', at, '#b6ff3a'); }
    if (what === 'slam' && p) { this.squash.kick(9); physics.blast(p, 8, 7); for (let i = 0; i < 7; i++) { const a = i * 0.9; fx.burst('land', v.set(p[0] + Math.cos(a) * 3, p[1] + 0.2, p[2] + Math.sin(a) * 3), i % 2 ? '#c8ff5a' : '#e0558a'); } }
    if (what === 'poke' && p) { this.squash.kick(4); fx.burst('land', v.set(p[0], p[1] + 0.2, p[2]), '#c8ff5a'); }
    if (what === 'step' && p) fx.burst('land', v.set(p[0], p[1] + 0.1, p[2]), '#8fdc3a');
    if (what === 'snap') { const at = this.where(joint(2, 2), 0, 0.8, -0.5); fx.burst('spawn', at, '#ffe23a'); }
    if (what === 'draw') { const at = this.where(joint(1, 2), 0, 1, 0); fx.burst('confetti', at); }
    if (what === 'tear') { const at = this.where(0, 0, -1.6, 0), a: V3 = [at.x, at.y, at.z]; fx.explosion('mug', a, [0, 1, 0]); physics.debris('bolt', a, [0, 5, 0], 12); physics.debris('paper', a, [0, 6, 0], 10); this.scene.shake(a, 0.9); audio.play('bossRoar', { at: a, pitch: 0.8 }); }
    if (what === 'roar') this.scene.shake(this.heart(), 0.7);
  }
  flash(k: number): void { this.skin.u.uFlash.value = k * 0.55; this.sixSkin.u.uFlash.value = k; this.gear.u.uFlash.value = k * 0.3; }
  die(): number { this.tag.visible = false; this.bye = new Farewell(this); return this.bye.seconds; }
  dispose(): void {
    if (this.over) return; this.over = true;
    this.skeleton.dispose(); this.skin.dispose(); this.sixSkin.dispose(); giveSkin(this.gear); this.rings.geometry.dispose(); (this.rings.material as THREE.Material).dispose(); this.rings.dispose(); this.tag.geometry.dispose(); const t = this.tag.material as THREE.MeshBasicMaterial; t.map?.dispose(); t.dispose();
  }
}
export const handView = (s: LevelScene): MobView => new HandView(s);
