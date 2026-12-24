/**
 * Партитуры уровней: три градации напряжения одной темы записаны строками, а этот исполнитель читает их по шагам.
 * Смена градации идёт внутри той же пьесы: дробь до ближайшей доли — и дальше уже другой состав.
 */
import { Band } from './band';
import { INSTRUMENTS, type InstrumentId, type Orchestra } from './instruments';
import { Rng } from './synth';
import { stepSec, type Tune } from './tunes';

/** 0 — спокойно, 1 — драка, 2 — босс. */
export type Mood = 0 | 1 | 2;
type Out = 'L' | 'R' | 'echo' | 'pump' | 'sweep';

/**
 * Голос партитуры. Что именно он играет, задаёт одно из полей: p — ударные, c — аккорды, b — бас, a — перебор, m — мелодия.
 * Знаки ритма: X — громко, x — обычно, o — тихо, точка — пауза; пробелы и черты для глаз.
 */
export interface Layer {
  i: InstrumentId; g: number; to?: Out;
  p?: string; c?: string;
  /** По слову на шаг: полутоны от баса аккорда, «<» — подвод к следующему аккорду, «.» — пауза. */
  b?: string;
  /** По слову на шаг: номер ноты аккорда, лишние уходят октавой выше. */
  a?: string;
  /** «нота:шаги», r — пауза, черта — такт: «a4:4 c5:2 r:10 | …». */
  m?: string;
  /** Длина ноты в шагах; у мелодии — доля от записанной. */
  d?: number;
  /** Сдвиг в полутонах. */
  n?: number;
  /** В каких частях формы звучит; без него — во всех. */
  in?: string;
  /** Только первый или последний такт части. */
  bar?: 'first' | 'last';
  /** Вероятность, что голос выйдет на сцену в этой части: чтобы круг не повторялся дословно. */
  odds?: number;
  strum?: number;
  /** Вероятность, что нота оплывёт, и во сколько раз уедет её высота. */
  melt?: readonly [odds: number, ratio: number];
}
export interface Movement {
  bpm: number; swing?: number;
  /** Шагов в такте: 16 — четыре четверти, 12 — шесть восьмых, 14 — семь восьмых, 24 — шесть четвертей. */
  bar?: number;
  /** Тактов в части. */
  bars?: number;
  /** Порядок частей. */
  form: string;
  /** Аккорды частей; span — сколько шагов держится каждый (обычно такт). */
  chords: Record<string, string>;
  span?: number;
  /** Нижняя нота аккордов. */
  low?: number;
  /** Громкость всей градации. */
  gain: number;
  /** Насколько ускоряется с каждой частью и до какого темпа. */
  rush?: readonly [step: number, max: number];
  layers: readonly Layer[];
}
export interface Score { echo: number; moods: readonly [Movement, Movement, Movement] }

// ───────────────────────── чтение записи ─────────────────────────

const LETTER: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const bad = (what: string): never => { throw new Error(`AUDIO_BAD_SCORE: в партитуре ошибка — ${what}`); };
const pitchClass = (s: string) => (LETTER[s[0].toLowerCase()] ?? bad(`нота «${s}»`)) + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
function midi(s: string): number {
  const m = /^([a-g][#b]?)(\d)$/.exec(s) ?? bad(`нота «${s}»`);
  return pitchClass(m[1]) + 12 * (Number(m[2]) + 1);
}
const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7],
  sus: [0, 5, 7], m7b5: [0, 3, 6, 10], dim: [0, 3, 6, 9], 9: [0, 2, 4, 10], m9: [0, 2, 3, 10], '7b9': [0, 1, 4, 10], 5: [0, 7, 12],
};
interface Chord { bass: number; tones: readonly number[]; notes: readonly number[] }
const fold = (n: number, low: number) => low + ((((n - low) % 12) + 12) % 12);
function chord(sym: string, low: number): Chord {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(sym) ?? bad(`аккорд «${sym}»`);
  const tones = QUALITY[m[2]] ?? bad(`аккорд «${sym}»`), root = pitchClass(m[1]);
  return { bass: fold(m[3] ? pitchClass(m[3]) : root, 28), tones, notes: tones.map((t) => fold(root + t, low)).sort((x, y) => x - y) };
}
const words = (s: string) => s.split(/[\s|]+/).filter(Boolean);
const LOUD: Record<string, number> = { X: 1, x: 0.72, o: 0.38, '.': 0 };

interface Part { def: Layer; len: number; hits?: number[]; toks?: string[]; mel?: Map<number, { n: number; d: number }> }
interface Plan { m: Movement; bar: number; bars: number; span: number; chords: Record<string, Chord[]>; parts: Part[] }

function read(m: Movement): Plan {
  const bar = m.bar ?? 16, bars = m.bars ?? 8, span = m.span ?? bar, chords: Record<string, Chord[]> = {};
  for (const k of new Set(m.form)) chords[k] = words(m.chords[k] ?? m.chords.A ?? bad(`нет аккордов для части ${k}`)).map((c) => chord(c, m.low ?? 55));
  const parts = m.layers.map((def): Part => {
    const fits = (len: number) => { if (len < 1 || (len % bar && bar % len) || len > bar * bars) bad(`«${def.i}»: ${len} шагов не ложатся в такт ${bar}`); return len; };
    if (def.m) {
      const mel = new Map<number, { n: number; d: number }>(); let at = 0;
      for (const [k, one] of def.m.split('|').entries()) {
        for (const w of words(one)) { const [n, d] = w.split(':'), len = Number(d); if (!(len > 0)) bad(`«${def.i}»: «${w}»`); if (n !== 'r') mel.set(at, { n: midi(n), d: len }); at += len; }
        if (at !== (k + 1) * bar) bad(`«${def.i}», такт ${k + 1}: получилось ${at - k * bar} шагов вместо ${bar}`);
      }
      return { def, len: fits(at), mel };
    }
    const rhythm = def.p ?? def.c;
    if (rhythm) { const hits = [...rhythm.replace(/[\s|]/g, '')].map((c) => LOUD[c] ?? bad(`«${def.i}»: знак «${c}»`)); return { def, len: fits(hits.length), hits }; }
    const toks = words(def.b ?? def.a ?? bad(`«${def.i}»: нечего играть`));
    return { def, len: fits(toks.length), toks };
  });
  return { m, bar, bars, span, chords, parts };
}

/** Дробь и удары на переходах нужны каждой теме. */
const PASSAGE: readonly InstrumentId[] = ['snare', 'crash', 'boom', 'swell'];
export const instrumentsOf = (s: Score): InstrumentId[] => [...new Set([...PASSAGE, ...s.moods.flatMap((m) => m.layers.map((l) => l.i))])];

// ───────────────────────── исполнитель ─────────────────────────

const GLIDE = 0.12;
export class LevelTune implements Tune {
  readonly fadeIn = 0.8;
  private r = new Rng(Math.floor(Math.random() * 1e6));
  private plans: readonly Plan[];
  private band: Band;
  private mix: GainNode;
  private outs: Record<Out, AudioNode>;
  private cur: Plan;
  private rel = 0; private part = 0; private bpmNow: number;
  private want: Mood | null = null; private waited = 0;
  private cast = new Set<Layer>();

  constructor(ctx: BaseAudioContext, orch: Orchestra, out: AudioNode, score: Score, private mood: Mood) {
    this.mix = ctx.createGain(); this.mix.connect(out);
    this.band = new Band(ctx, orch, this.mix, score.echo);
    this.outs = { L: this.band.left, R: this.band.right, echo: this.band.echo, pump: this.band.pump, sweep: this.band.sweep };
    this.plans = score.moods.map(read);
    this.cur = this.plans[mood]; this.bpmNow = this.cur.m.bpm;
    this.mix.gain.value = this.cur.m.gain;
    this.raise();
  }

  get bpm() { return this.bpmNow; }
  get swing() { return this.cur.m.swing ?? 0; }
  turn(mood: Mood) { this.want = mood === this.mood ? null : mood; this.waited = 0; }

  /** Кто играет в этой части. */
  private raise() { this.cast.clear(); const k = this.section; for (const { def } of this.cur.parts) if ((!def.in || def.in.includes(k)) && (def.odds === undefined || this.r.chance(def.odds))) this.cast.add(def); }
  private get section() { return this.cur.m.form[this.part % this.cur.m.form.length]; }

  /** Переход: до ближайшей половины такта нарастает дробь, потом новый состав с первой доли. */
  private passage(t: number): void {
    const b = this.band, up = this.want! > this.mood;
    if (this.waited === 0 && up) b.hit('swell', t, 0.5, { n: 66 });
    // граница всегда на чётном шаге, иначе свинг съедет на слабые доли
    const half = this.cur.bar % 4 ? this.cur.bar : this.cur.bar / 2;
    if (this.waited >= 4 && this.rel % half === 0) {
      this.mood = this.want!; this.want = null; this.cur = this.plans[this.mood]; this.bpmNow = this.cur.m.bpm; this.rel = 0; this.part = 0; this.raise();
      this.mix.gain.setTargetAtTime(this.cur.m.gain, t, GLIDE);
      b.hit('crash', t, up ? 0.7 : 0.35, { to: b.right });
      if (up) b.hit('boom', t, 0.9);
      return;
    }
    if (up) b.hit('snare', t, 0.12 + this.waited * 0.035, { to: this.waited % 2 ? b.left : b.right });
    this.waited++;
  }

  step(_i: number, t: number) {
    const { b, r } = { b: this.band, r: this.r };
    if (this.want !== null) this.passage(t);
    const plan = this.cur, { bar, bars, span } = plan, sec = stepSec(this.bpmNow), at = this.rel, s = at % bar, k = Math.floor(at / bar);
    const list = plan.chords[this.section], idx = Math.floor(at / span), ch = list[idx % list.length], next = list[(idx + 1) % list.length];
    if (s === 0 && k === 0 && this.part > 0) b.hit('crash', t, 0.4, { to: b.right });
    if (s === 0 && k % 2 === 0) b.sweep.frequency.setTargetAtTime(r.range(900, 4200), t, 0.8);
    for (const { def, len, hits, toks, mel } of plan.parts) {
      if (!this.cast.has(def) || (def.bar === 'first' && k > 0) || (def.bar === 'last' && k < bars - 1)) continue;
      const x = at % len, to = def.to && this.outs[def.to], up = def.n ?? 0, melt = def.melt && r.chance(def.melt[0]) ? ([sec * 5, def.melt[1]] as const) : undefined;
      if (mel) {
        const e = mel.get(x);
        if (e) b.hit(def.i, t, def.g * r.range(0.92, 1.05), { n: e.n + up, d: e.d * sec * (def.d ?? 0.95), to, bend: melt });
      } else if (hits) {
        const h = hits[x];
        if (!h) continue;
        if (def.c) b.chord(def.i, t, def.g * h, ch.notes, { n: up, d: (def.d ?? 2) * sec, to, bend: melt }, def.strum);
        else b.hit(def.i, t, def.g * h * r.range(0.9, 1.08), { n: def.n === undefined ? undefined : INSTRUMENTS[def.i].base + up, d: def.d && def.d * sec, to, bend: melt });
        if ((def.i === 'kick' || def.i === 'hard') && h > 0.5) b.duck(t, 0.4, 0.2);
      } else {
        const w = toks![x];
        if (w === '.') continue;
        const accent = s % 4 === 0 ? 1 : 0.84;
        if (def.b) b.hit(def.i, t, def.g * accent, { n: up + (w === '<' ? next.bass + (next.bass > ch.bass ? -1 : 1) : ch.bass + Number(w)), d: (def.d ?? 1.3) * sec, to, bend: melt });
        else { const j = Number(w), q = ch.notes.length; b.hit(def.i, t, def.g * accent * r.range(0.86, 1.05), { n: ch.notes[j % q] + 12 * Math.floor(j / q) + up, d: (def.d ?? 1.2) * sec, to, bend: melt }); }
      }
    }
    if (++this.rel >= bar * bars) {
      this.rel = 0; this.part++;
      const rush = plan.m.rush;
      if (rush) this.bpmNow = Math.min(rush[1], this.bpmNow + rush[0]);
      this.raise();
    }
  }
}
