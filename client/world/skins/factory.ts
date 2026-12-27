/**
 * Отделка «Dark Factory». Рёбра, заклёпки и тени в стыках нарисованы: карт нормалей у покрытий нет.
 * Рисунок стен привязан к мировой высоте: низ листа — уровень пола, поэтому грязь и цветная полоса ложатся на свои места.
 */
import type { FactoryMat } from '../../../shared/maps/types';
import { canvasTexture } from '../../gfx/kit';
import { cloth, metal, stone, tile } from './crumbs';
import { blotches, fill, grain, rng, type G } from './paint';
import type { ExtraSkin, Sides, Skin } from './types';

/** Высота, через которую повторяется рисунок профлиста, м. */
const WALL = 12;

const disc = (g: G, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** Выпуклая заклёпка: тень снизу, блик сверху. */
const rivet = (g: G, x: number, y: number, r: number, squash = 1) => {
  g.save(); g.translate(x, y); g.scale(1, squash);
  disc(g, 'rgba(10,8,22,.45)', r * 0.2, r * 0.35, r * 1.2); disc(g, 'rgba(255,255,255,.38)', 0, 0, r); disc(g, 'rgba(24,20,44,.42)', r * 0.15, r * 0.22, r * 0.78); disc(g, 'rgba(255,255,255,.7)', -r * 0.3, -r * 0.34, r * 0.3);
  g.restore();
};
/** Тонкие царапины, не пересекающие край листа. */
function scratches(g: G, w: number, h: number, n: number, colors: string[], len: number, seed: number, width = 1.4) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const l = len * (0.3 + r() * 0.7), a = r() * Math.PI, dx = Math.cos(a) * l, dy = Math.sin(a) * l, x = Math.abs(dx) + r() * (w - 2 * Math.abs(dx)), y = r() * Math.max(1, h - dy);
    g.strokeStyle = colors[Math.floor(r() * colors.length)]; g.lineWidth = width * (0.6 + r() * 0.8);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.5 + r() * 6, y + dy * 0.5, x + dx, y + dy); g.stroke();
  }
}
/** Потёк сверху вниз: расплывается и тает. */
function drip(g: G, x: number, y: number, w: number, len: number, rgb: string, a: number) {
  const q = g.createLinearGradient(0, y, 0, y + len);
  q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.4, `rgba(${rgb},${a * 0.55})`); q.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = q; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * 0.22, y + len); g.lineTo(x - w * 0.22, y + len); g.fill();
}
/** Сколы краски рваными пятнышками: кучкуются, а не рассыпаны ровно. */
function chips(g: G, w: number, h: number, n: number, color: string, rMax: number, seed: number) {
  const r = rng(seed); g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const cx = rMax * 4 + r() * (w - rMax * 8), cy = rMax * 4 + r() * (h - rMax * 8), k = 2 + Math.floor(r() * 5);
    for (let j = 0; j < k; j++) { const R = rMax * (0.15 + r() ** 2 * 0.85), x = cx + (r() - 0.5) * rMax * 5, y = cy + (r() - 0.5) * rMax * 5; g.beginPath(); for (let q = 0; q < 7; q++) { const a = (q / 7) * 6.283, s = R * (0.6 + r() * 0.5); g.lineTo(x + Math.cos(a) * s * 1.3, y + Math.sin(a) * s); } g.fill(); }
  }
}

// ───────────────────────── Профлист ─────────────────────────
interface Sheet { base: string; low: string; line: string; lineSoft: string; rib: number; rust: number }
/** Трапециевидный профиль с шагом 25 см: листы по метру, саморезы, потёки от них, тёмный цоколь и цветная линия на высоте глаз. */
const corrugated = ({ base, low, line, lineSoft, rib, rust }: Sheet) => canvasTexture(1024, 1024, (g, w, h) => {
  const mx = w / 4, my = h / WALL, y = (v: number) => h - v * my, r = rng(rust * 100 + 17);
  fill(g, base, 0, 0, w, h);
  // Листы чуть разного тона: так видно, что стена собрана из кусков.
  for (let i = 0; i < 4; i++) fill(g, i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(8,10,44,.05)', i * mx, 0, mx, h);
  fill(g, low, 0, y(1.15), w, 1.15 * my);
  blotches(g, w, h, 20, ['rgba(180,205,255,.06)', 'rgba(8,8,40,.09)'], 80, 240, 23);
  for (let k = 0; k < 16; k++) {
    const x0 = k * mx * 0.25, W = mx * 0.25, band = (a: number, b: number, c0: string, c1: string) => { const q = g.createLinearGradient(x0 + a * W, 0, x0 + b * W, 0); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x0 + a * W, 0, (b - a) * W + 0.5, h); };
    // Полка, скат в тень, дно волны, скат к свету.
    band(0, 0.4, `rgba(255,255,255,${rib * 0.32})`, `rgba(255,255,255,${rib * 0.12})`);
    band(0.4, 0.52, `rgba(4,6,30,${rib * 1.5})`, `rgba(4,6,30,${rib * 1.1})`);
    band(0.52, 0.86, `rgba(4,6,30,${rib * 0.95})`, `rgba(4,6,30,${rib * 0.55})`);
    band(0.86, 1, `rgba(210,228,255,${rib * 0.35})`, `rgba(230,240,255,${rib * 1.15})`);
  }
  for (let i = 0; i < 4; i++) { fill(g, 'rgba(3,5,24,.6)', i * mx - 1, 0, 3, h); fill(g, 'rgba(230,240,255,.2)', i * mx + 2, 0, 2, h); }
  // Горизонтальные стыки листов и саморезы под ними.
  for (const v of [2.95, 5.6, 8.3, 10.6]) {
    fill(g, 'rgba(3,5,24,.5)', 0, y(v), w, 2); fill(g, 'rgba(235,243,255,.25)', 0, y(v) - 1, w, 1);
    for (let k = 0; k < 16; k++) { const x = (k + 0.2) * mx * 0.25, s = r(); rivet(g, x, y(v) + 7, 4.6, my / mx); if (s > 0.55) drip(g, x, y(v) + 8, 7 + s * 5, (0.25 + s * 0.9) * my, s > 0.8 ? '196,98,42' : '6,8,30', rust * (s > 0.8 ? 0.55 : 0.6)); }
  }
  for (let i = 0; i < 9; i++) drip(g, 12 + r() * (w - 24), y(WALL), 14 + r() * 26, (0.8 + r() * 1.6) * my, '6,8,32', rust * 0.5);
  // Линия-указатель и цоколь; на рёбрах краска светлее.
  const L = y(1.27), T = 0.12 * my; fill(g, line, 0, L, w, T); fill(g, 'rgba(255,255,255,.35)', 0, L, w, 2); fill(g, 'rgba(0,0,0,.35)', 0, L + T - 2, w, 3);
  for (let k = 0; k < 16; k++) fill(g, 'rgba(0,0,20,.22)', (k + 0.45) * mx * 0.25, L, mx * 0.11, T);
  fill(g, lineSoft, 0, y(1.36), w, 0.03 * my);
  const q = g.createLinearGradient(0, y(0.7), 0, h); q.addColorStop(0, 'rgba(8,8,34,0)'); q.addColorStop(1, 'rgba(10,8,30,.26)'); g.fillStyle = q; g.fillRect(0, y(0.7), w, 0.7 * my);
  scratches(g, w, h, 26, ['rgba(220,232,255,.22)', 'rgba(4,6,30,.3)'], 70, 41);
  grain(g, w, h, 11);
});

// ───────────────────────── Пол ─────────────────────────
/** Наливной пол: плиты по 4 м, следы шин, крошка. В центре плиты метка, по которой ездят роботы. */
const epoxy = () => canvasTexture(1024, 1024, (g, w, h) => {
  const m = w / 4, r = rng(5);
  fill(g, '#384557', 0, 0, w, h);
  blotches(g, w, h, 34, ['rgba(150,190,220,.09)', 'rgba(14,18,44,.13)', 'rgba(50,160,170,.08)'], 90, 280, 11);
  // Цветная крошка, утопленная в лак.
  for (let i = 0; i < 2600; i++) fill(g, ['rgba(190,212,235,.24)', 'rgba(12,16,40,.34)', 'rgba(90,220,226,.22)'][i % 3], r() * w, r() * h, 1.5 + r() * 2, 1.5 + r() * 1.6);
  // Следы шин погрузчика: пары дуг через всю плиту, бесшовно по вертикали.
  g.lineCap = 'butt';
  for (const [x, a, s] of [[0.24, 26, 1], [0.7, -34, 0.7]] as const) for (const off of [0, 0.86 * m]) { g.strokeStyle = `rgba(14,16,46,${0.17 * s})`; g.lineWidth = 0.16 * m; g.setLineDash([9, 4]); g.beginPath(); for (let i = 0; i <= 32; i++) g.lineTo(x * w + off * 0.6 + Math.sin((i / 32) * 6.2832) * a, (i / 32) * h); g.stroke(); }
  g.setLineDash([]);
  scratches(g, w, h, 46, ['rgba(215,230,255,.16)', 'rgba(12,14,44,.20)'], 150, 3, 1.6);
  // Деформационный шов по краю плиты.
  for (const [x, y, a, b] of [[0, 0, 4, h], [w - 3, 0, 3, h], [0, 0, w, 4], [0, h - 3, w, 3]]) fill(g, 'rgba(12,14,42,.7)', x, y, a, b);
  fill(g, 'rgba(200,218,255,.22)', 4, 0, 2, h); fill(g, 'rgba(200,218,255,.22)', 0, 4, w, 2);
  const s = rng(77), n = 9, c = 8, o = w / 2 - (n * c) / 2;
  fill(g, 'rgba(226,236,250,.80)', o - c, o - c, (n + 2) * c, (n + 2) * c); g.fillStyle = 'rgba(24,28,64,.92)';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (s() > 0.5) g.fillRect(o + i * c, o + j * c, c, c);
  for (const [i, j] of [[0, 0], [n - 3, 0], [0, n - 3]]) { fill(g, 'rgba(24,28,64,1)', o + i * c, o + j * c, 3 * c, 3 * c); fill(g, 'rgba(226,236,250,1)', o + i * c + 5, o + j * c + 5, 3 * c - 10, 3 * c - 10); fill(g, 'rgba(24,28,64,1)', o + i * c + 9, o + j * c + 9, 3 * c - 18, 3 * c - 18); }
  g.strokeStyle = 'rgba(255,196,40,.55)'; g.lineWidth = 5; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const R = 66, k = 24; g.beginPath(); g.moveTo(w / 2 + sx * (R - k), h / 2 + sy * R); g.lineTo(w / 2 + sx * R, h / 2 + sy * R); g.lineTo(w / 2 + sx * R, h / 2 + sy * (R - k)); g.stroke(); }
  grain(g, w, h, 9);
});

/** Жёлтая дорожка: краска, вытертая колёсами до тёмного пола. */
const lane = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#ffa012', 0, 0, w, h);
  blotches(g, w, h, 30, ['rgba(255,226,120,.20)', 'rgba(150,70,10,.14)', 'rgba(40,40,90,.10)'], 80, 260, 31);
  // Валик клал краску полосами.
  for (let i = 0; i < 12; i++) fill(g, i % 2 ? 'rgba(255,236,160,.06)' : 'rgba(120,60,0,.06)', 0, (i * h) / 12, w, h / 12);
  chips(g, w, h, 46, 'rgba(62,70,108,.72)', 15, 8); chips(g, w, h, 60, 'rgba(255,220,110,.5)', 6, 15);
  scratches(g, w, h, 70, ['rgba(70,60,80,.32)', 'rgba(255,240,180,.30)'], 170, 51, 2);
  grain(g, w, h, 13);
});

/** Решётчатый настил: несущие полосы через 10 см, поперечины через 5; в ячейках видно тёмный низ. */
const grate = () => canvasTexture(512, 512, (g, w, h) => {
  const nx = 6, ny = 12, cx = w / nx, cy = h / ny;
  fill(g, '#8b9bb0', 0, 0, w, h);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const px = x * cx + 8, py = y * cy + 6, pw = cx - 16, ph = cy - 12;
    g.fillStyle = 'rgba(4,6,28,.4)'; g.beginPath(); g.roundRect(px - 3, py - 3, pw + 6, ph + 6, 11); g.fill();
    const q = g.createLinearGradient(0, py, 0, py + ph); q.addColorStop(0, '#171d2e'); q.addColorStop(1, '#2c3850'); g.fillStyle = q; g.beginPath(); g.roundRect(px, py, pw, ph, 9); g.fill();
    fill(g, 'rgba(226,238,255,.55)', px + 4, py + ph + 2, pw - 8, 2);
  }
  for (let x = 0; x < nx; x++) for (let k = 0; k < 24; k++) fill(g, 'rgba(240,247,255,.55)', x * cx - 2 + (x ? 0 : 2), (k * h) / 24 + 3, 4, h / 48);
  chips(g, w, h, 16, 'rgba(190,104,52,.40)', 7, 6); blotches(g, w, h, 8, ['rgba(120,170,255,.08)', 'rgba(8,8,36,.16)'], 60, 150, 9); grain(g, w, h, 8);
});

/** Рифлёный лист: «чечевица» в две стороны. */
const checker = () => canvasTexture(512, 512, (g, w, h) => {
  fill(g, '#66758c', 0, 0, w, h); blotches(g, w, h, 12, ['rgba(220,232,255,.10)', 'rgba(6,8,36,.14)'], 60, 170, 14);
  const n = 8, c = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [c0, d] of [['rgba(4,6,30,.5)', 3], ['rgba(202,218,250,.65)', 0]] as const) { g.save(); g.translate((x + 0.5) * c + d, (y + 0.5) * c + d); g.rotate((x + y) % 2 ? 0.785 : -0.785); g.fillStyle = c0; g.beginPath(); g.ellipse(0, 0, c * 0.36, c * 0.09, 0, 0, 7); g.fill(); g.restore(); }
  scratches(g, w, h, 20, ['rgba(240,246,255,.25)', 'rgba(4,6,30,.25)'], 80, 19); grain(g, w, h, 9);
});

// ───────────────────────── Сталь, резина, разметка ─────────────────────────
/** Жёлто-чёрная штриховка с шагом 40 см. */
const hazard = () => canvasTexture(1024, 1024, (g, w, h) => {
  const p = w / 4;
  fill(g, '#ffae0e', 0, 0, w, h); g.fillStyle = '#2b2a38';
  for (let i = -5; i < 9; i++) { g.beginPath(); g.moveTo(i * p, h); g.lineTo(i * p + p / 2, h); g.lineTo(i * p + p / 2 + h, 0); g.lineTo(i * p + h, 0); g.fill(); }
  blotches(g, w, h, 20, ['rgba(255,240,190,.10)', 'rgba(30,16,50,.13)'], 80, 220, 61);
  chips(g, w, h, 34, 'rgba(112,124,164,.75)', 13, 25); chips(g, w, h, 26, 'rgba(30,28,50,.55)', 9, 26);
  scratches(g, w, h, 40, ['rgba(255,246,210,.30)', 'rgba(20,18,44,.35)'], 120, 27, 2); grain(g, w, h, 10);
});

/** Балка: ряды заклёпок в 12.5 см от целых и половинных координат, поэтому на колонне шириной 0.4–0.5 м они встают симметрично. */
const beam = () => canvasTexture(512, 512, (g, w, h) => {
  const m = w; fill(g, '#e2662c', 0, 0, w, h);
  blotches(g, w, h, 16, ['rgba(255,190,120,.12)', 'rgba(50,10,50,.16)'], 60, 190, 71);
  for (const y of [0, 0.5]) { fill(g, 'rgba(5,7,34,.45)', 0, y * m, w, 4); fill(g, 'rgba(226,237,255,.32)', 0, y * m + 4, w, 3); }
  const r = rng(73);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (0.125 + i * 0.25) * m, y = (0.125 + j * 0.25) * m; if (r() > 0.72) drip(g, x, y + 4, 13, 46, '70,20,40', 0.4); rivet(g, x, y, 11); }
  chips(g, w, h, 11, 'rgba(72,82,108,.75)', 7, 74); scratches(g, w, h, 24, ['rgba(230,240,255,.30)', 'rgba(5,7,34,.30)'], 80, 75); grain(g, w, h, 9);
});

/** Лента: рубчатая резина с «ёлочкой». */
const rubber = () => canvasTexture(512, 512, (g, w, h) => {
  fill(g, '#3b4150', 0, 0, w, h); const n = 8, c = h / n; g.lineJoin = 'miter';
  for (let i = -1; i <= n; i++) for (const [col, d, lw] of [['rgba(6,7,24,.65)', 7, 13], ['rgba(140,154,200,.42)', 0, 9]] as const) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-8, i * c + c + d + 4); g.lineTo(w / 2, i * c + d); g.lineTo(w + 8, i * c + c + d + 4); g.stroke(); }
  blotches(g, w, h, 12, ['rgba(190,205,255,.09)', 'rgba(0,0,16,.16)'], 60, 170, 81); scratches(g, w, h, 26, ['rgba(214,224,255,.18)', 'rgba(0,0,20,.25)'], 100, 82); grain(g, w, h, 12);
});

// ───────────────────────── Потолок и чистая комната ─────────────────────────
const CEIL = 8;
const LEDS: [x: number, y: number, c: string][] = [[1.6, 1.1, '#22d3ee'], [5.4, 1.1, '#ff8a3d'], [3.5, 5.25, '#22d3ee']];
/** Изнанка кровли: профнастил, прогоны через 2 м, лоток с кабелями и труба, редкие огоньки датчиков. */
const ceiling = () => canvasTexture(1024, 1024, (g, w, h) => {
  const m = w / CEIL; fill(g, '#505968', 0, 0, w, h); blotches(g, w, h, 16, ['rgba(150,175,215,.08)', 'rgba(5,6,34,.14)'], 90, 260, 91);
  for (let k = 0; k < 32; k++) { const x = (k * w) / 32; fill(g, 'rgba(6,8,34,.32)', x, 0, w / 84, h); fill(g, 'rgba(190,208,235,.14)', x + w / 84, 0, 3, h); }
  for (let k = 0; k < 4; k++) { const y = (0.4 + k * 2) * m, H = 0.16 * m; fill(g, 'rgba(3,4,22,.5)', 0, y + 6, w, H + 4); fill(g, '#6f8299', 0, y, w, H); fill(g, 'rgba(232,240,255,.4)', 0, y, w, 2); fill(g, 'rgba(6,8,34,.5)', 0, y + H - 3, w, 3); }
  // Лоток: перемычки и пучок кабелей.
  const y = 1.3 * m, H = 0.5 * m; fill(g, 'rgba(3,4,22,.5)', 0, y + 8, w, H + 4); fill(g, '#262f40', 0, y, w, H);
  ['#e8743a', '#2ab4cc', '#b9c4d8', '#e8b13a', '#2ab4cc', '#8878d8'].forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.8; g.lineWidth = 0.055 * m; g.beginPath(); for (let k = 0; k <= 48; k++) g.lineTo((k / 48) * w, y + (0.07 + i * 0.073) * m + Math.sin((k / 48) * 6.2832 * (1 + (i % 3)) + i * 2) * 2.5); g.stroke(); });
  g.globalAlpha = 1; for (let k = 0; k < 10; k++) fill(g, 'rgba(150,170,198,.8)', (k + 0.3) * (w / 10), y, 5, H); fill(g, '#90a3ba', 0, y, w, 3); fill(g, '#5b6d85', 0, y + H - 3, w, 4);
  // Труба с муфтами.
  const p = 5.5 * m, R = 0.34 * m, q = g.createLinearGradient(0, p, 0, p + R); q.addColorStop(0, '#d8e6f0'); q.addColorStop(0.35, '#6fa9ad'); q.addColorStop(1, '#234a56'); fill(g, 'rgba(3,4,22,.5)', 0, p + 9, w, R + 3); g.fillStyle = q; g.fillRect(0, p, w, R); for (let k = 0; k < 4; k++) { fill(g, 'rgba(20,34,50,.55)', (k + 0.5) * (w / 4), p - 4, 17, R + 8); fill(g, 'rgba(225,240,250,.5)', (k + 0.5) * (w / 4) + 2, p - 4, 3, R + 8); }
  for (const [x, z, c] of LEDS) { fill(g, '#1f2638', x * m - 9, z * m - 7, 18, 14); disc(g, c, x * m, z * m, 5); }
  grain(g, w, h, 9);
});
const ceilingGlow = () => canvasTexture(512, 512, (g, w, h) => { const m = w / CEIL; fill(g, '#000', 0, 0, w, h); for (const [x, y, c] of LEDS) { g.globalAlpha = 0.3; disc(g, c, x * m, y * m, 6); g.globalAlpha = 1; disc(g, c, x * m, y * m, 2.6); } });

/** Глянцевые панели чистой комнаты 1.2×1.2 м со светящейся линией в стыке через 2.4 м по высоте. */
const clean = () => canvasTexture(1024, 1024, (g, w, h) => {
  const c = w / 2; fill(g, '#9fb0cc', 0, 0, w, h);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    g.fillStyle = (x + y) % 2 ? '#d3dde6' : '#c7d3df'; g.beginPath(); g.roundRect(x * c + 5, y * c + 5, c - 10, c - 10, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x * c + 9, y * c + 9, c - 18, c - 18, 23); g.stroke();
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const px = x * c + 40 + i * (c - 80), py = y * c + 40 + j * (c - 80); disc(g, 'rgba(110,128,166,.6)', px, py, 9); disc(g, '#f6f9ff', px - 1, py - 1.5, 6); }
  }
  fill(g, '#8feaf6', 0, 0, w, 6); fill(g, '#8feaf6', 0, h - 6, w, 6);
  blotches(g, w, h, 9, ['rgba(255,255,255,.18)', 'rgba(90,120,190,.07)'], 120, 300, 97); scratches(g, w, h, 12, ['rgba(110,130,176,.20)'], 60, 98); grain(g, w, h, 4);
});
const cleanGlow = () => canvasTexture(32, 512, (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (const [y0, y1] of [[0, 26], [h, h - 26]]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(34,211,238,.42)'); q.addColorStop(1, 'rgba(34,211,238,0)'); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), w, 26); } fill(g, '#35dcf2', 0, 0, w, 3); fill(g, '#35dcf2', 0, h - 3, w, 3); });

/** Кровля снаружи: рубероид с заплатами. */
const roof = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#394256', 0, 0, w, h); blotches(g, w, h, 24, ['rgba(120,150,230,.10)', 'rgba(6,6,30,.2)'], 40, 130, 101); fill(g, 'rgba(5,6,30,.55)', 0, 0, w, 4); fill(g, 'rgba(5,6,30,.55)', 0, 0, 4, h); fill(g, 'rgba(110,130,190,.16)', 90, 130, 150, 110); grain(g, w, h, 22); });

export const FACTORY_SKINS: Record<FactoryMat | Extract<ExtraSkin, 'factoryRoof' | 'steelTop'>, Skin> = {
  epoxy: { crumb: stone(['#384557', '#8fa3b8', '#5adce2'], ['#9a96a0', '#65616b'], { rebar: true }), u: 4, v: 4, rough: 0.22, map: epoxy },
  epoxyLane: { crumb: stone(['#ffa012', '#ffd06a', '#3e466c'], ['#9a96a0', '#65616b'], { rebar: true }), u: 3, v: 3, rough: 0.38, map: lane },
  grate: { crumb: metal(['#8b9bb0', '#c6d4e6']), u: 0.6, v: 0.6, rough: 0.45, metal: 0.35, map: grate },
  corrugated: { crumb: metal(['#949fa8', '#58667a', '#ff8a2e']), u: 4, v: WALL, rough: 0.7, flat: true, map: () => corrugated({ base: '#949fa8', low: '#58667a', line: '#ff8a2e', lineSoft: 'rgba(255,214,160,.7)', rib: 0.24, rust: 0.62 }) },
  corrugatedDark: { crumb: metal(['#5f6c7c', '#4a5468', '#1fc4dc']), u: 4, v: WALL, rough: 0.7, flat: true, map: () => corrugated({ base: '#5f6c7c', low: '#4a5468', line: '#1fc4dc', lineSoft: 'rgba(170,240,250,.7)', rib: 0.26, rust: 0.7 }) },
  hazard: { crumb: metal(['#ffae0e', '#2b2a38']), u: 1.6, v: 1.6, rough: 0.5, map: hazard },
  steelBeam: { crumb: metal(['#e2662c', '#ff9a5e']), u: 1, v: 1, rough: 0.45, map: beam },
  beltRubber: { crumb: cloth(['#3b4150', '#5a6278'], ['#22252f', '#8d97a8']), u: 1.2, v: 1.2, rough: 0.72, map: rubber },
  factoryCeil: { crumb: metal(['#505968', '#6f8299']), u: CEIL, v: CEIL, rough: 1, flat: true, map: ceiling, glowMap: ceilingGlow, glow: 2 },
  cleanWhite: { crumb: tile(['#d3dde6', '#ffffff', '#9fb0cc'], 0.4, 0.4, ['#5a6780', '#2c3448']), u: 2.4, v: 2.4, rough: 0.16, map: clean, glowMap: cleanGlow, glow: 0.9 },
  factoryRoof: { crumb: stone(['#394256', '#5a6480']), u: 3, v: 3, rough: 1, flat: true, map: roof },
  steelTop: { crumb: metal(['#66758c', '#cad9fa']), u: 0.8, v: 0.8, rough: 0.5, metal: 0.3, map: checker },
};
export const FACTORY_SIDES: Sides = { corrugated: { top: 'steelTop' }, corrugatedDark: { top: 'steelTop' }, factoryCeil: { top: 'factoryRoof' } };
