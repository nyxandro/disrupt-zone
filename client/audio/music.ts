/** Дирижёр: ставит ноты наперёд по часам звуковой карты и плавно меняет пьесы. */
import type { LevelKey } from '../../shared/maps/types';
import type { MusicMode } from '../contracts';
import { Band } from './band';
import type { Bank } from './bank';
import { BASE_IDS, INSTRUMENTS, type InstrumentId, type Orchestra } from './instruments';
import { renderShot } from './render';
import { instrumentsOf, LevelTune, type Mood } from './score';
import { THEMES } from './themes';
import { Fight, Lounge, Parade, Payday, PAYDAY_USES, stepSec, type Tune } from './tunes';

export type { MusicMode };
type TuneMode = Exclude<MusicMode, 'off'>;

export const TUNES: Record<TuneMode, { make: new (b: Band) => Tune; echo: number; level: number }> = {
  menu: { make: Lounge, echo: 0.33, level: 0.4 },
  fight: { make: Fight, echo: 0.366, level: 0.18 },
  end: { make: Parade, echo: 0.25, level: 0.4 },
  // без темы уровня (theme(null)) спокойное и босс звучат обычными пьесами
  explore: { make: Lounge, echo: 0.33, level: 0.3 },
  boss: { make: Fight, echo: 0.366, level: 0.22 },
  won: { make: Payday, echo: 0.25, level: 0.34 },
};
const MOODS: Partial<Record<MusicMode, Mood>> = { explore: 0, fight: 1, boss: 2 };

const FADE_OUT = 0.9;
const AHEAD = 0.28;
/** В свёрнутой вкладке таймеры ходят раз в секунду — запас должен их перекрыть. */
const AHEAD_HIDDEN = 1.7;

interface Playing { key: string; tune: Tune; gain: GainNode; at: number; i: number }

/** Записанные инструменты. Каждый пишется один раз, кто бы его ни попросил. */
export class Studio {
  readonly orch: Orchestra = {};
  constructor(private bank: Bank) {}

  has(ids: readonly InstrumentId[]) { return ids.every((id) => this.orch[id]); }
  async record(ids: readonly InstrumentId[], urgent = true): Promise<void> {
    await Promise.all(ids.map((id) => this.orch[id] ? undefined : this.bank.add(`inst:${id}`, async () => {
      const def = INSTRUMENTS[id];
      this.orch[id] = await renderShot(id, def, 401 + id.length * 17 + id.charCodeAt(0), def.db);
    }, urgent)));
    const missing = ids.filter((id) => !this.orch[id]);
    if (missing.length) throw new Error(`AUDIO_ORCHESTRA_INCOMPLETE: не записались инструменты: ${missing.join(', ')}`);
  }
}
/** Что записать, чтобы сыграть уровень целиком, вместе с победой. */
export const levelInstruments = (level: LevelKey): InstrumentId[] => [...new Set([...instrumentsOf(THEMES[level]), ...PAYDAY_USES])];

export class Music {
  private mode: MusicMode = 'off';
  private level: LevelKey | null = null;
  private studio: Studio;
  private now: Playing | null = null;
  private retired: { gain: GainNode; until: number }[] = [];

  constructor(private ctx: AudioContext, bank: Bank, private out: AudioNode) { this.studio = new Studio(bank); }

  set(mode: MusicMode) { if (mode !== this.mode) { this.mode = mode; this.retune(); } }
  theme(level: LevelKey | null) {
    if (level === this.level) return;
    this.level = level;
    if (level) this.studio.record(levelInstruments(level)).catch(report);
    this.retune();
  }

  private retune() {
    const { mode, level } = this, mood = level ? MOODS[mode] : undefined, key = mood === undefined ? mode : `theme:${level}`;
    if (this.now?.key === key) {
      // та же тема, другое напряжение: пьеса переходит сама, не прерываясь
      if (mood !== undefined && this.now.tune instanceof LevelTune) this.now.tune.turn(mood);
      return;
    }
    this.fadeOut();
    if (mode === 'off') return;
    const uses = mood !== undefined ? levelInstruments(level!) : mode === 'won' ? PAYDAY_USES : BASE_IDS;
    if (this.studio.has(uses)) { this.begin(key, mode, mood); return; }
    this.studio.record(uses).then(() => { if (this.mode === mode && this.level === level && this.now?.key !== key) this.begin(key, mode, mood); }).catch(report);
  }

  private begin(key: string, mode: TuneMode, mood: Mood | undefined) {
    const { ctx, studio: { orch } } = this, gain = ctx.createGain(), at = ctx.currentTime + 0.1, cfg = TUNES[mode];
    const tune = mood === undefined ? new cfg.make(new Band(ctx, orch, gain, cfg.echo)) : new LevelTune(ctx, orch, gain, THEMES[this.level!], mood);
    gain.gain.setValueAtTime(0, at - 0.05); gain.gain.linearRampToValueAtTime(mood === undefined ? cfg.level : 1, at + tune.fadeIn);
    gain.connect(this.out);
    this.now = { key, tune, gain, at, i: 0 };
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
    conduct(p, t, t + (document.hidden ? AHEAD_HIDDEN : AHEAD));
  }
}
const report = (e: unknown) => console.error('AUDIO_MUSIC_FAILED: музыка не запустилась', e);

/** Сыграть все шаги до момента limit. Темп и свинг пьеса может менять на ходу. */
export function conduct(p: { tune: Tune; at: number; i: number }, now: number, limit: number) {
  for (;;) {
    const sec = stepSec(p.tune.bpm), at = p.at + (p.i % 2 ? p.tune.swing * sec : 0);
    if (at > limit) return;
    if (at < now - 0.02) {
      // вкладка спала: не играть пропущенное разом, а сдвинуть пьесу к текущему моменту
      p.at += now - at + 0.05;
      continue;
    }
    p.tune.step(p.i, Math.max(at, now));
    p.at += stepSec(p.tune.bpm);
    p.i++;
  }
}
