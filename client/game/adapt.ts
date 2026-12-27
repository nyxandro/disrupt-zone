/**
 * Автокачество: по длительности кадров решает, когда снизить чёткость картинки, когда облегчить эффекты и когда просить помощи у игрока.
 * Чистое правило, без браузера и видеокарты: время кадров приходит снаружи, решения уходят наружу. Все времена в секундах.
 */

/** Начало боя не судим: там доезжают последние рисунки. После паузы и отлучки на другую вкладку хватает короткой передышки. */
const SETTLE = 3, BREATH = 0.75;
/** Окно замера: столько времени и не меньше стольких кадров. */
const WINDOW = 1.25, FRAMES = 6;
/** Кадр длиннее — медленно (меньше 46 в секунду). Снижая чёткость, метим чуть быстрее, иначе застряли бы на самой границе. */
const SLOW = 0.0215, GOAL = 0.0176;
/** Советовать «Низкое» начинаем только ниже 40 кадров в секунду: на 42 играть можно, а надпись посреди боя мешает. */
const HARD = 0.025;
/** Кадр длиннее — игрок уходил на другую вкладку: это не замер. */
const AWAY = 1;
const LEAST = 0.6;
/** На сколько чёткость поднимается с каждым новым боем. */
const NOTCH = 0.15;
/** Если от числа точек зависит меньшая доля кадра, тормозит не видеокарта. Это выигрыш меньше 10 % при спуске со 100 до 60 % чёткости. */
const SHARE = 0.156;
/** Во сколько раз медленнее должно стать, чтобы снова пробовать снижение, которое однажды не помогло. */
const WORSE = 1.25;

/** Что поменялось: чёткость или облегчённый режим; пора посоветовать «Низкое». */
export type Verdict = 'changed' | 'advise';

export class Tuner {
  /** Доля полной чёткости, 0.6..1. */
  scale = 1;
  /** Облегчённый режим: меньше частиц, без пылинок и лучей, тени реже, без искажения от воды. */
  light = false;

  private rest = SETTLE;
  private sum = 0;
  private frames = 0;
  private longest = 0;
  /** Медленные окна подряд и сумма их средних кадров. */
  private bad = 0;
  private total = 0;
  /** Кадр и чёткость до первого снижения в этом бою: с ними сравниваем, помогло ли. */
  private before = 0;
  private beforeScale = 1;
  /** При каком кадре снижение чёткости оказалось напрасным; помним и в следующих боях. */
  private vain = 0;
  private raised = false;
  private advised = false;

  /** Новый бой: прошлый мог быть просто тяжёлым, поэтому чёткость на ступень выше. */
  begin(): void {
    this.scale = Math.min(1, Math.round((this.scale + NOTCH) * 100) / 100);
    this.light = this.raised = this.advised = false; this.before = 0;
    this.pause(); this.rest = SETTLE;
  }
  /** Игрок сменил качество: всё, что знали о прежнем, больше не верно. */
  reset(): void { this.scale = 1; this.vain = 0; this.begin(); }
  /** Кадры сейчас не показательны: начатое окно и счёт медленных окон забываем. */
  pause(): void { this.sum = this.frames = this.longest = this.bad = this.total = 0; this.rest = Math.max(this.rest, BREATH); }

  /** Очередной кадр боя: сколько он длился на самом деле. */
  frame(sec: number): Verdict | null {
    if (sec > AWAY) { this.pause(); return null; }
    if (this.rest > 0) { this.rest -= sec; return null; }
    this.sum += sec; this.frames++; this.longest = Math.max(this.longest, sec);
    if (this.sum < WINDOW || this.frames < FRAMES) return null;
    // Без самого длинного кадра: разовая заминка не считается, а постоянная медлительность видна при любой частоте.
    const mean = (this.sum - this.longest) / (this.frames - 1);
    this.sum = this.frames = this.longest = 0;
    if (mean <= SLOW) { this.bad = this.total = 0; return null; }
    this.total += mean;
    if (++this.bad < 2) return null;
    const slow = this.total / 2;
    this.bad = this.total = 0;
    return this.act(slow);
  }

  /** Два медленных окна подряд. Меры по очереди: чёткость, облегчённый режим, совет игроку. */
  private act(mean: number): Verdict | null {
    // Окно после любой перемены пропускаем: новый размер кадра сам даёт рывок.
    this.rest = WINDOW;
    if (this.scale > LEAST && mean > this.vain * WORSE) {
      const next = this.before ? this.second(mean) : this.scale * Math.sqrt(GOAL / mean);
      if (!this.before) { this.before = mean; this.beforeScale = this.scale; }
      this.scale = Math.max(LEAST, Math.floor(next * 100) / 100);
      return 'changed';
    }
    if (this.scale <= LEAST && this.before && !this.raised && this.share(mean) < SHARE) {
      // Единственный подъём внутри боя: картинка не должна скакать туда-сюда.
      this.raised = this.light = true; this.vain = mean; this.scale = 1;
      return 'changed';
    }
    if (!this.light) { this.light = true; return 'changed'; }
    if (this.advised || mean < HARD) return null;
    this.advised = true;
    return 'advise';
  }

  /** Какая доля кадра зависит от числа точек: на сколько он укоротился против того, на сколько убавилось точек. */
  private share(mean: number): number { return (1 - mean / this.before) / (1 - (this.scale / this.beforeScale) ** 2); }
  /** Первого снижения не хватило: по двум замерам видно, сколько времени уходит на точки, а сколько при любой чёткости. */
  private second(mean: number): number {
    const perPixel = (this.before - mean) / (this.beforeScale ** 2 - this.scale ** 2), fixed = mean - perPixel * this.scale ** 2;
    return perPixel > 0 && fixed < GOAL ? Math.min(this.scale * 0.92, Math.sqrt((GOAL - fixed) / perPixel)) : LEAST;
  }
}

/** Честный счёт кадров за полсекунды настоящего времени: среднее мгновенных значений прячет рывки. */
export class Meter {
  fps = 0;
  private frames = 0;
  private time = 0;
  tick(sec: number): void {
    this.frames++; this.time += sec;
    if (this.time >= 0.5) { this.fps = this.frames / this.time; this.frames = this.time = 0; }
  }
}
