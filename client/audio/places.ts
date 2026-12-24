/** Фоновый гул арен. Далёкий и ровный: он идёт весь бой и не должен спорить с шагами и выстрелами. */
import { TAIL, type LoopDef } from './render';
import type { Synth } from './synth';

export const FULL = (d: number) => [[0, 1], [d, 1]] as const;
export const side = (s: Synth, pan: number): AudioNode => {
  const p = s.ctx.createStereoPanner();
  p.pan.value = pan; p.connect(s.out);
  return p;
};
/**
 * Частота, которая за оборот кольца сдвигается ровно на четверть периода: на шве старый и новый тон
 * складываются под прямым углом, и громкость не прыгает.
 */
export const ringing = (f: number, dur: number) => (Math.round(f * dur) + 0.25) / dur;
/** Медленная волна громкости, которая к концу кольца возвращается в начало. waves — [число волн за кольцо, глубина, фаза]. */
export function swell(dur: number, base: number, waves: readonly (readonly [number, number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  for (let t = 0; t <= dur + TAIL + 0.01; t += 0.1) {
    let v = base;
    for (const [n, k, ph] of waves) v += k * Math.sin((t / dur) * n * Math.PI * 2 + ph);
    out.push([t, Math.max(0, v)]);
  }
  return out;
}

export const factory: LoopDef = {
  dur: 16, db: -22.5, ref: 6, channels: 2,
  make(s) {
    const D = this.dur, d = D + TAIL, full = FULL(d);
    const L = side(s, -0.75), R = side(s, 0.75), l = side(s, -0.35), r = side(s, 0.4);

    // Корпус: низкий воздух огромного зала и вентиляция под крышей.
    s.noise({ d, amp: swell(D, 1, [[2, 0.12, 0], [3, 0.08, 1]]), g: 0.24, color: 'brown', lp: 240, to: L });
    s.noise({ d, amp: swell(D, 1, [[2, 0.12, 2.4], [5, 0.06, 0]]), g: 0.24, color: 'brown', lp: 210, to: R });
    s.noise({ d, amp: full, g: 0.03, color: 'pink', bp: 900, q: 0.5 });
    // Приводы: пара близких тонов медленно бьётся.
    for (const [f, g, to] of [[49, 0.05, l], [49.4, 0.04, r], [98, 0.022, r], [147.2, 0.01, l], [294, 0.004, r]] as const) s.tone({ f: ringing(f, D), d, amp: full, g, to });

    // Лента: шелест резины и ролик на стыке, дважды в секунду.
    s.noise({ d, amp: full, g: 0.05, color: 'pink', bp: 480, q: 0.9, trem: [2, 0.45], to: r });
    const belt = s.bus({ lp: 1500, g: 3, to: r });
    for (let t = 0.1; t < d; t += 0.5) for (const [dt, k] of [[0, 1], [0.085, 0.6]] as const) {
      s.modes(t + dt, [[205, 0.05, 1], [430, 0.035, 0.45], [910, 0.02, 0.2]], { g: 0.04 * k, mul: s.r.range(0.97, 1.03), to: belt });
      s.noise({ t: t + dt, d: 0.03, a: 0.002, g: 0.035 * k, bp: 700, q: 1.2, to: belt });
    }

    // Прессы за стеной: ближний раз в четыре секунды, дальний отвечает ему в паузу.
    const near = s.bus({ lp: 620, echo: [0.23, 0.36, 0.42], to: l }), away = s.bus({ lp: 380, echo: [0.31, 0.4, 0.5], to: R });
    for (let t = 0.6; t < D; t += 4) {
      s.noise({ t: t - 0.42, d: 0.42, amp: [[0, 0], [0.36, 1], [0.42, 0]], g: 0.05, color: 'pink', bp: [[0, 260], [0.42, 520]], q: 2, to: near });
      for (const [at, k, to] of [[t, 0.8, near], [t + 2, 0.55, away]] as const) {
        s.tone({ t: at, f: [[0, 84], [0.09, 47], [0.5, 40]], d: 0.55, a: 0.006, g: 0.42 * k, to });
        s.noise({ t: at, d: 0.16, a: 0.003, g: 0.5 * k, color: 'brown', lp: 420, to });
        s.modes(at + 0.012, [[173, 0.5, 0.5], [268, 0.38, 0.32], [421, 0.26, 0.2], [587, 0.16, 0.1]], { g: 0.13 * k, to });
      }
    }

    // Руки роботов: короткие плавные подвывания с остановкой.
    const servo = s.bus({ lp: 1700, echo: [0.17, 0.28, 0.35] });
    for (const [t0, pan, f] of [[1.5, -0.6, 310], [5.3, 0.7, 250], [7.35, -0.2, 380], [10.6, 0.5, 290], [13.3, -0.7, 340]] as const) {
      const to = s.ctx.createStereoPanner(); to.pan.value = pan; to.connect(servo);
      let t = t0, from: number = f;
      for (let i = 0, n = s.r.int(2, 3); i < n; i++) {
        const len = s.r.range(0.22, 0.5), next = f * s.r.pick([0.72, 1.28, 1.5, 0.85]);
        const amp = [[0, 0], [0.05, 1], [len - 0.07, 0.85], [len, 0]] as const, glide = [[0, from * 0.7], [len * 0.35, next], [len, next * 0.8]] as const;
        s.tone({ t, f: glide, type: 'triangle', d: len, amp, g: 0.03, vib: [23, 14], to });
        s.tone({ t, f: glide.map(([x, v]) => [x, v * 3.02] as const), d: len, amp, g: 0.008, to });
        s.click(t + len, 1300, 0.05, 0.014, to);
        from = next; t += len + s.r.range(0.06, 0.18);
      }
    }

    // Пневматика: клапан стравил воздух.
    const air = s.bus({ lp: 5200, echo: [0.13, 0.25, 0.3] });
    for (const [t, len, pan, g] of [[3.15, 0.5, 0.6, 0.05], [9.2, 0.7, -0.65, 0.042], [9.98, 0.28, -0.6, 0.03], [14.9, 0.42, 0.2, 0.032]] as const) {
      const to = s.ctx.createStereoPanner(); to.pan.value = pan; to.connect(air);
      s.noise({ t, d: len, amp: [[0, 0], [0.012, 1], [len * 0.3, 0.55], [len, 0]], g, bp: [[0, 3600], [len, 2300]], q: 0.7, to });
    }
  },
};

export const dust: LoopDef = {
  dur: 20, db: -24, ref: 6, channels: 2,
  make(s) {
    const D = this.dur, d = D + TAIL, full = FULL(d);
    const L = side(s, -0.8), R = side(s, 0.8), l = side(s, -0.45), r = side(s, 0.5);

    // Ветер: порывы гуляют слева направо, над крышами чуть подсвистывает.
    const gustL = swell(D, 0.6, [[2, 0.26, 0], [3, 0.16, 1.1], [7, 0.06, 0]]), gustR = swell(D, 0.6, [[2, 0.26, -1.3], [3, 0.16, 0.2], [5, 0.07, 2]]);
    for (const [amp, to, f] of [[gustL, L, 330], [gustR, R, 380]] as const) {
      s.noise({ d, amp, g: 0.23, color: 'pink', bp: f, q: 0.6, to });
      s.noise({ d, amp: amp.map(([t, v]) => [t, v * v] as const), g: 0.085, color: 'pink', bp: amp.map(([t, v]) => [t, 620 + v * 420] as const), q: 5, to });
      // Песок по камню.
      s.noise({ d, amp: amp.map(([t, v]) => [t, v ** 3] as const), g: 0.03, hp: 3800, lp: 8200, to });
    }
    s.noise({ d, amp: full, g: 0.12, color: 'brown', lp: 160 });
    for (let t = 0.1; t < D; t += s.r.range(0.05, 0.4)) s.click(t, s.r.range(3200, 6400), s.r.range(0.01, 0.035), 0.008, s.r.chance(0.5) ? l : r);

    // Дизель за два квартала питает дата-центр: вспышки цилиндров и гул кожуха.
    const gen = s.bus({ lp: 260, g: 1, to: l });
    s.tone({ f: ringing(41, D), type: 'sawtooth', d, amp: swell(D, 1, [[4, 0.1, 0]]), g: 0.05, trem: [10.25, 0.4], to: gen });
    s.noise({ d, amp: full, g: 0.1, color: 'brown', bp: 120, q: 1, trem: [20.5, 0.7], to: gen });

    // Цикады: заводятся, трещат и смолкают.
    const heat = s.bus({ lp: 6500, g: 1 });
    for (const [t, len, f, pan, g] of [[2.6, 2.7, 4700, 0.7, 0.24], [3.5, 1.9, 5300, 0.35, 0.13], [12.1, 3.1, 4900, -0.65, 0.2]] as const) {
      const to = s.ctx.createStereoPanner(); to.pan.value = pan; to.connect(heat);
      const amp = [[0, 0], [len * 0.3, 0.8], [len * 0.7, 1], [len, 0]] as const;
      s.noise({ t, d: len, amp, g, bp: f, q: 14, trem: [31, 0.95], to });
      s.noise({ t, d: len, amp, g: g * 0.5, bp: f * 1.31, q: 18, trem: [31, 0.95], to });
    }

    // Курица во дворе: бормочет, а раз за круг возмущается.
    const yard = s.bus({ hp: 380, lp: 3000, echo: [0.11, 0.24, 0.3] });
    const cluck = (t: number, f: number, len: number, g: number, to: AudioNode, up = 1.25) => {
      s.voice({ t, d: len, a: 0.008, f0: [[0, f], [len * 0.35, f * up], [len, f * 0.72]], vowels: [[0, 'u'], [len * 0.4, 'o'], [len, 'u']], shift: 1.75, breath: 0.3, rough: 0.5, g, to });
      s.click(t, 1900, g * 0.35, 0.01, to);
    };
    for (const [t0, pan, n, cry] of [[1.2, 0.55, 3, false], [6.4, -0.5, 4, true], [10.7, 0.3, 2, false], [15.9, -0.7, 3, false]] as const) {
      const to = s.ctx.createStereoPanner(); to.pan.value = pan; to.connect(yard);
      let t = t0;
      for (let i = 0; i < n; i++) { cluck(t, s.r.range(300, 370), s.r.range(0.07, 0.1), 0.42, to); t += s.r.range(0.17, 0.34); }
      if (cry) { cluck(t, 390, 0.1, 0.4, to); cluck(t + 0.17, 420, 0.42, 0.42, to, 1.7); }
    }
  },
};
