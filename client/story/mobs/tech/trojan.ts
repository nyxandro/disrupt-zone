/** Троянский конь: сколочен из ящиков, на колёсиках, перевязан подарочной лентой. Внутри шевелятся баги. Разгоняется с искрами, умирая — разваливается. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Spring, clamp01, damp, ease } from '../../../gfx/kit';
import type { TechCell } from './atlas';
import { TechMob } from './base';
import { GLOW, METAL, pic, type TechForge } from './forge';
import { rigGeo, type RigForge } from './rig';
import { Scatter } from './scatter';

const WHEELS = ['wFL', 'wFR', 'wBL', 'wBR'] as const, LEGS = ['legFL', 'legFR', 'legBL', 'legBR'] as const;
type Bones = 'all' | 'deck' | 'mid' | 'chest' | 'rump' | 'neck1' | 'neck2' | 'head' | 'jaw' | 'earL' | 'earR' | 'hatch' | 'guts' | 'bow' | 'tail' | (typeof WHEELS)[number] | (typeof LEGS)[number];
const OAK = '#cf9257', PINE = '#e0a96c', TEAK = '#b56f39', DARK = '#6d3f20', IRON = '#5b6274', RED = '#e2243a';
const R = 0.34, AXLE = [-0.62, 0.84];
/** Люк на правом борту сдвинут вперёд, чтобы разойтись с лентой. */
const DOOR = -0.075, RIBBON = 0.275;

const wood = (n: number, rough = 0.75) => pic(n & 1 ? 'grainA' : 'grainB', { rough });
/** Брус вдоль X с волокном по длине; повернуть — через ry и rz. */
const beam = (f: TechForge, l: number, h: number, d: number, c: string, x: number, y: number, z: number, o: { rx?: number; ry?: number; rz?: number } = {}, n = 0, r = 0) => f.box(l, h, d, r, c, x, y, z, { ...wood(n), ...o });

/** Ящик: дощатые стенки, рама с железными уголками, косая распорка по бокам. */
function crate(f: TechForge, w: number, h: number, d: number, c: string, n: number, brace: boolean): void {
  f.box(w, h, d, 0.012, c, 0, 0, 0, pic(n & 1 ? 'planksA' : 'planksB', { rough: 0.78 }));
  const P2 = Math.PI / 2, t = 0.075;
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      beam(f, d + 0.03, t, 0.05, DARK, s * (w / 2 + 0.008), k * (h / 2 - t / 2), 0, { ry: P2 }, n);
      f.box(0.05, h, t, 0, DARK, s * (w / 2 + 0.008), 0, k * (d / 2 - t / 2), { rough: 0.75 });
      for (const q of [-1, 1]) f.box(0.02, 0.11, 0.11, 0, IRON, s * (w / 2 + 0.034), k * (h / 2 - 0.055), q * (d / 2 - 0.055), METAL);
    }
    if (brace) beam(f, Math.hypot(d, h) * 0.82, t * 0.9, 0.035, DARK, s * (w / 2 + 0.006), 0, 0, { ry: P2, rz: s * Math.atan2(h, d) }, n + 1);
  }
}

function build(r: RigForge): void {
  const P2 = Math.PI / 2;
  r.bone('all', null, 0, 0, 0);
  const deck = r.bone('deck', 'all', 0, 0.5, 0.1);
  for (const s of [-1, 1]) { beam(deck, 2.16, 0.13, 0.16, DARK, s * 0.36, 0, 0, { ry: P2 }); }
  for (let i = 0; i < 5; i++) beam(deck, 0.98, 0.055, 0.34, i % 2 ? OAK : PINE, 0, 0.085, -0.86 + i * 0.43, { ry: (i % 3 - 1) * 0.02 }, i, 0.014);
  deck.box(1.02, 0.16, 0.08, 0.02, '#ffc91f', 0, 0.01, -1.1, pic('hazard', { rough: 0.55 })); deck.add(new THREE.TorusGeometry(0.075, 0.018, 4, 8), IRON, 0, -0.03, -1.17, METAL);
  for (const z of AXLE) deck.rod(0.035, 1.0, IRON, 0, R - 0.5, z - 0.1, { ry: P2, ...METAL }, 7);
  WHEELS.forEach((n, i) => {
    const s = i % 2 ? 1 : -1, f = r.bone(n, 'all', s * 0.52, R, AXLE[i >> 1]), o = { ry: P2 };
    f.drum(R - 0.02, 0.11, OAK, 0, 0, 0, { ...o, ...pic('wheel', { rough: 0.7 }) }, 13); f.ring(R, R - 0.055, 0.15, IRON, 0, 0, 0, { ...o, ...METAL }, 13); f.rod(0.085, 0.19, RED, 0, 0, 0, { ...o, rough: 0.35 }, 7);
  });
  LEGS.forEach((n, i) => { const s = i % 2 ? 1 : -1, z = AXLE[i >> 1] - 0.1; const f = r.bone(n, 'deck', s * 0.33, 0.1, z); f.box(0.2, 0.46, 0.2, 0, i % 3 ? TEAK : OAK, 0, 0.22, 0, pic('grainA', { rough: 0.75 })); f.box(0.25, 0.12, 0.25, 0, DARK, 0, 0.06, 0, { rough: 0.7 }); });

  // Туловище — три ящика: средний держит остальные.
  const mid = r.bone('mid', 'all', 0, 1.36, 0.12);
  crate(mid, 1.08, 1.06, 0.78, TEAK, 0, false);
  const chest = r.bone('chest', 'mid', 0, 0.02, -0.72); crate(chest, 0.94, 0.94, 0.66, PINE, 1, false);
  const rump = r.bone('rump', 'mid', 0, 0.02, 0.72); crate(rump, 0.98, 0.98, 0.66, OAK, 2, true);
  const label = (f: TechForge, c: TechCell, w: number, h: number, x: number, y: number, z: number, ry: number, rz = 0) => f.add(new THREE.PlaneGeometry(w, h), '#000000', x, y, z, pic(c, { ry, rz, rough: 0.8, glow: GLOW.stencil }));
  label(chest, 'setup', 0.72, 0.36, 0, 0.06, -0.336, Math.PI, 0.05); label(chest, 'up', 0.5, 0.25, 0.476, 0.05, 0, P2, 0.12); label(chest, 'free', 0.52, 0.26, -0.476, 0.05, 0, -P2, -0.1);
  label(rump, 'skull', 0.42, 0.42, 0, 0.12, 0.336, 0);
  // Левый борт — «подарок», правый — люк, за которым тесно и темно.
  label(mid, 'gift', 0.52, 0.26, -0.546, 0.02, -0.07, -P2, 0.06);
  mid.box(0.02, 0.56, 0.44, 0, '#120a10', 0.55, 0.05, DOOR, { rough: 1 });
  for (const y of [0.36, -0.26]) beam(mid, 0.54, 0.07, 0.06, DARK, 0.565, y, DOOR, { ry: P2 }); for (const s of [-1, 1]) mid.box(0.06, 0.56, 0.06, 0, DARK, 0.565, 0.05, DOOR + s * 0.24, { rough: 0.75 });
  const guts = r.bone('guts', 'mid', 0.55, 0.04, DOOR);
  for (const [y, z, k] of [[0.12, -0.1, 1], [-0.07, 0.09, 1.25], [0.15, 0.13, 0.8]] as const) for (const s of [-1, 1]) guts.add(new THREE.SphereGeometry(0.036 * k, 7, 4), '#ffffff', 0.014, y, z + s * 0.046 * k, { glow: GLOW.accent + 1.2, sx: 0.5 });
  const hatch = r.bone('hatch', 'mid', 0.6, -0.225, DOOR);
  hatch.box(0.04, 0.56, 0.43, 0.012, OAK, 0, 0.28, 0, pic('planksA', { rough: 0.78 })); for (const s of [-1, 1]) { hatch.box(0.02, 0.4, 0.06, 0, IRON, 0.026, 0.24, s * 0.14, METAL); }
  hatch.add(new THREE.TorusGeometry(0.05, 0.012, 4, 9), IRON, 0.05, 0.4, 0, { ry: P2, ...METAL });

  // Шея и голова.
  const n1 = r.bone('neck1', 'chest', 0, 0.36, -0.1); n1.box(0.52, 0.56, 0.6, 0.02, TEAK, 0, 0.2, 0, pic('planksB', { rough: 0.78 })); for (const s of [-1, 1]) n1.box(0.025, 0.4, 0.09, 0, IRON, s * 0.262, 0.18, 0, METAL);
  const n2 = r.bone('neck2', 'neck1', 0, 0.42, -0.06); n2.box(0.44, 0.46, 0.48, 0.02, OAK, 0, 0.16, 0, pic('planksA', { rough: 0.78 }));
  const h = r.bone('head', 'neck2', 0, 0.36, -0.06);
  h.box(0.46, 0.44, 0.5, 0.03, PINE, 0, 0.13, -0.02, pic('planksA', { rough: 0.75 })); h.box(0.37, 0.28, 0.46, 0.03, OAK, 0, 0.1, -0.42, pic('planksB', { rough: 0.75 }));
  h.box(0.392, 0.3, 0.06, 0, IRON, 0, 0.1, -0.5, METAL);
  for (const s of [-1, 1]) {
    h.add(new THREE.SphereGeometry(0.04, 7, 4), '#1a0a06', s * 0.095, 0.1, -0.645, { sz: 0.4 });
    // Глаза навыкате над мордой: злой взгляд виден и спереди, и сбоку.
    h.drum(0.112, 0.09, DARK, s * 0.165, 0.32, -0.215, { ry: -s * 0.42, rx: -0.12, rough: 0.6 }, 9); h.add(new THREE.SphereGeometry(0.092, 11, 7), '#ffffff', s * 0.178, 0.325, -0.25, { glow: GLOW.accent + 1.15 });
    h.add(new THREE.SphereGeometry(0.034, 6, 4), '#200406', s * 0.2, 0.32, -0.336, { sx: 0.75, sy: 1.25, sz: 0.4, ry: -s * 0.25 }); h.ball(0.013, '#ffffff', s * 0.2 + 0.018, 0.356, -0.334, { glow: 1.4 }, 4);
    h.box(0.26, 0.075, 0.13, 0.015, DARK, s * 0.17, 0.425, -0.255, { rz: s * 0.36, ry: -s * 0.3, rough: 0.7 });
    r.bone(s < 0 ? 'earL' : 'earR', 'head', s * 0.16, 0.34, 0.12).slab([[0.07, 0], [-0.07, 0], [-0.03, 0.2], [0, 0.26], [0.04, 0.17]], 0.045, 0.008, TEAK, 0, 0, 0, { rough: 0.75 });
  }
  for (let i = 0; i < 5; i++) h.box(0.054, i === 3 ? 0.045 : 0.075, 0.03, 0, '#f4ead2', -0.13 + i * 0.065, i === 3 ? -0.038 : -0.05, -0.62, { rough: 0.35 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) h.box(0.03, 0.06, 0.055, 0, '#f4ead2', s * 0.16, -0.048, -0.55 + i * 0.075, { rough: 0.35 });
  // Уздечка — красный канат.
  h.add(new THREE.TorusGeometry(0.255, 0.02, 4, 12), RED, 0, 0.09, -0.33, { sx: 0.86, sy: 0.74, rough: 0.7 });
  const jaw = r.bone('jaw', 'head', 0, -0.06, -0.16); jaw.box(0.31, 0.09, 0.46, 0.02, TEAK, 0, -0.045, -0.22, pic('grainB', { rough: 0.75 }));
  for (let i = 0; i < 4; i++) jaw.box(0.046, 0.06, 0.03, 0, '#f4ead2', -0.1 + i * 0.066, 0.02, -0.42, { rough: 0.35 }); jaw.box(0.17, 0.03, 0.3, 0, '#ff5c8a', 0, 0.012, -0.24, { rough: 0.3 });
  // Грива из патч-кордов.
  const cords = ['#22d3ee', '#ffd23f', '#ff4fa3', '#7cff5b', '#3d7bff', '#ff6b35'];
  const cord = (f: TechForge, i: number, x: number, y: number, z: number, l: number) => { const s = i % 2 ? 1 : -1; f.tube([[x, y, z], [x + s * 0.05, y + 0.13 * l, z + 0.12 * l], [x + s * 0.14, y - 0.02, z + 0.24 * l], [x + s * 0.17, y - 0.22 * l, z + 0.2 * l]], 0.022, cords[i % 6], { rough: 0.45 }, 5, 4); };
  for (let i = 0; i < 4; i++) cord(n1, i, (i % 2 ? 1 : -1) * 0.06, 0.12 + i * 0.1, 0.28, 1); for (let i = 0; i < 4; i++) cord(n2, i + 2, (i % 2 ? 1 : -1) * 0.05, 0.02 + i * 0.11, 0.23, 0.95); for (let i = 0; i < 3; i++) cord(h, i + 1, (i - 1) * 0.06, 0.33, 0.24 - i * 0.12, 0.8);
  const tail = r.bone('tail', 'rump', 0, 0.36, 0.33);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.085, e = [a * 1.9, -0.72 - (i % 3) * 0.09, 0.3 + (i % 2) * 0.07]; tail.tube([[a * 0.3, 0, 0], [a * 0.8, 0.09, 0.2], [a * 1.5, -0.25, 0.36], e], 0.024, cords[i], { rough: 0.45 }, 5, 4); tail.box(0.05, 0.085, 0.036, 0, '#dfe8f2', e[0], e[1] - 0.03, e[2], { rough: 0.2 }); }
  // Подарочная лента с бантом.
  for (const s of [-1, 1]) mid.box(0.016, 1.09, 0.17, 0, RED, s * 0.548, 0, RIBBON, { rough: 0.4 }); mid.box(1.11, 0.016, 0.17, 0, RED, 0, 0.535, RIBBON, { rough: 0.4 });
  const bow = r.bone('bow', 'mid', 0, 0.55, RIBBON); bow.ball(0.085, '#ff4457', 0, 0.06, 0, { rough: 0.35, sy: 0.85 }, 8);
  for (const s of [-1, 1]) { bow.add(new THREE.TorusGeometry(0.15, 0.05, 5, 11), RED, s * 0.19, 0.12, 0, { rz: s * 0.45, sy: 0.72, sz: 1.5, rough: 0.35 }); bow.box(0.12, 0.012, 0.3, 0, '#c01a2c', s * 0.11, 0.045, -0.19, { ry: s * 0.4, rx: -0.12, rough: 0.4 }); }
}

class Trojan extends TechMob<Bones> {
  private readonly rear = new Spring(0, 120, 11); private readonly sag = new Spring(0, 190, 9); private readonly nod = new Spring(0, 70, 7);
  private roll = 0; private spin = 0; private open = 0; private jaw = 0.1; private scatter: Scatter | null = null; private snort = 0; private dust = 0;

  constructor(scene: LevelScene) { super(scene, rigGeo('trojan', 2.7, build), { reach: 4.2, block: 7, accent: '#ff2a1c', light: 0.3 }); }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, st = this.stun, g = this.go * (1 - st);
    let rear = 0, neck = 0, head = 0, jaw = 0.08, spin = 0, shake = 0, open = 0.05;
    // Из люка то и дело выглядывают.
    const peek = Math.max(0, Math.sin(t * 0.7 + this.seed * 1.3) - 0.72) * 3.2; open += peek * 0.32;
    if (a === ACT.MOVE) { neck = -0.05; }
    // Замах перед ударом об пол: встаёт на дыбы.
    if (a === ACT.WINDUP) { const w = clamp01(T / 0.5); rear = 0.42 * ease.out(w); neck = 0.3 * w; head = -0.35 * w; jaw = 0.6 * w; shake = w * 0.6; }
    // Перед рывком: вскинулся, потом упёрся и буксует с искрами, пригнув башку.
    if (a === ACT.SPECIAL) { const w = clamp01(T / 0.2), low = clamp01((T - 0.42) / 0.22); rear = (0.24 * w) * (1 - low) - 0.03 * low; neck = 0.25 * w - 0.62 * low; head = -0.3 * w + 0.55 * low; jaw = 0.5 * w; spin = 8 * w + 16 * low; shake = 0.4 * w + 0.7 * low; }
    if (a === ACT.ATTACK) { rear = -0.045; neck = -0.4; head = 0.26; jaw = 0.5 + Math.sin(t * 21) * 0.12; spin = Math.max(0, 22 * (1 - T * 2)); shake = 1; }
    if (a === ACT.RECOVER) { neck = -0.22; head = -0.08; jaw = 0.3 + Math.sin(t * 8) * 0.14; open = 0.3; }
    if (st > 0.01) { neck += (-0.62 - neck) * st; head += (0.1 - head) * st; jaw += (0.5 - jaw) * st; open += (1.5 - open) * st; }
    if (this.laugh > 0.05) { neck += 0.22 * this.laugh; head -= 0.25 * this.laugh; jaw = Math.max(jaw, (0.55 + Math.sin(t * 22) * 0.45) * this.laugh); }
    if (this.hurtAgo < 0.3) jaw = Math.max(jaw, 0.4);
    const r = this.rear.update(rear, dt), sag = this.sag.update(0, dt), nod = this.nod.update(0, dt);
    this.jaw = damp(this.jaw, jaw, 16, dt); this.open = damp(this.open, open, 9, dt);

    // Колёса: катятся ровно по пройденному, на месте буксуют.
    this.roll += (f.speed * (this.vz < -0.3 ? -1 : 1) * dt) / R + spin * dt; this.spin = damp(this.spin, Math.max(Math.abs(spin), a === ACT.ATTACK ? 9 : 0), 9, dt);
    for (const n of WHEELS) { b[n].rotation.x = -this.roll; b[n].rotation.z = Math.sin(this.roll * 0.5 + b[n].position.x * 3 + b[n].position.z) * (0.05 + st * 0.16); }
    const s = this.rise, rattle = Math.sin(this.way * 11) * 0.012 * g + Math.sin(t * 57) * 0.007 * shake, rock = Math.sin(this.way * 5.5) * 0.028 * g;
    b.all.scale.set(s, s * (1 + sag * 0.05), s);
    // Дыбится вокруг задней оси.
    const zp = AXLE[1], c = Math.cos(r), sn = Math.sin(r);
    b.all.rotation.set(r + this.tiltX.x * 0.12, 0, rock * 0.5 + this.tiltZ.x * 0.12); b.all.position.set(Math.sin(t * 63) * 0.008 * shake, R - (R * c - zp * sn), zp - (R * sn + zp * c));
    b.mid.position.y += rattle + sag * 0.035 + Math.sin(t * 1.9 + this.seed) * 0.008 - st * 0.04; b.mid.rotation.set(0, 0, rock + this.tiltZ.x * 0.1 + Math.sin(t * 2.4) * 0.05 * st);
    b.chest.rotation.set(Math.sin(t * 1.9) * 0.012 + neck * 0.05, 0, -rock * 0.6); b.rump.rotation.set(0, 0, -rock * 0.9);
    const l = this.look(f, 2.2, 0.5), gaze = 1 - st;
    b.neck1.rotation.set(-0.42 + neck * 0.75 + nod * 0.05 + Math.sin(this.way * 5.5 + 0.6) * 0.045 * g + this.tiltX.x * 0.12, l.yaw * 0.35 * gaze + Math.sin(t * 1.7) * 0.25 * st, 0);
    b.neck2.rotation.set(-0.16 + neck * 0.55 + nod * 0.07 + Math.sin(this.way * 5.5 + 1.2) * 0.05 * g, l.yaw * 0.25 * gaze, Math.sin(t * 1.9 + 0.5) * 0.18 * st);
    b.head.rotation.set(0.42 + head - neck * 0.35 + nod * 0.1 + l.pitch * 0.35 * gaze + Math.sin(t * 1.4 + this.seed) * 0.03, l.yaw * 0.4 * gaze, Math.sin(t * 2.2) * 0.2 * st + this.tiltZ.x * 0.2);
    b.jaw.rotation.x = -this.jaw * 0.75;
    const flick = Math.max(0, Math.sin(t * 1.3 + this.seed) - 0.9) * 6 * Math.sin(t * 40);
    b.earL.rotation.set(0.2 - neck * 0.4 + this.stun * 0.7, 0, 0.18 + flick * 0.3); b.earR.rotation.set(0.2 - neck * 0.4 + this.stun * 0.7, 0, -0.18 - flick * 0.2);
    b.hatch.rotation.z = -this.open * (1.5 / 1.55) + Math.sin(t * 27) * 0.05 * Math.min(1, peek) - Math.abs(rattle) * 3;
    b.guts.position.set(b.guts.position.x + Math.min(0.03, this.open * 0.05), b.guts.position.y + Math.sin(t * 3.1) * 0.015, b.guts.position.z + Math.sin(t * 2.3) * 0.02); b.guts.scale.set(1, Math.sin(t * 2.7) > 0.96 ? 0.12 : 1, 1);
    b.tail.rotation.set(-0.12 - Math.min(0.9, Math.abs(this.vz) * 0.1) + Math.sin(t * 1.6) * 0.05, 0, Math.sin(t * 2.6 + this.seed) * 0.16 + rock * 3);
    b.bow.rotation.set(Math.sin(this.way * 11) * 0.05 * g - r * 0.5, 0, 0); b.bow.scale.y = 1 + sag * 0.12;
    LEGS.forEach((n, i) => { b[n].rotation.set(0, 0, (i % 2 ? 1 : -1) * -0.05 * st); });

    // Искры и пыль из-под колёс, пар из ноздрей перед разгоном.
    if (this.spin > 6 && (a === ACT.SPECIAL || a === ACT.ATTACK)) for (const n of WHEELS) if (Math.random() < dt * 30) this.scene.fx.trail('chunk', this.where(b[n], 0, 0, 0).setY(this.root.position.y + 0.06), 0.09);
    if (a === ACT.MOVE && g > 0.6 && Math.random() < dt * 5) this.scene.fx.trail('chunk', this.where(b.wBL).setY(this.root.position.y + 0.05), 0.04);
    if (a === ACT.WINDUP || a === ACT.SPECIAL) { this.snort -= dt; if (this.snort < 0) { this.snort = 0.12; this.puff(b.jaw, 1); } } else this.snort = 0;
    if (st > 0.4 && Math.random() < dt * 8) this.puff(b.head, 1);
    // Приземлился после появления.
    if (this.born < 0.5) this.dust = 1; else if (this.dust) { this.dust = 0; this.sag.kick(-7); for (const n of WHEELS) this.puff(b[n], 3); }
  }

  private puff(o: THREE.Object3D, n: number): void { for (let i = 0; i < n; i++) this.scene.fx.trail('chunk', this.where(o, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, -0.2), 0.05); }
  protected emote(what: string): void {
    if (what !== 'stomp' && what !== 'crash') return;
    // Рухнул передними колёсами в пол или лбом в стену: просел, клюнул носом, люк распахнулся.
    this.sag.kick(-8); this.nod.kick(what === 'crash' ? 9 : -7); this.open = 1.1; this.rear.kick(what === 'crash' ? 2.4 : -2);
    for (const n of WHEELS) this.puff(this.b[n], n === 'wFL' || n === 'wFR' ? 5 : 2);
    if (what === 'crash') this.puff(this.b.head, 6);
  }

  protected drop(ix: number, _iy: number, iz: number): number {
    const b = this.b, floor = this.ground(), sc = this.scatter = new Scatter(this.rig.mesh), v = new THREE.Vector3(), push = new THREE.Vector3(ix, 0, iz).clampLength(0, 8).multiplyScalar(0.22);
    // Каждой детали — своя сторона: разлетается от середины.
    const go = (o: THREE.Bone, x: number, y: number, z: number, spin: number, r: number) => sc.add(o, v.set(x + (Math.random() - 0.5) * 0.8, y + Math.random(), z + (Math.random() - 0.5) * 0.8).add(push), spin, r, floor);
    WHEELS.forEach((n, i) => go(b[n], (i % 2 ? 1 : -1) * 2.6, 2.4, i < 2 ? -1.6 : 1.8, 6, R * 0.9));
    go(b.jaw, 0.6, 3.6, -2.2, 6, 0.06); go(b.earL, -1.3, 4.6, -1, 8, 0.05); go(b.earR, 1.3, 4.8, -1, 8, 0.05); go(b.head, 0.2, 4.6, -1.9, 2.4, 0.2); go(b.neck2, -0.8, 3.4, -1.2, 3, 0.22); go(b.neck1, 0.9, 2.6, -1.4, 2.4, 0.26);
    go(b.tail, 0, 2.8, 2.4, 3, 0.2); go(b.bow, 0.3, 5.6, 0.4, 4, 0.08); go(b.hatch, 3.4, 3, 0, 6, 0.06); go(b.chest, -0.4, 1.8, -1.7, 1.6, 0.46); go(b.rump, 0.3, 1.8, 1.8, 1.6, 0.47);
    LEGS.forEach((n, i) => go(b[n], (i % 2 ? 1 : -1) * 1.8, 1.4, i < 2 ? -0.8 : 1, 5, 0.12)); go(b.mid, 0, 1.4, 0.1, 0.7, 0.5); go(b.deck, 0, 0.4, 0, 0.25, 0.08);
    const p = this.where(b.mid); this.scene.fx.explosion('chunk', [p.x, p.y, p.z], [0, 1, 0]); this.scene.shake([p.x, p.y, p.z], 0.5); this.junk('bolt', b.mid, 10, 5);
    return 2.6;
  }
  protected fall(dt: number, _t: number, k: number): void {
    this.scatter!.step(dt, (p, v) => { if (v > 3.4) this.scene.fx.trail('chunk', P.copy(p).applyMatrix4(this.rig.mesh.matrixWorld), 0.12); });
    this.b.guts.scale.setScalar(k < 0.3 ? 1 : 0.001);
  }
}
const P = new THREE.Vector3();
export const trojan: BuildMob = (scene) => new Trojan(scene);
