/** Обстановка «de_bug2»: ящики там, где их помнят, базар видеокарт и дата-центр по углам. Стены — в dust.ts. */
import type { PropKind } from '../props';
import type { PropPlacement } from './types';

type Rot = 0 | 1 | 2 | 3;
type Extra = Pick<PropPlacement, 'yaw' | 'variant'>;
const props: PropPlacement[] = [];
/** Высота пола участка, который сейчас обставляем. */
let floor = 0;
const put = (kind: PropKind, x: number, z: number, rot: Rot = 0, variant = 0, dy = 0, extra: Extra = {}) => { props.push({ kind, x, y: floor + dy, z, rot, variant, ...extra }); };
/** Мелочь без столкновений можно крутить как угодно. */
const loose = (kind: PropKind, x: number, z: number, yaw: number, variant = 0, dy = 0) => put(kind, x, z, 0, variant, dy, { yaw });

/** Настенное: сторона, куда смотрит стена, её плоскость и список [вид, место вдоль стены, высота от пола участка, вариант]. */
const GAP = 0.005;
type OnWall = readonly [kind: PropKind, at: number, dy: number, variant?: number];
const south = (z: number, list: OnWall[]) => { for (const [k, x, dy, v] of list) put(k, x, z + GAP, 0, v, dy); };
const north = (z: number, list: OnWall[]) => { for (const [k, x, dy, v] of list) put(k, x, z - GAP, 2, v, dy); };
const east = (x: number, list: OnWall[]) => { for (const [k, z, dy, v] of list) put(k, x + GAP, z, 1, v, dy); };
const west = (x: number, list: OnWall[]) => { for (const [k, z, dy, v] of list) put(k, x - GAP, z, 3, v, dy); };

// ───────────────────────── База T ─────────────────────────
floor = 1.5;
put('cyberPickup', -9.5, 33.7, 1); put('camel', -12.4, 28.6, 1); put('dieselGen', -15.4, 25.75, 0);
put('woodCrateBig', 2.9, 33.8, 0, 1); put('woodCrate', 1.25, 34.3, 1, 1); put('woodCrate', 2.7, 33.9, 0, 3, 1.9);
put('sandbags', -3.1, 29.15, 2, 1); put('barrelRust', -10.6, 25.4, 0, 0); put('barrelRust', -9.9, 25.5, 1, 3); put('palm', 2, 31.4, 0, 0);
put('clayPots', 0.5, 25.6, 0, 1); loose('chicken', -7.2, 29, 0.6);
south(25, [['oldDoor', -12.6, 0, 0], ['awning', -12.6, 2.45, 0], ['shutters', -7.4, 2.3, 0], ['graffiti', 1.9, 0.9, 17], ['wallLantern', -11.4, 1.9]]);
north(35, [['wallRug', -15.4, 1, 0], ['shutters', -13, 2.6, 2], ['oldDoor', -7.2, 0, 1], ['shutters', -10.2, 2.6, 2]]);
east(-17, [['siteArrow', 29.3, 1.4, 3], ['shutters', 27.2, 1.3, 1]]);
north(29.6, [['graffiti', -3, 1.2, 0], ['wantedPoster', -0.6, 1.2, 5]]);


// ───────────────────────── Улица к длине: базар видеокарт ─────────────────────────
floor = 0;
put('gpuStall', 16.95, 23.4, 3, 0); put('gpuStall', 16.95, 19.6, 3, 1); put('gpuStall', 16.95, 15.2, 3, 2); put('stoneWell', 12.5, 24.4, 0, 0);
put('woodCrateBig', 12.7, 16.6, 0, 0); put('woodCrate', 13.1, 18.2, 1, 4); put('barrelRust', 12.1, 18, 0, 1); put('palm', 16.1, 28.7, 0, 1);
put('rugStack', 17.35, 26.4, 3, 0); put('clayPots', 17.3, 21.5, 3, 0); put('dataCrate', 9.75, 32.2, 1, 0); put('woodCrate', 17.2, 32.2, 0, 2);
loose('chicken', 11.2, 28.6, 2.1, 1); loose('chicken', 14.9, 12.6, 0.4, 2); loose('dryBush', 17.4, 9, 0);
put('laundryLine', 6.8, 28.5, 3, 0, 3.6);
east(9, [['awning', 17.75, 3, 1], ['awning', 20.65, 3, 1], ['posterWide', 24.2, 1.3, 3], ['siteArrow', 15.3, 1.7, 9]]);
west(18, [['wallRug', 11.4, 1.2, 1], ['acUnit', 21.5, 3.4], ['shutters', 26.6, 3, 1], ['oldDoor', 30.6, 0, 1], ['awning', 30.6, 2.5, 2]]);
south(8, [['siteArrow', 12.9, 1.6, 2], ['shutters', 10.4, 3, 1]]); north(33, [['graffiti', 13.6, 1.3, 15]]);
// Лавка за стеклом.
floor = 0.3;
put('shelf', 5.45, 18, 1, 1); put('shelf', 5.45, 20.6, 1, 2); put('counter', 7.5, 21.6, 2, 1); put('serverRack', 5.75, 16.85, 1, 2); put('boxStack', 8.2, 17, 0, 1);

// ───────────────────────── Двор у тоннелей ─────────────────────────
floor = 0;
put('oldCar', -30.4, 28.4, 0, 1); put('dieselGen', -30.8, 9.4, 1, 1); put('dataCrate', -31.35, 12.6, 1, 1); put('dataCrate', -31.35, 14.1, 1, 2);
put('woodCrateBig', -27.4, 20.6, 0, 1); put('woodCrate', -27.7, 18.95, 1, 0); put('gpuStall', -18.55, 14, 3, 0); put('rugStack', -18.2, 16.6, 3, 1);
put('scaffold', -31.2, 20.5, 1, 0); put('sandbags', -20.3, 9.9, 0, 0); put('palm', -20.4, 21.6, 0, 0); put('barrelRust', -22.5, 27.2, 0, 2); put('barrelRust', -22.45, 27.95, 2, 0);
put('woodCrate', -23.1, 34.2, 0, 3); put('stoneWell', -25.6, 31.4, 0, 1); loose('chicken', -24.4, 14.8, 1.2, 1); loose('dryBush', -31.4, 23.8, 0); loose('dryBush', -18.1, 23.3, 2);
east(-32, [['shutters', 17, 2.9, 2], ['oldDoor', 24.2, 0, 0], ['awning', 24.2, 2.5, 3], ['shutters', 28.4, 3.4, 0], ['wallRug', 32, 1.2, 2]]);
west(-17.5, [['shutters', 9.6, 2.7, 0], ['posterWide', 18.7, 1.4, 1], ['shutters', 21.6, 2.8, 1], ['acUnit', 12.2, 3.1]]);
south(8, [['siteArrow', -20.2, 1.8, 3], ['wallLantern', -26.2, 2.4]]);
north(35, [['graffiti', -27.2, 1.1, 8]]); west(-22, [['oldDoor', 25.7, 0, 1], ['shutters', 28.6, 2.6, 2]]);

// ───────────────────────── Суицид и верх мида ─────────────────────────
put('barrelRust', -4.1, 15, 0, 1); put('palm', 6.4, 12.2, 0, 1); put('woodCrate', 3.3, 13.35, 0, 1); put('woodCrate', 2.05, 13.3, 1, 3); put('barrelRust', 7.9, 7.45, 0, 0);
loose('chicken', 1.2, 9, 2.6); put('sandbags', -3.6, 6.6, 0, 0);
east(-5, [['graffiti', 10.6, 1.3, 7], ['shutters', 8, 2.9, 0], ['oldDoor', 4.2, 0, 2], ['shutters', 1.2, 2.2, 1], ['shutters', -5.6, 2, 0], ['siteArrow', -12, 0.7, 3], ['acUnit', -3.6, 1.4]]);
north(14, [['oldDoor', 0.9, 0, 0], ['awning', 0.9, 2.5, 2], ['posterWide', 6.6, 1.3, 4]]);
east(-4.5, [['wantedPoster', 17, 1, 10]]); west(-0.5, [['wallRug', 21.6, 2, 3]]);
floor = -1.5;
// Тот самый ящик под короткой.
put('woodCrate', -0.15, -5.6, 0, 0); put('barrelRust', -4.6, -14.2, 0, 2); put('barrelRust', -4.55, -13.45, 1, 0); put('laundryLine', -2.25, -13.4, 0, 0, 4.2);
south(-15, [['graffiti', -2.4, 3.05, 11]]);

// ───────────────────────── Короткая ─────────────────────────
floor = 0.6;
put('woodCrate', 1.6, -10.35, 0, 2); put('barrelRust', 5.1, 5.9, 0, 3);
west(5.5, [['oldDoor', 2.8, 0, 1], ['awning', 2.8, 2.5, 0], ['shutters', -0.6, 2.4, 0], ['shutters', -4.4, 2.4, 1]]);
south(-11, [['siteArrow', 6.4, 1.6, 2]]);
floor = 1.5;
put('sandbags', 8.5, -18.9, 0, 2); put('woodCrate', 8.15, -13.7, 0, 1); east(7.5, [['shutters', -16, 2, 0]]); west(13, [['graffiti', -14.8, 1, 9]]);

// ───────────────────────── Длина ─────────────────────────
floor = 0;
put('barrelRust', 12.05, 7, 0, 0); put('woodCrate', 12.25, 5.7, 0, 0);
// Синий контейнер у выхода из дверей и машина на полпути.
put('containerBlue', 23.7, -3.2, 0, 0); put('oldCar', 32.7, -4.2, 0, 0); put('woodCrateBig', 28.1, -10.9, 0, 3); put('barrelRust', 27.45, -1.2, 0, 2); put('woodCrate', 17.9, 1.35, 0, 1); put('dieselGen', 21.8, 1.35, 2, 0);
loose('dryBush', 33.5, 1.8, 0); loose('chicken', 29.4, -1.8, 5, 1);
south(-4.5, [['shutters', 17, 3.2, 1], ['oldDoor', 18.6, 0, 0], ['graffiti', 14.9, 1.1, 16]]); north(2, [['siteArrow', 19.6, 1.7, 0], ['shutters', 24.6, 2.8, 1]]);
west(34, [['posterWide', -1.2, 1.7, 0], ['shutters', -7, 2, 1], ['wantedPoster', -10.6, 1.1, 3], ['wallRug', -14.8, 2.2, 0]]);
east(27, [['oldDoor', -6.4, 0, 1], ['siteArrow', -11.4, 1.9, 2]]);
floor = -1.2;
put('woodCrate', 33.3, 13.5, 0, 2); put('barrelRust', 27.5, 13.8, 0, 3); put('woodCrate', 27.7, 8, 0, 0); put('sandbags', 30.6, 7.2, 0, 1);
north(14.2, [['graffiti', 30.6, 1.4, 3]]);

// ───────────────────────── Точка А ─────────────────────────
floor = 1.8;
put('siteMark', 20.5, -28.1, 0, 0); put('woodCrateBig', 18.2, -30.4, 0, 0); put('woodCrateBig', 20.2, -30.55, 0, 2); put('woodCrate', 18.3, -30.4, 1, 4, 1.9); put('woodCrate', 18.05, -28.75, 0, 1); put('woodCrateBig', 22.8, -25.8, 1, 3); put('dataCrate', 23.1, -31, 0, 0);
floor = 1.5;
put('sandbags', 26.2, -22.4, 1, 1); put('barrelRust', 13.75, -17.4, 0, 2); put('dataCrate', 25.9, -36.35, 0, 1); put('dataCrate', 23.4, -36.35, 0, 2); put('serverRack', 21.8, -36.4, 0, 1); put('serverRack', 21, -36.4, 0, 2); put('cableMess', 21.6, -34.9, 0, 0); put('cyberPickup', 32.7, -27.2, 0, 1);
put('woodCrate', 27.7, -32.3, 0, 3); put('palm', 16, -34.6, 0, 1); put('dieselGen', 20.2, -17.65, 2, 1); put('solarPanel', 24.6, -17.7, 2, 0); put('sandbags', 28, -19.2, 0, 0);
loose('chicken', 31.4, -34.2, 3.6, 3); loose('dryBush', 13.6, -36.5, 1);
north(-17, [['oldDoor', 15.8, 0, 0], ['awning', 15.8, 2.5, 1], ['shutters', 18.1, 3, 1], ['graffiti', 22.8, 1.6, 6], ['shutters', 25.2, 3.4, 0]]);
south(-37, [['shutters', 14.8, 3.2, 0], ['posterWide', 18.6, 1.4, 3], ['shutters', 22.4, 3.6, 1]]); south(-33, [['siteArrow', 28.6, 1.6, 0]]); south(-35.4, [['graffiti', 32, 0.9, 14]]);
west(34, [['shutters', -20.6, 3.2, 2], ['oldDoor', -23, 0, 1], ['awning', -23, 2.5, 3], ['wantedPoster', -31.4, 1.1, 8]]);

// ───────────────────────── База CT и CT mid ─────────────────────────
floor = -1.5;
for (const [i, z] of [-36.5, -35.73, -34.96].entries()) put('serverRack', -0.48, z, 1, i); put('serverRack', 1.2, -36.45, 0, 0); put('serverRack', 1.97, -36.45, 0, 1); put('cableMess', 1.3, -35.3, 0, 1); put('satDish', 0.4, -34.6, 0, 0, 2.92); put('dieselGen', -0.4, -31.2, 1, 0);
put('cyberPickup', 11.85, -25.4, 0, 0); put('woodCrateBig', 11.9, -30.6, 0, 3); put('woodCrate', 10.3, -31.1, 0, 1); put('dataCrate', 6.6, -20.65, 2, 0); put('sandbags', 1.6, -26.4, 1, 1); put('stoneWell', 6, -26.8, 0, 0); put('palm', 9.6, -22.7, 0, 0);
loose('chicken', 3.6, -24, 1.4); loose('dryBush', 12.5, -20.6, 0);
east(-1, [['shutters', -24.6, 2.8, 0], ['graffiti', -23.6, 1.1, 1]]); north(-20, [['siteArrow', 4.6, 1.6, 0], ['shutters', 6.2, 3.4, 1]]);
west(13, [['posterWide', -28.9, 1.1, 2]]);
put('woodCrate', 2.35, -19.35, 0, 4); put('barrelRust', -6.6, -16.05, 0, 0); 
south(-21.4, [['oldDoor', -3.6, 0, 0], ['shutters', -5.9, 2.9, 1]]); north(-15.6, [['siteArrow', -5.8, 1.6, 1]]); west(3, [['wallRug', -17.6, 1, 2]]);
south(-30, [['oldDoor', -4.8, 0, 1], ['shutters', -3, 3, 0]]); north(-26.5, [['graffiti', -4, 1.2, 4]]);

// ───────────────────────── Двор у окна Б ─────────────────────────
floor = 0;
put('woodCrate', -16.7, -24.9, 0, 0); put('dieselGen', -11.15, -24, 3, 1); put('dataCrate', -16.8, -29.3, 1, 0); put('woodCrateBig', -13.2, -23.6, 0, 2); put('sandbags', -14.6, -17.45, 0, 2); put('palm', -13.6, -27.2, 0, 1); loose('chicken', -14.8, -20.6, 2);
south(-30, [['oldDoor', -14.8, 0, 0], ['awning', -14.8, 2.5, 0], ['shutters', -12.2, 2.9, 1]]); north(-17, [['graffiti', -12.4, 1.2, 2]]); west(-10.5, [['shutters', -25, 2.6, 1]]); east(-17.4, [['siteArrow', -23.6, 1.6, 3]]);

// ───────────────────────── Точка Б ─────────────────────────
put('siteMark', -26, -27, 0, 1); put('bombDeploy', -25.4, -26.2, 0, 0); put('woodCrateBig', -28.6, -29.6, 0, 1); put('woodCrate', -28.6, -27.95, 1, 0); put('woodCrate', -28.5, -29.7, 1, 2, 1.9); put('woodCrateBig', -23.2, -24.4, 0, 0); put('woodCrate', -24.9, -23.9, 0, 3); put('dataCrate', -22.4, -29.6, 3, 2);
put('oldCar', -19.4, -34.2, 0, 2); put('woodCrate', -18.75, -24.9, 0, 1); put('barrelRust', -18.5, -22.4, 0, 0); put('barrelRust', -18.55, -23.15, 0, 3); put('palm', -20.4, -19.2, 0, 0); put('scaffold', -32.2, -23.4, 1, 1); put('woodCrate', -32.3, -16.75, 0, 4); put('gpuStall', -23.2, -17.4, 0, 1);
loose('chicken', -29.6, -20.6, 0.2, 2); loose('chicken', -21.6, -21.7, 4, 1); loose('dryBush', -32.4, -31.4, 1);
east(-33, [['shutters', -20.4, 2.8, 0], ['oldDoor', -26.2, 0, 1], ['awning', -26.2, 2.5, 2], ['graffiti', -30.4, 1.5, 13], ['wallRug', -18.6, 1.3, 3]]);
west(-18, [['siteArrow', -22.4, 1.9, 2], ['shutters', -31, 2.6, 1], ['wantedPoster', -29.8, 1.2, 1]]);
north(-16, [['graffiti', -26, 1.2, 12], ['shutters', -23, 3.2, 1], ['oldDoor', -19.6, 0, 0]]);
floor = 0.6;
put('dataCrate', -31.9, -36.3, 0, 0); put('dataCrate', -30.4, -36.3, 0, 1); put('dataCrate', -28.9, -36.3, 0, 2); put('serverRack', -24.6, -36.4, 0, 0); put('serverRack', -23.8, -36.4, 0, 2); put('sandbags', -28.6, -33.8, 0, 2);
south(-37, [['shutters', -30.6, 3, 2], ['graffiti', -26.8, 1.7, 5]]);

// ───────────────────────── Тоннели: там майнят ─────────────────────────
put('dataCrate', -17.75, -1.65, 0, 1); put('barrelRust', -22, 6.9, 0, 0); put('woodCrate', -31.3, -1.65, 0, 2); put('serverRack', -31.45, -5.6, 1, 0); put('serverRack', -31.45, -4.83, 1, 2); put('cableMess', -30.4, -5.6, 0, 1);
north(-1, [['wallRug', -28.6, 0.6, 1], ['wantedPoster', -19.6, 0.9, 6]]); south(-6.5, [['graffiti', -23.6, 0.9, 10], ['siteArrow', -26.7, 1.6, 3], ['wallLantern', -18.4, 1.7]]); east(-25.5, [['wallLantern', 4, 1.8]]); west(-21.5, [['posterWide', 2.4, 0.9, 2], ['wallLantern', 5.2, 1.8]]); east(-32, [['cableBundle', -9.4, 2.2], ['wallLantern', -11.2, 1.7]]);
floor = -1.5;
put('serverRack', -13.1, -10.05, 1, 1); put('serverRack', -13.1, -9.28, 1, 0); put('cableMess', -12, -9.8, 0, 0); put('woodCrate', -10.05, -3.05, 0, 3);
south(-10.6, [['cableBundle', -11.4, 2.3]]); north(-7.2, [['siteArrow', -7.4, 1.3, 1]]); north(-2.4, [['wallLantern', -11.9, 1.8]]);

// ───────────────────────── Крыши ─────────────────────────
floor = 0;
for (const [i, [x, y, z, r]] of ([[-8.6, 6.6, 15.4, 2], [8.1, 5.2, 24.6, 1], [6.4, 5.2, -1, 3], [13.1, 6.8, -5.4, 0], [-2.2, 4.8, -22.4, 0], [27.9, 6.8, -33.9, 0], [-16.4, 6, -30.8, 0]] as const).entries()) put('satDish', x, z, r, i, y);

export const DUST_PROP_LIST: PropPlacement[] = props;
