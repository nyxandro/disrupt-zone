/** Червь Легаси в бою: позы по приёмам, взгляд, лёд, перегрев, брызги хладагента и прощание с синим экраном. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { ARENA } from '../../../../../shared/story/levels/cables/spots';
import { BULK, PATH, PLUGS, WORM, wormBelly, wormPoint, type WormPose } from '../../../../../shared/story/levels/cables/worm';
import { MOB } from '../../../../../shared/story/mobs';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Spring, canvasTexture, clamp01, damp } from '../../../../gfx/kit';
import { EYES, JAWS, WormBody, type WormPath } from './body';
import { SPINE } from './forge';
import { lookWith } from './skin';
import type { WormCell } from './art';

/** Сколько длится гибель и когда рвётся первое звено. */
const DEATH = 7.6, SNAP = 1.5, EACH = 0.17;
const V = new THREE.Vector3(), L = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(BULK, BULK, BULK);
let halo: THREE.CanvasTexture | undefined;
const haloMap = () => (halo ??= canvasTexture(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,220,150,.75)'); r.addColorStop(0.5, 'rgba(255,150,40,.22)'); r.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
interface Loose { at: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3 }

export class WormView implements MobView, WormPath {
  readonly root = new THREE.Group();
  readonly body = new WormBody();
  private pose: WormPose = { p0: 0, p1: 0, p2: 0, p3: 0 };
  private act = -1; private at = 0; private t = 0;
  private mouth = 0; private mood: WormCell = 'open'; private blink = 0; private hurt = 0; private grind = 0; private chill = 0; private open = 0; private shiver = 0; private sparkT = 0; private dead = -1;
  private readonly lids = PLUGS.map(() => new Spring(0, 90, 6)); private readonly jolt = new Spring(0, 160, 9); private readonly whip = [new Spring(0, 60, 4), new Spring(0, 60, 4)];
  private readonly look = { x: 0, y: 0 };
  private readonly loose: (Loose | null)[] = SPINE.map(() => null); private torn = SPINE.length;

  /** Сияние над открытыми разъёмами: видно с любой площадки, куда стрелять. */
  private readonly halos = PLUGS.map(() => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: '#ffb02a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })); h.visible = false; h.renderOrder = 9; return h; });

  constructor(private readonly scene: LevelScene) { this.root.add(this.body.root, ...this.halos); }

  // ───────────── дорога ─────────────
  point(d: number, out: V3): V3 {
    wormPoint(this.pose, d, out);
    // Даже свернувшись, он ползёт на месте: по телу идёт волна. Замёрзший — дрожит.
    const calm = Math.round(this.pose.p0) === PATH.COIL ? 1 - this.chill : 0.4 * (1 - this.chill), l = Math.hypot(out[0], out[2]) || 1, k = (Math.sin(this.t * 1.7 - d * 0.62) * 0.13 * calm + Math.sin(this.t * 41 + d) * 0.014 * this.shiver) / l, writhe = this.dead >= 0 ? Math.min(1, this.dead) * Math.sin(this.t * 7 - d * 0.5) * 0.5 : 0;
    out[0] += out[0] * k + (out[0] / l) * writhe; out[2] += out[2] * k + (out[2] / l) * writhe; out[1] += Math.sin(this.t * 1.3 - d * 0.4) * 0.1 * calm + this.jolt.x * 0.3 * Math.max(0, 1 - d / 8) + writhe * 0.6;
    return out;
  }
  belly(d: number, at: V3, out: V3): V3 { return wormBelly(this.pose, d, at, out); }

  // ───────────── кадр ─────────────
  update(dt: number, t: number, f: MobFrame): void {
    const { body } = this, { u } = body; this.t = t; u.uTime.value = t % 900;
    if (this.dead >= 0) { this.perish(dt, t, f); return; }
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; if (f.act === WORM.ROAR) this.jolt.kick(3); } else this.at = Math.max(this.at + dt, f.actTime);
    const p = f.p, ice = p[5], hot = p[7], on = (b: number) => (f.flags & b ? 1 : 0);
    this.pose = { p0: p[0], p1: p[1], p2: p[2], p3: p[3] };
    this.chill = damp(this.chill, ice, 9, dt); this.shiver = damp(this.shiver, ice > 0.3 ? 1 : 0, 6, dt); this.hurt = Math.max(0, this.hurt - dt * 2.6); this.jolt.update(0, dt);
    u.uIce.value = this.chill; u.uHeat.value = damp(u.uHeat.value, Math.max(hot, this.act === WORM.RAGE ? 0.5 : 0), 3, dt); u.uWet.value = damp(u.uWet.value, on(MOB.WET), 4, dt); u.uPee.value = damp(u.uPee.value, on(MOB.SOAKED), 4, dt); u.uFire.value = damp(u.uFire.value, on(MOB.FIRE), 4, dt); u.uFlash.value = damp(u.uFlash.value, 0, 10, dt);
    this.open = damp(this.open, on(MOB.OPEN) && hot < 0.5 ? 1 : 0, 8, dt); u.uOpen.value = this.open;
    // Прожорливая волна бежит от головы к хвосту.
    const gulp = this.act === WORM.SPIT || this.act === WORM.ROAR ? 0.07 : 0.028; body.lay(this, (i, d) => 1 + Math.sin(t * 3.4 - d * 0.7) * gulp * (1 - this.chill) + (i === 0 ? this.hurt * 0.03 : 0));
    this.face(dt, t, f, p[4], hot);
    this.lids.forEach((s, i) => { const bit = (Math.round(p[6]) >> i) & 1; s.update(bit && this.open > 0.05 ? 1 : 0, dt); body.turn(`lid${i}`, -Math.max(-0.05, s.x) * 2.35, 0, 0); });
    this.halos.forEach((h, i) => { const k = this.open * Math.max(0, Math.min(1, this.lids[i]!.x)); h.visible = k > 0.03; if (!h.visible) return; const q = body.where(body.spine[1 + PLUGS[i]!], 0, -1.95, 0); this.root.worldToLocal(q); h.position.copy(q); h.scale.setScalar((3.4 + Math.sin(t * 7) * 0.5) * BULK); (h.material as THREE.SpriteMaterial).opacity = k * 0.9; });
    this.drip(dt, f, hot);
  }

  /** Пасть, зубы, глаза, антенны. */
  private face(dt: number, t: number, f: MobFrame, gape: number, hot: number): void {
    const { body } = this, frozen = this.chill > 0.5, roar = this.act === WORM.ROAR ? Math.max(0, Math.min(1, this.at * 3)) * Math.max(0, 1 - Math.max(0, this.at - 1.1)) : 0;
    const idle = 0.07 + Math.max(0, Math.sin(t * 0.8)) * 0.09, want = Math.max(gape, roar, frozen ? 0.22 : idle, this.act === WORM.ARCH ? 0.35 : 0); this.mouth = damp(this.mouth, want, frozen ? 3 : 11, dt);
    for (let i = 0; i < JAWS; i++) { const own = Math.sin(t * (2.1 + i * 0.13) + i * 2) * 0.05 * (1 - this.chill), snap = hot > 0.5 ? Math.sin(t * 9 + i * 1.3) * 0.07 : 0; body.turn(`jaw${i}`, -0.42 + this.mouth * 1.38 + own + snap, 0, Math.sin(t * 1.3 + i) * 0.04); }
    this.grind += dt * (0.7 + this.mouth * 5 + hot * 4) * (1 - this.chill); body.turn('ringA', 0, 0, this.grind); body.turn('ringB', 0, 0, -this.grind * 1.6);
    // Взгляд: голова смотрит по дороге, а мониторы доворачиваются на нас.
    const h = body.spine[0]; h.updateWorldMatrix(true, false); L.copy(f.eye).applyMatrix4(M.copy(h.matrixWorld).invert()); const front = L.z < 2 ? 1 : 0.2;
    this.look.x = damp(this.look.x, Math.max(-0.7, Math.min(0.7, Math.atan2(-L.x, Math.max(2, -L.z)))) * front, 5, dt); this.look.y = damp(this.look.y, Math.max(-0.6, Math.min(0.5, Math.atan2(L.y, Math.max(2, Math.hypot(L.x, L.z))))) * front, 5, dt);
    for (let i = 0; i < EYES; i++) { const q = this.chill > 0.5 ? 0 : 1; body.turn(`eye${i}`, this.look.y * q + Math.sin(t * 1.9 + i * 2.2) * 0.04 * q, this.look.x * q, Math.sin(t * 1.1 + i * 1.7) * 0.07 * q + this.hurt * Math.sin(t * 50 + i) * 0.12); }
    this.whip.forEach((s, i) => { s.update(-this.mouth * 0.5 + Math.sin(t * 2.2 + i * 2) * 0.12, dt); body.turn(i ? 'antR' : 'antL', s.x, 0, Math.sin(t * 1.6 + i) * 0.1); });
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + ((t * 7.3) % 1) * 3;
    const mood: WormCell = frozen ? 'ice' : this.hurt > 0.45 ? 'hurt' : this.act === WORM.RAGE ? 'bsod' : hot > 0.5 ? 'hot' : this.blink < 0 ? 'blink' : this.act === WORM.ARCH || this.act === WORM.SPIT || this.act === WORM.ROAR || this.act === WORM.ORBIT ? 'mad' : 'open';
    if (mood !== this.mood) { this.mood = mood; lookWith(body.u, mood); }
  }

  /** Искры из побитого тела, пар на морозе, огонь из перегретой пасти. */
  private drip(dt: number, f: MobFrame, hot: number): void {
    this.sparkT -= dt; if (this.sparkT > 0) return;
    const { body, scene: { fx } } = this, low = 1 - f.hp; this.sparkT = 0.05 + 0.16 * f.hp;
    const s = body.spine[1 + Math.floor(Math.random() * 14)], a = Math.random() * 6.28, p = body.where(s, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0); if (p.y < ARENA.y - 9) return;
    if (this.chill > 0.4) { fx.aura('wet', p, 0.3); return; }
    if (Math.random() < 0.25 + low) fx.trail('bolt', p, 0.12); if (hot > 0.5) fx.trail('chunk', body.where(body.spine[0], (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, -1.6), 0.1);
  }

  // ───────────── события ─────────────
  play(what: string, p?: V3): void {
    const { scene, body } = this, { fx, audio } = scene, mouth = (): V3 => { const q = body.where(body.spine[0], 0, 0, -1.6); return [q.x, q.y, q.z]; };
    switch (what) {
      case 'hurt': case 'crit': this.hurt = Math.min(1, this.hurt + (what === 'crit' ? 0.5 : 0.16)); if (what === 'crit') { this.jolt.kick(1.2); if (p) fx.trail('bolt', V.set(p[0], p[1], p[2]), 0.12); } return;
      case 'roar': audio.play('bossRoar', { at: mouth(), pitch: 0.85 }); scene.shake(mouth(), 1); this.whip.forEach((s) => s.kick(7)); this.jolt.kick(4); return;
      case 'rage': audio.play('bossRoar', { at: mouth(), pitch: 0.72 }); audio.play('alarm', { at: mouth(), vol: 0.7 }); scene.shake(mouth(), 1); for (let i = 1; i < 14; i += 2) { const q = body.where(body.spine[i], 0, 1.6, 0); fx.explosion('orb', [q.x, q.y, q.z], [0, 1, 0]); } return;
      case 'rise': audio.play('charge', { at: [ARENA.x, ARENA.y, ARENA.z], pitch: 0.55 }); scene.shake([ARENA.x, ARENA.y, ARENA.z], 0.7); return;
      case 'inhale': audio.play('charge', { at: mouth(), vol: 0.7, pitch: 0.8 }); return;
      case 'freeze': audio.play('glass', { at: mouth(), pitch: 0.6 }); audio.play('shieldBreak', { at: mouth(), pitch: 0.8 }); this.lids.forEach((s, i) => { s.kick(4 + i); const q = body.where(body.spine[1 + PLUGS[i]], 0, -1.8, 0); fx.explosion('orb', [q.x, q.y, q.z], [0, 1, 0]); }); return;
      case 'bite': if (p) { fx.explosion('chunk', [p[0], p[1] + 0.1, p[2]], [0, 1, 0]); scene.physics.debris('key', [p[0], p[1] + 2.4, p[2]], [0, 1, 0], 14); scene.physics.debris('bolt', [p[0], p[1] + 2.4, p[2]], [0, 1, 0], 8); } this.jolt.kick(-5); return;
      case 'shot': this.jolt.kick(1.4); return;
    }
  }
  flash(k: number): void { this.body.u.uFlash.value = k * 0.35; }

  // ───────────── гибель ─────────────
  die(_impulse: V3): number {
    this.dead = 0; this.mood = 'bsod'; for (const h of this.halos) h.visible = false; lookWith(this.body.u, 'bsod'); this.body.u.uOpen.value = 0;
    this.scene.shake([ARENA.x, ARENA.y + 4, ARENA.z], 1); this.scene.audio.play('sad', { at: [ARENA.x, ARENA.y + 6, ARENA.z], pitch: 0.6 });
    return DEATH;
  }
  /** Синие экраны, корчи, хвост рвётся звено за звеном, последней падает голова — и машет на прощание экраном «пока». */
  private perish(dt: number, t: number, f: MobFrame): void {
    const { body, scene } = this, { u } = body, was = this.dead; this.dead += dt; const a = this.dead, { fx } = scene, n = SPINE.length;
    u.uFlash.value = damp(u.uFlash.value, 0, 12, dt); u.uBlue.value = damp(u.uBlue.value, 1, 5, dt); u.uHeat.value = damp(u.uHeat.value, a < 5 ? 0.35 : 0, 1.5, dt); u.uIce.value = damp(u.uIce.value, 0, 3, dt); this.chill = damp(this.chill, 0, 3, dt);
    if (a > 0.15 && was <= 0.15) scene.audio.play('bossRoar', { at: [f.x, f.y + 6, f.z], pitch: 0.62 });
    // Хвост отрывается первым.
    const want = a < SNAP ? n : Math.max(1, n - Math.floor((a - SNAP) / EACH)); while (this.torn > want) this.snap(--this.torn, fx);
    u.uCut.value = this.torn < n ? (SPINE[this.torn - 1] + SPINE[Math.min(n - 1, this.torn)]) / 2 : 999;
    body.lay(this, (i) => 1 + Math.max(0, Math.sin(t * 13 - i)) * 0.09, this.torn);
    if (this.torn === 1) this.last(a - (SNAP + EACH * (n - 1)), dt, fx);
    for (let i = this.torn; i < n; i++) { const o = this.loose[i]; if (o) this.fly(i, o, dt); }
    this.mouth = damp(this.mouth, a < SNAP ? 0.9 : 0.35 + 0.3 * Math.sin(t * 6), 8, dt); for (let i = 0; i < JAWS; i++) body.turn(`jaw${i}`, -0.42 + this.mouth * 1.38 + Math.sin(t * 11 + i * 2) * 0.1, 0, 0);
    for (let i = 0; i < EYES; i++) body.turn(`eye${i}`, Math.sin(t * 9 + i) * 0.2, Math.cos(t * 8 + i * 2) * 0.25, Math.sin(t * 7 + i) * 0.3); PLUGS.forEach((_, i) => body.turn(`lid${i}`, -2.2 - Math.sin(t * 9 + i) * 0.3, 0, 0));
    this.whip.forEach((s, i) => body.turn(i ? 'antR' : 'antL', Math.sin(t * 17 + i) * 0.5, 0, 0)); u.uDim.value = clamp01((a - 6.6) / 0.8) * 0.7; u.uGone.value = clamp01((a - 6.9) / 0.65);
  }
  private snap(i: number, fx: LevelScene['fx']): void {
    const b = this.body.spine[i], at = new THREE.Vector3(), q = new THREE.Quaternion(), k = Math.sin(i * 12.9) * 0.5 + 0.5; b.matrix.decompose(at, q, V); V.set(at.x, 0, at.z).normalize();
    this.loose[i] = { at, q, v: new THREE.Vector3(V.x * (3 + k * 4), 4.5 + k * 5, V.z * (3 + k * 4)), w: new THREE.Vector3(k * 5 - 2.5, (1 - k) * 4 - 2, Math.sin(i * 7.7) * 4) };
    const p = this.body.where(b); fx.explosion(i % 3 === 0 ? 'bomb' : 'orb', [p.x, p.y, p.z], [0, 1, 0]); this.scene.shake([p.x, p.y, p.z], 0.7); this.scene.audio.play(i % 2 ? 'explosion' : 'propBreak', { at: [p.x, p.y, p.z], vol: 0.8, pitch: 0.7 + k * 0.4 }); this.scene.physics.debris(i % 2 ? 'key' : 'bolt', [p.x, p.y, p.z], [V.x * 3, 4, V.z * 3], 7); this.body.u.uFlash.value = 0.12;
  }
  private fly(i: number, o: Loose, dt: number): void {
    o.v.y -= 13 * dt; o.at.addScaledVector(o.v, dt); o.q.multiply(Q.setFromEuler(E.set(o.w.x * dt, o.w.y * dt, o.w.z * dt)));
    const b = this.body.spine[i]; b.matrix.compose(o.at, o.q, S); b.matrixWorldNeedsUpdate = true;
  }
  /** Осталась одна голова: зависает, говорит «пока» и камнем уходит в туман. */
  private last(s: number, dt: number, fx: LevelScene['fx']): void {
    const b = this.body.spine[0]; let o = this.loose[0];
    if (!o) { const at = new THREE.Vector3(), q = new THREE.Quaternion(); b.matrix.decompose(at, q, V); o = this.loose[0] = { at, q, v: new THREE.Vector3(0, 1.2, 0), w: new THREE.Vector3(0.25, 0.1, 0.5) }; this.mood = 'bye'; lookWith(this.body.u, 'bye'); fx.burst('confetti', this.body.where(b, 0, 2, -1).clone()); }
    if (s < 1.15) { o.v.y = Math.sin(s * 9) * 1.4; o.at.addScaledVector(o.v, dt); b.matrix.compose(o.at, o.q, S); b.matrixWorldNeedsUpdate = true; if (Math.random() < 0.4) fx.trail('chunk', this.body.where(b, 0, 0, 1.6), 0.1); }
    else { if (o.v.y > -0.5 && s - dt < 1.15) { const p = this.body.where(b); fx.explosion('bomb', [p.x, p.y, p.z], [0, 1, 0]); this.scene.audio.play('bossDie', { at: [p.x, p.y, p.z], pitch: 0.8 }); this.scene.shake([p.x, p.y, p.z], 1); o.v.set(0, 3, 0); } this.fly(0, o, dt); }
  }
  dispose(): void { this.body.dispose(); for (const h of this.halos) h.material.dispose(); }
}
