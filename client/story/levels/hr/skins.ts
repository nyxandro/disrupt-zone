/**
 * Отделка этажей HR: пастельный ретрофутуризм. Стены нарисованы ярусом 5 м — рисунок привязан к мировой высоте,
 * поэтому плинтус, поручень и неон ложатся на свои места на каждом этаже. Надписей здесь нет: на половине граней они зеркальные.
 */
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';
import type { Skin } from '../../../world/skins/types';
import { cloth, concrete, earth, gold, metal, plaster, stone, tile, wood } from '../../../world/skins/crumbs';

const disc = (g: G, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g: G, c: string, x: number, y: number, r: number, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const grad = (g: G, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) q.addColorStop(k, c); return q; };
/** Улыбка — герб этажа: две точки и дуга. */
export function smile(g: G, x: number, y: number, r: number, c: string, w = r * 0.16) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + r * 0.05, r * 0.56, 0.35, Math.PI - 0.35); g.stroke();
  disc(g, c, x - r * 0.32, y - r * 0.28, w * 0.95); disc(g, c, x + r * 0.32, y - r * 0.28, w * 0.95);
}

// ───────────────────────── Стены ─────────────────────────
interface Paint { base: string; deep: string; low: string; lowDark: string; rail: string; neon: string; arch: string; mark: string }
const H = 5;
/** Ярус: плинтус, вагонка до пояса, поручень с неоном, арки-ниши и волнистый карниз. */
const storey = (p: Paint) => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / H, y = (v: number) => h - v * m;
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, p.base], [0.55, p.base], [1, p.deep]]); g.fillRect(0, 0, w, h);
  blotches(g, w, h, 18, ['rgba(255,255,255,.10)', 'rgba(80,30,90,.045)'], 120, 320, 7);
  // Арки: по две на повтор, с тенью внутри и бликом по кромке.
  for (let i = 0; i < 2; i++) {
    const cx = (i + 0.5) * w * 0.5, R = 1.02 * m, top = y(4.25), bot = y(1.42), path = (k: number) => { g.beginPath(); g.moveTo(cx - R + k, bot - k); g.lineTo(cx - R + k, top + R); g.arc(cx, top + R, R - k, Math.PI, 0); g.lineTo(cx + R - k, bot - k); g.closePath(); };
    path(0); g.fillStyle = grad(g, cx - R, top, cx + R, bot, [[0, 'rgba(90,30,100,.16)'], [0.35, 'rgba(255,255,255,.05)'], [1, 'rgba(255,255,255,.20)']]); g.fill();
    path(0); g.strokeStyle = p.arch; g.lineWidth = 9; g.stroke(); path(9); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 3; g.stroke();
    path(24); g.strokeStyle = p.mark; g.lineWidth = 3; g.stroke();
    if (i === 0) { ring(g, p.mark, cx, y(3.02), 0.34 * m, 6); smile(g, cx, y(3.02), 0.27 * m, p.mark, 9); }
    else for (const q of [-1, 0, 1]) disc(g, p.mark, cx + q * 44, y(3.02), q ? 9 : 13);
  }
  // Вагонка.
  g.fillStyle = p.low; g.fillRect(0, y(1.12), w, 1.12 * m);
  const n = 20, c = w / n;
  for (let i = 0; i < n; i++) { g.fillStyle = grad(g, i * c, 0, (i + 1) * c, 0, [[0, 'rgba(60,20,70,.20)'], [0.12, 'rgba(255,255,255,.35)'], [0.4, 'rgba(255,255,255,0)'], [0.88, 'rgba(60,20,70,.06)'], [1, 'rgba(60,20,70,.18)']]); g.fillRect(i * c, y(1.12), c, 1.12 * m); }
  // Поручень, неон, плинтус.
  g.fillStyle = grad(g, 0, y(1.24), 0, y(1.08), [[0, '#ffffff'], [0.4, p.rail], [1, p.lowDark]]); g.fillRect(0, y(1.24), w, 0.16 * m); fill(g, 'rgba(50,16,60,.30)', 0, y(1.08), w, 5);
  fill(g, p.neon, 0, y(1.335), w, 0.055 * m); fill(g, 'rgba(255,255,255,.8)', 0, y(1.318), w, 3);
  g.fillStyle = grad(g, 0, y(0.2), 0, h, [[0, p.lowDark], [0.25, p.rail], [1, p.lowDark]]); g.fillRect(0, y(0.2), w, 0.2 * m); fill(g, 'rgba(255,255,255,.6)', 0, y(0.2), w, 3);
  // Карниз фестонами.
  g.fillStyle = grad(g, 0, 0, 0, 0.42 * m, [[0, '#ffffff'], [0.7, p.rail], [1, p.lowDark]]); g.fillRect(0, 0, w, 0.24 * m);
  const s = w / 16; for (let i = 0; i < 16; i++) { disc(g, 'rgba(70,24,84,.18)', (i + 0.5) * s, 0.25 * m + 5, s * 0.5); disc(g, p.rail, (i + 0.5) * s, 0.24 * m, s * 0.48); disc(g, 'rgba(255,255,255,.65)', (i + 0.5) * s, 0.21 * m, s * 0.34); }
  fill(g, p.arch, 0, 0, w, 0.05 * m);
  grain(g, w, h, 5);
});
const storeyGlow = (c: string) => canvasTexture(16, 1024, (g, w, h) => {
  const m = h / H, y = h - 1.31 * m; fill(g, '#000', 0, 0, w, h);
  g.globalAlpha = 0.24; g.fillStyle = grad(g, 0, y - 46, 0, y + 40, [[0, '#000'], [0.5, c], [1, '#000']]); g.fillRect(0, y - 46, w, 86); g.globalAlpha = 1; fill(g, c, 0, y - 5, w, 10);
});
const PINK: Paint = { base: '#ffc4d8', deep: '#ffb0cb', low: '#fff0e4', lowDark: '#e58fb4', rail: '#ffe6ee', neon: '#ff5fa2', arch: '#f48db4', mark: 'rgba(236,104,156,.55)' };
const MINT: Paint = { base: '#b6eedd', deep: '#98e0cb', low: '#fff3e6', lowDark: '#5cbba4', rail: '#e6fbf4', neon: '#35e0b8', arch: '#64c9b0', mark: 'rgba(40,160,134,.5)' };

/** Каннелюры: высокие стены выше первого яруса. */
const flutes = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#ffe9dc', 0, 0, w, h); const n = 16, c = w / n;
  for (let i = 0; i < n; i++) { g.fillStyle = grad(g, i * c, 0, (i + 1) * c, 0, [[0, 'rgba(150,70,130,.34)'], [0.16, 'rgba(180,100,150,.10)'], [0.5, 'rgba(255,255,255,.55)'], [0.84, 'rgba(180,100,150,.08)'], [1, 'rgba(150,70,130,.30)']]); g.fillRect(i * c, 0, c, h); }
  for (const [y0, a] of [[0, 40], [h - 34, 34]] as const) { g.fillStyle = grad(g, 0, y0, 0, y0 + a, [[0, '#ffffff'], [0.5, '#ffc9dc'], [1, '#d983ab']]); g.fillRect(0, y0, w, a); }
  fill(g, '#ff86b6', 0, 46, w, 7); blotches(g, w, h, 12, ['rgba(255,150,190,.10)', 'rgba(120,220,200,.08)'], 160, 380, 15); grain(g, w, h, 5);
});
const flutesGlow = () => canvasTexture(16, 1024, (g, w, h) => { fill(g, '#000', 0, 0, w, h); g.globalAlpha = 0.25; g.fillStyle = grad(g, 0, 22, 0, 78, [[0, '#000'], [0.5, '#ff5fa2'], [1, '#000']]); g.fillRect(0, 22, w, 56); g.globalAlpha = 1; fill(g, '#ff6fae', 0, 46, w, 7); });

// ───────────────────────── Полы ─────────────────────────
/** Глянцевая клетка по метру; изредка плитка с улыбкой. */
const check = () => canvasTexture(1024, 1024, (g, w, h) => {
  const n = 4, c = w / n, r = rng(17);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const odd = (x + y) % 2, tone = r(); fill(g, odd ? (tone > 0.5 ? '#9ee3cf' : '#93dcc6') : tone > 0.5 ? '#fff1e4' : '#fdeadb', x * c, y * c, c, c);
    g.fillStyle = grad(g, x * c, y * c, (x + 1) * c, (y + 1) * c, [[0, 'rgba(255,255,255,.34)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(110,40,110,.09)']]); g.fillRect(x * c, y * c, c, c);
    for (let i = 0; i < 9; i++) { g.strokeStyle = odd ? 'rgba(255,255,255,.28)' : 'rgba(240,150,180,.22)'; g.lineWidth = 1 + r() * 3; const px = x * c + 14 + r() * (c - 110), py = y * c + 14 + r() * (c - 60); g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + 30, py + r() * 40, px + 60, py - 10 + r() * 30, px + 90, py + r() * 40); g.stroke(); }
    if ((x === 1 && y === 1) || (x === 3 && y === 2)) { ring(g, odd ? 'rgba(255,255,255,.75)' : 'rgba(255,120,170,.75)', (x + 0.5) * c, (y + 0.5) * c, 74, 9); smile(g, (x + 0.5) * c, (y + 0.5) * c, 58, odd ? 'rgba(255,255,255,.85)' : 'rgba(255,120,170,.85)', 11); }
  }
  for (let i = 0; i <= n; i++) { fill(g, 'rgba(190,110,160,.55)', i * c - 2, 0, 4, h); fill(g, 'rgba(190,110,160,.55)', 0, i * c - 2, w, 4); }
  grain(g, w, h, 4);
});
/** Терраццо: розовая заливка с цветной крошкой и латунными швами через 2 м. */
const terrazzo = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#ffd9dc', 0, 0, w, h); blotches(g, w, h, 20, ['rgba(255,255,255,.20)', 'rgba(255,150,170,.12)'], 90, 260, 4);
  const r = rng(91), cs = ['#ff8fae', '#8fdcc6', '#fff7ec', '#c6a8ee', '#ffb98a', '#b0496e', '#6fbfa9'];
  for (let i = 0; i < 1500; i++) { const x = 8 + r() * (w - 16), y = 8 + r() * (h - 16), s = 2 + r() ** 2 * 11, a = r() * 6; g.fillStyle = cs[Math.floor(r() * cs.length)]; g.globalAlpha = 0.72; g.beginPath(); for (let k = 0; k < 5; k++) { const q = a + (k / 5) * 6.283, d = s * (0.6 + r() * 0.6); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.8); } g.fill(); }
  g.globalAlpha = 1; for (const p of [0, 512]) for (const [a, b, c, d] of [[p, 0, 6, h], [0, p, w, 6]]) { fill(g, '#d99a5a', a, b, c, d); fill(g, 'rgba(255,240,190,.7)', a, b, c === 6 ? 2 : c, d === 6 ? 2 : d); }
  grain(g, w, h, 5);
});
/** Ковровая дорожка: малиновый ворс, улыбки в шахматном порядке, светлая кромка узора. */
const runner = (base: string, dark: string, mark: string, spark: string) => () => canvasTexture(512, 512, (g, w, h) => {
  fill(g, base, 0, 0, w, h); for (let i = 0; i < 64; i++) fill(g, i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(40,0,40,.05)', 0, i * 8, w, 8);
  for (const [x, y] of [[128, 128], [384, 384]]) { ring(g, mark, x, y, 58, 9); smile(g, x, y, 46, mark, 9); }
  for (const [x, y] of [[384, 128], [128, 384]]) { g.save(); g.translate(x, y); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4); g.fillStyle = k % 2 ? spark : mark; g.beginPath(); g.ellipse(0, 0, 46, 8, 0, 0, 7); g.fill(); } g.restore(); }
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [512, 0], [0, 512], [512, 512], [256, 512], [512, 256]]) { disc(g, dark, x, y, 16); disc(g, spark, x, y, 8); }
  grain(g, w, h, 26);
});

// ───────────────────────── Потолок ─────────────────────────
const ORBS = [[0.25, 0.25, 0.115], [0.75, 0.75, 0.115], [0.75, 0.25, 0.05], [0.25, 0.75, 0.05]] as const;
const ceil = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#fff0e4', 0, 0, w, h);
  for (const [x, y, r] of ORBS) { const X = x * w, Y = y * h, R = r * w; for (const [k, c] of [[1.9, 'rgba(255,170,200,.35)'], [1.62, '#ffe3ec'], [1.34, '#ffc2d8'], [1.14, '#ffffff']] as const) disc(g, c, X, Y, R * k); disc(g, '#fff6e4', X, Y, R); }
  for (const p of [0, 512]) { fill(g, 'rgba(200,110,150,.38)', p - 3, 0, 6, h); fill(g, 'rgba(200,110,150,.38)', 0, p - 3, w, 6); }
  fill(g, 'rgba(200,110,150,.38)', w - 3, 0, 3, h); fill(g, 'rgba(200,110,150,.38)', 0, h - 3, w, 3); grain(g, w, h, 5);
});
const ceilGlow = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (const [x, y, r] of ORBS) { const q = g.createRadialGradient(x * w, y * h, r * w * 0.8, x * w, y * h, r * w * 1.9); q.addColorStop(0, 'rgba(255,214,190,.35)'); q.addColorStop(1, 'rgba(255,190,200,0)'); g.fillStyle = q; g.fillRect((x - r * 2) * w, (y - r * 2) * h, r * 4 * w, r * 4 * h); disc(g, '#fff0d8', x * w, y * h, r * w); } });

// ───────────────────────── Мебельные и технические ─────────────────────────
/** Кадровые шкафы: ящики 62×45 см с ручкой и биркой, кое-где торчит бумага. */
const archive = () => canvasTexture(1024, 768, (g, w, h) => {
  const nx = 4, ny = 4, cx = w / nx, cy = h / ny, r = rng(53); fill(g, '#7b4a86', 0, 0, w, h);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const px = x * cx + 7, py = y * cy + 7, pw = cx - 14, ph = cy - 14, tone = ['#ff9cbf', '#ffa9c8', '#f78fb4', '#8fdac6'][Math.floor(r() * 3.35)];
    rr(g, px, py + 5, pw, ph, 16); g.fillStyle = 'rgba(40,10,50,.45)'; g.fill(); rr(g, px, py, pw, ph, 16); g.fillStyle = grad(g, 0, py, 0, py + ph, [[0, '#ffffff'], [0.07, tone], [0.8, tone], [1, '#b3587f']]); g.fill();
    rr(g, px + pw * 0.24, py + 22, pw * 0.52, 44, 7); g.fillStyle = '#fff8ee'; g.fill(); g.strokeStyle = '#8a4a78'; g.lineWidth = 4; g.stroke(); fill(g, 'rgba(120,70,110,.65)', px + pw * 0.3, py + 34, pw * (0.18 + r() * 0.22), 6); fill(g, 'rgba(120,70,110,.4)', px + pw * 0.3, py + 47, pw * (0.12 + r() * 0.24), 5);
    rr(g, px + pw * 0.3, py + 96, pw * 0.4, 24, 12); g.fillStyle = 'rgba(70,20,70,.5)'; g.fill(); rr(g, px + pw * 0.3, py + 90, pw * 0.4, 22, 11); g.fillStyle = grad(g, 0, py + 90, 0, py + 112, [[0, '#fff3c4'], [0.5, '#ffc65a'], [1, '#a5662a']]); g.fill();
    if (r() > 0.66) { g.save(); g.translate(px + pw * (0.2 + r() * 0.5), py + 4); g.rotate((r() - 0.5) * 0.3); fill(g, '#fffdf6', 0, -12, 54, 20); fill(g, 'rgba(220,60,90,.8)', 9, -6, 30, 4); g.restore(); }
  }
  grain(g, w, h, 5);
});
/** Стенка шахты: тёмная слива, рёбра и светящиеся отметки глубины. */
const shaft = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#4d2c62', 0, 0, w, h); blotches(g, w, h, 20, ['rgba(255,140,190,.10)', 'rgba(20,4,40,.25)'], 100, 300, 21);
  for (let i = 0; i < 8; i++) { const x = (i * w) / 8; g.fillStyle = grad(g, x, 0, x + 40, 0, [[0, 'rgba(18,4,34,.6)'], [0.5, 'rgba(255,170,210,.22)'], [1, 'rgba(18,4,34,.35)']]); g.fillRect(x, 0, 40, h); }
  for (const y of [0, h / 2]) { fill(g, '#2f173f', 0, y, w, 54); fill(g, '#ff6aa8', 0, y + 24, w, 8); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffd9e6' : '#ff5d9c'; g.beginPath(); g.moveTo(i * 64, y + 90); g.lineTo(i * 64 + 32, y + 90); g.lineTo(i * 64 + 64, y + 66); g.lineTo(i * 64 + 32, y + 66); g.fill(); } }
  grain(g, w, h, 9);
});
const shaftGlow = () => canvasTexture(16, 512, (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (const y of [0, h / 2]) { g.globalAlpha = 0.3; fill(g, '#ff4f96', 0, y + 4, w, 24); g.globalAlpha = 1; fill(g, '#ff74b0', 0, y + 12, w, 4); } });
const hazard = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#fff4ea', 0, 0, w, h); g.fillStyle = '#ff4b86'; for (let i = -2; i < 5; i++) { g.beginPath(); g.moveTo(i * 256, h); g.lineTo(i * 256 + 128, h); g.lineTo(i * 256 + 128 + h, 0); g.lineTo(i * 256 + h, 0); g.fill(); } grain(g, w, h, 6); });
const ribbon = () => canvasTexture(1024, 80, (g, w, h) => {
  // Лента висит на 0,93–1,15 м: рисунок сдвинут на долю повтора, чтобы улыбки пришлись на середину.
  const mid = (((1 - ((0.93 / 0.22) % 1) - 0.5) % 1) + 1) % 1; fill(g, '#ff5a98', 0, 0, w, h);
  for (const k of [-1, 0, 1]) { const y = (mid + k) * h; g.fillStyle = grad(g, 0, y - h / 2, 0, y + h / 2, [[0, '#ffd1e2'], [0.12, '#ff8ab8'], [0.5, '#ff4f92'], [0.88, '#e33a7c'], [1, '#a5205a']]); g.fillRect(0, y - h / 2, w, h); for (let i = 0; i < 8; i++) { const x = (i + 0.5) * 128; if (i % 2) smile(g, x, y, 24, '#fff4e6', 6); else { g.fillStyle = '#fff4e6'; for (const d of [-22, 0, 22]) { g.beginPath(); g.arc(x + d, y, 5, 0, 7); g.fill(); } } } }
});
const moss = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#3f9f78', 0, 0, w, h); const r = rng(8); for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = ['#2f8763', '#4fb98c', '#7ad6a4', '#a8ecc0', '#ff9cc4'][Math.floor(r() ** 0.7 * 4.12)]; g.beginPath(); g.ellipse(0, 0, 13, 5, 0, 0, 7); g.fill(); g.restore(); } grain(g, w, h, 12); });
const gloss = (base: string, seam: string, light = 'rgba(255,255,255,.35)') => () => canvasTexture(256, 256, (g, w, h) => { fill(g, base, 0, 0, w, h); blotches(g, w, h, 7, ['rgba(255,255,255,.16)', 'rgba(80,20,90,.06)'], 50, 140, 5); fill(g, seam, 0, 0, w, 3); fill(g, seam, 0, 0, 3, h); fill(g, light, 0, 3, w, 2); grain(g, w, h, 4); });
const lane = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#fff1e6', 0, 0, w, h); for (let i = 0; i < 4; i++) { disc(g, 'rgba(120,50,110,.35)', (i + 0.5) * 128, 128, 30); disc(g, '#ff86b4', (i + 0.5) * 128, 124, 26); disc(g, '#fff1e6', (i + 0.5) * 128, 124, 9); disc(g, 'rgba(120,50,110,.35)', (i + 0.5) * 128, 384, 30); disc(g, '#ff86b4', (i + 0.5) * 128, 380, 26); disc(g, '#fff1e6', (i + 0.5) * 128, 380, 9); } fill(g, '#ff4f92', 0, 0, w, 16); fill(g, '#ff4f92', 0, 250, w, 16); grain(g, w, h, 6); });

// ───────────────────────── Кабинет Генеральной ─────────────────────────
const RASP: Paint = { base: '#b12a63', deep: '#8f1c50', low: '#5d1740', lowDark: '#e5a13e', rail: '#ffcf70', neon: '#ffd98a', arch: '#f0b04a', mark: 'rgba(255,190,110,.42)' };
/** Мрамор: тёмная малина с золотыми жилами. */
const marble = (base: string, a: string, b: string, seed: number) => () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, base, 0, 0, w, h); blotches(g, w, h, 22, [a, 'rgba(20,0,30,.22)'], 120, 340, seed); const r = rng(seed * 7 + 1);
  for (let i = 0; i < 16; i++) { let x = r() * w, y = r() * h, t = r() * 6.3; g.strokeStyle = i % 3 ? b : 'rgba(255,255,255,.22)'; g.globalAlpha = 0.35 + r() * 0.4; g.lineWidth = 1 + r() * 4; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { let px = x + ox, py = y + oy, q = t; const s = rng(i * 31 + 5); g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 10; k++) { q += (s() - 0.5) * 1.3; px += Math.cos(q) * 60; py += Math.sin(q) * 60; g.lineTo(px, py); } g.stroke(); } x = y = t = 0; }
  g.globalAlpha = 1; for (const p of [0, 512]) { fill(g, 'rgba(255,196,96,.75)', p, 0, 5, h); fill(g, 'rgba(255,196,96,.75)', 0, p, w, 5); } grain(g, w, h, 4);
});
/** Паркет ёлочкой: тёмная вишня. */
const parquet = () => canvasTexture(1024, 1024, (g, w) => {
  const N = 16, L = 4, c = w / N, tones = ['#a2465a', '#8f3a50', '#b35366', '#97404f', '#7f3046'];
  for (let y = -L; y < N + L; y++) for (let x = -L; x < N + L; x++) {
    const d = (((x - y) % (2 * L)) + 2 * L) % (2 * L); if (d !== 0 && d !== 2 * L - 1) continue;
    const flat = d === 0, pw = flat ? L * c : c, ph = flat ? c : L * c, s = rng((((x % N) + N) % N) * 71 + (((y % N) + N) % N) * 1913 + (flat ? 1 : 0)); s(); s();
    fill(g, tones[Math.floor(s() * tones.length)], x * c, y * c, pw, ph); g.globalAlpha = 0.2; for (let i = 0; i < 5; i++) { const o = (i + s()) * (c / 5); fill(g, i % 2 ? '#ffb08a' : '#3c0f24', x * c + (flat ? 0 : o), y * c + (flat ? o : 0), flat ? pw : 2, flat ? 2 : ph); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(40,6,24,.7)'; g.lineWidth = 3; g.strokeRect(x * c, y * c, pw, ph); g.strokeStyle = 'rgba(255,190,160,.18)'; g.lineWidth = 2; g.strokeRect(x * c + 3, y * c + 3, pw - 6, ph - 6);
  }
  grain(g, w, w, 5);
});
const desk = () => canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#a03352'], [0.5, '#86243f'], [1, '#64152e']]); g.fillRect(0, 0, w, h); const r = rng(3);
  for (let i = 0; i < 70; i++) { const y = r() * h; g.strokeStyle = r() > 0.5 ? 'rgba(255,160,130,.16)' : 'rgba(40,4,20,.24)'; g.lineWidth = 2 + r() * 6; g.beginPath(); for (let k = 0; k <= 16; k++) g.lineTo((k / 16) * w, y + Math.sin((k / 16) * 6.283 * 2 + i) * 9); g.stroke(); }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { rr(g, i * 512 + 34, j * 512 + 34, 444, 444, 44); g.strokeStyle = 'rgba(40,4,20,.7)'; g.lineWidth = 16; g.stroke(); rr(g, i * 512 + 40, j * 512 + 40, 432, 432, 40); g.strokeStyle = '#ffc65a'; g.lineWidth = 7; g.stroke(); ring(g, '#ffc65a', i * 512 + 256, j * 512 + 256, 96, 7); smile(g, i * 512 + 256, j * 512 + 256, 74, '#ffc65a', 11); }
  grain(g, w, h, 5);
});
const royalceil = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#6d1b47', 0, 0, w, h); const c = w / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = (x + 0.5) * c, Y = (y + 0.5) * c; rr(g, x * c + 16, y * c + 16, c - 32, c - 32, 26); g.fillStyle = (x + y) % 2 ? '#8f2558' : '#a22c62'; g.fill(); g.strokeStyle = '#ffbe55'; g.lineWidth = 9; g.stroke(); disc(g, '#ffd489', X, Y, 34); disc(g, '#fff4d6', X, Y, 22); } grain(g, w, h, 6); });
const royalceilGlow = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = (x + 0.5) * 128, Y = (y + 0.5) * 128, q = g.createRadialGradient(X, Y, 8, X, Y, 44); q.addColorStop(0, 'rgba(255,190,110,.5)'); q.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = q; g.fillRect(X - 44, Y - 44, 88, 88); disc(g, '#ffe3ac', X, Y, 11); } });
const column = () => canvasTexture(512, 1024, (g, w, h) => { fill(g, '#ffb3cb', 0, 0, w, h); for (let i = 0; i < 6; i++) { const x = (i * w) / 6; g.fillStyle = grad(g, x, 0, x + w / 6, 0, [[0, 'rgba(110,10,70,.5)'], [0.25, 'rgba(255,255,255,.1)'], [0.55, 'rgba(255,255,255,.5)'], [1, 'rgba(110,10,70,.4)']]); g.fillRect(x, 0, w / 6, h); } for (const y of [0, h - 60]) { g.fillStyle = grad(g, 0, y, 0, y + 60, [[0, '#fff0b8'], [0.4, '#ffbe4a'], [1, '#a35c1e']]); g.fillRect(0, y, w, 60); } grain(g, w, h, 5); });
/** Снег на крыше: намело буграми, торчат кромки. */
const snow = () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#b9cdf0', 0, 0, w, h); blotches(g, w, h, 70, ['rgba(255,255,255,.5)', 'rgba(110,130,200,.20)', 'rgba(255,190,220,.18)'], 50, 240, 33); const r = rng(5); for (let i = 0; i < 900; i++) fill(g, 'rgba(255,255,255,.9)', r() * w, r() * h, 2, 2); grain(g, w, h, 8); });

export const HR_SKINS: Record<string, Skin> = {
  wall: { crumb: plaster(['#ffd9e4', '#fff3e6', '#ff9cbf'], '#e8798f'), u: 5, v: H, rough: 0.5, map: () => storey(PINK), glowMap: () => storeyGlow('#ff4f96'), glow: 1.5 },
  mintwall: { crumb: plaster(['#c4f0e2', '#fff3e6', '#7fd6bd'], '#e8798f'), u: 5, v: H, rough: 0.5, map: () => storey(MINT), glowMap: () => storeyGlow('#2fe0b6'), glow: 1.25 },
  panel: { crumb: plaster(['#ffe9dc', '#ffffff', '#ffc9dc'], '#e8798f'), u: 5, v: H, rough: 0.55, map: flutes, glowMap: flutesGlow, glow: 1.1 },
  check: { crumb: tile(['#9ee3cf', '#fff1e4', '#ffffff'], 0.5, 0.5, ['#e6a8c0', '#a86484']), u: 4, v: 4, rough: 0.27, map: check },
  terrazzo: { crumb: stone(['#ffd9dc', '#ff8fae', '#8fdcc6', '#c6a8ee'], ['#f2c2c8', '#b9808e']), u: 4, v: 4, rough: 0.42, map: terrazzo },
  runner: { crumb: cloth(['#f0528f', '#b42a68', '#ffd2e2']), u: 1.6, v: 1.6, rough: 1, flat: true, map: runner('#f0528f', '#b42a68', '#ffd2e2', '#ffe9b0') },
  gold: { crumb: gold(), u: 1, v: 1, rough: 0.28, metal: 0.5, map: gloss('#ffc65a', 'rgba(150,80,20,.5)', 'rgba(255,250,210,.6)') },
  ceil: { crumb: plaster(['#fff3ea', '#ffd9e4'], '#e8798f'), u: 5, v: 5, rough: 1, flat: true, map: ceil, glowMap: ceilGlow, glow: 1.15 },
  white: { crumb: plaster(['#fff3ea', '#ffffff'], '#e8798f'), u: 1.5, v: 1.5, rough: 0.24, map: gloss('#fff3ea', 'rgba(210,130,170,.45)') },
  pink: { crumb: plaster(['#ff79ab', '#ffb0cc'], '#e8798f'), u: 1.5, v: 1.5, rough: 0.22, map: gloss('#ff79ab', 'rgba(170,30,100,.45)') },
  mint: { crumb: plaster(['#9fe6d1', '#d4fff2'], '#e8798f'), u: 1.5, v: 1.5, rough: 0.22, map: gloss('#9fe6d1', 'rgba(40,140,120,.4)') },
  plum: { crumb: plaster(['#6a3c7c', '#8f5aa4'], '#e8798f'), u: 1.5, v: 1.5, rough: 0.35, map: gloss('#6a3c7c', 'rgba(30,8,44,.5)', 'rgba(255,200,240,.2)') },
  ribbon: { crumb: cloth(['#ff5f9e', '#fff3e6']), u: 2, v: 0.22, rough: 0.6, map: ribbon },
  archive: { crumb: metal(['#ff9cbf', '#8fdac6', '#fff8ee'], '#e6dcea', { extra: 'folder' }), u: 2.48, v: 1.8, rough: 0.34, map: archive },
  shaft: { crumb: concrete(['#5a3a6c', '#7a5490']), u: 4, v: 6, rough: 0.8, flat: true, map: shaft, glowMap: shaftGlow, glow: 1.6 },
  hazard: { crumb: metal(['#ffd23f', '#6a3c7c']), u: 1.2, v: 1.2, rough: 0.4, map: hazard },
  lane: { crumb: stone(['#ffd2e2', '#ff8fb8'], ['#e6b8c6', '#a8788a']), u: 2, v: 2, rough: 0.4, map: lane },
  moss: { crumb: earth(['#5fc48e', '#2f9a6c'], ['#6b4630', '#3b2418'], { extra: 'petal' }), u: 1.4, v: 1.4, rough: 1, flat: true, map: moss },
  royalwall: { crumb: plaster(['#a81c56', '#ffbf5c', '#d93a78'], '#e8798f'), u: 5, v: H, rough: 0.55, map: () => storey(RASP), glowMap: () => storeyGlow('#ffb45a'), glow: 1 },
  royal: { crumb: stone(['#7a1b4c', '#a83a70', '#ffbf5c'], ['#c98aa8', '#4a0f2e']), u: 5, v: 5, rough: 0.34, map: marble('#7a1b4c', 'rgba(255,90,150,.14)', '#ffbf5c', 3) },
  royalrun: { crumb: cloth(['#c81e5c', '#7c0f3c', '#ffcf73']), u: 1.8, v: 1.8, rough: 1, flat: true, map: runner('#c81e5c', '#7c0f3c', '#ffcf73', '#fff0c8') },
  parquet: { crumb: wood(['#a2465a', '#8f3a50', '#b35366'], 0.2, '#e8a08a', { flat: true }), u: 3.2, v: 3.2, rough: 0.46, map: parquet },
  deskwood: { crumb: wood(['#8a3a50', '#a84a60'], 0.4, '#e8a08a', { flat: true }), u: 3.4, v: 3.2, rough: 0.38, map: desk },
  royalceil: { crumb: plaster(['#7a1b4c', '#ffbf5c'], '#e8798f'), u: 8, v: 8, rough: 0.7, flat: true, map: royalceil, glowMap: royalceilGlow, glow: 1.6 },
  royalpillar: { crumb: stone(['#d93a78', '#fff0e6', '#ffbf5c'], ['#f2c2d0', '#9a3a60']), u: 1.6, v: 11, rough: 0.2, map: column },
  snow: { crumb: earth(['#ffffff', '#e4f0ff'], ['#d4e6fa', '#9fb8dc'], { extra: 'snow' }), u: 6, v: 6, rough: 1, flat: true, map: snow },
};
/** Верх и низ блоков: полки, изнанка балконов, крышки шкафов. */
export const HR_SIDES = {
  wall: { top: 'hr:white', bottom: 'hr:white' }, mintwall: { top: 'hr:white', bottom: 'hr:white' }, panel: { top: 'hr:white', bottom: 'hr:white' }, royalwall: { top: 'hr:gold', bottom: 'hr:gold' },
  check: { bottom: 'hr:ceil' }, terrazzo: { bottom: 'hr:ceil' }, mint: { bottom: 'hr:ceil' }, runner: { bottom: 'hr:ceil' }, royal: { bottom: 'hr:ceil' }, royalrun: { bottom: 'hr:ceil' },
  archive: { top: 'hr:white' }, deskwood: { top: 'hr:royal' }, ribbon: { top: 'hr:white', bottom: 'hr:white' }, shaft: { top: 'hr:plum' },
} as const;
