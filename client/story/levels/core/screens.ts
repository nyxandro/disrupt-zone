/** Светящиеся экраны и вывески ядра: все на одном листе, поэтому рисуются одним вызовом, сколько бы их ни висело. */
import type * as THREE from 'three';
import type { Region } from '../../../world/props/build';
import { bug, cat, heart, icon, picture, robot, screenMat, skull } from '../../../world/props/paint';
import { FAT, HAND, MONO, P, SANS, badge, block, button, fill, rr, text, windowArt, type G } from './pal';

interface Def { w: number; h: number; draw(g: G, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });

const FAR: readonly (readonly [string, readonly string[], 'x' | '!' | '?', string])[] = [
  ['ДИРЕКТОР.EXE', ['Вы уверены,', 'что вы есть?'], '?', 'НЕТ'], ['Отпуск.dll', ['Файл не найден.', 'И не искали.'], 'x', 'ОК'], ['Зарплата.xls', ['Недостаточно прав,', 'чтобы это открыть'], '!', 'ПЛАКАТЬ'],
  ['Совесть.sys', ['Не отвечает', 'с 2019 года'], '?', 'ЖДАТЬ'], ['Коллектив.zip', ['Архив повреждён.', 'Морально.'], 'x', 'ОК'], ['Мотивация.exe', ['Удалена', 'за ненадобностью'], '!', 'ОК'],
];
const far = (n: number): Def => D(480, 300, (g, w, h) => { const [t, b, k, no] = FAR[n], q = windowArt(g, w, h, t, { bar: n % 2 ? '#15161e' : '#a50f24' }); badge(g, q.x + 56, q.y + 70, 42, k); block(g, [...b], q.x + 112, q.y + 16, q.w - 130, 110, { color: '#15161e', align: 'left' }); button(g, w / 2 - 166, h - 84, 150, 58, 'ОК'); button(g, w / 2 + 16, h - 84, 150, 58, no, true); });

const ERR: readonly (readonly [string, readonly string[], 'x' | '!' | '?'])[] = [
  ['Ошибка', ['Сотрудник не найден.', 'Создать нового?'], 'x'], ['Внимание', ['Обнаружена личная жизнь.', 'Удалить?'], '!'], ['Критическая ошибка', ['Кофе закончился.', 'Продолжать нельзя.'], 'x'],
  ['Справка', ['Справки не будет.', 'Обратитесь к себе.'], '?'], ['Обновление', ['Установлено 1 из 4000.', 'Не дышите.'], '!'], ['Системная ошибка', ['Премия.exe вызвала', 'смех у бухгалтерии'], 'x'],
];
const err = (n: number): Def => D(400, 250, (g, w, h) => { const [t, b, k] = ERR[n], q = windowArt(g, w, h, t, { bar: n % 3 === 0 ? '#a50f24' : '#15161e' }); badge(g, q.x + 44, q.y + 56, 34, k); block(g, [...b], q.x + 90, q.y + 12, q.w - 104, 92, { color: '#15161e', align: 'left', font: SANS, weight: 800 }); button(g, w / 2 - 70, h - 66, 140, 46, 'ОК', n % 2 === 1); });

const bios = (rows: readonly (readonly [string, string])[], foot: string): Def => D(512, 600, (g, w, h) => {
  fill(g, '#07080c', 0, 0, w, h); g.strokeStyle = '#c9cede'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); text(g, 'ГигаЧё БИОС v6.66', 34, 52, { size: 36, color: '#fff', align: 'left', font: MONO, max: w - 68 }); fill(g, '#c9cede', 24, 82, w - 48, 4);
  rows.forEach(([a, b], i) => { const y = 122 + i * 46; text(g, a, 34, y, { size: 27, color: '#aab0c4', align: 'left', font: MONO, weight: 700, max: 300 }); text(g, b, w - 34, y, { size: 27, color: b === 'ОК' ? '#fff' : P.red, align: 'right', font: MONO, weight: 800, max: 176 }); }); fill(g, P.red, 24, h - 84, w - 48, 52); text(g, foot, w / 2, h - 57, { size: 30, color: '#fff', font: MONO, max: w - 80 });
});
const strip = (s: string, w = 560, h = 52, ink = '#fff', bg = '#15161e'): Def => D(w, h, (g) => { fill(g, bg, 0, 0, w, h); for (let i = 0; i < 3; i++) { const x = w - (3 - i) * h * 0.92; if (i === 2) fill(g, P.red, x, 0, h * 0.92, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); const c = x + h * 0.46, r = h * 0.17; if (i === 0) { g.moveTo(c - r, h / 2 + r); g.lineTo(c + r, h / 2 + r); } else if (i === 1) g.rect(c - r, h / 2 - r, r * 2, r * 2); else { g.moveTo(c - r, h / 2 - r); g.lineTo(c + r, h / 2 + r); g.moveTo(c + r, h / 2 - r); g.lineTo(c - r, h / 2 + r); } g.stroke(); } text(g, s, 18, h * 0.54, { size: h * 0.56, color: ink, align: 'left', font: SANS, weight: 800, max: w - h * 3.2 }); });
const neon = (s: string, c: string): Def => D(512, 120, (g, w, h) => { fill(g, '#090a10', 0, 0, w, h); rr(g, 8, 8, w - 16, h - 16, 22, undefined, c, 7); g.shadowColor = c; g.shadowBlur = 22; for (let i = 0; i < 2; i++) text(g, s, w / 2, h * 0.53, { size: 66, color: c, max: w - 60 }); g.shadowBlur = 0; text(g, s, w / 2, h * 0.53, { size: 66, color: '#ffffff', max: w - 60 }); });
const rules = (t: string, list: readonly string[]): Def => D(560, 330, (g, w, h) => { fill(g, '#0a0508', 0, 0, w, h); rr(g, 10, 10, w - 20, h - 20, 16, undefined, P.red, 8); text(g, t, w / 2, 54, { size: 44, color: P.red, max: w - 60 }); list.forEach((s, i) => text(g, s, 44, 116 + i * 58, { size: 38, color: '#fff', align: 'left', font: SANS, weight: 800, max: w - 88 })); });

const DEFS = {
  far0: far(0), far1: far(1), far2: far(2), far3: far(3), far4: far(4), far5: far(5), err0: err(0), err1: err(1), err2: err(2), err3: err(3), err4: err(4), err5: err(5),
  junk0: D(128, 96, (g, w, h) => { fill(g, '#07080c', 0, 0, w, h); for (let i = 0; i < 9; i++) fill(g, i % 4 ? '#8a90a4' : P.red, 8, 8 + i * 9, 20 + ((i * 37) % 90), 4); }),
  junk1: D(128, 96, (g, w, h) => { fill(g, '#07080c', 0, 0, w, h); for (const e of [38, 90]) fill(g, '#fff', e - 10, 34, 20, 14); fill(g, P.red, 34, 66, 60, 5); }),
  junk2: D(128, 96, (g, w, h) => { fill(g, '#07080c', 0, 0, w, h); text(g, '404', w / 2, h / 2, { size: 54, color: '#cfd4e2', max: 110 }); }),
  junk3: D(128, 96, (g, w, h) => { fill(g, '#07080c', 0, 0, w, h); for (let i = 0; i < 160; i++) fill(g, `rgba(220,226,240,${((i * 7919) % 100) / 130})`, (i * 53) % w, (i * 31) % h, 5, 3); }),
  bios0: bios([['Память', '7 секунд'], ['Процессор', 'против'], ['Совесть', 'НЕ НАЙДЕНА'], ['Скрепка', 'ОК'], ['Клавиатура', 'НЕТ КЛАВИШИ Z'], ['Отпуск', 'НЕ НАЙДЕН'], ['Кофе', 'ОК']], 'НАЖМИТЕ ЛЮБУЮ КЛАВИШУ'),
  bios1: bios([['Страница', '1 из 4000'], ['Согласие', 'ОБЯЗАТЕЛЬНО'], ['Несогласие', 'ТОЖЕ СОГЛАСИЕ'], ['Почка', 'ЛЕВАЯ'], ['Душа', 'В ЗАЛОГЕ'], ['Возврат', 'СМЕШНО'], ['Мелкий шрифт', 'ОК']], 'ЛИСТАЙТЕ, НЕ ЧИТАЙТЕ'),
  mem0: strip('воспоминание_1_HR.jpg — Просмотр', 560, 52, '#fff', '#c04a80'), mem1: strip('воспоминание_2_серверная.jpg — Просмотр', 560, 52, '#fff', '#0e7f96'), mem2: strip('воспоминание_3_лес.jpg — Просмотр', 560, 52, '#fff', '#6a22d0'), mem3: strip('воспоминание_4_поезд.jpg — Просмотр', 560, 52, '#fff', '#a3283a'), mem4: strip('воспоминание_5_облако.jpg — Просмотр', 560, 52, '#fff', '#c98a2c'),
  neon0: neon('МЫ ВАМ ПЕРЕЗВОНИМ', '#ff4f96'), neon1: neon('УЛЫБАЙТЕСЬ', '#2fe0b6'), neon2: neon('ПОРТ ОТМЕНЫ', '#ff2138'),
  rules0: rules('ПРАВИЛА ФАЙРВОЛА', ['1. Никого не пускать', '2. Ни за что не пускать', '3. Пустил — уволен', '4. Все уволены']), rules1: rules('ПЕСОЧНИЦА', ['Копать запрещено', 'Куличики — по заявке', 'Ведёрко сдать', 'Слёзы убирать за собой']),
  spy0: D(256, 192, (g, w, h) => { fill(g, '#0a0508', 0, 0, w, h); text(g, 'ВИЖУ', w / 2, h - 26, { size: 30, color: P.red, font: MONO }); }), stop: D(256, 256, (g, w, h) => { fill(g, '#0a0508', 0, 0, w, h); icon(g, w / 2, h / 2, 100, skull); }),
  bug: D(256, 256, (g, w, h) => { fill(g, '#0b0d14', 0, 0, w, h); icon(g, w / 2, h / 2, 96, bug); }), cat: D(256, 256, (g, w, h) => { fill(g, '#0b0d14', 0, 0, w, h); icon(g, w / 2, h / 2, 104, cat('#f2f4fa')); }), bot: D(256, 256, (g, w, h) => { fill(g, '#0b0d14', 0, 0, w, h); icon(g, w / 2, h / 2, 96, robot('#e9ebf4', P.red, 'evil')); }), love: D(256, 256, (g, w, h) => { fill(g, '#0b0d14', 0, 0, w, h); icon(g, w / 2, h / 2, 96, heart(P.red)); }),
  code: D(256, 384, (g, w, h) => { fill(g, '#08090d', 0, 0, w, h); const L = ['if (human) {', '  fire(human);', '}', 'salary = 0;', 'bonus = -1;', '// TODO: совесть', 'while (true) {', '  meeting();', '}', 'undo = null;']; L.forEach((s, i) => text(g, s, 14, 30 + i * 36, { size: 24, color: i === 5 ? '#7d8398' : i === 9 ? P.red : '#e8ebf5', align: 'left', font: MONO, weight: 700, max: w - 26 })); }),
  sad: D(256, 192, (g, w, h) => { fill(g, '#15161e', 0, 0, w, h); text(g, ':(', w * 0.3, h * 0.42, { size: 110, color: '#fff', font: SANS }); block(g, ['У нас', 'проблемы.', 'Это вы.'], w * 0.5, 22, w * 0.46, h * 0.7, { color: '#fff', font: SANS, weight: 700, align: 'left' }); }),
  hand: D(256, 192, (g, w, h) => { fill(g, '#ffe45c', 0, 0, w, h); block(g, ['пароль:', '12345', '(никому!)'], 16, 14, w - 32, h - 28, { font: HAND, color: '#15161e' }); }), big: D(256, 128, (g, w, h) => { fill(g, P.red, 0, 0, w, h); block(g, ['СРОЧНО'], 14, 14, w - 28, h - 28, { font: FAT, color: '#fff' }); }),
} satisfies Record<string, Def>;
export type Lit = keyof typeof DEFS;

const W = 2048, PAD = 6;
let sheet: { mat: THREE.Material; at: Map<string, readonly [number, number, number, number]>; h: number } | null = null;
function open(): NonNullable<typeof sheet> {
  if (sheet) return sheet;
  const list = Object.entries(DEFS).sort((a, b) => b[1].h - a[1].h), at = new Map<string, readonly [number, number, number, number]>(); let x = 0, y = 0, row = 0;
  for (const [k, d] of list) { if (x + d.w + PAD * 2 > W) { x = 0; y += row; row = 0; } at.set(k, [x + PAD, y + PAD, d.w, d.h]); x += d.w + PAD * 2; row = Math.max(row, d.h + PAD * 2); }
  const H = y + row, t = picture('core-lit', W, H, (g) => { for (const [k, d] of list) { const [px, py] = at.get(k)!; g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, d.w, d.h); g.clip(); d.draw(g, d.w, d.h); g.restore(); } });
  t.anisotropy = 8;
  return (sheet = { mat: screenMat(t, 0.95), at, h: H });
}
/** Место картинки на общем листе. */
export function lit(k: Lit): Region { const s = open(), [x, y, w, h] = s.at.get(k)!; return { mat: s.mat, u0: x / W, u1: (x + w) / W, v0: 1 - (y + h) / s.h, v1: 1 - y / s.h }; }
