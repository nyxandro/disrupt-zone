/** Вирус: шипастый злобный мячик. Плющится перед прыжком, вытягивается в полёте. Вирусёнок — он же в кармане: сплошные глаза и визг. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, MobFrame } from '../../contracts';
import { Spring, clamp01, damp } from '../../../gfx/kit';
import { TechMob, type TechOptions } from './base';
import { GLOW, mix } from './forge';
import { rigGeo, type RigForge, type RigGeo } from './rig';

type Bones = 'all' | 'ball' | 'spikeA' | 'spikeB' | 'eyeL' | 'eyeR' | 'lidL' | 'lidR' | 'browL' | 'browR' | 'mouth' | 'jaw' | 'tongue';
interface Look { r: number; y: number; spikes: number; skin: string; dark: string; tip: string; eye: number; eyeX: number; eyeY: number; teeth: number; brows: boolean; block: number; accent: string }
const BIG: Look = { r: 0.41, y: 0.5, spikes: 30, skin: '#8d2ff0', dark: '#3a0f78', tip: '#b8ff2e', eye: 0.125, eyeX: 0.15, eyeY: 0.11, teeth: 5, brows: true, block: 16, accent: '#9cff1f' };
const SMALL: Look = { r: 0.215, y: 0.27, spikes: 18, skin: '#57d62a', dark: '#17611a', tip: '#ff4fc8', eye: 0.092, eyeX: 0.09, eyeY: 0.062, teeth: 2, brows: false, block: 28, accent: '#ff3fc0' };

function build(r: RigForge, o: Look): void {
  const { r: R, eye: E } = o;
  r.bone('all', null, 0, 0, 0);
  const ball = r.bone('ball', 'all', 0, o.y, 0);
  // Кожа чуть бугристая: ровный шар смотрелся бы бильярдным.
  const skin = new THREE.SphereGeometry(R, 22, 15), p = skin.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R, k = 1 + 0.022 * (Math.sin(x * 7 + y * 4) + Math.sin(y * 8 - z * 6)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  ball.add(skin, o.skin, 0, 0, 0, { rough: 0.24 });
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const groups = [r.bone('spikeA', 'ball', 0, 0, 0), r.bone('spikeB', 'ball', 0, 0, 0)];
  for (let i = 0; i < o.spikes; i++) {
    const y = 1 - (2 * (i + 0.5)) / o.spikes, a = i * 2.39996 + 0.4, s = Math.sqrt(1 - y * y);
    d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    if (d.z < -0.6 || (d.z < -0.35 && Math.abs(d.x) < 0.75 && y < 0.75 && y > -0.75) || y < -0.86) {
      // На лице шипов нет, но по краям щёк — веснушки-споры.
      if (d.z < -0.6 && Math.abs(d.x) > 0.55) ball.ball(R * 0.07, o.dark, d.x * R, d.y * R, d.z * R, { rough: 0.3 }, 7);
      continue;
    }
    e.setFromQuaternion(q.setFromUnitVectors(up, d));
    const f = groups[i & 1], ro = { rx: e.x, ry: e.y, rz: e.z }, long = 0.26 + 0.1 * ((i * 7) % 5) / 4, at = (k: number) => [d.x * R * k, d.y * R * k, d.z * R * k] as const;
    // Основание шипа расклёшено: он растёт из кожи, а не воткнут в неё.
    ball.add(new THREE.CylinderGeometry(R * 0.125, R * 0.23, R * 0.1, 8, 1, true), o.skin, ...at(1), { ...ro, rough: 0.26 });
    // Стебель начинается глубоко под кожей: когда шипы топорщатся, он не отрывается.
    f.add(new THREE.CylinderGeometry(R * 0.05, R * 0.15, R * (long + 0.3), 7, 1, true), mix(o.skin, o.dark, 0.45), ...at(0.88 + long / 2), { ...ro, rough: 0.3 });
    f.add(new THREE.SphereGeometry(R * 0.125, 7, 6), '#ffffff', ...at(1.07 + long), { glow: GLOW.accent + 0.62 });
  }
  const at = (x: number, y: number, k = 1) => -Math.sqrt(Math.max(0, R * R - x * x - y * y)) * k;
  for (const [n, s] of [['L', -1], ['R', 1]] as const) {
    const z = at(o.eyeX, o.eyeY, 0.9), eye = r.bone(`eye${n}`, 'ball', s * o.eyeX, o.eyeY, z);
    eye.ball(E, '#fff8dc', 0, 0, 0, { rough: 0.12, glow: 0.12 }, 13);
    eye.add(new THREE.SphereGeometry(E * 0.66, 11, 7), '#ffd21f', 0, 0, -E * 0.42, { sz: 0.95, rough: 0.15, glow: 0.75 });
    eye.add(new THREE.SphereGeometry(E * 0.38, 8, 6), '#160820', 0, 0, -E * 0.76, { sx: 0.62, sy: 1.25, rough: 0.08 });
    eye.ball(E * 0.13, '#ffffff', E * 0.2, E * 0.34, -E * 0.96, { glow: 1.2 }, 6);
    // Веко — полушарие: поворотом вперёд закрывает глаз.
    r.bone(`lid${n}`, 'ball', s * o.eyeX, o.eyeY, z).add(new THREE.SphereGeometry(E * 1.13, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.42), mix(o.skin, o.dark, 0.25), 0, 0, 0, { rough: 0.3 });
    const brow = r.bone(`brow${n}`, 'ball', s * o.eyeX, o.eyeY + E * 1.02, z - E * 0.55);
    if (o.brows) brow.box(E * 2.1, E * 0.42, E * 0.6, E * 0.18, o.dark, 0, 0, 0, { rough: 0.4 });
    else brow.box(E * 0.9, E * 0.2, E * 0.3, E * 0.1, o.dark, 0, E * 0.12, 0, { rough: 0.4 });
  }
  const mw = o.brows ? R * 0.52 : R * 0.44, my = -R * 0.36, mz = at(0, my, 0.93), mouth = r.bone('mouth', 'ball', 0, my, mz);
  mouth.add(new THREE.SphereGeometry(1, 14, 8), '#2a0418', 0, 0, 0, { sx: mw, sy: R * 0.17, sz: R * 0.13, rough: 0.5 });
  mouth.add(new THREE.TorusGeometry(1, 0.12, 5, 20), o.dark, 0, 0, -R * 0.05, { sx: mw, sy: R * 0.17, sz: R * 0.2, rough: 0.3 });
  const jaw = r.bone('jaw', 'ball', 0, my, mz);
  for (let i = 0; i < o.teeth; i++) {
    const k = o.teeth === 1 ? 0 : (i / (o.teeth - 1)) * 2 - 1, x = k * mw * 0.72, big = 1 - Math.abs(k) * 0.35 + (o.brows ? 0 : 0.5), bend = (1 - k * k) * R * 0.05;
    ball.add(new THREE.ConeGeometry(R * 0.075 * big, R * 0.2 * big, 6), '#fffdf0', x, my + R * 0.13 * Math.sqrt(1 - k * k * 0.5) - R * 0.05, mz - R * 0.1 - bend, { rx: Math.PI, rough: 0.2, glow: 0.12 });
    if (i < o.teeth - 1 && o.brows) jaw.add(new THREE.ConeGeometry(R * 0.062, R * 0.15, 6), '#fffdf0', x + mw * 0.18, -R * 0.09, -R * 0.1 - bend, { rough: 0.2, glow: 0.12 });
  }
  r.bone('tongue', 'jaw', 0, -R * 0.07, -R * 0.06).add(new THREE.SphereGeometry(R * 0.17, 8, 6), '#ff5c8a', 0, 0, -R * 0.06, { sx: 1.1, sy: 0.42, sz: 1.25, rough: 0.25 });
}

class Virus extends TechMob<Bones> {
  private readonly s = new Spring(1, 260, 10);
  /** Рот, веки, доля настоящих прыжков от сервера (0 — подпрыгиваем сами). */
  private maw = 0.2; private lid = 0.2; private real = 0; private air = 0;
  private hop = Math.random(); private blink = 1 + Math.random() * 3; private spin = 0;
  private push = new THREE.Vector3();

  constructor(scene: ConstructorParameters<typeof TechMob>[0], geo: RigGeo, o: TechOptions, private readonly k: Look) { super(scene, geo, o); }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, k = this.k, small = !k.brows, a = this.act, T = this.at, st = this.stun;
    // Сервер сам подбрасывает вирус — верим его высоте; если ведёт по полу, подпрыгиваем для вида.
    this.real = Math.abs(this.vy) > 1.1 ? Math.min(1, this.real + dt * 9) : Math.max(0, this.real - dt * 0.8);
    const up = clamp01(Math.abs(this.vy) / 1.5), was = this.air;
    this.air = damp(this.air, up, 20, dt);
    if (was > 0.55 && up < 0.35 && this.air < was) { this.s.kick(-3.4 * dt * 60 * 0.25); }
    const fake = this.go * (1 - this.real) * (1 - st), before = this.hop;
    this.hop = (this.hop + dt * (1.6 + f.speed * (small ? 0.5 : 0.32))) % 1;
    if (this.hop < before && fake > 0.3) this.s.kick(-5.5);
    const jump = Math.sin(this.hop * Math.PI) * fake, high = jump * k.r * 1.1;

    let want = 1 + Math.sin(t * 4.2 + this.seed) * 0.035 + jump * 0.14 + this.real * Math.min(0.34, Math.abs(this.vy) * 0.06), maw = 0.25 + Math.sin(t * 1.7 + this.seed) * 0.1, lid = small ? 0 : 0.26, grow = 1, lean = -this.vz * 0.05, turn = 0;
    if (a === ACT.WINDUP) { const w = Math.min(1, T / 0.22); want = 1 - 0.4 * w + Math.sin(t * 55) * 0.02 * w; maw = 0.1; lid = 0.55; grow = 0.86; lean = 0.18 * w; }
    if (a === ACT.ATTACK) { const w = Math.exp(-T * 3.2); want = 1 + 0.42 * w; maw = 1.25; lid = 0; grow = 1.3; lean = -0.45 * w; }
    if (a === ACT.SPECIAL) { want = 1 + Math.sin(t * 40) * 0.05; maw = 1; grow = 1.35; this.spin += dt * 16; turn = this.spin; } else this.spin = 0;
    if (a === ACT.RECOVER) { maw = 0.45; lid = 0.5; want = 0.9 + Math.sin(T * 9) * 0.06 * Math.exp(-T); }
    if (this.laugh > 0.05) { maw = 0.7 + Math.sin(t * 24) * 0.5 * this.laugh; want += Math.sin(t * 24) * 0.1 * this.laugh; lid = 0.5; }
    if (this.hurtAgo < 0.28) { maw = 0.9; lid = 0.8; grow *= 0.85; }
    if (this.rage > 0.3) { grow *= 1.12; lid = Math.max(lid, 0.35); maw = Math.max(maw, 0.5); }
    if (small) maw = Math.max(maw, 0.55 + Math.abs(Math.sin(t * 19 + this.seed)) * 0.45);
    if (st > 0.01) { want += (0.76 + Math.sin(t * 7) * 0.04 - want) * st; maw += (0.5 - maw) * st; lid *= 1 - st; grow += (0.7 - grow) * st; }
    const sy = Math.max(0.5, this.s.update(want, dt)), sx = 1 / Math.sqrt(sy), rise = this.rise;
    this.maw = damp(this.maw, maw, 20, dt); this.lid = damp(this.lid, lid, 16, dt);

    b.all.scale.set(sx * rise, sy * rise, sx * rise);
    b.all.position.y = high;
    const jit = small && st < 0.5 ? 0.012 : 0;
    b.all.position.x = Math.sin(t * 61 + this.seed) * jit + Math.sin(t * 47) * 0.02 * st;
    b.ball.rotation.set(lean + this.tiltX.x * 0.5, turn, this.tiltZ.x * 0.5 + Math.sin(this.hop * Math.PI * 2) * 0.12 * fake + Math.sin(t * 3) * 0.16 * st - this.vx * 0.04);
    const beat = Math.sin(t * 6 + this.seed) * 0.05;
    b.spikeA.scale.setScalar(grow > 1 ? 1 + (grow - 1) * 0.6 + beat : 1 - (1 - grow) * 0.45 + beat);
    b.spikeB.scale.setScalar((grow > 1 ? 1 + (grow - 1) * 0.6 : 1 - (1 - grow) * 0.45) - beat);

    const l = this.look(f, k.y, 0.55), dz = st * 0.6;
    this.blink -= dt;
    const shut = this.blink < 0.12 ? 1 : 0; if (this.blink < 0) this.blink = 1.2 + Math.random() * 3.5;
    for (const s of [-1, 1]) {
      const eye = s < 0 ? b.eyeL : b.eyeR, lidB = s < 0 ? b.lidL : b.lidR, brow = s < 0 ? b.browL : b.browR;
      eye.rotation.set(l.pitch * (1 - st) + Math.sin(t * 9 * s) * dz, l.yaw * (1 - st) + Math.cos(t * 9 * s) * dz, 0);
      if (a === ACT.ATTACK || small) eye.scale.setScalar(1 + 0.12 * Math.max(0, this.maw - 0.6));
      lidB.rotation.set((small ? 0.95 : 0.3) - Math.max(this.lid, shut) * (small ? 1.9 : 1.3), 0, s * (0.34 - st * 0.55) * (small ? 0.2 : 1));
      brow.rotation.z = s * (0.42 - st * 0.75 + (a === ACT.ATTACK ? 0.15 : 0)) * (small ? -0.8 : 1);
      brow.position.y -= this.lid * k.eye * 0.35 - (small ? Math.sin(t * 15) * 0.006 : 0);
    }
    const open = 0.45 + this.maw * 1.25;
    b.mouth.scale.set(1.08 - this.maw * 0.16, open, 1); b.mouth.position.y -= this.maw * k.r * 0.12;
    b.jaw.position.y -= this.maw * k.r * 0.27 - k.r * 0.05;
    b.tongue.rotation.set(st * 0.7 + (small ? 0.2 : 0), Math.sin(t * 13) * 0.3 * this.maw, 0); b.tongue.scale.set(1, 1, 0.8 + this.maw * 0.6 + st * 0.6);
    if (st > 0.4) this.fizz(b.ball, k.r * 0.9, 9, dt);
  }

  protected emote(what: string): void { if (what === 'jump' || what === 'hop' || what === 'shot') this.s.kick(6); else if (what === 'land') this.s.kick(-6); }

  protected drop(ix: number, _iy: number, iz: number): number { this.push.set(ix, 0, iz).clampLength(0, 5).multiplyScalar(0.03); return this.k.brows ? 0.34 : 0.26; }

  /** Раздувается, как шарик, и лопается. Большой ещё и перетягивается пополам: внутри двое. */
  protected fall(_dt: number, t: number, k: number): void {
    const b = this.b, big = this.k.brows, puff = k < 0.6 ? 1 + 0.32 * Math.sin((k / 0.6) * Math.PI * 0.5) : 1.32;
    b.all.position.set(this.push.x * k * 6, k * 0.12, this.push.z * k * 6);
    b.all.scale.set(puff * (big ? 1 + k * 0.45 : 1), puff * (big ? 1 - k * 0.22 : 1), puff);
    b.ball.rotation.z = Math.sin(t * 60) * 0.1;
    b.spikeA.scale.setScalar(1 + k * 0.5); b.spikeB.scale.setScalar(1 + k * 0.35);
    for (const e of [b.eyeL, b.eyeR]) e.scale.setScalar(1 + k * 0.5);
    b.lidL.rotation.x = b.lidR.rotation.x = 0.9; b.mouth.scale.set(0.8, 2.1, 1); b.jaw.position.y -= 0.004;
    if (k >= 0.62 && !this.popped) { this.popped = true; const p = this.where(b.ball); this.scene.fx.explosion(big ? 'orb' : 'token', [p.x, p.y, p.z], [0, 1, 0]); this.rig.mesh.visible = false; }
  }
  private popped = false;
}

const maker = (key: string, k: Look): BuildMob => (scene) => new Virus(scene, rigGeo(key, k.y * 2, (r) => build(r, k)), { reach: k.r * 5, block: k.block, accent: k.accent, light: k.brows ? 0.8 : 1.2 }, k);
export const virus = maker('virus', BIG);
export const virusling = maker('virusling', SMALL);
