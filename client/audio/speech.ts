/**
 * Вслух говорят только рассказчик и боссы истории: системный синтезатор русским голосом, а без него и за роботов — говорилка из voicebox.ts.
 * Игроки, боты и рядовые мобы молчат: их слова видно, но не слышно.
 */
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import type { Bank } from './bank';
import { CUES } from './cues';
import type { Mixer } from './mixer';
import { planSpeech, renderSpeech, type Script } from './voicebox';

/** Средний темп русских голосов при скорости 1, знаков в секунду. */
const CHARS_PER_SEC = 14.5;
const START_TIMEOUT_MS = 3500;
const CANCEL_TIMEOUT_MS = 300;

const MALE = /pavel|павел|dmitr|дмитр|yuri|юрий|maxim|максим|artem|арт[её]м|aleksandr|александр/i;
const FEMALE = /irina|ирина|svetlana|светлана|milena|милена|google|katya|катя|elena|елена|tatyana|татьяна|al[ey]na|ал[её]на/i;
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

/** Голос для системного синтезатора; no — порядковый номер, чтобы разным персонажам достались разные голоса. */
interface Tone { pitch: number; rate: number; lady: boolean; no: number }
interface Line { text: string; tone: Tone; vol: number; /** Чем сказать, если системный голос подвёл. */ instead(): void }
const lengthOf = (text: string, rate: number) => text.length / (CHARS_PER_SEC * rate) + 0.35;

export class Speech {
  private voices: SpeechSynthesisVoice[] = [];
  private current: { u: SpeechSynthesisUtterance; line: Line; began: number; started: boolean; cancelled: number } | null = null;
  /** Ждёт, пока замолчит оборванный голос. */
  private next: Line | null = null;
  /** Синтезатор есть, но молчит или ошибается: до конца сессии все говорят говорилкой. */
  private broken = false;
  private master = 1; private voice = 1;
  /** Что звучит из говорилки и чья очередь: новая реплика сменяет старую. */
  private box: { gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private turn = 0;
  /** До какого мига (performance.now) занята последняя реплика вместе с позывным. */
  private until = 0;
  private lastCue = new Map<SpeakerKey, number>();

  constructor(private mix: Mixer, private bank: Bank) {
    if (!('speechSynthesis' in window)) return;
    this.readVoices();
    speechSynthesis.addEventListener('voiceschanged', () => this.readVoices());
  }

  private get hasVoice() { return this.voices.length > 0 && !this.broken; }
  /** Кто-то говорит или вот-вот заговорит: позывной уже прозвучал, слова ещё нет. */
  private get busy() { return this.current !== null || this.next !== null || performance.now() < this.until; }
  setVolume(master: number, voice: number) { this.master = master; this.voice = voice; }
  private readVoices() { this.voices = speechSynthesis.getVoices().filter((v) => /^ru\b/i.test(v.lang.replace('_', '-'))); }

  /** Реплика персонажа с портретом. Прежняя обрывается: на экране уже новый портрет. Возвращает длину в секундах. */
  tell(who: SpeakerKey, text: string): number { return this.begin(who, text, this.cue(who)); }
  /** Выкрик босса посреди боя: тем же голосом, но без позывного. Если кто-то уже говорит, выкрик молча пропадает. */
  shout(who: SpeakerKey, text: string): void { if (!this.busy) this.begin(who, text, 0); }

  /** lead — через сколько секунд начинать слова. */
  private begin(who: SpeakerKey, text: string, lead: number): number {
    const sp = SPEAKERS[who], said = speakable(text), plan = planSpeech(said, who), turn = ++this.turn;
    this.cut(); this.hush();
    const system = !('robot' in sp) && this.hasVoice, seconds = lead + (system ? lengthOf(said, sp.rate) : plan.seconds);
    this.until = performance.now() + seconds * 1000;
    if (!system) { this.read(plan, turn, lead); return seconds; }
    const no = Object.keys(SPEAKERS).indexOf(who), line: Line = {
      text: said, tone: { pitch: sp.pitch, rate: sp.rate, lady: FEMALE_SPEAKERS.has(who), no }, vol: this.master * this.voice,
      instead: () => { if (turn === this.turn) { this.until = performance.now() + plan.seconds * 1000; this.read(plan, turn, 0); } },
    };
    setTimeout(() => { if (turn === this.turn) { this.next = line; this.pump(); } }, lead * 1000);
    return seconds;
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
      this.box = { gain, src };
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
    if (cur?.cancelled) { if (now - cur.cancelled <= CANCEL_TIMEOUT_MS) return; this.current = null; } else if (cur) {
      if (!cur.started && now - cur.began > START_TIMEOUT_MS) this.giveUp(cur.line, 'голос не начал говорить');
      return;
    }
    const line = this.next;
    this.next = null;
    if (line) this.speak(line);
  }

  private speak(line: Line) {
    const { voice, detune } = this.pick(line.tone), def = line.tone;
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = voice; u.lang = voice.lang; u.volume = line.vol; u.rate = def.rate;
    u.pitch = Math.min(2, Math.max(0, def.pitch * detune + (Math.random() - 0.5) * 0.08));
    const me = { u, line, began: performance.now(), started: false, cancelled: 0 };
    this.current = me;
    u.onstart = () => { me.started = true; me.began = performance.now(); this.mix.duckMusic(line.text.length / (CHARS_PER_SEC * def.rate), STORY_DUCK); };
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
