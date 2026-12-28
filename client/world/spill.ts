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
  chair: [s(2, 'foam', 6), s(3, 'foam', 6)], gamerChair: [s(1, 'foam', 4), s(2, 'foam', 8), s(3, 'foam', 6)], partition: [s(1, 'pen', 2), s(1, 'rag', 2), s(2, 'foam', 6), s(3, 'rag', 4), s(3, 'foam', 5)],
  deskClutter: [s(2, 'pen', 3), s(2, 'key', 3), s(4, 'pen', 3), s(4, 'key', 8)], paperStack: [s(4, 'paper', 9)], laptopOpen: [s(2, 'key', 5), s(4, 'key', 9)], monitor: [s(2, 'glass', 5)], monitorDual: [s(1, 'glass', 4), s(2, 'glass', 6)],
  // кухня
  counter: [s(1, 'cup', 2, ['#ff6b35', '#ffd23f']), s(1, 'mugShard', 3), s(2, 'plate', 6), s(2, 'cup', 4, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'dumpling', 5), s(3, 'plate', 3), s(3, 'mugShard', 6)],
  fridge: [s(1, 'cup', 3), s(1, 'egg', 2), s(2, 'cup', 6), s(2, 'dumpling', 14), s(2, 'egg', 5), s(3, 'dumpling', 6), s(3, 'icicle', 4)],
  microwave: [s(2, 'dumpling', 8), s(4, 'dumpling', 4), s(4, 'plate', 1)], coffeeMachine: [s(1, 'mugShard', 4), s(2, 'soil', 6, ['#3b2214', '#5a3a20']), s(3, 'soil', 10, ['#3b2214', '#5a3a20'])], kitchenTable: [s(1, 'cup', 1), s(2, 'plate', 2), s(3, 'dumpling', 5)],
  waterCooler: [s(1, 'cup', 3, ['#ffffff', '#eaf4ff']), s(2, 'cup', 3, ['#ffffff', '#eaf4ff'])], barStool: [s(2, 'foam', 3), s(4, 'foam', 4)],
  vending: [s(1, 'glass', 8), s(1, 'snack', 4), s(2, 'snack', 10), s(2, 'token', 5), s(3, 'snack', 6), s(3, 'token', 8), s(4, 'token', 6)],
  // отдых
  sofa: [s(1, 'foam', 6), s(1, 'token', 2), s(2, 'foam', 10), s(3, 'foam', 10), s(3, 'snack', 1)], beanbag: [s(1, 'foam', 10, ['#ffffff', '#f4f6ff']), s(2, 'foam', 14, ['#ffffff', '#f4f6ff']), s(3, 'foam', 14, ['#ffffff', '#f4f6ff']), s(3, 'snack', 1), s(4, 'token', 3)],
  arcade: [s(1, 'token', 3), s(2, 'glass', 6), s(2, 'token', 10), s(3, 'token', 8), s(3, 'board', 3)], aquarium: [s(2, 'fish', 4), s(4, 'fish', 7)], pingpong: [s(1, 'egg', 2, ['#ffffff', '#ffb020'])],
  // переговорки, серверная, туалет
  meetingTable: [s(1, 'paper', 5), s(2, 'pen', 4), s(2, 'cup', 2, ['#f6f4ee']), s(3, 'folder', 3)], whiteboard: [s(1, 'pen', 4), s(3, 'paper', 3)], tv: [s(2, 'glass', 6), s(4, 'board', 3)],
  // В стойке кто-то грел пельмени, в писсуар кидали монетки на удачный релиз.
  serverRack: [s(1, 'board', 3), s(2, 'board', 6), s(2, 'chip', 6), s(3, 'board', 5), s(3, 'dumpling', 6), s(3, 'bolt', 4)], toilet: [s(2, 'paper', 3, ['#ffffff'])], urinal: [s(2, 'token', 3), s(4, 'token', 4)], sink: [s(2, 'bolt', 4), s(3, 'pen', 2, ['#22d3ee', '#ff4fa3'])],
  // прочее
  shelf: [s(1, 'book', 5), s(1, 'paper', 2), s(2, 'book', 9), s(3, 'book', 5)], printer: [s(1, 'paper', 8), s(2, 'paper', 12), s(3, 'paper', 6)], boxStack: [s(1, 'paper', 3), s(2, 'cup', 3), s(2, 'board', 2), s(3, 'paper', 4), s(3, 'mugShard', 3)],
  // В горшках заначки.
  plant: [s(3, 'bill', 3)], bigPlant: [s(3, 'bill', 5)], clock: [s(2, 'bolt', 2), s(4, 'bolt', 4)], extinguisher: [s(2, 'foam', 6, ['#ffffff', '#eaf4ff']), s(4, 'foam', 14, ['#ffffff', '#eaf4ff'])], ledTicker: [s(2, 'chip', 5), s(4, 'chip', 6)],
  receptionDesk: [s(1, 'paper', 4), s(2, 'folder', 5), s(2, 'pen', 5), s(3, 'snack', 3), s(3, 'cup', 2)], goldenRobot: [s(1, 'token', 4), s(2, 'token', 10), s(3, 'token', 14)], trashBin: [s(2, 'paper', 5), s(4, 'paper', 5)],
  // завод: в коробках головы, руки и дошик, в станках платы, в капсулах сны
  palletBoxes: [s(1, 'paper', 3), s(2, 'cup', 4, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'board', 3), s(3, 'cup', 4, ['#ff6b35', '#ffd23f']), s(3, 'chip', 5, ['#23803f', '#1f49b8']), s(4, 'token', 5)], palletLow: [s(1, 'paper', 2), s(2, 'cup', 4, ['#6b3f22', '#ffd23f']), s(3, 'foam', 6), s(4, 'token', 4)],
  crateMetal: [s(1, 'bolt', 4), s(2, 'board', 3), s(3, 'token', 5), s(3, 'bolt', 6)], cableReel: [s(1, 'splinter', 4), s(2, 'rag', 5, ['#ff7d2e', '#17bfcf']), s(3, 'rag', 7, ['#ff7d2e', '#17bfcf', '#1c2147'])],
  rackTall: [s(1, 'paper', 3), s(2, 'cup', 5, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'board', 3), s(3, 'token', 6), s(3, 'cup', 4, ['#ff6b35', '#ffd23f'])], containerBlue: [s(1, 'flake', 6, ['#2f6fe0', '#d9551c']), s(2, 'cup', 5, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'folder', 3), s(3, 'snack', 6), s(3, 'board', 4)],
  barrelGroup: [s(2, 'soil', 8, ['#1fb7a8', '#0f7f96']), s(3, 'soil', 10, ['#ef4596', '#8a63f0'])], forklift: [s(1, 'bolt', 4), s(2, 'bolt', 6), s(3, 'cup', 2, ['#fff3df']), s(3, 'soil', 8, ['#1b1a2b', '#33343f'])],
  conveyor: [s(1, 'bolt', 4), s(2, 'key', 5), s(3, 'rag', 6, ['#39427c', '#2a3163'])], conveyorEnd: [s(1, 'foam', 5, ['#bfefff', '#ffffff']), s(2, 'foam', 8, ['#bfefff', '#ffffff']), s(3, 'chip', 6)], press: [s(1, 'bolt', 4), s(2, 'chip', 6, ['#f1f4ff', '#1c2147']), s(3, 'key', 8)],
  cncMachine: [s(1, 'chip', 5, ['#dbe4ff']), s(2, 'board', 4), s(3, 'bolt', 8)], scanGate: [s(2, 'board', 4), s(3, 'board', 4)], roboArm: [s(1, 'bolt', 3), s(3, 'board', 4)], agentWorker: [s(1, 'token', 2), s(2, 'board', 3), s(3, 'paper', 4), s(4, 'token', 5)],
  chargePod: [s(1, 'chip', 4), s(2, 'foam', 6, ['#8fe9ff', '#ffffff']), s(3, 'board', 5)], deliveryBot: [s(1, 'snack', 1), s(2, 'cup', 3, ['#ff6b35', '#ffd23f']), s(3, 'dumpling', 8), s(4, 'snack', 3)], drone: [s(2, 'paper', 3), s(4, 'dumpling', 8)], bossHologram: [s(1, 'chip', 5, ['#22e2f5']), s(2, 'bill', 5), s(4, 'bill', 8)],
  controlDesk: [s(1, 'key', 7, ['#6dff8a', '#ffc928', '#ff3b47']), s(2, 'mugShard', 3), s(2, 'board', 4), s(3, 'paper', 6)], powerCabinet: [s(1, 'chip', 4), s(2, 'board', 5), s(2, 'key', 6, ['#1c2147', '#ff3b47']), s(3, 'board', 4)], turnstile: [s(1, 'key', 4, ['#22e2f5', '#ff3b47']), s(2, 'folder', 2), s(3, 'token', 6)],
  ventUnit: [s(1, 'feather', 5), s(2, 'foam', 6, ['#8f8a99', '#b3adbd']), s(3, 'paper', 4)], generator: [s(1, 'bolt', 3), s(2, 'soil', 7, ['#1b1a2b', '#33343f']), s(3, 'soil', 8, ['#1b1a2b', '#33343f']), s(3, 'cup', 1, ['#c98a2a'])], tank: [s(1, 'bolt', 4), s(2, 'dumpling', 9, ['#6dffb0', '#b8ffd8']), s(3, 'dumpling', 10, ['#6dffb0', '#ffd79a', '#c4e6ff'])],
  pipeRun: [s(1, 'bolt', 4), s(3, 'scrap', 5)], pipesWall: [s(1, 'bolt', 4), s(3, 'scrap', 5)], bigFan: [s(1, 'feather', 4), s(2, 'foam', 6, ['#8f8a99', '#b3adbd']), s(2, 'feather', 5)], kpiBoard: [s(2, 'chip', 6, ['#ff3b47', '#ffc928']), s(4, 'board', 5)], timeClock: [s(2, 'paper', 5), s(4, 'paper', 6)],

  // пески: в ящиках видеокарты, запас джуна и чьи-то дела, в мешках настоящий песок
  woodCrate: [s(1, 'splinter', 5), s(2, 'board', 3), s(2, 'cup', 4, ['#ff6b35', '#ffd23f']), s(3, 'token', 6)], woodCrateBig: [s(1, 'splinter', 6), s(2, 'cup', 7, ['#ff6b35', '#ffd23f', '#ff3b47']), s(2, 'folder', 2), s(3, 'board', 5), s(3, 'book', 2)], dataCrate: [s(1, 'board', 3), s(2, 'board', 5), s(2, 'soil', 8, ['#e2bc7a', '#c9a063']), s(3, 'chip', 6)],
  barrelRust: [s(2, 'soil', 9, ['#1b1a2b', '#3a2a1c']), s(4, 'soil', 9, ['#1b1a2b', '#3a2a1c'])], sandbags: [s(1, 'soil', 9, ['#e2bc7a', '#cda55f']), s(2, 'soil', 12, ['#e2bc7a', '#cda55f']), s(3, 'soil', 14, ['#e2bc7a', '#cda55f'])], scaffold: [s(1, 'bolt', 4), s(2, 'splinter', 6), s(3, 'splinter', 8)],
  oldCar: [s(1, 'glass', 8), s(1, 'bolt', 3), s(2, 'glass', 8), s(2, 'snack', 2), s(3, 'soil', 7, ['#1b1a2b', '#33343f']), s(3, 'cup', 2), s(4, 'token', 4)], cyberPickup: [s(1, 'glass', 9), s(2, 'glass', 9), s(2, 'bill', 5), s(3, 'board', 6), s(4, 'bill', 8)], dieselGen: [s(1, 'bolt', 4), s(2, 'soil', 8, ['#1b1a2b', '#33343f']), s(3, 'token', 6)],
  solarPanel: [s(2, 'egg', 3), s(4, 'glass', 6)], satDish: [s(2, 'chip', 5), s(4, 'egg', 2)], acUnit: [s(2, 'icicle', 5), s(2, 'feather', 5), s(4, 'icicle', 5)], gpuStall: [s(1, 'board', 3), s(1, 'paper', 2), s(2, 'board', 6), s(2, 'bill', 5), s(3, 'token', 9)],
  clayPots: [s(2, 'token', 4), s(4, 'token', 8)], clayPot: [s(4, 'token', 5)], rugStack: [s(1, 'rag', 3, ['#a62b2b', '#1f3a6b', '#f3d08a']), s(2, 'rag', 6, ['#a62b2b', '#1f3a6b', '#f3d08a']), s(3, 'rag', 7, ['#1f4f7a', '#2f6b4a', '#ffe0a0'])], stoneWell: [s(1, 'stone', 5), s(2, 'token', 5), s(3, 'egg', 3)],
  camel: [s(1, 'rag', 3, ['#d9a562', '#c98f4e']), s(2, 'board', 5), s(2, 'rag', 6, ['#d9a562', '#b3302c']), s(3, 'token', 9)], palm: [s(1, 'leaf', 5), s(3, 'feather', 3)], chicken: [s(4, 'egg', 3)], dryBush: [s(4, 'splinter', 6), s(4, 'leaf', 6, ['#b08a4a', '#cda862', '#9aa05a'])], bombDeploy: [s(2, 'token', 6), s(4, 'token', 9)],
  oldDoor: [s(1, 'splinter', 4), s(2, 'bolt', 4), s(3, 'splinter', 8)], shutters: [s(2, 'splinter', 6), s(4, 'splinter', 8)], siteArrow: [s(2, 'splinter', 6), s(4, 'splinter', 6)], laundryLine: [s(2, 'pen', 5, ['#e0a45a', '#4aa8c0']), s(4, 'rag', 5)],
};
/** Содержимое предметов уровня: ключи без приставки, как в registerProps. */
export function registerSpill(level: string, table: Record<string, readonly Spill[]>): void { for (const [k, v] of Object.entries(table)) SPILL[`${level}:${k}`] = v; }
export { s as spill };
/** Что высыпается с предмета, когда он прошёл этапы от from (не включая) до to. */
export const spillOf = (kind: AnyProp, from: number, to: number): Spill[] => (SPILL[kind] ?? []).filter((x) => x.at > from && x.at <= to);
