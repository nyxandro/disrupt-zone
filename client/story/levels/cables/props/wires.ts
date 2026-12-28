/** Проводное хозяйство: ёлка из патч-кордов, бухта с котом, коробки, алтарь вайфая, кроссовая панель, камера, плакаты. */
import type { PropSpec } from '../../../../world/props/spec';
import * as F from '../../../../world/props/forms';
import { sparks } from '../../../../world/props/factoryFx';
import { piece } from '../../../../world/props/factoryKit';
import { seeded, type Builder } from '../../../../world/props/build';
import { tickShared } from '../../../../world/props/paint';
import { screenArt, tagArt } from '../art';
import { C, CORDS, NEON, X90, candle, cord, led, raw, ring, tag } from './kit';

/** Штекер RJ-45: прозрачный с золотыми ножками, висит ёлочной игрушкой. */
function rj(b: Builder, x: number, y: number, z: number, s: number, c: string, ry = 0): void { b.in(x, y, z, [0, ry, 0], () => { b.box(0.05 * s, 0.075 * s, 0.04 * s, c, 0, 0, 0, { c: 0.006, f: 'gloss' }); raw(b, 0.04 * s, 0.03 * s, 0.006, C.gold, 0, -0.018 * s, 0.021 * s); b.box(0.022 * s, 0.05 * s, 0.012, C.white, 0, 0.005, 0.026 * s, { r: [0.25, 0, 0], c: 0 }); }); }

/** Новогодняя ёлка из витой пары. Гирлянда — индикаторы, звезда — обжатый коннектор. */
const TIERS = [[0.5, 0.92, 0.62], [0.95, 0.74, 0.56], [1.36, 0.58, 0.5], [1.74, 0.42, 0.44], [2.08, 0.27, 0.36]] as const;
const elka: PropSpec = { variants: 2, base: 0.78, make(b, v) {
  const green = v ? ['#1f8f8a', '#27a89a', '#17706e'] : ['#2f9a4a', '#3fb85a', '#207a3a'], r = seeded(17 + v);
  // Сначала игрушки, потом ярусы сверху вниз; ствол цел до последнего, на нём держится звезда.
  b.as('frame', () => { b.cyl(0.42, 0.5, 0.22, C.ink, 0, 0.11, 0, { seg: 14, c: 0.04 }); b.cyl(0.07, 0.1, 2.3, C.wood, 0, 1.2, 0, { seg: 8 }); }, { whole: true }); b.as('part', () => b.lamp(F.form('elka-base', () => ring(0.45, 0.018, 24, 5).clone().rotateX(Math.PI / 2)), C.cyan, 3, 0, 0.2, 0));
  // Ярусы: петли кабеля свисают лапами, внутри — плотный конус, чтобы не просвечивало.
  for (const [n, [y, R, h]] of TIERS.entries()) {
    b.as('part', () => { b.cyl(0.08, R * 0.72, h * 0.94, green[2]!, 0, y + h * 0.5, 0, { seg: 14, f: 'soft' });
    const k = Math.round(9 + R * 11); for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + n * 0.4, c = Math.cos(a), s = Math.sin(a), q = R * (0.92 + r() * 0.12), d = 0.09 / Math.max(0.3, R); b.tube([[c * 0.08, y + h, s * 0.08], [Math.cos(a - d) * q * 0.62, y + h * 0.62, Math.sin(a - d) * q * 0.62], [c * q, y + r() * 0.06, s * q], [Math.cos(a + d) * q * 0.7, y + h * 0.4, Math.sin(a + d) * q * 0.7]], 0.027, green[i % 3]!, { seg: 6, rad: 4 }); } }, { at: n > 1 ? 2 : 3 });
    for (let i = 0; i < 3 + Math.round(R * 7); i++) { const a = i * 2.4 + n, q = R * 0.95; b.as('loose', () => rj(b, Math.cos(a) * q, y - 0.02, Math.sin(a) * q, 1.5, ['#dff4ff', '#ffd9ec', '#e4ffd6'][i % 3]!, -a + 1.57), { at: i % 2 ? 2 : 1 }); }
    for (let i = 0; i < 2; i++) { const a = i * 3.3 + n * 1.3; b.as('loose', () => b.puff(0.12, 0.12, 0.12, [C.red, C.gold, C.cyan][(i + n) % 3]!, Math.cos(a) * R * 0.9, y + 0.05, Math.sin(a) * R * 0.9, { p: 2.1, seg: 3, f: 'gloss' })); }
  }
  // Мишура из шлейфа.
  const sweep: [number, number, number][] = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * 22; sweep.push([Math.cos(a) * (0.98 - k * 0.8), 0.5 + k * 1.75, Math.sin(a) * (0.98 - k * 0.8)]); } b.as('part', () => b.tube(sweep, 0.022, '#c9cfe6', { seg: 72, rad: 3, f: 'metal' }));
  // Подарки: премия — муляж.
  for (const [x, z, w, h, c, l] of [[0.66, 0.42, 0.4, 0.3, C.red, 'gift'], [-0.58, 0.56, 0.36, 0.36, '#2a7fd0', 'hero'], [0.2, 0.8, 0.28, 0.2, C.gold, '']] as const) b.as('loose', () => { b.box(w, h, w * 0.86, c, x, h / 2, z, { c: 0.012 }); raw(b, 0.045, h + 0.006, w * 0.866, C.cream, x, h / 2, z); raw(b, w * 1.006, h + 0.006, 0.045, C.cream, x, h / 2, z); for (const s of [-1, 1]) b.puff(0.12, 0.07, 0.05, C.cream, x + s * 0.06, h + 0.03, z, { p: 2.3, seg: 2, r: [0, 0, s * 0.4] }); if (l) tag(b, l, w * 0.62, x + w * 0.02, h * 0.42, z + w * 0.434, [0, 0, 0.08]); }, { at: l === 'hero' ? 2 : 1 });
}, live(group, v) {
  // Две половины гирлянды мигают вразнобой, звезда крутится.
  const half = (q: number) => piece(group, `elka-lights${q}${v}`, 3, (b) => { for (const [n, [y, R, h]] of TIERS.entries()) for (let i = 0; i < 5 + Math.round(R * 8); i++) { if (i % 2 !== q) continue; const a = i * 1.7 + n * 0.8, k = 0.35 + ((i * 7) % 5) * 0.12; b.lamp(F.puff(0.062, 0.062, 0.062, 2.2, 1), NEON[(i + n) % 4]!, 5, Math.cos(a) * R * k * 1.42, y + h * (1 - k) * 0.95, Math.sin(a) * R * k * 1.42); } }, 1), a = half(0), c = half(1);
  const star = piece(group, 'elka-star', 3, (b) => { rj(b, 0, 0.16, 0, 4.6, '#ffe9a0'); b.lamp(F.box(0.14, 0.1, 0.05, 0.02), C.gold, 4, 0, 0.1, -0.02); for (let i = 0; i < 5; i++) { const q = (i / 5) * 6.283 + 0.314; b.lamp(F.box(0.02, 0.13, 0.012, 0), '#ffe27a', 5, Math.sin(q) * 0.26, 0.17 + Math.cos(q) * 0.24, 0, { r: [0, 0, -q] }); } }, 1); star.position.y = 2.42;
  return (_dt, t) => { const k = Math.floor(t * 1.6) % 4; a.visible = k !== 1; c.visible = k !== 3; star.rotation.y = Math.sin(t * 0.9) * 0.9; };
} };

/** Бухта кабеля с человека ростом; на ней греется серверный кот. */
export function sleepingCat(b: Builder, fur: string, dark: string): void {
  b.puff(0.44, 0.22, 0.34, fur, 0, 0.11, 0, { p: 2.4, seg: 4, f: 'soft' }); b.puff(0.2, 0.17, 0.18, fur, 0.17, 0.1, 0.13, { p: 2.3, seg: 3, f: 'soft' }); for (const s of [-1, 1]) { b.cyl(0.002, 0.034, 0.07, fur, 0.17 + s * 0.055, 0.2, 0.12, { seg: 4, c: 0, f: 'soft' }); b.tube([[0.155 + s * 0.045, 0.108, 0.216], [0.17 + s * 0.045, 0.1, 0.222], [0.185 + s * 0.045, 0.108, 0.216]], 0.005, C.ink, { seg: 4, rad: 3 }); }
  b.puff(0.022, 0.016, 0.016, C.pink, 0.17, 0.085, 0.222, { p: 2.2, seg: 1 }); for (const x of [-0.12, -0.03, 0.06]) b.add(F.puff(0.045, 0.23, 0.34, 2.4, 3), dark, x, 0.112, -0.003, { f: 'soft' }); b.tube([[-0.2, 0.08, 0.02], [-0.24, 0.05, 0.16], [-0.08, 0.04, 0.23], [0.06, 0.04, 0.21]], 0.03, dark, { seg: 10, rad: 6, f: 'soft' });
}
const spool: PropSpec = { variants: 3, base: 0.64, make(b, v) {
  const c = [CORDS[0], CORDS[1], CORDS[3]][v]!, d = ['#127f96', '#a82662', '#b8601a'][v]!;
  // Витки соскакивают первыми, потом отваливается передняя щека.
  for (const s of [-1, 1]) b.as(s > 0 ? 'part' : 'frame', () => { b.cyl(0.74, 0.74, 0.07, C.wood, 0, 0.74, s * 0.38, { r: X90, seg: 22, c: 0.012 }); b.cyl(0.22, 0.22, 0.075, C.cardDark, 0, 0.74, s * 0.382, { r: X90, seg: 14 }); b.cyl(0.07, 0.07, 0.08, C.ink, 0, 0.74, s * 0.384, { r: X90, seg: 10 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.cyl(0.022, 0.022, 0.02, C.steel, Math.cos(a) * 0.5, 0.74 + Math.sin(a) * 0.5, s * 0.42, { r: X90, seg: 6, f: 'metal' }); } if (s > 0) tag(b, 'spool', 0.34, -0.3, 0.98, 0.418, [0, 0, 0.1]); }, { at: 3 });
  b.as('frame', () => b.cyl(0.56, 0.56, 0.7, d, 0, 0.74, 0, { r: X90, seg: 22, c: 0 })); for (let i = 0; i < 7; i++) b.as('loose', () => b.add(ring(0.58, 0.055, 18, 4), i % 2 ? c : d, 0, 0.74, -0.31 + i * 0.103), { at: i % 3 === 1 ? 1 : i % 3 === 0 ? 2 : 3 });
  b.as('loose', () => cord(b, [[0.5, 1.0, 0.1], [0.72, 0.7, 0.22], [0.78, 0.2, 0.32], [0.66, 0.045, 0.52], [0.3, 0.045, 0.58]], c, 0.042, C.white)); b.as('frame', () => { for (const s of [-1, 1]) b.box(0.12, 0.09, 0.9, C.cardDark, s * 0.5, 0.045, 0, { c: 0.02, r: [0, 0, s * 0.2] }); });
}, live(group, v) {
  if (v === 2) return () => undefined;
  const cat = piece(group, `cab-cat${v}`, 1, (b) => sleepingCat(b, v ? '#8d93b8' : '#f0a04a', v ? '#5d6390' : '#c46f22'), 0.95); cat.position.set(0, 1.47, 0); cat.rotation.y = 0.5;
  return (_dt, t) => { const k = 1 + Math.sin(t * 1.5) * 0.035; cat.scale.set(1 + (1 - k) * 0.5, k, 1); };
} };

/** Коробки «вдруг пригодится». */
const boxes: PropSpec = { variants: 3, base: 0.66, make(b, v) {
  const names = [['boxWires', 'boxNokia', 'boxWhat'], ['boxAdapt', 'boxWhat', 'boxWires'], ['boxNokia', 'boxAdapt', 'boxWires']][v]!, q = v % 2 ? -1 : 1;
  const carton = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number, name: string, open = false) => b.as(y > 0 || w < 0.6 ? 'part' : 'frame', () => b.in(x, y, z, [0, ry, 0], () => { b.box(w, h, d, C.card, 0, h / 2, 0, { c: 0.01 }); tag(b, name, w * 0.8, 0, h * 0.46, d / 2 + 0.004); raw(b, w * 1.004, 0.004, 0.06, '#e8c48e', 0, h, 0); if (open) { for (const s of [-1, 1]) b.box(w * 0.46, 0.012, d, C.cardDark, s * w * 0.7, h + 0.04, 0, { r: [0, 0, s * 0.5], c: 0.003 }); raw(b, w * 0.9, 0.012, d * 0.9, '#5a3a1c', 0, h + 0.002, 0); } }), { at: y > 0 ? 2 : 3 });
  carton(0.72, 0.56, 0.62, -0.24 * q, 0, -0.06, 0.06, names[0]!); carton(0.5, 0.46, 0.48, 0.36 * q, 0, 0.06, -0.16, names[1]!, true); carton(0.52, 0.42, 0.46, -0.22 * q, 0.56, -0.05, -0.14, names[2]!, true);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, x = 0.36 * q, z = 0.06; b.as('loose', () => b.tube([[x + Math.cos(a) * 0.1, 0.42, z + Math.sin(a) * 0.1], [x + Math.cos(a) * 0.16, 0.6 + (i % 3) * 0.05, z + Math.sin(a) * 0.14], [x + Math.cos(a) * 0.27, 0.46, z + Math.sin(a) * 0.27], [x + Math.cos(a) * 0.3, 0.2, z + Math.sin(a) * 0.3]], 0.014, CORDS[i]!, { seg: 9, rad: 5 }), { at: i % 2 ? 1 : 2 }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, x = -0.22 * q, z = -0.05; b.as('loose', () => b.tube([[x + Math.cos(a) * 0.08, 0.95, z + Math.sin(a) * 0.08], [x + Math.cos(a) * 0.17, 1.12, z + Math.sin(a) * 0.15], [x + Math.cos(a) * 0.3, 0.95, z + Math.sin(a) * 0.27], [x + Math.cos(a) * 0.31, 0.72, z + Math.sin(a) * 0.29]], 0.014, CORDS[(i + 3) % 6]!, { seg: 9, rad: 5 }), { at: i % 2 ? 2 : 1 }); }
  for (let i = 0; i < 3; i++) b.box(0.05, 0.1, 0.03, C.ink, -0.22 * q + (i - 1) * 0.1, 1.0, -0.05, { r: [0.3, i, 0.2], c: 0.008 });
} };

/** Алтарь вайфая: пять роутеров, свечи и подношения. */
const totem: PropSpec = { variants: 1, base: 0.74, shared: true, make(b) {
  b.as('frame', () => { b.cyl(0.6, 0.64, 0.12, C.deep, 0, 0.06, 0, { seg: 18 }); b.cyl(0.46, 0.5, 0.14, C.frame, 0, 0.19, 0, { seg: 18 }); b.cyl(0.05, 0.07, 1.7, C.steel, 0, 1.05, 0, { seg: 9, f: 'metal' }); }, { whole: true }); b.as('part', () => b.lamp(F.form('totem-ring', () => ring(0.5, 0.014, 26, 5).clone().rotateX(Math.PI / 2)), C.lime, 3, 0, 0.135, 0));
  for (let i = 0; i < 5; i++) { const y = 0.5 + i * 0.34, w = 0.62 - i * 0.07, c = [C.ink, C.white, C.frame, C.white, C.ink][i]!; b.as('part', () => b.in(0, y, 0, [0, i * 0.7, i % 2 ? 0.06 : -0.06], () => { b.box(w, 0.07, w * 0.66, c, 0, 0, 0, { c: 0.025, f: 'gloss' }); for (let k = 0; k < 6; k++) led(b, k % 3 === 1 ? C.amber : C.lime, -w * 0.34 + k * w * 0.13, 0, w * 0.33 + 0.004, 0.02, 4); for (const s of [-1, 1]) for (const z of [-0.2, 0.05]) { b.cyl(0.012, 0.014, 0.3, C.ink, s * w * 0.46, 0.16, z * w, { r: [0, 0, -s * 0.22], seg: 6 }); b.puff(0.03, 0.03, 0.03, C.ink, s * w * 0.43, 0.02, z * w, { p: 2.2, seg: 1 }); } }), { at: ([3, 3, 2, 2, 1] as const)[i]! }); }
  tag(b, 'altar', 0.5, 0, 0.28, 0.52, [-0.24, 0, 0]);
  for (const [x, z, h] of [[-0.38, 0.4, 0.13], [-0.5, 0.18, 0.08], [0.4, 0.38, 0.1], [0.52, 0.12, 0.15], [0.3, 0.5, 0.05], [-0.26, 0.5, 0.06]] as const) b.as('loose', () => candle(b, x, 0.12, z, h));
  // Подношения: дошик, мышь, флешка с молитвой.
  b.as('loose', () => { b.cyl(0.09, 0.065, 0.09, C.red, 0.02, 0.165, 0.5, { seg: 12 }); b.cyl(0.082, 0.082, 0.01, '#ffd87a', 0.02, 0.213, 0.5, { seg: 12, c: 0 }); for (const s of [-1, 1]) b.cyl(0.005, 0.005, 0.2, C.wood, 0.05 + s * 0.012, 0.26, 0.48, { r: [0.5, 0, 0.3], seg: 5, c: 0 }); }); b.as('loose', () => b.puff(0.07, 0.045, 0.11, C.beige, 0.2, 0.145, 0.46, { p: 2.6, seg: 2 }));
}, live(group) {
  // Знак вайфая загорается дугами снизу вверх — и гаснет, не дождавшись интернета.
  const arcs = [0, 1, 2, 3].map((i) => { const p = piece(group, `cab-wifi${i}`, 1, (b) => { if (!i) b.lamp(F.puff(0.07, 0.07, 0.04, 2.2, 2), C.lime, 5, 0, 0, 0); else { const n = 9, R = 0.1 + i * 0.1; b.lamp(F.tube(Array.from({ length: n }, (_, k) => { const a = 0.785 + (k / (n - 1)) * 1.571; return [Math.cos(a) * R, Math.sin(a) * R, 0] as const; }), 0.024, 14, 5), C.lime, 5); } }, 1); p.position.set(0, 1.98, 0); return p; });
  return (dt, t) => { tickShared(dt, t); const k = (t * 0.8) % 1; arcs.forEach((a, i) => { a.visible = k > i * 0.2 && !(k > 0.92); a.rotation.y = Math.sin(t * 0.6) * 0.7; }); };
} };

/** Кроссовая панель на стене. Порядок обещали в 2016-м. */
const patch: PropSpec = { variants: 3, base: 1, shared: true, make(b, v) {
  const r = seeded(31 + v * 7); b.box(1.9, 1.3, 0.1, C.frame, 0, 0.65, 0.05, { c: 0.02 }); b.box(1.76, 1.16, 0.02, C.ink, 0, 0.65, 0.105, { c: 0.008 });
  for (let y = 0; y < 5; y++) b.as('part', () => { b.box(1.68, 0.13, 0.03, C.deep, 0, 0.2 + y * 0.225, 0.118, { c: 0.006 }); for (let x = 0; x < 16; x++) { raw(b, 0.052, 0.05, 0.006, '#04061a', -0.77 + x * 0.102, 0.19 + y * 0.225, 0.134); if (r() > 0.3) led(b, r() > 0.25 ? C.lime : C.amber, -0.77 + x * 0.102, 0.235 + y * 0.225, 0.134, 0.016, 4); } }, { at: y % 2 ? 2 : 3 });
  for (let i = 0; i < 20; i++) { const x0 = -0.77 + Math.floor(r() * 16) * 0.102, y0 = 0.19 + Math.floor(r() * 5) * 0.225, x1 = Math.max(-0.86, Math.min(0.86, x0 + (r() - 0.5) * 1.5)), y1 = 0.19 + Math.floor(r() * 5) * 0.225, low = Math.max(0.05, Math.min(y0, y1) - 0.1 - r() * 0.3), z = 0.17 + r() * 0.1, c = CORDS[i % 6]!; b.as('loose', () => { raw(b, 0.04, 0.045, 0.05, C.white, x0, y0, 0.155); b.tube([[x0, y0, 0.17], [x0 + (r() - 0.5) * 0.1, (y0 + low) / 2, z + 0.03], [(x0 + x1) / 2, low, z], [x1, (y1 + low) / 2, z + 0.02], [x1, y1, 0.17]], 0.014, c, { seg: 9, rad: 4 }); }, { at: i % 3 ? 1 : 2 }); }
  tag(b, (['noteTouch', 'noteRoot', 'noteBack'] as const)[v]!, 0.2, 0.6, 0.98, 0.15, [0, 0, -0.1]); if (v === 2) b.as('loose', () => { b.box(0.5, 0.4, 0.06, C.ink, -0.5, 0.72, 0.3, { c: 0.02 }); b.pic(0.44, 0.33, screenArt('bugs'), -0.5, 0.72, 0.332); });
} };

/** Камера директора: водит носом и моргает красным. */
const camera: PropSpec = { variants: 1, base: 1, make(b) {
  b.box(0.22, 0.3, 0.05, C.frame, 0, 0.3, 0.025, { c: 0.02 }); b.tube([[0, 0.32, 0.04], [0, 0.36, 0.2], [0, 0.32, 0.3]], 0.03, C.steel, { seg: 6, rad: 6, f: 'metal' }); tag(b, 'smile', 0.42, 0, 0.055, 0.02);
}, live(group, _v, seed) {
  const p = piece(group, 'cab-camera', 0.6, (b) => { b.box(0.17, 0.15, 0.36, C.white, 0, 0, 0.08, { c: 0.03 }); b.box(0.2, 0.02, 0.44, C.frame, 0, 0.09, 0.1, { c: 0.008 }); b.cyl(0.06, 0.06, 0.06, C.ink, 0, 0, 0.28, { r: X90, seg: 12 }); b.lamp(F.puff(0.05, 0.05, 0.03, 2.2, 2), C.alarm, 6, 0, 0, 0.312); b.cyl(0.04, 0.04, 0.08, C.steel, 0, -0.09, 0, { seg: 8, f: 'metal' }); }, 1); p.position.set(0, 0.36, 0.32);
  return (_dt, t) => { p.rotation.set(0.3 + Math.sin(t * 0.43 + seed) * 0.12, Math.sin(t * 0.6 + seed * 2) * 0.85, 0); };
} };

/** Плакаты по технике безопасности мысли. */
const poster: PropSpec = { variants: 6, base: 1, make(b, v) { b.as('frame', () => { b.box(1.04, 1.42, 0.02, C.ink, 0, 0.71, 0.012, { c: 0.006 }); b.pic(1, 1.38, tagArt(`p${v}`), 0, 0.71, 0.0235); }); for (const s of [-1, 1]) for (const y of [0.05, 1.37]) b.cyl(0.018, 0.018, 0.012, C.gold, s * 0.47, y, 0.026, { r: X90, seg: 7, c: 0, f: 'metal' }); } };

/** Оборванный кабель толщиной с ногу: свисает со стены и сыплет искрами. */
const stump: PropSpec = { variants: 2, base: 1, make(b, v) {
  // Кабель стальной, его не перебить: рвутся хомуты и жилы.
  const c = v ? '#7a1f5c' : '#1f5a7a'; b.as('frame', () => { b.box(0.62, 0.62, 0.12, C.frame, 0, 1.3, 0.06, { c: 0.05 }); b.cyl(0.22, 0.24, 0.1, C.ink, 0, 1.3, 0.14, { r: X90, seg: 14 }); b.tube([[0, 1.3, 0.12], [0.02, 1.28, 0.36], [0.05, 1.02, 0.46], [0.02, 0.6, 0.42]], 0.13, c, { seg: 12, rad: 9 }); }, { whole: true });
  for (const [y, z] of [[1.15, 0.44], [0.78, 0.45]] as const) b.as('part', () => b.cyl(0.15, 0.15, 0.06, C.amber, 0.04, y, z, { seg: 12 }), { at: y > 1 ? 3 : 2 });
  for (let i = 0; i < 10; i++) { const a = i * 0.63, k = 0.05 + (i % 3) * 0.03; b.as('loose', () => b.tube([[0.02 + Math.cos(a) * 0.05, 0.62, 0.42 + Math.sin(a) * 0.05], [0.02 + Math.cos(a) * k * 1.5, 0.5, 0.42 + Math.sin(a) * k * 1.5], [0.02 + Math.cos(a) * k * 2.4, 0.38 + (i % 4) * 0.03, 0.42 + Math.sin(a) * k * 2.4]], 0.013, i % 2 ? '#ff9a4a' : CORDS[i % 6]!, { seg: 5, rad: 4, f: i % 2 ? 'metal' : 'plastic' }), { at: i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3 }); }
}, live(group, _v, seed) { const s = sparks(0.7); s.position.set(0.02, 0.42, 0.42); group.add(s); return (dt, t) => { tickShared(dt, t); s.visible = Math.sin(t * 2.3 + seed * 1.7) > 0.4; }; } };

export const WIRES: Record<string, PropSpec> = { elka, spool, boxes, totem, patch, camera, poster, stump };
