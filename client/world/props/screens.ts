/** Картинки экранов: по два кадра в одной текстуре 512×512, кадры листаются общей анимацией. */
import { pick, type Region } from './build';
import { FAT, MONO, SANS, block, bug, cat, dot, duck, fill, flame, heart, icon, line, onTick, picture, poop, robot, rr, screenMat, server, skull, text, type G } from './paint';

const W = 512, H = 256;
type Draw = (g: G, f: 0 | 1) => void;

const windowBar = (g: G, title: string, c = '#2f3347') => {
  fill(g, c, 0, 0, W, 34);
  ['#ff3b47', '#ffd23f', '#7cff5b'].forEach((k, i) => dot(g, 20 + i * 24, 17, 8, k));
  text(g, title, 100, 18, { size: 20, font: SANS, weight: 700, color: '#c9cfe6', align: 'left', max: 390 });
};
const squiggle = (g: G, x: number, y: number, w: number) => {
  const p: [number, number][] = [];
  for (let i = 0; i <= w; i += 8) p.push([x + i, y + ((i / 8) % 2 ? 4 : 0)]);
  line(g, p, '#ff3b47', 4);
};

const MONITOR: Draw[] = [
  // Код с ошибками
  (g, f) => {
    fill(g, '#1a1b2e', 0, 0, W, H); windowBar(g, 'прод_финал_2_точно.ts');
    const rows: [string, string][] = [['// не трогай, сука', '#6f7a9c'], ['if (работает) {', '#ff7ac6'], ['  забыть_нахуй();', '#7cff5b'], ['} else вините(джуна)', '#22d3ee']];
    rows.forEach(([s, c], i) => { text(g, String(i + 1), 24, 64 + i * 40, { size: 24, font: MONO, weight: 700, color: '#4b5273' }); text(g, s, 50, 64 + i * 40, { size: 33, font: MONO, weight: 700, color: c, align: 'left', max: 450 }); });
    squiggle(g, 86, 162, 260); squiggle(g, 200, 202, 230);
    fill(g, '#c81e3a', 0, 218, W, 38); text(g, 'ошибок: 418   варнингов: дохуя', 16, 238, { size: 25, font: SANS, weight: 800, align: 'left', max: 480 });
    if (f) fill(g, '#fff', 470, 168, 5, 32);
  },
  // git push --force
  (g, f) => {
    fill(g, '#0b0f14', 0, 0, W, H);
    const rows: [string, string][] = [['$ git push --force', '#ffffff'], ['стёрто: 3 года работы', '#ff5d68'], ['$ git blame', '#ffffff'], ['виноват: ты, долбоёб', '#ffd23f'], ['$ ', '#ffffff']];
    rows.forEach(([s, c], i) => text(g, s, 18, 32 + i * 48, { size: 39, font: MONO, weight: 700, color: c, align: 'left', max: 478 }));
    if (f) fill(g, '#7cff5b', 60, 206, 22, 38);
  },
  // Чат с нейросетью
  (g, f) => {
    fill(g, '#f3f1ea', 0, 0, W, H); fill(g, '#10a37f', 0, 0, W, 36); icon(g, 24, 19, 15, robot('#fff', '#7cff5b')); text(g, 'Жопатэ-5', 48, 19, { size: 24, font: SANS, weight: 800, align: 'left' });
    const say = (s: string, y: number, w: number, me: boolean) => { const x = me ? W - w - 14 : 14; rr(g, x, y, w, 44, 16, me ? '#3d7bff' : '#ffffff', me ? undefined : '#d6d2c4', 2); text(g, s, x + 16, y + 23, { size: 27, font: SANS, weight: 700, color: me ? '#fff' : '#22242f', align: 'left', max: w - 30 }); };
    say('почини баг в проде', 44, 310, true); say('Отличный вопрос! Удалил прод.', 94, 440, false); say('ты ёбнулся?', 144, 220, true);
    if (f) say('Вы абсолютно правы!', 194, 330, false); else { rr(g, 14, 194, 120, 44, 16, '#ffffff', '#d6d2c4', 2); [44, 74, 104].forEach((x) => dot(g, x, 217, 8, '#9aa0b5')); }
  },
  // Синий экран
  (g, f) => {
    fill(g, '#0b56d9', 0, 0, W, H); text(g, ':(', 62, 62, { size: 90, font: SANS, weight: 700 });
    block(g, ['ВСЁ, ПИЗДЕЦ.', 'Приехали.'], 130, 18, 360, 92, { align: 'left', font: SANS, weight: 900 });
    block(g, ['Собираем сведения о том,', 'кто это сделал. Это был ты.'], 26, 120, 460, 66, { align: 'left', font: SANS, weight: 700 });
    text(g, f ? 'Собрано: 100% (уволен)' : 'Собрано: 99%', 26, 220, { size: 31, font: MONO, weight: 700, align: 'left', max: 460, color: '#bfe0ff' });
  },
  // Котировки в ноль
  (g, f) => {
    fill(g, '#12101f', 0, 0, W, H); for (let y = 60; y < H; y += 48) fill(g, '#25223a', 0, y, W, 2);
    text(g, 'НЕЙРОКОИН', 16, 28, { size: 34, align: 'left', max: 250 }); text(g, f ? '0,00 ₽' : '0,01 ₽', 498, 28, { size: 36, align: 'right', color: '#ff3b47', max: 210 });
    const p: [number, number][] = [[0, 150], [40, 110], [80, 130], [130, 64], [170, 88], [205, 58], [240, 120], [275, 105], [310, 180], [350, 168], [390, 226], [512, 236]];
    line(g, [...p, [512, 256], [0, 256]], 'transparent', 0, true, 'rgba(255,59,71,.28)'); line(g, p, '#ff3b47', 8);
    text(g, 'ДЕРЖИМ, ПАЦАНЫ', 500, 150, { size: 30, align: 'right', color: '#ffd23f', max: 230 }); if (f) dot(g, 500, 236, 11, '#fff');
  },
  // Поиск
  (g, f) => {
    fill(g, '#ffffff', 0, 0, W, H); text(g, 'Гугол', 256, 36, { size: 48, color: '#3d7bff', font: SANS });
    rr(g, 24, 70, 464, 46, 23, '#fff', '#9aa6b8', 4); text(g, `как выйти из vim${f ? '|' : ''}`, 48, 94, { size: 29, font: SANS, weight: 700, color: '#1b1a2b', align: 'left', max: 420 });
    ['как выйти из vim пожалуйста', 'vim держит меня 4-й день', 'стать дворником с нуля'].forEach((s, i) => { if (i === 0) fill(g, '#e6ebfa', 24, 124, 464, 40); text(g, s, 48, 146 + i * 40, { size: 27, font: SANS, weight: 600, color: '#444a5e', align: 'left', max: 420 }); });
  },
  // Обучение нейросети
  (g, f) => {
    fill(g, '#171326', 0, 0, W, H); text(g, 'ОБУЧАЕМ НЕЙРОСЕТЬ', 18, 30, { size: 34, align: 'left', max: 370, color: '#22d3ee' });
    text(g, 'loss: NaN', 18, 82, { size: 42, font: MONO, weight: 700, align: 'left', color: '#ff5d68' }); text(g, 'ум: не обнаружен', 18, 130, { size: 32, font: MONO, weight: 700, align: 'left', max: 340, color: '#fff' });
    rr(g, 18, 164, 476, 30, 12, '#2d2745'); rr(g, 18, 164, 30, 30, 12, '#7cff5b'); text(g, 'эпоха 3 / 9999999', 256, 180, { size: 22, font: SANS, weight: 800 });
    text(g, 'видеокарта: 104°C, пахнет жареным', 18, 226, { size: 27, font: SANS, weight: 800, align: 'left', max: 476, color: '#ffd23f' });
    icon(g, 440, 88, f ? 60 : 53, flame(), f ? 0.07 : -0.07);
  },
  // Доска задач
  (g) => {
    fill(g, '#dfe5f3', 0, 0, W, H);
    ([['НАДО', '412', '#3d7bff', 5], ['ДЕЛАЕМ', '1', '#ffb020', 1], ['ПОХУЙ', '9000', '#10a37f', 5]] as const).forEach(([n, c, col, k], i) => {
      const x = 8 + i * 168; rr(g, x, 8, 160, 240, 10, '#f7f8fd'); rr(g, x, 8, 160, 48, 10, col); text(g, n, x + 80, 34, { size: 28, max: 148 });
      text(g, c, x + 80, 84, { size: 36, color: '#22242f', max: 140 });
      for (let j = 0; j < k; j++) { rr(g, x + 10, 112 + j * 27, 140, 22, 5, ['#ffd23f', '#ff8fbf', '#8be0ff', '#c9a7ff', '#a6f08a'][(j + i) % 5]); fill(g, 'rgba(0,0,0,.35)', x + 18, 120 + j * 27, 60 + ((j * 37) % 60), 6); }
    });
  },
  // Капча
  (g, f) => {
    fill(g, '#eceaf4', 0, 0, W, H); rr(g, 22, 22, 468, 128, 14, '#ffffff', '#b9bdd0', 4); rr(g, 44, 50, 72, 72, 10, '#fff', '#7b8199', 6);
    if (f) line(g, [[56, 88], [76, 108], [122, 46]], '#10a37f', 14);
    text(g, 'Я не робот', 138, 88, { size: 46, font: SANS, weight: 800, color: '#22242f', align: 'left', max: 232 }); icon(g, 434, 90, 42, robot('#e9eef2', '#ff3b47', 'evil'));
    text(g, 'ДОКАЖИ, СУКА', 256, 202, { size: 58, color: '#ff3b47', max: 460 });
  },
  // Прод лежит
  (g, f) => {
    fill(g, f ? '#d01530' : '#8f0f22', 0, 0, W, H); icon(g, 92, 108, 76, server('#2a2745')); icon(g, 92, 60, 40, flame());
    block(g, ['ПРОД', 'ЛЕЖИТ'], 190, 20, 306, 140, { stroke: '#1b1a2b', strokeW: 10 });
    text(g, 'аптайм 0,3%  •  всем похуй', 256, 222, { size: 32, font: SANS, weight: 800, color: '#ffd23f', max: 480 });
  },
  // Почта от эйчара
  (g, f) => {
    fill(g, '#ffffff', 0, 0, W, H); fill(g, '#7b3ff2', 0, 0, W, 44); text(g, 'ВХОДЯЩИЕ', 16, 24, { size: 27, align: 'left' }); rr(g, 390, 7, 110, 30, 15, '#ff3b47'); text(g, '9 999+', 445, 23, { size: 22, font: SANS });
    ([['Снежана (эйчар)', 'Есть минутка? 🙂', 1], ['Палыч', 'КТО ВЫДЕРНУЛ СЕРВЕР', 0], ['Инвестор', 'где деньги, Лебовски', 0]] as const).forEach(([a, b, hot], i) => {
      const y = 46 + i * 70; fill(g, hot && f ? '#ffe3e6' : i % 2 ? '#f5f4fb' : '#fff', 0, y, W, 68); dot(g, 38, y + 34, 22, ['#ff6b35', '#3f6b46', '#ffd23f'][i]!);
      text(g, a, 74, y + 20, { size: 22, font: SANS, weight: 600, color: '#6b7088', align: 'left', max: 420 }); text(g, b, 74, y + 47, { size: 30, font: SANS, weight: 800, color: hot ? '#d01530' : '#22242f', align: 'left', max: 425 });
    });
  },
  // Обновление
  (g, f) => {
    fill(g, '#0d7f86', 0, 0, W, H);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + (f ? 0.39 : 0); dot(g, 256 + Math.cos(a) * 36, 58 + Math.sin(a) * 36, 4 + i * 0.8, '#fff'); }
    block(g, ['Обновление: 99%', 'Осталось: дохуя', 'Не выключай. Никогда.'], 24, 112, 464, 132, { font: SANS, weight: 800 });
  },
  // Котик
  (g, f) => {
    fill(g, '#ff8fbf', 0, 0, W, H); for (let i = 0; i < 12; i++) icon(g, (i * 97) % W, (i * 61) % H, 16, heart('#ffb3d4', '#ffb3d4'));
    icon(g, 130, 132 + (f ? 6 : 0), 92, cat()); block(g, ['РАБОТАЮ,', 'НЕ ВИДНО', 'ЧТО ЛИ?'], 246, 24, 250, 208, { stroke: '#1b1a2b', strokeW: 9 });
  },
];

const TV: Draw[] = [
  (g, f) => {
    fill(g, '#120f22', 0, 0, W, H); for (let y = 90; y < H; y += 40) fill(g, '#26223c', 0, y, W, 2);
    text(g, 'ИНДЕКС НЕЙРОХАЙПА', 16, 32, { size: 34, align: 'left', max: 480 }); const p: [number, number][] = [[0, 180], [60, 130], [100, 146], [170, 74], [230, 100], [262, 66], [300, 148], [340, 138], [400, 214], [512, 222]];
    line(g, [...p, [512, 256], [0, 256]], 'transparent', 0, true, 'rgba(255,59,71,.3)'); line(g, p, '#ff3b47', 9); text(g, '−100%', 498, 104, { size: 60, align: 'right', color: '#ff3b47', max: 200 });
    text(g, 'инвесторы, не ссыте', 14, 236, { size: 27, font: SANS, weight: 800, align: 'left', color: '#ffd23f', max: 340 }); if (f) dot(g, 500, 222, 12, '#fff');
  },
  (g, f) => {
    fill(g, '#fff3df', 0, 0, W, H); fill(g, '#ff6b35', 0, 0, W, 56); text(g, 'СТРАТЕГИЯ-2027', 256, 30, { size: 40, max: 480 });
    ['1. Прикрутить ИИ', '2. Уволить всех', '3. ???', '4. ПРОФИТ'].forEach((s, i) => text(g, s, 22, 84 + i * 45, { size: 36, align: 'left', color: i === 3 && f ? '#ff3b47' : '#1b1a2b', max: 360 })); icon(g, 436, 158, 62, robot('#fff', '#ffd23f', f ? 'evil' : 'ok'));
  },
  (g, f) => {
    fill(g, '#16325c', 0, 0, W, H); icon(g, 400, 96, 84, robot('#ffd23f', '#ff3b47', 'evil')); rr(g, 14, 16, 150, 40, 6, f ? '#ff3b47' : '#8f0f22'); text(g, '● ЭФИР', 89, 37, { size: 25, max: 138 });
    block(g, ['НЕЙРОСЕТЬ', 'УВОЛИЛА', 'ДИРЕКТОРА'], 16, 64, 280, 122, { align: 'left' }); fill(g, '#ff3b47', 0, 196, W, 60); text(g, '«Хуже не стало», — сотрудники', 256, 227, { size: 31, font: SANS, weight: 800, max: 490 });
  },
  (g, f) => {
    fill(g, '#1c1f2e', 0, 0, W, H);
    ([['Илон', 0], ['Валера', 1], ['Палыч', 2], ['Клод', 3], ['Кит', 4], ['Ты', 5]] as const).forEach(([n, i]) => {
      const x = 8 + (i % 3) * 168, y = 8 + Math.floor(i / 3) * 98; rr(g, x, y, 160, 90, 8, '#31364d', i === (f ? 1 : 4) ? '#7cff5b' : undefined, 5);
      icon(g, x + 80, y + 36, 30, [skull, poop, bug, robot('#d97757', '#fff', 'sad'), duck, cat()][i]!); text(g, n, x + 80, y + 76, { size: 19, font: SANS, weight: 800 });
    });
    text(g, 'ТЕБЯ НЕ СЛЫШНО. И ХОРОШО', 256, 230, { size: 32, color: '#ffd23f', max: 490 });
  },
  (g) => {
    fill(g, '#f7f4ec', 0, 0, W, H); block(g, ['КУДА УШЛИ', 'ИНВЕСТИЦИИ'], 14, 8, 270, 70, { color: '#1b1a2b', align: 'left' });
    const parts = [[0.45, '#ff6b35', 'смузи'], [0.3, '#7b3ff2', 'кальянная'], [0.2, '#22d3ee', 'подписки'], [0.05, '#10a37f', 'разработка']] as const; let a = -1.57;
    parts.forEach(([k, c, n], i) => { g.beginPath(); g.moveTo(396, 132); g.arc(396, 132, 104, a, a + k * 6.2832); g.fillStyle = c; g.fill(); g.strokeStyle = '#f7f4ec'; g.lineWidth = 5; g.stroke(); a += k * 6.2832; rr(g, 16, 94 + i * 39, 28, 28, 6, c); text(g, `${n} ${Math.round(k * 100)}%`, 54, 109 + i * 39, { size: 28, font: FAT, color: '#1b1a2b', align: 'left', max: 226 }); });
  },
];

const cell = (key: string, draw: Draw, period: number, k: number): Region => {
  const fresh = !made.has(key);
  const t = picture(key, 512, 512, (g) => {
    for (const f of [0, 1] as const) { g.save(); g.translate(0, f * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); draw(g, f); g.restore(); }
  });
  if (fresh) {
    made.add(key);
    const phase = made.size * 0.37;
    onTick((time) => { t.offset.y = Math.floor(time / period + phase) % 2 ? -0.5 : 0; });
  }
  return { mat: screenMat(t, k), u0: 0.003, v0: 0.504, u1: 0.997, v1: 0.996 };
};
const made = new Set<string>();

export const MONITOR_COUNT = MONITOR.length, TV_COUNT = TV.length;
export const monitorScreen = (variant: number) => { const i = pick(variant, MONITOR.length); return cell(`monitor${i}`, MONITOR[i]!, 0.62 + (i % 4) * 0.13, 1.1); };
export const tvScreen = (variant: number) => { const i = pick(variant, TV.length); return cell(`tv${i}`, TV[i]!, 0.8, 1.15); };
