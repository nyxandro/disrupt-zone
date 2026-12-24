/** Топ-менеджер: шкаф в костюме в полоску, золото везде, куда лезет, портфель с наличкой; деньги сыплются из него сами. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { label } from './atlas';
import { Person, SIDES, bump, cloth, gold, inside, leaf, lit, star, suf, tint, vinyl } from './figure';
import { J, type Side01 } from './pose';
import { Puppet, beat, seg, type PersonPlan } from './puppet';
import { HeadShape, ball, cap, cyl, loft, ringGeo, tube, type P3 } from './shapes';

const BILLS = 12, FAN_EVERY = 1 / 3;

function plan(): PersonPlan {
  const b = new Person({ hips: 1.17, spine: 1.36, chest: 1.64, neck: 2.0, head: 2.06, shoulderX: 0.485, shoulderY: 1.88, elbowY: 1.485, handY: 1.11, hipX: 0.185, hipY: 1.12, kneeY: 0.63, footY: 0.14 });
  const { s, atlas } = b, SKIN = '#e3a87c', skin = vinyl(SKIN, 0.42), suit = cloth('#2b3563', 0.8), hair = vinyl('#c9ccd6', 0.35), dark = cloth('#222a50', 0.8);

  const coat = atlas.add(1000, 430, (g, w, h) => {
    g.fillStyle = '#2b3563'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,212,255,.38)'; for (let x = 0; x < w; x += 25) g.fillRect(x, 0, 3, h);
    const c = w * 0.25;
    g.fillStyle = '#f4f2fa'; g.beginPath(); g.moveTo(c - 70, 0); g.lineTo(c + 70, 0); g.lineTo(c, h * 0.56); g.fill();
    // Галстук с долларами.
    g.fillStyle = '#ffbf2e'; g.beginPath(); g.moveTo(c - 15, 10); g.lineTo(c + 15, 10); g.lineTo(c + 11, 34); g.lineTo(c + 27, 178); g.lineTo(c, 224); g.lineTo(c - 27, 178); g.lineTo(c - 11, 34); g.fill(); for (let i = 0; i < 4; i++) label(g, '$', c, 66 + i * 40, 32, '#a3570c', 40);
    g.lineJoin = 'round'; for (const k of [-1, 1]) { g.fillStyle = '#1d2446'; g.strokeStyle = '#7d8bd0'; g.lineWidth = 4; g.beginPath(); g.moveTo(c + k * 66, 0); g.lineTo(c + k * 122, 70); g.lineTo(c + k * 92, 88); g.lineTo(c + k * 98, 116); g.lineTo(c, h * 0.6); g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = '#151a36'; g.lineWidth = 5; g.beginPath(); g.moveTo(c + 6, h * 0.58); g.lineTo(c + 26, h); g.stroke();
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { g.fillStyle = '#ffc23a'; g.beginPath(); g.arc(c + k * 42, 268 + i * 56, 12, 0, 7); g.fill(); g.fillStyle = '#a3660c'; g.beginPath(); g.arc(c + k * 42, 268 + i * 56, 5, 0, 7); g.fill(); }
    // Платок в кармане и значок.
    g.fillStyle = '#1d2446'; g.fillRect(c + 128, 150, 70, 14); g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(c + 134, 150); g.lineTo(c + 148, 118); g.lineTo(c + 162, 142); g.lineTo(c + 178, 112); g.lineTo(c + 192, 150); g.fill();
    label(g, 'СИНЕРГИЯ', w * 0.75, h * 0.32, 56, '#ffc23a', 290); label(g, 'ЭТО Я', w * 0.75, h * 0.48, 46, '#ffc23a', 200);
  });
  const rings = [
    { y: 1.05, rx: 0.35, zf: 0.245, zb: 0.235, p: 2.7 }, { y: 1.2, rx: 0.328, zf: 0.25, zb: 0.215, p: 2.7 }, { y: 1.38, rx: 0.325, zf: 0.255, zb: 0.205, p: 2.7 }, { y: 1.56, rx: 0.37, zf: 0.275, zb: 0.232, p: 2.8 },
    { y: 1.74, rx: 0.435, zf: 0.285, zb: 0.255, p: 2.9 }, { y: 1.88, rx: 0.44, zf: 0.232, zb: 0.24, p: 2.7 }, { y: 1.98, rx: 0.28, zf: 0.155, zb: 0.19, p: 2.3 }, { y: 2.03, rx: 0.135, zf: 0.115, zb: 0.13 },
  ], body = new HeadShape(rings);
  b.torso(rings, cloth('#ffffff', 0.8), { region: coat, seg: 18, bottom: 0 });
  b.torso([{ y: 0.93, rx: 0.2, zf: 0.15, zb: 0.16, p: 2.4 }, { y: 1.08, rx: 0.315, zf: 0.215, zb: 0.205, p: 2.5 }], dark, { seg: 12, bottom: 0.03, top: false });
  s.add(ringGeo(0.142, 0.032, 12, 4), cloth('#f4f2fa', 0.6), { bone: 'chest', at: [0, 0.385, 0], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.05, 1, 1.4] });
  // Цепь толщиной с палец.
  const chain: P3[] = Array.from({ length: 9 }, (_, i) => { const u = i / 8 * 2 - 1, y = 1.95 - (1 - u * u) * 0.23, x = u * 0.17; return [x, y - 1.64, (Math.abs(u) > 0.95 ? -0.08 : body.front(x, y)) - 0.018]; });
  s.add(tube(chain, 0.02, { seg: 4, steps: 12, caps: false }), gold, { bone: 'chest' });
  const bill = atlas.add(200, 92, (g, w, h) => {
    g.fillStyle = '#bfe8b4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f7d3b'; g.lineWidth = 7; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2f7d3b'; g.beginPath(); g.ellipse(w / 2, h / 2, 34, 36, 0, 0, 7); g.fill();
    g.fillStyle = '#bfe8b4'; g.beginPath(); g.arc(w / 2, h / 2 - 6, 15, 0, 7); g.fill(); g.fillRect(w / 2 - 22, h / 2 + 12, 44, 14); g.fillStyle = '#1b1a2b'; g.fillRect(w / 2 - 15, h / 2 - 12, 30, 8); label(g, '100', 38, h / 2 + 2, 32, '#1f5a28', 52); label(g, '500', w - 38, h / 2 + 2, 32, '#1f5a28', 52);
  });
  const cash = { color: '#ffffff', rough: 0.75, glow: 0.12 };
  // Из карманов торчат пачки.
  for (const q of SIDES) {
    const n = `wad${suf(q)}`; s.bone(n, 'hips', [q * 0.3, 0.05, -0.15]);
    s.add(gBox(0.15, 0.03, 0.05, 0, 1), dark, { bone: n, at: [0, -0.02, 0], rot: [0, -q * 0.75, 0] });
    for (let i = 0; i < 3; i++) s.add(leaf(0.23, 0.11, 0.008), cash, { bone: n, region: bill, at: [q * 0.012 * i, 0.05 + i * 0.006, -0.018 + i * 0.014], rot: [0.15, -q * 0.75, Math.PI / 2 + (i - 1) * 0.36] });
  }

  for (const side of SIDES) {
    const k = suf(side);
    b.limb('arm', side, [[0, 0.158], [-0.13, 0.165], [-0.3, 0.135], [-0.42, 0.125], [-0.56, 0.122], [-0.68, 0.112]], suit);
    s.add(loft([{ y: 0.0, rx: 0.08, zf: 0.08 }, { y: 0.1, rx: 0.092, zf: 0.092 }], { seg: 9, sub: 1, top: false, bottom: 0 }), cloth('#f4f2fa', 0.6), { bone: `hand${k}` });
    b.paw(side, skin, { k: 1.95, grip: side < 0, fingers: 3 });
    b.limb('leg', side, [[0, 0.165], [-0.14, 0.17], [-0.34, 0.142], [-0.49, 0.13], [-0.72, 0.112], [-0.89, 0.125]], dark);
    b.boot(side, vinyl('#4a2413', 0.18), vinyl('#20100a', 0.5), { k: 1.55, toe: 1.12 });
  }
  // Часы размером с будильник.
  const dial = atlas.add(120, 120, (g, w) => { g.fillStyle = '#fff8dc'; g.fillRect(0, 0, w, w); g.fillStyle = '#a3660c'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 44, w / 2 + Math.sin(a) * 44, 5, 0, 7); g.fill(); } g.strokeStyle = '#1b1a2b'; g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2, 26); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 - 20, 34); g.stroke(); });
  s.add(ringGeo(0.105, 0.026, 11, 4), gold, { bone: 'handR', at: [0, 0.085, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.5] });
  s.add(cyl(0.088, 0.088, 0.045, 12), gold, { bone: 'handR', at: [0.118, 0.085, 0], rot: [0, 0, Math.PI / 2] });
  s.add(leaf(0.115, 0.115), { color: '#ffffff', rough: 0.3, glow: 0.2 }, { bone: 'handR', at: [0.142, 0.085, 0], rot: [0, -Math.PI / 2, 0], region: dial });
  for (const i of [0, 1]) s.add(ringGeo(0.04, 0.014, 7, 3), gold, { bone: 'handR', at: [0.03, -0.2, (i - 0.5) * 0.13], rot: [0, 0, 0.3] });

  // Портфель, который не закрывается.
  const leather = vinyl('#7a3b1e', 0.4);
  s.bone('case', 'handL', [0, -0.2, 0]);
  s.add(tube([[0, 0.0, -0.1], [0, 0.055, -0.07], [0, 0.055, 0.07], [0, 0.0, 0.1]].map(([x, y, z]) => [x, y - 0.045, z] as P3), 0.02, { seg: 5, steps: 6, caps: false }), leather, { bone: 'case' });
  s.add(gBox(0.17, 0.4, 0.58, 0.04, 1), leather, { bone: 'case', at: [0, -0.27, 0] });
  for (const z of [-0.16, 0.16]) for (const x of SIDES) s.add(gBox(0.02, 0.09, 0.06, 0.008, 1), gold, { bone: 'case', at: [x * 0.086, -0.13, z] });
  for (let i = 0; i < 5; i++) s.add(leaf(0.24, 0.11, 0.008), cash, { bone: 'case', region: bill, at: [(i % 2) * 0.05 - 0.025, -0.055, -0.21 + i * 0.105], rot: [0.12 * (i - 2), Math.PI / 2, Math.PI / 2 + (i - 2) * 0.22] });

  const shape = new HeadShape([
    { y: -0.07, rx: 0.17, zf: 0.19, zb: 0.07, p: 3 }, { y: -0.03, rx: 0.226, zf: 0.234, zb: 0.13, p: 3.2 }, { y: 0.05, rx: 0.246, zf: 0.238, zb: 0.19, p: 3 }, { y: 0.14, rx: 0.236, zf: 0.224, zb: 0.225, p: 2.7 },
    { y: 0.24, rx: 0.228, zf: 0.215, zb: 0.235, p: 2.5 }, { y: 0.34, rx: 0.205, zf: 0.19, zb: 0.21, p: 2.4 }, { y: 0.415, rx: 0.12, zf: 0.115, zb: 0.13 },
  ]);
  b.throat(skin, 0.125);
  b.skull(shape, { skin: SKIN, mouthY: 0.035, blush: '#c9694a', blushK: 0.6, paint: (x, y, z, out) => { tint(out, '#b57a55', 0.6 * clamp01(-z * 8) * bump(y, -0.03, 0.055)); tint(out, '#a8623c', 0.7 * clamp01(-z * 8) * bump(Math.abs(x), 0.0, 0.012) * bump(y, -0.045, 0.03)); } });
  b.ears(0.236, 0.17, 0.02, skin, vinyl('#c07a52'), 1.35);
  s.add(ball(8), skin, { bone: 'head', at: [0, 0.145, shape.front(0, 0.145) - 0.022], scale: [0.034, 0.05, 0.05], rot: [0.25, 0, 0] });
  // Седая укладка назад, бакенбарды.
  s.add(loft([{ y: 0.1, rx: 0.238, zf: -0.05, zb: 0.235, p: 2.5 }, { y: 0.24, rx: 0.244, zf: 0.0, zb: 0.255, p: 2.5 }, { y: 0.34, rx: 0.232, zf: 0.19, zb: 0.245, p: 2.4 }, { y: 0.425, rx: 0.175, zf: 0.175, zb: 0.19 }, { y: 0.47, rx: 0.08, zf: 0.09, zb: 0.1 }], { seg: 15, sub: 1, top: 0.01, bottom: false, mod: (a) => 1 + 0.03 * Math.sin(a * 13) }), hair, { bone: 'head' });
  s.bone('quiff', 'head', [0, 0.385, -0.13]);
  for (const x of [-0.09, 0, 0.09]) s.add(tube([[x, 0.0, -0.05], [x * 1.05, 0.075, -0.075], [x * 0.95, 0.115, 0.02], [x * 0.8, 0.09, 0.14]], (t) => 0.056 * (1 - t * 0.6), { seg: 5, steps: 4, caps: 'end' }), hair, { bone: 'quiff' });
  // Сигара из свёрнутой купюры.
  s.bone('cigar', 'jaw', [-0.062, 0.018, shape.front(-0.062, 0.018) + 0.01]);
  s.add(cyl(0.021, 0.021, 0.2, 7), vinyl('#8fd07e', 0.7), { bone: 'cigar', at: [-0.03, 0.012, -0.1], rot: [Math.PI / 2 + 0.12, 0, 0.3] }); s.add(ball(5), lit('#ff6a1a', 1.8), { bone: 'cigar', at: [-0.06, 0.024, -0.2], scale: 0.024 });

  // Золотой парашют — раскрывается, когда всё кончено.
  const silk = atlas.add(512, 96, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f0dca0' : '#e8950c'; g.fillRect((i * w) / 8, 0, w / 8 + 1, h); label(g, '₽', ((i + 0.5) * w) / 8, h * 0.62, 50, i % 2 ? '#b86a06' : '#ffe9b0', 60); } });
  s.bone('chute', 'chest', [0, 0.35, 0.16]);
  const canopy = cap(16, 1.25);
  s.add(canopy, { color: '#e6e6e6', rough: 0.55 }, { bone: 'chute', at: [0, 1.55, 0], scale: [1.35, 0.95, 1.35], region: silk }); s.add(inside(canopy), cloth('#c98a14', 0.8), { bone: 'chute', at: [0, 1.545, 0], scale: [1.34, 0.94, 1.34] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; s.add(tube([[0, 0, 0], [Math.cos(a) * 1.27, 1.85, Math.sin(a) * 1.27]], 0.011, { seg: 3, steps: 1, caps: false }), vinyl('#f4f2fa', 0.6), { bone: 'chute' }); }
  s.bone('spark', null, [0, 0, 0]); s.add(star(), lit('#ffe07a', 3), { bone: 'spark', scale: 0.3 });

  const bits: string[] = [];
  for (let i = 0; i < BILLS; i++) { bits.push(s.bone(`bill${i}`, null, [0, 0, 0])); s.add(leaf(0.26, 0.12, 0.01), cash, { bone: `bill${i}`, region: bill }); }

  const face = {
    shape, eye: { x: 0.098, y: 0.212, r: 0.062, sink: 0.022, sx: 1.08 }, iris: '#3b73c9', irisSize: 0.5, lid: '#c98a62', lash: '#4a3226', tongueOut: false,
    brow: { w: 0.14, h: 0.021, gap: 0.004, color: '#b4b8c4', style: 'bushy' as const, lift: 0.012 }, mouth: { y: 0.034, w: 0.2, h: 0.09, lip: '#b06a4c', lipSize: 0.0095, lift: 0.011, goldTooth: 2 },
    moods: {
      idle: { up: 0.42, low: 0.3, asym: 0.9, smile: 0.7, skew: 0.8, open: 0.2, teeth: 1, dart: 0.5 },
      smug: { up: 0.55, low: 0.5, asym: 1.2, smile: 1, skew: 0.6, open: 0.4, teeth: 1, w: 1.1 },
      angry: { up: 0.18, low: 0.3, tilt: 0.35, browTilt: 0.8, browY: -0.4, smile: -0.4, open: 0.8, teeth: 0.9, w: 1.05, pupil: 0.8 },
      dead: { cross: 0, up: 0.3, low: 0.6, browY: 0.7, browTilt: -0.3, smile: 1.1, open: 0.6, teeth: 1, out: 0, w: 1.1, pupil: 0.9 },
    },
  };
  const rest = b.sculptEyes(face);
  return {
    body: b, face, rest, rim: '#ffc23a', height: 2.55, bits,
    gait: { cycle: 2.05, speed: 2.5, wide: 0.22, toes: 0.26, lift: 0.17, bounce: 0.07, sway: 0.08, roll: 0.11, lean: 0.1 },
    jiggles: [{ bone: 'quiff', tip: [0, 0.1, 0.08], stiffness: 260, damping: 7, limit: 0.3 }, { bone: 'wadL', tip: [0, 0.16, 0], stiffness: 190, damping: 5, limit: 0.5 }, { bone: 'wadR', tip: [0, 0.16, 0], stiffness: 190, damping: 5, limit: 0.5 }],
  };
}

const v = new THREE.Vector3();
type Trick = 'rain' | 'snap' | 'wave';
class Top extends Puppet {
  private trick: Trick = 'rain'; private saidAt = -9; private drip = 0; private next = 0; private stompT = 9; private snapT = 9; private rise = 0; private open = 0;
  private readonly bag: THREE.Object3D; private readonly chute: THREE.Object3D; private readonly spark: THREE.Object3D; private readonly heave = new Spring(0, 120, 12);
  constructor(scene: LevelScene) { super('top', plan, scene); this.bag = this.bone('case'); this.chute = this.bone('chute'); this.spark = this.bone('spark'); this.chute.scale.setScalar(0.0001); this.spark.scale.setScalar(0.0001); }

  protected perform(dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, act, going, seed } = this, slow = Math.sin(t * 1.5 + seed), idle = (1 - going) * seg(0.35, 0.7, Math.sin(t * 0.6 + seed));
    this.stompT += dt; this.snapT += dt;
    // Грудь колесом; когда скучает — смотрит на часы.
    p.j(J.hips, 0.03).j(J.spine, 0.05 + slow * 0.012).j(J.chest, 0.06).j(J.neck, -0.03).j(J.head, -0.04 - idle * 0.25, -idle * 0.35, slow * 0.02).hips(0, -0.03, 0);
    p.arm(1, 0.12 + idle * 0.3, 0.34 - idle * 0.1, 0.4 + idle * 1.05, idle * 0.6).arm(0, 0.02, 0.3, 0.12);
    this.swing(0.5, 0.55, 1); this.gaze = 1 - idle * 0.8;
    this.mood(f.hp < 0.35 ? 'angry' : idle > 0.5 ? 'smug' : 'idle');
    let rate = 0.7;
    if (act === ACT.WINDUP) {
      const w = ease.out(clamp01(T / 0.4)); this.snap = 13; this.mood('smug'); rate = 0.2;
      p.arm(1, 1.35, -0.45, 1.75, 0.75).m(J.hips, 0, 0.12 * w).m(J.spine, 0.08 * w, 0.32 * w).m(J.chest, 0.04, 0.32 * w).m(J.head, 0, -0.55 * w).arm(0, -0.2, 0.55, 0.3).hips(0, -0.07, 0.08).foot(1, 0.02, 0, 0.14);
    } else if (act === ACT.ATTACK) {
      // Сдаёт монеты веером, как карты: взмах наружу — и обратно к груди.
      const since = beat(T, 0, FAN_EVERY, 3), out = since < 0.17; this.snap = out ? 32 : 17; this.mood('angry'); rate = 0.12;
      if (out) p.arm(1, 1.5, 0.55, 0.08, -0.35).j(J.handR, -0.3, 0, 0.4).m(J.hips, -0.05, -0.12).m(J.spine, -0.14, -0.3).m(J.chest, -0.06, -0.3).m(J.head, 0.1, 0.5).hips(0, -0.07, -0.1); else p.arm(1, 1.3, -0.35, 1.5, 0.65).m(J.spine, 0, 0.2).m(J.chest, 0, 0.2).m(J.head, 0, -0.35).hips(0, -0.05, 0);
      p.arm(0, -0.2, 0.55, 0.3).foot(0, 0, 0, -0.18);
    } else if (act === ACT.SPECIAL) this.show(dt, T);
    else if (act === ACT.RECOVER && this.stompT > 0.5) { this.snap = 8; if (this.trick === 'snap' && this.snapT < 0.7) { this.mood('smug'); p.arm(1, 2.35, 0.3, 1.0); } else p.m(J.spine, -0.08).m(J.head, -0.08); }
    if (this.stompT < 0.45) { const k = 1 - this.stompT / 0.45; this.snap = 30; this.mood('angry'); p.m(J.spine, -0.3 * k).m(J.chest, -0.12 * k).m(J.head, 0.25 * k).hips(0, -0.2 * k, -0.06).arms(-0.1, 0.75, 0.5).foot(1, 0.04, 0, -0.34 * k).foot(0, 0, 0, 0.12 * k); }
    p.hipsAdd(0, this.heave.update(0, dt), 0);
    if ((this.drip -= dt * (0.6 + going)) < 0 && act <= ACT.MOVE) { this.drip = 1 / rate * 0.6; this.spill(1, 0.9, 1.1); }
  }
  /** Фирменные номера: дождь из денег, щелчок пальцами, удар ногой. */
  private show(dt: number, T: number): void {
    const { pose: p, t } = this;
    if (this.trick === 'wave') {
      const w = ease.out(clamp01(T / 0.45)), down = T > 0.68; this.snap = down ? 40 : 14; this.mood('angry');
      p.arms(0.3 + 0.5 * w, 0.95 * w, 0.7).m(J.spine, 0.2 * w).m(J.chest, 0.1 * w).m(J.head, -0.15 * w).hips(-0.12 * w, 0.02, 0.06).foot(1, 0.1 * w, down ? 0 : 0.62 * w, -0.3 * w, down ? 0 : 0.35 * w); if (down) p.hips(0, -0.18, -0.08);
    } else if (this.trick === 'snap') {
      const w = ease.out(clamp01(T / 0.35)), q = Math.sin(t * 22) * 0.04 * (T < 0.55 ? 1 : 0); this.snap = 14; this.mood('smug');
      p.arm(1, 2.5 * w + q, 0.28, 1.05).j(J.handR, 0.25 + q * 3, 0, 0.2).m(J.head, 0.05, -0.2, -0.12).m(J.spine, 0.06).arm(0, -0.15, 0.45, 0.35);
    } else {
      // Молится курсу: руки к потолку, наличка фонтаном.
      const w = ease.out(clamp01(T / 0.3)), sway = Math.sin(t * 6); this.snap = 13; this.mood('laugh');
      p.arm(1, 2.75 * w, 0.55 + sway * 0.08, 0.4).arm(0, 2.35 * w, 0.75 - sway * 0.08, 0.35).m(J.spine, 0.2 * w).m(J.chest, 0.15 * w, 0, sway * 0.05).m(J.head, 0.45 * w).hips(0, -0.03 + Math.abs(sway) * 0.03, 0.04); this.gaze = 0.2; this.talk(0.05);
      if ((this.next -= dt) < 0) { this.next = 0.07; this.spill(1, 2.5, 4.2); }
    }
  }
  /** Вытряхнуть n купюр: с какой высоты и как сильно вверх. */
  private spill(n: number, h: number, up: number): void {
    const { x, y, z } = this.root.position, ry = this.root.rotation.y;
    for (; n > 0; n--) { const i = this.bits.free(); if (i < 0) return; const a = i * 2.4 + this.t * 3, side = i % 2 ? 1 : -1; this.bits.launch(i, { x: x + Math.cos(ry) * 0.4 * side, y: y + h + this.rig.position.y, z: z - Math.sin(ry) * 0.4 * side, vx: Math.cos(a) * 1.3 * (up > 2 ? 1.6 : 0.6), vy: up, vz: Math.sin(a) * 1.3 * (up > 2 ? 1.6 : 0.6), life: 1.9 + (i % 3) * 0.3, spin: 4, flutter: 0.85 }); }
  }
  protected override onAct(act: number): void { this.next = 0; if (act === ACT.ATTACK) this.talk(0.8); }
  protected override onPlay(what: string): void {
    if (what === 'rain' || what === 'snap' || what === 'wave') {
      // «snap» приходит дважды: объявление номера и сам щелчок.
      const ago = this.t - this.saidAt; if (what === 'snap' && this.trick === 'snap' && ago > 0.25 && ago < 1.5) { this.snapT = 0; this.heave.kick(0.5); this.saidAt = -9; } else this.saidAt = this.t;
      this.trick = what;
    } else if (what === 'stomp') { this.stompT = 0; this.heave.kick(-2.2); this.spill(5, 1.2, 3); this.scene.shake(this.here(), 0.5); }
  }
  protected override onStep(_side: Side01, k: number): void { this.heave.kick(-0.35 * k); this.scene.shake(this.here(), 0.1 * k); this.scene.audio.play('land', { at: this.here(), vol: 0.35 * k, pitch: 0.6 }); }

  protected override afterPose(): void {
    // Портфель висит отвесно, что бы ни делала рука.
    const free = this.act === ACT.SPECIAL && this.trick === 'rain' ? 0.25 : 1;
    this.level(0, this.bag, Math.sin(this.phase * Math.PI * 2 + 0.6) * 0.28 * this.going, 0, Math.sin(this.t * 1.7) * 0.03, free);
    const s = this.spark, k = this.snapT < 0.28 && this.dead < 0 ? Math.sin((this.snapT / 0.28) * Math.PI) : 0;
    if (k > 0.01) { const h = this.bone('handR'); h.updateWorldMatrix(true, false); this.rig.worldToLocal(h.localToWorld(v.set(0, -0.32, 0))); s.position.copy(v); s.rotation.z = this.t * 9; }
    s.scale.setScalar(Math.max(0.0001, k * 1.3)); this.chute.scale.setScalar(Math.max(0.0001, this.open));
  }
  protected onDie(): number { this.mood('shock'); this.rise = 0; this.next = 0; return 4.2; }
  protected dying(dt: number, T: number): void {
    // Перехожу в другую компанию: дёрнул кольцо — и золотой парашют уносит его вверх.
    const { pose: p, rig, t } = this, lift = clamp01((T - 0.85) / 0.4), sway = Math.sin((T - 0.8) * 2.6) * lift;
    this.open = T < 0.55 ? 0 : ease.elastic(clamp01((T - 0.55) / 0.7)); this.mood(T < 0.7 ? 'shock' : 'dead'); this.snap = 13;
    this.rise = damp(this.rise, T > 0.85 ? 2.5 : 0, 2.2, dt); rig.position.y += this.rise * dt; rig.position.x = sway * 0.22; rig.rotation.z = -sway * 0.13; rig.rotation.y = lift * (T - 0.85) * 0.35;
    if (T < 0.5) p.j(J.spine, 0.28 * seg(0, 0.2, T)).j(J.head, 0.1).arm(1, 0.9, -0.2, 1.7, 0.5).arm(0, 0.4, 0.7, 0.4).hips(0, -0.12, 0.18).foot(0, 0, 0.1, 0.1).foot(1, 0, 0, 0.3);
    else { const wave = Math.sin(t * 11); p.arm(1, 2.55, 0.45 + wave * 0.28, 0.35).j(J.handR, 0, 0, wave * 0.4).arm(0, 0.15 + sway * 0.2, 0.35, 0.2).j(J.head, -0.3 * lift, 0, 0.12).hips(0, 0, 0).foot(0, 0, -0.16 * lift, 0.12 * lift + sway * 0.1, -0.55 * lift).foot(1, 0, -0.08 * lift, 0.2 * lift - sway * 0.1, -0.5 * lift); }
    if (T > 0.5 && T < 3 && (this.next -= dt) < 0) { this.next = 0.13; this.spill(1, 1.1, 0.8); }
    this.ghost(seg(3.4, 4.1, T) * 2.6);
  }
}
export const top: BuildMob = (scene) => new Top(scene);
