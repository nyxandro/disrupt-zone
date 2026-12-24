/** Общий атлас наклеек, ценников, корешков и табличек: один материал на все мелкие надписи. */
import { FAT, HAND, MONO, SANS, block, bug, cat, dot, duck, fill, flame, heart, icon, paperMat, picture, poop, robot, rr, screenMat, skull, text, type G } from './paint';
import type { Region } from './build';

const INK = '#1b1a2b';
type Draw = (g: G, w: number, h: number) => void;
interface Def { w: number; h: number; draw: Draw }
const D = (w: number, h: number, draw: Draw): Def => ({ w, h, draw });
const note = (c: string, lines: string[], ink = INK) => D(96, 96, (g, w, h) => { fill(g, c, 0, 0, w, h); fill(g, 'rgba(0,0,0,.12)', 0, 0, w, 10); block(g, lines, 7, 12, w - 14, h - 18, { font: HAND, weight: 700, color: ink, size: 30 }); });
const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT) => D(w, h, (g) => { fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); } block(g, lines, 13, 8, w - 26, h - 16, { font, color: ink }); });
const spine = (bg: string, s: string, ink: string) => D(250, 32, (g, w, h) => { fill(g, bg, 0, 0, w, h); fill(g, ink, 8, 0, 4, h); fill(g, ink, w - 12, 0, 4, h); text(g, s, w / 2, h / 2 + 1, { size: 25, max: w - 34, color: ink }); });
const pack = (bg: string, band: string, lines: string[], pic: (g: G) => void) => D(80, 104, (g, w, h) => { fill(g, bg, 0, 0, w, h); icon(g, w / 2, 32, 25, pic); fill(g, band, 0, 62, w, 42); block(g, lines, 4, 64, w - 8, 38, { color: '#fff' }); });

const LABELS = {
  keyboard: D(256, 84, (g, w, h) => {
    fill(g, '#2b2d3d', 0, 0, w, h); const hot: Record<string, string> = { '0,0': '#ff3b47', '3,0': '#22d3ee', '1,13': '#ff6b35' };
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { if (r === 4 && c > 3 && c < 10) continue; rr(g, 5 + c * 16.5, 4 + r * 15.6, 14, 13, 3, hot[`${r},${c}`] ?? ((r + c) % 7 ? '#e9e6f2' : '#cfcbe2')); }
    rr(g, 5 + 4 * 16.5, 4 + 4 * 15.6, 97, 13, 3, '#e9e6f2');
  }),
  laptopKeys: D(208, 130, (g, w, h) => {
    fill(g, '#b9c0cf', 0, 0, w, h); rr(g, 8, 6, w - 16, 70, 6, '#3a3d4d'); for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) rr(g, 12 + c * 14.2, 10 + r * 16, 12, 13, 2, '#1f2130');
    rr(g, 66, 84, 76, 40, 6, '#a3abbd'); rr(g, 14, 88, 40, 26, 4, '#ff4fa3'); text(g, 'ИИ', 34, 102, { size: 20 });
  }),
  noteYellow: note('#ffe45c', ['сделать', 'вчера!!!']), notePink: note('#ff9ccb', ['ты —', 'золото', '(нет)']), noteBlue: note('#9be4ff', ['пароль:', '12345']), noteGreen: note('#b5f59a', ['не ори', 'на джуна']),
  noteYogurt: note('#fff3df', ['КТО', 'СОЖРАЛ', 'ЙОГУРТ', '??? НАЙДУ'], '#d01530'), noteFlow: note('#ffe45c', ['Я В', 'ПОТОКЕ.', 'ОТЪЕБИСЬ']), noteFired: note('#ffd0a8', ['тут был', 'Серёга', '(уволен)']),
  spine0: spine('#ffd23f', 'ПРОМПТЫ ДЛЯ ЧАЙНИКОВ', INK), spine1: spine('#d01530', 'ВЫГОРАНИЕ. ТОМ 7', '#fff3df'), spine2: spine('#10a37f', 'ГОВНОКОД: КЛАССИКА', '#fff'), spine3: spine('#2a2745', 'КАК УВОЛИТЬ ВСЕХ', '#22d3ee'), spine4: spine('#ff6b35', 'PYTHON ЗА 24 ГОДА', '#fff'), spine5: spine('#7b3ff2', 'МОЙ ПЕРВЫЙ ИНФАРКТ', '#ffd23f'),
  coverDummies: D(120, 160, (g, w, h) => { fill(g, '#ffd23f', 0, 0, w, h); fill(g, INK, 0, 0, w, 62); block(g, ['ПРОМПТЫ', 'ДЛЯ', 'ЧАЙНИКОВ'], 8, 4, w - 16, 54, { color: '#ffd23f' }); icon(g, w / 2, 110, 36, robot('#fff', '#22d3ee')); }),
  coverPoop: D(120, 160, (g, w, h) => { fill(g, '#7b3ff2', 0, 0, w, h); icon(g, w / 2, 58, 42, poop); block(g, ['ЧИСТЫЙ', 'КОД'], 10, 104, w - 20, 50, { color: '#fff' }); }),
  boxLegacy: plaque(192, 80, '#fff3df', ['ЛЕГАСИ', 'НЕ ВСКРЫВАТЬ'], '#d01530', '#d01530'), boxGpu: plaque(192, 80, '#1b1a2b', ['ВИДЕОКАРТЫ', '(спизжены)'], '#7cff5b'), boxFired: plaque(192, 80, '#fff3df', ['ВЕЩИ', 'УВОЛЕННЫХ'], INK, INK),
  boxDuck: D(96, 96, (g, w, h) => { fill(g, '#22d3ee', 0, 0, w, h); icon(g, 48, 48, 40, duck); }),
  tears: D(150, 110, (g, w, h) => { fill(g, '#ffffff', 0, 0, w, h); fill(g, '#3d7bff', 0, 0, w, 10); fill(g, '#3d7bff', 0, h - 10, w, 10); block(g, ['СЛЁЗЫ', 'ДЖУНОВ'], 8, 14, w - 16, 58, { color: '#1f49b8' }); text(g, '100% натуральные', w / 2, 86, { size: 16, font: SANS, weight: 800, color: '#ff3b47', max: w - 14 }); }),
  rackProd: plaque(200, 56, '#ffd23f', ['НЕ ТРОГАТЬ, СУКА'], INK, INK), rackTest: plaque(200, 56, '#fff3df', ['ТЕСТ (он же прод)'], '#d01530'), rackPalych: plaque(200, 56, '#3f6b46', ['ИМУЩЕСТВО ПАЛЫЧА'], '#fff'),
  aim: D(128, 96, (g, w, h) => { fill(g, '#ffffff', 0, 0, w, h); for (const [r, c] of [[30, '#ff3b47'], [20, '#fff'], [10, '#ff3b47']] as const) dot(g, 64, 34, r, c); block(g, ['ЦЕЛЬСЯ, СНАЙПЕР'], 6, 68, w - 12, 26, { color: INK }); }),
  wc: plaque(176, 72, '#3d7bff', ['ПЕРЕГОВОРКА', 'ДЛЯ СЕРЬЁЗНЫХ'], '#fff'), mirrorNote: plaque(256, 60, '#ff4fa3', ['ДЕДЛАЙН ПРОСРАН, НО ТЫ КРАСИВЫЙ'], '#fff'), sinkNote: plaque(160, 60, '#ffe45c', ['МОЙ РУКИ', 'ПОСЛЕ ЛЕГАСИ'], INK),
  extinguisher: plaque(110, 96, '#ffffff', ['ТУШИТЬ', 'ДЕДЛАЙНЫ'], '#d01530', '#d01530'), extHose: D(64, 64, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); icon(g, 32, 32, 26, flame()); }),
  trash: plaque(150, 64, '#ffffff', ['ИДЕИ', 'МЕНЕДЖЕРА'], INK), trashB: plaque(150, 64, '#ffd23f', ['БЭКАПЫ'], INK, INK), trashC: plaque(150, 64, '#d01530', ['РЕЗЮМЕ'], '#fff'),
  boss: plaque(230, 52, '#ffd23f', ['ВИЖИОНЕР, БЛЯДЬ'], INK, INK), statue: plaque(256, 80, '#2a2745', ['ВЕЛИКИЙ ПРОМПТ', 'он всё сгенерил'], '#ffd23f', '#ffd23f'),
  menu: plaque(150, 84, '#fff3df', ['эспрессо', 'двойной', 'похуй какой'], INK, undefined, HAND), counterNote: plaque(192, 64, '#fff3df', ['ПОМОЙ ЗА СОБОЙ,', 'МАМЫ ТУТ НЕТ'], '#d01530'),
  serverCard: D(64, 64, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); icon(g, 32, 32, 26, skull); }), stickerCat: D(64, 64, (g, w, h) => { fill(g, '#22d3ee', 0, 0, w, h); icon(g, 32, 34, 26, cat()); }), stickerBug: D(64, 64, (g, w, h) => { fill(g, '#ffd23f', 0, 0, w, h); icon(g, 32, 32, 25, bug); }), stickerHeart: D(64, 64, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); icon(g, 32, 34, 24, heart()); }), stickerPoop: D(64, 64, (g, w, h) => { fill(g, '#ff9ccb', 0, 0, w, h); icon(g, 32, 32, 25, poop); }), stickerRobot: D(64, 64, (g, w, h) => { fill(g, '#7b3ff2', 0, 0, w, h); icon(g, 32, 34, 25, robot()); }),
  snackDoshik: pack('#ff6b35', '#d01530', ['ДОШИК', 'синьора'], flame('#ffd23f', '#fff')), snackChips: pack('#7b3ff2', '#2a2745', ['ЧИПСЫ', '«Воздух»'], skull), snackCola: pack('#22d3ee', '#1f49b8', ['КОД-А', 'НОЛЬ УМА'], robot()), snackCandy: pack('#ff9ccb', '#c21d6b', ['ДЖУН', 'в шоколаде'], poop), snackCat: pack('#b5f59a', '#10a37f', ['КОРМ', 'лидский'], cat()), snackBug: pack('#ffd23f', '#1b1a2b', ['БАГЕТ', 'с багами'], bug),
  paper: D(120, 88, (g, w, h) => { fill(g, '#f7f4ec', 0, 0, w, h); text(g, 'ТЗ (v48)', w / 2, 16, { size: 21, color: INK, max: 108 }); for (let y = 32; y < 80; y += 10) fill(g, '#9aa0b5', 12, y, 60 + ((y * 7) % 36), 4); g.strokeStyle = '#ff3b47'; g.lineWidth = 5; g.beginPath(); g.ellipse(84, 62, 24, 14, -0.3, 0, 7); g.stroke(); }),
  resume: D(120, 88, (g, w, h) => { fill(g, '#fff3df', 0, 0, w, h); rr(g, 0, 0, w, 24, 0, '#7b3ff2'); text(g, 'ЗАЯВЛЕНИЕ', w / 2, 13, { size: 18, max: 108 }); block(g, ['на увольнение', '(твоё)'], 10, 28, 100, 52, { font: HAND, color: INK }); }),
  ports: D(128, 32, (g, w, h) => { fill(g, '#22242f', 0, 0, w, h); for (let i = 0; i < 10; i++) { rr(g, 6 + i * 12, 6, 10, 8, 2, '#07080d', '#6b7088', 1.5); rr(g, 6 + i * 12, 18, 10, 8, 2, '#07080d', '#6b7088', 1.5); } }),
  dartboard: D(96, 96, (g, w, h) => { fill(g, '#3a3d4d', 0, 0, w, h); for (const [r, c] of [[44, '#fff3df'], [34, '#ff3b47'], [22, '#fff3df'], [11, '#ff3b47']] as const) dot(g, 48, 48, r, c); }),
} satisfies Record<string, Def>;

const DISPLAYS = {
  coffee: plaque(200, 72, '#0c1a16', ['НАЛИВАЮ БОЛЬ'], '#7cff5b', undefined, MONO), printer: plaque(200, 72, '#0b2a4a', ['ЗАМЯЛО.', 'ИДИ НАХУЙ'], '#9be4ff', undefined, MONO), microwave: plaque(128, 56, '#0b0f14', ['04:04'], '#22d3ee', undefined, MONO),
  vending: plaque(128, 72, '#101322', ['НЕТ', 'СДАЧИ'], '#ffd23f', undefined, MONO),
  vendTop: D(500, 92, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#ff3b47'); l.addColorStop(0.5, '#ff6b35'); l.addColorStop(1, '#ffb020'); g.fillStyle = l; g.fillRect(0, 0, w, h); text(g, 'ЖРАТЬ!', w * 0.36, h / 2 + 3, { size: 78, stroke: INK, strokeW: 12, max: 300 }); icon(g, 430, 46, 40, poop); }),
} satisfies Record<string, Def>;

export type LabelName = keyof typeof LABELS;
export type DisplayName = keyof typeof DISPLAYS;

/** Укладка полками: высокие вперёд, между картинками 3 px, чтобы соседи не просвечивали в мелких уровнях. */
function atlas(key: string, defs: Record<string, Def>, size: number, material: (page: number, draw: (g: G) => void) => Region['mat']): Map<string, Region> {
  const spots: { name: string; d: Def; page: number; x: number; y: number }[] = [];
  let page = 0, x = 0, y = 0, row = 0;
  for (const [name, d] of Object.entries(defs).sort((a, b) => b[1].h - a[1].h)) {
    if (d.w > size || d.h > size) throw new Error(`PROP_LABEL_TOO_BIG: наклейка ${name} не помещается в атлас ${key}`);
    if (x + d.w > size) { x = 0; y += row + 3; row = 0; }
    if (y + d.h > size) { page++; x = y = row = 0; }
    spots.push({ name, d, page, x, y }); x += d.w + 3; row = Math.max(row, d.h);
  }
  const out = new Map<string, Region>();
  for (let p = 0; p <= page; p++) {
    const mine = spots.filter((s) => s.page === p);
    const m = material(p, (g) => { for (const s of mine) { g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(-1, -1, s.d.w + 2, s.d.h + 2); g.clip(); s.d.draw(g, s.d.w, s.d.h); g.restore(); } });
    for (const s of mine) out.set(s.name, { mat: m, u0: (s.x + 1) / size, u1: (s.x + s.d.w - 1) / size, v0: 1 - (s.y + s.d.h - 1) / size, v1: 1 - (s.y + 1) / size });
  }
  return out;
}

let labels: Map<string, Region> | undefined, displays: Map<string, Region> | undefined;
export function label(name: LabelName): Region {
  labels ??= atlas('labels', LABELS, 512, (p, draw) => paperMat(picture(`labels${p}`, 512, 512, (g) => draw(g)), 0.55));
  return labels.get(name)!;
}
/** Маленькие светящиеся дисплеи техники. */
export function display(name: DisplayName): Region {
  displays ??= atlas('displays', DISPLAYS, 512, (p, draw) => screenMat(picture(`displays${p}`, 512, 512, (g) => draw(g)), 1.1));
  return displays.get(name)!;
}
/** Отношение ширины к высоте — чтобы наклейки не растягивало. */
export const labelAspect = (n: LabelName) => LABELS[n].w / LABELS[n].h;
export const SNACKS = ['snackDoshik', 'snackChips', 'snackCola', 'snackCandy', 'snackCat', 'snackBug'] as const satisfies readonly LabelName[];
export const STICKERS = ['stickerCat', 'stickerBug', 'stickerHeart', 'stickerPoop', 'stickerRobot', 'serverCard'] as const satisfies readonly LabelName[];
