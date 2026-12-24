/** Жопатэ-5: белый робот с кинескопом вместо головы, вентилятором в груди, развевающимся галстуком и хвостом-шнуром. */
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, SIDES, chrome, lit, suf, tubeRings, vinyl } from '../model/body';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cyl, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc } from './parts';

export const zhpt: MakePlan = (hero, team) => {
  const b = new Body(hero, team), { s, atlas } = b, c = b.def.colors, shell = vinyl(c.main, 0.26), panel = vinyl('#d5dde5', 0.35), rubber = vinyl(c.hair, 0.6), green = vinyl(c.accent, 0.3), white = vinyl('#ffffff', 0.28);
  const seam = vinyl('#9fb0bd', 0.4);

  // Корпус: грудной короб, гофра-поясница, тазовый короб.
  const plate = atlas.add(1000, 360, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b9c6d0'; g.lineWidth = 4; g.strokeRect(w * 0.6, h * 0.12, w * 0.3, h * 0.72); g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w * 0.1, h * 0.5); g.moveTo(w * 0.4, h * 0.5); g.lineTo(w * 0.6, h * 0.5); g.stroke();
    g.fillStyle = c.accent; g.fillRect(w * 0.62, h * 0.18, w * 0.26, 62); label(g, 'ЖОПАТЭ-5', w * 0.75, h * 0.18 + 33, 46, '#ffffff', 240);
    label(g, 'ОТВЕТЫ МОГУТ', w * 0.75, h * 0.5, 30, c.hair, 230); label(g, 'БЫТЬ ЧУШЬЮ', w * 0.75, h * 0.61, 30, c.hair, 230);
    for (let i = 0; i < 4; i++) { g.fillStyle = c.hair; g.fillRect(w * 0.655 + i * 50, h * 0.72, 36, 22); g.fillStyle = '#3dffb0'; g.fillRect(w * 0.655 + i * 50 + 6, h * 0.72 + 8, 24, 6); }
    label(g, '99%', w * 0.33, h * 0.24, 38, c.accent, 100);
  });
  const rings = [
    { y: 1.0, rx: 0.17, zf: 0.12, zb: 0.12, p: 3 }, { y: 1.025, rx: 0.202, zf: 0.148, zb: 0.142, p: 3.4 }, { y: 1.12, rx: 0.226, zf: 0.17, zb: 0.158, p: 3.6 }, { y: 1.25, rx: 0.232, zf: 0.168, zb: 0.158, p: 3.6 }, { y: 1.34, rx: 0.212, zf: 0.146, zb: 0.142, p: 3.2 }, { y: 1.375, rx: 0.15, zf: 0.1, zb: 0.1, p: 2.6 },
  ];
  b.torso(rings, white, { region: plate, top: 0.008, bottom: 0.006, seg: 24, skin: () => ['chest', 'chest', 0] });
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 })));
  b.torso([{ y: 0.89, rx: 0.13, zf: 0.105, zb: 0.1 }, { y: 0.9, rx: 0.145, zf: 0.115, zb: 0.112 }, { y: 0.915, rx: 0.124, zf: 0.098, zb: 0.096 }, { y: 0.93, rx: 0.145, zf: 0.115, zb: 0.112 }, { y: 0.945, rx: 0.124, zf: 0.098, zb: 0.096 }, { y: 0.96, rx: 0.145, zf: 0.115, zb: 0.112 }, { y: 0.975, rx: 0.124, zf: 0.098, zb: 0.096 }, { y: 0.99, rx: 0.145, zf: 0.115, zb: 0.112 }, { y: 1.01, rx: 0.13, zf: 0.105, zb: 0.1 }], rubber, { sub: 1, seg: 18, top: false, bottom: false });
  b.torso([{ y: 0.735, rx: 0.14, zf: 0.1, zb: 0.1, p: 2.6 }, { y: 0.77, rx: 0.186, zf: 0.134, zb: 0.13, p: 3 }, { y: 0.86, rx: 0.192, zf: 0.142, zb: 0.136, p: 3.2 }, { y: 0.895, rx: 0.165, zf: 0.12, zb: 0.115, p: 3 }], shell, { bottom: 0.03, top: 0.008, sub: 2 });
  b.band(0.85, 0.194, 0.145, 0.139, 3.2, 0.02);
  s.add(gBox(0.07, 0.03, 0.012, 0), rubber, { bone: 'hips', at: [0, -0.05, -0.142] });

  // Вентилятор в груди: чёрная шахта, светящийся обод, лопасти на своей косточке.
  const fy = 0.0, fz = chest.front(0, fy);
  disc(b, 'chest', [0, fy, fz - 0.001], 0.098, 0.014, vinyl('#0c1a18', 0.7), 22);
  s.add(ringGeo(0.1, 0.0135, 26, 6), seam, { bone: 'chest', at: [0, fy, fz - 0.012] });
  s.add(ringGeo(0.085, 0.0055, 24, 4), lit('#3dffb0', 1.5), { bone: 'chest', at: [0, fy, fz - 0.011] });
  s.bone('fan', 'chest', [0, fy, fz - 0.017]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s.add(ball(8), green, { bone: 'fan', at: [Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0], rot: [0.55 * Math.sin(a), -0.55 * Math.cos(a), a], scale: [0.036, 0.021, 0.0045] }); }
  s.add(ball(9), white, { bone: 'fan', scale: [0.021, 0.021, 0.013] });
  for (const a of [Math.PI / 4, -Math.PI / 4]) s.add(tube([[-0.098, 0, 0.004], [0, 0, -0.012], [0.098, 0, 0.004]], 0.0035, { seg: 4, steps: 4, caps: false }), chrome, { bone: 'chest', at: [0, fy, fz - 0.026], rot: [0, 0, a] });
  // Галстук висит над вентилятором и трепещет.
  const tie = { ...green, rough: 0.7 };
  s.add(gBox(0.066, 0.05, 0.034, 0.012, 1), tie, { bone: 'chest', at: [0, 0.205, chest.front(0, 0.19) + 0.006], rot: [0.5, 0, 0] });
  s.bone('tie1', 'chest', [0, 0.185, chest.front(0, 0.175) - 0.012]); s.bone('tie2', 'tie1', [0, -0.085, -0.006]);
  s.add(loft([{ y: -0.225, rx: 0.003, zf: 0.004, z: -0.034 }, { y: -0.17, rx: 0.06, zf: 0.008, z: -0.032, p: 3 }, { y: -0.085, rx: 0.044, zf: 0.008, z: -0.022, p: 3 }, { y: 0.005, rx: 0.025, zf: 0.008, z: 0, p: 3 }], { seg: 10, sub: 2, top: 0, bottom: 0 }), tie, { bone: 'tie1', skin: (p) => ['tie1', 'tie2', Math.min(1, Math.max(0, (1.27 - p.y) / 0.06))] });
  for (const y of [-0.1, -0.14]) s.add(gBox(0.085, 0.011, 0.004, 0), vinyl('#d9fff0', 0.6), { bone: 'tie2', at: [0, y + 0.085, -0.032 + (y + 0.14) * 0.16], rot: [0, 0, 0.6], scale: [0.8, 1, 1] });

  for (const side of SIDES) {
    const k = suf(side), sh = `shoulder${k}`, el = `elbow${k}`, hd = `hand${k}`, hp = `hip${k}`, kn = `knee${k}`, ft = `foot${k}`;
    s.add(ball(12), shell, { bone: sh, at: [side * 0.004, 0.006, 0], scale: [0.094, 0.09, 0.094] });
    s.add(cyl(1, 1, 1, 14), green, { bone: sh, at: [side * 0.092, 0.006, 0], rot: [0, 0, Math.PI / 2], scale: [0.042, 0.02, 0.042] });
    s.add(loft(tubeRings([[-0.05, 0.05], [-0.075, 0.074], [-0.16, 0.076], [-0.215, 0.066], [-0.225, 0.05]]), { seg: 14, sub: 1 }), shell, { bone: sh });
    b.armband(side, -0.125, 0.078);
    s.add(ball(11), rubber, { bone: el, scale: 0.062 });
    s.add(cyl(1, 1, 1, 12), seam, { bone: el, rot: [0, 0, Math.PI / 2], scale: [0.034, 0.136, 0.034] });
    s.add(loft(tubeRings([[-0.045, 0.05], [-0.065, 0.068], [-0.14, 0.086], [-0.185, 0.088], [-0.195, 0.07]]), { seg: 14, sub: 1 }), shell, { bone: el });
    s.add(ringGeo(0.088, 0.007, 16, 4), lit('#3dffb0', 1.2), { bone: el, at: [0, -0.165, 0], rot: [Math.PI / 2, 0, 0] });
    s.add(ball(9), rubber, { bone: hd, at: [0, 0.01, 0], scale: 0.052 });
    b.hand(side, shell, { scale: 1.3, fingers: 3, finger: rubber });

    s.add(ball(11), rubber, { bone: hp, scale: 0.09 });
    s.add(loft(tubeRings([[-0.045, 0.074], [-0.07, 0.1], [-0.2, 0.1], [-0.28, 0.084], [-0.292, 0.064]], 2.4), { seg: 16, sub: 1 }), shell, { bone: hp });
    s.add(ball(11), rubber, { bone: kn, scale: 0.074 });
    s.add(ball(9), panel, { bone: kn, at: [0, 0.004, -0.042], scale: [0.058, 0.06, 0.044] });
    s.add(loft([{ y: -0.055, rx: 0.062, zf: 0.062 }, { y: -0.08, rx: 0.088, zf: 0.09, p: 2.4 }, { y: -0.2, rx: 0.108, zf: 0.108, zb: 0.108, p: 2.4 }, { y: -0.265, rx: 0.112, zf: 0.112, p: 2.4 }, { y: -0.275, rx: 0.09, zf: 0.09 }], { seg: 16, sub: 1 }), shell, { bone: kn });
    s.add(gBox(0.05, 0.09, 0.012, 0), green, { bone: kn, at: [0, -0.17, -0.106], rot: [0.12, 0, 0] });
    s.add(ball(9), rubber, { bone: ft, at: [0, 0.035, 0.005], scale: [0.07, 0.07, 0.07] });
    b.sneaker(side, { scale: 1.24, upper: shell, sole: rubber, toe: panel });
  }

  // Голова-монитор.
  const cy = 0.19, bezel = loft([{ y: -0.2, rx: 0.2, zf: 0.12, zb: 0.05, p: 5 }, { y: -0.185, rx: 0.226, zf: 0.142, zb: 0.075, p: 5.5 }, { y: 0, rx: 0.234, zf: 0.148, zb: 0.085, p: 5.5 }, { y: 0.185, rx: 0.226, zf: 0.142, zb: 0.075, p: 5.5 }, { y: 0.2, rx: 0.2, zf: 0.12, zb: 0.05, p: 5 }], { seg: 32, sub: 1, top: 0.004, bottom: 0.004 });
  s.add(bezel, shell, { bone: 'head', at: [0, cy, -0.02] });
  s.add(loft([{ y: -0.15, rx: 0.13, zf: 0.05, zb: 0.12, p: 4 }, { y: -0.12, rx: 0.17, zf: 0.05, zb: 0.15, p: 4 }, { y: 0.11, rx: 0.165, zf: 0.05, zb: 0.14, p: 4 }, { y: 0.145, rx: 0.12, zf: 0.05, zb: 0.09, p: 4 }], { seg: 20, sub: 1, top: 0.004, bottom: 0.004 }), panel, { bone: 'head', at: [0, cy, 0.05] });
  for (let i = 0; i < 4; i++) s.add(gBox(0.19, 0.014, 0.012, 0), rubber, { bone: 'head', at: [0, cy + 0.075 - i * 0.032, 0.194 + (i === 0 ? -0.006 : 0)] });
  // Рамка экрана: тёмная щель и цветной кант.
  const fz2 = -0.17, frame = (w: number, h: number, r: number, look: ReturnType<typeof vinyl>, z: number) => { const e = 6; const pts: P3[] = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), q = (Math.abs(ca) ** e + Math.abs(sa) ** e) ** (-1 / e); return [ca * q * w, cy + 0.012 + sa * q * h, z]; }); s.add(tube(pts, r, { seg: 5, steps: 40, closed: true }), look, { bone: 'head' }); };
  frame(0.196, 0.156, 0.013, rubber, fz2 + 0.004); frame(0.21, 0.17, 0.0055, b.teamLook, fz2 + 0.002);
  s.add(gBox(0.35, 0.27, 0.02, 0), vinyl('#0a1613', 0.6), { bone: 'head', at: [0, cy + 0.012, fz2 + 0.016] });
  for (const [x, col] of [[0.165, '#ff3b47'], [0.14, '#ffd23f'], [0.115, '#3dffb0']] as const) disc(b, 'head', [x, cy - 0.176, -0.165], 0.0085, 0.012, lit(col, 1), 8);
  s.add(gBox(0.07, 0.014, 0.01, 0), rubber, { bone: 'head', at: [-0.13, cy - 0.176, -0.163] });
  // Ручки-«уши» и антенна.
  for (const side of SIDES) { s.add(cyl(1, 0.85, 1, 14), green, { bone: 'head', at: [side * 0.243, cy, -0.02], rot: [0, 0, -side * Math.PI / 2], scale: [0.05, 0.034, 0.05] }); s.add(cyl(1, 1, 1, 10), white, { bone: 'head', at: [side * 0.263, cy, -0.02], rot: [0, 0, Math.PI / 2], scale: [0.024, 0.01, 0.024] }); }
  s.add(cyl(0.6, 1, 1, 12), rubber, { bone: 'head', at: [0.05, cy + 0.212, 0.0], scale: [0.034, 0.022, 0.034] });
  s.bone('ant1', 'head', [0.05, cy + 0.22, 0]); s.bone('ant2', 'ant1', [0, 0.045, 0]);
  const spring: P3[] = Array.from({ length: 17 }, (_, i) => [Math.cos(i * Math.PI / 2) * 0.012, i * 0.0045, Math.sin(i * Math.PI / 2) * 0.012]);
  s.add(tube(spring, 0.004, { seg: 4, steps: 24 }), chrome, { bone: 'ant1', skin: (p) => ['ant1', 'ant2', Math.min(1, Math.max(0, (p.y - 1.875) / 0.05))] });
  s.add(ball(11), lit('#3dffb0', 1.6), { bone: 'ant2', at: [0, 0.048, 0], scale: 0.027 });
  s.add(loft([{ y: -0.08, rx: 0.07, zf: 0.07 }, { y: -0.055, rx: 0.055, zf: 0.055 }, { y: -0.03, rx: 0.07, zf: 0.07 }, { y: -0.005, rx: 0.055, zf: 0.055 }, { y: 0.02, rx: 0.07, zf: 0.07 }, { y: 0.06, rx: 0.06, zf: 0.06 }], { seg: 14, sub: 1 }), rubber, { bone: 'neck' });

  // Хвост — шнур питания, который никуда не воткнут.
  s.bone('tail1', 'hips', [0, 0.0, 0.13]); s.bone('tail2', 'tail1', [0, -0.05, 0.13]); s.bone('tail3', 'tail2', [0, -0.13, 0.08]);
  disc(b, 'hips', [0, 0, 0.138], 0.034, 0.02, rubber, 14);
  s.add(tube([[0, 0, 0], [0, -0.008, 0.07], [0, -0.05, 0.13], [0, -0.12, 0.175], [0, -0.18, 0.21], [0, -0.22, 0.25]], 0.0135, { seg: 6, steps: 14, caps: false }), rubber, { bone: 'tail1', skin: (p) => { const z = p.z - 0.13; return z < 0.17 ? ['tail1', 'tail2', Math.min(1, Math.max(0, (z - 0.08) / 0.09))] : ['tail2', 'tail3', Math.min(1, Math.max(0, (z - 0.18) / 0.06))]; } });
  s.add(loft([{ y: -0.03, rx: 0.02, zf: 0.018 }, { y: 0.0, rx: 0.036, zf: 0.026, p: 2.6 }, { y: 0.04, rx: 0.038, zf: 0.028, p: 2.6 }], { seg: 12, sub: 1 }), green, { bone: 'tail3', at: [0, -0.052, 0.05], rot: [Math.PI / 2 + 0.6, 0, 0] });
  for (const x of [-0.016, 0.016]) s.add(cyl(1, 1, 1, 7), chrome, { bone: 'tail3', at: [x, -0.086, 0.1], rot: [Math.PI / 2 + 0.6, 0, 0], scale: [0.006, 0.05, 0.006] });

  return {
    body: b, hoseZ: -0.165, gripScale: 1.3, face: null,
    screen: { bone: 'head', at: [0, cy + 0.012, fz2 + 0.004], w: 0.385, h: 0.306, bulge: 0.024 },
    jiggles: [
      { bone: 'ant1', tip: [0, 0.05, 0], stiffness: 260, damping: 5, limit: 0.6 }, { bone: 'ant2', tip: [0, 0.05, 0], stiffness: 170, damping: 3, limit: 0.9 },
      { bone: 'tie1', tip: [0, -0.09, 0], stiffness: 160, damping: 5, limit: 0.6 },
      { bone: 'tail1', tip: [0, -0.05, 0.13], stiffness: 170, damping: 6, limit: 0.6 }, { bone: 'tail2', tip: [0, -0.13, 0.08], stiffness: 120, damping: 4.5, limit: 0.8 }, { bone: 'tail3', tip: [0, -0.07, 0.08], stiffness: 100, damping: 4, limit: 0.9 },
    ],
    animate: (bones) => {
      const fan = bones('fan'), tie2 = bones('tie2');
      return (dt, t, speed) => { fan.rotation.z -= dt * (9 + 22 * speed / MOVE.run); tie2.rotation.set(0.28 + 0.16 * Math.sin(t * 17) + 0.08 * Math.sin(t * 27.3), 0, 0.1 * Math.sin(t * 11)); };
    },
  };
};
