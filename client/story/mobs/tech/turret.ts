/** Турникет-турель: стоит в проходе, табло хамит, над тумбой — пушка с красным глазом. Уговорили капчей — зеленеет и пропускает своих. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { TechCell } from './atlas';
import { TechMob } from './base';
import { GLOW, METAL, blob, live, pic } from './forge';
import { rigGeo, type RigForge } from './rig';
import { showCell } from './skin';

type Bones = 'base' | 'arms' | 'door' | 'neck' | 'head' | 'lidT' | 'lidB' | 'barrelL' | 'barrelR' | 'coil';
const STEEL = '#b9c2d2', NAVY = '#24305e', DARK = '#1e2233';

function build(r: RigForge): void {
  const up = { rx: Math.PI / 2 };
  const b = r.bone('base', null, 0, 0, 0);
  // Тумба вокзального турникета: нержавейка, синий пояс, полосатый низ.
  b.box(0.86, 0.07, 0.86, 0.025, DARK, 0, 0.035, 0, { rough: 0.6 });
  b.box(0.74, 0.66, 0.74, 0.05, STEEL, 0, 0.4, 0, pic('scuff', { rough: 0.3, metal: 0.55 }));
  for (const [x, z, ry, w] of [[0, -0.375, Math.PI, 0.7], [0, 0.375, 0, 0.7], [0.375, 0, Math.PI / 2, 0.7], [-0.375, 0, -Math.PI / 2, 0.7]] as const) b.add(new THREE.PlaneGeometry(w, 0.1), '#ffc91f', x, 0.13, z, pic('hazard', { ry, rough: 0.55 }));
  b.box(0.8, 0.1, 0.8, 0.04, NAVY, 0, 0.735, 0, { rough: 0.35 }); b.box(0.76, 0.03, 0.76, 0.012, '#ffffff', 0, 0.672, 0, { glow: GLOW.accent + 0.75 });
  // Табло спереди и сзади, под ним — прикладывать лицо.
  for (const s of [-1, 1]) {
    const ry = s < 0 ? Math.PI : 0;
    b.box(0.52, 0.32, 0.05, 0.025, DARK, 0, 0.47, s * 0.365, { rough: 0.35 });
    b.add(new THREE.PlaneGeometry(0.45, 0.2625), '#0b1420', 0, 0.47, s * 0.3915, live(0.75, { ry, rough: 0.5 }));
    b.add(new THREE.PlaneGeometry(0.44, 0.1375), NAVY, 0, 0.255, s * 0.374, pic('gate', { ry, rough: 0.5 }));
  }
  b.box(0.05, 0.2, 0.16, 0.015, DARK, -0.385, 0.5, -0.12, { rough: 0.4 }); b.drum(0.05, 0.012, '#ffffff', -0.413, 0.51, -0.12, { ry: Math.PI / 2, glow: GLOW.accent + 0.9 }, 12);
  b.add(new THREE.PlaneGeometry(0.3, 0.24), '#8b95a8', -0.3715, 0.33, 0.14, pic('vents', { ry: -Math.PI / 2, rough: 0.6 }));
  for (let i = 0; i < 4; i++) b.rod(0.028, 0.04, '#8b95a8', (i & 1 ? 1 : -1) * 0.37, 0.085, (i & 2 ? 1 : -1) * 0.37, { ...up, ...METAL }, 6);
  // Тренога-вертушка на правом боку: ось наклонена, одна труба всегда перекрывает проход.
  b.drum(0.12, 0.09, DARK, 0.4, 0.55, 0, { ry: Math.PI / 2, rough: 0.35 }, 14);
  const a = r.bone('arms', 'base', 0.445, 0.55, 0);
  a.drum(0.085, 0.06, NAVY, 0.01, 0, 0, { ry: Math.PI / 2, rough: 0.3 }, 12);
  for (let i = 0; i < 3; i++) {
    const k = (i / 3) * Math.PI * 2, y = Math.cos(k), z = Math.sin(k), end = [0.2, y * 0.35, z * 0.35];
    a.tube([[0.01, y * 0.04, z * 0.04], [0.1, y * 0.19, z * 0.19], end], 0.021, '#dfe5f0', METAL, 3, 7); a.ball(0.031, '#ff3b47', end[0], end[1], end[2], { rough: 0.3 }, 7);
  }
  // Крышка люка и выдвижная шея.
  r.bone('door', 'base', 0, 0.785, 0.2).box(0.42, 0.03, 0.4, 0.012, DARK, 0, 0.005, -0.2, { rough: 0.45 });
  const n = r.bone('neck', 'base', 0, 0.78, 0);
  n.drum(0.15, 0.07, DARK, 0, 0.03, 0, { ...up, rough: 0.4 }, 14); n.rod(0.062, 0.24, '#dfe5f0', 0, 0.09, 0, { ...up, ...METAL }, 9);
  for (let i = 0; i < 2; i++) n.add(new THREE.TorusGeometry(0.075, 0.016, 4, 11), DARK, 0, 0.09 + i * 0.05, 0, { rx: Math.PI / 2, rough: 0.5 });

  const h = r.bone('head', 'neck', 0, 0.3, 0);
  h.add(blob(0.5, 0.42, 0.5, 0.72, 16), NAVY, 0, 0, 0.02, { rough: 0.25 }); h.add(blob(0.516, 0.09, 0.516, 0.76, 14), STEEL, 0, 0.07, 0.02, { rough: 0.3, metal: 0.6 });
  h.add(new THREE.PlaneGeometry(0.2, 0.14), '#8b95a8', 0, -0.03, 0.271, pic('vents', { rough: 0.6 }));
  // Глаз: белок, радужка-огонёк, зрачок; моргает двумя шторками.
  h.drum(0.155, 0.08, DARK, 0, 0, -0.215, { rough: 0.35 }, 16); h.add(new THREE.SphereGeometry(0.128, 14, 10), '#f4ecff', 0, 0, -0.205, { rough: 0.12, sz: 0.7 });
  h.add(new THREE.SphereGeometry(0.082, 13, 8), '#ffffff', 0, 0, -0.252, { glow: GLOW.accent + 1.3, sz: 0.62 }); h.add(new THREE.SphereGeometry(0.036, 9, 7), '#160408', 0, 0, -0.2905, { sz: 0.55, rough: 0.05 }); h.ball(0.013, '#ffffff', 0.028, 0.034, -0.302, { glow: 1.4 }, 5);
  r.bone('lidT', 'head', 0, 0, -0.205).add(new THREE.SphereGeometry(0.142, 13, 5, 0, Math.PI * 2, 0, Math.PI * 0.36), NAVY, 0, 0, 0, { rough: 0.3, sz: 0.85 });
  r.bone('lidB', 'head', 0, 0, -0.205).add(new THREE.SphereGeometry(0.142, 13, 5, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.32), NAVY, 0, 0, 0, { rough: 0.3, sz: 0.85 });
  for (const s of [-1, 1]) {
    h.drum(0.085, 0.12, DARK, s * 0.27, 0, 0, { ry: Math.PI / 2, rough: 0.4 }, 12);
    const g = r.bone(s < 0 ? 'barrelL' : 'barrelR', 'head', s * 0.325, 0, 0);
    g.add(gBox(0.12, 0.17, 0.3, 0.03, 1), STEEL, 0, 0, 0.02, { rough: 0.3, metal: 0.5 }); g.drum(0.04, 0.3, DARK, 0, 0, -0.27, { rough: 0.35, metal: 0.4 }, 10);
    for (let i = 0; i < 2; i++) g.drum(0.056, 0.022, '#ffffff', 0, 0, -0.21 - i * 0.075, { glow: GLOW.accent + 0.8 }, 11);
    g.drum(0.058, 0.05, STEEL, 0, 0, -0.405, METAL, 11); g.drum(0.028, 0.006, '#ffffff', 0, 0, -0.4325, { glow: GLOW.accent + 1.4 }, 9);
  }
  // Мигалка на макушке.
  const c = r.bone('coil', 'head', 0, 0.2, 0.03);
  c.drum(0.07, 0.03, DARK, 0, 0, 0, { ...up, rough: 0.5 }, 11); c.add(new THREE.SphereGeometry(0.052, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', 0, 0.012, 0, { sy: 1.35, glow: GLOW.accent + 1.1 }); c.box(0.02, 0.05, 0.112, 0.006, DARK, 0, 0.036, 0);
}

const BEAM = 16;
let ray: THREE.BufferGeometry | null = null;
/** Тонкий прицельный луч: ярче у глаза, тает к концу. Лежит вдоль −Z, длина — масштабом. */
function rayGeo(): THREE.BufferGeometry {
  if (ray) return ray;
  ray = new THREE.CylinderGeometry(0.006, 0.006, 1, 5, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
  return ray;
}

class Turret extends TechMob<Bones> {
  private readonly aim: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly kick = new Spring(0, 240, 13); private readonly jolt = new Spring(0, 170, 9);
  /** Тумба вкопана: поворачивается только голова, поэтому помним исходный разворот. */
  private yaw0: number | null = null;
  private out = 0; private lid = 1; private beat = 0; private left = false; private told = false; private wheel = 0; private wv = 0; private shown: TechCell | '' = ''; private blink = 1.5; private tilt = 0; private wander = 0;
  private readonly hv = new THREE.Vector3(); private off = false; private floor = 0;
  private readonly from = new THREE.Vector3(); private readonly dir = new THREE.Vector3();

  constructor(scene: LevelScene) {
    super(scene, rigGeo('turret', 1.35, build), { reach: 2.2, block: 14, accent: '#ff1e32', light: 0.35 });
    this.aim = new THREE.Mesh(rayGeo(), new THREE.MeshBasicMaterial({ color: '#ff2036', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.aim.position.set(0, 0, -0.3); this.aim.visible = false; this.aim.frustumCulled = false; this.b.head.add(this.aim);
    this.show('tStop');
  }
  private show(c: TechCell): void { if (c !== this.shown) { this.shown = c; showCell(this.rig.mat, c); } }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, st = this.stun, calm = a === ACT.IDLE || a === ACT.MOVE;
    this.yaw0 ??= f.yaw;
    const turn = this.yaw0 - f.yaw;
    // Появление: тумба собирается, люк откидывается, выезжает голова.
    const stage = this.born > 1.2 ? 1 : this.born / 1.2, want = stage < 0.45 ? 0 : 1 - st * 0.35;
    this.out = damp(this.out, want, stage < 1 ? 9 : 7, dt);
    b.base.scale.setScalar(stage >= 0.45 ? 1 : ease.back(stage / 0.45));
    b.base.rotation.y = turn; b.base.position.x = Math.sin(t * 70) * 0.004 * st;
    // Люк откидывается и уезжает внутрь, иначе торчал бы за головой.
    const lift = clamp01((stage - 0.3) / 0.2); b.door.rotation.x = lift * 1.5; b.door.scale.setScalar(stage < 0.6 ? 1 : 0.001);
    // О выстрелах могут сообщать поштучно ('shot'); пока молчат, отыгрываем очередь из четырёх сами. Свой бьёт когда попало — за него не гадаем.
    if (a !== ACT.ATTACK) this.beat = 0; else if (!this.told && this.ally < 0.5 && st < 0.3 && T < 0.7) { this.beat -= dt; if (this.beat <= 0) { this.beat += 11 / 60; this.shot(); } }
    const rec = this.kick.update(0, dt), jolt = this.jolt.update(0, dt), charge = a === ACT.WINDUP ? clamp01(T / 0.6) : 0;
    b.neck.position.y += -0.36 * (1 - this.out) - charge * 0.03; b.neck.scale.setScalar(this.out < 0.06 ? 0.001 : 1);
    this.wander = damp(this.wander, calm ? 1 : 0, 5, dt);
    // Голова смотрит туда же, куда корень, тумба — нет: возвращаем разворот.
    b.neck.rotation.y = -turn + Math.sin(t * 0.8 + this.seed) * 0.45 * this.wander * (1 - st);
    this.tilt = damp(this.tilt, f.pitch, 14, dt);
    b.head.rotation.set((this.tilt + Math.sin(t * 1.3) * 0.05 * this.wander + Math.sin(t * 21) * 0.13 * this.laugh) * (1 - st) + rec * 0.09 + this.tiltX.x * 0.5 - st * 0.62, Math.sin(t * 5) * 0.16 * st, this.tiltZ.x * 0.5 + Math.sin(t * 3.1) * 0.2 * st + Math.sin(t * 58) * 0.012 * charge);
    b.head.position.z += rec * 0.05; b.head.position.y += jolt * 0.01 + Math.sin(t * 2.1 + this.seed) * 0.008;
    b.barrelL.position.z += this.left ? rec * 0.11 : rec * 0.03; b.barrelR.position.z += this.left ? rec * 0.03 : rec * 0.11;
    b.barrelL.rotation.x = b.barrelR.rotation.x = -st * 0.35;
    b.coil.rotation.y = t * (3 + charge * 16 + (a === ACT.ATTACK ? 14 : 0));
    this.blink -= dt; if (this.blink < 0) this.blink = 1.4 + Math.random() * 3;
    const lid = st > 0.4 ? 0.62 + Math.sin(t * 2.3) * 0.1 : this.hurtAgo < 0.22 ? 0.85 : this.blink < 0.11 ? 1 : a === ACT.WINDUP ? 0.55 : a === ACT.ATTACK ? 0.12 : this.laugh > 0.3 ? 0.6 : this.ally > 0.5 ? 0.06 : 0.34;
    this.lid = damp(this.lid, stage < 0.8 ? 1 : lid, 24, dt);
    b.lidT.rotation.x = 0.55 - this.lid * 1.12; b.lidB.rotation.x = -0.5 + this.lid * 0.85; b.lidT.rotation.z = Math.sin(t * 2) * 0.06 * st;
    // Вертушка: лениво щёлкает, от злости раскручивается, зависшая болтается.
    this.wv = damp(this.wv, a === ACT.WINDUP ? 9 : a === ACT.ATTACK && this.ally < 0.5 ? 14 : 0, 3, dt); this.wheel += this.wv * dt;
    const click = Math.floor(t * 0.4 + this.seed * 0.3) + ease.inOut(clamp01(((t * 0.4 + this.seed * 0.3) % 1) * 5));
    b.arms.rotation.x = this.wheel + (this.wv < 0.5 ? (click * Math.PI * 2) / 3 : 0) + jolt * 0.06 + Math.sin(t * 9) * 0.1 * st;

    this.show(st > 0.4 ? 'tErr' : this.ally > 0.5 ? 'tGo' : a === ACT.WINDUP || a === ACT.ATTACK ? (Math.sin(t * 22) > -0.5 || a === ACT.WINDUP ? 'tFire' : 'tStop') : a === ACT.SPAWN || (t * 0.23 + this.seed * 0.4) % 1 > 0.62 ? 'tScan' : 'tStop');
    this.sight(charge, st, T);
    if (st > 0.4) this.fizz(b.head, 0.3, 12, dt);
  }

  /** Прицел: в замахе виден луч до первой стены. */
  private sight(charge: number, st: number, T: number): void {
    const on = charge > 0.05 && st < 0.3;
    this.aim.visible = on;
    if (!on) return;
    const h = this.b.head;
    h.updateWorldMatrix(true, false); this.from.set(0, 0, -0.3).applyMatrix4(h.matrixWorld); this.dir.set(0, 0, -1).transformDirection(h.matrixWorld);
    const wall = this.scene.world.ray(this.from.x, this.from.y, this.from.z, this.dir.x, this.dir.y, this.dir.z, BEAM);
    this.aim.scale.set(1 + charge * 1.5, 1 + charge * 1.5, wall ? wall.t : BEAM);
    this.aim.material.color.copy(this.rig.mat.u.uAccent.value).multiplyScalar(charge > 0.85 && Math.sin(T * 60) < 0 ? 0.35 : 0.5 + charge * 1.4);
  }
  private shot(): void { this.left = !this.left; this.kick.kick(20); this.jolt.kick(7); }
  protected emote(what: string): void { if (what === 'shot') { this.told = true; this.shot(); } else if (what === 'windup' || what === 'ally' || what === 'back' || what === 'captcha') this.jolt.kick(10); }

  protected drop(ix: number, _iy: number, iz: number): number {
    this.hv.set(ix, 0, iz).clampLength(0.3, 6).multiplyScalar(0.3); this.hv.y = 5.4; this.aim.visible = false;
    this.floor = this.ground();
    this.show('tErr');
    return 1.9;
  }
  /** Пружину сорвало: голова вылетает пробкой, вертушка раскручивается и отваливается, тумба оседает. */
  protected fall(dt: number, t: number): void {
    const b = this.b, T = this.dead, h = b.head;
    if (T < 0.24) { b.base.position.x = Math.sin(t * 95) * 0.015; b.base.scale.set(1 + T * 0.3, 1 - T * 0.4, 1 + T * 0.3); this.fizz(h, 0.3, 60, dt); return; }
    if (!this.off) {
      this.off = true; this.rig.mesh.updateWorldMatrix(true, true); this.rig.mesh.attach(h); h.scale.setScalar(1);
      const p = this.where(b.neck, 0, 0.15, 0); this.scene.fx.explosion('bolt', [p.x, p.y, p.z], [0, 1, 0]); this.junk('bolt', b.neck, 9, 4);
    }
    const k = clamp01((T - 0.24) / 0.3);
    b.base.position.x = 0; b.base.scale.set(1.06 - k * 0.02, 0.9 - k * 0.04 + Math.sin(k * Math.PI) * 0.08, 1.06 - k * 0.02); b.base.rotation.z = -0.09 * k; b.base.rotation.x = 0.07 * k;
    this.wv = Math.max(0, (this.wv < 1 ? 26 : this.wv) - dt * 16); this.wheel += this.wv * dt; b.arms.rotation.x = this.wheel; b.arms.rotation.z = -0.5 * k;
    b.neck.rotation.z = 0.5 * k; b.neck.scale.set(1, 0.8, 1);
    this.hv.y -= 13 * dt; h.position.addScaledVector(this.hv, dt);
    const low = this.floor + 0.21;
    if (h.position.y < low) { h.position.y = low; if (this.hv.y < -1.2) this.hv.y *= -0.4; else this.hv.y = 0; this.hv.x *= 0.65; this.hv.z *= 0.65; }
    h.rotation.x += dt * (this.hv.y === 0 ? 0 : 9); h.rotation.z += dt * (this.hv.y === 0 ? 0 : 4);
    b.lidT.rotation.x = -0.35; b.lidB.rotation.x = 0.1;
    if (T < 1.2) this.fizz(b.neck, 0.2, 30, dt);
  }
  override dispose(): void { super.dispose(); this.aim.material.dispose(); }
}
export const turret: BuildMob = (scene) => new Turret(scene);
