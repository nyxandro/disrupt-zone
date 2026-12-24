/** Звуки интерфейса и объявлений. */
import type { SoundId } from '../contracts';
import type { SoundDef } from './catalog';
import { keyClack } from './sounds-weapons';
import type { Synth } from './synth';

/** Дудка-казу: пила с дребезжащей мембраной. Главный духовой инструмент проекта. */
export function kazoo(s: Synth, t: number, f: number, d: number, g: number, to?: AudioNode, vib = true) {
  const amp: [number, number][] = [[0, 0], [0.025, 1], [Math.max(0.03, d - 0.05), 0.82], [d, 0]];
  const pitch: [number, number][] = [[0, f * 0.94], [0.04, f], [d, f * 0.992]];
  const v = vib && d > 0.25 ? ([6, 28] as const) : undefined;
  s.tone({ t, type: 'sawtooth', f: pitch, d, amp, g: g * 0.55, bp: 1350, q: 0.8, vib: v, trem: [83, 0.45], to });
  s.tone({ t, type: 'square', f: pitch, d, amp, g: g * 0.22, bp: 2700, q: 2, vib: v, to });
  s.tone({ t, f: pitch, d, amp, g: g * 0.4, vib: v, to });
}

/** Туба: круглый важный «пум». */
export function tuba(s: Synth, t: number, f: number, d: number, g: number, to?: AudioNode) {
  const amp: [number, number][] = [[0, 0], [0.03, 1], [d * 0.6, 0.6], [d, 0]];
  s.tone({ t, type: 'sawtooth', f: [[0, f * 0.97], [0.04, f]], d, amp, g: g * 0.6, lp: [[0, 240], [0.05, 720], [d, 260]], to });
  s.tone({ t, f, d, amp, g: g * 0.7, to });
}

const uiHover: SoundDef['make'] = (s) => { s.click(0, 3300, 0.6, 0.006); s.modes(0, [[1870, 0.022, 0.5]]); };
const uiClick: SoundDef['make'] = (s) => {
  keyClack(s, 0, 0.9, s.r.range(0.96, 1.04));
  s.tone({ f: [[0, 520], [0.03, 780]], d: 0.05, g: 0.35 });
};
const uiBack: SoundDef['make'] = (s) => {
  keyClack(s, 0, 0.8, 0.74);
  s.tone({ f: [[0, 560], [0.06, 300]], d: 0.09, g: 0.4 });
};

const join: SoundDef['make'] = (s) => {
  // дверной звонок опенспейса
  const e = s.bus({ echo: [0.13, 0.3, 0.3] });
  [[0, 987.8], [0.16, 784]].forEach(([t, f]) => {
    s.tone({ t, f, d: 0.6, g: 0.6, fm: { ratio: 3.5, index: [[0, 1.4], [0.12, 0.1]] }, to: e });
    s.tone({ t, f: f * 2, d: 0.3, g: 0.18, to: e });
  });
  s.drop(0.3, 600, 0.2, 0.05, 2);
};

const chat: SoundDef['make'] = (s) => {
  s.tone({ f: [[0, 620], [0.05, 930]], d: 0.09, a: 0.003, g: 0.7 });
  s.tone({ t: 0.075, f: [[0, 930], [0.05, 1240]], d: 0.12, a: 0.003, g: 0.6 });
  s.click(0, 2500, 0.3, 0.008);
};

const countdown: SoundDef['make'] = (s) => {
  s.tone({ type: 'square', f: 440, d: 0.2, a: 0.003, hold: 0.09, g: 0.4, lp: 2600 });
  s.tone({ f: 880, d: 0.22, a: 0.003, hold: 0.08, g: 0.4 });
  s.modes(0, [[1320, 0.05, 0.5], [2100, 0.03, 0.4]]);
};

const go: SoundDef['make'] = (s) => {
  // пневмогудок: три раструба вразнобой, строй плывёт под конец
  const b = s.bus({ drive: 3.4, lp: 5600 });
  const amp: [number, number][] = [[0, 0], [0.018, 1], [0.85, 0.92], [1.05, 0]];
  for (const [f, g] of [[349.2, 0.5], [415.3, 0.45], [523.3, 0.4], [698.5, 0.22]] as const) {
    const pitch: [number, number][] = [[0, f * 0.82], [0.05, f], [0.8, f * 1.005], [1.05, f * 0.9]];
    s.tone({ type: 'sawtooth', f: pitch, d: 1.06, amp, g, det: s.r.range(-9, 9), to: b });
    s.tone({ type: 'square', f: pitch, d: 1.06, amp, g: g * 0.4, det: s.r.range(-14, 14), to: b });
  }
  s.noise({ d: 1.05, amp: [[0, 0.5], [0.05, 0.2], [0.9, 0.14], [1.05, 0]], hp: 2500, lp: 9000 });
};

const win: SoundDef['make'] = (s) => {
  // парад победы, которую оплатила бухгалтерия: казу в три голоса, туба, дробь, тарелка
  const e = s.bus({ g: 0.8 });
  const mel = [[0, 523.3, 0.13], [0.15, 523.3, 0.13], [0.3, 523.3, 0.13], [0.45, 698.5, 0.4], [0.9, 587.3, 0.2], [1.12, 659.3, 0.2], [1.35, 1046.5, 1.25]] as const;
  for (const [t, f, d] of mel) { kazoo(s, t, f, d, 0.62, e); kazoo(s, t, f * 0.7492, d, 0.36, e); kazoo(s, t, f * 0.5946, d, 0.3, e); }
  [[0, 87.3], [0.45, 87.3], [0.9, 98], [1.12, 98], [1.35, 130.8]].forEach(([t, f], i) => tuba(s, t, f, i === 4 ? 1.1 : 0.32, 0.9, e));
  for (let i = 0; i < 14; i++) s.noise({ t: 0.95 + i * 0.028, d: 0.05, g: 0.1 + i * 0.02, bp: 2300, q: 0.6, to: e });
  s.noise({ t: 1.35, d: 1.1, g: 0.5, hp: 4500, to: e });
  s.tone({ t: 1.35, f: [[0, 150], [0.08, 55]], d: 0.25, g: 1, to: e });
  for (let i = 0; i < 9; i++) s.modes(1.5 + i * 0.09, [[2093 * s.r.pick([1, 1.26, 1.5, 2]), 0.16, 0.12]]);
};

const lose: SoundDef['make'] = (s) => {
  // система завершает работу, казу сдувается вместе с самооценкой
  const e = s.bus({ g: 0.9 });
  for (const [t, f, d] of [[0, 523.3, 0.24], [0.27, 466.2, 0.24], [0.54, 415.3, 0.24]] as const) { kazoo(s, t, f, d, 0.6, e); kazoo(s, t, f * 0.8409, d, 0.35, e); }
  const slide: [number, number][] = [[0, 392], [0.35, 380], [1.2, 118]];
  const amp: [number, number][] = [[0, 0], [0.04, 1], [0.9, 0.7], [1.22, 0]];
  s.tone({ t: 0.81, type: 'sawtooth', f: slide, d: 1.22, amp, g: 0.5, bp: 1200, q: 0.8, trem: [83, 0.5], vib: [6, 60], to: e });
  s.tone({ t: 0.81, f: slide, d: 1.22, amp, g: 0.4, vib: [6, 60], to: e });
  [[0, 130.8], [0.27, 116.5], [0.54, 103.8], [0.81, 98]].forEach(([t, f], i) => tuba(s, t, f, i === 3 ? 0.7 : 0.25, 0.85, e));
  // шарик сдулся
  s.noise({ t: 1.75, d: 0.55, amp: [[0, 0], [0.04, 0.6], [0.4, 0.35], [0.55, 0]], bp: [[0, 900], [0.55, 380]], q: 2.5, trem: [39, 1] });
  s.tone({ t: 1.75, type: 'sawtooth', f: [[0, 128], [0.3, 92], [0.55, 60]], d: 0.55, amp: [[0, 0], [0.03, 0.55], [0.4, 0.35], [0.55, 0]], lp: 750, trem: [39, 0.7] });
};

const streak: SoundDef['make'] = (s) => {
  const k = s.r.pick([1, 1.0595, 0.9439]), b = s.bus({ drive: 2.4 }), e = s.bus({ echo: [0.11, 0.4, 0.35] });
  // удар, аккорд и офисный хор «а-а-а»
  s.tone({ f: [[0, 190], [0.07, 62], [0.4, 38]], d: 0.45, g: 1.2, to: b });
  s.noise({ d: 0.6, g: 0.5, hp: 3800 });
  for (const f of [220, 329.6, 440, 659.3]) for (const det of [-9, 9])
    s.tone({ type: 'sawtooth', f: [[0, f * k * 0.5], [0.03, f * k]], d: 0.75, a: 0.004, g: 0.17, det, lp: [[0, 700], [0.05, 5200], [0.75, 700]], q: 4, to: b });
  for (const f of [440, 554.4, 659.3]) s.voice({ t: 0.05, d: 0.95, a: 0.06, amp: [[0, 0], [0.08, 0.5], [0.6, 0.4], [0.95, 0]], f0: f * k * 0.5, vowels: [[0, 'o'], [0.15, 'a'], [0.95, 'a']], vib: [5.4, 26], breath: 0.1, g: 0.4, to: e });
  [880, 1108.7, 1318.5, 1760].forEach((f, i) => s.tone({ t: 0.06 + i * 0.06, type: 'square', f: f * k, d: 0.12, g: 0.09, lp: 5200, to: e }));
};

export const UI_SOUNDS = {
  uiHover: { dur: 0.08, db: -33, ref: 3, vars: 1, jitter: 0.03, make: uiHover },
  uiClick: { dur: 0.15, db: -23, ref: 3, make: uiClick },
  uiBack: { dur: 0.18, db: -24, ref: 3, vars: 1, make: uiBack },
  join: { dur: 1.2, db: -21, ref: 3, vars: 1, jitter: 0, make: join },
  chat: { dur: 0.25, db: -21, ref: 3, vars: 1, jitter: 0.02, make: chat },
  countdown: { dur: 0.35, db: -15, ref: 3, vars: 1, jitter: 0, make: countdown },
  go: { dur: 1.2, db: -12.5, ref: 3, vars: 1, jitter: 0, make: go },
  win: { dur: 2.9, db: -13, ref: 3, vars: 1, jitter: 0, make: win },
  lose: { dur: 2.5, db: -14, ref: 3, vars: 1, jitter: 0, make: lose },
  streak: { dur: 1.5, db: -13, ref: 3, vars: 3, jitter: 0, make: streak },
} satisfies Partial<Record<SoundId, SoundDef>>;
