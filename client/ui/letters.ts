/** Надписи-наклейки: каждая буква вырезана по контуру и пришлёпнута отдельно. Логотип, объявления, итоги. */
import { h } from './dom';
import { CAP, GLYPHS } from './glyphs';

const NS = 'http://www.w3.org/2000/svg';
/** Поля вокруг буквы под белую кайму, в единицах шрифта. */
const PAD = 85, TOP = CAP + 190, LOW = 150;
const cache = new Map<string, string>();

function pathOf(ch: string): string {
  let d = cache.get(ch);
  if (d === undefined) {
    d = '';
    for (const { pts } of GLYPHS.get(ch)!.contours) {
      pts.forEach((p, i) => {
        if (!p.on) return;
        const prev = pts[i - 1];
        d += i === 0 ? `M${p.x | 0} ${-p.y | 0}` : prev.on ? `L${p.x | 0} ${-p.y | 0}` : `Q${prev.x | 0} ${-prev.y | 0} ${p.x | 0} ${-p.y | 0}`;
      });
      const last = pts[pts.length - 1];
      d += last.on ? 'Z' : `Q${last.x | 0} ${-last.y | 0} ${pts[0].x | 0} ${-pts[0].y | 0}Z`;
    }
    cache.set(ch, d);
  }
  return d;
}

/** Ширина строки в долях кегля: по ней подбирают размер. */
export function measure(text: string): number {
  let w = 0;
  for (const c of text.toUpperCase()) w += (GLYPHS.get(c)?.width ?? 900) + 14;
  return w / 1000;
}

/** fills — цвета букв по кругу; jitter — насколько криво наклеено, градусы. */
export function stickerText(text: string, fills: readonly string[], jitter = 4, cls = ''): HTMLElement {
  const root = h('span', `dz-letters ${cls}`);
  root.setAttribute('role', 'img'); root.setAttribute('aria-label', text);
  let i = 0;
  for (const word of text.toUpperCase().split(/\s+/)) {
    const w = h('span', 'dz-word');
    for (const ch of word) {
      const g = GLYPHS.get(ch);
      const cell = h('span', 'dz-letter');
      // Кривизна постоянная для места буквы: одна и та же надпись не дёргается при перерисовке.
      const r = Math.sin(i * 12.9898 + ch.charCodeAt(0) * 0.37) * jitter;
      cell.style.setProperty('--i', String(i));
      cell.style.setProperty('--r', `${r.toFixed(1)}deg`);
      if (g) {
        cell.style.width = `${(g.width + 14) / 1000}em`;
        const s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', `${-PAD} ${-TOP} ${g.width + PAD * 2} ${TOP + LOW}`);
        s.style.width = `${(g.width + PAD * 2) / 1000}em`;
        s.style.margin = `0 ${-(PAD - 7) / 1000}em`;
        const d = pathOf(ch);
        for (const layer of ['edge', 'rim', 'face']) {
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('d', d); p.setAttribute('class', `dz-l-${layer}`);
          if (layer === 'face') p.style.fill = fills[i % fills.length];
          s.append(p);
        }
        cell.append(s);
      } else { cell.classList.add('dz-letter-raw'); cell.textContent = ch; }
      w.append(cell);
      i++;
    }
    root.append(w);
  }
  return root;
}
