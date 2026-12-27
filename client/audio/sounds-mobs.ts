/** Голоса и повадки обычных мобов прохождения. */
import type { StorySound } from '../contracts';
import type { SoundDef } from './catalog';
import type { Synth, Vowel } from './synth';

type Make = SoundDef['make'];

/** Модем: две несущие скачут по частотам, поверх — шипение данных. Так разговаривают нейронки. */
export function modem(s: Synth, t: number, d: number, g: number, to?: AudioNode, mul = 1) {
  const hop = 0.038;
  for (let x = 0; x < d - 0.01; x += hop) {
    const f = s.r.pick([1080, 1180, 1650, 1850, 2100, 2400]) * mul, len = Math.min(hop + 0.004, d - x);
    s.tone({ t: t + x, type: 'square', f, d: len, amp: [[0, 0], [0.003, 1], [len - 0.004, 1], [len, 0]], g: g * 0.3, lp: 4200 * mul, to });
    s.tone({ t: t + x, f: f * 0.62, d: len, amp: [[0, 0], [0.003, 1], [len - 0.004, 1], [len, 0]], g: g * 0.4, to });
  }
  s.noise({ t, d, amp: [[0, 0], [0.01, 1], [d - 0.02, 0.8], [d, 0]], g: g * 0.35, bp: 2300 * mul, q: 1.1, trem: [53, 0.6], to });
}

/** Отрыжка: низкие связки с хрипом, гласная едет вниз, под конец пузырь. */
export function burp(s: Synth, t: number, d: number, k: number, g: number, to?: AudioNode) {
  s.voice({ t, d, a: 0.02, amp: [[0, 0], [0.03, 1], [d * 0.7, 0.85], [d, 0]], f0: [[0, 78 * k], [d * 0.25, 96 * k], [d, 52 * k]], vowels: [[0, 'e'], [d * 0.4, 'o'], [d, 'u']], rough: 2.4, breath: 0.35, shift: 0.88 * k, g, to });
  s.noise({ t, d, amp: [[0, 0], [0.03, 1], [d * 0.7, 0.7], [d, 0]], g: g * 0.35, color: 'pink', bp: [[0, 420 * k], [d, 230 * k]], q: 2, trem: [37, 0.9], to });
  s.drop(t + d * 0.85, 210 * k, g * 0.4, 0.07, 2.2, to);
}

/** Мягкий хлопок появления: облачко и листы бумаги. */
const poof = (s: Synth, t: number, g: number, k = 1) => {
  s.noise({ t, d: 0.24, a: 0.004, g, color: 'pink', bp: [[0, 380 * k], [0.05, 1300 * k], [0.24, 420 * k]], q: 0.8 });
  s.tone({ t, f: [[0, 130 * k], [0.06, 330 * k]], d: 0.1, a: 0.004, g: g * 0.9 });
};
const paper = (s: Synth, t: number, n: number, span: number, g: number) => {
  for (let i = 0; i < n; i++) { const at = t + s.r.next() * span, len = s.r.range(0.05, 0.12); s.noise({ t: at, d: len, a: len * 0.4, g: g * s.r.range(0.5, 1), bp: [[0, s.r.range(2200, 3600)], [len, s.r.range(3800, 6200)]], q: 0.9, trem: [s.r.range(45, 90), 0.7] }); }
};

const mobSpawn: Make = (s) => {
  const k = s.r.range(0.94, 1.07), kind = s.variant % 4, e = s.bus({ echo: [0.08, 0.3, 0.3] });
  poof(s, 0.02, 0.9, k);
  // стажёр рыгнул, нейронка дозвонилась, на ресепшене звякнули, пропуск приложили
  if (kind === 0) burp(s, 0.12, 0.42, k, 0.95);
  else if (kind === 1) { s.tone({ t: 0.1, f: 2100 * k, d: 0.12, a: 0.004, hold: 0.09, g: 0.22 }); modem(s, 0.23, 0.3, 0.6, e, k); }
  else if (kind === 2) for (const [t, g] of [[0.12, 1], [0.27, 0.8]] as const) { s.click(t, 3900, 0.4 * g); s.modes(t, [[2349, 0.34, 0.6], [4720, 0.2, 0.3], [6300, 0.1, 0.2]], { mul: k, g, to: e }); }
  else { s.tone({ t: 0.1, type: 'square', f: 880 * k, d: 0.09, a: 0.003, hold: 0.05, g: 0.3, lp: 3000 }); s.tone({ t: 0.22, type: 'square', f: 587 * k, d: 0.17, a: 0.003, hold: 0.1, g: 0.3, lp: 2600 }); s.tone({ t: 0.42, f: [[0, 300], [0.05, 120]], d: 0.07, g: 0.7 }); s.click(0.42, 1700, 0.8, 0.02); }
};

/** Люк «НАЙМ» открывается: лязгнул засов, внутри возятся и стучат в крышку, свет гудит всё выше. */
const mobHatch: Make = (s) => {
  const k = s.r.range(0.95, 1.06), room = s.bus({ echo: [0.11, 0.34, 0.32] });
  // засов и пар из щели
  s.click(0, 1500 * k, 1, 0.02); s.modes(0.002, [[196, 0.42, 1], [311, 0.34, 0.7], [523, 0.22, 0.45], [1240, 0.1, 0.3]], { mul: k, g: 0.95, to: room });
  s.noise({ t: 0.05, d: 0.6, a: 0.02, g: 0.4, bp: [[0, 2600], [0.6, 5200]], q: 0.7 });
  // колотят изнутри, чем дальше, тем чаще
  for (const [t, g] of [[0.24, 0.6], [0.45, 0.7], [0.63, 0.8], [0.78, 0.9], [0.9, 0.95], [1.0, 1], [1.09, 1]] as const) { s.tone({ t, f: [[0, 190 * k], [0.05, 82 * k]], d: 0.09, a: 0.001, g: g * 0.85 }); s.modes(t, [[262, 0.12, 0.6], [417, 0.09, 0.45], [930, 0.05, 0.3]], { mul: k * s.r.range(0.96, 1.05), g: g * 0.6, to: room }); }
  // лифт едет наверх
  s.tone({ t: 0.08, type: 'sawtooth', f: [[0, 74 * k], [1.1, 233 * k]], d: 1.18, a: 0.25, hold: 0.8, g: 0.34, lp: [[0, 380], [1.1, 1500]] });
  s.tone({ t: 0.08, f: [[0, 148 * k], [1.1, 466 * k]], d: 1.18, a: 0.3, hold: 0.8, g: 0.3 });
  // «дзынь»: приехали
  s.modes(1.16, [[1568, 0.3, 0.8], [3136, 0.18, 0.35]], { mul: k, g: 0.55, to: room });
};
/** Кто-то падает сверху: мультяшный свист всё ниже, под конец полы халата хлопают. */
const mobWhistle: Make = (s) => {
  const k = s.r.range(0.95, 1.06);
  s.tone({ f: [[0, 1900 * k], [0.25, 2050 * k], [1.35, 520 * k]], d: 1.4, a: 0.08, hold: 1.1, g: 0.8 });
  s.tone({ type: 'triangle', f: [[0, 3800 * k], [0.25, 4100 * k], [1.35, 1040 * k]], d: 1.4, a: 0.1, hold: 1.0, g: 0.12 });
  s.noise({ t: 0.1, d: 1.3, a: 0.7, g: 0.35, bp: [[0, 2400], [1.3, 700]], q: 1.4, trem: [19, 0.7] });
};

/** За дверью коты: скребут когтями, дверь ходит ходуном, и возмущённое «мя-а-ау» на два голоса. */
const meow: Make = (s) => {
  for (let t = 0; t < 1; t += 0.13) { s.noise({ t, d: 0.08, a: 0.01, g: 0.5, bp: [[0, 1800], [0.08, 4200]], q: 1.6, trem: [70, 0.6] }); s.tone({ t: t + 0.02, f: [[0, 170], [0.04, 90]], d: 0.06, a: 0.001, g: 0.55 }); }
  for (const [t, k, g] of [[0.1, 1, 1], [0.5, 1.22, 0.7]] as const) s.voice({ t, d: 0.62, a: 0.05, amp: [[0, 0], [0.08, 1], [0.42, 0.8], [0.62, 0]], f0: [[0, 430 * k], [0.16, 690 * k], [0.62, 360 * k]], vowels: [[0, 'i'], [0.16, 'a'], [0.42, 'o'], [0.62, 'u']], rough: 0.5, breath: 0.15, shift: 1.55, g });
};

const mobHit: Make = (s) => {
  const k = s.r.range(0.88, 1.14);
  // тычок в пиджак: глухой шлепок и хруст бейджика
  s.tone({ f: [[0, 340 * k], [0.03, 135 * k], [0.07, 95]], d: 0.085, a: 0.001, g: 1 });
  s.noise({ d: 0.045, a: 0.0006, g: 0.75, color: 'pink', bp: 1250 * k, q: 0.8 });
  s.click(0.004, 2700 * k, 0.95, 0.014);
  s.modes(0.003, [[1420, 0.045, 0.55], [2350, 0.03, 0.4]], { mul: k });
};

const mobCrit: Make = (s) => {
  const k = s.r.range(0.97, 1.04), b = s.bus({ drive: 2 });
  // в самую самооценку: «тынн!», писк резиновой игрушки и касса
  s.noise({ d: 0.03, a: 0.0004, g: 1, bp: 3100 * k, q: 0.7, to: b });
  s.tone({ f: [[0, 520 * k], [0.035, 190]], d: 0.08, g: 1, to: b });
  s.modes(0, [[1568, 0.34, 0.7], [2352, 0.26, 0.5], [3951, 0.16, 0.35], [5588, 0.09, 0.2]], { mul: k });
  s.tone({ t: 0.05, type: 'sawtooth', f: [[0, 900 * k], [0.04, 1700 * k], [0.13, 820 * k]], d: 0.14, a: 0.01, hold: 0.05, g: 0.42, bp: 1900, q: 1.7 });
  s.click(0.13, 3500, 0.35, 0.01); s.modes(0.14, [[2093, 0.24, 0.32], [4186, 0.16, 0.2]], { mul: k });
};

const shieldHit: Make = (s) => {
  const k = s.r.range(0.92, 1.09), b = s.bus({ drive: 1.6 });
  // пуля о папку-регистратор в рост человека: «тонк» и отказ
  s.click(0, 2200 * k, 0.9, 0.012, b);
  s.tone({ f: [[0, 300 * k], [0.04, 170 * k]], d: 0.09, g: 0.8, to: b });
  s.modes(0, [[412, 0.13, 0.7], [688, 0.12, 0.55], [1147, 0.1, 0.45], [1730, 0.07, 0.3], [2911, 0.05, 0.2]], { mul: k, to: b });
  const f = 2300 * k; s.tone({ t: 0.012, f: [[0, f], [0.18, f * s.r.pick([0.5, 1.5])]], d: 0.17, a: 0.004, g: 0.16, vib: [41, 60] });
};

const shieldBreak: Make = (s) => {
  const k = s.r.range(0.94, 1.06), b = s.bus({ drive: 3 });
  // треск, лопнувший пластик, веер бумаг и сдувшаяся уверенность
  s.noise({ d: 0.08, a: 0.0004, g: 1.2, hp: 700, lp: 10000, to: b });
  s.tone({ f: [[0, 260], [0.08, 62]], d: 0.26, g: 1.2, to: b });
  for (let i = 0; i < 9; i++) { const t = s.r.range(0, 0.13); s.click(t, s.r.range(1500, 6000), s.r.range(0.4, 1), 0.02, b); s.modes(t, [[s.r.range(600, 1500), 0.08, 0.5], [s.r.range(1900, 3400), 0.05, 0.3]], { g: 0.6 }); }
  for (let i = 0; i < 14; i++) s.modes(0.06 + s.r.next() ** 1.4 * 0.6, [[s.r.range(1900, 5400) * k, 0.12, 1], [s.r.range(4000, 7600), 0.05, 0.4]], { g: s.r.range(0.06, 0.18) });
  s.tone({ t: 0.05, type: 'sawtooth', f: [[0, 1250 * k], [0.5, 90]], d: 0.62, a: 0.01, g: 0.32, lp: [[0, 5200], [0.6, 400]], q: 4, trem: [27, 0.5] });
  paper(s, 0.18, 11, 0.75, 0.32);
};

const mobDie: Make = (s) => {
  const k = s.r.range(0.93, 1.08), kind = s.variant % 5;
  const thud = (t: number, g = 1) => { s.tone({ t, f: [[0, 150 * k], [0.05, 56]], d: 0.15, g: 1.1 * g }); s.noise({ t, d: 0.08, g: 0.6 * g, color: 'pink', lp: 1200 }); };
  if (kind === 0) {
    // «у-у-у-волен» и шарик, который отпустили
    s.voice({ d: 0.42, a: 0.02, f0: [[0, 300 * k], [0.08, 390 * k], [0.42, 130 * k]], vowels: [[0, 'u'], [0.14, 'o'], [0.42, 'e']], vib: [8, 80], rough: 0.4, g: 0.85 });
    s.tone({ t: 0.3, type: 'sawtooth', f: [[0, 620 * k], [0.12, 980 * k], [0.24, 560 * k], [0.4, 760 * k], [0.55, 210]], d: 0.56, amp: [[0, 0], [0.03, 0.6], [0.45, 0.45], [0.56, 0]], g: 0.6, bp: 1250, q: 1.3, trem: [36, 0.9] });
    thud(0.88, 0.8);
  } else if (kind === 1) {
    // модем бросил трубку: данные, обрыв, короткие гудки
    modem(s, 0, 0.34, 0.8, undefined, k);
    s.tone({ t: 0.33, type: 'square', f: [[0, 1650 * k], [0.32, 70]], d: 0.36, a: 0.004, g: 0.4, lp: 3000 });
    thud(0.6); for (const t of [0.78, 0.98, 1.18]) s.tone({ t, f: 425, d: 0.12, a: 0.004, hold: 0.09, g: 0.2 });
  } else if (kind === 2) {
    // последнее слово стажёра
    thud(0.02); burp(s, 0.14, 0.6, 0.92 * k, 1); poof(s, 0.74, 0.5, k);
  } else if (kind === 3) {
    // «ой всё»: взвизг, плюх, разлетелись отчёты
    s.voice({ d: 0.13, f0: [[0, 420 * k], [0.05, 560 * k], [0.13, 480 * k]], vowels: [[0, 'o'], [0.1, 'i']], shift: 1.2, g: 0.8 });
    s.voice({ t: 0.17, d: 0.34, f0: [[0, 430 * k], [0.34, 190 * k]], vowels: [[0, 'y'], [0.1, 'o'], [0.34, 'o']], shift: 1.2, breath: 0.3, vib: [9, 60], g: 0.8 });
    thud(0.52); paper(s, 0.5, 10, 0.5, 0.4);
  } else {
    // выключился: реле, вой кулера вниз, каска покатилась
    s.click(0, 2600, 0.9, 0.012); s.tone({ t: 0.02, type: 'sawtooth', f: [[0, 520 * k], [0.55, 48]], d: 0.6, a: 0.01, g: 0.5, lp: [[0, 3800], [0.55, 260]], q: 5 });
    s.voice({ t: 0.05, d: 0.45, f0: [[0, 200 * k], [0.45, 70]], vowels: [[0, 'a'], [0.45, 'u']], src: 'square', shift: 0.9, g: 0.45 });
    thud(0.56); for (let i = 0, t = 0.66; i < 6; i++) { s.modes(t, [[1750 * k, 0.05, 0.22], [2830 * k, 0.04, 0.16]], { g: 1 - i * 0.14 }); t += 0.15 - i * 0.02; }
  }
};

const bugBite: Make = (s) => {
  const k = s.r.range(0.88, 1.16), kind = s.variant % 3;
  // писк-стрекот, затем «кусь» — двойной хруст
  const len = kind === 1 ? 0.18 : 0.12, chirps = kind === 2 ? 3 : 1;
  for (let i = 0; i < chirps; i++) s.tone({ t: i * 0.05, type: 'sawtooth', f: [[0, 2350 * k], [len / chirps * 0.5, 3500 * k], [len / chirps, 2700 * k]], d: len / chirps, a: 0.006, hold: 0.02, g: 0.36, bp: 3300 * k, q: 2.2, trem: [68, 0.95] });
  s.noise({ d: len, a: 0.01, g: 0.22, bp: 5600, q: 4, trem: [68, 1] });
  for (const [t, g] of [[len - 0.01, 0.8], [len + 0.045, 1]] as const) {
    s.click(t, 1700 * k, g, 0.02); s.click(t + 0.004, 4300 * k, g * 0.8, 0.01);
    s.tone({ t, f: [[0, 420 * k], [0.03, 160]], d: 0.05, g: 0.7 * g });
    for (let j = 0; j < 4; j++) s.click(t + s.r.range(0.005, 0.035), s.r.range(1800, 5200), 0.4 * g, 0.007);
  }
};

const virusHop: Make = (s) => {
  const k = s.r.range(0.86, 1.18);
  // желейный «боинь»
  s.noise({ d: 0.05, a: 0.003, g: 0.5, color: 'pink', bp: [[0, 340 * k], [0.05, 1050 * k]], q: 2.4 });
  s.tone({ f: [[0, 150 * k], [0.05, 390 * k], [0.12, 270 * k], [0.24, 480 * k]], d: 0.26, a: 0.004, g: 0.8, vib: [21, 210] });
  s.tone({ t: 0.01, type: 'triangle', f: [[0, 460 * k], [0.18, 1250 * k]], d: 0.2, a: 0.008, g: 0.2, vib: [21, 160] });
  s.drop(0.015, 330 * k, 0.4, 0.06, 2.3);
};

const virusSplit: Make = (s) => {
  const k = s.r.range(0.92, 1.1);
  // липучка рвётся, «чпок-чпок», два тоненьких «и!»
  for (let i = 0; i < 16; i++) s.click(i * 0.011 + s.r.range(0, 0.004), s.r.range(1500, 4200) * (1 + i * 0.03), 0.35 + i * 0.03, 0.009);
  s.noise({ d: 0.19, amp: [[0, 0.2], [0.17, 1], [0.19, 0]], g: 0.5, color: 'pink', bp: [[0, 700], [0.18, 2600]], q: 1.6, trem: [70, 0.8] });
  for (const [t, m] of [[0.19, 1], [0.27, 1.26]] as const) {
    s.tone({ t, f: [[0, 260 * k * m], [0.045, 1050 * k * m]], d: 0.06, a: 0.002, g: 1 }); s.click(t, 2100, 0.7, 0.012);
    s.voice({ t: t + 0.05, d: 0.15, f0: [[0, 620 * k * m], [0.05, 900 * k * m], [0.15, 760 * k * m]], vowels: [[0, 'u'], [0.05, 'i']], shift: 1.75, breath: 0.1, g: 0.55 });
    s.noise({ t, d: 0.08, a: 0.003, g: 0.6, color: 'pink', bp: [[0, 500], [0.08, 1300]], q: 2.6 });
  }
};

const botShot: Make = (s) => {
  const k = s.r.range(0.95, 1.07), b = s.bus({ drive: 2.2 });
  // «пиу» с акцентом модема: нейронка подтверждает каждый выстрел
  s.tone({ type: 'square', f: [[0, 2300 * k], [0.045, 780 * k], [0.12, 190]], d: 0.14, a: 0.001, g: 0.6, lp: [[0, 7000], [0.12, 1500]], to: b });
  s.tone({ f: [[0, 360], [0.04, 110]], d: 0.09, g: 0.9, to: b });
  s.noise({ d: 0.04, a: 0.0005, g: 0.6, hp: 1500, lp: 8000, to: b });
  modem(s, 0.07, 0.115, 0.34, undefined, k * 1.1);
};

const turretShot: Make = (s) => {
  const k = s.r.range(0.94, 1.06), b = s.bus({ drive: 4 });
  // турникет: «пи», сухой разряд, контактор
  s.tone({ type: 'square', f: 1950 * k, d: 0.035, a: 0.001, hold: 0.025, g: 0.28, lp: 5000 });
  const t = 0.034;
  s.noise({ t, d: 0.07, a: 0.0004, g: 1.2, bp: [[0, 7200], [0.07, 1500]], q: 0.7, to: b });
  s.tone({ t, type: 'sawtooth', f: [[0, 3200 * k], [0.03, 420 * k], [0.14, 100]], d: 0.17, g: 0.9, to: b, fm: { ratio: 1.73, index: [[0, 2.4], [0.12, 0.3]] } });
  s.tone({ t, f: [[0, 210], [0.05, 78], [0.24, 45]], d: 0.27, g: 1.1, to: b });
  s.tone({ t: t + 0.02, type: 'sawtooth', f: 100, d: 0.3, a: 0.005, g: 0.35, lp: 2600, trem: [50, 0.9] });
  for (let i = 0; i < 6; i++) s.click(t + s.r.range(0.03, 0.26), s.r.range(3200, 8000), s.r.range(0.25, 0.6), 0.007);
  s.click(0.33, 1500, 0.4, 0.016); s.modes(0.33, [[640, 0.05, 0.3]]);
};

const trollShot: Make = (s) => {
  const k = s.r.range(0.96, 1.05), b = s.bus({ drive: 4.6 }), hall = s.bus({ lp: 2600, echo: [0.17, 0.42, 0.6] });
  // судейский молоток вместо затвора: «тук», и приговор
  for (const [t, g] of [[0, 0.8]] as const) { s.click(t, 1300, g, 0.012); s.modes(t, [[430, 0.09, 0.8], [905, 0.06, 0.5], [1460, 0.04, 0.3]], { g, mul: k }); }
  const t = 0.075;
  s.noise({ t, d: 0.06, a: 0.0003, g: 1.4, lp: 12000, to: b });
  s.noise({ t, d: 0.4, a: 0.001, g: 0.9, color: 'pink', lp: [[0, 7000], [0.09, 1900], [0.4, 260]], to: b });
  s.tone({ t, f: [[0, 260 * k], [0.05, 82], [0.4, 34]], d: 0.48, g: 1.3, to: b });
  s.tone({ t, type: 'sawtooth', f: [[0, 4200 * k], [0.05, 500]], d: 0.07, g: 0.7, to: b });
  s.noise({ t: t + 0.02, d: 0.35, a: 0.01, g: 0.55, color: 'pink', bp: [[0, 1700], [0.35, 420]], q: 0.8, to: hall });
  s.tone({ t: t + 0.02, f: [[0, 3100 * k], [0.45, 1300 * k]], d: 0.5, a: 0.02, g: 0.12, vib: [33, 30], to: hall });
};

const spam: Make = (s) => {
  const k = s.r.range(0.97, 1.05), e = s.bus({ echo: [0.05, 0.3, 0.25] });
  // окна вылезают одно за другим, каждое со своим «динь»; последнее — ошибка
  const n = 6; let t = 0;
  for (let i = 0; i < n; i++) {
    const f = s.r.pick([659, 784, 880, 1047, 1175, 1319]) * k;
    s.tone({ t, f, d: 0.16, a: 0.002, g: 0.5, fm: { ratio: 2, index: [[0, 1.6], [0.08, 0.1]] }, to: e });
    s.tone({ t, f: [[0, 260 + i * 60], [0.03, 760 + i * 90]], d: 0.04, a: 0.002, g: 0.5 }); s.click(t, 3000 + i * 300, 0.35, 0.008);
    t += 0.085 - i * 0.008;
  }
  for (const f of [311, 330, 415]) s.tone({ t: t + 0.02, type: 'square', f: f * k, d: 0.34, a: 0.003, hold: 0.16, g: 0.26, lp: 2300 });
  s.tone({ t: t + 0.02, f: [[0, 190], [0.06, 82]], d: 0.13, g: 0.9 });
};

const yell: Make = (s) => {
  const k = s.r.range(0.92, 1.1), kind = s.variant % 3;
  // начальник орёт в мегафон: слов нет, претензия есть
  const horn = s.bus({ hp: 430, bp: 1500, q: 0.45, drive: 5, g: 0.8, echo: [0.13, 0.25, 0.25] });
  const speeches: readonly (readonly (readonly [Vowel, number, number])[])[] = [
    [['a', 0.13, 300], ['e', 0.1, 340], ['a', 0.3, 400], ['o', 0.13, 330], ['a', 0.34, 440]],
    [['o', 0.1, 320], ['o', 0.1, 330], ['u', 0.12, 350], ['a', 0.5, 450]],
    [['e', 0.1, 310], ['a', 0.1, 380], ['e', 0.1, 330], ['a', 0.1, 400], ['e', 0.1, 350], ['a', 0.36, 460]],
  ];
  s.tone({ f: 2900 * k, d: 0.09, a: 0.03, g: 0.1 }); s.click(0, 1600, 0.4, 0.015, horn);
  let t = 0.07;
  for (const [v, len, f] of speeches[kind]) {
    s.voice({ t, d: len, a: 0.012, hold: len * 0.6, f0: [[0, f * 0.8 * k], [len * 0.3, f * 1.1 * k], [len, f * 0.86 * k]], vowels: [[0, 'y'], [0.03, v], [len, v]], rough: 1.5, breath: 0.25, shift: 0.94, g: 0.9, to: horn });
    s.click(t, s.r.range(900, 2600), 0.45, 0.014, horn); t += len + 0.022;
  }
  // мегафон фонит от возмущения
  s.tone({ t: t - 0.04, f: [[0, 1900 * k], [0.12, 3050 * k], [0.36, 3150 * k]], d: 0.38, amp: [[0, 0], [0.14, 0.3], [0.28, 0.24], [0.38, 0]], vib: [9, 20] });
};

const charge: Make = (s) => {
  const k = s.r.range(0.93, 1.07), hall = s.bus({ echo: [0.09, 0.25, 0.25] });
  // деревянное «и-го-го», копыта из фанеры, скрип колёс
  s.voice({ d: 0.72, amp: [[0, 0], [0.05, 1], [0.5, 0.8], [0.72, 0]], g: 0.85, f0: [[0, 520 * k], [0.1, 980 * k], [0.4, 760 * k], [0.72, 340 * k]], vowels: [[0, 'i'], [0.3, 'e'], [0.72, 'o']], vib: [13, 420], rough: 0.8, breath: 0.35, shift: 0.92, to: hall });
  s.noise({ t: 0.7, d: 0.26, a: 0.02, g: 0.5, color: 'pink', bp: 620, q: 1.4, trem: [29, 0.95] });
  let t = 0.34;
  for (let i = 0; i < 12; i++) {
    const g = 0.22 + i * 0.025, hoof = [1, 1.12, 0.9, 1.04][i % 4] * k;
    s.modes(t, [[290, 0.07, 1], [610, 0.05, 0.6], [1180, 0.03, 0.35]], { mul: hoof, g }); s.click(t, 1500 * hoof, 0.5 * g, 0.012); s.tone({ t, f: [[0, 120], [0.03, 62]], d: 0.07, g: 0.8 * g });
    t += (i % 4 === 3 ? 0.13 : 0.062) * (1 - i * 0.022);
  }
  for (const [x, f] of [[0.3, 720], [0.78, 860]] as const) s.tone({ t: x, type: 'sawtooth', f: [[0, f * k], [0.12, f * 1.35 * k], [0.24, f * 0.9 * k]], d: 0.26, amp: [[0, 0], [0.05, 0.22], [0.2, 0.16], [0.26, 0]], bp: 1500, q: 3, trem: [47, 0.9] });
};

const bomb: Make = (s) => {
  const k = s.r.range(0.94, 1.07), b = s.bus({ drive: 4.4 });
  // посылка с сюрпризом: картонный «бум», наполнитель, гудок уезжающего курьера
  s.noise({ d: 0.05, a: 0.0004, g: 1.2, lp: 9000, to: b });
  s.tone({ f: [[0, 250 * k], [0.06, 88], [0.55, 36]], d: 0.62, a: 0.001, g: 0.95, to: b });
  s.noise({ d: 0.6, g: 1.2, color: 'pink', hp: 60, lp: [[0, 8000], [0.12, 2300], [0.6, 260]], to: b });
  s.modes(0.004, [[190, 0.16, 0.8], [340, 0.12, 0.5], [570, 0.08, 0.3]], { mul: k, to: b });
  for (let i = 0; i < 12; i++) { const t = 0.12 + s.r.next() ** 1.3 * 0.55; s.noise({ t, d: 0.05, a: 0.012, g: 0.3 * (1 - t), bp: s.r.range(1200, 4800), q: 1.2 }); }
  paper(s, 0.2, 7, 0.6, 0.3);
  for (const t of [0.5, 0.64]) for (const f of [415, 523]) s.tone({ t, type: 'sawtooth', f: f * k, d: 0.1, a: 0.006, hold: 0.06, g: 0.11, lp: 2200 });
};

const stamp: Make = (s) => {
  const k = s.r.range(0.94, 1.06), b = s.bus({ drive: 3 });
  // печать «ОТКАЗ»: рычаг, удар по столу, липкая краска, подпрыгнули скрепки
  s.noise({ d: 0.07, amp: [[0, 0], [0.06, 0.6], [0.07, 0]], g: 0.6, color: 'pink', bp: [[0, 500], [0.07, 1600]], q: 1.4 });
  s.click(0.03, 2500 * k, 0.4, 0.01);
  const t = 0.07;
  s.tone({ t, f: [[0, 230 * k], [0.05, 74], [0.3, 46]], d: 0.34, a: 0.001, g: 1.3, to: b });
  s.noise({ t, d: 0.09, a: 0.0005, g: 1, color: 'pink', lp: 2600, to: b });
  s.modes(t, [[168, 0.2, 0.9], [297, 0.15, 0.6], [505, 0.1, 0.45], [860, 0.06, 0.3]], { mul: k, to: b });
  s.noise({ t: t + 0.13, d: 0.09, a: 0.02, g: 0.5, color: 'pink', bp: [[0, 520], [0.09, 1700]], q: 3 }); s.drop(t + 0.18, 380 * k, 0.35, 0.05, 2.2);
  for (let i = 0; i < 6; i++) s.modes(t + 0.1 + s.r.next() * 0.2, [[s.r.range(3200, 6200), 0.05, 0.16]]);
};

const coin: Make = (s) => {
  const k = s.r.range(0.97, 1.04);
  // монетка со стола топ-менеджера: щелчок ногтем и звон
  s.click(0, 4600, 0.5, 0.006);
  s.tone({ type: 'square', f: 988 * k, d: 0.07, a: 0.002, hold: 0.045, g: 0.2, lp: 5200 }); s.tone({ t: 0.065, type: 'square', f: 1319 * k, d: 0.26, a: 0.002, hold: 0.03, g: 0.2, lp: 5200 });
  s.modes(0.004, [[3120, 0.24, 0.6], [5010, 0.18, 0.5], [7430, 0.1, 0.35]], { mul: k, g: 0.7 });
  for (const [t, g] of [[0.17, 0.3], [0.24, 0.2], [0.285, 0.13]] as const) s.modes(t, [[3260, 0.07, 1], [5230, 0.05, 0.7]], { mul: k, g });
};

export const MOB_SOUNDS = {
  mobSpawn: { dur: 0.95, db: -17, ref: 4, make: mobSpawn },
  mobHatch: { dur: 1.5, db: -11.5, ref: 7, vars: 3, gap: 0.05, make: mobHatch },
  mobWhistle: { dur: 1.45, db: -14, ref: 7, vars: 3, gap: 0.05, make: mobWhistle },
  meow: { dur: 1.2, db: -12, ref: 6, vars: 2, make: meow },
  mobHit: { dur: 0.16, db: -17.5, ref: 4, gap: 0.03, make: mobHit },
  mobCrit: { dur: 0.55, db: -14.5, ref: 5, gap: 0.04, make: mobCrit },
  shieldHit: { dur: 0.32, db: -16.5, ref: 4, gap: 0.03, make: shieldHit },
  shieldBreak: { dur: 1.2, db: -11, ref: 7, vars: 2, make: shieldBreak },
  mobDie: { dur: 1.45, db: -14, ref: 4.5, vars: 5, gap: 0.03, make: mobDie },
  bugBite: { dur: 0.34, db: -15.5, ref: 3, vars: 6, gap: 0.03, make: bugBite },
  virusHop: { dur: 0.32, db: -19, ref: 2.6, gap: 0.03, make: virusHop },
  virusSplit: { dur: 0.55, db: -14.5, ref: 4, vars: 3, make: virusSplit },
  botShot: { dur: 0.3, db: -14, ref: 5, gap: 0.02, make: botShot },
  turretShot: { dur: 0.5, db: -11.5, ref: 7, make: turretShot },
  trollShot: { dur: 1.4, db: -9, ref: 9, vars: 3, make: trollShot },
  spam: { dur: 0.95, db: -13.5, ref: 5, vars: 3, make: spam },
  yell: { dur: 1.7, db: -12, ref: 7, vars: 3, make: yell },
  charge: { dur: 1.5, db: -12, ref: 7, vars: 3, make: charge },
  bomb: { dur: 1.1, db: -9, ref: 8, vars: 3, gap: 0.03, make: bomb },
  stamp: { dur: 0.6, db: -11.5, ref: 6, vars: 3, gap: 0.03, make: stamp },
  coin: { dur: 0.6, db: -18, ref: 3, vars: 3, gap: 0.025, make: coin },
} satisfies Partial<Record<StorySound, SoundDef>>;
