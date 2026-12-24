/** Обстановка «Офиса». Отдельно от стен, чтобы мебель можно было двигать, не разбираясь в планировке. */
import type { PropKind } from '../props';
import type { PropPlacement } from './types';

type Rot = 0 | 1 | 2 | 3;
type Extra = Pick<PropPlacement, 'yaw' | 'variant'>;
const props: PropPlacement[] = [];
const put = (kind: PropKind, x: number, z: number, rot: Rot = 0, y = 0, extra: Extra = {}) => { props.push({ kind, x, y, z, rot, ...extra }); };

/** Плоскость стены: куда смотрит настенное и где её лицо. Зазор убирает мерцание спинки. */
const GAP = 0.005;
const onN = (kind: PropKind, x: number, face: number, y: number, variant = 0) => put(kind, x, face + GAP, 0, y, { variant });
const onS = (kind: PropKind, x: number, face: number, y: number, variant = 0) => put(kind, x, face - GAP, 2, y, { variant });
const onW = (kind: PropKind, z: number, face: number, y: number, variant = 0) => put(kind, face + GAP, z, 1, y, { variant });
const onE = (kind: PropKind, z: number, face: number, y: number, variant = 0) => put(kind, face - GAP, z, 3, y, { variant });

const LAMP_H = 6.8 - 0.13, UP = 3.6, DESK = 0.75;
/** Лица стен опенспейса: стены толщиной 0.24 на осях ±14 и ±10. */
const W = -13.88, E = 13.88, N = -9.88, S = 9.88;

let seatNo = 0;
/** Одно рабочее место; dir — с какой стороны островка сидят (+1 — юг). */
function seat(cx: number, cz: number, dir: 1 | -1) {
  const i = seatNo++, r: Rot = dir > 0 ? 0 : 2, back: Rot = dir > 0 ? 2 : 0;
  const at = (kind: PropKind, dx: number, dz: number, extra: Extra = {}) => put(kind, cx + dx * dir, cz + dz * dir, r, DESK, { variant: i, ...extra });
  put('desk', cx, cz + 0.45 * dir, r, 0, { variant: i });
  switch (i % 5) {
    case 0: at('monitorDual', 0, 0.28); break;
    case 1: at('monitor', -0.36, 0.26); at('deskClutter', 0.4, 0.4); break;
    case 2: at('laptopOpen', -0.2, 0.52, { yaw: 0.12 }); break;
    case 3: at('monitor', 0.3, 0.26); at('rubberDuck', -0.5, 0.5, { yaw: 0.5 }); break;
    default: at('monitorDual', 0, 0.28); break;
  }
  // Стулья стоят вразнобой: как бросили в пятницу, так и крутятся. Кто-то свой уже унёс домой.
  const twist = [0.25, -0.5, 0.1, 0.8, -0.2, 0, -0.9][i % 7];
  if (i % 8 !== 6) put(i % 4 === 1 ? 'gamerChair' : 'chair', cx + [0, 0.1, -0.12][i % 3], cz + 1.24 * dir, back, 0, { yaw: twist, variant: i });
}
/** Островок: столы спинками друг к другу, между ними перегородка. */
function island(cx: number, cz: number, cols: number) {
  for (let i = 0; i < cols; i++) {
    const x = cx + (i - (cols - 1) / 2) * 1.62;
    put('partition', x, cz, 0, 0, { variant: seatNo });
    seat(x, cz, 1); seat(x, cz, -1);
  }
}

// ───────────────────────── Опенспейс ─────────────────────────
island(-8.6, -4, 2); island(-3.7, -4, 2);
island(8.6, 4, 2); island(3.7, 4, 2);
// Высокие укрытия: стеллажи с наградами «Самый громкий питч» и пара автоматов.
put('shelf', -9.4, 2.55, 2, 0, { variant: 0 }); put('shelf', -8.08, 2.55, 2, 0, { variant: 1 });
put('shelf', -8.74, 3, 0, 0, { variant: 2 }); put('boxStack', -6.9, 2.75, 0, 0, { variant: 0 });
put('vending', 9.3, -2.7, 0, 0, { variant: 0 }); put('vending', 8.2, -2.7, 0, 0, { variant: 1 });
put('printer', 8.75, -3.5, 2, 0, { variant: 0 }); put('boxStack', 7.1, -2.95, 1, 0, { variant: 1 });
put('bigPlant', -3.6, 2.8); 
put('bigPlant', 3.6, -2.8, 0, 0, { variant: 1 }); 
// Свободные углы: юго-запад и северо-восток.
put('sofa', -9.4, 6.3, 2, 0, { variant: 0 }); put('bigPlant', -13.3, 6.45);
put('sofa', 9.4, -6.3, 0, 0, { variant: 1 }); put('bigPlant', 13.3, -6.45, 0, 0, { variant: 1 });
// Под антресолями.
put('waterCooler', -13.55, -7.1, 1); put('plant', -8.35, -9.5, 0, 0, { variant: 0 });
put('waterCooler', 13.55, 7.1, 3); put('plant', 8.2, 9.5, 2, 0, { variant: 1 }); put('boxStack', 4.6, 9.3, 2, 0, { variant: 2 });
// Сердцевина под мостиком: экраны, вывеска и доска позора.
onE('tv', 0, -1.3, 1.25, 0); onW('tv', 0, 1.3, 1.25, 1);
onS('neonSign', 0, -1.2, 2.35, 0); onN('neonSign', 0, 1.2, 2.35, 1);
onS('posterWide', 0, -1.2, 1.05, 0); onN('whiteboard', 0, 1.2, 0.95, 2);
// Стены опенспейса.
onW('ledTicker', -0.6, W, 2.72, 0); onE('ledTicker', 0.6, E, 2.72, 1);
onW('poster', 2, W, 1.05, 3); onE('poster', -2, E, 1.05, 11); onW('clock', 4.5, W, 2.85, 0);
onN('poster', -8.35, N, 1.45, 2); onN('poster', 12.8, N, 1.05, 10); onS('poster', -12.7, S, 1.05, 9); onS('posterWide', -5.4, S, 1.3, 3); onS('posterWide', 5.6, S, 1.3, 2);
// Второй этаж.
put('plant', -13.4, -9.45, 0, UP, { variant: 3 }); put('sofa', -6.6, -9.35, 0, UP, { variant: 2 }); put('arcade', 0, -9.4, 0, UP, { variant: 0 });
put('plant', 13.4, 9.45, 2, UP, { variant: 0 }); put('sofa', 6.6, 9.35, 2, UP, { variant: 3 }); put('vending', 0, 9.4, 2, UP, { variant: 2 });
onN('neonSign', -3, N, 4.8, 4); onE('posterWide', 0, E, 4.5, 4); onE('neonSign', 0, E, 5.8, 5);
for (const [x, z] of [[-9.5, 0.4], [-4.4, -2], [4.4, 2], [9.5, -0.4], [-9.5, 5.6], [9.5, -5.6]]) put('ceilingLamp', x, z, 0, LAMP_H);

// ───────────────────────── Ресепшн: база кожаных ─────────────────────────
put('goldenRobot', -20.2, 0, 1); put('receptionDesk', -16.5, 1.95, 3);
put('laptopOpen', -16.6, 1.3, 1, 1.12, { variant: 3 }); put('chair', -15.3, 1.9, 3, 0, { variant: 3, yaw: 0.3 });
put('sofa', -25.35, 0, 1, 0, { variant: 1 }); put('sofa', -22, 6.3, 2, 0, { variant: 0 }); put('bigPlant', -25.3, 6.2, 0, 0, { variant: 2 });
put('plant', -14.55, 6.3, 0, 0, { variant: 1 }); put('boxStack', -14.75, -5.6, 1, 0, { variant: 0 }); put('beanbag', -21.9, 3.7, 0, 0, { variant: 3 });
onE('neonSign', 1.95, -14.12, 2.3, 0); onE('posterWide', -3.8, -14.12, 1.2, 0); onN('poster', -21.4, -6.88, 1.05, 13);
onS('clock', -19.6, 6.88, 2.4, 2); onW('posterWide', 0, -26, 1.35, 1); onW('poster', -3.75, -24.16, 0.65, 5);

// ───────────────────────── Серверная ─────────────────────────
for (let i = 0; i < 4; i++) put('serverRack', -24.4 + i * 0.78, -18.45, 0, 0, { variant: i });
for (const [i, x] of [-23.4, -22.62, -21.84, -18.6, -17.82, -17.04].entries()) put('serverRack', x, -12.9, 0, 0, { variant: i });
for (const [i, x] of [-24.6, -23.82, -21.2, -20.42].entries()) put('serverRack', x, -9.9, 2, 0, { variant: i + 2 });
put('cableMess', -20.2, -12.9, 0, 0, { variant: 0 }); put('cableMess', -18.9, -16.6, 1, 0, { variant: 1 });
put('boxStack', -15.2, -11.7, 0, 0, { variant: 1 }); put('desk', -18.8, -18.5, 0, 0, { variant: 2 }); put('monitorDual', -18.8, -18.7, 0, DESK, { variant: 6 });
onE('poster', -12.9, -14.12, 1.05, 0); onW('neonSign', -14.6, -26, 2.2, 5); onN('ledTicker', -20, -19, 2.75, 1);

// ───────────────────────── Печатная: бумажный архив цифровой компании ─────────────────────────
put('printer', -13.5, -12.2, 1, 0, { variant: 1 }); put('printer', -13.5, -13, 1, 0, { variant: 2 }); put('shelf', -7.83, -17.8, 3, 0, { variant: 3 }); put('shelf', -7.83, -16.46, 3, 0, { variant: 0 });
put('boxStack', -13.3, -18.4, 1, 0, { variant: 0 }); put('boxStack', -10.6, -16.4, 0, 0, { variant: 3 });
onS('poster', -8.6, -10.12, 1.05, 7);

// ───────────────────────── Переговорка: «это могло быть письмом» ─────────────────────────
put('meetingTable', -1.92, -14.6, 0, 0, { variant: 0 }); put('meetingTable', 1.92, -14.6, 0, 0, { variant: 1 });
for (const [i, x] of [-2.9, -0.3, 2.6].entries()) {
  put('chair', x, -13.45, 2, 0, { variant: i, yaw: [0.2, -0.4, 0.5][i] });
  put('chair', x + 0.4, -15.75, 0, 0, { variant: i + 3, yaw: [-0.3, 0.1, 0.6][i] });
}
put('gamerChair', -4.4, -14.6, 1, 0, { variant: 0 }); put('gamerChair', 4.4, -14.6, 3, 0, { variant: 1 });
put('laptopOpen', -2.9, -14.25, 0, 0.76, { variant: 1 }); put('deskClutter', -0.4, -14.6, 0, 0.76, { variant: 2 });
onW('tv', -15.6, -7.38, 1.2, 2); onE('whiteboard', -13.4, 7.38, 1, 0); onW('poster', -17.9, -7.38, 1.05, 12);

// ───────────────────────── Комната выгорания ─────────────────────────
put('aquarium', 10.9, -15, 2, 0, { variant: 0 }); put('beanbag', 9, -16.8, 0, 0, { variant: 2 }); put('beanbag', 8.35, -13.2, 1, 0, { variant: 1 });
put('sofa', 10.9, -18.4, 0, 0, { variant: 2 }); put('floorLamp', 13.45, -18.5, 0, 0, { variant: 1 }); put('bigPlant', 8.25, -10.75, 0, 0, { variant: 0 });
onE('poster', -15.4, E, 1.05, 4); onW('neonSign', -14.4, 7.62, 2.1, 2);

// ───────────────────────── Туалет: главная переговорка компании ─────────────────────────
for (let i = 0; i < 6; i++) put('toilet', 16.6 + i * 1.35, -18.6, 0, 0, { variant: i });
for (let i = 0; i < 4; i++) onE('urinal', -14.2 + i * 1.4, 26, 0.45, i);
for (const x of [19.2, 21.8]) { put('sink', x, -12.3, 0); onN('mirror', x, -12.56, 1.15); }
put('sink', 20.5, -13.06, 2, 0, { variant: 1 }); onS('mirror', 20.5, -12.8, 1.15);
onW('poster', -10.7, 14.12, 1.05, 8);

// ───────────────────────── Зона отдыха: база нейронок ─────────────────────────
put('pingpong', 20.4, 0, 1);
for (let i = 0; i < 3; i++) put('arcade', 20.6 + i * 0.85, -6.4, 0, 0, { variant: i + 1 });
put('vending', 15.2, 6.4, 2, 0, { variant: 3 }); put('sofa', 25.35, 0, 3, 0, { variant: 3 }); put('sofa', 20.6, 6.3, 2, 0, { variant: 1 });
put('beanbag', 16.8, 3, 1, 0, { variant: 0 }); put('bigPlant', 25.3, 6.2, 0, 0, { variant: 1 }); put('floorLamp', 25.6, -6.4, 0, 0, { variant: 2 }); put('waterCooler', 14.45, 2.9, 1);
onW('tv', 4.7, 14.12, 1.3, 3); onE('posterWide', 0, 26, 1.35, 4); onN('neonSign', 21.5, -6.88, 2.4, 3); onW('poster', -2, 14.12, 1.05, 2);

// ───────────────────────── Кухня ─────────────────────────
for (const z of [10.6, 12.62, 14.64]) put('counter', -25.67, z, 1);
put('fridge', -25.6, 9.1, 1, 0, { variant: 0 }); put('fridge', -25.6, 16.15, 1, 0, { variant: 1 }); put('coffeeMachine', -25.72, 12.6, 1, 0.92);
put('microwave', -25.76, 10.3, 1, 0.92); put('deskClutter', -25.7, 14.6, 1, 0.92, { variant: 3 }); put('waterCooler', -14.45, 15.2, 3);
for (const [i, [x, z]] of ([[-21.8, 12], [-17.4, 15.2], [-18, 11]] as const).entries()) {
  put('kitchenTable', x, z, 0, 0, { variant: i });
  put('barStool', x - 1.02, z + 0.15, 0, 0, { variant: i }); if (i < 1) put('barStool', x + 0.2, z - 1.05, 0, 0, { variant: i + 1 });
}
put('laptopOpen', -17.4, 15.3, 1, 0.76, { variant: 4, yaw: 0.4 }); put('counter', -21.6, 14.9, 0, 0, { variant: 1 }); put('counter', -21.6, 14.24, 2, 0, { variant: 0 }); put('vending', -20.8, 7.65, 0, 0, { variant: 1 });
onN('posterWide', -23.6, 7.12, 1.3, 0); onW('poster', 12.6, -26, 1.6, 6);

// ───────────────────────── Питч-зона ─────────────────────────
onS('tv', 0, 19, 1.35, 4); onS('ledTicker', 0, 19, 2.6, 0); onS('neonSign', -4.8, 19, 2.1, 3); put('floorLamp', 3.2, 18.6, 0, 0.3, { variant: 2 });
for (const [i, [x, z]] of ([[-2.6, 13.2], [-0.4, 13.9], [2.4, 13.1]] as const).entries()) put('beanbag', x, z, 0, 0, { variant: i });
put('boxStack', -5.7, 10.75, 0, 0, { variant: 3 }); put('bigPlant', 5.8, 10.8, 0, 0, { variant: 2 });
// Запад — склад непроданного мерча, восток — уголок отдела продаж.
put('shelf', -9.5, 15.6, 1, 0, { variant: 1 }); put('shelf', -9.93, 15.6, 3, 0, { variant: 2 }); put('boxStack', -9.7, 14.3, 0, 0, { variant: 1 });
put('kitchenTable', 9.8, 14.4, 0, 0, { variant: 3 }); put('laptopOpen', 9.6, 14.6, 0, 0.76, { variant: 5 }); put('aquarium', 9.8, 12.9, 2, 0, { variant: 1 });
put('sofa', 10.2, 18.45, 2, 0, { variant: 0 }); onW('posterWide', 11.3, -6.38, 1.3, 4); onE('poster', 11.2, 6.38, 1.05, 1);

// ───────────────────────── Кабинет босса ─────────────────────────
put('bossDesk', 21.8, 13.6, 3); put('gamerChair', 23.3, 13.6, 3, 0, { variant: 3 }); put('monitorDual', 21.95, 13.2, 1, 0.8, { variant: 7 }); put('rubberDuck', 21.7, 14.6, 3, 0.8, { variant: 3 });
put('chair', 20.2, 13.6, 1, 0, { variant: 2, yaw: 0.2 }); put('sofa', 16.9, 18.45, 2, 0, { variant: 3 }); put('aquarium', 25.65, 8.3, 3, 0, { variant: 2 });
put('bigPlant', 25.35, 18.35); put('bigPlant', 14.75, 7.75, 0, 0, { variant: 2 }); put('shelf', 22, 18.75, 2, 0, { variant: 3 });

export const OFFICE_PROPS: PropPlacement[] = props;
