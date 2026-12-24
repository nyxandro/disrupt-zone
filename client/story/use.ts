/** Что сейчас под рукой: ближайшая рабочая кнопка, рычаг, груз или раненый товарищ. Решает сервер, здесь — подсказка и тиканье удержания. */
import type { Player, Story } from '../../shared/schema';
import { GEAR, BTN, type SimPlayer } from '../../shared/sim/step';
import type { StoryLevel, UseSpot } from '../../shared/story/types';
import type { AudioEngine } from '../contracts';
import type { StoryHud } from './contracts';

/** Те же расстояния, что у сервера (server/story/hands.ts): точка без своего reach и лежащий товарищ, м. */
const REACH = 2.2, REACH_MATE = 2;
/** Как часто тикает удержание, с. */
const TICK = 0.16;
/** Под таким ключом среди точек сервер держит ход помощи раненому. */
const HELP = 'help:';
/** Насколько подняли раненого, 0..1. */
export const helpOf = (story: Story, id: string): number => (story.uses.get(HELP + id)?.k ?? 0) / 100;

export class Hands {
  readonly prompt: NonNullable<StoryHud['prompt']> = { text: '', k: 0, hold: false };
  /** К кому или чему тянемся; пусто — ни к чему. */
  target = '';
  private readonly spots: Map<string, UseSpot>;
  private tickAt = 0;

  constructor(level: StoryLevel, private readonly audio: AudioEngine) { this.spots = new Map(level.uses.map((u) => [u.id, u])); }

  spot(id: string): UseSpot | undefined { return this.spots.get(id); }

  update(dt: number, s: SimPlayer, self: Player, players: Iterable<Player>, story: Story, buttons: (bits: number) => boolean): NonNullable<StoryHud['prompt']> | null {
    const { prompt } = this;
    let near = Infinity;
    this.target = '';
    const load = (s.gear & GEAR.CARRY) !== 0, down = s.downT > 0;
    if (s.alive && !s.frozen) {
      if (!down) for (const p of players) {
        if (p === self || !p.alive || p.downT === 0) continue;
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d > REACH_MATE || Math.abs(p.y - s.y) > 1.5 || d >= near) continue;
        near = d; this.target = p.id; prompt.text = `Поднять: ${p.name}`; prompt.k = helpOf(story, p.id); prompt.hold = true;
      }
      // Раненый важнее любой кнопки, а с грузом в руках остальное не взять: в гнездо он встанет сам.
      if (near === Infinity && !load) for (const [id, u] of story.uses) {
        if (!u.live || id.startsWith(HELP)) continue;
        const spot = this.spots.get(id);
        if (!spot) throw new Error(`USE_SPOT_UNKNOWN: сервер включил точку «${id}», а на уровне её нет`);
        // Плита работает от веса. Лёжа груз не поднять.
        if (spot.kind === 'plate' || spot.kind === 'socket' || (spot.kind === 'item' && down)) continue;
        // Груз могли уронить в другом месте: где он сейчас, говорит его метка.
        const at = (spot.kind === 'item' ? story.marks.get(`use:${id}`) : undefined) ?? spot, d = Math.hypot(at.x - s.x, at.z - s.z), up = at.y - s.y;
        if (d > (spot.reach ?? REACH) || up < -1.3 || up > 2.4 || d >= near) continue;
        near = d; this.target = id; prompt.text = spot.prompt; prompt.hold = spot.kind === 'hold' || spot.kind === 'lever'; prompt.k = prompt.hold ? u.k / 100 : 0;
      }
    }
    if (near === Infinity) return null;
    this.tickAt -= dt;
    if (prompt.hold && prompt.k < 1 && buttons(BTN.USE)) { if (this.tickAt <= 0) { this.tickAt = TICK; this.audio.play('useTick', { vol: 0.5, pitch: 0.8 + prompt.k * 0.7 }); } } else this.tickAt = 0;
    return prompt;
  }
}
