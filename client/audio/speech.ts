/** Реплики вслух: системный синтезатор русским голосом, а без него — бормотание. Роботы всегда говорят говоркой из voicebox.ts. */
import { HEROES, type HeroId } from '../../shared/heroes';
import type { V3 } from '../../shared/protocol';
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import type { Babble } from './babble';
import type { Bank } from './bank';
import { CUES } from './cues';
import { falloff, type Mixer } from './mixer';
import { planSpeech, renderSpeech, type Script } from './voicebox';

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
const FEMALE_SPEAKERS: ReadonlySet<SpeakerKey> = new Set<SpeakerKey>(['hr']);
/** Позывной не повторяем, если персонаж говорил только что. */
const CUE_REST_MS = 9000;
const CUT_FADE = 0.05;
/** Насколько музыка приседает под голос рассказа. */
const STORY_DUCK = 0.55;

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

/** Голос для системного синтезатора; no — порядковый номер, чтобы разным героям достались разные голоса. */
interface Tone { pitch: number; rate: number; lady: boolean; no: number }
interface Line { text: string; tone: Tone; vol: number; asked: number; /** Реплика сюжета: никого не ждёт и не даёт себя перебить болтовнёй. */ story: boolean; /** Чем сказать, если системный голос подвёл. */ instead(): void }
const lengthOf = (text: string, rate: number) => text.length / (CHARS_PER_SEC * rate) + 0.35;

export class Speech {
  private voices: SpeechSynthesisVoice[] = [];
  private current: { u: SpeechSynthesisUtterance; line: Line; began: number; started: boolean; cancelled: number } | null = null;
  private next: Line | null = null;
  /** Синтезатор есть, но молчит или ошибается: до конца сессии бормочем. */
  private broken = false;
  private master = 1; private voice = 1;
  /** Что звучит из говорилки сейчас и чья очередь: новая реплика сюжета сменяет старую. */
  private box: { gain: GainNode; src: AudioBufferSourceNode; until: number } | null = null;
  private turn = 0;
  private lastCue = new Map<SpeakerKey, number>();

  constructor(private mix: Mixer, private babble: Babble, private bank: Bank) {
    if (!('speechSynthesis' in window)) return;
    this.readVoices();
    speechSynthesis.addEventListener('voiceschanged', () => this.readVoices());
  }

  get hasVoice() { return this.voices.length > 0 && !this.broken; }
  setVolume(master: number, voice: number) { this.master = master; this.voice = voice; }
  private readVoices() { this.voices = speechSynthesis.getVoices().filter((v) => /^ru\b/i.test(v.lang.replace('_', '-'))); }

  say(text: string, hero: HeroId, at?: V3): number {
    if (!this.hasVoice) return this.babble.say(text, hero, at);
    const clean = speakable(text), tone: Tone = { ...HEROES[hero].voice, lady: FEMALE_HEROES.has(hero), no: hero }, seconds = lengthOf(clean, tone.rate);
    const vol = this.master * this.voice * (at ? falloff(this.mix.distance(at), VOICE_REF) : 1);
    if (!clean || vol < INAUDIBLE) return seconds;
    // болтовня не вытесняет из очереди реплику сюжета
    if (this.next?.story) return seconds;
    const where: V3 | undefined = at && [at[0], at[1], at[2]];
    this.next = { text: clean, tone, vol: Math.min(1, vol), asked: performance.now(), story: false, instead: () => this.babble.say(text, hero, where) };
    this.pump();
    return seconds;
  }

  /** Реплика персонажа прохождения. Прежняя реплика сюжета обрывается: на экране уже новый портрет. */
  tell(who: SpeakerKey, text: string): number {
    const sp = SPEAKERS[who], said = speakable(text), plan = planSpeech(said, who), lead = this.cue(who), turn = ++this.turn;
    this.cut();
    if ('robot' in sp || !this.hasVoice) { this.hush(); this.read(plan, turn, lead); return lead + plan.seconds; }
    const seconds = lengthOf(said, sp.rate), no = Object.keys(SPEAKERS).indexOf(who);
    const line: Line = { text: said, tone: { pitch: sp.pitch, rate: sp.rate, lady: FEMALE_SPEAKERS.has(who), no }, vol: this.master * this.voice, asked: performance.now() + lead * 1000, story: true, instead: () => { if (turn === this.turn) this.read(plan, turn, 0); } };
    this.hush();
    setTimeout(() => { if (turn === this.turn) { this.next = line; this.pump(); } }, lead * 1000);
    return lead + seconds;
  }

  /** Позывной перед репликой; возвращает, сколько секунд подождать со словами. */
  private cue(who: SpeakerKey): number {
    const now = performance.now(), last = this.lastCue.get(who), buffer = this.bank.cue(who);
    this.lastCue.set(who, now);
    if (!buffer || (last !== undefined && now - last < CUE_REST_MS)) return 0;
    const src = this.mix.ctx.createBufferSource(); src.buffer = buffer; src.connect(this.mix.voiceIn); src.start();
    return CUES[who].lead;
  }

  /** Прочитать говорилкой. Отрисовка идёт в стороне от кадров игры и занимает доли секунды. */
  private read(plan: Script, turn: number, lead: number) {
    const ctx = this.mix.ctx, start = ctx.currentTime + lead;
    this.mix.duckMusic(lead + plan.seconds, STORY_DUCK);
    renderSpeech(plan).then((buffer) => {
      if (turn !== this.turn) return;
      const src = ctx.createBufferSource(), gain = ctx.createGain(), at = Math.max(start, ctx.currentTime);
      src.buffer = buffer; src.connect(gain).connect(this.mix.voiceIn); src.start(at);
      this.box = { gain, src, until: at + plan.seconds };
    }).catch((e) => console.error('AUDIO_VOICE_FAILED: реплика не прозвучала', e));
  }
  /** Оборвать говорилку. */
  private cut() {
    const b = this.box, now = this.mix.ctx.currentTime;
    this.box = null;
    if (!b) return;
    b.gain.gain.setValueAtTime(1, now); b.gain.gain.linearRampToValueAtTime(0, now + CUT_FADE); b.src.stop(now + CUT_FADE);
  }
  /** Заткнуть системный голос и очередь. */
  private hush() {
    this.next = null;
    if (this.current && !this.current.cancelled) { this.current.cancelled = performance.now(); speechSynthesis.cancel(); }
  }

  /** Зовётся по таймеру: следит за очередью и за зависшим синтезатором. */
  pump() {
    const now = performance.now(), cur = this.current;
    if (this.next && now - this.next.asked > STALE_MS) this.next = null;
    if (cur) {
      if (cur.cancelled) { if (now - cur.cancelled > CANCEL_TIMEOUT_MS) this.current = null; else return; }
      else if (!cur.started) { if (now - cur.began > START_TIMEOUT_MS) this.giveUp(cur.line, 'голос не начал говорить'); return; }
      // новая реплика вытесняет старую, если та уже сказала главное или заметно тише; сюжет не перебивают
      else if (this.next && !cur.line.story && (now - cur.began > MIN_AIRTIME_MS || this.next.vol > cur.line.vol * 1.8)) { cur.cancelled = now; speechSynthesis.cancel(); return; }
      else return;
    }
    // пока говорит рассказ, герои молчат: их реплика либо дождётся паузы, либо устареет
    if (!this.next || (!this.next.story && this.box && this.box.until > this.mix.ctx.currentTime)) return;
    const line = this.next;
    this.next = null;
    this.speak(line);
  }

  private speak(line: Line) {
    const { voice, detune } = this.pick(line.tone), def = line.tone;
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = voice; u.lang = voice.lang; u.volume = line.vol; u.rate = def.rate;
    u.pitch = Math.min(2, Math.max(0, def.pitch * detune + (Math.random() - 0.5) * 0.08));
    const me = { u, line, began: performance.now(), started: false, cancelled: 0 };
    this.current = me;
    u.onstart = () => { me.started = true; me.began = performance.now(); if (line.vol > 0.25 || line.story) this.mix.duckMusic(line.text.length / (CHARS_PER_SEC * def.rate), STORY_DUCK); };
    u.onend = () => { if (this.current === me) { this.current = null; this.pump(); } };
    u.onerror = (e) => {
      if (this.current !== me) return;
      if (e.error === 'interrupted' || e.error === 'canceled') { this.current = null; this.pump(); } else this.giveUp(line, e.error);
    };
    speechSynthesis.speak(u);
  }

  private giveUp(line: Line, why: string) {
    console.warn(`AUDIO_SPEECH_FAILED: системный голос недоступен (${why}), дальше все говорят своими силами`);
    this.broken = true; this.current = null; this.next = null;
    speechSynthesis.cancel();
    line.instead();
  }

  /** Голос под персонажа; если нужного тембра в системе нет, берём любой русский и правим высоту. */
  private pick({ lady, no }: Tone): { voice: SpeechSynthesisVoice; detune: number } {
    const fit = this.voices.filter((v) => (lady ? FEMALE : MALE).test(v.name));
    if (fit.length) return { voice: fit[no % fit.length], detune: 1 };
    return { voice: this.voices[no % this.voices.length], detune: lady ? 1.15 : 0.82 };
  }
}
