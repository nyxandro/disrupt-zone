/** Ники, полоски жизни и пузыри над головами. Элементы берутся из запаса и двигаются только transform-ом. */
import type { UI } from '../contracts';
import { Flag, h, Live, Mover } from './dom';
import { icon } from './icons';
import { micBadge } from './voices';

const SPARE = 10, MAX_BUBBLE = 90;
type Info = Parameters<UI['nameplate']>[5];

class Plate {
  readonly name = new Live(h('b', 'dz-pl-n'));
  readonly bar = h('i');
  readonly text = new Live(h('div', 'dz-pl-b'));
  private readonly mic = micBadge();
  readonly el = h('div', 'dz-pl', this.text.el, h('div', 'dz-pl-r', icon('bot', 'dz-pl-bot'), this.name.el, icon('pee', 'dz-pl-pee'), this.mic.el), h('div', 'dz-pl-hp', this.bar));
  private readonly shown = new Flag(this.el, 'is-on');
  private readonly bot = new Flag(this.el, 'is-bot');
  private readonly pee = new Flag(this.el, 'is-pee');
  private readonly ally = new Flag(this.el, 'is-ally');
  private readonly talk = new Flag(this.el, 'is-talk');
  /** Без имени — один пузырь: говорит не игрок, а лошадь у него в руке. Он встаёт слева от точки, чтобы не закрыть морду. */
  private readonly bare = new Flag(this.el, 'is-bare');
  /** Рядовой враг прохождения: одна тонкая полоска, без имени. */
  private readonly thin = new Flag(this.el, 'is-bar');
  private readonly hp = new Mover(this.bar, 0.02, (v) => `scaleX(${v})`);
  private x = NaN; private y = NaN; private s = NaN; private team = -1;
  private timer = 0;

  place(x: number, y: number, scale: number, visible: boolean, i: Info): void {
    this.shown.set(visible);
    if (!visible) return;
    const rx = Math.round(x), ry = Math.round(y), rs = Math.round(scale * 50) / 50;
    if (rx !== this.x || ry !== this.y || rs !== this.s) {
      this.x = rx; this.y = ry; this.s = rs;
      this.el.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${rs}) translate(${i.name === '' ? -100 : -50}%, -100%)`;
    }
    this.name.set(i.name); this.paint(i.team);
    this.hp.set(Math.min(1, Math.max(0, i.hp / 100)));
    this.bare.set(i.name === ''); this.bot.set(i.bot); this.pee.set(i.pee > 0); this.ally.set(i.ally); this.mic.set(i.voice); this.thin.set(!!i.bar);
  }
  private paint(team: number): void {
    if (team === this.team) return;
    this.el.classList.remove(`t${this.team}`); this.el.classList.add(`t${team}`);
    this.team = team;
  }
  /** Пустая строка — замолчать. */
  say(text: string, team: number, seconds: number): void {
    clearTimeout(this.timer);
    if (!text) { this.talk.set(false); return; }
    this.paint(team);
    this.text.set(text.length > MAX_BUBBLE ? `${text.slice(0, MAX_BUBBLE - 1)}…` : text);
    this.talk.set(false); void this.el.offsetWidth; this.talk.set(true);
    this.timer = window.setTimeout(() => this.talk.set(false), seconds * 1000);
  }
  reset(): void { clearTimeout(this.timer); this.talk.set(false); this.shown.set(false); this.x = NaN; }
}

export function createPlates() {
  const el = h('div', 'dz-plates');
  const spare: Plate[] = [], used = new Map<string, Plate>();
  const add = () => { const p = new Plate(); el.append(p.el); return p; };
  for (let i = 0; i < SPARE; i++) spare.push(add());
  const get = (id: string): Plate => {
    let p = used.get(id);
    if (!p) { p = spare.pop() ?? add(); used.set(id, p); }
    return p;
  };
  const free = (id: string) => { const p = used.get(id); if (p) { p.reset(); used.delete(id); spare.push(p); } };
  return {
    el,
    place: (id: string, x: number, y: number, scale: number, visible: boolean, info: Info) => get(id).place(x, y, scale, visible, info),
    say: (id: string, text: string, team: number, seconds: number) => get(id).say(text, team, seconds),
    free,
    clear: () => { for (const id of [...used.keys()]) free(id); },
  };
}
