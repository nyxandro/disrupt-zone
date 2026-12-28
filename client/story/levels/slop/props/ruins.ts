/** Капча-храм и арена: колонны, обломки, плиты с заданиями, стена-идол, колодец. */
import * as THREE from 'three';
import * as F from '../../../../world/props/forms';
import { paperMat, picture, text, whole, fill, rr, dot, type G } from '../../../../world/props/paint';
import type { Region } from '../../../../world/props/build';
import type { PropSpec } from '../../../../world/props/spec';
import { ARENA } from '../../../../../shared/story/levels/slop/spots';
import { C, INK, bark, words } from '../art';
import { flesh, sculpt, seeded, type Bulb } from '../flesh';
import { crown } from './trees';
import { eye, shroom } from './plants';

const STONE = '#8f7fc8', PALE = '#c8b8f0', DEEP = '#54458f', X90 = [Math.PI / 2, 0, 0] as const;
/** Письмена: ряды квадратиков-капч, половина похожа на буквы. */
const runes = (key: string, cols: number, rows: number, ink = '#5ff2e0'): Region => whole(paperMat(picture(`slop-runes-${key}`, cols * 48, rows * 48, (g, w, h) => {
  const r = seeded(key.length * 7 + cols * 3 + rows); fill(g, '#5b4a9a', 0, 0, w, h);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) glyph(g, x * 48 + 24, y * 48 + 24, r, ink);
}), 0.7));
function glyph(g: G, x: number, y: number, r: () => number, ink: string): void {
  rr(g, x - 20, y - 20, 40, 40, 7, 'rgba(255,255,255,.10)', 'rgba(30,10,60,.6)', 3); g.strokeStyle = r() > 0.8 ? '#ff7ac8' : ink; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < 3; i++) { g.moveTo(x - 12 + r() * 24, y - 12 + r() * 24); if (r() > 0.5) g.lineTo(x - 12 + r() * 24, y - 12 + r() * 24); else g.arc(x, y, 4 + r() * 8, r() * 6, r() * 6 + 2.5); } g.stroke();
}
const slabArt = (n: number): Region => whole(paperMat(picture(`slop-slab${n}`, 512, 256, (g, w, h) => {
  fill(g, '#6a58ac', 0, 0, w, h); rr(g, 14, 14, w - 28, h - 28, 14, '#efe8ff', INK, 8); rr(g, 26, 26, w - 52, 62, 8, '#4a80f0'); text(g, ['ДОКАЖИТЕ, ЧТО ВЫ НЕ РОБОТ', 'ВЫБЕРИТЕ ВСЁ ЖИВОЕ', 'ПОДТВЕРДИТЕ ЛИЦО'][n % 3], w / 2, 58, { size: 40, max: w - 90 });
  for (let i = 0; i < 6; i++) { rr(g, 32 + i * 76, 104, 66, 66, 6, ['#aee6ff', '#ffd6ec', '#d8ffc0', '#ffe2a0', '#e0d0ff', '#ffc4b0'][(i + n) % 6], INK, 3); g.save(); g.translate(65 + i * 76, 137); g.scale(0.28, 0.28); if ((i + n) % 3 === 0) { dot(g, -30, -16, 22, INK); dot(g, 30, -16, 22, INK); g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.arc(0, 20, 46, 0.3, 2.8); g.stroke(); } else { g.fillStyle = INK; g.fillRect(-60, 10, 120, 20); g.fillRect(-30 + (i % 2) * 20, -60, 24, 120); } g.restore(); }
  rr(g, 32, 184, 40, 40, 6, '#fff', INK, 5); text(g, n % 3 === 1 ? '✓' : '×', 52, 205, { size: 40, color: '#e0245e' }); text(g, 'я не робот, честна', 90, 206, { size: 34, color: INK, align: 'left', max: 380 });
}), 0.7));

export const RUINS: Record<string, PropSpec> = {
  column: { variants: 3, base: 0.7, make(b, v) {
    // Капитель и верхние барабаны падают целиком, витая колонна обламывается.
    b.as('frame', () => { b.cyl(0.92, 0.95, 0.4, DEEP, 0, 0.2, 0, { seg: 12, c: 0.06 }); b.cyl(0.74, 0.8, 0.3, STONE, 0, 0.55, 0, { seg: 12, c: 0.06 }); }, v < 2 ? { whole: true } : {});
    if (v === 2) { // Витая: два пальца обнялись.
      for (const q of [0, Math.PI]) b.as('frame', () => b.tube(Array.from({ length: 12 }, (_, i) => [Math.cos(q + i * 0.75) * 0.27, 0.6 + i * 0.52, Math.sin(q + i * 0.75) * 0.27] as const), 0.34, q ? '#ff9a7a' : '#ffc08a', { seg: 40, rad: 9 })); for (const q of [-1, 1]) b.as('loose', () => b.puff(0.5, 0.7, 0.36, '#5ff2e0', q * 0.32, 6.6, 0.1, { p: 2.3, seg: 3, f: 'gloss' }), { at: q > 0 ? 1 : 2 });
    } else { const n = v ? 5 : 7; for (let i = 0; i < n; i++) b.as(i > n - (v ? 3 : 4) ? 'part' : 'frame', () => b.cyl(0.62 - i * 0.012, 0.64 - i * 0.012, 0.86, i % 2 ? STONE : PALE, (v ? 0.05 : 0.02) * Math.sin(i * 2), 1.15 + i * 0.88, 0.04 * Math.cos(i * 3), { seg: 12, c: 0.07, r: [0, i * 0.4, v && i === n - 1 ? 0.16 : 0] }), { at: i === n - 1 ? 2 : 3 }); for (let i = 0; i < 2; i++) b.as('part', () => b.add(F.turn([[0.66, 0], [0.7, 0.04], [0.7, 0.5], [0.66, 0.54]], 16), '#5ff2e0', 0, 1.9 + i * 2.6, 0, { f: 'gloss', s: [1, 0.35, 1] })); if (!v) b.as('part', () => { b.cyl(0.95, 0.7, 0.4, DEEP, 0, 7.05, 0, { seg: 12, c: 0.06 }); b.box(1.7, 0.3, 1.7, STONE, 0, 7.38, 0, { c: 0.08 }); }, { at: 2 }); else b.as('loose', () => eye(b, 0, 5.75, 0.25, 0.34, C.pink)); }
    // Лиана с листьями.
    b.as('part', () => b.tube(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.9 + v) * 0.74, 0.4 + i * 0.6, Math.sin(i * 0.9 + v) * 0.74] as const), 0.05, '#2fae6a', { seg: 30, rad: 5 })); for (let i = 0; i < 9; i++) { const a = i * 0.9 + v; b.add(F.leaf(0.5, 0.26, 0.8), i % 3 ? C.lime : C.teal, Math.cos(a) * 0.74, 0.5 + i * 0.6, Math.sin(a) * 0.74, { r: [0.5, -a + Math.PI / 2, 0], f: 'leaf' }); }
  } },
  rubble: { variants: 2, base: 0.65, make(b, v) {
    // Укрытие на арене: основание цело всегда, верхний барабан откалывается плитой, с краёв летят углы.
    b.as('frame', () => { b.cyl(0.76, 0.8, 0.5, DEEP, 0, 0.25, 0, { seg: 12, c: 0.06 }); b.cyl(0.68, 0.71, 0.4, STONE, 0.02, 0.66, 0.01, { seg: 12, c: 0.06, r: [0.03, 0.4, v ? 0.05 : -0.04] }); }, { whole: true }); b.as('part', () => b.cyl(0.64, 0.69, 0.3, PALE, 0.05, 0.98, 0.03, { seg: 12, c: 0.07, r: [0.05, 0.7, v ? 0.12 : -0.1] }), { at: 3 });
    for (let i = 0; i < 3; i++) { const a = 0.9 + i * 2.1 + v; b.as('part', () => b.box(0.42, 0.34, 0.22, i % 2 ? STONE : '#9d8ed2', Math.sin(a) * 0.6, 0.6 + (i % 2) * 0.12, Math.cos(a) * 0.6, { r: [0.12, a, 0.08], c: 0.05 }), { at: i ? 2 : 1 }); } b.as('part', () => b.puff(0.9, 0.24, 0.8, C.lime, 0.05, 1.16, 0, { p: 2.4, seg: 3, f: 'soft' })); b.as('loose', () => shroom(b, 0.2, 1.15, 0.1, 0.32, 0.18, v, 0.3, 9)); b.as('loose', () => shroom(b, -0.2, 1.15, -0.1, 0.2, 0.12, v + 1, -0.3, 8));
    for (let i = 0; i < 4; i++) b.as('loose', () => b.box(0.3, 0.2, 0.24, i % 2 ? PALE : STONE, Math.cos(i * 1.7 + v) * 0.85, 0.1, Math.sin(i * 1.7 + v) * 0.85, { r: [0.2, i, 0.1], c: 0.04 }), { at: i % 2 ? 1 : 2 });
  } },
  slabs: { variants: 3, base: 0.7, make(b, v) {
    b.as('frame', () => { b.box(2.5, 0.22, 0.95, DEEP, 0, 0.11, 0, { c: 0.05 }); b.box(2.3, 1.06, 0.5, STONE, 0, 0.72, 0, { c: 0.07, r: [0, 0, 0.012] }); b.pic(2.06, 0.94, slabArt(v), 0, 0.73, 0.256); b.pic(2.06, 0.94, slabArt(v + 1), 0, 0.73, -0.256, { r: [0, Math.PI, 0] }); }); for (const [i, x] of [-0.72, -0.1, 0.42].entries()) b.as('loose', () => b.puff(0.66, 0.16 - i * 0.02, 0.5, C.lime, x, 1.25, 0, { p: 2.6, seg: 2, f: 'soft' }), { at: i === 1 ? 2 : 1 });
  } },
  well: { variants: 1, base: 0.7, make(b) {
    // Бортик из камней и пальцев-подпорок.
    const R = ARENA.hole + 0.45;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; b.box(1.72, 0.62, 1.15, i % 3 ? STONE : PALE, Math.sin(a) * R, 0.3, Math.cos(a) * R, { r: [0, a, 0], c: 0.12 }); if (i % 2) b.box(0.5, 0.05, 0.5, '#5ff2e0', Math.sin(a) * R, 0.62, Math.cos(a) * R, { r: [0, a, 0], c: 0.02, f: 'gloss' }); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.2; b.tube([[Math.sin(a) * (R + 0.8), 0, Math.cos(a) * (R + 0.8)], [Math.sin(a) * (R + 0.75), 0.7, Math.cos(a) * (R + 0.75)], [Math.sin(a) * (R + 0.1), 0.98, Math.cos(a) * (R + 0.1)]], 0.17, ['#ff7a8a', '#ffb27a', '#c88aff'][i % 3], { seg: 8, rad: 7 }); b.puff(0.26, 0.12, 0.32, '#ffd23f', Math.sin(a) * (R - 0.02), 1.06, Math.cos(a) * (R - 0.02), { p: 2.3, seg: 2, r: [0, a, 0], f: 'gloss' }); }
  } },
  idol: { variants: 1, base: 0.8, make(b) {
    // Лицо во всю стену. Рот — проём, поэтому посередине пусто: губы, зубы, щёки и глаза вокруг.
    const face = sculpt('slop-idol', () => {
      const l: Bulb[] = [], n = 26;
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, x = Math.cos(a) * 2.55, y = 1.2 + Math.sin(a) * 2.75; if (i) { const p = ((i - 1) / n) * Math.PI; l.push({ a: [Math.cos(p) * 2.55, 1.2 + Math.sin(p) * 2.75, 0.35], b: [x, y, 0.35], ra: 0.42 }); } }
      for (const q of [-1, 1]) { l.push({ a: [q * 2.55, 1.2, 0.35], b: [q * 2.5, -0.1, 0.3], ra: 0.42, rb: 0.5 }, { a: [q * 4.2, 3.6, 0.1], ra: 1.35, s: [1, 0.9, 0.7] }, { a: [q * 2.6, 6.2, 0.2], ra: 1.5, s: [1.15, 1, 0.5] }, { a: [q * 1.2, 8.1, 0.5], b: [q * 4.3, 8.5, 0.3], ra: 0.42, rb: 0.3 }, { a: [q * 5.6, 5.6, 0], b: [q * 6.6, 7.6, -0.1], ra: 0.7, rb: 0.3, s: [1, 1, 0.6] }, { a: [q * 2.6, 6.2, 1.05], ra: 0.98, cut: true, k: 0.2 }); }
      l.push({ a: [0, 7.6, 0.5], b: [0, 5.0, 1.0], ra: 0.5, rb: 0.72 }, { a: [-0.45, 4.8, 1.0], ra: 0.42 }, { a: [0.45, 4.8, 1.0], ra: 0.42 }, { a: [-3.6, 9.4, 0], b: [3.6, 9.4, 0], ra: 0.9, s: [1, 1, 0.7] });
      return flesh(l, { cell: 0.3, k: 0.5, bump: (x, y) => 0.03 * Math.sin(x * 3) * Math.sin(y * 3.4) });
    });
    b.art(face, bark(3));
    for (const q of [-1, 1]) { eye(b, q * 2.6, 6.2, 0.55, 0.86, q > 0 ? '#5ff2e0' : '#ffd23f', [-q * 0.12, 0.25]); b.add(new THREE.TorusGeometry(1.02, 0.12, 8, 26), '#ffd23f', q * 2.6, 6.2, 0.62, { f: 'metal' }); for (let i = 0; i < 4; i++) b.box(0.5, 0.62, 0.34, '#fff6e0', q * (0.42 + (i > 1 ? 1.1 : 0)) * (i % 2 ? 1 : 1) + (i > 1 ? q * 0.1 : 0), i > 1 ? 3.25 : 3.55, 0.34, { c: 0.12, f: 'gloss', r: [0, 0, q * (i > 1 ? 0.3 : 0.05)] }); }
    // Третий глаз — камера, над ним корона из пальцев.
    b.cyl(0.62, 0.68, 0.4, INK, 0, 8.5, 0.62, { r: X90, seg: 20, c: 0.06 }); b.lamp(F.puff(0.7, 0.7, 0.3, 2, 4), '#ff3b6a', 2.6, 0, 8.5, 0.84);
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.05, h = 1.7 - Math.abs(i - 3) * 0.22; b.tube([[x, 9.4, 0.1], [x * 1.04, 9.9 + h * 0.4, 0.12], [x * 1.1, 9.6 + h, 0.3]], 0.3, ['#ff7a8a', '#ffb27a'][i % 2], { seg: 7, rad: 8 }); b.puff(0.36, 0.46, 0.2, '#5ff2e0', x * 1.1, 9.7 + h, 0.48, { p: 2.3, seg: 3, f: 'gloss' }); }
    for (const q of [-1, 1]) { b.pic(2.6, 5.2, runes(`idol${q}`, 5, 10), q * 6.1, 3.2, -0.04); b.box(2.9, 0.24, 0.3, DEEP, q * 6.1, 0.55, 0, { c: 0.05 }); b.box(2.9, 0.24, 0.3, DEEP, q * 6.1, 5.9, 0, { c: 0.05 }); }
    b.box(5.4, 0.9, 0.24, '#4a80f0', 0, 11.0, -0.1, { c: 0.08 }); b.pic(5.2, 0.74, words('idol', 1024, 146, ['Я НЕ РОБОТ (НЕ ТОЧНО)'], '#4a80f0', '#ffffff'), 0, 11.0, 0.025);
    crown(b, new THREE.Vector3(-6.9, 7.2, 0.2), 0.9, 6, 4, () => 0.44); crown(b, new THREE.Vector3(6.9, 7.4, 0.2), 0.9, 6, 0, () => 0.6);
  } },
};
