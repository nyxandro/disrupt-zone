/** Предметы леса: габариты, прочность и расстановка. Лицевая сторона смотрит в +Z. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { PropDef } from '../../../props';
import { ISLES, KEEP } from './land';
import { toPath } from './plan';
import { ARENA, H, HOPS, HOUSE, HOUSES } from './spots';

const p = (w: number, h: number, d: number, boxes?: PropDef['boxes']): PropDef => ({ size: [w, h, d], solid: true, boxes });
const ghost = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false });
const post = (r: number, h: number): PropDef['boxes'] => [[-r, 0, -r, r, h, r]];
const { half: A, wall: W, high: T, door: D, doorHigh: DH } = HOUSE;

export const SLOP_PROPS = {
  tree: p(6, 8.4, 6, post(0.42, 6)), treeBig: p(9, 14, 9, post(0.85, 9)), treeSmall: p(3, 3.8, 3, post(0.24, 2.6)),
  shroomBig: p(5, 6.4, 5, post(0.5, 5)), shrooms: ghost(1.7, 1, 1.7), sprouts: ghost(1.5, 1.2, 1.5),
  clock: p(2.6, 2.5, 1.6, [[-0.25, 0, -0.25, 0.25, 2.2, 0.25]]), loaf: p(1.9, 1.05, 1.25), fruit: p(3.4, 4.2, 3.4, post(0.28, 3)),
  sign: p(1.9, 2.5, 0.3, [[-0.1, 0, -0.1, 0.1, 2.3, 0.1]]), arch: p(8, 6, 1.4, [[-3.6, 0, -0.5, -2.6, 4.2, 0.5], [2.6, 0, -0.5, 3.6, 4.2, 0.5]]),
  house: p(5.6, 7, 5.6, [
    [-A, 0, -A, A, T, -A + W], [-A, 0, -A + W, -A + W, T, A], [A - W, 0, -A + W, A, T, A],
    [-A + W, 0, A - W, -D, T, A], [D, 0, A - W, A - W, T, A], [-D, DH, A - W, D, T, A], [-A, T, -A, A, T + 0.3, A],
  ]),
  stump: p(1.4, 0.8, 1.4), lamp: p(1.2, 3, 1.2, post(0.14, 2.4)),
  stairs: p(1.8, 3.2, 3.9, [0, 1, 2, 3, 4, 5].map((i) => [-0.9, 0, 1.95 - (i + 1) * 0.65, 0.9, 0.4 * (i + 1), 1.95 - i * 0.65] as const)),
  bench: p(2.3, 1, 0.8, [[-1.1, 0, -0.35, 1.1, 0.5, 0.35]]), rock: p(2.6, 1.9, 2.2, [[-1.05, 0, -0.85, 1.05, 1.5, 0.85]]),
  column: p(1.9, 8, 1.9, post(0.62, 7.6)), rubble: p(1.9, 1.35, 1.9, post(0.75, 1.25)), slabs: p(2.6, 1.3, 1.1, [[-1.2, 0, -0.4, 1.2, 1.22, 0.4]]),
  idol: ghost(15, 11, 2.4), easel: p(1.7, 2.3, 0.9, [[-0.6, 0, -0.3, 0.6, 1.9, 0.3]]), light: p(1, 3.8, 1, post(0.16, 3.4)),
  bus: p(7.4, 3.2, 2.8, [[-3.5, 0, -1.25, 3.5, 2.7, 1.25]]), well: ghost(15.6, 1.6, 15.6), bridge: ghost(5, 1.6, 5.2),
} satisfies Record<string, PropDef>;
export type SlopProp = keyof typeof SLOP_PROPS;

registerBreakables('slop', {
  treeSmall: movable('plant', 130), fruit: movable('plant', 160), shrooms: movable('plant', 26), sprouts: movable('plant', 26), lamp: movable('glass', 70), light: movable('electronics', 150, 2.7),
  clock: movable('plastic', 130, 0.75, 1.75), loaf: movable('soft', 130, 0.65), sign: movable('wood', 60, 1.65), bench: movable('wood', 130), easel: movable('wood', 90), slabs: movable('stone', 310, 0.95),
  // Укрытия: на арене руки за камнями и обломками прячутся от волны, за остальным — от перестрелок.
  rock: fixed('stone', 550), rubble: fixed('stone', 350), stump: fixed('wood', 210), shroomBig: fixed('plant', 450), bus: fixed('metal', 700), column: fixed('stone', 500), tree: fixed('plant', 400), treeBig: fixed('plant', 600), arch: fixed('wood', 400),
  // По деталям домиков ищут лишний, на мостике точка действия, по лестницам ходят, лицо храма — ворота, колодец — край арены.
  house: proof('wood'), bridge: proof('wood'), stairs: proof('wood'), idol: proof('stone'), well: proof('stone'),
} satisfies Record<SlopProp, Breakable>);

type Put = readonly [kind: SlopProp, x: number, z: number, o?: { y?: number; rot?: 0 | 1 | 2 | 3; yaw?: number; v?: number }];
const on = (y: number, list: readonly Put[]): PropPlacement[] => list.map(([kind, x, z, o = {}]) => ({ kind: `slop:${kind}`, x, y: o.y ?? y, z, rot: o.rot, yaw: o.yaw, variant: o.v }));

/** Ориентиры и шутки, поставленные руками. */
const FIXED: PropPlacement[] = [
  ...on(H.edge, [
    ['arch', 0, 74.6], ['sign', 3.6, 82, { yaw: -0.35, v: 0 }], ['loaf', -5.4, 79.5, { rot: 1, v: 0 }], ['clock', 6.2, 77.4, { rot: 3, v: 0 }], ['treeBig', -9.5, 83.5, { v: 0 }], ['treeBig', 10, 84.5, { v: 1 }],
    ['shroomBig', -7.4, 74.6, { v: 0 }], ['bench', 5.2, 87, { rot: 2 }], ['easel', -3.6, 87.4, { rot: 2, v: 0 }], ['lamp', 2.7, 77.2, { v: 0 }], ['lamp', -2.8, 72.6, { v: 1 }],
  ]),
  ...on(H.shelf, [
    ['treeBig', -13, 62.5, { v: 2 }], ['stairs', -5.4, 63.4, { rot: 1 }], ['fruit', 4.6, 53.2, { v: 0 }], ['clock', -10, 56, { y: H.shelf + 0.8, v: 1 }], ['sign', 9.2, 59.6, { yaw: 0.5, v: 1 }], ['stump', 3.4, 62.2], ['loaf', 11, 53.8, { v: 1, rot: 2 }], ['rock', -3.4, 55.2, { v: 0 }],
  ]),
  ...on(H.stoneA, [['sign', 21.2, 47.8, { yaw: 0.6, v: 2 }], ['treeSmall', 37.8, 54.8, { v: 1 }], ['loaf', 38, 51.4, { rot: 3, v: 2 }]]),
  ...on(H.cat, [
    ['treeBig', 25.6, 26.8, { v: 0 }], ['fruit', 11.5, 33, { v: 1 }], ['stairs', 24, 24.6, { rot: 3 }], ['sign', 4.4, 28.2, { yaw: 0.9, v: 3 }], ['stump', 14.6, 23.4], ['shroomBig', 9.4, 19.4, { v: 1 }], ['rock', 17.4, 31.6, { v: 1 }], ['rock', 8.6, 28.2, { v: 2 }], ['easel', 20.4, 33.6, { rot: 0, v: 1 }], ['lamp', 3, 21, { v: 2 }], ['bridge', -1.5, 24, { rot: 1 }],
  ]),
  ...HOUSES.map((h): PropPlacement => ({ kind: 'slop:house', x: h.x, y: H.houses, z: h.z, rot: h.rot })),
  ...on(H.houses, [
    ['sign', -6.4, 27, { yaw: -1.1, v: 4 }], ['fruit', -17.4, 28, { v: 2 }], ['stump', -28, 25.6], ['bench', -29.4, 17, { rot: 1 }], ['easel', -18.2, 15.4, { rot: 2, v: 1 }], ['loaf', -16, 24.6, { rot: 3, v: 3 }], ['lamp', -24.5, 25.2, { v: 0 }], ['lamp', -17.6, 18.8, { v: 1 }],
    ['treeBig', -35, 30, { v: 1 }], ['treeBig', -34, 13, { v: 2 }], ['shroomBig', -18.6, 9.2, { v: 2 }], ['easel', -8, 19.4, { rot: 1, v: 2 }],
  ]),
  ...on(H.bank, [['sign', -30.6, -8.6, { yaw: 0.4, v: 5 }], ['treeBig', -34, -5, { v: 0 }], ['bench', -29.6, -0.6, { rot: 2 }], ['rock', -23.4, -2.6, { v: 0 }], ['lamp', -21.6, -9.8, { v: 2 }]]),
  ...on(H.rockA, [['lamp', -10.6, -16.4, { v: 0 }], ['rock', -8.6, -16.2, { v: 1, yaw: 0 }]]),
  ...on(H.rockB, [['rock', 9.4, -15.4, { v: 2 }], ['lamp', 11, -17.4, { v: 1 }], ['treeSmall', 5.4, -14.4, { v: 2 }]]),
  ...on(H.far, [['bus', 3.2, -38.4, { rot: 0 }], ['light', 6.6, -40.4, { v: 0 }], ['light', 12.4, -40.2, { v: 1 }], ['treeBig', 19.6, -33, { v: 1 }], ['rock', 5.4, -32.8, { v: 0 }], ['rock', 13.4, -33.6, { v: 1 }], ['sign', 12.2, -30.6, { yaw: -0.5, v: 6 }], ['shroomBig', -1, -34, { v: 0 }]]),
  ...on(H.temple, [
    ['idol', 9, -71.9], ['column', 0.4, -52.2, { v: 0 }], ['column', 17.6, -52.2, { v: 1 }], ['column', 0.4, -69, { v: 1 }], ['column', 17.6, -69, { v: 0 }], ['column', 0.2, -60.5, { v: 2 }], ['column', 17.8, -60.5, { v: 2 }],
    ['slabs', 6.4, -51, { v: 0 }], ['slabs', 11.8, -51.4, { v: 1 }], ['slabs', 5.8, -69.4, { v: 2 }], ['slabs', 12.4, -69.2, { v: 0 }], ['rubble', 2.2, -56.4, { v: 0 }], ['rubble', 15.8, -64.8, { v: 1 }], ['rubble', 2.2, -64.6, { v: 1 }], ['rubble', 15.9, -56.2, { v: 0 }],
    ['light', 13.6, -74.6, { v: 2 }], ['sign', 4.9, -75.4, { yaw: 0.3, v: 7 }],
  ]),
  ...on(H.arena, [['well', ARENA.x, ARENA.z], ...[0, 1, 2, 3, 4, 5].map((i): Put => { const a = 0.55 + (i * Math.PI) / 3; return [i % 2 ? 'rubble' : 'rock', ARENA.x + Math.sin(a) * 10.2, ARENA.z + Math.cos(a) * 10.2, { v: i }]; })]),
];

/** Что растёт само: вид, вес, сколько места занимает. */
const WILD: readonly (readonly [SlopProp, number, number, number])[] = [['tree', 5, 1.5, 5], ['treeSmall', 3, 1.1, 4], ['shroomBig', 1.6, 1.5, 3], ['shrooms', 3.4, 0.95, 4], ['sprouts', 2.8, 0.9, 3], ['rock', 0.7, 1.3, 3]];
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** Чаща: растения садятся вдоль края островов, подальше от тропинок, механизмов и друг от друга. */
function wild(): PropPlacement[] {
  const out: PropPlacement[] = [], total = WILD.reduce((n, w) => n + w[1], 0);
  const busy: [number, number, number][] = [...FIXED.map((q): [number, number, number] => { const d: PropDef = SLOP_PROPS[q.kind.slice(5) as SlopProp]; return [q.x, q.z, d.boxes && q.kind !== 'slop:house' ? Math.max(1, Math.min(2.4, d.size[0] * 0.3)) : Math.max(d.size[0], d.size[2]) * 0.55]; }), ...KEEP.map((k): [number, number, number] => [...k])];
  const arena = { id: 'arena', y: H.arena, seed: 14, blobs: [[ARENA.x, ARENA.z, ARENA.out, ARENA.out]] as const, ways: [] as const };
  for (const o of [...ISLES, arena]) {
    const r = rng(o.seed * 7919 + 13), area = o.blobs.reduce((s, b) => s + b[2] * b[3] * 3.14, 0);
    for (let n = 0; n < area * 1.1; n++) {
      const b = o.blobs[Math.floor(r() * o.blobs.length)], a = r() * 6.283, d = Math.sqrt(0.45 + r() * 0.55), x = b[0] + Math.cos(a) * b[2] * d * 0.93, z = b[1] + Math.sin(a) * b[3] * d * 0.93;
      let pick = r() * total, w = WILD[0];
      for (const q of WILD) { pick -= q[1]; if (pick <= 0) { w = q; break; } }
      const [kind, , room, variants] = w, solid = SLOP_PROPS[kind].solid, v = Math.floor(r() * variants), yaw = r() * 6.283;
      // Край: деревья стоят не ближе метра от обрыва, иначе ствол висел бы в воздухе.
      const deep = (m: number) => o.blobs.some((q) => ((x - q[0]) / (q[2] - m)) ** 2 + ((z - q[1]) / (q[3] - m)) ** 2 < 0.93);
      if (!deep(solid ? 1.1 : 0.6) || (o.id === 'arena' && (Math.hypot(x - ARENA.x, z - ARENA.z) < 16.6 || solid && kind !== 'treeSmall'))) continue;
      if (o.ways.some((q) => toPath(x, z, q) < 1.5 + room * 0.6) || busy.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + room)) continue;
      if (Math.abs(x + 1.8) < 1.6 && z > 15 && z < 33) continue;
      busy.push([x, z, room]);
      out.push({ kind: `slop:${kind}`, x: Math.round(x * 100) / 100, y: o.y, z: Math.round(z * 100) / 100, variant: v, ...(solid ? { rot: Math.floor(yaw) % 4 as 0 | 1 | 2 | 3 } : { yaw: Math.round(yaw * 100) / 100 }) });
    }
  }
  return out;
}

/** Все предметы карты. Звать, когда KEEP уже заполнен. */
export function slopPlacements(): PropPlacement[] {
  for (const h of HOPS) KEEP.push([h.x, h.z, 2.2]);
  return [...FIXED, ...wild()];
}
