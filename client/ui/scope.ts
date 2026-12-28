/** Прицел рельсы: чёрный экран с окном и оверлеем бенчмарка видеокарты по бокам. */
import { W, WEAPONS } from '../../shared/weapons';
import type { HudFrame } from '../contracts';
import { Flag, h, Live, markup } from './dom';

const stat = (label: string, cls = '') => {
  const v = new Live(h('b', cls));
  return { v, el: h('div', 'dz-osd-r', h('span', '', label), v.el) };
};

/** С какого разброса прицел уже врёт из-за своих ног. На тросе и джетпаке он 0,03, и стоять там не выйдет: за это не ругаем. */
const SHAKY = 0.032;

export function createScope() {
  const mag = WEAPONS[W.RAIL].mag;
  const temp = stat('Видеокарта'), fan = stat('Вентиляторы'), vram = stat('Видеопамять'), buf = stat('Кадров в буфере'), fps = stat('FPS'), ping = stat('Задержка');
  vram.v.set('24 / 24 ГБ');
  // График едет сам: рисунок повторяется дважды, CSS сдвигает его ровно на половину.
  let d = 'M0 60';
  for (let i = 0; i <= 80; i++) {
    const k = i % 40;
    d += `L${i * 6} ${(k === 17 ? 8 : k === 31 ? 22 : 46 + Math.sin(k * 1.9) * 5 + Math.sin(k * 0.63) * 6).toFixed(1)}`;
  }
  const verdict = new Live(h('p', 'dz-osd-v'));
  const warn = new Live(h('p', 'dz-scope-w')), shaky = new Flag(warn.el, 'is-on');
  const ticks = Array.from({ length: 21 }, (_, i) => i - 10).filter((i) => i !== 0)
    .map((i) => { const l = i % 5 === 0 ? 14 : 7; return `<path d="M${i * 22} ${-l}V${l}M${-l} ${i * 22}H${l}"/>`; }).join('');
  const el = h('div', 'dz-scope',
    h('div', 'dz-scope-hole'),
    markup(`<svg class="dz-scope-x" viewBox="-260 -260 520 520" aria-hidden="true"><path d="M-260 0H-26M26 0H260M0 -260V-26M0 26V260"/>${ticks}<circle r="3" class="c"/><path class="b" d="M-60-40V-60H-40M60-40V-60H40M-60 40V60H-40M60 40V60H40"/></svg>`),
    warn.el,
    h('div', 'dz-osd dz-osd-l', h('h3', '', 'RTX 9090'), temp.el, fan.el, vram.el, buf.el),
    h('div', 'dz-osd dz-osd-r2', h('h3', '', 'Время кадра'),
      h('div', 'dz-osd-g', markup(`<svg viewBox="0 0 480 64" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`)),
      fps.el, ping.el, verdict.el));
  const on = new Flag(el, 'is-on');
  const heat = (n: number) => `${61 + (mag - n) * 11} °C`, buffer = (n: number) => `${n} / ${mag}`, millis = (n: number) => `${n} мс`;
  return {
    el,
    update(f: HudFrame) {
      const active = f.alive && f.zoom && f.weapon === W.RAIL;
      on.set(active);
      if (!active) return;
      temp.v.num(f.ammo, heat);
      fan.v.set(f.ammo === mag ? '40%' : f.ammo > 1 ? '85%' : 'взлетаем');
      buf.v.num(f.ammo, buffer);
      fps.v.set(Math.round(f.fps)); ping.v.num(Math.round(f.ping), millis);
      shaky.set(f.spread > SHAKY);
      if (f.spread > SHAKY) warn.set(f.tilt > 0 ? 'Тебя осмеяли, руки трясутся' : 'Стой смирно, мажешь');
      verdict.set(f.aimFoe ? 'Есть на ком прогнать тест. Можно рендерить.' : f.aimName && f.aimTeam !== f.myTeam ? `Цель: ${f.aimName}. Можно рендерить.` : f.ammo === 0 ? (f.spare > 0 ? 'Термопаста вытекла. Перезаряжай.' : 'Видеокарта сдохла. Бери другое.') : 'Ищу, на ком прогнать тест.');
    },
  };
}
