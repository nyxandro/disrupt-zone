/**
 * Покрытия «Релиз-трейна»: крашеная сталь, иней, доски, шахматный линолеум, больничный кафель QA, бархат VIP.
 * У бортов рисунок привязан к мировой высоте (повтор 4 м, низ — настил), поэтому полосы и снег лежат на своих местах.
 */
import type { ExtraSkin, Skin } from '../../../world/skins/types';
import type { SurfaceMat } from '../../../../shared/maps/types';
import { cloth, earth, metal, tile, wood } from '../../../world/skins/crumbs';
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';

const TALL = 4;
const disc = (g: G, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const rivet = (g: G, x: number, y: number, r: number) => { disc(g, 'rgba(6,6,30,.5)', x + r * 0.2, y + r * 0.4, r * 1.2); disc(g, 'rgba(255,255,255,.35)', x, y, r); disc(g, 'rgba(255,255,255,.55)', x - r * 0.25, y - r * 0.3, r * 0.4); };
const fade = (g: G, c0: string, c1: string, x: number, y0: number, w: number, y1: number) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0)); };
/** Рваная кромка наметённого снега; side: 1 — сугроб снизу, -1 — шапка сверху. */
function crust(g: G, w: number, y: number, deep: number, side: 1 | -1, seed: number, c = '#dbe9ff') {
  const r = rng(seed), n = 32, tops = Array.from({ length: n }, () => deep * (0.35 + r() * 0.65));
  for (const [k, col] of [[1.25, 'rgba(90,120,210,.5)'], [1, c]] as const) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, y);
    for (let i = 0; i <= n; i++) { const x = (i / n) * w, t = tops[i % n] * k; g.quadraticCurveTo(x - w / n / 2, y - side * t * 1.15, x, y - side * t); }
    g.lineTo(w, y); g.fill();
  }
}
function scratch(g: G, w: number, h: number, n: number, c: string[], len: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const l = len * (0.3 + r() * 0.7), x = r() * (w - l), y = r() * (h - 8) + 4; g.strokeStyle = c[Math.floor(r() * c.length)]; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 14); g.stroke(); }
}

interface Hull { base: string; low: string; band: string; line: string; glow?: string; ribs?: boolean; seed: number }
/** Борт вагона: 4×4 м, низ на настиле. */
const hull = ({ base, low, band, line, ribs, seed }: Hull) => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / TALL, y = (v: number) => h - v * m;
  fill(g, base, 0, 0, w, h); fill(g, low, 0, y(0.82), w, 0.82 * m); fill(g, band, 0, y(2.42), w, 1.5 * m * 0.98);
  blotches(g, w, h, 22, ['rgba(255,255,255,.07)', 'rgba(10,8,50,.12)'], 80, 240, seed);
  if (ribs) for (let i = 0; i < 16; i++) { const x = (i * w) / 16; fill(g, 'rgba(4,6,40,.26)', x, 0, w / 44, h); fill(g, 'rgba(255,255,255,.16)', x + w / 44, 0, w / 60, h); }
  for (const v of [0.82, 0.9, 2.4]) { fill(g, 'rgba(4,6,30,.45)', 0, y(v) - 2, w, 5); fill(g, 'rgba(255,255,255,.3)', 0, y(v) + 3, w, 2); }
  fill(g, line, 0, y(0.9), w, 0.08 * m); fill(g, line, 0, y(2.56), w, 0.07 * m);
  for (let i = 0; i < 4; i++) { const x = i * w / 4; fill(g, 'rgba(4,6,30,.4)', x, 0, 4, h); fill(g, 'rgba(255,255,255,.18)', x + 4, 0, 2, h); }
  for (let i = 0; i < 24; i++) for (const v of [0.12, 0.72, 2.68]) rivet(g, (i + 0.5) * w / 24, y(v), 5);
  // Ржавые потёки, соль и наледь снизу, шапка снега под крышей.
  const r = rng(seed + 5);
  for (let i = 0; i < 26; i++) { const x = r() * w, a = y(2.4 + r() * 0.7), l = (0.3 + r() * 1.1) * m; fade(g, `rgba(${r() > 0.5 ? '120,40,20' : '10,10,50'},.35)`, 'rgba(10,10,50,0)', x, a, 6 + r() * 10, a + l); }
  fade(g, 'rgba(190,215,255,0)', 'rgba(190,215,255,.55)', 0, y(0.55), w, y(0));
  crust(g, w, y(0), 0.13 * m, 1, seed + 1); crust(g, w, y(3.2), 0.2 * m, -1, seed + 2);
  fill(g, '#dbe9ff', 0, 0, w, y(3.2) + 1);
  fill(g, '#262b52', 0, 0, w, y(3.62)); // нижний повтор: рама под настилом
  scratch(g, w, h, 40, ['rgba(255,255,255,.2)', 'rgba(6,6,40,.25)'], 130, seed + 3); grain(g, w, h, 10);
});

/** Гофра контейнера: шаг 25 см. */
const corrugated = (base: string, dark: string, seed: number) => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / TALL, y = (v: number) => h - v * m;
  fill(g, base, 0, 0, w, h);
  for (let i = 0; i < 16; i++) { const x = i * w / 16, s = w / 16; const q = g.createLinearGradient(x, 0, x + s, 0); q.addColorStop(0, 'rgba(255,255,255,.18)'); q.addColorStop(0.35, 'rgba(255,255,255,.04)'); q.addColorStop(0.5, 'rgba(4,6,40,.42)'); q.addColorStop(0.8, 'rgba(4,6,40,.16)'); q.addColorStop(1, 'rgba(255,255,255,.24)'); g.fillStyle = q; g.fillRect(x, 0, s, h); }
  blotches(g, w, h, 26, ['rgba(255,220,180,.09)', `rgba(20,8,40,.14)`], 60, 200, seed);
  fill(g, dark, 0, y(0.16), w, 0.16 * m); crust(g, w, y(0), 0.1 * m, 1, seed); crust(g, w, y(2.6), 0.16 * m, -1, seed + 1); fill(g, '#dbe9ff', 0, 0, w, y(2.6) + 1);
  scratch(g, w, h, 50, ['rgba(255,255,255,.22)', 'rgba(60,20,10,.35)'], 90, seed + 2); grain(g, w, h, 12);
});

/** Крыша: листы с фальцами, намело между ними. */
const roof = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#6f80b8', 0, 0, w, h); blotches(g, w, h, 30, ['rgba(210,228,255,.16)', 'rgba(20,20,80,.16)'], 60, 220, 3);
  for (let i = 0; i < 4; i++) { const p = i * w / 4; fill(g, 'rgba(10,14,60,.5)', 0, p, w, 6); fill(g, 'rgba(235,244,255,.55)', 0, p + 6, w, 4); if (i % 2) continue; fill(g, 'rgba(10,14,60,.4)', p, 0, 5, h); fill(g, 'rgba(235,244,255,.4)', p + 5, 0, 3, h); }
  const r = rng(8);
  // Снежные языки, вытянутые встречным ветром вдоль поезда.
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, L = 60 + r() * 220, W = 14 + r() * 46; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(232,243,255,.8)'); q.addColorStop(0.6, 'rgba(214,230,255,.45)'); q.addColorStop(1, 'rgba(214,230,255,0)'); g.save(); g.translate(x + ox, y + oy); g.scale(W, L); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }
  for (let i = 0; i < 16; i++) for (const p of [0.02, 0.52]) rivet(g, (i + 0.5) * w / 16, p * h + 20, 5);
  grain(g, w, h, 12);
});
/** Стальной настил с рифлением и наледью. */
const deck = (base: string, bump: string) => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, base, 0, 0, w, h); blotches(g, w, h, 26, ['rgba(215,230,255,.16)', 'rgba(10,10,46,.2)'], 70, 220, 5);
  const n = 20, c = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [col, d] of [['rgba(4,6,36,.5)', 3], [bump, 0]] as const) { g.save(); g.translate((x + 0.5) * c + d, (y + 0.5) * c + d); g.rotate((x + y) % 2 ? 0.785 : -0.785); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, c * 0.36, c * 0.1, 0, 0, 7); g.fill(); g.restore(); }
  for (const p of [0, 0.5]) { fill(g, 'rgba(4,6,30,.6)', 0, p * h, w, 6); fill(g, 'rgba(230,240,255,.3)', 0, p * h + 6, w, 3); fill(g, 'rgba(4,6,30,.6)', p * w, 0, 6, h); fill(g, 'rgba(230,240,255,.3)', p * w + 6, 0, 3, h); }
  const r = rng(14); for (let i = 0; i < 20; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 100, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(226,240,255,.5)'); q.addColorStop(1, 'rgba(226,240,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  scratch(g, w, h, 60, ['rgba(230,240,255,.3)', 'rgba(4,6,36,.3)'], 150, 6); grain(g, w, h, 10);
});
const planks = () => canvasTexture(1024, 1024, (g, w, h) => {
  const n = 10, c = h / n, tones = ['#8d6a55', '#7c5b4c', '#977560', '#836250'];
  for (let i = 0; i < n; i++) {
    const s = rng(i * 37 + 3); s(); fill(g, tones[Math.floor(s() * 4)], 0, i * c, w, c);
    for (let k = 0; k < 7; k++) { const y = i * c + 6 + s() * (c - 12); g.strokeStyle = s() > 0.4 ? 'rgba(40,18,30,.3)' : 'rgba(255,225,200,.2)'; g.lineWidth = 1.5 + s() * 2; g.beginPath(); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin((x / w) * 6.283 * 2 + k) * 3); g.stroke(); }
    fill(g, 'rgba(14,8,34,.75)', 0, i * c, w, 7); fill(g, 'rgba(225,238,255,.4)', 0, i * c + 7, w, 5);
    for (const x of [0.04, 0.46, 0.54, 0.96]) rivet(g, x * w, (i + 0.5) * c, 5);
  }
  fill(g, 'rgba(14,8,34,.7)', w / 2 - 3, 0, 6, h);
  blotches(g, w, h, 26, ['rgba(222,236,255,.24)', 'rgba(20,10,50,.18)'], 60, 180, 9); grain(g, w, h, 12);
});
const grate = () => canvasTexture(256, 256, (g, w, h) => {
  fill(g, '#9aa9d4', 0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = w / 4; fill(g, 'rgba(6,8,40,.5)', x * c + 6, y * c + 6, c - 10, c - 10); fill(g, '#151a38', x * c + 9, y * c + 9, c - 18, c - 18); fill(g, 'rgba(235,243,255,.6)', x * c + 9, y * c + c - 9, c - 18, 3); }
  grain(g, w, h, 8);
});
/** Ступень: сверху решётка поспокойнее, спереди — тёмный подступенок и светлая кромка, по которой видно, куда ставить ногу. Повтор по высоте — одна ступень. */
const STEP = 0.325;
const tread = () => canvasTexture(256, 256, (g, w, h) => {
  fill(g, '#8b9ac8', 0, 0, w, h); blotches(g, w, h, 8, ['rgba(225,238,255,.3)', 'rgba(10,10,50,.18)'], 30, 90, 17);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) { const c = w / 2, q = h / 8; g.fillStyle = 'rgba(16,20,62,.8)'; g.beginPath(); g.roundRect(x * c + 12, y * q + 9, c - 24, q - 18, 7); g.fill(); fill(g, 'rgba(235,243,255,.55)', x * c + 14, y * q + q - 9, c - 28, 3); }
  grain(g, w, h, 8);
});
const riser = () => canvasTexture(256, 128, (g, w, h) => {
  fade(g, '#46518c', '#2a3064', 0, 0, w, h); fill(g, '#ffc020', 0, 0, w, h * 0.2); fill(g, 'rgba(255,250,220,.7)', 0, 0, w, 4); fill(g, 'rgba(4,6,36,.6)', 0, h * 0.2, w, 7);
  for (let i = 0; i < 2; i++) rivet(g, (i + 0.5) * w / 2, h * 0.62, 7); fill(g, 'rgba(214,230,255,.5)', 0, h - 9, w, 9); grain(g, w, h, 8);
});
const frame = () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#39406f', 0, 0, w, h); blotches(g, w, h, 12, ['rgba(160,180,255,.14)', 'rgba(4,4,30,.24)', 'rgba(170,70,40,.16)'], 24, 70, 7); for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) rivet(g, x * w, y * h, 6); grain(g, w, h, 10); });
/** Жёлто-чёрная кромка; светится, чтобы край читался и в темноте. */
const warn = () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#ffc020', 0, 0, w, h); g.fillStyle = '#26244a'; for (let i = -2; i < 4; i++) { const p = w / 2; g.beginPath(); g.moveTo(i * p, h); g.lineTo(i * p + p / 2, h); g.lineTo(i * p + p / 2 + h, 0); g.lineTo(i * p + h, 0); g.fill(); } blotches(g, w, h, 6, ['rgba(255,250,220,.2)', 'rgba(20,10,50,.2)'], 20, 60, 4); grain(g, w, h, 8); });
const warnGlow = () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#a86400', 0, 0, w, h); g.fillStyle = '#000'; for (let i = -2; i < 4; i++) { const p = w / 2; g.beginPath(); g.moveTo(i * p, h); g.lineTo(i * p + p / 2, h); g.lineTo(i * p + p / 2 + h, 0); g.lineTo(i * p + h, 0); g.fill(); } });

const lino = () => canvasTexture(512, 512, (g, w, h) => {
  const n = 4, c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { fill(g, (x + y) % 2 ? '#f3e7d3' : '#c93a3f', x * c, y * c, c, c); fill(g, 'rgba(255,255,255,.35)', x * c, y * c, c, 3); fill(g, 'rgba(20,4,30,.3)', x * c, y * c + c - 3, c, 3); }
  blotches(g, w, h, 14, ['rgba(255,255,255,.12)', 'rgba(60,20,20,.16)'], 40, 130, 2); scratch(g, w, h, 30, ['rgba(255,255,255,.25)', 'rgba(40,10,30,.25)'], 70, 4); grain(g, w, h, 7);
});
/** Стена ресторана: деревянная панель, латунный поручень, сливочный верх. */
const dinerWall = () => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / TALL, y = (v: number) => h - v * m;
  fill(g, '#ffe2b0', 0, 0, w, h);
  for (let i = 0; i < 32; i++) fill(g, i % 2 ? 'rgba(214,92,60,.16)' : 'rgba(255,255,255,.12)', i * w / 32, 0, w / 32, h);
  fill(g, '#8e4030', 0, y(1.0), w, 1.0 * m);
  for (let i = 0; i < 8; i++) { const x = i * w / 8; g.fillStyle = '#a4503a'; g.beginPath(); g.roundRect(x + 14, y(0.88), w / 8 - 28, 0.7 * m, 10); g.fill(); g.strokeStyle = 'rgba(50,12,10,.6)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = 'rgba(255,190,140,.35)'; g.lineWidth = 2; g.stroke(); }
  fade(g, '#ffe9a8', '#c98a2c', 0, y(1.04), w, y(0.97)); fill(g, 'rgba(50,10,10,.5)', 0, y(0.965), w, 4); fill(g, '#5a2420', 0, y(0.12), w, 0.12 * m);
  fade(g, '#ffe9a8', '#c98a2c', 0, y(2.5), w, y(2.46)); blotches(g, w, h, 14, ['rgba(255,250,220,.12)', 'rgba(90,30,20,.1)'], 90, 240, 21); grain(g, w, h, 7);
});
/** Вагон QA: кафель, на котором кто-то вёл учёт дефектов маркером. Букв здесь быть не должно: на стенах, что смотрят в другую сторону, рисунок зеркальный. */
const qaWall = () => canvasTexture(1024, 1024, (g, w, h) => {
  const n = 16, c = w / n, r = rng(33); fill(g, '#8fb6ae', 0, 0, w, h);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const bad = r() > 0.94; fill(g, bad ? '#5f8a86' : ['#e6f7ee', '#d9efe6', '#eefaf4'][Math.floor(r() * 3)], x * c + 2.5, y * c + 2.5, c - 5, c - 5); fill(g, 'rgba(255,255,255,.6)', x * c + 2.5, y * c + 2.5, c - 5, 3); fill(g, 'rgba(20,60,70,.2)', x * c + 2.5, y * c + c - 6, c - 5, 3); }
  g.lineCap = 'round';
  // Палочки по пять: каждая — «не воспроизводится».
  for (let k = 0; k < 9; k++) { const x = 60 + r() * (w - 260), y = 90 + r() * (h * 0.62); g.strokeStyle = r() > 0.4 ? '#ff2f55' : '#2b2f6e'; g.lineWidth = 8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + i * 22, y + r() * 6); g.lineTo(x + i * 22 + 5, y + 58 + r() * 8); g.stroke(); } g.beginPath(); g.moveTo(x - 12, y + 46); g.lineTo(x + 84, y + 10); g.stroke(); }
  grain(g, w, h, 7);
});
const qaFloor = () => canvasTexture(512, 512, (g, w, h) => {
  const n = 4, c = w / n, r = rng(3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const miss = (x * 3 + y * 5) % 11 === 4; fill(g, miss ? '#ff2fd0' : (x + y) % 2 ? '#7fa8a6' : '#a9cbc4', x * c, y * c, c, c); if (miss) { fill(g, '#120a24', x * c, y * c, c / 2, c / 2); fill(g, '#120a24', x * c + c / 2, y * c + c / 2, c / 2, c / 2); } fill(g, 'rgba(10,40,60,.4)', x * c, y * c, c, 3); fill(g, 'rgba(10,40,60,.4)', x * c, y * c, 3, c); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(16,40,60,.5)'; g.lineWidth = 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  grain(g, w, h, 9);
});
const vipFloor = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#7c1238', 0, 0, w, h); const n = 6, c = w / n;
  // Ковёр с долларовыми розетками. Пол кладёт рисунок вверх ногами, поэтому знаки перевёрнуты.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const cx = (x + 0.5) * c, cy = (y + 0.5) * c, odd = (x + y) % 2; g.save(); g.translate(cx, cy); g.strokeStyle = '#efb84a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -c * 0.46); g.quadraticCurveTo(c * 0.12, -c * 0.12, c * 0.46, 0); g.quadraticCurveTo(c * 0.12, c * 0.12, 0, c * 0.46); g.quadraticCurveTo(-c * 0.12, c * 0.12, -c * 0.46, 0); g.quadraticCurveTo(-c * 0.12, -c * 0.12, 0, -c * 0.46); g.stroke(); g.fillStyle = odd ? '#efb84a' : '#c22c58'; g.font = `900 ${c * 0.36}px "Arial Black", Ubuntu, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(1, -1); g.fillText(odd ? '$' : '₽', 0, 4); g.restore(); }
  for (let i = 0; i < 128; i++) fill(g, i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,20,.05)', 0, i * h / 128, w, h / 128); grain(g, w, h, 26);
});
const vipWall = () => canvasTexture(1024, 1024, (g, w, h) => {
  const m = h / TALL, y = (v: number) => h - v * m; fill(g, '#164a43', 0, 0, w, h);
  for (let i = 0; i < 24; i++) { const x = i * w / 24, q = g.createLinearGradient(x, 0, x + w / 24, 0); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(0.5, 'rgba(0,10,20,.22)'); q.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = q; g.fillRect(x, 0, w / 24, h); }
  for (const v of [0.95, 2.62]) { fade(g, '#fff0b8', '#b0761c', 0, y(v + 0.05), w, y(v - 0.03)); fill(g, 'rgba(0,10,20,.5)', 0, y(v - 0.035), w, 4); }
  fill(g, '#3d1026', 0, y(0.9), w, 0.9 * m); for (let i = 0; i < 6; i++) { const x = i * w / 6; g.strokeStyle = '#d9a441'; g.lineWidth = 5; g.strokeRect(x + 22, y(0.76), w / 6 - 44, 0.52 * m); g.fillStyle = 'rgba(255,215,130,.12)'; g.fillRect(x + 22, y(0.76), w / 6 - 44, 0.52 * m); }
  fade(g, '#fff0b8', '#b0761c', 0, y(0.12), w, y(0)); grain(g, w, h, 8);
});
const hullGold = () => { const t = hull({ base: '#6b1030', low: '#3b0c26', band: '#8a1a40', line: '#ffcf5c', seed: 61 }); return t; };
const ceil = () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#efe2cf', 0, 0, w, h); for (let i = 0; i < 4; i++) { fill(g, 'rgba(60,40,70,.35)', 0, i * h / 4, w, 4); fill(g, 'rgba(255,255,255,.6)', 0, i * h / 4 + 4, w, 3); for (let k = 0; k < 8; k++) rivet(g, (k + 0.5) * w / 8, i * h / 4 + 16, 4); } blotches(g, w, h, 8, ['rgba(255,255,255,.12)', 'rgba(90,60,60,.1)'], 60, 160, 5); grain(g, w, h, 6); });
const bellows = () => canvasTexture(256, 256, (g, w, h) => { fill(g, '#2f3560', 0, 0, w, h); for (let i = 0; i < 8; i++) { const y = i * h / 8; fade(g, 'rgba(180,196,255,.4)', 'rgba(4,4,30,.6)', 0, y, w, y + h / 8); } grain(g, w, h, 10); });
/** Настил арены: броня с шевронами в сторону локомотива. Пол кладёт рисунок вверх ногами, поэтому остриё на холсте внизу. */
const armor = () => canvasTexture(1024, 1024, (g, w, h) => {
  fill(g, '#5a6596', 0, 0, w, h); blotches(g, w, h, 30, ['rgba(215,230,255,.16)', 'rgba(8,8,46,.24)', 'rgba(255,130,60,.07)'], 70, 240, 15);
  for (const p of [0, 0.5]) { fill(g, 'rgba(4,6,34,.75)', 0, p * h, w, 9); fill(g, 'rgba(225,238,255,.4)', 0, p * h + 9, w, 4); fill(g, 'rgba(4,6,34,.75)', p * w, 0, 9, h); fill(g, 'rgba(225,238,255,.4)', p * w + 9, 0, 4, h); }
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const cx = (x + 0.5) * w / 2, cy = (y + 0.5) * h / 2; for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rivet(g, cx + dx * 216, cy + dy * 216, 13); if ((x + y) % 2) { g.strokeStyle = 'rgba(255,178,40,.75)'; g.lineWidth = 34; g.lineJoin = 'miter'; for (const o of [-40, 50]) { g.beginPath(); g.moveTo(cx - 92, cy - o - 52); g.lineTo(cx, cy - o + 40); g.lineTo(cx + 92, cy - o - 52); g.stroke(); } } }
  const r = rng(40); for (let i = 0; i < 22; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(228,241,255,.42)'); q.addColorStop(1, 'rgba(228,241,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  scratch(g, w, h, 90, ['rgba(230,240,255,.3)', 'rgba(4,6,36,.35)'], 190, 41); grain(g, w, h, 10);
});

export const SKINS: Record<string, Skin> = {
  deck: { crumb: metal(['#5b6796', '#8a97c4']), u: 3, v: 3, rough: 0.5, metal: 0.2, map: () => deck('#5b6796', 'rgba(196,212,255,.6)') },
  planks: { crumb: wood(['#8f6a4a', '#a87c54'], 0.375, '#e0b27a'), u: 3, v: 3, rough: 0.85, map: planks },
  grate: { crumb: metal(['#6a7494', '#aab6dc']), u: 0.6, v: 0.6, rough: 0.5, metal: 0.3, map: grate },
  tread: { crumb: metal(['#6a7494', '#ffc020']), u: 1, v: 1, rough: 0.6, metal: 0.2, map: tread }, step: { crumb: metal(['#4a5484', '#ffc020']), u: 1, v: STEP, rough: 0.7, map: riser },
  frame: { crumb: metal(['#39406f', '#5a64a0']), u: 1, v: 1, rough: 0.7, flat: true, map: frame },
  warn: { crumb: metal(['#ffc020', '#26244a']), u: 0.6, v: 0.6, rough: 0.6, map: warn, glowMap: warnGlow, glow: 0.8 },
  hullIce: { crumb: metal(['#dfe9ff', '#7d95d8', '#ff5a46'], '#c6cfdd', { extra: 'snow' }), u: TALL, v: TALL, rough: 0.7, flat: true, map: () => hull({ base: '#dfe9ff', low: '#7d95d8', band: '#c9dafc', line: '#ff5a46', ribs: true, seed: 11 }) },
  hullRed: { crumb: metal(['#d8483c', '#8c2436', '#f0dcc0']), u: TALL, v: TALL, rough: 0.6, flat: true, map: () => hull({ base: '#d8483c', low: '#8c2436', band: '#f0dcc0', line: '#ffc928', seed: 23 }) },
  hullBlue: { crumb: metal(['#2f7f9a', '#1f4a78', '#e4f2ea']), u: TALL, v: TALL, rough: 0.6, flat: true, map: () => hull({ base: '#2f7f9a', low: '#1f4a78', band: '#e4f2ea', line: '#7cff9b', seed: 37 }) },
  hullGold: { crumb: metal(['#6b1030', '#8a1a40', '#ffcf5c'], '#f0c878'), u: TALL, v: TALL, rough: 0.4, map: hullGold },
  boxTeal: { crumb: metal(['#1fa7a0', '#0d4f62']), u: TALL, v: TALL, rough: 0.8, flat: true, map: () => corrugated('#1fa7a0', '#0d4f62', 71) },
  boxRust: { crumb: metal(['#e8743a', '#7a2c2c']), u: TALL, v: TALL, rough: 0.8, flat: true, map: () => corrugated('#e8743a', '#7a2c2c', 83) },
  roof: { crumb: earth(['#ffffff', '#dbe9ff', '#b9cdf4'], ['#c9dafc', '#6a7494'], { extra: 'snow' }), u: 4, v: 4, rough: 0.9, flat: true, map: roof },
  lino: { crumb: cloth(['#efe2cf', '#c8483c'], ['#a88a68', '#6a5240']), u: 2.4, v: 2.4, rough: 0.24, map: lino }, dinerWall: { crumb: wood(['#e8c9a0', '#c8483c', '#a8623c'], 0.25, '#f0d0a0'), u: TALL, v: TALL, rough: 0.8, flat: true, map: dinerWall },
  qaWall: { crumb: tile(['#dff2ec', '#a9cbc4', '#ffffff'], 0.25, 0.25), u: TALL, v: TALL, rough: 0.4, map: qaWall }, qaFloor: { crumb: tile(['#a9cbc4', '#7fa8a6', '#ff2fd0'], 0.6), u: 2.4, v: 2.4, rough: 0.3, map: qaFloor },
  vipFloor: { crumb: cloth(['#7a1b3c', '#efb84a']), u: 3.6, v: 3.6, rough: 1, flat: true, map: vipFloor }, vipWall: { crumb: wood(['#164a43', '#2a7a6c', '#efb84a'], 0.3, '#c98a5a'), u: TALL, v: TALL, rough: 0.55, map: vipWall },
  ceil: { crumb: wood(['#efe2cf', '#d8c4a8'], 0.5, '#f0d8b0'), u: 2, v: 2, rough: 1, flat: true, map: ceil }, bellows: { crumb: cloth(['#2f3560', '#5a64a0'], ['#1a1e3e', '#5a64a0']), u: 1, v: 1, rough: 0.9, flat: true, map: bellows },
  armor: { crumb: metal(['#4a4a72', '#ff5a46', '#8a8ab8']), u: 5, v: 5, rough: 0.42, metal: 0.25, map: armor },
};
const cap = (top: string, bottom?: string): { top?: SurfaceMat | ExtraSkin; bottom?: SurfaceMat | ExtraSkin } => ({ top: `train:${top}` as SurfaceMat, ...(bottom ? { bottom: `train:${bottom}` as SurfaceMat } : {}) });
/** Верх бортов и потолков — заснеженная крыша. */
export const SIDES = { step: cap('tread'), hullIce: cap('roof'), hullRed: cap('roof', 'frame'), hullBlue: cap('roof', 'frame'), hullGold: cap('roof', 'frame'), boxTeal: cap('roof'), boxRust: cap('roof'), ceil: cap('roof') };
