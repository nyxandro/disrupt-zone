/** Эйчарка: розовый костюм, улыбка, от которой холодно, штамп в руке и папка в рост «МЫ ВАМ ПЕРЕЗВОНИМ» вместо щита. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { MOB } from '../../../../shared/story/mobs';
import { label } from './atlas';
import { smooth, type SkinFn } from './sculpt';
import { HeadShape, ball, bead, cyl, loft, tube, type P3 } from './shapes';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Person, SIDES, chrome, cloth, gold, leaf, slabOf, suf, vinyl } from './figure';
import { J } from './pose';
import { Puppet, beat, seg, type PersonPlan } from './puppet';

/** Осколки папки: вместе — целый лист с окошком. Координаты от пола, лицом к -Z. */
const SHARDS: readonly (readonly (readonly [number, number])[])[] = [
  [[-0.6, 1.69], [0.6, 1.69], [0.3, 1.63], [-0.3, 1.63]], [[-0.6, 1.69], [-0.3, 1.63], [-0.3, 1.37], [-0.6, 1.1]], [[0.6, 1.69], [0.3, 1.63], [0.3, 1.37], [0.6, 0.98]],
  [[-0.3, 1.63], [0.3, 1.63], [0.3, 1.37], [-0.3, 1.37]],
  [[-0.6, 1.1], [-0.3, 1.37], [0.05, 1.37], [-0.05, 0.86], [-0.6, 0.72]], [[0.05, 1.37], [0.3, 1.37], [0.6, 0.98], [0.6, 0.62], [-0.05, 0.86]],
  [[-0.6, 0.72], [-0.05, 0.86], [-0.12, 0.4], [-0.6, 0.3]], [[-0.05, 0.86], [0.6, 0.62], [0.6, 0.24], [0.12, 0.03], [-0.12, 0.4]], [[-0.6, 0.3], [-0.12, 0.4], [0.12, 0.03], [-0.6, 0.03]], [[0.6, 0.24], [0.6, 0.03], [0.12, 0.03]],
];
const GLASS = 3, PAPERS = 6, SHIELD_Z = -0.6;
const CENTERS = SHARDS.map((p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] as const);
const HANDLE: P3 = [-0.06, 1.02, 0.12];

function plan(): PersonPlan {
  const b = new Person({ hips: 0.93, spine: 1.03, chest: 1.19, neck: 1.42, head: 1.475, shoulderX: 0.222, shoulderY: 1.345, elbowY: 1.085, handY: 0.845, hipX: 0.082, hipY: 0.89, kneeY: 0.5, footY: 0.135 });
  const { s, atlas } = b, skin = vinyl('#f7cba9', 0.46), suit = cloth('#ff5aa5', 0.7), dark = cloth('#d43a80', 0.75), hair = vinyl('#ffb92e', 0.45), stocking = vinyl('#b5717c', 0.5);
  const art = atlas.add(512, 708, (g, w, h) => {
    g.fillStyle = '#ffb3d3'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8dbd'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 18, w, 18); g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
    // Лист с приговором.
    g.save(); g.translate(w / 2, h * 0.6); g.rotate(-0.02); g.fillStyle = '#e8a9c4'; g.fillRect(-206, -240, 424, 494); g.fillStyle = '#fffdf8'; g.fillRect(-212, -250, 424, 494);
    label(g, 'МЫ ВАМ', 0, -196, 78, '#2a2745', 390); label(g, 'ПЕРЕЗВОНИМ', 0, -118, 72, '#2a2745', 400);
    g.fillStyle = '#c9c4d6'; for (let i = 0; i < 5; i++) g.fillRect(-20, -52 + i * 30, 200 - (i % 3) * 38, 11);
    g.fillStyle = '#cfe6ff'; g.fillRect(-186, -62, 138, 152); g.fillStyle = '#f0b98f'; g.beginPath(); g.arc(-117, 12, 44, 0, 7); g.fill(); g.fillRect(-150, 60, 66, 30); g.fillStyle = '#6b4a2f'; g.beginPath(); g.arc(-117, -4, 46, Math.PI, 0); g.fill();
    g.strokeStyle = '#17131f'; g.lineWidth = 7; for (const x of [-136, -98]) { g.beginPath(); g.moveTo(x - 9, 4); g.lineTo(x + 9, 22); g.moveTo(x + 9, 4); g.lineTo(x - 9, 22); g.stroke(); } g.beginPath(); g.arc(-117, 46, 14, Math.PI, 0); g.stroke();
    g.fillStyle = '#c9c4d6'; for (let i = 0; i < 4; i++) g.fillRect(-186, 116 + i * 28, 360 - (i % 2) * 70, 11);
    g.translate(38, 128); g.rotate(-0.24); g.strokeStyle = g.fillStyle = '#e01b2e'; g.lineWidth = 13; g.strokeRect(-172, -58, 344, 116); g.lineWidth = 4; g.strokeRect(-158, -45, 316, 90); label(g, 'ОТКАЗ', 0, 4, 98, '#e01b2e', 300);
    g.restore();
  });
  const refusal = atlas.add(96, 128, (g, w, h) => { g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c4d6'; for (let i = 0; i < 7; i++) g.fillRect(12, 14 + i * 15, 72 - (i % 3) * 16, 5); g.translate(w / 2, h * 0.62); g.rotate(-0.35); g.strokeStyle = '#e01b2e'; g.lineWidth = 5; g.strokeRect(-40, -17, 80, 34); label(g, 'ОТКАЗ', 0, 1, 26, '#e01b2e', 70); });
  const stampArt = atlas.add(96, 64, (g, w, h) => { g.fillStyle = '#e01b2e'; g.fillRect(0, 0, w, h); label(g, 'ОТКАЗ', w / 2, h / 2, 30, '#ffe3e6', 84); });

  // Голова раньше пиджака: мелочи на холсте встают рядом с папкой.
  const shape = new HeadShape([
    { y: -0.035, rx: 0.075, zf: 0.115, zb: 0.05, p: 2.2 }, { y: 0.0, rx: 0.128, zf: 0.156, zb: 0.09, p: 2.3 }, { y: 0.06, rx: 0.172, zf: 0.176, zb: 0.145, p: 2.3 }, { y: 0.13, rx: 0.188, zf: 0.18, zb: 0.175, p: 2.3 },
    { y: 0.22, rx: 0.188, zf: 0.174, zb: 0.185, p: 2.3 }, { y: 0.29, rx: 0.164, zf: 0.15, zb: 0.165, p: 2.2 }, { y: 0.34, rx: 0.095, zf: 0.09, zb: 0.1 },
  ]);
  const face = {
    shape, eye: { x: 0.078, y: 0.178, r: 0.062, sink: 0.026, sy: 1.12 }, iris: '#12b7a6', irisSize: 0.6, pupil: 0.45, lid: '#ff8fc4', lash: '#2b1626', lashes: true, tongueOut: false,
    brow: { w: 0.092, h: 0.0115, gap: 0.03, color: '#c08a2e', style: 'arch' as const }, mouth: { y: 0.066, w: 0.236, h: 0.085, lip: '#ff1f72', lipSize: 0.0115, lift: 0.011, inside: '#4a0f26' },
    moods: {
      idle: { up: 0.02, low: 0.2, pupil: 0.86, dart: 0.1, open: 0.55, smile: 1.25, teeth: 1, browY: 0.4 },
      smug: { up: 0.42, low: 0.45, open: 0.5, smile: 1.35, teeth: 1, asym: 0.9, dart: 0.1 },
      angry: { up: 0.28, low: 0.4, tilt: 0.4, browY: -0.6, browTilt: 0.75, pupil: 0.6, open: 0.75, smile: 1.1, teeth: 1, dart: 0 },
      pain: { up: 0.6, low: 0.8, open: 0.7, smile: 0.9, teeth: 1, browTilt: -0.4, shake: 0.6, w: 1 },
      shock: { up: 0, low: 0, open: 0.9, smile: 0.5, teeth: 0.6, w: 0.8, pupil: 0.6, browY: 1 },
      dead: { cross: 0, up: 0.0, low: 0.0, pupil: 0.4, open: 0.75, smile: 1.6, teeth: 1, w: 1.12, out: 0 },
    },
  };
  b.throat(skin, 0.05);
  b.skull(shape, { skin: '#f7cba9', mouthY: 0.06, blush: '#ff4f8b', blushK: 0.75 });
  s.add(ball(7), skin, { bone: 'head', at: [0, 0.125, shape.front(0, 0.125) - 0.01], scale: [0.017, 0.02, 0.022] });
  const rest = b.sculptEyes(face);
  // Очки «кошачий глаз».
  for (const q of SIDES) {
    const c = [q * 0.082, 0.176], pts: P3[] = [[-0.07, 0.0], [-0.055, -0.058], [0.02, -0.066], [0.072, -0.026], [0.108, 0.066], [0.02, 0.066], [-0.055, 0.052]].map(([x, y]) => [c[0] + q * x, c[1] + y, Math.min(shape.front(c[0] + q * x, c[1] + y), -0.1) - (0.05 - Math.abs(x) * 0.22)]);
    s.add(tube(pts, 0.0085, { seg: 4, steps: 11, closed: true }), vinyl('#7a1d5a', 0.25), { bone: 'head' });
  }
  s.add(tube([[-0.016, 0.182, -0.215], [0, 0.19, -0.222], [0.016, 0.182, -0.215]], 0.007, { seg: 3, steps: 2, caps: false }), vinyl('#7a1d5a', 0.25), { bone: 'head' });
  // Улей на голове, карандаш и бант.
  s.bone('bun', 'head', [0, 0.27, 0.03]);
  s.add(loft([{ y: -0.02, rx: 0.17, zf: 0.0, zb: 0.182, p: 2.3 }, { y: 0.1, rx: 0.202, zf: 0.045, zb: 0.198, p: 2.3 }, { y: 0.21, rx: 0.204, zf: 0.12, zb: 0.198, p: 2.3 }, { y: 0.29, rx: 0.19, zf: 0.178, zb: 0.185, p: 2.2 }], { seg: 14, sub: 1, top: false, mod: (a) => 1 + 0.02 * Math.sin(a * 9) }), hair, { bone: 'head' });
  s.add(loft([{ y: 0, rx: 0.192, zf: 0.198, zb: 0.17 }, { y: 0.07, rx: 0.196, zf: 0.196, zb: 0.18 }, { y: 0.16, rx: 0.158, zf: 0.152, zb: 0.15 }, { y: 0.24, rx: 0.1, zf: 0.095, zb: 0.1 }], { seg: 14, sub: 1, top: 0.035, bottom: false, mod: (a, v) => 1 + 0.045 * Math.sin(a * 5 + v * 9) }), hair, { bone: 'bun' });
  for (const q of SIDES) s.add(tube([[q * 0.16, 0.02, -0.1], [q * 0.205, -0.07, -0.085], [q * 0.19, -0.16, -0.07], [q * 0.215, -0.2, -0.08]], (t) => 0.036 * (1 - t * 0.7), { seg: 5, steps: 4, caps: 'end' }), hair, { bone: 'bun' });
  s.add(cyl(0.011, 0.011, 0.44, 5), vinyl('#ffb020', 0.5), { bone: 'bun', at: [0.02, 0.14, 0.05], rot: [0.2, 0.3, 1.12] });
  for (const q of SIDES) s.add(ball(6), vinyl('#ff1f72', 0.4), { bone: 'bun', at: [q * 0.058, 0.04, -0.19], scale: [0.058, 0.04, 0.02], rot: [0, 0, q * 0.35] });
  s.add(bead(0), vinyl('#d10f5a', 0.4), { bone: 'bun', at: [0, 0.04, -0.2], scale: 0.026 });
  for (const q of SIDES) s.add(bead(0), gold, { bone: 'head', at: [q * 0.196, 0.06, -0.01], scale: [0.018, 0.026, 0.018] });

  const jacket = atlas.add(1000, 240, (g, w, h) => {
    g.fillStyle = '#ff5aa5'; g.fillRect(0, 0, w, h); const c = w * 0.25;
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c - 78, 0); g.lineTo(c + 78, 0); g.lineTo(c, h * 0.62); g.fill();
    g.fillStyle = '#ff86bd'; g.strokeStyle = '#c42c70'; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(c + k * 74, 0); g.lineTo(c + k * 118, 46); g.lineTo(c + k * 84, 62); g.lineTo(c + k * 92, 84); g.lineTo(c, h * 0.66); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(c, h * 0.64); g.lineTo(c, h); g.stroke();
    g.fillStyle = '#ffc23a'; for (const y of [0.74, 0.9]) { g.beginPath(); g.arc(c + 13, h * y, 9, 0, 7); g.fill(); }
    g.fillStyle = '#f2ecff'; for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; g.beginPath(); g.arc(c + u * 56, 16 + (1 - u * u) * 30, 9, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.fillRect(c + 128, 64, 82, 46); label(g, 'HR ♥', c + 169, 88, 30, '#e01b6a', 74);
    label(g, 'УЛЫБАЙСЯ', w * 0.75, h * 0.4, 48, '#ffd9ea', 260); label(g, 'ИЛИ УВОЛЕН', w * 0.75, h * 0.62, 36, '#ffd9ea', 240);
  });
  b.torso([
    { y: 0.9, rx: 0.186, zf: 0.142, zb: 0.158, p: 2.2 }, { y: 0.96, rx: 0.168, zf: 0.126, zb: 0.138, p: 2.2 }, { y: 1.05, rx: 0.136, zf: 0.108, zb: 0.108, p: 2.2 }, { y: 1.15, rx: 0.156, zf: 0.142, zb: 0.112, p: 2.2 },
    { y: 1.235, rx: 0.176, zf: 0.152, zb: 0.118, p: 2.3 }, { y: 1.33, rx: 0.17, zf: 0.108, zb: 0.112, p: 2.3 }, { y: 1.4, rx: 0.075, zf: 0.066, zb: 0.074 },
  ], cloth('#ffffff', 0.7), { region: jacket, seg: 16, sub: 1, bottom: 0 });
  // Юбка-карандаш тянется за коленями.
  const skirt: SkinFn = (p) => ['hips', p.x < 0 ? 'hipL' : 'hipR', smooth(0.88, 0.6, p.y) * 0.85];
  b.torso([{ y: 0.56, rx: 0.162, zf: 0.11, zb: 0.11, p: 2.5 }, { y: 0.66, rx: 0.168, zf: 0.118, zb: 0.12, p: 2.3 }, { y: 0.78, rx: 0.178, zf: 0.132, zb: 0.152, p: 2.2 }, { y: 0.92, rx: 0.164, zf: 0.122, zb: 0.142, p: 2.2 }], dark, { seg: 14, sub: 1, top: false, bottom: 0, skin: skirt });

  for (const side of SIDES) {
    const k = suf(side);
    b.limb('arm', side, [[0, 0.078], [-0.09, 0.07], [-0.22, 0.052], [-0.28, 0.052], [-0.36, 0.05], [-0.41, 0.057]], suit);
    s.add(loft([{ y: 0.015, rx: 0.045, zf: 0.045 }, { y: 0.05, rx: 0.05, zf: 0.05 }], { seg: 8, sub: 1, top: false, bottom: 0 }), vinyl('#ffffff', 0.6), { bone: `hand${k}` });
    b.paw(side, skin, { k: 1.08, grip: true, nail: vinyl('#ff1f72', 0.2) });
    b.limb('leg', side, [[-0.24, 0.062], [-0.33, 0.06], [-0.4, 0.056], [-0.5, 0.06], [-0.62, 0.045], [-0.74, 0.036]], stocking, { top: 0, seg: 8 });
    // Туфли на шпильке.
    const bone = `foot${k}`, shoe = vinyl('#ff1f72', 0.22);
    s.add(loft([{ y: -0.133, rx: 0.045, zf: 0.17, zb: -0.02, p: 2.2 }, { y: -0.11, rx: 0.05, zf: 0.168, zb: 0.02, p: 2.1 }, { y: -0.07, rx: 0.046, zf: 0.11, zb: 0.066 }, { y: -0.025, rx: 0.044, zf: 0.045, zb: 0.07 }], { seg: 9, sub: 1, top: 0, bottom: 0 }), shoe, { bone });
    s.add(cyl(0.018, 0.009, 0.1, 5), gold, { bone, at: [0, -0.087, 0.052], rot: [-0.12, 0, 0] });
  }
  // Штамп в правой руке.
  s.bone('stamp', 'handR', [0, -0.115, 0]);
  const wood = vinyl('#8a4b2b', 0.35);
  s.add(loft([{ y: -0.04, rx: 0.021, zf: 0.021 }, { y: 0.05, rx: 0.026, zf: 0.026 }, { y: 0.095, rx: 0.04, zf: 0.04 }], { seg: 8, sub: 1, top: 0.025, bottom: false }), wood, { bone: 'stamp', rot: [Math.PI / 2, 0, 0] });
  s.add(gBox(0.19, 0.12, 0.05, 0.015, 1), chrome, { bone: 'stamp', at: [0, 0, -0.06] });
  s.add(slabOf([[-0.09, -0.055], [0.09, -0.055], [0.09, 0.055], [-0.09, 0.055]], 0.02, [-0.09, -0.055, 0.09, 0.055]).front, vinyl('#ffffff', 0.5), { bone: 'stamp', at: [0, 0, -0.08], region: stampArt });

  // Папка: каждый осколок на своей косточке.
  const bits: string[] = [], back = cloth('#ff8dbd', 0.6);
  SHARDS.forEach((p, i) => {
    const [cx, cy] = CENTERS[i], bone = s.bone(`shard${i}`, null, [0, 0, 0]), at: P3 = [-cx, -cy, 0], cut = slabOf(p, 0.045, [-0.6, 0.03, 0.6, 1.69]);
    bits.push(bone);
    if (i === GLASS) { s.add(cut.front, { color: '#d8f4ff', rough: 0.22, metal: 2 }, { bone, at }); return; }
    s.add(cut.front, cloth('#ffffff', 0.55), { bone, at, region: art }); s.add(cut.rest, back, { bone, at });
  });
  s.add(gBox(0.34, 0.07, 0.075, 0.02, 1), chrome, { bone: 'shard0', at: [0, 0.045, 0] });
  s.add(tube([[-0.14, 0.14, 0.02], [-0.14, 0.14, 0.12], [-0.14, -0.12, 0.12], [-0.14, -0.12, 0.02]], 0.018, { seg: 4, steps: 6, caps: false }), chrome, { bone: 'shard4', at: [HANDLE[0] + 0.14 - CENTERS[4][0], HANDLE[1] - CENTERS[4][1], 0] });
  for (let i = 0; i < PAPERS; i++) { bits.push(s.bone(`paper${i}`, null, [0, 0, 0])); s.add(leaf(0.2, 0.27, 0.012), cloth('#ffffff', 0.7), { bone: `paper${i}`, region: refusal }); }

  return {
    body: b, face, rest, rim: '#ff4fa3', height: 1.85, bits,
    gait: { cycle: 0.95, speed: 1.9, wide: 0.055, toes: 0.06, lift: 0.07, bounce: 0.03, sway: 0.045, roll: 0.09, lean: 0.06 },
    jiggles: [{ bone: 'bun', tip: [0, 0.22, 0], stiffness: 190, damping: 6, limit: 0.3 }],
  };
}

const e = new THREE.Euler(), p3 = new THREE.Vector3();

/** Бросок отказа: первый через столько секунд, дальше очередью. */
const THROW_AT = 0.5, THROW_EVERY = 0.15;

class Hr extends Puppet {
  private had = false;
  /** Осколки разошлись от попаданий; сколько прошло с потери папки; 1 — папка отведена вбок, чтобы кинуть отказ. */
  private cracks = 0; private lost = 9; private aside = 0; private push = 0;
  private readonly kick = new Spring(0, 260, 13); private readonly raise = new Spring(0, 90, 11);
  private readonly at = new THREE.Vector3(); private readonly turn = new THREE.Quaternion();
  private paperAt = 0;
  constructor(scene: LevelScene) { super('hr', plan, scene); }

  protected perform(dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, act, seed } = this, up = (f.flags & MOB.SHIELD) !== 0, casting = act === ACT.SPECIAL || act === ACT.RECOVER;
    // Щит снят во время броска — это она сама отвела его вбок; в любой другой миг — его сломали.
    if (this.had && !up && !casting) this.shatter();
    if (up && !this.had) { this.had = true; this.cracks = 0; }
    const held = this.had; this.lost += dt;
    this.aside = damp(this.aside, held && !up ? 1 : 0, 13, dt);
    const nod = Math.sin(t * 2.2 + seed);
    // Осанка отличницы: спина прямая, голова игриво набок.
    p.j(J.hips, 0.03).j(J.spine, 0.02).j(J.chest, 0.05).j(J.neck, 0.02).j(J.head, -0.02 + nod * 0.03, 0, 0.14 * Math.sin(t * 0.9 + seed)).hips(0, -0.015, 0);
    p.arm(1, 0.5 + nod * 0.04, 0.16, 1.55, 0.1).j(J.handR, 0.1);
    if (held) p.m(J.spine, -0.08).m(J.chest, -0.04, -0.12).arm(0, 1.0, 0.1, 0.8); else { p.arm(0, 0.15, 0.55, 1.5, -0.5); this.swing(0.3, 0.5, 0.6); }
    this.mood(this.lost < 1 ? 'shock' : held ? (act === ACT.RECOVER ? 'smug' : 'idle') : 'angry');
    let push = 0;
    if (act === ACT.WINDUP) {
      const w = ease.out(clamp01(T / 0.32)), q2 = Math.sin(t * 34) * 0.02 * w; this.snap = 18; this.mood(held ? 'smug' : 'angry');
      if (held) { push = 0.2 * w; p.m(J.spine, 0.2 * w).m(J.chest, 0.08 * w).hips(0, -0.06, 0.12).foot(1, 0, 0, 0.2).add(J.chest, q2, q2, 0); } else p.arm(1, 2.65, 0.42, 1.25).j(J.handR, 0.55).m(J.spine, 0.12 * w, -0.3 * w).m(J.chest, 0.1 * w, -0.25 * w).m(J.head, 0, 0.35 * w, 0.1).add(J.shoulderR, q2, 0, q2).foot(1, 0, 0, 0.14);
    } else if (act === ACT.ATTACK) {
      this.snap = T < 0.2 ? 44 : 12; this.mood('angry');
      if (held) { push = -0.5; p.m(J.hips, -0.12).m(J.spine, -0.3).m(J.head, 0.3).hips(0, -0.09, -0.22).foot(0, 0, 0, -0.34).foot(1, 0, 0, 0.18); } else p.arm(1, 1.35, -0.06, 0.12, 0.15).j(J.handR, -0.5).m(J.hips, -0.05).m(J.spine, -0.25, 0.3).m(J.chest, -0.15, 0.25).m(J.head, 0.18, -0.4).hips(0, -0.05, -0.1);
    } else if (act === ACT.SPECIAL) {
      // Кидает отказ, а со злости — веером.
      const since = beat(T, THROW_AT, THROW_EVERY, this.had ? 1 : 3);
      if (since >= 0 && since < 0.09) { this.snap = 46; this.mood('angry'); p.arm(1, 1.55, 0.0, 0.08, 0.1).j(J.handR, -0.7).m(J.spine, -0.22, 0.32).m(J.chest, -0.12, 0.28).m(J.head, 0.16, -0.4).hips(0, -0.04, -0.1).foot(0, 0, 0, -0.14); } else { const w = ease.out(clamp01(T / 0.3)); this.snap = since < 0 ? 15 : 30; this.mood('smug'); p.arm(1, 2.2, 0.75, 1.75).j(J.handR, 0.6).m(J.spine, 0.12 * w, -0.32 * w).m(J.chest, 0.06, -0.28 * w).m(J.head, 0, 0.42 * w).foot(0, 0, 0.05 * w, -0.08, 0.2); }
    }
    this.push = damp(this.push, push, act === ACT.ATTACK ? 40 : 11, dt);
    if (held) this.carry(dt);
  }
  /** Где стоит папка: вырастает снизу, отыгрывает удары, таранит, отъезжает вбок. Левая рука держит её за скобу. */
  private carry(dt: number): void {
    const { phase, going, stun, t, aside: s } = this, k = this.kick.update(0, dt), lift = this.raise.update(1, dt), a = phase * Math.PI * 2, bob = Math.sin(t * 2.2 + this.seed) * 0.008 + Math.abs(Math.sin(a)) * 0.03 * going;
    this.turn.setFromEuler(e.set(k * 0.22 + (1 - lift) * 0.7 + this.push * 0.35, s * 1.25 + stun * 0.3 * Math.sin(t * 3), Math.sin(a) * 0.03 * going + k * 0.05 + s * 0.1));
    this.at.set(-0.72 * s, bob - stun * 0.12 + 0.04 * s, SHIELD_Z * (1 - s * 0.85) + k * 0.1 + this.push);
    const g = this.pose.grab[0];
    g.at.set(HANDLE[0], HANDLE[1] + 0.08, HANDLE[2] + 0.04).applyQuaternion(this.turn).add(this.at); g.w = clamp01(lift * 1.6 - 0.5); g.pole.set(-0.6, -0.7, 0.5);
  }

  protected override afterPose(): void {
    if (!this.had || this.dead >= 0) return;
    // Осколки расходятся от попаданий, пока держатся вместе.
    const c = this.cracks, lift = this.raise.x, size = Math.max(0.0001, Math.min(1.05, lift) * (1.006 - c * 0.03));
    for (let i = 0; i < SHARDS.length; i++) {
      if (this.bits.busy(i)) continue;
      const b = this.bone(`shard${i}`), [cx, cy] = CENTERS[i], jit = Math.sin(i * 5.3);
      b.position.set(cx * (1 + c * 0.055), (cy + (cy - 0.86) * c * 0.04) * Math.min(1, lift), -Math.abs(jit) * c * 0.05).applyQuaternion(this.turn).add(this.at);
      b.quaternion.copy(this.turn).multiply(rq.setFromEuler(re.set(jit * c * 0.13, Math.cos(i * 3.7) * c * 0.13, Math.sin(i * 7.9) * c * 0.1)));
      b.scale.setScalar(size);
    }
  }
  /** Папка сдалась: осколки в стороны, бумаги веером. */
  private shatter(): void {
    this.had = false; this.lost = 0; this.raise.x = this.raise.v = 0; this.talk(0.8);
    const y = this.root.rotation.y, fx = -Math.sin(y), fz = -Math.cos(y);
    for (let i = 0; i < SHARDS.length; i++) {
      const b = this.bone(`shard${i}`), [cx, cy] = CENTERS[i]; b.getWorldPosition(p3);
      this.bits.launch(i, { x: p3.x, y: p3.y, z: p3.z, vx: fx * (1.5 + (i % 3)) - fz * cx * 6, vy: 2.2 + cy * 1.6, vz: fz * (1.5 + (i % 3)) + fx * cx * 6, life: 1.9 + (i % 4) * 0.18, spin: 5 + (i % 5) * 2 });
    }
    for (let i = 0; i < PAPERS; i++) this.paper(i, 1.1, 2.4);
  }
  private paper(i: number, h: number, up: number): void {
    const a = i * 1.05 + this.t, n = SHARDS.length + i;
    this.root.getWorldPosition(p3);
    this.bits.launch(n, { x: p3.x + Math.cos(a) * 0.3, y: p3.y + h, z: p3.z + Math.sin(a) * 0.3, vx: Math.cos(a) * 2.6, vy: up + (i % 3), vz: Math.sin(a) * 2.6, life: 2 + (i % 3) * 0.3, spin: 4, flutter: 0.75 });
  }
  protected override onAct(act: number): void { if (act === ACT.ATTACK || act === ACT.SPECIAL) this.talk(0.6); }
  protected override onPlay(what: string): void {
    if (what === 'shield') { this.kick.kick(7); this.cracks = Math.min(1, this.cracks + 0.09); } else if (what === 'shieldBreak' && this.had) this.shatter();
  }

  protected onDie(): number { if (this.had) this.shatter(); this.paperAt = 0.3; this.mood('shock'); return 3; }
  protected dying(_dt: number, T: number): void {
    // Закружилась, рассыпалась на отказы; улыбка висит дольше всех, как у того кота.
    const p = this.pose, spin = seg(0.25, 1.5, T);
    this.mood(T < 0.35 ? 'shock' : 'dead'); this.snap = 14;
    if (T < 0.35) p.arms(1.5, 0.3, 2.1, 0.3).j(J.spine, 0.15); else p.arms(0.2, 1.7 + spin * 0.6, 0.35).j(J.chest, 0.15).foot(1, -0.05, 0.3 * (1 - seg(1.2, 1.5, T)), 0.05, -0.8);
    this.rig.rotation.y = ease.inOut(spin) * Math.PI * 6; this.rig.position.y = Math.sin(spin * Math.PI) * 0.22;
    if (T > this.paperAt && T < 1.3) { const i = this.bits.free(); if (i >= SHARDS.length) this.paper(i - SHARDS.length, 0.8 + T * 0.6, 1.6); this.paperAt = T + 0.11; }
    const gone = seg(0.85, 1.5, T) * 2.6, fall = clamp01((T - 2.25) / 0.35);
    this.ghost(gone, seg(2.7, 2.95, T) * 2.6);
    if (T > 1.5) { this.rig.position.y = T < 2.25 ? Math.sin((T - 1.5) * 9) * 0.025 : -1.5 * ease.in(fall) + (fall >= 1 ? Math.abs(Math.sin((T - 2.6) * 16)) * 0.06 * Math.max(0, 1 - (T - 2.6) * 4) : 0); this.rig.rotation.z = fall * 0.5; }
  }
}
const rq = new THREE.Quaternion(), re = new THREE.Euler();

export const hr: BuildMob = (scene) => new Hr(scene);
