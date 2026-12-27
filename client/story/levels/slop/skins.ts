/** Покрытия леса: мох, тропинка, слоёная земля, храмовый камень. */
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';
import type { Skin } from '../../../world/skins/types';
import { cloth, earth, stone as rock, wood } from '../../../world/skins/crumbs';

/** Рисовать фигуру так, чтобы на краю листа она продолжалась с другой стороны. */
const wrap = (g: G, w: number, h: number, x: number, y: number, r: number, draw: () => void) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) { g.save(); g.translate(x + ox, y + oy); draw(); g.restore(); } };

const moss = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#8fdc3a', 0, 0, w, h);
  blotches(g, w, h, 40, ['rgba(20,190,150,.30)', 'rgba(230,255,90,.34)', 'rgba(40,150,90,.22)'], 90, 260, 5);
  const r = rng(11);
  // Завитки: трава растёт спиралями, как в снах сети.
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = 26 + r() * 54, c = r() > 0.5 ? 'rgba(255,255,170,.30)' : 'rgba(10,130,110,.26)', s = r() > 0.5 ? 1 : -1; wrap(g, w, h, x, y, R * 1.2, () => { g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 46; k++) { const a = k * 0.28 * s, q = (k / 46) * R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }); }
  for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 7 + r() * 13; g.strokeStyle = ['rgba(30,140,80,.34)', 'rgba(225,255,120,.42)', 'rgba(80,215,130,.4)'][Math.floor(r() * 3)]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, c = ['#ff5fb8', '#fff2a0', '#8a5bff', '#ff8a4a'][Math.floor(r() * 4)], n = 5 + Math.floor(r() * 3); wrap(g, w, h, x, y, 12, () => { g.fillStyle = c; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; g.beginPath(); g.arc(Math.cos(a) * 6, Math.sin(a) * 6, 4, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); }); }
  grain(g, w, h, 10);
});
/** Тропинка: булыжники-клавиши и редкие ладошки, вдавленные в глину. */
const path = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#e08a5a', 0, 0, w, h); blotches(g, w, h, 26, ['rgba(255,190,120,.4)', 'rgba(160,50,90,.22)'], 80, 220, 9);
  const r = rng(31), n = 8, c = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5) * c, y = (j + 0.5) * c, rx = c * (0.36 + r() * 0.08), ry = c * (0.34 + r() * 0.08), tone = ['#ffd9a8', '#ffc78e', '#ffe6c0', '#f7b688', '#ffd0c0'][Math.floor(r() * 5)], a = (r() - 0.5) * 0.4, mark = r();
    wrap(g, w, h, x, y, c, () => { g.rotate(a); g.fillStyle = 'rgba(110,30,60,.45)'; g.beginPath(); g.roundRect(-rx + 3, -ry + 7, rx * 2, ry * 2, 24); g.fill(); g.fillStyle = tone; g.beginPath(); g.roundRect(-rx, -ry, rx * 2, ry * 2, 24); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(-rx + 8, -ry + 7, rx * 1.4, 10, 5); g.fill(); if (mark > 0.86) { g.fillStyle = 'rgba(170,70,90,.55)'; for (let k = 0; k < 6; k++) { const q = (k / 5 - 0.5) * 2; g.beginPath(); g.ellipse(Math.sin(q) * 24, 4 - Math.cos(q) * 24, 5, 13, q, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 10, 16, 0, 7); g.fill(); } });
  }
  grain(g, w, h, 12);
});
/** Земля в разрезе: яркие слои, в них застряли пиксели, кости-ложки и чей-то глаз. */
const soil = () => canvasTexture(1024, 1024, (g, w, h) => {
  const tones = ['#7a2f9a', '#b03a94', '#e0558a', '#ff8a5a', '#ffb45a', '#e0558a', '#8f2f9f', '#5a248a'], r = rng(17), band = h / tones.length;
  fill(g, tones[0], 0, 0, w, h);
  tones.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, i * band + Math.sin((x / w) * 6.283 * 2 + i) * 14 + Math.sin((x / w) * 6.283 * 5 + i * 2) * 7); g.lineTo(w, h); g.fill(); });
  // Верх листа обязан совпасть с низом: последний слой затекает в первый.
  for (let i = 0; i < 260; i++) { const s = [12, 16, 24, 32][Math.floor(r() * 4)], x = Math.floor((r() * w) / 16) * 16, y = Math.floor((r() * h) / 16) * 16; g.globalAlpha = 0.25 + r() * 0.45; fill(g, ['#ffd23f', '#5ff2e0', '#ff4fa8', '#3a1470', '#c8ff5a', '#ffffff'][Math.floor(r() * 6)], x, y, s, s); } g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = 14 + r() * 26; wrap(g, w, h, x, y, R + 4, () => { g.rotate(r() * 3); g.fillStyle = ['#ffcf9a', '#c98af0', '#ff9ab8'][i % 3]; g.beginPath(); g.ellipse(0, 0, R, R * 0.66, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(60,10,80,.25)'; g.beginPath(); g.ellipse(0, R * 0.2, R * 0.9, R * 0.42, 0, 0, 7); g.fill(); }); }
  for (const [x, y] of [[210, 330], [770, 640], [470, 880]]) { g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, y, 30, 22, 0.1, 0, 7); g.fill(); g.fillStyle = '#12b5b0'; g.beginPath(); g.arc(x + 4, y, 13, 0, 7); g.fill(); g.fillStyle = '#2a1040'; g.beginPath(); g.arc(x + 4, y, 6, 0, 7); g.fill(); }
  blotches(g, w, h, 20, ['rgba(255,220,160,.12)', 'rgba(40,0,70,.18)'], 80, 220); grain(g, w, h, 14);
});
const stone = (a: string, b: string, line: string, glyphs: boolean) => canvasTexture(1024, 1024, (g, w, h) => {
  const r = rng(5), rows = 4, cols = 4, bw = w / cols, bh = h / rows; fill(g, line, 0, 0, w, h);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const s = rng(((i + cols) % cols) * 13 + j * 71 + 3); s(); const x = i * bw + (j % 2) * bw / 2, k = s(); g.fillStyle = k > 0.5 ? a : b; g.beginPath(); g.roundRect(x + 6, j * bh + 6, bw - 12, bh - 12, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 18, j * bh + 10, bw - 36, 8); g.fillStyle = 'rgba(20,0,60,.2)'; g.fillRect(x + 18, j * bh + bh - 20, bw - 36, 8);
    if (glyphs && s() > 0.55) { g.save(); g.translate(x + bw / 2, j * bh + bh / 2); g.strokeStyle = 'rgba(95,242,224,.55)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let q = 0; q < 3; q++) { g.moveTo(-40 + s() * 80, -40 + s() * 80); g.lineTo(-40 + s() * 80, -40 + s() * 80); } g.stroke(); g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke(); g.restore(); } }
  blotches(g, w, h, 26, ['rgba(170,240,90,.22)', 'rgba(60,30,120,.16)', 'rgba(255,200,240,.12)'], 60, 200, 8); void r; grain(g, w, h, 12);
});

export const SLOP_SKINS: Record<string, Skin> = {
  moss: { crumb: earth(['#8fdc3a', '#3fae5a', '#c8ff5a'], ['#8f2f9f', '#5a248a'], { extra: 'petal' }), u: 5, v: 5, rough: 1, flat: true, map: moss },
  path: { crumb: rock(['#ffd9a8', '#ffc78e', '#f7b688'], ['#e08a5a', '#a03a5a']), u: 4, v: 4, rough: 1, flat: true, map: path },
  soil: { crumb: earth(['#b03a94', '#ff8a5a', '#ffb45a', '#7a2f9a'], ['#8f2f9f', '#5a248a']), u: 7, v: 7, rough: 1, flat: true, map: soil },
  bed: { crumb: earth(['#5a2a4a', '#a05a6a'], ['#46203a', '#2a1024'], { extra: 'petal' }), u: 3, v: 3, rough: 1, flat: true, map: () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#5a2a4a', 0, 0, w, h); const r = rng(9); for (let i = 0; i < 700; i++) { g.fillStyle = ['#7a3a5a', '#46203a', '#a05a6a', '#ffb45a'][Math.floor(r() * (i % 20 ? 3 : 4))]; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 9, 0, 7); g.fill(); } grain(g, w, h, 16); }) },
  bark: { crumb: wood(['#d8744a', '#e88a5a', '#c9643f'], 0.32, '#ffd9a8'), u: 1.6, v: 1.6, rough: 0.8, flat: true, map: () => canvasTexture(512, 512, (g, w, h) => { const n = 5, c = w / n; for (let i = 0; i < n; i++) { fill(g, ['#d8744a', '#e88a5a', '#c9643f', '#f09a68', '#d07048'][i], i * c, 0, c, h); for (let k = 0; k < 7; k++) { g.strokeStyle = k % 2 ? 'rgba(90,20,40,.3)' : 'rgba(255,220,170,.35)'; g.lineWidth = 3; g.beginPath(); for (let y = 0; y <= h; y += 32) g.lineTo(i * c + 10 + k * c * 0.12 + Math.sin((y / h) * 6.283 + k + i) * 5, y); g.stroke(); } fill(g, 'rgba(80,15,40,.6)', i * c, 0, 5, h); } grain(g, w, h, 12); }) },
  stone: { crumb: rock(['#a796dc', '#9484cf', '#5ff2e0'], ['#cbbcf4', '#5a4a94']), u: 5, v: 5, rough: 1, flat: true, map: () => stone('#a796dc', '#9484cf', '#5a4a94', true) },
  tile: { crumb: rock(['#bfaef0', '#ad9be4'], ['#dccff8', '#5f4c9c']), u: 4.4, v: 4.4, rough: 0.5, map: () => stone('#bfaef0', '#ad9be4', '#5f4c9c', false) },
  tongue: { crumb: cloth(['#ff5a8a', '#ffb0c4', '#d0245c'], ['#c81e54', '#7a0f34'], { extra: 'slime' }), u: 2, v: 2, rough: 0.35, map: () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#ff5a8a', 0, 0, w, h); const r = rng(3); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,190,205,.6)' : 'rgba(190,20,70,.35)'; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 5, 0, 7); g.fill(); } }) },
};
export const SLOP_SIDES = {
  moss: { bottom: 'slop:soil' }, path: { bottom: 'slop:soil' }, bed: { bottom: 'slop:soil' }, soil: { top: 'slop:moss' },
} as const;
