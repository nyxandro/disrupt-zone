/** Надписи и картинки этажей HR: бумага и пластик — на листах 1024 (мир склеит их в общий), всё светящееся — на одном большом. */
import type { Region } from '../../../world/props/build';
import { FAT, HAND, SANS, block, cat, dot, fill, heart, icon, line, paperMat, picture, poop, robot, rr, screenMat, skull, text, type G } from '../../../world/props/paint';
import { smile } from './skins';

export const INK = '#3a1846';
export interface Def { w: number; h: number; draw(g: G, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });

/** Укладка полками на листы W×H. */
function pack(key: string, defs: Record<string, Def>, W: number, H: number, material: typeof paperMat): Map<string, Region> {
  const sheets: { name: string; d: Def; x: number; y: number }[][] = [[]], out = new Map<string, Region>();
  let x = 0, y = 0, row = 0;
  for (const [name, d] of Object.entries(defs).sort((a, b) => b[1].h - a[1].h)) {
    if (d.w > W || d.h > H) throw new Error(`HR_ART_TOO_BIG: картинка ${name} не помещается в лист ${key} ${W}×${H}`);
    if (x + d.w > W) { x = 0; y += row + 4; row = 0; }
    if (y + d.h > H) { sheets.push([]); x = y = row = 0; }
    sheets.at(-1)!.push({ name, d, x, y }); x += d.w + 4; row = Math.max(row, d.h);
  }
  sheets.forEach((spots, n) => {
    const m = material(picture(`hr-${key}${n}`, W, H, (g) => { for (const s of spots) { g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.d.w, s.d.h); g.clip(); s.d.draw(g, s.d.w, s.d.h); g.restore(); } }));
    for (const s of spots) out.set(s.name, { mat: m, u0: (s.x + 1) / W, u1: (s.x + s.d.w - 1) / W, v0: 1 - (s.y + s.d.h - 1) / H, v1: 1 - (s.y + 1) / H });
  });
  return out;
}

// ───────────────────────── Генеральная: лицо для портретов, экранов и марок ─────────────────────────
/** Рисует её по плечи в квадрате 200×200 с центром в нуле. mood: 0 улыбка, 1 оскал. */
export function general(g: G, mood: 0 | 1 = 0) {
  // Мундир с погонами.
  g.beginPath(); g.moveTo(-96, 130); g.bezierCurveTo(-92, 66, -50, 56, -24, 50); g.lineTo(24, 50); g.bezierCurveTo(50, 56, 92, 66, 96, 130); g.closePath(); g.fillStyle = '#ff4f92'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  line(g, [[-24, 50], [0, 92], [24, 50]], INK, 4, true, '#fff3ea'); for (const s of [-1, 1]) { rr(g, s * 72 - 24, 62, 48, 18, 8, '#ffc65a', INK, 4); for (let i = 0; i < 3; i++) star(g, s * 72 - 12 + i * 12, 71, 6, '#fff7d8'); for (let i = 0; i < 6; i++) line(g, [[s * 72 - 20 + i * 8, 80], [s * 72 - 20 + i * 8, 92]], '#ffc65a', 4); }
  for (const [i, c] of ['#ffc65a', '#7ff0d2', '#fff'].entries()) { fill(g, ['#7a1d5a', '#ff9cc0', '#3a8fd0'][i]!, 34 + i * 13, 96, 9, 10); dot(g, 38 + i * 13, 112, 6, c, INK, 2); }
  // Шея, голова, улей.
  fill(g, '#eab58f', -15, 34, 30, 26); g.beginPath(); g.moveTo(-58, -10); g.bezierCurveTo(-78, -90, -46, -138, 0, -138); g.bezierCurveTo(46, -138, 78, -90, 58, -10); g.closePath(); g.fillStyle = '#ffb92e'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(190,100,20,.6)'; g.lineWidth = 4; for (const y of [-112, -88, -64]) { g.beginPath(); g.ellipse(0, y, 52 - (y + 64) * -0.28, 13, 0, 0.3, 2.84); g.stroke(); }
  g.beginPath(); g.ellipse(0, -2, 50, 52, 0, 0, 7); g.fillStyle = '#ffd3b0'; g.fill(); g.strokeStyle = INK; g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 34, 14, 11, 0, 7); g.fillStyle = 'rgba(255,90,140,.45)'; g.fill(); }
  g.beginPath(); g.moveTo(-50, -16); g.bezierCurveTo(-44, -58, 34, -62, 50, -16); g.bezierCurveTo(20, -34, -18, -34, -50, -16); g.fillStyle = '#ffb92e'; g.fill(); g.stroke();
  // Очки-кошки, глаза, рот.
  for (const s of [-1, 1]) { line(g, [[s * 6, -8], [s * 14, 6], [s * 34, 6], [s * 50, -26], [s * 22, -18]], '#7a1d5a', 6, true, '#fff'); dot(g, s * 25, -7, 7, '#12b7a6'); dot(g, s * 25, -7, 3.6, INK); line(g, mood ? [[s * 44, -40], [s * 12, -24]] : [[s * 46, -34], [s * 28, -44], [s * 12, -36]], '#a8641c', 6); }
  line(g, [[-5, 8], [0, 12], [5, 8]], '#c98a62', 4);
  g.beginPath(); g.moveTo(-32, 20); g.quadraticCurveTo(0, 30, 32, 20); g.quadraticCurveTo(24, 48, 0, 48); g.quadraticCurveTo(-24, 48, -32, 20); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#ff1f62'; g.lineWidth = 6; g.stroke(); g.strokeStyle = 'rgba(90,40,90,.5)'; g.lineWidth = 2; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 7.5, 24); g.lineTo(i * 6.5, 45); g.stroke(); }
  for (const s of [-1, 1]) dot(g, s * 51, 14, 6, '#ffc65a', INK, 2);
}
export function star(g: G, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
const stampMark = (g: G, x: number, y: number, s: string, size: number, a = -0.22) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#e01b3e'; g.font = `900 ${size}px ${FAT}`; const w = g.measureText(s).width + size * 0.7; g.lineWidth = size * 0.12; g.strokeRect(-w / 2, -size * 0.72, w, size * 1.44); g.lineWidth = size * 0.04; g.strokeRect(-w / 2 + size * 0.14, -size * 0.58, w - size * 0.28, size * 1.16); text(g, s, 0, size * 0.04, { size, color: '#e01b3e' }); g.restore(); };
const sheet = (g: G, w: number, h: number, bg = '#fffaf2') => { fill(g, bg, 0, 0, w, h); };

// ───────────────────────── Бумага и пластик ─────────────────────────
const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT) => D(w, h, (g) => { fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); } block(g, lines, 16, 8, w - 32, h - 16, { color: ink, font }); });
const poster = (bg: string, top: string[], bottom: string[], pic: (g: G) => void, ink = INK, accent = '#ff3f86') => D(340, 470, (g, w, h) => {
  fill(g, bg, 0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); block(g, top, 30, 26, w - 60, 92, { color: ink }); g.save(); g.translate(w / 2, 232); pic(g); g.restore(); fill(g, accent, 14, h - 122, w - 28, 108); block(g, bottom, 30, h - 116, w - 60, 96, { color: '#fff' });
});
const TAGS: Record<string, Def> = {
  p0: poster('#ffd3e2', ['УЛЫБАЙСЯ!'], ['КАМЕРА СЧИТАЕТ', 'ЗУБЫ'], (g) => { dot(g, 0, 0, 92, '#ffd23f', INK, 8); smile(g, 0, 0, 84, INK, 13); }),
  p1: poster('#bdf0df', ['МЫ — СЕМЬЯ'], ['НА СЕМЬЮ НЕ ПОДАЮТ', 'В ТРУДОВУЮ'], (g) => { for (const [x, s, c] of [[-70, 0.7, '#ff8fb8'], [0, 1, '#6a3c7c'], [70, 0.7, '#ff8fb8']] as const) { g.save(); g.translate(x, 20); g.scale(s, s); dot(g, 0, -52, 34, '#ffd3b0', INK, 7); rr(g, -44, -14, 88, 96, 30, c, INK, 7); smile(g, 0, -54, 30, INK, 5); g.restore(); } }),
  p2: poster('#fff0d2', ['ВЫГОРАНИЕ —'], ['ЭТО ПРОСТО', 'СВЕТ КАРЬЕРЫ'], (g) => { rr(g, -26, -30, 52, 120, 10, '#fff', INK, 7); line(g, [[0, -30], [0, -48]], INK, 7); g.save(); g.translate(0, -84); g.beginPath(); g.ellipse(0, 0, 24, 42, 0, 0, 7); g.fillStyle = '#ff8a3a'; g.fill(); g.beginPath(); g.ellipse(0, 10, 12, 24, 0, 0, 7); g.fillStyle = '#ffe36a'; g.fill(); g.restore(); }),
  p3: poster('#d9c9ff', ['МЕЧТАЙ', 'ТИШЕ'], ['МЕШАЕШЬ', 'РАБОТАТЬ'], (g) => { rr(g, -100, -56, 200, 112, 56, '#fff', INK, 8); block(g, ['ЗАРПЛАТА', '(сон)'], -80, -40, 160, 80, { color: '#b9a0e8' }); dot(g, -64, 78, 13, '#fff', INK, 6); dot(g, -86, 104, 8, '#fff', INK, 5); }),
  p4: poster('#ffe2ec', ['ГИБКИЙ', 'ГРАФИК'], ['ГНЁШЬСЯ', 'КРУГЛОСУТОЧНО'], (g) => { g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 34; g.beginPath(); g.moveTo(-84, 74); g.bezierCurveTo(-90, -110, 90, -110, 84, 74); g.stroke(); g.strokeStyle = '#ff8fb8'; g.lineWidth = 20; g.stroke(); dot(g, 84, 84, 32, '#ffd3b0', INK, 7); smile(g, 84, 84, 26, INK, 5); }),
  p5: poster('#c9f3e6', ['ОБРАТНАЯ', 'СВЯЗЬ'], ['ТОЛЬКО В ОДНУ', 'СТОРОНУ'], (g) => { line(g, [[-100, 0], [40, 0]], INK, 46); line(g, [[-100, 0], [40, 0]], '#ff4f92', 30); line(g, [[30, -64], [108, 0], [30, 64]], INK, 8, true, '#ff4f92'); }),
  p6: poster('#ffe9b8', ['ЛУЧШИЙ', 'КАНДИДАТ'], ['НЕ СПОРИТ,', 'НЕ ЕСТ, НЕ ЖИВОЙ'], (g) => icon(g, 0, 6, 92, robot('#fff', '#ff4f92', 'love'))),
  p7: poster('#ffd0c6', ['КОТ МЯВОС'], ['ТОЖЕ НЕ ПРОШЁЛ', 'ИСПЫТАТЕЛЬНЫЙ'], (g) => icon(g, 0, 10, 86, cat('#ffb46a', 'hang'))),
  portrait0: D(340, 460, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, 260); q.addColorStop(0, '#8fe0cc'); q.addColorStop(1, '#1f7f7a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.5); g.scale(1.55, 1.55); general(g, 0); g.restore(); fill(g, '#ffc65a', 30, h - 62, w - 60, 44); text(g, 'ГЕНЕРАЛЬНАЯ', w / 2, h - 39, { size: 34, color: INK, max: w - 80 }); }),
  portrait1: D(340, 460, (g, w, h) => { fill(g, '#fff0e0', 0, 0, w, h); block(g, ['СОТРУДНИК', 'МЕСЯЦА'], 24, 22, w - 48, 92, { color: '#ff3f86' }); rr(g, 56, 130, w - 112, 220, 18, '#e6dbe8', INK, 6); text(g, '?', w / 2, 246, { size: 190, color: '#b7a3c0' }); block(g, ['УВОЛЕН', 'В ДЕНЬ НАГРАЖДЕНИЯ'], 28, 366, w - 56, 76, { color: INK }); }),
  portrait2: D(340, 460, (g, w, h) => { fill(g, '#4b1b52', 0, 0, w, h); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; g.fillStyle = i % 2 ? '#5e2466' : '#4b1b52'; g.beginPath(); g.moveTo(w / 2, 200); g.lineTo(w / 2 + Math.cos(a) * 500, 200 + Math.sin(a) * 500); g.lineTo(w / 2 + Math.cos(a + 0.45) * 500, 200 + Math.sin(a + 0.45) * 500); g.fill(); } icon(g, w / 2, 190, 105, robot('#e9e6f2', '#ff3b47', 'evil')); fill(g, '#ffc65a', 30, h - 104, w - 60, 86); block(g, ['ДИРЕКТОР.EXE', 'любит вас. почти'], 40, h - 98, w - 80, 74, { color: INK }); }),
  portrait3: D(340, 460, (g, w, h) => { fill(g, '#b7e6da', 0, 0, w, h); text(g, 'ДОСКА ПОЧЁТА', w / 2, 40, { size: 40, color: INK, max: w - 40 }); for (let i = 0; i < 6; i++) { const x = 34 + (i % 2) * 144, y = 76 + Math.floor(i / 2) * 122; rr(g, x, y, 128, 110, 10, '#fff', INK, 5); dot(g, x + 64, y + 46, 27, ['#ffd3b0', '#f0c39a', '#d9a07a'][i % 3]!, INK, 4); smile(g, x + 64, y + 46, 24, INK, 4); if (i !== 5) { line(g, [[x + 14, y + 14], [x + 114, y + 92]], '#e01b3e', 11); line(g, [[x + 114, y + 14], [x + 14, y + 92]], '#e01b3e', 11); } text(g, ['Паша', 'Оля', 'Гена', 'Ира', 'Тёма', 'я (HR)'][i]!, x + 64, y + 94, { size: 21, color: INK, font: SANS, weight: 800, max: 110 }); } }),
  banner0: D(250, 770, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff5a98'); q.addColorStop(1, '#a82a6c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, 190); g.scale(1.12, 1.12); general(g, 0); g.restore(); block(g, ['ОНА', 'ВИДИТ', 'ВАШЕ', 'РЕЗЮМЕ'], 18, 360, w - 36, 290, { color: '#fff3dc' }); smile(g, w / 2, 706, 42, '#ffd2e2', 8); }),
  banner1: D(250, 770, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8fe6d0'); q.addColorStop(1, '#2f9f92'); g.fillStyle = q; g.fillRect(0, 0, w, h); dot(g, w / 2, 150, 88, '#fff4e6'); smile(g, w / 2, 150, 78, '#2f9f92', 14); block(g, ['ЗДЕСЬ', 'ТЕБЯ', 'НЕ', 'ЖДУТ'], 18, 280, w - 36, 330, { color: '#fff' }); block(g, ['но рады', 'видеть'], 30, 640, w - 60, 90, { color: '#1f5f5a', font: HAND, weight: 700 }); }),
  banner2: D(250, 770, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6a3c8c'); q.addColorStop(1, '#2f1a52'); g.fillStyle = q; g.fillRect(0, 0, w, h); block(g, ['31', 'ДЕКАБРЯ'], 18, 40, w - 36, 190, { color: '#ffc65a' }); block(g, ['ПОСЛЕДНИЙ', 'РАБОЧИЙ', 'ДЕНЬ'], 18, 260, w - 36, 200, { color: '#fff' }); block(g, ['(ваш)'], 40, 480, w - 80, 80, { color: '#ff8fc0' }); icon(g, w / 2, 660, 62, heart('#ff4f92', '#fff')); }),
  box0: plaque(230, 110, '#fff8ee', ['УВОЛЕННЫЕ', '2019–2026'], INK, '#e01b3e'), box1: plaque(230, 110, '#fff8ee', ['НАДЕЖДЫ', '(мелкие)'], INK, '#4fc9ae'), box2: plaque(230, 110, '#fff8ee', ['ЖАЛОБЫ.', 'НЕ ОТКРЫВАТЬ'], '#e01b3e', INK), growth: plaque(460, 120, '#3a1846', ['ЗОНА РОСТА', '(не вашего)'], '#7ff0d2', '#7ff0d2'),
  gripe: D(240, 170, (g, w, h) => { fill(g, '#fff8ee', 0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); block(g, ['ЖАЛОБЫ И', 'ПРЕДЛОЖЕНИЯ'], 18, 14, w - 36, 78, { color: '#ff3f86' }); block(g, ['рассматриваем', 'мгновенно ↓'], 24, 98, w - 48, 58, { color: INK, font: HAND, weight: 700 }); }),
  cutout: D(480, 440, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8fe6d0'); q.addColorStop(1, '#ffd3e2'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.save(); g.translate(w / 2, 210); g.rotate((i / 16) * 6.283); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -420); g.lineTo(34, -420); g.fill(); g.restore(); }
    fill(g, '#ff4f92', 0, 0, w, 74); block(g, ['СФОТКАЙСЯ С УВОЛЬНЕНИЕМ'], 16, 10, w - 32, 54, { color: '#fff' });
    // Слева Генеральная с печатью, справа — дыра для лица и коробка с вещами.
    g.save(); g.translate(136, 236); g.scale(0.98, 0.98); general(g, 0); g.restore(); rr(g, 268, 262, 170, 210, 40, '#6a3c7c', INK, 7); rr(g, 246, 330, 214, 116, 10, '#e8b98a', INK, 7); block(g, ['МОИ ВЕЩИ', '(кружка)'], 260, 344, 186, 78, { color: INK }); dot(g, 352, 196, 62, '#1c0f2a', INK, 8); text(g, 'лицо', 352, 184, { size: 24, color: '#8d76a8' }); text(g, 'сюда', 352, 210, { size: 24, color: '#8d76a8' }); g.save(); g.translate(238, 118); stampMark(g, 0, 0, 'ОТКАЗ', 34, -0.15); g.restore();
  }),
  bell: plaque(320, 84, '#ff4f92', ['РЕСЕПШЕН'], '#fff', '#fff'), deskNote: plaque(420, 70, '#3a1846', ['ОЖИДАНИЕ: ВСЯ ЖИЗНЬ'], '#7ff0d2'), ticketHead: plaque(300, 110, '#ff4f92', ['ТАЛОНЫ', 'В НИКУДА'], '#fff'),
  ticket: D(150, 230, (g, w, h) => { sheet(g, w, h); text(g, 'ВАШ НОМЕР', w / 2, 30, { size: 20, color: INK }); block(g, ['9 999', '999'], 10, 50, w - 20, 90, { color: '#ff3f86' }); for (let i = 0; i < 16; i++) fill(g, INK, 16 + i * 7.6, 156, 1 + ((i * 7) % 5), 40); text(g, 'перед вами: все', w / 2, 212, { size: 15, color: INK, font: SANS, weight: 700 }); }),
  turn: plaque(240, 120, '#3a1846', ['ВХОД', 'ПО УЛЫБКЕ'], '#ffd23f'), drawerA: plaque(200, 56, '#fff8ee', ['ОТКАЗЫ А–Я'], INK, INK), drawerB: plaque(200, 56, '#fff8ee', ['НАДЕЖДЫ'], INK, INK), drawerC: plaque(200, 56, '#fff8ee', ['ЖАЛОБЫ: 0'], INK, INK), drawerD: plaque(200, 56, '#fff8ee', ['СОВЕСТЬ'], INK, INK),
  folder: D(260, 330, (g, w, h) => { fill(g, '#ffb9d2', 0, 0, w, h); fill(g, '#ff8fb8', 0, 0, w, 34); rr(g, 34, 66, w - 68, 92, 8, '#fff8ee', INK, 5); block(g, ['ЛИЧНОЕ', 'ДЕЛО'], 44, 72, w - 88, 80, { color: INK }); stampMark(g, w / 2, 232, 'ОТКАЗ', 46); }),
  resume: D(220, 300, (g, w, h) => { sheet(g, w, h); rr(g, 16, 18, 66, 80, 6, '#bdeadd', INK, 4); dot(g, 49, 50, 19, '#ffd3b0', INK, 3); text(g, 'РЕЗЮМЕ', 150, 36, { size: 26, color: INK, max: 120 }); for (let i = 0; i < 12; i++) fill(g, 'rgba(58,24,70,.35)', i < 3 ? 96 : 18, 60 + i * 17, (i < 3 ? 104 : 184) - ((i * 37) % 60), 7); }),
  refused: D(220, 300, (g, w, h) => { sheet(g, w, h); for (let i = 0; i < 14; i++) fill(g, 'rgba(58,24,70,.3)', 18, 22 + i * 19, 184 - ((i * 53) % 70), 7); stampMark(g, w / 2, 160, 'ОТКАЗ', 48); }),
  refusedTag: plaque(300, 105, '#fff8ee', ['ОТКАЗ'], '#e01b3e', '#e01b3e'), loser: plaque(260, 90, '#fff8ee', ['жду с 2019'], '#e01b3e', undefined, HAND), ideal: plaque(230, 110, '#fff8ee', ['ИДЕАЛЬНЫЙ', 'КАНДИДАТ'], INK, '#ff4f92'), ideal2: plaque(230, 110, '#fff8ee', ['КУЛЬТУРНЫЙ', 'КОД: ДА'], INK, '#4fc9ae'), ideal3: plaque(230, 110, '#fff8ee', ['ГОТОВ', 'ЗА ЕДУ'], INK, '#ffb920'),
  gift0: plaque(230, 110, '#fff8ee', ['КРУЖКА', 'ВМЕСТО ПРЕМИИ'], '#e01b3e', '#e01b3e'), gift1: plaque(230, 110, '#fff8ee', ['НАБОР', 'УВОЛЕННОГО'], INK, INK), gift2: plaque(230, 110, '#fff8ee', ['НИЧЕГО', '(с любовью)'], '#ff3f86', '#ff3f86'),
  statue: D(620, 180, (g, w, h) => { fill(g, '#ffc65a', 0, 0, w, h); g.strokeStyle = '#8a4f14'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); block(g, ['ОБОЮДНО', 'ВЫГОДНОЕ РУКОПОЖАТИЕ'], 30, 20, w - 60, h - 40, { color: '#5a2a10' }); }),
  s0: plaque(420, 100, '#3a1846', ['ОЖИДАНИЕ →'], '#7ff0d2', '#7ff0d2'), s1: plaque(420, 100, '#3a1846', ['СЛУЖЕБНЫЙ ХОД'], '#ffd23f', '#ffd23f'), s2: plaque(420, 100, '#3a1846', ['КОНВЕЙЕР РЕЗЮМЕ'], '#ff8fc0', '#ff8fc0'), s3: plaque(420, 100, '#3a1846', ['К ЛЮДЯМ (ШУТКА)'], '#7ff0d2', '#7ff0d2'), s4: plaque(420, 100, '#3a1846', ['КОНВЕЙЕР'], '#ff8fc0', '#ff8fc0'), s5: plaque(420, 100, '#ffc65a', ['ГЕНЕРАЛЬНАЯ'], '#5a1240', '#5a1240'),
  lift0: D(240, 300, (g, w, h) => { fill(g, '#fff3ea', 0, 0, w, h); block(g, ['ЛИФТ', 'ЕДЕТ', 'С 2017'], 24, 60, w - 48, 180, { color: '#ff4f92' }); }), skull: D(120, 120, (g, w, h) => { fill(g, '#ff4f92', 0, 0, w, h); icon(g, w / 2, h / 2, 46, skull); }), poop: D(120, 120, (g, w, h) => { fill(g, '#ffd23f', 0, 0, w, h); icon(g, w / 2, h / 2, 46, poop); }),
  scanTop: plaque(420, 90, '#3a1846', ['СКАНЕР СУДЕБ'], '#7ff0d2', '#7ff0d2'), noSmile: D(200, 200, (g, w, h) => { fill(g, '#fff8ee', 0, 0, w, h); dot(g, 100, 100, 78, '#ffd23f', INK, 7); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.arc(100, 150, 36, Math.PI + 0.4, -0.4); g.stroke(); dot(g, 74, 78, 9, INK); dot(g, 126, 78, 9, INK); line(g, [[36, 36], [164, 164]], '#e01b3e', 17); }),
};
export type Tag = string;
let tags: Map<string, Region> | undefined;
const known = (m: Map<string, Region>, name: string) => { const r = m.get(name); if (!r) throw new Error(`HR_ART_UNKNOWN: картинки «${name}» нет`); return r; };
export const tagArt = (name: Tag): Region => known((tags ??= pack('paper', TAGS, 1024, 1024, (t) => paperMat(t, 0.55))), name);

// ───────────────────────── Светится ─────────────────────────
/** Неоновая вывеска: тёмное поле, трубка с ореолом. */
const neon = (lines: string[], c: string, hot = '#fff') => D(660, 172, (g, w, h) => {
  fill(g, '#2a1038', 0, 0, w, h); g.lineJoin = 'round'; let size = lines.length > 1 ? 66 : 108; g.font = `900 ${size}px ${FAT}`; const need = Math.max(...lines.map((l) => g.measureText(l).width)); if (need > w - 60) { size *= (w - 60) / need; g.font = `900 ${size}px ${FAT}`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.08 + 3; g.shadowColor = c; g.shadowBlur = 26; g.strokeStyle = c; g.lineWidth = size * 0.13; g.strokeText(l, w / 2, y); g.shadowBlur = 12; g.strokeText(l, w / 2, y); g.shadowBlur = 0; g.fillStyle = hot; g.fillText(l, w / 2, y); });
  g.strokeStyle = c; g.lineWidth = 5; rr(g, 10, 10, w - 20, h - 20, 40, undefined, c, 5);
});
const LIT: Record<string, Def> = {
  n0: neon(['УЛЫБАЙСЯ'], '#ff4f96'), n1: neon(['ГигаЧё ♥ HR'], '#34e6bd'), n2: neon(['ВЫ НАМ', 'НЕ ПОДХОДИТЕ'], '#ff4f96'), n3: neon(['ПЕРЕЗВОНИМ'], '#ffb93e'), n4: neon(['АРХИВ НАДЕЖД'], '#b48cff'), n5: neon(['СЛЕДУЮЩИЙ!'], '#34e6bd'),
  clock: D(300, 300, (g, w) => { const c = w / 2; fill(g, '#2a1038', 0, 0, w, w); dot(g, c, c, 142, '#fff3e4', '#ff4f96', 14); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; line(g, [[c + Math.sin(a) * 112, c - Math.cos(a) * 112], [c + Math.sin(a) * 126, c - Math.cos(a) * 126]], INK, i % 3 ? 6 : 13); } smile(g, c, c + 6, 78, '#ffb0cc', 11); line(g, [[c, c], [c - 3, c - 66]], INK, 15); line(g, [[c, c], [c - 11, c - 102]], INK, 9); dot(g, c, c, 11, '#ff4f96'); }),
  tv0: D(400, 230, (g, w, h) => { fill(g, '#2a1038', 0, 0, w, h); text(g, 'УРОВЕНЬ СЧАСТЬЯ', w / 2, 34, { size: 34, color: '#7ff0d2', max: w - 30 }); const v = [92, 71, 48, 30, 14, 3]; v.forEach((k, i) => fill(g, ['#7ff0d2', '#7ff0d2', '#ffd23f', '#ffb93e', '#ff4f96', '#ff2a3c'][i]!, 34 + i * 58, 190 - k * 1.3, 40, k * 1.3)); line(g, [[24, 192], [w - 24, 192]], '#fff', 5); text(g, 'всё идёт по плану', w / 2, 212, { size: 21, color: '#ffb7d2', max: w - 30 }); }),
  tv1: D(400, 230, (g, w, h) => { fill(g, '#5a1030', 0, 0, w, h); icon(g, 90, 118, 74, robot('#fff', '#ff3b47', 'evil')); block(g, ['ДИРЕКТОР', 'ВИДИТ, ЧТО', 'ВЫ СТОИТЕ'], 176, 26, w - 196, 180, { color: '#fff' }); }),
  tv2: D(400, 230, (g, w, h) => { fill(g, '#123a38', 0, 0, w, h); block(g, ['ДО КОНЦА ГОДА', '1 МИНУТА'], 20, 18, w - 40, 104, { color: '#ffd23f' }); block(g, ['до зарплаты: ∞'], 40, 136, w - 80, 60, { color: '#ff8fc0' }); }),
  tv3: D(400, 230, (g, w, h) => { fill(g, '#3a1048', 0, 0, w, h); smile(g, 96, 116, 72, '#ff4f96', 13); block(g, ['ПОСТАВЬТЕ', 'НАМ 5 ЗВЁЗД', 'ИЛИ УЗНАЕМ,', 'ГДЕ ЖИВЁТЕ'], 184, 22, w - 200, 186, { color: '#fff3dc' }); }),
  kiosk: D(200, 150, (g, w, h) => { fill(g, '#3a1048', 0, 0, w, h); block(g, ['ВОЗЬМИ', 'ТАЛОН'], 14, 14, w - 28, 80, { color: '#7ff0d2' }); block(g, ['И ЗАБУДЬ'], 14, 100, w - 28, 36, { color: '#ff8fc0' }); }), kiosk2: D(200, 150, (g, w, h) => { fill(g, '#5a1030', 0, 0, w, h); block(g, ['ТАЛОНЫ', 'КОНЧИЛИСЬ'], 10, 24, w - 20, 76, { color: '#ffd23f' }); text(g, ':)', w / 2, 122, { size: 40 }); }),
  turnA: D(110, 110, (g, w, h) => { fill(g, '#1f1030', 0, 0, w, h); smile(g, w / 2, h / 2, 42, '#34e6bd', 9); }), liftTop: D(330, 60, (g, w, h) => { fill(g, '#2a1038', 0, 0, w, h); text(g, '▼ −∞ ▲ БУХГАЛТЕРИЯ', w / 2, h / 2 + 2, { size: 27, color: '#ffb93e', max: w - 20 }); }), pc: D(260, 170, (g, w, h) => { fill(g, '#4a1a5e', 0, 0, w, h); rr(g, 14, 14, w - 28, 52, 8, '#ff4f92'); text(g, 'ОТКАЗАТЬ', w / 2, 41, { size: 32 }); rr(g, 14, 76, w - 28, 34, 8, '#7a4a90'); text(g, 'отказать позже', w / 2, 94, { size: 20, color: '#e6cdf2', font: SANS, weight: 700 }); rr(g, 14, 120, w - 28, 34, 8, '#7a4a90'); text(g, 'перезвонить (сломано)', w / 2, 138, { size: 18, color: '#e6cdf2', font: SANS, weight: 700, max: w - 40 }); }),
  pipe: D(220, 80, (g, w, h) => { fill(g, '#2a1038', 0, 0, w, h); text(g, 'ПНЕВМОПОЧТА', w / 2, h / 2, { size: 28, color: '#34e6bd', max: w - 16 }); }), scan: D(260, 110, (g, w, h) => { fill(g, '#123a38', 0, 0, w, h); block(g, ['ДЕЛО', 'НЕ НАЙДЕНО'], 12, 10, w - 24, h - 20, { color: '#7ff0d2' }); }),
};
let lits: Map<string, Region> | undefined;
export const litArt = (name: string): Region => known((lits ??= pack('lit', LIT, 2048, 1024, (t) => screenMat(t, 1.15) as never)), name);
export const ratio = (name: string): number => { const d = TAGS[name] ?? LIT[name]; if (!d) throw new Error(`HR_ART_UNKNOWN: картинки «${name}» нет`); return d.h / d.w; };
