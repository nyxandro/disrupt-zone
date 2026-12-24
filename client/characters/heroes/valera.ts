/** Вайбкодер Валера: розовый худи, шапка с помпоном, огромные светящиеся наушники, очки, бородка, энергетик. */
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, chrome, cloth, lit, suf, tubeRings, vinyl } from '../model/body';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cyl, loft, patch, ringGeo, tube } from '../model/shapes';
import { smooth } from '../model/sculpt';
import type { MakePlan } from './index';
import { neck, nose, skull, warp } from './parts';

export const valera: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, skin = vinyl(c.skin, 0.46), white = cloth('#ffffff', 0.85), pink = cloth(c.main, 0.85), deep = cloth('#d42f80', 0.88);
  const lime = vinyl(c.accent, 0.4), joggers = cloth('#34364a', 0.88), black = vinyl('#17131f', 0.3);

  const print = atlas.add(1000, 460, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    label(g, '</vibe>', w * 0.25, h * 0.36, 62, c.accent, 230, '#7a1450');
    label(g, 'РАБОТАЕТ?', w * 0.75, h * 0.42, 50, '#ffffff', 215); label(g, 'НЕ ТРОГАЙ', w * 0.75, h * 0.55, 50, c.accent, 215, '#7a1450');
  });
  const rings = [
    { y: 0.82, rx: 0.19, zf: 0.145, zb: 0.14, p: 2.4 }, { y: 0.87, rx: 0.222, zf: 0.175, zb: 0.168, p: 2.4 }, { y: 0.98, rx: 0.228, zf: 0.182, zb: 0.17, p: 2.4 }, { y: 1.1, rx: 0.226, zf: 0.178, zb: 0.166, p: 2.4 },
    { y: 1.22, rx: 0.228, zf: 0.168, zb: 0.16, p: 2.4 }, { y: 1.31, rx: 0.214, zf: 0.148, zb: 0.148, p: 2.3 }, { y: 1.365, rx: 0.16, zf: 0.115, zb: 0.122, p: 2.2 }, { y: 1.4, rx: 0.1, zf: 0.09, zb: 0.09 },
  ];
  b.torso(rings, white, { region: print, top: 0.01, bottom: 0 });
  b.trim(rings, 0.868);
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 })));
  b.torso([{ y: 0.795, rx: 0.186, zf: 0.142, zb: 0.136, p: 2.4 }, { y: 0.803, rx: 0.2, zf: 0.154, zb: 0.148, p: 2.4 }, { y: 0.85, rx: 0.205, zf: 0.158, zb: 0.152, p: 2.4 }], deep, { sub: 1, mod: (a) => 1 + 0.012 * Math.sin(a * 10) });
  b.torso([{ y: 0.72, rx: 0.15, zf: 0.105, zb: 0.115, p: 2.4 }, { y: 0.78, rx: 0.184, zf: 0.135, zb: 0.133, p: 2.5 }, { y: 0.83, rx: 0.18, zf: 0.13, zb: 0.126, p: 2.5 }], joggers, { bottom: 0.03, sub: 1 });
  // Карман-кенгуру.
  s.add(warp(patch(() => 0, 0, 0, 0.27, 0.13, 0, 8, 3), (v) => { const edge = Math.abs(v.x) > 0.13 || Math.abs(v.y) > 0.06; v.x *= 1 - 0.36 * smooth(-0.02, 0.066, v.y); v.z = chest.front(v.x, v.y - 0.21) - (edge ? 0.004 : 0.016); }), deep, { bone: 'spine', at: [0, -0.21 + 0.17, 0], skin: b.spineSkin });

  // Капюшон лежит на плечах, спереди шнурки.
  s.add(tube([[0, 0.205, -0.142], [0.1, 0.235, -0.1], [0.165, 0.262, 0.01], [0.13, 0.262, 0.14], [0, 0.225, 0.19], [-0.13, 0.262, 0.14], [-0.165, 0.262, 0.01], [-0.1, 0.235, -0.1]], (t) => 0.03 + 0.042 * Math.max(0, -Math.cos(t * Math.PI * 2)) ** 1.2, { seg: 8, steps: 16, closed: true }), pink, { bone: 'chest' });
  s.add(ball(12), deep, { bone: 'chest', at: [0, 0.2, 0.17], scale: [0.13, 0.1, 0.07], rot: [0.4, 0, 0] });
  for (const side of SIDES) {
    const n = `lace${suf(side)}`;
    s.bone(n, 'chest', [side * 0.045, 0.19, -0.172]);
    s.add(tube([[0, 0.01, 0.01], [side * 0.006, -0.03, -0.012], [side * 0.004, -0.115, -0.012]], 0.0075, { seg: 5, steps: 4 }), vinyl('#ffffff'), { bone: n });
    s.add(cyl(1, 1, 1, 8), lime, { bone: n, at: [side * 0.004, -0.125, -0.012], scale: [0.011, 0.03, 0.011] });

    b.arm(side, tubeRings([[0, 0.094], [-0.1, 0.1], [-0.21, 0.09], [-0.27, 0.088], [-0.34, 0.093], [-0.44, 0.088], [-0.48, 0.07]]), pink, { joint: 0.097, elbow: 0.088 });
    s.add(loft(tubeRings([[-0.026, 0.062], [-0.02, 0.071], [0.018, 0.072], [0.028, 0.062]]), { seg: 12, sub: 1 }), deep, { bone: `hand${suf(side)}`, at: [0, 0.026, 0] });
    b.armband(side, -0.1, 0.103);
    b.hand(side, skin, { scale: GRIP });
    b.leg(side, tubeRings([[0, 0.1], [-0.08, 0.115], [-0.16, 0.117], [-0.27, 0.107], [-0.36, 0.104], [-0.48, 0.102], [-0.58, 0.092], [-0.63, 0.074]]), joggers, { knee: 0.104, joint: 0.101 });
    s.add(tube([[side * 0.112, 0, 0], [side * 0.119, -0.12, 0], [side * 0.108, -0.27, 0], [side * 0.105, -0.36, 0], [side * 0.103, -0.48, 0], [side * 0.09, -0.59, 0]], 0.017, { seg: 5, steps: 8, flat: 0.35, caps: false }), lime, { bone: `hip${suf(side)}`, rot: [0, 0, 0], skin: b.legSkin(side) });
    s.add(loft(tubeRings([[-0.02, 0.068], [-0.014, 0.077], [0.016, 0.078], [0.024, 0.07]]), { seg: 12, sub: 1 }), deep, { bone: `foot${suf(side)}`, at: [0, 0.085, 0] });
    b.sneaker(side, { scale: 1.26, upper: lime, sole: vinyl('#ffffff', 0.4), toe: vinyl(c.main, 0.4), lace: vinyl('#ffffff') });
    s.add(gBox(0.07, 0.075, 0.03, 0.013, 1), vinyl(c.main, 0.5), { bone: `foot${suf(side)}`, at: [side * 0.004, 0.075, -0.075], rot: [0.35, 0, 0] });
  }

  // Энергетик на поясе.
  const can = atlas.add(420, 150, (g, w, h) => {
    g.fillStyle = '#17131f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) { const x = (i + 0.5) * (w / 3); g.fillStyle = c.accent; g.beginPath(); g.moveTo(x + 14, 4); g.lineTo(x - 24, h * 0.44); g.lineTo(x - 2, h * 0.44); g.lineTo(x - 14, h * 0.76); g.lineTo(x + 26, h * 0.32); g.lineTo(x + 4, h * 0.32); g.closePath(); g.fill(); label(g, '0 СНА', x, h * 0.88, 30, '#ffffff', 110); }
  });
  s.bone('can', 'hips', [0.2, 0.03, -0.06]);
  s.add(cyl(1, 1, 1, 14, true), vinyl('#ffffff', 0.25), { bone: 'can', at: [0.03, -0.07, 0], scale: [0.034, 0.115, 0.034], region: can });
  s.add(cyl(0.82, 1, 1, 14), chrome, { bone: 'can', at: [0.03, -0.007, 0], scale: [0.034, 0.012, 0.034] });
  s.add(cyl(1, 0.8, 1, 14), chrome, { bone: 'can', at: [0.03, -0.133, 0], scale: [0.034, 0.012, 0.034] });
  s.add(ringGeo(0.037, 0.006, 14, 4), black, { bone: 'can', at: [0.03, -0.05, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 2] });

  // Пухлые щёки.
  const shape = new HeadShape([
    { y: -0.055, rx: 0.09, zf: 0.115, zb: 0.04, p: 2.3 }, { y: -0.03, rx: 0.145, zf: 0.162, zb: 0.085, p: 2.5 }, { y: 0.03, rx: 0.192, zf: 0.188, zb: 0.145, p: 2.5 }, { y: 0.1, rx: 0.2, zf: 0.188, zb: 0.18, p: 2.5 },
    { y: 0.18, rx: 0.196, zf: 0.18, zb: 0.195, p: 2.5 }, { y: 0.26, rx: 0.186, zf: 0.172, zb: 0.19, p: 2.4 }, { y: 0.32, rx: 0.15, zf: 0.14, zb: 0.155, p: 2.2 }, { y: 0.35, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]);
  neck(b, skin, 0.07);
  skull(b, shape, { skin: c.skin, mouthY: 0.025, stubble: { color: '#9a7a78', top: 0.03, k: 0.25 } });
  nose(b, shape, 0.085, { w: 0.027, h: 0.029, d: 0.034, look: vinyl('#e8ae83', 0.42), wings: true });
  // Козлиная бородка и усики.
  s.bone('goat', 'jaw', [0, -0.03, shape.front(0, -0.03) + 0.01]);
  s.add(loft([{ y: 0.012, rx: 0.026, zf: 0.018 }, { y: -0.02, rx: 0.033, zf: 0.024, z: -0.006 }, { y: -0.055, rx: 0.022, zf: 0.018, z: -0.016 }, { y: -0.09, rx: 0.005, zf: 0.005, z: -0.034 }], { seg: 10, sub: 2, top: 0.008, bottom: 0.004, mod: (a) => 1 + 0.07 * Math.sin(a * 5) }), vinyl(c.hair, 0.65), { bone: 'goat' });
  for (const k of SIDES) s.add(tube([[k * 0.006, 0.054, shape.front(0, 0.054) - 0.004], [k * 0.04, 0.05, shape.front(0.04, 0.05) - 0.005], [k * 0.07, 0.056, shape.front(0.07, 0.056) - 0.003]], (t) => 0.0075 * (1.1 - t * 0.8), { seg: 5, steps: 4 }), vinyl(c.hair, 0.65), { bone: 'head' });

  s.add(loft([{ y: 0.015, rx: 0.16, zf: 0, zb: 0.165, z: 0.025, p: 2.5 }, { y: 0.09, rx: 0.206, zf: 0.01, zb: 0.196, z: 0.012, p: 2.5 }, { y: 0.23, rx: 0.206, zf: 0.03, zb: 0.205, z: 0.005, p: 2.5 }], { seg: 16, sub: 1, top: false, mod: (a) => 1 + 0.02 * Math.sin(a * 8) }), vinyl(c.hair, 0.65), { bone: 'head' });
  // Шапка с помпоном, чёлка, наушники.
  const hat = [{ y: 0.225, rx: 0.205, zf: 0.19, zb: 0.21, p: 2.4 }, { y: 0.29, rx: 0.2, zf: 0.187, zb: 0.205, p: 2.4 }, { y: 0.345, rx: 0.16, zf: 0.152, zb: 0.168, p: 2.2 }, { y: 0.385, rx: 0.08, zf: 0.078, zb: 0.085 }];
  s.add(loft(hat, { seg: 18, sub: 2, top: 0.012, mod: (a) => 1 + 0.014 * Math.sin(a * 9) }), cloth('#5b2bd1', 0.92), { bone: 'head' });
  s.add(loft([{ y: 0.215, rx: 0.202, zf: 0.186, zb: 0.207, p: 2.4 }, { y: 0.222, rx: 0.216, zf: 0.2, zb: 0.222, p: 2.4 }, { y: 0.265, rx: 0.216, zf: 0.2, zb: 0.222, p: 2.4 }, { y: 0.273, rx: 0.202, zf: 0.186, zb: 0.207, p: 2.4 }], { seg: 18, sub: 1, top: false, bottom: false, mod: (a) => 1 + 0.012 * Math.sin(a * 9) }), cloth('#3f1ba0', 0.92), { bone: 'head' });
  for (const [x, l] of [[-0.12, 0.05], [-0.075, 0.062], [-0.03, 0.04], [0.11, 0.045]]) s.add(tube([[x, 0.23, shape.front(x, 0.23) - 0.004], [x - 0.006, 0.23 - l * 0.6, shape.front(x, 0.2) - 0.016], [x - 0.028, 0.23 - l, shape.front(x - 0.028, 0.19) - 0.01]], (t) => 0.018 * (1 - t * 0.8), { seg: 5, steps: 4 }), vinyl(c.hair, 0.6), { bone: 'head' });
  s.bone('pompom', 'head', [0, 0.385, 0]);
  s.add(ball(8), cloth(c.accent, 0.95), { bone: 'pompom', at: [0, 0.055, 0], scale: 0.058 });
  for (let i = 0; i < 9; i++) { const y = 1 - (i / 8) * 1.7, r = Math.sqrt(1 - y * y), a = i * 2.4; s.add(ball(5), cloth(i % 3 ? c.accent : '#c9ff9f', 0.95), { bone: 'pompom', at: [Math.cos(a) * r * 0.042, 0.055 + y * 0.042, Math.sin(a) * r * 0.042], scale: 0.027 }); }
  const arch: P3[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.236, 0.14 + Math.sin(a) * 0.285, 0.012]; });
  s.add(tube(arch, 0.02, { seg: 6, steps: 14, flat: 1.5, caps: false }), black, { bone: 'head' });
  for (const k of SIDES) {
    s.add(cyl(1, 1, 1, 16), black, { bone: 'head', at: [k * 0.232, 0.125, 0.012], rot: [0, 0, Math.PI / 2], scale: [0.086, 0.052, 0.078] });
    s.add(ringGeo(0.066, 0.02, 14, 4), cloth('#2c2638', 0.8), { bone: 'head', at: [k * 0.206, 0.125, 0.012], rot: [0, Math.PI / 2, 0], scale: [0.95, 1.05, 1.2] });
    s.add(ringGeo(0.066, 0.009, 16, 4), lit(c.accent, 1.1), { bone: 'head', at: [k * 0.259, 0.125, 0.012], rot: [0, Math.PI / 2, 0], scale: [0.92, 1.02, 1] });
    s.add(cyl(1, 1, 1, 12), lime, { bone: 'head', at: [k * 0.26, 0.125, 0.012], rot: [0, 0, Math.PI / 2], scale: [0.028, 0.01, 0.028] });
  }
  s.add(tube([[-0.235, 0.075, -0.03], [-0.2, 0.0, -0.13], [-0.09, 0.01, -0.215]], 0.006, { seg: 5, steps: 6 }), black, { bone: 'jaw' });
  s.add(ball(7), lit(b.teamColor, 0.6), { bone: 'jaw', at: [-0.09, 0.01, -0.215], scale: 0.014 });

  // Очки: линза-маска с бликами. На удивлении взлетают на лоб.
  const eyeY = 0.155, zf = (x: number, y: number) => shape.front(x, y);
  s.bone('shades', 'head', [0, eyeY, 0]);
  const lens = atlas.add(256, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0f0b18'); grd.addColorStop(0.75, '#2a1a4a'); grd.addColorStop(1, '#ff4fa3'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(150, 12); g.lineTo(182, 12); g.lineTo(140, 84); g.lineTo(108, 84); g.fill(); g.beginPath(); g.moveTo(196, 12); g.lineTo(206, 12); g.lineTo(164, 84); g.lineTo(154, 84); g.fill();
  });
  for (const k of SIDES) {
    const outline = warp(patch((x, y) => zf(x + k * 0.086, y + eyeY), 0, 0, 0.142, 0.102, 0.05, 8, 6), (v) => { const u = v.x / 0.071, w = v.y / 0.051; v.x *= 1 - 0.14 * w ** 4 - (w < 0 ? 0.12 * w * w : 0); v.y *= 1 - 0.16 * u ** 4; v.z += 0.014 * Math.max(u ** 6, w ** 6); });
    s.add(outline, { color: '#ffffff', rough: 0.07, metal: 0.1 }, { bone: 'shades', at: [k * 0.086, 0, 0], region: lens });
    s.add(warp(ringGeo(1, 0.09, 16, 4), (v) => { const p = (Math.abs(v.x) ** 3.2 + Math.abs(v.y) ** 3.2) ** (1 / 3.2) || 1; const q = Math.hypot(v.x, v.y) / p; v.x *= q * 0.071; v.y *= q * 0.051; v.z = v.z * 0.07 + zf(v.x + k * 0.086, v.y + eyeY) - 0.04; }), black, { bone: 'shades', at: [k * 0.086, 0, 0] });
    s.add(tube([[k * 0.157, 0.012, zf(0.157, eyeY) - 0.03], [k * 0.198, 0.012, -0.07], [k * 0.204, 0.008, 0]], 0.008, { seg: 5, steps: 4, caps: false }), black, { bone: 'shades' });
  }
  s.add(tube([[-0.02, 0.012, zf(0, eyeY) - 0.047], [0, 0.02, zf(0, eyeY) - 0.052], [0.02, 0.012, zf(0, eyeY) - 0.047]], 0.009, { seg: 5, steps: 3, caps: false }), black, { bone: 'shades' });

  return {
    body: b, hoseZ: -0.17, gripScale: GRIP,
    jiggles: [
      { bone: 'pompom', tip: [0, 0.1, 0], stiffness: 130, damping: 4.5, limit: 0.9 }, { bone: 'laceL', tip: [0, -0.13, 0], stiffness: 110, damping: 4, limit: 1 }, { bone: 'laceR', tip: [0, -0.13, 0], stiffness: 125, damping: 4, limit: 1 },
      { bone: 'goat', tip: [0, -0.09, -0.03], stiffness: 160, damping: 5, limit: 0.6 }, { bone: 'can', tip: [0, -0.13, 0], stiffness: 160, damping: 5, limit: 0.5 },
    ],
    face: {
      shape, eye: { x: 0.084, y: eyeY, r: 0.056, sink: 0.028, sx: 1.05 }, iris: '#8a5cff', lid: '#e0a980', lash: c.hair, shades: { bone: 'shades', up: 0.1 },
      brow: { w: 0.105, h: 0.0155, gap: 0.014, color: c.hair, style: 'flat', lift: 0.02 }, crossLift: 0.036, crossColor: c.accent, crossGlow: 1.3,
      mouth: { y: 0.024, w: 0.13, h: 0.07, lip: '#b86a5c', lipSize: 0.007 },
      moods: { idle: { smile: 0.6, skew: -0.55, open: 0.05, teeth: 0.8, asym: 0.3 }, dead: { shades: 0 } },
    },
  };
};
