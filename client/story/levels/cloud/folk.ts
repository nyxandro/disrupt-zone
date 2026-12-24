/** Облачная мелочь: счёт-скат, который липнет к лицу, и облачный архитектор с нимбом и чертежом. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import { ACT } from '../../../../shared/story/common';
import { TechMob } from '../../mobs/tech/base';
import { GLOW, METAL, blob, type Opt } from '../../mobs/tech/forge';
import { rigGeo, type RigGeo } from '../../mobs/tech/rig';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { clamp01, damp, ease } from '../../../gfx/kit';

const PAPER = '#fff2e4', SHADE = '#e8cfc4', RED = '#e0453a', INK = '#2a2350', GOLD = '#f2bd5a', NAVY = '#33407e', ROBE = '#f6ece8', SKIN = '#f2c09c', soft: Opt = { rough: 0.92 }, lamp = (k: number): Opt => ({ glow: GLOW.accent + k });
const smooth = (a: number, b: number, v: number) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ───────────────────────── Счёт-скат ─────────────────────────
type IB = 'root' | 'body' | 'wingL' | 'tipL' | 'wingR' | 'tipR' | 'tail' | 'tape' | 'end' | 'jaw' | 'eyeL' | 'eyeR';
/** Лист бумаги с изгибом: строка за строкой — позиции счёта. */
const sheet = (w: number, d: number, bow: number, seg = 5) => { const g = new THREE.BoxGeometry(w, 0.045, d, seg, 1, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - bow * (p.getX(i) / w * 2) ** 2); g.computeVertexNormals(); return g; };
const invoiceGeo = (): RigGeo => rigGeo('cloud:invoice', 0.7, (r) => {
  r.bone('root', null, 0, 0.26, 0);
  const body = r.bone('body', 'root', 0, 0, 0);
  body.add(sheet(0.56, 1.0, 0.03), PAPER, 0, 0, 0.02, soft); body.add(blob(0.5, 0.2, 0.86, 0.8, 12), SHADE, 0, -0.05, 0.02, soft); body.box(0.5, 0.05, 0.16, 0.01, RED, 0, 0.03, 0.3); for (let i = 0; i < 5; i++) body.box(0.4 - (i % 3) * 0.08, 0.014, 0.026, 0, i === 4 ? RED : INK, -0.02, 0.03, 0.14 - i * 0.075);
  // Печать «ДОЛГ» и рубль, который светится от жадности.
  body.add(new THREE.TorusGeometry(0.1, 0.014, 5, 16).rotateX(Math.PI / 2), RED, 0.12, 0.05, -0.2, { rough: 0.6 }); body.box(0.022, 0.02, 0.13, 0, RED, 0.1, 0.05, -0.2, lamp(1.6)); body.box(0.08, 0.02, 0.022, 0, RED, 0.12, 0.05, -0.2, lamp(1.6));
  for (const s of [-1, 1] as const) {
    const w = r.bone(s < 0 ? 'wingL' : 'wingR', 'body', s * 0.27, 0, 0); w.add(sheet(0.42, 0.84, 0.02), PAPER, s * 0.2, 0, 0.0, soft); for (let i = 0; i < 4; i++) w.box(0.26, 0.012, 0.022, 0, INK, s * 0.2, 0.03, 0.2 - i * 0.11); w.box(0.42, 0.03, 0.05, 0, GOLD, s * 0.2, 0.01, -0.42);
    const t = r.bone(s < 0 ? 'tipL' : 'tipR', s < 0 ? 'wingL' : 'wingR', s * 0.4, 0, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.02, -0.42, s * 0.36, 0.02, 0.1, 0, 0.02, 0.4, 0, -0.02, -0.42, s * 0.36, -0.02, 0.1, 0, -0.02, 0.4], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.setIndex(s > 0 ? [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4] : [0, 1, 2, 3, 5, 4, 0, 4, 1, 0, 3, 4, 1, 5, 2, 1, 4, 5]); const f = g.toNonIndexed(); f.computeVertexNormals(); t.add(f, SHADE, 0, 0, 0, soft); t.box(0.05, 0.05, 0.1, 0.01, RED, s * 0.32, 0, 0.1);
    const e = r.bone(s < 0 ? 'eyeL' : 'eyeR', 'body', s * 0.13, 0.1, -0.4); e.ball(0.085, '#ffffff', 0, 0, 0, { rough: 0.25 }, 10); e.ball(0.045, INK, 0, 0.0, -0.062, { rough: 0.3 }, 8); e.ball(0.02, '#ff5a3a', 0, 0.005, -0.1, lamp(3), 6); e.box(0.18, 0.045, 0.07, 0.01, INK, 0, 0.075, -0.03, { rz: -s * 0.42 });
  }
  const jaw = r.bone('jaw', 'body', 0, -0.05, -0.36); jaw.box(0.36, 0.05, 0.24, 0.015, RED, 0, -0.03, -0.08); for (let i = 0; i < 6; i++) jaw.add(new THREE.ConeGeometry(0.026, 0.09, 4), '#ffffff', -0.14 + i * 0.056, 0.03, -0.18, { rough: 0.4 });
  // Хвост — чековая лента, которой нет конца.
  const tail = r.bone('tail', 'body', 0, 0, 0.5); tail.box(0.2, 0.024, 0.44, 0, PAPER, 0, 0, 0.2, soft); const tape = r.bone('tape', 'tail', 0, 0, 0.42), end = r.bone('end', 'tape', 0, 0, 0.42); tape.box(0.18, 0.022, 0.44, 0, PAPER, 0, 0, 0.2, soft); end.box(0.16, 0.02, 0.4, 0, PAPER, 0, 0, 0.18, soft); for (const f of [tail, tape, end]) for (let i = 0; i < 4; i++) f.box(0.1, 0.008, 0.018, 0, i % 3 ? INK : RED, 0, 0.016, 0.05 + i * 0.09); end.box(0.16, 0.05, 0.05, 0, RED, 0, 0, 0.38);
});
class InvoiceView extends TechMob<IB> {
  private flap = 0; private stick = 0; private spinX = 0; private vy2 = 0;
  constructor(s: LevelScene) { super(s, invoiceGeo(), { reach: 2, block: 15, accent: '#ff5a3a', light: 1.2 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at } = this, dive = act === ACT.ATTACK ? 1 : 0, curl = act === ACT.WINDUP ? smooth(0, 0.5, at) : 0, q = t + this.seed * 1.7; this.stick = damp(this.stick, f.p[0] > 0.5 ? 1 : 0, 14, dt); const k = this.stick;
    this.flap += dt * (dive ? 3 : 7 + Math.max(0, this.vy) * 2) * (1 - k * 0.4); const w = Math.sin(this.flap), v = Math.sin(this.flap - 0.9), l = this.look(f, 0.3, 0.8);
    b.root.position.y += Math.sin(q * 2.1) * 0.05 * (1 - k); b.root.scale.setScalar(this.rise); b.root.rotation.set(this.tiltX.x * 0.2 - 0.05 - Math.min(0.5, this.vz * 0.04) * (1 - k) - dive * 0.35 + curl * 0.7 - k * 1.2, k * Math.PI, -this.vx * 0.05 + this.tiltZ.x * 0.25 + Math.sin(q * 1.3) * 0.08 * (1 - k) + k * Math.sin(t * 17) * 0.05);
    // Пикирует самолётиком: крылья сложены вверх; прилип — обнимает ими голову.
    const lift = 0.1 + w * 0.5; for (const [a, c, s] of [['wingL', 'tipL', -1], ['wingR', 'tipR', 1]] as const) { b[a].rotation.z = s * ((lift * (1 - dive) * (1 - curl) + dive * 1.05 + curl * (0.9 + Math.sin(t * 40) * 0.06)) * (1 - k) - k * (0.95 + Math.sin(t * 9) * 0.1)); b[c].rotation.z = s * ((v * 0.5 * (1 - dive) + dive * 0.2) * (1 - k) - k * 0.9); b[a].rotation.y = -s * dive * 0.3; }
    b.tail.rotation.set(-0.1 + Math.sin(this.flap - 1.4) * 0.3 + k * 0.5, Math.sin(q * 3) * 0.2, 0); b.tape.rotation.set(Math.sin(this.flap - 2.2) * 0.35, Math.sin(q * 3 - 0.8) * 0.3, 0); b.end.rotation.set(Math.sin(this.flap - 3) * 0.4, Math.sin(q * 3 - 1.6) * 0.4, 0);
    b.jaw.rotation.x = 0.1 + curl * 0.5 + dive * 0.7 + k * (0.45 + 0.35 * Math.sin(t * 16)) + this.laugh * Math.abs(Math.sin(t * 14)) * 0.6; for (const e of ['eyeL', 'eyeR'] as const) { b[e].rotation.set(-l.pitch * 0.5, l.yaw * 0.6, 0); b[e].scale.setScalar(1 + curl * 0.3 + k * 0.25); }
    if (this.stun > 0.3) { b.root.rotation.z += Math.sin(t * 9) * 0.5; if (Math.random() > 0.93) this.fizz(b.body, 0.3, 20, 0.05); }
  }
  protected override emote(what: string): void { const at: V3 = [this.root.position.x, this.root.position.y + 0.3, this.root.position.z], { audio } = this.scene; if (what === 'windup') audio.play('dry', { at, vol: 0.8, pitch: 1.8 }); else if (what === 'latch') { audio.play('splat', { at, vol: 0.9, pitch: 1.5 }); this.junk('paper', this.b.body, 3, 2); } else if (what === 'bite') { audio.play('coin', { at, vol: 0.7, pitch: 1.5 }); this.b.jaw.rotation.x = 0; } }
  protected drop(ix: number, iy: number): number { this.spinX = 5 + Math.random() * 5; this.vy2 = 2 + iy * 0.1; this.junk('paper', this.b.body, 6, 3); void ix; return 1.1; }
  /** Комкается и падает бумажным шариком. */
  protected fall(dt: number, t: number, k: number): void { const { b } = this, m = ease.out(clamp01(k * 2.2)); this.rig.reset(); this.vy2 -= 9 * dt; b.root.position.y += -4.5 * k * k + k * 1.2; b.root.rotation.set(t * this.spinX, 0.4, t * this.spinX * 0.7); for (const [a, c, s] of [['wingL', 'tipL', -1], ['wingR', 'tipR', 1]] as const) { b[a].rotation.set(0.4 * m, 0, s * 2.3 * m); b[c].rotation.z = s * 2.2 * m; } b.tail.rotation.x = 1.6 * m; b.tape.rotation.x = 1.7 * m; b.end.rotation.x = 1.7 * m; b.root.scale.setScalar(1 - 0.35 * m); }
}

// ───────────────────────── Облачный архитектор ─────────────────────────
type AB = 'root' | 'body' | 'skirt' | 'hem' | 'head' | 'halo' | 'wingL' | 'featL' | 'wingR' | 'featR' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'plan' | 'pencil';
const plume = (len: number, w: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, len * 0.3, w * 0.55, len * 0.85); s.quadraticCurveTo(w * 0.2, len * 1.05, 0, len); s.quadraticCurveTo(-w * 0.7, len * 0.7, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 4 }); };
const architectGeo = (): RigGeo => rigGeo('cloud:architect', 2.2, (r) => {
  r.bone('root', null, 0, 0.25, 0);
  const body = r.bone('body', 'root', 0, 0.86, 0);
  body.add(new THREE.LatheGeometry([[0.24, -0.1], [0.3, 0.1], [0.34, 0.34], [0.28, 0.54], [0.14, 0.62], [0, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 18), ROBE, 0, 0, 0, { ...soft, sz: 0.8 }); body.add(new THREE.TorusGeometry(0.27, 0.035, 6, 20).rotateX(Math.PI / 2), GOLD, 0, 0.0, 0, { ...METAL, sz: 0.8 }); body.box(0.16, 0.44, 0.03, 0.01, NAVY, 0, 0.3, -0.26, { rx: -0.06 }); body.box(0.2, 0.1, 0.05, 0.02, NAVY, 0, 0.54, -0.18);
  body.box(0.22, 0.28, 0.025, 0.01, '#ffffff', 0.18, 0.2, -0.25, { ry: -0.35, rz: 0.06 }); body.box(0.16, 0.05, 0.01, 0, RED, 0.18, 0.29, -0.266, { ry: -0.35 }); for (let i = 0; i < 3; i++) body.box(0.14 - i * 0.03, 0.016, 0.01, 0, INK, 0.18, 0.2 - i * 0.045, -0.266, { ry: -0.35 });
  const skirt = r.bone('skirt', 'body', 0, -0.06, 0); skirt.add(new THREE.LatheGeometry([[0.36, -0.56], [0.3, -0.3], [0.24, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), ROBE, 0, 0, 0, { ...soft, sz: 0.85 }); for (let i = 0; i < 9; i++) { const a = i * 0.698; skirt.tube([[Math.cos(a) * 0.24, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.31, -0.3, Math.sin(a) * 0.26], [Math.cos(a) * 0.37, -0.56, Math.sin(a) * 0.31]], 0.03, SHADE, soft, 5, 5); } const hem = r.bone('hem', 'skirt', 0, -0.5, 0); hem.add(new THREE.LatheGeometry([[0.02, -0.5], [0.2, -0.34], [0.34, -0.12], [0.36, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#ffe2d6', 0, 0, 0, { ...soft, sz: 0.85 }); hem.add(blob(0.5, 0.26, 0.44, 0.9, 12), '#fff4ee', 0, -0.4, 0, soft); hem.add(blob(0.3, 0.2, 0.3, 0.9, 10), '#ffe4da', 0.2, -0.46, 0.05, soft); hem.add(blob(0.28, 0.18, 0.3, 0.9, 10), '#ffffff', -0.2, -0.44, -0.04, soft);
  const head = r.bone('head', 'body', 0, 0.8, 0); head.add(blob(0.44, 0.5, 0.44, 0.92, 16), SKIN, 0, 0, 0, { rough: 0.6 }); head.add(blob(0.4, 0.3, 0.42, 0.9, 12), '#5a3f3a', 0, 0.15, 0.06, soft); head.ball(0.11, '#5a3f3a', 0, 0.32, 0.1, soft, 9); head.add(blob(0.3, 0.2, 0.14, 0.9, 10), '#5a3f3a', 0, -0.17, -0.16, soft); head.box(0.12, 0.03, 0.03, 0.01, '#c2554a', 0, -0.13, -0.235); head.add(blob(0.09, 0.09, 0.11, 0.9, 8), '#e8a884', 0, -0.03, -0.24, { rough: 0.6 });
  for (const s of [-1, 1]) { head.add(new THREE.TorusGeometry(0.085, 0.016, 6, 16), GOLD, s * 0.1, 0.05, -0.23, METAL); head.ball(0.065, '#dff6ff', s * 0.1, 0.05, -0.21, { rough: 0.1 }, 10); head.ball(0.03, INK, s * 0.1, 0.045, -0.268, { rough: 0.3 }, 7); head.box(0.15, 0.035, 0.05, 0.01, '#4a322e', s * 0.11, 0.16, -0.21, { rz: -s * 0.3 }); } head.box(0.05, 0.016, 0.016, 0, GOLD, 0, 0.055, -0.24, METAL);
  const h = r.bone('halo', 'head', 0, 0.42, 0.04); h.add(new THREE.TorusGeometry(0.24, 0.028, 7, 26).rotateX(Math.PI / 2 - 0.2), GOLD, 0, 0, 0, lamp(2.4));
  for (const s of [-1, 1] as const) {
    const w = r.bone(s < 0 ? 'wingL' : 'wingR', 'body', s * 0.14, 0.4, 0.2); for (let i = 0; i < 5; i++) w.add(plume(0.52 + i * 0.09, 0.13), i % 2 ? '#ffffff' : '#ffe8de', s * (0.1 + i * 0.1), 0.06 + i * 0.03, i * 0.012, { ...soft, rz: s * (-2.5 + i * 0.16), sx: s }); w.add(blob(0.62, 0.2, 0.12, 0.9, 10), '#ffffff', s * 0.3, 0.1, 0, { ...soft, rz: s * 0.3 });
    const f = r.bone(s < 0 ? 'featL' : 'featR', s < 0 ? 'wingL' : 'wingR', s * 0.54, 0.2, 0.02); for (let i = 0; i < 6; i++) f.add(plume(0.92 - i * 0.07, 0.14), i % 2 ? '#ffe8de' : '#ffffff', s * i * 0.075, 0.02 + i * 0.03, i * 0.012, { ...soft, rz: s * (-2.35 + i * 0.27), sx: s }); f.add(blob(0.5, 0.16, 0.1, 0.9, 10), '#ffffff', s * 0.2, 0.08, 0, { ...soft, rz: s * 0.2 });
    const a = r.bone(s < 0 ? 'armL' : 'armR', 'body', s * 0.3, 0.46, -0.02); a.add(blob(0.2, 0.4, 0.2, 0.85, 10), ROBE, 0, -0.16, 0, soft); const q = r.bone(s < 0 ? 'foreL' : 'foreR', s < 0 ? 'armL' : 'armR', 0, -0.32, 0); q.add(new THREE.CylinderGeometry(0.075, 0.13, 0.3, 12), ROBE, 0, -0.12, 0, soft); q.add(new THREE.TorusGeometry(0.125, 0.02, 5, 14).rotateX(Math.PI / 2), GOLD, 0, -0.26, 0, METAL); q.add(blob(0.12, 0.15, 0.12, 0.9, 8), SKIN, 0, -0.34, 0, { rough: 0.6 });
  }
  const plan = r.bone('plan', 'foreL', 0, -0.36, -0.04); plan.box(0.86, 0.6, 0.02, 0, '#2f6fd0', 0.1, 0, 0, { rough: 0.8 }); plan.add(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 10), '#5a94ea', -0.33, 0, 0); plan.add(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 10), '#5a94ea', 0.53, 0, 0); for (const [x, y, w, d] of [[-0.12, 0.14, 0.16, 0.12], [0.2, 0.14, 0.2, 0.12], [0.04, -0.12, 0.22, 0.14], [0.36, -0.1, 0.12, 0.12]] as const) for (const e of [[0, d / 2, w, 0.012], [0, -d / 2, w, 0.012], [w / 2, 0, 0.012, d], [-w / 2, 0, 0.012, d]] as const) for (const z of [-0.013, 0.013]) plan.box(e[2], e[3], 0.006, 0, '#d8f0ff', x + e[0], y + e[1], z, { glow: 0.8 }); for (const z of [-0.013, 0.013]) { plan.box(0.14, 0.01, 0.006, 0, '#d8f0ff', 0.03, 0.14, z, { glow: 0.8 }); plan.box(0.01, 0.14, 0.006, 0, '#d8f0ff', 0.1, 0.02, z, { glow: 0.8 }); }
  const pencil = r.bone('pencil', 'foreR', 0, -0.36, 0); pencil.rod(0.035, 0.6, '#ffb83a', 0, 0, -0.12, { rough: 0.5 }, 6); pencil.add(new THREE.ConeGeometry(0.036, 0.12, 6).rotateX(-Math.PI / 2), '#f4d8b0', 0, 0, -0.48); pencil.ball(0.03, '#7fe9ff', 0, 0, -0.55, lamp(4), 6); pencil.rod(0.038, 0.08, '#ff8f9a', 0, 0, 0.2);
});
class ArchitectView extends TechMob<AB> {
  private flap = 0; private spin = 0;
  constructor(s: LevelScene) { super(s, architectGeo(), { reach: 3, block: 12, accent: '#ffd27a', light: 0.7 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at } = this, q = t + this.seed * 1.9, w1 = act === ACT.WINDUP ? smooth(0, 0.3, at) * (1 - smooth(1.5, 1.8, at)) : 0, fan = act === ACT.SPECIAL ? smooth(0, 0.5, at) : 0, cast = act === ACT.SPECIAL ? smooth(0.55, 0.68, at) : 0, l = this.look(f, 1.9, 0.7);
    this.flap += dt * (2.6 + Math.max(0, this.vy) * 1.6 + this.go * 1.2); const w = Math.sin(this.flap);
    b.root.position.y += Math.sin(q * 1.5) * 0.09 - w * 0.05; b.root.scale.setScalar(this.rise); b.body.rotation.set(-Math.min(0.35, this.vz * 0.07) + this.tiltX.x * 0.12 - 0.1 * w1, 0.1 * w1, -this.vx * 0.05 + this.tiltZ.x * 0.12);
    b.skirt.rotation.x = 0.12 + this.vz * 0.05 + Math.sin(q * 2) * 0.05; b.hem.rotation.x = 0.2 + this.vz * 0.07 + Math.sin(q * 2 - 0.8) * 0.12; b.hem.rotation.z = Math.sin(q * 1.7) * 0.1; b.head.rotation.set(l.pitch * 0.7 + this.tiltX.x * 0.16 + this.laugh * 0.3 * Math.sin(t * 15), l.yaw * 0.8, Math.sin(q) * 0.05); b.halo.position.y += Math.sin(q * 2.2) * 0.02; b.halo.rotation.set(Math.sin(q * 1.6) * 0.12 + this.tiltX.x * 0.3, q, Math.cos(q * 1.4) * 0.1 + this.stun * 0.6);
    for (const [a, c, s] of [['wingL', 'featL', -1], ['wingR', 'featR', 1]] as const) { b[a].rotation.set(0, s * (0.25 - 0.2 * w), s * (0.12 + w * 0.42 - cast * 0.5)); b[c].rotation.set(0, s * 0.1, s * (-0.06 + Math.sin(this.flap - 0.8) * 0.5 - cast * 0.3)); }
    // Левой держит чертёж, правой чертит; на веере рвёт листы и швыряет.
    b.armL.rotation.set(0.42 + 0.22 * w1 + 0.9 * fan - 0.6 * cast, 0, -0.18); b.foreL.rotation.set(0.95 - 0.25 * w1, 0, 0); b.plan.rotation.set(-1.2 - 0.2 * w1, 0.1, 0.1); b.armR.rotation.set(0.5 + 1.1 * w1 + 1.9 * fan - 2.6 * cast, 0, 0.2); b.foreR.rotation.set(0.7 + 0.2 * w1 - 0.4 * fan, Math.sin(t * 21) * 0.35 * w1, 0); b.pencil.rotation.set(0.5 * w1, 0, 0);
    if (this.stun > 0.3) { b.head.rotation.z += Math.sin(t * 6) * 0.25; if (Math.random() > 0.94) this.fizz(b.halo, 0.2, 20, 0.05); }
    void f;
  }
  protected override emote(what: string, p?: V3): void {
    const { audio, fx } = this.scene, at: V3 = [this.root.position.x, this.root.position.y + 1.5, this.root.position.z];
    if (what === 'draw' && p) { audio.play('useTick', { at: p, vol: 0.8, pitch: 1.4 }); const a = this.where(this.b.pencil, 0, 0, -0.55).clone(), q = new THREE.Vector3(); for (let i = 0; i < 9; i++) fx.trail('bolt', q.set(a.x + (p[0] - a.x) * i / 9, a.y + (p[1] + 0.1 - a.y) * i / 9, a.z + (p[2] - a.z) * i / 9), 0.1); }
    else if (what === 'column' && p) { columns(this.scene).drop(p); audio.play('slam', { at: p, vol: 0.8, pitch: 1.3 }); }
    else if (what === 'throw') { audio.play('throw', { at, vol: 0.9 }); this.junk('paper', this.b.plan, 4, 2); } else if (what === 'windup') audio.play('lever', { at, vol: 0.6, pitch: 1.5 });
  }
  protected drop(): number { this.spin = 1; this.junk('paper', this.b.plan, 8, 4); this.junk('token', this.b.halo, 4, 3); return 1.6; }
  /** Нимб гаснет, крылья складываются — и он уходит вниз, как тариф «Стартап». */
  protected fall(dt: number, t: number, k: number): void { const { b } = this, m = ease.out(clamp01(k * 1.6)); this.rig.reset(); this.spin += dt * 3; b.root.position.y -= 2.6 * k * k; b.root.rotation.set(-0.5 * m, this.spin * 1.4, 0.7 * m); for (const [a, c, s] of [['wingL', 'featL', -1], ['wingR', 'featR', 1]] as const) { b[a].rotation.z = s * (1.0 * m); b[c].rotation.z = s * 0.9 * m; } b.armL.rotation.x = 2.4 * m; b.armR.rotation.x = 2.7 * m; b.head.rotation.x = 0.6 * m; b.halo.position.y += 1.6 * m - 1.2 * k * k; b.halo.rotation.set(t * 5, 0, t * 4); b.hem.rotation.x = 0.6 * Math.sin(t * 9); }
}

/** Отказоустойчивые колонны: падают с неба на чертёж, стоят миг и рассыпаются. Одни на всю сцену. */
class Columns {
  private readonly list: { o: THREE.Mesh; t: number; y: number }[] = []; private ticking = false;
  constructor(private readonly s: LevelScene) {
    const pts = [[0.62, 0], [0.62, 0.2], [0.46, 0.3], [0.42, 2.8], [0.5, 2.95], [0.66, 3.05], [0.66, 3.3], [0, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(pts, 16), m = new THREE.MeshStandardMaterial({ color: '#f2e4e0', roughness: 0.4, transparent: true });
    for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(g, m.clone()); o.visible = false; o.castShadow = true; o.frustumCulled = false; s.scene.add(o); this.list.push({ o, t: 9, y: 0 }); }
  }
  drop(p: V3): void { const c = this.list.reduce((a, b) => (b.t > a.t ? b : a)); c.t = 0; c.y = p[1]; c.o.position.set(p[0], p[1], p[2]); c.o.rotation.set(0, Math.random() * 6, (Math.random() - 0.5) * 0.14); c.o.visible = true; this.s.shake(p, 0.3); this.s.physics.debris('glass', [p[0], p[1] + 0.3, p[2]], [0, 4, 0], 4); this.run(); }
  /** Колонны переживают своего архитектора, поэтому тикают сами, пока видны. */
  private run(): void { if (this.ticking) return; this.ticking = true; let was = performance.now(); const step = () => { const now = performance.now(), dt = Math.min(0.05, (now - was) / 1000); was = now; let live = false; for (const c of this.list) { if (!c.o.visible) continue; c.t += dt; const k = clamp01(c.t / 0.07), out = clamp01((c.t - 0.9) / 0.6); c.o.position.y = c.y + (1 - k) * 7 - out * out * 3.4; (c.o.material as THREE.MeshStandardMaterial).opacity = 1 - out; if (out >= 1) c.o.visible = false; else live = true; } if (live) requestAnimationFrame(step); else this.ticking = false; }; requestAnimationFrame(step); }
}
const made = new WeakMap<THREE.Scene, Columns>();
function columns(s: LevelScene): Columns { let c = made.get(s.scene); if (!c) made.set(s.scene, (c = new Columns(s))); return c; }

export const FOLK: Record<string, BuildMob> = { 'cloud:invoice': (s) => new InvoiceView(s), 'cloud:architect': (s) => new ArchitectView(s) };
