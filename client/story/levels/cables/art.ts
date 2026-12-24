/** Картинки предметов шахты: наклейки на бумаге и пластике, экраны в два кадра. */
import type * as THREE from 'three';
import type { Builder, Region } from '../../../world/props/build';
import { FAT, HAND, MONO, SANS, block, bug, cat, dot, fill, flame, icon, line, onTick, paperMat, picture, robot, rr, screenMat, skull, text, type G } from '../../../world/props/paint';

export const INK = '#10143a';
interface Def { w: number; h: number; draw(g: G, f: 0 | 1, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });

/** Укладка полками; второй кадр лежит под первым, сдвиг на половину листа листает все экраны разом. */
function pack(key: string, defs: Record<string, Def>, W: number, H: number, frames: 1 | 2, material: (t: THREE.CanvasTexture) => THREE.Material): Map<string, Region> {
  const sheets: { name: string; d: Def; x: number; y: number }[][] = [[]], full = H * frames, out = new Map<string, Region>();
  let x = 0, y = 0, row = 0;
  for (const [name, d] of Object.entries(defs).sort((a, b) => b[1].h - a[1].h)) {
    if (d.w > W || d.h > H) throw new Error(`CABLES_ART_TOO_BIG: картинка ${name} не помещается в лист ${key} ${W}×${H}`);
    if (x + d.w > W) { x = 0; y += row + 4; row = 0; }
    if (y + d.h > H) { sheets.push([]); x = y = row = 0; }
    sheets.at(-1)!.push({ name, d, x, y }); x += d.w + 4; row = Math.max(row, d.h);
  }
  sheets.forEach((spots, n) => {
    const m = material(picture(`cables-${key}${n}`, W, full, (g) => {
      for (let f = 0; f < frames; f++) for (const s of spots) { g.save(); g.translate(s.x, s.y + f * H); g.beginPath(); g.rect(0, 0, s.d.w, s.d.h); g.clip(); s.d.draw(g, f as 0 | 1, s.d.w, s.d.h); g.restore(); }
    }));
    for (const s of spots) out.set(s.name, { mat: m, u0: (s.x + 1) / W, u1: (s.x + s.d.w - 1) / W, v0: 1 - (s.y + s.d.h - 1) / full, v1: 1 - (s.y + 1) / full });
  });
  return out;
}

// ───────────────────────── Наклейки ─────────────────────────
const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT): Def => D(w, h, (g) => { fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); } block(g, lines, 16, 8, w - 32, h - 16, { color: ink, font }); });
const note = (lines: string[], bg = '#ffe45c'): Def => D(200, 170, (g, _f, w, h) => { fill(g, bg, 0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(w, h - 44); g.lineTo(w, h); g.lineTo(w - 44, h); g.fill(); block(g, lines, 12, 12, w - 24, h - 28, { color: '#1b1a2b', font: HAND, weight: 700 }); });
const poster = (bg: string, head: string[], foot: string[], accent: string, pic: (g: G) => void): Def => D(340, 470, (g, _f, w, h) => {
  fill(g, bg, 0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
  block(g, head, 28, 24, w - 56, 96, { color: '#fff', stroke: INK, strokeW: 8 }); g.save(); g.translate(w / 2, 238); pic(g); g.restore();
  fill(g, accent, 12, h - 122, w - 24, 110); block(g, foot, 26, h - 116, w - 52, 98, { color: INK });
});
const CORD = ['#22e2f5', '#ff3fa0', '#8dff4a', '#ffb04a', '#a07bff'];
const spaghetti = (g: G) => { g.lineCap = 'round'; for (let i = 0; i < 15; i++) { const a = i * 1.9; for (const [c, lw] of [[INK, 17], [CORD[i % 5]!, 11]] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(Math.cos(a) * 104, Math.sin(a) * 74); g.bezierCurveTo(Math.cos(a + 2) * 130, Math.sin(a + 2) * 90, Math.cos(a + 4) * 110, Math.sin(a + 4) * 80, Math.cos(a + 2.7) * 96, Math.sin(a + 2.7) * 70); g.stroke(); } } };
const plug = (g: G, c = '#ffb04a') => { line(g, [[0, 100], [0, 46]], INK, 26); line(g, [[0, 100], [0, 46]], c, 14); rr(g, -38, -40, 76, 92, 14, c, INK, 9); for (const s of [-1, 1]) rr(g, s * 18 - 7, -92, 14, 56, 5, '#dbe4ff', INK, 7); };
const candle = (g: G) => { rr(g, -30, -20, 60, 108, 10, '#fff3cf', INK, 8); line(g, [[0, -20], [0, -38]], INK, 7); icon(g, 0, -72, 38, flame()); };

const TAGS: Record<string, Def> = {
  p0: poster('#28307a', ['ПОРЯДОК', 'В КАБЕЛЯХ'], ['ПОРЯДОК', 'В ГОЛОВЕ (нет)'], '#22e2f5', spaghetti),
  p1: poster('#7a1f5c', ['ДЁРНУЛ', 'НЕ ТОТ?'], ['НЕ ПРИЗНАВАЙСЯ', 'НИКОГДА'], '#ffb04a', (g) => icon(g, 0, 0, 96, (q) => plug(q))),
  p2: poster('#1b4a5a', ['БЭКАП —'], ['ДЛЯ ТРУСОВ', '(и безработных)'], '#ff6a9a', (g) => icon(g, 0, 0, 96, skull)),
  p3: poster('#3d2a80', ['ПЕРЕЗАГРУЗКА', 'ЛЕЧИТ ВСЁ'], ['КРОМЕ', 'ТВОЕЙ КАРЬЕРЫ'], '#8dff4a', (g) => icon(g, 0, 0, 90, robot('#dbe4ff', '#22e2f5', 'dead'))),
  p4: poster('#5a2438', ['В ПЯТНИЦУ', 'НЕ ДЕПЛОЯТ'], ['В ПЯТНИЦУ', 'МОЛЯТСЯ'], '#ffd76a', (g) => { for (const x of [-64, 0, 64]) icon(g, x, x ? 14 : -6, x ? 62 : 84, candle); }),
  p5: poster('#8a4a18', ['РАЗЫСКИВАЕТСЯ'], ['КТО ПИСАЛ ЭТОТ КОД', '(уже тимлид)'], '#ffe9b8', (g) => { rr(g, -84, -92, 168, 176, 10, '#f3e2bd', INK, 7); dot(g, 0, -20, 46, '#c9a07a', INK, 7); line(g, [[-78, 80], [-40, 38], [40, 38], [78, 80]], INK, 7, true, '#4a5fc8'); rr(g, -50, -34, 100, 20, 6, INK); text(g, '?', 0, 8, { size: 34, color: INK }); }),
  hazard: D(512, 40, (g, _f, w, h) => { fill(g, '#ffc928', 0, 0, w, h); g.fillStyle = INK; for (let x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } }),
  louver: D(256, 128, (g, _f, w, h) => { fill(g, '#1a2052', 0, 0, w, h); for (let y = 8; y < h; y += 20) { fill(g, '#070a22', 10, y, w - 20, 11); fill(g, '#5c6bbd', 10, y + 11, w - 20, 3); } }),
  louverOld: D(256, 128, (g, _f, w, h) => { fill(g, '#d3bd86', 0, 0, w, h); for (let y = 8; y < h; y += 20) { fill(g, '#4d4128', 10, y, w - 20, 10); fill(g, '#fff0c4', 10, y + 10, w - 20, 3); } }),
  keys: D(320, 110, (g, _f, w, h) => { fill(g, '#cdb884', 0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 14; x++) { rr(g, 8 + x * 21.8, 8 + y * 25, 19, 21, 4, (x + y * 3) % 11 === 0 ? '#b0a07a' : '#f4e8c6', '#7b6a43', 2); } rr(g, 84, 83, 140, 21, 4, '#f4e8c6', '#7b6a43', 2); }),
  noteTouch: note(['НЕ ТРОГАТЬ', 'работает,', 'почему — хз']), notePass: note(['пароль:', 'Parol123', '(секретно!)']), noteBack: note(['бэкап', 'сделать', 'в 2014'], '#ff9ac6'), noteRoot: note(['не я', 'это сломал', '© все'], '#9dffb0'), noteLast: note(['доживи', 'до пятницы'], '#9ce8ff'),
  boxWires: plaque(300, 130, '#c98d52', ['ПРОВОДА', '(вдруг пригодятся)'], INK), boxNokia: plaque(300, 130, '#c98d52', ['ЗАРЯДКИ', 'ОТ «НОКИИ», 400 шт'], INK), boxWhat: plaque(300, 130, '#c98d52', ['ХЗ ЧТО ЭТО.', 'НЕ ВЫКИДЫВАТЬ'], INK), boxAdapt: plaque(300, 130, '#c98d52', ['ПЕРЕХОДНИКИ', 'С ПЕРЕХОДНИКОВ'], INK),
  account: plaque(420, 150, '#ffd52e', ['ОДИН ЭС:', 'ПРЕИСПОДНЯЯ 8.3'], '#c3202e', '#c3202e'), close: plaque(420, 120, '#c3202e', ['ЗАКРЫТИЕ МЕСЯЦА', 'не входить, не дышать'], '#ffe9a0'),
  cryo: plaque(360, 110, '#eef6ff', ['ПЕЛЬМЕНИ', 'ДЕЖУРНОЙ СМЕНЫ'], '#c3202e', '#2a7fd0'), cryoB: plaque(360, 110, '#eef6ff', ['СТАЖЁР.', 'РАЗМОРОЗИТЬ В Q3'], '#1c4fd0', '#2a7fd0'), cryoC: plaque(360, 110, '#eef6ff', ['ОБЕЩАНИЯ HR,', 'ХРАНИТЬ ВЕЧНО'], '#8a2a9a', '#2a7fd0'),
  nitro: plaque(230, 110, '#ffc928', ['−196 °C', 'лизать нельзя'], INK, INK), crac: plaque(420, 90, '#1b2150', ['МОРОЗ-3000. ДЛЯ СЕРВЕРОВ, НЕ ДЛЯ ВАС'], '#bfeaff'),
  ups: plaque(420, 120, '#eef3ff', ['ИБП. ДЕРЖИТ 4 МИНУТЫ,', 'ИЗ НИХ 3 — ПАНИКА'], INK, '#ff3a48'), pilot: plaque(230, 70, '#eef3ff', ['МАКС. 2 КВТ', '(сейчас 40)'], '#c3202e'),
  altar: plaque(360, 100, '#2a1f66', ['ВАЙ-ФАЙ, ПРИДИ'], '#8dff4a', '#8dff4a'), admin: plaque(260, 160, '#eef3ff', ['АДМИН', 'ждёт ответа', 'вендора с 2009'], INK, '#22a0f5'),
  tape: plaque(420, 90, '#0f5f7a', ['ЗАРПЛАТА 1987–2007'], '#ffe9b8', '#ffe9b8'), spool: plaque(230, 230, '#eef3ff', ['ВИТАЯ', 'ПАРА', '(в разводе)'], '#c3202e', INK), smile: plaque(300, 90, '#ffc928', ['УЛЫБНИСЬ,', 'ТЫ УВОЛЕН'], INK, INK),
  phone: plaque(420, 100, '#1b2150', ['НАЖМИТЕ 1, ЧТОБЫ', 'ЗАПЛАКАТЬ'], '#22e2f5', '#22e2f5'), gift: plaque(200, 90, '#fff3cf', ['ПРЕМИЯ', '(муляж)'], '#c3202e'), hero: plaque(260, 90, '#fff3cf', ['ОТДЕЛУ ИТ', '(подозрительно)'], '#1c4fd0'),
  frozen: plaque(300, 100, '#dff4ff', ['ПРОЕКТ ЗАМОРОЖЕН', 'вместе с командой'], '#1c4fd0', '#1c4fd0'), fish: plaque(200, 90, '#ffd76a', ['sudo', 'рыба'], INK, INK, MONO), old: plaque(260, 80, '#e6d5a8', ['КОРВЕТ-86'], '#6b2f1c'),
  smart: plaque(330, 90, '#1b2150', ['ПОСЛЕДНИЙ РУБЕЖ ОБОРОНЫ'], '#ffb04a', '#ffb04a', SANS),
};
let tags: Map<string, Region> | undefined;
export function tagArt(name: string): Region { tags ??= pack('tags', TAGS, 1024, 1024, 1, (t) => paperMat(t)); const r = tags.get(name); if (!r) throw new Error(`CABLES_TAG_UNKNOWN: наклейки «${name}» нет`); return r; }
/** Наклейка шириной w с верными пропорциями. */
export const tag = (b: Builder, name: string, w: number, x: number, y: number, z: number, r?: readonly [number, number, number]) => b.pic(w, (w * TAGS[name]!.h) / TAGS[name]!.w, tagArt(name), x, y, z, r ? { r } : {});

// ───────────────────────── Экраны ─────────────────────────
const W = 256, H = 192, GREEN = '#7dff6a', AMB = '#ffbe4a';
const crt = (c: string, bg: string, lines: readonly (readonly [string, string])[], size = 21): Def => D(W, H, (g, f) => {
  fill(g, bg, 0, 0, W, H); g.font = `700 ${size}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = c;
  const step = (H - 24) / lines.length; lines.forEach((l, i) => { const s = l[f]; g.globalAlpha = i === lines.length - 1 ? 1 : 0.88; const w = g.measureText(s).width; g.save(); g.translate(14, 14 + step * (i + 0.5)); if (w > W - 26) g.scale((W - 26) / w, 1); g.fillText(s, 0, 0); g.restore(); }); g.globalAlpha = 1;
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6);
});
const same = (s: string) => [s, s] as const;
const eyes = (c: string, bg: string, mad: boolean): Def => D(W, H, (g, f) => {
  fill(g, bg, 0, 0, W, H); for (const s of [-1, 1]) { const x = W / 2 + s * 56; if (f && !mad) fill(g, c, x - 26, 74, 52, 9); else { dot(g, x, 78, 27, c); dot(g, x + (f ? 7 : -5), 82, 11, bg); if (mad) line(g, [[x + s * 34, 34], [x - s * 26, 58]], c, 13); } }
  g.strokeStyle = c; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); if (mad) { g.moveTo(74, 150); for (let i = 1; i < 7; i++) g.lineTo(74 + i * 18, i % 2 ? 134 : 150); } else g.arc(W / 2, 122, 30, 0.3, 2.84); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6);
});
const SCREENS: Record<string, Def> = {
  pascal: crt(GREEN, '#04240c', [same('program ZARPLATA;'), same('begin'), same(" writeln('позже');"), same(' goto 1987;'), ['end._', 'end.']]),
  cobol: crt(AMB, '#2a1602', [same('IDENTIFICATION'), same('DIVISION.'), same('PERFORM UVOLIT'), same(' UNTIL PUSTO.'), ['STOP RUN. _', 'STOP RUN.']]),
  dos: crt('#dfe7ff', '#0a0c18', [same('C:\\> dir premia'), same('Файл не найден'), same('C:\\> del *.*'), ['Точно? (Д/д)_', 'Точно? (Д/д)']]),
  bsod: D(W, H, (g, f) => { fill(g, '#1747d8', 0, 0, W, H); text(g, ':(', 44, 48, { size: 56, color: '#fff', font: SANS, weight: 400 }); block(g, ['Ваш отдел столкнулся', 'с проблемой: вы.', f ? 'Собрано 99 %' : 'Собрано 98 %'], 16, 86, W - 32, 90, { color: '#fff', font: SANS, weight: 600, align: 'left' }); }),
  ok: eyes(GREEN, '#04240c', false), mad: eyes('#ff5a3a', '#2c0608', true), cyanface: eyes('#8af4ff', '#04202c', false),
  temp: D(W, H, (g, f) => { fill(g, '#041a30', 0, 0, W, H); text(g, f ? '−41°' : '−40°', W / 2, 76, { size: 92, color: '#8fe9ff', max: W - 30 }); text(g, 'жарковато', W / 2, 152, { size: 34, color: '#fff', font: SANS, weight: 700, max: W - 40 }); }),
  ups: D(W, H, (g, f) => { fill(g, '#1c0408', 0, 0, W, H); text(g, f ? '03:59' : '04:00', W / 2, 84, { size: 82, color: '#ff5a48', font: MONO, max: W - 26 }); text(g, f ? 'ПАНИКУЙТЕ' : 'СПОКОЙНО', W / 2, 156, { size: 34, color: '#ffb04a', max: W - 40 }); }),
  queue: D(W, H, (g, f) => { fill(g, '#04202c', 0, 0, W, H); text(g, 'ВЫ В ОЧЕРЕДИ', W / 2, 36, { size: 28, color: '#8af4ff', max: W - 30 }); text(g, f ? '9 999 999' : '9 999 998', W / 2, 98, { size: 54, color: '#fff', font: MONO, max: W - 24 }); text(g, 'ожидание: 12 лет', W / 2, 156, { size: 25, color: '#ff8ac6', font: SANS, weight: 700, max: W - 30 }); }),
  month: D(W, H, (g, f) => { fill(g, '#fff6cc', 0, 0, W, H); block(g, ['ЗАКРЫТИЕ МЕСЯЦА'], 14, 14, W - 28, 36, { color: '#c3202e' }); rr(g, 20, 66, W - 40, 30, 6, '#fff', '#c3202e', 5); fill(g, '#c3202e', 26, 72, f ? 9 : 14, 18); block(g, [f ? '3 % (было 5 %)' : '5 %', 'осталось: 11 месяцев'], 14, 108, W - 28, 70, { color: INK, font: SANS, weight: 800 }); }),
  wifi: D(W, H, (g, f) => { fill(g, '#0a1030', 0, 0, W, H); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = f && i === 2 ? '#2a3a6a' : '#8dff4a'; g.lineWidth = 15; g.beginPath(); g.arc(W / 2, 132, 32 + i * 30, -2.36, -0.78); g.stroke(); } dot(g, W / 2, 132, 13, '#8dff4a'); text(g, f ? 'НЕТ СЕТИ' : 'ПОЧТИ', W / 2, 170, { size: 26, color: '#fff', max: W - 40 }); }),
  adm: crt(GREEN, '#04240c', [same('$ ping vendor'), same('timeout'), same('$ ping vendor'), ['timeout _', 'timeout']], 24),
  snake: D(W, H, (g, f) => { fill(g, '#9fbf3a', 0, 0, W, H); g.strokeStyle = '#2a3808'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); const p = [[6, 5], [7, 5], [8, 5], [8, 6], [8, 7], [9, 7], [10, 7], [11, 7]]; for (const [x, y] of p) fill(g, '#2a3808', (x! + (f ? 1 : 0)) * 16, y! * 16, 14, 14); dot(g, 14 * 16, 7.4 * 16, 7, '#2a3808'); text(g, '1987', 46, 32, { size: 24, color: '#2a3808', font: MONO }); }),
  bugs: D(W, H, (g, f) => { fill(g, '#04202c', 0, 0, W, H); icon(g, f ? 96 : 84, 84, 54, bug, f ? 0.2 : -0.2); text(g, 'ФИЧА', W * 0.68, 84, { size: 40, color: '#ff8ac6', max: 110 }); text(g, 'принято, закрыто', W / 2, 160, { size: 25, color: '#8af4ff', font: SANS, weight: 700, max: W - 30 }); }),
  kitty: D(W, H, (g, f) => { fill(g, '#2a1f66', 0, 0, W, H); icon(g, W / 2, 84, 62, cat('#ffb04a', f ? 'hang' : 'ok')); text(g, 'мониторинг', W / 2, 166, { size: 26, color: '#fff', font: SANS, weight: 700 }); }),
};
let screens: Map<string, Region> | undefined;
export function screenArt(name: string): Region {
  screens ??= pack('screens', SCREENS, 1040, 788, 2, (t) => { onTick((time) => { t.offset.y = Math.floor(time / 0.9) % 2 ? -0.5 : 0; }); return screenMat(t, 1.3); });
  const r = screens.get(name); if (!r) throw new Error(`CABLES_SCREEN_UNKNOWN: экрана «${name}» нет`); return r;
}
