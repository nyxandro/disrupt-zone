/** Вайбкодер Валера: розовый худи с пиццей в капюшоне, шапка с помпоном, светящиеся наушники, очки, бородка, энергетик и треники. */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, fleece, flesh, jersey, knit, leather, lit, metal, rib, rubbery, shell, skinned, strands, suf, teamLook, vinyl } from '../model/body';
import { fold, hem, patchOn, tape } from '../model/cloth';
import { Profile } from '../model/field';
import { hand } from '../model/hand';
import { neck, skull } from '../model/head';
import { smooth } from '../model/sculpt';
import { sneaker } from '../model/shoe';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cyl, loft, patch, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { edging, lock, plaque, skinZ, warp } from './parts';

export const valera: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, tone = flesh(c.skin), skin = skinned(tone), PINK = '#f2479a', pink = fleece(PINK), deep = rib('#c92c79'), lining = jersey('#ff9bcb');
  const joggers = jersey('#34364a'), black = vinyl('#17131f', 0.28), hair = strands(c.hair, 0.42);

  const vibe = atlas.add(400, 200, (g, w, h) => {
    g.fillStyle = PINK; g.fillRect(0, 0, w, h);
    for (const [dx, dy, col] of [[7, 7, '#7a1450'], [0, 0, c.accent]] as const) label(g, '</vibe>', w / 2 + dx, h * 0.42 + dy, 96, col, 370);
    label(g, 'работает — не дебажь', w / 2, h * 0.82, 26, '#ffe3f1', 330);
    g.fillStyle = PINK; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % w, (i * 53) % h, 3 + (i % 4) * 3, 1.5);
  });
  const works = atlas.add(420, 300, (g, w, h) => {
    g.fillStyle = PINK; g.fillRect(0, 0, w, h); label(g, 'РАБОТАЕТ?', w / 2, h * 0.24, 72, '#ffffff', 390); label(g, 'НЕ ТРОГАЙ', w / 2, h * 0.52, 72, c.accent, 390, '#7a1450');
    g.fillStyle = '#ffe3f1'; g.font = '700 24px monospace'; g.textAlign = 'center'; g.fillText('git push --force', w / 2, h * 0.78); g.fillText('// пятница, 18:59', w / 2, h * 0.9);
  });
  const rings = [
    { y: 0.835, rx: 0.2, zf: 0.155, zb: 0.148, p: 2.4 }, { y: 0.87, rx: 0.226, zf: 0.178, zb: 0.17, p: 2.4 }, { y: 0.96, rx: 0.229, zf: 0.183, zb: 0.171, p: 2.4 }, { y: 1.08, rx: 0.223, zf: 0.177, zb: 0.166, p: 2.4 },
    { y: 1.2, rx: 0.221, zf: 0.167, zb: 0.16, p: 2.4 }, { y: 1.3, rx: 0.2, zf: 0.148, zb: 0.148, p: 2.3 }, { y: 1.365, rx: 0.152, zf: 0.115, zb: 0.122, p: 2.2 }, { y: 1.402, rx: 0.1, zf: 0.09, zb: 0.09 },
  ];
  const arm: Tube = [[0, 0.09], [-0.1, 0.096], [-0.21, 0.089], [-0.27, 0.087], [-0.34, 0.093], [-0.41, 0.095], [-0.448, 0.088], [-0.475, 0.068], [-0.5, 0.06]];
  const top = b.sew({ rings, look: pink, sleeves: pink, arm, end: 0.475, crumple: 0.9, fan: 1, yoke: 0.064, print: { front: { r: vibe, x: 0, y: 1.205, w: 0.26, h: 0.13 }, back: { r: works, x: 0, y: 1.052, w: 0.29, h: 0.207 } } });
  b.belt(rings, 0.822, fold(0.05, 0.004, 0.03), deep); b.trim(rings, 0.874);
  b.slacks({ rings: [{ y: 0.725, rx: 0.155, zf: 0.108, zb: 0.12, p: 2.4 }, { y: 0.78, rx: 0.186, zf: 0.136, zb: 0.137, p: 2.5 }, { y: 0.85, rx: 0.184, zf: 0.134, zb: 0.13, p: 2.5 }], look: joggers, leg: LEG, end: 0.632, crumple: 1, fan: 1 });
  // Карман-кенгуру: скошенные края, из него торчит телефон с промптом.
  s.add(patchOn(top, [0, 0.965, -0.24], [0, 0, 1], 0.27, 0.125, 0.0085, { nx: 6, ny: 3, corner: 9, shape: (x, y) => [x * (1 - 0.3 * smooth(-0.3, 1, y)), y] }), pink, { bone: 'spine', placed: true, weigh: b.weighTop, seam: edging });
  const prompt = atlas.add(120, 200, (g, w, h) => { g.fillStyle = '#12101c'; g.fillRect(0, 0, w, h); const say = (t: string, y: number, col: string, right: boolean) => { g.fillStyle = col; g.beginPath(); g.roundRect(right ? 30 : 8, y, 82, 30, 9); g.fill(); g.fillStyle = '#fff'; g.font = '700 13px Arial'; g.textAlign = 'center'; g.fillText(t, (right ? 71 : 49), y + 20); }; say('почини', 14, '#ff4fa3', true); say('починил!', 52, '#3b3f55', false); say('НЕТ', 90, '#ff4fa3', true); say('ты прав!', 128, '#3b3f55', false); say('ААААА', 166, '#ff4fa3', true); });
  plaque(b, 'spine', [0.075, 0.058, skinZ(top, 0.075, 1.04) - 0.012], 0.05, 0.09, prompt, vinyl('#1b1a24', 0.2), { rot: [0.1, 0.12, -0.16], t: 0.007, print: { color: '#ffffff', rough: 0.12, glow: 0.45 } });

  // Капюшон: толстый валик вокруг шеи с подкладкой и мешком на спине.
  const roll: P3[] = [[0, 1.352, -0.146], [0.088, 1.383, -0.112], [0.15, 1.41, -0.01], [0.128, 1.408, 0.12], [0, 1.372, 0.185], [-0.128, 1.408, 0.12], [-0.15, 1.41, -0.01], [-0.088, 1.383, -0.112]];
  s.add(tube(roll, (t) => 0.026 + 0.034 * Math.max(0, -Math.cos(t * Math.PI * 2)) ** 1.1, { seg: 7, steps: 16, closed: true }), { ...pink, crumple: 0.8 }, { bone: 'chest', placed: true, turn: true });
  s.add(loft([{ y: 0.0, rx: 0.06, zf: 0.02, zb: 0.03, z: 0.15 }, { y: 0.03, rx: 0.115, zf: 0.05, zb: 0.055, z: 0.16, p: 2.3 }, { y: 0.12, rx: 0.145, zf: 0.06, zb: 0.074, z: 0.155, p: 2.3 }, { y: 0.21, rx: 0.13, zf: 0.05, zb: 0.055, z: 0.16, p: 2.3 }], { seg: 14, sub: 2, top: false, bottom: 0.01 }), { ...pink, crumple: 0.8 }, { bone: 'chest', at: [0, 0.02, 0], seam: (u, _v, w) => Math.abs(u - 0.75) * w });
  s.add(loft([{ y: 0.13, rx: 0.02, zf: 0.01, zb: 0.02, z: 0.16 }, { y: 0.165, rx: 0.1, zf: 0.035, zb: 0.04, z: 0.158 }, { y: 0.222, rx: 0.13, zf: 0.05, zb: 0.05, z: 0.158 }].map((r) => r), { seg: 14, sub: 1, top: 0, bottom: 0 }), lining, { bone: 'chest', at: [0, 0.014, 0] });
  // Кусок пиццы, припрятанный до релиза.
  s.bone('pizza', 'chest', [-0.035, 0.2, 0.175]);
  const slice = warp(new THREE.BoxGeometry(0.13, 0.15, 0.012, 4, 3, 1), (v) => { const t = (v.y + 0.075) / 0.15; v.x *= 0.12 + 0.88 * t; v.z += 0.006 * Math.sin(v.x * 40) * t; });
  s.add(slice, vinyl('#f5c04a', 0.42), { bone: 'pizza', at: [0, 0.055, 0], rot: [0.3, 0.25, 0.28] }); s.add(tube([[-0.066, 0, 0], [0, 0.008, 0], [0.066, 0, 0]], 0.0125, { seg: 6, steps: 5 }), { color: '#c98238', rough: 0.8, kind: 'clay' }, { bone: 'pizza', at: [-0.022, 0.127, 0.022], rot: [0.3, 0.25, 0.28] });
  for (const [x, y, r] of [[-0.016, 0.088, 0.016], [-0.042, 0.112, 0.013], [0.012, 0.1, 0.014]]) for (const k of SIDES) s.add(cyl(1, 1, 1, 7), vinyl('#c8342b', 0.35), { bone: 'pizza', at: [x, y, 0.014 + k * 0.007 + (y - 0.055) * 0.3], rot: [Math.PI / 2 + 0.3, 0, 0], scale: [r, 0.004, r] });
  for (const side of SIDES) {
    const k = suf(side), n = `lace${k}`;
    s.add(ringGeo(0.0065, 0.0025, 8, 3), chrome, { bone: 'chest', at: [side * 0.045, 0.2, -0.171] });
    s.bone(n, 'chest', [side * 0.045, 0.197, -0.172]);
    s.add(tube([[0, 0.004, 0.012], [side * 0.004, -0.012, -0.009], [side * 0.006, -0.05, -0.012], [side * 0.004, -0.118, -0.011]], 0.0056, { seg: 5, steps: 5 }), { color: '#ffffff', rough: 0.8, kind: 'rib' }, { bone: n, turn: true });
    s.add(cyl(1, 1, 1, 9), side < 0 ? metal('#bfe86a', 0.3) : chrome, { bone: n, at: [side * 0.004, -0.128, -0.011], scale: [0.0068, 0.024, 0.0068] });

    b.cuff(side, false, arm, 0.474, [[-0.004, 0.03], [0.004, 0.024], [0.0045, -0.014], [-0.004, -0.0225], [-0.012, 0.008]], deep);
    b.armband(side, 0.1, arm);
    hand(b, side, skin, { nail: skinned('#f6d3bb', 0.28) });
    // Лампасы и резинка на щиколотке.
    s.add(tape(b.pants, stripe(b, side), 0.026, 0.0028, { steps: 14, across: 2 }), { ...jersey(c.accent), rough: 0.6 }, { bone: `hip${k}`, placed: true, weigh: b.weighPants, seam: (u, _v, w) => Math.min(u, 1 - u) * w });
    b.cuff(side, true, LEG, 0.636, [[-0.004, 0.026], [0.005, 0.02], [0.006, -0.012], [-0.004, -0.0225], [-0.012, 0.0]], rib('#23253a'));
    // Носки разные: стирка — это для тех, у кого не горит дедлайн.
    s.add(loft([{ y: 0.03, rx: 0.056, zf: 0.056 }, { y: 0.11, rx: 0.053, zf: 0.053 }], { seg: 12, sub: 1, top: false, bottom: false }), rib(side < 0 ? '#ffd23f' : '#6b4dff'), { bone: `foot${k}`, at: [0, 0.0, 0.002] });
    sneaker(b, side, { scale: 1.22, upper: jersey('#8df06a'), sole: rubbery('#ffffff', 0.5), toe: leather(PINK, 0.4), trim: leather('#ffffff', 0.4), heel: leather('#5b2bd1', 0.4), lace: { color: '#ffffff', rough: 0.8 }, loose: side > 0 });
  }

  // Энергетик на поясе в сетчатом держателе.
  const can = atlas.add(420, 150, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#15101f'); q.addColorStop(1, '#3a1460'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) { const x = (i + 0.5) * (w / 3); g.fillStyle = c.accent; g.beginPath(); g.moveTo(x + 14, 4); g.lineTo(x - 24, h * 0.44); g.lineTo(x - 2, h * 0.44); g.lineTo(x - 14, h * 0.76); g.lineTo(x + 26, h * 0.32); g.lineTo(x + 4, h * 0.32); g.closePath(); g.fill(); label(g, '0 СНА', x, h * 0.88, 30, '#ffffff', 110); }
  });
  s.bone('can', 'hips', [0.205, 0.03, -0.06]);
  s.add(cyl(1, 1, 1, 18, true), metal('#ffffff', 0.25), { bone: 'can', at: [0.034, -0.07, 0], scale: [0.034, 0.108, 0.034], region: can });
  s.add(loft([{ y: 0, rx: 0.034, zf: 0.034 }, { y: 0.009, rx: 0.029, zf: 0.029 }, { y: 0.0125, rx: 0.0295, zf: 0.0295 }, { y: 0.011, rx: 0.026, zf: 0.026 }, { y: 0.008, rx: 0.0255, zf: 0.0255 }], { seg: 12, sub: 1, bottom: false }), chrome, { bone: 'can', at: [0.034, -0.016, 0] }); s.add(gBox(0.011, 0.002, 0.02, 0), chrome, { bone: 'can', at: [0.034, -0.0065, -0.006] });
  s.add(cyl(1, 0.8, 1, 16), chrome, { bone: 'can', at: [0.034, -0.129, 0], scale: [0.034, 0.011, 0.034] });
  for (const y of [-0.045, -0.1]) s.add(ringGeo(0.0365, 0.005, 11, 3), rubbery('#17131f'), { bone: 'can', at: [0.034, y, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.7] }); s.add(gBox(0.016, 0.085, 0.022, 0), rubbery('#17131f'), { bone: 'can', at: [-0.004, -0.06, 0] });

  // Пухлые щёки.
  const shape = new HeadShape([
    { y: -0.057, rx: 0.09, zf: 0.115, zb: 0.04, p: 2.3 }, { y: -0.032, rx: 0.143, zf: 0.16, zb: 0.085, p: 2.45 }, { y: 0.03, rx: 0.19, zf: 0.186, zb: 0.145, p: 2.45 }, { y: 0.1, rx: 0.199, zf: 0.187, zb: 0.18, p: 2.45 },
    { y: 0.18, rx: 0.196, zf: 0.18, zb: 0.195, p: 2.45 }, { y: 0.26, rx: 0.186, zf: 0.172, zb: 0.19, p: 2.4 }, { y: 0.32, rx: 0.15, zf: 0.14, zb: 0.155, p: 2.2 }, { y: 0.35, rx: 0.08, zf: 0.078, zb: 0.085 },
  ]), eyeY = 0.155, eye = { x: 0.084, y: eyeY, r: 0.055, sink: 0.03, sx: 1.05 };
  const face = skull(b, { shape, eye, skin: tone, mouthY: 0.025, brow: 0.8, cheeks: 1.25, stubble: { color: '#8c6d68', top: 0.03, k: 0.3 }, nose: { y: 0.08, w: 0.026, h: 0.027, d: 0.036 } });
  neck(b, skin, 0.07, face);
  // Бородка и усики прядями.
  s.bone('goat', 'jaw', [0, -0.02, shape.front(0, -0.02) + 0.004]);
  for (const [x, w, l] of [[0, 0.03, 0.088], [-0.017, 0.022, 0.07], [0.017, 0.022, 0.072], [-0.008, 0.02, 0.095], [0.009, 0.02, 0.08]]) s.add(lock([[x, 0.014, 0.002], [x * 1.25, -0.022, -0.012], [x * 0.9, -0.05, -0.018], [x * 0.2, -l, -0.034 + Math.abs(x)]], w, { steps: 4, flat: 0.75, root: 0.8 }), hair, { bone: 'goat' });
  for (const k of SIDES) s.add(lock([[k * 0.004, 0.0535, shape.front(0, 0.0535) - 0.004], [k * 0.038, 0.0505, shape.front(0.038, 0.0505) - 0.006], [k * 0.07, 0.054, shape.front(0.07, 0.054) - 0.004], [k * 0.088, 0.066, shape.front(0.088, 0.066) - 0.005]], 0.009, { steps: 6, root: 0.7 }), hair, { bone: 'head' });

  // Волосы из-под шапки: сзади до ворота, спереди — чёлка.
  s.add(loft([{ y: 0.03, rx: 0.165, zf: -0.03, zb: 0.1, z: 0.022, p: 2.5 }, { y: 0.1, rx: 0.202, zf: 0.0, zb: 0.196, z: 0.012, p: 2.5 }, { y: 0.23, rx: 0.202, zf: 0.03, zb: 0.203, z: 0.005, p: 2.5 }], { seg: 16, sub: 1, top: false, bottom: 0 }), hair, { bone: 'head' });
  for (let i = 0; i < 9; i++) { const a = (0.16 + i * 0.085) * Math.PI, x = Math.cos(a), z = Math.sin(a), d = (i % 3) * 0.016; s.add(lock([[x * 0.198, 0.19, z * 0.2], [x * 0.208, 0.11, 0.012 + z * 0.198], [x * 0.2, 0.05, 0.02 + z * 0.185], [x * 0.215, 0.012 - d, 0.026 + z * 0.195]], 0.038, { steps: 4, flat: 0.38, root: 0.85 }), hair, { bone: 'head' }); }
  for (const [x, l, w] of [[-0.13, 0.055, 0.02], [-0.095, 0.068, 0.021], [-0.055, 0.05, 0.02], [-0.018, 0.034, 0.017], [0.115, 0.046, 0.02], [0.085, 0.034, 0.017]]) s.add(lock([[x + 0.01, 0.245, shape.front(x, 0.235) + 0.004], [x, 0.235 - l * 0.45, shape.front(x, 0.21) - 0.014], [x - 0.02, 0.235 - l, shape.front(x - 0.02, 0.19) - 0.009]], w, { steps: 4 }), hair, { bone: 'head' });
  // Шапка: вязка, отворот, помпон из ниток.
  const hat = [{ y: 0.225, rx: 0.206, zf: 0.191, zb: 0.211, p: 2.4 }, { y: 0.29, rx: 0.202, zf: 0.188, zb: 0.206, p: 2.4 }, { y: 0.345, rx: 0.163, zf: 0.154, zb: 0.17, p: 2.2 }, { y: 0.387, rx: 0.08, zf: 0.078, zb: 0.085 }];
  s.add(loft(hat, { seg: 21, sub: 2, top: 0.012, bottom: false }), knit('#6233d8'), { bone: 'head' });
  s.add(hem(new Profile(hat), 0.244, [[-0.004, 0.032], [0.008, 0.031], [0.0135, 0.022], [0.0135, -0.02], [0.007, -0.031], [-0.002, -0.032], [-0.006, -0.02]], 26), rib('#4a22b5'), { bone: 'head' });
  const patchHat = atlas.add(130, 70, (g, w, h) => { g.fillStyle = '#17131f'; g.fillRect(0, 0, w, h); g.strokeStyle = c.accent; g.lineWidth = 4; g.setLineDash([7, 5]); g.strokeRect(5, 5, w - 10, h - 10); g.setLineDash([]); label(g, 'PROD', w / 2, h * 0.54, 38, c.accent, 104); });
  s.add(patch((x, y) => -0.2 * (1 - (Math.abs(x - 0.06) / 0.222) ** 2.4) ** (1 / 2.4) - 0.004 + y * 0, 0, 0, 0.078, 0.042, 0.006, 5, 2), leather('#ffffff', 0.6), { bone: 'head', at: [-0.06, 0.246, 0], region: patchHat });
  s.bone('pompom', 'head', [0, 0.385, 0]);
  s.add(ball(9), fleece('#6fe04f'), { bone: 'pompom', at: [0, 0.055, 0], scale: 0.05 });
  for (let i = 0; i < 17; i++) { const y = 1 - (i / 16) * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d: P3 = [Math.cos(a) * r, y, Math.sin(a) * r]; s.add(tube([[d[0] * 0.03, 0.055 + d[1] * 0.03, d[2] * 0.03], [d[0] * 0.066, 0.055 + d[1] * 0.066, d[2] * 0.066]], (t) => 0.0195 * (1 - t * 0.45), { seg: 4, steps: 1, caps: 'end' }), fleece(i % 3 ? c.accent : '#c9ff9f'), { bone: 'pompom' }); }

  // Наушники: дуга с подушкой, чашки со светящимся кольцом, микрофон.
  const arch: P3[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.238, 0.14 + Math.sin(a) * 0.29, 0.012]; });
  s.add(tube(arch, 0.0135, { seg: 5, steps: 14, flat: 2, caps: false }), shell('#1d1828', 0.25), { bone: 'head' }); s.add(tube(arch.slice(2, 7).map(([x, y, z]): P3 => [x * 0.955, y - 0.011, z]), 0.0125, { seg: 5, steps: 8, flat: 1.8 }), leather('#3b3350', 0.6), { bone: 'head' });
  const sticker = atlas.add(150, 150, (g, w, h) => { g.fillStyle = '#17131f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 72, 0, 7); g.fill(); g.fillStyle = PINK; g.beginPath(); g.arc(w / 2, h / 2, 64, 0, 7); g.fill(); label(g, 'НА МОЕЙ', w / 2, h * 0.36, 24, '#fff', 110); label(g, 'МАШИНЕ', w / 2, h * 0.52, 26, '#fff', 116); label(g, 'РАБОТАЕТ', w / 2, h * 0.68, 22, '#e9ffd9', 108); });
  for (const k of SIDES) {
    const side: P3 = [0, 0, Math.PI / 2];
    s.add(cyl(1, 0.92, 1, 16), shell('#1d1828', 0.25), { bone: 'head', at: [k * 0.238, 0.125, 0.012], rot: [0, 0, -k * Math.PI / 2], scale: [0.084, 0.034, 0.077] });
    s.add(ringGeo(0.062, 0.0205, 13, 4), leather('#3b3350', 0.55), { bone: 'head', at: [k * 0.209, 0.125, 0.012], rot: [0, Math.PI / 2, 0], scale: [0.95, 1.06, 1.2] });
    s.add(ringGeo(0.0655, 0.0072, 18, 3), lit(c.accent, 1.05), { bone: 'head', at: [k * 0.2545, 0.125, 0.012], rot: [0, Math.PI / 2, 0], scale: [0.93, 1.03, 1] });
    s.add(cyl(1, 1, 1, 14), shell('#2b2440', 0.35), { bone: 'head', at: [k * 0.2545, 0.125, 0.012], rot: side, scale: [0.056, 0.008, 0.051] });
    s.add(gBox(0.014, 0.075, 0.03, 0), chrome, { bone: 'head', at: [k * 0.2415, 0.212, 0.012], rot: [0, 0, k * 0.05] });
    s.add(warp(new THREE.CircleGeometry(1, 18), () => undefined), vinyl('#ffffff', 0.35), { bone: 'head', at: [k * 0.2592, 0.125, 0.012], rot: [0, (k * Math.PI) / 2, 0], scale: [0.044, 0.046, 1], region: sticker });
  }
  s.add(tube([[-0.24, 0.062, -0.02], [-0.21, -0.006, -0.12], [-0.1, 0.004, -0.222]], 0.0042, { seg: 4, steps: 6 }), chrome, { bone: 'jaw' });
  s.add(ball(9), fleece('#2a2438'), { bone: 'jaw', at: [-0.092, 0.007, -0.226], scale: [0.017, 0.0145, 0.0145], rot: [0, -0.5, 0] }); s.add(ringGeo(0.0145, 0.0026, 12, 4), { ...teamLook, glow: 0.8 }, { bone: 'jaw', at: [-0.104, 0.005, -0.219], rot: [0, -0.95, 0] });

  // Очки-маска: тёмное стекло с бликом. На удивлении взлетают на лоб.
  const zf = (x: number, y: number) => shape.raw(x, y);
  s.bone('shades', 'head', [0, eyeY, 0]);
  const lens = atlas.add(256, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#07050d'); grd.addColorStop(0.6, '#23123f'); grd.addColorStop(1, '#ff4fa3'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // В стёклах отражается терминал: ничего не понятно, но красиво.
    g.font = '700 13px monospace'; g.textAlign = 'left'; ['$ npm run vibe', '> error: 412', '> warning: 9k', '$ ok ship it'].forEach((t, i) => { g.fillStyle = `rgba(124,255,91,${0.75 - i * 0.12})`; g.fillText(t, 26, 38 + i * 19); });
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(168, 10); g.lineTo(196, 10); g.lineTo(156, 74); g.lineTo(128, 74); g.fill(); g.beginPath(); g.moveTo(208, 10); g.lineTo(217, 10); g.lineTo(177, 74); g.lineTo(168, 74); g.fill();
  });
  for (const k of SIDES) {
    const outline = warp(patch((x, y) => zf(x + k * 0.086, y + eyeY), 0, 0, 0.142, 0.102, 0.05, 7, 5), (v) => { const u = v.x / 0.071, w = v.y / 0.051; v.x *= 1 - 0.14 * w ** 4 - (w < 0 ? 0.12 * w * w : 0); v.y *= 1 - 0.16 * u ** 4; v.z += 0.012 * Math.max(u ** 6, w ** 6); });
    s.add(outline, { color: '#ffffff', rough: 0.05, metal: 0.05 }, { bone: 'shades', at: [k * 0.086, 0, 0], region: lens });
    s.add(warp(ringGeo(1, 0.085, 18, 4), (v) => { const p = (Math.abs(v.x) ** 3.2 + Math.abs(v.y) ** 3.2) ** (1 / 3.2) || 1; const q = Math.hypot(v.x, v.y) / p; v.x *= q * 0.071; v.y *= q * 0.051; v.z = v.z * 0.075 + zf(v.x + k * 0.086, v.y + eyeY) - 0.041; }), shell('#17131f', 0.2), { bone: 'shades', at: [k * 0.086, 0, 0] });
    s.add(tube([[k * 0.157, 0.012, zf(0.157, eyeY) - 0.03], [k * 0.198, 0.012, -0.07], [k * 0.204, 0.008, 0]], 0.0075, { seg: 5, steps: 4, caps: false, flat: 1.5 }), black, { bone: 'shades' }); s.add(ball(6), gold2, { bone: 'shades', at: [k * 0.152, 0.018, zf(0.152, eyeY) - 0.047], scale: [0.005, 0.0028, 0.0028] });
  }
  s.add(tube([[-0.02, 0.012, zf(0, eyeY) - 0.047], [0, 0.02, zf(0, eyeY) - 0.052], [0.02, 0.012, zf(0, eyeY) - 0.047]], 0.0085, { seg: 6, steps: 4, caps: false }), black, { bone: 'shades' });
  return {
    body: b, hoseZ: -0.17, gripScale: GRIP,
    jiggles: [
      { bone: 'pompom', tip: [0, 0.1, 0], stiffness: 130, damping: 4.5, limit: 0.9 }, { bone: 'laceL', tip: [0, -0.13, 0], stiffness: 110, damping: 4, limit: 1 }, { bone: 'laceR', tip: [0, -0.13, 0], stiffness: 125, damping: 4, limit: 1 },
      { bone: 'goat', tip: [0, -0.09, -0.03], stiffness: 160, damping: 5, limit: 0.6 }, { bone: 'can', tip: [0, -0.13, 0], stiffness: 160, damping: 5, limit: 0.5 }, { bone: 'pizza', tip: [0, 0.12, 0.02], stiffness: 260, damping: 7, limit: 0.35 },
    ],
    face: {
      shape, eye, iris: '#8a5cff', lid: '#e0a980', lash: c.hair, shades: { bone: 'shades', up: 0.1 },
      brow: { w: 0.105, h: 0.0155, gap: 0.014, color: c.hair, style: 'flat', lift: 0.02 }, crossLift: 0.036, crossColor: c.accent, crossGlow: 1.3,
      mouth: { y: 0.024, w: 0.13, h: 0.07, lip: '#b86a5c', lipSize: 0.007 },
      moods: { idle: { smile: 0.6, skew: -0.55, open: 0.05, teeth: 0.8, asym: 0.3 }, dead: { shades: 0 } },
    },
  };
};
const gold2 = metal('#ffc04a', 0.24);
const LEG: Tube = [[0, 0.102], [-0.08, 0.114], [-0.16, 0.116], [-0.27, 0.107], [-0.36, 0.104], [-0.48, 0.105], [-0.56, 0.103], [-0.605, 0.092], [-0.632, 0.07], [-0.66, 0.066]];
/** Лампас по наружному боку штанины. */
function stripe(b: Body, side: number): P3[] {
  const m = b.s.toBind(`hip${side < 0 ? 'L' : 'R'}`), v = new THREE.Vector3();
  return [[-0.01, 0.1], [-0.12, 0.116], [-0.24, 0.11], [-0.36, 0.105], [-0.48, 0.106], [-0.585, 0.098]].map(([y, r]) => { v.set(side * (b.f.hipX + r), b.f.hipY + y, 0).applyMatrix4(m); return [v.x, v.y, v.z]; });
}
