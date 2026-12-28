/**
 * Покрытия ядра. Белое — твёрдый пол, шахматка — «прозрачный фон», на котором ничего нет, но стоять можно;
 * чёрное с красными жилами — файрвол; цветное — воспоминания.
 */
import type { Skin } from '../../../world/skins/types';
import { brick as masonry, cloth, earth, metal, pixel, plaster, stone, type Crumb } from '../../../world/skins/crumbs';
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';
import { DESK } from '../../../../shared/story/levels/core/layout';
import { FAT, MONO, SANS, text } from './pal';

const line = (g: G, c: string, w: number, ...p: number[]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
/** Верх блока показывает холст вверх ногами: рисуем зеркально, чтобы идущий на север читал надписи. */
const floorArt = (w: number, h: number, draw: (g: G, w: number, h: number) => void) => canvasTexture(w, h, (g) => { g.translate(0, h); g.scale(1, -1); draw(g, w, h); });
const GLYPHS = '01{}[]<>/=;:+*#%&$ЖЩЫЪЯФ';
/** Строчки «кода»: серые чёрточки и знаки. */
function code(g: G, w: number, h: number, step: number, colors: string[], seed: number, size = step * 0.62) {
  const r = rng(seed); g.font = `700 ${size}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (let y = step / 2; y < h; y += step) { let x = 10 + Math.floor(r() * 5) * step; while (x < w - step * 2) { const n = 2 + Math.floor(r() * 7); g.fillStyle = colors[Math.floor(r() * colors.length)]; let s = ''; for (let i = 0; i < n; i++) s += GLYPHS[Math.floor(r() * GLYPHS.length)]; g.fillText(s, x, y); x += n * size * 0.62 + step * (0.5 + r() * 2.4); if (r() > 0.72) break; } }
}

/** Белая плита: метровая сетка, крестики в узлах, мелкие пометки. */
const white = () => floorArt(1024, 1024, (g, w, h) => {
  const n = 4, c = w / n, r = rng(4);
  fill(g, '#adb2c0', 0, 0, w, h);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = r(); fill(g, v > 0.8 ? '#9da3b2' : v > 0.5 ? '#b5bac7' : '#a9aebc', x * c, y * c, c, c); }
  blotches(g, w, h, 20, ['rgba(255,255,255,.14)', 'rgba(20,24,44,.08)'], 90, 260, 5);
  for (let i = 0; i < n; i++) { fill(g, 'rgba(24,27,40,.55)', i * c - 1.5, 0, 3, h); fill(g, 'rgba(24,27,40,.55)', 0, i * c - 1.5, w, 3); fill(g, 'rgba(255,255,255,.55)', i * c + 2, 0, 2, h); fill(g, 'rgba(255,255,255,.55)', 0, i * c + 2, w, 2); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [w, h]]) { const X = x * c + ox, Y = y * c + oy; fill(g, '#15161e', X - 13, Y - 2.5, 26, 5); fill(g, '#15161e', X - 2.5, Y - 13, 5, 26); }
  g.globalAlpha = 0.5; text(g, 'НЕТ ДАННЫХ', c * 1.5, c * 2.86, { size: 22, color: '#3a3f52', font: MONO, weight: 700 }); text(g, 'x: null', c * 3.4, c * 0.86, { size: 20, color: '#3a3f52', font: MONO, weight: 700 }); g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) fill(g, 'rgba(24,27,40,.6)', c * 2.12 + i * 5, c * 1.1, r() > 0.5 ? 3 : 1.6, 22);
  grain(g, w, h, 6);
});
/** Бок плиты: чёрный торец со строчками кода и белой кромкой сверху (повтор 1.2 м по высоте не читается). */
const slab = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#1a1c26', 0, 0, w, h); blotches(g, w, h, 16, ['rgba(120,130,170,.10)', 'rgba(0,0,8,.3)'], 80, 240, 8);
  code(g, w, h, 40, ['rgba(236,240,252,.5)', 'rgba(170,178,200,.32)', 'rgba(110,118,140,.34)', 'rgba(255,40,60,.6)'], 21);
  for (let i = 0; i < 4; i++) { fill(g, 'rgba(0,0,6,.7)', i * w / 4, 0, 4, h); fill(g, 'rgba(200,210,240,.16)', i * w / 4 + 4, 0, 2, h); fill(g, 'rgba(0,0,6,.6)', 0, i * h / 4, w, 4); fill(g, 'rgba(200,210,240,.2)', 0, i * h / 4 + 4, w, 2); }
  grain(g, w, h, 8);
});
const slabGlow = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#000', 0, 0, w, h); code(g, w, h, 40, ['rgba(150,160,190,.5)', 'rgba(90,96,120,.3)', 'rgba(0,0,0,0)', 'rgba(255,30,50,.9)'], 21); });
/** Незагруженный мост: чёрное стекло с пунктиром будущих блоков. */
const unlit = () => floorArt(512, 512, (g, w, h) => { fill(g, '#10121a', 0, 0, w, h); g.setLineDash([14, 12]); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { g.strokeStyle = 'rgba(190,200,226,.42)'; g.lineWidth = 3; g.strokeRect(i * 256 + 14, k * 256 + 14, 228, 228); } g.setLineDash([]); text(g, 'ЗАГРУЗКА…', 128, 128, { size: 26, color: 'rgba(190,200,226,.4)', font: MONO, weight: 700 }); text(g, 'ЗАГРУЗКА…', 384, 384, { size: 26, color: 'rgba(190,200,226,.4)', font: MONO, weight: 700 }); grain(g, w, h, 6); });
/** «Прозрачный фон»: шахматка из графического редактора. */
const grid = () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#d5d8e1', 0, 0, w, h); fill(g, '#9aa0b0', 0, 0, w / 2, h / 2); fill(g, '#9aa0b0', w / 2, h / 2, w / 2, h / 2); for (const [x, y] of [[0, 0], [128, 128], [128, 0], [0, 128]]) { g.strokeStyle = 'rgba(20,22,34,.22)'; g.lineWidth = 3; g.strokeRect(x, y, 128, 128); } grain(g, w, h, 6); });

/** Пол файрвола: чёрный лак с красными дорожками тока. */
const TRACES: readonly (readonly number[])[] = [[0, 180, 300, 180, 380, 260, 380, 520, 520, 660, 1024, 660], [180, 0, 180, 120, 280, 220, 280, 760, 180, 860, 180, 1024], [640, 0, 640, 300, 720, 380, 1024, 380], [0, 900, 420, 900, 560, 760, 860, 760, 940, 840, 940, 1024], [760, 180, 1024, 180], [0, 520, 120, 520, 200, 600]];
const traces = (g: G, c: string, w: number, glow: number) => { g.lineJoin = 'miter'; g.shadowColor = c; g.shadowBlur = glow; for (const t of TRACES) line(g, c, w, ...t); for (const [x, y] of [[380, 420], [640, 220], [280, 560], [860, 760], [760, 180], [200, 600]]) { g.beginPath(); g.arc(x, y, w * 2.2, 0, 7); g.fillStyle = c; g.fill(); } g.shadowBlur = 0; };
const dark = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#262835', 0, 0, w, h); const c = w / 4, r = rng(9); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) fill(g, ['#232531', '#2a2d3a', '#272a37'][Math.floor(r() * 3)], x * c + 3, y * c + 3, c - 6, c - 6);
  blotches(g, w, h, 20, ['rgba(150,160,200,.09)', 'rgba(0,0,8,.25)'], 80, 240, 13); traces(g, '#0a0b10', 13, 0); traces(g, '#c8172c', 5, 0); grain(g, w, h, 7);
});
const darkGlow = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#000', 0, 0, w, h); traces(g, '#ff2138', 4, 22); });
/** Кирпич файрвола: чёрный, а в швах — жар. */
const bricks = (g: G, w: number, h: number, put: (x: number, y: number, bw: number, bh: number, v: number) => void) => { const nx = 6, ny = 14, r = rng(17), bw = w / nx, bh = h / ny; for (let y = 0; y < ny; y++) for (let x = -1; x < nx; x++) { const s = rng(((x + nx) % nx) * 71 + y * 913 + 5); s(); put(x * bw + (y % 2 ? bw / 2 : 0), y * bh, bw, bh, s()); } void r; };
const brick = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#7a1420', 0, 0, w, h);
  bricks(g, w, h, (x, y, bw, bh, v) => { for (const ox of [0, w]) { g.fillStyle = ['#262836', '#2f3242', '#20222e', '#363a4b'][Math.floor(v * 4)]; g.beginPath(); g.roundRect(x + ox + 5, y + 5, bw - 10, bh - 10, 7); g.fill(); fill(g, 'rgba(230,236,255,.16)', x + ox + 10, y + 6, bw - 20, 4); fill(g, 'rgba(0,0,8,.4)', x + ox + 10, y + bh - 11, bw - 20, 5); } });
  blotches(g, w, h, 14, ['rgba(255,60,60,.08)', 'rgba(0,0,10,.25)'], 80, 220, 19); grain(g, w, h, 10);
});
const brickGlow = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#d81a2c', 0, 0, w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(0.6, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); bricks(g, w, h, (x, y, bw, bh) => { for (const ox of [0, w]) { g.fillStyle = '#000'; g.beginPath(); g.roundRect(x + ox + 4, y + 4, bw - 8, bh - 8, 7); g.fill(); } }); });

/** Лист протокола: пол переговорной. */
const paper = () => floorArt(1024, 1024, (g, w, h) => {
  fill(g, '#b4b8c5', 0, 0, w, h); blotches(g, w, h, 14, ['rgba(255,255,255,.2)', 'rgba(30,34,60,.06)'], 100, 280, 23);
  for (let i = 0; i < 16; i++) fill(g, 'rgba(60,70,110,.24)', 0, i * 64 + 58, w, 3); fill(g, 'rgba(255,33,56,.5)', 92, 0, 4, h);
  const L = ['ПРОТОКОЛ № 000001', 'Присутствовали: директор.', 'Отсутствовали: остальные.', 'Слушали: директора.', 'Возражали: (стёрто)', 'Постановили: уволить.', 'Премию: отменить.', 'Отмену премии: оставить.', 'Чай: был. Больше нет.', 'Следующая встреча: вчера.', 'Ответственный: никто.', 'Срок: уже.'];
  L.forEach((s, i) => text(g, s, 120, i * 64 + 100, { size: i ? 38 : 48, color: i === 5 ? 'rgba(200,16,36,.85)' : 'rgba(24,27,40,.72)', align: 'left', font: i ? SANS : FAT, weight: i ? 700 : 900, max: w - 150 }));
  grain(g, w, h, 6);
});
/** Красная дорожка с узором из курсоров. */
const carpet = () => floorArt(512, 512, (g, w, h) => { fill(g, '#b3152a', 0, 0, w, h); for (let i = 0; i < 64; i++) fill(g, i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(30,0,8,.08)', 0, i * 8, w, 8); for (const [x, y] of [[128, 128], [384, 384]]) { g.save(); g.translate(x, y); g.fillStyle = '#7a0a1a'; g.beginPath(); for (const [a, b] of [[-30, -60], [-30, 50], [-4, 26], [14, 66], [34, 58], [16, 18], [50, 18]]) g.lineTo(a, b); g.fill(); g.strokeStyle = 'rgba(255,220,225,.5)'; g.lineWidth = 5; g.closePath(); g.stroke(); g.restore(); } grain(g, w, h, 14); });
/** Чёрный лак стола совещаний. */
const table = () => canvasTexture(1024, 512, (g, w, h) => { fill(g, '#20222d', 0, 0, w, h); const r = rng(3); for (let i = 0; i < 60; i++) { const y = r() * h; line(g, r() > 0.5 ? 'rgba(160,170,200,.08)' : 'rgba(0,0,6,.3)', 2 + r() * 5, ...Array.from({ length: 17 }, (_, k) => [(k / 16) * w, y + Math.sin((k / 16) * 6.283 + i) * 7]).flat()); } g.strokeStyle = '#ff2138'; g.lineWidth = 6; g.strokeRect(0, 22, w, h - 44); grain(g, w, h, 5); });
const tableGlow = () => canvasTexture(1024, 512, (g, w, h) => { fill(g, '#000', 0, 0, w, h); g.strokeStyle = '#c01426'; g.lineWidth = 5; g.strokeRect(0, 22, w, h - 44); });

/** Рабочий стол исполина: чёрно-белые холмы с заставки, сетка значков, панель задач. Рисунок привязан к миру: повтор равен размеру стола. */
export const DESK_W = DESK.x1 - DESK.x0, DESK_H = DESK.z1 - DESK.z0;
const wallpaper = () => canvasTexture(2048, Math.round((2048 * DESK_H) / DESK_W), (g, w, h) => {
  // Начало повтора — в мировом нуле, а не в углу стола; север стола — верх картинки, поэтому сцена ещё и перевёрнута.
  const m = w / DESK_W, ox = (((DESK.x0 / DESK_W) % 1) + 1) % 1 * w, oy = h - (((DESK.z0 / DESK_H) % 1) + 1) % 1 * h;
  const scene = (X: number, Y: number) => {
    g.save(); g.translate(X, Y); g.scale(1, -1); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    const s = g.createLinearGradient(0, 0, 0, h * 0.6); s.addColorStop(0, '#8f96a8'); s.addColorStop(1, '#d3d7e1'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    const r = rng(6);
    for (let i = 0; i < 11; i++) { const x = r() * w, y = h * (0.06 + r() * 0.34), k = 0.6 + r(); g.fillStyle = 'rgba(246,248,253,.62)'; for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + (j - 3) * 44 * k, y + Math.sin(j * 2.1) * 12 * k, 62 * k, 24 * k, 0, 0, 7); g.fill(); } }
    for (const [c, a, b, q] of [['#a3a9b8', 0.52, 0.09, 1.2], ['#8a90a0', 0.62, 0.12, 2.1], ['#6f7585', 0.76, 0.1, 0.4]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * (a + b * Math.sin(x / w * 4.4 + q))); g.lineTo(w, h); g.fill(); }
    for (let i = 0; i < 700; i++) { const x = r() * w, y = h * (0.66 + r() * 0.34); line(g, r() > 0.5 ? 'rgba(220,226,240,.25)' : 'rgba(24,27,40,.2)', 2, x, y, x + 4, y - 12 - r() * 14); }
    // Сетка в метр: по ней видно, как быстро бежит красная черта.
    for (let i = 1; i < DESK_W; i++) fill(g, 'rgba(18,20,30,.16)', i * m, 0, 2, h); for (let i = 1; i < DESK_H; i++) fill(g, 'rgba(18,20,30,.16)', 0, i * m, w, 2);
    fill(g, '#171923', 0, 0, w, m * 1.1); fill(g, '#ff2138', 0, m * 1.1, w, 6); text(g, '23:59', w - m * 1.4, m * 0.56, { size: m * 0.6, color: '#fff', font: MONO, weight: 800 }); text(g, 'ГигаЧё ОС · лицензия принадлежит вам, вы принадлежите нам', w / 2, m * 0.56, { size: m * 0.36, color: '#a4a9b8', font: SANS, weight: 700 });
    fill(g, 'rgba(18,20,34,.2)', 0, m * 1.2, w, h); g.restore();
  };
  for (const dx of [-w, 0]) for (const dy of [0, h]) scene(ox + dx, oy + dy);
  grain(g, w, h, 6);
});
const taskbar = () => canvasTexture(512, 256, (g, w, h) => { fill(g, '#232633', 0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = i ? '#323747' : '#c8172c'; g.beginPath(); g.roundRect(i * 128 + 8, 60, 112, 130, 12); g.fill(); text(g, ['ПУСК', 'вы.exe', 'корзина', 'пасьянс'][i], i * 128 + 64, 126, { size: 30, color: '#fff', max: 98 }); } fill(g, 'rgba(255,255,255,.3)', 0, 0, w, 6); grain(g, w, h, 6); });
const chassis = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#2a2d3a', 0, 0, w, h); for (let i = 0; i < 64; i++) fill(g, i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,10,.06)', 0, i * 8, w, 8); blotches(g, w, h, 10, ['rgba(190,200,230,.1)', 'rgba(0,0,8,.2)'], 60, 160, 4); fill(g, 'rgba(0,0,6,.5)', 0, 0, w, 4); grain(g, w, h, 7); });

// ───────────── воспоминания ─────────────
const gloss = (base: string, a: string, b: string, n = 2) => () => canvasTexture(512, 512, (g, w, h) => { fill(g, base, 0, 0, w, h); const c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if ((x + y) % 2) fill(g, a, x * c, y * c, c, c); g.strokeStyle = b; g.lineWidth = 4; g.strokeRect(x * c + 2, y * c + 2, c - 4, c - 4); fill(g, 'rgba(255,255,255,.35)', x * c + 6, y * c + 6, c - 12, 4); } blotches(g, w, h, 8, ['rgba(255,255,255,.14)', 'rgba(80,20,60,.06)'], 60, 170, 6); grain(g, w, h, 5); });
/** Стена эйчаров, которую забывают: кое-где рисунок осыпался в шахматку. */
const pink = () => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / 3.6, y = (v: number) => h - v * m; fill(g, '#ffb3cf', 0, 0, w, h); fill(g, '#ff8fb8', 0, y(1.1), w, 1.1 * m); fill(g, '#fff0dc', 0, y(1.22), w, 0.12 * m); fill(g, '#8fe8cf', 0, y(1.28), w, 0.05 * m); fill(g, '#e0608f', 0, y(0.14), w, 0.14 * m);
  g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const X = (i + 0.5) * w / 4, Y = y(2.3); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 12; g.beginPath(); g.arc(X, Y, 56, 0.3, 2.84); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(X + s * 24, Y - 20, 9, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); } }
  const r = rng(12), c = 32; for (let i = 0; i < 90; i++) { const X = Math.floor(r() * 32) * c, Y = Math.floor(r() * r() * 32) * c; fill(g, (X + Y) / c % 2 ? '#d5d8e1' : '#9aa0b0', X, Y, c, c); }
  grain(g, w, h, 7);
});
const moss = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#7fcf3a', 0, 0, w, h); blotches(g, w, h, 60, ['rgba(190,255,90,.3)', 'rgba(20,110,90,.24)', 'rgba(255,90,200,.12)'], 40, 170, 41); const r = rng(8); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h; line(g, ['rgba(220,255,120,.55)', 'rgba(20,90,60,.45)', 'rgba(255,120,210,.5)'][i % 7 === 0 ? 2 : i % 2], 2.4, x, y, x + (r() - 0.5) * 9, y - 6 - r() * 12); } const c = 32; for (let i = 0; i < 40; i++) { const X = Math.floor(r() * 32) * c, Y = Math.floor(r() * 32) * c; fill(g, ['rgba(255,79,192,.6)', 'rgba(34,226,245,.5)', 'rgba(255,255,255,.4)'][i % 3], X, Y, c, c); } grain(g, w, h, 8); });
const soil = () => canvasTexture(512, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#d8558a'); q.addColorStop(0.5, '#8a3ff0'); q.addColorStop(1, '#d8558a'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) line(g, 'rgba(255,190,90,.4)', 9, ...Array.from({ length: 17 }, (_, k) => [(k / 16) * w, i * 64 + 20 + Math.sin((k / 16) * 6.283 * 2 + i) * 14]).flat()); grain(g, w, h, 9); });
const roof = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#6f83c4', 0, 0, w, h); for (let i = 0; i < 4; i++) { fill(g, 'rgba(14,20,70,.5)', i * w / 4, 0, 7, h); fill(g, 'rgba(235,244,255,.5)', i * w / 4 + 7, 0, 4, h); } blotches(g, w, h, 46, ['rgba(236,245,255,.62)', 'rgba(210,228,255,.4)', 'rgba(30,40,110,.14)'], 40, 190, 27); const r = rng(5); for (let i = 0; i < 28; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = 'rgba(20,26,80,.5)'; g.fill(); } grain(g, w, h, 8); });
const hull = () => canvasTexture(1024, 1024, (g, w, h) => { const m = h / 4; fill(g, '#c23a44', 0, 0, w, h); for (let i = 0; i < 16; i++) { fill(g, 'rgba(40,4,20,.3)', i * 64, 0, 14, h); fill(g, 'rgba(255,220,200,.18)', i * 64 + 14, 0, 6, h); } for (const y of [0.6, 2.6]) { fill(g, '#ffc928', 0, y * m, w, 0.16 * m); fill(g, 'rgba(60,20,0,.4)', 0, (y + 0.16) * m, w, 5); } text(g, 'РЕЛИЗ', w * 0.27, 1.6 * m, { size: 150, color: 'rgba(255,240,220,.85)' }); text(g, 'РЕЛИЗ', w * 0.77, 1.6 * m, { size: 150, color: 'rgba(255,240,220,.85)' }); blotches(g, w, h, 18, ['rgba(255,240,230,.12)', 'rgba(30,0,20,.2)'], 60, 190, 7); grain(g, w, h, 9); });
const marble = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#f4e7d6', 0, 0, w, h); const n = 2, c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) fill(g, (x + y) % 2 ? '#fff3e4' : '#ecd9c6', x * c, y * c, c, c); const r = rng(15); for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h; g.strokeStyle = i % 4 ? 'rgba(190,130,150,.24)' : 'rgba(214,160,70,.6)'; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.35) * 110; y += (r() - 0.5) * 110; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < n; i++) { fill(g, '#d9a441', i * c - 4, 0, 8, h); fill(g, '#d9a441', 0, i * c - 4, w, 8); } grain(g, w, h, 5); });

/** Кирпич файрвола горит изнутри: под чёрной коркой жар, глубже — пламя. Ряд и длина — как в рисунке brick. */
const HOT: Crumb = { ...masonry(['#262836', '#363a4b', '#ff3a2c'], 0.5, 0.25), under: ['#ffb03a', '#ff4a2c'] };

export const CORE_SKINS: Record<string, Skin> = {
  white: { crumb: pixel(['#adb2c0', '#ffffff', '#15161e'], 0.05, ['#15161e', '#ff2138']), u: 4, v: 4, rough: 0.34, map: white }, slab: { crumb: pixel(['#1a1c26', '#ecf0fc', '#ff2138'], 0.05, ['#ecf0fc', '#ff2138']), u: 4, v: 4, rough: 0.42, map: slab, glowMap: slabGlow, glow: 0.9 }, unlit: { crumb: pixel(['#10121a', '#bec8e2'], 0.05, ['#bec8e2', '#ff2138']), u: 4, v: 4, rough: 0.14, map: unlit }, grid: { crumb: pixel(['#d5d8e1', '#9aa0b0'], 0.05, ['#15161e', '#ff2138']), u: 1, v: 1, rough: 0.5, map: grid },
  dark: { crumb: pixel(['#262835', '#4a5068', '#ff2138'], 0.05, ['#ff2138', '#0a0b10']), u: 5, v: 5, rough: 0.16, map: dark, glowMap: darkGlow, glow: 1.5 }, brick: { crumb: HOT, u: 3, v: 3.5, rough: 0.6, map: brick, glowMap: brickGlow, glow: 1.25 },
  carpet: { crumb: cloth(['#b3152a', '#7a0a1a'], ['#e8c8c8', '#3a0a12']), u: 1.6, v: 1.6, rough: 0.9, flat: true, map: carpet }, paper: { crumb: cloth(['#b4b8c5', '#f3f5fa'], ['#f3f5fa', '#15161e'], { extra: 'paper' }), u: 8, v: 8, rough: 0.55, map: paper }, table: { crumb: pixel(['#20222d', '#f3f5fa', '#ff2138'], 0.05, ['#f3f5fa', '#ff2138']), u: 6, v: 4, rough: 0.12, map: table, glowMap: tableGlow, glow: 1.2 },
  desk: { crumb: pixel(['#a3a9b8', '#d3d7e1', '#171923'], 0.05, ['#171923', '#ff2138']), u: DESK_W, v: DESK_H, rough: 0.3, map: wallpaper }, taskbar: { crumb: pixel(['#232633', '#ffffff', '#c8172c'], 0.05, ['#ffffff', '#c8172c'], { extra: 'key' }), u: 5.4, v: 1.4, rough: 0.4, map: taskbar }, case: { crumb: metal(['#2a2d3a', '#4a4f62'], '#a4a9b8', { extra: 'key' }), u: 2, v: 2, rough: 0.34, metal: 0.4, map: chassis },
  mint: { crumb: plaster(['#8fe8cf', '#b8f5e2'], '#e8798f'), u: 2, v: 2, rough: 0.22, map: gloss('#8fe8cf', '#b8f5e2', 'rgba(20,110,90,.35)') }, pink: { crumb: plaster(['#ff9cbf', '#ffd6e2'], '#e8798f'), u: 4, v: 3.6, rough: 0.6, map: pink }, pinkTrim: { crumb: plaster(['#ff5f9e', '#ff7db0'], '#e8798f'), u: 1, v: 1, rough: 0.24, map: gloss('#ff5f9e', '#ff7db0', 'rgba(120,10,60,.4)', 1) },
  moss: { crumb: earth(['#b03a94', '#ff8a5a', '#7a2f9a'], ['#8f2f9f', '#5a248a']), u: 3, v: 1.6, rough: 0.9, flat: true, map: soil }, mossTop: { crumb: earth(['#8fdc3a', '#3fae5a'], ['#8f2f9f', '#5a248a'], { extra: 'petal' }), u: 5, v: 5, rough: 1, flat: true, map: moss },
  roof: { crumb: earth(['#ffffff', '#dbe9ff'], ['#c9dafc', '#6a7494'], { extra: 'snow' }), u: 4, v: 4, rough: 0.5, map: roof }, hull: { crumb: metal(['#c23a44', '#ffc928']), u: 8, v: 4, rough: 0.45, map: hull }, marble: { crumb: stone(['#f0dfbd', '#fff8e6', '#c9a06a'], ['#fff4dc', '#b98a54']), u: 3, v: 3, rough: 0.2, map: marble },
};
/** Верх плит: белый; у боков плит — код. */
export const CORE_SIDES = {
  white: { bottom: 'core:slab' }, slab: { top: 'core:white', bottom: 'core:slab' }, moss: { top: 'core:mossTop' }, brick: { top: 'core:slab' }, taskbar: { top: 'core:case' }, pink: { top: 'core:pinkTrim' }, hull: { top: 'core:roof' }, desk: { bottom: 'core:slab' }, table: { bottom: 'core:slab' },
} as const;
