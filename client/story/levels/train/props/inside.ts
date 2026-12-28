/** Начинка вагонов: ресторан «Доширак-экспресс», сломанный вагон QA и вагон правления. */
import * as THREE from 'three';
import { glass, seeded, type Builder } from '../../../../world/props/build';
import { bar, piece, raw, rod } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { lit, tag, tagArt } from '../art';
import { BACK, T, X90, Z90, drum } from './cars';

/** Плошка дошика с вилкой и паром-надеждой. */
function doshik(b: Builder, x: number, y: number, z: number, c: string, s = 1) {
  b.as('loose', () => b.in(x, y, z, [0, x * 3, 0], () => { b.cyl(0.13, 0.09, 0.11, c, 0, 0.055, 0, { seg: 14 }); b.cyl(0.115, 0.115, 0.02, '#ffcf6a', 0, 0.105, 0, { seg: 14 }); for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.045 + i * 0.012, 0.008, 4, 12, 4.5), '#ffe9a8', (i % 2 - 0.5) * 0.04, 0.12, (i % 3 - 1) * 0.03, { r: [-Math.PI / 2, 0, i * 1.4] }); raw(b, 0.012, 0.16, 0.02, '#ffffff', 0.06, 0.17, 0, { r: [0.1, 0, -0.5] }); b.puff(0.05, 0.05, 0.05, '#ff8a5a', -0.03, 0.12, 0.03, { seg: 2 }); }, s));
}
const booth: PropSpec = { variants: 4, base: 0.62, make(b, v) {
  const c = ['#d8483c', '#1fa7a0', '#d8483c', '#e8a23a'][v];
  for (const s of [-1, 1]) {
    b.box(1.46, 0.36, 0.5, '#7c3a30', 0, 0.2, s * 0.87, { c: 0.03 }); b.as('part', () => b.puff(1.46, 0.2, 0.56, c, 0, 0.42, s * 0.84, { p: 5, seg: 3, f: 'gloss' })); b.box(1.48, 0.72, 0.14, '#7c3a30', 0, 0.84, s * 1.07, { c: 0.04 });
    for (let i = 0; i < 4; i++) b.as('part', () => b.puff(0.36, 0.62, 0.14, c, -0.54 + i * 0.36, 0.83, s * 0.98, { p: 4, seg: 3, f: 'gloss' }), { at: i % 2 ? 2 : 3 }); b.add(drum(0.035, 1.46, 8), T.brass, 0, 1.2, s * 1.07, { r: X90, f: 'metal' });
  }
  b.as('part', () => { b.box(1.44, 0.06, 0.62, '#fff3df', 0, 0.74, 0, { c: 0.02 }); raw(b, 1.46, 0.035, 0.64, T.brass, 0, 0.735, 0, { f: 'metal' }); }, { at: 3 }); b.as('frame', () => { b.cyl(0.06, 0.06, 0.7, T.steel, 0.3, 0.36, 0, { seg: 10, f: 'metal' }); b.cyl(0.22, 0.24, 0.04, T.steel, 0.3, 0.03, 0, { seg: 14, f: 'metal' }); });
  doshik(b, 0.38, 0.77, -0.12, '#d01530', 1.15); if (v !== 2) doshik(b, -0.2, 0.77, 0.14, '#ff8a3a', 1.15); else b.in(-0.1, 0.8, 0.05, [1.3, 0.2, 0.5], () => doshik(b, 0, 0, 0, '#ff8a3a', 1.15));
  b.as('loose', () => { b.box(0.13, 0.13, 0.09, T.steel, -0.55, 0.835, 0, { c: 0.02, f: 'metal' }); raw(b, 0.1, 0.09, 0.02, '#ffffff', -0.55, 0.92, 0); }); b.as('loose', () => { b.cyl(0.04, 0.05, 0.16, T.alarm, -0.42, 0.85, -0.16, { seg: 10 }); b.cyl(0.02, 0.035, 0.05, T.snow, -0.42, 0.955, -0.16, { seg: 8 }); });
} };
/** Стойка: лицом в -X проёма стоят гости, поэтому панель и табуреты с той стороны. */
const barCounter: PropSpec = { variants: 1, base: 0.6, make(b) {
  b.box(0.6, 0.98, 5.1, '#8e4030', 0.05, 0.5, 0, { c: 0.03 }); b.box(0.75, 0.07, 5.2, '#fff3df', 0, 1.05, 0, { c: 0.025, f: 'gloss' }); raw(b, 0.77, 0.03, 5.22, T.brass, 0, 1.03, 0, { f: 'metal' });
  for (let i = 0; i < 9; i++) { b.box(0.04, 0.7, 0.46, '#a4503a', -0.262, 0.52, -2.24 + i * 0.56, { c: 0.02 }); raw(b, 0.02, 0.5, 0.05, T.brass, -0.285, 0.52, -1.96 + i * 0.56); } b.add(drum(0.03, 5, 8), T.brass, -0.33, 0.17, 0, { r: Z90, f: 'metal' }); b.pic(4.6, 0.32, tagArt('bar'), -0.288, 0.86, 0, { r: [0, -Math.PI / 2, 0] });
  // Пирамида из дошика: золотой запас ресторана.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) b.box(0.2, 0.12, 0.2, ['#d01530', '#ff8a3a', '#ffc928'][(i + r) % 3], 0.12, 1.145 + r * 0.122, -0.36 + i * 0.22 + r * 0.11, { c: 0.02 });
  b.as('loose', () => { b.cyl(0.11, 0.11, 0.24, glassy, 0, 1.2, 2.2, { seg: 12 }); for (let i = 0; i < 5; i++) rod(b, 0.008, 0.008, 0.3, '#ffffff', 0.03 * (i - 2), 1.3, 2.2, { r: [0.1 * (i - 2), 0, 0.12 * (i - 2)], seg: 4 }); }); b.as('part', () => { b.box(0.3, 0.22, 0.26, T.navy, 0.05, 1.19, -2.1, { c: 0.03 }); bar(b, 0.02, 0.08, 0.18, T.lime, 2, -0.105, 1.24, -2.1); });
} };
const glassy = '#9fd8ee';
/** Самовар-кластер: три конфорки, четыре ядра, ноль чая. */
const samovar: PropSpec = { variants: 2, base: 0.7, make(b, v) {
  b.add(F.turn([[0.12, 0], [0.2, 0.02], [0.13, 0.08], [0.12, 0.13], [0.23, 0.2], [0.28, 0.36], [0.25, 0.52], [0.16, 0.6], [0.15, 0.64], [0.2, 0.66], [0.2, 0.69], [0.08, 0.72], [0.001, 0.72]], 22), v ? T.copper : T.brass, 0, 0, 0, { f: 'metal' }); b.as('part', () => { b.cyl(0.07, 0.09, 0.1, '#ffffff', 0, 0.76, 0, { seg: 12 }); b.puff(0.18, 0.13, 0.18, '#d01530', 0, 0.85, 0, { p: 2.4, seg: 3 }); });
  for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.07, 0.016, 6, 14), v ? T.copper : T.brass, s * 0.31, 0.4, 0, { f: 'metal' }); b.tube([[0, 0.2, 0.24], [0, 0.2, 0.34], [0, 0.14, 0.36]], 0.022, T.brass, { seg: 6 }); raw(b, 0.03, 0.09, 0.03, T.alarm, 0, 0.27, 0.3); for (let i = 0; i < 4; i++) bar(b, 0.03, 0.03, 0.02, [T.lime, T.cyan, T.alarm, T.lime][i], 3, -0.09 + i * 0.06, 0.43, 0.275);
} };
const menuBoard: PropSpec = { variants: 1, base: 1, shared: true, make(b) { b.box(2.2, 1.1, 0.05, '#7c3a30', 0, 0.55, 0.025, { c: 0.015 }); lit(b, 'board', 2.04, 0, 0.55, 0.052); for (const x of [-0.8, 0, 0.8]) { rod(b, 0.02, 0.02, 0.1, T.brass, x, 1.12, 0.06, { r: Z90, seg: 6 }); b.lamp(F.puff(0.08, 0.06, 0.08, 2.2, 2), '#ffd59a', 3, x, 1.1, 0.13); } } };
/** Потолочный светильник: ресторан, QA (мигает живьём) и правление. */
const cabinLamp: PropSpec = { variants: 3, base: 1, make(b, v) {
  if (v === 1) { b.box(0.5, 0.07, 0.34, T.pipe, 0, 0.34, 0, { c: 0.02 }); b.as('part', () => bar(b, 0.44, 0.04, 0.07, '#d8ffe6', 3.4, 0, 0.29, -0.08)); b.as('part', () => b.in(0.05, 0.22, 0.09, [0, 0, 0.42], () => bar(b, 0.44, 0.04, 0.07, '#d8ffe6', 1.2, 0, 0, 0))); b.tube([[0.2, 0.32, 0.1], [0.27, 0.2, 0.1], [0.24, 0.05, 0.12]], 0.012, T.alarm, { seg: 8 }); return; }
  rod(b, 0.02, 0.02, 0.18, T.brass, 0, 0.31, 0, { seg: 6 }); b.cyl(0.09, 0.09, 0.03, T.brass, 0, 0.39, 0, { seg: 12, f: 'metal' });
  if (v === 0) { b.as('part', () => b.add(F.turn([[0.05, 0.24], [0.1, 0.22], [0.27, 0.06], [0.29, 0.02], [0.27, 0.03], [0.08, 0.2]], 18), T.red, 0, 0, 0, { f: 'gloss' })); b.as('loose', () => b.lamp(F.puff(0.19, 0.17, 0.19, 2.2, 3), '#ffd59a', 4, 0, 0.09, 0)); } else { for (let i = 0; i < 6; i++) b.as('part', () => { const a = i * Math.PI / 3; b.tube([[0, 0.22, 0], [Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16], [Math.cos(a) * 0.26, 0.2, Math.sin(a) * 0.26]], 0.012, T.brass, { seg: 6 }); b.lamp(F.puff(0.06, 0.1, 0.06, 2, 2), '#ffe2a0', 4, Math.cos(a) * 0.26, 0.26, Math.sin(a) * 0.26); for (let k = 0; k < 2; k++) b.add(F.form('gem', () => new THREE.OctahedronGeometry(0.03)), '#dff4ff', Math.cos(a) * (0.1 + k * 0.12), 0.05 - k * -0.03, Math.sin(a) * (0.1 + k * 0.12), { f: 'gloss' }); }); }
} };

/** Рабочее место тестировщика: монитор разбит, клавиатура откушена. */
const qaDesk: PropSpec = { variants: 3, base: 0.6, shared: true, make(b, v) {
  b.in(0, 0, 0, [0, 0, v === 2 ? 0.05 : -0.035], () => { b.box(1.56, 0.05, 0.76, '#eefaf4', 0, 0.73, 0, { c: 0.015 }); for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) raw(b, 0.05, x > 0 && z > 0 && v === 1 ? 0.45 : 0.71, 0.05, T.pipe, x, x > 0 && z > 0 && v === 1 ? 0.48 : 0.355, z); if (v === 1) b.box(0.3, 0.24, 0.24, '#d01530', 0.7, 0.12, 0.3, { c: 0.02 }); });
  b.as('part', () => b.in(-0.2, 0.76, -0.1, [0, 0.12, v === 0 ? 0.16 : -0.05], () => { b.cyl(0.13, 0.15, 0.03, T.dark, 0, 0.015, 0, { seg: 12 }); raw(b, 0.05, 0.2, 0.05, T.dark, 0, 0.1, 0); b.box(0.72, 0.54, 0.07, '#e9eef8', 0, 0.42, 0, { c: 0.03 }); lit(b, (['crash0', 'crash1', 'crash2'] as const)[v], 0.62, 0, 0.42, 0.037); }));
  b.as('loose', () => { b.box(0.42, 0.03, 0.17, '#dfe6f5', -0.12, 0.775, 0.22, { c: 0.008, r: [0, -0.15, 0] }); for (let i = 0; i < 18; i++) raw(b, 0.032, 0.014, 0.03, i % 7 ? '#ffffff' : T.pink, -0.27 + (i % 6) * 0.055, 0.795, 0.17 + Math.floor(i / 6) * 0.045); });
  for (let i = 0; i < 4; i++) b.cyl(0.045, 0.036, 0.1, ['#ffffff', '#ffe45c', '#9be4ff', '#ffffff'][i], 0.36 + (i % 2) * 0.12, 0.81 + Math.floor(i / 2) * 0.09, -0.12 + (i % 2) * 0.05, { seg: 10 }); raw(b, 0.16, 0.012, 0.16, '#ffe45c', 0.55, 0.765, 0.24, { r: [0, 0.4, 0] }); raw(b, 0.16, 0.012, 0.16, '#ff9ccb', 0.4, 0.768, 0.28, { r: [0, -0.3, 0] });
} };
/** Банка с живыми багами: ползают, светятся, просятся в прод. */
const bugTank: PropSpec = {
  variants: 2, base: 0.62,
  make(b) { b.box(0.72, 0.42, 0.72, T.pipe, 0, 0.21, 0, { c: 0.04 }); tag(b, 'jar', 0.5, 0, 0.22, 0.365); tag(b, 'jar', 0.5, 0, 0.22, -0.365, BACK); b.cyl(0.36, 0.36, 0.05, T.brass, 0, 0.45, 0, { seg: 20, f: 'metal' }); b.as('loose', () => { b.cyl(0.37, 0.37, 0.09, T.brass, 0, 1.6, 0, { seg: 20, f: 'metal' }); b.cyl(0.08, 0.1, 0.07, T.dark, 0, 1.67, 0, { seg: 10 }); }); b.lamp(drum(0.3, 0.02, 18), T.lime, 1.6, 0, 0.49, 0); b.raw(F.cyl(0.345, 0.345, 1.08, 22, 0.01), glass('#c8ffe0', 0.24), 0, 1.02, 0); },
  live(group, v, seed) {
    const bugs = Array.from({ length: 5 }, () => piece(group, 'trainBug', 0.3, (b) => { b.puff(0.12, 0.08, 0.17, '#ff2f55', 0, 0.05, 0, { p: 2.4, seg: 3, f: 'gloss' }); b.puff(0.08, 0.06, 0.07, T.dark, 0, 0.05, 0.1, { p: 2.2, seg: 2 }); for (const s of [-1, 1]) { b.lamp(F.puff(0.025, 0.025, 0.02, 2, 2), '#fff6a8', 3, s * 0.025, 0.07, 0.135); for (let i = 0; i < 3; i++) b.tube([[s * 0.04, 0.05, -0.05 + i * 0.05], [s * 0.1, 0.08, -0.06 + i * 0.06], [s * 0.12, 0, -0.07 + i * 0.07]], 0.007, T.dark, { seg: 4, rad: 4 }); } }, 0.9)), r = seeded(seed * 5 + v + 1), k = bugs.map(() => [r() * 6.3, 0.5 + r(), r() * 6.3, 0.4 + r() * 0.9]);
    return (_dt, t) => {
      // Стекла больше нет, раз кого-то уже вытряхнуло: уцелевшие носятся по полу вокруг тумбы.
      const free = bugs.filter((o) => o.layers.mask === 0).length > 1, R = free ? 0.52 : 0.29;
      bugs.forEach((o, i) => { const [a, sp, ph, h] = k[i], q = a + t * sp * (free ? 2.5 : 1) * (i % 2 ? 1 : -1), y = free ? 0 : 0.62 + (Math.sin(t * h + ph) * 0.5 + 0.5) * 0.78, on = q + (free && i % 2 === 0 ? -0.4 : 0.4); o.position.set(Math.cos(q) * R, y, Math.sin(q) * R); o.lookAt(o.parent!.localToWorld(P.set(Math.cos(on) * R, y + (free ? 0 : 0.05), Math.sin(on) * R))); });
    };
  },
};
const P = new THREE.Vector3();
/** Стол, прилипший к потолку: гравитация отсутствует, тикет открыт. */
const ceilDesk: PropSpec = { variants: 1, base: 1, shared: true, make(b) {
  b.in(0, 1.3, 0, [0, 0, Math.PI], () => { b.as('frame', () => { b.box(1.5, 0.05, 0.7, '#eefaf4', 0, 0.72, 0, { c: 0.015 }); for (const x of [-0.66, 0.66]) for (const z of [-0.28, 0.28]) raw(b, 0.05, 0.7, 0.05, T.pipe, x, 0.35, z); }); b.as('part', () => { raw(b, 0.05, 0.2, 0.05, T.dark, 0.1, 0.84, -0.1); b.box(0.66, 0.46, 0.07, '#e9eef8', 0.1, 1.08, -0.1, { c: 0.03 }); lit(b, 'crash2', 0.56, 0.1, 1.08, -0.063); }); b.as('loose', () => { b.cyl(0.05, 0.04, 0.1, T.pink, -0.5, 0.8, 0.1, { seg: 10 }); b.cyl(0.16, 0.16, 0.03, '#5a3018', -0.5, 0.76, 0.1, { seg: 12 }); }); });
} };
/** Всплывшее окно ошибки: висит в воздухе и дёргается. */
const popup: PropSpec = {
  variants: 3, base: 1, make() { /* всё живое */ },
  live(group, v, seed) {
    const node = piece(group, `trainPopup${v}`, 1, (b) => { for (let i = 3; i > 0; i--) b.box(1.2, 0.74, 0.012, ['#9c98b4', '#b4b0c8', '#c6c2d8'][i - 1], i * 0.035, 0.45 - i * 0.035, -0.02 * i, { c: 0.004 }); lit(b, (['popup0', 'popup1', 'popup2'] as const)[v], 1.2, 0, 0.45, 0); lit(b, (['popup0', 'popup1', 'popup2'] as const)[v], 1.2, 0, 0.45, -0.075, BACK); }, 1);
    return (_dt, t) => { const k = t + seed * 1.7, tick = Math.sin(k * 2.1) > 0.93 ? 1 : 0; node.position.set(tick * Math.sin(k * 60) * 0.05, Math.sin(k * 1.3) * 0.05, 0); node.rotation.z = Math.sin(k * 0.8) * 0.04; };
  },
};
/** Листок на кафеле: приклеен скотчем, края отстали. */
const note: PropSpec = { variants: 3, base: 1, make(b, v) { b.in(0, 0.35, 0.012, [0, 0, [0.07, -0.05, 0.1][v]], () => { tag(b, (['note0', 'note1', 'note2'] as const)[v], 1, 0, 0, 0); for (const s of [-1, 1]) raw(b, 0.16, 0.06, 0.004, '#dfe8ff', s * 0.47, 0.3, 0.004, { r: [0, 0, s * -0.7] }); }); } };
const kanban: PropSpec = { variants: 2, base: 1, make(b, v) { b.box(2.6, 1.3, 0.04, T.pipe, 0, 0.65, 0.02, { c: 0.01 }); b.pic(2.5, 1.25, tagArt(v ? 'kanban1' : 'kanban0'), 0, 0.65, 0.043); raw(b, 2.3, 0.04, 0.05, T.steel, 0, 0.03, 0.05); for (let i = 0; i < 3; i++) rod(b, 0.012, 0.012, 0.13, ['#ff2f55', '#2f6fe0', '#1b1a2b'][i], -0.4 + i * 0.2, 0.065, 0.06, { r: X90, seg: 6 }); } };

const vipSofa: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  const c = v ? '#164a43' : '#7c1238'; b.puff(2.2, 0.36, 0.95, c, 0, 0.3, 0, { p: 6, seg: 4 }); b.puff(2.2, 0.72, 0.3, c, 0, 0.58, -0.35, { p: 5, seg: 4 }); for (const s of [-1, 1]) { b.puff(0.32, 0.52, 0.92, c, s * 1.0, 0.42, 0, { p: 4, seg: 3 }); b.add(drum(0.13, 0.03, 14), T.brass, s * 1.0, 0.6, 0.46, { r: Z90, f: 'metal' }); b.as('part', () => b.puff(0.98, 0.17, 0.66, v ? '#1f6458' : '#9c1a4a', s * 0.44, 0.5, 0.06, { p: 5, seg: 3 })); }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) b.puff(0.05, 0.05, 0.04, T.brass, -0.8 + i * 0.32 + k * 0.16 - 0.08, 0.62 + k * 0.18, -0.205, { p: 2, seg: 2 }); for (const x of [-1, 1]) for (const z of [-0.36, 0.36]) b.puff(0.12, 0.14, 0.12, T.brass, x * 0.95, 0.07, z, { p: 2.4, seg: 2 }); b.as('part', () => b.puff(0.42, 0.42, 0.16, '#ffcf5c', v ? 0.55 : -0.5, 0.72, -0.08, { p: 3, seg: 3, r: [-0.3, 0.3, 0.7] }), { at: 1 });
} };
const crystal = glass('#eaf8ff', 0.5), fizz = glass('#ffd76a', 0.86, 0.12), bottle = glass('#1f5c3c', 0.9, 0.12), cork = glass(T.brass, 0.96, 0.3);
const champagne: PropSpec = { variants: 1, base: 0.7, make(b) {
  b.cyl(0.42, 0.34, 0.7, '#3d1026', 0, 0.35, 0, { seg: 18, c: 0.03 }); b.cyl(0.45, 0.45, 0.05, T.brass, 0, 0.72, 0, { seg: 20, f: 'metal' }); tag(b, 'champ', 0.5, 0, 0.42, 0.405);
  const cup = (x: number, y: number, z: number, at: 1 | 2 | 3) => b.as('loose', () => { b.raw(F.turn([[0.045, 0], [0.012, 0.01], [0.012, 0.09], [0.075, 0.13], [0.085, 0.17], [0.07, 0.165], [0.001, 0.13]], 10), crystal, x, y, z); b.raw(F.cyl(0.066, 0.05, 0.02, 8), fizz, x, y + 0.152, z); }, { at });
  // Пирамида осыпается рядами, сверху вниз. Всё стеклянное, поэтому бьётся на месте, а не падает целым.
  for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let k = 0; k < 4 - l; k++) cup((i - (3 - l) / 2) * 0.17, 0.745 + l * 0.172, (k - (3 - l) / 2) * 0.17, ([3, 2, 1, 1] as const)[l]); b.as('loose', () => { b.raw(F.turn([[0.055, 0], [0.06, 0.02], [0.06, 0.2], [0.022, 0.29], [0.022, 0.36], [0.03, 0.365], [0.028, 0.38], [0.001, 0.38]], 12), bottle, 0.02, 1.44, 0); b.raw(F.cyl(0.028, 0.032, 0.09, 8), cork, 0.02, 1.78, 0); });
} };
/** Золотой основатель: в водолазке, с руками на экране времени. */
const goldBoss: PropSpec = { variants: 2, base: 0.68, make(b, v) {
  b.box(0.92, 0.5, 0.92, '#3d1026', 0, 0.25, 0, { c: 0.04 }); raw(b, 0.96, 0.05, 0.96, T.brass, 0, 0.5, 0, { f: 'metal' }); tag(b, v ? 'boss1' : 'boss0', 0.8, 0, 0.27, 0.4655); const g = '#ffca4a', m = { f: 'metal' as const };
  // Очки и телефон → голова → туловище; ноги стоят на тумбе вечно.
  for (const s of [-1, 1]) b.as('frame', () => { b.add(F.cyl(0.075, 0.09, 0.58, 10), g, s * 0.1, 0.82, 0, m); b.puff(0.14, 0.09, 0.26, g, s * 0.1, 0.56, 0.05, { p: 3, seg: 2, ...m }); }, { whole: true });
  b.as('part', () => {
    b.puff(0.34, 0.62, 0.26, g, 0, 1.36, 0, { p: 3.4, seg: 4, ...m }); b.tube([[-0.2, 1.56, 0], [-0.36, 1.32, 0.06], [-0.18, 1.2, 0.22]], 0.055, g, { seg: 8, ...m });
    if (v) b.tube([[0.2, 1.56, 0], [0.42, 1.7, 0.1], [0.44, 1.98, 0.2]], 0.055, g, { seg: 8, ...m }); else b.tube([[0.2, 1.56, 0], [0.36, 1.32, 0.06], [0.1, 1.24, 0.24]], 0.055, g, { seg: 8, ...m });
  }, { at: 3 });
  b.as('part', () => {
    b.puff(0.27, 0.32, 0.27, g, 0, 1.9, 0, { p: 2.3, seg: 4, ...m }); b.cyl(0.09, 0.1, 0.1, g, 0, 1.7, 0, { seg: 10, ...m }); b.tube([[-0.05, 1.83, 0.13], [0, 1.815, 0.14], [0.05, 1.83, 0.13]], 0.009, '#b0761c', { seg: 5 });
    if (!v) b.puff(0.3, 0.12, 0.3, g, 0, 2.05, -0.02, { p: 2.6, seg: 3, ...m });
  });
  b.as('loose', () => { for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.05, 0.011, 5, 14), '#b0761c', s * 0.06, 1.93, 0.125, m); });
  if (v) b.as('loose', () => b.box(0.13, 0.22, 0.012, g, 0.46, 2.1, 0.22, { c: 0.004, r: [-0.2, 0, 0.1], ...m }));
} };
const vipTable: PropSpec = { variants: 1, base: 0.65, make(b) {
  b.cyl(0.7, 0.7, 0.06, '#1b1a2b', 0, 0.74, 0, { seg: 26, f: 'gloss' }); b.add(new THREE.TorusGeometry(0.7, 0.03, 6, 30), T.brass, 0, 0.74, 0, { r: Z90, f: 'metal' }); b.cyl(0.08, 0.12, 0.66, T.brass, 0, 0.38, 0, { seg: 12, f: 'metal' }); b.cyl(0.36, 0.4, 0.06, T.brass, 0, 0.03, 0, { seg: 18, f: 'metal' });
  // Пачки «оптимизированного» фонда зарплат.
  for (let i = 0; i < 7; i++) b.as('loose', () => b.box(0.24, 0.07, 0.13, i % 3 ? '#59b878' : '#7fd49a', -0.28 + (i % 3) * 0.26, 0.805 + Math.floor(i / 3) * 0.072, -0.12 + (i % 2) * 0.05, { c: 0.006, r: [0, (i * 0.7) % 0.5 - 0.2, 0] }), { at: i % 2 ? 1 : 2 }); b.as('loose', () => b.box(0.32, 0.02, 0.24, '#e9eef8', 0.2, 0.785, 0.32, { c: 0.006, r: [0, 0.3, 0] })); b.as('loose', () => { b.cyl(0.08, 0.08, 0.025, T.brass, -0.36, 0.785, 0.3, { seg: 14, f: 'metal' }); b.tube([[-0.36, 0.8, 0.3], [-0.27, 0.83, 0.33], [-0.2, 0.82, 0.36]], 0.018, '#7c4a34', { seg: 5 }); b.lamp(F.box(0.02, 0.02, 0.02, 0), '#ff8a3a', 4, -0.2, 0.822, 0.362); });
} };
const garland: PropSpec = { variants: 2, base: 1, make(b, v) { const pts: [number, number, number][] = []; for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push([(k - 0.5) * 5.1, 0.45 - Math.abs(Math.sin(k * Math.PI * 3)) * 0.3, 0]); } b.tube(pts, 0.011, '#2f3560', { seg: 60, rad: 4 }); const c = v ? [T.cyan, T.pink] : ['#ff3b47', T.yellow, T.lime]; for (let i = 0; i < 20; i++) { const p = pts[Math.round((i + 0.5) * 1.5)]; b.lamp(F.puff(0.07, 0.1, 0.07, 2.2, 2), c[i % c.length], 3, p[0], p[1] - 0.06, 0); } } };

export const INSIDE_PROPS = { booth, bar: barCounter, samovar, menuBoard, cabinLamp, qaDesk, bugTank, ceilDesk, popup, note, kanban, vipSofa, champagne, goldBoss, vipTable, garland } satisfies Record<string, PropSpec>;
