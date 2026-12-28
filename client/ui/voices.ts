/** Живой голос на экране: значок у говорящего, список «в эфире» и «Ты в эфире» для себя. Вызывается каждый кадр, DOM трогает по делу. */
import type { VoiceHud } from '../contracts';
import { Flag, h, Live, Mover } from './dom';
import { icon } from './icons';
import { portrait } from './portraits';

/** Больше в списке не показываем: остальные — строкой «и ещё 2». */
const SHOWN = 4;
/** Столько секунд тишины терпим, прежде чем сказать, что микрофон ничего не ловит. */
const SILENT_SEC = 2;
/** Сервер подтверждает эфир пять раз в секунду: столько без подтверждений — это уже не задержка, мс. */
const LOST_MS = 1500;
const more = (n: number) => (n > 0 ? `и ещё ${n}` : '');

/** Значок говорящего, один и тот же над головой, в списке и на портрете отряда: виден, пока человек в эфире, и пульсирует от громкости. */
export function micBadge() {
  const el = h('span', 'dz-mic', icon('mic'));
  const on = new Flag(el, 'is-on'), pulse = new Mover(el, 0.04, (v) => `scale(${v.toFixed(2)})`);
  return {
    el,
    /** Громкость 0..1; undefined — молчит. */
    set(level: number | undefined) {
      on.set(level !== undefined);
      if (level !== undefined) pulse.set(0.85 + level * 0.5);
    },
  };
}

class Row {
  private readonly face = h('div', 'dz-air-f');
  private readonly mic = micBadge();
  private readonly name = new Live(h('b'));
  readonly el = h('div', 'dz-air-r', h('div', 'dz-air-p', this.face, this.mic.el), this.name.el);
  private readonly on = new Flag(this.el, 'is-on');
  private hero = -1; private team = -1;
  set(t: VoiceHud['talkers'][number] | undefined): void {
    this.on.set(!!t); this.mic.set(t?.level);
    if (!t) return;
    if (t.hero !== this.hero) { this.hero = t.hero; this.face.replaceChildren(portrait(t.hero)); }
    if (t.team !== this.team) { this.team = t.team; this.name.el.className = `n${t.team}`; }
    this.name.set(t.name);
  }
}

export function createVoices() {
  const rows = Array.from({ length: SHOWN }, () => new Row()), rest = new Live(h('p', 'dz-air-n'));
  const list = h('section', 'dz-air', ...rows.map((r) => r.el), rest.el);
  list.setAttribute('aria-label', 'Сейчас в эфире');

  const text = new Live(h('b')), fill = h('i');
  const mine = h('div', 'dz-onair', icon('mic'), text.el, h('span', 'dz-vu', fill));
  const on = new Flag(mine, 'is-on'), bad = new Flag(mine, 'is-bad'), move = new Mover(fill, 0.04, (v) => `scaleX(${v})`);
  const el = h('div', 'dz-voices', list, mine);
  let heardAt = 0;
  return {
    el,
    update({ talkers, self }: VoiceHud, now: number) {
      rows.forEach((r, i) => r.set(talkers[i]));
      rest.num(talkers.length - SHOWN, more);

      // Отсчёт — от последнего подтверждения, а в начале фразы — от её начала.
      if (on.set(self.onAir) || self.heard) heardAt = now;
      if (!self.onAir) return;
      const mute = self.silent >= SILENT_SEC, lost = now - heardAt > LOST_MS;
      bad.set(mute || lost);
      text.set(mute ? 'Тебя не слышно, проверь микрофон' : lost ? 'Связь не тянет, тебя не слышно' : 'Ты в эфире');
      move.set(self.level);
    },
    clear() { for (const r of rows) r.set(undefined); rest.set(''); on.set(false); },
  };
}
