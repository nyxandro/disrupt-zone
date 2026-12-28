/** Приборы прохождения: цель, босс, отряд, джетпак, ранение. Вызывается каждый кадр, DOM трогает по делу. */
import { DOWN, SQUAD_SIZE, TICK_RATE } from '../../shared/config';
import type { StoryHud } from '../story/contracts';
import { clock, Flag, h, Live, Mover, plural, reducedMotion } from './dom';
import { icon } from './icons';
import { createMarks, createPrompt } from './marks';
import { portrait } from './portraits';
import { micBadge } from './voices';

const DOWN_SEC = DOWN.ticks / TICK_RATE;
/** Сколько висит «дальше начнём отсюда» и подсказка о тросах; тросы объясняем только первые разы. */
const SAVED_MS = 4200, RIDE_MS = 5000, RIDE_TIMES = 3;
const width = (v: number) => `scaleX(${v})`;
/** Перезапустить анимацию появления. */
const again = (e: HTMLElement, cls: string) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };

/** Кусочки пути: пройденные, текущий и что впереди. Счёт отрезков у сервера с нуля. */
export const sectionTrack = (section: number, sections: number): HTMLElement[] => Array.from({ length: sections }, (_, i) => h('i', i < section ? 'on' : i === section ? 'on now' : ''));

function goalBox() {
  const track = h('span', 'dz-track'), sec = new Live(h('span')), wipes = new Live(h('b')), wipeBox = h('span', 'dz-goal-w', icon('skull'), wipes.el);
  const top = h('div', 'dz-goal-s', sec.el, track, wipeBox);
  const text = new Live(h('b', 'dz-goal-t')), hint = new Live(h('p', 'dz-goal-h')), left = new Live(h('b', 'dz-goal-l'));
  const fill = h('i'), count = new Live(h('b')), progress = h('div', 'dz-goal-c', h('div', 'dz-goal-b', fill), count.el);
  const plate = h('div', 'dz-goal-p', h('div', 'dz-goal-r', text.el, left.el), hint.el, progress);
  const saved = h('div', 'dz-saved', icon('save'), h('span', '', 'Сохранились. Умирать можно отсюда'));
  const el = h('section', 'dz-goal', top, plate, saved);
  const move = new Mover(fill, 0.01, width);
  const on = new Flag(plate, 'is-on'), timed = new Flag(left.el, 'is-on'), late = new Flag(left.el, 'is-late'), counted = new Flag(progress, 'is-on');
  const tracked = new Flag(top, 'is-on'), failed = new Flag(wipeBox, 'is-on'), told = new Flag(saved, 'is-on');
  let goal = '', section = -1, sections = -1, savedOff = 0, have = -1;
  return {
    el,
    reset() { goal = ''; section = sections = -1; savedOff = 0; },
    update(s: StoryHud, now: number) {
      tracked.set(s.sections > 0);
      if (s.section !== section || s.sections !== sections) {
        // Первый отрезок и вход посреди игры — не новость, новость только продвижение.
        if (section >= 0 && s.section > section) savedOff = now + SAVED_MS;
        section = s.section; sections = s.sections;
        sec.set(`Отрезок ${section + 1}/${sections}`);
        track.replaceChildren(...sectionTrack(section, sections));
      }
      told.set(now < savedOff);
      failed.set(s.wipes > 0);
      if (s.wipes > 0) wipes.set(s.wipes);
      on.set(s.goal !== '');
      if (s.goal !== goal) { goal = s.goal; have = -1; if (goal) again(plate, 'is-new'); }
      text.set(s.goal); hint.set(s.hint);
      counted.set(s.need > 0);
      if (s.need > 0) {
        if (s.have !== have) { if (have >= 0 && s.have > have) again(count.el, 'is-hop'); have = s.have; }
        count.set(`${s.have}/${s.need}`); move.set(Math.min(1, s.have / s.need));
      }
      timed.set(s.left >= 0);
      if (s.left >= 0) { left.num(Math.ceil(s.left), clock); late.set(s.left <= 10); }
    },
  };
}

function bossBar() {
  const name = new Live(h('b', 'dz-boss-n')), title = new Live(h('span', 'dz-boss-t')), state = new Live(h('span', 'dz-boss-s'));
  const ghost = h('i', 'dz-boss-g'), hp = h('i', 'dz-boss-h');
  const bar = h('div', 'dz-boss-b', ghost, hp, h('i', 'dz-boss-x'));
  const el = h('section', 'dz-boss', h('header', '', name.el, title.el), bar, state.el);
  const move = new Mover(hp, 0.004, width), trail = new Mover(ghost, 0.004, width);
  const on = new Flag(el, 'is-on'), shield = new Flag(el, 'is-shield'), open = new Flag(el, 'is-open'), weak = new Flag(el, 'is-weak');
  let last = 0, jolt: Animation | null = null;
  return {
    el,
    update(b: StoryHud['boss']) {
      on.set(b !== null);
      if (!b) { last = 0; return; }
      name.set(b.name); title.set(b.title);
      const k = Math.min(1, Math.max(0, b.hp));
      // Урон идёт потоком: новый толчок только после прежнего, и без пересчёта вёрстки.
      if (k < last - 0.002 && jolt?.playState !== 'running' && !reducedMotion()) jolt = bar.animate([{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 0' }], 150);
      last = k;
      move.set(k); trail.set(k);
      shield.set(b.shield); open.set(b.open && !b.shield); weak.set(k <= 0.25);
      state.set(b.shield ? 'Щит. Пули отскакивают, думай' : b.open ? 'Открылся! Лупи туда' : '');
    },
  };
}

class Mate {
  private readonly face = h('div', 'dz-mate-f');
  private readonly name = new Live(h('b', 'dz-mate-n'));
  private readonly note = new Live(h('span', 'dz-mate-t'));
  private readonly fill = h('i');
  private readonly mic = micBadge();
  readonly el = h('div', 'dz-mate', h('div', 'dz-mate-p', this.face, this.mic.el), h('div', 'dz-mate-m', h('div', 'dz-mate-r', this.name.el, icon('bot', 'dz-mate-bot')), h('div', 'dz-mate-hp', this.fill), this.note.el));
  private readonly on = new Flag(this.el, 'is-on');
  private readonly bot = new Flag(this.el, 'is-bot');
  private readonly low = new Flag(this.el, 'is-low');
  private readonly down = new Flag(this.el, 'is-down');
  private readonly help = new Flag(this.el, 'is-help');
  private readonly dead = new Flag(this.el, 'is-dead');
  private readonly move = new Mover(this.fill, 0.02, width);
  private hero = -1;
  set(m: StoryHud['squad'][number] | undefined): void {
    this.on.set(!!m);
    if (!m) return;
    if (m.hero !== this.hero) { this.hero = m.hero; this.face.replaceChildren(portrait(m.hero)); }
    this.name.set(m.name); this.bot.set(m.bot); this.mic.set(m.voice);
    const lies = m.alive && m.down >= 0, helped = lies && m.help > 0;
    this.dead.set(!m.alive); this.down.set(lies); this.help.set(helped);
    this.low.set(m.alive && !lies && m.hp <= 30);
    this.move.set(!m.alive ? 0 : helped ? m.help : lies ? m.down : Math.min(1, m.hp / 100));
    if (helped) this.note.set('Поднимают');
    else if (lies) this.note.num(Math.ceil(m.down * DOWN_SEC), (s) => `Лежит, ещё ${s} с`);
    else this.note.set(m.alive ? '' : 'Выбыл');
  }
}

function downBox() {
  const head = new Live(h('b', 'dz-down-h')), n = new Live(h('b', 'dz-down-n')), text = new Live(h('p', 'dz-down-t')), fill = h('i');
  const el = h('section', 'dz-down', h('div', 'dz-down-r', head.el, n.el), h('div', 'dz-down-b', fill), text.el);
  const on = new Flag(el, 'is-on'), help = new Flag(el, 'is-help'), move = new Mover(fill, 0.005, width);
  return {
    el,
    update(s: StoryHud) {
      on.set(s.down >= 0);
      if (s.down < 0) return;
      let up = 0, others = 0;
      for (const m of s.squad) if (m.self) up = m.help; else if (m.alive && m.down < 0) others++;
      n.num(Math.ceil(s.down * DOWN_SEC), String);
      head.set(up > 0 ? 'Держись!' : 'Ты ранен');
      help.set(up > 0); move.set(up > 0 ? up : s.down);
      text.set(up > 0 ? 'Тебя поднимают. Не дёргайся' : others ? 'Ползи к своим, пусть поднимут. Оружие выпало, но струя при тебе: F' : 'Помочь некому. Ползи красиво');
    },
  };
}

function jetBar() {
  const fill = h('i'), el = h('div', 'dz-jet', icon('flame'), h('div', 'dz-jet-b', fill));
  el.setAttribute('aria-label', 'Топливо джетпака');
  const on = new Flag(el, 'is-on'), low = new Flag(el, 'is-low'), full = new Flag(el, 'is-full'), move = new Mover(fill, 0.01, (v) => `scaleY(${v})`);
  return {
    el,
    update(k: number) {
      on.set(k >= 0);
      if (k < 0) return;
      low.set(k <= 0.25); full.set(k >= 1); move.set(k);
    },
  };
}

export function createStoryHud() {
  const goal = goalBox(), boss = bossBar(), down = downBox(), jet = jetBar(), marks = createMarks(), prompt = createPrompt();
  const mates = Array.from({ length: SQUAD_SIZE }, () => new Mate());
  const tip = new Live(h('div', 'dz-tip')), tipOn = new Flag(tip.el, 'is-on');
  const el = h('div', 'dz-sh', marks.el, h('div', 'dz-sh-l', goal.el, h('div', 'dz-mates', ...mates.map((m) => m.el))), boss.el, jet.el, prompt.el, tip.el, down.el);
  const on = new Flag(el, 'is-on');
  let rides = 0, riding = false, rideOff = 0;
  return {
    el,
    update(s: StoryHud | null, now: number) {
      if (on.set(s !== null) && s === null) { goal.reset(); marks.clear(); }
      if (!s) return;
      goal.update(s, now); boss.update(s.boss); down.update(s); jet.update(s.jet);
      let i = 0;
      // Себя видно внизу слева, здесь только свои.
      for (const m of s.squad) if (!m.self && i < mates.length) mates[i++].set(m);
      while (i < mates.length) mates[i++].set(undefined);
      marks.update(s.marks);
      prompt.update(s.down >= 0 ? null : s.prompt);
      if (s.riding !== riding) { riding = s.riding; if (riding && ++rides <= RIDE_TIMES) rideOff = now + RIDE_MS; }
      const ride = riding && now < rideOff;
      tipOn.set(s.down < 0 && (s.carrying || ride));
      if (s.carrying) tip.set('Руки заняты: ни стрелять, ни бегать'); else if (ride) tip.set('Пробел — соскочить, Shift — быстрее, S — тормозить');
    },
  };
}
export const wipeText = (n: number): string => (n === 0 ? 'Без единого провала' : `Отряд полёг ${plural(n, 'раз', 'раза', 'раз')}`);
