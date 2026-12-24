/** Список комнат и создание своей. */
import { TEAMS, TEAM_SIZE } from '../../shared/config';
import { getMap, MAPS } from '../../shared/maps';
import type { MapDef } from '../../shared/maps/types';
import type { RoomRow } from '../contracts';
import type { Ctx } from './context';
import { guardTyping, h, Live, pick, plural, segmented } from './dom';
import { icon } from './icons';
import { mapArt } from './mapart';

const PHASE: Record<string, string> = { waiting: 'Ждут людей', countdown: 'Сейчас начнут', playing: 'Идёт бой', ended: 'Подводят итоги' };
const TITLES = ['Прод упал, все сюда', 'Кто сломал билд', 'Пятница, 18:59, деплой', 'Дейлик на пять минут', 'Ретро с рукоприкладством', 'Это созвон мог быть письмом', 'Комната без тимлида', 'Легаси-бар', 'Уволим слабейшего', 'Контекст закончился', 'Гоняем стажёров', 'Кулер занят'];
const MAX_TITLE = 32;
const FIRST_CHOICE = 'office';

export const BOT_LEVELS = [
  { v: 0, text: 'Стажёр', note: 'Стреляет в стену, зато с горящими глазами.' },
  { v: 1, text: 'Мидл', note: 'Попадает, если его не дёргать созвонами.' },
  { v: 2, text: 'Сеньор', note: 'Молча заходит и закрывает тебя, как тикет.' },
] as const;
const WHO = [
  { v: 'people', icon: 'people', text: 'Только живые', note: 'Ждём хотя бы одного соперника' },
  { v: 'bots', icon: 'bot', text: 'Добавить ботов', note: 'Бой сразу, живые их вытеснят' },
] as const;
export function botNote(level: number): string {
  const l = BOT_LEVELS[level];
  if (!l) throw new Error(`UI_BOT_LEVEL_UNKNOWN: нет уровня ботов ${level}`);
  return l.note;
}

function squad(team: 0 | 1, count: number): HTMLElement {
  const pips = h('span', 'dz-pips');
  for (let i = 0; i < TEAM_SIZE; i++) pips.append(h('i', i < count ? 'on' : ''));
  const el = h('div', `dz-squad t${team}`, h('b', '', `${count}/${TEAM_SIZE}`), pips);
  el.title = `${TEAMS[team].name}: ${count} из ${TEAM_SIZE}`;
  return el;
}

export function roomsView(ctx: Ctx, canGo: () => boolean, toCreate: () => void): { el: HTMLElement; set(rooms: RoomRow[]): void } {
  const list = h('div', 'dz-rooms-list');
  const empty = h('div', 'dz-empty',
    h('div', 'dz-empty-ghost', icon('bot')),
    h('h2', 'dz-h2', 'Комнат нет. Вообще.'),
    h('p', '', 'Либо все работают, либо ты пришёл первым. Первое исключено.'),
    ctx.snd.button('Создать комнату', 'dz-btn dz-btn-go', toCreate));
  const el = h('div', 'dz-rooms', list, empty);
  let sign = '';

  const row = (r: RoomRow): HTMLElement => {
    const phase = PHASE[r.phase];
    if (!phase) throw new Error(`UI_PHASE_UNKNOWN: комната в неизвестной фазе «${r.phase}»`);
    const full = r.clients >= r.maxClients;
    const join = ctx.snd.button(full ? 'Забито' : 'Войти', 'dz-btn dz-btn-join', () => { if (canGo()) ctx.run(join, () => ctx.actions.joinRoom(r.roomId)); });
    join.disabled = full;
    const fight = r.phase === 'playing' || r.phase === 'ended';
    return h('div', `dz-room ph-${r.phase}`, mapArt(r.map),
      h('div', 'dz-room-main', h('b', 'dz-room-t', r.title), h('b', 'dz-room-map', getMap(r.map).name), h('span', 'dz-room-p', r.bots > 0 ? `${phase}, внутри ${plural(r.bots, 'бот', 'бота', 'ботов')}` : `${phase}, без ботов`)),
      h('div', 'dz-room-vs', squad(0, r.teamA), h('span', 'dz-room-score', fight ? r.score : 'против'), squad(1, r.teamB)),
      join);
  };
  return {
    el,
    set(rooms) {
      // Лобби присылает список часто; перерисовка без причины сбивала бы наведение и фокус.
      const next = JSON.stringify(rooms);
      if (next === sign) return;
      sign = next;
      list.replaceChildren(...rooms.map(row));
      el.classList.toggle('is-empty', rooms.length === 0);
    },
  };
}

/** Описание арены: первая фраза — подпись на карточке, остальное договаривает нейросеть, когда карту выбрали. */
function splitDesc(desc: string): [caption: string, rest: string] {
  const m = /^(.+?[.!?…])\s+(.+)$/s.exec(desc);
  return m ? [m[1], m[2]] : [desc, desc];
}
/** Открытки с аренами: картинка, название-наклейка, подпись. */
function mapPicker(ctx: Ctx, value: string, onPick: (map: MapDef) => void): HTMLElement {
  const el = h('div', 'dz-maps');
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Карта');
  const cards = Object.values(MAPS).map((m) => {
    const b = ctx.snd.button('', 'dz-map', () => { set(m.id); onPick(m); });
    b.setAttribute('role', 'radio'); b.title = m.desc;
    b.append(mapArt(m.id), h('b', 'dz-map-n', m.name), h('small', 'dz-map-d', splitDesc(m.desc)[0]));
    el.append(b);
    return { id: m.id, b };
  });
  const set = (id: string) => { for (const c of cards) c.b.setAttribute('aria-checked', String(c.id === id)); };
  set(getMap(value).id);
  return el;
}

/** go — главная кнопка вкладки: меню ставит её на место «В бой». */
export function createView(ctx: Ctx, canGo: () => boolean, speak: (text: string) => void): { el: HTMLElement; go: HTMLButtonElement; focus(): void } {
  const title = h('input', 'dz-input');
  Object.assign(title, { type: 'text', maxLength: MAX_TITLE, value: pick(TITLES), autocomplete: 'off', spellcheck: false });
  guardTyping(title);
  // Упрёк ложится внутрь пустого поля: отдельная строка сдвинула бы весь экран.
  const warn = h('span', 'dz-create-w');
  warn.setAttribute('role', 'alert');
  const setWarn = (text: string) => { warn.textContent = text; title.setAttribute('aria-invalid', String(text !== '')); };
  title.addEventListener('input', () => setWarn(''));
  const dice = ctx.snd.button('', 'dz-btn dz-btn-ico', () => { title.value = pick(TITLES.filter((t) => t !== title.value)); setWarn(''); });
  dice.append(icon('dice')); dice.setAttribute('aria-label', 'Придумать другое название');

  let map = FIRST_CHOICE;
  const maps = mapPicker(ctx, map, (m) => { map = m.id; speak(splitDesc(m.desc)[1]); });

  // Главный вопрос экрана. Каждый раз начинаем с «без ботов»: раньше их включали не глядя.
  let bots = false, level = 1;
  const note = new Live(h('p', 'dz-note'));
  const seg = segmented(ctx.snd, 'Уровень ботов', BOT_LEVELS, level, (v) => { level = v; note.set(botNote(v)); });
  const goText = new Live(h('span'));
  const choose = (on: boolean) => {
    bots = on; seg.el.hidden = !on;
    note.set(on ? botNote(level) : 'Передумаешь — ботов можно включить и в бою: Esc, раздел «Ты хозяин комнаты».');
    goText.set(on ? 'Создать с ботами' : 'Создать без ботов');
  };
  const who = segmented(ctx.snd, 'Кто будет играть', WHO, WHO[0].v, (v) => choose(v === 'bots'));
  [...who.el.children].forEach((b, i) => { b.prepend(icon(WHO[i].icon, 'dz-who-i')); b.append(h('small', '', WHO[i].note)); });

  const go = ctx.snd.button('', 'dz-btn dz-btn-play dz-btn-make', () => {
    const t = title.value.trim();
    if (!t) { title.value = ''; setWarn('Без названия никто не зайдёт. Напиши хоть что-нибудь'); title.focus(); return; }
    if (canGo()) ctx.run(go, () => ctx.actions.createRoom({ title: t, map, bots, botLevel: level }));
  });
  go.append(goText.el);
  choose(false);
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });

  return {
    el: h('div', 'dz-create',
      h('label', 'dz-create-r', h('span', 'dz-field-l', 'Название комнаты'), h('span', 'dz-field-r', title, warn, dice)),
      maps,
      h('section', 'dz-create-r dz-who', h('h2', 'dz-h2', 'С кем играем?'), who.el, h('div', 'dz-create-lv', seg.el, note.el))),
    go,
    focus: () => { who.set('people'); choose(false); title.select(); },
  };
}
