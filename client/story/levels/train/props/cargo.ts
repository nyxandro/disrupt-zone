/** Груз, арена и всё, что стоит на ветру. */
import * as THREE from 'three';
import { seeded } from '../../../../world/props/build';
import { bar, piece, raw, rod } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { POSTER_COUNT, lit, litArt, tag, tagArt } from '../art';
import { BACK, LEFT, RIGHT, T, X90, Z90, drift, drum, icicle } from './cars';

/** Брёвна-логи: на спилах уровни важности, на коре — сам лог. */
const logPile: PropSpec = { variants: 3, base: 0.6, make(b, v) {
  const spots: [number, number][] = [[-0.66, 0.34], [0, 0.34], [0.66, 0.34], [-0.33, 0.9], [0.33, 0.9]];
  spots.forEach(([x, y], i) => {
    // Верхние скатываются целиком, по одному; нижние колются в щепу.
    b.as(i > 2 ? 'part' : 'frame', () => {
    const R = 0.33, dz = ((i * 7 + v * 3) % 5 - 2) * 0.03; b.add(drum(R, 2.8, 14), ['#7a4a38', '#8a5742', '#6d4030'][(i + v) % 3], x, y, dz, { r: Z90 });
    for (const s of [-1, 1]) b.art(F.form('logEnd', () => new THREE.CircleGeometry(0.32, 18)), tagArt((['log0', 'log1', 'log2'] as const)[(i + v) % 3]), x, y, dz + s * 1.402, s > 0 ? { r: [0, 0, i * 0.7] } : { r: BACK });
    if (i > 2) b.pic(2.5, 0.2, tagArt('logSide'), x + (x > 0 ? 0.335 : -0.335), y, dz, { r: x > 0 ? RIGHT : LEFT });
    }, i > 2 ? { at: i === 3 ? 2 : 3 } : {});
  });
  for (const s of [-1, 1]) for (const z of [-0.95, 0.95]) b.as('loose', () => { raw(b, 0.1, 1.35, 0.12, T.navy, s * 0.97, 0.68, z); raw(b, 0.12, 0.1, 0.14, T.yellow, s * 0.97, 1.33, z); });
  for (const z of [-0.95, 0.95]) b.as('loose', () => b.tube([[-0.98, 0.9, z], [-0.5, 1.26, z], [0, 1.2, z], [0.5, 1.26, z], [0.98, 0.9, z]], 0.028, T.yellow, { seg: 12, rad: 5 }));
  b.as('loose', () => drift(b, 1.3, 0.1, 2, 0, 1.22, 0.2));
} };

const rackBlock: PropSpec = { variants: 3, base: 0.66, shared: true, make(b, v) {
  raw(b, 1.5, 0.14, 2.4, '#8d6a55', 0, 0.07, 0);
  for (const z of [-0.62, 0.02, 0.66]) { b.box(1.36, 1.86, 0.58, ['#3a4488', '#2b3168', '#4b3f94'][(v + Math.round(z * 2) + 3) % 3], 0, 1.07, z, { c: 0.03 }); raw(b, 1.3, 0.05, 0.5, T.pipe, 0, 2.02, z); }
  // Дверцы стоек: отлетают, под ними платы.
  for (const s of [-1, 1]) for (const z of [-0.62, 0.02, 0.66]) b.as('door', () => { raw(b, 0.025, 1.72, 0.53, T.navy, s * 0.6925, 1.07, z); b.pic(0.5, 1.6, litArt('rack'), s * 0.7055, 1.07, z, { r: s > 0 ? RIGHT : LEFT }); }, { inside: 'tech' });
  for (const [z, r] of [[0.9625, [0, 0, 0]], [-0.9225, BACK]] as const) b.as('door', () => { raw(b, 1.26, 1.72, 0.025, T.navy, 0, 1.07, z); b.pic(1.2, 1.6, litArt('rack'), 0, 1.07, z + Math.sign(z) * 0.013, { r }); }, { inside: 'tech' });
  // Стянуто ремнями и надеждой.
  for (const z of [-0.3, 0.36]) b.as('loose', () => { for (const s of [-1, 1]) raw(b, 0.03, 2.0, 0.1, T.yellow, s * 0.725, 1.05, z); raw(b, 1.48, 0.03, 0.1, T.yellow, 0, 2.055, z); raw(b, 0.12, 0.16, 0.14, T.steel, 0.74, 1.2, z); });
  b.tube([[-0.5, 2.0, 0.7], [-0.7, 2.14, 0.9], [-0.76, 1.4, 1.02], [-0.6, 0.6, 1.0], [-0.4, 0.16, 1.1]], 0.035, T.cyan, { seg: 14 }); b.tube([[-0.3, 2.0, 0.7], [-0.4, 2.12, 0.96], [-0.5, 1.2, 1.03], [-0.2, 0.16, 1.12]], 0.03, T.pink, { seg: 14 }); drift(b, 1.2, 0.1, 1.6, 0.1, 2.03, -0.2);
} };

const crate: PropSpec = { variants: 4, base: 0.6, make(b, v) {
  const c = v % 2 ? '#b97a48' : '#c98a52', d = '#7c4a34'; b.box(1.4, 1.06, 1.4, d, 0, 0.56, 0, { c: 0.02 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { raw(b, 1.42, 0.24, 0.05, c, 0, 0.17 + i * 0.262, s * 0.7); raw(b, 0.05, 0.24, 1.42, c, s * 0.7, 0.17 + i * 0.262, 0); } for (let i = 0; i < 5; i++) raw(b, 0.27, 0.05, 1.42, c, -0.57 + i * 0.285, 1.1, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { raw(b, 0.14, 1.14, 0.14, d, x * 0.68, 0.57, z * 0.68); raw(b, 0.17, 0.12, 0.17, T.steel, x * 0.68, 1.08, z * 0.68, { f: 'metal' }); raw(b, 0.17, 0.1, 0.17, T.steel, x * 0.68, 0.06, z * 0.68, { f: 'metal' }); }
  const k = (['crate0', 'crate1', 'crate2', 'crate3'] as const)[v]; for (const [x, z, r] of [[0, 0.732, 0], [0, -0.732, Math.PI], [0.732, 0, Math.PI / 2], [-0.732, 0, -Math.PI / 2]] as const) tag(b, k, 0.94, x, 0.6, z, [0, r, 0]); drift(b, 1.1, 0.07, 1, 0.1, 1.125, -0.1);
} };

const luggage: PropSpec = { variants: 2, base: 0.6, make(b, v) {
  const bag = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, yaw = 0) => b.in(x, y, z, [0, yaw, 0], () => { b.box(w, h, d, c, 0, h / 2, 0, { c: 0.06 }); for (const q of [-1, 1]) raw(b, 0.07, h + 0.02, d + 0.02, T.brass, q * w * 0.3, h / 2, 0); b.tube([[-0.12, h, 0], [-0.1, h + 0.1, 0], [0.1, h + 0.1, 0], [0.12, h, 0]], 0.022, T.dark, { seg: 8 }); });
  b.as('frame', () => bag(1.3, 0.5, 0.8, v ? '#4b3f94' : '#a8431c', 0, 0, 0, 0.05)); b.as('part', () => bag(0.95, 0.4, 0.62, v ? '#1fa7a0' : '#2f6fe0', -0.12, 0.5, 0.02, -0.12), { at: 3 }); tag(b, v ? 'bag1' : 'bag0', 0.44, 0.08, 0.27, 0.415, [0, 0.05, -0.06]);
  // Сперва кактус и кружка, потом коробка из-под них, потом верхний чемодан.
  b.as('part', () => b.box(0.5, 0.36, 0.42, '#d99a5b', 0.32, 0.68 + 0.4, 0, { c: 0.01, r: [0, 0.4, 0] })); b.as('loose', () => raw(b, 0.08, 0.3, 0.02, T.lime, 0.26, 1.34, 0.02, { r: [0.2, 0.3, 0.2] })); b.as('loose', () => rod(b, 0.05, 0.05, 0.22, '#fff3df', 0.42, 1.34, -0.04, { seg: 8 }));
} };

/** Ларь с «фичами»: светится, чтобы за грузом не бегали по всей арене. */
const coalBin: PropSpec = { variants: 1, base: 0.6, make(b) {
  b.add(F.sideProfile([[-0.62, 0], [0.5, 0], [0.62, 0.72], [-0.62, 1.0]], 1.26, 0.03), T.wine, 0, 0, 0); for (const s of [-1, 1]) raw(b, 0.07, 0.12, 1.2, T.yellow, s * 0.6, 0.16, 0); tag(b, 'coal', 1.08, 0, 0.42, 0.625, [-0.16, 0, 0]);
  b.box(1.06, 0.1, 1.08, '#1c2147', 0, 0.85, -0.02, { c: 0.02, r: [0.22, 0, 0] });
  // Верхние фичи разлетаются, нижняя россыпь остаётся.
  const r = seeded(5); for (let i = 0; i < 15; i++) b.as(i % 5 === 4 ? 'frame' : 'loose', () => { const s = 0.12 + r() * 0.1, x = (r() - 0.5) * 0.95, z = (r() - 0.5) * 0.85 - 0.05; if (i % 3) b.box(s * 1.5, s * 1.2, s * 1.4, '#2b2f56', x, 0.88 - z * 0.24, z, { c: 0.04, r: [r() * 3, r() * 3, 0] }); else b.lamp(F.box(s * 1.4, s * 1.2, s * 1.3, 0.03), ['#ff8a3a', T.cyan, T.lime][i % 9 / 3 | 0], 2.4, x, 0.92 - z * 0.24, z, { r: [r() * 3, r() * 3, 0] }); }, i % 5 < 2 ? { at: 1 } : { at: 2 });
} };

/** Пушка-катапульта: ствол из цистерны, прицел из теодолита, запал из CI. */
const cannon: PropSpec = { variants: 1, base: 0.62, make(b) {
  b.cyl(1.02, 1.1, 0.34, T.dark, 0, 0.17, 0, { seg: 24 }); b.add(new THREE.TorusGeometry(0.98, 0.05, 6, 30), T.yellow, 0, 0.35, 0, { r: Z90 }); for (const s of [-1, 1]) { b.add(F.sideProfile([[-0.75, 0.3], [0.7, 0.3], [0.42, 1.3], [0.05, 1.62], [-0.35, 1.3]], 0.16, 0.02), T.navy, s * 0.66, 0, -0.05); b.cyl(0.26, 0.26, 0.14, T.brass, s * 0.78, 1.34, 0, { r: X90, seg: 16, f: 'metal' }); }
  b.in(0, 1.36, 0, [-0.62, 0, 0], () => {
    b.add(F.form('gunBarrel', () => { const g = new THREE.LatheGeometry([[0, -0.78], [0.34, -0.74], [0.5, -0.5], [0.5, 0.3], [0.42, 0.42], [0.4, 1.3], [0.5, 1.4], [0.54, 1.56], [0.4, 1.6], [0.33, 1.5], [0.33, 0.6]].map(([q, z]) => new THREE.Vector2(q, z)), 22); g.rotateX(Math.PI / 2); return g; }), T.red, 0, 0, 0, { f: 'gloss' });
    for (const z of [-0.3, 0.2, 0.9]) b.add(new THREE.TorusGeometry(z > 0.5 ? 0.42 : 0.51, 0.04, 6, 24), T.brass, 0, 0, z, { f: 'metal' }); b.lamp(drum(0.32, 0.04, 18), '#ff8a3a', 3, 0, 0, 0.66, { r: Z90 }); b.pic(0.9, 0.26, tagArt('gun'), 0.512, 0.0, -0.05, { r: RIGHT }); b.pic(0.9, 0.26, tagArt('gun'), -0.512, 0.0, -0.05, { r: LEFT });
  });
  rod(b, 0.05, 0.05, 0.7, T.steel, 0.95, 0.8, -0.5, { seg: 8 }); b.add(new THREE.TorusGeometry(0.24, 0.035, 6, 18), T.alarm, 0.97, 1.16, -0.5, { r: RIGHT }); b.tube([[-0.4, 0.9, -0.7], [-0.8, 0.6, -0.95], [-0.9, 0.2, -0.9]], 0.05, T.cyan, { seg: 10 });
} };

const roofVent: PropSpec = { variants: 2, base: 0.75, make(b, v) { b.box(0.8, 0.34, 0.8, v ? T.pipe : '#c9d5f5', 0, 0.17, 0, { c: 0.05 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) raw(b, 0.62, 0.035, 0.03, T.dark, 0, 0.09 + i * 0.06, s * 0.41); b.cyl(0.3, 0.3, 0.12, T.navy, 0, 0.4, 0, { seg: 14 }); b.as('part', () => b.cyl(0.4, 0.34, 0.07, v ? T.red : T.teal, 0, 0.49, 0, { seg: 14 })); b.as('loose', () => drift(b, 0.6, 0.06, 0.6, 0, 0.52, 0)); } };
const roofFan: PropSpec = {
  variants: 1, base: 0.75,
  make(b) { b.box(1.26, 0.24, 1.26, T.pipe, 0, 0.12, 0, { c: 0.06 }); b.add(F.turn([[0.5, 0], [0.56, 0], [0.56, 0.24], [0.5, 0.24]], 24), T.navy, 0, 0.23, 0); b.as('part', () => { b.add(new THREE.TorusGeometry(0.55, 0.03, 5, 26), T.yellow, 0, 0.46, 0, { r: Z90 }); for (let i = 0; i < 3; i++) raw(b, 1.06, 0.02, 0.03, T.steel, 0, 0.475, 0, { r: [0, i * Math.PI / 3, 0] }); }, { at: 1 }); },
  live(group, _v, seed) { const f = piece(group, 'trainFan', 0.5, (b) => { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; b.box(0.42, 0.02, 0.17, '#dfe8ff', Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, { r: [0.45, -a, 0], c: 0.005 }); } b.cyl(0.08, 0.08, 0.1, T.alarm, 0, 0, 0, { seg: 10 }); }, 0.9); f.position.y = 0.37; return (dt) => { f.rotation.y += dt * (9 + seed % 4); }; },
};
const snowdrift: PropSpec = { variants: 2, base: 0.95, make(b, v) { drift(b, 2.3, 0.3, 1.7, 0, 0, 0); b.as('part', () => drift(b, 1.3, 0.38, 1, v ? 0.4 : -0.35, 0, 0.15)); b.as('part', () => drift(b, 0.9, 0.2, 0.9, v ? -0.7 : 0.75, 0, -0.35)); if (v) { raw(b, 0.05, 0.3, 0.2, T.pink, -0.2, 0.36, 0.3, { r: [0.3, 0.4, 0.5] }); } } };
const icicles: PropSpec = { variants: 1, base: 0.9, make(b) { for (let i = 0; i < 14; i++) b.as(i % 4 === 3 ? 'frame' : 'loose', () => icicle(b, -1.12 + i * 0.172, 0.6, ((i * 5) % 3 - 1) * 0.02, 0.18 + ((i * 7) % 6) * 0.075)); raw(b, 2.4, 0.06, 0.1, T.snow, 0, 0.6, 0); } };

/** Ёлка с гирляндой из витой пары: на макушке вместо звезды — «99+». */
const tree: PropSpec = { variants: 3, base: 0.62, make(b, v) {
  const g = ['#1c7a64', '#1f6a8c', '#3f4fa8'][v]; b.cyl(0.32, 0.26, 0.36, T.wine, 0, 0.18, 0, { seg: 12 }); b.as('frame', () => rod(b, 0.035, 0.1, 2.2, '#6d4030', 0, 1.3, 0, { seg: 7 }));
  // Ярусы облетают сверху вниз, последними — кадка и голый ствол.
  for (let i = 0; i < 4; i++) b.as('part', () => { const r = 0.78 - i * 0.17, y = 0.82 + i * 0.45; b.add(F.form(`fir${i}`, () => { const q = new THREE.ConeGeometry(1, 1, 11, 1), P = q.attributes.position!; for (let k = 0; k < P.count; k++) if (P.getY(k) < 0 && k % 2) P.setXYZ(k, P.getX(k) * 0.72, P.getY(k) + 0.12, P.getZ(k) * 0.72); q.computeVertexNormals(); return q; }), g, 0, y, 0, { s: [r, 0.74, r], r: [0, i * 0.7, 0], f: 'soft' }); b.add(F.form('firSnow', () => new THREE.ConeGeometry(1, 1, 9)), T.snow, 0, y + 0.22, 0, { s: [r * 0.5, 0.32, r * 0.5], f: 'soft' }); }, { at: i > 1 ? 2 : 3 });
  const pts: [number, number, number][] = [], lamps = ['#ff3b47', T.cyan, T.yellow, T.pink, T.lime]; for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * Math.PI * 7, r = 0.8 * (1 - k) + 0.1; pts.push([Math.cos(a) * r, 0.62 + k * 1.75, Math.sin(a) * r]); if (i % 3 === 1) b.lamp(F.puff(0.1, 0.1, 0.1, 2.2, 2), lamps[(i / 3 | 0) % 5], 3.2, Math.cos(a) * (r + 0.03), 0.6 + k * 1.75, Math.sin(a) * (r + 0.03)); } b.as('loose', () => b.tube(pts, 0.012, '#ffb04a', { seg: 90, rad: 4 }), { at: 2 });
  b.as('loose', () => { b.cyl(0.17, 0.17, 0.07, T.alarm, 0, 2.72, 0, { r: Z90, seg: 16 }); b.lamp(F.box(0.2, 0.035, 0.09, 0), '#ffffff', 2, 0, 2.72, 0); });
} };
/** Табло со стрелкой на стойке. */
const arrow: PropSpec = { variants: 6, base: 0.7, make(b, v) {
  b.cyl(0.24, 0.3, 0.1, T.dark, 0, 0.05, 0, { seg: 14 }); rod(b, 0.05, 0.05, 1.5, T.pipe, 0, 0.8, 0, { seg: 8 }); b.as('part', () => { b.box(1.24, 0.78, 0.14, T.navy, 0, 1.88, 0, { c: 0.04 }); lit(b, (['arrow0', 'arrow1', 'arrow2', 'arrow3', 'arrow4', 'arrow5'] as const)[v], 1.14, 0, 1.88, 0.074); tag(b, 'hazard', 1.1, 0, 1.86, -0.0735, BACK); }); b.as('loose', () => { raw(b, 1.3, 0.05, 0.2, T.yellow, 0, 2.29, 0); drift(b, 1.2, 0.07, 0.2, 0, 2.3, 0); });
  for (const s of [-1, 1]) b.as('loose', () => bar(b, 0.05, 0.6, 0.05, T.sodium, 3, s * 0.6, 1.88, 0.09));
} };
const lantern: PropSpec = { variants: 3, base: 0.7, make(b, v) {
  const c = [T.sodium, T.cyan, T.pink][v]; b.cyl(0.14, 0.18, 0.12, T.dark, 0, 0.06, 0, { seg: 10 }); rod(b, 0.045, 0.055, 1.6, T.pipe, 0, 0.9, 0, { seg: 8 }); b.cyl(0.13, 0.15, 0.06, T.navy, 0, 1.7, 0, { seg: 10 }); b.as('part', () => { b.lamp(F.puff(0.24, 0.28, 0.24, 2.4, 3), c, 4.5, 0, 1.86, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; rod(b, 0.012, 0.012, 0.3, T.dark, Math.cos(a) * 0.15, 1.86, Math.sin(a) * 0.15, { seg: 4 }); } b.cyl(0.04, 0.18, 0.12, T.navy, 0, 2.06, 0, { seg: 10 }); }); b.as('loose', () => drift(b, 0.3, 0.05, 0.3, 0, 2.08, 0));
} };
const poster: PropSpec = { variants: POSTER_COUNT, base: 1, make(b, v) { b.as('frame', () => { raw(b, 1, 1.4, 0.02, '#e8dcc8', 0, 0.7, 0.01); b.pic(0.96, 1.36, tagArt(`poster${v}`), 0, 0.7, 0.0215); }); for (const x of [-0.45, 0.45]) for (const y of [0.05, 1.35]) raw(b, 0.09, 0.05, 0.004, '#cfd9ff', x, y, 0.024, { r: [0, 0, x * y > 0.2 ? 0.7 : -0.7] }); } };
const banner: PropSpec = { variants: 2, base: 1, make(b, v) { b.pic(3, 0.75, tagArt(v ? 'banner1' : 'banner0'), 0, 0.375, 0.02); b.pic(3, 0.75, tagArt(v ? 'banner1' : 'banner0'), 0, 0.375, 0.0, { r: BACK }); for (const s of [-1, 1]) for (const y of [0.04, 0.71]) rod(b, 0.02, 0.02, 0.05, T.brass, s * 1.45, y, 0.02, { r: Z90, seg: 6 }); } };
const doshikSign: PropSpec = { variants: 1, base: 0.8, shared: true, make(b) {
  for (const s of [-1, 1]) { raw(b, 0.14, 1.1, 0.14, T.pipe, s * 1.8, 0.5, 0); raw(b, 0.1, 1.3, 0.1, T.pipe, s * 1.8, 0.45, -0.34, { r: [0.5, 0, 0] }); }
  b.box(5, 2.1, 0.2, T.navy, 0, 1.52, 0, { c: 0.06 }); for (let i = 0; i < 6; i++) raw(b, 4.7, 0.05, 0.02, i % 2 ? T.pipe : T.dark, 0, 0.72 + i * 0.32, 0.105); for (let i = 0; i < 5; i++) b.tube([[-2 + i, 2.3, 0.11], [-1.86 + i, 1.6, 0.13], [-2.1 + i, 0.75, 0.11]], 0.018, [T.cyan, T.alarm, T.lime][i % 3], { seg: 8, rad: 4 });
  // Буквы — отдельные щиты: отлетают по одному, под ними провода. Крайние держатся до последнего.
  const art = litArt('doshik'), N = 9, w = 4.84 / N; for (let i = 0; i < N; i++) { const x = (i + 0.5) * w - 2.42, k = art.u1 - art.u0; b.as(i % 8 ? 'part' : 'frame', () => { raw(b, w - 0.012, 2.033, 0.035, T.dark, x, 1.52, 0.155); b.pic(w - 0.006, 2.033, { ...art, u0: art.u0 + (k * i) / N, u1: art.u0 + (k * (i + 1)) / N }, x, 1.52, 0.174); }, { at: ([3, 1, 2, 3, 2, 1, 3, 2, 3] as const)[i] }); }
  for (let i = 0; i < 17; i++) for (const y of [2.55, 0.49]) b.as(i % 3 ? 'loose' : 'frame', () => bar(b, 0.13, 0.13, 0.08, i % 2 ? '#ffd59a' : T.alarm, 3.4, -2.4 + i * 0.3, y, 0.15)); b.as('loose', () => drift(b, 4.8, 0.1, 0.3, 0, 2.58, 0));
} };

export const CARGO_PROPS = { logPile, rackBlock, cargo: crate, luggage, coalBin, cannon, roofVent, roofFan, snowdrift, icicles, tree, arrow, lantern, poster, banner, doshikSign } satisfies Record<string, PropSpec>;

