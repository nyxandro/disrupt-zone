/** Дедлайн вживую: позы, лицо, пар, стекло и последний путь в следующий квартал. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { MOB } from '../../../../../shared/story/mobs';
import { BIG, DL, HAND_AT, HAND_HIGH, HAND_LOW, VALVES, headAt } from '../../../../../shared/story/levels/train/deadline';
import { RAILTOP } from '../../../../../shared/story/levels/train/layout';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Spring, canvasTexture, clamp01, damp, ease } from '../../../../gfx/kit';
import { fuse, liveMaterial } from '../../../../world/props/factoryKit';
import { ARM_F, ARM_U, SHOULDER, TORSO_Y, plan, type DlBone } from './body';
import { Digits, Steam } from './steam';

type Fused = ReturnType<typeof fuse>;
let clay: { parts: Fused; names: DlBone[]; at: THREE.Vector3[]; up: number[] } | null = null;
/** Лепится один раз: у жизни уровня и у боя одна и та же геометрия. */
function model() {
  if (clay) return clay;
  const { bones, names } = plan();
  clay = { parts: fuse(12, 0.72, bones, true), names, at: bones.map((b) => new THREE.Vector3(...b.at)), up: bones.map((b) => b.up ?? -1) };
  return clay;
}
/** Краска со вспышкой попадания и жаром от давления. */
function skin(): { m: THREE.MeshStandardMaterial; flash: { value: number }; heat: { value: number } } {
  const flash = { value: 0 }, heat = { value: 0 }, m = liveMaterial('deadline'), hook = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    hook.call(m, s, r); s.uniforms.uFlash = flash; s.uniforms.uHeat = heat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash, uHeat; varying float vHigh;')
      .replace('totalEmissiveRadiance += vGlow;', 'totalEmissiveRadiance += vGlow * (1. + uHeat * .6); float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6); totalEmissiveRadiance += (diffuseColor.rgb * .7 + vec3(.12, .10, .22)) * rim * .7; totalEmissiveRadiance += vec3(1.1, .16, .04) * uHeat * smoothstep(2., 8., vHigh) * (.22 + rim * .9) + vec3(uFlash);');
  };
  m.customProgramCacheKey = () => 'train-deadline';
  return { m, flash, heat };
}
let digitsMap: THREE.CanvasTexture | null = null;
const digitArt = () => (digitsMap ??= canvasTexture(1408, 160, (g, w, h) => { const W = w / 11; for (let i = 0; i < 11; i++) { g.fillStyle = i === 10 ? '#3a1030' : '#ffe9c4'; g.fillRect(i * W, 0, W, h); if (i === 10) break; g.strokeStyle = '#d01530'; g.lineWidth = 10; g.strokeRect(i * W + 6, 6, W - 12, h - 12); g.fillStyle = '#d01530'; g.font = '900 136px "Arial Black", Impact, "Ubuntu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i), (i + 0.5) * W, h / 2 + 8); g.fillStyle = 'rgba(60,10,40,.5)'; g.fillRect(i * W, h / 2 - 2, W, 4); } }));
const glare = () => canvasTexture(256, 256, (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.beginPath(); g.arc(c, c, c - 2, 0, 7); g.clip(); g.fillStyle = 'rgba(150,215,255,.22)'; g.fillRect(0, 0, w, w); g.transform(1, 0, -0.5, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(120, 0, 34, w); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(168, 0, 10, w); g.fillRect(300, 0, 20, w); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(235,250,255,.95)'; g.lineWidth = 9; g.beginPath(); g.arc(c, c, c - 7, 0, 7); g.stroke(); });

const S = new THREE.Vector3(), H = new THREE.Vector3(), E = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), UPV = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
const DEATH = 7.4;
/** Высота кулака, лежащего на настиле арены, на чертеже. */
const DECK_Y = (0.95 - RAILTOP) / BIG;

export class DeadlineView implements MobView {
  readonly root = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly b = {} as Record<DlBone, THREE.Bone>;
  private readonly rest = new Map<THREE.Bone, THREE.Vector3>();
  private readonly paint = skin();
  private readonly meshes: THREE.SkinnedMesh[] = [];
  private readonly glass: THREE.Mesh; private readonly board: THREE.Mesh; private readonly led: THREE.CanvasTexture; private shown = '';
  readonly steam = new Steam(); readonly digits: Digits;
  private readonly hand = { L: new THREE.Vector3(-3.7, 4.3, -3), R: new THREE.Vector3(3.7, 4.3, -3) };
  private act = -1; private at = 0; private roll = 0; private lastZ = NaN; private spin = 0;
  private jaw = 0; private ring = 0; private hurt = 0; private shine = 0; private angry = 1; private dead = -1; private bang = 0; private lastTick = -1; private smokeT = 0;
  private readonly nod = new Spring(0, 120, 9); private readonly rock = new Spring(0, 90, 7);
  private readonly head = { x: 0, y: 0, z: 0 };

  constructor(private readonly scene: LevelScene, private readonly ghost = false) {
    const { parts, names, at, up } = model(), bones = names.map(() => new THREE.Bone());
    names.forEach((n, i) => { const o = bones[i], u = up[i]; this.b[n] = o; o.position.copy(at[i]); if (u >= 0) o.position.sub(at[u]); this.rest.set(o, o.position.clone()); (u < 0 ? this.inner : bones[u]).add(o); });
    this.inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones);
    for (const p of parts) { const own = (p.geometry.getAttribute('aGlow') ? this.paint.m : p.material), m = new THREE.SkinnedMesh(p.geometry, own); m.frustumCulled = false; m.castShadow = !!p.geometry.getAttribute('aGlow') && !ghost; m.receiveShadow = true; this.inner.add(m); m.bind(sk, new THREE.Matrix4()); this.meshes.push(m); }
    this.root.add(this.inner);
    this.glass = new THREE.Mesh(new THREE.CircleGeometry(2.08, 40).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: glare(), transparent: true, roughness: 0.05, metalness: 0.1, depthWrite: false, emissive: '#bfe8ff', emissiveIntensity: 0 }));
    this.glass.position.set(0, 0, -0.62); this.glass.renderOrder = 6; this.b.head.add(this.glass);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; this.led = new THREE.CanvasTexture(cv); this.led.colorSpace = THREE.SRGBColorSpace;
    this.board = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.86).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: this.led, toneMapped: false })); this.board.position.set(0, 3.05, 0.08); this.b.head.add(this.board);
    this.digits = new Digits(digitArt(), (x, y, z) => { scene.fx.explosion('chunk', [x, y + 0.1, z], [0, 1, 0]); scene.shake([x, y, z], 0.35); });
    scene.scene.add(this.steam.mesh, this.digits.mesh);
    this.clock(170);
  }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; } else this.at = Math.abs(this.at + dt - f.actTime) > 0.15 ? f.actTime : this.at + dt;
    const [turn, lean, long, short, aim, left, steam, bits] = f.p, open = (f.flags & MOB.OPEN) !== 0, a = this.at, act = this.act, b = this.b;
    this.hurt = Math.max(0, this.hurt - dt * 3); this.ring = Math.max(0, this.ring - dt); this.shine = Math.max(0, this.shine - dt * 4); this.nod.update(0, dt); this.rock.update(0, dt);
    // Колёса и шатуны: едет вместе с поездом, поэтому крутятся всегда, быстрее — когда догоняет.
    const rolling = Number.isNaN(this.lastZ) ? 0 : Math.max(-30, Math.min(30, (f.z - this.lastZ) / Math.max(dt, 1e-3))); this.lastZ = f.z; this.roll = damp(this.roll, rolling, 6, dt); this.spin += (20 - this.roll) * dt / 1.12;
    for (let i = 0; i < 10; i++) b[`w${i}`].rotation.z = (i % 2 ? 1 : 1) * this.spin + (i % 2 ? Math.PI / 2 : 0);
    for (const [n, o] of [['rodF', 0], ['rodB', Math.PI / 2]] as const) { const r = this.rest.get(b[n])!; b[n].position.set(r.x - Math.sin(this.spin + o) * 0.55, r.y + Math.cos(this.spin + o) * 0.55, r.z); }
    const bump = Math.sin(t * 13) * 0.02 + Math.sin(t * 21.7) * 0.014, fury = act === DL.PRESSURE ? steam : act === DL.ROAR || act === DL.FINAL ? 0.8 : 0;
    this.inner.position.set(Math.sin(t * 47) * 0.05 * fury, bump, 0); this.inner.rotation.set(0, 0, 0); this.inner.scale.setScalar(BIG);
    if (this.dead >= 0) this.leave(dt, t);
    // Туловище наклоняется к поезду вместе с головой.
    const breath = Math.sin(t * 2.1) * 0.02; b.torso.rotation.set(-0.05 - 0.38 * lean + breath + (act === DL.ROAR ? 0.12 : 0) + this.rock.x * 0.05, turn * 0.35, Math.sin(t * 1.1) * 0.015); b.torso.scale.set(1 + 0.05 * fury + breath * 0.5, 1 - breath * 0.5, 1 + 0.05 * fury + breath * 0.5); b.torso.updateMatrix();
    this.face(dt, t, f, turn, lean, open, left);
    for (let n = 0; n < 3; n++) { const v = b[(['v0', 'v1', 'v2'] as const)[n]], on = (Math.round(bits) >> n) & 1, r = this.rest.get(v)!, k = damp(v.scale.x, on ? 1.34 + Math.sin(t * 14 + n) * 0.13 : 0.02, 10, dt); v.scale.setScalar(k); v.position.set(r.x, r.y, r.z + (1 - Math.min(1, k)) * 1.2); v.rotation.z += on ? dt * 5 : 0; }
    this.arm('L', -1, dt, t, long, aim, lean); this.arm('R', 1, dt, t, short, aim, lean);
    b.shL.rotation.x = t * (0.5 + fury * 5); b.shR.rotation.x = -t * (0.5 + fury * 5);
    this.paint.heat.value = damp(this.paint.heat.value, Math.max(fury, f.hp < 0.34 ? 0.28 + 0.12 * Math.sin(t * 5) : 0), 5, dt); this.paint.flash.value = damp(this.paint.flash.value, 0, 14, dt);
    this.breathe(dt, t, f, steam, bits);
    this.steam.update(dt); this.digits.update(dt);
    if (!this.ghost && this.dead < 0) this.scene.audio.loop('ride', 'deadline', { at: [f.x, f.y + 1, f.z], vol: 0.75, pitch: 0.62 + Math.abs(this.roll) * 0.02 });
  }

  /** Голова-будильник: взгляд, брови, пасть, стрелки. */
  private face(dt: number, t: number, f: MobFrame, turn: number, lean: number, open: boolean, left: number): void {
    const { b, at: a, act } = this, h = headAt(lean, turn, this.head), tick = Math.floor(t * 2) !== this.lastTick;
    const roar = act === DL.ROAR || act === DL.FINAL || act === DL.RAM ? 1 : 0, shake = act === DL.PRESSURE ? f.p[6] : roar * 0.5 + this.ring * 0.4;
    b.head.position.set(h.x + Math.sin(t * 43) * 0.07 * shake, h.y + Math.sin(t * 1.7) * 0.12 * (1 - lean) + this.nod.x * 0.2 + Math.cos(t * 51) * 0.05 * shake, h.z);
    b.head.rotation.set(-0.3 + 0.22 * lean + (roar ? 0.26 : 0) + this.nod.x * 0.1 - (act === DL.SHOT ? 0.12 : 0), turn, Math.sin(t * 0.9) * 0.05 + (open ? 0.13 * Math.sin(t * 2.2) : 0) + (Math.floor(t * 2) % 2 ? 0.02 : -0.02), 'YXZ');
    // Шея тянется от воротника к затылку.
    S.set(0, 4.2, 0).applyMatrix4(b.torso.matrix); H.set(0, -0.5, 1.7).applyEuler(b.head.rotation).add(b.head.position); D.copy(H).sub(S); const len = Math.max(0.3, D.length()); b.neck.position.copy(S); b.neck.quaternion.setFromUnitVectors(UPV, D.divideScalar(len)); b.neck.scale.set(1, len, 1);
    const want = open ? 0.45 + 0.25 * Math.sin(t * 5) : roar ? 0.8 + 0.2 * Math.sin(t * 24) : act === DL.RAIN || act === DL.SHOT ? 0.5 : act === DL.PRESSURE ? 0.15 + 0.3 * f.p[6] : (t * 2) % 1 < 0.22 ? 0.16 : 0.02;
    this.jaw = damp(this.jaw, want, 16, dt); b.jaw.rotation.x = -this.jaw * 0.75; b.jaw.position.y = this.rest.get(b.jaw)!.y - this.jaw * 0.2;
    // Зрачки на нас; оглушённый — глаза в кучку и по кругу.
    P.copy(f.eye); this.b.head.updateWorldMatrix(true, false); P.applyMatrix4(M.copy(b.head.matrixWorld).invert());
    const px = Math.max(-1, Math.min(1, P.x / Math.max(3, -P.z) * 1.4)) * 0.17, py = Math.max(-1, Math.min(1, (P.y - 0.6) / Math.max(3, -P.z) * 1.4)) * 0.17;
    for (const [e, p, s] of [['eyeL', 'pupL', -1], ['eyeR', 'pupR', 1]] as const) { b[p].position.set(open ? Math.cos(t * 7 * s) * 0.17 : px, open ? Math.sin(t * 7 * s) * 0.17 : py, this.rest.get(b[p])!.z); const blink = (t + 0.3) % 3.7 < 0.12 ? 0.12 : 1; b[e].scale.set(1, damp(b[e].scale.y, open ? 1.15 : blink, 26, dt), 1); }
    this.angry = damp(this.angry, open ? -0.7 : 1, 8, dt); b.browL.rotation.z = -0.34 * this.angry; b.browR.rotation.z = 0.34 * this.angry; const by = this.rest.get(b.browL)!.y - 0.1 * this.angry + (roar ? -0.06 : 0) + (open ? 0.2 : 0); b.browL.position.y = b.browR.position.y = by;
    b.minute.rotation.z = -(left / 170) * Math.PI * 1.55 + (Math.floor(t * 2) % 2 ? 0.02 : 0); b.hour.rotation.z = -0.2 - (left / 170) * 0.5;
    b.hammer.rotation.z = this.ring > 0 || roar ? Math.sin(t * 60) * 0.75 : Math.sin(t * Math.PI * 2) * 0.12; b.cuckoo.visible = this.dead > 1.6;
    const g = this.glass.material as THREE.MeshStandardMaterial; this.glass.visible = !open && this.dead < 0; g.emissiveIntensity = this.shine * 1.4; g.opacity = 0.85;
    if (tick) { this.lastTick = Math.floor(t * 2); if (!this.ghost && this.dead < 0 && act !== DL.BROKEN) this.scene.audio.play('lever', { at: [f.x, f.y + 8, f.z], vol: 0.35, pitch: this.lastTick % 2 ? 1.9 : 1.6 }); }
    this.clock(left); void a;
  }
  private clock(left: number): void {
    const s = this.dead >= 0 ? 'КУ-КУ' : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; if (s === this.shown) return; this.shown = s;
    const c = this.led.image as HTMLCanvasElement, g = c.getContext('2d')!; g.fillStyle = '#12040c'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#e8a83c'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 88); g.font = '900 68px "Arial Black", Consolas, "Ubuntu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = left < 30 ? '#ff3b30' : '#ffb347'; g.shadowColor = g.fillStyle; g.shadowBlur = 14; g.fillText(s, 128, 52, 226); g.shadowBlur = 0; this.led.needsUpdate = true;
  }

  // ───────────── руки ─────────────

  /** Куда тянется рука при этом действии. */
  private reach(s: -1 | 1, t: number, ext: number, aim: number, out: THREE.Vector3): number {
    const a = this.at, wob = Math.sin(t * 1.4 + s) * 0.22;
    if (this.dead >= 0) { out.set(s * 5.5 + Math.sin(t * 9 + s) * 1.6, 9 + Math.sin(t * 11 + s * 2) * 2, -1 + Math.cos(t * 8 + s) * 2); return 12; }
    if (ext > 0.02) { out.set(HAND_AT[s < 0 ? 0 : 1] / BIG, ((s < 0 ? HAND_HIGH : HAND_LOW) - RAILTOP) / BIG, -4.5 / BIG); return 14; }
    switch (this.act) {
      case DL.SLAM: {
        if ((aim < 0 ? -1 : 1) !== s) break;
        if (a < 0.98) { out.set(aim / BIG * 0.6 + Math.sin(t * 40) * 0.08 * a, 12.6, -2.6 + a); return 9; }
        if (a < 1.85) { out.set(aim / BIG, DECK_Y, -13.6 / BIG); return 34; }
        break;
      }
      case DL.RAIN: out.set(s * 4.6, 11.4 + Math.sin(t * 10 + s) * 0.8, -2.2); return 9;
      // Кулаки в стороны: перед грудью они закрывали клапаны, по которым надо стрелять.
      case DL.PRESSURE: out.set(s * (7.3 + 0.16 * Math.sin(t * 30)), 3.5 + 0.14 * Math.cos(t * 27), -1.7); return 8;
      case DL.BLAST: out.set(s * 7, 8.4, -1); return 14;
      case DL.BROKEN: out.set(s * 4.1, DECK_Y, -11 / BIG + Math.sin(t * 6 + s) * 0.1); return 7;
      case DL.ROAR: out.set(s * 5.8 + Math.sin(t * 34) * 0.15, 10.2, -3); return 8;
      case DL.RAM: out.set(s * 3 + (s > 0 ? 3 : 2), 4 + Math.sin(t * 9 + s) * 0.6, -5.5 - (a > 1 ? 4 : 0)); return 9;
      case DL.FINAL: out.set(-6.4 - 0.7 * Math.sin(t * 8 + s * 1.6), 5.4 + s * 0.8, s * 2.3 - 0.6); return 9;
      case DL.SHOT: if (s < 0) { out.set(-0.9, 12.4 + (Math.sin(t * 16) > 0 ? 0.35 : 0), -1.2); return 12; } break;
      case DL.ARRIVE: out.set(s * 3.6 - Math.sin(t * 5.4 + (s > 0 ? Math.PI : 0)) * 2.4, 4.8 + Math.cos(t * 5.4 + (s > 0 ? Math.PI : 0)) * 1.2, -2.6); return 11;
    }
    out.set(s * 3.8, 4.2 + wob, -3.3 + Math.cos(t * 1.1 + s) * 0.2); return 7;
  }
  private arm(k: 'L' | 'R', s: -1 | 1, dt: number, t: number, ext: number, aim: number, lean: number): void {
    const { b } = this, h = this.hand[k], rate = this.reach(s, t, ext, aim, H); void lean;
    h.x = damp(h.x, H.x, rate, dt); h.y = damp(h.y, H.y, rate, dt); h.z = damp(h.z, H.z, rate, dt);
    S.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]).applyMatrix4(b.torso.matrix); S.x += s * 0.5;
    D.copy(h).sub(S); const d = Math.max(0.6, D.length()), full = (ARM_U + ARM_F) * 0.985, str = Math.max(1, d / full), L1 = ARM_U * str, L2 = ARM_F * str; D.divideScalar(d);
    // Локоть: по теореме косинусов, выгнут наружу и вверх.
    const c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), side = L1 * Math.sqrt(1 - c * c); P.set(s * 0.9, 0.35, 0.55); P.addScaledVector(D, -P.dot(D)).normalize(); E.copy(S).addScaledVector(D, L1 * c).addScaledVector(P, side);
    const up = b[`arm${k}`], fore = b[`for${k}`], el = b[`elb${k}`], fist = b[`fist${k}`], blade = b[`blade${k}`];
    up.position.copy(S); up.quaternion.setFromUnitVectors(DOWN, D.copy(E).sub(S).normalize()); up.scale.set(1, str, 1);
    el.position.copy(E); el.quaternion.copy(up.quaternion); el.rotateY(Math.PI / 2); el.rotateZ(t * 0.8);
    fore.position.copy(E); fore.quaternion.setFromUnitVectors(DOWN, D.copy(h).sub(E).normalize()); fore.scale.set(1, str, 1);
    fist.position.copy(h); M.lookAt(h, P.copy(h).add(D), UPV); fist.quaternion.setFromRotationMatrix(M);
    // Стрелка: сложенная торчит вдоль предплечья, в деле лежит поперёк крыш.
    const e = clamp01(ext), q = ease.out(e); blade.position.copy(h); blade.position.z -= 0.5 * q; blade.quaternion.copy(fist.quaternion).multiply(Q.setFromAxisAngle(P.set(1, 0, 0), 2.6)); blade.quaternion.slerp(Q.identity(), Math.min(1, e * 2.5)); blade.scale.set((0.5 + 0.5 * q) / BIG, (0.5 + 0.5 * q) / BIG, (0.2 + 0.8 * q) / BIG);
  }

  // ───────────── пар и жизнь ─────────────

  private where(o: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Vector3 { o.updateWorldMatrix(true, false); return P.set(x, y, z).applyMatrix4(o.matrixWorld); }
  private breathe(dt: number, t: number, f: MobFrame, steam: number, bits: number): void {
    this.smokeT += dt * (this.act === DL.PRESSURE || this.act === DL.FINAL || this.act === DL.ARRIVE ? 15 : 6);
    while (this.smokeT > 1) {
      this.smokeT--; const p = this.where(this.b.head, 0, 3.8, 0.75), r = Math.random; this.steam.puff(p.x, p.y, p.z, (r() - 0.5) * 2, 4 + r() * 3, 0, 1 + r() * 0.7, 1.8 + r(), r() > 0.75 ? '#ff8a3a' : '#4a4872', r() > 0.75 ? 1.4 : 1);
      if (this.act === DL.PRESSURE) for (let n = 0; n < 3; n++) if ((Math.round(bits) >> n) & 1 && r() > 0.35) { const v = VALVES[n], q = this.where(this.b[(['v0', 'v1', 'v2'] as const)[n]]); this.steam.puff(q.x - 0.6, q.y + 1.3, q.z + v[0] * 0.25, 0.6 + r(), 7 + r() * 4, v[0] * 1.6 + (r() - 0.5) * 2, 0.45 + r() * 0.3, 0.6 + r() * 0.35, '#dfeaff', 0.7 + steam * 0.4); }
      if (r() > 0.5) this.steam.puff(f.x + 3.2, f.y + 1.6, f.z - 8.8 + r() * 1.5, 3 + r() * 3, 0.6, 0, 0.6, 0.9, '#c9d6ff');
      if (this.act === DL.BROKEN && r() > 0.4) { const q = this.where(this.b.dial, (r() - 0.5) * 2, (r() - 0.5) * 2, -0.3); this.scene.fx.trail('bolt', q, 0.1); }
    }
    void t;
  }

  play(what: string, p?: V3): void {
    const { fx, audio, physics } = this.scene, at = (o: THREE.Object3D, y = 0): V3 => { const q = this.where(o, 0, y, 0); return [q.x, q.y, q.z]; };
    switch (what) {
      case 'hurt': case 'crit': this.hurt = 1; this.nod.kick(what === 'crit' ? -4 : -1.5); this.rock.kick(1.5); return;
      case 'shield': this.shine = 1; return;
      case 'digit': if (p) this.digits.drop(p[0], p[1], p[2]); return;
      case 'pop': if (p) { fx.explosion('bomb', p, [1, 0, 0]); for (let i = 0; i < 9; i++) this.steam.puff(p[0], p[1], p[2], 3 + Math.random() * 9, Math.random() * 5, (Math.random() - 0.5) * 8, 0.6, 1.1, '#eef4ff'); physics.debris('bolt', p, [4, 5, 0], 6); audio.play('sparks', { at: p, vol: 1 }); } this.nod.kick(-6); return;
      case 'steam': audio.play('alarm', { at: at(this.b.head), vol: 0.9, pitch: 1.5 }); return;
      case 'blast': { const q = at(this.b.torso, 2); audio.play('bomb', { at: q, vol: 1, pitch: 0.8 }); this.scene.shake(q, 0.8); for (let i = 0; i < 34; i++) { const a = i * 0.55; this.steam.puff(q[0], q[1], q[2], 9 + Math.random() * 10, Math.sin(a) * 5, Math.cos(a) * 15, 1.1, 1.5, '#e6efff'); } return; }
      case 'crack': case 'gunned': { const q = at(this.b.dial); if (what === 'crack') { fx.glass(q, [5, 1, 0], [0.1, 3.4, 3.4]); physics.debris('glass', q, [6, 4, 0], 14); audio.play('glass', { at: q, vol: 1, pitch: 0.7 }); } else { fx.explosion('rocket', q, [1, 0, 0]); this.paint.flash.value = 0.7; } this.scene.shake(q, 0.8); this.nod.kick(-11); this.rock.kick(9); this.ring = 0.8; return; }
      case 'mend': audio.play('gate', { at: at(this.b.head), vol: 1, pitch: 1.3 }); this.shine = 1; return;
      case 'roar': case 'charge': audio.play('bossRoar', { at: at(this.b.head), vol: 1, pitch: what === 'roar' ? 1.2 : 1.45 }); this.ring = 1.4; this.scene.shake(at(this.b.head), 0.5); return;
      case 'bell': audio.play('alarm', { at: at(this.b.head), vol: 1, pitch: 1.15 }); this.ring = 3; return;
      case 'bite': if (p) { fx.explosion('rocket', [p[0], 0.4, p[2] + 3], [0, 1, 0]); fx.explosion('bomb', [p[0] - 1, 0.6, p[2] - 3], [0, 1, 0]); audio.play('slam', { at: p, vol: 1, pitch: 0.7 }); this.scene.shake(p, 1); physics.debris('bolt', [p[0], 1, p[2]], [2, 7, 2], 12); } this.jaw = 1; return;
      case 'cough': { const q = at(this.b.head, 3.8); for (let i = 0; i < 6; i++) this.steam.puff(q[0], q[1], q[2], Math.random() * 4, 7 + Math.random() * 3, 0, 0.6, 1, i % 2 ? '#ff9a4a' : '#3b3560', 1.3); audio.play('bomb', { at: q, vol: 0.5, pitch: 1.5 }); this.nod.kick(3); return; }
    }
  }
  flash(k: number): void { this.paint.flash.value = Math.max(this.paint.flash.value, k * 0.2); }

  // ───────────── гибель: стрелка перевела его на запасной путь ─────────────

  die(): number { this.dead = 0; this.bang = 0.5; this.ring = 4; this.shown = ''; this.scene.audio.play('bossRoar', { at: [this.root.position.x, 7, this.root.position.z], vol: 1, pitch: 1.7 }); return DEATH; }
  private leave(dt: number, t: number): void {
    this.dead += dt; const k = this.dead, away = ease.in(clamp01((k - 0.5) / 4.2)), fall = Math.max(0, k - 4.1), { inner, b } = this;
    inner.position.set(-2 + 2 + 15 * away + 3 * fall, 0.5 * Math.abs(Math.sin(k * 9)) * (1 - away) - 7.5 * fall * fall, 9.5 * away + 3 * fall);
    inner.rotation.set(0.42 * away + fall * 0.75, -0.55 * away, Math.sin(k * 7) * 0.08 * (1 - clamp01(fall)) + fall * 0.4); inner.visible = k < 6.2;
    // Дверца циферблата откинулась, и вылезла кукушка.
    const out = ease.back(clamp01((k - 1.6) / 0.5)); b.dial.rotation.y = -2.2 * clamp01((k - 1.4) / 0.4); b.dial.position.x = this.rest.get(b.dial)!.x + 2 * clamp01((k - 1.4) / 0.4); const c = this.rest.get(b.cuckoo)!; b.cuckoo.position.set(c.x, c.y, c.z - 3.2 * out + Math.sin(k * 16) * 0.25 * out);
    this.bang -= dt;
    if (this.bang <= 0 && k < 6.6) {
      this.bang = k < 4 ? 0.34 : 0.16; const r = Math.random, q = this.where(inner, (r() - 0.5) * 12, 2 + r() * 8, -1.5); this.scene.fx.explosion(r() > 0.5 ? 'bomb' : 'rocket', [q.x, q.y, q.z], [1, 0, 0]); this.scene.shake([q.x, q.y, q.z], 0.3);
      for (let i = 0; i < 6; i++) this.steam.puff(q.x, q.y, q.z, (r() - 0.3) * 9, r() * 8, (r() - 0.5) * 9, 1 + r(), 1.6, i % 3 ? '#4a4270' : '#ff8a3a', i % 3 ? 1 : 1.7);
    }
    if (k > 5.4 && k - dt <= 5.4) { const q = this.where(inner, 0, 4, 0); for (let i = 0; i < 46; i++) { const a = i * 0.41, v = 8 + Math.random() * 14; this.steam.puff(q.x, q.y + 4, q.z, Math.cos(a) * v, 9 + Math.random() * 13, Math.sin(a) * v, 2.2, 1.9, i % 2 ? '#ffb24a' : '#ff5a3a', 1.8); } this.scene.audio.play('bossDie', { at: [q.x, 0, q.z], vol: 1, pitch: 0.8 }); this.scene.shake([-6, 2, q.z], 1); for (let i = 0; i < 5; i++) this.scene.fx.burst('confetti', P.set(-7 + i * 2, 5 + (i % 2) * 2, q.z - 14 - i * 3)); }
    void t;
  }

  dispose(): void { for (const m of this.meshes) m.skeleton.dispose(); this.paint.m.dispose(); this.glass.geometry.dispose(); const g = this.glass.material as THREE.MeshStandardMaterial; g.map?.dispose(); g.dispose(); this.board.geometry.dispose(); (this.board.material as THREE.Material).dispose(); this.led.dispose(); this.steam.dispose(); this.digits.dispose(); }
}
