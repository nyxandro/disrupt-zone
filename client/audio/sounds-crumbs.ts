/** Чем звучит поверхность, когда в неё попали: у каждого материала свой удар, и отдельно — грохот выломанного куска. */
import type { CrumbSound } from '../contracts';
import type { SoundDef } from './catalog';
import type { Synth } from './synth';

type Make = SoundDef['make'];
/** Глухой толчок самой стены под любым ударом. */
const knock = (s: Synth, k: number, g: number, top = 280) => s.tone({ f: [[0, top * k], [0.035, 100]], d: 0.055, g });
/** Крошка осыпается: n зёрен за время span, всё тише. */
const fall = (s: Synth, n: number, from: number, span: number, lo: number, hi: number, g: number, d = 0.008) => { for (let i = 0; i < n; i++) { const t = from + s.r.next() ** 1.3 * span; s.click(t, s.r.range(lo, hi), g * (1 - (t - from) / span * 0.7) * s.r.range(0.4, 1), d); } };

const hitTile: Make = (s) => {
  const k = s.r.range(0.9, 1.14);
  // кафель: звонкий «тцок», черепки по полу
  s.click(0, 4300 * k, 1, 0.009); s.modes(0, [[2350, 0.05, 0.8], [3620, 0.045, 0.6], [5480, 0.03, 0.4]], { mul: k }); knock(s, k, 0.55, 360);
  for (let i = 0; i < 5; i++) { const t = s.r.range(0.07, 0.42), f = s.r.range(2600, 5200) * k; s.modes(t, [[f, 0.05, 0.5], [f * 1.7, 0.03, 0.25]], { g: 0.5 * (1 - t) }); }
};
const hitPlaster: Make = (s) => {
  const k = s.r.range(0.85, 1.15);
  // штукатурка: сухой глухой шлепок и шорох
  knock(s, k, 0.9, 230); s.noise({ d: 0.06, a: 0.0008, g: 0.75, color: 'pink', bp: [[0, 1300 * k], [0.06, 500]], q: 0.7 }); s.click(0, 1500 * k, 0.6, 0.016);
  s.noise({ t: 0.05, d: 0.28, amp: [[0, 0], [0.04, 1], [0.28, 0]], g: 0.13, color: 'pink', bp: 2600, q: 0.6 }); fall(s, 7, 0.08, 0.3, 900, 2600, 0.16, 0.01);
};
const hitStone: Make = (s) => {
  const k = s.r.range(0.85, 1.18);
  // камень и кирпич: «тк», короткий хруст, камешки
  s.click(0, 2700 * k, 1, 0.013); knock(s, k, 0.8, 330); s.modes(0, [[820, 0.035, 0.6], [1490, 0.028, 0.45], [2710, 0.018, 0.3]], { mul: k }); s.noise({ t: 0.004, d: 0.08, g: 0.36, color: 'pink', bp: [[0, 2100 * k], [0.08, 800]], q: 0.8 });
  if (s.variant % 3 === 0) { const f = s.r.range(2100, 3400); s.tone({ t: 0.008, f: [[0, f], [0.22, f * 0.5]], d: 0.22, a: 0.004, g: 0.11, vib: [38, 50] }); }
  fall(s, 6, 0.06, 0.32, 1300, 3600, 0.3, 0.011);
};
const hitWood: Make = (s) => {
  const k = s.r.range(0.86, 1.16);
  // дерево: гулкий «ток» и треск волокон
  s.click(0, 1700 * k, 0.9, 0.013); s.modes(0, [[262, 0.09, 1], [571, 0.07, 0.75], [1010, 0.045, 0.5], [1720, 0.025, 0.3]], { mul: k }); knock(s, k, 0.5);
  for (let i = 0; i < 5; i++) s.click(0.012 + i * s.r.range(0.01, 0.022), s.r.range(1400, 3400), 0.42 - i * 0.06, 0.007);
  s.modes(s.r.range(0.16, 0.3), [[s.r.range(700, 1100), 0.04, 0.24]], {});
};
const hitMetal: Make = (s) => {
  const k = s.r.range(0.82, 1.2);
  // железо: звон с биением, рикошет через раз
  s.click(0, 3500 * k, 0.9, 0.009); s.modes(0, [[611, 0.3, 0.5], [617, 0.3, 0.4], [1423, 0.26, 0.5], [2380, 0.18, 0.4], [3910, 0.1, 0.25]], { mul: k }); knock(s, k, 0.45);
  if (s.variant % 2 === 0) { const f = s.r.range(2300, 4100); s.tone({ t: 0.006, f: [[0, f], [0.26, f * s.r.pick([0.42, 1.5])]], d: 0.27, a: 0.004, g: 0.2, vib: [34, 60] }); }
};
const hitGold: Make = (s) => {
  const k = s.r.range(0.94, 1.08);
  // золото: чистый колокольчик и монетка вдогонку
  s.click(0, 4100 * k, 0.55, 0.008); s.modes(0, [[1568, 0.4, 0.55], [2349, 0.34, 0.45], [3951, 0.24, 0.3], [5920, 0.13, 0.18]], { mul: k });
  for (let i = 0, t = 0.14, d = 0.085; i < 4; i++) { s.modes(t, [[4186 * k, 0.09, 0.32], [6271 * k, 0.06, 0.18]], { g: 1 - i * 0.2 }); t += d; d *= 0.72; }
};
const hitElectro: Make = (s) => {
  const k = s.r.range(0.9, 1.12);
  // стойка: пластик треснул, внутри коротнуло
  s.click(0, 2500 * k, 0.8, 0.011); s.modes(0, [[690, 0.05, 0.6], [1380, 0.04, 0.45], [2520, 0.03, 0.35]], { mul: k }); knock(s, k, 0.45);
  s.tone({ t: 0.03, type: 'sawtooth', f: 100, d: 0.13, amp: [[0, 0], [0.008, 1], [0.05, 0.3], [0.13, 0]], g: 0.26, bp: 2100, q: 0.7, trem: [50, 1] }); s.noise({ t: 0.03, d: 0.13, amp: [[0, 0], [0.005, 1], [0.13, 0]], g: 0.3, hp: 3400, trem: [100, 0.8] }); fall(s, 5, 0.04, 0.16, 3600, 8200, 0.35, 0.006);
};
const hitIce: Make = (s) => {
  const k = s.r.range(0.92, 1.12);
  // лёд: треск уходит вглубь, льдинки звенят
  s.click(0, 5200 * k, 0.9, 0.007); s.tone({ f: [[0, 2900 * k], [0.05, 700]], d: 0.07, g: 0.32 }); for (let i = 0; i < 6; i++) s.click(0.01 + i * 0.013 * s.r.range(0.7, 1.3), s.r.range(3000, 6200) * (1 - i * 0.09), 0.5 - i * 0.06, 0.006);
  for (let i = 0; i < 6; i++) { const t = s.r.range(0.08, 0.4), f = s.r.range(3600, 7400) * k; s.modes(t, [[f, 0.11, 0.34], [f * 1.52, 0.06, 0.18]], { g: 1 - t }); }
};
const hitEarth: Make = (s) => {
  const k = s.r.range(0.85, 1.15);
  // земля и снег: «пуф», комья
  s.tone({ f: [[0, 170 * k], [0.05, 66]], d: 0.09, g: 1 }); s.noise({ d: 0.13, a: 0.002, g: 0.8, color: 'pink', lp: [[0, 1500 * k], [0.13, 380]] });
  for (let i = 0; i < 4; i++) { const t = s.r.range(0.12, 0.36); s.noise({ t, d: 0.04, a: 0.002, g: 0.26, color: 'pink', lp: 900 }); }
};
const hitCloth: Make = (s) => {
  const k = s.r.range(0.88, 1.14);
  // ткань и бумага: глухо, с коротким рывком нитки
  s.tone({ f: [[0, 210 * k], [0.04, 90]], d: 0.07, g: 0.85 }); s.noise({ d: 0.07, a: 0.003, g: 0.55, color: 'pink', lp: 1500 * k }); s.noise({ t: 0.03, d: 0.1, amp: [[0, 0], [0.02, 1], [0.1, 0]], g: 0.2, bp: [[0, 1700], [0.1, 3600]], q: 1.3, trem: [90, 0.6] });
};
const hitPixel: Make = (s) => {
  const k = s.r.range(0.9, 1.12), n = [523, 659, 392, 784][s.variant % 4];
  // пиксели: восьмибитный «блип» вниз
  for (let i = 0; i < 5; i++) s.tone({ t: i * 0.022, type: 'square', f: n * k * 2 ** (1 - i * 0.42), d: 0.022, a: 0.001, hold: 0.016, g: 0.42 - i * 0.05, lp: 5200 }); s.noise({ d: 0.05, a: 0.001, g: 0.4, rate: [[0, 0.24], [0.05, 0.1]] });
  for (let i = 0; i < 3; i++) s.tone({ t: 0.16 + i * 0.07, type: 'square', f: n * k * [2, 1.5, 3][i], d: 0.018, a: 0.001, hold: 0.012, g: 0.13, lp: 4800 });
};
const hitPlastic: Make = (s) => {
  const k = s.r.range(0.88, 1.15);
  s.click(0, 2300 * k, 0.85, 0.011); s.modes(0, [[540, 0.05, 0.8], [1130, 0.042, 0.55], [2040, 0.03, 0.35]], { mul: k }); knock(s, k, 0.5); fall(s, 4, 0.05, 0.22, 1800, 4400, 0.22);
};
const crumble: Make = (s) => {
  const k = s.r.range(0.86, 1.12), b = s.bus({ drive: 2.2 });
  // кусок стены отвалился: хруст, удар об пол, осыпь
  s.noise({ d: 0.12, a: 0.001, g: 0.9, color: 'pink', lp: [[0, 5200], [0.12, 1200]], to: b }); s.tone({ f: [[0, 210 * k], [0.07, 58]], d: 0.2, g: 1.2, to: b }); for (let i = 0; i < 9; i++) s.click(s.r.next() ** 1.4 * 0.14, s.r.range(700, 3000), s.r.range(0.4, 0.9), 0.014, b);
  const t = s.r.range(0.24, 0.32); s.tone({ t, f: [[0, 160 * k], [0.05, 62]], d: 0.13, g: 0.8 }); s.noise({ t, d: 0.1, a: 0.001, g: 0.5, color: 'pink', lp: 1900 });
  s.noise({ t: 0.14, d: 0.75, amp: [[0, 0], [0.12, 1], [0.75, 0]], g: 0.24, color: 'pink', bp: [[0, 2300], [0.75, 1300]], q: 0.6 }); fall(s, 18, 0.12, 0.78, 900, 3800, 0.42, 0.012);
};
const quack: Make = (s) => {
  const k = s.r.range(0.92, 1.1), b = s.bus({ drive: 1.8 });
  // резиновая уточка: сжали — «кви», отпустили — «кря» пониже, внутри шипит воздух
  for (const [t, d, f0, f1, f2, g] of [[0, 0.11, 620, 1480, 1250, 0.8], [0.15, 0.2, 980, 1180, 520, 1]] as const) {
    const f = [[0, f0 * k], [d * 0.3, f1 * k], [d, f2 * k]] as const;
    s.tone({ t, type: 'sawtooth', f, d, a: 0.006, hold: d * 0.6, g: 0.5 * g, bp: 1900 * k, q: 1.6, vib: [31, 45], to: b }); s.tone({ t, type: 'square', f, d, a: 0.006, hold: d * 0.6, g: 0.16 * g, bp: 3100 * k, q: 3, to: b });
    s.noise({ t, d: d * 1.1, a: 0.01, g: 0.1 * g, hp: 3800 });
  }
};

export const CRUMB_SOUNDS = {
  hitTile: { dur: 0.5, db: -18.5, ref: 2.4, gap: 0.022, make: hitTile },
  hitPlaster: { dur: 0.42, db: -18, ref: 2.2, gap: 0.022, make: hitPlaster },
  hitStone: { dur: 0.42, db: -18, ref: 2.3, gap: 0.022, make: hitStone },
  hitWood: { dur: 0.36, db: -18, ref: 2.3, gap: 0.022, make: hitWood },
  hitMetal: { dur: 0.4, db: -18.5, ref: 2.6, gap: 0.022, make: hitMetal },
  hitGold: { dur: 0.6, db: -19.5, ref: 2.6, gap: 0.03, make: hitGold },
  hitElectro: { dur: 0.3, db: -18.5, ref: 2.4, gap: 0.022, make: hitElectro },
  hitIce: { dur: 0.55, db: -19, ref: 2.5, gap: 0.022, make: hitIce },
  hitEarth: { dur: 0.42, db: -18.5, ref: 2, gap: 0.022, make: hitEarth },
  hitCloth: { dur: 0.2, db: -19.5, ref: 2, gap: 0.022, make: hitCloth },
  hitPixel: { dur: 0.36, db: -20, ref: 2.2, gap: 0.03, make: hitPixel },
  hitPlastic: { dur: 0.32, db: -18.5, ref: 2.2, gap: 0.022, make: hitPlastic },
  crumble: { dur: 1, db: -14.5, ref: 4, gap: 0.05, make: crumble },
  quack: { dur: 0.45, db: -14, ref: 5, gap: 0.15, jitter: 0.08, make: quack },
} satisfies Record<CrumbSound, SoundDef>;
