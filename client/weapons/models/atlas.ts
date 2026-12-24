/**
 * Общий атлас наклеек, надписей и экранов оружия: одна текстура на всё, рисуется кодом при первом обращении.
 * Картинки описаны в условных точках, а рисуются в RES раз крупнее, чтобы буквы были чёткими у самого глаза.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';

const WIDTH = 1024, HEIGHT = 1024, RES = 2;
/** Одна точка настоящей текстуры в долях ширины и высоты: нужна гравировке. */
export const ATLAS_TEXEL = [1 / (WIDTH * RES), 1 / (HEIGHT * RES)] as const;
const PAD = 4;
export type G = CanvasRenderingContext2D;
export type Draw = (g: G, w: number, h: number) => void;
export const FONT = '"Arial Black", "DejaVu Sans", Arial, sans-serif';

/** Надпись по центру точки; max — предельная ширина. */
export function text(g: G, s: string, x: number, y: number, px: number, color: string, max?: number, weight = 900) {
  g.font = `${weight} ${px}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, x, y, max);
}
/** Скруглённый прямоугольник. */
export function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}

const CELLS = {
  /** Прозрачное место: детали без картинки. */
  blank: { w: 48, h: 48, draw: () => {} },
  pay: { w: 120, h: 60, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 8, '#ffd23f'); text(g, 'ВСТАВЬ', w / 2, h * 0.32, 20, '#1b1a2b'); text(g, 'ТОКЕН ▼', w / 2, h * 0.7, 20, '#c2410c'); } },
  rtx: { w: 380, h: 60, draw: (g, _w, h) => {
    g.save(); g.transform(1, 0, -0.16, 1, 5, 0);
    g.font = `900 21px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#d9ffc2'; g.fillText('ГЕФОРС', 12, 17, 96); g.fillStyle = '#8dff4a'; g.fillRect(12, 32, 96, 4); g.fillText('ТИТАНИЩЕ', 12, 47, 96);
    text(g, 'RTX', 173, h / 2 + 2, 52, '#ffffff', 112); text(g, '9090', 303, h / 2 + 2, 52, '#8dff4a', 138); g.restore();
  } },
  /** Гравировка тыльной пластины: важна только непрозрачность. */
  back: { w: 440, h: 170, draw: (g, w) => {
    text(g, 'ГЕФОРС', 150, 58, 58, '#fff', 250); text(g, '48 КИЛОВАТТ СЧАСТЬЯ', 150, 100, 20, '#fff', 250); text(g, 'не для майнинга (для майнинга)', 150, 124, 13, '#fff', 250, 700);
    g.strokeStyle = '#fff'; g.lineJoin = 'round';
    for (let i = 0; i < 5; i++) { g.lineWidth = i === 2 ? 5 : 2; g.beginPath(); g.moveTo(8, 146 + i * 5); g.lineTo(250 + i * 8, 146 + i * 5); g.lineTo(300 + i * 8, 96 + i * 5); g.lineTo(w - 6, 96 + i * 5); g.stroke(); }
    // Соты, которые к краю редеют
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const x = 306 + c * 15 + (r & 1) * 7.5, y = 14 + r * 13; if ((c * 7 + r * 5) % 9 > c) continue; g.lineWidth = 1.6; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin(k * 1.0472) * 7, y + Math.cos(k * 1.0472) * 7); g.closePath(); (r + c) % 4 ? g.stroke() : g.fill(); }
    g.lineWidth = 3; g.beginPath(); g.moveTo(8, 24); g.lineTo(60, 24); g.lineTo(74, 10); g.lineTo(290, 10); g.stroke();
  } },
  /** Наклейка на втулку вентилятора. */
  hub: { w: 128, h: 128, draw: (g, w) => {
    const c = w / 2; g.fillStyle = '#10131c'; g.beginPath(); g.arc(c, c, 63, 0, 7); g.fill(); g.strokeStyle = '#8dff4a'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, 57, 0, 7); g.stroke();
    // Всевидящее око видеокарты
    g.fillStyle = '#8dff4a'; g.beginPath(); g.moveTo(20, c - 6); g.quadraticCurveTo(c, 8, 108, c - 6); g.quadraticCurveTo(c, 100, 20, c - 6); g.fill();
    g.fillStyle = '#10131c'; g.beginPath(); g.arc(c, c - 8, 19, 0, 7); g.fill(); g.fillStyle = '#8dff4a'; g.beginPath(); g.arc(c, c - 8, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(c + 6, c - 14, 4, 0, 7); g.fill();
    text(g, 'RTX 9090', c, 99, 15, '#fff', 74); text(g, 'не совать пальцы', c, 24, 7.5, '#aeb6c8', 60);
  } },
  /** Подписи к портам, пять строк сверху вниз; ряд выбирают через sub. */
  portTags: { w: 110, h: 100, draw: (g, w) => { ['DP 1', 'DP 2', 'DP В АД', 'HDMI 2.1b', '12V-2x6'].forEach((t, i) => text(g, t, w / 2, 10 + i * 20, 15, '#14161e', w - 6)); } },
  /** Полоска значков, без которых электроника не бывает настоящей. */
  cert: { w: 230, h: 40, draw: (g, w, h) => {
    const y = 15; text(g, 'CE', 20, y, 22, '#fff'); text(g, 'EAC', 62, y, 18, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(42, 4, 40, 22); g.beginPath(); g.arc(104, y, 11, 0, 7); g.stroke(); text(g, 'FC', 104, y + 0.5, 12, '#fff');
    g.strokeRect(126, 8, 12, 14); g.beginPath(); g.moveTo(122, 3); g.lineTo(142, 27); g.moveTo(142, 3); g.lineTo(122, 27); g.stroke(); text(g, '18+', 164, y, 14, '#fff'); g.beginPath(); g.arc(164, y, 12, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(200, 4); g.lineTo(213, 26); g.lineTo(187, 26); g.closePath(); g.stroke(); text(g, '!', 200, 18, 14, '#fff'); text(g, 'НЕ ЕСТЬ · НЕ ЛИЗАТЬ · НЕ РЕФАНДИТЬ', w / 2, h - 5, 7.5, '#fff', w - 10, 700);
  } },
  /** Заводской шильдик со штрихкодом. */
  serial: { w: 220, h: 84, draw: (g, w, h) => {
    rr(g, 1, 1, w - 2, h - 2, 6, '#eef0f4'); g.textAlign = 'left'; g.fillStyle = '#15171f'; g.font = `900 13px ${FONT}`; g.textBaseline = 'middle'; g.fillText('RTX 9090 ТИТАНИЩЕ', 10, 14, 150); g.font = `700 9px ${FONT}`;
    g.fillText('S/N: КРЕДИТ-НА-36-МЕС', 10, 30, 140); g.fillText('48 КВТ · 380 В · 3 ФАЗЫ', 10, 42, 140); g.fillText('ГАРАНТИЯ: СГОРЕЛА', 10, 54, 140);
    for (let i = 0, x = 10; x < 150; i++) { const b = ((i * 7919) % 5) * 0.6 + 0.8; g.fillRect(x, 61, b, 16); x += b + ((i * 104729) % 3) * 0.8 + 1; }
    for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) { const eye = (a: number, b: number) => a < 3 && b < 3 && !(a === 1 && b === 1); if (eye(r, c) || eye(r, 10 - c) || eye(10 - r, c) || ((r > 3 || c > 3) && (r * 31 + c * 17 + r * c) % 3 === 0 && !(r < 4 && c > 6) && !(r > 6 && c < 4))) g.fillRect(158 + c * 4.8, 14 + r * 4.8, 4.9, 4.9); }
  } },
  /** Пломба: сорвать — и прощай, гарантия. */
  seal: { w: 64, h: 64, draw: (g) => { g.fillStyle = '#f4f4f6'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = '#d3232f'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); text(g, 'СНЯЛ—', 32, 24, 11, '#d3232f', 44); text(g, 'СЛОМАЛ', 32, 40, 11, '#d3232f', 44); } },
  hot: { w: 120, h: 76, draw: (g, w) => { rr(g, 1, 1, w - 2, 74, 7, '#ffcf2e'); g.strokeStyle = '#15151d'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(34, 12); g.lineTo(62, 62); g.lineTo(6, 62); g.closePath(); g.stroke(); g.fillStyle = '#15151d';
    for (let i = 0; i < 3; i++) { g.lineWidth = 3.4; g.beginPath(); g.moveTo(25 + i * 9, 55); g.bezierCurveTo(19 + i * 9, 46, 31 + i * 9, 42, 25 + i * 9, 34); g.stroke(); } text(g, 'ЖАРИТ', 90, 24, 15, '#15151d', 50); text(g, 'ЯИЧНИЦУ', 90, 42, 11, '#15151d', 50); text(g, '451 °C', 90, 59, 13, '#d3232f', 50); } },
  psu: { w: 240, h: 150, draw: (g, w, h) => {
    rr(g, 2, 2, w - 4, h - 4, 9, '#ffcf2e'); rr(g, 8, 8, w - 16, 40, 5, '#15151d'); text(g, 'БП 2400 Вт', w / 2, 29, 27, '#ffcf2e', w - 30); text(g, '80+ ФОЛЬГА', 78, 66, 20, '#15151d', 130); text(g, 'не лизать', 78, 88, 18, '#d3232f', 130);
    g.fillStyle = '#15151d'; [['+12V', '200A'], ['+5V', 'есть'], ['−∞V', 'не надо'], ['PG', 'авось']].forEach(([a, b], i) => { g.strokeStyle = '#15151d'; g.lineWidth = 1.5; g.strokeRect(152, 56 + i * 15, 78, 15); text(g, a, 171, 64 + i * 15, 9.5, '#15151d', 34); text(g, b, 211, 64 + i * 15, 9.5, '#15151d', 34); });
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(8 + i * 26, 142); g.lineTo(22 + i * 26, 142); g.lineTo(32 + i * 26, 124); g.lineTo(18 + i * 26, 124); g.fill(); }
  } },
} satisfies Record<string, { w: number; h: number; draw: Draw }>;
/** Своя картинка: имя выдаёт defineCell. */
export type OwnCell = string & { readonly ownCell: true };
export type Cell = keyof typeof CELLS | OwnCell;

/** Раскладка полками: высокие вперёд, добавленные позже — в свободный хвост. Место картинки известно до рисования. */
interface Slot { x: number; y: number; w: number; h: number; draw: Draw }
const slots = new Map<string, Slot>();
let px = 0, py = 0, shelf = 0;
function place(name: string, w: number, h: number, draw: Draw): Slot {
  if (slots.has(name)) throw new Error(`WEAPON_CELL_TWICE: картинка «${name}» уже есть в атласе`);
  if (px + w + PAD * 2 > WIDTH) { px = 0; py += shelf; shelf = 0; }
  if (py + h + PAD * 2 > HEIGHT) throw new Error(`WEAPON_ATLAS_FULL: в атласе не осталось места для «${name}»`);
  const s = { x: px + PAD, y: py + PAD, w, h, draw };
  px += w + PAD * 2; shelf = Math.max(shelf, h + PAD * 2);
  slots.set(name, s);
  return s;
}
for (const [k, c] of Object.entries(CELLS).sort((a, b) => b[1].h - a[1].h)) place(k, c.w, c.h, c.draw);

let tex: THREE.CanvasTexture | undefined;
function paintCell(g: G, s: Slot) {
  g.save(); g.scale(RES, RES); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.w, s.h); g.clip(); s.draw(g, s.w, s.h); g.restore();
}
/**
 * Своя картинка для оружия или моба: звать один раз, на верхнем уровне файла модели.
 * Размеры — в условных точках (на оружии у глаза хватает 1500–2000 на метр), рисовать в прямоугольнике 0..w, 0..h.
 */
export function defineCell(name: string, w: number, h: number, draw: Draw): OwnCell {
  const s = place(name, w, h, draw);
  if (tex) { paintCell((tex.image as HTMLCanvasElement).getContext('2d')!, s); tex.needsUpdate = true; }
  return name as OwnCell;
}

/** [u0, v0, u1, v1]: v снизу вверх, как в текстуре. */
export function cellRect(k: Cell): [number, number, number, number] {
  const s = slots.get(k);
  if (!s) throw new Error(`WEAPON_CELL_UNKNOWN: в атласе нет картинки «${k}»`);
  return [s.x / WIDTH, 1 - (s.y + s.h) / HEIGHT, (s.x + s.w) / WIDTH, 1 - s.y / HEIGHT];
}
/** Часть картинки: столбец и ряд сетки cols×rows, ряд 0 — верхний. */
export function subRect(k: Cell, col: number, row: number, cols: number, rows: number): [number, number, number, number] {
  const [u0, v0, u1, v1] = cellRect(k), du = (u1 - u0) / cols, dv = (v1 - v0) / rows;
  return [u0 + du * col, v1 - dv * (row + 1), u0 + du * (col + 1), v1 - dv * row];
}
const blankRect = cellRect('blank');
export const BLANK_UV = [(blankRect[0] + blankRect[2]) / 2, (blankRect[1] + blankRect[3]) / 2] as const;

export function atlasTexture(): THREE.CanvasTexture {
  if (!tex) {
    tex = canvasTexture(WIDTH * RES, HEIGHT * RES, (g) => { for (const s of slots.values()) paintCell(g, s); });
    // Прозрачные края наклеек без тёмной каймы: шейдер складывает уже умноженный цвет.
    tex.premultiplyAlpha = true;
    tex.anisotropy = 8;
  }
  return tex;
}
