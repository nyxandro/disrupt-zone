/** Настенное: вентилятор, мигалка, таблички, плакаты, табло KPI, табельные часы, трубы. */
import * as THREE from 'three';
import { onTick, picture, screenMat } from './paint';
import type { Region } from './build';
import { displayArt, tag, tagArt } from './factoryArt';
import { C, bar, piece, raw, rod, rodForm } from './factoryKit';
import { blades, gauge, valve } from './factoryPlant';
import { FACTORY_POSTERS, FACTORY_SIGNS, KPI_COUNT, factoryPosterArt, factorySignArt, kpiArt } from './factoryPosters';
import * as F from './forms';
import type { PropSpec } from './spec';

const X90 = [0, 0, Math.PI / 2] as const, Z90 = [Math.PI / 2, 0, 0] as const;

const bigFan: PropSpec = { variants: 2, base: 0.8, make(b, v) {
  const c = [C.aqua, C.amber][v]!, paint = [C.frame, C.deep][v]!;
  // Рама из четырёх брусьев и кольцо; за лопастями светится шахта.
  b.as('frame', () => { for (const s of [-1, 1]) { b.box(2.2, 0.2, 0.42, paint, 0, 1.1 + s, 0.21, { c: 0.03 }); b.box(0.2, 1.84, 0.42, paint, s, 1.1, 0.21, { c: 0.03 }); } raw(b, 1.9, 1.9, 0.01, C.ink, 0, 1.1, 0.005); b.lamp(rodForm(0.93, 0.93, 0.02, 22), c, 0.55, 0, 1.1, 0.02, { r: Z90 }); }, { whole: true });
  for (const s of [-1, 1]) for (const e of [-1, 1]) { b.as('part', () => b.box(0.62, 0.22, 0.36, paint, s * 0.8, 1.1 + e * 0.8, 0.19, { r: [0, 0, -s * e * 0.785], c: 0.02 }), { at: s * e > 0 ? 2 : 3 }); b.as('loose', () => b.cyl(0.05, 0.05, 0.03, C.chrome, s * 0.99, 1.1 + e * 0.99, 0.43, { r: Z90, seg: 8, f: 'metal' })); }
  b.as('part', () => { b.add(F.form('fanRing', () => new THREE.TorusGeometry(0.92, 0.06, 5, 26)), C.yellow, 0, 1.1, 0.4, { f: 'gloss' }); b.add(F.form('fanInner', () => new THREE.TorusGeometry(0.5, 0.018, 4, 18)), C.ink, 0, 1.1, 0.43);
  for (const a of [0.52, 1.57, 2.62]) raw(b, 1.86, 0.035, 0.03, C.ink, 0, 1.1, 0.43, { r: [0, 0, a] }); }); b.pic(1.4, 0.1, tagArt('hazard'), 0, 0.1, 0.4215); tag(b, v ? 'ventB' : 'vent', 0.34, 0.86, 2.02, 0.4215, [0, 0, -0.06]);
}, live(group, v, seed) {
  const fan = piece(group, `bigFan${v}`, 2.2, (b) => blades(b, 0.86, 5, C.ink, C.orange), 1); fan.position.set(0, 1.1, 0.2);
  return (_dt, t) => { fan.rotation.z = -(t * 2.1 + seed); };
} };

// ───────────── Мигалка ─────────────
/** Вращающийся отражатель: яркое пятно едет по кругу сдвигом общей картинки. */
const spots = new Map<string, Region>();
function beaconArt(i: number): Region {
  const key = `beacon${i}`; let r = spots.get(key);
  if (!r) {
    const [dim, mid] = ([['#8f3200', '#ff8a1c'], ['#7d0716', '#ff3040']] as const)[i]!;
    const t = picture(`factory-${key}`, 256, 16, (g) => { const l = g.createLinearGradient(0, 0, 256, 0); for (const [k, c] of [[0, dim], [0.3, dim], [0.42, mid], [0.5, '#fff3d8'], [0.58, mid], [0.7, dim], [1, dim]] as const) l.addColorStop(k, c); g.fillStyle = l; g.fillRect(0, 0, 256, 16); });
    t.wrapS = THREE.RepeatWrapping; onTick((time) => { t.offset.x = -((time * (0.75 + i * 0.2)) % 1); });
    r = { mat: screenMat(t, 2.1), u0: 0, u1: 1, v0: 0, v1: 1 }; spots.set(key, r);
  }
  return r;
}
const warningBeacon: PropSpec = { variants: 2, base: 1, shared: true, make(b, v) {
  b.box(0.26, 0.1, 0.05, C.ink, 0, 0.06, 0.025, { c: 0.012 }); b.box(0.1, 0.05, 0.16, C.frame, 0, 0.06, 0.1, { c: 0.012 }); b.cyl(0.135, 0.145, 0.08, C.ink, 0, 0.09, 0.15, { seg: 14, c: 0.012 }); b.cyl(0.125, 0.125, 0.025, C.chrome, 0, 0.14, 0.15, { seg: 14, f: 'metal', c: 0.004 });
  b.art(F.form('beaconDome', () => new THREE.LatheGeometry([[0.115, 0], [0.115, 0.14], [0.1, 0.2], [0.06, 0.24], [0.001, 0.255]].map((p) => new THREE.Vector2(p[0], p[1])), 16)), beaconArt(v), 0, 0.15, 0.15);
  for (const a of [0.785, 2.356, 3.927, 5.498]) raw(b, 0.014, 0.17, 0.014, C.ink, Math.cos(a) * 0.125, 0.235, 0.15 + Math.sin(a) * 0.125); b.add(F.form('beaconHoop', () => new THREE.TorusGeometry(0.126, 0.009, 5, 14).rotateX(Math.PI / 2)), C.ink, 0, 0.32, 0.15);
} };

const factorySign: PropSpec = { variants: FACTORY_SIGNS, base: 1, make(b, v) {
  b.box(2.6, 1.2, 0.055, C.ink, 0, 0.6, 0.0275, { c: 0.02 }); b.pic(2.48, 1.1, factorySignArt(v), 0, 0.6, 0.0565);
  for (const s of [-1, 1]) { b.box(2.6, 0.05, 0.075, C.steel, 0, 0.6 + s * 0.575, 0.0375, { c: 0.012, f: 'metal' }); b.box(0.05, 1.2, 0.075, C.steel, s * 1.275, 0.6, 0.0375, { c: 0.012, f: 'metal' }); for (const e of [-1, 1]) rod(b, 0.022, 0.022, 0.012, C.yellow, s * 1.22, 0.6 + e * 0.52, 0.06, { r: Z90, seg: 6 }); }
} };

const factoryPoster: PropSpec = { variants: FACTORY_POSTERS, base: 1, make(b, v) {
  raw(b, 1, 1.4, 0.016, C.ink, 0, 0.7, 0.008); b.pic(0.96, 1.343, factoryPosterArt(v), 0, 0.7, 0.0175);
  for (const [x, y, a, c] of [[-0.42, 1.34, 0.5, C.yellow], [0.42, 1.34, -0.6, C.yellow], [-0.42, 0.06, -0.5, C.orange], [0.42, 0.06, 0.6, C.orange]] as const) raw(b, 0.13, 0.05, 0.006, c, x, y, 0.0225, { r: [0, 0, a] });
} };

const kpiBoard: PropSpec = { variants: KPI_COUNT, base: 1, shared: true, make(b, v) {
  const c = [C.aqua, C.amber, C.lime, C.yellow][v]!;
  b.box(5.4, 2.5, 0.12, C.deep, 0, 1.25, 0.06, { c: 0.04 }); b.pic(5.16, 2.288, kpiArt(v), 0, 1.25, 0.1225);
  for (const s of [-1, 1]) { b.box(5.4, 0.09, 0.17, C.frame, 0, 1.25 + s * 1.205, 0.085, { c: 0.025 }); b.box(0.09, 2.5, 0.17, C.frame, s * 2.655, 1.25, 0.085, { c: 0.025 }); bar(b, 5.0, 0.02, 0.008, c, 1.8, 0, 1.25 + s * 1.205, 0.172); for (const e of [-1, 1]) b.box(0.24, 0.24, 0.176, C.yellow, s * 2.58, 1.25 + e * 1.13, 0.088, { c: 0.04 }); }
} };

const timeClock: PropSpec = { variants: 2, base: 1, shared: true, make(b, v) {
  const paint = [C.petrol, C.frame][v]!, dust = v ? '#b4aec4' : '#bdb6a8';
  b.box(0.7, 0.78, 0.1, paint, 0, 0.61, 0.05, { c: 0.035 }); b.box(0.62, 0.17, 0.13, C.ink, 0, 0.86, 0.07, { c: 0.02 }); tag(b, 'clockHead', 0.56, 0, 0.875, 0.1365); b.box(0.44, 0.19, 0.04, C.ink, -0.07, 0.655, 0.1, { c: 0.012 }); b.pic(0.4, 0.1467, displayArt('clock'), -0.07, 0.655, 0.1215); b.puff(0.1, 0.1, 0.06, C.red, 0.255, 0.655, 0.1, { p: 2.4, seg: 2, f: 'gloss' });
  // Карточки уволенных и щель, в которую давно никто не совал пропуск.
  b.box(0.62, 0.3, 0.04, C.ink, 0, 0.37, 0.09, { c: 0.01 }); b.pic(0.56, 0.3173 * 0.85, tagArt('cards'), 0, 0.38, 0.1115); raw(b, 0.64, 0.05, 0.08, paint, 0, 0.225, 0.1); tag(b, 'clockNote', 0.2, 0.2, 0.12, 0.012, [0, 0, -0.1]);
  // Пыль: сугробы сверху и на полочке, комки, паутина в углу.
  b.puff(0.6, 0.05, 0.12, dust, -0.02, 0.965, 0.085, { p: 2.6, seg: 3, f: 'soft' }); b.puff(0.3, 0.05, 0.1, dust, 0.12, 0.972, 0.08, { p: 2.2, seg: 2, f: 'soft' }); b.puff(0.4, 0.035, 0.05, dust, -0.1, 0.255, 0.13, { p: 2.4, seg: 2, f: 'soft' }); for (const [x, y] of [[-0.24, 0.02], [-0.14, 0.012], [-0.3, 0.014]] as const) b.puff(0.09, y * 2, 0.07, dust, x, y, 0.05, { p: 2, seg: 2, f: 'soft' });
  for (const a of [0.2, 0.62, 1.05, 1.45]) raw(b, 0.26, 0.004, 0.003, C.white, 0.34 - Math.cos(a) * 0.13, 0.985 - Math.sin(a) * 0.13, 0.139, { r: [0, 0, a] }); for (const [r, w] of [[0.1, 0.045], [0.18, 0.08]] as const) for (const a of [0.41, 0.83, 1.25]) raw(b, w, 0.004, 0.003, C.white, 0.34 - Math.cos(a) * r, 0.985 - Math.sin(a) * r, 0.139, { r: [0, 0, a + Math.PI / 2] });
} };

const pipesWall: PropSpec = { variants: 3, base: 0.85, make(b, v) {
  const [p, q, r] = ([[C.teal, C.orange, C.steel], [C.yellow, C.violet, C.steel], [C.red, C.blue, C.shade]] as const)[v]!, up = (x: number, rad: number, c: string, z: number) => { rod(b, rad, rad, 2.2, c, x, 1.1, z, { seg: 11, f: 'gloss' }); for (const y of [0.04, 0.78, 1.7, 2.16]) rod(b, rad + 0.026, rad + 0.026, 0.06, C.frame, x, y, z, { seg: 11 }); };
  b.as('frame', () => { raw(b, 2.3, 0.1, 0.05, C.deep, 0, 0.45, 0.025); raw(b, 2.3, 0.1, 0.05, C.deep, 0, 1.85, 0.025); up(-0.95, 0.1, p, 0.15); up(0.98, 0.12, q, 0.16); }); b.as('part', () => up(-0.62, 0.07, r, 0.12), { at: 3 });
  // Перемычки с коленами
  b.as('part', () => b.tube([[-0.62, 1.35, 0.12], [-0.4, 1.35, 0.17], [0.0, 1.35, 0.17], [0.3, 1.35, 0.17], [0.34, 1.2, 0.17], [0.34, 0.75, 0.17], [0.4, 0.6, 0.17], [0.7, 0.6, 0.17], [0.98, 0.6, 0.16]], 0.06, r, { seg: 18, rad: 7, f: 'gloss' }), { at: 3 }); b.as('part', () => b.tube([[-0.95, 0.95, 0.15], [-0.75, 0.95, 0.25], [-0.2, 0.95, 0.26], [-0.1, 0.8, 0.26], [-0.1, 0.05, 0.24]], 0.045, p, { seg: 13, rad: 6, f: 'gloss' }));
  b.as('glued', () => b.cyl(0.09, 0.09, 0.12, C.steel, -0.1, 1.35, 0.17, { r: X90, seg: 10, f: 'metal' })); b.as('loose', () => valve(b, -0.1, 1.35, 0.29, 0.13, C.red)); b.as('loose', () => { gauge(b, 0.62, 1.42, 0.2, 0.15, v !== 1); rod(b, 0.025, 0.025, 0.3, C.steel, 0.8, 1.42, 0.17, { r: X90, seg: 6 }); }); b.as('loose', () => gauge(b, -0.1, 0.42, 0.3, 0.08));
  b.as('part', () => { b.box(0.36, 0.3, 0.12, C.deep, 0.5, 1.95, 0.06, { c: 0.02 }); bar(b, 0.05, 0.05, 0.012, C.lime, 1.8, 0.4, 1.97, 0.125); bar(b, 0.05, 0.05, 0.012, C.alarm, 1.8, 0.5, 1.97, 0.125); bar(b, 0.05, 0.05, 0.012, C.amber, 1.8, 0.6, 1.97, 0.125); });
} };

export const WALL = { bigFan, warningBeacon, factorySign, factoryPoster, kpiBoard, timeClock, pipesWall };
