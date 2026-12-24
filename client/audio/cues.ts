/** Позывные: короткий звук перед репликой, по которому персонажа узнают, даже если голос в системе один на всех. */
import type { SpeakerKey } from '../../shared/story/speakers';
import type { Recipe } from './render';

/** lead — через сколько секунд после позывного начинать говорить. */
export interface Cue extends Recipe { db: number; lead: number }

export const CUES: Record<SpeakerKey, Cue> = {
  // скрепку согнули и отпустили
  clip: { dur: 0.5, db: -19, lead: 0.16, make: (s) => { s.tone({ type: 'triangle', f: [[0, 620], [0.05, 1180], [0.35, 940]], d: 0.36, a: 0.002, g: 0.7, vib: [31, 330] }); s.modes(0, [[2640, 0.2, 0.35], [4310, 0.12, 0.2]]); s.click(0, 3600, 0.5, 0.008); } },
  // «внимание, говорит директор»: перезвон вокзала, только на полтона мимо
  director: { dur: 1.3, db: -18, lead: 0.62, make: (s) => { const e = s.bus({ hp: 300, lp: 3400, drive: 1.8, echo: [0.21, 0.38, 0.4] }); s.click(0, 1500, 0.6, 0.02, e); s.noise({ d: 0.7, amp: [[0, 0], [0.02, 1], [0.6, 0.8], [0.7, 0]], g: 0.05, bp: 1900, q: 0.6, to: e }); [[0.05, 622], [0.24, 466], [0.43, 330]].forEach(([t, f]) => s.tone({ t, f, d: 0.6, a: 0.004, g: 0.5, fm: { ratio: 2, index: [[0, 0.8], [0.3, 0.1]] }, to: e })); } },
  hr: { dur: 1.1, db: -20, lead: 0.4, make: (s) => { const e = s.bus({ echo: [0.12, 0.3, 0.3] }); for (const [t, f] of [[0, 1568], [0.17, 1244.5]] as const) { s.tone({ t, f, d: 0.6, a: 0.003, g: 0.6, fm: { ratio: 3, index: [[0, 1], [0.12, 0.1]] }, to: e }); s.modes(t, [[f * 2.7, 0.2, 0.15]], { to: e }); } } },
  legacy: { dur: 0.8, db: -19, lead: 0.42, make: (s) => { for (const [t0, n, f] of [[0, 4, 128], [0.12, 6, 164], [0.3, 3, 110]] as const) for (let i = 0; i < n; i++) { s.tone({ t: t0 + i * 0.021, type: 'square', f, d: 0.019, a: 0.001, hold: 0.013, g: 0.5, lp: 1700 }); s.click(t0 + i * 0.021, 1200, 0.4, 0.006); } s.tone({ t: 0.02, type: 'sawtooth', f: [[0, 60], [0.4, 170]], d: 0.45, a: 0.1, g: 0.2, lp: 700 }); } },
  // шесть щелчков пальцами
  hand: { dur: 0.7, db: -19, lead: 0.44, make: (s) => { for (let i = 0; i < 6; i++) { const t = i * 0.065, k = 1 + i * 0.09; s.noise({ t, d: 0.035, a: 0.0005, g: 0.9, bp: 1650 * k, q: 2.2 }); s.modes(t, [[1180 * k, 0.045, 0.6], [2380 * k, 0.03, 0.3]]); } } },
  deadline: { dur: 1, db: -18, lead: 0.36, make: (s) => { for (const t of [0, 0.15]) s.modes(t, [[1320, 0.45, 0.7], [2110, 0.35, 0.5], [3580, 0.2, 0.3]]); s.noise({ t: 0.26, d: 0.3, a: 0.01, g: 0.7, color: 'pink', bp: [[0, 900], [0.3, 2600]], q: 0.7 }); } },
  bull: { dur: 0.9, db: -17, lead: 0.5, make: (s) => { for (const [t, d] of [[0, 0.16], [0.2, 0.3]] as const) { s.noise({ t, d, a: 0.02, g: 0.9, color: 'pink', bp: [[0, 520], [d, 300]], q: 1.4, trem: [31, 0.7] }); s.tone({ t, type: 'sawtooth', f: [[0, 74], [d, 58]], d, a: 0.02, g: 0.4, lp: 520 }); } } },
  // кит вздохнул, касса звякнула
  bill: { dur: 1.7, db: -18, lead: 0.75, make: (s) => { const e = s.bus({ echo: [0.33, 0.4, 0.4] }); s.tone({ f: [[0, 130], [0.3, 262], [0.8, 165]], d: 0.85, amp: [[0, 0], [0.2, 1], [0.6, 0.7], [0.85, 0]], g: 0.8, vib: [5, 50], to: e }); s.modes(0.62, [[2093, 0.4, 0.3], [3322, 0.25, 0.2], [5230, 0.15, 0.12]], { to: e }); } },
};
