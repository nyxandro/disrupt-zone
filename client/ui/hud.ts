/** Приборы боя: счёт, здоровье, пузырь, патроны, откаты, состояния. Вызывается каждый кадр, DOM трогает по делу. */
import { CAPTCHA_CD, MUG_CD, PEE, PLAYER, TEAMS, TEAM_SIZE, TICK_RATE } from '../../shared/config';
import { W, WEAPONS } from '../../shared/weapons';
import type { HudFrame } from '../contracts';
import type { Ctx } from './context';
import { clock, Flag, h, Live, markup, Mover } from './dom';
import { icon, weaponIcon, type IconId } from './icons';
import { mapChip } from './mapart';
import { portrait } from './portraits';
import { createCrosshair } from './crosshair';
import { createScope } from './scope';

type StatusKey = 'pee' | 'wet' | 'tilt' | 'blind' | 'boost' | 'slow';
/** pee и wet — насколько облит, 0..1; у остальных — секунды до конца. */
const STATUS: readonly { key: StatusKey; icon: IconId; name: string; level?: true }[] = [
  { key: 'pee', icon: 'pee', name: 'Обоссан', level: true },
  { key: 'wet', icon: 'wet', name: 'Мокрый', level: true },
  { key: 'tilt', icon: 'tilt', name: 'Тильт' },
  { key: 'blind', icon: 'blind', name: 'Ослеплён' },
  { key: 'boost', icon: 'boost', name: 'Бодрый' },
  { key: 'slow', icon: 'slow', name: 'Замедлен' },
];
const HP_CELLS = 10;
const upTo = (n: number) => `до ${n}`, inRow = (n: number) => `${n} подряд`, percent = (n: number) => `${n}%`;
const seconds = (n: number) => `${n} с`, slash = (n: number) => `/${n}`;

function cooldown(key: string, art: HTMLElement, label: string, total: number) {
  const fill = h('i', 'dz-cd-f');
  const left = new Live(h('b', 'dz-cd-n'));
  const el = h('div', 'dz-cd', art, fill, left.el, h('kbd', 'dz-kbd', key));
  el.setAttribute('aria-label', label);
  const wipe = new Mover(fill, 0.02, (v) => `scaleY(${v})`), busy = new Flag(el, 'is-busy');
  return {
    el,
    /** k — оставшаяся доля отката, 0..1. */
    set(k: number) {
      const s = k * total;
      wipe.set(Math.min(1, Math.max(0, k)));
      // Когда откатилось — подпрыгивает: заметно краем глаза.
      busy.set(s > 0);
      left.set(s > 0 ? Math.ceil(s) : '');
    },
  };
}

export function createHud(ctx: Ctx) {
  const sight = createCrosshair(ctx), scope = createScope();

  // Счёт и время.
  const score = [0, 1].map((t) => {
    const n = new Live(h('b', 'dz-score-n')), mine = h('span', 'dz-score-me', 'твои');
    const el = h('div', `dz-score t${t}`, h('span', 'dz-score-t', TEAMS[t].name), n.el, mine);
    return { el, n, my: new Flag(el, 'is-mine') };
  });
  const time = new Live(h('b', 'dz-time-n')), limit = new Live(h('span', 'dz-time-l'));
  const timeBox = h('div', 'dz-time', time.el, limit.el), hurry = new Flag(timeBox, 'is-hurry');
  const top = h('div', 'dz-top', score[0].el, timeBox, score[1].el);

  // Здоровье.
  const face = h('div', 'dz-hp-face'), hpN = new Live(h('b', 'dz-hp-n'));
  const cells = Array.from({ length: HP_CELLS }, () => h('i'));
  const cellOn = cells.map((c) => new Flag(c, 'on'));
  const streak = new Live(h('span', 'dz-streak'));
  const hpBox = h('div', 'dz-hp', face, h('div', 'dz-hp-m', h('div', 'dz-hp-r', hpN.el, streak.el), h('div', 'dz-hp-bar', ...cells)));
  const low = new Flag(hpBox, 'is-low'), hot = new Flag(streak.el, 'is-on');
  let hero = -1, hp = -1;

  // Мочевой пузырь: уровень двигает жидкость внутри выреза, а волна бежит сама собой от смены уровня:
  // вечная анимация внутри SVG заставляла бы браузер перерисовывать весь экран приборов.
  const flask = markup(`<svg class="dz-flask" viewBox="0 0 44 66" aria-hidden="true"><defs><clipPath id="dz-flask-c"><path d="M16 6h12v13c0 4 12 9 12 24a18 18 0 0 1-36 0C4 28 16 23 16 19z"/></clipPath></defs>
    <path class="bg" d="M16 6h12v13c0 4 12 9 12 24a18 18 0 0 1-36 0C4 28 16 23 16 19z"/><g clip-path="url(#dz-flask-c)"><g class="lvl"><path class="wave" d="M-44 6c7-5 15-5 22 0s15 5 22 0 15-5 22 0 15 5 22 0 15-5 22 0 15 5 22 0v72H-44z"/><circle cx="14" cy="30" r="2.500"/><circle cx="27" cy="22" r="1.800"/><circle cx="23" cy="42" r="3"/></g></g>
    <path class="gl" d="M16 6h12v13c0 4 12 9 12 24a18 18 0 0 1-36 0C4 28 16 23 16 19zM12 4h20M27 36h8M29 44h9M26 52h9"/></svg>`);
  const level = new Mover(flask.querySelector<SVGGElement>('.lvl')!, 0.5, (v) => `translate(${(v * 4) % 44}px, ${60 - v * 0.56}px)`);
  const peeNote = new Live(h('span', 'dz-pee-n'));
  const peeBox = h('div', 'dz-pee', flask, h('kbd', 'dz-kbd', 'F'), peeNote.el);
  const peeLow = new Flag(peeBox, 'is-low'), peeFull = new Flag(peeBox, 'is-full');

  // Состояния.
  const statuses = STATUS.map((s) => {
    const v = new Live(h('b'));
    const el = h('div', `dz-st st-${s.key}`, icon(s.icon), h('span', '', s.name), v.el);
    return { def: s, v, on: new Flag(el, 'is-on'), el };
  });

  // Полоса оружия.
  const slotBar = h('div', 'dz-slots');
  let kit: readonly number[] = [], slots: { id: number; on: Flag }[] = [];
  const lay = (next: readonly number[]) => {
    kit = next;
    slots = kit.map((id, i) => {
      const el = h('div', 'dz-slot', h('b', '', String(i + 1)), weaponIcon(id));
      if (i === 0) slotBar.replaceChildren(el); else slotBar.append(el);
      return { id, on: new Flag(el, 'is-on') };
    });
    spent.set(`Пусто. Бери другое: 1–${kit.length} или ищи ящик токенов`); weapon = -1;
  };

  // Патроны.
  const ammo = new Live(h('b', 'dz-ammo-n')), mag = new Live(h('span', 'dz-ammo-m')), wName = new Live(h('span', 'dz-ammo-w')), wDesc = new Live(h('span', 'dz-ammo-d'));
  const spent = new Live(h('span', 'dz-ammo-x'));
  const rlText = new Live(h('span', 'dz-rl-t')), rlBar = h('i');
  const rl = h('div', 'dz-rl', rlText.el, h('div', 'dz-rl-b', rlBar));
  const ammoBox = h('div', 'dz-ammo', h('div', 'dz-ammo-r', ammo.el, mag.el), wName.el, wDesc.el, spent.el, rl);
  const rlOn = new Flag(ammoBox, 'is-rl'), dry = new Flag(ammoBox, 'is-dry'), melee = new Flag(ammoBox, 'is-melee'), told = new Flag(ammoBox, 'is-told'), empty = new Flag(ammoBox, 'is-empty');
  /** Шутку про оружие показываем первые два раза, дальше она мешала бы. */
  const jokes = new Map<number, number>();
  let jokeOff = 0;
  const rlMove = new Mover(rlBar, 0.01, (v) => `scaleX(${v})`);
  const mug = cooldown('G', weaponIcon(21), 'Кружка', MUG_CD / TICK_RATE), cap = cooldown('Q', weaponIcon(22), 'Капча', CAPTCHA_CD / TICK_RATE);
  let weapon = -1;
  /** Что говорит лошадь, пока её гладят: вместо строки «перезаряжаю». */
  let words = '';

  // Ожидание и отсчёт.
  const wTitle = new Live(h('h2', 'dz-h2')), wText = new Live(h('p')), wHost = new Live(h('p', 'dz-wait-host'));
  const wPips = TEAMS.map((t) => { const n = new Live(h('b')); return { n, el: h('div', `dz-wait-t t${t.id}`, h('span', '', t.name), n.el) }; });
  const wMap = h('div', 'dz-wait-map');
  let place: string | undefined;
  const wait = h('div', 'dz-wait', wMap, wTitle.el, wText.el, h('div', 'dz-wait-r', wPips[0].el, wPips[1].el), wHost.el);
  const waitOn = new Flag(wait, 'is-on');
  const count = new Live(h('div', 'dz-count')), countOn = new Flag(count.el, 'is-on');
  let countLast = -1;

  const net = new Live(h('div', 'dz-net')), netOn = new Flag(net.el, 'is-on');
  let netAt = -Infinity;

  const alive = h('div', 'dz-hud-live',
    h('div', 'dz-left', h('div', 'dz-sts', ...statuses.map((s) => s.el)), h('div', 'dz-vitals', hpBox, peeBox)),
    slotBar,
    h('div', 'dz-right', h('div', 'dz-cds', mug.el, cap.el), ammoBox));
  const dead = new Flag(alive, 'is-dead');
  const el = h('div', 'dz-hud', scope.el, sight.el, top, alive, wait, count.el, net.el);
  const zoomed = new Flag(el, 'is-scope');

  const waiting = (f: HudFrame) => {
    waitOn.set(f.phase === 'waiting');
    if (f.phase !== 'waiting') return;
    if (f.map !== place) { place = f.map; wMap.replaceChildren(...(f.map === undefined ? [] : [mapChip(f.map)])); }
    const n = [0, 0];
    for (const p of f.players) n[p.team]++;
    wPips[0].n.set(`${n[0]}/${TEAM_SIZE}`); wPips[1].n.set(`${n[1]}/${TEAM_SIZE}`);
    const empty = n[0] === 0 ? TEAMS[0].name : n[1] === 0 ? TEAMS[1].name : null;
    wTitle.set(empty ? 'Не с кем драться' : 'Все на местах');
    wText.set(empty ? `В команде «${empty}» пусто. Бой начнётся, как только на каждой стороне будет хотя бы один.` : 'На каждой стороне кто-то есть. Бой вот-вот начнётся.');
    wHost.set(f.isHost ? (empty ? 'Комната твоя: нажми Esc и включи ботов или позови кого-нибудь живого.' : 'Комната твоя: на отсчёте можно нажать Esc и «Начать бой», чтобы не ждать.')
      : 'Пока никого нет, осваивай струю: F.');
  };

  return {
    el,
    horse(line: string) { words = line; },
    update(f: HudFrame, now: number) {
      sight.update(f); scope.update(f);
      zoomed.set(f.alive && f.zoom && f.weapon === 2);
      dead.set(!f.alive);

      score[0].n.set(f.scoreA); score[1].n.set(f.scoreB);
      score[0].my.set(f.myTeam === 0); score[1].my.set(f.myTeam === 1);
      if (f.phase === 'waiting') time.set('ждём'); else time.num(Math.ceil(f.secondsLeft), clock);
      limit.num(f.scoreLimit, upTo);
      hurry.set(f.phase === 'playing' && f.secondsLeft <= 30);

      let self = -1;
      for (const p of f.players) if (p.self) { self = p.hero; break; }
      if (self >= 0 && self !== hero) { hero = self; face.replaceChildren(portrait(hero)); }
      const nextHp = Math.max(0, Math.ceil(f.hp));
      if (nextHp !== hp) {
        if (hp >= 0 && nextHp < hp) { hpBox.classList.remove('is-hit'); void hpBox.offsetWidth; hpBox.classList.add('is-hit'); }
        hp = nextHp;
        hpN.set(hp);
        const lit = Math.ceil((hp / PLAYER.maxHp) * HP_CELLS);
        cellOn.forEach((c, i) => c.set(i < lit));
        low.set(hp <= 30);
      }
      hot.set(f.streak >= 2);
      if (f.streak >= 2) streak.num(f.streak, inRow);

      level.set(f.bladder * 100);
      const few = f.bladder < PEE.minToStart / PEE.max, full = f.bladder >= 1;
      peeLow.set(few); peeFull.set(full);
      peeNote.set(full ? 'Щас лопну' : few ? 'Копим' : 'Обоссать');

      for (const s of statuses) {
        const v = f[s.def.key], on = v > 0;
        s.on.set(on);
        if (on) s.v.num(Math.ceil(s.def.level ? v * 100 : v), s.def.level ? percent : seconds);
      }

      if (f.kit !== kit) lay(f.kit);
      if (f.weapon !== weapon) { weapon = f.weapon; for (const s of slots) s.on.set(s.id === weapon); wName.set(WEAPONS[weapon].name);
        const seen = jokes.get(weapon) ?? 0;
        jokes.set(weapon, seen + 1);
        if (seen < 2) { wDesc.set(WEAPONS[weapon].desc); jokeOff = now + 2600; }
      }
      told.set(now < jokeOff);
      const w = WEAPONS[weapon];
      melee.set(w.kind === 'melee');
      const gun = w.kind !== 'melee';
      if (gun) { ammo.set(f.ammo); mag.num(f.spare, slash); }
      const none = gun && f.ammo + f.spare === 0;
      dry.set(gun && f.ammo <= f.mag * 0.25);
      empty.set(none);
      const reloading = f.reload >= 0 && w.reloadText !== '';
      rlOn.set(reloading);
      if (reloading) { rlText.set(weapon === W.DARIOLET ? words : w.reloadText); rlMove.set(Math.min(1, f.reload)); }
      mug.set(f.mugCd); cap.set(f.captchaCd);

      waiting(f);
      const c = f.phase === 'countdown' ? Math.max(0, Math.ceil(f.secondsLeft)) : 0;
      countOn.set(c > 0);
      if (c > 0 && c !== countLast) { count.set(c); count.el.classList.remove('is-tick'); void count.el.offsetWidth; count.el.classList.add('is-tick'); }
      countLast = c;

      netOn.set(ctx.settings.showFps);
      // Четыре раза в секунду: чаще цифры всё равно не прочитать.
      if (ctx.settings.showFps && now - netAt > 250) { netAt = now; net.set(`${Math.round(f.fps)} FPS, ${f.sharp < 1 ? `чёткость ${percent(Math.round(f.sharp * 100))}, ` : ''}пинг ${Math.round(f.ping)} мс`); }
    },
  };
}
