import type { LevelKey, MapDef, SpawnPoint } from '../maps/types';
import type { PropDef } from '../props';
import type { V3 } from '../protocol';
import type { MobDef } from './mobs';

/** Кнопка, рычаг, терминал, плита или гнездо для груза: чем игрок управляет механизмами. */
export interface UseSpot {
  id: string;
  x: number; y: number; z: number;
  /** Куда повёрнуто лицом: четверти оборота, как у предметов. */
  rot?: 0 | 1 | 2 | 3;
  /** Подпись действия: «Открыть ворота». */
  prompt: string;
  /**
   * button — нажал и готово; hold — держать E, пока шкала не дойдёт до конца (вдвоём быстрее), отпустил — откатывается;
   * lever — действует, только пока держат; plate — работает, пока на ней стоят; item — предмет, который берут в руки;
   * socket — сюда предмет приносят.
   */
  kind: 'button' | 'hold' | 'lever' | 'plate' | 'item' | 'socket';
  /** Секунд в одиночку (hold). */
  seconds?: number;
  /** Радиус, с которого достают; у плиты — половина стороны. */
  reach?: number;
  look: string;
}

/** Подсказка ботам: переход, которого нет среди обычных дорог. from — где встать, to — где окажешься. */
export interface Link { from: V3; to: V3; by: 'rail' | 'pad' | 'mover' | 'jet' | 'jump'; id?: string }

/** Уровень прохождения: карта с механизмами и всё, что о ней нужно знать обеим сторонам. Сценарий — server/story/levels. */
export interface StoryLevel {
  key: LevelKey;
  /** Порядковый номер, с единицы. */
  no: number;
  title: string;
  /** Одна фраза на карточке. */
  tagline: string;
  /** Что здесь за место и что предстоит: пара предложений перед стартом. */
  intro: string;
  boss: { name: string; title: string };
  /** Чем этот уровень особенный: две-три короткие фишки для карточки. */
  perks: readonly string[];
  map: MapDef;
  uses: readonly UseSpot[];
  links: readonly Link[];
  /** Свои предметы и мобы уровня; ключи без приставки. */
  props?: Record<string, PropDef>;
  mobs?: readonly MobDef[];
  /** Три точки появления в начале. */
  start: readonly SpawnPoint[];
}
export type { LevelKey };
