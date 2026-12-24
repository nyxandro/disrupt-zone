/** Сисадмин Палыч: борода до груди, пузо в свитере с оленями, лысина, толстые очки, патч-корд через плечо, сандалии на носки. */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { Body, GRIP, SIDES, chrome, cloth, gold, suf, tubeRings, vinyl } from '../model/body';
import { smooth } from '../model/sculpt';
import type { Look, SkinFn } from '../model/sculpt';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { ears, neck, nose, skull } from './parts';

/** Олень крестиком: 1 — нитка узора. */
const DEER = ['1000100010001', '1010100010101', '0111000001110', '0010000000100', '0011000001100', '0001100011000', '0000111110000', '0000011100000'];
const DEER_BODY = ['00100000100', '01110001000', '11100000000', '01111111110', '01111111111', '01111111101', '01000000010', '01000000010', '01000000010', '01000000010'];

const tone = new THREE.Color();

export const palych: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, skin = vinyl(c.skin, 0.46), white = cloth('#ffffff', 0.94), green = cloth(c.main, 0.94), rib = cloth('#2d5136', 0.94);
  const cord = cloth('#6a4a33', 0.9), beard: Look = {
    // Проседь прядями, к кончику темнее.
    rough: 0.92, color: (p, out) => { const w = Math.sin(Math.atan2(p.z + 0.1, p.x) * 11 + p.y * 34) * 0.5 + Math.sin(p.x * 70 + p.y * 9) * 0.5; out.set('#8f8f92').lerp(tone.set(w > 0 ? '#d6d4cf' : '#63636b'), Math.abs(w) * 0.75).lerp(tone.set('#5d5a5a'), smooth(1.32, 1.12, p.y) * 0.45); },
  }, tan = c.accent, sock = cloth('#8b8f98', 0.95), strap = vinyl('#4a2f1f', 0.5);

  const sweater = atlas.add(1000, 480, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    const px = (x: number, y: number, k: number, map: readonly string[], color: string) => { g.fillStyle = color; map.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') g.fillRect(x + i * k, y + j * k, k + 0.5, k + 0.5); }); };
    const zig = (y: number, color: string, k: number) => { g.fillStyle = color; for (let x = 0; x < w; x += 25) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + 12.5, y); g.lineTo(x + 25, y + k); g.lineTo(x + 25, y + k + 9); g.lineTo(x + 12.5, y + 9); g.lineTo(x, y + k + 9); g.fill(); } };
    zig(84, tan, 14); zig(110, '#a83a32', 14); zig(382, '#a83a32', 14); zig(408, tan, 14);
    // Два оленя мордами друг к другу спереди и сзади.
    for (const cx of [0.25, 0.75]) for (const k of [-1, 1]) {
      g.save(); g.translate(w * cx + k * 72, 170); g.scale(k, 1);
      px(-50, 36, 9.6, DEER_BODY, tan); px(-66, -40, 6, DEER, '#fff3df'); g.fillStyle = '#ff3b47'; g.beginPath(); g.arc(-50, 72, 8, 0, 7); g.fill();
      g.restore();
    }
    for (const x of [0, 0.5, 1]) for (const dy of [170, 250, 320]) { g.strokeStyle = '#fff3df'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(w * x + Math.cos(a) * 24, dy + Math.sin(a) * 24); g.lineTo(w * x - Math.cos(a) * 24, dy - Math.sin(a) * 24); g.stroke(); } }
    g.globalAlpha = 0.1; g.fillStyle = '#000'; for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 3, h); g.globalAlpha = 1;
  });
  // Пузо колышется отдельно от торса.
  s.bone('belly', 'spine', [0, 0.03, 0]);
  const bellySkin: SkinFn = (p) => {
    const w = smooth(-0.1, -0.25, p.z) * Math.exp(-(((p.y - 0.99) / 0.13) ** 2));
    if (w > 0.02) return ['spine', 'belly', w];
    return b.spineSkin(p);
  };
  const rings = [
    { y: 0.81, rx: 0.2, zf: 0.17, zb: 0.145, p: 2.3 }, { y: 0.85, rx: 0.232, zf: 0.222, zb: 0.17, p: 2.3 }, { y: 0.92, rx: 0.252, zf: 0.265, zb: 0.176, p: 2.2 }, { y: 1.0, rx: 0.258, zf: 0.276, zb: 0.176, p: 2.2 },
    { y: 1.1, rx: 0.25, zf: 0.246, zb: 0.172, p: 2.3 }, { y: 1.21, rx: 0.24, zf: 0.196, zb: 0.166, p: 2.4 }, { y: 1.31, rx: 0.22, zf: 0.155, zb: 0.152, p: 2.4 }, { y: 1.365, rx: 0.165, zf: 0.12, zb: 0.125, p: 2.2 }, { y: 1.4, rx: 0.105, zf: 0.09, zb: 0.095 },
  ];
  b.torso(rings, white, { region: sweater, skin: bellySkin, seg: 22, top: 0.01, bottom: 0 });
  b.trim(rings, 0.862);
  b.torso([{ y: 0.785, rx: 0.2, zf: 0.17, zb: 0.145, p: 2.3 }, { y: 0.792, rx: 0.214, zf: 0.186, zb: 0.155, p: 2.3 }, { y: 0.845, rx: 0.226, zf: 0.205, zb: 0.166, p: 2.3 }], rib, { sub: 1, mod: (a) => 1 + 0.012 * Math.sin(a * 10) });
  s.add(ringGeo(0.094, 0.022, 18, 6), rib, { bone: 'chest', at: [0, 0.25, 0], rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.08, 1, 1.3] });
  b.torso([{ y: 0.72, rx: 0.17, zf: 0.12, zb: 0.13, p: 2.4 }, { y: 0.77, rx: 0.2, zf: 0.155, zb: 0.147, p: 2.5 }, { y: 0.82, rx: 0.2, zf: 0.16, zb: 0.142, p: 2.5 }], cord, { bottom: 0.03, sub: 1 });

  for (const side of SIDES) {
    b.arm(side, tubeRings([[0, 0.094], [-0.1, 0.1], [-0.21, 0.09], [-0.27, 0.088], [-0.34, 0.091], [-0.44, 0.083], [-0.475, 0.082]]), green, { joint: 0.097, elbow: 0.088 });
    s.add(loft(tubeRings([[-0.032, 0.066], [-0.026, 0.074], [0.024, 0.077], [0.034, 0.066]]), { seg: 12, sub: 1, mod: (a) => 1 + 0.03 * Math.sin(a * 6) }), cloth('#a83a32', 0.94), { bone: `hand${suf(side)}`, at: [0, 0.03, 0] });
    b.armband(side, -0.1, 0.102);
    b.hand(side, skin, { scale: GRIP * 1.05 });
    b.leg(side, tubeRings([[0, 0.108], [-0.08, 0.119], [-0.16, 0.118], [-0.27, 0.107], [-0.36, 0.104], [-0.48, 0.1], [-0.58, 0.102], [-0.62, 0.108]]), cord, { knee: 0.106, joint: 0.108 });
    // Носки в сандалиях.
    const bone = `foot${suf(side)}`, rot: P3 = [0, -side * 0.14, 0], at: P3 = [side * 0.01, -0.1, 0];
    s.add(loft([{ y: 0.03, rx: 0.07, zf: 0.17, zb: 0.09, p: 2.3 }, { y: 0.06, rx: 0.077, zf: 0.178, zb: 0.095, p: 2.2 }, { y: 0.095, rx: 0.072, zf: 0.145, zb: 0.09, p: 2.1 }, { y: 0.135, rx: 0.066, zf: 0.078, zb: 0.08 }, { y: 0.2, rx: 0.064, zf: 0.064, zb: 0.074 }], { seg: 14, sub: 1, top: 0, bottom: 0 }), sock, { bone, at, rot });
    s.add(ball(8), cloth('#f1c3a0', 0.5), { bone, at: [at[0] + side * -0.032, -0.038, -0.165], scale: [0.024, 0.02, 0.02], rot });
    s.add(loft([{ y: 0.002, rx: 0.08, zf: 0.186, zb: 0.1, p: 2.4 }, { y: 0.018, rx: 0.085, zf: 0.192, zb: 0.105, p: 2.4 }], { seg: 16, sub: 1 }), strap, { bone, at, rot });
    s.add(loft([{ y: 0.017, rx: 0.085, zf: 0.192, zb: 0.105, p: 2.4 }, { y: 0.033, rx: 0.084, zf: 0.19, zb: 0.104, p: 2.4 }], { seg: 16, sub: 1, bottom: false }), b.teamLook, { bone, at, rot });
    for (const [z, y] of [[-0.115, 0.095], [-0.045, 0.128]]) s.add(tube([[-0.084, 0.02, z], [-0.074, y * 0.75, z], [0, y + 0.014, z], [0.074, y * 0.75, z], [0.084, 0.02, z]], 0.021, { seg: 4, steps: 8, flat: 0.3, caps: false }), strap, { bone, at, rot });
    s.add(gBox(0.03, 0.024, 0.01, 0), chrome, { bone, at: [at[0] + side * 0.055, 0.0, -0.115], rot: [0, side * 0.9, 0] });
  }

  // Патч-корд бухтой через плечо.
  const body = new HeadShape(rings);
  const loop = (k: number): P3[] => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, y = 1.14 + Math.cos(a) * (0.255 - k * 0.012) , x = -0.012 + Math.cos(a) * (0.135 + k * 0.01) + (k - 1) * 0.02;
    const front = Math.sin(a) > 0, depth = 0.019 + k * 0.004, z = front ? body.front(x, y) - depth : body.back(y) * (1 - Math.abs(x / 0.32) ** 2.4) + depth, edge = Math.abs(Math.sin(a));
    return [x, y - 0.86, edge < 0.2 ? z * 0.12 : z];
  });
  for (let k = 0; k < 3; k++) s.add(tube(loop(k), 0.0125, { seg: 4, steps: 20, closed: true }), vinyl(['#2f7bff', '#ffd23f', '#2f7bff'][k], 0.4), { bone: 'hips', skin: bellySkin });
  for (const [n, x, col] of [['plugA', -0.1, '#2f7bff'], ['plugB', -0.15, '#ffd23f']] as const) {
    s.bone(n, 'spine', [x, -0.05, body.front(x, 0.93) - 0.026]);
    s.add(tube([[0, 0.02, 0.01], [0, -0.04, -0.006], [0, -0.1, 0]], 0.0115, { seg: 5, steps: 4, caps: false }), vinyl(col, 0.4), { bone: n });
    s.add(gBox(0.03, 0.05, 0.026, 0), vinyl('#dfe9f5', 0.15), { bone: n, at: [0, -0.12, 0] });
    s.add(gBox(0.022, 0.014, 0.028, 0), gold, { bone: n, at: [0, -0.139, 0] });
  }
  // Связка ключей от серверной.
  s.bone('keys', 'hips', [0.21, -0.05, -0.08]);
  s.add(ringGeo(0.026, 0.005, 12, 4), chrome, { bone: 'keys', at: [0.012, -0.02, 0], rot: [0, 0.6, 0] });
  for (const a of [-0.35, 0, 0.35]) { s.add(ringGeo(0.013, 0.006, 8, 4), gold, { bone: 'keys', at: [0.012 + a * 0.05, -0.058, a * 0.03], rot: [0, 0.6, a] }); s.add(gBox(0.009, 0.045, 0.006, 0), gold, { bone: 'keys', at: [0.012 + a * 0.09, -0.09, a * 0.05], rot: [0, 0.6, a] }); }

  const shape = new HeadShape([
    { y: -0.055, rx: 0.12, zf: 0.13, zb: 0.05, p: 2.6 }, { y: -0.03, rx: 0.175, zf: 0.175, zb: 0.1, p: 2.6 }, { y: 0.03, rx: 0.212, zf: 0.195, zb: 0.16, p: 2.6 }, { y: 0.1, rx: 0.213, zf: 0.194, zb: 0.192, p: 2.5 },
    { y: 0.18, rx: 0.206, zf: 0.188, zb: 0.204, p: 2.4 }, { y: 0.26, rx: 0.19, zf: 0.175, zb: 0.192, p: 2.3 }, { y: 0.33, rx: 0.145, zf: 0.135, zb: 0.148, p: 2.1 }, { y: 0.37, rx: 0.075, zf: 0.07, zb: 0.076 },
  ]);
  neck(b, skin, 0.08);
  skull(b, shape, { skin: c.skin, blush: '#e8543f', mouthY: 0.012, loft: { seg: 26 } });
  nose(b, shape, 0.088, { w: 0.042, h: 0.042, d: 0.05, look: vinyl('#dd7a5e', 0.38), wings: true });
  ears(b, 0.214, 0.115, 0.02, skin, 1.25);
  // Седой венчик вокруг лысины и три упрямых волоска.
  s.add(loft([{ y: 0.035, rx: 0.19, zf: 0, zb: 0.17, z: 0.03, p: 2.5 }, { y: 0.06, rx: 0.226, zf: 0.0, zb: 0.196, z: 0.03, p: 2.5 }, { y: 0.13, rx: 0.236, zf: 0.0, zb: 0.212, z: 0.025, p: 2.5 }, { y: 0.19, rx: 0.226, zf: 0.0, zb: 0.21, z: 0.03, p: 2.5 }, { y: 0.215, rx: 0.19, zf: 0, zb: 0.175, z: 0.03, p: 2.4 }], { seg: 20, sub: 1, top: 0, bottom: 0, mod: (a, v) => 1 + 0.05 * Math.sin(a * 7 + v * 5) + 0.02 * Math.sin(a * 5 - v * 7) }), beard, { bone: 'head' });
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI, up = i % 2 ? 0.075 : 0.165; s.add(ball(7), beard, { bone: 'head', at: [Math.cos(a) * 0.205, up, 0.03 + Math.sin(a) * 0.19], scale: [0.058, 0.046, 0.05], rot: [0.3, a, i] }); }
  for (const side of SIDES) for (const [y, z, r] of [[0.2, 0.06, 0.045], [0.13, 0.075, 0.05]]) s.add(ball(7), beard, { bone: 'head', at: [side * 0.222, y, z], scale: [r * 0.8, r * 0.75, r], rot: [0.3, side * 0.4, side * 0.6] });
  s.bone('wisp', 'head', [0, 0.375, 0.01]);
  for (const a of [-0.5, 0.05, 0.6]) s.add(tube([[a * 0.03, 0, 0], [a * 0.07, 0.04, 0.01], [a * 0.16, 0.062, -0.012]], (t) => 0.0055 * (1 - t * 0.7), { seg: 4, steps: 4 }), beard, { bone: 'wisp' });

  // Борода: верх ходит за челюстью, низ — на двух пружинах.
  s.bone('beard1', 'jaw', [0, -0.05, -0.12]); s.bone('beard2', 'beard1', [0, -0.13, -0.05]);
  const headY = s.world('head').y, beardSkin: SkinFn = (p) => { const y = p.y - headY; return y > -0.13 ? ['jaw', 'beard1', smooth(-0.015, -0.1, y)] : ['beard1', 'beard2', smooth(-0.13, -0.23, y)]; };
  s.add(loft([
    { y: 0.0, rx: 0.13, zf: 0.05, zb: 0.05, z: -0.155, p: 2.2 }, { y: -0.02, rx: 0.185, zf: 0.085, zb: 0.1, z: -0.128, p: 2.3 }, { y: -0.07, rx: 0.198, zf: 0.112, zb: 0.1, z: -0.125, p: 2.2 }, { y: -0.14, rx: 0.18, zf: 0.105, zb: 0.08, z: -0.148, p: 2.1 },
    { y: -0.21, rx: 0.155, zf: 0.09, zb: 0.06, z: -0.18 }, { y: -0.27, rx: 0.115, zf: 0.07, zb: 0.045, z: -0.208 }, { y: -0.32, rx: 0.06, zf: 0.042, zb: 0.03, z: -0.226 }, { y: -0.35, rx: 0.018, zf: 0.014, zb: 0.012, z: -0.245 },
  ], { seg: 20, sub: 2, top: 0, bottom: 0.008, mod: (a, v) => 1 + 0.06 * Math.sin(a * 6 + v * 4) + 0.03 * Math.sin(a * 3 + v * 9) }), beard, { bone: 'jaw', skin: beardSkin });
  for (const side of SIDES) {
    s.add(tube([[side * 0.206, 0.15, -0.03], [side * 0.212, 0.07, -0.05], [side * 0.19, 0.0, -0.09], [side * 0.13, -0.045, -0.13]], (t) => 0.026 + t * 0.03, { seg: 6, steps: 6 }), beard, { bone: 'jaw' });
    // Усы.
    s.add(tube([[side * 0.004, 0.052, shape.front(0, 0.052) - 0.022], [side * 0.05, 0.05, shape.front(0.05, 0.05) - 0.026], [side * 0.105, 0.02, shape.front(0.105, 0.02) - 0.016], [side * 0.14, -0.03, shape.front(0.14, -0.02) - 0.004]], (t) => 0.027 * (1.05 - t * 0.75), { seg: 7, steps: 7 }), beard, { bone: 'head' });
  }

  // Очки «от монитора»: толстая оправа и лупы.
  const eyeY = 0.16, gz = shape.front(0.09, eyeY) - 0.052;
  for (const side of SIDES) {
    s.add(ringGeo(0.079, 0.0125, 20, 5), vinyl('#2a1b12', 0.3), { bone: 'head', at: [side * 0.09, eyeY, gz], rot: [0, -side * 0.12, 0], scale: [1.04, 1, 1.5] });
    s.add(tube([[side * 0.168, eyeY + 0.01, gz + 0.012], [side * 0.206, eyeY + 0.012, -0.09], [side * 0.214, eyeY + 0.004, 0.02]], 0.0095, { seg: 5, steps: 4, caps: false }), vinyl('#2a1b12', 0.3), { bone: 'head' });
  }
  s.add(tube([[-0.016, eyeY + 0.015, gz - 0.002], [0, eyeY + 0.026, gz - 0.006], [0.016, eyeY + 0.015, gz - 0.002]], 0.01, { seg: 5, steps: 3, caps: false }), vinyl('#2a1b12', 0.3), { bone: 'head' });
  s.add(gBox(0.034, 0.03, 0.012, 0), vinyl('#fff6d8', 0.7), { bone: 'head', at: [0, eyeY + 0.025, gz - 0.008], rot: [0, 0, 0.12] });

  return {
    body: b, hoseZ: -0.2, gripScale: GRIP * 1.05,
    jiggles: [
      { bone: 'belly', tip: [0, -0.02, -0.26], stiffness: 150, damping: 5, limit: 0.3 }, { bone: 'beard1', tip: [0, -0.13, -0.05], stiffness: 190, damping: 8, limit: 0.5 }, { bone: 'beard2', tip: [0, -0.13, -0.04], stiffness: 120, damping: 5, limit: 0.7 },
      { bone: 'plugA', tip: [0, -0.13, 0], stiffness: 110, damping: 3.5, limit: 1 }, { bone: 'plugB', tip: [0, -0.13, 0], stiffness: 95, damping: 3.5, limit: 1 }, { bone: 'keys', tip: [0, -0.09, 0], stiffness: 160, damping: 3.5, limit: 0.9 }, { bone: 'wisp', tip: [0, 0.07, 0], stiffness: 120, damping: 3, limit: 0.9 },
    ],
    face: {
      shape, eye: { x: 0.09, y: eyeY, r: 0.066, sink: 0.032, sx: 1.04 }, iris: '#7b5a35', irisSize: 0.72, lid: '#d79c77', lash: '#8d5b43', crossLift: 0.006,
      brow: { w: 0.125, h: 0.021, gap: 0.03, color: '#9b9b9b', style: 'bushy', lift: 0.022 },
      mouth: { y: 0.004, w: 0.13, h: 0.075, lip: '#c4705c', lipSize: 0.008, lift: 0.024 },
      moods: { idle: { up: 0.42, low: 0.28, browTilt: 0.12, smile: 0.1, open: 0.03, dart: 0.7 }, laugh: { browY: 0.9 } },
    },
  };
};
