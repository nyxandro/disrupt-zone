/** Реплики рассказчиков внизу экрана и чёрные полосы с именем босса. */
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import { PALETTE as P } from '../gfx/kit';
import type { UI } from '../contracts';
import { Flag, h, Live, reducedMotion } from './dom';
import { measure, stickerText } from './letters';
import { speakerFace } from './speakers';

/** Текст допечатывается к этой доле реплики, но не медленнее стольких знаков в секунду. */
const TYPE_PART = 0.6, MIN_CPS = 28;

export function createDialog() {
  const face = h('div', 'dz-dlg-f'), name = new Live(h('b', 'dz-dlg-n')), typed = h('span'), rest = h('span', 'dz-dlg-x');
  const line = h('p', 'dz-dlg-t', typed, rest);
  const el = h('section', 'dz-dlg', face, h('div', 'dz-dlg-m', name.el, line));
  el.setAttribute('role', 'log');
  const on = new Flag(el, 'is-on'), busy = new Flag(el, 'is-typing');
  let who: SpeakerKey | null = null, text = '', from = 0, cps = 0, shown = 0, hide = 0, frame = 0;
  const step = (now: number) => {
    const n = Math.min(text.length, Math.floor(((now - from) / 1000) * cps));
    if (n !== shown) { shown = n; typed.textContent = text.slice(0, n); rest.textContent = text.slice(n); }
    if (n < text.length) frame = requestAnimationFrame(step); else busy.set(false);
  };
  const clear = () => { clearTimeout(hide); cancelAnimationFrame(frame); on.set(false); busy.set(false); };
  return {
    el, clear,
    say(key: SpeakerKey, line: string, seconds: number) {
      clear();
      if (key !== who) { who = key; face.replaceChildren(speakerFace(key)); name.set(SPEAKERS[key].name); el.style.setProperty('--c', SPEAKERS[key].color); }
      text = line; shown = 0;
      // Невидимый остаток строки сразу занимает место: карточка не растёт по буквам.
      typed.textContent = ''; rest.textContent = text;
      void el.offsetWidth; on.set(true);
      if (reducedMotion()) { typed.textContent = text; rest.textContent = ''; } else {
        busy.set(true);
        from = performance.now(); cps = Math.max(MIN_CPS, text.length / Math.max(0.3, seconds * TYPE_PART));
        frame = requestAnimationFrame(step);
      }
      hide = window.setTimeout(() => on.set(false), seconds * 1000 + 500);
    },
  };
}

/** Самая широкая надпись и самый крупный кегль, в единицах --u. */
const TITLE_W = 1120, TITLE_MAX = 118;
export function createCinema() {
  const title = h('div', 'dz-cin-t');
  const el = h('div', 'dz-cin', h('i', 'dz-cin-a'), h('i', 'dz-cin-b'), title);
  const on = new Flag(el, 'is-on');
  return {
    el,
    show(o: Parameters<UI['cinema']>[0]) {
      on.set(o !== null);
      if (!o?.title) { title.replaceChildren(); return; }
      const letters = stickerText(o.title, [P.yellow], 4);
      letters.style.fontSize = `calc(var(--u) * ${Math.min(TITLE_MAX, TITLE_W / measure(o.title)).toFixed(1)})`;
      title.replaceChildren(letters, ...(o.sub ? [h('p', '', o.sub)] : []));
    },
  };
}
