/**
 * Общий атлас наклеек, надписей и экранов оружия: одна текстура на всё, рисуется кодом при первом обращении.
 * Картинки описаны в условных точках, а рисуются в RES раз крупнее, чтобы буквы были чёткими у самого глаза.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';

const WIDTH = 1024, HEIGHT = 1536, RES = 2;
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

/** Подписи клавиш: пять рядов по четырнадцать, левый верхний — Esc. */
export const KEYS = [
  ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
  ['Tab', 'Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ', '\\'],
  ['Cps', 'Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э', '↵', '↵'],
  ['⇧', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', '.', '↑', 'Del', 'End'],
  ['Ctl', 'AI', 'Alt', 'C', 'V', '', '', '', 'C', 'V', '←', '↓', '→', '?'],
] as const;

const captcha = (pics: string[], title: string): Draw => (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3d7bff'; g.fillRect(6, 6, w - 12, 26);
  text(g, title, w / 2, 20, 14, '#fff', w - 18);
  const s = (w - 12 - 8) / 3, y0 = 36, sh = (h - y0 - 6 - 8) / 3;
  pics.forEach((e, i) => {
    const x = 6 + (i % 3) * (s + 4), y = y0 + Math.floor(i / 3) * (sh + 4);
    const day = ['#a8d8ff', '#c9e6b0', '#ffd9a0', '#d8c8ff'][(i * 7 + pics.length) % 4];
    g.fillStyle = day; g.fillRect(x, y, s, sh); g.fillStyle = '#7d8598'; g.fillRect(x, y + sh * 0.72, s, sh * 0.28);
    drawPic(g, e, x, y, s, sh);
  });
};
/** Картинки капчи рисуем сами: шрифта с эмодзи на машине может не быть. */
function drawPic(g: G, kind: string, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === 'light') {
    rr(g, cx - w * 0.16, y + h * 0.1, w * 0.32, h * 0.72, 4, '#22242e');
    ['#ff3b47', '#ffd23f', '#3ddc5b'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(cx, y + h * (0.24 + i * 0.22), h * 0.085, 0, 7); g.fill(); });
  } else if (kind === 'bus') {
    rr(g, x + w * 0.1, y + h * 0.28, w * 0.8, h * 0.44, 5, '#ffb020'); g.fillStyle = '#26303f';
    for (let i = 0; i < 3; i++) g.fillRect(x + w * (0.17 + i * 0.24), y + h * 0.35, w * 0.17, h * 0.15);
    for (const k of [0.28, 0.72]) { g.beginPath(); g.arc(x + w * k, y + h * 0.74, h * 0.09, 0, 7); g.fill(); }
  } else if (kind === 'hydrant') {
    g.fillStyle = '#e2362f'; g.beginPath(); g.arc(cx, y + h * 0.3, w * 0.16, Math.PI, 0); g.fill();
    g.fillRect(cx - w * 0.14, y + h * 0.3, w * 0.28, h * 0.46); g.fillRect(cx - w * 0.28, y + h * 0.42, w * 0.56, h * 0.14); g.fillRect(cx - w * 0.2, y + h * 0.74, w * 0.4, h * 0.09);
  } else if (kind === 'zebra') {
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(x + w * (0.08 + i * 0.23), y + h * 0.5, w * 0.14, h * 0.42);
  } else if (kind === 'robot') {
    rr(g, cx - w * 0.28, cy - h * 0.26, w * 0.56, h * 0.5, 6, '#e9eef2'); g.fillStyle = '#10a37f';
    for (const k of [-0.13, 0.13]) { g.beginPath(); g.arc(cx + w * k, cy - h * 0.04, w * 0.07, 0, 7); g.fill(); }
    g.fillRect(cx - w * 0.14, cy + h * 0.1, w * 0.28, h * 0.05); g.fillRect(cx - 1.5, cy - h * 0.42, 3, h * 0.16);
  } else if (kind === 'cat') {
    g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(cx, cy + h * 0.05, w * 0.27, 0, 7); g.fill();
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx + k * w * 0.26, cy - h * 0.34); g.lineTo(cx + k * w * 0.05, cy - h * 0.18); g.lineTo(cx + k * w * 0.27, cy); g.fill(); }
    g.fillStyle = '#22242e'; for (const k of [-0.1, 0.1]) { g.beginPath(); g.arc(cx + w * k, cy, w * 0.04, 0, 7); g.fill(); }
    g.fillRect(cx - w * 0.03, cy + h * 0.09, w * 0.06, h * 0.04);
  } else throw new Error(`WEAPON_PIC_UNKNOWN: нет рисунка капчи «${kind}»`);
}

const CELLS = {
  /** Прозрачное место: детали без картинки. */
  blank: { w: 48, h: 48, draw: () => {} },
  keys: { w: 616, h: 220, draw: (g, w, h) => {
    const cw = w / 14, ch = h / 5;
    KEYS.forEach((row, r) => row.forEach((k, c) => { if (k) text(g, k, (c + 0.5) * cw, (r + 0.52) * ch, k.length > 1 ? 17 : 29, '#fff', cw - 8); }));
  } },
  coin: { w: 96, h: 96, draw: (g, w, h) => {
    g.fillStyle = '#ffc21f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff2a8'; g.lineWidth = 7; g.beginPath(); g.arc(48, 48, 37, 0, 7); g.stroke();
    g.fillStyle = '#7a3b00'; g.fillRect(26, 26, 44, 12); g.fillRect(41, 26, 14, 46); g.fillStyle = '#fff2a8'; g.fillRect(30, 50, 36, 6);
  } },
  tokenLogo: { w: 300, h: 60, draw: (g, w, h) => { text(g, 'ТОКЕНОМЁТ', w / 2, h * 0.42, 40, '#1b1a2b', w - 8); text(g, '₽0.03 / 1K · бюджет не резиновый', w / 2, h * 0.86, 13, '#c2410c', w - 8); } },
  pay: { w: 120, h: 60, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 8, '#ffd23f'); text(g, 'ВСТАВЬ', w / 2, h * 0.32, 20, '#1b1a2b'); text(g, 'ТОКЕН ▼', w / 2, h * 0.7, 20, '#c2410c'); } },
  hallu: { w: 260, h: 84, draw: (g, w, h) => { g.lineJoin = 'round'; g.font = `900 66px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#1b1a2b'; g.lineWidth = 12; g.strokeText('9000', w / 2, h * 0.54, w - 14); text(g, '9000', w / 2, h * 0.54, 66, '#7cff5b', w - 14); } },
  trust: { w: 200, h: 60, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 10, '#fff3df'); text(g, '100% ФАКТЫ*', w / 2, h * 0.38, 22, '#ff3b47', w - 12); text(g, '* источник: я придумал', w / 2, h * 0.76, 12, '#1b1a2b', w - 12); } },
  /** Светящийся логотип на верхней кромке: фон прозрачный. */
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
  portTags: { w: 110, h: 100, draw: (g, w) => { ['DP 1', 'DP 2', 'DP В АД', 'HDMI 2.1b', '12V-2x6'].forEach((t, i) => text(g, t, w / 2, 10 + i * 20, 15, '#fff', w - 6)); } },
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
  diffLogo: { w: 300, h: 60, draw: (g, w, h) => { text(g, 'ДИФФУЗОР', w / 2, h * 0.42, 42, '#1b1a2b', w - 8); ['#22d3ee', '#ff4fa3', '#ffd23f', '#1b1a2b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(30 + i * 62, h - 11, 54, 7); }); } },
  jam: { w: 200, h: 60, draw: (g, w, h) => { text(g, 'ЗАМЯТИЕ', w / 2, h * 0.3, 24, '#ffffff', w - 8); text(g, 'ОДНОГО ПАЛЬЦА', w / 2, h * 0.72, 20, '#ffffff', w - 8); } },
  sheet: { w: 130, h: 160, draw: (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); drawPic(g, 'cat', 14, 8, 102, 92); g.fillStyle = '#8b90a3'; for (let i = 0; i < 5; i++) g.fillRect(14, 108 + i * 9, i === 4 ? 50 : 102, 4); } },
  water: { w: 260, h: 110, draw: (g, w, h) => { rr(g, 0, 0, w, h, 8, '#1f6fe0'); text(g, 'ВОДА', w / 2, 36, 46, '#fff', w - 14); text(g, 'ДЛЯ ТЕХНИЧЕСКИХ НУЖД', w / 2, 70, 17, '#ffd23f', w - 16); text(g, 'и моральной поддержки', w / 2, 92, 14, '#bfe6ff', w - 16); } },
  dial: { w: 96, h: 96, draw: (g) => {
    g.fillStyle = '#fbfaf5'; g.beginPath(); g.arc(48, 48, 47, 0, 7); g.fill(); g.lineWidth = 9;
    [['#ff3b47', 0.75, 1.15], ['#ffd23f', 1.15, 1.7], ['#3ddc5b', 1.7, 2.25]].forEach(([c, a, b]) => { g.strokeStyle = c as string; g.beginPath(); g.arc(48, 48, 36, (a as number) * Math.PI, (b as number) * Math.PI); g.stroke(); });
    text(g, 'Н₂О', 48, 70, 15, '#1b1a2b');
  } },
  digits: { w: 330, h: 48, draw: (g, w, h) => { for (let i = 0; i < 10; i++) text(g, String(i), (i + 0.5) * 30, h / 2 + 2, 42, '#fff', 27); g.fillStyle = '#fff'; g.fillRect(306, 21, 18, 7); } },
  mug: { w: 330, h: 110, draw: (g, w, h) => {
    text(g, 'ЛУЧШИЙ', w * 0.27, h * 0.32, 34, '#ff3b47', w * 0.46); text(g, 'СОТРУДНИК', w * 0.27, h * 0.68, 28, '#1b1a2b', w * 0.46);
    text(g, 'уволен', w * 0.76, h * 0.36, 26, '#7b3ff2', w * 0.42); text(g, '01.04', w * 0.76, h * 0.68, 24, '#1b1a2b', w * 0.42);
  } },
  capA: { w: 150, h: 168, draw: captcha(['light', 'bus', 'cat', 'zebra', 'light', 'hydrant', 'robot', 'light', 'bus'], 'ГДЕ СВЕТОФОРЫ?') },
  capB: { w: 150, h: 168, draw: captcha(['cat', 'cat', 'robot', 'cat', 'robot', 'cat', 'hydrant', 'cat', 'cat'], 'НАЙДИ РОБОТА') },
  capC: { w: 150, h: 150, draw: (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); rr(g, 14, 38, 34, 34, 5, '#dfe5f2'); g.strokeStyle = '#8b90a3'; g.lineWidth = 4; g.strokeRect(16, 40, 30, 30);
    g.strokeStyle = '#1fb45a'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 54); g.lineTo(30, 66); g.lineTo(50, 34); g.stroke();
    text(g, 'Я НЕ', 98, 44, 26, '#1b1a2b'); text(g, 'РОБОТ', 98, 72, 24, '#1b1a2b', 84); text(g, 'честно-честно', w / 2, 116, 16, '#7b8296', w - 16);
  } },
  deer: { w: 240, h: 60, draw: (g, w, h) => {
    g.fillStyle = '#d8c08a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f6b46';
    for (let i = 0; i < 24; i++) { g.fillRect(i * 10, 0, 5, 5); g.fillRect(i * 10 + 5, h - 5, 5, 5); }
    g.fillStyle = '#a5282f';
    for (let k = 0; k < 4; k++) { const x = 14 + k * 60; g.fillRect(x + 4, 26, 24, 10); g.fillRect(x + 4, 36, 4, 12); g.fillRect(x + 24, 36, 4, 12); g.fillRect(x + 24, 18, 6, 10); g.fillRect(x + 28, 16, 10, 7); g.fillRect(x + 26, 8, 3, 8); g.fillRect(x + 33, 8, 3, 8); g.fillRect(x + 22, 8, 6, 3); }
  } },
  watch: { w: 72, h: 72, draw: (g) => { rr(g, 0, 0, 72, 72, 14, '#0c0f1a'); text(g, '18:01', 36, 26, 21, '#22d3ee'); text(g, 'ОВЕРТАЙМ', 36, 50, 11, '#ff6b35', 62); } },
  kbBack: { w: 330, h: 110, draw: (g, w, h) => {
    text(g, 'НЕ БИТЬ ПО ЛИЦУ', w / 2, 26, 30, '#ffd23f', w - 12); text(g, '(гарантия не распространяется)', w / 2, 52, 15, '#aeb6c8', w - 12);
    text(g, 'SWITCHES: BLUE · НЕРВЫ: НЕТ', w / 2, 76, 15, '#7b8296', w - 12); g.fillStyle = '#aeb6c8'; for (let i = 0; i < 60; i++) g.fillRect(45 + i * 4, h - 18, (i * 5) % 3 + 1, 13);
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
