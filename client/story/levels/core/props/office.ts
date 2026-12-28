/** Файрвол, планёрка, стол исполина и его клавиатура. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, dynamic } from '../../../../world/props/build';
import { bar, raw, rod } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { bug, cat, icon, mug as mugPic, poop, robot, skull, duck } from '../../../../world/props/paint';
import type { PropSpec } from '../../../../world/props/spec';
import { ROWS } from '../../../../../shared/story/levels/core/layout';
import { HAND, P, TIME, block, fill, paper, rr, text } from '../pal';
import { lit } from '../screens';
import { CORE } from '../state';
import { UP, X90, Z90 } from './os';

const gloss = { f: 'gloss' as const }, metal = { f: 'metal' as const };

// ───────────── файрвол ─────────────
/** Форсунка: чёрный обелиск с раскалёнными щелями. */
const pylon: PropSpec = { variants: 2, make(b, v) { b.box(1.1, 0.4, 1.1, P.ink, 0, 0.2, 0, { c: 0.06 }); b.add(F.form('corePylon', () => new THREE.CylinderGeometry(0.42, 0.66, 2.5, 4).rotateY(0.785)), P.coal, 0, 1.6, 0); for (const r of [0, 1, 2, 3]) b.in(0, 0, 0, [0, r * Math.PI / 2, 0], () => { for (let i = 0; i < 4; i++) bar(b, 0.4 - i * 0.05, 0.07, 0.05, i % 2 ? '#ff7a22' : P.red, 3.4, 0, 0.7 + i * 0.5, 0.45 - i * 0.05); }); b.box(0.78, 0.18, 0.78, P.slate, 0, 2.92, 0, { c: 0.04 }); b.lamp(F.puff(0.36, 0.5, 0.36, 2.2, 3), v ? '#ff7a22' : P.red, 3.2, 0, 3.14, 0); for (const a of [0.785, 2.356, 3.93, 5.5]) raw(b, 0.06, 0.5, 0.06, P.steel, Math.sin(a) * 0.3, 3.14, Math.cos(a) * 0.3); } };
const bricks: PropSpec = { variants: 2, make(b, v) { let n = 0; for (let y = 0; y < 4; y++) for (let i = 0; i < 3 - (y > 2 ? 1 : 0); i++) for (let k = 0; k < 2; k++) { n++; if ((n + v * 3) % 7 === 0) continue; const odd = y % 2; b.as(y > 2 ? 'loose' : y ? 'part' : 'frame', () => b.in(0, 0.13 + y * 0.255, 0, [0, odd ? Math.PI / 2 : 0, 0], () => b.box(0.46, 0.25, 0.68, (n % 5 === 0) ? P.blood : n % 2 ? P.coal : P.slate, (i - 1) * 0.49 + (y > 2 ? 0.24 : 0), 0, (k - 0.5) * 0.72, { c: 0.03, r: [0, ((n * 7) % 5 - 2) * 0.03, 0] })), y === 1 ? { at: 3 } : {}); } b.as('frame', () => { bar(b, 1.3, 0.04, 1.3, P.red, 2, 0, 0.02, 0); }); } };
const rules: PropSpec = { variants: 2, base: 1, make(b, v) { b.box(3.6, 2.1, 0.07, P.ink, 0, 1.05, 0.035, { c: 0.03 }); b.pic(3.44, 1.96, lit(v ? 'rules1' : 'rules0'), 0, 1.05, 0.072); for (const s of [-1, 1]) for (const e of [0.12, 1.98]) b.as('frame', () => { b.cyl(0.05, 0.05, 0.05, P.ash, s * 1.7, e, 0.07, { r: Z90, seg: 6, ...metal }); }); } };

// ───────────── планёрка ─────────────
/** Столб с камерой: по одному на каждого, кто хотел промолчать. */
const pillar: PropSpec = { variants: 2, make(b, v) {
  b.as('frame', () => { b.box(1, 0.3, 1, P.ink, 0, 0.15, 0, { c: 0.05 }); b.add(F.form('corePillar', () => new THREE.CylinderGeometry(0.3, 0.46, 4.2, 6)), P.coal, 0, 2.4, 0); b.cyl(0.2, 0.2, 0.3, P.steel, 0, 4.6, 0, { seg: 10, ...metal }); }, { whole: true });
  // Лампы гаснут по одной грани за этап, следом отваливаются глаз и голова камеры.
  for (const r of [0, 1, 2]) b.as(r ? 'part' : 'loose', () => b.in(0, 0, 0, [0, r * 2.094, 0], () => { bar(b, 0.07, 3.6, 0.05, v ? P.white : P.red, 2.6, 0, 2.3, 0.37, { r: [-0.034, 0, 0] }); for (let i = 0; i < 3; i++) b.box(0.5, 0.1, 0.12, P.steel, 0, 0.9 + i * 1.3, 0.36 - i * 0.045, { c: 0.02 }); }), r === 2 ? { at: 3 } : {});
  b.as('part', () => { b.puff(0.9, 0.7, 0.9, P.ink, 0, 4.86, 0, { p: 2.5, seg: 4, ...gloss }); }, { at: 3 }); b.as('part', () => { b.lamp(F.puff(0.3, 0.3, 0.14, 2.1, 3), P.red, 4, 0, 4.86, 0.42); b.add(new THREE.TorusGeometry(0.22, 0.05, 6, 20), P.ash, 0, 4.86, 0.42, metal); }); b.as('loose', () => { b.tube([[0.2, 5.1, 0], [0.34, 5.32, 0.02], [0.28, 5.38, 0.1]], 0.03, P.steel, { seg: 6 }); });
} };
const CHARTS: readonly (readonly [string, readonly string[], string])[] = [['РОСТ', ['нагрузки'], 'М'], ['ДОВЕРИЕ', ['команды'], 'Л'], ['КОФЕ', ['на душу'], 'Л']];
/** Флипчарт: график, на котором растёт только то, что не надо. */
const flipchart: PropSpec = { variants: 3, make(b, v) { for (const s of [-1, 1]) b.cyl(0.03, 0.035, 2.1, P.ash, s * 0.62, 1.02, -0.02, { r: [0.08, 0, s * 0.07], seg: 7, ...metal }); b.cyl(0.03, 0.035, 2.0, P.ash, 0, 0.98, -0.42, { r: [-0.3, 0, 0], seg: 7, ...metal }); b.box(1.6, 1.3, 0.05, P.ink, 0, 1.5, 0.04, { c: 0.02 }); b.box(1.6, 0.07, 0.14, P.ash, 0, 0.84, 0.1, { c: 0.02, ...metal }); for (const [i, c] of [P.red, P.ink, P.white].entries()) b.cyl(0.022, 0.022, 0.2, c, -0.3 + i * 0.3, 0.9, 0.12, { r: X90, seg: 7 }); b.pic(1.5, 1.2, paper(`chart${v}`, 420, 336, (g, w, h) => { fill(g, '#fbfcff', 0, 0, w, h); const [t, sub, k] = CHARTS[v]; text(g, t, w / 2, 40, { size: 52, color: P.red, max: w - 30 }); text(g, sub[0], w / 2, 82, { size: 32, font: HAND, color: '#15161e' }); g.strokeStyle = '#15161e'; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 104); g.lineTo(44, h - 34); g.lineTo(w - 24, h - 34); g.stroke(); g.strokeStyle = P.red; g.lineWidth = 11; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 6; i++) { const q = i / 6, y = k === 'М' ? 1 - q * q : 0.12 + q * q * 0.85; g.lineTo(60 + q * (w - 110), 118 + y * (h - 170) + (i % 2 ? 12 : -8)); } g.stroke(); }), 0, 1.5, 0.068); } };
const execchair: PropSpec = { variants: 5, make(b, v) {
  b.as('frame', () => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; b.box(0.07, 0.06, 0.46, P.ash, Math.sin(a) * 0.24, 0.12, Math.cos(a) * 0.24, { r: [0, a, 0], c: 0.02, ...metal }); b.puff(0.1, 0.1, 0.1, P.ink, Math.sin(a) * 0.46, 0.06, Math.cos(a) * 0.46, { p: 2.2, seg: 2 }); } b.cyl(0.05, 0.05, 0.34, P.ash, 0, 0.3, 0, { seg: 10, ...metal }); });
  b.puff(0.96, 0.2, 0.92, P.coal, 0, 0.52, 0.02, { p: 5, seg: 4, ...gloss }); b.as('part', () => b.in(0, 1.3, -0.4, [-0.06, 0, 0], () => { b.puff(0.98, 1.5, 0.2, P.coal, 0, 0, 0, { p: 5, seg: 5, ...gloss }); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) b.puff(0.05, 0.05, 0.04, P.red, (i - 1) * 0.28, -0.5 + r * 0.32, 0.1, { p: 2, seg: 1 }); b.pic(0.6, 0.18, paper(`exec${v}`, 256, 76, (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 14, '#f2b84b', '#15161e', 5); text(g, ['ДИРЕКТОР', 'ТОЖЕ ОН', 'ОПЯТЬ ОН', 'ЕГО ТЕНЬ', 'ВЫ УВОЛЕНЫ'][v], w / 2, h * 0.54, { size: 38, color: '#15161e', max: w - 26 }); }), 0, 0.2, -0.108, { r: [0, Math.PI, 0] }); })); for (const s of [-1, 1]) b.as('loose', () => { b.box(0.1, 0.06, 0.5, P.slate, s * 0.48, 0.84, -0.04, { c: 0.02 }); raw(b, 0.05, 0.3, 0.05, P.ash, s * 0.48, 0.68, -0.1); });
} };
const carafe: PropSpec = { variants: 1, base: 1, make(b) { b.cyl(0.28, 0.28, 0.03, P.ash, 0, 0.015, 0, { seg: 18, ...metal }); b.raw(F.turn([[0.12, 0.03], [0.14, 0.2], [0.07, 0.36], [0.08, 0.5]], 14), WATER, -0.06, 0, 0); b.add(F.turn([[0, 0.04], [0.11, 0.04], [0.12, 0.18], [0, 0.18]], 12), '#8fdcff', -0.06, 0, 0, gloss); for (const [x, z] of [[0.16, 0.1], [0.17, -0.1]]) b.raw(F.turn([[0.045, 0.03], [0.055, 0.16]], 10), WATER, x, 0, z); } };
const WATER = new THREE.MeshStandardMaterial({ color: '#dff0ff', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false });
const mic: PropSpec = { variants: 1, base: 1, make(b) { b.cyl(0.12, 0.14, 0.05, P.ink, 0, 0.025, 0, { seg: 14, c: 0.012 }); b.tube([[0, 0.04, 0], [0, 0.3, -0.03], [0.02, 0.5, 0.06]], 0.013, P.steel, { seg: 10, rad: 5 }); b.puff(0.08, 0.13, 0.08, P.coal, 0.02, 0.56, 0.08, { p: 2.3, seg: 3 }); b.lamp(new THREE.TorusGeometry(0.042, 0.008, 5, 14), P.red, 4, 0.02, 0.51, 0.065, { r: Z90 }); } };
const protocol: PropSpec = { variants: 4, base: 1, make(b, v) { for (let i = 0; i < 6; i++) b.box(0.5, 0.02, 0.38, i % 2 ? P.white : P.pale, (i % 3 - 1) * 0.02, 0.01 + i * 0.021, 0, { r: [0, ((i * 5) % 4 - 1.5) * 0.06, 0], c: 0 }); b.pic(0.46, 0.34, paper(`prot${v}`, 256, 190, (g, w, h) => { fill(g, '#fbfcff', 0, 0, w, h); text(g, ['ПРИКАЗ', 'ШТРАФЫ', 'ПЛАН', 'ДОНОС'][v], w / 2, 34, { size: 40, color: P.red }); for (let i = 0; i < 6; i++) fill(g, '#7d8398', 22, 66 + i * 19, 70 + ((i * 53 + v * 31) % 140), 6); icon(g, w - 48, h - 44, 32, [skull, poop, bug, duck][v]); }), 0, 0.128, 0, { r: UP }); b.cyl(0.012, 0.012, 0.28, P.red, 0.18, 0.15, 0.06, { r: [0, 0.5, Math.PI / 2], seg: 6 }); } };

/** Голограммы прошлых боссов: один меш на фигуру, полосы развёртки и красная вспышка, когда докладчик бьёт. */
const FIGURES: readonly ((b: Builder) => void)[] = [
  // Генеральная Эйчарица: начёс, улыбка, печать.
  (b) => { b.add(F.turn([[1.9, 0], [2.1, 0.8], [1.5, 1.9], [0.5, 2.5]], 20), P.white, 0, 0, 0); b.puff(1.7, 2, 1.6, P.white, 0, 3.6, 0, { p: 2.3, seg: 6 }); b.puff(2.3, 1.5, 2.1, P.white, 0, 4.8, -0.2, { p: 2.2, seg: 6 }); b.puff(1.5, 1.2, 1.4, P.white, 0, 5.9, -0.2, { p: 2.2, seg: 5 }); for (const s of [-1, 1]) { b.puff(0.44, 0.24, 0.2, P.white, s * 0.36, 3.75, 0.76, { p: 2.2, seg: 3 }); b.puff(0.5, 0.5, 0.5, P.white, s * 0.92, 3.2, 0.1, { p: 2, seg: 3 }); b.tube([[s * 1.7, 1.5, 0.2], [s * 2.4, 0.9, 0.9], [s * 1.5, 1.4, 1.5]], 0.3, P.white, { seg: 10, rad: 8 }); } b.tube([[-0.45, 3.2, 0.76], [0, 2.95, 0.86], [0.45, 3.2, 0.76]], 0.09, P.white, { seg: 10 }); b.cyl(0.5, 0.6, 0.4, P.white, 1.5, 1.3, 1.6, { seg: 14 }); b.cyl(0.14, 0.18, 0.7, P.white, 1.5, 1.8, 1.6, { seg: 8 }); },
  // Червь: виток из колец и пасть.
  (b) => { const pts: [number, number, number][] = [[-2.4, -0.4, -0.6], [-2.2, 1.6, 0.2], [-1.0, 3.6, 0.3], [0.8, 4.6, 0], [1.9, 3.4, 0.2], [1.2, 2.2, 1.1], [0, 2.7, 1.9]]; b.tube(pts, 0.72, P.white, { seg: 40, rad: 14 }); const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 1; i < 15; i++) { const p = c.getPoint(i / 15), t = c.getTangent(i / 15); e.setFromQuaternion(q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)); b.add(new THREE.TorusGeometry(0.8, 0.09, 6, 20), P.white, p.x, p.y, p.z, { r: [e.x, e.y, e.z] }); } for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; b.add(F.form('holoTooth', () => new THREE.ConeGeometry(0.14, 0.7, 5)), P.white, Math.sin(a) * 0.62, 2.8 + Math.cos(a) * 0.62, 2.2, { r: [1.3, 0, 0] }); } },
  // Рука о шести пальцах.
  (b) => { b.cyl(0.9, 1.1, 1.4, P.white, 0, 0.6, 0, { seg: 16 }); b.puff(3, 2.6, 1.3, P.white, 0, 2.4, 0, { p: 3, seg: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.1, x = Math.sin(a), y = Math.cos(a); b.tube([[x * 1.0, 2.6 + y * 0.7, 0], [x * 1.9, 2.8 + y * 1.9, 0.2], [x * 2.3, 2.9 + y * 2.9, 0]], 0.36, P.white, { seg: 10, rad: 9 }); b.puff(0.7, 0.74, 0.7, P.white, x * 2.3, 2.9 + y * 2.9, 0, { p: 2.2, seg: 3 }); } },
  // Дедлайн: будильник со стрелками-руками.
  (b) => { b.cyl(2, 2, 1, P.white, 0, 3, 0, { r: Z90, seg: 30, c: 0.1 }); b.add(new THREE.TorusGeometry(2.05, 0.16, 8, 36), P.white, 0, 3, 0.5); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; raw(b, 0.12, i % 3 ? 0.24 : 0.46, 0.1, P.white, Math.sin(a) * 1.65, 3 + Math.cos(a) * 1.65, 0.56, { r: [0, 0, -a] }); } raw(b, 0.16, 1.4, 0.1, P.white, 0, 3.65, 0.6); raw(b, 0.18, 0.95, 0.1, P.white, 0.3, 3.35, 0.6, { r: [0, 0, -0.7] }); for (const s of [-1, 1]) { b.add(F.turn([[0, 0.8], [0.6, 0.6], [0.95, 0]], 18), P.white, s * 1.2, 4.7, 0, { r: [0, 0, -s * 0.5] }); b.tube([[s * 2, 2.6, 0], [s * 3, 1.7, 0.4], [s * 2.5, 0.7, 1.2]], 0.26, P.white, { seg: 10 }); b.puff(0.8, 0.7, 0.8, P.white, s * 2.5, 0.6, 1.3, { p: 3, seg: 3 }); b.cyl(0.3, 0.4, 1, P.white, s * 0.9, 0.6, 0, { seg: 10 }); } b.cyl(0.3, 0.4, 0.9, P.white, 0, 5.4, 0, { seg: 12 }); },
  // Бык-Пузырь.
  (b) => { b.puff(4, 3.4, 3.2, P.white, 0, 1.8, -0.8, { p: 2.2, seg: 7 }); b.puff(1.9, 1.8, 1.7, P.white, 0, 3.0, 1.2, { p: 2.5, seg: 5 }); b.puff(1.2, 0.8, 0.9, P.white, 0, 2.5, 2.1, { p: 2.5, seg: 4 }); b.add(new THREE.TorusGeometry(0.28, 0.07, 6, 18), P.white, 0, 2.15, 2.5); for (const s of [-1, 1]) { b.tube([[s * 0.7, 3.7, 1.1], [s * 1.8, 4.0, 1.2], [s * 2.3, 4.9, 1.5], [s * 1.9, 5.6, 1.7]], 0.2, P.white, { seg: 12, rad: 8 }); b.puff(0.7, 0.3, 0.3, P.white, s * 1.2, 3.4, 1.1, { p: 2.2, seg: 3 }); b.puff(0.3, 0.26, 0.2, P.white, s * 0.42, 3.3, 2.0, { p: 2, seg: 3 }); b.cyl(0.34, 0.4, 1.3, P.white, s * 1.1, 0.3, 0.3, { seg: 10 }); } },
  // Кит-дирижабль «Счёт за облако».
  (b) => { b.puff(3, 2.4, 5.4, P.white, 0, 2.6, 0, { p: 2.2, seg: 8 }); b.puff(2.4, 1.7, 3.8, P.white, 0, 4.6, -0.2, { p: 2.2, seg: 6 }); for (const s of [-1, 1]) { b.puff(1.7, 0.2, 0.9, P.white, s * 1.9, 1.9, 0.6, { p: 2.4, seg: 3, r: [0, s * 0.4, s * 0.4] }); b.puff(1.4, 0.2, 0.9, P.white, s * 0.8, 3.3, -3.0, { p: 2.4, seg: 3, r: [0.2, -s * 0.5, 0] }); b.puff(0.24, 0.3, 0.3, P.white, s * 1.15, 2.7, 1.8, { p: 2, seg: 2 }); b.add(new THREE.TorusGeometry(0.4, 0.08, 6, 16), P.white, s * 1.5, 4.0, -1.6); } b.tube([[-0.95, 2.1, 2.0], [0, 1.8, 2.65], [0.95, 2.1, 2.0]], 0.08, P.white, { seg: 12 }); },
];
const figures = new Map<number, THREE.BufferGeometry>();
export function figure(n: number): THREE.BufferGeometry {
  let g = figures.get(n);
  if (!g) { const b = new Builder(6, 1); FIGURES[n](b); const parts = b.bake().map((q) => q.geometry); g = parts.length > 1 ? mergeGeometries(parts)! : parts[0]; g.computeBoundingSphere(); figures.set(n, g); }
  return g;
}
/** Плёнка голограммы: k — сила, hot — сколько в ней красного. */
export function holoMaterial(k: { value: number }, hot: { value: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, uK: k, uHot: hot },
    vertexShader: 'uniform float uT, uK, uHot; varying vec3 vN, vV; varying float vY; void main(){ vec3 p = position; vY = p.y; float g = step(.985, fract(sin(floor(uT * 9.) * 7.1 + floor(p.y * 3.) * 3.7) * 437.5)); p.x += g * .35 * (1. + uHot); vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uT, uK, uHot; varying vec3 vN, vV; varying float vY; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.6), l = .62 + .38 * sin(vY * 34. - uT * 5.); float sweep = smoothstep(.35, 0., abs(fract(vY * .12 - uT * .21) - .5)); vec3 c = mix(vec3(.62, .70, .90), vec3(1.2, .10, .16), uHot); gl_FragColor = vec4(c * (f * 1.05 + .10 + sweep * .14) * l * uK, 1.); }' });
}
const holo: PropSpec = { variants: 6, make(b) {
  b.cyl(1.5, 1.6, 0.5, P.ink, 0, 0.25, 0, { seg: 28, c: 0.08 }); b.cyl(1.3, 1.45, 0.4, P.coal, 0, 0.7, 0, { seg: 28, c: 0.06 }); b.cyl(1.1, 1.1, 0.1, P.slate, 0, 0.94, 0, { seg: 26, c: 0.03 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; bar(b, 0.3, 0.06, 0.04, i % 3 ? P.white : P.red, 2.4, Math.sin(a) * 1.4, 0.72, Math.cos(a) * 1.4, { r: [0, a, 0] }); } b.lamp(F.form('holoRing', () => new THREE.TorusGeometry(0.94, 0.05, 6, 36)), P.white, 2.6, 0, 1.0, 0, { r: Z90 });
}, live(g, v) {
  const k = { value: 1 }, hot = { value: 0 }, m = dynamic(new THREE.Mesh(figure(v), holoMaterial(k, hot))); m.position.y = 1.5; m.renderOrder = 6; m.name = 'holo'; g.add(m);
  const cone = dynamic(new THREE.Mesh(BEAM, holoMaterial(k, hot))); cone.position.y = 1; cone.renderOrder = 5; g.add(cone);
  return (dt, t) => {
    const off = (CORE.dead >> v) & 1, since = CORE.t - CORE.holo[v], busy = CORE.item >= 0 && Math.floor(v / 2) === CORE.item && !off;
    k.value += ((off ? 0.08 : busy ? 1.7 : 1.05) - k.value) * Math.min(1, dt * 4); hot.value += ((since < 1.7 ? 1 : busy ? 0.35 : 0) - hot.value) * Math.min(1, dt * 7);
    // Всегда лицом к столу; перед ударом наливается и нависает.
    m.rotation.y = Math.atan2(4 - g.position.x, -54 - g.position.z) + Math.sin(t * 0.7 + v) * 0.12; const s = 1 + (since < 1.7 ? 0.16 * Math.sin((since / 1.7) * Math.PI) : 0); m.scale.setScalar(s); m.position.y = 1.5 + Math.sin(t * 1.1 + v * 2) * 0.12 - (off ? 0.8 : 0); cone.visible = !off;
  };
} };
const BEAM = new THREE.CylinderGeometry(2.4, 0.9, 6, 24, 1, true).translate(0, 3, 0);

// ───────────── вещи исполина ─────────────
const mug: PropSpec = { variants: 2, make(b, v) {
  const c = v ? P.coal : P.white; b.add(F.turn([[0, 0], [1.2, 0], [1.3, 0.1], [1.3, 2.9], [1.36, 3.0], [1.24, 3.0], [1.16, 2.5], [0, 2.46]], 36), c, -0.4, 0, 0, gloss); b.cyl(1.17, 1.17, 0.04, '#2a130c', -0.4, 2.5, 0, { seg: 30, c: 0, ...gloss }); b.tube([[0.85, 2.4, 0], [1.6, 2.3, 0], [1.72, 1.4, 0], [0.86, 0.7, 0]], 0.2, c, { seg: 18, rad: 10, ...gloss });
  b.in(-0.4, 1.5, 0, [0, 0, 0], () => b.art(F.form('coreMugArt', () => new THREE.CylinderGeometry(1.315, 1.315, 2, 24, 1, true, -1.1, 2.2)), paper(`mug${v}`, 768, 512, (g, w, h) => { fill(g, v ? '#191b24' : '#f3f5fa', 0, 0, w, h); block(g, v ? ['Я ♥', 'УВОЛЬНЕНИЯ'] : ['ЛУЧШИЙ', 'ДИРЕКТОР'], 60, 40, w - 120, 300, { color: v ? '#fff' : P.red }); text(g, v ? 'сувенир из отдела кадров' : '(единственный кандидат)', w / 2, 420, { size: 54, font: HAND, color: v ? P.red : '#15161e', max: w - 120 }); }), 0, 0, 0));
  for (let i = 0; i < 3; i++) b.puff(0.34, 0.2, 0.3, '#f3dfc6', -0.7 + i * 0.4, 2.56, Math.sin(i * 2) * 0.4, { p: 2.2, seg: 2 });
} };
const pencup: PropSpec = { variants: 1, make(b) {
  b.add(F.turn([[0, 0], [1.05, 0], [1.1, 0.1], [1.1, 2.4], [1.0, 2.4], [0.98, 0.4], [0, 0.3]], 28), P.coal, 0, 0, 0, metal); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; bar(b, 0.05, 1.7, 0.03, P.red, i % 4 ? 0.5 : 2.2, Math.sin(a) * 1.11, 1.2, Math.cos(a) * 1.11, { r: [0, a, 0] }); }
  const pens: readonly (readonly [number, number, number, number, string])[] = [[-0.4, 0.3, 0.12, 4.3, P.white], [0.3, 0.4, -0.1, 4.7, P.red], [0.5, -0.3, -0.2, 3.9, P.ash], [-0.3, -0.45, 0.16, 4.5, P.ink]]; for (const [x, z, lean, h, c] of pens) b.in(x, 0.3, z, [z * 0.2, 0, lean], () => { b.cyl(0.15, 0.15, h * 0.86, c, 0, h * 0.43, 0, { seg: 8, c: 0.02 }); b.add(F.form('corePenTip', () => new THREE.ConeGeometry(0.15, 0.5, 8)), P.gold, 0, h * 0.86 + 0.24, 0); b.cyl(0.16, 0.16, 0.2, P.ash, 0, h * 0.7, 0, { seg: 8, ...metal }); });
  // Ножницы для бюджета.
  b.in(0.05, 2.2, 0, [0, 0.4, 0], () => { for (const s of [-1, 1]) { b.box(0.1, 1.6, 0.06, P.ash, s * 0.14, 0.4, 0, { r: [0, 0, s * 0.12], ...metal }); b.add(F.form('coreScis', () => new THREE.TorusGeometry(0.3, 0.09, 7, 18)), P.blood, s * 0.34, 1.5, 0); } });
} };
const stapler: PropSpec = { variants: 1, make(b) { b.box(1.4, 0.24, 4.3, P.ink, 0, 0.12, 0, { c: 0.08 }); b.box(1.0, 0.2, 3.7, P.ash, 0, 0.5, 0.1, { c: 0.05, ...metal }); for (let i = 0; i < 4; i++) b.as('loose', () => { for (const s of [-1, 1]) raw(b, 0.08, 0.34, 0.1, P.pale, s * 0.56, 0.45, 1.7 - i * 0.24, metal); raw(b, 1.2, 0.08, 0.1, P.pale, 0, 0.63, 1.7 - i * 0.24, metal); }); b.in(0, 0.72, -1.7, [-0.16, 0, 0], () => { b.puff(1.3, 0.66, 4, P.blood, 0, 0.2, 1.9, { p: 6, seg: 5, ...gloss }); b.pic(2.6, 0.5, paper('stapler', 512, 100, (g, w, h) => { fill(g, '#a50f24', 0, 0, w, h); text(g, 'СШИВАТЕЛЬ КАДРОВ', w / 2, h / 2, { size: 54, color: '#fff', max: w - 30 }); }), 0.656, 0.2, 1.9, { r: [0, Math.PI / 2, 0] }); }); b.cyl(0.2, 0.2, 1.3, P.ash, 0, 0.62, -1.75, { r: X90, seg: 12, ...metal }); } };
const mouse: PropSpec = { variants: 1, make(b) { b.puff(2.5, 1.9, 3.7, P.white, 0, 0.36, 0, { p: 2.6, seg: 8, ...gloss }); b.box(2.5, 0.14, 3.6, P.coal, 0, 0.07, 0, { c: 0.06 }); raw(b, 0.05, 0.5, 1.7, P.ink, 0, 1.08, -0.9, { r: [-0.2, 0, 0] }); b.as('loose', () => { b.cyl(0.34, 0.34, 0.24, P.red, 0, 1.14, -0.7, { r: X90, seg: 18, c: 0.05 }); }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) raw(b, 0.03, 0.08, 0.5, P.ash, s * 1.22, 0.4 + i * 0.12, 0.3); b.tube([[0, 0.3, -1.8], [0.4, 0.12, -1.85], [1.1, 0.1, -1.7]], 0.09, P.ink, { seg: 10 }); } };
const sticky: PropSpec = { variants: 2, make(b, v) { for (let i = 0; i < 5; i++) b.box(2.2, 0.045, 2.2, i % 2 ? '#ffe45c' : '#ffd23f', 0, 0.03 + i * 0.05, 0, { r: [0, ((i * 3) % 5 - 2) * 0.03, 0], c: 0.004 }); b.pic(2.06, 2.06, paper(`sticky${v}`, 384, 384, (g, w, h) => { fill(g, '#ffe45c', 0, 0, w, h); block(g, v ? ['НЕ', 'НАЖИМАТЬ', 'НА W!!!'] : ['ПАРОЛЬ:', 'пароль', '(сменить', 'на пароль1)'], 24, 24, w - 48, h - 48, { font: HAND, color: v ? '#c8172c' : '#15161e' }); }), 0, 0.262, 0, { r: UP }); b.box(2.0, 0.02, 0.5, '#f2b84b', 0, 0.3, 0.98, { r: [-0.5, 0, 0], c: 0 }); } };
/** Лампа исполина: сперва лопается колба, потом слетает плафон, последним — верхнее колено. Подставка стоит. */
const desklamp: PropSpec = { variants: 1, make(b) {
  b.as('frame', () => { b.cyl(1.3, 1.4, 0.3, P.ink, 0, 0.15, 0, { seg: 26, c: 0.08 }); for (const s of [-0.14, 0.14]) rod(b, 0.07, 0.07, 3.8, P.ash, s, 2.1, -0.4, { r: [-0.22, 0, 0], ...metal }); }, { whole: true }); b.as('loose', () => { b.lamp(new THREE.TorusGeometry(1.34, 0.04, 5, 36), P.red, 2, 0, 0.26, 0, { r: Z90 }); });
  b.as('part', () => { for (const s of [-0.14, 0.14]) rod(b, 0.07, 0.07, 3.6, P.ash, s, 5.2, -0.1, { r: [0.52, 0, 0], ...metal }); b.puff(0.44, 0.44, 0.44, P.red, 0, 3.9, -0.84, { p: 2.2, seg: 3 }); }, { at: 3 });
  b.in(0, 6.7, 0.9, [0.9, 0, 0], () => { b.as('part', () => { b.add(F.turn([[0.3, 0.5], [0.44, 0.3], [1.0, -0.5], [1.06, -0.6], [0.94, -0.54], [0.36, 0.2]], 26), P.coal, 0, 0, 0, gloss); }); b.as('loose', () => { b.lamp(F.puff(0.7, 0.5, 0.7, 2.2, 4), '#ffffff', 5, 0, -0.32, 0); }); });
} };

const ICONS: readonly (readonly [string, (g: CanvasRenderingContext2D) => void])[] = [['Отпуск_2019', duck], ['Не_открывать', skull], ['Жалобы (0)', cat('#f3f5fa')], ['Премии', poop], ['Идеи_людей', mugPic('#ced2dd')], ['баги_фичи', bug], ['Корзина', robot('#ced2dd', '#ff2138', 'dead')], ['Это_вы', robot('#f3f5fa', '#15161e', 'sad')]];
/** Значок, лежащий прямо на столе: наступил — уже в папке. */
const iconSpec: PropSpec = { variants: ICONS.length, base: 1, make(b, v) { b.pic(1.7, 1.9, paper(`icon${v}`, 256, 286, (g, w, h) => { fill(g, '#2b2e3b', 0, 0, w, h); rr(g, 8, 8, w - 16, h - 16, 18, '#e8eaf1', '#ff2138', 6); icon(g, w / 2, 112, 84, ICONS[v][1]); fill(g, '#15161e', 16, 214, w - 32, 54); text(g, ICONS[v][0], w / 2, 242, { size: 34, color: '#fff', max: w - 46 }); }), 0, 0.004, 0, { r: UP }); } };

// ───────────── клавиатура ─────────────
const LABELS = ROWS.flat();
/** Клавиша с дом: буква во всю шапку. Последний вариант — пустое гнездо под свой механизм. */
const cap: PropSpec = { variants: LABELS.length + 1, make(b, v) {
  if (v === LABELS.length) { b.box(3.36, 0.7, 3.36, P.ink, 0, 0.36, 0, { c: 0.06 }); return; }
  const s = LABELS[v], dark = s.length > 1; bigCap(b, s, s === 'W' ? 'hot' : dark ? 'dark' : 'light');
} };
const CAPW = 3.42, CAPH = 0.9;
export function bigCap(b: Builder, label: string, tone: 'light' | 'dark' | 'hot'): void {
  const c = tone === 'hot' ? P.red : tone === 'dark' ? '#3a3e4e' : P.pale, top = tone === 'hot' ? '#e01a30' : tone === 'dark' ? '#4a4f62' : P.white;
  b.add(F.form('coreBigCap', () => { const g = F.plate(CAPW, CAPH, CAPW, 0.34, 5, 0.07).clone(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + CAPH / 2) / CAPH, q = 1 - 0.075 * k; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } return g; }), c, 0, CAPH / 2, 0);
  b.add(F.plate(2.9, 0.02, 2.9, 0.3, 5, 0.008), top, 0, CAPH - 0.006, 0, gloss); for (const [x, z, w, d] of [[0, CAPW / 2 - 0.02, 3.0, 0.04], [0, -CAPW / 2 + 0.02, 3.0, 0.04], [CAPW / 2 - 0.02, 0, 0.04, 3.0], [-CAPW / 2 + 0.02, 0, 0.04, 3.0]] as const) bar(b, w, 0.05, d, tone === 'hot' ? '#ffffff' : P.red, 1.5, x, 0.05, z);
  if (label.trim()) b.pic(2.5, 2.5, paper(`big-${label}-${tone}`, 160, 160, (g, w, h) => { fill(g, top, 0, 0, w, h); const ink = tone === 'light' ? '#15161e' : '#ffffff'; if (tone === 'hot') { text(g, label, w / 2, h * 0.42, { size: 96, color: ink }); text(g, 'НАЖМИ МЕНЯ', w / 2, h * 0.86, { size: 22, color: ink, max: w - 12 }); } else text(g, label, label.length > 2 ? w / 2 : w * 0.42, label.length > 2 ? h * 0.5 : h * 0.46, { size: label.length > 2 ? 48 : 112, color: ink, max: w - 14 }); }), 0, CAPH + 0.006, 0, { r: UP });
}
export const OFFICE_SPECS = { pylon, bricks, rules, pillar, flipchart, execchair, carafe, mic, protocol, holo, mug, pencup, stapler, mouse, sticky, icon: iconSpec, desklamp, cap } satisfies Record<string, PropSpec>;
