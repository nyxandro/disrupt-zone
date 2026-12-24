/** Кот-батон и его булочки. Семенит на пяти лапах, сворачивается, катится скалкой; погибая, разламывается пополам. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../../gfx/kit';
import { TechMob } from '../../../mobs/tech/base';
import { GLOW } from '../../../mobs/tech/forge';
import { rigGeo, type RigForge } from '../../../mobs/tech/rig';
import { flesh, type Bulb } from '../flesh';

const CRUST = '#c9762c', DOUGH = '#ffc56a', CREAM = '#fff0cf', INK = '#2a1040';
const PAWS = ['p0', 'p1', 'p2', 'p3', 'p4'] as const;
type Bones = 'all' | 'roll' | 'body' | 'head' | 'earL' | 'earR' | 'lidL' | 'lidR' | 'jaw' | 'tail' | 'tip' | (typeof PAWS)[number];
/** Лапы: четыре на местах, пятая — где получилось. */
const AT: readonly (readonly [number, number])[] = [[-0.19, -0.33], [0.19, -0.33], [-0.19, 0.33], [0.19, 0.33], [0.24, 0.02]];

function build(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  const roll = r.bone('roll', 'all', 0, 0.42, 0); void roll;
  const body = r.bone('body', 'roll', 0, 0, 0), l: Bulb[] = [{ a: [0, 0, -0.3], b: [0, 0.01, 0.34], ra: 0.27, rb: 0.29, s: [1.06, 1, 1] }];
  for (let i = 0; i < 4; i++) l.push({ a: [-0.22, 0.29, -0.3 + i * 0.2], b: [0.22, 0.29, -0.22 + i * 0.2], ra: 0.034, cut: true, k: 0.04 });
  body.add(flesh(l, { cell: 0.056, k: 0.06 }), CRUST, 0, 0, 0, { rough: 0.5 });
  body.add(new THREE.SphereGeometry(1, 14, 9), DOUGH, 0, -0.035, 0.02, { sx: 0.296, sy: 0.262, sz: 0.575, rough: 0.6 }); body.add(new THREE.SphereGeometry(1, 12, 7), CREAM, 0, -0.09, 0, { sx: 0.24, sy: 0.2, sz: 0.5, rough: 0.7 });
  // Надрезы на корочке светлые, как у настоящего батона, и кунжут.
  for (let i = 0; i < 4; i++) body.add(new THREE.CapsuleGeometry(0.03, 0.36, 3, 6), '#ffe2a0', 0, 0.258, -0.26 + i * 0.2, { rz: Math.PI / 2, ry: 0.18, sy: 0.9, rough: 0.8 });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, z = -0.35 + (i % 7) * 0.11; body.ball(0.014, '#fff6da', Math.sin(a) * 0.17, 0.245, z, { sy: 0.6, rough: 0.5 }, 5); }
  const head = r.bone('head', 'body', 0, 0.16, -0.44);
  head.add(new THREE.SphereGeometry(1, 16, 11), DOUGH, 0, 0, 0, { sx: 0.27, sy: 0.235, sz: 0.225, rough: 0.55 }); head.add(new THREE.SphereGeometry(1, 12, 8), CREAM, 0, -0.075, -0.13, { sx: 0.15, sy: 0.1, sz: 0.11, rough: 0.7 });
  head.add(new THREE.SphereGeometry(0.032, 8, 6), '#ff5f8a', 0, -0.025, -0.24, { sy: 0.7, rough: 0.2 });
  for (const [n, s] of [['L', -1], ['R', 1]] as const) {
    r.bone(`ear${n}`, 'head', s * 0.155, 0.15, 0.02).add(new THREE.ConeGeometry(0.095, 0.2, 7), CRUST, s * 0.012, 0.07, 0, { rz: -s * 0.25, rough: 0.5 }).add(new THREE.ConeGeometry(0.055, 0.13, 6), '#ff9ab0', s * 0.012, 0.06, -0.035, { rz: -s * 0.25 });
    head.ball(0.078, '#fffdf4', s * 0.115, 0.05, -0.168, { rough: 0.12, glow: 0.12 }, 11); head.add(new THREE.SphereGeometry(0.055, 9, 7), '#ffffff', s * 0.12, 0.05, -0.205, { sz: 0.8, glow: GLOW.accent + 0.5 }); head.add(new THREE.SphereGeometry(0.03, 7, 6), INK, s * 0.123, 0.05, -0.238, { sx: 0.5, sy: 1.3, rough: 0.1 }); head.ball(0.012, '#ffffff', s * 0.105, 0.075, -0.25, { glow: 1.6 }, 5);
    r.bone(`lid${n}`, 'head', s * 0.115, 0.05, -0.168).add(new THREE.SphereGeometry(0.088, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), DOUGH, 0, 0, 0, { rough: 0.5 });
    for (let i = 0; i < 2; i++) head.tube([[s * 0.1, -0.055 - i * 0.03, -0.2], [s * 0.25, -0.03 - i * 0.05, -0.2], [s * 0.38, -0.05 - i * 0.07, -0.16]], 0.006, '#fff8ea', { rough: 0.4 }, 3, 3);
  }
  // Третий глаз, маленький: сеть решила подстраховаться.
  head.ball(0.036, '#fffdf4', 0.01, 0.165, -0.135, { rough: 0.12 }, 8); head.ball(0.019, INK, 0.012, 0.17, -0.162, { rough: 0.1 }, 6);
  const jaw = r.bone('jaw', 'head', 0, -0.1, -0.12); jaw.add(new THREE.SphereGeometry(1, 10, 6), '#7a1f3a', 0, 0, -0.03, { sx: 0.085, sy: 0.05, sz: 0.08, rough: 0.5 }); for (const s of [-1, 1]) jaw.add(new THREE.ConeGeometry(0.014, 0.05, 5), '#ffffff', s * 0.045, 0.012, -0.095, { rx: Math.PI, rough: 0.2 });
  r.bone('tail', 'body', 0, 0.08, 0.6).tube([[0, 0, -0.06], [0.02, 0.1, 0.08], [0.04, 0.24, 0.1]], 0.05, CRUST, { rough: 0.5 }, 7, 7); r.bone('tip', 'tail', 0.04, 0.24, 0.1).tube([[0, 0, 0], [0.02, 0.12, -0.02], [-0.03, 0.22, 0.03]], 0.047, DOUGH, { rough: 0.5 }, 6, 7).ball(0.055, CREAM, -0.03, 0.23, 0.03, { rough: 0.6 }, 8);
  PAWS.forEach((n, i) => { const f = r.bone(n, 'body', AT[i][0], -0.18, AT[i][1]); f.add(new THREE.CapsuleGeometry(0.062, 0.12, 3, 8), i === 4 ? '#ff9ab0' : DOUGH, 0, -0.1, 0, { rough: 0.55 }); f.add(new THREE.SphereGeometry(0.076, 9, 6), CREAM, 0, -0.19, -0.02, { sy: 0.62, sz: 1.2, rough: 0.6 }); });
}

const HUES = ['#7dff5a', '#ffd23f', '#5ff2ff', '#ff6ad0'];
class CatView extends TechMob<Bones> {
  private curl = 0; private spin = 0; private readonly bob = new Spring(1, 230, 11); private blink = 2; private side = 1; private fly = new THREE.Vector3(); private y = 0; private floor = 0;
  constructor(scene: LevelScene) { super(scene, rigGeo('slop:cat', 0.95, build), { reach: 2.4, block: 22, accent: HUES[Math.floor(Math.random() * HUES.length)], light: 0.9 }); this.side = this.seed % 2 ? 1 : -1; }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, st = this.stun, up = this.rise, dizzy = a === ACT.RECOVER && this.curl > 0.05 ? 1 : 0;
    const want = a === ACT.SPECIAL ? ease.inOut(clamp01(T / 0.4)) : a === ACT.ATTACK ? 1 : 0;
    this.curl = damp(this.curl, want, a === ACT.ATTACK ? 40 : 11, dt); const c = this.curl;
    // Батон катится поперёк хода: ось вращения — длинная.
    if (a === ACT.ATTACK) this.spin += dt * 24; else { const home = Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2; this.spin = damp(this.spin, home, a === ACT.SPECIAL ? 3 : 7, dt); if (a === ACT.SPECIAL) this.spin += Math.sin(T * 38) * 0.05 * c; }
    const step = this.way * 11, gait = this.go * (1 - c) * (1 - st), breath = Math.sin(t * 2.6 + this.seed) * 0.02;
    const y = this.bob.update(1 + breath - st * 0.12, dt); b.all.scale.set(up * (1 + (1 - y) * 0.5), up * y, up * (1 + (1 - y) * 0.5));
    b.all.rotation.set(0, c * this.side * Math.PI / 2, 0); b.all.position.y = Math.abs(Math.sin(step)) * 0.05 * gait + Math.abs(Math.sin(t * 13)) * 0.09 * this.laugh;
    b.roll.rotation.set(0, 0, this.side * -this.spin); b.roll.position.y = 0.42 - c * 0.1;
    let lunge = 0; if (a === ACT.WINDUP) lunge = -0.24 * ease.out(clamp01(T / 0.3)); if (a === ACT.RECOVER && T < 0.25 && c < 0.2) lunge = 0.3 * (1 - T / 0.25);
    b.body.rotation.set(this.tiltX.x * 0.5 - lunge * 0.8, Math.sin(step * 0.5) * 0.1 * gait, this.tiltZ.x * 0.5 + Math.sin(t * 6) * 0.14 * dizzy + Math.sin(t * 3) * 0.12 * st); b.body.position.z += -lunge * 0.4; b.body.scale.set(1, 1, 1 - c * 0.12);
    const l = this.look(f, 0.55, 0.7); b.head.rotation.set(l.pitch * 0.7 * (1 - c) + c * 0.9 - st * 0.4, l.yaw * (1 - c) * (1 - st), Math.sin(t * 1.7 + this.seed) * 0.08 + Math.sin(t * 7) * 0.35 * dizzy); b.head.position.y -= c * 0.17; b.head.position.z += c * 0.18; b.head.scale.setScalar(1 - c * 0.12);
    for (const s of [-1, 1]) (s < 0 ? b.earL : b.earR).rotation.set(-0.2 * this.vz * 0.1 + this.rage * -0.6 - c * 0.8, 0, s * (Math.sin(t * 5 + s) * 0.05 + (a === ACT.WINDUP || a === ACT.SPECIAL ? -0.5 : 0)));
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3; const shut = this.blink < 0.11 || st > 0.5 || c > 0.6 ? 1 : a === ACT.WINDUP || a === ACT.SPECIAL ? 0.45 : 0.14; b.lidL.rotation.x = b.lidR.rotation.x = 0.55 - shut * 1.75;
    const maw = a === ACT.WINDUP ? 0.7 : a === ACT.RECOVER && T < 0.25 ? 1.2 : this.laugh > 0.1 ? 0.6 + Math.sin(t * 24) * 0.4 : 0.1; b.jaw.rotation.x = -maw * 0.5; b.jaw.scale.y = 0.6 + maw * 1.6;
    PAWS.forEach((n, i) => { const ph = step + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.3 : 0); b[n].rotation.set(Math.sin(ph) * 0.8 * gait + c * (AT[i][1] < 0 ? 1.5 : -1.5) + (a === ACT.WINDUP && i < 2 ? -1.3 : 0), 0, st * (i % 2 ? 0.5 : -0.5)); b[n].scale.setScalar(1 - c * 0.75); b[n].position.y += Math.max(0, Math.cos(ph)) * 0.05 * gait + c * 0.12; });
    b.tail.rotation.set(-0.3 + Math.sin(t * 3 + this.seed) * 0.2 - c * 1.2, 0, Math.sin(t * 4 + this.seed) * 0.4); b.tip.rotation.set(Math.sin(t * 4.6) * 0.3, 0, Math.sin(t * 4 + 0.8) * 0.5); b.tail.scale.setScalar(1 - c * 0.6);
  }
  protected emote(what: string): void { if (what === 'curl') this.bob.kick(-6); if (what === 'land' || what === 'windup') this.bob.kick(-4); }
  protected drop(ix: number, _iy: number, iz: number): number { this.fly.set(ix, 0, iz).clampLength(0.4, 5).multiplyScalar(0.4); this.fly.y = 3.4; this.floor = this.ground(); this.y = 0; return 0.8; }
  /** Подскок, вспухание — и на две булочки. */
  protected fall(dt: number, t: number, k: number): void {
    const b = this.b; this.fly.y -= 14 * dt; this.y = Math.max(this.floor, this.y + this.fly.y * dt); b.all.position.addScaledVector(this.fly, 0).setY(this.y); b.all.position.x += this.fly.x * dt; b.all.position.z += this.fly.z * dt;
    const s = 1 + Math.sin(k * Math.PI) * 0.35; b.all.scale.set(s, s * (1 - k * 0.3), s); b.roll.rotation.z += dt * 9; b.lidL.rotation.x = b.lidR.rotation.x = 1; b.jaw.scale.y = 2.4; b.head.position.y += Math.sin(t * 50) * 0.004; PAWS.forEach((n, i) => { b[n].rotation.x = Math.sin(t * 30 + i) * 0.9; });
  }
}

type BunBones = 'all' | 'ball' | 'earL' | 'earR' | 'jaw' | 'footL' | 'footR';
function bunBuild(r: RigForge): void {
  r.bone('all', null, 0, 0, 0); const f = r.bone('ball', 'all', 0, 0.26, 0);
  f.add(new THREE.SphereGeometry(1, 14, 10), DOUGH, 0, 0, 0, { sx: 0.235, sy: 0.2, sz: 0.235, rough: 0.5 }); f.add(new THREE.SphereGeometry(1, 14, 7, 0, 6.283, 0, 1.35), CRUST, 0, 0.012, 0, { sx: 0.243, sy: 0.205, sz: 0.243, rough: 0.35 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.05 + (i % 3) * 0.055; f.ball(0.013, '#fff6da', Math.cos(a) * d, 0.212 - d * d * 2.2, Math.sin(a) * d, { sy: 0.6 }, 5); }
  for (const [n, s] of [['L', -1], ['R', 1]] as const) { f.ball(0.056, '#fffdf4', s * 0.08, 0.02, -0.2, { rough: 0.1, glow: 0.1 }, 9); f.ball(0.034, '#ffffff', s * 0.083, 0.02, -0.232, { glow: GLOW.accent + 0.6 }, 8); f.ball(0.016, INK, s * 0.084, 0.02, -0.258, { rough: 0.1 }, 6); r.bone(`ear${n}`, 'ball', s * 0.12, 0.15, 0).add(new THREE.ConeGeometry(0.06, 0.13, 6), CRUST, 0, 0.05, 0, { rz: -s * 0.3 }); r.bone(`foot${n}`, 'all', s * 0.1, 0.05, 0).add(new THREE.SphereGeometry(0.062, 8, 6), CREAM, 0, 0, -0.02, { sy: 0.65, sz: 1.3 }); }
  r.bone('jaw', 'ball', 0, -0.075, -0.2).add(new THREE.SphereGeometry(1, 9, 6), '#7a1f3a', 0, 0, 0, { sx: 0.07, sy: 0.035, sz: 0.04 });
}
class BunView extends TechMob<BunBones> {
  private readonly s = new Spring(1, 280, 9); private vel = new THREE.Vector3(); private y = 0; private floor = 0;
  constructor(scene: LevelScene) { super(scene, rigGeo('slop:bun', 0.5, bunBuild), { reach: 1.5, block: 30, accent: '#ff5f3a', light: 1.2 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, hop = Math.abs(Math.sin(this.way * 5)) * this.go, w = a === ACT.WINDUP ? clamp01(T / 0.2) : 0, y = this.s.update(1 - w * 0.35 + (a === ACT.ATTACK ? 0.25 * Math.exp(-T * 5) : 0) + Math.sin(t * 5 + this.seed) * 0.03, dt), k = this.rise;
    b.all.scale.set(k * (1.45 - y * 0.45), k * y, k * (1.45 - y * 0.45)); b.ball.position.y += hop * 0.12; const l = this.look(f, 0.3, 0.6); b.ball.rotation.set(l.pitch * 0.5 + this.tiltX.x * 0.6 - w * 0.4, l.yaw, this.tiltZ.x * 0.6 + Math.sin(this.way * 5) * 0.16 * this.go + Math.sin(t * 5) * 0.3 * this.stun);
    b.jaw.scale.y = 1 + w * 2.6 + (a === ACT.ATTACK ? 2.4 : 0) + this.laugh * 2; for (const s of [-1, 1]) { (s < 0 ? b.earL : b.earR).rotation.z = s * Math.sin(t * 9 + s) * 0.14; const p = s < 0 ? b.footL : b.footR; p.position.y += Math.max(0, Math.sin(this.way * 10 + (s > 0 ? Math.PI : 0))) * 0.08 * this.go; p.position.z += Math.cos(this.way * 10 + (s > 0 ? Math.PI : 0)) * 0.07 * this.go; }
  }
  protected emote(): void { this.s.kick(4); }
  protected drop(ix: number, _iy: number, iz: number): number { this.vel.set(ix, 0, iz).clampLength(0.6, 6).multiplyScalar(0.5); this.vel.y = 3; this.floor = this.ground(); return 0.55; }
  protected fall(dt: number, _t: number, k: number): void { const b = this.b; this.vel.y -= 14 * dt; this.y = Math.max(this.floor, this.y + this.vel.y * dt); b.all.position.set(b.all.position.x + this.vel.x * dt, this.y, b.all.position.z + this.vel.z * dt); b.ball.rotation.x += dt * 14; const s = 1 + Math.sin(k * 3.1) * 0.3; b.all.scale.set(s, s, s); }
}
export const catView: BuildMob = (s) => new CatView(s);
export const bunView: BuildMob = (s) => new BunView(s);
