/** Пьесы меню, дедматча и победы. Каждая сочиняет себя по шагам (шестнадцатым), поэтому не повторяется дословно. */
import type { Band } from './band';
import { Rng } from './synth';

/** bpm и swing можно менять на ходу: дирижёр спрашивает их на каждом шаге. */
export interface Tune {
  readonly bpm: number;
  /** Задержка чётных шестнадцатых, доли шага. */
  readonly swing: number;
  readonly fadeIn: number;
  step(i: number, t: number): void;
}
export const stepSec = (bpm: number) => 60 / bpm / 4;

interface Chord { root: number; notes: readonly number[] }
const ch = (root: number, ...notes: number[]): Chord => ({ root, notes });

// ───────────────────────── Меню: лаунж из лифта бизнес-центра ─────────────────────────

const F = ch(41, 57, 60, 64, 67), Em = ch(40, 55, 58, 62, 64), A7 = ch(33, 55, 58, 61, 64), Dm = ch(38, 53, 57, 60, 64);
const Cm = ch(36, 51, 55, 58, 62), F13 = ch(41, 51, 55, 57, 62), Bb = ch(34, 53, 57, 60, 62), Bbm = ch(34, 53, 55, 58, 61);
const Am = ch(33, 55, 60, 64, 67), D7 = ch(38, 54, 57, 60, 63), Gm = ch(43, 53, 57, 58, 62), C13 = ch(36, 52, 58, 62, 69);
/** По два аккорда на такт, восемь тактов. */
const PART_A = [F, F, Em, A7, Dm, Dm, Cm, F13, Bb, Bb, Bbm, Bbm, Am, D7, Gm, C13];
const PART_B = [Bb, Bb, Am, Am, Gm, C13, F, F, Bb, Bbm, Am, D7, Gm, Gm, C13, C13];
const COMP = [[0, 6], [0, 7, 10], [0, 10], [2, 6, 12], [0, 3, 10], [0]] as const;
const CELLS = [[0, 3, 6], [2, 4, 7, 10], [4, 6, 8, 12], [0, 6], [6, 8, 11, 14], [3, 4, 8], [10, 12, 14]] as const;

interface MelNote { step: number; n: number; d: number }

export class Lounge implements Tune {
  readonly bpm = 92; readonly swing = 0.28; readonly fadeIn = 1.2;
  private r = new Rng(Math.floor(Math.random() * 1e6));
  private themeA: MelNote[];
  private themeB: MelNote[];
  private comp: readonly number[] = COMP[0];
  constructor(private b: Band) { this.themeA = this.compose(PART_A); this.themeB = this.compose(PART_B); }

  /** Мелодия из пары ритмических ячеек: повторяемость делает её мелодией, а не перебором нот. */
  private compose(part: readonly Chord[]): MelNote[] {
    const r = this.r, c1 = r.pick(CELLS), c2 = r.pick(CELLS), out: MelNote[] = [];
    let last = r.pick([76, 77, 79]);
    for (let bar = 0; bar < 8; bar++) {
      if (bar === 3 || bar === 7) continue;
      const cell = bar % 4 === 2 ? c2 : c1;
      cell.forEach((s, k) => {
        const chord = part[bar * 2 + (s >= 8 ? 1 : 0)], opts: number[] = [];
        for (let n = 70; n <= 86; n++) if (n !== last && Math.abs(n - last) <= 5 && chord.notes.some((x) => (x - n) % 12 === 0)) opts.push(n);
        if (opts.length) last = r.pick(opts);
        out.push({ step: bar * 16 + s, n: last, d: k === cell.length - 1 ? 1.6 : 0.5 });
      });
    }
    return out;
  }

  step(i: number, t: number) {
    const b = this.b, r = this.r, sec = stepSec(this.bpm);
    const part = Math.floor(i / 128) % 4, inPart = i % 128, bar = inPart >> 4, s = inPart & 15;
    const chords = part === 2 ? PART_B : PART_A, chord = chords[bar * 2 + (s >= 8 ? 1 : 0)];
    // каждый круг на полтона выше — как в песне, которая не знает, чем закончиться
    const key = [0, 1, 2, -1][Math.floor(i / 512) % 4];
    const jam = part === 2 && bar === 7;
    if (inPart === 0) { this.comp = r.pick(COMP); if (part === 0 && i > 0) { this.themeA = this.compose(PART_A); this.themeB = this.compose(PART_B); } }

    if (jam) {
      // подвох: кассету зажевало, секретарша стукнула по магнитофону, играем дальше
      if (s === 0) { b.chord('ep', t, 0.5, chord.notes, { n: key, bend: [sec * 9, 0.42], d: sec * 9 }, 0.01); b.hit('upright', t, 0.7, { n: chord.root + key, bend: [sec * 9, 0.4], d: sec * 9 }); }
      if (s === 11) { b.hit('rim', t, 0.6); b.hit('softKick', t, 0.8); }
      if (s === 13) b.hit('bell', t, 0.5, { to: b.right });
      return;
    }
    if (this.comp.includes(s as never)) b.chord('ep', t, s === 0 ? 0.46 : 0.34, chord.notes, { n: key, d: s === 0 ? sec * 5 : sec * 3.2, to: b.left }, 0.011);
    if (s === 0 || s === 8) b.hit('upright', t, 0.8, { n: chord.root + key, d: sec * 5.5 });
    if (s === 6 || s === 14) b.hit('upright', t, 0.5, { n: chord.root + 7 + key - (chord.root > 40 ? 12 : 0), d: sec * 1.7 });
    // босанова на офисном инвентаре: ободок, щётки, клавиатура вместо маракаса
    if (s === 0 || s === 8) b.hit('softKick', t, 0.7);
    if ([3, 6, 12].includes(s) || (bar % 2 && s === 10)) b.hit('rim', t, 0.32, { to: b.right });
    if (s % 4 === 2) b.hit('brush', t, 0.5, { to: b.left });
    if (s % 2 === 0) b.hit('shaker', t, s % 4 === 0 ? 0.5 : 0.28, { to: b.right });
    if (part !== 0 && bar % 4 === 3 && s >= 4) { if (s < 14 && r.chance(0.8)) b.hit('typing', t, r.range(0.25, 0.6), { n: 60 + r.int(-3, 4), to: b.left }); if (s === 14) b.hit('bell', t, 0.35, { to: b.right }); }
    // первый куплет — без солиста, пусть люди успеют прочитать меню
    if (i < 128 && bar < 4) return;
    for (const m of part === 2 ? this.themeB : this.themeA) if (m.step === inPart) {
      if (r.chance(0.05)) { b.hit('vibes', t, 0.4, { n: m.n + 1 + key, d: 0.09, to: b.echo }); b.hit('vibes', t + 0.1, 0.5, { n: m.n + key, d: m.d, to: b.echo }); }
      else b.hit('vibes', t, r.range(0.42, 0.55), { n: m.n + key, d: m.d, to: b.echo });
    }
  }
}

// ───────────────────────── Бой: упругий синт-бас ─────────────────────────

const X = -99;
const am = ch(33, 57, 60, 64), f = ch(29, 57, 60, 65), g = ch(31, 55, 59, 62), c = ch(36, 55, 60, 64), d = ch(38, 57, 62, 66), dm = ch(38, 57, 62, 65), bb = ch(34, 58, 62, 65), e = ch(28, 56, 59, 64);
const PROGRESSIONS = [[am, am, f, g], [am, am, c, d], [am, bb, am, g], [am, f, dm, e], [am, am, am, bb]] as const;
const BASS = [
  [0, X, 0, 12, X, 0, X, 12, 0, X, 0, 12, X, 10, 12, X],
  [0, X, X, 0, X, X, 0, X, 0, X, 12, X, 7, X, 10, X],
  [X, X, 0, 0, X, X, 0, 12, X, X, 0, 0, X, X, 12, 10],
  [X, 0, 0, 12, X, 0, 0, 12, X, 0, 0, 12, X, 0, 7, 10],
  [0, 0, X, 0, 12, X, 0, X, 0, 0, X, 10, 12, X, 7, X],
] as const;
const ACID = [[0, X, 12, 0, 3, X, 0, 12, X, 0, 15, X, 12, 0, 10, X], [0, 12, X, 0, X, 3, 5, X, 0, X, 12, 10, X, 7, 0, X], [X, 0, 12, X, 0, 0, X, 15, 12, X, 0, 10, 0, X, 7, 12]] as const;
interface Section { bars: number; kick?: boolean; bass?: boolean; hats?: boolean; arp?: boolean; stab?: boolean; acid?: boolean; pad?: boolean; rise?: boolean }
const INTRO: Section = { bars: 4, kick: true, bass: true };
const FORM: readonly Section[] = [
  { bars: 8, kick: true, bass: true, hats: true },
  { bars: 8, kick: true, bass: true, hats: true, arp: true, stab: true },
  { bars: 8, kick: true, bass: true, hats: true, acid: true },
  { bars: 8, pad: true, arp: true, rise: true },
  { bars: 8, kick: true, bass: true, hats: true, arp: true, stab: true, acid: true },
  { bars: 8, kick: true, bass: true, hats: true, pad: true },
];

export class Fight implements Tune {
  readonly bpm = 123; readonly swing = 0.06; readonly fadeIn = 0.35;
  private r = new Rng(Math.floor(Math.random() * 1e6));
  private sec: Section = INTRO;
  private at = 0; private idx = -1;
  private prog: readonly Chord[] = this.r.pick(PROGRESSIONS);
  private bass: readonly number[] = this.r.pick(BASS);
  private acid: readonly number[] = this.r.pick(ACID);
  private stab: readonly number[] = [3, 6, 11];
  private arpUp = true;
  constructor(private b: Band) {}

  step(i: number, t: number) {
    const b = this.b, r = this.r, len = stepSec(this.bpm);
    if (i - this.at >= this.sec.bars * 16) {
      this.at = i; this.idx = (this.idx + 1) % FORM.length; this.sec = FORM[this.idx];
      this.bass = r.pick(BASS); this.acid = r.pick(ACID); this.arpUp = r.chance(0.5);
      this.stab = r.pick([[3, 6, 11], [0, 3, 6, 10], [2, 5, 10, 13], [4, 7, 12]]);
      if (this.idx % 2 === 0) this.prog = r.pick(PROGRESSIONS);
      if (this.sec.kick) b.hit('crash', t, 0.55, { to: b.right });
    }
    const q = this.sec, rel = i - this.at, bar = rel >> 4, s = rel & 15, chord = this.prog[bar % 4], last = bar === q.bars - 1;
    if (q.kick && s % 4 === 0 && !(last && s >= 12)) { b.hit('kick', t, 0.95); b.duck(t, 0.32, 0.23); }
    if (q.kick && last && s >= 10 && s % 2 === 0) b.hit('tom', t, 0.5 + s * 0.02, { n: 72 - s, to: s % 4 ? b.left : b.right });
    if (q.kick && bar >= 2 && (s === 4 || s === 12)) { b.hit('clap', t, 0.6); b.hit('snare', t, 0.3); }
    if (q.kick && s === 15 && r.chance(0.3)) b.hit('snare', t, 0.16);
    if (q.hats) {
      if (s % 4 === 2) b.hit('ohat', t, 0.6, { to: b.right, d: 0.12 });
      else if (s % 2 === 1 || r.chance(0.4)) b.hit('hat', t, r.range(0.3, 0.6), { to: b.right });
    }
    if (q.bass) {
      const n = this.bass[s];
      if (n !== X) b.hit('bass', t, s % 4 === 0 ? 0.8 : 0.95, { n: chord.root + 12 + n - (chord.root > 33 ? 12 : 0), d: len * 1.3, to: b.pump });
    }
    if (q.acid) {
      const n = this.acid[s];
      if (n !== X) b.hit('acid', t, r.range(0.34, 0.52), { n: chord.root + (chord.root > 33 ? 0 : 12) + 12 + n, d: len * r.pick([0.8, 1.2, 1.9]), to: b.pump });
    }
    if (q.arp) {
      if (s === 0) b.sweep.frequency.setTargetAtTime(q.rise ? 700 + bar * 620 : r.range(900, 4200), t, 0.7);
      const k = this.arpUp ? s % 6 : 5 - (s % 6), n = chord.notes[k % 3] + 12 + (k > 2 ? 12 : 0);
      if (s % 8 !== 5) b.hit('arp', t, (s % 4 === 0 ? 0.5 : 0.32) * (q.rise ? 1.7 : 1), { n, d: len * 1.1, to: b.sweep });
    }
    if (q.stab && this.stab.includes(s)) b.chord('stab', t, 0.32, chord.notes, { d: len * 1.4, to: b.pump });
    if (q.pad && s === 0) b.chord('pad', t, q.rise ? 1.2 : 0.55, chord.notes, { d: len * 15, to: b.pump });
    if (q.rise) {
      if (bar === 6 && s === 0) b.hit('riser', t, 0.85);
      if (bar >= 6 && (bar === 7 ? s < 14 : s % 2 === 0)) b.hit('snare', t, 0.12 + (rel - 96) * 0.012);
      // пулемётная дробь по клавиатуре перед дропом — дедлайн через пять минут
      if (bar === 7 && s < 14) b.hit('typing', t + len / 2, 1, { n: 60 + (s >> 1), to: b.left });
      if (bar < 6 && s === 12) b.hit('typing', t, 0.8, { to: b.left });
    }
  }
}

// ───────────────────────── Финал: оркестр бухгалтерии на казу ─────────────────────────

type Riff = readonly (readonly [step: number, note: number, len: number])[];
const FANFARE: readonly Riff[] = [
  [[0, 72, 2], [2, 72, 1], [3, 72, 1], [4, 77, 6], [12, 79, 2], [14, 81, 2]],
  [[0, 84, 10], [12, 72, 2], [14, 72, 2]],
  [[0, 82, 4], [4, 81, 4], [8, 79, 4], [12, 76, 4]],
  [[0, 77, 11]],
];
const FAN_ROOTS = [41, 41, 36, 41];
const POLKA: readonly Riff[] = [
  [[0, 69, 4], [4, 72, 2], [6, 72, 2], [8, 72, 4], [12, 74, 2], [14, 72, 2]], [[0, 69, 4], [4, 65, 4], [8, 69, 6]],
  [[0, 70, 4], [4, 72, 2], [6, 70, 2], [8, 67, 4], [12, 69, 4]], [[0, 70, 7]],
  [[0, 70, 4], [4, 74, 2], [6, 74, 2], [8, 74, 4], [12, 76, 2], [14, 74, 2]], [[0, 70, 4], [4, 67, 4], [8, 64, 6]],
  [[0, 65, 2], [2, 67, 2], [4, 69, 2], [6, 70, 2], [8, 72, 4], [12, 69, 4]], [[0, 65, 7]],
  [[0, 74, 4], [4, 77, 4], [8, 74, 2], [10, 77, 2], [12, 74, 4]], [[0, 70, 6], [8, 72, 2], [10, 74, 2], [12, 77, 4]],
  [[0, 72, 4], [4, 69, 4], [8, 72, 2], [10, 69, 2], [12, 65, 4]], [[0, 69, 9]],
  [[0, 70, 2], [2, 69, 2], [4, 67, 2], [6, 65, 2], [8, 64, 4], [12, 60, 4]], [[0, 64, 2], [2, 65, 2], [4, 67, 2], [6, 69, 2], [8, 70, 4], [12, 67, 4]],
  [[0, 65, 4], [4, 72, 4], [8, 77, 5]], [[0, 65, 3]],
];
const pF = ch(41, 60, 65, 69), pC = ch(36, 58, 64, 67), pB = ch(34, 58, 62, 65);
const POLKA_CHORDS = [pF, pF, pC, pC, pC, pC, pF, pF, pB, pB, pF, pF, pC, pC, pF, pF];

export class Parade implements Tune {
  readonly bpm = 118; readonly swing = 0.12; readonly fadeIn = 0.02;
  private r = new Rng(Math.floor(Math.random() * 1e6));
  constructor(private b: Band) {}

  step(i: number, t: number) {
    const b = this.b, r = this.r, len = stepSec(this.bpm), bar = i >> 4, s = i & 15;
    if (bar < 4) {
      for (const [st, n, l] of FANFARE[bar]) if (st === s) {
        const o = { d: l * len * 0.92 };
        b.hit('kazoo', t, 0.7, { ...o, n }); b.hit('kazoo', t + 0.012, 0.4, { ...o, n: n - 5, to: b.left }); b.hit('kazoo', t + 0.02, 0.34, { ...o, n: n - 9, to: b.right });
      }
      if (s % 8 === 0) b.hit('tuba', t, 0.85, { n: FAN_ROOTS[bar] });
      if (s === 0 && bar % 2 === 1) b.hit('crash', t, 0.7);
      if (s === 0) b.hit('kick', t, 0.7);
      if (bar !== 1 && s >= 8) b.hit('snare', t, 0.12 + (s - 8) * 0.03);
      return;
    }
    const k = (bar - 4) % 16, chord = POLKA_CHORDS[k], pass = Math.floor((bar - 4) / 16);
    if (s === 0 || s === 8) { b.hit('tuba', t, 0.6, { n: chord.root + (s ? (chord.root > 38 ? -5 : 7) : 0) }); b.hit('softKick', t, 0.7); }
    if (s === 4 || s === 12) { b.chord('ep', t, 0.34, chord.notes, { d: len * 1.4, to: b.left }); b.hit('snare', t, 0.18, { to: b.right }); }
    if (s % 4 === 2 && r.chance(0.7)) b.hit('shaker', t, 0.4, { to: b.right });
    if (s === 0 && k % 8 === 7) b.hit('bell', t + len * 8, 0.4, { to: b.right });
    for (const [st, n, l] of POLKA[k]) if (st === s) {
      // оркестр репетировал в обед, поэтому иногда мимо
      const miss = r.chance(0.035) ? 1 : 0;
      if (pass % 2 === 0) b.hit('kazoo', t, 0.36, { n: n + miss, d: l * len * 0.8 });
      else b.hit('vibes', t, 0.5, { n: n + 12 + miss, d: l * len * 1.5, to: b.echo });
    }
  }
}

// ───────────────────────── Уровень пройден: зарплата пришла ─────────────────────────

const PAYDAY: readonly Riff[] = [
  [[0, 67, 2], [2, 72, 2], [4, 76, 2], [6, 79, 4], [10, 76, 2], [12, 79, 4]],
  [[0, 81, 6], [6, 77, 2], [8, 81, 2], [10, 84, 6]],
  [[0, 83, 3], [3, 79, 3], [6, 83, 2], [8, 86, 4], [12, 83, 4]],
  [[0, 84, 14]],
];
const PAY_CHORDS = [ch(36, 60, 64, 67), ch(41, 57, 60, 65), ch(43, 59, 62, 67), ch(36, 60, 64, 67)];
/** Пока бухгалтерия считает звёзды: тихий круг без солиста. */
const AFTER = [ch(36, 59, 64, 67, 71), ch(33, 57, 60, 64, 67), ch(38, 57, 60, 65, 69), ch(31, 57, 59, 65, 69)];

export class Payday implements Tune {
  readonly bpm = 132; readonly swing = 0.08; readonly fadeIn = 0.02;
  private r = new Rng(Math.floor(Math.random() * 1e6));
  constructor(private b: Band) {}

  step(i: number, t: number) {
    const b = this.b, r = this.r, len = stepSec(this.bpm), bar = i >> 4, s = i & 15;
    if (bar < 4) {
      const c = PAY_CHORDS[bar];
      for (const [st, n, l] of PAYDAY[bar]) if (st === s) {
        const o = { d: l * len * 0.92 };
        b.hit('brass', t, 0.62, { ...o, n }); b.hit('kazoo', t + 0.008, 0.5, { ...o, n, to: b.right }); b.hit('brass', t, 0.36, { ...o, n: n - 5, to: b.left });
      }
      if (s === 0) { b.chord('strings', t, 0.42, c.notes, { d: len * (bar === 3 ? 20 : 15) }); b.hit('timp', t, 0.8, { n: c.root }); b.hit('crash', t, bar === 0 || bar === 3 ? 0.75 : 0.3, { to: b.right }); }
      if (s % 8 === 0) { b.hit('tuba', t, 0.7, { n: c.root + (s ? 7 : 0) }); b.hit('kick', t, 0.8); }
      if (bar < 3) b.hit('snare', t, (s % 4 === 0 ? 0.3 : 0.13) + (bar === 2 ? s * 0.018 : 0));
      // деньги посыпались
      if (bar === 3) { if (s === 0) b.hit('boom', t, 0.6); if (s > 1 && s < 15) b.hit('glock', t + r.range(0, 0.03), 0.34 * (1 - s / 20), { n: r.pick([84, 88, 91, 96, 100]), to: s % 2 ? b.left : b.right }); if (s === 2 || s === 6) b.hit('bell', t, 0.4); }
      return;
    }
    const c = AFTER[(bar >> 1) % 4], q = Math.min(1, (bar - 3) / 4);
    if (s === 0 || (s === 6 && bar % 2)) b.chord('ep', t, 0.3 * q, c.notes, { d: len * 5, to: b.left }, 0.012);
    if (s === 0 || s === 10) b.hit('upright', t, 0.6 * q, { n: c.root, d: len * 5 });
    if (s === 0) b.hit('softKick', t, 0.6 * q); if (s === 8) b.hit('rim', t, 0.32 * q, { to: b.right });
    if (s % 2 === 0) b.hit('shaker', t, (s % 4 ? 0.36 : 0.22) * q, { to: b.right });
    if (s % 4 === 2 && r.chance(0.3)) b.hit('vibes', t, 0.3 * q, { n: r.pick(c.notes) + 12, d: len * 6, to: b.echo });
  }
}
export const PAYDAY_USES = ['brass', 'kazoo', 'strings', 'timp', 'crash', 'tuba', 'kick', 'snare', 'boom', 'glock', 'bell', 'ep', 'upright', 'softKick', 'rim', 'shaker', 'vibes'] as const;
