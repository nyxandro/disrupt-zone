/** Предметы казино-банка: габариты, прочность и расстановка. Внешний вид — client/story/levels/vc/props. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { PropDef } from '../../../props';
import { ghost, onWall, solid } from '../../../propsets/helpers';
import { T } from './kit';
import { BOXSEAT, FOUNTAIN, HALL, HEAPS, LASERS, PIT, PITCH, SAFE, SCREEN, SHAFT, WHEEL } from './layout';

export const VC_PROPS = {
  // парадный зал
  fountain: solid(7.4, 6.6, 7.4, [[-3.6, 0, -1.6, 3.6, 0.85, 1.6], [-2.7, 0, -2.7, 2.7, 0.85, 2.7], [-1.6, 0, -3.6, 1.6, 0.85, 3.6], [-0.8, 0.85, -0.8, 0.8, 4.6, 0.8]]),
  slot: solid(1.02, 2.1, 0.92), stool: ghost(0.52, 0.86, 0.52), gambler: solid(0.8, 1.75, 0.9, [[-0.28, 0, -0.28, 0.28, 1.4, 0.28]]),
  cashier: solid(3.4, 3.5, 1.2), atm: solid(1, 2, 0.8), plinth: solid(1.1, 1, 1.1),
  scanner: solid(7.6, 4.6, 1, [[-3.8, 0, -0.5, -3.05, 4.6, 0.5], [3.05, 0, -0.5, 3.8, 4.6, 0.5]]),
  rope: ghost(2.3, 1.08, 0.36), blackjack: solid(2.7, 0.98, 1.6), wheeltable: solid(3.6, 1.05, 1.6), sofa: solid(2.6, 1.1, 1.15, [[-1.3, 0, -0.57, 1.3, 0.48, 0.57], [-1.3, 0.48, -0.57, 1.3, 1.05, -0.2]]),
  palm: solid(2.4, 3.4, 2.4, [[-0.42, 0, -0.42, 0.42, 0.8, 0.42], [-0.12, 0.8, -0.12, 0.12, 2, 0.12]]), widow: solid(2.4, 5.8, 2.4, [[-1.1, 0, -1.1, 1.1, 1.5, 1.1], [-0.7, 1.5, -0.7, 0.7, 5, 0.7]]), champagne: solid(1.5, 2.3, 1.5, [[-0.7, 0, -0.7, 0.7, 1.7, 0.7]]),
  coats: solid(2.5, 1.95, 0.75), chips: solid(1.15, 1.5, 1.15),
  // питч-зал
  bar: solid(5.4, 1.15, 0.95), seats: solid(2.7, 1.08, 0.78, [[-1.35, 0, -0.38, 1.35, 0.46, 0.38], [-1.35, 0.46, -0.38, 1.35, 1, -0.16]]), prompter: solid(1.7, 0.62, 0.8), mockup: solid(1.8, 3.6, 1.8, [[-0.6, 0, -0.6, 0.6, 3, 0.6]]), flip: solid(1.3, 2, 0.8, [[-0.6, 0, -0.2, 0.6, 1.9, 0.2]]),
  // хранилище
  goldstack: solid(1.5, 1, 1.05), cashcart: solid(1.6, 1.25, 0.85), counter: solid(2.4, 1.3, 1, [[-1.2, 0, -0.5, 1.2, 0.9, 0.5]]),
  // яма
  desk: solid(2.8, 1.5, 1.15, [[-1.4, 0, -0.57, 1.4, 0.8, 0.57]]), heap: ghost(3.4, 0.95, 3.4), pole: solid(0.7, 3.4, 0.7, [[-0.16, 0, -0.16, 0.16, 3.2, 0.16]]),
  // сквозь это ходят или это висит
  chandelier: ghost(6.6, 5.4, 6.6), spot: ghost(0.9, 1.3, 0.9), crowd: ghost(5, 2.3, 1.2), emitter: ghost(0.5, 5.4, 9), hanger: ghost(0.5, 9, 6), papers: ghost(2, 0.12, 2), croupier: ghost(9, 9, 7),
  // стены
  bullhead: onWall(8.6, 6.4, 3.4), unicorn: onWall(1.5, 2, 1.7), portrait: onWall(2.4, 3.2, 0.22), neon: onWall(6.4, 1.5, 0.18), sign: onWall(3, 0.8, 0.12), poster: onWall(1.25, 1.75, 0.05), sconce: onWall(0.7, 1.4, 0.5), bottles: onWall(5.4, 3, 0.55), ticker: onWall(9.4, 1.15, 0.22), chart: onWall(7, 4.4, 0.3), cellopen: onWall(1.3, 0.9, 0.8), clocks: onWall(4.4, 1.5, 0.22), curtain: onWall(3.6, 9, 0.6), fan: onWall(3.4, 3.4, 0.14),
} satisfies Record<string, PropDef>;
type Kind = keyof typeof VC_PROPS;

/** На тумбе лежит галстук, по слиткам прыгают через шахту, кучи монет ест бык, рамы лазеров и струны люстр — механизмы: всё это стоит. */
const BREAK: Record<Kind, Breakable> = {
  // парадный зал
  fountain: fixed('stone', 520), slot: movable('electronics', 165, 1.4), stool: movable('metal', 60), gambler: movable('plastic', 70, 0.05, 0.7), cashier: fixed('wood', 450), atm: movable('metal', 260, 1.5), plinth: fixed('stone', 450), scanner: fixed('electronics', 450),
  rope: movable('cloth', 40), blackjack: movable('wood', 210), wheeltable: movable('wood', 230), sofa: movable('soft', 240, 0.65), palm: movable('plant', 130, 0.65, 1.05), widow: fixed('stone', 520), champagne: movable('glass', 78, 0.7, 0.9), coats: movable('cloth', 130, 0.6, 0.6), chips: movable('ceramic', 130, 0.45, 0.45),
  // питч-зал
  bar: movable('wood', 310), seats: movable('soft', 150, 0.65, 0.65), prompter: movable('electronics', 120), mockup: movable('paper', 120, 1.75), flip: movable('paper', 90, 1.5),
  // хранилище и яма
  goldstack: fixed('metal', 450), cashcart: movable('paper', 150, 0.05, 0.95), counter: movable('wood', 130), desk: movable('electronics', 160), pole: movable('metal', 130, 0.3, 1.4), heap: proof('metal'), papers: movable('paper', 13),
  // висит, стоит в ложах, механизмы
  chandelier: fixed('glass', 300), spot: movable('electronics', 40), crowd: movable('plastic', 90), emitter: proof('electronics'), hanger: proof('metal'), croupier: proof('plastic'),
  // стены
  bullhead: fixed('metal', 450), unicorn: movable('ceramic', 90), portrait: movable('paper', 90), neon: movable('glass', 60), sign: movable('glass', 45), poster: movable('paper', 40), sconce: movable('glass', 40), bottles: movable('glass', 90), ticker: movable('electronics', 110), chart: movable('electronics', 130), cellopen: movable('metal', 90), clocks: movable('glass', 60), curtain: fixed('cloth', 130), fan: movable('metal', 90),
};
registerBreakables('vc', BREAK);

const P: PropPlacement[] = [];
type Rot = 0 | 1 | 2 | 3;
const put = (kind: Kind, x: number, y: number, z: number, rot: Rot = 0, variant = 0, yaw?: number) => { P.push({ kind: `vc:${kind}`, x, y, z, rot, variant, ...(yaw === undefined ? {} : { yaw }) }); };
const base = (kind: PropPlacement['kind'], x: number, y: number, z: number, rot: Rot = 0, variant = 0) => { P.push({ kind, x, y, z, rot, variant }); };
/** Лицо стены отстоит от оси: N — смотрит на юг (+Z), S — на север, W — на восток, E — на запад. */
const N = (z: number) => z + T + 0.01, S = (z: number) => z - T - 0.01, W = N, E = S;

// ───────────────────────── Парадный зал ─────────────────────────
{
  const { x0, x1, z0, z1, up, land } = HALL;
  put('fountain', ...FOUNTAIN); put('plinth', -46, 0, 26.2); put('scanner', -46, 0, 6.2, 0); put('bullhead', -46, 6.4, N(z0), 0);
  for (let i = 0; i < 5; i++) { put('slot', -57.3, 0, 22.9 + i * 1.12, 1, i); put('slot', -58.3, 0, 22.9 + i * 1.12, 3, i + 2); }
  for (let i = 0; i < 4; i++) { put('slot', -57.3, 0, 11 + i * 1.12, 1, i + 1); put('slot', -58.3, 0, 11 + i * 1.12, 3, i + 3); }
  for (let i = 0; i < 4; i++) { put('slot', -35.6, 0, 23.6 + i * 1.12, 3, i); put('slot', -34.6, 0, 23.6 + i * 1.12, 1, i + 2); }
  put('gambler', -56.1, 0, 24.1, 3, 0); put('gambler', -59.5, 0, 26.2, 1, 1); put('gambler', -36.8, 0, 25.8, 1, 2); put('gambler', -56.1, 0, 13.2, 3, 3);
  for (const [x, z] of [[-56.2, 22.9], [-56.2, 26.3], [-56.2, 11], [-36.7, 23.6], [-36.7, 26.9]] as const) put('stool', x, 0, z);
  put('blackjack', -36, 0, 11.4, 3, 0); put('wheeltable', -54.4, 0, 31.6, 0, 0); put('blackjack', -37.6, 0, 31.6, 2, 1); for (const z of [10.4, 12.4]) put('stool', -37.6, 0, z);
  for (const [i, z] of [11.9, 18.9, 25.9].entries()) put('cashier', E(x1) - 0.61, 0, z, 3, i); put('sign', E(gallerySide()), 3.55, 18.9, 3, 0);
  for (const x of [-60.6, -62.9]) put('coats', x, 0, land + 3.9, 2, x < -62 ? 1 : 0); for (const [i, x] of [-37, -35.4, -33.8, -32.2].entries()) put('atm', x, 0, land + 4.35, 2, i);
  for (const s of [-1, 1]) { put('rope', -46 + s * 4.9, 0, 8.6, 1, 0); put('rope', -46 + s * 4.9, 0, 10.9, 1, 0); put('rope', -46 + s * 7, 0, 29.4, 1, 1); }
  put('chips', -51.4, 0, 8, 0, 0); put('chips', -60.8, 0, 6.2, 0, 1); put('chips', -33.6, 0, 6.2, 0, 2); put('palm', -64.4, 0, 35.8, 0, 0); put('palm', -28, 0, 6, 0, 1); put('palm', -64.4, 0, 5.8, 0, 1);
  // Балкон и галерея.
  put('widow', -58.4, up, 40, 0, 0); put('sofa', -61.8, up, 42.6, 2, 0); put('sofa', -53.6, up, 42.6, 2, 1); put('champagne', -37.6, up, 40.4, 0, 0); put('sofa', -33.4, up, 42.6, 2, 0); put('palm', -64.6, up, 42.6, 0, 0); put('palm', -27.6, up, 42.4, 0, 1); put('palm', -51.2, up, 42.6, 0, 1); put('palm', -40.8, up, 42.6, 0, 0);
  for (const s of [-1, 1]) { put('rope', -46 + s * 3.4, up, 37.6, 1, 0); put('rope', -46 + s * 3.4, up, 39.9, 1, 0); }
  put('neon', -46, 11.2, S(z1), 2, 1); put('portrait', E(x1), 6.4, 11, 3, 0); put('unicorn', E(x1), 6.7, 15, 3, 0); put('portrait', E(x1), 6.4, 19, 3, 1); put('unicorn', E(x1), 6.7, 23, 3, 1); put('portrait', E(x1), 6.4, 27, 3, 2); put('slot', -27.2, up, 31.4, 3, 2); put('slot', -27.2, up, 32.6, 3, 3); put('gambler', -28.5, up, 32.6, 1, 1);
  put('portrait', -61.4, 1.3, N(z0), 0, 3); put('portrait', -30.4, 1.2, N(z0), 0, 4); put('fan', -56.6, 8.4, N(z0), 0, 0); put('fan', -35.4, 8.4, N(z0), 0, 0); put('poster', -36.6, 1.4, N(z0), 0, 0); put('poster', -55.4, 1.4, N(z0), 0, 1);
  put('chandelier', -46, 8.6, 18.6, 0, 1); put('chandelier', -46, 9.4, 38, 0, 0); put('chandelier', -59.4, 9.6, 20, 0, 0); put('sconce', E(x1), 2.1, 8.6, 3); put('sconce', E(x1), 2.1, 31.4, 3); for (const z of [5.4, 34.4]) put('sconce', W(x0), 2.4, z, 1);
}
function gallerySide(): number { return HALL.gallery + 0.05; }

// ───────────────────────── Питч-зал ─────────────────────────
{
  const { x0, x1, z0, z1, foyer, deep, drop, stage, tiers } = PITCH;
  put('bar', -58.6, 0, 1.7, 2, 0); put('bottles', -58.6, 1.2, S(z1), 2, 0); put('sign', -58.6, 4.6, S(z1), 2, 1); for (const x of [-60.4, -58.8, -57.2]) put('stool', x, 0, 0.5);
  put('sofa', -34, 0, 2.7, 2, 1); put('champagne', -30.4, 0, 1.6, 0, 0); put('palm', -27.6, 0, 2.6, 0, 0); put('palm', -64.6, 0, -4.2, 0, 1); put('poster', -39.4, 1.4, S(z1), 2, 2); put('poster', -37.6, 1.4, S(z1), 2, 3); put('poster', -52.6, 1.4, S(z1), 2, 4); base('waterCooler', -40.8, 0, 3.4, 2);
  for (let i = 1; i < tiers; i++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) if ((i * 7 + k * 3 + s) % 11) put('seats', -46 + s * (3.7 + k * 2.76), -drop * (i + 1), foyer - i * deep - 0.48, 2, (i + k) % 3);
  put('prompter', -51.6, stage, -26.1, 2, 0); put('prompter', -40.4, stage, -26.1, 2, 0); put('mockup', -54.6, stage, -40.6, 0, 0); put('flip', -38, stage, -40.4, 0, 0); put('goldstack', -52, stage, -41.6, 0, 0);
  for (const [x, z, r, v] of [[x0 + 1, -41, 1, 0], [x0 + 1, -38.6, 1, 1], [-33.6, -42.6, 0, 0]] as const) put('coats', x, stage, z, r, v); put('cashcart', -61, stage, -27.4, 0, 0); put('cashcart', -32.6, stage, -28, 1, 1); put('mockup', -63.4, stage, -34.4, 1, 1);
  for (const x of [-54, -49.4, -42.6, -38]) put('spot', x, 7.2, -27.6, 0, 0); for (const x of [-52, -46, -40]) put('spot', x, 7, -36, 0, 1);
  for (const [x, r] of [[W(x0), 1], [E(x1), 3]] as const) { for (const z of [-6.6, -23]) put('sconce', x, 4.6, z, r); put('portrait', x, 0.6, -2, r, r === 1 ? 1 : 4); }
  put('crowd', x0 + 1.5, BOXSEAT.y, -18.2, 1, 0); put('crowd', x1 - 1.5, BOXSEAT.y, -11.6, 3, 1); put('chandelier', -46, 7.6, -10, 0, 1); put('chandelier', -46, 9.2, 0.4, 0, 0);
  put('ticker', -46, 9.5, -24.98, 0, 0); put('curtain', PITCH.sx0 + 0.13, stage, -26.3, 1); put('curtain', PITCH.sx1 - 0.13, stage, -26.3, 3); put('sign', PITCH.sx1 - 0.13, stage + 4.15, -37.5, 3, 2); put('sign', E(x1), 4.3, -34, 3, 2); void z0; void SCREEN;
}

// ───────────────────────── Рулетка ─────────────────────────
{
  const { x: cx, z: cz, x0, x1, z0, z1, rim, y } = WHEEL;
  put('sofa', -21, 0, -42.8, 0, 0); put('chips', -12.4, 0, -41.6, 0, 0); put('chips', -11, 0, -42.6, 0, 1); put('chips', -24.4, 0, -26, 0, 2); put('palm', -24.4, 0, -42.4, 0, 0); put('wheeltable', -22.6, 0, -23.8, 1, 0); put('slot', -17, 0, -43.2, 0, 1); put('slot', -15.8, 0, -43.2, 0, 2); put('gambler', -17, 0, -41.9, 2, 3);
  for (const z of [-37, -31]) put('rope', -23.6, 0, z, 0, 0); put('poster', W(x0), 1.4, -29.6, 1, 5);
  put('sofa', 24.8, 0, -4.4, 3, 1); put('palm', 24.6, 0, 6.4, 0, 1); put('chips', 11.2, 0, 5.6, 0, 1); put('chips', 24, 0, -9.4, 0, 0); put('champagne', 13.4, 0, 6.4, 0, 0); for (const x of [17, 23.8]) put('rope', x, 0, 5.6, 1, 1); put('sign', 20.4, 4.4, S(z1), 2, 3); put('poster', 16.2, 1.4, S(z1), 2, 6);
  // Ложи: зеваки, автоматы, неон.
  for (const [x, z, r, v] of [[20.6, -36, 3, 0], [12, -41, 0, 1], [6.4, -42.4, 0, 2], [23, -28, 3, 1], [-20.6, 0, 1, 2], [-12, 5, 2, 0], [-6.4, 6.4, 2, 1], [-23, -8, 1, 0]] as const) put('crowd', x, rim, z, r, v);
  put('croupier', 19.6, rim, -39.4, 3, 0, 0.72); for (const [i, x] of [-24, -22.8, -21.6].entries()) put('slot', x, rim, 6.9, 2, i);
  put('neon', 8, 9.4, N(z0), 0, 2); put('neon', -12, 9.4, S(z1), 2, 3); put('neon', E(x1), 9.4, -20, 3, 4); put('ticker', W(x0), 10.6, -12, 1, 1); put('ticker', E(x1), 7.4, -20, 3, 2); put('fan', -18, 8.6, N(z0), 0, 0); put('fan', 19, 8.6, S(z1), 2, 0);
  put('champagne', cx - 21.4, y, cz, 0, 0); void z1;
}

// ───────────────────────── Лазеры и люстры ─────────────────────────
{
  const { z0, z1, h } = LASERS, mid = (z0 + z1) / 2;
  for (const x of [14.6, 10.4, 6.2]) put('emitter', x, 0, mid, 0, 0); put('emitter', 2.4, 0, mid, 0, 1); put('emitter', -16, 0, mid, 0, 1);
  put('sign', 19.8, 4.5, S(z1), 2, 4); put('poster', 24, 1.4, S(z1), 2, 7); put('poster', 18.2, 1.4, S(z1), 2, 5); put('goldstack', 25, 0, 10, 1, 0); put('cashcart', 25, 0, 12.8, 1, 0); put('cellopen', -9, 1.6, N(z0), 0, 0); put('poster', -8.4, 1.4, S(z1), 2, 1); put('poster', 0.4, 1.4, N(z0), 0, 3); put('sign', -19.7, 4.6, S(z1), 2, 5); put('cashcart', -21, 0, 9.4, 0, 1); void h;
}
{
  const { x0, z0, z1, up, islY, west, east } = SHAFT, NW = z0 + T + 0.01;
  put('goldstack', -25, 0, 26.4, 1, 0); put('goldstack', -25, 0, 35, 1, 1); put('cashcart', -24.6, 0, 30.6, 1, 0); put('counter', -20.4, 0, 42.9, 2, 0); put('cellopen', x0 + T + 0.01, 1.4, 22.6, 1, 0); put('cellopen', x0 + T + 0.01, 2.6, 33, 1, 1); put('cellopen', x0 + T + 0.01, 1.2, 39, 1, 2); put('portrait', x0 + T + 0.01, 5.4, 30.5, 1, 2); put('sconce', x0 + T + 0.01, 2.6, 28, 1); put('sconce', x0 + T + 0.01, 2.6, 37, 1);
  for (const z of SHAFT.lines) { put('goldstack', -4.6, islY, z + (z < 30 ? 1.7 : -1.7), 0, 1); put('hanger', 6, 2, z, 0, 0); } put('chips', -1.9, islY, 38.4, 0, 2);
  put('clocks', -4, 7.6, NW, 0, 0); put('neon', -4, 7, S(z1), 2, 5); put('sign', S(SAFE.x0), up + 4.7, 25.2, 3, 6); put('sign', S(SAFE.x0), up + 4.7, 37, 3, 7); put('goldstack', 14.2, up, 30.6, 1, 0); put('cashcart', 17, up, 42.6, 0, 1); put('cellopen', 15.4, up + 1.4, NW, 0, 1); void west; void east;
}

// ───────────────────────── Сейф ─────────────────────────
{
  const { x0, x1, z0, z1, y, wall } = SAFE;
  put('goldstack', 19.4, y, 29, 0, 1); put('goldstack', 19.4, y, 32, 1, 0); put('counter', 28, y, 42.9, 2, 0); put('goldstack', 25, y, 42.8, 0, 1); put('cashcart', 31.6, y, 42.6, 0, 0); put('portrait', 24.6, y + 1.6, S(z1), 2, 0); put('cellopen', 21.6, y + 1.4, S(z1), 2, 2); put('cellopen', 28.2, y + 1.6, N(wall), 0, 0); put('cellopen', 25.4, y + 2.6, N(wall), 0, 1); put('chandelier', 27, y + 5.6, 36, 0, 0);
  put('sconce', 26.4, y + 2.1, N(z0), 0); put('sconce', 33.6, y + 2.1, N(z0), 0); put('sign', x1 - 0.51, y + 4.6, 28, 3, 8); put('palm', 35, y, 42.4, 0, 0); put('sofa', 34.4, y, 20.6, 3, 1); put('poster', x0 + T + 0.01, y + 1.4, 30.8, 1, 0);
}

// ───────────────────────── Биржевая яма ─────────────────────────
{
  const { x0, x1, z0, z1, y } = PIT;
  for (const [x, z] of HEAPS) put('heap', x, y, z, 0, 0);
  for (const [i, x] of [46, 50, 54, 58, 68, 72, 76, 80].entries()) put('desk', x, y, z0 + 1.3, 0, i % 3);
  for (const [i, z] of [-1, 3, 7, 11, 25, 29, 33, 37].entries()) put('desk', x1 - 1.3, y, z, 3, (i + 1) % 3);
  for (const [i, x] of [49, 53, 57, 71, 75, 79].entries()) put('desk', x, y, z1 - 1.3, 2, (i + 2) % 3);
  for (const [x, z, v] of [[44.6, z0 + 1.4, 0], [84, z0 + 1.4, 1], [84.6, z1 - 1.6, 2]] as const) put('pole', x, y, z, 0, v);
  for (const [x, z, r, v] of [[63, N(z0), 0, 0], [63, S(z1), 2, 1]] as const) put('ticker', x, 7.4, z, r, v); put('ticker', E(x1), 7.4, 18, 3, 2);
  put('chart', 50, 1.6, N(z0), 0, 0); put('chart', 76, 1.6, N(z0), 0, 1); put('chart', E(x1), 1.6, 5, 3, 1); put('chart', E(x1), 1.6, 31, 3, 0); put('chart', 50.5, 1.6, S(z1), 2, 2); put('chart', 77, 1.6, S(z1), 2, 0); put('clocks', W(x0), 1, 5, 1, 0); put('neon', W(x0), 9, 4, 1, 6); put('neon', E(x1), 11, 18, 3, 7);
  put('sofa', 37.2, SAFE.y, 33.6, 1, 0); put('champagne', 37.8, SAFE.y, 41, 0, 0); put('unicorn', x0 + 0.21, SAFE.y + 7.8, 37, 1, 1);
}
export const PLACED = P;
