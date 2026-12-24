/** Объявления на стенах базара: розыск, пропажи, ищем пятого. Рисуются в координатах 360×500. */
import { pick, seeded, type Region } from './build';
import { HAND, SANS, block, bug, cat, dot, duck, fill, icon, line, paperMat, picture, rays, robot, rr, skull, text, whole, type G } from './dustPaint';

const W = 360, H = 500, INK = '#2a1a10', BLOOD = '#b3241c', BROWN = '#5a3416';
type Draw = (g: G) => void;

/** Старая бумага: пятна, заломы, обгоревшие края. */
function parchment(g: G, seed: number): void {
  const rnd = seeded(seed + 17); fill(g, '#efd9a8', 0, 0, W, H);
  for (let i = 0; i < 26; i++) { g.globalAlpha = 0.1 + rnd() * 0.12; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 14 + rnd() * 46, 8 + rnd() * 26, rnd() * 3, 0, 7); g.fillStyle = i % 2 ? '#c69a55' : '#fff3d6'; g.fill(); }
  g.globalAlpha = 0.5; for (let i = 0; i < 60; i++) { const e = i % 4, k = rnd(); g.beginPath(); g.ellipse(e === 0 ? k * W : e === 1 ? k * W : e === 2 ? 0 : W, e === 0 ? 0 : e === 1 ? H : k * H, 10 + rnd() * 16, 5 + rnd() * 8, 0, 0, 7); g.fillStyle = '#a8763a'; g.fill(); }
  g.globalAlpha = 0.25; line(g, [[0, H * 0.52], [W, H * 0.5]], '#8a5a28', 3); line(g, [[W * 0.5, 0], [W * 0.51, H]], '#8a5a28', 3); g.globalAlpha = 1;
}
/** Портрет в рамке. */
const portrait = (g: G, y: number, h: number, bg: string, draw: Draw) => { rr(g, 58, y, W - 116, h, 4, bg, BROWN, 8); g.save(); g.beginPath(); g.rect(62, y + 4, W - 124, h - 8); g.clip(); draw(g); g.restore(); };
const wanted = (g: G, seed: number, head: string, y0 = 48) => { parchment(g, seed); text(g, head, W / 2, y0, { size: 60, max: 322, color: BROWN }); line(g, [[24, y0 + 36], [W - 24, y0 + 36]], BROWN, 5); };
const reward = (g: G, s: string, y = 462) => text(g, s, W / 2, y, { size: 46, max: 320, color: BLOOD });
/** Рельса: длинный ствол, светящиеся витки, сошки. */
const railgun: Draw = (g) => { g.save(); g.rotate(-0.2); rr(g, -100, -14, 190, 26, 8, '#6b7288', '#1b1a2b', 7); rr(g, -104, -20, 60, 56, 10, '#3a3d4d', '#1b1a2b', 7); for (let i = 0; i < 5; i++) rr(g, -26 + i * 24, -22, 12, 42, 4, '#22d3ee', '#1b1a2b', 5); line(g, [[46, 12], [28, 58]], '#1b1a2b', 8); line(g, [[46, 12], [70, 58]], '#1b1a2b', 8); rr(g, -60, -48, 64, 22, 8, '#1b1a2b'); g.restore(); };
const hood = (g: G, x: number, y: number) => { g.beginPath(); g.ellipse(x, y + 92, 88, 60, 0, Math.PI, 0); g.fillStyle = '#4a3a5c'; g.fill(); dot(g, x, y, 60, '#4a3a5c', '#1b1a2b', 7); dot(g, x, y + 8, 42, '#1b1a2b'); for (const s of [-1, 1]) dot(g, x + s * 17, y + 4, 8, '#ffd23f'); };

const SHEETS: Draw[] = [
  // 0 — рельса на пистолетном
  (g) => { wanted(g, 1, 'РОЗЫСК'); portrait(g, 98, 176, '#d9b777', (k) => { hood(k, 130, 170); icon(k, 238, 200, 62, railgun); }); block(g, ['ТОТ, КТО ВЗЯЛ', 'РЕЛЬСУ', 'НА ПИСТОЛЕТНОМ'], 20, 284, W - 40, 138, { color: INK }); reward(g, 'НАГРАДА: ЭКО'); },
  // 1 — кемпер
  (g) => { wanted(g, 2, 'РОЗЫСК'); portrait(g, 98, 176, '#8fae6a', (k) => { for (const [x, y, r] of [[96, 236, 60], [180, 214, 76], [268, 240, 62], [140, 262, 50], [226, 266, 56]] as const) dot(k, x, y, r, '#4f7a3c', '#2c4a22', 6); for (const s of [-1, 1]) { dot(k, 180 + s * 24, 206, 18, '#fff', '#1b1a2b', 5); dot(k, 180 + s * 24 + 5, 210, 8, '#1b1a2b'); } }); block(g, ['КЕМПЕР С МИДА', 'приметы:', 'не двигается', 'с 2003 года'], 20, 284, W - 40, 144, { color: INK }); reward(g, '3 ДОШИКА'); },
  // 2 — ищем пятого
  (g) => { rays(g, 180, 190, 16, '#1f5f8a', '#2a79ac', W, H); text(g, 'ИЩЕМ', W / 2, 52, { size: 70, max: 320, color: '#fff3df', stroke: '#1b1a2b', strokeW: 12 }); text(g, 'ПЯТОГО', W / 2, 116, { size: 74, max: 330, color: '#ffd23f', stroke: '#1b1a2b', strokeW: 12 }); for (let i = 0; i < 4; i++) icon(g, 58 + i * 82, 206, 34, robot(['#ff8a5c', '#7cff5b', '#ff4fa3', '#9be4ff'][i], '#fff')); fill(g, '#fff3df', 0, 262, W, H); block(g, ['нужны: микрофон,', 'совесть, 3 часа', 'до пяти утра'], 20, 272, W - 40, 126, { color: INK }); text(g, 'ВАЛЕРЕ НЕ ЗВОНИТЬ', W / 2, 446, { size: 40, max: 326, color: BLOOD }); },
  // 3 — техдолг
  (g) => { wanted(g, 4, 'РОЗЫСК'); portrait(g, 98, 170, '#e2a86a', (k) => { icon(k, 180, 208, 62, bug); rr(k, 132, 140, 96, 15, 5, '#1b1a2b'); rr(k, 150, 106, 60, 40, 6, '#1b1a2b'); fill(k, '#c4321f', 150, 130, 60, 8); }); block(g, ['ТЕХДОЛГ', 'вырос, вооружён,', 'живёт в проде'], 20, 276, W - 40, 140, { color: INK }); reward(g, 'ЖИВЫМ НЕ БРАТЬ'); },
  // 4 — куплю токены, с отрывными хвостиками
  (g) => { fill(g, '#fffdf2', 0, 0, W, H); text(g, 'КУПЛЮ', W / 2, 60, { size: 84, max: 320, color: INK }); text(g, 'ТОКЕНЫ', W / 2, 142, { size: 88, max: 330, color: BLOOD }); block(g, ['дорого. срочно.', 'ОЧЕНЬ срочно.', 'контекст кончается,', 'помоги'], 24, 192, W - 48, 176, { color: INK, font: HAND, weight: 800 }); for (let i = 0; i < 6; i++) { if (i === 1 || i === 4) { fill(g, '#c9a467', i * 60, 384, 60, 116); continue; } line(g, [[i * 60, 384], [i * 60, 500]], '#8a7a60', 3); g.save(); g.translate(i * 60 + 31, 444); g.rotate(-Math.PI / 2); text(g, '8-800-GPU', 0, 0, { size: 22, max: 106, color: INK, font: SANS, weight: 900 }); g.restore(); } line(g, [[0, 384], [W, 384]], '#8a7a60', 3); },
  // 5 — пропал напарник
  (g) => { wanted(g, 6, 'ПРОПАЛ'); portrait(g, 98, 170, '#a9c9d8', (k) => icon(k, 180, 184, 78, duck)); block(g, ['НАПАРНИК', 'сказал «прикрой»', 'и ушёл за дефузами'], 20, 276, W - 40, 136, { color: INK }); reward(g, 'ВЕРНИСЬ, 1 НА 5'); },
  // 6 — читер
  (g) => { fill(g, '#d8402f', 0, 0, W, H); rr(g, 16, 16, W - 32, H - 32, 12, '#fff3df'); text(g, 'ВНИМАНИЕ', W / 2, 62, { size: 54, max: 300, color: BLOOD }); text(g, 'ЧИТЕР', W / 2, 128, { size: 84, max: 300, color: INK }); icon(g, W / 2, 232, 68, robot('#3a3d4d', '#ff3b2f', 'evil')); block(g, ['ЧИТАЕТ', 'ДОКУМЕНТАЦИЮ'], 34, 316, W - 68, 92, { color: INK }); text(g, 'стрелять без предупреждения', W / 2, 446, { size: 26, max: 300, color: BLOOD, font: SANS, weight: 900 }); },
  // 7 — турнир
  (g) => { rays(g, 180, 210, 14, '#6b2f8f', '#8a45b0', W, H); text(g, 'ТУРНИР 5×5', W / 2, 56, { size: 62, max: 330, color: '#ffd23f', stroke: '#1b1a2b', strokeW: 12 }); g.beginPath(); g.moveTo(120, 110); g.lineTo(240, 110); g.bezierCurveTo(240, 210, 206, 226, 196, 232); g.lineTo(196, 262); g.lineTo(226, 280); g.lineTo(134, 280); g.lineTo(164, 262); g.lineTo(164, 232); g.bezierCurveTo(154, 226, 120, 210, 120, 110); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#1b1a2b'; g.lineWidth = 9; g.stroke(); text(g, '16:14', 180, 158, { size: 36, max: 100, color: '#1b1a2b' }); fill(g, '#1b1a2b', 0, 306, W, H); block(g, ['1 место: обед', '2 место: обед', 'без компота'], 24, 316, W - 48, 120, { color: '#fff3df' }); text(g, 'проигравший дежурит', W / 2, 466, { size: 28, max: 320, color: '#ff8a5c', font: SANS, weight: 900 }); },
  // 8 — потерялась бомба
  (g) => { wanted(g, 9, 'НАЙДЕНА'); portrait(g, 98, 160, '#d9b777', (k) => { rr(k, 96, 150, 168, 84, 12, '#4a4f3a', '#1b1a2b', 8); rr(k, 146, 126, 68, 30, 8, undefined, '#1b1a2b', 9); rr(k, 116, 172, 128, 42, 6, '#1a0508'); text(k, '00:07', 180, 194, { size: 36, max: 116, color: '#ff3b47' }); }); block(g, ['БОМБА НА Б.', 'ЧЬЁ?', 'тикает, раздражает'], 20, 268, W - 40, 144, { color: INK }); reward(g, 'ЗАБЕРИ ДО ПЯТНИЦЫ'); },
  // 9 — уроки
  (g) => { fill(g, '#ffd23f', 0, 0, W, H); fill(g, '#1b1a2b', 0, 0, W, 120); block(g, ['НАУЧУ', 'СТРЕЛЯТЬ'], 20, 8, W - 40, 104, { color: '#ffd23f' }); for (const [r, c] of [[72, '#fff'], [52, BLOOD], [32, '#fff'], [14, BLOOD]] as const) dot(g, 180, 208, r, c, '#1b1a2b', 5); for (const [x, y] of [[62, 160], [306, 150], [58, 270], [312, 276], [262, 136]] as const) dot(g, x, y, 8, '#1b1a2b'); block(g, ['первый спрей', 'в стену бесплатно'], 20, 296, W - 40, 84, { color: '#1b1a2b' }); text(g, 'курс: 418 дошиков', W / 2, 416, { size: 34, max: 320, color: BLOOD }); text(g, 'гарантия: никакой', W / 2, 462, { size: 28, max: 320, color: '#1b1a2b', font: SANS, weight: 900 }); },
  // 10 — кот на миду
  (g) => { wanted(g, 11, 'ПРОДАМ'); portrait(g, 98, 170, '#f0b98a', (k) => icon(k, 180, 192, 80, cat('#f2a65a'))); block(g, ['МЕСТО НА МИДУ', 'вид на двери,', 'иногда рельса в лоб'], 20, 276, W - 40, 136, { color: INK }); reward(g, 'СОСЕДИ: КУРИЦЫ'); },
  // 11 — памяти сервера
  (g) => { fill(g, '#23222e', 0, 0, W, H); g.strokeStyle = '#c9a45a'; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 28); text(g, 'ПОМНИМ', W / 2, 62, { size: 62, max: 300, color: '#c9a45a' }); icon(g, W / 2, 180, 78, skull); block(g, ['ПРОД', '2019 — пятница'], 32, 280, W - 64, 104, { color: '#fff3df' }); block(g, ['убит одной', 'строчкой'], 40, 394, W - 80, 76, { color: '#c9a45a', font: HAND, weight: 800 }); },
];
export const WANTED_COUNT = SHEETS.length;
export const wantedArt = (variant: number): Region => { const i = pick(variant, SHEETS.length); return whole(paperMat(picture(`dust-wanted${i}`, W, H, (g) => SHEETS[i]!(g)), 0.8)); };
