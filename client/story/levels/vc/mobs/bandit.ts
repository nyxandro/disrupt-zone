/** Однорукий бандит: автомат, который встал на ножки и решил играть сам. Барабаны честно показывают, что сейчас прилетит. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import type { V3 } from '../../../../../shared/protocol';
import { REEL } from '../../../../../shared/story/levels/vc/mobs';
import { Spring, clamp01, ease } from '../../../../gfx/kit';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { TechMob } from '../../../mobs/tech/base';
import { GLOW, METAL, blob, type Opt, type TechForge } from '../../../mobs/tech/forge';
import { rigGeo, type RigGeo } from '../../../mobs/tech/rig';

type B = 'root' | 'box' | 'crown' | 'lever' | 'hand' | 'legL' | 'legR' | 'lip' | 'browL' | 'browR' | 'r1' | 'r2' | 'r3' | 'r4';
const RED = '#c21f3a', WINE = '#8a1a34', GOLD = '#f3bf50', INK = '#1c1018', CREAM = '#fff3d6', gl: Opt = { rough: 0.18 }, lamp = (k: number): Opt => ({ glow: GLOW.accent + k });
const smooth = (a: number, b: number, v: number) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Знаки барабанов объёмными фигурками: монета, бомба, вишня, какашка. */
const sign: Record<'r1' | 'r2' | 'r3' | 'r4', (f: TechForge, x: number) => void> = {
  r1: (f, x) => { f.drum(0.085, 0.03, GOLD, x, 0, -0.02, { ...METAL, glow: 0.7 }, 16); f.box(0.02, 0.09, 0.02, 0, '#9a5a14', x, 0, -0.04); }, r2: (f, x) => { f.ball(0.075, INK, x, -0.012, -0.02, gl, 12); f.box(0.03, 0.03, 0.03, 0, '#8a8aa0', x, 0.06, -0.02); f.ball(0.02, '#ff8a2a', x + 0.02, 0.092, -0.02, { glow: 4 }, 6); },
  r3: (f, x) => { for (const s of [-1, 1]) f.ball(0.042, '#e0203e', x + s * 0.036, -0.035, -0.02, gl, 10); f.box(0.012, 0.09, 0.012, 0, '#2f9a4a', x - 0.012, 0.025, -0.02, { rz: -0.4 }); f.box(0.012, 0.09, 0.012, 0, '#2f9a4a', x + 0.018, 0.025, -0.02, { rz: 0.3 }); f.box(0.05, 0.02, 0.014, 0, '#3fc45a', x + 0.02, 0.072, -0.02); }, r4: (f, x) => { for (const [y, r] of [[-0.05, 0.075], [-0.008, 0.055], [0.032, 0.036], [0.062, 0.018]] as const) f.add(blob(r * 2, 0.056, r * 1.6, 0.9, 9), '#7a4a26', x, y, -0.02, gl); for (const s of [-1, 1]) f.ball(0.013, '#ffffff', x + s * 0.02, 0.0, -0.075, undefined, 6); },
};
const geo = (): RigGeo => rigGeo('vc:bandit', 2.1, (r) => {
  r.bone('root', null, 0, 0, 0); const box = r.bone('box', 'root', 0, 0.34, 0); box.box(0.92, 0.72, 0.7, 0.07, RED, 0, 0.36, 0, gl); box.box(0.98, 0.08, 0.76, 0.02, GOLD, 0, 0.03, 0, METAL); box.box(0.94, 0.06, 0.74, 0.02, GOLD, 0, 0.72, 0, METAL); box.slab([[-0.35, 0.72], [-0.44, 0.8], [-0.3, 1.36], [0.35, 1.36], [0.35, 0.72]], 0.9, 0.03, RED, 0, 0, 0, gl);
  // Экран барабанов — глаза и рот сразу: белое поле, рамка, линия выигрыша.
  box.box(0.82, 0.36, 0.06, 0.03, GOLD, 0, 1.03, -0.365, { rx: 0.25, ...METAL }); box.box(0.74, 0.28, 0.05, 0.02, CREAM, 0, 1.03, -0.385, { rx: 0.25, glow: 0.35 }); for (const x of [-0.125, 0.125]) box.box(0.014, 0.28, 0.06, 0, INK, x, 1.03, -0.388, { rx: 0.25 }); for (let i = 0; i < 5; i++) box.drum(0.035, 0.03, '#ffffff', -0.28 + i * 0.14, 0.79, -0.43, lamp(i % 2 ? 1.4 : 2.6), 10);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box.ball(0.026, '#ffb84a', s * 0.44, 0.12 + i * 0.13, -0.355, { glow: i % 2 ? 1.6 : 0.6 }, 7); box.box(0.5, 0.26, 0.04, 0.02, WINE, 0, 0.45, -0.35, gl); box.drum(0.1, 0.04, GOLD, 0, 0.46, -0.375, METAL, 16); box.box(0.026, 0.12, 0.03, 0, '#9a5a14', 0, 0.46, -0.4); for (let i = 0; i < 4; i++) { box.box(0.62, 0.03, 0.03, 0, INK, 0, 0.94 + i * 0.09, 0.355); } box.box(0.6, 0.44, 0.03, 0.02, WINE, 0, 0.38, 0.35, gl); for (const [x, y] of [[-0.24, 0.2], [0.24, 0.2], [-0.24, 0.56], [0.24, 0.56]] as const) box.ball(0.025, GOLD, x, y, 0.37, METAL, 7); box.drum(0.07, 0.2, GOLD, 0, 0.4, 0.45, METAL, 12); for (const s of [-1, 1]) box.ring(0.15, 0.09, 0.05, GOLD, s * 0.13, 0.4, 0.55, METAL, 14);
  const lip = r.bone('lip', 'box', 0, 0.2, -0.36); lip.box(0.62, 0.08, 0.16, 0.03, GOLD, 0, -0.05, -0.06, METAL); lip.box(0.54, 0.12, 0.04, 0.01, INK, 0, 0.04, 0.005); for (let i = 0; i < 6; i++) lip.add(new THREE.ConeGeometry(0.03, 0.07, 4), CREAM, -0.22 + i * 0.088, 0.0, -0.12);
  for (const s of [-1, 1] as const) { const w = r.bone(s < 0 ? 'browL' : 'browR', 'box', s * 0.2, 1.25, -0.4); w.box(0.3, 0.06, 0.07, 0.02, INK, 0, 0, 0); const l = r.bone(s < 0 ? 'legL' : 'legR', 'root', s * 0.26, 0.36, 0); l.box(0.16, 0.26, 0.18, 0.05, INK, 0, -0.11, 0); l.add(blob(0.3, 0.18, 0.46, 0.7, 10), INK, 0, -0.27, -0.08, gl); l.box(0.2, 0.05, 0.2, 0.01, CREAM, 0, -0.17, 0); }
  const crown = r.bone('crown', 'box', 0, 1.36, 0.02); crown.add(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI), RED, 0, 0, 0, gl); crown.box(0.86, 0.04, 0.52, 0.01, GOLD, 0, 0.01, 0, METAL); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; crown.ball(0.034, '#ffb84a', Math.cos(a) * 0.42, Math.sin(a) * 0.42 + 0.01, -0.25, { glow: i % 2 ? 1.9 : 0.7 }, 8); } crown.drum(0.19, 0.06, GOLD, 0, 0.18, -0.26, METAL, 18); for (const [x, y, w, h] of [[0, 0.24, 0.14, 0.03], [-0.045, 0.17, 0.035, 0.13]] as const) crown.box(w, h, 0.03, 0, RED, x, y, -0.3, { rz: h > 0.1 ? 0.35 : 0 }); crown.drum(0.06, 0.1, '#ffffff', 0, 0.5, 0, { rx: Math.PI / 2, ...lamp(3) }, 12);
  const lever = r.bone('lever', 'box', 0.5, 0.86, 0); lever.drum(0.09, 0.14, GOLD, 0, 0, 0, { ry: Math.PI / 2, ...METAL }, 14); lever.tube([[0.05, 0, 0], [0.11, 0.22, 0], [0.11, 0.44, 0]], 0.03, '#c9ccdc', METAL, 10); lever.add(blob(0.17, 0.17, 0.17, 0.95, 12), '#ff3a4a', 0.11, 0.5, 0, gl);
  const hand = r.bone('hand', 'box', -0.5, 0.86, 0); hand.drum(0.07, 0.12, GOLD, 0, 0, 0, { ry: Math.PI / 2, ...METAL }, 12); hand.tube([[-0.05, 0, 0], [-0.2, -0.16, -0.05], [-0.16, -0.36, -0.2]], 0.045, '#c9ccdc', METAL, 10); hand.add(blob(0.2, 0.19, 0.2, 0.8, 10), CREAM, -0.16, -0.42, -0.24, { rough: 0.6 });
  for (const k of ['r1', 'r2', 'r3', 'r4'] as const) { const f = r.bone(k, 'box', 0, 1.03, -0.42); for (const x of [-0.245, 0, 0.245]) sign[k](f, x); }
});
class BanditView extends TechMob<B> {
  private readonly pull = new Spring(0, 160, 9); private result = 0; private bang = 0;
  constructor(s: LevelScene) { super(s, geo(), { reach: 2.5, block: 11, accent: '#ffb03a', light: 0.7 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at, go } = this, w = this.way * 3.4, q = t + this.seed, hop = Math.abs(Math.sin(w)) * go; this.result = Math.round(f.p[0]); this.bang = Math.max(0, this.bang - dt * 5);
    b.root.position.y += hop * 0.14; b.box.rotation.set(-0.04 - 0.1 * go + this.tiltX.x * 0.14, 0, Math.sin(w) * 0.13 * go + Math.sin(q * 1.6) * 0.02 + this.tiltZ.x * 0.14); b.box.scale.set(1 + (1 - hop) * 0.03 * go, 1 - (1 - hop) * 0.05 * go, 1); b.legL.rotation.x = Math.sin(w) * 0.8 * go; b.legR.rotation.x = -Math.sin(w) * 0.8 * go; b.crown.rotation.z = Math.sin(q * 2.2) * 0.02 - this.tiltZ.x * 0.1; b.hand.rotation.set(0.3 + Math.sin(w) * 0.4 * go, 0, 0);
    let mad = 0.35, spin = false;
    if (act === ACT.WINDUP) { const p = smooth(0, 0.28, at) * (1 - smooth(0.34, 0.6, at)); this.pull.x = p; spin = at > 0.2; b.box.position.y += Math.sin(t * 55) * 0.012 * (at > 0.2 ? 1 : 0); b.box.rotation.z -= p * 0.16; mad = 0.8; } if (act === ACT.ATTACK) { const good = this.result !== REEL.POOP; b.box.position.y += good ? Math.abs(Math.sin(at * 12)) * 0.05 : 0; mad = good ? 1 : -1; if (good && at < 0.4) b.crown.position.y += 0.08 * Math.sin((at / 0.4) * Math.PI); b.box.rotation.x += this.bang * 0.2; b.lip.position.y -= 0.05 * this.bang; }
    if (act === ACT.SPECIAL) { const k = smooth(0, 0.25, at), up = at > 0.25 && at < 0.75 ? 1 : 0; b.box.scale.set(1 + 0.12 * k * (1 - up), 1 - 0.2 * k * (1 - up) + 0.1 * up, 1 + 0.12 * k * (1 - up)); b.legL.rotation.x = b.legR.rotation.x = up * 0.5; mad = 1; }
    // Рука-рычаг; барабаны крутятся сменой фигурок, потом встают на выпавшем.
    b.lever.rotation.x = this.pull.update(0, dt) * -2.0 + Math.sin(q * 1.4) * 0.04; const show = spin ? 1 + (Math.floor(t * 17) % 4) : this.result || 1 + (Math.floor(q * 0.35) % 3); (['r1', 'r2', 'r3', 'r4'] as const).forEach((k, i) => { const on = show === i + 1, m = b[k]; m.scale.setScalar(on ? (act === ACT.ATTACK && at < 0.45 ? 1 + 0.35 * Math.sin((at / 0.45) * Math.PI) : 1) : 0.001); m.rotation.x = 0.25; m.position.y += spin ? ((t * 9) % 1) * 0.12 - 0.06 : 0; });
    for (const [k, s] of [['browL', -1], ['browR', 1]] as const) { b[k].rotation.z = -s * 0.42 * mad; b[k].position.y += mad < 0 ? 0.06 : -0.02 * mad; } if (this.stun > 0.3) { b.box.rotation.z += Math.sin(t * 21) * 0.05; b.box.rotation.x -= 0.14; this.fizz(b.crown, 0.3, 16, dt); } if (this.laugh > 0.01) b.box.position.y += Math.abs(Math.sin(t * 17)) * 0.08 * this.laugh; b.root.scale.setScalar(Math.max(0.01, this.rise));
  }
  protected override emote(what: string): void {
    const { audio } = this.scene, c = this.where(this.b.box, 0, 0.8, -0.4), at: V3 = [c.x, c.y, c.z]; if (what === 'pull') audio.play('lever', { at, vol: 0.9 }); if (what === 'result') audio.play(this.result === REEL.POOP ? 'sad' : 'streak', { at, vol: 0.45, pitch: 1.3 }); if (what === 'coins' || what === 'bomb') { this.bang = 1; audio.play(what === 'coins' ? 'coin' : 'throw', { at, vol: 0.8 }); } if (what === 'stomp') { audio.play('slam', { at, vol: 0.6, pitch: 1.2 }); this.scene.shake(at, 0.25); }
  }
  protected drop(): number { this.junk('token', this.b.lip, 16, 5); this.junk('bolt', this.b.box, 6, 4); const c = this.where(this.b.lip); this.scene.audio.play('coin', { at: [c.x, c.y, c.z], vol: 1, pitch: 0.9 }); this.scene.fx.burst('confetti', c); return 1.7; }
  /** Последний джекпот: высыпает всё, что проглотил, и заваливается на спину. */
  protected fall(_dt: number, t: number, k: number): void { const { b } = this, m = ease.in(clamp01(k * 2.2 - 0.4)), g = this.ground(), j = clamp01(k * 3); this.rig.reset(); b.box.position.set(Math.sin(t * 60) * 0.03 * (1 - m), 0.34 - 0.28 * m - g, 0.3 * m); b.box.rotation.set(1.52 * m, 0, 0.1 * m); b.crown.position.y += j * 0.05; b.lever.rotation.x = -2.2 * j; b.legL.rotation.x = 1.2 * m; b.legR.rotation.x = 0.8 * m; b.lip.position.y -= 0.08 * j; (['r1', 'r2', 'r3', 'r4'] as const).forEach((q, i) => b[q].scale.setScalar(i === 3 ? 1 : 0.001)); b.browL.rotation.z = -0.4; b.browR.rotation.z = 0.4; b.hand.rotation.x = -1.4 * m; }
}
export const banditView = (s: LevelScene): MobView => new BanditView(s);
