/** Реплики вслух: системный синтезатор русским голосом, а без него — бормотание. */
import { HEROES, type HeroId } from '../../shared/heroes';
import type { V3 } from '../../shared/protocol';
import type { Babble } from './babble';
import { falloff, type Mixer } from './mixer';

/** Средний темп русских голосов при скорости 1, знаков в секунду. */
const CHARS_PER_SEC = 14.5;
const VOICE_REF = 4.5;
const INAUDIBLE = 0.05;
/** Реплика, которую не начали вовремя, уже никому не нужна. */
const STALE_MS = 2200;
/** Дать договорить хотя бы столько, прежде чем перебить. */
const MIN_AIRTIME_MS = 1300;
const START_TIMEOUT_MS = 3500;
const CANCEL_TIMEOUT_MS = 300;

const MALE = /pavel|павел|dmitr|дмитр|yuri|юрий|maxim|максим|artem|арт[её]м|aleksandr|александр/i;
const FEMALE = /irina|ирина|svetlana|светлана|milena|милена|google|katya|катя|elena|елена|tatyana|татьяна|al[ey]na|ал[её]на/i;
const FEMALE_HEROES: ReadonlySet<HeroId> = new Set([4]);

/** Русский голос спотыкается о латиницу: подсказываем, как это говорят живые люди. */
const SAY_AS: readonly (readonly [RegExp, string])[] = [
  [/\bAGI\b/gi, 'эй-джи-ай'], [/\bRTX\b/gi, 'эр-тэ-икс'], [/\bGPU\b/gi, 'джи-пи-ю'], [/\bGPT\b/gi, 'джи-пи-ти'], [/\bAPI\b/gi, 'апи'], [/\bKPI\b/gi, 'кипиай'],
  [/\bHR\b/gi, 'эйчар'], [/\bIT\b/g, 'айти'], [/\bAI\b/g, 'эй-ай'], [/\bDNS\b/gi, 'дэ-эн-эс'], [/\bVPN\b/gi, 'вэ-пэ-эн'], [/\bUSB\b/gi, 'ю-эс-би'], [/\bSQL\b/gi, 'эс-кю-эль'],
  [/\brm -rf\b/gi, 'эр-эм эр-эф'], [/\bsudo\b/gi, 'судо'], [/\broot\b/gi, 'рут'], [/\bWindows\b/gi, 'виндоус'], [/\bLinux\b/gi, 'линукс'], [/\bExcel\b/gi, 'эксель'], [/\bDocker\b/gi, 'докер'],
  [/\bCtrl\b/gi, 'контрл'], [/\bAlt\b/gi, 'альт'], [/\bEnter\b/gi, 'энтер'], [/\bDelete\b/gi, 'делит'], [/\bgit\b/gi, 'гит'], [/\bGoogle\b/gi, 'гугл'], [/\bPython\b/gi, 'пайтон'], [/\bJira\b/gi, 'джира'],
];

/** Убрать то, что синтезатор прочитает по буквам или словами «улыбающееся лицо». */
export function speakable(text: string): string {
  let s = text.replace(/[\p{Extended_Pictographic}\u200d\ufe0f*_#<>|~^]/gu, ' ');
  for (const [re, to] of SAY_AS) s = s.replace(re, to);
  // слова капсом многие голоса читают как аббревиатуры
  s = s.replace(/[А-ЯЁ]{4,}/g, (w) => w[0] + w.slice(1).toLowerCase());
  return s.replace(/\s+/g, ' ').trim();
}

interface Line { text: string; hero: HeroId; at?: V3; vol: number; asked: number }

export class Speech {
  private voices: SpeechSynthesisVoice[] = [];
  private current: { u: SpeechSynthesisUtterance; line: Line; began: number; started: boolean; cancelled: number } | null = null;
  private next: Line | null = null;
  /** Синтезатор есть, но молчит или ошибается: до конца сессии бормочем. */
  private broken = false;
  private master = 1; private voice = 1;

  constructor(private mix: Mixer, private babble: Babble) {
    if (!('speechSynthesis' in window)) return;
    this.readVoices();
    speechSynthesis.addEventListener('voiceschanged', () => this.readVoices());
  }

  get hasVoice() { return this.voices.length > 0 && !this.broken; }
  setVolume(master: number, voice: number) { this.master = master; this.voice = voice; }
  private readVoices() { this.voices = speechSynthesis.getVoices().filter((v) => /^ru\b/i.test(v.lang.replace('_', '-'))); }

  say(text: string, hero: HeroId, at?: V3): number {
    if (!this.hasVoice) return this.babble.say(text, hero, at);
    const clean = speakable(text), seconds = clean.length / (CHARS_PER_SEC * HEROES[hero].voice.rate) + 0.35;
    const vol = this.master * this.voice * (at ? falloff(this.mix.distance(at), VOICE_REF) : 1);
    if (!clean || vol < INAUDIBLE) return seconds;
    this.next = { text: clean, hero, at: at ? [at[0], at[1], at[2]] : undefined, vol: Math.min(1, vol), asked: performance.now() };
    this.pump();
    return seconds;
  }

  /** Зовётся по таймеру: следит за очередью и за зависшим синтезатором. */
  pump() {
    const now = performance.now(), cur = this.current;
    if (this.next && now - this.next.asked > STALE_MS) this.next = null;
    if (cur) {
      if (cur.cancelled) { if (now - cur.cancelled > CANCEL_TIMEOUT_MS) this.current = null; else return; }
      else if (!cur.started) { if (now - cur.began > START_TIMEOUT_MS) this.giveUp(cur.line, 'голос не начал говорить'); return; }
      // новая реплика вытесняет старую, если та уже сказала главное или заметно тише
      else if (this.next && (now - cur.began > MIN_AIRTIME_MS || this.next.vol > cur.line.vol * 1.8)) { cur.cancelled = now; speechSynthesis.cancel(); return; }
      else return;
    }
    if (!this.next) return;
    const line = this.next;
    this.next = null;
    this.speak(line);
  }

  private speak(line: Line) {
    const { voice, detune } = this.pick(line.hero), def = HEROES[line.hero].voice;
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = voice; u.lang = voice.lang; u.volume = line.vol; u.rate = def.rate;
    u.pitch = Math.min(2, Math.max(0, def.pitch * detune + (Math.random() - 0.5) * 0.08));
    const me = { u, line, began: performance.now(), started: false, cancelled: 0 };
    this.current = me;
    u.onstart = () => { me.started = true; me.began = performance.now(); if (line.vol > 0.25) this.mix.duckMusic(line.text.length / (CHARS_PER_SEC * def.rate), 0.55); };
    u.onend = () => { if (this.current === me) { this.current = null; this.pump(); } };
    u.onerror = (e) => {
      if (this.current !== me) return;
      if (e.error === 'interrupted' || e.error === 'canceled') { this.current = null; this.pump(); } else this.giveUp(line, e.error);
    };
    speechSynthesis.speak(u);
  }

  private giveUp(line: Line, why: string) {
    console.warn(`AUDIO_SPEECH_FAILED: системный голос недоступен (${why}), дальше герои бормочут`);
    this.broken = true; this.current = null; this.next = null;
    speechSynthesis.cancel();
    this.babble.say(line.text, line.hero, line.at);
  }

  /** Голос под героя; если нужного тембра в системе нет, берём любой русский и правим высоту. */
  private pick(hero: HeroId): { voice: SpeechSynthesisVoice; detune: number } {
    const lady = FEMALE_HEROES.has(hero), fit = this.voices.filter((v) => (lady ? FEMALE : MALE).test(v.name));
    if (fit.length) return { voice: fit[hero % fit.length], detune: 1 };
    return { voice: this.voices[hero % this.voices.length], detune: lady ? 1.15 : 0.82 };
  }
}
