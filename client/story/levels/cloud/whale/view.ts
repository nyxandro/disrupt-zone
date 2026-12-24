/** Кит вживую: плывёт, косится, глотает, дымит, висит на гарпунах и, когда кончаются средства, тонет в облаках брюхом кверху. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { MOB } from '../../../../../shared/story/mobs';
import { AXIS_Y, BLOWHOLE, MOUTH, WH } from '../../../../../shared/story/levels/cloud/whale';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../../gfx/kit';
import { fuse, liveMaterial } from '../../../../world/props/factoryKit';
import { NOISE, AIR } from '../air';
import { SEA_Y } from '../sky';
import { BIG } from '../../../../../shared/story/levels/cloud/spots';
import { plan, trunk, type WBone } from './body';
import { hide, rimmed } from './skin';
import { Spray } from './spray';

let clay: { parts: ReturnType<typeof fuse>; trunk: THREE.BufferGeometry; names: WBone[]; at: THREE.Vector3[]; up: number[] } | null = null;
/** Лепится один раз: у боя и у проплывающего вдали кита одна и та же геометрия. */
function model() {
  if (clay) return clay;
  const { bones, names } = plan();
  return (clay = { parts: fuse(20, 0.8, bones, true), trunk: trunk((b) => names.indexOf(b)), names, at: bones.map((b) => new THREE.Vector3(...b.at)), up: bones.map((b) => b.up ?? -1) });
}
const TINT = { cloud: new THREE.Color('#ffe2d2'), smoke: new THREE.Color('#4a4266'), fire: new THREE.Color('#ff8a3a'), water: new THREE.Color('#9fe6ff'), gold: new THREE.Color('#ffd27a'), ember: new THREE.Color('#ff5a2a') } as const;
const P = new THREE.Vector3(), Q = new THREE.Vector3(), E = new THREE.Vector3(), M = new THREE.Matrix4(), r = (k = 1) => (Math.random() * 2 - 1) * k;
const DEATH = 8.2;
/** Откуда на теле тянутся тросы гарпунов. */
const HOOKS: readonly V3[] = [[-4.1, 5.8, -6.2], [-4.1, 5.8, 5.4]];

export class WhaleView implements MobView {
  readonly root = new THREE.Group();
  private readonly inner = new THREE.Group();
  readonly b = {} as Record<WBone, THREE.Bone>;
  private readonly rest = {} as Record<WBone, THREE.Vector3>;
  private readonly meshes: THREE.SkinnedMesh[] = [];
  private readonly hide = hide(); private readonly iron: THREE.MeshStandardMaterial; private readonly ironFx: ReturnType<typeof rimmed>;
  private readonly spray = new Spray(BIG); private readonly fount: THREE.Mesh; private readonly fk = { value: 0 };
  private readonly board: THREE.Mesh; private readonly led: THREE.CanvasTexture; private shown = ''; private bill = 1234567; private due = 0;
  private readonly ropes: THREE.Mesh[]; private readonly hooked: (THREE.Vector3 | null)[] = [null, null]; private readonly snap = [0, 0];
  private act = -1; private at = 0; private dead = -1; private bang = 0; private smokeT = 0; private sunk = false; private wasY = NaN; private flashK = 0;
  private open = 0; private jawK = 0; private tailK = 0; private swim = 0; private fly = 0; private dazed = 0;
  private readonly hurt = new Spring(0, 70, 6); private readonly nod = new Spring(0, 60, 6);

  constructor(private readonly s: LevelScene, private readonly ghost = false) {
    const { parts, trunk: body, names, at, up } = model(), bones = names.map(() => new THREE.Bone());
    names.forEach((n, i) => { const o = bones[i], u = up[i]; this.b[n] = o; o.position.copy(at[i]); if (u >= 0) o.position.sub(at[u]); this.rest[n] = o.position.clone(); (u < 0 ? this.inner : bones[u]).add(o); });
    this.inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones); this.iron = liveMaterial('whale'); this.ironFx = rimmed(this.iron, 'iron');
    const add = (g: THREE.BufferGeometry, m: THREE.Material, shade: boolean) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.castShadow = shade && !ghost; o.receiveShadow = !ghost; this.inner.add(o); o.bind(sk, new THREE.Matrix4()); this.meshes.push(o); };
    for (const p of parts) { const main = !!p.geometry.getAttribute('aGlow'); add(p.geometry, main ? this.iron : p.material, main); }
    add(body, this.hide.m, true);
    this.inner.position.y = AXIS_Y; for (const o of this.inner.children) o.position.y -= AXIS_Y; const big = new THREE.Group(); big.scale.setScalar(BIG); big.add(this.inner); this.root.add(big);
    // Счётчик на лбу: сумма только растёт.
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; this.led = new THREE.CanvasTexture(cv); this.led.colorSpace = THREE.SRGBColorSpace;
    this.board = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.28).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: this.led, toneMapped: false })); this.board.position.set(0, 8.02 - 4.6, -11.4 + 5.6); this.board.rotation.set(-0.62, 0, 0); this.board.translateZ(-0.19); this.b.head.add(this.board); this.count(0);
    this.fount = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.42, 6.5, 16, 10, true).translate(0, 3.25, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { ...AIR, uK: this.fk }, vertexShader: 'uniform float uT, uK; varying vec2 vU; void main(){ vU = uv; vec3 p = position; float h = uv.y; p.y *= uK; p.xz *= 1. + h * h * 1.6 * uK + .1 * sin(uT * 20. + h * 12.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: `uniform float uT, uK; varying vec2 vU; ${NOISE} void main(){ float n = vn(vec2(vU.x * 14., vU.y * 5. - uT * 7.)) * .6 + vn(vec2(vU.x * 30., vU.y * 11. - uT * 11.)) * .4; float a = smoothstep(.2, .75, n + (1. - vU.y) * .3) * smoothstep(1., .55, vU.y) * smoothstep(.02, .2, uK); vec3 c = mix(vec3(.25, .62, .85), vec3(1.1, 1.05, 1.), smoothstep(.45, .9, n)); gl_FragColor = vec4(c, a * .85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    this.fount.position.set(BLOWHOLE[0], BLOWHOLE[1] - 4.6, BLOWHOLE[2] + 1.4 + 5.6); this.fount.renderOrder = 8; this.fount.frustumCulled = false; this.b.head.add(this.fount);
    const rope = new THREE.CylinderGeometry(0.1, 0.1, 1, 6, 14).translate(0, 0.5, 0), hemp = new THREE.MeshStandardMaterial({ color: '#e8d2a4', roughness: 0.9 });
    this.ropes = [0, 1].map(() => { const o = new THREE.Mesh(rope.clone(), hemp); o.visible = false; o.frustumCulled = false; o.castShadow = true; return o; });
    s.scene.add(this.spray.mesh, ...this.ropes);
  }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; } else this.at = Math.abs(this.at + dt - f.actTime) > 0.15 ? f.actTime : this.at + dt;
    const [gape, roll, dead, vents, jet, tail, gas, burn] = f.p, act = this.act, b = this.b, rest = this.rest, moored = act === WH.MOORED || act === WH.BUCK, open = (f.flags & MOB.OPEN) !== 0;
    this.flashK = Math.max(0, this.flashK - dt * 5); this.hurt.update(0, dt); this.nod.update(0, dt);
    const speed = act === WH.SWOOP ? 1.9 : act === WH.CRUISE || act === WH.COINS || act === WH.JET ? 1 : act === WH.DIVE || act === WH.RISE ? 1.6 : moored || act === WH.STUN ? 0.35 : 0.6; this.swim += dt * speed * 1.9; const w = this.swim;
    const pitch = this.dead >= 0 ? 0 : f.pitch; this.inner.rotation.set(pitch, 0, roll + this.hurt.x * 0.01);
    if (this.dead >= 0) this.drown(dt);
    // Хребет: волна от головы к хвосту, хвостовой удар — поверх неё.
    this.tailK = damp(this.tailK, tail, act === WH.SLAM ? 30 : 6, dt); const k = this.tailK, amp = moored ? 0.35 : 1;
    b.head.rotation.set(Math.sin(w) * 0.03 * amp + this.nod.x * 0.03 - gape * 0.05 + (act === WH.ROAR ? 0.16 : 0) + (act === WH.BUCK ? Math.sin(clamp01(this.at / 1.2) * Math.PI) * 0.2 : 0), Math.sin(w * 0.5) * 0.03, 0);
    b.tail1.rotation.x = Math.sin(w - 0.9) * 0.10 * amp + k * 0.42; b.tail2.rotation.x = Math.sin(w - 1.6) * 0.15 * amp + k * 0.55; b.fluke.rotation.x = Math.sin(w - 2.3) * 0.26 * amp + k * 0.5; b.tail1.rotation.y = Math.sin(w * 0.5 - 1) * 0.05 * amp;
    for (const [n, s] of [['finL', -1], ['finR', 1]] as const) b[n].rotation.set(Math.sin(w + 0.4) * 0.12, s * -0.12 + Math.sin(w * 0.5) * 0.06, s * (-0.34 + Math.sin(w * 0.9) * 0.24 * amp + (act === WH.SWOOP ? 0.3 : 0)));
    this.face(dt, t, f, gape, open);
    this.motors(dt, t, Math.round(dead));
    // Бак сдувается, ёрзает и надувается от возмущения.
    const g = this.dead >= 0 ? 0.3 : gas, T = b.tank, br = Math.sin(t * 1.3) * 0.012; T.position.set(Math.sin(t * 0.7) * 0.06 * (1 - g * 0.6), rest.tank.y - (1 - g) * 2.0 + Math.sin(t * 0.9) * 0.05, rest.tank.z); T.scale.set((0.72 + 0.28 * g) * (1 + br), (0.4 + 0.6 * g) * (1 - br), 0.9 + 0.1 * g); T.rotation.set((1 - g) * 0.07, 0, -roll * 0.6 + Math.sin(t * 0.8) * 0.015 + (1 - g) * 0.09);
    if (g < 0.9 && !this.ghost && Math.random() < dt * 9) { const q = this.where(T, r(2), r(1), r(7)); this.spray.puff(q.x, q.y, q.z, r(3), 2 + Math.random() * 3, r(3), 0.35, 0.9, TINT.cloud, 0.6); }
    this.hide.heat.value = damp(this.hide.heat.value, burn, 3, dt); this.ironFx.heat.value = this.hide.heat.value; this.hide.flash.value = this.ironFx.flash.value = this.flashK * 0.35;
    this.fk.value = damp(this.fk.value, jet, 8, dt); this.fount.visible = this.fk.value > 0.02;
    this.breathe(dt, f, jet, burn, gape, Math.round(vents));
    this.tether(dt, moored || act === WH.STUN);
    if ((this.due -= dt) < 0) { this.due = 0.16; this.count(f.hp); }
    // Прошёл сквозь облачное море — взрыв хлопьев.
    if (!Number.isNaN(this.wasY) && this.dead < 0 && (this.wasY + 7 - SEA_Y) * (f.y + 7 - SEA_Y) < 0) this.splash(f.x, f.z, f.yaw, 1);
    this.wasY = f.y; this.spray.update(dt);
    if (!this.ghost && this.dead < 0) this.s.audio.loop('machine', 'whale', { at: [f.x, f.y + 5, f.z], vol: 0.6, pitch: 0.42 + speed * 0.12 });
  }

  /** Глаза, веки, пасть. */
  private face(dt: number, t: number, f: MobFrame, gape: number, open: boolean): void {
    const { b, act } = this, want = this.dead >= 0 ? 0.5 + 0.2 * Math.sin(t * 9) : Math.max(gape, act === WH.ROAR ? 0.55 + 0.12 * Math.sin(t * 22) : act === WH.STUN ? 0.32 + 0.06 * Math.sin(t * 3) : act === WH.SWOOP ? 0.4 : act === WH.HURT ? 0.18 : 0.05 + 0.03 * Math.sin(this.swim));
    this.jawK = damp(this.jawK, want, 9, dt); b.jaw.rotation.x = -this.jawK * 0.78; b.jaw.position.y = this.rest.jaw.y - this.jawK * 0.4;
    this.open = damp(this.open, open || this.dead >= 0 ? 1 : 0, 10, dt); this.dazed = damp(this.dazed, open ? 1 : 0, 6, dt);
    P.copy(f.eye); b.head.updateWorldMatrix(true, false); P.applyMatrix4(M.copy(b.head.matrixWorld).invert());
    for (const [e, p, l, s] of [['eyeL', 'pupL', 'lidL', -1], ['eyeR', 'pupR', 'lidR', 1]] as const) {
      const o = this.rest[e], d = Q.set(P.x - o.x, P.y - o.y, P.z - o.z).normalize(), spin = t * 6 * s, pr = this.rest[p];
      b[p].position.set(pr.x, pr.y + (this.dazed > 0.5 ? Math.cos(spin) * 0.34 : clamp01(0.5 + d.y * 0.5) * 0.6 - 0.3), pr.z + (this.dazed > 0.5 ? Math.sin(spin) * 0.3 : Math.max(-0.34, Math.min(0.34, d.z * 0.45))));
      b[e].scale.setScalar(1 + this.open * 0.16 + (open ? Math.sin(t * 7) * 0.02 : 0)); b[l].position.copy(this.rest[l]); b[l].position.x += s * this.open * 0.1; b[l].position.y += this.open * 1.5; b[l].rotation.z = -s * this.open * 0.9; b[l].scale.setScalar(1 - this.open * 0.36 + (!this.open && (t + s) % 4.3 < 0.1 ? 0.03 : 0));
    }
  }
  private motors(dt: number, t: number, dead: number): void {
    this.fly += dt * (this.act === WH.DIVE || this.act === WH.SWOOP ? 30 : 19);
    for (let n = 0; n < 3; n++) {
      const off = (dead >> n & 1) === 1 || this.dead >= 0, e = this.b[(['e0', 'e1', 'e2'] as const)[n]], p = this.b[(['f0', 'f1', 'f2'] as const)[n]], o = this.rest[(['e0', 'e1', 'e2'] as const)[n]];
      p.rotation.z = off ? p.rotation.z + dt * 0.8 * Math.max(0, Math.sin(t * 3 + n)) : this.fly * (n % 2 ? -1 : 1); e.position.set(o.x, o.y + (off ? -0.45 : Math.sin(t * 23 + n) * 0.012), o.z); e.rotation.set(off ? 0.34 : 0, 0, off ? (n === 0 ? 0.4 : n === 1 ? -0.4 : 0.3) : 0); e.scale.setScalar(off ? 0.94 : 1);
      if (off && !this.ghost && Math.random() < dt * 14) { const q = this.where(e, 0, 0.4, -0.6), hot = Math.random() > 0.6; this.spray.puff(q.x, q.y, q.z, r(1), 2.4 + Math.random() * 2, r(1), 0.5 + Math.random() * 0.4, 1.5, hot ? TINT.ember : TINT.smoke, hot ? 1.8 : 0.62, -0.4, 2.6); }
    }
  }
  private breathe(dt: number, f: MobFrame, jet: number, burn: number, gape: number, vents: number): void {
    this.smokeT += dt * 30;
    while (this.smokeT > 1) {
      this.smokeT--;
      if (jet > 0.3) { const q = this.where(this.b.head, BLOWHOLE[0] + r(0.5), BLOWHOLE[1] - 4.6 + 4.5 * jet, BLOWHOLE[2] + 7); this.spray.puff(q.x, q.y, q.z, r(6), 5 + Math.random() * 5, r(6), 0.4, 1.0, Math.random() > 0.7 ? TINT.gold : TINT.water, 0.8, 12); }
      if (burn > 0.15 && Math.random() < burn * 0.8) { const q = this.where(this.b.root, r(3.6), 7 + Math.random() * 6, r(11)), hot = Math.random() > 0.45; this.spray.puff(q.x, q.y, q.z, r(1.5), 3 + Math.random() * 4, r(1.5), hot ? 0.8 : 1.1, hot ? 0.7 : 1.7, hot ? TINT.fire : TINT.smoke, hot ? 1.9 : 0.6, -1, hot ? 0.6 : 2.4); }
      if (gape > 0.6 && Math.random() > 0.5) { const q = this.where(this.b.head, MOUTH[0] + r(6), MOUTH[1] - 4.6 + r(4), MOUTH[2] + 5.6 - 12 - Math.random() * 6), z = this.where(this.b.head, 0, -1.6, -6); Q.copy(z).sub(E.set(q.x, q.y, q.z)); this.spray.puff(E.x, E.y, E.z, Q.x * 1.4, Q.y * 1.4, Q.z * 1.4, 0.5, 0.9, TINT.cloud, 0.4, 0, 0.3); }
      if (vents && Math.random() > 0.72) for (let n = 0; n < 3; n++) if (vents >> n & 1) { const q = this.where(this.b.root, 0.5 + r(0.2), 10.4, [-6.3, -0.4, 5.6][n]); this.spray.puff(q.x, q.y, q.z, r(1.4), 6 + Math.random() * 4, r(1.4), 0.26, 0.8, TINT.cloud, 0.4, 0, 2.4); }
    }
  }
  /** Тросы гарпунов: от вертлюга до бока; лопнул — хлещет и пропадает. */
  private tether(dt: number, held: boolean): void {
    this.hooked.forEach((h, n) => {
      const o = this.ropes[n]; if (!h) { o.visible = false; return; }
      this.snap[n] = held || this.act === WH.HURT ? 0 : this.snap[n] + dt; if (this.snap[n] > 0.5) { this.hooked[n] = null; o.visible = false; return; }
      const q = this.where(this.b.root, HOOKS[n][0], HOOKS[n][1], HOOKS[n][2]); Q.copy(q).sub(h); const L = Q.length(); o.visible = true; o.position.copy(h); o.quaternion.setFromUnitVectors(P.set(0, 1, 0), Q.divideScalar(L)); const s = 1 + this.snap[n] * 3; o.scale.set(s, L * (1 - this.snap[n] * 1.6), s);
    });
  }
  private where(o: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Vector3 { o.updateWorldMatrix(true, false); return P.set(x, y, z).applyMatrix4(o.matrixWorld); }
  /** Кольцо облачных хлопьев там, где он прошёл сквозь море. */
  private splash(x: number, z: number, yaw: number, k: number): void {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < 64; i++) { const a = i * 2.4, q = (3 + Math.random() * 5) * BIG, l = r(10) * BIG, px = x + Math.cos(a) * q * 0.5 + s * l, pz = z + Math.sin(a) * q * 0.5 + c * l; this.spray.puff(px, SEA_Y + 2 + Math.random() * 3, pz, Math.cos(a) * (5 + Math.random() * 7) * k, (8 + Math.random() * 13) * k, Math.sin(a) * (5 + Math.random() * 7) * k, 1.6 + Math.random() * 1.8, 1.8 + Math.random() * 1.4, TINT.cloud, 0.85, 11, 2.1); }
    if (!this.ghost) { this.s.audio.play('slam', { at: [x, SEA_Y + 6, z], vol: 0.8, pitch: 0.5 }); this.s.shake([x, 10, z], 0.4); }
  }
  /** Табло: сумма долга, а у оглохшего кита — диагноз. */
  private count(hp: number): void {
    this.bill += Math.round(1100 + Math.random() * 7800); const s = this.dead >= 0 ? 'ОПЛАЧЕНО' : `${this.bill.toLocaleString('ru-RU')} ₽`; if (s === this.shown) return; this.shown = s;
    const c = this.led.image as HTMLCanvasElement, g = c.getContext('2d')!; g.fillStyle = '#12081e'; g.fillRect(0, 0, 512, 176); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 40px "Arial Black", "Ubuntu Sans", sans-serif'; g.fillStyle = '#ff8a7a'; g.fillText(this.dead >= 0 ? 'СЧЁТ' : 'ИТОГО К ОПЛАТЕ', 256, 40, 480); g.font = '900 84px Consolas, "Ubuntu Sans Mono", monospace'; g.fillStyle = this.dead >= 0 ? '#8fffb0' : hp < 0.34 ? '#ff5a4a' : '#ffc46a'; g.shadowColor = g.fillStyle; g.shadowBlur = 16; g.fillText(s, 256, 116, 480); g.shadowBlur = 0; this.led.needsUpdate = true;
  }

  // ───────────── разовое ─────────────

  play(what: string, p?: V3): void {
    const { fx, audio, physics } = this.s, at = (o: THREE.Object3D, x = 0, y = 0, z = 0): V3 => { const q = this.where(o, x, y, z); return [q.x, q.y, q.z]; }, head = () => at(this.b.head, 0, 0, -6);
    switch (what) {
      case 'hurt': this.hurt.kick(1.2); return;
      case 'crit': this.hurt.kick(r(6)); this.nod.kick(2); return;
      case 'shield': return;
      case 'roar': case 'swoop': case 'gulp': audio.play('bossRoar', { at: head(), vol: 1, pitch: what === 'roar' ? 0.7 : what === 'swoop' ? 0.95 : 0.55 }); this.nod.kick(-5); this.s.shake(head(), 0.45); return;
      case 'load': audio.play('lever', { at: head(), vol: 0.9, pitch: 0.6 }); return;
      case 'spit': if (p) { audio.play('coin', { at: p, vol: 0.6, pitch: 0.9 }); this.spray.puff(p[0], p[1], p[2], r(2), 1, r(2), 0.5, 0.35, TINT.gold, 1.9); } return;
      case 'gush': audio.play('launch', { at: head(), vol: 1, pitch: 0.5 }); this.nod.kick(-3); return;
      case 'bite': if (p) { fx.explosion('orb', p, [0, 1, 0]); audio.play('slam', { at: p, vol: 0.9, pitch: 1.2 }); this.nod.kick(8); this.jawK = 0; } return;
      case 'engine': { const q = p; if (!q) return; for (let i = 0; i < 3; i++) fx.explosion(i ? 'rocket' : 'bomb', [q[0] + r(1), q[1] + r(1), q[2] + r(1)], [0, 1, 0]); physics.debris('bolt', q, [0, 6, 6], 12); for (let i = 0; i < 26; i++) this.spray.puff(q[0], q[1], q[2], r(9), r(9), r(9), 0.8, 1.2, i % 2 ? TINT.fire : TINT.smoke, i % 2 ? 2 : 0.7, 0, 2.4); audio.play('bossRoar', { at: q, vol: 0.9, pitch: 1.1 }); this.s.shake(q, 0.8); this.hurt.kick(14); return; }
      case 'hook': if (p) { const n = p[0] < 0 ? 0 : 1; this.hooked[n] = new THREE.Vector3(p[0], p[1], p[2] - 1.6); this.snap[n] = 0; const q = at(this.b.root, ...HOOKS[n]); fx.explosion('bomb', q, [0, 0, 1]); audio.play('slam', { at: q, vol: 1, pitch: 1.4 }); this.hurt.kick(8); } return;
      case 'yank': case 'buck': audio.play('bossRoar', { at: head(), vol: 0.8, pitch: what === 'yank' ? 1.2 : 0.9 }); this.nod.kick(what === 'yank' ? 6 : -7); return;
      case 'vent': if (p) { audio.play('sparks', { at: p, vol: 1, pitch: 0.4 }); for (let i = 0; i < 34; i++) this.spray.puff(p[0] + r(0.3), p[1], p[2] + r(0.3), r(4), 6 + Math.random() * 10, r(4), 0.6, 1.4, TINT.cloud, 0.85, 0, 2.6); this.hurt.kick(10); this.s.shake(p, 0.5); } return;
      case 'leak': audio.play('alarm', { at: head(), vol: 0.9, pitch: 1.3 }); return;
      case 'burst': if (p) { for (let i = 0; i < 7; i++) fx.explosion(i % 2 ? 'bomb' : 'rocket', [p[0] + r(7), p[1] + r(2), p[2] + r(2)], [0, 1, 0]); for (let i = 0; i < 80; i++) { const a = i * 2.4; this.spray.puff(p[0] + r(6), p[1] + r(1.6), p[2] + r(1.6), Math.cos(a) * (6 + Math.random() * 14), 2 + Math.random() * 12, Math.sin(a) * (6 + Math.random() * 14), 1.6, 1.7, i % 3 ? TINT.fire : TINT.cloud, i % 3 ? 2 : 0.8, 2, 2.3); } audio.play('explosion', { at: p, vol: 1, pitch: 0.6 }); this.s.shake(p, 1); } return;
      case 'tail': audio.play('launch', { at: at(this.b.fluke), vol: 1, pitch: 0.4 }); return;
      case 'dazed': audio.play('useDone', { at: head(), vol: 0.8, pitch: 0.5 }); return;
      case 'free': audio.play('bossRoar', { at: head(), vol: 1, pitch: 0.85 }); this.nod.kick(-8); return;
    }
  }
  flash(k: number): void { this.flashK = Math.max(this.flashK, k); }

  // ───────────── гибель: баланс исчерпан ─────────────

  die(): number { this.dead = 0; this.bang = 0.2; this.shown = ''; this.s.audio.play('bossRoar', { at: [this.root.position.x, this.root.position.y + 5, this.root.position.z], vol: 1, pitch: 0.6 }); return DEATH; }
  private drown(dt: number): void {
    const was = this.dead, k = (this.dead += dt), roll = ease.inOut(clamp01((k - 1.4) / 3)), fall = Math.max(0, k - 2.6), y = -1.4 * clamp01(k / 2) - 1.7 * fall * fall, in2 = this.inner;
    in2.position.set(Math.sin(k * 13) * 0.14 * (1 - roll), AXIS_Y + y, 0); in2.rotation.set(-0.62 * ease.inOut(clamp01((k - 2.4) / 3)) + Math.sin(k * 5) * 0.04, Math.sin(k * 0.7) * 0.2, roll * 2.75 + Math.sin(k * 9) * 0.05 * (1 - roll)); in2.visible = k < 7.4;
    this.bang -= dt;
    if (this.bang <= 0 && k < 5) { this.bang = k < 3 ? 0.17 : 0.3; const q = this.where(this.b.root, r(4), 5 + Math.random() * 11, r(12)), e: V3 = [q.x, q.y, q.z]; this.s.fx.explosion(Math.random() > 0.5 ? 'bomb' : 'rocket', e, [0, 1, 0]); this.s.shake(e, 0.35); for (let i = 0; i < 12; i++) this.spray.puff(e[0], e[1], e[2], r(8), r(8) + 3, r(8), 1 + Math.random(), 1.5, i % 3 ? TINT.fire : i % 2 ? TINT.gold : TINT.smoke, i % 3 ? 2 : 0.7, 0, 2.3); if (Math.random() > 0.6) this.s.audio.play('bomb', { at: e, vol: 0.9, pitch: 0.7 }); }
    // Прощальный фонтан: монеты и чеки обратно людям.
    if (k > 0.8 && k < 4.4 && Math.random() < dt * 40) { const q = this.where(this.b.head, 0, 4.4, -2); this.spray.puff(q.x, q.y, q.z, r(9), 9 + Math.random() * 12, r(9), 0.34, 2.2, Math.random() > 0.4 ? TINT.gold : TINT.cloud, 1.5, 15, 1); }
    const h = this.root.position.y + (AXIS_Y + y) * BIG; if (was < 9 && h < SEA_Y + 3 && !this.sunk) { this.sunk = true; this.splash(this.root.position.x, this.root.position.z, this.root.rotation.y, 2.1); this.splash(this.root.position.x + 5, this.root.position.z, this.root.rotation.y, 1.5); this.s.audio.play('bossDie', { at: [this.root.position.x, 6, this.root.position.z], vol: 1, pitch: 0.6 }); this.s.shake([0, 27, -110], 1); }
  }

  dispose(): void { for (const m of this.meshes) m.skeleton.dispose(); this.hide.m.dispose(); this.iron.dispose(); this.spray.dispose(); this.board.geometry.dispose(); (this.board.material as THREE.Material).dispose(); this.led.dispose(); this.fount.geometry.dispose(); (this.fount.material as THREE.Material).dispose(); for (const o of this.ropes) o.geometry.dispose(); (this.ropes[0].material as THREE.Material).dispose(); }
}
