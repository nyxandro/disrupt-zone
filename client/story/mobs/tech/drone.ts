/** Дрон-курьер: четыре винта, фары, кепка и посылка «ХРУПКОЕ» в лапах (она там, пока p0 = 1). Сбитый уходит в штопор. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import { TechMob } from './base';
import { GLOW, METAL, blob, pic } from './forge';
import { rigGeo, type RigForge } from './rig';

const ROT = ['r0', 'r1', 'r2', 'r3'] as const;
type Bones = 'all' | 'hull' | 'eyes' | 'lids' | 'clawL' | 'clawR' | 'box' | 'flapL' | 'flapR' | (typeof ROT)[number];
const YELLOW = '#ffc51f', INKY = '#23263a';
/** Центры винтов: порядок — левый передний, правый передний, левый задний, правый задний. */
const HUBS = [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.34], [0.36, 0.34]] as const, HUB_Y = 0.4;

function build(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  // Качается вокруг середины корпуса.
  const h = r.bone('hull', 'all', 0, 0.3, 0);
  h.add(blob(0.44, 0.22, 0.52, 0.66, 14), YELLOW, 0, 0, 0.01, { rough: 0.25 });
  h.add(blob(0.452, 0.07, 0.53, 0.72, 13), INKY, 0, -0.035, 0.01, { rough: 0.5 });
  h.add(new THREE.PlaneGeometry(0.17, 0.05), INKY, 0, 0.012, 0.274, pic('vents', { rough: 0.6 }));
  for (const s of [-1, 1]) h.ball(0.02, '#ffffff', s * 0.13, 0.005, 0.262, { glow: GLOW.accent + 0.9 }, 7);
  // Кепка курьера, козырёк вперёд.
  h.add(new THREE.SphereGeometry(0.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#e8283a', 0, 0.085, 0.02, { sy: 0.72, sz: 1.08, rough: 0.7 });
  h.add(blob(0.27, 0.028, 0.2, 0.75, 12), '#c01a2c', 0, 0.092, -0.17, { rx: 0.14, rough: 0.7 }); h.ball(0.02, '#c01a2c', 0, 0.193, 0.02, { sy: 0.6 }, 7);
  h.add(new THREE.PlaneGeometry(0.15, 0.075), '#e8283a', 0, 0.137, -0.1335, pic('cap', { ry: Math.PI, rx: 0.42, rough: 0.7 }));
  HUBS.forEach(([x, z], i) => {
    // Луч от корпуса до дальнего края кольца: держит и мотор, и ограждение.
    const l = Math.hypot(x, z), ux = x / l, uz = z / l;
    h.tube([[ux * 0.14, 0.01, uz * 0.14], [x * 0.62, 0.05, z * 0.62], [x, HUB_Y - 0.345, z], [x + ux * 0.205, HUB_Y - 0.292, z + uz * 0.205]], 0.021, INKY, { rough: 0.45 }, 5, 5);
    h.drum(0.05, 0.085, YELLOW, x, HUB_Y - 0.33, z, { rx: Math.PI / 2, rough: 0.3 }, 11); h.ball(0.022, '#ffffff', x, HUB_Y - 0.385, z, { glow: i < 2 ? GLOW.accent + 0.9 : 0.9 }, 7);
    // Защитное кольцо вокруг винта.
    h.add(new THREE.TorusGeometry(0.205, 0.0135, 4, 16), i < 2 ? '#ff6b35' : INKY, x, HUB_Y - 0.29, z, { rx: Math.PI / 2, rough: 0.4 });
    const f = r.bone(ROT[i], 'hull', x, HUB_Y - 0.275, z);
    f.drum(0.02, 0.03, '#dfe5f0', 0, 0.004, 0, { rx: Math.PI / 2, ...METAL }, 8);
    for (let k = 0; k < 3; k++) { const b = (k / 3) * Math.PI * 2; f.box(0.165, 0.007, 0.036, 0.003, '#e9edf5', Math.cos(b) * 0.095, 0.006, -Math.sin(b) * 0.095, { ry: b, rx: 0.32, rough: 0.35 }); }
  });
  // Фары-глаза под козырьком и хмурые веки-шторки.
  const e = r.bone('eyes', 'hull', 0, 0.012, -0.225);
  for (const s of [-1, 1]) { e.drum(0.066, 0.07, INKY, s * 0.098, 0, 0, { rough: 0.4 }, 14); e.drum(0.052, 0.012, '#ffffff', s * 0.098, 0, -0.036, { glow: GLOW.accent + 0.95 }, 14); e.ball(0.017, '#10131f', s * 0.093, -0.004, -0.042, { sz: 0.4 }, 7); }
  e.drum(0.02, 0.03, '#0c0f1a', 0, -0.045, -0.02, { rough: 0.1 }, 9);
  const lids = r.bone('lids', 'eyes', 0, 0.062, -0.02);
  for (const s of [-1, 1]) lids.box(0.135, 0.034, 0.075, 0.012, INKY, s * 0.098, 0, -0.012, { rz: s * 0.34, rough: 0.45 });
  // Лапы держат коробку с боков.
  for (const s of [-1, 1]) r.bone(s < 0 ? 'clawL' : 'clawR', 'hull', s * 0.15, -0.09, 0.01).tube([[0, 0, 0], [s * 0.055, -0.07, 0], [s * 0.045, -0.2, 0], [s * 0.0, -0.265, 0]], 0.0145, '#8d96a8', METAL, 7, 6).box(0.02, 0.03, 0.12, 0.008, '#ff6b35', s * 0.018, -0.215, 0, { rough: 0.6 });
  const box = r.bone('box', 'hull', 0, -0.25, 0.01), W = 0.29, H = 0.245;
  box.add(gBox(W, H, W, 0.008, 1), '#cf9a62', 0, 0, 0, pic('card', { rough: 0.8 }));
  box.box(0.05, H + 0.006, W + 0.006, 0, '#e6d3a8', 0, 0, 0, { rough: 0.45 });
  for (const s of [-1, 1]) box.add(new THREE.PlaneGeometry(0.235, 0.147), '#e8283a', 0, 0.01, s * (W / 2 + 0.006), pic('fragile', { ry: s < 0 ? Math.PI : 0, rough: 0.6 }));
  box.add(new THREE.PlaneGeometry(0.2, 0.133), '#fffdf6', W / 2 + 0.002, 0, 0, pic('address', { ry: Math.PI / 2, rough: 0.7 })); box.add(new THREE.PlaneGeometry(0.235, 0.147), '#e8283a', -W / 2 - 0.002, 0, 0, pic('fragile', { ry: -Math.PI / 2, rough: 0.6 }));
  // Снизу — подмигивающий огонёк: туда и надо стрелять.
  box.drum(0.055, 0.02, INKY, 0, -H / 2 - 0.004, 0, { rx: Math.PI / 2 }, 12); box.drum(0.036, 0.012, '#ffffff', 0, -H / 2 - 0.014, 0, { rx: Math.PI / 2, glow: GLOW.accent + 1.8 }, 12);
  for (const s of [-1, 1]) r.bone(s < 0 ? 'flapL' : 'flapR', 'box', s * W / 2, H / 2, 0).box(W / 2, 0.01, W, 0, '#b98249', -s * W / 4, 0.006, 0, { rough: 0.8 });
}

/** Прозрачное: конусы света от фар и размытые диски винтов. Одна геометрия, яркость — цветом материала. */
let haze: THREE.BufferGeometry | null = null;
function hazeGeo(): THREE.BufferGeometry {
  if (haze) return haze;
  const pos: number[] = [], col: number[] = [], idx: number[] = [], N = 18, C = new THREE.Color();
  const ring = (cx: number, cy: number, cz: number, rad: number, k: number, kind: number, flat: boolean) => { const at = pos.length / 3; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(cx + Math.cos(a) * rad, flat ? cy : cy + Math.sin(a) * rad, flat ? cz + Math.sin(a) * rad : cz); C.setRGB(kind ? 0 : k, k, kind ? k : 0); col.push(C.r, C.g, C.b); } return at; };
  const join = (a: number, b: number) => { for (let i = 0; i < N; i++) idx.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1); };
  // Канал r — фары, b — винты: материал красит их по отдельности.
  for (const s of [-1, 1]) { const a = ring(s * 0.098, 0.31, -0.262, 0.045, 0.24, 0, false), b = ring(s * 0.14, 0.16, -0.95, 0.19, 0.085, 0, false), c = ring(s * 0.19, -0.04, -1.9, 0.36, 0, 0, false); join(a, b); join(b, c); }
  for (const [x, z] of HUBS) { const a = ring(x, HUB_Y + 0.03, z, 0.03, 0.05, 1, true), b = ring(x, HUB_Y + 0.03, z, 0.15, 0.24, 1, true), c = ring(x, HUB_Y + 0.03, z, 0.193, 0.1, 1, true); join(a, b); join(b, c); }
  haze = new THREE.BufferGeometry();
  haze.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); haze.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); haze.setIndex(idx); haze.computeBoundingSphere();
  return haze;
}
interface HazeMat extends THREE.ShaderMaterial { uniforms: { uLamp: { value: THREE.Color }; uBlur: { value: number } } }
const makeHaze = () => new THREE.ShaderMaterial({
  uniforms: { uLamp: { value: new THREE.Color() }, uBlur: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute vec3 color; varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 uLamp; uniform float uBlur; varying vec3 vC; void main(){ gl_FragColor = vec4(uLamp * vC.r + vec3(.8, .9, 1.) * vC.b * uBlur, 1.); }',
}) as unknown as HazeMat;

class Drone extends TechMob<Bones> {
  private readonly fog: THREE.Mesh<THREE.BufferGeometry, HazeMat>;
  private readonly bank = new Spring(0, 90, 11); private readonly nose = new Spring(0, 90, 11); private readonly swing = new Spring(0, 70, 5);
  private power = 1; private grip = 0; private spin = 0; private lid = 0;
  /** Сколько посылки уже в лапах и как давно бросил предыдущую. */
  private load = 0; private threw = 9;
  private readonly fv = new THREE.Vector3(); private readonly fp = new THREE.Vector3(); private land = 0; private hit = false; private away = 0;

  constructor(scene: LevelScene) {
    super(scene, rigGeo('drone', 0.55, build), { reach: 2.4, block: 22, accent: '#fff0b8', light: 0.7 });
    this.fog = new THREE.Mesh(hazeGeo(), makeHaze()); this.fog.renderOrder = 6; this.fog.position.set(0, -0.3, 0);
    this.b.hull.add(this.fog);
  }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, st = this.stun, s = this.rise, aims = a === ACT.SPECIAL || a === ACT.WINDUP, hot = a === ACT.WINDUP ? clamp01(T / 0.3) : 0;
    this.threw += dt; const toss = Math.max(0, 1 - this.threw / 0.35);
    this.power = damp(this.power, st > 0.4 ? 0.22 : 1, 3, dt);
    const nose = this.nose.update(-this.vz * 0.065 + (a === ACT.WINDUP ? 0.12 : 0) - (a === ACT.SPECIAL ? 0.1 : 0) - toss * 0.12, dt), bank = this.bank.update(-this.vx * 0.075, dt);
    const bob = Math.sin(t * 2.7 + this.seed) * 0.035 + Math.sin(t * 4.3) * 0.012;
    b.all.scale.setScalar(s * (1 + this.rage * 0.08));
    b.hull.position.y += bob - st * 0.16 + 0.16 * Math.sin(toss * Math.PI) + Math.sin(t * 24) * 0.03 * this.laugh - hot * 0.03;
    b.hull.position.x += Math.sin(t * 49) * 0.008 * hot + Math.sin(t * 5.3) * 0.12 * st + Math.sin(t * 12) * 0.05 * this.laugh;
    b.hull.rotation.set(nose + this.tiltX.x * 0.7 + Math.sin(t * 6.1) * 0.24 * st, Math.sin(t * 0.9 + this.seed) * 0.05 + st * Math.sin(t * 3.1) * 0.7, bank + this.tiltZ.x * 0.7 + Math.cos(t * 5.2) * 0.26 * st);
    this.spin += dt * (14 + 46 * this.power);
    ROT.forEach((n, i) => { b[n].rotation.y = this.spin * (i === 0 || i === 3 ? 1 : -1) + i; });
    const l = this.look(f, 0.3, 0.5), blink = Math.sin(t * 0.9 + this.seed * 2) > 0.985 ? 1 : 0;
    b.eyes.rotation.set(l.pitch * 0.6 * (1 - st), l.yaw * 0.7 * (1 - st), Math.sin(t * 8) * 0.12 * st);
    this.lid = damp(this.lid, st > 0.4 ? 1 : Math.max(blink, hot * 0.45, this.hurtAgo < 0.25 ? 0.8 : 0, this.rage * 0.35), 18, dt);
    b.lids.position.y -= this.lid * 0.05; if (this.laugh > 0.3) b.lids.position.y -= 0.025; b.lids.rotation.x = -this.lid * 0.2;

    // Посылка: дрожит в замахе, летит вниз отдельным снарядом, потом в лапах появляется новая.
    const has = f.p[0] > 0.5;
    this.load = has ? Math.min(1, this.load + dt * 3.2) : 0;
    const grow = this.load >= 1 ? 1 : ease.back(this.load);
    this.grip = damp(this.grip, !has || (a === ACT.WINDUP && T > 0.35) ? 1 : 0, 20, dt);
    b.clawL.rotation.z = -this.grip * 0.55; b.clawR.rotation.z = this.grip * 0.55;
    const sw = this.swing.update(this.vz * 0.05 + nose * -0.6, dt);
    b.box.scale.setScalar(Math.max(0.001, grow)); b.box.position.y += (1 - grow) * 0.14; b.box.rotation.set(sw + Math.sin(t * 41) * 0.05 * hot, 0, bank * -0.6 + Math.sin(t * 37) * 0.06 * hot);
    const lift = hot * (0.35 + 0.25 * Math.sin(t * 30)); b.flapL.rotation.z = lift; b.flapR.rotation.z = -lift;

    const lamp = this.rig.mat.u.uAccent.value;
    // Перед броском фары краснеют и мигают: видно, что сейчас прилетит.
    if (aims && this.ally < 0.5 && st < 0.3) lamp.set(a === ACT.SPECIAL || Math.sin(T * 34) > -0.2 ? '#ff2236' : '#5a0a12');
    this.fog.material.uniforms.uLamp.value.copy(lamp).multiplyScalar((1 - st * 0.85) * (1 - this.rig.mat.u.uGone.value)); this.fog.material.uniforms.uBlur.value = this.power * (1 - this.rig.mat.u.uGone.value);
    if (st > 0.4) this.fizz(b.hull, 0.25, 12, dt);
  }

  protected emote(what: string): void { if (what === 'drop') { this.threw = 0; this.load = 0; } }

  protected drop(ix: number, _iy: number, iz: number): number {
    this.fv.set(ix * 0.25, 0, iz * 0.25).clampLength(0.4, 3); this.fv.y = 1.6; this.fp.set(0, 0, 0);
    this.land = this.floorUnder(this.where(this.b.hull), 14) - 0.14;
    // Столько падать с начальной скоростью вверх, плюс полежать.
    this.away = (1.6 + Math.sqrt(1.6 * 1.6 + 2 * 11 * this.land)) / 11;
    return this.away + 1.1;
  }
  /** Штопор до пола, удар, остатки дымятся. */
  protected fall(dt: number): void {
    const b = this.b, h = b.hull, T = this.dead, uni = this.fog.material.uniforms;
    uni.uBlur.value *= Math.exp(-dt * 3); uni.uLamp.value.multiplyScalar(Math.exp(-dt * 2.4));
    this.spin += dt * 24 * Math.max(0, 1 - T * 0.7);
    ROT.forEach((n, i) => { b[n].rotation.y = this.spin * (i % 2 ? 1 : -1); });
    if (!this.hit) {
      this.fv.y -= 11 * dt; this.fp.addScaledVector(this.fv, dt); h.position.set(this.fp.x, 0.3 + this.fp.y, this.fp.z);
      h.rotation.y += dt * 15; h.rotation.x = Math.sin(T * 7) * 0.5; h.rotation.z = Math.min(1, T * 2) * 0.7 + Math.sin(T * 9) * 0.25;
      this.scene.fx.trail('chunk', this.where(h, 0, 0.05, 0), dt); this.fizz(h, 0.2, 20, dt);
      if (this.fp.y <= -this.land) { this.hit = true; const p = this.where(h); this.scene.fx.explosion('bomb', [p.x, p.y, p.z], [0, 1, 0]); this.scene.audio.play('bomb', { at: [p.x, p.y, p.z], vol: 0.6 }); this.junk('bolt', h, 5); }
      return;
    }
    const k = clamp01((T - this.away) / 0.35);
    h.position.y = 0.3 - this.land + Math.sin(k * Math.PI) * 0.16 - k * 0.02; h.rotation.x = damp(h.rotation.x, 0.22, 14, dt); h.rotation.z = damp(h.rotation.z, 0.5, 14, dt); h.rotation.y += dt * 5 * (1 - k);
    b.box.scale.setScalar(0.001); b.clawL.rotation.z = -0.9; b.clawR.rotation.z = 1.1; b.lids.position.y = 0.01; b.r2.rotation.z = 0.9;
    if (Math.random() < dt * 16) this.scene.fx.trail('chunk', this.where(h, 0, 0.1, 0), 0.05);
    this.fizz(h, 0.25, 6, dt);
  }
  override dispose(): void { super.dispose(); this.fog.material.dispose(); }
}
export const drone: BuildMob = (scene) => new Drone(scene);
