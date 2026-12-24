/** Как отзываются стены: у каждого уровня своё помещение, у дедматча — офис. */
import type { LevelKey } from '../../shared/maps/types';
import { officeImpulse } from './render';
import { Rng } from './synth';

/** len — хвост, с; decay — как быстро гаснет; dark — как быстро глохнет верх; pre — задержка до первых стен, с; wet — сколько отзвука слышно. */
interface Room { len: number; decay: number; dark: number; pre: number; wet: number; echoes: readonly (readonly [ms: number, gain: number])[] }
const ROOMS: Record<LevelKey, Room> = {
  hr: { len: 1, decay: 6.4, dark: 4.5, pre: 0.012, wet: 0.5, echoes: [[17, 0.6], [29, -0.45], [47, 0.35], [71, -0.22]] },
  cables: { len: 2.8, decay: 2, dark: 1.8, pre: 0.045, wet: 0.6, echoes: [[93, 0.4], [187, -0.3], [320, 0.24], [510, 0.18]] },
  slop: { len: 1.2, decay: 4.6, dark: 5, pre: 0.02, wet: 0.36, echoes: [[31, 0.3], [53, 0.26], [89, -0.22], [127, 0.16]] },
  train: { len: 0.6, decay: 9, dark: 9, pre: 0.006, wet: 0.26, echoes: [[11, 0.5], [160, 0.12]] },
  vc: { len: 1.7, decay: 3.6, dark: 3, pre: 0.02, wet: 0.5, echoes: [[23, 0.5], [41, -0.42], [67, 0.34], [103, -0.24]] },
  cloud: { len: 2, decay: 2.7, dark: 3.4, pre: 0.09, wet: 0.24, echoes: [[210, 0.4], [430, 0.24]] },
  core: { len: 3.2, decay: 1.7, dark: 1.3, pre: 0.06, wet: 0.6, echoes: [[120, 0.36], [260, -0.3], [540, 0.22]] },
};
const OFFICE_WET = 0.55;

export function room(level: LevelKey | null, rate: number): { buffer: AudioBuffer; wet: number } {
  if (!level) return { buffer: officeImpulse(rate), wet: OFFICE_WET };
  const r = ROOMS[level], len = Math.round(rate * r.len), buffer = new AudioBuffer({ length: len, sampleRate: rate, numberOfChannels: 2 }), from = Math.round(r.pre * rate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c), n = new Rng(911 + level.length * 13 + c * 17), fall = Math.exp(-r.decay / rate), shut = Math.exp(-r.dark / rate);
    let lp = 0, g = 0.8, open = 0.5;
    for (let i = from; i < len; i++) {
      lp += (n.next() * 2 - 1 - lp) * (open + 0.03);
      d[i] = lp * g * Math.min(1, (i - from) / (rate * 0.01));
      g *= fall; open *= shut;
    }
    for (const [ms, e] of r.echoes) { const at = Math.round((ms + c * 2.3) * rate / 1000); for (let j = 0; j < 40 && at + j < len; j++) d[at + j] += e * Math.exp(-j / 9); }
    // хвост не обрывается ступенькой
    for (let i = Math.max(from, len - Math.round(rate * 0.05)), n0 = len - i, k = n0; i < len; i++, k--) d[i] *= k / n0;
  }
  return { buffer, wet: r.wet };
}
