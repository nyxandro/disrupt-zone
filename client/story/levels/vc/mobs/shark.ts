/** Венчурная акула: костюм в полоску, визитки в рукаве. По полу плавает, как в воде: на виду один плавник и след на мраморе. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import type { V3 } from '../../../../../shared/protocol';
import { clamp01, damp, ease } from '../../../../gfx/kit';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { TechMob } from '../../../mobs/tech/base';
import { METAL, blob, type Opt } from '../../../mobs/tech/forge';
import { rigGeo, type RigGeo } from '../../../mobs/tech/rig';

type B = 'root' | 'swim' | 'hips' | 'body' | 'head' | 'jaw' | 'fin' | 'tail' | 'legL' | 'legR' | 'shinL' | 'shinR' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'card' | 'tie' | 'bag';
const SKIN = '#6f8fb0', DEEP = '#4a688c', BELLY = '#e6eef4', SUIT = '#2a2c44', LINE = '#8a90b8', RED = '#d8304a', GOLD = '#f3bf50', INK = '#14121e', SHOE: Opt = { rough: 0.15 }, soft: Opt = { rough: 0.8 }, wet: Opt = { rough: 0.28 };
const smooth = (a: number, b: number, v: number) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const cone = (r: number, h: number, n = 4) => new THREE.ConeGeometry(r, h, n);
const geo = (): RigGeo => rigGeo('vc:shark', 2, (r) => {
  r.bone('root', null, 0, 0, 0); r.bone('swim', 'root', 0, 0.95, 0); const hips = r.bone('hips', 'swim', 0, -0.06, 0);
  hips.add(blob(0.56, 0.36, 0.42, 0.6, 12), SUIT, 0, 0, 0, soft); hips.box(0.56, 0.07, 0.42, 0.02, INK, 0, 0.13, 0, SHOE); hips.box(0.12, 0.1, 0.03, 0.01, GOLD, 0, 0.13, -0.21, METAL);
  for (const s of [-1, 1] as const) { const l = r.bone(s < 0 ? 'legL' : 'legR', 'hips', s * 0.15, -0.1, 0); l.box(0.22, 0.42, 0.26, 0.07, SUIT, 0, -0.19, 0, soft); l.box(0.012, 0.4, 0.27, 0, LINE, s * 0.112, -0.19, 0); const f = r.bone(s < 0 ? 'shinL' : 'shinR', s < 0 ? 'legL' : 'legR', 0, -0.4, 0); f.box(0.19, 0.38, 0.22, 0.06, SUIT, 0, -0.17, 0, soft); f.box(0.21, 0.06, 0.24, 0.02, '#ffffff', 0, -0.33, 0); f.add(blob(0.24, 0.16, 0.46, 0.7, 10), INK, 0, -0.39, -0.1, SHOE); }
  const tail = r.bone('tail', 'hips', 0, 0.02, 0.2); tail.add(cone(0.16, 0.6, 9).rotateX(Math.PI / 2), SKIN, 0, 0, 0.28, wet); tail.slab([[0.5, 0], [0.86, 0.42], [0.72, 0.04], [0.8, -0.26]], 0.06, 0.02, DEEP, 0, 0, 0, wet);
  const body = r.bone('body', 'hips', 0, 0.14, 0); body.add(blob(0.8, 0.84, 0.56, 0.55, 14), SUIT, 0, 0.36, 0, soft); for (let i = 0; i < 6; i++) body.box(0.012, 0.6, 0.03, 0, LINE, -0.3 + i * 0.12, 0.34, 0.27 - Math.abs(i - 2.5) * 0.012); body.slab([[-0.3, 0.7], [-0.31, 0.16], [-0.24, 0.72]], 0.24, 0.01, '#ffffff', 0, 0, 0);
  for (const s of [-1, 1]) { body.box(0.09, 0.46, 0.03, 0.01, '#383c5c', s * 0.13, 0.48, -0.285, { rz: s * 0.24 }); body.add(blob(0.3, 0.2, 0.42, 0.7, 10), SUIT, s * 0.35, 0.68, 0, soft); } body.box(0.13, 0.05, 0.02, 0, GOLD, 0.24, 0.52, -0.285, METAL); body.box(0.1, 0.07, 0.03, 0, RED, -0.25, 0.54, -0.28);
  const tie = r.bone('tie', 'body', 0, 0.68, -0.325); tie.box(0.1, 0.09, 0.05, 0.02, RED); tie.slab([[0.0, -0.03], [0.02, -0.4], [0, -0.48], [-0.02, -0.4]], 0.13, 0.005, RED);
  const fin = r.bone('fin', 'body', 0, 0.42, 0.24); fin.slab([[-0.02, -0.36], [0.62, 0.02], [0.52, 0.12], [0.12, 0.3], [-0.02, 0.32]], 0.09, 0.03, DEEP, 0, 0, 0, wet);
  const head = r.bone('head', 'body', 0, 0.86, 0); head.add(blob(0.54, 0.46, 0.94, 0.86, 18), SKIN, 0, 0.14, -0.14, wet); head.add(cone(0.24, 0.42, 14).rotateX(-Math.PI / 2), SKIN, 0, 0.17, -0.66, wet); head.add(blob(0.42, 0.16, 0.7, 0.9, 12), BELLY, 0, -0.03, -0.24, wet); head.slab([[0.1, 0.3], [0.42, 0.62], [0.34, 0.26]], 0.05, 0.015, DEEP, 0, 0, 0, wet);
  for (const s of [-1, 1]) { head.ball(0.075, '#ffffff', s * 0.22, 0.24, -0.36, wet, 12); head.ball(0.042, INK, s * 0.255, 0.245, -0.415, SHOE, 10); head.box(0.2, 0.05, 0.12, 0.02, DEEP, s * 0.22, 0.325, -0.36, { rz: -s * 0.4, ry: s * 0.3 }); for (let i = 0; i < 3; i++) head.box(0.012, 0.16, 0.03, 0, DEEP, s * 0.262, 0.1, 0.02 + i * 0.07, { rx: 0.2 }); for (let i = 0; i < 6; i++) head.add(cone(0.032, 0.1), '#ffffff', s * (0.19 - i * 0.03), -0.075, -0.3 - i * 0.085, { rx: Math.PI, rough: 0.2 }); }
  const jaw = r.bone('jaw', 'head', 0, -0.06, -0.06); jaw.add(blob(0.4, 0.14, 0.66, 0.85, 12), BELLY, 0, -0.03, -0.26, wet); jaw.add(blob(0.3, 0.05, 0.5, 0.9, 10), '#c22a4a', 0, 0.035, -0.26, wet); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) jaw.add(cone(0.028, 0.09), '#ffffff', s * (0.165 - i * 0.03), 0.07, -0.24 - i * 0.08, { rough: 0.2 });
  for (const s of [-1, 1] as const) { const a = r.bone(s < 0 ? 'armL' : 'armR', 'body', s * 0.42, 0.62, 0); a.box(0.2, 0.4, 0.22, 0.07, SUIT, s * 0.03, -0.18, 0, soft); const f = r.bone(s < 0 ? 'foreL' : 'foreR', s < 0 ? 'armL' : 'armR', s * 0.04, -0.38, 0); f.box(0.17, 0.3, 0.18, 0.05, SUIT, 0, -0.13, 0, soft); f.box(0.185, 0.05, 0.2, 0.01, '#ffffff', 0, -0.27, 0); f.add(blob(0.17, 0.2, 0.22, 0.8, 9), SKIN, 0, -0.36, -0.01, wet); if (s > 0) f.ring(0.115, 0.085, 0.06, GOLD, 0, -0.24, 0, { rx: Math.PI / 2, ...METAL }, 14); }
  const card = r.bone('card', 'foreR', 0, -0.44, -0.08); for (let i = 0; i < 3; i++) { card.box(0.17, 0.1, 0.008, 0, '#fff8e6', (i - 1) * 0.05, -0.02, -0.012 * i, { rz: (i - 1) * -0.3 }); card.box(0.1, 0.014, 0.01, 0, RED, (i - 1) * 0.05, 0, -0.012 * i - 0.003, { rz: (i - 1) * -0.3 }); }
  const bag = r.bone('bag', 'foreL', 0, -0.44, 0); bag.box(0.14, 0.34, 0.5, 0.04, '#7a3e24', 0, -0.24, 0, SHOE); bag.box(0.15, 0.04, 0.51, 0.01, GOLD, 0, -0.18, 0, METAL); bag.tube([[0, -0.07, -0.1], [0, 0.0, -0.08], [0, 0.0, 0.08], [0, -0.07, 0.1]], 0.018, '#7a3e24', undefined, 8);
});
/** След на мраморе: два уса и рябь, светятся сквозь любой пол. */
let wakeGeo: THREE.BufferGeometry | null = null;
function wake(): THREE.Mesh {
  if (!wakeGeo) { const p: number[] = [], a: number[] = [], ix: number[] = []; const strip = (pts: readonly (readonly [number, number])[], w: number) => { const o = p.length / 3; pts.forEach(([x, z], i) => { const k = 1 - i / (pts.length - 1); p.push(x - w, 0, z, x + w, 0, z); a.push(k, k); if (i) ix.push(o + i * 2 - 2, o + i * 2, o + i * 2 - 1, o + i * 2 - 1, o + i * 2, o + i * 2 + 1); }); }; for (const s of [-1, 1]) for (const q of [0, 1]) strip(Array.from({ length: 9 }, (_, i) => [s * (0.1 + i * (0.12 + q * 0.07)), -0.45 + q * 0.3 + i * 0.27] as const), 0.05); wakeGeo = new THREE.BufferGeometry(); wakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wakeGeo.setAttribute('aK', new THREE.Float32BufferAttribute(a, 1)); wakeGeo.setIndex(ix); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'attribute float aK; varying float vK; varying float vZ; void main(){ vK = aK; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uK, uT; varying float vK, vZ; void main(){ float a = vK * uK * (.55 + .45 * sin(vZ * 9. - uT * 16.)); gl_FragColor = vec4(vec3(.75, 1.25, 1.5) * 1.2, a); if (a < .01) discard; }' });
  const o = new THREE.Mesh(wakeGeo, m); o.position.y = 0.035; o.renderOrder = 3; return o;
}

class SharkView extends TechMob<B> {
  private readonly wake = wake(); private gape = 0; private toss = 9; private lie = 0; private side = 1;
  constructor(s: LevelScene) { super(s, geo(), { reach: 2.9, block: 12, accent: '#ffcf4a', light: 0.9 }); this.root.add(this.wake); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at, go } = this, under = f.p[0], w = this.way * 2.5, q = t + this.seed * 1.7, leap = act === ACT.ATTACK && at > 0.4 ? 1 : 0, l = this.look(f, 1.7, 0.7); this.toss += dt;
    // Нырок: валится лицом вниз, спина с плавником становится верхом.
    const dive = smooth(0, 1, under) * (1 - leap); this.lie = damp(this.lie, leap ? 0.5 : dive, leap ? 12 : 20, dt); const k = this.lie;
    b.swim.position.y = 0.95 - 1.32 * dive + Math.sin(q * 5) * 0.03 * dive; b.swim.rotation.set(-1.48 * k + leap * 0.9 * smooth(0.42, 0.62, at) - leap * 1.1 * smooth(0.75, 1.2, at), Math.sin(q * 6) * 0.22 * dive, 0); b.fin.scale.set(1, 1, 1 + 0.35 * dive);
    b.hips.position.y += Math.abs(Math.cos(w)) * 0.05 * go * (1 - k); for (const [leg, shin, s] of [[b.legL, b.shinL, 1], [b.legR, b.shinR, -1]] as const) { const c = Math.sin(w) * s; leg.rotation.x = c * 0.8 * go * (1 - k) + k * (0.1 + Math.sin(q * 13) * 0.3 * s); shin.rotation.x = -Math.max(0, -Math.cos(w) * s) * 0.9 * go * (1 - k); }
    b.body.rotation.set(-0.05 - 0.09 * go + this.tiltX.x * 0.1, Math.sin(w) * 0.12 * go + Math.sin(q * 6 + 1) * 0.2 * dive, Math.sin(q * 1.3) * 0.02 + this.tiltZ.x * 0.1); b.head.rotation.set(l.pitch * 0.6 * (1 - k) + k * 0.6 + this.tiltX.x * 0.14, l.yaw * (1 - k) - b.body.rotation.y * 0.6, Math.sin(q * 1.7) * 0.05 + this.stun * Math.sin(t * 9) * 0.25); b.tail.rotation.set(0.25 - k * 0.2, Math.sin(q * (3 + go * 5 + dive * 9)) * (0.3 + dive * 0.4), 0); b.tie.rotation.x = 0.1 * go + Math.sin(q * 3) * 0.05 - this.tiltX.x * 0.2;
    b.armL.rotation.set(-Math.sin(w) * 0.35 * go * (1 - k), 0, -0.1 - k * 1.1); b.foreL.rotation.x = 0.2; b.armR.rotation.set(0.35 + Math.sin(w) * 0.4 * go, 0, 0.12 + k * 1.1); b.foreR.rotation.x = 0.8; let gape = 0.1 + 0.06 * Math.sin(q * 2);
    if (act === ACT.WINDUP) { const p = smooth(0, 0.4, at), fling = clamp01(this.toss / 0.15); b.armR.rotation.set(0.35 + p * (1.5 - 1.3 * Math.sin(fling * Math.PI)), 0.5 * p, 0.3 * p); b.foreR.rotation.x = 0.8 + 0.9 * p * (1 - Math.sin(fling * Math.PI)); b.body.rotation.y -= 0.35 * p; gape = 0.25 + 0.35 * p; }
    if (leap) { gape = 1.15 * smooth(0.42, 0.6, at) * (1 - smooth(1.05, 1.2, at)); b.armL.rotation.set(-0.6, 0, -1.3); b.armR.rotation.set(-0.6, 0, 1.3); } if (act === ACT.ATTACK && !leap) gape = 0.8;
    if (this.laugh > 0.01) { b.body.position.y += Math.abs(Math.sin(t * 15)) * 0.05 * this.laugh; gape = 0.5 * this.laugh; } if (this.stun > 0.3) gape = 0.45;
    this.gape = damp(this.gape, gape, 18, dt); b.jaw.rotation.x = -this.gape * 0.75; b.card.visible = true; b.card.scale.setScalar(this.toss < 0.22 || k > 0.5 ? 0.001 : 1); b.root.scale.setScalar(Math.max(0.01, this.rise));
    const u = (this.wake.material as THREE.ShaderMaterial).uniforms; u.uK!.value = damp(u.uK!.value as number, dive > 0.6 ? 0.9 : 0, 9, dt); u.uT!.value = t; this.wake.visible = (u.uK!.value as number) > 0.02; if (dive > 0.7 && Math.random() < dt * 14) this.scene.fx.trail('chunk', this.where(this.root, (Math.random() - 0.5) * 0.5, 0.06, 0.2), 0.05);
  }
  protected override emote(what: string, p?: V3): void {
    const { audio, fx } = this.scene, c = this.where(this.root, 0, 0.8, 0), at: V3 = [c.x, c.y, c.z]; if (what === 'throw') { this.toss = 0; audio.play('throw', { at, vol: 0.5, pitch: 1.4 }); } if (what === 'dive') audio.play('splat', { at, vol: 0.7, pitch: 0.6 }); if (what === 'jaws') audio.play('alarm', { at: p ?? at, vol: 0.35, pitch: 0.6 });
    if (what === 'leap' || what === 'fished') { audio.play('splat', { at, vol: 0.9, pitch: 0.8 }); fx.burst('soaked', c, '#bfe8ff'); fx.burst('land', c, '#ffd98a'); } if (what === 'land') { audio.play('land', { at, vol: 0.7, pitch: 0.7 }); fx.burst('land', this.where(this.root, 0, 0.1, 0), '#bfe8ff'); }
  }
  protected drop(ix: number): number { this.side = ix > 0 ? 1 : -1; this.wake.visible = false; this.junk('paper', this.b.body, 9, 4); this.junk('token', this.b.foreL, 5, 3); return 1.8; }
  /** Всплывает кверху брюхом, как в плохом квартале. */
  protected fall(_dt: number, t: number, k: number): void {
    const { b, side } = this, m = ease.out(clamp01(k * 2)), g = this.ground(); this.rig.reset(); b.swim.position.y = 0.95 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.5 - 0.62 * m - g + Math.sin(t * 3) * 0.03 * m; b.swim.rotation.set(1.5 * m, side * 0.5 * m, 0); b.jaw.rotation.x = -0.5 * m; b.head.rotation.x = 0.3 * m; b.armL.rotation.z = -1.5 * m; b.armR.rotation.z = 1.5 * m; b.legL.rotation.set(0.2 * m, 0, -0.3 * m); b.legR.rotation.set(-0.1 * m, 0, 0.3 * m); b.card.scale.setScalar(0.001); b.tie.rotation.x = -1.2 * m; b.tail.rotation.y = Math.sin(t * 8) * 0.3 * (1 - k); b.bag.position.set(0, -0.44 - 0.2 * m, 0.4 * m);
  }
  override dispose(): void { super.dispose(); (this.wake.material as THREE.Material).dispose(); }
}
export const sharkView = (s: LevelScene): MobView => new SharkView(s);
