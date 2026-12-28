/** Предметы этажей HR: габариты, прочность и расстановка. Внешний вид — client/story/levels/hr/props. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { PropDef } from '../../../props';
import { ghost, onWall, solid } from '../../../propsets/helpers';
import { BELT, LOBBY_TUB, POSTS, TUBS } from './plan';

export const HR_PROPS = {
  // мебель и техника
  reception: solid(6.4, 1.2, 2.4, [[-3.2, 0, 0.1, 3.2, 1.12, 1.1], [-3.2, 0, -1.1, -2.3, 1.12, 0.1], [2.3, 0, -1.1, 3.2, 1.12, 0.1]]),
  chairs: solid(2.4, 1.35, 0.7, [[-1.2, 0, -0.3, 1.2, 0.46, 0.32], [-1.2, 0.46, -0.34, 1.2, 0.92, -0.18]]),
  ticket: solid(0.62, 1.62, 0.55),
  cabinet: solid(1.3, 2.15, 0.62),
  cloudSofa: solid(2.5, 1, 1.1, [[-1.25, 0, -0.55, 1.25, 0.46, 0.55], [-1.25, 0.46, -0.55, 1.25, 0.95, -0.22]]),
  planter: solid(1.1, 2.5, 1.1, [[-0.42, 0, -0.42, 0.42, 0.72, 0.42], [-0.12, 0.72, -0.12, 0.12, 1.4, 0.12]]),
  turnstile: solid(0.5, 1.12, 1.7),
  trolley: solid(1.4, 1.3, 0.8),
  mannequin: solid(0.7, 1.9, 0.7, [[-0.25, 0, -0.25, 0.25, 1.8, 0.25]]),
  gift: solid(1.2, 1.25, 1.2, [[-0.55, 0, -0.55, 0.55, 1, 0.55]]),
  plinth: solid(1, 0.8, 1),
  tree: solid(5, 9, 5, [[-1.9, 0, -1.9, 1.9, 1.9, 1.9], [-1.1, 1.9, -1.1, 1.1, 4.5, 1.1]]),
  statue: solid(6.4, 8.4, 4, [[-2.2, 0, -1.7, 2.2, 1.5, 1.7], [-2.7, 1.5, -0.8, 2.7, 6, 0.8]]),
  pipe: solid(1.3, 10, 1.3, [[-0.55, 0, -0.55, 0.55, 10, 0.55]]),
  boxes: solid(1.7, 1.4, 1, [[-0.8, 0, -0.32, 0.8, 0.6, 0.32], [-0.42, 0.6, -0.3, 0.42, 1.15, 0.3]]),
  cutout: solid(2.5, 2.5, 0.9, [[-1.25, 0, -0.1, 1.25, 2.45, 0.1]]),
  inbox: solid(0.78, 1.5, 0.58),
  // сквозь это ходят
  ladder: ghost(0.9, 3.7, 1.3),
  tub: ghost(2.6, 2.8, 10.8),
  post: ghost(0.34, 1.22, 0.34),
  papers: ghost(1.8, 0.12, 1.8),
  lamp: ghost(2.4, 2.6, 2.4),
  chandelier: ghost(9, 6, 9),
  shredder: ghost(22, 2.6, 5.4),
  garland: ghost(6, 0.9, 0.3),
  // стены
  poster: onWall(1.3, 1.8, 0.05),
  portrait: onWall(3.4, 4.6, 0.22),
  board: onWall(9, 2.3, 0.3),
  neon: onWall(4.4, 1.15, 0.14),
  liftdoor: onWall(2.5, 3.2, 0.2),
  banner: onWall(2.6, 8, 0.12),
  clock: onWall(1.5, 1.5, 0.16),
  sign: onWall(2.6, 0.62, 0.1),
  telly: onWall(2.8, 1.7, 0.2),
} satisfies Record<string, PropDef>;
type Kind = keyof typeof HR_PROPS;

/** Прикручено то, что держит задание, стоит ориентиром или закрывает от огня; остальное разваливается до конца. */
const BREAK: Record<Kind, Breakable> = {
  // мебель
  chairs: movable('plastic', 150, 0.35), cabinet: movable('metal', 210, 1.2), cloudSofa: movable('soft', 240, 0.7), planter: movable('plant', 130, 0.6, 0.7), trolley: movable('metal', 130, 0.4, 1.05), ticket: movable('electronics', 130, 1), inbox: movable('electronics', 130, 1.15),
  mannequin: movable('plastic', 80, 0.85, 1.55), gift: movable('paper', 130, 0.85), boxes: movable('paper', 130, 0.5, 0.5), cutout: movable('wood', 130, 1.15), ladder: movable('wood', 130),
  // прикручено
  reception: fixed('plastic', 450), turnstile: fixed('metal', 250), tree: fixed('plant', 450), statue: fixed('metal', 600), pipe: fixed('glass', 260), liftdoor: fixed('metal', 260), board: fixed('electronics', 260), chandelier: fixed('glass', 200), tub: fixed('wood', 260),
  // на тумбе лежит личное дело
  plinth: fixed('stone', 260),
  // мелочь и стены
  post: movable('metal', 60), papers: movable('paper', 26), lamp: movable('glass', 40), garland: movable('glass', 40), poster: movable('paper', 40), portrait: movable('paper', 130), neon: movable('glass', 70), clock: movable('plastic', 45), sign: movable('plastic', 45), telly: movable('glass', 90), banner: movable('cloth', 60),
  // ловушка под конвейером
  shredder: proof('metal'),
};
registerBreakables('hr', BREAK);

const P: PropPlacement[] = [];
const put = (kind: Kind, x: number, y: number, z: number, rot: 0 | 1 | 2 | 3 = 0, variant = 0, yaw?: number) => { P.push({ kind: `hr:${kind}`, x, y, z, rot, variant, ...(yaw === undefined ? {} : { yaw }) }); };
const base = (kind: PropPlacement['kind'], x: number, y: number, z: number, rot: 0 | 1 | 2 | 3 = 0, variant = 0) => { P.push({ kind, x, y, z, rot, variant }); };
/** Стены: лицо стены отстоит от оси на 15 см. */
const N = (z: number) => z + 0.16, S = (z: number) => z - 0.16;

// ───────────────────────── А. Вестибюль ─────────────────────────
put('reception', -49, 0, 24.6, 0); put('ticket', -44.2, 0, 26.4, 3); base('waterCooler', -53.8, 0, 26.2, 1);
put('tree', -60, 0, 31.4, 0, 0); put('gift', -57.2, 0, 33.8, 0, 0); put('gift', -62.6, 0, 28.2, 1, 1); put('gift', -57, 0, 29.6, 0, 2);
for (const z of [18.8, 22.6, 26.4]) put('liftdoor', N(-66), 0, z, 1, 0);
put('cloudSofa', -43.4, 0, 31, 3, 0); put('cloudSofa', -43.4, 0, 34.4, 3, 1); put('planter', -43, 0, 36.6, 0, 0); put('planter', -54.6, 0, 36.6, 0, 1); put('planter', -64.6, 0, 16.4, 0, 2);
put('chairs', -64.9, 0, 34.8, 1, 1); put('mannequin', -52.4, 0, 17.6, 0, 0); put('mannequin', -45.6, 0, 17.6, 0, 1);
for (const x of [-56, -52.5, -49, -45.5, -42]) put('turnstile', x, 0, 15, 0, 0);
for (const x of [-60, -38]) put('lamp', x, 7.4, 34, 0, 0); put('lamp', -60, 7.4, 21, 0, 1); put('chandelier', -49, 3.9, 28.6, 0, 0);
put('portrait', -57.4, 3.1, N(7), 0, 0); put('portrait', -40.6, 3.1, N(7), 0, 1); put('sign', -49, 3.7, N(7), 0, 0); put('neon', -49, 5.6, N(7), 0, 0);
put('poster', -34.4, 1.3, N(7), 0, 0); put('poster', -63.6, 1.3, N(7), 0, 1); put('cabinet', -33, 0, 8.2, 3, 0); put('planter', -64.8, 0, 13.6, 0, 1);
put('poster', S(-32), 6.3, 19.4, 3, 2); put('poster', S(-32), 6.3, 21.4, 3, 3); base('desk', -34, 5, 17.8, 3); base('gamerChair', -32.9, 5, 17.8, 3); base('monitorDual', -34, 5.75, 17.9, 3); put('clock', S(-32), 7.6, 17.6, 3); put('cabinet', -39.2, 5, 27.6, 1, 1);
put('garland', -49, 9, S(38), 2, 0); put('garland', -60, 9, S(38), 2, 1); put('garland', -38, 9, S(38), 2, 2); put('neon', S(-32), 7.4, 25, 3, 1);

put('tub', LOBBY_TUB[0], 0, LOBBY_TUB[1], 0, 2); put('cutout', -62.6, 0, 20.2, 1, 0, -0.35); put('inbox', -55, 0, 37, 2, 0); put('boxes', -33.4, 0, 13.4, 3, 0); put('boxes', -65, 0, 24.6, 1, 2); put('telly', N(-66), 4.2, 34, 1, 0); put('telly', N(-66), 4.2, 11, 1, 3); put('telly', S(-32), 1.9, 33.4, 3, 2); put('poster', S(-32), 1.4, 9.6, 3, 5); put('banner', N(-66), 1.4, 29.4, 1, 1); put('planter', -33.2, 0, 36.6, 0, 1);
// ───────────────────────── Б. Приёмная ─────────────────────────
for (const [x, z] of POSTS) put('post', x, 0, z, 0, 0);
for (const [x, r, v] of [[-64.8, 1, 0], [-61.4, 3, 1], [-34.6, 1, 2], [-31.2, 3, 0]] as const) for (const [i, z] of [-9.6, -6.6, -3.6, -0.6, 2.2].entries()) put('chairs', x, 0, z, r, (v + i) % 4);
put('board', -49, 3.5, N(-16), 0, 0); put('ticket', -53.6, 0, 5.4, 0, 0); put('ticket', -44.6, 0, 5.4, 0, 1);
for (const x of [-55, -43]) for (const z of [-7, 1]) put('lamp', x, 4.6, z, 0, 2); put('lamp', -62.8, 4.6, -3, 0, 2); put('lamp', -33.4, 4.6, -3, 0, 2);
put('poster', S(-30), 1.4, -13.6, 3, 4); put('poster', S(-30), 1.4, 4.8, 3, 5); put('neon', S(-30), 4, -4, 3, 2); put('sign', -35.5, 3.3, N(-16), 0, 1);
put('planter', -31.2, 0, -14.6, 0, 2); put('planter', -65, 0, -14.6, 0, 0); put('poster', -60.8, 2.4, S(7), 2, 6); put('poster', -37, 1.4, S(7), 2, 7); put('neon', -56.5, 4.2, S(7), 2, 3); put('mannequin', -41, 0, -14.8, 0, 2); put('papers', -46.4, 0, -13.4, 0, 0);

put('telly', S(-30), 3.9, 3.6, 3, 1); put('telly', -62, 4.3, N(-16), 0, 2); put('telly', -39, 4.4, N(-16), 0, 0); put('inbox', -40.6, 0, 6.3, 2, 1); put('inbox', -57.4, 0, 6.3, 2, 0); put('boxes', -31.4, 0, -11.6, 3, 1); put('cutout', -61, 0, 5.8, 2, 0, 0.3);
// ───────────────────────── Б2. Архив ─────────────────────────
for (const x of [-62, -56, -49, -42]) base('desk', x, 0, -17.5, 2); for (const [i, x] of [-62, -56, -49, -42].entries()) { base('monitor', x, 0.75, -17.4, 2, i); base('chair', x + 0.2, 0, -18.6, 0, i); }
put('trolley', -60, 0, -21.2, 0, 0); put('trolley', -52, 0, -31.6, 1, 1); put('papers', -56, 0, -26.4, 0, 1); put('papers', -49, 0, -27, 0, 0); put('papers', -37, 0, -33.6, 0, 1); put('cabinet', -65.2, 0, -28.6, 1, 2); put('cabinet', -65.2, 0, -31, 1, 0);
put('poster', -52, 1.4, N(-38), 0, 2); put('poster', -60, 1.4, N(-38), 0, 7); put('neon', -56, 3, N(-38), 0, 4); put('cabinet', -47, 0, -20.6, 3, 1); base('plant', -31, 0, -26, 0); put('chairs', -38, 0, -26.2, 0, 1); put('sign', S(-30), 3.5, -33.1, 3, 2); put('mannequin', -33, 0, -36.8, 0, 0); put('poster', -38, 1.4, S(-27), 2, 0);

put('ladder', -61.6, 0, -22.2, 0, 0); put('ladder', -57, 0, -30.1, 2, 0); put('ladder', -50.6, 0, -33, 0, 0); put('boxes', -58.8, 0, -26.8, 0, 0); put('boxes', -48, 0, -36.8, 0, 1); put('boxes', -64.6, 0, -18.6, 1, 2); put('boxes', -53.2, 0, -21.6, 0, 1, 0.3); put('boxes', -36.4, 0, -37, 0, 0); put('boxes', -31.4, 0, -28.6, 3, 2); put('inbox', -44.4, 0, -28.4, 1, 1); put('telly', -47.6 + 2.6, 2.9, S(-27), 2, 1); put('papers', -61, 0, -31, 0, 0); put('papers', -52, 0, -24.8, 0, 1); put('neon', -36, 3.2, N(-38), 0, 3);
// ───────────────────────── В. Конвейер ─────────────────────────
put('shredder', (BELT.pit0 + BELT.pit1) / 2, BELT.bottom - 1, -31, 0, 0); put('shredder', (BELT.pit0 + BELT.pit1) / 2, BELT.bottom - 1, -24, 0, 1); put('shredder', (BELT.pit0 + BELT.pit1) / 2, BELT.bottom - 1, -17, 0, 0);
put('plinth', 14.6, 0, -24, 0, 0); put('trolley', 7.4, 0, -36.4, 0, 1); put('trolley', -25, 0, -37, 0, 0); put('papers', 9.6, 0, -24, 0, 0); put('papers', -21, 0, -26, 0, 1); put('cabinet', 17.1, 0, -30, 3, 2); put('cabinet', 17.1, 0, -17, 3, 1); put('cabinet', -29.2, 0, -29, 1, 0);
put('mannequin', 16.6, 0, -21, 0, 1); put('neon', S(18), 6, -24, 3, 5); put('banner', S(18), 1.2, -33.6, 3, 0); put('banner', S(18), 1.2, -14.4, 3, 1); put('sign', -24.3, 3.8, S(-10) - 0.02, 2, 3); put('poster', N(-30), 1.4, -12, 1, 3); put('neon', N(-30), 6, -24, 1, 3);
for (const x of [-23.5, 11.5]) for (const z of [-31, -17]) put('lamp', x, 7.4, z, 0, 0); put('planter', -28.8, 0, -36.6, 0, 1); put('gift', 6.8, 0, -12, 0, 1); put('clock', -20, 6.4, S(-10) - 0.02, 2);

put('telly', N(-30), 3.2, -29, 1, 3); put('telly', S(18), 3.2, -24, 3, 0); put('boxes', 9.6, 0, -37, 0, 1); put('boxes', 16.6, 0, -11, 2, 0); put('boxes', -27, 0, -10.9, 2, 2); put('inbox', -18.4, 0, -37.2, 0, 0); put('ladder', 10.2, 0, -28, 0, 0); put('ladder', -27.2, 0, -23, 1, 0); for (const x of [-26, 8.4]) put('telly', x, 5.6, N(-38), 0, 1); put('poster', 6.4, 1.4, S(-10) - 0.02, 2, 0); put('poster', 14.4, 1.4, S(-10) - 0.02, 2, 6); put('neon', -8, 6.4, S(-10) - 0.02, 2, 2); put('garland', 1, 8.6, S(-10) - 0.02, 2, 0); put('garland', -15, 8.6, S(-10) - 0.02, 2, 1);
// ───────────────────────── Г. Атриум ─────────────────────────
put('statue', 1.4, 0, 3.4, 3, 0); put('tree', -20.6, 0, 25, 0, 1); put('gift', -17.4, 0, 27, 0, 2); put('gift', -18, 0, 22.4, 1, 0); put('gift', -23, 0, 21.8, 0, 1);
for (const [x, z, r] of [[-17, 4.6, 0], [-17, 17.4, 2], [-1, 17.4, 2]] as const) put('cloudSofa', x, 0, z, r, 0);
put('pipe', -29, 0, -8.8, 0, 0); put('pipe', 11, 0, 30.8, 0, 0); put('pipe', -29, 10.05, -8.8, 0, 0); put('pipe', 11, 10.05, 30.8, 0, 0); put('pipe', -29, 20.1, -8.8, 0, 0); put('pipe', 11, 20.1, 30.8, 0, 0);
put('banner', N(-30), 12, 4, 1, 2); put('banner', N(-30), 12, 11, 1, 0); put('banner', N(-30), 12, 18, 1, 1); put('neon', N(-30), 22, 11, 1, 0); put('neon', S(12), 11.4, 24, 3, 1);
put('chandelier', -20.6, 21, 21, 0, 0); put('chandelier', 1.4, 21, -1.6, 0, 0); put('planter', 10.4, 0, 0, 0, 0); put('planter', -13, 0, -8.4, 0, 1); put('planter', -1, 0, -8.4, 0, 2); put('chairs', 10.9, 0, 8, 3, 0); put('chairs', 10.9, 0, 11, 3, 1); put('chairs', 10.9, 0, 14, 3, 3);
put('poster', N(-30), 1.5, 14, 1, 4); put('poster', N(-30), 1.5, 22, 1, 5); put('liftdoor', -8, 0, N(-10), 0, 0); put('liftdoor', 2, 0, N(-10), 0, 1); put('sign', -24.3, 3.9, N(-10), 0, 4);
for (const y of [5, 10]) { put('cloudSofa', -16, y, -9.2, 0, 1); put('planter', 0, y, -9, 0, 0); put('cabinet', -29.2, y, 27, 1, 1); put('planter', -29, y, 31, 0, 1); put('trolley', 10.8, y, -8.6, 0, 0); put('chairs', -8, y, 31.1, 2, y === 5 ? 1 : 2); put('mannequin', -20, y, 31, 2, 0); }
put('sign', S(12), 19.3, 11, 3, 5); put('clock', 0, 22, N(-10), 0); put('neon', -18, 22, N(-10), 0, 2);
for (const [i, [x, z]] of TUBS.entries()) put('papers', x, 2.62, z, 0, i);

for (const [i, [x, z]] of TUBS.entries()) put('tub', x, 0, z, 0, i);
put('cutout', 9.6, 0, 26, 3, 0, 0.5); put('inbox', -29.4, 0, 6, 1, 1); put('inbox', -11, 0, N(-10) + 0.3, 0, 0); put('boxes', 10.6, 0, -6.4, 3, 0); put('boxes', -28.8, 0, 30.6, 1, 1);
for (const y of [5, 10]) { put('poster', N(-30), y + 1.3, -2, 1, y === 5 ? 6 : 1); put('poster', N(-30), y + 1.3, 1, 1, y === 5 ? 1 : 3); put('telly', N(-30), y + 1.9, 19.4, 1, y === 5 ? 3 : 1); put('poster', S(12), y + 1.3, 9, 3, y === 5 ? 0 : 7); put('telly', S(12), y + 1.9, 3.6, 3, y === 5 ? 1 : 2); put('neon', -8, y + 2.6, N(-10), 0, y === 5 ? 5 : 3); put('poster', -22, y + 1.3, N(-10), 0, 4); put('poster', 4, y + 1.3, N(-10), 0, 2); put('garland', -20, y + 3.4, N(-10), 0, 0); put('garland', 4, y + 3.4, N(-10), 0, 1); put('boxes', 10.8, y, 30.4, 2, y === 5 ? 0 : 2); }
// ───────────────────────── Д. Кабинет ─────────────────────────
put('cloudSofa', 19.4, 15, 4, 1, 2); put('cloudSofa', 19.4, 15, 18, 1, 2);
put('portrait', 18, 16, N(-11), 0, 0); put('portrait', 28.6, 16, N(-11), 0, 2); put('portrait', 40, 16, N(-11), 0, 3); put('portrait', 18, 16, S(33), 2, 3); put('portrait', 28.6, 16, S(33), 2, 0); put('portrait', 40, 16, S(33), 2, 2);
put('cabinet', 13, 15, -8.4, 1, 0); put('cabinet', 13, 15, -6.8, 1, 1); put('cabinet', 13, 15, 28.8, 1, 2); put('cabinet', 13, 15, 30.4, 1, 0); put('planter', 13.4, 15, 6.6, 0, 0); put('planter', 13.4, 15, 15.4, 0, 0);
put('chandelier', 27, 26, 11, 0, 1); put('mannequin', 24.8, 15, -9.6, 0, 1); put('mannequin', 24.8, 15, 31.6, 2, 2); put('trolley', 46, 15, -8.8, 0, 1); put('trolley', 46, 15, 30.8, 2, 0);
export const PLACED = P;
