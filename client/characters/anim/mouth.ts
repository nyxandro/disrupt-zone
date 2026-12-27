/** Насколько открыт рот. Источников несколько — слова над головой, настоящий голос, мимика насмешек и боли, — и рот берёт самый сильный. */
import { damp, sat } from './keys';

/** Доля в секунду: голос, который перестали подтверждать, сам смолкает — открытым рот не застрянет. */
const FADE = 8;

export class Mouth {
  /** Сколько секунд ещё читать фразу. */
  private words = 0;
  /** Громкость живого голоса, 0..1. */
  private voice = 0;
  private open = 0;

  say(seconds: number): void { this.words = Math.max(this.words, seconds); }
  hear(level: number): void { this.voice = sat(level); }
  shut(): void { this.words = this.voice = this.open = 0; }

  /** mimic — чего хочет мимика. */
  step(dt: number, t: number, mimic: number): number {
    this.words = Math.max(0, this.words - dt);
    // Слоги: быстрые раскрытия, промодулированные медленными словами с паузами.
    const syllable = this.words > 0 ? sat(Math.sin(t * 5.3) * 1.4 + Math.sin(t * 3.1 + 1) + 0.9) * (0.25 + 0.75 * Math.abs(Math.sin(t * 13.7) * Math.cos(t * 4.9 + 0.6))) : 0;
    this.open = damp(this.open, Math.max(syllable, this.voice, mimic), 28, dt);
    this.voice = Math.max(0, this.voice - dt * FADE);
    return this.open;
  }
}
