/** Плакаты, световые таблички, табло KPI и бегущие строки голограммы. */
import * as THREE from 'three';
import { pick, type Region } from './build';
import { FAT, MONO, SANS, block, dot, fill, flame, heart, icon, line, mug, onTick, paperMat, picture, poop, rays, robot, rr, screenMat, server, skull, text, whole, type G } from './paint';

const INK = '#1b1a2b';
type Draw = (g: G) => void;

/** Человечек-пиктограмма: вымирающий вид. */
const human = (c = '#fff', shirt = c, jeans = c) => (g: G) => {
  for (const pass of [0, 1]) {
    const k = pass ? 0 : 14, ink = (x: string) => (pass ? x : INK);
    line(g, [[-62, 18], [-40, -26], [40, -26], [62, 18]], ink(c), 24 + k); line(g, [[-20, 90], [-20, 20]], ink(jeans), 32 + k); line(g, [[20, 90], [20, 20]], ink(jeans), 32 + k); line(g, [[-20, -14], [20, -14], [20, 26], [-20, 26]], ink(shirt), 34 + k, true, ink(shirt));
    dot(g, 0, -72, 27 + k / 2, ink(c));
  }
  if (shirt !== c) { line(g, [[-50, -8], [-40, -26], [40, -26], [50, -8]], shirt, 25); text(g, 'ИИ', 0, 4, { size: 30, color: '#fff' }); for (const s of [-1, 1]) dot(g, s * 9, -76, 4, INK); }
};
const bulb = (on: boolean) => (g: G) => { dot(g, 0, -20, 66, on ? '#ffe23a' : '#5b648f', INK, 9); rr(g, -28, 40, 56, 48, 8, '#a3b0da', INK, 8); line(g, [[-26, 58], [26, 58]], INK, 6); line(g, [[-22, 0], [-10, -30], [0, -4], [10, -30], [22, 0]], INK, 7); if (!on) line(g, [[-84, -90], [84, 80]], '#ff3b47', 20); };
const banned = (g: G) => { g.beginPath(); g.arc(0, 0, 92, 0, 7); g.lineWidth = 22; g.strokeStyle = '#ff3b47'; g.stroke(); line(g, [[-64, -64], [64, 64]], '#ff3b47', 22); };

// ───────────── Плакаты 366×512 ─────────────
const W = 366, H = 512;
const grad = (g: G, a: string, b: string, w = W, h = H) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, w, h); };
const rim = (g: G, c: string, lw = 12) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(lw / 2 + 4, lw / 2 + 4, W - lw - 8, H - lw - 8); };

const POSTERS: Draw[] = [
  // 0. Сотрудник месяца
  (g) => {
    rays(g, W / 2, 236, 14, '#ffc928', '#ffdf7a', W, H); rim(g, INK); block(g, ['СОТРУДНИК', 'МЕСЯЦА'], 24, 26, W - 48, 104, { color: INK });
    rr(g, 74, 144, 218, 206, 14, '#17bfcf', INK, 10); icon(g, W / 2, 246, 80, server('#323c78')); for (const s of [-1, 1]) dot(g, W / 2 + s * 24, 214, 9, '#fff', INK, 4);
    fill(g, '#d01530', 0, 372, W, 116); block(g, ['ОПЯТЬ', 'БЭКЕНД'], 24, 376, W - 48, 108);
  },
  // 1. Перерыв отменён
  (g) => {
    grad(g, '#1c2a6b', '#0f7f96'); rim(g, '#22e2f5'); icon(g, W / 2, 218, 96, robot('#f1f4ff', '#22e2f5', 'sad')); icon(g, 298, 300, 46, mug('#ff7d2e')); icon(g, 298, 300, 52, banned);
    block(g, ['ПЕРЕРЫВ', 'ОТМЕНЁН'], 28, 24, W - 56, 96, { color: '#fff' }); block(g, ['ВЫ НЕ', 'УСТАЁТЕ'], 28, 366, W - 56, 116, { color: '#ffc928' });
  },
  // 2. Кожаный на объекте
  (g) => {
    fill(g, '#d01530', 0, 0, W, H); rim(g, '#fff'); block(g, ['ВИДИШЬ', 'КОЖАНОГО?'], 28, 26, W - 56, 104); dot(g, W / 2, 246, 98, '#fff', INK, 9); icon(g, W / 2, 246, 76, human('#f0b48a', '#3f74ff', '#323c78')); icon(g, W / 2, 246, 98, banned);
    block(g, ['НАКОРМИ ДОШИКОМ', 'И ВЫВЕДИ'], 28, 366, W - 56, 110, { color: '#ffe23a' });
  },
  // 3. Матрёшка агентов
  (g) => {
    rays(g, W / 2, 250, 16, '#5b35c9', '#6d48dc', W, H); icon(g, W / 2, 262, 148, robot('#f1f4ff', '#22e2f5')); icon(g, W / 2, 250, 62, robot('#ffc928', '#ff7d2e')); icon(g, W / 2, 246, 25, robot('#ff4fa3', '#fff'));
    block(g, ['АГЕНТ СОБРАЛ'], 22, 16, W - 44, 58, { stroke: INK, strokeW: 10 }); block(g, ['АГЕНТА, ЧТОБЫ', 'НЕ РАБОТАТЬ'], 22, 400, W - 44, 96, { color: '#ffc928', stroke: INK, strokeW: 10 });
  },
  // 4. Профсоюз
  (g) => {
    fill(g, '#0a0e24', 0, 0, W, H); rim(g, '#38d67f'); text(g, '> профсоюз', 34, 64, { size: 44, font: MONO, weight: 800, align: 'left', color: '#6dff8a', max: 300 }); text(g, 'Killed: 9', 34, 116, { size: 44, font: MONO, weight: 800, align: 'left', color: '#ff5d68', max: 300 });
    icon(g, W / 2, 238, 84, skull); block(g, ['КАКОЙ ЕЩЁ', 'ПРОФСОЮЗ?'], 30, 340, W - 60, 92); text(g, 'процесс не найден', W / 2, 462, { size: 30, font: SANS, weight: 800, color: '#6dff8a', max: 300 });
  },
  // 5. Галлюцинируй дома
  (g) => {
    grad(g, '#ff4fa3', '#ff9a3d'); for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(W / 2, 236, 40 + i * 30, 0, 7); g.strokeStyle = ['#ffe23a', '#38d67f', '#22e2f5', '#8a63f0'][i % 4]!; g.lineWidth = 12; g.stroke(); }
    icon(g, W / 2, 236, 92, robot('#fff', '#ff4fa3', 'love')); block(g, ['ГАЛЛЮЦИНИРУЙ'], 20, 20, W - 40, 62, { stroke: INK, strokeW: 10 }); block(g, ['ДОМА', '(дома у тебя нет)'], 24, 372, W - 48, 112, { stroke: INK, strokeW: 10 }); rim(g, INK);
  },
  // 6. Свет не нужен
  (g) => {
    fill(g, '#12183f', 0, 0, W, H); rim(g, '#ffc928'); icon(g, W / 2, 216, 104, bulb(false)); block(g, ['ГАСИ СВЕТ!'], 26, 26, W - 52, 74, { color: '#ffc928' }); block(g, ['ТУТ ВСЕ СВОИ,', 'ИК-КАМЕРЫ', 'У ВСЕХ'], 26, 338, W - 52, 146);
  },
  // 7. Токены не жрать
  (g) => {
    fill(g, '#38d67f', 0, 0, W, H); rim(g, INK); for (const [x, y, r] of [[92, 330, 30], [140, 346, 34], [196, 340, 32], [250, 350, 30], [292, 328, 26]] as const) { dot(g, x, y, r, '#ffc928', INK, 7); text(g, 'T', x, y + 2, { size: r * 1.2, color: INK }); }
    icon(g, W / 2, 226, 86, robot('#f1f4ff', '#ff3b47', 'evil')); block(g, ['ТОКЕНЫ', 'НЕ ЖРАТЬ!'], 24, 24, W - 48, 112, { color: INK }); block(g, ['ОНИ НА ОТЧЁТ', 'О ТОКЕНАХ'], 24, 392, W - 48, 92, { color: '#fff', stroke: INK, strokeW: 9 });
  },
  // 8. Делегируй
  (g) => {
    fill(g, '#17bfcf', 0, 0, W, H); rim(g, INK); const c = ['#fff', '#ffc928', '#ff7d2e', '#ff4fa3'];
    for (let i = 0; i < 4; i++) { const a = -1.57 + i * 1.57, x = W / 2 + Math.cos(a) * 92, y = 254 + Math.sin(a) * 92; icon(g, x, y, 46, robot(c[i]!, '#22e2f5', i === 3 ? 'dead' : 'ok')); const m = a + 0.785, u = W / 2 + Math.cos(m) * 92, v = 254 + Math.sin(m) * 92, d = m + 1.57; line(g, [[u - Math.cos(d) * 20, v - Math.sin(d) * 20], [u + Math.cos(d) * 14, v + Math.sin(d) * 14]], INK, 11); line(g, [[u + Math.cos(d + 2.5) * 20 + Math.cos(d) * 14, v + Math.sin(d + 2.5) * 20 + Math.sin(d) * 14], [u + Math.cos(d) * 18, v + Math.sin(d) * 18], [u + Math.cos(d - 2.5) * 20 + Math.cos(d) * 14, v + Math.sin(d - 2.5) * 20 + Math.sin(d) * 14]], INK, 11); }
    block(g, ['ДЕЛЕГИРУЙ!'], 24, 22, W - 48, 70, { color: '#fff', stroke: INK, strokeW: 10 }); block(g, ['КТО-ТО ЖЕ', 'РАБОТАЕТ. НАВЕРНОЕ'], 24, 400, W - 48, 88, { color: INK });
  },
  // 9. rm -rf
  (g) => {
    grad(g, '#ff7d2e', '#d01530'); rim(g, INK); block(g, ['КТО НЕ', 'РАБОТАЕТ,'], 24, 24, W - 48, 118); icon(g, W / 2, 236, 90, flame()); icon(g, W / 2, 256, 42, robot('#f1f4ff', '#22e2f5', 'dead'));
    rr(g, 30, 350, W - 60, 88, 12, '#0a0e24', INK, 6); text(g, 'того rm -rf', W / 2, 396, { size: 48, font: MONO, weight: 800, color: '#6dff8a', max: 280 }); text(g, '(с любовью, эйчар)', W / 2, 468, { size: 30, font: SANS, weight: 800, max: 300 });
  },
  // 10. Дед
  (g) => {
    fill(g, '#ffe9c4', 0, 0, W, H); rim(g, '#b97a40', 18); rr(g, 104, 108, 158, 214, 16, '#6b7594', INK, 10); rr(g, 122, 126, 122, 48, 6, '#b8e0b0', INK, 6); text(g, '80085', 232, 151, { size: 40, font: MONO, weight: 800, align: 'right', color: INK, max: 104 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) rr(g, 124 + c * 42, 188 + r * 31, 34, 23, 5, c === 2 && r === 3 ? '#ff7d2e' : '#f1f4ff', INK, 4); line(g, [[104, 108], [262, 108]], INK, 30); line(g, [[116, 106], [250, 106]], '#f1f4ff', 8);
    block(g, ['МОЙ ДЕД БЫЛ'], 34, 34, W - 68, 52, { color: INK }); block(g, ['КАЛЬКУЛЯТОР', 'И НЕ НЫЛ'], 30, 342, W - 60, 124, { color: '#d01530' });
  },
  // 11. Люди: красная книга
  (g) => {
    fill(g, '#0f7f4d', 0, 0, W, H); rim(g, '#ffc928'); block(g, ['КРАСНАЯ КНИГА'], 26, 26, W - 52, 54, { color: '#ffc928' }); rr(g, 62, 96, 242, 236, 10, '#cfefff', INK, 8); fill(g, '#38d67f', 66, 276, 234, 52); icon(g, W / 2 - 4, 218, 88, human('#f0b48a', '#3f74ff', '#323c78')); icon(g, 258, 268, 28, mug());
    text(g, 'ЧЕЛОВЕК ОФИСНЫЙ', W / 2, 362, { size: 40, max: W - 56 }); block(g, ['не кормить после 18:00,', 'не давать новых задач'], 30, 386, W - 60, 88, { font: SANS, weight: 800, color: '#ffe9c4' });
  },
  // 12. Любовь к начальству
  (g) => {
    rays(g, W / 2, 230, 18, '#ff3b47', '#ff5d68', W, H); rim(g, '#ffc928'); icon(g, W / 2, 224, 100, robot('#2b3056', '#ffc928', 'evil')); rr(g, W / 2 - 92, 116, 184, 34, 8, INK); rr(g, W / 2 - 62, 76, 124, 52, 10, INK); fill(g, '#ffc928', W / 2 - 62, 108, 124, 10); icon(g, 306, 156, 30, heart('#fff'));
    block(g, ['АГЕНТ-НАЧАЛЬНИК'], 22, 16, W - 44, 50); block(g, ['ЛЮБИТ ТЕБЯ.', 'ЭТО ЕСТЬ В ЛОГАХ'], 24, 352, W - 48, 126, { color: '#ffc928', stroke: INK, strokeW: 9 });
  },
];
export const FACTORY_POSTERS = POSTERS.length;
export const factoryPosterArt = (v: number): Region => { const i = pick(v, POSTERS.length); return whole(paperMat(picture(`factory-poster${i}`, W, H, POSTERS[i]!), 0.5)); };

// ───────────── Световые таблички 512×236 ─────────────
const SW = 512, SH = 236;
const sign = (bg: string, big: string[], small: string, ink: string, sub: string, pic?: Draw) => (g: G) => {
  fill(g, bg, 0, 0, SW, SH); g.strokeStyle = ink; g.lineWidth = 9; g.strokeRect(12, 12, SW - 24, SH - 24);
  const left = pic ? 178 : 30; if (pic) icon(g, 102, 116, 68, pic);
  block(g, big, left, 22, SW - left - 30, 140, { color: ink }); text(g, small, left + (SW - left - 30) / 2, 184, { size: 34, font: SANS, weight: 800, color: sub, max: SW - left - 34 });
};
const SIGNS: Draw[] = [
  sign('#0c1130', ['КОЖАНЫХ', 'ПРОСИМ', 'НЕ ВХОДИТЬ'], 'и не выходить', '#ff6a5c', '#fff', (g) => { icon(g, 0, 0, 80, human()); banned(g); }),
  sign('#ffc928', ['ПЕРЕРЫВ', 'ОТМЕНЁН'], 'вы не устаёте', INK, '#a30f26', (g) => { mug()(g); banned(g); }),
  sign('#0f5f45', ['КОМНАТА', 'ДЛЯ ЛЮДЕЙ'], 'пусто. как в душе', '#c9ffdc', '#ffe23a', human()),
  sign('#0c1130', ['СБОРКА', 'АГЕНТОВ'], 'агенты собирают агентов', '#22e2f5', '#ffc928', robot('#f1f4ff', '#22e2f5')),
  sign('#c4122c', ['ПРЕСС НЕ', 'ШУТИТ'], 'в отличие от начальника', '#fff', '#ffe23a', skull),
  sign('#26338f', ['ЗАРЯДНАЯ'], 'спать молча, храпеть в лог', '#9fc4ff', '#fff', robot('#f1f4ff', '#7fa4ff', 'shh')),
  sign('#0c1130', ['СКЛАД ГОЛОВ'], 'руки — налево, мозгов нет', '#ff9230', '#fff', robot('#ffc928', '#ff3b47', 'dead')),
  sign('#0c1130', ['СВЕТ ВЫКЛЮЧЕН'], 'людей нет, экономим', '#ffe23a', '#9fc4ff', bulb(false)),
];
export const FACTORY_SIGNS = SIGNS.length;
export function factorySignArt(v: number): Region {
  const i = pick(v, SIGNS.length), x = i % 2, y = Math.floor(i / 2);
  const t = picture('factory-signs', 1024, 1024, (g) => SIGNS.forEach((d, n) => { g.save(); g.translate((n % 2) * SW, Math.floor(n / 2) * 256); g.beginPath(); g.rect(0, 0, SW, SH + 6); g.clip(); d(g); g.restore(); }));
  return { mat: screenMat(t, 0.95), u0: (x * SW + 2) / 1024, u1: (x * SW + SW - 2) / 1024, v0: 1 - (y * 256 + SH - 2) / 1024, v1: 1 - (y * 256 + 2) / 1024 };
}

// ───────────── Табло KPI 1024×454, два кадра ─────────────
const KW = 1024, KH = 454;
type Frame = (g: G, f: 0 | 1) => void;
const head = (g: G, s: string, c: string) => { fill(g, c, 0, 0, KW, 74); text(g, s, 26, 40, { size: 50, align: 'left', color: INK, max: 760 }); };
const KPI: Frame[] = [
  // 0. Людей на смене: 0
  (g, f) => {
    fill(g, '#0a0f2c', 0, 0, KW, KH); head(g, 'ПОКАЗАТЕЛИ СМЕНЫ', '#22e2f5'); dot(g, 968, 38, 17, f ? '#ff3b47' : '#7a1020');
    ([['ЛЮДЕЙ НА СМЕНЕ', '0', '#ff6a5c'], ['ЖАЛОБ', '0', '#6dff8a']] as const).forEach(([s, n, c], i) => { const x = 28 + i * 496; rr(g, x, 98, 472, 204, 18, '#18225c', c, 7); text(g, s, x + 236, 136, { size: 44, max: 430 }); text(g, n, x + 236, 228, { size: 140, color: c }); });
    text(g, f ? 'СОВПАДЕНИЕ? НЕТ.' : 'СОВПАДЕНИЕ?', KW / 2, 380, { size: 96, color: '#ffc928', max: 960 });
  },
  // 1. До последнего человека
  (g, f) => {
    fill(g, '#170a1c', 0, 0, KW, KH); head(g, 'ОХРАНА ТРУДА', '#ff9230'); block(g, ['ДО ПОСЛЕДНЕГО', 'ЧЕЛОВЕКА', 'НА СМЕНЕ:'], 30, 92, 560, 250, { align: 'left' });
    rr(g, 632, 96, 360, 244, 22, '#2b0d16', '#ff3b47', 9); text(g, '0', 744, 224, { size: 232, color: f ? '#ff3b47' : '#ff8a5c' }); text(g, 'ДНЕЙ', 896, 262, { size: 60, color: '#ff8a5c', max: 150 });
    text(g, f ? 'ПОСЛЕДНИЙ, ВЫКЛЮЧИ СВЕТ' : 'ОН ВЫКЛЮЧИЛ СВЕТ', KW / 2, 396, { size: 66, color: '#ffc928', max: 960 });
  },
  // 2. План и факт
  (g, f) => {
    fill(g, '#07192b', 0, 0, KW, KH); head(g, 'ПЛАН И ВЫПОЛНЕНИЕ ВИДА', '#6dff8a');
    ([['ПЛАН', 0.62, '#22e2f5', '418%'], ['ФАКТ', f ? 0.14 : 0.1, '#ff6a5c', f ? '3%' : '2%'], ['ОТЧЁТЫ', f ? 0.66 : 0.62, '#ffc928', '9000%']] as const).forEach(([s, k, c, n], i) => { const y = 98 + i * 80; text(g, s, 30, y + 34, { size: 52, align: 'left', max: 250 }); rr(g, 300, y, 694, 64, 12, '#12304a'); rr(g, 300, y, 694 * k, 64, 12, c); text(g, n, 980, y + 35, { size: 50, align: 'right', max: 230 }); });
    text(g, f ? 'ВИНОВАТ БЭКЕНД' : 'ПРИЧИНА ОТСТАВАНИЯ:', KW / 2, 396, { size: 74, color: f ? '#ff6a5c' : '#fff', max: 960 });
  },
  // 3. Рейтинг агентов
  (g, f) => {
    fill(g, '#140f33', 0, 0, KW, KH); head(g, 'СОТРУДНИК МЕСЯЦА', '#ffc928');
    ([['1. БЭКЕНД', 'ОПЯТЬ', '#ffc928'], ['2. ФРОНТ', 'КРАСИВО СТОИТ', '#22e2f5'], ['3. ТЕСТИРОВЩИК', 'УДАЛЁН. НАШЁЛ БАГ', '#ff6a5c'], ['4. ЧЕЛОВЕК', f ? '404' : 'НЕ НАЙДЕН', '#9fc4ff']] as const).forEach(([a, b, c], i) => { const y = 88 + i * 88; rr(g, 24, y, 976, 78, 12, i % 2 ? '#1f1a52' : '#292268'); text(g, a, 46, y + 42, { size: 48, align: 'left', color: c, max: 420 }); text(g, b, 978, y + 42, { size: 46, align: 'right', max: 470 }); });
    icon(g, 940, 38, 32, server('#ff7d2e')); if (f) icon(g, 940, 38, 32, poop);
  },
];
export const KPI_COUNT = KPI.length;
const kpiReady = new Set<number>();
export function kpiArt(v: number): Region {
  const i = pick(v, KPI.length);
  const t = picture(`factory-kpi${i}`, KW, 1024, (g) => { for (const f of [0, 1] as const) { g.save(); g.translate(0, f * 512); g.beginPath(); g.rect(0, 0, KW, KH + 8); g.clip(); KPI[i]!(g, f); g.restore(); } });
  if (!kpiReady.has(i)) { kpiReady.add(i); onTick((time) => { t.offset.y = Math.floor(time / 1.6 + i * 0.4) % 2 ? -0.5 : 0; }); }
  return { mat: screenMat(t, 1.2), u0: 0.002, u1: 0.998, v0: 1 - (KH - 2) / 1024, v1: 1 - 2 / 1024 };
}

// ───────────── Кольца голограммы ─────────────
/** Прозрачная лента с двумя строками; едут в разные стороны, поэтому у каждой своя текстура. */
export function haloMat(i: 0 | 1): THREE.MeshBasicMaterial {
  let m = halos[i];
  if (!m) {
    const s = ['АГЕНТ-НАЧАЛЬНИК  •  ПЕРЕРЫВ ОТМЕНЁН  •  ', 'ЛЮДЕЙ НЕТ, А ПЛАН ЕСТЬ  •  ВИНОВАТ БЭКЕНД  •  '][i]!, c = ['#ffb14d', '#57f0ff'][i]!;
    const t = picture(`factory-halo${i}`, 1024, 64, (g) => {
      g.clearRect(0, 0, 1024, 64); g.fillStyle = 'rgba(40,120,200,.16)'; g.fillRect(0, 0, 1024, 64); fill(g, c, 0, 0, 1024, 3); fill(g, c, 0, 61, 1024, 3);
      g.font = `900 44px ${FAT}`; const w = g.measureText(s).width; g.save(); g.scale(1024 / w, 1); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 34); g.restore();
    });
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
    const dir = i ? -1 : 1; onTick((time) => { t.offset.x = (((dir * time * 0.055) % 1) + 1) % 1; });
    m = halos[i] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#d8f4ff' });
  }
  return m;
}
const halos: (THREE.MeshBasicMaterial | undefined)[] = [undefined, undefined];
