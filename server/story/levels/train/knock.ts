/** Всё, что пролетает над поездом, бьёт и чужих: балка сметает стажёра с крыши, Дедлайн в запале лупит по своим. */
import type { V3 } from '../../../../shared/protocol';
import { hazardAt, type HazardState } from '../../../../shared/sim/machines';
import { MOB } from '../../../../shared/story/mobs';
import type { Flow, MobBody, Stage } from '../../api';
import { sec } from '../../mobs/kit';

const YELLS = ['Меня не предупреждали-и-и!', 'Я ещё на испытательно-о-ом!', 'Мам, меня в прод выкатили-и-и!', 'Это не входит в мои обязанности!', 'Кто поставил тут потоло-о-ок?!'] as const;
/** Скорость сметённого, м/с: вбок, вверх. Крыша шириной 5.4 м, с такой силой с неё улетают целиком. */
const ASIDE = 6.5, UP = 5.5;

/** Сбросить моба с поезда: дальше его прикончит сугроб. */
export function fling(s: Stage, m: MobBody, v: V3): void {
  [m.vx, m.vy, m.vz] = v; m.grounded = false;
  s.cue('bonk', { p: [m.s.x, m.s.y + m.def.height * 0.8, m.s.z] });
  s.emote(m, 'say', { line: YELLS[Math.floor(s.rnd() * YELLS.length)] });
}
/** Кого можно смести: на ногах, не босс и уже вылез из люка. */
export const light = (m: MobBody): boolean => m.def.move === 'walk' && !m.def.boss && !(m.s.flags & MOB.INSIDE);

/** Балки и знаки над крышами. told — что сказать, когда смело первого. */
export function* knocks(s: Stage, told?: string): Flow {
  const at: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] }, rest = new Map<string, number>(), rows = s.world.hazards.filter(({ def }) => def.path && !def.off);
  for (; ; yield) {
    if (!s.mobs.some(light)) continue;
    for (const { def, path } of rows) {
      if (hazardAt(def, path, s.tick, at).phase !== 'on') continue;
      const [x, y, z] = at.pos, b = def.box;
      for (const m of s.mobs) {
        const { s: q, def: { half, height } } = m;
        if (!light(m) || q.x + half < x + b[0] || q.x - half > x + b[3] || q.z + half < z + b[2] || q.z - half > z + b[5] || q.y + height < y + b[1] || q.y > y + b[4]) continue;
        if (s.tick < (rest.get(m.id) ?? 0)) continue;
        rest.set(m.id, s.tick + sec(3));
        fling(s, m, [(q.x < -0.3 ? -1 : q.x > 0.3 ? 1 : s.rnd() < 0.5 ? -1 : 1) * ASIDE, UP, 7]);
        if (told) { s.say('clip', told); told = undefined; }
      }
    }
  }
}
