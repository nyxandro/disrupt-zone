/** Предметы ядра: габариты, прочность и расстановка. Внешний вид — client/story/levels/core/props. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { AnyProp, PropDef } from '../../../props';
import { CTRL, DESK, FRAMES, HOLOS, HR, KEYS, MEET, PITCH, PORT, ROWS, TABLE, WALL, Y, ZKEY, isHole, keyAt } from './layout';

type Box = readonly [number, number, number, number, number, number];
const p = (w: number, h: number, d: number, solid = true, boxes?: readonly Box[]): PropDef => ({ size: [w, h, d], solid, boxes });
const air = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false });
const wall = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false, wall: true });

export const CORE_PROPS = {
  // мебель операционной системы
  bios: p(3.6, 4.2, 0.7), cursorStat: p(1.8, 3, 1.4, true, [[-0.6, 0, -0.6, 0.6, 1.5, 0.6]]), folder: p(1.9, 1.35, 0.7), diskette: p(2.2, 2.3, 0.5), bin: p(1.5, 1.9, 1.5, true, [[-0.65, 0, -0.65, 0.65, 1.6, 0.65]]),
  hourglass: p(1.5, 2.7, 1.5, true, [[-0.6, 0, -0.6, 0.6, 2.6, 0.6]]), errors: p(2.5, 2, 0.9, true, [[-1.1, 0, -0.35, 1.1, 1.7, 0.35]]), capcube: p(1.25, 0.95, 1.25), spy: p(1.2, 2.7, 0.9, true, [[-0.3, 0, -0.3, 0.3, 2.5, 0.3]]),
  poster: wall(1, 1.4, 0.03), neon: wall(3.4, 0.8, 0.1), spinner: air(1.8, 1.8, 0.3),
  /** Окно-рамка воспоминания: сквозь неё входят. */
  frame: p(5.6, 5, 0.5, true, [[-2.8, 0, -0.2, -2.3, 4.6, 0.2], [2.3, 0, -0.2, 2.8, 4.6, 0.2], [-2.8, 4.1, -0.2, 2.8, 5, 0.2]]),
  // воспоминания
  hrdesk: p(2.2, 1.35, 0.9, true, [[-1.1, 0, -0.45, 1.1, 1.05, 0.45]]), chairs: p(2, 0.95, 0.65, true, [[-1, 0, -0.3, 1, 0.5, 0.3]]), queue: air(1.6, 1.05, 0.36), rack: p(1.2, 2.4, 1.1), cablecoil: p(1.3, 0.7, 1.3),
  handtree: p(3.2, 5.6, 2.6, true, [[-0.45, 0, -0.45, 0.45, 3, 0.45]]), catloaf: p(1.5, 1, 0.85, true, [[-0.6, 0, -0.35, 0.6, 0.75, 0.35]]), shroomlet: air(1.4, 1.1, 1.2),
  vent: p(1, 0.6, 1), lantern: air(0.5, 2.1, 0.5), snow: air(2.4, 0.4, 1.7), column: p(1, 3.4, 1, true, [[-0.42, 0, -0.42, 0.42, 3, 0.42]]), cloudlet: air(3.4, 1.4, 2.4), stele: p(1.5, 2.1, 0.45),
  // файрвол
  pylon: p(1.1, 3.4, 1.1), bricks: p(1.5, 1.05, 1.5), rules: wall(3.6, 2.1, 0.1),
  // планёрка
  pillar: p(1, 5.4, 1), flipchart: p(1.7, 2.2, 1, true, [[-0.8, 0, -0.2, 0.8, 2.1, 0.2]]),
  execchair: p(1.1, 2.1, 1.1, true, [[-0.45, 0, -0.45, 0.45, 0.6, 0.45], [-0.5, 0.6, -0.5, 0.5, 2, -0.3]]), carafe: air(0.6, 0.55, 0.6), mic: air(0.3, 0.7, 0.3), protocol: air(0.7, 0.3, 0.5), holo: p(3.2, 1.2, 3.2),
  // рабочий стол исполина
  mug: p(3.6, 3.4, 3), pencup: p(2.6, 5, 2.6), stapler: p(1.7, 1.7, 4.4), mouse: p(2.6, 1.3, 3.8), sticky: p(2.4, 0.35, 2.4), icon: air(1.7, 0.03, 1.9), desklamp: p(3.4, 7.6, 3.4),
  // клавиатура
  cap: p(PITCH.key, 0.9, PITCH.key),
} satisfies Record<string, PropDef>;
export type CoreProp = keyof typeof CORE_PROPS;

/** Клавиши финала, рамки воспоминаний, форсунки и постаменты голограмм — механизмы и опоры: с них летит только крошка. */
const BREAK: Record<CoreProp, Breakable> = {
  // мебель операционной системы
  bios: movable('electronics', 260, 1.9), cursorStat: fixed('plastic', 300), folder: movable('paper', 130, 0.6), diskette: movable('plastic', 130, 1.35), bin: movable('metal', 130, 0.95), hourglass: movable('glass', 130, 0.55, 0.55), errors: movable('electronics', 130, 0.55, 0.8), capcube: movable('plastic', 150, 0.7), spy: movable('electronics', 70, 0.75, 0.75),
  poster: movable('paper', 26), neon: movable('glass', 60), spinner: proof('plastic'), frame: proof('plastic'),
  // воспоминания
  hrdesk: movable('wood', 210), chairs: movable('plastic', 130), queue: movable('metal', 60), rack: movable('electronics', 240, 1.3), cablecoil: movable('plastic', 130, 0.35, 0.35), handtree: fixed('soft', 260), catloaf: movable('soft', 90), shroomlet: movable('plant', 20),
  vent: movable('metal', 120), lantern: movable('glass', 26), snow: movable('glass', 40), column: fixed('stone', 340), cloudlet: movable('feather', 60), stele: movable('stone', 190, 0.9),
  // файрвол и планёрка
  pylon: proof('metal'), bricks: movable('stone', 210, 0.25, 0.25), rules: movable('metal', 120), pillar: fixed('metal', 400), flipchart: movable('paper', 90, 1.35), execchair: movable('soft', 130, 0.15, 0.65), carafe: movable('water', 13), mic: movable('electronics', 20), protocol: movable('paper', 20), holo: proof('metal'),
  // рабочий стол исполина и клавиатура
  mug: fixed('ceramic', 450), pencup: fixed('metal', 450), stapler: fixed('metal', 450), mouse: fixed('plastic', 450), desklamp: fixed('metal', 450), sticky: fixed('paper', 200), icon: proof('plastic'), cap: proof('plastic'),
};
registerBreakables('core', BREAK);

export const CORE_PLACED: PropPlacement[] = [];
type Turn = 0 | 1 | 2 | 3;
const put = (kind: CoreProp, x: number, y: number, z: number, rot: Turn = 0, variant = 0, yaw?: number) => { CORE_PLACED.push({ kind: `core:${kind}` as AnyProp, x, y, z, rot, variant, ...(yaw === undefined ? {} : { yaw }) }); };

for (const f of FRAMES) put('frame', f.x, f.y, f.z, f.rot, f.n);

// ───────────── 1. Загрузка ─────────────
put('bios', -4.6, 0, 84.2, 0, 0); put('hourglass', 5.4, 0, 85.4, 0, 0); put('cursorStat', 5.2, 0, 94.4, 0, 0); put('folder', -8.2, 0, 88, 1, 0); put('capcube', -5.8, 0, 94.8, 0, 0); put('capcube', -4.4, 0, 95.3, 0, 1, 0.3); put('spinner', 0, 2.9, 81.8); put('diskette', 8, 0, 86.2, 3, 0);
put('bios', -10, 0, 48.7, 0, 1); put('errors', 5.6, 0, 43.4, 0, 0); put('errors', -3.8, 0, 46.8, 0, 1); put('folder', 3.4, 0, 48, 0, 1); put('folder', 7.4, 0, 40, 3, 2); put('bin', 10.6, 0, 37.2, 0, 0); put('capcube', -1.6, 0, 52.6, 0, 2); put('capcube', 5, 0, 38.2, 0, 3); put('spy', -4.6, 0, 37.2, 0, 0); put('spy', 11.2, 0, 45.2, 3, 1); put('hourglass', -10.6, 1.5, 41.2, 0, 1); put('diskette', -11.2, 0, 45, 1, 1); put('cursorStat', -10.8, 0, 43.4 + 3.2, 0, 1);

// ───────────── 2. Воспоминания ─────────────
{
  const { z0, z1 } = HR;
  put('hrdesk', 19, 0, z1 - 0.9, 2, 0); put('chairs', 24, 0, z1 - 0.45, 2, 0); put('chairs', 28.2, 0, z0 + 0.45, 0, 1); put('chairs', 33.6, 0, z0 + 0.45, 0, 2); put('queue', 18.6, 0, 40.2, 0, 0); put('queue', 18.6, 0, 43.8, 0, 1); put('hrdesk', 35.4, 0, z1 - 0.7, 2, 1);
  put('poster', 21, 1.2, z0 + 0.01, 0, 0); put('poster', 30.4, 1.2, z0 + 0.01, 0, 1); put('poster', 26.4, 1.2, z1 - 0.01, 2, 2); put('neon', 23, 2.5, z0 + 0.02, 0, 0); put('neon', 31.8 + 2.6, 2.5, z1 - 0.02, 2, 1);
  put('rack', 41.2, 0, 44.6, 3, 0); put('rack', 41.2, 0, 39.1, 3, 1); put('cablecoil', 38.2, 0, 45, 0, 0); put('spy', 38, 0, 39.2, 1, 2);
}
put('handtree', 35.8, Y.slop, 3, 0, 0); put('handtree', 26.2, Y.slop, 0.8, 1, 1); put('catloaf', 33.6, Y.slop, -0.6, 0, 0, 0.5); put('catloaf', 28, Y.slop, -2.4, 1, 1); put('shroomlet', 31.6, Y.slop, 3.8, 0, 0); put('shroomlet', 37.6, Y.slop, -3.4, 0, 1); put('shroomlet', 24.2, Y.slop, -3, 0, 2);
put('shroomlet', 22.4, Y.slopB, -9.2, 0, 1); put('catloaf', 19.4, Y.slopB, -9, 3, 2); // Дерево — в стороне от дуги третьего гриба: стояло на ней, и половину летящих сбивало в бездну.
put('handtree', 32.65, Y.slopC, -16.3, 0, 1); put('shroomlet', 28.2, Y.slopC, -18.2, 0, 0);
put('vent', 17.4, Y.roof, -22.2, 0, 0); put('vent', 9, Y.roof, -25.7, 0, 1); put('lantern', 23.8, Y.roof, -22, 0, 0); put('lantern', 11, Y.roof, -20.1, 0, 1); put('lantern', 3.6, Y.roof, -26.2, 0, 0); put('snow', 19.4, Y.roof, -25.2, 0, 0); put('snow', 13.8, Y.roof, -22.2, 1, 1); put('snow', 6.4, Y.roof, -22.3, 0, 0); put('capcube', 12.4, Y.roof, -19.9 + 0.05, 0, 4);
put('column', -11.2, Y.cloudA, -20.8, 0, 0); put('column', -6.8, Y.cloudA, -17.2, 0, 1); put('cloudlet', -9.4, Y.cloudA - 1.4, -15.6, 0, 0); put('column', -21.7, Y.cloudB, -8.7, 0, 1); put('stele', -17.4, Y.cloudB, -8.6, 0, 0); put('cloudlet', -23.4, Y.cloudB - 1.5, -11, 1, 1);
put('column', -35.2, Y.cloudC, -10.4, 0, 0); put('column', -30.2, Y.cloudC, -10.1, 0, 0); put('column', -35.2, Y.cloudC, -17.2, 0, 1); put('stele', -32.6, Y.cloudC, -10.2, 0, 1); put('cloudlet', -24.6, Y.cloudC - 1.4, -13, 1, 0); put('cloudlet', -37.6, Y.cloudC - 1.6, -14, 1, 1);

// ───────────── 3. Файрвол ─────────────
{
  const { x0, x1, z1 } = WALL, y = Y.wall;
  for (const z of [-30, -38.9]) for (const x of [-39.4 + 0.2, -20.6 - 0.2]) put('pylon', x, y, z, 0, 0);
  for (const z of [-46.9, -55.6]) for (const x of [x0 + 0.6, x1 - 0.6]) put('pylon', x, y, z, 0, 1);
  put('bricks', -41.6, y, -22.6 - 0.4, 0, 0); put('bricks', -20, y, -28.8 + 0.6, 0, 1); put('bricks', -33.8, y, -57.2, 0, 1); put('rules', -30, y + 2.4 + 3.3, z1 + 0.01, 0, 0); put('rules', -38.6, y + 1.6, -21.42, 2, 1);
  put('spy', -34.2, y, -23, 0, 1); put('spy', -25.8, y, -23, 0, 2); put('bin', -18.4, y, -44.4, 0, 1); put('errors', -41.4, y, -44.2, 0, 2); put('capcube', -34.4, y, -41.2, 0, 5); put('folder', -25.6, y, -41.6, 0, 3); put('hourglass', -18.4, y, -58.6 - 0.2, 0, 0);
  for (const [x, z, r, v] of [[x0 + 0.01, -32, 1, 3], [x0 + 0.01, -47.6, 1, 4], [x1 - 0.01, -45.4, 3, 5], [x1 - 0.01, -53, 3, 6]] as const) put('poster', x, y + 1.3, z, r, v);
  put('neon', PORT[0], y + 3.4, z1 + 0.02, 0, 2);
}
// ───────────── 4. Планёрка ─────────────
{
  const y = Y.meet, top = y + TABLE.top;
  for (const [i, x] of [-1.4, 1.2, 6.8, 9.4].entries()) { put('execchair', x, y, TABLE.z1 + 1.1, 2, i); put('execchair', x, y, TABLE.z0 - 1.1, 0, i + 1); }
  put('execchair', TABLE.x1 + 1.3, y, MEET.z, 3, 4); put('carafe', -1.6, top, -54.6); put('carafe', 9.2, top, -53.2); for (const [i, x] of [-2.4, 0.4, 7.2, 10.4].entries()) { put('protocol', x, top, i % 2 ? -52.7 : -55.3, i % 2 ? 0 : 2, i); put('mic', x + 0.8, top, i % 2 ? -52.6 : -55.4, i % 2 ? 0 : 2, 0); }
  for (const h of HOLOS) put('holo', h.x, y - 1.2, h.z, 0, h.n);
  put('bin', 13.4, y, -62.6, 0, 2); put('errors', -1.4, y, -46.8, 0, 0); put('capcube', 9.4, y, -46.4, 0, 1); put('folder', -5, y, -64.6, 0, 1); put('spy', 18.8, y, -57.6, 3, 0); put('flipchart', 0.6, y, -40.6, 0, 0); put('flipchart', 17.6, y, -52.6, 3, 1); put('flipchart', 4.6, y, -68.4, 0, 2);
  for (const [i, [px, pz]] of ([[-11.6, -47.9], [-9.7, -44.8], [-7.1, -41.8], [15.1, -41.8], [17.7, -44.8], [-11.6, -60.4], [-9.7, -63.3], [17.7, -63.3], [15.1, -66.3], [-3.2, -69.2], [11.2, -69.2], [11.2, -38.8]] as const).entries()) put('pillar', px, y, pz, 0, i % 2);
  put('hourglass', -6.8, y, -66.3, 0, 1); put('diskette', 10, y, -41.4, 0, 1); put('capcube', -9.4, y, -51, 0, 4); put('capcube', 3.4, y, -66.9, 0, 0);
}
// ───────────── 5. Рабочий стол ─────────────
{
  const y = Y.desk, { x0, x1, z0, z1 } = DESK;
  put('mug', x0 - 3.2, y, z0 + 3.4, 1, 0); put('pencup', x1 + 2.6, y, z0 + 3, 0, 0); put('stapler', x0 - 2.4, y, z1 - 4, 0, 0); put('mouse', x1 + 2.8, y, z1 - 5, 0, 0); put('desklamp', x0 - 3.6, y, z1 - 10.4, 1, 0); put('sticky', x1 + 2.4, y, z1 - 10.6, 0, 0);
  put('capcube', -5.2, y, -79, 0, 2); put('capcube', 5.2, y, -79, 0, 3); put('errors', -5.25, y, -87.6, 1, 1); put('errors', 5.25, y, -87.6, 1, 2); put('spy', -16.4, y, -90.6, 1, 1); put('spy', 16.4, y, -90.6, 3, 2);
  put('icon', -15.2, y + 0.012, -83.4, 0, 6); put('icon', 15.2, y + 0.012, -83.4, 0, 7);
}
// ───────────── клавиатура ─────────────
ROWS.forEach((row, r) => row.forEach((_, c) => {
  const at = keyAt(r, c);
  // Удаляемые клавиши — ворота, а под Ctrl и Z лежат свои механизмы: колпачки рисуют они.
  if (isHole(r, c)) return;
  const own = (at[0] === CTRL[0] && at[2] === CTRL[2]) || (at[0] === ZKEY[0] && at[2] === ZKEY[2]);
  put('cap', at[0], Y.keys - 0.9, at[2], 0, own ? ROWS.length * 11 : r * 11 + c);
}));
put('mug', KEYS.x1 + 3.6, Y.keys - 0.7, KEYS.z1 - 3, 0, 1); put('sticky', KEYS.x0 - 2.6, Y.keys - 0.2, KEYS.z1 - 4, 0, 1);
