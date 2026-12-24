/** Звуки оружия и всего, что летает и бьётся. */
import type { SoundId } from '../contracts';
import type { SoundDef } from './catalog';
import type { Synth } from './synth';

/** Звонкий железный язычок кассы: негармоничные частоты, быстро гаснут. */
const registerBell = (s: Synth, t: number, g: number, mul = 1, len = 1) =>
  s.modes(t, [[2093, 0.16 * len, 1], [3322, 0.11 * len, 0.6], [5230, 0.07 * len, 0.45], [7310, 0.045 * len, 0.3]], { g, mul });

/** Одна клавиша на синих свитчах: щелчок вниз, глухой стук дна, щелчок вверх. */
export function keyClack(s: Synth, t: number, g: number, mul = 1) {
  s.click(t, 4200 * mul, g, 0.008);
  s.modes(t + 0.002, [[1650 * mul, 0.028, 0.5], [2900 * mul, 0.018, 0.4], [520 * mul, 0.035, 0.35]], { g });
  s.click(t + 0.03 + s.r.range(0, 0.012), 5600 * mul, g * 0.45, 0.006);
}

const shotToken: SoundDef['make'] = (s) => {
  const k = s.r.range(0.94, 1.07);
  const b = s.bus({ drive: 2.6, g: 0.9 });
  s.noise({ d: 0.05, g: 0.9, hp: 900, lp: [[0, 9000], [0.05, 2600]], to: b });
  s.tone({ type: 'triangle', f: [[0, 430 * k], [0.03, 150 * k], [0.09, 74]], d: 0.11, g: 1, to: b });
  s.tone({ type: 'square', f: [[0, 1250 * k], [0.02, 420 * k]], d: 0.03, g: 0.35, lp: 5000, to: b });
  // касса: храповик и монетка
  s.click(0.026, 3400 * k, 0.55, 0.009);
  s.click(0.041, 2500 * k, 0.4, 0.009);
  registerBell(s, 0.012, 0.2, k * s.r.range(0.96, 1.08), 0.8);
};

const shotHallu: SoundDef['make'] = (s) => {
  const k = s.r.range(0.94, 1.06), b = s.bus({ drive: 3 });
  // «Ч…»
  s.noise({ d: 0.09, a: 0.001, g: 0.8, bp: [[0, 5200], [0.09, 2600]], q: 0.9, to: b });
  // «…ХИ!» — чих с гласной
  s.voice({ t: 0.035, d: 0.2, f0: [[0, 330 * k], [0.06, 420 * k], [0.2, 150 * k]], vowels: [[0, 'i'], [0.09, 'u']], breath: 0.7, g: 1.7, shift: 1.05 });
  // бум
  s.tone({ f: [[0, 190], [0.05, 92], [0.34, 40]], d: 0.42, g: 1, to: b });
  s.noise({ d: 0.42, g: 0.62, color: 'pink', lp: [[0, 6500], [0.08, 1500], [0.42, 260]], to: b });
  // радужный свист: семь цветов — семь ступенек, слегка невпопад
  const scale = [1, 1.125, 1.26, 1.5, 1.68, 2, 2.25];
  const up = s.r.chance(0.6), e = s.bus({ echo: [0.07, 0.35, 0.4] });
  for (let i = 0; i < 7; i++) {
    const f = 1050 * k * scale[up ? i : 6 - i] * s.r.range(0.985, 1.015);
    s.tone({ t: 0.1 + i * 0.042, f: [[0, f], [0.07, f * 1.05]], d: 0.16, a: 0.006, g: 0.24, vib: [19, 40], to: e });
  }
  s.tone({ t: 0.08, f: [[0, 900 * k], [0.2, 2700 * k], [0.5, 1500 * k]], d: 0.62, a: 0.05, g: 0.17, vib: [11, 70], to: e });
};

const shotRail: SoundDef['make'] = (s) => {
  const k = s.r.range(0.95, 1.05), b = s.bus({ drive: 4 });
  // заряд — ровно столько, чтобы ухо успело его заметить
  s.tone({ type: 'sawtooth', f: [[0, 260 * k], [0.05, 5200 * k]], d: 0.055, amp: [[0, 0.1], [0.045, 0.6], [0.055, 0]], lp: 9000 });
  const t = 0.046;
  // хлыст
  s.noise({ t, d: 0.09, g: 1.3, a: 0.0004, bp: [[0, 9500], [0.03, 3800], [0.09, 1100]], q: 0.8, to: b });
  s.tone({ t, type: 'sawtooth', f: [[0, 5600 * k], [0.04, 700 * k], [0.16, 90]], d: 0.2, g: 0.8, to: b, fm: { ratio: 1.41, index: [[0, 2.2], [0.15, 0.2]] } });
  s.tone({ t, f: [[0, 190], [0.06, 74], [0.36, 32]], d: 0.42, g: 1.2, to: b });
  s.noise({ t: t + 0.01, d: 0.95, g: 0.5, color: 'pink', bp: [[0, 3000], [0.9, 420]], q: 0.7 });
  // разряд по корпусу и воющий вниз вентилятор видеокарты
  for (let i = 0; i < 7; i++) s.click(t + 0.05 + s.r.range(0, 0.3), s.r.range(3500, 8500), s.r.range(0.25, 0.7), 0.008);
  s.tone({ t: t + 0.03, type: 'triangle', f: [[0, 1750 * k], [1.1, 430 * k]], d: 1.2, a: 0.03, g: 0.24, vib: [31, 25] });
  s.noise({ t: t + 0.05, d: 1.05, a: 0.04, g: 0.2, bp: [[0, 2100], [0.85, 520]], q: 3 });
};

const shotDiffuser: SoundDef['make'] = (s) => {
  const k = s.r.range(0.93, 1.07), b = s.bus({ drive: 2.2 });
  s.tone({ f: [[0, 230 * k], [0.05, 105 * k], [0.3, 46]], d: 0.36, a: 0.003, g: 1.2, to: b });
  s.noise({ d: 0.12, a: 0.002, g: 0.9, color: 'brown', lp: 900, to: b });
  // труба: гулкий «донк»
  s.modes(0.004, [[176, 0.32, 0.9], [352, 0.2, 0.45], [610, 0.12, 0.25], [905, 0.08, 0.14]], { mul: k, g: 0.8, to: b });
  // уходящий шелест и лёгкое «недорендерено»
  s.noise({ t: 0.03, d: 0.6, a: 0.05, g: 0.42, color: 'pink', bp: [[0, 420], [0.18, 1500], [0.6, 600]], q: 1.1 });
  for (let i = 0; i < 6; i++) s.tone({ t: 0.09 + i * 0.045, type: 'square', f: s.r.pick([220, 277, 330, 415, 494, 622]) * k, d: 0.04, a: 0.002, g: 0.07, lp: 2400 });
};

const swing: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.12);
  s.noise({ d: 0.24, amp: [[0, 0], [0.09, 1], [0.24, 0]], color: 'pink', bp: [[0, 420 * k], [0.1, 1900 * k], [0.24, 560 * k]], q: 1.5 });
  s.noise({ d: 0.2, amp: [[0, 0], [0.08, 0.3], [0.2, 0]], hp: 4200 });
  for (let i = 0; i < 3; i++) keyClack(s, 0.05 + i * 0.045 + s.r.range(0, 0.015), 0.09, s.r.range(0.9, 1.3));
};

const swingHeavy: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.1);
  s.noise({ d: 0.46, amp: [[0, 0], [0.16, 0.5], [0.27, 1], [0.46, 0]], color: 'pink', bp: [[0, 190 * k], [0.27, 1150 * k], [0.46, 300 * k]], q: 1.6, trem: [23, 0.55] });
  s.noise({ d: 0.42, amp: [[0, 0], [0.26, 0.8], [0.42, 0]], color: 'brown', bp: [[0, 90], [0.27, 260], [0.42, 110]], q: 1.2 });
  // кряхтение: бьют-то двумя руками
  s.voice({ t: 0.05, d: 0.26, f0: [[0, 120 * k], [0.2, 175 * k], [0.26, 140 * k]], vowels: [[0, 'y'], [0.2, 'a']], breath: 0.4, g: 0.24, rough: 0.5 });
};

const hitKeyboard: SoundDef['make'] = (s) => {
  const k = s.r.range(0.93, 1.08), b = s.bus({ drive: 1.8 });
  s.tone({ f: [[0, 260 * k], [0.05, 95]], d: 0.1, g: 0.9, to: b });
  s.noise({ d: 0.05, a: 0.0005, g: 0.8, bp: 1700 * k, q: 0.7, to: b });
  s.modes(0, [[870, 0.07, 0.5], [1490, 0.05, 0.4], [2380, 0.035, 0.3]], { mul: k, to: b });
  // все клавиши прожались разом, потом разлетаются
  for (let i = 0; i < 10; i++) keyClack(s, s.r.range(0.002, 0.05), s.r.range(0.3, 0.6), s.r.range(0.75, 1.35));
  for (let i = 0; i < 9; i++) keyClack(s, 0.07 + (i * 0.05 + s.r.range(0, 0.03)) * (1 + i * 0.05), 0.36 * (1 - i / 11), s.r.range(0.8, 1.6));
  // пробел звенит стабилизатором
  s.modes(0.01, [[3150, 0.22, 0.1], [4720, 0.16, 0.07]], { mul: k });
};

const dry: SoundDef['make'] = (s) => {
  const k = s.r.range(0.95, 1.06);
  s.click(0, 3100 * k, 1, 0.01); s.modes(0, [[1180, 0.03, 0.5], [2260, 0.02, 0.4]], { mul: k });
  s.click(0.055, 2300 * k, 0.7, 0.01); s.modes(0.055, [[840, 0.035, 0.4]], { mul: k });
  s.tone({ t: 0.07, type: 'square', f: [[0, 196 * k], [0.09, 165 * k]], d: 0.1, a: 0.004, g: 0.12, lp: 1500 });
};

const reloadStart: SoundDef['make'] = (s) => {
  const k = s.r.range(0.95, 1.06);
  s.click(0, 2700 * k, 0.8, 0.012); s.modes(0, [[720, 0.05, 0.5], [1340, 0.035, 0.4]], { mul: k });
  // защёлка и выезжающий ящик кассы
  s.noise({ t: 0.05, d: 0.2, amp: [[0, 0], [0.03, 0.5], [0.17, 0.35], [0.2, 0]], bp: [[0, 900 * k], [0.2, 2100 * k]], q: 1.8, trem: [58, 0.7] });
  s.tone({ t: 0.24, f: [[0, 210], [0.05, 110]], d: 0.08, g: 0.7 });
  s.click(0.24, 1500 * k, 0.7, 0.02);
};

const reloadEnd: SoundDef['make'] = (s) => {
  const k = s.r.range(0.96, 1.05);
  s.noise({ d: 0.08, amp: [[0, 0.1], [0.07, 0.5], [0.08, 0]], bp: [[0, 1900 * k], [0.08, 1000 * k]], q: 1.8, trem: [62, 0.6] });
  s.tone({ t: 0.08, f: [[0, 260], [0.05, 120]], d: 0.09, g: 0.9 });
  s.click(0.08, 1900 * k, 1, 0.018); s.modes(0.08, [[640, 0.06, 0.5], [1190, 0.045, 0.4]], { mul: k });
  s.click(0.15, 3600 * k, 0.6, 0.01);
  registerBell(s, 0.16, 0.42, k, 2.4);
};

const draw: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.12);
  s.noise({ d: 0.17, amp: [[0, 0], [0.06, 0.6], [0.17, 0]], color: 'pink', bp: [[0, 1100 * k], [0.17, 2600 * k]], q: 0.9 });
  s.click(0.12, 2500 * k, 0.7, 0.012); s.modes(0.12, [[960, 0.04, 0.45], [1730, 0.03, 0.3]], { mul: k });
  s.click(0.165, 3300 * k, 0.45, 0.009);
};

const throwSnd: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.1);
  s.noise({ d: 0.3, amp: [[0, 0], [0.08, 1], [0.3, 0]], color: 'pink', bp: [[0, 620 * k], [0.1, 1500 * k], [0.3, 800 * k]], q: 2.2, trem: [17, 0.6] });
  s.voice({ d: 0.15, f0: [[0, 170 * k], [0.05, 250 * k], [0.15, 190 * k]], vowels: [[0, 'e'], [0.12, 'y']], breath: 0.45, g: 0.32 });
};

const explosion: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.08), b = s.bus({ drive: 5 });
  s.tone({ f: [[0, 230 * k], [0.06, 84], [0.8, 30]], d: 1, a: 0.001, g: 1.3, to: b });
  s.noise({ d: 0.06, a: 0.0004, g: 1.2, lp: 11000, to: b });
  s.noise({ d: 1.15, g: 1.2, color: 'pink', lp: [[0, 8000], [0.14, 2100], [1.1, 160]], to: b });
  s.noise({ t: 0.05, d: 1.75, a: 0.08, g: 1.1, color: 'brown', lp: [[0, 900], [1.7, 110]] });
  // обломки офиса сыплются
  for (let i = 0; i < 13; i++) {
    const t = 0.28 + s.r.next() ** 1.4 * 1.05, g = 0.42 * (1.5 - t);
    if (s.r.chance(0.4)) keyClack(s, t, g, s.r.range(0.6, 1.2));
    else { s.click(t, s.r.range(900, 4200), g * 1.6, 0.02); s.modes(t, [[s.r.range(500, 1700), 0.04, 0.7]], { g }); }
  }
  // резиновая утка тоже была в зоне поражения
  for (const [t, g] of [[0.55, 0.42], [0.86, 0.2]] as const) s.tone({ t, type: 'sawtooth', f: [[0, 700 * k], [0.05, 1180 * k], [0.18, 640 * k]], d: 0.2, a: 0.012, hold: 0.08, g, bp: 1500, q: 1.6 });
};

const CERAMIC = [[1830, 0.13, 0.9], [2740, 0.1, 0.7], [4130, 0.08, 0.6], [5870, 0.05, 0.4], [7450, 0.035, 0.25]] as const;
const mugBreak: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.1);
  s.noise({ d: 0.05, a: 0.0004, g: 1, hp: 1300, lp: 9000 });
  s.tone({ f: [[0, 420], [0.04, 170]], d: 0.07, g: 0.7 });
  s.modes(0, CERAMIC, { mul: k, g: 0.55 });
  for (let i = 0; i < 9; i++) s.modes(0.03 + s.r.next() ** 1.4 * 0.42, CERAMIC.slice(0, 3), { mul: k * s.r.range(1.05, 1.9), g: s.r.range(0.08, 0.22) });
  // кофе
  s.noise({ t: 0.01, d: 0.3, a: 0.02, g: 0.5, color: 'pink', bp: [[0, 1300], [0.3, 480]], q: 0.8 });
  for (let i = 0; i < 4; i++) s.drop(0.12 + i * 0.07 + s.r.range(0, 0.03), s.r.range(420, 900), 0.14);
};

const captcha: SoundDef['make'] = (s) => {
  const k = s.r.range(0.97, 1.03), b = s.bus({ drive: 3 });
  s.noise({ d: 0.12, a: 0.0004, g: 1.1, lp: [[0, 12000], [0.12, 2200]], to: b });
  s.tone({ f: [[0, 300], [0.08, 80]], d: 0.16, g: 1, to: b });
  // свист в ушах
  s.tone({ t: 0.05, f: 3950 * k, d: 1.2, a: 0.02, g: 0.2, vib: [5, 9] });
  s.tone({ t: 0.05, f: 4010 * k, d: 1.1, a: 0.02, g: 0.13 });
  // «вы не робот?» — три издевательских отказа
  for (let i = 0; i < 3; i++) {
    const t = 0.26 + i * 0.2;
    s.tone({ t, type: 'square', f: 233 * k, d: 0.13, a: 0.004, hold: 0.07, g: 0.24, lp: 1800 });
    s.tone({ t, type: 'square', f: 247 * k, d: 0.13, a: 0.004, hold: 0.07, g: 0.24, lp: 1800 });
  }
};

const glass: SoundDef['make'] = (s) => {
  const k = s.r.range(0.92, 1.08);
  s.noise({ d: 0.07, a: 0.0004, g: 1, hp: 2200 });
  s.tone({ f: [[0, 330], [0.05, 120]], d: 0.09, g: 0.7 });
  s.noise({ d: 0.55, g: 0.42, bp: [[0, 7600], [0.55, 4300]], q: 0.8, trem: [47, 0.6] });
  for (let i = 0; i < 26; i++) {
    const t = i < 6 ? s.r.range(0, 0.03) : 0.04 + s.r.next() ** 1.5 * 0.85;
    const f = s.r.range(2300, 7800) * k;
    s.modes(t, [[f, s.r.range(0.05, 0.22), 1], [f * 1.63, 0.06, 0.45]], { g: s.r.range(0.06, 0.2) * (1.1 - t) });
  }
};

const impactWall: SoundDef['make'] = (s) => {
  const k = s.r.range(0.8, 1.25);
  s.click(0, 2600 * k, 1, 0.014);
  s.tone({ f: [[0, 330 * k], [0.04, 120]], d: 0.06, g: 0.7 });
  s.noise({ t: 0.004, d: 0.11, g: 0.35, color: 'pink', bp: [[0, 1500 * k], [0.11, 700]], q: 0.8 });
  if (s.r.chance(0.5)) { const f = s.r.range(1900, 3600); s.tone({ t: 0.006, f: [[0, f], [0.2, f * s.r.pick([0.45, 1.6])]], d: 0.2, a: 0.004, g: 0.13, vib: [38, 50] }); }
  for (let i = 0; i < 3; i++) s.click(s.r.range(0.04, 0.17), s.r.range(2500, 6000), 0.13, 0.008);
};

export const WEAPON_SOUNDS = {
  shot0: { dur: 0.3, db: -13, ref: 5, make: shotToken },
  shot1: { dur: 1, db: -9.5, ref: 6, make: shotHallu },
  shot2: { dur: 1.45, db: -9, ref: 8, make: shotRail },
  shot3: { dur: 0.9, db: -11, ref: 6, make: shotDiffuser },
  swing: { dur: 0.35, db: -23, ref: 2.2, make: swing },
  swingHeavy: { dur: 0.6, db: -20, ref: 2.6, make: swingHeavy },
  hitKeyboard: { dur: 0.95, db: -12, ref: 3.5, make: hitKeyboard },
  dry: { dur: 0.3, db: -21, ref: 1.6, make: dry },
  reloadStart: { dur: 0.45, db: -19, ref: 1.8, make: reloadStart },
  reloadEnd: { dur: 0.75, db: -20, ref: 1.8, make: reloadEnd },
  draw: { dur: 0.3, db: -21, ref: 1.6, make: draw },
  throw: { dur: 0.4, db: -21, ref: 2.4, make: throwSnd },
  explosion: { dur: 1.9, db: -7, ref: 9, gap: 0.03, make: explosion },
  mugBreak: { dur: 0.8, db: -13, ref: 4, make: mugBreak },
  captcha: { dur: 1.4, db: -11, ref: 6, make: captcha },
  glass: { dur: 1.3, db: -12.5, ref: 5, gap: 0.02, make: glass },
  impactWall: { dur: 0.35, db: -18, ref: 2.2, gap: 0.022, make: impactWall },
} satisfies Partial<Record<SoundId, SoundDef>>;
