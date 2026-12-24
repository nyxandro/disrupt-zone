/** Украшения шахты, которых нет в столкновениях: косы кабелей, подпорки под полами, вывески. Места взяты из плана уровня. */
import * as THREE from 'three';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import type { Decor } from '../../../world/looks/types';
import { ARENA, DECKS, Y } from '../../../../shared/story/levels/cables/spots';
import { hang, wires, type Wire } from './wires';
import { shaftClock } from './shaft';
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
  for (const [x, y, z, c, len] of [[-82, 24, 34, '#dfe9ff', 12], [-90, 16, 11, C.cyan, 14], [-92, 16.4, 20.6, '#dfe9ff', 14], [-83, 16.3, 35, '#dfe9ff', 1], [-5, 11.4, 35, '#dfe9ff', 20], [58, 7.8, 38, '#dfe9ff', 2.6], [67, 23, 11, '#dfe9ff', 12], [-37, 19, -18, C.cyan, 14], [-67, 19, -18, C.cyan, 14]] as const) lamp(x, y, z, c, len);
  // Щитки и трубки вдоль башни у развязки, ребро воздуховода, хомуты.
  for (let i = 0; i < 4; i++) b.box(0.22, 3.1, 4.12, C.steel, -97.6 + i * 3.3, 23.35, 34, { c: 0.02, f: 'metal' });
  for (const x of [-87.6]) { b.box(0.3, 3.5, 0.3, C.pink, x, 23.35, 31.9, { c: 0.05 }); b.box(0.3, 3.5, 0.3, C.pink, x, 23.35, 36.1, { c: 0.05 }); b.box(0.3, 0.3, 4.5, C.pink, x, 25.1, 34, { c: 0.05 }); b.box(0.3, 0.3, 4.5, C.pink, x, 21.6, 34, { c: 0.05 }); }
  const g = instantiate(b.bake()); g.name = 'cables-structures';
  return g;
}

/** Косы кабелей: стволы из-под полов в туман, провисы между башнями, пучки вдоль стен. */
function harness(): Wire[] {
  const out: Wire[] = [], r = seeded(4096);
  const pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  for (const [x0, z0, x1, z1, y, t] of FLOORS) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, low = y - t - 0.6, n = 3 + Math.round(((x1 - x0) * (z1 - z0)) / 120);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, sx = cx + Math.cos(a) * 0.8, sz = cz + Math.sin(a) * 0.6, k = 1.5 + r() * 5, big = i < 2; out.push({ pts: [[sx, low, sz], [sx + Math.cos(a) * k * 0.5, low - 2.4, sz + Math.sin(a) * k * 0.5], [sx + Math.cos(a + 0.6) * k, low - 11, sz + Math.sin(a + 0.6) * k], [sx + Math.cos(a + 1.2) * k * 1.4, low - 34, sz + Math.sin(a + 1.2) * k * 1.4]], r: big ? 0.42 + r() * 0.26 : 0.12 + r() * 0.12, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.12 + r() * 0.2, seg: 14, rad: big ? 9 : 6 }); }
  }
  // Стволы толщиной с дерево между башнями каньона и за ним.
  const sag = (a: P, b: P, s: number, rr: number, glow = pick(GLOW)) => out.push({ pts: hang(a, b, s), r: rr, color: pick(BUNDLE), glow, speed: 0.1 + r() * 0.22, seg: 18, rad: rr > 0.4 ? 10 : 7 });
  for (const [a, b, s, w] of [
    [[-62, 24, 23], [-51, 18, 22], 2.4, 0.5], [[-41, 17, 22], [-31, 22, 23], 2.6, 0.62], [[-21, 23, 23], [-14, 17, 42], 2, 0.4], [[-60, 27, 42.6], [-41, 19, 21], 3.4, 0.7], [[-46, 20.6, 43.4], [-30, 24, 24], 2.6, 0.5], [[-75, 26, 42.6], [-70, 25, 24], 2.4, 0.55], [[4, 18, 43], [12, 21, 24], 2.6, 0.5], [[21, 21, 24], [36, 26, 43.6], 3, 0.66], [[20, 20, 42.6], [33, 28, 23], 3.4, 0.44], [[42, 28, 22], [50, 26, 42], 2, 0.6],
    [[-81, 22.6, 20], [-98, 23, 14], 3, 0.42], [[-75, 23.6, 21], [-62, 26, 22], 2.6, 0.6], [[58, 17, 5], [42, 27, 20], 3, 0.5], [[83, 30, 20], [84, 26, 42], 3, 0.6],
    // К арене: пучки, по которым «прод» питается со всей шахты.
    [[-55, 22, -20], [-88, 20, -8], 5, 0.75], [[-49, 21, -16], [-41, 18, 19], 6, 0.8], [[-51, 23, -21], [-50, 32, -42], 3, 0.6], [[-49, 22.6, -19], [-20, 28, -38], 6, 0.7], [[-54, 20, -15], [-70, 24, 20], 6, 0.6], [[-49, 19, -17], [-14, 15, -6], 5, 0.55], [[-55, 19, -18], [-92, 28, -30], 5, 0.65],
  ] as const) sag(a, b, s, w);
  // Мелкие провода россыпью поверх стволов.
  for (let i = 0; i < 46; i++) { const x = -74 + r() * 122, north = 19 + r() * 5, south = 42.4 + r() * 1.4, y = 13 + r() * 13, half = r() > 0.4; sag([x, y, north], half ? [x + (r() - 0.5) * 16, y + (r() - 0.5) * 5, south] : [x + 9 + r() * 10, y + (r() - 0.5) * 4, north + (r() - 0.5) * 2], 1 + r() * 3.4, 0.05 + r() * 0.09); }
  // Косы вдоль башен: спускаются стеной.
  for (const [x, z, top, s] of [[-66, 25.2, 26, 1], [-46, 24.2, 19, 1], [-26, 25.6, 24, 1], [16, 25.8, 21, 1], [38, 24.8, 29, 1], [-68, 42.2, 29, -1], [-38, 42, 32, -1], [-53, 43.2, 21, -1], [27, 42.2, 20, -1], [44, 43.4, 30, -1], [-90, 27.8, 21, -1], [-78, 16.8, 24, -1]] as const) for (let i = 0; i < 6; i++) { const X = x + (i - 2.5) * 0.52; out.push({ pts: [[X, top, z - s * 0.3], [X + 0.2, top - 3, z + s * 0.1], [X + Math.sin(i * 2.1) * 0.9, top - 12, z + s * 0.14], [X - Math.sin(i) * 0.7, top - 24, z + s * 0.12], [X, top - 48, z + s * 0.3]], r: 0.1 + (i % 3) * 0.07, color: pick(BUNDLE), glow: pick(GLOW), speed: 0.2 + r() * 0.25, seg: 18, rad: 6 }); }
  // Колонна арены опутана корнями.
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, R = 4.5; out.push({ pts: [0, 1, 2, 3, 4, 5].map((k): P => [ARENA.x + Math.cos(a + k * 0.32) * (R + k * k * 0.16), 8 - k * 7.4, ARENA.z + Math.sin(a + k * 0.32) * (R + k * k * 0.16)]), r: 0.26 + (i % 4) * 0.13, color: pick(BUNDLE), glow: i % 2 ? C.lime : C.amber, speed: 0.16, seg: 20, rad: 8 }); }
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
  { name: 'prod', x: ARENA.x + 3.06, y: 21, z: ARENA.z, w: 4.6, yaw: E, bad: 1 }, { name: 'prod', x: ARENA.x, y: 21, z: ARENA.z + 3.06, w: 4.6, yaw: 0, bad: 1 }, { name: 'prod', x: ARENA.x - 3.06, y: 21, z: ARENA.z, w: 4.6, yaw: W, bad: 1 }, { name: 'prod', x: ARENA.x, y: 21, z: ARENA.z - 3.06, w: 4.6, yaw: N, bad: 1 },
];

export function cablesDecor(): Decor {
  wakeSkins();
  return {
    statics: structures(), extra: [wires(harness()), signs(SIGNS)],
    update(_dt, t) { shaftClock.value = t; tickSkins(t); },
  };
}
