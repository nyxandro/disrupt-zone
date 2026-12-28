/** Служебная часть: шкафы, тележки, бумага, подарки, лампы, вывески, картины. */
import * as THREE from 'three';
import { Builder, dynamic, glass, instantiate } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { tickShared } from '../../../../world/props/paint';
import { litArt, ratio, tagArt } from '../art';
import { BACK, C, X90, Z90, lit, neonSmile, papers, raw, ringForm, tag, tubeLight } from './kit';

const folder = (b: Builder, x: number, y: number, z: number, r: readonly [number, number, number], c: string = C.pink) => b.in(x, y, z, r, () => { b.box(0.26, 0.33, 0.035, c, 0, 0, 0, { c: 0.008 }); raw(b, 0.245, 0.315, 0.026, C.paper, 0.012, 0.004, 0); tag(b, 'folder', 0.25, 0, 0, 0.0185); });

const cabinet: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const body = [C.pink, C.mint, C.blush][v]!, face = [C.blush, '#d6f7ec', C.white][v]!; b.box(1.24, 2.05, 0.5, body, 0, 1.05, -0.05, { c: 0.05 }); b.box(1.28, 0.08, 0.56, C.plum, 0, 0.04, -0.03, { c: 0.02 }); b.box(1.28, 0.05, 0.56, C.white, 0, 2.1, -0.03, { c: 0.02 });
  // Нижние ящики держатся дольше верхних: шкаф пустеет сверху вниз.
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.as('door', () => {
    const open = (v === 0 && i === 2 && s > 0) || (v === 1 && i === 3 && s < 0) || (v === 2 && i === 1 && s > 0), z = open ? 0.33 : 0.2, x = s * 0.305, y = 0.34 + i * 0.475; b.box(0.57, 0.43, open ? 0.03 : 0.05, face, x, y, z, { c: 0.03, f: 'gloss' }); if (open) { raw(b, 0.52, 0.34, 0.12, C.ink, x, y - 0.02, 0.262); for (let k = 0; k < 5; k++) b.box(0.44, 0.3, 0.012, k % 2 ? C.paper : C.gold, x, y + 0.05, 0.2 + k * 0.026, { r: [-0.08 * k, 0, 0.03 * (k - 2)], c: 0 }); }
    b.cyl(0.016, 0.016, 0.2, C.gold, x, y - 0.07, z + 0.045, { r: Z90, seg: 8, f: 'metal' }); tag(b, ['drawerA', 'drawerB', 'drawerC', 'drawerD'][(i + (s > 0 ? 1 : 0) + v) % 4]!, 0.26, x, y + 0.08, z + (open ? 0.017 : 0.027));
  }, { slide: true, inside: 'shelves', at: i < 2 ? 3 : 2 });
  if (v === 2) { b.as('loose', () => folder(b, -0.3, 2.3, 0, [0, 0.4, 0])); b.as('loose', () => folder(b, 0.25, 2.16, 0, [Math.PI / 2, 0, 0.4], C.gold)); }
} };
const trolley: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  const c = v ? C.teal : C.hot; b.as('frame', () => { for (const y of [0.24, 0.72]) b.plate(1.3, 0.05, 0.7, 0.1, C.white, 0, y, 0); }); for (const x of [-0.62, 0.62]) for (const z of [-0.32, 0.32]) { b.as('frame', () => b.cyl(0.025, 0.025, 0.95, C.steel, x, 0.6, z, { seg: 8, f: 'metal' })); b.as('part', () => { b.cyl(0.075, 0.075, 0.05, C.ink, x, 0.075, z, { r: X90, seg: 12 }); b.cyl(0.03, 0.03, 0.055, C.gold, x, 0.075, z, { r: X90, seg: 8 }); }); }
  b.tube([[-0.62, 1.07, -0.32], [-0.72, 1.12, -0.2], [-0.72, 1.12, 0.2], [-0.62, 1.07, 0.32]], 0.025, c, { seg: 10, rad: 6 });
  for (let i = 0; i < 9; i++) b.as('loose', () => folder(b, -0.46 + i * 0.115, 0.92, (i % 3 - 1) * 0.05, [0, Math.PI / 2 + 0.05 * (i % 2), 0.04 * (i % 4 - 1.5)], [C.pink, C.mint, C.gold, C.lilac][i % 4]));
  // Стопки разъезжаются пополам: верх — раньше, низ — с последней полкой.
  b.in(-0.2, 0.27, 0, [0, 0.2, 0], () => { for (const q of [0, 1] as const) b.as('part', () => { for (let i = q * 4; i < q * 4 + 4; i++) b.box(0.44, 0.035, 0.32, i % 2 ? C.paper : C.blush, (i % 3 - 1) * 0.02, 0.02 + i * 0.037, 0, { r: [0, (i % 3 - 1) * 0.1, 0], c: 0 }); }, { at: q ? 2 : 3 }); }); b.in(0.36, 0.27, 0, [0, -0.3, 0], () => { for (const q of [0, 1] as const) b.as('part', () => { for (let i = q * 3; i < q * 3 + 3; i++) b.box(0.34, 0.04, 0.26, i % 2 ? C.paper : C.mint, 0, 0.02 + i * 0.042, 0, { r: [0, (i % 2) * 0.16, 0], c: 0 }); }, { at: q ? 2 : 3 }); });
} };
const sheets: PropSpec = { variants: 2, base: 1, make(b, v) { papers(b, 13, 0.006, 1.7, v + 1, v ? ['refused', 'refused', 'resume'] : ['resume', 'refused']); } };
const gift: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const [a, r] = ([[C.hot, C.gold], [C.teal, C.white], [C.gold, C.hot]] as const)[v]!; b.box(1.08, 0.84, 1.08, a, 0, 0.42, 0, { c: 0.04 }); for (const q of [0, 1]) b.box(q ? 0.2 : 1.1, 0.83, q ? 1.1 : 0.2, r, 0, 0.42, 0, { c: 0.02 });
  // Крышка слетает целиком вместе с лентой, под ней темнота, а в темноте — обещанная кружка.
  b.as('part', () => { b.cyl(0.21, 0.18, 0.4, C.white, 0.08, 0.27, 0.1, { seg: 16, f: 'gloss' }); b.cyl(0.18, 0.18, 0.01, '#4a2418', 0.08, 0.472, 0.1, { seg: 14 }); b.add(ringForm(0.11, 0.032, 14, 6), C.white, 0.31, 0.28, 0.1, { f: 'gloss' }); tag(b, 'loser', 0.24, 0.08, 0.28, 0.305); }, { at: 3 });
  raw(b, 0.98, 0.02, 0.98, C.ink, 0, 0.838, 0); b.as('part', () => { b.box(1.16, 0.18, 1.16, a, 0, 0.9, 0, { c: 0.04, f: 'gloss' }); for (const q of [0, 1]) b.box(q ? 0.2 : 1.18, 0.21, q ? 1.18 : 0.2, r, 0, 0.9, 0, { c: 0.02 }); });
  for (const s of [-1, 1]) for (const q of [0, 1]) b.as('loose', () => b.add(ringForm(0.13, 0.045, 14, 6), r, q ? 0 : s * 0.13, 1.09, q ? s * 0.13 : 0, { r: [0, q ? Math.PI / 2 : 0, s * 0.7], s: [1, 0.8, 1.6] })); b.as('loose', () => b.puff(0.12, 0.12, 0.12, r, 0, 1.03, 0, { p: 2.4, seg: 2 })); tag(b, `gift${v}`, 0.5, 0.0, 0.42, 0.592, [0, 0, 0.06]); tag(b, `gift${v}`, 0.5, 0.592, 0.42, 0, [0, Math.PI / 2, -0.05]);
} };
const plinth: PropSpec = { variants: 1, base: 0.6, make(b) {
  // На ней лежит личное дело: тумба цельная, с неё слетают только черепа, облицовка и неон.
  b.as('frame', () => { b.cyl(0.48, 0.5, 0.1, C.plum, 0, 0.05, 0, { seg: 24 }); b.cyl(0.36, 0.4, 0.56, C.blush, 0, 0.38, 0, { seg: 24 }); b.cyl(0.47, 0.43, 0.12, C.gold, 0, 0.73, 0, { seg: 24, f: 'metal' }); }, { whole: true });
  b.as('loose', () => b.lamp(ringForm(0.4, 0.02), C.neon, 2.4, 0, 0.64, 0, { r: X90 })); for (let i = 0; i < 4; i++) b.in(0, 0.36, 0, [0, i * Math.PI / 2, 0], () => {
    b.as('part', () => { b.add(F.form('hr-plinthShell', () => new THREE.CylinderGeometry(0.385, 0.425, 0.56, 7, 1, false, -Math.PI / 4, Math.PI / 2)), C.white, 0, 0.02, 0, { f: 'gloss' }); tag(b, 'skull', 0.26, 0, 0, 0.415); }, { at: ([2, 1, 3, 2] as const)[i]! });
  });
} };

/** Гроздь шаров на тросиках. */
const lamp: PropSpec = { variants: 3, base: 1, make(b, v) {
  const set = v === 2 ? [[-0.6, 1.5, 0, 0.3], [0.55, 1.75, 0.2, 0.24], [0, 1.15, -0.1, 0.2]] as const : [[0, 1.0, 0, 0.52], [-0.75, 1.55, 0.3, 0.34], [0.72, 1.4, -0.3, 0.38], [0.3, 1.95, 0.6, 0.25], [-0.35, 2.05, -0.55, 0.26]] as const; b.cyl(0.5, 0.42, 0.08, C.gold, 0, 2.56, 0, { seg: 20, f: 'metal' });
  set.forEach(([x, y, z, r], i) => b.as('part', () => { b.cyl(0.012, 0.012, 2.52 - y - r, C.gold, x, (2.52 + y + r) / 2, z, { seg: 5, f: 'metal', c: 0 }); b.lamp(F.puff(r * 2, r * 2, r * 2, 2.05, 3), i % 3 === 1 && v === 1 ? '#ffb7d2' : i % 3 === 2 && v === 1 ? '#b9f5e2' : C.warm, 1.35, x, y, z); b.cyl(r * 0.4, r * 0.5, 0.1, C.gold, x, y + r * 0.96, z, { seg: 12, f: 'metal' }); }, { at: i % 2 ? 2 : 3 }));
} };
/** Люстра-улыбка на весь атриум. 1 — для кабинета: золото и подвески. */
const chandelier: PropSpec = { variants: 2, base: 1, make(b, v) {
  // Люстра не падает: каркас цельный, сыплются шары, подвески и улыбки.
  const m = v ? C.gold : C.white, l = v ? '#ffd9a0' : C.warm; b.as('frame', () => { b.cyl(0.06, 0.06, 3.7, C.gold, 0, 4.15, 0, { seg: 8, f: 'metal' }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; b.tube([[0, 3.0, 0], [Math.cos(a) * 1.05, 2.72, Math.sin(a) * 1.05], [Math.cos(a) * 2.1, 2.52, Math.sin(a) * 2.1]], 0.025, C.gold, { seg: 5, rad: 4, f: 'metal' }); } b.add(ringForm(3.6, 0.13, 44, 6), m, 0, 3.5, 0, { r: X90, f: v ? 'metal' : 'gloss' }); b.add(ringForm(2.1, 0.1, 32, 6), v ? C.rose : C.pink, 0, 2.5, 0, { r: X90, f: 'gloss' }); b.lamp(ringForm(3.6, 0.07, 44, 4), v ? '#ffb45a' : C.neon, 1.9, 0, 3.34, 0, { r: X90 }); b.lamp(ringForm(2.1, 0.06, 32, 4), v ? '#ff6aa0' : C.neonMint, 1.9, 0, 2.37, 0, { r: X90 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.tube([[0, 5.6, 0], [Math.cos(a) * 1.9, 4.9, Math.sin(a) * 1.9], [Math.cos(a) * 3.6, 3.56, Math.sin(a) * 3.6]], 0.035, C.gold, { seg: 8, rad: 5, f: 'metal' }); }
    b.puff(1.5, 1.5, 1.5, m, 0, 1.6, 0, { p: 2.05, seg: 6, f: v ? 'metal' : 'gloss' });
  }, { whole: true });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; b.as('part', () => b.cyl(0.14, 0.2, 0.16, C.gold, Math.cos(a) * 3.6, 3.68, Math.sin(a) * 3.6, { seg: 10, f: 'metal' }), { at: 3 }); b.as('loose', () => b.lamp(F.puff(0.62, 0.62, 0.62, 2.05, 3), l, 1.4, Math.cos(a) * 3.6, 4.0, Math.sin(a) * 3.6), { at: i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3 }); if (v) b.as('loose', () => b.puff(0.12, 0.42, 0.12, '#ffe9c8', Math.cos(a + 0.22) * 3.6, 3.1, Math.sin(a + 0.22) * 3.6, { p: 2, seg: 2, f: 'gloss' }), { at: i % 2 ? 1 : 2 }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2; b.as('loose', () => b.lamp(F.puff(0.46, 0.46, 0.46, 2.05, 2), v ? '#ffb7c8' : '#ffd0e2', 1.4, Math.cos(a) * 2.1, 2.86, Math.sin(a) * 2.1), { at: i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3 }); }
  for (let i = 0; i < 4; i++) b.in(0, 1.6, 0, [0, i * Math.PI / 2, 0], () => b.as('part', () => neonSmile(b, 0.62, 0, 0, 0.7, v ? '#ff5a92' : C.neon, 2.4), { at: i % 2 ? 2 : 3 }));
} };
const garland: PropSpec = { variants: 3, base: 1, make(b, v) { const pt = (k: number) => [(k - 0.5) * 5.9, 0.78 - Math.sin(((k * 3) % 1) * Math.PI) * 0.42, 0.12] as const, pts = Array.from({ length: 19 }, (_, i) => pt(i / 18)); b.tube(pts, 0.02, C.pine, { seg: 30, rad: 3 }); for (let i = 0; i < 24; i++) { const [x, y, z] = pt((i + 0.5) / 24), c = [C.neon, C.gold, C.neonMint, C.lilac][(i + v) % 4]!; b.lamp(F.puff(0.1, 0.15, 0.1, 2.2, 1), c, 2.3, x, y - 0.11, z + 0.01); } } };

// ───────────────────────── Стены ─────────────────────────
const poster: PropSpec = { variants: 8, base: 1, make(b, v) { b.box(1.28, 1.76, 0.03, v % 2 ? C.teal : C.hot, 0, 0.9, 0.015, { c: 0.008 }); tag(b, `p${v}`, 1.2, 0, 0.9, 0.032); for (const s of [-1, 1]) b.puff(0.05, 0.05, 0.03, C.gold, s * 0.56, 1.7, 0.035, { p: 2.2, seg: 1, f: 'metal' }); } };
const portrait: PropSpec = { variants: 4, base: 1, make(b, v) {
  b.as('part', () => tag(b, `portrait${v}`, 2.9, 0, 2.3, 0.07)); for (const [x, y, w, h] of [[0, 4.38, 3.36, 0.28], [0, 0.22, 3.36, 0.28], [-1.56, 2.3, 0.28, 4.3], [1.56, 2.3, 0.28, 4.3]] as const) { b.box(w, h, 0.16, C.gold, x, y, 0.08, { c: 0.06, f: 'metal' }); b.box(w > h ? w - 0.3 : 0.08, h > w ? h - 0.3 : 0.08, 0.05, C.rose, x, y, 0.18, { c: 0.02 }); }
  for (const s of [-1, 1]) for (const t of [0.22, 4.38]) b.as('loose', () => b.puff(0.4, 0.4, 0.2, C.gold, s * 1.56, t, 0.12, { p: 2.6, seg: 3, f: 'metal' })); b.as('loose', () => b.puff(0.7, 0.4, 0.2, C.gold, 0, 4.42, 0.12, { p: 2.6, seg: 3, f: 'metal' }));
} };
const banner: PropSpec = { variants: 3, base: 1, make(b, v) {
  // Полотно рвётся снизу вверх: низ с кистями, середина, верх висит на древке до конца.
  const art = tagArt(`banner${v}`), h = 2.4 * ratio(`banner${v}`), strip = (k0: number, k1: number) => b.pic(2.4, h * (k1 - k0), { ...art, v0: art.v0 + (art.v1 - art.v0) * k0, v1: art.v0 + (art.v1 - art.v0) * k1 }, 0, 3.98 + h * ((k0 + k1) / 2 - 0.5), 0.05);
  b.as('part', () => { strip(0, 0.3); b.cyl(0.05, 0.05, 2.5, C.gold, 0, 0.26, 0.07, { r: Z90, seg: 10, f: 'metal' }); for (let i = 0; i < 11; i++) b.cyl(0.02, 0.05, 0.16, C.gold, -1.1 + i * 0.22, 0.12, 0.06, { seg: 6 }); }); b.as('part', () => { strip(0.3, 0.64); }, { at: 3 });
  b.as('frame', () => { strip(0.64, 1); b.cyl(0.06, 0.06, 2.6, C.gold, 0, 7.76, 0.07, { r: Z90, seg: 10, f: 'metal' }); }, { whole: true }); for (const s of [-1, 1]) b.as('loose', () => b.puff(0.18, 0.18, 0.18, C.gold, s * 1.3, 7.76, 0.07, { p: 2.1, seg: 3, f: 'metal' }));
} };
const neon: PropSpec = { variants: 6, base: 1, make(b, v) { b.plate(4.3, 0.06, 1.12, 0.3, C.plum, 0, 0.575, 0.04, { r: X90 }); lit(b, `n${v}`, 4.1, 0, 0.575, 0.075); for (const x of [-1.6, 1.6]) b.cyl(0.04, 0.04, 0.06, C.gold, x, 0.575, 0.03, { r: X90, seg: 8 }); } };
const sign: PropSpec = { variants: 6, base: 1, make(b, v) { b.box(2.56, 0.6, 0.06, C.white, 0, 0.31, 0.03, { c: 0.03 }); tag(b, `s${v}`, 2.36, 0, 0.31, 0.062); } };
const clock: PropSpec = { variants: 1, base: 1, make(b) { b.cyl(0.74, 0.74, 0.1, C.gold, 0, 0.75, 0.05, { r: X90, seg: 32, f: 'metal' }); b.art(F.form('hr-dial', () => new THREE.CircleGeometry(0.64, 32)), litArt('clock'), 0, 0.75, 0.104); b.as('part', () => b.add(ringForm(0.69, 0.055, 36, 6), C.hot, 0, 0.75, 0.1, { f: 'gloss' })); } };
/** Двери лифта: створки, табло, кнопка «вниз, только вниз». */
const liftdoor: PropSpec = { variants: 2, base: 0.7, shared: true, make(b, v) {
  b.box(2.5, 3.1, 0.1, C.white, 0, 1.55, 0.04, { c: 0.06 }); // Створки падают по одной, за ними шахта.
  raw(b, 1.94, 2.56, 0.012, C.ink, 0, 1.33, 0.096); for (const s of [-1, 1]) b.as('part', () => { b.box(0.98, 2.62, 0.06, v ? C.mint : C.pink, s * 0.5, 1.33, 0.1, { c: 0.03, f: 'gloss' }); b.box(0.7, 2.2, 0.02, v ? '#d6f7ec' : C.blush, s * 0.5, 1.33, 0.135, { c: 0.01 }); b.cyl(0.02, 0.02, 0.5, C.gold, s * 0.08, 1.3, 0.16, { seg: 8, f: 'metal' }); if (!v && s > 0) tag(b, 'lift0', 0.42, 0.5, 1.6, 0.147, [0, 0, 0.06]); }, { at: s > 0 ? 2 : 3 }); b.as('loose', () => raw(b, 0.02, 2.62, 0.02, C.ink, 0, 1.33, 0.135));
  b.as('part', () => { b.box(1.6, 0.34, 0.08, C.ink, 0, 2.87, 0.1, { c: 0.04 }); lit(b, 'liftTop', 1.5, 0, 2.87, 0.142); }, { at: 3 }); b.as('loose', () => { b.box(0.14, 0.3, 0.05, C.plum, 1.14, 1.25, 0.1, { c: 0.02 }); b.lamp(F.cyl(0.035, 0.035, 0.02, 10), C.neon, 2.4, 1.14, 1.2, 0.13, { r: X90 }); });
} };

/** Табло приёмной: ваш номер и тот, кого принимают. Цифры листает живость уровня через BOARD. */
const BW = 1024, BH = 256;
let board: { t: THREE.CanvasTexture; g: CanvasRenderingContext2D } | undefined;
function boardFace() {
  if (board) return board;
  const c = document.createElement('canvas'); c.width = BW; c.height = BH; const g = c.getContext('2d'); if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для табло');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; board = { t, g }; drawBoard(17, false); return board;
}
export function drawBoard(now: number, hot: boolean) {
  const { g, t } = boardFace(), say = (s: string, x: number, y: number, size: number, c: string, max: number, align: CanvasTextAlign = 'center') => { g.font = `900 ${size}px "Arial Black", Impact, "DejaVu Sans", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, max); };
  g.fillStyle = '#2a1038'; g.fillRect(0, 0, BW, BH); g.fillStyle = 'rgba(255,79,150,.09)'; for (let y = 0; y < BH; y += 8) g.fillRect(0, y, BW, 3); g.fillStyle = '#ff4f96'; g.fillRect(BW / 2 - 3, 18, 6, BH - 36);
  say('ПРИНИМАЕМ', 256, 46, 44, '#ff9cc4', 440); say(now.toLocaleString('ru-RU'), 256, 150, now > 99999 ? 104 : 150, hot ? '#ffd23f' : '#ff4f96', 470); say('ВАШ НОМЕР', 768, 46, 44, '#8ff2da', 440); say('9 999 999', 768, 150, 104, '#3cecc4', 470); say(hot ? 'НЕ ТОЛПИТЕСЬ' : 'ждать осталось: всю жизнь', 512, 234, 26, '#fff', 900); t.needsUpdate = true;
}
const boardProp: PropSpec = { variants: 1, base: 1, make(b) { b.box(9, 2.3, 0.2, C.plum, 0, 1.15, 0.1, { c: 0.08 }); b.box(8.7, 2.05, 0.05, C.gold, 0, 1.15, 0.2, { c: 0.04, f: 'metal' }); raw(b, 8.44, 1.94, 0.008, C.ink, 0, 1.15, 0.224); for (const x of [-3.6, 3.6]) b.cyl(0.04, 0.04, 1.2, C.gold, x, 2.8, 0.1, { seg: 6, f: 'metal' }); tubeLight(b, [[-4.3, 0.06, 0.24], [0, 0.06, 0.24], [4.3, 0.06, 0.24]], 0.03, C.neonMint, 2); },
  live(group) { const m = dynamic(new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.9), new THREE.MeshBasicMaterial({ map: boardFace().t, toneMapped: false }))); m.position.set(0, 1.15, 0.24); group.add(m); return (dt, t) => tickShared(dt, t); } }; // своя функция, а не общая: иначе мир не узнает, что у табло есть живая часть, и цифры повиснут на разбитом

// ───────────────────────── Крупное ─────────────────────────
/** Ёлка из папок с отказами: ярусы, шары-улыбки, печать вместо звезды. */
const tree: PropSpec = { variants: 2, base: 0.55, make(b, v) {
  b.cyl(1.7, 1.9, 0.5, C.white, 0, 0.25, 0, { seg: 28, f: 'gloss' }); b.lamp(ringForm(1.86, 0.03, 40, 5), C.neon, 2.2, 0, 0.36, 0, { r: X90 }); const tiers = 9;
  // Верхушка съезжает ярусами вместе с куском ствола, низ стоит всегда: в нём прячутся. Колоть сотню папок на осколки дорого и незачем.
  b.as('frame', () => b.cyl(0.36, 0.4, 5.1, '#8a5a3a', 0, 2.75, 0, { seg: 10 }), { whole: true }); b.as('part', () => b.cyl(0.35, 0.36, 2.5, '#8a5a3a', 0, 6.55, 0, { seg: 10 }), { at: 3 });
  const cone = (k: number) => { const q = k / (tiers - 1), R = 2.3 * (1 - q) + 0.34; b.cyl(R * 0.16, R * 0.86, 0.95, '#1f6e4c', 0, 1.0 + q * 6.4, 0, { seg: 12, f: 'soft', c: 0 }); };
  for (let k = 0; k < tiers; k++) { const q = k / (tiers - 1), y = 0.95 + q * 6.4, R = 2.3 * (1 - q) + 0.34, n = Math.max(6, Math.round(R * 8)), top = k > 4; const twig = (i: number) => { const a = (i / n) * 6.283 + k * 0.37, c = [C.leafDark, C.leaf, '#3fae7e', '#7fd9a8'][(i * 3 + k) % 4]!; b.in(Math.cos(a) * R * 0.62, y, Math.sin(a) * R * 0.62, [0, -a + Math.PI / 2, 0], () => { b.box(0.42 + (1 - q) * 0.16, 0.035, R * 0.86, c, 0, -R * 0.16, R * 0.1, { r: [0.5, 0, 0], c: 0 }); if ((i + k) % 3 === 0) tag(b, 'refused', 0.3, 0, -R * 0.33 + 0.05, R * 0.44, [-1.05, 0, 0]); }); };
    if (top) b.as('part', () => { cone(k); for (let i = 0; i < n; i++) twig(i); }, { at: k > 6 ? 2 : 3 }); else { b.as('frame', () => { cone(k); for (let i = 0; i < n; i++) if (i % 3) twig(i); }); for (let i = 0; i < n; i += 3) b.as('part', () => twig(i), { at: i % 6 ? 3 : 2 }); }
    for (let i = 0; i < 5 - Math.floor(q * 3); i++) { const a = (i / 5) * 6.283 + k * 1.1, r = R * 0.98; b.as('loose', () => b.puff(0.3, 0.3, 0.3, [C.hot, C.gold, C.white, C.lilac][(i + k) % 4]!, Math.cos(a) * r, y - R * 0.3 - 0.12, Math.sin(a) * r, { p: 2.05, seg: 3, f: 'gloss' }), { at: (i + k) % 3 ? 1 : 2 }); } }
  const spiral = Array.from({ length: 80 }, (_, i) => { const q = i / 79, a = q * 6.283 * 4.6, r = (2.35 * (1 - q) + 0.3) * 0.98; return [Math.cos(a) * r, 0.75 + q * 6.6, Math.sin(a) * r] as const; }); for (let i = 0; i < 80; i += 1) b.lamp(F.puff(0.1, 0.1, 0.1, 2.1, 1), [C.neon, C.gold, C.neonMint][i % 3]!, 2.4, ...spiral[i]!);
  // Верхушка: печать «ОТКАЗ».
  b.as('part', () => { b.cyl(0.12, 0.16, 0.42, '#8a4b2b', 0, 8.3, 0, { seg: 12, f: 'gloss' }); b.puff(0.4, 0.4, 0.4, '#8a4b2b', 0, 8.62, 0, { p: 2.1, seg: 4, f: 'gloss' }); b.box(0.8, 0.26, 0.5, C.gold, 0, 8.02, 0, { c: 0.05, f: 'metal' }); for (const s of [0, 1]) b.in(0, 8.02, 0, s ? BACK : [0, 0, 0], () => tag(b, 'bell', 0.6, 0, 0, 0.255)); }); if (v) b.in(0, 0.5, 1.75, [-0.2, 0, 0], () => tag(b, 'gift2', 0.9, 0, 0.3, 0.1));
} };
/** Обоюдно выгодное рукопожатие: рука человека исчезает по локоть. */
const statue: PropSpec = { variants: 1, base: 0.6, make(b) {
  // Рукопожатие распадается по пальцу, рукава и постамент стоят всегда: за ними прячутся.
  b.as('frame', () => { b.box(4.4, 1.1, 3.4, C.plum, 0, 0.55, 0, { c: 0.12 }); b.box(4.0, 0.4, 3.0, C.white, 0, 1.3, 0, { c: 0.08, f: 'gloss' }); }, { whole: true }); b.as('loose', () => b.lamp(F.box(4.42, 0.05, 3.42, 0), C.neon, 2, 0, 0.18, 0)); for (const s of [0, 1]) b.in(0, 0.62, 0, s ? BACK : [0, 0, 0], () => tag(b, 'statue', 2.9, 0, 0, 1.705));
  const G = { f: 'metal' as const }; b.in(0, 4.2, 0, [0, 0, 0.12], () => {
    // Робот слева: сегменты манжеты и пальцы-шарниры.
    b.in(-1.75, 0, 0, [0, 0, 0.5], () => { b.as('frame', () => b.cyl(0.62, 0.72, 1.9, C.steel, 0, -0.9, 0, { seg: 20, ...G })); for (const y of [-0.2, -0.8, -1.4]) b.as('loose', () => b.add(ringForm(0.7, 0.07, 28, 6), C.hot, 0, y, 0, { r: X90, f: 'gloss' }), { at: y < -1 ? 1 : y < -0.5 ? 2 : 3 }); }); b.as('part', () => b.puff(1.5, 1.35, 0.95, C.steel, -0.85, 0.35, 0, { p: 3.4, seg: 4, ...G }), { at: 3 }); for (let i = 0; i < 4; i++) b.as('part', () => { b.tube([[-0.3, 0.62 - i * 0.18, 0.44], [0.4, 0.66 - i * 0.2, 0.56], [0.95, 0.5 - i * 0.2, 0.42], [1.05, 0.34 - i * 0.18, 0.1]], 0.14, C.steel, { seg: 12, rad: 8, ...G }); b.puff(0.32, 0.32, 0.32, C.gold, 0.42, 0.66 - i * 0.2, 0.56, { p: 2.1, seg: 3, ...G }); }, { at: i === 0 ? 1 : i % 2 ? 2 : 3 });
    // Человек справа: рукав, запонка, ладонь тоньше — жмут сильнее.
    b.in(1.75, 0, 0, [0, 0, -0.5], () => { b.as('frame', () => { b.cyl(0.55, 0.8, 1.9, C.gold, 0, -0.95, 0, { seg: 20, ...G }); b.cyl(0.52, 0.52, 0.36, C.white, 0, 0.12, 0, { seg: 20, f: 'gloss' }); }); b.as('loose', () => b.puff(0.18, 0.18, 0.1, C.hot, 0, 0.12, 0.54, { p: 2.2, seg: 2 })); }); b.as('part', () => b.puff(1.25, 1.1, 0.7, C.gold, 0.8, 0.3, -0.06, { p: 3, seg: 4, ...G }), { at: 3 }); for (let i = 0; i < 4; i++) b.as('part', () => b.tube([[0.3, 0.5 - i * 0.18, -0.42], [-0.4, 0.55 - i * 0.19, -0.56], [-1.0, 0.42 - i * 0.18, -0.42]], 0.11, C.gold, { seg: 10, rad: 8, ...G }), { at: i % 2 ? 2 : 3 }); b.as('part', () => b.tube([[0.5, 0.75, 0.1], [0.1, 1.15, 0.2], [-0.35, 1.05, 0.25]], 0.15, C.gold, { seg: 10, rad: 8, ...G })); b.as('part', () => b.tube([[-0.5, 0.8, 0.1], [-0.05, 1.3, 0], [0.45, 1.2, -0.05]], 0.17, C.steel, { seg: 10, rad: 8, ...G }));
  }); for (const s of [-1, 1]) b.as('frame', () => b.cyl(0.5, 0.62, 1.6, s < 0 ? C.steel : C.gold, s * 2.35, 2.2, 0, { seg: 20, r: [0, 0, s * -0.12], ...G }));
} };
const tubeGlass = glass('#d9fff4', 0.2, 0.05);
/** Стояк пневмопочты: в стекле летят капсулы с судьбами. */
const pipe: PropSpec = { variants: 1, base: 0.7, make(b) { for (const y of [0.15, 3.4, 6.7, 9.85]) { b.as('frame', () => b.cyl(0.64, 0.64, 0.3, C.gold, 0, y, 0, { seg: 24, f: 'metal' }), { whole: true }); b.as('loose', () => b.lamp(ringForm(0.6, 0.025, 28, 5), C.neonMint, 2.2, 0, y + 0.19, 0, { r: X90 })); } b.raw(F.form('hr-pipe', () => new THREE.CylinderGeometry(0.52, 0.52, 9.7, 24, 1, true)), tubeGlass, 0, 5, 0); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.as('frame', () => b.cyl(0.035, 0.035, 9.7, C.pink, Math.cos(a) * 0.56, 5, Math.sin(a) * 0.56, { seg: 6 })); } b.as('loose', () => { b.box(0.96, 0.9 * ratio('pipe') + 0.06, 0.09, C.plum, 0, 1.6, 0.55, { c: 0.02 }); lit(b, 'pipe', 0.9, 0, 1.6, 0.598); }); },
  live(group, _v, seed) {
    const n = 5, m = capsules(n); group.add(m);
    return (_dt, t) => { for (let i = 0; i < n; i++) { const k = (((t * 0.62 + i * 1.37 + seed * 0.53) % 2.6) / 2.6), y = 0.3 + k * 9.3, on = (i + Math.floor((t * 0.62 + i * 1.37 + seed * 0.53) / 2.6)) % 3 !== 0; M.makeRotationY(t * 3 + i); M.setPosition(0, y, 0); if (!on) M.scale(ZERO); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; };
  } };
const M = new THREE.Matrix4(), ZERO = new THREE.Vector3(1e-4, 1e-4, 1e-4);
let capsule: { g: THREE.BufferGeometry; m: THREE.Material } | undefined;
function capsules(n: number) { if (!capsule) { const b = new Builder(1, 1); b.puff(0.62, 0.8, 0.62, C.hot, 0, 0, 0, { p: 3, seg: 4, f: 'gloss' }); const k = b.bake()[0]!; capsule = { g: k.geometry, m: k.material }; } const m = dynamic(new THREE.InstancedMesh(capsule.g, capsule.m, n)); m.frustumCulled = false; return m; }

/** Валы шредера на дне: сюда падает всё, что не удержалось на ленте. */
const shredder: PropSpec = { variants: 2, base: 0.6, make(b, v) { for (const s of [-1, 1]) b.box(0.7, 2.2, 5.3, C.plum, s * 10.7, 1.1, 0, { c: 0.1 }); b.box(21, 0.3, 5.2, C.ink, 0, 0.15, 0, { c: 0 }); for (const z of [-2.6, 2.6]) { raw(b, 21, 0.5, 0.14, C.hot, 0, 1.0, z); b.lamp(F.box(21, 0.08, 0.05, 0), C.neon, 2.4, 0, 1.32, z); } if (v) papers(b, 12, 2.05, 4, 7); },
  live(group, v, seed) {
    const rolls = [-1.25, 1.25].map((z, i) => { const b = new Builder(2.6, 0.7); b.cyl(0.62, 0.62, 20.4, i ? C.pink : C.steel, 0, 0, 0, { r: Z90, seg: 12, f: 'metal' }); for (let k = 0; k < 34; k++) for (let q = 0; q < 5; q++) { const a = (q / 5) * 6.283 + k * 0.5; b.in(-9.9 + k * 0.6, Math.cos(a) * 0.78, Math.sin(a) * 0.78, [a, 0, 0], () => b.box(0.26, 0.42, 0.2, k % 2 ? C.gold : C.white, 0, 0, 0, { c: 0.04, f: 'metal' })); } const r = dynamic(instantiate(b.bake())); r.position.set(0, 1.15, z); group.add(r); return r; });
    return (_dt, t) => { rolls[0]!.rotation.x = t * 2.2 + seed; rolls[1]!.rotation.x = -t * 2.2 + v; };
  } };
export const REAR = { cabinet, trolley, papers: sheets, gift, plinth, lamp, chandelier, garland, poster, portrait, banner, neon, sign, clock, liftdoor, board: boardProp, tree, statue, pipe, shredder };
