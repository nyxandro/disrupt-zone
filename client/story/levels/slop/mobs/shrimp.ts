/** Креветка-проповедник: стоит на хвосте, машет шестью ножками, нимб подключён к зарядке. Молится — нимб горит и лечит. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../../contracts';
import { clamp01, damp, ease } from '../../../../gfx/kit';
import { TechMob } from '../../../mobs/tech/base';
import { GLOW } from '../../../mobs/tech/forge';
import { rigGeo, type RigForge } from '../../../mobs/tech/rig';

const SHELL = '#ff7f6e', PALE = '#ffd2bd', DEEP = '#d8402f', GOLD = '#ffd23f', ROBE = '#fff6e6', INK = '#2a1040';
const LEGS = ['l0', 'l1', 'l2', 'l3', 'l4', 'l5'] as const;
type Bones = 'all' | 'tail' | 'hips' | 'chest' | 'head' | 'halo' | 'antL' | 'antR' | 'eyeL' | 'eyeR' | 'armL' | 'armR' | 'book' | 'jaw' | (typeof LEGS)[number];

function build(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  // Хвост поджат под себя веером: на нём и стоит.
  const tail = r.bone('tail', 'all', 0, 0.2, 0.1); for (let i = 0; i < 3; i++) tail.add(new THREE.SphereGeometry(1, 12, 8), i % 2 ? PALE : SHELL, 0, -0.06 + i * 0.1, 0.12 - i * 0.05, { sx: 0.2 + i * 0.035, sy: 0.085, sz: 0.2 + i * 0.025, rx: -0.5, rough: 0.3 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; tail.add(new THREE.SphereGeometry(1, 9, 6), i % 2 ? '#ff9a4a' : DEEP, Math.sin(a) * 0.2, -0.15, -0.1 - Math.cos(a) * 0.16, { sx: 0.075, sy: 0.026, sz: 0.2, ry: -a, rough: 0.3 }); }
  const hips = r.bone('hips', 'tail', 0, 0.28, -0.02);
  for (let i = 0; i < 4; i++) { hips.add(new THREE.SphereGeometry(1, 14, 9), i % 2 ? SHELL : '#ff9480', 0, 0.02 + i * 0.13, 0.05 - Math.sin(i * 0.9) * 0.03, { sx: 0.27 + i * 0.022, sy: 0.105, sz: 0.255 + i * 0.02, rx: -0.12, rough: 0.28 }); hips.add(new THREE.TorusGeometry(0.262 + i * 0.022, 0.014, 5, 20), PALE, 0, -0.03 + i * 0.13, 0.05 - Math.sin(i * 0.9) * 0.03, { rx: Math.PI / 2 - 0.12, rough: 0.4 }); }
  hips.add(new THREE.SphereGeometry(1, 10, 8), PALE, 0, 0.2, -0.13, { sx: 0.18, sy: 0.3, sz: 0.13, rough: 0.5 });
  const chest = r.bone('chest', 'hips', 0, 0.56, 0.02); chest.add(new THREE.SphereGeometry(1, 16, 11), SHELL, 0, 0.12, 0, { sx: 0.36, sy: 0.25, sz: 0.31, rough: 0.26 });
  // Епитрахиль с лайками и цепь.
  chest.add(new THREE.TorusGeometry(0.265, 0.055, 7, 22), ROBE, 0, 0.245, -0.01, { rx: Math.PI / 2 - 0.2, sz: 1.5, rough: 0.7 }); for (const s of [-1, 1]) { chest.box(0.13, 0.62, 0.03, 0.01, ROBE, s * 0.12, -0.12, -0.325, { rx: -0.05, rough: 0.7 }); chest.box(0.13, 0.05, 0.034, 0.006, GOLD, s * 0.12, -0.4, -0.313, { rough: 0.3, metal: 0.6 }); for (let i = 0; i < 3; i++) { chest.ball(0.026, '#e0245e', s * 0.12 - 0.017, 0.02 - i * 0.14, -0.35, { sz: 0.4, rough: 0.3 }, 6); chest.ball(0.026, '#e0245e', s * 0.12 + 0.017, 0.02 - i * 0.14, -0.35, { sz: 0.4, rough: 0.3 }, 6); chest.add(new THREE.ConeGeometry(0.041, 0.055, 5), '#e0245e', s * 0.12, -0.022 - i * 0.14, -0.35, { rx: Math.PI, sz: 0.4, rough: 0.3 }); } }
  const head = r.bone('head', 'chest', 0, 0.4, -0.08);
  head.add(new THREE.SphereGeometry(1, 16, 11), SHELL, 0, 0.1, 0, { sx: 0.25, sy: 0.225, sz: 0.27, rough: 0.24 }); head.add(new THREE.ConeGeometry(0.085, 0.42, 8), DEEP, 0, 0.21, -0.26, { rx: -Math.PI / 2 + 0.35, rough: 0.3 }); for (let i = 0; i < 4; i++) head.add(new THREE.ConeGeometry(0.022, 0.06, 5), DEEP, 0, 0.29 - i * 0.008, -0.12 - i * 0.075, { rx: -0.3 }); head.add(new THREE.SphereGeometry(1, 10, 7), PALE, 0, 0.0, -0.15, { sx: 0.16, sy: 0.12, sz: 0.13, rough: 0.5 });
  for (let i = 0; i < 6; i++) head.tube([[(i - 2.5) * 0.045, -0.06, -0.22], [(i - 2.5) * 0.06, -0.16, -0.27], [(i - 2.5) * 0.05, -0.25 - (i % 2) * 0.05, -0.23]], 0.014, '#ffb09a', { rough: 0.4 }, 4, 5);
  r.bone('jaw', 'head', 0, -0.03, -0.24).add(new THREE.SphereGeometry(1, 9, 6), '#5a0f2a', 0, 0, 0, { sx: 0.075, sy: 0.04, sz: 0.05 });
  for (const [n, s] of [['L', -1], ['R', 1]] as const) {
    const eye = r.bone(`eye${n}`, 'head', s * 0.16, 0.2, -0.1); eye.tube([[-s * 0.03, -0.06, 0.02], [s * 0.04, 0.06, 0], [s * 0.06, 0.13, -0.02]], 0.026, DEEP, { rough: 0.3 }, 4, 6); eye.ball(0.085, '#fffdf4', s * 0.065, 0.18, -0.03, { rough: 0.1, glow: 0.12 }, 11); eye.ball(0.046, INK, s * 0.07, 0.18, -0.088, { rough: 0.08 }, 8); eye.ball(0.016, '#ffffff', s * 0.055, 0.205, -0.128, { glow: 1.6 }, 5);
    r.bone(`ant${n}`, 'head', s * 0.07, 0.22, -0.22).tube([[0, 0, 0], [s * 0.18, 0.3, -0.2], [s * 0.42, 0.42, 0.1], [s * 0.6, 0.2, 0.42]], 0.011, DEEP, { rough: 0.35 }, 12, 5);
    const arm = r.bone(`arm${n}`, 'chest', s * 0.33, 0.13, -0.06); arm.tube([[0, 0, 0], [s * 0.12, -0.14, -0.08], [s * 0.07, -0.22, -0.28]], 0.045, SHELL, { rough: 0.3 }, 6, 7); arm.add(new THREE.SphereGeometry(0.07, 9, 7), PALE, s * 0.07, -0.22, -0.31, { rough: 0.4 }); arm.add(new THREE.ConeGeometry(0.04, 0.13, 6), DEEP, s * 0.1, -0.2, -0.38, { rx: -Math.PI / 2, rz: s * 0.2 }); arm.add(new THREE.ConeGeometry(0.03, 0.1, 6), DEEP, s * 0.04, -0.23, -0.38, { rx: -Math.PI / 2 });
  }
  const book = r.bone('book', 'armL', -0.07, -0.16, -0.36); for (const s of [-1, 1]) { book.box(0.19, 0.03, 0.26, 0.01, '#8a3ff0', s * 0.095, 0, 0, { rz: s * 0.18, rough: 0.5 }); book.box(0.17, 0.03, 0.24, 0.008, '#fff6da', s * 0.092, 0.024, 0, { rz: s * 0.18, rough: 0.8 }); } book.box(0.05, 0.012, 0.14, 0, GOLD, -0.092, -0.028, 0, { rz: -0.18, metal: 0.6, rough: 0.3 });
  const halo = r.bone('halo', 'head', 0, 0.62, 0.04); halo.add(new THREE.TorusGeometry(0.24, 0.026, 7, 28), '#ffffff', 0, 0, 0, { rx: Math.PI / 2, glow: GLOW.accent + 0.95 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; halo.add(new THREE.ConeGeometry(0.018, 0.09, 4), '#ffffff', Math.cos(a) * 0.31, 0, Math.sin(a) * 0.31, { rz: -Math.PI / 2, ry: -a, glow: GLOW.accent + 0.7 }); }
  LEGS.forEach((n, i) => { const s = i % 2 ? 1 : -1, y = 0.42 - Math.floor(i / 2) * 0.16; r.bone(n, 'hips', s * 0.14, y, -0.18).tube([[0, 0, 0], [s * 0.1, -0.05, -0.12], [s * 0.06, -0.17, -0.2]], 0.02, i % 3 ? '#ffb09a' : DEEP, { rough: 0.35 }, 5, 5); });
}

class ShrimpView extends TechMob<Bones> {
  private pray = 0; private cast = 0; private tip = 0;
  constructor(scene: LevelScene) { super(scene, rigGeo('slop:shrimp', 2, build), { reach: 3.4, block: 14, accent: '#ffe25a', light: 0.7 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, st = this.stun, live = 1 - st, step = this.way * 5, g = this.go * live;
    this.pray = damp(this.pray, a === ACT.SPECIAL ? 1 : 0, 9, dt); this.cast = damp(this.cast, a === ACT.WINDUP ? 1 : a === ACT.ATTACK && T < 0.18 ? -0.8 : 0, a === ACT.ATTACK ? 30 : 9, dt);
    const p = this.pray, c = this.cast, sway = Math.sin(t * 1.8 + this.seed) * 0.06; b.all.scale.setScalar(this.rise);
    // Ходит вприпрыжку на хвосте.
    b.all.position.y = Math.abs(Math.sin(step)) * 0.16 * g + p * (0.22 + Math.sin(t * 3) * 0.05) + Math.abs(Math.sin(t * 12)) * 0.08 * this.laugh;
    b.tail.rotation.set(Math.sin(step) * 0.2 * g + this.tiltX.x * 0.3, 0, sway * 0.5 + this.tiltZ.x * 0.3); b.hips.rotation.set(-0.06 + Math.sin(step + 0.6) * 0.14 * g - c * 0.14 + p * -0.1, 0, sway - this.vx * 0.03); b.chest.rotation.set(0.12 - c * 0.25 - p * 0.2 + this.tiltX.x * 0.4 + st * 0.5, Math.sin(t * 1.1) * 0.08, sway + this.tiltZ.x * 0.4);
    const l = this.look(f, 1.6, 0.7); b.head.rotation.set((l.pitch * 0.7 - 0.1) * live - p * 0.35 + st * 0.6, l.yaw * live, Math.sin(t * 1.4) * 0.07 + Math.sin(t * 3.4) * 0.25 * st);
    b.halo.rotation.y = t * (1.2 + p * 7); b.halo.position.y += Math.sin(t * 2.4) * 0.03 + p * 0.1; b.halo.scale.setScalar(1 + p * 0.45 + Math.sin(t * 11) * 0.06 * p); this.rig.mat.u.uAccent.value.multiplyScalar(1 + p * 1.4);
    for (const s of [-1, 1]) { const arm = s < 0 ? b.armL : b.armR, eye = s < 0 ? b.eyeL : b.eyeR, ant = s < 0 ? b.antL : b.antR; arm.rotation.set(0.15 + Math.sin(t * 2 + s) * 0.08 + p * 1.5 + (s > 0 ? c * 1.7 : c * 0.4), 0, s * (p * 0.7 + 0.1)); eye.rotation.set(Math.sin(t * 2.2 + s) * 0.12 + st * Math.sin(t * 9 + s * 2) * 0.5, 0, s * (Math.sin(t * 1.7 + s) * 0.12 + this.rage * 0.2)); ant.rotation.set(Math.sin(t * 2.6 + s * 0.8) * 0.16 - this.vz * 0.05, Math.sin(t * 1.9 + s) * 0.1, s * Math.sin(t * 2.1) * 0.14); }
    b.book.rotation.set(-0.2 - p * 0.9, 0.3, 0); b.jaw.scale.y = 1 + (p + Math.max(0, c)) * (1.4 + Math.sin(t * 21) * 1.2) + this.laugh * 2;
    LEGS.forEach((n, i) => { b[n].rotation.set(Math.sin(t * (6 + this.go * 9) + i * 0.9) * 0.35, 0, (i % 2 ? 1 : -1) * Math.sin(t * 5 + i) * 0.12); });
    if (p > 0.5 && Math.random() < dt * 16) { const q = this.where(b.halo, (Math.random() - 0.5) * 0.7, 0, (Math.random() - 0.5) * 0.7); this.scene.fx.trail('coin', q, 0.12); }
  }
  protected emote(what: string): void { if (what === 'pray') this.scene.audio.play('useDone', { at: [this.root.position.x, this.root.position.y + 2, this.root.position.z], vol: 0.6, pitch: 0.7 }); }
  protected drop(ix: number): number { this.tip = ix >= 0 ? 1 : -1; this.junk('paper', this.b.book, 4); return 1.5; }
  /** Нимб гаснет и катится, сама складывается вопросительным знаком. */
  protected fall(_dt: number, t: number, k: number): void { const b = this.b, q = ease.in(clamp01(k / 0.4)); b.all.rotation.set(0, 0, -this.tip * q * 1.45); b.all.position.y = q * 0.16; b.hips.rotation.x = 0.7 * q; b.chest.rotation.x = 1.0 * q; b.head.rotation.x = 0.8 * q; b.halo.position.y = 0.62 + Math.sin(clamp01(k / 0.6) * Math.PI) * 0.5; b.halo.rotation.set(t * 5, 0, t * 4); this.rig.mat.u.uAccent.value.multiplyScalar(k > 0.3 ? 0.9 : 1); LEGS.forEach((n, i) => { b[n].rotation.x = Math.sin(t * 34 + i) * 0.8 * (1 - k); }); }
}
export const shrimpView: BuildMob = (s) => new ShrimpView(s);
