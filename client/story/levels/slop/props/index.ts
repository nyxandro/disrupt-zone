import type { PropSpec } from '../../../../world/props/spec';
import { registerSpill, spill } from '../../../../world/spill';
import type { SlopProp } from '../../../../../shared/story/levels/slop/props';
import { PLANTS } from './plants';
import { RUINS } from './ruins';
import { THINGS } from './things';
import { TREES } from './trees';

export const SLOP_SPECS: Record<SlopProp, PropSpec> = { ...TREES, ...PLANTS, ...THINGS, ...RUINS } as Record<SlopProp, PropSpec>;

const CROWN = ['#19cfc0', '#ff4fa8', '#9a4bff', '#ffb02e', '#ff6a5a'], GREEN = ['#8fdc3a', '#3fae5a', '#c8ff5a', '#ff8ac8'], ROCK = ['#a796dc', '#c8b8f0', '#54458f'], BREAD = ['#e09a4a', '#ffd890', '#ffe8a0'], CAP = ['#ff3f7a', '#fff0d8', '#ffc4d8', '#8a3ff0'], LAMPS = ['#ff3b47', '#ffd23f', '#4fe07a', '#c36bff'], TILES = ['#aee6ff', '#ffd6ec', '#d8ffc0', '#ffe2a0'], NAILS = ['#ff5fd2', '#5ff2e0', '#ffd23f'];
/** Лес сыплет тем, из чего его сгенерировали: листвой, ногтями, глазами, хлебными крошками и квадратиками капчи. */
registerSpill('slop', {
  tree: [spill(1, 'leaf', 6, CROWN), spill(2, 'leaf', 10, CROWN), spill(3, 'leaf', 10, CROWN), spill(3, 'mugShard', 5, NAILS)], treeBig: [spill(1, 'leaf', 6, CROWN), spill(2, 'leaf', 12, CROWN), spill(3, 'leaf', 12, CROWN), spill(3, 'mugShard', 6, NAILS)], treeSmall: [spill(1, 'leaf', 5, CROWN), spill(2, 'leaf', 8, CROWN), spill(3, 'leaf', 6, CROWN)],
  // Фрукты смотрят на вас, поэтому лопаются глазами и соком.
  fruit: [spill(1, 'egg', 6, ['#fffaf0']), spill(1, 'soil', 10, ['#ff8a2a', '#ff3f6a', '#c8ff5a']), spill(2, 'leaf', 8, CROWN), spill(3, 'egg', 4, ['#fffaf0'])], shrooms: [spill(4, 'foam', 8, CAP)], sprouts: [spill(4, 'mugShard', 5, NAILS), spill(4, 'soil', 6)],
  shroomBig: [spill(1, 'foam', 6, CAP), spill(2, 'foam', 10, CAP), spill(3, 'foam', 14, CAP)], lamp: [spill(1, 'leaf', 3, GREEN), spill(2, 'glass', 5, NAILS), spill(3, 'glass', 6, NAILS)], light: [spill(1, 'glass', 6, LAMPS), spill(2, 'glass', 8, LAMPS), spill(3, 'glass', 6, LAMPS), spill(3, 'leaf', 5, GREEN)],
  loaf: [spill(1, 'foam', 6, BREAD), spill(2, 'foam', 10, BREAD), spill(3, 'foam', 12, BREAD), spill(4, 'fish', 1)], clock: [spill(1, 'bolt', 3), spill(2, 'bolt', 7), spill(2, 'glass', 4), spill(3, 'token', 4)], easel: [spill(1, 'pen', 5, NAILS), spill(2, 'paper', 3), spill(3, 'pen', 4, NAILS)],
  sign: [spill(1, 'leaf', 3, GREEN), spill(3, 'leaf', 4, GREEN)], bench: [spill(2, 'token', 3), spill(3, 'snack', 2)], stump: [spill(1, 'key', 9), spill(2, 'board', 4), spill(2, 'soil', 5), spill(3, 'soil', 8)],
  bus: [spill(1, 'glass', 10), spill(2, 'glass', 10), spill(2, 'paper', 4), spill(2, 'fish', 2, ['#ff9a7a']), spill(3, 'glass', 8), spill(3, 'bolt', 8), spill(3, 'fish', 3, ['#ff9a7a'])], arch: [spill(1, 'leaf', 5, GREEN), spill(2, 'leaf', 6, GREEN), spill(3, 'mugShard', 5, NAILS)],
  rock: [spill(1, 'stone', 5, ROCK), spill(2, 'stone', 8, ROCK), spill(2, 'egg', 2, ['#fffaf0']), spill(3, 'stone', 12, ROCK)], rubble: [spill(1, 'stone', 5, ROCK), spill(2, 'stone', 8, ROCK), spill(3, 'stone', 12, ROCK)], column: [spill(1, 'stone', 5, ROCK), spill(1, 'leaf', 4, GREEN), spill(2, 'stone', 8, ROCK), spill(3, 'stone', 14, ROCK)],
  slabs: [spill(1, 'tilePart', 5, TILES), spill(2, 'tilePart', 10, TILES), spill(2, 'stone', 5, ROCK), spill(3, 'tilePart', 8, TILES), spill(3, 'stone', 8, ROCK)],
});
