/** Неподвижные украшения этажей HR, которых нет в столкновениях: неон балконов, гирлянды, трубы, шторы, рисунки на полу и приёмная, уходящая в бесконечность. */
import * as THREE from 'three';
import { ATRIUM, HALL, OFFICE } from '../../../../shared/story/levels/hr/plan';
import { canvasTexture } from '../../../gfx/kit';
import { Quads } from '../../../world/factoryBuild';
import type { Decor } from '../../../world/looks/types';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { FAT, HAND, block, icon, line, poop, rr, text, type G } from '../../../world/props/paint';
import { LOOP, LOOP_Y } from './crowd';
import { C, X90, Z90, ringForm, tag, type R3 } from './props/kit';
import { smile } from './skins';

/** Скруглённая кромка настила с неоном: along — вдоль какой оси. */
function edge(b: Builder, along: 'x' | 'z', at: number, from: number, to: number, y: number, out: 1 | -1, neon: string, body: string = C.white) {
  const L = to - from, m = (from + to) / 2, r = along === 'x' ? Z90 : X90, p = (o: number, h: number): R3 => (along === 'x' ? [m, h, at + out * o] : [at + out * o, h, m]);
  b.cyl(0.2, 0.2, L, body, ...p(0, y - 0.2), { r, seg: 12, f: 'gloss', c: 0 }); b.lamp(F.form(`hr-edge${L}`, () => new THREE.CylinderGeometry(0.035, 0.035, L, 6)), neon, 2.3, ...p(0.21, y - 0.2), { r });
}
/** Провис с лампочками между двумя точками. */
function festoon(b: Builder, a: R3, c: R3, sag: number, n: number, colors: readonly string[]) {
  const at = (k: number): R3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (c[2] - a[2]) * k]; b.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.025, C.plum, { seg: 26, rad: 4 });
  for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); b.lamp(F.puff(0.2, 0.27, 0.2, 2.1, 1), colors[i % colors.length]!, 2.1, x, y - 0.17, z); }
}
/** Снежинка, вырезанная из резюме. */
function flake(b: Builder, x: number, y: number, z: number, R: number, a: number) { b.cyl(0.008, 0.008, 30 - y, C.gold, x, (30 + y) / 2, z, { seg: 3, c: 0 }); b.in(x, y, z, [0, a, 0], () => { for (let i = 0; i < 6; i++) b.in(0, 0, 0, [0, 0, (i * Math.PI) / 3], () => { b.box(0.1 * R, R, 0.03, C.white, 0, R / 2, 0, { c: 0 }); for (const s of [-1, 1]) for (const k of [0.45, 0.72]) b.box(0.07 * R, R * 0.34 * (1.2 - k), 0.03, C.white, s * R * 0.1, R * k + 0.06 * R, 0, { r: [0, 0, -s * 0.9], c: 0 }); }); }); }

function trims(b: Builder) {
  // Балконы атриума: 5 м — розовый неон, 10 м — мятный, верх — золотой.
  const [x0, x1, z0, z1] = [ATRIUM.x0 + 4, ATRIUM.x1 - 4, ATRIUM.z0 + 4, ATRIUM.z1 - 4];
  for (const [y, c] of [[5, C.neon], [10, C.neonMint]] as const) { edge(b, 'x', z0, x0, x1, y, 1, c); edge(b, 'x', z1, x0, x1, y, -1, c); edge(b, 'z', x0, z0, z1, y, 1, c); edge(b, 'z', x1, z0, z1, y, -1, c); }
  edge(b, 'z', 4, 4, 9, 15, -1, '#ffb93e', C.gold); edge(b, 'z', 4, 13, 18, 15, -1, '#ffb93e', C.gold); edge(b, 'x', 9, -5.9, 4, 15, -1, '#ffb93e', C.gold); edge(b, 'x', 13, -5.9, 4, 15, 1, '#ffb93e', C.gold);
  for (const x of [-26.4, 8.4]) for (const z of [-6.4, 28.4]) for (const y of [1.4, 4.2, 6.6, 9.2, 13, 18, 23, 28]) { b.add(ringForm(0.72, 0.1, 16, 5), C.gold, x, y, z, { r: X90, f: 'metal' }); b.lamp(ringForm(0.72, 0.03, 16, 3), y % 2 > 1 ? C.neon : C.neonMint, 2, x, y + 0.13, z, { r: X90 }); }
  // Пост охраны и перегородка.
  edge(b, 'z', -40, 15.2, 29, 5, -1, C.neonMint); edge(b, 'x', 29, -40, -35.6, 5, 1, C.neonMint);
  const reds = [C.neon, C.gold, C.neonMint, '#fff0d0'] as const;
  festoon(b, [-26, 13.4, -6], [8, 12.8, 28], 3.4, 40, reds); festoon(b, [-26, 13.4, 28], [8, 12.8, -6], 3.4, 40, reds); festoon(b, [-26, 24, 11], [8, 24, 11], 4, 34, reds); festoon(b, [-9, 24, -9], [-9, 24, 31], 4.4, 38, reds);
  for (const [x, y, z, R, a] of [[-14, 19, 5, 1.5, 0.3], [-3, 22, 18, 1.8, 1.1], [-22, 16.4, 13, 1.2, 0.7], [5, 18.4, 23, 1.3, 0.1], [-12, 24, 24, 1.6, 0.9], [-24, 21, -3, 1.4, 0.5], [2, 25.4, 7, 1.7, 0.2], [-18, 26, 16, 1.2, 1.3]] as const) flake(b, x, y, z, R, a);
  // Рельс подвесных папок в архиве.
  { const [x0, z0, x1, z1] = LOOP, y = LOOP_Y + 0.04; b.tube([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].flatMap(([x, yy, z], i, a) => { const n = a[(i + 1) % 4]!; return [0.03, 0.5, 0.97].map((k) => [x! + (n[0]! - x!) * k, yy!, z! + (n[2]! - z!) * k] as const); }), 0.045, C.gold, { seg: 72, rad: 5, closed: true, f: 'metal' }); for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, z1]) b.cyl(0.03, 0.03, 0.4, C.gold, x, y + 0.18, z, { seg: 6 }); }
  // Конвейерный зал: трубы под потолком и хомуты.
  for (const [z, y, r, c] of [[-29.4, 9.1, 0.34, C.pink], [-28.5, 9.3, 0.2, C.mint], [-18.6, 9.1, 0.34, C.mint], [-19.5, 9.3, 0.2, C.gold]] as const) { b.cyl(r, r, 47.4, c, -6, y, z, { r: Z90, seg: 14, f: 'gloss', c: 0 }); for (let x = -28; x < 18; x += 5.5) b.cyl(r + 0.06, r + 0.06, 0.24, C.plum, x, y, z, { r: Z90, seg: 14 }); }
  for (const x of [-17, 5]) { b.lamp(F.box(0.08, 0.05, 27, 0), C.neon, 2.4, x + (x < 0 ? 0.05 : -0.05), -0.22, -24); b.lamp(F.box(0.08, 0.05, 27, 0), C.neonMint, 2, x + (x < 0 ? 0.05 : -0.05), -1.6, -24); }
  // Световая линия по периметру потолков.
  for (const [ax, az, bx, bz, y, c] of [[-65.7, 7.4, -32.3, 37.6, 9.8, C.neon], [-65.7, -15.7, -30.3, 6.7, 6.8, C.neonMint], [-65.7, -37.7, -46.3, -16.3, 4.85, C.neon], [-45.7, -37.7, -30.3, -27.3, 4.85, C.neonMint], [-29.7, -37.7, 17.7, -10.3, 9.8, C.neon]] as const) {
    for (const z of [az, bz]) b.lamp(F.box(bx - ax, 0.06, 0.06, 0), c, 1.9, (ax + bx) / 2, y, z); for (const x of [ax, bx]) b.lamp(F.box(0.06, 0.06, bz - az, 0), c, 1.9, x, y, (az + bz) / 2);
  }
}
/** Кабинет: шторы у окон, карнизы, стена трофеев из галстуков, герб над окном. */
function palace(b: Builder) {
  const { x0, x1, z0, z1, h: H } = OFFICE, drape = (x: number, z: number, along: 'x' | 'z', w: number, top: number, low: number, c: string) => { const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) { const o = (i + 0.5) * (w / n) - w / 2, r = 0.21 + (i % 2) * 0.05; b.cyl(r * 0.85, r * 1.15, top - low, i % 2 ? c : C.rose, x + (along === 'x' ? o : 0), (top + low) / 2, z + (along === 'z' ? o : 0), { seg: 8, f: 'soft', c: 0 }); } b.cyl(0.32, 0.32, w + 0.2, C.gold, x, low + (top - low) * 0.42, z, { r: along === 'x' ? Z90 : X90, seg: 10, f: 'metal' }); };
  for (const z of [-7.6, 29.6]) drape(x1 - 0.5, z, 'z', 3, H - 1.6, 15.2, '#a81c56'); for (const x of [18.4, 37, 55.6]) { drape(x, z0 + 0.45, 'x', 2.2, H - 2, 21.2, '#a81c56'); drape(x, z1 - 0.45, 'x', 2.2, H - 2, 21.2, '#a81c56'); }
  for (const z of [z0 + 0.4, z1 - 0.4]) { b.cyl(0.16, 0.16, 41, C.gold, 37, H - 1.9, z, { r: Z90, seg: 10, f: 'metal' }); b.lamp(F.box(49, 0.08, 0.08, 0), '#ffb45a', 1.8, 37, 20.4, z - Math.sign(z) * 0.05); }
  b.cyl(0.2, 0.2, 40, C.gold, x1 - 0.5, H - 1.5, 11, { r: X90, seg: 12, f: 'metal' });
  // Трофеи: кто не прошёл испытательный срок.
  for (let i = 0; i < 12; i++) { const z = [-7.6, -4.6, -1.6, 1.4, 4.4, 17.6, 20.6, 23.6, 26.6, 29.6, 5.6, 16.4][i]!, h = i > 9 ? 21.4 : 18.4 + (i % 2) * 0.5, c = [C.teal, C.gold, C.lilac, '#5a8fe0', C.hot][i % 5]!; if (i > 9) continue; b.in(x0 + 0.16, h, z, [0, Math.PI / 2, 0], () => { b.add(F.turn([[0.001, 0], [0.5, 0], [0.56, 0.05], [0.5, 0.1], [0.001, 0.12]], 6), '#7d3a20', 0, 0, 0.02, { r: X90, s: [1, 1, 1.25], f: 'gloss' }); b.box(0.2, 0.2, 0.12, c, 0, 0.34, 0.2, { c: 0.05 }); b.box(0.26, 0.8, 0.05, c, 0, -0.16, 0.2, { c: 0.02, r: [0.12, 0, 0] }); b.box(0.26, 0.26, 0.05, c, 0, -0.56, 0.25, { r: [0.12, 0, Math.PI / 4], c: 0.02 }); }); }
  b.in(x1 - 0.3, H - 0.8, 11, [0, -Math.PI / 2, 0], () => { b.puff(5, 1.2, 0.4, C.gold, 0, 0, 0, { p: 3, seg: 4, f: 'metal' }); tag(b, 's5', 3.6, 0, 0, 0.21); });
}

// ───────────────────────── Рисунки на полу ─────────────────────────
const CELL = 256, COLS = 4, ROWS = 3;
const DRAW: ((g: G) => void)[] = [
  (g) => { g.fillStyle = '#ffd98a'; g.shadowColor = '#7a1040'; g.shadowBlur = 10; for (const y of [70, 0, -70]) { g.beginPath(); for (const [x, d] of [[-88, 44], [0, -26], [88, 44], [88, 4], [0, -66], [-88, 4]] as const) g.lineTo(x, y + d); g.fill(); } },
  (g) => { g.strokeStyle = '#ff4f92'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); block(g, ['СТОЙ', 'ЗДЕСЬ И', 'УЛЫБАЙСЯ'], -84, -74, 168, 148, { color: '#6a3c7c' }); },
  (g) => { g.strokeStyle = '#3cbfa4'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); smile(g, 0, 0, 92, '#3cbfa4', 17); },
  (g) => { rr(g, -112, -112, 224, 224, 26, '#ff4f92'); block(g, ['НЕ СТОЙ', 'ПОД', 'ШТАМПОМ'], -92, -92, 184, 184, { color: '#fff' }); },
  (g) => { g.setLineDash([26, 16]); g.strokeStyle = '#6a3c7c'; g.lineWidth = 9; g.strokeRect(-112, -112, 224, 224); g.setLineDash([]); block(g, ['ЗОНА', 'ПЛАЧА'], -88, -86, 176, 104, { color: '#6a3c7c' }); text(g, 'до 2 минут', 0, 56, { size: 32, color: '#6a3c7c', font: HAND }); },
  (g) => { g.strokeStyle = '#3cbfa4'; for (const r of [112, 84, 56]) { g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } text(g, 'СЮДА', 0, 0, { size: 38, color: '#2a8a78' }); },
  (g) => { for (const [x, a] of [[-46, -0.1], [46, 0.1]] as const) { g.save(); g.translate(x, x > 0 ? -26 : 26); g.rotate(a); g.fillStyle = '#6a3c7c'; g.beginPath(); g.ellipse(0, -34, 28, 48, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 48, 22, 26, 0, 0, 7); g.fill(); g.restore(); } },
  (g) => { text(g, '1 м²', 0, -30, { size: 92, color: '#d93a78' }); text(g, 'личного счастья', 0, 44, { size: 30, color: '#d93a78', max: 220 }); line(g, [[-112, 90], [112, 90]], '#d93a78', 9); },
  (g) => { g.strokeStyle = '#ffc65a'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); block(g, ['ВЫ', 'ЗДЕСЬ', '(ЗРЯ)'], -80, -78, 160, 156, { color: '#ffd98a' }); },
  (g) => icon(g, 0, 0, 80, poop), (g) => { g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.stroke(); block(g, ['ЛИФТ', 'ДЕЛО №'], -84, -60, 168, 120, { color: '#fff' }); },
  (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -106); g.lineTo(112, 96); g.lineTo(-112, 96); g.fill(); g.strokeStyle = '#3a1846'; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(); text(g, '!', 0, 34, { size: 130, color: '#3a1846', font: FAT }); },
];
const enum D { arrow, stand, smile, stamp, cry, land, feet, metre, here, poop, lift, warn }
function decals(): THREE.Mesh {
  const map = canvasTexture(CELL * COLS, CELL * ROWS, (g) => DRAW.forEach((d, i) => { g.save(); g.beginPath(); g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); g.clip(); g.translate(((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL); d(g); g.restore(); })), q = new Quads();
  /** a — куда смотрит верх рисунка: 0 — на север, против часовой. */
  const lay = (i: D, x: number, z: number, r: number, a = 0, y = 0) => { const c = Math.cos(a), s = Math.sin(a), cx = i % COLS, cy = Math.floor(i / COLS), e = 0.004; q.add([x, y + 0.012, z], [c * r, 0, -s * r], [-s * r, 0, -c * r], [cx / COLS + e, 1 - (cy + 1) / ROWS + e, (cx + 1) / COLS - e, 1 - cy / ROWS - e]); };
  const E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI;
  lay(D.here, -49, 30, 1.1); lay(D.arrow, -49, 20.4, 0.9); lay(D.arrow, -49, 12.6, 0.9); lay(D.smile, -57.6, 24, 1.6); lay(D.feet, -49, 27.9, 0.5); lay(D.arrow, -34, 35.6, 0.8); lay(D.arrow, -36, 22, 0.7, 0, 5); lay(D.cry, -62, 11, 1.2);
  lay(D.arrow, -49, 1.7, 0.8); lay(D.arrow, -44.4, 1.7, 0.7, E); lay(D.arrow, -45, -1.9, 0.7, W); lay(D.arrow, -51, -5.5, 0.7, E); lay(D.arrow, -45, -9.2, 0.7, W); lay(D.stand, -49, -12.6, 0.9); lay(D.metre, -34.4, -13.4, 1); lay(D.arrow, -35.5, -14.3, 0.7); lay(D.feet, -55, 1.8, 0.5); lay(D.feet, -40.4, -5.4, 0.5, W);
  lay(D.arrow, -48, -21, 0.8, W); lay(D.stand, -60.2, -35.2, 0.8, S); lay(D.poop, -51.6, -20.6, 0.5, 0.4); lay(D.arrow, -44, -33, 0.8, E); lay(D.arrow, -36, -33, 0.8, E);
  lay(D.stamp, -20.2, -33.2, 1.1, E); lay(D.stamp, 8, -24, 1.1, W); lay(D.warn, -18.6, -27.4, 0.8, E); lay(D.arrow, 8.4, -33.2, 0.9, S); lay(D.arrow, -20.6, -24, 0.9, S); lay(D.warn, 6.6, -19.6, 0.8, W); lay(D.arrow, -24.3, -13.6, 0.9, S); lay(D.smile, 14.6, -17.2, 1.2);
  lay(D.arrow, -24.3, -6.4, 0.9, S); lay(D.arrow, -16, 11, 0.9, E); lay(D.land, -9, 19.5, 1.5); lay(D.land, -28, 14, 1.2, E, 5); lay(D.land, 10, 14, 1.2, W, 10); lay(D.land, 8, 7, 1.2, E, 15); lay(D.metre, 6, 8, 1.3); lay(D.cry, -4, 30, 1.2); lay(D.smile, -20, 13, 1.8); lay(D.arrow, 0, 11, 0.9, E, 15); lay(D.arrow, 8, 11, 0.9, E, 15);
  lay(D.here, 16.6, 11, 1.2, E, 15); lay(D.cry, 20, -8, 1.2, 0, 15); lay(D.cry, 20, 30, 1.2, S, 15);
  const m = new THREE.Mesh(q.build(), new THREE.MeshLambertMaterial({ map, color: '#c9bfca', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.name = 'hr-decals'; m.renderOrder = 1; m.receiveShadow = true; return m;
}

// ───────────────────────── Бесконечность за стеклом ─────────────────────────
/** Приёмная продолжается на сто метров: пол, потолок с лампами, ряды стульев и те, кто ждёт. */
function endless(): THREE.Object3D[] {
  const X1 = HALL.x0 - 0.02, LONG = 110, Z0 = HALL.z0 - 14, Z1 = HALL.z1 + 12, TOP = 7.5, W = Z1 - Z0, zc = (Z0 + Z1) / 2, fog = new THREE.Color('#e79ab8'), c = new THREE.Color(), pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  // Полосы с выцветанием к горизонту: туман вписан в цвет вершин.
  const n = 22, strip = (y: number, dir: 1 | -1, base: string, u: number) => { for (let i = 0; i < n; i++) { const a = X1 - (i / n) ** 1.4 * LONG, b = X1 - ((i + 1) / n) ** 1.4 * LONG, o = pos.length / 3; for (const [x, z] of [[a, Z0], [a, Z1], [b, Z1], [b, Z0]] as const) { pos.push(x, y, z); const k = Math.min(1, (X1 - x) / LONG); c.set(base).lerp(fog, k ** 0.6); col.push(c.r, c.g, c.b); uv.push(x / 4, u + z / 4 * (dir > 0 ? 1 : 1)); } if (dir > 0) idx.push(o, o + 2, o + 1, o, o + 3, o + 2); else idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  strip(0, 1, '#c9799a', 0); strip(TOP, -1, '#e9b3c6', 0.5);
  for (const [z, s] of [[Z0, 1], [Z1, -1]] as const) for (let i = 0; i < n; i++) { const a = X1 - (i / n) ** 1.4 * LONG, b = X1 - ((i + 1) / n) ** 1.4 * LONG, o = pos.length / 3; for (const [x, y] of [[a, 0], [a, TOP], [b, TOP], [b, 0]] as const) { pos.push(x, y, z); c.set(y ? '#a9d8cc' : '#4f9f90').lerp(fog, Math.min(1, (X1 - x) / LONG) ** 0.6); col.push(c.r, c.g, c.b); uv.push(x / 4, y / 4); } if (s > 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  { const x = X1 - LONG, o = pos.length / 3; for (const [z, y] of [[Z0, 0], [Z1, 0], [Z1, TOP], [Z0, TOP]] as const) { pos.push(x, y, z); col.push(0.95, 0.62, 0.76); uv.push(z / 4, y / 4); } idx.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const map = canvasTexture(256, 256, (q, w) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, w); q.strokeStyle = 'rgba(190,90,140,.35)'; q.lineWidth = 4; for (const p of [0, 128]) { q.strokeRect(p, 0, 128, 128); q.strokeRect(p, 128, 128, 128); } }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const hall = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true })); hall.name = 'hr-endless';
  // Стул и сидящий — одной низкой моделью; лампы — вытянутыми шарами.
  const one = new Builder(1.4, 0.75); one.box(0.5, 0.1, 0.48, '#ffffff', 0, 0.42, 0, { c: 0 }); one.box(0.5, 0.5, 0.08, '#ffffff', 0, 0.7, -0.22, { c: 0 }); one.box(0.06, 0.4, 0.06, C.plum, 0, 0.2, 0, { c: 0 });
  const who = new Builder(1.4, 0.8); who.puff(0.42, 0.56, 0.28, '#ffffff', 0, 0.74, 0, { p: 3, seg: 1 }); who.puff(0.26, 0.3, 0.26, C.skin, 0, 1.18, 0.02, { p: 2.2, seg: 1 }); who.box(0.36, 0.14, 0.44, '#ffffff', 0, 0.53, 0.2, { c: 0 });
  const seat = one.bake(), body = who.bake(), out: THREE.Object3D[] = [hall], M = new THREE.Matrix4(), rows = 26, per = 16, spots: [number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) spots.push([X1 - 2.6 - r * (1.7 + r * 0.075), zc + (i - (per - 1) / 2) * 0.74 + (i >= per / 2 ? 1.1 : -1.1), r]);
  const paint = (m: THREE.InstancedMesh, i: number, base: string, r: number) => { c.set(base).multiplyScalar(0.92).lerp(fog, Math.min(0.94, (r / rows) ** 0.8)); m.setColorAt(i, c); };
  const inst = (parts: ReturnType<Builder['bake']>, list: readonly [number, number, number][], pick: (i: number) => string) => { for (const p of parts) { const m = new THREE.InstancedMesh(p.geometry, new THREE.MeshBasicMaterial({ map: (p.material as THREE.MeshStandardMaterial).map }), list.length); list.forEach(([x, z, r], i) => { m.setMatrixAt(i, M.makeRotationY(-Math.PI / 2 + Math.PI).setPosition(x, 0, z)); paint(m, i, pick(i), r); }); m.frustumCulled = false; m.name = 'hr-crowd'; out.push(m); } };
  inst(seat, spots, (i) => (i % 2 ? C.pink : C.mint)); const sat = spots.filter((_, i) => (i * 7919) % 11 < 7); inst(body, sat, (i) => [C.lilac, C.hot, C.teal, C.gold, C.plum, '#7aa0e8'][(i * 31) % 6]!);
  const lamps = new THREE.InstancedMesh(F.puff(0.7, 0.36, 0.7, 2.2, 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 40); for (let i = 0; i < 40; i++) { const r = Math.floor(i / 2); lamps.setMatrixAt(i, M.makeTranslation(X1 - 3 - r * (2.6 + r * 0.14), TOP - 0.5, zc + (i % 2 ? 5 : -5))); lamps.setColorAt(i, c.set('#fff2da').multiplyScalar(1.5)); } lamps.frustumCulled = false; lamps.name = 'hr-lamps'; out.push(lamps);
  return out;
}

export function hrDecor(): Decor {
  const b = new Builder(40, 1); trims(b); palace(b);
  return { statics: instantiate(b.bake()), extra: [decals(), ...endless()] };
}
