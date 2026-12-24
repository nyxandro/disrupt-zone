/** Картинки для капчи: рисуются на клетке 100×100 и растягиваются. Узнаваемо, но подозрительно. */
import { FONT, INK, TAU, hand, inked, radial, starPath, type G } from '../draw';

type Pic = (g: G) => void;
const circle = (g: G, x: number, y: number, r: number, fill: string, line = 5) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (line) inked(g, fill, line); else { g.fillStyle = fill; g.fill(); } };
const rect = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, line = 5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (line) inked(g, fill, line); else { g.fillStyle = fill; g.fill(); } };
const text = (g: G, t: string, x: number, y: number, size: number, fill: string, stroke = true) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (stroke) { g.lineWidth = size * 0.28; g.strokeStyle = INK; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
};
const eyes = (g: G, x: number, y: number, gap: number, r: number) => { for (const s of [-1, 1]) { circle(g, x + s * gap, y, r, '#fff', 3); circle(g, x + s * gap + r * 0.25, y + r * 0.15, r * 0.48, INK, 0); } };
const line = (g: G, pts: readonly (readonly [number, number])[], w: number, c: string) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const flame = (g: G, x: number, y: number, k: number) => { for (const [s, c] of [[1, '#ff3b2f'], [0.66, '#ffa51f'], [0.34, '#fff3a8']] as const) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 26 * k * s, y - 4 * k, x - 16 * k * s, y - 28 * k * s, x + 1, y - 52 * k * s); g.bezierCurveTo(x + 8 * k * s, y - 30 * k * s, x + 26 * k * s, y - 14 * k * s, x, y); g.fillStyle = c; g.fill(); } };

export const PICTURES = {
  robot: (g) => { rect(g, 26, 28, 48, 40, 9, '#c9d4e3'); line(g, [[50, 28], [50, 14]], 5, INK); circle(g, 50, 12, 5, '#ff3b47', 3); eyes(g, 50, 46, 11, 8); line(g, [[38, 60], [62, 60]], 4, INK); rect(g, 34, 73, 32, 20, 5, '#9aa6b8'); },
  toaster: (g) => { rect(g, 30, 16, 16, 30, 5, '#e8b36c', 4); rect(g, 54, 12, 16, 34, 5, '#c98b55', 4); rect(g, 16, 36, 68, 44, 14, '#ff6b35'); eyes(g, 50, 54, 13, 7); line(g, [[40, 68], [50, 72], [60, 68]], 4, INK); rect(g, 80, 48, 9, 9, 3, '#3a3d4d', 3); },
  brain: (g) => { for (const [x, y, r] of [[34, 42, 17], [52, 34, 18], [68, 46, 16], [40, 58, 16], [60, 60, 16]] as const) circle(g, x, y, r, '#ff8ab8', 5); for (const [x, y, r] of [[34, 42, 16], [52, 34, 17], [68, 46, 15], [40, 58, 15], [60, 60, 15]] as const) circle(g, x, y, r, '#ff9cc4', 0); line(g, [[50, 20], [47, 40], [54, 52], [50, 74]], 3, '#b8396f'); line(g, [[28, 44], [40, 46]], 3, '#b8396f'); line(g, [[62, 42], [74, 48]], 3, '#b8396f'); rect(g, 72, 66, 18, 24, 3, '#fff', 3); text(g, 'б/у', 81, 78, 9, INK, false); },
  cat: (g) => { g.beginPath(); g.moveTo(24, 46); g.lineTo(26, 18); g.lineTo(44, 30); g.lineTo(58, 30); g.lineTo(75, 18); g.lineTo(77, 46); g.bezierCurveTo(82, 88, 18, 88, 24, 46); g.closePath(); inked(g, '#ffb14a', 6); eyes(g, 50, 50, 13, 9); line(g, [[50, 62], [46, 68], [40, 66]], 3, INK); line(g, [[50, 62], [54, 68], [60, 66]], 3, INK); for (const s of [-1, 1]) for (const d of [-3, 4]) line(g, [[50 + s * 18, 63 + d], [50 + s * 36, 61 + d * 2]], 2, INK); },
  cactus: (g) => { rect(g, 30, 66, 40, 26, 5, '#d97757'); rect(g, 40, 18, 21, 50, 10, '#3fb56b'); line(g, [[60, 50], [74, 50], [74, 34]], 13, INK); line(g, [[60, 50], [74, 50], [74, 34]], 8, '#3fb56b'); eyes(g, 50, 36, 6, 5); starPath(g, 50, 14, 5, 9, 4); inked(g, '#ff4fa3', 3); },
  traffic: (g) => { rect(g, 34, 8, 32, 74, 9, '#3a3d4d'); circle(g, 50, 22, 9, '#ff3b47', 3); circle(g, 50, 45, 9, '#ffd23f', 3); circle(g, 50, 68, 9, '#25d366', 3); rect(g, 46, 82, 8, 16, 1, '#6b7084', 3); },
  hydrant: (g) => { rect(g, 34, 34, 32, 50, 5, '#ff3b47'); rect(g, 28, 82, 44, 10, 4, '#c81e33'); rect(g, 28, 28, 44, 10, 5, '#ff6470'); circle(g, 50, 22, 9, '#ff6470', 4); circle(g, 28, 54, 8, '#ffd23f', 4); circle(g, 72, 54, 8, '#ffd23f', 4); },
  hand: (g) => { hand(g, 50, 66, 23, 7, '#ffc9a3', 4); },
  wallet: (g) => { rect(g, 14, 32, 72, 48, 8, '#8a5532'); rect(g, 14, 32, 72, 14, 6, '#a86b41', 4); rect(g, 64, 50, 24, 16, 6, '#c98b55', 4); circle(g, 74, 58, 3, '#ffd23f', 2); g.save(); g.translate(40, 18); g.rotate(-0.3); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 8, -2, 9, 6, s * 0.5, 0, TAU); inked(g, '#d9dcea', 3); } rect(g, -2, -6, 4, 14, 2, INK, 0); g.restore(); },
  server: (g) => { rect(g, 24, 34, 52, 58, 5, '#3a3d4d'); for (let i = 0; i < 3; i++) { rect(g, 30, 41 + i * 16, 40, 10, 2, '#1b1a2b', 0); circle(g, 36, 46 + i * 16, 2.6, i === 1 ? '#ff3b47' : '#7cff5b', 0); line(g, [[46, 46 + i * 16], [64, 46 + i * 16]], 2, '#6b7084'); } flame(g, 36, 40, 0.62); flame(g, 58, 40, 0.8); },
  code: (g) => { rect(g, 10, 18, 80, 64, 6, '#1b1a2b'); rect(g, 10, 18, 80, 11, 5, '#3a3d4d', 0); const cs = ['#ff4fa3', '#22d3ee', '#7cff5b', '#ffd23f']; for (let i = 0; i < 6; i++) { const x = 18 + ((i * 7) % 20); line(g, [[x, 37 + i * 7.4], [x + 10 + ((i * 17) % 22), 37 + i * 7.4]], 3.4, cs[i % 4]); line(g, [[x + 38, 37 + i * 7.4], [x + 44, 37 + i * 7.4]], 3.4, cs[(i + 2) % 4]); } text(g, '???', 70, 70, 15, '#ff3b47'); },
  duck: (g) => { g.beginPath(); g.moveTo(16, 60); g.bezierCurveTo(24, 92, 80, 92, 84, 56); g.bezierCurveTo(74, 64, 62, 58, 58, 50); g.lineTo(34, 50); g.closePath(); inked(g, '#ffd23f', 6); circle(g, 42, 34, 19, '#ffd23f', 6); circle(g, 42, 40, 15, '#ffd23f', 0); g.beginPath(); g.ellipse(22, 38, 11, 6, 0, 0, TAU); inked(g, '#ff6b35', 4); circle(g, 38, 29, 4, INK, 0); },
  gpu: (g) => { rect(g, 10, 30, 80, 42, 6, '#2a2745'); for (const x of [32, 68]) { circle(g, x, 51, 15, '#3a3d4d', 4); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; line(g, [[x + Math.cos(a) * 4, 51 + Math.sin(a) * 4], [x + Math.cos(a + 0.5) * 12, 51 + Math.sin(a + 0.5) * 12]], 3.4, '#9aa6b8'); } } rect(g, 22, 72, 44, 8, 1, '#ffb81c', 3); text(g, '$$$', 50, 17, 20, '#7cff5b'); },
  doshik: (g) => { g.beginPath(); g.moveTo(20, 40); g.lineTo(80, 40); g.lineTo(70, 88); g.lineTo(30, 88); g.closePath(); inked(g, '#ff3b47', 6); g.save(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(26 + i * 10, 40); g.bezierCurveTo(16 + i * 12, 20, 42 + i * 7, 28, 32 + i * 10, 39); g.lineWidth = 5; g.strokeStyle = '#ffd97a'; g.stroke(); } g.restore(); line(g, [[62, 36], [82, 6]], 5, '#8a5532'); line(g, [[56, 36], [72, 6]], 5, '#8a5532'); text(g, 'ОБЕД', 50, 64, 15, '#fff'); },
  calendar: (g) => { rect(g, 18, 26, 64, 60, 6, '#fff'); rect(g, 18, 26, 64, 16, 5, '#ff3b47', 0); for (const x of [34, 66]) rect(g, x - 3, 18, 6, 15, 3, '#6b7084', 3); text(g, 'ВЧЕРА', 50, 60, 16, '#ff3b47', false); line(g, [[28, 74], [72, 74]], 3, '#c9ccda'); flame(g, 74, 92, 0.75); },
  clown: (g) => { for (const s of [-1, 1]) for (const [dx, dy] of [[28, -8], [32, 6], [24, 18]]) circle(g, 50 + s * dx, 46 + dy, 11, '#ff6b35', 4); circle(g, 50, 50, 27, '#fff3df', 6); eyes(g, 50, 44, 10, 6); circle(g, 50, 56, 8, '#ff2e3f', 4); g.beginPath(); g.arc(50, 60, 15, 0.3, 2.84); g.lineWidth = 5; g.strokeStyle = '#ff2e3f'; g.stroke(); rect(g, 38, 8, 24, 16, 2, '#3d7bff', 4); line(g, [[30, 24], [70, 24]], 6, INK); },
  meeting: (g) => { const cs = ['#ff6b35', '#22d3ee', '#7cff5b', '#ff4fa3']; rect(g, 10, 18, 80, 62, 5, '#2a2745'); for (let i = 0; i < 4; i++) { const x = 15 + (i % 2) * 36, y = 23 + (i >> 1) * 27; rect(g, x, y, 34, 25, 3, cs[i], 0); circle(g, x + 17, y + 11, 6, '#ffe0c4', 2); rect(g, x + 7, y + 18, 20, 7, 4, '#ffffff', 0); } text(g, 'Zzz', 72, 16, 16, '#fff'); },
  money: (g) => { for (const [x, y, a] of [[46, 62, -0.25], [54, 52, 0.12]] as const) { g.save(); g.translate(x, y); g.rotate(a); rect(g, -34, -17, 68, 34, 4, '#59c36a', 5); circle(g, 0, 0, 11, '#d8f5c0', 3); text(g, '₽', 0, 1, 14, '#1f7a3a', false); g.restore(); } flame(g, 76, 52, 0.85); flame(g, 58, 36, 0.6); },
  pigeon: (g) => { g.beginPath(); g.ellipse(54, 60, 29, 18, 0.2, 0, TAU); inked(g, '#9aa6b8', 6); circle(g, 30, 36, 13, '#7b88a0', 5); line(g, [[32, 48], [38, 54]], 14, '#8fb7a0'); g.beginPath(); g.moveTo(18, 36); g.lineTo(6, 41); g.lineTo(19, 43); g.closePath(); inked(g, '#ffb14a', 3); circle(g, 28, 33, 4, '#ff6b35', 2); line(g, [[48, 78], [46, 92]], 4, '#ff6b35'); line(g, [[60, 78], [62, 92]], 4, '#ff6b35'); text(g, 'я ИИ', 70, 20, 14, '#fff'); },
  void: (g) => { radial(g, 50, 50, 40, [[0, 'rgba(0,0,0,.95)'], [0.6, 'rgba(20,16,40,.9)'], [1, 'rgba(20,16,40,0)']]); text(g, '404', 50, 51, 25, '#fff', false); },
} satisfies Record<string, Pic>;
export type Picture = keyof typeof PICTURES;

const BACKS = [['#9fd8ff', '#d9f2ff'], ['#ffd6a8', '#fff0d9'], ['#c8b6ff', '#ece4ff'], ['#a8ecc4', '#e2fbec'], ['#ffb8d6', '#ffe6f1'], ['#ffe27a', '#fff6cf']] as const;
export function drawPicture(g: G, size: number, name: Picture, seed: number): void {
  g.save(); g.scale(size / 100, size / 100);
  const [a, b] = BACKS[seed % BACKS.length], l = g.createLinearGradient(0, 0, 0, 100); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, 100, 100);
  g.fillStyle = 'rgba(40,30,70,.16)'; g.beginPath(); g.ellipse(50, 92, 32, 6, 0, 0, TAU); g.fill();
  // Чуть разный наклон и масштаб: одна и та же картинка в соседних клетках не выглядит копией
  g.translate(50, 50); g.rotate((((seed * 37) % 11) - 5) * 0.022); g.scale(0.94 + ((seed * 13) % 7) * 0.012, 0.94 + ((seed * 13) % 7) * 0.012); if ((seed * 7) % 3 === 0 && name !== 'code' && name !== 'calendar' && name !== 'doshik' && name !== 'void' && name !== 'pigeon' && name !== 'gpu' && name !== 'meeting' && name !== 'money' && name !== 'brain') g.scale(-1, 1);
  g.translate(-50, -50);
  PICTURES[name](g);
  g.restore();
}
