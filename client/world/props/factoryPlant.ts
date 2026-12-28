/** Инженерия завода: бак, трубы, вентиляция, генератор, пульт, щиты, турникет, лампа, крюк. */
import * as THREE from 'three';
import type { Builder } from './build';
import { displayArt, flow, screen, tag, tagArt } from './factoryArt';
import { smoke } from './factoryFx';
import { C, bar, piece, raw, rig, rod, rodForm, type Bone } from './factoryKit';
import * as F from './forms';
import { dot, tickShared } from './paint';
import type { PropSpec } from './spec';

const BACK = [0, Math.PI, 0] as const, X90 = [0, 0, Math.PI / 2] as const, Z90 = [Math.PI / 2, 0, 0] as const;

/** Штурвал задвижки лицом в +Z. */
export function valve(b: Builder, x: number, y: number, z: number, r: number, color: string) { b.in(x, y, z, Z90, () => { b.add(F.form(`valve${r}`, () => new THREE.TorusGeometry(r, r * 0.17, 5, 11).rotateX(Math.PI / 2)), color, 0, 0, 0, { f: 'gloss' }); for (const a of [0, 1.047, 2.094]) raw(b, r * 2, r * 0.2, r * 0.22, color, 0, 0, 0, { r: [0, a, 0] }); rod(b, r * 0.26, r * 0.26, 0.06, C.chrome, 0, -0.015, 0, { seg: 8, f: 'metal' }); }); }
/** Манометр лицом в +Z. */
export function gauge(b: Builder, x: number, y: number, z: number, r: number, mad = false) { rod(b, r * 1.16, r * 1.16, 0.05, C.ink, x, y, z, { r: Z90, seg: 14 }); b.art(F.form(`dial${r}`, () => new THREE.CircleGeometry(r, 16)), tagArt(mad ? 'dial' : 'dialB'), x, y, z + 0.0265); }

const tank: PropSpec = { variants: 3, base: 0.62, shared: true, make(b, v) {
  const [paint, dim, hot, name] = ([[C.teal, '#0a8f6a', '#b8ffd8', 'tankMind'], [C.orange, '#8a4310', '#ffd79a', 'tankCoffee'], [C.blue, '#1c4fd0', '#c4e6ff', 'tankTears']] as const)[v]!;
  for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.cos(a) * 0.8, z = Math.sin(a) * 0.8; b.box(0.17, 0.62, 0.17, C.frame, x, 0.31, z, { c: 0.03 }); raw(b, 0.3, 0.05, 0.3, C.ink, x, 0.025, z); }
  b.add(F.turn([[0, 0.42], [0.5, 0.45], [0.86, 0.58], [0.98, 0.78], [0.98, 2.42], [0.88, 2.72], [0.55, 2.93], [0, 3.0]], 22), C.white, 0, 0, 0); for (const y of [0.86, 2.36]) rod(b, 1.005, 1.005, 0.13, paint, 0, y, 0, { seg: 22 });
  b.cyl(0.3, 0.34, 0.14, paint, 0, 3.02, 0, { seg: 14 }); rod(b, 0.13, 0.13, 0.28, C.steel, 0, 3.2, 0, { seg: 10, f: 'metal' }); rod(b, 0.19, 0.19, 0.05, C.ink, 0, 3.35, 0, { seg: 12 });
  // Смотровое окно: внутри бежит светящаяся муть с пузырями.
  const art = flow(`tank${v}`, dim, hot, 0.16, (g) => { for (let i = 0; i < 16; i++) dot(g, 8 + ((i * 23) % 48), (i * 61) % 256, 3 + (i % 3) * 2, 'rgba(255,255,255,.75)'); }), pane = F.form('tankPane', () => new THREE.CylinderGeometry(0.992, 0.992, 1.16, 5, 1, true, -0.22, 0.44));
  for (const t of [0, Math.PI]) b.in(0, 1.62, 0, [0, t, 0], () => {
    b.as('door', () => { b.art(pane, art); for (const s of [-1, 1]) { raw(b, 0.07, 1.3, 0.07, C.ink, s * 0.24, 0, 0.966, { r: [0, s * 0.22, 0] }); raw(b, 0.52, 0.07, 0.06, C.ink, 0, s * 0.615, 0.985); } }, { inside: 'empty' }); b.in(0, 0, 0, [0, 0.72, 0], () => b.as('part', () => tag(b, name, 0.74, 0, 0.16, 1.022)));
    b.in(0, 0, 0, [0, -0.62, 0], () => { b.as('loose', () => gauge(b, 0, 0.3, 1.01, 0.14, t > 0)); b.as('loose', () => valve(b, 0, -0.2, 1.05, 0.13, C.red)); });
  });
  // Лестница и сливная труба
  b.as('part', () => b.in(0, 0, 0, [0, Math.PI / 2, 0], () => { for (const s of [-1, 1]) raw(b, 0.04, 2.5, 0.04, C.yellow, s * 0.19, 1.5, 1.04); for (let i = 0; i < 8; i++) raw(b, 0.36, 0.035, 0.035, C.yellow, 0, 0.42 + i * 0.31, 1.04); }));
  b.tube([[-0.9, 1.0, 0], [-1.0, 0.95, 0], [-1.01, 0.6, 0], [-1.01, 0.07, 0]], 0.075, C.steel, { seg: 8, rad: 7, f: 'metal' }); b.cyl(0.085, 0.085, 0.06, C.ink, -1.01, 0.4, 0, { seg: 8 });
} };

const pipeRun: PropSpec = { variants: 3, base: 0.68, make(b, v) {
  const [a, c, d] = ([[C.teal, C.orange, C.steel], [C.yellow, C.blue, C.steel], [C.red, C.teal, C.violet]] as const)[v]!, tube = (r: number, col: string, y: number, z: number, seg: number, w = 3, x = 0) => rod(b, r, r, w, col, x, y, z, { r: X90, seg, f: 'gloss' });
  // Опоры и нижние трубы остаются; верхняя отваливается двумя кусками.
  b.as('frame', () => { for (const x of [-1.1, 1.1]) { raw(b, 0.12, 0.1, 0.74, C.ink, x, 0.05, 0); for (const s of [-1, 1]) raw(b, 0.09, 0.62, 0.06, C.frame, x, 0.35, s * 0.36); raw(b, 0.1, 0.06, 0.72, C.frame, x, 0.46, 0); } tube(0.17, a, 0.27, 0.18, 12); tube(0.14, c, 0.25, -0.19, 12); });
  b.as('loose', () => tube(0.055, C.ink, 0.56, -0.25, 7));
  // Фланцы ровно на стыках секций, чтобы линия читалась цельной.
  const ring = (x: number) => b.cyl(0.165, 0.165, 0.07, C.steel, x, 0.625, 0.05, { r: X90, seg: 12, f: 'metal', c: 0.012 });
  b.as('part', () => { tube(0.13, d, 0.625, 0.05, 11, 1.85, -0.575); ring(-1.46); bar(b, 0.5, 0.02, 0.02, C.aqua, 1.3, -0.3, 0.755, 0.05); }, { at: 3 }); b.as('part', () => { tube(0.13, d, 0.625, 0.05, 11, 1.15, 0.925); ring(0.35); ring(1.46); });
  for (const x of [-1.46, 0.35, 1.46]) b.cyl(0.215, 0.215, 0.07, C.steel, x, 0.27, 0.18, { r: X90, seg: 12, f: 'metal', c: 0.012 });
  b.as('loose', () => valve(b, -0.4, 0.27, 0.362, 0.1, C.red)); b.as('loose', () => gauge(b, 0.75, 0.63, 0.2, 0.09, true));
} };

/** Крыльчатка лицом в +Z. */
export function blades(b: Builder, r: number, n: number, color: string, hub: string) { for (let i = 0; i < n; i++) b.in(0, 0, 0, [0, 0, (i / n) * Math.PI * 2], () => { b.box(r * 0.46, r * 0.74, 0.03, color, r * 0.07, r * 0.58, 0, { r: [0, 0.5, 0.1], c: 0.012 }); }); b.puff(r * 0.5, r * 0.5, 0.13, hub, 0, 0, 0.02, { p: 2.4, seg: 2, f: 'gloss' }); }

const ventUnit: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const paint = [C.white, C.frame][v]!, trim = [C.teal, C.orange][v]!;
  b.box(1.8, 1.22, 1.08, paint, 0, 0.75, -0.04, { c: 0.05 }); raw(b, 1.7, 0.14, 1.0, C.ink, 0, 0.07, -0.04); b.as('part', () => b.box(1.8, 0.07, 1.14, trim, 0, 1.365, -0.02, { c: 0.02 }));
  b.as('door', () => { b.add(F.turn([[0.5, 0], [0.55, 0], [0.55, 0.09], [0.47, 0.09], [0.47, 0.0]], 20), trim, -0.28, 0.75, 0.495, { r: Z90 }); rod(b, 0.47, 0.47, 0.012, C.ink, -0.28, 0.75, 0.502, { r: Z90, seg: 20 }); for (const a of [0.4, 1.45, 2.5]) raw(b, 0.98, 0.025, 0.015, C.steel, -0.28, 0.75, 0.588, { r: [0, 0, a] }); });
  tag(b, v ? 'ventB' : 'vent', 0.42, 0.62, 0.98, 0.5015); b.pic(0.44, 0.22, tagArt('louver'), 0.62, 0.62, 0.5015); bar(b, 0.05, 0.05, 0.012, C.lime, 1.8, 0.46, 0.36, 0.503); bar(b, 0.05, 0.05, 0.012, C.alarm, 1.8, 0.56, 0.36, 0.503);
  b.pic(1.5, 0.6, tagArt('louver'), 0, 0.78, -0.5815, { r: BACK }); for (const s of [-1, 1]) { b.pic(0.8, 0.5, tagArt('louver'), s * 0.9015, 0.8, -0.04, { r: [0, s * Math.PI / 2, 0] }); b.cyl(0.06, 0.06, 0.3, C.steel, s * 0.6, 0.25, -0.53, { seg: 8, f: 'metal' }); }
}, live(group, v, seed) {
  const fan = piece(group, 'ventFan', 1.4, (b) => blades(b, 0.44, 5, C.orange, C.yellow), 0.9); fan.position.set(-0.28, 0.75, 0.512);
  return (_dt, t) => { fan.rotation.z = -(t + seed) * (v ? 5 : 8); };
} };

const generator: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const d = ['#d99a10', C.petrol][v]!;
  b.box(2.4, 0.14, 1.16, C.ink, 0, 0.09, 0, { c: 0.02 }); for (const s of [-1, 1]) for (const x of [-0.85, 0.85]) raw(b, 0.3, 0.05, 0.12, C.rubber, x, 0.025, s * 0.48);
  b.box(0.72, 1.12, 1.04, d, -0.8, 0.72, 0, { c: 0.05 }); b.in(-0.8, 0.98, 0.535, [-0.14, 0, 0], () => { b.box(0.6, 0.42, 0.06, C.ink, 0, 0, 0, { c: 0.015 }); b.pic(0.4, 0.168, displayArt('gen'), 0, 0.08, 0.0315); for (let i = 0; i < 4; i++) b.cyl(0.03, 0.03, 0.02, [C.lime, C.yellow, C.red, C.white][i]!, -0.17 + i * 0.11, -0.12, 0.035, { r: Z90, seg: 8 }); });
  b.pic(0.6, 0.3, tagArt('louver'), -0.8, 0.45, 0.5215); b.pic(0.6, 0.6, tagArt('louver'), -0.8, 0.75, -0.5215, { r: BACK }); tag(b, 'volt', 0.4, -1.1615, 0.8, 0, [0, -Math.PI / 2, 0]);
  raw(b, 1.5, 0.3, 0.9, C.deep, 0.4, 0.3, 0); b.pic(1.5, 0.1, tagArt('hazard'), 0.4, 0.3, 0.4515); b.pic(1.5, 0.1, tagArt('hazard'), 0.4, 0.3, -0.4515, { r: BACK }); b.tube([[-0.42, 0.45, 0.4], [-0.2, 0.3, 0.52], [0.3, 0.26, 0.5], [0.9, 0.3, 0.46]], 0.03, C.orange, { seg: 9, rad: 5 });
}, live(group, v, seed) {
  // Кожух двигателя трясётся, труба покашливает.
  const c = [C.yellow, C.teal][v]!, hood = piece(group, `generator${v}`, 1.6, (b) => {
    b.box(1.5, 0.72, 0.98, c, 0.4, 0.84, 0, { c: 0.09 }); b.box(1.2, 0.1, 0.6, C.ink, 0.35, 1.22, 0, { c: 0.03 }); for (const s of [-1, 1]) { tag(b, 'gen', 0.95, 0.4, 0.95, s * 0.4915, s > 0 ? undefined : BACK); for (let i = 0; i < 6; i++) raw(b, 0.14, 0.05, 0.02, C.ink, -0.02 + i * 0.17, 0.62, s * 0.4915); } gauge(b, 0.98, 0.7, 0.475, 0.08, true);
    b.cyl(0.06, 0.06, 0.2, C.steel, 0.85, 1.32, -0.2, { seg: 9, f: 'metal' }); b.box(0.36, 0.13, 0.15, C.steel, 0.75, 1.42, -0.2, { c: 0.04, f: 'metal' }); b.cyl(0.045, 0.045, 0.1, C.ink, 0.64, 1.52, -0.2, { seg: 8, c: 0.006 }); });
  const fume = smoke(0.75); fume.position.set(0.64, 1.42, -0.2); group.add(fume);
  return (dt, t) => { tickShared(dt, t); const a = t + seed, k = Math.sin(a * 0.8) > 0.7 ? 1.6 : 1; hood.position.set(Math.sin(a * 47) * 0.0035 * k, Math.abs(Math.sin(a * 39)) * 0.006 * k, Math.sin(a * 53) * 0.0035 * k); hood.rotation.z = Math.sin(a * 31) * 0.002 * k; };
} };

const controlDesk: PropSpec = { variants: 2, base: 0.62, shared: true, make(b, v) {
  const [paint, trim] = ([[C.frame, C.aqua], [C.petrol, C.amber]] as const)[v]!;
  b.add(F.sideProfile([[-0.5, 0], [0.36, 0], [0.36, 0.62], [0.5, 0.74], [0.5, 0.8], [0.02, 0.98], [-0.12, 1.15], [-0.5, 1.15]], 2.3, 0.02), paint, 0, 0, 0); for (const s of [-1, 1]) b.as('part', () => b.add(F.sideProfile([[-0.5, 0], [0.4, 0], [0.4, 0.62], [0.5, 0.72], [0.5, 0.83], [0.04, 1.02], [-0.1, 1.15], [-0.5, 1.15]], 0.06, 0.012), C.deep, s * 1.17, 0, 0), { at: s > 0 ? 2 : 3 });
  raw(b, 2.2, 0.09, 0.02, C.ink, 0, 0.05, 0.362); bar(b, 2.2, 0.025, 0.012, trim, 1.6, 0, 0.6, 0.372); tag(b, 'desk', 1.5, 0, 0.34, 0.3625); tag(b, 'desk', 1.7, 0, 0.8, -0.5015, BACK); b.pic(2.1, 0.3, tagArt('louver'), 0, 0.35, -0.5015, { r: BACK });
  // Панель в своей плоскости: X вправо, Y вдоль наклона, Z наружу.
  b.in(0, 0.89, 0.26, [-Math.PI / 2 + 0.36, 0, 0], () => {
    b.box(2.14, 0.44, 0.02, C.ink, 0, 0, 0.004, { c: 0.008 }); (['deskGraph', 'deskOk', 'deskMap'] as const).forEach((n, i) => screen(b, n, 0.46, -0.77 + i * 0.52, 0.03, 0.0155)); const cols = [C.lime, C.yellow, C.red, C.teal, C.orange, C.violet, C.white];
    for (let i = 0; i < 12; i++) b.as('loose', () => raw(b, 0.055, 0.04, 0.022, cols[(i * 3 + v) % 7]!, -0.96 + i * 0.125, -0.17, 0.022)); b.cyl(0.13, 0.14, 0.025, C.yellow, 0.82, 0.06, 0.022, { r: Z90, seg: 14, c: 0.006 }); b.as('loose', () => b.puff(0.2, 0.2, 0.1, C.red, 0.82, 0.06, 0.045, { p: 2.3, seg: 3, f: 'gloss' })); tag(b, 'redButton', 0.4, 0.82, -0.14, 0.0155);
  });
  // Кружка последнего инженера: никто не решился помыть.
  b.as('loose', () => b.cyl(0.046, 0.04, 0.0999, C.orange, -0.95, 1.0999, -0.33, { seg: 9 }));
} };

const powerCabinet: PropSpec = { variants: 3, base: 0.62, shared: true, make(b, v) {
  const paint = [C.steel, C.orange, C.shade][v]!, name = (['volt', 'voltB', 'voltC'] as const)[v]!;
  b.box(1, 1.96, 0.44, paint, 0, 1.08, -0.03, { c: 0.03 }); b.box(0.98, 0.12, 0.42, C.ink, 0, 0.06, -0.03, { c: 0.01 }); b.box(1, 0.06, 0.48, C.deep, 0, 2.07, -0.01, { c: 0.015 });
  for (const s of [-1, 1]) b.as('door', () => {
    b.box(0.46, 1.78, 0.03, v === 1 ? '#ff9a58' : C.white, s * 0.24, 1.08, 0.2, { c: 0.012 }); for (const y of [0.45, 1.7]) raw(b, 0.03, 0.12, 0.05, C.ink, s * 0.475, y, 0.205); b.pic(0.34, 0.17, tagArt('louver'), s * 0.24, 0.42, 0.2165);
    if (s < 0) { tag(b, name, 0.36, -0.24, 1.05, 0.2165); b.pic(0.4, 0.169, displayArt('meters'), -0.24, 1.72, 0.2165); return; }
    b.box(0.03, 0.26, 0.04, C.chrome, 0.05, 1.12, 0.225, { c: 0.01, f: 'metal' }); b.pic(0.4, 0.1385, displayArt('power'), 0.24, 1.74, 0.2165); for (let i = 0; i < 3; i++) b.lamp(rodForm(0.022, 0.022, 0.012, 8), [C.lime, C.amber, C.alarm][i]!, 2, 0.14 + i * 0.1, 1.56, 0.218, { r: Z90 }); tag(b, 'bugs', 0.14, 0.3, 0.75, 0.2165, [0, 0, -0.15]);
    b.as('loose', () => { raw(b, 0.16, 0.24, 0.03, C.ink, 0.28, 1.08, 0.22); b.box(0.045, 0.17, 0.02, C.red, 0.28, 1.05, 0.236, { c: 0.006, r: [-0.05, 0, 0] }); });
  });
  tag(b, 'volt', 0.44, 0, 1.45, -0.2515, BACK); b.pic(0.8, 0.4, tagArt('louver'), 0, 0.6, -0.2515, { r: BACK }); for (const s of [-1, 1]) b.pic(0.3, 0.5, tagArt('louver'), s * 0.5015, 0.6, -0.03, { r: [0, s * Math.PI / 2, 0] });
} };

const turnstile: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const paint = [C.white, C.teal][v]!;
  for (const s of [-1, 1]) { b.box(0.36, 0.9, 0.86, paint, s * 0.67, 0.47, 0, { c: 0.06 }); b.box(0.36, 0.07, 0.9, C.ink, s * 0.67, 0.965, 0, { c: 0.02 }); b.box(0.34, 0.08, 0.84, C.ink, s * 0.67, 0.04, 0, { c: 0.01 }); for (const z of [-1, 1]) { const r = z > 0 ? undefined : BACK; b.pic(0.28, 0.21, displayArt('turnstile'), s * 0.67, 0.72, z * 0.4315, r ? { r } : {}); b.pic(0.3, 0.05, tagArt('hazard'), s * 0.67, 0.18, z * 0.4315, r ? { r } : {}); bar(b, 0.3, 0.02, 0.012, s > 0 ? C.alarm : C.aqua, 1.8, s * 0.67, 0.5, z * 0.432); } tag(b, 'turnstile', 0.66, s * 0.8515, 0.6, 0, [0, s * Math.PI / 2, 0]); b.box(0.2, 0.05, 0.24, C.teal, s * 0.67, 1.01, 0.22, { c: 0.012 }); bar(b, 0.14, 0.006, 0.16, C.lime, 1.3, s * 0.67, 1.037, 0.22); }
  for (const s of [-1, 1]) b.cyl(0.1, 0.13, 0.12, C.steel, s * 0.45, 0.82, 0, { r: [0, 0, s * 1.2], seg: 12, f: 'metal' });
}, live(group, _v, seed) {
  // Две треноги друг напротив друга. Ось наклонена ровно так, что верхняя штанга лежит горизонтально, а выше неё ничего не поднимается.
  const LEAN = Math.acos(1 / Math.sqrt(3)), LEN = 0.44, hub: Bone['make'] = (b) => { b.puff(0.15, 0.15, 0.15, C.orange, 0, 0, 0, { p: 2.4, seg: 2, f: 'gloss' }); for (let i = 0; i < 3; i++) b.in(0, 0, 0, [(i / 3) * Math.PI * 2, 0, 0], () => { const x = Math.cos(LEAN), y = -Math.sin(LEAN), r = [0, 0, Math.PI / 2 - LEAN] as const; rod(b, 0.025, 0.025, LEN, C.chrome, x * LEN * 0.5, y * LEN * 0.5, 0, { r, seg: 8, f: 'metal' }); b.cyl(0.03, 0.03, 0.1, C.red, x * (LEN - 0.03), y * (LEN - 0.03), 0, { r, seg: 8 }); }); };
  const [left, a, right, c] = rig(group, 'turnstile', 1.05, () => [{ at: [-0.4, 0.86, 0] }, { at: [-0.4, 0.86, 0], up: 0, make: hub }, { at: [0.4, 0.86, 0] }, { at: [0.4, 0.86, 0], up: 2, make: hub }], 0.85) as [THREE.Bone, THREE.Bone, THREE.Bone, THREE.Bone];
  left.rotation.set(0, 0, -LEAN); right.rotation.set(0, Math.PI, -LEAN);
  return (dt, t) => { tickShared(dt, t); const p = (t + seed) / 3.4, n = Math.floor(p), k = Math.min(1, (p - n) * 4.5), e = (n % 3) + k * k * (3 - 2 * k) + Math.sin(k * Math.PI * 3) * 0.05 * (1 - k); a.rotation.x = e * ((Math.PI * 2) / 3); c.rotation.x = -a.rotation.x; };
} };

const highbayLamp: PropSpec = { variants: 3, base: 1, make(b, v) {
  const paint = [C.frame, C.orange, C.frame][v]!, c = [C.ice, '#ffc27a', '#39406a'][v]!;
  b.add(F.turn([[0.335, 0.03], [0.35, 0.03], [0.34, 0.08], [0.24, 0.24], [0.13, 0.31], [0.11, 0.36], [0, 0.36]], 14), paint, 0, 0, 0); b.add(F.turn([[0.12, 0.29], [0.235, 0.225], [0.335, 0.03]], 14), C.white, 0, 0, 0, { f: 'leaf' });
  if (v === 2) b.add(rodForm(0.3, 0.3, 0.02, 16), c, 0, 0.055, 0, { f: 'gloss' }); else b.lamp(rodForm(0.3, 0.3, 0.02, 16), c, 3, 0, 0.055, 0);
  for (let i = 0; i < 4; i++) rod(b, 0.085, 0.085, 0.018, C.ink, 0, 0.375 + i * 0.03, 0, { seg: 10 }); rod(b, 0.055, 0.055, 0.1, C.steel, 0, 0.42, 0, { seg: 8 }); rod(b, 0.014, 0.014, 0.06, C.ink, 0, 0.52, 0, { seg: 5 });
} };

/** Маятник крюка: возврат g/L для тросов около полутора метров, затухание за десяток секунд, предел раскачки, рад/с. */
const SWING = { back: 6.4, calm: 0.35, most: 1.5 } as const;
const craneHook: PropSpec = { variants: 2, base: 1, make() { /* крюк с тросами качается целиком */ }, live(group, v, seed) {
  // Подвес в верхней точке габарита: качается как маятник.
  const [arm] = rig(group, `crane${v}`, 2.2, () => [{ at: [0, 2.193, 0], make(b) { // тросы с блоком висят всегда, крюк с грузом может сорваться
    for (const s of [-1, 1]) rod(b, 0.013, 0.013, 1.12, C.ink, s * 0.1, -0.56, 0, { seg: 5 }); b.box(0.34, 0.34, 0.2, C.yellow, 0, -1.24, 0, { c: 0.05 }); for (const s of [-1, 1]) { b.cyl(0.11, 0.11, 0.03, C.ink, 0, -1.2, s * 0.105, { r: Z90, seg: 12, c: 0.006 }); b.pic(0.3, 0.05, tagArt('hazard'), 0, -1.36, s * 0.1015, s > 0 ? {} : { r: BACK }); }
  } }, { at: [0, 2.193, 0], up: 0, make(b) {
    b.cyl(0.04, 0.04, 0.1, C.steel, 0, -1.45, 0, { seg: 8, f: 'metal' }); b.tube([[0, -1.48, 0], [0, -1.6, 0], [0.11, -1.68, 0], [0.12, -1.8, 0], [0, -1.88, 0], [-0.11, -1.82, 0], [-0.13, -1.73, 0]], 0.035, C.orange, { seg: 14, rad: 7, f: 'gloss' });
    if (v === 1) { b.box(0.3, 0.2, 0.14, C.card, 0.01, -2.06, 0, { c: 0.015 }); b.tube([[-0.1, -1.98, 0], [0, -1.83, 0], [0.12, -1.98, 0]], 0.01, C.ink, { seg: 6, rad: 4 }); for (const s of [-1, 1]) tag(b, 'hook', 0.26, 0.01, -2.06, s * 0.0715, s > 0 ? undefined : BACK); }
  } }], 1) as [THREE.Bone];
  // Поверх ленивого качания — маятник от пуль: толчки копит world/quirks.ts, x и y — вдоль осей X и Z модели.
  const push = new THREE.Vector2(), tilt = new THREE.Vector2(), speed = new THREE.Vector2(); group.userData.push = push;
  return (dt, t) => {
    const a = t + seed, d = Math.min(dt, 0.05);
    speed.add(push).addScaledVector(tilt, -SWING.back * d).multiplyScalar(Math.exp(-SWING.calm * d)).clampLength(0, SWING.most); push.set(0, 0); tilt.addScaledVector(speed, d);
    arm.rotation.z = Math.sin(a * 1.15) * 0.045 + tilt.x; arm.rotation.x = Math.sin(a * 0.83 + 1) * 0.035 - tilt.y; arm.rotation.y = Math.sin(a * 0.3) * 0.3;
  };
} };

export const PLANT = { tank, pipeRun, ventUnit, generator, controlDesk, powerCabinet, turnstile, highbayLamp, craneHook };
