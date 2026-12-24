/** Голос механизмов: лифт тронулся, поток гудит, ловушка бьёт. Слышно только рядом, чтобы уровень не превращался в кашу. */
import type * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import type { Story } from '../../shared/schema';
import { hazardAt, type HazardState } from '../../shared/sim/machines';
import type { World } from '../../shared/sim/world';
import type { AudioEngine, SoundId } from '../contracts';

/** Докуда слышно, м. */
const NEAR = 16;
/** Разовый удар ловушки по её виду; остальные гудят, пока включены. */
const STRIKE: Record<string, readonly [SoundId, number, number]> = { crusher: ['slam', 0.45, 1.2], stamp: ['stamp', 0.6, 1], shock: ['shock', 0.35, 1.3], laser: ['laser', 0.3, 1.4], fire: ['sparks', 0.4, 0.6], steam: ['sparks', 0.25, 0.5] };

export class Hum {
  private readonly sent = new Map<string, number>();
  private readonly on: boolean[] = [];
  private readonly st: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] };
  private readonly at: V3 = [0, 0, 0];

  constructor(private readonly world: World, private readonly audio: AudioEngine, story: Story) {
    // Площадки, уехавшие до нашего прихода, уже отзвучали.
    for (const [id, m] of story.movers) this.sent.set(id, m.at);
  }

  update(ear: THREE.Vector3, clock: number, story: Story): void {
    const { world, audio, at, st } = this;
    for (const [id, m] of story.movers) {
      if (this.sent.get(id) === m.at) continue;
      this.sent.set(id, m.at);
      const mover = world.movers.find((x) => x.def.id === id);
      if (mover && m.from !== m.to) audio.play('lift', { at: mover.pos(clock, [0, 0, 0]), vol: 0.9 });
    }
    for (const f of world.flows) {
      at[0] = Math.min(f.max[0], Math.max(f.min[0], ear.x)); at[1] = Math.min(f.max[1], Math.max(f.min[1], ear.y)); at[2] = Math.min(f.max[2], Math.max(f.min[2], ear.z));
      if (Math.hypot(at[0] - ear.x, at[1] - ear.y, at[2] - ear.z) < NEAR && world.works(f)) audio.loop(f.kind === 'belt' ? 'machine' : 'wind', f.id, { at: [at[0], at[1], at[2]], vol: f.kind === 'belt' ? 0.35 : 0.5 });
    }
    for (let i = 0; i < world.hazards.length; i++) {
      const { def, path } = world.hazards[i], live = world.works(def) && hazardAt(def, path, clock, st).phase === 'on', was = this.on[i];
      this.on[i] = live;
      if (!live || Math.hypot(st.pos[0] - ear.x, st.pos[1] - ear.y, st.pos[2] - ear.z) > NEAR) continue;
      const cue = STRIKE[def.look.split(':')[0]];
      if (!cue || path || !def.on) audio.loop('machine', def.id, { at: [st.pos[0], st.pos[1], st.pos[2]], vol: 0.45, pitch: 1.3 });
      else if (was === false) audio.play(cue[0], { at: [st.pos[0], st.pos[1], st.pos[2]], vol: cue[1], pitch: cue[2] });
    }
  }
}
