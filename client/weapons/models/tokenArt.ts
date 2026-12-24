/** Картинки Токеномёта: эмаль, гравировка, ламповые цифры, чек. */
import { FONT, rr, text, type Draw, type G } from './atlas';
import { sheet } from './sheet';

const INK = '#1b1a2b';
const star = (g: G, x: number, y: number, r: number, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - Math.PI / 2, q = i & 1 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };

/** Рельеф монеты: важна только непрозрачность. */
const coin: Draw = (g) => {
  g.translate(52, 52); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 30.5, 0, 7); g.stroke();
  // Знак токена: «Т» с двумя перекладинами
  g.fillRect(-18, -20, 36, 8.5); g.fillRect(-4.8, -20, 9.6, 41); g.fillRect(-13, -4, 26, 4.6); g.fillRect(-13, 4, 26, 4.6);
  [...'ТОКЕН·НЕ·ДЕНЬГИ·'].forEach((c, i, all) => { g.save(); g.rotate((i / all.length) * Math.PI * 2 - 1.2); text(g, c, 0, -37, 9.5, '#fff'); g.restore(); });
};

/** Вывеска на левом боку: буквы с тенью цвета меди, под ними цена вопроса. */
const logo: Draw = (g, w) => {
  g.save(); g.transform(1, 0, -0.14, 1, 8, 0);
  g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 47px ${FONT}`;
  for (const [d, c] of [[3.4, '#c9862a'], [0, INK]] as const) { g.fillStyle = c; g.fillText('ТОКЕНОМЁТ', w / 2 + d, 27 + d, w - 26); }
  g.fillStyle = '#fff6e0'; g.globalAlpha = 0.9; for (let i = 0; i < 3; i++) g.fillRect(12, 19 + i * 7, w - 40, 0.9); g.globalAlpha = 1;
  g.restore();
  g.fillStyle = '#c2410c'; g.fillRect(6, 53, 62, 2.4); g.fillRect(w - 68, 53, 62, 2.4); star(g, 78, 54, 5.5); star(g, w - 78, 54, 5.5);
  text(g, '₽0.03 ЗА 1K · БЮДЖЕТ НЕ РЕЗИНОВЫЙ', w / 2, 55, 10.6, INK, w - 176); text(g, 'МОДЕЛЬ 1K/М · ПИТАНИЕ ОТ ЗАРПЛАТЫ', w / 2, 67, 7.4, '#8a6a3a', w - 176);
};

/** Ламповые цифры: семь сегментов, негорящие видны еле-еле, поверх — сеточка электрода. */
const SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f], DW = 34;
const vfd: Draw = (g) => {
  const bar = ([x0, y0, x1, y1]: readonly [number, number, number, number]) => { const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, t = 2.9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + ux * t - uy * t, y0 + uy * t + ux * t); g.lineTo(x1 - ux * t - uy * t, y1 - uy * t + ux * t); g.lineTo(x1, y1); g.lineTo(x1 - ux * t + uy * t, y1 - uy * t - ux * t); g.lineTo(x0 + ux * t + uy * t, y0 + uy * t - ux * t); g.closePath(); g.fill(); };
  const L = 8, R = 25, T = 6, M = 25, B = 44, q = 0.9;
  const segs = [[L + q, T, R - q, T], [R, T + q, R, M - q], [R, M + q, R, B - q], [L + q, B, R - q, B], [L, M + q, L, B - q], [L, T + q, L, M - q], [L + q, M, R - q, M]] as const;
  for (let d = 0; d < 10; d++) {
    g.save(); g.beginPath(); g.rect(d * DW, 0, DW, 50); g.clip(); g.translate(d * DW + 2, 0); g.transform(1, 0, -0.07, 1, 1.6, 0); g.fillStyle = '#fff';
    segs.forEach((s, i) => { const on = (SEG[d] >> i) & 1; if (!on) { g.globalAlpha = 0.045; bar(s); return; } g.globalAlpha = 1; g.shadowColor = '#fff'; g.shadowBlur = 7; bar(s); g.shadowBlur = 0; });
    g.restore();
  }
  g.globalAlpha = 0.05; g.fillStyle = '#fff'; for (let x = 0; x < DW * 10; x += 2.6) g.fillRect(x, 0, 0.6, 50);
};

/** Чек: печатается с каждым выстрелом. */
const receipt: Draw = (g, w, h) => {
  g.fillStyle = '#ddd6c6'; g.fillRect(0, 0, w, h); const at = (s: string, y: number, px: number, c = '#22232c', b = 900) => text(g, s, w / 2, y, px, c, w - 10, b);
  const row = (a: string, b: string, y: number) => { g.font = `700 9.6px ${FONT}`; g.textBaseline = 'middle'; g.fillStyle = '#22232c'; g.textAlign = 'left'; g.fillText(a, 6, y, 58); g.textAlign = 'right'; g.fillText(b, w - 6, y, 34); };
  const cut = (y: number) => { g.fillStyle = '#22232c'; for (let x = 6; x < w - 6; x += 5) g.fillRect(x, y, 3, 1.2); };
  at('ООО «ГИГАЧЁ»', 13, 14); at('КАССОВЫЙ ЧЕК', 26, 8.5); cut(35);
  row('ТОКЕНЫ', '30 шт', 45); row('ПОДУМАТЬ', '4 096', 57); row('ИЗВИНИТЬСЯ', '8 192', 69); row('СОВРАТЬ', '0 ₽', 81); row('НДС', 'ДА', 93); cut(101);
  at('ИТОГО:', 113, 13); at('ДОРОГО', 131, 21, '#c2261c'); cut(145); at('СПАСИБО, ЧТО', 156, 9.5); at('ПЛАТИТЕ ЗА ВОЗДУХ', 167, 9.5);
  g.fillStyle = '#22232c'; for (let i = 0, x = 10; x < w - 12; i++) { const b = ((i * 7919) % 4) * 0.6 + 0.9; g.fillRect(x, 178, b, 24); x += b + ((i * 104729) % 3) * 0.7 + 1; }
  at('ВОЗВРАТА НЕТ', 212, 10); at('И НЕ БУДЕТ', 224, 10); cut(236);
};

/** Стрелочный прибор на затыльнике: сколько осталось от бюджета. */
const budget: Draw = (g) => {
  g.fillStyle = '#f6ecd4'; g.beginPath(); g.arc(58, 58, 57, 0, 7); g.fill(); g.lineWidth = 9;
  for (const [c, a, b] of [['#d3232f', 0.8, 1.1], ['#e8a317', 1.1, 1.45], ['#3f9d55', 1.45, 2.2]] as const) { g.strokeStyle = c; g.beginPath(); g.arc(58, 58, 42, a * Math.PI, b * Math.PI); g.stroke(); }
  g.strokeStyle = INK; for (let i = 0; i <= 14; i++) { const a = (0.8 + i * 0.1) * Math.PI, m = i % 7 === 0 || i === 7; g.lineWidth = m ? 3.4 : 1.6; g.beginPath(); g.moveTo(58 + Math.cos(a) * 51, 58 + Math.sin(a) * 51); g.lineTo(58 + Math.cos(a) * (m ? 35 : 43), 58 + Math.sin(a) * (m ? 35 : 43)); g.stroke(); }
  text(g, 'БЮДЖЕТ', 58, 38, 12.5, INK, 56); text(g, '× ЗАРПЛАТА', 58, 84, 8.5, INK, 56); text(g, '0', 27, 66, 11, '#d3232f'); text(g, '∞', 90, 66, 13, '#3f7d4a');
};
/** Гравированная табличка на затыльнике. */
const plate: Draw = (g, w) => { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.roundRect(3, 3, w - 6, 40, 5); g.stroke(); text(g, 'НЕ КОРМИТЬ НАЛИЧКОЙ', w / 2, 17, 16, '#fff', w - 24); text(g, 'ТОЛЬКО ТОКЕНЫ · СДАЧИ НЕТ', w / 2, 33, 10.5, '#fff', w - 24); };
/** Прейскурант на правом боку. */
const price: Draw = (g, w, h) => {
  rr(g, 1, 1, w - 2, h - 2, 7, '#1c1f2b'); g.strokeStyle = '#d9a02e'; g.lineWidth = 2; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 5); g.stroke(); text(g, 'ТАРИФЫ', w / 2, 18, 15, '#ffcf4a');
  [['ПУЛЯ', '1 ТОК'], ['ОЧЕРЕДЬ', 'ИПОТЕКА'], ['ПОПАСТЬ', 'ПО ПОДПИСКЕ'], ['ПРОМАЗАТЬ', 'БЕСПЛАТНО']].forEach(([a, b], i) => { const y = 36 + i * 15; g.font = `900 10.5px ${FONT}`; g.fillStyle = '#f3e6cc'; g.textAlign = 'left'; g.fillText(a, 13, y, 74); g.textAlign = 'right'; g.fillStyle = '#ffcf4a'; g.fillText(b, w - 13, y, 88); g.fillStyle = '#6b6f80'; for (let x = 88; x < 98; x += 4) g.fillRect(x, y + 3, 1.6, 1.6); });
};
/** Крышка воронки: куда сыпать. */
const feed: Draw = (g, w) => {
  g.fillStyle = '#22120c'; text(g, 'ТОКЕНЫ', w / 2, 20, 26, '#22120c', w - 6); text(g, 'СЮДА', w / 2, 46, 26, '#22120c', w - 6);
  for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * 0.2; g.beginPath(); g.moveTo(22, 64 + i * 24); g.lineTo(w / 2, 84 + i * 24); g.lineTo(w - 22, 64 + i * 24); g.lineTo(w - 22, 73 + i * 24); g.lineTo(w / 2, 94 + i * 24); g.lineTo(22, 73 + i * 24); g.closePath(); g.fill(); } g.globalAlpha = 1;
};

/** Все картинки ствола одним листом: ART — сам лист, PIC — где на нём что лежит. */
export const { cell: ART, sub: PIC } = sheet('token/art', 1016, 88, {
  feed: [0, 0, 0.58, 120, 150, feed], budget: [71, 0, 0.75, 116, 116, budget], coin: [159, 0, 0.83, 104, 104, coin], receipt: [247, 0, 0.72, 104, 250, receipt, true],
  logo: [428, 0, 0.79, 380, 72, logo], plate: [428, 58, 0.64, 220, 46, plate], vfd: [730, 0, 0.8, DW * 10, 50, vfd], price: [730, 41, 0.48, 200, 96, price],
});
