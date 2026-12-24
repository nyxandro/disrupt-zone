/**
 * Тело Генеральной: лепится ростом с человека, на сцене — вшестеро больше (BOSS_K). Мундир с погонами, пояс-улыбка, туфли.
 * Лицо, причёска и кисти — в head.ts и hands.ts. Всё — одна сетка с косточками и один материал.
 */
import * as THREE from 'three';
import { BOSS_FRAME as B } from '../../../../../shared/story/levels/hr/mobs';
import { gBox } from '../../../../gfx/kit';
import { label } from '../../../mobs/people/atlas';
import { Person, SIDES, cloth, gold, leaf, star, suf, vinyl } from '../../../mobs/people/figure';
import type { FaceRest, FaceSpec } from '../../../mobs/people/face';
import { smooth, type Look, type SkinFn } from '../../../mobs/people/sculpt';
import { HeadShape, ball, cyl, loft, ringGeo, tube, type P3, type Ring } from '../../../mobs/people/shapes';
import { smile } from '../skins';
import { hands } from './hands';
import { head } from './head';
import { PIPING, SUIT, SUIT_DARK, dye, patch, type P2 } from './paint';

const TORSO: Ring[] = [
  { y: 0.9, rx: 0.19, zf: 0.145, zb: 0.165, p: 2.2 }, { y: 0.96, rx: 0.172, zf: 0.13, zb: 0.142, p: 2.2 }, { y: 1.05, rx: 0.142, zf: 0.112, zb: 0.112, p: 2.2 }, { y: 1.15, rx: 0.165, zf: 0.152, zb: 0.117, p: 2.2 },
  { y: 1.235, rx: 0.188, zf: 0.166, zb: 0.124, p: 2.3 }, { y: 1.325, rx: 0.19, zf: 0.12, zb: 0.12, p: 2.4 }, { y: 1.385, rx: 0.125, zf: 0.082, zb: 0.092, p: 2.2 }, { y: 1.41, rx: 0.078, zf: 0.07, zb: 0.076 },
];

export interface BossPlan { body: Person; face: FaceSpec; rest: FaceRest }
export function plan(): BossPlan {
  const b = new Person(B), { s, atlas } = b, T = new HeadShape(TORSO), abs: P3 = [0, -B.chest, 0];
  /** Деталь мундира в высотах от пола: гнётся вместе с тканью. */
  const on = (g: THREE.BufferGeometry, look: Look, region?: ReturnType<typeof atlas.add>, at: P3 = [0, 0, 0], rot?: P3, scale?: number | P3) => s.add(g, look, { bone: 'chest', at: [at[0], at[1] + abs[1], at[2]], skin: b.spineSkin, region, rot, scale });
  const suit = dye(SUIT, (p) => 0.72 + 0.28 * smooth(0.5, 1, p.y), 0.6), lining = vinyl('#7a1d4c', 0.5), shirt = cloth('#fff6ea', 0.7);

  const jacket = atlas.add(1000, 300, (g, w, h) => {
    g.fillStyle = SUIT; g.fillRect(0, 0, w, h); const c = w * 0.25, y = (v: number) => h * (1 - (v - 0.9) / 0.51);
    g.fillStyle = 'rgba(255,214,232,.30)'; for (let i = 0; i < 100; i++) g.fillRect(i * 10 + 3, 0, 1.6, h);
    // Тени под грудью и в талии, швы по фигуре.
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,170,205,.35)'); q.addColorStop(0.35, 'rgba(120,10,70,0)'); q.addColorStop(0.62, 'rgba(120,10,70,.34)'); q.addColorStop(0.8, 'rgba(120,10,70,.16)'); q.addColorStop(1, 'rgba(120,10,70,.38)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(140,16,78,.75)'; g.lineWidth = 4; for (const d of [-150, -84, 84, 150, 400, 600]) { const x = (c + d + w) % w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + Math.sign(d) * 16, h * 0.4, x - Math.sign(d) * 12, h * 0.6, x, h); g.stroke(); }
    // Рубашка в вырезе.
    g.fillStyle = '#fff6ea'; g.beginPath(); g.moveTo(c - 92, 0); g.lineTo(c + 92, 0); g.lineTo(c, y(1.13)); g.fill();
    // Спина: золотое шитьё.
    g.save(); g.translate(w * 0.75, h * 0.34); smile(g, 0, -34, 60, PIPING, 8); label(g, 'УЛЫБАЙСЯ', 0, 36, 46, PIPING, 270); label(g, 'ИЛИ УВОЛЕН', 0, 78, 34, PIPING, 250); g.restore();
  });
  on(loft(TORSO, { seg: 40, sub: 3, bottom: 0 }), cloth('#ffffff', 0.62), jacket);

  // Лацканы, кант, галстук-жабо.
  const lapel = dye('#ff77ab', (p) => 0.86 + 0.14 * smooth(1.12, 1.36, p.y), 0.35);
  for (const q of SIDES) {
    // Зритель видит −X справа, поэтому правый лацкан зеркалится перестановкой углов.
    const m = (x: number, y: number): P2 => [-q * x, y], z = (x: number, y: number, l = 0.011): P3 => [-q * x, y, T.front(x, y) - l];
    const pair = (a: P2, c: P2, d: P2, e: P2): [P2, P2, P2, P2] => (q > 0 ? [c, a, e, d] : [a, c, d, e]);
    on(patch(T, pair(m(0, 1.125), m(0.012, 1.135), m(0.062, 1.3), m(0.118, 1.268)), 0.007, 7, 9), lapel); on(patch(T, pair(m(0.062, 1.3), m(0.11, 1.284), m(0.06, 1.385), m(0.102, 1.345)), 0.0075, 6, 5), lapel);
    on(tube([z(0.004, 1.128), z(0.06, 1.2), z(0.12, 1.268), z(0.112, 1.286), z(0.108, 1.32), z(0.1, 1.348)], 0.0036, { seg: 5, steps: 22 }), gold);
    for (const [i, y] of [1.085, 1.02, 0.955].entries()) { const x = 0.05 - i * 0.004; on(ball(10), gold, undefined, [-q * x, y, T.front(x, y) - 0.002], undefined, [0.0125, 0.0125, 0.007]); on(ringGeo(0.0125, 0.0025, 14, 5), gold, undefined, [-q * x, y, T.front(x, y) - 0.002]); }
    // Клапаны карманов.
    on(patch(T, pair(m(0.075, 0.945), m(0.142, 0.958), m(0.073, 0.978), m(0.146, 0.99)), 0.007, 5, 3), dye(SUIT_DARK, () => 1)); on(tube([z(0.075, 0.944), z(0.11, 0.95), z(0.142, 0.957)], 0.003, { seg: 4, steps: 6 }), gold);
  }
  for (let i = 0; i < 3; i++) { const y = 1.352 - i * 0.036; on(loft([{ y: 0, rx: 0.012, zf: 0.01 }, { y: -0.026, rx: 0.034 - i * 0.003, zf: 0.014, zb: 0.008 }, { y: -0.052, rx: 0.044 - i * 0.004, zf: 0.017, zb: 0.008 }], { seg: 26, sub: 2, bottom: 0, top: 0, mod: (a, v) => 1 + 0.2 * Math.cos(a * 11 + i) * (1 - v) }), shirt, undefined, [0, y, T.front(0, y - 0.03) - 0.008], [0.12, 0, 0]); }
  on(ball(14), vinyl('#19c9b2', 0.12), undefined, [0, 1.358, T.front(0, 1.352) - 0.026], undefined, [0.019, 0.022, 0.011]); on(ringGeo(0.021, 0.0042, 20, 6), gold, undefined, [0, 1.358, T.front(0, 1.352) - 0.026], undefined, [1, 1.14, 1]);
  s.add(loft([{ y: -0.045, rx: 0.076, zf: 0.07, zb: 0.074 }, { y: 0.005, rx: 0.068, zf: 0.064, zb: 0.068 }, { y: 0.022, rx: 0.07, zf: 0.066, zb: 0.07 }], { seg: 24, sub: 2, top: false, bottom: false }), shirt, { bone: 'neck' });

  // Баска, пояс с пряжкой-улыбкой.
  on(loft([{ y: 0.845, rx: 0.232, zf: 0.192, zb: 0.225, p: 2.1 }, { y: 0.9, rx: 0.212, zf: 0.168, zb: 0.198, p: 2.1 }, { y: 0.965, rx: 0.178, zf: 0.137, zb: 0.15, p: 2.2 }, { y: 1.0, rx: 0.157, zf: 0.123, zb: 0.128, p: 2.2 }], { seg: 48, sub: 3, top: false, bottom: false, mod: (a, v) => 1 + 0.035 * Math.cos(a * 12) * (1 - v) }), suit);
  const hem: P3[] = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 6.283, k = 1 + 0.035 * Math.cos(a * 12); return [Math.cos(a) * 0.234 * k, 0.845, -Math.sin(a) * (Math.sin(a) > 0 ? 0.194 : 0.227) * k]; }); on(tube(hem, 0.0045, { seg: 5, steps: 72, closed: true }), gold);
  on(loft([{ y: 1.018, rx: 0.156, zf: 0.123, zb: 0.127, p: 2.2 }, { y: 1.025, rx: 0.154, zf: 0.122, zb: 0.125, p: 2.2 }, { y: 1.066, rx: 0.151, zf: 0.12, zb: 0.12, p: 2.2 }, { y: 1.072, rx: 0.148, zf: 0.118, zb: 0.117, p: 2.2 }], { seg: 36, sub: 1, top: false, bottom: false }), lining);
  const buckle = atlas.add(128, 96, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#ffe08a'); q.addColorStop(0.5, '#ffb52e'); q.addColorStop(1, '#ffd870'); g.fillStyle = q; g.fillRect(0, 0, w, h); smile(g, w / 2, h / 2, 40, '#7a1d4c', 9); });
  on(gBox(0.082, 0.062, 0.014, 0.012, 2), gold, undefined, [0, 1.045, -0.13]); on(leaf(0.072, 0.052), { color: '#ffffff', rough: 0.25, metal: 0.55 }, buckle, [0, 1.045, -0.1385]);

  // Награды, табличка, аксельбант.
  const RIB = ['#ff2f5e,#fff,#ff2f5e', '#19c9b2,#fff3dc,#19c9b2', '#ffc65a,#7a1d4c,#ffc65a', '#8a5cf0,#fff,#8a5cf0', '#3a8fd0,#ff9cc0,#3a8fd0'].map((c) => atlas.add(48, 48, (g, w, h) => c.split(',').forEach((x, i) => { g.fillStyle = x; g.fillRect((i * w) / 3, 0, w / 3 + 1, h); })));
  const MEDAL = ['♥', '0', '−1', '№1', ':)'].map((c) => atlas.add(64, 64, (g, w, h) => { g.fillStyle = '#ffc94a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9761a'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h / 2, 25, 0, 7); g.stroke(); label(g, c, w / 2, h / 2 + 2, 34, '#8a3a14', 44); }));
  for (let i = 0; i < 5; i++) { const x = 0.052 + i * 0.0225, y = 1.262 - (i > 2 ? 0.004 * (i - 2) : 0), zf = T.front(x, y) - 0.014, yaw = Math.atan2(T.front(x + 0.01, y) - T.front(x - 0.01, y), 0.02); on(gBox(0.019, 0.026, 0.004, 0.002, 1), cloth('#fff', 0.6), undefined, [x, y, zf + 0.002], [0, -yaw, 0]); on(leaf(0.0185, 0.0255), cloth('#ffffff', 0.55), RIB[i], [x, y, zf - 0.0015], [0, -yaw, 0]); on(cyl(0.0125, 0.0125, 0.004, 16), gold, undefined, [x, y - 0.028, zf], [Math.PI / 2, 0, yaw]); on(leaf(0.0205, 0.0205), { color: '#ffffff', rough: 0.3, metal: 0.4 }, MEDAL[i], [x, y - 0.028, zf - 0.0028], [0, -yaw, 0]); }
  const badge = atlas.add(210, 90, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.fillStyle = '#19c9b2'; g.fillRect(0, 0, w, 24); label(g, 'ГЕНЕРАЛЬНАЯ', w / 2, 46, 27, '#3a1846', 190); label(g, 'улыбка: обязательна', w / 2, 74, 15, '#c92d6e', 180); });
  { const x = -0.108, y = 1.245, z = T.front(x, y) - 0.0165, yaw = -0.42; on(gBox(0.078, 0.036, 0.005, 0.004, 1), gold, undefined, [x, y, z + 0.0035], [0, yaw, 0]); on(leaf(0.073, 0.031), { color: '#ffffff', rough: 0.35 }, badge, [x, y, z], [0, yaw, 0]); }
  for (const [d, r] of [[0, 0.0052], [0.02, 0.0042]] as const) { const at = (x: number, y: number, l: number): P3 => [-x, y - d, T.front(x, y - d) - l]; on(tube([[-0.176, 1.355, -0.045], at(0.15, 1.29, 0.02), at(0.115, 1.19 - d, 0.02), at(0.06, 1.16 - d, 0.016), at(0.045, 1.095, 0.014)], (t) => r * (1 + 0.18 * Math.sin(t * 90)), { seg: 6, steps: 44 }), gold); }

  // Погоны с бахромой: сидят на плече поверх рукава.
  const brocade = atlas.add(96, 96, (g, w, h) => { g.fillStyle = '#ffc94a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e09a2c'; g.lineWidth = 3; for (let i = -10; i < 20; i++) { g.beginPath(); g.moveTo(i * 10, 0); g.lineTo(i * 10 + 40, h); g.moveTo(i * 10 + 40, 0); g.lineTo(i * 10, h); g.stroke(); } });
  for (const q of SIDES) {
    const at: P3 = [q * 0.236, 1.418, 0], rot: P3 = [0, 0, -q * 0.2];
    on(loft([{ y: 0, rx: 0.088, zf: 0.066, p: 3.2 }, { y: 0.017, rx: 0.086, zf: 0.064, p: 3.2 }], { seg: 32, sub: 1, top: 0.006, bottom: 0 }), { color: '#ffffff', rough: 0.35, metal: 0.45 }, brocade, at, rot);
    for (let i = 0; i < 24; i++) { const a = (i / 23 - 0.5) * 3.7, x = Math.cos(a) * 0.082, z = Math.sin(a) * 0.066, L = 0.05 + 0.012 * Math.cos(a); on(cyl(0.0052, 0.0046, L, 5, true), i % 2 ? gold : { color: '#ffdb80', rough: 0.3, metal: 0.6 }, undefined, [at[0] + q * x, at[1] - L / 2 - x * 0.2 + 0.004, z]); }
    for (let i = 0; i < 3; i++) on(star(), { color: '#fff6d8', rough: 0.2, metal: 0.35, glow: 0.25 }, undefined, [at[0] + q * (i - 1) * 0.044, at[1] + 0.026 - (i - 1) * 0.009, 0], [Math.PI / 2 - 0.2, 0, 0], 0.017);
  }

  // Юбка-карандаш тянется за коленями, чулки, туфли с красной подошвой.
  const skirt: SkinFn = (p) => ['hips', p.x < 0 ? 'hipL' : 'hipR', smooth(0.9, 0.58, p.y) * 0.88];
  b.torso([{ y: 0.5, rx: 0.158, zf: 0.11, zb: 0.114, p: 2.6 }, { y: 0.6, rx: 0.17, zf: 0.12, zb: 0.124, p: 2.4 }, { y: 0.74, rx: 0.182, zf: 0.134, zb: 0.153, p: 2.2 }, { y: 0.93, rx: 0.17, zf: 0.126, zb: 0.146, p: 2.2 }], dye(SUIT_DARK, (p) => 0.7 + 0.3 * smooth(0.5, 0.7, p.y), 0.6), { seg: 30, sub: 3, top: false, bottom: 0, skin: skirt });
  b.torso([{ y: 0.497, rx: 0.161, zf: 0.113, zb: 0.117, p: 2.6 }, { y: 0.516, rx: 0.1615, zf: 0.1135, zb: 0.1175, p: 2.6 }], gold, { seg: 30, sub: 1, top: false, bottom: false, skin: skirt });
  // Стрелка сзади и ромбики по бокам — чулки не гладкие даже издали.
  const stocking = dye('#8a4a80', (p) => (0.82 + 0.18 * smooth(0.1, 0.4, p.y)) * (Math.abs(Math.abs(p.x) - 0.085) < 0.006 && p.z > 0.02 ? 0.55 : 1 + 0.16 * Math.max(0, Math.sin(p.y * 92 + p.x * 70) * Math.sin(p.y * 92 - p.x * 70))), 0.4), shoe = vinyl('#e8123f', 0.14), sole = vinyl('#7a0f2c', 0.4);
  const sleeve: Look = dye(SUIT, (p) => 0.78 + 0.22 * smooth(0.68, 0.8, p.y) * smooth(1.42, 1.3, p.y), 0.6);
  for (const side of SIDES) {
    const k = suf(side), bone = `foot${k}`;
    b.limb('leg', side, [[-0.24, 0.066], [-0.33, 0.064], [-0.4, 0.058], [-0.5, 0.064], [-0.62, 0.047], [-0.76, 0.037]], stocking, { top: 0, seg: 18, sub: 3 });
    // Лодочка с открытым подъёмом: ступня в чулке, острый нос, золотая шпилька.
    s.add(loft([{ y: -0.12, rx: 0.036, zf: 0.135, zb: 0.02 }, { y: -0.095, rx: 0.037, zf: 0.108, zb: 0.05 }, { y: -0.055, rx: 0.036, zf: 0.056, zb: 0.054 }, { y: 0.012, rx: 0.037, zf: 0.038, zb: 0.046 }], { seg: 20, sub: 3, top: false, bottom: 0 }), stocking, { bone });
    s.add(loft([{ y: -0.133, rx: 0.044, zf: 0.186, zb: -0.02, p: 1.9 }, { y: -0.126, rx: 0.049, zf: 0.19, zb: 0.0, p: 1.9 }], { seg: 28, sub: 1, top: 0, bottom: 0 }), sole, { bone });
    s.add(loft([{ y: -0.126, rx: 0.049, zf: 0.19, zb: 0.0, p: 1.9 }, { y: -0.114, rx: 0.052, zf: 0.186, zb: 0.03, p: 1.9 }, { y: -0.098, rx: 0.046, zf: 0.162, zb: 0.062, p: 2 }, { y: -0.086, rx: 0.041, zf: 0.118, zb: 0.07, p: 2 }], { seg: 28, sub: 3, top: false, bottom: 0 }), shoe, { bone });
    s.add(loft([{ y: -0.1, rx: 0.038, zf: 0.0, zb: 0.066 }, { y: -0.06, rx: 0.038, zf: 0.0, zb: 0.068 }, { y: -0.034, rx: 0.036, zf: 0.0, zb: 0.062 }], { seg: 20, sub: 2, top: false, bottom: false, mod: (a) => 1 + 0.02 * Math.cos(a) }), shoe, { bone });
    s.add(star(), { color: '#ffd86a', rough: 0.2, metal: 0.5, glow: 0.2 }, { bone, at: [0, -0.093, -0.128], rot: [-0.95, 0, 0], scale: 0.024 });
    s.add(cyl(0.02, 0.0085, 0.108, 14), gold, { bone, at: [0, -0.082, 0.062], rot: [-0.1, 0, 0] }); s.add(ringGeo(0.044, 0.006, 24, 6), shoe, { bone, at: [0, 0.0, 0.004], rot: [Math.PI / 2, 0, 0] }); s.add(ball(8), gold, { bone, at: [side * 0.045, 0.0, 0], scale: 0.0105 });
    // Рукав с пышным плечом, манжета, запонка.
    const y = B.elbowY, arm: SkinFn = (p) => [`shoulder${k}`, `elbow${k}`, smooth(y + 0.07, y - 0.07, p.y)];
    s.add(loft([{ y: 0.035, rx: 0.06, zf: 0.062 }, { y: 0, rx: 0.084, zf: 0.084 }, { y: -0.07, rx: 0.09, zf: 0.09 }, { y: -0.16, rx: 0.066, zf: 0.066 }, { y: -0.3, rx: 0.056, zf: 0.056 }, { y: -0.4, rx: 0.056, zf: 0.056 }, { y: -0.52, rx: 0.052, zf: 0.053 }, { y: -0.64, rx: 0.055, zf: 0.057 }], { seg: 22, sub: 2, top: 0.03, bottom: 0, mod: (a, v) => 1 + 0.03 * Math.cos(a * 8) * smooth(0.55, 0.95, v) }), sleeve, { bone: `shoulder${k}`, skin: arm });
    const cuff = (r: number, y0: number, h: number, look: Look) => s.add(loft([{ y: y0 - h, rx: r * 1.04, zf: r * 1.08 }, { y: y0, rx: r, zf: r * 1.04 }], { seg: 24, sub: 1, top: 0, bottom: 0 }), look, { bone: `elbow${k}` });
    cuff(0.0605, -0.2, 0.085, dye(SUIT_DARK, () => 1)); for (const d of [0.012, 0.03, 0.048]) cuff(0.0635, -0.2 - d, 0.009, gold); cuff(0.052, -0.285, 0.024, shirt); s.add(ball(8), vinyl('#19c9b2', 0.1), { bone: `elbow${k}`, at: [side * 0.055, -0.298, 0], scale: [0.006, 0.0095, 0.0095] });
  }

  hands(b);
  const { face, rest } = head(b);
  return { body: b, face, rest };
}
