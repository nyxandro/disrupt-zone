/** Итоги уровня прохождения: премии звёздами, отряд, награды и куда едем дальше. Мышь здесь захвачена игрой, поэтому дальше — Enter. */
import { HEROES } from '../../shared/heroes';
import type { Award } from '../../shared/protocol';
import { levelOf, nextLevel } from '../../shared/story';
import type { StoryLevel } from '../../shared/story/types';
import { PALETTE as P } from '../gfx/kit';
import type { PlayerRow, StoryProgress, UI } from '../contracts';
import type { Ctx } from './context';
import { clock, Flag, h, Live } from './dom';
import { stickerText } from './letters';
import { mapArt } from './mapart';
import { portrait } from './portraits';
import { createSquadTable } from './scoreboard';
import { speakerFace } from './speakers';
import { MAX_STARS, star } from './stars';
import { rank } from './storymenu';

/** seconds — сколько до отъезда; took — за сколько прошли, если игра это сообщила: иначе знаем только рекорд. */
type Result = NonNullable<Parameters<UI['finish']>[0]> & { took?: number };
const MAX_AWARDS = 6;
const PRAISE = ['Премия: выговор без занесения', 'Премию урезали, но она была', 'Премия полная. Распишись за воздух'];
/** Расчётный листок: ставки за настоящие подвиги отряда. Остаток всегда один и тот же. */
const PAY = { base: 120_000, mob: 150, death: 4_000, pee: 3_000, mock: 1_500, tax: 0.13, hands: 3 };
const rub = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('ru-RU')} ₽`;
const sum = (list: readonly PlayerRow[], key: 'kills' | 'deaths' | 'revived' | 'peed' | 'mocked') => list.reduce((s, p) => s + p[key], 0);

function payslip(players: readonly PlayerRow[]): HTMLElement {
  const rows: [string, number][] = [
    ['Оклад', PAY.base], ['За уволенных мобов', sum(players, 'kills') * PAY.mob], ['Больничные не положены', -sum(players, 'deaths') * PAY.death],
    ['Химчистка ковролина', -sum(players, 'peed') * PAY.pee], ['Моральный вред боссам', -sum(players, 'mocked') * PAY.mock],
  ];
  rows.push(['НДФЛ: налог на добитых', -Math.max(0, Math.round(rows.reduce((s, r) => s + r[1], 0) * PAY.tax))]);
  // Всё, что осталось (или чего не хватило), уходит на директора: на руки всегда выходит трёшка.
  rows.push(['Новый директор взамен отменённого', PAY.hands - rows.reduce((s, r) => s + r[1], 0)]);
  return h('aside', 'dz-pay',
    h('h3', '', 'Расчётный листок'), h('p', 'dz-pay-d', 'за декабрь, ООО «ГигаЧё»'),
    h('dl', '', ...rows.filter(([, v]) => v !== 0).map(([t, v]) => h('div', v < 0 ? 'is-bad' : '', h('dt', '', t), h('dd', '', rub(v))))),
    h('div', 'dz-pay-s', h('span', '', 'На руки'), h('b', '', rub(PAY.hands)), h('small', '', 'и мандарин')),
    h('span', 'dz-pay-x', 'Выдано'));
}

const award = (a: Award, i: number): HTMLElement => {
  if (!HEROES[a.hero]) throw new Error(`UI_HERO_UNKNOWN: награда для неизвестного героя ${a.hero}`);
  const c = h('article', `dz-award t${a.team}`, portrait(a.hero), h('div', '', h('h3', '', a.title), h('b', '', a.name), h('p', '', a.text)), h('span', 'dz-award-i', a.icon));
  c.style.setProperty('--i', String(i));
  return c;
};
const stat = (label: string, value: string, note: string) => h('div', 'dz-fin-n', h('small', '', label), h('b', '', value), h('span', '', note));

export function createFinish(ctx: Ctx) {
  const el = h('div', 'dz-fin'), on = new Flag(el, 'is-on');
  const table = createSquadTable(false), left = new Live(h('b', 'dz-fin-c'));
  let next: StoryLevel | null = null, isOpen = false, pressed = false, last = 0, blocked = () => false;
  /** Успехи до этого прохождения и вместе с ним. */
  let before: StoryProgress = {}, after: StoryProgress = {};
  const goText = new Live(h('span')), go = ctx.snd.button('', 'dz-btn dz-btn-go dz-fin-go', () => leave());
  go.append(h('kbd', 'dz-kbd', 'Enter'), goText.el);

  /** Дальше едет сервер, и всем отрядом; после последнего уровня ехать некуда — только домой. */
  function leave() {
    if (pressed) return;
    if (!next) { ctx.actions.leaveRoom(); return; }
    pressed = true; go.classList.add('is-busy'); goText.set('Едем');
    ctx.actions.advance();
  }
  // Раньше игры: там Enter открыл бы чат.
  addEventListener('keydown', (e) => {
    if (!isOpen || (e.code !== 'Enter' && e.code !== 'NumpadEnter') || blocked()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) { ctx.snd.play('uiClick'); leave(); }
  }, true);

  const timing = (r: Result, level: StoryLevel): HTMLElement => {
    const was = before[level.key], now = after[level.key];
    if (r.took !== undefined) return stat('Время', clock(r.took), !was || r.took < was.best ? 'личный рекорд' : `лучшее ${clock(was.best)}`);
    if (!now) return stat('Время', '—', 'часы украли');
    return !was || now.best < was.best ? stat('Время', clock(now.best), 'личный рекорд') : stat('Лучшее время', clock(now.best), 'сегодня медленнее');
  };
  const body = (r: Result, level: StoryLevel) => {
    const { players } = r;
    const medals = h('div', 'dz-fin-s', ...Array.from({ length: MAX_STARS }, (_, i) => { const s = star(i < r.stars); s.style.setProperty('--i', String(i)); return s; }));
    medals.setAttribute('role', 'img'); medals.setAttribute('aria-label', `Премий: ${r.stars} из ${MAX_STARS}`);
    const praise = PRAISE[Math.min(MAX_STARS, Math.max(1, r.stars)) - 1];
    const card = next ? h('div', 'dz-fin-card', mapArt(level.map.id), h('b', 'dz-fin-stamp', 'Уволен')) : payslip(players);
    table.set(players);
    return [
      h('div', 'dz-fin-l', card, ...(next ? [medals, h('p', 'dz-fin-pr', praise)] : [])),
      h('div', 'dz-fin-m',
        h('header', '', stickerText(next ? 'Босс уволен' : 'Директор отменён', next ? [P.lime, P.yellow] : [P.yellow, P.pink, P.lime], 5), ...(next ? [] : [medals])),
        h('p', 'dz-fin-sub', next ? `Этаж ${level.no}, «${level.title}», ${rank(r.hard).toLowerCase()}` : `«${level.title}» нажали, директора откатили. ${praise}`),
        h('div', 'dz-fin-ns',
          timing(r, level),
          stat('Провалы', String(r.wipes), r.wipes ? 'в отчёт не пишем' : 'ни одного, чудо'),
          stat('Уволено', String(sum(players, 'kills')), 'без пособия'),
          stat('Подняли', String(sum(players, 'revived')), 'своих с пола')),
        table.el,
        h('div', 'dz-awards', ...r.awards.slice(0, MAX_AWARDS).map(award))),
      h('footer', 'dz-fin-f', ...(next
        ? [mapArt(next.map.id), h('div', '', h('p', '', 'Бухгалтерия, говорят, на следующем этаже'), h('b', '', `Дальше: ${next.title}`)), left.el]
        : [speakerFace('clip'), h('div', '', h('p', '', 'Похоже, вы спасли мир за три рубля. Помочь потратить? С Новым годом!'), h('b', '', 'Бухгалтерия — на следующем этаже. Его не построили'))]), go),
    ];
  };

  const count = (n: number) => { if (n !== last) { last = n; left.set(n > 0 ? `через ${n}` : ''); } };

  return {
    el,
    get open() { return isOpen; },
    /** Когда Enter занят другим: открыт чат или пауза. */
    guard(f: () => boolean) { blocked = f; },
    progress(p: StoryProgress) { before = after; after = p; },
    /** Уехать не вышло: кнопка снова живая. */
    retry() { pressed = false; go.classList.remove('is-busy'); goText.set('Ехать сейчас'); },
    show(r: Result | null) {
      isOpen = r !== null; on.set(isOpen);
      if (!r) { el.replaceChildren(); return; }
      const level = levelOf(r.level);
      next = r.next === null ? null : nextLevel(level.key);
      pressed = false; go.classList.remove('is-busy'); goText.set(next ? 'Ехать сейчас' : 'Домой, в меню');
      last = -1; count(Math.max(0, r.seconds));
      el.classList.toggle('is-last', !next);
      el.replaceChildren(h('div', 'dz-fin-in', ...body(r, level)));
    },
    /** Отсчёт до отъезда идёт по часам комнаты. */
    tick(phase: string, secondsLeft: number) { if (isOpen && phase === 'ended') count(Math.max(0, Math.ceil(secondsLeft))); },
  };
}
