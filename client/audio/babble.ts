/** Бормотание: если русского голоса в системе нет, герой «говорит» слогами по гласным текста. */
import { HEROES, type HeroId } from '../../shared/heroes';
import type { V3 } from '../../shared/protocol';
import type { Bank } from './bank';
import { falloff, type Mixer } from './mixer';
import { renderShot, type Recipe } from './render';
import type { Synth, VoiceOpt, Vowel } from './synth';

const VOWELS: readonly Vowel[] = ['a', 'o', 'u', 'e', 'i', 'y'];
const VOWEL_OF: Record<string, Vowel> = {
  а: 'a', я: 'a', о: 'o', ё: 'o', у: 'u', ю: 'u', э: 'e', е: 'e', и: 'i', ы: 'y', a: 'a', o: 'o', u: 'u', e: 'e', i: 'i', y: 'i',
};
/** Начало слога: взрывной, носовой, шипящий, рычащий, без согласной. */
type Onset = 0 | 1 | 2 | 3 | 4;
const ONSETS = 5;
const onsetOf = (c: string): Onset =>
  'бпдткгbpdtkgqc'.includes(c) ? 0 : 'мнлвйmnlvwj'.includes(c) ? 1 : 'сшщзжчцхфszxhf'.includes(c) ? 2 : 'рr'.includes(c) ? 3 : 4;

const SYL = 0.17;
const CELLS = ONSETS * VOWELS.length;
/** Реплика, которую готовили дольше этого, уже невпопад. */
const LATE_LIMIT_MS = 1200;

/** Чем отличаются тембры, кроме высоты и скорости из описания героя. */
const TIMBRE: Record<HeroId, Partial<VoiceOpt> & { trem?: readonly [number, number]; bubbles?: boolean }> = {
  0: { rough: 0.15, breath: 0.08 },
  1: { breath: 0.4, vib: [6, 25] },
  2: { rough: 0.35, breath: 0.2 },
  3: { rough: 1.3, breath: 0.22 },
  4: { breath: 0.12, vib: [7, 45] },
  5: { src: 'square', breath: 0.02, trem: [52, 0.75] },
  6: { src: 'triangle', breath: 0.1, vib: [5, 40], trem: [31, 0.25] },
  7: { rough: 0.5, breath: 0.12, bubbles: true },
};
const pitchOf = (h: HeroId) => 138 * HEROES[h].voice.pitch;

/** Один слог героя: согласная из ONSETS и гласная из VOWELS. */
const syllable = (hero: HeroId, cell: number): Recipe => ({
  dur: 0.26,
  make(s: Synth) {
    const { trem, bubbles, ...v } = TIMBRE[hero], f = pitchOf(hero), shift = 0.72 + 0.3 * HEROES[hero].voice.pitch;
    const o = Math.floor(cell / VOWELS.length), i = cell % VOWELS.length, vowel = VOWELS[i], to = s.bus(trem ? { trem } : {});
    const lead = o === 0 ? 0.012 : o === 4 ? 0 : 0.045, len = SYL - lead;
    if (o === 0) { s.click(0, 900 + i * 420, 0.7, 0.012, to); s.tone({ f: [[0, 190], [0.02, 90]], d: 0.03, g: 0.4, to }); }
    if (o === 1) s.tone({ type: 'triangle', f, d: 0.07, a: 0.01, hold: 0.03, g: 0.5, lp: 420, to });
    if (o === 2) s.noise({ d: 0.065, a: 0.012, g: 0.45, bp: i % 2 ? 5200 : 3100, q: 1.1, to });
    if (o === 3) s.voice({ ...v, d: 0.07, a: 0.004, f0: f, vowels: [[0, 'y'], [0.07, 'y']], shift, g: 0.55, to: s.bus({ trem: [31, 1], to }) });
    s.voice({ ...v, t: lead, d: len, a: 0.01, hold: 0.05, f0: [[0, f * 0.95], [0.04, f * 1.06], [len, f * 0.92]], vowels: [[0, o === 1 ? 'u' : 'y'], [0.03, vowel], [len, vowel]], shift, g: 0.9, to });
    if (bubbles && i % 2 === 0) s.drop(0.07, 420 + i * 90, 0.3, 0.05, 2.1, to);
  },
});
const renderSyllable = (hero: HeroId, c: number) => renderShot(`babble:${HEROES[hero].key}:${c}`, syllable(hero, c), 701 + hero * 40 + c, -18);
export const renderSyllables = (hero: HeroId): Promise<AudioBuffer[]> => Promise.all(Array.from({ length: CELLS }, (_, c) => renderSyllable(hero, c)));

interface Channel { gain: GainNode; lp: BiquadFilterNode; pan: PannerNode; near: GainNode; far: GainNode; src: AudioBufferSourceNode[]; end: number }
const CHANNELS = 2;
const VOICE_REF = 4;

export class Babble {
  private syllables = new Map<HeroId, AudioBuffer[]>();
  private asked = new Map<HeroId, Promise<void>>();
  private channels: Channel[] = [];

  constructor(private mix: Mixer, private bank: Bank) {
    const c = mix.ctx;
    for (let i = 0; i < CHANNELS; i++) {
      const gain = c.createGain(), lp = c.createBiquadFilter(), pan = mix.panner(), near = c.createGain(), far = c.createGain();
      lp.type = 'lowpass'; lp.Q.value = 0;
      gain.connect(near).connect(mix.voiceIn); gain.connect(lp).connect(pan).connect(far).connect(mix.voiceIn);
      this.channels.push({ gain, lp, pan, near, far, src: [], end: 0 });
    }
  }

  /** По слогу за задание: тридцать сразу останавливали бы кадр как раз в момент убийства. */
  private prepare(hero: HeroId): Promise<void> {
    let p = this.asked.get(hero);
    if (!p) {
      const list = new Array<AudioBuffer>(CELLS);
      p = Promise.all(Array.from({ length: CELLS }, (_, c) => this.bank.add(`babble:${hero}:${c}`, async () => { list[c] = await renderSyllable(hero, c); }, true)))
        // Непригодный набор уже описан в консоли складом звуков; этот герой просто промолчит.
        .then(() => { if (list.filter(Boolean).length === CELLS) this.syllables.set(hero, list); });
      this.asked.set(hero, p);
    }
    return p;
  }

  say(text: string, hero: HeroId, at?: V3): number {
    const plan = planSyllables(text, hero);
    const where: V3 | undefined = at ? [at[0], at[1], at[2]] : undefined;
    if (where && falloff(this.mix.distance(where), VOICE_REF) < 0.05) return plan.seconds;
    const ready = this.syllables.get(hero);
    if (ready) { this.speak(ready, plan, where); return plan.seconds; }
    const asked = performance.now();
    void this.prepare(hero).then(() => {
      const list = this.syllables.get(hero);
      if (list && performance.now() - asked < LATE_LIMIT_MS) this.speak(list, plan, where);
    });
    return plan.seconds;
  }

  private speak(syllables: readonly AudioBuffer[], plan: Plan, at?: V3) {
    const c = this.mix.ctx, now = c.currentTime;
    // занятый канал, который закончит раньше, уступает новой реплике
    const ch = this.channels.reduce((a, b) => (b.end < a.end ? b : a));
    for (const s of ch.src) s.stop(now + 0.02);
    ch.src.length = 0;
    const t0 = now + 0.03, g = ch.gain.gain;
    const v = g.value;
    g.cancelScheduledValues(now); g.setValueAtTime(v, now); g.linearRampToValueAtTime(0, now + 0.02); g.setValueAtTime(1, t0);
    ch.near.gain.setValueAtTime(at ? 0 : 1, t0); ch.far.gain.setValueAtTime(at ? 1 : 0, t0);
    if (at) this.mix.place(ch, at, VOICE_REF, this.mix.distance(at));
    for (const y of plan.list) {
      const s = c.createBufferSource();
      s.buffer = syllables[y.cell]; s.playbackRate.value = y.rate;
      s.connect(ch.gain); s.start(t0 + y.t);
      ch.src.push(s);
    }
    ch.end = t0 + plan.seconds;
    this.mix.duckMusic(plan.seconds, 0.6);
  }
}

interface Plan { list: { t: number; cell: number; rate: number }[]; seconds: number }
/** Разложить текст на слоги: гласная даёт слог, согласная перед ней — его начало, знаки — паузы и мелодику. */
export function planSyllables(text: string, hero: HeroId): Plan {
  const list: Plan['list'] = [], pace = 0.128 / HEROES[hero].voice.rate, low = text.toLowerCase();
  let t = 0, onset: Onset = 4, inPhrase = 0;
  const phraseEnd = (sign: string) => {
    if (!inPhrase) return;
    const tail = list[list.length - 1];
    if (sign === '?') tail.rate *= 1.28; else if (sign === '!') { tail.rate *= 1.12; } else tail.rate *= 0.86;
    t += sign === ',' ? pace * 1.1 : pace * 2.2; inPhrase = 0;
  };
  for (const c of low) {
    const vowel = /\d/.test(c) ? 'e' : VOWEL_OF[c];
    if (vowel) {
      const lilt = 1.09 - Math.min(0.16, inPhrase * 0.013) + (Math.random() - 0.5) * 0.14;
      list.push({ t, cell: onset * VOWELS.length + VOWELS.indexOf(vowel), rate: lilt });
      t += pace * (0.9 + Math.random() * 0.25); onset = 4; inPhrase++;
    } else if (c === ' ') t += pace * 0.28;
    else if ('.,!?…:;—'.includes(c)) phraseEnd(c);
    else { const o = onsetOf(c); if (o !== 4) onset = o; }
  }
  if (!list.length) for (let i = 0; i < 2; i++) { list.push({ t, cell: i * VOWELS.length + 3, rate: 1 - i * 0.12 }); t += pace; }
  return { list, seconds: t + 0.15 };
}
