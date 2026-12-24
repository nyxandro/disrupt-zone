/** Засветки, крестик попадания, тильт и серая пелена смерти. Только DOM: перерисовки — забота браузера. */
const CSS = `
.dzo{position:absolute;inset:0;pointer-events:none;opacity:0}
.dzo-dead{backdrop-filter:grayscale(1) contrast(1.12) brightness(.78);background:radial-gradient(ellipse at center,transparent 45%,rgba(8,6,20,.62) 100%);transition:opacity .55s ease-out}
.dzo-tilt{background:radial-gradient(ellipse at center,transparent 46%,rgba(255,24,44,.3) 78%,rgba(214,0,28,.74) 100%);transition:opacity .25s}
.dzo-tilt.on{animation:dzo-beat .62s ease-in-out infinite}
@keyframes dzo-beat{0%,100%{opacity:.5}18%{opacity:1}36%{opacity:.62}54%{opacity:.9}}
.dzo-vein{position:absolute;width:13vmin;height:13vmin;opacity:0;transform:scale(.2);transition:opacity .2s,transform .3s cubic-bezier(.3,1.9,.5,1)}
.dzo-vein.on{opacity:1;transform:scale(1);animation:dzo-vein .31s ease-in-out infinite alternate}
@keyframes dzo-vein{from{transform:scale(.9) rotate(-5deg)}to{transform:scale(1.14) rotate(6deg)}}
.dzo-pee{background:radial-gradient(ellipse at center,transparent 38%,rgba(255,205,0,.2) 72%,rgba(228,150,0,.52) 100%)}
.dzo-wet{background:radial-gradient(ellipse at center,transparent 50%,rgba(120,205,255,.16) 80%,rgba(60,150,230,.34) 100%)}
.dzo-low{background:radial-gradient(ellipse at center,transparent 50%,rgba(255,0,40,.3) 82%,rgba(190,0,30,.78) 100%)}
.dzo-arc{position:absolute;left:50%;top:50%;width:64vmin;height:64vmin;margin:-32vmin 0 0 -32vmin;opacity:0}
.dzo-hit{position:absolute;left:50%;top:50%;width:9vmin;height:9vmin;margin:-4.5vmin 0 0 -4.5vmin;opacity:0;overflow:visible}`;

const div = (cls: string, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
const VEIN = '<svg viewBox="0 0 100 100" width="100%" height="100%"><g fill="none" stroke-linecap="round" transform="rotate(12 50 50)"><g id="v" stroke="#1b1a2b" stroke-width="17"><path d="M60 14q1 25 26 26M40 14q-1 25-26 26M60 86q1-25 26-26M40 86q-1-25-26-26"/></g><g stroke="#ff2438" stroke-width="9"><path d="M60 14q1 25 26 26M40 14q-1 25-26 26M60 86q1-25 26-26M40 86q-1-25-26-26"/></g></g></svg>';
const ARC = '<svg viewBox="-50 -50 100 100" width="100%" height="100%" style="overflow:visible"><g stroke="#1b0008" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round" fill="#ff1f3a"><path d="M-27 -36A45 45 0 0 1 27 -36Q0 -39 -27 -36Z"/><path d="M-6 -46.5L0 -54L6 -46.5Q0 -47.5 -6 -46.5Z"/></g></svg>';
const ticks = (c: string, a: number, b: number, w: number) => [45, 135, 225, 315].map((r) => `<path d="M0 ${-a}V${-b}" transform="rotate(${r})" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
const mark = (body: string) => `<svg viewBox="-50 -50 100 100" width="100%" height="100%" style="overflow:visible">${body}</svg>`;
const HITS = {
  body: mark(ticks('#1b1a2b', 15, 31, 8) + ticks('#ffffff', 15, 31, 4)),
  head: mark(ticks('#1b1a2b', 14, 38, 11) + ticks('#ffd23f', 14, 38, 6) + '<circle r="44" fill="none" stroke="#ff6b35" stroke-width="4"/><path d="M0 -58l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffd23f" stroke="#1b1a2b" stroke-width="3"/>'),
  kill: mark(ticks('#1b1a2b', 12, 46, 14) + ticks('#ff2438', 12, 46, 8) + `<g transform="rotate(45)">${ticks('#ff2438', 34, 46, 4)}</g>`
    + '<g transform="translate(0 -74) scale(.62)"><path d="M0-32c30 0 36 32 20 42v15h-40V10C-36 0-30-32 0-32z" fill="#fff8ea" stroke="#1b1a2b" stroke-width="7"/><path d="M-20-9l12 10m0-10l-12 10M8-9L20 1m0-10L8 1M-7 25v-8m7 8v-8m7 8v-8" stroke="#1b1a2b" stroke-width="5" stroke-linecap="round"/></g>'),
};

export class Flashes {
  readonly root = div('dzo');
  private readonly dead = div('dzo dzo-dead'); private readonly tilt = div('dzo dzo-tilt'); private readonly pee = div('dzo dzo-pee');
  private readonly wet = div('dzo dzo-wet'); private readonly low = div('dzo dzo-low');
  private readonly veins = [['4%', '9%'], ['86%', '14%'], ['7%', '70%']].map(([x, y]) => { const v = div('dzo-vein', VEIN); v.style.left = x; v.style.top = y; return v; });
  private readonly arcs = Array.from({ length: 5 }, () => div('dzo-arc', ARC));
  private readonly sides = Array.from({ length: 3 }, () => div('dzo'));
  private readonly hits = { body: div('dzo-hit', HITS.body), head: div('dzo-hit', HITS.head), kill: div('dzo-hit', HITS.kill) };
  private nextArc = 0; private nextSide = 0;
  /** Что сейчас стоит в стилях: лишний раз DOM не трогаем. */
  private readonly shown = { dead: -1, tilt: -1, pee: -1, wet: -1, low: -1 };
  private t = 0;

  constructor() {
    const style = document.createElement('style'); style.textContent = CSS;
    this.root.style.opacity = '1';
    this.root.append(style, this.dead, this.pee, this.wet, this.low, this.tilt, ...this.sides, ...this.veins, ...this.arcs, this.hits.body, this.hits.head, this.hits.kill);
  }

  private level(key: 'dead' | 'pee' | 'wet' | 'low', v: number): void {
    const q = Math.round(v * 40) / 40;
    if (this.shown[key] === q) return;
    this.shown[key] = q; this[key].style.opacity = String(q);
    // backdrop-filter стоит денег, даже когда слой прозрачен
    if (key === 'dead') this.dead.style.visibility = q > 0 ? 'visible' : 'hidden';
  }

  update(dt: number, s: { pee: number; wet: number; hp: number; maxHp: number; tilt: boolean; dead: boolean }): void {
    this.t += dt;
    this.level('dead', s.dead ? 1 : 0);
    this.level('pee', Math.min(1, s.pee * 1.1)); this.level('wet', Math.min(1, s.wet) * 0.8);
    const k = s.dead ? 0 : Math.max(0, 1 - s.hp / (s.maxHp * 0.35));
    this.level('low', k > 0 ? k * (0.62 + 0.38 * Math.sin(this.t * (5 + k * 5))) : 0);
    if (this.shown.tilt !== +s.tilt) {
      this.shown.tilt = +s.tilt; this.tilt.style.opacity = s.tilt ? '.8' : '0'; this.tilt.classList.toggle('on', s.tilt);
      this.veins.forEach((v, i) => { v.style.transitionDelay = `${i * 70}ms`; v.classList.toggle('on', s.tilt); });
    }
  }

  hurt(angle: number, dmg: number): void {
    const k = Math.min(1, 0.35 + dmg / 55), a = this.arcs[this.nextArc]; this.nextArc = (this.nextArc + 1) % this.arcs.length;
    const rot = `rotate(${angle}rad)`;
    a.getAnimations().forEach((x) => x.cancel());
    a.animate([{ transform: `${rot} scale(1.35)`, opacity: 0 }, { transform: `${rot} scale(${0.94 + k * 0.1})`, opacity: 0.55 + k * 0.45, offset: 0.1 }, { transform: `${rot} scale(1)`, opacity: 0.4 + k * 0.4, offset: 0.55 }, { transform: `${rot} scale(1.03)`, opacity: 0 }], { duration: 550 + k * 650, easing: 'ease-out' });
    const s = this.sides[this.nextSide]; this.nextSide = (this.nextSide + 1) % this.sides.length;
    s.style.background = `radial-gradient(ellipse 75% 75% at ${50 + Math.sin(angle) * 58}% ${50 - Math.cos(angle) * 58}%, rgba(255,16,44,${0.3 + k * 0.5}), rgba(255,16,44,${0.1 + k * 0.12}) 55%, transparent 100%)`;
    s.getAnimations().forEach((x) => x.cancel());
    s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 + k * 420, easing: 'ease-out' });
  }

  hitmarker(head: boolean, kill: boolean): void {
    const e = kill ? this.hits.kill : head ? this.hits.head : this.hits.body;
    e.getAnimations().forEach((x) => x.cancel());
    const spin = kill ? 45 : 0;
    e.animate([{ transform: `scale(${kill ? 2.1 : 1.55}) rotate(${-spin}deg)`, opacity: 0.2 }, { transform: 'scale(.9)', opacity: 1, offset: kill ? 0.18 : 0.3 }, { transform: 'scale(1.04)', opacity: 1, offset: kill ? 0.7 : 0.6 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: kill ? 720 : head ? 420 : 240, easing: 'ease-out' });
  }

  clear(): void {
    this.level('dead', 0); this.level('pee', 0); this.level('wet', 0); this.level('low', 0);
    if (this.shown.tilt !== 0) { this.shown.tilt = 0; this.tilt.style.opacity = '0'; this.tilt.classList.remove('on'); this.veins.forEach((v) => v.classList.remove('on')); }
    for (const e of [...this.arcs, ...this.sides, ...Object.values(this.hits)]) e.getAnimations().forEach((x) => x.cancel());
  }
}
