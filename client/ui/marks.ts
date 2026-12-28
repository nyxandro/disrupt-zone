/** Метки целей в мире и подсказка у механизма. Элементы берутся из запаса и двигаются только transform-ом. */
import type { StoryHud } from '../story/contracts';
import { Flag, h, Live, Mover } from './dom';
import { icon, type IconId } from './icons';

type Mark = StoryHud['marks'][number];
/** Значок и цвет метки: жёлтая — сделай, розовая — беда, салатовая — береги. Раненый друг жёлтый, как и его контур. */
const LOOK: Readonly<Record<string, { icon: IconId; cls: string }>> = {
  goal: { icon: 'goal', cls: 'k-do' }, use: { icon: 'use', cls: 'k-do' }, item: { icon: 'item', cls: 'k-do' },
  kill: { icon: 'kill', cls: 'k-bad' }, hire: { icon: 'skull', cls: 'k-bad' }, boss: { icon: 'skull', cls: 'k-bad' }, down: { icon: 'heal', cls: 'k-help' }, defend: { icon: 'defend', cls: 'k-keep' },
};
/** Поля, куда метку за краем экрана не пускаем: сверху цель и босс, снизу приборы. Доли высоты экрана. */
const SIDE = 0.07, TOP = 0.2, LOW = 0.36;
/** Ближе этого к прицелу (доля высоты) метка бледнеет, чтобы не закрывать врага. */
const AIM = 0.07;
const metres = (n: number) => `${n} м`;

class Pin {
  private readonly badge = h('span', 'dz-mk-i');
  private readonly arrow = h('i', 'dz-mk-a');
  private readonly dist = new Live(h('b'));
  private readonly text = new Live(h('span', 'dz-mk-t'));
  readonly el = h('div', 'dz-mk', this.arrow, this.badge, h('span', 'dz-mk-l', this.text.el, this.dist.el));
  private readonly on = new Flag(this.el, 'is-on');
  private readonly edge = new Flag(this.el, 'is-edge');
  private readonly pale = new Flag(this.el, 'is-pale');
  private readonly turn = new Mover(this.arrow, 0.04, (v) => `rotate(${v}rad)`);
  private kind = ''; private x = NaN; private y = NaN;
  set(m: Mark, w: number, high: number): void {
    this.on.set(true);
    if (m.icon !== this.kind) {
      const look = LOOK[m.icon];
      if (!look) throw new Error(`UI_MARK_UNKNOWN: нет метки «${m.icon}», есть: ${Object.keys(LOOK).join(', ')}`);
      this.kind = m.icon;
      this.badge.replaceChildren(icon(look.icon));
      this.el.classList.remove('k-do', 'k-bad', 'k-help', 'k-keep'); this.el.classList.add(look.cls);
    }
    let { x, y } = m;
    if (m.edge) {
      x = Math.min(w - high * SIDE, Math.max(high * SIDE, x));
      y = Math.min(high * (1 - LOW), Math.max(high * TOP, y));
      this.turn.set(m.angle);
    }
    x = Math.round(x); y = Math.round(y);
    if (x !== this.x || y !== this.y) { this.x = x; this.y = y; this.el.style.transform = `translate3d(${x}px, ${y}px, 0)`; }
    this.edge.set(m.edge);
    this.pale.set(!m.edge && Math.hypot(x - w / 2, y - high / 2) < high * AIM);
    this.text.set(m.text); this.dist.num(Math.round(m.dist), metres);
  }
  off(): void { this.on.set(false); this.x = NaN; }
}

export function createMarks() {
  const el = h('div', 'dz-mks'), pins: Pin[] = [];
  let used = 0;
  return {
    el,
    update(list: readonly Mark[]) {
      const w = innerWidth, high = innerHeight;
      for (let i = 0; i < list.length; i++) {
        if (!pins[i]) { pins[i] = new Pin(); el.append(pins[i].el); }
        pins[i].set(list[i], w, high);
      }
      for (let i = list.length; i < used; i++) pins[i].off();
      used = list.length;
    },
    clear() { for (const p of pins) p.off(); used = 0; },
  };
}

/** Длина кольца в единицах viewBox. */
const RING = 2 * Math.PI * 21;
const NS = 'http://www.w3.org/2000/svg';
export function createPrompt() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 50 50'); svg.setAttribute('class', 'dz-pr-r');
  const [, run] = ['bk', 'rn'].map((c) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', '25'); e.setAttribute('cy', '25'); e.setAttribute('r', '21'); e.setAttribute('class', c); svg.append(e); return e; });
  run.style.strokeDasharray = String(RING);
  const text = new Live(h('b', 'dz-pr-t')), hold = new Live(h('small'));
  const el = h('div', 'dz-pr', h('div', 'dz-pr-k', svg, h('kbd', 'dz-kbd', 'E')), h('div', 'dz-pr-m', text.el, hold.el));
  const on = new Flag(el, 'is-on'), busy = new Flag(el, 'is-busy');
  let raw = '', k = -1;
  return {
    el,
    update(p: StoryHud['prompt']) {
      on.set(p !== null);
      if (!p) return;
      // Клавиша нарисована отдельно: «E — » в начале подписи было бы лишним.
      if (p.text !== raw) { raw = p.text; const t = raw.replace(/^[EЕ]\s*[—–-]\s*/, ''); text.set(t.charAt(0).toUpperCase() + t.slice(1)); }
      const q = Math.round(Math.min(1, Math.max(0, p.k)) * 60) / 60;
      if (q !== k) { k = q; run.style.strokeDashoffset = String(RING * (1 - q)); }
      busy.set(q > 0);
      hold.set(p.hold ? (q > 0 ? 'держи, держи' : 'держи') : '');
    },
  };
}
