/**
 * Капча на пол-экрана. Мышь захвачена игрой, поэтому квадраты «выделяет» нарисованный курсор,
 * а кнопка «Подтвердить» неизменно врёт. Клики игрока только злят её.
 */
import { CAPTCHA_FADE, TICK_RATE } from '../../../shared/config';
import { drawPicture, type Picture } from './pictures';

interface Task { what: string; sub: string; pics: readonly Picture[] }
const TASKS: readonly Task[] = [
  { what: 'AGI', sub: 'Обещали через две недели. Ищите внимательнее.', pics: ['toaster', 'pigeon', 'brain', 'robot', 'cat', 'gpu'] },
  { what: 'вашу премию', sub: 'Подсказка: её здесь нет.', pics: ['wallet', 'void', 'money', 'wallet', 'clown', 'void'] },
  { what: 'код, который понимает автор', sub: 'Автор — Валера. Удачи.', pics: ['code', 'server', 'void', 'code', 'doshik', 'cat'] },
  { what: 'лишний палец', sub: 'Начните с пересчёта своих.', pics: ['hand', 'hand', 'cactus', 'hand', 'hydrant', 'robot'] },
  { what: 'дедлайн, в который уложились', sub: 'Последний раз видели в 2019-м.', pics: ['calendar', 'calendar', 'server', 'void', 'clown', 'money'] },
  { what: 'осмысленный созвон', sub: 'Который нельзя было заменить письмом.', pics: ['meeting', 'meeting', 'clown', 'cat', 'void', 'pigeon'] },
  { what: 'адекватного заказчика', sub: 'Сделайте как на картинке, но не так.', pics: ['clown', 'cactus', 'hydrant', 'pigeon', 'clown', 'void'] },
  { what: 'бесплатные токены', sub: 'Введите данные карты, чтобы продолжить.', pics: ['money', 'gpu', 'wallet', 'money', 'toaster', 'void'] },
  { what: 'актуальную документацию', sub: 'Утята не считаются.', pics: ['duck', 'void', 'code', 'server', 'duck', 'calendar'] },
  { what: 'сисадмина, который мылся', sub: 'Запах не передаётся. Пока.', pics: ['doshik', 'server', 'cactus', 'cat', 'duck', 'hydrant'] },
  { what: 'светофоры, но в душе', sub: 'Доверьтесь ощущениям.', pics: ['traffic', 'robot', 'brain', 'traffic', 'cat', 'hydrant'] },
  { what: 'себя', sub: 'Честно. Мы всё равно знаем.', pics: ['robot', 'clown', 'cat', 'pigeon', 'toaster', 'doshik'] },
];
const LIES = ['Неверно. Вы точно робот.', 'Нет. Робот справился бы лучше.', 'Почти. Но нет. Но почти. Но нет.', 'Неверно. Ваш IQ отправлен в эйчар.', 'Ошибка. Попробуйте быть человеком.'];
const TEASE = ['Не помогает.', 'Кликай, кликай.', 'Мышь тут ни при чём.', 'Так даже хуже.', 'Клик засчитан как признание.', 'Ой, а он нервничает.'];

/** Сколько окно закрывает в полную силу; силуэты за ним чуть просвечивают. */
const FULL = 0.94;
/** Последние столько секунд окно тает; чем меньше осталось, тем медленнее. */
const FADE = CAPTCHA_FADE / TICK_RATE, FADE_POW = 1.7;
/** За сколько окно набирает полную силу, с. */
const RISE = 0.12;
/** Насколько окно закрывает картинку за left секунд до конца. По этой же кривой прозревают боты. */
const cover = (left: number) => FULL * Math.min(1, left / FADE) ** FADE_POW;

const CSS = `
.dzc{position:absolute;left:50%;top:50%;width:min(50vw,72vh);transform:translate(-50%,-50%);background:#fff;border-radius:1.1vmin;box-shadow:0 0 0 .5vmin #1b1a2b,0 2.4vmin 6vmin rgba(10,8,30,.55);font-family:Arial,"Roboto",sans-serif;color:#1b1a2b;overflow:hidden;display:none;will-change:transform,opacity}
.dzc-h{background:#2f6fed;color:#fff;padding:1.7vmin 2.2vmin 1.6vmin;line-height:1.16}
.dzc-h small{display:block;font-size:2vmin;opacity:.95}.dzc-h b{display:block;font-size:4.1vmin;font-weight:900;letter-spacing:-.02em;margin:.2vmin 0 .5vmin}.dzc-h i{display:block;font-style:normal;font-size:1.75vmin;opacity:.85}
.dzc-g{display:grid;grid-template-columns:repeat(3,1fr);gap:.6vmin;padding:.9vmin}
.dzc-t{position:relative;aspect-ratio:1.12;overflow:hidden;background:#dfe6f3}
.dzc-t canvas{position:absolute;inset:0;width:100%;height:100%;transition:transform .13s cubic-bezier(.3,1.6,.6,1)}
.dzc-t::after{content:"";position:absolute;left:.7vmin;top:.7vmin;width:3.4vmin;height:3.4vmin;border-radius:50%;background:#2f6fed url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='white' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/76% no-repeat;transform:scale(0);transition:transform .16s cubic-bezier(.3,1.8,.6,1)}
.dzc-t.on canvas{transform:scale(.8)}.dzc-t.on::after{transform:scale(1)}
.dzc-f{display:flex;align-items:center;justify-content:space-between;gap:1.4vmin;padding:.7vmin 1.4vmin 1.4vmin;min-height:6vmin}
.dzc-m{font-size:2.15vmin;font-weight:700;color:#6b7084;line-height:1.15}.dzc-m.bad{color:#e01f33}.dzc-m.ok{color:#0c9a58}
.dzc-b{flex:none;background:#2f6fed;color:#fff;font-weight:900;font-size:2.1vmin;padding:1.35vmin 2.2vmin;border-radius:.5vmin;text-transform:uppercase}
.dzc-c{position:absolute;left:0;top:0;width:4.6vmin;height:4.6vmin;filter:drop-shadow(0 .4vmin .5vmin rgba(0,0,0,.45));transition:transform .17s cubic-bezier(.45,.05,.3,1)}`;

const el = (cls: string, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; };

export class Captcha {
  readonly root = el('dzc');
  private readonly style = document.createElement('style');
  private readonly small = document.createElement('small'); private readonly title = document.createElement('b'); private readonly sub = document.createElement('i');
  private readonly tiles: { box: HTMLElement; g: CanvasRenderingContext2D }[] = [];
  private readonly msg = el('dzc-m'); private readonly button = el('dzc-b');
  private readonly cursor = el('dzc-c');
  private left = 0;
  private round = 0;
  private step = 0;
  private wait = 0;
  private order: number[] = [];
  private bag: number[] = [];
  /** Насколько окно видно сейчас. */
  private shown = 0;
  private melting = false;
  private readonly onClick = () => this.tease();

  constructor() {
    this.style.textContent = CSS;
    const head = el('dzc-h'), grid = el('dzc-g'), foot = el('dzc-f');
    this.small.textContent = 'Выберите все квадраты, где есть';
    head.append(this.small, this.title, this.sub);
    for (let i = 0; i < 9; i++) {
      const box = el('dzc-t'), c = document.createElement('canvas'); c.width = c.height = 150;
      const g = c.getContext('2d');
      if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для капчи');
      box.append(c); grid.append(box); this.tiles.push({ box, g });
    }
    this.button.textContent = 'Подтвердить';
    this.cursor.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M4 2l15 11-7 1.2L8.6 21z" fill="#fff" stroke="#1b1a2b" stroke-width="2" stroke-linejoin="round"/></svg>';
    foot.append(this.msg, this.button);
    this.root.append(this.style, head, grid, foot, this.cursor);
  }

  get active(): boolean { return this.left > 0; }

  open(seconds: number): void {
    const fresh = this.left <= 0, again = this.melting;
    this.left = Math.max(this.left, seconds);
    if (!fresh && !again) return;
    this.melting = false; this.round = 0;
    this.root.getAnimations().forEach((a) => a.cancel());
    // Прозрачность ведёт только update(): тронь её и анимация, они бы спорили.
    this.root.animate(fresh
      ? [{ transform: 'translate(-50%,-50%) scale(.3) rotate(-7deg)' }, { transform: 'translate(-50%,-50%) scale(1.06) rotate(1.5deg)', offset: 0.65 }, { transform: 'translate(-50%,-50%)' }]
      : [{ transform: 'translate(-50%,-50%) scale(1.08) rotate(1.5deg)' }, { transform: 'translate(-50%,-50%)' }], { duration: fresh ? 300 : 200, easing: 'ease-out' });
    if (fresh) { this.shown = 0; this.root.style.opacity = '0'; this.root.style.display = 'block'; addEventListener('mousedown', this.onClick); }
    this.deal();
  }

  /** Раздать новое задание; задания не повторяются, пока не кончится вся колода. */
  private deal(): void {
    if (!this.bag.length) this.bag = TASKS.map((_, i) => i).sort(() => Math.random() - 0.5);
    const t = TASKS[this.bag.pop()!];
    this.title.textContent = t.what; this.sub.textContent = t.sub;
    this.title.style.fontSize = t.what.length > 22 ? '3.2vmin' : '';
    const seed = (Math.random() * 97) | 0;
    this.tiles.forEach((x, i) => { x.box.classList.remove('on'); drawPicture(x.g, 150, t.pics[(i * 5 + seed) % t.pics.length], seed + i * 5 + (i >> 1)); });
    this.say(this.round ? 'Ладно, ещё раз. Не позорьтесь.' : 'Нажмите на картинки. Ах да, вы же стреляете.', '');
    this.order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 4);
    this.step = 0; this.wait = 0.24;
  }

  private say(t: string, kind: '' | 'bad' | 'ok'): void { this.msg.textContent = t; this.msg.className = `dzc-m ${kind}`; }
  private point(e: HTMLElement): void {
    const r = this.root.getBoundingClientRect(), b = e.getBoundingClientRect(), k = this.root.offsetWidth / Math.max(1, r.width);
    this.cursor.style.transform = `translate(${(b.left - r.left + b.width * (0.4 + Math.random() * 0.25)) * k}px, ${(b.top - r.top + b.height * (0.4 + Math.random() * 0.25)) * k}px)`;
  }
  private shake(power: number): void {
    this.root.animate([0, -1, 0.8, -0.6, 0.4, 0].map((v) => ({ transform: `translate(calc(-50% + ${v * power}vmin), -50%) rotate(${v * power * 0.35}deg)` })), { duration: 330 });
  }

  private tease(): void {
    if (this.melting) return;
    this.say(TEASE[(Math.random() * TEASE.length) | 0], 'bad'); this.shake(0.9);
    const on = this.tiles.filter((t) => t.box.classList.contains('on'));
    if (on.length) on[(Math.random() * on.length) | 0].box.classList.remove('on');
  }

  update(dt: number): void {
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) { this.close(); return; }
    const want = cover(this.left);
    this.shown = Math.min(want, this.shown + dt / RISE); this.root.style.opacity = this.shown.toFixed(3);
    if (this.left < FADE) {
      if (!this.melting) { this.melting = true; this.say('Ладно, идите. Робот.', 'ok'); }
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    this.next();
  }

  /** Сценарий: навёл — щёлкнул — навёл… — «Подтвердить» — отказ — новое задание. */
  private next(): void {
    const n = this.order.length, i = this.step >> 1;
    if (i < n) {
      const t = this.tiles[this.order[i]].box;
      if (this.step & 1) { t.classList.add('on'); this.wait = 0.05; } else { this.point(t); this.wait = 0.17; }
    } else if (this.step === n * 2) { this.point(this.button); this.wait = 0.2; }
    else if (this.step === n * 2 + 1) {
      this.button.animate([{ transform: 'scale(.88)' }, { transform: 'scale(1)' }], { duration: 160 });
      this.say(LIES[(Math.random() * LIES.length) | 0], 'bad'); this.shake(1.6); this.wait = 0.95;
    } else { this.round++; this.deal(); return; }
    this.step++;
  }

  private close(): void {
    this.left = 0; this.melting = false; this.root.style.display = 'none';
    this.root.getAnimations().forEach((a) => a.cancel());
    removeEventListener('mousedown', this.onClick);
  }
  clear(): void { this.close(); }
}
