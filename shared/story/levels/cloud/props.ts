/** Предметы облака: габариты, прочность и расстановка. Внешний вид — client/story/levels/cloud/props. */
import { fixed, movable, proof, registerBreakables, type Breakable } from '../../../breakables';
import type { PropPlacement } from '../../../maps/types';
import type { PropDef } from '../../../props';
import { ghost, onWall, solid } from '../../../propsets/helpers';
import { at, isleOf } from './isles';
import { BILL, LIGHTS } from './spots';

export const CLOUD_PROPS = {
  // причал и зал вылета
  cabin: solid(4.2, 4.4, 5.2), desk: solid(3.2, 1.7, 1, [[-1.6, 0, -0.45, 1.6, 1.12, 0.45]]), arch: solid(2.8, 3, 0.7, [[-1.4, 0, -0.32, -1.02, 2.95, 0.32], [1.02, 0, -0.32, 1.4, 2.95, 0.32], [-1.4, 2.45, -0.32, 1.4, 2.95, 0.32]]),
  luggage: solid(1.8, 1.25, 1.2, [[-0.8, 0, -0.5, 0.8, 1.05, 0.5]]), kiosk: solid(0.84, 2, 0.7), bench: solid(2.3, 1, 0.9, [[-1.1, 0, -0.4, 1.1, 0.5, 0.4]]),
  jetrack: solid(3.6, 2.7, 1.1), fountain: solid(3.8, 3, 3.8, [[-1.55, 0, -1.55, 1.55, 0.62, 1.55], [-0.4, 0.62, -0.4, 0.4, 2.3, 0.4]]),
  billboard: solid(5.6, 4.6, 0.8, [[-2.7, 0, -0.35, 2.7, 4.5, 0.35]]),
  // зелень, мелочь, укрытия
  cloudtree: solid(2.8, 3.9, 2.8, [[-0.55, 0, -0.55, 0.55, 0.62, 0.55], [-0.16, 0.62, -0.16, 0.16, 1.9, 0.16]]), palm: solid(3.4, 5, 3.4, [[-0.4, 0, -0.4, 0.4, 0.5, 0.4], [-0.16, 0.5, -0.16, 0.16, 3.6, 0.16]]),
  crate: solid(1.2, 1.1, 1.2), cans: solid(1.4, 1.35, 1.1, [[-0.62, 0, -0.46, 0.62, 1.2, 0.46]]), server: solid(0.95, 2.6, 0.95), parcels: solid(1.7, 1.3, 1.5, [[-0.75, 0, -0.65, 0.75, 1.05, 0.65]]),
  statue: solid(2.4, 5.2, 2.4, [[-0.95, 0, -0.95, 0.95, 1.1, 0.95], [-0.5, 1.1, -0.5, 0.5, 4, 0.5]]), column: solid(1.15, 9.5, 1.15, [[-0.46, 0, -0.46, 0.46, 9.5, 0.46]]),
  lighthouse: solid(5.2, 15, 5.2, [[-1.75, 0, -1.75, 1.75, 1, 1.75], [-1.3, 1, -1.3, 1.3, 12.6, 1.3]]),
  // туча
  rod: solid(1.3, 6.6, 1.3, [[-0.32, 0, -0.32, 0.32, 1.3, 0.32]]), wreck: solid(2.4, 1.5, 1.5, [[-1.1, 0, -0.6, 1.1, 1.15, 0.6]]), stone: solid(1.8, 1.3, 1.6, [[-0.7, 0, -0.6, 0.7, 1.05, 0.6]]),
  // биллинг
  meter: solid(5.4, 8.6, 3.4, [[-2.3, 0, -1.4, 2.3, 1.1, 1.4], [-1.9, 1.1, -0.9, 1.9, 7.4, 0.9]]), counter: solid(3.4, 1.9, 1.1, [[-1.7, 0, -0.5, 1.7, 1.15, 0.5]]), sorter: solid(2.6, 2.3, 1.2), sofa: solid(2.4, 1.05, 1.15, [[-1.2, 0, -0.55, 1.2, 0.48, 0.55], [-1.2, 0.48, -0.55, 1.2, 0.98, -0.2]]),
  // арена
  ruin: solid(1.5, 2.4, 1.5, [[-0.5, 0, -0.5, 0.5, 1.5, 0.5]]), winch: solid(2.2, 1.6, 2.2, [[-0.6, 0, -0.6, 0.6, 1.1, 0.6]]),
  // сквозь это ходят
  lamp: ghost(0.9, 3.8, 0.9), sign: ghost(1.9, 3, 0.5), balloon: ghost(1.6, 5, 1.6), receipts: ghost(1.7, 0.1, 1.7), chandelier: ghost(5, 4, 5), dome: ghost(20.4, 7.4, 21.6), pediment: ghost(24, 6, 3.4), garland: ghost(6, 1, 0.3), pipe: ghost(1.2, 5, 1.2),
  // стены
  poster: onWall(1.1, 1.5, 0.05), banner: onWall(2.4, 6, 0.12), ticker: onWall(6, 0.7, 0.14), plaque: onWall(2.8, 0.75, 0.1), screen: onWall(2.6, 1.6, 0.12),
} satisfies Record<string, PropDef>;
type Kind = keyof typeof CLOUD_PROPS;

/** Прикручено всё, за чем прячутся от кита и на чём держится дорога; маяк — загадка, громоотвод — мишень молнии: с них летит только крошка. */
const BREAK: Record<Kind, Breakable> = {
  // причал и зал вылета
  cabin: fixed('metal', 450), desk: movable('stone', 310, 1), arch: movable('electronics', 170), luggage: movable('cloth', 130, 0.6, 0.8), kiosk: movable('electronics', 130, 1.15), bench: movable('stone', 210),
  jetrack: fixed('metal', 450), fountain: fixed('stone', 450), billboard: fixed('electronics', 450),
  // острова
  cloudtree: movable('plant', 130, 0.6, 0.6), palm: movable('plant', 130, 1.65, 3.2), crate: movable('wood', 130, 1), cans: movable('metal', 150, 0.45, 0.45), server: movable('electronics', 140, 1.1, 2.2), parcels: movable('paper', 130, 0.55, 0.7), statue: fixed('stone', 450), column: fixed('stone', 400), lighthouse: proof('stone'),
  // туча, биллинг, арена
  rod: proof('metal'), winch: proof('metal'), wreck: movable('electronics', 210), stone: fixed('stone', 300), ruin: fixed('stone', 340),
  meter: fixed('metal', 450), counter: movable('stone', 320), sorter: movable('electronics', 190, 1.4), sofa: movable('soft', 210), dome: proof('glass'), pediment: proof('stone'), chandelier: fixed('glass', 130), pipe: fixed('metal', 130),
  // мелочь
  lamp: movable('glass', 40), sign: movable('metal', 60), balloon: movable('cloth', 20), receipts: movable('paper', 26), garland: movable('glass', 40),
  poster: movable('paper', 40), banner: movable('cloth', 90), ticker: movable('electronics', 110), plaque: movable('metal', 60), screen: movable('electronics', 90),
};
registerBreakables('cloud', BREAK);

const P: PropPlacement[] = [];
const put = (kind: Kind, x: number, y: number, z: number, rot: 0 | 1 | 2 | 3 = 0, variant = 0, yaw?: number) => { P.push({ kind: `cloud:${kind}`, x, y, z, rot, variant, ...(yaw === undefined ? {} : { yaw }) }); };
/** На острове: угол от севера по часовой и доля радиуса. */
const on = (id: string, kind: Kind, a: number, k: number, rot: 0 | 1 | 2 | 3 = 0, variant = 0, yaw?: number) => { const [x, y, z] = at(id, a, k); put(kind, x, y, z, rot, variant, yaw); };
const y = (id: string) => isleOf(id).y;

// ───────────────────────── Причал ─────────────────────────
put('cabin', 0, 0, 102, 2); put('desk', -4.5, 0, 87.4, 0, 0); put('desk', 4.5, 0, 87.4, 0, 1); put('arch', 0, 0, 87.2, 0, 0);
put('luggage', -6.3, 0, 92.6, 1, 0); put('luggage', 6.7, 0, 90.6, 3, 1); put('kiosk', 7, 0, 94.6, 3, 0); put('bench', -7.1, 0, 95.8, 1, 0); put('cloudtree', -5, 0, 97.7, 0, 0); put('cloudtree', 5, 0, 97.7, 0, 1);
put('lamp', -7.5, 0, 89.4); put('lamp', 7.6, 0, 87); put('sign', -2.6, 0, 82.4, 0, 0); put('crate', 4.4, 0, 83.2, 0, 0); put('crate', 5.7, 0, 83.6, 0, 1); put('cans', 6.4, 0, 85.2, 3, 0); put('receipts', 1.6, 0, 91.4, 0, 0); put('receipts', -2.4, 0, 90.2, 1, 1); put('balloon', 7.3, 0, 97.4, 0, 0); put('balloon', -7.6, 0, 84.4, 0, 1);
// ───────────────────────── Зал вылета ─────────────────────────
{
  const h = y('hall');
  put('jetrack', -22.8, h, 64.6, 1); put('fountain', -15.4, h, 66.4, 0, 0); put('desk', -13, h, 60.4, 0, 2); put('kiosk', -20.2, h, 60.4, 0, 1); put('bench', -9.4, h, 71.4, 2, 1); put('bench', -20.4, h, 71.8, 2, 0);
  put('luggage', -7.4, h, 67.4, 3, 2); put('cloudtree', -16.8, h, 72.8, 0, 2); put('cloudtree', -8.8, h, 60.2, 0, 0); put('server', -23, h, 69, 1, 0); put('parcels', -18, h, 62.4, 0, 0); put('lamp', -11, h, 73.2); put('lamp', -5.8, h, 63.4); put('sign', -6.4, h, 60.9, 0, 1); put('receipts', -12, h, 63.6, 0, 1); put('balloon', -23.8, h, 61.8, 0, 2);
}
on('i1', 'lamp', 2.6, 0.7); on('i1', 'sign', 0.9, 0.72, 0, 2); on('i2', 'lamp', 4.4, 0.7); on('i2', 'cans', 5.6, 0.62, 1, 1); on('i3', 'lamp', 2, 0.7); on('i3', 'sign', 5.6, 0.7, 0, 3); on('i3', 'balloon', 3.6, 0.72, 0, 0);
// ───────────────────────── Терраса ─────────────────────────
{
  const h = y('terrace');
  put('billboard', 28.5, h, 51.3, 0, 0); put('parcels', 28.4, h, 58.4, 0, 1); put('crate', 23.4, h, 60.2, 0, 2); put('crate', 24.7, h, 60.6, 0, 0); put('cloudtree', 33.6, h, 60.4, 0, 1); put('server', 34.8, h, 56.6, 3, 1); put('kiosk', 22.4, h, 55.4, 1, 2); put('bench', 29.4, h, 62.8, 2, 1);
  put('statue', 33.4, h, 53, 0, 1); put('lamp', 22.4, h, 58.4); put('lamp', 35.2, h, 58.6); put('receipts', 26, h, 56, 0, 0);
}
// ───────────────────────── Узел ─────────────────────────
{
  const h = y('hub');
  put('statue', 4, h, 24, 0, 0); put('sign', -3.4, h, 28.4, 0, 4); put('sign', -2.6, h, 18, 0, 5); put('sign', 11.2, h, 19.6, 0, 6); put('sign', 1.4, h, 14.9, 0, 7);
  put('bench', 4, h, 29.4, 0, 0); put('bench', 0.4, h, 24, 1, 1); put('cloudtree', -2.6, h, 24, 0, 2); put('cloudtree', 9.4, h, 30.4, 0, 0); put('cloudtree', 7.8, h, 16.4, 0, 1); put('crate', 7.2, h, 27.4, 0, 1); put('cans', 8.6, h, 26.4, 3, 0); put('server', 1.2, h, 19.4, 0, 0); put('kiosk', 0.6, h, 31.6, 0, 0);
  put('parcels', 8, h, 21, 1, 2); on('hub', 'lamp', 0.4, 0.88); on('hub', 'lamp', 2.3, 0.88); on('hub', 'lamp', 4.1, 0.88); on('hub', 'lamp', 5.6, 0.88); on('hub', 'balloon', 2.9, 0.86, 0, 1); put('receipts', 5.4, h, 20.4, 0, 0);
}
// ───────────────────────── Маяки ─────────────────────────
for (const [i, k] of (['amazon', 'azure', 'google'] as const).entries()) { const [x, h, z] = LIGHTS[k]; put('lighthouse', x, h, z, 0, i); }
{
  const h = y('amazon');
  put('palm', -35.2, h, 35.4, 0, 0); put('palm', -30.4, h, 38.6, 0, 1); put('palm', -34.4, h, 28.4, 0, 2); put('parcels', -27, h, 37.4, 0, 0); put('parcels', -25.6, h, 28.8, 1, 1); put('crate', -28.6, h, 38, 0, 2); put('crate', -24.6, h, 30.6, 0, 0); put('cans', -33.2, h, 36, 1, 0); put('receipts', -27.6, h, 33, 0, 1); put('lamp', -24.2, h, 36.2);
  const a = y('azure');
  put('server', -31, a, 6.4, 1, 1); put('server', -24.2, a, 10.6, 0, 0); put('bench', -21.4, a, 7.6, 3, 1); put('cloudtree', -28.6, a, 11, 0, 2); put('cloudtree', -23, a, 2.2, 0, 0); put('kiosk', -25.4, a, 1.6, 0, 1); put('lamp', -20.8, a, 9.8); put('lamp', -32, a, 9); put('receipts', -24.4, a, 6, 0, 0);
  const g = y('google');
  put('cloudtree', 37.6, g, 17.2, 0, 1); put('cloudtree', 31.4, g, 8.4, 0, 0); put('sofa', 34.2, g, 19.4, 2, 0); put('kiosk', 28.4, g, 10.6, 1, 2); put('crate', 38.4, g, 11, 0, 1); put('cans', 27.4, g, 12.8, 1, 1); put('parcels', 35.6, g, 8.2, 0, 2); put('lamp', 30.2, g, 20); put('lamp', 38.8, g, 14.6); put('receipts', 32, g, 17.4, 0, 1); put('balloon', 36.6, g, 19.2, 0, 2);
}
on('s1', 'lamp', 5.2, 0.7); on('s1', 'server', 0.4, 0.5, 0, 1); on('m1', 'lamp', 2, 0.7); on('m2', 'lamp', 1, 0.7); on('m2', 'cans', 3.4, 0.6, 0, 0); on('m3', 'lamp', 1.8, 0.72); on('m3', 'lamp', 4.5, 0.72); on('m1', 'crate', 0.4, 0.55, 0, 1);
// ───────────────────────── Туча ─────────────────────────
put('rod', 8.2, 15, -11, 0, 0); put('rod', -0.6, 15, -12.8, 0, 1); put('wreck', 4, 15, -13.6, 0, 0); put('stone', 1.6, 15, -15.4, 0, 0); put('stone', 7, 15, -8.4, 0, 1);
put('rod', -13.4, 17, -20.6, 0, 1); put('stone', -9.2, 17, -21, 0, 0); put('rod', -9.6, 20, -32.6, 0, 0); put('rod', 1.4, 20, -31.4, 0, 1); put('wreck', -4.2, 20, -30.6, 0, 1); put('wreck', -8.2, 20, -40.8, 1, 0); put('stone', 0.6, 20, -40.4, 0, 1); put('rod', -4, 20, -42.6, 0, 0); put('rod', 13.6, 22, -44.6, 0, 1); put('stone', 9.8, 22, -45.6, 0, 0);
// ───────────────────────── Центр выставления счетов ─────────────────────────
{
  const { f, f2, x0, x1, z0, z1, top } = BILL, X0 = x0 + 0.25, X1 = x1 - 0.25, N = z0 + 0.25, S = z1 - 0.25;
  put('pediment', 0, f + 5.4, -56.1, 0, 0); for (const x of [-7.4, -3.4, 3.4, 7.4]) put('column', x, 24, -54.4, 0, 1);
  put('statue', -11.4, 24, -54, 0, 2); put('statue', 11.4, 24, -54, 0, 1); put('cloudtree', -16.4, 24, -53.8, 0, 0); put('cloudtree', 16.6, 24, -53.8, 0, 1); put('lamp', -5.4, 24, -52.9); put('lamp', 5.4, 24, -52.9); put('receipts', 1.4, 24, -53.2, 0, 0);
  put('dome', 0, top, (z0 + z1) / 2, 0, 0); put('meter', 0, f, -66.2, 0, 0); put('chandelier', -14, f2 + 1.2, -66.4, 0, 0); put('chandelier', 14.4, f2 + 1.2, -66.4, 0, 0);
  for (const z of [-62.4, -67.2, -72]) for (const s of [-1, 1]) put('column', s * 8.9, f, z, 0, 0);
  put('counter', -5.6, f, -61.6, 0, 0); put('counter', 5.6, f, -61.6, 0, 1); put('counter', -6, f, -72.2, 2, 2); put('counter', 6, f, -72.2, 2, 0); put('sofa', -3.4, f, -59, 2, 0); put('sofa', 3.4, f, -59, 2, 1);
  // Западное крыло, первый этаж: удержание клиентов.
  put('sorter', -17.2, f, -72.6, 1, 0); put('counter', -15.4, f, -68, 0, 1); put('sofa', -17.2, f, -64, 1, 0); put('kiosk', -13, f, -58, 0, 0); put('cloudtree', -16.9, f, -76, 0, 2); put('cans', -13.4, f, -76.4, 0, 0); put('parcels', -13, f, -70.8, 0, 1);
  // Восточное крыло, первый этаж: касса.
  put('sorter', 17.2, f, -61.8, 3, 1); put('counter', 14.4, f, -66, 0, 2); put('kiosk', 17.6, f, -69, 3, 1); put('kiosk', 17.6, f, -70.4, 3, 2); put('cloudtree', 16.8, f, -58.6, 0, 1); put('parcels', 12, f, -61, 0, 0); put('sofa', 13.4, f, -58, 0, 1); put('crate', 16.6, f, -76.2, 0, 2);
  // Второй ярус.
  put('sofa', -17.2, f2, -61, 1, 1); put('counter', -15, f2, -65.4, 0, 0); put('sorter', -13.8, f2, -70.6, 0, 1); put('cloudtree', -17, f2, -58.4, 0, 0); put('server', -11, f2, -75.8, 0, 0); put('parcels', -16.6, f2, -69.4, 0, 2);
  put('sofa', 17.2, f2, -73, 3, 0); put('counter', 15.2, f2, -70, 0, 1); put('server', 14, f2, -59, 0, 1); put('cloudtree', 17, f2, -76.2, 0, 1); put('crate', 11.4, f2, -65.8, 0, 1); put('parcels', 17, f2, -59, 0, 0); put('sofa', -5, f2, -58, 0, 1); put('server', 5.4, f2, -58, 0, 0);
  for (const [i, z] of [-70.2, -64.4, -58.2].entries()) { put('poster', X0, f + 1.2, z, 1, i); put('poster', X1, f + 1.2, z, 3, i + 3); }
  put('plaque', X0, f + 3.4, -61.4, 1, 0); put('plaque', X1, f2 + 3.2, -64.4, 3, 1); put('plaque', X0, f2 + 3.2, -70.2, 1, 2); put('ticker', 0, f + 5.6, N, 0, 0); put('ticker', 0, f2 + 3, S, 2, 1); put('screen', -6.6, f + 1.6, N, 0, 0); put('screen', 6.6, f + 1.6, N, 0, 1); put('poster', -10.6, f + 1.2, N, 0, 6); put('poster', 10.6, f + 1.2, N, 0, 7);
  put('screen', -3.6, f + 1.4, S, 2, 2); put('screen', 3.6, f + 1.4, S, 2, 0); put('garland', -4.9, f2 + 0.2, -60.62, 0, 0); put('garland', 4.9, f2 + 0.2, -60.62, 0, 1);
  put('pipe', -17.6, f, -66, 0, 0); put('pipe', 17.6, f, -65, 0, 0); put('receipts', -3, f, -63.6, 0, 0); put('receipts', 7, f, -68.6, 0, 1); put('receipts', -14.6, f2, -62.6, 0, 1); put('receipts', 13, f, -72.4, 0, 0);
  put('statue', -7.4, 24, -79.7, 2, 0); put('statue', 7.4, 24, -79.7, 2, 2); put('lamp', -3.6, 24, -80.2); put('lamp', 3.6, 24, -80.2);
}
// ───────────────────────── Арена ─────────────────────────
for (const [i, a] of [0.75, 2.35, 3.9, 5.5].entries()) on('a0', 'ruin', a, 0.62, (i % 4) as 0 | 1 | 2 | 3, i % 3);
on('a0', 'lamp', 1.57, 0.92); on('a0', 'lamp', 4.71, 0.92); on('a3', 'ruin', 4.2, 0.62, 1, 1); on('a4', 'ruin', 2.1, 0.62, 2, 2); on('a3', 'stone', 1.4, 0.7, 0, 2); on('a4', 'stone', 4.9, 0.7, 1, 2);
export const CLOUD_PLACED = P;
