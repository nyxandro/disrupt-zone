/**
 * Тело Дедлайна по костям: паровоз, вставший на дыбы, с будильником вместо головы. Система моба: лицо в -Z, рельсы вдоль X, y = 0 — рельс.
 * Руки, стрелки и шея крепятся к корню: их ставит каждый кадр сама анимация, вытягивая поршни до цели.
 */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import { bar, raw, rod, type Bone } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { VALVES } from '../../../../../shared/story/levels/train/deadline';
import { tag } from '../art';
import { X90, Z90, drum } from '../props/cars';

export const PAL = { iron: '#2c3260', steel: '#5a66a8', light: '#a9b6e6', red: '#c22a38', dark: '#1a1d42', brass: '#e8a83c', copper: '#c26a3a', bone: '#ffe9c4', fire: '#ff7a22', hot: '#ff3a20', eye: '#ffd23f', ink: '#14142c' } as const;
/** Длина звеньев рук и вылет сложенной и выдвинутой стрелки, м. */
export const ARM_U = 3.4, ARM_F = 3.6, BLADE = 15.6;
/** Плечи в системе туловища, если считать от её оси. */
export const SHOULDER = [2.55, 3.5, -0.3] as const, TORSO_Y = 3;

const metal = { f: 'metal' as const }, gloss = { f: 'gloss' as const };
/** Шестерня с окнами: зубья по кругу, ось вдоль Z. */
export const gear = (r: number, n: number, d: number, hole = 0.4) => F.form(`gear${r},${n},${d},${hole}`, () => {
  const s = new THREE.Shape(), t = r * 0.16; for (let i = 0; i < n; i++) for (const [k, q] of [[0, r - t], [0.18, r], [0.46, r], [0.64, r - t]] as const) { const a = ((i + k) / n) * Math.PI * 2; if (i === 0 && k === 0) s.moveTo(Math.cos(a) * q, Math.sin(a) * q); else s.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  if (hole > 0) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, r * 0.2 * hole * 2.2, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -(d - 0.06) / 2); return g;
});
const rivets = (b: Builder, n: number, at: (a: number) => [number, number, number], c: string = PAL.brass) => { for (let i = 0; i < n; i++) { const [x, h, d] = at((i / n) * Math.PI * 2); b.add(F.form('dlRivet', () => new THREE.SphereGeometry(0.075, 7, 5)), c, x, h, d, metal); } };

function chassis(b: Builder) {
  b.box(15, 1.0, 3.2, PAL.iron, 0, 1.9, 0, { c: 0.1 }); b.box(14.6, 0.34, 3.7, PAL.red, 0, 2.5, 0, { c: 0.08 }); raw(b, 14.8, 0.12, 3.78, PAL.brass, 0, 2.32, 0, metal);
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) b.add(F.form('dlRivet', () => new THREE.SphereGeometry(0.075, 7, 5)), PAL.brass, -7 + i * 0.61, 2.52, s * 1.86, metal);
  // Тендер с огненным углём и надписью; кабина не нужна: машинист уволен.
  b.box(4.4, 1.9, 3.1, PAL.iron, 5.1, 3.5, 0, { c: 0.12 }); b.box(4.6, 0.2, 3.3, PAL.red, 5.1, 4.5, 0, { c: 0.05 }); for (let i = 0; i < 26; i++) { const x = 3.4 + (i % 7) * 0.56, z = -1.1 + Math.floor(i / 7) * 0.72; if (i % 4) b.box(0.5, 0.4, 0.46, PAL.dark, x, 4.66 + (i % 3) * 0.1, z, { c: 0.1, r: [i, i * 2, 0] }); else b.lamp(F.box(0.46, 0.4, 0.42, 0.08), PAL.fire, 2.6, x, 4.66, z, { r: [i, i * 2, 0] }); }
  for (const s of [-1, 1]) b.in(5.1, 3.5, s * 1.57, [0, s > 0 ? 0 : Math.PI, 0], () => { tag(b, 'tall', 2.6, 0, 0.02, 0.0); raw(b, 2.8, 1.3, 0.04, PAL.brass, 0, 0.02, -0.03, metal); });
  // Нос: скотосбрасыватель и прожекторы по ходу.
  for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; raw(b, 0.14, 1.7, 0.16, i % 2 ? PAL.red : PAL.bone, -8.2 + Math.abs(k) * 0.75, 0.95, k * 1.55, { r: [0, 0, -0.42] }); } raw(b, 0.3, 0.26, 3.5, PAL.steel, -7.75, 1.76, 0); raw(b, 0.26, 0.2, 3.3, PAL.steel, -8.1, 0.22, 0);
  for (const s of [-1, 1]) { b.cyl(0.46, 0.38, 0.5, PAL.brass, -7.4, 3.0, s * 1.2, { r: X90, seg: 16, ...metal }); b.lamp(drum(0.38, 0.08, 16), PAL.eye, 5, -7.7, 3.0, s * 1.2, { r: X90 }); }
  // Паровые цилиндры и трубы вдоль борта.
  for (const s of [-1, 1]) { b.cyl(0.62, 0.62, 1.7, PAL.red, -5.9, 1.3, s * 1.75, { r: X90, seg: 18, c: 0.06 }); for (const x of [-6.75, -5.05]) b.cyl(0.68, 0.68, 0.14, PAL.brass, x, 1.3, s * 1.75, { r: X90, seg: 18, ...metal }); b.tube([[-6.8, 2.9, s * 1.7], [-4, 3.05, s * 1.8], [-1, 2.95, s * 1.75], [2.6, 3.1, s * 1.7]], 0.13, PAL.copper, { seg: 24, rad: 8, ...metal }); }
  b.box(4.6, 0.9, 2.9, PAL.dark, 0, 2.95, 0, { c: 0.2 }); b.add(gear(2.2, 26, 0.5, 0), PAL.brass, 0, 3.12, 0, { r: Z90, ...metal });
}
function wheel(b: Builder) {
  b.add(new THREE.TorusGeometry(1.02, 0.13, 8, 28), PAL.light, 0, 0, 0, metal); b.add(new THREE.TorusGeometry(0.9, 0.09, 6, 26), PAL.red, 0, 0, 0); for (let i = 0; i < 9; i++) raw(b, 0.13, 0.84, 0.13, PAL.red, 0, 0, 0, { r: [0, 0, i * Math.PI * 2 / 9] }), raw(b, 0.09, 0.45, 0.1, PAL.red, Math.sin(i * 0.698) * 0.62, Math.cos(i * 0.698) * 0.62, 0, { r: [0, 0, -i * 0.698] });
  b.add(drum(0.26, 0.34, 16), PAL.brass, 0, 0, 0, { r: Z90, ...metal }); b.box(0.36, 0.5, 0.12, PAL.dark, 0, 0.42, 0.14, { c: 0.05 }); b.add(drum(0.11, 0.42, 10), PAL.light, 0, 0.55, 0.2, { r: Z90, ...metal });
}
/** Котёл стоймя: топка в груди, галстук, стикеры, манометры. Ось — корень кости. */
function torso(b: Builder) {
  b.add(F.turn([[0, 0], [1.75, 0], [1.95, 0.3], [2.05, 1.4], [2.1, 2.7], [1.95, 3.6], [1.55, 4.3], [0.9, 4.7], [0, 4.75]], 32), PAL.iron, 0, 0, 0, { ...gloss });
  for (const [y, r] of [[0.35, 1.98], [1.55, 2.09], [2.75, 2.13], [3.65, 1.96]] as const) { b.add(new THREE.TorusGeometry(r, 0.09, 6, 36), PAL.red, 0, y, 0, { r: Z90 }); rivets(b, 18, (a) => [Math.cos(a) * (r + 0.07), y, Math.sin(a) * (r + 0.07)]); }
  // Топка: решётка-рёбра, за ней огонь.
  b.box(1.9, 1.5, 0.3, PAL.dark, 0, 1.0, -1.88, { c: 0.1 }); b.lamp(F.box(1.55, 1.15, 0.12, 0.04), PAL.fire, 3.4, 0, 1.0, -2.0); for (let i = 0; i < 6; i++) raw(b, 0.13, 1.3, 0.14, PAL.steel, -0.72 + i * 0.288, 1.0, -2.1); raw(b, 2.1, 0.16, 0.24, PAL.brass, 0, 1.78, -2.02, metal); raw(b, 2.1, 0.16, 0.24, PAL.brass, 0, 0.22, -2.02, metal);
  // Воротник-шестерня и красный галстук.
  b.add(gear(2.0, 24, 0.34, 0.3), PAL.brass, 0, 4.05, 0, { r: Z90, ...metal }); b.add(F.sideProfile([[-0.1, 0], [0.12, 0], [0.12, -0.34], [-0.1, -0.34]], 0.62, 0.04), '#ff2f45', 0, 3.72, -2.12); b.in(0, 2.72, -2.24, [0.07, 0, 0.05], () => { b.add(F.form('dlTie', () => { const s = new THREE.Shape([[-0.2, 0.62], [0.2, 0.62], [0.42, -0.62], [0, -0.98], [-0.42, -0.62]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); }), '#ff2f45', 0, 0, 0); for (const y of [0.3, -0.1, -0.5]) raw(b, 0.5 - y * 0.2, 0.09, 0.02, PAL.bone, 0, y, -0.05, { r: [0, 0, 0.5] }); });
  // Манометры и стикеры «вчера».
  for (const [x, y] of [[-1.35, 3.0], [1.35, 3.0]] as const) b.in(x, y, -1.66, [0, x > 0 ? -0.68 : 0.68, 0], () => { b.cyl(0.42, 0.42, 0.2, PAL.brass, 0, 0, 0, { r: Z90, seg: 20, ...metal }); b.cyl(0.35, 0.35, 0.03, '#fff6e2', 0, 0, -0.11, { r: Z90, seg: 20 }); raw(b, 0.05, 0.3, 0.02, PAL.red, 0.05, 0.08, -0.135, { r: [0, 0, x > 0 ? -0.9 : 0.7] }); });
  const notes = ['#ffe45c', '#ff9ccb', '#9be4ff', '#b5f59a']; for (let i = 0; i < 13; i++) { const a = 0.75 + i * 0.4, y = 0.5 + ((i * 7) % 5) * 0.62; b.in(Math.sin(a) * 2.1, y, -Math.cos(a) * 2.1, [0, -a + Math.PI, 0], () => { raw(b, 0.5, 0.5, 0.02, notes[i % 4], 0, 0, 0.03, { r: [0.12, 0, ((i * 5) % 7 - 3) * 0.06] }); for (let k = 0; k < 3; k++) raw(b, 0.34 - k * 0.07, 0.035, 0.01, PAL.ink, 0, 0.1 - k * 0.1, 0.06, { r: [0.12, 0, 0] }); }); }
  // Хребет из труб.
  for (const x of [-1.1, -0.4, 0.4, 1.1]) b.tube([[x, 0.2, 1.75], [x * 1.15, 1.8, 2.35], [x, 3.4, 2.1], [x * 0.6, 4.4, 1.0]], 0.17, x * x > 0.5 ? PAL.copper : PAL.steel, { seg: 16, rad: 8, ...metal });
}
const shoulder = (b: Builder) => { b.add(gear(1.25, 16, 0.6, 0.42), PAL.brass, 0, 0, 0, metal); b.add(gear(0.8, 11, 0.9, 0), PAL.red, 0, 0, 0); b.add(drum(0.3, 1.1, 14), PAL.light, 0, 0, 0, { r: Z90, ...metal }); };
/** Звено руки вдоль -Y: гильза с поршнем; растягивается по длине. */
const limb = (L: number, r: number, c: string) => (b: Builder) => { b.cyl(r, r * 0.86, L * 0.56, c, 0, -L * 0.28, 0, { seg: 14, c: 0.05 }); for (const y of [0.06, 0.52]) b.add(new THREE.TorusGeometry(r * 1.02, 0.07, 6, 18), PAL.brass, 0, -L * y, 0, { r: Z90, ...metal }); b.add(drum(r * 0.5, L * 0.5, 12), PAL.light, 0, -L * 0.75, 0, metal); for (const s of [-1, 1]) { b.add(drum(0.07, L * 0.9, 8), PAL.copper, s * (r + 0.1), -L * 0.46, 0.1, metal); raw(b, 0.24, 0.2, 0.3, PAL.steel, s * (r + 0.04), -L * 0.5, 0.06); } bar(b, 0.06, L * 0.4, 0.05, PAL.hot, 2.6, 0, -L * 0.28, -r - 0.005); };
const elbow = (b: Builder) => { b.add(gear(0.72, 12, 0.56, 0.36), PAL.brass, 0, 0, 0, metal); b.add(drum(0.36, 0.86, 14), PAL.red, 0, 0, 0, { r: Z90 }); };
/** Кулак-шестерня с тремя зубилами; наковальня снизу. */
const fist = (b: Builder) => { b.puff(1.5, 1.3, 1.5, PAL.iron, 0, 0, 0, { p: 5, seg: 4 }); b.add(gear(1.05, 14, 0.4, 0), PAL.brass, 0, 0.32, 0, { r: Z90, ...metal }); for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36; b.box(0.32, 0.62, 0.52, PAL.steel, x, -0.38, -0.66, { c: 0.08 }); b.box(0.3, 0.3, 0.5, PAL.light, x, -0.72, -0.42, { c: 0.08, ...metal }); } b.box(0.36, 0.5, 0.7, PAL.steel, 0.84, -0.2, -0.2, { c: 0.1, r: [0, 0.3, 0] }); bar(b, 1.1, 0.07, 0.06, PAL.hot, 3, 0, 0.02, -0.76); };
/** Стрелка часов: лежит вдоль -Z, кромка раскалена. thin — минутная. */
const blade = (thin: boolean) => (b: Builder) => {
  const w = thin ? 0.34 : 0.62, L = BLADE; b.lamp(F.form(`dlBlade${thin}`, () => { const s = new THREE.Shape(); s.moveTo(-w * 0.5, 0); s.lineTo(w * 0.5, 0); s.lineTo(w * (thin ? 0.5 : 0.75), L * 0.62); s.lineTo(w * (thin ? 1.1 : 1.5), L * 0.8); s.lineTo(0, L); s.lineTo(-w * (thin ? 1.1 : 1.5), L * 0.8); s.lineTo(-w * (thin ? 0.5 : 0.75), L * 0.62); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); g.translate(0, 0, -0.05); g.rotateX(-Math.PI / 2); return g; }), thin ? '#1a6fc4' : '#c4141c', 1.1, 0, 0, 0);
  const c = thin ? '#35d6ff' : PAL.hot; for (const s of [-1, 1]) { bar(b, w * 0.55, 0.06, L * 0.95, c, 3.6, 0, s * 0.11, -L * 0.48); bar(b, 0.05, 0.1, L * 0.6, c, 5, s * w * 0.55, 0, -L * 0.31); } b.add(gear(0.62, 12, 0.3, 0), PAL.brass, 0, 0, 0.1, { r: Z90, ...metal });
};
const neck = (b: Builder) => { for (let i = 0; i < 7; i++) b.add(new THREE.TorusGeometry(0.86 - Math.abs(i - 3) * 0.03, 0.17, 8, 24), i % 2 ? PAL.steel : PAL.dark, 0, i / 6, 0, { r: Z90, s: [1, 1, 0.5] }); b.add(drum(0.6, 1, 16), PAL.dark, 0, 0.5, 0); };

/** Голова-будильник: корпус, обод, чашки звонка, молоточек, труба-цилиндр. Центр циферблата — корень кости, лицо в -Z. */
function head(b: Builder) {
  b.cyl(2.3, 2.1, 1.3, PAL.red, 0, 0, 0.62, { r: Z90, seg: 36, c: 0.16, f: 'gloss' }); b.add(F.turn([[2.02, -0.2], [2.34, -0.26], [2.5, -0.05], [2.46, 0.2], [2.22, 0.24], [2.02, 0.06]], 44), PAL.brass, 0, 0, -0.04, { r: Z90, ...metal }); b.puff(2.8, 2.8, 1.2, PAL.dark, 0, 0, 1.4, { p: 3, seg: 5 });
  rivets(b, 24, (a) => [Math.cos(a) * 2.38, Math.sin(a) * 2.38, -0.24], PAL.bone);
  for (const s of [-1, 1]) b.in(s * 1.62, 2.0, 0.55, [0, 0, -s * 0.62], () => { b.add(F.turn([[0, 0.72], [0.46, 0.64], [0.86, 0.34], [1.0, 0], [1.08, -0.05], [0.94, -0.02], [0.4, 0.46], [0, 0.55]], 24), PAL.brass, 0, 0.34, 0, metal); b.add(drum(0.1, 0.5, 10), PAL.steel, 0, 0.2, 0, metal); b.puff(0.22, 0.2, 0.22, PAL.red, 0, 1.1, 0, { p: 2.2, seg: 3 }); });
  // Труба-цилиндр между чашками.
  b.cyl(0.62, 0.5, 1.5, PAL.dark, 0, 2.95, 0.75, { seg: 20 }); b.cyl(0.92, 0.92, 0.14, PAL.dark, 0, 2.36, 0.75, { seg: 24 }); b.add(drum(0.64, 0.24, 20), '#ff2f45', 0, 2.56, 0.75); b.lamp(drum(0.5, 0.05, 18), PAL.fire, 4, 0, 3.71, 0.75);
  for (const s of [-1, 1]) { b.cyl(0.46, 0.4, 0.5, PAL.steel, s * 2.5, 0, 0.6, { r: X90, seg: 14 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box(0.3, 0.16, 0.16, PAL.brass, s * 2.78, Math.cos(a) * 0.36, 0.6 + Math.sin(a) * 0.36, { c: 0.03, ...metal }); } }
}
/** Циферблат: риски и цифры, в которых каждый час — «вчера». Глаза и стрелки отдельно. */
const DIAL = 2.02;
function dial(b: Builder) {
  b.cyl(DIAL, DIAL, 0.06, PAL.bone, 0, 0, 0, { r: Z90, seg: 40, c: 0.01 });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; raw(b, big ? 0.09 : 0.035, big ? 0.3 : 0.13, 0.03, big ? PAL.ink : '#8a6a7a', Math.sin(a) * (DIAL - (big ? 0.24 : 0.14)), Math.cos(a) * (DIAL - (big ? 0.24 : 0.14)), -0.045, { r: [0, 0, -a] }); }
  // Сектор «поздно» между 11 и 12.
  b.add(F.form('dlLate', () => new THREE.CircleGeometry(1.5, 10, Math.PI / 2, Math.PI / 6).rotateY(Math.PI)), '#ff5a4a', 0, 0, -0.036);
}
const hour = (b: Builder) => { b.box(0.17, 0.95, 0.05, PAL.ink, 0, 0.38, 0, { c: 0.02 }); b.add(F.form('dlTip', () => new THREE.ConeGeometry(0.2, 0.34, 4)), PAL.ink, 0, 0.98, 0, { s: [1, 1, 0.3] }); };
const minute = (b: Builder) => { b.box(0.11, 1.5, 0.05, '#c22a38', 0, 0.62, 0, { c: 0.02 }); b.add(F.form('dlTip2', () => new THREE.ConeGeometry(0.15, 0.3, 4)), '#c22a38', 0, 1.48, 0, { s: [1, 1, 0.3] }); b.cyl(0.17, 0.17, 0.12, PAL.brass, 0, 0, 0, { r: Z90, seg: 16, ...metal }); };
const eyeBall = (b: Builder) => { b.puff(0.86, 0.86, 0.34, '#fff8ea', 0, 0, 0, { p: 2.3, seg: 5, f: 'gloss' }); b.add(new THREE.TorusGeometry(0.44, 0.07, 6, 22), PAL.brass, 0, 0, 0.02, metal); };
const pupil = (b: Builder) => { b.lamp(F.puff(0.36, 0.36, 0.12, 2.2, 3), '#ff2a18', 4.5, 0, 0, 0); b.lamp(F.puff(0.12, 0.12, 0.1, 2, 2), '#fff3a8', 5, 0.05, 0.05, -0.05); };
const brow = (b: Builder) => { b.box(1.12, 0.3, 0.34, PAL.iron, 0, 0, 0, { c: 0.08 }); raw(b, 1.0, 0.07, 0.36, PAL.brass, 0, -0.12, 0, metal); };
/** Челюсть — ковш с зубами: пасть открывается под циферблатом. */
const jaw = (b: Builder) => { b.add(F.sideProfile([[-0.95, 0.1], [-0.75, -0.7], [0.1, -0.95], [0.9, -0.5], [0.9, 0.1]], 2.9, 0.05), PAL.iron, 0, 0, 0); raw(b, 3.0, 0.16, 0.14, PAL.brass, 0, 0.1, -0.96, metal); for (let i = 0; i < 9; i++) b.add(F.form('dlTooth', () => new THREE.ConeGeometry(0.15, 0.5, 5)), PAL.bone, -1.28 + i * 0.32, 0.36, -0.86, { s: [1, i % 2 ? 1 : 0.7, 1] }); b.lamp(F.box(2.5, 0.05, 1.3, 0), PAL.fire, 2.4, 0, 0.1, -0.1); };
const upper = (b: Builder) => { for (let i = 0; i < 8; i++) b.add(F.form('dlTooth', () => new THREE.ConeGeometry(0.15, 0.5, 5)), PAL.bone, -1.1 + i * 0.315, 0, 0, { r: [Math.PI, 0, 0], s: [1, i % 2 ? 0.7 : 1, 1] }); raw(b, 2.7, 0.2, 0.2, PAL.brass, 0, 0.24, 0, metal); };
const valve = (b: Builder) => { b.add(drum(0.26, 1.0, 14), PAL.steel, 0, 0, 0.5, { r: Z90, ...metal }); b.puff(0.72, 0.72, 0.62, PAL.brass, 0, 0, 0, { p: 2.6, seg: 4, f: 'metal' }); b.add(new THREE.TorusGeometry(0.62, 0.09, 8, 24), '#ff2f45', 0, 0, -0.42, gloss); for (let i = 0; i < 3; i++) raw(b, 1.16, 0.09, 0.09, '#ff2f45', 0, 0, -0.42, { r: [0, 0, i * Math.PI / 3] }); b.lamp(F.puff(0.36, 0.36, 0.3, 2.2, 3), '#ffe23a', 5, 0, 0, -0.42); };
const hammer = (b: Builder) => { b.add(drum(0.07, 1.0, 8), PAL.light, 0, 0.5, 0, metal); b.puff(0.44, 0.34, 0.44, '#ff2f45', 0, 1.02, 0, { p: 2.8, seg: 3 }); };
/** Кукушка: сидит за циферблатом до самого конца. */
const cuckoo = (b: Builder) => { b.puff(0.8, 0.9, 1.0, '#35d6ff', 0, 0, 0, { p: 2.4, seg: 4 }); b.puff(0.62, 0.6, 0.6, '#5fe0ff', 0, 0.55, -0.32, { p: 2.2, seg: 4 }); b.add(F.form('dlBeak', () => new THREE.ConeGeometry(0.16, 0.5, 6).rotateX(-Math.PI / 2)), '#ffb020', 0, 0.5, -0.78); for (const s of [-1, 1]) { b.puff(0.2, 0.22, 0.1, '#ffffff', s * 0.18, 0.66, -0.58, { p: 2, seg: 3 }); b.puff(0.09, 0.1, 0.06, PAL.ink, s * 0.16, 0.66, -0.64, { p: 2, seg: 2 }); b.puff(0.12, 0.5, 0.66, '#2ab0d8', s * 0.42, 0, 0.1, { p: 2.6, seg: 3 }); } for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(0.2, 0.035, 5, 14), PAL.light, 0, -0.12 - (i % 2) * 0.03, 0.55 + i * 0.16, metal); };

export type DlBone = 'root' | 'torso' | 'shR' | 'shL' | 'neck' | 'head' | 'dial' | 'hour' | 'minute' | 'eyeL' | 'eyeR' | 'pupL' | 'pupR' | 'browL' | 'browR' | 'jaw' | 'hammer' | 'cuckoo'
  | 'v0' | 'v1' | 'v2' | 'armL' | 'elbL' | 'forL' | 'fistL' | 'bladeL' | 'armR' | 'elbR' | 'forR' | 'fistR' | 'bladeR' | 'rodF' | 'rodB' | `w${number}`;
interface Def { name: DlBone; up: DlBone | null; at: readonly [number, number, number]; make?(b: Builder): void }
const WHEELS = [-4.0, -1.6, 0.8, 3.2, 5.6];
/** L — рука со стороны головы состава (своё -X), в ней минутная стрелка; R — часовая. */
export const PLAN: readonly Def[] = [
  { name: 'root', up: null, at: [0, 0, 0], make: chassis },
  { name: 'torso', up: 'root', at: [0, TORSO_Y, 0], make: torso },
  { name: 'shL', up: 'torso', at: [-SHOULDER[0], TORSO_Y + SHOULDER[1], SHOULDER[2]], make: (b) => b.in(0, 0, 0, [0, Math.PI / 2, 0], () => shoulder(b)) }, { name: 'shR', up: 'torso', at: [SHOULDER[0], TORSO_Y + SHOULDER[1], SHOULDER[2]], make: (b) => b.in(0, 0, 0, [0, Math.PI / 2, 0], () => shoulder(b)) },
  ...VALVES.map(([x, y, z], n): Def => ({ name: (['v0', 'v1', 'v2'] as const)[n], up: 'torso', at: [x, y, z], make: valve })),
  { name: 'neck', up: 'root', at: [0, 7.4, 0], make: neck },
  { name: 'head', up: 'root', at: [0, 8.7, -1.5], make: head },
  { name: 'dial', up: 'head', at: [0, 8.7, -1.62], make: dial },
  { name: 'cuckoo', up: 'head', at: [0, 8.9, -0.4], make: cuckoo },
  { name: 'eyeL', up: 'head', at: [-0.74, 9.3, -1.78], make: eyeBall }, { name: 'eyeR', up: 'head', at: [0.74, 9.3, -1.78], make: eyeBall },
  { name: 'pupL', up: 'eyeL', at: [-0.74, 9.3, -1.95], make: pupil }, { name: 'pupR', up: 'eyeR', at: [0.74, 9.3, -1.95], make: pupil },
  { name: 'browL', up: 'head', at: [-0.76, 9.86, -1.86], make: brow }, { name: 'browR', up: 'head', at: [0.76, 9.86, -1.86], make: brow },
  { name: 'hour', up: 'dial', at: [0, 8.7, -1.72], make: hour }, { name: 'minute', up: 'dial', at: [0, 8.7, -1.79], make: minute },
  { name: 'jaw', up: 'head', at: [0, 6.62, -0.95], make: jaw },
  { name: 'hammer', up: 'head', at: [0, 10.9, 0.1], make: hammer },
  { name: 'armL', up: 'root', at: [0, 0, 0], make: limb(ARM_U, 0.52, PAL.red) }, { name: 'forL', up: 'root', at: [0, 0, 0], make: limb(ARM_F, 0.46, PAL.iron) }, { name: 'elbL', up: 'root', at: [0, 0, 0], make: elbow }, { name: 'fistL', up: 'root', at: [0, 0, 0], make: fist }, { name: 'bladeL', up: 'root', at: [0, 0, 0], make: blade(true) },
  { name: 'armR', up: 'root', at: [0, 0, 0], make: limb(ARM_U, 0.52, PAL.red) }, { name: 'forR', up: 'root', at: [0, 0, 0], make: limb(ARM_F, 0.46, PAL.iron) }, { name: 'elbR', up: 'root', at: [0, 0, 0], make: elbow }, { name: 'fistR', up: 'root', at: [0, 0, 0], make: fist }, { name: 'bladeR', up: 'root', at: [0, 0, 0], make: blade(false) },
  ...WHEELS.flatMap((x, i): Def[] => [{ name: `w${i * 2}`, up: 'root', at: [x, 1.12, -1.35], make: (b) => b.in(0, 0, 0, [0, Math.PI, 0], () => wheel(b)) }, { name: `w${i * 2 + 1}`, up: 'root', at: [x, 1.12, 1.35], make: wheel }]),
  { name: 'rodF', up: 'root', at: [0.8, 1.12, -1.68], make: (b) => { b.box(9.8, 0.26, 0.12, PAL.light, 0, 0, 0, { c: 0.04, ...metal }); for (const x of WHEELS) b.add(drum(0.22, 0.2, 14), PAL.brass, x - 0.8, 0, 0, { r: Z90, ...metal }); } },
  { name: 'rodB', up: 'root', at: [0.8, 1.12, 1.68], make: (b) => { b.box(9.8, 0.26, 0.12, PAL.light, 0, 0, 0, { c: 0.04, ...metal }); } },
];
/** Верхние зубы — часть головы, но стоят у пасти. */
export function finishHead(b: Builder): void { head(b); b.in(0, -1.98, -0.62, [0, 0, 0], () => upper(b)); }

export function plan(): { bones: Bone[]; names: DlBone[] } {
  const names = PLAN.map((d) => d.name);
  return { names, bones: PLAN.map((d) => ({ at: d.at, up: d.up === null ? undefined : names.indexOf(d.up), make: d.name === 'head' ? finishHead : d.make })) };
}
