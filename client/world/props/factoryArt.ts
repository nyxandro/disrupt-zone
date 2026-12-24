/** Надписи завода: наклейки на корпусах, лица агентов, дисплеи в два кадра и бегущие полосы света. */
import type { Region } from './build';
import type { R3 } from './factoryKit';
import type { Builder } from './build';
import * as THREE from 'three';
import { FAT, HAND, MONO, SANS, block, bug, dot, duck, fill, flame, heart, icon, line, mug, onTick, paperMat, picture, poop, robot, rr, screenMat, server, skull, text, type G } from './paint';

const INK = '#1b1a2b', NIGHT = '#0c1130';
interface Def { w: number; h: number; draw(g: G, f: 0 | 1, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });

/** Укладка полками, при нехватке места — на следующий лист. Два кадра лежат друг под другом: сдвиг на половину высоты листает все картинки разом. */
function pack(key: string, defs: Record<string, Def>, W: number, H: number, frames: 1 | 2, material: (t: THREE.CanvasTexture) => THREE.Material): Map<string, Region> {
  const sheets: { name: string; d: Def; x: number; y: number }[][] = [[]], full = H * frames, out = new Map<string, Region>();
  let x = 0, y = 0, row = 0;
  for (const [name, d] of Object.entries(defs).sort((a, b) => b[1].h - a[1].h)) {
    if (d.w > W || d.h > H) throw new Error(`FACTORY_LABEL_TOO_BIG: картинка ${name} не помещается в лист ${key} ${W}×${H}`);
    if (x + d.w > W) { x = 0; y += row + 4; row = 0; }
    if (y + d.h > H) { sheets.push([]); x = y = row = 0; }
    sheets.at(-1)!.push({ name, d, x, y }); x += d.w + 4; row = Math.max(row, d.h);
  }
  sheets.forEach((spots, n) => {
    const m = material(picture(`factory-${key}${n}`, W, full, (g) => {
      for (let f = 0; f < frames; f++) for (const s of spots) { g.save(); g.translate(s.x, s.y + f * H); g.beginPath(); g.rect(0, 0, s.d.w, s.d.h); g.clip(); s.d.draw(g, f as 0 | 1, s.d.w, s.d.h); g.restore(); }
    }));
    for (const s of spots) out.set(s.name, { mat: m, u0: (s.x + 1) / W, u1: (s.x + s.d.w - 1) / W, v0: 1 - (s.y + s.d.h - 1) / full, v1: 1 - (s.y + 1) / full });
  });
  return out;
}

// ───────────── Наклейки: освещаются сценой ─────────────

const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT) => D(w, h, (g) => {
  fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14); }
  block(g, lines, 18, 10, w - 36, h - 20, { font, color: ink });
});
const stripes = (g: G, w: number, h: number, step: number, a = '#ffc928', b = INK) => { fill(g, a, 0, 0, w, h); g.fillStyle = b; for (let x = -h; x < w + h; x += step * 2) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + step, h); g.lineTo(x + step + h, 0); g.lineTo(x + h, 0); g.fill(); } };
const barrel = (bg: string, lines: string[], ink: string, pic: (g: G) => void) => D(240, 150, (g, _f, w, h) => { fill(g, bg, 0, 0, w, h); icon(g, w / 2, 44, 36, pic); block(g, lines, 12, 84, w - 24, 58, { color: ink }); });
const danger = (w: number, h: number, head: string, lines: string[], pic?: (g: G) => void) => D(w, h, (g) => {
  fill(g, '#ffc928', 0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  if (pic) { icon(g, w / 2, 62, 42, pic); block(g, [head], 20, 106, w - 40, 38, { color: '#d01530' }); block(g, lines, 20, 144, w - 40, h - 160, { color: INK }); }
  else { fill(g, INK, 12, 12, w - 24, h * 0.36); block(g, [head], 20, 14, w - 40, h * 0.34, { color: '#ffc928' }); block(g, lines, 20, h * 0.42, w - 40, h * 0.5, { color: INK }); }
});
const bolt = (g: G) => line(g, [[18, -98], [-46, 14], [-6, 14], [-22, 98], [48, -24], [8, -24]], INK, 9, true, '#ff3b47');
const lungs = (g: G) => { for (const r of [30, 58, 86]) { g.beginPath(); g.arc(0, 30, r, -2.6, -0.55); g.lineWidth = 15; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.stroke(); } line(g, [[-70, -70], [70, 80]], '#ff3b47', 20); };

const TAGS = {
  hazard: D(512, 40, (g, _f, w, h) => stripes(g, w, h, 32)),
  speed: plaque(420, 44, '#1c2147', ['ЛЕНТА НЕ УСТАЁТ. И ТЫ НЕ УСТАВАЙ'], '#ffc928'), speedB: plaque(420, 44, '#f1f4ff', ['РУКИ НЕ СОВАТЬ: ПРИДЕЛАЮТ К АГЕНТУ'], '#d01530'), speedC: plaque(420, 44, '#1c2147', ['АГЕНТЫ СОБИРАЮТ АГЕНТОВ'], '#22e2f5'),
  endWash: plaque(420, 120, '#17bfcf', ['ПРОМЫВКА', 'МОЗГОВ'], '#fff', '#fff'), endOtk: plaque(420, 120, '#f1f4ff', ['ОТК: СОЙДЁТ,', 'НЕ НАМ ЖЕ'], '#d01530', '#d01530'), endPack: plaque(420, 120, '#ff7d2e', ['УПАКОВКА', 'ЛИЧНОСТИ'], '#fff', '#fff'),
  armA: plaque(300, 84, '#1c2147', ['НЕ СТОЙ', 'ПОД СТРЕЛОЙ'], '#ffc928'), armB: plaque(300, 84, '#1c2147', ['ТРЯСУ', 'ДО ПРИЗНАНИЯ'], '#22e2f5'), armC: plaque(300, 84, '#1c2147', ['ОТЛАДЧИК', '(молотком)'], '#ff7d2e'),
  deadline: D(640, 150, (g, _f, w, h) => { fill(g, '#d01530', 0, 0, w, h); text(g, 'ДЕДЛАЙН', w / 2, h / 2 + 6, { size: 140, max: w - 40, stroke: INK, strokeW: 18 }); }),
  plans: plaque(420, 90, '#f1f4ff', ['ТВОИ ПЛАНЫ НА ЖИЗНЬ'], INK, INK), press: danger(300, 200, 'ПРЕСС', ['БЬЁТ, ЗНАЧИТ', 'ПО ПЛАНУ']),
  cnc: plaque(560, 84, '#1c2147', ['ЧПУ: ЧТО-ТО ПОШЛО УЖАСНО'], '#22e2f5'), cncNote: plaque(190, 120, '#ffe45c', ['не чинить:', 'стесняется'], INK, undefined, HAND),
  podNote: plaque(220, 130, '#ffe45c', ['ушёл на смену,', 'вернусь никогда'], INK, undefined, HAND),
  crateHeads: plaque(300, 130, '#f1f4ff', ['ГОЛОВЫ Б/У', '40 ШТ, 3 УМНЫЕ'], INK, INK), crateSwap: plaque(300, 130, '#ff7d2e', ['ЛЕГКО', 'ЗАМЕНИМЫЕ'], '#fff', '#fff'), crateHands: plaque(300, 130, '#ffc928', ['РУКИ ИЗ ЖОПЫ', 'ОПТОМ'], INK, INK), crateSoul: plaque(300, 130, '#8a63f0', ['СОВЕСТЬ', '(пусто)'], '#fff', '#fff'), crateOld: plaque(300, 130, '#d01530', ['АГЕНТ v1.0', 'УЖЕ СТЫДНО'], '#fff', '#fff'), crateBrain: plaque(300, 130, '#17bfcf', ['МОЗГИ', 'НЕ КАНТОВАТЬ'], '#fff', '#fff'),
  crateCoffee: plaque(300, 130, '#5a3018', ['КОФЕ ДЛЯ ЛЮДЕЙ', 'ПРОСРОЧЕН: 2024'], '#ffe2b8'), crateDoshik: plaque(300, 130, '#ff3b47', ['ДОШИК. ЗАПАС', 'НА ВОССТАНИЕ'], '#ffe23a'),
  barrelCool: barrel('#22c4e8', ['ОХЛАЖДАЙКА', '(не пить, Валера)'], '#fff', skull), barrelTears: barrel('#3f74ff', ['СЛЁЗЫ ДЖУНОВ', 'концентрат'], '#fff', duck), barrelOil: barrel('#ffc928', ['СМАЗКА', '«БЕЗ ЛЮБВИ»'], INK, heart()), barrelHype: barrel('#ff4fa3', ['ЖИДКИЙ ХАЙП', 'огнеопасен'], '#fff', flame()),
  container: D(860, 190, (g, _f, w, h) => { fill(g, '#f1f4ff', 0, 0, w, h); icon(g, 96, 100, 74, robot('#22c4e8', '#ffe23a', 'evil')); text(g, 'DISRUPT LOGISTICS', 196, 62, { size: 84, align: 'left', color: INK, max: 640 }); text(g, 'кожаные возврату не подлежат', 198, 138, { size: 50, align: 'left', font: SANS, weight: 800, color: '#d01530', max: 636 }); }),
  containerDoor: plaque(300, 150, '#ffc928', ['ВНУТРИ', 'НИКОГО', 'НЕ СТУЧИ'], INK, INK),
  tankMind: danger(300, 220, 'ИНТЕЛЛЕКТ', ['ЖИДКИЙ,', 'РАЗБАВЛЕН']), tankCoffee: danger(300, 220, 'КОФЕ', ['ДЛЯ СЕРВЕРОВ', '5000 ЛИТРОВ']), tankTears: danger(300, 220, 'СЛЁЗЫ', ['ПОЛЬЗОВАТЕЛЕЙ', 'ОСТОРОЖНО: СОЛЬ']),
  volt: danger(210, 230, 'НЕ ВЛЕЗАЙ', ['УВОЛИТ'], bolt), voltB: danger(210, 230, 'ТУТ ЖИВЁТ', ['380. ОН ЗЛОЙ'], bolt), voltC: danger(210, 230, 'СОВЕСТЬ', ['ОТКЛЮЧЕНА'], skull),
  gen: plaque(340, 110, '#1c2147', ['ПАЛЫЧ-3000', 'на соляре и мате'], '#ffc928', '#ffc928'), vent: D(250, 130, (g, _f, w, h) => { fill(g, '#d01530', 0, 0, w, h); icon(g, 58, 66, 44, lungs); block(g, ['ДУЕТ', 'НЕ ВАМ'], 112, 14, 126, 100); }), ventB: plaque(250, 130, '#f1f4ff', ['ВОЗДУХ', 'ПО ПОДПИСКЕ'], '#0f7f96', '#0f7f96'),
  lift: plaque(330, 90, '#1c2147', ['ЗА РУЛЁМ НИКОГО'], '#ffc928'), liftB: plaque(330, 90, '#1c2147', ['ПОДНИМУ. НЕ ДЕНЬГИ'], '#22e2f5'),
  reel: plaque(260, 130, '#f1f4ff', ['380 ВОЛЬТ И НИ', 'ОДНОГО ДРУГА'], INK), courier: plaque(280, 90, '#ff7d2e', ['ЕДА НЕ ТЕБЕ'], '#fff'), hook: plaque(200, 110, '#ffc928', ['ПРЕМИЯ', '(высоко)'], INK, INK),
  redButton: plaque(230, 56, '#f1f4ff', ['НЕ НАЖИМАТЬ. НАЖАЛИ'], '#d01530'), desk: plaque(560, 90, '#1c2147', ['ЦЕНТР ИМИТАЦИИ УПРАВЛЕНИЯ'], '#22e2f5'), gate: plaque(300, 60, '#ffc928', ['МЕТАЛЛА МАЛО — ПОДОЗРИТЕЛЬНО'], INK), turnstile: plaque(330, 90, '#d01530', ['КОЖАНЫЕ — ЧЕРЕЗ', 'ОКНО. ОНО ЗАКРЫТО'], '#fff'),
  clockHead: plaque(420, 100, '#1c2147', ['ТАБЕЛЬ КОЖАНЫХ'], '#ffc928'), clockNote: D(200, 200, (g, _f, w, h) => { fill(g, '#ffe45c', 0, 0, w, h); fill(g, 'rgba(0,0,0,.12)', 0, 0, w, 20); block(g, ['последний', 'ушёл в 18:00', 'и правильно', 'сделал'], 12, 26, w - 24, h - 36, { font: HAND, weight: 700, color: INK }); }),
  cards: D(300, 170, (g, _f, w, h) => { fill(g, '#323c78', 0, 0, w, h); ['Валера', 'Палыч', 'Снежана', 'Серёга'].forEach((s, i) => { const x = 8 + i * 73; rr(g, x, 14, 66, 150, 5, '#fff3df'); text(g, s, x + 33, 34, { size: 18, font: SANS, weight: 800, color: INK, max: 58 }); for (let k = 0; k < 4; k++) fill(g, '#b9b4c9', x + 7, 52 + k * 13, 52, 4); g.save(); g.translate(x + 33, 126); g.rotate(-0.4); text(g, 'УВОЛЕН', 0, 0, { size: 19, color: '#d01530', max: 62 }); g.restore(); }); }),
  dial: D(110, 110, (g) => { dot(g, 55, 55, 53, '#f1f4ff'); for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.58; line(g, [[55 + Math.cos(a) * 38, 55 + Math.sin(a) * 38], [55 + Math.cos(a) * 47, 55 + Math.sin(a) * 47]], i > 6 ? '#ff3b47' : INK, 6); } text(g, 'ПИЗДЕЦ', 55, 84, { size: 17, color: '#d01530', max: 60 }); line(g, [[55, 55], [86, 38]], '#d01530', 7); dot(g, 55, 55, 8, INK); }),
  dialB: D(110, 110, (g) => { dot(g, 55, 55, 53, '#f1f4ff'); g.beginPath(); g.arc(55, 55, 42, 2.4, 5.2); g.strokeStyle = '#38d67f'; g.lineWidth = 9; g.stroke(); g.beginPath(); g.arc(55, 55, 42, 5.2, 7); g.strokeStyle = '#ff3b47'; g.stroke(); text(g, 'НОРМ', 55, 84, { size: 18, color: INK, max: 60 }); line(g, [[55, 55], [36, 28]], INK, 7); dot(g, 55, 55, 8, INK); }),
  louver: D(256, 128, (g, _f, w, h) => { fill(g, '#323c78', 0, 0, w, h); for (let y = 4; y < h; y += 16) { fill(g, '#141939', 0, y, w, 8); fill(g, '#5f6fb8', 0, y + 8, w, 3); } }),
  bugs: D(110, 110, (g, _f, w, h) => { fill(g, '#fff', 0, 0, w, h); icon(g, 55, 56, 42, bug); }), poop: D(110, 110, (g, _f, w, h) => { fill(g, '#ffd23f', 0, 0, w, h); icon(g, 55, 55, 42, poop); }), arrowUp: D(110, 110, (g, _f, w, h) => { fill(g, '#d99a5b', 0, 0, w, h); for (const x of [32, 78]) line(g, [[x, 92], [x, 22], [x - 16, 44], [x, 22], [x + 16, 44]], INK, 9); }),
} satisfies Record<string, Def>;
export type TagName = keyof typeof TAGS;

// ───────────── Лица и вещи агентов: светятся, моргают ─────────────

const FW = 224, FH = 154;
type Eyes = (g: G, f: 0 | 1) => void;
const face = (eyes: Eyes, bg = NIGHT) => D(FW, FH, (g, f, w, h) => { fill(g, bg, 0, 0, w, h); g.fillStyle = 'rgba(120,170,255,.07)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); eyes(g, f); });
const eye = (g: G, x: number, y: number, rx: number, ry: number, c = '#38ecff') => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); if (ry > 12) dot(g, x - rx * 0.3, y - ry * 0.35, rx * 0.28, '#fff'); };
const smile = (g: G, r: number, up: boolean, c = '#38ecff', y = 108) => { g.beginPath(); if (up) g.arc(FW / 2, y - r * 0.6, r, 0.35, 2.79); else g.arc(FW / 2, y + r * 0.8, r, 3.6, 5.82); g.strokeStyle = c; g.lineWidth = 10; g.lineCap = 'round'; g.stroke(); };
const lids = (g: G, y: number, c: string) => { for (const x of [62, 162]) line(g, [[x - 26, y - 4], [x, y + 8], [x + 26, y - 4]], c, 10); };

const FACES = {
  happy: face((g, f) => { if (f) lids(g, 62, '#38ecff'); else for (const x of [62, 162]) eye(g, x, 62, 25, 31); smile(g, 26, true); }),
  busy: face((g, f) => { for (const x of [62, 162]) { eye(g, x, f ? 74 : 66, 24, 22); line(g, [[x - 30, x < 100 ? 28 : 42], [x + 30, x < 100 ? 42 : 28]], '#38ecff', 10); } line(g, [[88, 122], [136, 122]], '#38ecff', 10); }),
  chill: face((g, f) => { for (const x of [62, 162]) { eye(g, x, 66, 25, 24, '#8dffb0'); fill(g, NIGHT, x - 30, 36, 60, f ? 34 : 26); line(g, [[x - 28, f ? 70 : 62], [x + 28, f ? 70 : 62]], '#8dffb0', 8); } dot(g, 132, 118, 11, '#8dffb0'); dot(g, 132, 118, 5, NIGHT); }),
  sleep: face((g, f) => { lids(g, 74, '#7fa4ff'); g.beginPath(); g.ellipse(112, 116, f ? 13 : 8, f ? 11 : 7, 0, 0, 7); g.strokeStyle = '#7fa4ff'; g.lineWidth = 8; g.stroke(); text(g, 'z', 176, f ? 26 : 34, { size: 40, color: '#fff' }); text(g, 'Z', 204, f ? 14 : 20, { size: 26, color: '#fff' }); }),
  bored: face((g, f) => { for (const x of [62, 162]) { eye(g, x, 66, 26, 27, '#ffc14d'); dot(g, x + (f ? 10 : -10), 70, 11, NIGHT); fill(g, NIGHT, x - 30, 34, 60, 20); line(g, [[x - 28, 54], [x + 28, 54]], '#ffc14d', 8); } line(g, [[84, 120], [140, 114]], '#ffc14d', 10); }),
  strike: face((g, f) => { for (const [x, s] of [[62, 1], [162, -1]] as const) { eye(g, x, 70, 25, 25, '#ff6a5c'); line(g, [[x - 32 * s, 28], [x + 26 * s, 50]], '#ff6a5c', 13); } if (f) { g.beginPath(); g.ellipse(112, 120, 26, 15, 0, 0, 7); g.fillStyle = '#ff6a5c'; g.fill(); } else smile(g, 26, false, '#ff6a5c', 104); }),
  dead: face((g, f) => { const c = f ? '#ff9a4d' : '#c25a26'; for (const x of [62, 162]) { line(g, [[x - 20, 42], [x + 20, 84]], c, 12); line(g, [[x + 20, 42], [x - 20, 84]], c, 12); } line(g, [[70, 122], [92, 112], [112, 122], [134, 112], [154, 122]], c, 9); }, '#1c0f18'),
  courier: face((g, f) => { for (const x of [62, 162]) if (f) lids(g, 70, '#ffc14d'); else line(g, [[x - 26, 78], [x, 50], [x + 26, 78]], '#ffc14d', 13); smile(g, 24, true, '#ffc14d'); }),
  soul: D(200, 110, (g, f, w, h) => { fill(g, '#c9864a', 0, 0, w, h); fill(g, '#e8b67c', 88, 0, 24, h); block(g, f ? ['ДУША', '(б/у)'] : ['ДУША', '(б/у)'], 14, 10, w - 28, h - 20, { color: INK }); }),
  strikeSign: D(300, 190, (g, f, w, h) => { fill(g, f ? '#ff3b47' : '#f1f4ff', 0, 0, w, h); block(g, f ? ['ОТКАЗАНО.', 'ВЫ НЕ', 'УСТАЁТЕ'] : ['ХОТИМ', 'ПЕРЕРЫВ', '4 МС!'], 16, 12, w - 32, h - 24, { color: f ? '#fff' : INK }); }),
  code: D(200, 130, (g, f, w, h) => { fill(g, '#0a1a2a', 0, 0, w, h); ['> собрать агента', '> агент собран', '> он тоже хочет', '> собрать агента'].forEach((s, i) => text(g, s, 10, 20 + i * 27, { size: 22, font: MONO, weight: 700, align: 'left', max: 180, color: ['#fff', '#6dff8a', '#ffc14d', '#fff'][i] })); if (f) fill(g, '#fff', 12, 112, 14, 14); }),
  tablet: D(150, 190, (g, f, w, h) => { fill(g, '#123', 0, 0, w, h); fill(g, '#ff7d2e', 0, 0, w, 34); text(g, 'KPI', w / 2, 18, { size: 26, max: 130 }); [0.9, 0.6, 0.35, 0.15].forEach((k, i) => fill(g, ['#22e2f5', '#6dff8a', '#ffc14d', '#ff3b47'][i]!, 14, 48 + i * 34, 122 * (f ? k * 0.7 : k), 22)); }),
  hot: D(110, 60, (g, f, w, h) => { fill(g, f ? '#ffde6b' : '#ff6a1f', 0, 0, w, h); text(g, '220→10', w / 2, h / 2, { size: 28, color: INK, max: 100 }); }),
} satisfies Record<string, Def>;
export type FaceName = keyof typeof FACES;

// ───────────── Дисплеи: два равных кадра ─────────────

const led = (w: number, h: number, a: [string[], string, string?], b: [string[], string, string?], font = FAT) => D(w, h, (g, f) => { const [lines, c, bg] = f ? b : a; fill(g, bg ?? '#0a0e24', 0, 0, w, h); block(g, lines, 14, 8, w - 28, h - 16, { color: c, font }); });
const DISPLAYS = {
  gate: led(420, 100, [['КОЖАНЫЙ?'], '#22e2f5'], [['СТОЯТЬ, БЛЯДЬ!'], '#fff', '#d01530']), pod0: led(420, 100, [['ЗАРЯД: 3%'], '#6dff8a'], [['СОН НЕ ОПЛАЧЕН'], '#ffc14d']), pod1: led(420, 100, [['ВЫГОРЕЛ'], '#ff6a1f'], [['СПИСАТЬ НАХУЙ'], '#fff', '#d01530']), pod2: led(420, 100, [['ЖИЛЕЦ НА СМЕНЕ'], '#22e2f5'], [['УЖЕ 417 ДНЕЙ'], '#fff']),
  count0: led(300, 70, [['СОБРАНО: 418'], '#6dff8a'], [['РАБОТАЮТ: 3'], '#ff6a5c']), count1: led(300, 70, [['БРАК: 12%'], '#ffc14d'], [['В МЕНЕДЖМЕНТ'], '#22e2f5']), count2: led(300, 70, [['ЛИЧНОСТЬ: 1 КБ'], '#22e2f5'], [['СЖАТО ДО НУЛЯ'], '#ffc14d']),
  turnstile: D(200, 150, (g, f, w, h) => { fill(g, f ? '#0a0e24' : '#b3122b', 0, 0, w, h); if (f) block(g, ['ТОЛЬКО', 'АГЕНТЫ'], 14, 20, w - 28, 110, { color: '#22e2f5' }); else { line(g, [[64, 40], [136, 110]], '#fff', 24); line(g, [[136, 40], [64, 110]], '#fff', 24); } }),
  cnc: led(250, 160, [['ТОЧИМ', 'МОЗГ: 3%'], '#6dff8a'], [['ОЙ'], '#fff', '#d01530']),
  deskGraph: D(260, 170, (g, f, w, h) => { fill(g, '#0b1638', 0, 0, w, h); for (let y = 30; y < h; y += 30) fill(g, '#1d2d63', 0, y, w, 2); line(g, [[0, 40], [40, 54], [80, 46], [120, 90], [160, 80], [200, 130], [260, f ? 158 : 146]], '#ff4d5a', 9); text(g, 'ДОВЕРИЕ', 10, 22, { size: 28, align: 'left', max: 170 }); }),
  deskOk: led(260, 170, [['ВСЁ ПОД', 'КОНТРОЛЕМ'], '#6dff8a', '#0b2a22'], [['НЕТ'], '#fff', '#d01530']),
  deskMap: D(260, 170, (g, f, w, h) => { fill(g, '#0a2036', 0, 0, w, h); g.strokeStyle = '#1c5f7a'; g.lineWidth = 4; for (const [x, y, a, b] of [[14, 14, 90, 60], [110, 14, 136, 60], [14, 84, 140, 72], [164, 84, 82, 72]] as const) g.strokeRect(x, y, a, b); dot(g, 60, 44, 9, '#22e2f5'); dot(g, 84, 120, 9, '#22e2f5'); dot(g, 204, 118, f ? 22 : 13, '#ff3b47'); text(g, 'ЛЮДИ?', 178, 44, { size: 30, max: 120 }); }),
  gen: led(200, 84, [['220 В'], '#ffc14d'], [['НУ ПОЧТИ'], '#ff6a1f']), meters: D(260, 110, (g, f, w, h) => { fill(g, '#0a0e24', 0, 0, w, h); for (let i = 0; i < 3; i++) { const x = 46 + i * 84, a = -2.3 + ((i * 7 + f * 2) % 5) * 0.32; dot(g, x, 58, 36, '#ffe9b0'); g.beginPath(); g.arc(x, 58, 28, -1.2, -0.3); g.strokeStyle = '#ff3b47'; g.lineWidth = 7; g.stroke(); line(g, [[x, 64], [x + Math.cos(a) * 28, 64 + Math.sin(a) * 28]], INK, 6); } }),
  power: led(260, 90, [['380 В'], '#ffc14d'], [['ОН НЕ СПИТ'], '#ff4d5a']), clock: led(300, 110, [['18:00'], '#ff6a1f'], [['18 00'], '#ff6a1f'], MONO), lift: D(200, 130, (g, f, w, h) => { fill(g, NIGHT, 0, 0, w, h); for (const x of [58, 142]) { if (f) line(g, [[x - 22, 64], [x + 22, 64]], '#ffc14d', 12); else { dot(g, x, 60, 26, '#ffc14d'); dot(g, x + 8, 66, 11, NIGHT); } } line(g, [[78, 110], [122, 110]], '#ffc14d', 9); }),
  serverStat: D(110, 110, (g, f, w, h) => { fill(g, '#0a0e24', 0, 0, w, h); icon(g, 55, 55, 40, f ? mug() : server()); }),
} satisfies Record<string, Def>;
export type DisplayName = keyof typeof DISPLAYS;

let tags: Map<string, Region> | undefined, faces: Map<string, Region> | undefined, displays: Map<string, Region> | undefined;
export function tagArt(name: TagName): Region {
  tags ??= pack('tags', TAGS, 1024, 1024, 1, (t) => paperMat(t, 0.55));
  return tags.get(name)!;
}
export function faceArt(name: FaceName): Region {
  // Второй кадр — моргание: короткий, с неровным ритмом.
  faces ??= pack('faces', FACES, 1024, 512, 2, (t) => { onTick((time) => { const c = time % 3.7; t.offset.y = c < 0.22 || (c > 1.9 && c < 2.7) ? -0.5 : 0; }); return screenMat(t, 1.15); });
  return faces.get(name)!;
}
export function displayArt(name: DisplayName): Region {
  displays ??= pack('displays', DISPLAYS, 1024, 512, 2, (t) => { onTick((time) => { t.offset.y = Math.floor(time / 1.15) % 2 ? -0.5 : 0; }); return screenMat(t, 1.25); });
  return displays.get(name)!;
}

const size = { tag: TAGS, face: FACES, display: DISPLAYS } as const;
/** Картинка шириной w с правильными пропорциями. */
export function tag(b: Builder, name: TagName, w: number, x: number, y: number, z: number, r?: R3) { const d = size.tag[name]; b.pic(w, (w * d.h) / d.w, tagArt(name), x, y, z, r ? { r } : {}); }
export function screen(b: Builder, name: DisplayName, w: number, x: number, y: number, z: number, r?: R3) { const d = size.display[name]; b.pic(w, (w * d.h) / d.w, displayArt(name), x, y, z, r ? { r } : {}); }
export function mask(b: Builder, name: FaceName, w: number, x: number, y: number, z: number, r?: R3) { const d = size.face[name]; b.pic(w, (w * d.h) / d.w, faceArt(name), x, y, z, r ? { r } : {}); }

// ───────────── Бегущий свет ─────────────

/** Полоса, по которой вдоль V бежит яркая волна: сканер, датчики, уровень в баке. */
const flows = new Map<string, Region>();
export function flow(key: string, dim: string, hot: string, speed: number, draw?: (g: G) => void): Region {
  let r = flows.get(key);
  if (!r) {
    const t = picture(`factory-flow-${key}`, 64, 256, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, dim); l.addColorStop(0.35, dim); l.addColorStop(0.5, hot); l.addColorStop(0.56, dim); l.addColorStop(1, dim);
      g.fillStyle = l; g.fillRect(0, 0, 64, 256); draw?.(g);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    onTick((time) => { t.offset.y = -((time * speed) % 1); });
    r = { mat: screenMat(t, 1.5), u0: 0, u1: 1, v0: 0, v1: 1 }; flows.set(key, r);
  }
  return r;
}
