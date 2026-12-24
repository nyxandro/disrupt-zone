/** Патентный тролль: зелёный, сутулый, в судейском парике и костюме не по размеру. Целится из трубы-винтовки, на поясе — свиток с патентом на воздух. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { Spring, clamp01, damp, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { label } from './atlas';
import { Person, SIDES, bump, chrome, cloth, gold, inside, leaf, lit, star, suf, tint, vinyl } from './figure';
import { J } from './pose';
import { Puppet, seg, type PersonPlan } from './puppet';
import { HeadShape, ball, bead, cap, cyl, loft, ringGeo, tube, type P3 } from './shapes';

const CELLAR = -5, ROCKS = 9, STONE = '#8b8f96';
/** Из каких мест тела сыплются камни и какого они размера. */
const HEAP: readonly (readonly [number, number, number, number])[] = [[0, 1.72, -0.1, 0.2], [0.02, 1.35, 0, 0.21], [-0.2, 1.2, 0, 0.15], [0.22, 1.18, 0.02, 0.15], [0, 1.02, -0.02, 0.19], [-0.13, 0.62, 0, 0.13], [0.13, 0.6, 0, 0.13], [-0.14, 0.2, -0.05, 0.12], [0.14, 0.2, -0.05, 0.12]];

function plan(): PersonPlan {
  const b = new Person({ hips: 0.8, spine: 0.94, chest: 1.14, neck: 1.395, head: 1.44, shoulderX: 0.335, shoulderY: 1.335, elbowY: 1.045, handY: 0.765, hipX: 0.145, hipY: 0.765, kneeY: 0.42, footY: 0.105 });
  const { s, atlas } = b, SKIN = '#74b13e', skin = vinyl(SKIN, 0.48), deep = vinyl('#4f8a2a', 0.5), suit = cloth('#5b3a78', 0.85), nail = vinyl('#d8d2a0', 0.4), wig = cloth('#e4e0d2', 0.9), brass = { color: '#d9983a', rough: 0.3, metal: 0.75 };

  const vest = atlas.add(1000, 330, (g, w, h) => {
    g.fillStyle = '#5b3a78'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(214,190,240,.45)'; for (let x = 0; x < w; x += 25) g.fillRect(x, 0, 3.5, h);
    const c = w * 0.25;
    g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(c - 62, 0); g.lineTo(c + 62, 0); g.lineTo(c, h * 0.66); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(c - 11, 14); g.lineTo(c + 11, 14); g.lineTo(c + 20, 128); g.lineTo(c, 176); g.lineTo(c - 20, 128); g.fill(); label(g, '§', c, 100, 44, '#5b3a78', 40);
    g.fillStyle = '#43285c'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(c + k * 60, 0); g.lineTo(c + k * 104, 52); g.lineTo(c + k * 74, 70); g.lineTo(c + k * 80, 96); g.lineTo(c, h * 0.7); g.closePath(); g.fill(); }
    // Заплата, пятна и ордена за чужие изобретения.
    g.fillStyle = '#c98b55'; g.fillRect(c - 122, 212, 62, 54); g.strokeStyle = '#2a1a38'; g.setLineDash([9, 7]); g.lineWidth = 4; g.strokeRect(c - 122, 212, 62, 54); g.setLineDash([]);
    [['®', '#ff3b47'], ['©', '#22d3ee'], ['™', '#7cff5b']].forEach(([t, col], i) => { const x = c + 104 + (i % 2) * 40, y = 92 + i * 40; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); label(g, t, x, y + 1, 30, '#1b1a2b', 34); });
    label(g, 'ЭТА СПИНА', w * 0.75, h * 0.42, 46, '#ffd23f', 250); label(g, 'ЗАПАТЕНТОВАНА', w * 0.75, h * 0.6, 36, '#ffd23f', 260);
  });
  b.torso([
    { y: 0.68, rx: 0.17, zf: 0.13, zb: 0.13, p: 2.4 }, { y: 0.76, rx: 0.222, zf: 0.18, zb: 0.158, p: 2.4 }, { y: 0.88, rx: 0.246, zf: 0.22, zb: 0.17, p: 2.3 }, { y: 1.02, rx: 0.262, zf: 0.215, zb: 0.185, p: 2.3 },
    { y: 1.16, rx: 0.292, zf: 0.19, zb: 0.21, p: 2.5 }, { y: 1.29, rx: 0.28, zf: 0.155, zb: 0.215, p: 2.5 }, { y: 1.38, rx: 0.17, zf: 0.115, zb: 0.17, p: 2.2 }, { y: 1.42, rx: 0.1, zf: 0.09, zb: 0.12 },
  ], cloth('#ffffff', 0.85), { region: vest, bottom: 0.03 });
  s.add(tube([[-0.225, -0.03, -0.02], [-0.14, -0.045, -0.172], [0, -0.05, -0.2], [0.14, -0.045, -0.172], [0.225, -0.03, -0.02], [0.13, -0.02, 0.15], [-0.13, -0.02, 0.15]], 0.022, { seg: 3, steps: 12, closed: true, flat: 0.7 }), vinyl('#c98b55', 0.8), { bone: 'hips' });

  for (const side of SIDES) {
    const k = suf(side), tear = (a: number, v: number) => (v < 0.02 ? 1 + 0.13 * Math.sin(a * 4 + side) : 1);
    // Рукава и штанины лопнули по швам.
    b.limb('arm', side, [[0, 0.105], [-0.1, 0.112], [-0.21, 0.1], [-0.29, 0.092], [-0.36, 0.112]], suit, { mod: tear });
    s.add(loft([{ y: 0.2, rx: 0.078, zf: 0.078 }, { y: 0.1, rx: 0.086, zf: 0.086 }, { y: 0, rx: 0.056, zf: 0.056 }], { seg: 8, sub: 1, top: false, bottom: false }), skin, { bone: `elbow${k}`, at: [0, -0.28, 0] });
    b.paw(side, skin, { k: 1.62, grip: true, nail });
    b.limb('leg', side, [[0, 0.118], [-0.1, 0.124], [-0.24, 0.104], [-0.345, 0.1], [-0.43, 0.118]], suit, { mod: tear });
    s.add(loft([{ y: 0.24, rx: 0.074, zf: 0.074 }, { y: 0.12, rx: 0.076, zf: 0.078 }, { y: -0.01, rx: 0.066, zf: 0.07 }], { seg: 8, sub: 1, top: false, bottom: false }), skin, { bone: `knee${k}`, at: [0, -0.315, 0] });
    // Босая лапа с тремя пальцами.
    const bone = `foot${k}`, rot: P3 = [0, -side * 0.18, 0];
    s.add(loft([{ y: -0.103, rx: 0.085, zf: 0.17, zb: 0.1, p: 2.3 }, { y: -0.07, rx: 0.09, zf: 0.165, zb: 0.106, p: 2.2 }, { y: -0.02, rx: 0.07, zf: 0.09, zb: 0.09 }, { y: 0.02, rx: 0.064, zf: 0.066, zb: 0.07 }], { seg: 10, sub: 1, top: 0, bottom: 0 }), skin, { bone, rot });
    for (const u of [-1, 0, 1]) { const x = u * 0.056 + side * 0.02, z = -0.18 + Math.abs(u) * 0.014; s.add(ball(5), skin, { bone, rot, at: [x, -0.07, z], scale: [0.034, 0.034, 0.05] }); s.add(bead(0), nail, { bone, rot, at: [x, -0.055, z - 0.042], scale: [0.017, 0.012, 0.016] }); }
  }

  // Свиток: рулон на поясе и лента до колен.
  const scroll = atlas.add(210, 480, (g, w, h) => {
    g.fillStyle = '#efdcae'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(160,110,50,.25)'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
    label(g, 'ПАТЕНТ №1', w / 2, 40, 34, '#5a2f12', w - 24); label(g, 'ВОЗДУХ', w / 2, 88, 46, '#8a1220', w - 30);
    g.fillStyle = 'rgba(90,47,18,.65)'; for (let i = 0; i < 11; i++) g.fillRect(24, 128 + i * 19, w - 48 - ((i * 53) % 60), 6);
    g.fillStyle = '#c01a2c'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 44 : 52; g.lineTo(w / 2 + Math.cos(a) * r, 400 + Math.sin(a) * r); } g.fill(); label(g, '®', w / 2, 402, 62, '#ffd9a0', 80);
  });
  s.bone('scroll', 'hips', [-0.29, -0.02, -0.05]); s.bone('sheet', 'scroll', [-0.035, -0.02, -0.02]);
  s.add(cyl(0.038, 0.038, 0.24, 8), vinyl('#e2cc97', 0.8), { bone: 'scroll', rot: [0, 1.3, Math.PI / 2] });
  for (const q of [-1, 1]) s.add(bead(0), vinyl('#7d4f2e', 0.4), { bone: 'scroll', at: [q * 0.036, 0, -q * 0.131], scale: 0.036 });
  s.add(leaf(0.2, 0.46, 0.012), cloth('#ffffff', 0.85), { bone: 'sheet', at: [0, -0.23, 0], rot: [0, 1.3, 0], region: scroll });

  // Винтовка-труба: колена подзорной трубы, прицел, приклад. Начало — рукоять, ствол в -Z.
  const plate = atlas.add(300, 60, (g, w, h) => { g.fillStyle = '#b87a28'; g.fillRect(0, 0, w, h); label(g, '® © ™  ВСЁ МОЁ', w / 2, h / 2 + 2, 34, '#3a1f08', w - 16); });
  // Лепится в подвале: каменеет только то, что выше пола, — оружие и бумаги уцелеют.
  s.bone('gun', null, [0, CELLAR, 0]);
  const fwd: P3 = [-Math.PI / 2, 0, 0], pipe = (r0: number, r1: number, z0: number, z1: number, look: Parameters<typeof s.add>[1], seg = 9) => s.add(loft([{ y: -z0, rx: r0, zf: r0 }, { y: -z1, rx: r1, zf: r1 }], { seg, sub: 1, top: 0, bottom: 0 }), look, { bone: 'gun', at: [0, 0.075, 0], rot: fwd });
  pipe(0.058, 0.058, 0.12, -0.34, brass); pipe(0.045, 0.045, -0.34, -0.72, { color: '#b8733a', rough: 0.3, metal: 0.7 }); pipe(0.034, 0.034, -0.72, -1.06, brass);
  for (const [z, r] of [[-0.34, 0.058], [-0.72, 0.046]]) s.add(ringGeo(r, 0.014, 9, 3), gold, { bone: 'gun', at: [0, 0.075, z] });
  s.add(loft([{ y: 1.05, rx: 0.034, zf: 0.034 }, { y: 1.13, rx: 0.052, zf: 0.052 }, { y: 1.18, rx: 0.088, zf: 0.088 }], { seg: 10, sub: 1, top: false, bottom: false }), gold, { bone: 'gun', at: [0, 0.075, 0], rot: fwd });
  s.add(inside(loft([{ y: 1.1, rx: 0.036, zf: 0.036 }, { y: 1.181, rx: 0.0885, zf: 0.0885 }], { seg: 10, sub: 1, top: false, bottom: 0 })), { color: '#2a1206', rough: 0.9 }, { bone: 'gun', at: [0, 0.075, 0], rot: fwd });
  for (const q of SIDES) s.add(leaf(0.3, 0.052, 0, 0.0), { color: '#ffffff', rough: 0.35, metal: 0.4 }, { bone: 'gun', at: [q * 0.0585, 0.075, -0.12], rot: [0, (q * Math.PI) / 2, 0], region: plate });
  s.add(loft([{ y: -0.1, rx: 0.03, zf: 0.05, p: 3 }, { y: -0.24, rx: 0.03, zf: 0.075, p: 3 }, { y: -0.4, rx: 0.034, zf: 0.105, z: 0.02, p: 3 }], { seg: 8, sub: 1, top: 0, bottom: 0.01 }), vinyl('#7d4a28', 0.4), { bone: 'gun', at: [0, 0.055, 0], rot: fwd });
  s.add(gBox(0.042, 0.13, 0.055, 0.012, 1), vinyl('#7d4a28', 0.4), { bone: 'gun', at: [0, -0.02, 0.02], rot: [-0.25, 0, 0] });
  s.add(cyl(0.03, 0.026, 0.27, 8), chrome, { bone: 'gun', at: [0, 0.172, -0.06], rot: [Math.PI / 2, 0, 0] });
  for (const z of [0.02, -0.14]) s.add(gBox(0.02, 0.05, 0.025, 0), gold, { bone: 'gun', at: [0, 0.14, z] });
  // Прицел светится, когда ведёт цель.
  s.bone('lens', 'gun', [0, 0.172, -0.2]); s.add(cap(8, 1.4), lit('#ff1f2f', 2.6), { bone: 'lens', rot: fwd, scale: [0.032, 0.032, 0.032] });
  s.bone('flash', 'gun', [0, 0.075, -1.26]); s.add(star(), lit('#ffd76a', 3), { bone: 'flash', scale: 0.26 }); s.add(star(), lit('#ffd76a', 3), { bone: 'flash', scale: 0.24, rot: [0, Math.PI / 2, 0] });

  const shape = new HeadShape([
    { y: -0.07, rx: 0.12, zf: 0.17, zb: 0.04, p: 2.4, z: -0.02 }, { y: -0.03, rx: 0.186, zf: 0.224, zb: 0.09, p: 2.6, z: -0.02 }, { y: 0.03, rx: 0.226, zf: 0.234, zb: 0.15, p: 2.6, z: -0.02 }, { y: 0.1, rx: 0.232, zf: 0.206, zb: 0.19, p: 2.5, z: -0.01 },
    { y: 0.18, rx: 0.218, zf: 0.2, zb: 0.2 }, { y: 0.26, rx: 0.19, zf: 0.17, zb: 0.19 }, { y: 0.33, rx: 0.135, zf: 0.12, zb: 0.14 }, { y: 0.365, rx: 0.06, zf: 0.055, zb: 0.065 },
  ]);
  b.throat(skin, 0.092);
  b.skull(shape, { skin: SKIN, mouthY: 0.03, blush: '#4a8f2c', blushK: 0.5, paint: (x, y, z, out) => {
    const front = clamp01(-z * 8); tint(out, '#3f7424', 0.7 * front * bump(Math.abs(x), 0.09, 0.055) * bump(y, 0.17, 0.045)); tint(out, '#9fcf5c', 0.55 * front * bump(y, -0.03, 0.05));
  } });
  // Нос огурцом, бородавки, уши лопухами, клыки снизу.
  s.bone('snout', 'head', [0, 0.13, shape.front(0, 0.13) + 0.02]);
  s.add(tube([[0, 0.02, 0.0], [0, 0.01, -0.09], [0, -0.035, -0.155], [0, -0.085, -0.17]], (t) => 0.034 + 0.03 * t, { seg: 7, steps: 5, caps: 'end' }), skin, { bone: 'snout' });
  s.add(ball(6), deep, { bone: 'snout', at: [0.028, 0.02, -0.13], scale: 0.018 }); s.add(bead(0), deep, { bone: 'head', at: [-0.15, 0.03, shape.front(-0.15, 0.03) - 0.004], scale: 0.017 }); 
  for (const q of SIDES) {
    const k = suf(q); s.bone(`ear${k}`, 'head', [q * 0.205, 0.14, 0.02]);
    s.add(tube([[0, 0, 0], [q * 0.12, 0.05, 0.015], [q * 0.24, 0.075, 0.05], [q * 0.35, 0.06, 0.09]], (t) => 0.062 * Math.sin(Math.min(1, 0.35 + t) * Math.PI * 0.75) * (1 - t * t * 0.9), { seg: 5, steps: 5, flat: 0.45, caps: 'end' }), skin, { bone: `ear${k}` });
    s.add(ringGeo(0.022, 0.006, 7, 3), gold, { bone: `ear${k}`, at: [q * 0.22, 0.03, 0.03] });
    s.add(tube([[q * 0.088, -0.01, -0.236], [q * 0.098, 0.035, -0.258], [q * 0.092, 0.085, -0.255]], (t) => 0.019 * (1 - t * 0.85), { seg: 5, steps: 3, caps: false }), vinyl('#f6efcf', 0.25), { bone: 'jaw' });
  }
  // Монокль на цепочке.
  s.add(ringGeo(0.066, 0.0095, 12, 3), gold, { bone: 'head', at: [0.088, 0.182, shape.front(0.088, 0.182) - 0.052] });
  s.add(tube([[0.15, 0.17, -0.2], [0.2, 0.05, -0.17], [0.19, -0.08, -0.14]], 0.005, { seg: 3, steps: 4, caps: false }), gold, { bone: 'head' });
  // Судейский парик: шапка и букли по бокам.
  s.bone('wig', 'head', [0, 0.2, 0.02]);
  s.add(loft([{ y: -0.02, rx: 0.214, zf: -0.02, zb: 0.205, p: 2.3 }, { y: 0.06, rx: 0.222, zf: 0.09, zb: 0.208, p: 2.3 }, { y: 0.12, rx: 0.202, zf: 0.17, zb: 0.19 }, { y: 0.19, rx: 0.125, zf: 0.115, zb: 0.125 }], { seg: 12, sub: 1, top: 0.012, bottom: false, mod: (a, v) => 1 + 0.035 * Math.sin(v * 24) + 0.012 * Math.sin(a * 9) }), wig, { bone: 'wig' });
  for (const q of SIDES) for (let i = 0; i < 3; i++) s.add(cyl(0.05, 0.05, 0.11, 7), wig, { bone: 'wig', at: [q * (0.232 + i * 0.006), 0.0 - i * 0.082, 0.05 + i * 0.012], rot: [Math.PI / 2, 0, 0] });
  s.add(bead(0), vinyl('#1b1a2b', 0.6), { bone: 'wig', at: [0, 0.2, 0.01], scale: [0.05, 0.02, 0.05] });

  const bits: string[] = ['gun'];
  for (let i = 0; i < ROCKS; i++) { bits.push(s.bone(`rock${i}`, null, [0, 0, 0])); s.add(bead(0), cloth(STONE, 0.95), { bone: `rock${i}`, scale: [HEAP[i][3], HEAP[i][3] * 0.85, HEAP[i][3] * 0.95], rot: [i, i * 2, 0] }); }
  const verdict = atlas.add(160, 210, (g, w, h) => { g.fillStyle = '#efdcae'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,47,18,.6)'; for (let i = 0; i < 9; i++) g.fillRect(16, 18 + i * 20, 128 - ((i * 37) % 44), 6); g.translate(w / 2, h / 2); g.rotate(-0.4); g.strokeStyle = '#d01226'; g.lineWidth = 8; g.strokeRect(-76, -27, 152, 54); label(g, 'ИСТЁК', 0, 2, 42, '#d01226', 136); });
  bits.push(s.bone('verdict', null, [0, CELLAR, 0])); s.add(leaf(0.36, 0.47, 0.02), cloth('#ffffff', 0.85), { bone: 'verdict', region: verdict });

  const face = {
    shape, eye: { x: 0.086, y: 0.178, r: 0.05, sink: 0.018 }, iris: '#e01b1b', irisSize: 0.5, whites: '#ffe98a', ring: '#7a0c0c', lid: '#5f9a33', lash: '#24400f', tongueOut: false,
    brow: { w: 0.12, h: 0.026, gap: 0.0, color: '#3f7424', style: 'bushy' as const, lift: 0.014 }, mouth: { y: 0.014, w: 0.21, h: 0.095, lip: '#46802a', lipSize: 0.011, lift: 0.012, sharp: true, inside: '#2a1030' },
    moods: {
      idle: { up: 0.34, low: 0.34, tilt: 0.25, browTilt: 0.5, browY: -0.2, smile: 0.5, skew: 0.7, open: 0.16, teeth: 0.9, dart: 0.8 },
      smug: { up: 0.5, low: 0.5, tilt: 0.1, asym: 1, smile: 1, skew: 0.6, open: 0.4, teeth: 1, w: 1.1, browTilt: 0.3 },
      dead: { cross: 0, up: 0.05, low: 0, pupil: 0.4, browY: 1, browTilt: -0.4, open: 0.75, smile: -0.2, w: 0.85, teeth: 0.4, out: 0 },
    },
  };
  const rest = b.sculptEyes(face);
  return {
    body: b, face, rest, rim: '#8fff4a', height: 1.95, bits,
    gait: { cycle: 1.35, speed: 2.4, wide: 0.17, toes: 0.4, lift: 0.17, bounce: 0.05, sway: 0.06, roll: 0.12, lean: 0.12 },
    jiggles: [{ bone: 'sheet', tip: [0, -0.4, 0], stiffness: 45, damping: 4, limit: 1 }, { bone: 'snout', tip: [0, -0.03, -0.17], stiffness: 260, damping: 6, limit: 0.4 }, { bone: 'wig', tip: [0, 0.16, 0], stiffness: 260, damping: 7, limit: 0.25 }, { bone: 'earL', tip: [-0.3, 0.06, 0.06], stiffness: 150, damping: 5, limit: 0.6 }, { bone: 'earR', tip: [0.3, 0.06, 0.06], stiffness: 150, damping: 5, limit: 0.6 }],
  };
}

const v = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
/** Где винтовка: в руках наперевес, у плеча, замах прикладом. */
class Troll extends Puppet {
  private readonly gunAt = new THREE.Vector3(0.14, 1.0, -0.32); private readonly gunQ = new THREE.Quaternion(); private readonly to = new THREE.Vector3(); private readonly toQ = new THREE.Quaternion();
  private readonly kick = new Spring(0, 210, 13); private flash01 = 0; private hot = 0; private smash = 9; private crumbled = false; private readonly gun: THREE.Object3D;
  constructor(scene: LevelScene) { super('troll', plan, scene); this.gun = this.bone('gun'); }

  protected perform(dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, act, going, seed } = this, sniff = Math.sin(t * 6 + seed) * seg(0.3, 0.8, Math.sin(t * 0.7 + seed)), k = this.kick.update(0, dt);
    this.smash += dt; this.flash01 = Math.max(0, this.flash01 - dt * 9);
    // Сутулый, голова вперёд, колени врозь; принюхивается.
    p.j(J.hips, -0.05).j(J.spine, -0.2).j(J.chest, -0.16).j(J.neck, 0.1).j(J.head, 0.24 + sniff * 0.05, 0, 0.06 * Math.sin(t * 0.8 + seed)).hips(0, -0.07, 0.04);
    p.add(J.hips, 0, 0, Math.sin(t * 1.2 + seed) * 0.02 * (1 - going));
    let x = 0.15, y = 0.93, z = -0.34, rx = 0.3, ry = 0.95, rz = 0.1, fast = 11, hot = 0; const w = clamp01(T / 0.22);
    this.mood('idle');
    if (act === ACT.SPECIAL) {
      // Припал к прицелу: дыхание замирает, под конец дрожит от жадности.
      const late = seg(0.8, 1.2, T), j = Math.sin(t * 47) * 0.004 * late;
      x = 0.235; y = 1.37 + j; z = -0.2; rx = f.pitch; ry = j; rz = 0; hot = 0.35 + 0.65 * (T > 1.05 ? 1 : 0.5 + 0.5 * Math.sin(t * (10 + late * 26))); this.mood('smug');
      p.j(J.hips, -0.04, 0.12).j(J.spine, -0.12 + f.pitch * 0.2).j(J.chest, -0.1 + f.pitch * 0.2, -0.05).j(J.neck, 0.0, 0, -0.1).j(J.head, 0.1 + f.pitch * 0.4, 0.04, -0.2).hips(-0.03, -0.12, 0.05).foot(0, -0.03, 0, -0.22).foot(1, 0.05, 0, 0.2); this.gaze = 0.15;
    } else if (act === ACT.ATTACK) {
      x = 0.235; y = 1.37; z = -0.2; rx = f.pitch; ry = 0; rz = 0; hot = 1; this.gaze = 0.2; this.mood('angry');
      p.j(J.spine, -0.05 + f.pitch * 0.2).j(J.chest, 0.0).j(J.head, 0.15, 0.04, -0.12).hips(-0.03, -0.1, 0.12).foot(0, -0.03, 0, -0.22).foot(1, 0.05, 0, 0.24);
    } else if (act === ACT.WINDUP) {
      // Папка патентов кончилась — бьёт прикладом с разворота.
      x = 0.42; y = 1.62; z = 0.05; rx = 1.15; ry = -0.5; rz = -0.5; fast = 16; this.snap = 16; this.mood('angry');
      p.m(J.hips, 0.02, -0.25 * w).m(J.spine, 0.25 * w, -0.4 * w).m(J.chest, 0.15 * w, -0.35 * w).m(J.head, 0, 0.6 * w).foot(0, 0, 0.08 * w, -0.12, 0.3).hips(0, -0.05, 0.1);
    } else if (this.smash < 0.3) {
      x = -0.1; y = 0.95; z = -0.55; rx = -0.5; ry = 1.5; rz = 0.4; fast = 34; this.snap = 34; this.mood('angry');
      p.m(J.hips, -0.05, 0.3).m(J.spine, -0.25, 0.4).m(J.chest, -0.1, 0.4).m(J.head, 0.2, -0.7).foot(0, 0, 0, -0.3).hips(0, -0.12, -0.15);
    } else if (act === ACT.RECOVER) {
      // Продувает ствол.
      rx = 0.95; ry = 0.35; y = 1.02; z = -0.38; this.mood('smug'); p.m(J.head, -0.12);
    }
    const run = Math.sin(this.phase * Math.PI * 2) * going;
    this.to.set(x + run * 0.02, y + Math.abs(run) * 0.02 + k * 0.08, z + k * 0.22); this.toQ.setFromEuler(e.set(rx + k * 0.42, ry + run * 0.08, rz));
    const a = 1 - Math.exp(-fast * dt); this.gunAt.lerp(this.to, a); this.gunQ.slerp(this.toQ, a);
    // Обе лапы на винтовке: правая на рукояти, левая под стволом.
    const L = p.grab[0], R = p.grab[1]; R.at.set(0, 0.0, 0.02).applyQuaternion(this.gunQ).add(this.gunAt); L.at.set(0, 0.025, -0.42).applyQuaternion(this.gunQ).add(this.gunAt); L.w = R.w = 1; R.pole.set(0.9, -0.6, 0.2); L.pole.set(-0.5, -1, 0);
    if (this.stun > 0.05) { L.w = 1 - this.stun; this.to.y -= 0.1; }
    this.hot = damp(this.hot, hot, 18, dt);
  }
  protected override onAct(act: number, was: number): void {
    if (act === ACT.ATTACK) { this.kick.x = 0; this.kick.kick(16); this.flash01 = 1; this.talk(0.4); }
    if (was === ACT.WINDUP && act !== ACT.STUN) { this.smash = 0; this.talk(0.4); }
  }
  protected override onPlay(what: string): void { if (what === 'shot') { this.kick.kick(12); this.flash01 = 1; } }
  protected override afterPose(): void {
    const g = this.gun;
    if (this.dead < 0) { g.position.copy(this.gunAt).applyQuaternion(this.rig.quaternion).multiply(this.rig.scale).add(this.rig.position); g.quaternion.copy(this.rig.quaternion).multiply(this.gunQ); g.scale.setScalar(Math.max(0.0001, this.rig.scale.y)); }
    this.bone('lens').scale.setScalar(0.35 + this.hot * 1.5);
    const fl = this.bone('flash'), k = this.flash01; fl.scale.setScalar(Math.max(0.0001, k * (1.1 + Math.sin(this.t * 90) * 0.3))); fl.rotation.z = this.t * 40;
  }
  protected onDie(): number { this.mood('dead'); this.crumbled = false; this.flash01 = this.hot = 0; return 3; }
  protected dying(_dt: number, T: number): void {
    // Срок патента истёк, а тролли от этого каменеют. Возражение осталось с поднятым пальцем — и рассыпалось.
    const p = this.pose, { rig } = this, up = seg(0.05, 0.4, T), top = 0.1 + 1.95 * seg(0.15, 0.95, T);
    this.paint(STONE, -1, top, 1, -1); this.mood('dead'); this.snap = 14;
    if (T < 0.95) this.talk(0.02);
    p.j(J.spine, -0.05).j(J.chest, 0.1 * up).j(J.head, 0.2 * up, 0, 0.12).hips(0, -0.04, 0).arm(1, 0.6 + 2.1 * up, 0.12, 0.35).arm(0, 0.35, 0.5, 1.3, 0.2).foot(0, 0, 0, -0.08);
    if (T > 0.12 && !this.bits.busy(0)) { const y = this.root.rotation.y; this.gun.getWorldPosition(v); if (T < 0.3) this.bits.launch(0, { x: v.x, y: v.y, z: v.z, vx: Math.cos(y) * 1.2, vy: 1.5, vz: -Math.sin(y) * 1.2, life: 2.6, spin: 3 }); }
    rig.position.x = T > 1.05 && T < 1.3 ? Math.sin(T * 130) * 0.02 : 0;
    if (T > 1.3 && !this.crumbled) {
      this.crumbled = true; rig.scale.setScalar(0.0001); this.mouthU.uGhost.value = 2.6;
      this.root.getWorldPosition(v); const y0 = this.root.rotation.y, c = Math.cos(y0), s = Math.sin(y0), o = v;
      HEAP.forEach(([lx, ly, lz], i) => { const wx = lx * c + lz * s, wz = -lx * s + lz * c, r = 1 + (i % 3) * 0.6; this.bits.launch(1 + i, { x: o.x + wx, y: o.y + ly, z: o.z + wz, vx: wx * 5 + Math.sin(i * 5) * 0.6, vy: 0.6 + (i % 4) * 0.5, vz: wz * 5 + Math.cos(i * 7) * r * 0.6, life: 1.6, spin: 4 + (i % 4) * 2, gravity: 17 }); });
      this.bits.launch(1 + ROCKS, { x: o.x, y: o.y + 2, z: o.z, vx: -s * 0.8, vy: 1.4, vz: -c * 0.8, life: 1.65, spin: 1.5, flutter: 0.85 });
      this.scene.shake(this.here(), 0.2);
    }
  }
}
export const troll: BuildMob = (scene) => new Troll(scene);
