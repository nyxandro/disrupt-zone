/**
 * Обстановка «Dark Factory». Отдельно от стен, чтобы станки можно было двигать, не разбираясь в планировке.
 * Координаты внутри both — для северо-западной половины: близнец сам переезжает на юго-восток и разворачивается лицом.
 */
import type { PropKind } from '../props';
import type { PropPlacement } from './types';

type Rot = 0 | 1 | 2 | 3;
type Extra = Pick<PropPlacement, 'yaw' | 'variant'>;
const props: PropPlacement[] = [];
let turned = false;
const put = (kind: PropKind, x: number, z: number, rot: Rot = 0, y = 0, variant = 0, extra: Extra = {}) => {
  props.push(turned ? { kind, x: -x, y, z: -z, rot: ((rot + 2) % 4) as Rot, variant, ...extra } : { kind, x, y, z, rot, variant, ...extra });
};
const both = (draw: (far: boolean) => void) => { draw(false); turned = true; try { draw(true); } finally { turned = false; } };
/** Ряд одинаковых предметов вдоль оси. */
const row = (kind: PropKind, n: number, x: number, z: number, dx: number, dz: number, rot: Rot = 0, y = 0, v0 = 0) => { for (let i = 0; i < n; i++) put(kind, x + dx * i, z + dz * i, rot, y, v0 + i); };

/** Настенное: face — плоскость стены, зазор убирает мерцание спинки. N — стена на севере, лицом на юг, и так далее. */
const GAP = 0.006;
const onN = (kind: PropKind, x: number, face: number, y: number, v = 0) => put(kind, x, face + GAP, 0, y, v);
const onS = (kind: PropKind, x: number, face: number, y: number, v = 0) => put(kind, x, face - GAP, 2, y, v);
const onW = (kind: PropKind, z: number, face: number, y: number, v = 0) => put(kind, face + GAP, z, 1, y, v);
const onE = (kind: PropKind, z: number, face: number, y: number, v = 0) => put(kind, face - GAP, z, 3, y, v);

const T = 0.15, UP = 4.2, TOP = 7.45, PH = 1.2;

// ───────────────────────── Сборочный цех ─────────────────────────
both((far) => {
  const v = far ? 1 : 0;
  // Линия A (близнец — B): по ленте можно пробежать, посередине разрыв для перехода.
  put('conveyorEnd', -22.6, -6.4, 3); put('conveyor', -20.5, -6.4, 0, 0, v); put('conveyor', -17.5, -6.4, 0, 0, v + 1);
  put('scanGate', -22, -6.4, 1, 0, v); put('press', -14.7, -6.4, 0, 0, v);
  put('conveyor', -10, -6.4, 0, 0, v + 2); put('conveyor', -7, -6.4, 0, 0, v); put('conveyorEnd', -4.9, -6.4, 1);
  put('roboArm', -20.2, -8.3, 0, 0, v); put('roboArm', -17.6, -4.6, 2, 0, v + 1); put('roboArm', -6.4, -8.3, 0, 0, v + 2); put('roboArm', -8.8, -4.6, 2, 0, v);
  put('agentWorker', -10.9, -5.4, 2, 0, v); put('agentWorker', -19.6, -5.4, 2, 0, v + 1);
  // Линия C поперёк цеха: невысокий барьер против прострела вдоль.
  put('conveyorEnd', 13.5, -9.3, 2); put('conveyor', 13.5, -7.2, 1, 0, v); put('conveyor', 13.5, -4.2, 1, 0, v + 1); put('press', 13.5, -1.5, 1, 0, v + 1);
  put('roboArm', 11.6, -7, 1, 0, v + 1); put('roboArm', 15.4, -4.6, 3, 0, v);
  // Ширмы: контейнер против ворот базы, станок против двери под галереей.
  put('containerBlue', 22.2, -4.8, 1, 0, v); put('crateMetal', 20.3, -6.8, 0, 0, v);
  put('cncMachine', -24.2, -9.2, 1, 0, v); put('powerCabinet', -24.6, -7.52, 1, 0, v); put('cncMachine', 9.2, -10.2, 3, 0, v); put('palletBoxes', 18, -9, 0, 0, v);
  // Под мостками вдоль стены.
  put('cncMachine', -13.4, -13.04, 0, 0, v); put('powerCabinet', -19, -10.72, 1, 0, v); put('ventUnit', -2.6, -13.2, 0, 0, v); put('crateMetal', 9.4, -13.1, 0, 0, v);
  // Середина: вокруг шахты под пультом.
  put('press', 5, -8, 0, 0, v); put('palletLow', -9.2, -1.2, 0, 0, v); put('serverRack', 8.8, -2.5, 3, 0, v);
  put('controlDesk', -3.4, 0, 3, 0, v); put('deliveryBot', -1.4, -7.6, 1, 0, v);
  put('powerCabinet', -8.2, -1.7, 3, 0, v + 1); put('powerCabinet', -8.2, -0.7, 3, 0, v); put('cncMachine', -20.6, -1.2, 2, 0, v + 1);
  onW('tv', 0, 1.5, 1.5, v); onN('factorySign', 0, 1.5, 2.6, far ? 7 : 3);
  // Верх: табло, вывески, вентиляторы, груз на кране.
  onW('kpiBoard', 0.6, -28 + T, 4.9, far ? 2 : 1); onW('bigFan', 8.4, -28 + T, 7.2, 1); onW('factorySign', 5, -28 + T, 3.45, far ? 5 : 0);
  onN('neonSign', -15, -14 + T, 7.2, far ? 4 : 5); onN('factorySign', 11.4, -14 + T, 7.4, far ? 4 : 7);
  onN('factoryPoster', -17, -14 + T, UP + 1, 1 + v * 6); onN('factoryPoster', 0.8, -14 + T, 1.1, 4 + v * 5);
  onW('warningBeacon', 7.3, -28 + T, 3.5); onN('warningBeacon', 6.6, -14 + T, 3.4);
  put('craneHook', 19.5, 3.8, 0, 7); put('containerBlue', 19.5, 3.8, 1, 4.4, v);
  for (const [x, z] of [[-24, -6], [-8, -8], [8, -8]]) put('highbayLamp', x, z, 0, 9.8, v);
  put('drone', -11, -2.4, 0, 6.2, v, { yaw: 0.6 });
  // Мостки: укрытие в рост у стены, рядом 1.6 м прохода.
  put('powerCabinet', -24.6, -13.34, 1, UP, v); put('powerCabinet', -20.6, -11.82, 1, UP, v + 1); put('ventUnit', -12.4, -13.24, 0, UP, v); put('crateMetal', 6.2, -13.24, 0, UP, v);
});

// ───────────────────────── Пульт и его крыша ─────────────────────────
both((far) => {
  const v = far ? 1 : 0;
  put('controlDesk', -4.2, 1.9, 1, UP, v); put('gamerChair', -3.1, 1.9, 3, UP, v, { yaw: 0.3 }); put('serverRack', 2.35, -3.3, 0, UP, v);
  onW('tv', 0, 1.5, UP + 1.3, v + 2); onS('whiteboard', 0, -1.5, UP + 1, 2 + v);
  put('ventUnit', -2.4, -1.4, 0, TOP, v); put('crateMetal', 0.6, -0.6, 0, TOP, v);
});

// ───────────────────────── Базы ─────────────────────────
both((far) => {
  const v = far ? 1 : 0;
  onW('kpiBoard', 0, -42, 3.7, far ? 3 : 0); onW('bigFan', 11, -42, 5.2, 1);
  onE('factorySign', 1.6, -28 - T, 2.6, far ? 3 : 7); onE('neonSign', 5, -28 - T, 5.6, far ? 5 : 1); onN('pipesWall', -38.4, -14 + T, 1.6, v);
  onN('factoryPoster', -34.8, 6.7, 1, far ? 8 : 10); onS('factoryPoster', -34.8, 6.4, 1, far ? 7 : 9);
  put('highbayLamp', -38, -6, 0, 7.8, v); put('highbayLamp', -38, 6, 0, 7.8, v);
  put('crateMetal', -30.4, 11.8, 0, 0, 1); put('palletBoxes', -31.8, 11.9, 0, 0, v);
});
// Проходная: турникеты, охрана, которой нет, и часы, на которых отмечаться больше некому.
row('turnstile', 4, -33.4, -2.6, 0, 1.75, 1); put('receptionDesk', -39.6, -12.4, 0, 0, 1); onE('timeClock', -2.4, -28 - T, 1.1); put('scanGate', -33.4, -6.9, 1);
put('bossHologram', -38.3, 0, 1); put('sofa', -41.4, 11.8, 1, 0, 1); put('vending', -36, 13.3, 2, 0, 1); put('bigPlant', -41.3, -9.8, 0, 0, 2); put('waterCooler', -34.7, 13.5, 2); put('powerCabinet', -41.6, -5.4, 1);
onS('poster', -33.8, 14 - T, 1.1, 10); onW('factoryPoster', -7, -34.9, 1, 2);
// Зарядная: агенты спят стоя, просыпаются сразу в бой.
for (const [i, z] of [-12.6, -11.35, -6.2, -4.95, -0.6, 0.65, 5.4, 6.65, 11.4, 12.65].entries()) put('chargePod', 41.45, z, 3, 0, i);
row('chargePod', 3, 34.4, -2.6, 0, 1.15, 1); row('chargePod', 2, 33.38, -2.6, 0, 1.15, 3, 0, 1);
put('agentWorker', 38.8, -9, 3, 0, 1); put('agentWorker', 36.6, 12.8, 2); put('serverRack', 35.4, -13.3, 0); put('serverRack', 36.16, -13.3, 0, 0, 1); put('controlDesk', 36.6, 7, 1);
put('bossHologram', 32.2, 4.6, 3, 0, 1); onW('factorySign', 11.6, 28 + T, 2.7, 5); onE('neonSign', 5.6, 42, 6.4, 4);

// ───────────────────────── Склад голов и рук ─────────────────────────
row('rackTall', 3, -14.1, -22.96, 2.8, 0, 2); row('rackTall', 3, 0.1, -22.96, 2.8, 0, 2, 0, 1);
row('rackTall', 2, -23.4, -26.9, 2.8, 0); row('rackTall', 3, -8.6, -26.9, 2.8, 0, 0, 0, 2); row('rackTall', 2, 7, -26.9, 2.8, 0);
put('rackTall', -16.4, -28.58, 1); put('rackTall', 2.6, -28.58, 3, 0, 1); put('rackTall', -23.6, -23.3, 1, 0, 1); put('rackTall', 25, -15.6, 1);
row('rackTall', 3, -18, -17.4, 2.8, 0, 0, 0, 1); row('rackTall', 2, -4.2, -17.4, 2.8, 0, 2); put('rackTall', 9.4, -17.4, 1, 0, 2);
put('containerBlue', 15.4, -26.4, 1); put('containerBlue', 22.6, -21.2, 0, 0, 1); put('containerBlue', 15.4, -17.2, 1, 0, 1);
put('forklift', -18.6, -24.6, 1); put('palletBoxes', -4.4, -24.6, 0, 0, 1); put('palletLow', -5.75, -24.6); put('palletBoxes', -26.4, -21);
put('palletBoxes', -11.2, -28.9); put('crateMetal', 18.6, -19.3); put('barrelGroup', 26.4, -20.8); put('forklift', 11.8, -24.4, 3, 0, 1);
put('cableReel', -4, -20.9, 1); put('palletBoxes', 0.6, -19.2); put('crateMetal', 0.6, -19.2, 0, 1.5, 1); put('palletBoxes', -13, -19.5, 0, 0, 1); put('crateMetal', -13, -19.5, 0, 1.5); put('agentWorker', -7.6, -28.8, 0, 0, 1); put('deliveryBot', 3, -20.9, 1);
onS('factorySign', -16.4, -14 - T, 2.9, 6); onN('bigFan', -19, -30, 5.4); onN('kpiBoard', 4, -30, 5, 2); onS('factoryPoster', 0.4, -14 - T, 1.1, 6);
// На крыше стеллажа, вровень с мостками: укрытие, которое не съедает проход.
put('crateMetal', 5.6, -23, 0, UP); put('palletLow', -13.4, -23, 0, UP, 1);

// ───────────────────────── Котельная ─────────────────────────
row('tank', 3, 14.3, 23.55, -2.75, 0, 2); row('tank', 3, 0.2, 23.55, -2.75, 0, 2, 0, 1);
put('tank', -12, 18.2, 0, 0, 1); put('tank', -25, 15.3, 0, 0, 2); put('tank', 6.4, 17.6, 0, 0, 2); put('tank', 16.8, 17.2); put('tank', 26, 22.2, 0, 0, 1);
row('pipeRun', 2, 10.6, 26.8, -3, 0); row('pipeRun', 2, -17.6, 20.2, -3, 0, 2, 0, 1); put('pipeRun', -1.6, 28.4, 1);
put('generator', -22, 25.4, 1); put('generator', -22, 28, 1, 0, 1); put('ventUnit', 13.4, 17.2, 1); put('generator', -0.6, 15.3, 0, 0, 1); put('barrelGroup', -8, 19, 0, 0, 1); row('powerCabinet', 2, -8.6, 14.7, 0, 1.01, 3, 0, 1);
row('powerCabinet', 3, -25, 20.2, 0, 1, 1); put('powerCabinet', 6, 29.7, 2);
put('barrelGroup', 24.8, 28.4); put('barrelGroup', 6.2, 21, 0, 0, 1); put('crateMetal', -3.4, 26); put('controlDesk', 15.4, 29.2, 2); put('agentWorker', 15.2, 27.9, 0, 0, 1); put('deliveryBot', -2.6, 19.4, 1);
onS('pipesWall', -19, 30, 1.4); onS('pipesWall', 1, 30, 1.4, 1); onN('pipesWall', 15, 14 + T, 5); onS('bigFan', 7, 30, 5.6); onN('factorySign', 5, 14 + T, 5, 7); onS('neonSign', -5, 30, 5.6, 3);
put('powerCabinet', -5.4, 22.14, 2, UP);
// Топки: приборы и трубы на боках, чтобы кирпич не стоял голой коробкой.
onS('pipesWall', -14.8, 23.5, 1.2); onW('factorySign', 25.4, -13, 2.6, 0); onE('factoryPoster', 25.4, -16.6, 1.3, 9); onS('pipesWall', 20.6, 24.7, 1.2, 1); onW('factorySign', 26.6, 22.4, 2.6, 7);
onW('bigFan', 17.4, 3.15, 4.8); onE('factorySign', 26.8, 2.85, 3.5, 1); onE('bigFan', 17.4, 2.85, 4.8, 1);
for (const x of [-16, 2]) { put('highbayLamp', x, -21, 0, 7.8); put('highbayLamp', -x, 21, 0, 7.8, 1); }

// ───────────────────────── Комната для людей: пыль и тишина ─────────────────────────
put('sofa', -41.4, -24.6, 1, 0, 2); put('sofa', -37.6, -29.4, 0, 0, 0); put('kitchenTable', -37.6, -26.6, 0, 0, 1); put('barStool', -38.7, -26.4); put('beanbag', -39.6, -21.4, 0, 0, 2);
put('pingpong', -37.8, -17, 0); put('arcade', -41.4, -19.3, 1, 0, 2); put('vending', -34.2, -29.4, 0, 0, 0); put('bigPlant', -41.3, -29.3, 0, 0, 1);
put('fridge', -32.9, -29.4, 0, 0, 1); row('counter', 2, -31.4, -29.65, 2.02, 0, 0); put('coffeeMachine', -31.6, -29.7, 0, 0.92, 1); put('kitchenTable', -30.6, -23.6, 0, 0, 2); put('waterCooler', -28.4, -22, 3, 0, 1);
put('boxStack', -29, -15, 0, 0, 2); put('shelf', -35.7, -14.4, 2, 0, 1); put('sofa', -31.2, -19, 2, 0, 1); put('aquarium', -40.9, -14.5, 2, 0, 1);
onE('factorySign', -24.4, -33.68, 2.8, 2); onN('posterWide', -39.6, -30, 1.4, 0); onS('factoryPoster', -38.6, -14 - T, 1.2, 11); onW('clock', -16, -42, 2.6, 2); onS('ledTicker', -31.2, -14 - T, 3.2, 1);
put('ceilingLamp', -38, -25, 0, 4.27); put('ceilingLamp', -31, -26, 0, 4.27, 1);

// ───────────────────────── Чистая комната: «Пробуждение агента» ─────────────────────────
for (const [i, z] of [20.4, 22.5, 24.6].entries()) put('chargePod', 41.45, z, 3, 0, i + 1);
put('bossHologram', 38, 22.5, 3, 0, 2); put('controlDesk', 35, 19.2, 0); put('controlDesk', 32.9, 24.9, 3, 0, 1); put('serverRack', 37.4, 26.2, 2); put('roboArm', 39.8, 20.2, 1, 0, 1); put('agentWorker', 34.2, 22.6, 3, 0, 1);
put('cncMachine', 40.6, 15.2, 0); put('powerCabinet', 29.2, 23.4, 1); put('agentWorker', 33.2, 15, 0); put('crateMetal', 41.1, 29.1); put('chargePod', 36.4, 29.4, 2, 0, 1);
onE('factorySign', 16.2, 42, 2.8, 3); onS('factoryPoster', 39.4, 30, 1.2, 3);
put('ceilingLamp', 36.6, 22.5, 1, 4.27); put('ceilingLamp', 30, 21, 1, 4.27);

// ───────────────────────── Погрузочная рампа ─────────────────────────
put('containerBlue', 40.7, -25.6, 1, PH, 1); put('palletBoxes', 37.2, -23.4, 0, PH); put('barrelGroup', 37, -29.1, 0, PH);
put('forklift', 33.6, -20.6, 0, 0, 1); put('palletBoxes', 34.9, -23.4, 0, 0, 1); put('crateMetal', 34.9, -29.2); put('cableReel', 41.2, -14.8, 0); put('palletBoxes', 31.8, -16.4); put('barrelGroup', 29, -22.4); put('agentWorker', 33.8, -26.4, 3, 0, 1);
onE('factorySign', -17, 42, 2.4, 1); onN('factoryPoster', 32.2, -30, 1.3, 12);
put('ceilingLamp', 32, -23, 1, 4.27); put('ceilingLamp', 38.6, -24, 0, 4.27, 1);

// ───────────────────────── Инженерка ─────────────────────────
put('generator', -41.3, 22.4, 1, PH); put('generator', -41.3, 25, 1, PH, 1); put('controlDesk', -37.4, 21.4, 3, PH); put('powerCabinet', -38, 29.7, 2, PH); put('powerCabinet', -37, 29.7, 2, PH, 1);
put('tank', -29.6, 21.6, 0, 0, 2); put('pipeRun', -32.8, 29.5, 0); put('cableReel', -34.8, 23, 1); put('desk', -34.4, 14.7, 0, 0, 2); put('laptopOpen', -34.5, 14.8, 0, 0.75, 6); put('shelf', -32.6, 14.5, 0, 0, 2); put('serverRack', -29, 14.8, 0, 0, 1);
put('agentWorker', -33.6, 26.6, 1, 0, 2);
onW('pipesWall', 20.4, -42, 1.5); onW('bigFan', 27.4, -42, 1.7, 1); onS('factoryPoster', -35, 30, 1.3, 2);
put('ceilingLamp', -32, 22, 1, 4.27, 1); put('ceilingLamp', -38.6, 24, 0, 4.27);

export const FACTORY_MAP_PROPS: PropPlacement[] = props;
