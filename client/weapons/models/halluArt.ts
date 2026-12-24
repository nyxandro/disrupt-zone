/** Картинки Галлюциногена: вишнёвый шпон, лаковый лепесток раструба, гравировка, глаз, прибор достоверности. */
import { FONT, text, type Draw } from './atlas';
import { sheet } from './sheet';

const TAU = Math.PI * 2, INK = '#1b1a2b';
/** Свой ряд псевдослучайных чисел: рисунок дерева у всех одинаковый. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Шпон: волокна идут сверху вниз, левый край сходится с правым. Прозрачное — цвет самой детали. */
const wood: Draw = (g, w, h) => {
  const r = dice(41), strand = (x: number, a: number, wide: number, c: string) => { g.strokeStyle = c; g.lineWidth = wide; for (const s of [-w, 0, w]) { g.beginPath(); for (let y = -4; y <= h + 4; y += 6) g.lineTo(x + s + Math.sin(y * 0.045 + a) * 3.4 + Math.sin(y * 0.11 + a * 3) * 1.1 + Math.sin((x / w) * TAU) * y * 0.03, y); g.stroke(); } };
  for (let i = 0; i < 26; i++) strand(r() * w, r() * 0.7, 4 + r() * 9, `rgba(34,5,3,${0.1 + r() * 0.16})`);
  for (let i = 0; i < 90; i++) strand(r() * w, r() * 0.9, 0.5 + r() * 1.1, `rgba(24,3,2,${0.18 + r() * 0.36})`);
  for (let i = 0; i < 34; i++) strand(r() * w, r() * 0.9, 0.5 + r() * 1.4, `rgba(226,112,58,${0.1 + r() * 0.2})`);
  // Свилеватость: поперечный перелив, по которому узнают дорогую древесину
  for (let i = 0; i < 9; i++) { const y = ((i + r() * 0.6) / 9) * h; g.fillStyle = `rgba(240,130,70,${0.05 + r() * 0.07})`; g.fillRect(0, y, w, 2 + r() * 4); }
};
/** Лепесток раструба: лиловый лак, золотые швы и завиток. Верх — у края раструба. */
const petal: Draw = (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#8d3fe0'); f.addColorStop(0.28, '#5a22b4'); f.addColorStop(0.62, '#331171'); f.addColorStop(0.86, '#4a2a35'); f.addColorStop(1, '#b07a24'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(14,2,40,.75)'); s.addColorStop(0.24, 'rgba(14,2,40,0)'); s.addColorStop(0.76, 'rgba(14,2,40,0)'); s.addColorStop(1, 'rgba(14,2,40,.75)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9b64a'; g.fillRect(0, 0, 3.4, h); g.fillRect(w - 3.4, 0, 3.4, h);
  g.strokeStyle = '#e9b64a'; g.lineCap = 'round'; g.lineWidth = 1.5; g.strokeRect(9, 10, w - 18, h * 0.6);
  for (const k of [-1, 1]) for (const [y, q] of [[30, 1], [66, 0.72], [96, 0.5]]) { g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 22; i++) { const a = i * 0.36, R = (15 - i * 0.62) * q; g.lineTo(w / 2 + k * (5 + 13 * q - Math.cos(a) * R), y + 8 - Math.sin(a) * R); } g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 18); g.lineTo(w / 2, h * 0.58); g.stroke();
  g.fillStyle = '#7cff5b'; g.beginPath(); g.ellipse(w / 2, 20, 4, 6, 0, 0, 7); g.fill(); g.fillStyle = '#e9b64a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w / 2, 34 + i * 17, 2.7 - i * 0.3, 0, 7); g.fill(); }
};
/** Гравировка боковины: завитки, глаз и грибы. Важна только непрозрачность. */
const scroll: Draw = (g, w, h) => {
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const curl = (x: number, y: number, k: number, up: number, s: number) => { g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i * 0.3, R = (17 - i * 0.54) * s; g.lineTo(x + k * (17 * s - Math.cos(a) * R), y - up * Math.sin(a) * R); } g.stroke(); for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.62, q = 19 * s; g.lineWidth = 2; g.beginPath(); g.moveTo(x + k * (17 * s - Math.cos(a) * q), y - up * Math.sin(a) * q); g.lineTo(x + k * (17 * s - Math.cos(a + 0.25) * (q + 6 * s)), y - up * Math.sin(a + 0.25) * (q + 6 * s)); g.stroke(); } };
  g.lineWidth = 2; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 9); g.stroke(); g.lineWidth = 1; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 6); g.stroke();
  for (const [x, k] of [[12, 1], [w - 12, -1]]) for (const up of [1, -1]) { curl(x, h / 2 + up * -1.5, k, up, 1); curl(x + k * 34, h / 2 - up * 17, k, up, 0.62); }
  for (let i = 0; i < 40; i++) { g.lineWidth = 0.9; const x = 14 + (i / 39) * (w - 28); g.beginPath(); g.moveTo(x, h - 12); g.lineTo(x + 3, h - 9); g.moveTo(x, 9); g.lineTo(x + 3, 12); g.stroke(); }
};
/** Радужка: лаймовые волокна, лиловый ободок, круглый зрачок с «кроличьей норой». */
const iris: Draw = (g, w) => {
  const c = w / 2, r = dice(9), f = g.createRadialGradient(c, c, c * 0.3, c, c, c); f.addColorStop(0, '#ffd84a'); f.addColorStop(0.26, '#c8f53c'); f.addColorStop(0.6, '#2fb24a'); f.addColorStop(0.84, '#14586b'); f.addColorStop(0.97, '#1a0a38'); g.fillStyle = f; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 150; i++) { const a = (i / 150) * TAU + r() * 0.04, q0 = c * (0.36 + r() * 0.12), q1 = c * (0.6 + r() * 0.32); g.strokeStyle = i % 3 ? `rgba(240,255,140,${0.14 + r() * 0.4})` : `rgba(6,40,36,${0.3 + r() * 0.4})`; g.lineWidth = 0.7 + r() * 1.3; g.beginPath(); g.moveTo(c + Math.cos(a) * q0, c + Math.sin(a) * q0); g.lineTo(c + Math.cos(a + (r() - 0.5) * 0.07) * q1, c + Math.sin(a + (r() - 0.5) * 0.07) * q1); g.stroke(); }
  g.fillStyle = '#08040e'; g.beginPath(); g.arc(c, c, c * 0.4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(150,80,255,.8)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 70; i++) { const a = i * 0.22, q = c * 0.32 * (i / 70); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.stroke();
};
/** Белок с прожилками: не спал с прошлого релиза. */
const sclera: Draw = (g, w) => {
  const c = w / 2, r = dice(77), f = g.createRadialGradient(c, c, c * 0.35, c, c, c); f.addColorStop(0, '#fffaf0'); f.addColorStop(0.62, '#fdeee2'); f.addColorStop(1, '#f0b9a8'); g.fillStyle = f; g.fillRect(0, 0, w, w); g.lineCap = 'round';
  const vein = (x: number, y: number, a: number, len: number, wide: number) => { g.strokeStyle = `rgba(${200 + r() * 30},${24 + r() * 26},${40 + r() * 20},${0.45 + r() * 0.4})`; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); const n = 5; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (len / n); y += Math.sin(a) * (len / n); g.lineTo(x, y); if (wide > 0.8 && r() < 0.62) { const k = [x, y, a + (r() - 0.5) * 1.8] as const; g.stroke(); vein(k[0], k[1], k[2], len * 0.45, wide * 0.55); g.strokeStyle = 'rgba(208,36,52,.6)'; g.lineWidth = wide * 0.85; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + r() * 0.3; vein(c + Math.cos(a) * c * 1.02, c + Math.sin(a) * c * 1.02, a + Math.PI, c * (0.42 + r() * 0.24), 1.5 + r() * 1.3); }
};
/** Прибор достоверности: стрелка давно лежит на «бреде». */
const dial: Draw = (g, w) => {
  const c = w / 2; g.fillStyle = '#f7e9c9'; g.beginPath(); g.arc(c, c, c - 1, 0, 7); g.fill(); g.lineWidth = 10; const col = ['#3f9d55', '#a8c13a', '#e8a317', '#e0632a', '#c2261c'];
  col.forEach((k, i) => { g.strokeStyle = k; g.beginPath(); g.arc(c, c, c * 0.74, (0.85 + i * 0.26) * Math.PI, (0.85 + (i + 1) * 0.26) * Math.PI); g.stroke(); });
  g.strokeStyle = INK; for (let i = 0; i <= 10; i++) { const a = (0.85 + i * 0.13) * Math.PI; g.lineWidth = i % 5 ? 1.8 : 3.6; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); g.lineTo(c + Math.cos(a) * c * (i % 5 ? 0.76 : 0.62), c + Math.sin(a) * c * (i % 5 ? 0.76 : 0.62)); g.stroke(); }
  text(g, 'ФАКТ', c * 0.68, c * 1.34, 13, '#2d6b3c', c * 0.54); text(g, 'БРЕД', c * 1.32, c * 1.34, 13, '#c2261c', c * 0.68); text(g, 'УВЕРЕННО', c, c * 1.62, 9, INK, c * 0.8);
};
/** Имя на эмалевой вставке. */
const name: Draw = (g, w) => {
  g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 52px ${FONT}`; g.strokeStyle = '#120430'; g.lineWidth = 9; g.strokeText('9000', w / 2, 55, w - 20);
  const f = g.createLinearGradient(0, 34, 0, 78); f.addColorStop(0, '#f2ffc4'); f.addColorStop(0.45, '#8bff4e'); f.addColorStop(1, '#1fae5c'); g.fillStyle = f; g.fillText('9000', w / 2, 55, w - 20);
  text(g, 'ГАЛЛЮЦИНОГЕН', w / 2, 14, 18, '#f0c65a', w - 14); text(g, 'ОТВЕЧАЕТ УВЕРЕННО', w / 2, 86, 9.5, '#d9c8ff', w - 40);
};
/** Бумажная бирка. */
const label: Draw = (g, w, h) => {
  g.fillStyle = '#f3e4c0'; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 6); g.fill(); g.strokeStyle = '#8a2a1a'; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12);
  text(g, '100% ФАКТЫ*', w / 2, h * 0.36, 25, '#b3261a', w - 22); text(g, '* источник: я придумал', w / 2, h * 0.7, 12.5, INK, w - 22);
};

/** Все картинки ствола одним листом: ART — сам лист, PIC — где на нём что лежит. */
export const { cell: ART, sub: PIC } = sheet('hallu/art', 1016, 88, {
  wood: [0, 0, 1, 190, 88, wood], petal: [192, 0, 0.88, 98, 210, petal, true], scroll: [379, 0, 0.95, 190, 88, scroll], iris: [562, 0, 0.88, 100, 100, iris],
  sclera: [652, 0, 0.8, 100, 100, sclera], dial: [734, 0, 0.85, 100, 100, dial], name: [821, 0, 0.6, 168, 94, name], label: [821, 58, 0.53, 200, 56, label],
});
