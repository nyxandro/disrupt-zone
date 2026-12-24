/** Штамп-попрыгун: печать на пружине с щекастой головой-рукоятью. Приседает, взмывает и шлёпается резинкой вниз. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import { Spring, clamp01, damp } from '../../../../gfx/kit';
import type { BuildMob, MobFrame } from '../../../contracts';
import { TechMob, type TechOptions } from '../../../mobs/tech/base';
import { GLOW, METAL } from '../../../mobs/tech/forge';
import { rigGeo, type RigForge, type RigGeo } from '../../../mobs/tech/rig';

type Bones = 'all' | 'block' | 'coil' | 'neck' | 'head' | 'eyeL' | 'eyeR' | 'browL' | 'browR' | 'lidL' | 'lidR' | 'jaw' | 'tuft' | 'handL' | 'handR';
const HEAD = 1.15, SKIN = '#ff6fa6', INK = '#3a1030';
const GOLDEN = { ...METAL, rough: 0.24, metal: 0.55 };

function build(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  const b = r.bone('block', 'all', 0, 0, 0);
  // Резинка в чернилах, золочёный корпус с улыбкой, заклёпки.
  b.box(0.92, 0.12, 0.72, 0.03, '#e8123f', 0, 0.06, 0, { rough: 0.25, glow: 0.35 }); b.box(1.0, 0.36, 0.8, 0.07, '#ffc247', 0, 0.3, 0, GOLDEN); b.box(0.86, 0.07, 0.66, 0.03, '#c92d6e', 0, 0.5, 0, { rough: 0.3 });
  for (const x of [-0.41, 0.41]) for (const z of [-0.31, 0.31]) b.ball(0.035, '#fff2c4', x, 0.485, z, GOLDEN, 8);
  for (const s of [-1, 1]) { b.ball(0.036, INK, s * 0.13, 0.35, -0.405, { sz: 0.5 }, 8); b.box(0.03, 0.22, 0.5, 0.01, '#c92d6e', s * 0.505, 0.3, 0, { rough: 0.35 }); }
  b.tube([[-0.19, 0.27, -0.405], [-0.1, 0.21, -0.408], [0, 0.19, -0.41], [0.1, 0.21, -0.408], [0.19, 0.27, -0.405]], 0.018, INK, undefined, 12, 5);
  const coil = r.bone('coil', 'all', 0, 0.52, 0); coil.tube(Array.from({ length: 34 }, (_, i) => { const a = (i / 33) * Math.PI * 7; return [Math.cos(a) * 0.15, (i / 33) * 0.3, Math.sin(a) * 0.15]; }), 0.028, '#ffd986', GOLDEN, 80, 6);
  const n = r.bone('neck', 'all', 0, 0.8, 0); n.add(new THREE.LatheGeometry([[0.001, 0], [0.24, 0], [0.25, 0.05], [0.13, 0.1], [0.11, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#8a2338', 0, 0, 0, { rough: 0.18 }); n.add(new THREE.TorusGeometry(0.235, 0.026, 6, 22).rotateX(Math.PI / 2), '#ffc247', 0, 0.03, 0, GOLDEN);
  const h = r.bone('head', 'neck', 0, HEAD - 0.8, 0);
  h.ball(0.35, SKIN, 0, 0, 0, { sy: 0.94, rough: 0.22 }, 24); h.add(new THREE.TorusGeometry(0.3, 0.035, 7, 26).rotateX(Math.PI / 2), '#ffc247', 0, -0.17, 0, GOLDEN);
  for (const s of [-1, 1]) h.ball(0.075, '#ff3f86', s * 0.23, -0.07, -0.22, { sz: 0.45, rough: 0.3 }, 10);
  for (const [k, s] of [['L', -1], ['R', 1]] as const) {
    const e = r.bone(`eye${k}`, 'head', s * 0.125, 0.07, -0.25); e.ball(0.108, '#fffaf0', 0, 0, 0, { rough: 0.1, glow: 0.12 }, 16); e.add(new THREE.SphereGeometry(0.062, 12, 8), '#e8123f', 0, 0, -0.058, { sz: 0.9, rough: 0.15, glow: GLOW.accent + 0.7 }); e.ball(0.033, '#1a0614', 0, 0, -0.097, { rough: 0.05 }, 8); e.ball(0.015, '#ffffff', 0.022, 0.03, -0.108, { glow: 1 }, 6);
    r.bone(`lid${k}`, 'head', s * 0.125, 0.07, -0.25).add(new THREE.SphereGeometry(0.122, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.44), '#e0437f', 0, 0, 0, { rough: 0.3 });
    r.bone(`brow${k}`, 'head', s * 0.13, 0.215, -0.31).box(0.19, 0.042, 0.06, 0.018, '#7a1d4c', 0, 0, 0, { rough: 0.4 });
    const m = r.bone(`hand${k}`, 'neck', s * 0.24, 0.06, 0); m.tube([[0, 0, 0], [s * 0.13, -0.05, -0.03], [s * 0.24, 0.02, -0.08]], 0.026, '#8a2338', { rough: 0.3 }, 10, 6); m.ball(0.085, '#fffaf0', s * 0.29, 0.05, -0.1, { sy: 0.9, rough: 0.35 }, 12); for (const f of [-1, 0, 1]) m.ball(0.038, '#fffaf0', s * 0.35, 0.1, -0.1 + f * 0.055, { sy: 1.5, rough: 0.35 }, 8);
  }
  // Пасть: тёмный провал, зубы сверху, челюсть ходит.
  h.add(new THREE.SphereGeometry(1, 16, 8), '#3a0418', 0, -0.13, -0.285, { sx: 0.17, sy: 0.06, sz: 0.06, rough: 0.5 });
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.056; h.box(0.05, 0.055, 0.03, 0.01, '#fffdf0', x, -0.112 + Math.abs(i - 2) * 0.008, -0.345 + x * x * 1.2, { rough: 0.15, glow: 0.1 }); }
  const j = r.bone('jaw', 'head', 0, -0.17, -0.28); j.add(new THREE.SphereGeometry(1, 16, 8), '#ff4f92', 0, -0.02, 0, { sx: 0.17, sy: 0.05, sz: 0.075, rough: 0.25 }); for (let i = 0; i < 4; i++) j.box(0.046, 0.04, 0.026, 0.008, '#fffdf0', (i - 1.5) * 0.058, 0.026, -0.058 + (i - 1.5) ** 2 * 0.004, { rough: 0.15, glow: 0.1 });
  // Пучок, как у эйчарок, с карандашом.
  const t = r.bone('tuft', 'head', 0, 0.3, 0.03); t.ball(0.15, '#ffb92e', 0, 0.05, 0, { rough: 0.35 }, 14); t.add(new THREE.TorusGeometry(0.115, 0.045, 7, 20).rotateX(Math.PI / 2), '#e8982a', 0, 0.0, 0, { rough: 0.35 }); t.add(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), '#19c9b2', 0, 0.06, 0, { rz: 1.15, ry: 0.4, rough: 0.3 });
}

class StampHopper extends TechMob<Bones> {
  private readonly s = new Spring(1, 230, 9); private air = 0; private hop = Math.random(); private maw = 0.2; private blink = 1.5; private print = 0;
  constructor(scene: ConstructorParameters<typeof TechMob>[0], geo: RigGeo, o: TechOptions) { super(scene, geo, o); }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act: a, at: T, stun: st } = this, up = clamp01(Math.abs(this.vy) / 1.6), was = this.air; this.air = damp(this.air, up, 20, dt); if (was > 0.5 && up < 0.3 && this.air < was) this.s.kick(-dt * 90);
    const fake = this.go * (1 - this.air) * (1 - st), before = this.hop; this.hop = (this.hop + dt * (1.5 + f.speed * 0.35)) % 1; if (this.hop < before && fake > 0.3) this.s.kick(-6);
    const jump = Math.sin(this.hop * Math.PI) * fake; let want = 1 + Math.sin(t * 3.6 + this.seed) * 0.03 + jump * 0.16 + this.air * 0.22, maw = 0.15, lid = 0.25, tilt = -this.vz * 0.06, hands = 0.3 + jump * 0.6;
    if (a === ACT.WINDUP) { const w = Math.min(1, T / 0.3); want = 1 - 0.45 * w + Math.sin(t * 50) * 0.02 * w; lid = 0.5; maw = 0.05; tilt = 0.14 * w; hands = -0.4; }
    if (a === ACT.ATTACK) { want = 1.3 - clamp01(T - 0.5) * 0.3; maw = 1; lid = 0; hands = 1.9; }
    if (a === ACT.RECOVER) { want = 0.72 + 0.28 * clamp01(T / 0.6); maw = 0.5; lid = 0.45; hands = 0.1; }
    if (this.laugh > 0.05) { maw = 0.6 + Math.sin(t * 24) * 0.5; want += Math.sin(t * 24) * 0.08; lid = 0.6; }
    if (this.hurtAgo < 0.25) { maw = 0.8; lid = 0.8; } if (st > 0.01) { want += (0.8 + Math.sin(t * 7) * 0.05 - want) * st; tilt += Math.sin(t * 3.4) * 0.25 * st; }
    const k = THREE.MathUtils.clamp(this.s.update(want, dt), 0.5, 1.5); this.maw = damp(this.maw, maw, 18, dt); this.print = Math.max(0, this.print - dt * 4); const rise = this.rise;
    b.all.scale.setScalar(rise); b.all.position.y = jump * 0.42; b.block.scale.set(1 + this.print * 0.25, 1 - this.print * 0.45, 1 + this.print * 0.25); b.block.rotation.set(tilt * 0.6 + this.tiltX.x * 0.15, 0, this.tiltZ.x * 0.15 + Math.sin(this.hop * Math.PI * 2) * 0.08 * fake);
    // Пружина между корпусом и головой ходит вместе с прыжком.
    b.coil.scale.set(1 + (1 - k) * 0.35, k, 1 + (1 - k) * 0.35); b.neck.position.y = 0.52 + 0.28 * k; b.neck.position.z = -tilt * 0.3; b.neck.rotation.set(tilt + this.tiltX.x * 0.5, 0, this.tiltZ.x * 0.5 - this.vx * 0.04);
    b.head.scale.set(1 + (1 - k) * 0.12, 1 - (1 - k) * 0.12, 1 + (1 - k) * 0.12); const l = this.look(f, HEAD, 0.5); b.head.rotation.set(l.pitch * 0.5 * (1 - st), l.yaw * 0.6 * (1 - st), 0); b.tuft.rotation.set(-this.vz * 0.05 - (k - 1) * 0.5, 0, Math.sin(t * 5 + this.seed) * 0.08); b.tuft.scale.y = 1 + (k - 1) * 0.6;
    this.blink -= dt; const shut = this.blink < 0.11 ? 1 : 0; if (this.blink < 0) this.blink = 1.3 + Math.random() * 3;
    for (const s of [-1, 1]) { const e = s < 0 ? b.eyeL : b.eyeR, d = s < 0 ? b.lidL : b.lidR, w = s < 0 ? b.browL : b.browR; e.rotation.set(l.pitch * 0.5 + Math.sin(t * 9 * s) * 0.6 * st, l.yaw * 0.5 + Math.cos(t * 9 * s) * 0.6 * st, 0); d.rotation.set(0.35 - Math.max(lid, shut) * 1.35, 0, s * 0.3 * (1 - st)); w.rotation.z = s * (0.45 - st * 0.9); w.position.y -= lid * 0.05 + st * -0.03; const h = s < 0 ? b.handL : b.handR; h.rotation.set(-hands * 0.4, 0, s * (hands - 0.3 + Math.sin(t * 11 + s) * 0.14 * (0.3 + this.go))); }
    b.jaw.position.y -= this.maw * 0.07; b.jaw.rotation.x = -this.maw * 0.3;
    if (st > 0.4) this.fizz(b.head, 0.3, 7, dt);
  }
  protected override emote(what: string): void { if (what === 'jump') { this.s.kick(8); this.scene.audio.play('virusHop', { at: this.spot(), vol: 0.7, pitch: 0.7 }); } else if (what === 'land') { this.s.kick(-9); this.print = 1; } else if (what === 'windup') this.scene.audio.play('lever', { at: this.spot(), vol: 0.5, pitch: 1.5 }); }
  private spot(): [number, number, number] { const p = this.root.position; return [p.x, p.y + 0.5, p.z]; }

  private readonly push = new THREE.Vector3();
  protected drop(ix: number, _iy: number, iz: number): number { this.push.set(ix, 0, iz).clampLength(0, 5).multiplyScalar(0.04); this.scene.audio.play('stamp', { at: this.spot(), vol: 0.6, pitch: 1.4 }); return 1.05; }
  /** Голова выстреливает на пружине вверх, корпус раскалывается о пол. */
  protected fall(_dt: number, t: number, k: number): void {
    const { b } = this, h = Math.sin(clamp01(k * 1.15) * Math.PI) * 1.7; b.all.position.set(this.push.x * k * 5, 0, this.push.z * k * 5); b.block.scale.set(1 + k * 0.25, 1 - k * 0.5, 1 + k * 0.25); b.coil.scale.set(1, 1 + h * 2.6, 1); b.coil.rotation.z = Math.sin(t * 22) * 0.16 * k;
    b.neck.position.set(Math.sin(t * 22) * 0.2 * k, 0.8 + h, 0); b.neck.rotation.set(k * 7, 0, k * 5); b.jaw.position.y = -0.27; b.lidL.rotation.x = b.lidR.rotation.x = 0.9; b.eyeL.scale.setScalar(1 + k * 0.5); b.eyeR.scale.setScalar(1 + k * 0.5); b.handL.rotation.z = -2 + Math.sin(t * 20); b.handR.rotation.z = 2 - Math.sin(t * 20);
    if (k > 0.2 && !this.inked) { this.inked = true; this.junk('paper', b.block, 5, 4); const p = this.where(b.block, 0, 0.3, 0); this.scene.fx.burst('land', p, '#ff2f5e'); }
  }
  private inked = false;
}
export const stamper: BuildMob = (scene) => new StampHopper(scene, rigGeo('hr-stamper', 1.7, build), { reach: 3.2, block: 14, accent: '#ff2f45', light: 0.9 });
