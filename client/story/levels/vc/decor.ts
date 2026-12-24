/** Неподвижные украшения казино, которых нет в столкновениях: своды, купол, чаша рулетки, балясины, ферма ямы, рисунки на полу. */
import * as THREE from 'three';
import { FENCES } from '../../../../shared/story/levels/vc/plan';
import { HALL, PIT, PITCH, SHAFT, TANK, WHEEL } from '../../../../shared/story/levels/vc/layout';
import { NOTCHES } from '../../../../shared/story/levels/vc/rooms';
import { canvasTexture } from '../../../gfx/kit';
import { Quads } from '../../../world/factoryBuild';
import type { Decor } from '../../../world/looks/types';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { FAT, HAND, block, icon, line, poop, text, type G } from '../../../world/props/paint';
import { bullFace } from './art';
import { roomAt } from './cull';
import { star } from './ink';
import { C, X90, Z90, bulb, coin, gold, heap, hoop, raw, rod, sunburst, torus, turn } from './props/kit';

/** Кессонный потолок: лаковое поле, золотые балки, плафон в каждой клетке; hole — где вырезан проём. */
function coffers(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, step: number, field: string, inner: string, glow: string, hole?: readonly [number, number, number, number]) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
  const cut = (x: number, z: number) => hole && x > hole[0] && x < hole[2] && z > hole[1] && z < hole[3];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz; if (cut(x, z)) continue;
    raw(b, sx, 0.1, sz, field, x, y + 0.5, z); b.box(sx * 0.7, 0.14, sz * 0.7, inner, x, y + 0.42, z, { c: 0.05, f: 'gloss' });
    if ((i + j) % 2) { hoop(b, sx * 0.2, 0.05, C.gold, x, y + 0.33, z, { r: X90 }, 14); b.lamp(rod(sx * 0.17, sx * 0.17, 0.05, 14), glow, 1.5, x, y + 0.33, z); } else for (let k = 0; k < 4; k++) b.box(sx * 0.5, 0.05, 0.07, C.gold, x, y + 0.34, z, { r: [0, k * 0.785, 0], f: 'metal', c: 0 });
  }
  const beam = (a: number, c: number, at: number, along: 'x' | 'z') => { const L = c - a, m = (a + c) / 2; if (L < 0.1) return; if (along === 'x') { b.box(L, 0.42, 0.34, C.walnut, m, y + 0.2, at, { c: 0.04, f: 'gloss' }); gold(b, L, 0.06, 0.4, m, y - 0.02, at); } else { b.box(0.34, 0.42, L, C.walnut, at, y + 0.2, m, { c: 0.04, f: 'gloss' }); gold(b, 0.4, 0.06, L, at, y - 0.02, m); } };
  for (let i = 0; i <= nx; i++) { const x = x0 + i * sx; if (hole && x > hole[0] + 0.1 && x < hole[2] - 0.1) { beam(z0, hole[1], x, 'z'); beam(hole[3], z1, x, 'z'); } else beam(z0, z1, x, 'z'); }
  for (let j = 0; j <= nz; j++) { const z = z0 + j * sz; if (hole && z > hole[1] + 0.1 && z < hole[3] - 0.1) { beam(x0, hole[0], z, 'x'); beam(hole[2], x1, z, 'x'); } else beam(x0, x1, z, 'x'); }
}
/** Витражный купол изнутри: рёбра, пояса, матовые дольки, фонарь на макушке. */
function dome(b: Builder, x: number, y: number, z: number, R: number, H: number, ribs: number, bands: readonly string[], k: number) {
  const N = 6, at = (i: number): [number, number] => { const a = (i / N) * Math.PI * 0.46; return [R * Math.cos(a), H * Math.sin(a) * 1.02]; };
  for (let i = 0; i < N; i++) { const [r0, y0] = at(i), [r1, y1] = at(i + 1), c = bands[i % bands.length]!; const g = F.form(`vc-dome${R},${H},${ribs},${i}`, () => new THREE.CylinderGeometry(r1, r0, y1 - y0, ribs, 1, true).scale(-1, 1, 1)); if (i % 2) b.lamp(g, c, k, x, y + (y0 + y1) / 2, z); else b.add(g, c, x, y + (y0 + y1) / 2, z, { f: 'gloss' }); hoop(b, r0, 0.1, C.gold, x, y + y0, z, { r: X90 }, ribs * 2); }
  for (let i = 0; i < ribs; i++) { const a = (i / ribs) * Math.PI * 2; b.tube(Array.from({ length: N + 1 }, (_, j) => { const [r, h] = at(j); return [x + Math.sin(a) * r * 0.99, y + h, z + Math.cos(a) * r * 0.99] as const; }), 0.09, C.gold, { seg: 12, rad: 4, f: 'metal' }); }
  const [rt, yt] = at(N); b.lamp(rod(rt, rt, 0.1, 18), '#fff0c4', 2.2, x, y + yt + 0.05, z); hoop(b, rt, 0.16, C.gold, x, y + yt, z, { r: X90 }, 24);
}

function balusters(b: Builder, room: number) {
  const g = F.turn([[0.07, 0], [0.035, 0.14], [0.085, 0.36], [0.03, 0.62], [0.06, 0.78]], 7);
  for (const f of FENCES) { const m = (f.from + f.to) / 2; if (roomAt(f.along === 'x' ? m : f.at, f.along === 'x' ? f.at : m) !== room) continue; const n = Math.max(1, Math.round((f.to - f.from) / 0.44)); for (let i = 0; i < n; i++) { const v = f.from + ((i + 0.5) * (f.to - f.from)) / n; b.add(g, i % 6 === 3 ? C.gold : C.cream, f.along === 'x' ? v : f.at, f.y + 0.16, f.along === 'x' ? f.at : v, { f: i % 6 === 3 ? 'metal' : 'gloss' }); } }
}

function hall(b: Builder) {
  const { x0, x1, z0, z1, h } = HALL, cx = -46, cz = 18.6, r = 9;
  coffers(b, x0, z0, x1, z1, h, 5, C.dark, C.wine, C.lamp, [-56, 9, -36, 29]);
  for (const [w, d, x, z] of [[20, 2, cx, 9.4], [20, 1.4, cx, 28.4], [2, 20, -55.6, 19], [2, 20, -36.4, 19]] as const) raw(b, w, 0.5, d, C.pine, x, h + 0.3, z); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(6, 0.4, 6, C.pine, cx + s * 9.2, h + 0.36, cz + q * 9.2, { r: [0, Math.PI / 4, 0], c: 0.05, f: 'gloss' });
  hoop(b, r + 0.2, 0.32, C.gold, cx, h + 0.05, cz, { r: X90 }, 56); dome(b, cx, h + 0.1, cz, r, 5, 20, [C.emer, '#ffc46a', C.pine, '#7fe8b8', C.emer, '#ffd98a'], 1.0);
  // Аквариум: дно из монет, кораллы, затонувший офис.
  const zc = (TANK.z0 + TANK.z1) / 2; for (let i = 0; i < 6; i++) heap(b, 1.6 + (i % 3) * 0.5, 0.7 + (i % 2) * 0.5, 15, i, -69.6 + (i % 2) * 1.4, TANK.y0 + 0.02, TANK.z0 + 2.2 + i * 4.2);
  for (let i = 0; i < 13; i++) { const z = TANK.z0 + 1.2 + i * 1.95, x = -70.8 + ((i * 7) % 5) * 0.7, c = [C.rose, '#ff9a5a', C.leaf, '#b06ae0'][i % 4]!, H = 1.2 + ((i * 5) % 4) * 0.8; for (let k = 0; k < 4; k++) b.tube([[x, TANK.y0, z], [x + Math.sin(k * 1.6) * 0.3, TANK.y0 + H * 0.5, z + Math.cos(k * 1.6) * 0.3], [x + Math.sin(k * 1.6 + 0.6) * 0.7, TANK.y0 + H, z + Math.cos(k * 1.6 + 0.6) * 0.6]], 0.14, c, { seg: 8, rad: 7, f: 'gloss' }); for (let k = 0; k < 4; k++) b.puff(0.4, 0.34, 0.4, c, x + Math.sin(k * 1.6 + 0.6) * 0.7, TANK.y0 + H, z + Math.cos(k * 1.6 + 0.6) * 0.6, { p: 2, seg: 3, f: 'gloss' }); if (i % 3 === 0) b.puff(1.3, 0.8, 1.2, C.rose, x + 0.9, TANK.y0 + 0.3, z + 0.8, { p: 2.2, seg: 4, f: 'gloss' }); }
  b.in(-69.6, TANK.y0 + 0.3, zc + 1, [0.1, 0.5, -0.14], () => { b.box(1.8, 0.1, 0.9, C.oak, 0, 0.8, 0, { c: 0.02 }); for (const s of [-1, 1]) b.box(0.1, 0.8, 0.8, C.oak, s * 0.8, 0.4, 0, { c: 0 }); b.box(0.8, 0.5, 0.06, C.black, 0, 1.15, 0, { c: 0.02 }); b.lamp(F.quad(0.7, 0.4), C.cyan, 1.6, 0, 1.15, 0.035); });
  for (const z of [TANK.z0 - 0.3, TANK.z1 + 0.3]) b.cyl(0.42, 0.42, 10.4, C.gold, x0 + 0.42, 5.6, z, { seg: 18, f: 'metal' }); b.box(0.7, 0.5, 26, C.gold, x0 + 0.3, 0.62, zc, { f: 'metal', c: 0.06 }); b.box(0.7, 0.5, 26, C.gold, x0 + 0.3, 10.62, zc, { f: 'metal', c: 0.06 }); for (let i = 0; i < 9; i++) b.in(x0 + 0.68, 10.9, TANK.z0 + 1.4 + i * 2.78, [0, Math.PI / 2, 0], () => sunburst(b, 7, 0.1, 1.3, 1.9, 0, 0, 0, C.gold, 0.09));
  // Гирлянда лампочек вокруг портала и по краю балкона.
  for (let i = 0; i < 34; i++) { const x = -52 + i * 0.364; if (x > -40) break; bulb(b, i % 2 ? C.lamp : '#ff9a5a', 2, 0.06, x, 5.34, z0 + 0.3); } for (const x of [-49.3, -42.7]) for (let i = 0; i < 13; i++) bulb(b, i % 2 ? C.lamp : '#ff9a5a', 2, 0.06, x, 0.4 + i * 0.4, z0 + 0.3);
  b.lamp(F.box(0.05, 0.05, 30, 0), C.lamp, 1.7, HALL.gallery - 0.02, HALL.up - 0.46, 20); for (const [a, c] of [[x0 + 0.3, -52.2], [-39.8, HALL.gallery]] as const) b.lamp(F.box(c - a, 0.05, 0.05, 0), C.lamp, 1.7, (a + c) / 2, HALL.up - 0.46, HALL.land - 0.02);
}

function pitch(b: Builder) {
  const { x0, x1, z1, h, front, sx0, sx1, arch, stage } = PITCH; coffers(b, x0, front - 0.4, x1, z1, h, 5, C.pine, C.dark, C.lamp);
  // Козырёк суфлёра, лампы рампы, лучи над аркой.
  for (let i = 0; i < 21; i++) { const x = sx0 + 0.7 + i * 1.03; b.in(x, stage + 0.02, front - 0.42, [0, 0, 0], () => { b.puff(0.44, 0.34, 0.3, C.gold, 0, 0.1, 0.08, { p: 2.4, seg: 2, f: 'metal' }); b.lamp(F.puff(0.2, 0.2, 0.14, 2.2, 1), '#fff0c8', 2.6, 0, 0.12, -0.1); }); }
  b.in(-46, arch + 0.2, front + 0.14, [0, 0, 0], () => sunburst(b, 21, 1.2, 5.0, 2.7, 0, 0.4, 0, C.gold, 0.2)); b.in(-46, arch + 0.5, front + 0.3, [0, 0, 0], () => { b.puff(2.2, 1.7, 0.5, C.gold, 0, 0.5, 0, { p: 2.4, seg: 4, f: 'metal' }); b.puff(1.2, 1.0, 0.4, C.rose, 0, 0.5, 0.2, { p: 2.2, seg: 3, f: 'gloss' }); });
  // Фермы с прожекторами.
  for (const z of [-27.6, -36]) { for (const [y, o] of [[8.5, 0], [8.1, 0.25], [8.1, -0.25]] as const) b.cyl(0.05, 0.05, sx1 - sx0, C.gun, -46, y, z + o, { r: Z90, seg: 6, f: 'metal', c: 0 }); for (let i = 0; i < 22; i++) b.tube([[sx0 + i, 8.1, z - 0.25], [sx0 + i + 0.5, 8.5, z], [sx0 + i + 1, 8.1, z + 0.25]], 0.025, C.gun, { seg: 4, rad: 4, f: 'metal' }); }
  raw(b, sx1 - sx0, 0.2, front - PITCH.z0, C.ink, -46, 10.2, (front + PITCH.z0) / 2); for (const s of [-1, 1]) raw(b, 9, 0.2, front - PITCH.z0, C.ink, s > 0 ? -30.5 : -61.5, 10.2, (front + PITCH.z0) / 2);
  // Рамка экрана.
  for (const [w, hh, x, y] of [[19.8, 0.24, -46, 0.16], [19.8, 0.24, -46, 8.02], [0.24, 8, -55.7, 4.1], [0.24, 8, -36.3, 4.1]] as const) gold(b, w, hh, 0.3, x, y, -43.6, { c: 0.06 });
  for (let i = 0; i < PITCH.tiers; i++) b.lamp(F.box(38, 0.03, 0.03, 0), '#ff9a5a', 1.7, -46, -PITCH.drop * (i + 1) + 0.02, PITCH.foyer - i * PITCH.deep - 0.02);
}

/** Где по кругу чаши что: 2 — высокая ложа, 1 — край террасы, 0 — проход. */
export function rimAt(a: number): 0 | 1 | 2 {
  const { x, z, r } = WHEEL, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (NOTCHES.some((n) => px > n[0] - 0.4 && px < n[2] + 0.4 && pz > n[1] - 0.4 && pz < n[3] + 0.4)) return 0;
  return (px < x - 3.6 && pz < z - 3.5) || (px > x + 3.6 && pz > z + 3.5) ? 1 : 2;
}
/** Боковина ложи со стороны террасы: шёлковые панно в золоте, веера, полоска света под карнизом. rot: 0 — лицом на юг, 1 — на восток, 2 — на север, 3 — на запад. */
function flank(b: Builder, x: number, z: number, rot: number, L: number) {
  const n = Math.round(L / 2.6), w = L / n, H = WHEEL.rim; b.in(x, 0, z, [0, rot * Math.PI / 2, 0], () => {
    raw(b, L, 0.3, 0.12, C.ink, 0, 0.15, 0.05); gold(b, L, 0.07, 0.16, 0, 0.33, 0.06, { c: 0 }); b.box(L, 0.42, 0.5, C.walnut, 0, H - 0.18, 0.16, { c: 0.04, f: 'gloss' }); gold(b, L, 0.08, 0.56, 0, H - 0.42, 0.17, { c: 0 }); b.lamp(F.box(L, 0.04, 0.04, 0), C.lamp, 1.8, 0, H - 0.5, 0.36);
    for (let i = 0; i < n; i++) b.in((i + 0.5) * w - L / 2, 0, 0, [0, 0, 0], () => { gold(b, w - 0.34, 2.86, 0.06, 0, 1.94, 0.04, { c: 0 }); b.box(w - 0.5, 2.7, 0.08, i % 2 ? C.dark : C.wine, 0, 1.94, 0.06, { c: 0.03, f: 'soft' }); sunburst(b, 9, 0.24, 1.5, 1.9, 0, 0.84, 0.11, C.gold, 0.07); sunburst(b, 5, 0.18, 0.86, 1.4, 0, 0.84, 0.14, '#ffd97a', 0.05); b.puff(0.4, 0.4, 0.14, C.emer, 0, 0.84, 0.13, { p: 2.1, seg: 3, f: 'gloss' }); });
  });
}
function wheel(b: Builder) {
  const { x, z, r, y, rim, h } = WHEEL, N = 80, W = (Math.PI * 2 * r) / N + 0.03;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2, k = rimAt(a); if (!k) continue; const top = k === 2 ? rim : 0, next = Math.min(rimAt(a - 6.283 / N), rimAt(a + 6.283 / N)), deep = k === 1 || !next ? 0.4 : 1.5;
    b.in(x + Math.sin(a) * (r + 0.02), 0, z + Math.cos(a) * (r + 0.02), [0, a, 0], () => {
      b.box(W, 0.5, 0.16, i % 2 ? C.rose : C.black, 0, y + 0.25, 0, { c: 0, f: 'gloss' }); raw(b, W, top - y - 0.5, 0.12, C.emer, 0, (top + y + 0.5) / 2, 0.02, { f: 'gloss' }); gold(b, W, 0.07, 0.2, 0, y + 0.54, -0.02, { c: 0 }); gold(b, 0.12, top - y - 0.5, 0.2, -W / 2, (top + y + 0.5) / 2, -0.03, { c: 0 });
      b.box(W + 0.03, 0.14, deep, C.walnut, 0, top + 0.02, deep / 2 - 0.13, { c: 0, f: 'gloss' }); gold(b, W + 0.02, 0.1, 0.14, 0, top + 0.06, -0.12, { c: 0 }); b.lamp(F.box(W, 0.035, 0.03, 0), k === 2 ? C.lamp : '#ff8a5a', 1.8, 0, top - 0.07, -0.08);
      if (k === 2) { if (i % 2) { sunburst(b, 5, 0.1, 1.5, 1.0, 0, y + 1.5, -0.08, C.gold, 0.07); bulb(b, i % 4 === 1 ? C.red : C.green, 2, 0.07, 0, y + 1.5, -0.1); } b.cyl(0.05, 0.06, 0.9, C.gold, 0, rim + 0.5, 0.5, { seg: 6, f: 'metal', c: 0 }); b.box(W + 0.05, 0.09, 0.14, C.rose, 0, rim + 0.98, 0.5, { c: 0, f: 'gloss' }); }
    });
  }
  flank(b, -3.6, -39.8, 3, 8); flank(b, -21.8, -21.3, 2, 8); flank(b, 3.6, 3.8, 1, 8); flank(b, 21.8, -14.3, 0, 8);
  // Башня ступицы: ярусы, лампы, на макушке — золотой знак процента.
  turn(b, [[1.95, -0.8], [2.0, -0.6], [1.7, -0.3], [1.4, 0.4], [1.55, 0.7], [1.25, 1.2], [1.12, 3.2], [1.4, 3.6], [1.12, 4.2], [1.1, 6.1], [1.3, 6.6], [0.6, 7.4], [0.2, 8.4]], C.gold, x, 0, z, { seg: 28, f: 'metal' }); for (const [R, hh, c] of [[1.58, 0.72, C.rose], [1.43, 3.62, C.emer], [1.33, 6.62, C.rose]] as const) hoop(b, R, 0.1, c, x, hh, z, { r: X90, f: 'gloss' }, 28); for (const [R, hh, n] of [[1.69, 0.72, 14], [1.54, 3.62, 12], [1.44, 6.62, 10]] as const) for (let i = 0; i < n; i++) bulb(b, i % 2 ? C.lamp : C.red, 2.4, 0.07, x + Math.sin((i / n) * 6.283) * R, hh, z + Math.cos((i / n) * 6.283) * R);
  // Эмаль с золотыми рёбрами в два яруса, между рёбрами — веера.
  for (const [y0, y1, R, c, n] of [[1.12, 3.3, 1.27, C.wine, 12], [4.12, 6.2, 1.17, C.emer, 12]] as const) { b.cyl(R, R, y1 - y0, c, x, (y0 + y1) / 2, z, { seg: 24, c: 0, f: 'gloss' }); for (let i = 0; i < n; i++) b.in(x, (y0 + y1) / 2, z, [0, (i / n) * Math.PI * 2, 0], () => { gold(b, 0.1, y1 - y0, 0.1, 0, 0, R, { c: 0 }); if (i % 2) sunburst(b, 5, 0.1, 0.9, 0.7, Math.sin(0.26) * R, (y0 - y1) / 2 + 0.1, Math.cos(0.26) * R + 0.02, '#ffd97a', 0.05); }); }
  for (let i = 0; i < 4; i++) b.in(x, 1.6, z, [0, i * Math.PI / 2 + 0.785, 0], () => { b.cyl(0.12, 0.16, 2.6, C.gold, 0, 0, 1.6, { r: X90, seg: 10, f: 'metal' }); b.puff(0.62, 0.62, 0.62, i % 2 ? C.rose : C.emer, 0, 0, 3.0, { p: 2.1, seg: 4, f: 'gloss' }); });
  coffers(b, WHEEL.x0, WHEEL.z0, WHEEL.x1, WHEEL.z1, h - 1.4, 5.2, C.pine, C.dark, C.lamp, [-21, -39, 21, 3]);
  hoop(b, 21.2, 0.4, C.gold, x, h - 1.4, z, { r: X90 }, 72); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(12, 0.5, 12, C.dark, x + s * 21.4, h - 0.9, z + q * 21.4, { r: [0, Math.PI / 4, 0], c: 0 }); dome(b, x, h - 1.3, z, 21, 7.4, 28, ['#5c1428', '#c9862e', '#43101f', '#e0a040', '#5c1428', '#ffd08a'], 0.62);
}

function pit(b: Builder) {
  const { x0, x1, z0, z1, h, cx, cz } = PIT; coffers(b, x0, z0, x1, z1, h, 6.5, C.dark, '#2c2440', C.lamp);
  // Подвесное кольцо: ферма с прожекторами и золотые стрелы вверх.
  for (const [R, y] of [[13, 17.4], [13, 16.6], [12.2, 17]] as const) b.add(torus(R, 0.12, 64, 6), C.gold, cx, y, cz, { r: X90, f: 'metal' }); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); b.tube([[cx + s * 13, 16.6, cz + c * 13], [cx + s * 12.2, 17, cz + c * 12.2], [cx + s * 13, 17.4, cz + c * 13]], 0.05, C.brass, { seg: 4, rad: 4, f: 'metal' }); if (i % 2) { b.cyl(0.2, 0.3, 0.5, C.black, cx + s * 12.6, 16.3, cz + c * 12.6, { seg: 12, f: 'gloss' }); b.lamp(rod(0.24, 0.24, 0.05, 12), '#fff0c8', 3, cx + s * 12.6, 16.03, cz + c * 12.6); } if (i % 8 === 0) b.cyl(0.05, 0.05, h - 17.4, C.gold, cx + s * 13, (h + 17.4) / 2, cz + c * 13, { seg: 6, f: 'metal' }); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, R = 7; b.in(cx + Math.sin(a) * R, 17.4, cz + Math.cos(a) * R, [0, a, 0], () => { b.cyl(0.2, 0.2, 3.4, i % 2 ? C.leaf : C.gold, 0, 0.2, 0, { seg: 4, f: 'metal' }); b.add(F.form('vc-arrow', () => new THREE.ConeGeometry(0.62, 1.1, 4)), i % 2 ? C.leaf : C.gold, 0, 2.3, 0, { f: 'metal' }); b.cyl(0.03, 0.03, 4, C.brass, 0, 4.6, 0, { seg: 5 }); }); }
  // Зрители под потолком: ряд лож с силуэтами.
  for (const [ax, at, from, to, r] of [['x', z0 + 0.4, x0 + 3, x1 - 3, 0], ['x', z1 - 0.4, x0 + 3, x1 - 3, Math.PI], ['z', x1 - 0.4, z0 + 3, z1 - 3, -Math.PI / 2]] as const) { const n = Math.round((to - from) / 5.2); for (let i = 0; i < n; i++) { const v = from + ((i + 0.5) * (to - from)) / n, p = ax === 'x' ? [v, at] : [at, v]; b.in(p[0]!, 13.4, p[1]!, [0, r, 0], () => { b.box(4.2, 0.3, 1.2, C.gold, 0, 0, 0.3, { c: 0.05, f: 'metal' }); b.box(4.2, 0.8, 0.16, C.wine, 0, 0.5, 0.8, { c: 0.04, f: 'gloss' }); raw(b, 3.8, 2.4, 0.06, '#140a14', 0, 1.5, -0.14); b.add(F.form('vc-loge', () => new THREE.TorusGeometry(1.9, 0.16, 6, 20, Math.PI)), C.gold, 0, 1.6, 0.1, { f: 'metal' }); for (let k = 0; k < 4; k++) { const x = -1.35 + k * 0.9; b.puff(0.62, 0.8, 0.4, [C.black, C.wine, '#3a4a7a'][(i + k) % 3]!, x, 0.95, 0.3, { p: 2.8, seg: 2, f: 'gloss' }); b.puff(0.34, 0.4, 0.34, (i + k) % 3 ? C.cream : C.gold, x, 1.56, 0.3, { p: 2.3, seg: 2, f: 'gloss' }); if ((i + k) % 2) b.cyl(0.17, 0.18, 0.24, C.ink, x, 1.84, 0.3, { seg: 10 }); } b.lamp(F.box(4, 0.04, 0.04, 0), C.lamp, 1.8, 0, 0.12, 0.92); }); } }
  for (const [x, z] of [[x0 + 0.9, z0 + 0.9], [x1 - 0.9, z0 + 0.9], [x1 - 0.9, z1 - 0.9]] as const) { b.cyl(0.9, 1.1, 29.4, C.gold, x, PIT.y + 14.8, z, { seg: 14, f: 'metal' }); for (const y of [-4, 2, 8, 14, 20]) hoop(b, 1.1, 0.16, C.wine, x, y, z, { r: X90, f: 'gloss' }, 20); }
}
function shaft(b: Builder) {
  // Рельсы, по которым ездят люстры, и водопад монет в углу.
  for (const z of SHAFT.lines) { b.box(33, 0.3, 0.4, C.gold, -2, SHAFT.h - 0.75, z, { c: 0.05, f: 'metal' }); for (let x = -17; x < 14; x += 3) b.cyl(0.08, 0.08, 0.4, C.brass, x, SHAFT.h - 0.5, z, { seg: 6, f: 'metal' }); }
  for (let i = 0; i < 9; i++) heap(b, 2.4 + (i % 3) * 1.1, 1.6 + (i % 4) * 0.9, 24, i, -14 + (i % 5) * 6, SHAFT.bottom, 20 + Math.floor(i / 5) * 15 + (i % 2) * 4); for (const [x, z] of [[-16.4, 17.6], [12.4, 43.4]] as const) for (let i = 0; i < 7; i++) coin(b, 0.4, x + Math.sin(i) * 0.4, SHAFT.bottom + 1 + i * 0.3, z, [i, i * 2, 0]);
}

// ───────────────────────── Рисунки на полу ─────────────────────────
const CELL = 256, COLS = 4, ROWS = 3;
const arrow = (g: G, c: string) => { g.fillStyle = c; g.shadowColor = '#2a0a10'; g.shadowBlur = 8; for (const y of [70, 0, -70]) { g.beginPath(); for (const [x, d] of [[-88, 44], [0, -26], [88, 44], [88, 4], [0, -66], [-88, 4]] as const) g.lineTo(x, y + d); g.fill(); } g.shadowBlur = 0; };
const DRAW: ((g: G) => void)[] = [
  (g) => arrow(g, '#ffd98a'), (g) => { star(g, 0, 0, 118, 16, '#ffe9a8', '#c98a2a'); g.fillStyle = '#7a1c34'; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill(); icon(g, 0, 2, 46, bullFace(0)); }, (g) => { g.strokeStyle = '#ffd98a'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 114, 0, 7); g.stroke(); block(g, ['ТУТ УПАЛ', 'ЧЕЙ-ТО', 'ПОРТФЕЛЬ'], -82, -70, 164, 140, { color: '#ffd98a' }); },
  (g) => { g.setLineDash([24, 14]); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.strokeRect(-112, -112, 224, 224); g.setLineDash([]); block(g, ['МЕСТО', 'ДЛЯ', 'СЛЁЗ'], -80, -76, 160, 116, { color: '#fff' }); text(g, 'аккредитованных', 0, 76, { size: 24, font: HAND }); }, (g) => { g.strokeStyle = '#ff5a5a'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); block(g, ['ГОЛОВУ', 'НИЖЕ'], -76, -52, 152, 104, { color: '#ff7a6a' }); },
  (g) => { g.strokeStyle = '#ff5a5a'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); block(g, ['НОГИ', 'ВЫШЕ'], -76, -52, 152, 104, { color: '#ff7a6a' }); }, (g) => icon(g, 0, 0, 80, poop), (g) => { g.strokeStyle = '#ffd98a'; g.lineWidth = 11; for (const r of [114, 84, 54]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } text(g, 'СЮДА', 0, 0, { size: 36, color: '#ffd98a' }); },
  (g) => { text(g, '−98%', 0, -10, { size: 78, color: '#ff5a6a', font: FAT }); line(g, [[-100, 40], [-40, 52], [10, 44], [100, 104]], '#ff5a6a', 12); }, (g) => { g.fillStyle = '#ffc93e'; g.beginPath(); g.moveTo(0, -106); g.lineTo(112, 96); g.lineTo(-112, 96); g.fill(); g.strokeStyle = '#2a1018'; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(); text(g, '!', 0, 34, { size: 130, color: '#2a1018' }); },
  (g) => { g.fillStyle = '#ffd98a'; for (const [x, a] of [[-46, -0.1], [46, 0.1]] as const) { g.save(); g.translate(x, x > 0 ? -26 : 26); g.rotate(a); g.beginPath(); g.ellipse(0, -34, 28, 48, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 48, 22, 26, 0, 0, 7); g.fill(); g.restore(); } }, (g) => { block(g, ['ПОДДЕРЖКА', 'РЫНКА'], -112, -56, 224, 112, { color: '#38f0a0' }); g.strokeStyle = '#38f0a0'; g.lineWidth = 8; g.strokeRect(-118, -70, 236, 140); },
];
const enum D { arrow, crest, bag, cry, duck, jump, poop, here, down, warn, feet, hold }
function decals(): THREE.Mesh {
  const map = canvasTexture(CELL * COLS, CELL * ROWS, (g) => DRAW.forEach((d, i) => { g.save(); g.beginPath(); g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); g.clip(); g.translate(((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL); d(g); g.restore(); })), q = new Quads();
  /** a — куда смотрит верх рисунка: 0 — на север, против часовой. */
  const lay = (i: D, x: number, z: number, r: number, a = 0, y = 0) => { const c = Math.cos(a), s = Math.sin(a), cx = i % COLS, cy = Math.floor(i / COLS), e = 0.004; q.add([x, y + 0.014, z], [c * r, 0, -s * r], [-s * r, 0, -c * r], [cx / COLS + e, 1 - (cy + 1) / ROWS + e, (cx + 1) / COLS - e, 1 - cy / ROWS - e]); };
  const E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, P = PIT.y;
  lay(D.crest, -46, 40, 1.7, 0, 5); lay(D.arrow, -46, 36.8, 0.9, 0, 5); lay(D.arrow, -46, 12, 0.9); lay(D.arrow, -46, 9.4, 0.8); lay(D.bag, -62, 34, 1.1); lay(D.cry, -33.4, 16.6, 1.1, W); lay(D.down, -50.6, 26.6, 0.9, 0.3); lay(D.feet, -46, 27.6, 0.5); lay(D.feet, -41.4, 9, 0.5);
  lay(D.arrow, -46, 0.4, 0.9); lay(D.crest, -46, -4, 1.1); lay(D.arrow, -46, -19, 0.9, 0, -2.4); lay(D.poop, -57, -20, 0.6, 0.4, -2.4); lay(D.here, -46, -30.4, 1.0, 0, -1.2); lay(D.arrow, -33.4, -34, 0.8, E, -1.2); lay(D.cry, -62, -32, 1.0, W, -1.2); lay(D.arrow, -27.6, -34, 0.8, E);
  lay(D.arrow, -22.4, -34, 0.9, E); lay(D.arrow, -18, -31, 0.9, E); lay(D.bag, -20, -39.6, 1.1); lay(D.arrow, 18.4, -5, 0.9, S); lay(D.arrow, 20.4, 3.4, 0.9, S); lay(D.down, 23, -12, 0.9, 0.4); for (const [x, z, a] of [[0, -37.4, 0], [19.6, -18, E], [0, 1.4, S]] as const) lay(D.hold, x, z, 1.1, a, WHEEL.y);
  lay(D.arrow, 20.4, 10.4, 0.9, W); lay(D.jump, 16.2, 12.5, 1.1, W); lay(D.duck, 12, 12.5, 1.1, W); lay(D.jump, 8, 12.5, 1.1, W); lay(D.warn, 0, 12.5, 1.2, W); lay(D.duck, -8, 12.5, 1.1, W); lay(D.arrow, -19.7, 13, 0.9, S); lay(D.poop, -21, 15.4, 0.5);
  for (const z of SHAFT.lines) { lay(D.arrow, -19, z, 0.9, E); lay(D.here, -3.2, z, 0.9, 0, SHAFT.islY); lay(D.duck, -1.6, z + 1.4, 0.6, E, SHAFT.islY); } lay(D.cry, -23.4, 42, 1.0); lay(D.arrow, 15.6, 30.5, 0.9, E, 4); lay(D.crest, 26, 30, 1.6, 0, 4); lay(D.arrow, 21.5, 24.6, 0.8, 0, 4); lay(D.arrow, 31.6, 37, 0.9, E, 4); lay(D.feet, 33.2, 28, 0.5, E, 4);
  lay(D.arrow, 40.4, 34, 0.8, 0, 4); lay(D.crest, 63, 18, 5.6, 0, P); for (const [x, z] of [[52, 6], [75, 6], [53, 31], [75, 31]] as const) lay(D.hold, x, z + (z > 18 ? -3 : 3), 1.2, z > 18 ? 0 : S, P); lay(D.down, 47, 24, 1.4, W, P); lay(D.poop, 84, 13, 0.7, 0, P); lay(D.warn, 63, 5.5, 1.6, 0, P); lay(D.cry, 43.6, 34.6, 1.3, E, P); for (const [x, z, a] of [[63, -3.4, 0], [83.4, 18, E], [64, 39.4, S]] as const) lay(D.here, x, z, 1.1, a, P);
  const m = new THREE.Mesh(q.build(), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.name = 'vc-decals'; m.renderOrder = 1; m.receiveShadow = true; return m;
}

export function vcDecor(): Decor {
  const statics = new THREE.Group(), rails = (room: number) => (b: Builder) => balusters(b, room);
  // Залы лепим порознь: мир режет склейку по кускам карты, и невидимые части не рисуются.
  for (const [part, x, z] of [[hall, -46, 24], [rails(0), -46, 24], [pitch, -46, -20], [rails(1), -46, -20], [wheel, 0, -18], [rails(2), 0, -18], [shaft, -4, 30], [rails(3), -4, 30], [pit, 62, 18], [rails(4), 62, 18]] as const) { const b = new Builder(3, 1); b.in(-x, 0, -z, [0, 0, 0], () => part(b)); const g = instantiate(b.bake()); g.position.set(x, 0, z); statics.add(g); }
  return { statics, extra: [decals()] };
}
