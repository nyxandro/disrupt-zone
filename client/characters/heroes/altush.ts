/** Сэм Альтушман: глаза-блюдца, вязаный свитер с косами и заплатками, кудри-пружинки, рюкзак с кнопкой «СТОП AGI» под колпаком. */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, denim, flesh, glass, jersey, knit, leather, lit, metal, paper, rib, rubbery, shirting, skinned, strands, suf, vinyl } from '../model/body';
import { fold, tape } from '../model/cloth';
import { hand } from '../model/hand';
import { ears, neck, skull } from '../model/head';
import { sneaker } from '../model/shoe';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cap, cyl, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { aim, curl, disc, domed, plaque, pocket, roll, skinZ } from './parts';

export const altush: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, tone = flesh(c.skin), skin = skinned(tone), wool = knit('#8a93a3'), cuff = rib('#707a8b');
  const jeans = denim('#2c4478'), hair = strands(c.hair, 0.48), pack = jersey('#178a6d'), dark = leather('#0d5a47', 0.55), suede = leather('#8a5f3c', 0.85), oxford = shirting('#dfe9f6');

  const rings = [
    { y: 0.83, rx: 0.192, zf: 0.146, zb: 0.138, p: 2.5 }, { y: 0.875, rx: 0.214, zf: 0.16, zb: 0.15, p: 2.5 }, { y: 0.98, rx: 0.203, zf: 0.157, zb: 0.144, p: 2.5 }, { y: 1.1, rx: 0.205, zf: 0.157, zb: 0.143, p: 2.5 },
    { y: 1.22, rx: 0.208, zf: 0.151, zb: 0.143, p: 2.4 }, { y: 1.31, rx: 0.188, zf: 0.134, zb: 0.134, p: 2.3 }, { y: 1.365, rx: 0.145, zf: 0.106, zb: 0.115, p: 2.2 }, { y: 1.402, rx: 0.098, zf: 0.088, zb: 0.09 },
  ];
  const arm: Tube = [[0, 0.083], [-0.1, 0.086], [-0.21, 0.079], [-0.27, 0.077], [-0.34, 0.08], [-0.43, 0.0745], [-0.462, 0.072], [-0.49, 0.06]];
  const top = b.sew({ rings, look: wool, sleeves: wool, arm, end: 0.482, crumple: 0.55, fan: 0.8, yoke: 0.056 });
  b.belt(rings, 0.822, fold(0.056, 0.004, 0.03), cuff); b.trim(rings, 0.872);
  // Косы на груди: две пряди переплетаются.
  for (const x of [-0.052, 0.052]) for (const k of SIDES) s.add(tape(top, Array.from({ length: 13 }, (_, i): P3 => { const y = 0.905 + i * 0.037, q = x + k * 0.0135 * Math.sin(i * 1.15); return [q, y, skinZ(top, q, y)]; }), 0.021, 0.0095, { steps: 13, across: 2, ends: false, shape: (q) => 1 - 0.5 * q * q }), wool, { bone: 'chest', placed: true, weigh: b.weighTop });
  // Ворот: вязаная стойка, резинка в два слоя.
  s.add(tube(Array.from({ length: 12 }, (_, i): P3 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.094, 1.4 - Math.max(0, Math.sin(a)) * 0.012, -Math.sin(a) * 0.088]; }), 0.0165, { seg: 7, steps: 26, closed: true, flat: 1.25 }), cuff, { bone: 'chest', placed: true, turn: true });
  b.slacks({ rings: [{ y: 0.735, rx: 0.155, zf: 0.108, zb: 0.118, p: 2.4 }, { y: 0.79, rx: 0.184, zf: 0.13, zb: 0.134, p: 2.5 }, { y: 0.85, rx: 0.182, zf: 0.132, zb: 0.128, p: 2.5 }], look: jeans, leg: LEG, end: 0.68, crumple: 0.8, fan: 1 });

  // Значок «AGI скоро»: болтается на булавке. Срок зачёркнут и переписан.
  const pin = atlas.add(256, 256, (g, w, h) => {
    const q = g.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, w * 0.6); q.addColorStop(0, '#17c79b'); q.addColorStop(1, '#0a7258'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#eafff6'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h / 2, 112, 0, 7); g.stroke();
    label(g, 'AGI', w / 2, h * 0.37, 78, '#ffffff', 140); label(g, 'ЗАВТРА', w / 2, h * 0.575, 32, '#9fe8d2', 140); g.strokeStyle = '#ff5a4d'; g.lineWidth = 7; g.beginPath(); g.moveTo(62, h * 0.6); g.lineTo(194, h * 0.555); g.stroke(); label(g, 'СКОРО', w / 2, h * 0.72, 38, '#ffe27a', 130);
  });
  s.bone('pin', 'chest', [-0.108, 0.13, skinZ(top, -0.108, 1.28) - 0.006]);
  disc(b, 'pin', [0, -0.055, -0.004], 0.053, 0.011, metal('#d6dee6', 0.2), 16);
  s.add(domed(0.051, 0.0068), vinyl('#ffffff', 0.14), { bone: 'pin', at: [0, -0.055, -0.0088], region: pin });
  s.add(tube([[-0.018, 0, 0], [0, 0.007, -0.004], [0.018, 0, 0]], 0.0022, { seg: 5, steps: 4 }), chrome, { bone: 'pin' });

  for (const side of SIDES) {
    // Замшевая заплатка на локте — академический шик.
    pocket(b, top, elbowAt(b, side), [0, 0, -1], 0.082, 0.112, suede, { bone: `shoulder${suf(side)}`, corner: 2.4, roll: side * 0.95, lift: 0.0045 });
    b.cuff(side, false, arm, 0.467, fold(0.046, 0.0045, 0.03), cuff); b.cuff(side, false, arm, 0.488, [[-0.016, 0.01], [-0.01, 0.004], [-0.01, -0.008], [-0.017, -0.009]], oxford);
    b.armband(side, 0.095, arm);
    hand(b, side, skin, { nail: skinned('#f8dcc8', 0.28) });
    b.cuff(side, true, LEG, 0.676, fold(0.02, 0.003, 0.05), { ...jeans, crumple: 0.6 }, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.062) });
    sneaker(b, side, { scale: 1.14, upper: jersey('#efeade'), sole: rubbery('#fbfaf5', 0.55), toe: rubbery('#fdfcf8', 0.4), trim: leather('#dfe5e6', 0.5), heel: leather(c.accent, 0.45), lace: { color: c.accent, rough: 0.8 } });
    pocket(b, b.pants, [side * 0.112, 0.765, 0.26], [-side * 0.25, 0, -1], 0.135, 0.128, jeans, { bone: 'hips', weigh: b.weighPants, shape: (x, y) => [x * (0.94 + y * 0.06), y < -0.6 ? y + 0.2 * Math.abs(x) - 0.05 : y] });
    // Лямки рюкзака с пряжкой и хвостиком.
    const x = side * 0.128, strap: P3[] = [[side * 0.115, 1.3, 0.15], [side * 0.125, 1.392, 0.05], [side * 0.126, 1.385, -0.04], [x, 1.32, skinZ(top, x, 1.32)], [side * 0.136, 1.2, skinZ(top, side * 0.136, 1.2)], [side * 0.165, 1.1, skinZ(top, side * 0.165, 1.1)], [side * 0.205, 1.045, 0.0], [side * 0.15, 1.02, skinZ(top, side * 0.15, 1.02, true)], [side * 0.09, 1.015, skinZ(top, side * 0.09, 1.015, true)]];
    s.add(tape(top, strap, (t) => (t < 0.6 ? 0.042 : 0.028), 0.0085, { steps: 16, across: 2, shape: (q) => 1 - 0.3 * q * q }), pack, { bone: 'chest', placed: true, weigh: b.weighTop, seam: (u, _v, w) => Math.min(u, 1 - u) * w });
    s.add(gBox(0.036, 0.026, 0.009, 0), vinyl('#15171d', 0.35), { bone: 'chest', at: [side * 0.144, 0.0, skinZ(top, side * 0.144, 1.15) - 0.011], rot: [0.05, side * 0.42, side * 0.2] });
  }

  // Рюкзак: два отделения на молнии, тревожная кнопка под стеклянным колпаком, свёрнутая дорожная карта.
  s.bone('pack', 'chest', [0, 0.16, 0.13]);
  const at: P3 = [0, 0, 0.045];
  s.add(loft([{ y: -0.292, rx: 0.13, zf: 0.05, zb: 0.075, p: 3.2 }, { y: -0.272, rx: 0.15, zf: 0.055, zb: 0.094, p: 3.2 }, { y: -0.1, rx: 0.152, zf: 0.055, zb: 0.1, p: 3 }, { y: 0.0, rx: 0.14, zf: 0.05, zb: 0.092, p: 2.7 }, { y: 0.045, rx: 0.098, zf: 0.035, zb: 0.06, p: 2.4 }], { seg: 18, sub: 1, top: 0.014, bottom: 0.012 }), { ...pack, crumple: 0.6 }, { bone: 'pack', at });
  s.add(loft([{ y: -0.274, rx: 0.1, zf: 0.01, zb: 0.02, p: 4 }, { y: -0.262, rx: 0.122, zf: 0.01, zb: 0.036, p: 4 }, { y: -0.17, rx: 0.124, zf: 0.01, zb: 0.04, p: 4 }, { y: -0.146, rx: 0.106, zf: 0.01, zb: 0.022, p: 4 }], { seg: 14, sub: 1, top: 0, bottom: 0 }), dark, { bone: 'pack', at: [0, 0, 0.125], seam: (_u, v, _w, h) => Math.abs(v - 0.9) * h });
  for (const [y, w, z] of [[-0.131, 0.236, 0.141]] as const) s.add(gBox(w, 0.0065, 0.006, 0, 1), chrome, { bone: 'pack', at: [0, y, z] });
  s.add(gBox(0.009, 0.03, 0.004, 0, 1), metal('#ffcf4a', 0.3), { bone: 'pack', at: [0.09, -0.148, 0.1435], rot: [0.1, 0, 0.15] });
  const warn = atlas.add(380, 220, (g, w, h) => {
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a2b';
    for (let i = -2; i < 14; i++) for (const y of [0, h - 30]) { g.beginPath(); g.moveTo(i * 36, y + 30); g.lineTo(i * 36 + 18, y); g.lineTo(i * 36 + 36, y); g.lineTo(i * 36 + 18, y + 30); g.fill(); }
    label(g, 'СТОП AGI', w / 2, h * 0.4, 70, '#e0202e', w - 24); label(g, 'НЕ ТРОГАТЬ', w / 2, h * 0.68, 46, '#1b1a2b', w - 40);
  });
  plaque(b, 'pack', [0, -0.21, 0.167], 0.19, 0.095, warn, vinyl('#caa21f', 0.5), { face: 1, print: vinyl('#ffffff', 0.4) });
  for (const x of SIDES) for (const y of SIDES) s.add(ball(5), chrome, { bone: 'pack', at: [x * 0.088, -0.21 + y * 0.04, 0.17], scale: [0.0045, 0.0045, 0.0025] });
  s.add(cyl(1, 1.1, 1, 14), metal('#dfe5ec', 0.3), { bone: 'pack', at: [0, -0.052, 0.146], rot: [Math.PI / 2, 0, 0], scale: [0.058, 0.018, 0.058] });
  s.add(cyl(1, 1, 1, 14), lit('#ff2436', 0.55), { bone: 'pack', at: [0, -0.052, 0.163], rot: [Math.PI / 2, 0, 0], scale: [0.036, 0.022, 0.036] }); s.add(cap(14, 1.2), lit('#ff2436', 0.55), { bone: 'pack', at: [0, -0.052, 0.172], rot: [Math.PI / 2, 0, 0], scale: [0.036, 0.013, 0.036] });
  s.glass(cap(16, Math.PI / 2), glass('#dff6ff', 0.1), { bone: 'pack', at: [0, -0.052, 0.155], rot: [Math.PI / 2, 0, 0], scale: [0.053, 0.05, 0.053] }); s.add(ringGeo(0.053, 0.004, 14, 3), chrome, { bone: 'pack', at: [0, -0.052, 0.156] });
  s.add(tube([[-0.035, 0.05, 0.045], [-0.032, 0.092, 0.045], [0.032, 0.092, 0.045], [0.035, 0.05, 0.045]], 0.009, { seg: 6, steps: 8, caps: false }), dark, { bone: 'pack' });
  // Дорожная карта: рулон, на котором всегда «через две недели».
  const plan = atlas.add(300, 150, (g, w, h) => { g.fillStyle = '#f7f2e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fb7e8'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } label(g, 'ПЛАН: +2 НЕДЕЛИ', w / 2, h * 0.3, 30, '#1b3a6b', w - 20); label(g, 'ПЛАН: +2 НЕДЕЛИ', w / 2, h * 0.72, 30, '#e0202e', w - 20); });
  s.add(cyl(1, 1, 1, 14, true), paper('#ffffff'), { bone: 'pack', at: [0.165, -0.13, 0.09], rot: [0.08, 0, -0.1], scale: [0.026, 0.27, 0.026], region: plan }); s.add(ringGeo(0.02, 0.0055, 14, 4), paper('#e9e1cd'), { bone: 'pack', at: [0.1785, 0.0035, 0.1], rot: [Math.PI / 2 + 0.08, 0.1, 0] }); s.add(ringGeo(0.027, 0.003, 14, 4), rubbery('#e23b3b'), { bone: 'pack', at: [0.166, -0.12, 0.091], rot: [Math.PI / 2 + 0.08, 0.1, 0] });
  s.add(loft([{ y: -0.27, rx: 0.034, zf: 0.034 }, { y: -0.2, rx: 0.038, zf: 0.038 }, { y: -0.185, rx: 0.036, zf: 0.036 }], { seg: 12, sub: 1, top: false, bottom: 0.006 }), dark, { bone: 'pack', at: [0.16, 0, 0.082] });
  // Распустившаяся нитка: тянется с позапрошлого релиза.
  s.bone('thread', 'spine', [0.13, -0.145, skinZ(top, 0.13, 0.85) - 0.004]);
  s.add(tube([[0, 0.01, 0.006], [0.004, -0.03, -0.004], [-0.012, -0.055, 0.004], [0.01, -0.085, -0.002], [-0.004, -0.115, 0.004]], 0.0026, { seg: 3, steps: 9 }), vinyl('#8a93a3', 0.95), { bone: 'thread' });

  // Голова-яйцо: широкий лоб, маленький подбородок.
  const shape = new HeadShape([
    { y: -0.057, rx: 0.075, zf: 0.1, zb: 0.03, p: 2.2 }, { y: -0.032, rx: 0.123, zf: 0.148, zb: 0.075, p: 2.3 }, { y: 0.03, rx: 0.17, zf: 0.179, zb: 0.135, p: 2.35 }, { y: 0.1, rx: 0.192, zf: 0.187, zb: 0.175, p: 2.4 },
    { y: 0.18, rx: 0.2, zf: 0.186, zb: 0.195, p: 2.4 }, { y: 0.26, rx: 0.194, zf: 0.178, zb: 0.192, p: 2.3 }, { y: 0.33, rx: 0.155, zf: 0.143, zb: 0.155, p: 2.2 }, { y: 0.37, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]), eye = { x: 0.087, y: 0.158, r: 0.078, sink: 0.044, sx: 1, sy: 1.1, sz: 0.95 }, spots = [[0.05, 0.062], [0.066, 0.052], [0.085, 0.06], [0.1, 0.05], [0.074, 0.042], [0.118, 0.066], [0.036, 0.05]] as const, dot = new THREE.Color('#b06a45');
  const face = skull(b, { shape, eye, skin: tone, blush: '#ff6f61', mouthY: 0.012, brow: 0.8, chin: 0.9, nose: { y: 0.062, w: 0.021, h: 0.023, d: 0.032 }, paint: (p, out) => { if (p.z < -0.1) for (const [x, y] of spots) out.lerp(dot, 0.32 * Math.exp(-(((Math.abs(p.x) - x) / 0.005) ** 2) - ((p.y - y) / 0.005) ** 2)); } });
  neck(b, skin, 0.066, face);
  ears(b, 0.193, 0.092, 0.024, skin, 1.18);

  // Шапка кудрей: тёмная подложка и три охапки пружинок, каждая на своей косточке.
  s.add(loft([{ y: 0.045, rx: 0.165, zf: -0.03, zb: 0.1, z: 0.03, p: 2.4 }, { y: 0.12, rx: 0.2, zf: 0.0, zb: 0.203, z: 0.01, p: 2.4 }, { y: 0.22, rx: 0.21, zf: 0.09, zb: 0.21, p: 2.3 }, { y: 0.3, rx: 0.193, zf: 0.166, zb: 0.196, p: 2.2 }, { y: 0.36, rx: 0.125, zf: 0.12, zb: 0.125 }], { seg: 12, sub: 1, top: 0.03 }), { ...hair, color: '#4f341f' }, { bone: 'head' });
  const tuft = (name: string, from: P3, tip: P3, list: readonly (readonly [number, number, number, number])[]) => {
    s.bone(name, 'head', from);
    list.forEach(([x, y, z, r], i) => s.add(roll(i % 2 ? 1 : -1), i % 3 ? hair : { ...hair, color: '#8a6440' }, { bone: name, at: [x - from[0], y - from[1], z - from[2]], scale: [r, r * 0.94, r], rot: aim(x, y - 0.17, z, i) }));
    return { bone: name, tip, stiffness: 210, damping: 7, limit: 0.35 };
  };
  const back = tuft('hairB', [0, 0.2, 0.08], [0, 0.05, 0.16], [[-0.12, 0.215, 0.135, 0.078], [0, 0.2, 0.175, 0.082], [0.12, 0.215, 0.135, 0.078], [-0.09, 0.11, 0.155, 0.07], [0.09, 0.11, 0.155, 0.07], [0, 0.085, 0.168, 0.066], [-0.062, 0.305, 0.125, 0.076], [0.066, 0.3, 0.125, 0.078]]);
  const crown = tuft('hairT', [0, 0.3, 0], [0, 0.15, 0], [[-0.09, 0.352, -0.055, 0.068], [0.012, 0.382, -0.05, 0.073], [0.105, 0.348, -0.05, 0.067], [-0.065, 0.375, 0.05, 0.076], [0.07, 0.375, 0.05, 0.075], [-0.04, 0.327, -0.135, 0.055], [0.05, 0.325, -0.138, 0.056], [-0.12, 0.297, -0.112, 0.05], [0.125, 0.295, -0.108, 0.05]]);
  const left = tuft('hairL', [-0.16, 0.25, 0.02], [-0.09, 0.05, 0], [[-0.175, 0.285, 0.015, 0.066], [-0.197, 0.21, 0.045, 0.056], [-0.196, 0.215, -0.045, 0.046]]), right = tuft('hairR', [0.16, 0.25, 0.02], [0.09, 0.05, 0], [[0.175, 0.285, 0.015, 0.066], [0.197, 0.21, 0.045, 0.056], [0.196, 0.215, -0.045, 0.046]]);
  // Две выбившиеся пружинки.
  const coil = (name: string, from: P3, dir: P3, n: number) => { s.bone(name, 'head', from); s.add(curl([0, 0, 0], dir, 0.045 * n, 0.024, 0.0095, n, 0, n * 5, 4), hair, { bone: name }); return { bone: name, tip: [dir[0] * 0.1, 0.1, 0] as P3, stiffness: 150, damping: 3.5, limit: 1.1 }; };
  const c1 = coil('coil1', [0.03, 0.41, 0], [0.35, 1, 0], 3), c2 = coil('coil2', [-0.08, 0.39, 0.03], [-0.6, 1, 0], 2);
  // Карандаш за ухом: им переносят сроки.
  s.add(cyl(1, 1, 1, 6), vinyl('#ffb52e', 0.4), { bone: 'head', at: [0.219, 0.142, 0.0], rot: [Math.PI / 2 - 0.12, 0, 0.1], scale: [0.0068, 0.15, 0.0068] }); s.add(cyl(0.12, 1, 1, 6), vinyl('#e9c9a0', 0.7), { bone: 'head', at: [0.2125, 0.152, -0.085], rot: [-Math.PI / 2 - 0.12, 0, 0.1], scale: [0.0066, 0.02, 0.0066] }); s.add(cyl(1, 1, 1, 8), vinyl('#ff7f92', 0.8), { bone: 'head', at: [0.2255, 0.1325, 0.079], rot: [Math.PI / 2 - 0.12, 0, 0.1], scale: [0.007, 0.012, 0.007] });
  return {
    body: b, hoseZ: -0.16, gripScale: GRIP,
    jiggles: [back, crown, left, right, c1, c2, { bone: 'pin', tip: [0, -0.1, 0], stiffness: 170, damping: 4, limit: 0.8 }, { bone: 'pack', tip: [0, -0.25, 0.05], stiffness: 260, damping: 11, limit: 0.2 }, { bone: 'thread', tip: [0, -0.1, 0], stiffness: 70, damping: 2.5, limit: 1.2 }],
    face: {
      shape, eye, iris: '#3f9c86', irisSize: 0.48, lid: '#eec39f', lash: '#6a4a32',
      brow: { w: 0.1, h: 0.0135, gap: 0.016, color: '#6a4628', style: 'arch' },
      mouth: { y: 0.008, w: 0.11, h: 0.062, lip: '#cf7f6c', lipSize: 0.007 },
      moods: { idle: { up: 0.02, low: 0, browY: 0.45, browTilt: -0.18, smile: 0.5, open: 0.1, teeth: 0.9, w: 0.85, dart: 1.3 }, smug: { up: 0.3, low: 0.2 }, angry: { up: 0.22, low: 0.22 } },
    },
  };
};
const LEG: Tube = [[0, 0.097], [-0.08, 0.106], [-0.16, 0.104], [-0.27, 0.095], [-0.36, 0.091], [-0.48, 0.087], [-0.6, 0.088], [-0.685, 0.1, 0.008]];
/** Точка позади локтя в позе манекена. */
function elbowAt(b: Body, side: number): P3 { const v = new THREE.Vector3(side * b.f.shoulderX, b.f.elbowY, 0.1).applyMatrix4(b.s.toBind(`shoulder${side < 0 ? 'L' : 'R'}`)); return [v.x, v.y, v.z]; }
