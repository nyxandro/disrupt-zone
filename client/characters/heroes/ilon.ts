/** Илон Маркс: квадратная челюсть, чёрная футболка с ракетой, джинсы за сто пятьдесят миллионов, кепка с ракетой-антенной. */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, denim, flesh, gold, jersey, leather, lit, metal, paper, rib, rubbery, shell, skinned, strands, vinyl } from '../model/body';
import { fold, hem, patchOn, tape } from '../model/cloth';
import { Profile } from '../model/field';
import { hand } from '../model/hand';
import { ears, neck, skull } from '../model/head';
import { sneaker } from '../model/shoe';
import { smooth } from '../model/sculpt';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, bead, cyl, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { bracelet, flat, lock, warp, watch } from './parts';

export const ilon: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, tone = flesh(c.skin), skin = skinned(tone), tee = jersey(BLACK), red = vinyl(c.accent, 0.35), jeans = denim('#34496f'), edge = rib('#23262f');

  const rocket = atlas.add(430, 520, (g, w, h) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.5, h * 0.47); g.rotate(0.35); g.scale(1.5, 1.5);
    for (const [col, k] of [['#ffd23f', 1], ['#ff6b35', 0.62], ['#fff6d0', 0.3]] as const) { g.fillStyle = col; g.beginPath(); g.moveTo(-26 * k, 62); g.bezierCurveTo(-34 * k, 96, -8 * k, 104, 0, 62 + 88 * k); g.bezierCurveTo(8 * k, 104, 34 * k, 96, 26 * k, 62); g.fill(); }
    g.fillStyle = c.accent; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 28, 8); g.quadraticCurveTo(k * 70, 34, k * 60, 82); g.lineTo(k * 26, 58); g.fill(); }
    const hull = g.createLinearGradient(-46, 0, 46, 0); hull.addColorStop(0, '#fffdf4'); hull.addColorStop(0.6, '#e9e4d6'); hull.addColorStop(1, '#a9a7a8');
    g.fillStyle = hull; g.beginPath(); g.moveTo(0, -104); g.bezierCurveTo(50, -56, 46, 20, 30, 64); g.lineTo(-30, 64); g.bezierCurveTo(-46, 20, -50, -56, 0, -104); g.fill();
    g.fillStyle = c.accent; g.beginPath(); g.moveTo(0, -104); g.bezierCurveTo(24, -80, 32, -62, 35, -46); g.lineTo(-35, -46); g.bezierCurveTo(-32, -62, -24, -80, 0, -104); g.fill();
    // В иллюминаторе — сам хозяин.
    g.fillStyle = '#22d3ee'; g.strokeStyle = '#7f8b9d'; g.lineWidth = 7; g.beginPath(); g.arc(0, -10, 19, 0, 7); g.fill(); g.stroke(); g.fillStyle = c.skin; g.beginPath(); g.arc(1, -5, 10, 0, 7); g.fill(); g.fillStyle = c.main; g.fillRect(-10, -17, 21, 7); g.fillRect(-6, -7, 4, 3); g.fillRect(3, -7, 4, 3);
    g.restore();
    g.fillStyle = '#fff'; for (const [x, y, r] of [[0.14, 0.2, 5], [0.84, 0.16, 4], [0.9, 0.55, 5], [0.1, 0.62, 4], [0.22, 0.82, 3], [0.7, 0.86, 4], [0.3, 0.1, 3]]) { g.beginPath(); g.arc(w * x, h * y, r, 0, 7); g.fill(); }
    label(g, 'ОККУПИРУЙ', w * 0.5, h * 0.93, 38, '#f7f4ec', 300);
  });
  const fired = atlas.add(460, 330, (g, w, h) => { g.fillStyle = BLACK; g.fillRect(0, 0, w, h); label(g, 'ТЫ', w / 2, h * 0.24, 104, '#f7f4ec', 300); label(g, 'УВОЛЕН', w / 2, h * 0.56, 104, c.accent, 400); label(g, 'С УВАЖЕНИЕМ, РУКОВОДСТВО', w / 2, h * 0.81, 25, '#aeb3bf', 380); });
  const rings = [
    { y: 0.825, rx: 0.214, zf: 0.156, zb: 0.15, p: 2.7 }, { y: 0.86, rx: 0.211, zf: 0.152, zb: 0.146, p: 2.7 }, { y: 0.94, rx: 0.198, zf: 0.142, zb: 0.133, p: 2.7 }, { y: 1.03, rx: 0.195, zf: 0.146, zb: 0.133, p: 2.7 }, { y: 1.13, rx: 0.211, zf: 0.158, zb: 0.142, p: 2.6 },
    { y: 1.23, rx: 0.22, zf: 0.16, zb: 0.15, p: 2.5 }, { y: 1.31, rx: 0.2, zf: 0.142, zb: 0.143, p: 2.4 }, { y: 1.365, rx: 0.155, zf: 0.112, zb: 0.125, p: 2.2 }, { y: 1.405, rx: 0.1, zf: 0.086, zb: 0.096 },
  ];
  const sleeve: Tube = [[0, 0.09], [-0.05, 0.097], [-0.1, 0.099], [-0.16, 0.104], [-0.2, 0.106]];
  const top = b.sew({ rings, look: tee, sleeves: tee, arm: sleeve, end: 0.152, crumple: 0.75, print: { front: { r: rocket, x: 0, y: 1.115, w: 0.25, h: 0.3 }, back: { r: fired, x: 0, y: 1.18, w: 0.31, h: 0.222 } } });
  b.belt(rings, 0.822, fold(0.03, 0.0045), { ...tee, crumple: 0.4 }, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.062) });
  b.trim(rings, 0.872);
  // Воротник: двойная резинка вокруг шеи.
  const collar: P3[] = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.101, 1.392 + Math.max(0, -Math.sin(a)) * 0.022 - Math.max(0, Math.sin(a)) * 0.014, -Math.sin(a) * 0.094]; });
  s.add(tube(collar, 0.0115, { seg: 6, steps: 26, closed: true, flat: 1.35 }), { ...edge, color: c.accent }, { bone: 'chest', placed: true, turn: true });

  b.slacks({ rings: [{ y: 0.735, rx: 0.16, zf: 0.11, zb: 0.122, p: 2.4 }, { y: 0.79, rx: 0.19, zf: 0.131, zb: 0.143, p: 2.5 }, { y: 0.86, rx: 0.188, zf: 0.134, zb: 0.132, p: 2.6 }], look: jeans, leg: LEG, end: 0.665, crumple: 0.7, fan: 1 });
  // Ремень с барской пряжкой, хлястики.
  b.belt(rings, 0.842, [[-0.004, 0.018], [0.0055, 0.0165], [0.007, 0.012], [0.007, -0.012], [0.0055, -0.0165], [-0.004, -0.018]], leather('#6a3b22', 0.4), { seam: (_u, v, _w, h) => Math.min(v, 1 - v) * h - 0.006 });
  s.add(gBox(0.082, 0.056, 0.012, 0.005, 1), gold, { bone: 'hips', at: [0, -0.018, -0.163] }); s.add(gBox(0.068, 0.042, 0.006, 0, 1), vinyl('#181a22', 0.25), { bone: 'hips', at: [0, -0.018, -0.1685] });
  for (const k of SIDES) s.add(cyl(1, 1, 1, 6), gold, { bone: 'hips', at: [0, -0.018, -0.172], rot: [0, 0, k * 0.72], scale: [0.0052, 0.05, 0.004] });

  const arm: Tube = [[0, 0.076], [-0.08, 0.08], [-0.14, 0.08], [-0.21, 0.071], [-0.27, 0.066], [-0.33, 0.071], [-0.4, 0.063], [-0.455, 0.0505], [-0.495, 0.046], [-0.53, 0.037]];
  for (const side of SIDES) {
    b.cuff(side, false, sleeve, 0.15, fold(0.026, 0.0045, 0.045), { ...tee, crumple: 0.3 }, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.085) });
    b.armband(side, 0.095, sleeve);
    const limb = hand(b, side, skin, { nail: skinned('#f7d9c4', 0.28), arm: b.armField(side, arm) });
    b.bare(side, arm, skin, 0.1, 0.52, limb);
    // Часы за бюджет отдела и браслет «выживу на Марсе».
    if (side < 0) watch(b, side, limb, 0.448, metal('#e8b13c', 0.25), gold, lit('#1a9fc4', 0.6)); else bracelet(b, side, limb, 0.45, 0.013, 0.005, rubbery('#e23b3b', 0.5));
    // Подвороты с изнанкой.
    b.cuff(side, true, LEG, 0.645, [[-0.004, 0.032], [0.005, 0.03], [0.0085, 0.024], [0.0085, -0.02], [0.005, -0.029], [-0.004, -0.03], [-0.007, -0.02], [-0.0075, 0.02]], { ...denim('#93a9cf'), crumple: 0.5 }, { seam: (_u, v, _w, h) => Math.min(Math.abs(v * h - 0.062), h - v * h) });
    sneaker(b, side, { scale: 1.16, upper: leather('#f1eee6', 0.46), sole: rubbery('#f6f4ee', 0.6), toe: rubbery(c.accent, 0.42), trim: leather('#23262f', 0.4), lace: { color: '#15161c', rough: 0.8 }, loose: side < 0 });
    // Задние карманы.
    s.add(patchOn(b.pants, [side * 0.112, 0.765, 0.26], [-side * 0.25, 0, -1], 0.14, 0.13, 0.0045, { corner: 9, ny: 4, shape: (x, y) => [x * (0.94 + y * 0.06), y < -0.6 ? y + 0.2 * Math.abs(x) - 0.05 : y] }), jeans, { bone: 'hips', placed: true, weigh: b.weighPants, seam: (u, v, w, h) => Math.min(Math.min(u, 1 - u) * w, Math.min(v, 1 - v) * h) });
    // Дуги передних карманов с заклёпками.
    s.add(tape(b.pants, [[side * 0.1, 0.83, -0.12], [side * 0.112, 0.795, -0.115], [side * 0.15, 0.775, -0.09]], 0.009, 0.003, { steps: 6, across: 2 }), jeans, { bone: 'hips', placed: true, weigh: b.weighPants, seam: (u, _v, w) => u * w });
    s.add(bead(1), metal('#c98046', 0.3), { bone: 'hips', at: [side * 0.106, -0.077, -0.121], scale: 0.0055 });
  }
  // Ценник, который забыли срезать: скромная вещь для скромного человека.
  s.bone('tag', 'chest', [0.03, 0.247, 0.1]);
  const price = atlas.add(150, 210, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = c.accent; g.fillRect(0, 0, w, 40); label(g, 'SALE', w / 2, 22, 28, '#fff', 120); label(g, 'ФУТБОЛКА', w / 2, 70, 24, c.main, 136); label(g, '$44', w / 2, 118, 56, c.main, 136); label(g, 'МЛРД', w / 2, 168, 42, c.accent, 136); });
  s.add(tube([[0, 0, 0], [0.006, -0.018, 0.018], [0, -0.036, 0.022]], 0.0014, { seg: 4, steps: 5, caps: false }), vinyl('#ffffff'), { bone: 'tag' });
  s.add(gBox(0.042, 0.059, 0.0022, 0, 1), paper('#fffdf4'), { bone: 'tag', at: [0, -0.066, 0.023], rot: [0, 0, 0.08] });
  s.add(flat(0.041, 0.058), paper('#ffffff'), { bone: 'tag', at: [0, -0.066, 0.0246], rot: [0, Math.PI, -0.08], region: price });


  // Голова: низ шире верха — та самая челюсть.
  const shape = new HeadShape([
    { y: -0.058, rx: 0.13, zf: 0.142, zb: 0.05, p: 2.7 }, { y: -0.032, rx: 0.176, zf: 0.181, zb: 0.09, p: 3 }, { y: 0.03, rx: 0.205, zf: 0.193, zb: 0.15, p: 2.95 }, { y: 0.1, rx: 0.201, zf: 0.187, zb: 0.185, p: 2.75 },
    { y: 0.17, rx: 0.195, zf: 0.181, zb: 0.2, p: 2.6 }, { y: 0.25, rx: 0.195, zf: 0.18, zb: 0.205, p: 2.6 }, { y: 0.32, rx: 0.17, zf: 0.155, zb: 0.18, p: 2.4 }, { y: 0.365, rx: 0.095, zf: 0.09, zb: 0.1 },
  ]), eye = { x: 0.082, y: 0.156, r: 0.06, sink: 0.032, sx: 1.08, sy: 0.98 };
  const shade = new THREE.Color('#5a4231'), face = skull(b, { shape, eye, skin: tone, mouthY: 0.028, chin: 1.35, brow: 1.2, stubble: { color: '#8a6d5e', top: 0.055, k: 0.5 }, nose: { y: 0.086, w: 0.029, h: 0.036, d: 0.042 }, paint: (p, out) => { const x = Math.abs(p.x); if (p.z > -0.05) out.lerp(shade, 0.8 * smooth(-0.05, 0.06, p.y + 0.03 * smooth(0.02, 0.16, p.z)) * smooth(-0.05, 0, p.z) * (x > 0.1 || p.z > 0 ? 1 : 0)); } });
  neck(b, skin, 0.083, face, 1.2);
  ears(b, 0.203, 0.118, 0.02, skin, 1.08);
  // Стрижка под кепкой: пряди на висках и затылке, ниже — выбритый переход (краской на коже).
  const hair = strands('#4a3626', 0.5);
  s.add(loft([{ y: 0.085, rx: 0.188, zf: -0.03, zb: 0.178, p: 2.6, z: 0.015 }, { y: 0.115, rx: 0.202, zf: -0.012, zb: 0.196, p: 2.7, z: 0.012 }, { y: 0.17, rx: 0.205, zf: 0.036, zb: 0.21, p: 2.6, z: 0.008 }, { y: 0.26, rx: 0.202, zf: 0.09, zb: 0.212, p: 2.6 }], { seg: 24, sub: 1, bottom: 0, top: false, mod: (a) => 1 + 0.01 * Math.sin(a * 13) }), hair, { bone: 'head' });
  for (const k of SIDES) for (let i = 0; i < 3; i++) { const z = -0.062 + i * 0.03; s.add(lock([[k * (shape.side(0.23) + 0.002), 0.24, z - 0.004], [k * (shape.side(0.17) + 0.006), 0.17, z + 0.004], [k * (shape.side(0.11) - 0.001), 0.115 - i * 0.012, z + 0.018]], 0.02, { steps: 4, flat: 0.45 }), hair, { bone: 'head' }); }
  for (let i = 0; i < 13; i++) { const a = (0.09 + i * 0.0683) * Math.PI, x = Math.cos(a), z = Math.sin(a), d = (i % 3) * 0.014; s.add(lock([[x * 0.197, 0.2, z * 0.207], [x * 0.206, 0.125, 0.012 + z * 0.203], [x * 0.193, 0.062 - d, 0.022 + z * 0.178]], 0.027, { steps: 4, flat: 0.36, root: 0.8 }), hair, { bone: 'head' }); }

  // Кепка: шесть клиньев, пуговка, прошитый козырёк с подложкой.
  const crown = [{ y: 0.235, rx: 0.213, zf: 0.199, zb: 0.222, p: 2.5 }, { y: 0.29, rx: 0.212, zf: 0.199, zb: 0.22, p: 2.4 }, { y: 0.35, rx: 0.183, zf: 0.178, zb: 0.19, p: 2.2 }, { y: 0.395, rx: 0.105, zf: 0.102, zb: 0.108 }];
  const word = atlas.add(1000, 200, (g, w, h) => { g.fillStyle = BLACK; g.fillRect(0, 0, w, h); label(g, 'МАРС', w * 0.25, h * 0.46, 82, '#ffffff', 210); label(g, 'ИЛИ БАН', w * 0.75, h * 0.5, 40, c.accent, 200); });
  s.add(loft(crown, { seg: 30, sub: 2, top: 0.012, bottom: false }), jersey('#ffffff'), { bone: 'head', region: word, seam: (u, _v, w) => Math.abs(((u * 6 + 0.5) % 1) - 0.5) / 6 * w * 0.8 });
  s.add(hem(new Profile(crown), 0.24, fold(0.022, 0.004), 28), jersey('#2b2e39'), { bone: 'head', seam: (_u, v, _w, h) => Math.abs(v * h - 0.045) });
  const visor = (lift: number, k: number) => warp(ball(20), (v) => { v.y = Math.max(-0.35, v.y) * 0.034 * k - 0.19 * v.x * v.x + lift - 0.02 * Math.max(0, -v.z) ** 2; });
  s.add(visor(0, 1), { ...jersey(c.accent), rough: 0.7 }, { bone: 'head', at: [0, 0.266, -0.196], scale: [0.186, 0.2, 0.176], rot: [0.1, 0, 0], seam: (_u, v) => Math.abs(v - 0.6) * 0.3 + 0.004 });
  s.add(ball(9), jersey('#2b2e39'), { bone: 'head', at: [0, 0.405, 0], scale: [0.02, 0.009, 0.02] });
  for (const k of [-1, 0, 1]) for (const back of [0, 1]) { const a = Math.PI / 2 + k * 0.72 + back * Math.PI, r = 0.176; s.add(ringGeo(0.0062, 0.0022, 8, 3), k || back ? chrome : gold, { bone: 'head', at: [Math.cos(a) * r, 0.352, -Math.sin(a) * r * 0.98], rot: [-0.62 * Math.sin(a) , Math.PI / 2 - a, 0] }); }
  // Ракета на макушке качается от движения.
  s.bone('rocket', 'head', [0, 0.41, 0]);
  s.add(tube([[0, 0, 0], [0.004, 0.012, 0], [-0.004, 0.022, 0], [0, 0.034, 0]], 0.0028, { seg: 5, steps: 6 }), chrome, { bone: 'rocket' });
  s.add(loft([{ y: 0.03, rx: 0.012, zf: 0.012 }, { y: 0.04, rx: 0.018, zf: 0.018 }, { y: 0.062, rx: 0.023, zf: 0.023 }, { y: 0.092, rx: 0.018, zf: 0.018 }], { seg: 10, sub: 1, top: false }), shell('#f7f4ec'), { bone: 'rocket' });
  s.add(loft([{ y: 0.091, rx: 0.0183, zf: 0.0183 }, { y: 0.107, rx: 0.011, zf: 0.011 }, { y: 0.122, rx: 0.002, zf: 0.002 }], { seg: 10, sub: 1 }), shell(c.accent), { bone: 'rocket' });
  s.add(ringGeo(0.0082, 0.0025, 10, 4), chrome, { bone: 'rocket', at: [0, 0.068, -0.0215] }); s.add(ball(7), lit('#22d3ee', 0.6), { bone: 'rocket', at: [0, 0.068, -0.02], scale: [0.0075, 0.0075, 0.004] });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; s.add(gBox(0.022, 0.03, 0.005, 0, 1), shell(c.accent), { bone: 'rocket', at: [Math.cos(a) * 0.022, 0.04, -Math.sin(a) * 0.022], rot: [0, a, -0.4] }); }
  s.add(bead(1), lit('#ffb02e', 2.4), { bone: 'rocket', at: [0, 0.024, 0], scale: [0.0085, 0.014, 0.0085] });

  return {
    body: b, hoseZ: -0.175, gripScale: GRIP,
    jiggles: [{ bone: 'rocket', tip: [0, 0.11, 0], stiffness: 260, damping: 6, limit: 0.7 }, { bone: 'tag', tip: [0, -0.09, 0.02], stiffness: 120, damping: 3.2, limit: 1 }],
    face: {
      shape, eye, iris: '#4a7fae', lid: '#e2b48f', lash: '#4d3527',
      brow: { w: 0.12, h: 0.0165, gap: 0.008, color: c.hair, style: 'flat' },
      mouth: { y: 0.028, w: 0.15, h: 0.07, lip: '#c77f66', lipSize: 0.008 },
      moods: { idle: { up: 0.4, low: 0.26, asym: 0.55, smile: 0.55, skew: 0.75, w: 0.95, open: 0.06, teeth: 0.9 } },
    },
  };
};
/** Чуть светлее чёрного: на совсем чёрном не видно складок. */
const BLACK = '#242731';
const LEG: Tube = [[0, 0.1], [-0.08, 0.109], [-0.16, 0.108], [-0.27, 0.1], [-0.36, 0.096], [-0.48, 0.092], [-0.6, 0.09], [-0.67, 0.094]];
