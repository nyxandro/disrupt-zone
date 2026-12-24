/** Сисадмин Палыч: борода до груди с заначкой, пузо в свитере с оленями, лысина, лупы на синей изоленте, патч-корд через плечо, сандалии на дырявые носки. */
import * as THREE from 'three';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import type { Tube } from '../model/body';
import { Body, GRIP, SIDES, chrome, cord, flesh, glass, gold, knit, leather, paper, rib, rubbery, shell, skinned, suf, teamLook, vinyl } from '../model/body';
import { fold, settle, tape } from '../model/cloth';
import type { Field } from '../model/field';
import { Profile, blob, bone, join } from '../model/field';
import { hand } from '../model/hand';
import { ears, neck, skull } from '../model/head';
import { smooth } from '../model/sculpt';
import type { Look, SkinFn, Weigh } from '../model/sculpt';
import { footSolid } from '../model/shoe';
import type { P3 } from '../model/shapes';
import { HeadShape, ball, cap, cyl, grid, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { lock, plaque, pocket, skinZ, warp } from './parts';

/** Олень крестиком: 1 — нитка узора. */
const DEER = ['1000100010001', '1010100010101', '0111000001110', '0010000000100', '0011000001100', '0001100011000', '0000111110000', '0000011100000'];
const DEER_BODY = ['00100000100', '01110001000', '11100000000', '01111111110', '01111111111', '01111111101', '01000000010', '01000000010', '01000000010', '01000000010'];

const tone = new THREE.Color();
/** Проседь прядями, к кончику темнее. */
const grey: Look = { rough: 0.62, kind: 'hair', color: (p, out) => { const w = Math.sin(Math.atan2(p.z + 0.1, p.x) * 11 + p.y * 34) * 0.5 + Math.sin(p.x * 70 + p.y * 9) * 0.5; out.set('#a3a2a4').lerp(tone.set(w > 0 ? '#e6e3dc' : '#6f6f78'), Math.abs(w) * 0.6).lerp(tone.set('#6a6666'), smooth(1.32, 1.12, p.y) * 0.45); } };

export const palych: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, flush = flesh(c.skin), skin = skinned(flush), GREEN = '#3f7049', wool = knit(GREEN), edge = rib('#2d5437'), red = rib('#a83a32');
  const velvet = cord('#7a5539'), tan = c.accent, frame = shell('#33200f', 0.22), blueTape = vinyl('#1f63d8', 0.22), sock = rib('#8b8f98');

  const sweater = atlas.add(1000, 480, (g, w, h) => {
    g.fillStyle = GREEN; g.fillRect(0, 0, w, h);
    const px = (x: number, y: number, k: number, map: readonly string[], color: string) => { g.fillStyle = color; map.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') g.fillRect(x + i * k, y + j * k, k + 0.5, k + 0.5); }); };
    const zig = (y: number, color: string, k: number) => { g.fillStyle = color; for (let x = 0; x < w; x += 25) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + 12.5, y); g.lineTo(x + 25, y + k); g.lineTo(x + 25, y + k + 9); g.lineTo(x + 12.5, y + 9); g.lineTo(x, y + k + 9); g.fill(); } };
    zig(92, tan, 14); zig(118, '#a83a32', 14); zig(378, '#a83a32', 14); zig(404, tan, 14);
    // Два оленя мордами друг к другу спереди и сзади.
    for (const cx of [0.25, 0.75]) for (const k of [-1, 1]) {
      g.save(); g.translate(w * cx + k * 72, 178); g.scale(k, 1);
      px(-50, 36, 9.6, DEER_BODY, tan); px(-66, -40, 6, DEER, '#fff3df'); g.fillStyle = '#ff3b47'; g.beginPath(); g.arc(-50, 72, 8, 0, 7); g.fill();
      g.restore();
    }
    for (const x of [0, 0.5, 1]) for (const dy of [178, 255, 325]) { g.strokeStyle = '#fff3df'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(w * x + Math.cos(a) * 24, dy + Math.sin(a) * 24); g.lineTo(w * x - Math.cos(a) * 24, dy - Math.sin(a) * 24); g.stroke(); } }
    // Следы борща и дошика.
    for (const [x, y, r, col] of [[0.29, 0.62, 15, 'rgba(120,20,10,0.5)'], [0.305, 0.665, 7, 'rgba(120,20,10,0.5)'], [0.2, 0.72, 11, 'rgba(210,140,40,0.45)']] as const) { g.fillStyle = col; g.beginPath(); g.ellipse(w * x, h * y, r, r * 0.8, 0.4, 0, 7); g.fill(); }
  });
  // Пузо колышется отдельно от торса.
  s.bone('belly', 'spine', [0, 0.03, 0]);
  const bellySkin: SkinFn = (p) => { const w = smooth(-0.1, -0.25, p.z) * Math.exp(-(((p.y - 0.99) / 0.13) ** 2)); return w > 0.02 ? ['spine', 'belly', w] : b.spineSkin(p); };
  const weigh: Weigh = (p) => { const [a, q, w] = bellySkin(p); return b.weighWith(p, [a, 1 - w, q, w]); };
  const rings = [
    { y: 0.825, rx: 0.212, zf: 0.185, zb: 0.152, p: 2.3 }, { y: 0.855, rx: 0.234, zf: 0.225, zb: 0.17, p: 2.3 }, { y: 0.92, rx: 0.252, zf: 0.264, zb: 0.176, p: 2.2 }, { y: 1.0, rx: 0.256, zf: 0.275, zb: 0.176, p: 2.2 },
    { y: 1.1, rx: 0.246, zf: 0.246, zb: 0.172, p: 2.3 }, { y: 1.21, rx: 0.229, zf: 0.196, zb: 0.166, p: 2.4 }, { y: 1.3, rx: 0.205, zf: 0.156, zb: 0.152, p: 2.3 }, { y: 1.365, rx: 0.158, zf: 0.12, zb: 0.125, p: 2.2 }, { y: 1.402, rx: 0.105, zf: 0.09, zb: 0.095 },
  ];
  const arm: Tube = [[0, 0.09], [-0.1, 0.097], [-0.21, 0.09], [-0.27, 0.088], [-0.34, 0.092], [-0.42, 0.086], [-0.455, 0.082], [-0.49, 0.068]];
  const top = b.sew({ rings, look: wool, sleeves: wool, arm, end: 0.478, crumple: 0.6, fan: 0.9, yoke: 0.064, weigh, print: { wrap: sweater } });
  b.belt(rings, 0.818, fold(0.054, 0.004, 0.03), edge, { weigh }); b.trim(rings, 0.862, weigh);
  s.add(tube(Array.from({ length: 12 }, (_, i): P3 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.1, 1.398 - Math.max(0, Math.sin(a)) * 0.014, -Math.sin(a) * 0.098]; }), 0.017, { seg: 7, steps: 24, closed: true, flat: 1.3 }), edge, { bone: 'chest', placed: true, turn: true });
  b.slacks({ rings: [{ y: 0.725, rx: 0.172, zf: 0.122, zb: 0.135, p: 2.4 }, { y: 0.78, rx: 0.203, zf: 0.158, zb: 0.15, p: 2.5 }, { y: 0.85, rx: 0.205, zf: 0.17, zb: 0.145, p: 2.4 }], look: velvet, leg: LEG, end: 0.632, crumple: 0.8, fan: 1 });

  for (const side of SIDES) {
    b.cuff(side, false, arm, 0.472, fold(0.056, 0.0045, 0.03), red); b.armband(side, 0.098, arm);
    hand(b, side, skin, { scale: GRIP * 1.05, fat: 1.07, nail: skinned('#efc9a8', 0.4) });
    pocket(b, top, elbowPoint(b, side), [0, 0, -1], 0.084, 0.115, leather('#7d5333', 0.85), { bone: `shoulder${suf(side)}`, corner: 2.4, roll: side * 0.95, lift: 0.005 });
    b.cuff(side, true, LEG, 0.63, fold(0.024, 0.0035, 0.05), { ...velvet, crumple: 0.4 }, { seam: (_u, v, _w, h) => Math.abs(v * h - 0.066) });
    pocket(b, b.pants, [side * 0.115, 0.76, 0.28], [-side * 0.22, 0, -1], 0.13, 0.13, velvet, { bone: 'hips', weigh: b.weighPants });
    sandal(b, side, sock, leather('#5a3823', 0.5), side < 0);
  }
  // Отвёртка в заднем кармане: ею чинят всё, включая принтер и людей.
  s.bone('driver', 'hips', [0.115, -0.03, 0.168]);
  s.add(loft([{ y: 0.0, rx: 0.009, zf: 0.009 }, { y: 0.012, rx: 0.0145, zf: 0.0145 }, { y: 0.05, rx: 0.0125, zf: 0.0125 }, { y: 0.075, rx: 0.0155, zf: 0.0155 }], { seg: 10, sub: 1, top: 0.006, mod: (a) => 1 + 0.07 * Math.sin(a * 5) }), shell('#ffb52e', 0.3), { bone: 'driver', rot: [-0.12, 0, -0.14] }); s.add(cyl(1, 1, 1, 7), chrome, { bone: 'driver', at: [-0.004, -0.035, 0], rot: [-0.12, 0, -0.14], scale: [0.0035, 0.07, 0.0035] });

  // Патч-корд бухтой через плечо, перехвачен стяжкой.
  const loop = (k: number): P3[] => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2, y = 1.135 + Math.cos(a) * (0.268 - k * 0.013), x = -0.005 + Math.cos(a) * (0.115 + k * 0.012) + (k - 1) * 0.02, front = Math.sin(a) > 0, edgeOn = Math.abs(Math.sin(a));
    if (edgeOn < 0.2) return [x * 1.02, y + (y > 1.2 ? 0.012 : -0.004), -0.01];
    return [x, y, skinZ(top, x, Math.min(y, 1.375), !front) + (front ? -1 : 1) * (0.012 + k * 0.003)];
  });
  for (let k = 0; k < 3; k++) s.add(tube(loop(k), 0.0105, { seg: 5, steps: 22, closed: true }), rubbery(['#2f7bff', '#ffd23f', '#2f7bff'][k], 0.45), { bone: 'chest', placed: true, weigh });
  for (const [n, x, col] of [['plugA', -0.105, '#2f7bff'], ['plugB', -0.15, '#ffd23f']] as const) {
    s.bone(n, 'spine', [x, -0.05, skinZ(top, x, 0.93) - 0.02]);
    s.add(tube([[0, 0.02, 0.01], [0, -0.04, -0.006], [0, -0.1, 0]], 0.0105, { seg: 6, steps: 5, caps: false }), rubbery(col, 0.45), { bone: n });
    s.add(gBox(0.0235, 0.03, 0.021, 0), rubbery(col, 0.45), { bone: n, at: [0, -0.105, 0] }); s.add(gBox(0.0215, 0.04, 0.018, 0), vinyl('#dfe9f5', 0.12), { bone: n, at: [0, -0.137, 0] }); s.add(gBox(0.0065, 0.034, 0.005, 0), vinyl('#eef5ff', 0.12), { bone: n, at: [0, -0.132, -0.012], rot: [-0.16, 0, 0] });
    for (let i = 0; i < 4; i++) s.add(gBox(0.0024, 0.012, 0.0192, 0), gold, { bone: n, at: [-0.0066 + i * 0.0044, -0.1505, 0] });
  }
  // Связка ключей от серверной и брелок-дискета.
  s.bone('keys', 'hips', [0.222, -0.045, -0.07]);
  s.add(ringGeo(0.024, 0.0026, 12, 3), chrome, { bone: 'keys', at: [0.008, -0.02, 0], rot: [0, 0.6, 0] });
  for (const a of [-0.35, 0.02, 0.35]) { const at = (y: number): P3 => [0.008 + a * -y * 0.55, y, a * 0.03]; s.add(ringGeo(0.0105, 0.0045, 8, 3), gold, { bone: 'keys', at: at(-0.055), rot: [0, 0.6, a], scale: [1, 1, 0.6] }); s.add(gBox(0.0075, 0.044, 0.004, 0), gold, { bone: 'keys', at: at(-0.086), rot: [0, 0.6, a] }); for (const t of [0, 1]) s.add(gBox(0.007, 0.0055, 0.004, 0), gold, { bone: 'keys', at: [at(-0.098)[0] + 0.0055, -0.096 - t * 0.009, a * 0.03 - 0.003], rot: [0, 0.6, a] }); }
  s.add(gBox(0.036, 0.038, 0.004, 0), vinyl('#23252e', 0.4), { bone: 'keys', at: [0.022, -0.068, -0.02], rot: [0, 0.75, 0.2] }); s.add(gBox(0.02, 0.013, 0.0052, 0), chrome, { bone: 'keys', at: [0.02, -0.056, -0.02], rot: [0, 0.75, 0.2] });
  // Бейдж с единственно верной должностью и записка на спине.
  const root = atlas.add(170, 110, (g, w, h) => { g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17131f'; g.fillRect(0, 0, w, 30); label(g, 'СЕРВЕРНАЯ', w / 2, 16, 18, '#7cff5b', 150); label(g, 'root', w * 0.62, h * 0.55, 44, '#17131f', 100); label(g, 'вход: не лезь', w / 2, h * 0.87, 16, '#a83a32', 150); g.fillStyle = c.skin; g.beginPath(); g.arc(30, 58, 15, 0, 7); g.fill(); g.fillStyle = '#9a9a9a'; g.beginPath(); g.moveTo(14, 60); g.quadraticCurveTo(30, 96, 46, 60); g.fill(); });
  plaque(b, 'chest', [0.128, 0.052, skinZ(top, 0.128, 1.202) - 0.006], 0.068, 0.044, root, vinyl('#dfe6ea', 0.2), { rot: [0.32, 0.42, 0.04] });
  const note = atlas.add(200, 200, (g, w, h) => { g.fillStyle = '#ffe66b'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 0, w, 26); ['НЕ БУДИТЬ!', 'аптайм', '9000 дней', '(душ — 0)'].forEach((t, i) => label(g, t, w / 2, 46 + i * 40, i ? 27 : 31, i === 2 ? '#c8342b' : '#2a2a3a', w - 22)); });
  const curlUp = (v: THREE.Vector3) => { v.z += 0.012 * Math.max(0, 0.4 - (v.y + 0.045) / 0.09) ** 2 * 6; };
  s.add(warp(new THREE.PlaneGeometry(0.095, 0.095, 3, 4), curlUp), paper('#ffffff', 0.8), { bone: 'chest', at: [0.1, 0.07, skinZ(top, 0.1, 1.22, true) + 0.004], rot: [-0.03, 0.32, 0.09], region: note });

  const shape = new HeadShape([
    { y: -0.057, rx: 0.12, zf: 0.13, zb: 0.05, p: 2.5 }, { y: -0.032, rx: 0.172, zf: 0.172, zb: 0.1, p: 2.5 }, { y: 0.03, rx: 0.209, zf: 0.193, zb: 0.16, p: 2.5 }, { y: 0.1, rx: 0.212, zf: 0.193, zb: 0.192, p: 2.45 },
    { y: 0.18, rx: 0.206, zf: 0.188, zb: 0.204, p: 2.4 }, { y: 0.26, rx: 0.19, zf: 0.175, zb: 0.192, p: 2.3 }, { y: 0.33, rx: 0.145, zf: 0.135, zb: 0.148, p: 2.1 }, { y: 0.37, rx: 0.075, zf: 0.07, zb: 0.076 },
  ]), eyeY = 0.16, eye = { x: 0.09, y: eyeY, r: 0.064, sink: 0.034, sx: 1.04 }, shine = new THREE.Color('#ffe0c4');
  const face = skull(b, { shape, eye, skin: flush, blush: '#e8543f', mouthY: 0.012, brow: 1.3, cheeks: 1.3, seg: 32, look: { rough: 0.4 }, nose: { y: 0.083, w: 0.039, h: 0.038, d: 0.053, color: '#d8432f' }, paint: (p, out) => { out.lerp(shine, 0.3 * smooth(0.27, 0.36, p.y)); } });
  neck(b, skin, 0.08, face);
  ears(b, 0.212, 0.108, 0.02, skin, 1.25);
  // Седой венчик вокруг лысины и три упрямых волоска.
  s.add(loft([{ y: 0.03, rx: 0.18, zf: -0.03, zb: 0.105, z: 0.03, p: 2.5 }, { y: 0.07, rx: 0.222, zf: -0.02, zb: 0.194, z: 0.03, p: 2.5 }, { y: 0.13, rx: 0.228, zf: -0.02, zb: 0.207, z: 0.025, p: 2.5 }, { y: 0.19, rx: 0.218, zf: -0.02, zb: 0.203, z: 0.03, p: 2.5 }, { y: 0.215, rx: 0.19, zf: -0.03, zb: 0.175, z: 0.03, p: 2.4 }], { seg: 15, sub: 1, top: 0, bottom: 0, mod: (a, v) => 1 + 0.03 * Math.sin(a * 9 + v * 5) }), grey, { bone: 'head' });
  for (let i = 0; i < 13; i++) { const a = (-0.02 + i * 0.0867) * Math.PI, x = Math.cos(a), z = Math.sin(a), up = (i % 2) * 0.05, sway = 0.12 * Math.sin(i * 2.3); s.add(lock([[x * 0.205, 0.2 - up, 0.02 + z * 0.186], [(x + sway * 0.3) * 0.236, 0.168 - up, 0.024 + z * 0.215], [(x + sway) * 0.236, 0.115 - up, 0.026 + z * 0.215], [(x + sway * 1.6) * 0.262, 0.075 - up, 0.03 + z * 0.232]], 0.044, { steps: 4, flat: 0.5, root: 0.75, tip: 0.05 }), grey, { bone: 'head' }); }
  s.bone('wisp', 'head', [0, 0.375, 0.01]);
  for (const a of [-0.5, 0.05, 0.6]) s.add(tube([[a * 0.03, 0, 0], [a * 0.07, 0.04, 0.01], [a * 0.16, 0.062, -0.012], [a * 0.24, 0.05, -0.03]], (t) => 0.0042 * (1 - t * 0.7), { seg: 3, steps: 5 }), grey, { bone: 'wisp' });

  // Борода: верх ходит за челюстью, низ — на двух пружинах. Поверх основы — пряди.
  s.bone('beard1', 'jaw', [0, -0.05, -0.12]); s.bone('beard2', 'beard1', [0, -0.13, -0.05]);
  const headY = s.world('head').y, beardSkin: SkinFn = (p) => { const y = p.y - headY; return y > -0.13 ? ['jaw', 'beard1', smooth(-0.015, -0.1, y)] : ['beard1', 'beard2', smooth(-0.13, -0.23, y)]; };
  const mass = [
    { y: 0.0, rx: 0.13, zf: 0.05, zb: 0.05, z: -0.155, p: 2.2 }, { y: -0.02, rx: 0.183, zf: 0.083, zb: 0.1, z: -0.128, p: 2.3 }, { y: -0.07, rx: 0.194, zf: 0.108, zb: 0.1, z: -0.125, p: 2.2 }, { y: -0.14, rx: 0.176, zf: 0.1, zb: 0.08, z: -0.148, p: 2.1 },
    { y: -0.21, rx: 0.15, zf: 0.086, zb: 0.06, z: -0.18 }, { y: -0.27, rx: 0.108, zf: 0.064, zb: 0.045, z: -0.208 }, { y: -0.315, rx: 0.05, zf: 0.034, zb: 0.03, z: -0.226 }, { y: -0.34, rx: 0.014, zf: 0.012, zb: 0.012, z: -0.242 },
  ];
  s.add(loft(mass, { seg: 20, sub: 1, top: 0, bottom: 0.008, mod: (a, v) => 1 + 0.045 * Math.sin(a * 9 + v * 4) + 0.03 * Math.sin(a * 5 + v * 9) }), grey, { bone: 'jaw', skin: beardSkin });
  const prof = new Profile(mass), on = (a: number, y: number, k = 1): P3 => { prof.at(y); return [Math.cos(a) * prof.rx * k, y, prof.z - Math.sin(a) * prof.zf * k]; };
  for (let i = 0; i < 14; i++) { const row = i % 3, a = Math.PI * (0.07 + ((i * 0.618) % 1) * 0.86), y0 = [-0.03, -0.1, -0.18][row], w = 0.05 * Math.sin(i * 2.9), end = on(a + w, y0 - 0.125 + (i % 4) * 0.008, 1.16); s.add(lock([on(a, y0, 0.93), on(a + w * 0.4, y0 - 0.045, 1.05), on(a + w * 0.9, y0 - 0.09, 1.07), end], 0.046 - row * 0.005, { steps: 4, flat: 0.42, root: 0.6, tip: 0.04 }), grey, { bone: 'jaw', skin: beardSkin }); }
  for (const side of SIDES) {
    s.add(tube([[side * 0.206, 0.15, -0.03], [side * 0.212, 0.07, -0.05], [side * 0.19, 0.0, -0.09], [side * 0.13, -0.045, -0.13]], (t) => 0.024 + t * 0.03, { seg: 6, steps: 5 }), grey, { bone: 'jaw' });
    // Усы.
    s.add(tube([[side * 0.004, 0.05, shape.front(0, 0.05) - 0.018], [side * 0.05, 0.048, shape.front(0.05, 0.048) - 0.023], [side * 0.105, 0.018, shape.front(0.105, 0.02) - 0.016], [side * 0.142, -0.032, shape.front(0.14, -0.02) - 0.006]], (t) => 0.025 * (1.05 - t * 0.8), { seg: 7, steps: 6 }), grey, { bone: 'head' });
    for (let i = 0; i < 2; i++) s.add(lock([[side * (0.02 + i * 0.03), 0.058 - i * 0.006, shape.front(0.03 + i * 0.03, 0.05) - 0.036], [side * (0.05 + i * 0.032), 0.036 - i * 0.012, shape.front(0.05 + i * 0.03, 0.03) - 0.04], [side * (0.075 + i * 0.034), 0.004 - i * 0.02, shape.front(0.08 + i * 0.03, 0.0) - 0.03]], 0.017, { steps: 4 }), grey, { bone: 'head' });
  }
  // Заначка в бороде: пельмень и обжатый коннектор.
  s.bone('snack', 'beard1', [0.062, -0.095, -0.158]);
  s.add(warp(ball(10), (v) => { const r = Math.hypot(v.x, v.y); v.z *= r > 0.86 ? 0.35 : 1; v.y += v.y < 0 ? 0.25 * v.x * v.x : 0; }), { color: '#f0dcb4', rough: 0.5, kind: 'clay' }, { bone: 'snack', scale: [0.027, 0.021, 0.0135], rot: [0.1, -0.3, 0.4] });
  s.add(gBox(0.017, 0.03, 0.014, 0), vinyl('#e9f2ff', 0.12), { bone: 'snack', at: [-0.128, -0.03, -0.006], rot: [0.2, 0.4, -0.7] }); for (let i = 0; i < 4; i++) s.add(gBox(0.0018, 0.01, 0.0152, 0), gold, { bone: 'snack', at: [-0.1335 + i * 0.0025, -0.039 + i * 0.0021, -0.0065 - i * 0.001], rot: [0.2, 0.4, -0.7] });

  // Очки «от монитора»: толстая оправа, лупы, переносица на синей изоленте.
  const gz = shape.raw(0.09, eyeY) - 0.052;
  for (const side of SIDES) {
    s.add(ringGeo(0.079, 0.0125, 20, 5), frame, { bone: 'head', at: [side * 0.09, eyeY, gz], rot: [0, -side * 0.12, 0], scale: [1.04, 1, 1.5] });
    s.glass(cap(14, 0.72), glass('#dff2ff', 0.07), { bone: 'head', at: [side * 0.09, eyeY, gz + 0.082], rot: [-Math.PI / 2, 0, side * 0.12], scale: [0.121, 0.098, 0.117] });
    s.add(tube([[side * 0.168, eyeY + 0.012, gz + 0.012], [side * 0.208, eyeY + 0.012, -0.09], [side * 0.216, eyeY + 0.002, 0.02], [side * 0.216, eyeY - 0.03, 0.05]], 0.0085, { seg: 5, steps: 5, caps: 'end', flat: 1.5 }), frame, { bone: 'head' });
  }
  s.add(tube([[-0.018, eyeY + 0.014, gz - 0.002], [0, eyeY + 0.024, gz - 0.006], [0.018, eyeY + 0.014, gz - 0.002]], 0.0105, { seg: 7, steps: 4, caps: false }), frame, { bone: 'head' });
  for (const [x, r] of [[-0.007, 0.1], [0.003, -0.14], [0.01, 0.06]]) s.add(ringGeo(0.0112, 0.0042, 9, 3), blueTape, { bone: 'head', at: [x, eyeY + 0.0215, gz - 0.005], rot: [0, Math.PI / 2 + r, r], scale: [1, 1.15, 1.8] });
  s.add(gBox(0.0035, 0.024, 0.012, 0), blueTape, { bone: 'head', at: [0.0105, eyeY + 0.039, gz - 0.009], rot: [0.3, 0.2, -0.35] });

  return {
    body: b, hoseZ: -0.2, gripScale: GRIP * 1.05,
    jiggles: [
      { bone: 'belly', tip: [0, -0.02, -0.26], stiffness: 150, damping: 5, limit: 0.3 }, { bone: 'beard1', tip: [0, -0.13, -0.05], stiffness: 190, damping: 8, limit: 0.5 }, { bone: 'beard2', tip: [0, -0.13, -0.04], stiffness: 120, damping: 5, limit: 0.7 },
      { bone: 'plugA', tip: [0, -0.13, 0], stiffness: 110, damping: 3.5, limit: 1 }, { bone: 'plugB', tip: [0, -0.13, 0], stiffness: 95, damping: 3.5, limit: 1 }, { bone: 'keys', tip: [0, -0.09, 0], stiffness: 160, damping: 3.5, limit: 0.9 }, { bone: 'wisp', tip: [0, 0.07, 0], stiffness: 120, damping: 3, limit: 0.9 },
    ],
    face: {
      shape, eye, iris: '#8a6238', irisSize: 0.72, lid: '#d79c77', lash: '#8d5b43', crossLift: 0.006,
      brow: { w: 0.125, h: 0.021, gap: 0.03, color: '#b0aeac', style: 'bushy', lift: 0.022 },
      mouth: { y: 0.004, w: 0.13, h: 0.075, lip: '#c4705c', lipSize: 0.008, lift: 0.024 },
      moods: { idle: { up: 0.42, low: 0.28, browTilt: 0.12, smile: 0.1, open: 0.03, dart: 0.7 }, laugh: { browY: 0.9 } },
    },
  };
};
const LEG: Tube = [[0, 0.11], [-0.08, 0.119], [-0.16, 0.117], [-0.27, 0.107], [-0.36, 0.103], [-0.48, 0.1], [-0.58, 0.1], [-0.64, 0.106]];
function elbowPoint(b: Body, side: number): P3 { const v = new THREE.Vector3(side * b.f.shoulderX, b.f.elbowY, 0.1).applyMatrix4(b.s.toBind(`shoulder${side < 0 ? 'L' : 'R'}`)); return [v.x, v.y, v.z]; }

/** Ступня в носке: пальцы угадываются под вязкой. */
const FOOT: Field = join(0.02, bone([0, 0.062, 0.03], [0, 0.062, -0.06], 0.049, 0.047), blob([0, 0.05, -0.098], [0.064, 0.036, 0.07]), bone([0, 0.09, 0.012], [0, 0.2, 0.012], 0.05, 0.051), ...[-0.038, -0.013, 0.012, 0.036].map((x, i) => blob([x, 0.043, -0.155 + i * 0.006], [0.0165, 0.021, 0.026])));
/** Сандалия на носок; у левой ноги из дырки торчит большой палец. */
function sandal(b: Body, side: -1 | 1, sock: Look, strap: Look, hole: boolean): void {
  const { s } = b, name = `foot${suf(side)}`, rot: P3 = [0, -side * 0.14, 0], at: P3 = [side * 0.01, -0.1, 0], place = { bone: name, at, rot }, pr = new Profile([{ y: 0.022, rx: 0.06, zf: 0.17, zb: 0.075, p: 2.3 }, { y: 0.06, rx: 0.066, zf: 0.17, zb: 0.078, p: 2.2 }, { y: 0.095, rx: 0.056, zf: 0.115, zb: 0.07, p: 2.1 }, { y: 0.135, rx: 0.05, zf: 0.05, zb: 0.064 }, { y: 0.2, rx: 0.05, zf: 0.04, zb: 0.064 }]);
  const rowsY = [0.026, 0.04, 0.054, 0.068, 0.086, 0.108, 0.14, 0.2], cols = 18, pos = new Float32Array((cols + 1) * rowsY.length * 3), uv = new Float32Array((cols + 1) * rowsY.length * 2);
  rowsY.forEach((y, j) => { pr.at(y); for (let i = 0; i <= cols; i++) { const a = ((i % cols) / cols) * Math.PI * 2 - Math.PI / 2, k = j * (cols + 1) + i, z = Math.sin(a); pos.set([Math.cos(a) * pr.rx, y, -z * (z >= 0 ? pr.zf : pr.zb)], k * 3); uv.set([i / cols, j / (rowsY.length - 1)], k * 2); } });
  const g = grid(pos, uv, cols + 1, rowsY.length, true);
  s.add(settle(g, { field: FOOT }), { ...sock, crumple: 0.5 }, place);
  s.add(loft([{ y: 0.0, rx: 0.076, zf: 0.182, zb: 0.096, p: 2.4 }, { y: 0.006, rx: 0.082, zf: 0.189, zb: 0.102, p: 2.4 }, { y: 0.014, rx: 0.082, zf: 0.189, zb: 0.102, p: 2.4 }, { y: 0.017, rx: 0.079, zf: 0.186, zb: 0.099, p: 2.4 }], { seg: 20, sub: 1, top: false, bottom: 0 }), rubbery('#2a1c14'), place);
  s.add(loft([{ y: 0.015, rx: 0.079, zf: 0.186, zb: 0.099, p: 2.4 }, { y: 0.018, rx: 0.0825, zf: 0.19, zb: 0.1025, p: 2.4 }, { y: 0.028, rx: 0.0825, zf: 0.19, zb: 0.1025, p: 2.4 }, { y: 0.032, rx: 0.078, zf: 0.184, zb: 0.098, p: 2.4 }], { seg: 20, sub: 1, top: 0, bottom: false }), teamLook, place);
  for (const [z, h, w] of [[-0.118, 0.085, 0.036], [-0.05, 0.118, 0.032]] as const) s.add(tape(FOOT, [[-0.074, 0.03, z], [-0.055, h * 0.72, z], [0, h, z], [0.055, h * 0.72, z], [0.074, 0.03, z]], w, 0.006, { steps: 9, across: 2 }), strap, { ...place, seam: (u, _v, W) => Math.min(u, 1 - u) * W });
  s.add(tape(FOOT, [[-0.06, 0.05, 0.0], [-0.05, 0.085, 0.045], [0, 0.095, 0.075], [0.05, 0.085, 0.045], [0.06, 0.05, 0.0]], 0.026, 0.006, { steps: 7, across: 1 }), strap, { ...place, seam: (u, _v, W) => Math.min(u, 1 - u) * W });
  s.add(ringGeo(0.0145, 0.0026, 4, 4), chrome, { bone: name, at: [at[0] + side * 0.061, -0.027, -0.05], rot: [0, side * 1.25, Math.PI / 4] });
  if (hole) { s.add(ball(9), skinned(flesh('#e8b08a')), { bone: name, at: [at[0] + 0.024, -0.053, -0.182], scale: [0.0185, 0.0175, 0.021], rot }); s.add(ball(6), skinned('#f4d9bd', 0.3), { bone: name, at: [at[0] + 0.022, -0.045, -0.196], scale: [0.0115, 0.0065, 0.0095], rot: [-0.45, 0, 0] }); s.add(ringGeo(0.0195, 0.0036, 14, 4), sock, { bone: name, at: [at[0] + 0.025, -0.054, -0.174], rot }); }
  footSolid(b, side, at, rot, 1, FOOT);
}
