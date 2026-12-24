/** Дирижёр: ставит ноты наперёд по часам звуковой карты и плавно меняет пьесы. */
import { Band } from './band';
import type { Bank } from './bank';
import { INSTRUMENTS, type InstrumentId, type Orchestra } from './instruments';
import { renderShot } from './render';
import { Fight, Lounge, Parade, stepSec, type Tune } from './tunes';

import type { MusicMode } from '../contracts';
export type { MusicMode };
type TuneMode = Exclude<MusicMode, 'off'>;

export const TUNES: Record<TuneMode, { make: new (b: Band) => Tune; echo: number; level: number }> = {
  menu: { make: Lounge, echo: 0.33, level: 0.4 },
  fight: { make: Fight, echo: 0.366, level: 0.18 },
  end: { make: Parade, echo: 0.25, level: 0.4 },
  explore: { make: Lounge, echo: 0.33, level: 0.3 },
  boss: { make: Fight, echo: 0.366, level: 0.22 },
  won: { make: Parade, echo: 0.25, level: 0.4 },
};

const FADE_OUT = 0.9;
const AHEAD = 0.28;
/** В свёрнутой вкладке таймеры ходят раз в секунду — запас должен их перекрыть. */
const AHEAD_HIDDEN = 1.7;

interface Playing { tune: Tune; gain: GainNode; start: number; i: number }

const INSTRUMENT_IDS = Object.keys(INSTRUMENTS) as InstrumentId[];
const orchestras = new WeakMap<Bank, Promise<Orchestra>>();
/** Записать весь оркестр. Одна запись на всех: меню и бой могут попросить его одновременно. */
export function buildOrchestra(bank: Bank): Promise<Orchestra> {
  let o = orchestras.get(bank);
  if (!o) { o = record(bank); orchestras.set(bank, o); }
  return o;
}

async function record(bank: Bank): Promise<Orchestra> {
  const out: Partial<Orchestra> = {};
  await Promise.all(INSTRUMENT_IDS.map((id, n) => bank.add(`inst:${id}`, async () => {
    const def = INSTRUMENTS[id];
    out[id] = await renderShot(id, def, 401 + n, def.db);
  }, true)));
  const missing = INSTRUMENT_IDS.filter((id) => !out[id]);
  if (missing.length) throw new Error(`AUDIO_ORCHESTRA_INCOMPLETE: не записались инструменты: ${missing.join(', ')}`);
  return out as Orchestra;
}

/** Момент i-го шага от начала пьесы. */
export const stepTime = (tune: Tune, i: number) => { const s = stepSec(tune.bpm); return i * s + (i % 2 ? tune.swing * s : 0); };

export class Music {
  private mode: MusicMode = 'off';
  private orch: Orchestra | null = null;
  private now: Playing | null = null;
  private retired: { gain: GainNode; until: number }[] = [];

  constructor(private ctx: AudioContext, private bank: Bank, private out: AudioNode) {}

  set(mode: MusicMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.fadeOut();
    if (mode === 'off') return;
    if (this.orch) { this.begin(mode); return; }
    buildOrchestra(this.bank).then((o) => { this.orch = o; if (!this.now && this.mode !== 'off') this.begin(this.mode); })
      .catch((e) => console.error('AUDIO_MUSIC_FAILED: музыка не запустилась', e));
  }

  private begin(mode: TuneMode) {
    if (!this.orch) return;
    const cfg = TUNES[mode], gain = this.ctx.createGain(), start = this.ctx.currentTime + 0.1;
    const tune = new cfg.make(new Band(this.ctx, this.orch, gain, cfg.echo));
    gain.gain.setValueAtTime(0, start - 0.05); gain.gain.linearRampToValueAtTime(cfg.level, start + tune.fadeIn);
    gain.connect(this.out);
    this.now = { tune, gain, start, i: 0 };
  }

  private fadeOut() {
    const p = this.now;
    if (!p) return;
    const t = this.ctx.currentTime, g = p.gain.gain, v = g.value;
    g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(0, t + FADE_OUT);
    this.retired.push({ gain: p.gain, until: t + FADE_OUT + AHEAD_HIDDEN });
    this.now = null;
  }

  tick() {
    const t = this.ctx.currentTime;
    if (this.retired.length && t > this.retired[0].until) this.retired.shift()!.gain.disconnect();
    const p = this.now;
    if (!p || this.ctx.state !== 'running') return;
    const limit = t + (document.hidden ? AHEAD_HIDDEN : AHEAD);
    for (;;) {
      const at = p.start + stepTime(p.tune, p.i);
      if (at > limit) break;
      if (at < t - 0.02) {
        // вкладка спала: не играть пропущенное разом, а сдвинуть пьесу к текущему моменту
        p.start += t - at + 0.05;
        continue;
      }
      p.tune.step(p.i, Math.max(at, t));
      p.i++;
    }
  }
}
