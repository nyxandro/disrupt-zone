/** Мелкие помощники DOM. Весь пользовательский текст идёт только через textContent. */
import type { SoundId, UiActions } from '../contracts';

type Kid = Node | string | null;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== null) e.append(k);
  return e;
}
const tpl = document.createElement('template');
/** Только для своей неизменной разметки (иконки, портреты): сюда нельзя передавать текст игроков. */
export function markup(html: string): HTMLElement {
  tpl.innerHTML = html.trim();
  const e = tpl.content.firstElementChild;
  if (!e) throw new Error('UI_MARKUP_EMPTY: пустая разметка вместо картинки');
  return e as HTMLElement;
}

/** Текст, который трогает DOM только при смене значения. */
export class Live {
  private last: string | number | null = null;
  constructor(readonly el: HTMLElement) {}
  private key = NaN;
  set(v: string | number): void { if (v !== this.last) { this.last = v; this.key = NaN; this.el.textContent = String(v); } }
  /** То же для числа с оформлением: строка собирается только при смене числа. */
  num(k: number, make: (k: number) => string): void { if (k !== this.key) { this.set(make(k)); this.key = k; } }
}
/** Класс, который переключается только при смене состояния. */
export class Flag {
  private last: boolean | null = null;
  constructor(readonly el: Element, private readonly cls: string) {}
  set(on: boolean): boolean {
    if (on === this.last) return false;
    this.last = on; this.el.classList.toggle(this.cls, on);
    return true;
  }
}
/** Число, превращённое в transform; step — шаг округления, мельче которого DOM не трогаем. */
export class Mover {
  private last = NaN;
  constructor(readonly el: HTMLElement | SVGElement, private readonly step: number, private readonly css: (v: number) => string) {}
  set(v: number): void {
    const q = Math.round(v / this.step) * this.step;
    if (q !== this.last) { this.last = q; this.el.style.transform = this.css(q); }
  }
}

export class Sounds {
  constructor(private readonly actions: UiActions) {}
  play(id: SoundId): void { this.actions.sound(id); }
  /** Звук наведения и нажатия на всё, что нажимается. */
  arm<T extends HTMLElement>(e: T, click: SoundId = 'uiClick'): T {
    e.addEventListener('pointerenter', () => { if (!(e as unknown as HTMLButtonElement).disabled) this.play('uiHover'); });
    e.addEventListener('click', () => this.play(click));
    return e;
  }
  button(label: string, cls: string, onClick: () => void, click: SoundId = 'uiClick'): HTMLButtonElement {
    const b = this.arm(h('button', cls, label), click);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
}

/** Набор текста не должен управлять героем. keyup пропускаем: иначе игра не узнает, что клавишу отпустили. */
export function guardTyping(e: HTMLElement): void {
  e.addEventListener('keydown', (ev) => ev.stopPropagation());
}

/** Переключатель «одно из нескольких». */
export function segmented<T extends string | number>(snd: Sounds, label: string, opts: readonly { v: T; text: string }[], value: T, onPick: (v: T) => void): { el: HTMLElement; set(v: T): void } {
  const el = h('div', 'dz-seg');
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', label);
  const btns = opts.map((o) => {
    const b = snd.button(o.text, 'dz-seg-b', () => { set(o.v); onPick(o.v); });
    b.setAttribute('role', 'radio');
    el.append(b);
    return b;
  });
  let last: T | null = null;
  function set(v: T) {
    if (v === last) return;
    last = v;
    btns.forEach((b, i) => { b.setAttribute('aria-checked', String(opts[i].v === v)); });
  }
  set(value);
  return { el, set };
}

export function toggle(snd: Sounds, text: string, value: boolean, onChange: (on: boolean) => void): { el: HTMLElement; set(v: boolean): void } {
  const b = snd.arm(h('button', 'dz-toggle', h('span', 'dz-toggle-t', text), h('span', 'dz-toggle-s', h('i'))));
  b.type = 'button';
  b.setAttribute('role', 'switch');
  let on: boolean | null = null;
  const set = (v: boolean) => { if (v !== on) { on = v; b.setAttribute('aria-checked', String(v)); } };
  b.addEventListener('click', () => { set(!on); onChange(!!on); });
  set(value);
  return { el: b, set };
}

export { plural } from '../../shared/plural';
export const clock = (s: number): string => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
