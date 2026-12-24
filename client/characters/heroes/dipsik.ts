/** Кит Дипсик: голова-кит с ракушками, плавники, фонтанчик, треники с лампасами, золотая цепь «6 коп.», скотч вместо ремонта и хвост с ценником. */
import * as THREE from 'three';
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, gold, hide, jersey, leather, metal, paper, rib, rubbery, suf, vinyl } from '../model/body';
import { tape } from '../model/cloth';
import { hand } from '../model/hand';
import { skull } from '../model/head';
import { sneaker } from '../model/shoe';
import type { P3, Ring } from '../model/shapes';
import { HeadShape, ball, bead, cyl, loft, plate, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, domed, plaque, skinZ, warp } from './parts';

const DROPS = 9;

export const dipsik: MakePlan = (hero) => {
  const b = new Body(hero, { hips: 0.82, spine: 0.93, chest: 1.09, neck: 1.33, head: 1.42, shoulderY: 1.27, elbowY: 1.02, handY: 0.79, hipY: 0.78, kneeY: 0.44, hipX: 0.12, shoulderX: 0.28 }), { s, atlas } = b, c = b.def.colors;
  const BLUE = '#4a66f0', blue = hide(BLUE), belly = '#dfe6f7', navy = jersey('#1d2758'), white = jersey('#f1f3f8');

  // Шкура: светлое брюхо с бороздками спереди, пятнышки на спине.
  const skinOf = (g: CanvasRenderingContext2D, w: number, h: number, top: (u: number) => number) => {
    g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6f88ff'; for (const [x, y, r] of [[0.6, 0.3, 13], [0.66, 0.22, 8], [0.83, 0.34, 15], [0.9, 0.2, 9], [0.78, 0.6, 10], [0.62, 0.7, 12], [0.95, 0.65, 11]]) { g.beginPath(); g.ellipse(x * w, y * h, r, r * 0.8, 0, 0, 7); g.fill(); }
    // Граница брюха размыта: краска, а не наклейка.
    for (let q = 0; q < 6; q++) { g.globalAlpha = q === 5 ? 1 : 0.25; g.fillStyle = belly; const d = (5 - q) * 3; g.beginPath(); g.moveTo(0.02 * w - d, h); for (let i = 0; i <= 24; i++) { const u = 0.02 + (i / 24) * 0.46; g.lineTo(u * w + (i < 12 ? -d : d) * (Math.abs(i - 12) / 12), top((u - 0.25) / 0.23) * h - d); } g.lineTo(0.48 * w + d, h); g.fill(); } g.globalAlpha = 1;
    g.lineCap = 'round';
    for (let k = -4; k <= 4; k++) { const u = 0.25 + k * 0.043, y0 = Math.min(h, top((u - 0.25) / 0.23) * h + 26); g.strokeStyle = '#8fa4e6'; g.lineWidth = 7; g.beginPath(); g.moveTo(u * w, y0); g.lineTo(u * w, h); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(u * w + 5.5, y0); g.lineTo(u * w + 5.5, h); g.stroke(); }
  };
  const skinT = atlas.add(980, 360, (g, w, h) => {
    skinOf(g, w, h, () => -0.1);
    g.fillStyle = BLUE; g.fillRect(0, 0, w * 0.085, h); g.fillRect(w * 0.415, 0, w * 0.1, h);
    for (const [x, d] of [[0.085, 1], [0.415, -1]] as const) { const q = g.createLinearGradient(w * x, 0, w * x + d * 34, 0); q.addColorStop(0, BLUE); q.addColorStop(1, 'rgba(74,102,240,0)'); g.fillStyle = q; g.fillRect(d > 0 ? w * x : w * x - 34, 0, 34, h); }
    // Наколка на спине: сердце, якорь и чистосердечное.
    g.save(); g.translate(w * 0.75, h * 0.42); label(g, 'СДЕЛАН ИЗ', 0, -34, 36, '#1b2557', 230); label(g, 'ЧУЖИХ', 0, 8, 46, '#1b2557', 230); label(g, 'ОТВЕТОВ', 0, 54, 46, '#1b2557', 230); g.strokeStyle = '#1b2557'; g.lineWidth = 5; g.beginPath(); g.moveTo(-90, 86); g.quadraticCurveTo(0, 104, 90, 86); g.stroke(); g.restore();
  });
  const skinH = atlas.add(980, 330, (g, w, h) => {
    skinOf(g, w, h, (k) => { const a = Math.min(1, Math.abs(k)); return 0.66 - 0.17 * a ** 2 + 0.55 * a ** 9; });
    g.fillStyle = 'rgba(255,120,150,0.5)'; for (const u of [0.13, 0.37]) { g.beginPath(); g.ellipse(u * w, h * 0.6, 34, 17, 0, 0, 7); g.fill(); }
  });
  const rings = [
    { y: 0.8, rx: 0.205, zf: 0.17, zb: 0.15, p: 2.2 }, { y: 0.88, rx: 0.235, zf: 0.22, zb: 0.168, p: 2.2 }, { y: 0.97, rx: 0.246, zf: 0.236, zb: 0.174, p: 2.2 }, { y: 1.08, rx: 0.241, zf: 0.22, zb: 0.17, p: 2.2 },
    { y: 1.19, rx: 0.226, zf: 0.19, zb: 0.162, p: 2.2 }, { y: 1.28, rx: 0.2, zf: 0.165, zb: 0.155, p: 2.2 }, { y: 1.37, rx: 0.172, zf: 0.14, zb: 0.14, p: 2.1 },
  ];
  // Плавник: плоский, расширяется к концу.
  const fin: Tube = [[0, 0.076, 0.088], [-0.08, 0.068, 0.093], [-0.19, 0.058, 0.087], [-0.25, 0.055, 0.086], [-0.32, 0.055, 0.097], [-0.41, 0.05, 0.1], [-0.455, 0.045, 0.08], [-0.49, 0.041, 0.056]].map(([y, rx, zf]): Ring => ({ y, rx, zf, zb: zf * (y < -0.27 ? 1.1 : 1), p: 2 }));
  const under = new THREE.Color(belly), base = new THREE.Color(BLUE), flank = (p: THREE.Vector3, out: THREE.Color) => { const x = Math.abs(p.x); out.copy(base).lerp(under, THREE.MathUtils.smoothstep(-x, -0.262, -0.236) * THREE.MathUtils.smoothstep(-p.y, -1.12, -1.02) * 0.9); };
  const top = b.sew({ rings, look: hide(BLUE), sleeves: hide(flank), arm: fin, end: 0.485, seamless: true, yoke: 0.066, soft: 0.075, print: { wrap: skinT } }), z = (x: number, y: number) => skinZ(top, x, y + 1.09);
  b.trim(rings, 0.886);
  b.slacks({ rings: [{ y: 0.69, rx: 0.165, zf: 0.12, zb: 0.128, p: 2.4 }, { y: 0.74, rx: 0.206, zf: 0.162, zb: 0.154, p: 2.4 }, { y: 0.8, rx: 0.226, zf: 0.198, zb: 0.166, p: 2.3 }, { y: 0.85, rx: 0.236, zf: 0.214, zb: 0.172, p: 2.2 }], look: navy, leg: LEG, end: 0.592, crumple: 1, fan: 0.9 });
  // Резинка на пузе, шнурок, лампасы: полосок четыре — зато дёшево.
  b.belt([{ y: 0.8, rx: 0.226, zf: 0.198, zb: 0.166, p: 2.3 }, { y: 0.87, rx: 0.24, zf: 0.222, zb: 0.174, p: 2.2 }], 0.846, [[-0.005, 0.024], [0.0035, 0.021], [0.006, 0.008], [0.006, -0.008], [0.0035, -0.021], [-0.003, -0.024]], rib('#eef0f6'), { seg: 30 });
  for (const k of SIDES) { const n = `string${suf(k)}`; s.bone(n, 'hips', [k * 0.022, 0.018, -0.226]); s.add(tube([[0, 0.012, 0.008], [k * 0.01, -0.03, 0], [k * 0.002, -0.07, 0.004], [k * 0.008, -0.11, 0.012]], 0.0058, { seg: 6, steps: 7 }), rib('#ffffff'), { bone: n, turn: true }); s.add(ball(6), rib('#ffffff'), { bone: n, at: [k * 0.008, -0.108, 0.012], scale: [0.0085, 0.0075, 0.0085] }); }

  for (const side of SIDES) {
    const k = suf(side);
    // Острый гребень плавника за локтем.
    s.add(tube([[side * 0.006, 0.02, 0.055], [side * 0.012, -0.06, 0.115], [side * 0.014, -0.14, 0.142], [side * 0.012, -0.2, 0.128]], (t) => 0.036 * (1 - t * 0.6), { seg: 8, steps: 7, flat: 0.42 }), blue, { bone: `elbow${k}` });
    b.armband(side, 0.098, fin);
    hand(b, side, blue, { scale: GRIP, fingers: 3, plain: true });
    for (let i = 0; i < 4; i++) s.add(tape(b.pants, stripe(b, side, (i - 1.5) * 0.17), 0.0105, 0.0022, { steps: 11, across: 1 }), white, { bone: `hip${k}`, placed: true, weigh: b.weighPants });
    b.cuff(side, true, LEG, 0.594, [[-0.004, 0.024], [0.0045, 0.019], [0.005, -0.012], [0.002, -0.02], [-0.008, -0.02], [-0.012, 0]], rib('#141c42'));
    s.add(loft([{ y: 0.03, rx: 0.056, zf: 0.056 }, { y: 0.1, rx: 0.054, zf: 0.054 }], { seg: 14, sub: 1, top: false, bottom: false }), rib('#f5f6fa'), { bone: `foot${k}`, at: [0, 0, 0.002] });
    sneaker(b, side, { scale: 1.22, upper: leather('#eef1f8', 0.38), sole: rubbery('#f4f5f8', 0.5), toe: leather('#2f45c4', 0.35), trim: leather('#2f45c4', 0.35), heel: leather(c.accent, 0.35), lace: { color: '#26389f', rough: 0.8 }, loose: side < 0 });
    for (let i = 0; i < 4; i++) s.add(gBox(0.004, 0.055, 0.0085, 0), leather('#2f45c4', 0.35), { bone: `foot${k}`, at: [side * 0.0915, -0.018, -0.045 + i * 0.021], rot: [0.5, 0, side * 0.12] });
  }

  // Золотая цепь панцирного плетения и монета.
  const cz = (x: number, y: number) => z(x, y) - 0.012, chain = new THREE.CatmullRomCurve3(([[0, 0.0, cz(0, 0)], [0.09, 0.045, cz(0.09, 0.045)], [0.158, 0.12, cz(0.158, 0.12)], [0.198, 0.205, -0.03], [0.15, 0.245, 0.09], [0, 0.23, 0.163], [-0.15, 0.245, 0.09], [-0.198, 0.205, -0.03], [-0.158, 0.12, cz(0.158, 0.12)], [-0.09, 0.045, cz(0.09, 0.045)]] as const).map((p) => new THREE.Vector3(...p)), true), LINKS = 26, q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < LINKS; i++) { const p = chain.getPointAt(i / LINKS), t = chain.getTangentAt(i / LINKS); q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? 0.75 : -0.75)); e.setFromQuaternion(q); s.add(ringGeo(0.0155, 0.0056, 8, 4), gold, { bone: 'chest', at: [p.x, p.y, p.z], rot: [e.x, e.y, e.z], scale: [1.35, 0.92, 1.1] }); }
  const coin = atlas.add(170, 170, (g, w, h) => { const d = g.createRadialGradient(60, 50, 10, 85, 85, 95); d.addColorStop(0, '#ffe08a'); d.addColorStop(1, '#e09a1e'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.strokeStyle = '#a86a00'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, 70, 0, 7); g.stroke(); label(g, '6', w / 2 + 2, h * 0.39 + 3, 80, '#fff0b8', 120); label(g, '6', w / 2, h * 0.39, 80, '#7a4a00', 120); label(g, 'КОП', w / 2, h * 0.7, 40, '#7a4a00', 110); });
  s.bone('coin', 'chest', [0, 0.0, cz(0, 0) - 0.006]);
  s.add(ringGeo(0.009, 0.003, 10, 4), gold, { bone: 'coin', at: [0, -0.008, 0], rot: [0, Math.PI / 2, 0] }); disc(b, 'coin', [0, -0.068, -0.004], 0.057, 0.012, gold, 26); s.add(ringGeo(0.056, 0.0045, 26, 5), gold, { bone: 'coin', at: [0, -0.068, -0.009] });
  s.add(domed(0.053, 0.003), metal('#ffffff', 0.3), { bone: 'coin', at: [0, -0.068, -0.0085], region: coin });

  const price = atlas.add(220, 140, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0202e'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); label(g, '−99%', w / 2, h * 0.42, 66, '#e0202e', w - 30); label(g, 'и это ещё дорого', w / 2, h * 0.79, 20, '#7a3a00', w - 30); });

  // Голова: широкий китовый лоб, скулы переходят в горло.
  const shape = new HeadShape([
    { y: -0.115, rx: 0.17, zf: 0.135, zb: 0.13, p: 2.2 }, { y: -0.07, rx: 0.222, zf: 0.198, zb: 0.17, p: 2.2 }, { y: 0.0, rx: 0.26, zf: 0.242, zb: 0.21, p: 2.3 }, { y: 0.08, rx: 0.274, zf: 0.254, zb: 0.232, p: 2.3 },
    { y: 0.18, rx: 0.267, zf: 0.246, zb: 0.236, p: 2.3 }, { y: 0.28, rx: 0.228, zf: 0.212, zb: 0.205, p: 2.2 }, { y: 0.36, rx: 0.15, zf: 0.142, zb: 0.14, p: 2.1 }, { y: 0.39, rx: 0.08, zf: 0.077, zb: 0.077 },
  ]), eye = { x: 0.128, y: 0.178, r: 0.054, sink: 0.028, sx: 1.12 };
  skull(b, { shape, eye, skin: '#ffffff', blush: '#ffffff', mouthY: 0.03, brow: 1, cheeks: 0.8, chin: 0, seg: 36, region: skinH, look: { kind: 'hide', rough: 0.3, color: '#ffffff' } });
  // Пластырь крест-накрест на лбу: боевое прошлое.
  for (const r of [0.65, -0.6]) { const x0 = -0.085, y0 = 0.298, z0 = shape.raw(x0, y0) - 0.004; s.add(warp(new THREE.BoxGeometry(0.088, 0.027, 0.005, 6, 1, 1), (v) => { const c0 = Math.cos(r), s0 = Math.sin(r), x = v.x * c0 - v.y * s0, y = v.x * s0 + v.y * c0; v.z += shape.raw(x0 + x, y0 + y) - z0; }), { color: '#f1c9a5', rough: 0.75, kind: 'paper' }, { bone: 'head', at: [x0, y0, z0 - (r > 0 ? 0.0055 : 0.002)], rot: [0, 0, 0] }); }
  // Морские жёлуди: прижились, пока стоял в очереди на обучение.
  for (const [a, y, r] of [[0.62, 0.3, 0.019], [0.72, 0.262, 0.014], [0.55, 0.255, 0.012], [1.9, 0.12, 0.018], [2.05, 0.165, 0.013], [1.78, 0.17, 0.011]] as const) {
    const x = Math.cos(-a) * shape.side(y), q0 = Math.sin(a), at: P3 = [x * 0.99, y, q0 * shape.back(y) * 0.99], n = new THREE.Vector3(at[0], 0.12 + (y - 0.12) * 0.9, at[2]).normalize(), e0 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    s.add(loft([{ y: 0, rx: r * 1.15, zf: r * 1.15 }, { y: r * 0.55, rx: r * 0.85, zf: r * 0.85 }, { y: r * 0.95, rx: r * 0.52, zf: r * 0.52 }, { y: r * 0.9, rx: r * 0.36, zf: r * 0.36 }, { y: r * 0.5, rx: r * 0.2, zf: r * 0.2 }].slice(0, 3), { seg: 12, sub: 1, top: false, bottom: false, mod: (t) => 1 + 0.09 * Math.sin(t * 6) }), { color: '#e8e2d4', rough: 0.8, kind: 'clay' }, { bone: 'head', at, rot: [e0.x, e0.y, e0.z] });
    const lid: P3 = [at[0] + n.x * r * 0.8, at[1] + n.y * r * 0.8, at[2] + n.z * r * 0.8]; s.add(cyl(1, 1, 1, 9), vinyl('#4a3f4c', 0.6), { bone: 'head', at: lid, rot: [e0.x, e0.y, e0.z], scale: [r * 0.55, r * 0.1, r * 0.55] });
  }
  // Флешка в затылке: там чужие ответы.
  s.add(gBox(0.03, 0.05, 0.012, 0.004, 1), vinyl('#2b2f3a', 0.3), { bone: 'head', at: [0.05, 0.13, shape.back(0.13) + 0.028], rot: [Math.PI / 2, 0, 0.1] }); s.add(gBox(0.021, 0.02, 0.0075, 0), chrome, { bone: 'head', at: [0.05, 0.13, shape.back(0.13) + 0.0], rot: [Math.PI / 2, 0, 0.1] });

  // Фонтанчик: дыхало и капли по дугам.
  s.add(ringGeo(0.03, 0.0115, 18, 6), hide('#2f45c4'), { bone: 'head', at: [0, 0.394, 0.03], rot: [Math.PI / 2, 0, 0], scale: [1.15, 0.85, 1] });
  const water = { color: '#bfe9ff', rough: 0.06, glow: 0.35 };
  s.bone('jet', 'head', [0, 0.39, 0.03]);
  s.add(loft([{ y: 0, rx: 0.017, zf: 0.017 }, { y: 0.045, rx: 0.011, zf: 0.011 }, { y: 0.085, rx: 0.019, zf: 0.019 }, { y: 0.1, rx: 0.036, zf: 0.036 }, { y: 0.097, rx: 0.047, zf: 0.047 }], { seg: 14, sub: 2, top: 0.004, mod: (a, v) => 1 + 0.12 * v * Math.sin(a * 5) }), water, { bone: 'jet' });
  for (let i = 0; i < DROPS; i++) { s.bone(`drop${i}`, 'head', [0, 0.45, 0.03]); s.add(bead(1), water, { bone: `drop${i}`, scale: [0.0125, 0.0165, 0.0125] }); }

  // Хвост с лопастями и ценником; надрыв заклеен серым скотчем.
  s.bone('tail1', 'hips', [0, -0.02, 0.13]); s.bone('tail2', 'tail1', [0, 0.02, 0.17]); s.bone('tag', 'tail2', [0.1, 0.075, 0.09]);
  s.add(tube([[0, 0, -0.03], [0, -0.005, 0.07], [0, 0.02, 0.17], [0, 0.085, 0.235]], (t) => 0.098 * (1 - t * 0.68), { seg: 16, steps: 11 }), blue, { bone: 'tail1', skin: (p) => ['tail1', 'tail2', Math.min(1, Math.max(0, (p.z - 0.24) / 0.1))] });
  const lobe: [number, number][] = [[0, 0.0], [0.045, 0.02], [0.105, 0.012], [0.175, 0.045], [0.205, 0.1], [0.14, 0.1], [0.075, 0.115], [0, 0.085]], curve = new THREE.SplineCurve(lobe.map(([x, y]) => new THREE.Vector2(x, y))), half = Array.from({ length: 19 }, (_, i): [number, number] => { const p = curve.getPoint(i / 18); return [Math.max(0, p.x), p.y]; });
  s.add(warp(plate(half.concat(half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])), 0.03, 0.013, 2), (v) => { v.z += Math.abs(v.x) ** 2 * -1.6; }), blue, { bone: 'tail2', at: [0, 0.045, 0.055], rot: [0.75, 0, 0] });
  s.add(ringGeo(0.0465, 0.004, 14, 3), { color: '#a9b0b8', rough: 0.35, metal: 0.35, kind: 'metal' }, { bone: 'tail2', at: [0, 0.0, 0.015], rot: [0.5, 0, 0], scale: [1.18, 1.18, 6] });
  s.add(tube([[0, 0.012, 0], [0.004, -0.02, 0.006], [0, -0.045, 0]], 0.0022, { seg: 4, steps: 4, caps: false }), white, { bone: 'tag' });
  plaque(b, 'tag', [0, -0.076, 0], 0.104, 0.066, price, paper('#ffd23f'), { t: 0.003 }); plaque(b, 'tag', [0, -0.076, 0], 0.104, 0.066, price, paper('#ffd23f'), { t: 0.003, face: 1 });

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
        drops.forEach((d, i) => { const k = (t * 1.25 + i / DROPS) % 1, a = i * 2.4 + Math.floor(t * 1.25 + i / DROPS) * 0.7, r = 0.012 + k * 0.125, z0 = Math.sin(Math.min(1, k * 1.15) * Math.PI); d.position.set(Math.cos(a) * r, 0.39 + 0.1 * pulse + 0.17 * k * (1 - k) * 2 - k * k * 0.14, 0.03 + Math.sin(a) * r); d.scale.setScalar(Math.max(0.001, z0)); });
      };
    },
    face: {
      shape, eye, iris: '#2c3f9e', irisSize: 0.8, lid: '#3f59e0', lash: '#1b2557',
      brow: { w: 0.11, h: 0.0165, gap: 0.012, color: '#1b2557', style: 'flat', lift: 0.008 },
      mouth: { y: 0.052, w: 0.25, h: 0.085, lip: '#2b3fb8', lipSize: 0.009, goldTooth: 2 },
      moods: { idle: { up: 0.44, low: 0.2, browTilt: 0.12, asym: 0.4, smile: 0.7, skew: 0.35, open: 0.1, teeth: 0.95, w: 0.95 } },
    },
  };
};
const LEG: Tube = [[0, 0.106], [-0.08, 0.117], [-0.16, 0.118], [-0.27, 0.11], [-0.34, 0.107], [-0.46, 0.108], [-0.53, 0.105], [-0.57, 0.09], [-0.594, 0.071], [-0.62, 0.068]];
/** Полоска лампаса по наружному боку штанины; off — сдвиг по окружности. */
function stripe(b: Body, side: number, off: number): P3[] {
  const m = b.s.toBind(`hip${side < 0 ? 'L' : 'R'}`), v = new THREE.Vector3();
  return [[-0.03, 0.112], [-0.12, 0.119], [-0.24, 0.114], [-0.36, 0.108], [-0.48, 0.109], [-0.555, 0.099]].map(([y, r]) => { v.set(side * (b.f.hipX + r * Math.cos(off)), b.f.hipY + y, r * Math.sin(off)).applyMatrix4(m); return [v.x, v.y, v.z]; });
}
