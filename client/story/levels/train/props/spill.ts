/** Что высыпается из предметов «Релиз-трейна». */
import { registerSpill, spill as s } from '../../../../world/spill';

const DOSHIK = ['#d01530', '#ff8a3a', '#ffc928'], SNOW = ['#ffffff', '#e6efff', '#cfe0ff'], STICKERS = ['#ffe45c', '#ff9ccb', '#9be4ff', '#b5f59a'], FEATURES = ['#ff8a3a', '#35d6ff', '#7cff9b', '#2b2f56'];

registerSpill('train', {
  // груз: в ящиках то, что на них написано, в чемоданах — жизнь уволенных
  logPile: [s(1, 'foam', 5, SNOW), s(1, 'splinter', 3), s(2, 'splinter', 6), s(3, 'splinter', 6)],
  cargo: [s(1, 'foam', 3, SNOW), s(2, 'bricklet', 5), s(2, 'board', 4), s(2, 'bolt', 4), s(3, 'bricklet', 6), s(3, 'key', 8), s(4, 'paper', 4)],
  luggage: [s(1, 'cup', 1), s(1, 'soil', 4), s(1, 'pen', 2), s(2, 'rag', 7), s(2, 'folder', 2), s(2, 'key', 5), s(3, 'rag', 6), s(3, 'book', 2), s(3, 'dumpling', 4)],
  rackBlock: [s(1, 'bolt', 4), s(2, 'board', 8), s(2, 'chip', 6), s(3, 'board', 6), s(3, 'key', 6), s(4, 'token', 6)],
  coalBin: [s(1, 'cube', 6, FEATURES), s(2, 'cube', 10, FEATURES), s(3, 'cube', 12, FEATURES)],
  // ресторан: внутри мебели, конечно, дошик
  booth: [s(1, 'cup', 2, DOSHIK), s(1, 'dumpling', 3), s(2, 'foam', 8), s(2, 'token', 2), s(3, 'foam', 8), s(3, 'plate', 2), s(3, 'snack', 2, DOSHIK)],
  bar: [s(1, 'cup', 4, DOSHIK), s(1, 'mugShard', 3), s(2, 'cup', 6, DOSHIK), s(2, 'plate', 5), s(2, 'snack', 5), s(3, 'dumpling', 10), s(3, 'mugShard', 6), s(4, 'cup', 6, DOSHIK)],
  samovar: [s(2, 'chip', 4), s(4, 'board', 5), s(4, 'bolt', 5)], menuBoard: [s(1, 'glass', 4), s(3, 'paper', 3)], cabinLamp: [s(2, 'glass', 6), s(4, 'glass', 4)],
  // вагон QA: клавиши, стикеры и непойманные баги
  qaDesk: [s(1, 'key', 4), s(1, 'paper', 2, STICKERS), s(2, 'key', 8), s(2, 'glass', 4), s(3, 'paper', 4), s(3, 'cup', 2)],
  bugTank: [s(1, 'bolt', 3), s(2, 'glass', 10), s(3, 'glass', 6), s(4, 'chip', 6, ['#ff2f55', '#262b52'])], ceilDesk: [s(1, 'soil', 6, ['#5a3018']), s(2, 'key', 8), s(2, 'glass', 4), s(3, 'paper', 4), s(4, 'splinter', 4)],
  popup: [s(4, 'cube', 16, ['#d6d2e4', '#2746c8', '#ff3b47', '#ffc928'])], kanban: [s(1, 'paper', 3, STICKERS), s(1, 'pen', 2), s(2, 'paper', 5, STICKERS), s(3, 'paper', 4, STICKERS)],
  // правление: премии нашлись
  vipSofa: [s(1, 'foam', 5), s(1, 'token', 3), s(2, 'foam', 8), s(2, 'bill', 6), s(3, 'foam', 8), s(3, 'token', 6), s(4, 'bill', 5)],
  champagne: [s(1, 'glass', 6), s(2, 'glass', 8), s(3, 'glass', 8), s(4, 'splinter', 4)], goldBoss: [s(1, 'token', 6), s(2, 'token', 10), s(3, 'token', 12), s(3, 'bill', 6)], vipTable: [s(1, 'bill', 6), s(2, 'bill', 10), s(2, 'token', 3), s(3, 'bill', 6)],
  // снаружи: снег, лёд и чьё-то гнездо в вентиляции
  roofVent: [s(1, 'foam', 4, SNOW), s(2, 'feather', 5), s(3, 'feather', 6), s(3, 'egg', 2)], roofFan: [s(1, 'foam', 4, SNOW), s(2, 'bolt', 6), s(3, 'scrap', 4)],
  snowdrift: [s(2, 'foam', 14, SNOW), s(4, 'foam', 16, SNOW)], icicles: [s(2, 'icicle', 8), s(4, 'icicle', 10)], tree: [s(1, 'foam', 4, SNOW), s(1, 'glass', 3), s(2, 'glass', 5), s(2, 'foam', 5, SNOW), s(3, 'foam', 5, SNOW)],
  arrow: [s(1, 'foam', 3, SNOW), s(2, 'glass', 5), s(2, 'board', 2)], lantern: [s(2, 'glass', 6), s(4, 'scrap', 3)], doshikSign: [s(1, 'glass', 6), s(2, 'glass', 6), s(2, 'cup', 4, DOSHIK), s(3, 'cup', 5, DOSHIK), s(3, 'dumpling', 6)],
  poster: [s(4, 'paper', 4)], note: [s(4, 'paper', 3, STICKERS)], garland: [s(2, 'glass', 5), s(4, 'glass', 5)],
});
