/** Петли механизмов: джетпак, трос, восходящий поток, мотор площадки. Высоту на ходу меняет скорость. */
import { FULL, ringing, swell } from './places';
import { TAIL, type LoopDef } from './render';

export const jet: LoopDef = {
  dur: 2.6, db: -18, ref: 5, channels: 1,
  make(s) {
    const D = this.dur, d = D + TAIL, full = FULL(d), b = s.bus({ drive: 2.2 });
    // реактивный фен: рёв горелки, шипение, дрожь баллона
    s.noise({ d, amp: swell(D, 0.9, [[5, 0.08, 0], [13, 0.07, 1]]), g: 0.6, color: 'pink', bp: 760, q: 0.55, trem: [33, 0.35], to: b });
    s.noise({ d, amp: full, g: 0.5, color: 'brown', lp: 420, trem: [21, 0.4], to: b });
    s.noise({ d, amp: swell(D, 0.8, [[7, 0.15, 2]]), g: 0.16, hp: 3000, lp: 10500 });
    for (const [f, g] of [[88, 0.2], [132.6, 0.13], [265, 0.05]] as const) s.tone({ type: 'sawtooth', f: ringing(f, D), d, amp: full, g, lp: 1100, trem: [33, 0.4], to: b });
    for (let t = 0; t < d; t += s.r.range(0.05, 0.17)) s.click(t, s.r.range(900, 3000), s.r.range(0.06, 0.2), 0.016);
  },
};

export const ride: LoopDef = {
  dur: 2.4, db: -20.5, ref: 4, channels: 1,
  make(s) {
    const D = this.dur, d = D + TAIL, full = FULL(d);
    // ролик по натянутому кабелю: пение металла, шорох и частая дробь подшипника
    for (const [f, g] of [[246, 0.24], [370.5, 0.13], [741, 0.05]] as const) s.tone({ type: 'sawtooth', f: ringing(f, D), d, amp: full, g, bp: 1500, q: 0.8, vib: [2.5, 14], trem: [30, 0.45] });
    s.noise({ d, amp: swell(D, 0.85, [[3, 0.13, 0], [8, 0.08, 1]]), g: 0.34, bp: 2900, q: 1.3, trem: [30, 0.7] });
    s.noise({ d, amp: full, g: 0.3, color: 'pink', bp: 700, q: 0.7 });
    for (let i = 0; i * (D / 72) < d; i++) s.click(i * (D / 72), i % 3 ? 2200 : 3200, i % 3 ? 0.16 : 0.34, 0.007);
  },
};

export const wind: LoopDef = {
  dur: 7, db: -23, ref: 6, channels: 2,
  make(s) {
    const D = this.dur, d = D + TAIL;
    // столб воздуха из вентилятора: гудят лопасти, посвистывает решётка
    for (const [pan, ph] of [[-0.7, 0], [0.7, 1.7]] as const) {
      const to = s.ctx.createStereoPanner(); to.pan.value = pan; to.connect(s.out);
      const gust = swell(D, 0.72, [[2, 0.16, ph], [5, 0.09, ph * 2]]);
      s.noise({ d, amp: gust, g: 0.6, color: 'pink', bp: 520, q: 0.5, trem: [9, 0.22], to });
      s.noise({ d, amp: gust.map(([t, v]) => [t, v * v] as const), g: 0.2, bp: gust.map(([t, v]) => [t, 900 + v * 1100] as const), q: 7, to });
      s.noise({ d, amp: gust, g: 0.06, hp: 3400, lp: 9000, to });
    }
    s.noise({ d, amp: FULL(d), g: 0.4, color: 'brown', lp: 260, trem: [9, 0.6] });
    s.tone({ type: 'triangle', f: ringing(72, D), d, amp: FULL(d), g: 0.09, trem: [9, 0.5] });
  },
};

export const machine: LoopDef = {
  dur: 4, db: -24, ref: 4, channels: 1,
  make(s) {
    const D = this.dur, d = D + TAIL, full = FULL(d);
    // мотор площадки: гул, шестерня с одним битым зубом, цепь
    for (const [f, g, type] of [[52, 0.22, 'sawtooth'], [104.3, 0.14, 'sawtooth'], [313, 0.03, 'triangle'], [626, 0.012, 'sine']] as const) s.tone({ type, f: ringing(f, D), d, amp: full, g, lp: 1300, vib: [0.5, 8] });
    s.noise({ d, amp: full, g: 0.18, color: 'pink', bp: 950, q: 0.7, trem: [12, 0.6] });
    for (let i = 0; i / 12 < d; i++) {
      const t = i / 12, bad = i % 8 === 5, k = bad ? 0.82 : s.r.range(0.96, 1.04);
      s.modes(t, [[480, 0.035, 0.6], [1130, 0.025, 0.35], [1960, 0.015, 0.2]], { mul: k, g: bad ? 0.5 : 0.2 }); if (bad) s.click(t + 0.012, 2600, 0.3, 0.012);
    }
  },
};
