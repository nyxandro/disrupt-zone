/** Меню паузы: продолжить, команда, герой, боты и запуск для владельца, настройки, выход. */
import { TEAMS, TEAM_SIZE, type TeamId } from '../../shared/config';
import type { HudFrame } from '../contracts';
import type { Ctx } from './context';
import { Flag, h, Live, segmented, toggle } from './dom';
import { icon } from './icons';
import { mapChip, storyOf } from './mapart';
import { heroGrid } from './menu';
import { BOT_LEVELS, botNote } from './rooms';
import { settingsForm } from './settings';

/** Сколько после нажатия верим кнопке, а не серверу: иначе она моргнёт обратно, пока ответ в пути. */
const TRUST_MS = 700;

export function createPause(ctx: Ctx, onHero: (hero: number) => void) {
  const title = new Live(h('p', 'dz-note')), place = h('div', 'dz-p-map');
  let placed: string | undefined;
  const mic = new Live(h('p', 'dz-p-mic'));
  mic.el.setAttribute('role', 'status');
  const resume = ctx.snd.button('Вернуться в бой', 'dz-btn dz-btn-play', () => ctx.actions.resume());

  let team = -1, heroAt = -Infinity, botsAt = -Infinity;
  const teams = TEAMS.map((t) => {
    const n = new Live(h('small'));
    const b = ctx.snd.arm(h('button', `dz-team t${t.id}`, h('b', '', t.name), n.el));
    b.type = 'button';
    b.addEventListener('click', () => { if (team !== t.id) ctx.actions.setTeam(t.id as TeamId); });
    return { b, n, on: new Flag(b, 'is-on') };
  });
  const heroes = heroGrid(ctx, (hero) => { heroAt = performance.now(); onHero(hero); }, false);

  let botsOn = false, level = 0;
  const bots = toggle(ctx.snd, 'Боты на пустых местах', false, (on) => { botsOn = on; botsAt = performance.now(); ctx.actions.setBots(on, level); });
  const note = new Live(h('p', 'dz-note'));
  const seg = segmented(ctx.snd, 'Уровень ботов', BOT_LEVELS, 0, (v) => { level = v; botsAt = performance.now(); note.set(botNote(v)); ctx.actions.setBots(botsOn, v); });
  const start = ctx.snd.button('Начать бой', 'dz-btn dz-btn-go', () => { ctx.actions.startNow(); ctx.actions.resume(); });
  const host = h('section', 'dz-p-host', h('h3', 'dz-h3', 'Ты хозяин комнаты'), bots.el, seg.el, note.el, start);
  const isHost = new Flag(host, 'is-on'), canStart = new Flag(start, 'is-on');

  // Прохождение: команда одна, а боты — напарники без уровня: силу врагов задаёт сложность.
  const buddies = toggle(ctx.snd, 'Боты-напарники на свободных местах', false, (on) => { botsOn = on; botsAt = performance.now(); ctx.actions.setBots(on, level); });
  const crew = h('section', 'dz-p-host', h('h3', 'dz-h3', 'Ты хозяин комнаты'), buddies.el, h('p', 'dz-note', 'Прикроют, поднимут, нажмут рычаг. Живым место уступят'));
  const isBoss = new Flag(crew, 'is-on');
  const sides = h('section', '', h('h3', 'dz-h3', 'Команда'), h('div', 'dz-teams', ...teams.map((t) => t.b)));

  const main = h('div', 'dz-p-main',
    mic.el, resume,
    sides,
    h('section', '', h('h3', 'dz-h3', 'Герой, со следующего появления'), heroes.el),
    host, crew,
    h('div', 'dz-p-foot',
      ctx.snd.button('Настройки', 'dz-btn', () => view(true)),
      ctx.snd.button('Выйти в меню', 'dz-btn dz-btn-bad', () => ctx.actions.leaveRoom(), 'uiBack')));
  const back = ctx.snd.button('Назад', 'dz-btn', () => view(false), 'uiBack');
  back.prepend(icon('back'));
  const prefs = h('div', 'dz-p-set', settingsForm(ctx), back);
  const el = h('div', 'dz-pause', h('div', 'dz-lid dz-p-lid', h('header', 'dz-p-h', h('h2', 'dz-h2', 'Перекур'), h('div', 'dz-p-room', title.el, place)), main, prefs));
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Пауза');
  const open = new Flag(el, 'is-on');
  let isOpen = false;
  function view(settings: boolean) { main.hidden = settings; prefs.hidden = !settings; }
  view(false);

  return {
    el,
    get isOpen() { return isOpen; },
    open(on: boolean) { if (on !== isOpen) { isOpen = on; open.set(on); if (on) view(false); else mic.set(''); } },
    /** Пояснение, пока браузер спрашивает про микрофон. */
    hint(text: string | null) { mic.set(text ?? ''); },
    update(f: HudFrame) {
      if (!isOpen) return;
      title.set(f.roomTitle);
      if (f.map !== placed) { placed = f.map; place.replaceChildren(...(f.map === undefined ? [] : [mapChip(f.map)])); }
      const now = performance.now();
      let a = 0, b = 0;
      for (const p of f.players) { if (p.team === 0) a++; else b++; if (p.self && now - heroAt > TRUST_MS) heroes.set(p.hero); }
      team = f.myTeam;
      teams.forEach((t, i) => {
        const n = i === 0 ? a : b;
        t.on.set(i === team);
        t.n.set(i === team ? `ты здесь, ${n}/${TEAM_SIZE}` : `перейти, ${n}/${TEAM_SIZE}`);
      });
      const story = storyOf(f.map) !== null;
      sides.hidden = story;
      isHost.set(f.isHost && !story); isBoss.set(f.isHost && story);
      if (f.isHost && now - botsAt > TRUST_MS) { botsOn = f.bots; level = f.botLevel; bots.set(f.bots); buddies.set(f.bots); seg.set(f.botLevel as 0 | 1 | 2); note.set(botNote(f.botLevel)); }
      canStart.set(f.phase === 'countdown');
    },
  };
}
