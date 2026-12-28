/** Что высыпается из предметов облака: сдача, квитанции, чужие носки и само облако. */
import { registerSpill, spill as s } from '../../../../world/spill';

const CLOUD = ['#ffffff', '#fff0ec', '#e9e0ff'], PINK = ['#ffffff', '#ffd2c4', '#f7c4cf'], SOCKS = ['#8fd8ff', '#ffd27a', '#ff7d6a', '#8fe0b8', '#b79ae0', '#fffaf2'], COCONUT = ['#8a5a3c', '#6e452c'], PIXEL = ['#ff7d6a', '#ffd27a', '#33407e', '#7ff0ff'];
registerSpill('cloud', {
  // причал и зал вылета
  desk: [s(1, 'paper', 4), s(1, 'pen', 2), s(2, 'paper', 6), s(2, 'folder', 2, ['#33407e', '#1d6f9a']), s(3, 'token', 6), s(3, 'paper', 4)],
  arch: [s(1, 'key', 2), s(2, 'cup', 2), s(2, 'snack', 3), s(2, 'pen', 2), s(3, 'token', 4), s(3, 'rag', 2)], // всё, что отобрали на досмотре
  luggage: [s(1, 'rag', 7, SOCKS), s(2, 'rag', 5, SOCKS), s(2, 'book', 2), s(2, 'hat', 1), s(3, 'rag', 4, SOCKS), s(3, 'fish', 2), s(3, 'snack', 2)],
  kiosk: [s(1, 'paper', 3), s(2, 'token', 8), s(2, 'paper', 4), s(3, 'token', 8)], bench: [s(1, 'foam', 5, CLOUD), s(2, 'foam', 10, CLOUD), s(3, 'foam', 10, CLOUD)],
  jetrack: [s(1, 'foam', 6, CLOUD), s(1, 'bolt', 3), s(2, 'foam', 10, CLOUD), s(2, 'bolt', 4), s(3, 'foam', 6, CLOUD)], fountain: [s(1, 'token', 10), s(2, 'token', 14), s(3, 'token', 12)],
  billboard: [s(1, 'cube', 6, PIXEL), s(2, 'cube', 12, PIXEL), s(3, 'cube', 6, PIXEL), s(3, 'board', 3)], cabin: [s(2, 'snack', 3), s(2, 'cup', 2), s(3, 'hat', 1), s(3, 'rag', 4, SOCKS)],
  // острова
  cloudtree: [s(1, 'foam', 5, PINK), s(2, 'foam', 10, PINK), s(3, 'foam', 14, PINK), s(4, 'foam', 6, PINK)], palm: [s(1, 'egg', 2, COCONUT), s(2, 'egg', 3, COCONUT)],
  crate: [s(1, 'foam', 4, CLOUD), s(2, 'foam', 4, CLOUD), s(3, 'paper', 4), s(3, 'foam', 6, CLOUD), s(4, 'foam', 8, CLOUD), s(4, 'egg', 1)], // три коробки ради одного яйца
  cans: [s(1, 'foam', 5, CLOUD), s(2, 'foam', 8, CLOUD), s(3, 'foam', 10, CLOUD), s(4, 'foam', 8, CLOUD)], server: [s(1, 'chip', 3), s(2, 'board', 4), s(2, 'chip', 4), s(3, 'board', 4), s(3, 'foam', 6, CLOUD)],
  parcels: [s(1, 'foam', 5, CLOUD), s(2, 'book', 2), s(2, 'cup', 2), s(2, 'rag', 2, SOCKS), s(2, 'foam', 5, CLOUD), s(3, 'snack', 3), s(3, 'pen', 3), s(3, 'fish', 1), s(3, 'foam', 5, CLOUD)],
  statue: [s(1, 'feather', 5, ['#ffffff']), s(2, 'feather', 12, ['#ffffff']), s(3, 'feather', 6, ['#ffffff']), s(3, 'token', 3)], ruin: [s(2, 'token', 2), s(3, 'token', 3)], wreck: [s(1, 'chip', 3), s(2, 'board', 5), s(3, 'board', 4), s(3, 'foam', 6, CLOUD)],
  // биллинг: где деньги, там и бумага
  meter: [s(1, 'bill', 5), s(2, 'bill', 8), s(2, 'token', 6), s(3, 'bill', 8), s(3, 'token', 8)], counter: [s(1, 'paper', 5), s(1, 'pen', 2), s(2, 'folder', 3), s(2, 'bill', 5), s(3, 'token', 6), s(3, 'paper', 5)],
  sorter: [s(1, 'paper', 9), s(2, 'paper', 12), s(3, 'paper', 9), s(3, 'bill', 4)], sofa: [s(1, 'foam', 5, CLOUD), s(1, 'token', 2), s(2, 'foam', 10, CLOUD), s(3, 'foam', 8, CLOUD), s(3, 'hat', 1)],
  pipe: [s(1, 'paper', 4), s(2, 'paper', 8), s(3, 'paper', 6)], chandelier: [s(1, 'glass', 6), s(2, 'foam', 8, CLOUD), s(3, 'foam', 8, CLOUD)],
  receipts: [s(4, 'paper', 7)], ticker: [s(1, 'cube', 4, PIXEL), s(2, 'cube', 6, PIXEL)], screen: [s(2, 'cube', 6, PIXEL)], lamp: [s(2, 'glass', 5)],
});
