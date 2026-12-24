/** Казино-банк целиком: блоки всех залов и механизмы — ворота, люстры, лента сцены, колесо, лазеры. Схема — в layout.ts. */
import type { MapBox, SurfaceMat } from '../../../maps/types';
import type { FlowDef, GateDef, HazardDef, LocalBox, MoverDef } from '../../../sim/machines';
import { Palace, T } from './kit';
import { hall, pitch } from './halls';
import { HALL, LASERS, PILLAR, PILLARS, PIT, PITCH, SAFE, SHAFT, SPIN, TANK, WHEEL } from './layout';
import { lasers, pit, safe, shaft, wheel } from './rooms';

const plan = new Palace();
hall(plan); pitch(plan); lasers(plan); shaft(plan); safe(plan); pit(plan);
plan.merge();
// Кольцо лож собрано из сотен полосок: сращивать их попарно дорого и незачем.
wheel(plan);
/** Над залами никто не ходит: невидимые блоки до самого неба держат ракеты прыгунов и избавляют карту путей от чердаков. */
const SKY = 26;
for (const [x0, y0, z0, x1, z1] of [
  [HALL.x0 - 1, HALL.h, HALL.z0, HALL.x1, HALL.z1 + 1], [PITCH.x0 - 1, PITCH.h, PITCH.z0 - 1, PITCH.x1, PITCH.z1], [WHEEL.x0, WHEEL.h, WHEEL.z0 - 1, WHEEL.x1 + 1, WHEEL.z1],
  [LASERS.x0 - 4, LASERS.h + 0.4, WHEEL.z1 + T, PIT.x0 - T, SHAFT.z0 - T], [SHAFT.x0, SHAFT.h, SHAFT.z0 - T, SHAFT.x1, SHAFT.z1 + 1], [SAFE.x0, SAFE.h + 0.4, SAFE.z0 - T, PIT.x0 - T, SAFE.z1 + 1], [PIT.x0, PIT.h, PIT.z0 - 1, PIT.x1 + 1, PIT.z1 + 1],
] as const) plan.box('clip', x0, y0, z0, x1, SKY, z1);
// Ложи, аквариум и пустоты под балконом тоже закрыты: туда только смотрят.
for (const [x0, y0, z0, x1, y1, z1] of [
  [-1.1, 6, WHEEL.z - 1.1, 1.1, WHEEL.h, WHEEL.z + 1.1], [TANK.x0 - 0.3, TANK.y0, TANK.z0 - 0.4, TANK.x1 - T, HALL.h, TANK.z1 + 0.4], [HALL.x0 + T, 0, HALL.land + 5 + T, HALL.x1 - T, HALL.up - 0.4, HALL.z1 - T], [HALL.stairs[0], 0, HALL.land + 0.4, HALL.stairs[1], HALL.up - 0.4, HALL.land + 5 - T],
] as const) plan.box('clip', x0, y0, z0, x1, y1, z1);
export const BOXES: MapBox[] = plan.boxes;
export const FENCES = plan.fences;

// ───────────────────────── Ворота ─────────────────────────
const g = (id: string, look: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: SurfaceMat = 'vc:gold'): GateDef => ({ id, look, boxes: [{ min: [x0, y0, z0], max: [x1, y1, z1], mat }] });
export const GATES: GateDef[] = [
  g('a_case', 'case', -46.5, 0.98, 25.7, -45.5, 2.1, 26.7),
  g('a_gate', 'laser', HALL.door[0] + 0.12, 0, 3.85, HALL.door[1] - 0.12, 4.88, 4.15),
  g('b_exit', 'slide:РУЛЕТКА:ставки сделаны', -26.12, 0, PITCH.exit[0] + 0.12, -25.88, 3.88, PITCH.exit[1] - 0.12),
  g('c_exit', 'slide:ХРАНИЛИЩЕ:вход по отпечатку долга', 18.52, 0, 7.88, 22.28, 3.88, 8.12),
  g('d_vault', 'vault', SAFE.x1 - 0.45, SAFE.y, SAFE.door[0], SAFE.x1 + 0.45, SAFE.y + 7, SAFE.door[1]),
  ...PILLARS.map(([x, z], i): GateDef => g(`e_pillar${i}`, 'pillar', x - PILLAR, PIT.y, z - PILLAR, x + PILLAR, PIT.y + 15, z + PILLAR)),
];

// ───────────────────────── Люстры ─────────────────────────
/** Круглая чаша люстры тремя блоками: углы квадрата торчали бы из-под хрусталя. */
const DISC: readonly LocalBox[] = [[-1.3, -0.3, -1.3, 1.3, 0, 1.3], [-1.75, -0.3, -0.75, 1.75, 0, 0.75], [-0.75, -0.3, -1.75, 0.75, 0, 1.75]];
const [L0, L1] = SHAFT.lines, IY = SHAFT.islY;
const lamp = (id: string, z: number, a: readonly [number, number], b: readonly [number, number], speed: number, phase: number): MoverDef => ({ id, look: 'chandelier', mode: 'swing', speed, wait: 2.2, phase, path: [[a[0], a[1], z], [b[0], b[1], z]], boxes: DISC });
export const MOVERS: MoverDef[] = [
  lamp('d_lampA', L0, [-14.9, 0], [-7.4, IY], 1.9, 0), lamp('d_lampB', L0, [1, IY], [11, SHAFT.up], 2.2, 1.5),
  lamp('d_lampC', L1, [-14.9, 0], [-7.4, IY], 1.9, 3.4), lamp('d_lampD', L1, [1, IY], [11, SHAFT.up], 2.2, 5),
];

// ───────────────────────── Лента сцены и колесо ─────────────────────────
const { x: CX, z: CZ, y: WY, r: R } = WHEEL;
/** Колесо стоит, а несёт: пол выложен клетками-лентами, каждая тянет по касательной. Слоёв три, каждый — треть хода и свой тормоз. */
const cells: FlowDef[] = [];
for (let layer = 0; layer < 3; layer++) {
  const cut = (x0: number, z0: number, size: number) => {
    const near = Math.hypot(Math.max(0, x0, -(x0 + size)), Math.max(0, z0, -(z0 + size))), far = Math.hypot(Math.max(Math.abs(x0), Math.abs(x0 + size)), Math.max(Math.abs(z0), Math.abs(z0 + size))), cx = x0 + size / 2, cz = z0 + size / 2, d = Math.hypot(cx, cz);
    if (near > R) return;
    if (far > R && size > 1.2) { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cut(x0 + (i * size) / 2, z0 + (j * size) / 2, size / 2); return; }
    if (d > R || far < WHEEL.hub * 0.7) return;
    cells.push({ id: `c_spin${layer}`, kind: 'belt', look: 'none', min: [CX + x0, WY, CZ + z0], max: [CX + x0 + size, WY + 0.18, CZ + z0 + size], v: [(SPIN / 3) * cz, 0, (-SPIN / 3) * cx] });
  };
  const S = 4.8, o = -4 * S - (layer * S) / 3;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) cut(o + i * S, o + j * S, S);
}
const { sx0, sx1, stage, front } = PITCH;
const belt = (id: string, v: number): FlowDef => ({ id, kind: 'belt', look: 'pivot', min: [sx0 + 0.2, stage, -42.5], max: [sx1 - 0.2, stage + 1, front - 0.3], v: [v, 0, 0], off: true });
export const FLOWS: FlowDef[] = [belt('b_left', -2.1), belt('b_right', 2.1), ...cells];

// ───────────────────────── Лазеры, искры, шарик ─────────────────────────
const ring = (r: number, n: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (-i / n) * Math.PI * 2 + 2.2; return [Math.sin(a) * r, 0, Math.cos(a) * r]; });
const LZ = (LASERS.z0 + LASERS.z1) / 2, HALF = (LASERS.z1 - LASERS.z0) / 2 - T;
const LOW = [0, 0.5] as const, HIGH = [1.32, 2.5] as const;
type Band = readonly [number, number];
/** Решётка поперёк коридора: через низкую прыгают, под высокой пригибаются. */
const bar = (id: string, x: number, y: Band, on: number, rest: number, phase: number): HazardDef => ({ id, look: 'laser', at: [x, 0, LZ], box: [-0.12, y[0], -HALF, 0.12, y[1], HALF], dmg: 14, push: [1.5, 2.5, 0], warn: 0.7, on, rest, phase });
/** Едущая решётка: катится навстречу. */
const sweep = (id: string, y: Band, phase: number): HazardDef => ({ id, look: 'laser', at: [0, 0, LZ], box: [-0.12, y[0], -HALF, 0.12, y[1], HALF], dmg: 14, push: [4, 2.5, 0], path: [[-16, 0, 0], [2.4, 0, 0]], speed: 3.4, gap: 3.6, phase });
/** Луч от ступицы колеса: колесо само тащит на него. */
const spoke = (id: string, dx: number, dz: number, y: Band, phase: number): HazardDef => {
  const a = 5.2, b = 12.6, w = 0.12;
  return { id, look: 'laser', at: [CX, WY, CZ], box: dx ? [Math.min(dx * a, dx * b), y[0], -w, Math.max(dx * a, dx * b), y[1], w] : [-w, y[0], Math.min(dz * a, dz * b), w, y[1], Math.max(dz * a, dz * b)], dmg: 12, push: [0, 3, 0], warn: 0.9, on: 2.8, rest: 3, phase };
};
export const HAZARDS: HazardDef[] = [
  ...[[sx0 + 0.15, sx0 + 1.5, 5], [sx1 - 1.5, sx1 - 0.15, -5]].map(([a, b, v], i): HazardDef => ({ id: `b_spark${i}`, look: 'shock', at: [(a + b) / 2, stage, (front - 42.5) / 2], box: [-(b - a) / 2, 0, -8.4, (b - a) / 2, 0.5, 8.4], dmg: 11, push: [v, 4, 0], off: true })),
  { id: 'c_ball', look: 'ball', at: [CX, WY, CZ], box: [-0.95, 0, -0.95, 0.95, 2, 0.95], dmg: 15, push: [0, 6, 0], path: ring(WHEEL.ball, 32), speed: 6.2 },
  spoke('c_ray0', -1, 0, LOW, 0), spoke('c_ray1', 0, -1, HIGH, 2.2), spoke('c_ray2', 1, 0, LOW, 4.4), spoke('c_ray3', 0, 1, HIGH, 1.1),
  bar('d_bar0', 14.6, LOW, 1.7, 1.7, 0), bar('d_bar1', 10.4, HIGH, 1.7, 1.7, 1.4), bar('d_bar2', 6.2, LOW, 1.5, 1.4, 0.3),
  sweep('d_wave0', LOW, 0), sweep('d_wave1', HIGH, 4.5),
  ...[[L0, 0], [L1, 1.8]].map(([z, phase], i): HazardDef => ({ id: `d_wire${i}`, look: 'laser', at: [6, IY + 1.3, z], box: [-0.12, 1.36, -2.6, 0.12, 2.3, 2.6], dmg: 12, push: [0, 0, 0], warn: 0.9, on: 2.6, rest: 1.8, phase })),
];
