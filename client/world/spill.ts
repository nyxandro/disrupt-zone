/**
 * Содержимое мебели: что и на каком этапе из неё высыпается. Таблица отдельно от моделей: предметы уровней дописывают
 * себя через registerSpill. Чего здесь нет, из того летит только крошка его вещества (stuff.ts).
 */
import type { AnyProp } from '../../shared/props';
import type { AnyDebris } from '../physics/shapes';

/** Вид обломка (physics/shapes.ts и physics/goods.ts), сколько штук, на каком этапе; colors — если нужны не обычные цвета. */
export interface Spill { kind: AnyDebris; n: number; at: 1 | 2 | 3 | 4; colors?: readonly string[] }
const s = (at: Spill['at'], kind: AnyDebris, n: number, colors?: readonly string[]): Spill => ({ kind, n, at, ...(colors ? { colors } : {}) });

const SPILL: Partial<Record<string, readonly Spill[]>> = {
  // рабочие места
  desk: [s(1, 'pen', 4), s(1, 'paper', 3), s(2, 'paper', 6), s(2, 'pen', 6), s(2, 'folder', 2)],
  bossDesk: [s(1, 'pen', 3), s(1, 'paper', 3), s(2, 'folder', 4), s(2, 'bill', 8), s(3, 'cup', 1, ['#c98a2a'])],
  chair: [s(2, 'foam', 6), s(3, 'foam', 6)], gamerChair: [s(1, 'foam', 4), s(2, 'foam', 8), s(3, 'foam', 6)], partition: [s(1, 'paper', 3), s(1, 'rag', 2), s(2, 'foam', 6)],
  deskClutter: [s(2, 'pen', 3), s(4, 'pen', 4), s(4, 'key', 6)], laptopOpen: [s(2, 'key', 5), s(4, 'key', 9)], monitor: [s(2, 'glass', 5)], monitorDual: [s(1, 'glass', 4), s(2, 'glass', 6)],
  // кухня
  counter: [s(1, 'cup', 2, ['#ff6b35', '#ffd23f']), s(1, 'mugShard', 3), s(2, 'plate', 6), s(2, 'cup', 4, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'dumpling', 5), s(3, 'plate', 3), s(3, 'mugShard', 6)],
  fridge: [s(1, 'cup', 3), s(1, 'egg', 2), s(2, 'cup', 6), s(2, 'dumpling', 14), s(2, 'egg', 5), s(3, 'dumpling', 6), s(3, 'icicle', 4)],
  microwave: [s(2, 'dumpling', 8), s(4, 'dumpling', 4), s(4, 'plate', 1)], coffeeMachine: [s(1, 'mugShard', 4), s(3, 'soil', 10, ['#3b2214', '#5a3a20'])], kitchenTable: [s(1, 'cup', 1), s(2, 'plate', 2)],
  vending: [s(1, 'glass', 8), s(1, 'snack', 4), s(2, 'snack', 10), s(2, 'token', 5), s(3, 'snack', 6), s(3, 'token', 8), s(4, 'token', 6)],
  // отдых
  sofa: [s(1, 'foam', 6), s(1, 'token', 2), s(2, 'foam', 10), s(3, 'foam', 10), s(3, 'snack', 1)], beanbag: [s(1, 'foam', 10, ['#ffffff', '#f4f6ff']), s(2, 'foam', 14, ['#ffffff', '#f4f6ff']), s(3, 'foam', 14, ['#ffffff', '#f4f6ff'])],
  arcade: [s(1, 'token', 3), s(2, 'glass', 6), s(2, 'token', 10), s(3, 'token', 8), s(3, 'board', 3)], aquarium: [s(2, 'fish', 4), s(4, 'fish', 7)], pingpong: [s(1, 'egg', 2, ['#ffffff', '#ffb020'])],
  // переговорки, серверная, туалет
  meetingTable: [s(1, 'paper', 5), s(2, 'pen', 4), s(2, 'cup', 2, ['#f6f4ee'])], whiteboard: [s(1, 'pen', 4)], tv: [s(2, 'glass', 6)],
  serverRack: [s(1, 'board', 3), s(2, 'board', 6), s(2, 'chip', 6), s(3, 'board', 6), s(3, 'bolt', 6)], toilet: [s(2, 'paper', 3, ['#ffffff'])],
  // прочее
  shelf: [s(1, 'book', 5), s(1, 'paper', 2), s(2, 'book', 9), s(3, 'book', 5)], printer: [s(1, 'paper', 8), s(2, 'paper', 12), s(3, 'paper', 6)], boxStack: [s(1, 'paper', 3), s(2, 'cup', 3), s(2, 'board', 2), s(3, 'paper', 4), s(3, 'mugShard', 3)],
  receptionDesk: [s(1, 'paper', 4), s(2, 'folder', 5), s(2, 'pen', 5)], goldenRobot: [s(1, 'token', 4), s(2, 'token', 10), s(3, 'token', 14)], trashBin: [s(2, 'paper', 5), s(4, 'paper', 5)],
  // завод и пески
  palletBoxes: [s(2, 'board', 3), s(4, 'board', 5)], palletLow: [s(2, 'paper', 3), s(4, 'board', 3)], crateMetal: [s(2, 'bolt', 6), s(3, 'board', 3)], dataCrate: [s(1, 'board', 2), s(2, 'board', 5), s(3, 'chip', 6)],
  woodCrate: [s(2, 'rag', 2), s(3, 'cup', 4)], woodCrateBig: [s(2, 'folder', 2), s(3, 'board', 4)], gpuStall: [s(1, 'board', 4), s(2, 'board', 6), s(3, 'token', 6)],
};
/** Содержимое предметов уровня: ключи без приставки, как в registerProps. */
export function registerSpill(level: string, table: Record<string, readonly Spill[]>): void { for (const [k, v] of Object.entries(table)) SPILL[`${level}:${k}`] = v; }
export { s as spill };
/** Что высыпается с предмета, когда он прошёл этапы от from (не включая) до to. */
export const spillOf = (kind: AnyProp, from: number, to: number): Spill[] => (SPILL[kind] ?? []).filter((x) => x.at > from && x.at <= to);
