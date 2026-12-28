/** Что высыпается из предметов ядра: битые пиксели, клавиши и всё, что директор выбросил в корзину. */
import { registerSpill, spill as s } from '../../../../world/spill';

const PIXEL = ['#ffffff', '#15161e', '#ff2138'], GREY = ['#ced2dd', '#a4a9b8'], SAND = ['#ff2138', '#c8172c', '#ff5a4a'], SNOW = ['#ffffff', '#e4f0ff'], LEAVES = ['#a9e23a', '#19cfc0', '#ffc928'], COFFEE = ['#2a130c', '#4a2616'], YELLOW = ['#ffe45c', '#ffd23f'], CLAY = ['#191b24', '#2b2e3b', '#a50f24'];
registerSpill('core', {
  // мебель операционной системы
  bios: [s(1, 'cube', 6, PIXEL), s(2, 'cube', 12, PIXEL), s(2, 'board', 3), s(3, 'cube', 12, PIXEL)], cursorStat: [s(1, 'cube', 3, PIXEL), s(2, 'cube', 6, PIXEL), s(3, 'cube', 8, PIXEL)],
  folder: [s(1, 'paper', 4), s(2, 'paper', 8), s(2, 'folder', 2, GREY), s(3, 'paper', 6)], diskette: [s(1, 'cube', 3, PIXEL), s(2, 'cube', 6, PIXEL), s(3, 'cube', 8, PIXEL), s(3, 'paper', 3)],
  bin: [s(1, 'paper', 5), s(2, 'paper', 6), s(2, 'folder', 2, GREY), s(2, 'mugShard', 2), s(3, 'snack', 2), s(3, 'fish', 1), s(3, 'paper', 4)], hourglass: [s(1, 'soil', 16, SAND), s(2, 'soil', 18, SAND), s(3, 'soil', 8, SAND)],
  errors: [s(1, 'cube', 4, PIXEL), s(1, 'key', 2), s(2, 'cube', 6, PIXEL), s(2, 'key', 4), s(3, 'cube', 6, PIXEL)], capcube: [s(1, 'key', 5), s(2, 'key', 9), s(3, 'key', 10), s(3, 'cube', 4, PIXEL)], spy: [s(1, 'chip', 2), s(2, 'board', 2), s(3, 'cube', 4, PIXEL)],
  poster: [s(4, 'paper', 3)], neon: [s(2, 'cube', 6, PIXEL)],
  // воспоминания
  hrdesk: [s(1, 'paper', 5), s(1, 'pen', 2), s(2, 'folder', 4), s(2, 'paper', 4), s(3, 'cup', 2), s(3, 'folder', 3)], chairs: [s(1, 'cube', 5, GREY), s(2, 'foam', 6, ['#8fe8cf', '#ffffff']), s(3, 'foam', 6, ['#8fe8cf', '#ffffff'])],
  rack: [s(1, 'chip', 3), s(1, 'board', 2), s(2, 'board', 5), s(2, 'cube', 4, GREY), s(3, 'board', 5), s(3, 'chip', 4)], handtree: [s(1, 'cube', 6, LEAVES), s(2, 'cube', 8, LEAVES), s(3, 'cube', 5, LEAVES), s(3, 'foam', 6, ['#ffc08a', '#ff7a5b'])],
  catloaf: [s(1, 'foam', 4), s(2, 'foam', 6), s(3, 'fish', 2)], vent: [s(1, 'foam', 5, SNOW), s(2, 'foam', 6, SNOW), s(3, 'icicle', 4)],
  snow: [s(2, 'foam', 8, SNOW), s(4, 'foam', 14, SNOW)], cloudlet: [s(1, 'foam', 6, SNOW), s(2, 'foam', 10, SNOW), s(3, 'foam', 10, SNOW), s(4, 'foam', 10, SNOW)], stele: [s(2, 'token', 2), s(3, 'token', 3)],
  // файрвол и планёрка
  bricks: [s(1, 'bricklet', 4, CLAY), s(2, 'bricklet', 6, CLAY), s(3, 'bricklet', 8, CLAY)], rules: [s(1, 'cube', 4, PIXEL), s(2, 'cube', 8, PIXEL)], pillar: [s(1, 'chip', 3), s(2, 'board', 3), s(3, 'cube', 8, PIXEL)],
  flipchart: [s(1, 'pen', 3), s(2, 'paper', 4), s(3, 'paper', 5)], execchair: [s(1, 'foam', 4), s(2, 'foam', 8), s(2, 'bill', 4), s(3, 'token', 3)], // премия всё это время была под директором
  // вещи исполина
  mug: [s(1, 'foam', 3, ['#f3dfc6']), s(2, 'soil', 16, COFFEE), s(3, 'soil', 16, COFFEE), s(3, 'foam', 4, ['#f3dfc6'])], pencup: [s(1, 'pen', 4), s(2, 'pen', 8), s(3, 'pen', 8)], stapler: [s(1, 'bolt', 5), s(2, 'bolt', 6), s(3, 'folder', 4, GREY)],
  mouse: [s(1, 'chip', 3), s(2, 'board', 3), s(3, 'cube', 6, PIXEL)], desklamp: [s(1, 'glass', 8), s(2, 'bolt', 4)], sticky: [s(1, 'paper', 4, YELLOW), s(2, 'paper', 6, YELLOW), s(3, 'paper', 6, YELLOW)],
});
