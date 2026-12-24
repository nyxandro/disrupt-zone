/** Мимика: веки, брови, зрачки, рот, слёзы, крестики. Всё движется косточками в общей сетке; лепит их figure.ts. */
import * as THREE from 'three';
import type { Expression } from '../../../contracts';
import { Spring, clamp01, damp } from '../../../gfx/kit';
import type { Region } from './atlas';
import type { Pose } from './moods';
import { POSE_KEYS, poseOf } from './moods';
import type { MouthSpec } from './mouth';
import { Mouth } from './mouth';
import type { SkinFn } from './sculpt';
import { smooth } from './sculpt';
import type { HeadShape } from './shapes';

export interface FaceSpec {
  shape: HeadShape;
  /** x,y — центр глаза на лице, r — радиус, sink — насколько центр утоплен, sx/sy/sz — форма. */
  eye: { x: number; y: number; r: number; sink: number; sx?: number; sy?: number; sz?: number };
  iris: string;
  /** Радиальный размер зрачка с радужкой, радианы. */
  irisSize?: number;
  lid: string;
  /** Линия ресниц по краю верхнего века. */
  lash: string; lashes?: boolean;
  brow: { w: number; h: number; gap: number; color: string; style: 'flat' | 'bushy' | 'arch'; lift?: number };
  mouth: MouthSpec;
  tongueOut?: boolean;
  /** Вынос крестиков вперёд, если перед глазами очки. */
  crossLift?: number; crossColor?: string;
  /** Лепить слёзы. */
  tears?: boolean;
  whites?: string; ring?: string;
  /** Доля зрачка в радужке и его цвет. */
  pupil?: number; dark?: string;
  moods?: Partial<Record<Expression, Partial<Pose>>>;
}
export interface FaceRest { teeth: Region; brows: THREE.Vector3[]; eyes: THREE.Vector3[] }

export const TEARS = 6;

/** Челюсть опускается вместе с нижней частью лица и бородой. */
export function jawSkin(headY: number, mouthY: number, backZ = 0.02): SkinFn {
  return (p) => ['head', 'jaw', smooth(mouthY - 0.012, mouthY - 0.06, p.y - headY) * smooth(backZ, backZ - 0.1, p.z)];
}

const OPEN_UP = 1.05, SHUT_UP = -0.42, OPEN_LOW = -1.02, SHUT_LOW = 0.38;

export class Face {
  readonly mouth: Mouth;
  private readonly x: Pose; private readonly v: Pose; private target: Pose; private expr: Expression = 'idle';
  private blink = 0; private nextBlink = 1 + Math.random() * 3;
  private gazeX = 0; private gazeY = 0; private toX = 0; private toY = 0; private nextGaze = 0;
  private talk = 0; private talkTo = 0;
  private readonly pop = new Spring(0, 320, 15);
  private readonly n: Record<'sock' | 'lidU' | 'lidL' | 'pup' | 'brow' | 'cross', THREE.Object3D[]>;
  private readonly tears: THREE.Object3D[] = []; private readonly jaw: THREE.Object3D; private readonly tongue: THREE.Object3D | null;
  constructor(private readonly spec: FaceSpec, private readonly rest: FaceRest, bones: (name: string) => THREE.Object3D, mouthMaterial: THREE.Material) {
    const pair = (k: string) => [bones(`${k}L`), bones(`${k}R`)];
    this.n = { sock: pair('sock'), lidU: pair('lidU'), lidL: pair('lidL'), pup: pair('pup'), brow: pair('brow'), cross: pair('cross') };
    for (let i = 0; i < TEARS; i++) this.tears.push(bones(`tear${i}`));
    this.jaw = bones('jaw'); this.tongue = spec.tongueOut === false ? null : bones('tongue');
    this.mouth = new Mouth(spec.shape, spec.mouth, rest.teeth, mouthMaterial);
    this.target = poseOf('idle', spec.moods ?? {});
    this.x = { ...this.target }; this.v = { ...this.target };
    for (const k of POSE_KEYS) this.v[k] = 0;
    bones('head').add(this.mouth.mesh);
  }
  set(e: Expression): void {
    if (e === this.expr) return;
    this.expr = e; this.target = poseOf(e, this.spec.moods ?? {}); this.pop.kick(e === 'idle' ? 0.8 : 2.8);
  }
  setMouth(k: number): void { this.talkTo = clamp01(k); }

  update(dt: number, t: number): void {
    const { x, v, target, spec, n } = this, e = spec.eye;
    // Пружина с лёгким перелётом: мимика «щёлкает», а не переползает.
    const steps = Math.max(1, Math.ceil(dt / 0.01)), h = Math.min(dt, 0.1) / steps;
    for (const key of POSE_KEYS) for (let i = 0; i < steps; i++) { v[key] += ((target[key] - x[key]) * 340 - v[key] * 27) * h; x[key] += v[key] * h; }
    const pop = this.pop.update(0, dt);
    this.talk = damp(this.talk, this.talkTo, 28, dt);
    if ((this.nextBlink -= dt) < 0) { this.blink = 1; this.nextBlink = Math.random() < 0.22 ? 0.24 : 1.6 + Math.random() * 3.6; }
    this.blink = Math.max(0, this.blink - dt / 0.17);
    const bl = target.cross > 0.5 || target.up < 0.01 ? 0 : Math.sin(this.blink * Math.PI);
    if ((this.nextGaze -= dt) < 0) { this.nextGaze = 0.35 + Math.random() * 1.7; const home = Math.random() < 0.45; this.toX = home ? 0 : Math.random() * 2 - 1; this.toY = home ? 0 : Math.random() * 1.2 - 0.6; }
    this.gazeX = damp(this.gazeX, this.toX * x.dart, 22, dt); this.gazeY = damp(this.gazeY, this.toY * x.dart, 22, dt);
    const shake = Math.sin(t * 46) * x.shake, up = clamp01(x.up + (1 - x.up) * bl), low = clamp01(Math.max(x.low, bl * 0.46));
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1, sock = n.sock[i];
      sock.scale.set((e.sx ?? 1) * (1 + pop * 0.5), (e.sy ?? 1) * (1 + pop), (e.sz ?? 1));
      n.lidU[i].rotation.set(OPEN_UP + (SHUT_UP - OPEN_UP) * up + shake * 0.03, 0, side * x.tilt);
      n.lidL[i].rotation.set(OPEN_LOW + (SHUT_LOW - OPEN_LOW) * low, 0, side * x.tilt * 0.35);
      // x положительный — взгляд влево от героя; косим зрачки чуть к переносице, иначе лицо пустое.
      n.pup[i].rotation.set((x.lookY + this.gazeY) * 0.4, (x.lookX + this.gazeX) * 0.48 + side * 0.07, 0);
      // Сужаясь, зрачок должен выпирать, иначе утонет в белке.
      const p = Math.max(0.001, x.pupil), s2 = Math.sin(spec.irisSize ?? 0.6) ** 2;
      n.pup[i].scale.set(p, p, p < 0.3 ? 0.4 : Math.sqrt(Math.max(1, (0.98 - p * p * s2) / (1 - s2))));
      const lift = x.browY * 0.026 + x.asym * (side > 0 ? 0.022 : -0.008) - up * 0.006 + pop * 0.05, b = this.rest.brows[i], y = b.y + lift;
      n.brow[i].position.set(b.x - side * Math.max(0, x.browTilt) * 0.012, y, b.z + spec.shape.front(b.x, y) - spec.shape.front(b.x, b.y) + shake * 0.001);
      n.brow[i].rotation.z = side * (x.browTilt * 0.62 + (side > 0 ? x.asym * 0.2 : 0));
      const c = Math.max(0.0001, x.cross); n.cross[i].scale.set(c, c, c); n.cross[i].rotation.z = (1 - x.cross) * 2 + Math.sin(t * 2.2 + i) * 0.08;
    }
    for (let i = 0; i < TEARS; i++) {
      const o = this.tears[i], side = i & 1, eye = this.rest.eyes[side], s = side ? 1 : -1, k = (t * 1.35 + i * 0.37) % 1, size = x.tear > 0.05 ? x.tear * Math.sin(Math.min(1, k * 1.5 + 0.25) * Math.PI) : 0;
      o.scale.setScalar(Math.max(0.0001, size * 1.7));
      o.position.set(eye.x + s * (e.r * 0.35 + k * 0.19), eye.y - 0.005 + 0.32 * k * (1 - k) - k * k * 0.22, spec.shape.front(eye.x + s * e.r * 0.6, eye.y) - 0.03 - k * 0.04);
      o.rotation.z = s * (0.6 - k * 1.2);
    }
    const chat = this.talk * (0.75 + 0.25 * Math.sin(t * 31)), open = Math.max(0, x.open + chat * (0.85 - Math.min(0.6, x.open * 0.6)) + pop * 0.8);
    const jaw = open * spec.mouth.h * 0.34;
    this.jaw.position.y = -jaw + shake * 0.0015;
    if (this.tongue) { const o = Math.max(0.0001, x.out); this.tongue.scale.set(Math.min(1, o * 1.4), o, o); this.tongue.rotation.z = Math.sin(t * 5) * 0.12 * x.out; this.tongue.rotation.x = Math.sin(t * 7.3) * 0.1 * x.out; }
    this.mouth.mesh.position.y = shake * 0.0012;
    this.mouthPose.w = x.w * (1 - this.talk * 0.12); this.mouthPose.open = open; this.mouthPose.smile = x.smile; this.mouthPose.skew = x.skew; this.mouthPose.wave = x.wave;
    this.mouthPose.teeth = clamp01(x.open < 0.04 && this.talk > 0.03 ? 0.3 : x.teeth); this.mouthPose.tongue = clamp01(Math.max(x.tongue, this.talk * 0.7));
    this.mouth.update(this.mouthPose, t, jaw);
  }
  private readonly mouthPose = { w: 1, open: 0, smile: 0, skew: 0, teeth: 0, tongue: 0, wave: 0 };
}
