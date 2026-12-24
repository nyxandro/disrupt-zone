/** Украшения шахты, которых нет в столкновениях: косы кабелей, подпорки под полами, вывески. Места взяты из плана уровня. */
import * as THREE from 'three';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import type { Decor } from '../../../world/looks/types';
import { ARENA, DECKS, Y } from '../../../../shared/story/levels/cables/spots';
import { hang, wires, type Wire } from './wires';
import { shaftClock } from './shaft';
import { icicles } from './props/cold';
import { signs, type Sign } from './signs';
import { tickSkins, wakeSkins } from './skins';

const C = { dark: '#1b2150', frame: '#3a4590', steel: '#8d9bd6', pink: '#ff3fa0', cyan: '#22e2f5', lime: '#8dff4a', amber: '#ffb04a', ink: '#10143a' } as const;
type P = readonly [number, number, number];
/** Полы, под которыми видно изнанку: x0, z0, x1, z1, верх, толщина. */
const FLOORS: readonly (readonly [number, number, number, number, number, number])[] = [
  [-89, 26, -75, 42, Y.plaza, 0.5], [-98, 8, -83, 28, Y.fork, 0.5], [-89, 28, -75, 42, Y.fork, 0.5], [-14, 26, 4, 42, Y.desk, 0.7],
  [52, 28, 66, 42, Y.base, 0.5], [52, 17, 61, 28, Y.base, 0.5], [71.7, 28, 83, 42, Y.south, 0.5], [52, 8, 62, 18.7, Y.ledge, 0.5], [72.2, 8, 83, 20, Y.east, 0.5],
  [58, 8, 76, 18, Y.ring, 0.4], [58, 28, 76, 34, Y.ring, 0.4], [56, 4, 80, 18, Y.top, 0.5], [57, -24, 74, -8, Y.cold, 0.9], [15, -36, 57, -8, Y.cold, 0.9], [5, -29, 14.6, -15, Y.cold, 0.5],
  ...DECKS.map((d) => [d.x - 4, d.z - 4, d.x + 4, d.z + 4, Y.arena, 0.6] as const),
];
const BUNDLE = ['#1f2a6e', '#5a1f63', '#17505e', '#2b2f58', '#3d2370', '#1b5a4a'] as const, GLOW = [C.cyan, C.pink, C.lime, C.cyan, C.amber] as const;

/** Подпорки, коробки и лампы под полами. */
function structures(): THREE.Object3D {
  const b = new Builder(1, 1);
  for (const [x0, z0, x1, z1, y, t] of FLOORS) {
    const w = x1 - x0, d = z1 - z0, low = y - t, long = w > d;
    for (const q of [0.12, 0.88]) b.box(long ? w : 0.34, 0.42, long ? 0.34 : d, C.frame, long ? (x0 + x1) / 2 : x0 + w * q, low - 0.21, long ? z0 + d * q : (z0 + z1) / 2, { c: 0.05 });
    const n = Math.max(2, Math.round((long ? w : d) / 3.4)); for (let i = 0; i <= n; i++) { const k = i / n; b.box(long ? 0.16 : w * 0.8, 0.26, long ? d * 0.8 : 0.16, C.dark, long ? x0 + 0.2 + (w - 0.4) * k : (x0 + x1) / 2, low - 0.16, long ? (z0 + z1) / 2 : z0 + 0.2 + (d - 0.4) * k, { c: 0 }); }
    // Неоновая кайма снизу: остров читается издалека.
    const col = GLOW[Math.abs(Math.round(x0 + z0)) % 5]; for (const [cx, cz, lw, ld] of [[(x0 + x1) / 2, z0, w, 0.07], [(x0 + x1) / 2, z1, w, 0.07], [x0, (z0 + z1) / 2, 0.07, d], [x1, (z0 + z1) / 2, 0.07, d]] as const) b.lamp(F.box(lw, 0.09, ld, 0), col, 2.4, cx, low + 0.02, cz);
    b.box(Math.min(2.6, w * 0.3), 0.7, Math.min(2, d * 0.3), C.ink, (x0 + x1) / 2, low - 0.75, (z0 + z1) / 2, { c: 0.1 }); b.lamp(F.box(Math.min(2, w * 0.24), 0.08, 0.05, 0), col, 3, (x0 + x1) / 2, low - 0.7, (z0 + z1) / 2 + Math.min(1, d * 0.15) + 0.02);
  }
  // Лампы на струнах над полами: видно, откуда свет.
  const lamp = (x: number, y: number, z: number, c: string, len: number) => { b.cyl(0.02, 0.02, len, C.ink, x, y + len / 2 + 0.2, z, { seg: 5, c: 0 }); b.cyl(0.2, 0.62, 0.34, C.frame, x, y + 0.08, z, { seg: 14 }); b.lamp(F.cyl(0.52, 0.52, 0.06, 14, 0.01), c, 3.4, x, y - 0.1, z); };
  for (const [x, y, z, c, len] of LAMPS) lamp(x, y, z, c, len);
  // Щитки и трубки вдоль башни у развязки, ребро воздуховода, хомуты.
  for (let i = 0; i < 4; i++) { const x = -97.6 + i * 3.3; for (const [h, w, y, z] of [[3.3, 0.1, 23.35, 31.96], [3.3, 0.1, 23.35, 36.04]] as const) b.box(0.22, h, w, C.steel, x, y, z, { c: 0.02, f: 'metal' }); b.box(0.22, 0.1, 4.18, C.steel, x, 25.04, 34, { c: 0.02, f: 'metal' }); for (const s of [-1, 1]) b.box(0.12, 2.62, 0.07, C.frame, x, 23.36, 34 + s * 1.67, { c: 0.02 }); b.box(0.12, 0.07, 3.4, C.frame, x, 24.66, 34, { c: 0.02 }); }
  for (const x of [-87.6]) { b.box(0.3, 3.5, 0.3, C.pink, x, 23.35, 31.9, { c: 0.05 }); b.box(0.3, 3.5, 0.3, C.pink, x, 23.35, 36.1, { c: 0.05 }); b.box(0.3, 0.3, 4.5, C.pink, x, 25.1, 34, { c: 0.05 }); b.box(0.3, 0.3, 4.5, C.pink, x, 21.6, 34, { c: 0.05 }); }
  // Холод: сосульки по балкам и краю антресоли, сугробы у стен и на шкафах.
  for (const z of [-27.4, -16.4]) for (const s of [-1, 1]) icicles(b, 46, 16, 56, 26.02, z + s * 0.3, 0.62, 90 + z * s); icicles(b, 40, 20.4, 51.6, 21.06, -31.84, 0.46, 7); icicles(b, 12, 58, 73, 22.98, -8.6, 0.5, 8); icicles(b, 12, 58, 73, 22.98, -23.6, 0.5, 9);
  for (const [x, z, w, d, h] of [[16.4, -35.2, 3.4, 2.2, 0.8], [55.8, -9.2, 3, 2.6, 0.7], [16, -26.6, 1.8, 3.6, 0.5], [43.6, -8.9, 2.4, 1.6, 0.42], [56.4, -24, 1.4, 5, 0.5], [35.4, -35.4, 3.4, 1.4, 0.5], [58, -22.6, 2, 2.6, 0.6], [73.2, -22.8, 2, 2.4, 0.66], [23, -8.8, 1.6, 1.8, 0.5], [71.4, -8.9, 4, 1.6, 0.5]] as const) b.add(F.puff(w, h * 2, d, 2.3, 4), '#e9f6ff', x, Y.cold, z, { f: 'soft' });
  // Корона колонны: сюда сходятся стволы со всей шахты, под ней — форсунки хладагента.
  b.cyl(4.4, 3.4, 0.9, C.frame, ARENA.x, 24.45, ARENA.z, { seg: 24, c: 0.1 }); b.cyl(3.5, 4.3, 2.1, C.dark, ARENA.x, 25.95, ARENA.z, { seg: 24, c: 0.14 }); b.lamp(F.cyl(4.46, 4.46, 0.12, 32, 0), C.pink, 3, ARENA.x, 24.92, ARENA.z); b.cyl(1.4, 2.6, 2.2, C.frame, ARENA.x, 28.1, ARENA.z, { seg: 16, c: 0.1 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.box(0.5, 1.5, 0.5, i % 3 ? C.steel : C.amber, ARENA.x + Math.cos(a) * 3.95, 25.95, ARENA.z + Math.sin(a) * 3.95, { r: [0, -a, 0], c: 0.08, f: 'metal' }); }
  for (let i = 0; i < 7; i++) { const a = [2.7, 1.05, 4.6, 5.5, 2.1, 0.35, 3.4][i]!; b.cyl(0.95, 0.95, 0.7, C.amber, ARENA.x + Math.cos(a) * 3.3, 27.1, ARENA.z + Math.sin(a) * 3.3, { r: [0, -a, Math.PI / 2], seg: 14, c: 0.06 }); }
  const g = instantiate(b.bake()); g.name = 'cables-structures';
  return g;
}

/** Лампы на струнах и столбы света под ними: место, цвет, длина струны, высота столба. */
const LAMPS: readonly (readonly [number, number, number, string, number, number])[] = [[-82, 24, 34, '#dfe9ff', 12, 6], [-90, 16, 11, C.cyan, 14, 6], [-92, 16.4, 20.6, '#dfe9ff', 14, 6.4], [-83, 16.3, 35, '#ffd9a0', 1, 6.2], [-5, 11.4, 35, '#dfe9ff', 20, 6.4], [-11.4, 9.6, 30, C.pink, 22, 4.6], [58, 7.8, 38, '#ffd9a0', 2.6, 5.8], [77.6, 9, 36, C.pink, 1.6, 5.4], [67, 23, 11, '#dfe9ff', 12, 5], [75, 22.4, 14, C.lime, 12, 4.4], [-37, 19, -18, C.cyan, 14, 7], [-67, 19, -18, C.cyan, 14, 7], [50, 25.6, -14, '#dff4ff', 1.2, 7.4], [36, 25.6, -30, '#dff4ff', 1.2, 4], [22, 25.6, -27, '#dff4ff', 1.2, 7.4], [65, 22.4, -16, '#dff4ff', 0.6, 4.4]];
function shafts(): THREE.Mesh {
  const pos: number[] = [], col: number[] = [], own: number[] = [], idx: number[] = [], c = new THREE.Color(), N = 18;
  for (const [x, y, z, color, , h] of LAMPS) { c.set(color); const o = pos.length / 3; for (const [q, R, a] of [[0, 0.5, 0.13], [1, 0.5 + h * 0.34, 0]] as const) for (let i = 0; i <= N; i++) { const t = (i / N) * 6.2832; pos.push(x + Math.cos(t) * R, y - 0.12 - q * h, z + Math.sin(t) * R); col.push(c.r * a, c.g * a, c.b * a); own.push(x, z, 0.5 + h * 0.34); } for (let i = 0; i < N; i++) idx.push(o + i, o + i + 1, o + N + 1 + i, o + i + 1, o + N + 2 + i, o + N + 1 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 3)); g.setIndex(idx); g.computeVertexNormals();
  // Стоящему внутри столба его стенки не нужны: они легли бы плёнкой на полэкрана. Ребром к взгляду столб гаснет: видна середина, а не силуэт ведра.
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexColors: true, vertexShader: 'attribute vec3 aOwn; varying vec3 vC, vN, vV; void main() { vC = color * smoothstep(aOwn.z * 1.05, aOwn.z * 2., distance(cameraPosition.xz, aOwn.xy)); vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vC, vN, vV; void main() { float k = pow(abs(dot(normalize(vN), normalize(vV))), 1.5) * smoothstep(.6, 3., length(vV)); gl_FragColor = vec4(vC * k, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.name = 'cables-shafts'; m.matrixAutoUpdate = false; m.renderOrder = 4; return m;
}

/** Косы кабелей: стволы из-под полов в туман, провисы между башнями, пучки вдоль стен. */
function harness(): Wire[] {
  const out: Wire[] = [], r = seeded(4096);
  const pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  for (const [x0, z0, x1, z1, y, t] of FLOORS) {
    // Под приёмником пусковая, под верхними ярусами башни — нижние: стволы прошли бы сквозь людей.
    if (y === Y.plaza && x0 === -89 || y === Y.ring || y === Y.top && x0 === 56) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, low = y - t - 0.6, n = 3 + Math.round(((x1 - x0) * (z1 - z0)) / 120);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, sx = cx + Math.cos(a) * 0.8, sz = cz + Math.sin(a) * 0.6, k = 1.5 + r() * 5, big = i < 2; out.push({ pts: [[sx, low, sz], [sx + Math.cos(a) * k * 0.5, low - 2.4, sz + Math.sin(a) * k * 0.5], [sx + Math.cos(a + 0.6) * k, low - 11, sz + Math.sin(a + 0.6) * k], [sx + Math.cos(a + 1.2) * k * 1.4, low - 34, sz + Math.sin(a + 1.2) * k * 1.4]], r: big ? 0.42 + r() * 0.26 : 0.12 + r() * 0.12, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.12 + r() * 0.2, seg: 14, rad: big ? 9 : 6 }); }
  }
  // Стволы толщиной с дерево между башнями каньона и за ним.
  const sag = (a: P, b: P, s: number, rr: number, glow = pick(GLOW)) => out.push({ pts: hang(a, b, s), r: rr, color: pick(BUNDLE), glow, speed: 0.1 + r() * 0.22, seg: 18, rad: rr > 0.4 ? 10 : 7 });
  for (const [a, b, s, w] of [
    [[-62, 24, 23], [-51, 18, 22], 2.4, 0.5], [[-41, 17, 22], [-31, 22, 23], 2.6, 0.62], [[-21, 23, 23], [-14, 17, 42], 2, 0.4], [[-60, 27, 42.6], [-41, 19, 21], 3.4, 0.7], [[-46, 20.6, 43.4], [-30, 24, 24], 2.6, 0.5], [[-75, 26, 42.6], [-70, 25, 24], 2.4, 0.55], [[4, 18, 43], [12, 21, 24], 2.6, 0.5], [[21, 21, 24], [36, 26, 43.6], 3, 0.66], [[20, 20, 42.6], [33, 28, 23], 3.4, 0.44], [[42, 28, 22], [50, 26, 42], 2, 0.6],
    [[-81, 22.6, 20], [-98, 23, 14], 3, 0.42], [[-75, 23.6, 21], [-62, 26, 22], 2.6, 0.6], [[58, 17, 5], [42, 27, 20], 3, 0.5], [[83, 30, 20], [84, 26, 42], 3, 0.6],
    // К арене: пучки, по которым «прод» питается со всей шахты. Висят выше головы червя, чтобы не резать вид.
[[-55, 27, -20], [-150, 48, 12], 5, 0.75], [[-49, 27, -15], [-28, 46, 98], 5, 0.8], [[-51, 27.6, -21], [-46, 50, -110], 4, 0.6], [[-48.6, 27, -19], [40, 50, -92], 5, 0.7], [[-54, 27, -15], [-108, 50, 84], 5, 0.6], [[-48.6, 27, -17], [66, 52, 6], 6, 0.55], [[-55.4, 27, -18], [-140, 54, -70], 5, 0.65],
  ] as const) sag(a, b, s, w);
  // Мелкие провода россыпью поверх стволов: каждый натянут между двумя настоящими башнями. Левый и правый край, грань, верх.
  const north = [[-71, -62, 25, 27], [-51, -41, 24, 20], [-31, -21, 25.4, 25], [12, 21, 25.6, 22], [33, 42, 24.6, 30]] as const, south = [[-75, -60, 42.4, 30], [-60, -46, 43.4, 22], [-46, -30, 42.2, 33], [-30, -14, 43.4, 24], [-14, 4, 42, 19], [4, 20, 43.2, 28], [20, 36, 42.4, 21], [36, 50, 43.6, 31]] as const;
  for (let made = 0; made < 40;) {
    const a = pick(north), b = pick(south), x0 = a[0] + 0.6 + r() * (a[1] - a[0] - 1.2), x1 = b[0] + 0.6 + r() * (b[1] - b[0] - 1.2); if (Math.abs(x1 - x0) > 20) continue;
    const y0 = 13 + r() * (a[3] - 14), y1 = 14 + r() * (b[3] - 15); made++; sag([x0, y0, a[2]], [x1, y1, b[2]], 0.8 + r() * Math.min(3, Math.min(y0, y1) - 12), 0.05 + r() * 0.09);
  }
  // Косы вдоль башен: спускаются стеной.
  for (const [x, z, top, s] of [[-66, 25.2, 26, 1], [-46, 24.2, 19, 1], [-26, 25.6, 24, 1], [16, 25.8, 21, 1], [38, 24.8, 29, 1], [-68, 42.2, 29, -1], [-38, 42, 32, -1], [-53, 43.2, 21, -1], [27, 42.2, 20, -1], [44, 43.4, 30, -1], [-91.7, 27.8, 21, -1], [-78, 16.8, 24, -1]] as const) for (let i = 0; i < 6; i++) { const X = x + (i - 2.5) * 0.52; out.push({ pts: [[X, top, z - s * 0.3], [X + 0.2, top - 3, z + s * 0.1], [X + Math.sin(i * 2.1) * 0.9, top - 12, z + s * 0.14], [X - Math.sin(i) * 0.7, top - 24, z + s * 0.12], [X, top - 48, z + s * 0.3]], r: 0.1 + (i % 3) * 0.07, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.2 + r() * 0.25, seg: 18, rad: 6 }); }
  // Пучки по стенам комнат: сверху вниз, у пола разбегаются.
  for (const [x, z, nx, nz, top, floor] of [[-88.8, 39.6, 1, 0, 21.6, Y.plaza], [-75.6, 41.8, 0, -1, 27, Y.plaza], [-90.6, 41.8, 0, -1, 17.4, Y.fork], [-86.6, 41.8, 0, -1, 17.4, Y.fork], [-76.2, 41.8, 0, -1, 17.4, Y.fork], [-97.8, 10.4, 1, 0, 24, Y.fork], [-97.8, 27, 1, 0, 24, 13.4], [-13.2, 41.8, 0, -1, 19, Y.desk], [2.8, 41.8, 0, -1, 19, Y.desk], [56, 41.8, 0, -1, 17, Y.base], [82.8, 36.8, -1, 0, 26, Y.south], [82.8, 27.5, -1, 0, 26, Y.south], [82.8, 15.6, -1, 0, 26, Y.east], [57.6, 8.2, 0, 1, 17.4, Y.ledge]] as const) for (let i = 0; i < 6; i++) {
    const o = (i - 2.5) * 0.26, tx = nz ? o : 0, tz = nx ? o : 0, w = Math.sin(i * 2.1) * 0.24, run = 0.7 + ((i * 7) % 5) * 0.42, R = 0.055 + (i % 3) * 0.035;
    out.push({ pts: [[x + tx, top, z + tz], [x + tx * 1.3 + nx * 0.1, top - (top - floor) * 0.4, z + tz * 1.3 + nz * 0.1], [x + tx * 0.8 + w * (nz ? 1 : 0) + nx * 0.12, floor + 0.7, z + tz * 0.8 + w * (nx ? 1 : 0) + nz * 0.12], [x + tx * 1.6 + nx * 0.34, floor + R, z + tz * 1.6 + nz * 0.34], [x + tx * 3 + nx * run, floor + R, z + tz * 3 + nz * run]], r: R, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.3 + r() * 0.3, seg: 15, rad: 6 });
  }
  // По полу: питание к кнопкам и терминалам.
  const floorRun = (y: number, pts: readonly (readonly [number, number])[], n = 2) => { for (let i = 0; i < n; i++) { const R = 0.045 + i * 0.02; out.push({ pts: pts.map(([x, z], k): P => [x + Math.sin(k * 2.3 + i * 1.7) * 0.22, y + R, z + Math.cos(k * 1.9 + i * 2.1) * 0.22]), r: R, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.45, seg: pts.length * 5, rad: 6 }); } };
  floorRun(Y.plaza, [[-88.8, 31], [-86, 29.2], [-82.6, 28.4], [-80.3, 28.8]]); floorRun(Y.plaza, [[-88.6, 40], [-85.4, 38.8], [-84.4, 40]]); floorRun(Y.fork, [[-97.8, 19], [-94, 18.2], [-90.8, 12.6], [-84.6, 10.4]], 3); floorRun(Y.fork, [[-88.6, 37], [-85, 38.6], [-81, 40.8]]);
  floorRun(Y.desk, [[-5, 38.4], [-6.4, 36.2], [-7.2, 32.2], [-6.6, 30.6]], 3); floorRun(Y.desk, [[3, 41.4], [0.6, 38.6], [-4.6, 38.2]]); floorRun(Y.base, [[56, 41.4], [57.2, 37], [55.4, 31.6], [56, 23.4]], 3); floorRun(Y.south, [[82.6, 37.2], [80.4, 36.2], [81.4, 35.2]]); floorRun(Y.east, [[82.6, 16], [80.2, 15], [81.4, 13.8]]); floorRun(Y.ledge, [[57.6, 8.6], [55, 10.4], [53.4, 13]], 3);
  // Колонна арены опутана корнями.
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, R = 4.5; out.push({ pts: [0, 1, 2, 3, 4, 5, 6].map((n): P => { const k = Math.max(0, n - 1), q = n ? R + k * k * 0.16 : 2.2; return [ARENA.x + Math.cos(a + k * 0.32) * q, n ? 8 - k * 7.4 : 9.4, ARENA.z + Math.sin(a + k * 0.32) * q]; }), r: 0.26 + (i % 4) * 0.13, color: pick(BUNDLE), glow: i % 2 ? C.lime : C.amber, speed: 0.16, seg: 20, rad: 8 }); }
  return out;
}
function seeded(seed: number): () => number { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

const N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2;
const SIGNS: readonly Sign[] = [
  { name: 'title', x: -82, y: 23.6, z: 41.9, w: 12.6, yaw: N, bad: 1 }, { name: 'account', x: -85.6, y: 20.2, z: 41.9, w: 4.4, yaw: N }, { name: 'sorry', x: -78.4, y: 19.7, z: 41.9, w: 2, yaw: N, tilt: 0.06 },
  { name: 'red', x: -81.3, y: 15.4, z: 28.45, w: 4.4, yaw: 0 }, { name: 'thisway', x: -86.6, y: 14.6, z: 27.95, w: 2.8, yaw: N }, { name: 'bugs', x: -97.95, y: 15.6, z: 24, w: 1.5, yaw: E, bad: 1 }, { name: 'admin', x: -91.8, y: 11.9, z: 27.55, w: 1.5, yaw: N, tilt: -0.05 },
  { name: 'jump', x: -64.6, y: 12.8, z: 25.1, w: 3.4, yaw: 0 }, { name: 'duck', x: -48.6, y: 11.4, z: 24.1, w: 3.4, yaw: 0 }, { name: 'swap', x: -34.6, y: 11.2, z: 42.1, w: 3.8, yaw: N }, { name: 'jump', x: -63.4, y: 12.6, z: 42.3, w: 3.2, yaw: N }, { name: 'duck', x: -44.4, y: 11, z: 42.1, w: 3.2, yaw: N },
  { name: 'support', x: -5, y: 11.6, z: 41.9, w: 9, yaw: N, bad: 1 }, { name: 'days', x: -11.4, y: 7.9, z: 41.9, w: 3, yaw: N },
  { name: 'duck', x: 13, y: 11.4, z: 25.7, w: 3.2, yaw: 0 }, { name: 'gap', x: 17.6, y: 11.6, z: 43.1, w: 3.8, yaw: N }, { name: 'jump', x: 36.4, y: 9.4, z: 24.7, w: 3.2, yaw: 0 }, { name: 'swap', x: 34, y: 9.6, z: 42.3, w: 3.4, yaw: N },
  { name: 'fans', x: 59.5, y: 6.4, z: 41.9, w: 6.6, yaw: N }, { name: 'phase1', x: 53.1, y: 10.4, z: 8.05, w: 2.2, yaw: 0 }, { name: 'phase2', x: 82.9, y: 6.6, z: 38.4, w: 2.4, yaw: W }, { name: 'phase3', x: 82.9, y: 8.6, z: 16.6, w: 2.4, yaw: W }, { name: 'phase1', x: 60.95, y: 4.6, z: 27.9, w: 1.8, yaw: 0 },
  { name: 'cold', x: 67, y: 24.8, z: -7.55, w: 8.2, yaw: 0, bad: 1 }, { name: 'cold', x: 30, y: 25.8, z: -7.55, w: 12, yaw: 0 }, { name: 'account', x: 73.95, y: 21.9, z: -16, w: 3, yaw: W },
  ...([[3.05, 0, E], [0, 3.05, 0], [-3.05, 0, W], [0, -3.05, N]] as const).map(([x, z, yaw]): Sign => ({ name: 'dontoff', x: ARENA.x + x, y: 16.4, z: ARENA.z + z, w: 4.4, yaw })),
  // На полу: куда идти, где стоять и чей это склеп.
  { name: 'crest', x: -83.2, y: Y.plaza + 0.02, z: 34, w: 5.6, yaw: W, flat: true }, { name: 'arrow', x: -78.6, y: Y.plaza + 0.02, z: 30.6, w: 1.5, yaw: -0.4, flat: true }, { name: 'edge', x: -76.2, y: Y.plaza + 0.02, z: 33.4, w: 4, yaw: W, flat: true },
  { name: 'arrow', x: -87, y: Y.fork + 0.02, z: 25.6, w: 1.7, yaw: N, flat: true }, { name: 'arrow', x: -87, y: Y.fork + 0.02, z: 22.8, w: 1.5, yaw: N, flat: true }, { name: 'edge', x: -84.2, y: Y.fork + 0.02, z: 16.8, w: 3.6, yaw: W, flat: true },
  ...[31.8, 35.2, 38.6].map((z): Sign => ({ name: 'arrow', x: -80.6, y: Y.fork + 0.02, z, w: 1.6, yaw: W, flat: true })),
  { name: 'line', x: -2.6, y: Y.desk + 0.02, z: 32.6, w: 1.7, yaw: 0, flat: true }, { name: 'crest', x: -10.4, y: Y.desk + 0.02, z: 34.6, w: 4, yaw: W, flat: true }, { name: 'arrow', x: 1.2, y: Y.desk + 0.02, z: 34, w: 1.6, yaw: W, flat: true },
  { name: 'arrow', x: 58, y: Y.base + 0.02, z: 31, w: 1.6, yaw: 0.35, flat: true }, { name: 'arrow', x: 64.4, y: Y.base + 0.02, z: 35, w: 1.5, yaw: W, flat: true }, { name: 'edge', x: 63, y: Y.base + 0.02, z: 28.9, w: 3.8, yaw: 0, flat: true }, { name: 'arrow', x: 60.4, y: Y.ledge + 0.02, z: 14.4, w: 1.4, yaw: W, flat: true },
  { name: 'crest', x: 68, y: Y.top + 0.02, z: 10.4, w: 6, yaw: 0, flat: true }, { name: 'arrow', x: 67, y: Y.top + 0.02, z: 2.6, w: 1.6, yaw: 0, flat: true }, { name: 'arrow', x: 67, y: Y.top + 0.02, z: -4.4, w: 1.6, yaw: 0, flat: true },
  { name: 'arrow', x: 60.4, y: Y.cold + 0.02, z: -16, w: 1.6, yaw: E, flat: true }, { name: 'arrow', x: 20.4, y: Y.cold + 0.02, z: -22.3, w: 1.8, yaw: E, flat: true }, { name: 'arrow', x: 10.6, y: Y.cold + 0.02, z: -22, w: 1.6, yaw: E, flat: true },
  { name: 'prod', x: ARENA.x + 3.06, y: 21, z: ARENA.z, w: 4.6, yaw: E, bad: 1 }, { name: 'prod', x: ARENA.x, y: 21, z: ARENA.z + 3.06, w: 4.6, yaw: 0, bad: 1 }, { name: 'prod', x: ARENA.x - 3.06, y: 21, z: ARENA.z, w: 4.6, yaw: W, bad: 1 }, { name: 'prod', x: ARENA.x, y: 21, z: ARENA.z - 3.06, w: 4.6, yaw: N, bad: 1 },
];

export function cablesDecor(): Decor {
  wakeSkins();
  return {
    statics: structures(), extra: [wires(harness()), signs(SIGNS), shafts()],
    update(_dt, t) { shaftClock.value = t; tickSkins(t); },
  };
}
