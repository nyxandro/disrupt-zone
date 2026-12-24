/** Фоны уровней прохождения. Мелодичное в них держится тональности темы уровня (tunes-story*.ts), чтобы не спорить с музыкой. */
import { FULL, ringing, side, swell } from './places';
import { breathe, TAIL, type LoopDef } from './render';
import type { Synth, Vowel } from './synth';
import { modem } from './sounds-mobs';
import { hz } from './instruments';

const panned = (s: Synth, to: AudioNode, pan: number): AudioNode => { const p = s.ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); return p; };
/** Неразборчивый говор от t до end: одна пара связок на всю речь — отдельный голос на каждый слог готовился бы секундами. */
function mumble(s: Synth, t: number, end: number, f: number, g: number, to: AudioNode, phrase: readonly [number, number] = [5, 11], shift = 1) {
  const V: readonly Vowel[] = ['a', 'o', 'e', 'i', 'u'], f0: [number, number][] = [], amp: [number, number][] = [[0, 0]], vowels: [number, Vowel][] = [];
  let x = 0.02;
  while (x < end - t - 0.3) {
    for (let i = 0, n = s.r.int(phrase[0], phrase[1]); i < n && x < end - t - 0.3; i++) {
      const len = s.r.range(0.09, 0.2), top = f * s.r.range(0.95, 1.18);
      f0.push([x, top], [x + len, top * 0.93]); vowels.push([x, s.r.pick(V)], [x + len * 0.8, 'y']); amp.push([x, 0.05], [x + 0.025, 1], [x + len * 0.6, 0.7], [x + len, 0.05]); x += len * 1.08;
    }
    amp.push([x + 0.03, 0]); x += s.r.range(0.7, 2.2); amp.push([x - 0.02, 0]);
  }
  s.voice({ t, d: end - t, amp, f0, vowels, shift, g, to });
}

/** Приёмная: музыка для лифта за стеной, кондиционер, телефоны, на которые не отвечают. */
export const hr: LoopDef = {
  dur: 19.2, db: -25, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.75), R = side(s, 0.75), l = side(s, -0.35), r = side(s, 0.4);
    s.noise({ d, amp: FULL(d), g: 0.13, color: 'brown', lp: 480, to: L }); s.noise({ d, amp: FULL(d), g: 0.13, color: 'brown', lp: 430, to: R });
    s.noise({ d, amp: swell(D, 0.8, [[3, 0.15, 0]]), g: 0.016, bp: 2900, q: 0.6 });
    s.tone({ f: ringing(100, D), d, amp: FULL(d), g: 0.014 }); s.tone({ f: ringing(118, D), d, amp: FULL(d), g: 0.012, to: r });
    await breathe();
    // босса-нова за гипсокартоном: восемь тактов по 2.4 с
    const wall = s.bus({ lp: 640, g: 0.5, to: l }), bar = 2.4, q = bar / 8;
    const chords = [[48, 64, 67, 71], [45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 65, 69], [52, 62, 67, 71], [45, 61, 64, 67], [50, 60, 65, 69], [43, 59, 65, 71]] as const;
    chords.forEach(([root, ...up], i) => {
      const t = i * bar;
      for (const [x, n] of [[0, root - 12], [3, root - 5], [4, root - 12], [7, root - 5]] as const) s.tone({ t: t + x * q, type: 'triangle', f: hz(n + 12), d: 0.5, a: 0.008, g: 0.3, to: wall });
      for (const x of [0, 3, 5]) for (const n of up) s.tone({ t: t + x * q, f: hz(n), d: 0.42, a: 0.006, g: 0.1, to: wall });
    });
    for (const [x, n, len] of [[0, 76, 2], [2, 79, 1], [3, 83, 4], [8, 81, 2], [10, 79, 1], [11, 76, 4], [16, 77, 2], [18, 81, 1], [19, 84, 4], [24, 83, 6], [32, 79, 2], [34, 83, 1], [35, 86, 4], [40, 85, 2], [42, 81, 5], [48, 77, 2], [50, 76, 1], [51, 74, 4], [56, 71, 5]] as const)
      s.tone({ t: x * q, f: hz(n), d: len * q * 0.95, a: 0.02, hold: len * q * 0.4, g: 0.15, vib: [5.2, 18], to: wall });
    await breathe();
    // очередь: «динь-дон», телефоны, степлер, неразборчивый отказ
    const far = s.bus({ lp: 1900, echo: [0.17, 0.35, 0.45], to: r });
    for (const [t, n] of [[3.4, 79], [3.85, 76]] as const) s.tone({ t, f: hz(n), d: 1, a: 0.004, g: 0.09, fm: { ratio: 3, index: [[0, 0.8], [0.2, 0.05]] }, to: far });
    mumble(s, 4.9, 6.9, 230, 0.13, far, [9, 9], 1.15);
    for (const [t0, pan] of [[8.2, -0.5], [10.4, -0.5], [14.6, 0.7]] as const) { const to = panned(s, far, pan); for (let i = 0; i < 10; i++) s.tone({ t: t0 + i * 0.07, f: i % 2 ? 1047 : 1319, d: 0.075, a: 0.005, g: 0.05, to }); }
    for (const t of [6.9, 7.35, 12.7]) { s.click(t, 1900, 0.13, 0.014, L); s.modes(t + 0.05, [[1250, 0.03, 0.12]], { to: L }); }
    for (let t = 15.6; t < 18.4; t += s.r.range(0.08, 0.19)) s.click(t, s.r.range(2100, 3500), 0.1, 0.01, R);
  },
};

/** Шахта: бездна дышит, гудят шины, капает конденсат, щёлкают реле. */
export const cables: LoopDef = {
  dur: 18, db: -23.5, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.8), R = side(s, 0.8);
    s.noise({ d, amp: swell(D, 0.7, [[1, 0.22, 0], [3, 0.1, 1]]), g: 0.16, color: 'brown', lp: 260, to: L }); s.noise({ d, amp: swell(D, 0.7, [[1, 0.22, 2.4], [2, 0.1, 0]]), g: 0.16, color: 'brown', lp: 230, to: R });
    s.noise({ d, amp: swell(D, 0.5, [[2, 0.3, 0.6]]), g: 0.11, color: 'pink', bp: 520, q: 2.4 });
    await breathe();
    // шины питания: чуть расстроенные пары медленно бьются
    for (const [f, g, to, n] of [[55, 0.045, L, 2], [55.17, 0.045, R, 2], [110, 0.04, R, 3], [110.3, 0.04, L, 3], [164.8, 0.022, L, 4], [329.6, 0.012, R, 5]] as const) s.tone({ type: 'triangle', f: ringing(f, D), d, amp: swell(D, 0.75, [[n, 0.2, f]]), g, to });
    const deep = s.bus({ lp: 3400, echo: [0.41, 0.55, 0.6] });
    await breathe();
    // капли летят долго
    for (const [t, pan, f] of [[0.8, -0.5, 1150], [3.9, 0.6, 870], [4.35, 0.55, 1010], [8.4, -0.7, 1320], [11.7, 0.2, 940], [15.1, -0.3, 1200]] as const) { const to = panned(s, deep, pan); s.drop(t, f, 0.24, 0.045, 1.8, to); s.drop(t + 0.06, f * 1.4, 0.09, 0.03, 1.6, to); }
    await breathe();
    // реле считают пакеты
    for (const [t0, pan, n, f] of [[1.9, 0.7, 7, 2700], [5.6, -0.8, 4, 2200], [7.1, 0.4, 11, 3100], [10.2, -0.5, 6, 2500], [13.3, 0.8, 9, 2900], [16.2, -0.2, 5, 2300]] as const) { const to = panned(s, deep, pan); for (let i = 0, t: number = t0; i < n; i++) { s.click(t, f * s.r.range(0.95, 1.05), 0.17, 0.01, to); s.modes(t, [[f * 0.42, 0.03, 0.08]], { to }); t += s.r.pick([0.055, 0.055, 0.11, 0.165]); } }
    await breathe();
    // где-то внизу стонет натянутый кабель
    for (const [t, f, len] of [[6.2, 138, 2.6], [13.9, 104, 2.9]] as const) s.tone({ t, type: 'sawtooth', f: [[0, f], [len * 0.4, f * 1.22], [len, f * 0.86]], d: len, amp: [[0, 0], [len * 0.4, 1], [len, 0]], g: 0.07, bp: 420, q: 4, vib: [3.1, 60], to: deep });
    s.noise({ t: 9.4, d: 0.35, amp: [[0, 0], [0.01, 1], [0.1, 0.2], [0.16, 0.8], [0.35, 0]], g: 0.06, hp: 2800, trem: [100, 0.9], to: R });
  },
};

/** Лес дышит. Птицы поют задом наперёд: нарастают и обрываются. */
export const slop: LoopDef = {
  dur: 20, db: -23.5, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.7), R = side(s, 0.7);
    await breathe();
    // четыре вдоха и выдоха за круг: на вдохе тон поднимается, на выдохе раскрывается «а»
    const breath = (ph: number) => swell(D, 0.42, [[4, 0.38, ph], [8, 0.08, ph]]);
    for (const [to, ph] of [[L, 0], [R, 0.5]] as const) {
      const a = breath(ph);
      s.noise({ d, amp: a, g: 0.3, color: 'pink', bp: a.map(([t, v]) => [t, 330 + v * 620] as const), q: 1.1, to });
      s.noise({ d, amp: a.map(([t, v]) => [t, v * v] as const), g: 0.09, bp: a.map(([t, v]) => [t, 1300 + v * 1500] as const), q: 2.5, to });
      s.noise({ d, amp: FULL(d), g: 0.1, color: 'brown', lp: 170, to });
    }
    for (const [f, n] of [[65.4, 2], [98.4, 3], [185, 4]] as const) s.tone({ f: ringing(f, D), d, amp: swell(D, 0.6, [[n, 0.35, f]]), g: 0.045, vib: [0.35, 30] });
    const wood = s.bus({ lp: 7000, echo: [0.21, 0.42, 0.45] });
    const bird = (t: number, f: number, n: number, pan: number, g: number) => { const to = panned(s, wood, pan); for (let i = 0; i < n; i++) { const len = s.r.range(0.11, 0.24), k = s.r.range(0.85, 1.2); s.tone({ t, f: [[0, f * k * 0.7], [len * 0.7, f * k * 1.25], [len, f * k * 1.1]], d: len + 0.006, amp: [[0, 0], [len * 0.6, 0.3], [len, 1], [len + 0.006, 0]], g, vib: [27, 90], to }); t += len + s.r.range(0.03, 0.12); } };
    for (const [t, f, n, pan, g] of [[1.1, 2300, 5, -0.6, 0.09], [4.7, 3200, 3, 0.7, 0.07], [7.9, 1750, 6, 0.2, 0.08], [12.2, 2700, 4, -0.8, 0.09], [16.6, 2050, 5, 0.5, 0.08]] as const) bird(t, f, n, pan, g);
    await breathe();
    // растаявший кот, хихиканье гриба, сверчок на шесть восьмых
    for (const [t, f, pan] of [[6.1, 250, 0.6], [14.6, 190, -0.5]] as const) s.voice({ t, d: 1.35, a: 0.2, amp: [[0, 0], [0.3, 1], [0.9, 0.7], [1.35, 0]], f0: [[0, f], [0.35, f * 1.7], [1.35, f * 0.62]], vowels: [[0, 'i'], [0.35, 'a'], [1.35, 'u']], shift: 1.2, vib: [4, 130], g: 0.34, to: panned(s, wood, pan) });
    for (let i = 0; i < 6; i++) s.voice({ t: 10.4 + i * 0.13, d: 0.09, f0: 520 - i * 22, vowels: [[0, 'i'], [0.09, 'e']], shift: 1.6, g: 0.17, to: panned(s, wood, -0.4) });
    for (const t0 of [2.9, 9.2, 18]) for (let i = 0; i < 6; i++) s.noise({ t: t0 + i * 0.13, d: 0.09, amp: [[0, 0], [0.05, 1], [0.09, 0]], g: i % 3 ? 0.09 : 0.15, bp: 5200, q: 16, trem: [57, 0.9], to: R });
    for (let t = 0.4; t < D - 0.5; t += s.r.range(0.7, 2)) s.drop(t, s.r.range(260, 700), 0.07, 0.09, 2.6, panned(s, wood, s.r.range(-0.8, 0.8)));
  },
};

/** Крыша поезда: стыки, ветер в лицо, далёкий гудок. Стук кратен кругу, поэтому не сбивается на шве. */
export const train: LoopDef = {
  dur: 16, db: -22, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.75), R = side(s, 0.75), r = side(s, 0.35);
    for (const [to, ph] of [[L, 0], [R, 1.9]] as const) {
      const a = swell(D, 0.7, [[3, 0.14, ph], [5, 0.1, ph * 2], [11, 0.05, 0]]);
      s.noise({ d, amp: a, g: 0.2, color: 'pink', bp: a.map(([t, v]) => [t, 380 + v * 420] as const), q: 0.6, to });
      s.noise({ d, amp: a.map(([t, v]) => [t, v ** 3] as const), g: 0.09, bp: a.map(([t, v]) => [t, 1100 + v * 900] as const), q: 6, to }); s.noise({ d, amp: a, g: 0.02, hp: 4200, lp: 9500, to });
    }
    s.noise({ d, amp: FULL(d), g: 0.24, color: 'brown', lp: 210, trem: [10, 0.35] });
    await breathe();
    // «ту-дум, ту-дум»: две оси тележки, стык каждые 0.8 с
    const rail = s.bus({ lp: 2600, g: 1.9 });
    const front = panned(s, rail, -0.3), rear = panned(s, rail, 0.4);
    for (let i = 0; i * 0.8 < d; i++) for (const [dt, g, at] of [[0.05, 1, front], [0.17, 0.8, front], [0.42, 0.5, rear], [0.54, 0.42, rear]] as const) {
      const t = i * 0.8 + dt, k = s.r.range(0.97, 1.03);
      s.tone({ t, f: [[0, 128 * k], [0.05, 62]], d: 0.1, a: 0.002, g: 0.26 * g, to: at }); s.modes(t, [[310, 0.06, 0.5], [735, 0.05, 0.4], [1490, 0.03, 0.22]], { mul: k, g: 0.16 * g, to: at }); s.click(t, 1500, 0.1 * g, 0.012, at);
    }
    await breathe();
    // сцепка позвякивает, колесо взвизгнуло на стрелке, гудок впереди состава
    for (const t of [2.3, 5.75, 9.1, 13.4]) for (let i = 0; i < 3; i++) s.modes(t + i * 0.09, [[1870, 0.09, 0.1], [2790, 0.07, 0.07]], { g: 1 - i * 0.28, to: R });
    s.tone({ t: 6.9, type: 'sawtooth', f: [[0, 2350], [0.5, 2700], [1.1, 2250]], d: 1.15, amp: [[0, 0], [0.4, 1], [1.15, 0]], g: 0.05, bp: 2600, q: 5, vib: [23, 40], to: L });
    const horn = s.bus({ lp: 1300, echo: [0.29, 0.42, 0.55], to: r });
    for (const [t, len] of [[3.4, 0.55], [4.2, 1.7], [11.6, 2]] as const) for (const n of [59, 62, 64, 67]) s.tone({ t, type: 'sawtooth', f: [[0, hz(n) * 1.012], [len * 0.6, hz(n)], [len, hz(n) * 0.965]], d: len, amp: [[0, 0], [0.12, 1], [len * 0.8, 0.8], [len, 0]], g: 0.075, to: horn });
  },
};

/** Казино-банк: автоматы, рулетка, фишки, сытый гул инвесторов. */
export const vc: LoopDef = {
  dur: 18, db: -24, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.75), R = side(s, 0.75), hall = s.bus({ lp: 3600, echo: [0.13, 0.35, 0.35] });
    s.noise({ d, amp: swell(D, 0.8, [[3, 0.12, 0]]), g: 0.1, color: 'pink', bp: 480, q: 0.7, trem: [3, 0.25], to: L }); s.noise({ d, amp: swell(D, 0.8, [[2, 0.12, 1]]), g: 0.1, color: 'pink', bp: 560, q: 0.7, trem: [4, 0.25], to: R });
    s.noise({ d, amp: FULL(d), g: 0.08, color: 'brown', lp: 200 });
    await breathe();
    // толпа: четыре столика говорят о раундах
    const crowd = s.bus({ lp: 950, g: 0.6, to: hall });
    for (const [pan, f, t0] of [[-0.7, 118, 0.2], [0.65, 142, 0.9], [-0.2, 205, 2.1], [0.3, 97, 0.5]] as const) { mumble(s, t0, d, f, 0.24, panned(s, crowd, pan)); }
    await breathe();
    // автоматы: переборы по аккорду ля минора, в тон теме зала
    const slot = (t: number, pan: number, notes: readonly number[], step: number, g: number, type: OscillatorType) => { const to = panned(s, hall, pan); notes.forEach((n, i) => { s.tone({ t: t + i * step, type, f: hz(n), d: step * 1.6, a: 0.002, g, lp: 3000, to }); }); };
    slot(1.2, -0.8, [81, 84, 88, 93, 88, 84, 81, 84, 88, 93], 0.09, 0.045, 'square'); slot(6.3, 0.75, [88, 87, 88, 91, 88, 87, 88, 93], 0.11, 0.04, 'triangle'); slot(10.9, -0.5, [69, 76, 81, 76, 72, 79, 84, 79, 76, 81, 88, 93], 0.075, 0.04, 'square'); slot(15, 0.6, [93, 91, 88, 84, 81, 84, 88, 93], 0.1, 0.04, 'triangle');
    for (const [t0, pan, n] of [[2.3, -0.8, 9], [12, -0.5, 15]] as const) { const to = panned(s, hall, pan); for (let i = 0; i < n; i++) s.modes(t0 + i * 0.065 + s.r.range(0, 0.02), [[s.r.range(2500, 4200), 0.09, 0.09], [s.r.range(4600, 7000), 0.06, 0.05]], { to }); }
    await breathe();
    // шарик рулетки: бежит всё медленнее и находит чужое число
    const wheel = panned(s, hall, 0.35); s.noise({ t: 7.6, d: 3.1, amp: [[0, 0], [0.2, 1], [3.1, 0]], g: 0.05, bp: 1900, q: 3, trem: [13, 0.5], to: wheel });
    for (let i = 0, t = 7.7, dt = 0.05; i < 26; i++) { s.modes(t, [[1650, 0.03, 0.12], [3100, 0.02, 0.07]], { mul: s.r.range(0.95, 1.06), to: wheel }); t += dt; dt *= 1.065; }
    for (const [t, pan] of [[4.6, 0.7], [9.3, -0.6], [13.8, 0.2]] as const) { const to = panned(s, hall, pan); for (let i = 0; i < 6; i++) s.click(t + i * 0.035, s.r.range(2300, 3100), 0.13, 0.01, to); }
    for (const t of [5.4, 14.4]) s.modes(t, [[2640, 0.5, 0.05], [4100, 0.35, 0.03]], { to: L });
  },
};

/** Над облаками: ветер, колокольчики на цепях, где-то поют киты. */
export const cloud: LoopDef = {
  dur: 20, db: -24, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.75), R = side(s, 0.75);
    for (const [to, ph] of [[L, 0], [R, 2.2]] as const) {
      const a = swell(D, 0.55, [[2, 0.25, ph], [3, 0.12, ph + 1], [7, 0.05, 0]]);
      s.noise({ d, amp: a, g: 0.3, color: 'pink', bp: a.map(([t, v]) => [t, 420 + v * 500] as const), q: 0.55, to });
      s.noise({ d, amp: a.map(([t, v]) => [t, v * v] as const), g: 0.045, hp: 2600, lp: 8200, to });
    }
    s.noise({ d, amp: FULL(d), g: 0.09, color: 'brown', lp: 150 });
    await breathe();
    // колокольчики: пентатоника ре мажора, в тон теме
    const air = s.bus({ echo: [0.37, 0.5, 0.5] });
    for (const [t, pan] of [[0.7, -0.6], [2.8, 0.5], [5.9, -0.2], [8.3, 0.7], [11.2, -0.75], [13.6, 0.3], [16.4, -0.4]] as const) { const to = panned(s, air, pan); let x: number = t; for (let i = 0, n = s.r.int(2, 5); i < n; i++) { const f = hz(s.r.pick([86, 88, 90, 93, 95, 98])); s.modes(x, [[f, 1.1, 0.055], [f * 2.76, 0.5, 0.022], [f * 5.4, 0.2, 0.01]], { to }); x += s.r.range(0.09, 0.32); } }
    await breathe();
    // киты: долгие вздохи с переливом
    const sea = s.bus({ lp: 1100, echo: [0.47, 0.55, 0.6] });
    for (const [t, f, len, pan] of [[3.6, 147, 3.4, 0.5], [10, 110, 4, -0.6], [15.2, 196, 2.8, 0.1]] as const) {
      const pitch = [[0, f * 0.75], [len * 0.35, f * 1.5], [len * 0.6, f * 1.33], [len, f * 0.8]] as const, amp = [[0, 0], [len * 0.3, 1], [len * 0.65, 0.7], [len, 0]] as const, to = panned(s, sea, pan);
      s.tone({ t, f: pitch, d: len, amp, g: 0.12, vib: [4.6, 40], to }); s.tone({ t, type: 'triangle', f: pitch.map(([x, v]) => [x, v * 2.01] as const), d: len, amp, g: 0.045, vib: [4.6, 55], to });
    }
    s.tone({ type: 'sawtooth', f: ringing(73.4, D), d, amp: swell(D, 0.4, [[1, 0.35, 0]]), g: 0.02, lp: 320, trem: [14, 0.5], to: R });
  },
};

/** Ядро: пульс исполинского кулера, шёпот модема, удары по далёкой клавиатуре. */
export const core: LoopDef = {
  dur: 18, db: -23.5, ref: 6, channels: 2,
  async make(s) {
    const D = this.dur, d = D + TAIL, L = side(s, -0.8), R = side(s, 0.8), void_ = s.bus({ echo: [0.43, 0.58, 0.55] });
    s.noise({ d, amp: swell(D, 0.7, [[1, 0.2, 0]]), g: 0.22, color: 'brown', lp: 130, to: L }); s.noise({ d, amp: swell(D, 0.7, [[1, 0.2, 3]]), g: 0.22, color: 'brown', lp: 120, to: R });
    for (const [f, g, to] of [[65.4, 0.03, L], [65.62, 0.03, R], [130.8, 0.022, R], [196, 0.012, L], [311.1, 0.008, L], [369.9, 0.007, R]] as const) s.tone({ f: ringing(f, D), d, amp: swell(D, 0.75, [[2, 0.2, f]]), g, to });
    await breathe();
    // пульс: два удара каждые полторы секунды
    for (let i = 0; i * 1.5 < d; i++) for (const [dt, g] of [[0.05, 1], [0.33, 0.62]] as const) { s.tone({ t: i * 1.5 + dt, f: [[0, 78], [0.08, 44]], d: 0.34, a: 0.012, g: 0.17 * g }); s.noise({ t: i * 1.5 + dt, d: 0.12, a: 0.01, g: 0.2 * g, color: 'pink', bp: 240, q: 1.2 }); }
    await breathe();
    // модем шепчет что-то о сокращениях
    const hiss = s.bus({ hp: 900, lp: 3200, to: void_ });
    for (const [t, len, pan, k] of [[1.7, 1.1, -0.7, 0.9], [6.3, 0.7, 0.8, 1.15], [9.8, 1.4, -0.3, 0.8], [14.7, 0.9, 0.5, 1]] as const) modem(s, t, len, 0.085, panned(s, hiss, pan), k);
    const whisper = panned(s, void_, 0.4); let t = 3.9;
    for (const v of ['u', 'o', 'e'] as const) { s.voice({ t, d: 0.3, a: 0.05, f0: 90, vowels: [[0, v], [0.3, v]], breath: 1, src: 'sine', shift: 0.8, g: 0.11, to: whisper }); s.noise({ t: t - 0.05, d: 0.08, a: 0.03, g: 0.05, bp: 3400, q: 1.5, to: whisper }); t += 0.33; }
    await breathe();
    // головка диска ищет дорожку; кто-то нажал клавишу размером с дом
    for (const [t0, n, pan] of [[5.2, 9, 0.6], [12.4, 13, -0.6]] as const) { const to = panned(s, void_, pan); for (let i = 0; i < n; i++) s.click(t0 + i * 0.045, i % 4 ? 1400 : 2100, 0.075, 0.01, to); }
    for (const [at, pan] of [[8.6, -0.5], [16, 0.3]] as const) { const to = panned(s, void_, pan); s.tone({ t: at, f: [[0, 96], [0.09, 48]], d: 0.5, a: 0.004, g: 0.24, to }); s.modes(at, [[210, 0.2, 0.09], [430, 0.12, 0.05], [905, 0.07, 0.03]], { to }); s.modes(at + 0.19, [[260, 0.1, 0.05], [540, 0.07, 0.03]], { to }); }
  },
};
