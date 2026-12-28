import type { Quality, Settings } from '../contracts';
import type { Ctx } from './context';
import { Flag, h, Live, Mover, segmented, toggle } from './dom';

const QUALITY: readonly { v: Quality; text: string }[] = [{ v: 'low', text: 'Низкое' }, { v: 'medium', text: 'Среднее' }, { v: 'high', text: 'Высокое' }];
const QUALITY_NOTE: Record<Quality, string> = {
  low: 'Для ноутбука, который выдали на работе.',
  medium: 'Красиво, и вентилятор ещё не взлетает.',
  high: 'Для видеокарты, взятой в кредит.',
};
type NumKey = 'sensitivity' | 'fov' | 'master' | 'music' | 'voice' | 'mic' | 'people';
type Slider = (key: NumKey, label: string, min: number, max: number, step: number, show: (v: number) => string) => HTMLElement;
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Настройки одинаковы в меню и на паузе; применяются сразу, без кнопки «Сохранить». */
export function settingsForm(ctx: Ctx): HTMLElement {
  const sync: ((s: Settings) => void)[] = [];
  const slider: Slider = (key, label, min, max, step, show) => {
    const out = new Live(h('output', 'dz-range-v'));
    const input = h('input', 'dz-range');
    Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step) });
    input.setAttribute('aria-label', label);
    const paint = (v: number) => {
      input.style.setProperty('--k', String(Math.min(1, Math.max(0, (v - min) / (max - min)))));
      out.set(show(v));
    };
    input.addEventListener('input', () => ctx.applySettings({ [key]: Number(input.value) }));
    input.addEventListener('change', () => ctx.snd.play('uiClick'));
    // Стрелки двигают ползунок, а не героя.
    input.addEventListener('keydown', (e) => e.stopPropagation());
    sync.push((s) => { if (Number(input.value) !== s[key]) input.value = String(s[key]); paint(s[key]); });
    return h('label', 'dz-set-row', h('span', 'dz-set-l', label), input, out.el);
  };

  const quality = segmented(ctx.snd, 'Качество картинки', QUALITY, ctx.settings.quality, (v) => ctx.applySettings({ quality: v }));
  const note = new Live(h('p', 'dz-note'));
  const invert = toggle(ctx.snd, 'Инверсия мыши по вертикали', ctx.settings.invertY, (invertY) => ctx.applySettings({ invertY }));
  const full = toggle(ctx.snd, 'Бой на весь экран', ctx.settings.fullscreen, (fullscreen) => ctx.applySettings({ fullscreen }));
  const fps = toggle(ctx.snd, 'FPS и пинг на экране', ctx.settings.showFps, (showFps) => ctx.applySettings({ showFps }));
  sync.push((s) => { quality.set(s.quality); note.set(QUALITY_NOTE[s.quality]); invert.set(s.invertY); fps.set(s.showFps); full.set(s.fullscreen); });
  const talk = voiceSection(ctx, slider);
  sync.push(talk.set);

  const el = h('div', 'dz-settings',
    h('section', '', h('h3', 'dz-h3', 'Мышь и обзор'),
      slider('sensitivity', 'Чувствительность', 0.1, 4, 0.05, (v) => v.toFixed(2).replace('.', ',')),
      slider('fov', 'Угол обзора', 60, 110, 1, (v) => `${Math.round(v)}°`),
      invert.el),
    h('section', '', h('h3', 'dz-h3', 'Звук'),
      slider('master', 'Общая громкость', 0, 1, 0.05, pct),
      slider('music', 'Музыка', 0, 1, 0.05, pct),
      slider('voice', 'Голоса в истории', 0, 1, 0.05, pct)),
    talk.el,
    h('section', 'dz-set-wide', h('h3', 'dz-h3', 'Картинка'), quality.el, note.el, h('div', 'dz-set-2', fps.el, full.el), h('p', 'dz-note', 'На весь экран Ctrl+W не закроет вкладку (Chrome, Edge)')));
  const apply = (s: Settings) => { for (const f of sync) f(s); };
  ctx.onSettings(apply);
  apply(ctx.settings);
  return el;
}

/** Живые голоса людей: выключатель, две громкости и проверка микрофона. */
function voiceSection(ctx: Ctx, slider: Slider) {
  const on = toggle(ctx.snd, 'Говорить и слышать', ctx.settings.talk, (talk) => ctx.applySettings({ talk }));
  const test = micTest(ctx);
  const knobs = [slider('mic', 'Мой микрофон', 0, 2, 0.05, pct), slider('people', 'Голоса игроков', 0, 1, 0.05, pct)];
  const el = h('section', 'dz-set-voice', h('h3', 'dz-h3', 'Голосовая связь'), on.el, ...knobs, test.row, test.note);
  const off = new Flag(el, 'is-off');
  let able = true;
  const paint = (talk: boolean) => {
    const use = able && talk;
    off.set(!use);
    (on.el as HTMLButtonElement).disabled = !able;
    test.enable(use);
    for (const k of knobs) k.querySelector('input')!.disabled = !use;
  };
  void (async () => {
    const bad = await ctx.actions.voiceSupport();
    if (bad) { able = false; paint(false); test.say(`${bad.message} (${bad.code})`); }
  })();
  return { el, set(s: Settings) { on.set(s.talk); paint(s.talk); } };
}

/** Проверка идёт столько, мс; через столько тишины говорим, что микрофон молчит. */
const TEST_MS = 10_000, HUSH_MS = 2000, TICK_MS = 200;
/** Громкость, ниже которой звука нет вовсе; ниже второй тебя еле слышно; выше третьей — уже крик. */
const QUIET = 0.06, FAINT = 0.4, SHOUT = 0.95;
const HINT = 'Проверь заранее: браузер спросит разрешение здесь, а не посреди боя.', OFF = 'Выключено: ты молчишь, никого не слышишь, микрофон закрыт.';

function micTest(ctx: Ctx) {
  const fill = h('i'), bar = h('span', 'dz-vu', fill), move = new Mover(fill, 0.02, (v) => `scaleX(${v})`);
  const label = new Live(h('span')), btn = ctx.snd.button('', 'dz-btn dz-btn-mic', () => { if (timer) stop(HINT); else void start(); });
  btn.append(label.el);
  const row = h('div', 'dz-set-mic', btn, bar), note = new Live(h('p', 'dz-note'));
  note.el.setAttribute('role', 'status');
  // Каждая проверка со своим номером: опоздавший ответ браузера на прошлую не должен трогать новую.
  // shown — полоска; near — самое громкое за последние секунды: в паузе между словами приговор не меняется.
  let run = 0, timer = 0, shown = 0, near = 0, top = 0, since = Infinity;
  label.set('Проверить микрофон'); note.set(HINT);

  const verdict = (loud: number): string =>
    ctx.settings.mic === 0 ? '«Мой микрофон» на нуле: тебя никто не услышит.'
      : loud < QUIET ? 'Тишина. Микрофон точно включён?'
        : loud < FAINT ? 'Тебя еле слышно. Прибавь «Мой микрофон».'
          : loud > SHOUT ? 'Слышно отлично. И соседям тоже.' : 'Слышно отлично.';

  function stop(text: string) {
    run++; clearInterval(timer); timer = 0; since = Infinity;
    move.set(0); label.set('Проверить микрофон'); note.set(text);
    void ctx.actions.testMic(null);
  }
  async function start() {
    const mine = ++run;
    shown = near = top = 0;
    label.set('Хватит'); note.set('Открываю микрофон. Если браузер спросит, разреши.');
    timer = window.setInterval(tick, TICK_MS);
    const bad = await ctx.actions.testMic((level) => {
      if (mine !== run) return;
      shown = Math.max(level, shown - 0.03); near = Math.max(level, near - 0.003); top = Math.max(top, level);
      move.set(shown);
    });
    if (mine !== run) return;
    if (bad) { stop(`${bad.message} (${bad.code})`); return; }
    since = performance.now(); note.set('Скажи что-нибудь гадкое.');
  }
  function tick() {
    // Закрыли паузу, ушли на другую вкладку меню или в бой: микрофон без присмотра не оставляем.
    if (!row.checkVisibility({ visibilityProperty: true })) { stop(HINT); return; }
    const spent = performance.now() - since;
    if (spent > TEST_MS) stop(top >= FAINT ? `${verdict(top)} В бою держи B и говори.` : verdict(top));
    else if (near >= QUIET || spent > HUSH_MS) note.set(verdict(near));
  }
  return {
    row, note: note.el,
    say(text: string) { note.set(text); },
    enable(use: boolean) {
      if (btn.disabled === !use) return;
      btn.disabled = !use;
      if (timer) stop(OFF); else note.set(use ? HINT : OFF);
    },
  };
}
