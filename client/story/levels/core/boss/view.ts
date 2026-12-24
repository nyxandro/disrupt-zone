/** ДИРЕКТОР.EXE вживую: позы, лицо, руки, зависания и отмена. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { MOB } from '../../../../../shared/story/mobs';
import { DIR, FACE, HEAD, PROCS } from '../../../../../shared/story/levels/core/director';
import { HOME, Y, keyAt } from '../../../../../shared/story/levels/core/layout';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../../gfx/kit';
import { fuse, liveMaterial } from '../../../../world/props/factoryKit';
import { TIME } from '../pal';
import { CORE } from '../state';
import { CHUNKS, COLLAR, FINGER, NECK, REST, plan, type Part } from './body';
import { Falling, Intern, Proc } from './extras';
import { Face, SHOW } from './face';

type Fused = ReturnType<typeof fuse>;
let clay: { parts: Fused; names: Part[]; at: THREE.Vector3[]; up: number[] } | null = null;
/** Лепится один раз: у призрака над горизонтом и у боя одна и та же геометрия. */
function model() { if (clay) return clay; const { bones, names } = plan(); return (clay = { parts: fuse(26, 0.8, bones, true), names, at: bones.map((b) => new THREE.Vector3(...b.at)), up: bones.map((b) => b.up ?? -1) }); }
/** Краска со вспышкой попадания, красным контуром и распадом в пиксели. */
function skin(): { m: THREE.MeshStandardMaterial; flash: { value: number }; rim: { value: number } } {
  const flash = { value: 0 }, rim = { value: 0.5 }, m = liveMaterial('director'), hook = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { hook.call(m, s, r); s.uniforms.uFlash = flash; s.uniforms.uRim = rim; s.uniforms.uT = TIME; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash, uRim, uT;').replace('totalEmissiveRadiance += vGlow;', 'totalEmissiveRadiance += vGlow * (1. + .2 * sin(uT * 3.)); float rimK = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4); totalEmissiveRadiance += (vec3(.16, .18, .24) + vec3(1.1, .08, .14) * uRim) * rimK * .9 + vec3(uFlash);'); };
  m.customProgramCacheKey = () => 'core-director'; return { m, flash, rim };
}
/** Жесты: сгиб двух фаланг у пяти пальцев и наклон кисти (x — вперёд, z — вбок). */
interface Gesture { curl: readonly (readonly [number, number])[]; tilt: number; roll?: number; yaw?: number }
const all = (a: number, b: number, thumb: readonly [number, number] = [a * 0.5, b * 0.5]): Gesture['curl'] => [[a, b], [a, b], [a, b], [a, b], thumb];
const G = {
  idle: { curl: [[-0.25, -0.35], [-0.35, -0.45], [-0.45, -0.55], [-0.55, -0.6], [-0.2, -0.3]], tilt: 0.95 }, point: { curl: [[0.05, 0.02], [-1.5, -1.5], [-1.55, -1.5], [-1.6, -1.5], [-0.9, -0.8]], tilt: 0.16 }, aim: { curl: [[0.05, 0.02], [-1.5, -1.5], [-1.55, -1.5], [-1.6, -1.5], [-0.9, -0.8]], tilt: 1.0 },
  fist: { curl: all(-1.55, -1.6, [-1.1, -1]), tilt: 0.3 }, open: { curl: all(0.12, 0.05), tilt: 1.5 }, slap: { curl: all(0.05, 0.02), tilt: 1.35 }, limp: { curl: all(-0.5, -0.8), tilt: 0.1 }, claw: { curl: all(-0.5, -0.9), tilt: 0.7 }, up: { curl: all(-0.1, -0.2), tilt: 2.4 },
} satisfies Record<string, Gesture>;

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), T1 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** Секунд от отмены до скрепки и сколько показывать всё вместе. */
const BIRTH = 7.6, SHOWN = 70;
/** Плечи отставлены назад: иначе лацканы протыкают экран, когда он поворачивается вбок. */
const BACK = 2.4;
const HANGS: ReadonlySet<number> = new Set([DIR.HANG, DIR.CRASH, DIR.UNDONE]);

export class DirectorView implements MobView {
  /** Настоящие директора, не призраки: пока кто-то из них на сцене, призрак над горизонтом не нужен. */
  private static readonly bodies = new Set<DirectorView>();
  static get onStage(): boolean { for (const b of DirectorView.bodies) if (b.root.parent) return true; return false; }
  readonly root = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly b = {} as Record<Part, THREE.Bone>;
  private readonly rest = new Map<THREE.Bone, THREE.Vector3>();
  private readonly paint = skin();
  private readonly face = new Face();
  private readonly tie: THREE.Mesh; private readonly tieMap: THREE.CanvasTexture;
  private readonly procs = [new Proc(), new Proc(), new Proc()];
  private readonly falling: Falling; private readonly intern = new Intern();
  private readonly hand = { L: new THREE.Vector3(-REST[0], REST[1], -REST[2]), R: new THREE.Vector3(REST[0], REST[1], -REST[2]) };
  private readonly curl = { L: new Float32Array(12), R: new Float32Array(12) };
  private act: number = DIR.IDLE; private at = 0; private talk = 0; private flash_ = 0; private glitch = 0; private power = 0; private dead = -1; private wave = 0; private pulse = 0;
  private readonly nod = new Spring(0, 90, 8); private readonly jolt = new Spring(0, 70, 7);
  private readonly head = new THREE.Vector3(0, 21, -17);

  constructor(private readonly scene: LevelScene, private readonly ghost = false) {
    const { parts, names, at, up } = model(), bones = names.map(() => new THREE.Bone());
    names.forEach((n, i) => { const o = bones[i], u = up[i]; this.b[n] = o; o.position.copy(at[i]); if (u >= 0) o.position.sub(at[u]); this.rest.set(o, o.position.clone()); (u < 0 ? this.inner : bones[u]).add(o); });
    this.inner.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones);
    for (const p of parts) { const live = !!p.geometry.getAttribute('aGlow'), m = new THREE.SkinnedMesh(p.geometry, live ? this.paint.m : p.material); m.frustumCulled = false; m.castShadow = live && !ghost; m.receiveShadow = false; this.inner.add(m); m.bind(sk, new THREE.Matrix4()); }
    for (const k of ['L', 'R'] as const) this.b[`h${k}`].scale.setScalar(FACE.hand); this.b.torso.scale.setScalar(FACE.body);
    this.root.add(this.inner); this.face.mesh.position.set(0, 0, 0.06); this.b.head.add(this.face.mesh);
    // Галстук — бегущая строка.
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 1024; const g = cv.getContext('2d')!; g.fillStyle = '#7a0a1a'; g.fillRect(0, 0, 128, 1024); g.fillStyle = '#ffffff'; g.font = '900 86px "Arial Black", Impact, "Ubuntu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'УВОЛЕН ★ '].forEach((c, i) => g.fillText(c, 64, 57 + i * 114)); this.tieMap = new THREE.CanvasTexture(cv); this.tieMap.colorSpace = THREE.SRGBColorSpace; this.tieMap.wrapT = THREE.RepeatWrapping;
    const shape = new THREE.Shape([[-0.42, 0.3], [0.42, 0.3], [0.34, -0.4], [0.86, -5.2], [0, -6.3], [-0.86, -5.2], [-0.34, -0.4]].map(([x, y]) => new THREE.Vector2(x, y))), tg = new THREE.ShapeGeometry(shape), tp = tg.getAttribute('position'), tu = tg.getAttribute('uv'); for (let i = 0; i < tp.count; i++) tu.setXY(i, 0.5 + tp.getX(i) / 1.8, tp.getY(i) / 6.6); tg.rotateY(Math.PI);
    this.tie = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: this.tieMap, side: THREE.DoubleSide })); this.tie.position.set(0, 3.0, -2.3); this.b.torso.add(this.tie);
    for (const p of this.procs) this.inner.add(p.root);
    this.falling = new Falling((x, y, z) => { scene.fx.explosion('spam', [x, y + 0.1, z], [0, 1, 0]); scene.physics.debris('glass', [x, y + 0.3, z], [0, 3, 0], 4); scene.audio.play('glass', { at: [x, y, z], vol: 0.5, pitch: 0.8 }); });
    const [ix, , iz] = keyAt(1, 5); this.intern.root.position.set(ix, Y.keys, iz);
    if (!ghost) { scene.scene.add(this.falling.mesh, this.intern.root); DirectorView.bodies.add(this); }
    this.power = ghost ? 1 : 0;
  }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; } else this.at = Math.abs(this.at + dt - f.actTime) > 0.2 ? f.actTime : this.at + dt;
    this.falling.update(dt); this.intern.update(dt, t); this.nod.update(0, dt); this.jolt.update(0, dt); this.talk = Math.max(0, this.talk - dt); this.glitch = Math.max(0, this.glitch - dt * 1.6); this.flash_ = Math.max(0, this.flash_ - dt * 8); this.wave = Math.max(0, this.wave - dt);
    this.paint.flash.value = damp(this.paint.flash.value, 0, 14, dt); this.tieMap.offset.y += dt * (HANGS.has(this.act) ? 0.04 : 0.22);
    const p = f.p, hang = HANGS.has(this.act), low = f.hp < 0.34;
    this.paint.rim.value = damp(this.paint.rim.value, hang ? 0 : low ? 1 : 0.45, 4, dt);
    if (this.dead >= 0) { this.collapse(dt, t, f); return; }
    // Башня дышит: глыбы ходят вразнобой.
    for (let i = 0; i < CHUNKS; i++) { const o = this.b[`t${i}`], r = this.rest.get(o)!, k = Math.sin(t * 0.9 + i * 1.7); o.position.set(r.x * (1 + k * 0.03), r.y + k * 0.12, r.z); o.rotation.set(Math.sin(t * 0.6 + i) * 0.03, Math.sin(t * 0.4 + i * 2) * 0.06, 0); }
    const lean = clamp01(p[2] / 22), tr = this.b.torso; tr.rotation.set(-0.12 - 0.22 * lean + Math.sin(t * 1.1) * 0.012 + this.jolt.x * 0.03, -p[0] * 0.02, Math.sin(t * 0.7) * 0.02 - p[0] * 0.012); tr.position.set(0, 12.6 + Math.sin(t * 1.2) * 0.12 - (hang ? 0.5 : 0), BACK - lean * 1.6);
    this.headTo(dt, t, f, hang); this.neck();
    this.arms(dt, t, f, hang);
    const bits = Math.round(p[7]); for (let i = 0; i < 3; i++) { const q = this.procs[i]; q.show(CORE.cast[i] ?? 0); q.root.position.set(p[0] + PROCS[i][0], p[1] + PROCS[i][1] + Math.sin(t * 1.6 + i * 2) * 0.12, -p[2] - 0.6); q.update(dt, t, ((bits >> i) & 1) === 1, i); }
    this.express(dt, t, f, hang);
    if (!this.ghost) this.scene.audio.loop('machine', 'director', { at: [f.x + p[0], f.y + p[1], f.z + p[2]], vol: hang ? 0.25 : 0.4, pitch: hang ? 0.35 : 0.55 });
  }

  private headTo(dt: number, t: number, f: MobFrame, hang: boolean): void {
    const [x, y, fwd] = f.p, h = this.b.head; this.head.set(x, y, -fwd); h.position.copy(this.head); h.position.x += Math.sin(t * 47) * 0.12 * this.glitch; h.position.y += this.nod.x * 0.25;
    // Экран поворачивается к нам: глаз — в системе моба.
    A.copy(f.eye).sub(this.root.position); A.applyAxisAngle(UPV, -this.root.rotation.y).sub(this.head); const yaw = Math.atan2(-A.x, -A.z), pitch = Math.atan2(A.y, Math.hypot(A.x, A.z));
    const roar = this.act === DIR.ROAR || this.act === DIR.BOOT ? 1 : 0; E.set(Math.max(-0.75, Math.min(0.35, pitch * 0.8)) + this.nod.x * 0.05 + (hang ? 0.12 : 0) - roar * 0.08, Math.max(-0.7, Math.min(0.7, yaw * 0.75)), Math.sin(t * 0.8) * 0.03 + (hang ? 0.2 * Math.sin(t * 1.5) : 0) + this.jolt.x * 0.02, 'YXZ');
    Q.setFromEuler(E); h.quaternion.slerp(Q, 1 - Math.exp(-dt * 6)); const kick = 1 + this.wave * 0.06 * Math.sin(this.wave * 30); h.scale.setScalar(kick * FACE.k);
    for (let i = 0; i < 6; i++) { const o = this.b[`s${i}`], r = this.rest.get(o)!; o.position.set(r.x + Math.sin(t * 0.7 + i * 1.3) * 0.2, r.y + Math.cos(t * 0.9 + i * 2) * 0.22 - (hang ? 0.6 : 0), r.z); o.rotation.set(Math.sin(t + i) * 0.08, Math.sign(r.x) * -0.2 + Math.sin(t * 0.6 + i) * 0.12, hang ? Math.sign(r.x) * 0.5 : Math.sin(t * 1.3 + i) * 0.05); }
  }
  /** Шея — дуга от воротника до затылка. */
  private neck(): void {
    A.set(COLLAR[0], (COLLAR[1] - 12.6) * FACE.body, COLLAR[2]).applyEuler(this.b.torso.rotation).add(this.b.torso.position); C.set(0, 0, 3.6 * FACE.k).applyQuaternion(this.b.head.quaternion).add(this.b.head.position); const far = A.distanceTo(C);
    B.set((A.x + C.x) / 2, Math.max(A.y, C.y) + far * 0.34, (A.z + C.z) / 2 + far * 0.12); const at = (k: number, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(A, (1 - k) * (1 - k)).addScaledVector(B, 2 * k * (1 - k)).addScaledVector(C, k * k);
    for (let i = 0; i < NECK; i++) { const k = (i + 0.5) / NECK, o = this.b[`n${i}`]; at(k, o.position); at(Math.min(1, k + 0.03), D).sub(at(Math.max(0, k - 0.03), T1)); const l = D.length(); D.divideScalar(l || 1); M.lookAt(o.position, T1.copy(o.position).add(D), UPV); o.quaternion.setFromRotationMatrix(M); o.scale.set(1 - k * 0.2, 1 - k * 0.2, Math.max(0.8, (l / 0.06) / NECK * 0.92)); }
  }

  // ───────────── руки ─────────────

  private gesture(own: boolean): Gesture {
    switch (this.act) {
      case DIR.SELECT: case DIR.WIPE: case DIR.UNDERLINE: case DIR.TYPE: return own ? G.point : G.idle;
      case DIR.FIST: return own ? G.point : G.claw;
      case DIR.STAMP: return own ? G.fist : G.idle;
      case DIR.FINGERS: return own ? G.slap : G.claw;
      case DIR.SWIPE: return own ? G.slap : G.claw;
      case DIR.ERRORS: case DIR.COINS: return G.up;
      case DIR.CLOCK: return G.aim; case DIR.ROAR: case DIR.BOOT: return G.open; case DIR.SHUT: return G.claw;
      case DIR.HANG: case DIR.CRASH: case DIR.UNDONE: return G.limp; default: return G.idle;
    }
  }
  private arms(dt: number, t: number, f: MobFrame, hang: boolean): void {
    for (const [k, s] of [['L', -1], ['R', 1]] as const) {
      const own = Math.abs(f.p[6]) > 0.5 && Math.sign(f.p[6]) === s, h = this.hand[k], g = this.gesture(own), o = this.b[`h${k}`], low = HEAD.keys[1] + 2 > f.p[1];
      let rate = 7;
      if (own) { A.set(f.p[3], f.p[4] + 3.4, -f.p[5]); rate = 18; }
      else if (hang) A.set(s * 14.6, f.p[1] - 8 + Math.sin(t * 1.4 + s) * 0.2, -f.p[2] + 1);
      else if (this.act === DIR.ROAR || this.act === DIR.BOOT) A.set(s * 17 + Math.sin(t * 30) * 0.12, f.p[1] + 5, -f.p[2] + 2);
      else if (this.act === DIR.ERRORS || this.act === DIR.COINS) A.set(s * 15.6, f.p[1] + 2.4 + Math.sin(t * 6 + s) * 0.7, -f.p[2] - 1.5);
      else if (this.act === DIR.CLOCK) { const a = this.at * 1.3 + (s > 0 ? Math.PI : 0); A.set(Math.sin(a) * 11, f.p[1] - 1 + Math.cos(a) * 6, -f.p[2] - 2); }
      else if (this.act === DIR.SHUT) A.set(s * 10.6 + Math.sin(t * 26) * 0.12, f.p[1] - 1, -f.p[2] - 0.9);
      else A.set(s * (low ? 16.4 : 15.4) + Math.sin(t * 0.9 + s) * 0.5, f.p[1] - (low ? 7.6 : 7.2) + Math.sin(t * 1.3 + s * 2) * 0.45, -f.p[2] - 0.6 + Math.cos(t * 0.8 + s) * 0.5);
      h.x = damp(h.x, A.x, rate, dt); h.y = damp(h.y, A.y, rate, dt); h.z = damp(h.z, A.z, rate, dt); o.position.copy(h);
      const c = this.curl[k], quick = 1 - Math.exp(-dt * 12), tap = own && this.act === DIR.TYPE ? Math.sin(this.at * 15) * 0.25 : 0; for (let i = 0; i < 5; i++) for (const n of [0, 1] as const) c[i * 2 + n] += (g.curl[i][n] + (hang ? 0 : Math.sin(t * 1.7 + i + s) * 0.04) - c[i * 2 + n]) * quick; c[10] += (g.tilt + tap - c[10]) * quick; c[11] += ((own ? 0 : s * 0.24) - c[11]) * quick;
      o.rotation.set(c[10], s * -0.12, c[11], 'YXZ'); for (let i = 0; i < 5; i++) { const fl = this.b[`f${k}${i}`], tp = this.b[`g${k}${i}`]; fl.rotation.set(c[i * 2], 0, i === 4 ? s * 0.9 : s * (FINGER[i][0] * 0.12)); tp.rotation.x = c[i * 2 + 1]; }
    }
  }

  // ───────────── лицо ─────────────

  private express(dt: number, t: number, f: MobFrame, hang: boolean): void {
    const s = this.face.s, act = this.act, roar = act === DIR.ROAR || act === DIR.BOOT, busy = act !== DIR.IDLE && !hang;
    this.power = damp(this.power, 1, act === DIR.BOOT ? 1.6 : 5, dt); s.on = act === DIR.BOOT && this.at < 1.1 && !this.ghost ? clamp01(this.at) : this.power;
    A.copy(f.eye); this.b.head.updateWorldMatrix(true, false); A.applyMatrix4(M.copy(this.b.head.matrixWorld).invert()); const lx = Math.max(-1, Math.min(1, -A.x / Math.max(4, -A.z) * 1.3)), ly = Math.max(-1, Math.min(1, A.y / Math.max(4, -A.z) * 1.6)); s.look.x = damp(s.look.x, lx, 9, dt); s.look.y = damp(s.look.y, ly, 9, dt);
    const blink = (t + 0.7) % 4.3 < 0.12 || (t % 11.7) < 0.1; s.eye = damp(s.eye, blink ? 0.05 : roar ? 1.25 : act === DIR.SHUT ? 0.7 : 1, 26, dt); s.anger = damp(s.anger, act === DIR.COINS ? -0.4 : roar || busy ? 1 : f.hp < 0.34 ? 0.9 : 0.55, 8, dt);
    const speak = this.talk > 0 ? 0.35 + 0.35 * Math.abs(Math.sin(t * 17)) : 0; s.mouth = damp(s.mouth, roar ? 0.9 + 0.1 * Math.sin(t * 40) : act === DIR.COINS ? 0.7 : speak, 18, dt); s.smile = damp(s.smile, act === DIR.COINS || act === DIR.SELECT ? 1 : roar || act === DIR.SHUT ? -0.8 : 0.45, 6, dt); s.hot = damp(s.hot, roar ? 1 : f.hp < 0.34 ? 0.65 : busy ? 0.3 : 0.08, 5, dt);
    const show = act === DIR.HANG ? (this.captcha ? SHOW.CAPTCHA : SHOW.THINK) : act === DIR.CRASH || act === DIR.UNDONE ? SHOW.CRASH : act === DIR.SHUT ? SHOW.SHUT : 0; if (show) s.show = show; const want = show === 0 ? 0 : act === DIR.SHUT ? (Math.sin(t * 2.4) > 0.1 ? 1 : 0) : 1; s.mix = damp(s.mix, want, 14, dt); s.flash = this.flash_ * 0.3; s.glitch = Math.max(this.glitch, hang ? 0.16 + 0.2 * Math.max(0, Math.sin(t * 3.1)) : 0, act === DIR.SHUT ? 0.35 : 0);
    if (!this.ghost && hang && Math.random() < dt * 4) { B.set((Math.random() - 0.5) * FACE.w * 2, (Math.random() - 0.5) * FACE.h * 2, -0.4).applyMatrix4(this.b.head.matrixWorld); this.scene.fx.trail('bolt', B, 0.1); if (Math.random() < 0.3) this.scene.audio.play('sparks', { at: [B.x, B.y, B.z], vol: 0.6 }); }
    // Брови ходят по безелю.
    for (const [n, q] of [['browL', -1], ['browR', 1]] as const) { const o = this.b[n], r = this.rest.get(o)!; o.position.set(r.x, r.y + 0.35 - s.anger * 0.55 + (hang ? 0.7 : 0), r.z); o.rotation.z = q * (hang ? -0.2 : 0.34 * s.anger); }
    this.face.push();
  }
  private captcha = false;

  // ───────────── события ─────────────

  private spot(o: THREE.Object3D): V3 { o.updateWorldMatrix(true, false); A.setFromMatrixPosition(o.matrixWorld); return [A.x, A.y, A.z]; }
  play(what: string, p?: V3): void {
    const { fx, audio, physics } = this.scene, head = (): V3 => this.spot(this.b.head);
    switch (what) {
      case 'hurt': this.nod.kick(-1.2); return; case 'crit': this.nod.kick(-3); this.jolt.kick(3); return;
      case 'say': this.talk = 1.4; return;
      case 'frame': audio.play('useTick', { at: p, vol: 0.8, pitch: 0.7 }); return;
      case 'delete': if (p) { fx.burst('keys', A.set(p[0], p[1] + 0.4, p[2]), '#ffffff'); audio.play('propBreak', { at: p, vol: 1, pitch: 0.6 }); this.scene.shake(p, 0.4); } return;
      case 'restore': if (p) audio.play('useDone', { at: p, vol: 0.5, pitch: 0.8 }); return;
      case 'window': if (p) this.falling.drop(p[0], p[1], p[2]); return;
      case 'errors': audio.play('alarm', { at: head(), vol: 0.7, pitch: 1.6 }); return;
      case 'windup': audio.play('charge', { at: p, vol: 0.6, pitch: 0.6 }); return;
      case 'slam': case 'stamped': case 'key': if (p) { fx.explosion(what === 'key' ? 'mug' : 'chunk', [p[0], p[1] + 0.1, p[2]], [0, 1, 0]); if (what === 'key') audio.play('hitKeyboard', { at: p, vol: 0.9, pitch: 0.5 }); else { this.scene.shake(p, 0.6); physics.debris('key', [p[0], p[1] + 0.3, p[2]], [0, 4, 0], 4); } } return;
      case 'procs': audio.play('mobSpawn', { at: head(), vol: 1, pitch: 0.6 }); this.glitch = 1; return;
      case 'proc': if (p) { fx.explosion('rocket', p, [0, 0, 1]); physics.debris('glass', p, [0, 3, 4], 8); audio.play('glass', { at: p, vol: 1, pitch: 0.7 }); } this.nod.kick(-6); this.glitch = 0.8; return;
      case 'hang': case 'nap': case 'crash': this.captcha = what === 'nap'; this.glitch = 1; this.nod.kick(-8); audio.play('mobDie', { at: head(), vol: 1, pitch: 0.4 }); audio.play('sad', { at: head(), vol: 0.8, pitch: 0.6 }); this.scene.shake(head(), 0.5); return;
      case 'undo': this.glitch = 1; this.captcha = false; this.flash_ = 1; this.nod.kick(-14); this.jolt.kick(12); this.wave = 0.6; fx.explosion('rocket', head(), [0, 0, 1]); audio.play('bossHit', { at: head(), vol: 1, pitch: 0.8 }); this.scene.shake(head(), 1); return;
      case 'wake': this.glitch = 0.7; audio.play('bossRoar', { at: head(), vol: 0.8, pitch: 1.25 }); return;
      case 'roar': case 'sweep': audio.play('bossRoar', { at: head(), vol: 1, pitch: what === 'roar' ? 0.9 : 0.75 }); this.glitch = 0.6; this.scene.shake(head(), 0.7); return;
      case 'shut': audio.play('alarm', { at: head(), vol: 1, pitch: 0.7 }); this.glitch = 1; return;
      case 'offended': this.nod.kick(4); this.talk = 0.8; return;
    }
  }
  flash(k: number): void { this.flash_ = Math.max(this.flash_, k * 0.7); this.paint.flash.value = Math.max(this.paint.flash.value, k * 0.12); }

  // ───────────── отмена ─────────────

  die(): number { this.dead = 0; this.glitch = 1; this.captcha = false; this.scene.audio.play('bossDie', { at: this.spot(this.b.head), vol: 1, pitch: 0.8 }); return SHOWN; }
  /** Отмена разматывает его обратно: глыбы отрываются и гаснут пикселями, руки лопаются, голова падает на клавиши и сжимается в скрепку. */
  private collapse(dt: number, t: number, f: MobFrame): void {
    const d0 = this.dead, d = (this.dead += dt), { fx, audio } = this.scene, { b } = this, s = this.face.s; if (d0 > BIRTH + 2.5) return;
    const crossed = (x: number) => d0 < x && d >= x, world = (x: number, y: number, z: number): V3 => [HOME[0] - x, HOME[1] + y, HOME[2] - z];
    for (let i = 0; i < CHUNKS; i++) { const o = b[`t${i}`], r = this.rest.get(o)!, from = 0.9 + (CHUNKS - 1 - i) * 0.3, k = clamp01((d - from) / 2.2); if (crossed(from)) { const w = world(r.x, r.y, r.z - 1); fx.explosion('chunk', w, [0, 1, 0]); fx.burst('keys', A.set(w[0], w[1], w[2]), i % 2 ? '#ffffff' : '#ff2138'); if (i % 2) audio.play('propBreak', { at: w, vol: 1, pitch: 0.5 + i * 0.05 }); this.scene.shake(w, 0.4); } o.position.set(r.x * (1 + k * 2.4), r.y + 7 * k - 3 * k * k, r.z - k * 5); o.rotation.set(k * 5, k * (i % 2 ? 4 : -4), k * 3); o.scale.setScalar(Math.max(0.0001, 1 - ease.in(k))); }
    for (const [k, at] of [['L', 1.4], ['R', 2.1]] as const) { const o = b[`h${k}`]; if (crossed(at)) { const w = this.spot(o); fx.explosion('rocket', w, [0, 1, 0]); fx.burst('confetti', A.set(w[0], w[1], w[2])); audio.play('mugBreak', { at: w, vol: 1, pitch: 0.6 }); } o.scale.setScalar(d < at ? FACE.hand + 0.3 * Math.max(0, 1 - (at - d)) * Math.abs(Math.sin(t * 30)) : 0.0001); }
    for (const p of this.procs) p.root.visible = false;
    const tk = clamp01((d - 3.8) / 1.8); b.torso.position.set(0, 12.6 - ease.in(tk) * 26, BACK); b.torso.rotation.set(-tk * 0.8, tk, tk * 0.6); b.torso.scale.setScalar(Math.max(0.0001, FACE.body * (1 - tk))); if (crossed(4.2)) audio.play('slam', { at: world(0, 6, 0), vol: 1, pitch: 0.6 });
    // Голова: дёргается, роняется на клавиатуру, складывается.
    const [kx, , kz] = keyAt(1, 5), hk = clamp01((d - 4.6) / 1.5), sk = clamp01((d - 6.4) / 1.1), h = b.head, tx = HOME[0] - kx, ty = Y.keys - HOME[1] + FACE.h * FACE.k * (1 - sk * 0.86) + 0.4, tz = HOME[2] - kz; A.set(f.p[0], f.p[1], -f.p[2]); B.set(tx, ty, tz); h.position.lerpVectors(A, B, ease.in(hk)); h.position.x += Math.sin(t * 60) * 0.18 * (1 - hk); if (crossed(6.1)) { const w: V3 = [kx, Y.keys, kz]; fx.explosion('rocket', w, [0, 1, 0]); audio.play('slam', { at: w, vol: 1, pitch: 0.5 }); this.scene.shake(w, 1); this.scene.physics.debris('key', [kx, Y.keys + 1, kz], [0, 7, 0], 16); }
    h.scale.setScalar(Math.max(0.0001, FACE.k * (1 - ease.inOut(sk)))); h.rotation.set(-0.1 * hk, 0, Math.sin(t * 50) * 0.04 * (1 - hk)); if (d < 4.6) this.neck(); else for (let i = 0; i < NECK; i++) { const o = b[`n${i}`]; o.scale.setScalar(Math.max(0.0001, 1 - clamp01((d - 4.6 - i * 0.06) / 0.5))); o.position.y -= dt * 9; }
    s.show = SHOW.CRASH; s.mix = d < 1 ? 0 : 1; s.eye = 1.2; s.anger = -0.8; s.mouth = 0.6; s.glitch = 0.6; s.on = 1 - clamp01((d - 6.3) / 0.8); s.hot = 0; this.face.push();
    if (crossed(BIRTH)) { h.visible = false; this.inner.visible = false; this.intern.appear(); fx.burst('confetti', A.set(kx, Y.keys + 1.2, kz)); fx.burst('spawn', A, '#ffffff'); audio.play('captcha', { at: [kx, Y.keys + 1, kz], vol: 0.8, pitch: 1.5 }); }
  }
  dispose(): void { DirectorView.bodies.delete(this); this.falling.dispose(); this.falling.mesh.removeFromParent(); this.intern.root.removeFromParent(); this.face.dispose(); this.paint.m.dispose(); this.tieMap.dispose(); }
}
