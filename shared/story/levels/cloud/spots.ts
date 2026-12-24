/** Места «Счёта за облако», которые нужны сразу всем: карте, сценарию и картинке. Метры, Y вверх, -Z — север. */
import type { V3 } from '../../../protocol';

/** Стены между участками неба: сквозь них не пролететь, пока сценарий не откроет. */
export const PAYWALL_Z = 46.5, STORM_Z = -3, ARC_Z = -36;
/** Дыра в стене тучи: через неё летят, когда зажгутся маяки. */
export const HOLE = { x0: -7, x1: 15, y0: -30, y1: 33 } as const;
/** Проём занавеса из молний: весь остров по ширине. */
export const ARC = { x0: -10.5, x1: 2.5, y1: 27 } as const;

/** Центр выставления счетов: стены, первый и второй этаж, верх стен. */
export const BILL = { x0: -18.5, x1: 18.5, z0: -77.5, z1: -57, f: 24.4, f2: 28.9, top: 33.9, wing: 9.7 } as const;
/** Зал под стеклянным куполом. */
export const DOOR_IN = { x: 2.1, high: 3.5 } as const, DOOR_OUT = { x: 1.8, high: 3.3 } as const;
/** Засовы трёх подписок в выходном коридоре: свой терминал снимает свой засов. */
export const LOCKS = [{ id: 'lockA', z: -75.4, name: 'БАЗОВЫЙ' }, { id: 'lockB', z: -76.1, name: 'ПРЕМИУМ' }, { id: 'lockC', z: -76.8, name: 'УЛЬТРА' }] as const;

/** Арена: середина, радиус облёта по бокам и на севере, высота настила. */
export const ARENA = { x: 0, z: -104, r: 38.5, near: 27, y: 27 } as const;
/** Во сколько раз кит крупнее своей выкройки: тело лепится и считается в её метрах (30 м в длину), а в мире он почти пятьдесят. */
export const BIG = 1.65;
/**
 * Стоянка: сюда гарпуны подтаскивают кита. Он висит вдоль оси X носом на запад, по палубе на его спине ходят.
 * deck — палуба в мире: по ней идут невидимые блоки карты, пока кит не причален, закрытые заслоном «deck».
 */
export const DOCK = { x: 0, y: 28.5 - 9.5 * BIG, z: -131.2, yaw: Math.PI / 2 } as const;
export const DECK = { x0: -8.4 * BIG, x1: 7.6 * BIG, half: 2.6 * BIG, y: 28.5 } as const;
/** Воздух над палубой и вокруг неё: закрыт заслоном, пока кит не причален. */
export const ABOVE = { x0: DECK.x0 - 6.5, x1: DECK.x1 + 6, y0: 27, z0: DOCK.z - 7.4, z1: DOCK.z + 7.4 } as const;
/** Клапаны бака на палубе: доля вдоль палубы, мировые X. */
export const VALVES = [{ id: 'valveA', x: -6.3 * BIG }, { id: 'valveB', x: -0.4 * BIG }, { id: 'valveC', x: 5.6 * BIG }] as const;
/** Паровые вентили палубы: бьют по очереди между клапанами. */
export const VENTS = [-3.4 * BIG, 2.6 * BIG] as const;
/** Гарпуны на северных островах. */
export const HARPOONS = [{ id: 'harpoonL', x: -14, z: -118.6 }, { id: 'harpoonR', x: 14, z: -118.6 }] as const;

/** Маяки: середина башни. */
export const LIGHTS = { amazon: [-31.6, 9, 31.2], azure: [-27.6, 22, 5], google: [35, 17, 12.4] } as const satisfies Record<string, V3>;

/** Громоотводы грозового фронта: вокруг каждого бьёт по расписанию. */
export interface Bolt { id: string; x: number; y: number; z: number; half: number; phase: number; rest: number }
export const BOLTS: readonly Bolt[] = [
  { id: 'bolt0', x: 6.6, y: 15, z: -13.4, half: 1.5, phase: 0, rest: 2.6 },
  { id: 'bolt1', x: 1.2, y: 15, z: -10.4, half: 1.5, phase: 2, rest: 2.6 },
  { id: 'bolt2', x: -12.2, y: 17, z: -18.2, half: 1.3, phase: 1, rest: 2.8 },
  { id: 'bolt3', x: -7.6, y: 20, z: -32.4, half: 1.5, phase: 0.6, rest: 2.4 },
  { id: 'bolt4', x: -0.6, y: 20, z: -31, half: 1.5, phase: 2.6, rest: 2.4 },
  { id: 'bolt5', x: -4, y: 20, z: -40.4, half: 1.6, phase: 1.4, rest: 2.6 },
  { id: 'bolt6', x: 12.4, y: 22, z: -43, half: 1.2, phase: 0.2, rest: 3 },
];
/** Молнии посреди пролётов: столб от тучи до тучи, видно заранее. */
export const PILLARS: readonly Bolt[] = [
  { id: 'pillar0', x: -4.2, y: 8, z: -15.6, half: 0.75, phase: 0.8, rest: 2.6 },
  { id: 'pillar1', x: -7.6, y: 10, z: -25.4, half: 0.75, phase: 2.2, rest: 2.6 },
  { id: 'pillar2', x: 5.4, y: 13, z: -40.4, half: 0.75, phase: 1.5, rest: 2.8 },
];
/** Высота столба молнии в пролёте, м. */
export const PILLAR_TALL = 22;
