/** Клиентские половины уровней: каждая грузится отдельно, когда в уровень заходят. */
import type { LevelKey } from '../../../shared/maps/types';
import { registerProps } from '../../world/props';
import { registerLook } from '../../world/looks';
import { registerSkins } from '../../world/surfaces';
import type { LevelClient } from '../contracts';

const LOAD: Record<LevelKey, () => Promise<{ level: LevelClient }>> = {
  hr: () => import('./hr'), cables: () => import('./cables'), slop: () => import('./slop'), train: () => import('./train'),
  vc: () => import('./vc'), cloud: () => import('./cloud'), core: () => import('./core'),
};
const ready = new Map<LevelKey, LevelClient>();

/** Загрузить уровень и сделать известными его свет, покрытия и предметы. Звать до сборки мира. */
export async function loadLevel(key: LevelKey): Promise<LevelClient> {
  const known = ready.get(key);
  if (known) return known;
  const { level } = await LOAD[key]();
  registerLook(`story-${key}`, level.look);
  if (level.skins) registerSkins(key, level.skins, level.sides ?? {});
  if (level.props) registerProps(key, level.props);
  ready.set(key, level);
  return level;
}
