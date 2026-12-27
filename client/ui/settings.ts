import type { Quality, Settings } from '../contracts';
import type { Ctx } from './context';
import { h, Live, segmented, toggle } from './dom';

const QUALITY: readonly { v: Quality; text: string }[] = [{ v: 'low', text: 'Низкое' }, { v: 'medium', text: 'Среднее' }, { v: 'high', text: 'Высокое' }];
const QUALITY_NOTE: Record<Quality, string> = {
  low: 'Для ноутбука, который выдали на работе.',
  medium: 'Красиво, и вентилятор ещё не взлетает.',
  high: 'Для видеокарты, взятой в кредит.',
};
type NumKey = 'sensitivity' | 'fov' | 'master' | 'music' | 'voice';

/** Настройки одинаковы в меню и на паузе; применяются сразу, без кнопки «Сохранить». */
export function settingsForm(ctx: Ctx): HTMLElement {
  const sync: ((s: Settings) => void)[] = [];
  const slider = (key: NumKey, label: string, min: number, max: number, step: number, show: (v: number) => string) => {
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
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  const quality = segmented(ctx.snd, 'Качество картинки', QUALITY, ctx.settings.quality, (v) => ctx.applySettings({ quality: v }));
  const note = new Live(h('p', 'dz-note'));
  const invert = toggle(ctx.snd, 'Инверсия мыши по вертикали', ctx.settings.invertY, (invertY) => ctx.applySettings({ invertY }));
  const full = toggle(ctx.snd, 'Бой на весь экран', ctx.settings.fullscreen, (fullscreen) => ctx.applySettings({ fullscreen }));
  const fps = toggle(ctx.snd, 'Показывать FPS и пинг', ctx.settings.showFps, (showFps) => ctx.applySettings({ showFps }));
  sync.push((s) => { quality.set(s.quality); note.set(QUALITY_NOTE[s.quality]); invert.set(s.invertY); fps.set(s.showFps); full.set(s.fullscreen); });

  const el = h('div', 'dz-settings',
    h('section', '', h('h3', 'dz-h3', 'Мышь и обзор'),
      slider('sensitivity', 'Чувствительность', 0.1, 4, 0.05, (v) => v.toFixed(2).replace('.', ',')),
      slider('fov', 'Угол обзора', 60, 110, 1, (v) => `${Math.round(v)}°`),
      invert.el),
    h('section', '', h('h3', 'dz-h3', 'Звук'),
      slider('master', 'Общая громкость', 0, 1, 0.05, pct),
      slider('music', 'Музыка', 0, 1, 0.05, pct),
      slider('voice', 'Голоса в истории', 0, 1, 0.05, pct)),
    h('section', 'dz-set-wide', h('h3', 'dz-h3', 'Картинка'), h('div', 'dz-set-2', h('div', '', quality.el, note.el), h('div', '', fps.el, full.el, h('p', 'dz-note', 'Тогда Ctrl+W не закроет вкладку (Chrome, Edge)')))));
  const apply = (s: Settings) => { for (const f of sync) f(s); };
  ctx.onSettings(apply);
  apply(ctx.settings);
  return el;
}
