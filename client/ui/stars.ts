/** Премии за уровень: до трёх звёзд. */
import { h, markup } from './dom';

export const MAX_STARS = 3;
const STAR = 'm12 1.500 3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18.100l-6.500 3.500 1.300-7.300L1.500 9.200l7.300-1z';
/** Звезда наклейкой; пустая — контур. */
export const star = (on: boolean, cls = ''): HTMLElement => markup(`<svg class="dz-star ${on ? 'is-on' : ''} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`);
export function stars(n: number, cls = ''): HTMLElement {
  const el = h('span', `dz-stars ${cls}`, ...Array.from({ length: MAX_STARS }, (_, i) => star(i < n)));
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Премий: ${n} из ${MAX_STARS}`);
  return el;
}
