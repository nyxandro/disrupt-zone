/** Механизмы, припасы и вехи прохождения. */
import type { StorySound } from '../contracts';
import type { SoundDef } from './catalog';
import { kazoo } from './sounds-ui';
import type { Synth } from './synth';

type Make = SoundDef['make'];
const thunk = (s: Synth, t: number, g: number, k = 1, to?: AudioNode) => {
  s.tone({ t, f: [[0, 190 * k], [0.05, 68 * k]], d: 0.17, a: 0.001, g: 1.1 * g, to }); s.noise({ t, d: 0.06, a: 0.0006, g: 0.8 * g, color: 'pink', lp: 2600 * k, to });
  s.modes(t, [[143, 0.22, 0.6], [251, 0.17, 0.45], [430, 0.1, 0.35], [890, 0.05, 0.2]], { mul: k, g, to });
};

const gate: Make = (s) => {
  const k = s.r.range(0.96, 1.05), run = 1.55, hall = s.bus({ echo: [0.12, 0.28, 0.3] });
  // рольставни: замок, мотор с натугой, ламели тарахтят всё чаще, удар в упор
  s.click(0, 2100, 0.8, 0.014); thunk(s, 0.03, 0.5, 1.3, hall);
  const f: [number, number][] = [[0, 58 * k], [0.25, 112 * k], [run - 0.2, 128 * k], [run, 70 * k]], amp: [number, number][] = [[0, 0], [0.1, 1], [run - 0.1, 0.9], [run, 0]];
  s.tone({ t: 0.08, type: 'sawtooth', f, d: run, amp, g: 0.2, lp: 1100, to: hall }); s.tone({ t: 0.08, type: 'square', f: f.map(([t, v]) => [t, v * 3.03] as const), d: run, amp, g: 0.08, lp: 2200, to: hall });
  for (let t = 0.14, step = 0.085; t < run; t += step) {
    step = Math.max(0.042, step * 0.955); const g = s.r.range(0.55, 0.9), m = s.r.range(0.93, 1.07) * k;
    s.click(t, 2500 * m, g * 1.4, 0.014, hall); s.modes(t, [[520, 0.05, 0.7], [1130, 0.045, 0.7], [2050, 0.035, 0.5]], { mul: m, g: g * 1.1, to: hall });
  }
  s.noise({ t: 0.08, d: run, amp, g: 0.22, color: 'pink', bp: 1800, q: 0.7, trem: [24, 0.5], to: hall });
  thunk(s, run + 0.08, 1.1, 0.85, hall); s.modes(run + 0.09, [[1210, 0.22, 0.2], [1870, 0.18, 0.14]], { mul: k, to: hall });
};

const lever: Make = (s) => {
  const k = s.r.range(0.95, 1.06), b = s.bus({ drive: 2.2 });
  // рубильник: пружина поскрипела, «ЧУНК», за стеной загудел трансформатор
  for (let i = 0; i < 4; i++) s.click(i * 0.03, 1900 * k + i * 160, 0.35, 0.009);
  s.tone({ t: 0.01, type: 'sawtooth', f: [[0, 480 * k], [0.12, 760 * k]], d: 0.13, a: 0.02, g: 0.09, bp: 1400, q: 3 });
  const t = 0.145; thunk(s, t, 1.1, 1.15 * k, b); s.click(t, 2900, 1, 0.014, b); s.modes(t, [[1480, 0.12, 0.3], [2240, 0.09, 0.2]], { mul: k });
  for (let i = 0; i < 5; i++) s.click(t + 0.01 + s.r.next() * 0.09, s.r.range(3800, 8200), 0.45, 0.007);
  for (const [f, g] of [[50, 0.12], [100, 0.24], [200, 0.16], [300, 0.1], [600, 0.04]] as const) s.tone({ t: t + 0.03, type: 'triangle', f: [[0, f * 0.7], [0.18, f]], d: 0.62, amp: [[0, 0], [0.12, 1], [0.35, 0.7], [0.62, 0]], g });
};

const useTick: Make = (s) => { const k = s.r.range(0.99, 1.02); s.click(0, 2600 * k, 0.6, 0.007); s.modes(0, [[1240, 0.03, 0.5], [1865, 0.022, 0.3]], { mul: k }); s.tone({ f: 620 * k, d: 0.045, a: 0.002, g: 0.3 }); };

const useDone: Make = (s) => {
  const e = s.bus({ echo: [0.09, 0.3, 0.3] });
  // сошлось: клац, три ступеньки, довольный блик
  s.click(0, 2300, 0.8, 0.014); s.tone({ f: [[0, 230], [0.05, 95]], d: 0.1, g: 0.8 });
  [[0.03, 659.3], [0.115, 830.6], [0.2, 1318.5]].forEach(([t, f], i) => { s.tone({ t, type: 'triangle', f, d: 0.2 + i * 0.14, a: 0.002, g: 0.55, to: e }); s.tone({ t, f: f * 2, d: 0.12 + i * 0.07, a: 0.002, g: 0.2, to: e }); });
  s.modes(0.21, [[3951, 0.24, 0.14], [5274, 0.18, 0.1]], { to: e });
};

const lift: Make = (s) => {
  const k = s.r.range(0.98, 1.03), e = s.bus({ echo: [0.14, 0.32, 0.3] });
  // «динь», двери, лебёдка набирает ход
  s.tone({ f: 1318.5 * k, d: 0.6, g: 0.42, fm: { ratio: 3.01, index: [[0, 1.1], [0.1, 0.1]] }, to: e }); s.tone({ t: 0.17, f: 1046.5 * k, d: 0.65, g: 0.36, fm: { ratio: 3.01, index: [[0, 1.1], [0.1, 0.1]] }, to: e });
  thunk(s, 0.3, 0.75, 1.1); s.noise({ t: 0.33, d: 0.2, a: 0.03, g: 0.3, color: 'pink', bp: [[0, 700], [0.2, 1300]], q: 1.4 });
  const amp: [number, number][] = [[0, 0], [0.18, 1], [0.8, 0.85], [1.2, 0]];
  s.tone({ t: 0.36, type: 'sawtooth', f: [[0, 48 * k], [0.7, 118 * k], [1.2, 128 * k]], d: 1.2, amp, g: 0.36, lp: 900 }); s.tone({ t: 0.36, type: 'triangle', f: [[0, 190 * k], [0.7, 472 * k], [1.2, 512 * k]], d: 1.2, amp, g: 0.16, vib: [6, 14] });
  s.noise({ t: 0.36, d: 1.2, amp, g: 0.14, color: 'pink', bp: 1500, q: 0.8, trem: [16, 0.5] });
};

const launch: Make = (s) => {
  const k = s.r.range(0.95, 1.06);
  // пружина с диван: «бо-о-оинь», воздух, «ииии!»
  thunk(s, 0, 0.9, 1.2);
  s.tone({ type: 'triangle', f: [[0, 95 * k], [0.05, 210 * k], [0.6, 150 * k]], d: 0.66, a: 0.002, g: 0.85, vib: [17, 380] });
  s.tone({ type: 'sawtooth', f: [[0, 190 * k], [0.05, 420 * k], [0.6, 300 * k]], d: 0.6, a: 0.002, g: 0.26, vib: [17, 380], bp: 1300, q: 1.2 });
  s.noise({ t: 0.02, d: 0.75, amp: [[0, 0], [0.12, 1], [0.75, 0]], g: 0.55, color: 'pink', bp: [[0, 420], [0.22, 2700], [0.75, 900]], q: 1.2 });
  if (s.variant % 2 === 0) s.voice({ t: 0.1, d: 0.62, a: 0.04, f0: [[0, 330 * k], [0.3, 690 * k], [0.62, 590 * k]], vowels: [[0, 'u'], [0.12, 'i'], [0.62, 'i']], shift: 1.25, breath: 0.25, vib: [7, 55], g: 0.42 });
  else s.tone({ t: 0.06, f: [[0, 520 * k], [0.55, 2300 * k]], d: 0.62, amp: [[0, 0], [0.05, 0.36], [0.5, 0.26], [0.62, 0]], vib: [11, 40] });
};

const railOn: Make = (s) => {
  const k = s.r.range(0.95, 1.06);
  // карабин защёлкнулся, трос запел
  s.click(0, 3300 * k, 1, 0.01); s.modes(0, [[1650, 0.12, 0.6], [2730, 0.1, 0.45], [4420, 0.06, 0.3]], { mul: k }); s.tone({ f: [[0, 260], [0.04, 120]], d: 0.07, g: 0.7 });
  s.click(0.06, 2400 * k, 0.8, 0.012); s.modes(0.06, [[1180, 0.08, 0.4], [2090, 0.05, 0.3]], { mul: k });
  s.tone({ t: 0.08, type: 'sawtooth', f: [[0, 180 * k], [0.4, 520 * k]], d: 0.46, amp: [[0, 0], [0.1, 0.5], [0.34, 0.45], [0.46, 0]], g: 0.5, bp: 1700, q: 1.5, trem: [38, 0.6] });
  s.noise({ t: 0.08, d: 0.46, amp: [[0, 0], [0.3, 0.6], [0.46, 0]], g: 0.4, bp: [[0, 1500], [0.4, 4600]], q: 2.2 });
};
const railOff: Make = (s) => {
  const k = s.r.range(0.95, 1.06);
  s.click(0, 3000 * k, 0.9, 0.01); s.modes(0, [[1980, 0.3, 0.5], [2960, 0.24, 0.35], [4870, 0.12, 0.2]], { mul: k });
  s.tone({ t: 0.01, type: 'sawtooth', f: [[0, 520 * k], [0.16, 210 * k]], d: 0.18, a: 0.004, g: 0.3, bp: 1500, q: 1.5, trem: [44, 0.6] });
  s.noise({ t: 0.02, d: 0.3, amp: [[0, 0], [0.08, 0.8], [0.3, 0]], g: 0.6, color: 'pink', bp: [[0, 1700], [0.3, 600]], q: 1.2 });
};

const jetOn: Make = (s) => {
  const k = s.r.range(0.95, 1.06), b = s.bus({ drive: 2.6 });
  // зажигалка с третьего раза, хлопок, рёв
  for (const [t, g] of [[0, 0.5], [0.055, 0.6], [0.11, 0.8]] as const) { s.click(t, 3900 * k, g, 0.01); s.click(t + 0.012, 5600, g * 0.6, 0.008); }
  const t = 0.15;
  s.tone({ t, f: [[0, 210 * k], [0.06, 66], [0.3, 48]], d: 0.34, a: 0.002, g: 1.1, to: b }); s.noise({ t, d: 0.09, a: 0.001, g: 1, lp: 4200, to: b });
  const amp: [number, number][] = [[0, 0], [0.06, 1], [0.35, 0.7], [0.7, 0]];
  s.noise({ t, d: 0.7, amp, g: 0.9, color: 'pink', bp: [[0, 420], [0.18, 1250], [0.7, 700]], q: 0.6, trem: [37, 0.4], to: b });
  s.noise({ t, d: 0.7, amp, g: 0.32, hp: 2600, lp: 9000 }); s.tone({ t, type: 'sawtooth', f: [[0, 60], [0.25, 150 * k], [0.7, 128 * k]], d: 0.7, amp, g: 0.32, lp: 900, trem: [37, 0.6], to: b });
};

const alarm: Make = (s) => {
  const b = s.bus({ drive: 2, bp: 1300, q: 0.35, echo: [0.17, 0.34, 0.35] });
  // сирена учений по гражданской обороне и зуммер проходной
  for (const t of [0, 0.86]) for (const [mul, g] of [[1, 0.5], [1.5, 0.22]] as const) s.tone({ t, type: 'sawtooth', f: [[0, 392 * mul], [0.4, 740 * mul], [0.82, 466 * mul]], d: 0.84, amp: [[0, 0], [0.04, 1], [0.76, 0.9], [0.84, 0]], g, to: b });
  for (let t = 0; t < 1.7; t += 0.215) for (const f of [233, 247]) s.tone({ t, type: 'square', f, d: 0.11, a: 0.003, hold: 0.09, g: 0.1, lp: 2400 });
};

const checkpoint: Make = (s) => {
  const e = s.bus({ echo: [0.13, 0.36, 0.34] });
  // сохранились на дискету: дисковод пожевал — и аккорд
  s.click(0, 1900, 0.7, 0.014); s.tone({ f: [[0, 210], [0.05, 90]], d: 0.09, g: 0.7 });
  for (const [t0, n, f] of [[0.05, 5, 172], [0.17, 3, 205]] as const) for (let i = 0; i < n; i++) { s.tone({ t: t0 + i * 0.02, type: 'square', f, d: 0.018, a: 0.001, hold: 0.012, g: 0.24, lp: 1500 }); s.click(t0 + i * 0.02, 1300, 0.25, 0.006); }
  [[0.26, 587.3], [0.35, 740], [0.44, 880], [0.56, 1174.7]].forEach(([t, f], i) => {
    s.tone({ t, type: 'triangle', f, d: i === 3 ? 1.1 : 0.45, a: 0.003, g: 0.46, to: e }); s.tone({ t, f: f * 2.002, d: i === 3 ? 0.7 : 0.25, a: 0.003, g: 0.16, to: e });
  });
  for (const f of [146.8, 293.7, 440]) s.tone({ t: 0.56, type: 'sawtooth', f, d: 1, amp: [[0, 0], [0.03, 1], [0.5, 0.5], [1, 0]], g: 0.13, lp: [[0, 2400], [1, 500]], to: e });
  for (let i = 0; i < 6; i++) s.modes(0.62 + i * 0.07, [[2349 * [1, 1.26, 1.5, 2, 1.5, 2.52][i], 0.2, 0.07]], { to: e });
};

const goal: Make = (s) => {
  // новая задача в трекере: карандаш чиркнул, две ноты
  s.noise({ d: 0.09, amp: [[0, 0], [0.03, 0.8], [0.055, 0.2], [0.075, 0.9], [0.09, 0]], g: 0.5, bp: 4300, q: 1.2 });
  for (const [t, f] of [[0.09, 784], [0.19, 1174.7]] as const) { s.tone({ t, f, d: 0.36, a: 0.003, g: 0.6, fm: { ratio: 2, index: [[0, 0.9], [0.12, 0.05]] } }); s.tone({ t, f: f * 3, d: 0.09, a: 0.002, g: 0.12 }); }
};

const down: Make = (s) => {
  const k = s.r.range(0.96, 1.05);
  // мешком на пол, казу сдулось, сердце бухает
  s.voice({ d: 0.18, f0: [[0, 260 * k], [0.18, 150 * k]], vowels: [[0, 'o'], [0.18, 'u']], rough: 0.7, breath: 0.4, g: 0.7 });
  thunk(s, 0.17, 0.75, 0.95); s.noise({ t: 0.21, d: 0.12, a: 0.01, g: 0.35, color: 'pink', bp: 900, q: 0.8 });
  kazoo(s, 0.36, 311 * k, 0.17, 0.62); kazoo(s, 0.55, 294 * k, 0.17, 0.62);
  s.tone({ t: 0.74, type: 'sawtooth', f: [[0, 277 * k], [0.55, 150 * k]], d: 0.56, amp: [[0, 0], [0.03, 0.62], [0.4, 0.45], [0.56, 0]], bp: 1300, q: 0.8, trem: [83, 0.45], vib: [6, 50] });
  for (const t of [0.8, 0.98, 1.6, 1.78]) s.tone({ t, f: [[0, 92], [0.05, 48]], d: 0.13, a: 0.006, g: t % 0.8 < 0.1 ? 0.6 : 0.45 });
};

const revive: Make = (s) => {
  const k = s.r.range(0.97, 1.04), e = s.bus({ echo: [0.1, 0.32, 0.3] });
  // дефибриллятор из блока питания: накачка, «бззт», «а-ах!», встал и загрузился
  s.tone({ f: [[0, 520 * k], [0.3, 2600 * k]], d: 0.32, amp: [[0, 0], [0.05, 0.16], [0.3, 0.26], [0.32, 0]], vib: [30, 12] });
  const t = 0.33; s.noise({ t, d: 0.07, a: 0.0004, g: 1, hp: 1300, lp: 9000 }); s.tone({ t, type: 'sawtooth', f: [[0, 1600], [0.03, 120], [0.16, 100]], d: 0.18, g: 0.75, lp: 4200, trem: [50, 0.8] }); s.tone({ t, f: [[0, 160], [0.06, 58]], d: 0.17, g: 1.1 });
  s.voice({ t: t + 0.12, d: 0.4, a: 0.05, f0: [[0, 170 * k], [0.12, 320 * k], [0.4, 240 * k]], vowels: [[0, 'y'], [0.1, 'a'], [0.4, 'a']], breath: 0.85, g: 0.7 });
  [523.3, 659.3, 784, 1046.5].forEach((f, i) => { s.tone({ t: 0.66 + i * 0.065, type: 'triangle', f, d: i === 3 ? 0.75 : 0.3, a: 0.003, g: 0.5, to: e }); s.tone({ t: 0.66 + i * 0.065, f: f * 2, d: 0.22, a: 0.003, g: 0.14, to: e }); });
};

const ammo: Make = (s) => {
  const k = s.r.range(0.96, 1.05);
  // токены горстью в карман и довольное «чк-чк»
  for (let i = 0; i < 13; i++) { const t = s.r.next() ** 1.2 * 0.26; s.modes(t, [[s.r.range(2300, 4300) * k, 0.07, 0.5], [s.r.range(4600, 7300), 0.04, 0.3]], { g: s.r.range(0.25, 0.6) }); s.click(t, s.r.range(2200, 4200), 0.3, 0.008); }
  for (const [t, f] of [[0.29, 1500], [0.38, 2100]] as const) { s.click(t, f * k, 1, 0.014); s.modes(t, [[640, 0.05, 0.5], [1190, 0.04, 0.4]], { mul: k }); s.tone({ t, f: [[0, 230], [0.04, 105]], d: 0.07, g: 0.7 }); }
  s.tone({ t: 0.4, type: 'triangle', f: 1174.7 * k, d: 0.2, a: 0.003, g: 0.3 });
};

const propHit: Make = (s) => {
  const k = s.r.range(0.88, 1.14), kind = s.variant % 4;
  s.click(0, [1700, 2900, 2300, 1100][kind] * k, 0.9, 0.013); s.tone({ f: [[0, 280 * k], [0.04, 115]], d: 0.075, g: 0.8 });
  // дерево, железо, пластик, картон
  const body = [[[330, 0.08, 0.8], [712, 0.06, 0.6], [1240, 0.035, 0.35]], [[487, 0.24, 0.5], [1130, 0.2, 0.45], [2210, 0.13, 0.3], [3370, 0.08, 0.2]], [[620, 0.05, 0.7], [1290, 0.045, 0.5], [2050, 0.03, 0.4]], [[178, 0.06, 0.9], [305, 0.05, 0.6]]] as const;
  s.modes(0, body[kind], { mul: k }); if (kind === 3) s.noise({ d: 0.1, a: 0.002, g: 0.6, color: 'pink', bp: 720 * k, q: 0.9 });
  for (let i = 0; i < 3; i++) s.click(s.r.range(0.03, 0.14), s.r.range(1800, 5200), 0.2, 0.008);
};

const propBreak: Make = (s) => {
  const k = s.r.range(0.93, 1.08), b = s.bus({ drive: 2.8 });
  // мебель развалилась по швам: хруст, доски, болт покатился
  s.noise({ d: 0.07, a: 0.0005, g: 1, color: 'pink', lp: 7000, to: b }); s.tone({ f: [[0, 240 * k], [0.06, 72]], d: 0.2, g: 1.2, to: b });
  for (let i = 0; i < 11; i++) { const t = s.r.next() ** 1.5 * 0.17; s.click(t, s.r.range(900, 3800), s.r.range(0.4, 1), 0.016, b); }
  for (let i = 0; i < 9; i++) { const t = 0.09 + s.r.next() ** 1.2 * 0.5, f = s.r.range(230, 760) * k, g = 0.75 * (1 - t); s.modes(t, [[f, 0.09, 0.9], [f * 2.18, 0.06, 0.5], [f * 3.7, 0.03, 0.3]], { g }); s.click(t, f * 4, g * 0.6, 0.014); }
  for (let i = 0, t = 0.42, dt = 0.12; i < 6; i++) { s.modes(t, [[3350 * k, 0.07, 0.3], [5120 * k, 0.05, 0.2]], { g: 1 - i * 0.13 }); t += dt; dt *= 0.74; }
};

const sparks: Make = (s) => {
  const k = s.r.range(0.93, 1.08);
  s.tone({ type: 'sawtooth', f: 100, d: 0.3, amp: [[0, 0], [0.01, 1], [0.09, 0.3], [0.15, 0.9], [0.3, 0]], g: 0.36, bp: 1900, q: 0.6, trem: [50, 1] });
  s.noise({ d: 0.3, amp: [[0, 0], [0.005, 1], [0.07, 0.15], [0.13, 0.8], [0.3, 0]], g: 0.42, hp: 3200, trem: [100, 0.8] });
  for (let i = 0; i < 13; i++) { const t = s.r.next() ** 1.4 * 0.36; s.click(t, s.r.range(2600, 8600) * k, s.r.range(0.4, 1) * (1 - t), 0.007); }
  if (s.variant % 2) s.tone({ t: 0.02, f: [[0, 5200 * k], [0.1, 1800 * k]], d: 0.11, a: 0.002, g: 0.12 });
};

export const GEAR_SOUNDS = {
  gate: { dur: 2.2, db: -14, ref: 8, vars: 2, make: gate },
  lever: { dur: 0.95, db: -14, ref: 4, vars: 2, make: lever },
  useTick: { dur: 0.09, db: -26, ref: 3, vars: 1, jitter: 0, make: useTick },
  useDone: { dur: 0.9, db: -16, ref: 5, vars: 1, jitter: 0, make: useDone },
  lift: { dur: 1.8, db: -17, ref: 6, vars: 1, jitter: 0.01, make: lift },
  launch: { dur: 0.95, db: -13, ref: 5, make: launch },
  railOn: { dur: 0.65, db: -16, ref: 4, vars: 2, make: railOn },
  railOff: { dur: 0.45, db: -18, ref: 4, vars: 2, make: railOff },
  jetOn: { dur: 0.95, db: -14, ref: 4, vars: 2, make: jetOn },
  alarm: { dur: 2.3, db: -15, ref: 16, vars: 1, jitter: 0, gap: 0.5, make: alarm },
  checkpoint: { dur: 1.9, db: -15.5, ref: 5, vars: 1, jitter: 0, make: checkpoint },
  goal: { dur: 0.65, db: -19, ref: 4, vars: 1, jitter: 0, make: goal },
  down: { dur: 2, db: -14, ref: 5, vars: 2, make: down },
  revive: { dur: 1.75, db: -15, ref: 5, vars: 2, make: revive },
  ammo: { dur: 0.65, db: -18, ref: 3, vars: 3, make: ammo },
  propHit: { dur: 0.3, db: -18, ref: 3, gap: 0.03, make: propHit },
  propBreak: { dur: 1.1, db: -13, ref: 5, gap: 0.03, make: propBreak },
  sparks: { dur: 0.42, db: -17.5, ref: 4, gap: 0.03, make: sparks },
} satisfies Partial<Record<StorySound, SoundDef>>;
