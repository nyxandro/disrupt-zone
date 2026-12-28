/** Сборка интерфейса: какие экраны видны и куда идут команды игры. */
import { TEAMS } from '../../shared/config';
import { HORSE_ID } from '../../shared/phrases';
import { PALETTE } from '../gfx/kit';
import type { CreateUI, HudFrame, RoomRow, StoryProgress, UI, WindowState } from '../contracts';
import './base.css';
import './menu.css';
import './storymenu.css';
import './hud.css';
import './screens.css';
import './story.css';
import './finish.css';
import './news.css';
import { createContext, explain } from './context';
import { createCinema, createDialog } from './dialog';
import { Flag, h } from './dom';
import { createDeath, createResults } from './endings';
import { createAnnouncer, createChat, createKillFeed } from './feed';
import { installFont } from './font';
import { createFinish } from './finish';
import { createHud } from './hud';
import { storyOf } from './mapart';
import { createMenu } from './menu';
import { createErrors, createLoading } from './overlays';
import { createPause } from './pause';
import { createNews } from './news';
import { createPlates } from './plates';
import { createScoreboard } from './scoreboard';
import { createStoryHud } from './storyhud';
import { createVoices } from './voices';
import { createWheel } from './wheel';

export const createUI: CreateUI = (root, actions) => {
  installFont();
  const el = h('div', 'dz');
  for (const [k, v] of Object.entries(PALETTE)) el.style.setProperty(`--${k}`, v);
  for (const t of TEAMS) { el.style.setProperty(`--t${t.id}`, t.color); el.style.setProperty(`--t${t.id}d`, t.dark); }

  const errors = createErrors(() => actions.sound('uiBack'));
  const ctx = createContext(actions, errors.show);
  const plates = createPlates(), hud = createHud(ctx), feed = createKillFeed(), chat = createChat(ctx);
  const announcer = createAnnouncer(), wheel = createWheel(ctx), board = createScoreboard();
  const death = createDeath(), results = createResults(), loading = createLoading();
  const story = createStoryHud(), dialog = createDialog(), cinema = createCinema(), finish = createFinish(ctx), news = createNews(ctx), voices = createVoices();
  const game = h('div', 'dz-game', plates.el, story.el, hud.el, cinema.el, feed.el, chat.el, death.el, dialog.el, announcer.el, wheel.el, board.el, results.el, finish.el, voices.el);
  game.hidden = true;
  el.append(game, news.el, loading.el, errors.el);
  root.append(el);
  // Пустые места интерфейса пропускают щелчки к холсту игры.
  root.style.pointerEvents = 'none';
  const waiting = new Flag(game, 'is-waiting'), inStory = new Flag(game, 'is-story'), lying = new Flag(game, 'is-lying'), blind = new Flag(game, 'is-blind');
  let paused = false;
  finish.guard(() => paused || chat.focused || !!game.hidden);

  let menu: ReturnType<typeof createMenu> | null = null;
  let pause: ReturnType<typeof createPause> | null = null;
  let rooms: RoomRow[] | null = null;
  let win: WindowState | null = null;
  let progress: StoryProgress = {};
  /** Один на меню и паузу: и там, и там игрок меняет себя. */
  const profile = { name: '', hero: 0 };

  /** Нажатая кнопка держит фокус, и пробел-прыжок нажал бы её ещё раз. */
  const dropFocus = () => { const a = document.activeElement; if (a instanceof HTMLElement && el.contains(a)) a.blur(); };

  const ui: UI = {
    showMenu(p, settings) {
      ctx.loadSettings(settings);
      profile.name = p.name; profile.hero = p.hero;
      if (!menu) {
        menu = createMenu(ctx, profile, news.button);
        pause = createPause(ctx, (hero) => { profile.hero = hero; actions.setProfile({ ...profile }); });
        game.before(menu.el); game.append(pause.el);
        if (rooms) menu.setRooms(rooms);
        if (win) menu.setWindow(win);
        menu.setProgress(progress);
      }
      menu.show();
      menu.el.hidden = false; game.hidden = true;
      ui.setPaused(false); ui.scoreboard(false); chat.open(false); wheel.open(false);
      death.show(null, ''); results.show(null);
      finish.show(null); story.update(null, 0); dialog.clear(); ui.cinema(null);
      plates.clear(); feed.clear(); chat.clear(); announcer.clear(); voices.clear();
    },
    setRooms(list) { rooms = list; menu?.setRooms(list); },
    setNews: news.set,
    setWindow(w) { win = w; menu?.setWindow(w); },
    showGame() {
      news.close();
      if (menu) menu.el.hidden = true;
      game.hidden = false;
      dialog.clear(); ui.cinema(null);
      dropFocus();
    },
    setPaused(on) {
      if (!pause) throw new Error('UI_SETTINGS_MISSING: пауза доступна только после showMenu, оттуда приходят настройки');
      paused = on;
      pause.open(on);
      if (on) { chat.open(false); wheel.open(false); ui.scoreboard(false); }
      // Поле чата трогать нельзя: мышь отпускается как раз ради него.
      else if (!chat.focused) dropFocus();
      game.classList.toggle('is-paused', on);
    },
    hud(f: HudFrame) {
      const now = performance.now();
      waiting.set(f.phase === 'waiting'); inStory.set(storyOf(f.map) !== null); blind.set(f.blind > 0);
      hud.update(f, now);
      board.update(f, now);
      pause?.update(f);
      if (!f.alive) death.tick(f.respawnIn);
      results.tick(f.phase, f.secondsLeft); finish.tick(f.phase, f.secondsLeft);
    },
    story(s) { story.update(s, performance.now()); board.story(s); lying.set(s !== null && s.down >= 0); },
    dialog: dialog.say,
    cinema(o) { cinema.show(o); game.classList.toggle('is-cinema', o !== null); },
    finish(r) {
      finish.show(r);
      game.classList.toggle('is-ended', r !== null);
      if (r) { death.show(null, ''); announcer.clear(); dialog.clear(); ui.cinema(null); }
    },
    setProgress(p) { progress = p; menu?.setProgress(p); finish.progress(p); },
    scoreboard(on) { board.open(on); game.classList.toggle('is-board', on); },
    tauntWheel: wheel.open,
    tauntMove: wheel.move,
    chatOpen: chat.open,
    get chatFocused() { return chat.focused; },
    kill: feed.kill,
    prank: feed.prank,
    chat: chat.add,
    announce(text, sub, kind) {
      // На экране итогов всё уже сказано крупно, второй заголовок лёг бы поверх.
      if (results.open) return;
      if (!finish.open) { announcer.say(text, sub, kind); return; }
      // На итогах уровня важна одна новость: следующий уровень не открылся.
      if (kind === 'warn' && sub) { const e = explain(sub); finish.retry(); errors.show(e.code, e.text); }
    },
    bubble(id, text, team, seconds) {
      // Лошадь в своей руке говорит дважды: пузырём у морды и строкой перезарядки.
      if (id === HORSE_ID) hud.horse(text);
      plates.say(id, text, team, seconds);
    },
    nameplate: plates.place,
    removeNameplate: plates.free,
    death(e) { death.show(e, profile.name); },
    results(r) {
      results.show(r);
      game.classList.toggle('is-ended', r !== null || finish.open);
      if (r) { death.show(null, ''); announcer.clear(); }
    },
    voices(v) { voices.update(v, performance.now()); },
    micHint(text) { pause?.hint(text); },
    error: errors.show,
    loading: loading.show,
  };
  return ui;
};
