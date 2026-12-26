/** Рисунки Дариолета: раскалённая подкова, её отпечаток на стене и штамп «ЗАБАНЕН». */
import { FONT, TAU, inked, radial, seeded, type G, type Sprite } from './draw';

/** Контур подковы в поле −0.5…0.5: зацеп сверху, пятки снизу. */
function shoePath(g: G): void {
  g.beginPath();
  g.moveTo(-0.235, 0.46);
  g.bezierCurveTo(-0.36, 0.28, -0.46, 0.14, -0.45, -0.07);
  g.bezierCurveTo(-0.44, -0.34, -0.24, -0.475, 0, -0.475);
  g.bezierCurveTo(0.24, -0.475, 0.44, -0.34, 0.45, -0.07);
  g.bezierCurveTo(0.46, 0.14, 0.36, 0.28, 0.235, 0.46);
  g.lineTo(0.085, 0.4);
  g.bezierCurveTo(0.17, 0.25, 0.225, 0.13, 0.22, 0);
  g.bezierCurveTo(0.21, -0.14, 0.12, -0.215, 0, -0.215);
  g.bezierCurveTo(-0.12, -0.215, -0.21, -0.14, -0.22, 0);
  g.bezierCurveTo(-0.225, 0.13, -0.17, 0.25, -0.085, 0.4);
  g.closePath();
}
/** Встать в середину поля n×n; дальше единица — вся ширина рисунка. */
const unit = (g: G, n: number, k: number) => { g.translate(n / 2, n / 2); g.scale(n * k, n * k); };

const NAILS = [[-0.345, 0.0, 0.1], [-0.325, 0.13, -0.22], [-0.262, 0.255, -0.5], [0.345, 0.0, -0.1], [0.325, 0.13, 0.22], [0.262, 0.255, 0.5]] as const;
const nails = (g: G, fill: string, k = 1) => {
  g.fillStyle = fill;
  for (const [x, y, a] of NAILS) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-0.017 * k, -0.038 * k, 0.034 * k, 0.076 * k); g.restore(); }
};
/** Клеймо по дуге зацепа. Буквы рисуем в крупном поле: шрифт мельче единицы браузер не печатает. */
const brand = (g: G, paint: (ch: string) => void) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 100px ${FONT}`; g.lineJoin = 'round';
  [...'БАН'].forEach((ch, i) => { g.save(); g.rotate((i - 1) * 0.66); g.translate(0, -0.338); g.scale(0.00235, 0.00235); paint(ch); g.restore(); });
};

/** Летящая подкова: добела раскалённый зацеп, багровые пятки. */
export const shoeHot: Sprite = [192, 192, (g, n) => {
  unit(g, n, 0.94);
  shoePath(g);
  const l = g.createLinearGradient(0, -0.48, 0, 0.46);
  l.addColorStop(0, '#fff0a8'); l.addColorStop(0.3, '#ffc23a'); l.addColorStop(0.55, '#ff8a18'); l.addColorStop(0.82, '#ff4a10'); l.addColorStop(1, '#c91c0e');
  inked(g, l, 0.07, '#3a0a12');
  // Белая кайма по внешнему краю: металл светится, а не просто оранжевый
  g.save(); shoePath(g); g.clip(); g.lineWidth = 0.05; g.strokeStyle = 'rgba(255,252,230,.95)'; g.stroke(); g.restore();
  nails(g, '#8a1c08', 1.15);
  brand(g, (ch) => { g.lineWidth = 20; g.strokeStyle = 'rgba(255,250,220,.9)'; g.strokeText(ch, 0, 8); g.fillStyle = '#7d1204'; g.fillText(ch, 0, 5); });
}];

/** Белая маска того же следа: красится жаром и остывает поверх ожога. */
export const shoeMask: Sprite = [128, 128, (g, n) => {
  unit(g, n, 0.86);
  g.filter = 'blur(3px)'; shoePath(g); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  g.filter = 'none'; g.lineWidth = 0.035; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.stroke();
  brand(g, (ch) => { g.fillStyle = '#ffffff'; g.fillText(ch, 0, 5); });
}];

/** Выжженный отпечаток: копоть вокруг, уголь по форме подковы, тлеющая кромка. Масштаб формы — как у маски. */
export const shoeBurn: Sprite = [256, 256, (g, n) => {
  const r = seeded(27);
  radial(g, n / 2, n * 0.47, n * 0.5, [[0, 'rgba(38,24,22,.42)'], [0.55, 'rgba(38,24,22,.4)'], [0.8, 'rgba(48,32,30,.16)'], [1, 'rgba(48,32,30,0)']]);
  // Языки копоти, будто приложили и дёрнули
  g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, d = n * (0.36 + r() * 0.04), e = n * (0.41 + r() * 0.08);
    g.lineWidth = 2 + r() * 5; g.strokeStyle = `rgba(30,18,18,${0.2 + r() * 0.3})`;
    g.beginPath(); g.moveTo(n / 2 + Math.cos(a) * d, n * 0.48 + Math.sin(a) * d); g.lineTo(n / 2 + Math.cos(a) * e, n * 0.48 + Math.sin(a) * e); g.stroke();
  }
  unit(g, n, 0.86);
  g.filter = 'blur(5px)'; shoePath(g); g.lineWidth = 0.09; g.lineJoin = 'round'; g.strokeStyle = 'rgba(28,12,10,.85)'; g.stroke(); g.filter = 'none';
  shoePath(g); inked(g, '#1c0f10', 0.045, '#e0531a');
  g.save(); shoePath(g); g.clip();
  // Прогар неровный: угольные трещины и угли, которые ещё не погасли
  for (let i = 0; i < 46; i++) { const x = r() - 0.5, y = r() - 0.5, k = 0.012 + r() * 0.045; g.fillStyle = r() < 0.6 ? 'rgba(66,40,36,.75)' : 'rgba(8,4,8,.8)'; g.beginPath(); g.ellipse(x, y, k * 1.7, k, r() * 3, 0, TAU); g.fill(); }
  g.lineWidth = 0.03; g.strokeStyle = 'rgba(255,150,40,.55)'; g.stroke();
  g.restore();
  nails(g, '#ff8a2a');
  brand(g, (ch) => { g.lineWidth = 12; g.strokeStyle = '#120708'; g.strokeText(ch, 0, 5); g.fillStyle = '#ff9a34'; g.fillText(ch, 0, 5); });
}];

/** Штамп модератора: рамка, краска легла неровно. */
export const banStamp: Sprite = [576, 176, (g, w, h) => {
  const red = '#ee0620';
  g.translate(w / 2, h / 2); g.rotate(-0.045);
  const box = (m: number, r: number) => { g.beginPath(); g.roundRect(-w * 0.5 + m, -h * 0.5 + m + 8, w - m * 2, h - m * 2 - 16, r); };
  box(12, 24); inked(g, '#ffffff', 12);
  box(20, 18); g.lineWidth = 11; g.strokeStyle = red; g.stroke();
  box(33, 10); g.lineWidth = 3.5; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let size = 108; g.font = `900 ${size}px ${FONT}`; size *= Math.min(1, (w - 98) / g.measureText('ЗАБАНЕН').width); g.font = `900 ${size}px ${FONT}`;
  g.fillStyle = red; g.fillText('ЗАБАНЕН', 0, size * 0.05);
  // Плешины: штемпельная подушка подсохла
  const r = seeded(91); g.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.arc((r() - 0.5) * (w - 60), (r() - 0.5) * (h - 50), 0.8 + r() * r() * 4.5, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}];
