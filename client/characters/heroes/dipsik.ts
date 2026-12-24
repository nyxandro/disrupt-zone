/** Кит Дипсик: голова-кит, плавники, фонтанчик, треники с лампасами, золотая цепь «6 коп.» и хвост с ценником. */
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, GRIP, SIDES, cloth, gold, suf, tubeRings, vinyl } from '../model/body';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, bead, loft, patch, plate, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, skull, warp } from './parts';

const DROPS = 9;

export const dipsik: MakePlan = (hero, team) => {
  const b = new Body(hero, team, { hips: 0.82, spine: 0.93, chest: 1.09, neck: 1.33, head: 1.42, shoulderY: 1.27, elbowY: 1.02, handY: 0.79, hipY: 0.78, kneeY: 0.44, hipX: 0.12, shoulderX: 0.28 }), { s, atlas } = b, c = b.def.colors;
  const blue = vinyl(c.skin, 0.32), paint = vinyl('#ffffff', 0.32), belly = '#e6edff', navy = cloth('#1b2557', 0.62), white = cloth('#ffffff', 0.7);

  // Шкура: светлое брюхо с бороздками спереди, пятнышки на спине.
  const hide = (g: CanvasRenderingContext2D, w: number, h: number, top: (u: number) => number) => {
    g.fillStyle = c.skin; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6f88ff'; for (const [x, y, r] of [[0.6, 0.3, 13], [0.66, 0.22, 8], [0.83, 0.34, 15], [0.9, 0.2, 9], [0.78, 0.6, 10], [0.62, 0.7, 12], [0.95, 0.65, 11]]) { g.beginPath(); g.ellipse(x * w, y * h, r, r * 0.8, 0, 0, 7); g.fill(); }
    g.fillStyle = belly; g.beginPath(); g.moveTo(0.02 * w, h); for (let i = 0; i <= 24; i++) { const u = 0.02 + (i / 24) * 0.46; g.lineTo(u * w, top((u - 0.25) / 0.23) * h); } g.lineTo(0.48 * w, h); g.fill();
    g.strokeStyle = '#a9bbf2'; g.lineWidth = 6; g.lineCap = 'round';
    for (let k = -4; k <= 4; k++) { const u = 0.25 + k * 0.043; g.beginPath(); g.moveTo(u * w, Math.min(h, top((u - 0.25) / 0.23) * h + 26)); g.lineTo(u * w, h); g.stroke(); }
  };
  const skinT = atlas.add(1000, 380, (g, w, h) => {
    hide(g, w, h, () => -0.1);
    g.fillStyle = c.skin; g.fillRect(0, 0, w * 0.09, h); g.fillRect(w * 0.41, 0, w * 0.1, h);
    // Наколка на спине.
    g.save(); g.translate(w * 0.75, h * 0.42); label(g, 'СДЕЛАН ИЗ', 0, -30, 36, '#1b2557', 230); label(g, 'ЧУЖИХ', 0, 10, 46, '#1b2557', 230); label(g, 'ОТВЕТОВ', 0, 54, 46, '#1b2557', 230); g.restore();
  });
  const rings = [
    { y: 0.8, rx: 0.205, zf: 0.17, zb: 0.15, p: 2.2 }, { y: 0.88, rx: 0.235, zf: 0.22, zb: 0.168, p: 2.2 }, { y: 0.97, rx: 0.248, zf: 0.236, zb: 0.174, p: 2.2 }, { y: 1.08, rx: 0.246, zf: 0.22, zb: 0.17, p: 2.2 },
    { y: 1.2, rx: 0.236, zf: 0.19, zb: 0.162, p: 2.2 }, { y: 1.3, rx: 0.215, zf: 0.165, zb: 0.155, p: 2.2 }, { y: 1.38, rx: 0.18, zf: 0.14, zb: 0.14, p: 2.1 },
  ];
  b.torso(rings, paint, { region: skinT, seg: 22, top: 0.01, bottom: 0.01 });
  b.trim(rings, 0.886);
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.09 })));

  // Треники: резинка, шнурок, три лампаса.
  const side3 = atlas.add(420, 170, (g, w, h) => { g.fillStyle = '#1b2557'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (const u of [0, 0.5, 1]) for (const k of [-1, 0, 1]) g.fillRect(u * w + k * 21 - 6.5, 0, 13, h); });
  b.torso([{ y: 0.69, rx: 0.16, zf: 0.115, zb: 0.12, p: 2.4 }, { y: 0.74, rx: 0.202, zf: 0.155, zb: 0.148, p: 2.5 }, { y: 0.8, rx: 0.218, zf: 0.186, zb: 0.16, p: 2.4 }, { y: 0.835, rx: 0.222, zf: 0.196, zb: 0.162, p: 2.3 }], navy, { bottom: 0.03, sub: 1, top: 0 });
  b.torso([{ y: 0.825, rx: 0.222, zf: 0.198, zb: 0.163, p: 2.3 }, { y: 0.832, rx: 0.232, zf: 0.208, zb: 0.172, p: 2.3 }, { y: 0.862, rx: 0.236, zf: 0.216, zb: 0.173, p: 2.3 }, { y: 0.87, rx: 0.226, zf: 0.206, zb: 0.164, p: 2.3 }], cloth('#ffffff', 0.75), { sub: 1, mod: (a) => 1 + 0.008 * Math.sin(a * 11) });
  for (const k of SIDES) { const n = `string${suf(k)}`; s.bone(n, 'hips', [k * 0.022, 0.012, -0.218]); s.add(tube([[0, 0.01, 0.006], [k * 0.01, -0.05, 0], [k * 0.004, -0.1, 0.012]], 0.007, { seg: 5, steps: 4 }), white, { bone: n }); }

  for (const side of SIDES) {
    const k = suf(side);
    // Плавник: плоский, расширяется к концу, исподка светлая.
    const fin = (p: { x: number }, out: { set(c: string): unknown }) => { out.set(side * p.x < 0.262 ? belly : c.skin); };
    s.add(loft([[0, 0.074, 0.094], [-0.08, 0.064, 0.096], [-0.19, 0.056, 0.088], [-0.25, 0.054, 0.086], [-0.32, 0.054, 0.098], [-0.41, 0.05, 0.104], [-0.47, 0.044, 0.084], [-0.5, 0.036, 0.06]].map(([y, rx, zf]) => ({ y, rx, zf, zb: zf * (y < -0.27 ? 1.12 : 1) })), { seg: 14, sub: 1, top: 0.075, bottom: 0 }), { color: fin, rough: 0.34 }, { bone: `shoulder${k}`, skin: b.armSkin(side) });
    s.add(ball(9), blue, { bone: `elbow${k}`, at: [side * 0.004, 0, 0], scale: [0.053, 0.07, 0.085] });
    s.add(tube([[side * 0.01, -0.02, 0.07], [side * 0.014, -0.1, 0.135], [side * 0.012, -0.19, 0.125]], (t) => 0.034 * (1 - t * 0.55), { seg: 6, steps: 5, flat: 0.5 }), blue, { bone: `elbow${k}` });
    b.armband(side, -0.1, 0.098);
    b.hand(side, blue, { scale: GRIP, fingers: 3 });
    b.leg(side, [[0, 0.104], [-0.08, 0.117], [-0.16, 0.118], [-0.27, 0.11], [-0.34, 0.106], [-0.46, 0.102], [-0.55, 0.1], [-0.59, 0.086]].map(([y, r]) => ({ y, rx: r, zf: r })), white, { region: side3, joint: 0.1 });
    s.add(ball(9), navy, { bone: `knee${k}`, scale: [0.09, 0.104, 0.106] });
    s.add(loft(tubeRings([[-0.02, 0.074], [-0.014, 0.084], [0.016, 0.085], [0.024, 0.076]]), { seg: 12, sub: 1 }), cloth('#ffffff', 0.8), { bone: `foot${k}`, at: [0, 0.085, 0] });
    b.sneaker(side, { scale: 1.24, upper: vinyl('#f7f9ff', 0.4), sole: vinyl('#ffffff', 0.4), toe: vinyl(c.main, 0.4), lace: vinyl(c.main) });
    for (const z of [-0.035, 0.0, 0.035]) s.add(gBox(0.008, 0.07, 0.013, 0), vinyl(c.main, 0.4), { bone: `foot${k}`, at: [side * 0.092, -0.005, z - 0.015], rot: [0.45, 0, side * 0.12] });
  }

  // Золотая цепь: бусины-звенья и монета.
  const cz = (x: number, y: number) => chest.front(x, y) - 0.018, link: P3[] = [[0, 0.0, cz(0, 0)], [0.09, 0.045, cz(0.09, 0.045)], [0.165, 0.12, cz(0.165, 0.12)], [0.226, 0.2, -0.02], [0.15, 0.2, 0.135], [0, 0.195, 0.176], [-0.15, 0.2, 0.135], [-0.226, 0.2, -0.02], [-0.165, 0.12, cz(0.165, 0.12)], [-0.09, 0.045, cz(0.09, 0.045)]];
  s.add(tube(link, (t) => 0.0135 + 0.0055 * Math.cos(t * Math.PI * 2 * 22), { seg: 5, steps: 66, closed: true }), gold, { bone: 'chest' });
  const coin = atlas.add(170, 170, (g, w, h) => { g.fillStyle = '#ffc23a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a86a00'; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, h / 2, 74, 0, 7); g.stroke(); label(g, '6', w / 2, h * 0.38, 82, '#7a4a00', 120); label(g, 'КОП', w / 2, h * 0.71, 44, '#7a4a00', 110); });
  s.bone('coin', 'chest', [0, 0.0, cz(0, 0) - 0.004]);
  disc(b, 'coin', [0, -0.065, -0.004], 0.06, 0.016, gold, 20);
  s.add(patch(() => 0, 0, 0, 0.08, 0.08, 0, 1, 1), { color: '#ffffff', rough: 0.3, metal: 0.35 }, { bone: 'coin', at: [0, -0.065, -0.0125], region: coin });

  const price = atlas.add(200, 120, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0202e'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); label(g, '−99%', w / 2, h * 0.54, 62, '#e0202e', w - 30); });

  // Голова: широкий китовый лоб, скулы переходят в горло.
  const shape = new HeadShape([
    { y: -0.115, rx: 0.17, zf: 0.135, zb: 0.13, p: 2.2 }, { y: -0.07, rx: 0.222, zf: 0.198, zb: 0.17, p: 2.2 }, { y: 0.0, rx: 0.262, zf: 0.242, zb: 0.21, p: 2.3 }, { y: 0.08, rx: 0.276, zf: 0.254, zb: 0.232, p: 2.3 },
    { y: 0.18, rx: 0.268, zf: 0.246, zb: 0.236, p: 2.3 }, { y: 0.28, rx: 0.228, zf: 0.212, zb: 0.205, p: 2.2 }, { y: 0.36, rx: 0.15, zf: 0.142, zb: 0.14, p: 2.1 }, { y: 0.39, rx: 0.08, zf: 0.077, zb: 0.077 },
  ]);
  const skinH = atlas.add(1000, 330, (g, w, h) => {
    hide(g, w, h, (k) => { const a = Math.min(1, Math.abs(k)); return 0.66 - 0.17 * a ** 2 + 0.55 * a ** 9; });
    // Пластырь крест-накрест на лбу: боевое прошлое.
    for (const r of [0.65, -0.6]) { g.save(); g.translate(w * 0.335, h * 0.27); g.rotate(r); g.fillStyle = '#f1c9a5'; g.beginPath(); g.roundRect(-34, -10, 68, 20, 9); g.fill(); g.fillStyle = '#d9a67c'; g.fillRect(-10, -7, 20, 14); g.restore(); }
    g.fillStyle = 'rgba(255,120,150,0.5)'; for (const u of [0.13, 0.37]) { g.beginPath(); g.ellipse(u * w, h * 0.6, 34, 17, 0, 0, 7); g.fill(); }
  });
  skull(b, shape, { skin: '#ffffff', blush: '#ffffff', mouthY: 0.03, region: skinH, loft: { seg: 28 } });

  // Фонтанчик: дыхало и капли по дугам.
  s.add(ringGeo(0.03, 0.012, 14, 5), vinyl(c.main, 0.35), { bone: 'head', at: [0, 0.394, 0.03], rot: [Math.PI / 2, 0, 0] });
  const water = { color: '#bfe9ff', rough: 0.08, glow: 0.35 };
  s.bone('jet', 'head', [0, 0.39, 0.03]);
  s.add(loft([{ y: 0, rx: 0.017, zf: 0.017 }, { y: 0.045, rx: 0.012, zf: 0.012 }, { y: 0.085, rx: 0.02, zf: 0.02 }, { y: 0.102, rx: 0.036, zf: 0.036 }], { seg: 10, sub: 2, top: 0.012 }), water, { bone: 'jet' });
  for (let i = 0; i < DROPS; i++) { s.bone(`drop${i}`, 'head', [0, 0.45, 0.03]); s.add(bead(1), water, { bone: `drop${i}`, scale: [0.0135, 0.017, 0.0135] }); }

  // Хвост с лопастями и ценником.
  s.bone('tail1', 'hips', [0, -0.02, 0.13]); s.bone('tail2', 'tail1', [0, 0.02, 0.17]); s.bone('tag', 'tail2', [0.1, 0.075, 0.09]);
  s.add(tube([[0, 0, -0.03], [0, -0.005, 0.07], [0, 0.02, 0.17], [0, 0.085, 0.235]], (t) => 0.098 * (1 - t * 0.68), { seg: 12, steps: 9 }), blue, { bone: 'tail1', skin: (p) => ['tail1', 'tail2', Math.min(1, Math.max(0, (p.z - 0.24) / 0.1))] });
  const lobe: [number, number][] = [[0, 0.0], [0.045, 0.02], [0.105, 0.012], [0.175, 0.045], [0.205, 0.1], [0.14, 0.1], [0.075, 0.115], [0, 0.085]];
  const fluke = lobe.concat(lobe.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number]));
  s.add(warp(plate(fluke, 0.032, 0.013, 2), (v) => { v.z += Math.abs(v.x) ** 2 * -1.6; }), blue, { bone: 'tail2', at: [0, 0.045, 0.055], rot: [0.75, 0, 0] });
  s.add(tube([[0, 0.012, 0], [0.004, -0.02, 0.006], [0, -0.045, 0]], 0.003, { seg: 4, steps: 3, caps: false }), white, { bone: 'tag' });
  s.add(gBox(0.1, 0.06, 0.004, 0), vinyl('#ffd23f'), { bone: 'tag', at: [0, -0.072, 0] });
  for (const r of [0, Math.PI]) s.add(patch(() => 0, 0, 0, 0.1, 0.06, 0, 1, 1), paint, { bone: 'tag', at: [0, -0.072, r ? 0.003 : -0.003], rot: [0, r, 0], region: price });

  return {
    body: b, hoseZ: -0.21, gripScale: GRIP,
    jiggles: [
      { bone: 'coin', tip: [0, -0.11, 0], stiffness: 130, damping: 3.5, limit: 0.9 }, { bone: 'stringL', tip: [0, -0.1, 0], stiffness: 120, damping: 3.5, limit: 1 }, { bone: 'stringR', tip: [0, -0.1, 0], stiffness: 135, damping: 3.5, limit: 1 },
      { bone: 'tail2', tip: [0, 0.1, 0.14], stiffness: 140, damping: 5, limit: 0.7 }, { bone: 'tag', tip: [0, -0.1, 0], stiffness: 110, damping: 3, limit: 1.1 }, { bone: 'jet', tip: [0, 0.12, 0], stiffness: 200, damping: 7, limit: 0.4 },
    ],
    animate: (bones) => {
      const tail = bones('tail1'), jet = bones('jet'), drops = Array.from({ length: DROPS }, (_, i) => bones(`drop${i}`));
      let wag = 0;
      return (dt, t, speed) => {
        wag += dt * (3.2 + 10 * speed / MOVE.run);
        tail.rotation.set(0.1 * Math.sin(wag * 0.53), 0.42 * Math.sin(wag), 0);
        const pulse = 0.85 + 0.25 * Math.sin(t * 3.1) + Math.min(0.5, 0.3 * speed / MOVE.run);
        jet.scale.set(1, pulse, 1);
        drops.forEach((d, i) => { const k = (t * 1.25 + i / DROPS) % 1, a = i * 2.4 + Math.floor(t * 1.25 + i / DROPS) * 0.7, r = 0.012 + k * 0.125, z = Math.sin(Math.min(1, k * 1.15) * Math.PI); d.position.set(Math.cos(a) * r, 0.39 + 0.1 * pulse + 0.17 * k * (1 - k) * 2 - k * k * 0.14, 0.03 + Math.sin(a) * r); d.scale.setScalar(Math.max(0.001, z)); });
      };
    },
    face: {
      shape, eye: { x: 0.128, y: 0.178, r: 0.054, sink: 0.026, sx: 1.12 }, iris: '#1e2a6b', irisSize: 0.8, lid: '#3f59e0', lash: '#1b2557',
      brow: { w: 0.11, h: 0.0165, gap: 0.012, color: '#1b2557', style: 'flat', lift: 0.008 },
      mouth: { y: 0.052, w: 0.25, h: 0.085, lip: '#2b3fb8', lipSize: 0.009, goldTooth: 2 },
      moods: { idle: { up: 0.44, low: 0.2, browTilt: 0.12, asym: 0.4, smile: 0.7, skew: 0.35, open: 0.1, teeth: 0.95, w: 0.95 } },
    },
  };
};
