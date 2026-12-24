/** Клод Извинюк: голова-звёздочка с живыми лучами, виноватые брови домиком, бабочка, жилетка с заплатками и «Конституция» под мышкой. */
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, cloth, gold, suf, tubeRings, vinyl } from '../model/body';
import { HeadShape, ball, loft, patch, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, neck, skull, warp } from './parts';

/** Лучи: угол от правого бока вверх (градусы), длина от центра. Вниз — короткие, чтобы не лезли в воротник. */
const RAYS: readonly (readonly [number, number])[] = [[4, 0.292], [31, 0.27], [58, 0.3], [84, 0.275], [109, 0.302], [137, 0.268], [163, 0.297], [190, 0.268], [216, 0.262], [-38, 0.258], [-13, 0.27]];

export const klod: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, clay = vinyl(c.main, 0.42), cream = cloth(c.accent, 0.75), brown = cloth(c.hair, 0.8), white = cloth('#ffffff', 0.85), dark = vinyl('#4a2418', 0.45);

  const vest = atlas.add(1000, 460, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    // Ромбы на жилетке.
    for (let y = -40; y < h + 40; y += 68) for (let x = 0; x < w; x += 50) { g.fillStyle = (x / 50) % 2 ? '#c5633f' : '#e28f70'; g.beginPath(); g.moveTo(x + 25, y); g.lineTo(x + 50, y + 34); g.lineTo(x + 25, y + 68); g.lineTo(x, y + 34); g.fill(); }
    g.strokeStyle = '#f5efe6'; g.lineWidth = 2.5; g.setLineDash([9, 7]); for (let x = -h; x < w + h; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.735, h); g.moveTo(x, 0); g.lineTo(x - h * 0.735, h); g.stroke(); } g.setLineDash([]);
    g.fillStyle = c.hair; g.beginPath(); g.roundRect(w * 0.75 - 118, h * 0.2, 236, 128, 16); g.fill();
    label(g, 'ИЗВИНИТЕ', w * 0.75, h * 0.31, 44, c.accent, 212); label(g, 'ЗА СПИНУ', w * 0.75, h * 0.41, 40, c.accent, 212);
  });
  const rings = [
    { y: 0.82, rx: 0.186, zf: 0.142, zb: 0.134, p: 2.5 }, { y: 0.86, rx: 0.212, zf: 0.16, zb: 0.148, p: 2.5 }, { y: 0.97, rx: 0.206, zf: 0.168, zb: 0.146, p: 2.5 }, { y: 1.09, rx: 0.208, zf: 0.166, zb: 0.146, p: 2.5 },
    { y: 1.21, rx: 0.214, zf: 0.156, zb: 0.146, p: 2.5 }, { y: 1.3, rx: 0.204, zf: 0.138, zb: 0.138, p: 2.4 }, { y: 1.36, rx: 0.15, zf: 0.106, zb: 0.112, p: 2.2 }, { y: 1.395, rx: 0.095, zf: 0.085, zb: 0.088 },
  ];
  b.torso(rings, white, { region: vest, top: 0.01, bottom: 0 });
  b.trim(rings, 0.866);
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 })));
  b.torso([{ y: 0.795, rx: 0.18, zf: 0.136, zb: 0.128, p: 2.5 }, { y: 0.803, rx: 0.206, zf: 0.15, zb: 0.142, p: 2.5 }, { y: 0.85, rx: 0.208, zf: 0.155, zb: 0.144, p: 2.5 }], brown, { sub: 1, mod: (a) => 1 + 0.012 * Math.sin(a * 10) });
  b.torso([{ y: 0.72, rx: 0.15, zf: 0.105, zb: 0.115, p: 2.4 }, { y: 0.78, rx: 0.182, zf: 0.132, zb: 0.13, p: 2.5 }, { y: 0.83, rx: 0.18, zf: 0.13, zb: 0.126, p: 2.5 }], brown, { bottom: 0.03, sub: 1 });
  // Рубашка в V-вырезе, воротничок, пуговицы, бабочка.
  s.add(warp(patch(() => 0, 0, 0, 1, 1, 0, 6, 6), (v) => { const t = v.y + 0.5; v.x *= 0.008 + t * 0.19; v.y = 0.035 + t * 0.185; v.z = chest.front(v.x, v.y) - 0.005; }), cream, { bone: 'chest' });
  for (const k of SIDES) {
    s.add(tube([[k * 0.004, 0.03, chest.front(0, 0.03) - 0.006], [k * 0.05, 0.125, chest.front(0.05, 0.125) - 0.006], [k * 0.1, 0.225, chest.front(0.1, 0.215) - 0.002], [k * 0.105, 0.25, 0.02], [0, 0.25, 0.1]], 0.012, { seg: 5, steps: 10 }), brown, { bone: 'chest' });
    s.add(tube([[k * 0.008, 0.215, chest.front(0, 0.2) - 0.004], [k * 0.06, 0.225, chest.front(0.05, 0.215) + 0.002], [k * 0.088, 0.258, -0.015], [0, 0.265, 0.088]], 0.019, { seg: 5, steps: 8, flat: 0.55 }), cream, { bone: 'chest' });
  }
  for (const y of [0.0, -0.075, -0.15]) disc(b, y > -0.05 ? 'chest' : 'spine', [0, y > -0.05 ? y : y + 0.17, chest.front(0, y) - 0.005], 0.015, 0.012, gold, 10);
  s.bone('bow', 'chest', [0, 0.196, chest.front(0, 0.196) - 0.03]);
  const dots = atlas.add(180, 110, (g, w, h) => { g.fillStyle = '#2f6f8f'; g.fillRect(0, 0, w, h); g.fillStyle = c.accent; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { g.beginPath(); g.arc(14 + x * 26 + (y % 2) * 13, 12 + y * 22, 5.5, 0, 7); g.fill(); } });
  for (const k of SIDES) s.add(loft([{ y: 0.008, rx: 0.017, zf: 0.014 }, { y: 0.04, rx: 0.036, zf: 0.02, p: 2.6 }, { y: 0.088, rx: 0.047, zf: 0.018, p: 3 }, { y: 0.098, rx: 0.042, zf: 0.01, p: 3 }], { seg: 12, sub: 2, top: 0.004, bottom: 0 }), white, { bone: 'bow', rot: [0, 0, -k * (Math.PI / 2 - 0.08)], region: dots });
  s.add(ball(8), vinyl('#235a75', 0.5), { bone: 'bow', at: [0, 0, -0.005], scale: [0.019, 0.022, 0.02] });
  // Платочек «на случай слёз» в кармашке.
  s.add(tube([[-0.135, 0.075, chest.front(-0.135, 0.075) - 0.006], [-0.105, 0.07, chest.front(-0.105, 0.07) - 0.007], [-0.075, 0.075, chest.front(-0.075, 0.075) - 0.006]], 0.009, { seg: 5, steps: 4 }), brown, { bone: 'chest' });
  for (const [x, r] of [[-0.12, 0.5], [-0.1, 0], [-0.085, -0.5]]) s.add(ball(5), cloth('#ffffff', 0.8), { bone: 'chest', at: [x, 0.095, chest.front(x, 0.095) - 0.005], scale: [0.012, 0.026, 0.007], rot: [0, 0, r] });

  for (const side of SIDES) {
    b.arm(side, tubeRings([[0, 0.084], [-0.1, 0.089], [-0.21, 0.08], [-0.27, 0.078], [-0.34, 0.081], [-0.44, 0.075], [-0.475, 0.076]]), cream, { joint: 0.09, elbow: 0.079 });
    // Заплатка на локте сзади.
    s.add(ball(9), brown, { bone: `elbow${suf(side)}`, at: [side * 0.012, 0, 0.034], scale: [0.054, 0.064, 0.052] });
    s.add(loft(tubeRings([[-0.028, 0.062], [-0.022, 0.071], [0.02, 0.073], [0.028, 0.064]]), { seg: 12, sub: 1 }), cream, { bone: `hand${suf(side)}`, at: [0, 0.028, 0] });
    disc(b, `hand${suf(side)}`, [side * 0.045, 0.03, -0.056], 0.009, 0.008, gold, 8);
    b.armband(side, -0.1, 0.091);
    b.hand(side, clay, { scale: GRIP });
    b.leg(side, tubeRings([[0, 0.096], [-0.08, 0.107], [-0.16, 0.106], [-0.27, 0.094], [-0.36, 0.091], [-0.48, 0.086], [-0.58, 0.086], [-0.62, 0.092]]), brown, { knee: 0.092, joint: 0.098 });
    s.add(loft(tubeRings([[-0.03, 0.062], [0.05, 0.062], [0.11, 0.064]]), { seg: 12, sub: 1, top: false, bottom: false }), cream, { bone: `foot${suf(side)}`, at: [0, 0.03, 0.002] });
    b.sneaker(side, { scale: 1.12, upper: dark, sole: vinyl('#2a1610', 0.6), toe: vinyl('#6b3622', 0.3), lace: cream });
  }

  // Книжечка на ремешке: сверяется перед каждым выстрелом.
  const cover = atlas.add(260, 180, (g, w, h) => { g.fillStyle = '#2f6f8f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); label(g, 'КОДЕКС', w / 2, h * 0.38, 46, '#ffd23f', w - 50); label(g, 'ПРИЛИЧИЙ', w / 2, h * 0.65, 38, '#ffd23f', w - 50); });
  s.bone('book', 'hips', [0.07, -0.01, 0.142]);
  s.add(gBox(0.16, 0.12, 0.034, 0), cloth('#fff9ec', 0.8), { bone: 'book', at: [0, -0.075, 0.02], rot: [0, 0, 0.12] });
  s.add(gBox(0.168, 0.126, 0.007, 0), vinyl('#2f6f8f', 0.5), { bone: 'book', at: [0, -0.075, 0.001], rot: [0, 0, 0.12] });
  s.add(patch(() => 0, 0, 0, 0.168, 0.126, 0, 1, 1), vinyl('#ffffff', 0.5), { bone: 'book', at: [0, -0.075, 0.041], rot: [0, Math.PI, -0.12], region: cover });
  s.add(tube([[-0.05, -0.01, 0.02], [0, 0.03, 0.008], [0.05, -0.01, 0.02]], 0.007, { seg: 5, steps: 4 }), dark, { bone: 'book' });

  // Голова: плюшевый диск, из него лучи — каждый на своей косточке.
  const cy = 0.185, shape = new HeadShape([
    { y: cy - 0.186, rx: 0.045, zf: 0.045, zb: 0.045 }, { y: cy - 0.165, rx: 0.1, zf: 0.1, zb: 0.08 }, { y: cy - 0.11, rx: 0.158, zf: 0.142, zb: 0.112 }, { y: cy - 0.03, rx: 0.187, zf: 0.162, zb: 0.13 },
    { y: cy + 0.05, rx: 0.184, zf: 0.16, zb: 0.13 }, { y: cy + 0.12, rx: 0.15, zf: 0.135, zb: 0.108 }, { y: cy + 0.165, rx: 0.1, zf: 0.094, zb: 0.078 }, { y: cy + 0.186, rx: 0.045, zf: 0.045, zb: 0.045 },
  ]);
  neck(b, vinyl('#b85d3e', 0.5), 0.058);
  skull(b, shape, { skin: c.skin, blush: '#ff6a4d', mouthY: 0.05, loft: { seg: 26 } });
  RAYS.forEach(([deg, len], i) => {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), r0 = 0.13, n = `ray${i}`;
    s.bone(n, 'head', [dx * r0, cy + dy * r0, 0.012]);
    s.add(tube([[-dx * 0.05, -dy * 0.05, 0], [dx * 0.03, dy * 0.03, 0], [dx * (len - r0), dy * (len - r0), 0.004]], (t) => 0.058 - t * 0.021, { seg: 8, steps: 5, flat: 0.8 }), clay, { bone: n });
  });
  s.add(ball(16), clay, { bone: 'head', at: [0, cy, 0.045], scale: [0.178, 0.178, 0.112] });
  s.add(ringGeo(0.158, 0.034, 24, 6), clay, { bone: 'head', at: [0, cy, 0.012] });

  return {
    body: b, hoseZ: -0.17, gripScale: GRIP,
    jiggles: [{ bone: 'bow', tip: [0, 0, -0.05], stiffness: 220, damping: 6, limit: 0.35 }, { bone: 'book', tip: [0, -0.12, 0.02], stiffness: 170, damping: 5, limit: 0.35 }],
    animate: (bones) => {
      const rays = RAYS.map((_, i) => bones(`ray${i}`));
      let run = 0;
      return (dt, t, speed) => {
        run += (Math.min(1, speed / MOVE.run) - run) * Math.min(1, dt * 6);
        // Волна по кругу: лучи по очереди вытягиваются и чуть покачиваются.
        rays.forEach((r, i) => { const w = Math.sin(t * 2.6 - i * 1.15), q = Math.sin(t * (5 + run * 11) + i * 2.1); r.rotation.z = q * (0.07 + run * 0.13); r.scale.setScalar(1 + 0.085 * w + run * 0.05 * q); });
      };
    },
    face: {
      shape, eye: { x: 0.066, y: cy + 0.02, r: 0.05, sink: 0.022, sx: 1, sy: 1.14 }, iris: '#5a2c1c', irisSize: 0.84, lid: '#dc9273', lash: '#8a4630',
      brow: { w: 0.088, h: 0.0135, gap: 0.012, color: '#6b2f1c', style: 'flat', lift: 0.008 },
      mouth: { y: 0.082, w: 0.1, h: 0.055, lip: '#a8503a', lipSize: 0.0065 },
      moods: { idle: { up: 0.14, low: 0.08, browTilt: -1.05, browY: 0.3, smile: 0.2, w: 0.8, dart: 1.2 }, angry: { browTilt: 0.35, up: 0.3 }, smug: { browTilt: -0.35 }, laugh: { browTilt: -0.5 }, shock: { browTilt: -0.7 }, disgust: { browTilt: -0.3 } },
    },
  };
};
