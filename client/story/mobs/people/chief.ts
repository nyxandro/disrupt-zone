/** Токсичный начальник: лысина с зачёсом, усы, пузо в подтяжках, галстук-удавка и мегафон. Орёт — багровеет от шеи до макушки, из ушей пар. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { label } from './atlas';
import { Person, SIDES, bump, cloth, gold, inside, leaf, lit, slabOf, suf, tint, vinyl } from './figure';
import { J } from './pose';
import { Puppet, beat, seg, type PersonPlan } from './puppet';
import { smooth, type SkinFn } from './sculpt';
import { HeadShape, ball, cyl, loft, ringGeo, tube } from './shapes';

/** Сколько секунд орёт. */
const ROAR = 1.05;
const PUFFS = 6, RINGS = 3, BUTTONS = 3, NECK = 1.35, CROWN = 1.92;

function plan(): PersonPlan {
  const b = new Person({ hips: 0.82, spine: 0.94, chest: 1.13, neck: 1.375, head: 1.425, shoulderX: 0.295, shoulderY: 1.315, elbowY: 1.045, handY: 0.805, hipX: 0.125, hipY: 0.79, kneeY: 0.44, footY: 0.1 });
  const { s, atlas } = b, SKIN = '#e59a80', skin = vinyl(SKIN, 0.46), white = cloth('#dddde6', 0.8), pants = cloth('#333a57', 0.85), hair = cloth('#33272a', 0.85), red = vinyl('#d3202f', 0.5);

  const shirt = atlas.add(1000, 380, (g, w, h) => {
    g.fillStyle = '#fbfbff'; g.fillRect(0, 0, w, h); const c = w * 0.25;
    // Пот: под мышками, на груди и спине.
    for (const [x, y, rx, ry] of [[0, 0.3, 86, 92], [0.5, 0.3, 86, 92], [1, 0.3, 86, 92], [0.75, 0.32, 92, 118], [0.25, 0.12, 60, 44]]) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(142,156,140,.75)'); q.addColorStop(0.7, 'rgba(160,172,156,.5)'); q.addColorStop(1, 'rgba(160,172,156,0)'); g.save(); g.translate(w * x, h * y); g.scale(rx, ry); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = 'rgba(80,88,120,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(c + 16, 0); g.lineTo(c + 16, h); g.stroke();
    // Пуговицы держатся из последних сил: между ними проглядывает пузо.
    for (let i = 0; i < 4; i++) {
      const y = 92 + i * 74; g.strokeStyle = 'rgba(80,88,120,.3)'; g.lineWidth = 4; for (const k of [-1, 1]) for (const d of [-13, 0, 13]) { g.beginPath(); g.moveTo(c + k * 9, y); g.quadraticCurveTo(c + k * 44, y + d * 0.6, c + k * 88, y + d * 2.4); g.stroke(); }
      if (i < 3) { g.fillStyle = SKIN; g.beginPath(); g.ellipse(c, y + 37, 9 + i * 3, 27, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,60,60,.5)'; g.lineWidth = 3; g.stroke(); }
      g.fillStyle = '#5b6687'; g.beginPath(); g.arc(c, y, 9, 0, 7); g.fill();
    }
    label(g, 'ДЕДЛАЙН', w * 0.75, h * 0.62, 50, '#d3202f', 240); label(g, 'БЫЛ ВЧЕРА', w * 0.75, h * 0.77, 38, '#d3202f', 230);
  });
  s.bone('belly', 'spine', [0, 0.03, 0]);
  const skinOf: SkinFn = (p) => { const w = smooth(-0.1, -0.25, p.z) * bump(p.y, 0.98, 0.15); return w > 0.02 ? ['spine', 'belly', w] : b.spineSkin(p); };
  const rings = [
    { y: 0.8, rx: 0.216, zf: 0.19, zb: 0.15, p: 2.3 }, { y: 0.86, rx: 0.25, zf: 0.262, zb: 0.172, p: 2.2 }, { y: 0.96, rx: 0.268, zf: 0.302, zb: 0.178, p: 2.2 }, { y: 1.06, rx: 0.264, zf: 0.28, zb: 0.172, p: 2.2 },
    { y: 1.17, rx: 0.262, zf: 0.222, zb: 0.17, p: 2.4 }, { y: 1.28, rx: 0.244, zf: 0.166, zb: 0.158, p: 2.4 }, { y: 1.36, rx: 0.15, zf: 0.118, zb: 0.122, p: 2.2 }, { y: 1.395, rx: 0.1, zf: 0.09, zb: 0.095 },
  ], body = new HeadShape(rings);
  b.torso(rings, white, { region: shirt, skin: skinOf, seg: 16, bottom: 0 });
  b.torso([{ y: 0.68, rx: 0.16, zf: 0.12, zb: 0.13, p: 2.4 }, { y: 0.74, rx: 0.206, zf: 0.17, zb: 0.152, p: 2.4 }, { y: 0.815, rx: 0.222, zf: 0.2, zb: 0.158, p: 2.4 }], pants, { seg: 14, bottom: 0.02, top: false });
  b.torso([{ y: 0.792, rx: 0.226, zf: 0.204, zb: 0.162, p: 2.4 }, { y: 0.828, rx: 0.232, zf: 0.214, zb: 0.166, p: 2.4 }], vinyl('#2b1d18', 0.35), { seg: 14, top: false, bottom: false });
  s.add(gBox(0.085, 0.058, 0.016, 0.01, 1), gold, { bone: 'hips', at: [0, -0.012, -0.214] });
  for (const q of SIDES) s.add(tube([[q * 0.11, 0.0, body.front(q * 0.11, 0.84) - 0.008], [q * 0.13, 0.14, body.front(q * 0.13, 0.98) - 0.012], [q * 0.135, 0.32, body.front(q * 0.135, 1.16) - 0.01], [q * 0.13, 0.47, body.front(q * 0.13, 1.31) - 0.008], [q * 0.115, 0.532, 0.02], [q * 0.1, 0.4, 0.165], [q * 0.06, 0.0, 0.178]], 0.019, { seg: 4, steps: 9, flat: 0.35, caps: false }), red, { bone: 'hips', at: [0, 0.01, 0], skin: skinOf });

  for (const side of SIDES) {
    const k = suf(side);
    b.limb('arm', side, [[0, 0.098], [-0.1, 0.104], [-0.2, 0.092], [-0.27, 0.088], [-0.31, 0.09]], white);
    s.add(loft([{ y: 0.17, rx: 0.075, zf: 0.075 }, { y: 0.1, rx: 0.074, zf: 0.074 }, { y: 0.0, rx: 0.052, zf: 0.052 }], { seg: 8, sub: 1, top: false, bottom: false }), skin, { bone: `elbow${k}`, at: [0, -0.24, 0] });
    s.add(ringGeo(0.082, 0.02, 8, 3), white, { bone: `elbow${k}`, at: [0, -0.065, 0], rot: [Math.PI / 2, 0, 0] });
    b.paw(side, skin, { k: 1.34, grip: true });
    b.limb('leg', side, [[0, 0.112], [-0.1, 0.118], [-0.24, 0.102], [-0.36, 0.096], [-0.5, 0.088], [-0.62, 0.096]], pants);
    b.boot(side, vinyl('#241c22', 0.2), vinyl('#120e12', 0.6), { k: 1.12, toe: 1.05 });
  }
  // Часы на левой: туда и тычет.
  s.add(ringGeo(0.058, 0.013, 9, 4), gold, { bone: 'handL', at: [0, 0.035, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.5] });
  s.add(cyl(0.032, 0.032, 0.02, 9), gold, { bone: 'handL', at: [-0.064, 0.035, 0], rot: [0, 0, Math.PI / 2] });

  // Галстук-удавка: петля с висельным узлом врезалась в шею.
  s.add(ringGeo(0.098, 0.026, 12, 4), red, { bone: 'neck', at: [0, -0.004, 0.002], rot: [Math.PI / 2 - 0.14, 0, 0], scale: [1, 1, 0.8] });
  s.add(loft(Array.from({ length: 5 }, (_, i) => ({ y: -i * 0.024, rx: i % 2 ? 0.03 : 0.04, zf: i % 2 ? 0.024 : 0.033 })), { seg: 7, sub: 1, top: 0.01, bottom: 0 }), red, { bone: 'neck', at: [0, -0.012, -0.12] });
  const tieArt = atlas.add(110, 330, (g, w, h) => { g.fillStyle = '#d3202f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 9; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 46 + 40); g.lineTo(w, i * 46); g.stroke(); } g.fillStyle = '#d3202f'; g.fillRect(0, 150, w, 92); label(g, 'KPI', w / 2, 197, 50, '#fff', w - 14); });
  s.bone('tie', 'chest', [0, 0.13, -0.214]);
  const cut = slabOf([[-0.026, 0], [0.026, 0], [0.062, -0.29], [0, -0.36], [-0.062, -0.29]], 0.014, [-0.062, -0.36, 0.062, 0]);
  s.add(cut.front, vinyl('#ffffff', 0.55), { bone: 'tie', region: tieArt, rot: [0.33, 0, 0] }); s.add(cut.rest, red, { bone: 'tie', rot: [0.33, 0, 0] });

  // Мегафон.
  const horn = vinyl('#ffffff', 0.35), hornArt = atlas.add(420, 120, (g, w, h) => { g.fillStyle = '#e2352f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f4ec'; g.fillRect(0, 26, w, 66); for (const x of [0.25, 0.75]) label(g, 'СРОЧНО!', w * x, 60, 44, '#d3202f', 180); });
  s.bone('horn', 'handR', [0, -0.13, 0]);
  const forward: [number, number, number] = [-Math.PI / 2, 0, 0];
  s.add(loft([{ y: -0.12, rx: 0.045, zf: 0.045 }, { y: 0.02, rx: 0.052, zf: 0.052 }], { seg: 10, sub: 1, bottom: 0.01, top: false }), vinyl('#3a3d4d', 0.5), { bone: 'horn', at: [0, 0.12, 0], rot: forward });
  s.add(loft([{ y: 0.02, rx: 0.052, zf: 0.052 }, { y: 0.14, rx: 0.074, zf: 0.074 }, { y: 0.27, rx: 0.13, zf: 0.13 }, { y: 0.3, rx: 0.15, zf: 0.15 }], { seg: 14, sub: 1, bottom: false, top: false }), horn, { bone: 'horn', at: [0, 0.12, 0], rot: forward, region: hornArt });
  s.add(inside(loft([{ y: 0.302, rx: 0.151, zf: 0.151 }, { y: 0.27, rx: 0.12, zf: 0.12 }, { y: 0.16, rx: 0.06, zf: 0.06 }], { seg: 14, sub: 1, bottom: 0, top: false })), { color: '#8a1a22', rough: 0.7 }, { bone: 'horn', at: [0, 0.12, 0], rot: forward });
  s.add(gBox(0.036, 0.13, 0.05, 0.01, 1), vinyl('#3a3d4d', 0.5), { bone: 'horn', at: [0, 0.02, 0.02], rot: [0.15, 0, 0] });
  for (let i = 0; i < RINGS; i++) { s.bone(`wave${i}`, null, [0, 0, 0]); s.add(ringGeo(1, 0.055, 12, 3), lit('#ffd23f', 1.1), { bone: `wave${i}` }); }

  const shape = new HeadShape([
    { y: -0.05, rx: 0.12, zf: 0.13, zb: 0.06, p: 2.6 }, { y: -0.02, rx: 0.176, zf: 0.182, zb: 0.11, p: 2.7 }, { y: 0.04, rx: 0.212, zf: 0.198, zb: 0.16, p: 2.6 }, { y: 0.11, rx: 0.206, zf: 0.192, zb: 0.185, p: 2.5 },
    { y: 0.19, rx: 0.192, zf: 0.184, zb: 0.195, p: 2.4 }, { y: 0.28, rx: 0.182, zf: 0.172, zb: 0.188, p: 2.3 }, { y: 0.35, rx: 0.148, zf: 0.138, zb: 0.15, p: 2.2 }, { y: 0.4, rx: 0.075, zf: 0.07, zb: 0.075 },
  ]);
  b.throat(skin, 0.088);
  b.skull(shape, { skin: SKIN, mouthY: 0.035, blush: '#c2242c', blushK: 0.85, rough: 0.34, paint: (x, y, z, out) => { tint(out, '#b8564e', 0.55 * clamp01((-z - 0.02) * 9) * bump(Math.abs(x), 0.085, 0.06) * bump(y, 0.16, 0.05)); tint(out, '#9a5a52', 0.35 * clamp01(-z * 8) * bump(y, -0.02, 0.05)); } });
  b.ears(0.2, 0.13, 0.02, skin, vinyl('#b2473f'), 1.35);
  // Вздувшаяся жила на лбу.
  for (const q of SIDES) s.add(tube([[q * 0.1, 0.36, shape.front(q * 0.1, 0.355) + 0.004], [q * 0.13, 0.325, shape.front(q * 0.13, 0.325)], [q * 0.105, 0.3, shape.front(q * 0.105, 0.3) - 0.004], [q * 0.14, 0.27, shape.front(q * 0.14, 0.27)]], 0.0085, { seg: 4, steps: 5, caps: false }), vinyl('#a03048', 0.4), { bone: 'head' });
  s.add(ball(9), vinyl('#d8614f', 0.36), { bone: 'head', at: [0, 0.112, shape.front(0, 0.112) - 0.028], scale: [0.042, 0.038, 0.046] });
  // Усы щёткой, виски и зачёс в три волосины.
  s.bone('stache', 'head', [0, 0.072, shape.front(0, 0.072) - 0.02]);
  for (const q of SIDES) s.add(tube([[q * 0.004, 0.006, -0.004], [q * 0.055, 0.004, 0.0], [q * 0.105, -0.024, 0.024]], (t) => 0.03 * (1 - t * 0.55), { seg: 6, steps: 3, flat: 0.75, caps: 'end' }), hair, { bone: 'stache' });
  s.add(loft([{ y: 0.05, rx: 0.2, zf: -0.05, zb: 0.19, p: 2.5 }, { y: 0.13, rx: 0.214, zf: -0.02, zb: 0.207, p: 2.4 }, { y: 0.22, rx: 0.2, zf: -0.03, zb: 0.206, p: 2.4 }, { y: 0.26, rx: 0.186, zf: -0.05, zb: 0.196, p: 2.4 }], { seg: 14, sub: 1, top: false, bottom: false, mod: (a) => 1 + 0.025 * Math.sin(a * 11) }), hair, { bone: 'head' });
  s.bone('comb', 'head', [0.17, 0.27, 0.0]);
  for (let i = 0; i < 3; i++) { const z = -0.085 + i * 0.068; s.add(tube([[0.015, -0.01, z], [-0.035, 0.115, z - 0.005], [-0.17, 0.162 - Math.abs(z) * 0.32, z], [-0.31, 0.1, z + 0.012], [-0.362, -0.02, z + 0.03]], (t) => 0.018 * (1 - t * 0.6), { seg: 3, steps: 7, flat: 0.6, caps: false }), hair, { bone: 'comb' }); }

  const bits: string[] = [];
  for (let i = 0; i < PUFFS; i++) { s.bone(`puff${i}`, null, [0, 0, 0]); s.add(ball(5), { color: '#ffffff', rough: 0.9, glow: 0.3 }, { bone: `puff${i}` }); }
  for (let i = 0; i < BUTTONS; i++) { bits.push(s.bone(`button${i}`, null, [0, 0, 0])); s.add(cyl(0.03, 0.03, 0.012, 8), vinyl('#5b6687', 0.4), { bone: `button${i}` }); }
  bits.push(s.bone('order', null, [0, 0, 0])); s.add(leaf(0.22, 0.3, 0.012), cloth('#fffdf4', 0.7), { bone: 'order' });

  const face = {
    shape, eye: { x: 0.083, y: 0.185, r: 0.063, sink: 0.022, sx: 1.05 }, iris: '#6a3c22', irisSize: 0.44, whites: '#ffeadf', ring: '#c9413a', pupil: 0.6, lid: '#c4685a', lash: '#5c2524', crossColor: '#2a0d10', tongueOut: false,
    brow: { w: 0.128, h: 0.026, gap: 0.004, color: '#2c2023', style: 'bushy' as const, lift: 0.014 }, mouth: { y: 0.018, w: 0.17, h: 0.105, lip: '#9c3a3c', lipSize: 0.0095, lift: 0.011, inside: '#3d0a12' },
    moods: {
      idle: { up: 0.3, low: 0.3, tilt: 0.3, browY: -0.3, browTilt: 0.6, smile: -0.75, open: 0.22, teeth: 1, pupil: 0.9, dart: 0.7 },
      angry: { up: 0.12, low: 0.2, tilt: 0.45, browY: -0.4, browTilt: 1, smile: -0.35, open: 1.15, teeth: 0.4, tongue: 1, w: 1.15, pupil: 0.55, dart: 0, shake: 0.7 },
      cry: { up: 0, low: 0.05, tilt: 0.5, browY: 0.2, browTilt: 1.1, smile: -0.2, open: 1.55, teeth: 0.28, tongue: 1, w: 1.25, pupil: 0.4, dart: 0, shake: 1, tear: 0 },
      dead: { cross: 0, up: 0, low: 0, pupil: 0.3, browY: 1.2, browTilt: -0.5, open: 0.5, smile: 0, w: 0.4, out: 0, tongue: 0 },
    },
  };
  const rest = b.sculptEyes(face);
  return {
    body: b, face, rest, rim: '#ff5a4a', height: 1.85, bits,
    gait: { cycle: 1.3, speed: 2.7, wide: 0.15, toes: 0.34, lift: 0.13, bounce: 0.055, sway: 0.055, roll: 0.13, lean: 0.12 },
    jiggles: [{ bone: 'belly', tip: [0, 0, -0.3], stiffness: 170, damping: 6, limit: 0.22 }, { bone: 'tie', tip: [0, -0.32, -0.11], stiffness: 80, damping: 5, limit: 0.5 }, { bone: 'comb', tip: [-0.2, 0.12, 0], stiffness: 230, damping: 5, limit: 0.5 }, { bone: 'stache', tip: [0, 0.02, -0.08], stiffness: 420, damping: 7, limit: 0.25 }],
  };
}

const v = new THREE.Vector3();
class Chief extends Puppet {
  /** Насколько налился кровью и сколько пара валит. */
  private roar = 9; private heat = 0; private steam = 0; private shout = 0; private aim = 0;
  private readonly gulp = new Spring(0, 160, 12);
  private readonly horn: THREE.Object3D; private readonly tie: THREE.Object3D; private readonly puffs: THREE.Object3D[]; private readonly waves: THREE.Object3D[];
  private flyX = 0; private flyZ = 0;
  constructor(scene: LevelScene) {
    super('chief', plan, scene);
    this.horn = this.bone('horn'); this.tie = this.bone('tie');
    this.puffs = Array.from({ length: PUFFS }, (_, i) => this.bone(`puff${i}`)); this.waves = Array.from({ length: RINGS }, (_, i) => this.bone(`wave${i}`));
  }
  protected perform(dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, going, seed } = this, huff = Math.sin(t * 5 + seed), idle = 1 - going;
    // Пузо вперёд, левая тычет в часы, нога нетерпеливо стучит.
    const scold = idle * seg(0.2, 0.6, Math.sin(t * 0.8 + seed));
    p.j(J.hips, 0.05).j(J.spine, 0.06 + huff * 0.015).j(J.chest, 0.04).j(J.neck, -0.06).j(J.head, -0.02, 0, huff * 0.02).hips(0, -0.02, -0.02);
    p.arm(0, 0.2 + scold * 0.3, 0.3 - scold * 0.05, 0.7 + scold * 0.85, scold * 0.6).arm(1, 0.35, 0.22, 1.1 - 0.3 * scold, 0.1).j(J.handL, 0, 0, 0);
    p.add(J.shoulderL, 0, 0, scold * Math.max(0, Math.sin(t * 14)) * 0.1);
    p.footAdd(1, 0, 0, 0, Math.max(0, Math.sin(t * 11)) * 0.32 * idle * (1 - scold) * (this.act === ACT.IDLE ? 1 : 0));
    this.swing(0.55, 1, 0.5);
    let heat = 0.18 + this.rage * 0.3 + (1 - f.hp) * 0.25, steam = 0, shout = 0; this.aim = 0.25;
    this.mood(going > 0.5 && f.hp < 0.4 ? 'angry' : 'idle');
    const { act } = this; this.roar += dt;
    // Набрал воздух и отпустил: орёт секунду, что бы ни велел сервер дальше. Долгий SPECIAL — тоже ор.
    const yell = this.roar < ROAR ? this.roar : act === ACT.SPECIAL && T > 0.85 ? T - 0.85 : -1;
    if (yell >= 0) {
      const w = clamp01(yell / 0.12), kick = Math.sin(t * 17);
      heat = 1; steam = 1; shout = w; this.snap = yell < 0.15 ? 34 : 18; this.mood('cry'); this.aim = 1;
      p.m(J.spine, (-0.24 + kick * 0.03) * w).m(J.chest, -0.08 * w).m(J.head, 0.22 * w).hips(0, -0.05, -0.08).arm(0, 2.2 + kick * 0.3, 0.45, 1.15 + kick * 0.25, 0.1); this.jitter(1);
      p.footAdd(1, 0, Math.max(0, kick) * 0.09, 0, Math.max(0, kick) * 0.25).footAdd(0, 0, Math.max(0, -kick) * 0.09, 0, Math.max(0, -kick) * 0.25);
      this.speak(0.36, 1);
    } else if (act === ACT.WINDUP || act === ACT.SPECIAL) {
      // Вдох: раздувается, багровеет, из ушей уже свистит.
      const w = ease.out(clamp01(T / 0.35)), q = 0.6 + w * 0.6;
      this.snap = 16; heat = 0.3 + 0.75 * clamp01(T / 0.6); steam = act === ACT.SPECIAL ? clamp01(T / 0.5) : 0.3; this.aim = 0.8; this.mood('angry');
      p.m(J.spine, 0.24 * w).m(J.chest, 0.2 * w).m(J.head, 0.14 * w).arm(0, -0.45, 0.7, 1.5).hips(0, 0.03, 0.08).add(J.chest, Math.sin(t * 40) * 0.012 * q, 0, Math.sin(t * 33) * 0.014 * q); this.speak(0.44, w * 0.85);
    } else if (act === ACT.ATTACK) {
      // Срочные задачи одна за другой: каждый рявк бросает корпус вперёд.
      const since = beat(T, 0.45, 1 / 6, 3), hit = since < 0 ? 0 : 1 - clamp01(since / 0.15);
      heat = 0.8; steam = 0.4; shout = since < 0 ? 0 : 0.4 + hit * 0.6; this.aim = 1; this.snap = since >= 0 && since < 0.06 ? 48 : 18; this.mood(since < 0 ? 'idle' : 'angry');
      p.m(J.hips, -0.05).m(J.spine, 0.1 - 0.36 * hit).m(J.chest, -0.1 * hit).m(J.head, 0.2 * hit).hips(0, -0.03 - 0.04 * hit, -0.12 * hit).arm(0, 0.9 * hit - 0.2, 0.5, 0.7).foot(0, 0, 0, -0.16); this.jitter(hit * 0.6);
      this.speak(0.36 + hit * 0.12, clamp01(T / 0.2));
    } else if (act === ACT.RECOVER) { heat = 0.5; p.m(J.spine, -0.12).m(J.head, -0.1).arm(0, 0.35, 0.2, 0.9); }
    this.heat = damp(this.heat, heat, 5, dt); this.steam = damp(this.steam, steam, 7, dt); this.shout = damp(this.shout, shout, 16, dt);
  }
  /** Ладонь держит мегафон перед самым ртом, как бы ни мотало корпус. */
  private speak(out: number, w: number): void { const { pose: p } = this, g = p.grab[1]; g.at.set(0.05, 0.235, -out).applyQuaternion(p.chestQ).add(p.chestPos); g.pole.set(0.8, -0.8, 0.2); g.w = w; }
  private jitter(k: number): void { const { t } = this; this.pose.add(J.head, Math.sin(t * 53) * 0.03 * k, Math.sin(t * 47) * 0.04 * k, Math.sin(t * 61) * 0.03 * k).add(J.chest, 0, 0, Math.sin(t * 57) * 0.015 * k); }
  protected override onAct(act: number): void { if (act === ACT.ATTACK) this.talk(1); else if (act === ACT.WINDUP || act === ACT.SPECIAL) this.gulp.kick(1.6); }
  protected override onPlay(what: string): void { if (what === 'roar') { this.roar = 0; this.gulp.kick(-3); this.talk(ROAR); this.scene.shake(this.here(), 0.25); } }

  protected override afterPose(dt: number): void {
    const { t } = this, g = this.gulp.update(this.act === ACT.WINDUP ? 0.1 : 0, dt), h = this.heat;
    const c = this.bone('chest'); if (this.dead < 0) c.scale.set(1 + g * 0.6, 1 + g * 0.3, 1 + g);
    this.paint('#c4101c', NECK, NECK + (CROWN - NECK) * (0.25 + h * 0.95), 0.35 + 0.55 * h, 0.25 * h * h);
    // Раструб смотрит вперёд, когда орёт, и болтается у бедра в остальное время.
    this.level(1, this.horn, 0.1 * (1 - this.aim) - 0.25 * (1 - this.aim), 0.15 * (1 - this.aim), 0, 0.35 + 0.65 * this.aim);
    // Галстук сдувает криком.
    if (this.shout > 0.02) { this.tie.rotation.x += this.shout * (1.15 + Math.sin(t * 27) * 0.2); this.tie.rotation.z += Math.sin(t * 31) * 0.25 * this.shout; }
    const head = this.bone('head'), inv = this.dead < 0 ? 1 : 0;
    for (let i = 0; i < PUFFS; i++) {
      const o = this.puffs[i], s = i & 1 ? 1 : -1, k = (t * 1.7 + i / PUFFS * 1.01) % 1, size = this.steam * Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.1;
      if (inv) this.toRig(head, v.set(s * (0.23 + k * 0.42), 0.14 + k * k * 0.34, 0.02 + Math.sin(i * 2.6) * 0.05 * k), o);
      else if (size > 0.001) this.toRig(this.bone('hips'), v.set(Math.sin(i * 2.6) * 0.2 * k, -0.2 - k * 0.8, 0.1), o);
      o.scale.setScalar(Math.max(0.0001, size * (0.55 + k)));
    }
    this.horn.updateWorldMatrix(true, false);
    for (let i = 0; i < RINGS; i++) {
      const o = this.waves[i], k = (t * 2.6 + i / RINGS) % 1, on = this.shout > 0.25 ? Math.sin(k * Math.PI) : 0;
      this.toRig(this.horn, v.set(0, 0.12, -0.36 - k * 0.85), o); o.quaternion.copy(this.pose.hand(1, o.quaternion)).multiply(this.horn.quaternion);
      const r = Math.max(0.0001, on * (0.13 + k * 0.3)); o.scale.set(r, r, r * 0.9);
    }
  }
  /** Точку в осях косточки — в систему модели. */
  private toRig(from: THREE.Object3D, p: THREE.Vector3, o: THREE.Object3D): void { from.updateWorldMatrix(true, false); this.rig.worldToLocal(from.localToWorld(p)); o.position.copy(p); }

  protected onDie(impulse: readonly [number, number, number]): number {
    this.flyX = Math.sign(impulse[0] || 1); this.flyZ = Math.sign(impulse[2] || 1); this.heat = 1; this.shout = 0; this.mood('cry');
    return 3;
  }
  protected dying(dt: number, T: number): void {
    // Надулся до предела, пуговицы отстрелились — и улетел сдуваться, как шарик.
    const p = this.pose, swell = seg(0, 0.85, T), loose = clamp01((T - 0.95) / 1.35), rag = seg(2.25, 2.45, T), { rig, t } = this;
    this.heat = damp(this.heat, T < 0.95 ? 1.1 : 0, 3, dt); this.steam = damp(this.steam, T < 2.2 ? 1.6 : 0, 8, dt); this.aim = 0; this.shout = 0;
    this.mood(T < 0.95 ? 'cry' : 'dead'); this.snap = 14;
    const size = 1 + swell * 0.55 - ease.out(loose) * 1.05, wob = Math.sin(t * 34) * 0.03 * swell * (1 - loose);
    rig.scale.set(size * (1.0 + 0.12 * swell) + wob, 0.92 + (size - 0.92) * 0.75 - wob, size * (1.0 + 0.12 * swell) + wob);
    p.arms(0.35, 0.5 + swell * 0.75, 0.25).foot(0, -0.08 * swell, 0, 0).foot(1, 0.08 * swell, 0, 0).j(J.head, 0.2 * swell);
    if (T > 0.8 && T < 0.8 + dt * 1.5) for (let i = 0; i < BUTTONS; i++) { const y = this.root.rotation.y; this.root.getWorldPosition(v); this.bits.launch(i, { x: v.x - Math.sin(y) * 0.45, y: v.y + 0.9 + i * 0.12, z: v.z - Math.cos(y) * 0.45, vx: -Math.sin(y) * 7 + (i - 1) * 2, vy: 3.5 + i, vz: -Math.cos(y) * 7 + (i - 1), life: 1.6, spin: 14 }); }
    if (loose > 0) {
      const a = loose * 15, r = Math.sin(loose * Math.PI) * 1.15;
      rig.position.set(this.flyX * Math.sin(a) * r, Math.sin(Math.min(1, loose * 1.06) * Math.PI) * 2.3 + Math.sin(a * 2.3) * 0.2 * (1 - loose), this.flyZ * (1 - Math.cos(a)) * r * 0.7);
      rig.rotation.set(Math.sin(a * 0.9) * 1.7 * (1 - rag) + rag * 1.5, a * 1.7, Math.cos(a * 1.3) * 1.2 * (1 - rag));
      const w = Math.sin(t * 40) * 0.5 * (1 - rag); p.arms(1 + w, 1.2 - w, 0.3).foot(0, 0, 0.2, w * 0.6).foot(1, 0, 0.2, -w * 0.6);
    }
    if (rag > 0) { rig.scale.set(0.8, 0.62, 0.14 + 0.38 * (1 - rag)); rig.position.y = 0.06; }
    this.ghost(seg(2.6, 2.95, T) * 2.6);
  }
}
export const chief: BuildMob = (scene) => new Chief(scene);
