/** Главное меню: крышка рабочего ноутбука, обклеенная наклейками. Справа остаётся место для живого героя. */
import { MAX_NAME_LEN } from '../../shared/config';
import { HEROES } from '../../shared/heroes';
import { PALETTE as P } from '../gfx/kit';
import type { RoomRow, StoryProgress, WindowState } from '../contracts';
import type { Ctx } from './context';
import { controlsView } from './controls';
import { guardTyping, h, Live, pick, plural } from './dom';
import { icon } from './icons';
import { stickerText } from './letters';
import { portrait } from './portraits';
import { createView, roomsView } from './rooms';
import { settingsForm } from './settings';
import { speakerFace } from './speakers';
import { HELLO, storyView } from './storymenu';

const MIN_NAME_LEN = 2;
const NICKS = ['Легаси', 'НеМойБаг', 'Токсик', 'ДжунНаПроде', 'Костыль', 'ПивоИРелиз', 'Откат', 'Ctrl+V', 'НеТрогайРаботает', 'Душнила', 'ВчераРаботало', 'Дедлайн'];
/** Нейросеть комментирует выбор: единственный голос меню. */
const TALK = [
  'Илон. Смело. Комнату переименуем, половину команды уволим.',
  'Сэм. Победа будет через две недели. Честное слово.',
  'Валера. Код не читал, правила тоже. Наш человек.',
  'Палыч. Открой окно, пожалуйста: от аптайма пахнет.',
  'Снежана. Если тебя убьют, тебе обязательно перезвонят.',
  'Жопатэ-5. Отличный выбор! Я абсолютно уверен и абсолютно неправ.',
  'Клод. Сначала извинится, потом выстрелит, потом извинится ещё раз.',
  'Кит. Стреляет так же, а стоит шесть копеек.',
];
type MenuTab = 'heroes' | 'story' | 'rooms' | 'create' | 'settings' | 'keys';
const TABS: readonly [MenuTab, string][] = [['heroes', 'Герой'], ['story', 'История'], ['rooms', 'Комнаты'], ['create', 'Создать'], ['settings', 'Настройки'], ['keys', 'Управление']];

/** Карточки героев; используются в меню и на паузе. */
export function heroGrid(ctx: Ctx, onPick: (hero: number) => void, full: boolean): { el: HTMLElement; set(hero: number): void } {
  const el = h('div', full ? 'dz-heroes' : 'dz-heroes dz-heroes-min');
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Герой');
  const cards = HEROES.map((d) => {
    const b = ctx.snd.arm(h('button', 'dz-hero', portrait(d.id)));
    b.type = 'button';
    b.setAttribute('role', 'radio'); b.title = `${d.name}, ${d.title}`;
    if (full) b.append(h('span', 'dz-hero-t', h('b', '', d.name), h('small', '', d.title)));
    else b.setAttribute('aria-label', d.name);
    b.addEventListener('click', () => { set(d.id); onPick(d.id); });
    el.append(b);
    return b;
  });
  let last = -1;
  function set(hero: number) {
    if (hero === last) return;
    if (!HEROES[hero]) throw new Error(`UI_HERO_UNKNOWN: нет героя ${hero}`);
    last = hero;
    cards.forEach((c, i) => c.setAttribute('aria-checked', String(i === hero)));
  }
  return { el, set };
}

export function createMenu(ctx: Ctx, profile: { name: string; hero: number }, news: HTMLElement) {
  const say = new Live(h('p', 'dz-ai-t')), who = new Live(h('span', 'dz-ai-who'));
  const ai = h('div', 'dz-ai', speakerFace('clip', 'dz-ai-f'), who.el, say.el);
  ai.setAttribute('aria-live', 'polite');
  /** На вкладке истории вместо нейросети говорит Скрепыч: там его территория. */
  const speak = (text: string, bad = false, clip = false) => {
    say.set(text); who.set(clip ? 'Скрепыч' : 'Нейросеть');
    ai.classList.toggle('is-bad', bad); ai.classList.toggle('is-clip', clip);
    ai.classList.remove('is-new'); void ai.offsetWidth; ai.classList.add('is-new');
  };

  // Ник.
  const nick = h('input', 'dz-input dz-nick');
  Object.assign(nick, { type: 'text', maxLength: MAX_NAME_LEN, placeholder: 'Как тебя обзывать?', autocomplete: 'off', spellcheck: false, id: 'dz-nick' });
  guardTyping(nick);
  const nickError = (): string | null => {
    const n = nick.value.trim().length;
    if (n === 0) return 'Без ника не пущу. Как тебя потом обсуждать в чате?';
    if (n < MIN_NAME_LEN) return 'Один знак — это не ник, а оценка. Нужно от 2 до 16.';
    return null;
  };
  const commit = () => { profile.name = nick.value.trim(); ctx.actions.setProfile({ ...profile }); };
  nick.addEventListener('input', () => {
    const bad = nickError();
    nick.setAttribute('aria-invalid', String(!!bad));
    if (!bad) { commit(); if (ai.classList.contains('is-bad')) speak('Вот, другое дело. Жми большую жёлтую кнопку.'); }
  });
  const canGo = (): boolean => {
    const bad = nickError();
    if (!bad) return true;
    nick.setAttribute('aria-invalid', 'true');
    speak(bad, true); nick.focus(); ctx.snd.play('dry');
    return false;
  };
  const dice = ctx.snd.button('', 'dz-btn dz-btn-ico', () => { nick.value = pick(NICKS.filter((x) => x !== nick.value)); nick.setAttribute('aria-invalid', 'false'); commit(); });
  dice.append(icon('dice')); dice.setAttribute('aria-label', 'Придумать ник за меня');
  const play = ctx.snd.button('В бой', 'dz-btn dz-btn-play', () => { if (canGo()) ctx.run(play, async () => { if (!await ctx.actions.quickPlay()) offerRoom(); }); });
  play.title = 'Быстрая игра: зайдёт к людям, а если комнат нет — предложит открыть свою';
  const offerRoom = () => { open('create'); speak('Открытых комнат нет. Создай свою и реши: ждём живых или берём ботов?'); };
  nick.addEventListener('keydown', (e) => { if (e.key === 'Enter') (current === 'create' ? create.go : current === 'story' ? story.go : play).click(); });

  // Герои и бейдж справа внизу.
  const bName = new Live(h('b', 'dz-badge-n')), bTitle = new Live(h('span', 'dz-badge-t')), bBio = new Live(h('p', 'dz-badge-b'));
  const badge = h('aside', 'dz-badge', h('i', 'dz-badge-hole'), bName.el, bTitle.el, bBio.el);
  const showHero = (id: number) => { const d = HEROES[id]; bName.set(d.name); bTitle.set(d.title); bBio.set(d.bio); };
  const grid = heroGrid(ctx, (hero) => { profile.hero = hero; showHero(hero); speak(TALK[hero]); ctx.actions.setProfile({ ...profile }); }, true);

  // Вкладки.
  const rooms = roomsView(ctx, canGo, () => open('create'), () => open('story'));
  const create = createView(ctx, canGo, speak);
  const story = storyView(ctx, canGo, (text) => speak(text, false, true));
  const views: Record<MenuTab, HTMLElement> = { heroes: grid.el, story: story.el, rooms: rooms.el, create: create.el, settings: settingsForm(ctx), keys: controlsView() };
  const count = new Live(h('span', 'dz-tab-n'));
  const nav = h('nav', 'dz-tabs');
  nav.setAttribute('role', 'tablist');
  const tabs = new Map<MenuTab, HTMLButtonElement>();
  for (const [id, label] of TABS) {
    const b = ctx.snd.button(label, 'dz-tab', () => open(id));
    b.setAttribute('role', 'tab');
    if (id === 'rooms') b.append(count.el);
    if (id === 'story') b.append(h('span', 'dz-tab-new', 'новое'));
    tabs.set(id, b); nav.append(b);
    views[id].classList.add('dz-view'); views[id].setAttribute('role', 'tabpanel');
  }
  nav.append(story.sum);
  let current: MenuTab | null = null;
  function open(id: MenuTab) {
    if (id === current) return;
    const was = current;
    current = id;
    for (const [k, b] of tabs) { b.setAttribute('aria-selected', String(k === id)); views[k].hidden = k !== id; }
    // Одна главная кнопка на экран: рядом с настройками своей комнаты «В бой» увёл бы в чужую.
    play.hidden = id === 'create' || id === 'story'; create.go.hidden = id !== 'create'; story.go.hidden = id !== 'story';
    // Семи этажам нужна вся ширина: герой с бейджем на это время уходит за крышку.
    el.classList.toggle('is-wide', id === 'story');
    if (id === 'create') create.focus();
    if (id === 'story') { story.fit(); speak(HELLO, false, true); } else if (was === 'story') speak(TALK[profile.hero]);
  }

  // Окно игры: установка и весь экран. Обе кнопки видны, только когда браузер это умеет.
  const setup = ctx.snd.button('Установить игру', 'dz-btn dz-btn-win', () => ctx.run(setup, ctx.actions.install));
  setup.prepend(icon('install'));
  setup.title = 'Своё окно без вкладок и иконка на рабочем столе. Ничего не скачивается';
  const fullText = new Live(h('span')), fullIcons = [icon('full'), icon('shrink')];
  const full = ctx.snd.button('', 'dz-btn dz-btn-win', ctx.actions.toggleFullscreen);
  full.append(...fullIcons, fullText.el);
  setup.hidden = full.hidden = true;

  const people = new Live(h('span', 'dz-inv-t'));
  const nickLabel = h('label', 'dz-composer-l', 'Твой ник');
  nickLabel.htmlFor = 'dz-nick';
  const el = h('div', 'dz-menu',
    h('h1', 'dz-logo',
      stickerText('Disrupt', [P.ink, P.pink, P.ink, P.lime, P.ink, P.violet, P.ink], 7),
      stickerText('Zone', [P.yellow], 5, 'dz-logo-2')),
    h('div', 'dz-lid', nav,
      h('div', 'dz-views', ...Object.values(views)),
      ai,
      h('div', 'dz-composer', h('div', 'dz-composer-n', nickLabel, h('div', 'dz-field-r', nick, dice)), ...story.fields, play, create.go, story.go)),
    badge,
    h('div', 'dz-corner', h('div', 'dz-inv', people.el), h('div', 'dz-win', news, setup, full)));
  open('heroes');
  people.set('Ищу комнаты…');
  count.set('');

  return {
    el, open,
    show() {
      const p = profile;
      nick.value = p.name;
      nick.setAttribute('aria-invalid', 'false');
      grid.set(p.hero); showHero(p.hero);
      speak(p.name ? `С возвращением, ${p.name}. Я всё помню, кроме контекста.` : 'Привет! Я нейросеть этой игры. Напиши ник, и я подберу, кто тебя обоссыт.');
    },
    setWindow(w: WindowState) {
      setup.hidden = !w.canInstall; full.hidden = !w.canFull;
      fullText.set(w.full ? 'В окно' : 'На весь экран');
      fullIcons.forEach((i, n) => i.classList.toggle('is-off', (n === 1) !== w.full));
    },
    setProgress(p: StoryProgress) { story.setProgress(p); },
    setRooms(list: RoomRow[]) {
      rooms.set(list);
      count.set(list.length || '');
      const n = list.reduce((s, r) => s + r.clients, 0);
      people.set(list.length ? `Сейчас не работают: ${plural(n, 'человек', 'человека', 'человек')}` : 'Сейчас все работают. Подозрительно.');
    },
  };
}
