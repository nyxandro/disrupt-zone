/** Техника в песках: машины, генератор, панель, тарелка, кондиционер, провода и чемоданчик с пятничным деплоем. */
import * as THREE from 'three';
import { dynamic, glass, seeded, type Builder, type Region } from './build';
import { plaque } from './dustArt';
import { MONO, SANS, block, dot, dusty, fill, line, mix, onTick, paperMat, picture, rr, screenMat, text, whole, type G } from './dustPaint';
import * as F from './forms';
import type { PropSpec } from './spec';

const Q = Math.PI / 2, INK = '#1b1a2b', TYRE = '#2a2830', CHROME = '#c9d2e0';
type P2 = readonly [number, number];

/** Профиль [z, y], вытянутый по X, у которого ширина зависит от высоты: скаты кабины и бортов. */
const tapered = (key: string, pts: readonly P2[], w: number, bevel: number, k: (y: number) => number) => F.form(`dust-taper-${key}`, () => {
  const g = F.sideProfile(pts, w, bevel).clone(), P = g.attributes.position!, U = g.attributes.uv!;
  let z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [z, y] of pts) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // Развёртка по габаритам профиля: на стёкла ложится рисунок трещин
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setX(i, x * k(y)); const u = (z - z0) / (z1 - z0); U.setXY(i, Math.min(1, Math.max(0, x > 0 ? 1 - u : u)), Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))); }
  g.computeVertexNormals(); return g;
});
const arch = (cz: number, cy: number, r: number, n = 6): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [cz + Math.cos(a) * r, cy + Math.sin(a) * r] as const; });
/** Четырёхугольник по углам: левый низ, правый низ, правый верх, левый верх. */
const patch = (key: string, c: readonly (readonly [number, number, number])[]) => F.form(`dust-patch-${key}`, () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
});
const cracks = (g: G, x: number, y: number, r: number, seed: number) => {
  const rnd = seeded(seed), rim: [number, number][][] = [];
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + rnd() * 0.3, p: [number, number][] = [[x, y]]; for (let k = 1; k <= 4; k++) { const d = (r * k) / 4 * (0.8 + rnd() * 0.45), q = a + (rnd() - 0.5) * 0.3; p.push([x + Math.cos(q) * d, y + Math.sin(q) * d]); } rim.push(p); line(g, p, 'rgba(235,248,255,.9)', 2.6); }
  for (let k = 1; k <= 3; k++) for (let i = 0; i < 11; i++) if (rnd() > 0.2) line(g, [rim[i]![k]!, rim[(i + 1) % 11]![k]!], 'rgba(235,248,255,.7)', 2);
  dot(g, x, y, r * 0.09, '#f4fbff');
};
const crackGlass = (key: string, spots: readonly (readonly [number, number, number])[], extra?: (g: G) => void): Region => whole(paperMat(picture(`dust-crack-${key}`, 384, 192, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#5d8fa8'); l.addColorStop(0.45, '#2b4c62'); l.addColorStop(1, '#1c2e40'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  line(g, [[60, -10], [-30, h + 10]], 'rgba(255,255,255,.13)', 40); line(g, [[150, -10], [40, h + 10]], 'rgba(255,255,255,.08)', 20);
  spots.forEach(([x, y, r], i) => cracks(g, x, y, r, i * 7 + Math.round(x))); extra?.(g);
}), 0.16));

function wheel(b: Builder, x: number, y: number, z: number, r: number, w: number, hub: string, flat = false): void {
  b.cyl(r, r, w, TYRE, x, y, z, { r: [0, 0, Q], seg: 14, c: 0.03, f: 'soft', s: flat ? [1, 0.93, 1.06] : [1, 1, 1] });
  b.cyl(r * 0.58, r * 0.58, 0.02, hub, x + Math.sign(x) * (w / 2 + 0.002), y, z, { r: [0, 0, Q], seg: 10, c: 0.008, f: 'metal' }); b.cyl(r * 0.2, r * 0.2, 0.03, '#6b7288', x + Math.sign(x) * (w / 2 + 0.01), y, z, { r: [0, 0, Q], seg: 6, c: 0.006, f: 'metal' });
}

// ───────────── Легковушка ─────────────

const CARS = [
  { c: '#58a6c9', low: '#38799a', side: ['ТАКСИ', 'до прода и обратно'], plate: 'П404ЦЕ', sale: ['НЕ БИТА,', 'НЕ КРАШЕНА,', 'НЕ ЕДЕТ'] },
  { c: '#e3b04b', low: '#a87724', side: ['КУРЬЕР', 'багов в прод'], plate: 'Б418АГ', sale: ['ОТДАМ', 'В ДОБРЫЕ', 'РУКИ'] },
  { c: '#c9573f', low: '#8a3322', side: ['ЛЕГАСИ', 'пробег: 418 спринтов'], plate: 'Х500УЙ', sale: ['МЕНЯЮ', 'НА RTX', '9090'] },
] as const;
const carSide = (v: number, flip: boolean): Region => whole(paperMat(picture(`dust-carside${v}${flip}`, 512, 150, (g, w, h) => {
  const { c, low, side } = CARS[v]!; fill(g, c, 0, 0, w, h); const X = (x: number) => (flip ? w - x : x), rnd = seeded(v * 3 + (flip ? 2 : 1));
  for (const x of [14, 262, 498]) line(g, [[X(x), 0], [X(x), h]], low, 5); fill(g, low, 0, h - 26, w, 6);
  for (const x of [40, 288]) rr(g, X(x) - (flip ? 40 : 0), 18, 40, 11, 5, '#e6e2d8', INK, 3);
  text(g, side[0], w / 2, 68, { size: 58, max: 420, color: '#fff3df', stroke: INK, strokeW: 9 }); text(g, side[1], w / 2, 110, { size: 27, max: 400, font: SANS, weight: 900, color: INK });
  for (let i = 0; i < 9; i++) { g.globalAlpha = 0.75; g.beginPath(); g.ellipse(rnd() * w, h - rnd() * 40, 8 + rnd() * 26, 5 + rnd() * 12, 0, 0, 7); g.fillStyle = i % 2 ? '#8a4a22' : '#6b3414'; g.fill(); } g.globalAlpha = 1; dusty(g, w, h, 0.6, 0.55);
}), 0.45));
const carFace = (v: number, back: boolean): Region => whole(paperMat(picture(`dust-carface${v}${back}`, 384, 104, (g, w, h) => {
  const { c, plate } = CARS[v]!; fill(g, c, 0, 0, w, h);
  if (back) { for (const x of [14, w - 74]) { rr(g, x, 14, 60, 42, 8, '#c42a2a', INK, 4); fill(g, '#ffb03a', x + 6, 18, 18, 34); } } else { rr(g, 88, 12, w - 176, 50, 8, '#23222e', CHROME, 5); for (let i = 0; i < 9; i++) fill(g, '#8d93a8', 102 + i * 21, 18, 6, 38); }
  rr(g, w / 2 - 84, 62, 168, 38, 6, '#fbfcff', INK, 4); text(g, plate, w / 2, 82, { size: 30, max: 150, color: INK }); dusty(g, w, h, 0.4, 0.6);
}), 0.45));
const oldCar: PropSpec = { variants: CARS.length, base: 0.5, make(b, v) {
  const { c, low, sale } = CARS[v]!, WZ = 1.34;
  b.add(tapered('carbody', [[-2.12, 0.36], ...arch(-WZ, 0.36, 0.42), ...arch(WZ, 0.36, 0.42), [2.12, 0.36], [2.18, 0.5], [2.14, 0.76], [1.12, 0.875], [-1.22, 0.875], [-2.1, 0.83], [-2.17, 0.7], [-2.17, 0.45]], 1.8, 0.05, () => 1), c, 0, 0, 0, { f: 'gloss' });
  b.box(1.5, 0.3, 3.9, '#23222e', 0, 0.42, 0, { c: 0 });
  for (const s of [-1, 1]) b.as('door', () => b.pic(1.74, 0.46, carSide(v, s < 0), s * 0.912, 0.6, 0, { r: [0, s * Q, 0] }), { inside: 'empty' });
  // Кабина: стекло одним куском, крыша и стойки сверху
  const cab = (y: number) => 1 - Math.max(0, y - 0.86) * 0.32;
  b.add(tapered('carglass', [[-1.12, 0.86], [-0.82, 1.38], [0.34, 1.39], [0.96, 0.86]], 1.62, 0.02, cab), '#2b4c62', 0, 0, 0, { f: 'gloss' });
  // Капот отлетает первым: под ним мотор, который не заводится с прошлого раунда.
  b.as('part', () => { b.box(1.46, 0.022, 0.92, c, 0, 0.838, 1.6, { r: [0.112, 0, 0], c: 0.008, f: 'gloss' }); b.box(0.5, 0.008, 0.42, '#a8562c', 0.3, 0.852, 1.58, { r: [0.112, 0.3, 0], c: 0, f: 'soft' }); }, { at: 1 });
  b.as('glued', () => { b.box(1.24, 0.012, 0.74, '#23222e', 0, 0.823, 1.6, { r: [0.112, 0, 0], c: 0 }); b.box(0.46, 0.02, 0.3, '#8d93a8', -0.1, 0.831, 1.58, { r: [0.112, 0, 0], c: 0.004, f: 'metal' }); b.box(0.2, 0.02, 0.16, '#d8402f', 0.42, 0.832, 1.7, { r: [0.112, 0, 0], c: 0 }); });
  b.as('part', () => {
  b.box(1.4, 0.06, 1.28, c, 0, 1.41, -0.24, { c: 0.025, f: 'gloss' });
  for (const s of [-1, 1]) for (const [z0, z1, r] of [[1.0, 0.36, 0.034], [-1.16, -0.84, 0.05], [-0.14, -0.16, 0.036]] as const) b.tube([[s * 0.81, 0.87, z0], [s * 0.685, 1.4, z1]], r, c, { seg: 1, rad: 5, f: 'gloss' });
  }, { at: 3 });
  for (const s of [-1, 1]) b.as('loose', () => b.box(0.1, 0.1, 0.05, low, s * 0.9, 0.98, 0.72, { c: 0.014 }));
  b.as('part', () => b.art(patch('carwind', [[-0.76, 0.885, 0.982], [0.76, 0.885, 0.982], [0.66, 1.355, 0.41], [-0.66, 1.355, 0.41]]), crackGlass('car', [[270, 84, 88]])));
  b.as('loose', () => b.in(-0.36, 1.1, 0.735, [-0.88, 0, 0.05], () => { b.box(0.5, 0.36, 0.006, '#e8d9b4', 0, 0, 0, { c: 0 }); b.pic(0.49, 0.35, plaque(`sale${v}`, 252, 180, '#fff3df', [...sale], '#b3241c', '#b3241c'), 0, 0, 0.004); }));
  // Морда и корма
  b.pic(1.62, 0.36, carFace(v, false), 0, 0.6, 2.215); b.pic(1.62, 0.36, carFace(v, true), 0, 0.6, -2.224, { r: [0, Math.PI, 0] });
  b.cyl(0.115, 0.115, 0.05, CHROME, 0.62, 0.65, 2.21, { r: [Q, 0, 0], seg: 12, f: 'metal' }); b.cyl(0.09, 0.09, 0.03, '#fff3c4', 0.62, 0.65, 2.228, { r: [Q, 0, 0], seg: 12, f: 'gloss' });
  // Левая фара выпала и висит на проводе, бампер держится с одного края
  b.cyl(0.115, 0.115, 0.03, INK, -0.62, 0.65, 2.205, { r: [Q, 0, 0], seg: 12 }); b.tube([[-0.62, 0.65, 2.21], [-0.66, 0.5, 2.225], [-0.6, 0.38, 2.22]], 0.008, '#ff3b47', { seg: 4, rad: 4 }); b.cyl(0.085, 0.085, 0.05, CHROME, -0.6, 0.31, 2.18, { r: [1.0, 0, 0.3], seg: 10, f: 'metal' });
  b.in(0.1, 0.37, 2.2, [0, 0, 0.075], () => b.box(1.62, 0.1, 0.08, CHROME, 0, 0, 0, { f: 'metal', c: 0.022 })); b.box(1.76, 0.1, 0.08, CHROME, 0, 0.4, -2.2, { f: 'metal', c: 0.022 });
  for (const [x, z, f] of [[-0.8, -WZ, true], [0.8, -WZ, false], [0.8, WZ, false]] as const) b.as('part', () => wheel(b, x, 0.33, z, 0.33, 0.2, CHROME, f), { at: z > 0 ? 2 : 3 });
  // Колесо спёрли, вместо него — кирпичи
  b.as('part', () => { for (let i = 0; i < 3; i++) b.box(0.24, 0.1, 0.4, ['#b8573a', '#c96a48', '#a84a30'][i]!, -0.74, 0.05 + i * 0.105, WZ, { r: [0, (i - 1) * 0.16, 0], c: 0.012, f: 'soft' }); }, { at: 3 });
  b.as('loose', () => { b.tube([[-0.55, 0.87, -1.4], [-0.6, 1.3, -1.52]], 0.008, INK, { seg: 1, rad: 4 }); b.puff(0.04, 0.04, 0.04, '#ff3b47', -0.6, 1.31, -1.52, { p: 2, seg: 1 }); });
} };

// ───────────── Кибер-пикап ─────────────

const cyberPickup: PropSpec = { variants: 2, base: 0.5, make(b, v) {
  const steel = ['#c4cbd8', '#4a4d5e'][v]!, shade = ['#99a2b4', '#34364a'][v]!, WZ = 1.62, R = 0.45;
  const trapeze = (z: number): P2[] => [[z - 0.6, 0.46], [z - 0.46, 0.86], [z - 0.3, 0.97], [z + 0.3, 0.97], [z + 0.46, 0.86], [z + 0.6, 0.46]];
  const lowK = (y: number) => 1 - Math.max(0, 0.95 - y) * 0.14, topK = (y: number) => 1 - Math.max(0, y - 1.05) * 0.42;
  b.add(tapered('cyberlow', [[-2.5, 0.52], ...trapeze(-WZ), ...trapeze(WZ), [2.46, 0.5], [2.57, 0.74], [2.57, 0.93], [2.3, 1.0], [-2.57, 1.14], [-2.57, 0.7]], 2.06, 0.012, lowK), steel, 0, 0, 0, { f: 'metal' });
  b.box(1.7, 0.3, 4.6, '#22222c', 0, 0.55, 0, { c: 0 });
  // Крыша — одним листом и улетает так же.
  b.as('part', () => b.add(tapered('cybertop', [[2.3, 0.99], [0.12, 1.785], [-2.55, 1.13]], 2.02, 0.008, topK), steel, 0, 0, 0, { f: 'metal' }), { at: 3 });
  // Пластиковые арки и пороги
  for (const s of [-1, 1]) { for (const z of [-WZ, WZ]) { const p = trapeze(z); for (let i = 0; i < 5; i++) { const [z0, y0] = p[i]!, [z1, y1] = p[i + 1]!, l = Math.hypot(z1 - z0, y1 - y0); b.box(0.07, 0.085, l + 0.05, '#2f2f3b', s * 0.995 * lowK((y0 + y1) / 2), (y0 + y1) / 2, (z0 + z1) / 2, { r: [-Math.atan2(y1 - y0, z1 - z0), 0, 0], c: 0, f: 'soft' }); } b.as('part', () => wheel(b, s * 0.86, R, z, R, 0.3, '#5b6076', s > 0 && z > 0), { at: s * z > 0 ? 2 : 3 }); } b.box(0.08, 0.1, 2.0, '#2f2f3b', s * 0.95, 0.5, 0, { c: 0.02, f: 'soft' }); }
  // Стёкла: боковое ударили первым, лобовое — на бис
  b.as('part', () => b.art(tapered('cyberside', [[1.4, 1.14], [0.14, 1.63], [-0.86, 1.39], [-0.86, 1.14]], 2.04, 0, topK), crackGlass('cyberside', [[130, 120, 62], [286, 104, 46]])));
  const at = (z: number) => 0.99 + ((2.3 - z) / 2.18) * 0.795, wx = (z: number) => 1.01 * topK(at(z)) - 0.075, W = (z: number, s: number): [number, number, number] => [s * wx(z), at(z) + 0.014, z + 0.006];
  b.as('part', () => b.art(patch('cyberwind', [W(1.86, -1), W(1.86, 1), W(0.24, 1), W(0.24, -1)]), crackGlass('cyberwind', [[118, 76, 84], [290, 118, 60]], (g) => { rr(g, 196, 8, 176, 46, 6, '#ffd23f', INK, 4); text(g, 'НЕБЬЮЩЕЕСЯ', 284, 32, { size: 26, max: 160, color: INK }); })), { at: 1 });
  // Полосы света и морда
  b.box(1.9, 0.2, 0.03, '#1d1d28', 0, 0.8, 2.575, { c: 0.006 }); b.lamp(F.box(1.86, 0.035, 0.02, 0), '#fff6df', 1.5, 0, 0.945, 2.578); b.lamp(F.box(1.9, 0.035, 0.02, 0), '#ff2f3c', 1.3, 0, 1.075, -2.585); b.pic(0.96, 0.16, plaque('cybername', 384, 64, '#1d1d28', ['КИБЕРВЕДРО'], '#c9d2e0'), -0.38, 0.8, 2.591); b.pic(0.6, 0.16, plaque('cyberplate', 220, 60, '#fbfcff', ['Х404УЙ'], INK, INK), 0.52, 0.8, 2.592);
  b.box(1.8, 0.14, 0.1, '#2f2f3b', 0, 0.56, 2.5, { c: 0.02, f: 'soft' }); b.box(1.8, 0.14, 0.1, '#2f2f3b', 0, 0.56, -2.5, { c: 0.02, f: 'soft' });
  b.pic(1.5, 0.3, plaque('cybertail', 480, 96, shade, ['0–100 ЗА ОДИН РАУНД'], '#1b1a2b'), 0, 0.88, -2.586, { r: [0, Math.PI, 0] });
  for (const s of [-1, 1]) {
    for (const z of [-0.02, -0.92]) b.box(0.008, 0.52, 0.014, '#5b6076', s * 1.026, 0.8, z + 0.02, { c: 0 }); for (const z of [0.2, -0.72]) b.box(0.01, 0.03, 0.2, '#5b6076', s * 1.029, 0.98, z, { c: 0 });
    b.pic(0.86, 0.26, s > 0 ? plaque('cyberst1', 344, 104, '#ff6b35', ['НЕ БИТЫЙ*', '*один раз'], '#ffffff', '#ffffff') : plaque('cyberst0', 344, 104, '#7cff5b', ['ЕДЕТ НА', 'ОБЕЩАНИЯХ'], INK, INK), s * 1.03, 0.8, s * 0.02, { r: [0, s * Q, s * 0.03] });
  }
  b.puff(0.24, 0.2, 0.24, '#8b8f9c', 0.5, 1.12, 1.95, { p: 2.6, seg: 2 });
} };

// ───────────── Генератор ─────────────

const smokeMat = glass('#4c4650', 0.34, 1);
const louvers = (c: string): Region => whole(paperMat(picture(`dust-louver-${c}`, 256, 192, (g, w, h) => { fill(g, c, 0, 0, w, h); rr(g, 8, 8, w - 16, h - 16, 12, mix(c, '#1b1a2b', 0.75)); for (let i = 0; i < 9; i++) { fill(g, mix(c, '#1b1a2b', 0.25), 16, 16 + i * 19, w - 32, 10); fill(g, mix(c, '#ffffff', 0.35), 16, 16 + i * 19, w - 32, 3); } }), 0.5));
const genPanel = (): Region => whole(paperMat(picture('dust-genpanel', 256, 192, (g, w, h) => {
  fill(g, '#2b2d3d', 0, 0, w, h); for (const [x, v] of [[52, 2.6], [128, 5.6], [204, 5.9]] as const) { dot(g, x, 48, 34, '#fbfcff', '#9aa6b8', 5); g.beginPath(); g.arc(x, 48, 25, 5.2, 6.2); g.strokeStyle = '#ff3b47'; g.lineWidth = 7; g.stroke(); line(g, [[x, 48], [x + Math.cos(v) * 24, 48 + Math.sin(v) * 24]], INK, 5); dot(g, x, 48, 5, INK); }
  rr(g, 14, 96, 150, 42, 6, '#0c1a16'); text(g, 'ТОКЕНЫ/Л: 3', 89, 118, { size: 21, font: MONO, weight: 800, color: '#7cff5b', max: 138 }); dot(g, 200, 118, 21, '#ff3b47', '#ffd23f', 7); block(g, ['НЕ ГЛУШИТЬ: ТАМ ИИ ДУМАЕТ'], 14, 148, w - 28, 34, { color: '#ffd23f' });
}), 0.5));
const dieselGen: PropSpec = { variants: 3, base: 0.5, make(b, v) {
  const c = ['#f2b52c', '#4f9e5a', '#d8573a'][v]!, d = mix(c, '#1b1a2b', 0.35);
  for (const z of [-0.4, 0.4]) { b.box(2.14, 0.12, 0.12, '#33343f', 0, 0.06, z, { c: 0.02 }); } for (const x of [-0.75, 0.75]) b.box(0.12, 0.08, 0.9, '#33343f', x, 0.12, 0, { c: 0.01 });
  b.box(1.96, 0.92, 0.96, c, 0, 0.62, 0, { c: 0.06, f: 'gloss' }); b.box(1.99, 0.1, 0.99, d, 0, 0.2, 0, { c: 0.02 }); b.box(1.8, 0.06, 0.82, d, 0, 1.09, 0, { c: 0.02 });
  for (const s of [0, 1]) b.in(0, 0, 0, [0, s * Math.PI, 0], () => { b.pic(0.66, 0.5, louvers(c), -0.6, 0.68, 0.4835); if (s) b.pic(0.66, 0.5, louvers(c), 0.2, 0.68, 0.4835); else b.pic(0.62, 0.465, genPanel(), 0.6, 0.7, 0.4835); });
  for (const s of [-1, 1]) b.pic(0.7, 0.525, louvers(c), s * 0.983, 0.66, 0, { r: [0, s * Q, 0] });
  b.pic(1.5, 0.2, v === 1 ? plaque('gen1', 480, 64, '#fff3df', ['ОБЛАЧНЫЕ ВЫЧИСЛЕНИЯ'], INK, INK) : v ? plaque('gen2', 480, 64, INK, ['РЕЗЕРВ РЕЗЕРВА'], '#ffd23f') : plaque('gen0', 480, 64, '#2f9e5a', ['ЗЕЛЁНАЯ ЭНЕРГИЯ'], '#ffffff', '#ffffff'), 0, 0.33, 0.4838);
  // Труба, крышка бака, провода к дата-центру
  b.cyl(0.06, 0.06, 0.26, '#5b5c68', -0.68, 1.24, -0.1, { seg: 9, f: 'metal' }); b.cyl(0.078, 0.078, 0.04, '#33343f', -0.68, 1.38, -0.1, { seg: 9 }); b.box(0.15, 0.015, 0.13, '#8a8d9a', -0.62, 1.445, -0.1, { r: [0, 0, 0.5], c: 0, f: 'metal' });
  b.cyl(0.08, 0.08, 0.05, '#d8402f', 0.1, 1.14, 0.18, { seg: 9 }); b.box(0.3, 0.12, 0.2, '#33343f', 0.62, 1.16, -0.1, { c: 0.02 }); b.tube([[0.52, 1.17, 0.04], [0.52, 1.25, 0.06], [0.72, 1.25, 0.06], [0.72, 1.17, 0.04]], 0.012, '#33343f', { seg: 7, rad: 5 });
  for (const [z, k] of [[-0.12, '#ff6b35'], [0, '#22b8c9'], [0.12, '#1b1a2b']] as const) b.tube([[0.98, 0.32, z], [1.05, 0.24, z], [1.06, 0.04, z * 1.5], [0.9, 0.025, z * 3]], 0.02, k, { seg: 7, rad: 5 });
}, live(group, _v, seed) {
  const N = 6, m = dynamic(new THREE.InstancedMesh(F.puff(0.2, 0.18, 0.2, 2, 2), smokeMat, N)); m.frustumCulled = false; m.renderOrder = 3; group.add(m);
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  return (_dt, t) => {
    for (let i = 0; i < N; i++) { const k = (t * 0.42 + i / N + seed * 0.13) % 1; p.set(-0.68 + k * k * 0.32 + Math.sin(k * 9 + i * 2) * 0.03, 1.42 + k * 0.62, -0.1 + Math.sin(k * 6 + i) * 0.05); m.setMatrixAt(i, M.compose(p, q, s.setScalar((0.35 + k * 1.15) * Math.min(1, (1 - k) * 3.5)))); }
    m.instanceMatrix.needsUpdate = true;
  };
} };

// ───────────── Солнечная панель и тарелка ─────────────

const cellsArt = (v: number): Region => whole(paperMat(picture(`dust-solar${v}`, 512, 300, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#2f62b8'); l.addColorStop(1, '#16306e'); fill(g, '#c9d2e0', 0, 0, w, h);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { g.save(); g.beginPath(); g.roundRect(4 + i * 63, 4 + j * 59, 59, 55, 6); g.clip(); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) fill(g, 'rgba(190,215,255,.35)', 4 + i * 63, 14 + j * 59 + k * 13, 59, 2); g.restore(); }
  line(g, [[150, -20], [20, h + 20]], 'rgba(255,255,255,.14)', 60); line(g, [[260, -20], [130, h + 20]], 'rgba(255,255,255,.09)', 24);
  if (v) cracks(g, 380, 90, 74, 5); else { g.globalAlpha = 0.5; for (let i = 0; i < 40; i++) dot(g, (i * 97) % w, h - ((i * 31) % 46), 5 + (i % 4) * 3, '#e6c48a'); g.globalAlpha = 1; }
}), 0.2));
const solarPanel: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  b.in(0, 0.79, 0.02, [-0.86, 0, 0], () => {
    b.box(1.96, 1.24, 0.05, '#aeb6c6', 0, 0, 0, { f: 'metal', c: 0.012 }); b.pic(1.9, 1.18, cellsArt(v), 0, 0, 0.0265); b.box(1.7, 0.06, 0.05, '#6b7288', 0, 0.3, -0.045, { f: 'metal' }); b.box(1.7, 0.06, 0.05, '#6b7288', 0, -0.3, -0.045, { f: 'metal' });
    // На панели жарится яичница: хоть какой-то КПД
    if (!v) b.as('loose', () => { b.cyl(0.21, 0.22, 0.012, '#fffdf4', -0.42, 0.16, 0.034, { r: [Q, 0, 0], seg: 9, c: 0.005, s: [1, 1, 0.82] }); b.puff(0.15, 0.15, 0.07, '#ffb81f', -0.39, 0.17, 0.045, { p: 2, seg: 2, f: 'gloss' }); });
  });
  for (const s of [-1, 1]) { b.tube([[s * 0.8, 0.01, 0.42], [s * 0.8, 0.48, 0.3]], 0.024, '#6b7288', { seg: 1, rad: 6, f: 'metal' }); b.tube([[s * 0.8, 0.01, -0.42], [s * 0.8, 1.02, -0.28]], 0.024, '#6b7288', { seg: 1, rad: 6, f: 'metal' }); b.tube([[s * 0.8, 0.08, 0.4], [s * 0.8, 0.08, -0.4]], 0.018, '#6b7288', { seg: 1, rad: 5, f: 'metal' }); }
  b.box(0.7, 0.42, 0.32, '#3a3d4d', 0.12, 0.21, -0.2, { c: 0.03 }); b.pic(0.6, 0.27, plaque('solar', 240, 108, '#fff3df', ['ЗАРЯД: 3%', 'хватит на «привет»'], '#b3241c', '#b3241c'), 0.12, 0.22, -0.3612, { r: [0, Math.PI, 0] }); b.tube([[-0.23, 0.2, -0.2], [-0.5, 0.05, -0.25], [-0.7, 0.03, -0.1]], 0.016, '#ff6b35', { seg: 6, rad: 5 });
} };
const satDish: PropSpec = { variants: 3, base: 0.7, make(b, v) {
  const c = ['#f4f1e8', '#e5963e', '#34363f'][v]!, rim = ['#c9ccd6', '#a85a20', '#22232a'][v]!;
  b.box(0.7, 0.05, 0.5, '#8a8d9a', 0, 0.025, -0.12, { c: 0.01, f: 'metal' }); b.cyl(0.036, 0.04, 0.72, '#8a8d9a', 0, 0.4, -0.12, { seg: 8, f: 'metal' }); for (const s of [-1, 1]) b.tube([[s * 0.28, 0.05, 0.05], [0, 0.44, -0.12]], 0.015, '#8a8d9a', { seg: 1, rad: 5, f: 'metal' }); b.box(0.12, 0.16, 0.14, '#5b5c68', 0, 0.74, -0.1, { c: 0.02 });
  b.in(0, 0.84, 0.02, [Q - 0.62, 0, 0], () => {
    b.add(F.turn([[0, -0.02], [0.3, 0.035], [0.55, 0.145], [0.57, 0.165], [0.545, 0.17], [0.3, 0.065], [0, 0.015]], 18), c, 0, 0, 0, { f: v === 2 ? 'metal' : 'gloss' });
    if (v === 2) { b.box(0.09, 0.035, 0.05, rim, 0.55, 0.16, 0.0, { c: 0 }); b.puff(0.2, 0.08, 0.17, '#fffdf4', 0.02, 0.05, 0.03, { p: 2.4, seg: 2 }); b.puff(0.09, 0.08, 0.09, '#ffb81f', 0.02, 0.09, 0.03, { p: 2, seg: 2, f: 'gloss' }); }
    for (const a of [0, 2.09, 4.19]) b.tube([[Math.sin(a) * 0.52, 0.15, Math.cos(a) * 0.52], [0, 0.5, 0]], 0.01, '#6b7288', { seg: 1, rad: 4, f: 'metal' });
    b.cyl(0.05, 0.035, 0.12, ['#d8402f', '#2b2d3d', '#22b8c9'][v]!, 0, 0.49, 0, { seg: 8 });
  });
} };

// ───────────── Кондиционер, провода ─────────────

/** Вентилятор крутится поворотом общей картинки: сколько бы их ни висело, геометрия неподвижна. */
let fanReg: Region | undefined;
function fan(): Region {
  if (fanReg) return fanReg;
  const t = picture('dust-fan', 256, 256, (g) => {
    fill(g, '#1c1f2c', 0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#8f9ab0';
    for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -40, 70, -80, 30, -112); g.bezierCurveTo(-10, -118, -40, -70, 0, 0); g.fill(); } g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fillStyle = '#ffd23f'; g.fill();
  });
  t.center.set(0.5, 0.5); onTick((time) => { t.rotation = -time * 9; });
  // Слабое свечение оставляет картинку отдельным материалом при склейке, иначе поворот не виден
  const m = paperMat(t, 0.5).clone(); m.emissive.set('#101218'); m.emissiveIntensity = 1;
  return (fanReg = whole(m));
}
const acUnit: PropSpec = { variants: 3, base: 0.85, shared: true, make(b, v) {
  const c = ['#f1eee4', '#e6d9b4', '#dfe6ea'][v]!, d = mix(c, '#5a4a3a', 0.4);
  for (const x of [-0.3, 0.3]) { b.box(0.05, 0.05, 0.36, '#5b5c68', x, 0.045, 0.18, { c: 0.006, f: 'metal' }); b.tube([[x, 0.05, 0.32], [x, 0.014, 0.02]], 0.012, '#5b5c68', { seg: 1, rad: 4 }); }
  b.box(0.9, 0.54, 0.31, c, 0, 0.345, 0.21, { c: 0.035, f: 'gloss' }); b.as('loose', () => b.art(F.form('dust-fandisc', () => new THREE.CircleGeometry(0.215, 18)), fan(), -0.17, 0.345, 0.3675));
  // Решётка поверх вентилятора
  b.as('door', () => { b.add(F.form('dust-fanring', () => new THREE.TorusGeometry(0.22, 0.016, 5, 18)), d, -0.17, 0.345, 0.372); for (let i = 0; i < 3; i++) b.box(0.43, 0.012, 0.012, d, -0.17, 0.345, 0.385, { r: [0, 0, (i * Math.PI) / 3], c: 0 }); b.cyl(0.05, 0.05, 0.02, d, -0.17, 0.345, 0.388, { r: [Q, 0, 0], seg: 8 }); }, { inside: 'tech' });
  for (let i = 0; i < 4; i++) b.box(0.26, 0.018, 0.012, d, 0.26, 0.53 - i * 0.04, 0.37, { c: 0 });
  b.pic(0.3, 0.19, [() => plaque('ac0', 180, 114, '#22b8c9', ['ДУЕТ', 'В ПРОД'], INK, INK), () => plaque('ac1', 180, 114, '#ffd23f', ['СОЧУВСТВУЕТ,', 'НЕ ОХЛАЖДАЕТ'], INK, INK), () => plaque('ac2', 180, 114, '#d0287a', ['+38°C', 'в тени прода'], '#ffffff', '#ffffff')][v]!(), 0.26, 0.24, 0.3675);
  b.tube([[0.4, 0.14, 0.1], [0.43, 0.04, 0.08], [0.38, 0.02, 0.03]], 0.018, '#e9e6f2', { seg: 5, rad: 5 }); b.tube([[0.445, 0.42, 0.12], [0.458, 0.3, 0.05], [0.44, 0.1, 0.025]], 0.013, '#33343f', { seg: 5, rad: 5 });
} };
const cableBundle: PropSpec = { variants: 3, base: 0.95, make(b, v) {
  const C = ['#ff6b35', '#22b8c9', '#ffd23f', '#1b1a2b', '#7b5fc9', '#39b35a'], rnd = seeded(v + 3);
  for (let i = 0; i < 5; i++) {
    // Концы на одной высоте: соседние пучки стыкуются в сплошную трассу
    const y = 0.4 - i * 0.045, z = 0.05 + (i % 2) * 0.035, sag = 0.05 + rnd() * 0.16; b.tube([[-1.296, y, z], [-0.62, y - sag, z + 0.02], [0, y + 0.02, z], [0.62, y - sag * 0.8, z + 0.03], [1.296, y, z]], 0.02 + (i % 3) * 0.004, C[(i + v * 2) % 6]!, { seg: 12, rad: 5 });
  }
  for (const x of [-1.2, 0, 1.2]) { b.box(0.07, 0.27, 0.02, '#8a8d9a', x, 0.315, 0.012, { c: 0.004, f: 'metal' }); b.box(0.06, 0.27, 0.02, '#8a8d9a', x, 0.315, 0.13, { c: 0.004, f: 'metal' }); for (const y of [0.185, 0.445]) b.box(0.06, 0.02, 0.13, '#8a8d9a', x, y, 0.07, { c: 0, f: 'metal' }); }
  // Оборванный хвост с вилкой
  const hx = [-0.36, 0.4, -0.3][v]!; b.tube([[hx + 0.3, 0.38, 0.08], [hx + 0.1, 0.26, 0.12], [hx, 0.12, 0.1]], 0.018, C[(v + 1) % 6]!, { seg: 7, rad: 5 }); b.box(0.06, 0.09, 0.045, '#e9e6f2', hx, 0.07, 0.1, { c: 0.01 });
  b.in(-hx * 1.5, 0.17, 0.15, [0, 0, 0.07], () => { b.box(0.5, 0.22, 0.012, '#6b4420', 0, 0, 0, { c: 0 }); b.pic(0.485, 0.208, [plaque('cab0', 280, 120, '#ffd23f', ['НЕ ДЁРГАТЬ:', 'ТУТ ПРОД'], INK, INK), plaque('cab1', 280, 120, '#fff3df', ['ИНТЕРНЕТ', '(весь)'], '#1f49b8', '#1f49b8'), plaque('cab2', 280, 120, '#b3241c', ['ЭТОТ ВРОДЕ', 'ЛИШНИЙ'], '#ffffff', '#ffffff')][v]!, 0, 0, 0.0068); });
} };

// ───────────── Чемоданчик ─────────────

/** Таймер: горит 00:07, моргает, на миг доходит до 00:06 и откатывается — как любой пятничный релиз. */
let timerReg: Region | undefined;
function timer(): Region {
  if (timerReg) return timerReg;
  const t = picture('dust-timer', 512, 128, (g) => ['00:07', '', '00:06', 'ОТКАТ'].forEach((s, i) => { fill(g, '#1a0508', i * 128, 0, 128, 128); text(g, '88:88', i * 128 + 64, 42, { size: 44, font: MONO, weight: 800, color: '#3a0d12', max: 118 }); if (s) text(g, s, i * 128 + 64, 42, { size: 44, font: MONO, weight: 800, color: i === 3 ? '#ffd23f' : '#ff3b47', max: 118 }); fill(g, s ? '#ff3b47' : '#3a0d12', i * 128 + 6, 84, 116, 38); }));
  onTick((time) => { const k = time % 6, f = k > 5.2 ? 3 : k > 4.4 ? 2 : k % 1 < 0.62 ? 0 : 1; t.offset.x = f / 4; });
  return (timerReg = { mat: screenMat(t, 1.7), u0: 0.004, u1: 0.246, v0: 0.36, v1: 0.99 });
}
const bombDeploy: PropSpec = { variants: 2, base: 0.8, shared: true, make(b, v) {
  const c = ['#4a4f3a', '#3a3d4d'][v]!, lit = timer(), led: Region = { ...lit, u0: 0.06, u1: 0.18, v0: 0.08, v1: 0.3 };
  b.box(0.5, 0.11, 0.33, c, 0, 0.055, 0, { c: 0.022 }); b.box(0.46, 0.012, 0.29, '#22222c', 0, 0.112, 0, { c: 0 }); for (const x of [-0.13, 0.13]) b.box(0.05, 0.05, 0.012, '#e0b040', x, 0.075, 0.16, { c: 0.004, f: 'metal' }); b.tube([[-0.07, 0.05, 0.156], [-0.06, 0.06, 0.162], [0.06, 0.06, 0.162], [0.07, 0.05, 0.156]], 0.007, '#22222c', { seg: 5, rad: 4 });
  // Шашки с токенами, перетянутые лентой
  for (let i = 0; i < 4; i++) b.cyl(0.032, 0.032, 0.22, i % 2 ? '#e8d6ae' : '#dcc48e', -0.19 + i * 0.066, 0.145, -0.02, { r: [Q, 0, 0], seg: 9, c: 0.006, f: 'soft' }); for (const z of [-0.09, 0.05]) b.box(0.275, 0.07, 0.022, '#d8402f', -0.091, 0.147, z, { c: 0.008 });
  // Блок таймера на откинутой стойке: экран виден с роста игрока
  b.in(0.135, 0.115, 0.0, [-0.62, 0, 0], () => { b.box(0.2, 0.14, 0.05, '#22222c', 0, 0.075, 0, { c: 0.012 }); b.pic(0.178, 0.09, lit, 0, 0.09, 0.0258); b.pic(0.03, 0.02, led, -0.07, 0.024, 0.0258); for (let i = 0; i < 3; i++) b.box(0.022, 0.016, 0.01, CHROME, -0.02 + i * 0.032, 0.024, 0.027, { c: 0 }); });
  for (const [x, k] of [[0.06, '#ff3b47'], [0.09, '#22b8c9'], [0.12, '#ffd23f']] as const) b.tube([[x, 0.16, -0.05], [x - 0.06, 0.235, -0.09], [x - 0.17, 0.2, -0.1], [x - 0.2, 0.165, -0.08]], 0.006, k, { seg: 7, rad: 4 });
  b.cyl(0.004, 0.004, 0.12, CHROME, 0.21, 0.21, -0.12, { seg: 4, c: 0, f: 'metal' }); b.puff(0.022, 0.022, 0.022, '#ff3b47', 0.21, 0.27, -0.12, { p: 2, seg: 1 });
  b.pic(0.44, 0.095, plaque('bomb0', 360, 78, '#b3241c', ['ДЕПЛОЙ В ПЯТНИЦУ'], '#ffffff', '#ffffff'), 0, 0.1192, 0.111, { r: [-Q, 0, 0] });
  for (const s of [-1, 1]) b.pic(0.24, 0.07, v ? plaque('bomb1', 260, 76, '#ffd23f', ['git push -f'], INK) : plaque('bomb2', 260, 76, '#fff3df', ['«там одна строчка»'], '#b3241c'), s * 0.2505, 0.055, 0, { r: [0, s * Q, 0] });
} };

export const DUST_TECH = { oldCar, cyberPickup, dieselGen, solarPanel, satDish, acUnit, cableBundle, bombDeploy };
