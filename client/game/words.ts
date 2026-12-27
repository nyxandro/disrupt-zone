/**
 * Слова бойцов: что видно над головой, что в чате и как при этом шевелится рот. Вслух бойцы не говорят (client/audio/speech.ts).
 * Люди говорят и над головой, и в чате. Боты дедматча — только в чате, напарники истории — в чате и пузырём.
 */
import type { ChatMsg } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { Arena } from './arena';

/** Сколько фраза висит над головой, с: столько её и читают; пузырь всё равно обрезает длинное. */
const CHARS_PER_SEC = 13, MIN_SEC = 2.2, MAX_SEC = 7;
export const readingTime = (text: string) => Math.min(MAX_SEC, Math.max(MIN_SEC, text.length / CHARS_PER_SEC));
/** Чаще этого победные фразы одного игрока в чат не идут: полная комната людей забила бы его за минуту. */
const BRAG_REST = 10;

export class Words {
  private readonly braggedAt = new Map<string, number>();
  constructor(private readonly a: Arena) {}

  /** Набрано в чате; боты пишут туда же. */
  chat(m: ChatMsg): void {
    const { ui, audio } = this.a.parts;
    ui.chat(m);
    if (m.system) return;
    audio.play('chat', { vol: 0.4 });
    const p = this.a.session.state.players.get(m.id);
    if (p) this.over(p, m.text);
  }
  /** Фраза насмешки. */
  taunt(id: string, line: string): void { this.speak(id, line, true); }
  /** Фраза после убийства. */
  brag(id: string, line: string): void {
    const rested = this.a.t - (this.braggedAt.get(id) ?? -Infinity) >= BRAG_REST;
    if (rested) this.braggedAt.set(id, this.a.t);
    this.speak(id, line, rested);
  }
  forget(id: string): void { this.braggedAt.delete(id); }

  private speak(id: string, line: string, chat: boolean): void {
    const p = this.a.session.state.players.get(id);
    if (!p || !line) return;
    this.over(p, line);
    // Свои фразы ботам в чат нельзя: их там вернулся бы сплошной поток. Сколько боту писать, решает сервер.
    if (chat && !p.bot) this.a.parts.ui.chat({ id, name: p.name, team: p.team, text: line, dead: !p.alive });
  }
  private over(p: Player, text: string): void {
    const { a } = this, s = readingTime(text);
    if (p.bot && !a.story) return;
    a.avatars.get(p.id)?.view.play({ k: 'talk', seconds: s });
    // Себя над головой не видно, своя фраза есть в чате.
    if (p.id === a.session.id) return;
    a.horse.hush(p.id, s);
    a.parts.ui.bubble(p.id, text, p.team, s);
  }
}
