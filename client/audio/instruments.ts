/** Инструменты оркестра: по одному сэмплу на ноту base, остальные ноты — скоростью проигрывания. */
import type { Recipe } from './render';
import { MOB_SOUNDS } from './sounds-mobs';
import { keyClack } from './sounds-weapons';
import { kazoo, tuba } from './sounds-ui';

/** base — номер ноты MIDI, на которой записан сэмпл; у ударных высоты нет. */
export interface InstrumentDef extends Recipe { base: number; db: number }
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Оркестр меню и дедматча: записывается сразу. */
const BASE = {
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

/** Ровная нота: быстро взяли, держим, плавно отпустили. */
const held = (d: number, a = 0.03, r = 0.12): [number, number][] => [[0, 0], [a, 1], [d - r, 0.8], [d, 0]];

/** Инструменты прохождения: каждый уровень записывает только свои, когда в него заходят. */
const STORY = {
  // ─── удары и переходы ───
  boom: { base: 60, dur: 1.8, db: -12, make: (s) => {
    const b = s.bus({ drive: 2.4 });
    s.tone({ f: [[0, 150], [0.09, 58], [1.3, 31]], d: 1.5, a: 0.002, g: 1, to: b }); s.noise({ d: 0.9, g: 0.6, color: 'pink', lp: [[0, 3200], [0.12, 700], [0.9, 120]], to: b });
  } },
  swell: { base: 60, dur: 1.35, db: -19, make: (s) => { s.noise({ d: 1.3, amp: [[0, 0], [0.8, 0.35], [1.27, 1], [1.3, 0]], hp: 3200 }); s.noise({ d: 1.3, amp: [[0, 0], [1.27, 1], [1.3, 0]], g: 0.4, bp: [[0, 700], [1.27, 3600]], q: 1.4 }); } },
  hard: { base: 60, dur: 0.45, db: -11, make: (s) => {
    const b = s.bus({ drive: 7 });
    s.tone({ f: [[0, 260], [0.03, 92], [0.3, 44]], d: 0.34, a: 0.001, g: 1, to: b }); s.noise({ d: 0.02, a: 0.0004, g: 0.8, hp: 1800, to: b });
  } },
  snap: { base: 60, dur: 0.4, db: -12.5, make: (s) => {
    const b = s.bus({ drive: 3 });
    s.tone({ f: [[0, 340], [0.025, 205]], d: 0.15, g: 1, to: b }); s.noise({ d: 0.23, g: 0.9, hp: 1900, lp: 11000, to: b }); s.click(0, 2600, 0.8, 0.012, b);
  } },
  timp: { base: 36, dur: 1.5, db: -13, make: (s) => { const f = hz(36); s.tone({ f: [[0, f * 1.14], [0.05, f]], d: 1.35, a: 0.002, g: 1 }); s.modes(0, [[f * 1.5, 0.8, 0.45], [f * 1.99, 0.55, 0.3], [f * 2.44, 0.35, 0.18]]); s.noise({ d: 0.05, g: 0.5, color: 'pink', lp: 900 }); } },
  tabla: { base: 60, dur: 0.4, db: -15, make: (s) => { s.tone({ f: [[0, 430], [0.03, 268], [0.25, 258]], d: 0.3, a: 0.001, g: 1 }); s.modes(0, [[536, 0.16, 0.4], [804, 0.09, 0.25]]); s.click(0, 2300, 0.5, 0.01); } },
  bayan: { base: 60, dur: 0.5, db: -14, make: (s) => { s.tone({ f: [[0, 88], [0.05, 96], [0.3, 158]], d: 0.42, a: 0.003, g: 1, vib: [3, 20] }); s.noise({ d: 0.03, g: 0.4, color: 'pink', lp: 700 }); } },
  block: { base: 72, dur: 0.14, db: -17, make: (s) => { const f = hz(72); s.modes(0, [[f, 0.06, 1], [f * 2.41, 0.035, 0.5], [f * 4.2, 0.02, 0.25]]); s.click(0, 3200, 0.4, 0.006); } },
  castanet: { base: 60, dur: 0.14, db: -18.5, make: (s) => { for (const [t, g] of [[0, 0.6], [0.034, 1]] as const) { s.click(t, 2700, g, 0.012); s.modes(t, [[1850, 0.03, 0.6], [3240, 0.02, 0.4]], { g }); } } },
  metal: { base: 60, dur: 0.7, db: -15, make: (s) => {
    const b = s.bus({ drive: 2.6 });
    s.modes(0, [[318, 0.32, 0.9], [577, 0.4, 0.8], [1003, 0.3, 0.6], [1711, 0.24, 0.5], [2790, 0.16, 0.4], [4330, 0.1, 0.3]], { to: b }); s.noise({ d: 0.06, a: 0.0005, g: 0.9, hp: 900, to: b });
  } },
  relay: { base: 60, dur: 0.08, db: -20, make: (s) => { s.click(0, 3100, 1, 0.009); s.modes(0, [[1320, 0.025, 0.5], [2480, 0.018, 0.35]]); } },
  ride: { base: 60, dur: 0.8, db: -21, make: (s) => { s.noise({ d: 0.55, a: 0.0006, g: 0.4, hp: 6500 }); s.modes(0, [[3210, 0.5, 0.35], [4470, 0.42, 0.3], [5890, 0.35, 0.25], [8120, 0.2, 0.2]]); s.click(0, 5200, 0.6, 0.006); } },
  stampHit: { ...MOB_SOUNDS.stamp, base: 60, db: -11 },
  // ─── щипки и молоточки ───
  marimba: { base: 60, dur: 1, db: -16.5, make: (s) => { const f = hz(60); s.modes(0, [[f, 0.75, 1], [f * 3.93, 0.2, 0.35], [f * 9.3, 0.05, 0.16]]); s.noise({ d: 0.02, g: 0.25, color: 'pink', bp: 900, q: 0.8 }); } },
  glock: { base: 84, dur: 1.7, db: -21, make: (s) => { const f = hz(84); s.modes(0, [[f, 1.5, 1], [f * 2.76, 0.6, 0.35], [f * 5.4, 0.2, 0.18]]); s.click(0, 6200, 0.25, 0.006); } },
  pizz: { base: 57, dur: 0.5, db: -16.5, make: (s) => { const f = hz(57); for (const det of [-7, 6]) s.tone({ type: 'sawtooth', f: [[0, f * 1.015], [0.04, f]], d: 0.36, a: 0.002, g: 0.5, det, lp: [[0, 3400], [0.1, 900], [0.36, 500]] }); s.noise({ d: 0.03, g: 0.35, color: 'pink', bp: 640, q: 0.8 }); } },
  harp: { base: 69, dur: 1.8, db: -18, make: (s) => { const f = hz(69); s.tone({ type: 'triangle', f, d: 1.6, a: 0.002, g: 0.8, lp: [[0, 4200], [0.5, 1500]] }); s.tone({ f: f * 2.001, d: 0.8, a: 0.002, g: 0.25 }); s.tone({ f: f * 3.003, d: 0.35, a: 0.001, g: 0.12 }); s.click(0, 2600, 0.12, 0.008); } },
  piano: { base: 60, dur: 3, db: -17, make: (s) => {
    const f = hz(60);
    for (let n = 1; n < 9; n++) { const p = f * n * Math.sqrt(1 + 0.0004 * n * n), g = [1, 0.62, 0.4, 0.3, 0.16, 0.12, 0.05, 0.06][n - 1]; for (const det of [-1.6, 1.4]) s.tone({ f: p, d: 2.9 / (1 + n * 0.32), a: 0.002, g: g * 0.5, det }); }
    s.noise({ d: 0.035, g: 0.3, color: 'pink', bp: 500, q: 0.6 });
  } },
  twang: { base: 52, dur: 1.9, db: -16.5, make: (s) => {
    const f = hz(52), b = s.bus({ drive: 1.7, trem: [6.8, 0.35] });
    for (const [type, g, det] of [['sawtooth', 0.5, -4], ['square', 0.22, 4]] as const) s.tone({ type, f: [[0, f * 1.02], [0.05, f]], d: 1.8, a: 0.001, g, det, hp: 120, lp: [[0, 5600], [0.12, 2300], [1.6, 800]], q: 2, to: b });
    s.click(0, 3000, 0.3, 0.01, b);
  } },
  sitar: { base: 57, dur: 1.8, db: -17.5, make: (s) => {
    const f = hz(57), b = s.bus({ drive: 2.2 });
    s.tone({ type: 'sawtooth', f: [[0, f * 1.035], [0.07, f]], d: 1.6, a: 0.001, g: 0.5, bp: [[0, 3600], [0.5, 1700], [1.6, 1100]], q: 1.4, vib: [5, 12], to: b });
    s.tone({ f: [[0, f * 1.035], [0.07, f]], d: 1.5, a: 0.001, g: 0.5, fm: { ratio: 2.003, index: [[0, 3.2], [0.3, 1.4], [1.5, 0.2]] }, to: b }); s.tone({ t: 0.02, type: 'sawtooth', f: f * 1.5, d: 1.2, a: 0.01, g: 0.07, bp: 2400, q: 3, to: b });
  } },
  pluck: { base: 69, dur: 0.6, db: -18.5, make: (s) => { for (const det of [-8, 7]) s.tone({ type: 'sawtooth', f: hz(69), d: 0.48, a: 0.002, g: 0.4, det, lp: [[0, 6200], [0.09, 1900], [0.48, 500]], q: 2.5 }); } },
  revbell: { base: 72, dur: 1.15, db: -20, make: (s) => { const f = hz(72); for (const [m, g] of [[1, 1], [2.76, 0.4], [5.4, 0.18]] as const) s.tone({ f: f * m, d: 1.1, amp: [[0, 0], [0.5, 0.16], [0.9, 0.55], [1.08, 1], [1.1, 0]], g }); } },
  // ─── басы ───
  sub: { base: 33, dur: 2, db: -15, make: (s) => { const f = hz(33), b = s.bus({ drive: 1.8 }); s.tone({ f, d: 1.9, amp: held(1.9, 0.008, 0.3), g: 0.9, to: b }); s.tone({ type: 'triangle', f: f * 2, d: 1.9, amp: held(1.9, 0.008, 0.3), g: 0.28, to: b }); } },
  reese: { base: 33, dur: 1.7, db: -14, make: (s) => {
    const f = hz(33), b = s.bus({ drive: 2.6 });
    for (const det of [-19, 0, 21]) s.tone({ type: 'sawtooth', f, d: 1.6, amp: held(1.6, 0.006, 0.1), g: 0.36, det, lp: [[0, 1500], [0.35, 620], [0.9, 1250], [1.6, 420]], q: 3, to: b });
    s.tone({ f, d: 1.6, amp: held(1.6, 0.006, 0.1), g: 0.4, to: b });
  } },
  didge: { base: 33, dur: 2.7, db: -17, make: (s) => {
    s.voice({ d: 2.6, amp: held(2.6, 0.06, 0.3), f0: hz(33), vowels: [[0, 'o'], [0.4, 'e'], [0.75, 'o'], [1.1, 'i'], [1.5, 'u'], [2, 'e'], [2.6, 'o']], shift: 0.85, breath: 0.3, rough: 0.12, g: 1 }); s.tone({ type: 'triangle', f: hz(33), d: 2.6, amp: held(2.6, 0.06, 0.3), g: 0.4 });
  } },
  // ─── тянутся ───
  strings: { base: 60, dur: 5, db: -21, make: (s) => { for (const [det, r] of [[-13, 5], [-5, 5.6], [4, 5.2], [12, 4.7]] as const) s.tone({ type: 'sawtooth', f: hz(60), d: 4.8, amp: [[0, 0], [0.22, 1], [4.2, 0.85], [4.8, 0]], g: 0.26, det, vib: [r, 9], hp: 160, lp: 3100 }); } },
  spicc: { base: 60, dur: 0.42, db: -17.5, make: (s) => { for (const [det, r] of [[-11, 5], [2, 5.4], [10, 4.8]] as const) s.tone({ type: 'sawtooth', f: hz(60), d: 0.32, a: 0.008, hold: 0.05, g: 0.34, det, vib: [r, 7], hp: 170, lp: [[0, 4200], [0.3, 1500]] }); s.noise({ d: 0.05, a: 0.004, g: 0.12, bp: 2600, q: 0.8 }); } },
  choir: { base: 64, dur: 4.8, db: -18.5, make: (s) => { for (const [m, shift, r] of [[1, 1, 5.1], [1.004, 0.86, 4.6], [0.997, 1.14, 5.6]] as const) s.voice({ d: 4.7, amp: [[0, 0], [0.16, 1], [3.9, 0.85], [4.7, 0]], f0: hz(64) * m, vowels: [[0, 'o'], [0.2, 'a'], [4.7, 'a']], shift, breath: 0.16, vib: [r, 17], g: 0.5 }); } },
  organ: { base: 60, dur: 3.4, db: -18, make: (s) => {
    const f = hz(60), b = s.bus({ drive: 1.5, trem: [5.9, 0.14] });
    for (const [m, g] of [[0.5, 0.5], [1, 0.8], [1.498, 0.28], [2, 0.5], [2.997, 0.26], [4, 0.26], [5.04, 0.12], [8, 0.14]] as const) s.tone({ f: f * m, d: 3.3, amp: held(3.3, 0.008, 0.06), g: g * 0.4, det: s.r.range(-2, 2), to: b });
    s.click(0, 2400, 0.12, 0.01);
  } },
  brass: { base: 57, dur: 1.9, db: -16, make: (s) => {
    const f = hz(57), b = s.bus({ drive: 1.8 });
    for (const det of [-9, 0, 8]) s.tone({ type: 'sawtooth', f: [[0, f * 0.965], [0.05, f]], d: 1.8, amp: [[0, 0], [0.025, 1], [0.2, 0.78], [1.55, 0.7], [1.8, 0]], g: 0.36, det, lp: [[0, 420], [0.07, 3300], [0.35, 1900], [1.8, 1100]], q: 1.2, vib: [5.4, 8], to: b });
  } },
  trumpet: { base: 69, dur: 1.7, db: -17, make: (s) => {
    const f = hz(69), pitch = [[0, f * 0.95], [0.045, f], [1.6, f * 0.997]] as const, amp = [[0, 0], [0.02, 1], [0.12, 0.8], [1.35, 0.75], [1.6, 0]] as const;
    s.tone({ type: 'sawtooth', f: pitch, d: 1.6, amp, g: 0.6, bp: 1500, q: 0.7, vib: [5.7, 20] }); s.tone({ type: 'sawtooth', f: pitch, d: 1.6, amp, g: 0.35, bp: 2900, q: 2.2, vib: [5.7, 20] }); s.tone({ f: pitch, d: 1.6, amp, g: 0.3, vib: [5.7, 20] });
  } },
  lead: { base: 69, dur: 1.8, db: -18, make: (s) => { const f = hz(69), b = s.bus({ drive: 1.8 }); for (const [type, det, g] of [['sawtooth', -7, 0.4], ['sawtooth', 8, 0.4], ['square', 0, 0.18]] as const) s.tone({ type, f, d: 1.7, amp: held(1.7, 0.008, 0.18), g, det, lp: [[0, 6500], [0.25, 3400], [1.7, 2300]], q: 1.6, vib: [5.5, 13], to: b }); } },
  accordion: { base: 64, dur: 1.8, db: -18, make: (s) => { const f = hz(64); for (const [m, det, g] of [[1, -9, 0.4], [1, 9, 0.4], [0.5, 0, 0.26], [2, 4, 0.12]] as const) s.tone({ type: 'sawtooth', f: f * m, d: 1.7, amp: held(1.7, 0.03, 0.1), g, det, hp: 220, lp: 3600, trem: [7, 0.12] }); } },
  whistle: { base: 81, dur: 2, db: -19.5, make: (s) => { const f = hz(81), pitch = [[0, f * 0.93], [0.07, f], [1.9, f * 0.998]] as const; s.tone({ f: pitch, d: 1.9, amp: held(1.9, 0.045, 0.2), g: 0.9, vib: [5.8, 30] }); s.tone({ f: f * 2, d: 1.9, amp: held(1.9, 0.045, 0.2), g: 0.05 }); s.noise({ d: 1.9, amp: held(1.9, 0.03, 0.2), g: 0.22, bp: f, q: 9 }); } },
  ocarina: { base: 76, dur: 1.9, db: -18.5, make: (s) => { const f = hz(76), pitch = [[0, f * 0.96], [0.05, f], [1.8, f * 0.996]] as const; s.tone({ f: pitch, d: 1.8, amp: held(1.8, 0.035, 0.2), g: 0.9, vib: [4.9, 18] }); s.tone({ type: 'triangle', f: f * 2, d: 1.8, amp: held(1.8, 0.035, 0.2), g: 0.08 }); s.noise({ d: 1.8, amp: [[0, 0], [0.02, 1], [0.12, 0.35], [1.8, 0]], g: 0.16, bp: f * 1.8, q: 1.5 }); } },
  whale: { base: 45, dur: 3.9, db: -18, make: (s) => { const f = hz(45), pitch = [[0, f * 0.8], [1.2, f * 1.5], [2.2, f * 1.34], [3.8, f * 0.84]] as const, amp = [[0, 0], [1, 1], [2.6, 0.7], [3.8, 0]] as const; s.tone({ f: pitch, d: 3.8, amp, g: 0.8, vib: [4.4, 45] }); s.tone({ type: 'triangle', f: pitch.map(([t, v]) => [t, v * 2.01] as const), d: 3.8, amp, g: 0.4, vib: [4.4, 60] }); } },
} satisfies Record<string, InstrumentDef>;

export const INSTRUMENTS = { ...BASE, ...STORY };
export type InstrumentId = keyof typeof INSTRUMENTS;
export type Orchestra = Partial<Record<InstrumentId, AudioBuffer>>;
export const BASE_IDS = Object.keys(BASE) as InstrumentId[];
