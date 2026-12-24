/** Стажёр-зомби: сутулый, руки вперёд, рюкзак, бейдж, кружка остывшего кофе и ни одной мысли в глазах. */
import type * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { label } from './atlas';
import { HeadShape, ball, bead, cap, loft, ringGeo, tube, type P3 } from './shapes';
import { clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Person, SIDES, bump, cloth, rect, slabOf, suf, tint, vinyl } from './figure';
import { J } from './pose';
import { Puppet, prepare, seg, type PersonPlan } from './puppet';

/** Толпа не должна быть из близнецов: рубашка, волосы, рюкзак, кожа. */
const LOOKS = [
  { shirt: '#a9c3ea', hair: '#6b4a2f', pack: '#ff7a2e', skin: '#b7c892', style: 0 },
  { shirt: '#e8c87a', hair: '#d8642c', pack: '#2f9dff', skin: '#a9c4a0', style: 1 },
  { shirt: '#e79ab8', hair: '#2b2a3d', pack: '#63c24a', skin: '#c3cc9c', style: 2 },
] as const;
const DROPS = 4;

function plan(look: (typeof LOOKS)[number]): PersonPlan {
  const b = new Person({ hips: 0.8, spine: 0.91, chest: 1.06, neck: 1.285, head: 1.335, shoulderX: 0.225, shoulderY: 1.215, elbowY: 0.945, handY: 0.695, hipX: 0.1, hipY: 0.77, kneeY: 0.43, footY: 0.095 });
  const { s, atlas } = b, skin = vinyl(look.skin, 0.5), shirt = cloth(look.shirt, 0.85), pants = cloth('#4a5168', 0.85);

  const print = atlas.add(900, 420, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    // Мятая ткань: заломы веером от пуговиц и под мышками.
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = (i * 137.5) % w, y = (i * 71.3) % h, a = Math.sin(i * 2.4) * 0.9, l = 24 + (i % 5) * 13; g.strokeStyle = i % 2 ? 'rgba(70,84,120,.2)' : 'rgba(255,255,255,.9)'; g.lineWidth = 2 + (i % 3) * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 6, y + Math.sin(a) * l * 0.5 - 7, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const cx = w * 0.25;
    // Застёгнуто не на ту пуговицу.
    g.strokeStyle = 'rgba(60,70,110,.45)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 22, 0); g.lineTo(cx - 8, h); g.moveTo(cx + 24, 0); g.lineTo(cx + 34, h); g.stroke();
    for (let i = 0; i < 5; i++) { g.fillStyle = '#5b6687'; g.beginPath(); g.arc(cx + 6 + (i % 2 ? 12 : -6), 60 + i * 78, 8, 0, 7); g.fill(); }
    // Карман, ручка и чернильная клякса; кофе на животе.
    g.fillStyle = 'rgba(70,84,130,.16)'; g.fillRect(cx + 66, 118, 74, 84); g.fillStyle = '#2f57d8'; g.fillRect(cx + 112, 88, 11, 52); g.beginPath(); g.arc(cx + 104, 196, 17, 0, 7); g.arc(cx + 116, 214, 9, 0, 7); g.fill();
    g.fillStyle = 'rgba(112,66,26,.75)'; for (const [x, y, r] of [[-58, 262, 34], [-88, 290, 20], [-34, 300, 18], [-62, 322, 12], [-60, 350, 7]]) { g.beginPath(); g.arc(cx + x, y, r, 0, 7); g.fill(); }
  });
  b.torso([
    { y: 0.69, rx: 0.205, zf: 0.15, zb: 0.145, p: 2.4 }, { y: 0.78, rx: 0.188, zf: 0.122, zb: 0.12, p: 2.4 }, { y: 0.9, rx: 0.164, zf: 0.122, zb: 0.112, p: 2.4 }, { y: 1.03, rx: 0.176, zf: 0.122, zb: 0.122, p: 2.5 },
    { y: 1.14, rx: 0.194, zf: 0.12, zb: 0.136, p: 2.5 }, { y: 1.225, rx: 0.176, zf: 0.1, zb: 0.13, p: 2.3 }, { y: 1.285, rx: 0.086, zf: 0.074, zb: 0.09 },
  ], shirt, { region: print, seg: 16, sub: 1, bottom: false, mod: (a, v) => (v < 0.02 ? 1 + 0.07 * Math.sin(a * 3 + 1) : 1) });
  b.torso([{ y: 0.655, rx: 0.12, zf: 0.09, zb: 0.1, p: 2.4 }, { y: 0.71, rx: 0.156, zf: 0.112, zb: 0.112, p: 2.5 }, { y: 0.8, rx: 0.156, zf: 0.108, zb: 0.106, p: 2.5 }], pants, { seg: 12, sub: 1, top: false, bottom: 0.02 });
  // Воротник и галстук, съехавший за плечо.
  s.add(ringGeo(0.088, 0.02, 12, 4), shirt, { bone: 'chest', at: [0, 0.222, 0.002], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.05, 1, 1.5] });
  s.bone('tie', 'chest', [0.012, 0.18, -0.104]);
  s.add(bead(0), vinyl('#c8323f', 0.6), { bone: 'tie', scale: [0.027, 0.024, 0.02] });
  s.add(tube([[0, -0.01, 0], [0.02, -0.09, -0.016], [0.05, -0.19, -0.012]], (t) => 0.018 + 0.02 * t, { seg: 4, steps: 4, flat: 0.3, caps: 'end' }), vinyl('#c8323f', 0.6), { bone: 'tie' });

  for (const side of SIDES) {
    const k = suf(side);
    b.limb('arm', side, [[0, 0.072], [-0.12, 0.074], [-0.24, 0.063], [-0.3, 0.063], [-0.4, 0.061], [-0.46, 0.066]], shirt);
    s.add(loft([{ y: -0.02, rx: 0.036, zf: 0.036 }, { y: 0.07, rx: 0.042, zf: 0.042 }], { seg: 7, sub: 1, top: false, bottom: false }), skin, { bone: `hand${k}` });
    b.paw(side, skin, { k: 1.18, fingers: 4, grip: side > 0, long: 1.12 });
    b.limb('leg', side, [[0, 0.086], [-0.1, 0.092], [-0.22, 0.083], [-0.34, 0.08], [-0.46, 0.074], [-0.585, 0.082]], pants);
    // Носки разные.
    s.add(loft([{ y: 0.03, rx: 0.052, zf: 0.052 }, { y: 0.115, rx: 0.056, zf: 0.058 }], { seg: 8, sub: 1, top: false, bottom: false }), cloth(side < 0 ? '#ff8a2a' : '#4fd17a', 0.9), { bone: `foot${k}` });
    b.boot(side, vinyl('#e9e6df', 0.6), vinyl('#c9462f', 0.6), { k: 1.06, shaft: 0.1 });
  }

  // Рюкзак на лямках.
  s.bone('pack', 'chest', [0, 0.02, 0.135]);
  s.add(loft([{ y: -0.2, rx: 0.13, zf: 0.05, zb: 0.09, p: 3 }, { y: -0.14, rx: 0.148, zf: 0.05, zb: 0.125, p: 3 }, { y: 0.06, rx: 0.142, zf: 0.05, zb: 0.12, p: 3 }, { y: 0.15, rx: 0.11, zf: 0.05, zb: 0.08, p: 2.6 }], { seg: 12, sub: 1, top: 0.02, bottom: 0.02 }), cloth(look.pack, 0.7), { bone: 'pack' });
  s.add(gBox(0.19, 0.13, 0.05, 0.02, 1), cloth('#2b2a38', 0.8), { bone: 'pack', at: [0, -0.09, 0.125] });
  s.add(gBox(0.045, 0.2, 0.008, 0), vinyl('#ffd23f', 0.5), { bone: 'pack', at: [0.07, 0.2, 0.05], rot: [0, 0, -0.25] });
  for (const side of SIDES) s.add(tube([[side * 0.1, 0.19, 0.12], [side * 0.115, 0.205, 0.02], [side * 0.118, 0.13, -0.11], [side * 0.13, 0.0, -0.112], [side * 0.165, -0.08, 0.02]], 0.017, { seg: 4, steps: 6, flat: 0.4, caps: false }), cloth(look.pack, 0.7), { bone: 'chest' });

  // Бейдж на шнурке — крупнее жизни, чтобы читался.
  const card = atlas.add(200, 250, (g, w, h) => {
    g.fillStyle = '#fbfbff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3b47'; g.fillRect(0, 0, w, 74); label(g, 'СТАЖЁР', w / 2, 39, 46, '#fff', w - 14);
    g.fillStyle = look.skin; g.beginPath(); g.arc(w / 2, 142, 44, 0, 7); g.fill(); g.fillStyle = look.hair; g.beginPath(); g.arc(w / 2, 122, 44, Math.PI, 0); g.fill();
    g.strokeStyle = '#17131f'; g.lineWidth = 7; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + k * 18 - 8, 136); g.lineTo(w / 2 + k * 18 + 8, 152); g.moveTo(w / 2 + k * 18 + 8, 136); g.lineTo(w / 2 + k * 18 - 8, 152); g.stroke(); }
    label(g, 'ЗА ОПЫТ', w / 2, 218, 34, '#3a3d4d', w - 20);
  });
  s.bone('badge', 'chest', [-0.02, 0.06, -0.135]);
  for (const x of SIDES) s.add(tube([[x * 0.078, 0.165, 0.035], [x * 0.055, 0.08, 0.0], [0, 0, 0]], 0.0075, { seg: 3, steps: 3, flat: 0.5, caps: false }), vinyl('#ff3b47', 0.5), { bone: 'badge' });
  const { front, rest } = slabOf(rect(0.145, 0.18, 0, -0.1), 0.012, [-0.0725, -0.19, 0.0725, -0.01]);
  s.add(front, vinyl('#ffffff', 0.35), { bone: 'badge', region: card, at: [0, 0, -0.008] }); s.add(rest, vinyl('#dfe3ee', 0.35), { bone: 'badge', at: [0, 0, -0.008] });

  // Кружка с холодным кофе.
  s.bone('mug', 'handR', [-0.004, -0.125, -0.075]);
  s.add(loft([{ y: -0.065, rx: 0.052, zf: 0.052 }, { y: 0.065, rx: 0.056, zf: 0.056 }], { seg: 12, sub: 1, bottom: 0, top: false }), vinyl('#f7f4ec', 0.3), { bone: 'mug' });
  s.add(cap(10, 1.571), vinyl('#4a2a14', 0.15), { bone: 'mug', at: [0, 0.045, 0], scale: [0.053, 0.008, 0.053] });
  s.add(ringGeo(0.036, 0.011, 9, 4), vinyl('#ff3b47', 0.35), { bone: 'mug', at: [0, 0, 0.062], rot: [0, Math.PI / 2, 0] });
  s.add(loft([{ y: -0.02, rx: 0.0545, zf: 0.0545 }, { y: 0.02, rx: 0.056, zf: 0.056 }], { seg: 12, sub: 1, bottom: false, top: false }), vinyl('#ff3b47', 0.35), { bone: 'mug' });
  const bits: string[] = [];
  for (let i = 0; i < DROPS; i++) { bits.push(s.bone(`drop${i}`, null, [0, 0, 0])); s.add(bead(0), vinyl('#5a3214', 0.12), { bone: `drop${i}`, scale: 0.026 + 0.008 * (i % 3) }); }
  for (let i = 0; i < 3; i++) {
    bits.push(s.bone(`zed${i}`, null, [0, 0, 0]));
    for (const [x, y, w, a] of [[0, 0.075, 0.13, 0], [0, 0, 0.17, 0.95], [0, -0.075, 0.13, 0]]) s.add(gBox(w, 0.032, 0.03, 0), vinyl('#ffffff', 0.4), { bone: `zed${i}`, at: [x, y, 0], rot: [0, 0, a] });
  }

  // Голова: вытянутая, щёки ввалились, под глазами чернота.
  const shape = new HeadShape([
    { y: -0.03, rx: 0.09, zf: 0.12, zb: 0.05, p: 2.4 }, { y: 0.0, rx: 0.135, zf: 0.155, zb: 0.09, p: 2.5 }, { y: 0.06, rx: 0.166, zf: 0.17, zb: 0.145, p: 2.4 }, { y: 0.14, rx: 0.186, zf: 0.176, zb: 0.175, p: 2.4 },
    { y: 0.22, rx: 0.19, zf: 0.174, zb: 0.185, p: 2.4 }, { y: 0.29, rx: 0.166, zf: 0.15, zb: 0.165, p: 2.3 }, { y: 0.34, rx: 0.095, zf: 0.09, zb: 0.1 },
  ]);
  b.throat(skin, 0.058);
  b.skull(shape, { skin: look.skin, mouthY: 0.05, blush: '#8fa06a', paint: (x, y, z, out) => {
    const front = clamp01((-z - 0.03) * 12), ax = Math.abs(x);
    tint(out, '#5e4a72', 0.75 * front * bump(ax, 0.082, 0.05) * bump(y, 0.135, 0.045)); tint(out, '#7e9468', 0.6 * front * bump(ax, 0.135, 0.035) * bump(y, 0.06, 0.04));
  } });
  b.ears(0.186, 0.14, 0.01, skin, vinyl('#8d9a6a'), 1.15);
  s.add(ball(8), skin, { bone: 'head', at: [0, 0.105, shape.front(0, 0.105) - 0.014], scale: [0.024, 0.034, 0.03], rot: [0.2, 0, 0] });
  const hair = cloth(look.hair, 0.9), top = (pts: P3[], r: number) => s.add(tube(pts, (t) => r * (1 - t * 0.85), { seg: 4, steps: 2, caps: false }), hair, { bone: 'hair' });
  s.bone('hair', 'head', [0, 0.26, 0.02]);
  s.add(loft([{ y: -0.1, rx: 0.186, zf: -0.03, zb: 0.182, p: 2.4 }, { y: 0.0, rx: 0.2, zf: 0.1, zb: 0.19, p: 2.4 }, { y: 0.06, rx: 0.182, zf: 0.168, zb: 0.18, p: 2.3 }, { y: 0.115, rx: 0.1, zf: 0.1, zb: 0.11 }], { seg: 13, sub: 1, top: 0.012, bottom: false, mod: (a) => 1 + 0.04 * Math.sin(a * 7) }), hair, { bone: 'hair' });
  if (look.style === 0) for (const [x, z, a] of [[-0.09, -0.12, -0.9], [0.0, -0.14, 0.2], [0.1, -0.1, 0.9], [-0.12, 0.03, -1.1], [0.05, 0.04, 0.3], [0.13, 0.05, 1.2], [0, 0.14, 0]]) top([[x, 0.05, z], [x + a * 0.05, 0.15, z * 1.25], [x + a * 0.13, 0.19, z * 1.6]], 0.052);
  else if (look.style === 1) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.055; s.add(bead(0), hair, { bone: 'hair', at: [Math.cos(a) * r * 1.15, 0.13 - r * 0.5, Math.sin(a) * r], scale: 0.075 }); }
  else { top([[0, 0.09, 0.05], [0, 0.22, 0.06], [0.03, 0.3, 0.1]], 0.05); s.add(bead(0), hair, { bone: 'hair', at: [0, 0.14, 0.05], scale: 0.05 }); for (const k of SIDES) top([[k * 0.13, 0.04, -0.1], [k * 0.19, 0.0, -0.13], [k * 0.2, -0.12, -0.12]], 0.05); }

  const face = {
    shape, eye: { x: 0.082, y: 0.168, r: 0.062, sink: 0.028, sx: 1.05 }, iris: '#c4d2c8', ring: '#7d8f8a', dark: '#3d4a4c', pupil: 0.3, irisSize: 0.46, whites: '#f4efd2', lid: '#8c8a7c', lash: '#4b3a55', tears: true,
    brow: { w: 0.1, h: 0.012, gap: 0.016, color: look.hair, style: 'flat' as const }, mouth: { y: 0.045, w: 0.125, h: 0.1, lip: '#7f8a63', lipSize: 0.008, lift: 0.009, inside: '#2c1322' },
    moods: {
      idle: { up: 0.36, low: 0.16, pupil: 0.8, dart: 0.12, open: 0.5, smile: -0.35, skew: 0.5, tongue: 1, out: 0.75, w: 0.9, browTilt: -0.35, asym: 0.4 },
      angry: { up: 0.08, low: 0.1, pupil: 0.55, open: 1.25, smile: -0.2, teeth: 0.3, tongue: 1, out: 0.5, w: 1.05, browTilt: 0.2, browY: 0.6, dart: 0 },
      dead: { up: 1, low: 0.42, cross: 0, pupil: 1, open: 0.3, smile: 0.95, w: 1.15, out: 0, tongue: 0.4, browY: 0.7, browTilt: -0.4, skew: 0 },
      laugh: { up: 0, low: 0.3, open: 0.9, smile: 1, w: 1.35, browY: 1.1, pupil: 1.25 },
    },
  };
  const eyes = b.sculptEyes(face);
  return {
    body: b, face, rest: eyes, rim: '#6f8f4a', height: 1.7, bits, squint: 0.2,
    gait: { cycle: 1.5, speed: 3.4, wide: 0.11, toes: 0.2, lift: 0.12, bounce: 0.05, sway: 0.045, roll: 0.13, lean: 0.24, drag: 0.55 },
    jiggles: [
      { bone: 'badge', tip: [0, -0.15, 0], stiffness: 90, damping: 4, limit: 0.7 }, { bone: 'tie', tip: [0.03, -0.18, 0], stiffness: 110, damping: 5, limit: 0.8 },
      { bone: 'hair', tip: [0, 0.2, 0], stiffness: 260, damping: 7, limit: 0.35 }, { bone: 'pack', tip: [0, -0.1, 0.1], stiffness: 220, damping: 7, limit: 0.3 },
    ],
  };
}

class Intern extends Puppet {
  private readonly side = Math.random() < 0.5 ? 1 : -1;
  private readonly high = 0.8 + Math.random() * 0.4;
  private zz = 0; private steady = 1; private readonly mug: THREE.Object3D;
  constructor(scene: LevelScene) {
    const v = Math.floor(Math.random() * LOOKS.length);
    LOOKS.forEach((l, i) => prepare(`intern${i}`, () => plan(l)));
    super(`intern${v}`, () => plan(LOOKS[v]), scene);
    this.mug = this.bone('mug');
  }
  protected perform(_dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, going, seed } = this, lurch = Math.sin(t * 2.1 + seed), moan = Math.sin(t * 1.3 + seed * 2);
    // Сутулится, голова набок, руки тянутся сами; на ходу одна выше другой.
    p.j(J.hips, -0.06, 0, 0).j(J.spine, -0.2, 0, lurch * 0.05).j(J.chest, -0.16, 0, lurch * 0.04).j(J.neck, 0.14).j(J.head, 0.22, 0, this.side * (0.2 + 0.08 * moan));
    p.hips(lurch * 0.02, -0.035, 0.03);
    const reach = 0.95 + 0.95 * going, up = this.side * 0.16 * this.high;
    p.arm(0, reach + up + lurch * 0.07, 0.06, 0.45 - 0.25 * going, 0.12).arm(1, reach - up - lurch * 0.09, 0.08, 0.6 - 0.2 * going, 0.12);
    p.j(J.handL, -0.55 + 0.35 * moan, 0, 0).j(J.handR, -0.15, 0, 0);
    p.add(J.shoulderL, Math.sin(this.phase * 6.283) * 0.13 * going, 0, 0).add(J.shoulderR, -Math.sin(this.phase * 6.283) * 0.13 * going, 0, 0);
    this.mood(f.hp < 0.3 ? 'cry' : 'idle');
    if (this.act === ACT.WINDUP) {
      const w = ease.out(clamp01(T / 0.28)), q = Math.sin(t * 38) * 0.03 * w;
      this.snap = 20; this.mood('angry');
      p.m(J.spine, 0.42 * w, -0.35 * w, 0).m(J.chest, 0.2 * w, -0.3 * w, 0).m(J.head, -0.1, 0.4 * w, 0).arm(1, 2.5, 0.62, 0.95, 0).arm(0, 1.55, 0.05, 0.15, 0.1).hips(0, 0.0, 0.08);
      p.j(J.handR, 0.5).add(J.shoulderR, q, 0, q).add(J.head, q, 0, 0);
    } else if (this.act === ACT.ATTACK) {
      this.snap = T < 0.2 ? 42 : 12; this.mood('angry');
      p.m(J.hips, -0.1).m(J.spine, -0.28, 0.3, 0).m(J.chest, -0.16, 0.3, 0).m(J.head, 0.34).arm(1, 1.5, -0.12, 0.15, 0.35).arm(0, 1.0, 0.45, 0.5, 0).hips(0, -0.1, -0.16).foot(0, 0, 0, -0.2);
      p.j(J.handR, -0.7);
    } else if (this.act === ACT.RECOVER) { this.snap = 7; p.m(J.spine, -0.18).m(J.chest, -0.1).arm(1, 0.35, 0.05, 0.3).arm(0, 0.5, 0.1, 0.3); } else if (this.act === ACT.SPECIAL) {
      // «За опыт»: клянчит обеими руками.
      const w = Math.sin(t * 7) * 0.16; p.arms(1.15 + w, -0.1, 1.05, 0.25).m(J.head, 0.15).m(J.spine, -0.12 + w * 0.4); this.mood('cry');
    }
  }
  protected override onAct(act: number): void {
    if (act !== ACT.ATTACK) return;
    this.talk(0.5);
    const m = this.mug; m.updateWorldMatrix(true, false);
    const e = m.matrixWorld.elements, y = this.root.rotation.y;
    for (let i = 0; i < DROPS; i++) this.bits.launch(i, { x: e[12], y: e[13] + 0.05, z: e[14], vx: -Math.sin(y) * (3.5 + i) + Math.sin(i * 9) * 1.2, vy: 1.6 + (i % 2) * 1.4, vz: -Math.cos(y) * (3.5 + i) + Math.cos(i * 7) * 1.2, life: 0.8, spin: 0 });
  }
  protected override afterPose(dt: number): void {
    // Зомби зомби, а кофе бережёт: кружка стоит ровно, пока он ею не замахнулся.
    this.steady = damp(this.steady, this.dead >= 0 || this.act === ACT.WINDUP || this.act === ACT.ATTACK ? 0 : 1, 10, dt);
    this.level(1, this.mug, Math.sin(this.t * 3.1) * 0.08, 0, Math.sin(this.t * 2.3 + this.seed) * 0.1, this.steady);
  }
  protected override spawnPose(T: number): void {
    if (this.falling) { const w = Math.sin(this.t * 26) * 0.4; this.rig.scale.setScalar(ease.out(clamp01(T / 0.2)) + 0.001); this.pose.arms(2.6 + w, 0.7 - w, 0.2).foot(0, 0, 0.12 + w * 0.2, 0).foot(1, 0, 0.12 - w * 0.2, 0); return; }
    // Вылезает из-под пола, как и положено зомби.
    const k = ease.out(clamp01(T / 0.7));
    this.rig.position.y = (k - 1) * 1.75; this.rig.rotation.z = Math.sin(T * 22) * 0.05 * (1 - k); this.rig.scale.setScalar(1);
    this.pose.arms(2.9 - 1.5 * k, 0.2, 0.2);
  }
  protected onDie(): number { this.zz = 0; this.mood('laugh'); return 2.7; }
  protected dying(dt: number, T: number): void {
    // Наконец-то выходной: руки вверх от счастья, потом плашмя на спину и спать.
    const p = this.pose, fall = ease.in(clamp01((T - 0.45) / 0.42)), down = clamp01((T - 0.87) / 0.3), hop = Math.sin(clamp01(T / 0.45) * Math.PI) * 0.22;
    this.mood(T < 0.5 ? 'laugh' : 'dead');
    this.snap = 16;
    const breath = Math.sin(T * 5.2) * down;
    if (T < 0.5) p.arms(2.95, 0.35, 0.1).j(J.head, 0.35).j(J.spine, 0.12); else p.arms(0.62, -0.12, 1.75, 0.55).j(J.head, 0.12).j(J.chest, 0.05 * breath).foot(0, 0, 0, 0, -0.5, 0).foot(1, 0, 0, 0, -0.5, 0);
    const bounce = down > 0 && down < 1 ? Math.sin(down * Math.PI) * 0.1 : 0;
    this.rig.rotation.x = fall * (Math.PI / 2 - bounce); this.rig.position.y = hop + fall * 0.27 + bounce * 0.5;
    this.rig.scale.y = this.rig.scale.x = 1 + breath * 0.025;
    if (down >= 1 && T < 2.1 && (this.zz -= dt) < 0) {
      this.zz = 0.38;
      const h = this.bone('head').matrixWorld.elements;
      for (let k = DROPS; k < this.bits.count; k++) if (!this.bits.busy(k)) { this.bits.launch(k, { x: h[12], y: h[13] + 0.25, z: h[14], vx: 0.25 - 0.2 * (k % 2), vy: 0.75, vz: 0.1, life: 1.1, spin: 0.8, gravity: -0.6 }); break; }
    }
    this.ghost(seg(2.05, 2.65, T) * 2.6);
  }
}
export const intern: BuildMob = (scene) => new Intern(scene);
