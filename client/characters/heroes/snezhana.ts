/** Снежана из эйчар: рыжая башня с карандашом, фиолетовый пиджак с плечами, острые очки, хищная улыбка, планшетка на бедре. */
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, chrome, cloth, gold, suf, tubeRings, vinyl } from '../model/body';
import { smooth } from '../model/sculpt';
import type { SkinFn } from '../model/sculpt';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cyl, loft, patch, plate, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { neck, nose, skull, warp } from './parts';

export const snezhana: MakePlan = (hero, team) => {
  const b = new Body(hero, team, { shoulderX: 0.265 }), { s, atlas } = b, c = b.def.colors, skin = vinyl(c.skin, 0.44), violet = cloth(c.main, 0.68), deep = cloth('#4c1fae', 0.7), white = cloth('#ffffff', 0.68);
  const hair = vinyl(c.hair, 0.42), yellow = vinyl(c.accent, 0.3), shirt = cloth('#fbf7ff', 0.7);

  const back = atlas.add(1000, 440, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6a30dd'; g.lineWidth = 4; for (let x = 8; x < w; x += 33) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.save(); g.translate(w * 0.75, h * 0.32); g.rotate(-0.06); g.strokeStyle = c.accent; g.lineWidth = 6; g.strokeRect(-104, -52, 208, 104); label(g, 'МЫ ЖЕ', 0, -22, 40, c.accent, 190); label(g, 'СЕМЬЯ', 0, 22, 48, c.accent, 190); g.restore();
  });
  const rings = [
    { y: 0.76, rx: 0.258, zf: 0.2, zb: 0.196, p: 2.3 }, { y: 0.84, rx: 0.228, zf: 0.168, zb: 0.166, p: 2.4 }, { y: 0.93, rx: 0.18, zf: 0.13, zb: 0.126, p: 2.3 }, { y: 1.01, rx: 0.172, zf: 0.13, zb: 0.122, p: 2.3 }, { y: 1.12, rx: 0.196, zf: 0.152, zb: 0.134, p: 2.4 },
    { y: 1.22, rx: 0.216, zf: 0.158, zb: 0.142, p: 2.5 }, { y: 1.32, rx: 0.22, zf: 0.136, zb: 0.138, p: 2.5 }, { y: 1.37, rx: 0.16, zf: 0.105, zb: 0.115, p: 2.2 }, { y: 1.4, rx: 0.09, zf: 0.08, zb: 0.085 },
  ];
  // Баска пиджака наполовину идёт за бёдрами, иначе колено в прыжке прошивает подол.
  const hem: SkinFn = (p) => (p.y < 0.88 && Math.abs(p.x) > 0.02 ? ['hips', p.x < 0 ? 'hipL' : 'hipR', smooth(0.88, 0.77, p.y) * smooth(0.02, 0.13, Math.abs(p.x)) * 0.62] : b.spineSkin(p));
  b.torso(rings, white, { region: back, top: 0.01, bottom: 0, skin: hem });
  b.trim(rings, 0.776, 0.022, 0.0045, hem);
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 }))), front = (x: number, y: number, k: number) => chest.front(x, y) - k;
  const lay = (pts: readonly (readonly [number, number])[], lift: number) => warp(plate(pts, 0.008, 0.002, 1), (v) => { v.z += front(v.x, v.y, lift); });
  // Рубашка в вырезе, лацканы, воротник, брошь.
  s.add(warp(patch(() => 0, 0, 0, 1, 1, 0, 6, 6), (v) => { const t = v.y + 0.5; v.x *= 0.012 + t * 0.15; v.y = 0.02 + t * 0.2; v.z = front(v.x, v.y, 0.005); }), shirt, { bone: 'chest' });
  for (const k of SIDES) {
    const q = (x: number, y: number): [number, number] => [k * x, y], order = (p: [number, number][]) => (k > 0 ? p : p.reverse());
    s.add(lay(order([q(0.004, 0.005), q(0.06, 0.09), q(0.115, 0.1), q(0.1, 0.145), q(0.122, 0.155), q(0.098, 0.21), q(0.066, 0.215), q(0.05, 0.12)]), 0.013), deep, { bone: 'chest' });
    s.add(tube([[k * 0.012, 0.196, front(0.012, 0.196, 0.016)], [k * 0.056, 0.222, front(0.056, 0.222, 0.012)], [k * 0.09, 0.252, -0.02], [k * 0.06, 0.262, 0.07], [0, 0.262, 0.09]], 0.021, { seg: 5, steps: 8, flat: 0.5 }), shirt, { bone: 'chest' });
  }
  s.add(ball(9), vinyl('#ff3b47', 0.12), { bone: 'chest', at: [0, 0.188, front(0, 0.188, 0.018)], scale: [0.019, 0.022, 0.012] });
  s.add(ringGeo(0.022, 0.006, 12, 4), gold, { bone: 'chest', at: [0, 0.188, front(0, 0.188, 0.014)], scale: [1, 1.15, 1] });
  for (const y of [-0.02, -0.09, -0.16]) s.add(cyl(1, 1, 1, 12), gold, { bone: y > -0.05 ? 'chest' : 'spine', at: [0, y > -0.05 ? y : y + 0.17, front(0, y, 0.004)], rot: [Math.PI / 2, 0, 0], scale: [0.017, 0.012, 0.017] });
  b.band(0.965, 0.18, 0.135, 0.128, 2.3, 0.022, yellow);
  const badge = atlas.add(150, 100, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = c.accent; g.fillRect(0, 0, w, 26); label(g, 'HR', w / 2, 66, 60, c.main, 130); });
  s.add(patch((x, y) => chest.front(x + 0.125, y + 0.06), 0, 0, 0.075, 0.052, 0.009, 3, 2), vinyl('#ffffff', 0.35), { bone: 'chest', at: [0.125, 0.06, 0], region: badge });

  b.torso([{ y: 0.72, rx: 0.15, zf: 0.108, zb: 0.12, p: 2.4 }, { y: 0.79, rx: 0.182, zf: 0.132, zb: 0.138, p: 2.4 }, { y: 0.88, rx: 0.17, zf: 0.122, zb: 0.122, p: 2.4 }], deep, { bottom: 0.03, sub: 1 });
  for (const side of SIDES) {
    b.arm(side, tubeRings([[0, 0.078], [-0.1, 0.082], [-0.21, 0.071], [-0.27, 0.07], [-0.34, 0.073], [-0.44, 0.066], [-0.48, 0.074]]), violet, { elbow: 0.071 });
    // Подплечники.
    s.add(ball(12), violet, { bone: `shoulder${suf(side)}`, at: [0, 0.012, 0], scale: [0.108, 0.086, 0.108] });
    s.add(loft(tubeRings([[-0.02, 0.058], [-0.012, 0.064], [0.012, 0.064], [0.02, 0.058]]), { seg: 12, sub: 1 }), shirt, { bone: `hand${suf(side)}`, at: [0, 0.018, 0] });
    b.armband(side, -0.1, 0.084);
    b.hand(side, skin, { scale: GRIP * 0.95, nail: vinyl('#ff2f55', 0.15) });
    b.leg(side, tubeRings([[0, 0.094], [-0.08, 0.103], [-0.16, 0.102], [-0.27, 0.09], [-0.36, 0.086], [-0.48, 0.088], [-0.6, 0.096], [-0.645, 0.102]]), deep, { knee: 0.088, joint: 0.096 });
    // Туфли на толстом каблуке.
    const bone = `foot${suf(side)}`, rot: P3 = [0, -side * 0.12, 0], at: P3 = [side * 0.008, -0.1, 0];
    s.add(loft([{ y: 0.022, rx: 0.062, zf: 0.17, zb: 0.03, z: 0, p: 2.1 }, { y: 0.05, rx: 0.07, zf: 0.176, zb: 0.075, p: 2.2 }, { y: 0.085, rx: 0.068, zf: 0.142, zb: 0.09, p: 2.1 }, { y: 0.12, rx: 0.062, zf: 0.07, zb: 0.086 }, { y: 0.17, rx: 0.064, zf: 0.06, zb: 0.08 }], { seg: 16, sub: 1, top: 0, bottom: 0 }), yellow, { bone, at, rot });
    s.add(loft([{ y: 0, rx: 0.07, zf: 0.186, zb: -0.03, z: 0, p: 2.1 }, { y: 0.024, rx: 0.072, zf: 0.188, zb: 0.0, z: 0, p: 2.1 }].map((r) => ({ ...r, zb: 0.03 })), { seg: 14, sub: 1 }), b.teamLook, { bone, at, rot });
    s.add(cyl(0.9, 0.7, 1, 12), b.teamLook, { bone, at: [side * 0.002, -0.066, 0.058], rot, scale: [0.056, 0.07, 0.05] });
  }

  // Планшетка со списком на увольнение.
  const list = atlas.add(220, 300, (g, w, h) => {
    g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); label(g, 'УВОЛИТЬ', w / 2, 34, 40, '#1b1a2b', w - 20);
    ['ВАЛЕРУ', 'ПАЛЫЧА', 'ВСЕХ'].forEach((t, i) => { g.strokeStyle = '#1b1a2b'; g.lineWidth = 5; g.strokeRect(18, 72 + i * 52, 30, 30); label(g, t, 132, 90 + i * 52, 32, '#3a3d4d', 150); g.strokeStyle = '#ff2f55'; g.lineWidth = 9; g.beginPath(); g.moveTo(20, 86 + i * 52); g.lineTo(32, 102 + i * 52); g.lineTo(56, 64 + i * 52); g.stroke(); });
    g.save(); g.translate(w / 2, 256); g.rotate(-0.12); g.strokeStyle = '#ff2f55'; g.lineWidth = 6; g.strokeRect(-88, -26, 176, 52); label(g, 'СЕМЬЯ!', 0, 2, 38, '#ff2f55', 160); g.restore();
  });
  // Висит сзади на бедре: приговор читает тот, кто бежит следом.
  s.bone('board', 'hipL', [-0.012, -0.05, 0.122]);
  s.add(gBox(0.17, 0.24, 0.016, 0), vinyl('#8a5a34', 0.6), { bone: 'board', at: [0, -0.115, 0.002] });
  s.add(patch(() => 0, 0, 0, 0.15, 0.205, 0, 1, 1), vinyl('#ffffff', 0.7), { bone: 'board', at: [0, -0.125, 0.012], rot: [0, Math.PI, 0], region: list });
  s.add(gBox(0.08, 0.026, 0.03, 0), chrome, { bone: 'board', at: [0, -0.004, 0.006] });

  // Лицо сердечком.
  const shape = new HeadShape([
    { y: -0.06, rx: 0.05, zf: 0.09, zb: 0.02, p: 2 }, { y: -0.035, rx: 0.105, zf: 0.142, zb: 0.07, p: 2.1 }, { y: 0.02, rx: 0.162, zf: 0.177, zb: 0.13, p: 2.3 }, { y: 0.09, rx: 0.19, zf: 0.185, zb: 0.17, p: 2.4 },
    { y: 0.17, rx: 0.197, zf: 0.183, zb: 0.19, p: 2.4 }, { y: 0.25, rx: 0.19, zf: 0.174, zb: 0.19, p: 2.3 }, { y: 0.32, rx: 0.15, zf: 0.138, zb: 0.152, p: 2.2 }, { y: 0.36, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]);
  neck(b, skin, 0.058);
  skull(b, shape, { skin: c.skin, blush: '#ff5d6c', mouthY: 0.018 });
  nose(b, shape, 0.078, { w: 0.019, h: 0.026, d: 0.034, look: vinyl('#f1bf9f', 0.42), droop: -0.1 });
  s.add(ball(6), vinyl('#5a2a1a'), { bone: 'jaw', at: [-0.07, -0.002, shape.front(-0.07, -0.002)], scale: 0.0065 });

  // Причёска: гладкая шапка волос, косая чёлка, башня-пучок с карандашом.
  s.add(loft([{ y: 0.0, rx: 0.13, zf: 0, zb: 0.14, z: 0.03, p: 2.3 }, { y: 0.07, rx: 0.196, zf: 0.0, zb: 0.185, z: 0.02, p: 2.4 }, { y: 0.17, rx: 0.212, zf: 0.05, zb: 0.21, z: 0.0, p: 2.4 }, { y: 0.26, rx: 0.206, zf: 0.16, zb: 0.206, p: 2.3 }, { y: 0.325, rx: 0.168, zf: 0.158, zb: 0.17, p: 2.2 }, { y: 0.365, rx: 0.1, zf: 0.1, zb: 0.105 }], { seg: 24, sub: 2, top: 0.015, mod: (a, v) => 1 + 0.012 * Math.sin(a * 9 + v * 6) }), hair, { bone: 'head' });
  s.add(tube([[-0.05, 0.315, shape.front(-0.05, 0.31) - 0.012], [0.06, 0.29, shape.front(0.06, 0.29) - 0.026], [0.15, 0.235, shape.front(0.15, 0.235) - 0.02], [0.2, 0.15, -0.05]], (t) => 0.045 * (1 - t * 0.55), { seg: 7, steps: 8, flat: 0.62 }), hair, { bone: 'head' });
  s.add(tube([[-0.04, 0.315, shape.front(-0.04, 0.31) - 0.01], [-0.13, 0.275, shape.front(-0.13, 0.275) - 0.016], [-0.195, 0.19, -0.06]], (t) => 0.036 * (1 - t * 0.5), { seg: 7, steps: 6, flat: 0.62 }), hair, { bone: 'head' });
  for (const k of SIDES) {
    const n = `lock${suf(k)}`; s.bone(n, 'head', [k * 0.196, 0.15, -0.055]);
    s.add(tube([[0, 0.02, 0], [k * 0.014, -0.04, -0.012], [k * -0.004, -0.09, 0.0], [k * 0.02, -0.135, -0.01]], (t) => 0.015 * (1.05 - t * 0.7), { seg: 5, steps: 7 }), hair, { bone: n });
    const e = `ring${suf(k)}`; s.bone(e, 'head', [k * 0.205, 0.075, 0]);
    s.add(ringGeo(0.031, 0.0065, 16, 5), gold, { bone: e, at: [0, -0.034, 0], rot: [0, 1.1, 0] });
  }
  s.bone('bun', 'head', [0, 0.355, 0.015]);
  const swirl = (a: number, v: number) => 1 + 0.055 * Math.sin(a * 5 + v * 7);
  s.add(loft([{ y: 0, rx: 0.075, zf: 0.075 }, { y: 0.035, rx: 0.112, zf: 0.11 }, { y: 0.075, rx: 0.088, zf: 0.086 }, { y: 0.105, rx: 0.076, zf: 0.075 }], { seg: 20, sub: 3, top: 0.012, bottom: 0, mod: swirl }), hair, { bone: 'bun' });
  s.add(loft([{ y: 0.075, rx: 0.06, zf: 0.06 }, { y: 0.115, rx: 0.084, zf: 0.082 }, { y: 0.15, rx: 0.06, zf: 0.058 }, { y: 0.172, rx: 0.02, zf: 0.02 }], { seg: 18, sub: 3, top: 0.008, bottom: 0, mod: swirl }), hair, { bone: 'bun' });
  s.add(ringGeo(0.079, 0.012, 16, 5), yellow, { bone: 'bun', at: [0, 0.082, 0], rot: [Math.PI / 2, 0, 0] });
  s.add(cyl(1, 1, 1, 6), vinyl('#ffb52e', 0.4), { bone: 'bun', at: [0, 0.045, 0.005], rot: [0.25, 0, 1.15], scale: [0.0105, 0.29, 0.0105] });
  const tip = (d: number): P3 => [-Math.sin(1.15) * d, 0.045 + Math.cos(1.15) * d, 0.005 + d * 0.1];
  s.add(ball(7), vinyl('#ff6f86'), { bone: 'bun', at: tip(0.15), scale: 0.013 }); s.add(ball(7), vinyl('#1b1a2b'), { bone: 'bun', at: tip(-0.148), scale: [0.012, 0.008, 0.008], rot: [0, 0, 1.15 + Math.PI / 2] });

  // Очки «кошачий глаз» с острыми концами.
  const eyeY = 0.152;
  for (const k of SIDES) {
    const pts: P3[] = ([[-0.066, 0.02], [-0.05, 0.052], [0.02, 0.066], [0.118, 0.098], [0.084, 0.01], [0.04, -0.056], [-0.03, -0.054], [-0.062, -0.02]] as const).map(([x, y]) => { const wx = 0.085 + x; return [k * wx, eyeY + y, shape.front(Math.min(wx, 0.165), eyeY + y * 0.6) - 0.036]; });
    s.add(tube(pts, (t) => 0.0088 + 0.006 * Math.exp(-(((t - 0.4) / 0.08) ** 2)), { seg: 5, steps: 26, closed: true }), yellow, { bone: 'head' });
    s.add(tube([[k * 0.178, eyeY + 0.05, shape.front(0.165, eyeY) - 0.03], [k * 0.21, eyeY + 0.02, -0.03]], 0.0075, { seg: 5, steps: 3, caps: false }), yellow, { bone: 'head' });
  }
  s.add(tube([[-0.024, eyeY + 0.018, shape.front(0, eyeY) - 0.037], [0, eyeY + 0.028, shape.front(0, eyeY) - 0.042], [0.024, eyeY + 0.018, shape.front(0, eyeY) - 0.037]], 0.0075, { seg: 5, steps: 3, caps: false }), yellow, { bone: 'head' });

  return {
    body: b, hoseZ: -0.17, gripScale: GRIP * 0.95,
    jiggles: [
      { bone: 'bun', tip: [0, 0.16, 0], stiffness: 230, damping: 6, limit: 0.4 }, { bone: 'lockL', tip: [0, -0.13, 0], stiffness: 140, damping: 4.5, limit: 0.8 }, { bone: 'lockR', tip: [0, -0.13, 0], stiffness: 155, damping: 4.5, limit: 0.8 },
      { bone: 'ringL', tip: [0, -0.06, 0], stiffness: 130, damping: 3, limit: 1 }, { bone: 'ringR', tip: [0, -0.06, 0], stiffness: 145, damping: 3, limit: 1 }, { bone: 'board', tip: [0, -0.2, 0], stiffness: 200, damping: 6, limit: 0.3 },
    ],
    face: {
      shape, eye: { x: 0.084, y: eyeY, r: 0.062, sink: 0.033, sx: 1.02, sy: 1.0 }, iris: '#9acb2e', irisSize: 0.62, lid: '#b48ae8', lash: '#2a1220', lashes: true, crossLift: 0.004,
      brow: { w: 0.115, h: 0.0125, gap: 0.03, color: '#a83210', style: 'arch', lift: 0.02 },
      mouth: { y: 0.008, w: 0.155, h: 0.066, lip: '#d3143f', lipSize: 0.0115, sharp: true },
      moods: { idle: { up: 0.36, low: 0.26, tilt: 0.2, browTilt: 0.28, asym: 0.45, smile: 0.95, open: 0.42, teeth: 0.8, w: 1, dart: 0.6 }, smug: { open: 0.4, w: 1.15 }, laugh: { teeth: 0.5 } },
    },
  };
};
