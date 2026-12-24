/** Баг: блестящий жук с табличкой заявки на спине. Лапки перебирают тройками, зависший — лежит кверху брюхом. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { clamp01, damp, ease } from '../../../gfx/kit';
import { TICKETS, type TechCell } from './atlas';
import { TechMob } from './base';
import { GLOW, live } from './forge';
import { rigGeo, type RigForge } from './rig';
import { showCell } from './skin';

const LEGS = ['l0', 'l1', 'l2', 'r0', 'r1', 'r2'] as const;
type Bones = 'all' | 'body' | 'wingL' | 'wingR' | 'fanL' | 'fanR' | 'head' | 'jawL' | 'jawR' | 'antL' | 'antR' | 'sign' | (typeof LEGS)[number];
/** Откуда растут лапки: ряд спереди назад. */
const ROOT_Z = [-0.15, 0, 0.14], ROOT_Y = 0.13;

function build(r: RigForge): void {
  const dark = '#1c1730', leg = '#2b2348';
  r.bone('all', null, 0, 0, 0);
  const body = r.bone('body', 'all', 0, 0, 0);
  body.add(new THREE.SphereGeometry(1, 14, 9), '#35285c', 0, 0.15, 0.06, { sx: 0.165, sy: 0.095, sz: 0.25, rough: 0.3 });
  // Тёмная спинка под надкрыльями: иначе в щель между ними было бы видно насквозь.
  body.add(new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#1c1730', 0, 0.145, 0.065, { sx: 0.172, sy: 0.143, sz: 0.255, rough: 0.35 });
  // Брюшко в полоску — видно, когда лежит на спине.
  for (let i = 0; i < 4; i++) body.add(new THREE.TorusGeometry(1, 0.09, 4, 14), i % 2 ? '#ff9a2e' : '#ffc93c', 0, 0.142, -0.06 + i * 0.075, { sx: 0.155 - Math.abs(i - 1.2) * 0.018, sy: 0.088 - Math.abs(i - 1.2) * 0.01, sz: 0.1, rough: 0.3 });
  // Переднеспинка и щиток.
  body.add(new THREE.SphereGeometry(1, 14, 8), '#ffffff', 0, 0.17, -0.155, { sx: 0.145, sy: 0.092, sz: 0.095, glow: GLOW.shell, rough: 0.94, metal: 0.45 });
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R';
    // Надкрылья: половинки скорлупы на петлях у спинки; фаза перелива хранится в шероховатости.
    r.bone(`wing${L}`, 'body', 0, 0.2, -0.09).add(new THREE.SphereGeometry(1, 11, 9, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI * 0.6), '#ffffff', s * 0.004, -0.055, 0.155, { sx: 0.195, sy: 0.165, sz: 0.275, glow: GLOW.shell, metal: 0.45, phase: (p) => p.z * 0.35 });
    const fan = r.bone(`fan${L}`, 'body', s * 0.03, 0.2, -0.04);
    fan.add(new THREE.CircleGeometry(1, 9), '#9df4ff', s * 0.05, 0.01, 0.15, { rx: -Math.PI / 2, sx: 0.075, sy: 0.17, glow: 0.9, rough: 0.2 });
    fan.add(new THREE.CircleGeometry(1, 9), '#9df4ff', s * 0.05, 0.009, 0.15, { rx: Math.PI / 2, sx: 0.075, sy: 0.17, glow: 0.9, rough: 0.2 });
  }
  const head = r.bone('head', 'body', 0, 0.165, -0.235);
  head.add(new THREE.SphereGeometry(1, 11, 7), dark, 0, 0, -0.02, { sx: 0.1, sy: 0.07, sz: 0.075, rough: 0.25 });
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R';
    head.ball(0.047, '#ffffff', s * 0.068, 0.034, -0.045, { glow: GLOW.accent + 0.4 }, 9);
    head.ball(0.016, '#ffffff', s * 0.074, 0.056, -0.078, { glow: 1.6 }, 5);
    r.bone(`jaw${L}`, 'head', s * 0.045, -0.02, -0.075).tube([[0, 0, 0], [s * 0.035, 0, -0.035], [s * 0.02, 0, -0.085], [-s * 0.026, 0, -0.1]], 0.0135, '#ffb84a', { rough: 0.25 }, 5, 5);
    const ant = r.bone(`ant${L}`, 'head', s * 0.035, 0.05, -0.05);
    ant.tube([[0, 0, 0], [s * 0.03, 0.07, -0.05], [s * 0.075, 0.1, -0.12]], 0.007, leg, { rough: 0.4 }, 4, 4);
    ant.ball(0.017, '#ffffff', s * 0.075, 0.1, -0.12, { glow: GLOW.accent + 0.9 }, 6);
  }
  LEGS.forEach((n, i) => {
    const s = i < 3 ? -1 : 1, k = i % 3, f = r.bone(n, 'body', s * 0.1, ROOT_Y, ROOT_Z[k]), dz = [-0.075, 0.01, 0.085][k];
    f.tube([[0, 0, 0], [s * 0.075, 0.062, dz * 0.4], [s * 0.125, 0.045, dz * 0.8]], 0.0165, leg, { rough: 0.3 }, 4, 5);
    f.tube([[s * 0.125, 0.045, dz * 0.8], [s * 0.16, -0.05, dz * 1.1], [s * 0.185, -ROOT_Y, dz * 1.35]], 0.0115, '#ff9a2e', { rough: 0.35 }, 3, 5);
  });
  // Табличка с номером заявки на палочке: обе стороны читаются.
  const sign = r.bone('sign', 'body', 0, 0.21, 0.11);
  sign.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.2, 5, 1, true), '#c98b55', 0, 0.09, 0, { rough: 0.7 });
  sign.box(0.29, 0.172, 0.014, 0.004, '#1b1a2b', 0, 0.255, 0, { rough: 0.6 });
  sign.add(new THREE.PlaneGeometry(0.28, 0.163), '#ffffff', 0, 0.255, 0.0085, live(0.05, { rough: 0.95 })); sign.add(new THREE.PlaneGeometry(0.28, 0.163), '#ffffff', 0, 0.255, -0.0085, live(0.05, { ry: Math.PI, rough: 0.95 }));
}

/** Оттенки панциря: стая не выглядит размноженной копией. */
const HUES = [0.42, 0.62, 0.86, 0.02, 0.3, 0.73];

class Bug extends TechMob<Bones> {
  private open = 0; private flip = 0; private bite = 0; private vel = new THREE.Vector3(); private y = 0; private floor = 0; private turn = 0;

  constructor(scene: LevelScene) {
    super(scene, rigGeo('bug', 0.42, build), { reach: 1.6, block: 26, accent: '#ff1226', light: 1.1 });
    this.rig.mat.u.uHue.value = HUES[this.seed % HUES.length];
    showCell(this.rig.mat, `bug${this.seed * 5 % TICKETS.length}` as TechCell);
  }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, alive = 1 - this.stun;
    this.flip = damp(this.flip, this.stun > 0.4 ? 1 : 0, 9, dt);
    let open = 0, rear = 0, dash = 0, jaw = 0.25 + Math.sin(t * 5 + this.seed) * 0.12;
    if (a === ACT.WINDUP) { const w = Math.min(1, T / 0.18); rear = 0.55 * w; open = 0.55 * w; jaw = 0.9; }
    if (a === ACT.ATTACK) { const w = Math.exp(-T * 6); dash = w * 0.16; rear = -0.22 * w; jaw = T < 0.1 ? 1.1 : -0.1 + Math.abs(Math.sin(T * 26)) * 0.5 * Math.exp(-T * 2); open = 0.4 * w; }
    if (a === ACT.SPECIAL) { open = 1; rear = 0.2; }
    if (this.hurtAgo < 0.3) open = Math.max(open, 0.7);
    if (this.rage > 0.3) open = Math.max(open, 0.25);
    if (this.laugh > 0.05) { open = Math.max(open, 0.6 * this.laugh); jaw = 0.5 + Math.sin(t * 26) * 0.5; }
    this.open = damp(this.open, open, 22, dt); this.bite = damp(this.bite, jaw, 26, dt);
    const s = this.rise, step = this.way * 13, gait = this.go * alive, scurry = Math.sin(step * 2) * 0.012 * gait;
    const F = this.flip, over = ease.inOut(F);
    b.all.scale.setScalar(s * (1 + this.rage * 0.1));
    b.all.position.set(0, scurry + Math.abs(Math.sin(t * 13)) * 0.07 * this.laugh + Math.sin(over * Math.PI) * 0.35 + over * 0.27, -dash);
    b.all.rotation.set(0, Math.sin(step) * 0.07 * gait, over * Math.PI + Math.sin(t * 3 + this.seed) * 0.13 * F);
    b.body.rotation.set(rear + this.tiltX.x * 0.6, 0, this.tiltZ.x * 0.6 - this.vx * 0.05);
    b.body.position.y += rear * 0.08 + Math.sin(t * 4 + this.seed) * 0.005;
    LEGS.forEach((n, i) => {
      const side = i < 3 ? -1 : 1, leg = b[n], ph = step + ((i % 2) ^ (i < 3 ? 0 : 1) ? Math.PI : 0), swing = Math.cos(ph), up = Math.max(0, Math.sin(ph));
      // Передняя пара при замахе вскинута — замахивается всеми лапками сразу.
      const paw = i % 3 === 0 ? Math.max(0, rear) * 1.6 : 0, kick = Math.sin(t * 17 + i * 1.9) * F;
      leg.rotation.set(0, swing * 0.5 * gait * -side + kick * 0.5, side * (up * 0.55 * gait + paw + F * 0.35 + kick * 0.35));
    });
    const buzz = Math.sin(t * 95) * this.open;
    b.wingL.rotation.set(-this.open * 0.55, -this.open * 0.75, -this.open * 0.35 + buzz * 0.03); b.wingR.rotation.set(-this.open * 0.55, this.open * 0.75, this.open * 0.35 - buzz * 0.03);
    b.fanL.rotation.set(-this.open * 0.35, -this.open * 0.6, buzz * 0.5); b.fanR.rotation.set(-this.open * 0.35, this.open * 0.6, -buzz * 0.5);
    b.fanL.scale.setScalar(0.3 + this.open * 0.95); b.fanR.scale.setScalar(0.3 + this.open * 0.95); b.fanL.position.y += this.open * 0.09; b.fanR.position.y += this.open * 0.09;
    b.jawL.rotation.y = this.bite * 0.55; b.jawR.rotation.y = -this.bite * 0.55;
    const l = this.look(f, 0.2, 0.5);
    b.head.rotation.set(l.pitch * 0.5 * alive, l.yaw * alive, Math.sin(t * 2.3 + this.seed) * 0.1);
    for (const s2 of [-1, 1]) (s2 < 0 ? b.antL : b.antR).rotation.set(Math.sin(t * 6 + s2) * 0.16 - this.vz * 0.05, 0, Math.sin(t * 4.4 + s2 * 2) * 0.16);
    b.sign.rotation.set(0.12 + this.vz * 0.035 + this.tiltX.x * 1.1 - rear * 0.5, 0, Math.sin(step) * 0.13 * gait + this.tiltZ.x * 1.3 + Math.sin(t * 2 + this.seed) * 0.03);
    b.sign.scale.y = 1 - F * 0.45;
  }

  protected drop(ix: number, _iy: number, iz: number): number {
    this.vel.set(ix, 0, iz).clampLength(0.6, 6).multiplyScalar(0.45); this.vel.y = 3.2; this.y = 0; this.turn = Math.random() < 0.5 ? -1 : 1;
    this.floor = this.ground();
    return 1.15;
  }
  /** Кувырок в воздухе, шлепок на спину, лапки сложены на груди. */
  protected fall(dt: number, t: number, k: number): void {
    const b = this.b, T = this.dead;
    this.vel.y -= 13 * dt; this.y += this.vel.y * dt;
    const land = this.floor + 0.27;
    if (this.y < land) { this.y = land; if (this.vel.y < -1) this.vel.y *= -0.28; else this.vel.y = 0; this.vel.x *= 0.7; this.vel.z *= 0.7; }
    b.all.position.x += this.vel.x * dt; b.all.position.z += this.vel.z * dt; b.all.position.y = this.y;
    b.all.rotation.set(0, b.all.rotation.y, this.turn * Math.PI * (1 + 2 * ease.out(clamp01(T / 0.5)) - 2));
    const curl = clamp01((T - 0.45) / 0.3);
    LEGS.forEach((n, i) => { const side = i < 3 ? -1 : 1; b[n].rotation.set(0, 0, side * (0.4 + curl * 0.95 + Math.sin(t * 40 + i) * 0.35 * (1 - curl))); });
    b.wingL.rotation.set(-0.5, -0.9, -0.5); b.wingR.rotation.set(-0.5, 0.9, 0.5); b.body.rotation.set(0, 0, 0); b.head.rotation.x = 0.4 * curl; b.sign.scale.y = 0.55;
    this.rig.mat.u.uAccent.value.multiplyScalar(k > 0.3 ? 0.9 : 1);
  }
}
export const bug: BuildMob = (scene) => new Bug(scene);
