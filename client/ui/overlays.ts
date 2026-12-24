/** Плашка ошибки и экран загрузки. */
import { PALETTE as P } from '../gfx/kit';
import { Flag, h, Live } from './dom';
import { icon } from './icons';
import { stickerText } from './letters';

const TOAST_MS = 9000, TOAST_MAX = 3;

export function createErrors(click: () => void) {
  const el = h('div', 'dz-errors');
  return {
    el,
    show(code: string, text: string) {
      // Одна и та же беда не должна засыпать экран копиями.
      for (const old of [...el.children]) if ((old as HTMLElement).dataset.code === code) old.remove();
      const close = h('button', 'dz-err-x', icon('close'));
      close.type = 'button'; close.setAttribute('aria-label', 'Закрыть');
      const box = h('div', 'dz-err', h('span', 'dz-err-l', 'Не работает'), h('div', 'dz-err-m', h('p', '', text), h('code', '', code)), close);
      box.dataset.code = code;
      box.setAttribute('role', 'alert');
      const drop = () => { clearTimeout(timer); box.remove(); };
      const timer = window.setTimeout(drop, TOAST_MS);
      close.addEventListener('click', () => { click(); drop(); });
      el.append(box);
      while (el.childElementCount > TOAST_MAX) el.firstElementChild!.remove();
    },
  };
}

const EXCUSES = [
  'Расставляем степлеры по местам',
  'Объясняем ботам, что такое дверь',
  'Наполняем мочевые пузыри',
  'Прогреваем видеокарту о стажёра',
  'Согласовываем бой с эйчаром',
  'Ищем, кто опять занял переговорку',
];

export function createLoading() {
  const text = new Live(h('p', 'dz-load-t')), joke = new Live(h('p', 'dz-load-j'));
  const el = h('div', 'dz-load', stickerText('Грузим', [P.ink, P.yellow, P.ink, P.pink, P.ink, P.lime], 7, 'is-l'), h('div', 'dz-load-b', h('i')), text.el, joke.el);
  const bar = el.querySelector<HTMLElement>('.dz-load-b')!, known = new Flag(bar, 'is-known');
  let shown = -1;
  el.setAttribute('role', 'status');
  const on = new Flag(el, 'is-on');
  let timer = 0, turn = Math.floor(Math.random() * EXCUSES.length);
  const step = () => { joke.set(`${EXCUSES[turn++ % EXCUSES.length]}…`); };
  return {
    el,
    /** Полоса двигается сдвигом: такой переход браузер доигрывает сам, даже когда страница занята стройкой. */
    show(t: string | null, k?: number) {
      if (t !== null) text.set(t);
      known.set(k !== undefined);
      if (k !== undefined && k !== shown) { shown = k; bar.style.setProperty('--k', `${Math.round(k * 100) - 100}%`); }
      if (!on.set(t !== null)) return;
      clearInterval(timer);
      if (t !== null) { step(); timer = window.setInterval(step, 2400); }
    },
  };
}
