/** Надписи и картинки поезда: два листа — бумажный (освещается сценой) и светящийся. */
import type * as THREE from 'three';
import type { Builder, Region } from '../../../world/props/build';
import { FAT, HAND, MONO, SANS, block, bug, cat, dot, duck, fill, flame, heart, icon, line, mug, paperMat, picture, poop, robot, rr, screenMat, server, skull, text, type G } from '../../../world/props/paint';

export const INK = '#1b1a2b';
interface Def { w: number; h: number; draw(g: G, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });
const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT): Def => D(w, h, (g) => {
  fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14); }
  block(g, lines, 18, 10, w - 36, h - 20, { font, color: ink });
});
const stripes = (g: G, w: number, h: number, step: number, a = '#ffc928', b = INK) => { fill(g, a, 0, 0, w, h); g.fillStyle = b; for (let x = -h; x < w + h; x += step * 2) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + step, h); g.lineTo(x + step + h, 0); g.lineTo(x + h, 0); g.fill(); } };

// ───────────── Плакаты 1×1.4 ─────────────
type Poster = (g: G, w: number, h: number) => void;
const sun = (g: G, w: number, h: number, a: string, b: string, y = 0.42) => { fill(g, a, 0, 0, w, h); g.fillStyle = b; for (let i = 0; i < 24; i += 2) { const p = i * Math.PI / 12; g.beginPath(); g.moveTo(w / 2, h * y); g.arc(w / 2, h * y, h, p, p + Math.PI / 12); g.fill(); } };
const POSTERS: Poster[] = [
  (g, w, h) => { sun(g, w, h, '#d01530', '#b30f2a'); icon(g, w / 2, h * 0.42, 84, skull); block(g, ['В ПЯТНИЦУ', 'НЕ ДЕПЛОЙ'], 16, 14, w - 32, 96, { color: '#ffe23a' }); block(g, ['погибло прод-сред: 418'], 16, h - 70, w - 32, 50, { color: '#fff' }); },
  (g, w, h) => { fill(g, '#fff3df', 0, 0, w, h); block(g, ['БИЗНЕС-ЛАНЧ'], 14, 14, w - 28, 54, { color: '#d01530' }); block(g, ['дошик ........ 900 ₽', 'дошик VIP .... 4 900 ₽', 'вода из-под крана', '(подписка) ... 299/мес', 'вилка ........ нет'], 18, 80, w - 36, 190, { font: HAND, color: INK, align: 'left' }); icon(g, w / 2, 322, 56, mug('#d01530')); },
  (g, w, h) => { sun(g, w, h, '#ffc928', '#ffb400'); icon(g, w / 2, h * 0.42, 80, robot('#e9eef2', '#ff3b47', 'evil')); block(g, ['ОФИЦИАНТ', 'ЗАМЕНЁН ИИ'], 14, 14, w - 28, 92, { color: INK }); block(g, ['суп приносит', 'на словах'], 16, h - 92, w - 32, 78, { color: '#d01530' }); },
  (g, w, h) => { fill(g, '#eefaf4', 0, 0, w, h); icon(g, w / 2, 190, 88, bug); g.strokeStyle = '#ff2f55'; g.lineWidth = 18; g.beginPath(); g.arc(w / 2, 190, 108, 0, 7); g.stroke(); block(g, ['ВИДЕЛ БАГ?', 'МОЛЧИ'], 14, 10, w - 28, 64, { color: '#ff2f55' }); block(g, ['закрыто: у меня работает'], 14, h - 70, w - 28, 50, { color: INK, font: HAND }); },
  (g, w, h) => { fill(g, '#2b2f6e', 0, 0, w, h); icon(g, w / 2, 170, 84, cat('#f2a65a', 'hang')); block(g, ['ДЕРЖИСЬ,', 'ДО РЕЛИЗА', '4 МИНУТЫ'], 14, 252, w - 28, 130, { color: '#7cff9b' }); block(g, ['(уже третий год)'], 14, 12, w - 28, 40, { color: '#fff', font: HAND }); },
  (g, w, h) => { sun(g, w, h, '#164a43', '#1e5c53'); icon(g, w / 2, 170, 80, heart('#ffcf5c')); block(g, ['ВАША ПРЕМИЯ', 'ПОМОГЛА КУПИТЬ', 'ЭТОТ ВАГОН'], 14, 258, w - 28, 126, { color: '#ffcf5c' }); block(g, ['СПАСИБО!'], 14, 14, w - 28, 60, { color: '#fff' }); },
  (g, w, h) => { fill(g, '#3d1026', 0, 0, w, h); g.strokeStyle = '#ffcf5c'; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32); icon(g, w / 2, 180, 86, poop); dot(g, w / 2 + 62, 126, 20, '#ffcf5c'); block(g, ['СТРАТЕГИЯ', '2027'], 30, 270, w - 60, 96, { color: '#ffcf5c' }); },
  (g, w, h) => { sun(g, w, h, '#1f2748', '#28325e'); icon(g, w / 2, 176, 92, flame()); block(g, ['ГОРИТ?', 'ЗНАЧИТ, ЕДЕМ'], 14, 270, w - 28, 104, { color: '#ffc928' }); block(g, ['машинисту'], 14, 12, w - 28, 44, { color: '#ff7d4d' }); },
  (g, w, h) => { fill(g, '#ffe45c', 0, 0, w, h); block(g, ['СКРЕПКА', 'НАЙДИСЬ'], 14, 12, w - 28, 88, { color: INK }); g.lineWidth = 17; g.lineCap = 'round'; g.strokeStyle = '#5a6bb0'; g.beginPath(); g.moveTo(112, 260); g.lineTo(112, 160); g.arc(144, 160, 32, Math.PI, 0); g.lineTo(176, 270); g.arc(152, 270, 24, 0, Math.PI); g.lineTo(128, 176); g.stroke(); for (const x of [126, 162]) dot(g, x, 158, 9, '#fff', INK, 5); block(g, ['уволена в 2007', 'знает слишком много'], 14, 316, w - 28, 76, { color: '#d01530' }); },
];

// ───────────── Надписи на бортах 5×1.5 ─────────────
const big = (bg: string | null, a: string, sub: string, ink: string, subInk: string): Def => D(700, 210, (g, w, h) => {
  if (bg) fill(g, bg, 0, 0, w, h); else fill(g, '#12163a', 0, 0, w, h);
  g.strokeStyle = ink; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); block(g, [a], 28, 16, w - 56, 122, { color: ink }); text(g, sub, w / 2, 168, { size: 44, font: SANS, weight: 800, color: subInk, max: w - 60 });
});
const DECALS = [
  big('#eaf1ff', 'ЗАМОРОЗКА КОДА', 'хранить при −18, не деплоить', '#d01530', INK), big('#8c2436', 'ДОШИРАК-ЭКСПРЕСС', 'вагон-ресторан · горячее раз в спринт', '#ffc928', '#fff'),
  big('#1f4a78', 'ВАГОН QA', 'осторожно: внутри правда', '#7cff9b', '#fff'), big('#8c2436', 'СТАБИЛЬНАЯ ВЕТКА', 'спилена в 2024', '#fff', '#ffc928'),
  big('#0d4f62', 'ЛЕГАСИ', 'не вскрывать, не вдыхать', '#ffc928', '#fff'), big('#0d4f62', 'ЗАВТРА ДОПИШЕМ', '© 2019', '#7cff9b', '#fff'), big('#3b0c26', 'ПРАВЛЕНИЕ', 'сотрудникам — мысленно', '#ffcf5c', '#fff'),
];

const TAGS = {
  hazard: D(512, 40, (g, w, h) => stripes(g, w, h, 32)),
  tank0: D(900, 240, (g, w, h) => { fill(g, '#e9eef8', 0, 0, w, h); fill(g, '#2f6fe0', 0, 0, w, 26); fill(g, '#2f6fe0', 0, h - 26, w, 26); block(g, ['БОЛЬШИЕ ДАННЫЕ'], 30, 36, w - 60, 118, { color: '#1b3f9a' }); text(g, '60 т · сырые · не взбалтывать', w / 2, 184, { size: 46, font: SANS, weight: 800, color: INK, max: w - 80 }); }),
  tank1: D(900, 240, (g, w, h) => { fill(g, '#fff3df', 0, 0, w, h); fill(g, '#ff7d2e', 0, 0, w, 26); fill(g, '#ff7d2e', 0, h - 26, w, 26); block(g, ['СЛЁЗЫ ДЖУНОВ'], 30, 36, w - 60, 118, { color: '#c8371c' }); text(g, 'концентрат · к употреблению перед ревью', w / 2, 184, { size: 46, font: SANS, weight: 800, color: INK, max: w - 80 }); }),
  loco: D(900, 200, (g, w, h) => { fill(g, '#ffc928', 0, 0, w, h); block(g, ['РЕЛИЗ 1.0.0-rc.47'], 26, 12, w - 52, 116, { color: INK }); text(g, 'финал_финал2_точно_последний', w / 2, 156, { size: 46, font: SANS, weight: 800, color: '#d01530', max: w - 60 }); }),
  tall: D(700, 300, (g, w, h) => { fill(g, '#f1f4ff', 0, 0, w, h); icon(g, 120, 150, 92, duck); block(g, ['ОБЕЩАНИЯ', 'ИНВЕСТОРАМ'], 220, 26, w - 250, 170, { color: '#d01530' }); text(g, 'негабарит', 460, 240, { size: 58, color: INK, max: 420 }); }),
  log0: D(256, 256, (g, w, h) => { dot(g, w / 2, h / 2, 126, '#6d4030'); for (let r = 112; r > 10; r -= 15) dot(g, w / 2 + (r % 7) - 3, h / 2, r, r % 2 ? '#d9a066' : '#c98a52'); text(g, 'ERROR', w / 2, h / 2, { size: 70, color: '#d01530', max: 200, font: MONO }); }),
  log1: D(256, 256, (g, w, h) => { dot(g, w / 2, h / 2, 126, '#6d4030'); for (let r = 112; r > 10; r -= 15) dot(g, w / 2, h / 2 + (r % 5) - 2, r, r % 2 ? '#dcaa70' : '#c4864e'); text(g, 'WARN', w / 2, h / 2, { size: 76, color: '#7a5a00', max: 190, font: MONO }); }),
  log2: D(256, 256, (g, w, h) => { dot(g, w / 2, h / 2, 126, '#6d4030'); for (let r = 112; r > 10; r -= 15) dot(g, w / 2, h / 2, r, r % 2 ? '#d9a066' : '#cf9058'); block(g, ['тут был', 'Вася'], 40, 70, w - 80, 116, { font: HAND, color: INK }); }),
  logSide: D(512, 64, (g, w, h) => { fill(g, '#6d4030', 0, 0, w, h); text(g, '23:59:58 ERROR прод упал · 23:59:59 INFO так и надо', w / 2, h / 2, { size: 34, font: MONO, weight: 700, color: '#ffd9a8', max: w - 16 }); }),
  crate0: plaque(300, 230, '#d99a5b', ['ФИЧИ', 'никто', 'не просил'], INK, INK), crate1: plaque(300, 230, '#c98350', ['ТЕХДОЛГ', 'под 40%', 'годовых'], '#d01530', INK), crate2: plaque(300, 230, '#d99a5b', ['КОСТЫЛИ', '1000 шт', 'б/у'], INK, INK), crate3: plaque(300, 230, '#c98350', ['КИРПИЧ', 'в стену', 'плача'], INK, INK),
  coal: plaque(360, 110, '#1c2147', ['ФИЧИ В ТОПКУ'], '#ffc928', '#ffc928'), gun: plaque(420, 120, '#d01530', ['CI/CD: СТРЕЛЯТЬ СРАЗУ'], '#fff', '#fff'),
  bag0: plaque(220, 120, '#ffe45c', ['вещи', 'уволенных'], INK, undefined, HAND), bag1: plaque(220, 120, '#fff3df', ['ноут не сдал', 'и не сдам'], INK, undefined, HAND),
  bar: D(900, 130, (g, w, h) => { fill(g, '#2a1230', 0, 0, w, h); block(g, ['ЗАВАРИ СЕБЯ САМ'], 26, 12, w - 52, h - 24, { color: '#ffc928' }); }),
  kanban0: D(520, 260, (g, w, h) => { fill(g, '#fbfdff', 0, 0, w, h); ['СДЕЛАТЬ', 'ДЕЛАЕМ', 'ЗАБЫЛИ'].forEach((s, i) => { text(g, s, 90 + i * 170, 26, { size: 28, color: INK, max: 150 }); fill(g, '#9fb2d0', 174 + i * 170, 10, 4, h - 20); }); for (const [x, y, c, s] of [[24, 54, '#ffe45c', 'всё'], [98, 60, '#ff9ccb', 'вчера'], [30, 126, '#9be4ff', 'баг 418'], [100, 134, '#ffe45c', 'баг 419'], [36, 196, '#b5f59a', 'баг 420'], [210, 80, '#ff9ccb', 'курим'], [372, 54, '#ffe45c', 'тесты'], [440, 60, '#9be4ff', 'смысл'], [380, 126, '#b5f59a', 'отпуск'], [446, 134, '#ff9ccb', 'сон'], [400, 196, '#ffe45c', 'зарплата']] as const) { fill(g, c, x, y, 66, 58); block(g, [s], x + 4, y + 6, 58, 46, { font: HAND, color: INK, size: 24 }); } }),
  kanban1: D(520, 260, (g, w, h) => { fill(g, '#fbfdff', 0, 0, w, h); block(g, ['ДНЕЙ БЕЗ ПАДЕНИЯ ПРОДА'], 20, 12, w - 40, 60, { color: '#2b2f6e' }); block(g, ['0'], 170, 70, 180, 150, { color: '#ff2f55' }); text(g, 'рекорд: 0', w / 2, 236, { size: 34, font: HAND, color: INK }); }),
  note0: plaque(330, 210, '#fff3df', ['НЕ БАГ,', 'А ФИЧА'], '#ff2f55', undefined, HAND), note1: plaque(330, 210, '#ffe45c', ['тест пройден', '(мимо)'], INK, undefined, HAND), note2: plaque(330, 210, '#9be4ff', ['не чинить:', 'работает!'], INK, undefined, HAND),
  jar: plaque(180, 90, '#eefaf4', ['БАГИ', 'живые'], '#d01530', '#d01530'),
  champ: plaque(200, 90, '#164a43', ['брют', 'за ваш счёт'], '#ffcf5c', '#ffcf5c'), boss0: plaque(300, 80, '#3d1026', ['ОСНОВАТЕЛЬ', '(стоял рядом)'], '#ffcf5c', '#ffcf5c'), boss1: plaque(300, 80, '#3d1026', ['ОН ВСЁ УВОЛИЛ', 'САМ, РУКАМИ'], '#ffcf5c', '#ffcf5c'),
  banner0: D(760, 190, (g, w, h) => { fill(g, '#ffe45c', 0, 0, w, h); block(g, ['ПОСТОРОННИМ ВХОД', 'ЗАПЛАЧЕН'], 24, 10, w - 48, h - 20, { color: INK }); }),
  banner1: D(760, 190, (g, w, h) => { fill(g, '#d01530', 0, 0, w, h); block(g, ['МАШИНИСТ СОКРАЩЁН'], 24, 10, w - 48, 110, { color: '#ffe23a' }); text(g, 'управление передано энтузиазму', w / 2, 150, { size: 40, font: SANS, weight: 800, max: w - 60 }); }),
  lowbeam: D(700, 100, (g, w, h) => { stripes(g, w, h, 44); rr(g, 90, 12, w - 180, h - 24, 12, INK); text(g, 'ПРИГНИСЬ, ДЫЛДА', w / 2, h / 2 + 3, { size: 64, color: '#ffc928', max: w - 220 }); }),
  lowbeam2: D(700, 100, (g, w, h) => { stripes(g, w, h, 44, '#ff4a3c', '#fff'); rr(g, 90, 12, w - 180, h - 24, 12, INK); text(g, 'ГОЛОВУ — В БЭКЛОГ', w / 2, h / 2 + 3, { size: 64, color: '#fff', max: w - 220 }); }),
  lowbeam3: D(700, 100, (g, w, h) => { stripes(g, w, h, 44); rr(g, 90, 12, w - 180, h - 24, 12, INK); text(g, 'ПОТОЛОК ЗАРПЛАТ', w / 2, h / 2 + 3, { size: 64, color: '#ffc928', max: w - 220 }); }),
  sign0: D(420, 220, (g, w, h) => { fill(g, '#1261c9', 0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); block(g, ['ВЫГОРАНИЕ', '0,2 км'], 30, 24, w - 60, h - 48); }),
  sign1: D(420, 220, (g, w, h) => { fill(g, '#ffc928', 0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); block(g, ['РЕЗКИЙ', 'ПИВОТ'], 30, 24, w - 60, h - 48, { color: INK }); }),
  spare: plaque(420, 120, '#ffe45c', ['ЗАПАСНОЙ РЕСУРС', '(человеческий)'], INK, INK),
};
const LIT = {
  arrow0: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['К ЛОКОМОТИВУ'], 16, 12, w - 32, 50, { color: '#7cff9b' }); arrowUp(g, w / 2, 130, 58, '#7cff9b'); }),
  arrow1: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['ПРЫГАЙ'], 16, 12, w - 32, 50, { color: '#35d6ff' }); arrowUp(g, w / 2, 130, 58, '#35d6ff'); }),
  arrow2: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['ВНИЗ, К ЛОГАМ'], 16, 12, w - 32, 50, { color: '#ffc928' }); g.save(); g.translate(w / 2, 130); g.rotate(Math.PI); g.translate(-w / 2, -130); arrowUp(g, w / 2, 130, 58, '#ffc928'); g.restore(); }),
  arrow3: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['ЛИФТ ДЛЯ СМЕЛЫХ'], 16, 12, w - 32, 50, { color: '#ffc928' }); arrowUp(g, w / 2, 130, 58, '#ffc928'); }),
  arrow4: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['ЕДА (НАВЕРНОЕ)'], 16, 12, w - 32, 50, { color: '#ff7d4d' }); icon(g, w / 2, 130, 58, mug('#ff7d4d')); }),
  arrow5: D(340, 200, (g, w, h) => { fill(g, '#0a1024', 0, 0, w, h); block(g, ['ТАКСИ «ВЖУХ» →'], 16, 12, w - 32, 50, { color: '#ffc928' }); for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) fill(g, '#ffc928', 26 + i * 32, 98 + k * 32, 32, 32); }),
  doshik: D(1000, 420, (g, w, h) => {
    fill(g, '#150a26', 0, 0, w, h); const glow = (s: string, x: number, y: number, size: number, c: string) => { g.save(); g.shadowColor = c; g.shadowBlur = 34; for (let i = 0; i < 2; i++) text(g, s, x, y, { size, color: c, max: 640 }); g.restore(); text(g, s, x, y, { size: size * 0.985, color: '#fff7ea', max: 628 }); };
    glow('ДОШИРАК', 640, 150, 150, '#ff3b47'); glow('ЭКСПРЕСС', 640, 290, 110, '#35d6ff');
    g.save(); g.translate(180, 250); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [c, W] of [['rgba(255,190,60,.35)', 34], ['#ffc53a', 15], ['#fff6da', 5]] as const) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(-120, 0); g.lineTo(120, 0); g.lineTo(76, 120); g.lineTo(-76, 120); g.closePath(); g.stroke(); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 38, -10); g.bezierCurveTo(i * 38 + 34, -60, i * 38 - 34, -90, i * 38 + 8, -150); g.stroke(); } } g.restore();
  }),
  popup0: D(420, 260, (g, w, h) => win(g, w, h, 'Ошибка', ['Операция выполнена', 'успешно.'], ['ОК', 'НЕ ОК'])), popup1: D(420, 260, (g, w, h) => win(g, w, h, 'train.exe', ['Поезд не отвечает.', 'Подождать?'], ['ДА', 'ТОЖЕ ДА'])), popup2: D(420, 260, (g, w, h) => win(g, w, h, 'Внимание', ['Удалить тестировщика', 'безвозвратно?'], ['ДА', 'ДА'])),
  board: D(720, 360, (g, w, h) => { fill(g, '#120a24', 0, 0, w, h); block(g, ['МЕНЮ ДНЯ'], 20, 12, w - 40, 60, { color: '#ffc928' }); const rows = [['дошик с курицей', 'нет курицы'], ['дошик с говядиной', 'нет говядины'], ['дошик', 'нет дошика'], ['счёт', 'уже оплачен вами']]; rows.forEach(([a, b], i) => { text(g, a, 34, 112 + i * 64, { size: 40, font: SANS, weight: 800, color: '#fff', align: 'left', max: 370 }); text(g, b, w - 30, 112 + i * 64, { size: 36, font: HAND, color: i === 3 ? '#7cff9b' : '#ff7d4d', align: 'right', max: 290 }); }); }),
  crash0: D(360, 260, (g, w, h) => { fill(g, '#1746d8', 0, 0, w, h); text(g, ':(', 60, 70, { size: 90, align: 'center' }); block(g, ['Тест упал.', 'Тестировщик тоже.'], 20, 130, w - 40, 100, { font: SANS, align: 'left' }); }),
  crash1: D(360, 260, (g, w, h) => { fill(g, '#0b0f14', 0, 0, w, h); ['✗ логин', '✗ оплата', '✗ кнопка «ОК»', '✓ падение'].forEach((s, i) => text(g, s, 24, 44 + i * 58, { size: 42, font: MONO, weight: 700, color: i === 3 ? '#7cff5b' : '#ff5d68', align: 'left', max: w - 40 })); }),
  crash2: D(360, 260, (g, w, h) => { for (let y = 0; y < 13; y++) for (let x = 0; x < 18; x++) fill(g, (x * 7 + y * 13 + ((x * y) % 5)) % 4 ? '#ff2fd0' : '#0a0a14', x * 20, y * 20, 20, 20); rr(g, 60, 90, 240, 80, 8, '#0a0a14'); text(g, 'НЕТ ТЕКСТУРЫ', w / 2, 130, { size: 40, max: 220, color: '#fff' }); }),
  rack: D(320, 420, (g, w, h) => { fill(g, '#0d1230', 0, 0, w, h); for (let y = 0; y < 14; y++) { rr(g, 10, 8 + y * 29, w - 20, 24, 4, '#1d2654', '#3b4a8c', 2); for (let i = 0; i < 9; i++) fill(g, ['#7cff9b', '#35d6ff', '#ffc928', '#ff3b47', '#16204a'][(y * 5 + i * 3) % 5], 22 + i * 17, 15 + y * 29, 10, 9); fill(g, '#35d6ff', 200, 15 + y * 29, 30 + ((y * 37) % 70), 9); } }),
};
function arrowUp(g: G, x: number, y: number, r: number, c: string) { line(g, [[x, y - r], [x + r, y + r * 0.1], [x + r * 0.42, y + r * 0.1], [x + r * 0.42, y + r], [x - r * 0.42, y + r], [x - r * 0.42, y + r * 0.1], [x - r, y + r * 0.1]], c, 4, true, c); }
function win(g: G, w: number, h: number, title: string, lines: string[], keys: string[]) {
  fill(g, '#d6d2e4', 0, 0, w, h); fill(g, '#2746c8', 6, 6, w - 12, 46); text(g, title, 22, 30, { size: 28, font: SANS, weight: 800, align: 'left', max: 300 }); rr(g, w - 52, 12, 34, 34, 4, '#ff3b47'); text(g, '×', w - 35, 28, { size: 34 });
  icon(g, 66, 128, 44, (q) => { line(q, [[0, -92], [96, 80], [-96, 80]], INK, 12, true, '#ffc928'); text(q, '!', 0, 24, { size: 130, color: INK }); }); block(g, lines, 122, 78, w - 146, 96, { font: SANS, color: INK, align: 'left' });
  keys.forEach((s, i) => { rr(g, w / 2 - 170 + i * 180, 196, 160, 46, 6, '#efecf8', '#6a668a', 4); text(g, s, w / 2 - 90 + i * 180, 220, { size: 26, font: SANS, weight: 800, color: INK, max: 140 }); });
}

/** Полки на одном листе. */
function sheet<K extends string>(key: string, defs: Record<K, Def>, W: number, H: number, material: (t: THREE.CanvasTexture) => THREE.Material): Record<K, Region> {
  const list = (Object.entries(defs) as [K, Def][]).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w), spots: { d: Def; x: number; y: number }[] = [], out = {} as Record<K, Region>;
  let x = 0, y = 0, row = 0;
  for (const [, d] of list) { if (x + d.w > W) { x = 0; y += row + 4; row = 0; } if (y + d.h > H) throw new Error(`TRAIN_ART_FULL: картинки «${key}» не помещаются в лист ${W}×${H}`); spots.push({ d, x, y }); x += d.w + 4; row = Math.max(row, d.h); }
  const m = material(picture(`train-${key}`, W, H, (g) => { for (const s of spots) { g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.d.w, s.d.h); g.clip(); s.d.draw(g, s.d.w, s.d.h); g.restore(); } }));
  list.forEach(([k], i) => { const s = spots[i]; out[k] = { mat: m, u0: (s.x + 1) / W, u1: (s.x + s.d.w - 1) / W, v0: 1 - (s.y + s.d.h - 1) / H, v1: 1 - (s.y + 1) / H }; });
  return out;
}
type Tag = keyof typeof TAGS; type Lit = keyof typeof LIT;
let tags: Record<string, Region> | null = null, lits: Record<string, Region> | null = null;
export const POSTER_COUNT = POSTERS.length, DECAL_COUNT = DECALS.length;
const paper = () => (tags ??= sheet('paper', { ...TAGS, ...Object.fromEntries(POSTERS.map((d, i) => [`poster${i}`, D(288, 403, d)])), ...Object.fromEntries(DECALS.map((d, i) => [`decal${i}`, d])) } as Record<string, Def>, 4096, 2048, (t) => paperMat(t, 0.7)));
export const tagArt = (k: Tag | `poster${number}` | `decal${number}`): Region => paper()[k];
export const litArt = (k: Lit): Region => (lits ??= sheet('lit', LIT as Record<string, Def>, 2048, 2048, (t) => { const m = screenMat(t, 1.25); m.transparent = false; m.alphaTest = 0.02; return m; }))[k];
/** Табличка шириной w на грани: высота берётся из самой картинки. */
const sizes: Record<string, Def> = { ...TAGS, ...LIT };
export function tag(b: Builder, k: Tag, w: number, x: number, y: number, z: number, r: readonly [number, number, number] = [0, 0, 0]): void { const d = sizes[k]; b.pic(w, (w * d.h) / d.w, tagArt(k), x, y, z, { r }); }
export function lit(b: Builder, k: Lit, w: number, x: number, y: number, z: number, r: readonly [number, number, number] = [0, 0, 0]): void { const d = sizes[k]; b.pic(w, (w * d.h) / d.w, litArt(k), x, y, z, { r }); }
