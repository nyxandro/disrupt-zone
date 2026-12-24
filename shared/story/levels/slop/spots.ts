/** Места, которые нужны сразу всем: карте, сценарию и картинке. Метры, Y вверх, -Z — север. */
import type { V3 } from '../../../protocol';

/** Высоты островов. */
export const H = { edge: 12, shelf: 16, stoneA: 18, stoneB: 20, cat: 18, houses: 18, bank: 23, rockA: 23, rockB: 26, far: 24, temple: 30, arena: 26 } as const;

/** Пять домиков: место, поворот лицом к поляне. Какой настоящий — решает сценарий, а рисует клиент по событию houses. */
export const HOUSES = [
  { x: -13, z: 31, rot: 2 }, { x: -24, z: 32, rot: 2 }, { x: -34.5, z: 21, rot: 1 }, { x: -25, z: 11.5, rot: 0 }, { x: -13.5, z: 12.5, rot: 0 },
] as const;
/** Полуширина домика и толщина его стены; проём двери. */
export const HOUSE = { half: 2.3, wall: 0.2, high: 3, door: 0.75, doorHigh: 2.3 } as const;
/** Точка перед домиком в f метрах от его середины, в s метрах вправо (если смотреть из дома). */
export function atHouse(i: number, f: number, s = 0): [number, number] {
  const h = HOUSES[i], a = h.rot * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a);
  return [Math.round((h.x + fx * f + fz * s) * 100) / 100, Math.round((h.z + fz * f - fx * s) * 100) / 100];
}
/** Что в домике может быть не так. Порядок — как в событии houses. */
export const ODD = ['smoke', 'hand', 'clock', 'door', 'window', 'plate'] as const;
/** Грядка, куда сажают сид. */
export const BED: V3 = [-21, H.houses, 22];

/** Откуда лезут мобы: [x, y, z]. На этих местах ничего не растёт. */
export const LAIRS = {
  shelf: [[-10.6, H.shelf, 60.6], [-6, H.shelf, 53.6], [2, H.shelf, 54.4], [9, H.shelf, 53.6], [13, H.shelf, 59], [-9, H.shelf + 0.8, 57.6]],
  cat: [[24, H.cat, 28.4], [20.6, H.cat, 26.4], [12, H.cat, 21.4], [15.4, H.cat, 33], [7.4, H.cat, 29.6], [22.4, H.cat, 32]],
  houses: [[-37, H.houses, 25.4], [-30.4, H.houses, 11.4], [-18.6, H.houses, 32.6], [-6.4, H.houses, 18.4], [-6, H.houses, 29.4], [-31, H.houses, 29.4]],
  far: [[-2, H.far, -36.6], [1.6, H.far, -31.6], [20.6, H.far, -34.6], [14, H.far, -40.4], [17.6, H.far, -30.4], [10.4, H.far, -30.4]],
} satisfies Record<string, V3[]>;

/** Плиты капчи: три на три. */
export const PLATES = Array.from({ length: 9 }, (_, i) => ({ id: `cap${i}`, x: 9 + (i % 3 - 1) * 4.4, z: -60.5 + (Math.floor(i / 3) - 1) * 4.4 }));
export const PLATE_HALF = 1.9;
/** Картинки капчи: номера — как в событии captcha. */
export const PICS = ['light', 'bus', 'cat', 'hand5', 'hand6', 'duck', 'cone', 'shrimp', 'robot', 'house'] as const;
export type Pic = (typeof PICS)[number];

/** Арена босса: кольцо вокруг колодца. */
export const ARENA = { x: -4, z: -103, y: H.arena, out: 19, hole: 6.4 } as const;
/** Грибы вокруг колодца подбрасывают на ладонь. */
export const HOPS = [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return { id: `hop${i}`, x: Math.round((ARENA.x + Math.sin(a) * 13.6) * 10) / 10, z: Math.round((ARENA.z + Math.cos(a) * 13.6) * 10) / 10 }; });
/** Высота раскрытой ладони над ареной и её размер. Держит там невидимый помост: попасть на него можно только с грибов. */
export const PALM = { y: 3.4, half: 3.6 } as const;
/** Где рука падает в конце: лежит поперёк бортика, а шестой палец торчит наружу — за него и тянут. */
export const LAST = { x: ARENA.x + 3.5, z: ARENA.z + 8, yaw: Math.PI / 2 } as const;
export const RIP = { x: LAST.x - 5.4, z: LAST.z + 7.2 } as const;
