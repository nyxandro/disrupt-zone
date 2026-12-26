/** Картинки Дариолета: латунная бирка на уздечке. */
import { defineCell, text } from './atlas';

/** Гравировка: важна только непрозрачность. */
export const TAG = defineCell('dariolet/tag', 132, 60, (g, w, h) => {
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 9); g.stroke();
  text(g, 'ДАРИО', w / 2, h / 2 + 2, 33, '#fff', w - 22);
});
/** Тавро на шее: подкова с приговором внутри. */
export const BRAND = defineCell('dariolet/brand', 96, 96, (g, w) => {
  const c = w / 2; g.strokeStyle = '#fff'; g.lineCap = 'butt'; g.lineWidth = 13; g.beginPath(); g.moveTo(c - 26, 88); g.bezierCurveTo(c - 52, 30, c - 26, 11, c, 11); g.bezierCurveTo(c + 26, 11, c + 52, 30, c + 26, 88); g.stroke();
  g.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[-32, 66], [-35, 44], [-25, 22], [25, 22], [35, 44], [32, 66]]) { g.beginPath(); g.arc(c + x, y, 2.6, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over'; text(g, 'БАН', c, 53, 23, '#fff', 48);
});
