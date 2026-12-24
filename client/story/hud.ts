/** Показания прохождения для интерфейса, раз в кадр. Объекты переиспользуются: интерфейс читает их сразу. */
import { DOWN, JET } from '../../shared/config';
import type { Player, Story } from '../../shared/schema';
import { GEAR, type SimPlayer } from '../../shared/sim/step';
import { MOB, mobDef } from '../../shared/story/mobs';
import type { StoryHud } from './contracts';
import { helpOf } from './use';

type Mate = StoryHud['squad'][number];

export class HudFeed {
  private readonly mates = new Map<string, Mate>();
  private readonly boss: NonNullable<StoryHud['boss']> = { name: '', title: '', hp: 0, shield: false, open: false };
  private readonly h: StoryHud;

  constructor(marks: StoryHud['marks']) {
    this.h = {
      goal: '', hint: '', have: 0, need: 0, left: -1, section: 0, sections: 0, boss: null, squad: [], marks, prompt: null,
      jet: -1, carrying: false, riding: false, down: -1, wipes: 0,
    };
  }

  read(story: Story, players: Iterable<Player>, self: Player, s: SimPlayer, now: number, prompt: StoryHud['prompt']): StoryHud {
    const { h, boss } = this;
    h.goal = story.goal; h.hint = story.hint; h.have = story.have; h.need = story.need;
    h.left = story.until > 0 ? Math.max(0, (story.until - now) / 1000) : -1;
    h.section = story.section; h.sections = story.sections; h.wipes = story.wipes;
    const b = story.boss ? story.mobs.get(story.boss) : undefined;
    if (b) {
      const def = mobDef(b.kind);
      boss.name = def.name; boss.title = def.title ?? ''; boss.hp = b.maxHp > 0 ? b.hp / b.maxHp : 0;
      boss.shield = (b.flags & MOB.SHIELD) !== 0; boss.open = (b.flags & MOB.OPEN) !== 0;
    }
    h.boss = b ? boss : null;

    h.squad.length = 0;
    for (const p of players) {
      let m = this.mates.get(p.id);
      if (!m) { m = { id: p.id, name: '', hero: 0, hp: 0, bot: false, self: false, alive: false, down: -1, help: 0 }; this.mates.set(p.id, m); }
      m.name = p.name; m.hero = p.hero; m.hp = p.hp; m.bot = p.bot; m.self = p === self; m.alive = p.alive;
      m.down = p.alive && p.downT > 0 ? p.downT / DOWN.ticks : -1;
      m.help = m.down >= 0 ? helpOf(story, p.id) : 0;
      // Себя — первым.
      if (m.self) h.squad.unshift(m); else h.squad.push(m);
    }

    h.prompt = prompt;
    h.jet = s.gear & GEAR.JET ? s.fuel / JET.fuel : -1;
    h.carrying = (s.gear & GEAR.CARRY) !== 0; h.riding = s.ride > 0;
    h.down = s.alive && s.downT > 0 ? s.downT / DOWN.ticks : -1;
    return h;
  }
}
