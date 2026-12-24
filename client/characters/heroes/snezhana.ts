/** Снежана из эйчар: рыжая башня-улитка с карандашом, фиолетовый костюм в полоску, острые очки, хищная улыбка, планшетка с приговорами и печать «УВОЛЕН». */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, flesh, glass, gold, jersey, leather, paper, shirting, skinned, strands, suf, suiting, teamLook, vinyl } from '../model/body';
import { fold, panel, patchOn, settle, tape } from '../model/cloth';
import type { Field } from '../model/field';
import { Profile, blob, bone, join } from '../model/field';
import { hand } from '../model/hand';
import { ears, neck, skull } from '../model/head';
import { smooth } from '../model/sculpt';
import type { SkinFn, Weigh } from '../model/sculpt';
import { footSolid } from '../model/shoe';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, bead, cyl, evert, grid, loft, plate, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { button, edging, lock, plaque, skinZ, warp } from './parts';

export const snezhana: MakePlan = (hero) => {
  const b = new Body(hero, { shoulderX: 0.265 }), { s, atlas } = b, c = b.def.colors, tone = flesh(c.skin), skin = skinned(tone, 0.42), violet = suiting(c.main), satin = jersey('#4a1bb0'), deep = suiting('#5626c4');
  const hair = strands('#d8481c', 0.34), copper = strands('#f0702c', 0.34), yellow = vinyl(c.accent, 0.22), shirt = shirting('#f6f1fb'), nails = vinyl('#ff2349', 0.1);

  const back = atlas.add(400, 220, (g, w, h) => {
    g.fillStyle = c.main; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.06);
    // Вышивка гладью: буквы набраны штрихами.
    g.strokeStyle = c.accent; g.lineWidth = 7; g.setLineDash([13, 6]); g.strokeRect(-172, -84, 344, 168); g.setLineDash([]); label(g, 'МЫ ЖЕ', 0, -34, 68, c.accent, 300); label(g, 'СЕМЬЯ', 0, 36, 80, c.accent, 310);
    g.globalAlpha = 0.28; g.strokeStyle = '#7a4a00'; g.lineWidth = 1.6; for (let x = -170; x < 170; x += 5) { g.beginPath(); g.moveTo(x, -74); g.lineTo(x + 26, 74); g.stroke(); } g.restore();
  });
  const rings = [
    { y: 0.76, rx: 0.254, zf: 0.198, zb: 0.196, p: 2.3 }, { y: 0.84, rx: 0.227, zf: 0.168, zb: 0.168, p: 2.4 }, { y: 0.93, rx: 0.18, zf: 0.13, zb: 0.127, p: 2.3 }, { y: 1.01, rx: 0.171, zf: 0.13, zb: 0.122, p: 2.3 }, { y: 1.12, rx: 0.194, zf: 0.154, zb: 0.134, p: 2.4 },
    { y: 1.21, rx: 0.205, zf: 0.159, zb: 0.142, p: 2.4 }, { y: 1.3, rx: 0.194, zf: 0.137, zb: 0.138, p: 2.4 }, { y: 1.365, rx: 0.146, zf: 0.106, zb: 0.115, p: 2.2 }, { y: 1.4, rx: 0.086, zf: 0.08, zb: 0.085 },
  ];
  const weigh = b.weighTop;
  const arm: Tube = [[0, 0.092], [-0.04, 0.095], [-0.1, 0.083], [-0.21, 0.074], [-0.27, 0.072], [-0.34, 0.075], [-0.43, 0.07], [-0.47, 0.077], [-0.49, 0.079]];
  const top = b.sew({ rings, look: violet, sleeves: violet, arm, end: 0.474, crumple: 0.3, fan: 0.75, yoke: 0.06, weigh, mod: (a, y) => 1 + 0.03 * Math.sin(a * 8) * smooth(0.87, 0.78, y), print: { back: { r: back, x: 0, y: 1.19, w: 0.25, h: 0.1375 } } });
  b.belt(rings, 0.758, fold(0.02, 0.0035, 0.03), violet, { weigh, seg: 44 }); b.trim(rings, 0.782, weigh, 44);
  // Подкладка: на корточках пола жакета отходит от бедра, и под ней должна быть ткань, а не пустота.
  const lining = evert(panel(new Profile(rings.map((r) => ({ ...r, rx: r.rx - 0.006, zf: r.zf - 0.006, zb: r.zb - 0.006 }))), [0.765, 0.8, 0.84, 0.88, 0.92], { seg: 24, mod: (a, y) => 1 + 0.03 * Math.sin(a * 8) * smooth(0.87, 0.78, y) }), true);
  s.add(lining, satin, { bone: 'hips', placed: true, keep: true, weigh });
  // У выдавленной детали одна и та же точка контура встречается десяток раз.
  const depth = new Map<number, number>(), z = (x: number, y: number) => { const key = Math.round(x * 2e4) * 1e5 + Math.round(y * 2e4); let d = depth.get(key); if (d === undefined) depth.set(key, (d = skinZ(top, x, y + 1.15))); return d; };
  const lay = (pts: readonly (readonly [number, number])[], lift: number, t = 0.006) => warp(plate(pts, t, 0.0018, 1), (v) => { v.z += z(v.x, v.y) - lift; });
  // Рубашка в вырезе, лацканы, воротник, брошь.
  s.add(patchOn(top, [0, 1.285, -0.24], [0, 0, 1], 0.17, 0.22, 0.004, { nx: 6, ny: 5, corner: 12, shape: (x, y) => [x * (0.06 + 0.47 * (y + 1)), y] }), shirt, { bone: 'chest', placed: true, weigh: b.weighTop });
  for (const k of SIDES) {
    const q = (x: number, y: number): [number, number] => [k * x, y], order = (p: [number, number][]) => (k > 0 ? p : p.reverse());
    s.add(lay(order([q(0.004, 0.012), q(0.03, 0.045), q(0.06, 0.09), q(0.09, 0.098), q(0.115, 0.106), q(0.1, 0.143), q(0.122, 0.154), q(0.112, 0.18), q(0.096, 0.206), q(0.066, 0.212), q(0.056, 0.16), q(0.044, 0.11), q(0.022, 0.055)]), 0.0115), satin, { bone: 'chest' });
    s.add(tape(top, [[k * 0.012, 1.352, z(0.012, 0.19)], [k * 0.05, 1.378, z(0.05, 0.215)], [k * 0.088, 1.402, -0.02], [k * 0.062, 1.405, 0.066], [0, 1.4, 0.088]], 0.034, 0.012, { steps: 9, across: 2 }), shirt, { bone: 'chest', placed: true });
    // Клапаны карманов.
    s.add(patchOn(top, [k * 0.125, 0.855, -0.27], [k * -0.45, 0, 1], 0.095, 0.038, 0.0065, { nx: 4, ny: 2, corner: 6, roll: k * 0.08 }), deep, { bone: 'hips', placed: true, weigh, seam: edging });
  }
  s.add(ball(11), vinyl('#ff2f3f', 0.06), { bone: 'chest', at: [0, 0.182, z(0, 0.182) - 0.013], scale: [0.0165, 0.0195, 0.01] });
  s.add(ringGeo(0.0195, 0.0034, 18, 5), gold, { bone: 'chest', at: [0, 0.182, z(0, 0.182) - 0.01], scale: [1, 1.15, 1] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.add(bead(0), gold, { bone: 'chest', at: [Math.cos(a) * 0.0235, 0.182 + Math.sin(a) * 0.0265, z(0, 0.182) - 0.01], scale: 0.0038 }); }
  for (const y of [-0.012, -0.085, -0.155]) { const up = y > -0.05; button(b, { bone: up ? 'chest' : 'spine', at: [0, up ? y : y + 0.17, z(0, y) - 0.005] }, 0.0145, gold, vinyl('#6b3b00')); }
  // Лакированный ремень с пряжкой.
  b.belt(rings, 0.975, [[-0.003, 0.014], [0.004, 0.012], [0.0055, 0.008], [0.0055, -0.008], [0.004, -0.012], [-0.003, -0.014]], leather(c.accent, 0.18), { weigh, seg: 22 }); s.add(gBox(0.044, 0.036, 0.007, 0), gold, { bone: 'spine', at: [0, -0.005, z(0, -0.175) - 0.009] }); s.add(gBox(0.026, 0.019, 0.0085, 0), leather('#4a1bb0', 0.3), { bone: 'spine', at: [0, -0.005, z(0, -0.175) - 0.009] });
  const badge = atlas.add(180, 120, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = c.accent; g.fillRect(0, 0, w, 30); label(g, 'ДОБРЫЕ РУКИ', w / 2, 16, 17, c.main, 160); label(g, 'HR', w / 2, 66, 58, c.main, 130); label(g, 'вам перезвонят', w / 2, 106, 16, '#8a8494', 160); });
  plaque(b, 'chest', [0.128, 0.052, z(0.128, 0.052) - 0.005], 0.062, 0.041, badge, gold, { rot: [0.12, 0.38, 0], t: 0.0035, print: vinyl('#ffffff', 0.18) });
  // Платочек с отпечатком помады.
  for (const [x, r, l] of [[-0.142, 0.35, 0.026], [-0.125, 0.02, 0.032], [-0.107, -0.35, 0.027]]) s.add(lock([[x, 0.05, z(x, 0.06) - 0.002], [x, 0.076, z(x, 0.076) - 0.006], [x - r * 0.03, 0.076 + l, z(x, 0.09) - 0.004]], 0.013, { steps: 3, flat: 0.35, root: 1 }), jersey(c.accent), { bone: 'chest' });
  s.add(tape(top, [[-0.155, 1.205, z(-0.155, 0.055)], [-0.095, 1.212, z(-0.095, 0.062)]], 0.012, 0.004, { steps: 3, across: 1 }), deep, { bone: 'chest', placed: true, weigh: b.weighTop });

  b.slacks({ rings: [{ y: 0.725, rx: 0.155, zf: 0.11, zb: 0.125, p: 2.4 }, { y: 0.79, rx: 0.184, zf: 0.132, zb: 0.14, p: 2.4 }, { y: 0.9, rx: 0.165, zf: 0.12, zb: 0.12, p: 2.4 }], look: deep, leg: LEG, end: 0.664, crumple: 0.25, fan: 0.8, tuck: 0.755 });
  for (const side of SIDES) {
    const k = suf(side);
    b.cuff(side, false, arm, 0.474, fold(0.03, 0.0035, 0.03), violet, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.058) }); b.cuff(side, false, arm, 0.492, [[-0.02, 0.01], [-0.0145, 0.004], [-0.0145, -0.008], [-0.021, -0.009]], shirt);
    for (const y of [-0.222, -0.204]) s.add(cyl(1, 1, 1, 9), gold, { bone: `elbow${k}`, at: [side * 0.046, y + 0.01, 0.066], rot: [Math.PI / 2 - 0.2, 0, side * 0.6], scale: [0.007, 0.005, 0.007] });
    b.armband(side, 0.108, arm);
    hand(b, side, skin, { scale: GRIP * 0.95, fat: 0.94, nail: nails });
    b.cuff(side, true, LEG, 0.66, fold(0.02, 0.003, 0.06), deep, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.07) });
    pump(b, side);
  }

  // Планшетка со списком на увольнение: висит сзади на бедре, приговор читает тот, кто бежит следом.
  const list = atlas.add(300, 410, (g, w, h) => {
    g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfd8ea'; g.lineWidth = 2; for (let y = 78; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } label(g, 'УВОЛИТЬ', w / 2, 44, 54, '#1b1a2b', w - 26);
    ['ВАЛЕРУ', 'ПАЛЫЧА', 'ВСЕХ', 'СЕБЯ'].forEach((t, i) => { const y = 112 + i * 58; g.strokeStyle = '#1b1a2b'; g.lineWidth = 5; g.strokeRect(24, y - 18, 36, 36); label(g, t, 176, y + 2, 40, i > 2 ? '#a9a4b5' : '#3a3d4d', 200); if (i < 3) { g.strokeStyle = '#ff2f55'; g.lineWidth = 10; g.beginPath(); g.moveTo(26, y - 4); g.lineTo(42, y + 14); g.lineTo(74, y - 32); g.stroke(); } });
    g.save(); g.translate(w * 0.62, 356); g.rotate(-0.14); g.strokeStyle = '#ff2f55'; g.lineWidth = 7; g.strokeRect(-100, -30, 200, 60); label(g, 'ПО ЛЮБВИ', 0, 2, 38, '#ff2f55', 184); g.restore();
  });
  s.bone('board', 'hipL', [-0.012, -0.05, 0.13]);
  s.add(gBox(0.17, 0.24, 0.007, 0), { color: '#9c6a3e', rough: 0.6, kind: 'paper' }, { bone: 'board', at: [0, -0.115, 0.002] });
  for (const [r, d] of [[0.03, 0.0072], [-0.035, 0.0062]]) s.add(gBox(0.15, 0.2, 0.001, 0), paper('#f1ecdf'), { bone: 'board', at: [0, -0.125, d], rot: [0, 0, r] });
  plaque(b, 'board', [0, -0.125, 0.0085], 0.15, 0.205, list, paper('#fffdf4'), { face: 1, t: 0.001 });
  s.add(gBox(0.078, 0.022, 0.012, 0), chrome, { bone: 'board', at: [0, -0.007, 0.0105] }); s.add(tube([[-0.024, 0, 0.012], [-0.02, 0.022, 0.016], [0.02, 0.022, 0.016], [0.024, 0, 0.012]], 0.0035, { seg: 5, steps: 6, caps: false }), chrome, { bone: 'board' });
  // Печать «УВОЛЕН» на цепочке у пояса.
  s.bone('stamp', 'hips', [0.198, 0.06, -0.075]);
  s.add(tube([[0, 0.03, -0.004], [0.012, 0.0, 0.004], [0.006, -0.03, 0]], 0.0028, { seg: 4, steps: 5, caps: false }), gold, { bone: 'stamp' });
  s.add(loft([{ y: -0.1, rx: 0.0165, zf: 0.0165 }, { y: -0.07, rx: 0.0105, zf: 0.0105 }, { y: -0.045, rx: 0.0165, zf: 0.0165 }, { y: -0.034, rx: 0.011, zf: 0.011 }], { seg: 9, sub: 1, top: 0.004 }), { color: '#7a3a1c', rough: 0.25 }, { bone: 'stamp', at: [0.006, 0, 0] }); s.add(gBox(0.058, 0.014, 0.034, 0), { color: '#7a3a1c', rough: 0.25 }, { bone: 'stamp', at: [0.006, -0.107, 0] }); s.add(gBox(0.054, 0.006, 0.03, 0), vinyl('#ff2349', 0.35), { bone: 'stamp', at: [0.006, -0.116, 0] });

  // Лицо сердечком.
  const shape = new HeadShape([
    { y: -0.062, rx: 0.05, zf: 0.09, zb: 0.02, p: 2 }, { y: -0.037, rx: 0.103, zf: 0.14, zb: 0.07, p: 2.1 }, { y: 0.02, rx: 0.16, zf: 0.175, zb: 0.13, p: 2.25 }, { y: 0.09, rx: 0.189, zf: 0.184, zb: 0.17, p: 2.35 },
    { y: 0.17, rx: 0.197, zf: 0.183, zb: 0.19, p: 2.4 }, { y: 0.25, rx: 0.19, zf: 0.174, zb: 0.19, p: 2.3 }, { y: 0.32, rx: 0.15, zf: 0.138, zb: 0.152, p: 2.2 }, { y: 0.36, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]), eyeY = 0.152, eye = { x: 0.084, y: eyeY, r: 0.06, sink: 0.035, sx: 1.02, sy: 1.0 }, shadow = new THREE.Color('#a47be0');
  const face = skull(b, { shape, eye, skin: tone, blush: '#ff5d6c', mouthY: 0.018, brow: 0.7, cheeks: 1.25, chin: 0.8, look: { rough: 0.42 }, nose: { y: 0.074, w: 0.019, h: 0.024, d: 0.036, droop: -0.1, bridge: 0.6 }, paint: (p, out) => out.lerp(shadow, 0.4 * smooth(-0.1, -0.13, p.z) * Math.exp(-(((Math.abs(p.x) - 0.09) / 0.045) ** 2) - ((p.y - 0.215) / 0.022) ** 2)) });
  neck(b, skin, 0.057, face); ears(b, 0.19, 0.1, 0.03, skin, 0.85);
  s.add(ball(6), vinyl('#4a2015'), { bone: 'jaw', at: [-0.075, 0.0, shape.front(-0.075, 0.0)], scale: 0.0056 });

  // Причёска: волосы зачёсаны вверх, косая чёлка, башня-улитка с карандашом.
  s.add(loft([{ y: -0.005, rx: 0.12, zf: -0.03, zb: 0.06, z: 0.03, p: 2.3 }, { y: 0.07, rx: 0.19, zf: -0.01, zb: 0.183, z: 0.02, p: 2.4 }, { y: 0.17, rx: 0.207, zf: 0.04, zb: 0.207, z: 0.0, p: 2.4 }, { y: 0.26, rx: 0.204, zf: 0.155, zb: 0.204, p: 2.3 }, { y: 0.325, rx: 0.168, zf: 0.158, zb: 0.17, p: 2.2 }, { y: 0.365, rx: 0.1, zf: 0.1, zb: 0.105 }], { seg: 24, sub: 1, top: 0.015, bottom: 0, mod: (a) => 1 + 0.014 * Math.sin(a * 12) }), hair, { bone: 'head' });
  for (let i = 0; i < 11; i++) { const a = (-0.04 + i * 0.108) * Math.PI, x = Math.cos(a), q = Math.sin(a), t = 0.05 * Math.sin(i * 2.2); s.add(tube([[x * 0.155, 0.0 + (i % 2) * 0.014, 0.03 + q * 0.105], [(x + t) * 0.203, 0.09, 0.018 + q * 0.19], [(x + t * 2) * 0.212, 0.2, q * 0.212], [(x + t) * 0.17, 0.315, q * 0.172], [x * 0.07, 0.372, q * 0.075]], (u) => 0.03 * (0.12 + 0.95 * Math.sin(Math.PI * (0.05 + u * 0.87))), { seg: 5, steps: 6, flat: 0.45, caps: 'end' }), i % 3 ? hair : copper, { bone: 'head' }); }
  const sweep = (pts: readonly P3[], w: number, look = hair) => s.add(lock(pts, w, { steps: 6, flat: 0.5, root: 0.7, tip: 0.12, seg: 6 }), look, { bone: 'head' });
  const F = (x: number, y: number, d: number): P3 => [x, y, shape.raw(x, y) - d];
  sweep([F(-0.05, 0.32, 0.008), F(0.05, 0.297, 0.024), F(0.135, 0.245, 0.022), [0.196, 0.165, -0.06], [0.2, 0.11, -0.02]], 0.044); sweep([F(-0.04, 0.335, 0.004), F(0.07, 0.318, 0.017), F(0.15, 0.27, 0.012), [0.205, 0.2, -0.045]], 0.038, copper); sweep([F(-0.045, 0.31, 0.012), F(0.03, 0.272, 0.026), F(0.1, 0.225, 0.022), F(0.15, 0.185, 0.012)], 0.026);
  sweep([F(-0.03, 0.322, 0.006), F(-0.11, 0.285, 0.018), [-0.18, 0.215, -0.085], [-0.203, 0.13, -0.03]], 0.037); sweep([F(-0.03, 0.337, 0.002), F(-0.1, 0.312, 0.01), [-0.185, 0.25, -0.06], [-0.208, 0.18, 0.0]], 0.032, copper);
  for (const k of SIDES) {
    const n = `lock${suf(k)}`; s.bone(n, 'head', [k * 0.196, 0.15, -0.055]);
    s.add(tube([[0, 0.02, 0], [k * 0.013, -0.02, -0.013], [k * -0.004, -0.055, -0.004], [k * 0.015, -0.09, -0.014], [k * 0.002, -0.125, -0.002], [k * 0.014, -0.15, -0.012]], (t) => 0.0125 * (1.05 - t * 0.75), { seg: 5, steps: 9 }), k > 0 ? copper : hair, { bone: n });
    const e = `ring${suf(k)}`; s.bone(e, 'head', [k * 0.201, 0.06, 0.012]);
    s.add(ringGeo(0.029, 0.0042, 14, 3), gold, { bone: e, at: [0, -0.032, 0], rot: [0, 1.1, 0] }); s.add(ball(7), vinyl('#ff2f3f', 0.08), { bone: e, at: [0, -0.066, 0], scale: [0.0075, 0.0095, 0.0075] });
  }
  s.bone('bun', 'head', [0, 0.355, 0.015]);
  const turns = 3.1, spiral: P3[] = Array.from({ length: 27 }, (_, i) => { const t = i / 26, a = t * turns * Math.PI * 2 + 0.8, r = 0.073 * (1 - t) ** 0.72 + 0.008; return [Math.cos(a) * r, 0.018 + t * 0.155, Math.sin(a) * r]; });
  s.add(loft([{ y: 0, rx: 0.06, zf: 0.06 }, { y: 0.05, rx: 0.075, zf: 0.075 }, { y: 0.11, rx: 0.045, zf: 0.045 }, { y: 0.15, rx: 0.02, zf: 0.02 }], { seg: 10, sub: 1 }), hair, { bone: 'bun' });
  s.add(tube(spiral, (t) => 0.037 * (1 - t * 0.5), { seg: 7, steps: 36, caps: 'end' }), hair, { bone: 'bun' });
  s.add(tube(spiral.map(([x, y, q]): P3 => [x * 1.13, y + 0.012, q * 1.13]).slice(0, 24), (t) => 0.0135 * (1 - t * 0.5), { seg: 4, steps: 20, caps: 'end' }), copper, { bone: 'bun' });
  // Карандаш огрызенный: нервная работа.
  const tilt = 1.15, along = (d: number): P3 => [-Math.sin(tilt) * d, 0.062 + Math.cos(tilt) * d, 0.012 + d * 0.1];
  s.add(cyl(1, 1, 1, 6), vinyl('#ffb52e', 0.35), { bone: 'bun', at: along(0.004), rot: [0.1, 0, tilt], scale: [0.0085, 0.25, 0.0085] }); s.add(cyl(1, 0.1, 1, 6), vinyl('#ecc79b', 0.7), { bone: 'bun', at: along(-0.134), rot: [0.1, 0, tilt], scale: [0.0083, 0.028, 0.0083] }); s.add(cyl(0.4, 0.05, 1, 6), vinyl('#1b1a2b', 0.4), { bone: 'bun', at: along(-0.1455), rot: [0.1, 0, tilt], scale: [0.0083, 0.009, 0.0083] });
  s.add(cyl(1, 1, 1, 10), chrome, { bone: 'bun', at: along(0.134), rot: [0.1, 0, tilt], scale: [0.0092, 0.015, 0.0092] }); s.add(cyl(1, 1, 1, 9), vinyl('#ff7f92', 0.85), { bone: 'bun', at: along(0.148), rot: [0.1, 0, tilt], scale: [0.0088, 0.015, 0.0088] });

  // Очки «кошачий глаз» с острыми концами, стразами и цепочкой.
  for (const k of SIDES) {
    const outline = ([[-0.064, 0.02], [-0.05, 0.05], [0.02, 0.064], [0.116, 0.094], [0.084, 0.01], [0.04, -0.054], [-0.03, -0.052], [-0.06, -0.02]] as const).map(([x, y]): P3 => { const wx = 0.085 + x; return [k * wx, eyeY + y, shape.raw(Math.min(wx, 0.165), eyeY + y * 0.6) - 0.036]; });
    const curve = new THREE.CatmullRomCurve3(outline.map((p) => new THREE.Vector3(...p)), true), rim = Array.from({ length: 28 }, (_, i) => curve.getPointAt(i / 28)), mid = rim.reduce((q, p) => q.add(p), new THREE.Vector3()).divideScalar(28);
    s.add(tube(outline, (t) => 0.0076 + 0.0055 * Math.exp(-(((t - 0.4) / 0.08) ** 2)), { seg: 5, steps: 21, closed: true }), yellow, { bone: 'head' });
    const pos = new Float32Array(29 * 3 * 3), uv = new Float32Array(29 * 3 * 2); for (let j = 0; j < 3; j++) for (let i = 0; i <= 28; i++) { const p = rim[i % 28].clone().lerp(mid, 1 - (2 - j) / 2); p.z -= 0.008 * (1 - ((2 - j) / 2) ** 2); p.toArray(pos, (j * 29 + i) * 3); uv.set([i / 28, j / 2], (j * 29 + i) * 2); }
    const lens = grid(pos, uv, 29, 3, false); if (k > 0) { const ix = lens.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } lens.computeVertexNormals(); }
    s.glass(lens, glass('#fff0c0', 0.07), { bone: 'head' });
    s.add(tube([[k * 0.178, eyeY + 0.05, shape.raw(0.165, eyeY) - 0.03], [k * 0.208, eyeY + 0.024, -0.05], [k * 0.206, eyeY + 0.0, 0.015]], 0.006, { seg: 6, steps: 5, caps: false }), yellow, { bone: 'head' });
    for (let i = 0; i < 2; i++) { const p = curve.getPointAt(0.31 + i * 0.05); s.add(bead(0), { color: '#ffffff', rough: 0.05, metal: 0.6 }, { bone: 'head', at: [p.x, p.y, p.z - 0.0105], scale: 0.0036 }); }
  }
  s.add(tube([[-0.024, eyeY + 0.018, shape.raw(0, eyeY) - 0.037], [0, eyeY + 0.028, shape.raw(0, eyeY) - 0.042], [0.024, eyeY + 0.018, shape.raw(0, eyeY) - 0.037]], 0.007, { seg: 6, steps: 4, caps: false }), yellow, { bone: 'head' });

  return {
    body: b, hoseZ: -0.17, gripScale: GRIP * 0.95,
    jiggles: [
      { bone: 'bun', tip: [0, 0.16, 0], stiffness: 230, damping: 6, limit: 0.4 }, { bone: 'lockL', tip: [0, -0.13, 0], stiffness: 140, damping: 4.5, limit: 0.8 }, { bone: 'lockR', tip: [0, -0.13, 0], stiffness: 155, damping: 4.5, limit: 0.8 },
      { bone: 'ringL', tip: [0, -0.06, 0], stiffness: 130, damping: 3, limit: 1 }, { bone: 'ringR', tip: [0, -0.06, 0], stiffness: 145, damping: 3, limit: 1 }, { bone: 'board', tip: [0, -0.2, 0], stiffness: 200, damping: 6, limit: 0.3 }, { bone: 'stamp', tip: [0, -0.1, 0], stiffness: 130, damping: 3.5, limit: 0.7 },
    ],
    face: {
      shape, eye, iris: '#9acb2e', irisSize: 0.62, lid: '#b48ae8', lash: '#2a1220', lashes: true, crossLift: 0.004,
      brow: { w: 0.115, h: 0.0125, gap: 0.03, color: '#a83210', style: 'arch', lift: 0.02 },
      mouth: { y: 0.008, w: 0.155, h: 0.066, lip: '#d3143f', lipSize: 0.0115, sharp: true },
      moods: { idle: { up: 0.36, low: 0.26, tilt: 0.2, browTilt: 0.28, asym: 0.45, smile: 0.95, open: 0.42, teeth: 0.8, w: 1, dart: 0.6 }, smug: { open: 0.4, w: 1.15 }, laugh: { teeth: 0.5 } },
    },
  };
};
const LEG: Tube = [[0, 0.095], [-0.08, 0.103], [-0.16, 0.101], [-0.27, 0.09], [-0.36, 0.086], [-0.48, 0.089], [-0.6, 0.098], [-0.68, 0.107]];

/** Туфля-лодочка: острый мысок, вырез, каблук командного цвета, красная подошва. */
const LAST: Field = join(0.02, bone([0, 0.05, -0.02], [0, 0.034, -0.12], 0.047, 0.034), blob([0, 0.034, -0.142], [0.036, 0.026, 0.05]), bone([0, 0.075, 0.045], [0, 0.09, 0.03], 0.041, 0.043));
function pump(b: Body, side: -1 | 1): void {
  const { s } = b, name = `foot${suf(side)}`, rot: P3 = [0, -side * 0.12, 0], at: P3 = [side * 0.008, -0.1, 0], place = { bone: name, at, rot }, foot: Field = join(0.03, LAST, bone([0, 0.09, 0.02], [0, 0.28, 0.01], 0.04, 0.048));
  const pr = new Profile([{ y: 0.02, rx: 0.05, zf: 0.17, zb: 0.07, p: 2.1 }, { y: 0.05, rx: 0.056, zf: 0.15, zb: 0.076, p: 2.1 }, { y: 0.085, rx: 0.048, zf: 0.07, zb: 0.075, p: 2 }, { y: 0.11, rx: 0.045, zf: 0.03, zb: 0.072 }]);
  const ys = [0.02, 0.032, 0.044, 0.056, 0.068, 0.082, 0.1], cols = 22, pos = new Float32Array((cols + 1) * ys.length * 3), uv = new Float32Array((cols + 1) * ys.length * 2);
  ys.forEach((y, j) => { for (let i = 0; i <= cols; i++) { const a = ((i % cols) / cols) * Math.PI * 2 - Math.PI / 2, k = j * (cols + 1) + i, z = Math.sin(a), h = j === ys.length - 1 ? y - 0.032 * Math.max(0, z) : y - (j / 6) ** 2 * 0.014 * Math.max(0, z); pr.at(h); pos.set([Math.cos(a) * pr.rx, h, -z * (z >= 0 ? pr.zf : pr.zb)], k * 3); uv.set([i / cols, j / (ys.length - 1)], k * 2); } });
  s.add(settle(grid(pos, uv, cols + 1, ys.length, true), { field: foot, lift: (_u, v) => (v > 0.99 ? 0.0065 : 0.0045) }), leather('#ffd02e', 0.14), { ...place, seam: (_u, v, _w, h) => (1 - v) * h });
  // Чулок в вырезе.
  s.add(settle(loft([{ y: 0.045, rx: 0.044, zf: 0.075, zb: 0.06 }, { y: 0.065, rx: 0.044, zf: 0.066, zb: 0.058, z: 0.006 }, { y: 0.09, rx: 0.044, zf: 0.05, zb: 0.055, z: 0.01 }, { y: 0.115, rx: 0.044, zf: 0.04, zb: 0.052, z: 0.012 }, { y: 0.15, rx: 0.044, zf: 0.036, zb: 0.05, z: 0.012 }, { y: 0.19, rx: 0.045, zf: 0.04, zb: 0.046, z: 0.012 }, { y: 0.26, rx: 0.045, zf: 0.04, zb: 0.046, z: 0.012 }], { seg: 12, sub: 1, top: false, bottom: false }), { field: foot }), jersey('#3b1a5e'), { ...place, skin: b.ankleSkin(side) });
  const print = (y: number, k: number) => ({ y, rx: 0.052 * k, zf: 0.186 * k, zb: 0.03, p: 2.05 });
  s.add(loft([print(0, 0.92), print(0.004, 1), print(0.013, 1), print(0.017, 0.94)], { seg: 20, sub: 1, bottom: 0, top: 0 }), vinyl('#e01e3c', 0.2), place);
  s.add(loft([{ y: 0, rx: 0.021, zf: 0.02, zb: 0.021 }, { y: 0.03, rx: 0.024, zf: 0.022, zb: 0.026 }, { y: 0.058, rx: 0.036, zf: 0.034, zb: 0.034 }], { seg: 12, sub: 2, top: 0, bottom: 0 }), teamLook, { ...place, at: [side * 0.008 - side * 0.007, -0.1, 0.062] });
  footSolid(b, side, at, rot, 1, foot);
}
