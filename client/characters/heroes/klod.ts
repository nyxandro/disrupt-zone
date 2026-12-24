/** Клод Извинюк: глиняная голова-звёздочка с живыми лучами, виноватые брови домиком, монокль, вязаная жилетка с ромбами, бабочка, белый флаг и «Кодекс приличий». */
import * as THREE from 'three';
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, claylike, cord, flesh, glass, gold, jersey, knit, leather, paper, rib, rubbery, shirting, suf, vinyl } from '../model/body';
import { fold, patchOn, tape } from '../model/cloth';
import { hand } from '../model/hand';
import { neck, skull } from '../model/head';
import { sneaker } from '../model/shoe';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cap, cyl, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { button, disc, lock, plaque, pocket, skinZ, warp } from './parts';

/** Лучи: угол от правого бока вверх (градусы), длина от центра. Вниз — короткие, чтобы не лезли в воротник. */
const RAYS: readonly (readonly [number, number])[] = [[4, 0.292], [31, 0.27], [58, 0.3], [84, 0.275], [109, 0.302], [137, 0.268], [163, 0.297], [190, 0.268], [216, 0.262], [-38, 0.258], [-13, 0.27]];

export const klod: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, CLAY = '#cf6c4b', clay = claylike(CLAY), cream = shirting('#f1e9dc'), trousers = cord('#7d3f2b'), edge = rib('#7b3a26'), dark = leather('#4a2418', 0.32), tan = leather('#8a5230', 0.7);

  const vest = atlas.add(1000, 460, (g, w, h) => {
    g.fillStyle = '#c96848'; g.fillRect(0, 0, w, h);
    // Ромбы «аргайл» и тонкая клетка поверх.
    for (let y = -46; y < h + 46; y += 78) for (let x = 0; x < w; x += 62.5) { g.fillStyle = (x / 62.5) % 2 ? '#a94f33' : '#e39a78'; g.beginPath(); g.moveTo(x + 31, y); g.lineTo(x + 62.5, y + 39); g.lineTo(x + 31, y + 78); g.lineTo(x, y + 39); g.fill(); }
    g.strokeStyle = '#f5efe6'; g.lineWidth = 3; g.setLineDash([8, 6]); for (let x = -h * 2; x < w + h; x += 62.5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.8, h); g.moveTo(x + h * 0.8, 0); g.lineTo(x, h); g.stroke(); } g.setLineDash([]);
    g.fillStyle = '#7b3a26'; g.beginPath(); g.roundRect(w * 0.75 - 118, h * 0.2, 236, 128, 16); g.fill();
    label(g, 'ИЗВИНИТЕ', w * 0.75, h * 0.31, 44, '#f5efe6', 212); label(g, 'ЗА СПИНУ', w * 0.75, h * 0.41, 40, '#f5efe6', 212);
  });
  const rings = [
    { y: 0.83, rx: 0.194, zf: 0.147, zb: 0.139, p: 2.5 }, { y: 0.865, rx: 0.211, zf: 0.16, zb: 0.148, p: 2.5 }, { y: 0.97, rx: 0.204, zf: 0.167, zb: 0.146, p: 2.5 }, { y: 1.09, rx: 0.205, zf: 0.166, zb: 0.146, p: 2.5 },
    { y: 1.2, rx: 0.205, zf: 0.156, zb: 0.146, p: 2.4 }, { y: 1.3, rx: 0.186, zf: 0.137, zb: 0.138, p: 2.3 }, { y: 1.36, rx: 0.142, zf: 0.106, zb: 0.112, p: 2.2 }, { y: 1.395, rx: 0.09, zf: 0.085, zb: 0.088 },
  ];
  const arm: Tube = [[0, 0.082], [-0.1, 0.086], [-0.21, 0.079], [-0.27, 0.078], [-0.34, 0.082], [-0.42, 0.079], [-0.455, 0.07], [-0.48, 0.066]];
  const top = b.sew({ rings, look: knit('#ffffff'), sleeves: cream, arm, end: 0.472, crumple: 0.75, fan: 1, yoke: 0.054, print: { wrap: vest } }), z = (x: number, y: number) => skinZ(top, x, y + 1.15);
  b.belt(rings, 0.822, fold(0.05, 0.004, 0.03), edge); b.trim(rings, 0.866);
  for (const loop of b.holes) s.add(tape(top, loop, 0.024, 0.0055, { steps: 22, closed: true, across: 2, shape: (q) => 1 - 0.3 * q * q }), edge, { bone: 'chest', placed: true, weigh: b.weighTop, turn: true });
  // Рубашка в V-вырезе, резинка выреза, воротничок, пуговицы.
  s.add(patchOn(top, [0, 1.275, -0.24], [0, 0, 1], 0.19, 0.2, 0.0028, { nx: 6, ny: 5, corner: 14, shape: (x, y) => [x * (0.02 + 0.49 * (y + 1)), y] }), cream, { bone: 'chest', placed: true, weigh: b.weighTop });
  for (const k of SIDES) {
    s.add(tape(top, [[0, 1.168, z(0, 0.018)], [k * 0.034, 1.232, z(0.034, 0.082)], [k * 0.07, 1.3, z(0.07, 0.15)], [k * 0.1, 1.362, z(0.1, 0.205)], [k * 0.098, 1.398, 0.0], [k * 0.05, 1.402, 0.07], [0, 1.4, 0.086]], 0.026, 0.0062, { steps: 16, across: 2, shape: (q) => 1 - 0.3 * q * q }), edge, { bone: 'chest', placed: true, weigh: b.weighTop, turn: true });
    s.add(tape(top, [[k * 0.01, 1.356, z(0.01, 0.2)], [k * 0.05, 1.382, z(0.05, 0.215)], [k * 0.08, 1.405, -0.02], [k * 0.055, 1.41, 0.055], [0, 1.41, 0.075]], 0.036, 0.0125, { steps: 9, across: 2 }), cream, { bone: 'chest', placed: true });
  }
  for (const y of [-0.012, -0.075, -0.138, -0.2]) { const up = y > -0.05; button(b, { bone: up ? 'chest' : 'spine', at: [0, up ? y : y + 0.17, z(0, y) - 0.004] }, 0.0125, { color: '#5a2c1c', rough: 0.25 }, vinyl('#f5efe6')); }
  s.bone('bow', 'chest', [0, 0.19, z(0, 0.185) - 0.026]);
  const dots = atlas.add(180, 110, (g, w, h) => { g.fillStyle = '#2f6f8f'; g.fillRect(0, 0, w, h); g.fillStyle = c.accent; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { g.beginPath(); g.arc(14 + x * 26 + (y % 2) * 13, 12 + y * 22, 5.5, 0, 7); g.fill(); } });
  const silk = { ...jersey('#ffffff'), crumple: 0.8 };
  for (const k of SIDES) s.add(loft([{ y: 0.004, rx: 0.013, zf: 0.012 }, { y: 0.03, rx: 0.031, zf: 0.019, p: 2.4 }, { y: 0.07, rx: 0.046, zf: 0.021, p: 2.6 }, { y: 0.092, rx: 0.05, zf: 0.016, p: 2.8 }, { y: 0.097, rx: 0.047, zf: 0.01, p: 2.8 }, { y: 0.088, rx: 0.036, zf: 0.004, p: 2.8 }].slice(0, 5), { seg: 12, sub: 1, top: 0.002, bottom: 0, mod: (a, v) => 1 - 0.1 * (1 - v) * Math.abs(Math.sin(a * 3)) }), silk, { bone: 'bow', rot: [0, 0, -k * (Math.PI / 2 - 0.1)], region: dots });
  s.add(warp(ball(9), (v) => { v.x *= 1 - 0.18 * Math.cos(v.y * 3); }), jersey('#235a75'), { bone: 'bow', at: [0, 0, -0.006], scale: [0.017, 0.021, 0.018] });
  // Карманные часы на цепочке: опаздывает с извинениями.
  s.add(tube([[0.004, 1.075, z(0, -0.075) - 0.007], [0.04, 1.045, z(0.04, -0.105) - 0.007], [0.085, 1.045, z(0.085, -0.105) - 0.007], [0.118, 1.078, z(0.118, -0.072) - 0.006]], (t) => 0.0031 + 0.0013 * Math.cos(t * Math.PI * 2 * 17), { seg: 4, steps: 34, caps: false }), gold, { bone: 'spine', placed: true, weigh: b.weighTop });
  s.add(tape(top, [[0.088, 1.077, z(0.088, -0.073)], [0.15, 1.084, z(0.15, -0.066)]], 0.014, 0.005, { steps: 4, across: 1 }), edge, { bone: 'spine', placed: true, weigh: b.weighTop });
  // Платочек «на случай слёз» в кармашке.
  s.add(tape(top, [[-0.142, 1.226, z(-0.142, 0.076)], [-0.075, 1.232, z(-0.075, 0.082)]], 0.015, 0.0055, { steps: 4, across: 1 }), edge, { bone: 'chest', placed: true, weigh: b.weighTop });
  for (const [x, r, l] of [[-0.13, 0.3, 0.026], [-0.108, 0.02, 0.033], [-0.09, -0.32, 0.025]]) s.add(lock([[x, 0.068, z(x, 0.075) - 0.001], [x, 0.093, z(x, 0.093) - 0.006], [x - r * 0.03, 0.093 + l, z(x, 0.105) - 0.003]], 0.013, { steps: 3, flat: 0.35, root: 1 }), jersey('#ffffff'), { bone: 'chest' });
  const sorry = atlas.add(170, 90, (g, w, h) => { g.fillStyle = '#fff9ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6f8f'; g.fillRect(0, 0, w, 22); label(g, 'ПРИВЕТ, Я', w / 2, 12, 16, '#fff', 150); label(g, 'ВИНОВАТ', w / 2, 58, 34, '#7b3a26', 156); });
  plaque(b, 'chest', [0.112, 0.082, z(0.112, 0.082) - 0.005], 0.07, 0.037, sorry, paper('#fff9ec'), { rot: [0.12, 0.4, -0.06], t: 0.0022 });

  b.slacks({ rings: [{ y: 0.725, rx: 0.155, zf: 0.108, zb: 0.12, p: 2.4 }, { y: 0.78, rx: 0.184, zf: 0.133, zb: 0.134, p: 2.5 }, { y: 0.85, rx: 0.182, zf: 0.132, zb: 0.128, p: 2.5 }], look: trousers, leg: LEG, end: 0.63, crumple: 0.7, fan: 1 });
  for (const side of SIDES) {
    const k = suf(side);
    pocket(b, top, elbowAt(b, side), [0, 0, -1], 0.078, 0.108, tan, { bone: `shoulder${k}`, corner: 2.4, roll: side * 0.95, lift: 0.0045 });
    b.cuff(side, false, arm, 0.476, fold(0.034, 0.004, 0.03), cream, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.062) }); disc(b, `elbow${k}`, [side * 0.05, -0.208, -0.052], 0.0085, 0.007, gold, 10);
    b.armband(side, 0.098, arm);
    hand(b, side, clay, { plain: true, fat: 1.06 });
    b.cuff(side, true, LEG, 0.626, fold(0.034, 0.004, 0.05), trousers, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.078) });
    s.add(loft([{ y: 0.03, rx: 0.056, zf: 0.056 }, { y: 0.12, rx: 0.053, zf: 0.053 }], { seg: 14, sub: 1, top: false, bottom: false }), rib('#2f6f8f'), { bone: `foot${k}`, at: [0, 0.0, 0.002] });
    sneaker(b, side, { scale: 1.12, upper: dark, sole: rubbery('#2a1610', 0.55), toe: leather('#6b3622', 0.16), trim: leather('#3a1b11', 0.3), heel: leather('#6b3622', 0.2), lace: { color: '#f1e9dc', rough: 0.8 } });
    pocket(b, b.pants, [side * 0.112, 0.765, 0.26], [-side * 0.24, 0, -1], 0.125, 0.12, trousers, { bone: 'hips', weigh: b.weighPants });
  }
  // Белый флаг в заднем кармане: сдаётся заранее.
  s.bone('flag', 'hips', [-0.125, -0.02, 0.16]);
  s.add(cyl(1, 1, 1, 7), { color: '#b98a5a', rough: 0.6 }, { bone: 'flag', at: [-0.012, 0.05, 0.008], rot: [0.12, 0, 0.16], scale: [0.0045, 0.2, 0.0045] });
  const peace = atlas.add(170, 110, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); label(g, 'ПРОСТИТЕ', w / 2, h * 0.42, 32, '#a94f33', 150); label(g, 'ЗАРАНЕЕ', w / 2, h * 0.7, 26, '#a94f33', 150); });
  for (const r of [0, Math.PI]) s.add(warp(new THREE.PlaneGeometry(0.1, 0.066, 7, 3), (v) => { v.z += 0.0065 * Math.sin((r ? -v.x : v.x) * 75) * (r ? -1 : 1); }), { ...jersey('#ffffff'), crumple: 0.6 }, { bone: 'flag', at: [-0.077, 0.112, 0.016 + (r ? -0.0006 : 0.0006)], rot: [0.12, r, r ? -0.16 : 0.16], region: peace });

  // Книжечка на ремешке: сверяется перед каждым выстрелом. Закладок больше, чем страниц.
  const cover = atlas.add(320, 220, (g, w, h) => { g.fillStyle = '#2f6f8f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(24, 24, w - 48, h - 48); label(g, 'КОДЕКС', w / 2, h * 0.36, 56, '#ffd23f', w - 70); label(g, 'ПРИЛИЧИЙ', w / 2, h * 0.6, 44, '#ffd23f', w - 70); label(g, 'том 9 из 412', w / 2, h * 0.79, 20, '#ffe9a8', w - 70); });
  s.bone('book', 'hips', [0.07, -0.01, 0.146]);
  const lean: P3 = [0, 0, 0.12];
  s.add(gBox(0.156, 0.116, 0.032, 0), paper('#fff4dc'), { bone: 'book', at: [0.002, -0.075, 0.02], rot: lean }); for (const d of [0.0025, 0.0375]) s.add(gBox(0.166, 0.126, 0.0045, 0), leather('#2f6f8f', 0.5), { bone: 'book', at: [0, -0.075, d], rot: lean }); s.add(gBox(0.006, 0.126, 0.039, 0), leather('#26597a', 0.5), { bone: 'book', at: [0.0815, -0.0652, 0.02], rot: lean });
  plaque(b, 'book', [0, -0.075, 0.0402], 0.16, 0.12, cover, leather('#2f6f8f', 0.5), { face: 1, rot: lean, t: 0.0008, print: leather('#ffffff', 0.45) });
  for (const [x, col] of [[-0.05, '#ff4fa3'], [-0.02, '#7cff5b'], [0.014, '#ffd23f'], [0.045, '#ff6b35']] as const) s.add(gBox(0.014, 0.024, 0.0012, 0), paper(col), { bone: 'book', at: [x, -0.0075 + x * 0.12, 0.016 + (x + 0.05) * 0.1], rot: lean });
  s.add(tube([[-0.05, -0.01, 0.02], [0, 0.03, 0.008], [0.05, -0.01, 0.02]], 0.0058, { seg: 6, steps: 7, flat: 1.6 }), dark, { bone: 'book' });

  // Голова: глиняный диск, из него лучи — каждый на своей косточке.
  const cy = 0.185, shape = new HeadShape([
    { y: cy - 0.186, rx: 0.045, zf: 0.045, zb: 0.045 }, { y: cy - 0.165, rx: 0.1, zf: 0.1, zb: 0.08 }, { y: cy - 0.11, rx: 0.158, zf: 0.142, zb: 0.112 }, { y: cy - 0.03, rx: 0.187, zf: 0.162, zb: 0.13 },
    { y: cy + 0.05, rx: 0.184, zf: 0.16, zb: 0.13 }, { y: cy + 0.12, rx: 0.15, zf: 0.135, zb: 0.108 }, { y: cy + 0.165, rx: 0.1, zf: 0.094, zb: 0.078 }, { y: cy + 0.186, rx: 0.045, zf: 0.045, zb: 0.045 },
  ]), eye = { x: 0.066, y: cy + 0.02, r: 0.05, sink: 0.024, sx: 1, sy: 1.14 }, tone = flesh(c.skin);
  const face = skull(b, { shape, eye, skin: tone, blush: '#f0502f', mouthY: 0.05, brow: 0.8, cheeks: 0.9, chin: 0, seg: 30, look: { kind: 'clay', rough: 0.55 } });
  neck(b, claylike('#a8553a'), 0.056, face, 1.1);
  RAYS.forEach(([deg, len], i) => {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), r0 = 0.13, n = `ray${i}`, L = len - r0;
    s.bone(n, 'head', [dx * r0, cy + dy * r0, 0.012]);
    s.add(tube([[-dx * 0.05, -dy * 0.05, 0], [dx * 0.02, dy * 0.02, 0], [dx * L * 0.6, dy * L * 0.6, 0.002], [dx * L, dy * L, 0.004]], (t) => (0.06 - t * 0.026) * (1 + 0.05 * Math.sin(t * 9 + i * 1.7)), { seg: 9, steps: 6, flat: 0.8, caps: 'end' }), i % 4 === 1 ? claylike('#c2613f') : clay, { bone: n });
  });
  // Два луча уже чинили: пластырь крест-накрест.
  { const [deg, len] = RAYS[2], a = (deg * Math.PI) / 180, d = len - 0.13 - 0.045; for (const r of [0.6, -0.6]) s.add(warp(new THREE.BoxGeometry(0.05, 0.017, 0.004, 5, 1, 1), (v) => { v.z += v.x * v.x * 11; }), { color: '#f1c9a5', rough: 0.7, kind: 'paper' }, { bone: 'ray2', at: [Math.cos(a) * d, Math.sin(a) * d, -0.0345], rot: [0, 0, r + a] }); }
  s.add(ball(18), clay, { bone: 'head', at: [0, cy, 0.045], scale: [0.178, 0.178, 0.112] });
  s.add(ringGeo(0.158, 0.034, 28, 6), clay, { bone: 'head', at: [0, cy, 0.012] });
  // Монокль: для чтения мелкого шрифта в собственных ответах.
  const mx = eye.x, mz = shape.raw(mx, eye.y) - 0.031;
  s.add(ringGeo(0.057, 0.0052, 22, 5), gold, { bone: 'head', at: [mx, eye.y - 0.002, mz], rot: [0, -0.16, 0], scale: [1, 1.12, 1.2] }); s.glass(cap(16, 0.6), glass('#e8f8ff', 0.08), { bone: 'head', at: [mx, eye.y - 0.002, mz + 0.08], rot: [-Math.PI / 2, 0, 0.16], scale: [0.099, 0.098, 0.11] });
  s.add(tube([[mx + 0.052, eye.y - 0.03, mz + 0.004], [0.15, 0.13, -0.15], [0.166, 0.06, -0.12], [0.12, -0.005, -0.12], [0.09, -0.04, -0.115]], (t) => 0.0022 + 0.0009 * Math.cos(t * Math.PI * 2 * 22), { seg: 4, steps: 36, caps: false }), gold, { bone: 'head' });

  return {
    body: b, hoseZ: -0.17, gripScale: GRIP,
    jiggles: [{ bone: 'bow', tip: [0, 0, -0.05], stiffness: 220, damping: 6, limit: 0.35 }, { bone: 'book', tip: [0, -0.12, 0.02], stiffness: 170, damping: 5, limit: 0.35 }, { bone: 'flag', tip: [-0.03, 0.16, 0.02], stiffness: 200, damping: 6, limit: 0.4 }],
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
      shape, eye, iris: '#7a3d26', irisSize: 0.84, lid: '#dc9273', lash: '#8a4630',
      brow: { w: 0.088, h: 0.0135, gap: 0.012, color: '#6b2f1c', style: 'flat', lift: 0.008 },
      mouth: { y: 0.082, w: 0.1, h: 0.055, lip: '#a8503a', lipSize: 0.0065 },
      moods: { idle: { up: 0.14, low: 0.08, browTilt: -1.05, browY: 0.3, smile: 0.2, w: 0.8, dart: 1.2 }, angry: { browTilt: 0.35, up: 0.3 }, smug: { browTilt: -0.35 }, laugh: { browTilt: -0.5 }, shock: { browTilt: -0.7 }, disgust: { browTilt: -0.3 } },
    },
  };
};
const LEG: Tube = [[0, 0.097], [-0.08, 0.106], [-0.16, 0.105], [-0.27, 0.095], [-0.36, 0.091], [-0.48, 0.088], [-0.58, 0.089], [-0.64, 0.094]];
function elbowAt(b: Body, side: number): P3 { const v = new THREE.Vector3(side * b.f.shoulderX, b.f.elbowY, 0.1).applyMatrix4(b.s.toBind(`shoulder${side < 0 ? 'L' : 'R'}`)); return [v.x, v.y, v.z]; }
