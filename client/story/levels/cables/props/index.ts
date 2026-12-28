/** Предметы шахты: как выглядят. Габариты и места — shared/story/levels/cables/props.ts. */
import type { PropSpec } from '../../../../world/props/spec';
import { registerSpill, spill } from '../../../../world/spill';
import { COLD } from './cold';
import { OLD } from './old';
import { WIRES } from './wires';

export const CABLES_SPECS: Record<string, PropSpec> = { ...OLD, ...WIRES, ...COLD };

const FILM = ['#8a5a2c', '#6a4420'], TOYS = ['#ff4f6a', '#ffc65a', '#22e2f5'], WIRE = ['#1fb6d0', '#e0408a', '#63c43a', '#f08a2a'], MILK = ['#ffffff', '#cfefff'];
/** Что хранит шахта: плёнки 1987 года, зарплату в шкафу под замком, пельмени в азоте и переходники, которые «вдруг пригодятся». */
registerSpill('cables', {
  monitors: [spill(1, 'key', 7), spill(2, 'glass', 8), spill(2, 'key', 6), spill(3, 'board', 5), spill(3, 'glass', 5)], cart: [spill(1, 'key', 6), spill(2, 'glass', 6), spill(2, 'key', 8), spill(3, 'board', 6)], ups: [spill(1, 'bolt', 4), spill(2, 'chip', 6), spill(2, 'board', 4), spill(3, 'soil', 6, ['#8dff4a', '#c8ff5a'])],
  tape: [spill(1, 'scrap', 5, FILM), spill(1, 'flake', 4, ['#fff0c8']), spill(2, 'scrap', 9, FILM), spill(2, 'flake', 10, ['#fff0c8', '#e6d5a8']), spill(3, 'board', 6), spill(3, 'folder', 3)], account: [spill(1, 'bolt', 4), spill(2, 'bill', 14), spill(2, 'folder', 6), spill(3, 'bill', 12), spill(3, 'token', 10), spill(4, 'bill', 6)],
  phones: [spill(1, 'paper', 3), spill(1, 'bolt', 3), spill(2, 'board', 5), spill(2, 'cup', 2), spill(3, 'board', 5), spill(3, 'pen', 5)], totem: [spill(1, 'chip', 4), spill(2, 'chip', 6), spill(2, 'token', 4), spill(3, 'dumpling', 4), spill(3, 'cup', 1)], pilots: [spill(1, 'bolt', 3), spill(2, 'rag', 2, WIRE), spill(4, 'chip', 5)],
  admin: [spill(1, 'key', 8), spill(2, 'mugShard', 5), spill(2, 'cup', 2), spill(3, 'rag', 5, ['#e0283c', '#2f9a5c', '#eef3ff'])], elka: [spill(1, 'egg', 5, TOYS), spill(2, 'egg', 6, TOYS), spill(2, 'leaf', 6, ['#2f9a4a', '#27a89a']), spill(3, 'leaf', 6, ['#2f9a4a', '#27a89a']), spill(3, 'mugShard', 6, TOYS)],
  spool: [spill(2, 'rag', 3, WIRE), spill(3, 'bolt', 6)], boxes: [spill(1, 'bolt', 3), spill(2, 'board', 5), spill(2, 'key', 5), spill(4, 'board', 4), spill(4, 'key', 6)], patch: [spill(1, 'chip', 4, WIRE), spill(2, 'chip', 6, WIRE), spill(3, 'bolt', 5)],
  crac: [spill(1, 'icicle', 6), spill(2, 'icicle', 8), spill(3, 'icicle', 8), spill(3, 'foam', 6, MILK)], cryo: [spill(1, 'icicle', 4), spill(2, 'dumpling', 14), spill(2, 'icicle', 5), spill(3, 'dumpling', 6), spill(3, 'foam', 8, MILK)], iceberg: [spill(1, 'icicle', 5), spill(2, 'icicle', 14), spill(3, 'icicle', 6), spill(3, 'foam', 5, MILK)],
  penguin: [spill(4, 'fish', 2)], stump: [spill(1, 'chip', 4, WIRE), spill(2, 'chip', 6, WIRE), spill(3, 'scrap', 5, ['#ff9a4a'])],
});
