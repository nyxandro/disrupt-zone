/** Таблица счёта: по Tab в бою и в итогах. Строки переиспользуются, ячейки меняются только при новых значениях. */
import { SQUAD_SIZE, TEAMS, TEAM_SIZE } from '../../shared/config';
import type { PlayerRow } from '../contracts';
import type { StoryHud } from '../story/contracts';
import { Flag, h, Live } from './dom';
import { icon } from './icons';
import { storyOf } from './mapart';
import { portrait } from './portraits';
import { wipeText } from './storyhud';

interface Col { key: 'kills' | 'deaths' | 'assists' | 'peed' | 'mocked' | 'damage' | 'revived' | 'ping'; text: string }
const COLS: readonly Col[] = [
  { key: 'kills', text: 'Убил' }, { key: 'deaths', text: 'Помер' }, { key: 'assists', text: 'Помог' },
  { key: 'peed', text: 'Обоссал' }, { key: 'mocked', text: 'Осмеял' }, { key: 'damage', text: 'Урон' }, { key: 'ping', text: 'Пинг' },
];
/** Отряд прохождения: соперников нет, зато есть кого поднимать. */
const SQUAD_COLS: readonly Col[] = [
  { key: 'kills', text: 'Уволил мобов' }, { key: 'revived', text: 'Поднял своих' }, { key: 'damage', text: 'Урон' }, { key: 'deaths', text: 'Помер' },
];
const PING: Col = { key: 'ping', text: 'Пинг' };

class Row {
  private readonly face = h('span', 'dz-tb-f');
  private readonly name = new Live(h('b', 'dz-tb-n'));
  private readonly note = new Live(h('span', 'dz-tb-e'));
  private readonly cells: Live[];
  readonly el: HTMLElement;
  private readonly flags: Record<'self' | 'bot' | 'host' | 'dead' | 'empty', Flag>;
  private hero = -1;
  constructor(private readonly cols: readonly Col[], private readonly vacant: string) {
    this.cells = cols.map(() => new Live(h('td')));
    this.el = h('tr', '', h('td', 'dz-tb-who', h('div', '', this.face, this.name.el, icon('crown', 'dz-tb-host'), icon('bot', 'dz-tb-bot'), icon('skull', 'dz-tb-dead'), this.note.el)), ...this.cells.map((c) => c.el));
    this.flags = { self: new Flag(this.el, 'is-self'), bot: new Flag(this.el, 'is-bot'), host: new Flag(this.el, 'is-host'), dead: new Flag(this.el, 'is-dead'), empty: new Flag(this.el, 'is-empty') };
  }
  set(p: PlayerRow | undefined): void {
    this.flags.empty.set(!p);
    if (!p) {
      this.name.set(''); this.note.set(this.vacant); this.face.replaceChildren(); this.hero = -1;
      for (const c of this.cells) c.set('');
      for (const k of ['self', 'bot', 'host', 'dead'] as const) this.flags[k].set(false);
      return;
    }
    this.note.set('');
    if (p.hero !== this.hero) { this.hero = p.hero; this.face.replaceChildren(portrait(p.hero)); }
    this.name.set(p.name);
    this.cols.forEach((c, i) => this.cells[i].set(c.key === 'ping' && p.bot ? 'бот' : Math.round(p[c.key])));
    this.flags.self.set(p.self); this.flags.bot.set(p.bot); this.flags.host.set(p.host); this.flags.dead.set(!p.alive);
  }
}

const heads = (cols: readonly Col[]) => cols.map((c) => { const th = h('th', '', c.text); th.scope = 'col'; return th; });

export function createTable() {
  const teams = TEAMS.map((t) => {
    const score = new Live(h('b', 'dz-tb-s'));
    const rows = Array.from({ length: TEAM_SIZE }, () => new Row(COLS, 'Свободная касса'));
    const el = h('table', `dz-tb t${t.id}`,
      h('thead', '', h('tr', '', h('th', 'dz-tb-h', h('div', '', score.el, h('span', 'dz-tb-t', t.name), h('small', '', t.motto))), ...heads(COLS))),
      h('tbody', '', ...rows.map((r) => r.el)));
    return { score, rows, el };
  });
  return {
    el: h('div', 'dz-tables', ...teams.map((t) => t.el)),
    set(players: readonly PlayerRow[], scoreA: number, scoreB: number) {
      teams.forEach((t, i) => {
        t.score.set(i === 0 ? scoreA : scoreB);
        const list = players.filter((p) => p.team === i).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || b.damage - a.damage);
        t.rows.forEach((r, k) => r.set(list[k]));
      });
    },
  };
}

/** Таблица отряда: по Tab — с пингом, в итогах уровня он уже никому не нужен. */
export function createSquadTable(ping: boolean) {
  const cols = ping ? [...SQUAD_COLS, PING] : SQUAD_COLS, rows = Array.from({ length: SQUAD_SIZE }, () => new Row(cols, 'Вакансия открыта'));
  const el = h('table', 'dz-tb is-squad t0',
    h('thead', '', h('tr', '', h('th', 'dz-tb-h', h('div', '', h('span', 'dz-tb-t', 'Отряд'), h('small', '', 'Пришли за зарплатой'))), ...heads(cols))),
    h('tbody', '', ...rows.map((r) => r.el)));
  return {
    el,
    set(players: readonly PlayerRow[]) {
      const list = [...players].sort((a, b) => b.damage - a.damage || b.kills - a.kills);
      rows.forEach((r, i) => r.set(list[i]));
    },
  };
}

export function createScoreboard() {
  const table = createTable(), squad = createSquadTable(true);
  const title = new Live(h('h2', 'dz-h2')), note = new Live(h('p', 'dz-note'));
  const el = h('div', 'dz-board', h('div', 'dz-board-in', h('header', '', title.el, note.el), table.el, squad.el));
  const open = new Flag(el, 'is-on');
  let isOpen = false, at = -Infinity, story: StoryHud | null = null;
  return {
    el,
    open(on: boolean) { isOpen = on; open.set(on); at = -Infinity; },
    /** Показания прохождения на этот кадр: для подписи под названием уровня. */
    story(s: StoryHud | null) { story = s; },
    update(f: { players: PlayerRow[]; scoreA: number; scoreB: number; roomTitle: string; map: string }, now: number) {
      if (!isOpen || now - at < 200) return;
      at = now;
      const level = storyOf(f.map);
      table.el.hidden = !!level; squad.el.hidden = !level;
      if (level) {
        title.set(level.title);
        note.set(story ? `Отрезок ${story.section + 1} из ${story.sections}. ${wipeText(story.wipes)}` : f.roomTitle);
        squad.set(f.players);
        return;
      }
      title.set(f.roomTitle); note.set('Командный дедматч. Эффективность сотрудников за текущий квартал');
      table.set(f.players, f.scoreA, f.scoreB);
    },
  };
}
