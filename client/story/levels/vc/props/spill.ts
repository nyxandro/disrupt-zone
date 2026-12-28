/** Что высыпается из предметов казино: монеты, фишки, купюры и немного шампанского. */
import { registerSpill, spill as s } from '../../../../world/spill';

const CHIPS = ['#ff5a78', '#3fe0a0', '#ffffff'], SHARES = ['#f2e6c6'], FELT = ['#1f9a72', '#a02844'];

registerSpill('vc', {
  // парадный зал
  fountain: [s(1, 'token', 12), s(2, 'token', 14), s(2, 'stone', 6, ['#1f9a72', '#0f5a44']), s(3, 'token', 16), s(3, 'stone', 8, ['#1f9a72', '#0f5a44'])], slot: [s(1, 'token', 6), s(2, 'token', 12), s(2, 'bill', 3), s(3, 'token', 14), s(4, 'token', 8), s(4, 'bolt', 4)],
  stool: [s(2, 'foam', 5)], gambler: [s(1, 'token', 3), s(2, 'token', 5), s(2, 'paper', 2, SHARES), s(4, 'token', 4)], cashier: [s(1, 'bill', 6), s(2, 'bill', 10), s(2, 'token', 8), s(3, 'bill', 10), s(3, 'splinter', 4)], atm: [s(1, 'key', 5), s(1, 'bill', 5), s(2, 'bill', 14), s(3, 'bill', 12), s(3, 'board', 3), s(4, 'token', 8)],
  plinth: [s(1, 'token', 3), s(2, 'board', 4), s(2, 'chip', 4), s(3, 'stone', 6, ['#1f9a72'])], scanner: [s(1, 'chip', 5), s(1, 'glass', 4), s(2, 'board', 6), s(3, 'board', 6), s(3, 'bolt', 6)], rope: [s(2, 'rag', 3, ['#d8405e']), s(4, 'bolt', 3)],
  blackjack: [s(1, 'token', 6, CHIPS), s(1, 'paper', 2, ['#ffffff']), s(2, 'token', 14, CHIPS), s(3, 'token', 8, CHIPS), s(3, 'rag', 4, FELT)], wheeltable: [s(1, 'token', 6, CHIPS), s(1, 'egg', 1, ['#ffffff']), s(2, 'token', 14, CHIPS), s(3, 'token', 8, CHIPS), s(3, 'rag', 4, FELT)],
  sofa: [s(1, 'foam', 5), s(1, 'token', 4), s(2, 'foam', 8), s(2, 'bill', 5), s(3, 'foam', 8), s(3, 'token', 6)], palm: [s(1, 'bill', 5), s(2, 'bill', 10), s(3, 'bill', 8), s(3, 'token', 4)], widow: [s(1, 'token', 4), s(1, 'stone', 5, ['#33262e']), s(2, 'stone', 8, ['#33262e', '#fff0d2']), s(2, 'paper', 4, SHARES), s(3, 'stone', 8, ['#0f5a44', '#33262e']), s(3, 'token', 10)],
  champagne: [s(1, 'glass', 6), s(2, 'glass', 8), s(3, 'glass', 8), s(4, 'stone', 5, ['#0f5a44'])], coats: [s(1, 'rag', 3), s(2, 'rag', 6), s(2, 'token', 4), s(3, 'rag', 5), s(3, 'key', 3)], chips: [s(1, 'token', 5, CHIPS), s(2, 'token', 10, CHIPS), s(3, 'token', 12, CHIPS), s(4, 'token', 8, CHIPS)],
  // питч-зал
  bar: [s(1, 'mugShard', 4, ['#cfeee6']), s(2, 'cup', 4), s(2, 'plate', 4), s(2, 'glass', 5), s(3, 'plate', 4), s(3, 'cup', 4), s(4, 'token', 6)], bottles: [s(1, 'glass', 8), s(2, 'glass', 12), s(3, 'glass', 8), s(4, 'glass', 6)],
  seats: [s(1, 'foam', 4), s(1, 'snack', 1), s(2, 'foam', 8), s(2, 'token', 3), s(3, 'foam', 8)], prompter: [s(1, 'chip', 3), s(2, 'glass', 5), s(3, 'paper', 5)], mockup: [s(1, 'flake', 5, ['#d9a066']), s(2, 'flake', 8, ['#d9a066', '#d8405e']), s(3, 'flake', 8, ['#d9a066']), s(3, 'egg', 3, ['#ffb03a']), s(4, 'flake', 6, ['#d9a066'])], flip: [s(1, 'paper', 3), s(1, 'pen', 2), s(2, 'paper', 6), s(3, 'paper', 6)],
  spot: [s(2, 'glass', 6), s(4, 'bolt', 4)], crowd: [s(1, 'token', 5), s(2, 'bill', 6), s(2, 'token', 4), s(3, 'bill', 6), s(4, 'token', 8)], curtain: [s(1, 'rag', 4, ['#d8405e', '#a02844']), s(2, 'rag', 7, ['#d8405e', '#a02844']), s(3, 'rag', 7, ['#d8405e', '#a02844'])],
  // хранилище и яма
  goldstack: [s(1, 'token', 4), s(2, 'token', 8), s(3, 'token', 10)], cashcart: [s(1, 'bill', 8), s(2, 'bill', 12), s(3, 'bill', 12), s(4, 'bill', 8)], counter: [s(1, 'bill', 5), s(1, 'token', 4), s(2, 'bill', 12), s(3, 'bill', 8), s(3, 'token', 8)], cellopen: [s(1, 'token', 6), s(2, 'token', 8), s(2, 'bill', 4), s(3, 'bill', 5)],
  desk: [s(1, 'key', 4), s(1, 'paper', 3, SHARES), s(2, 'paper', 6, SHARES), s(2, 'pen', 4), s(2, 'cup', 2, ['#ffffff']), s(3, 'paper', 5, SHARES), s(3, 'key', 8)], pole: [s(1, 'bolt', 3), s(3, 'bolt', 4)], papers: [s(4, 'paper', 6, SHARES)],
  // на стенах
  chandelier: [s(1, 'glass', 6), s(2, 'glass', 10), s(3, 'glass', 10)], bullhead: [s(1, 'token', 6), s(2, 'token', 10), s(2, 'glass', 5), s(3, 'token', 14), s(3, 'scrap', 5, ['#f3bf50'])], unicorn: [s(1, 'token', 2), s(2, 'cube', 10, ['#d8405e', '#f3bf50', '#3fc48a', '#4fd8ff']), s(3, 'cube', 8, ['#d8405e', '#f3bf50', '#3fc48a', '#4fd8ff'])],
  portrait: [s(1, 'glass', 4), s(2, 'rag', 4, ['#8f4a5a', '#4f7a5a']), s(3, 'bill', 5)], neon: [s(1, 'glass', 6), s(2, 'glass', 8), s(3, 'chip', 5)], sign: [s(2, 'glass', 6), s(4, 'chip', 4)], poster: [s(2, 'paper', 3), s(4, 'paper', 3)], sconce: [s(2, 'glass', 6), s(4, 'scrap', 3, ['#f3bf50'])],
  ticker: [s(1, 'cube', 6, ['#ff3a4a', '#38f0a0']), s(2, 'cube', 10, ['#ff3a4a', '#38f0a0']), s(3, 'cube', 8, ['#ff3a4a', '#38f0a0'])], chart: [s(1, 'cube', 6, ['#ff3a4a', '#38f0a0']), s(2, 'cube', 12, ['#ff3a4a', '#38f0a0']), s(3, 'cube', 10, ['#ff3a4a', '#38f0a0'])], clocks: [s(1, 'glass', 5), s(2, 'bolt', 6, ['#f3bf50']), s(3, 'bolt', 6, ['#f3bf50'])], fan: [s(2, 'scrap', 4, ['#f3bf50']), s(3, 'scrap', 4, ['#f3bf50'])],
});
