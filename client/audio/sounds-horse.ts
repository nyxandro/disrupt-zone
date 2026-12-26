/** Голос Дариолета: выстрел с «иг!», ржание и фырканье. Лошадь — свист горла поверх низкого голоса, оба дрожат от одной трели. */
import type { SoundId } from '../contracts';
import type { SoundDef } from './catalog';
import type { Synth } from './synth';

type Line = readonly (readonly [number, number])[];
interface Cry {
  t: number; d: number;
  /** Высота свиста и низкого голоса, Гц; громкость, 0..1; всё — ломаные от начала крика. */
  pitch: Line; throat: Line; loud: Line;
  /** Глубина трели, 0..1, и её скорость в начале и в конце, Гц. */
  shake: Line; rate: readonly [number, number];
  /** Рот: две резонансные полости, Гц. «И» — широко расставлены, «го» — сошлись внизу. */
  mouth: readonly [Line, Line];
  breath: number; g: number;
}

const at = (l: Line, x: number): number => {
  let i = 1;
  while (i < l.length - 1 && l[i][0] < x) i++;
  const [x0, y0] = l[i - 1], [x1, y1] = l[i], k = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  return y0 + (y1 - y0) * k;
};
const shift = (l: Line, t: number): Line => l.map(([x, v]) => [x + t, v] as const);
/** Точек трели на секунду: меньше — и дрожь станет угловатой. */
const FINE = 150;

function cry(s: Synth, c: Cry): void {
  const n = Math.max(8, Math.round(c.d * FINE)), dt = c.d / n;
  const high: [number, number][] = [], low: [number, number][] = [], amp: [number, number][] = [];
  let ph = s.r.range(-0.6, 0.6), drift = 0;
  for (let i = 0; i <= n; i++) {
    const x = i * dt;
    // Перекошенная синусоида: вверх рывком, вниз сползая, — так дрожит гортань, а не генератор
    const w = Math.sin(ph + 0.6 * Math.sin(ph)), deep = at(c.shake, x);
    drift += (s.r.range(-1, 1) - drift) * 0.35;
    high.push([x, at(c.pitch, x) * (1 + deep * 0.42 * w + drift * 0.012)]);
    low.push([x, at(c.throat, x) * (1 + deep * 0.3 * w + drift * 0.03)]);
    amp.push([x, at(c.loud, x) * (1 - Math.min(0.94, deep * 1.5) * (0.5 - 0.5 * w))]);
    ph += Math.PI * 2 * (c.rate[0] + (c.rate[1] - c.rate[0]) * (i / n)) * dt * (1 + drift * 0.12);
  }
  amp.push([c.d + 0.012, 0]);
  const d = c.d + 0.015, { t } = c, out = s.bus({ drive: 3.4, g: c.g }), skull = s.ctx.createGain();
  // Череп: два подвижных резонанса рта, нос и воздух
  c.mouth.forEach((l, i) => skull.connect(s.bus({ bp: shift(l, t), q: [1.5, 2.2][i], g: [1.1, 1.3][i], to: out })));
  skull.connect(s.bus({ bp: 5000, q: 1.1, g: 1.1, to: out })); skull.connect(s.bus({ lp: 800, g: 0.42, to: out }));
  // Свист не чистый: низкий голос раскачивает его и вешает по бокам призвуки — отсюда надтреснутость, без которой выходит флейта
  s.tone({ t, d, type: 'sawtooth', f: high, amp, g: 0.75, fm: { ratio: 0.121, index: [[0, 0.03], [c.d * 0.3, 0.1], [c.d, 0.22]] }, to: skull });
  s.tone({ t, d, type: 'square', f: high, amp, g: 0.12, lp: 5200, to: out });
  s.tone({ t, d, type: 'sawtooth', f: low, amp, g: 1.6, vib: [67, 45], to: skull });
  s.noise({ t, d, amp, g: c.breath, bp: high.map(([x, v]) => [x, v * 1.25] as const), q: 0.7, to: skull });
  s.noise({ t, d, amp, g: c.breath * 0.4, hp: 3800, to: out });
}

/** «И-и-и-и-го-го-го»: взвилась, задрожала, сползла вниз и дохихикала. */
const neigh: SoundDef['make'] = (s) => {
  const k = [1, 1.12, 0.93, 1.05][s.variant % 4] * s.r.range(0.98, 1.02), d = [1.08, 0.98, 1.12, 1.03][s.variant % 4], u = d / 1.1;
  const x = (l: Line, m = 1): Line => l.map(([a, v]) => [a * u, v * m] as const);
  const e = s.bus({ echo: [0.031, 0.2, 0.16] });
  s.noise({ d: 0.09, amp: [[0, 0], [0.05, 0.25], [0.09, 0]], bp: 2600, q: 0.8, to: e });
  cry(s, {
    t: 0.02, d,
    pitch: x([[0, 1150], [0.05, 1950], [0.13, 2400], [0.3, 2260], [0.52, 1900], [0.74, 1470], [0.92, 1120], [1.1, 820]], k),
    throat: x([[0, 210], [0.12, 330], [0.45, 290], [0.8, 215], [1.1, 150]], k),
    loud: x([[0, 0], [0.03, 0.5], [0.1, 1], [0.5, 0.95], [0.8, 0.78], [1, 0.55], [1.1, 0.15]]),
    shake: x([[0, 0], [0.12, 0.1], [0.3, 0.34], [0.6, 0.5], [0.9, 0.66], [1.1, 0.7]]), rate: [12, 9.2],
    mouth: [x([[0, 1100], [0.12, 1900], [0.5, 1500], [0.75, 900], [1.1, 620]]), x([[0, 2300], [0.12, 3300], [0.5, 2900], [0.75, 1900], [1.1, 1300]])],
    breath: 0.55, g: 1,
  });
  // Выдох вдогонку
  s.noise({ t: d * 0.86, d: 0.24, amp: [[0, 0], [0.07, 0.24], [0.24, 0]], color: 'pink', bp: [[0, 1300], [0.24, 600]], q: 0.8, trem: [24, 0.7] });
};

/** Губы хлопают на выдохе: шлепки всё реже и ленивее. */
const snort: SoundDef['make'] = (s) => {
  const k = s.r.range(0.9, 1.12), b = s.bus({ drive: 1.8 });
  s.noise({ d: 0.42, amp: [[0, 0], [0.03, 0.55], [0.16, 0.42], [0.42, 0]], color: 'pink', bp: [[0, 1700 * k], [0.12, 1150 * k], [0.42, 620 * k]], q: 0.7, to: b });
  s.noise({ d: 0.2, amp: [[0, 0], [0.025, 0.2], [0.2, 0]], hp: 3200 });
  let t = 0.018, gap = 0.031;
  for (let i = 0; t < 0.4; i++) {
    const env = Math.min(1, 0.55 + i * 0.25) * (1 - (t / 0.44) ** 2), g = env * s.r.range(0.75, 1.1), f = k * s.r.range(0.88, 1.14);
    s.noise({ t, d: gap * 0.95, a: 0.0025, g: 1.5 * g, color: 'pink', bp: [[0, 760 * f], [gap, 330 * f]], q: 1.1, to: b });
    s.noise({ t, d: 0.012, a: 0.0008, g: 0.4 * g, bp: 2300 * f, q: 1, to: b });
    s.tone({ t, f: [[0, 175 * f], [gap * 0.8, 82 * f]], d: gap * 0.95, a: 0.002, g: 0.62 * g, to: b });
    t += gap * s.r.range(0.93, 1.07); gap *= 1.055;
  }
};

/** Тяжёлый пистолет: сухой удар, проваливающийся низ, лязг затвора, раскат — и лошадь вскрикивает, едва стихает удар. */
const shotHorse: SoundDef['make'] = (s) => {
  const k = s.r.range(0.95, 1.05), b = s.bus({ drive: 3, g: 1.15 });
  s.noise({ d: 0.03, a: 0.0003, g: 1.3, hp: 1500, lp: 12000, to: b }); s.noise({ d: 0.022, a: 0.0002, g: 1.1, bp: 2900 * k, q: 0.6 });
  s.tone({ type: 'triangle', f: [[0, 520 * k], [0.018, 190 * k], [0.09, 78], [0.4, 41]], d: 0.46, a: 0.0006, g: 1.35, to: b });
  s.noise({ d: 0.24, g: 1.05, color: 'pink', lp: [[0, 8500], [0.035, 2300], [0.24, 320]], to: b });
  s.modes(0.001, [[238, 0.13, 0.5], [415, 0.08, 0.35], [890, 0.04, 0.25]], { mul: k, to: b });
  // раскат по залу
  const hall = s.bus({ echo: [0.083, 0.42, 0.5] });
  s.noise({ t: 0.03, d: 1.05, a: 0.03, g: 1.5, color: 'brown', lp: [[0, 1700], [0.9, 190]], to: hall });
  s.noise({ t: 0.04, d: 0.8, a: 0.02, g: 0.55, color: 'pink', bp: [[0, 1500], [0.7, 380]], q: 0.6, to: hall });
  // затвор: назад и вперёд
  for (const [t, f, g] of [[0.052, 2900, 1], [0.104, 2150, 1.2]] as const) { s.click(t, f * k, g, 0.013); s.modes(t, [[1240, 0.05, 0.2], [2070, 0.04, 0.16], [3480, 0.028, 0.1]], { mul: k * (f / 2500), g: g * 1.2 }); }
  const h = k * [1, 1.1, 0.94, 1.17][s.variant % 4];
  cry(s, {
    t: 0.068, d: 0.125,
    pitch: [[0, 1300 * h], [0.03, 2350 * h], [0.075, 2500 * h], [0.125, 1750 * h]], throat: [[0, 260 * h], [0.05, 390 * h], [0.125, 280 * h]],
    loud: [[0, 0.1], [0.018, 1], [0.09, 0.95], [0.125, 0.5]], shake: [[0, 0], [0.05, 0.12], [0.125, 0.3]], rate: [17, 15],
    mouth: [[[0, 1300], [0.125, 2000]], [[0, 2700], [0.125, 3300]]], breath: 0.45, g: 0.4,
  });
  // «г!» — смычка
  s.click(0.197, 1500 * h, 0.4, 0.014); s.tone({ t: 0.197, f: [[0, 310 * h], [0.03, 180 * h]], d: 0.04, g: 0.3 });
};

export const HORSE_SOUNDS = {
  shot6: { dur: 1.35, db: -9.5, ref: 7, make: shotHorse },
  neigh: { dur: 1.7, db: -13.5, ref: 5, jitter: 0.02, make: neigh },
  snort: { dur: 0.6, db: -17, ref: 2.6, make: snort },
} satisfies Partial<Record<SoundId, SoundDef>>;
