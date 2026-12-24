/** Дороги уровней: карта путей для мобов и карта переходов для напарников. Считаются один раз на сервер, общие для всех комнат. */
import type { LevelKey } from '../../shared/maps/types';
import { World } from '../../shared/sim/world';
import type { StoryLevel } from '../../shared/story/types';
import { navFor, type Nav } from '../bots/nav';
import { atlasFor } from './buddy/atlas';

const ready = new Map<LevelKey, Nav>();

/** Ворота считаются открытыми, площадок нет. Отсчёт дорог — от точек старта уровня. */
export function levelNav(level: StoryLevel): Nav {
  let nav = ready.get(level.key);
  if (!nav) {
    nav = navFor(new World({ ...level.map, spawns: [[...level.start], [...level.start]] }, true));
    // Переходы считаем сразу же и по нетронутому миру: иначе первая комната задумалась бы посреди первого боя.
    atlasFor(nav, new World(level.map), level);
    ready.set(level.key, nav);
  }
  return nav;
}
