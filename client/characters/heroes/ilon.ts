/** Илон Маркс: квадратная челюсть, чёрная футболка с ракетой, кепка с ракетой-антенной. */
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, cloth, gold, lit, suf, tubeRings, vinyl } from '../model/body';
import { HeadShape, ball, bead, cap, cyl, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, ears, neck, nose, skull, warp, watch } from './parts';

export const ilon: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, skin = vinyl(c.skin, 0.46), tee = cloth('#ffffff', 0.78), dark = cloth(c.main, 0.78);
  const jeans = cloth('#3b4a66', 0.85), red = vinyl(c.accent, 0.35);

  const print = atlas.add(1000, 470, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    // Ракета на груди: четверть развёртки — середина лица.
    g.save(); g.translate(w * 0.25, h * 0.4); g.rotate(0.35); g.scale(0.92, 1);
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-26, 62); g.quadraticCurveTo(0, 150, 26, 62); g.fill();
    g.fillStyle = '#ff6b35'; g.beginPath(); g.moveTo(-15, 62); g.quadraticCurveTo(0, 114, 15, 62); g.fill();
    g.fillStyle = c.accent; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 28, 12); g.quadraticCurveTo(k * 66, 34, k * 58, 78); g.lineTo(k * 26, 58); g.fill(); }
    g.fillStyle = '#f7f4ec'; g.beginPath(); g.moveTo(0, -104); g.bezierCurveTo(50, -56, 46, 20, 30, 64); g.lineTo(-30, 64); g.bezierCurveTo(-46, 20, -50, -56, 0, -104); g.fill();
    g.fillStyle = c.accent; g.beginPath(); g.moveTo(0, -104); g.bezierCurveTo(24, -80, 32, -62, 35, -46); g.lineTo(-35, -46); g.bezierCurveTo(-32, -62, -24, -80, 0, -104); g.fill();
    g.fillStyle = '#22d3ee'; g.strokeStyle = '#9aa6b8'; g.lineWidth = 8; g.beginPath(); g.arc(0, -8, 17, 0, 7); g.fill(); g.stroke();
    g.restore();
    g.fillStyle = '#fff'; for (const [x, y, r] of [[0.16, 0.24, 5], [0.34, 0.2, 4], [0.33, 0.58, 5], [0.17, 0.55, 4], [0.36, 0.38, 3]]) { g.beginPath(); g.arc(w * x, h * y, r, 0, 7); g.fill(); }
    label(g, 'ТЫ', w * 0.75, h * 0.3, 84, '#f7f4ec', 220); label(g, 'УВОЛЕН', w * 0.75, h * 0.47, 78, c.accent, 245);
  });
  const rings = [
    { y: 0.83, rx: 0.206, zf: 0.146, zb: 0.14, p: 2.7 }, { y: 0.92, rx: 0.196, zf: 0.138, zb: 0.13, p: 2.7 }, { y: 1.02, rx: 0.19, zf: 0.143, zb: 0.13, p: 2.7 }, { y: 1.13, rx: 0.212, zf: 0.156, zb: 0.14, p: 2.7 },
    { y: 1.23, rx: 0.23, zf: 0.16, zb: 0.15, p: 2.7 }, { y: 1.31, rx: 0.225, zf: 0.146, zb: 0.145, p: 2.5 }, { y: 1.365, rx: 0.175, zf: 0.112, zb: 0.125, p: 2.2 }, { y: 1.4, rx: 0.105, zf: 0.088, zb: 0.095 },
  ];
  b.torso(rings, tee, { region: print, top: 0.01, bottom: 0.004 });
  b.trim(rings, 0.872);
  s.add(ringGeo(0.092, 0.013, 18, 5), red, { bone: 'chest', at: [0, 0.252, 0.002], rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.05, 0.98, 1] });

  // Джинсы, ремень и барская пряжка.
  b.torso([{ y: 0.735, rx: 0.15, zf: 0.105, zb: 0.115, p: 2.4 }, { y: 0.79, rx: 0.186, zf: 0.13, zb: 0.135, p: 2.6 }, { y: 0.85, rx: 0.184, zf: 0.133, zb: 0.128, p: 2.7 }], jeans, { bottom: 0.03, sub: 1 });
  b.band(0.838, 0.211, 0.151, 0.145, 2.7, 0.034, vinyl('#5a3420', 0.5));
  s.add(gBox(0.09, 0.062, 0.016, 0.012, 1), gold, { bone: 'hips', at: [0, -0.022, -0.159] });
  s.add(tube([[-0.02, 0.018, 0], [0.02, -0.018, 0]], 0.006, { seg: 4, steps: 1, caps: false }), dark, { bone: 'hips', at: [0, -0.022, -0.169] });
  s.add(tube([[0.02, 0.018, 0], [-0.02, -0.018, 0]], 0.006, { seg: 4, steps: 1, caps: false }), dark, { bone: 'hips', at: [0, -0.022, -0.169] });

  for (const side of SIDES) {
    b.arm(side, tubeRings([[0, 0.08], [-0.12, 0.084], [-0.21, 0.073], [-0.27, 0.071], [-0.34, 0.077], [-0.44, 0.063], [-0.51, 0.052]]), skin, { elbow: 0.071 });
    s.add(loft(tubeRings([[0, 0.1], [-0.04, 0.107], [-0.08, 0.106], [-0.15, 0.108], [-0.158, 0.1]]), { seg: 14, sub: 1, top: 0.085 }), dark, { bone: `shoulder${suf(side)}` });
    b.armband(side, -0.095, 0.107);
    b.hand(side, skin);
    b.leg(side, tubeRings([[0, 0.098], [-0.08, 0.109], [-0.16, 0.109], [-0.27, 0.1], [-0.36, 0.097], [-0.48, 0.095], [-0.6, 0.091], [-0.65, 0.093]]), jeans, { knee: 0.098, joint: 0.099 });
    s.add(loft(tubeRings([[-0.03, 0.094], [-0.025, 0.101], [0.022, 0.101], [0.028, 0.093]]), { seg: 14, sub: 1 }), cloth('#8fa3c7', 0.85), { bone: `foot${suf(side)}`, at: [0, 0.085, 0] });
    b.sneaker(side, { scale: 1.16, upper: vinyl('#f3f1ea', 0.5), sole: vinyl('#ffffff', 0.5), toe: red, lace: vinyl(c.main) });
  }
  watch(b, -1, gold, lit('#22d3ee', 0.8));

  // Голова: низ шире верха — та самая челюсть.
  const shape = new HeadShape([
    { y: -0.055, rx: 0.13, zf: 0.145, zb: 0.05, p: 3 }, { y: -0.03, rx: 0.178, zf: 0.184, zb: 0.09, p: 3.4 }, { y: 0.03, rx: 0.209, zf: 0.196, zb: 0.15, p: 3.3 }, { y: 0.1, rx: 0.203, zf: 0.189, zb: 0.185, p: 2.9 },
    { y: 0.17, rx: 0.195, zf: 0.181, zb: 0.2, p: 2.7 }, { y: 0.25, rx: 0.195, zf: 0.18, zb: 0.205, p: 2.6 }, { y: 0.32, rx: 0.17, zf: 0.155, zb: 0.18, p: 2.4 }, { y: 0.365, rx: 0.095, zf: 0.09, zb: 0.1 },
  ]);
  neck(b, skin, 0.082);
  skull(b, shape, { skin: c.skin, mouthY: 0.028, stubble: { color: '#7d6152', top: 0.05, k: 0.62 } });
  nose(b, shape, 0.09, { w: 0.03, h: 0.04, d: 0.042, look: vinyl('#eab894', 0.42), wings: true });
  ears(b, 0.206, 0.13, 0.015, skin, 1.1);
  s.add(loft([{ y: 0.02, rx: 0.19, zf: 0.0, zb: 0.175, p: 2.6, z: 0.02 }, { y: 0.08, rx: 0.212, zf: 0.012, zb: 0.2, p: 2.7, z: 0.015 }, { y: 0.17, rx: 0.208, zf: 0.04, zb: 0.212, p: 2.6, z: 0.01 }, { y: 0.26, rx: 0.204, zf: 0.1, zb: 0.215, p: 2.6 }], { seg: 20, sub: 1, mod: (a) => 1 + 0.012 * Math.sin(a * 10) }), cloth(c.hair, 0.7), { bone: 'head' });
  for (const k of SIDES) s.add(gBox(0.016, 0.16, 0.034, 0), cloth(c.hair, 0.7), { bone: 'head', at: [k * (shape.side(0.16) + 0.002), 0.17, -0.05] });

  // Кепка.
  const crown = new HeadShape([{ y: 0.24, rx: 0.212, zf: 0.198, zb: 0.222, p: 2.5 }, { y: 0.29, rx: 0.211, zf: 0.197, zb: 0.22, p: 2.4 }, { y: 0.35, rx: 0.183, zf: 0.176, zb: 0.19, p: 2.2 }, { y: 0.395, rx: 0.105, zf: 0.102, zb: 0.108 }]);
  const word = atlas.add(1000, 170, (g, w, h) => { g.fillStyle = c.main; g.fillRect(0, 0, w, h); label(g, 'МАРС', w * 0.25, h * 0.46, 66, '#ffffff', 190); label(g, 'ИЛИ БАН', w * 0.75, h * 0.55, 34, c.accent, 190); });
  s.add(loft(crown.rings, { seg: 22, sub: 2, top: 0.012 }), cloth('#ffffff', 0.78), { bone: 'head', region: word });
  s.add(warp(ball(14), (v) => { v.y = v.y * 0.045 - 0.2 * v.x * v.x; }), red, { bone: 'head', at: [0, 0.272, -0.2], scale: [0.186, 0.2, 0.17], rot: [0.12, 0, 0] });
  disc(b, 'head', [0.075, 0.36, crown.front(0.075, 0.36) - 0.002], 0.008, 0.006, gold);
  // Ракета на макушке качается от движения.
  s.bone('rocket', 'head', [0, 0.402, 0]);
  s.add(cyl(0.05, 0.4, 1, 8), vinyl('#9aa6b8'), { bone: 'rocket', at: [0, 0.008, 0], scale: [0.03, 0.02, 0.03] });
  s.add(loft([{ y: 0.03, rx: 0.014, zf: 0.014 }, { y: 0.055, rx: 0.024, zf: 0.024 }, { y: 0.085, rx: 0.018, zf: 0.018 }], { seg: 8, sub: 1, top: false }), vinyl('#f7f4ec', 0.3), { bone: 'rocket' });
  s.add(loft([{ y: 0.083, rx: 0.0185, zf: 0.0185 }, { y: 0.1, rx: 0.011, zf: 0.011 }, { y: 0.115, rx: 0.002, zf: 0.002 }], { seg: 8, sub: 1 }), red, { bone: 'rocket' });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; s.add(gBox(0.02, 0.03, 0.005, 0), red, { bone: 'rocket', at: [Math.cos(a) * 0.022, 0.036, -Math.sin(a) * 0.022], rot: [0, a, -0.4] }); }
  s.add(bead(1), lit('#ffb02e', 2.4), { bone: 'rocket', at: [0, 0.022, 0], scale: [0.012, 0.016, 0.012] });
  s.add(cap(10, 1.2), dark, { bone: 'head', at: [0, 0.396, 0], scale: [0.02, 0.012, 0.02] });

  return {
    body: b, hoseZ: -0.175, gripScale: GRIP,
    jiggles: [{ bone: 'rocket', tip: [0, 0.11, 0], stiffness: 260, damping: 6, limit: 0.7 }],
    face: {
      shape, eye: { x: 0.084, y: 0.158, r: 0.062, sink: 0.03, sx: 1.08, sy: 0.98 }, iris: '#4a7fae', lid: '#e2b48f', lash: '#4d3527',
      brow: { w: 0.12, h: 0.0165, gap: 0.008, color: c.hair, style: 'flat' },
      mouth: { y: 0.028, w: 0.15, h: 0.07, lip: '#c77f66', lipSize: 0.008 },
      moods: { idle: { up: 0.4, low: 0.26, asym: 0.55, smile: 0.55, skew: 0.75, w: 0.95, open: 0.06, teeth: 0.9 } },
    },
  };
};
