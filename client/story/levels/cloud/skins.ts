/** Покрытия Центра выставления счетов: мраморный фасад, залы, полы. Острова рисуются отдельно (isles.ts). */
import type { ExtraSkin, Skin } from '../../../world/skins/types';
import { gold as goldleaf, plaster, stone, tile } from '../../../world/skins/crumbs';
import type { SurfaceMat } from '../../../../shared/maps/types';
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, plainSkin, rng, type G } from '../../../world/skins/paint';
import { GOLD, GOLD_D, PLUM, cloudIcon, veins } from './art';
import { icon } from '../../../world/props/paint';

/** Повтор по высоте — 4.5 м, как этаж; низ — пол первого этажа (24.4), поэтому рисунок сдвинут. */
const TALL = 4.5, FLOOR = 24.4, OFF = (FLOOR % TALL) / TALL;
/** Нарисовать стену снизу вверх от пола: сдвиг прячет, что ноль мира — не пол. */
function storey(draw: (g: G, w: number, m: number, y: (v: number) => number) => void, seed = 0) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const m = h / TALL, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); if (!q) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для стены');
    draw(q, w, m, (v) => h - v * m); const s = Math.round(OFF * h); g.drawImage(c, 0, -s); g.drawImage(c, 0, h - s); void seed;
  });
}
const line = (g: G, c: string, y: number, w: number, h: number) => { fill(g, GOLD_D, 0, y, w, h); fill(g, c, 0, y + 1, w, h * 0.6); fill(g, '#fff0c0', 0, y + 1, w, 2); };
const facade = () => storey((g, w, m, y) => {
  fill(g, '#cbb6cc', 0, 0, w, w); const r = rng(6), n = 9;
  for (let k = 0; k < n; k++) for (let i = -1; i < 4; i++) { const bw = w / 4, bh = w / n, x = i * bw + (k % 2 ? bw / 2 : 0); fill(g, ['#fdf5f0', '#f6eaea', '#fff9f3', '#f1e6ee'][Math.floor(r() * 4)], x + 2, k * bh + 2, bw - 4, bh - 4); fill(g, 'rgba(255,255,255,.7)', x + 2, k * bh + 2, bw - 4, 3); fill(g, 'rgba(110,60,120,.22)', x + 2, k * bh + bh - 6, bw - 4, 4); }
  veins(g, 0, 0, w, w, 40, '#cfa6b8', 12, 2.4); line(g, GOLD, y(TALL) + 2, w, 0.13 * m); line(g, GOLD, y(0.5), w, 0.07 * m); blotches(g, w, w, 14, ['rgba(255,190,150,.12)', 'rgba(140,110,200,.10)'], 90, 260, 3); grain(g, w, w, 7);
});
const inner = () => storey((g, w, m, y) => {
  fill(g, '#b9a0dc', 0, 0, w, w);
  // Верх — лавандовая штукатурка с облачками, низ — мраморные панели в золотых рамках.
  for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) { g.globalAlpha = 0.5; icon(g, (i + (k % 2 ? 0.75 : 0.25)) * w / 8, y(1.75 + k * 0.56), 22, cloudIcon('#d4c2ee', '#a88fd0')); g.globalAlpha = 1; }
  fill(g, '#f3e2d6', 0, y(1.22), w, 1.22 * m); for (let i = 0; i < 6; i++) { const x = i * w / 6; fill(g, '#fffaf5', x + 14, y(1.06), w / 6 - 28, 0.8 * m); g.strokeStyle = GOLD_D; g.lineWidth = 6; g.strokeRect(x + 14, y(1.06), w / 6 - 28, 0.8 * m); g.strokeStyle = '#ffe6a8'; g.lineWidth = 2; g.strokeRect(x + 13, y(1.06) - 1, w / 6 - 28, 0.8 * m); }
  veins(g, 0, y(1.22), w, 1.22 * m, 26, '#d8b0bc', 8, 2); line(g, GOLD, y(1.3), w, 0.09 * m); fill(g, PLUM, 0, y(0.13), w, 0.13 * m); fill(g, 'rgba(255,255,255,.3)', 0, y(0.13), w, 3); line(g, GOLD, y(4.14), w, 0.08 * m);
  blotches(g, w, w, 12, ['rgba(255,255,255,.16)', 'rgba(150,110,190,.07)'], 90, 240, 7); grain(g, w, w, 6);
});
const floor = () => canvasTexture(1024, 1024, (g, w, h) => {
  const n = 4, c = w / n, r = rng(4); fill(g, '#7a5f9c', 0, 0, w, h);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { fill(g, (x + y) % 2 ? ['#a78bd0', '#9c80c6'][Math.floor(r() * 2)] : ['#fff3e8', '#f6e6de'][Math.floor(r() * 2)], x * c + 2, y * c + 2, c - 4, c - 4); veins(g, x * c + 2, y * c + 2, c - 4, c - 4, 6, (x + y) % 2 ? '#d8c4f0' : '#dcb8c4', x + y * 9 + 3, 2.4); fill(g, 'rgba(255,255,255,.7)', x * c + 2, y * c + 2, c - 4, 3); fill(g, 'rgba(90,50,120,.18)', x * c + 2, y * c + c - 6, c - 4, 4); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.save(); g.translate(x * c, y * c); g.rotate(Math.PI / 4); fill(g, GOLD_D, -26, -26, 52, 52); fill(g, GOLD, -21, -21, 42, 42); fill(g, '#fff0c0', -21, -21, 42, 5); g.restore(); }
  grain(g, w, h, 5);
});
const ceil = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#e8d2c4', 0, 0, w, h); const c = w / 2; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { fill(g, GOLD_D, x * c + 8, y * c + 8, c - 16, c - 16); fill(g, '#4a4590', x * c + 16, y * c + 16, c - 32, c - 32); fill(g, '#5a57a8', x * c + 40, y * c + 40, c - 80, c - 80); fill(g, 'rgba(190,200,255,.5)', x * c + 40, y * c + 40, c - 80, 4); g.fillStyle = GOLD; g.beginPath(); g.arc((x + 0.5) * c, (y + 0.5) * c, 24, 0, 7); g.fill(); } grain(g, w, h, 6); });
const step = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#fbf1ec', 0, 0, w, h); veins(g, 0, 0, w, h, 18, '#d4aebc', 3, 2.4); fill(g, GOLD, 0, 0, w, 12); grain(g, w, h, 6); });
const gold = () => canvasTexture(256, 256, (g, w, h) => { fill(g, GOLD, 0, 0, w, h); const r = rng(4); for (let i = 0; i < 140; i++) fill(g, r() > 0.5 ? 'rgba(255,250,220,.22)' : 'rgba(150,80,20,.18)', 0, r() * h, w, 1 + r() * 2); grain(g, w, h, 6); });

export const SKINS: Record<string, Skin> = {
  isle: plainSkin('#f3e6ec', stone(['#f3e6ec', '#ffffff', '#cbb6cc'], ['#ffffff', '#b9a0c4'], { extra: 'fluff', bare: true }), 2),
  facade: { crumb: stone(['#fdf5f0', '#f1e6ee', '#cfa6b8'], ['#ffffff', '#b9a0c4'], { extra: 'fluff' }), u: 6, v: TALL, rough: 0.55, map: facade }, inner: { crumb: plaster(['#b9a0dc', '#f3e2d6', '#d4c2ee'], '#d8b0bc'), u: 6, v: TALL, rough: 0.8, flat: true, map: inner },
  floor: { crumb: tile(['#fff3e8', '#a78bd0', '#f6e6de'], 1.2, 1.2, ['#cbb6cc', '#8f7aa8']), u: 4.8, v: 4.8, rough: 0.2, metal: 0.02, map: floor }, ceil: { crumb: plaster(['#e8d2c4', '#4a4590'], '#d8b0bc'), u: 3, v: 3, rough: 1, flat: true, map: ceil }, step: { crumb: stone(['#fbf1ec', '#d4aebc'], ['#ffffff', '#b9a0c4']), u: 2, v: 2, rough: 0.4, map: step }, post: { crumb: stone(['#fbf1ec', '#d4aebc'], ['#ffffff', '#b9a0c4']), u: 2, v: 2, rough: 0.4, map: step },
  gold: { crumb: goldleaf(), u: 1, v: 1, rough: 0.28, metal: 0.55, map: gold },
};
const cap = (top: string, bottom?: string): { top?: SurfaceMat | ExtraSkin; bottom?: SurfaceMat | ExtraSkin } => ({ top: `cloud:${top}` as SurfaceMat, ...(bottom ? { bottom: `cloud:${bottom}` as SurfaceMat } : {}) });
export const SIDES = { facade: cap('step', 'gold'), inner: cap('gold', 'gold'), floor: cap('floor', 'ceil'), ceil: cap('facade', 'ceil') };
