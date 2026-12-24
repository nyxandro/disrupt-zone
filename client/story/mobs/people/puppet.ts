/** Живой человекоподобный моб: косточки, шаг с весом, взгляд на игрока, вздрагивание, оглушение, появление и смерть. Характер — в наследниках. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import { ACT } from '../../../../shared/story/common';
import { MOB } from '../../../../shared/story/mobs';
import { Face, type FaceRest, type FaceSpec } from './face';
import { Jiggle, type JiggleSpec } from '../../../characters/model/jiggle';
import type { Expression } from '../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../gfx/kit';
import type { LevelScene, MobFrame, MobView } from '../../contracts';
import { Bits } from './bits';
import { STARS, type Person } from './figure';
import { mobMaterial, mobUniforms, type MobUniforms } from './material';
import { J, Pose, type Side01 } from './pose';

export interface Gait {
  /** Метров на два шага при обычной скорости speed. */
  cycle: number; speed: number;
  /** Стопы в покое: вбок и разворот носка. */
  wide: number; toes: number;
  lift: number; bounce: number; sway: number; roll: number; lean: number;
  /** Волочит левую ногу, 0..1. */
  drag?: number;
}
export interface PersonPlan {
  body: Person; face: FaceSpec; rest: FaceRest; jiggles: JiggleSpec[]; gait: Gait;
  /** Цвет ободка и рост. */
  rim: string; height: number;
  /** Глаза смотрят в разные стороны, рад. */
  squint?: number;
  /** Косточки, которые умеют отлетать. */
  bits?: string[];
}
interface Blueprint { plan: PersonPlan; geometry: THREE.BufferGeometry; map: THREE.Texture; inverses: THREE.Matrix4[] }

/** Слепить заранее вид, который попадётся позже: в бою это дёрнуло бы кадр. */
export const prepare = (key: string, make: () => PersonPlan): void => { blueprint(key, make); };
const blueprints = new Map<string, Blueprint>();
/** Лепка дорогая: один раз на вид моба и до конца страницы. */
function blueprint(key: string, make: () => PersonPlan): Blueprint {
  let b = blueprints.get(key);
  if (!b) {
    const plan = make(), { s, atlas } = plan.body;
    b = { plan, geometry: s.build(), map: atlas.texture(), inverses: s.bones.map((d) => new THREE.Matrix4().makeTranslation(-d.world.x, -d.world.y, -d.world.z)) };
    blueprints.set(key, b);
  }
  return b;
}

/** 0 до a, 1 после b, плавно между. */
export const seg = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Серия одинаковых ударов: первый в first, дальше каждые period, всего n. Сколько секунд прошло с последнего; −1 — ещё не начали. */
export const beat = (T: number, first: number, period: number, n: number) => (T < first ? -1 : T - first - Math.min(n - 1, Math.floor((T - first) / period)) * period);
const BOTH: readonly Side01[] = [0, 1];
const TAU = Math.PI * 2, RIM_RAGE = '#ff1e2d', RIM_ALLY = '#3dffb0';
const v3 = new THREE.Vector3(), col = new THREE.Color(), hq = new THREE.Quaternion(), tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, 'YXZ');
const wrap = (v: number) => v - TAU * Math.round(v / TAU);

export abstract class Puppet implements MobView {
  readonly root = new THREE.Group();
  /** Всё тело внутри root: сюда идут прыжки, падения и растяжения. */
  protected readonly rig = new THREE.Group();
  protected readonly pose: Pose; protected readonly face: Face; protected readonly bits: Bits;
  protected readonly plan: PersonPlan; protected readonly u: MobUniforms; protected readonly mouthU: MobUniforms;
  /** Насмерть: секунд с гибели, −1 — жив. */
  protected dead = -1;
  protected act: number = ACT.IDLE; protected actT = 0; protected t = 0;
  /** Доля хода 0..1 и фаза шага 0..1. */
  protected going = 0; protected phase = 0;
  /** Насколько следит за игроком и как быстро тянется к позе. */
  protected gaze = 1; protected snap = 13;
  /** Куда повёрнута голова на игрока. */
  protected lookY = 0; protected lookX = 0;
  protected stun = 0; protected rage = 0; protected falling = false;
  protected readonly seed = Math.random() * 100;
  protected readonly nodes = new Map<string, THREE.Object3D>();
  private readonly jiggles: Jiggle[]; private readonly pups: THREE.Object3D[]; private readonly stars: THREE.Object3D[]; private readonly starRing: THREE.Object3D;
  private readonly body: THREE.SkinnedMesh; private readonly sphere: THREE.Sphere; private readonly materials: THREE.Material[] = [];
  private px = 0; private pz = 0; private vf = 0; private vr = 0; private yaw = 0; private fresh = true;
  /** Сценка по случаю: ржёт над лежачими, обиделся на насмешку, брезгливо отряхивается. */
  private gag: 'laugh' | 'offended' | 'soaked' | '' = ''; private gagT = 0;
  private safe = 0; private spawnT = 9; private painT = 0; private talkT = 0; private critT = 0;
  private readonly flinchX = new Spring(0, 260, 13); private readonly flinchY = new Spring(0, 220, 11); private readonly squash = new Spring(0, 300, 14);

  protected constructor(key: string, make: () => PersonPlan, protected readonly scene: LevelScene) {
    const bp = blueprint(key, make), plan = (this.plan = bp.plan), { bones } = plan.body.s, { root, rig, nodes } = this;
    root.name = `mob-${key}`; root.add(rig);
    const bits = new Set(plan.bits ?? []), list = bones.map((d) => {
      const b = new THREE.Bone(); b.name = d.name; b.position.copy(d.at); nodes.set(d.name, b);
      (bits.has(d.name) ? root : d.parent === null ? rig : this.bone(d.parent)).add(b);
      return b;
    });
    this.u = mobUniforms(plan.rim); this.mouthU = { ...this.u, uGhost: { value: 0 } };
    // Рот — обычный меш, тело — с косточками: у каждого свой экземпляр материала, чтобы three не перебирал программы каждый кадр.
    const skin = mobMaterial(bp.map, this.u), mouth = mobMaterial(bp.map, this.mouthU);
    this.materials.push(skin, mouth);
    const body = (this.body = new THREE.SkinnedMesh(bp.geometry, skin));
    body.castShadow = body.receiveShadow = true;
    body.bind(new THREE.Skeleton(list, bp.inverses), new THREE.Matrix4());
    this.sphere = body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, plan.height / 2, 0), plan.height * 1.35);
    rig.add(body);
    this.pose = new Pose((n) => this.bone(n), plan.body.f);
    this.face = new Face(plan.face, plan.rest, (n) => this.bone(n), mouth);
    this.jiggles = plan.jiggles.map((s) => new Jiggle(this.bone(s.bone), s));
    this.bits = new Bits((plan.bits ?? []).map((n) => this.bone(n)), root);
    this.pups = [this.bone('pupL'), this.bone('pupR')];
    this.starRing = this.bone('stars'); this.starRing.position.y = plan.body.s.world('head').y > 0 ? 0.5 : 0; this.starRing.scale.setScalar(0.0001);
    this.stars = Array.from({ length: STARS }, (_, i) => this.bone(`star${i}`));
    this.phase = Math.random();
  }

  protected bone(name: string): THREE.Object3D {
    const b = this.nodes.get(name);
    if (!b) throw new Error(`MOB_BONE_UNKNOWN: у модели «${this.root.name}» нет косточки «${name}»`);
    return b;
  }
  /** Поза и мимика текущего действия: пишет в this.pose. */
  protected abstract perform(dt: number, f: MobFrame): void;
  /** Своя гибель; T — секунд с начала. */
  protected abstract dying(dt: number, T: number): void;
  /** Секунд на гибель; толчок — в мире. */
  protected abstract onDie(impulse: V3): number;
  protected onAct(_act: number, _was: number): void {}
  protected onPlay(_what: string, _p?: V3): void {}
  /** Стопа коснулась пола. */
  protected onStep(_side: Side01, _k: number): void {}
  protected afterPose(_dt: number): void {}

  protected mood(e: Expression): void { this.face.set(this.dead < 0 && this.painT > 0 ? 'pain' : this.dead < 0 && this.stun > 0.4 ? 'shock' : e === 'idle' && this.rage > 0.5 ? 'angry' : e); }
  /** Кожа выше from наливается цветом до высоты upTo; glow < 0 — каменеет всё тело. */
  protected paint(color: string, from: number, upTo: number, k: number, glow: number): void { this.u.uPaint.value.set(color); this.u.uPaintK.value.set(from, upTo, k, glow); }
  /** Развернуть вещь в руке так, будто она стоит в системе модели под углами x, y, z; w — насколько строго (0 — как лежит в кулаке). */
  protected level(side: Side01, tool: THREE.Object3D, x: number, y: number, z: number, w = 1): void {
    tq.setFromEuler(te.set(x, y, z)).premultiply(this.pose.hand(side, hq).invert());
    tool.quaternion.identity().slerp(tq, w);
  }
  protected talk(seconds: number): void { this.talkT = Math.max(this.talkT, seconds); }
  private readonly spotV: V3 = [0, 0, 0];
  /** Точка ног в мире; массив общий, не хранить. */
  protected here(): V3 { const p = this.root.position, o = this.spotV; o[0] = p.x; o[1] = p.y; o[2] = p.z; return o; }
  /** Время с появления; старше 9 — давно здесь. */
  protected get born(): number { return this.spawnT; }
  protected ghost(k: number, mouth = k): void { this.u.uGhost.value = k; this.mouthU.uGhost.value = mouth; if (k > 1) this.body.castShadow = false; }

  update(dt: number, t: number, f: MobFrame): void {
    dt = Math.min(dt, 0.1); this.t = t; this.u.uTime.value = t;
    const { pose } = this;
    pose.begin(); this.snap = 13; this.gaze = 1;
    this.painT -= dt; this.critT -= dt; this.talkT -= dt;
    if (this.dead >= 0) {
      this.dead += dt; this.gaze = 0; this.stun = 0;
      this.dying(dt, this.dead);
    } else {
      this.stun = damp(this.stun, f.flags & MOB.STUN || f.act === ACT.STUN ? 1 : 0, 10, dt);
      this.safe = damp(this.safe, f.flags & MOB.SAFE ? 0.6 : 0, 9, dt); this.ghost(this.safe < 0.01 ? 0 : this.safe);
      this.rage = damp(this.rage, f.flags & MOB.RAGE ? 1 : 0, 6, dt);
      if (f.act !== this.act) { const was = this.act; this.act = f.act; this.onAct(f.act, was); if (f.act === ACT.SPAWN) this.appear(); }
      this.actT = f.actTime;
      this.motion(dt, f);
      // Кто сброшен сверху, тот появляется в воздухе, а не из-под пола.
      if (this.spawnT === 0) this.falling = !this.scene.world.ray(f.x, f.y + 0.2, f.z, 0, -1, 0, 1.2);
      this.perform(dt, f);
      if (this.gag) this.joke(dt);
      this.walk(dt);
      this.overlay(dt, t);
      this.spawnT += dt;
      // Подбодренный начальником сам краснеет, как начальник.
      this.paint('#e0281c', this.plan.body.f.neck, 9, 0.6 * this.rage, 0.3 * this.rage);
    }
    this.u.uWet.value = damp(this.u.uWet.value, f.flags & (MOB.WET | MOB.SOAKED) ? 1 : 0, 5, dt);
    this.u.uPee.value = damp(this.u.uPee.value, f.flags & MOB.SOAKED ? 0.85 : 0, 4, dt);
    this.u.uBurn.value = damp(this.u.uBurn.value, f.flags & MOB.FIRE ? 1 : 0, 5, dt);
    this.u.uTeam.value.lerp(col.set(f.flags & MOB.ALLY ? RIM_ALLY : f.flags & MOB.RAGE ? RIM_RAGE : this.plan.rim), 1 - Math.exp(-8 * dt));
    if (this.dead < 0) this.look(dt, f);
    pose.add(J.neck, this.lookX * 0.35 * this.gaze, this.lookY * 0.35 * this.gaze, 0).add(J.head, this.lookX * 0.5 * this.gaze, this.lookY * 0.5 * this.gaze, 0);
    pose.apply(dt, this.snap);
    this.face.setMouth(this.talkT > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + this.seed)) : 0);
    this.face.update(dt, t);
    this.pupils(t);
    this.afterPose(dt);
    for (const j of this.jiggles) j.update(dt);
    this.bits.update(dt);
    this.sphere.center.copy(this.bone('hips').position);
  }

  /** Куда и как быстро едет моб в своих осях. */
  private motion(dt: number, f: MobFrame): void {
    if (this.fresh) { this.px = f.x; this.pz = f.z; this.yaw = f.yaw; this.fresh = false; }
    const dx = f.x - this.px, dz = f.z - this.pz, d = Math.hypot(dx, dz), turn = Math.abs(wrap(f.yaw - this.yaw)) / Math.max(dt, 1e-4);
    this.px = f.x; this.pz = f.z; this.yaw = f.yaw;
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), known = d > 1e-4 && d < 2, w = known ? f.speed / d : 0;
    // Скорость знаем, а направления нет (витрина, заминка) — считаем, что идёт вперёд.
    this.vf = damp(this.vf, known ? (-dx * s - dz * c) * w : f.speed, 12, dt); this.vr = damp(this.vr, known ? (dx * c - dz * s) * w : 0, 12, dt);
    const v = Math.max(Math.hypot(this.vf, this.vr), Math.min(1.2, turn * 0.22));
    this.going = damp(this.going, clamp01(v / 0.5), 11, dt);
    const g = this.plan.gait, was = this.phase;
    this.phase = (this.phase + (v / (g.cycle * (0.5 + 0.5 * Math.min(1.6, v / g.speed)))) * dt) % 1;
    if (this.going > 0.4) for (const side of BOTH) { const at = side ? 0.5 : 0, a = (was + at) % 1, b = (this.phase + at) % 1; if (b < a) this.onStep(side, Math.min(1, v / g.speed)); }
  }
  /** Ноги: опорная стоит на полу и уезжает назад со скоростью тела, другая переносится по дуге. */
  private walk(_dt: number): void {
    const { pose, phase, going: w } = this, g = this.plan.gait, v = Math.hypot(this.vf, this.vr), D = g.cycle * (0.5 + 0.5 * Math.min(1.6, v / g.speed)), S = 0.58, run = Math.min(1, v / g.speed);
    const ux = v > 0.05 ? this.vr / v : 0, uz = v > 0.05 ? -this.vf / v : 0, step = v > 0.05 ? D * S : 0;
    for (const side of BOTH) {
      const s = side ? 1 : -1, ph = (phase + (side ? 0.5 : 0)) % 1, drag = side ? 0 : g.drag ?? 0;
      let along: number, y = 0, pitch: number;
      if (ph < S) { const u = ph / S; along = 0.5 - u; pitch = -Math.max(0, u - 0.7) * 1.8 + Math.max(0, 0.12 - u) * 2.4; y = Math.max(0, u - 0.7) * 0.16; } else {
        const u = (ph - S) / (1 - S), e = u * u * (3 - 2 * u);
        along = e - 0.5; y = Math.sin(Math.PI * u) * g.lift * (1 - drag * 0.85) + (1 - u) * 0.048; pitch = -0.54 * (1 - e) + 0.29 * e * e - drag * 0.5 * Math.sin(Math.PI * u);
      }
      pose.footAdd(side, s * g.wide + ux * step * along * w, y * w, uz * step * along * w, pitch * w * (uz <= 0 ? 1 : -0.4), -s * g.toes);
    }
    // Таз: проседает на опоре, переваливается на опорную ногу.
    const a = phase * TAU, lr = Math.cos(a - S * Math.PI);
    pose.hipsAdd(-lr * g.sway * w, (-Math.cos(a * 2 - 0.7) * 0.5 - 0.5) * g.bounce * w * (0.4 + 0.6 * run) - 0.012, 0);
    pose.add(J.hips, -g.lean * 0.35 * run * w * Math.sign(this.vf || 1), Math.sin(a - 0.5) * 0.16 * w, lr * g.roll * w);
    pose.add(J.spine, -g.lean * 0.65 * run * w * Math.sign(this.vf || 1), -Math.sin(a - 0.5) * 0.12 * w, -lr * g.roll * 0.8 * w);
    pose.add(J.chest, 0, -Math.sin(a - 0.5) * 0.16 * w, -lr * g.roll * 0.5 * w).add(J.head, 0, Math.sin(a - 0.5) * 0.1 * w, lr * g.roll * 0.4 * w);
  }
  /** Мах руками в противофазе с ногами. */
  protected swing(k: number, left = 1, right = 1): void {
    const s = Math.sin(this.phase * TAU - 0.4) * k * this.going;
    this.pose.add(J.shoulderL, -s * left, 0, 0).add(J.shoulderR, s * right, 0, 0).add(J.elbowL, Math.max(0, -s) * 0.7 * left, 0, 0).add(J.elbowR, Math.max(0, s) * 0.7 * right, 0, 0);
  }

  /** Поверх обычной стойки; удар или замах обрывает. */
  private joke(dt: number): void {
    const { pose: p, t } = this, T = (this.gagT += dt);
    if (T > 1.7 || this.act > ACT.MOVE || this.stun > 0.3) { this.gag = ''; return; }
    if (this.gag === 'laugh') {
      // Тычет пальцем и держится за живот.
      const ha = Math.abs(Math.sin(t * 13)); this.mood('laugh'); this.snap = 12; this.talk(0.05);
      p.arm(1, 1.35 + ha * 0.12, 0.05, 0.25).arm(0, 0.35, 0.1, 1.7, 0.5).j(J.spine, 0.2 - ha * 0.1).j(J.head, 0.22, 0, 0.12).add(J.chest, -ha * 0.07, 0, 0).hipsAdd(0, -ha * 0.03, 0);
    } else if (this.gag === 'offended') {
      const st = Math.sin(t * 16); this.mood('disgust'); this.snap = 16; p.arms(-0.25, 0.25, 0.55).j(J.spine, -0.18).j(J.head, -0.12).add(J.head, 0, Math.sin(t * 15) * 0.4, 0);
      p.footAdd(0, 0, Math.max(0, st) * 0.14, 0, Math.max(0, st) * 0.2).footAdd(1, 0, Math.max(0, -st) * 0.14, 0, Math.max(0, -st) * 0.2);
    } else {
      const w = Math.sin(t * 24); this.mood('disgust'); p.arms(0.5, 0.75, 0.8).add(J.chest, 0, w * 0.18, 0).add(J.hips, 0, -w * 0.12, 0).add(J.shoulderL, w * 0.3, 0, 0).add(J.shoulderR, -w * 0.3, 0, 0);
    }
  }
  private appear(): void { if (this.spawnT > 1.2) { this.spawnT = 0; this.onAppear(); } }
  /** Появление: тело выпрыгивает из пола с перелётом. Своё — в наследнике. */
  protected onAppear(): void { this.talk(0.9); }
  protected spawnPose(T: number): void {
    const k = ease.elastic(clamp01(T / 0.75)), y = Math.max(0.02, k);
    this.rig.scale.set(1 + (1 - y) * 0.6, y, 1 + (1 - y) * 0.6);
  }

  private overlay(dt: number, t: number): void {
    const { pose, stun } = this, sq = this.squash.update(0, dt);
    if (this.spawnT < 0.9) this.spawnPose(this.spawnT); else { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4); }
    // Дыхание, пока стоит.
    const br = Math.sin(t * 2.3 + this.seed) * (1 - this.going);
    pose.add(J.chest, br * 0.018, 0, 0).add(J.shoulderL, 0, 0, -br * 0.02).add(J.shoulderR, 0, 0, br * 0.02);
    const fx = this.flinchX.update(0, dt), fy = this.flinchY.update(0, dt);
    pose.add(J.spine, fx * 0.4, fy * 0.5, 0).add(J.chest, fx * 0.5, fy * 0.6, 0).add(J.head, fx * 0.9, -fy * 0.5, fy * 0.4).hipsAdd(0, -Math.abs(fx) * 0.05, fx * 0.09);
    if (stun > 0.01) {
      // Плывёт: корпус описывает круги, руки висят, колени подгибаются.
      const a = t * 3.1 + this.seed;
      this.gaze *= 1 - stun; this.snap = Math.min(this.snap, 9);
      pose.add(J.hips, Math.sin(a) * 0.08 * stun, 0, Math.cos(a) * 0.1 * stun).add(J.spine, Math.sin(a + 0.5) * 0.1 * stun, 0, Math.cos(a + 0.5) * 0.12 * stun);
      pose.add(J.head, (0.1 + Math.sin(a + 1.2) * 0.22) * stun, 0, Math.cos(a + 1.2) * 0.3 * stun).hipsAdd(Math.cos(a) * 0.04 * stun, -0.05 * stun, Math.sin(a) * 0.03 * stun);
      this.starRing.scale.setScalar(stun);
      for (let i = 0; i < STARS; i++) { const q = t * 4.2 + (i / STARS) * TAU, o = this.stars[i]; o.position.set(Math.cos(q) * 0.27, Math.sin(q * 2 + i) * 0.03, Math.sin(q) * 0.27); o.rotation.set(0, t * 5 + i, 0); }
    } else this.starRing.scale.setScalar(0.0001);
  }

  private look(dt: number, f: MobFrame): void {
    const head = this.plan.body.f.head + 0.16, dx = f.eye.x - f.x, dz = f.eye.z - f.z, dist = Math.hypot(dx, dz);
    const yaw = wrap(Math.atan2(-dx, -dz) - f.yaw), pitch = Math.atan2(f.eye.y - f.y - head, Math.max(0.3, dist)), behind = Math.abs(yaw) > 2.1 || dist > 45;
    this.lookY = damp(this.lookY, behind ? 0 : THREE.MathUtils.clamp(yaw, -1.05, 1.05), 7, dt);
    this.lookX = damp(this.lookX, behind ? 0 : THREE.MathUtils.clamp(pitch, -0.6, 0.7), 7, dt);
  }
  private pupils(t: number): void {
    const { pups, stun } = this;
    for (let i = 0; i < 2; i++) {
      const p = pups[i];
      p.rotation.y += this.lookY * 0.3 * this.gaze - (i ? 1 : -1) * (this.plan.squint ?? 0); p.rotation.x += this.lookX * 0.3 * this.gaze;
      if (stun > 0.01) { const a = t * 9 * (i ? 1 : -1); p.rotation.x += (Math.sin(a) * 0.45 - p.rotation.x) * stun; p.rotation.y += (Math.cos(a) * 0.45 - p.rotation.y) * stun; p.scale.x *= 1 - 0.3 * stun; p.scale.y *= 1 - 0.3 * stun; p.scale.z *= 1 + 0.07 * stun; }
      if (this.critT > 0) { p.scale.x *= 0.6; p.scale.y *= 0.6; p.scale.z *= 1.1; }
    }
  }

  play(what: string, p?: V3): void {
    if (this.dead >= 0) return;
    if (what === 'spawn') { this.appear(); return; }
    if (what === 'hurt' || what === 'crit') {
      const k = what === 'crit' ? 1 : 0.55;
      let side = Math.random() - 0.5, back = 1;
      if (p) {
        // В осях моба: спереди толкает назад, сбоку разворачивает.
        this.root.worldToLocal(v3.set(p[0], p[1], p[2]));
        side = THREE.MathUtils.clamp(v3.x * 3, -1, 1); back = v3.z > 0.12 ? -0.8 : 1;
      }
      this.flinchX.kick(back * 7.5 * k); this.flinchY.kick(-side * 8 * k); this.squash.kick(-1.6 * k);
      // Очередь из десяти попаданий в секунду трясёт, но не складывает пополам.
      this.flinchX.v = THREE.MathUtils.clamp(this.flinchX.v, -8, 8); this.flinchY.v = THREE.MathUtils.clamp(this.flinchY.v, -9, 9); this.squash.v = Math.max(-2, this.squash.v);
      this.painT = Math.max(this.painT, what === 'crit' ? 0.42 : 0.22); if (what === 'crit') this.critT = 0.3;
    }
    else if (what === 'laugh' || what === 'offended' || what === 'soaked') { this.gag = what; this.gagT = 0; }
    else if (what === 'flinch' || what === 'short') { this.flinchX.kick(8); this.painT = 0.35; }
    else if (what === 'land') this.squash.kick(-3.2);
    else if (what === 'say') this.talk(1.1);
    this.onPlay(what, p);
  }
  flash(k: number): void { this.u.uFlash.value = clamp01(k); }
  die(impulse: V3): number {
    if (this.dead >= 0) return 0;
    this.dead = 0; this.painT = this.critT = this.talkT = 0; this.starRing.scale.setScalar(0.0001);
    this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(1, 1, 1);
    this.u.uFlash.value = 0;
    return this.onDie(impulse);
  }
  dispose(): void {
    this.root.removeFromParent();
    for (const m of this.materials) m.dispose();
    this.body.skeleton.dispose(); this.face.mouth.mesh.geometry.dispose();
  }
}
