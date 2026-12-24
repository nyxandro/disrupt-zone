/** Плакаты: пародии на мотивационные. Рисуются в координатах 366×512. */
import { pick, type Region } from './build';
import { HAND, SANS, block, bug, cat, dot, duck, fill, finger, flame, heart, icon, line, mug, paperMat, picture, poop, rays, robot, rr, server, skull, text, whole, type G } from './paint';

const W = 366, H = 512, INK = '#1b1a2b';
type Draw = (g: G) => void;
const frame = (g: G, c: string, lw = 12) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(lw / 2 + 4, lw / 2 + 4, W - lw - 8, H - lw - 8); };

const POSTERS: Draw[] = [
  // Работает — не трогай
  (g) => {
    fill(g, '#ffd23f', 0, 0, W, H); for (let i = -6; i < 14; i++) { line(g, [[i * 40, 0], [i * 40 + 44, 44]], INK, 18); line(g, [[i * 40, H - 44], [i * 40 + 44, H]], INK, 18); }
    fill(g, '#ffd23f', 0, 46, W, H - 92); fill(g, INK, 0, 40, W, 6); fill(g, INK, 0, H - 46, W, 6);
    text(g, 'РАБОТАЕТ?', W / 2, 88, { size: 64, color: INK, max: 336 }); icon(g, W / 2, 238, 96, server()); icon(g, W / 2 - 40, 138, 30, flame()); icon(g, W / 2 + 46, 134, 36, flame());
    block(g, ['НЕ ТРОГАЙ,', 'БЛЯДЬ!'], 18, 336, W - 36, 124, { color: '#d01530', stroke: '#fff', strokeW: 10 });
  },
  // Кот на ветке
  (g) => {
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#7fd8ff'); s.addColorStop(1, '#fff3df'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    line(g, [[-10, 92], [380, 74]], INK, 38); line(g, [[-10, 92], [380, 74]], '#7d4f2e', 24); for (const [x, y] of [[40, 60], [320, 48], [290, 100]] as const) { g.beginPath(); g.ellipse(x, y, 26, 13, 0.5, 0, 7); g.fillStyle = '#10a37f'; g.fill(); }
    for (const x of [142, 224]) { line(g, [[x, 88], [x + (x < 180 ? 8 : -8), 190]], INK, 44); line(g, [[x, 88], [x + (x < 180 ? 8 : -8), 190]], '#f2a65a', 30); dot(g, x, 84, 23, '#f2a65a', INK, 7); }
    g.beginPath(); g.ellipse(183, 306, 52, 66, 0, 0, 7); g.fillStyle = '#f2a65a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); icon(g, 183, 208, 84, cat('#f2a65a', 'hang'));
    fill(g, INK, 0, 378, W, 134); text(g, 'ДЕРЖИСЬ!', W / 2, 420, { size: 62, max: 330, color: '#ffd23f' }); text(g, 'до пятницы, потом похуй', W / 2, 476, { size: 32, font: SANS, weight: 800, max: 330 });
  },
  // Нейросеть заменит
  (g) => {
    rays(g, W / 2, 210, 14, '#d01530', '#ff3b47', W, H); icon(g, W / 2, 214, 122, robot('#fff3df', '#ffd23f', 'evil'));
    block(g, ['НЕЙРОСЕТЬ', 'ТЕБЯ ЗАМЕНИТ'], 18, 14, W - 36, 84, { stroke: INK, strokeW: 10 }); fill(g, '#fff3df', 0, 376, W, 136);
    block(g, ['И ПРАВИЛЬНО', 'СДЕЛАЕТ'], 20, 386, W - 40, 112, { color: '#d01530' });
  },
  // Не деплой в пятницу
  (g) => {
    fill(g, '#fff3df', 0, 0, W, H); fill(g, '#d01530', 0, 0, W, 330); icon(g, W / 2 - 18, 192, 122, robot('#f0c8a4', '#fff', 'shh')); icon(g, W / 2 - 12, 278, 62, finger()); 
    text(g, 'ТССС…', 300, 48, { size: 44, max: 118 }); block(g, ['НЕ ДЕПЛОЙ', 'В ПЯТНИЦУ!'], 18, 342, W - 36, 112, { color: INK }); text(g, 'в субботу приедет Палыч', W / 2, 480, { size: 27, font: SANS, weight: 800, color: '#d01530', max: 336 });
  },
  // Выгорание
  (g) => {
    fill(g, '#2a2745', 0, 0, W, H); line(g, [[92, 336], [198, 158]], INK, 42); line(g, [[92, 336], [198, 158]], '#e8b878', 26); line(g, [[178, 192], [200, 155]], '#1b1a2b', 26); dot(g, 206, 146, 34, '#3a2a2a', INK, 8);
    icon(g, 222, 92, 74, flame()); for (const s of [-1, 1]) dot(g, 206 + s * 13, 142, 7, '#fff'); g.beginPath(); g.arc(206, 168, 9, 3.4, 6); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
    block(g, ['ТЫ НЕ ВЫГОРЕЛ'], 20, 348, W - 40, 54, { color: '#ffd23f' }); block(g, ['ты просто', 'ленивая жопа'], 20, 402, W - 40, 96, { color: '#fff' });
  },
  // Разыскивается
  (g) => {
    fill(g, '#e8cf9a', 0, 0, W, H); for (let i = 0; i < 40; i++) fill(g, 'rgba(120,80,30,.09)', (i * 83) % W, (i * 137) % H, 40 + (i % 5) * 14, 5); frame(g, '#6b4420', 8);
    text(g, 'РОЗЫСК', W / 2, 62, { size: 72, color: '#4a2c12', max: 320 }); rr(g, 73, 110, 220, 210, 4, '#fff3df', '#4a2c12', 8);
    dot(g, 183, 196, 58, '#f0c8a4', INK, 7); g.beginPath(); g.ellipse(183, 300, 88, 46, 0, Math.PI, 0); g.fillStyle = '#ff4fa3'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
    rr(g, 128, 174, 48, 28, 8, INK); rr(g, 190, 174, 48, 28, 8, INK); line(g, [[170, 184], [196, 184]], INK, 7); line(g, [[164, 224], [204, 220]], INK, 7); line(g, [[126, 170], [150, 138], [220, 138], [240, 170]], '#241a33', 22);
    block(g, ['ВАЙБКОДЕР ВАЛЕРА'], 24, 330, W - 48, 40, { color: '#4a2c12' }); block(g, ['Написал этот код', 'и не покраснел'], 30, 370, W - 60, 60, { color: '#4a2c12', font: SANS, weight: 800 }); text(g, '3 ДОШИКА', W / 2, 462, { size: 52, color: '#d01530', max: 310 });
  },
  // Кофе
  (g) => {
    fill(g, '#22b8c9', 0, 0, W, H); for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) dot(g, i * 46 + (j % 2) * 23, j * 46, 6, '#3fd0df'); icon(g, W / 2 - 6, 226, 112, mug());
    text(g, 'НЕТ КОФЕ', W / 2, 60, { size: 62, max: 336, stroke: INK, strokeW: 12 }); fill(g, INK, 0, 356, W, 156); block(g, ['НЕТ КОДА.', 'ИДИ НАХУЙ.'], 20, 368, W - 40, 130, { color: '#ffd23f' });
  },
  // Прод и я
  (g) => {
    fill(g, '#ffffff', 0, 0, W, H); text(g, 'Я', 88, 104, { size: 150, color: INK }); icon(g, 246, 108, 82, heart()); line(g, [[246, 62], [226, 98], [262, 116], [240, 176]], '#fff', 12);
    text(g, 'ПРОД', W / 2, 262, { size: 118, color: INK, max: 332 }); fill(g, '#ff3b47', 0, 344, W, 168); block(g, ['ПРОД МЕНЯ —', 'НЕТ, СУКА'], 20, 360, W - 40, 134);
  },
  // Санузел
  (g) => {
    fill(g, '#ffe23a', 0, 0, W, H); rr(g, 14, 14, W - 28, H - 28, 26, '#fff'); icon(g, 112, 176, 76, duck); g.beginPath(); g.moveTo(180, 214); g.quadraticCurveTo(252, 150, 286, 292); g.strokeStyle = '#e0b400'; g.lineWidth = 18; g.stroke(); g.strokeStyle = '#ffe23a'; g.lineWidth = 11; g.stroke();
    rr(g, 236, 286, 100, 40, 12, '#9aa6b8', INK, 7); block(g, ['ССЫШЬ МИМО?'], 28, 32, W - 56, 60, { color: INK }); block(g, ['ЦЕЛЬСЯ', 'ВО ВРАГА!'], 30, 348, W - 60, 128, { color: '#3d7bff' });
  },
  // Дедлайн
  (g) => {
    fill(g, '#ff6b35', 0, 0, W, H); for (let i = 0; i < 6; i++) fill(g, '#ff8450', 0, i * 90, W, 45); dot(g, W / 2, 222, 116, '#fff3df', INK, 14); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; dot(g, W / 2 + Math.cos(a) * 92, 222 + Math.sin(a) * 92, 7, INK); }
    icon(g, W / 2, 226, 62, skull); line(g, [[W / 2, 226], [W / 2 + 70, 164]], '#d01530', 11); block(g, ['ДЕДЛАЙН БЫЛ'], 20, 22, W - 40, 66, { color: '#fff', stroke: INK, strokeW: 10 });
    fill(g, INK, 0, 364, W, 148); text(g, 'ВЧЕРА', W / 2, 418, { size: 88, color: '#ff3b47', max: 330 }); text(g, 'а ты плакаты читаешь', W / 2, 482, { size: 28, font: SANS, weight: 800, max: 330 });
  },
  // Баги
  (g) => {
    fill(g, '#7cd84e', 0, 0, W, H); for (const [x, y, r, a] of [[60, 150, 30, 0.5], [312, 176, 34, -0.7], [60, 320, 32, 2], [310, 330, 28, 2.6]] as const) icon(g, x, y, r, bug, a); icon(g, W / 2, 232, 92, bug);
    text(g, 'ЭТО НЕ БАГ', W / 2, 62, { size: 56, max: 336, stroke: INK, strokeW: 12 }); fill(g, '#fff3df', 0, 380, W, 132); block(g, ['ЭТО ТЫ', 'ТУПОЙ'], 22, 388, W - 44, 116, { color: INK });
  },
  // Спи, деплой, плачь
  (g) => {
    fill(g, INK, 0, 0, W, H);
    ([['ЖРИ', '#ffd23f'], ['СПИ', '#22d3ee'], ['ДЕПЛОЙ', '#ff6b35'], ['РЫДАЙ', '#ff4fa3'], ['ПОВТОРИ', '#7cff5b']] as const).forEach(([s, c], i) => { fill(g, c, 16, 16 + i * 97, W - 32, 88); text(g, s, 34, 63 + i * 97, { size: 62, color: INK, align: 'left', max: 218 }); icon(g, 300, 62 + i * 97, 34, [mug('#fff'), cat('#fff'), flame(), robot('#fff', '#22d3ee', 'sad'), poop][i]!); });
  },
  // Чистый код
  (g) => {
    rays(g, W / 2, 230, 16, '#7b3ff2', '#8f5bf7', W, H); icon(g, W / 2, 236, 118, poop); for (const [x, y] of [[62, 128], [300, 140], [312, 300], [52, 290]] as const) { line(g, [[x - 16, y], [x + 16, y]], '#ffd23f', 7); line(g, [[x, y - 16], [x, y + 16]], '#ffd23f', 7); }
    block(g, ['ТВОЙ КОД'], 24, 20, W - 48, 78, { stroke: INK, strokeW: 12 }); fill(g, INK, 0, 380, W, 132); block(g, ['Пахнет даже', 'через монитор'], 22, 392, W - 44, 106, { color: '#ffd23f' });
  },
  // Извините
  (g) => {
    fill(g, '#f5efe6', 0, 0, W, H); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(g, [[W / 2, 214], [W / 2 + Math.cos(a) * 138, 214 + Math.sin(a) * 138]], '#d97757', 26); } icon(g, W / 2, 218, 78, robot('#e8a486', '#fff', 'sad'));
    text(g, 'ПРОСТИТЕ,', W / 2, 42, { size: 50, color: INK, max: 330 }); fill(g, '#d97757', 0, 372, W, 140); block(g, ['что насрал', 'в кодовую базу'], 20, 386, W - 40, 112);
  },
];

/** Широкие плакаты 512×282. */
const WIDE: Draw[] = [
  (g) => {
    rays(g, 256, 300, 20, '#ff6b35', '#ff8a4f', 512, 282); const c = ['#22d3ee', '#ffd23f', '#ff4fa3', '#7cff5b', '#e9eef2']; const m = ['sad', 'dead', 'evil', 'ok', 'love'] as const; for (let i = 0; i < 5; i++) icon(g, 72 + i * 92, 152 + (i % 2) * 8, 44, robot(c[i], '#fff', m[i]));
    text(g, 'МЫ — СЕМЬЯ!', 256, 48, { size: 70, max: 480, stroke: INK, strokeW: 14 }); fill(g, INK, 0, 212, 512, 70); text(g, 'а семье зарплату не платят', 256, 248, { size: 34, font: SANS, weight: 900, color: '#ffd23f', max: 484 });
  },
  (g) => {
    const s = g.createLinearGradient(0, 0, 0, 282); s.addColorStop(0, '#2a2745'); s.addColorStop(0.7, '#ff4fa3'); s.addColorStop(1, '#ffd23f'); g.fillStyle = s; g.fillRect(0, 0, 512, 282); dot(g, 400, 150, 54, '#ffd23f');
    for (let i = 0; i < 15; i++) { const h = 40 + ((i * 53) % 78); fill(g, INK, i * 36 - 6, 282 - h, 32, h); for (let y = 0; y < h - 18; y += 16) if ((i + y) % 3) fill(g, '#22d3ee', i * 36 + 2, 282 - h + 8 + y, 7, 7); }
    text(g, 'DISRUPT ZONE', 256, 60, { size: 68, max: 484, color: '#22d3ee', stroke: INK, strokeW: 14 }); block(g, ['Ломаем рынок,', 'кофемашину и психику'], 26, 104, 460, 88, { stroke: INK, strokeW: 10 });
  },
  (g) => {
    fill(g, '#fff3df', 0, 0, 512, 282); text(g, '5 СТАДИЙ ДЕПЛОЯ', 256, 42, { size: 50, color: INK, max: 484 }); const c = ['#22d3ee', '#ff3b47', '#ffd23f', '#3d7bff', '#10a37f'];
    ['отрицание', 'гнев', 'торг', 'дошик', 'откат'].forEach((s, i) => { const x = 54 + i * 101; rr(g, x - 47, 82, 94, 184, 12, c[i]); icon(g, x, 158, 40, [robot('#fff', '#22d3ee', 'love'), flame('#fff3df', '#ffd23f'), duck, mug('#ff6b35'), skull][i]!); text(g, s, x, 240, { size: 26, max: 86, stroke: INK, strokeW: 5 }); });
  },
  (g) => {
    fill(g, '#10a37f', 0, 0, 512, 282); for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) dot(g, i * 40 + (j % 2) * 20, j * 40, 4, '#2bbd98'); icon(g, 96, 142, 80, robot('#fff', '#7cff5b'));
    block(g, ['ИИ ДЕЛАЕТ', 'ВСЮ РАБОТУ'], 196, 18, 300, 120, { stroke: INK, strokeW: 10 }); rr(g, 190, 152, 308, 110, 12, '#ffd23f'); block(g, ['а мы делаем', 'умный ебальник'], 202, 158, 284, 98, { color: INK });
  },
  (g) => {
    fill(g, '#3d7bff', 0, 0, 512, 282); line(g, [[20, 218], [130, 150], [220, 190], [330, 100], [420, 150], [540, 40]], '#1f49b8', 44); line(g, [[20, 218], [130, 150], [220, 190], [330, 100], [420, 150], [540, 40]], '#fff', 5);
    text(g, 'ПУТЬ СТАРТАПА', 18, 36, { size: 46, align: 'left', max: 380, stroke: INK, strokeW: 10 }); ([[62, 192, 'ХАЙП', '#ff6b35'], [186, 172, 'БАБКИ', '#ffd23f'], [318, 112, 'КАЛЬЯН', '#7cff5b'], [440, 134, 'ПОБЕГ', '#ff3b47']] as const).forEach(([x, y, s, c]) => { dot(g, x, y, 19, c, INK, 7); rr(g, x - 56, y + 32, 112, 40, 9, '#fff', INK, 5); text(g, s, x, y + 53, { size: 27, color: INK, max: 98 }); });
  },
];

const marker = (g: G, s: string, x: number, y: number, size: number, c = INK, max = 480, align: 'left' | 'center' = 'left') => text(g, s, x, y, { size, font: HAND, weight: 700, color: c, max, align });
const RED = '#d01530', BLUE = '#1f49b8', GRN = '#0c7a5e';
const arrow = (g: G, x: number, y: number, x2: number, y2: number, c = INK) => { const a = Math.atan2(y2 - y, x2 - x); line(g, [[x, y], [x2, y2]], c, 5); line(g, [[x2 - Math.cos(a - 0.5) * 16, y2 - Math.sin(a - 0.5) * 16], [x2, y2], [x2 - Math.cos(a + 0.5) * 16, y2 - Math.sin(a + 0.5) * 16]], c, 5); };

/** Доски 512×290. */
const BOARDS: Draw[] = [
  (g) => {
    marker(g, 'ПЛАН ЗАХВАТА РЫНКА', 18, 32, 40, RED, 470); line(g, [[18, 56], [440, 60]], RED, 5);
    ['1. Спиздить идею', '2. Прикрутить ИИ', '3. ???', '4. Миллиард $$$'].forEach((s, i) => marker(g, s, 20, 94 + i * 48, 36, i === 3 ? GRN : BLUE, 300));
    line(g, [[336, 92], [336, 262], [496, 262]], INK, 6); line(g, [[340, 250], [390, 236], [420, 206], [470, 104]], GRN, 8); arrow(g, 420, 206, 474, 98, GRN); marker(g, 'мы', 428, 88, 28, GRN, 60); line(g, [[340, 160], [400, 190], [490, 246]], RED, 6); marker(g, 'совесть', 352, 130, 24, RED, 90);
  },
  (g) => {
    marker(g, 'АРХИТЕКТУРА', 18, 30, 38, BLUE, 300); const b = (x: number, y: number, w: number, s: string, c: string) => { rr(g, x, y, w, 56, 8, undefined, c, 6); marker(g, s, x + w / 2, y + 30, 30, c, w - 18, 'center'); };
    b(18, 76, 130, 'ФРОНТ', BLUE); b(196, 76, 140, 'КОСТЫЛЬ', RED); b(384, 76, 112, 'БЭК', BLUE); arrow(g, 150, 104, 192, 104); arrow(g, 338, 104, 380, 104); b(330, 196, 166, 'ЭКСЕЛЬ', GRN); arrow(g, 440, 136, 424, 192); marker(g, '(бухгалтера)', 412, 268, 24, GRN, 170, 'center');
    icon(g, 92, 216, 52, poop); arrow(g, 92, 142, 92, 160, RED); marker(g, 'тут', 158, 204, 28, RED, 140); marker(g, 'не смотри', 158, 236, 28, RED, 150);
  },
  (g) => {
    marker(g, 'ДНЕЙ БЕЗ', 256, 38, 46, INK, 400, 'center'); marker(g, 'ПИЗДЕЦА', 256, 88, 54, RED, 400, 'center'); rr(g, 186, 122, 140, 128, 10, '#fff', INK, 8); text(g, '0', 256, 192, { size: 118, color: RED });
    marker(g, 'рекорд: 1 (воскресенье)', 256, 270, 25, BLUE, 440, 'center'); icon(g, 82, 192, 58, robot('#fff', '#22d3ee', 'sad')); icon(g, 430, 192, 58, flame());
  },
  (g) => {
    marker(g, 'СПРИНТ №404', 18, 30, 38, INK, 330); ([['Валера', 'сломал', 'ИИ'], ['Палыч', 'починил', 'молотком'], ['Клод', 'извинился', '×48'], ['Снежана', 'уволила', 'всех']] as const).forEach((r, i) => { const y = 82 + i * 46; r.forEach((s, j) => marker(g, s, [20, 162, 330][j]!, y, 30, [BLUE, RED, GRN][j], [130, 156, 166][j]!)); line(g, [[14, y + 24], [498, y + 24]], '#9aa0b5', 3); });
    icon(g, 440, 36, 32, cat('#fff')); marker(g, 'ретро: все мудаки', 18, 268, 28, RED, 400);
  },
  (g) => {
    marker(g, 'ФОРМУЛА УСПЕХА', 18, 32, 40, BLUE, 470); marker(g, '2 джуна × 0 сна', 24, 88, 38, INK, 380); marker(g, '= 1 релиз', 24, 134, 38, GRN, 300); marker(g, '+ 418 багов', 24, 180, 38, RED, 300);
icon(g, 428, 158, 62, robot('#fff', '#ff3b47', 'dead')); icon(g, 428, 74, 34, flame()); marker(g, 'мы в проде', 428, 250, 26, RED, 150, 'center'); marker(g, 'Д Е Д Л _ Й Н', 24, 246, 34, INK, 300);
  },
];

export const POSTER_COUNT = POSTERS.length, WIDE_COUNT = WIDE.length, BOARD_COUNT = BOARDS.length;
export const posterArt = (variant: number): Region => { const i = pick(variant, POSTERS.length); return whole(paperMat(picture(`poster${i}`, W, H, (g) => POSTERS[i]!(g)), 0.55)); };
export const wideArt = (variant: number): Region => { const i = pick(variant, WIDE.length); return whole(paperMat(picture(`wide${i}`, 512, 282, (g) => WIDE[i]!(g)), 0.55)); };
export const boardArt = (variant: number): Region => { const i = pick(variant, BOARDS.length); return whole(paperMat(picture(`board${i}`, 512, 290, (g) => { fill(g, '#fbfcff', 0, 0, 512, 290); fill(g, 'rgba(120,150,190,.10)', 300, 40, 150, 90); BOARDS[i]!(g); }), 0.6)); };
