/** Исполины: рёв, удары по площади, гибель. Всё с длинным хвостом — маленьким такое не звучит. */
import type { StorySound } from '../contracts';
import type { SoundDef } from './catalog';
import { burp } from './sounds-mobs';
import { keyClack } from './sounds-weapons';
import type { Synth, Vowel } from './synth';

type Make = SoundDef['make'];

/** Глотка размером с лифт: две связки вразнобой, низкие форманты, рык с частотой дизеля. */
function giant(s: Synth, t: number, d: number, f0: readonly (readonly [number, number])[], vowels: readonly (readonly [number, Vowel])[], g: number, to: AudioNode, shift = 0.6) {
  const amp: [number, number][] = [[0, 0], [0.08, 0.8], [d * 0.35, 1], [d * 0.72, 0.8], [d, 0]];
  const growl = s.bus({ hp: 190, drive: 3, trem: [27, 0.55], to }), at = (m: number) => f0.map(([x, v]) => [x, v * m] as const);
  s.voice({ t, d, amp, g, f0: at(1), vowels, rough: 0.35, breath: 0.22, shift, vib: [5.3, 35], to: growl });
  s.voice({ t: t + 0.013, d, amp, g: g * 0.7, f0: at(1.012), vowels, rough: 0.5, breath: 0.1, shift: shift * 1.07, vib: [6.1, 50], to: growl });
  s.voice({ t, d, amp, g: g * 0.5, f0: at(1.498), vowels, breath: 0.1, shift: shift * 1.2, vib: [4.4, 30], to });
  s.tone({ t, type: 'triangle', f: at(0.5), d, amp, g: g * 0.16, to });
  // хрип и летящая слюна
  s.noise({ t, d, amp, g: g * 0.4, color: 'pink', bp: [[0, 500], [d * 0.35, 1200], [d, 420]], q: 1.1, trem: [27, 0.8], to });
  s.noise({ t, d, amp, g: g * 0.12, bp: [[0, 2200], [d * 0.4, 3600], [d, 1800]], q: 0.9, trem: [19, 0.6], to });
}
const rubble = (s: Synth, t: number, n: number, span: number, g: number, to?: AudioNode) => {
  for (let i = 0; i < n; i++) {
    const at = t + s.r.next() ** 1.3 * span, k = g * (1.15 - (at - t) / span), f = s.r.range(260, 1500);
    s.click(at, f * 2.4, k * 0.9, 0.022, to); s.modes(at, [[f, 0.06, 0.8], [f * 1.73, 0.04, 0.4]], { g: k * 0.7, to });
  }
};

const bossRoar: Make = (s) => {
  const k = s.r.range(0.95, 1.05), kind = s.variant % 3, b = s.bus({ drive: 2.4, g: 0.8, echo: [0.23, 0.42, 0.34] });
  const f = [92, 108, 80][kind] * k;
  const tune: readonly (readonly [number, number])[] = kind === 1 ? [[0, f * 0.9], [0.25, f * 1.7], [0.7, f * 1.25], [1.2, f * 1.6], [2.2, f * 0.6]] : [[0, f * 0.7], [0.3, f * 1.55], [1.2, f * 1.3], [2.2, f * 0.55]];
  const speech: readonly (readonly (readonly [number, Vowel])[])[] = [
    [[0, 'u'], [0.25, 'o'], [0.6, 'a'], [1.5, 'a'], [2.2, 'u']],
    [[0, 'u'], [0.35, 'u'], [0.5, 'o'], [1, 'a'], [1.25, 'e'], [2.2, 'e']],
    [[0, 'y'], [0.4, 'e'], [0.9, 'a'], [1.6, 'o'], [2.2, 'y']],
  ];
  s.tone({ f: [[0, 34], [0.3, 52], [2, 30]], d: 2.3, amp: [[0, 0], [0.2, 1], [1.6, 0.8], [2.3, 0]], g: 0.16, trem: [11, 0.5] });
  giant(s, 0.02, 2.2, tune, speech[kind], 0.85, b);
  // скрежет железа внутри: всё-таки машина
  s.tone({ t: 0.12, type: 'sawtooth', f: [[0, 340 * k], [0.4, 720 * k], [1.4, 520 * k], [1.9, 180 * k]], d: 1.95, amp: [[0, 0], [0.4, 0.16], [1.5, 0.12], [1.95, 0]], bp: 1500, q: 1.6, fm: { ratio: 1.417, index: [[0, 1.2], [1.9, 2.6]] }, to: b });
  if (kind === 2) burp(s, 1.9, 0.5, 0.7, 0.55, b);
};

const bossHit: Make = (s) => {
  const k = s.r.range(0.9, 1.1), b = s.bus({ drive: 2.4, echo: [0.11, 0.25, 0.2] });
  // по великану стреляют как по цистерне: гулко, с крошкой
  s.click(0, 1900 * k, 0.8, 0.014, b);
  s.tone({ f: [[0, 260 * k], [0.05, 92], [0.24, 58]], d: 0.28, a: 0.001, g: 1.1, to: b });
  s.modes(0, [[147, 0.32, 0.6], [233, 0.26, 0.5], [391, 0.18, 0.4], [672, 0.11, 0.3], [1210, 0.06, 0.2]], { mul: k, to: b });
  rubble(s, 0.03, 5, 0.22, 0.45);
};

const slam: Make = (s) => {
  const k = s.r.range(0.94, 1.06), b = s.bus({ drive: 5, g: 0.9 });
  // пол прогнулся на весь этаж
  s.noise({ d: 0.05, a: 0.0004, g: 1.1, lp: 7000, to: b });
  s.tone({ f: [[0, 170 * k], [0.07, 58], [0.9, 27]], d: 1.05, a: 0.001, g: 0.75, to: b });
  s.tone({ t: 0.01, f: [[0, 88], [0.5, 41]], d: 0.7, a: 0.004, g: 0.7, to: b });
  s.noise({ d: 0.75, g: 1.1, color: 'pink', hp: 60, lp: [[0, 5200], [0.1, 1300], [0.75, 180]], to: b });
  s.modes(0.005, [[96, 0.5, 0.7], [151, 0.36, 0.5], [263, 0.22, 0.35]], { mul: k, to: b });
  rubble(s, 0.06, 15, 0.95, 0.55);
  s.noise({ t: 0.08, d: 1.1, a: 0.1, g: 0.42, color: 'pink', bp: [[0, 900], [1, 260]], q: 0.7 });
  // подпрыгнул весь офис вместе с кружками
  for (let i = 0; i < 6; i++) s.modes(0.13 + s.r.next() * 0.3, [[s.r.range(1900, 4200), 0.07, 0.12], [s.r.range(4400, 6400), 0.04, 0.07]]);
};

const shock: Make = (s) => {
  const k = s.r.range(0.95, 1.06), b = s.bus({ drive: 3 });
  // волна пробегает по полу: «вжжжум» снизу вверх и мимо
  s.tone({ type: 'sawtooth', f: [[0, 62 * k], [0.22, 230 * k], [0.8, 85 * k]], d: 0.86, amp: [[0, 0], [0.04, 1], [0.3, 0.8], [0.86, 0]], g: 0.75, lp: [[0, 700], [0.22, 3600], [0.86, 420]], q: 4, trem: [56, 0.55], to: b });
  s.tone({ f: [[0, 120], [0.08, 54], [0.5, 36]], d: 0.6, g: 1.1, to: b });
  s.noise({ d: 0.85, amp: [[0, 0], [0.2, 1], [0.85, 0]], g: 0.5, color: 'pink', bp: [[0, 420], [0.24, 2500], [0.85, 600]], q: 1.2 });
  for (let i = 0; i < 14; i++) { const t = s.r.next() * 0.65; s.click(t, s.r.range(2600, 8200), s.r.range(0.3, 0.75) * (1 - t), 0.008); }
};

const laser: Make = (s) => {
  const k = s.r.range(0.97, 1.04), b = s.bus({ drive: 2.6 }), d = 1.05;
  // накал, луч, шипение по обоям
  const amp: [number, number][] = [[0, 0], [0.1, 0.5], [0.16, 1], [0.86, 0.9], [d, 0]];
  const f: [number, number][] = [[0, 95 * k], [0.14, 330 * k], [0.2, 262 * k], [0.86, 262 * k], [d, 120 * k]];
  s.tone({ type: 'sawtooth', f, d, amp, g: 0.4, lp: [[0, 900], [0.16, 5600], [d, 1400]], q: 3, fm: { ratio: 2.01, index: [[0, 0.4], [0.16, 2.6], [d, 1]] }, to: b });
  s.tone({ type: 'square', f: f.map(([t, v]) => [t, v * 1.007] as const), d, amp, g: 0.22, lp: 3000, trem: [43, 0.5], to: b });
  s.tone({ f: f.map(([t, v]) => [t, v * 8] as const), d, amp, g: 0.12, vib: [27, 30], to: b });
  s.noise({ d, amp, g: 0.26, bp: 5200, q: 0.8, trem: [61, 0.7] });
  s.noise({ t: 0.16, d: 0.06, a: 0.0005, g: 0.9, hp: 1800, to: b });
  for (let i = 0; i < 9; i++) s.click(0.2 + s.r.next() * 0.65, s.r.range(3200, 7600), 0.3, 0.01);
};

const bossDie: Make = (s) => {
  const k = s.r.range(0.96, 1.04), b = s.bus({ drive: 3.4, g: 0.85, echo: [0.27, 0.42, 0.32] }), fall = 3.05;
  // последний рёв сдувается и превращается в писк
  giant(s, 0, 2.5, [[0, 120 * k], [0.25, 172 * k], [1.2, 104 * k], [2.5, 42 * k]], [[0, 'a'], [0.8, 'o'], [1.6, 'u'], [2.5, 'u']], 0.75, b);
  // внутри рвётся одно за другим
  for (const [t, g, f] of [[0.05, 0.9, 1.1], [0.55, 0.65, 1.35], [0.95, 0.7, 0.95], [1.4, 0.6, 1.5], [1.85, 0.8, 0.85]] as const) {
    s.tone({ t, f: [[0, 220 * f], [0.06, 72 * f], [0.4, 32]], d: 0.4, a: 0.001, g: 0.7 * g, to: b });
    s.noise({ t, d: 0.45, g: 0.85 * g, color: 'pink', hp: 60, lp: [[0, 7000], [0.1, 1500 * f], [0.45, 180]], to: b }); rubble(s, t + 0.05, 4, 0.4, 0.4 * g);
  }
  // свист падения и туша об пол
  s.tone({ t: 2, f: [[0, 1900 * k], [1.02, 260 * k]], d: 1.04, amp: [[0, 0], [0.1, 0.3], [0.9, 0.34], [1.04, 0]], vib: [7, 40] });
  s.noise({ t: fall, d: 0.06, a: 0.0004, g: 1.3, lp: 9000, to: b });
  s.tone({ t: fall, f: [[0, 190], [0.08, 54], [1.2, 24]], d: 1.35, a: 0.001, g: 1.1, to: b });
  s.noise({ t: fall, d: 1.3, g: 1.1, color: 'brown', hp: 40, lp: [[0, 3200], [0.16, 900], [1.3, 110]], to: b });
  rubble(s, fall + 0.08, 16, 1.2, 0.5);
  // премия посыпалась; последним отваливается колпачок
  for (let i = 0; i < 22; i++) s.modes(fall + 0.45 + s.r.next() ** 1.2 * 1.25, [[s.r.range(2700, 5200), 0.13, 0.17], [s.r.range(5300, 7800), 0.08, 0.1]]);
  keyClack(s, fall + 1.8, 0.4, 0.6);
};

export const BOSS_SOUNDS = {
  bossRoar: { dur: 3.3, db: -8, ref: 24, vars: 3, jitter: 0.02, make: bossRoar },
  bossHit: { dur: 0.75, db: -14, ref: 13, gap: 0.045, make: bossHit },
  bossDie: { dur: 5.4, db: -7.5, ref: 28, vars: 1, jitter: 0, make: bossDie },
  slam: { dur: 1.5, db: -8, ref: 15, vars: 3, gap: 0.05, make: slam },
  shock: { dur: 1, db: -10.5, ref: 10, vars: 3, gap: 0.04, make: shock },
  laser: { dur: 1.15, db: -13, ref: 8, vars: 2, gap: 0.08, make: laser },
} satisfies Partial<Record<StorySound, SoundDef>>;
