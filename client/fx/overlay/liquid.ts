/** Жидкости на «стекле» экрана: капли, потёки, бахрома сверху и линии скорости. Всё на одном 2D-холсте. */
import type { DropGlass } from '../../contracts';
import { TAU, blobPath, radial, seeded } from '../draw';
import { THICK } from './flashes';

export type Splash = 'pee' | 'water' | 'coffee';
interface Tint { body: string; rim: string; deep: string; shine: string; glint: string; trail: string }
const TINTS: Record<Splash, Tint> = {
  pee: { body: 'rgba(255,208,0,.74)', rim: 'rgba(176,104,0,.85)', deep: 'rgba(232,150,0,.8)', shine: 'rgba(255,250,170,.9)', glint: 'rgba(255,255,255,.95)', trail: 'rgba(255,205,10,.5)' },
  water: { body: 'rgba(214,238,255,.44)', rim: 'rgba(24,60,110,.24)', deep: 'rgba(70,120,180,.46)', shine: 'rgba(240,252,255,.95)', glint: 'rgba(255,255,255,.98)', trail: 'rgba(212,238,255,.28)' },
  coffee: { body: 'rgba(112,62,28,.84)', rim: 'rgba(58,26,8,.8)', deep: 'rgba(92,48,20,.86)', shine: 'rgba(178,112,60,.5)', glint: 'rgba(255,236,214,.5)', trail: 'rgba(98,52,22,.78)' },
};
const KINDS: readonly Splash[] = ['pee', 'water', 'coffee'];
const SHAPES = 5, SPRITE = 160;
/** Запас общий на все жидкости: хватает на полный экран воды и мочу поверх. */
const MAX = 170;
/** Капель воды на полностью мокром экране и сколько прилетает с каждым попаданием. */
const WET = 60, PER_HIT = 5;
/** Как часто вода попадает в середину экрана: сам прицел бережёт круг AIM, вокруг него капли пусть мешают. */
const WET_CENTER = 0.6;
/** Круг вокруг прицела, куда крупные капли воды не попадают, а стекают мимо; в долях высоты экрана. */
const AIM = 0.12, SMALL = 0.018;
const TRAIL = 12;
const DRIPS = 15;

interface Drop {
  kind: number; shape: number; x: number; y: number; r: number; vy: number; angle: number;
  /** Сколько ещё висит на месте, прежде чем сползти. */
  hold: number; age: number; life: number; wob: number; squash: number;
  /** Хвост: координаты прошлых положений, от старых к новым. */
  trail: Float32Array; points: number; step: number; on: boolean; big: boolean;
}

function sprite(kind: Splash, shape: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = SPRITE;
  const g = c.getContext('2d');
  if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для капель на экране');
  const t = TINTS[kind], m = SPRITE / 2, r = m * 0.72, coffee = kind === 'coffee', messy = coffee ? 0.5 : 0.16 + shape * 0.03;
  const path = () => blobPath(g, m, m, coffee ? r * 1.1 : r, coffee ? 15 + shape * 2 : 7 + shape, messy, seeded(100 + shape * 17 + KINDS.indexOf(kind)));
  // Вода просвечивает: сверху темнее, снизу собирает свет. С ободком по кругу она выходила мыльным пузырём.
  const water = kind === 'water', f = water ? g.createLinearGradient(m, m - r, m, m + r) : g.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r * 1.05);
  f.addColorStop(water ? 1 : 0, t.body); f.addColorStop(water ? 0.45 : 0.62, t.body); f.addColorStop(water ? 0 : 1, t.deep);
  path(); g.fillStyle = f; g.fill();
  g.save(); path(); g.clip();
  // Свет собирается у нижнего края капли, тень — у верхнего: так читается объём
  g.lineWidth = coffee ? 6 : 11; g.strokeStyle = t.rim; g.save(); g.translate(0, 4); g.filter = 'blur(3px)'; path(); g.stroke(); g.restore();
  g.filter = 'blur(5px)'; g.strokeStyle = t.shine; g.lineWidth = 9; g.beginPath(); g.arc(m, m, r * 0.72, 0.35, 2.4); g.stroke(); g.filter = 'none';
  g.restore();
  g.save(); g.translate(m - r * 0.36, m - r * 0.4); g.rotate(-0.7); g.scale(1, coffee ? 0.3 : 0.55); radial(g, 0, 0, r * (coffee ? 0.18 : 0.26), [[0, t.glint], [0.65, t.glint], [1, 'rgba(255,255,255,0)']]); g.restore();
  if (coffee) { const q = seeded(40 + shape); g.fillStyle = t.deep; for (let i = 0; i < 22; i++) { const a = q() * TAU, d = r * (0.85 + q() * 0.5); g.beginPath(); g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 1.5 + q() * 6, 0, TAU); g.fill(); } }
  return c;
}

export class Liquid {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  private readonly sprites: HTMLCanvasElement[][];
  private readonly drops: Drop[] = [];
  private w = 0; private h = 0;
  private t = 0;
  private goo = 0;
  private acc = 0;
  /** Сколько капель воды сейчас на экране и сколько он вмещает. */
  private water = 0; private room = WET;
  private lines = 0;
  private dirty = false;
  private readonly drip = Array.from({ length: DRIPS }, () => ({ len: 0.4 + Math.random() * 0.6, sp: 0.35 + Math.random() * 0.7, ph: Math.random() * 6 }));
  private readonly px = new Float32Array(DRIPS); private readonly py = new Float32Array(DRIPS);

  constructor() {
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для эффектов на экране');
    this.g = g;
    this.sprites = KINDS.map((k) => Array.from({ length: SHAPES }, (_, i) => sprite(k, i)));
    for (let i = 0; i < MAX; i++) this.drops.push({ kind: 0, shape: 0, x: 0, y: 0, r: 0, vy: 0, angle: 0, hold: 0, age: 0, life: 0, wob: 0, squash: 0, trail: new Float32Array(TRAIL * 2), points: 0, step: 0, on: false, big: false });
    this.resize();
  }

  /** Холст не больше ~1 Мп: жидкость мягкая, на 4K разницы не видно, а рисовать впятеро дешевле. */
  resize(): void {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), k = Math.min(1, Math.sqrt(1e6 / (w * h)));
    this.w = this.canvas.width = Math.round(w * k); this.h = this.canvas.height = Math.round(h * k);
    this.dirty = false;
  }

  /** center — насколько часто капля попадает в середину экрана, 0..1: прицел должен оставаться видимым. side — с какой стороны плеснули, -1..1. */
  private add(kind: Splash, r: number, center: number, side = 0): void {
    const d = this.drops.find((x) => !x.on);
    if (!d) return;
    let x = 0, y = 0;
    for (let i = 0; i < 8; i++) {
      x = Math.random() * this.w; y = Math.random() * this.h * 0.96;
      const e = ((x / this.w - 0.5) / 0.3) ** 2 + ((y / this.h - 0.5) / 0.34) ** 2;
      if (e > 1 || Math.random() < center * e) break;
    }
    // Плеснули сбоку — больше достаётся этой стороне, но не только ей.
    if (Math.random() < Math.abs(side) * 0.6 && x / this.w > 0.5 !== side > 0) x = this.w - x;
    d.kind = KINDS.indexOf(kind); d.shape = (Math.random() * SHAPES) | 0; d.x = x; d.y = y; d.r = r; d.vy = 0;
    d.angle = kind === 'coffee' ? Math.random() * TAU : (Math.random() - 0.5) * 0.8;
    d.big = r > this.h * 0.035; d.hold = kind === 'water' ? Math.random() * 0.7 : 0.25 + Math.random() * (kind === 'coffee' ? 2.4 : 1.8);
    d.age = 0; d.life = kind === 'water' ? 1.6 + Math.random() * 1.6 : kind === 'coffee' ? 4.5 + Math.random() * 2 : 4 + Math.random() * 3;
    d.wob = Math.random() * 6; d.squash = 1; d.points = 0; d.step = 0; d.on = true;
    if (kind === 'water') { this.water++; this.dodge(d, 0); }
  }
  /** Размер капли воды: мелочи много, крупных единицы. */
  private bead(): number { return this.h * (0.01 + Math.random() ** 1.5 * 0.08); }
  /** Крупная капля обтекает круг прицела. */
  private dodge(d: Drop, run: number): void {
    if (d.r < this.h * SMALL) return;
    const dx = d.x - this.w / 2 || 1, dy = d.y - this.h / 2, l = Math.hypot(dx, dy), out = this.h * AIM + d.r;
    if (l >= out) return;
    d.x = this.w / 2 + (dx / l) * out + Math.sign(dx) * run; d.y = this.h / 2 + (dy / l) * out;
  }

  /** Попала струя воды; angle — откуда бьют, 0 — спереди. */
  jet(angle: number): void { for (let i = 0; i < PER_HIT && this.water < this.room; i++) this.add('water', this.bead(), WET_CENTER, Math.sin(angle)); }

  splash(kind: 'pee' | 'coffee', power: number): void {
    const u = this.h, n = kind === 'coffee' ? 14 : 26;
    for (let i = 0; i < n * power; i++) { const b = Math.random(); this.add(kind, u * (kind === 'coffee' ? 0.03 + b * b * 0.13 : 0.008 + b * b * b * 0.07), kind === 'coffee' ? 0.12 : 0.3); }
  }

  update(dt: number, s: { pee: number; soak: number; glass: DropGlass | null; boost: boolean; zoom: number }): void {
    this.t += dt;
    const u = this.h, center = 0.22 * (1 - s.zoom * 0.8);
    let pee = 0;
    this.water = 0; this.room = WET * (s.glass ? 1 : THICK);
    for (const d of this.drops) if (d.on) { if (d.kind === 0) pee++; else if (d.kind === 1) this.water++; }
    this.acc += dt;
    if (this.acc > 0.045) {
      this.acc = 0;
      const wantPee = Math.min(1, s.pee) * 44;
      if (pee < wantPee) { const b = Math.random(); this.add('pee', u * (0.01 + b * b * 0.055 * (0.5 + s.pee * 0.7)), center); }
      if (this.water < s.soak * this.room) this.add('water', this.bead(), WET_CENTER);
    }
    const goal = s.pee > 0.12 ? Math.min(1, (s.pee - 0.12) / 0.88) : 0;
    this.goo += (goal - this.goo) * (1 - Math.exp(-(goal > this.goo ? 2.2 : 0.9) * dt));
    if (this.goo < 0.004) this.goo = 0;
    this.lines += ((s.boost ? 1 : 0) - this.lines) * (1 - Math.exp(-7 * dt));
    if (this.lines < 0.02 && !s.boost) this.lines = 0;
    for (const d of this.drops) if (d.on) this.slide(d, dt, u);
    if (s.glass) this.lenses(s.glass);
    const busy = this.goo > 0 || this.lines > 0 || this.drops.some((d) => d.on);
    if (busy) this.draw(s.zoom, !!s.glass);
    else if (this.dirty) { this.g.clearRect(0, 0, this.w, this.h); this.canvas.style.display = 'none'; this.dirty = false; }
  }

  private slide(d: Drop, dt: number, u: number): void {
    d.age += dt; d.hold -= dt; d.squash *= Math.exp(-9 * dt);
    if (d.age > d.life || d.y > this.h + d.r * 2) { d.on = false; return; }
    const heavy = d.r > u * 0.013;
    if (d.hold > 0 || !heavy) return;
    // Капля сползает рывками: то цепляется за стекло, то срывается дальше
    const goal = u * (d.kind === 1 ? 0.75 : d.kind === 2 ? 0.13 : 0.17) * (0.35 + d.r / (u * 0.05)) * (0.35 + Math.max(0, Math.sin(d.age * 2.6 + d.wob)));
    d.vy += (Math.min(goal, u * 1.1) - d.vy) * (1 - Math.exp(-3.5 * dt));
    d.y += d.vy * dt; d.x += Math.sin(d.y * 0.028 + d.wob) * d.vy * 0.13 * dt * 6 * 0.4;
    if (d.kind === 1) this.dodge(d, d.vy * dt);
    d.r *= 1 - 0.1 * dt * (d.vy / (u * 0.2));
    d.angle *= Math.exp(-2 * dt);
    d.step += d.vy * dt;
    if (d.step > u * 0.016) {
      d.step = 0;
      if (d.points === TRAIL) d.trail.copyWithin(0, 2); else d.points++;
      d.trail[(d.points - 1) * 2] = d.x; d.trail[(d.points - 1) * 2 + 1] = d.y;
    }
  }

  /** Отдать капли воды видеокарте: она рисует их линзами. */
  private lenses(glass: DropGlass): void {
    const { list } = glass, { w, h } = this;
    let n = 0, i = 0;
    for (const d of this.drops) if (d.on && d.kind === 1) {
      const stretch = 1 + Math.min(0.55, d.vy / (h * 0.7)), k = 1 + d.squash * 0.7;
      list[i++] = d.x / w; list[i++] = 1 - d.y / h; list[i++] = d.r / h; list[i++] = this.fade(d);
      list[i++] = k / Math.sqrt(stretch); list[i++] = k * stretch; list[i++] = -d.angle; list[i++] = d.shape + d.wob;
      n++;
    }
    glass.drops(n);
  }

  /** lensed — капли воды уже нарисовала видеокарта, нам остаются их потёки. */
  private draw(zoom: number, lensed: boolean): void {
    const { g, w, h } = this;
    if (!this.dirty) { this.canvas.style.display = 'block'; this.dirty = true; }
    g.clearRect(0, 0, w, h);
    if (this.lines > 0) this.speed(zoom);
    // Вода не должна прятать мочу и кофе: она снизу.
    this.layer(true, lensed); this.layer(false, false);
    g.globalAlpha = 1;
    if (this.goo > 0) this.curtain();
  }

  private layer(water: boolean, trails: boolean): void {
    const { g, h } = this;
    // Сначала хвосты, потом капли: иначе хвост соседа ложится поверх блика
    for (const d of this.drops) if (d.on && (d.kind === 1) === water && d.points > 1) { g.fillStyle = TINTS[KINDS[d.kind]].trail; g.globalAlpha = this.fade(d) * 0.9; this.tail(d); }
    if (trails) return;
    for (const d of this.drops) if (d.on && (d.kind === 1) === water) {
      const size = d.r * 2.75, stretch = 1 + Math.min(0.55, d.vy / (h * 0.7)), k = 1 + d.squash * 0.7;
      g.globalAlpha = this.fade(d);
      g.translate(d.x, d.y); g.rotate(d.angle); g.scale(k / Math.sqrt(stretch), k * stretch);
      g.drawImage(this.sprites[d.kind][d.shape], -size / 2, -size / 2, size, size);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  /** Хвост одним многоугольником: из отдельных полупрозрачных отрезков он получался бы полосатым. */
  private tail(d: Drop): void {
    const g = this.g, top = d.y - (d.kind === 1 ? d.r * 0.8 : 0);
    let n = d.points;
    // Капля воды прозрачна: потёк кончается над ней, а не просвечивает изнутри.
    if (d.kind === 1) while (n > 1 && d.trail[n * 2 - 1] > top) n--;
    g.beginPath(); g.moveTo(d.trail[0], d.trail[1]);
    for (let side = 1; side >= -1; side -= 2) for (let j = 1; j <= n; j++) {
      const i = side > 0 ? j : n + 1 - j, last = i === n;
      const x = last ? d.x : d.trail[i * 2], y = last ? top : d.trail[i * 2 + 1], dx = x - d.trail[i * 2 - 2], dy = y - d.trail[i * 2 - 1];
      const l = Math.hypot(dx, dy) || 1, w = d.r * 0.55 * (0.12 + 0.9 * (i / n) ** 1.5) * side;
      g.lineTo(x - (dy / l) * w, y + (dx / l) * w);
    }
    g.fill();
  }

  private fade(d: Drop): number { return Math.min(1, d.age * 14, (d.life - d.age) * 1.6); }

  /** Бахрома сверху: сплошная жёлтая полоса с длинными каплями, которые медленно тянутся вниз. */
  private curtain(): void {
    const { g, w, h, px, py, goo } = this, cell = w / DRIPS, base = h * (0.012 + 0.055 * goo);
    for (let i = 0; i < DRIPS; i++) {
      const d = this.drip[i], edge = Math.abs((i + 0.5) / DRIPS - 0.5) * 2;
      const long = d.len * (0.55 + 0.45 * Math.sin(this.t * d.sp + d.ph)) * (0.3 + edge * 0.85);
      px[i] = (i + 0.5) * cell + Math.sin(d.ph * 3) * cell * 0.2; py[i] = base + h * 0.34 * goo * long;
    }
    const path = (off: number) => {
      g.beginPath(); g.moveTo(-10, -10); g.lineTo(-10, base * 0.8 + off);
      for (let i = 0; i < DRIPS; i++) {
        const r = cell * (0.17 + 0.05 * Math.sin(this.drip[i].ph)), x = px[i], y = py[i] + off, top = base * 0.75 + off;
        const left = i === 0 ? -10 : (px[i - 1] + x) / 2;
        g.quadraticCurveTo(left + (x - r - left) * 0.75, top, x - r, Math.max(top + 1, y - r * 2.2));
        g.quadraticCurveTo(x - r * 1.15, y - r * 0.3, x - r * 0.95, y); g.arc(x, y, r * 0.95, Math.PI, 0, true);
        g.quadraticCurveTo(x + r * 1.15, y - r * 0.3, x + r, Math.max(top + 1, y - r * 2.2));
        const right = i === DRIPS - 1 ? w + 10 : (x + px[i + 1]) / 2;
        g.quadraticCurveTo(x + r + (right - x - r) * 0.25, top, right, top);
      }
      g.lineTo(w + 10, -10); g.closePath();
    };
    const f = g.createLinearGradient(0, 0, 0, h * 0.42 * goo + base);
    f.addColorStop(0, 'rgba(222,146,0,.88)'); f.addColorStop(0.35, 'rgba(255,200,0,.82)'); f.addColorStop(1, 'rgba(255,226,60,.8)');
    path(0); g.fillStyle = f; g.fill(); g.lineWidth = h * 0.006; g.strokeStyle = 'rgba(168,98,0,.75)'; g.stroke();
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,235,.85)'; g.lineWidth = h * 0.006;
    for (let i = 0; i < DRIPS; i++) { const r = cell * 0.09, y = py[i]; if (y - base < h * 0.03) continue; g.beginPath(); g.moveTo(px[i] - r, y - Math.min(h * 0.05, (y - base) * 0.6)); g.lineTo(px[i] - r, y - r * 0.4); g.stroke(); }
  }

  /** Линии скорости: клинья от краёв к центру, каждый живёт пару кадров. */
  private speed(zoom: number): void {
    const { g, w, h } = this, cx = w / 2, cy = h / 2, far = Math.hypot(cx, cy);
    const beat = Math.floor(this.t * 24);
    for (let i = 0; i < 46; i++) {
      const r1 = hash(i, beat - (i % 3)), r2 = hash(i + 91, beat - (i % 3)), a = ((i + r1) / 46) * TAU;
      const inner = far * (0.52 + r2 * 0.36 + zoom * 0.1), half = 0.0045 + r1 * 0.008, x = Math.cos(a), y = Math.sin(a);
      g.globalAlpha = this.lines * (0.2 + r2 * 0.4);
      g.fillStyle = i % 4 === 0 ? '#d8ff7a' : i % 7 === 0 ? '#7cf3ff' : '#ffffff';
      g.beginPath(); g.moveTo(cx + x * inner, cy + y * inner);
      g.lineTo(cx + Math.cos(a - half) * far * 1.1, cy + Math.sin(a - half) * far * 1.1); g.lineTo(cx + Math.cos(a + half) * far * 1.1, cy + Math.sin(a + half) * far * 1.1);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /** Показать холст и рисунки капель едва заметно (faint — видимость). Сотрёт их следующий update. */
  rehearse(faint: number): void {
    this.canvas.style.display = 'block'; this.dirty = true;
    this.g.globalAlpha = faint;
    for (const kind of this.sprites) for (const s of kind) this.g.drawImage(s, 0, 0, SPRITE, SPRITE);
    this.g.globalAlpha = 1;
  }

  clear(): void {
    for (const d of this.drops) d.on = false;
    this.goo = this.lines = 0;
    this.g.clearRect(0, 0, this.w, this.h); this.canvas.style.display = 'none'; this.dirty = false;
  }
}
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
