/** Экран смерти и итоги боя. */
import { HEROES } from '../../shared/heroes';
import { TEAMS } from '../../shared/config';
import { CAUSE } from '../../shared/weapons';
import { PALETTE as P } from '../gfx/kit';
import type { UI } from '../contracts';
import { Flag, h, Live } from './dom';
import { weaponIcon } from './icons';
import { stickerText } from './letters';
import { portrait } from './portraits';
import { createTable } from './scoreboard';

/** Заголовок и чем именно. Индекс — причина смерти. */
const VERDICT: Record<number, readonly [string, string]> = {
  0: ['Токены кончились', 'Расстрелян из токеномёта'],
  1: ['Заглючен насмерть', 'Поверил галлюциногену'],
  2: ['Отрендерен', 'Прожарен рельсой RTX 9090'],
  3: ['Сгенерирован в фарш', 'Диффузор дорисовал лишнее'],
  4: ['Смыт', 'Утоплен боевым кулером'],
  5: ['Клавой по зубам', 'Синие свитчи, сочный отклик'],
  6: ['Забанен лошадью', 'Подкова в лоб, апелляция съедена'],
  [CAUSE.PEE]: ['Обоссан насмерть', 'Да, так тоже можно умереть'],
  [CAUSE.MUG]: ['Кружкой по ебалу', 'Кофе был ещё горячий'],
  [CAUSE.CAPTCHA]: ['Не прошёл капчу', 'Светофор был в другом квадрате'],
  [CAUSE.FALL]: ['Проебал пол', 'Гравитация снова победила'],
  [CAUSE.SELF]: ['Сам себя уволил', 'По собственному желанию'],
  [CAUSE.MOB]: ['Сокращён', 'Корпорация благодарит за вклад'],
};

export function createDeath() {
  const el = h('div', 'dz-death');
  const on = new Flag(el, 'is-on');
  const left = new Live(h('b', 'dz-death-n'));
  return {
    el,
    /** me — собственный ник: взрыв под ноги тоже считается самоубийством. */
    show(e: Parameters<UI['death']>[0], me: string) {
      on.set(e !== null);
      if (!e) { el.replaceChildren(); return; }
      const v = VERDICT[e.weapon];
      if (!v) throw new Error(`UI_WEAPON_UNKNOWN: нет текста для причины смерти ${e.weapon}`);
      const self = e.weapon === CAUSE.FALL || e.weapon === CAUSE.SELF || e.killer === '' || e.killer === me;
      el.replaceChildren(
        stickerText(v[0], [P.pink], 6, v[0].length > 14 ? 'is-m' : 'is-l'),
        h('div', 'dz-death-c',
          portrait(e.hero, 'dz-death-f'),
          h('div', 'dz-death-m',
            h('p', 'dz-death-by', self ? 'Виноват только ты' : e.weapon === CAUSE.MOB ? 'Жалобы сюда:' : 'Тебя убил', self ? null : h('b', '', ` ${e.killer}`)),
            h('p', 'dz-death-w', weaponIcon(e.weapon), v[1]),
            e.line ? h('q', 'dz-death-q', e.line) : null),
          h('div', 'dz-death-t', h('span', '', 'Обратно через'), left.el)));
    },
    tick(respawnIn: number) { left.num(Math.max(0, Math.ceil(respawnIn)), String); },
  };
}

export function createResults() {
  const el = h('div', 'dz-results');
  const on = new Flag(el, 'is-on');
  const next = new Live(h('p', 'dz-res-next'));
  const table = createTable();
  return {
    el,
    get open() { return el.classList.contains('is-on'); },
    show(r: Parameters<UI['results']>[0]) {
      on.set(r !== null);
      if (!r) { el.replaceChildren(); return; }
      const draw = r.winner !== 0 && r.winner !== 1, won = r.winner === r.myTeam;
      table.set(r.players, r.scoreA, r.scoreB);
      el.replaceChildren(h('div', 'dz-res-in',
        h('header', 'dz-res-h',
          stickerText(draw ? 'Ничья' : won ? 'Победа' : 'Проебали', draw ? [P.ink, P.yellow] : won ? [P.lime, P.yellow] : [P.pink, P.ink], 6, 'is-l'),
          h('div', 'dz-res-s', h('b', 't0', String(r.scoreA)), h('span', '', ':'), h('b', 't1', String(r.scoreB)),
            h('p', '', draw ? 'Обе команды одинаково бесполезны.' : `${TEAMS[r.winner].name} забрали бой. ${TEAMS[r.winner].motto}.`))),
        h('div', 'dz-res-b',
          h('div', 'dz-awards', ...r.awards.slice(0, 6).map((a, i) => {
            if (!HEROES[a.hero]) throw new Error(`UI_HERO_UNKNOWN: награда для неизвестного героя ${a.hero}`);
            const c = h('article', `dz-award t${a.team}`, portrait(a.hero), h('div', '', h('h3', '', a.title), h('b', '', a.name), h('p', '', a.text)), h('span', 'dz-award-i', a.icon));
            c.style.setProperty('--i', String(i));
            return c;
          })),
          table.el),
        next.el));
    },
    tick(phase: string, secondsLeft: number) { if (phase === 'ended') next.num(Math.max(0, Math.ceil(secondsLeft)), (n) => (n > 0 ? `Следующий бой через ${n}` : 'Собираем следующий бой')); },
  };
}
