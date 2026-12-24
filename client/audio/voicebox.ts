/**
 * Говорилка: читает реплику вслух без системного голоса — связки, четыре форманты, шипение.
 * Ею всегда говорят роботы, а остальные персонажи — если русского голоса в системе нет.
 */
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import { HUM, toWords, type Word } from './phonemes';
import { renderSpoken } from './render';
import { hz } from './instruments';
import { Rng, type Synth } from './synth';

/** Характер голоса сверх высоты и темпа из SPEAKERS. */
interface Voice {
  /** Сдвиг формант: меньше 1 — здоровенный. */
  shift: number;
  /** Насколько поёт фразу, доли высоты; у робота почти ноль. */
  lilt: number;
  breath?: number; vib?: readonly [rate: number, cents: number];
  /** Вторая пара связок: во сколько раз выше и с какой силой. */
  second?: readonly [ratio: number, gain: number];
  /** Высота ступеньками по полутонам. */
  steps?: boolean;
  /** Вероятность заесть на первом слоге слова. */
  stutter?: number;
  /** Дрожание формант, доли и Гц. */
  melt?: readonly [depth: number, rate: number];
  /** Обработка: через неё проходит весь голос. */
  fx(s: Synth): AudioNode;
}

/** Умножение на синус: тот самый железный призвук. mix — доля железа. */
function ring(s: Synth, f: number, mix: number, to: AudioNode): AudioNode {
  const c = s.ctx, inp = c.createGain(), wet = c.createGain(), dry = c.createGain(), osc = c.createOscillator();
  wet.gain.value = 0; dry.gain.value = 1 - mix; osc.frequency.value = f;
  const depth = c.createGain(); depth.gain.value = mix * 1.6; osc.connect(depth).connect(wet.gain); osc.start(0);
  inp.connect(wet).connect(to); inp.connect(dry).connect(to);
  return inp;
}
const crushCurves = new Map<number, Float32Array<ArrayBuffer>>();
/** Мало бит на звук: ступеньки вместо волны. */
function crush(s: Synth, levels: number, to: AudioNode): AudioNode {
  let k = crushCurves.get(levels);
  if (!k) { k = new Float32Array(4097); for (let i = 0; i < 4097; i++) k[i] = Math.round((i / 2048 - 1) * levels) / levels; crushCurves.set(levels, k); }
  const w = s.ctx.createWaveShaper(), g = s.ctx.createGain(); w.curve = k; g.gain.value = 0.8; g.connect(w).connect(to);
  return g;
}

const VOICES: Record<SpeakerKey, Voice> = {
  clip: { shift: 1.26, lilt: 0.24, breath: 0.05, vib: [9, 30], fx: (s) => ring(s, 610, 0.14, s.bus({ hp: 260, echo: [0.017, 0.45, 0.3] })) },
  // из всех громкоговорителей сразу: рупор, железо и эхо пустого этажа
  director: { shift: 0.92, lilt: 0.035, steps: true, second: [0.5, 0.55], fx: (s) => ring(s, 47, 0.42, crush(s, 22, s.bus({ hp: 210, lp: 3900, drive: 2, echo: [0.21, 0.34, 0.24] }))) },
  hr: { shift: 1.17, lilt: 0.3, breath: 0.12, vib: [5.5, 28], fx: (s) => s.bus({ hp: 180, echo: [0.12, 0.25, 0.22] }) },
  legacy: { shift: 0.8, lilt: 0.02, steps: true, stutter: 0.2, second: [1.007, 0.6], fx: (s) => crush(s, 7, s.bus({ hp: 120, lp: 2500, drive: 2.6, trem: [14, 0.35], echo: [0.27, 0.36, 0.2] })) },
  hand: { shift: 1.02, lilt: 0.2, vib: [3.1, 90], second: [1.19, 0.5], melt: [0.13, 1.7], fx: (s) => ring(s, 93, 0.2, s.bus({ hp: 160, drive: 1.6, echo: [0.066, 0.55, 0.32] })) },
  deadline: { shift: 0.86, lilt: 0.1, breath: 0.3, second: [0.5, 0.4], fx: (s) => s.bus({ hp: 130, drive: 3.4, trem: [16, 0.4], echo: [0.09, 0.3, 0.25] }) },
  bull: { shift: 0.8, lilt: 0.16, breath: 0.2, vib: [6, 22], second: [0.5, 0.5], fx: (s) => s.bus({ hp: 90, drive: 3, echo: [0.15, 0.3, 0.28] }) },
  bill: { shift: 0.72, lilt: 0.13, breath: 0.2, vib: [3.6, 70], second: [2.01, 0.22], fx: (s) => s.bus({ hp: 80, lp: 2700, echo: [0.39, 0.45, 0.32] }) },
};

const BASE_F0 = 138;
/** Длительности звуков записаны для неспешной речи; живой темп быстрее. */
const PACE = 0.8;
const PAUSE = { '.': 0.3, '!': 0.28, '?': 0.32, ',': 0.17 } as const;
const GAP = 0.03, LEAD = 0.03;

type Line = [number, number][];
export interface Script {
  who: SpeakerKey; seconds: number;
  f0: Line; voiced: Line; f: [Line, Line, Line]; noise: Line; noiseF: Line; bursts: { t: number; f: number; g: number }[];
}

/** Разложить реплику на движения голоса. Считается мгновенно: длина нужна сразу, звук — чуть позже. */
export function planSpeech(text: string, who: SpeakerKey): Script {
  const sp = SPEAKERS[who], v = VOICES[who], k = PACE / sp.rate, r = new Rng(text.length * 31 + who.length + text.charCodeAt(0)), base = BASE_F0 * sp.pitch;
  const o: Script = { who, seconds: 0, f0: [], voiced: [[0, 0]], f: [[], [], []], noise: [[0, 0]], noiseF: [], bursts: [] };
  let words = toWords(text);
  if (!words.length) words = toWords('хм');
  if (v.stutter) words = words.flatMap((w): Word[] => { const cut = w.phones.findIndex((p) => p.vowel) + 1; return w.syllables > 1 && r.chance(v.stutter!) ? [{ phones: w.phones.slice(0, cut), syllables: 1 }, { phones: w.phones.slice(0, cut), syllables: 1 }, w] : [w]; });

  // фразы — от паузы до паузы: в начале голос выше, к концу садится, вопрос уходит вверх
  const phrases: Word[][] = [[]];
  for (const w of words) { phrases[phrases.length - 1].push(w); if (w.pause) phrases.push([]); }
  let t = LEAD;
  const pitch = (at: number, m: number) => { let f = base * m; if (v.steps) f = hz(Math.round(69 + 12 * Math.log2(f / 440))); o.f0.push([at, f]); };
  for (const ph of phrases) {
    const total = ph.reduce((n, w) => n + w.syllables, 0), end = ph[ph.length - 1]?.pause;
    let syl = 0;
    for (const w of ph) {
      // ударение угадываем: предпоследний слог, а в двусложных — первый
      const stress = Math.max(0, w.syllables - 2);
      let inWord = 0;
      for (const p of w.phones) {
        const hit = p.vowel && inWord === stress, len = (p.ms / 1000) * k * (hit ? 1.32 : 1) * (p.vowel && !hit ? 0.86 : 1);
        if (p.closure) {
          const c = (p.closure / 1000) * k, hum = p.v ? HUM : 0;
          o.voiced.push([t + 0.008, hum], [t + c, hum]); o.noise.push([t + 0.006, 0], [t + c, 0]);
          t += c; if (p.burst) o.bursts.push({ t, f: p.burst[0] * Math.sqrt(v.shift), g: p.burst[1] });
        }
        const edge = Math.min(0.022, len * 0.4), loud = p.vowel ? (hit ? 1 : 0.8) : p.v;
        o.voiced.push([t + edge * 0.7, loud]);
        if (p.trill) o.voiced.push([t + len * 0.35, loud], [t + len * 0.5, loud * 0.16], [t + len * 0.65, loud]);
        o.voiced.push([t + len, loud]);
        const n = p.n?.[1] ?? 0;
        o.noise.push([t + edge * 0.6, n], [t + Math.max(edge, len - 0.012), n]); if (p.n) o.noiseF.push([t, p.n[0] * Math.sqrt(v.shift)], [t + len, p.n[0] * Math.sqrt(v.shift)]);
        if (p.f) for (let i = 0; i < 3; i++) { const f = p.f[i] * v.shift; o.f[i].push([t + (p.vowel ? 0.034 * k : edge), f], [t + len - (p.vowel ? 0.012 : 0), f]); }
        if (p.vowel) {
          const x = total > 1 ? syl / (total - 1) : 0.5, last = syl === total - 1;
          let m = 1 + v.lilt * (0.6 - x) + (hit ? v.lilt * 0.7 : 0) + (r.next() - 0.5) * v.lilt * 0.5;
          if (last && end === '?') m += 0.1 + v.lilt; else if (last && end === '!') m += v.lilt * 0.5; else if (last && end !== ',') m -= 0.05 + v.lilt * 0.4;
          if (v.steps) { pitch(t, m); pitch(t + len - 0.005, m); } else pitch(t + len * 0.4, m);
          syl++; inWord++;
        }
        t += len;
      }
      const pause = w.pause ? PAUSE[w.pause] * k : GAP * k;
      o.voiced.push([t + 0.014, 0], [t + pause, 0]); o.noise.push([t + 0.012, 0], [t + pause, 0]);
      t += pause;
    }
  }
  o.seconds = t + 0.12;
  return o;
}

/** Дать звуку сыграться: автоматизация требует, чтобы точки шли по порядку. */
const ordered = (l: Line, first: number): Line => { let at = 0; return [[0, l[0]?.[1] ?? first], ...l.map(([t, v]): [number, number] => { at = Math.max(at + 0.0005, t); return [at, v]; })]; };

function perform(s: Synth, o: Script) {
  const c = s.ctx, v = VOICES[o.who], end = o.seconds + 0.1, out = v.fx(s);
  const line = (p: AudioParam, l: Line, first: number) => ordered(l, first).forEach(([t, x], i) => (i ? p.linearRampToValueAtTime(x, t) : p.setValueAtTime(x, 0)));
  const cords = c.createGain(), gate = c.createGain(); cords.gain.value = 0.32; line(gate.gain, o.voiced, 0);
  const lfo = (rate: number, depth: number, ...to: AudioParam[]) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = rate; g.gain.value = depth; l.connect(g); for (const p of to) g.connect(p); l.start(0); l.stop(end); };
  for (const [ratio, g] of [[1, 1], ...(v.second ? [v.second] : [])] as const) {
    const osc = c.createOscillator(), amp = c.createGain(); osc.type = 'sawtooth'; amp.gain.value = g;
    line(osc.frequency, o.f0.map(([t, f]) => [t, f * ratio]), BASE_F0); if (v.vib) lfo(v.vib[0], v.vib[1], osc.detune);
    osc.connect(amp).connect(cords); osc.start(0); osc.stop(end);
  }
  s.noise({ d: end, amp: [[0, 1], [end, 1]], g: (v.breath ?? 0.04) * 0.5, to: cords });
  // форманты каскадом: резонансные фильтры друг за другом, как в настоящем горле
  let n: AudioNode = cords.connect(gate);
  ([[0, 15, 500], [1, 19, 1500], [2, 19, 2500]] as const).forEach(([i, q, first]) => {
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; line(f.frequency, o.f[i], first * v.shift);
    if (v.melt) lfo(v.melt[1] * (1 + i * 0.37), v.melt[0] * first, f.frequency);
    n = n.connect(f);
  });
  const f4 = c.createBiquadFilter(); f4.type = 'lowpass'; f4.Q.value = 16; f4.frequency.value = Math.min(4600, 3500 * v.shift); n = n.connect(f4);
  // каскад гасит верх сильнее, чем рот: возвращаем разборчивость
  const bright = c.createBiquadFilter(); bright.type = 'highshelf'; bright.frequency.value = 1300; bright.gain.value = 9; n.connect(bright).connect(out);

  const hiss = c.createBiquadFilter(), air = c.createGain(); hiss.type = 'bandpass'; hiss.Q.value = 1.5;
  line(hiss.frequency, o.noiseF, 3000); line(air.gain, o.noise, 0); s.noise({ d: end, amp: [[0, 1], [end, 1]], g: 1, to: hiss }); hiss.connect(air).connect(out);
  for (const b of o.bursts) s.noise({ t: b.t, d: 0.02, a: 0.0008, g: b.g, bp: b.f, q: 1.3, to: out });
}

const SPEECH_DB = -15;
export const renderSpeech = (o: Script): Promise<AudioBuffer> => renderSpoken(`speech:${o.who}`, o.seconds + 1.1, (s) => perform(s, o), SPEECH_DB);
