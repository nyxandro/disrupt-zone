/**
 * Отделка казино-банка: ар-деко на деньги вкладчиков. Чёрный и изумрудный мрамор, бордовый шёлк, золотые веера, лак и сталь хранилища.
 * Рисунок стен привязан к мировой высоте ярусами по 5 м. Надписей здесь нет: на половине граней они зеркальные.
 */
import { canvasTexture } from '../../../gfx/kit';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';
import type { Skin } from '../../../world/skins/types';
import { cloth, concrete, electro, gold as goldleaf, metal, pixel, plaster, stone, wood } from '../../../world/skins/crumbs';
import { bandH, bandV, box, disc, lin, ring, seams, shell, star, TAU, veins } from './ink';

const H = 5, GOLD = '#f0bd4e', PALE = '#ffe9b0';
type Draw = (g: G, w: number, h: number) => void;
const tex = (w: number, h: number, d: Draw) => () => canvasTexture(w, h, d);

// ───────────────────────── Стены ─────────────────────────
/** Нижний ярус: мраморная панель с медальонами, золотой пояс, шёлк с веерами, фриз. */
const deco: Draw = (g, w, h) => {
  const m = h / H, y = (v: number) => h - v * m;
  fill(g, '#93253f', 0, 0, w, h); blotches(g, w, h, 16, ['rgba(255,150,150,.10)', 'rgba(50,0,24,.16)'], 120, 300, 5);
  // Шёлк: веера чешуёй.
  const r = 0.5 * m, cols = Math.round(w / r);
  for (let row = 0; row < 8; row++) for (let i = -1; i <= cols; i++) { const cx = i * r + (row % 2 ? r / 2 : 0), cy = y(4.62) + (row * r) / 2 + r * 0.3; if (cy > y(1.55)) continue; shell(g, cx, cy, r * 0.5, 6, row % 2 ? '#8b2039' : '#9c2a45', 'rgba(240,189,78,.62)', 1.6); }
  fill(g, 'rgba(60,0,24,.25)', 0, y(1.62), w, 10);
  // Мраморная панель.
  fill(g, '#157a5c', 0, y(1.45), w, 1.45 * m); g.save(); g.beginPath(); g.rect(0, y(1.45), w, 1.45 * m); g.clip(); veins(g, w, h, 26, ['#5fd0a4', '#0b4a38', '#d8f0c8'], 9, 3); g.restore();
  for (let i = 0; i < 2; i++) { const cx = (i + 0.5) * (w / 2); box(g, cx - w * 0.2, y(1.18), w * 0.4, 0.86 * m, 10); g.strokeStyle = GOLD; g.lineWidth = 8; g.stroke(); box(g, cx - w * 0.2 + 14, y(1.18) + 14, w * 0.4 - 28, 0.86 * m - 28, 6); g.strokeStyle = 'rgba(255,233,176,.6)'; g.lineWidth = 3; g.stroke(); star(g, cx, y(0.75), 0.27 * m, 8, '#ffe9a8', '#c98a2a'); }
  // Пилястры через 2.5 м.
  for (let i = 0; i < 2; i++) { const x = i * (w / 2) - 26; for (const o of [0, w]) { bandV(g, x + o, 52, y(4.7), 3.1 * m); for (const k of [14, 26, 38]) fill(g, 'rgba(90,40,10,.55)', x + o + k - 2, y(4.55), 4, 2.8 * m); } }
  bandH(g, y(1.56), 0.12 * m, w); bandH(g, y(0.2), 0.05 * m, w); fill(g, '#160c16', 0, y(0.15), w, 0.15 * m); fill(g, '#fff0c0', 0, y(1.62), w, 0.035 * m);
  // Фриз.
  fill(g, '#1a1018', 0, 0, w, 0.32 * m); for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16); g.fillStyle = i % 2 ? '#c98a2a' : GOLD; g.beginPath(); g.moveTo(x - w / 32, 0.27 * m); g.lineTo(x, 0.06 * m); g.lineTo(x + w / 32, 0.27 * m); g.fill(); } bandH(g, 0.28 * m, 0.06 * m, w); bandH(g, 0, 0.04 * m, w);
  grain(g, w, h, 6);
};
const decoGlow: Draw = (g, w, h) => { const m = h / H, y = h - 1.6 * m; fill(g, '#000', 0, 0, w, h); g.globalAlpha = 0.3; g.fillStyle = lin(g, 0, y - 60, 0, y + 14, [[0, '#000'], [1, '#ffb84a']]); g.fillRect(0, y - 60, w, 74); g.globalAlpha = 1; fill(g, '#ffd98a', 0, y - 6, w, 9); };
/** Верхние ярусы: тёмный лак, золотые лучи и ступенчатые арки. */
const decoup: Draw = (g, w, h) => {
  g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#5f1830'], [1, '#7f2340']]); g.fillRect(0, 0, w, h); blotches(g, w, h, 14, ['rgba(255,170,150,.08)', 'rgba(40,0,20,.18)'], 120, 320, 8);
  for (let i = 0; i < 2; i++) {
    const cx = (i + 0.5) * (w / 2), base = h * 0.9;
    for (const [k, c] of [[0.42, '#4c1226'], [0.35, '#94304a'], [0.28, '#6b1c34']] as const) { const ww = w * k * 0.5, top = h * (0.5 - k * 0.86); g.beginPath(); g.moveTo(cx - ww, base); g.lineTo(cx - ww, top + 90); g.lineTo(cx - ww * 0.72, top + 90); g.lineTo(cx - ww * 0.72, top + 40); g.lineTo(cx - ww * 0.36, top + 40); g.lineTo(cx - ww * 0.36, top); g.lineTo(cx + ww * 0.36, top); g.lineTo(cx + ww * 0.36, top + 40); g.lineTo(cx + ww * 0.72, top + 40); g.lineTo(cx + ww * 0.72, top + 90); g.lineTo(cx + ww, top + 90); g.lineTo(cx + ww, base); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = GOLD; g.lineWidth = k > 0.4 ? 8 : 4; g.stroke(); }
    g.strokeStyle = 'rgba(240,189,78,.75)'; g.lineWidth = 4; for (let q = -5; q <= 5; q++) { const a = (q / 5) * 0.62; g.beginPath(); g.moveTo(cx + Math.sin(a) * 60, base - Math.cos(a) * 60); g.lineTo(cx + Math.sin(a) * 440, base - Math.cos(a) * 440); g.stroke(); }
    disc(g, GOLD, cx, base, 56); disc(g, '#8f2a42', cx, base, 42); star(g, cx, base, 40, 8, '#ffe9a8', '#c98a2a');
    for (const o of [0, w]) { bandV(g, i * (w / 2) - 22 + o, 44, 0, h); for (const k of [14, 26]) fill(g, 'rgba(80,36,8,.5)', i * (w / 2) - 22 + o + k, 0, 4, h); }
  }
  bandH(g, 0, 26, w); fill(g, '#1a1018', 0, 26, w, 14); bandH(g, h - 40, 26, w); fill(g, '#1a1018', 0, h - 14, w, 14); grain(g, w, h, 6);
};
/** Занавес: тяжёлые складки бархата. */
const drape: Draw = (g, w, h) => {
  const n = 12, c = w / n; for (let i = 0; i < n; i++) { g.fillStyle = lin(g, i * c, 0, (i + 1) * c, 0, [[0, '#5a0c22'], [0.3, '#c22c4c'], [0.48, '#e2506a'], [0.62, '#b02244'], [1, '#4a0a1c']]); g.fillRect(i * c, 0, c + 1, h); }
  g.fillStyle = lin(g, 0, 0, 0, h, [[0, 'rgba(30,0,14,.35)'], [0.5, 'rgba(30,0,14,0)'], [1, 'rgba(30,0,14,.22)']]); g.fillRect(0, 0, w, h); bandH(g, h - 44, 16, w); for (let i = 0; i < 48; i++) { g.fillStyle = i % 2 ? '#c98a2a' : GOLD; g.fillRect((i * w) / 48, h - 28, w / 48 - 2, 28); } grain(g, w, h, 10);
};
/** Стёганая изумрудная кожа с золотыми кнопками. */
const feltwall: Draw = (g, w, h) => {
  const m = h / H, y = (v: number) => h - v * m, n = 8, c = w / n; fill(g, '#168060', 0, 0, w, h);
  for (let j = -1; j < n + 1; j++) for (let i = -1; i < n + 1; i++) { const cx = i * c + (j % 2 ? c / 2 : 0) + c / 2, cy = j * c * 0.62 + 30; const q = g.createRadialGradient(cx - 10, cy - 14, 6, cx, cy, c * 0.62); q.addColorStop(0, 'rgba(150,255,210,.38)'); q.addColorStop(0.6, 'rgba(20,120,90,0)'); q.addColorStop(1, 'rgba(0,40,30,.55)'); g.fillStyle = q; g.beginPath(); g.moveTo(cx, cy - c * 0.62); g.lineTo(cx + c / 2, cy); g.lineTo(cx, cy + c * 0.62); g.lineTo(cx - c / 2, cy); g.fill(); }
  for (let j = 0; j < n + 1; j++) for (let i = 0; i <= n; i++) { const cx = i * c + (j % 2 ? c / 2 : 0), cy = j * c * 0.62 + 30; disc(g, 'rgba(0,30,20,.6)', cx + 2, cy + 4, 11); disc(g, '#c98a2a', cx, cy, 10); disc(g, PALE, cx - 3, cy - 3, 4); }
  fill(g, '#2a1410', 0, y(1.1), w, 1.1 * m); for (let i = 0; i < 4; i++) { box(g, i * (w / 4) + 18, y(0.96), w / 4 - 36, 0.7 * m, 8); g.fillStyle = '#4a2418'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 5; g.stroke(); } bandH(g, y(1.2), 0.12 * m, w); fill(g, '#ff7a5a', 0, y(1.245), w, 0.035 * m); fill(g, '#120a12', 0, y(0.14), w, 0.14 * m); bandH(g, 0, 0.12 * m, w); grain(g, w, h, 6);
};
const feltwallGlow: Draw = (g, w, h) => { const m = h / H, y = h - 1.23 * m; fill(g, '#000', 0, 0, w, h); g.globalAlpha = 0.28; g.fillStyle = lin(g, 0, y - 70, 0, y, [[0, '#000'], [1, '#ff5a3a']]); g.fillRect(0, y - 70, w, 70); g.globalAlpha = 1; fill(g, '#ff8a5a', 0, y - 4, w, 8); };
/** Лакированный орех с шпоном и латунью. */
const walnut: Draw = (g, w, h) => {
  g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#7a3c22'], [1, '#5c2a18']]); g.fillRect(0, 0, w, h); const r = rng(3);
  for (let i = 0; i < 90; i++) { const x = r() * w; g.strokeStyle = r() > 0.5 ? 'rgba(255,190,120,.16)' : 'rgba(40,10,4,.26)'; g.lineWidth = 2 + r() * 6; g.beginPath(); for (let k = 0; k <= 16; k++) g.lineTo(x + Math.sin((k / 16) * TAU * 2 + i) * 10, (k / 16) * h); g.stroke(); }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { box(g, i * (w / 2) + 34, j * (h / 2) + 34, w / 2 - 68, h / 2 - 68, 18); g.strokeStyle = 'rgba(30,6,2,.7)'; g.lineWidth = 18; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 6; g.stroke(); star(g, i * (w / 2) + w / 4, j * (h / 2) + h / 4, 84, 4, '#f3cf78', '#a8702a'); }
  bandH(g, 0, 16, w); bandH(g, h / 2 - 8, 16, w); grain(g, w, h, 5);
};
/** Ячейки хранилища: номер, замок, петли; кое-где торчит купюра. */
const cells: Draw = (g, w, h) => {
  const nx = 4, ny = 5, cx = w / nx, cy = h / ny, r = rng(77); fill(g, '#3a2c22', 0, 0, w, h);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const px = x * cx + 6, py = y * cy + 6, ww = cx - 12, hh = cy - 12, tone = r(); box(g, px, py + 5, ww, hh, 10); g.fillStyle = 'rgba(10,4,4,.6)'; g.fill(); box(g, px, py, ww, hh, 10); g.fillStyle = lin(g, 0, py, 0, py + hh, [[0, '#fff0c4'], [0.06, tone > 0.8 ? '#e8b85a' : '#c9b48e'], [0.85, tone > 0.8 ? '#c48a30' : '#9c8662'], [1, '#5c482c']]); g.fill();
    box(g, px + 14, py + 14, ww - 28, hh - 28, 6); g.strokeStyle = 'rgba(70,46,20,.65)'; g.lineWidth = 4; g.stroke(); disc(g, 'rgba(40,20,10,.7)', px + ww * 0.72, py + hh * 0.55 + 3, 25); disc(g, GOLD, px + ww * 0.72, py + hh * 0.55, 24); disc(g, '#8a5a1c', px + ww * 0.72, py + hh * 0.55, 17); fill(g, '#2a1208', px + ww * 0.72 - 3, py + hh * 0.55 - 11, 6, 22);
    box(g, px + 34, py + hh * 0.36, 78, 40, 5); g.fillStyle = '#2a1a14'; g.fill(); for (let k = 0; k < 3; k++) fill(g, '#f3cf78', px + 44 + k * 22, py + hh * 0.36 + 10, 13, 20 - (r() > 0.5 ? 6 : 0));
    if (r() > 0.78) { g.save(); g.translate(px + 60, py + hh - 6); g.rotate(-0.2 + r() * 0.4); fill(g, '#5fd08a', 0, -16, 74, 26); disc(g, '#eafff0', 37, -3, 9); g.restore(); }
  }
  grain(g, w, h, 7);
};
/** Сталь хранилища: плиты, заклёпки, золотой кант. */
const steel: Draw = (g, w, h) => {
  g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#7384a0'], [1, '#566680']]); g.fillRect(0, 0, w, h); blotches(g, w, h, 20, ['rgba(255,220,170,.10)', 'rgba(20,14,30,.14)'], 80, 260, 4); const r = rng(6);
  for (let i = 0; i < 260; i++) fill(g, r() > 0.5 ? 'rgba(255,240,220,.07)' : 'rgba(20,16,36,.08)', 0, r() * h, w, 1 + r() * 2);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * (w / 2), y = j * (h / 2), s = w / 2; box(g, x + 12, y + 12, s - 24, s - 24, 26); g.strokeStyle = 'rgba(24,18,34,.6)'; g.lineWidth = 12; g.stroke(); box(g, x + 16, y + 18, s - 32, s - 32, 24); g.strokeStyle = 'rgba(255,240,215,.4)'; g.lineWidth = 4; g.stroke(); for (let k = 0; k < 5; k++) for (const [a, b] of [[k, 0], [k, 4], [0, k], [4, k]]) { const px = x + 46 + (a * (s - 92)) / 4, py = y + 46 + (b * (s - 92)) / 4; disc(g, 'rgba(20,14,30,.6)', px + 2, py + 4, 12); disc(g, '#c98a2a', px, py, 11); disc(g, PALE, px - 3, py - 3, 5); } }
  grain(g, w, h, 8);
};
/** Стена ямы: чёрное стекло, по нему светится сетка котировок. */
const candle = (g: G, w: number, h: number, up: string, down: string, seed: number) => { const n = 20, r = rng(seed); let v = 0.5; for (let i = 0; i < n; i++) { const d = (r() - 0.44) * 0.22, a = v, b = Math.min(0.9, Math.max(0.12, v + d)); v = i === n - 1 ? 0.5 : b; const x = ((i + 0.5) * w) / n, c = b > a ? up : down; fill(g, c, x - 2, h * (1 - Math.max(a, b) - 0.05), 4, h * (Math.abs(b - a) + 0.1)); fill(g, c, x - w / n / 3, h * (1 - Math.max(a, b)), (w / n) * 0.66, Math.max(8, h * Math.abs(b - a))); } };
const ticker: Draw = (g, w, h) => {
  g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#2c2440'], [1, '#1e1830']]); g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { fill(g, 'rgba(160,140,220,.13)', 0, (i * h) / 10, w, 2); fill(g, 'rgba(160,140,220,.13)', (i * w) / 10, 0, 2, h); }
  candle(g, w, h, '#2fae7a', '#c23a52', 5); for (const o of [0, w]) { bandV(g, o - 26, 52, 0, h); } bandH(g, h - 30, 30, w); bandH(g, 0, 18, w); grain(g, w, h, 5);
};
const tickerGlow: Draw = (g, w, h) => { fill(g, '#000', 0, 0, w, h); candle(g, w, h, '#26d98c', '#ff3a55', 5); fill(g, '#ffcf6a', 0, h - 38, w, 5); };

// ───────────────────────── Полы ─────────────────────────
/** Чёрный мрамор с золотыми прожилками и латунной сеткой. */
const marble = (base: string, v: readonly string[], seam: string, seed: number): Draw => (g, w, h) => { fill(g, base, 0, 0, w, h); blotches(g, w, h, 24, ['rgba(255,220,180,.035)', 'rgba(0,0,10,.16)'], 100, 320, seed); veins(g, w, h, 40, v, seed, 4); seams(g, w, h, 2, 2, seam, 'rgba(255,244,210,.5)', 6); grain(g, w, h, 4); };
/** Паркет из мрамора: крем и чёрный в ёлочку-ромб, на перекрестьях звёзды. */
const parq: Draw = (g, w, h) => {
  const n = 4, c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const odd = (x + y) % 2; g.save(); g.beginPath(); g.rect(x * c, y * c, c, c); g.clip(); fill(g, odd ? '#4a3a42' : '#ecd8b4', x * c, y * c, c, c); g.restore(); }
  g.save(); g.globalAlpha = 0.55; veins(g, w, h, 34, ['#c98a2a', '#8a6a5a', '#fff4dc'], 21, 3); g.restore();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const cx = (x + 0.5) * c, cy = (y + 0.5) * c, odd = (x + y) % 2; g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.strokeStyle = odd ? '#d9a441' : '#b07a2c'; g.lineWidth = 6; g.strokeRect(-c * 0.24, -c * 0.24, c * 0.48, c * 0.48); g.restore(); if ((x + y * 2) % 4 === 0) star(g, cx, cy, c * 0.2, 8, '#f3cf78', '#a8702a'); g.fillStyle = lin(g, x * c, y * c, (x + 1) * c, (y + 1) * c, [[0, 'rgba(255,255,255,.16)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(30,0,20,.10)']]); g.fillRect(x * c, y * c, c, c); }
  seams(g, w, h, n, n, 'rgba(150,100,40,.9)', 'rgba(255,240,200,.45)', 5); for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { g.save(); g.translate(x * c, y * c); g.rotate(Math.PI / 4); fill(g, '#7a1c34', -26, -26, 52, 52); g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(-26, -26, 52, 52); g.restore(); }
  grain(g, w, h, 4);
};
/** Ковёр: веера и монеты по бордо или изумруду. */
const carpet = (base: string, dark: string, line: string, spark: string): Draw => (g, w, h) => {
  fill(g, base, 0, 0, w, h); const r = w / 4; for (let row = 0; row < 9; row++) for (let i = -1; i < 5; i++) shell(g, i * r + (row % 2 ? r / 2 : 0) + r / 2, row * (r / 2) + r / 2, r * 0.49, 5, row % 2 ? base : dark, line, 4); for (let row = 0; row < 8; row++) for (let i = 0; i < 5; i++) { const x = i * r + (row % 2 ? r / 2 : 0), y = row * (r / 2) + r * 0.42; disc(g, spark, x, y, 10); disc(g, dark, x, y, 5); } grain(g, w, h, 26);
};
/** Сукно игрового стола: разметка ставок. */
const felt: Draw = (g, w, h) => {
  fill(g, '#1a8a5c', 0, 0, w, h); blotches(g, w, h, 20, ['rgba(160,255,200,.08)', 'rgba(0,50,30,.12)'], 100, 280, 31); const n = 4, c = w / n; g.lineJoin = 'round';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const red = (x * 3 + y * 5 + x * y) % 2, cx = (x + 0.5) * c, cy = (y + 0.5) * c; g.fillStyle = red ? '#b3243c' : '#251a28'; g.beginPath(); g.ellipse(cx, cy, c * 0.3, c * 0.36, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,240,205,.85)'; g.lineWidth = 5; g.stroke(); for (let k = 0; k < 1 + ((x * 7 + y * 3) % 4); k++) { const a = (k / 4) * TAU + 0.6; disc(g, '#ffe9b0', cx + Math.cos(a) * c * 0.13, cy + Math.sin(a) * c * 0.15, 13); } }
  g.strokeStyle = 'rgba(255,240,205,.8)'; g.lineWidth = 7; for (let i = 0; i < n; i++) { g.strokeRect(i * c, -10, 0.1, h + 20); g.strokeRect(-10, i * c, w + 20, 0.1); } grain(g, w, h, 24);
};
/** Сцена: лакированные доски, крестики из скотча. */
const boards: Draw = (g, w, h) => {
  const n = 10, c = h / n, r = rng(41); for (let i = 0; i < n; i++) { fill(g, ['#6e3a22', '#63321d', '#774128', '#592b19'][i % 4], 0, i * c, w, c); for (let k = 0; k < 6; k++) { const y = i * c + 8 + r() * (c - 16); g.strokeStyle = r() > 0.4 ? 'rgba(60,20,8,.28)' : 'rgba(255,214,160,.2)'; g.lineWidth = 2 + r() * 2; g.beginPath(); for (let q = 0; q <= 12; q++) g.lineTo((q / 12) * w, y + Math.sin((q / 12) * TAU + k * 2) * 6); g.stroke(); } fill(g, 'rgba(40,12,6,.75)', 0, i * c, w, 5); const s = (i * 377) % w; fill(g, 'rgba(40,12,6,.7)', s, i * c, 5, c); }
  g.strokeStyle = '#ffe45c'; g.lineWidth = 18; for (const [x, y, a] of [[w * 0.3, h * 0.3, 0.2], [w * 0.76, h * 0.72, -0.3]] as const) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, 40); g.moveTo(40, -40); g.lineTo(-40, 40); g.stroke(); g.restore(); } grain(g, w, h, 7);
};
/** Подступенок яруса кресел: ковёр со светящейся кромкой. */
const riser: Draw = (g, w, h) => { fill(g, '#7a1c34', 0, 0, w, h); for (let i = 0; i < 40; i++) fill(g, i % 2 ? 'rgba(255,200,180,.05)' : 'rgba(40,0,16,.10)', 0, (i * h) / 40, w, h / 40); grain(g, w, h, 26); };
/** Пол хранилища: рифлёная сталь, янтарные волосяные линии. */
const grid: Draw = (g, w, h) => {
  fill(g, '#3d4358', 0, 0, w, h); blotches(g, w, h, 16, ['rgba(255,220,170,.05)', 'rgba(10,8,24,.16)'], 60, 200, 12); const n = 2, c = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { box(g, x * c + 10, y * c + 10, c - 20, c - 20, 12); g.fillStyle = (x + y) % 2 ? '#4b526a' : '#434960'; g.fill(); g.strokeStyle = 'rgba(255,240,215,.28)'; g.lineWidth = 3; g.stroke(); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { g.save(); g.translate(x * c + 44 + i * 34, y * c + 44 + j * 34); g.rotate((i + j) % 2 ? 0.785 : -0.785); g.fillStyle = 'rgba(20,16,34,.45)'; g.beginPath(); g.ellipse(2, 3, 12, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,220,.45)'; g.beginPath(); g.ellipse(0, 0, 12, 3.5, 0, 0, 7); g.fill(); g.restore(); } } grain(g, w, h, 7);
};
const gridGlow: Draw = (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (const p of [0, w / 2]) { fill(g, '#c97a1c', p - 2, 0, 5, h); fill(g, '#c97a1c', 0, p - 2, w, 5); } };
/** Пол ямы: чёрный лак, светящийся график до горизонта. */
const pit: Draw = (g, w, h) => { fill(g, '#1a1232', 0, 0, w, h); blotches(g, w, h, 24, ['rgba(170,140,255,.06)', 'rgba(0,0,14,.18)'], 90, 300, 51); for (let i = 0; i < 8; i++) { fill(g, 'rgba(200,180,255,.16)', (i * w) / 8, 0, 3, h); fill(g, 'rgba(200,180,255,.16)', 0, (i * h) / 8, w, 3); } const r = rng(9); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * (w - 60) + 30, r() * (h - 40) + 20); g.rotate(r() * TAU); g.fillStyle = ['#e9dcc0', '#d8c6a0', '#f3e6cc'][i % 3]; g.fillRect(-13, -9, 26, 18); g.fillStyle = 'rgba(120,40,50,.6)'; g.fillRect(-9, -5, 14, 2); g.fillRect(-9, 0, 17, 2); g.restore(); } grain(g, w, h, 6); };
const pitGlow: Draw = (g, w, h) => { fill(g, '#000', 0, 0, w, h); g.lineJoin = 'round'; for (const [c, k, o] of [['#1fae74', 1, 0.3], ['#c22a48', -1, 0.7]] as const) { g.strokeStyle = c; for (const [lw, a] of [[16, 0.18], [6, 1]] as const) { g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= 32; i++) { const t = (i / 32) * TAU; g.lineTo((i / 32) * w, h * o + k * (Math.sin(t) * 70 + Math.sin(t * 3 + 1) * 34 + (i % 2) * 18 * (i % 32 ? 1 : 0))); } g.stroke(); } } g.globalAlpha = 1; };

// ───────────────────────── Прочее ─────────────────────────
const gloss = (base: string, seam: string, light = 'rgba(255,255,255,.4)'): Draw => (g, w, h) => { fill(g, base, 0, 0, w, h); blotches(g, w, h, 8, ['rgba(255,255,255,.14)', 'rgba(60,20,0,.10)'], 50, 150, 5); fill(g, seam, 0, 0, w, 3); fill(g, seam, 0, 0, 3, h); fill(g, light, 0, 3, w, 2); grain(g, w, h, 4); };
/** Каннелюры колонн: крем с золотом в желобках. */
const flute: Draw = (g, w, h) => { const n = 6, c = w / n; for (let i = 0; i < n; i++) { g.fillStyle = lin(g, i * c, 0, (i + 1) * c, 0, [[0, '#8a6a3c'], [0.12, '#fff3d6'], [0.5, '#e6cfa2'], [0.86, '#c7a870'], [1, '#6a4a24']]); g.fillRect(i * c, 0, c, h); fill(g, GOLD, i * c - 2, 0, 5, h); } bandH(g, h * 0.33, 24, w); bandH(g, h * 0.36, 9, w); grain(g, w, h, 5); };
const hazard: Draw = (g, w, h) => { fill(g, '#ffc93e', 0, 0, w, h); g.fillStyle = '#26161c'; for (let i = -2; i < 5; i++) { g.beginPath(); g.moveTo(i * 256, h); g.lineTo(i * 256 + 128, h); g.lineTo(i * 256 + 128 + h, 0); g.lineTo(i * 256 + h, 0); g.fill(); } grain(g, w, h, 8); };
/** Стена шахты: ячейки уходят в темноту, светятся глазки замков. */
const shaft: Draw = (g, w, h) => { fill(g, '#2f2434', 0, 0, w, h); const nx = 6, ny = 6, cx = w / nx, cy = h / ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { box(g, x * cx + 6, y * cy + 6, cx - 12, cy - 12, 8); g.fillStyle = (x * 5 + y * 3) % 4 ? '#4c3c46' : '#6a5038'; g.fill(); g.strokeStyle = 'rgba(240,189,78,.35)'; g.lineWidth = 3; g.stroke(); disc(g, '#c98a2a', x * cx + cx * 0.7, y * cy + cy * 0.5, 9); } grain(g, w, h, 9); };
const shaftGlow: Draw = (g, w, h) => { fill(g, '#000', 0, 0, w, h); const nx = 6, ny = 6, cx = w / nx, cy = h / ny, r = rng(8); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (r() > 0.55) { const c = r() > 0.4 ? '#ffb23a' : '#ff4a4a', X = x * cx + cx * 0.7, Y = y * cy + cy * 0.5, q = g.createRadialGradient(X, Y, 2, X, Y, 26); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - 26, Y - 26, 52, 52); } };
/** Море монет на дне. */
const goldsea: Draw = (g, w, h) => { fill(g, '#9a6418', 0, 0, w, h); const r = rng(15); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s = 16 + r() * 16, a = r() * 3; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -40 || x + ox > w + 40 || y + oy < -40 || y + oy > h + 40) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(1, 0.5 + (i % 5) * 0.1); disc(g, 'rgba(70,34,6,.7)', 2, 6, s); disc(g, ['#f0bd4e', '#e0a436', '#ffd97a', '#c98a2a'][i % 4], 0, 0, s); ring(g, 'rgba(120,70,16,.7)', 0, 0, s * 0.72, 3); g.restore(); } } };
const goldseaGlow: Draw = (g, w, h) => { fill(g, '#3a1c04', 0, 0, w, h); const r = rng(16); for (let i = 0; i < 120; i++) disc(g, '#ffcf6a', r() * w, r() * h, 1 + r() * 3); };
/** Потолок хранилища: кессоны с круглыми плафонами. */
const ceil: Draw = (g, w, h) => { fill(g, '#2f2b3c', 0, 0, w, h); const n = 2, c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { box(g, x * c + 18, y * c + 18, c - 36, c - 36, 20); g.fillStyle = '#3b3649'; g.fill(); g.strokeStyle = '#c98a2a'; g.lineWidth = 9; g.stroke(); disc(g, '#3a2a34', (x + 0.5) * c, (y + 0.5) * c, 62); ring(g, '#c98a2a', (x + 0.5) * c, (y + 0.5) * c, 58, 8); disc(g, '#fff0c8', (x + 0.5) * c, (y + 0.5) * c, 40); } grain(g, w, h, 7); };
const ceilGlow: Draw = (g, w, h) => { fill(g, '#000', 0, 0, w, h); for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) { const q = g.createRadialGradient(x * w, y * h, w * 0.05, x * w, y * h, w * 0.15); q.addColorStop(0, 'rgba(255,190,100,.32)'); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect((x - 0.25) * w, (y - 0.25) * h, w / 2, h / 2); disc(g, '#ffd694', x * w, y * h, w * 0.076); } };

export const VC_SKINS: Record<string, Skin> = {
  deco: { crumb: stone(['#f0dfbd', '#157a5c', '#f0bd4e'], ['#e0c898', '#8a6a44']), u: 5, v: H, rough: 0.55, map: tex(1024, 1024, deco), glowMap: tex(16, 1024, decoGlow), glow: 1.3 },
  decoup: { crumb: cloth(['#7f2340', '#94304a', '#f0bd4e']), u: 5, v: H, rough: 1, flat: true, map: tex(1024, 1024, decoup) },
  drape: { crumb: cloth(['#c22c4c', '#e2506a', '#5a0c22'], ['#3a0a1a', '#8a5a44']), u: 4, v: H, rough: 1, flat: true, map: tex(1024, 1024, drape) },
  feltwall: { crumb: cloth(['#168060', '#1fa87e', '#c98a2a'], ['#f0dca8', '#8a6a44']), u: 5, v: H, rough: 0.5, map: tex(1024, 1024, feltwall), glowMap: tex(16, 1024, feltwallGlow), glow: 1.4 },
  walnut: { crumb: wood(['#7a3e24', '#a5633a'], 0.5, '#d9a068'), u: 2.5, v: 2.5, rough: 0.26, map: tex(1024, 1024, walnut) },
  cells: { crumb: metal(['#c98a2a', '#8f94a8', '#f0bd4e'], '#dfe3ee', { extra: 'bill' }), u: 3, v: 2.5, rough: 0.4, metal: 0.2, map: tex(1024, 1024, cells) },
  steel: { crumb: metal(['#8f94a8', '#b9bccb']), u: 3, v: 3, rough: 0.42, metal: 0.25, map: tex(1024, 1024, steel) },
  ticker: { crumb: pixel(['#ff3a4a', '#38f0a0', '#12101c'], 0.05, ['#12101c', '#ff3a4a']), u: 10, v: H, rough: 0.2, map: tex(1024, 1024, ticker), glowMap: tex(512, 512, tickerGlow), glow: 0.75 },
  parq: { crumb: wood(['#8a4a2a', '#a5633a', '#6a3420'], 0.16, '#d9a068', { flat: true }), u: 5, v: 5, rough: 0.14, map: tex(1024, 1024, parq) },
  marble: { crumb: stone(['#1f1a26', '#4a4254', '#f0bd4e'], ['#6a6274', '#2a2432']), u: 3, v: 3, rough: 0.3, map: tex(1024, 1024, marble('#1f1a26', ['#f0bd4e', '#c98a2a', '#8a7480'], 'rgba(214,160,64,.95)', 3)) },
  green: { crumb: stone(['#157a5c', '#5fd0a4', '#0b4a38'], ['#7fc4a8', '#0b4a38']), u: 3, v: 3, rough: 0.16, map: tex(1024, 1024, marble('#157a5c', ['#5fd0a4', '#0b4a38', '#d8f0c8', '#f0bd4e'], 'rgba(8,60,44,.8)', 11)) },
  cream: { crumb: stone(['#f0dfbd', '#fff8e6', '#c9a06a'], ['#fff4dc', '#b98a54']), u: 2, v: 2, rough: 0.2, map: tex(512, 512, marble('#f0dfbd', ['#c9a06a', '#fff8e6', '#b98a54'], 'rgba(170,120,60,.55)', 17)) },
  velvet: { crumb: cloth(['#641530', '#e8b85a', '#8a2444']), u: 2.4, v: 2.4, rough: 1, flat: true, map: tex(512, 512, carpet('#641530', '#4c0e24', 'rgba(214,152,60,.6)', '#e8b85a')) },
  runner: { crumb: cloth(['#0f5f48', '#ffdf9a', '#1f8a6a']), u: 2, v: 2, rough: 1, flat: true, map: tex(512, 512, carpet('#0f5f48', '#0a4a38', 'rgba(236,184,92,.75)', '#ffdf9a')) },
  gold: { crumb: goldleaf(), u: 1.2, v: 1.2, rough: 0.24, metal: 0.55, map: tex(256, 256, gloss('#f0bd4e', 'rgba(140,80,20,.55)', 'rgba(255,250,215,.7)')) },
  flute: { crumb: stone(['#f0dfbd', '#fff8e6', '#f0bd4e'], ['#fff4dc', '#b98a54']), u: 1.4, v: 6, rough: 0.3, map: tex(512, 1024, flute) },
  felt: { crumb: cloth(['#1f7a58', '#2f9a72'], ['#a5633a', '#6a3420']), u: 4, v: 4, rough: 1, flat: true, map: tex(1024, 1024, felt) },
  boards: { crumb: wood(['#5a2c1c', '#7a3e24'], 0.34, '#d9a068', { flat: true }), u: 3.4, v: 3.4, rough: 0.2, map: tex(1024, 1024, boards) },
  riser: { crumb: wood(['#4a2418', '#7a3e24'], 0.5, '#d9a068', { flat: true }), u: 2, v: 2, rough: 1, flat: true, map: tex(256, 256, riser) },
  // Поверх него крутится нарисованное колесо (wheel.ts): выбоина стояла бы на месте, пока колесо едет под ней.
  bed: { crumb: wood(['#8a1830', '#2a2030', '#f0bd4e'], 0.5, '#d9a068', { flat: true, bare: true }), u: 2, v: 2, rough: 0.5, map: tex(256, 256, gloss('#4a2a22', 'rgba(20,6,4,.6)')) },
  grid: { crumb: electro(['#2a1a3c', '#ff3a9a']), u: 2, v: 2, rough: 0.36, metal: 0.2, map: tex(512, 512, grid), glowMap: tex(256, 256, gridGlow), glow: 1.1 },
  gridtop: { crumb: electro(['#2a1a3c', '#ff3a9a']), u: 2, v: 2, rough: 0.36, metal: 0.2, map: tex(512, 512, grid), glowMap: tex(256, 256, gridGlow), glow: 1.6 },
  shaft: { crumb: concrete(['#3a2438', '#5a3a54']), u: 6, v: 5, rough: 0.8, flat: true, map: tex(1024, 1024, shaft), glowMap: tex(1024, 1024, shaftGlow), glow: 1.3 },
  goldsea: { crumb: goldleaf(), u: 4, v: 4, rough: 0.4, metal: 0.3, map: tex(1024, 1024, goldsea), glowMap: tex(1024, 1024, goldseaGlow), glow: 0.9 },
  pit: { crumb: goldleaf(), u: 8, v: 8, rough: 0.3, map: tex(1024, 1024, pit), glowMap: tex(1024, 1024, pitGlow), glow: 0.8 },
  hazard: { crumb: metal(['#ffc020', '#2a1a20']), u: 1.2, v: 1.2, rough: 0.5, map: tex(512, 512, hazard) },
  ceil: { crumb: plaster(['#7a3040', '#f0bd4e'], '#8a4a3c'), u: 5, v: 5, rough: 1, flat: true, map: tex(512, 512, ceil), glowMap: tex(512, 512, ceilGlow), glow: 1.2 },
};
/** Верх и низ блоков: полки, изнанка балконов, крышки. */
export const VC_SIDES = {
  deco: { top: 'vc:gold', bottom: 'vc:gold' }, decoup: { top: 'vc:gold', bottom: 'vc:gold' }, drape: { top: 'vc:gold', bottom: 'vc:gold' }, feltwall: { top: 'vc:gold', bottom: 'vc:gold' }, cells: { top: 'vc:gold', bottom: 'vc:gold' }, ticker: { top: 'vc:gold', bottom: 'vc:gold' }, walnut: { top: 'vc:walnut' },
  marble: { bottom: 'vc:ceil' }, velvet: { bottom: 'vc:ceil' }, runner: { bottom: 'vc:ceil' }, riser: { top: 'vc:velvet' }, flute: { top: 'vc:gold' }, green: { top: 'vc:marble' }, shaft: { top: 'vc:grid' }, gridtop: { bottom: 'vc:steel' }, steel: { top: 'vc:gold', bottom: 'vc:gold' },
} as const;
