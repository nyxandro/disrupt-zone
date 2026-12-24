/** Звуки тел: шаги, боль, еда, лужи и всё смешное. */
import type { SoundId } from '../contracts';
import type { SoundDef } from './catalog';
import type { Synth } from './synth';

const hitmarker: SoundDef['make'] = (s) => {
  const k = s.r.range(0.97, 1.04);
  s.click(0, 3600 * k, 0.8, 0.008);
  s.modes(0, [[2350, 0.04, 0.7], [3520, 0.03, 0.5]], { mul: k });
  s.tone({ f: [[0, 700], [0.02, 380]], d: 0.03, g: 0.4 });
};

const headshot: SoundDef['make'] = (s) => {
  const k = s.r.range(0.98, 1.03), b = s.bus({ drive: 1.6 });
  // сковородкой по пустой голове: «дон-н-нг»
  s.noise({ d: 0.03, a: 0.0004, g: 0.9, bp: 2600, q: 0.7, to: b });
  s.tone({ f: [[0, 420], [0.04, 170]], d: 0.09, g: 0.8, to: b });
  s.modes(0, [[1174, 0.42, 0.8], [1866, 0.3, 0.45], [2790, 0.2, 0.35], [4430, 0.1, 0.25]], { mul: k });
  s.modes(0.0, [[1183, 0.4, 0.4]], { mul: k });
};

const killConfirm: SoundDef['make'] = (s) => {
  const k = s.r.range(0.99, 1.015);
  s.tone({ f: [[0, 190], [0.05, 70]], d: 0.13, g: 1 });
  s.noise({ d: 0.03, g: 0.4, bp: 1500, q: 0.8 });
  // «оплата прошла»
  [[0.01, 1046.5], [0.075, 1568], [0.14, 2093]].forEach(([t, f], i) => {
    s.tone({ t, type: 'triangle', f: f * k, d: 0.16 + i * 0.1, g: 0.5 });
    s.tone({ t, f: f * 2.01 * k, d: 0.1 + i * 0.06, g: 0.2 });
  });
  s.modes(0.15, [[5230, 0.16, 0.14], [6870, 0.12, 0.1]], { mul: k });
};

const hurt: SoundDef['make'] = (s) => {
  const k = s.r.range(0.88, 1.16);
  s.tone({ f: [[0, 210], [0.05, 85]], d: 0.1, g: 0.8 });
  s.noise({ d: 0.05, g: 0.5, color: 'pink', bp: 900, q: 0.8 });
  const kind = s.variant % 4, v = { t: 0.015, breath: 0.2, rough: 0.5, g: 0.8 };
  // «ой!», «ай!», «ух!», «э!»
  if (kind === 0) s.voice({ ...v, d: 0.24, f0: [[0, 230 * k], [0.05, 330 * k], [0.24, 190 * k]], vowels: [[0, 'o'], [0.1, 'o'], [0.2, 'i']] });
  else if (kind === 1) s.voice({ ...v, d: 0.24, f0: [[0, 260 * k], [0.05, 370 * k], [0.24, 210 * k]], vowels: [[0, 'a'], [0.1, 'a'], [0.2, 'i']] });
  else if (kind === 2) s.voice({ ...v, d: 0.18, f0: [[0, 190 * k], [0.18, 120 * k]], vowels: [[0, 'u'], [0.18, 'u']], breath: 0.4 });
  else s.voice({ ...v, d: 0.17, f0: [[0, 200 * k], [0.04, 260 * k], [0.17, 170 * k]], vowels: [[0, 'e'], [0.17, 'y']] });
};

const death: SoundDef['make'] = (s) => {
  const k = s.r.range(0.88, 1.14), wob = s.r.range(6, 9);
  // «у-о-о-а-а-а…» с отъездом вниз и свисток падения
  s.voice({ d: 0.72, a: 0.02, amp: [[0, 0], [0.03, 1], [0.45, 0.8], [0.72, 0]], g: 0.8, f0: [[0, 240 * k], [0.1, 400 * k], [0.72, 95 * k]], vowels: [[0, 'u'], [0.12, 'o'], [0.4, 'a'], [0.72, 'o']], breath: 0.15, rough: 0.35, vib: [wob, 70] });
  s.tone({ t: 0.06, f: [[0, 1500 * k], [0.66, 330 * k]], d: 0.68, amp: [[0, 0], [0.05, 0.16], [0.6, 0.13], [0.68, 0]], vib: [9, 45] });
  // шлёпнулся: туша, отскок, что-то выпало из кармана
  const t = 0.74;
  s.tone({ t, f: [[0, 150], [0.05, 58]], d: 0.17, g: 1.2 });
  s.noise({ t, d: 0.1, g: 0.7, color: 'pink', lp: 1100 });
  s.tone({ t: t + 0.16, f: [[0, 130], [0.04, 66]], d: 0.09, g: 0.5 });
  s.modes(t + 0.2, [[2600, 0.05, 0.12], [3900, 0.04, 0.09]], { mul: k });
  s.modes(t + 0.29, [[2600, 0.05, 0.07], [3900, 0.04, 0.05]], { mul: k * 1.05 });
};

const respawn: SoundDef['make'] = (s) => {
  const k = s.r.range(0.98, 1.03), e = s.bus({ echo: [0.09, 0.35, 0.35] });
  // включение: реле, разгон, приветственный аккорд
  s.click(0, 1800, 0.7, 0.014);
  s.tone({ t: 0.02, type: 'sawtooth', f: [[0, 80 * k], [0.32, 620 * k]], d: 0.36, amp: [[0, 0], [0.05, 0.22], [0.3, 0.3], [0.36, 0]], lp: [[0, 300], [0.32, 3200]] });
  s.noise({ t: 0.02, d: 0.36, amp: [[0, 0], [0.32, 0.22], [0.36, 0]], bp: [[0, 500], [0.34, 5200]], q: 1.4 });
  [523.25, 659.25, 783.99, 1174.7].forEach((f, i) => {
    s.tone({ t: 0.3 + i * 0.045, type: 'triangle', f: f * k, d: 0.5 - i * 0.05, a: 0.004, g: 0.34, to: e });
    s.tone({ t: 0.3 + i * 0.045, f: f * 2 * k, d: 0.25, a: 0.004, g: 0.12, to: e });
  });
};

const jump: SoundDef['make'] = (s) => {
  const k = s.r.range(0.88, 1.14);
  s.noise({ d: 0.09, a: 0.003, g: 0.5, color: 'pink', bp: [[0, 700 * k], [0.09, 1500 * k]], q: 1 });
  s.tone({ f: [[0, 150 * k], [0.13, 420 * k]], d: 0.15, a: 0.006, g: 0.35, vib: [28, 60] });
  if (s.r.chance(0.6)) s.voice({ t: 0.01, d: 0.1, f0: [[0, 210 * k], [0.1, 300 * k]], vowels: [[0, 'o'], [0.1, 'a']], breath: 0.5, g: 0.22 });
};

const land: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.1);
  s.tone({ f: [[0, 165 * k], [0.05, 62]], d: 0.14, g: 1 });
  s.noise({ d: 0.09, a: 0.002, g: 0.6, color: 'pink', lp: 1300 });
  s.noise({ t: 0.035, d: 0.07, a: 0.004, g: 0.25, bp: 2100 * k, q: 0.9 });
  s.tone({ t: 0.05, f: [[0, 120], [0.03, 70]], d: 0.07, g: 0.4 });
};

const step: SoundDef['make'] = (s) => {
  const k = s.r.range(0.82, 1.2);
  s.tone({ f: [[0, 135 * k], [0.03, 72]], d: 0.055, a: 0.002, g: 0.8 });
  s.noise({ d: 0.05, a: 0.002, g: 0.55, color: 'pink', bp: 620 * k, q: 0.7 });
  s.noise({ t: s.r.range(0.028, 0.045), d: 0.05, a: 0.003, g: 0.3, bp: 1700 * k, q: 0.8 });
  // изредка подошва поскрипывает по ламинату
  if (s.r.chance(0.34)) s.tone({ t: 0.03, type: 'triangle', f: [[0, 1300 * k], [0.05, 1750 * k]], d: 0.055, a: 0.01, g: 0.05 });
};

const squelch = (s: Synth, t: number, g: number, k: number) => {
  s.noise({ t, d: 0.1, a: 0.003, g, color: 'pink', bp: [[0, 420 * k], [0.05, 1350 * k], [0.1, 520 * k]], q: 2.6 });
  s.drop(t + 0.03, 260 * k, g * 0.5, 0.06, 2.4);
};

const splat: SoundDef['make'] = (s) => {
  const k = s.r.range(0.86, 1.18);
  s.noise({ d: 0.09, a: 0.001, g: 1, color: 'pink', lp: [[0, 5200], [0.09, 700]] });
  s.tone({ f: [[0, 240 * k], [0.05, 95]], d: 0.09, g: 0.7 });
  squelch(s, 0.02, 0.7, k);
  for (let i = 0; i < 4; i++) s.drop(0.07 + i * 0.045 + s.r.range(0, 0.02), s.r.range(520, 1300), 0.2);
};

const soaked: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.1);
  s.noise({ d: 0.5, a: 0.004, g: 1, color: 'pink', lp: [[0, 7000], [0.12, 2300], [0.5, 500]] });
  s.tone({ f: [[0, 200], [0.09, 64]], d: 0.18, g: 1 });
  squelch(s, 0.12, 0.8, k); squelch(s, 0.24, 0.55, k * 1.2);
  for (let i = 0; i < 11; i++) s.drop(0.12 + s.r.next() * 0.6, s.r.range(380, 1500), s.r.range(0.1, 0.24));
  // «фу-у-у, бр-р-р»
  s.voice({ t: 0.4, d: 0.5, a: 0.04, f0: [[0, 210 * k], [0.12, 250 * k], [0.5, 140 * k]], vowels: [[0, 'u'], [0.5, 'u']], breath: 0.35, g: 0.62, vib: [24, 220] });
};

const slip: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.1);
  // пятка скрипнула, свисток вверх, свисток вниз, шлёп
  s.tone({ type: 'sawtooth', f: [[0, 1250 * k], [0.03, 1900 * k], [0.09, 1500 * k]], d: 0.1, a: 0.004, g: 0.22, bp: 1800, q: 2.2 });
  s.tone({ t: 0.07, f: [[0, 480 * k], [0.22, 1750 * k], [0.55, 380 * k]], d: 0.56, amp: [[0, 0], [0.03, 0.5], [0.45, 0.4], [0.56, 0]], vib: [13, 35] });
  s.noise({ t: 0.07, d: 0.5, amp: [[0, 0], [0.2, 0.08], [0.5, 0]], bp: [[0, 900], [0.22, 3300], [0.5, 900]], q: 3 });
  s.tone({ t: 0.64, f: [[0, 160], [0.04, 60]], d: 0.14, g: 1 });
  s.noise({ t: 0.64, d: 0.07, g: 0.7, color: 'pink', lp: 2400 });
};

const pickup: SoundDef['make'] = (s) => {
  const k = s.r.range(0.98, 1.04);
  s.drop(0, 420 * k, 0.6, 0.05, 2);
  [[0.045, 880], [0.105, 1318.5]].forEach(([t, f]) => { s.tone({ t, type: 'triangle', f: f * k, d: 0.24, g: 0.5 }); s.tone({ t, f: f * 3 * k, d: 0.07, g: 0.14 }); });
};

const eat: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.12);
  for (let i = 0; i < 4; i++) {
    const t = i * 0.15 + s.r.range(0, 0.015);
    // хруст: рой мелких изломов, а под ним — чавканье
    for (let j = 0; j < 7; j++) s.click(t + s.r.range(0, 0.05), s.r.range(1300, 4600), s.r.range(0.3, 0.8) * (1 - i * 0.14), 0.008);
    s.noise({ t: t + 0.03, d: 0.08, a: 0.012, g: 0.5, color: 'pink', bp: [[0, 380 * k], [0.05, 950 * k], [0.08, 500 * k]], q: 3 });
  }
  // «ням» и культурная отрыжка
  s.voice({ t: 0.64, d: 0.2, f0: [[0, 190 * k], [0.08, 250 * k], [0.2, 170 * k]], vowels: [[0, 'i'], [0.07, 'a'], [0.2, 'u']], g: 0.5 });
  s.voice({ t: 0.93, d: 0.26, f0: [[0, 72 * k], [0.26, 55 * k]], vowels: [[0, 'o'], [0.26, 'a']], rough: 1.6, breath: 0.2, g: 0.62, shift: 0.85 });
};

const drink: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.1);
  s.click(0, 2400, 0.5, 0.012); s.noise({ t: 0.01, d: 0.16, a: 0.005, g: 0.3, hp: 3200 });
  for (let i = 0; i < 3; i++) {
    const t = 0.16 + i * 0.19;
    s.tone({ t, f: [[0, 330 * k], [0.05, 150 * k], [0.12, 270 * k]], d: 0.13, a: 0.01, g: 0.8 });
    s.noise({ t, d: 0.09, a: 0.01, g: 0.3, color: 'pink', bp: 520 * k, q: 3 });
    s.drop(t + 0.09, 480 * k, 0.22, 0.04, 1.7);
  }
  s.voice({ t: 0.78, d: 0.5, a: 0.05, f0: [[0, 175 * k], [0.12, 205 * k], [0.5, 120 * k]], vowels: [[0, 'a'], [0.5, 'a']], breath: 0.75, g: 0.55 });
};

const laugh: SoundDef['make'] = (s) => {
  // четыре характера: злодей, хихикалка, хрюндель, бас из бухгалтерии
  const kind = s.variant % 4, k = s.r.range(0.94, 1.08);
  const p = [
    { f: 250, shift: 1, v: 'a', n: 7, gap: 0.165, len: 0.12 }, { f: 430, shift: 1.25, v: 'i', n: 10, gap: 0.115, len: 0.08 },
    { f: 215, shift: 0.98, v: 'e', n: 6, gap: 0.17, len: 0.125 }, { f: 135, shift: 0.85, v: 'o', n: 6, gap: 0.21, len: 0.15 },
  ][kind] as { f: number; shift: number; v: 'a' | 'i' | 'e' | 'o'; n: number; gap: number; len: number };
  let t = 0.02;
  // разгон на вдохе
  s.noise({ d: 0.12, a: 0.05, g: 0.12, bp: [[0, 900], [0.12, 1800]], q: 1.5 });
  t += 0.08;
  for (let i = 0; i < p.n; i++) {
    const bend = i === 0 ? 1.12 : 1.28 - i * (0.42 / p.n), f = p.f * k * bend * s.r.range(0.97, 1.04);
    s.noise({ t, d: 0.05, a: 0.012, g: 0.2, bp: 1500 * p.shift, q: 0.8 });
    s.voice({ t: t + 0.028, d: p.len, a: 0.014, hold: p.len * 0.35, f0: [[0, f * 0.94], [0.03, f * 1.09], [p.len, f * 0.84]], vowels: [[0, p.v], [p.len, p.v]], breath: 0.22, shift: p.shift * k, g: 0.85 * (1 - i / (p.n * 2.2)), rough: kind === 2 ? 0.5 : 0.15 });
    t += p.gap * s.r.range(0.94, 1.08);
    if (kind === 2 && i === 2) { snort(s, t, k); t += 0.24; }
  }
  if (kind === 2) snort(s, t, k * 1.1);
  else if (kind === 1) s.tone({ t: t + 0.03, f: [[0, 900 * k], [0.16, 1650 * k]], d: 0.2, a: 0.05, g: 0.1, vib: [18, 70] });
  else s.voice({ t: t + 0.02, d: 0.34, a: 0.05, f0: [[0, p.f * 1.05 * k], [0.34, p.f * 0.6 * k]], vowels: [[0, 'o'], [0.34, 'u']], breath: 0.6, g: 0.36, shift: p.shift });
};
const snort = (s: Synth, t: number, k: number) => {
  s.noise({ t, d: 0.2, a: 0.03, g: 0.75, color: 'pink', bp: [[0, 420 * k], [0.2, 640 * k]], q: 2.2, trem: [34, 1] });
  s.tone({ t, type: 'sawtooth', f: [[0, 62 * k], [0.2, 88 * k]], d: 0.2, a: 0.03, g: 0.35, lp: 700 });
};

const oneClap = (s: Synth, t: number, g: number, k: number) => {
  for (const [dt, a] of [[0, 0.7], [0.007, 0.8], [0.015, 1]] as const) s.noise({ t: t + dt, d: dt === 0.015 ? 0.09 : 0.012, a: 0.0006, g: g * a, bp: 1250 * k, q: 1.3 });
  s.modes(t + 0.014, [[680 * k, 0.04, 0.35], [1050 * k, 0.03, 0.3]], { g });
};
const clap: SoundDef['make'] = (s) => {
  // издевательски медленно, ладони каждый раз чуть разные
  let t = 0;
  for (let i = 0; i < 4; i++) { oneClap(s, t, s.r.range(0.75, 1), s.r.range(0.85, 1.15)); t += 0.5 + s.r.range(-0.03, 0.04); }
  if (s.variant % 2) {
    // покашливание из заднего ряда
    s.voice({ t: t - 0.14, d: 0.1, f0: 150, vowels: [[0, 'y'], [0.1, 'a']], breath: 0.95, g: 0.3 });
    s.voice({ t: t + 0.06, d: 0.13, f0: 140, vowels: [[0, 'y'], [0.13, 'a']], breath: 0.95, g: 0.24 });
  } else for (let i = 0; i < 3; i++) oneClap(s, t + i * 0.12, 0.45 - i * 0.12, 1.1);
};

const sad: SoundDef['make'] = (s) => {
  // «уа-уа-уа-уаааа»: тромбон с сурдиной
  const k = s.r.range(0.97, 1.04), b = s.bus({ drive: 1.6 });
  const notes = [[0, 293.7, 0.27], [0.3, 277.2, 0.27], [0.6, 261.6, 0.27], [0.9, 246.9, 0.95]] as const;
  for (const [t, f, d] of notes) {
    const long = d > 0.5, wah: [number, number][] = [[0, 420], [0.09, 1500], [d, long ? 520 : 460]];
    const pitch: [number, number][] = long ? [[0, f * k * 1.03], [0.3, f * k], [d, f * k * 0.86]] : [[0, f * k * 0.96], [0.05, f * k], [d, f * k * 0.985]];
    const amp: [number, number][] = [[0, 0], [0.04, 1], [d * 0.75, 0.75], [d, 0]];
    for (const det of [-7, 6]) s.tone({ t, type: 'sawtooth', f: pitch, d, amp, det, g: 0.42, lp: wah, q: 7, vib: long ? [5.5, 45] : undefined, to: b });
    s.tone({ t, f: pitch, d, amp, g: 0.35, vib: long ? [5.5, 45] : undefined, to: b });
  }
  // и одинокая слеза
  s.drop(1.9, 900 * k, 0.4, 0.05, 2);
};

const tilt: SoundDef['make'] = (s) => {
  const k = s.r.range(0.95, 1.06);
  // крышка чайника дребезжит всё чаще, свисток выходит на визг, внутри рычание
  for (let i = 0, t = 0; i < 15; i++) { t += 0.085 - i * 0.0035; s.modes(t, [[1750, 0.03, 0.3], [2900, 0.02, 0.25]], { mul: k * s.r.range(0.92, 1.1) }); }
  s.tone({ t: 0.12, f: [[0, 620 * k], [0.55, 2350 * k], [0.95, 2480 * k]], d: 1, amp: [[0, 0], [0.5, 0.4], [0.88, 0.45], [1, 0]], vib: [27, 40] });
  s.tone({ t: 0.12, f: [[0, 640 * k], [0.55, 2440 * k], [0.95, 2560 * k]], d: 1, amp: [[0, 0], [0.5, 0.25], [0.88, 0.3], [1, 0]], vib: [23, 45] });
  s.noise({ t: 0.1, d: 1.05, amp: [[0, 0], [0.5, 0.35], [0.9, 0.4], [1.05, 0]], bp: [[0, 1500], [0.6, 4800]], q: 0.9 });
  s.voice({ d: 0.85, a: 0.08, amp: [[0, 0], [0.1, 0.6], [0.7, 1], [0.85, 0]], f0: [[0, 92 * k], [0.8, 172 * k]], vowels: [[0, 'y'], [0.4, 'e'], [0.85, 'a']], rough: 2, breath: 0.25, g: 0.75, shift: 0.9 });
};

export const BODY_SOUNDS = {
  hitmarker: { dur: 0.15, db: -18, ref: 4, gap: 0.03, make: hitmarker },
  headshot: { dur: 0.7, db: -14.5, ref: 5, gap: 0.04, make: headshot },
  killConfirm: { dur: 0.7, db: -15.5, ref: 5, make: killConfirm },
  hurt: { dur: 0.4, db: -16.5, ref: 3, vars: 8, gap: 0.08, make: hurt },
  death: { dur: 1.4, db: -14, ref: 4, make: death },
  respawn: { dur: 1.3, db: -18, ref: 3, vars: 2, make: respawn },
  jump: { dur: 0.25, db: -20, ref: 1.6, make: jump },
  land: { dur: 0.25, db: -19, ref: 2, make: land },
  step: { dur: 0.15, db: -19, ref: 1.7, vars: 8, make: step },
  splat: { dur: 0.45, db: -16, ref: 3, gap: 0.04, make: splat },
  soaked: { dur: 1.05, db: -14, ref: 4, make: soaked },
  slip: { dur: 0.9, db: -17, ref: 3, make: slip },
  pickup: { dur: 0.45, db: -19, ref: 2.5, make: pickup },
  eat: { dur: 1.3, db: -18.5, ref: 2.5, make: eat },
  drink: { dur: 1.4, db: -18.5, ref: 2.5, make: drink },
  laugh: { dur: 2.2, db: -13, ref: 4.5, vars: 8, make: laugh },
  clap: { dur: 2.7, db: -14.5, ref: 4.5, make: clap },
  sad: { dur: 2.2, db: -15.5, ref: 4.5, vars: 2, make: sad },
  tilt: { dur: 1.3, db: -15, ref: 3.5, make: tilt },
} satisfies Partial<Record<SoundId, SoundDef>>;
