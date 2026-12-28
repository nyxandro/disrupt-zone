/** Предметы уровня «cables»: габариты, прочность и расстановка. */
import { fixed, movable, registerBreakables } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { LevelProp, PropDef } from '../../../props';

type Box6 = readonly [number, number, number, number, number, number];
const solid = (w: number, h: number, d: number, boxes?: readonly Box6[]): PropDef => ({ size: [w, h, d], solid: true, boxes });
const loose = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false });
const wall = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false, wall: true });

export const CABLES_PROPS: Record<string, PropDef> = {
  monitors: solid(1.2, 1.5, 1.0, [[-0.52, 0, -0.42, 0.52, 0.92, 0.42], [-0.28, 0.92, -0.26, 0.28, 1.42, 0.22]]),
  tape: solid(1.1, 2.12, 0.86),
  account: solid(1.24, 2.26, 1.24, [[-0.61, 0, -0.5, 0.61, 2.16, 0.42]]),
  cart: solid(1.36, 1.24, 0.76, [[-0.6, 0, -0.32, 0.6, 1.1, 0.32]]),
  ups: solid(1.22, 1.16, 0.76, [[-0.58, 0, -0.32, 0.58, 1.06, 0.34]]),
  admin: solid(1.0, 1.52, 1.1, [[-0.28, 0, -0.44, 0.28, 1.0, 0.4]]),
  phones: solid(2.2, 1.44, 0.96, [[-1.06, 0, -0.44, 1.06, 0.94, 0.44]]),
  pilots: loose(1.8, 0.66, 1.6),
  elka: solid(2.0, 3.0, 2.0, [[-0.5, 0, -0.5, 0.5, 2.2, 0.5]]),
  spool: solid(1.64, 1.72, 1.24, [[-0.62, 0, -0.42, 0.62, 1.42, 0.42]]),
  boxes: solid(1.36, 1.14, 1.0, [[-0.6, 0, -0.38, 0.62, 0.52, 0.32], [-0.5, 0.52, -0.3, 0.08, 0.98, 0.22]]),
  totem: solid(1.3, 2.4, 1.3, [[-0.36, 0, -0.36, 0.36, 1.9, 0.36]]),
  patch: wall(1.9, 1.3, 0.36), camera: wall(0.5, 0.6, 0.72), poster: wall(1.04, 1.42, 0.04), stump: wall(0.7, 1.64, 0.62),
  cryo: solid(1.3, 2.4, 1.3, [[-0.52, 0, -0.52, 0.52, 2.14, 0.6]]),
  crac: solid(1.8, 2.34, 0.94),
  iceberg: solid(1.36, 1.72, 1.2, [[-0.5, 0, -0.46, 0.5, 1.64, 0.46]]),
  penguin: loose(0.6, 0.92, 0.56),
};
registerBreakables('cables', {
  // техника
  monitors: movable('electronics', 150, 0.3, 0.3), tape: movable('electronics', 310, 1.1), account: movable('metal', 450, 1.3), cart: movable('electronics', 130, 0.75), ups: movable('electronics', 130, 0.85, 0.85), phones: movable('plastic', 210), totem: movable('electronics', 130, 0.25, 1.15), crac: movable('metal', 350, 1.35), cryo: movable('metal', 260, 1.45),
  // хлам
  admin: movable('ceramic', 110, 0.4), spool: movable('wood', 140, 1), boxes: movable('paper', 90, 0.55, 0.55), elka: movable('electronics', 130, 0.25, 1.55), iceberg: movable('glass', 130, 0.55, 1.3), pilots: movable('plastic', 60), penguin: movable('feather', 40),
  // стены
  patch: movable('electronics', 90), camera: movable('electronics', 26), poster: movable('paper', 26), stump: fixed('electronics', 130),
});

const list: PropPlacement[] = [];
type Rot = 0 | 1 | 2 | 3;
const put = (name: string, x: number, y: number, z: number, rot: Rot = 0, variant = 0, yaw = 0) => { list.push({ kind: `cables:${name}` as LevelProp, x, y, z, rot, variant, ...(yaw ? { yaw } : {}) }); };
/** Настенное: face — плоскость стены. N — стена на севере, лицом на юг, и так далее. */
const GAP = 0.006;
const onN = (name: string, x: number, y: number, face: number, v = 0) => put(name, x, y, face + GAP, 0, v), onS = (name: string, x: number, y: number, face: number, v = 0) => put(name, x, y, face - GAP, 2, v);
const onW = (name: string, z: number, y: number, face: number, v = 0) => put(name, face + GAP, y, z, 1, v), onE = (name: string, z: number, y: number, face: number, v = 0) => put(name, face - GAP, y, z, 3, v);

// ───────────── Труба, приёмник: чьё-то гнездо под Новый год ─────────────
onN('poster', -93, 22.7, 32.3, 3); put('pilots', -97, 22, 35, 0, 1);
put('elka', -82.4, 18, 40.6); put('monitors', -88.25, 18, 41.35, 2, 0, 0.3); put('boxes', -79.4, 18, 41.2, 2, 1); put('admin', -76.3, 18, 41, 2, 0, 0.35); put('spool', -76.2, 18, 37, 3); put('totem', -87.9, 18, 29.4, 1); put('pilots', -83, 18, 27.6, 0, 0, 0.4);
onS('camera', -76.4, 20.6, 42); onS('poster', -87.4, 19.7, 42, 1);
// ───────────── Развязка: архив эпохи перфокарт под балконом ─────────────
put('tape', -97.5, 10, 16.4, 1); put('tape', -97.5, 10, 17.6, 1, 1); put('account', -97.3, 10, 21.6, 1); put('tape', -97.5, 10, 25.2, 1); put('monitors', -91.2, 10, 26.9, 2, 1, -0.2); put('ups', -84, 10, 22.6, 3); put('cart', -92.6, 10, 9, 0, 0, 0.2); put('pilots', -86.4, 10, 9.6, 0, 1); put('boxes', -83.9, 10, 25.9, 3, 2);
onS('patch', -93.95, 10.9, 27.6, 0); onS('poster', -90, 11.2, 27.6, 4); put('monitors', -97.2, 13.4, 23.8, 1, 2); onW('patch', 16, 14.4, -98, 1); put('admin', -96.6, 13.4, 14.4, 1, 1, -0.3);
// ───────────── Пусковая ─────────────
put('spool', -87.9, 10, 40.7, 1, 1); put('boxes', -88.2, 10, 30, 1); put('ups', -84.4, 10, 41.4, 2, 1); put('monitors', -80.6, 10, 41.2, 2, 3); put('cart', -80, 10, 29.4, 0, 1, -0.15);
onN('patch', -77.6, 11, 28.4, 2); onN('poster', -83.4, 11, 28.4, 2); onS('poster', -86, 11.4, 42, 0); onS('camera', -78, 13, 42);
// ───────────── Каньон: на башнях по пути ─────────────
onN('stump', -69.6, 9.4, 25, 0); onN('patch', -65, 8, 25, 0); onN('poster', -46.6, 8, 24, 2); onN('stump', -42.4, 6.8, 24, 1); onN('patch', -26, 6.4, 25.4, 1); onN('camera', -30, 9, 25.4); onS('patch', -57, 7.6, 43.4, 2); onS('stump', -49.4, 7.4, 43.4, 0); onS('poster', -33, 6.8, 42.2, 1); onS('stump', -24, 6.4, 43.4, 1);
onN('patch', 16, 6.4, 25.6, 2); onN('stump', 19.8, 6, 25.6, 0); onN('poster', 39.6, 4.8, 24.6, 5); onS('poster', 11.4, 5.8, 43.2, 3); onS('stump', 24.6, 5.6, 42.4, 1); onS('patch', 31, 5.4, 42.4, 0); onS('camera', 42, 7.6, 43.6);
// ───────────── Остров техподдержки: очередь не движется ─────────────
put('phones', -6.2, 5, 30.05); onN('poster', -7.6, 5.8, 29.4, 0); onN('camera', -4.6, 6.8, 29.4); put('totem', -7.4, 8, 27.3); put('admin', -2.4, 5, 41.2, 2, 0, 0.15); put('admin', -4, 5, 41.3, 2, 1, -0.2); put('monitors', -10.2, 5, 41.2, 2, 2); put('spool', -0.5, 5, 27.1, 0, 2); put('pilots', -9.4, 5, 32, 0, 0, 1);
// ───────────── Вентиляторная ─────────────
put('monitors', 58.4, 2, 41.2, 2, 0, -0.2); put('boxes', 61.4, 2, 41.3, 2, 0); put('spool', 64.6, 2, 41, 2, 0); put('ups', 54, 2, 41.4, 2); put('cart', 60.3, 2, 26.4, 3, 0); put('boxes', 52.8, 2, 26.4, 1, 1); put('pilots', 58.2, 2, 29, 0, 1);
put('tape', 82.5, 3.6, 30.6, 3); put('tape', 82.5, 3.6, 29.4, 3, 1); put('account', 82.3, 3.6, 26.4, 3); put('spool', 78.4, 3.6, 41, 2, 1); put('monitors', 74.6, 3.6, 41.2, 2, 1); onE('poster', 32.7, 4.7, 83, 5); onE('camera', 40.6, 8.6, 83);
put('crac', 82.45, 5.6, 9.6, 3); put('monitors', 82.2, 5.6, 18.4, 3, 3); put('pilots', 77.6, 5.6, 10.2); put('tape', 59.6, 7.6, 8.5, 0, 1); onN('patch', 56.6, 8.6, 8, 0); put('boxes', 52.9, 7.6, 17, 1, 2); onN('poster', 54.4, 9, 8, 3);
put('ups', 61, 11, 8.8); put('monitors', 72.8, 11, 8.9, 0, 2); put('boxes', 74.2, 11, 32.9, 2, 1); put('spool', 60.6, 11, 32.9, 2, 2);
put('iceberg', 62.4, 18, 5.4, 0, 2); put('penguin', 63.6, 18, 8, 0, 0); put('crac', 56.7, 18, 9.4, 1, 1); put('spool', 78.7, 18, 16, 3); put('elka', 77.6, 18, 6.4, 0, 1); put('admin', 73.4, 18, 5.2, 0, 1, 0.3);
// ───────────── Холод: кладовая обещаний ─────────────
put('cryo', 61.4, 18, -22.88, 0, 0); put('cryo', 63, 18, -22.88, 0, 1); put('cryo', 64.6, 18, -22.88, 0, 2); put('crac', 69, 18, -23.08); put('penguin', 60.4, 18, -19.8, 0, 1); put('penguin', 67, 18, -19.4, 0, 0, 2); put('iceberg', 72.8, 18, -9.7, 0, 1, -0.5); onE('poster', -21.6, 19.1, 74, 2); put('crac', 57.95, 18, -10.6, 1);
put('iceberg', 26.2, 18, -21.8, 1, 0, 0.3); put('iceberg', 46.2, 18, -26.6, 3, 1, 0.2); put('iceberg', 32.2, 18, -11, 2, 2); put('crac', 26, 18, -8.55, 2); put('crac', 48.4, 18, -8.55, 2, 1); put('crac', 54, 18, -8.55, 2);
put('iceberg', 42.8, 18, -20.4, 2, 0, -0.4); put('iceberg', 26, 18, -28.8, 0, 1, 0.5); put('cryo', 47.6, 18, -19.6, 3, 2); put('cryo', 31, 18, -30.2, 1, 0); put('spool', 24.6, 18, -13.2, 1, 0); put('boxes', 53.2, 18, -22.4, 3, 0, 0.3); put('ups', 38.4, 18, -29.4, 2, 1); put('elka', 53.4, 18, -11.6, 0, 1);
for (const [x, v] of [[25, 0], [32.4, 1], [40.4, 2], [47.2, 0]] as const) put('cryo', x, 18, -35.2, 0, v);
put('penguin', 38, 18, -13.2, 0, 0, 1); put('penguin', 19.4, 18, -23, 0, 1, 2); put('penguin', 44.8, 18, -34, 0, 0); put('penguin', 33, 21.4, -34.6, 0, 1); put('monitors', 24.6, 21.4, -35.3, 0, 1); put('cart', 46, 21.4, -35.4, 0, 1); put('cryo', 16, 18, -8.9, 1, 1); onN('poster', 36, 22.4, -36, 1); onN('camera', 50, 23, -36);
put('spool', 13.4, 18, -27.8, 3, 1); put('monitors', 13.7, 18, -16.1, 3, 2, 0.2); put('admin', 6.2, 18, -28, 1, 0, 0.4);
// ───────────── Арена: только то, что не мешает бегать ─────────────
put('pilots', -39.8, 12, -20.8, 0, 1); put('pilots', -57, 12, -28.4, 0, 0); put('pilots', -64.2, 12, -15.2, 0, 1, 1);
export const PLACED: PropPlacement[] = list;
