/** «Что нового»: кнопка с номером версии в меню и окно со списком изменений. После обновления открывается само, один раз. */
import { RELEASES, VERSION } from '../changelog';
import type { Ctx } from './context';
import { Flag, h } from './dom';
import { weaponIcon } from './icons';

export function createNews(ctx: Ctx) {
  const list = RELEASES.map((r) => {
    const fresh = h('span', 'dz-news-new', 'новое');
    const el = h('section', 'dz-news-r',
      h('header', 'dz-news-h', h('b', 'dz-news-v', r.version), h('h3', 'dz-h2', r.title), fresh, h('span', 'dz-news-d', r.date)),
      h('ul', 'dz-news-l', ...r.news.map((n) => h('li', n.weapon === undefined ? '' : 'has-icon', n.weapon === undefined ? null : weaponIcon(n.weapon), h('div', '', h('b', '', n.what), h('p', '', n.text))))));
    return { version: r.version, el, fresh };
  });
  const close = ctx.snd.button('Понятно', 'dz-btn dz-btn-go', () => open(false), 'uiBack');
  const box = h('div', 'dz-news-box', h('h2', 'dz-news-t', 'Что нового'), h('div', 'dz-news-s', ...list.map((x) => x.el)), h('footer', 'dz-news-f', close));
  const el = h('div', 'dz-news', box), on = new Flag(el, 'is-on');
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Что нового');
  const button = ctx.snd.button('Что нового', 'dz-btn dz-btn-win dz-news-b', () => open(true));
  button.append(h('span', 'dz-news-n', VERSION));
  const unread = new Flag(button, 'is-new');
  let shown = false;

  el.addEventListener('click', (e) => { if (e.target === el) open(false); });
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); open(false); } };
  function open(next: boolean) {
    if (next === shown) return;
    shown = next; on.set(next);
    if (next) { addEventListener('keydown', esc); close.focus({ preventScroll: true }); } else { removeEventListener('keydown', esc); close.blur(); }
    // Прочитанным считаем, когда закрыли: до этого человек мог и не увидеть окно под загрузкой.
    if (!next) { unread.set(false); ctx.actions.readNews(VERSION); }
  }

  return {
    el, button,
    /** seen — последняя версия, про которую игрок уже читал; пусто — играл ещё до того, как версии появились. */
    set(seen: string) {
      const n = RELEASES.findIndex((r) => r.version === seen), fresh = n < 0 ? 1 : n;
      list.forEach((x, i) => { x.fresh.hidden = i >= fresh; });
      unread.set(fresh > 0);
      if (fresh > 0) open(true);
    },
    close() { if (shown) open(false); },
  };
}
