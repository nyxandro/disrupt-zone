/** Сэм Альтушман: глаза-блюдца, серый свитер, кудри-пружинки и рюкзак с кнопкой «СТОП AGI». */
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, cloth, gold, lit, suf, tubeRings, vinyl } from '../model/body';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cyl, loft, patch, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, ears, neck, nose, skull } from './parts';

export const altush: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, skin = vinyl(c.skin, 0.46), wool = cloth('#ffffff', 0.92), grey = cloth(c.main, 0.92), rib = cloth('#6b7484', 0.92);
  const jeans = cloth('#2f4470', 0.85), hair = vinyl(c.hair, 0.6), pack = vinyl('#178a6d', 0.5);

  const knit = atlas.add(1000, 460, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    g.lineWidth = 5; g.lineCap = 'round';
    for (let y = 0; y < h; y += 15) for (let x = 0; x < w; x += 20) {
      g.strokeStyle = (x / 20) % 6 === 0 ? '#5f6878' : (x / 20 + y / 15) % 2 ? '#8b94a4' : '#737c8b';
      g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 10, y + 9); g.lineTo(x + 18, y); g.stroke();
    }
  });
  const rings = [
    { y: 0.83, rx: 0.184, zf: 0.14, zb: 0.132, p: 2.5 }, { y: 0.87, rx: 0.211, zf: 0.156, zb: 0.146, p: 2.5 }, { y: 0.98, rx: 0.2, zf: 0.155, zb: 0.142, p: 2.5 }, { y: 1.1, rx: 0.205, zf: 0.156, zb: 0.142, p: 2.5 },
    { y: 1.22, rx: 0.214, zf: 0.15, zb: 0.142, p: 2.5 }, { y: 1.31, rx: 0.205, zf: 0.135, zb: 0.134, p: 2.4 }, { y: 1.365, rx: 0.155, zf: 0.106, zb: 0.115, p: 2.2 }, { y: 1.4, rx: 0.1, zf: 0.088, zb: 0.09 },
  ];
  b.torso(rings, wool, { region: knit, top: 0.01, bottom: 0 });
  b.trim(rings, 0.876);
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 })));
  b.torso([{ y: 0.81, rx: 0.182, zf: 0.138, zb: 0.13, p: 2.5 }, { y: 0.818, rx: 0.206, zf: 0.148, zb: 0.14, p: 2.5 }, { y: 0.86, rx: 0.206, zf: 0.15, zb: 0.142, p: 2.5 }], rib, { sub: 1, mod: (a) => 1 + 0.012 * Math.sin(a * 10) });
  s.add(ringGeo(0.092, 0.021, 18, 6), rib, { bone: 'chest', at: [0, 0.25, 0], rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1.06, 1, 1.2] });
  b.torso([{ y: 0.73, rx: 0.15, zf: 0.105, zb: 0.115, p: 2.4 }, { y: 0.79, rx: 0.18, zf: 0.13, zb: 0.13, p: 2.5 }, { y: 0.84, rx: 0.18, zf: 0.13, zb: 0.126, p: 2.5 }], jeans, { bottom: 0.03, sub: 1 });

  // Значок «AGI скоро»: болтается на булавке.
  const pin = atlas.add(200, 200, (g, w, h) => {
    g.fillStyle = c.accent; g.fillRect(0, 0, w, h); g.strokeStyle = '#eafff6'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h / 2, 88, 0, 7); g.stroke();
    label(g, 'AGI', w / 2, h * 0.41, 76, '#ffffff', 150); label(g, 'СКОРО', w / 2, h * 0.68, 38, '#ffe27a', 140);
  });
  const pz = chest.front(-0.085, 0.075);
  s.bone('pin', 'chest', [-0.09, 0.13, pz - 0.006]);
  disc(b, 'pin', [0, -0.055, -0.004], 0.058, 0.014, vinyl(c.accent, 0.25), 18);
  s.add(patch((x, y) => -Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 0.006)) * 0.007, 0, 0, 0.082, 0.082, 0, 4, 4), vinyl('#ffffff', 0.25), { bone: 'pin', at: [0, -0.055, -0.008], region: pin });

  for (const side of SIDES) {
    b.arm(side, tubeRings([[0, 0.086], [-0.1, 0.09], [-0.21, 0.08], [-0.27, 0.079], [-0.34, 0.081], [-0.44, 0.074], [-0.475, 0.076]]), grey, { joint: 0.09, elbow: 0.079 });
    s.add(loft(tubeRings([[-0.028, 0.062], [-0.022, 0.07], [0.02, 0.071], [0.03, 0.062]]), { seg: 12, sub: 1, mod: (a) => 1 + 0.03 * Math.sin(a * 6) }), rib, { bone: `hand${suf(side)}`, at: [0, 0.03, 0] });
    b.armband(side, -0.095, 0.093);
    b.hand(side, skin, { scale: GRIP });
    b.leg(side, tubeRings([[0, 0.095], [-0.08, 0.105], [-0.16, 0.104], [-0.27, 0.094], [-0.36, 0.091], [-0.48, 0.087], [-0.6, 0.088], [-0.665, 0.101, 0.008]]), jeans, { knee: 0.092, joint: 0.097 });
    b.sneaker(side, { scale: 1.14, upper: vinyl('#f7f4ec', 0.5), sole: vinyl('#e9edf2', 0.5), toe: vinyl('#ffffff', 0.4), lace: vinyl(c.accent) });
    // Лямки рюкзака.
    s.add(tube([[side * 0.13, 0.17, 0.12], [side * 0.145, 0.235, 0.02], [side * 0.14, 0.175, chest.front(0.14, 0.175) - 0.008], [side * 0.15, 0.05, chest.front(0.15, 0.05) - 0.01], [side * 0.195, -0.06, -0.03], [side * 0.16, -0.08, 0.12]], 0.024, { seg: 5, steps: 13, flat: 0.45, caps: false }), pack, { bone: 'chest' });
  }

  // Рюкзак с тревожной кнопкой.
  s.bone('pack', 'chest', [0, 0.16, 0.13]);
  s.add(loft([{ y: -0.29, rx: 0.13, zf: 0.05, zb: 0.075, p: 3.4 }, { y: -0.27, rx: 0.15, zf: 0.055, zb: 0.095, p: 3.4 }, { y: -0.1, rx: 0.152, zf: 0.055, zb: 0.1, p: 3.2 }, { y: 0.0, rx: 0.14, zf: 0.05, zb: 0.09, p: 2.8 }, { y: 0.04, rx: 0.1, zf: 0.035, zb: 0.06, p: 2.4 }], { seg: 18, sub: 1, top: 0.012, bottom: 0.012 }), pack, { bone: 'pack', at: [0, 0, 0.045] });
  s.add(gBox(0.22, 0.1, 0.05, 0.02, 1), vinyl('#0f6f57', 0.5), { bone: 'pack', at: [0, -0.21, 0.135] });
  const warn = atlas.add(360, 220, (g, w, h) => {
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a2b';
    for (let i = -2; i < 14; i++) for (const y of [0, h - 30]) { g.beginPath(); g.moveTo(i * 36, y + 30); g.lineTo(i * 36 + 18, y); g.lineTo(i * 36 + 36, y); g.lineTo(i * 36 + 18, y + 30); g.fill(); }
    label(g, 'СТОП AGI', w / 2, h * 0.4, 66, '#e0202e', w - 24); label(g, 'НЕ ТРОГАТЬ', w / 2, h * 0.68, 44, '#1b1a2b', w - 40);
  });
  s.add(patch(() => 0, 0, 0, 0.2, 0.12, 0, 1, 1), vinyl('#ffffff', 0.45), { bone: 'pack', at: [0, -0.205, 0.162], rot: [0, Math.PI, 0], region: warn });
  s.add(cyl(1, 1.12, 1, 16), vinyl('#e9edf2', 0.35), { bone: 'pack', at: [0, -0.075, 0.15], rot: [Math.PI / 2, 0, 0], scale: [0.058, 0.024, 0.058] });
  s.add(ball(14), lit('#ff2436', 0.8), { bone: 'pack', at: [0, -0.075, 0.16], scale: [0.046, 0.046, 0.03] });
  s.add(tube([[-0.035, 0.035, 0.045], [-0.03, 0.075, 0.045], [0.03, 0.075, 0.045], [0.035, 0.035, 0.045]], 0.009, { seg: 5, steps: 6, caps: false }), pack, { bone: 'pack' });

  // Голова-яйцо: широкий лоб, маленький подбородок.
  const shape = new HeadShape([
    { y: -0.055, rx: 0.075, zf: 0.1, zb: 0.03, p: 2.2 }, { y: -0.03, rx: 0.125, zf: 0.15, zb: 0.075, p: 2.3 }, { y: 0.03, rx: 0.172, zf: 0.181, zb: 0.135, p: 2.4 }, { y: 0.1, rx: 0.193, zf: 0.188, zb: 0.175, p: 2.4 },
    { y: 0.18, rx: 0.2, zf: 0.186, zb: 0.195, p: 2.4 }, { y: 0.26, rx: 0.194, zf: 0.178, zb: 0.192, p: 2.3 }, { y: 0.33, rx: 0.155, zf: 0.143, zb: 0.155, p: 2.2 }, { y: 0.37, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]);
  neck(b, skin, 0.066);
  skull(b, shape, { skin: c.skin, blush: '#ff6f61', mouthY: 0.012 });
  nose(b, shape, 0.066, { w: 0.021, h: 0.024, d: 0.03, look: vinyl('#f0bf9c', 0.42) });
  ears(b, 0.196, 0.1, 0.02, skin, 1.12);

  s.add(loft([{ y: 0.05, rx: 0.17, zf: 0, zb: 0.17, z: 0.03, p: 2.4 }, { y: 0.12, rx: 0.202, zf: 0.03, zb: 0.205, z: 0.01, p: 2.4 }, { y: 0.22, rx: 0.212, zf: 0.1, zb: 0.212, p: 2.3 }, { y: 0.3, rx: 0.195, zf: 0.168, zb: 0.198, p: 2.2 }, { y: 0.36, rx: 0.13, zf: 0.125, zb: 0.13 }], { seg: 16, sub: 1, top: 0.03 }), { ...hair, color: '#5f3f25' }, { bone: 'head' });
  // Кудри тремя охапками, каждая со своей пружиной.
  const tuft = (name: string, at: P3, tip: P3, list: readonly (readonly [number, number, number, number])[]) => {
    s.bone(name, 'head', at);
    for (const [x, y, z, r] of list) s.add(ball(8), hair, { bone: name, at: [x - at[0], y - at[1], z - at[2]], scale: [r, r * 0.92, r], rot: [x * 9, y * 7, z * 5] });
    return { bone: name, tip, stiffness: 210, damping: 7, limit: 0.35 };
  };
  const back = tuft('hairB', [0, 0.2, 0.08], [0, 0.05, 0.16], [[-0.115, 0.21, 0.135, 0.085], [0, 0.185, 0.17, 0.09], [0.115, 0.21, 0.135, 0.085], [-0.085, 0.1, 0.15, 0.072], [0.085, 0.1, 0.15, 0.072], [0, 0.065, 0.155, 0.062], [-0.055, 0.3, 0.13, 0.082], [0.065, 0.29, 0.13, 0.085]]);
  const top = tuft('hairT', [0, 0.3, 0], [0, 0.15, 0], [[-0.09, 0.355, -0.06, 0.07], [0.015, 0.385, -0.05, 0.075], [0.105, 0.35, -0.055, 0.068], [-0.07, 0.37, 0.05, 0.08], [0.07, 0.375, 0.05, 0.078], [-0.03, 0.33, -0.135, 0.055], [0.065, 0.32, -0.135, 0.05], [-0.115, 0.3, -0.115, 0.05]]);
  const left = tuft('hairL', [-0.16, 0.25, 0.02], [-0.09, 0.05, 0], [[-0.175, 0.29, 0.01, 0.068], [-0.2, 0.22, 0.05, 0.056], [-0.2, 0.2, -0.03, 0.036]]);
  const right = tuft('hairR', [0.16, 0.25, 0.02], [0.09, 0.05, 0], [[0.175, 0.29, 0.01, 0.068], [0.2, 0.22, 0.05, 0.056], [0.2, 0.2, -0.03, 0.036], [0.165, 0.29, -0.085, 0.05]]);
  // Две выбившиеся пружинки.
  const coil = (name: string, at: P3, rot: P3, n: number) => {
    s.bone(name, 'head', at);
    const pts: P3[] = Array.from({ length: n * 4 + 1 }, (_, i) => [Math.cos(i * Math.PI / 2) * (0.02 - i * 0.0007), i * 0.0075, Math.sin(i * Math.PI / 2) * (0.02 - i * 0.0007)]);
    s.add(tube(pts, 0.0095, { seg: 4, steps: n * 6 }), hair, { bone: name, rot });
    return { bone: name, tip: [Math.sin(-rot[2]) * 0.1, 0.1, 0] as P3, stiffness: 150, damping: 3.5, limit: 1.1 };
  };
  const c1 = coil('coil1', [0.03, 0.43, 0], [0, 0, -0.35], 3), c2 = coil('coil2', [-0.08, 0.41, 0.03], [0, 0, 0.6], 2);
  disc(b, 'pin', [0, 0.005, 0], 0.008, 0.012, gold, 8);

  return {
    body: b, hoseZ: -0.16, gripScale: GRIP,
    jiggles: [back, top, left, right, c1, c2, { bone: 'pin', tip: [0, -0.1, 0], stiffness: 170, damping: 4, limit: 0.8 }, { bone: 'pack', tip: [0, -0.25, 0.05], stiffness: 260, damping: 11, limit: 0.2 }],
    face: {
      shape, eye: { x: 0.087, y: 0.158, r: 0.08, sink: 0.044, sx: 1, sy: 1.12, sz: 0.95 }, iris: '#3f9c86', irisSize: 0.46, lid: '#eec39f', lash: '#6a4a32',
      brow: { w: 0.1, h: 0.0135, gap: 0.016, color: '#6a4628', style: 'arch' },
      mouth: { y: 0.008, w: 0.11, h: 0.062, lip: '#cf7f6c', lipSize: 0.007 },
      moods: { idle: { up: 0.02, low: 0, browY: 0.45, browTilt: -0.18, smile: 0.5, open: 0.1, teeth: 0.9, w: 0.85, dart: 1.3 }, smug: { up: 0.3, low: 0.2 }, angry: { up: 0.22, low: 0.22 } },
    },
  };
};
