/** Инструменты оркестра: по одному сэмплу на ноту base, остальные ноты — скоростью проигрывания. */
import type { Recipe } from './render';
import { keyClack } from './sounds-weapons';
import { kazoo, tuba } from './sounds-ui';

/** base — номер ноты MIDI, на которой записан сэмпл; у ударных высоты нет. */
export interface InstrumentDef extends Recipe { base: number; db: number }
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export const INSTRUMENTS = {
  // ─── ударные ───
  kick: { base: 60, dur: 0.4, db: -11, make: (s) => {
    const b = s.bus({ drive: 2 });
    s.tone({ f: [[0, 210], [0.035, 88], [0.25, 46]], d: 0.3, a: 0.001, g: 1.2, to: b }); s.click(0, 3000, 0.4, 0.006);
  } },
  softKick: { base: 60, dur: 0.35, db: -16, make: (s) => { s.tone({ f: [[0, 120], [0.04, 62], [0.2, 48]], d: 0.26, a: 0.003, g: 1 }); s.noise({ d: 0.03, g: 0.15, color: 'pink', lp: 900 }); } },
  snare: { base: 60, dur: 0.35, db: -13, make: (s) => {
    const b = s.bus({ drive: 1.8 });
    s.tone({ f: [[0, 290], [0.03, 185]], d: 0.13, g: 0.8, to: b }); s.noise({ d: 0.2, g: 0.8, hp: 1300, lp: 9500, to: b });
  } },
  clap: { base: 60, dur: 0.35, db: -14, make: (s) => {
    for (const t of [0, 0.011, 0.021]) s.noise({ t, d: 0.018, a: 0.0006, g: 0.9, bp: 1500, q: 1.1 });
    s.noise({ t: 0.03, d: 0.2, a: 0.0008, g: 0.8, bp: 1700, q: 0.9 });
  } },
  hat: { base: 60, dur: 0.1, db: -20, make: (s) => { s.noise({ d: 0.045, a: 0.0005, g: 0.8, hp: 7800 }); s.modes(0, [[8300, 0.02, 0.15], [10400, 0.02, 0.12]]); } },
  ohat: { base: 60, dur: 0.35, db: -18, make: (s) => { s.noise({ d: 0.24, a: 0.001, g: 0.8, hp: 7000 }); s.modes(0, [[7100, 0.16, 0.08], [9300, 0.12, 0.08]]); } },
  shaker: { base: 60, dur: 0.14, db: -23, make: (s) => { s.noise({ d: 0.1, amp: [[0, 0], [0.035, 1], [0.1, 0]], hp: 5200, lp: 11000 }); } },
  rim: { base: 60, dur: 0.12, db: -18, make: (s) => { s.click(0, 2400, 0.7, 0.008); s.modes(0, [[1680, 0.035, 0.7], [820, 0.03, 0.4]]); } },
  brush: { base: 60, dur: 0.35, db: -23, make: (s) => { s.noise({ d: 0.26, amp: [[0, 0.7], [0.03, 0.3], [0.13, 0.5], [0.26, 0]], color: 'pink', bp: 3400, q: 0.6 }); } },
  tom: { base: 60, dur: 0.4, db: -14, make: (s) => { s.tone({ f: [[0, 260], [0.05, 160], [0.3, 120]], d: 0.32, g: 1 }); s.noise({ d: 0.04, g: 0.3, bp: 1200, q: 0.7 }); } },
  typing: { base: 60, dur: 0.12, db: -24, make: (s) => { keyClack(s, 0, 0.8); } },
  bell: { base: 60, dur: 0.9, db: -21, make: (s) => { s.modes(0, [[2093, 0.7, 0.6], [4190, 0.4, 0.3], [6270, 0.2, 0.2]]); } },
  crash: { base: 60, dur: 1.6, db: -16, make: (s) => { s.noise({ d: 1.4, g: 0.8, hp: 3600 }); s.noise({ d: 0.5, g: 0.4, bp: 5600, q: 0.7, trem: [41, 0.4] }); } },
  riser: { base: 60, dur: 3.95, db: -19, make: (s) => {
    s.noise({ d: 3.93, amp: [[0, 0], [3.8, 1], [3.93, 0]], bp: [[0, 350], [3.8, 7200]], q: 1.6 });
    s.tone({ type: 'sawtooth', f: [[0, 110], [3.8, 880]], d: 3.93, amp: [[0, 0], [3.8, 0.28], [3.93, 0]], lp: [[0, 400], [3.8, 5000]] });
  } },
  // ─── лаунж ───
  ep: { base: 60, dur: 2.7, db: -17, make: (s) => {
    const f = hz(60), b = s.bus({ drive: 1.3, trem: [4.6, 0.22] });
    s.tone({ f, d: 2.6, a: 0.003, g: 0.7, fm: { ratio: 1, index: [[0, 0.9], [0.4, 0.35], [2.6, 0.05]] }, to: b });
    s.tone({ f: f * 1.003, d: 1.2, a: 0.002, g: 0.16, fm: { ratio: 14, index: [[0, 1.3], [0.12, 0]] }, to: b });
  } },
  vibes: { base: 72, dur: 2.4, db: -19, make: (s) => {
    const f = hz(72), b = s.bus({ trem: [5.2, 0.4] });
    s.tone({ f, d: 2.3, a: 0.002, g: 0.8, to: b }); s.tone({ f: f * 3.99, d: 0.5, a: 0.001, g: 0.2, to: b }); s.tone({ f: f * 9.9, d: 0.06, a: 0.001, g: 0.1, to: b });
  } },
  upright: { base: 40, dur: 1.2, db: -15, make: (s) => {
    const f = hz(40);
    s.tone({ type: 'triangle', f: [[0, f * 1.02], [0.05, f]], d: 1.1, a: 0.005, g: 1, lp: [[0, 900], [0.3, 320]] });
    s.tone({ type: 'sawtooth', f, d: 0.35, a: 0.004, g: 0.2, lp: [[0, 1100], [0.25, 200]] }); s.noise({ d: 0.03, g: 0.18, bp: 850, q: 0.9 });
  } },
  // ─── бой ───
  bass: { base: 36, dur: 0.5, db: -14, make: (s) => {
    const f = hz(36), b = s.bus({ drive: 2.2 });
    s.tone({ type: 'sawtooth', f, d: 0.42, a: 0.002, hold: 0.06, g: 0.6, lp: [[0, 1500], [0.14, 380], [0.42, 160]], q: 9, to: b });
    s.tone({ type: 'square', f: f / 2, d: 0.4, a: 0.002, hold: 0.08, g: 0.4, lp: 420, to: b });
  } },
  acid: { base: 45, dur: 0.45, db: -14.5, make: (s) => {
    const f = hz(45), b = s.bus({ drive: 3.4 });
    s.tone({ type: 'sawtooth', f, d: 0.38, a: 0.002, hold: 0.05, g: 0.6, lp: [[0, 3800], [0.2, 420], [0.38, 220]], q: 15, to: b });
  } },
  arp: { base: 69, dur: 0.45, db: -20, make: (s) => {
    for (const det of [-6, 6]) s.tone({ type: 'square', f: hz(69), d: 0.32, a: 0.002, g: 0.35, det, lp: [[0, 4600], [0.2, 900]], q: 4 });
  } },
  stab: { base: 57, dur: 0.6, db: -20, make: (s) => {
    for (const det of [-13, 0, 12]) s.tone({ type: 'sawtooth', f: hz(57), d: 0.5, a: 0.003, hold: 0.05, g: 0.35, det, lp: [[0, 3400], [0.3, 600]], q: 3 });
  } },
  pad: { base: 57, dur: 4.4, db: -25, make: (s) => {
    for (const det of [-11, -3, 5, 12]) s.tone({ type: 'sawtooth', f: hz(57), d: 4.3, amp: [[0, 0], [0.5, 1], [3.6, 0.9], [4.3, 0]], g: 0.25, det, lp: [[0, 500], [2, 1300], [4.3, 500]] });
  } },
  // ─── финал ───
  kazoo: { base: 69, dur: 1.65, db: -16, make: (s) => { kazoo(s, 0, hz(69), 1.6, 0.8); } },
  tuba: { base: 41, dur: 0.6, db: -15, make: (s) => { tuba(s, 0, hz(41), 0.5, 0.9); } },
} satisfies Record<string, InstrumentDef>;

export type InstrumentId = keyof typeof INSTRUMENTS;
export type Orchestra = Record<InstrumentId, AudioBuffer>;
