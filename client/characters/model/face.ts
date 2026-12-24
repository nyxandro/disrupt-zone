/** Лепное лицо: глаза с веками, бровями и зрачками, рот, слёзы, крестики. Всё движется косточками в общей сетке. */
import * as THREE from 'three';
import type { Expression } from '../../contracts';
import { Spring, clamp01, damp, gBox } from '../../gfx/kit';
import type { Region } from './atlas';
import type { Body, Bones } from './body';
import { SIDES, suf } from './body';
import type { Pose } from './moods';
import { POSE_KEYS, poseOf } from './moods';
import type { MouthSpec } from './mouth';
import { Mouth, teethRegion } from './mouth';
import type { Look, SkinFn } from './sculpt';
import { smooth } from './sculpt';
import type { HeadShape, P3 } from './shapes';
import { bead, cap, ringGeo, tube } from './shapes';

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
  /** Косточка тёмных очков: от удивления взлетают на лоб, от злости сползают. */
  shades?: { bone: string; up: number };
  /** Вынос крестиков вперёд, если перед глазами очки. */
  crossLift?: number; crossColor?: string; crossGlow?: number;
  moods?: Partial<Record<Expression, Partial<Pose>>>;
}
export interface FaceRest { teeth: Region; brows: THREE.Vector3[]; eyes: THREE.Vector3[] }

const TEARS = 6;

/** Челюсть опускается вместе с нижней частью лица и бородой. */
export function jawSkin(headY: number, mouthY: number, backZ = 0.02): SkinFn {
  return (p) => ['head', 'jaw', smooth(mouthY - 0.012, mouthY - 0.06, p.y - headY) * smooth(backZ, backZ - 0.1, p.z)];
}

export function sculptFace(b: Body, f: FaceSpec): FaceRest {
  const { s } = b, e = f.eye, r = e.r, white: Look = { color: '#ffffff', rough: 0.16 }, lid: Look = { color: f.lid, rough: 0.45 };
  const brows: THREE.Vector3[] = [], eyes: THREE.Vector3[] = [];
  for (const side of SIDES) {
    const k = suf(side), x = side * e.x, z = f.shape.front(x, e.y) + e.sink;
    eyes.push(new THREE.Vector3(x, e.y, z));
    s.bone(`sock${k}`, 'head', [x, e.y, z]);
    s.bone(`lidU${k}`, `sock${k}`, [0, 0, 0]); s.bone(`lidL${k}`, `sock${k}`, [0, 0, 0]); s.bone(`pup${k}`, `sock${k}`, [0, 0, 0]);
    s.add(cap(14, 1.75), white, { bone: `sock${k}`, rot: [-Math.PI / 2, 0, 0], scale: r });
    const iris = f.irisSize ?? 0.6;
    s.add(cap(14, iris), { color: f.iris, rough: 0.2, glow: 0.12 }, { bone: `pup${k}`, rot: [-Math.PI / 2, 0, 0], scale: r * 1.032 });
    s.add(cap(12, iris * 0.62), { color: '#0d0b14', rough: 0.12 }, { bone: `pup${k}`, rot: [-Math.PI / 2, 0, 0], scale: r * 1.048 });
    s.add(cap(8, iris * 0.27), { color: '#ffffff', rough: 0.1, glow: 0.7 }, { bone: `pup${k}`, rot: [-Math.PI / 2 + iris * 0.42, 0, iris * 0.42], scale: r * 1.062 });
    s.add(cap(14, Math.PI / 2), lid, { bone: `lidU${k}`, scale: r * 1.15 });
    s.add(cap(14, Math.PI / 2), lid, { bone: `lidL${k}`, scale: [r * 1.125, -r * 1.125, r * 1.125] });
    s.add(ringGeo(1.145, 0.08, 14, 4), { color: f.lash, rough: 0.5 }, { bone: `lidU${k}`, rot: [Math.PI / 2, 0, 0], scale: r });
    if (f.lashes) for (let i = 0; i < 3; i++) {
      const a = 0.25 + i * 0.36, q = r * 1.16;
      s.add(tube([[side * Math.sin(a) * q, 0, -Math.cos(a) * q], [side * Math.sin(a + 0.12) * q * 1.22, r * 0.1, -Math.cos(a + 0.1) * q * 1.18], [side * Math.sin(a + 0.24) * q * 1.4, r * 0.36, -Math.cos(a + 0.18) * q * 1.24]], (t) => r * 0.085 * (1 - t * 0.75), { seg: 4, steps: 3, caps: false }), { color: f.lash, rough: 0.5 }, { bone: `lidU${k}` });
    }
    // Крестик поверх глаза.
    s.bone(`cross${k}`, 'head', [x, e.y, z - r * (e.sz ?? 1) * 1.16 - (f.crossLift ?? 0)]);
    for (const a of [-1, 1]) s.add(gBox(r * 1.75, r * 0.36, r * 0.2, 0), { color: f.crossColor ?? '#17131f', rough: 0.4, glow: f.crossGlow ?? 0 }, { bone: `cross${k}`, rot: [0, 0, (a * Math.PI) / 4] });
    // Бровь огибает лоб.
    const by = e.y + r * (e.sy ?? 1) + f.brow.gap, bz = f.shape.front(x, by) - (f.brow.lift ?? 0.006), { w, h, style } = f.brow;
    brows.push(new THREE.Vector3(x, by, bz));
    s.bone(`brow${k}`, 'head', [x, by, bz]);
    const arc = style === 'arch' ? 0.34 : style === 'flat' ? 0.1 : 0.2, pts: P3[] = [];
    for (let i = 0; i <= 4; i++) { const u = i / 2 - 1; pts.push([u * w / 2 * side, (1 - u * u) * w * arc * 0.5 - (u > 0 ? u * w * 0.05 : 0), f.shape.front(x + (u * w / 2) * side, by) - (f.brow.lift ?? 0.006) - bz]); }
    const thick = (t: number) => h * (style === 'arch' ? 1.05 - t * 0.7 : style === 'flat' ? 0.95 - t * 0.35 : 0.8 + 0.35 * Math.sin(t * Math.PI));
    s.add(tube(pts, thick, { seg: 6, steps: 7, flat: 0.75 }), { color: f.brow.color, rough: 0.75 }, { bone: `brow${k}` });
    if (style === 'bushy') for (let i = 0; i < 4; i++) { const u = (i / 3) * 1.5 - 0.75; s.add(tube([[u * w / 2 * side, 0, -h * 0.2], [(u + 0.12) * w / 2 * side, h * 1.05, -h * 0.75], [(u + 0.42) * w / 2 * side, h * 1.5, -h * 0.6]], (t) => h * 0.5 * (1 - t * 0.8), { seg: 4, steps: 2, caps: 'end' }), { color: f.brow.color, rough: 0.8 }, { bone: `brow${k}` }); }
  }
  for (let i = 0; i < TEARS; i++) { s.bone(`tear${i}`, 'head', [0, e.y, 0]); s.add(bead(0), { color: '#8fe0ff', rough: 0.05, glow: 0.45 }, { bone: `tear${i}`, scale: [0.014, 0.021, 0.014] }); }
  if (f.tongueOut !== false) {
    const m = f.mouth, y = m.y - m.h * 0.12;
    s.bone('tongue', 'jaw', [m.w * 0.12, y, f.shape.front(m.w * 0.12, y) + 0.012 - (m.lift ?? 0)]);
    s.add(tube([[0, 0, 0.01], [0, -0.004, -0.028], [0.002, -0.03, -0.044], [0.004, -0.07, -0.042]], (t) => m.w * (0.17 + 0.05 * Math.sin(t * 3)), { seg: 8, steps: 5, flat: 0.32, caps: 'end' }), { color: '#ff6f86', rough: 0.25 }, { bone: 'tongue' });
  }
  return { teeth: teethRegion(b.atlas, f.mouth), brows, eyes };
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
  private readonly tears: THREE.Object3D[] = []; private readonly jaw: THREE.Object3D; private readonly tongue: THREE.Object3D | null; private readonly shades: THREE.Object3D | null; private readonly shadesAt = new THREE.Vector3();
  constructor(private readonly spec: FaceSpec, private readonly rest: FaceRest, bones: Bones, mouthMaterial: THREE.Material) {
    const pair = (k: string) => [bones(`${k}L`), bones(`${k}R`)];
    this.n = { sock: pair('sock'), lidU: pair('lidU'), lidL: pair('lidL'), pup: pair('pup'), brow: pair('brow'), cross: pair('cross') };
    for (let i = 0; i < TEARS; i++) this.tears.push(bones(`tear${i}`));
    this.jaw = bones('jaw'); this.tongue = spec.tongueOut === false ? null : bones('tongue');
    this.shades = spec.shades ? bones(spec.shades.bone) : null;
    if (this.shades) this.shadesAt.copy(this.shades.position);
    this.mouth = new Mouth(spec.shape, spec.mouth, rest.teeth, mouthMaterial);
    this.target = poseOf('idle', spec.moods ?? {});
    this.x = { ...this.target }; this.v = { ...this.target };
    for (const k of POSE_KEYS) this.v[k] = 0;
    bones('head').add(this.mouth.mesh);
  }
  set(e: Expression): void {
    if (e === this.expr) return;
    this.expr = e; this.target = poseOf(e, this.spec.moods ?? {}); this.pop.kick(e === 'idle' ? 1.2 : 4.5);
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
      n.pup[i].scale.set(Math.max(0.001, x.pupil), Math.max(0.001, x.pupil), x.pupil < 0.3 ? 0.4 : 1);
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
    if (this.shades && spec.shades) {
      const y = x.shades * (x.shades > 0 ? spec.shades.up : 0.035) + pop * 0.12;
      this.shades.position.set(this.shadesAt.x, this.shadesAt.y + y + shake * 0.002, this.shadesAt.z + (x.shades > 0 ? x.shades * 0.03 : x.shades * 0.012));
      this.shades.rotation.x = x.shades > 0 ? x.shades * 0.35 : x.shades * 0.16;
    }
    this.mouth.mesh.position.y = shake * 0.0012;
    this.mouthPose.w = x.w * (1 - this.talk * 0.12); this.mouthPose.open = open; this.mouthPose.smile = x.smile; this.mouthPose.skew = x.skew; this.mouthPose.wave = x.wave;
    this.mouthPose.teeth = clamp01(x.open < 0.04 && this.talk > 0.03 ? 0.3 : x.teeth); this.mouthPose.tongue = clamp01(Math.max(x.tongue, this.talk * 0.7));
    this.mouth.update(this.mouthPose, t, jaw);
  }
  private readonly mouthPose = { w: 1, open: 0, smile: 0, skew: 0, teeth: 0, tongue: 0, wave: 0 };
}
