/** Вывески: неон, бегущая строка, логотип ресепшена. */
import { mat } from '../../gfx/kit';
import * as THREE from 'three';
import { pick, type Region } from './build';
import { FAT, HAND, SANS, dot, fill, icon, line, mug, onTick, picture, robot, screenMat, text, whole, type G } from './paint';

const NW = 832, NH = 256;
/** Неоновая трубка: широкое цветное сияние, цвет и белая сердцевина. */
function neonText(g: G, s: string, x: number, y: number, size: number, c: string, max: number, font = FAT) {
  g.save(); g.lineJoin = 'round';
  const o = { size, font, weight: 900, max, color: 'rgba(0,0,0,0)', stroke: c, strokeW: size * 0.085 };
  g.shadowColor = c; g.shadowBlur = size * 0.3; const fit = text(g, s, x, y, o); g.shadowBlur = size * 0.12; text(g, s, x, y, o);
  g.shadowBlur = 0; g.globalAlpha = 0.42; text(g, s, x, y, { size: fit, font, weight: 900, color: c, stroke: c, strokeW: 1 }); g.globalAlpha = 1;
  text(g, s, x, y, { size: fit, font, weight: 900, color: 'rgba(0,0,0,0)', stroke: '#ffffff', strokeW: size * 0.032 }); g.restore();
}
function neonLine(g: G, pts: [number, number][], c: string) { g.save(); g.shadowColor = c; g.shadowBlur = 26; line(g, pts, c, 11); g.shadowBlur = 0; line(g, pts, '#fff', 4); g.restore(); }

export interface NeonDef { a: string; b: string; draw(g: G): void }
export const NEONS: NeonDef[] = [
  { a: '#22d3ee', b: '#ff4fa3', draw: (g) => { neonText(g, 'DISRUPT', 296, 112, 170, '#22d3ee', 520); neonText(g, 'ZONE', 690, 128, 130, '#ff4fa3', 236); neonLine(g, [[44, 206], [548, 206]], '#ffd23f'); } },
  { a: '#ff4fa3', b: '#ffd23f', draw: (g) => { neonText(g, 'HELLO, PIZDEC', 416, 130, 180, '#ff4fa3', 784); } },
  { a: '#ffd23f', b: '#22d3ee', draw: (g) => { neonText(g, 'ВЧЕРА', 416, 72, 118, '#ffd23f', 620); neonText(g, 'РАБОТАЛО', 416, 184, 118, '#22d3ee', 760); } },
  { a: '#7cff5b', b: '#ff6b35', draw: (g) => { neonText(g, 'КОД • КОФЕ', 416, 72, 116, '#7cff5b', 760); neonText(g, 'КАПЕЦ', 416, 184, 118, '#ff6b35', 620); } },
  { a: '#a06bff', b: '#ff3b47', draw: (g) => { neonText(g, 'НЕЙРОХАЙП', 416, 88, 150, '#a06bff', 780); neonText(g, 'и немного мозгов', 416, 204, 74, '#ff5d68', 640, SANS); } },
  { a: '#ff3b47', b: '#22d3ee', draw: (g) => { neonText(g, 'ТОКСИЧНО', 416, 84, 150, '#ff3b47', 780); neonText(g, 'но вайбово', 416, 202, 84, '#22d3ee', 560, HAND); } },
];
const flicker = new Set<number>();
export function neonArt(variant: number): { reg: Region; def: NeonDef } {
  const i = pick(variant, NEONS.length), def = NEONS[i]!;
  const m = screenMat(picture(`neon${i}`, NW, NH, (g) => { fill(g, '#0b0a16', 0, 0, NW, NH); def.draw(g); }), 1.5);
  if (!flicker.has(i)) {
    flicker.add(i);
    // Редкое подмигивание умирающего трансформатора: пара коротких провалов раз в несколько секунд.
    onTick((t) => { const c = (t + i * 1.7) % (5.3 + i * 0.6); m.emissiveIntensity = c < 0.32 && Math.sin(c * 62) > 0.1 ? 0.55 : 1.5 + Math.sin(t * 2.1 + i) * 0.06; });
  }
  return { reg: whole(m), def };
}

export const logoArt = (): Region => whole(screenMat(picture('logo', 768, 192, (g) => {
  const l = g.createLinearGradient(0, 0, 768, 0); l.addColorStop(0, '#2a2745'); l.addColorStop(1, '#4a2a7d'); g.fillStyle = l; g.fillRect(0, 0, 768, 192);
  icon(g, 96, 100, 66, robot('#fff3df', '#22d3ee', 'evil')); text(g, 'DISRUPT ZONE', 186, 76, { size: 92, align: 'left', max: 560, color: '#22d3ee' }); text(g, 'ломаем всё, кроме рынка', 188, 146, { size: 44, font: SANS, weight: 800, align: 'left', max: 556, color: '#ffd23f' });
}), 1));

const TW = 1024, TH = 256, ROWS = 8, ROW = TH / ROWS;
export const TICKER_WINDOW = 312; // пикселей строки видно в 3,9 м табло
const FEEDS: { color: string; lines: string[] }[] = [
  { color: '#ff4a08', lines: ['ПРОД УПАЛ. НЕ ТРОГАЙТЕ, ОН ОТДЫХАЕТ', 'НЕЙРОКОИН: 0,00 ₽ — САМОЕ ВРЕМЯ БРАТЬ!', 'ПАЛЫЧ, СЕРВЕРНАЯ ГОРИТ. ОПЯТЬ', 'КТО НАССАЛ В КУЛЕР? КАМЕРЫ ВСЁ ВИДЕЛИ', 'AGI ЧЕРЕЗ ДВЕ НЕДЕЛИ (УЖЕ ЧЕТВЁРТЫЙ ГОД)', 'ВАЛЕРА, ХВАТИТ КОММИТИТЬ В MASTER', 'ВНИМАНИЕ: СТЕНДАП ДЛИТСЯ 3-Й ЧАС', 'УВОЛЕНЫ СЕГОДНЯ: ТЫ. ПОЗДРАВЛЯЕМ!'] },
  { color: '#18ff3a', lines: ['ТОКЕНЫ КОНЧИЛИСЬ — ДУМАЙТЕ САМИ', 'КУРС: 1 СЕНЬОР = 3 ДЖУНА = 40 ДОШИКОВ', 'ИЛОН КУПИЛ ТУАЛЕТ. ВХОД ПО ПОДПИСКЕ', 'ДО РЕЛИЗА ОСТАЛОСЬ −14 ДНЕЙ', 'КЛАВИАТУРОЙ ПО ЕБАЛУ — ЭТО КОД-РЕВЬЮ', 'СНЕЖАНА ИЩЕТ ВАС. БЕГИТЕ', 'БЭКАПОВ НЕТ. И НЕ БЫЛО. СПИТЕ СПОКОЙНО', 'КИТ ДИПСИК СДЕЛАЛ ТО ЖЕ, НО ЗА 6 КОПЕЕК'] },
];
const running = new Set<number>();
export function tickerArt(variant: number): { lit: Region; mask: Region; color: string } {
  const i = pick(variant, FEEDS.length), f = FEEDS[i]!;
  const t = picture(`ticker${i}`, TW, TH, (g) => {
    fill(g, '#000', 0, 0, TW, TH);
    f.lines.forEach((s, r) => { g.save(); g.beginPath(); g.rect(0, r * ROW + 1, TW, ROW - 2); g.clip(); text(g, s, 4, r * ROW + ROW / 2 + 2, { size: 24, color: '#fff', align: 'left', font: SANS, weight: 800, max: TW - TICKER_WINDOW - 12 }); g.restore(); });
    // Лампа либо горит, либо нет: сглаживание шрифта убираем порогом.
    const d = g.getImageData(0, 0, TW, TH), c = new THREE.Color(f.color).convertLinearToSRGB();
    for (let p = 0; p < d.data.length; p += 4) { const on = d.data[p]! > 118; d.data[p] = on ? c.r * 255 : 20; d.data[p + 1] = on ? c.g * 255 : 14; d.data[p + 2] = on ? c.b * 255 : 18; }
    g.putImageData(d, 0, 0);
  }, true);
  if (!running.has(i)) {
    running.add(i);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.anisotropy = 8;
    const pass = TW / 95;
    onTick((time) => { const k = time / pass + i * 0.4, n = Math.floor(k); t.offset.x = ((k - n) * TW - TICKER_WINDOW) / TW; t.offset.y = -(n % ROWS) / ROWS; });
  }
  const mask = picture('ledmask', 8, 8, (g) => { g.clearRect(0, 0, 8, 8); g.fillStyle = 'rgba(5,4,10,.7)'; g.fillRect(0, 0, 8, 2); g.fillRect(0, 0, 2, 8); });
  mask.wrapS = mask.wrapT = THREE.RepeatWrapping;
  return {
    lit: { mat: screenMat(t, 1.9), u0: 0, u1: TICKER_WINDOW / TW, v0: 1 - 1 / ROWS + 0.002, v1: 0.998 },
    mask: { mat: mat('#ffffff', { map: mask, opacity: 0.99, rough: 0.5 }), u0: 0, u1: TICKER_WINDOW, v0: 0, v1: ROW },
    color: f.color,
  };
}

const CW = 256;
export const clockArt = (variant: number): Region => {
  const i = pick(variant, 3);
  return whole(screenMatPaper(`clock${i}`, (g) => {
    const [bg, ink, acc] = ([['#fff3df', '#1b1a2b', '#ff3b47'], ['#2a2745', '#fff3df', '#22d3ee'], ['#ffd23f', '#1b1a2b', '#7b3ff2']] as const)[i]!;
    fill(g, bg, 0, 0, CW, CW); const words = [['ДЕДЛАЙН', 'ОБЕД', 'ДОМОЙ?', 'НЕТ'], ['КОФЕ', 'КОФЕ', 'КОФЕ', 'КОФЕ'], ['ПИЗДЕЦ', 'РАНО', 'ПОЗДНО', 'ПОХУЙ']][i]!;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; if (k % 3) dot(g, 128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110, 6, ink); }
    text(g, words[0]!, 128, 34, { size: 26, color: acc, max: 80 }); text(g, words[1]!, 202, 128, { size: 26, color: ink, max: 78 }); text(g, words[2]!, 128, 222, { size: 26, color: ink, max: 80 }); text(g, words[3]!, 52, 128, { size: 26, color: ink, max: 74 });
    if (i === 1) icon(g, 128, 84, 20, mug('#ff6b35'));
  }));
};
function screenMatPaper(key: string, draw: (g: G) => void) { return mat('#ffffff', { map: picture(key, CW, CW, (g) => draw(g)), rough: 0.5 }); }

