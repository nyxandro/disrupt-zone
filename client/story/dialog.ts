/** Очередь реплик рассказчика: следующая не перебивает, а ждёт, пока договорят. */
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import type { AudioEngine, UI } from '../contracts';

/** Пауза между репликами и сколько реплика ждёт своей очереди, прежде чем станет неактуальной, с. */
const GAP = 0.25, STALE = 16;

export class Talk {
  private readonly queue: { who: SpeakerKey; text: string; seconds: number; at: number }[] = [];
  private till = 0;
  private t = 0;

  constructor(private readonly ui: UI, private readonly audio: AudioEngine) {}

  /** Кто-то говорит или вот-вот заговорит. */
  get busy(): boolean { return this.t < this.till || this.queue.length > 0; }

  say(who: string, text: string, seconds: number): void {
    if (!Object.hasOwn(SPEAKERS, who)) throw new Error(`SPEAKER_UNKNOWN: говорящего «${who}» нет, есть: ${Object.keys(SPEAKERS).join(', ')}`);
    this.queue.push({ who: who as SpeakerKey, text, seconds, at: this.t });
    this.next();
  }

  update(dt: number): void { this.t += dt; if (this.queue.length) this.next(); }

  private next(): void {
    if (this.t < this.till) return;
    let line = this.queue.shift();
    while (line && this.t - line.at > STALE) line = this.queue.shift();
    if (!line) return;
    const s = Math.max(line.seconds, this.audio.speak(line.who, line.text));
    this.ui.dialog(line.who, line.text, s);
    this.till = this.t + s + GAP;
  }

  clear(): void { this.queue.length = 0; }
}
