/** Вкладка «История»: семь этажей корпорации — приоткрытые двери лифта, из-за которых выглядывают боссы. */
import { HARDNESS, LEVELS } from '../../shared/story';
import type { StoryLevel } from '../../shared/story/types';
import type { LevelKey } from '../../shared/maps/types';
import type { StoryProgress } from '../contracts';
import type { Ctx } from './context';
import { clock, h, Live, segmented } from './dom';
import { icon } from './icons';
import { measure } from './letters';
import { mapArt } from './mapart';
import { MAX_STARS, star, stars } from './stars';

/** Кого звать в отряд. Как и в дедматче, ботов включают только осознанно. */
const WHO = [
  { v: 'solo', text: 'Одному', note: 'Один так один. Люди всё равно смогут прийти на помощь из списка комнат.' },
  { v: 'bots', text: 'С ботами-напарниками', note: 'Дам двух ботов: поднимут, прикроют, нажмут рычаг. Живые их вытеснят, такова жизнь.' },
] as const;
export const HELLO = 'Похоже, вы хотите забрать зарплату за декабрь. Помочь? Выбирайте этаж, лифт всё равно сломан.';
/** Скрепыч провожает на этаж. */
const ADVICE: Record<LevelKey, string> = {
  hr: 'Похоже, вас пригласили на беседу. Помочь унести ноги? Меня отсюда уволили в 2007-м, дорогу помню.',
  cables: 'Под ногами кабели, под кабелями ничего. Держитесь за витую пару и вниз не смотрите.',
  slop: 'Здесь учились нейросети. После каждого рукопожатия пересчитывайте пальцы. Свои тоже.',
  train: 'Релиз уже уехал, догоняйте по крышам. Голову берегите: высоту балок ни с кем не согласовали.',
  vc: 'Тут из воздуха делают миллиарды. Если кто-то надулся — ищите ниппель.',
  cloud: 'Облако дешёвое только первый месяц. Джетпак выдают под роспись, топливо — под проценты.',
  core: 'Последний этаж. Ctrl и Z жмём вместе, а на W не наступаем. Умоляю, не наступаем.',
};
/** Ширина названия на закрытой карточке и кегль, в единицах --u. */
const NARROW = 81, TITLE_MAX = 15;
/** Кегль вступления: длинное ужимаем, пока не влезет. */
const TEXT_MAX = 13.5, TEXT_MIN = 11;

const VOWEL = /[аеёиоуыэюя]/i, LONG_WORD = 11;
/** Длинное слово получает место для переноса между слогами поближе к середине. */
const soften = (title: string): string => title.replace(/[а-яё]+/gi, (w) => {
  if (w.length < LONG_WORD) return w;
  let cut = 0;
  for (let i = 3; i < w.length - 3; i++) if (VOWEL.test(w[i - 1]) && !VOWEL.test(w[i]) && VOWEL.test(w[i + 1]) && Math.abs(i - w.length / 2) < Math.abs(cut - w.length / 2)) cut = i;
  return cut ? `${w.slice(0, cut)}\u00ad${w.slice(cut)}` : w;
});
const longest = (title: string) => Math.max(...title.split(/[\s\u00ad-]+/).map((w) => measure(w)));

export function storyView(ctx: Ctx, canGo: () => boolean, speak: (text: string) => void) {
  let level: LevelKey = LEVELS[0].key, hard = 1, bots = false;
  /** Пока игрок сам не выбрал этаж, предлагаем первый непройденный. */
  let chosen = false;
  const el = h('div', 'dz-story');
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Уровень');

  const cards = LEVELS.map((l) => {
    const short = soften(l.title), label = h('b', 'dz-lv-n', short);
    label.style.setProperty('--fs', Math.min(TITLE_MAX, NARROW / longest(short)).toFixed(2));
    const mini = h('span', 'dz-lv-r'), full = h('span', 'dz-lv-r');
    const intro = h('span', 'dz-lv-i', l.intro);
    const b = ctx.snd.button('', 'dz-lv', () => pick(l.key, true));
    b.append(mapArt(l.map.id),
      h('span', 'dz-lv-no', h('i', '', 'этаж'), String(l.no)),
      h('span', 'dz-lv-s', label, h('small', 'dz-lv-g', l.tagline), mini),
      h('span', 'dz-lv-p',
        h('b', 'dz-lv-t', l.title), h('span', 'dz-lv-g', l.tagline), intro,
        h('span', 'dz-lv-k', ...l.perks.map((x) => h('span', '', x))),
        full),
      h('span', 'dz-lv-b', h('small', '', 'Босс'), h('b', '', l.boss.name), h('small', '', l.boss.title)));
    b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${l.no}. ${l.title}. ${l.tagline}`);
    el.append(b);
    return { l, b, mini, full, intro };
  });
  el.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    const next = cards[cards.findIndex((c) => c.l.key === level) + step];
    if (next) { next.b.focus(); next.b.click(); }
  });

  /** Подогнать кегль вступления под свободное место на карточке. */
  const fit = () => {
    const c = cards.find((x) => x.l.key === level)!, paper = c.intro.parentElement!;
    if (paper.clientHeight === 0) return; // вкладка закрыта: мерить нечего
    c.intro.style.webkitLineClamp = '';
    for (let s = TEXT_MAX; s >= TEXT_MIN; s -= 0.5) {
      c.intro.style.setProperty('--fs', String(s));
      if (paper.scrollHeight <= paper.clientHeight) return;
    }
    // Мельче уже не прочесть: обрезаем вступление по целым строкам, фишки и премии важнее.
    const line = parseFloat(getComputedStyle(c.intro).lineHeight), spare = c.intro.clientHeight - (paper.scrollHeight - paper.clientHeight);
    c.intro.style.webkitLineClamp = String(Math.max(1, Math.floor(spare / line)));
  };
  addEventListener('resize', fit);
  function pick(key: LevelKey, own: boolean) {
    level = key; chosen ||= own;
    for (const c of cards) c.b.setAttribute('aria-checked', String(c.l.key === key));
    fit();
    if (own) speak(ADVICE[key]);
  }

  const total = new Live(h('b'));
  const sum = h('div', 'dz-story-sum', star(true), total.el);
  let known: StoryProgress = {};
  const setProgress = (p: StoryProgress) => {
    // Прошли выбранный этаж — предлагаем следующий.
    if (p[level] && !known[level]) chosen = false;
    known = p;
    let n = 0;
    for (const { l, mini, full } of cards) {
      const r = p[l.key], got = r ? r.stars : 0;
      n += got;
      mini.replaceChildren(stars(got), h('small', '', r ? clock(r.best) : 'не был'));
      full.replaceChildren(stars(got), h('small', '', r ? `Лучшее время ${clock(r.best)}, ${rank(r.hard).toLowerCase()}` : 'Тут тебя ещё не увольняли'));
    }
    total.set(`Премий: ${n} из ${LEVELS.length * MAX_STARS}`);
    if (!chosen) pick((LEVELS.find((l) => !p[l.key]) ?? LEVELS[0]).key, false);
    fit();
  };

  const hardSeg = segmented(ctx.snd, 'Сложность', HARDNESS, 1, (v) => { hard = v; speak(HARDNESS[v].note); });
  const whoSeg = segmented(ctx.snd, 'Отряд', WHO, 'solo', (v) => { bots = v === 'bots'; speak(WHO[bots ? 1 : 0].note); });
  const go = ctx.snd.button('Начать', 'dz-btn dz-btn-play', () => { if (canGo()) ctx.run(go, () => ctx.actions.createStory({ level, hard, bots })); });
  go.title = 'Откроется комната: до трёх человек, друзья найдут её в списке комнат';
  setProgress({});

  return {
    el, go, sum, setProgress, fit,
    /** Поля рядом с ником: сложность и отряд. */
    fields: [
      h('div', 'dz-composer-x', h('span', 'dz-composer-l', 'Сложность'), hardSeg.el),
      h('div', 'dz-composer-x', h('span', 'dz-composer-l', 'Отряд, до трёх человек'), whoSeg.el),
    ],
  };
}

export function rank(hard: number): string {
  const r = HARDNESS[hard];
  if (!r) throw new Error(`UI_HARDNESS_UNKNOWN: нет сложности ${hard}`);
  return r.text;
}
/** Значок прохождения: чем комната истории отличается от дедматча. */
export const storyTag = (l: StoryLevel): HTMLElement => h('span', 'dz-tag', icon('lift'), `Этаж ${l.no}`);
