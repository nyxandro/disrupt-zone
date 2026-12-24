/** Колесо насмешек: выбор направлением мыши, как в шутерах с захваченным курсором. */
import { TAUNTS } from '../../shared/taunts';
import type { Ctx } from './context';
import { Flag, h, Live, markup, Mover } from './dom';

/** Пока мышь не ушла от центра дальше этого, ничего не выбрано; дальше края не копим, чтобы разворот был мгновенным. */
const DEAD = 24, EDGE = 90;
const N = TAUNTS.length, STEP = (Math.PI * 2) / N;
const R0 = 78, R1 = 196, GAP = 4;

function sector(i: number): string {
  const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  const mid = i * STEP - Math.PI / 2, a0 = mid - STEP / 2, a1 = mid + STEP / 2;
  const go = GAP / 2 / R1, gi = GAP / 2 / R0;
  return `M${p(R0, a0 + gi)}L${p(R1, a0 + go)}A${R1} ${R1} 0 0 1 ${p(R1, a1 - go)}L${p(R0, a1 - gi)}A${R0} ${R0} 0 0 0 ${p(R0, a0 + gi)}Z`;
}

export function createWheel(ctx: Ctx) {
  const art = markup(`<svg class="dz-wheel-a" viewBox="-210 -210 420 420" aria-hidden="true">${TAUNTS.map((_, i) => `<path d="${sector(i)}"/>`).join('')}</svg>`);
  const paths = [...art.querySelectorAll('path')].map((p) => new Flag(p, 'is-on'));
  const labels = TAUNTS.map((t, i) => {
    const e = h('div', 'dz-wheel-l', h('span', 'dz-wheel-e', t.emoji), h('span', '', t.name));
    const a = i * STEP - Math.PI / 2;
    e.style.setProperty('--x', String(Math.round(Math.cos(a) * 140))); e.style.setProperty('--y', String(Math.round(Math.sin(a) * 140)));
    return { e, on: new Flag(e, 'is-on') };
  });
  const title = new Live(h('b', 'dz-wheel-t')), hint = new Live(h('span', 'dz-wheel-h'));
  const needle = h('i', 'dz-wheel-n');
  const turn = new Mover(needle, 1, (v) => `rotate(${v}deg)`), aimed = new Flag(needle, 'is-on');
  const el = h('div', 'dz-wheel', h('div', 'dz-wheel-b', art, ...labels.map((l) => l.e), h('div', 'dz-wheel-c', needle, title.el, hint.el)));
  const open = new Flag(el, 'is-on');
  let x = 0, y = 0, cur = -1;

  const select = (i: number) => {
    if (i === cur) return;
    cur = i;
    paths.forEach((p, k) => p.set(k === i)); labels.forEach((l, k) => l.on.set(k === i));
    title.set(i < 0 ? 'Чем добить?' : TAUNTS[i].name);
    hint.set(i < 0 ? 'Веди мышь к сектору' : 'Отпусти T');
    if (i >= 0) ctx.snd.play('uiHover');
  };
  // Если курсор свободен (мышь не захвачена), сектор можно просто нажать.
  art.querySelectorAll('path').forEach((p, i) => {
    p.addEventListener('pointerenter', () => select(i));
    p.addEventListener('click', () => ctx.actions.taunt(TAUNTS[i].id));
  });
  return {
    el,
    open(on: boolean) { if (open.set(on) && on) { x = 0; y = 0; cur = -2; select(-1); aimed.set(false); } },
    move(dx: number, dy: number): number {
      x += dx; y += dy;
      const len = Math.hypot(x, y);
      if (len > EDGE) { x *= EDGE / len; y *= EDGE / len; }
      const ok = len >= DEAD;
      aimed.set(ok);
      if (ok) turn.set((Math.atan2(y, x) * 180) / Math.PI + 90);
      const i = ok ? (Math.round((Math.atan2(y, x) + Math.PI / 2) / STEP) + N) % N : -1;
      select(i);
      return i < 0 ? 0 : TAUNTS[i].id;
    },
  };
}
