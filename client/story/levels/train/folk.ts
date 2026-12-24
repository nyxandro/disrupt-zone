/** Свои обитатели поезда: снеговик «Код-фриз» и автомат-контролёр. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { TechMob } from '../../mobs/tech/base';
import { GLOW, METAL, blob, type Opt } from '../../mobs/tech/forge';
import { rigGeo, type RigGeo } from '../../mobs/tech/rig';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { clamp01, damp, ease } from '../../../gfx/kit';

const SNOW = '#eef4ff', SHADE = '#b9ccf4', COAL = '#232747', soft: Opt = { rough: 0.95 };
const lamp = (k: number): Opt => ({ glow: GLOW.accent + k });
const smooth = (a: number, b: number, v: number) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ───────────────────────── Код-фриз ─────────────────────────
type FB = 'root' | 'low' | 'mid' | 'head' | 'pail' | 'armL' | 'armR' | 'ball' | 'scarf';
const freezeGeo = (): RigGeo => rigGeo('train:freeze', 1.95, (r) => {
  r.bone('root', null, 0, 0, 0);
  const low = r.bone('low', 'root', 0, 0.44, 0);
  low.add(blob(1.08, 0.94, 1.04, 0.86, 18), SNOW, 0, 0, 0, soft); for (let i = 0; i < 7; i++) { const a = i * 0.9; low.add(blob(0.34, 0.22, 0.3, 0.9, 8), SHADE, Math.cos(a) * 0.46, -0.32, Math.sin(a) * 0.44, soft); }
  // Вмёрзшие обрывки прода: клавиши, кабель, стикер.
  low.box(0.13, 0.13, 0.07, 0.02, '#ff5a4a', -0.3, 0.12, -0.4, { ry: 0.6, rx: 0.2 }); low.box(0.13, 0.13, 0.07, 0.02, '#f1f4ff', 0.32, -0.05, -0.38, { ry: -0.7 }); low.tube([[0.46, 0.2, -0.1], [0.62, 0.02, 0.05], [0.5, -0.2, 0.2], [0.3, -0.3, 0.42]], 0.03, '#35d6ff', undefined, 10); low.box(0.2, 0.2, 0.02, 0, '#ffe45c', 0.02, 0.06, -0.53, { rx: 0.1, rz: 0.2 });
  const mid = r.bone('mid', 'low', 0, 0.62, 0);
  mid.add(blob(0.8, 0.68, 0.76, 0.86, 16), SNOW, 0, 0, 0, soft); for (let i = 0; i < 3; i++) mid.ball(0.05, COAL, 0, 0.16 - i * 0.15, -0.36 - (i === 1 ? 0.025 : 0), { rough: 0.4 }, 8);
  mid.box(0.34, 0.2, 0.05, 0.02, '#1c2147', -0.18, 0.02, -0.36, { ry: 0.42 }); mid.box(0.28, 0.05, 0.02, 0, '#ff3b47', -0.185, 0.05, -0.393, { ry: 0.42, glow: 2.2 }); mid.box(0.2, 0.03, 0.02, 0, '#ffffff', -0.185, -0.02, -0.393, { ry: 0.42, glow: 1.4 });
  const scarf = r.bone('scarf', 'mid', 0, 0.3, 0); scarf.add(new THREE.TorusGeometry(0.29, 0.085, 8, 20).rotateX(Math.PI / 2), '#e2384a', 0, 0, 0, soft); scarf.box(0.17, 0.46, 0.07, 0.02, '#e2384a', 0.24, -0.2, -0.24, { rz: 0.18, ...soft }); for (let i = 0; i < 3; i++) scarf.box(0.18, 0.06, 0.075, 0, '#fff3df', 0.215 + i * 0.022, -0.08 - i * 0.12, -0.241, { rz: 0.18 });
  const head = r.bone('head', 'mid', 0, 0.55, 0);
  head.add(blob(0.62, 0.56, 0.6, 0.9, 16), SNOW, 0, 0, 0, soft); head.add(new THREE.ConeGeometry(0.07, 0.44, 9).rotateX(-Math.PI / 2), '#ff8a2a', 0, -0.01, -0.46, { rough: 0.6 });
  for (const s of [-1, 1]) { head.ball(0.085, COAL, s * 0.13, 0.1, -0.25, { rough: 0.3 }, 10); head.ball(0.05, '#ffffff', s * 0.13, 0.1, -0.315, lamp(3), 8); head.box(0.17, 0.05, 0.06, 0.01, COAL, s * 0.14, 0.21, -0.27, { rz: -s * 0.36 }); } for (let i = 0; i < 6; i++) head.ball(0.032, COAL, -0.15 + i * 0.06, -0.16 - Math.sin((i / 5) * Math.PI) * -0.045 - 0.02, -0.265 + Math.abs(i - 2.5) * 0.012, { rough: 0.3 }, 6);
  const pail = r.bone('pail', 'head', 0, 0.24, 0.03); pail.add(new THREE.CylinderGeometry(0.2, 0.31, 0.34, 18, 1), '#5a6bb0', 0, 0.14, 0, METAL); pail.add(new THREE.TorusGeometry(0.31, 0.03, 6, 20).rotateX(Math.PI / 2), '#a9b6e6', 0, -0.03, 0, METAL); pail.box(0.3, 0.12, 0.02, 0, '#1c2147', 0, 0.12, -0.262, { rx: -0.3 }); pail.box(0.24, 0.05, 0.02, 0, '#7fdcff', 0, 0.12, -0.274, { rx: -0.3, glow: 2.4 }); pail.tube([[-0.22, 0.3, 0], [-0.2, 0.46, 0], [0.2, 0.46, 0], [0.22, 0.3, 0]], 0.018, '#dbe4ff', METAL, 10);
  for (const s of [-1, 1] as const) { const a = r.bone(s < 0 ? 'armL' : 'armR', 'mid', s * 0.34, 0.12, 0); a.tube([[0, 0, 0], [s * 0.2, 0.05, -0.08], [s * 0.42, 0.02, -0.2], [s * 0.52, 0.06, -0.34]], 0.035, '#6d4030', soft, 8, 6); for (const [x, y] of [[0.07, 0.09], [-0.06, 0.1], [0.02, 0.14]]) a.tube([[s * 0.52, 0.06, -0.34], [s * 0.52 + x, 0.06 + y * 0.6, -0.42], [s * 0.52 + x * 1.5, 0.06 + y, -0.46]], 0.02, '#6d4030', soft, 4, 5); a.add(blob(0.2, 0.16, 0.2, 0.9, 8), '#35d6ff', s * 0.46, 0.04, -0.26, soft); }
  const ball = r.bone('ball', 'armR', 0.55, 0.2, -0.46); ball.add(blob(0.36, 0.34, 0.36, 0.92, 12), '#dcecff', 0, 0, 0, { rough: 0.8, glow: 0.3 }); for (let i = 0; i < 5; i++) ball.add(new THREE.OctahedronGeometry(0.06), '#7fdcff', Math.cos(i * 1.3) * 0.16, Math.sin(i * 2.1) * 0.13, Math.sin(i * 1.3) * 0.16, { glow: 1.6 });
});
class FreezeView extends TechMob<FB> {
  private melt = 0;
  constructor(s: LevelScene) { super(s, freezeGeo(), { reach: 2.4, block: 13, accent: '#7fdcff', light: 1 }); }
  protected pose(_dt: number, t: number, f: MobFrame): void {
    const { b, act, at } = this, w = this.way * 2.6, q = t + this.seed * 1.3, go = this.go, up = this.rise;
    b.low.position.y += Math.abs(Math.sin(w)) * 0.09 * go; b.low.rotation.z = Math.sin(w) * 0.12 * go; b.low.scale.set(1 + 0.05 * Math.cos(w * 2) * go, 1 - 0.07 * Math.cos(w * 2) * go, 1 + 0.05 * Math.cos(w * 2) * go);
    b.mid.rotation.z = -Math.sin(w - 0.6) * 0.1 * go + Math.sin(q * 1.4) * 0.03; b.mid.rotation.x = -0.05 - 0.1 * go; const l = this.look(f, 1.6, 0.7); b.head.rotation.set(l.pitch * 0.7, l.yaw, Math.sin(q * 1.1) * 0.06 + this.stun * Math.sin(t * 7) * 0.2); b.scarf.rotation.y = Math.sin(q * 5) * 0.06; b.pail.rotation.z = Math.sin(w + 1) * 0.1 * go + 0.12;
    b.armL.rotation.set(Math.sin(w) * 0.5 * go, 0, 0.25 + Math.sin(q * 2) * 0.06); b.armR.rotation.set(-Math.sin(w) * 0.5 * go, 0, -0.25); let ball = 0;
    if (act === ACT.WINDUP) { const k = smooth(0, 0.5, at); ball = k; b.armR.rotation.set(0.6 + 1.5 * k, 0, -0.5 * k); b.mid.rotation.y = -0.6 * k; b.mid.rotation.x += 0.24 * k; }
    if (act === ACT.ATTACK) { const u = (at % 0.334) / 0.334, k = smooth(0, 0.3, u); ball = at < 0.66 && u > 0.62 ? (u - 0.62) / 0.38 : 0; b.armR.rotation.set(2.1 - 3 * k + 2.2 * smooth(0.55, 1, u), 0, -0.3); b.mid.rotation.y = -0.6 + 1.1 * k - 0.7 * smooth(0.55, 1, u); b.mid.rotation.x -= 0.3 * k * (1 - smooth(0.4, 0.8, u)); }
    if (act === ACT.SPECIAL) { const k = smooth(0, 0.65, at), hit = smooth(0.75, 0.85, at); b.low.scale.set(1 + 0.24 * k - 0.3 * hit, 1 - 0.32 * k + 0.4 * hit, 1 + 0.24 * k - 0.3 * hit); b.low.position.y -= 0.12 * k * (1 - hit); b.armL.rotation.set(0, 0, 1.5 * k); b.armR.rotation.set(0, 0, -1.5 * k); b.head.rotation.x = 0.4 * k; b.root.position.x = Math.sin(t * 60) * 0.02 * k; if (hit > 0 && hit < 1) this.junk('key', b.low, 1, 3); }
    b.ball.scale.setScalar(Math.max(0.001, ball)); if (this.laugh > 0.01) { b.mid.position.y += Math.abs(Math.sin(t * 16)) * 0.05 * this.laugh; b.head.rotation.x += 0.4 * this.laugh; }
    b.root.scale.setScalar(Math.max(0.01, up)); b.mid.rotation.x += this.tiltX.x * 0.12; b.head.rotation.x += this.tiltX.x * 0.2; b.mid.rotation.z += this.tiltZ.x * 0.14; b.pail.position.y += Math.max(0, this.tiltX.v * 0.004);
    if (this.stun > 0.3 && Math.random() > 0.9) this.fizz(b.head, 0.3, 20, 0.05);
  }
  protected drop(): number { this.melt = 0; this.junk('bolt', this.b.head, 3); this.scene.audio.play('splat', { at: [this.root.position.x, this.root.position.y + 1, this.root.position.z], vol: 0.8, pitch: 0.8 }); return 1.5; }
  /** Оседает лужей, ведро звенит по полу. */
  protected fall(dt: number, t: number, k: number): void {
    this.melt += dt; const m = ease.out(clamp01(k * 1.5)), { b } = this, g = this.ground(); this.rig.reset();
    b.low.scale.set(1 + 0.9 * m, Math.max(0.05, 1 - 0.95 * m), 1 + 0.9 * m); b.low.position.y = 0.44 * (1 - m) + 0.04 - g; b.mid.scale.setScalar(1 - 0.55 * m); b.mid.position.y = 0.62 - 0.5 * m; b.head.rotation.set(0.3, 0, 0.9 * m); b.head.position.set(0.3 * m, 0.55 - 0.4 * m, -0.1 * m); b.armL.rotation.z = 1.2 * m; b.armR.rotation.z = -1.2 * m; b.ball.scale.setScalar(0.001);
    b.pail.position.set(0.5 * m, 0.24 + 0.9 * Math.sin(Math.min(1, k * 2.2) * Math.PI) - 0.1 * m, 0); b.pail.rotation.set(k * 7, 0, k * 5 + Math.sin(t * 20) * 0.1 * (1 - k));
  }
}

// ───────────────────────── Контролёр-скрам ─────────────────────────
type CB = 'root' | 'hips' | 'body' | 'head' | 'cap' | 'legL' | 'legR' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'punch' | 'bite' | 'slip';
const NAVY = '#26306e', GOLD = '#ffca4a', STEEL = '#98a6da', RED = '#e2384a';
const conductorGeo = (): RigGeo => rigGeo('train:conductor', 2.1, (r) => {
  r.bone('root', null, 0, 0, 0); const hips = r.bone('hips', 'root', 0, 0.86, 0); hips.box(0.52, 0.24, 0.36, 0.06, COAL); hips.box(0.56, 0.08, 0.4, 0.02, '#6d4030', 0, 0.12, 0); hips.box(0.13, 0.12, 0.05, 0.02, GOLD, 0, 0.12, -0.2, METAL);
  for (const s of [-1, 1] as const) { const l = r.bone(s < 0 ? 'legL' : 'legR', 'hips', s * 0.16, -0.06, 0); l.box(0.2, 0.62, 0.24, 0.05, NAVY, 0, -0.32, 0); l.box(0.03, 0.6, 0.25, 0, GOLD, s * 0.1, -0.32, 0); l.box(0.24, 0.17, 0.4, 0.06, COAL, 0, -0.71, -0.06, { rough: 0.25 }); }
  const body = r.bone('body', 'hips', 0, 0.16, 0); body.add(blob(0.84, 0.82, 0.62, 0.5, 14), NAVY, 0, 0.36, 0, { rough: 0.7 }); body.box(0.06, 0.7, 0.03, 0.01, GOLD, 0, 0.36, -0.315); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) body.ball(0.034, GOLD, s * 0.15, 0.62 - i * 0.16, -0.31 + Math.abs(i - 1.5) * 0.014, METAL, 8); body.box(0.26, 0.05, 0.3, 0.02, GOLD, s * 0.35, 0.72, 0, { rz: -s * 0.2 }); for (let i = 0; i < 4; i++) body.box(0.03, 0.08, 0.02, 0, GOLD, s * (0.4 + i * 0.03), 0.65, -0.13 + i * 0.09); body.slab([[0.3, 0.72], [0.36, 0.34], [0.28, 0.7]], 0.12, 0.01, RED, s * 0.1, 0.0, -0.02); }
  body.box(0.34, 0.16, 0.04, 0.02, COAL, -0.24, 0.54, -0.29, { ry: 0.3 }); body.box(0.28, 0.08, 0.02, 0, '#ffffff', -0.245, 0.54, -0.315, { ry: 0.3, ...lamp(2.4) }); body.box(0.36, 0.3, 0.16, 0.04, '#6d4030', 0.3, 0.02, -0.26); body.box(0.38, 0.12, 0.18, 0.03, '#7c4a34', 0.3, 0.14, -0.26); body.tube([[-0.36, 0.74, -0.1], [-0.05, 0.5, -0.36], [0.2, 0.2, -0.34]], 0.03, '#6d4030', undefined, 10);
  // Голова — билетный валидатор: щель вместо рта, лампа вместо совести.
  const head = r.bone('head', 'body', 0, 0.86, 0); head.box(0.46, 0.42, 0.4, 0.07, '#e9843a', 0, 0.12, 0, { rough: 0.35 }); head.box(0.38, 0.16, 0.03, 0.02, COAL, 0, 0.2, -0.2); for (const s of [-1, 1]) { head.drum(0.062, 0.04, '#ffffff', s * 0.1, 0.2, -0.22, lamp(3.4), 14); head.box(0.13, 0.035, 0.05, 0.01, COAL, s * 0.1, 0.3, -0.225, { rz: -s * 0.3 }); head.drum(0.07, 0.06, STEEL, s * 0.25, 0.14, 0, { ry: Math.PI / 2, ...METAL }); } head.box(0.32, 0.05, 0.04, 0.01, '#0c0f26', 0, 0.02, -0.205); head.box(0.34, 0.02, 0.05, 0, GOLD, 0, 0.055, -0.21, METAL); for (const s of [-1, 1]) head.add(blob(0.2, 0.09, 0.07, 0.8, 8), '#dfe6f5', s * 0.1, 0.09, -0.225, { rz: -s * 0.24, ...soft });
  const slip = r.bone('slip', 'head', 0, 0.01, -0.22); slip.box(0.24, 0.012, 0.26, 0, '#ffe45c', 0, 0, -0.12, { glow: 0.5 }); slip.box(0.18, 0.014, 0.03, 0, '#d01530', 0, 0, -0.1); slip.box(0.14, 0.014, 0.03, 0, COAL, 0, 0, -0.17);
  const cap = r.bone('cap', 'head', 0, 0.36, 0); cap.add(new THREE.CylinderGeometry(0.38, 0.25, 0.16, 20).translate(0, 0.08, 0), NAVY, 0, 0, 0, { rough: 0.7 }); cap.add(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 20), RED); cap.add(new THREE.CylinderGeometry(0.3, 0.34, 0.03, 16, 1, false, Math.PI * 0.72, Math.PI * 0.56), COAL, 0, -0.04, 0.02, { rough: 0.2 }); cap.add(new THREE.OctahedronGeometry(0.07), GOLD, 0, 0.06, -0.31, { sz: 0.5, ...METAL });
  for (const s of [-1, 1] as const) {
    const a = r.bone(s < 0 ? 'armL' : 'armR', 'body', s * 0.46, 0.62, 0); a.ball(0.15, NAVY, 0, 0, 0, undefined, 10); a.box(0.19, 0.36, 0.2, 0.06, NAVY, s * 0.02, -0.2, 0); const f = r.bone(s < 0 ? 'foreL' : 'foreR', s < 0 ? 'armL' : 'armR', s * 0.02, -0.38, 0); f.box(0.18, 0.3, 0.19, 0.05, NAVY, 0, -0.14, 0); f.box(0.2, 0.06, 0.21, 0.02, GOLD, 0, -0.26, 0); f.add(blob(0.18, 0.18, 0.18, 0.8, 8), '#ffffff', 0, -0.36, 0, soft);
    if (s < 0) { f.rod(0.02, 0.2, GOLD, 0, -0.46, 0, { rx: Math.PI / 2 }); f.add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 12), COAL, 0, -0.56, 0); f.add(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), '#ffffff', 0, -0.68, 0, lamp(2.8)); f.add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 12), COAL, 0, -0.8, 0); }
  }
  // Компостер в рост человека: челюсти раскрываются.
  const punch = r.bone('punch', 'foreR', 0, -0.38, -0.04); punch.box(0.1, 0.14, 1.0, 0.03, STEEL, 0, -0.05, -0.3, METAL); punch.box(0.16, 0.2, 0.44, 0.05, RED, 0, -0.05, -0.78); punch.add(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10), '#e8eeff', 0, -0.2, -0.86, METAL); punch.box(0.12, 0.12, 0.3, 0.03, COAL, 0, -0.05, 0.12);
  const bite = r.bone('bite', 'punch', 0, 0.02, -0.02); bite.box(0.1, 0.12, 0.9, 0.03, STEEL, 0, 0.2, -0.36, { rx: -0.12, ...METAL }); bite.box(0.18, 0.2, 0.42, 0.05, RED, 0, 0.3, -0.8); bite.add(new THREE.CylinderGeometry(0.1, 0.05, 0.16, 10), GOLD, 0, 0.16, -0.86, METAL); bite.box(0.02, 0.06, 0.38, 0, '#ffffff', 0.1, 0.3, -0.8, lamp(2.6));
});
class ConductorView extends TechMob<CB> {
  constructor(s: LevelScene) { super(s, conductorGeo(), { reach: 2.6, block: 12, accent: '#ffca4a', light: 0.7 }); }
  private open = 0.5;
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at, go } = this, w = this.way * 3.1, q = t + this.seed, l = this.look(f, 1.8, 0.8);
    b.hips.position.y += Math.abs(Math.cos(w)) * 0.05 * go; b.legL.rotation.x = Math.sin(w) * 0.75 * go; b.legR.rotation.x = -Math.sin(w) * 0.75 * go; b.body.rotation.set(-0.06 - 0.1 * go + this.tiltX.x * 0.1, Math.sin(w) * 0.12 * go, Math.sin(q * 1.2) * 0.02 + this.tiltZ.x * 0.1); b.head.rotation.set(l.pitch * 0.6 + this.tiltX.x * 0.1, l.yaw - b.body.rotation.y, Math.sin(q * 1.7) * 0.05 + this.stun * Math.sin(t * 9) * 0.25); b.cap.rotation.z = 0.08 + Math.sin(w + 1) * 0.05 * go;
    b.armL.rotation.set(-Math.sin(w) * 0.5 * go + 0.1, 0, -0.18); b.foreL.rotation.x = 0.5; b.armR.rotation.set(0.35 + Math.sin(w) * 0.2 * go, 0, 0.14); b.foreR.rotation.x = 0.7; b.punch.rotation.x = 0.45; let open = 0.35 + 0.15 * Math.sin(q * 3), slip = 0;
    if (act === ACT.WINDUP) { const k = smooth(0, 0.55, at); b.armR.rotation.set(0.35 - 1.5 * k, 0.2 * k, 0.5 * k); b.foreR.rotation.x = 0.7 + 0.5 * k; b.punch.rotation.x = 0.45 + 0.5 * k; b.body.rotation.y = -0.65 * k; b.body.rotation.x += 0.16 * k; open = 0.35 + 0.75 * k; b.root.position.x = Math.sin(t * 55) * 0.012 * k; }
    if (act === ACT.ATTACK) { const k = smooth(0, 0.1, at); b.armR.rotation.set(1.45 * k - 1.1 * (1 - k), 0, 0); b.foreR.rotation.x = 0.1; b.body.rotation.y = 0.5 * k; b.body.rotation.x = -0.4 * k; b.punch.rotation.x = (1 - k) * 0.6; open = at < 0.1 ? 1.1 : 0; }
    if (act === ACT.SPECIAL) { const k = smooth(0, 0.3, at); b.armL.rotation.set(2.4 * k, 0, -0.35 * k); b.foreL.rotation.x = 0.5 + 0.5 * k; b.head.rotation.x -= 0.25 * k; slip = at < 0.65 ? smooth(0.1, 0.6, at) : 1 - ((at - 0.65) % 0.4) / 0.4; b.root.position.x = Math.sin(t * 50) * 0.01; }
    this.open = damp(this.open, open, 26, dt); b.bite.rotation.x = -0.1 + this.open * 0.5; b.slip.scale.set(1, 1, Math.max(0.02, slip)); if (this.laugh > 0.01) { b.body.position.y += Math.abs(Math.sin(t * 15)) * 0.05 * this.laugh; b.armL.rotation.x = 1.8 * this.laugh; }
    b.root.scale.setScalar(Math.max(0.01, this.rise)); if (this.stun > 0.3) this.fizz(b.head, 0.25, 12, dt);
  }
  private side = 1;
  protected drop(ix: number): number { this.side = ix > 0 ? 1 : -1; this.junk('token', this.b.body, 6, 4); this.junk('paper', this.b.head, 6, 4); return 1.7; }
  protected fall(_dt: number, _t: number, k: number): void {
    const { b, side } = this, m = ease.in(clamp01(k * 2)), g = this.ground(); this.rig.reset();
    b.hips.position.y = 0.86 - 0.62 * m - g; b.hips.rotation.set(1.35 * m, 0, 0.3 * side * m); b.legL.rotation.x = -0.9 * m; b.legR.rotation.x = -0.3 * m; b.armL.rotation.set(-1.8 * m, 0, -0.8 * m); b.armR.rotation.set(-2.2 * m, 0, 0.9 * m); b.head.rotation.set(-0.5 * m, 0, 0.6 * side * m); b.bite.rotation.x = 0.5 * m; b.slip.scale.z = 1 + 2 * m;
    b.cap.position.set(side * 0.5 * m, 0.36 + 1.2 * Math.sin(Math.min(1, k * 1.8) * Math.PI) - 0.2 * m, 0.4 * m); b.cap.rotation.set(k * 6, 0, k * 4 * side);
  }
}
export const FOLK: Record<string, BuildMob> = { 'train:freeze': (s) => new FreezeView(s), 'train:conductor': (s) => new ConductorView(s) };
