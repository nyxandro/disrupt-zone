/** Таблица счёта: по Tab в бою и в итогах. Строки переиспользуются, ячейки меняются только при новых значениях. */
import { TEAMS, TEAM_SIZE } from '../../shared/config';
import type { PlayerRow } from '../contracts';
import { Flag, h, Live } from './dom';
import { icon } from './icons';
import { portrait } from './portraits';

const COLS: readonly { key: 'kills' | 'deaths' | 'assists' | 'peed' | 'mocked' | 'damage' | 'ping'; text: string }[] = [
  { key: 'kills', text: 'Убил' }, { key: 'deaths', text: 'Помер' }, { key: 'assists', text: 'Помог' },
  { key: 'peed', text: 'Обоссал' }, { key: 'mocked', text: 'Осмеял' }, { key: 'damage', text: 'Урон' }, { key: 'ping', text: 'Пинг' },
];

class Row {
  private readonly face = h('span', 'dz-tb-f');
  private readonly name = new Live(h('b', 'dz-tb-n'));
  private readonly cells = COLS.map(() => new Live(h('td')));
  private readonly note = new Live(h('span', 'dz-tb-e'));
  readonly el = h('tr', '', h('td', 'dz-tb-who', h('div', '', this.face, this.name.el, icon('crown', 'dz-tb-host'), icon('bot', 'dz-tb-bot'), icon('skull', 'dz-tb-dead'), this.note.el)), ...this.cells.map((c) => c.el));
  private readonly flags = { self: new Flag(this.el, 'is-self'), bot: new Flag(this.el, 'is-bot'), host: new Flag(this.el, 'is-host'), dead: new Flag(this.el, 'is-dead'), empty: new Flag(this.el, 'is-empty') };
  private hero = -1;
  set(p: PlayerRow | undefined): void {
    this.flags.empty.set(!p);
    if (!p) {
      this.name.set(''); this.note.set('Свободная касса'); this.face.replaceChildren(); this.hero = -1;
      for (const c of this.cells) c.set('');
      for (const k of ['self', 'bot', 'host', 'dead'] as const) this.flags[k].set(false);
      return;
    }
    this.note.set('');
    if (p.hero !== this.hero) { this.hero = p.hero; this.face.replaceChildren(portrait(p.hero)); }
    this.name.set(p.name);
    COLS.forEach((c, i) => this.cells[i].set(c.key === 'ping' && p.bot ? 'бот' : Math.round(p[c.key])));
    this.flags.self.set(p.self); this.flags.bot.set(p.bot); this.flags.host.set(p.host); this.flags.dead.set(!p.alive);
  }
}

export function createTable() {
  const teams = TEAMS.map((t) => {
    const score = new Live(h('b', 'dz-tb-s'));
    const rows = Array.from({ length: TEAM_SIZE }, () => new Row());
    const el = h('table', `dz-tb t${t.id}`,
      h('thead', '', h('tr', '', h('th', 'dz-tb-h', h('div', '', score.el, h('span', 'dz-tb-t', t.name), h('small', '', t.motto))), ...COLS.map((c) => { const th = h('th', '', c.text); th.scope = 'col'; return th; }))),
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

export function createScoreboard() {
  const table = createTable();
  const title = new Live(h('h2', 'dz-h2'));
  const el = h('div', 'dz-board', h('div', 'dz-board-in', h('header', '', title.el, h('p', 'dz-note', 'Командный дедматч. Эффективность сотрудников за текущий квартал')), table.el));
  const open = new Flag(el, 'is-on');
  let isOpen = false, at = -Infinity;
  return {
    el,
    open(on: boolean) { isOpen = on; open.set(on); at = -Infinity; },
    update(f: { players: PlayerRow[]; scoreA: number; scoreB: number; roomTitle: string }, now: number) {
      if (!isOpen || now - at < 200) return;
      at = now;
      title.set(f.roomTitle);
      table.set(f.players, f.scoreA, f.scoreB);
    },
  };
}
