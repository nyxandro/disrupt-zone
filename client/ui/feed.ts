/** Список убийств, чат и крупные объявления. */
import { MAX_CHAT_LEN } from '../../shared/config';
import type { ChatMsg } from '../../shared/protocol';
import { PALETTE as P } from '../gfx/kit';
import type { UI } from '../contracts';
import type { Ctx } from './context';
import { h } from './dom';
import { icon, weaponIcon, type IconId } from './icons';
import { measure, stickerText } from './letters';

const FEED_MAX = 4, FEED_MS = 4500, CHAT_KEEP = 40, CHAT_MS = 9000;

type Prank = Parameters<UI['prank']>[0];
const PRANKS: Record<Prank['what'], readonly [IconId, string]> = { soak: ['pee', 'обоссал'], corpse: ['pee', 'обоссал труп'], dance: ['laugh', 'пляшет на трупе'] };

/** Одна запись — одна строка: кто, чем, кого. Что при этом сказал убийца, жертва прочтёт на экране смерти. */
export function createKillFeed() {
  const el = h('div', 'dz-feed');
  const name = (text: string, team: number) => h('b', `n${team}`, text);
  const add = (mine: boolean, note: string | undefined, ...line: (HTMLElement | null)[]) => {
    const row = h('div', `dz-kill${mine ? ' is-mine' : ''}`, h('div', 'dz-kill-r', ...line), note ? h('p', 'dz-kill-q', note) : null);
    el.append(row);
    while (el.childElementCount > FEED_MAX) el.firstElementChild!.remove();
    setTimeout(() => { row.classList.add('is-out'); setTimeout(() => row.remove(), 300); }, FEED_MS);
  };
  return {
    el,
    kill(e: Parameters<UI['kill']>[0]) {
      const solo = e.killer === '' || (e.killer === e.victim && e.killerTeam === e.victimTeam);
      add(e.mine, e.note, solo ? null : name(e.killer, e.killerTeam), weaponIcon(e.weapon), e.head ? icon('head', 'dz-kill-h') : null, name(e.victim, e.victimTeam));
    },
    prank(e: Prank) {
      const [art, word] = PRANKS[e.what];
      add(true, undefined, name(e.by, e.byTeam), icon(art), h('span', '', word), name(e.victim, e.victimTeam));
    },
    clear() { el.replaceChildren(); },
  };
}

export function createChat(ctx: Ctx) {
  const log = h('div', 'dz-chat-log');
  const input = h('input', 'dz-input dz-chat-in');
  Object.assign(input, { type: 'text', maxLength: MAX_CHAT_LEN, placeholder: 'Напиши гадость', autocomplete: 'off', spellcheck: false });
  input.setAttribute('aria-label', 'Сообщение в чат');
  const el = h('div', 'dz-chat', log, h('div', 'dz-chat-f', input, h('span', 'dz-chat-h', 'Enter — отправить, Esc — закрыть')));
  let isOpen = false;
  const toggle = (on: boolean) => {
    if (on === isOpen) return;
    isOpen = on;
    el.classList.toggle('is-open', on);
    if (on) { input.value = ''; log.scrollTop = log.scrollHeight; input.focus(); } else input.blur();
  };
  // На время набора игра отпускает мышь; закрыли чат — просим захватить её снова.
  const leave = () => { toggle(false); ctx.actions.resume(); };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      const text = input.value.trim();
      if (text) ctx.actions.sendChat(text);
      leave();
    } else if (e.key === 'Escape') leave();
    else if (e.key === 'Tab') e.preventDefault();
  });
  // Фокус мог уйти (щелчок мимо поля): чат обязан закрываться по Esc и возвращать ввод по щелчку.
  addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape' && document.activeElement !== input) leave(); });
  el.addEventListener('pointerup', () => { if (isOpen) input.focus(); });
  return {
    el,
    get focused() { return isOpen; },
    open: toggle,
    add(m: ChatMsg) {
      const row = m.system
        ? h('p', 'dz-msg is-sys', m.text)
        : h('p', 'dz-msg', m.dead ? icon('skull', 'dz-msg-d') : null, h('b', `n${m.team}`, m.name), h('span', '', m.text));
      log.append(row);
      while (log.childElementCount > CHAT_KEEP) log.firstElementChild!.remove();
      log.scrollTop = log.scrollHeight;
      setTimeout(() => row.classList.add('is-old'), CHAT_MS);
    },
    clear() { log.replaceChildren(); },
  };
}

type Kind = Parameters<UI['announce']>[2];
const LOOK: Record<Kind, { fills: readonly string[]; ms: number }> = {
  info: { fills: [P.ink], ms: 2200 },
  streak: { fills: [P.yellow, P.pink, P.yellow, P.lime], ms: 2400 },
  win: { fills: [P.lime, P.yellow], ms: 3600 },
  lose: { fills: [P.pink, P.ink], ms: 3600 },
  warn: { fills: [P.yellow], ms: 2600 },
};
const QUEUE_MAX = 3;

export function createAnnouncer() {
  const el = h('div', 'dz-ann');
  el.setAttribute('role', 'status');
  const queue: { text: string; sub: string | undefined; kind: Kind }[] = [];
  let timer = 0;
  const next = () => {
    const a = queue.shift();
    timer = 0;
    if (!a) return;
    const look = LOOK[a.kind];
    if (!look) throw new Error(`UI_ANNOUNCE_UNKNOWN: неизвестный вид объявления «${a.kind}»`);
    const w = measure(a.text);
    const box = h('div', `dz-ann-i k-${a.kind}`, stickerText(a.text, look.fills, 6, w > 17 ? 'is-s' : w > 9 ? 'is-m' : 'is-l'), a.sub ? h('p', 'dz-ann-s', a.sub) : null);
    el.replaceChildren(box);
    // Если за спиной очередь — показываем короче, чтобы новости не отставали от боя.
    const ms = queue.length ? 1100 : look.ms;
    timer = window.setTimeout(() => { box.classList.add('is-out'); timer = window.setTimeout(() => { box.remove(); next(); }, 220); }, ms);
  };
  return {
    el,
    say(text: string, sub: string | undefined, kind: Kind) {
      queue.push({ text, sub, kind });
      while (queue.length > QUEUE_MAX) queue.shift();
      if (!timer) next();
    },
    clear() { queue.length = 0; clearTimeout(timer); timer = 0; el.replaceChildren(); },
  };
}
