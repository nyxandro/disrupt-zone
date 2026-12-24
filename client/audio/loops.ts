/** Длящиеся звуки. Кольца сшиваются в render.ts, здесь только содержимое. */
import type { LoopId } from '../contracts';
import { jet, machine, ride, wind } from './loops-gear';
import { factory, dust } from './places';
import { cables, cloud, core, hr, slop, train, vc } from './places-story';
import { TAIL, type LoopDef } from './render';
import { keyClack } from './sounds-weapons';

const water: LoopDef = {
  dur: 2.4, db: -15.5, ref: 3.2, channels: 1,
  make(s) {
    const d = this.dur + TAIL, full = [[0, 1], [d, 1]] as const;
    // напор из шланга: широкое шипение, гул бутыли, частые крупные пузыри
    s.noise({ d, amp: full, g: 0.5, color: 'pink', bp: 1700, q: 0.45, trem: [13, 0.25] });
    s.noise({ d, amp: full, g: 0.2, hp: 4200, trem: [9, 0.3] });
    s.noise({ d, amp: full, g: 0.55, color: 'brown', bp: 260, q: 1.1, trem: [6.7, 0.5] });
    for (let t = 0; t < d; t += s.r.range(0.012, 0.045)) s.drop(t, s.r.range(300, 1150), s.r.range(0.05, 0.17), s.r.range(0.03, 0.07), s.r.range(1.3, 2));
  },
};

const pee: LoopDef = {
  dur: 2.8, db: -16.5, ref: 2.6, channels: 1,
  make(s) {
    const d = this.dur + TAIL;
    // тонкая струйка: узкая полоса повыше, напор гуляет, капли звонкие
    const flow: [number, number][] = [];
    for (let t = 0; t <= d + 0.01; t += d / 14) flow.push([t, s.r.range(0.7, 1)]);
    s.noise({ d, amp: flow, g: 0.42, bp: 3100, q: 1.3, trem: [17, 0.35] });
    s.noise({ d, amp: flow, g: 0.3, color: 'pink', bp: 1150, q: 2, trem: [11, 0.4] });
    for (let t = 0; t < d; t += s.r.range(0.018, 0.06)) s.drop(t, s.r.range(1100, 2900), s.r.range(0.05, 0.16), s.r.range(0.015, 0.04), s.r.range(1.2, 1.7));
    for (let t = 0; t < d; t += s.r.range(0.1, 0.24)) s.drop(t, s.r.range(480, 760), 0.14, 0.05, 1.8);
  },
};

const token: LoopDef = {
  dur: 1.2, db: -23, ref: 3, channels: 1,
  make(s) {
    const d = this.dur + TAIL, full = [[0, 1], [d, 1]] as const;
    // мотор счётчика купюр: храповик и шелест банкнот
    s.tone({ type: 'sawtooth', f: 95, d, amp: full, g: 0.07, lp: 900, vib: [5, 25] });
    s.tone({ type: 'triangle', f: 1140, d, amp: full, g: 0.03, vib: [7.5, 35] });
    s.noise({ d, amp: full, g: 0.5, color: 'pink', bp: 2300, q: 0.9, trem: [30, 1] });
    for (let t = 0; t < d; t += 1 / 30) s.click(t, s.r.range(2400, 3300), 0.3, 0.007);
    for (let t = 0.05; t < d; t += s.r.range(0.09, 0.2)) s.modes(t, [[s.r.range(3300, 5200), 0.08, 1], [s.r.range(6000, 7600), 0.05, 0.5]], { g: 0.2 });
  },
};

const office: LoopDef = {
  dur: 14, db: -25, ref: 6, channels: 2,
  make(s) {
    const d = this.dur + TAIL, full = [[0, 1], [d, 1]] as const;
    const side = (pan: number) => {
      const p = s.ctx.createStereoPanner(); p.pan.value = pan; p.connect(s.out); return p;
    };
    const L = side(-0.7), R = side(0.7), l = side(-0.3), r = side(0.35);
    // вентиляция и трансформаторы ламп
    s.noise({ d, amp: full, g: 0.14, color: 'brown', lp: 420, to: L }); s.noise({ d, amp: full, g: 0.14, color: 'brown', lp: 380, to: R });
    s.noise({ d, amp: full, g: 0.012, bp: 2600, q: 0.6 });
    s.tone({ f: 100, d, amp: full, g: 0.02 }); s.tone({ f: 200, d, amp: full, g: 0.008, vib: [0.3, 6] });
    // кто-то всё ещё работает
    for (const [to, g] of [[l, 0.2], [R, 0.13]] as const)
      for (let t = s.r.range(0, 0.6); t < d - 0.4;) {
        const n = s.r.int(4, 13);
        for (let i = 0; i < n && t < d - 0.4; i++) { s.click(t, s.r.range(2100, 3600), g, 0.012, to); s.modes(t, [[s.r.range(700, 1100), 0.025, 0.5]], { g, to }); t += s.r.range(0.07, 0.2); }
        t += s.r.range(0.5, 1.8);
      }
    // бубнёж из переговорки: слов не разобрать, но дедлайн слышно
    const wall = s.bus({ lp: 620, g: 0.32, to: L });
    for (let t = 1; t < d - 3;) {
      const f = s.r.pick([115, 145, 190]);
      for (let i = 0, n = s.r.int(4, 9); i < n; i++) { const len = s.r.range(0.1, 0.24); s.voice({ t, d: len, a: 0.03, f0: [[0, f * s.r.range(0.95, 1.2)], [len, f * 0.93]], vowels: [[0, s.r.pick(['a', 'o', 'e', 'i', 'u'] as const)], [len, 'y']], g: 0.5, to: wall }); t += len * 1.05; }
      t += s.r.range(0.6, 1.7);
    }
    // далёкий телефон, на который никто не ответит
    const far = s.bus({ lp: 1500, echo: [0.19, 0.3, 0.4], to: r });
    for (const t0 of [4.2, 6.6]) for (let i = 0; i < 9; i++) s.tone({ t: t0 + i * 0.075, f: i % 2 ? 860 : 1020, d: 0.08, a: 0.006, g: 0.045, to: far });
    // принтер жуёт бумагу
    for (let i = 0; i < 6; i++) s.noise({ t: 9.6 + i * 0.36, d: 0.27, amp: [[0, 0], [0.05, 1], [0.22, 0.7], [0.27, 0]], g: 0.05, bp: [[0, 700], [0.27, 980]], q: 3, trem: [41, 0.6], to: R });
    keyClack(s, 11.95, 0.05, 0.6);
  },
};

export const LOOPS: Record<LoopId, LoopDef> = {
  water, pee, token, office, factory, dust,
  jet, ride, wind, machine,
  'story:hr': hr, 'story:cables': cables, 'story:slop': slop, 'story:train': train, 'story:vc': vc, 'story:cloud': cloud, 'story:core': core,
};
export const ARENA_LOOPS: readonly LoopId[] = ['water', 'pee', 'token', 'office', 'factory', 'dust'];
/** Петли, без которых прохождению не обойтись; фон уровня готовится отдельно. */
export const STORY_LOOPS: readonly LoopId[] = ['machine', 'jet', 'ride', 'wind'];
